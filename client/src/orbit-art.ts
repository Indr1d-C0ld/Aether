// Lo spazio, disegnato: la Terra vista da lassù con le sue terre vere, ventidue satelliti uno diverso dall'altro, il Belvedere con chi ci abita,
// la Rondine. I quadri della Terra (carta, fotografie) stanno in orbit-pic.ts, quelli dal tetto in orbit-dome.ts.
import type { CrewId, SatId } from "../../shared/orbit.ts";
import { landMask } from "./land-mask.ts";
import { bayer, grain, hash, mix, Pix, rnd, smooth, tone, type C } from "./pix.ts";
import { dab } from "./sky-dome.ts";
import { write } from "./towns-art.ts";

export type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const cl = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const TAU = Math.PI * 2, RAD = Math.PI / 180;

/** Un punto della Terra è terra o mare. */
export const isLand = (lon: number, lat: number) => landMask()[cl(Math.floor(90 - lat), 0, 179) * 320 + ((Math.floor(((lon + 180) / 360) * 320) % 320) + 320) % 320] === 1;
/** La grana del mondo: a longitudini e latitudini sotto, girata intorno al polo in alto, così non si formano raggi. */
export function veins(lon: number, lat: number, size: number, seed: number, kx = 1, ky = 1) {
  const w = cl((Math.abs(lat) - 42) / 18), r = (90 - Math.abs(lat)) * 1.05, flat = w < 1 ? smooth(lon * kx + 900, lat * ky + 400, size, seed) : 0;
  return w ? flat * (1 - w) + smooth(Math.cos(lon * RAD) * r * kx + 700, Math.sin(lon * RAD) * r * kx + (lat > 0 ? 500 : 1500), size, seed) * w : flat;
}
/** Il colore del suolo visto da lassù: ghiaccio, bosco, steppa, sabbia, mare. */
export function soil(lon: number, lat: number): C {
  const n = veins(lon, lat, 11, 4, 3, 3), n2 = veins(lon, lat, 4, 9, 3, 3), a = Math.abs(lat) + (n - 0.5) * 14;
  if (isLand(lon, lat)) return tone(a > 66 ? "#d4dee8" : a > 47 ? mix("#2e5a44", "#5a7a50", n2) : a > 33 ? mix("#4e7246", "#8a8450", n2) : a > 14 ? mix("#a8864a", "#d0ae70", n2) : mix("#1e6a40", "#4a9450", n2), (n2 - 0.5) * 0.2);
  const shore = isLand(lon + 1.6, lat) || isLand(lon - 1.6, lat) || isLand(lon, lat + 1.4) || isLand(lon, lat - 1.4);
  return a > 78 ? "#c0d0e0" : mix(shore ? "#1e5a80" : "#0e2c5a", shore ? "#2e7a98" : "#16407a", n);
}
/** Le luci delle città, dove di notte c'è gente. */
export const lamps = (lon: number, lat: number) => { if (!isLand(lon, lat)) return 0; const q = smooth(lon * 2 + 700, lat * 2 + 300, 6, 31), a = Math.abs(lat); return q > 0.56 && a < 64 && a > 3 && grain(Math.floor(lon * 2.2), Math.floor(lat * 2.2), 5) > 0.62 ? cl((q - 0.5) * 4) : 0; };
export function stars(s: Pix, x0: number, y0: number, w: number, h: number, seed: number, k = 1) {
  const r = rnd(seed);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const m = Math.exp(-(((x - w * 0.3 + y * 0.6 - h * 0.4) / (w * 0.16)) ** 2)) * smooth(x, y, 15, seed); s.dot(x0 + x, y0 + y, mix("#060812", "#1c2348", Math.floor(cl(m * 1.3 + smooth(x, y, 60, seed + 2) * 0.3 + (bayer(x, y) - 0.5) * 0.16) * 6) / 6)); }
  for (let i = 0; i < (w * h * k) / 260; i += 1) { const x = x0 + r() * w, y = y0 + r() * h, q = r(); s.dot(x, y, q > 0.95 ? "#ffffff" : q > 0.8 ? "#ffe8c0" : q > 0.6 ? "#a8c0ff" : "#58648c"); if (q > 0.985) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) s.dot(x + a, y + b, "#8a9ad0"); }
}
export type Globe = { cx: number; cy: number; R: number; lon: number; lat: number; /** da dove viene il sole */ sun: [number, number, number]; seed?: number; cloud?: number };
/** La Terra: una sfera vera, con le sue coste, le nuvole, la notte con le luci e il filo d'aria azzurra intorno. */
export function globe(s: Pix, g: Globe) {
  const L = Math.hypot(...g.sun), [lx, ly, lz] = g.sun.map((v) => v / L) as [number, number, number], sa = Math.sin(g.lat * RAD), ca = Math.cos(g.lat * RAD), air = Math.max(3, Math.min(13, g.R * 0.045));
  for (let y = Math.max(0, Math.floor(g.cy - g.R - air)); y < Math.min(s.h, g.cy + g.R + air); y += 1) for (let x = Math.max(0, Math.floor(g.cx - g.R - air)); x < Math.min(s.w, g.cx + g.R + air); x += 1) {
    const nx = (x - g.cx) / g.R, ny = (y - g.cy) / g.R, q = nx * nx + ny * ny, r = Math.sqrt(q);
    if (q >= 1) { const k = 1 - ((r - 1) * g.R) / air, lit = cl((nx * lx + ny * ly) / r + 0.35); if (k > 0) dab(s, x, y, k > 0.72 ? "#d8f4ff" : "#4a9aff", k ** 1.6 * lit * 0.95); continue; }
    const nz = Math.sqrt(1 - q), Y = -ny, lat = Math.asin(cl(Y * ca + nz * sa, -1, 1)) / RAD, lon = g.lon + Math.atan2(nx, nz * ca - Y * sa) / RAD, sun = nx * lx + ny * ly + nz * lz;
    const day = cl(sun * 1.9 + 0.12 + (bayer(x, y) - 0.5) * 0.08), c0 = soil(lon, lat);
    let c: C = mix("#050a1c", c0, Math.floor((0.05 + day * 0.95) * 9) / 9);
    const K = g.R / 60, w = veins(lon + veins(lon, lat, 14, 7, 2, 2) * 24, lat, 17, (g.seed ?? 3) + 1, 1.2, 2.4) * 0.62 + veins(lon, lat, 7, g.seed ?? 3, 2.4, 4) * 0.26 + smooth(x, y, 2.6 * Math.max(1, K), 5) * 0.12, cloud = cl((w - 0.52) * 5) * (g.cloud ?? 1);
    if (cloud > 0.06) c = mix(c, mix("#0c1226", "#ffffff", 0.06 + day * 0.94), Math.floor(cl(cloud + (bayer(x, y) - 0.5) * 0.25) * 4) / 4 * 0.88);
    if (day < 0.3 && cloud < 0.5) { const l = lamps(lon, lat); if (l > 0.2 && grain(x, y, 8) > 0.35) c = mix(c, l > 0.7 ? "#fff0b0" : "#ffb050", (0.3 - day) * 3.1); }
    // il riflesso del sole sull'acqua, e l'aria che si addensa al bordo
    const spec = Math.max(0, nx * lx * 0.5 + ny * ly * 0.5 + nz * (lz * 0.5 + 0.5)); if (cloud < 0.3 && !isLand(lon, lat) && sun > 0.2) c = mix(c, "#e8f8ff", cl((spec - 0.94) * 9) * 0.55);
    c = mix(c, day > 0.25 ? "#8ad0ff" : "#1c3a7a", cl((r - 0.8) * 4.2) ** 2 * (0.25 + day * 0.5));
    s.dot(x, y, c);
  }
}

