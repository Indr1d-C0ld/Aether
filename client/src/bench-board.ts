// L'apparecchio aperto sul banco: il tappetino, il guscio, il circuito con le sue piste, i pezzi, e attorno quello che
// c'era dentro (la cassetta, la fetta di pane, il coperchio firmato). Sopra, quando si accende, si muove solo quello che va.
import { grain, hash, mix, Pix, rnd, smooth, snap, tone, type C } from "./pix.ts";
import { drawPart, pad, screw, wire } from "./bench-parts.ts";
import { write, wordW } from "./towns-art.ts";
import { LEDS, PARTS, SHELLS, modelById, nodeOf, type Model, type ModelId, type UnitView, type Val } from "../../shared/bench.ts";

export const BW = 480;
export const BH = 270;
/** Il colore con cui è uscito dalla fabbrica. */
export const HUE: Record<ModelId, string> = {
  rondine: "#a85a30", passeggio: "#c8303a", girasole: "#c89a3a", polimonda: "#3a4a6a", tamburo: "#5a5e6a", cubo: "#e8752a", occhio: "#3a3e48", lampo: "#e8e0cc", nastroteca: "#7a7e86", astro: "#7a4a2a", tascabile: "#d8d4c4", robi: "#b83a3a",
  cabina: "#1e6a4a", libra: "#c8b490", valigia: "#8a8878", aghi: "#d8ceb4", conto: "#e0d8c0", bigrigio: "#8a8e94", eco: "#4a4640", bip: "#23262e", mattone: "#3e4450", mezzanotte: "#6a4428", ticchio: "#e8b828", tostino: "#c8d0d8",
};
export const eraOf = (m: Model): 0 | 1 | 2 => (m.year < 1970 ? 0 : m.year < 1980 ? 1 : 2);
const KEYS: Partial<Record<ModelId, C>> = { passeggio: "#c8ccd2", polimonda: "#f0ece0", tamburo: "#e8792a", nastroteca: "#4a4e58", tascabile: "#a83a5a", cabina: "#e8c838", libra: "#6a4a34", valigia: "#b8b4a0", aghi: "#e8e2d0", conto: "#f0eadc", eco: "#d8d0c0", mattone: "#c8ccd0", mezzanotte: "#e8dcc0" };
const GLASS: Partial<Record<ModelId, C>> = { tascabile: "#7a8a4a", tamburo: "#3a0e10", nastroteca: "#0c2a2a", conto: "#0a2420", mezzanotte: "#2a0a0c", valigia: "#2a1606", ticchio: "#e8e2cc", bip: "#8a9a70", mattone: "#1c3a1c", eco: "#3a0c0c", occhio: "#1a1e2a" };

// ------------------------------------------------------------------ il tappetino
export function mat(s: Pix, kind: string, y0 = 0, y1 = BH) {
  const w = s.w;
  for (let y = y0; y < y1; y += 1) for (let x = 0; x < w; x += 1) {
    const n = smooth(x, y, 13, 4) - 0.5;
    const g = grain(x, y, 2) - 0.5;
    let c: number;
    if (kind === "blu") c = tone("#2a4a7a", n * 0.12 + g * 0.05 + ((x + y) % 4 === 0 ? 0.03 : 0));
    else if (kind === "sughero") c = tone("#b08048", n * 0.25 + (g > 0.36 ? -0.35 : g < -0.4 ? 0.2 : 0));
    else if (kind === "nero") c = x % 40 === 0 || y % 40 === 0 ? tone("#3a3e48", 0.18) : x % 8 === 0 && y % 8 === 0 ? tone("#3a3e48", 0.1) : tone("#1e2128", n * 0.1 + g * 0.04);
    else if (kind === "rosa") c = tone((Math.hypot((x % 24) - 12, ((y + (Math.floor(x / 24) % 2) * 12) % 24) - 12) < 3 ? "#f4c8d0" : "#d87a94"), n * 0.12 + g * 0.05);
    else if (kind === "giornale") {
      const col = Math.floor(x / 62), u = x % 62, l = Math.floor(y / 5), v = y % 5;
      const head = grain(col, Math.floor(y / 45), 8) > 0.6 && y % 45 < 10;
      const pic = grain(col, Math.floor(y / 60), 9) > 0.72 && y % 60 > 20 && y % 60 < 52;
      c = tone("#d8d0b8", n * 0.1 + g * 0.04);
      if (u > 2 && u < 58) c = pic ? tone("#8a8474", smooth(x, y, 7, 5) * 0.7 - 0.35 + ((x + y) % 2) * 0.12) : head ? (y % 45 < 8 && y % 45 > 1 && (u * 7 + col) % 9 < 6 ? tone("#3a362e", 0) : c) : v < 2 && u < 46 + grain(col, l, 3) * 12 && grain(x, l, 6) > 0.26 ? tone("#8a8474", g * 0.2) : c;
    } else c = x % 20 === 0 || y % 20 === 0 ? tone("#3a7a60", 0.16) : tone("#1f5a46", n * 0.12 + g * 0.045);
    s.dot(x, y, c);
  }
  if (kind === "verde" || kind === "nero") for (let i = 0; i < 24; i += 1) write(s, i * 20 + 2, y0 + 2, String(i), kind === "nero" ? "#7a828c" : "#5aa084");
}

// ------------------------------------------------------------------ le piste
function traces(s: Pix, m: Model, c: C) {
  const t = tone(c, 0.26), d = tone(c, -0.3);
  const seg = (x0: number, y0: number, x1: number, y1: number, w: number) => { s.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, d, w); s.line(x0, y0, x1, y1, t, w); };
  const route = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    // in orizzontale, poi di sbieco, poi in verticale: come le facevano davvero
    const [dx, dy] = [x1 - x0, y1 - y0];
    const k = Math.min(Math.abs(dx), Math.abs(dy), 18);
    const mx = x1 - Math.sign(dx) * k, my = y0 + Math.sign(dy) * k;
    seg(x0, y0, mx, y0, w), seg(mx, y0, x1, my, w), seg(x1, my, x1, y1, w);
  };
  m.nodes.forEach((n, i) => n.from.forEach((f, q) => {
    const p = nodeOf(m, f)!;
    const wide = PARTS[p.kind].sig === "volt";
    if (PARTS[p.kind].sig === "moto" && PARTS[n.kind].sig === "moto") return;
    const bus = PARTS[p.kind].sig === "onda" && ["cpu", "memoria", "chip", "schermo"].includes(n.kind) && ["cpu", "memoria", "chip"].includes(p.kind);
    if (bus) for (let b = -3; b <= 3; b += 1) route(p.x + b * 4, p.y + b * 3, n.x + b * 4, n.y + b * 3, 1);
    else route(p.x + ((i * 7) % 9) - 4, p.y + ((q * 5) % 7) - 3, n.x, n.y, wide ? 4 : 2);
  }));
}
const busy = (m: Model, x: number, y: number, r: number) => m.nodes.some((n) => { const [w, h] = PARTS[n.kind].size; return Math.abs(x - n.x) < w / 2 + r && Math.abs(y - n.y) < h / 2 + r + 2; });

