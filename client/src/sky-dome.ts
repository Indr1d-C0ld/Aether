// Il cielo, disegnato: sedici nuvole costruite come si formano davvero (cumuli a mucchi con il fondo piatto, celle in prospettiva, veli,
// torri con l'incudine) e trentaquattro fenomeni. La parte ferma si dipinge una volta; lampi, scie, pioggia e aurore si muovono sopra.
import { sightOf, type CloudId, type SightId } from "../../shared/sky.ts";
import type { Weather } from "../../shared/crowd.ts";
import { bayer, grain, hash, mix, Pix, rnd, skyAt, smooth, tone, type C, type Sky } from "./pix.ts";
import { townOf } from "./towns-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const DOME_W = 480;
export const DOME_H = 270;
export type DomeView = { city: string; hour: number; sun: number; moon: number; sky: Weather; cloud: CloudId; sight: SightId | null; spot: number; seed: number; wind: number; /** nelle figurine dell'album non c'è la città */ card?: boolean; /** sulla terrazza l'orizzonte sta più in alto, e davanti c'è il tetto */ roof?: (d: Dome) => void };
const cl = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const TAU = Math.PI * 2;
/** Un punto velato, con il retino: così le sfumature restano pixel. */
export const dab = (s: Pix, x: number, y: number, c: C, k: number) => { const q = k + (bayer(x, y) - 0.5) * 0.1; if (q > 0.03) s.veil(x, y, 1, 1, c, Math.min(1, q)); };

/** Fenomeni che stanno intorno al sole, o alla luna: è l'astro che si sposta nel riquadro giusto. */
const SUNNY: SightId[] = ["alone", "pareli", "colonna", "raggioverde", "iride"], MOONY: SightId[] = ["cenerina", "corona"];
/** Questi si vedono con il sole alle spalle: nel quadro il sole non c'è. */
const BEHIND: SightId[] = ["arcobaleno", "doppio", "arconebbia", "spettro", "albarosa"];
const NIGHT = -8;
export type Dome = { s: Pix; W: number; H: number; hy: number; u: number; sky: Sky; sx: number; sy: number; day: boolean; mx: number; my: number; zx: number; zy: number };

