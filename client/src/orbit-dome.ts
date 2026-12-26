// Le orbite viste da terra: il tetto con le antenne, la cupola dove si tiene puntato un satellite, le luci da riconoscere a occhio nudo,
// il tavolo dove si copiano i numeri. Il cielo e le città vengono da sky-dome.ts.
import { domeXY, GEARS, GEAR_IDS, glintsOf, LINES, STATION_IDS, STATIONS, type GearId, type SatId, type StationId, type Track } from "../../shared/orbit.ts";
import { NUM_LOCALE } from "../../shared/rules.ts";
import { cl, RAD, sat, stars, TAU, type G } from "./orbit-art.ts";
import { bayer, grain, hash, mix, Pix, smooth, tone, type C } from "./pix.ts";
import { bake, dab, falls, type Dome, type DomeView } from "./sky-dome.ts";
import { wordW, write } from "./towns-art.ts";

export const TT_W = 480;
export const TT_H = 270;
type Spot = { x: number; y: number; w: number; h: number };
const halo = (s: Pix, x: number, y: number, r: number, c: C, k: number) => { for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const q = Math.hypot(i, j) / r; if (q < 1) dab(s, Math.round(x + i), Math.round(y + j), c, (1 - q) ** 2 * k); } };

// ------------------------------------------------------------------ gli attrezzi
const pole = (s: Pix, x: number, y0: number, y1: number, c: C = "#a8b0c0") => { s.p(x - 1, y0, 1, y1 - y0, tone(c, 0.3)), s.p(x, y0, 1, y1 - y0, c), s.p(x + 1, y0, 1, y1 - y0, tone(c, -0.4)); };
/** Ogni pezzo, con i piedi in (x, y). */
function gear(s: Pix, k: GearId, x: number, y: number, t = 0) {
  if (k === "dipolo") { s.p(x - 5, y - 4, 11, 4, "#6a5a44"), pole(s, x, y - 46, y - 4, "#b08a5a"), s.line(x, y - 46, x - 18, y - 62, "#e8ecf4", 2), s.line(x, y - 46, x + 18, y - 62, "#c0c8d8", 2), s.p(x - 3, y - 49, 7, 6, "#d8a868"), s.p(x - 3, y - 49, 7, 1, "#f4d8a0"), s.sag(x, y - 42, x + 9, y - 6, 3, "#1c2030"); }
  else if (k === "croce") { s.p(x - 7, y - 3, 15, 3, "#5a6274"), pole(s, x, y - 66, y - 3); for (const q of [-62, -44]) { s.line(x - 17, y + q + 6, x + 17, y + q - 6, "#e8ecf4", 2), s.line(x - 17, y + q - 6, x + 17, y + q + 6, "#a8b4c8", 2), s.p(x - 2, y + q - 2, 5, 5, "#ffd23d"), s.p(x - 2, y + q + 2, 5, 1, "#a8761a"); } }
  else if (k === "yagi") { s.p(x - 5, y - 3, 11, 3, "#5a6274"), pole(s, x, y - 34, y - 3), s.line(x - 24, y - 20, x + 24, y - 52, "#d8a868", 2); for (let i = 0; i < 6; i += 1) { const X = x - 22 + i * 9, Y = y - 21 - i * 6, l = 12 - i; s.line(X - l * 0.5, Y - l * 0.86, X + l * 0.5, Y + l * 0.86, i === 1 ? "#ffd23d" : "#e8ecf4"); } s.p(x - 3, y - 38, 7, 6, "#3a4258"); }
  else if (k === "elica") { s.p(x - 7, y - 3, 15, 3, "#5a6274"), pole(s, x, y - 24, y - 3), s.p(x - 13, y - 27, 27, 3, "#c8ccd8"), s.p(x - 13, y - 25, 27, 1, "#6a7084"), pole(s, x, y - 72, y - 27, "#e8e0d0"); for (let i = 0; i < 90; i += 1) { const a = i * 0.36, Y = y - 29 - i * 0.46; s.p(x + Math.cos(a) * 9, Y, 2, 2, Math.sin(a) > 0 ? "#f0a060" : "#8a4a28"); } }
  else if (k === "padella") { s.p(x - 12, y - 3, 25, 3, "#5a6274"), s.line(x - 9, y - 3, x, y - 20, "#8a92a8", 2), s.line(x + 9, y - 3, x, y - 20, "#6a7288", 2), pole(s, x, y - 34, y - 16); for (let j = -23; j <= 23; j += 1) for (let i = -23; i <= 23; i += 1) { const u = i * 0.94 + j * 0.34, v = -i * 0.34 + j * 0.94, q = Math.hypot(u / 1, v / 0.84); if (q < 23) s.dot(x + i, y - 47 + j, q > 21 ? "#8a92a4" : tone("#dce2ec", 0.1 - ((i + j + 30) / 76) * 0.42 + (Math.floor(q) % 7 === 0 ? -0.12 : 0) + (smooth(i + 40, j + 40, 7, 6) > 0.7 ? -0.1 : 0))); } write(s, x - 14, y - 41, "PIZZA", "#e0a090"), s.line(x - 14, y - 56, x + 8, y - 66, "#5a6274"), s.line(x + 14, y - 38, x + 8, y - 66, "#5a6274"), s.p(x + 6, y - 69, 5, 5, "#c83a3a"), s.p(x + 6, y - 69, 5, 1, "#ff8a7a"); }
  else if (k === "rotore") { s.box(x - 8, y - 14, 17, 14, "#c8702e", 0.3), s.p(x - 6, y - 17, 13, 3, "#8a92a8"), s.p(x - 6, y - 17, 13, 1, "#d8dce8"); for (let i = 0; i < 6; i += 1) s.p(x - 6 + i * 2, y - 15, 1, 1, "#2a3040"); s.g(x + 4, y - 5, 2, 2, Math.floor(t / 500) % 2 ? "#5aff9a" : "#1c4a30"), s.p(x - 5, y - 10, 6, 1, "#7a3a14"), s.p(x - 5, y - 7, 6, 1, "#7a3a14"); }
  else if (k === "preampli") { s.box(x - 7, y - 9, 15, 9, "#4a8a7a", 0.3), s.p(x - 10, y - 6, 3, 3, "#d8b04a"), s.p(x + 8, y - 6, 3, 3, "#d8b04a"), s.g(x + 4, y - 7, 1, 1, "#ffd23d"), s.p(x - 5, y - 6, 7, 1, "#a8dcd0"); }
  else if (k === "filtro") { for (let i = 0; i < 4; i += 1) s.cyl(x - 12 + i * 6, y - 17 + (i % 2) * 3, 5, 17 - (i % 2) * 3, "#c87a44", 0.6), s.p(x - 11 + i * 6, y - 19 + (i % 2) * 3, 3, 2, "#ffd8a0"); s.p(x - 13, y - 5, 25, 2, "#7a4422"); }
  else if (k === "registratore") { s.box(x - 17, y - 24, 35, 24, "#5a4a3c", 0.3), s.p(x - 15, y - 22, 31, 15, "#c8c0ac"); const a = t / 420; for (const d of [-8, 8]) { s.disc(x + d, y - 15, 6, 6, "#2a2620"), s.disc(x + d, y - 15, 4, 4, "#8a5a34"), s.disc(x + d, y - 15, 1, 1, "#e8ecf4"); for (let i = 0; i < 3; i += 1) s.dot(x + d + Math.cos(a + i * 2.09) * 3, y - 15 + Math.sin(a + i * 2.09) * 3, "#e8ecf4"); } s.p(x - 6, y - 9, 13, 1, "#6a4428"), s.g(x - 13, y - 5, 2, 2, "#ff5a4a"); for (let i = 0; i < 5; i += 1) s.p(x - 7 + i * 4, y - 5, 3, 3, "#e8e0cc"); }
  else { s.p(x - 9, y - 11, 7, 11, "#2a3040"), s.p(x + 3, y - 11, 7, 11, "#2a3040"), s.p(x - 9, y - 11, 2, 11, "#5a6684"), s.p(x + 3, y - 11, 2, 11, "#5a6684"), s.p(x - 2, y - 9, 5, 4, "#3a4258"), s.p(x - 10, y - 2, 9, 3, "#c8a04a"), s.p(x + 2, y - 2, 9, 3, "#c8a04a"), s.p(x - 8, y - 14, 5, 3, "#14161f"), s.p(x + 4, y - 14, 5, 3, "#14161f"); }
}
export const GI_W = 60;
export const GI_H = 76;
export function drawGear(g: G, id: string) { const [k, own] = id.split("|") as [GearId, string], s = new Pix(GI_W, GI_H); s.self = 255; for (let y = 0; y < GI_H; y += 1) for (let x = 0; x < GI_W; x += 1) s.dot(x, y, y > 70 ? "#2a3248" : mix("#1c2850", "#3a3a68", Math.floor((y / 70 + (bayer(x, y) - 0.5) * 0.2) * 5) / 5)); const small = !GEARS[k].ant; gear(s, k, 30, small ? 54 : 73); if (own !== "1") for (let y = 0; y < GI_H; y += 1) for (let x = 0; x < GI_W; x += 1) s.veil(x, y, 1, 1, "#0c1224", 0.46); s.develop(0), s.begin(), s.flush(g); }

