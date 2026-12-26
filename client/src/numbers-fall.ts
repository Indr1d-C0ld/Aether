// La cascata: ogni riga è un istante, ogni colonna una frequenza. E la copia, con il segnale che scivola e la mano che gli va dietro.
import type { Signal } from "../../shared/numbers.ts";
import { STEPS, driftOf, fadeOf } from "../../shared/numbers.ts";
import { bayer, grain, mix, Pix, smooth, tone, type C } from "./pix.ts";
import { cl, type G } from "./orbit-art.ts";
import { wordW, write } from "./towns-art.ts";

export const WF_W = 480;
export const WF_H = 190;
const TOP = 26, BARS = 44, FALL = TOP + BARS;
export const HEAT: C[] = ["#070a1c", "#0c1434", "#142458", "#1c4080", "#2268a0", "#28a0a8", "#58d090", "#c8e860", "#ffd040", "#ffffff"];
const RAMP = HEAT.map((c) => mix(c, c, 0));
/** Una riga della cascata: le stazioni di numeri, e le immagini a scansione lenta. */
type Ray = Pick<Signal, "khz" | "q" | "w" | "even" | "net" | "done"> & { kind: Signal["kind"] | "immagine" };
export type FallView = { lo: number; hi: number; at: number; signals: Ray[]; band: [number, number]; noise: number };
export const xOfK = (v: Pick<FallView, "lo" | "hi">, k: number) => ((k - v.lo) / (v.hi - v.lo)) * WF_W;
/** Quanto brilla una stazione in un certo istante: chi legge numeri ha un passo regolare, gli altri no. */
function beat(s: Ray, n: number): number {
  const z = s.khz * 7;
  if (s.kind === "immagine") return n % 6 === 0 ? 0.25 : 0.72 + smooth(n * 3, z, 4, 7) * 0.5;
  if (s.kind === "ronzio") return s.even ? (n % 7 < 5 ? 1 : 0.12) : 0.8;
  if (s.kind === "musica") return 0.45 + smooth(n * 1.7, z, 5, 3) * 0.7; if (s.kind === "disturbo") return grain(n, z, 6) > 0.35 ? 1 : 0.4;
  if (s.kind === "dati") return s.even ? (n % 24 < 5 ? 0.35 : n % 24 < 7 ? 0 : 0.95) : grain(n >> 3, z, 2) > 0.3 ? 0.9 : 0;
  if (s.kind === "tasti") return s.even ? ((n % 12) % 3 < 2 && n % 12 < 10 ? 1 : 0) : grain(n >> 1, z, 4) > 0.45 ? 1 : 0;
  return s.even ? (n % 12 < 8 && n % 2 === 0 ? 1 : n % 12 < 8 ? 0.55 : 0.04) : smooth(n * 2.1, z, 4, 8) > 0.42 ? 0.5 + grain(n, z, 1) * 0.5 : 0.08;
}
let pix: Pix | null = null;
export function drawFall(g: G, v: FallView, t: number) {
  const s = (pix ??= new Pix(WF_W, WF_H)), n0 = Math.floor(t / 110), W = WF_W; s.self = 255, s.live = false;
  s.p(0, 0, W, WF_H, "#05060b");
  // il fruscio, poi le stazioni sopra; si scrive in un campo di numeri e si colora alla fine
  const rows = WF_H - FALL, f = new Float32Array(W * rows);
  for (let y = 0; y < rows; y += 1) { const n = n0 - y; for (let x = 0; x < W; x += 1) { const k = v.lo + (x / W) * (v.hi - v.lo), into = k >= v.band[0] && k <= v.band[1] ? 0.05 : 0; f[y * W + x] = 0.1 + into + v.noise * 0.2 + (grain(x, n & 1023, 5) - 0.5) * 0.24; } }
  const px = (v.hi - v.lo) / W;
  for (const q of v.signals) { const X = xOfK(v, q.khz), w = Math.max(2.1, q.w / px / 1.4); if (X < -20 || X > W + 20) continue; for (let y = 0; y < rows; y += 1) { const b = beat(q, n0 - y) * (0.35 + q.q * 0.75) * (0.72 + 0.28 * Math.sin((n0 - y) / 15 + q.khz)); for (let x = Math.max(0, Math.floor(X - w * 2)); x < Math.min(W, X + w * 2 + 1); x += 1) { const d = Math.abs(x - X) / w, side = q.kind === "musica" ? 0.6 + 0.4 * grain(x, (n0 - y) & 511, 9) : q.kind === "dati" && d > 0.3 && d < 0.7 ? 0.4 : 1; f[y * W + x]! += b * Math.exp(-d * d * 1.6) * side; } } }
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < W; x += 1) { const k = cl(f[y * W + x]! * 0.96 + (bayer(x, y) - 0.5) * 0.08) * (RAMP.length - 1); s.a[(FALL + y) * W + x] = RAMP[Math.round(k)]!, (s.e[(FALL + y) * W + x] = 255); }
  // lo spettro di adesso
  s.p(0, TOP, W, BARS, "#080c20"); for (let i = 1; i < 4; i += 1) for (let x = 0; x < W; x += 4) s.dot(x, TOP + i * 11, "#1c2848"); for (let x = 0; x < W; x += 1) { let m = 0; for (let y = 0; y < 14; y += 1) m = Math.max(m, f[y * W + x]! * (1 - y / 26)); const h = Math.round(cl(m) * (BARS - 4)); s.p(x, FALL - h, 1, h, "#14406a"), s.p(x, FALL - h, 1, 1, "#7ae0e8"); }
  // la scala
  s.p(0, 0, W, TOP, "#141a2c"), s.p(0, TOP - 1, W, 1, "#3a4a70"); const st = v.hi - v.lo > 9000 ? 1000 : v.hi - v.lo > 4000 ? 500 : v.hi - v.lo > 1500 ? 200 : 50;
  for (let k = Math.ceil(v.lo / st) * st; k <= v.hi; k += st) { const x = Math.round(xOfK(v, k)), w = String(k); s.p(x, TOP - 7, 1, 6, "#8a9ac0"); if (x - wordW(w) / 2 > 1 && x + wordW(w) / 2 < W - 1) write(s, Math.round(x - wordW(w) / 2), 5, w, "#c8d4ec"); }
  { const a = cl(xOfK(v, v.band[0]), 0, W), b = cl(xOfK(v, v.band[1]), 0, W); s.p(a, TOP - 3, b - a, 2, "#4ac88a"); }
  for (const q of v.signals) if (q.done || q.net) { const x = Math.round(xOfK(v, q.khz)); if (x < 3 || x > W - 4) continue; q.net ? (s.p(x - 2, TOP + 2, 5, 5, "#ffd23d"), s.p(x - 1, TOP + 3, 3, 3, q.done ? "#7a5a10" : "#fff4c0")) : s.p(x - 1, TOP + 3, 3, 1, "#6a7898"); }
  // l'ago
  const X = Math.round(xOfK(v, v.at)); if (X >= 0 && X < W) { for (let y = TOP; y < WF_H; y += 1) if (y % 3) s.dot(X, y, "#ff5a4a"); for (let i = 0; i < 5; i += 1) s.p(X - 4 + i, TOP - 1 + i, 9 - i * 2, 1, "#ff5a4a"); }
  s.develop(0), s.begin(), (s.self = 0), s.flush(g);
}