// ------------------------------------------------------------------ le nuvole
type Heap = { x: number; y: number; w: number; h: number; lit: C; mid: C; dark: C; lx: number; ly: number; seed: number; n?: number; flat?: boolean; top?: number };
/** Un mucchio di cavolfiore: tante sfere, ognuna con la sua luce, bordo mosso, fondo piatto. */
function heap(s: Pix, o: Heap) {
  const r = rnd(o.seed), l: [number, number, number][] = [], n = o.n ?? 26;
  for (let i = 0; i < n; i += 1) {
    const u = r() * 2 - 1, up = r() ** 1.3 * (1 - Math.abs(u) ** 1.6), R = (0.13 + r() * 0.17) * Math.min(o.w, o.h * 1.5) * (1 - up * 0.32);
    l.push([o.x + u * o.w * 0.44 * (1 - up * (o.top ?? 0.35)), o.y - up * o.h * 0.86 - R * 0.3, R]);
  }
  const L = Math.hypot(o.lx, o.ly, 0.7), lx = o.lx / L, ly = o.ly / L, lz = 0.7 / L;
  for (let y = Math.floor(o.y - o.h * 1.35); y <= o.y + 2; y += 1) for (let x = Math.floor(o.x - o.w * 0.72); x <= o.x + o.w * 0.72; x += 1) {
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) continue;
    const j = (smooth(x, y, 5, o.seed) - 0.5) * 5 + (smooth(x, y, 2.4, o.seed + 1) - 0.5) * 2.6;
    let z = -1, nx = 0, ny = 0, nz = 1;
    for (const [cx, cy, R] of l) { const dx = x - cx, dy = y - cy, q = (R + j) ** 2 - dx * dx - dy * dy; if (q > 0) { const h = Math.sqrt(q) + R * 0.2; if (h > z) (z = h), (nx = dx / R), (ny = dy / R), (nz = Math.sqrt(q) / R); } }
    if (z < 0) continue;
    const low = cl((o.y - y) / Math.max(6, o.h * 0.5)), k = cl(0.42 + (nx * lx + ny * ly + nz * lz) * 0.52 - (1 - low) * 0.42 + (bayer(x, y) - 0.5) * 0.16), q = Math.floor(k * 6) / 6;
    s.dot(x, y, q < 0.5 ? mix(o.dark, o.mid, q * 2) : mix(o.mid, o.lit, (q - 0.5) * 2));
  }
  // il fondo: piatto, con qualche filo che pende
  if (o.flat !== false) for (let x = Math.floor(o.x - o.w * 0.46); x < o.x + o.w * 0.46; x += 1) { const e = 1 - ((x - o.x) / (o.w * 0.48)) ** 2; if (e > 0) for (let j = 0; j < 3 + grain(x >> 2, 3, o.seed) * 3; j += 1) dab(s, x, o.y + j, o.dark, 0.75 - j * 0.17); }
}
/** Un tetto di celle in prospettiva: piccole per i cirrocumuli, grandi per altocumuli e stratocumuli. */
function cells(d: Dome, o: { size: number; stretch?: number; gap: number; lit: C; dark: C; k: number; seed: number; hole?: number }) {
  const { s, W, hy, u } = d, sz = o.size * u;
  for (let y = 0; y < hy - 3 * u; y += 1) {
    const row = (hy / (hy - y + 14 * u)) * 150 * u;
    const zoom = (hy - y + 14 * u) / hy; // 1 in alto, 0 all'orizzonte
    for (let x = 0; x < W; x += 1) {
      const U = (x - W / 2) / Math.max(0.12, zoom) / (o.stretch ?? 1), V = row * 1.4;
      const cx = Math.floor(U / sz), cy = Math.floor(V / sz);
      let b = 9, b2 = 9, dy0 = 0;
      for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const px = cx + i + 0.15 + grain(cx + i, cy + j, o.seed) * 0.7, py = cy + j + 0.15 + grain(cx + i, cy + j, o.seed + 1) * 0.7, q = Math.hypot(U / sz - px, V / sz - py); if (q < b) (b2 = b), (b = q), (dy0 = V / sz - py); else if (q < b2) b2 = q; }
      const puff = Math.min(0.66 - o.gap - b + (smooth(x, y, 3 * u + 1, o.seed) - 0.5) * 0.22, (b2 - b) * 1.5 - 0.06), mask = cl((smooth(U, V, sz * 5, o.seed + 5) - (o.hole ?? 0.3)) * 3.4), k = cl(puff * 5.5) * mask;
      if (k < 0.05) continue;
      dab(s, x, y, mix(o.dark, o.lit, Math.floor(cl(0.58 + dy0 * 0.95 + puff * 0.5 + (grain(cx, cy, 9) - 0.5) * 0.2) * 5) / 5), k * o.k * cl(0.35 + zoom * 1.5));
    }
  }
}
function drawClouds(d: Dome, c: CloudId, seed: number) {
  const { s, W, hy, u, sky, sx, sy, day } = d, on = sky.night > 0.5, warm = day && d.sy > hy - 50 * u;
  const lit = on ? "#6a78a8" : warm ? "#ffd9a8" : "#ffffff", mid = on ? "#3e4a72" : warm ? "#d89a90" : "#c4d2e6", dark = on ? "#1e2744" : warm ? "#7a5a80" : "#7f92b4", stormy = on ? "#141a30" : "#48546c", r = rnd(seed);
  const lx = cl((sx - W / 2) / W, -0.5, 0.5) * 1.6, ly = -0.75, base = (n: number) => hy - n * u;
  const veilAll = (col: C, k: (x: number, y: number) => number) => { for (let y = 0; y < hy; y += 1) for (let x = 0; x < W; x += 1) dab(s, x, y, col, k(x, y)); };
  const row = (n: number, w: number, h: number, y: number, more: Partial<Heap> = {}) => { for (let i = 0; i < n; i += 1) heap(s, { x: ((i + 0.2 + r() * 0.6) / n) * W, y: y + (r() - 0.5) * 7 * u, w: w * (0.7 + r() * 0.6), h: h * (0.7 + r() * 0.6), lit, mid, dark, lx, ly, seed: seed + i * 71 + Math.round(y), ...more }); };
  switch (c) {
    case "limpido": return;
    case "cirri": {
      // ciuffi pettinati dal vento: banchi obliqui di fili sottili, più densi in testa, sfilacciati in coda
      for (let n = 0; n < 9; n += 1) {
        const cx = r() * W, cy = (18 + r() * 112) * u, L = (62 + r() * 84) * u, h = (9 + r() * 13) * u, a = -0.32 + r() * 0.3;
        for (let y = -h * 2; y < h * 2; y += 1) for (let x = -L; x < L; x += 1) {
          const q = x / L, hook = q < -0.62 ? (q + 0.62) ** 2 * 60 * u : 0, v0 = y + hook + (smooth(x, n * 31, 26 * u, seed) - 0.5) * 8 * u, w = h * (0.35 + (q + 1) * 0.55), e = 1 - (v0 / w) ** 2;
          if (e <= 0) continue;
          const f = smooth(x * 0.5 + v0 * 0.9, v0 * 3.2 + n * 90, 7 * u, seed) * 0.62 + smooth(x, v0 * 5, 21 * u, seed + 3) * 0.5;
          dab(s, Math.round(cx + x), Math.round(cy + y + x * a), lit, cl((f - 0.42) * 2.3) * e * (1 - Math.max(0, q)) * Math.min(1, (q + 1) * 5) * 0.95);
        }
      }
      return;
    }
    case "pecorelle": return cells(d, { size: 11, gap: 0.12, lit, dark: mix(lit, sky.mid, 0.4), k: 0.85, seed, hole: 0.36 });
    case "altocumuli": return cells(d, { size: 34, stretch: 1.35, gap: 0.1, lit, dark: mid, k: 0.96, seed, hole: 0.26 });
    case "stratocumuli": { veilAll(mid, (x, y) => 0.3 + smooth(x, y * 3, 70 * u, seed) * 0.2); return cells(d, { size: 74, stretch: 2.5, gap: 0.05, lit: on ? mid : "#e4eaf4", dark, k: 1, seed, hole: 0.08 }); }
    case "velo": return veilAll(lit, (x, y) => 0.2 + smooth(x + y * 1.8, y * 5, 60 * u, seed) * 0.26 + smooth(x + y * 2, y * 7, 16 * u, seed) * 0.08);
    case "altostrati": { veilAll(on ? "#3a4464" : "#b4c0d0", (x, y) => 0.68 + smooth(x, y * 4, 46 * u, seed) * 0.24); if (day) for (let j = -26; j <= 26; j += 1) for (let i = -26; i <= 26; i += 1) { const q = Math.hypot(i, j) / 26; if (q < 1 && sy + j * u < hy) dab(s, Math.round(sx + i * u), Math.round(sy + j * u), "#fffbe8", (1 - q) ** 1.4 * 0.95); } return; }
    case "nembostrati": { veilAll(on ? "#232b44" : "#7b879a", (x, y) => 0.9 - (y / hy) * 0.12 + smooth(x, y * 3, 60 * u, seed) * 0.14); for (let n = 0; n < 15; n += 1) { const [x0, y0, w] = [r() * W, (80 + r() * 86) * u, (24 + r() * 60) * u]; for (let y = -8 * u; y < 8 * u; y += 1) for (let x = -w; x < w; x += 1) { const k = 1 - (x / w) ** 2 - (y / (8 * u)) ** 2 - smooth(x + n * 50, y * 2, 9 * u, seed) * 0.8; if (k > 0) dab(s, Math.round(x0 + x), Math.round(y0 + y), stormy, k * 0.95); } } return; }
    case "strati": { veilAll(on ? "#39435e" : "#bcc6d2", (_x, y) => 0.95 - (y / hy) * 0.1); veilAll(on ? "#2c3650" : "#9dabbd", (x, y) => cl(smooth(x, y * 6, 54 * u, seed) - 0.35) * 0.75); for (let y = base(34); y < hy; y += 1) for (let x = 0; x < W; x += 1) dab(s, x, Math.round(y), on ? "#4a5470" : "#d5dce4", cl(((y - base(34)) / (34 * u)) * 0.9 - smooth(x, y, 20 * u, 3) * 0.3)); return; }
    case "cumuli": { row(7, 46 * u, 15 * u, base(24), { n: 14, lit: mix(lit, sky.low, 0.3), mid: mix(mid, sky.low, 0.35), dark: mix(dark, sky.low, 0.35) }); row(4, 96 * u, 38 * u, base(62)); heap(s, { x: W * (0.24 + r() * 0.5), y: base(98), w: 170 * u, h: 62 * u, lit, mid, dark, lx, ly, seed, n: 44 }); return; }
    case "torri": { row(6, 50 * u, 20 * u, base(20), { n: 14 }); for (const [x, w, h] of [[0.2, 92, 118], [0.55, 128, 168], [0.86, 86, 104]] as const) heap(s, { x: W * x, y: base(34), w: w * u, h: h * u, lit, mid, dark, lx, ly, seed: seed + Math.round(x * 100), n: 66, top: 0.5 }); return; }
    case "incudine": {
      const X = W * (0.42 + r() * 0.16), top = 30 * u;
      row(7, 64 * u, 26 * u, base(22), { n: 16, dark: stormy, mid: dark });
      heap(s, { x: X, y: 112 * u, w: 104 * u, h: 92 * u, lit, mid, dark, lx, ly, seed: seed + 9, n: 60, top: -0.1, flat: false }), heap(s, { x: X, y: base(26), w: 186 * u, h: 150 * u, lit, mid, dark: stormy, lx, ly, seed, n: 80, top: 0.45 });
      // la testa piatta: si allarga sottovento e si sfilaccia
      for (let y = 0; y < 44 * u; y += 1) for (let x = 0; x < W; x += 1) { const q = (x - X) / (W * (x > X ? 0.52 : 0.34)), th = (1 - Math.abs(q) ** 1.5) * 38 * u, e = y - (top - 8 * u) - Math.abs(q) * 5 * u; if (Math.abs(q) < 1 && e > (smooth(x, 4, 12 * u, seed) - 0.5) * 6 * u && e < th * 0.75 + (smooth(x, y, 7 * u, seed + 2) - 0.5) * 13 * u) { const k = cl(1 - e / Math.max(3, th) + (bayer(x, y) - 0.5) * 0.2 + (smooth(x, y * 5, 22 * u, 8) - 0.5) * 0.35), c1 = Math.floor(k * 5) / 5; s.dot(x, y + 2, c1 < 0.5 ? mix(dark, mid, c1 * 2) : mix(mid, lit, c1 * 2 - 1)); } }
      for (let y = base(27); y < hy; y += 1) for (let x = 0; x < W; x += 1) { const q = Math.abs(x - X) / (84 * u); if (q < 1) dab(s, x, Math.round(y), stormy, (1 - q ** 3) * (0.6 + smooth(x, 1, 3 * u, 5) * 0.3)); }
      return;
    }
    case "lenticolari": for (const [x, y, w, h, n] of [[0.32, 74, 104, 12, 4], [0.7, 118, 82, 9, 3], [0.6, 44, 56, 7, 2], [0.12, 138, 48, 6, 2]] as const) for (let i = n - 1; i >= 0; i -= 1) { const cx = (x + (r() - 0.5) * 0.03) * W, cy = (y - i * h * 0.85) * u, rw = w * u * (1 - i * 0.17), rh = h * u; for (let j = -rh; j <= rh; j += 1) for (let q = -rw; q <= rw; q += 1) { const e = 1 - (Math.abs(q) / rw) ** 2.3 - (Math.abs(j) / (rh * (j > 0 ? 0.55 : 1))) ** 2; if (e <= 0) continue; const k = cl(0.55 - j / rh * 0.62 + (q / rw) * lx * 0.4 + (bayer(q + 900, j + 900) - 0.5) * 0.12 + Math.sin(j * 1.6) * 0.07), f = Math.floor(k * 6) / 6; if (e > 0.12 || bayer(Math.round(q) + 900, Math.round(j) + 900) < e * 8) s.dot(cx + q, cy + j, f < 0.5 ? mix(dark, mid, f * 2) : mix(mid, lit, f * 2 - 1)); } } return;
    case "mammelle": {
      veilAll(mix(dark, mid, 0.4), (_x, y) => cl(1.1 - y / (hy * 0.74)) * 0.95);
      // sacche appese: più grandi in alto, vicine a chi guarda
      for (let j = 0; j < 7; j += 1) { const q = 1 - j / 7, R = (10 + q * 24) * u, y0 = (hy * 0.72) * (1 - q ** 0.75); for (let i = -1; i < W / (R * 1.5) + 1; i += 1) { const cx = (i + 0.5 * (j % 2) + (grain(i, j, seed) - 0.5) * 0.5) * R * 1.55, R1 = R * (0.8 + grain(i, j, seed + 1) * 0.35); for (let y = -R1 * 0.8; y <= R1; y += 1) for (let x = -R1; x <= R1; x += 1) { const e = x * x + (y * 1.12) ** 2; if (e > R1 * R1) continue; const n = Math.sqrt(R1 * R1 - e) / R1, k = cl(0.24 + (y / R1) * 0.52 + (x / R1) * lx * 0.5 + n * 0.2 + (bayer(Math.round(x) + 99, Math.round(y) + 99) - 0.5) * 0.14), f = Math.floor(k * 6) / 6; s.dot(cx + x, y0 + y, f < 0.5 ? mix(on ? stormy : "#5c6884", mid, f * 2) : mix(mid, warm ? "#ffc890" : lit, f * 2 - 1)); } } }
      return;
    }
    case "scie": for (let n = 0; n < 5; n += 1) { const y0 = (12 + r() * 130) * u, a = (r() - 0.5) * 1.1, x0 = r() * W * 0.4, age = 0.25 + n * 0.19; for (let x = 0; x < W; x += 1) { const q = (x - x0) / (W * 0.95); if (q < 0 || q > 1) continue; const y = y0 + (x - x0) * a * 0.62, w = (0.8 + (1 - q) * 9 * age) * u; if (y > hy - 12 * u) continue; for (let j = -w; j <= w; j += 1) dab(s, x, Math.round(y + j + (smooth(x, n * 9, 13 * u, seed) - 0.5) * w * 1.4), lit, (1 - Math.abs(j) / (w + 0.5)) * (0.4 + q * 0.6) * (0.55 + smooth(x, n, 7 * u, seed) * 0.6)); } } return;
    case "rotore": {
      veilAll(on ? "#1c2338" : "#66738a", (x, y) => 0.7 + smooth(x, y * 3, 50 * u, seed) * 0.2);
      for (let y = 0; y < hy; y += 1) for (let x = 0; x < W; x += 1) {
        const q = (x - W * 0.46) / (W * 0.62), arc = (100 + q * q * 74) * u + (smooth(x, 2, 26 * u, seed) - 0.5) * 9 * u, e = (y - arc) / (30 * u); // l'arco scende ai lati
        if (e < -1 || e > 1) { if (e > 1) dab(s, x, y, on ? "#3a466a" : "#a8c0c4", cl((e - 1) * 0.8) * 0.85); continue; }
        const band = Math.sin(e * 11 + smooth(x, y, 30 * u, seed) * 5) * 0.16, k = cl(0.62 - e * 0.52 + band + (bayer(x, y) - 0.5) * 0.14), f = Math.floor(k * 7) / 7;
        s.dot(x, y, f < 0.5 ? mix(on ? "#0e1326" : "#2c3650", on ? "#2a3454" : "#66748e", f * 2) : mix(on ? "#2a3454" : "#66748e", on ? "#4c5a86" : "#c2ceda", f * 2 - 1));
      }
    }
  }
}