/** I pezzetti che non si guastano mai: resistenzine, pasticche, ponticelli, punti di prova. */
function crumbs(s: Pix, m: Model, r: () => number, keep: [number, number, number][]) {
  const b = m.board;
  const old = eraOf(m);
  let n = 0;
  const taken: [number, number][] = [];
  for (let k = 0; k < 900 && n < 62; k += 1) {
    const x = Math.round(b.x + 14 + r() * (b.w - 28)), y = Math.round(b.y + 12 + r() * (b.h - 24));
    if (busy(m, x, y, 12) || keep.some(([a, c, w]) => x > a - 16 && x < a + w + 12 && Math.abs(y - c - 3) < 15) || taken.some(([a, c]) => Math.abs(a - x) < 25 && Math.abs(c - y) < 12)) continue;
    taken.push([x, y]);
    n += 1;
    const up = r() < 0.4;
    const z = Math.floor(r() * 8);
    const ln = (a: number, c: number, w: number, h: number, col: C) => (up ? s.p(x + c, y + a, h, w, col) : s.p(x + a, y + c, w, h, col));
    if (z < 3) { // resistenzina
      pad(s, up ? x : x - 9, up ? y - 9 : y, 1), pad(s, up ? x : x + 9, up ? y + 9 : y, 1);
      ln(-8, 0, 17, 1, "#c8d0d6"), ln(-5, -2, 11, 5, tone(old === 2 ? "#d8b888" : "#8a5a34", 0)), ln(-5, -2, 11, 1, tone(old === 2 ? "#d8b888" : "#8a5a34", 0.35)), ln(-5, 2, 11, 1, "#4a2c18");
      ["#c83428", "#7a4a22", "#ecc832"].forEach((c, i) => ln(-3 + i * 3, -2, 1, 5, c));
    } else if (z === 3) { // pasticca ceramica
      s.veil(x - 3, y - 2, 11, 9, "#04060c", 0.3), s.disc(x, y, 5, 4, "#d8852a"), s.disc(x - 1, y - 1, 3, 2, "#f0b060"), write(s, x - 3, y - 2, "10", "#6a3a10");
    } else if (z === 4) { // tantalio
      s.veil(x - 2, y - 2, 8, 10, "#04060c", 0.3), s.disc(x, y, 3, 4, "#3a5ab8"), s.dot(x - 1, y - 2, "#ffffff"), s.p(x + 1, y - 3, 1, 6, "#dfe5ea");
    } else if (z === 5) { // punto di prova
      pad(s, x, y, 2), write(s, x + 6, y - 2, `TP${n % 10}`, b.silk ? "#e0e6e0" : "#e0e6e0");
    } else if (z === 6) { // ponticello
      pad(s, up ? x : x - 7, up ? y - 7 : y, 1), pad(s, up ? x : x + 7, up ? y + 7 : y, 1), ln(-7, 1, 15, 1, "#0c1018"), ln(-7, 0, 15, 1, "#dfe5ea");
    } else { // una fila di forellini
      for (let i = -2; i <= 2; i += 1) up ? pad(s, x, y + i * 5, 1) : pad(s, x + i * 5, y, 1);
    }
  }
}