// ------------------------------------------------------------------ i satelliti
const SW = 176, SH = 120, EMPTY = 0xff000001;
type Pen = Pix;
const foil = (p: Pen, x: number, y: number, w: number, h: number, c: C, seed: number) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const a = smooth(x + i, y + j, 4.2, seed), b = smooth(x + i + 2, y + j + 2, 4.2, seed), k = (a - b) * 2.4 + (0.32 - (i / w) * 0.5) + (grain(x + i, y + j, seed) > 0.95 ? 0.4 : 0); p.dot(x + i, y + j, tone(c, Math.round(cl(k, -0.6, 0.75) * 6) / 6)); } p.p(x, y, w, 1, tone(c, 0.5)), p.p(x + w - 1, y, 1, h, tone(c, -0.5)), p.p(x, y + h - 1, w, 1, tone(c, -0.6)); };
/** Un pannello solare: celle, cornici, un riflesso che lo attraversa. */
const wing = (p: Pen, x: number, y: number, w: number, h: number, c: C = "#2a4a9a", cell = 5, worn = 0) => {
  p.p(x - 1, y - 1, w + 2, h + 2, "#c8ccd8");
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const e = i % cell === 0 || j % cell === 0, g = ((i + j * 0.7) % (w * 0.9)) / w, q = grain(Math.floor((x + i) / cell), Math.floor((y + j) / cell), 3); p.dot(x + i, y + j, worn && q < worn ? (e ? "#1a1c28" : "#0c0e18") : e ? tone(c, 0.42) : tone(c, (g > 0.36 && g < 0.5 ? 0.5 : g > 0.5 && g < 0.55 ? 0.24 : -0.12) + (q - 0.5) * 0.22)); }
  p.p(x - 1, y + h, w + 2, 1, "#5a6074"), p.p(x + w, y - 1, 1, h + 2, "#7a8094");
};
const drum = (p: Pen, x: number, y: number, w: number, h: number, c: C) => { for (let i = 0; i < w; i += 1) { const k = (i + 0.5) / w; p.p(x + i, y, 1, h, tone(c, Math.round((k < 0.3 ? k * 1.8 : 0.54 - (k - 0.3) * 1.7) * 8) / 8)); } };
const dish = (p: Pen, x: number, y: number, r: number, c: C = "#d8dce8", a = 0) => { p.disc(x, y, r, r * 0.92, tone(c, -0.45)), p.disc(x - 0.6, y - 0.6, r - 1, r * 0.92 - 1, c); for (let q = r - 3; q > 1; q -= 3) p.ring(x - 0.6, y - 0.6, q, q * 0.92, tone(c, -0.16)); for (let j = -r; j < r; j += 1) for (let i = -r; i < r; i += 1) if (i * i + j * j < (r - 2) ** 2 && i + j > r * 0.35) p.veil(x + i, y + j, 1, 1, "#4a5270", 0.32); const X = x + Math.cos(a) * r * 0.75, Y = y + Math.sin(a) * r * 0.75; p.line(x - r * 0.5, y - r * 0.4, X, Y, "#8a90a4"), p.line(x + r * 0.4, y + r * 0.5, X, Y, "#5a6078"), p.disc(X, Y, 1, 1, "#ffd23d"); };
const stick = (p: Pen, x0: number, y0: number, x1: number, y1: number, c: C = "#d0d4e0") => { p.line(x0, y0 + 1, x1, y1 + 1, "#4a5068"), p.line(x0, y0, x1, y1, c); };
const bolts = (p: Pen, l: [number, number][], c: C = "#ffffff") => l.forEach(([x, y]) => p.dot(x, y, c));
const face = (p: Pen, l: [number, number][], c: C) => { const y0 = Math.min(...l.map((q) => q[1])), y1 = Math.max(...l.map((q) => q[1])); for (let y = y0; y <= y1; y += 1) { const xs: number[] = []; l.forEach(([ax, ay], i) => { const [bx, by] = l[(i + 1) % l.length]!; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) p.p(xs[i]!, y, xs[i + 1]! - xs[i]! + 1, 1, c); } };
const CX = SW / 2, CY = SH / 2;
/** Ognuno ha la sua sagoma: si riconoscono anche da un francobollo. */
const BODY: Record<SatId, [tilt: number, draw: (p: Pen) => void]> = {
  nembo: [-0.18, (p) => { stick(p, CX + 14, CY - 4, CX + 26, CY - 4), wing(p, CX + 26, CY - 24, 54, 40); p.p(CX + 26, CY - 5, 54, 1, "#c8ccd8"); foil(p, CX - 36, CY - 16, 50, 30, "#d89a34", 3); p.box(CX - 48, CY - 11, 12, 20, "#e8ecf4"), p.disc(CX - 48, CY - 1, 4, 6, "#1a2440"), p.disc(CX - 49, CY - 2, 2, 3, "#5ab0f0"); for (let i = 0; i < 7; i += 1) p.ring(CX - 18, CY + 18 + i * 3, 4, 1.4, i % 2 ? "#e8a878" : "#b06a40"); stick(p, CX - 18, CY + 14, CX - 18, CY + 38), dish(p, CX + 2, CY + 21, 8, "#e8ecf4", 1.6), p.p(CX - 30, CY - 21, 14, 5, "#8a90a4"), stick(p, CX - 10, CY - 16, CX - 16, CY - 34), p.g(CX - 16, CY - 35, 2, 2, "#ff5a5a"); }],
  cirro: [0.14, (p) => { stick(p, CX - 14, CY, CX - 28, CY), wing(p, CX - 76, CY - 16, 47, 32, "#3a5aa8"); stick(p, CX + 14, CY - 2, CX + 24, CY - 6); wing(p, CX + 24, CY - 24, 22, 32, "#3a5aa8"); face(p, [[CX + 47, CY - 25], [CX + 57, CY - 14], [CX + 57, CY + 20], [CX + 47, CY + 8]], "#24386e"), p.line(CX + 47, CY - 25, CX + 57, CY - 14, "#c8ccd8"), p.line(CX + 57, CY - 14, CX + 57, CY + 20, "#c8ccd8"); foil(p, CX - 16, CY - 20, 32, 38, "#a8b0c4", 8); p.box(CX - 11, CY - 27, 20, 7, "#e8ecf4"), p.disc(CX, CY - 2, 8, 8, "#2a3450"), p.disc(CX, CY - 2, 5, 5, "#0c1224"), p.disc(CX - 2, CY - 4, 1, 1, "#a8e0ff"); stick(p, CX - 8, CY + 18, CX - 18, CY + 38), stick(p, CX + 8, CY + 18, CX + 18, CY + 38); }],
  monsone: [0.32, (p) => { drum(p, CX - 24, CY - 22, 48, 46, "#2c4c98"); for (let j = 0; j < 46; j += 6) p.p(CX - 24, CY - 22 + j, 48, 1, "#7a98d8"); for (const i of [-24, -19, -12, -3, 7, 15, 20]) p.p(CX + i, CY - 22, 1, 46, "#6a88c8"); p.p(CX - 25, CY - 24, 50, 3, "#e8ecf4"), p.p(CX - 25, CY + 23, 50, 3, "#8a90a4"); for (let i = 0; i < 5; i += 1) p.p(CX - 24 + (i > 3 ? 40 : i * 9), CY - 3, 6, 7, "#0c1224"); drum(p, CX - 13, CY - 38, 26, 14, "#e8c060"), p.p(CX - 13, CY - 39, 26, 2, "#fff0b0"), drum(p, CX - 5, CY - 50, 10, 11, "#d0d4e0"), stick(p, CX, CY - 50, CX, CY - 57), drum(p, CX - 9, CY + 26, 18, 8, "#6a7084"); }],
  brina: [-0.1, (p) => { for (const d of [-1, 1]) { const x = d < 0 ? CX - 82 : CX + 26; stick(p, CX + d * 14, CY - 6, CX + d * 26, CY - 6), wing(p, x, CY - 18, 25, 25, "#4a8ab8"), wing(p, x + 29, CY - 18, 25, 25, "#4a8ab8"); } p.box(CX - 15, CY - 26, 30, 38, "#eef6fc", 0.3), p.p(CX - 11, CY - 21, 22, 10, "#c8e0f0"), p.p(CX - 9, CY - 19, 5, 6, "#16283c"), p.p(CX + 2, CY - 19, 7, 6, "#16283c"), p.dot(CX - 8, CY - 18, "#8ae0ff"), p.dot(CX + 3, CY - 18, "#8ae0ff"); for (let i = 0; i < 6; i += 1) p.p(CX - 12, CY - 6 + i * 3, 24, 1, i % 2 ? "#a8c0d4" : "#ffffff"); dish(p, CX, CY + 26, 15, "#f4faff", 1.3), stick(p, CX - 12, CY - 26, CX - 20, CY - 44), stick(p, CX + 12, CY - 26, CX + 20, CY - 44); }],
  lince: [0.22, (p) => { wing(p, CX - 12, CY - 50, 30, 28, "#3a3a6e", 4), wing(p, CX - 12, CY + 22, 30, 28, "#3a3a6e", 4); p.tube(CX - 52, CY - 15, 74, 30, "#3a3e50"), p.p(CX - 18, CY - 15, 3, 30, "#c8a040"), p.p(CX + 8, CY - 15, 3, 30, "#c8a040"); foil(p, CX + 22, CY - 13, 26, 26, "#caa040", 5); p.disc(CX - 52, CY, 6, 15, "#14161f"), p.disc(CX - 51, CY, 4, 11, "#241a4a"), p.disc(CX - 51, CY - 2, 2, 6, "#6a4ac8"), p.dot(CX - 52, CY - 6, "#e8d8ff"); face(p, [[CX - 58, CY - 18], [CX - 50, CY - 17], [CX - 66, CY - 40], [CX - 72, CY - 38]], "#5a6078"), p.line(CX - 71, CY - 38, CX - 57, CY - 18, "#a8b0c4"); stick(p, CX + 48, CY, CX + 62, CY - 6), p.disc(CX + 63, CY - 7, 3, 3, "#d0d4e0"); p.g(CX + 34, CY - 16, 2, 2, "#ff4a4a"); }],
  basilisco: [-0.24, (p) => { face(p, [[CX - 50, CY + 4], [CX - 14, CY - 26], [CX + 34, CY - 20], [CX + 56, CY + 6], [CX + 20, CY + 24], [CX - 24, CY + 22]], "#171a26"), face(p, [[CX - 50, CY + 4], [CX - 14, CY - 26], [CX - 4, CY]], "#3a4058"), face(p, [[CX - 14, CY - 26], [CX + 34, CY - 20], [CX - 4, CY]], "#525a78"), face(p, [[CX + 34, CY - 20], [CX + 56, CY + 6], [CX - 4, CY]], "#2c3248"), face(p, [[CX - 24, CY + 22], [CX - 50, CY + 4], [CX - 4, CY]], "#22273a"); p.disc(CX - 4, CY, 11, 11, "#c89a30"), p.disc(CX - 4, CY, 9, 9, "#12080c"), p.disc(CX - 4, CY, 6, 6, "#8a1420"), p.disc(CX - 4, CY, 3, 3, "#ff5a3a"), p.p(CX - 5, CY - 8, 2, 16, "#1a0508"), p.dot(CX - 7, CY - 3, "#ffe0b0"); for (let i = 0; i < 6; i += 1) p.line(CX + 20 + i * 5, CY + 14 - i * 2, CX + 26 + i * 6, CY + 32 - i * 3, i % 2 ? "#5a6284" : "#8a92b0"); }],
  vedetta: [0.05, (p) => { wing(p, CX - 78, CY - 9, 58, 17, "#5a4a8a"), wing(p, CX + 20, CY - 9, 58, 17, "#5a4a8a"); drum(p, CX - 15, CY - 46, 30, 82, "#c4c8d4"); drum(p, CX - 17, CY - 14, 34, 24, "#d8a840"); p.p(CX - 15, CY - 47, 30, 3, "#6a7084"), p.disc(CX, CY - 47, 14, 4, "#0c101c"), p.disc(CX, CY - 46, 9, 2, "#2a3a6a"); for (const y of [-34, -22, 18, 28]) p.p(CX - 15, CY + y, 30, 1, "#7a8094"); p.p(CX - 7, CY - 9, 4, 13, "#5a2a14"), p.p(CX + 2, CY - 9, 4, 13, "#5a2a14"), p.p(CX - 9, CY - 7, 2, 2, "#5a2a14"), p.p(CX, CY - 7, 2, 2, "#5a2a14"); drum(p, CX - 8, CY + 36, 16, 8, "#4a5068"), p.disc(CX, CY + 45, 9, 3, "#8a5a3a"); }],
  falco: [-0.12, (p) => { for (const d of [-1, 1]) { face(p, [[CX - 10, CY + d * 9], [CX + 14, CY + d * 9], [CX + 44, CY + d * 50], [CX + 20, CY + d * 52]], "#2e4e96"); for (let i = 1; i < 8; i += 1) p.line(CX - 10 + i * 3.9, CY + d * (9 + i * 5.2), CX + 14 + i * 3.9, CY + d * (9 + i * 5), "#7a9ae0"); p.line(CX - 10, CY + d * 9, CX + 20, CY + d * 52, "#e0e4f0"), p.line(CX + 14, CY + d * 9, CX + 44, CY + d * 50, "#8a92b0"); } p.tube(CX - 34, CY - 9, 62, 19, "#b08a58"), p.p(CX - 14, CY - 9, 2, 19, "#6a4a2a"), p.p(CX + 10, CY - 9, 2, 19, "#6a4a2a"); face(p, [[CX - 34, CY - 9], [CX - 56, CY + 3], [CX - 50, CY + 9], [CX - 34, CY + 10]], "#e8ecf4"), p.disc(CX - 39, CY - 2, 3, 3, "#ffd23d"), p.disc(CX - 39, CY - 2, 1, 1, "#14161f"); face(p, [[CX + 28, CY - 6], [CX + 50, CY - 14], [CX + 46, CY], [CX + 50, CY + 14], [CX + 28, CY + 6]], "#6a7084"); }],
  passero: [0.3, (p) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) stick(p, CX + a * 16, CY + b * 16, CX + a * 50, CY + b * 46, "#ffd890"); face(p, [[CX - 19, CY - 14], [CX - 8, CY - 25], [CX + 30, CY - 25], [CX + 19, CY - 14]], "#8a94b0"); face(p, [[CX + 19, CY - 14], [CX + 30, CY - 25], [CX + 30, CY + 13], [CX + 19, CY + 24]], "#3a4260"); wing(p, CX - 18, CY - 13, 36, 36, "#2a5a8a", 9); p.p(CX - 9, CY - 4, 18, 18, "#e8d8b0"), p.disc(CX - 1, CY + 6, 5, 4, "#a86a3a"), p.disc(CX + 3, CY + 2, 3, 3, "#a86a3a"), p.p(CX + 6, CY + 2, 3, 1, "#ffb42a"), p.dot(CX + 4, CY + 1, "#14161f"), p.line(CX - 6, CY + 5, CX - 8, CY + 1, "#7a4a28", 2), p.p(CX - 1, CY + 10, 1, 3, "#7a4a28"), p.p(CX + 2, CY + 10, 1, 3, "#7a4a28"); }],
  lucciola: [0, (p) => { for (let i = 0; i < 4; i += 1) { const a = i * 1.57 + 0.6; stick(p, CX, CY, CX + Math.cos(a) * 54, CY + Math.sin(a) * 50, "#a8e0a8"); } p.ball(CX, CY, 26, "#5a6a58", 0.6); for (let q = -2; q <= 2; q += 1) p.ring(CX, CY, Math.abs(q) * 12 + 1, 26, "#3a463a"), p.p(CX - Math.sqrt(676 - (q * 10) ** 2), CY + q * 10, 2 * Math.sqrt(676 - (q * 10) ** 2), 1, "#3a463a"); p.disc(CX, CY, 13, 13, "#2a3420"), p.disc(CX, CY, 11, 11, "#a8d83a"), p.disc(CX - 1, CY - 1, 8, 8, "#e0ff7a"), p.disc(CX - 2, CY - 2, 4, 4, "#ffffe0"); bolts(p, [[CX - 17, CY - 14], [CX + 16, CY - 14], [CX - 17, CY + 14], [CX + 16, CY + 14]], "#e8f0d8"); }],
  dado: [-0.3, (p) => { for (const [x, y] of [[-52, -8], [52, 8], [-10, -52], [12, 52], [44, -36], [-42, 38]] as const) stick(p, CX, CY, CX + x, CY + y), p.disc(CX + x, CY + y, 2, 2, "#ff7a5a"); face(p, [[CX - 24, CY - 16], [CX - 8, CY - 30], [CX + 34, CY - 30], [CX + 20, CY - 16]], "#ffffff"), face(p, [[CX + 20, CY - 16], [CX + 34, CY - 30], [CX + 34, CY + 12], [CX + 20, CY + 27]], "#a8acbc"), p.box(CX - 24, CY - 16, 44, 44, "#e8ecf4", 0.3); const o = (x: number, y: number, r = 4) => (p.disc(CX + x, CY + y, r, r, "#1c2238"), p.dot(CX + x - 1, CY + y - 1, "#5a6a9a")); for (const x of [-13, 9]) for (const y of [-6, 6, 18]) o(x, y); for (const [x, y] of [[-3, -25], [18, -21]] as const) p.disc(CX + x, CY + y, 4, 1, "#1c2238"); p.disc(CX + 27, CY - 1, 2, 4, "#c83a3a"); }],
  cicala: [0.2, (p) => { for (const d of [-1, 1]) { face(p, [[CX + d * 12, CY - 14], [CX + d * 74, CY - 40], [CX + d * 80, CY - 22], [CX + d * 16, CY + 6]], "#5a8a7a"), face(p, [[CX + d * 12, CY + 4], [CX + d * 60, CY + 26], [CX + d * 52, CY + 38], [CX + d * 10, CY + 18]], "#4a7468"); for (let i = 1; i < 7; i += 1) p.line(CX + d * (12 + i * 10), CY - 14 - i * 4.2, CX + d * (15 + i * 10), CY + 5 - i * 4.4, "#a8dcc8"), p.line(CX + d * (12 + i * 7), CY + 5 + i * 3, CX + d * (10 + i * 6), CY + 18 + i * 3, "#8ac0ae"); p.line(CX + d * 12, CY - 14, CX + d * 74, CY - 40, "#d8ffe8"), p.line(CX + d * 14, CY - 5, CX + d * 78, CY - 30, "#a8dcc8"); } drum(p, CX - 13, CY - 26, 26, 54, "#7a6a48"); for (let i = 0; i < 6; i += 1) p.p(CX - 13, CY + i * 5, 26, 2, "#4a3e28"); p.disc(CX - 10, CY - 27, 6, 6, "#c8502a"), p.disc(CX + 10, CY - 27, 6, 6, "#c8502a"), p.disc(CX - 11, CY - 29, 2, 2, "#ffc090"), p.disc(CX + 9, CY - 29, 2, 2, "#ffc090"), stick(p, CX - 5, CY - 32, CX - 16, CY - 50), stick(p, CX + 5, CY - 32, CX + 16, CY - 50); }],
  perla: [-0.16, (p) => { p.ring(CX, CY, 46, 15, "#c8a860"), p.ring(CX, CY, 45, 14, "#ffe8a8"), p.ring(CX, CY + 1, 46, 15, "#7a5a2a"); p.ball(CX, CY, 25, "#e8dcec", 0.55); for (let y = 0; y < 16; y += 1) for (let x = -46; x <= 46; x += 1) { const q = (x / 46) ** 2 + (y / 15) ** 2; if (q > 0.88 && q < 1.12) p.dot(CX + x, CY + y, q < 1 ? "#ffe8a8" : "#c8a860"); } for (let i = 0; i < 9; i += 1) { const a = 0.3 + i * 0.32; p.disc(CX + Math.cos(a) * 45, CY + Math.sin(a) * 14, 3, 3, "#6a5a9a"), p.dot(CX + Math.cos(a) * 45 - 1, CY + Math.sin(a) * 14 - 1, "#c8b8ff"); } p.disc(CX - 9, CY - 10, 5, 4, "#ffffff"); stick(p, CX, CY - 25, CX, CY - 46), dish(p, CX, CY - 48, 7, "#f4e8ff", 4.7); }],
  corriere: [0.12, (p) => { for (const d of [-1, 1]) stick(p, CX + d * 10, CY - 20, CX + d * 24, CY - 20), wing(p, d < 0 ? CX - 78 : CX + 24, CY - 30, 54, 18, "#8a5a24"); face(p, [[CX - 13, CY - 32], [CX + 13, CY - 32], [CX + 13, CY + 22], [CX - 13, CY + 22]], "#6a7084"), foil(p, CX - 11, CY - 31, 22, 30, "#b8bccc", 12); for (const [d, c] of [[-1, "#e8ecf4"], [0, "#ffffff"], [1, "#a8acc0"]] as const) { const x = CX + d * 22; face(p, [[x - 9, CY + 2], [x + 9, CY + 2 + Math.abs(d) * 3], [x + 9 + d * 5, CY + 42], [x - 9 + d * 5, CY + 42]], c), p.line(x - 9, CY + 2, x - 9 + d * 5, CY + 42, "#ffffff"); for (let j = 0; j < 7; j += 1) for (let i = 0; i < 3; i += 1) p.p(x - 6 + i * 5 + d * j * 0.7, CY + 6 + j * 5, 3, 3, tone(c, -0.24)); } p.p(CX - 7, CY - 26, 14, 9, "#c83a3a"), write(p, CX - 5, CY - 24, "40", "#ffffff"); }],
  filo: [0.38, (p) => { stick(p, CX - 4, CY - 58, CX - 4, CY + 56, "#c8f0a8"); for (let y = -54; y < 14; y += 6) p.line(CX - 7, CY + y, CX - 1, CY + y + 3, "#7aa85a"), p.line(CX - 1, CY + y, CX - 7, CY + y + 3, "#5a8040"); drum(p, CX - 17, CY + 14, 26, 24, "#6ab04a"); for (let j = 0; j < 24; j += 5) p.p(CX - 17, CY + 14 + j, 26, 1, "#a8e07a"); wing(p, CX - 52, CY + 18, 32, 15, "#2e6a5a"), wing(p, CX + 12, CY + 18, 32, 15, "#2e6a5a"); p.disc(CX - 4, CY - 57, 4, 4, "#e8ecf4"), p.dot(CX - 5, CY - 58, "#ffffff"), stick(p, CX - 12, CY + 38, CX - 24, CY + 54), stick(p, CX + 4, CY + 38, CX + 16, CY + 54); p.disc(CX + 2, CY - 34, 3, 2, "#c83a3a"), p.dot(CX + 1, CY - 35, "#14161f"), p.dot(CX + 4, CY - 34, "#14161f"); }],
  belvedere: [-0.06, (p) => { for (const d of [-1, 1]) for (const y of [-52, -24, 10, 38]) { const x = d < 0 ? CX - 84 : CX + 48; wing(p, x, CY + y, 36, 13, "#8a5a9a", 4); } p.p(CX - 50, CY - 1, 100, 3, "#a8acbc"), p.p(CX - 50, CY + 2, 100, 1, "#5a6074"); for (const d of [-1, 1]) p.p(CX + d * 47 - 1, CY - 52, 2, 104, "#c8ccd8"); for (let x = -48; x < 48; x += 6) p.line(CX + x, CY - 1, CX + x + 3, CY + 2, "#e8ecf4"); drum(p, CX - 8, CY - 50, 16, 96, "#dfe4ee"), p.tube(CX - 34, CY - 18, 68, 15, "#e8ecf4"), p.tube(CX - 26, CY + 12, 52, 15, "#d0d6e4"); p.p(CX - 9, CY - 20, 18, 3, "#8a90a4"), p.p(CX - 9, CY + 10, 18, 3, "#8a90a4"); p.disc(CX, CY + 49, 9, 7, "#8a90a4"), p.disc(CX, CY + 50, 6, 5, "#ffd890"), p.p(CX, CY + 45, 1, 10, "#6a7084"), p.p(CX - 6, CY + 50, 13, 1, "#6a7084"); for (const [x, y] of [[-26, -12], [-18, -12], [18, -12], [26, -12], [-16, 18], [16, 18]] as const) p.g(CX + x, CY + y, 3, 3, "#ffe8a0"); for (let i = 0; i < 4; i += 1) p.p(CX - 4 + i * 2, CY - 40, 1, 14, i % 2 ? "#c83a3a" : "#ffffff"); dish(p, CX + 26, CY - 24, 6, "#ffffff", 5); }],
  tordo: [0.26, (p) => { stick(p, CX - 12, CY + 4, CX - 28, CY + 8), wing(p, CX - 64, CY - 6, 36, 24, "#38456a", 6, 0.34); stick(p, CX + 12, CY + 4, CX + 26, CY + 1); face(p, [[CX + 26, CY - 8], [CX + 48, CY - 14], [CX + 42, CY + 2], [CX + 50, CY + 9], [CX + 26, CY + 14]], "#2c3654"), p.line(CX + 48, CY - 14, CX + 42, CY + 2, "#a8acbc"), p.line(CX + 42, CY + 2, CX + 50, CY + 9, "#a8acbc"); for (let y = -24; y <= 28; y += 1) { const w = 19 * Math.sqrt(1 - (y / (y < 0 ? 25 : 29)) ** 2); for (let x = -w; x <= w; x += 1) p.dot(CX + x, CY + y, tone(y > 2 ? "#a86a3c" : "#6a4a3a", 0.35 - (x + 19) / 34 + (smooth(x + 50, y + 50, 4, 3) - 0.5) * 0.5)); } for (const y of [-10, 2, 14]) p.p(CX - 17, CY + y, 34, 1, "#3a2820"); for (let i = 0; i < 7; i += 1) p.p(CX - 12 + i * 4, CY + 7 + (i % 2) * 4, 2, 3, "#5a3420"); p.disc(CX, CY - 15, 4, 4, "#14161f"), p.ring(CX, CY - 15, 4, 4, "#c8a878"); stick(p, CX - 4, CY - 24, CX - 12, CY - 46), stick(p, CX + 4, CY - 24, CX + 12, CY - 40); }],
  vespa: [-0.36, (p) => { for (const y of [-28, -14, 14, 28]) { p.disc(CX, CY + y, 0, 0, "#ffd23d"); } for (let y = -44; y <= 44; y += 1) { const w = 4 + 21 * Math.abs(Math.sin((y / 44) * Math.PI * 0.98 + (y < 0 ? 0.05 : -0.05))) * (Math.abs(y) < 7 ? 0.35 : 1), k = Math.floor((y + 44) / 7) % 2; for (let x = -w; x <= w; x += 1) p.dot(CX + x, CY + y, tone(k ? "#e8b020" : "#22222e", 0.42 - ((x + w) / (2 * w)) * 0.95)); } for (const d of [-1, 1]) { face(p, [[CX + d * 7, CY - 4], [CX + d * 62, CY - 24], [CX + d * 66, CY - 12], [CX + d * 7, CY + 4]], "#8ab0c8"); for (let i = 1; i < 6; i += 1) p.line(CX + d * (7 + i * 10), CY - 4 - i * 3.6, CX + d * (7 + i * 10.6), CY + 4 - i * 2.8, "#d8f0ff"); p.line(CX + d * 7, CY - 4, CX + d * 62, CY - 24, "#ffffff"); } stick(p, CX, CY + 44, CX, CY + 57, "#e8ecf4"), p.disc(CX - 6, CY - 34, 3, 3, "#14161f"), p.disc(CX + 6, CY - 34, 3, 3, "#14161f"), p.dot(CX - 7, CY - 35, "#ff8a5a"), p.dot(CX + 5, CY - 35, "#ff8a5a"); }],
  quercia: [0.1, (p) => { for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { stick(p, CX + dx * 14, CY + dy * 14, CX + dx * 32, CY + dy * 24), wing(p, dx < 0 ? CX - 64 : CX + 32, dy < 0 ? CY - 42 : CY + 18, 32, 22, "#4a4a5e", 6, 0.16); } const o: [number, number][] = [[CX - 9, CY - 26], [CX + 9, CY - 26], [CX + 25, CY - 10], [CX + 25, CY + 9], [CX + 9, CY + 25], [CX - 9, CY + 25], [CX - 25, CY + 9], [CX - 25, CY - 10]]; face(p, o, "#6a5238"); for (const [i, c] of ["#c8a878", "#a88a5e", "#7a6040", "#4e3c28", "#3a2c1e", "#5a4630", "#8a6e4a", "#b89868"].entries()) face(p, [[CX, CY], o[i]!, o[(i + 1) % 8]!], c); for (let r = 4; r < 22; r += 4) p.ring(CX, CY, r, r, r % 8 ? "#4e3c28" : "#8a6e4a"); p.disc(CX, CY, 2, 2, "#ffd890"), p.line(CX + 4, CY - 3, CX + 21, CY - 12, "#1c140c"), p.line(CX + 12, CY - 7, CX + 14, CY - 17, "#1c140c"); stick(p, CX, CY - 26, CX, CY - 52, "#c8a878"), stick(p, CX, CY + 25, CX, CY + 50, "#c8a878"); }],
  giona: [-0.14, (p) => { wing(p, CX - 30, CY - 48, 34, 18, "#2e6a8a"), wing(p, CX - 30, CY + 32, 34, 18, "#2e6a8a"), stick(p, CX - 13, CY - 30, CX - 13, CY - 20), stick(p, CX - 13, CY + 20, CX - 13, CY + 32); for (let y = -20; y <= 20; y += 1) for (let x = -52; x <= 36; x += 1) { const u = x < -10 ? (x + 10) / 42 : (x + 10) / 48, w = 20 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** (x < -10 ? 2.6 : 1.5))); if (Math.abs(y) <= w) p.dot(CX + x, CY + y, y > w * 0.35 ? tone("#d8e4ec", -((x + 60) % 5 === 0 ? 0.3 : 0.02)) : tone("#3a6e94", 0.4 - ((y + w) / (2 * w + 1)) * 0.6 + (smooth(x + 99, y + 60, 5, 2) - 0.5) * 0.2)); } face(p, [[CX + 32, CY - 3], [CX + 56, CY - 20], [CX + 50, CY], [CX + 56, CY + 18], [CX + 32, CY + 4]], "#2e5a7c"); p.disc(CX - 38, CY - 3, 2, 2, "#0c1420"), p.dot(CX - 39, CY - 4, "#ffffff"), dish(p, CX + 10, CY - 24, 10, "#e0ecf4", 4.4), stick(p, CX - 30, CY - 18, CX - 34, CY - 36, "#8ac8e8"); }],
  magellana: [0.4, (p) => { dish(p, CX - 14, CY - 6, 33, "#d8d4c8", -0.5); p.line(CX - 34, CY - 20, CX - 26, CY - 8, "#5a5648"), p.line(CX - 26, CY - 8, CX - 30, CY + 4, "#5a5648"); foil(p, CX + 20, CY + 2, 26, 28, "#a87a3c", 21), stick(p, CX + 12, CY + 6, CX + 22, CY + 12), wing(p, CX + 48, CY - 6, 32, 20, "#3a5a7a", 5, 0.12); p.disc(CX + 33, CY + 16, 6, 6, "#e8ecf4"), p.ring(CX + 33, CY + 16, 6, 6, "#5a6074"), p.line(CX + 33, CY + 16, CX + 30, CY + 12, "#c83a3a"), p.line(CX + 33, CY + 16, CX + 36, CY + 20, "#2a3a6a"); }],
  rondine: [-0.2, (p) => { for (const d of [-1, 1]) { face(p, [[CX - 8, CY + d * 6], [CX + 12, CY + d * 6], [CX + 34, CY + d * 34], [CX + 58, CY + d * 54], [CX + 20, CY + d * 42]], "#26408a"); for (let i = 1; i < 7; i += 1) p.line(CX - 8 + i * 4.6, CY + d * (6 + i * 5.6), CX + 12 + i * 5, CY + d * (6 + i * 5), "#7a9aec"); p.line(CX - 8, CY + d * 6, CX + 20, CY + d * 42, "#d8e4ff"), p.line(CX + 20, CY + d * 42, CX + 58, CY + d * 54, "#a8c0f8"); face(p, [[CX + 20, CY + d * 2], [CX + 36, CY + d * 3], [CX + 72, CY + d * 15], [CX + 34, CY + d * 8]], "#1c2f68"), p.line(CX + 20, CY + d * 2, CX + 72, CY + d * 15, "#8aa8f0"); } p.tube(CX - 30, CY - 9, 54, 18, "#2c4a9c", 0.5), p.p(CX - 30, CY + 3, 54, 5, "#f0ece0"), p.p(CX - 30, CY + 7, 54, 2, "#c0bcae"); face(p, [[CX - 30, CY - 8], [CX - 46, CY + 1], [CX - 30, CY + 8]], "#b8502e"), p.disc(CX - 33, CY - 3, 1, 1, "#ffffff"), p.disc(CX - 22, CY + 3, 2, 2, "#c8602e"); p.disc(CX - 4, CY - 1, 4, 4, "#8a5a20"), p.disc(CX - 4, CY - 1, 3, 3, "#ffc860"), p.dot(CX - 5, CY - 2, "#fff8d8"); write(p, CX + 6, CY - 5, "71", "#c8d8ff"); stick(p, CX - 14, CY - 9, CX - 20, CY - 36, "#c8d4f0"); }],
};
const sprites = new Map<string, { w: number; h: number; a: Uint32Array }>();
/** La sagoma di un satellite, inclinata e rimpicciolita una volta sola. */
function sprite(id: SatId, k: number, turn: number) {
  const key = `${id}:${k}:${turn}`; let q = sprites.get(key);
  if (q) return q;
  const p = new Pix(SW, SH), [tilt, draw] = BODY[id]; p.a.fill(EMPTY), draw(p);
  const w = Math.ceil(190 * k), a = new Uint32Array(w * w).fill(EMPTY), c = Math.cos(tilt + turn), n = Math.sin(tilt + turn), st = k < 0.75 ? 2 : 1;
  for (let y = 0; y < w; y += 1) for (let x = 0; x < w; x += 1) { let r = 0, g = 0, b = 0, m = 0; for (let j = 0; j < st; j += 1) for (let i = 0; i < st; i += 1) { const X = (x + (i + 0.5) / st - w / 2) / k, Y = (y + (j + 0.5) / st - w / 2) / k, u = Math.floor(X * c + Y * n + CX), v = Math.floor(-X * n + Y * c + CY); if (u < 0 || v < 0 || u >= SW || v >= SH) continue; const z = p.a[v * SW + u]!; if (z !== EMPTY) (r += z >> 16), (g += (z >> 8) & 255), (b += z & 255), (m += 1); } if (m > st) a[y * w + x] = (Math.round(r / m) << 16) | (Math.round(g / m) << 8) | Math.round(b / m); else if (st === 1 && m) a[y * w + x] = (r << 16) | (g << 8) | b; }
  if (sprites.size > 160) sprites.clear();
  sprites.set(key, (q = { w, h: w, a }));
  return q;
}
/** Disegna un satellite con il centro in (x, y). `dark` da 0 a 1: è nell'ombra della Terra. */
export function sat(s: Pix, id: SatId, x: number, y: number, k = 1, o: { turn?: number; dark?: number } = {}) {
  const q = sprite(id, k, o.turn ?? 0), X = Math.round(x - q.w / 2), Y = Math.round(y - q.h / 2);
  for (let j = 0; j < q.h; j += 1) for (let i = 0; i < q.w; i += 1) { const c = q.a[j * q.w + i]!; if (c !== EMPTY) s.dot(X + i, Y + j, o.dark ? mix(c, "#0a1230", o.dark) : c); }
}