export const HA_W = 480;
export const HA_H = 156;
export type HandView = { seed: string; q: number; hand: number[]; /** a che gruppo siamo, con i decimali */ i: number; now: number; wide: number };
/** Il segnale scende dall'alto e scivola: la mano sta sulla riga in basso. */
export function drawHand(g: G, v: HandView, t: number) {
  const s = new Pix(HA_W, HA_H), W = HA_W, H = HA_H, MID = 118, d = driftOf(v.seed), f = fadeOf(v.seed), xOf = (q: number) => 240 + q * 132; s.self = 255;
  const drift = (n: number) => { const a = cl(Math.floor(n), 0, STEPS - 1), b = Math.min(STEPS - 1, a + 1), k = cl(n - a), e = k * k * (3 - 2 * k); return d[a]! * (1 - e) + d[b]! * e; }, fade = (n: number) => { const a = cl(Math.floor(n), 0, STEPS - 1), b = Math.min(STEPS - 1, a + 1), k = cl(n - a); return f[a]! * (1 - k) + f[b]! * k; };
  for (let y = 0; y < H; y += 1) { const n = v.i + (MID - y) / 30, on = n >= 0 && n <= STEPS - 0.02, c = xOf(drift(n)), a = 0.4 + v.q * 0.6, k = on ? a * (0.42 + fade(n) * 0.58) : 0, beatOn = ((n * 6) % 6 + 6) % 6 < 5 && (n * 12) % 2 < 1.35; for (let x = 0; x < W; x += 1) { const e = Math.abs(x - c) / 13, z = 0.08 + (grain(x, (y - Math.floor(t / 70)) & 1023, 3) - 0.5) * 0.24 + (1 - v.q) * 0.1 + (e < 2.6 ? Math.exp(-e * e * 1.4) * k * (beatOn ? 1 : 0.3) : 0); s.a[y * W + x] = RAMP[Math.round(cl(z + (bayer(x, y) - 0.5) * 0.08) * (RAMP.length - 1))]!, (s.e[y * W + x] = 255); } }
  // la strada che la mano ha già fatto, e dove si trova adesso
  for (let y = MID + 1; y < H; y += 1) { const n = v.i - (y - MID) / 30, k = Math.floor(n); if (n >= 0 && k < v.hand.length) { const x = xOf(v.hand[k]!); s.p(x - 1, y, 2, 1, Math.abs(v.hand[k]! - d[k]!) < 0.3 ? "#5affa0" : "#ff8a5a"); } }
  const X = xOf(v.now), w = Math.round((0.42 + v.wide) * 66), good = Math.abs(v.now - drift(v.i)) < 0.3; s.p(0, MID, W, 1, "#2a3a60"); s.p(X - w, MID - 5, 1, 11, "#ffd23d"), s.p(X + w, MID - 5, 1, 11, "#ffd23d"), s.p(X - w, MID, w * 2, 1, good ? "#5affa0" : "#ff8a5a"), s.disc(X, MID, 5, 5, "#1c2030"), s.disc(X, MID, 4, 4, good ? "#5affa0" : "#ff8a5a"), s.p(X - 1, MID - 3, 1, 3, "#ffffff");
  for (let i = 0; i < 2; i += 1) s.p(108 + i * 263, 0, 1, H, "#22305a");
  s.develop(0), s.begin(), (s.self = 0), s.flush(g);
}
export { tone };