// ------------------------------------------------------------------ il tetto
const SITE: Record<GearId, [x: number, y: number, h: number, w: number]> = { dipolo: [44, 256, 64, 40], croce: [102, 246, 68, 38], filtro: [140, 262, 21, 28], registratore: [182, 260, 26, 38], preampli: [220, 264, 12, 24], yagi: [286, 250, 58, 52], binocolo: [330, 226, 16, 24], rotore: [362, 262, 20, 22], elica: [394, 248, 74, 32], padella: [444, 260, 72, 50] };
export const gearSpot = (k: GearId): Spot => { const [x, y, h, w] = SITE[k]; return { x: Math.max(0, x - w / 2), y: y - h, w, h: h + 2 }; };
export type TettoOrb = { dome: DomeView; gear: GearId[]; live: { sat: SatId; az: number; el: number; eye: boolean } | null };
/** In quale punto del quadro cade una direzione: si guarda a sud, e si vede quasi tutto. */
export const roofXY = (az: number, el: number): [number, number] => [240 + (((((az - 180 + 540) % 360) - 180) / 180) * 232), 206 - (el / 90) * 194];
export type OnRoof = { key: string; d: Dome };
let roof: OnRoof | null = null;
export function drawTettoOrb(g: G, v: TettoOrb, t: number) {
  const key = JSON.stringify([v.dome.city, Math.floor(v.dome.hour * 4), v.dome.sky, v.dome.cloud, v.gear.length]);
  if (roof?.key !== key) {
    const d = bake({ ...v.dome, sight: null }, TT_W, TT_H), { s, sky } = d; s.live = false, (s.self = 0);
    // il tetto sta davanti: la città si alza di quaranta punti, così resta tutta in vista
    s.a.copyWithin(0, 40 * TT_W), s.e.copyWithin(0, 40 * TT_W);
    // il tetto piano: guaina, ghiaia, il parapetto con le tegole, i camini
    const lit = Math.max(0.42, sky.lightK), px = (x: number, y: number, c: C) => { s.dot(x, y, mix("#0a0e1e", mix(c, sky.light, 0.12), lit)); };
    s.self = 255; for (let y = 216; y < TT_H; y += 1) for (let x = 0; x < TT_W; x += 1) { const q = grain(x, y, 4), z = (y - 200) / 70, u = Math.floor((x - 240) / z / 44); px(x, y, y < 219 ? "#d8b498" : y < 226 ? tone("#b07a5e", ((x + (y > 222 ? 5 : 0)) % 11 === 0 ? -0.35 : 0) + (q - 0.5) * 0.16) : y < 229 ? "#5e4a44" : tone(Math.abs((x - 240) / z - u * 44) < 0.9 ? "#3c4250" : "#646c7c", (q > 0.93 ? 0.3 : q < 0.07 ? -0.3 : 0) + (smooth(x, y * 2, 15, 7) - 0.5) * 0.3)); }
    for (const [x, w, h] of [[2, 20, 40], [456, 22, 0]] as const) if (h) for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) px(x + i, 220 - h + j, (j % 5 === 0 || (i + (Math.floor(j / 5) % 2) * 4) % 8 === 0) ? "#6a4438" : tone("#a8604a", (grain(Math.floor(i / 8), Math.floor(j / 5), 5) - 0.5) * 0.3 - (i / w) * 0.26)); s.p(0, 177, 25, 4, mix("#0a0e1e", "#c8b0a0", lit));
    // una coperta, una tazza, il quaderno aperto
    for (let y = 0; y < 13; y += 1) for (let x = 0; x < 62; x += 1) px(234 + x - y, 254 + y, (x >> 2) % 3 === 0 || (y >> 2) % 2 === 0 ? "#b8483c" : "#e0b868"); px(246, 252, "#ffffff"), s.p(242, 249, 7, 6, mix("#0a0e1e", "#e8e4d8", lit)), s.p(249, 250, 2, 3, mix("#0a0e1e", "#c8c4b8", lit)), s.p(243, 249, 5, 1, "#3a2418"), s.p(258, 256, 17, 8, mix("#0a0e1e", "#f4ecd4", lit)), s.p(266, 256, 1, 8, mix("#0a0e1e", "#a89a7c", lit));
    s.self = 0, s.ambient(sky.light, Math.max(0.78, sky.lightK)), s.lamp(182, 236, 60, "#ffc880", sky.night * 0.7), s.lamp(12, 220, 40, "#ffb060", sky.night * 0.4);
    for (const k of GEAR_IDS) if (v.gear.includes(k) && k !== "registratore" && k !== "rotore") gear(s, k, SITE[k][0], SITE[k][1]);
    s.develop(6), (roof = { key, d });
  }
  const { s, sky } = roof.d; s.begin();
  for (const k of ["registratore", "rotore"] as const) if (v.gear.includes(k)) gear(s, k, SITE[k][0], SITE[k][1], t);
  s.self = 255;
  // dove manca un pezzo resta il segno di gesso
  for (const k of GEAR_IDS) if (!v.gear.includes(k)) { const [x, y] = SITE[k]; for (let i = 0; i < 20; i += 1) if ((i + Math.floor(t / 300)) % 4 < 2) s.dot(x + Math.cos((i / 20) * TAU) * 9, y - 2 + Math.sin((i / 20) * TAU) * 3, sky.night > 0.4 ? "#7a8ac8" : "#f4f8ff"); }
  falls(roof.d, v.dome, t);
  if (v.live) {
    const [x, y] = roofXY(v.live.az, v.live.el), ant = v.gear.includes("padella") ? "padella" : v.gear.includes("yagi") ? "yagi" : v.gear.includes("croce") ? "croce" : "dipolo", [ax, ay, ah] = SITE[ant];
    for (let i = 0; i < 40; i += 1) { const q = ((i / 40 + t / 2600) % 1), X = x + (ax - x) * q, Y = y + (ay - ah + 6 - y) * q; if (i % 2) dab(s, Math.round(X), Math.round(Y), "#8affd0", 0.8 * (1 - Math.abs(q - 0.5))); }
    if (v.live.eye) s.p(x - 1, y - 1, 2, 2, "#ffffff"), halo(s, x, y, 6, "#ffffff", 0.6); else { const r = 5 + Math.sin(t / 220); s.ring(x, y, r, r, "#8affd0"), s.dot(x, y, "#ffffff"); }
  }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ la cupola: tenere puntato un satellite