// ------------------------------------------------------------------ quello che c'è attorno, uno diverso per ogni apparecchio
type Prop = (s: Pix, m: Model, c: C) => void;
const cassette = (s: Pix, x: number, y: number, c: C, label: string) => {
  s.veil(x + 4, y + 4, 74, 47, "#04060c", 0.4), s.box(x, y, 74, 47, c), s.p(x + 5, y + 4, 64, 27, "#f0ead8"), s.p(x + 5, y + 4, 64, 5, "#c8402a"), write(s, x + 9, y + 11, label, "#3a3630");
  s.p(x + 16, y + 19, 42, 10, "#1a1c22");
  for (const q of [24, 50]) s.disc(x + q, y + 24, 5, 5, "#e8e4d8"), s.disc(x + q, y + 24, 2, 2, "#1a1c22"), s.p(x + q - 5, y + 24, 3, 1, "#1a1c22"), s.p(x + q + 3, y + 24, 3, 1, "#1a1c22");
  s.p(x + 31, y + 21, 12, 6, "#5a3a24"), s.p(x + 14, y + 38, 46, 9, tone(c, -0.3)), s.disc(x + 24, y + 42, 1, 1, "#0a0b10"), s.disc(x + 50, y + 42, 1, 1, "#0a0b10");
};
const bread = (s: Pix, x: number, y: number, k = 0) => {
  for (let j = 0; j < 50; j += 1) for (let i = 0; i < 52; i += 1) {
    const top = j < 18 ? Math.hypot((i - (i < 26 ? 14 : 38)) / 15, (j - 14) / 14) : Math.abs(i - 26) / 22;
    if (top > 1) continue;
    s.dot(x + i, y + j, top > 0.88 || j > 47 ? tone("#8a4a1a", 0.1 - j * 0.004) : tone("#e8c07a", (grain(i, j) - 0.5) * 0.3 - k * Math.max(0, 0.9 - Math.hypot(i - 26, j - 26) / 30)));
  }
};
/** Il filo a molla: le spire davanti chiare, quelle dietro scure. */
const cord = (s: Pix, x0: number, y0: number, x1: number, y1: number, c: C) => { const L = Math.hypot(x1 - x0, y1 - y0), N = Math.round(L * 9); const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L]; for (const back of [true, false]) for (let i = 0; i < N; i += 1) { const k = i / N, a = k * L * 1.05; if (Math.sin(a) > 0 !== back) continue; const sw = Math.sin(k * 6.283) * 12; const u = Math.cos(a) * 6, v = Math.sin(a) * 2; const x = x0 + ux * L * k - uy * (u + sw) + ux * v, y = y0 + uy * L * k + ux * (u + sw) + uy * v; if (back) s.veil(x + 2, y + 3, 2, 2, "#04060c", 0.12); s.p(x, y, 2, 2, tone(c, back ? -0.4 : 0.22 - Math.cos(a) * 0.18)); } };
const photo = (s: Pix, x: number, y: number, w: number, h: number, f: (u: number, v: number) => C) => { s.veil(x + 3, y + 3, w, h, "#04060c", 0.4), s.p(x, y, w, h, "#f4f0e4"), s.p(x + w - 1, y, 1, h, "#b8b09c"); for (let j = 4; j < h - 12; j += 1) for (let i = 4; i < w - 4; i += 1) s.dot(x + i, y + j, f((i - 4) / (w - 8), (j - 4) / (h - 16))); };
const lid = (s: Pix, x: number, y: number, w: number, h: number, c: C) => { s.veil(x + 4, y + 4, w, h, "#04060c", 0.4), s.box(x, y, w, h, c, 0.3), s.p(x + 4, y + 4, w - 8, h - 8, tone(c, -0.45)), s.p(x + 4, y + 4, w - 8, 1, tone(c, -0.65)); for (const [a, b] of [[7, 7], [w - 8, 7], [7, h - 8], [w - 8, h - 8]] as const) s.disc(x + a, y + b, 2, 2, tone(c, 0.1)), s.dot(x + a, y + b, "#0a0b10"); };
const AROUND: Record<ModelId, Prop> = {
  rondine: (s, _m, c) => { lid(s, -14, 60, 58, 130, c); for (let i = 0; i < 12; i += 1) s.p(2 + (i % 3) * 11, 84 + Math.floor(i / 3) * 12, 7, 7, "#1a120c"); for (let i = 0; i < 24; i += 1) s.p(39, 64 + i * 5, 1, 3, "#f0d8a8"); s.p(434, 40, 30, 180, "#7a4a26"), s.p(434, 40, 2, 180, "#b87a44"); for (let i = 0; i < 30; i += 1) s.p(438, 44 + i * 6, 1, 3, "#f0d8a8"), s.p(460, 44 + i * 6, 1, 3, "#f0d8a8"); s.disc(449, 60, 5, 5, "#d8b050"), s.disc(449, 60, 3, 3, "#5a3418"); },
  passeggio: (s) => { cassette(s, 418, 40, "#3a3e48", "PER TE"), cassette(s, -30, 150, "#e8e2d0", "MARE 81"); wire(s, [[430, 130], [450, 160], [436, 200], [470, 230]], "#e8752a"); s.disc(452, 214, 13, 13, "#e8752a"), s.disc(452, 214, 9, 9, "#c85a1a"), s.disc(449, 211, 3, 3, "#ffa860"); },
  girasole: (s) => { for (const [x, y, r] of [[470, 60, 74], [6, 250, 60]] as const) for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const q = Math.hypot(i, j); if (q > r) continue; const a = Math.atan2(j, i); s.dot(x + i, y + j, q < 6 ? "#f0ead8" : q < 22 ? tone(x > 100 ? "#d8752a" : "#3a7a9a", 0.1 - (i + j) * 0.004) : tone("#16181e", (Math.floor(q) % 3 === 0 ? 0.1 : 0) + Math.max(0, Math.cos(a * 2 + 1.4) - 0.7) * 0.8)); } write(s, 455, 52, "VALZER", "#fff0d0"); },
  polimonda: (s) => { for (let k = 0; k < 5; k += 1) wire(s, [[448 + k * 6, 20 + k * 3], [456 + k * 4, 90 + k * 12], [450 + k * 7, 180], [478, 220 + k * 9]], ["#c8303a", "#e8c838", "#3a8ad0", "#3ab870", "#e8e2d0"][k]!); s.p(2, 90, 26, 80, "#f0ead8"), s.p(2, 90, 26, 1, "#ffffff"); for (let i = 0; i < 9; i += 1) s.p(6, 96 + i * 8, 12 + ((i * 7) % 8), 1, "#6a6658"); write(s, 5, 82, "SOL MIN", "#e8e2d0"); },
  tamburo: (s) => { for (let i = 0; i < 2; i += 1) { s.line(4 + i * 12, 30, 26 - i * 8, 236, "#c89a5a", 5), s.line(4 + i * 12, 30, 26 - i * 8, 236, "#e8c890", 1), s.disc(7 + i * 12, 28, 4, 5, "#d8b070"); } s.p(444, 60, 40, 70, "#f0ead8"); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 6; i += 1) s.p(448 + i * 6, 72 + j * 12, 4, 4, (i * 3 + j) % 4 === 0 ? "#c8303a" : "#c8c0a8"); write(s, 447, 63, "RITMO 7", "#3a3630"); },
  cubo: (s, _m, c) => { s.line(0, 60, 20, 246, "#c8d0d6", 3), s.line(0, 60, 20, 246, "#ffffff"), s.disc(1, 58, 3, 3, "#e8edf2"); lid(s, 454, 20, 60, 220, c); for (let i = 0; i < 22; i += 1) s.p(462, 36 + i * 9, 18, 4, "#2a1206"); },
  occhio: (s) => { cassette(s, 442, 60, "#23262e", "NEVE"), s.disc(18, 90, 26, 26, "#15171d"), s.disc(18, 90, 20, 20, "#2a2e38"), s.disc(18, 90, 14, 14, "#2a3a7a"), s.disc(12, 84, 6, 4, "#aac8ff"), s.disc(24, 97, 3, 2, "#8a5ab0"); s.p(2, 170, 30, 46, "#6a4a2a"), s.p(2, 170, 30, 1, "#a87a4a"), s.p(6, 176, 22, 34, "#543a20"); },
  lampo: (s) => { photo(s, 422, 30, 50, 60, (u, v) => (v > 0.62 ? tone("#3a7a9a", u * 0.2) : v > 0.55 ? "#e8d8a0" : tone("#8ac8e8", 0.3 - v * 0.4))), photo(s, 6, 150, 50, 60, (u, v) => (Math.hypot(u - 0.5, (v - 0.5) * 0.8) < 0.24 ? "#e8b08a" : tone("#7a4a6a", v * 0.2))), photo(s, 430, 130, 50, 60, () => "#4a5a58"); },
  nastroteca: (s) => { s.veil(450, 70, 60, 110, "#04060c", 0.4), s.box(448, 66, 60, 110, "#1e2026"), s.p(454, 74, 40, 30, "#f0ead8"), write(s, 456, 78, "FILM", "#c8402a"), write(s, 456, 86, "NON", "#3a3630"), write(s, 456, 94, "CANC", "#3a3630"); s.disc(470, 140, 14, 14, "#e8e4d8"), s.disc(470, 140, 7, 7, "#1e2026"); s.p(2, 60, 24, 110, "#2a2c33"), s.p(2, 60, 24, 1, "#5a606c"); for (let i = 0; i < 18; i += 1) s.p(5 + (i % 3) * 7, 68 + Math.floor(i / 3) * 12, 5, 5, i === 1 ? "#c8303a" : "#8a929c"); },
  astro: (s) => { for (const [x, y] of [[8, 60], [456, 150]] as const) { s.veil(x - 4, y + 4, 44, 62, "#04060c", 0.4), s.box(x - 8, y, 44, 62, "#23262e"), s.disc(x + 14, y + 34, 13, 13, "#15171d"), s.disc(x + 14, y + 34, 6, 6, "#3a3e48"), s.disc(x + 13, y + 32, 5, 5, "#5a606c"), s.disc(x, y + 9, 5, 5, "#c8303a"), s.disc(x - 1, y + 8, 2, 2, "#ff8a7a"); } wire(s, [[22, 122], [30, 160], [10, 200], [36, 262]], "#15171d"); },
  tascabile: (s) => { const cart = (x: number, y: number, c: C, w: string) => { s.veil(x + 3, y + 3, 44, 48, "#04060c", 0.4), s.box(x, y, 44, 48, "#a8aab0"), s.p(x + 5, y + 10, 34, 28, c), s.p(x + 5, y + 10, 34, 1, tone(c, 0.4)), write(s, x + 8, y + 14, w, "#ffffff"), s.disc(x + 28, y + 28, 6, 6, tone(c, 0.3)); for (let i = 0; i < 9; i += 1) s.p(x + 5 + i * 4, y + 3, 2, 4, "#7a7c84"); }; cart(20, 40, "#3a8a5a", "RANE"), cart(50, 120, "#c8503a", "TORRI"), cart(400, 60, "#3a5ab0", "PALLA"), cart(420, 150, "#8a4ab0", "NOTTE"); for (let i = 0; i < 16; i += 1) s.line(376, 40 + i * 12, 396, 46 + i * 12, "#d8d4c4", 2); },
  robi: (s, _m, c) => { for (const x of [18, 430]) { s.box(x, 60, 24, 80, c, 0.3), s.p(x + 4, 64, 3, 70, tone(c, 0.4)), s.disc(x + 12, 148, 13, 9, "#8a929a"), s.p(x + 4, 146, 16, 12, "#4a525c"); s.box(x - 4, 182, 34, 40, "#8a929a", 0.3), s.p(x, 212, 26, 8, "#23262e"); } s.p(196, 246, 88, 24, "#8a929a"), s.p(196, 246, 88, 1, "#e0e6ea"); write(s, 220, 254, "PAVAN 67", "#3a4048"); },
  cabina: (s) => { for (let i = 0; i < 12; i += 1) wire(s, [[60 + i * 4, 252], [40 + i * 5, 258], [20 + i * 3, 270]], ["#c8303a", "#e8c838", "#3ab870", "#e8e2d0", "#3a8ad0", "#e8752a"][i % 6]!); for (let i = 0; i < 4; i += 1) s.disc(464 + (i % 2) * 9, 200 + i * 13, 6, 6, "#c89a34"), s.disc(463 + (i % 2) * 9, 199 + i * 13, 4, 4, "#ecc860"); },
  libra: (s) => { s.veil(458, 40, 40, 70, "#04060c", 0.4), s.p(456, 36, 40, 70, "#f4f0e0"); for (let i = 0; i < 11; i += 1) write(s, 459, 40 + i * 6, `${(i + 1) * 10} GOTO`, "#5a6a5a"); s.p(0, 60, 24, 120, "#f4f0e0"); for (let i = 0; i < 26; i += 1) s.p(2, 64 + i * 4, 8 + ((i * 11) % 13), 1, "#7a7668"); write(s, 2, 52, "CAP. 17", "#e8e2d0"); },
  valigia: (s) => { s.box(456, 40, 30, 190, "#8a8878", 0.3); for (let i = 0; i < 20; i += 1) s.p(460, 50 + i * 9, 16, 4, "#4a4840"); for (const [x, y] of [[-20, 60], [-16, 140]] as const) s.veil(x + 3, y + 3, 42, 42, "#04060c", 0.4), s.box(x, y, 42, 42, "#23262e"), s.p(x + 26, y + 2, 12, 14, "#c8d0d6"), s.p(x + 22, y + 22, 18, 18, "#f0ead8"); },
  aghi: (s) => { for (let k = 0; k < 2; k += 1) { const x = k ? 446 : -8; for (let j = 0; j < 270; j += 1) { s.p(x, j, 42, 1, Math.floor(j / 12) % 2 ? "#e8f0e4" : "#f6f6ee"); } for (let i = 0; i < 24; i += 1) s.disc(x + (k ? 5 : 36), 6 + i * 12, 1, 1, "#3a4a40"); for (let i = 0; i < 40; i += 1) s.p(x + (k ? 12 : 10), 8 + i * 6, 10 + ((i * 13) % 14), 1, "#6a6e78"); } },
  conto: (s) => { s.veil(16, 60, 50, 130, "#04060c", 0.4), s.p(12, 56, 50, 130, "#f6f2e4"); for (let i = 0; i < 15; i += 1) write(s, 30, 62 + i * 8, `${(i * 317 + 128) % 9000}`.padStart(4, " "), i === 14 ? "#c8303a" : "#5a5648"), s.p(18, 64 + i * 8, 3, 1, "#8a8474"); s.line(28, 171, 56, 171, "#5a5648"); s.p(418, 70, 40, 90, "#6a2a2a"), s.p(418, 70, 3, 90, "#a84a4a"), s.p(424, 76, 28, 20, "#e8d8a8"), write(s, 426, 83, "SPESE", "#5a2a1a"); },
  bigrigio: (s, _m, c) => { s.veil(14, 44, 40, 190, "#04060c", 0.4); s.box(20, 60, 26, 150, c, 0.3); s.disc(33, 52, 21, 20, c), s.disc(33, 222, 21, 20, c), s.disc(29, 48, 14, 12, tone(c, 0.2)), s.disc(29, 218, 14, 12, tone(c, 0.2)); for (let i = 0; i < 19; i += 1) s.disc(33 + Math.cos(i) * (i % 3) * 4, 222 + Math.sin(i) * (i % 3) * 4, 1, 1, "#2a2c33"), i < 9 && s.disc(33 + Math.cos(i * 0.8) * 7, 52 + Math.sin(i * 0.8) * 7, 1, 1, "#2a2c33"); cord(s, 410, 60, 470, 230, "#5a5e66"); },
  eco: (s) => { cassette(s, -26, 40, "#23262e", "SALUTI"), cassette(s, 434, 150, "#c8c0b0", "MSG 7"); s.p(6, 130, 36, 40, "#ecd860"), s.p(6, 130, 36, 6, "#d8c040"), write(s, 10, 140, "NON", "#5a4a10"), write(s, 10, 148, "CANC!", "#5a4a10"); },
  bip: (s) => { s.p(20, 60, 60, 44, "#f4f0e0"), s.veil(20, 104, 60, 3, "#04060c", 0.3); for (let i = 0; i < 4; i += 1) write(s, 26, 66 + i * 9, `06-${(i * 7919 + 3127) % 90000}`, "#3a5a8a"); s.disc(420, 150, 26, 26, "#23262e"), s.disc(420, 150, 19, 19, "#1f5a46"), s.p(390, 60, 60, 20, "#2a1c14"), s.p(390, 60, 60, 1, "#6a4a34"); for (let i = 0; i < 4; i += 1) s.disc(400 + i * 13, 70, 2, 2, "#0a0806"); },
  mattone: (s) => { s.box(34, 40, 40, 190, "#2a2e36", 0.3), s.p(40, 50, 28, 60, "#1a1c22"); for (let i = 0; i < 10; i += 1) s.p(42, 54 + i * 6, 24, 2, "#4a505c"); write(s, 42, 130, "NI-CD", "#c8ccd2"), write(s, 42, 140, "8 ETTI", "#e8752a"); s.line(412, 20, 440, 250, "#15171d", 7), s.line(412, 20, 440, 250, "#4a505c", 1); },
  mezzanotte: (s, _m, c) => { lid(s, 420, 60, 90, 140, c); for (let i = 0; i < 9; i += 1) s.p(430, 80 + i * 10, 40, 4, "#1a100a"); s.p(0, 60, 54, 60, "#3a4a7a"); for (let j = 0; j < 60; j += 1) for (let i = 0; i < 54; i += 1) if ((i + j) % 14 < 2 || (i - j + 90) % 14 < 2) s.dot(i, 60 + j, "#6a80b8"); s.disc(24, 160, 14, 14, "#e8e2d0"), s.disc(24, 160, 11, 11, "#8a5a34"), s.disc(20, 156, 4, 3, "#c89a64"); },
  ticchio: (s) => { for (const [x, y, r, c] of [[30, 90, 20, "#7a7e78"], [44, 150, 14, "#8a7a6a"], [440, 80, 24, "#6a7078"], [430, 170, 15, "#9a8a70"]] as const) for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const q = Math.hypot(i, j * 1.25) / r + (smooth(x + i, y + j, 6, 3) - 0.5) * 0.4; if (q < 0.92) s.dot(x + i, y + j, tone(c, 0.2 - ((i + j) / r) * 0.28 + (grain(i, j, r) - 0.5) * 0.18)); else if (i > 0 && j > 0 && q < 1.08) s.veil(x + i, y + j, 1, 1, "#04060c", 0.35); } write(s, 420, 104, "N.4 +", "#f0ead8"); },
  tostino: (s) => { s.veil(16, 60, 54, 52, "#04060c", 0.36), bread(s, 12, 56), s.veil(414, 100, 54, 52, "#04060c", 0.36), bread(s, 410, 96, 0.8); for (let i = 0; i < 70; i += 1) s.p(14 + grain(i, 1) * 56, 120 + grain(i, 2) * 80, 1 + (i % 4 === 0 ? 1 : 0), 1, i % 2 ? "#c89a5a" : "#7a4a1a"), s.p(410 + grain(i, 3) * 56, 150 + grain(i, 4) * 60, 1, 1, "#a87a3a"); },
};