// ------------------------------------------------------------------ le cartoline
export const QSL_W = 96;
export const QSL_H = 64;
/** La cartolina di un satellite: lui, un pezzo di Terra, e il timbro. */
export function drawQsl(g: G, id: string) {
  const [k, got, best] = id.split("|") as [SatId, string, string], s = new Pix(QSL_W, QSL_H), h = hash(k); s.self = 255;
  if (got !== "1") { s.p(0, 0, QSL_W, QSL_H, "#0c1120"), stars(s, 1, 1, QSL_W - 2, QSL_H - 2, h, 0.6); const q = sprite(k, 0.46, 0), X = (QSL_W - q.w) >> 1, Y = (QSL_H - q.h) >> 1; for (let j = 0; j < q.h; j += 1) for (let i = 0; i < q.w; i += 1) if (q.a[j * q.w + i] !== EMPTY) s.dot(X + i, Y + j, k === "rondine" ? "#10162a" : "#26304e"); }
  else {
    stars(s, 0, 0, QSL_W, QSL_H, h, 0.9); const up = h % 3; globe(s, { cx: up === 0 ? 20 : up === 1 ? 76 : 48, cy: 104, R: 62, lon: (h % 360) - 180, lat: 4 - (h % 50), sun: [up === 1 ? 0.7 : -0.7, -0.6, 0.5], seed: h % 50 }); sat(s, k, 48, 28, 0.5);
    for (const [x, y, w, z] of [[0, 0, QSL_W, 1], [0, QSL_H - 1, QSL_W, 1], [0, 0, 1, QSL_H], [QSL_W - 1, 0, 1, QSL_H]] as const) s.p(x, y, w, z, +best >= 80 ? "#ffd23d" : "#d8dce8");
    if (+best >= 80) s.disc(87, 9, 5, 5, "#b8862a"), s.disc(87, 9, 4, 4, "#ffd23d"), s.dot(86, 8, "#fff8d0");
  }
  s.develop(0), s.begin(), s.flush(g);
}