export const CU_W = 480;
export const CU_H = 270;
export const CU = { x: 136, y: 135, r: 120 };
export type CupolaView = { sat: SatId; track: Track; /** la riga in cui siamo, con i decimali; -1 prima di cominciare */ i: number; aim: [number, number]; f: number; width: number; got: number[]; now: number; city: string; seed: number };
let plate: { key: string; s: Pix } | null = null;
function bakePlate(v: CupolaView): Pix {
  const s = new Pix(CU_W, CU_H), { x: cx, y: cy, r } = CU; s.self = 255;
  for (let y = 0; y < CU_H; y += 1) for (let x = 0; x < CU_W; x += 1) s.dot(x, y, tone("#1c2236", (smooth(x, y, 30, 3) - 0.5) * 0.24 + (grain(x, y, 2) - 0.5) * 0.06));
  const q = new Pix(r * 2 + 2, r * 2 + 2); q.self = 255, stars(q, 0, 0, q.w, q.h, v.seed, 1.6);
  s.disc(cx, cy, r + 11, r + 11, "#0c1020"), s.disc(cx, cy, r + 10, r + 10, "#8a6a3a"), s.disc(cx - 1, cy - 1, r + 8, r + 8, "#c8a45c"), s.disc(cx, cy, r + 3, r + 3, "#4a3818");
  for (let y = 0; y < q.h; y += 1) for (let x = 0; x < q.w; x += 1) { const d = Math.hypot(x - r, y - r); if (d > r + 0.5) continue; let c: C = q.a[y * q.w + x]!; const k = cl((d / r - 0.62) / 0.38); c = mix(c, "#3a4a8a", k * 0.55 + (bayer(x, y) - 0.5) * 0.05); // la città tutto intorno, bassa sull'orizzonte
    const a = Math.atan2(y - r, x - r), n = Math.floor(a * 26), h = 3 + (hash(`${v.city}${n}`) % 9); if (d > r - h) c = grain(n, Math.floor((r - d) / 2.4), 3) > 0.7 && d < r - 1 ? "#ffd070" : "#0a0e1e"; s.dot(cx - r + x, cy - r + y, c); }
  for (let i = 0; i < 72; i += 1) { const a = i * 5 * RAD, l = i % 6 ? 2 : 5; s.line(cx + Math.sin(a) * (r + 4), cy - Math.cos(a) * (r + 4), cx + Math.sin(a) * (r + 4 + l), cy - Math.cos(a) * (r + 4 + l), "#3a2a10"); }
  for (const [w, x, y] of [["N", 0, -1], ["E", 1, 0], ["S", 0, 1], [NUM_LOCALE.startsWith("en") ? "W" : "O", -1, 0]] as const) s.disc(cx + x * (r + 6), cy + y * (r + 6), 5, 5, "#3a2a10"), write(s, cx + x * (r + 6) - 1, cy + y * (r + 6) - 2, w, "#ffe8b0");
  for (const e of [30, 60]) { const R = (r * (90 - e)) / 90; for (let i = 0; i < 200; i += 1) if (i % 3) s.veil(cx + Math.cos((i / 200) * TAU) * R, cy + Math.sin((i / 200) * TAU) * R, 1, 1, "#a8c0ff", 0.45); } for (let i = -r; i < r; i += 4) s.veil(cx + i, cy, 1, 1, "#a8c0ff", 0.4), s.veil(cx, cy + i, 1, 1, "#a8c0ff", 0.4);
  // la strada che farà, a puntini
  v.track.forEach((p, i) => { if (i % 2 === 0) s.dot(cx + p.x * r, cy + p.y * r, "#6a88d8"); });
  // la radio: legno, metallo, il vetro della cascata, lo strumento, il rotolo
  s.wood(272, 4, 204, 262, "#7a4a2c", { step: 13, seed: 4 }), s.box(278, 10, 192, 250, "#b8b4a8", 0.3); for (const [x, y] of [[282, 14], [465, 14], [282, 255], [465, 255]] as const) s.disc(x, y, 2, 2, "#6a665c"), s.p(x - 1, y, 3, 1, "#2a2824");
  s.box(284, 20, 118, 92, "#3a3c44", 0.3), s.p(287, 23, 112, 86, "#04101c"); s.box(408, 20, 56, 44, "#3a3c44", 0.3), s.p(411, 23, 50, 38, "#f4e8c0"); for (let i = 0; i <= 10; i += 1) { const a = (1.18 + i * 0.064) * Math.PI; s.line(436 + Math.cos(a) * 25, 64 + Math.sin(a) * 34, 436 + Math.cos(a) * 28, 64 + Math.sin(a) * 38, i > 6 ? "#c83a2a" : "#3a3428"); } write(s, 416, 53, "S", "#3a3428"), write(s, 440, 53, "+20", "#c83a2a");
  for (let i = 0; i < 6; i += 1) s.p(410, 72 + i * 6, 52, 3, "#5a5850"), s.p(410, 72 + i * 6, 52, 1, "#2a2824"); s.box(284, 118, 180, 138, "#3a3c44", 0.3), s.p(287, 121, 174, 132, "#0c0e14");
  s.develop(0);
  return s;
}
/** Un satellite da tenere al centro del fascio, con la manopola che insegue la sua voce. A destra cresce quello che si riceve. */
export function drawCupola(g: G, v: CupolaView, t: number) {
  const key = `${v.sat}|${v.city}|${v.seed}`, s = plate?.key === key ? plate.s : (plate = { key, s: bakePlate(v) }).s, { x: cx, y: cy, r } = CU;
  s.begin(), (s.self = 255);
  const at = (i: number) => { const a = Math.max(0, Math.min(LINES - 1, i)), n = Math.floor(a), p = v.track[n]!, q = v.track[Math.min(LINES - 1, n + 1)]!, u = a - n; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, f: p.f + (q.f - p.f) * u }; }, p = at(v.i), X = cx + p.x * r, Y = cy + p.y * r, ax = cx + v.aim[0] * r, ay = cy + v.aim[1] * r, w = (v.width / 90) * r;
  for (let i = 0; i < Math.max(0, v.i); i += 0.4) { const q = at(i); s.dot(cx + q.x * r, cy + q.y * r, "#ffe8a0"); }
  // il fascio dell'antenna
  for (let j = -w; j <= w; j += 1) for (let i = -w; i <= w; i += 1) { const q = Math.hypot(i, j) / w; if (q < 1 && Math.hypot(ax + i - cx, ay + j - cy) < r) dab(s, Math.round(ax + i), Math.round(ay + j), "#4affc8", 0.3 * (1 - q * q) + (q > 0.95 ? 0.3 : 0)); }
  s.line(ax - 5, ay, ax - 2, ay, "#c8ffe8"), s.line(ax + 2, ay, ax + 5, ay, "#c8ffe8"), s.line(ax, ay - 5, ax, ay - 2, "#c8ffe8"), s.line(ax, ay + 2, ax, ay + 5, "#c8ffe8");
  if (Math.sin(t / 130) > -0.2) s.ring(X, Y, 4, 4, "#ffd23d"); s.p(X - 3, Y, 7, 1, "#ffffff"), s.p(X - 1, Y - 1, 3, 3, "#ffe8a0");
  // la cascata: il tempo scende, la voce è la riga chiara, l'ago è la manopola
  const n = Math.floor(v.i); for (let y = 0; y < 86; y += 1) { const l = v.i - y / 7; for (let x = 0; x < 112; x += 1) { const z = grain(x, Math.floor(l * 7), 5); if (z > 0.72) s.dot(287 + x, 23 + y, z > 0.95 ? "#2a6a9a" : z > 0.86 ? "#14406a" : "#0a2440"); } if (l >= 0 && v.i >= 0) { const q = at(l), xx = 343 + q.f * 46 + (grain(3, Math.floor(l * 7), 6) - 0.5) * 2; s.p(xx - 1, 23 + y, 3, 1, y < 4 ? "#ffffff" : "#5affc0"), s.dot(xx - 2, 23 + y, "#1c8a80"), s.dot(xx + 2, 23 + y, "#1c8a80"); } }
  { const x = 343 + v.f * 46; s.p(x - 1, 23, 1, 86, "#a83a2a"), s.p(x, 23, 1, 86, "#ff7a5a"), s.p(x - 3, 107, 7, 2, "#ffd23d"); }
  { const k = cl(v.now + Math.sin(t / 60) * 0.03), a = (1.18 + k * 0.64) * Math.PI; s.line(436, 60, 436 + Math.cos(a) * 26, 63 + Math.sin(a) * 35, "#1c1814"), s.p(434, 59, 5, 2, "#3a3428"); }
  // il rotolo di carta: ogni riga è un passo del passaggio
  for (let i = 0; i < LINES; i += 1) { const y = 123 + i * 2.68, q = v.got[i]; if (q === undefined) { if (i === n) s.p(289, y, 170, 1, "#2a4a5a"); continue; } for (let x = 0; x < 170; x += 1) { const z = grain(x, i, 7), wave = 0.5 + 0.5 * Math.sin(x / 9 + smooth(x, i * 3, 12, v.seed) * 9); s.p(289 + x, y, 1, 3, z > 0.16 + q ? mix("#14181f", "#c8ccd4", grain(x, i, 8)) : mix("#123a3a", "#d8ffe8", Math.floor(wave * 5) / 5)); } }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ a occhio nudo