export type BoardView = Pick<UnitView, "model" | "signs" | "seen" | "done" | "mods" | "shell" | "sticker" | "gem" | "id">;
/** Disegna la parte ferma: serve rifarla solo quando cambia qualcosa sul circuito. */
export function paintBoard(s: Pix, u: BoardView, setup: { tappeto: string; lume?: string }) {
  const m = modelById.get(u.model)!;
  const b = m.board;
  const old = eraOf(m);
  const r = rnd(hash(m.id) + 5);
  s.live = false;
  s.self = 0;
  s.ambient("#ccd2e8", 0.7, "#b4bad4", 0.62);
  mat(s, setup.tappeto);
  const shell = SHELLS[u.shell]?.c || HUE[m.id]!;
  AROUND[m.id]!(s, m, shell);
  // il guscio di sotto
  for (let k = 0; k < 6; k += 1) s.veil(b.x - 9 + k, b.y - 8 + k + 2, b.w + 20, b.h + 18, "#04060c", 0.12);
  s.box(b.x - 9, b.y - 9, b.w + 18, b.h + 18, shell, 0.34);
  s.p(b.x - 7, b.y - 7, b.w + 14, 1, tone(shell, 0.2)), s.p(b.x - 4, b.y - 4, b.w + 8, b.h + 8, tone(shell, -0.5)), s.p(b.x - 4, b.y - 4, b.w + 8, 1, tone(shell, -0.72));
  for (let i = 0; i < 9; i += 1) s.p(b.x - 7, b.y + 14 + i * Math.floor(b.h / 9), 2, 6, tone(shell, -0.22)), s.p(b.x + b.w + 5, b.y + 14 + i * Math.floor(b.h / 9), 2, 6, tone(shell, -0.4));
  // la basetta
  for (let j = 0; j < b.h; j += 1) for (let i = 0; i < b.w; i += 1) {
    const [x, y] = [b.x + i, b.y + j];
    if ((i < 3 || i >= b.w - 3) && (j < 3 || j >= b.h - 3) && Math.min(i, b.w - 1 - i) + Math.min(j, b.h - 1 - j) < 3) continue;
    const weave = old === 2 ? ((x + y) % 4 === 0 ? 0.03 : 0) + (x % 4 === 0 ? -0.02 : 0) : (smooth(x, y * 4, 9, 7) - 0.5) * 0.16;
    s.dot(x, y, tone(b.c, weave + (grain(x, y, 3) - 0.5) * 0.05 - (i + j) / (b.w + b.h) * 0.12));
  }
  s.p(b.x + 3, b.y, b.w - 6, 1, tone(b.c, 0.4)), s.p(b.x, b.y + 3, 1, b.h - 6, tone(b.c, 0.25)), s.p(b.x + 3, b.y + b.h - 1, b.w - 6, 1, tone(b.c, -0.5));
  // massa: una griglia di rame lungo i bordi
  if (old > 0) for (let i = 0; i < b.w - 16; i += 1) for (const j of [6, 7, b.h - 8, b.h - 7]) if (!busy(m, b.x + 8 + i, b.y + j, 1)) s.dot(b.x + 8 + i, b.y + j, tone(b.c, 0.2));
  traces(s, m, b.c);
  const ink = old === 0 ? "#3a2412" : "#e4ebe2";
  // la serigrafia: il contorno e la sigla di ogni pezzo
  const PRE: Record<string, string> = { resistenza: "R", elettro: "C", chip: "IC", cpu: "IC", memoria: "IC", transistor: "Q", diodo: "D", fusibile: "F", interruttore: "SW", trasfo: "T", bobina: "L", quarzo: "X", pot: "VR", rele: "K", connettore: "J", motore: "M", altoparlante: "SP", lampada: "LP", valvola: "V", regolatore: "U", sensore: "S", testina: "H" };
  m.nodes.forEach((n, i) => {
    const [w, h] = PARTS[n.kind].size;
    const [x0, y0, x1, y1] = [n.x - w / 2 - 4, n.y - h / 2 - 5, n.x + w / 2 + 3, n.y + h / 2 + 4];
    for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const) if (cy > b.y + 2 && cy < b.y + b.h - 2 && cx > b.x + 2 && cx < b.x + b.w - 2) for (let q = 0; q < 6; q += 1) s.dot(cx + q * dx, cy, ink), s.dot(cx, cy + q * dy, ink);
    const t = `${PRE[n.kind] ?? "Z"}${i + 1}`;
    const ty = y0 - 6 > b.y + 3 ? y0 - 6 : y1 + 2;
    if (ty + 5 < b.y + b.h - 1) write(s, Math.min(b.x + b.w - wordW(t) - 4, Math.max(b.x + 4, x0)), ty, t, ink);
  });
  const spots: [number, number][] = [];
  for (let y = b.y + 9; y < b.y + b.h - 12; y += 5) for (let x = b.x + 14; x < b.x + b.w - 60; x += 7) if (!busy(m, x + 24, y + 4, 25 - 6) && !busy(m, x + 4, y + 2, 5) && !busy(m, x + 46, y + 2, 5)) spots.push([x, y]);
  const wide = wordW(b.silk);
  const at = spots[Math.floor(r() * spots.length)];
  if (at) {
    const back = u.gem === "errore";
    s.p(at[0] - 2, at[1] - 2, wide + 4, 9, tone(b.c, -0.1));
    if (back) { const t = new Pix(wide + 1, 6); write(t, 0, 0, b.silk, "#ffffff"); for (let j = 0; j < 5; j += 1) for (let i = 0; i <= wide; i += 1) if (t.a[j * (wide + 1) + i]) s.dot(at[0] + wide - 1 - i, at[1] + j, ink); } else write(s, at[0], at[1], b.silk, ink);
  }
  const seal = spots.filter((q) => !at || Math.abs(q[1] - at[1]) > 16 || Math.abs(q[0] - at[0]) > wide + 20)[Math.floor(r() * 40)];
  if (seal) s.disc(seal[0] + 6, seal[1] + 4, 7, 6, u.gem === "oro" ? "#e8c040" : "#d8d0b8"), s.ring(seal[0] + 6, seal[1] + 4, 6, 5, "#c8402a"), write(s, seal[0] + 3, seal[1] + 2, u.gem === "prova" ? "03" : "OK", "#c8402a");
  crumbs(s, m, r, [...(at ? [[at[0], at[1], wide] as [number, number, number]] : []), ...(seal ? [[seal[0], seal[1], 12] as [number, number, number]] : [])]);
  // le viti agli angoli, il marchio, il collaudo
  for (const [x, y] of [[b.x + 7, b.y + 7], [b.x + b.w - 8, b.y + 7], [b.x + 7, b.y + b.h - 8], [b.x + b.w - 8, b.y + b.h - 8]] as const) if (!busy(m, x, y, 3)) screw(s, x, y, 4, x * 0.3 + y);
  // i pezzi, dal fondo verso di noi
  const done = new Set(u.done.filter((d) => d.fix === "cambia").map((d) => d.node));
  for (const n of [...m.nodes].sort((p, q) => p.y - q.y)) drawPart(s, n.kind, n.x, n.y, { seed: hash(`${m.id}.${n.id}`) % 997, old, f: u.signs[n.id]?.f ?? null, fresh: done.has(n.id), id: n.id, c: n.kind === "tasti" ? KEYS[m.id] : n.kind === "schermo" ? GLASS[m.id] : undefined });
  // i cavi che escono dai pezzi grossi
  for (const n of m.nodes) for (const f of n.from) { const p = nodeOf(m, f)!; if (["altoparlante", "motore", "campana", "tubo"].includes(n.kind) && PARTS[p.kind].sig !== "moto") { const [w] = PARTS[n.kind].size; const side = p.x < n.x ? -1 : 1; const [x1, y1] = [n.x + side * w * 0.42, n.y + 6]; const [x0, y0] = [p.x + (p.x < n.x ? 1 : -1) * PARTS[p.kind].size[0] * 0.4, p.y]; for (const [k, c] of [["#c8303a", 0], ["#22252c", 5]].map(([a, q]) => [q, a] as [number, string])) wire(s, [[x0, y0 + k], [(x0 + x1) / 2, (y0 + y1) / 2 + 9 + k], [x1, y1 + k]], c); } }
  // le modifiche: una scheda figlia con i suoi due fili
  u.mods.forEach((id, i) => { const [x, y] = [b.x + b.w - 46 - i * 48, b.y - 7]; s.veil(x + 2, y + 2, 40, 13, "#04060c", 0.4), s.box(x, y, 40, 13, "#5a2a6a", 0.3), s.p(x + 4, y + 4, 14, 6, "#1c1e24"), s.disc(x + 26, y + 6, 2, 2, "#ff9a3a"), s.dot(x + 25, y + 5, "#ffffff"), pad(s, x + 34, y + 6, 1), write(s, x + 5, y + 4, id.slice(0, 3).toUpperCase(), "#c8ccd2"); });
  // la luce del banco
  const warm = setup.lume === "tubo" ? "#dfeaff" : setup.lume === "verde" ? "#f4ecc0" : "#ffe6bc";
  s.lamp(180, 70, 420, warm, 0.62, 0.8), s.lamp(330, 200, 330, warm, 0.36, 0.8);
  s.develop(5);
}