// ------------------------------------------------------------------ il primo piano di uno spento
export const SPACE_W = 480;
export const SPACE_H = 200;
let far: { key: string; s: Pix } | null = null;
/** Un satellite nel suo cielo, con la Terra che gira sotto. `sick` = quanti guasti ha ancora. */
export function drawSpace(g: G, v: { sat: SatId; sick: number; lon: number }, t: number) {
  const key = `${v.sat}|${v.lon}`, h = hash(v.sat);
  if (far?.key !== key) { const q = new Pix(SPACE_W, SPACE_H); q.self = 255, stars(q, 0, 0, SPACE_W, SPACE_H, h), globe(q, { cx: h % 2 ? 380 : 90, cy: 330, R: 250, lon: v.lon, lat: -28, sun: h % 2 ? [-0.8, -0.5, 0.5] : [0.8, -0.5, 0.5], seed: h % 40 }), q.develop(0), (far = { key, s: q }); }
  const s = far.s; s.begin(), (s.self = 255);
  const turn = v.sick ? Math.round(Math.sin(t / 2600) * 5) * 0.05 : Math.round(Math.sin(t / 5000) * 2) * 0.02; sat(s, v.sat, 240, 92 + Math.sin(t / 1700) * 3, 1, { turn, dark: v.sick ? 0.34 : 0 });
  const on = v.sick ? t % 3100 < 130 : t % 1000 < 520; if (on) { s.disc(240, 92, 2, 2, v.sick ? "#ff5a4a" : "#7affb0"); for (let r = 4; r < 13; r += 1) for (let i = 0; i < 20; i += 1) dab(s, Math.round(240 + Math.cos(i * 0.314) * r), Math.round(92 + Math.sin(i * 0.314) * r), v.sick ? "#ff5a4a" : "#7affb0", 0.5 - r / 26); }
  if (!v.sick) for (let i = 0; i < 3; i += 1) { const r = ((t / 26 + i * 40) % 120) + 24; for (let a = 0.6; a < 2.5; a += 0.5 / r * 3) dab(s, Math.round(240 + Math.cos(a) * r), Math.round(92 + Math.sin(a) * r), "#7affb0", 0.6 * (1 - r / 150)); }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ dentro il Belvedere
export const BEL_W = 480;
export const BEL_H = 240;
let hall: { key: string; s: Pix } | null = null;
const SKIN: Record<CrewId, [skin: C, hair: C, suit: C, trim: C]> = { sol: ["#c88a5e", "#2a1a18", "#2e5a9a", "#ffd23d"], tome: ["#e8b890", "#8a4a24", "#c8642e", "#ffffff"], priya: ["#9a6442", "#14101a", "#3a8a5a", "#e8f0c8"] };
/** Una persona che galleggia: gambe raccolte, un braccio alla maniglia, i capelli che non sanno dove andare. */
function floater(s: Pix, id: CrewId, x: number, y: number, t: number, big: boolean) {
  const [skin, hair, suit, trim] = SKIN[id], q = Math.sin(t / 900 + id.length) * 2, Y = Math.round(y + q);
  // gambe e scarpe
  s.line(x + 3, Y + 26, x + 14, Y + 34, tone(suit, -0.24), 6), s.line(x + 14, Y + 34, x + 8, Y + 45, tone(suit, -0.3), 5), s.line(x - 1, Y + 27, x + 4, Y + 39, suit, 6), s.line(x + 4, Y + 39, x - 4, Y + 48, tone(suit, -0.12), 5), s.p(x - 7, Y + 49, 8, 4, "#e8ecf4"), s.p(x + 4, Y + 46, 8, 4, "#c8ccd8");
  // busto, con cerniera e tasca
  for (let j = 0; j < 22; j += 1) for (let i = -8; i < 9; i += 1) s.dot(x + i + (j > 16 ? 1 : 0), Y + 8 + j, tone(suit, 0.22 - (i + 8) / 26 - (j > 18 ? 0.12 : 0) + (smooth(x + i, j, 5, 3) - 0.5) * 0.2));
  s.p(x, Y + 8, 1, 21, tone(suit, -0.4)), s.p(x - 6, Y + 13, 5, 4, trim), s.p(x - 5, Y + 14, 3, 1, tone(suit, -0.2)), s.p(x + 3, Y + 13, 3, 2, trim);
  // le braccia: una tiene la maniglia, l'altra fa quello che serve
  s.line(x + 7, Y + 11, x + 17, Y + 5, tone(suit, -0.18), 5), s.line(x + 17, Y + 5, x + 23, Y - 5, tone(suit, -0.24), 4), s.p(x + 22, Y - 9, 5, 5, skin), s.line(x - 9, Y + 11, x - 17, Y + 18, suit, 5), s.line(x - 17, Y + 18, x - 21, Y + 10, tone(suit, 0.1), 4), s.p(x - 23, Y + 6, 5, 5, skin);
  // testa
  s.p(x - 3, Y + 4, 7, 5, tone(skin, -0.24)); for (let j = -9; j <= 7; j += 1) for (let i = -8; i <= 8; i += 1) if ((i / 7.6) ** 2 + ((j - (j > 0 ? 0 : 0.5)) / (j > 0 ? 7.4 : 9.2)) ** 2 <= 1) s.dot(x + i, Y - 3 + j, tone(skin, 0.14 - (i + 8) / 48 - (j > 4 ? 0.1 : 0)));
  const wide = big && t % 3700 > 170; for (const d of [-3, 3]) s.p(x + d - 1, Y - 4, 3, 2, "#ffffff"), s.p(x + d, Y - 4, 1, 2, "#2a2030"), s.p(x + d - 1, Y - 6, 3, 1, tone(hair, 0.08)), !wide && big && s.p(x + d - 1, Y - 4, 3, 2, tone(skin, -0.12)); s.p(x, Y - 3, 1, 3, tone(skin, -0.2)), s.p(x - 2, Y + 1, 5, 1, "#a04a48"), big && Math.floor(t / 170) % 3 && s.p(x - 1, Y + 2, 3, 1, "#7a2a30");
  if (id === "sol") for (let i = -9; i <= 9; i += 1) { const z = 5 + Math.round(grain(i, 2, 5) * 5 + Math.sin(t / 500 + i) * 0.8); s.p(x + i, Y - 10 - z + Math.abs(i) / 1.7, 1, z + 1, tone(hair, grain(i, 4) * 0.24)); if (Math.abs(i) > 7) s.p(x + i, Y - 9, 1, 8, hair); }
  else if (id === "tome") { for (let i = -8; i <= 8; i += 1) { const z = 3 + Math.round(grain(i, 6, 5) * 4); s.p(x + i, Y - 9 - z + Math.abs(i) / 2, 1, z + 2, tone(hair, grain(i, 4) * 0.3)); } for (let i = -7; i <= 7; i += 1) s.p(x + i, Y + 2 - Math.floor(Math.abs(i) / 4), 1, 6 - Math.floor(Math.abs(i) / 2.4), tone(hair, grain(i, 9) * 0.2)); s.p(x - 2, Y + 2, 5, 1, "#a04a48"); }
  else { s.disc(x, Y - 9, 8, 4, hair); for (const d of [-8, 7]) s.p(x + d, Y - 8, 2, 8, hair); for (let i = 0; i < 26; i += 1) { const w = Math.sin(t / 620 + i * 0.3) * (i / 6); s.p(x + 7 + i * 0.7, Y - 11 - i * 0.45 + w, 3, 3, tone(hair, i % 3 ? 0.1 : 0.24)); } s.dot(x, Y - 7, "#d83a4a"); }
}
export type BelView = { lon: number; lat: number; sun: number; /** chi sta parlando */ who: CrewId | null };
export function drawBel(g: G, v: BelView, t: number) {
  const day = v.sun > -6, key = `${Math.round(v.lon / 6)}|${Math.round(v.lat / 6)}|${day ? 1 : 0}`, W = BEL_W, H = BEL_H, ox = 240, oy = 104, OR = 88;
  if (hall?.key !== key) {
    const s = new Pix(W, H); s.self = 0, s.ambient(day ? "#dce8ff" : "#8a94c8", day ? 0.72 : 0.55);
    // il modulo: pareti imbottite, corrimano, armadietti
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = Math.abs(x - ox) / 240, k = 0.12 - u * 0.36 - Math.abs(y - 120) / 520; s.dot(x, y, tone(y < 20 || y > 216 ? "#7a8298" : "#c4cad8", k + (smooth(x, y, 13, 3) - 0.5) * 0.09)); }
    for (let i = 0; i < 6; i += 1) for (const d of [0, 1]) { const x = d ? 366 + (i % 2) * 56 : 8 + (i % 2) * 56, y = 26 + Math.floor(i / 2) * 63; s.box(x, y, 51, 57, "#d4dae6", 0.16), s.p(x + 4, y + 4, 43, 1, "#a8b0c0"), s.p(x + 19, y + 49, 13, 3, "#6a7288"), s.p(x + 19, y + 48, 13, 1, "#f4f8ff"); }
    // un orto in una scatola, un portatile, le fotografie di casa, il foglio dei numeri
    s.p(14, 34, 39, 34, "#1c2430"), s.g(14, 34, 39, 3, "#ff8ae0"); for (let i = 0; i < 90; i += 1) { const x = 17 + grain(i, 1, 4) * 32, y = 48 + grain(i, 2, 4) * 17; s.disc(x, y, 2, 1, grain(i, 3) > 0.5 ? "#6ac84a" : "#3a8a34"), s.dot(x, y - 1, "#c0f08a"); }
    s.p(68, 95, 43, 29, "#2a3040"), s.g(70, 97, 39, 24, "#0c2438"); for (let i = 0; i < 8; i += 1) s.g(73, 100 + i * 2.5, 8 + grain(i, 7) * 24, 1, i % 3 ? "#4ac8a0" : "#ffd23d"); s.p(66, 124, 47, 4, "#4a5268");
    for (const [x, y, c] of [[13, 98, "#e8a060"], [31, 94, "#6aa0d8"], [20, 114, "#8ac07a"]] as const) s.p(x, y, 15, 12, "#f8f4e8"), s.p(x + 1, y + 1, 13, 8, c), s.disc(x + 5, y + 6, 2, 2, "#5a3a30"), s.disc(x + 10, y + 6, 2, 2, "#8a5a44");
    s.p(376, 96, 27, 33, "#f4ecd0"), s.p(376, 96, 27, 2, "#d8ccaa"), s.p(386, 93, 7, 5, "#e8d060"); for (let i = 0; i < 6; i += 1) write(s, 379, 101 + i * 4.4, String((i * 48271 + 41417) % 100000), i ? "#6a5a48" : "#a83a30");
    s.p(432, 34, 39, 40, "#2a2f3e"); for (let i = 0; i < 9; i += 1) s.g(437 + (i % 3) * 11, 40 + Math.floor(i / 3) * 11, 6, 5, ["#ff6a5a", "#5affa0", "#ffd23d", "#5ac0ff"][(i * 7) % 4]!), s.p(437 + (i % 3) * 11, 46 + Math.floor(i / 3) * 11, 6, 1, "#8a90a4"); s.p(434, 160, 32, 25, "#a8542e"), s.p(438, 164, 24, 9, "#e8c890"), write(s, 441, 166, "PASTA", "#7a3a20");
    for (const y of [20, 212]) s.tube(0, y, W, 5, "#e0b840"); for (let x = 20; x < W; x += 74) s.p(x, 20, 4, 5, "#6a7288"), s.p(x, 212, 4, 5, "#6a7288"); s.p(0, 218, W, 22, "#5a627a"); for (let x = 0; x < W; x += 24) s.p(x, 218, 1, 22, "#3e4558"); s.p(0, 0, W, 18, "#9aa2b6"); for (const x of [60, 200, 340]) s.g(x, 6, 80, 5, "#f4faff");
    // l'oblò a sette vetri: fuori c'è la Terra di adesso
    s.disc(ox, oy, OR + 12, OR + 12, "#5a6278"), s.disc(ox - 1, oy - 1, OR + 11, OR + 11, "#a8b0c4"), s.ring(ox, oy, OR + 6, OR + 6, "#e8f0ff"); for (let i = 0; i < 18; i += 1) s.disc(ox + Math.cos((i * TAU) / 18) * (OR + 7), oy + Math.sin((i * TAU) / 18) * (OR + 7), 2, 2, "#6a7288"), s.dot(ox + Math.cos((i * TAU) / 18) * (OR + 7) - 1, oy + Math.sin((i * TAU) / 18) * (OR + 7) - 1, "#ffffff");
    const q = new Pix(OR * 2 + 2, OR * 2 + 2); q.self = 255, stars(q, 0, 0, q.w, q.h, 9), globe(q, { cx: OR, cy: OR + 74, R: 128, lon: v.lon, lat: v.lat - 34, sun: day ? [-0.5, -0.5, 0.7] : [0.4, -0.8, -0.62], seed: 6 });
    s.self = 255; for (let y = 0; y < q.h; y += 1) for (let x = 0; x < q.w; x += 1) if ((x - OR) ** 2 + (y - OR) ** 2 < OR * OR) s.dot(ox - OR + x, oy - OR + y, q.a[y * q.w + x]!);
    s.self = 0; for (let i = 0; i < 6; i += 1) { const a = i * (TAU / 6) + 0.52; s.line(ox + Math.cos(a) * 36, oy + Math.sin(a) * 36, ox + Math.cos(a) * OR, oy + Math.sin(a) * OR, "#8a92a8", 3); } for (let r = 34; r < 38; r += 1) s.ring(ox, oy, r, r, r === 34 ? "#e0e8f4" : "#7a8298");
    s.lamp(ox, oy, 210, day ? "#a8d0ff" : "#4a64b8", day ? 0.5 : 0.34), s.develop(6), (hall = { key, s });
  }
  const s = hall.s; s.begin();
  floater(s, "tome", 146, 142, t, v.who === "tome"), floater(s, "priya", 336, 128, t + 700, v.who === "priya"), floater(s, "sol", 240, 154, t + 300, v.who === "sol");
  // il cacciavite di Tomé, una lattuga, una bolla d'acqua
  s.line(112 + Math.sin(t / 800) * 4, 176 + Math.cos(t / 600) * 5, 121 + Math.sin(t / 800) * 4, 171 + Math.cos(t / 600) * 5, "#d8dce8", 2), s.p(107 + Math.sin(t / 800) * 4, 177 + Math.cos(t / 600) * 5, 6, 4, "#e8482e"); { const x = 372 + Math.sin(t / 1100) * 5, y = 176 + Math.cos(t / 900) * 6; s.disc(x, y, 6, 5, "#4a9a3a"), s.disc(x - 1, y - 1, 4, 3, "#8ad05a"), s.disc(x + 1, y - 2, 2, 1, "#d0f0a0"); } { const x = 292 + Math.sin(t / 700) * 7, y = 200 + Math.sin(t / 1300) * 4; s.disc(x, y, 4, 4 + Math.sin(t / 200) * 0.6, "#8ac8f0"), s.p(x - 2, y - 2, 2, 1, "#ffffff"); }
  if (v.who) { const [x, y] = v.who === "tome" ? [146, 118] : v.who === "priya" ? [336, 100] : [240, 128], n = Math.floor(t / 260) % 4; for (let i = 0; i < 3; i += 1) if (i < n) s.g(x + 13 + i * 4, y - 2 - i * 3, 2, 2, "#ffffff"); }
  s.flush(g);
}