let naked: OnRoof | null = null;
/** Tre luci attraversano il cielo: il satellite è quella che non trema, non lampeggia e non sta ferma. */
export function drawOcchio(g: G, v: { dome: DomeView; pass: string; found: boolean }, t: number) {
  const key = JSON.stringify([v.dome.city, Math.floor(v.dome.hour * 4), v.dome.sky, v.dome.cloud]);
  if (naked?.key !== key) { const d = bake({ ...v.dome, sight: null }, TT_W, TT_H); d.s.live = false, (d.s.self = 255); const l = d.s; for (let i = 0; i < 90; i += 1) { const x = grain(i, 1, 9) * TT_W, y = grain(i, 2, 9) * 190; if (d.sky.night > 0.4) l.dot(x, y, i % 4 ? "#8a98c8" : "#ffffff"); } l.develop(0), (naked = { key, d }); }
  const { s, hy } = naked.d, k = (t / 11000) % 1; s.begin(), (s.self = 255);
  for (const q of glintsOf(v.pass)) { const x = (q.x0 + (q.x1 - q.x0) * k) * TT_W, y = (q.y0 + (q.y1 - q.y0) * k) * hy; if (q.kind === "stella") { const z = Math.sin(t / 90) * 0.5 + 0.5; s.p(x - 1, y - 1, 2, 2, z > 0.5 ? "#ffffff" : "#ffd8a0"), halo(s, x, y, 5, z > 0.5 ? "#c8d8ff" : "#ffb070", 0.6); } else if (q.kind === "aereo") { const d = q.x1 > q.x0 ? 1 : -1; s.dot(x, y, "#d8e0f0"), s.dot(x - d, y, "#a8b0c8"); if (t % 900 < 160) s.p(x, y, 2, 2, "#ffffff"), halo(s, x, y, 5, "#ffffff", 0.7); if (Math.floor(t / 450) % 2) s.p(x - d * 4, y, 2, 1, "#ff4a4a"); else s.p(x + d * 3, y, 2, 1, "#4aff8a"); } else { const fade = cl((k < 0.06 ? k / 0.06 : 1) * (k > 0.86 ? (1 - k) / 0.14 : 1)); if (fade > 0.1) halo(s, x, y, 6, "#fff4d8", 0.7 * fade), s.p(x - 1, y - 1, 2, 2, mix("#5a5a7a", "#ffffff", fade)); if (v.found) s.ring(x, y, 9, 9, "#5affa0"); } }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ i numeri
const PROP: Record<StationId, (s: Pix, x: number, y: number, t: number) => void> = {
  carillon: (s, x, y, t) => { s.box(x - 17, y - 14, 35, 14, "#8a3a5a", 0.34), s.p(x - 14, y - 10, 29, 1, "#ffd23d"), s.p(x - 14, y - 4, 29, 1, "#ffd23d"), s.p(x + 18, y - 9, 6, 2, "#d8b04a"), s.p(x + 23, y - 12, 2, 6, "#d8b04a"), s.disc(x, y - 15, 11, 2, "#f0c8d8"); const w = Math.round(Math.cos(t / 420) * 5); s.p(x - 1, y - 30, 2, 15, "#f0b890"); for (let i = 0; i < 6; i += 1) s.p(x - 7 + i, y - 25 + i, 14 - i * 2 + 1, 1, "#ffffff"); s.p(x - 7, y - 24, 15, 2, "#ffb0c8"), s.disc(x, y - 33, 2, 3, "#f0b890"), s.p(x - 2, y - 37, 5, 3, "#4a2a20"), s.line(x, y - 28, x + w, y - 38, "#f0b890"), s.line(x, y - 28, x - w, y - 38, "#f0b890"); },
  contabile: (s, x, y) => { s.box(x - 18, y - 20, 36, 20, "#4a5a4a", 0.3), s.p(x - 15, y - 30, 30, 11, "#5a6e5a"), s.p(x - 12, y - 28, 24, 6, "#10281c"), write(s, x - 9, y - 27, "44-41", "#5aff9a"); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 5; i += 1) s.p(x - 14 + i * 6, y - 16 + j * 5, 4, 3, i === 4 ? "#c84a3a" : "#e8e0cc"); s.p(x + 19, y - 26, 2, 14, "#a83a2a"), s.disc(x + 20, y - 28, 2, 2, "#ff7a5a"), s.p(x - 6, y - 41, 13, 12, "#f8f4e8"), s.p(x - 4, y - 39, 8, 1, "#8a8478"), s.p(x - 4, y - 36, 6, 1, "#8a8478"), s.p(x - 4, y - 33, 9, 1, "#c84a3a"); },
  metronomo: (s, x, y, t) => { for (let j = 0; j < 38; j += 1) { const w = 5 + j * 0.3; s.p(x - w, y - 38 + j, w * 2, 1, tone("#8a5230", 0.2 - j / 120)), s.p(x + w - 2, y - 38 + j, 2, 1, "#4a2814"); } s.p(x - 4, y - 32, 8, 26, "#e8d8a8"); for (let i = 0; i < 6; i += 1) s.p(x - 3, y - 30 + i * 4, 6, 1, "#8a7a50"); s.p(x - 17, y - 3, 34, 3, "#5a321c"); const a = Math.sin((t / 1000) * Math.PI) * 0.42; s.line(x, y - 7, x + Math.sin(a) * 40, y - 7 - Math.cos(a) * 40, "#e8ecf4", 2), s.box(x + Math.sin(a) * 28 - 3, y - 7 - Math.cos(a) * 28 - 2, 7, 5, "#d8b04a", 0.4); },
  campane: (s, x, y, t) => { s.p(x - 21, y - 40, 43, 3, "#6a4228"), s.p(x - 21, y - 40, 3, 40, "#7a4e30"), s.p(x + 19, y - 40, 3, 40, "#5a3620"); for (const i of [0, 1, 2]) { const q = Math.sin(t / 380 - i * 0.9) * 2.4, X = x - 12 + i * 12, r = 5 - i; s.line(X, y - 37, X + q, y - 32, "#c8b48a"); for (let j = 0; j < r * 2 + 2; j += 1) s.p(X + q * (1 + j / 9) - (2 + j * r * 0.1), y - 32 + j, 4 + j * r * 0.2, 1, tone("#d8a83a", 0.3 - j * 0.05)); s.p(X + q * 2 - r, y - 30 + r * 2, r * 2 + 1, 2, "#a8761a"), s.disc(X + q * 2.4, y - 27 + r * 2, 1, 1, "#6a4a14"); } s.p(x - 24, y - 3, 49, 3, "#5a3620"); },
  zanzara: (s, x, y, t) => { s.cyl(x - 9, y - 21, 18, 21, "#e8e4d8", 0.4), s.p(x + 9, y - 17, 4, 2, "#c8c4b8"), s.p(x + 12, y - 16, 2, 9, "#c8c4b8"), s.p(x + 9, y - 8, 4, 2, "#a8a498"), s.p(x - 7, y - 21, 14, 2, "#4a2814"), write(s, x - 5, y - 13, "BAR", "#a8402e"); for (let i = 0; i < 3; i += 1) for (let j = 0; j < 9; j += 1) s.veil(x - 4 + i * 4 + Math.sin(t / 300 + j * 0.8 + i) * 2, y - 24 - j * 2, 1, 2, "#ffffff", 0.4 - j * 0.04); const X = x + 17 + Math.sin(t / 230) * 8, Y = y - 34 + Math.sin(t / 137) * 6; s.p(X, Y, 3, 1, "#2a2a34"), s.dot(X + 3, Y + 1, "#c8402e"), Math.floor(t / 50) % 2 ? s.line(X, Y - 1, X - 2, Y - 3, "#d8e8ff") : s.line(X, Y - 1, X + 3, Y - 3, "#d8e8ff"), s.dot(X, Y + 1, "#5a5a6a"), s.dot(X + 2, Y + 2, "#5a5a6a"); },
  marea: (s, x, y, t) => { for (let j = 0; j < 40; j += 1) { const w = 5 + j * 0.11; s.p(x - w, y - 44 + j, w * 2, 1, Math.floor(j / 8) % 2 ? "#c8402e" : "#f4f0e4"), s.p(x + w - 2, y - 44 + j, 2, 1, Math.floor(j / 8) % 2 ? "#8a2418" : "#b8b4a4"); } s.p(x - 7, y - 46, 14, 2, "#3a4258"), s.g(x - 4, y - 53, 8, 7, "#ffe8a0"), s.p(x - 5, y - 55, 10, 2, "#a83020"); const a = Math.sin(t / 900); for (let i = 0; i < 26; i += 1) for (let q = -i * 0.16; q <= i * 0.16; q += 1) dab(s, Math.round(x + (a > 0 ? 5 + i : -5 - i)), Math.round(y - 50 + q + a * 2), "#ffe8a0", (0.7 - i / 40) * Math.abs(a)); for (let i = -20; i <= 20; i += 1) s.p(x + i, y - 4 + Math.sin(i / 3 + t / 400) * 1.4, 1, 5, i % 5 ? "#2a6a9a" : "#a8dcf0"); },
  orologiaio: (s, x, y, t) => { s.p(x - 15, y - 3, 31, 3, "#5a3620"), s.disc(x, y - 21, 18, 18, "#8a6220"), s.disc(x - 1, y - 22, 17, 17, "#e8bc50"), s.disc(x, y - 21, 14, 14, "#f8f2e0"); for (let i = 0; i < 12; i += 1) s.p(x + Math.cos((i * TAU) / 12) * 11.5, y - 21 + Math.sin((i * TAU) / 12) * 11.5, 1, 1 + Number(i % 3 === 0), "#3a2a14"); const a = Math.floor(t / 1000) * 0.105; s.line(x, y - 21, x + 5, y - 26, "#2a2018", 2), s.line(x, y - 21, x - 2, y - 32, "#2a2018"), s.line(x, y - 21, x + Math.cos(a) * 11, y - 21 + Math.sin(a) * 11, "#c83a2a"), s.dot(x, y - 21, "#c83a2a"), s.p(x - 3, y - 42, 6, 4, "#c89a34"), s.disc(x + 23, y - 6, 4, 4, "#c89a34"), s.disc(x + 23, y - 6, 1, 1, "#5a3620"); for (let i = 0; i < 8; i += 1) s.dot(x + 23 + Math.cos(i * 0.785 + a) * 5, y - 6 + Math.sin(i * 0.785 + a) * 5, "#e8bc50"); },
  buonanotte: (s, x, y, t) => { s.p(x - 9, y - 4, 19, 4, "#b8862a"), s.p(x - 9, y - 4, 19, 1, "#ffe08a"), pole(s, x, y - 30, y - 4, "#d8a83a"); for (let j = 0; j < 17; j += 1) s.p(x - 7 - j * 0.6, y - 46 + j, 14 + j * 1.2, 1, tone("#ffd890", 0.1 - Math.abs(j - 8) / 60)); s.p(x - 17, y - 30, 34, 1, "#c88a4a"), s.g(x - 4, y - 29, 8, 2, "#ffffff"); const k = 0.5 + Math.sin(t / 800) * 0.06; halo(s, x, y - 30, 30, "#ffd890", k * 0.7); s.p(x + 14, y - 3, 15, 3, "#5a6aa8"), s.p(x + 15, y - 6, 13, 3, "#a85a6a"); },
};
export const NU_W = 480;
export const NU_H = 236;
let desk: { key: string; s: Pix } | null = null;
export type NumeriView = { station: StationId | null; /** sta leggendo */ on: boolean; copied: number; hour: number };
/** Il tavolo di notte: la radio a onde corte, il blocco, e un oggetto che dice con chi si ha a che fare. */
export function drawNumeri(g: G, v: NumeriView, t: number) {
  const W = NU_W, H = NU_H, night = v.hour < 6.5 || v.hour > 18.5, key = `${night ? 1 : 0}`;
  if (desk?.key !== key) {
    const s = new Pix(W, H); s.self = 0; for (let y = 0; y < 160; y += 1) for (let x = 0; x < W; x += 1) s.dot(x, y, tone((x >> 3) % 2 ? "#4a5a72" : "#53647c", (smooth(x, y, 20, 3) - 0.5) * 0.16 + ((x + (y >> 2) * 3) % 24 === 0 && y % 16 < 3 ? 0.24 : 0)));
    // la finestra, la mensola con i registri, le cartoline appese, la mappa
    s.box(30, 14, 92, 100, "#7a5236", 0.3); s.self = 255; for (let y = 20; y < 108; y += 1) for (let x = 36; x < 116; x += 1) s.dot(x, y, night ? mix("#0a1030", "#3a2a5c", (y - 20) / 88 + (bayer(x, y) - 0.5) * 0.12) : mix("#6aa8dc", "#d8ecf8", (y - 20) / 88 + (bayer(x, y) - 0.5) * 0.12)); if (night) { for (let i = 0; i < 46; i += 1) s.dot(37 + grain(i, 1) * 78, 21 + grain(i, 2) * 58, i % 5 ? "#8a98d0" : "#ffffff"); s.disc(98, 34, 7, 7, "#f4f0dc"), s.disc(101, 32, 6, 6, "#141a40"); } for (let i = 0; i < 9; i += 1) { const h = 12 + (hash(`n${i}`) % 24); s.p(36 + i * 9, 108 - h, 9, h, night ? "#0c1022" : "#7a8aa4"); if (night) for (let j = 3; j < h - 2; j += 5) for (const q of [2, 5]) if (grain(i * 3 + q, j, 6) > 0.52) s.p(36 + i * 9 + q, 108 - h + j, 2, 2, "#ffd070"); }
    s.self = 0; s.p(74, 20, 3, 88, "#7a5236"), s.p(36, 62, 80, 3, "#7a5236"), s.p(26, 112, 100, 5, "#9a6a46"); s.p(330, 48, 132, 5, "#7a4e30"), s.p(330, 53, 132, 2, "#3a2416"); for (let i = 0, x = 334; x < 446; i += 1) { const w = 6 + (hash(`b${i}`) % 7), h = 22 + (hash(`c${i}`) % 13), c = ["#8a3a34", "#2e5a6a", "#c89a44", "#4a6a4a", "#5a4a7a", "#a86a3a"][hash(`d${i}`) % 6]!; s.box(x, 48 - h, w, h, c, 0.3), s.p(x + 1, 48 - h + 5, w - 2, 2, tone(c, 0.5)), (x += w); }
    for (const [i, x, y] of [[0, 142, 20], [1, 178, 26], [2, 145, 58], [3, 181, 64]] as const) s.p(x, y, 30, 22, "#f4ecd8"), s.p(x + 2, y + 2, 26, 14, ["#3a6a9a", "#a85a3a", "#4a7a5a", "#6a4a8a"][i]!), s.disc(x + 9, y + 9, 4, 4, "#ffe0a0"), s.p(x + 15, y + 11, 12, 5, "#1c2438"), s.disc(x + 15, y, 1, 1, "#d83a3a"), s.p(x + 4, y + 18, 16, 1, "#8a8070");
    s.wood(0, 160, W, 76, "#8a5a38", { step: 19, seed: 8 }), s.p(0, 158, W, 3, "#b88254"), s.p(0, 161, W, 1, "#4a2c18");
    // la radio: cassa, tela dell'altoparlante, scala parlante, manopole
    s.shade(222, 160, 206, 6, 0.6, 5), s.box(222, 66, 200, 96, "#7a4426", 0.34), s.p(226, 70, 192, 88, "#93552f"), s.box(232, 76, 62, 76, "#4a2a18", 0.2); for (let y = 79; y < 149; y += 1) for (let x = 235; x < 291; x += 1) s.dot(x, y, tone("#c0a070", (x + y) % 3 === 0 ? -0.3 : (x - y + 300) % 4 === 0 ? 0.14 : -0.04)); s.box(300, 76, 112, 38, "#2a1c14", 0.3); for (const x of [312, 398]) s.disc(x, 136, 12, 12, "#3a2418"), s.disc(x - 1, 135, 10, 10, "#d8c8a0"), s.disc(x - 1, 135, 7, 7, "#b8a478"); for (let i = 0; i < 5; i += 1) s.p(331 + i * 11, 131, 8, 10, "#e8dcc0"), s.p(331 + i * 11, 139, 8, 2, "#8a7a5a");
    // il blocco, la matita, la tazza
    s.shade(76, 214, 100, 8, 0.5, 4); for (let j = 0; j < 46; j += 1) s.p(82 - j * 0.24, 170 + j, 88 + j * 0.3, 1, j % 9 === 8 ? "#a8c0d8" : "#f6f0dc"); s.p(80, 168, 92, 4, "#a83a34"), s.line(180, 200, 204, 178, "#e8b02a", 3), s.line(203, 179, 207, 175, "#f0d0a0", 2), s.p(20, 178, 24, 22, "#3a6a7a"), s.p(20, 178, 24, 3, "#6aa0b0"), s.p(22, 179, 20, 2, "#2a1810"), s.p(44, 183, 5, 2, "#3a6a7a"), s.p(47, 184, 2, 9, "#3a6a7a"), s.p(44, 192, 5, 2, "#2a4e5a");
    if (night) s.ambient("#7a86c8", 0.52), s.lamp(356, 96, 130, "#ffc070", 1), s.lamp(126, 150, 150, "#ffd8a0", 0.8), s.lamp(76, 60, 60, "#5a74d8", 0.4); else s.ambient("#f0f0ec", 0.94), s.lamp(76, 60, 170, "#ffffff", 0.24); s.develop(8), (desk = { key, s });
  }
  const s = desk.s; s.begin(), (s.self = 255);
  // la scala parlante, con l'ago sulla stazione; il vetro si accende quando qualcuno parla
  const k = v.on ? 0.86 + Math.sin(t / 90) * 0.06 : 0.46; s.p(303, 79, 106, 32, mix("#2a1a08", "#ffdc90", k)); for (let i = 0; i < 26; i += 1) s.p(306 + i * 4, 96, 1, i % 5 ? 4 : 8, "#4a3010"); STATION_IDS.forEach((id) => { const x = 307 + ((STATIONS[id].khz - 4000) / 11200) * 98; s.p(x, 88, 2, 3, id === v.station ? "#c8301c" : "#7a5a2a"); });
  { const x = v.station ? 307 + ((STATIONS[v.station].khz - 4000) / 11200) * 98 + (v.on ? 0 : Math.sin(t / 700) * 3) : 356 + Math.sin(t / 1900) * 44; s.p(x, 80, 1, 30, "#c8301c"); if (v.station) { const w = String(STATIONS[v.station].khz); write(s, 356 - wordW(w) / 2, 81, w, "#4a2a08"); } }
  if (v.on) { for (let i = 0; i < 3; i += 1) { const r = ((t / 24 + i * 17) % 52) + 6; for (let a = -0.9; a < 0.9; a += 2.4 / r) dab(s, Math.round(263 - Math.cos(a) * r), Math.round(114 + Math.sin(a) * r), "#ffd890", 0.4 * (1 - r / 60)); } }
  for (let i = 0; i < v.copied; i += 1) for (let q = 0; q < 5; q += 1) s.p(88 + q * 7 - i * 1.6, 175 + i * 8, 5, 4, "#2a3a6a"), s.p(89 + q * 7 - i * 1.6, 176 + i * 8, (q + i) % 3, 2, "#f6f0dc");
  s.self = 0; if (v.station) PROP[v.station](s, 452, 158, v.on ? t : 0);
  s.flush(g);
}
export const ST_W = 96;
export const ST_H = 64;
/** La cartolina di una stazione: l'oggetto che le somiglia, e la frequenza. Finché non la senti, solo una sagoma. */
export function drawStation(g: G, id: string) {
  const [k, got] = id.split("|") as [StationId, string], s = new Pix(ST_W, ST_H), bg = { carillon: "#5a3a5e", contabile: "#3a5a4a", metronomo: "#5a4a34", campane: "#5a7a9a", zanzara: "#6a4a3a", marea: "#1c3a5e", orologiaio: "#4a4634", buonanotte: "#1c2046" }[k]; s.self = 255;
  for (let y = 0; y < ST_H; y += 1) for (let x = 0; x < ST_W; x += 1) s.dot(x, y, got === "1" ? tone(bg, Math.floor((0.26 - y / 110 + (bayer(x, y) - 0.5) * 0.14) * 8) / 8) : "#10162a"); if (got === "1") { for (let i = 0; i < 4; i += 1) s.ring(48, 34, 24 + i * 11, 24 + i * 11, tone(bg, 0.16 - i * 0.04)); PROP[k](s, 48, 58, 230), s.p(2, 2, 25, 9, "#0c1020"), write(s, 4, 4, String(STATIONS[k].khz), "#ffd890"), s.p(0, 0, ST_W, 1, "#d8dce8"), s.p(0, ST_H - 1, ST_W, 1, "#d8dce8"), s.p(0, 0, 1, ST_H, "#d8dce8"), s.p(ST_W - 1, 0, 1, ST_H, "#d8dce8"); } else { for (let i = 0; i < 260; i += 1) s.dot(grain(i, 1, 7) * ST_W, grain(i, 2, 7) * ST_H, "#26304e"); write(s, 45, 28, "?", "#5a6a9a"); }
  s.develop(0), s.begin(), s.flush(g);
}
export { domeXY };