// ------------------------------------------------------------------ quello che si muove
export type BoardLive = {
  sel: string | null; tool: "lente" | "tester" | "mano" | "oscillo" | "termo" | "ferro" | null; /** dove passa la lente, in punti */ at: [number, number] | null;
  /** l'ultima prova: che cosa arriva a ogni uscita; null se è spento */ on: Record<string, Val> | null; hot: string[] | null; led: string; /** quanto scalda la punta, 0-100 */ heat: number | null; still?: boolean;
};
const THERM: [number, number][] = [[0, 0x10083a], [0.25, 0x5a1a8a], [0.45, 0xc83a6a], [0.65, 0xf08a2a], [0.85, 0xf8e05a], [1, 0xffffff]];
const therm = (k: number) => { let i = 0; while (i < THERM.length - 2 && THERM[i + 1]![0] < k) i += 1; const [a, b] = [THERM[i]!, THERM[i + 1]!]; return mix(a[1], b[1], Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0])))); };
const DIGIT = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
function seven(s: Pix, x: number, y: number, n: number, c: C, w = 7, h = 13) { const g = DIGIT[n]!; const hh = (h - 1) / 2; if (g[0] === "1") s.g(x + 1, y, w - 2, 1, c); if (g[1] === "1") s.g(x, y + 1, 1, hh - 1, c); if (g[2] === "1") s.g(x + w - 1, y + 1, 1, hh - 1, c); if (g[3] === "1") s.g(x + 1, y + hh, w - 2, 1, c); if (g[4] === "1") s.g(x, y + hh + 1, 1, hh - 1, c); if (g[5] === "1") s.g(x + w - 1, y + hh + 1, 1, hh - 1, c); if (g[6] === "1") s.g(x + 1, y + h - 1, w - 2, 1, c); }
/** Che cosa mostra lo schermo di ogni apparecchio, quando va. */
function face(s: Pix, id: ModelId, x0: number, y0: number, w: number, h: number, t: number, v: Val) {
  const dim = v === 1 ? 0.45 : 1;
  const G = (x: number, y: number, a: number, b: number, c: C) => s.g(x0 + x + (v === 1.25 ? Math.round(y * 0.16) : 0), y0 + y, a, b, tone(c, dim < 1 ? -0.5 : 0));
  const D = (x: number, y: number, n: number, c: C) => seven(s, x0 + x + (v === 1.25 ? 3 : 0), y0 + y, n, tone(c, dim < 1 ? -0.5 : 0), 9, 19);
  const sec = Math.floor(t / 1000);
  if (id === "nastroteca") { const on = Math.floor(t / 600) % 2; [1, 2, 0, 0].forEach((n, i) => D(14 + i * 14 + (i > 1 ? 6 : 0), 10, n, "#4af0e0")); if (on) G(43, 15, 2, 2, "#4af0e0"), G(43, 23, 2, 2, "#4af0e0"); }
  else if (id === "mezzanotte") { [0, 6, 4, 1].forEach((n, i) => D(14 + i * 14 + (i > 1 ? 6 : 0), 10, n, "#ff4a3a")); if (Math.floor(t / 500) % 2) G(43, 15, 2, 2, "#ff4a3a"), G(43, 23, 2, 2, "#ff4a3a"); }
  else if (id === "conto") { [...String(1705)].forEach((n, i) => D(12 + i * 16, 10, +n, "#5affb0")); G(8, 33, 66, 1, "#1a6a4a"); }
  else if (id === "tamburo") { for (let i = 0; i < 16; i += 1) G(6 + (i % 8) * 9, 8 + Math.floor(i / 8) * 13, 7, 9, i === Math.floor(t / 130) % 16 ? "#ffd84a" : (i * 5) % 4 === 0 ? "#ff4a3a" : "#5a1a1a"); }
  else if (id === "eco") { D(22, 10, Math.floor(t / 900) % 2 ? 1 : 1, "#ff5a4a"), D(38, 10, 1, "#ff5a4a"); G(58, 14, 12, 2, "#ff5a4a"), G(58, 20, 12, 2, "#8a2a22"); }
  else if (id === "tascabile") { for (let i = 0; i < 9; i += 1) s.g(x0 + 5 + i * 9, y0 + 30, 7, 5, i % 4 === 2 ? "#6a7a3a" : "#2a3a1c"); const j = Math.abs(Math.sin(t / 260)) * 12; s.g(x0 + 14 + ((t / 40) % 56), y0 + 24 - j, 6, 6, "#1c2a14"); s.g(x0 + 58, y0 + 8, 14, 3, "#4a5a2a"); }
  else if (id === "bip") { [...`${(sec % 7) + 1}${(sec * 3) % 10}${(sec * 7) % 10}4`].forEach((n, i) => seven(s, x0 + 12 + i * 14, y0 + 11, +n, "#1c2418", 8, 15)); }
  else if (id === "mattone") { [...`${200 + (sec % 9)}`].forEach((n, i) => D(20 + i * 15, 10, +n, "#7aff5a")); for (let i = 0; i < 4; i += 1) G(6, 30 - i * 5, 3 + i * 2, 3, "#7aff5a"); }
  else if (id === "valigia") { for (let j = 0; j < 7; j += 1) G(4, 3 + j * 5, 10 + ((j * 23) % 50), 2, j === 6 ? "#ffd080" : "#ff9a2a"); if (Math.floor(t / 500) % 2) G(20, 33, 5, 3, "#ffb84a"); }
  else if (id === "ticchio") { const a = -2.3 + Math.abs(Math.sin(t / 340)) * 0.5 + (v === 2 ? 0.4 : 0); for (let i = 0; i < 11; i += 1) { const z = -2.5 + i * 0.187; s.g(x0 + w / 2 + Math.cos(z) * 28, y0 + h + 2 + Math.sin(z) * 28, 1, 3, i > 7 ? "#c8303a" : "#3a3630"); } for (let q = 6; q < 27; q += 1) s.g(x0 + w / 2 + Math.cos(a) * q, y0 + h + 2 + Math.sin(a) * q, 1, 1, "#c8303a"); }
  else { for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) s.g(x0 + i, y0 + j, 2, 2, tone(j > h * 0.62 ? "#3a6a4a" : "#6aa8d8", 0.2 - j / h * 0.3 + (grain(i, j, sec) - 0.5) * 0.1 - (1 - dim) * 0.5)); G(Math.floor(w * 0.3), Math.floor(h * 0.4), 14, 16, "#c86a4a"); G(w - 26, h - 9, 20, 5, "#ffe08a"); }
}
function telly(s: Pix, x: number, y: number, t: number, v: Val) {
  const [w, h] = [96, 62];
  const bars = ["#e8e8e0", "#e8d83a", "#3ad8d8", "#3ac83a", "#d83ad8", "#d83a3a", "#3a4ad8"];
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    const u = (i - w / 2) / (w / 2), z = (j - h / 2) / (h / 2);
    if (Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(z), 5) > 0.92) continue;
    const ii = v === 1.25 ? (i + Math.round(Math.sin(j / 7 + t / 200) * 9) + j) % w : i;
    const n = grain(i, j, Math.floor(t / 60) % 97);
    const c = v === 1 ? tone("#8a9098", (n - 0.5) * 1.3 - 0.35) : j > h * 0.76 ? tone("#1a1c22", n * 0.1) : tone(bars[Math.floor((((ii % w) + w) % w) / (w / 7))] ?? "#ffffff", (j % 2 ? -0.24 : 0) - Math.hypot(u, z) * 0.2);
    s.g(x - w / 2 + i, y - h / 2 + j, 1, 1, c);
  }
  if (v === 2 && t % 5000 > 3200) s.g(x - 22, y + 14, 44, 9, "#10121a"), writeG(s, x - 18, y + 16, "TELLURIA", "#ffe08a");
}
const writeG = (s: Pix, x: number, y: number, w: string, c: C) => { const o = s.self; s.self = 255; write(s, x, y, w, c); s.self = o; };

