// Il meteo, disegnato: la terrazza con dodici strumenti che segnano davvero, la carta con isobare, fronti e nuvole viste da sopra,
// il campo dove si inseguono i temporali, le icone del tempo. Il cielo sta in sky-dome.ts.
import { airFrom, frontsOf, lonOf, pressAt, wrapLon, xOf, yOf, type Air, type Cell } from "../../shared/air.ts";
import type { Weather } from "../../shared/crowd.ts";
import { cellAt, CH_H, CH_W, chaseScore, reach, TOOL_IDS, type Chase, type CloudId, type Frame, type ToolId, type TroubleId } from "../../shared/sky.ts";
import { NUM_LOCALE } from "../../shared/rules.ts";
import { landMask } from "./land-mask.ts";
import { bayer, grain, hash, mix, Pix, skyAt, smooth, tone, type C } from "./pix.ts";
import { bake, bolt, dab, falls, type Dome } from "./sky-dome.ts";
import { wordW, write } from "./towns-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const cl = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ le icone del tempo
export const WX_W = 26;
export const WX_H = 22;
const cloudlet = (s: Pix, x: number, y: number, c: C, k = 1) => { for (const [dx, dy, r] of [[-6, 1, 3.4], [-1, -2, 5], [5, 0, 4]] as const) s.disc(x + dx * k, y + dy * k, r * k, r * k, tone(c, -0.28)); for (const [dx, dy, r] of [[-6, 0, 3], [-1, -3, 4.4], [5, -1, 3.4]] as const) s.disc(x + dx * k, y + dy * k, r * k, r * k, c); s.p(x - 8 * k, y + 1 * k, 17 * k, 3 * k, c), s.p(x - 8 * k, y + 4 * k, 17 * k, 1, tone(c, -0.3)), s.p(x - 3 * k, y - 6 * k, 3 * k, 1, tone(c, 0.7)); };
/** Il tempo in un'icona; di notte al posto del sole c'è la luna. */
export function paintWx(s: Pix, x: number, y: number, w: Weather, night = false) {
  const star = (cx: number, cy: number) => { if (night) { s.disc(cx, cy, 5, 5, "#e8ecff"), s.disc(cx + 3, cy - 2, 4, 4, "#141a30"); } else { for (let i = 0; i < 8; i += 1) { const a = (i * TAU) / 8; s.line(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, "#ffb42a"); } s.disc(cx, cy, 4, 4, "#ffd23d"), s.disc(cx - 1, cy - 1, 2, 2, "#fff4b8"); } };
  if (w === "sereno") star(x + 13, y + 11);
  else if (w === "nuvole") star(x + 18, y + 7), cloudlet(s, x + 11, y + 13, "#dfe7f4");
  else if (w === "pioggia") { cloudlet(s, x + 13, y + 9, "#a8b6cc"); for (const [dx, dy] of [[5, 15], [10, 17], [15, 15], [20, 17]] as const) s.line(x + dx, y + dy, x + dx - 1, y + dy + 3, "#5ac0ff"); }
  else if (w === "temporale") { cloudlet(s, x + 13, y + 8, "#76829c"); s.line(x + 14, y + 13, x + 10, y + 17, "#ffd23d", 2), s.line(x + 10, y + 17, x + 14, y + 17, "#ffd23d"), s.line(x + 14, y + 17, x + 11, y + 21, "#fff0a0"); for (const dx of [5, 20]) s.line(x + dx, y + 15, x + dx - 1, y + 18, "#5ac0ff"); }
  else if (w === "neve") { cloudlet(s, x + 13, y + 9, "#dfe7f4"); for (const [dx, dy] of [[6, 16], [13, 18], [20, 16]] as const) s.dot(x + dx, y + dy, "#ffffff"), s.dot(x + dx - 1, y + dy, "#bfe0ff"), s.dot(x + dx + 1, y + dy, "#bfe0ff"), s.dot(x + dx, y + dy - 1, "#bfe0ff"), s.dot(x + dx, y + dy + 1, "#bfe0ff"); }
  else if (w === "nebbia") for (const [i, a, b] of [[0, 6, 14], [1, 3, 19], [2, 6, 17], [3, 2, 16], [4, 7, 13]] as const) s.p(x + a, y + 4 + i * 3, b, 2, i % 2 ? "#b4c0d0" : "#dfe6ee");
  else if (w === "vento") for (const [dy, l, c] of [[6, 15, "#bfe6f4"], [11, 20, "#e8f6ff"], [16, 12, "#9ad0e8"]] as const) s.p(x + 3, y + dy, l, 1, c), s.ring(x + 3 + l, y + dy - 2, 2, 2, c), s.p(x + 1 + l, y + dy - 1, 2, 1, "#141a30");
  else { star(x + 13, y + 8); for (const i of [0, 1, 2]) for (let q = 0; q < 6; q += 1) s.dot(x + 6 + i * 7 + Math.round(Math.sin(q * 1.4) * 1.2), y + 20 - q, "#ff8a4a"); }
}
export function drawWx(g: G, w: Weather, night: boolean) { const s = new Pix(WX_W, WX_H); s.self = 255, s.p(0, 0, WX_W, WX_H, "#141a30"), paintWx(s, 0, 0, w, night), s.develop(0), s.begin(), s.flush(g); }

// ------------------------------------------------------------------ la terrazza
export const TETTO_W = 480;
export const TETTO_H = 270;
type Spot = { x: number; y: number; w: number; h: number };
/** Dove sta ogni strumento: x al centro, y dove poggia. */
const SITE: Record<ToolId, [x: number, y: number, h: number]> = {
  banderuola: [34, 214, 92], pluviometro: [66, 250, 42], anemometro: [98, 214, 82], termometro: [137, 246, 66], igrometro: [173, 218, 42], eliografo: [205, 250, 40], fulmini: [239, 216, 74], occhio: [270, 250, 36], satellite: [306, 216, 84], magnete: [338, 250, 46], sismo: [376, 248, 32], barometro: [437, 208, 40],
};
export const tettoSpot = (k: ToolId): Spot => { const [x, y, h] = SITE[k]; return { x: x - 17, y: y - h, w: 34, h: h + 4 }; };
export type TettoTool = { id: ToolId; bad: TroubleId | null };
export type TettoView = { city: string; hour: number; sun: number; moon: number; air: Air; seed: number; tools: TettoTool[]; probe: boolean; kp: number };
export const CLOUDY: Record<Weather, CloudId> = { sereno: "limpido", nuvole: "cumuli", pioggia: "nembostrati", temporale: "rotore", neve: "nembostrati", nebbia: "strati", vento: "lenticolari", afa: "cirri" };