// ------------------------------------------------------------------ la Rondine
export const RON_W = 480;
export const RON_H = 250;
let nest: { key: string; s: Pix } | null = null;
/** Lei, di notte, e sotto le otto finestre accese. La tua è la nona. */
export function drawRondine(g: G, v: { lon: number; lat: number; mine: boolean; memories: number }, t: number) {
  const key = `${Math.round(v.lon / 8)}`;
  if (nest?.key !== key) { const q = new Pix(RON_W, RON_H); q.self = 255, stars(q, 0, 0, RON_W, RON_H, 71, 1.4), globe(q, { cx: 250, cy: 520, R: 380, lon: v.lon, lat: v.lat * 0.5 - 52, sun: [-0.9, -0.5, -0.34], seed: 12, cloud: 0.7 }), q.develop(0), (nest = { key, s: q }); }
  const s = nest.s; s.begin(), (s.self = 255);
  const x = 236 + Math.sin(t / 5200) * 12, y = 82 + Math.sin(t / 3100) * 4;
  // il nastro: ogni voce ritrovata è una luce che la segue
  for (let i = 0; i < v.memories; i += 1) { const a = t / 1900 - i * 0.24, k = 1 - i / 20; s.disc(x + 62 + i * 9 + Math.sin(a) * 3, y + 14 + Math.sin(a * 1.4) * (7 + i * 0.8) + i * 1.6, i % 4 ? 0 : 1, i % 4 ? 0 : 1, mix("#24407a", "#ffe0a0", k)); }
  sat(s, "rondine", x, y, 1); if (Math.sin(t / 700) > -0.4) for (let r = 1; r < 9; r += 1) for (let i = 0; i < 16; i += 1) dab(s, Math.round(x - 4 + Math.cos(i * 0.393) * r), Math.round(y + Math.sin(i * 0.393) * r), "#ffc860", 0.5 - r / 18);
  for (let i = 0; i < 9; i += 1) { if (i === 8 && !v.mine) break; const X = 44 + ((i * 163) % 400), Y = Math.max(178, 520 - Math.sqrt(380 * 380 - (X - 250) ** 2) + 12 + ((i * 37) % 44)), k = 0.6 + Math.sin(t / 420 + i * 1.7) * 0.4, c = i === 8 ? "#7affd0" : "#ffd890"; for (let r = 1; r < 8; r += 1) for (let j = 0; j < 14; j += 1) dab(s, Math.round(X + Math.cos(j * 0.449) * r), Math.round(Y + Math.sin(j * 0.449) * r * 0.7), c, (0.55 - r / 15) * k); s.p(X - 1, Y - 1, 2, 2, "#ffffff"); if ((Math.floor(t / 2400) + 9 - i) % 9 === 0) { const q = (t % 2400) / 2400; for (let z = 0; z < 26; z += 1) { const w = (q * 1.3 - z * 0.014); if (w > 0 && w < 1) dab(s, Math.round(X + (x - X) * w), Math.round(Y + (y + 10 - Y) * w), c, 0.9 - z * 0.034); } } }
  s.self = 0, s.flush(g);
}
