// L'ufficio: terzo piano, una porta con il vetro smerigliato, le lame di luce delle veneziane sul muro, l'insegna che lampeggia
// fuori dalla finestra. Chi ha bussato aspetta sulla sedia. Quello che si compra si vede: attrezzi, lampade, tende, compagnia.
import type { AgencyView, Gear, SetKey } from "../../shared/agency.ts";
import type { Face } from "../../shared/crowd.ts";
import { sculpt } from "./blob.ts";
import { clue } from "./agency-icons.ts";
import { cat, person, under } from "./folk-art.ts";
import { t as tr } from "./i18n.ts";
import { bayer, grain, mix, Pix, rnd, skyAt, tone, type C } from "./pix.ts";
import { write, wordW } from "./towns-art.ts";

export const OFF_W = 480;
export const OFF_H = 184;
const F = 124;
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export type OfficeView = { sign: string; setup: Record<SetKey, string>; gear: Gear[]; hour: number; sky: string; /** quanti casi aperti */ cases: number; /** le facce appese al sughero */ pinned: Face[]; client: Face | null; second: boolean };
export const officeOf = (v: AgencyView): OfficeView => ({ sign: tr(v.sign), setup: v.setup, gear: v.gear, hour: v.townHour, sky: v.sky, cases: v.cases.length, pinned: v.cases.flatMap((c) => c.suspects.map((s) => s.face)).slice(0, 7), client: v.offers[0]?.client.face ?? null, second: v.offers.length > 1 });
/** Dove si tocca. */
export const OFFICE_SPOTS = { porta: { x: 16, y: 40, w: 50, h: 88 }, sedia: { x: 98, y: 94, w: 44, h: 58 }, telefono: { x: 236, y: 106, w: 40, h: 26 }, sughero: { x: 296, y: 20, w: 112, h: 68 }, schedario: { x: 414, y: 70, w: 54, h: 60 }, attacca: { x: 68, y: 60, w: 26, h: 70 }, registro: { x: 150, y: 128, w: 84, h: 36 } } as const;