function deck(d: Dome, v: TettoView) {
  const { s, W, H, sky } = d, on = sky.night > 0.3, wood = "#a8805a", wet = v.air.w === "pioggia" || v.air.w === "temporale";
  s.self = 0, s.ambient(sky.light, Math.max(0.44, sky.lightK));
  // il parapetto, con la ringhiera, e il piano a doghe che viene verso chi guarda
  s.p(0, 184, W, 12, "#b0a89c"), s.p(0, 183, W, 3, "#d4ccc0"), s.p(0, 195, W, 2, "#6a6258");
  for (let x = 0; x < W; x += 1) for (let y = 187; y < 195; y += 1) if (grain(x, y, 2) > 0.86) s.dot(x, y, grain(x, y, 3) > 0.5 ? "#c4bcb0" : "#968e82");
  s.p(0, 170, W, 2, "#5a6472"), s.p(0, 177, W, 1, "#5a6472"); for (let x = 6; x < W; x += 34) s.p(x, 170, 2, 14, "#6a7484");
  for (let y = 197; y < H; y += 1) { const z = (y - 178) / 92; for (let x = 0; x < W; x += 1) { const u = (x - W / 2) / z, b = Math.floor(u / 27), e = ((u % 27) + 27) % 27; s.dot(x, y, e < 1 / z ? "#4a3626" : tone(wood, (grain(b, 1, 5) - 0.5) * 0.26 + (smooth(u * 0.6, y * 0.2 + b * 40, 3, 6) - 0.5) * 0.2 + (z - 0.6) * 0.1)); } }
  if (wet) for (let y = 199; y < H; y += 1) for (let x = 0; x < W; x += 1) if (smooth(x, y * 3, 34, 8) > 0.6) s.veil(x, y, 1, 1, on ? "#4a5a8a" : "#a8bcd4", 0.42);
  if (v.air.w === "neve") for (let y = 197; y < H; y += 1) for (let x = 0; x < W; x += 1) if (smooth(x, y * 2, 26, 9) > 0.3) s.veil(x, y, 1, 1, "#f0f6ff", 0.9);
  // il casotto delle scale, a destra, con la porta e il quaderno appeso
  s.shade(392, 197, 18, 60, 0.7, 6);
  s.plaster(408, 132, 72, 128, "#c8b498", 0.08, 4), s.p(408, 132, 2, 128, "#e0d0b4"), s.p(402, 126, 78, 8, "#7a4a3a"), s.p(402, 126, 78, 2, "#a86a50"), s.p(408, 134, 72, 4, "#8a7a64");
  s.p(456, 166, 24, 94, "#4a5a48"), s.p(458, 168, 22, 90, "#5e7258"), s.p(461, 172, 19, 36, "#526650"), s.p(461, 214, 19, 38, "#526650"), s.disc(460, 214, 1, 1, "#ffd23d");
  s.p(420, 146, 34, 2, "#5a4a3a"), s.cyl(434, 138, 6, 6, "#4a4a52"), s.disc(437, 145, 4, 2, on ? "#fff0b0" : "#e8e0c8");
  if (on) s.lamp(437, 152, 110, "#ffd890", 0.85, 0.8);
  s.p(418, 214, 16, 20, "#e8dcc0"), s.p(418, 214, 16, 4, "#b84a3a"), s.p(420, 220, 11, 1, "#8a7a68"), s.p(420, 223, 9, 1, "#8a7a68"), s.p(420, 226, 11, 1, "#8a7a68");
  // piante, sdraio, la bombola del gas per i palloni
  s.drop(16, 262, 14, 4, 0.6), s.cyl(8, 226, 15, 36, "#c84a3a"), s.disc(15, 226, 7, 4, "#d8685a"), s.p(13, 217, 5, 7, "#c0a060"), s.p(18, 218, 6, 2, "#8a7a50"), s.p(9, 240, 13, 7, "#f0ece0"), write(s, 12, 241, "HE", "#2a2a3a");
  for (const [x, y] of [[394, 262], [122, 206]] as const) { s.drop(x, y, 12, 3, 0.6), s.box(x - 8, y - 11, 17, 11, "#b8623c", 0.3); for (let i = 0; i < 40; i += 1) { const a = -Math.PI * (0.08 + grain(i, x) * 0.84), l = 6 + grain(i, 2, x) * 13; s.line(x + (i % 9) - 4, y - 11, x + Math.cos(a) * l, y - 11 + Math.sin(a) * l, i % 3 ? "#3e7a40" : "#6cb052"); } }
  for (const k of TOOL_IDS) { const [x, y, h] = SITE[k], t = v.tools.find((q) => q.id === k); if (t) { if (k !== "barometro") s.drop(x, y, 15, 4, 0.55); if (t.bad === "storto") lean(s, () => still(s, k, x, y), x, y); else still(s, k, x, y); } else if (k !== "barometro") for (let i = 0; i < 24; i += 2) { const a = (i / 24) * TAU; s.dot(x + Math.cos(a) * 13, y - 1 + Math.sin(a) * 4, "#e8dcc8"); } else s.p(x - 1, y - h / 2, 2, 2, "#6a5a48"); }
}
/** Il vento ne ha piegato uno: si disegna dritto, poi si inclina riga per riga. */
function lean(s: Pix, f: () => void, x: number, y: number) {
  const a = s.a.slice(), e = s.e.slice();
  f();
  const b = s.a.slice(), be = s.e.slice(); s.a.set(a), s.e.set(e);
  for (let j = y - 96; j < y + 4; j += 1) for (let i = x - 30; i < x + 30; i += 1) { const o = j * s.w + i; if (o < 0 || i < 0 || i >= s.w || (b[o] === a[o] && be[o] === e[o])) continue; const q = o + Math.round((y - j) * 0.24); s.a[q] = b[o]!, s.e[q] = be[o]!; }
}
/** La parte ferma di ogni strumento. */
function still(s: Pix, k: ToolId, x: number, y: number) {
  const met = "#c8ced8", dk = "#4a5260", brass = "#d8a848";
  const tri = (y0: number) => { s.line(x, y0, x - 11, y, dk, 2), s.line(x, y0, x + 11, y, dk, 2), s.line(x, y0, x + 1, y - 2, tone(dk, 0.15), 2), s.p(x - 6, (y0 + y) / 2 + 3, 13, 1, tone(dk, 0.2)); };
  if (k === "banderuola") s.cyl(x - 2, y - 66, 4, 66, met), s.box(x - 7, y - 5, 15, 5, dk), s.p(x - 13, y - 52, 27, 1, brass), s.p(x, y - 58, 1, 12, brass), s.ball(x, y - 67, 3, brass);
  else if (k === "anemometro") s.cyl(x - 2, y - 68, 4, 68, met), s.box(x - 7, y - 5, 15, 5, dk), s.line(x, y - 40, x - 13, y, "#8a929e"), s.line(x, y - 40, x + 13, y, "#8a929e"), s.ball(x, y - 69, 3, "#e8ecf4");
  else if (k === "termometro") {
    for (const d of [-14, 12]) s.p(x + d, y - 26, 3, 26, "#d8dce0"), s.p(x + d + 2, y - 26, 1, 26, "#8a929e");
    s.box(x - 17, y - 58, 35, 34, "#f0f2f0", 0.3); for (let j = 0; j < 9; j += 1) s.p(x - 14, y - 55 + j * 3.3, 29, 2, "#ffffff"), s.p(x - 14, y - 53.5 + j * 3.3, 29, 1, "#9aa4ac"); s.p(x, y - 57, 1, 32, "#8a949c");
    s.p(x - 20, y - 63, 41, 5, "#dfe4e6"), s.p(x - 20, y - 64, 41, 2, "#ffffff"), s.p(x - 20, y - 59, 41, 1, "#7a848c");
  } else if (k === "igrometro") tri(y - 22), s.box(x - 11, y - 42, 23, 22, "#8a5a34", 0.3), s.p(x - 9, y - 40, 19, 18, "#f0e8cc"), s.p(x - 8, y - 39, 1, 14, "#c08a30"), s.p(x + 9, y - 39, 1, 14, "#8a6a30");
  else if (k === "pluviometro") s.cyl(x - 8, y - 30, 17, 30, "#dfe4ea"), s.disc(x, y - 30, 8, 3, "#8a94a0"), s.disc(x, y - 30, 6, 2, "#3a4450"), s.p(x - 2, y - 22, 5, 17, "#3a6a9a"), s.p(x - 2, y - 22, 1, 17, "#a8d8ff"), s.p(x - 9, y - 2, 19, 2, dk);
  else if (k === "eliografo") s.cyl(x - 9, y - 9, 19, 9, "#9aa2ac"), s.p(x - 7, y - 12, 15, 3, brass), s.ring(x, y - 23, 12, 12, brass), s.ring(x, y - 23, 11, 12, tone(brass, -0.3)), s.ball(x, y - 23, 9, "#bfe4f0", 0.5), s.p(x - 5, y - 28, 3, 3, "#ffffff"), s.dot(x + 4, y - 18, "#fff0b0");
  else if (k === "fulmini") { s.box(x - 9, y - 16, 19, 16, "#3a4a5a", 0.3), s.p(x - 6, y - 13, 13, 6, "#101820"), s.cyl(x - 1, y - 56, 3, 40, "#b8863a"); for (let j = 0; j < 9; j += 1) s.p(x - 5, y - 48 + j * 3, 11, 1, j % 2 ? "#e0a050" : "#a86a2a"); s.ring(x, y - 63, 9, 9, "#c8ced8"), s.ring(x, y - 63, 8, 8, "#7a848e"); }
  else if (k === "occhio") s.cyl(x - 9, y - 16, 19, 16, "#5a6474"), s.p(x - 11, y - 18, 23, 3, "#8a94a4"), s.ball(x, y - 20, 9, "#22304a", 0.55), s.p(x - 10, y - 17, 21, 2, "#5a6474"), s.p(x - 5, y - 26, 3, 2, "#dff0ff"), s.dot(x + 5, y - 6, "#4aff8a");
  else if (k === "satellite") { s.cyl(x - 1, y - 72, 3, 72, met), s.box(x - 7, y - 5, 15, 5, dk); for (const j of [70, 50]) s.line(x - 15, y - j - 4, x + 15, y - j + 4, "#e8ecf4"), s.line(x - 15, y - j + 4, x + 15, y - j - 4, "#a8b0bc"); s.line(x - 7, y - 26, x + 7, y - 26, "#a8b0bc"), s.line(x + 1, y - 40, x + 9, y - 2, "#1c2028"); }
  else if (k === "magnete") s.cyl(x - 10, y - 8, 21, 8, "#7a5a3a"), s.veil(x - 7, y - 40, 15, 32, "#cfe8f4", 0.34), s.p(x - 8, y - 40, 1, 32, "#e8f8ff"), s.p(x + 7, y - 40, 1, 32, "#9ac0d4"), s.disc(x, y - 41, 7, 3, brass), s.p(x, y - 40, 1, 18, "#e8e0d0"), s.p(x - 8, y - 9, 17, 1, brass);
  else if (k === "sismo") { s.box(x - 13, y - 19, 27, 19, "#6a7a5a", 0.3), s.p(x - 9, y - 15, 19, 8, "#0c1410"), s.disc(x - 7, y - 4, 1, 1, "#ff5a4a"), s.disc(x - 2, y - 4, 1, 1, "#4aff8a"); for (const q of [-1, 1]) { s.sag(Math.min(x, x + q * 24), y - 2, Math.max(x, x + q * 24), y + 3, 5, "#2a2e36"); s.disc(x + q * 25, y + 3, 2, 1, "#4a5260"); } }
  else { s.disc(x, y - 22, 15, 15, "#6a4426"), s.disc(x - 1, y - 23, 13, 13, "#a8703c"), s.disc(x, y - 22, 11, 11, "#d8a848"), s.disc(x, y - 22, 9, 9, "#f4ecd4"); for (let i = 0; i <= 10; i += 1) { const a = Math.PI * (0.8 + (i / 10) * 1.4); s.dot(x + Math.cos(a) * 8, y - 22 + Math.sin(a) * 8, "#5a4030"); } }
}
/** E quella che si muove con i numeri veri. */
function moving(s: Pix, k: ToolId, x: number, y: number, v: TettoView, t: number) {
  const a = v.air, gust = 1 + Math.sin(t / 900) * 0.2 + Math.sin(t / 370) * 0.1;
  if (k === "banderuola") { const q = ((a.dir + Math.sin(t / 700) * Math.min(26, a.wind * 0.6) - 90) * Math.PI) / 180, c = Math.cos(q), w = 14 * c; s.p(Math.min(x, x + w), y - 76, Math.abs(w) + 1, 2, "#d8a848"); s.line(x, y - 75, x - w, y - 75, "#d8a848", 2); const X = x - w * 0.5, f = c < 0 ? -1 : 1, W = Math.max(2, Math.abs(c) * 9); s.p(X - W, y - 86, W * 2, 9, "#c84a3a"), s.p(X + f * W - 1, y - 90, 3, 6, "#c84a3a"), s.p(X + f * W + f, y - 88, 2, 1, "#ffd23d"), s.p(X + f * W - 1, y - 92, 3, 2, "#ff7a5a"), s.p(X - f * W - 1, y - 90, 3, 9, "#a83a30"), s.p(X - W + 1, y - 85, W, 1, "#ff8a70"); }
  else if (k === "anemometro") { const r = (t / 1000) * (0.6 + a.wind * 0.16) * gust; for (let i = 0; i < 4; i += 1) { const q = r + (i * TAU) / 4, X = x + Math.cos(q) * 13, Y = y - 70 + Math.sin(q) * 4; s.line(x, y - 70, X, Y, "#a8b0bc"), s.disc(X, Y, 3, 3, Math.sin(q) > 0 ? "#e8584a" : "#a83a34"), s.dot(X - 1, Y - 1, "#ffb0a0"); } }
  else if (k === "igrometro") { const q = Math.PI * (1.15 + a.hum * 0.7); s.line(x, y - 25, x + Math.cos(q) * 10, y - 25 + Math.sin(q) * 10, "#c83a2a"); }
  else if (k === "pluviometro" && a.rain) { const n = Math.floor(t / Math.max(300, 2400 - a.rain * 110)) % 2; s.g(x + 5, y - 6, 2, 2, n ? "#4aff8a" : "#1c4a30"); for (let i = 0; i < 3; i += 1) { const j = (t / 90 + i * 9) % 26; s.g(x - 5 + i * 5, y - 58 + j, 1, 3, "#a8d8ff"); } }
  else if (k === "eliografo" && v.sun > 4 && a.cloud < 0.6) { const q = 0.55 + Math.sin(t / 300) * 0.2; for (let i = 0; i < 13; i += 1) s.beam(x + i * 0.5, y - 20 + i * 0.7, "#fff0a0", q); s.g(x + 6, y - 12, 2, 2, "#fff8d0"), s.veil(x + 7, y - 18 - ((t / 90) % 8), 1, 3, "#d8d8e0", 0.5); }
  else if (k === "fulmini") { const hit = a.charge > 0 && Math.floor(t / 130) % Math.max(3, Math.round(30 - a.charge * 26)) === 0; s.g(x - 5, y - 11, 11, 2, hit ? "#ffe04a" : "#24403a"); if (hit) for (let i = 0; i < 5; i += 1) s.line(x, y - 63, x + (grain(i, Math.floor(t / 130)) - 0.5) * 20, y - 63 + (grain(i, 9, Math.floor(t / 130)) - 0.5) * 20, "#c8d8ff"); }
  else if (k === "occhio") { const q = t / 2400; s.dot(x + Math.cos(q) * 4, y - 21 + Math.sin(q) * 2, "#8ac8ff"); }
  else if (k === "satellite") { const p = (t / 1000) % 40; if (p < 12) for (let i = 0; i < 3; i += 1) { const r = 6 + ((t / 90 + i * 9) % 26); for (let q = -0.8; q < 0.8; q += 0.09) dab(s, Math.round(x + Math.sin(q) * r), Math.round(y - 74 - Math.cos(q) * r), "#6ae0ff", 0.8 - r / 36); } }
  else if (k === "magnete") { const q = Math.sin(t / 900) * 0.12 + (v.kp >= 4 ? Math.sin(t / 70) * v.kp * 0.045 : 0); s.line(x - Math.cos(q) * 6, y - 21 - Math.sin(q) * 6, x, y - 21, "#e8ecf4", 2), s.line(x, y - 21, x + Math.cos(q) * 6, y - 21 + Math.sin(q) * 6, "#e84a3a", 2); }
  else if (k === "sismo") for (let i = 0; i < 17; i += 1) { const z = Math.sin((i + t / 60) * 0.9) * (1 + a.charge * 3) * smooth(i + t / 200, 3, 4, 2); s.g(x - 8 + i, y - 11 + Math.round(z), 1, 1, "#5aff9a"); }
  else if (k === "barometro") { const q = Math.PI * (0.8 + cl((a.p - 965) / 85) * 1.4); s.line(x, y - 22, x + Math.cos(q) * 7, y - 22 + Math.sin(q) * 7, "#2a2a3a"), s.dot(x, y - 22, "#c83a2a"); }
}
/** Quello che il tempo ha lasciato addosso. */
function scar(s: Pix, bad: TroubleId, x: number, y: number, h: number, t: number) {
  const top = y - h + 8;
  if (bad === "ghiaccio") for (let j = top; j < y; j += 1) for (let i = -10; i < 11; i += 1) { if (smooth(x + i, j, 5, 3) > 0.52) dab(s, x + i, j, "#d8f0ff", 0.62); if (grain(x + i, j, 8) > 0.985) s.g(x + i, j, 1, 3, "#ffffff"); }
  else if (bad === "foglie") for (let i = 0; i < 17; i += 1) { const q = grain(i, x) * 24 - 12, z = Math.min(y - 2, top + 10 + grain(i, x, 2) * 18 + Math.sin(t / 600 + i) * 0.8); s.p(x + q, z, 4, 2, ["#d88a2a", "#a85a24", "#c8b03a", "#8a4a1c"][i % 4]!), s.dot(x + q + 1, z - 1, "#e8b050"); }
  else if (bad === "nido") { for (let i = 0; i < 30; i += 1) s.line(x - 9 + grain(i, 1) * 5, top + 13 + grain(i, 2) * 5, x + 5 + grain(i, 3) * 5, top + 13 + grain(i, 4) * 6, i % 2 ? "#8a6234" : "#b88a50"); for (const q of [-4, 0, 4]) s.disc(x + q, top + 11, 1.6, 2, "#7ac8e0"); const b = Math.sin(t / 1300) > 0.2; if (b) s.disc(x + 1, top + 7, 4, 3, "#5a4a44"), s.disc(x + 5, top + 4, 2, 2, "#6a5850"), s.p(x + 7, top + 4, 2, 1, "#ffb42a"), s.dot(x + 5, top + 3, "#ffffff"); }
  else if (bad === "ragnatela") { for (let i = 0; i < 8; i += 1) { const a = (i * TAU) / 8; s.line(x, top + 14, x + Math.cos(a) * 13, top + 14 + Math.sin(a) * 13, "#e8eef4"); } for (const r of [4, 8, 12]) for (let i = 0; i < 8; i += 1) { const a = (i * TAU) / 8, b = a + TAU / 8; s.line(x + Math.cos(a) * r, top + 14 + Math.sin(a) * r, x + Math.cos(b) * r, top + 14 + Math.sin(b) * r, "#c8d0dc"); } const j = Math.sin(t / 1100) * 5; s.disc(x + 3, top + 14 + j, 2, 2, "#3a2a2a"); }
  else if (bad === "polvere") for (let j = top; j < y; j += 1) for (let i = -12; i < 13; i += 1) dab(s, x + i, j, "#c8a878", smooth(x + i, j, 7, 5) * 0.75 - 0.1);
  else if (bad === "sale") for (let j = top; j < y; j += 1) for (let i = -11; i < 12; i += 1) { if (grain(x + i, j, 6) > 0.8) s.dot(x + i, j, "#ffffff"); else if (smooth(x + i, j, 4, 5) > 0.62) dab(s, x + i, j, "#e8e4dc", 0.6); }
  else if (bad === "bruciato") { for (let j = top; j < top + 26; j += 1) for (let i = -8; i < 9; i += 1) dab(s, x + i, j, "#14100e", smooth(x + i, j, 6, 4) * 0.95 - 0.1); for (let i = 0; i < 7; i += 1) { const q = (t / 55 + i * 9) % 60; dab(s, Math.round(x + Math.sin(q / 8 + i) * 4), Math.round(top + 6 - q), "#8a8a94", 0.7 * (1 - q / 60)), s.veil(x + Math.sin(q / 8 + i) * 4 - 1, top + 5 - q, 3, 3, "#6a6a74", 0.4 * (1 - q / 60)); } if (Math.floor(t / 90) % 13 === 0) s.g(x + 3, top + 10, 2, 2, "#fff0a0"); }
}
let roof: { key: string; d: Dome } | null = null;
export function drawTetto(g: G, v: TettoView, t: number) {
  const key = JSON.stringify([v.city, Math.floor(v.hour * 4), v.air.w, Math.round(v.air.cloud * 4), v.tools, v.seed]);
  const d = roof?.key === key ? roof.d : (roof = { key, d: bake({ city: v.city, hour: v.hour, sun: v.sun, moon: v.moon, sky: v.air.w, cloud: v.air.w === "sereno" && v.air.cloud > 0.2 ? "cirri" : CLOUDY[v.air.w], sight: null, spot: 1, seed: v.seed, wind: v.air.wind, roof: (q) => deck(q, v) }, TETTO_W, TETTO_H) }).d, { s, sky } = d;
  s.begin(), (s.self = 255);
  if (v.probe) { const k = (t / 26000) % 1, x = 60 + k * 330, y = 128 - k * 112; if (k < 0.96) s.disc(x, y, 7 - k * 3, 8 - k * 3, "#f4f0ec"), s.disc(x - 2, y - 2, 2, 2, "#ffffff"), s.line(x, y + 8, x - 2, y + 20, "#8a929e"), s.p(x - 4, y + 20, 5, 4, "#ff8a2a"); }
  s.self = 0;
  for (const q of v.tools) { const [x, y, h] = SITE[q.id]; if (!q.bad || q.bad === "ragnatela" || q.bad === "sale") moving(s, q.id, x, y, v, t); if (q.bad) scar(s, q.bad, x, y, h, t); if (q.bad && Math.floor(t / 500) % 2) s.g(x - 1, y - h - 9, 3, 6, "#ff5a5a"), s.g(x - 1, y - h - 2, 3, 2, "#ff5a5a"); }
  s.self = 255, falls(d, { sky: v.air.w, wind: v.air.wind }, t);
  if (v.air.w === "temporale" && t % 6700 < 210) bolt(s, 40 + ((Math.floor(t / 6700) * 173) % 360), 4, 150, Math.floor(t / 6700), "#ffffff", 2), s.fog(() => 0.14, "#dfe8ff");
  if (v.air.w === "nebbia") s.fog((x, y) => smooth(x + t / 120, y * 2, 40, 3) * 0.42 * cl(1.3 - y / 260), sky.night > 0.4 ? "#4a5470" : "#cdd6de");
  if (v.air.w === "vento") for (let i = 0; i < 9; i += 1) { const x = ((t / (3 + (i % 3))) + i * 97) % (TETTO_W + 80) - 40, y = 30 + i * 24 + Math.sin(t / 300 + i) * 6; for (let q = 0; q < 24; q += 1) dab(s, Math.round(x - q), Math.round(y + Math.sin(q / 6) * 2), "#f0f8ff", 0.4 * (1 - q / 24)); }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ la carta
export const CARTA_W = 480;
export const CARTA_H = 252;
export const LAYERS = { cielo: "Cielo", isobare: "Pressione", gradi: "Gradi", pioggia: "Pioggia", vento: "Vento" } as const;
export type Layer = keyof typeof LAYERS;
const K = 1.5, Y0 = 6; // il mondo è 320 × 180: si tolgono le calotte
export const cartaX = (x: number) => x * K;
export const cartaY = (y: number) => (y - Y0) * K;
const ramp = (l: readonly [number, C][], v: number): C => { for (let i = 1; i < l.length; i += 1) if (v <= l[i]![0]) { const [a, ca] = l[i - 1]!, [b, cb] = l[i]!; return mix(ca, cb, cl((v - a) / (b - a))); } return l.at(-1)![1]; };
export const HEAT: readonly [number, C][] = [[-28, "#d8c8f8"], [-14, "#7a6ad8"], [-2, "#4a8ae0"], [6, "#4ac8c8"], [14, "#7ad07a"], [22, "#f0d85a"], [30, "#f08a3a"], [40, "#d83a4a"]];
type Field = { p: Float32Array; a: Air[]; fw: number; fh: number };
const FW = 81, FH = 43, fields = new Map<string, Field>();
function fieldOf(cells: Cell[], ms: number, key: string): Field {
  let f = fields.get(key);
  if (f) return f;
  const p = new Float32Array(FW * FH), a: Air[] = [];
  for (let j = 0; j < FH; j += 1) for (let i = 0; i < FW; i += 1) { const lon = lonOf((i / (FW - 1)) * 320), lat = 90 - (Y0 + (j / (FH - 1)) * (CARTA_H / K)); p[j * FW + i] = pressAt(cells, lon, lat), a.push(airFrom(cells, cells, { city: "", lon, lat }, ms)); }
  if (fields.size > 60) fields.delete(fields.keys().next().value!);
  fields.set(key, (f = { p, a, fw: FW, fh: FH }));
  return f;
}
const lerp2 = (f: (o: number) => number, x: number, y: number) => { const i = Math.min(FW - 2, Math.floor(x)), j = Math.min(FH - 2, Math.floor(y)), u = x - i, v = y - j, o = j * FW + i; return (f(o) * (1 - u) + f(o + 1) * u) * (1 - v) + (f(o + FW) * (1 - u) + f(o + FW + 1) * u) * v; };
export type CartaView = { frame: Frame; ms: number; layer: Layer; pick: string | null; towns: { city: string; x: number; y: number }[]; key: string };
let carta: { key: string; s: Pix } | null = null;
const plate = (s: Pix, x: number, y: number, w: string, c: C, bg: C) => { const n = wordW(w) + 4; s.p(x - n / 2, y - 4, n, 9, bg), write(s, Math.round(x - n / 2) + 2, y - 2, w, c); };
function bakeCarta(v: CartaView): Pix {
  const s = new Pix(CARTA_W, CARTA_H), m = landMask(), f = fieldOf(v.frame.cells, v.ms, v.key), fx = (x: number) => (x / CARTA_W) * (FW - 1), fy = (y: number) => (y / CARTA_H) * (FH - 1);
  const land = (x: number, y: number) => m[cl(Math.floor(y / K) + Y0, 0, 179) * 320 + ((Math.floor(x / K) + 320) % 320)] === 1, sky = v.layer === "cielo";
  s.self = 255;
  for (let y = 0; y < CARTA_H; y += 1) for (let x = 0; x < CARTA_W; x += 1) {
    const L = land(x, y), n = smooth(x, y, 9, 4), lat = Math.abs(90 - (y / K + Y0)) + (n - 0.5) * 9 + (smooth(x, y, 26, 14) - 0.5) * 17 + (bayer(x, y) - 0.5) * 3;
    // terre viste da sopra: ghiaccio, bosco, steppa, sabbia; il mare più chiaro vicino alla costa
    const base = L ? (lat > 68 ? "#c8d4e0" : lat > 48 ? mix("#2e5a4a", "#4a7058", n) : lat > 34 ? mix("#4a6e48", "#7a7a4a", n) : lat > 15 ? mix("#a08850", "#c0a468", n) : mix("#1e6a44", "#3a8a50", n)) : mix("#0c2448", land(x + 4, y) || land(x - 4, y) || land(x, y + 4) || land(x, y - 4) ? "#1e4c74" : "#123058", 0.55 + n * 0.35);
    let c: C = L && !land(x, y - 1) ? tone(base, 0.22) : L && !land(x, y + 1) ? tone(base, -0.3) : base;
    const X = fx(x), Y = fy(y);
    if (sky) { const k = lerp2((o) => f.a[o]!.cloud, X, Y) + (smooth(x, y * 1.5, 11, 12) - 0.5) * 0.5 + (smooth(x, y, 4, 13) - 0.5) * 0.25, q = cl((k - 0.36) * 2.1); if (q > 0.04) c = mix(c, lerp2((o) => f.a[o]!.rain, X, Y) > 5 ? "#c0ccdc" : "#f4f8ff", Math.floor(cl(q + (bayer(x, y) - 0.5) * 0.24) * 5) / 5 * 0.88); }
    else if (v.layer === "gradi") { const q = Math.round((lerp2((o) => f.a[o]!.t, X, Y) + (bayer(x, y) - 0.5) * 2) / 4) * 4; c = mix(c, ramp(HEAT, q), L ? 0.74 : 0.5); }
    else if (v.layer === "pioggia") { const q = lerp2((o) => f.a[o]!.rain, X, Y) * (0.65 + smooth(x, y, 7, 5) * 0.7), cold = lerp2((o) => f.a[o]!.t, X, Y) < 0.5; c = mix(c, "#0c1428", 0.45); if (q > 0.35 + bayer(x, y) * 0.5) c = q < 2 ? (cold ? "#8ab0e8" : "#2a8a5a") : q < 6 ? (cold ? "#c0d8f8" : "#5ac84a") : q < 13 ? (cold ? "#ffffff" : "#f0d83a") : "#f0603a"; }
    else c = mix(c, "#0c1830", v.layer === "vento" ? 0.42 : 0.3);
    s.dot(x, y, c);
  }
  // il reticolo dei gradi
  for (let lon = -150; lon <= 150; lon += 30) for (let y = 0; y < CARTA_H; y += 3) s.veil(cartaX(xOf(lon)), y, 1, 1, "#a8c8f0", 0.22);
  for (let lat = -60; lat <= 60; lat += 30) for (let x = 0; x < CARTA_W; x += 3) s.veil(x, cartaY(yOf(lat)), 1, 1, "#a8c8f0", lat ? 0.22 : 0.5);
  if (v.layer === "isobare" || v.layer === "cielo" || v.layer === "vento") {
    const st = v.layer === "isobare" ? 4 : 8, P = new Float32Array(CARTA_W * CARTA_H);
    for (let y = 0; y < CARTA_H; y += 1) for (let x = 0; x < CARTA_W; x += 1) P[y * CARTA_W + x] = lerp2((o) => f.p[o]!, fx(x), fy(y));
    for (let y = 1; y < CARTA_H; y += 1) for (let x = 1; x < CARTA_W; x += 1) { const b = Math.floor(P[y * CARTA_W + x]! / st), l = Math.floor(P[y * CARTA_W + x - 1]! / st), u = Math.floor(P[(y - 1) * CARTA_W + x]! / st); if (b !== l || b !== u) { const q = Math.max(b, l, u) * st; s.veil(x, y, 1, 1, q === 1016 || q === 1012 ? "#ffffff" : q > 1012 ? "#ffd8a0" : "#a8dcff", v.layer === "isobare" ? 0.9 : 0.42); } }
  }
  if (v.layer === "vento") for (let j = 2; j < FH - 1; j += 3) for (let i = 1; i < FW - 1; i += 3) { const a = f.a[j * FW + i]!, x = (i / (FW - 1)) * CARTA_W, y = (j / (FH - 1)) * CARTA_H, q = ((a.dir + 90) * Math.PI) / 180, l = 3 + Math.min(11, a.wind / 5), c = a.wind > 50 ? "#ff6a5a" : a.wind > 30 ? "#ffd23d" : "#8ae0f0", X = x + Math.cos(q) * l, Y = y + Math.sin(q) * l; s.line(x, y, X, Y, c), s.line(X, Y, X - Math.cos(q - 0.6) * 4, Y - Math.sin(q - 0.6) * 4, c), s.line(X, Y, X - Math.cos(q + 0.6) * 4, Y - Math.sin(q + 0.6) * 4, c); }
  // i fronti: denti blu per il freddo, mezze lune rosse per il caldo
  if (v.layer !== "gradi") for (const c of v.frame.cells) {
    const q = frontsOf(c);
    if (!q) continue;
    for (const [l, cold] of [[q.cold, true], [q.warm, false]] as const) {
      let run = 0;
      for (let i = 1; i < l.length; i += 1) { const [x0, y0] = [cartaX(xOf(l[i - 1]![0])), cartaY(yOf(l[i - 1]![1]))], dx = (wrapLon(l[i]![0] - l[i - 1]![0]) / 360) * CARTA_W, dy = cartaY(yOf(l[i]![1])) - y0, n = Math.max(1, Math.hypot(dx, dy)); for (let k = 0; k < n; k += 1) { const x = (((x0 + (dx * k) / n) % CARTA_W) + CARTA_W) % CARTA_W, y = y0 + (dy * k) / n, nx = cold ? -dy / n : dy / n, ny = cold ? dx / n : -dx / n, side = cold ? (nx > 0 ? 1 : -1) : ny < 0 ? 1 : -1; s.p(x, y, 2, 2, cold ? "#4a9aff" : "#ff5a5a"); if ((run += 1) % 13 === 6) for (let z = 1; z < 6; z += 1) { const w = cold ? 3 - z * 0.6 : Math.sqrt(Math.max(0, 14 - z * z)) * 0.8; for (let e = -w; e <= w; e += 0.7) s.dot(x + nx * side * z + (dx / n) * e, y + ny * side * z + (dy / n) * e, cold ? "#4a9aff" : "#ff5a5a"); } } }
    }
  }
  s.develop(0);
  return s;
}
export function drawCarta(g: G, v: CartaView, t: number) {
  const key = `${v.key}|${v.layer}`, s = carta?.key === key ? carta.s : (carta = { key, s: bakeCarta(v) }).s;
  s.begin(), (s.self = 255);
  // alte e basse, coi nomi delle tempeste
  if (v.layer !== "gradi") for (const c of v.frame.cells) { const x = cartaX(xOf(c.lon)), y = cartaY(yOf(c.lat)); if (Math.abs(c.d) < 7 || y < 8 || y > CARTA_H - 10) continue; const big = Math.abs(c.d) > 16; s.disc(x, y, big ? 6 : 5, big ? 6 : 5, c.low ? "#7a1c34" : "#1c3a7a"), s.ring(x, y, big ? 6 : 5, big ? 6 : 5, c.low ? "#ff8a9a" : "#8ac0ff"), write(s, Math.round(x) - 1, Math.round(y) - 2, NUM_LOCALE.startsWith("en") ? (c.low ? "L" : "H") : c.low ? "B" : "A", "#ffffff"); if (c.low) for (let i = 0; i < 3; i += 1) { const a = -t / 700 * (c.lat >= 0 ? 1 : -1) + (i * TAU) / 3; s.dot(x + Math.cos(a) * 9, y + Math.sin(a) * 9, "#ffb0b8"), s.dot(x + Math.cos(a + 0.2) * 9, y + Math.sin(a + 0.2) * 9, "#ff8a9a"); } if (c.name) plate(s, x, y + 14, c.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(), "#ffe0e0", "#5a1428"); }
  const by = new Map(v.frame.towns.map((q) => [q[0], q]));
  for (const c of v.towns) {
    const x = cartaX(c.x), y = cartaY(c.y), q = by.get(c.city), on = c.city === v.pick, lv = q?.[6] ?? 0;
    if (lv >= 2) { const r = 4 + ((t / 140 + c.x) % 7); s.ring(x, y, r, r, lv === 3 ? "#ff4a4a" : "#ff9a3a"); }
    s.p(x - 1, y - 1, 3, 3, lv === 3 ? "#ff4a4a" : lv === 2 ? "#ff9a3a" : "#ffffff"), s.dot(x, y, "#10182c");
    if (on) { const r = 6 + Math.sin(t / 240); s.ring(x, y, r, r, "#4affc8"), s.ring(x, y, r + 1, r + 1, "#0c3a30"); }
  }
  if (v.layer === "cielo") for (const c of v.towns) if ((hash(c.city) % 100) < 0) paintWx(s, cartaX(c.x), cartaY(c.y), "sereno");
  // i lampi, dove ci sono temporali
  if (v.layer !== "gradi") v.frame.towns.forEach((q, i) => { if (q[1] !== "temporale") return; const c = v.towns.find((z) => z.city === q[0]); if (c && (Math.floor(t / 90) + i * 7) % 23 === 0) { const x = cartaX(c.x), y = cartaY(c.y); s.line(x + 5, y - 9, x + 3, y - 5, "#fff8b0"), s.line(x + 3, y - 5, x + 6, y - 5, "#fff8b0"), s.line(x + 6, y - 5, x + 4, y - 1, "#ffffff"); } });
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ la caccia
export const CX = 36;
export const CY = 22;
export const CACCIA_W = CH_W * CX;
export const VISTA = 84;
export const CACCIA_H = VISTA + CH_H * CY;
export type CacciaView = { c: Chase; hour: number; city: string; tape: boolean; over: number | null };
let field: { key: string; s: Pix } | null = null;
function bakeField(c: Chase, hour: number): Pix {
  const s = new Pix(CACCIA_W, CACCIA_H), at = (x: number, y: number) => cellAt(c, x, y), road = (x: number, y: number) => { const q = at(x, y); return q === "strada" || q === "ponte" || q === "paese"; }, night = hour < 5.5 || hour > 20.5;
  s.ambient(night ? "#8a98d0" : "#dfe4e8", night ? 0.62 : 0.86);
  // una campagna di campi veri: appezzamenti che stanno su più caselle, ognuno con la sua coltura e il verso dei solchi
  const CROP: [C, C, number][] = [["#8aa84a", "#6a8a38", 3], ["#d0b050", "#b89438", 4], ["#5a8a44", "#487636", 5], ["#a08050", "#886a40", 3], ["#c8c06a", "#a8a050", 6], ["#6a9a58", "#5a8a4a", 2]];
  for (let y = VISTA; y < CACCIA_H; y += 1) for (let x = 0; x < CACCIA_W; x += 1) { const w = (smooth(x, y, 40, c.seed % 91) - 0.5) * 9, i = Math.floor((x + w) / 58), j = Math.floor((y - VISTA + w) / 37), k = hash(`${c.seed % 9973}:${i}:${j}`), [a, b, st] = CROP[k % CROP.length]!, d = k & 32 ? x + w : y + w * 0.6, e = Math.min(((x + w) % 58 + 58) % 58, ((y - VISTA + w) % 37 + 37) % 37); s.dot(x, y, e < 1.4 ? "#4a6a34" : tone(Math.floor(d) % st === 0 ? b : a, (smooth(x, y, 6, 3) - 0.5) * 0.22 + (grain(x, y, 4) - 0.5) * 0.08)); }
  for (let y = 0; y < CH_H; y += 1) for (let x = 0; x < CH_W; x += 1) if (road(x, y)) { const X = x * CX + CX / 2, Y = VISTA + y * CY + CY / 2; for (const pass of [0, 1, 2]) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) { if (!road(x + dx, y + dy)) continue; const L = dx ? CX / 2 : CY / 2, w = pass === 0 ? 9 : 7; for (let q = -w / 2; q <= L; q += 1) if (pass < 2) dx ? s.p(X + dx * q, Y - w / 2, 1, w, pass ? "#6a6a74" : "#c0a878") : s.p(X - w / 2, Y + dy * q, w, 1, pass ? "#6a6a74" : "#c0a878"); else if (q > 3 && Math.floor(q) % 7 < 4) s.dot(X + dx * q, Y + dy * q, "#e8e0b0"); } }
  const items = Array.from({ length: CH_W * CH_H }, (_, i) => [i % CH_W, Math.floor(i / CH_W)] as const);
  for (const [x, y] of items) {
    const X = x * CX + CX / 2, Y = VISTA + y * CY + CY / 2, k = at(x, y), r = (n: number) => grain(x * 13 + n, y * 17, c.seed % 97);
    if (k === "bosco") for (let i = 0; i < 9; i += 1) { const tx = X + (r(i) - 0.5) * 30, ty = Y - 8 + i * 2.1; s.drop(tx + 2, ty + 5, 7, 3, 0.5), s.disc(tx, ty, 6, 5, "#1e4a30"), s.disc(tx - 1, ty - 1, 5, 4, i % 2 ? "#2e6a3c" : "#387a40"), s.disc(tx - 2, ty - 2, 2, 2, "#5a9a50"); }
    else if (k === "paese") { const l = [[-13, -7, "#c85a40"], [2, -9, "#a84a3a"], [-9, 5, "#d87a4a"], [6, 4, "#b85a44"]] as const; for (const [dx, dy, c1] of l) s.drop(X + dx + 5, Y + dy + 7, 8, 3, 0.5), s.p(X + dx, Y + dy, 10, 4, tone(c1, 0.14)), s.p(X + dx, Y + dy + 3, 10, 3, tone(c1, -0.22)), s.p(X + dx, Y + dy + 6, 10, 2, "#e8dcc0"), s.g(X + dx + 3, Y + dy + 6, 2, 2, night ? "#ffd880" : "#5a6a7a", night ? 255 : 0); s.p(X - 1, Y - 15, 5, 10, "#e0d4bc"), s.p(X - 2, Y - 18, 7, 4, "#8a4a3a"), s.p(X + 1, Y - 21, 1, 3, "#d8b850"); }
    else if (k === "ponte") { for (let j = 0; j < CY; j += 1) for (let i = -4; i < 5; i += 1) if (Math.abs(j - CY / 2) > 5) s.dot(X + 9 + i + Math.sin(j / 4) * 2, VISTA + y * CY + j, i === -4 || i === 4 ? "#3a6a5a" : "#4a90b8"); s.p(X - 13, Y - 7, 26, 3, "#a8a49c"), s.p(X - 13, Y + 5, 26, 3, "#8a867e"), s.p(X - 13, Y - 7, 26, 1, "#d0ccc4"); for (const d of [-12, 11]) s.p(X + d, Y - 9, 2, 5, "#c8c4bc"), s.p(X + d, Y + 4, 2, 5, "#c8c4bc"); }
    else if (k === "campo" && r(20) > 0.86) { if (r(21) > 0.5) for (let i = 0; i < 3; i += 1) s.drop(X - 8 + i * 8, Y + 3, 4, 2, 0.4), s.disc(X - 8 + i * 8, Y + 1, 3, 2, "#e0c060"), s.dot(X - 8 + i * 8, Y + 1, "#a88a3a"); else s.p(X - 7, Y - 4, 14, 5, "#b03a34"), s.p(X - 7, Y + 1, 14, 4, "#8a2c2a"), s.p(X - 1, Y + 1, 3, 4, "#f0ece0"), s.cyl(X + 9, Y - 7, 5, 11, "#b8c0c8"); }
  }
  s.develop();
  return s;
}
const VAN: string[] = ["..aaaaaaaaa...", ".abbbbbbbbbaa.", "abbbbbbbbbbwwa", "abybybybybbwwa", "abbbbbbbbbbbba", ".akkaaaaakkaa.", "..kk.....kk..."];
export function drawCaccia(g: G, v: CacciaView, t: number) {
  const { c } = v, key = `${c.seed}|${Math.floor(v.hour)}`, s = field?.key === key ? field.s : (field = { key, s: bakeField(c, v.hour) }).s;
  s.begin();
  const [kx, ky] = [c.core[0] * CX + CX / 2, VISTA + c.core[1] * CY + CY / 2], [mx, my] = [c.me[0] * CX + CX / 2, VISTA + c.me[1] * CY + CY / 2], night = v.hour < 5.5 || v.hour > 20.5;
  // fin dove si arriva in un turno
  if (!c.over) for (const [i] of reach(c)) { const x = (i % CH_W) * CX, y = VISTA + Math.floor(i / CH_W) * CY; if (i === c.me[1] * CH_W + c.me[0]) continue; for (let q = 0; q < CX; q += 2) s.g(x + q, y, 1, 1, "#4affc8"), s.g(x + q, y + CY - 1, 1, 1, "#4affc8"); for (let q = 0; q < CY; q += 2) s.g(x, y + q, 1, 1, "#4affc8"), s.g(x + CX - 1, y + q, 1, 1, "#4affc8"); s.veil(x + 1, y + 1, CX - 2, CY - 2, "#4affc8", 0.13 + Math.sin(t / 420) * 0.04); }
  for (const p of c.put) { const x = p.x * CX + CX / 2 + 8, y = VISTA + p.y * CY + CY / 2 + 3; s.disc(x, y, 5, 3, "#d86a2a"), s.disc(x, y - 1, 4, 2, "#ffa04a"), s.g(x, y - 3, 1, 2, Math.floor(t / 300) % 2 ? (p.hit ? "#4aff8a" : "#ff4a4a") : "#3a2020"), p.hit && s.ring(x, y, 8, 5, "#4aff8a"); }
  // la traccia, e dove andrà se tiene la strada
  c.track.forEach(([x, y], i) => i % 1 === 0 && s.veil(x * CX + CX / 2 - 2, VISTA + y * CY + CY / 2 - 1, 4, 3, "#e8ecff", 0.55));
  if (!c.over) for (let i = 1; i <= 4; i += 1) { const x = kx + c.v[0] * CX * i, y = ky + c.v[1] * CY * i, r = 5 + i * 4; if (y > VISTA + 4) for (let a = 0; a < 20; a += 1) if ((a + Math.floor(t / 180)) % 3) { const Y = y + Math.sin((a * TAU) / 20) * r * 0.6; if (Y > VISTA) s.g(x + Math.cos((a * TAU) / 20) * r, Y, 1, 1, "#ff9a5a"); } }
  // il furgone
  { const flip = c.core[0] < c.me[0], shake = coreD(c) < 2.4 ? Math.round(Math.sin(t / 40)) : 0; s.veil(mx - 7, my + 2, 15, 3, "#0c1018", 0.5), s.art(mx - 7, my - 5 + shake, VAN, { a: "#1c2030", b: c.dents > 1 ? "#a8a48a" : "#d8d4b8", w: "#8ac8f0", y: "#e8584a", k: "#0c0e16" }, flip); for (let i = 0; i < c.dents; i += 1) s.g(mx - 4 + i * 3, my - 2, 1, 1, "#3a3a44"); s.g(mx + (flip ? -9 : 7), my - 1, 2, 2, "#fff0a0"); for (let i = 1; i < 12; i += 1) s.beam(mx + (flip ? -9 - i : 8 + i), my, "#fff0a0", 0.5 - i * 0.04); if (!c.over) { const b = Math.sin(t / 260) * 1.5; s.g(mx - 1, my - 14 + b, 3, 3, "#4affc8"), s.g(mx, my - 11 + b, 1, 2, "#4affc8"); } }
  // il temporale visto da sopra: ombra, pioggia, spirale di nuvole, il cuore che lampeggia
  s.self = 255;
  const R = 30 + c.stage * 24, rot = t / 1500;
  for (let y = Math.max(VISTA, Math.floor(ky - R)); y < Math.min(CACCIA_H, ky + R); y += 1) for (let x = Math.max(0, Math.floor(kx - R * 1.5)); x < Math.min(CACCIA_W, kx + R * 1.5); x += 1) {
    const dx = (x - kx) / 1.5, dy = y - ky, q = Math.hypot(dx, dy) / R;
    if (q >= 1) continue;
    const a = Math.atan2(dy, dx), arm = Math.sin(a * 2 + q * 8 - rot) * 0.5 + 0.5, k = cl((1 - q) * 1.5) * (0.24 + arm * 0.6) + (smooth(x + t / 90, y, 7, 5) - 0.5) * 0.3;
    if (k > 0.1) dab(s, x, y, q < 0.22 ? "#20283e" : arm > 0.55 ? "#dfe6f4" : "#5c6a88", cl(k, 0, 0.82));
  }
  if (Math.floor(t / 110) % 17 < 1 + c.stage * 2) { bolt(s, kx + (grain(Math.floor(t / 110), 1) - 0.5) * 26, Math.max(VISTA, ky - 12), Math.min(CACCIA_H, ky + 14), Math.floor(t / 110), "#fff8c8", 1); }
  s.ring(kx, ky, 9, 6, "#ff6a5a");
  if (c.hail || c.dents >= 4) for (let i = 0; i < 26; i += 1) { const y = (grain(i, 2) * 60 + t / 7) % 34; s.p(mx - 24 + grain(i, 1) * 48, my - 26 + y, 2, 2, "#ffffff"); }
  vista(s, v, t, night);
  s.p(0, VISTA - 1, CACCIA_W, 1, "#0a0e18");
  s.self = 0, s.flush(g);
}
const coreD = (c: Chase) => Math.hypot(c.me[0] - c.core[0], c.me[1] - c.core[1]);
/** Quello che si vede dal parabrezza: il temporale vero, grande quanto è vicino. */
function vista(s: Pix, v: CacciaView, t: number, night: boolean) {
  const { c } = v, sky = skyAt(v.hour, "sereno"), d = coreD(c), W = CACCIA_W, dx = c.core[0] - c.me[0], X = W / 2 + cl(dx / 7, -1, 1) * W * 0.36, k = cl(1.5 / (d * 0.42 + 0.7), 0.16, 1.5), w = 62 * k + 34, top = VISTA - 14 - 74 * Math.min(1, k * (0.6 + c.stage * 0.7)), hy = VISTA - 13;
  for (let y = 0; y < VISTA; y += 1) for (let x = 0; x < W; x += 1) {
    const q = cl(y / hy + (bayer(x, y) - 0.5) * 0.12);
    let col: C = y > hy ? mix(night ? "#141c2c" : "#7a8a44", "#2a3424", cl((y - hy) / 14 + (smooth(x + c.turn * 60, y, 9, 3) - 0.5) * 0.7)) : q < 0.5 ? mix(sky.top, sky.mid, q * 2) : mix(sky.mid, mix(sky.low, "#a8c8b0", 0.35), q * 2 - 1);
    if (y <= hy) {
      const e = (x - X) / w, j = (smooth(x, y - t / 260, 8, c.seed % 31) - 0.5) * 0.34 + (smooth(x, y, 3.5, 4) - 0.5) * 0.14;
      const aq = (x - X - 34 * Math.sign(c.v[0]) * k) / (w * 2.2), an = y > top - 6 * (1 - aq * aq) + j * 9 && y < top + 13 * (1 - Math.abs(aq) ** 1.4) + j * 12 && Math.abs(aq) < 1, body = Math.abs(e) * (1.15 - cl((y - top) / (hy - top)) * 0.42) + j < 0.62 && y > top;
      if (body || an) { const l = cl(0.62 - e * 0.55 - ((y - top) / (hy - top)) * 0.55 + j * 0.9 + (an ? 0.22 : 0)), f = Math.floor(cl(l + (bayer(x, y) - 0.5) * 0.14) * 6) / 6; col = night ? mix("#10162a", "#5a688c", f) : f < 0.5 ? mix("#2c3650", "#8290aa", f * 2) : mix("#8290aa", "#ffffff", f * 2 - 1); }
      if (y > hy - 22 * Math.min(1, k + 0.3) && Math.abs(e) < 0.5) col = mix(col, "#3a465e", 0.62 - Math.abs(e) * 0.6 + ((x * 3 + y + Math.floor(t / 60)) % 5 === 0 ? 0.16 : 0));
    }
    s.dot(x, y, col);
  }
  if (Math.floor(t / 130) % 13 < 1 + c.stage) bolt(s, X + (grain(Math.floor(t / 130), 4) - 0.5) * w * 0.8, Math.round((top + hy) / 2), hy, Math.floor(t / 130), "#fff8d8", d < 3 ? 2 : 1);
  if (c.stage > 0.72) { for (let y = 0; y < 24 * k; y += 1) { const q = y / (24 * k); s.p(X - w * 0.2 + Math.sin(t / 500 + q * 3) * 5 * q - (5 - q * 4) * k, hy - 24 * k + y, (10 - q * 8) * k, 1, tone("#3a4660", -q * 0.2)); } if (c.stage > 0.86) s.disc(X - w * 0.2 + Math.sin(t / 500 + 3) * 5, hy, 6 * k, 2, "#a08a6a"); }
  if (v.tape) { for (let y = Math.floor(t / 30) % 3; y < VISTA; y += 3) s.veil(0, y, W, 1, "#000000", 0.2); write(s, W - 34, 6, "ARCHIVIO".slice(0, 4), "#ffffff"), s.disc(W - 41, 8, 2, 2, Math.floor(t / 500) % 2 ? "#ff3a3a" : "#5a1c1c"); }
  // la pellicola e le sonde rimaste, e l'ora del turno
  for (let i = 0; i < 3; i += 1) s.p(5 + i * 9, 5, 7, 6, i < c.film ? "#ffd23d" : "#3a3a4a"), s.p(7 + i * 9, 7, 3, 2, "#141a28");
  for (let i = 0; i < 2; i += 1) s.disc(38 + i * 11, 8, 4, 2.6, i < c.probes ? "#ff8a3a" : "#3a3a4a");
  void chaseScore;
}