/** Sopra la parte ferma: la spia, i motori che girano, la lente, i puntali, il calore. */
export function liveBoard(s: Pix, m: Model, o: BoardLive, t: number) {
  s.begin();
  const T = o.still ? 700 : t;
  const led = LEDS[o.led]?.c ?? "#ffb030";
  if (o.on) for (const n of m.nodes) {
    let v = o.on[n.id] ?? 0;
    const flick = v === 1.5;
    if (flick) v = Math.floor(T / 240) % 5 < 2 ? 0 : 2;
    if (!v) continue;
    const [w, h] = PARTS[n.kind].size;
    if (n.kind === "lampada") { const c = m.id === "polimonda" || m.id === "aghi" ? led : "#ffc860"; const k = v === 1 ? 0.35 : 1; for (let j = -26; j <= 26; j += 1) for (let i = -26; i <= 26; i += 1) { const d = Math.hypot(i, j) / 26; if (d < 1) s.beam(n.x + i, n.y - 5 + j, c, (1 - d) * (1 - d) * 0.8 * k); } s.g(n.x - 2, n.y - 8, 5, 4, "#fff4d0"); }
    else if (n.kind === "motore") { const a = v === 1 ? T / 260 : T / 60; for (let q = 0; q < 3; q += 1) for (let i = 3; i < 12; i += 1) s.dot(n.x + Math.cos(a + q * 2.094) * i, n.y + Math.sin(a + q * 2.094) * i, i < 5 ? "#8a6a20" : "#eef2f6"); }
    else if (n.kind === "ingranaggio") { const a = (v === 1 ? T / 900 : T / 240) * (n.x % 2 ? 1 : -1); for (let q = 0; q < 16; q += 1) { const z = a + (q / 16) * 6.283; s.dot(n.x + Math.cos(z) * 18, n.y + Math.sin(z) * 18, "#fff6dc"), s.dot(n.x + Math.cos(z + 0.2) * 18, n.y + Math.sin(z + 0.2) * 18, "#5a4a24"); } }
    else if (n.kind === "cinghia") { for (let q = 0; q < 7; q += 1) { const k = ((T / (v === 1 ? 1500 : 420) + q / 7) % 1) * (w - 28); s.p(n.x - w / 2 + 14 + k, n.y - 13 + (k / (w - 28)) * 3, 3, 1, "#a8a4ac"), s.p(n.x + w / 2 - 14 - k, n.y + 11 + (k / (w - 28)) * 2, 3, 1, "#a8a4ac"); } }
    else if (n.kind === "altoparlante") { for (let q = 0; q < 3; q += 1) { const k = ((T / 900 + q / 3) % 1) * 1; const rr = 14 + k * 30; for (let i = 0; i < 70; i += 1) { const a = (i / 70) * 6.283; s.beam(n.x + Math.cos(a) * rr, n.y + Math.sin(a) * rr, led, (1 - k) * (v === 1 ? 0.18 : 0.6)); } } }
    else if (n.kind === "campana") { const k = Math.floor(T / 70) % 2 ? 4 : -4; s.p(n.x + k - 1, n.y + 4, 3, 12, "#dfe5ea"); for (let i = 0; i < 6; i += 1) s.g(n.x + (i < 3 ? -34 : 32), n.y - 12 + (i % 3) * 10, 4, 1, "#ffe08a"); }
    else if (n.kind === "tubo") telly(s, n.x, n.y, T, v);
    else if (n.kind === "schermo") face(s, m.id, n.x - w / 2 + 5, n.y - h / 2 + 5, w - 10, h - 12, T, v);
    else if (n.kind === "valvola") { for (let j = -16; j <= 16; j += 1) for (let i = -16; i <= 16; i += 1) { const d = Math.hypot(i, j) / 16; if (d < 1) s.beam(n.x + i, n.y + j, "#ff8a3a", (1 - d) * 0.7 * (v === 1 ? 0.4 : 1)); } }
    else if (n.kind === "bobina" && m.id === "tostino") { for (let i = -w / 2; i < w / 2; i += 1) s.beam(n.x + i, n.y, "#ff5a1a", 0.8), s.beam(n.x + i, n.y + 1, "#ff5a1a", 0.6); }
    else if (n.kind === "resistenza" && m.id === "tostino") { for (let j = -14; j <= 14; j += 1) for (let i = -30; i <= 30; i += 1) { const d = Math.hypot(i / 30, j / 14); if (d < 1) s.beam(n.x + i, n.y + j, "#ff5a1a", (1 - d) * (0.8 + Math.sin(T / 300) * 0.1)); } }
    else if (m.outs.some((q) => q.node === n.id)) { s.g(n.x - 2, n.y - h / 2 - 5, 4, 3, led), s.g(n.x - 1, n.y - h / 2 - 5, 1, 1, "#ffffff"); for (let j = -9; j <= 9; j += 1) for (let i = -9; i <= 9; i += 1) { const d = Math.hypot(i, j) / 9; if (d < 1) s.beam(n.x + i, n.y - h / 2 - 4 + j, led, (1 - d) * 0.45); } }
  }
  // la termocamera ricolora tutto
  if (o.hot && o.tool === "termo") {
    const spots = o.hot.map((id) => nodeOf(m, id)!);
    for (let y = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1) {
      const i = y * s.w + x;
      const c = s.out[i]!;
      let k = (((c >> 16) + ((c >> 8) & 255) + (c & 255)) / 765) * 0.34;
      for (const n of spots) { const d = Math.hypot(x - n.x, y - n.y); if (d < 60) k += (1 - d / 60) ** 2 * (0.95 + Math.sin(T / 400) * 0.05); }
      const z = therm(Math.min(1, k));
      s.out[i] = snap(z >> 16, (z >> 8) & 255, z & 255);
    }
    s.p(462, 40, 8, 190, "#0a0b10");
    for (let j = 0; j < 186; j += 1) s.g(463, 42 + j, 6, 1, therm(1 - j / 186));
  }
  const n = o.sel ? nodeOf(m, o.sel) : null;
  if (n) {
    const [w, h] = PARTS[n.kind].size;
    const g = o.still ? 0 : Math.round(Math.sin(t / 260) + 1);
    const [x0, y0, x1, y1] = [n.x - w / 2 - 5 - g, n.y - h / 2 - 5 - g, n.x + w / 2 + 4 + g, n.y + h / 2 + 4 + g];
    for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const) for (let q = 0; q < 9; q += 1) { const c = q === 0 ? "#ffffff" : "#ffd84a"; s.g(cx + q * dx, cy, 1, 1, c), s.g(cx, cy + q * dy, 1, 1, c), s.g(cx + q * dx, cy + dy, 1, 1, "#7a5a10"), s.g(cx + dx, cy + q * dy, 1, 1, "#7a5a10"); }
  }
  s.self = 255; // gli attrezzi stanno sopra la luce del banco
  if (o.at && o.tool === "lente") loupe(s, o.at[0], o.at[1]);
  else if (n && (o.tool === "tester" || o.tool === "oscillo")) {
    const [w] = PARTS[n.kind].size;
    const tip = (x: number, y: number, c: C, k: number) => { s.line(x, y, x + 12 * k, y - 16, "#dfe5ea", 1), s.line(x + 12 * k, y - 16, x + 36 * k, y - 50, c, 5), s.line(x + 12 * k, y - 16, x + 36 * k, y - 50, tone(c, 0.4), 1), s.g(x, y, 1, 1, "#ffffff"); };
    tip(n.x + w / 2 - 4, n.y, "#c8303a", 1), tip(n.x - w / 2 + 4, n.y + 2, "#23262e", -1);
  } else if (n && o.tool === "ferro" && o.heat !== null) {
    const [w, h] = PARTS[n.kind].size;
    const [x, y] = [n.x + w / 2 - 6, n.y + h / 2];
    const k = Math.min(1, o.heat / 100);
    for (let j = -22; j <= 22; j += 1) for (let i = -22; i <= 22; i += 1) { const d = Math.hypot(i, j) / 22; if (d < 1) s.beam(x + i, y + j, "#ff9a3a", (1 - d) * k); }
    s.line(x, y, x + 14, y - 12, tone(mix("#c8d0d6", "#ff8a3a", k), 0.1), 2), s.line(x + 14, y - 12, x + 26, y - 23, "#8a929a", 4), s.line(x + 24, y - 22, x + 66, y - 58, "#8a3a10", 10), s.line(x + 25, y - 22, x + 66, y - 58, "#d8642a", 7), s.line(x + 26, y - 23, x + 66, y - 59, "#ffa868", 1), s.line(x + 23, y - 24, x + 28, y - 18, "#3a3e48", 4);
    s.disc(x, y, 1 + Math.round(k * 3), 1 + Math.round(k * 2), k > 0.9 ? "#5a4a3a" : "#e8eef2"), s.g(x - 1, y - 1, 1, 1, "#ffffff");
    for (let q = 0; q < 7; q += 1) { const z = ((t / 1400 + q / 7) % 1); s.fogDisc(x + Math.sin(t / 300 + q * 2) * 4 * z, y - z * 46, 2 + z * 6, k > 0.95 ? "#3a3634" : "#c8ccd4", (1 - z) * 0.5 * k); }
  }
  s.self = 0;
}
/** La lente: un tondo che ingrandisce due volte, con l'ottone attorno e il riflesso. */
function loupe(s: Pix, cx: number, cy: number) {
  const R = 34;
  cx = Math.round(Math.max(20, Math.min(s.w - 20, cx))), (cy = Math.round(Math.max(20, Math.min(s.h - 20, cy))));
  const src = s.out.slice();
  for (let j = -R - 4; j <= R + 4; j += 1) for (let i = -R - 4; i <= R + 4; i += 1) {
    const [x, y] = [cx + i, cy + j];
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) continue;
    const q = Math.hypot(i, j);
    const o = y * s.w + x;
    if (q <= R) { const k = 0.5 + (q / R) ** 3 * 0.22; const c = src[Math.max(0, Math.min(s.h - 1, Math.round(cy + j * k))) * s.w + Math.max(0, Math.min(s.w - 1, Math.round(cx + i * k)))]!; const g = i + j < -R * 0.9 && i + j > -R * 1.12 ? 34 : 6; s.out[o] = snap((c >> 16) + g, ((c >> 8) & 255) + g, (c & 255) + g); }
    else if (q <= R + 4) { const c = tone("#c89a3a", q > R + 3 ? -0.4 : 0.15 - ((i + j) / (R * 2)) * 0.6); s.out[o] = snap(c >> 16, (c >> 8) & 255, c & 255); }
  }
  s.line(cx + 27, cy + 27, cx + 58, cy + 58, "#5a2a1a", 8), s.line(cx + 27, cy + 27, cx + 58, cy + 58, "#a85a3a", 2);
}
export const drawBoard = { paintBoard, liveBoard };