const NEON: Record<string, C> = { rossa: "#ff4a5a", verde: "#4affa0", azzurra: "#4ad8ff", ambra: "#ffb42a" };
const WIN = { x: 172, y: 20, w: 108, h: 70 };
const walls: Record<string, (s: Pix) => void> = {
  intonaco: (s) => { s.plaster(0, 0, OFF_W, F, "#7a8478", 0.06, 7); for (const [x, y] of [[92, 20], [290, 98], [440, 30]] as const) { for (let i = 0; i < 26; i += 1) s.veil(x + grain(i, 2) * 26, y + grain(i, 3) * 20, 5, 2, "#4e564c", 0.3); s.line(x, y, x + 9, y + 12, "#525a50"), s.line(x + 9, y + 12, x + 6, y + 22, "#525a50"); } },
  righe: (s) => { s.p(0, 0, OFF_W, F, "#6a4450"); for (let x = 0; x < OFF_W; x += 12) s.p(x, 0, 5, F, "#7c5260"), s.p(x + 5, 0, 1, F, "#a87a70"), s.p(x + 11, 0, 1, F, "#583844"); },
  legno: (s) => { s.wood(0, 0, OFF_W, F, "#7a5034", { step: 9, vert: true, seed: 12 }); for (let x = 0; x < OFF_W; x += 54) s.p(x, 0, 3, F, "#4a2e1c"), s.p(x + 3, 0, 1, F, "#a87650"); },
  mattoni: (s) => s.bricks(0, 0, OFF_W, F, "#8a4c3a", { bw: 11, bh: 5, vary: 0.17, seed: 8 }),
  blu: (s) => { s.plaster(0, 0, OFF_W, F, "#34466e", 0.045, 9); for (let y = 6; y < F; y += 12) for (let x = (y % 24 ? 4 : 12); x < OFF_W; x += 16) s.dot(x, y, "#8a90b8"), s.dot(x + 1, y, "#5a6494"); },
};
type Prop = (s: Pix, x: number, y: number) => void;
/** Gli attrezzi, ognuno al suo posto fisso. */
const KIT: Record<Gear, (s: Pix) => void> = {
  trench: () => {},
  giornale: (s) => { s.p(204, 115, 20, 4, "#d8d2bc"), s.p(204, 115, 20, 1, "#f4f0e0"), s.p(204, 118, 20, 1, "#8a8470"), s.p(206, 116, 8, 1, "#2a2832"), s.dot(217, 116, "#1a1622"), s.dot(221, 116, "#1a1622"); },
  gomma: (s) => { for (const x of [70, 82]) s.p(x, 128, 10, 4, "#3a5a6a"), s.p(x, 126, 5, 3, "#4a7084"), s.p(x, 132, 11, 2, "#e8d8b0"), s.p(x + 5, 128, 3, 1, "#e8ecf0"); },
  binocolo: (s) => { for (const x of [420, 427]) s.p(x, 62, 6, 9, "#2a2832"), s.p(x, 62, 6, 1, "#c8a050"), s.p(x, 69, 6, 2, "#c8a050"); s.p(426, 64, 1, 3, "#c8a050"); },
  tele: (s) => { s.box(436, 63, 11, 8, "#1c1a22", 0.35), s.p(436, 65, 11, 1, "#8a8478"), s.box(446, 64, 13, 6, "#2a2832", 0.3), s.p(458, 63, 2, 8, "#4a4854"), s.p(450, 64, 1, 6, "#c83a4a"), s.dot(459, 66, "#8ac8f0"); },
  termos: (s) => { s.cyl(276, 105, 7, 14, "#2f7a5a"), s.p(276, 102, 7, 3, "#d8dce0"), s.p(276, 110, 7, 2, "#e8d8a0"); },
  torcia: (s) => { s.p(296, 114, 10, 4, "#d8a030"), s.p(296, 114, 10, 1, "#ffe08a"), s.p(292, 113, 4, 6, "#8a929e"), s.p(292, 114, 1, 4, "#fff8d0"); },
  registratore: (s) => { s.box(256, 113, 15, 6, "#4a4e5c", 0.3), s.disc(260, 115, 2, 2, "#1a1622"), s.disc(266, 115, 2, 2, "#1a1622"), s.dot(260, 115, "#e8e4d8"), s.dot(266, 115, "#e8e4d8"), s.p(269, 118, 2, 1, "#ff4a5a"); },
  rubrica: (s) => { s.p(190, 111, 11, 8, "#8a3a2c"), s.p(190, 111, 11, 1, "#c86a50"), s.p(200, 112, 2, 6, "#f0e8d0"); for (let i = 0; i < 4; i += 1) s.p(202, 112 + i * 2, 1, 1, ["#ff6a5a", "#ffd23d", "#4ad8a0", "#6aa8ff"][i]!); },
  polvere: (s) => { s.cyl(403, 108, 8, 10, "#c8d0d8"), s.p(403, 106, 8, 3, "#5a626e"), s.p(404, 112, 6, 3, "#f0ece0"), s.line(399, 118, 410, 104, "#a87040"), s.disc(411, 103, 2, 2, "#3a2c28"); },
};
const lamps: Record<string, Prop> = {
  verde: (s, x, y) => { s.p(x - 5, y - 2, 11, 2, "#a87c28"), s.p(x - 5, y - 2, 11, 1, "#f0d070"), s.p(x, y - 14, 1, 12, "#d8b050"); for (let i = 0; i < 6; i += 1) s.p(x - 10 + i * 0.8, y - 14 - i, 21 - i * 1.6, 1, tone("#1e8a5a", 0.1 + i * 0.06)); s.g(x - 9, y - 13, 19, 1, "#fffbe0"), s.dot(x + 5, y - 10, "#f0d070"); },
  molla: (s, x, y) => { s.disc(x, y - 1, 6, 2, "#8a1a22"), s.line(x, y - 2, x - 8, y - 14, "#d83040", 2), s.line(x - 8, y - 14, x + 4, y - 24, "#d83040", 2), s.disc(x - 8, y - 14, 1, 1, "#f0f0f0"); for (let i = 0; i < 6; i += 1) s.p(x + 3 - i * 0.6, y - 25 + i, 6 + i * 1.3, 1, tone("#d83040", 0.2 - i * 0.06)); s.g(x + 1, y - 19, 12, 1, "#fffbe0"); },
  carta: (s, x, y) => { s.p(x - 3, y - 2, 7, 2, "#5a3a24"); for (let i = 0; i < 17; i += 1) { const w = 6 + Math.sin((i / 16) * Math.PI) * 7; s.g(x - w + 0.5, y - 3 - i, w * 2, 1, i % 4 === 0 ? "#e8b870" : "#ffeec0", 230); } s.p(x - 5, y - 20, 11, 1, "#5a3a24"); },
  ottone: (s, x, y) => { s.disc(x, y - 1, 6, 2, "#c8a040"), s.p(x, y - 18, 1, 17, "#e8c868"); for (let i = 0; i < 8; i += 1) s.p(x - 3 - i * 0.8, y - 23 + i, 7 + i * 1.6, 1, tone("#e0b450", 0.2 - i * 0.05)); s.g(x - 8, y - 15, 17, 1, "#fff4c8"); for (let i = 0; i < 5; i += 1) s.dot(x + 5, y - 14 + i * 2, "#f0d890"); },
  lava: (s, x, y) => { s.p(x - 4, y - 4, 9, 4, "#8a929e"), s.p(x - 4, y - 4, 9, 1, "#e8ecf4"); for (let i = 0; i < 16; i += 1) { const w = 3.4 - Math.abs(i - 5) * 0.16; s.g(x - w + 0.5, y - 5 - i, w * 2, 1, "#6a2a8a", 220); } s.p(x - 2, y - 24, 5, 3, "#8a929e"); },
};
const chairs: Record<string, Prop> = {
  legno: (s, x, y) => { s.p(x - 10, y - 24, 2, 24, "#7a4a28"), s.p(x - 8, y - 23, 1, 10, "#a87040"), s.p(x - 10, y - 24, 5, 3, "#a87040"), s.p(x - 10, y - 18, 4, 2, "#a87040"), s.p(x - 10, y - 10, 20, 3, "#a87040"), s.p(x - 10, y - 10, 20, 1, "#d8a068"), s.p(x + 8, y - 7, 2, 7, "#7a4a28"), s.p(x - 5, y - 7, 1, 6, "#5a3418"), s.p(x + 4, y - 7, 1, 6, "#5a3418"); },
  pelle: (s, x, y) => { s.box(x - 13, y - 28, 7, 24, "#6a2a24", 0.3), s.box(x - 9, y - 11, 22, 7, "#7a322a", 0.3), s.box(x - 8, y - 17, 18, 5, "#8a3c32", 0.3); for (let i = 0; i < 6; i += 1) s.dot(x - 11, y - 26 + i * 4, "#e8c060"), s.dot(x - 7 + i * 3, y - 5, "#e8c060"); s.p(x - 10, y - 4, 2, 4, "#3a1c14"), s.p(x + 9, y - 4, 2, 4, "#3a1c14"); },
  cinema: (s, x, y) => { s.box(x - 12, y - 30, 6, 22, "#a02438", 0.35), s.box(x - 8, y - 12, 18, 4, "#b83048", 0.3), s.p(x - 13, y - 30, 8, 1, "#e8b050"), s.p(x - 3, y - 8, 4, 8, "#2a2832"), s.p(x - 9, y - 1, 16, 1, "#5a5868"), s.p(x + 7, y - 17, 5, 2, "#7a4a28"), write(s, x - 11, y - 25, "9", "#e8b050"); },
  vimini: (s, x, y) => { for (let j = 0; j < 20; j += 1) for (let i = 0; i < 6; i += 1) s.dot(x - 12 + i, y - 28 + j, (i + j) % 2 ? "#d8b070" : "#a87c40"); for (let j = 0; j < 9; j += 1) for (let i = 0; i < 22; i += 1) s.dot(x - 11 + i, y - 11 + j, (i + j) % 2 ? "#d8b070" : "#a87c40"); s.p(x - 11, y - 11, 22, 1, "#f0d8a0"), s.p(x - 8, y - 14, 17, 3, "#e8e0c8"), s.p(x - 10, y - 2, 2, 2, "#8a6430"), s.p(x + 8, y - 2, 2, 2, "#8a6430"); },
  barbiere: (s, x, y) => { s.box(x - 12, y - 31, 6, 20, "#e8e4dc", 0.3), s.p(x - 11, y - 29, 3, 16, "#c83a4a"), s.box(x - 9, y - 13, 20, 5, "#c83a4a", 0.3), s.p(x - 3, y - 8, 6, 6, "#a8b0bc"), s.p(x - 2, y - 8, 2, 6, "#ffffff"), s.disc(x, y - 1, 9, 2, "#8a929e"), s.p(x + 9, y - 9, 2, 6, "#a8b0bc"), s.p(x + 9, y - 3, 6, 2, "#a8b0bc"), s.p(x - 13, y - 35, 6, 4, "#e8e4dc"); },
};
const friends: Record<string, (s: Pix, t: number) => void> = {
  nessuno: () => {},
  gatto: (s, t) => cat(s, 434, 71, "#d8964e", Math.floor(t / 9000) % 3 !== 0, Math.sin(t / 500)),
  cane: (s, t) => {
    const b = Math.sin(t / 900) > 0 ? 0 : 1;
    under(s, 326, 165, 15, 0.4), sculpt(s, [{ x: 326, y: 159 - b * 0.4, rx: 14, ry: 6 + b * 0.4, c: "#a86a3c" }, { x: 338, y: 161, rx: 6, ry: 4, z: 1, c: "#a86a3c" }], { fur: 0.05 });
    sculpt(s, [{ x: 311, y: 159, rx: 7, ry: 5, z: 5, c: "#b87a48" }, { x: 305, y: 161, rx: 4, ry: 3, z: 9, c: "#e0c0a0" }]); s.p(313, 157, 4, 8, "#5a3420"), s.p(301, 160, 2, 2, "#1a1218"), s.p(307, 157, 3, 1, "#1a1218"), s.line(340, 160, 347, 157 + Math.sin(t / 400) * 2, "#a86a3c", 2);
  },
  ficus: (s) => { s.box(284, 112, 14, 14, "#b05a38", 0.3), s.p(283, 111, 16, 2, "#d87a50"), s.line(291, 111, 290, 78, "#6a4a30", 2), s.line(290, 96, 283, 84, "#6a4a30"), s.line(290, 90, 298, 76, "#6a4a30"); const r = rnd(4); for (let i = 0; i < 44; i += 1) { const [x, y] = [280 + r() * 22, 62 + r() * 32]; s.p(x, y, 3, 2, i % 3 ? "#3a8a4a" : "#5ab060"), s.dot(x + 1, y, "#8ad080"); } },
  pesce: (s, t) => { s.disc(436, 62, 9, 8, "#2a5a78"), s.disc(436, 62, 8, 7, "#4a90b0"), s.p(430, 54, 13, 2, "#c8e8f4"), s.disc(436, 68, 5, 1, "#d8c090"); const a = t / 1300; const [x, y] = [436 + Math.cos(a) * 4, 61 + Math.sin(a * 1.7) * 2]; const d = Math.sin(a) < 0 ? 1 : -1; s.p(x - 2, y - 1, 4, 3, "#ff8a3a"), s.p(x - 2, y - 1, 4, 1, "#ffc070"), s.p(x - d * 3, y - 1, 1, 3, "#ff8a3a"), s.dot(x + d, y, "#1a1218"); s.line(431, 58, 433, 56, "#ffffff"); for (let i = 0; i < 2; i += 1) s.dot(439, 66 - ((t / 200 + i * 5) % 10), "#d8f4ff"); },
  corvo: (s, t) => { const n = Math.sin(t / 700) > 0.6 ? 1 : 0; const [x, y] = [81, 56]; s.p(x - 3, y - 7, 8, 6, "#1c1c2c"), s.p(x - 6, y - 4, 5, 3, "#1c1c2c"), s.p(x + 2, y - 11 + n, 5, 5, "#1c1c2c"), s.p(x + 7, y - 9 + n, 3, 1, "#6a6e80"), s.dot(x + 5, y - 10 + n, "#f0f0ff"), s.p(x - 2, y - 7, 6, 1, "#4a4e78"), s.p(x, y - 1, 1, 2, "#8a8478"), s.p(x + 2, y - 1, 1, 2, "#8a8478"); },
};
/** Le tende: davanti alla finestra già dipinta. Tornano quanta luce lasciano passare, a strisce o no. */
const drapes: Record<string, (s: Pix) => void> = {
  veneziane: (s) => { for (let j = 0; j < WIN.h; j += 5) s.p(WIN.x, WIN.y + j, WIN.w, 2, "#b8b098"), s.p(WIN.x, WIN.y + j, WIN.w, 1, "#e0d8c0"), s.p(WIN.x, WIN.y + j + 2, WIN.w, 1, "#4a4638"); for (const x of [18, 88]) s.p(WIN.x + x, WIN.y, 1, WIN.h, "#e8e0c8"); s.p(WIN.x + WIN.w - 6, WIN.y, 1, WIN.h + 10, "#e8e0c8"), s.disc(WIN.x + WIN.w - 6, WIN.y + WIN.h + 10, 1, 2, "#c8a050"); },
  storte: (s) => { drapes.veneziane!(s); s.line(WIN.x + 40, WIN.y + 40, WIN.x + 86, WIN.y + 47, "#4a4638", 1), s.line(WIN.x + 40, WIN.y + 38, WIN.x + 86, WIN.y + 45, "#b8b098", 2), s.line(WIN.x + 40, WIN.y + 37, WIN.x + 86, WIN.y + 44, "#e0d8c0", 1); },
  velluto: (s) => { for (const [x, d] of [[WIN.x - 8, 1], [WIN.x + WIN.w - 24, -1]] as const) for (let i = 0; i < 32; i += 1) { const k = d > 0 ? i : 31 - i; const h = WIN.h + 28 - (k > 22 ? (k - 22) * 1 : 0); s.p(x + i, WIN.y - 6, 1, h, tone("#7a1c30", Math.sin(i * 0.95) * 0.24)); } s.p(WIN.x - 12, WIN.y - 9, WIN.w + 24, 4, "#c8a050"), s.p(WIN.x - 12, WIN.y - 9, WIN.w + 24, 1, "#f0d890"); for (const x of [WIN.x - 13, WIN.x + WIN.w + 12]) s.disc(x, WIN.y - 7, 3, 3, "#d8b050"); for (const x of [WIN.x - 8, WIN.x + WIN.w - 24]) s.p(x, WIN.y + 46, 32, 2, "#c8a050"); },
  lino: (s) => { for (let i = 0; i < WIN.w; i += 1) { const k = Math.sin(i * 0.5) * 0.5 + 0.5; for (let j = 0; j < WIN.h + 6; j += 1) s.veil(WIN.x + i, WIN.y - 2 + j, 1, 1, "#f0ead8", i < 30 || i > WIN.w - 31 ? 0.72 + k * 0.2 : 0.16 + k * 0.1); } s.p(WIN.x - 6, WIN.y - 5, WIN.w + 12, 2, "#a87c4a"); },
  nuda: () => {},
};
function board(s: Pix, v: OfficeView) {
  const { x, y, w, h } = OFFICE_SPOTS.sughero;
  s.veil(x + 4, y + 4, w - 4, h - 2, "#04060c", 0.4);
  s.p(x + 2, y + 2, w - 4, h - 4, "#6a4424"), s.p(x + 2, y + 2, w - 4, 1, "#c08a54"), s.p(x + 5, y + 5, w - 10, h - 10, "#b08048");
  for (let i = 0; i < 1400; i += 1) { const [a, b] = [x + 5 + grain(i, 1) * (w - 10), y + 5 + grain(i, 2) * (h - 10)]; s.dot(a, b, ["#8a5e30", "#d0a068", "#9a6c3a"][i % 3]!); }
  const r = rnd(5 + v.cases);
  const pins: [number, number][] = [];
  const n = Math.max(3, Math.min(9, v.cases * 4 + 1));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [x + 9 + (i % 5) * 20 + r() * 5, y + 8 + Math.floor(i / 5) * 27 + r() * 6];
    s.veil(a + 1, b + 1, 13, 15, "#1a1008", 0.5);
    if (i < v.pinned.length) { s.p(a, b, 13, 15, "#f0ece0"); s.p(a + 1, b + 1, 11, 10, ["#7a98b0", "#a89a7a", "#8aa88a", "#a88a98"][i % 4]!); const z = (v.pinned[i]!.id.charCodeAt(1) * 7 + i * 13) % 4; s.disc(a + 6, b + 6, 3, 3, ["#e0b090", "#c08a64", "#94603f", "#e8c4a8"][z]!), s.p(a + 3, b + 2, 7, 3, ["#2a1e20", "#8a5a34", "#c8c4cc", "#a83c2c"][(z + i) % 4]!), s.p(a + 2, b + 9, 9, 2, ["#3a5a8a", "#a83c4c", "#3a7a5a", "#5a4a7a"][(z * 3 + i) % 4]!); s.p(a + 3, b + 12, 7, 1, "#8a8698"); }
    else { s.p(a, b, 12, 9, ["#f4e8a0", "#f0ece0", "#c8e0f0"][i % 3]!); for (let q = 0; q < 3; q += 1) s.p(a + 1, b + 2 + q * 2, 8 - q * 2, 1, "#8a8698"); }
    pins.push([a + 6, b]);
  }
  for (let i = 0; i + 1 < pins.length; i += 1) if (v.cases || i < 1) s.sag(pins[i]![0], pins[i]![1], pins[(i * 2 + 1) % pins.length]![0], pins[(i * 2 + 1) % pins.length]![1], 3, "#e03040");
  for (const [a, b] of pins) s.disc(a, b, 1, 1, "#e03040"), s.dot(a, b - 1, "#ffb0a8");
}
const made = new Map<string, Pix>();
function build(v: OfficeView): Pix {
  const s = new Pix(OFF_W, OFF_H);
  const sky = skyAt(v.hour, v.sky);
  const night = sky.night;
  (walls[v.setup.muro] ?? walls.intonaco!)(s);
  // il soffitto, la cornice, lo zoccolo
  s.p(0, 0, OFF_W, 5, "#4a4238"), s.p(0, 5, OFF_W, 1, "#8a7c68"), s.p(0, 6, OFF_W, 2, "#2a2420");
  if (v.setup.muro !== "legno") { s.wood(0, F - 30, OFF_W, 30, "#5a3a28", { step: 4, vert: true, seed: 6 }); for (let x = 4; x < OFF_W; x += 30) s.p(x, F - 24, 22, 16, "#4a2e20"), s.p(x, F - 24, 22, 1, "#2a1810"), s.p(x, F - 9, 22, 1, "#8a6044"); s.p(0, F - 32, OFF_W, 3, "#7a5238"), s.p(0, F - 32, OFF_W, 1, "#b88460"); }
  s.p(0, F - 4, OFF_W, 4, "#3a2418"), s.p(0, F - 4, OFF_W, 1, "#8a6044");
  // il pavimento: assi in prospettiva
  s.p(0, F, OFF_W, OFF_H - F, "#6a4830");
  for (let y = F; y < OFF_H; y += 1) { const k = (y - F) / (OFF_H - F); for (let x = 0; x < OFF_W; x += 1) { const u = (x - 240) / (0.62 + k * 0.7); const b = Math.floor(u / 17 + 60); const c = tone("#7a5236", (grain(b, Math.floor((y - F + b * 13) / 26), 4) - 0.5) * 0.24 + (grain(Math.floor(u), y >> 1, 5) - 0.5) * 0.08); s.dot(x, y, Math.abs(u / 17 + 60 - b) < 0.05 ? "#3a2416" : c); } }
  s.p(0, F, OFF_W, 1, "#1c100a");
  // il tappeto
  for (let j = 0; j < 34; j += 1) { const w = 250 + j * 1.5; const x = 226 - w / 2; s.p(x, 142 + j, w, 1, j < 2 || j > 31 ? "#c89a50" : "#7a2434"); if (j > 1 && j < 32) for (let i = 4; i < w - 4; i += 1) { const m = (i + Math.round(j * 1.2)) % 22, q = j % 12; if (Math.abs(m - 11) + Math.abs(q - 6) < 4) s.dot(x + i, 142 + j, Math.abs(m - 11) + Math.abs(q - 6) < 2 ? "#e0b860" : "#a83c4c"); if (i < 9 || i > w - 10) s.dot(x + i, 142 + j, "#3a4a78"); } }
  // la finestra, e la città fuori
  s.p(WIN.x - 5, WIN.y - 5, WIN.w + 10, WIN.h + 10, "#4a3020"), s.p(WIN.x - 5, WIN.y - 5, WIN.w + 10, 1, "#a87850"), s.p(WIN.x - 9, WIN.y + WIN.h + 4, WIN.w + 18, 4, "#7a5238"), s.p(WIN.x - 9, WIN.y + WIN.h + 4, WIN.w + 18, 1, "#c08a5c");
  s.self = 235, s.fade(WIN.x, WIN.y, WIN.w, WIN.h, sky.top, sky.low, 7);
  const r = rnd(44);
  for (let k = 0; k < 2; k += 1) for (let x = WIN.x - 4; x < WIN.x + WIN.w; ) { const w = 10 + r() * 14; const h = (k ? 14 : 28) + r() * 22; const [a, b] = [Math.max(WIN.x, x), Math.min(WIN.x + WIN.w, x + w)]; const c = k ? tone(sky.near, -0.1) : sky.far; s.p(a, WIN.y + WIN.h - h, b - a, h, c); for (let q = WIN.y + WIN.h - h + 3; q < WIN.y + WIN.h - 2; q += 4) for (let i = a + 2; i < b - 2; i += 3) if (r() < (night > 0.4 ? 0.34 : 0.1)) s.p(i, q, 1, 2, night > 0.4 ? ["#ffd890", "#ffc060", "#a8d8ff"][Math.floor(r() * 3)]! : "#c8d8e8"); x += w + 1; }
  s.self = 0;
  s.p(WIN.x + WIN.w / 2 - 1, WIN.y, 3, WIN.h, "#4a3020"), s.p(WIN.x + WIN.w / 2 - 1, WIN.y, 1, WIN.h, "#8a6044"), s.p(WIN.x, WIN.y + 24, WIN.w, 2, "#4a3020"), s.p(WIN.x, WIN.y + 24, WIN.w, 1, "#8a6044");
  // la porta, con il vetro smerigliato e il nome che si legge da fuori
  { const x = 20, y = 44; s.p(x - 5, y - 5, 54, F - y + 5, "#4a2e1c"), s.p(x - 5, y - 5, 54, 1, "#a87850"), s.p(x - 5, y - 5, 1, F - y + 5, "#8a6044"), s.wood(x, y, 44, F - y, "#7a4e30", { step: 6, vert: true, seed: 3 }), s.p(x + 5, y + 6, 34, 36, "#2a1810"), s.self = 90, s.p(x + 6, y + 7, 32, 34, "#a8b4b0"); for (let j = 0; j < 34; j += 1) for (let i = 0; i < 32; i += 1) if (bayer(i, j) > 0.2) s.dot(x + 6 + i, y + 7 + j, "#c0ccc4"); s.self = 0; const nm = [...v.sign.toUpperCase().replace(/[^A-Z&' ]/g, "").split(" ")].filter((q) => wordW(q) < 30).slice(0, 3); nm.forEach((q, i) => { const w = wordW(q); const b = new Pix(32, 7); b.a.fill(0xff000000), write(b, 1, 1, q, 0x1c1a22); for (let j = 0; j < 7; j += 1) for (let c = 0; c < 32; c += 1) { const z = b.a[j * 32 + c]!; if (z !== 0xff000000) s.dot(x + 22 + Math.floor(w / 2) - c + 1, y + 12 + i * 9 + j, z); } }); s.box(x + 7, y + 50, 30, 24, "#6a4228", 0.3), s.disc(x + 39, y + 48, 2, 2, "#e0b850"), s.p(x + 36, y + 53, 5, 7, "#c8a040"), s.dot(x + 38, y + 56, "#1a1008"); }
  // la licenza incorniciata, l'orologio, un calendario
  s.p(112, 34, 26, 20, "#1c1614"), s.p(114, 36, 22, 16, "#f0e8cc"), s.p(118, 39, 14, 1, "#5a5460"), s.p(116, 42, 18, 1, "#a09888"), s.p(116, 44, 18, 1, "#a09888"), s.p(116, 46, 12, 1, "#a09888"), s.disc(131, 48, 2, 2, "#c83a4a");
  s.disc(147, 30, 9, 9, "#2a2024"), s.disc(147, 30, 7, 7, "#f0ead8"); for (let i = 0; i < 12; i += 1) s.dot(147 + Math.cos(i / 1.91) * 6, 30 + Math.sin(i / 1.91) * 6, "#1a1622"); { const a = ((v.hour % 12) / 12) * 6.283 - 1.571; s.line(147, 30, 147 + Math.cos(a) * 3, 30 + Math.sin(a) * 3, "#1a1622"), s.line(147, 30, 147 + Math.cos((v.hour % 1) * 6.283 - 1.571) * 5, 30 + Math.sin((v.hour % 1) * 6.283 - 1.571) * 5, "#c83a4a"); }
  board(s, v);
  // l'attaccapanni
  s.p(80, 62, 2, 66, "#4a2e1c"), s.p(80, 62, 1, 66, "#8a6044"), s.disc(81, 128, 8, 2, "#3a2418"), s.disc(81, 60, 2, 2, "#c89050"); for (const d of [-1, 1]) s.line(81, 68, 81 + d * 7, 64, "#6a4228", 1);
  { const c: C = v.gear.includes("trench") ? "#a89a7c" : "#4a4a5c"; for (let j = 0; j < 40; j += 1) s.p(73 - j * 0.12, 68 + j, 11 + j * 0.24, 1, tone(c, (j % 9 === 0 ? -0.1 : 0) - j * 0.004)); s.p(78, 68, 1, 40, tone(c, -0.35)), s.p(72, 84, 13, 2, tone(c, -0.45)), s.p(74, 66, 8, 3, tone(c, 0.2)), s.p(73, 70, 1, 30, tone(c, 0.25)), s.line(83, 70, 88, 92, tone(c, -0.2), 3); s.p(84, 58, 11, 2, "#2a2422"), s.p(86, 54, 7, 4, "#4a4038"), s.p(86, 57, 7, 1, "#1c1820"); }
  // lo schedario
  { const { x, y } = { x: 416, y: 72 }; s.veil(x + 48, y + 4, 6, F - y + 4, "#04060c", 0.4); for (const dx of [0, 24]) { s.box(x + dx, y, 24, F - y + 4, "#5a6a5c", 0.3); for (let j = 0; j < 4; j += 1) s.p(x + dx + 2, y + 2 + j * 13, 20, 12, "#6a7c6c"), s.p(x + dx + 2, y + 2 + j * 13, 20, 1, "#a0b4a0"), s.p(x + dx + 2, y + 13 + j * 13, 20, 1, "#3a463c"), s.p(x + dx + 8, y + 5 + j * 13, 8, 3, "#e8e0c0"), s.p(x + dx + 9, y + 10 + j * 13, 6, 1, "#c8ccd0"); } s.p(x + 26, y + 14, 23, 12, "#4a584c"), s.p(x + 27, y + 11, 20, 4, "#e8e0c8"); for (let i = 0; i < 5; i += 1) s.p(x + 28 + i * 4, y + 9 + (i % 2), 3, 3, ["#e8b050", "#c83a4a", "#4a8ab0", "#5aa06a", "#e8e0c8"][i]!); }
  for (const k of ["binocolo", "tele", "polvere"] as const) if (v.gear.includes(k)) KIT[k](s);
  // la scrivania, vista di fronte
  { const [x, y, w] = [148, 119, 148]; s.veil(x - 4, y + 41, w + 12, 5, "#04060c", 0.5); s.depth = 160; s.wood(x, y, w, 6, "#8a5836", { step: 6, seed: 2 }), s.p(x, y, w, 1, "#d8a068"), s.p(x, y + 6, w, 2, "#2a160c"); for (const dx of [4, w - 44]) { s.wood(x + dx, y + 8, 40, 34, "#6a4028", { step: 5, vert: true, seed: 9 }); for (let j = 0; j < 3; j += 1) s.p(x + dx + 3, y + 10 + j * 10, 34, 9, "#7a4c30"), s.p(x + dx + 3, y + 10 + j * 10, 34, 1, "#b07c54"), s.p(x + dx + 3, y + 18 + j * 10, 34, 1, "#3a2014"), s.p(x + dx + 16, y + 14 + j * 10, 8, 1, "#e0b850"); } s.p(x + 44, y + 8, w - 88, 26, "#4a2c1c"), s.p(x + 44, y + 8, w - 88, 1, "#2a160c"); for (let i = 0; i < 4; i += 1) s.p(x + 48 + i * 14, y + 12, 11, 18, "#56341f"), s.p(x + 48 + i * 14, y + 12, 11, 1, "#7a4c30"); }
  // sulla scrivania: carte, macchina da scrivere, telefono, tazza
  s.p(172, 116, 17, 3, "#d8d4c8"), s.p(173, 114, 16, 2, "#c0baa8"), s.p(174, 113, 14, 1, "#e8e4d8"), s.p(176, 111, 9, 2, "#c83a4a");
  s.box(238, 110, 16, 8, "#1c1a22", 0.3), s.p(236, 106, 20, 4, "#1c1a22"), s.p(236, 106, 5, 6, "#2a2832"), s.p(251, 106, 5, 6, "#2a2832"), s.p(237, 106, 18, 1, "#6a6878"), s.disc(246, 114, 3, 3, "#d8d4c8"), s.disc(246, 114, 1, 1, "#1c1a22");
  s.box(284, 112, 7, 7, "#e8e4d8", 0.3), s.p(284, 112, 7, 1, "#5a3018"), s.ring(292, 115, 2, 2, "#d0ccc0");
  for (const k of ["giornale", "termos", "torcia", "registratore", "rubrica"] as const) if (v.gear.includes(k)) KIT[k](s);
  (lamps[v.setup.lampada] ?? lamps.verde!)(s, 162, 119);
  s.depth = 0;
  (chairs[v.setup.sedia] ?? chairs.legno!)(s, 120, 152);
  if (v.gear.includes("gomma")) KIT.gomma(s);
  // una scatola di cose trovate, vicino allo schedario
  s.box(360, 128, 34, 18, "#b8894e", 0.3), s.p(360, 128, 34, 2, "#7c5730"), s.p(366, 134, 20, 8, "#f0e8d0"), s.p(368, 136, 14, 1, "#5a5460"), s.p(368, 139, 10, 1, "#a09888"); clue(s, "guanto", 356, 111), clue(s, "chiave", 372, 114); s.p(360, 130, 34, 2, "#d8a868");
  drapes[v.setup.tende]?.(s);
  // la luce
  s.ambient(mix("#8a90c0", "#e8e4e0", (1 - night) * 0.7), 0.62 + (1 - night) * 0.18, mix("#7a7090", "#d8d0c8", (1 - night) * 0.7), 0.56 + (1 - night) * 0.16);
  const warm: C = v.setup.lampada === "lava" ? "#d090ff" : v.setup.lampada === "carta" ? "#ffd0a0" : "#ffe0a0";
  s.lamp(166, 108, 84, warm, 0.8, 0.9), s.lamp(162, 114, 26, warm, 0.3, 0.7);
  s.lamp(352, 30, 62, "#ffe8c0", 0.62, 0.8), s.lamp(40, 66, 38, "#d8e8ff", 0.4), s.lamp(440, 50, 46, "#ffd8a0", 0.3);
  if (night < 0.5) s.lamp(226, 60, 110, "#f4f0e0", 0.5 * (1 - night));
  s.shade(0, 8, 14, OFF_H, 0.8), s.shade(466, 8, 14, OFF_H, 0.8);
  s.develop(7);
  return s;
}
export function drawOffice(g: G, v: OfficeView, t: number, over: keyof typeof OFFICE_SPOTS | null = null) {
  const key = JSON.stringify([v.sign, v.setup, v.gear, Math.floor(v.hour * 4), v.sky, v.cases, v.pinned.map((p) => p.id)]);
  let s = made.get(key);
  if (!s) { if (made.size > 3) made.clear(); made.set(key, (s = build(v))); }
  s.begin();
  const night = skyAt(v.hour, v.sky).night;
  const neon = NEON[v.setup.insegna];
  const beat = Math.floor(t / 1100) % 2 === 0 && Math.floor(t / 90) % 61 !== 0;
  const bands = v.setup.tende === "veneziane" || v.setup.tende === "storte";
  // pioggia o neve oltre i vetri
  if (/pioggia|temporale/.test(v.sky)) for (let i = 0; i < 50; i += 1) { const [x, y] = [WIN.x + grain(i, 21) * WIN.w, WIN.y + ((grain(i, 22) * 90 + t / 6) % WIN.h)]; if (!bands || (y - WIN.y) % 5 > 2) s.beam(x, y, "#a8c0f0", 0.4), s.beam(x, y + 1, "#a8c0f0", 0.25); }
  if (v.sky === "neve") for (let i = 0; i < 40; i += 1) { const [x, y] = [WIN.x + ((grain(i, 21) * WIN.w + Math.sin(t / 700 + i) * 4 + WIN.w) % WIN.w), WIN.y + ((grain(i, 22) * 90 + t / 40) % WIN.h)]; if (!bands || (y - WIN.y) % 5 > 2) s.g(x, y, 1, 1, "#ffffff"); }
  // l'insegna fuori, vista da dietro, e le sue lame sul muro e sul pavimento
  if (neon && night > 0.15) {
    const k = (beat ? 1 : 0.18) * Math.min(1, night * 1.4);
    for (let y = WIN.y; y < WIN.y + WIN.h; y += 1) { if (bands && (y - WIN.y) % 5 < 3) continue; for (let x = WIN.x; x < WIN.x + WIN.w; x += 1) { const d = Math.hypot(x - WIN.x - 22, (y - WIN.y - 34) * 0.8) / 62; if (d < 1) s.beam(x, y, neon, 0.75 * (1 - d) * k); } }
    for (let j = 0; j < 12; j += 1) { const Y = 32 + j * 7; for (let i = 0; i < 150; i += 1) { const x = 286 + i; const y = Y + i * 0.17; const f = (bands ? 0.3 : 0.11) * k * (1 - i / 150) * (0.6 + 0.4 * Math.sin((i / 150) * 3.1)); for (let q = 0; q < (bands ? 3 : 7); q += 1) s.beam(x, y + q, neon, f); } }
    for (let j = 0; j < 8; j += 1) for (let i = 0; i < 90; i += 1) { const y = F + 6 + j * 6; s.beam(210 + i + j * 9, y, neon, 0.2 * k), s.beam(210 + i + j * 9, y + 1, neon, 0.14 * k); }
  }
  // la gente che aspetta dietro il vetro della porta
  if (v.second) { const x = 42 + Math.sin(t / 2600) * 5; for (let j = 0; j < 30; j += 1) { const w = j < 11 ? 4.5 * Math.sqrt(Math.max(0, 1 - ((j - 6) / 6) ** 2)) + 0.5 : 8 + Math.min(3, (j - 11) * 0.8); s.veil(x - w, 55 + j, w * 2, 1, "#2a3040", 0.55); } }
  // il ventilatore
  { const a = t / 210; s.p(225, 7, 2, 8, "#2a2420"), s.disc(226, 16, 4, 2, "#5a4a3c"); for (let i = 0; i < 4; i += 1) { const q = a + (i * Math.PI) / 2; const [x, y] = [226 + Math.cos(q) * 36, 16 + Math.sin(q) * 5]; s.line(226, 16, x, y, i % 2 ? "#7a5a40" : "#8a6a4c", 2); } }
  type Q = { y: number; f: () => void };
  const l: Q[] = [];
  if (v.client) { const c = v.client; const low = v.setup.sedia; l.push({ y: 152, f: () => (under(s!, 122, 153, 9), person(s!, 118, 152, { face: c }, { pose: "chair", dir: 1, frame: Math.floor(t / 400) })) }); void low; }
  // voi, dietro la scrivania: chi ascolta, chi scrive a macchina
  l.push({ y: 130, f: () => { person(s!, 216, 133, null, { pose: v.client ? "stand" : Math.floor(t / 6000) % 2 ? "cup" : "read", dir: -1, frame: Math.floor(t / 420), seed: 7, kit: { coat: v.gear.includes("trench") ? "trench" : "giacca", hat: "feltro" }, depth: 130 }); } });
  l.sort((a, b) => a.y - b.y).forEach((q) => q.f());
  friends[v.setup.amico]?.(s, t);
  // la polvere nella luce, il fumo della tazza
  for (let i = 0; i < 22; i += 1) { const [x, y] = [130 + grain(i, 31) * 110 + Math.sin(t / 1900 + i) * 6, 70 + ((grain(i, 32) * 60 + t / 260) % 60)]; if (Math.sin(t / 700 + i * 1.7) > 0.2) s.beam(x, y, "#ffe8b0", 0.3); }
  for (let i = 0; i < 3; i += 1) { const z = (t / 2200 + i / 3) % 1; s.fogDisc(287 + Math.sin(z * 7 + i) * 2, 109 - z * 16, 1 + z * 2.5, "#e8e8f4", 0.35 * (1 - z)); }
  if (v.setup.lampada === "lava") for (let i = 0; i < 4; i += 1) { const z = (Math.sin(t / 1700 + i * 1.6) + 1) / 2; s.self = 255, s.disc(162 + Math.sin(t / 1300 + i * 2), 113 - z * 13, 1 + (i % 2), 1 + (i % 2), i % 2 ? "#ff8ad0" : "#ffb0e0"), s.self = 0; }
  // il telefono squilla quando c'è chi aspetta
  if (v.second && t % 5200 < 900) { const d = Math.sin(t / 26) > 0 ? 1 : -1; s.self = 255; for (const [x, y] of [[232, 104], [260, 104]] as const) s.line(x, y, x + (x < 246 ? -4 : 4), y - 4 + d, "#ffd23d"); s.self = 0; }
  if (over) { const b = OFFICE_SPOTS[over]; s.self = 255; for (const [a, q, dx, dy] of [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]] as const) for (let i = 0; i < 7; i += 1) s.dot(a + i * dx, q, "#ffd23d"), s.dot(a, q + i * dy, "#ffd23d"); s.self = 0; }
  s.flush(g);
}