// ------------------------------------------------------------------ il fondo
function backdrop(v: DomeView, W: number, H: number): Dome {
  const s = new Pix(W, H), u = W / DOME_W, hy = Math.round(v.card ? H - 5 * u : v.roof ? 152 : H - 40 * u), sky = skyAt(v.hour, v.cloud === "limpido" || v.sun < NIGHT ? "sereno" : v.sky === "nebbia" ? "nebbia" : v.sky === "afa" ? "afa" : "sereno"), day = v.sun > -1.2;
  const zx = v.card ? W / 2 : W * ((v.spot % 3) / 3 + 1 / 6), zy = v.card ? hy * 0.5 : (hy / 2) * (Math.floor(v.spot / 3) + 0.5), bound = v.sight && SUNNY.includes(v.sight), moony = v.sight && MOONY.includes(v.sight);
  const sx = bound ? zx : W * cl(0.12 + ((v.hour - 5) / 15) * 0.76, 0.08, 0.92), sy = bound ? (v.sight === "colonna" || v.sight === "raggioverde" ? hy - 3 * u : zy) : hy - v.sun * 2.5 * u, mu = ((v.hour + 24 - 18) % 24) / 12, mx = moony ? zx : W * cl(0.86 - mu * 0.7 + (v.moon - 0.5) * 0.3, 0.1, 0.9), my = moony ? zy : hy * (0.62 - Math.sin(cl(mu) * Math.PI) * 0.42);
  s.self = 255;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const k = cl((y / hy) ** 0.85 + (bayer(x, y) - 0.5) * 0.17); s.dot(x, y, k < 0.5 ? mix(sky.top, sky.mid, k * 2) : mix(sky.mid, sky.low, k * 2 - 1)); }
  const dim = v.cloud === "nembostrati" || v.cloud === "strati" || v.cloud === "altostrati" || v.cloud === "rotore";
  if (sky.night > 0.45 && !dim && v.sun < -3) {
    // la Via Lattea e le stelle, più fitte dove passa
    const a = ((v.seed % 60) - 30) / 100;
    for (let y = 0; y < hy; y += 1) for (let x = 0; x < W; x += 1) { const q = (y - hy * 0.42 - (x - W / 2) * a) / (34 * u), k = Math.exp(-q * q) * (0.35 + smooth(x, y, 24 * u, 6) * 0.7) - smooth(x, y * 1.4, 11 * u, 9) * 0.34; if (k > 0.08) dab(s, x, y, "#7a80b8", k * 0.36 * sky.night); const st = grain(x, y, v.seed); if (st > 0.9972 - Math.max(0, k) * 0.004) s.dot(x, y, st > 0.9994 ? "#ffffff" : st > 0.9985 ? "#cfd8ff" : grain(y, x, 1) > 0.8 ? "#ffd8b0" : "#7480b4"); }
    for (let i = 0; i < 9; i += 1) { const x = Math.round(grain(i, 4, v.seed) * W), y = Math.round(grain(i, 5, v.seed) * hy * 0.8); s.dot(x, y, "#ffffff"); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) s.veil(x + dx, y + dy, 1, 1, "#cfd8ff", 0.55); }
  }
  if (day && sy < H && !(v.sight && BEHIND.includes(v.sight))) {
    const warm = v.sun < 14, R = (warm ? 9 : 7) * u, glow = (warm ? 96 : 62) * u;
    for (let y = Math.max(0, Math.floor(sy - glow)); y < Math.min(hy, sy + glow); y += 1) for (let x = Math.max(0, Math.floor(sx - glow * 1.4)); x < Math.min(W, sx + glow * 1.4); x += 1) { const q = Math.hypot((x - sx) / (warm ? 1.4 : 1), y - sy) / glow; if (q < 1) dab(s, x, y, warm ? "#ffb468" : "#fff6d0", (1 - q) ** 2 * 0.75); }
    if (!dim) s.disc(sx, sy, R, R, warm ? "#ffe2a0" : "#fffbe6"), s.disc(sx, sy, R - 2 * u, R - 2 * u, "#ffffff");
  } else if (!day && !dim && v.sight !== "zodiacale") {
    const R = 11 * u, ph = v.moon, lit = (x: number, y: number) => { const w = Math.sqrt(Math.max(0, R * R - y * y)), k = Math.cos(ph * TAU); return ph < 0.5 ? x > w * k : x < -w * k; };
    for (let y = -R * 3; y <= R * 3; y += 1) for (let x = -R * 3; x <= R * 3; x += 1) { const q = Math.hypot(x, y); if (q > R && q < R * 3 && my + y < hy) dab(s, Math.round(mx + x), Math.round(my + y), "#aab8e8", (1 - (q - R) / (R * 2)) ** 2 * 0.4 * (1 - Math.abs(ph - 0.5) * 1.6)); }
    for (let y = -Math.floor(R); y <= R; y += 1) for (let x = -Math.floor(R); x <= R; x += 1) if (x * x + y * y <= R * R) { const mare = smooth(x + 40, y + 40, 5 * u, 7) > 0.56; s.dot(mx + x, my + y, lit(x, y) ? (mare ? "#b4b8c8" : "#eef0f4") : v.sight === "cenerina" ? (mare ? "#3e4a6c" : "#5a688e") : mix(sky.top, "#2a3252", 0.5)); }
  }
  return { s, W, H, hy, u, sky, sx, sy, day, mx, my, zx, zy };
}
/** La città in fondo e il parapetto da cui si guarda. */
function skyline(d: Dome, v: DomeView) {
  const { s, W, H, hy, sky, u } = d, on = sky.night > 0.3, town = townOf(v.city), q = rnd(hash(v.city)), low = v.sky === "nebbia" || v.cloud === "strati";
  s.self = 250;
  const line = (y: number, h0: number, h1: number, c: C, sd: number, skip: number, lx: number) => { const r = rnd(hash(v.city) + sd); for (let x = -4; x < W; ) { const w = Math.floor((10 + r() * 17) * u), h = Math.floor((h0 + r() * h1) * u), k = r(); if (Math.abs(x + w / 2 - lx) > skip * u) { s.p(x, y - h, w, h + 14, c), s.p(x, y - h, 1, h, tone(c, 0.12)), s.p(x + w - 1, y - h, 1, h, tone(c, -0.2)); if (k > 0.7) s.p(x + w / 2, y - h - 5 * u, 1, 5 * u, c); else if (k > 0.5) s.p(x + 2, y - h - 2, w - 5, 2, c); for (let j = y - h + 3; j < y + 3; j += 4) for (let i = x + 2; i < x + w - 2; i += 3) if (grain(i, j, sd) < (on ? 0.4 : 0.22)) s.p(i, j, 1, 2, on ? (grain(j, i, 2) > 0.3 ? "#ffd080" : "#9ad0ff") : tone(c, 0.18)); } x += w + 1; } };
  const lx = Math.round(W * (0.22 + (hash(`${v.city}tetto`) % 100) / 180));
  line(hy + 6, 5, 13, mix(sky.far, sky.low, 0.4), 3, 34, lx), town.far(s, lx, hy + 8, on ? mix(sky.far, "#c09070", 0.3) : tone(sky.far, -0.1), on), line(hy + 14, 4, 16, mix(sky.far, sky.near, 0.42), 11, 40, lx), line(hy + 24, 3, 12, mix(sky.near, "#10131f", on ? 0.35 : 0.12), 19, 0, -99);
  if (low) for (let y = hy - 20 * u; y < hy + 26; y += 1) for (let x = 0; x < W; x += 1) dab(s, x, Math.round(y), on ? "#434e6a" : "#cdd5de", 0.72 + (smooth(x, y * 2, 22, 4) - 0.5) * 0.4);
  if (v.roof) return v.roof(d);
  // il parapetto, una pianta, il treppiede
  const wall = on ? "#2a2e44" : "#8d8a90";
  s.p(0, H - 13, W, 13, wall), s.p(0, H - 13, W, 2, tone(wall, on ? 0.12 : 0.3)), s.p(0, H - 11, W, 1, tone(wall, -0.4));
  for (let x = 0; x < W; x += 1) for (let y = H - 10; y < H; y += 1) if (grain(x, y, 4) > 0.86) s.dot(x, y, tone(wall, grain(x, y, 5) > 0.5 ? 0.08 : -0.12));
  for (let x = 28; x < W; x += 62) s.p(x, H - 10, 1, 10, tone(wall, -0.3));
  const ink = on ? "#0c0f1c" : "#2c3040", px = Math.round(W * 0.9);
  s.p(px - 7, H - 24, 15, 12, on ? "#5a3428" : "#a85a3c"), s.p(px - 8, H - 25, 17, 3, on ? "#74463a" : "#c87850"); for (let i = 0; i < 34; i += 1) { const a = -Math.PI * (0.1 + q() * 0.8), l = 7 + q() * 13; s.line(px + (i % 7) - 3, H - 25, px + Math.cos(a) * l, H - 25 + Math.sin(a) * l, i % 3 ? (on ? "#23402e" : "#4a8a48") : on ? "#335a3c" : "#7ab85a"); }
  const tx = Math.round(W * 0.07); s.line(tx, H - 34, tx - 9, H, ink, 2), s.line(tx, H - 34, tx + 9, H, ink, 2), s.line(tx, H - 34, tx + 1, H, ink, 2), s.p(tx - 6, H - 43, 14, 9, ink), s.p(tx + 8, H - 41, 5, 5, ink), s.p(tx + 12, H - 40, 1, 3, "#5a8ac8"), s.p(tx - 4, H - 45, 5, 2, ink), s.p(tx - 5, H - 42, 11, 1, tone(ink, 0.25));
}

