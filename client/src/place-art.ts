// Le trenta stanze dei mestieri in pixel art, disegnate e animate dal codice: una parete, un pavimento, i mobili del posto,
// la finestra con il cielo dell'ora vera, e chi c'è dentro adesso. Di notte, dove non lavora nessuno, restano solo le spie.
import type { DeptId, PlaceView } from "../../shared/places.ts";
import { figure, skyOf } from "./street-art.ts";

export const PLACE_H = 88;
const F = 63; // dove comincia il pavimento
type G = CanvasRenderingContext2D;
type S = { p: (x: number, y: number, w: number, h: number, c: string) => void; W: number; m: number; t: number; lit: boolean; hour: number; r: () => number; glow: (x: number, y: number, w: number, h: number, c: string) => void };
const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const blink = (t: number, i: number, ms = 600) => Math.sin(t / ms + i * 2.4) > 0;
const LEDS = ["#39ff88", "#2ef2ff", "#ffb000", "#ff3355", "#ff2bd6"];

// ------------------------------------------------------------------ i mobili
function wall(s: S, a: string, b: string, c: string, style: "panels" | "tiles" | "paper" | "brick" | "steel" = "panels") {
  const { p, W } = s;
  p(0, 0, W, F, a);
  if (style === "panels") for (let x = (s.m % 26) - 26; x < W; x += 26) p(x, 0, 1, F, c), p(x + 1, 0, 1, F, b);
  if (style === "tiles") for (let y = 4; y < F; y += 6) for (let x = (y % 12 ? 0 : 5) - 5; x < W; x += 10) p(x, y, 9, 5, (x * 7 + y * 3) % 11 < 2 ? c : b);
  if (style === "paper") for (let x = 0; x < W; x += 8) p(x, 0, 3, F, b), (x / 8) % 2 ? p(x + 5, 12 + ((x * 5) % 9), 1, 1, c) : p(x + 5, 30 + ((x * 3) % 11), 1, 1, c);
  if (style === "brick") for (let y = 2; y < F; y += 4) for (let x = (y % 8 ? 0 : 4) - 4; x < W; x += 8) p(x, y, 7, 3, (x * 13 + y * 7) % 9 < 3 ? c : b);
  if (style === "steel") for (let x = (s.m % 32) - 32; x < W; x += 32) p(x, 6, 30, F - 12, b), p(x, 6, 30, 1, c), p(x + 2, 9, 1, 1, c), p(x + 27, 9, 1, 1, c), p(x + 2, F - 10, 1, 1, c), p(x + 27, F - 10, 1, 1, c);
  p(0, 0, W, 2, "#05060b");
  p(0, F - 4, W, 3, b);
  p(0, F - 5, W, 1, c);
  p(0, F - 1, W, 1, "#05060b");
}
function floor(s: S, a: string, b: string, style: "check" | "wood" | "steel" | "carpet" = "wood") {
  const { p, W } = s;
  p(0, F, W, PLACE_H - F, a);
  for (let y = F, k = 0, h = 2; y < PLACE_H; y += h, k += 1, h += 1) {
    if (style === "wood") p(0, y, W, 1, b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((i) => p(((i * 47 + k * 19) % (W + 20)) - 5, y, 1, h, b));
    if (style === "check") for (let x = s.m % (h * 5) - h * 5, i = 0; x < W; x += h * 5, i += 1) (i + k) % 2 && p(x, y, h * 5, h, b);
    if (style === "steel") p(0, y, W, 1, b), h > 3 && Array.from({ length: Math.ceil(W / 14) }, (_, i) => p(i * 14 + (k % 2) * 7, y + 2, 3, 1, b));
    if (style === "carpet") Array.from({ length: Math.ceil(W / 9) }, (_, i) => p(i * 9 + (k % 2) * 4, y + 1, 2, 1, b));
  }
  p(0, F, W, 1, "rgba(0,0,0,.45)");
}
/** Finestra col cielo dell'ora vera, e un pezzo di città. */
function pane(s: S, x: number, y: number, w: number, h: number, frame = "#2f4472") {
  const { p } = s;
  const sky = skyOf(s.hour, "sereno");
  p(x - 2, y - 2, w + 4, h + 4, "#0a0d18");
  p(x - 1, y - 1, w + 2, h + 2, frame);
  for (let i = 0; i < 4; i += 1) p(x, y + Math.floor((i * h) / 4), w, Math.ceil(h / 4), sky.bands[i]!);
  const q = rnd(x * 31 + w);
  for (let k = 0; k < w; ) {
    const bw = Math.min(w - k, 4 + Math.floor(q() * 5));
    const bh = 4 + Math.floor(q() * (h * 0.55));
    p(x + k, y + h - bh, bw, bh, sky.mid);
    if (sky.night > 0.3) for (let yy = y + h - bh + 2; yy < y + h - 1; yy += 3) for (let xx = x + k + 1; xx < x + k + bw - 1; xx += 2) q() < 0.45 && p(xx, yy, 1, 1, "#ffd88a");
    k += bw;
  }
  p(x + (w >> 1), y, 1, h, frame);
  p(x, y + (h >> 1), w, 1, frame);
  p(x + 2, y + 1, 1, h - 3, "rgba(255,255,255,.14)");
  p(x - 2, y + h + 2, w + 4, 1, "#7487b3");
}
function desk(s: S, x: number, y: number, w: number, top = "#7a4a35", body = "#4a2c24") {
  const { p } = s;
  p(x, y + 14, w, 2, "rgba(0,0,0,.4)");
  p(x, y, w, 2, top);
  p(x, y, w, 1, "#c88b62");
  p(x, y + 2, w, 1, "#1a1018");
  p(x + 1, y + 3, 9, 12, body);
  p(x + w - 10, y + 3, 9, 12, body);
  for (const q of [x + 2, x + w - 9]) p(q, y + 5, 7, 3, "#5e3a2c"), p(q, y + 10, 7, 3, "#5e3a2c"), p(q + 3, y + 6, 1, 1, "#ffd23d"), p(q + 3, y + 11, 1, 1, "#ffd23d");
}
function crt(s: S, x: number, y: number, c: string, seed = 0, big = false) {
  const { p, t } = s;
  const w = big ? 20 : 13;
  const h = big ? 15 : 10;
  p(x, y, w, h, "#8a94ac");
  p(x, y, w, 1, "#c4cadc");
  p(x + w - 1, y + 1, 1, h - 1, "#5a6480");
  p(x + 1, y + 1, w - 3, h - 3, "#05060b");
  p(x + 2, y + 2, w - 5, h - 5, `${c}2e`);
  for (let i = 0; i < Math.floor((h - 5) / 2); i += 1) p(x + 3, y + 3 + i * 2, 2 + ((seed * 7 + i * 5 + Math.floor(t / 700)) % (w - 8)), 1, c);
  p(x + 3, y + h, w - 6, 2, "#5a6480");
  p(x + w - 3, y + h - 2, 1, 1, blink(t, seed) ? "#39ff88" : "#1a4a30");
  s.glow(x - 3, y - 2, w + 6, h + 5, c);
}
function shelf(s: S, x: number, y: number, w: number, h: number, colors: string[], wood = "#3a2a2c") {
  const { p } = s;
  const q = rnd(x * 17 + 5);
  p(x, y, w, h, wood);
  p(x, y, w, 1, "#6a4a40");
  p(x + w - 1, y, 1, h, "#1a1018");
  for (let yy = y + 2; yy + 8 <= y + h; yy += 10) {
    p(x + 1, yy, w - 2, 8, "#120e16");
    for (let xx = x + 2; xx < x + w - 3; ) {
      const bw = 1 + Math.floor(q() * 3);
      const bh = 5 + Math.floor(q() * 3);
      if (q() < 0.88) p(xx, yy + 8 - bh, bw, bh, colors[Math.floor(q() * colors.length)]!), bw > 1 && p(xx, yy + 8 - bh, 1, bh, "rgba(255,255,255,.16)");
      xx += bw + (q() < 0.1 ? 2 : 0);
    }
    p(x + 1, yy + 8, w - 2, 1, "#6a4a40");
  }
}
function lamp(s: S, x: number, y: number, c = "#ffd88a", len = 8) {
  const { p } = s;
  p(x, 2, 1, len + y, "#2a3048");
  p(x - 4, y + len, 9, 2, "#3a3f55");
  p(x - 3, y + len + 2, 7, 1, s.lit ? "#fff0c8" : "#2a3048");
  if (s.lit) for (let i = 0; i < 26; i += 2) p(x - 4 - (i >> 1), y + len + 3 + i, 9 + i, 2, `${c}${(20 - (i >> 1)).toString(16).padStart(2, "0")}`);
}
function plant(s: S, x: number) {
  const { p } = s;
  p(x + 2, F + 2, 7, 7, "#7a3a28"), p(x + 1, F + 1, 9, 2, "#a0503a"), p(x + 3, F + 4, 1, 4, "#a0503a");
  for (const [a, b, h] of [[5, -13, 15], [2, -9, 10], [8, -10, 11], [0, -5, 6], [10, -6, 7]] as const) p(x + a, F + 1 + b, 1, h - 1, "#2c7a44"), p(x + a - 1, F + 1 + b, 3, 3, "#39a05a"), p(x + a, F + b, 1, 2, "#7ae08a");
}
function rack(s: S, x: number, y: number, seed: number, h = 44) {
  const { p, t } = s;
  p(x, y, 18, h, "#0a0d18"), p(x, y, 1, h, "#3a4668"), p(x, y, 18, 1, "#3a4668"), p(x + 17, y, 1, h, "#05060b");
  for (let i = 0; i < Math.floor((h - 4) / 5); i += 1) {
    p(x + 2, y + 2 + i * 5, 14, 4, i % 3 ? "#151c30" : "#1d2742");
    p(x + 2, y + 2 + i * 5, 14, 1, "#26335a");
    for (let k = 0; k < 4; k += 1) p(x + 3 + k * 2, y + 4 + i * 5, 1, 1, blink(t, seed + i * 3 + k, 180 + ((seed + i) % 5) * 90) ? LEDS[(seed + i + k) % 3]! : "#12301f");
    p(x + 12, y + 4 + i * 5, 3, 1, "#3a4668");
  }
}
function counter(s: S, x: number, w: number, a: string, b: string, hi: string) {
  const { p } = s;
  p(x - 1, F + 16, w + 2, 2, "rgba(0,0,0,.45)");
  p(x, F - 6, w, 22, a);
  p(x - 2, F - 8, w + 4, 3, hi), p(x - 2, F - 5, w + 4, 1, "#0a0d18");
  for (let i = 4; i < w - 8; i += 14) p(x + i, F - 2, 11, 14, b), p(x + i, F - 2, 11, 1, hi), p(x + i + 10, F - 2, 1, 14, "rgba(0,0,0,.35)");
}
function sign(s: S, x: number, y: number, w: number, c: string, bars = 3) {
  const { p, t } = s;
  const on = Math.sin(t / 900 + x) > -0.95;
  p(x, y, w, 9, "#05060b"), p(x, y, w, 1, on ? c : "#2a3048"), p(x, y + 8, w, 1, on ? c : "#2a3048"), p(x, y, 1, 9, on ? c : "#2a3048"), p(x + w - 1, y, 1, 9, on ? c : "#2a3048");
  const q = rnd(x + w);
  for (let i = 3, k = 0; i < w - 4 && k < bars * 9; k += 1) { const g = 1 + Math.floor(q() * 3); q() < 0.8 && p(x + i, y + 3, g, 3, on ? c : "#2a3048"); i += g + 1; }
  if (on) s.glow(x - 3, y - 3, w + 6, 15, c);
}
const clock = (s: S, x: number, y: number) => {
  const { p } = s;
  p(x + 1, y, 7, 9, "#c4cadc"), p(x, y + 1, 9, 7, "#c4cadc"), p(x + 1, y + 1, 7, 7, "#eef4ff");
  const a = (s.hour / 12) * Math.PI * 2 - Math.PI / 2;
  const b = ((s.hour % 1) * Math.PI * 2) - Math.PI / 2;
  p(x + 4, y + 4, 1, 1, "#05060b"), p(x + 4 + Math.round(Math.cos(a) * 2), y + 4 + Math.round(Math.sin(a) * 2), 1, 1, "#05060b"), p(x + 4 + Math.round(Math.cos(b) * 3), y + 4 + Math.round(Math.sin(b) * 3), 1, 1, "#ff3355");
};
const DIGIT = ["75557", "26227", "71747", "71717", "55711", "74717", "74757", "71244", "75757", "75717"];
/** Numeri luminosi 3×5 (o 5×7 larghi, sul tabellone). */
function digits(s: S, x: number, y: number, n: number, step: number, c: string) {
  const big = step > 5;
  String(n).split("").forEach((d, i) => [...DIGIT[Number(d)]!].forEach((row, r) => { for (let b = 0; b < 3; b += 1) if ((Number(row) >> (2 - b)) & 1) s.p(x + i * step + b * (big ? 2 : 1), y + r + (big && r > 2 ? 1 : 0), big ? 2 : 1, 1, c); }));
}
/** Ripete un mobile ai due lati, fuori dal centro, fin dove arriva la parete. */
const sides = (s: S, from: number, step: number, f: (x: number, i: number) => void) => {
  for (let i = 0; i * step + from < s.m + step; i += 1) f(s.m + from + i * step, i * 2), f(s.m - from - (i + 1) * step + 4, i * 2 + 1);
};

// ------------------------------------------------------------------ le stanze
const ROOMS: Record<DeptId, (s: S) => void> = {
  casino: (s) => {
    const { p, m, t } = s;
    wall(s, "#3a0f22", "#4a1530", "#6e2438", "paper"), floor(s, "#5a1428", "#7a2038", "carpet");
    sides(s, 62, 22, (x, i) => { p(x, F - 25, 16, 34, "#24163a"), p(x, F - 25, 16, 2, "#ffb000"), p(x + 2, F - 20, 12, 9, "#05060b"); for (let k = 0; k < 3; k += 1) p(x + 3 + k * 4, F - 18, 3, 5, "#eef4ff"), p(x + 4 + k * 4, F - 17 + (Math.floor(t / 120 + k * 3 + i) % 3), 1, 2, LEDS[(k + i + Math.floor(t / 400)) % 5]!); p(x + 2, F - 8, 12, 3, "#8a1777"), p(x + 16, F - 18, 1, 9, "#aab4dc"), p(x + 15, F - 20, 3, 3, "#ff3355"), p(x + 4, F - 2, 8, 2, "#ffd23d"); s.glow(x - 2, F - 26, 20, 20, "#ff2bd6"); });
    lamp(s, m - 26, 4, "#ffd88a", 6), lamp(s, m + 26, 4, "#ffd88a", 6);
    // la ruota e il tappeto verde
    p(m - 46, F + 3, 92, 3, "#7a4a35"), p(m - 44, F - 3, 88, 7, "#127a44"), p(m - 44, F - 3, 88, 1, "#39a05a"), p(m - 40, F + 6, 5, 12, "#4a2c24"), p(m + 35, F + 6, 5, 12, "#4a2c24");
    for (let i = 0; i < 10; i += 1) p(m - 8 + i * 5, F - 1, 4, 3, i % 2 ? "#0a0d18" : "#ff3355");
    p(m - 38, F - 9, 24, 8, "#5e3a26"), p(m - 36, F - 10, 20, 2, "#c88a3c");
    for (let i = 0; i < 9; i += 1) { const a = t / 500 + (i / 9) * 6.283; p(m - 26 + Math.round(Math.cos(a) * 9), F - 7 + Math.round(Math.sin(a) * 2), 2, 1, i % 2 ? "#ff3355" : "#0a0d18"); }
    p(m - 26 + Math.round(Math.cos(-t / 210) * 9), F - 8 + Math.round(Math.sin(-t / 210) * 2), 1, 1, "#ffffff");
    for (const [x, h, c] of [[m + 22, 5, "#ffb000"], [m + 26, 3, "#ff2bd6"], [m + 30, 7, "#2ef2ff"]] as const) p(x, F - 3 - h, 3, h, c), p(x, F - 3 - h, 3, 1, "#fff");
  },
  hotel: (s) => {
    const { p, m, t } = s;
    wall(s, "#2c2438", "#382e48", "#5a4a68", "paper"), floor(s, "#5e2a30", "#8c3c3c", "carpet");
    sides(s, 64, 44, (x) => { p(x, F - 38, 20, 38, "#4a2c24"), p(x + 2, F - 36, 16, 36, "#6e4430"), p(x + 4, F - 33, 12, 13, "#5a3626"), p(x + 4, F - 17, 12, 13, "#5a3626"), p(x + 15, F - 17, 2, 2, "#ffd23d"), p(x + 7, F - 42, 6, 3, "#ffd23d"); });
    // casellario delle chiavi
    p(m - 34, 12, 68, 30, "#4a2c24"), p(m - 34, 12, 68, 1, "#8a5a40");
    for (let y = 0; y < 4; y += 1) for (let x = 0; x < 11; x += 1) p(m - 32 + x * 6, 14 + y * 7, 5, 6, "#1a1018"), (x * 5 + y * 3) % 4 ? p(m - 30 + x * 6, 15 + y * 7, 1, 3, "#ffd23d") : (x + y) % 3 === 0 && p(m - 31 + x * 6, 17 + y * 7, 3, 2, "#d6e4ff");
    counter(s, m - 48, 96, "#5e3626", "#6e4430", "#c88b62");
    p(m - 34, F - 12, 6, 4, "#ffd23d"), p(m - 32, F - 14, 2, 2, "#ffe98a"), p(m + 8, F - 11, 14, 3, "#eef4ff"), p(m + 14, F - 11, 1, 3, "#7487b3");
    crt(s, m + 28, F - 20, "#39ff88", 3), lamp(s, m, 0, "#ffd88a", 4);
    if (blink(t, 1, 900)) p(m - 12, F - 12, 3, 4, "#ff3355");
  },
  bancone: (s) => {
    const { p, m, t } = s;
    wall(s, "#1c1428", "#2a1c38", "#3e2a4e", "brick"), floor(s, "#3a2a2c", "#241a1e", "wood");
    // bottiglie retroilluminate
    p(m - 60, 10, 120, 34, "#120e1c");
    for (const y of [22, 34]) { p(m - 58, y + 8, 116, 1, "#7a4a35"); s.glow(m - 58, y - 4, 116, 12, y === 22 ? "#ff2bd6" : "#2ef2ff"); for (let i = 0; i < 28; i += 1) { const h = 4 + ((i * 7 + y) % 4); const c = ["#39a05a", "#c88a3c", "#8a1777", "#3d8bff", "#c05032", "#d6e4ff"][(i * 5 + y) % 6]!; p(m - 56 + i * 4, y + 8 - h, 2, h, c), p(m - 56 + i * 4, y + 6 - h, 1, 2, c); } }
    sign(s, m - 22, 9, 44, "#ff2bd6");
    counter(s, m - 76, 152, "#4a2c24", "#5e3626", "#c88b62");
    for (const x of [-60, -36, -12, 12, 36, 60]) p(m + x - 3, F + 6, 7, 2, "#ff3355"), p(m + x, F + 8, 1, 10, "#7487b3"), p(m + x - 2, F + 17, 5, 1, "#7487b3");
    for (const [x, c] of [[-50, "#ffb000"], [-20, "#39ff88"], [44, "#ff8a3d"]] as const) p(m + x, F - 13, 4, 5, c), p(m + x, F - 14, 4, 1, "#fff"), p(m + x + 4, F - 12, 1, 3, "#aab4dc");
    p(m + 16, F - 14, 9, 6, "#8a94ac"), p(m + 17, F - 16, 7, 2, "#c4cadc"); // la macchina del caffè, che fuma
    for (let i = 0; i < 3; i += 1) { const z = (t / 90 + i * 7) % 20; p(m + 20 + Math.sin(z / 3 + i) * 2, F - 17 - z, 2, 1, `rgba(200,210,235,${(0.4 - z / 50).toFixed(2)})`); }
    sides(s, 78, 34, (x, i) => { p(x, F + 2, 22, 2, "#7a4a35"), p(x + 10, F + 4, 2, 10, "#4a2c24"), p(x + 6, F + 13, 10, 1, "#4a2c24"), p(x + 9, F - 3, 3, 5, "#ffd88a"); p(x + 2, 16, 14, 18, ["#24406e", "#6e2438", "#2c5a44"][i % 3]!), p(x + 4, 19, 10, 7, "#05060b"), p(x + 6, 21, 6, 3, LEDS[i % 5]!), p(x + 4, 29, 10, 1, "#d6e4ff"); });
  },
  pegni: (s) => {
    const { p, m, t } = s;
    wall(s, "#2a2a24", "#36362c", "#4a4a3a", "panels"), floor(s, "#4a3a2c", "#33281f", "wood");
    // chitarre, orologi, quadri appesi
    [-52, -36, 36, 52].forEach((x, i) => { const c = ["#c05032", "#c88a3c", "#24406e", "#7a4a35"][i]!; p(m + x + 2, 10, 2, 16, "#4a2c24"), p(m + x, 24, 6, 5, c), p(m + x - 1, 28, 8, 8, c), p(m + x + 2, 29, 2, 3, "#1a1018"), p(m + x + 2, 12, 1, 22, "#d6e4ff"); });
    clock(s, m - 20, 12), clock(s, m + 12, 10), p(m - 5, 9, 11, 15, "#ffd23d"), p(m - 3, 11, 7, 11, "#3a2450"), p(m - 1, 14, 3, 3, "#f2c9a4"), p(m - 2, 17, 5, 5, "#8a1777");
    counter(s, m - 52, 104, "#4a3a2c", "#6a5440", "#aa8a5a");
    for (let i = 0; i < 3; i += 1) p(m - 46 + i * 33, F - 1, 27, 9, "#0a1420"), p(m - 46 + i * 33, F - 1, 27, 1, "#7ce4ff"), [0, 1, 2, 3, 4].forEach((k) => p(m - 43 + i * 33 + k * 5, F + 3 + (k % 2), 2, 3, ["#ffd23d", "#d6e4ff", "#ff5c7a"][(i + k) % 3]!)), p(m - 40 + i * 33 + Math.floor(t / 300) % 18, F + 2, 1, 1, "#fff");
    lamp(s, m, 0, "#ffd88a", 24);
    sides(s, 60, 38, (x) => shelf(s, x, 14, 32, 50, ["#8a94ac", "#5a4a24", "#c88a3c", "#24406e", "#6e2438", "#3a3f55"]));
  },
  viaggi: (s) => {
    const { p, m, t } = s;
    wall(s, "#1c2c44", "#24385a", "#3a5a8c", "panels"), floor(s, "#5a6480", "#4a5270", "check");
    pane(s, m - 96, 14, 34, 34), pane(s, m + 62, 14, 34, 34);
    const jet = ((t / 45) % (s.W + 120)) - 60;
    p(m - 46, 8, 92, 38, "#0a0d18"), p(m - 46, 8, 92, 1, "#7487b3"), p(m - 1, 4, 2, 4, "#7487b3");
    for (let i = 0; i < 6; i += 1) { const flip = Math.floor(t / 90 + i * 13) % 60 < 5; for (let k = 0; k < 13; k += 1) (i * 5 + k * 3) % 7 && p(m - 42 + k * 4, 11 + i * 6, 3, 4, flip ? "#3a3f55" : "#ffd23d"); p(m + 14, 11 + i * 6, 12, 4, "#1f2c4d"), p(m + 15, 12 + i * 6, 9, 2, "#d6e4ff"), p(m + 30, 11 + i * 6, 13, 4, i === 2 && blink(t, 0, 300) ? "#ff3355" : i % 2 ? "#127a44" : "#1f2c4d"); }
    s.glow(m - 46, 8, 92, 38, "#ffb000");
    counter(s, m - 40, 80, "#24406e", "#2f4f86", "#7ce4ff"), crt(s, m - 26, F - 20, "#2ef2ff", 1), crt(s, m + 12, F - 20, "#2ef2ff", 2);
    sides(s, 58, 40, (x, i) => { p(x, F + 5, 30, 3, "#3a3f55"), [0, 1, 2].forEach((k) => (p(x + k * 10, F - 3, 9, 8, i % 2 ? "#8a1777" : "#24406e"), p(x + k * 10, F - 3, 9, 1, "#7ce4ff"))), p(x + 3, F + 8, 1, 7, "#7487b3"), p(x + 26, F + 8, 1, 7, "#7487b3"), p(x + 32, F + 6, 7, 9, ["#c05032", "#39a05a", "#ffb000"][i % 3]!), p(x + 34, F + 3, 3, 3, "#7487b3"); });
    if (jet > 0) p(jet, 5, 7, 1, "#eef4ff"), p(jet + 2, 4, 2, 3, "#c4cadc");
  },
  porto: (s) => {
    const { p, m, t, W } = s;
    const sky = skyOf(s.hour, "sereno");
    for (let i = 0; i < 4; i += 1) p(0, i * 13, W, 13, sky.bands[i]!);
    p(0, 48, W, 15, "#0e2a44"); for (let i = 0; i < W / 5; i += 1) p((i * 29 + Math.floor(t / 200)) % W, 50 + ((i * 7) % 12), 4, 1, "#2c5a7c");
    floor(s, "#3a3f4e", "#2a2e3c", "steel");
    p(0, F, W, 2, "#ffb000"); for (let x = 0; x < W; x += 8) p(x, F, 4, 2, "#0a0d18");
    // la gru, con il carico che va su e giù
    const cx = m - 20 + Math.round(Math.sin(t / 2600) * 34);
    const cy = 24 + Math.round(Math.sin(t / 1700) * 7);
    p(m + 44, 6, 5, 58, "#c05032"), p(m + 45, 6, 1, 58, "#ff8a3d"), p(m - 74, 6, 126, 4, "#c05032"), p(m - 74, 6, 126, 1, "#ff8a3d");
    for (let i = 0; i < 126; i += 6) p(m - 74 + i, 9 - (i % 12 ? 2 : 0), 1, 2, "#7a2a1c");
    for (let y = 12; y < 62; y += 6) p(m + 44, y, 5, 1, "#7a2a1c");
    p(m + 40, 8, 10, 9, "#24406e"), p(m + 41, 10, 5, 4, "#ffd88a"), p(cx + 8, 10, 1, cy - 10, "#aab4dc"), p(cx - 4, cy, 26, 11, "#127a44"), p(cx - 4, cy, 26, 1, "#39ff88"); for (let i = 0; i < 26; i += 3) p(cx - 4 + i, cy + 1, 1, 10, "#0e5a32");
    if (blink(t, 1, 400)) p(m - 74, 4, 2, 2, "#ff3355");
    const C = ["#6e2438", "#24406e", "#c88a3c", "#2c5a44", "#5a4a68"];
    sides(s, 14, 34, (x, i) => { for (let k = 0; k < 1 + (i % 3 ? 1 : 0); k += 1) { const c = C[(i + k * 2) % 5]!; p(x, F + 3 - k * 13, 32, 13, c), p(x, F + 3 - k * 13, 32, 1, "rgba(255,255,255,.3)"); for (let q = 2; q < 32; q += 3) p(x + q, F + 5 - k * 13, 1, 10, "rgba(0,0,0,.28)"); } });
  },
  negozio: (s) => {
    const { p, m, t } = s;
    wall(s, "#24203a", "#2e2a48", "#46406a", "panels"), floor(s, "#6a6a80", "#50506a", "check");
    sides(s, 40, 38, (x) => shelf(s, x, 12, 34, 52, ["#ff2bd6", "#2ef2ff", "#ffb000", "#39ff88", "#3d8bff", "#c05032", "#d6e4ff"], "#2a2440"));
    sign(s, m - 30, 8, 60, "#2ef2ff");
    p(m - 20, 21, 40, 22, "#0a0d18"), p(m - 18, 23, 36, 18, "#1c1040"); // la televisione in offerta, sempre accesa
    for (let i = 0; i < 9; i += 1) p(m - 18 + i * 4, 23, 4, 12, ["#eef4ff", "#ffd23d", "#2ef2ff", "#39ff88", "#ff2bd6", "#ff3355", "#3d8bff", "#1a1420", "#7487b3"][(i + Math.floor(t / 1400)) % 9]!);
    s.glow(m - 24, 18, 48, 28, "#9d5cff");
    counter(s, m - 30, 60, "#3a2450", "#4a306a", "#9d5cff"), p(m + 8, F - 17, 15, 9, "#aab4dc"), p(m + 10, F - 15, 7, 3, "#0a3a20"), p(m + 11, F - 14, 5, 1, "#39ff88"), p(m + 18, F - 15, 3, 5, "#5a6480"), p(m - 22, F - 11, 12, 3, "#ffb000");
  },
  linea: (s) => {
    const { p, m, t, W } = s;
    wall(s, "#1a2230", "#222c40", "#3a4660", "steel"), floor(s, "#30343f", "#ffb00033", "steel");
    // il nastro scorre, i pezzi passano sotto i bracci
    p(0, F - 2, W, 8, "#1a1e2c"), p(0, F - 2, W, 1, "#7487b3"), p(0, F + 5, W, 1, "#05060b");
    for (let x = -((t / 60) % 8); x < W; x += 8) p(x, F + 1, 4, 3, "#3a4058");
    for (let i = -1; i < W / 34 + 1; i += 1) { const x = i * 34 + ((t / 60) % 34); p(x, F - 11, 13, 9, "#8a94ac"), p(x, F - 11, 13, 1, "#eef4ff"), p(x + 3, F - 8, 3, 3, blink(t, i, 300) ? "#39ff88" : "#127a44"), p(x + 8, F - 7, 3, 1, "#3a4058"); }
    for (let k = -2; k <= 2; k += 1) { const x = m + k * 52; const a = Math.sin(t / 420 + k * 1.7); const ex = x + 10 + Math.round(a * 7); const ey = 30 + Math.round(Math.abs(a) * 9); p(x - 5, 4, 11, 7, "#c05032"), p(x - 5, 4, 11, 1, "#ff8a3d"), p(x - 1, 11, 4, 12, "#ff8a3d"), p(x, 11, 1, 12, "#ffc08a"); for (let q = 0; q <= 8; q += 1) p(x + Math.round(((ex - x) * q) / 8), 21 + Math.round(((ey - 21) * q) / 8), 4, 3, "#c05032"); p(x - 2, 19, 6, 5, "#3a3f55"), p(ex - 1, ey + 2, 6, 3, "#3a3f55"), p(ex, ey + 5, 1, 5, "#aab4dc"), p(ex + 3, ey + 5, 1, 5, "#aab4dc"); if (Math.abs(a) > 0.92) for (let z = 0; z < 5; z += 1) p(ex + ((z * 5 + Math.floor(t / 40)) % 9) - 3, ey + 9 + (z % 3), 1, 1, z % 2 ? "#fff0c8" : "#ffb000"); }
  },
  codice: (s) => {
    const { p, m, t } = s;
    wall(s, "#101a2c", "#16233c", "#24385a", "panels"), floor(s, "#1c2438", "#141a2a", "carpet");
    p(m - 44, 7, 88, 30, "#0a0d18"), p(m - 44, 7, 88, 1, "#3a4668");
    for (let i = 0; i < 9; i += 1) { const k = (i + Math.floor(t / 500)) % 17; p(m - 41 + (k % 4) * 4, 9 + i * 3, 12 + ((k * 11) % 40), 1, ["#39ff88", "#2ef2ff", "#7487b3", "#ff2bd6"][k % 4]!), k % 3 === 0 && p(m + 18, 9 + i * 3, 9, 1, "#ffb000"); }
    s.glow(m - 46, 5, 92, 34, "#39ff88");
    sides(s, 4, 40, (x, i) => { desk(s, x, F, 34, "#3a4668", "#1f2c4d"), crt(s, x + 3, F - 12, LEDS[i % 3]!, i), crt(s, x + 18, F - 12, LEDS[(i + 1) % 3]!, i + 5), p(x + 14, F - 3, 3, 3, i % 2 ? "#ff3355" : "#eef4ff"); });
    sides(s, 54, 48, (x, i) => { p(x, 12, 18, 22, "#eef4ff"), p(x + 2, 15, 14, 1, "#7487b3"), p(x + 2, 18, 10, 1, "#ff3355"), p(x + 2, 21, 12, 1, "#7487b3"), p(x + 5, 25, 6, 6, ["#ffd23d", "#39ff88", "#ff8a3d"][i % 3]!); });
    plant(s, m - 6);
  },
  pratiche: (s) => {
    const { p, m, t } = s;
    wall(s, "#2e2622", "#3a302a", "#564638", "panels"), floor(s, "#4a3428", "#33241c", "wood");
    sides(s, 38, 36, (x) => shelf(s, x, 8, 32, 56, ["#c8b48a", "#a08a5c", "#e0d0a8", "#6e2438", "#24406e", "#8a7a54"], "#4a3024"));
    pane(s, m - 18, 9, 36, 26, "#7a4a35"), lamp(s, m, 0, "#ffd88a", 2);
    desk(s, m - 30, F - 1, 60);
    for (const [x, n] of [[-26, 9], [-14, 6], [14, 12]] as const) for (let i = 0; i < n; i += 1) p(m + x + (i % 3 === 0 ? 1 : 0), F - 3 - i * 2, 10, 2, i % 2 ? "#e0d0a8" : "#c8b48a"), p(m + x + 9, F - 3 - i * 2, 1, 1, i % 4 ? "#a08a5c" : "#ff3355");
    p(m + 1, F - 10, 5, 2, "#127a44"), p(m + 3, F - 8, 1, 6, "#ffd23d"), p(m + 1, F - 2, 5, 1, "#ffd23d"), s.glow(m - 4, F - 9, 16, 9, "#39ff88");
    if (Math.floor(t / 1000) % 9 < 1) p(m + 22, F - 28 + Math.floor((t % 1000) / 45), 7, 1, "#eef4ff"); // un foglio che scivola giù
  },
  torre: (s) => {
    const { p, m, t } = s;
    wall(s, "#1a2438", "#22304a", "#3c5078", "panels"), floor(s, "#5a6078", "#7487b3", "check");
    // atrio con due ascensori e gli indicatori del piano
    for (const x of [m - 34, m + 10]) { p(x, 20, 24, 44, "#5a6480"), p(x + 2, 22, 20, 42, "#0a0d18"); const o = Math.max(0, Math.sin(t / 2100 + x) * 9 - 2); p(x + 3, 24, 18, 40, "#ffd88a22"), p(x + 2, 22, 10 - o, 42, "#8a94ac"), p(x + 12 + o, 22, 10 - o, 42, "#8a94ac"), p(x + 2, 22, 1, 42, "#c4cadc"), p(x + 11 - o, 22, 1, 42, "#3a4668"); p(x + 6, 12, 12, 6, "#05060b"); const n = 1 + (Math.floor(t / 420 + x) % 80); digits(s, x + 8, 12, 10 + n, 4, "#ff3355"); }
    p(m - 5, 34, 6, 9, "#3a4668"), p(m - 3, 36, 2, 2, "#ffb000"), p(m - 3, 39, 2, 2, blink(t, 2) ? "#ffb000" : "#4a3a1c");
    sides(s, 44, 52, (x) => { pane(s, x + 4, 10, 40, 42, "#5a6480"); });
    sides(s, 46, 56, (x) => plant(s, x));
    p(m - 14, F + 9, 28, 2, "#2ef2ff44"), p(m - 10, F + 13, 20, 1, "#2ef2ff33");
  },
  celle: (s) => {
    const { p, m, t } = s;
    wall(s, "#24282c", "#2e3438", "#444c52", "brick"), floor(s, "#3a4046", "#2a3036", "check");
    sides(s, 0, 50, (x, i) => { p(x, 14, 44, 50, "#0a0c10"), p(x + 3, 46, 26, 4, "#5a6480"), p(x + 3, 44, 7, 3, "#aab4dc"), p(x + 4, 50, 1, 9, "#5a6480"), p(x + 27, 50, 1, 9, "#5a6480"), p(x + 32, 19, 8, 7, "#1f3a5e"), p(x + 36, 19, 1, 7, "#0a0c10"); if (i % 3 !== 1) { const b = Math.sin(t / 1100 + i) > 0.4 ? 1 : 0; p(x + 14, 34 + b, 6, 6, "#e0a878"), p(x + 14, 33 + b, 6, 2, "#1a1420"), p(x + 12, 40 + b, 10, 6 - b, "#ff8a3d"); } for (let k = 1; k < 44; k += 6) p(x + k, 14, 2, 50, "#7487b3"), p(x + k, 14, 1, 50, "#aab4dc"); p(x, 14, 44, 2, "#5a6480"), p(x, 36, 44, 2, "#5a6480"), p(x + 21, 35, 6, 6, "#3a3f55"), p(x + 23, 37, 2, 2, "#ffd23d"), p(x + 16, 7, 12, 6, "#ffb000"), p(x + 19 + (i % 5), 8, 2, 4, "#0a0d18"); });
    const l = m + Math.round(Math.sin(t / 1800) * s.W * 0.35);
    for (let i = 0; i < 24; i += 2) p(l - i, 40 + i * 2, 6 + i * 2, 2, "rgba(255,240,200,.09)");
  },
  udienze: (s) => {
    const { p, m, t } = s;
    wall(s, "#3a261e", "#4a3026", "#6a4634", "panels"), floor(s, "#5a2a2e", "#6e3438", "carpet");
    for (const x of [m - 58, m + 48]) p(x, 6, 11, 58, "#c8b48a"), p(x + 1, 6, 2, 58, "#eee0b8"), p(x + 5, 6, 1, 58, "#a08a5c"), p(x + 8, 6, 1, 58, "#a08a5c"), p(x - 2, 4, 15, 4, "#e0d0a8"), p(x - 2, F - 4, 15, 4, "#e0d0a8");
    // la bilancia, che non sta mai ferma
    const a = Math.sin(t / 1300) * 3;
    p(m, 8, 1, 17, "#ffd23d"), p(m - 5, 24, 11, 2, "#ffd23d"), p(m - 12, 11 + a, 12, 1, "#ffd23d"), p(m + 1, 11 - a, 12, 1, "#ffd23d"), p(m - 15, 17 + a, 8, 2, "#ffb000"), p(m + 8, 17 - a, 8, 2, "#ffb000"), p(m - 12, 12 + a, 1, 5, "#c88a3c"), p(m + 12, 12 - a, 1, 5, "#c88a3c");
    p(m - 34, 38, 68, 34, "#4a2c24"), p(m - 36, 35, 72, 4, "#8a5a40"), p(m - 36, 35, 72, 1, "#c88b62"); for (let i = 0; i < 4; i += 1) p(m - 30 + i * 16, 43, 12, 24, "#5e3a2c"), p(m - 30 + i * 16, 43, 12, 1, "#8a5a40");
    p(m + 14, 31, 8, 3, "#5e3a26"), p(m + 17, 28 + (Math.floor(t / 400) % 11 === 0 ? 2 : 0), 7, 3, "#8a5a40"), p(m - 24, 32, 11, 3, "#eef4ff");
    sides(s, 60, 34, (x) => { for (let k = 0; k < 2; k += 1) p(x, F + 2 + k * 9, 30, 3, "#7a4a35"), p(x, F - 5 + k * 9, 30, 6, "#5e3a26"), p(x, F - 5 + k * 9, 30, 1, "#8a5a40"); pane(s, x + 6, 12, 16, 28, "#c8b48a"); });
  },
  centrale: (s) => {
    const { p, m, t } = s;
    wall(s, "#0e1a2e", "#14243e", "#24406e", "panels"), floor(s, "#1f2838", "#161d2c", "check");
    // la mappa della città con le pattuglie
    p(m - 52, 6, 104, 40, "#05060b"), p(m - 52, 6, 104, 1, "#3d8bff"), p(m - 50, 8, 100, 36, "#0a1830");
    const q = rnd(7); for (let i = 0; i < 13; i += 1) p(m - 50 + Math.floor(q() * 96), 8, 1, 36, "#1c3a68"); for (let i = 0; i < 6; i += 1) p(m - 50, 11 + i * 6, 100, 1, "#1c3a68");
    for (let i = 0; i < 6; i += 1) { const v = i % 2; const o = (t / (70 + i * 11) + i * 31) % (v ? 34 : 96); p(m - 49 + (v ? 12 + i * 14 : o), 9 + (v ? o : 2 + i * 6), 2, 2, blink(t, i, 160) ? "#ff3355" : "#3d8bff"); }
    s.glow(m - 54, 4, 108, 44, "#3d8bff");
    sides(s, 2, 38, (x, i) => { desk(s, x, F, 34, "#3a4668", "#1f2c4d"), crt(s, x + 4, F - 12, "#3d8bff", i), p(x + 21, F - 6, 8, 5, "#3a3f55"), p(x + 22, F - 9, 1, 4, "#aab4dc"), p(x + 26, F - 4, 2, 1, blink(t, i, 240) ? "#ff3355" : "#4a1420"); });
    sides(s, 58, 30, (x, i) => { p(x, 12, 12, 15, "#eef4ff"), p(x + 3, 14, 6, 6, "#7487b3"), p(x + 2, 22, 8, 1, "#ff3355"), p(x + 14, 16 + (i % 3) * 3, 10, 13, "#ffd23d"), p(x + 16, 18 + (i % 3) * 3, 6, 5, "#7a4a35"); });
  },
  sportello: (s) => {
    const { p, m, t } = s;
    wall(s, "#3a4038", "#464c42", "#5e6656", "panels"), floor(s, "#7a7a68", "#66665a", "check");
    p(m - 16, 6, 32, 11, "#05060b"), p(m - 16, 6, 32, 1, "#ff3355"); digits(s, m - 11, 8, 100 + (Math.floor(t / 5000) % 400), 8, "#ff3355");
    sides(s, 0, 42, (x, i) => { p(x, 22, 38, 42, "#5a5a4a"), p(x + 2, 24, 34, 22, "#0e1a24"), p(x + 2, 24, 34, 1, "#aab4dc"), p(x + 5, 26, 1, 18, "rgba(255,255,255,.18)"), p(x - 1, 46, 40, 3, "#c8b48a"), p(x - 1, 46, 40, 1, "#eee0b8"), p(x + 4, 50, 30, 12, "#4a4a3c"), p(x + 13, 40, 12, 6, "#8a94ac"), p(x + 15, 42, 8, 3, "#05060b"); if (i % 3 === 2) { p(x + 4, 27, 30, 15, "#7a7a68"); for (let k = 0; k < 15; k += 3) p(x + 4, 27 + k, 30, 1, "#5a5a4a"); } else if (s.lit) { p(x + 26, 31, 5, 6, "#e0a878"), p(x + 26, 30, 5, 2, "#3a2218"), p(x + 24, 37, 9, 7, ["#24406e", "#6e2438", "#2c5a44"][i % 3]!); } });
    p(m - 34, F + 10, 68, 1, "#8a1777"), [-34, -12, 10, 33].forEach((x) => (p(m + x, F + 7, 1, 13, "#ffd23d"), p(m + x - 1, F + 6, 3, 2, "#ffe98a")));
    clock(s, m + 34, 7);
  },
  aule: (s) => {
    const { p, m, t } = s;
    wall(s, "#3a3a2e", "#46463a", "#5e5e4a", "panels"), floor(s, "#5a4430", "#453424", "wood");
    p(m - 48, 8, 96, 36, "#7a4a35"), p(m - 46, 10, 92, 32, "#14382c"), p(m - 46, 10, 92, 1, "#1e5040");
    const k = Math.floor(t / 600) % 20; [[-40, 15, 30], [-40, 20, 22], [-40, 25, 34], [2, 15, 12], [2, 20, 26], [2, 25, 18]].forEach(([x, y, w], i) => i <= k / 2.6 && p(m + x!, y!, w!, 1, i % 3 ? "#d6e4ff" : "#ffd23d")); p(m + 22, 29, 12, 9, "#d6e4ff"), p(m + 23, 30, 10, 7, "#14382c"), p(m + 27, 27, 1, 13, "#ff8a3d");
    p(m - 46, 42, 92, 2, "#aa8a5a"), p(m - 30, 41, 5, 1, "#fff"), p(m + 12, 41, 7, 1, "#ff5c7a");
    sides(s, 4, 30, (x, i) => { p(x, F + 4, 24, 3, "#c88b62"), p(x, F + 7, 24, 1, "#7a4a35"), p(x + 2, F + 8, 1, 11, "#7487b3"), p(x + 21, F + 8, 1, 11, "#7487b3"), p(x + 5, F + 1, 8, 3, ["#ff3355", "#3d8bff", "#39ff88", "#ffd23d"][i % 4]!), p(x + 5, F + 1, 8, 1, "#eef4ff"), p(x + 16, F + 2, 5, 2, "#eef4ff"); });
    sides(s, 56, 40, (x, i) => (i < 2 ? pane(s, x + 4, 12, 26, 32, "#c8b48a") : shelf(s, x, 12, 30, 50, ["#6e2438", "#24406e", "#2c5a44", "#c88a3c"])));
    p(m + 52, 14, 9, 9, "#3d8bff"), p(m + 54, 16, 3, 4, "#39a05a"), p(m + 56, 23, 1, 3, "#c88a3c");
  },
  scaffali: (s) => {
    const { p, m, t } = s;
    wall(s, "#2a1e1a", "#362620", "#4e382c", "panels"), floor(s, "#5a2e2a", "#7a4038", "carpet");
    sides(s, 24, 44, (x) => shelf(s, x, 4, 40, 60, ["#6e2438", "#8c3020", "#24406e", "#2c5a44", "#c88a3c", "#5a4a24", "#43306e", "#a08a5c"], "#5e3a26"));
    pane(s, m - 14, 8, 28, 36, "#8a5a40");
    const x = m - 46 + Math.round(Math.sin(t / 5200) * 5); for (let i = 0; i < 12; i += 1) p(x, 8 + i * 5, 12, 1, "#c88b62"); p(x, 6, 1, 60, "#c88b62"), p(x + 11, 6, 1, 60, "#c88b62");
    p(m - 32, F + 6, 64, 3, "#8a5a40"), p(m - 32, F + 6, 64, 1, "#c88b62"), p(m - 28, F + 9, 3, 10, "#5e3a26"), p(m + 25, F + 9, 3, 10, "#5e3a26");
    for (const q of [-18, 14]) p(m + q, F - 3, 9, 3, "#127a44"), p(m + q + 1, F - 4, 7, 1, "#39a05a"), p(m + q + 4, F, 1, 6, "#ffd23d"), p(m + q + 1, F + 5, 7, 1, "#ffd23d"), s.glow(m + q - 5, F - 1, 20, 9, "#ffd88a");
    p(m - 4, F + 4, 8, 2, "#eef4ff"), p(m, F + 4, 1, 2, "#7487b3");
    for (let i = 0; i < 9; i += 1) p(m - 12 + ((i * 17 + t / 260) % 26), 12 + ((i * 11 + t / 340) % 44), 1, 1, "rgba(255,240,200,.35)");
  },
  corsia: (s) => {
    const { p, m, t } = s;
    wall(s, "#1e3a40", "#27484e", "#3a646a", "tiles"), floor(s, "#5e7c80", "#4e6a6e", "check");
    sides(s, 0, 54, (x, i) => { p(x + 4, F - 3, 40, 5, "#eef4ff"), p(x + 4, F + 2, 40, 5, "#7ce4d0"), p(x + 4, F + 1, 40, 1, "#aab4dc"), p(x + 3, F - 13, 2, 26, "#aab4dc"), p(x + 43, F - 7, 2, 20, "#aab4dc"), p(x + 6, F - 7, 10, 4, "#fff"); if (i % 3 !== 2) p(x + 8, F - 9, 6, 5, "#e0a878"), p(x + 7, F - 10, 3, 4, "#3a2218"), p(x + 16, F - 5, 26, 5, "#a8e8dc"); p(x + 47, 16, 1, 50, "#aab4dc"), p(x + 45, 16, 5, 7, "#d6f4ff"), p(x + 46, 19, 3, 3, i % 2 ? "#ff5c7a" : "#7ce4ff"); p(x + 14, 14, 24, 15, "#0a1420"), p(x + 14, 14, 24, 1, "#7ce4ff"); for (let k = 0; k < 20; k += 1) { const z = (k + Math.floor(t / 60) + i * 5) % 20; p(x + 16 + k, 21 - (z === 9 ? 5 : z === 10 ? -3 : z === 8 ? 2 : 0), 1, z === 9 || z === 10 ? 3 : 1, "#39ff88"); } s.glow(x + 12, 12, 28, 19, "#39ff88"); });
    p(m - 7, 6, 14, 14, "#eef4ff"), p(m - 2, 8, 4, 10, "#ff3355"), p(m - 5, 11, 10, 4, "#ff3355");
  },
  ricette: (s) => {
    const { p, m, t } = s;
    wall(s, "#24382e", "#2e463a", "#44604e", "panels"), floor(s, "#6a7060", "#565c4e", "check");
    // cassettiera d'altri tempi
    p(0, 24, s.W, 40, "#5e3a26"); for (let y = 0; y < 5; y += 1) for (let x = (m % 11) - 11; x < s.W; x += 11) p(x, 26 + y * 8, 9, 6, "#7a4e34"), p(x, 26 + y * 8, 9, 1, "#a06a48"), p(x + 3, 28 + y * 8, 3, 1, "#eee0b8"), p(x + 4, 30 + y * 8, 1, 1, "#ffd23d");
    for (let i = 0; i < s.W / 9; i += 1) { const c = ["#39ff88", "#ff8a3d", "#3d8bff", "#ff5c7a", "#eef4ff"][i % 5]!; const h = 6 + ((i * 5) % 5); p(i * 9 + 2, 23 - h, 5, h, `${c}aa`), p(i * 9 + 3, 21 - h, 3, 2, "#c4cadc"), p(i * 9 + 2, 23 - h, 1, h, "#ffffff66"); }
    counter(s, m - 50, 100, "#eef4ff", "#c4cadc", "#39ff88"), p(m - 40, F - 13, 7, 5, "#c4cadc"), p(m - 36, F - 17, 1, 5, "#7487b3"), crt(s, m + 24, F - 20, "#39ff88", 4);
    const g = blink(t, 0, 700) ? "#39ff88" : "#127a44"; p(m - 3, 3, 7, 19, g), p(m - 9, 9, 19, 7, g), p(m - 1, 5, 3, 15, "#eef4ff"), p(m - 7, 11, 15, 3, "#eef4ff"), s.glow(m - 14, 0, 29, 25, "#39ff88");
    p(m - 10, F - 12, 5, 4, "#ff8a3d"), p(m - 4, F - 11, 4, 3, "#3d8bff");
  },
  regia: (s) => {
    const { p, m, t } = s;
    wall(s, "#160f26", "#1f1636", "#33245a", "panels"), floor(s, "#1c1a2c", "#141222", "carpet");
    // il muro di schermi: barre, volti, neve, una partita
    const n = Math.ceil(s.W / 24); const x0 = m - Math.floor(n / 2) * 24 - 12;
    for (let y = 0; y < 2; y += 1) for (let i = 0; i <= n; i += 1) { const x = x0 + i * 24; const yy = 5 + y * 20; p(x, yy, 22, 18, "#2a3048"), p(x + 1, yy + 1, 20, 14, "#05060b"); const k = (i * 3 + y * 5 + Math.floor(t / 4000)) % 5; const px = x + 2; const py = yy + 2; if (k === 0) for (let b = 0; b < 6; b += 1) p(px + b * 3, py, 3, 12, ["#eef4ff", "#ffd23d", "#2ef2ff", "#39ff88", "#ff2bd6", "#ff3355"][b]!); else if (k === 1) { p(px, py, 18, 12, "#24406e"), p(px + 6, py + 3, 6, 6, "#e0a878"), p(px + 6, py + 2, 6, 2, "#3a2218"), p(px + 4, py + 9, 10, 3, "#6e2438"), p(px + 7, py + 7, blink(t, i, 120) ? 4 : 2, 1, "#6e1420"); } else if (k === 2) for (let q = 0; q < 34; q += 1) p(px + ((q * 13 + Math.floor(t / 50) * 7) % 18), py + ((q * 7 + Math.floor(t / 50) * 3) % 12), 1, 1, q % 2 ? "#aab4dc" : "#5a6480"); else if (k === 3) p(px, py, 18, 12, "#127a44"), p(px + 9, py, 1, 12, "#d6e4ff"), p(px + ((t / 90 + i * 3) % 17), py + 5 + Math.sin(t / 300 + i) * 4, 1, 1, "#fff"), p(px + 3, py + 4, 1, 2, "#ff3355"), p(px + 13, py + 7, 1, 2, "#3d8bff"); else p(px, py, 18, 12, "#1c1040"), p(px + 2, py + 8, 14, 1, "#ff2bd6"), p(px + 5, py + 3, 8, 4, "#9d5cff"); s.glow(x, yy, 22, 18, ["#eef4ff", "#3d8bff", "#7487b3", "#39ff88", "#9d5cff"][k]!); }
    p(m - 70, F - 4, 140, 12, "#2a3048"), p(m - 72, F - 6, 144, 3, "#5a6480"), p(m - 72, F - 6, 144, 1, "#8a94ac");
    for (let i = 0; i < 26; i += 1) p(m - 66 + i * 5, F - 1, 1, 7, "#0a0d18"), p(m - 67 + i * 5, F + 1 + Math.round(Math.sin(t / 900 + i * 1.3) * 2), 3, 2, LEDS[i % 5]!);
    const air = blink(t, 0, 800); p(m - 13, 46, 26, 9, air ? "#ff3355" : "#4a1420"), p(m - 9, 49, 5, 3, "#fff"), p(m - 2, 49, 4, 3, "#fff"), p(m + 5, 49, 4, 3, "#fff"); if (air) s.glow(m - 17, 43, 34, 15, "#ff3355");
  },
  bozze: (s) => {
    const { p, m, t, W } = s;
    wall(s, "#2a2a30", "#34343c", "#4c4c58", "brick"), floor(s, "#3a3430", "#2a2622", "wood");
    // la rotativa: la carta sale, gira e scende stampata
    p(0, 8, W, 3, "#5a6480"), p(0, 8, W, 1, "#8a94ac");
    for (let i = 0; i < W / 40 + 1; i += 1) { const x = (m % 40) - 40 + i * 40; p(x, 14, 30, 30, "#3a4668"), p(x, 14, 30, 1, "#7487b3"), p(x + 29, 14, 1, 30, "#1f2c4d"); for (const [a, b] of [[8, 21], [20, 21], [14, 34]] as const) { p(x + a - 4, b - 4, 9, 9, "#8a94ac"), p(x + a - 3, b - 3, 7, 7, "#c4cadc"); const q = t / 130 + i; p(x + a + Math.round(Math.cos(q) * 2), b + Math.round(Math.sin(q) * 2), 1, 1, "#0a0d18"); } p(x + 27, 17, 2, 2, blink(t, i, 300) ? "#39ff88" : "#127a44"); }
    p(0, 27, W, 4, "#eef4ff"); for (let x = -((t / 12) % 22); x < W; x += 22) p(x + 2, 28, 8, 1, "#0a0d18"), p(x + 2, 30, 14, 1, "#7487b3"), p(x + 13, 28, 5, 2, "#5a6480");
    sides(s, 0, 40, (x, i) => { desk(s, x, F, 34, "#5a5a68", "#3a3a48"), p(x + 4, F - 7, 13, 7, "#3a4058"), p(x + 5, F - 11, 11, 4, "#eef4ff"), p(x + 6, F - 10, 7, 1, "#7487b3"), p(x + 5, F - 3, 11, 1, "#c4cadc"); for (let k = 0; k < 4; k += 1) p(x + 21, F - 2 - k * 2, 10, 2, k % 2 ? "#eef4ff" : "#c4cadc"), p(x + 22, F - 2 - k * 2, 4, 1, "#3a3f55"); if (i % 2) p(x + 18, F - 4, 3, 4, "#eef4ff"); });
  },
  quadro: (s) => {
    const { p, m, t } = s;
    wall(s, "#24241c", "#302f24", "#4a4836", "steel"), floor(s, "#34342c", "#ffb00033", "steel");
    // la città fatta di lampadine
    p(m - 50, 6, 100, 38, "#12140e"), p(m - 50, 6, 100, 1, "#ffb000"); for (let y = 0; y < 8; y += 1) for (let x = 0; x < 22; x += 1) { const z = (x * 7 + y * 13) % 17; if (z < 13) p(m - 46 + x * 4 + (y % 2), 10 + y * 4, 2, 2, Math.sin(t / 2600 + z * 1.9) > -0.75 ? (z % 5 ? "#ffd23d" : "#ff8a3d") : "#3a3420"); }
    s.glow(m - 52, 4, 104, 42, "#ffb000");
    sides(s, 54, 22, (x, i) => { p(x, 12, 18, 50, "#3a4668"), p(x, 12, 18, 1, "#7487b3"), p(x + 5, 16, 8, 8, "#eef4ff"), p(x + 9, 20, 1, 1, "#0a0d18"); const a = -2.4 + Math.sin(t / 700 + i) * 0.7; for (let k = 1; k < 4; k += 1) p(x + 9 + Math.round(Math.cos(a) * k), 21 + Math.round(Math.sin(a) * k), 1, 1, "#ff3355"); const up = (i * 3) % 4 !== 0; p(x + 8, 30, 3, 20, "#0a0d18"), p(x + 7, up ? 30 : 44, 5, 6, up ? "#39ff88" : "#ff3355"), p(x + 7, up ? 30 : 44, 5, 1, "#fff"), p(x + 4, 54, 10, 4, "#ffd23d"), p(x + 6, 55, 2, 2, "#0a0d18"); });
    counter(s, m - 44, 88, "#3a4058", "#2a3048", "#8a94ac"); for (let i = 0; i < 12; i += 1) p(m - 38 + i * 7, F - 11, 3, 3, blink(t, i, 500 + i * 40) ? LEDS[i % 4]! : "#1a1e2c");
    if (t % 5200 < 160) for (let k = 0; k < 9; k += 1) p(m + 58 + ((k * 3) % 7), 14 + k * 4, 2, 4, "#d6f4ff");
  },
  pompe: (s) => {
    const { p, m, t } = s;
    wall(s, "#14303a", "#1a3c48", "#2a5664", "tiles"), floor(s, "#24444e", "#1a343c", "steel");
    // tubi grossi, valvole rosse, e un oblò con dentro il temporale
    for (const [y, c, h] of [[10, "#2c7a8c", 8], [46, "#8c5a3c", 9]] as const) { p(0, y, s.W, h, c), p(0, y + 1, s.W, 2, "rgba(255,255,255,.3)"), p(0, y + h - 2, s.W, 2, "rgba(0,0,0,.35)"); for (let x = (m % 40) - 40; x < s.W; x += 40) p(x, y - 1, 5, h + 2, "#3a4668"), p(x, y - 1, 5, 1, "#7487b3"); }
    p(m - 15, 6, 30, 36, "#5a6480"), p(m - 17, 9, 34, 30, "#5a6480"), p(m - 12, 9, 24, 30, "#0a1428"), p(m - 14, 12, 28, 24, "#0a1428");
    for (let i = 0; i < 4; i += 1) p(m - 12 + ((i * 9 + t / 200) % 20), 14 + (i % 3) * 4, 9, 4, i % 2 ? "#5a6480" : "#7487b3"); for (let i = 0; i < 12; i += 1) p(m - 12 + ((i * 5) % 24), 24 + ((i * 7 + t / 40) % 12), 1, 2, "#7ce4ff"); if (t % 4100 < 130) p(m - 2, 20, 2, 6, "#fff0c8"), p(m, 25, 2, 7, "#fff0c8");
    s.glow(m - 20, 4, 40, 40, "#2ef2ff");
    sides(s, 26, 38, (x, i) => { const a = t / 1500 + i; p(x + 12, 18, 6, 28, "#2c7a8c"), p(x + 13, 18, 1, 28, "#7ce4ff"), p(x + 7, 27, 16, 3, "#ff3355"), p(x + 13, 21, 3, 15, "#ff3355"), p(x + 14 + Math.round(Math.cos(a) * 7), 28 + Math.round(Math.sin(a) * 7), 2, 2, "#ff8aa0"), p(x + 13, 27, 3, 3, "#ffd23d"); p(x + 26, 30, 9, 9, "#c4cadc"), p(x + 27, 31, 7, 7, "#eef4ff"), p(x + 30, 34, 1 + (i % 2), 1, "#ff3355"), p(x + 30 + Math.round(Math.cos(a * 2) * 2), 34 - Math.abs(Math.round(Math.sin(a * 2) * 2)), 1, 1, "#ff3355"); });
    for (let i = 0; i < 4; i += 1) { const z = (t / 14 + i * 23) % 60; const x = m - 80 + i * 53; if (z < 20) p(x, 55 + z * 0.6, 1, 2, "#7ce4ff"); else p(x - (z - 20) / 8, F + 6, 2 + (z - 20) / 4, 1, `rgba(124,228,255,${(0.5 - (z - 20) / 90).toFixed(2)})`); }
  },
  semafori: (s) => {
    const { p, m, t } = s;
    wall(s, "#1a1c28", "#232634", "#383c50", "panels"), floor(s, "#24262f", "#1a1c24", "carpet");
    p(m - 74, 5, 148, 42, "#05060b"), p(m - 74, 5, 148, 1, "#7487b3"), p(m - 72, 7, 144, 38, "#141a26");
    // incroci in miniatura, con le automobiline che aspettano il verde
    for (let i = 0; i < 6; i += 1) { const x = m - 60 + i * 24; p(x, 7, 5, 38, "#2a3048"), p(x + 2, 7, 1, 38, "#4a5068"); } for (let y = 0; y < 3; y += 1) p(m - 72, 12 + y * 12, 144, 5, "#2a3048"), p(m - 72, 14 + y * 12, 144, 1, "#4a5068");
    for (let y = 0; y < 3; y += 1) for (let i = 0; i < 6; i += 1) { const k = Math.floor(t / 1700 + i + y * 2) % 3; p(m - 55 + i * 24, 9 + y * 12, 2, 2, ["#39ff88", "#ffb000", "#ff3355"][k]!); }
    for (let i = 0; i < 9; i += 1) p(m - 72 + ((t / (28 + (i % 4) * 7) + i * 37) % 141), 12 + (i % 3) * 12 + (i % 2 ? 0 : 3), 3, 2, ["#ff3355", "#ffd23d", "#2ef2ff", "#eef4ff"][i % 4]!);
    s.glow(m - 76, 3, 152, 46, "#2ef2ff");
    counter(s, m - 60, 120, "#2a3048", "#1f2536", "#7487b3"); for (let i = 0; i < 16; i += 1) p(m - 54 + i * 7, F - 11, 4, 3, blink(t, i, 420 + (i % 5) * 60) ? ["#39ff88", "#ffb000", "#ff3355"][i % 3]! : "#141a26");
    sides(s, 80, 26, (x) => { p(x + 6, 12, 10, 28, "#0a0d18"), p(x + 6, 12, 10, 1, "#3a4668"); const k = Math.floor(t / 1700 + x) % 3; ["#ff3355", "#ffb000", "#39ff88"].forEach((c, i) => p(x + 8, 15 + i * 8, 6, 6, k === i ? c : "#1f2536")), p(x + 10, 40, 2, 24, "#3a4668"); });
  },
  tabulati: (s) => {
    const { p, m, t } = s;
    wall(s, "#1c2426", "#253032", "#3a4a4c", "panels"), floor(s, "#3a3a34", "#2c2c28", "wood");
    // il centralino a spine
    p(m - 66, 6, 132, 44, "#4a3024"), p(m - 66, 6, 132, 1, "#8a5a40"); for (let y = 0; y < 6; y += 1) for (let x = 0; x < 24; x += 1) p(m - 61 + x * 5, 10 + y * 6, 3, 3, "#0a0d18"), (x * 5 + y * 11 + Math.floor(t / 800)) % 19 === 0 ? p(m - 60 + x * 5, 11 + y * 6, 1, 1, "#ffd23d") : p(m - 60 + x * 5, 11 + y * 6, 1, 1, "#7a5a3c");
    const q = rnd(3 + Math.floor(t / 5000)); for (let i = 0; i < 7; i += 1) { const x1 = m - 60 + Math.floor(q() * 24) * 5; const y1 = 11 + Math.floor(q() * 5) * 6; const x2 = m - 52 + i * 17; const c = LEDS[i % 5]!; p(x1, y1, 2, 2, "#ffd23d"); for (let k = 0; k <= 14; k += 1) { const u = k / 14; p(x1 + (x2 - x1) * u, y1 + (54 - y1) * u + Math.sin(u * 3.14) * 7, 2, 1, c); } }
    counter(s, m - 66, 132, "#5e3a26", "#6e4a34", "#c88b62"); for (let i = 0; i < 9; i += 1) p(m - 58 + i * 14, F - 10, 5, 2, "#0a0d18"), p(m - 57 + i * 14, F - 12, 3, 2, "#c4cadc");
    sides(s, 72, 24, (x, i) => rack(s, x, 14, i * 7, 48));
  },
  cassette: (s) => {
    const { p, m, t } = s;
    wall(s, "#2c2a22", "#38362c", "#55503e", "steel"), floor(s, "#6a604a", "#57503e", "check");
    sides(s, 28, 44, (x, i) => { p(x, 8, 40, 54, "#5a5444"); for (let y = 0; y < 6; y += 1) for (let k = 0; k < 4; k += 1) { const o = (k * 3 + y * 5 + i * 7) % 23 === 4; p(x + 1 + k * 10, 10 + y * 9, 9, 7, o ? "#0a0d18" : "#aa9a6a"), p(x + 1 + k * 10, 10 + y * 9, 9, 1, "#d8c890"), !o && p(x + 4 + k * 10, 13 + y * 9, 1, 2, "#3a3420"), !o && p(x + 6 + k * 10, 13 + y * 9, 1, 1, "#ffd23d"); } });
    // la porta tonda del caveau
    for (let y = -25; y <= 25; y += 1) { const w = Math.round(Math.sqrt(625 - y * y)); p(m - w, 35 + y, w * 2, 1, Math.abs(y) > 22 ? "#5a6480" : "#8a94ac"); const z = Math.round(Math.sqrt(Math.max(0, 400 - y * y))); if (z) p(m - z, 35 + y, z * 2, 1, y < -8 ? "#c4cadc" : "#aab4dc"); }
    const a = Math.sin(t / 2400) * 1.4; for (let k = 0; k < 6; k += 1) { const b = a + (k * Math.PI) / 3; for (let q = 3; q < 13; q += 1) p(m + Math.cos(b) * q, 35 + Math.sin(b) * q, 2, 2, "#5a6480"); p(m + Math.cos(b) * 13, 35 + Math.sin(b) * 13, 3, 3, "#ffd23d"); } p(m - 3, 32, 6, 6, "#ffd23d"), p(m - 2, 33, 4, 4, "#aa8a3c"); for (let k = 0; k < 12; k += 1) p(m + Math.cos(k * 0.5236) * 22, 35 + Math.sin(k * 0.5236) * 22, 2, 2, "#3a4668");
    lamp(s, m - 50, 0, "#ffd88a", 3), lamp(s, m + 50, 0, "#ffd88a", 3);
  },
  borsa: (s) => {
    const { p, m, t, W } = s;
    wall(s, "#101c1a", "#162624", "#28423e", "panels"), floor(s, "#3a3a44", "#eef4ff22", "carpet");
    p(m - 84, 4, 168, 9, "#05060b"); for (let i = 0; i < 20; i += 1) { const x = m - 84 + ((i * 17 - t / 38) % 170 + 170) % 170; if (x < m + 78) p(x, 6, 7, 5, i % 3 ? "#39ff88" : "#ff3355"), p(x + 9, 8, 3, 1, "#d6e4ff"); }
    p(m - 60, 16, 120, 32, "#05060b"), p(m - 60, 16, 120, 1, "#39ff88"); let y = 32; const q = rnd(11 + Math.floor(t / 700)); const base = rnd(11); for (let i = 0; i < 56; i += 1) { const d = (i < 52 ? base() : q()) * 8 - 4 + (i > 30 ? -0.5 : 0.4); y = Math.max(19, Math.min(44, y + d)); p(m - 57 + i * 2, y, 2, 1, d < 0 ? "#39ff88" : "#ff3355"), p(m - 57 + i * 2, y + 1, 2, 46 - y, d < 0 ? "#39ff8822" : "#ff335522"); }
    s.glow(m - 62, 14, 124, 36, "#39ff88");
    for (let i = 0; i < 18; i += 1) { const x = ((i * 41 + Math.floor(t / 1000)) % (W + 6)) - 3; p(x, F + 4 + ((i * 7) % 18), 3, 2, i % 3 ? "#d6e4ff" : "#ffd23d"); }
    sides(s, 4, 36, (x, i) => { desk(s, x, F + 2, 30, "#3a4668", "#1f2c4d"), crt(s, x + 3, F - 10, i % 2 ? "#39ff88" : "#ff3355", i), p(x + 19, F - 1, 4, 3, "#ff3355"), p(x + 24, F - 1, 4, 3, "#eef4ff"); });
  },
  radar: (s) => {
    const { p, m, t } = s;
    wall(s, "#0c1612", "#101e18", "#1c3a2c", "steel"), floor(s, "#16241e", "#0e1814", "steel");
    // lo schermo tondo con la linea che gira
    for (let y = -26; y <= 26; y += 1) { const w = Math.round(Math.sqrt(676 - y * y)); p(m - w - 1, 32 + y, w * 2 + 2, 1, "#3a4668"); const z = Math.round(Math.sqrt(Math.max(0, 576 - y * y))); if (z) p(m - z, 32 + y, z * 2, 1, "#06180e"); }
    for (const r of [8, 16, 23]) for (let k = 0; k < r * 6; k += 1) p(m + Math.cos((k / (r * 6)) * 6.283) * r, 32 + Math.sin((k / (r * 6)) * 6.283) * r, 1, 1, "#1a5a34"); p(m - 23, 32, 46, 1, "#1a5a34"), p(m, 9, 1, 46, "#1a5a34");
    const a = t / 900; for (let k = 0; k < 14; k += 1) for (let r = 2; r < 23; r += k ? 2 : 1) p(m + Math.cos(a - k * 0.05) * r, 32 + Math.sin(a - k * 0.05) * r, 1, 1, k ? `rgba(57,255,136,${(0.4 - k * 0.028).toFixed(2)})` : "#39ff88");
    for (const [b, r] of [[0.8, 13], [2.7, 18], [4.4, 9]] as const) { const d = (((a - b) % 6.283) + 6.283) % 6.283; if (d < 3) p(m + Math.cos(b) * r - 1, 32 + Math.sin(b) * r - 1, 3, 3, `rgba(180,255,210,${(1 - d / 3).toFixed(2)})`); }
    s.glow(m - 30, 2, 60, 60, "#39ff88");
    sides(s, 34, 40, (x, i) => { desk(s, x, F, 34, "#3a4668", "#1c2c26"), crt(s, x + 4, F - 12, "#39ff88", i), crt(s, x + 19, F - 12, "#ffb000", i + 3), p(x + 2, 12, 32, 20, "#05060b"), p(x + 2, 12, 32, 1, "#1c3a2c"); const q = rnd(i + 2); for (let k = 0; k < 26; k += 1) p(x + 4 + q() * 28, 15 + q() * 14, 2, 1, "#1a7a44"); const z = (t / 50 + i * 20) % 28; p(x + 4 + z, 28 - Math.sin((z / 28) * 3.14) * 12, 1, 1, "#ff3355"); });
    p(m - 9, F + 2, 18, 6, "#ff3355"), p(m - 7, F + 1, 14, 2, "#ff8aa0"), p(m - 10, F + 8, 20, 2, "#8a1420");
  },
  esperimenti: (s) => {
    const { p, m, t } = s;
    wall(s, "#1c2a30", "#24363e", "#3a525c", "tiles"), floor(s, "#5a6a70", "#4a585e", "check");
    // la cisterna centrale, con qualcosa che galleggia
    p(m - 13, 8, 26, 4, "#5a6480"), p(m - 13, 54, 26, 9, "#5a6480"), p(m - 13, 8, 26, 1, "#aab4dc"), p(m - 11, 12, 22, 42, "#0a4a3a"), p(m - 11, 12, 2, 42, "#7ae0c0"), p(m + 9, 12, 1, 42, "#39a08a");
    const b = Math.round(Math.sin(t / 1200) * 4); p(m - 3, 26 + b, 6, 7, "#39ff88"), p(m - 5, 29 + b, 10, 7, "#2cc870"), p(m - 1, 28 + b, 1, 1, "#05060b"), p(m + 2, 28 + b, 1, 1, "#05060b"); for (let k = 0; k < 4; k += 1) p(m - 4 + k * 3 + Math.round(Math.sin(t / 500 + k)), 36 + b, 1, 5, "#2cc870");
    for (let i = 0; i < 7; i += 1) p(m - 8 + ((i * 5) % 17), 52 - ((t / 50 + i * 9) % 38), 1, 1, "#c8ffe8"); s.glow(m - 18, 8, 36, 50, "#39ff88");
    sides(s, 18, 46, (x, i) => { p(x, F - 6, 42, 3, "#c4cadc"), p(x, F - 6, 42, 1, "#fff"), p(x + 1, F - 3, 40, 17, "#5a6a80"), p(x + 3, F, 17, 11, "#4a586e"), p(x + 22, F, 17, 11, "#4a586e"); const c = ["#ff2bd6", "#ffb000", "#2ef2ff"][i % 3]!; p(x + 6, F - 15, 2, 4, "#c4cadc"), p(x + 4, F - 11, 6, 5, `${c}cc`), p(x + 3, F - 8, 8, 2, c); for (let k = 0; k < 3; k += 1) { const z = (t / 80 + k * 6 + i * 4) % 18; p(x + 6 + Math.sin(z / 2 + k) * 2, F - 16 - z, 2, 1, `${c}${Math.max(0, 140 - Math.floor(z * 7)).toString(16).padStart(2, "0")}`); } for (let k = 0; k < 5; k += 1) p(x + 16 + k * 3, F - 13, 2, 7, "#d6f4ff66"), p(x + 16 + k * 3, F - 10 + (k % 3), 2, 4 - (k % 3), LEDS[(k + i) % 5]!); p(x + 34, F - 14, 4, 8, "#3a4058"), p(x + 33, F - 16, 3, 4, "#8a94ac"); });
    sides(s, 26, 46, (x, i) => { p(x, 12, 24, 16, "#ffb000"), p(x + 1, 13, 22, 14, "#0a0d18"), p(x + 9, 16, 6, 7, "#ffb000"), p(x + 4, 24, 16, 1, "#eef4ff"), i % 2 && p(x + 9, 16, 6, 7, "#ff3355"); });
  },
  macchine: (s) => {
    const { p, m, t, W } = s;
    wall(s, "#0a1020", "#0e162a", "#1a2744", "steel"), floor(s, "#121a2c", "#2ef2ff22", "steel");
    for (let i = -1; i < W / 21 + 1; i += 1) { const x = (m % 21) - 10 + i * 21; if (Math.abs(x + 9 - m) > 15) rack(s, x, 10, i * 5 + 40, 53); }
    p(0, 4, W, 3, "#2a3048"), p(0, 4, W, 1, "#3a4668"); for (let x = 0; x < W; x += 1) p(x, 8 + Math.round(Math.sin(x / 9) * 1.5), 1, 1, "#ff3355"), p(x, 9 + Math.round(Math.sin(x / 13 + 2) * 1.5), 1, 1, "#3d8bff");
    p(m - 12, 12, 24, 51, "#1a2340"), p(m - 12, 12, 24, 1, "#3a4668"), crt(s, m - 10, 22, "#2ef2ff", 9, true), p(m - 9, 42, 18, 3, "#8a94ac"), p(m - 7, 43, 14, 1, "#3a4058"), p(m - 8, 14, 16, 5, "#ffd23d"), p(m - 6, 16, 12, 1, "#0a0d18");
    for (let i = 0; i < 6; i += 1) { const z = (t / 70 + i * 21) % 130; p(m - 90 + ((i * 43) % 180) + z / 6, F + 8 + (i % 4) * 4, 14, 1, `rgba(200,230,255,${(0.16 - z / 1000).toFixed(3)})`); }
  },
};

/** Disegna la stanza. locked: chi è fuori la vede dal vetro, al buio. */
export function drawPlace(g: G, W: number, v: Pick<PlaceView, "dept" | "lit" | "hour" | "open" | "crew" | "day">, t: number) {
  const p = (x: number, y: number, w: number, h: number, c: string) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)));
  const s: S = { p, W, m: W >> 1, t, lit: v.lit, hour: v.hour, r: rnd(1), glow: (x, y, w, h, c) => { if (!v.lit) return; g.globalAlpha = 0.07; p(x, y, w, h, c), p(x + 2, y + 2, w - 4, h - 4, c); g.globalAlpha = 1; } };
  ROOMS[v.dept](s);
  const fact = v.day.find((d) => d.now && d.id === "fatto");
  if (v.lit) {
    // chi lavora qui e c'è davvero, più un passante senza nome; se è successo qualcosa, corrono
    const n = Math.max(1, Math.round(W / 130)) + (fact ? 3 : 0);
    for (let i = 0; i < n; i += 1) {
      const dir = i % 2 ? 1 : -1;
      const x = ((((i * 97 + (dir * t * (fact ? 34 : 7 + i)) / 1000) % (W + 24)) + W + 24) % (W + 24)) - 12;
      figure(p, x, PLACE_H - 20 - (i % 3), null, Math.floor(t / (fact ? 80 : 170) + i), dir, false, i);
    }
    v.crew.forEach((f, i) => figure(p, W * (0.16 + (0.68 * (i + 0.5)) / v.crew.length) + Math.sin(t / 4000 + i * 2) * 5, PLACE_H - 18, { face: f }, Math.abs(Math.cos(t / 4000 + i * 2)) > 0.6 ? Math.floor(t / 170) : -1, Math.cos(t / 4000 + i * 2) > 0 ? 1 : -1, false));
  } else {
    // dopo l'orario: penombra blu, e si salvano solo le spie
    p(0, 0, W, PLACE_H, "rgba(5,6,20,.52)");
    for (let i = 0; i < W / 26; i += 1) blink(t, i, 700 + (i % 4) * 230) && p((i * 53) % W, 14 + ((i * 29) % 44), 1, 1, LEDS[i % 4]!);
    const x = ((t / 38) % (W * 2.4)) - 30; // la torcia della ronda
    if (x < W + 30) for (let i = 0; i < 30; i += 2) p(x + i, 46 - i / 3, 2, 14 + i * 0.7, `rgba(255,240,200,${(0.16 - i * 0.004).toFixed(3)})`);
  }
  if (!v.open) {
    // ancora fuori: si guarda dal vetro
    p(0, 0, W, PLACE_H, "rgba(5,6,16,.5)");
    for (let y = 0; y < PLACE_H; y += 3) p(0, y, W, 1, "rgba(46,242,255,.05)");
  }
  // cornice
  p(0, PLACE_H - 1, W, 1, "#05060b");
}