// ------------------------------------------------------------------ i fenomeni
const RAINBOW = ["#ff4a4a", "#ff9a3a", "#ffe04a", "#5ad85a", "#3ab8e8", "#4a68e8", "#9a4ad8"];
/** Un arco di colori: cx, cy il centro; r il raggio interno. */
const bow = (s: Pix, cx: number, cy: number, r: number, w: number, k: number, hy: number, col: (q: number) => C) => { for (let y = 0; y < hy; y += 1) for (let x = 0; x < s.w; x += 1) { const q = (Math.hypot(x - cx, y - cy) - r) / w; if (q >= 0 && q < 1) dab(s, x, y, col(q), k * (0.4 + Math.sin(q * Math.PI) * 0.6)); } };
const ringAt = (s: Pix, cx: number, cy: number, r: number, w: number, hy: number, c: (q: number, a: number) => [C, number]) => { for (let y = Math.max(0, Math.floor(cy - r - w)); y < Math.min(hy, cy + r + w); y += 1) for (let x = Math.max(0, Math.floor(cx - r - w)); x < Math.min(s.w, cx + r + w); x += 1) { const q = (Math.hypot(x - cx, y - cy) - r) / w; if (q > -1 && q < 1) { const [col, k] = c(q, Math.atan2(y - cy, x - cx)); dab(s, x, y, col, k * (1 - Math.abs(q))); } } };
const glow = (s: Pix, cx: number, cy: number, r: number, c: C, k: number) => { for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(s.h, cy + r); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(s.w, cx + r); x += 1) { const q = Math.hypot(x - cx, y - cy) / r; if (q < 1) dab(s, x, y, c, (1 - q) ** 2 * k); } };
export function bolt(s: Pix, x: number, y: number, y1: number, seed: number, c: C, w = 2, deep = 0) { const r = rnd(seed); let q = x; for (let j = y; j < y1; j += 1) { q += (r() - 0.5) * 4.6; s.p(q, j, w, 1, c); if (deep < 2 && r() < 0.05) { let b = q; const dir = r() < 0.5 ? -1 : 1, L = 10 + r() * 26; for (let i = 0; i < L && j + i < y1; i += 1) (b += dir * r() * 2.8), s.p(b, j + i, 1, 1, c); } } }
/** La parte del fenomeno che non si muove. */
function sightStill(d: Dome, id: SightId, seed: number) {
  const { s, W, H, hy, u, sx, sy, mx, my, zx, zy } = d;
  switch (id) {
    case "arcobaleno": case "doppio": { const cx = W * 0.52, cy = hy + 46 * u, r = 168 * u; for (let y = 0; y < hy; y += 1) for (let x = 0; x < W; x += 1) if (Math.hypot(x - cx, y - cy) < r) dab(s, x, y, "#ffffff", 0.1); bow(s, cx, cy, r, 15 * u, 0.62, hy, (q) => RAINBOW[6 - Math.floor(q * 7)]!); if (id === "doppio") bow(s, cx, cy, r + 40 * u, 17 * u, 0.36, hy, (q) => RAINBOW[Math.floor(q * 7)]!); return; }
    case "lunare": return bow(s, W * 0.48, hy + 50 * u, 172 * u, 15 * u, 0.5, hy, () => "#d8e0f4");
    case "arconebbia": return bow(s, W * 0.5, hy + 40 * u, 150 * u, 26 * u, 0.85, hy, () => "#ffffff");
    case "alone": { const r = 56 * u; for (let y = -r; y < r; y += 1) for (let x = -r; x < r; x += 1) if (Math.hypot(x, y) < r - 3 && sy + y < hy && sy + y >= 0) dab(s, Math.round(sx + x), Math.round(sy + y), "#8496b4", 0.14); return ringAt(s, sx, sy, r, 5 * u, hy, (q) => [q < -0.2 ? "#ffb088" : q < 0.3 ? "#fff8dc" : "#c0dcff", 0.85]); }
    case "pareli": { const r = 58 * u; ringAt(s, sx, sy, r, 3 * u, hy, () => ["#fff4dc", 0.4]); for (let x = -r * 1.7; x < r * 1.7; x += 1) dab(s, Math.round(sx + x), Math.round(sy), "#fff8e8", 0.42 * (1 - Math.abs(x) / (r * 1.7))); for (const k of [-1, 1]) glow(s, sx + k * r, sy, 15 * u, "#fff0c8", 1), s.p(sx + k * r - 2, sy - 2, 4, 5, "#ffffff"), s.veil(sx + k * (r - 5 * u) - 1, sy - 4 * u, 3, 9 * u, "#ff8a5a", 0.6); return; }
    case "colonna": for (let y = 0; y < 150 * u; y += 1) { const k = 1 - y / (150 * u); for (let x = -6 * u; x <= 6 * u; x += 1) dab(s, Math.round(sx + x), Math.round(hy - y), y < 60 * u ? "#ffd090" : "#ffa070", k * (1 - Math.abs(x) / (6.5 * u)) * 0.95); } return;
    case "crepuscolari": for (let n = 0; n < 9; n += 1) { const a = 0.35 + n * 0.3 + grain(n, seed) * 0.12, w = 0.035 + grain(n, 2, seed) * 0.05; for (let y = Math.max(0, Math.round(sy)); y < hy; y += 1) for (let x = 0; x < W; x += 1) { const q = Math.abs(Math.atan2(y - sy, x - sx) - a) / w; if (q < 1) { const l = Math.hypot(x - sx, y - sy) / (230 * u); dab(s, x, y, "#fff0c0", (1 - q) * cl(1 - l * 0.7) * 0.5); } } } return;
    case "tramonto": for (let n = 0; n < 24; n += 1) { const y0 = hy * (0.08 + n * 0.036), k = n / 24; for (let x = 0; x < W; x += 1) { const h = (smooth(x, n * 13, 44 * u, seed) - 0.42) * 15 * u; for (let j = 0; j < h; j += 1) dab(s, x, Math.round(y0 + j - h / 2), j > h * 0.55 ? mix("#ff7a3a", "#ffd060", k) : mix("#7a3468", "#e0506a", k), 0.88); } } return;
    case "albarosa": for (let y = 0; y < hy; y += 1) for (let x = 0; x < W; x += 1) { const q = (hy - y) / u; if (q < 34) dab(s, x, y, "#54648e", 0.75 - q / 120); else if (q < 96) dab(s, x, y, "#f0a0b4", Math.sin(((q - 34) / 62) * Math.PI) * 0.75); } return;
    case "zodiacale": for (let y = 0; y < hy * 0.95; y += 1) { const k = y / (hy * 0.95), w = (8 + (1 - k) ** 1.3 * 74) * u, cx = zx + (k * 60 - 30) * u; for (let x = -w; x < w; x += 1) dab(s, Math.round(cx + x), Math.round(hy - y), "#b8bcd8", (1 - k) ** 0.8 * (1 - (Math.abs(x) / w) ** 2) * 0.55); } return;
    case "corona": for (const [r, c] of [[22, "#ffe0b0"], [30, "#ff9a80"], [37, "#7ad0a0"], [44, "#7a90f0"]] as const) ringAt(s, mx, my, r * u, 6 * u, hy, () => [c, 0.62]); return;
    case "cenerina": return glow(s, mx, my, 34 * u, "#9aaadc", 0.3);
    case "iride": { heap(s, { x: sx + 44 * u, y: sy + 14 * u, w: 92 * u, h: 34 * u, lit: "#ffffff", mid: "#d4dcec", dark: "#a4b0cc", lx: -0.8, ly: -0.4, seed, n: 26 }); const col = ["#ffa0c0", "#ffd890", "#a0f0c0", "#90c8ff", "#d0a0ff"]; for (let y = -30 * u; y < 24 * u; y += 1) for (let x = 2 * u; x < 92 * u; x += 1) { const k = smooth(x, y + 90, 13 * u, seed) * 5 + x / (17 * u), e = 1 - ((x - 46 * u) / (46 * u)) ** 2 - ((y + 4 * u) / (22 * u)) ** 2; if (e > 0) dab(s, Math.round(sx + x), Math.round(sy + y), col[Math.floor(k) % 5]!, cl(e * 1.4) * 0.72); } return; }
    case "tromba": { for (let y = 0; y < 62 * u; y += 1) { const k = y / (62 * u), w = (22 * (1 - k) ** 1.7 + 2.5) * u, cx = zx + Math.sin(k * 3.4) * 11 * u; for (let x = -w; x <= w; x += 1) s.dot(cx + x, zy - 30 * u + y, tone("#5a667e", -x / w * 0.35 - 0.1 + (bayer(Math.round(x) + 99, y) - 0.5) * 0.12)); } for (let x = -58 * u; x < 58 * u; x += 1) for (let y = 0; y < 13 * u; y += 1) dab(s, Math.round(zx + x), Math.round(zy - 42 * u + y), "#465068", (1 - (x / (58 * u)) ** 2) * 1.1 * (1 - y / (16 * u))); return; }
    case "virga": { heap(s, { x: zx, y: zy - 14 * u, w: 104 * u, h: 26 * u, lit: "#e8edf6", mid: "#a8b4c8", dark: "#6c7a94", lx: 0.3, ly: -0.8, seed, n: 24 }); for (let i = 0; i < 74; i += 1) { const x0 = zx + (i / 74 - 0.5) * 88 * u, L = (18 + grain(i, 1, seed) * 34) * u; for (let j = 0; j < L; j += 1) dab(s, Math.round(x0 - j * 0.3 - (j * j) / (170 * u)), Math.round(zy - 12 * u + j), "#74829e", 0.6 * (1 - j / L)); } return; }
    case "spettro": { const cx = zx, cy = Math.min(zy, hy - 58 * u); for (const [r, c] of [[29, "#7a9aff"], [34, "#8af0a0"], [39, "#ffe080"], [44, "#ff8a80"]] as const) ringAt(s, cx, cy, r * u, 5 * u, hy, () => [c, 0.75]); for (let y = -11 * u; y < 78 * u; y += 1) { const k = y / (78 * u), w = (y < 8 * u ? 9 * Math.sqrt(Math.max(0, 1 - (y / (11 * u)) ** 2)) : 13 + k * 26) * u; for (let x = -w; x <= w; x += 1) dab(s, Math.round(cx + x), Math.round(cy + y), "#4a566e", 0.7 * (1 - k * 0.55)); } return; }
    case "galaverna": { for (const x0 of [0.05, 0.36, 0.66]) { s.line(W * x0, H, W * (x0 + 0.02), 8, "#4a5468", 2); for (let n = 0; n < 34; n += 1) { const y = 14 + n * (H / 36), l = (10 + (n / 34) * 52) * u * (0.6 + grain(n, 3, seed) * 0.6), k = n % 2 ? 1 : -1, bx = W * (x0 + 0.02 * (1 - y / H)); for (let i = 0; i < l; i += 1) { const y1 = y - i * 0.5 + (i * i) / (l * 5); s.dot(bx + k * i, y1, "#6a7488"), s.p(bx + k * i, y1 - 1 - (i % 3), 1, 2 + (i % 3), i % 4 ? "#ffffff" : "#d0e0f4"); if (i % 5 === 2) s.line(bx + k * i, y1 - 2, bx + k * (i + 3), y1 - 7, "#eef6ff"); } } } return; }
    case "morgana": { const y = Math.min(zy + 20 * u, hy - 30 * u), sh = (k: number, y0: number) => { const p = (x: number, j: number, w: number, h: number, c: C) => s.p(zx + x * u, k > 0 ? y0 + j * u : y0 - (j + h) * u, w * u, Math.max(1, h * u), c); p(-34, -5, 68, 7, "#3c4a66"), p(-30, 2, 60, 3, "#8a3a3a"), p(-26, -12, 16, 7, "#dfe4ec"), p(-22, -18, 8, 6, "#dfe4ec"), p(-20, -24, 3, 6, "#c85a3a"), p(6, -10, 7, 5, "#c89a4a"), p(15, -10, 7, 5, "#5a8aa8"), p(24, -10, 5, 5, "#a85a4a"); }; sh(-1, y - 8 * u), sh(1, y + 26 * u); for (let j = -30 * u; j < 34 * u; j += 3) s.veil(zx - 50 * u, y + j, 100 * u, 1, d.sky.low, 0.55); return; }
    case "fiocco": { const cx = zx, cy = Math.min(zy, H - 66 * u), R = 31 * u; for (let y = -46 * u; y < 60 * u; y += 1) for (let x = -62 * u; x < 62 * u; x += 1) { const e = 1 - (x / (62 * u)) ** 4 - (y / (54 * u)) ** 4; if (e > 0) s.dot(cx + x, cy + y, tone("#2a3a5c", (grain(Math.round(x), Math.round(y), 3) - 0.5) * 0.2 + ((Math.round(x) + Math.round(y)) % 4 ? 0 : 0.1))); } for (let a = 0; a < 6; a += 1) { const [c, n] = [Math.cos(a * 1.0472 + 0.2), Math.sin(a * 1.0472 + 0.2)]; for (let i = 0; i < R; i += 0.7) s.dot(cx + c * i, cy + n * i, "#ffffff"); for (const [q, l] of [[0.38, 0.3], [0.62, 0.34], [0.82, 0.16]] as const) for (const k of [-1, 1]) { const b = a * 1.0472 + 0.2 + k * 0.95; for (let i = 0; i < R * l; i += 0.7) s.dot(cx + c * R * q + Math.cos(b) * i, cy + n * R * q + Math.sin(b) * i, i > R * l - 2 ? "#ffffff" : "#b8dcff"); } } s.ring(cx, cy, 5 * u, 5 * u, "#d8ecff"); return; }
    case "grandine": { const cx = zx, cy = Math.min(zy, H - 46 * u); s.veil(cx - 24 * u, cy + 20 * u, 50 * u, 5 * u, "#0c1220", 0.4); for (const [r, c] of [[24, "#8ea6c4"], [22, "#dcecfa"], [17, "#a8c0dc"], [14, "#f0f8ff"], [9, "#9ab6d6"], [6, "#ffffff"]] as const) for (let y = -r * u; y <= r * u; y += 1) for (let x = -r * u; x <= r * u; x += 1) if (Math.hypot(x, y * 1.08) + (smooth(x + 90, y + 90, 7 * u, r) - 0.5) * 6 * u < r * u) s.dot(cx + x, cy + y, tone(c, (-x - y) / (r * u) * 0.09)); s.p(cx - 13 * u, cy - 15 * u, 5 * u, 2, "#ffffff"); for (let i = 0; i < 13; i += 1) { const x = cx + (grain(i, 1) - 0.5) * 118 * u, r = (2 + grain(i, 2) * 3) * u; s.disc(x, cy + 22 * u, r, r, "#c4d8ee"), s.disc(x - 1, cy + 21 * u, r * 0.5, r * 0.5, "#ffffff"); } return; }
  }
}
/** E quella che si muove, disegnata a ogni immagine sopra al cielo fermo. */
function sightLive(d: Dome, id: SightId, t: number, seed: number) {
  const { s, W, H, hy, u, sx, zx, zy } = d, low = Math.min(zy, hy - 26 * u);
  switch (id) {
    case "aurora": for (let n = 0; n < 3; n += 1) for (let x = 0; x < W; x += 1) { const y0 = (56 + n * 27 + Math.sin(x / (60 * u) + t / 2600 + n * 2) * 17 + Math.sin(x / (23 * u) - t / 1700 + n) * 6) * u, k = 0.32 + 0.68 * smooth(x + t / 34, n * 40, 9 * u, seed), L = (34 + 42 * smooth(x - t / 60, n, 21 * u, 3)) * u; for (let j = 0; j < L; j += 1) { const q = j / L; dab(s, x, Math.round(y0 - j), q < 0.12 ? "#c8ffd8" : q < 0.6 ? "#3af09a" : q < 0.8 ? "#4aa0c8" : "#a84ad0", k * (1 - q) ** 1.1 * 0.62 * Math.min(1, j / 3 + 0.3)); } } return;
    case "nottilucenti": for (let y = 0; y < 62 * u; y += 1) for (let x = 0; x < W; x += 1) { const k = Math.sin((x + y * 2.4) / (13 * u) + smooth(x, y * 3, 40 * u, seed) * 9 + t / 5200) * 0.5 + 0.5, q = Math.sin((y / (62 * u)) * Math.PI); if (k > 0.45) dab(s, x, Math.round(hy - 84 * u + y), "#a8e8ff", (k - 0.45) * 1.35 * q); } return;
    case "stellecadenti": { const k = (t / 1000) % 4.2; if (k < 0.7) { const q = k / 0.7, x = zx - 46 * u + q * 92 * u, y = zy - 24 * u + q * 44 * u; for (let i = 0; i < 38 * u; i += 1) dab(s, Math.round(x - i), Math.round(y - i * 0.48), "#e8f4ff", (1 - i / (38 * u)) * 0.95); s.p(x, y, 2, 2, "#ffffff"); } else if (k < 2) glow(s, zx, zy, 9 * u, "#a8c0ff", 0.16 * (2 - k)); return; }
    case "bolide": { const k = (t / 1000) % 5, q = Math.min(1, k / 1.7), x = zx - 66 * u + q * 120 * u, y = zy - 40 * u + q * 62 * u; if (k < 2.6) { for (let i = 0; i < 80 * u * q; i += 1) for (let j = -2; j <= 2; j += 1) dab(s, Math.round(x - i), Math.round(y - i * 0.52 + j), i < 16 * u ? "#ffe0a0" : "#6af0c0", (1 - i / (82 * u)) * (1 - Math.abs(j) / 3) * (k > 1.7 ? 1 - (k - 1.7) / 0.9 : 1)); if (k < 1.7) glow(s, x, y, 24 * u, "#ffffff", 0.95), s.disc(x, y, 3 * u, 3 * u, "#ffffff"); else for (let i = 0; i < 7; i += 1) { const a = i * 0.9, r = (k - 1.7) * 34 * u; s.p(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 2, 2, "#ffc060"); } } else glow(s, zx, zy, 20 * u, "#6af0c0", 0.12); return; }
    case "raggioverde": { const k = Math.sin(t / 700) * 0.5 + 0.5; for (let i = -16 * u; i <= 16 * u; i += 1) { const w = 1 - Math.abs(i) / (16 * u); dab(s, Math.round(sx + i), hy - 7, "#4aff7a", w * (0.5 + k * 0.5)), dab(s, Math.round(sx + i), hy - 8, "#c0ffd0", w * k); } glow(s, sx, hy - 8, 24 * u, "#4aff7a", 0.3 + k * 0.3); return; }
    case "fulmine": { const k = t % 3400, n = Math.floor(t / 3400); if (k < 170 || (k > 230 && k < 300)) glow(s, zx, zy, 74 * u, "#d8dcff", 0.45), bolt(s, zx, Math.max(4, zy - 52 * u), Math.min(hy, zy + 66 * u), seed + n, "#ffffff", 2); else if (k < 900) bolt(s, zx, Math.max(4, zy - 52 * u), Math.min(hy, zy + 66 * u), seed + n, "#7a78b8", 1); return; }
    case "globulare": { const x = zx + Math.sin(t / 1900) * 34 * u, y = low + Math.sin(t / 830) * 9 * u; glow(s, x, y, 32 * u, "#ffb860", 0.7), s.disc(x, y, 7 * u, 7 * u, "#ffe8b0"), s.disc(x, y, 4 * u, 4 * u, "#ffffff"); for (let i = 0; i < 7; i += 1) { const a = t / 260 + i * 0.9; s.dot(x + Math.cos(a) * 11 * u, y + Math.sin(a * 1.3) * 11 * u, "#fff0c0"); } return; }
    case "santelmo": { const y = hy - 34 * u; s.line(zx, y, zx, H - 12, "#20263a", 2), s.line(zx - 11 * u, y + 14 * u, zx + 11 * u, y + 14 * u, "#20263a"), s.line(zx - 7 * u, y + 22 * u, zx + 7 * u, y + 22 * u, "#20263a"); for (const [dx, dy] of [[0, 0], [-11, 14], [11, 14]] as const) { glow(s, zx + dx * u, y + dy * u - 4, 17 * u, "#8a5aff", 0.62); for (let i = 0; i < 9; i += 1) { const a = -Math.PI * (0.15 + (i / 8) * 0.7), l = (5 + Math.abs(Math.sin(t / 60 + i * 2 + dx)) * 8) * u; s.line(zx + dx * u, y + dy * u, zx + dx * u + Math.cos(a) * l, y + dy * u + Math.sin(a) * l, i % 2 ? "#d8c0ff" : "#8a7aff"); } } return; }
    case "spettri": { const k = t % 3200; glow(s, zx, hy, 64 * u, "#a8b0ff", k < 500 ? 0.45 : 0.14); if (k < 640) for (let i = 0; i < 11; i += 1) { const x = zx + (i - 5) * 9 * u, L = (34 + grain(i, 2, seed) * 30) * u, y0 = zy - 20 * u + grain(i, 3, seed) * 12 * u; for (let j = 0; j < L; j += 1) dab(s, Math.round(x + (grain(i, j >> 2, 5) - 0.5) * 4), Math.round(y0 + j), j < L * 0.3 ? "#ff7a6a" : "#e03a5a", (1 - j / L) * 0.9 * (1 - k / 700)); glow(s, x, y0, 8 * u, "#ff6a5a", 0.6 * (1 - k / 700)); } return; }
    case "polverediamante": for (let i = 0; i < 150; i += 1) { const x = (grain(i, 1, seed) * W + t / (60 + (i % 5) * 20)) % W, y = (grain(i, 2, seed) * hy + t / 90) % hy, k = Math.sin(t / 170 + i * 7); if (k > 0.45) s.dot(x, y, k > 0.9 ? "#ffffff" : i % 3 ? "#c8e8ff" : "#ffe8a0"), k > 0.94 && (s.dot(x - 1, y, "#e8f6ff"), s.dot(x + 1, y, "#e8f6ff"), s.dot(x, y - 1, "#e8f6ff"), s.dot(x, y + 1, "#e8f6ff")); } return;
    case "tuononeve": if (t % 4100 < 260) { glow(s, zx, zy, 150 * u, "#ffffff", 0.9); bolt(s, zx, 4, zy + 40 * u, seed, "#f4ecff", 1, 2); } else glow(s, zx, zy, 46 * u, "#c8b8f0", 0.16 + Math.sin(t / 500) * 0.05); return;
    case "miraggio": { const y = hy - 5 * u; for (let j = 0; j < 17 * u; j += 1) { const w = (62 - j * 1.2) * u + Math.sin(j * 1.3 + t / 240) * 7 * u; for (let x = -w; x < w; x += 1) dab(s, Math.round(zx + x), Math.round(y - 12 * u + j), (j + Math.floor(t / 200)) % 4 ? "#8ac8f0" : "#e8faff", 0.72 * (1 - (Math.abs(x) / w) ** 3)); } for (const x of [-34, -8, 27]) s.line(zx + x * u, y - 14 * u, zx + x * u + Math.sin(t / 200 + x) * 2, y - 2 * u, "#3a5a6a", 2), s.disc(zx + x * u, y - 16 * u, 6 * u, 4 * u, "#4a7a5a"); return; }
    case "diavolo": { const cx = zx + Math.sin(t / 1500) * 13 * u; for (let y = 0; y < 60 * u; y += 1) { const k = y / (60 * u), w = (3 + k * 15) * u, o = Math.sin(k * 5 + t / 330) * 5 * u; for (let x = -w; x <= w; x += 1) dab(s, Math.round(cx + o + x), Math.round(hy + 2 - y), "#c8a070", (1 - k * 0.75) * (0.42 + 0.42 * Math.sin(x / (2.4 * u) + y * 0.36 - t / 70))); } for (let i = 0; i < 5; i += 1) { const a = t / 300 + i * 1.7, h = (12 + i * 9) * u; s.p(cx + Math.cos(a) * (6 + i * 3) * u, hy - h, 3, 2, i === 3 ? "#3a2a30" : "#f0ece0"); } glow(s, cx, hy + 2, 24 * u, "#c8a878", 0.5); return; }
    case "arcobaleno": case "doppio": case "lunare": case "morgana": default: return;
  }
}

// ------------------------------------------------------------------ insieme
/** Nelle figurine quello che è piccolo si guarda da vicino. */
const near = (d: Dome, v: DomeView): Dome => (v.card && !sightOf(v.sight!).wide ? { ...d, u: d.u * 1.75 } : d);
let last: { key: string; d: Dome } | null = null;
export function bake(v: DomeView, W: number, H: number): Dome {
  const d = backdrop(v, W, H);
  d.s.self = 255;
  drawClouds(d, v.cloud, v.seed);
  if (v.sight) d.s.self = 255, sightStill(near(d, v), v.sight, v.seed);
  if (!v.card) skyline(d, v);
  else { d.s.self = 255; const n = d.sky.night > 0.3; for (let x = 0; x < W; x += 1) { const h = 4 + Math.floor(smooth(x, v.seed, 13, 2) * 5); d.s.p(x, H - h, 1, h, mix(d.sky.near, n ? "#0a0e1a" : "#24344a", 0.5)); } }
  d.s.develop(0);
  return d;
}
export function falls(d: Dome, v: Pick<DomeView, "sky" | "wind">, t: number) {
  const { s, W, H, u } = d;
  if (v.sky === "pioggia" || v.sky === "temporale") for (let i = 0; i < W * 0.62; i += 1) { const z = hash(`d${i}`), y = ((z % 700) + t / (2.2 + (z % 3) * 0.6)) % (H + 24) - 12, x = ((z >>> 9) % (W + 90)) - y * (0.08 + v.wind / 160), L = z % 5 === 0 ? 9 : 5; for (let k = 0; k < L * u; k += 1) dab(s, Math.round(x - k * (0.08 + v.wind / 160)), Math.round(y + k), "#c4d8f4", z % 5 === 0 ? 0.55 : 0.28); }
  if (v.sky === "neve") for (let i = 0; i < W * 0.6; i += 1) { const z = hash(`n${i}`), big = z % 6 === 0, y = ((z % 500) + t / (big ? 24 : 40 + (z % 30))) % (H + 6), x = ((((z >>> 8) % W) + Math.sin(t / 900 + i) * 6 + (t * v.wind) / 1400) % W + W) % W; s.g(x, y, big ? 2 : 1, big ? 2 : 1, big ? "#ffffff" : "#d4e0f0"); }
}
/** Il cielo sopra la città, grande. */
export function drawDome(g: G, v: DomeView, t: number) {
  const key = JSON.stringify([v.city, Math.floor(v.hour * 4), v.sky, v.cloud, v.sight, v.spot, v.seed]);
  const d = last?.key === key ? last.d : (last = { key, d: bake(v, DOME_W, DOME_H) }).d, { s, sky, W, hy } = d;
  s.begin(), (s.self = 255);
  if (v.sight) sightLive(d, v.sight, t, v.seed);
  // qualche uccello, un aereo di passaggio
  if (sky.night < 0.6 && v.sky !== "temporale" && v.sky !== "nebbia") for (let i = 0; i < 9; i += 1) { const a = t / 3000 + i * 0.13, x = W * 0.55 + Math.cos(a) * 150 + Math.sin(i * 7) * 9, y = hy - 62 + Math.sin(a * 2) * 15 + Math.cos(i * 5) * 6, f = Math.sin(t / 110 + i) > 0 ? 1 : -1; s.dot(x, y, "#3c4660"), s.dot(x - 1, y - f, "#3c4660"), s.dot(x + 1, y - f, "#3c4660"); }
  { const k = (t / 1000) % 53; if (k < 30 && v.cloud !== "strati" && v.cloud !== "nembostrati") { const x = (k / 30) * (W + 30) - 15; if (sky.night > 0.4) s.dot(x, 26, "#ffffff"), Math.sin(t / 170) > 0.2 && s.dot(x - 3, 26, "#ff5060"); else s.p(x, 26, 6, 1, "#eef4fc"), s.p(x + 2, 25, 1, 3, "#c4d0e0"); } }
  falls(d, v, t);
  if (v.sky === "temporale" && v.sight !== "fulmine" && t % 7300 < 200) bolt(s, (Math.floor(t / 7300) * 173) % W, 6, hy, Math.floor(t / 7300) + v.seed, "#ffffff", 2);
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ le figurine dell'album
export const CARD_W = 96;
export const CARD_H = 60;
const DAYC: DomeView = { city: "Roma", hour: 13, sun: 40, moon: 0.5, sky: "sereno", cloud: "limpido", sight: null, spot: 1, seed: 41, wind: 8, card: true };
/** Ogni nuvola nella sua luce migliore. */
export const cloudCard = (c: CloudId): DomeView => ({ ...DAYC, cloud: c, seed: 11 + hash(c) % 900, ...(c === "mammelle" ? { hour: 17.6, sun: 10 } : c === "rotore" ? { hour: 16 } : c === "lenticolari" ? { hour: 17.2, sun: 13 } : c === "limpido" ? { sun: 52 } : {}) });
const SIGHT_AT: Partial<Record<SightId, Partial<DomeView>>> = {
  arcobaleno: { hour: 16, sun: 18, sky: "pioggia" }, doppio: { hour: 16, sun: 16, sky: "pioggia" }, alone: { sun: 34, cloud: "velo" }, pareli: { hour: 9, sun: 16, cloud: "velo" }, colonna: { hour: 18.6, sun: 0 }, raggioverde: { hour: 18.7, sun: 0 }, crepuscolari: { hour: 16.4, sun: 30, cloud: "altocumuli" }, tramonto: { hour: 18.6, sun: 0 }, albarosa: { hour: 18.9, sun: -1.5 },
  cenerina: { hour: 20, sun: -10, moon: 0.1 }, corona: { hour: 23, sun: -30, moon: 0.5, cloud: "velo" }, zodiacale: { hour: 4, sun: -18, moon: 0 }, nottilucenti: { hour: 21.4, sun: -9, moon: 0.05 }, fulmine: { hour: 20.5, sun: -12, sky: "temporale", cloud: "nembostrati" }, globulare: { hour: 21, sun: -20, sky: "temporale", cloud: "nembostrati", spot: 4 }, santelmo: { hour: 21, sun: -20, sky: "temporale", cloud: "nembostrati" }, tromba: { sky: "temporale", cloud: "rotore" }, virga: { hour: 16 }, iride: { sun: 36, spot: 0 },
  arconebbia: { hour: 8.6, sun: 14, sky: "nebbia" }, spettro: { hour: 8.6, sun: 14, sky: "nebbia" }, polverediamante: { hour: 9, sun: 9 }, galaverna: { hour: 9, sun: 9, sky: "nebbia" }, fiocco: { sky: "neve", cloud: "nembostrati" }, tuononeve: { sky: "neve", cloud: "nembostrati" }, grandine: { sky: "temporale", cloud: "nembostrati" }, miraggio: { sky: "afa", sun: 60, spot: 4 }, morgana: { spot: 4 }, diavolo: { sky: "afa", sun: 50, spot: 4 },
};
const NIGHTLY: SightId[] = ["lunare", "aurora", "stellecadenti", "bolide", "spettri"];
export const sightCard = (k: SightId): DomeView => ({ ...DAYC, sight: k, seed: 7 + (hash(k) % 900), ...(NIGHTLY.includes(k) ? { hour: 23, sun: -30, moon: k === "lunare" ? 0.5 : 0.04 } : {}), ...SIGHT_AT[k] });
/** Una figurina: la stessa pittura, in piccolo, fermata nel momento buono. */
export function drawCard(g: G, v: DomeView) {
  const d = bake(v, CARD_W * 2, CARD_H * 2), q = new Pix(CARD_W, CARD_H), at: Partial<Record<SightId, number>> = { stellecadenti: 450, bolide: 1100, fulmine: 60, spettri: 90, tuononeve: 60, raggioverde: 1100 };
  d.s.begin(), (d.s.self = 255);
  if (v.sight) sightLive(near(d, v), v.sight, at[v.sight] ?? 1300, v.seed);
  falls(d, v, 900);
  // si rimpicciolisce a quattro a quattro, e il colore torna in tavolozza
  q.self = 255;
  for (let y = 0; y < CARD_H; y += 1) for (let x = 0; x < CARD_W; x += 1) { const o = d.s.out, i = y * 2 * CARD_W * 2 + x * 2; q.dot(x, y, mix(mix(o[i]!, o[i + 1]!, 0.5), mix(o[i + CARD_W * 2]!, o[i + CARD_W * 2 + 1]!, 0.5), 0.5)); }
  q.develop(0), q.begin(), q.flush(g);
}
