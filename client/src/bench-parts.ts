// I pezzi sul circuito, uno per uno, visti da sopra con la luce in alto a sinistra: trentun generi, tre epoche (radio di legno,
// plastica arancione, primi computer), e il segno che ogni guasto lascia quando la lente ci passa sopra.
import { grain, mix, rnd, tone, type C, type Pix } from "./pix.ts";
import { write, wordW } from "./towns-art.ts";
import { PARTS, type Fault, type PartKind } from "../../shared/bench.ts";

/** old: 0 anni Sessanta, 1 anni Settanta, 2 dopo. f: il segno da mostrare. fresh: pezzo appena montato. c: il colore dei tasti o della plastica. */
export type PartOpt = { seed: number; old: 0 | 1 | 2; f?: Fault | null; fresh?: boolean; c?: C; id?: string; tag?: string };
type Draw = (s: Pix, x: number, y: number, o: PartOpt, r: () => number) => void;
const COPPER = "#c8803a";
const STEEL = "#b8c0c8";
const BLACK = "#2a2c33";

/** Una piazzola con la sua goccia di stagno. */
export function pad(s: Pix, x: number, y: number, r = 2, c: C = "#c9d1d6") {
  s.disc(x, y, r + 1, r + 1, "#b87a34");
  s.disc(x, y, r, r, tone(c, -0.22));
  s.dot(x - 1, y - 1, "#ffffff"), s.dot(x, y - 1, tone(c, 0.35)), s.dot(x - 1, y, tone(c, 0.35)), s.dot(x + 1, y + 1, tone(c, -0.4));
}
const shadow = (s: Pix, x: number, y: number, w: number, h: number, d = 3) => { for (let k = 0; k < d; k += 1) s.veil(x + d - k, y + d - k, w, h, "#04060c", 0.2); };
const leg = (s: Pix, x0: number, y0: number, x1: number, y1: number, c: C = STEEL) => { s.line(x0, y0 + 1, x1, y1 + 1, "#10141c"); s.line(x0, y0, x1, y1, c); };
/** Un corpo tondo disteso, con le punte smussate. */
function roll(s: Pix, x: number, y: number, w: number, h: number, c: C, cap = 2, d = 0.4) {
  for (let j = 0; j < h; j += 1) {
    const k = (j + 0.5) / h;
    const e = Math.round(cap * (1 - Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2))) + 0.2);
    s.p(x + e, y + j, w - e * 2, 1, tone(c, k < 0.25 ? d * (0.35 + k * 2.4) : d * 0.95 - (k - 0.25) * d * 2.7));
  }
}
const disk = (s: Pix, x: number, y: number, r: number, f: (u: number, v: number, q: number) => C) => { for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const q = Math.hypot(i, j) / (r + 0.35); if (q <= 1) s.dot(x + i, y + j, f(i / r, j / r, q)); } };
const bevel = (s: Pix, x: number, y: number, w: number, h: number, c: C, k = 0.24) => { s.p(x, y, w, h, c); s.p(x, y, w, 1, tone(c, k)); s.p(x, y + 1, 1, h - 2, tone(c, k * 0.7)); s.p(x, y + h - 1, w, 1, tone(c, -k * 1.7)); s.p(x + w - 1, y + 1, 1, h - 1, tone(c, -k * 1.3)); };
export function screw(s: Pix, x: number, y: number, r = 3, a = 0.7, c: C = STEEL) {
  s.veil(x - r + 1, y - r + 2, r * 2 + 1, r * 2 + 1, "#04060c", 0.35);
  disk(s, x, y, r, (u, v) => tone(c, -(u + v) * 0.28));
  s.line(x - Math.cos(a) * (r - 1), y - Math.sin(a) * (r - 1), x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), "#3a4048");
  if (r > 2) s.line(x + Math.sin(a) * (r - 1), y - Math.cos(a) * (r - 1), x - Math.sin(a) * (r - 1), y + Math.cos(a) * (r - 1), "#4a525c");
}
/** I tre colori dei fili, con la guaina che luccica. */
export function wire(s: Pix, pts: [number, number][], c: C) {
  const seg: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const [p, q] = [pts[i - 1] ?? a, pts[i + 2] ?? b];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let k = 0; k <= n; k += 1) { const t = k / n, t2 = t * t, t3 = t2 * t; const f = (z: 0 | 1) => 0.5 * (2 * a[z] + (b[z] - p[z]) * t + (2 * p[z] - 5 * a[z] + 4 * b[z] - q[z]) * t2 + (3 * a[z] - p[z] - 3 * b[z] + q[z]) * t3); seg.push([f(0), f(1)]); }
  }
  for (const [x, y] of seg) s.veil(x + 1, y + 2, 2, 2, "#04060c", 0.16);
  for (const [x, y] of seg) s.p(x, y, 2, 2, tone(c, -0.3));
  for (const [x, y] of seg) s.dot(x, y, tone(c, 0.18));
}
const BAND = ["#1c1a18", "#7a4a22", "#c83428", "#e8802a", "#ecc832", "#3a9a4a", "#3464c0", "#8a4ab0", "#8a8c92", "#f0eee6"];

const DRAW: Record<PartKind, Draw> = {
  pila: (s, x, y, o, r) => {
    const [w, h] = PARTS.pila.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h);
    bevel(s, x0, y0, w, h, "#24272e");
    s.p(x0 + 3, y0 + 3, w - 6, h - 6, "#14161c");
    const cell = [["#c89a34", "#2a2c33"], ["#b83a34", "#d8dade"], ["#3a6ab0", "#e8e2c8"], ["#4a8a4c", "#ecc832"]][Math.floor(r() * 4)] as [string, string];
    for (let k = 0; k < 2; k += 1) {
      const yy = y0 + 4 + k * 14;
      const flip = k === 1;
      s.p(x0 + 5, yy + 13, w - 10, 1, "#05060a");
      roll(s, x0 + 8, yy, w - 18, 13, cell[1], 1, 0.34);
      roll(s, x0 + (flip ? 8 : w - 34), yy, 24, 13, cell[0], 1, 0.4);
      roll(s, x0 + (flip ? 5 : w - 10), yy + 4, 4, 5, STEEL, 0);
      // la molla e il contatto
      const mx = flip ? x0 + w - 10 : x0 + 4;
      for (let q = 0; q < 4; q += 1) s.p(mx + q, yy + 3 + (q % 2), 1, 7 - (q % 2) * 2, q % 2 ? "#8a929a" : "#dfe5ea");
      write(s, x0 + (flip ? 36 : 14), yy + 4, "1,5V", tone(cell[0], -0.2));
      write(s, x0 + (flip ? 14 : w - 24), yy + 4, flip ? "+" : "AA", "#fff6d8");
    }
    if (o.f === "ossido") for (let i = 0; i < 90; i += 1) { const side = i % 2 ? x0 + 4 : x0 + w - 12; s.dot(side + r() * 9, y0 + 4 + r() * (h - 9), [0x3ab89a, 0x8ae0c0, 0x2a7a6a, 0xd8f4e4][i % 4]!); }
    if (o.f === "stanco") for (let i = 0; i < 60; i += 1) s.dot(x0 + 10 + r() * (w - 20), y0 + h - 8 + r() * 5, ["#e8dcae", "#b89a5a", "#8a6a34"][i % 3]!);
  },
  spina: (s, x, y) => {
    const [w, h] = PARTS.spina.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h, 4);
    bevel(s, x0, y0, w, h, "#9aa2aa", 0.3);
    for (let i = 0; i < 9; i += 1) s.p(x0 + 30, y0 + 5 + i * 3, 13, 1, "#3a4048"), s.p(x0 + 30, y0 + 6 + i * 3, 13, 1, "#c8d0d6");
    bevel(s, x0 + 3, y0 + 4, 24, h - 8, "#1c1e24", 0.3);
    s.p(x0 + 6, y0 + 7, 18, h - 14, "#0a0b0f");
    s.p(x0 + 9, y0 + 10, 2, 6, "#e8c060"), s.p(x0 + 19, y0 + 10, 2, 6, "#e8c060"), s.p(x0 + 14, y0 + 17, 2, 6, "#e8c060");
    s.p(x0 + 9, y0 + 10, 1, 6, "#fff0b0"), s.p(x0 + 19, y0 + 10, 1, 6, "#fff0b0"), s.p(x0 + 14, y0 + 17, 1, 6, "#fff0b0");
    screw(s, x0 + 45, y0 + 4, 2), screw(s, x0 + 45, y0 + h - 5, 2, 0.2);
    s.p(x0 + 30, y0 + h - 5, 7, 1, "#d83a2a");
  },
  fusibile: (s, x, y, o) => {
    const [w, h] = PARTS.fusibile.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    bevel(s, x0 - 1, y0 + 2, w + 2, h - 3, "#34383f");
    shadow(s, x0 + 2, y0 + 2, w - 4, 8, 2);
    for (const q of [x0 + 2, x0 + w - 10]) { s.p(q, y0, 8, h, "#9a7a34"); s.p(q, y0, 8, 1, "#f0d890"); s.p(q + 1, y0 + h - 2, 7, 2, "#5a4418"); roll(s, q, y0 + 2, 8, 9, "#d8dee4", 0, 0.5); }
    for (let j = 0; j < 9; j += 1) s.p(x0 + 10, y0 + 2 + j, w - 20, 1, mix("#dff0f4", "#7a929c", Math.abs(j - 2.5) / 7));
    s.p(x0 + 11, y0 + 3, w - 23, 1, "#ffffff");
    if (o.f === "aperto") { s.p(x0 + 10, y0 + 7, 5, 1, "#5a6068"); s.p(x0 + w - 15, y0 + 6, 5, 1, "#5a6068"); for (let i = 0; i < 26; i += 1) s.veil(x0 + 12 + (i * 7) % 13, y0 + 3 + (i * 5) % 7, 2, 1, "#1a1410", 0.55); }
    else s.line(x0 + 10, y0 + 6, x0 + w - 11, y0 + 7, "#5a6068");
  },
  interruttore: (s, x, y, o) => {
    const [w, h] = PARTS.interruttore.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0 + 2, w, h - 4);
    bevel(s, x0, y0 + 2, w, h - 4, "#a8b0b8", 0.3);
    s.p(x0 + 5, y0 + 7, w - 10, h - 14, "#14161c");
    s.p(x0 + 5, y0 + 7, w - 10, 1, "#05060a");
    for (let i = 0; i < 9; i += 1) s.p(x0 + 13 + i, y0 + 6, 1, h - 12, i % 2 ? "#e4e0d4" : "#a09a8a");
    s.p(x0 + 13, y0 + 6, 9, 1, "#ffffff");
    write(s, x0 + 7, y0 - 4, "0", "#e8ecf0"), write(s, x0 + 17, y0 - 4, "I", "#e8ecf0");
    s.dot(x0 + 2, y0 + 4, "#4a525c"), s.dot(x0 + w - 3, y0 + h - 5, "#4a525c");
    if (o.f === "aperto") s.line(x0 + 13, y0 + 6, x0 + 20, y0 + h - 8, "#1a1c22"), s.p(x0 + 17, y0 + 10, 5, 4, "#14161c");
  },
  trasfo: (s, x, y, o) => {
    const [w, h] = PARTS.trasfo.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0 + 4, w, h - 6, 5);
    s.p(x0, y0 + h - 12, w, 7, "#7a828a"), s.p(x0, y0 + h - 12, w, 1, "#c8d0d6");
    screw(s, x0 + 4, y0 + h - 9, 2), screw(s, x0 + w - 5, y0 + h - 9, 2, 0.1);
    // il pacco di lamierini
    for (let j = 0; j < h - 8; j += 1) s.p(x0 + 6, y0 + 2 + j, w - 12, 1, tone("#5c646e", (j % 2 ? -0.18 : 0.08) + (j < 3 ? 0.25 : 0) - (j / h) * 0.2));
    s.p(x0 + 6, y0 + 2, 1, h - 8, "#a8b0ba"), s.p(x0 + w - 7, y0 + 2, 1, h - 8, "#2a3038");
    // l'avvolgimento: rame lucido e il nastro giallo
    for (let i = 0; i < 26; i += 1) for (let j = 0; j < h - 18; j += 1) s.dot(x0 + 14 + i, y0 + 7 + j, tone(i > 15 ? "#e0b83a" : COPPER, (j % 2 && i <= 15 ? -0.24 : 0.05) + 0.32 - Math.abs(i - 8) * 0.03 - (i > 15 ? 0.2 : 0)));
    s.p(x0 + 14, y0 + 7, 26, 1, "#ffd890"), s.p(x0 + 14, y0 + h - 12, 26, 1, "#4a2a10");
    write(s, x0 + 31, y0 + 12, "220", "#5a3a10");
    if (o.f) for (let i = 0; i < 40; i += 1) s.dot(x0 + 15 + ((i * 7) % 22), y0 + 12 + ((i * 11) % 16), i % 3 ? "#241408" : "#5a3018");
  },
  diodo: (s, x, y, o) => {
    const [w, h] = PARTS.diodo.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    pad(s, x0, y), pad(s, x0 + w - 1, y);
    leg(s, x0, y, x0 + w - 1, y);
    shadow(s, x0 + 7, y0 + 1, w - 14, h - 3, 2);
    if (o.old === 0) { roll(s, x0 + 7, y0 + 1, w - 14, h - 2, "#c86a2a", 2, 0.5); s.p(x0 + 17, y0 + 1, 2, h - 2, "#201a18"); s.p(x0 + 9, y0 + 3, 7, 1, "#ffe0b0"); }
    else { roll(s, x0 + 6, y0 + 1, w - 12, h - 2, BLACK, 1, 0.34); s.p(x0 + w - 11, y0 + 1, 3, h - 2, "#d8dce0"); }
    if (o.f === "corto") s.disc(x, y, 3, 2, "#0a0806"), s.dot(x - 1, y, "#e8dcc8"), s.dot(x + 1, y - 1, "#8a7a60");
  },
  elettro: (s, x, y, o, r) => {
    const [w, h] = PARTS.elettro.size;
    const big = o.old < 2;
    const c = o.fresh ? "#2a5ab8" : o.f === "corto" ? "#4a4238" : [["#c8a44a", "#a8b0b8", "#b86a34"], ["#3a6ab0", "#c86a2a", "#a8b0b8"], ["#24304e", "#1c1e24", "#5a2a4a", "#2a4a3a"]][o.old]![Math.floor(r() * 3)]!;
    const [cx, top, rw] = [x, y - h / 2 + 7, w / 2 - (big ? 0 : 1)];
    for (let k = 0; k < 6; k += 1) s.veil(cx - rw + 3 + k, top + 5 + k, rw * 2, h - 12, "#04060c", 0.11);
    for (let i = -rw; i <= rw; i += 1) {
      const u = i / rw;
      const d = Math.round(Math.sqrt(1 - u * u * 0.98) * 6);
      s.p(cx + i, top, 1, h - 14 + d, tone(c, u < -0.4 ? 0.05 + (u + 1) * 0.5 : 0.36 - (u + 0.4) * 0.62));
      if (u > 0.25 && u < 0.62) s.p(cx + i, top, 1, h - 14 + d, tone("#dfe3e8", u > 0.5 ? -0.22 : -0.05));
    }
    for (let k = 0; k < 3; k += 1) s.p(cx + rw * 0.36, top + 6 + k * 6, 3, 1, "#3a4048");
    write(s, cx - rw + 3, top + 7, o.old === 2 ? "470" : "100", tone(c, 0.62));
    write(s, cx - rw + 3, top + 13, "25V", tone(c, 0.4));
    const swell = o.f === "stanco" ? 3 : 0;
    for (let j = -6 - swell; j <= 6; j += 1) for (let i = -rw; i <= rw; i += 1) { const q = (i / rw) ** 2 + (j / (j < 0 ? 6 + swell : 6)) ** 2; if (q <= 1.02) s.dot(cx + i, top + j, q > 0.8 ? tone(c, i + j < 0 ? 0.3 : -0.25) : tone(STEEL, swell ? 0.45 - q * 0.75 - (i + j) * 0.02 : 0.12 - (i + j * 1.6) * 0.022)); }
    if (o.f === "corto") { s.disc(cx, top, rw - 3, 4, "#120c08"); for (let i = 0; i < 30; i += 1) { const a = r() * 6.28, q = 3 + r() * 12; s.dot(cx + Math.cos(a) * q, top - 2 + Math.sin(a) * q * 0.7, ["#e8dcc0", "#b89a6a", "#2a1a10"][i % 3]!); } }
    else { s.line(cx - 4, top - swell / 2, cx + 4, top - swell / 2, "#6a727a"); s.line(cx, top - 3 - swell / 2, cx, top + 3 - swell / 2, "#6a727a"); }
    if (swell) for (let i = 0; i < 9; i += 1) s.dot(cx - 5 + i * 1.3, top + 4 + (i % 3), "#9a5a24");
  },
  regolatore: (s, x, y, o) => {
    const [w, h] = PARTS.regolatore.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0 - 3, y0, w + 6, h - 8, 4);
    for (let i = 0; i < 8; i += 1) s.p(x0 - 4 + i * 4 + (i > 3 ? 2 : 0), y0 - 2, 2, h - 8, i % 2 ? "#5a626c" : "#7a828c"), s.p(x0 - 4 + i * 4 + (i > 3 ? 2 : 0), y0 - 2, 1, h - 8, "#a8b2bc");
    bevel(s, x0 + 2, y0, w - 4, 11, o.f === "corto" ? "#6a78a8" : "#c0c8d0", 0.3);
    s.disc(x, y0 + 5, 3, 3, "#1a1e26"), s.dot(x - 2, y0 + 3, "#ffffff");
    bevel(s, x0 + 1, y0 + 10, w - 2, 14, BLACK, 0.26);
    write(s, x0 + 5, y0 + 13, "7805", "#aab2ba");
    s.p(x0 + 5, y0 + 20, 9, 1, "#6a727a");
    for (let i = -1; i <= 1; i += 1) s.p(x - 1 + i * 8, y0 + 24, 2, 7, "#c8d0d6"), s.p(x + i * 8, y0 + 24, 1, 7, "#8a929a"), pad(s, x + i * 8, y0 + h - 1, 2);
    if (o.f === "corto") for (let i = 0; i < 50; i += 1) s.dot(x0 + 3 + ((i * 7) % (w - 6)), y0 + 8 + ((i * 5) % 9), ["#1a1420", "#4a3a78", "#8a7ac0"][i % 3]!);
  },
  transistor: (s, x, y, o) => {
    const [w, h] = PARTS.transistor.size;
    const y0 = y - h / 2;
    for (let i = -1; i <= 1; i += 1) { pad(s, x + i * 8, y0 + h - 2, 2); leg(s, x + i * 3, y0 + 12, x + i * 8, y0 + h - 2); }
    if (o.old === 0) {
      s.veil(x - 7, y0 + 3, 17, 14, "#04060c", 0.4);
      disk(s, x, y0 + 8, 8, (u, v, q) => (q > 0.86 ? tone("#8a929a", -(u + v) * 0.35) : tone("#b0bac4", 0.2 - (u + v) * 0.34)));
      disk(s, x, y0 + 8, 5, (u, v) => tone("#c4ced8", 0.2 - (u * 0.7 + v) * 0.24)), s.p(x - 3, y0 + 5, 3, 1, "#ffffff");
      s.dot(x + 6, y0 + 13, "#e8b83a");
    } else {
      s.veil(x - w / 2 + 3, y0 + 3, w, 13, "#04060c", 0.4);
      for (let j = 0; j < 13; j += 1) { const q = Math.round(Math.sqrt(Math.max(0, 1 - ((12 - j) / 13) ** 2)) * 9.4); s.p(x - q, y0 + j, q * 2 + 1, 1, tone(BLACK, j < 3 ? 0.24 : 0.12 - j * 0.02)); s.dot(x - q, y0 + j, tone(BLACK, 0.4)); }
      s.p(x - 9, y0 + 12, 19, 1, "#0c0d12");
      write(s, x - 7, y0 + 6, `C${10 + (o.seed % 89)}`, "#9aa2aa");
    }
    if (o.f === "corto") s.disc(x + 2, y0 + 6, 3, 3, "#080604"), s.dot(x + 1, y0 + 5, "#d8c8a8"), s.dot(x + 4, y0 + 7, "#6a5a48");
  },
  resistenza: (s, x, y, o) => {
    const [w, h] = PARTS.resistenza.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    pad(s, x0, y), pad(s, x0 + w - 1, y);
    leg(s, x0, y, x0 + w - 1, y);
    const c = o.old === 0 ? "#7a4a2a" : o.old === 1 ? "#d8b07a" : "#6aa8c8";
    shadow(s, x0 + 7, y0 + 2, w - 14, h - 4, 2);
    roll(s, x0 + 7, y0 + 1, w - 14, h - 2, c, 3, 0.4);
    roll(s, x0 + 6, y0, 6, h, c, 2, 0.4), roll(s, x0 + w - 12, y0, 6, h, c, 2, 0.4);
    [o.seed % 10, (o.seed >> 3) % 10, (o.seed >> 5) % 7].forEach((b, i) => { for (let j = 1; j < h - 1; j += 1) s.p(x0 + 12 + i * 4, y0 + j, 2, 1, tone(o.f ? "#4a2c18" : BAND[b]!, j < 4 ? 0.25 : j > 7 ? -0.3 : 0)); });
    s.p(x0 + w - 11, y0 + 1, 2, h - 2, "#d8b040");
    if (o.f === "aperto") for (let i = 0; i < 40; i += 1) s.dot(x0 + 11 + ((i * 7) % 14), y0 + 2 + ((i * 3) % 8), i % 3 ? "#1a0e08" : "#5a3a24");
  },
  quarzo: (s, x, y, o) => {
    const [w, h] = PARTS.quarzo.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    pad(s, x - 7, y + h / 2 + 2, 2), pad(s, x + 7, y + h / 2 + 2, 2);
    shadow(s, x0, y0, w, h);
    roll(s, x0, y0, w, h, "#aab4be", 5, 0.42);
    s.p(x0 + 4, y0 + 2, w - 9, 1, "#ffffff");
    write(s, x - wordW(`${3 + (o.seed % 9)}.${57 + (o.seed % 40)}`) / 2, y0 + 6, `${3 + (o.seed % 9)}.${57 + (o.seed % 40)}`, "#4a545e");
    if (o.f === "aperto") s.disc(x + 7, y - 1, 4, 3, "#6a747e"), s.p(x + 4, y - 3, 5, 1, "#dfe7ee");
  },
  chip: (s, x, y, o, r) => {
    const [w, h] = PARTS.chip.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    for (let i = 0; i < 8; i += 1) { const px = x0 + 4 + i * 6; for (const top of [true, false]) { const py = top ? y0 : y0 + h - 1; s.p(px - 1, py - 2, 5, 5, "#b87a34"); s.p(px, top ? py - 1 : py - 3, 3, 5, "#dfe5ea"); s.p(px + 2, top ? py - 1 : py - 3, 1, 5, "#8a929a"); } }
    shadow(s, x0, y0 + 3, w, h - 6, 3);
    bevel(s, x0, y0 + 3, w, h - 6, "#26282f", 0.3);
    s.p(x0 + 1, y0 + 4, w - 2, 2, "#3e424c");
    s.disc(x0 + 1, y, 2, 3, "#0c0d12");
    s.disc(x0 + 6, y0 + h - 8, 1, 1, "#0c0d12"), s.dot(x0 + 6, y0 + h - 7, "#5a606c");
    const name = o.tag ?? `${"NTUASM"[o.seed % 6]}${"ACLR"[o.seed % 4]}${100 + (o.seed % 800)}`;
    write(s, x0 + 11, y0 + 8, name, "#d4dae0");
    write(s, x0 + 11, y0 + 15, `${60 + Math.floor(r() * 30)}${10 + (o.seed % 42)}`, "#7a828c");
    if (o.old === 2 && o.seed % 3 === 0) disk(s, x0 + w - 9, y, 4, (u, v) => tone("#c8a83a", -(u + v) * 0.3));
  },
  cpu: (s, x, y, o) => {
    const [w, h] = PARTS.cpu.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    for (let i = 0; i < 12; i += 1) for (const top of [true, false]) { const px = x0 + 3 + i * 5; const py = top ? y0 : y0 + h - 1; s.p(px - 1, py - 2, 4, 5, "#b87a34"); s.p(px, top ? py - 1 : py - 4, 2, 6, "#e8d08a"); s.dot(px + 1, py, "#8a6a2a"); }
    shadow(s, x0, y0 + 4, w, h - 8, 4);
    const cer = o.seed % 2 === 0;
    bevel(s, x0, y0 + 4, w, h - 8, cer ? "#8a6a8e" : "#23252c", 0.28);
    if (cer) { for (let j = 0; j < 20; j += 1) for (let i = 0; i < 26; i += 1) s.dot(x - 13 + i, y - 10 + j, tone("#dcb84a", 0.3 - (i + j) * 0.016 + (grain(i >> 2, j) - 0.5) * 0.06)); s.p(x - 13, y - 10, 26, 1, "#fff0b0"), s.p(x - 13, y + 9, 26, 1, "#7a5a18"), s.p(x + 12, y - 10, 1, 20, "#8a6a20"); }
    else { s.p(x0 + 1, y0 + 5, w - 2, 2, "#3e424c"); s.p(x0 + 9, y0 + 11, w - 18, 1, "#3a3e48"); }
    s.disc(x0 + 1, y, 2, 4, "#0c0d12");
    const name = o.tag ?? ["Z80A", "6502", "8088", "6809"][o.seed % 4]!;
    write(s, x - wordW(name) / 2, y - 5, name, cer ? "#5a3a10" : "#e0e6ec");
    write(s, x - wordW("CPU") / 2, y + 2, "CPU", cer ? "#7a5a20" : "#8a929c");
  },
  memoria: (s, x, y, o) => {
    const [w, h] = PARTS.memoria.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h);
    bevel(s, x0, y0, w, h, "#e8e2d0", 0.2);
    s.p(x0 + 2, y0 + 3, w - 4, h - 6, "#2a2c33");
    for (let i = 0; i < 13; i += 1) s.p(x0 + 4 + i * 4, y0 + 2, 2, 2, "#e8c860"), s.p(x0 + 4 + i * 4, y0 + h - 4, 2, 2, "#c8a040");
    for (const k of [0, 1]) { bevel(s, x0 + 5 + k * 25, y0 + 5, 23, h - 10, "#202228", 0.34); s.disc(x0 + 6 + k * 25, y, 1, 2, "#08090c"); }
    if (o.id?.startsWith("ro") || o.id === "bios" || o.id === "car") { s.p(x0 + 9, y0 + 7, 15, 9, "#f0ece0"); s.p(x0 + 11, y0 + 9, 9, 1, "#c8402a"); s.p(x0 + 11, y0 + 12, 11, 1, "#6a727a"); disk(s, x0 + 41, y, 4, (u, v, q) => (q > 0.8 ? "#6a4a78" : tone("#a88ac0", -(u + v) * 0.4))); }
    else write(s, x0 + 9, y - 2, "4164", "#aab2ba"), write(s, x0 + 34, y - 2, "4164", "#aab2ba");
  },
  pot: (s, x, y, o) => {
    s.veil(x - 13, y - 11, 32, 32, "#04060c", 0.35);
    for (let i = -1; i <= 1; i += 1) s.p(x - 1 + i * 8, y + 13, 3, 6, "#c8d0d6"), pad(s, x + i * 8, y + 19, 2);
    disk(s, x, y, 15, (u, v, q) => (q > 0.92 ? tone("#8a929a", -(u + v) * 0.3) : tone("#b0b8c0", -(u + v) * 0.2)));
    const c = o.c ?? (o.old === 0 ? "#e8dcc0" : o.old === 1 ? "#2a2c33" : "#3a3e48");
    disk(s, x, y, 12, (u, v, q) => { const a = Math.atan2(v, u); return q > 0.78 ? tone(c, (Math.floor(a * 6) % 2 ? 0.12 : -0.22) - (u + v) * 0.22) : tone(c, 0.12 - (u + v) * 0.16); });
    const a = -2.2 + (o.seed % 40) / 10;
    s.line(x + Math.cos(a) * 3, y + Math.sin(a) * 3, x + Math.cos(a) * 10, y + Math.sin(a) * 10, o.old === 0 ? "#7a2a1a" : "#ffffff", 2);
    s.p(x - 5, y - 7, 4, 1, tone(c, 0.5));
    if (o.f === "ossido") for (let i = 0; i < 46; i += 1) { const z = i * 0.7; s.dot(x + Math.cos(z) * (13 + (i % 4)), y + Math.sin(z) * (13 + (i % 4)), i % 2 ? "#12100c" : "#4a3c28"); }
  },
  tasti: (s, x, y, o, r) => {
    const [w, h] = PARTS.tasti.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h);
    bevel(s, x0, y0, w, h, "#2c3038", 0.24);
    const [nx, ny] = o.id === "vel" ? [4, 2] : [6, 3];
    const kw = Math.floor((w - 4) / nx), kh = Math.floor((h - 4) / ny);
    const c = o.c ?? "#d8d2c0";
    for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) {
      const k = i === nx - 1 && j === ny - 1 ? "#c84a34" : i === nx - 1 ? tone(c, -0.35) : c;
      const [kx, ky] = [x0 + 3 + i * kw, y0 + 3 + j * kh];
      s.p(kx + 1, ky + 1, kw - 1, kh - 1, "#0a0b10");
      bevel(s, kx, ky, kw - 2, kh - 2, k, 0.3);
      s.p(kx + 2, ky + 2, kw - 6, 1, tone(k, 0.18));
      if (r() < 0.8) write(s, kx + 3, ky + 3, "1234567890QWERTYUI"[j * nx + i]!, tone(k, -0.55));
    }
    if (o.f === "ossido") for (let i = 0; i < 44; i += 1) { const [a, b] = [x0 + 2 + r() * (w - 5), y0 + 2 + r() * (h - 5)]; s.p(a, b, 1 + (i % 3 === 0 ? 1 : 0), 1, ["#c89a5a", "#e8c88a", "#8a5a2a"][i % 3]!); }
    if (o.f === "aperto") s.p(x0 + 4 + kw, y0 + 3 + kh, kw - 2, kh - 2, "#15171d"), s.p(x0 + 7 + kw, y0 + 5 + kh, 3, 2, COPPER);
  },
  connettore: (s, x, y) => {
    const [w, h] = PARTS.connettore.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h);
    bevel(s, x0, y0, w, h, "#e6e0cc", 0.22);
    s.p(x0 + 3, y0 + 3, w - 6, h - 7, "#5a5648");
    s.p(x0 + 3, y0 + 3, w - 6, 1, "#2a281e");
    for (let i = 0; i < 9; i += 1) { s.p(x0 + 5 + i * 5, y0 + 4, 3, 6, "#c89a34"); s.p(x0 + 5 + i * 5, y0 + 4, 1, 6, "#ffe69a"); s.p(x0 + 5 + i * 5, y0 + h - 1, 3, 3, "#c9d1d6"); }
    s.p(x0 + w / 2 - 6, y0, 12, 3, "#c8c0a8");
  },
  testina: (s, x, y, o) => {
    const [w, h] = PARTS.testina.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0 + 4, w, h - 8, 4);
    const tilt = o.f === "starato" ? 0.16 : 0;
    bevel(s, x0, y0 + h - 10, w, 8, "#8a929a", 0.3);
    screw(s, x0 + 4, y0 + h - 6, 3, 0.4), screw(s, x0 + w - 5, y0 + h - 6, 3, o.f === "starato" ? 1.7 : 0.4, o.f === "starato" ? "#d8b040" : STEEL);
    for (let j = 0; j < 19; j += 1) for (let i = -10; i <= 10; i += 1) { const yy = y0 + j + 1 + Math.round(i * tilt); const u = i / 10; s.dot(x + i, yy, tone("#c4ced8", j < 6 ? 0.35 - Math.abs(u + 0.3) * 0.8 : 0.1 - (u + 0.4) * 0.35 - j * 0.012)); }
    s.p(x - 1, y0 + 2, 2, 5, "#3a4048"), s.p(x - 6, y0 + 2 - Math.round(6 * tilt), 1, 6, "#5a626c"), s.p(x + 5, y0 + 2 + Math.round(5 * tilt), 1, 6, "#5a626c");
    s.p(x - 7, y0 + 11, 14, 5, "#2a5a8a"), s.p(x - 7, y0 + 11, 14, 1, "#6aa0d0");
    if (o.f === "ossido") for (let i = 0; i < 60; i += 1) s.dot(x - 10 + ((i * 7) % 21), y0 + 1 + ((i * 5) % 8), ["#7a4a24", "#a86a3a", "#4a2a14"][i % 3]!);
  },
  motore: (s, x, y, o) => {
    s.veil(x - 18, y - 17, 43, 43, "#04060c", 0.36);
    for (const [a, b] of [[-19, -19], [19, 19], [-19, 19], [19, -19]] as const) s.disc(x + a * 0.86, y + b * 0.86, 5, 5, "#7a828a"), screw(s, x + a * 0.92, y + b * 0.92, 2, a * 0.3);
    disk(s, x, y, 21, (u, v, q) => (q > 0.93 ? tone("#6a727c", -(u + v) * 0.4) : q > 0.62 ? tone("#a4aeb8", 0.1 - (u + v) * 0.26 + Math.sin(Math.atan2(v, u) * 3 + 1) * 0.1) : q > 0.56 ? "#4a525c" : tone("#c0cad4", 0.12 - (u + v) * 0.2)));
    for (let k = 0; k < 4; k += 1) { const a = k * 1.571 + 0.5; for (let q = -2; q <= 2; q += 1) s.dot(x + Math.cos(a + q * 0.05) * 16, y + Math.sin(a + q * 0.05) * 16, "#1a1e26"), s.dot(x + Math.cos(a + q * 0.05) * 15, y + Math.sin(a + q * 0.05) * 15, "#1a1e26"); }
    disk(s, x, y, 5, (u, v) => tone("#d8b040", 0.15 - (u + v) * 0.35)), disk(s, x, y, 2, (u, v) => tone("#eef2f6", -(u + v) * 0.3));
    s.p(x - 11, y + 7, 22, 6, "#e8e2d0"), write(s, x - 9, y + 8, "DC 6V", "#8a3a24");
    if (o.f === "stanco") for (let i = 0; i < 40; i += 1) { const a = i * 0.9; s.dot(x + Math.cos(a) * (6 + (i % 6)), y + Math.sin(a) * (6 + (i % 6)), i % 2 ? "#14100c" : "#5a5048"); }
    if (o.f === "aperto") wire(s, [[x + 10, y - 9], [x + 15, y - 17], [x + 22, y - 14]], COPPER);
  },
  cinghia: (s, x, y, o) => {
    const [w] = PARTS.cinghia.size;
    const [ax, bx] = [x - w / 2 + 14, x + w / 2 - 14];
    s.veil(ax - 10, y - 10, w - 6, 25, "#04060c", 0.25);
    const wheel = (cx: number, rr: number, c: C) => { disk(s, cx, y, rr, (u, v, q) => (q > 0.84 ? tone(c, 0.2 - (u + v) * 0.3) : q > 0.7 ? tone(c, -0.35) : tone(c, 0.05 - (u + v) * 0.22))); for (let k = 0; k < 5; k += 1) s.disc(cx + Math.cos(k * 1.257) * rr * 0.45, y + Math.sin(k * 1.257) * rr * 0.45, 1, 1, tone(c, -0.6)); disk(s, cx, y, 2, (u, v) => tone("#e8c860", -(u + v) * 0.3)); };
    wheel(ax, 13, "#e8e2d0"), wheel(bx, 10, "#c8ccd2");
    const loose = o.f === "stanco" ? 5 : 0;
    const col = "#1c1a1e";
    for (let i = 0; i <= bx - ax; i += 1) {
      const k = i / (bx - ax);
      if (o.f === "aperto" && k > 0.36 && k < 0.66) continue;
      const u = Math.sin(k * Math.PI) * loose;
      const [t, b] = [y - 14 + k * 3 + u, y + 13 - k * 3 + u * 1.2];
      s.p(ax + i, t, 1, 3, col), s.dot(ax + i, t, loose ? "#8a868c" : "#4a464c"), s.p(ax + i, b - 1, 1, 3, col), s.dot(ax + i, b - 1, "#4a464c");
    }
    for (let k = -8; k <= 8; k += 1) { const a = Math.PI + k * 0.18; s.p(ax + Math.cos(a) * 14, y + Math.sin(a) * 14, 2, 2, col); s.p(bx - 1 - Math.cos(a) * 11, y + Math.sin(a) * 11, 2, 2, col); }
    if (o.f === "aperto") s.line(x - 8, y - 12, x - 3, y - 5, col, 2), s.line(x + 11, y + 11, x + 6, y + 5, col, 2);
  },
  ingranaggio: (s, x, y, o) => {
    const c = o.old === 0 ? "#c89a3a" : o.old === 1 ? "#e8e2d0" : "#e6e8ea";
    s.veil(x - 16, y - 15, 38, 38, "#04060c", 0.34);
    const off = o.f === "starato" ? 0.18 : 0;
    for (let j = -20; j <= 20; j += 1) for (let i = -20; i <= 20; i += 1) {
      const q = Math.hypot(i, j);
      const a = Math.atan2(j, i) + off;
      const tooth = Math.cos(a * 16) > 0;
      const gone = o.f === "aperto" && a > 0.3 && a < 1.15;
      if (q > (tooth && !gone ? 19 : 16)) continue;
      const u = -(i + j) / 40;
      const hole = q > 7 && q < 13 && Math.cos(a * 4) < 0.55;
      if (hole) { s.veil(i + x, j + y, 1, 1, "#04060c", 0.45); continue; }
      s.dot(x + i, y + j, tone(c, u * 0.55 + (q > 14 && q < 15.4 ? -0.2 : 0) + (q > 16 ? 0.05 : 0)));
    }
    disk(s, x, y, 6, (u, v, q) => (q > 0.8 ? tone(c, -0.3) : tone(STEEL, 0.1 - (u + v) * 0.35))), s.p(x - 3, y, 7, 1, "#4a525c");
    s.disc(x + 16 * Math.cos(-0.8 + off), y + 16 * Math.sin(-0.8 + off), 1, 1, "#d83a2a"), s.p(x + 15, y - 19, 3, 1, "#ffffff"), s.p(x + 16, y - 20, 1, 3, "#ffffff");
  },
  altoparlante: (s, x, y, o) => {
    const [w] = PARTS.altoparlante.size;
    const R = w / 2;
    s.veil(x - R + 5, y - R + 6, w, w, "#04060c", 0.36);
    for (let j = -R; j < R; j += 1) for (let i = -R; i < R; i += 1) { const q = Math.hypot(i, j); const corner = Math.abs(i) > R - 9 && Math.abs(j) > R - 9; if (Math.abs(i) + Math.abs(j) > R * 1.72 || (q > R && !corner)) continue; s.dot(x + i, y + j, tone("#6a727c", 0.1 - ((i + j) / w) * 0.7)); }
    for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]] as const) screw(s, x + a * (R - 6), y + b * (R - 6), 2, a + b * 0.4);
    const paper = o.old === 2 ? "#2c2e36" : "#4a4238";
    disk(s, x, y, R - 3, (u, v, q) => (q > 0.95 ? "#14161a" : q > 0.86 ? tone("#1e2026", 0.2 - (u + v) * 0.3 + (Math.floor(q * 90) % 2 ? 0.12 : 0)) : q > 0.32 ? tone(paper, (0.6 - q) * 0.5 + (u + v) * 0.2 + (Math.floor(q * 40) % 5 === 0 ? -0.22 : 0) + (grain(Math.round(u * 40), Math.round(v * 40)) - 0.5) * 0.1) : tone(o.old === 2 ? "#5a606c" : "#8a7a5e", 0.25 - (u + v) * 1.0)));
    s.disc(x - 4, y - 5, 2, 1, "#ffffff");
    if (o.f === "stanco") { s.line(x + 8, y - 16, x + 14, y - 7, "#0a0806", 2), s.line(x + 14, y - 7, x + 21, y - 6, "#0a0806", 2), s.line(x + 9, y - 17, x + 15, y - 8, "#9a8a70"); }
    if (o.f === "aperto") wire(s, [[x + 6, y + 8], [x + 16, y + 16], [x + 13, y + 27]], COPPER);
  },
  schermo: (s, x, y, o) => {
    const [w, h] = PARTS.schermo.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h, 4);
    bevel(s, x0, y0, w, h, "#3a3e48", 0.3);
    for (let i = 0; i < 15; i += 1) s.p(x0 + 16 + i * 4, y0 + h - 1, 2, 4, "#d8b050");
    const c = o.c ?? "#22302a";
    for (let j = 0; j < h - 12; j += 1) for (let i = 0; i < w - 10; i += 1) s.dot(x0 + 5 + i, y0 + 5 + j, tone(c, 0.1 - (i + j) / 260 + ((i - j + 300) % 60 < 9 && i + j < 80 ? 0.1 : 0)));
    s.p(x0 + 5, y0 + 5, w - 10, 1, "#06080c"), s.p(x0 + 5, y0 + 5, 1, h - 12, "#06080c");
    for (const [a, b] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]] as const) s.dot(x0 + a, y0 + b, "#c8d0d6");
    if (o.f === "stanco") for (let j = 8; j < h - 12; j += 7) s.p(x0 + 6, y0 + j, w - 12, 1, tone(c, 0.28));
    if (o.f === "aperto") { s.line(x0 + 20, y0 + 6, x0 + 41, y0 + 24, "#e8f0f4"), s.line(x0 + 41, y0 + 24, x0 + 36, y0 + h - 9, "#c8d4da"), s.line(x0 + 41, y0 + 24, x0 + 72, y0 + 30, "#aab8c0"); }
  },
  tubo: (s, x, y, o) => {
    const [w, h] = PARTS.tubo.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    s.veil(x0 + 6, y0 + 8, w, h, "#04060c", 0.4);
    // le orecchie di metallo e il collo con le bobine, dietro
    for (const [a, b] of [[0, 0], [w - 12, 0], [0, h - 12], [w - 12, h - 12]] as const) bevel(s, x0 + a, y0 + b, 12, 12, "#8a929a", 0.3), screw(s, x0 + a + 6, y0 + b + 6, 3, a * 0.02 + b * 0.03);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
      const u = (i - w / 2 + 0.5) / (w / 2), v = (j - h / 2 + 0.5) / (h / 2);
      const q = Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(v), 5);
      if (q > 0.96) continue;
      s.dot(x0 + i, y0 + j, q > 0.8 ? tone("#4a4e58", 0.3 - (u + v) * 0.3) : q > 0.66 ? "#0c0e12" : tone("#3e4a4c", 0.22 - (u * 0.5 + v) * 0.2 - q * 0.3 + (u < -0.2 && v < -0.35 && u + v > -1.3 && u - v > -0.35 && u - v < 0.12 ? 0.3 : 0)));
    }
    if (o.f === "stanco") s.disc(x, y, 16, 11, "#2a2420"), s.ring(x, y, 20, 14, "#38302a");
    if (o.f === "starato") s.p(x - 14, y0 - 6, 28, 7, COPPER), s.p(x - 14, y0 - 6, 28, 1, "#ffd090"), s.line(x - 3, y0 - 8, x + 4, y0 + 2, "#ffffff"), s.line(x + 6, y0 - 8, x + 3, y0 + 2, "#e8402a");
    else s.p(x - 14, y0 - 6, 28, 7, COPPER), s.p(x - 14, y0 - 6, 28, 1, "#ffd090"), s.p(x, y0 - 7, 1, 8, "#ffffff");
    for (let i = -13; i < 14; i += 2) s.p(x + i, y0 - 5, 1, 5, "#8a5020");
  },
  lampada: (s, x, y, o) => {
    const [, h] = PARTS.lampada.size;
    const y0 = y - h / 2;
    s.veil(x - 6, y0 + 4, 17, h, "#04060c", 0.32);
    for (let j = 0; j < 9; j += 1) s.p(x - 5, y0 + h - 9 + j, 11, 1, tone("#b0a070", (j % 3 === 0 ? 0.3 : -0.1) - j * 0.02)), s.dot(x + 5, y0 + h - 9 + j, "#5a4e2a");
    const g = o.f === "aperto" ? "#4a4440" : "#e8dcc0";
    disk(s, x, y0 + 7, 8, (u, v, q) => (q > 0.88 ? tone(g, 0.05 - (u + v) * 0.2) : tone(g, 0.2 - q * 0.34 - (u + v) * 0.1)));
    s.line(x - 3, y0 + 14, x - 3, y0 + 8, "#6a6458"), s.line(x + 3, y0 + 14, x + 3, y0 + 8, "#6a6458");
    if (o.f === "aperto") s.line(x - 3, y0 + 8, x - 1, y0 + 5, "#d8d0c0"), s.dot(x + 2, y0 + 10, "#d8d0c0");
    else s.line(x - 3, y0 + 8, x, y0 + 5, "#8a5a1a"), s.line(x, y0 + 5, x + 3, y0 + 8, "#8a5a1a");
    s.p(x - 5, y0 + 2, 2, 3, "#ffffff");
  },
  rele: (s, x, y, o) => {
    const [w, h] = PARTS.rele.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h);
    bevel(s, x0, y0, w, h, "#8a98a0", 0.3);
    s.p(x0 + 2, y0 + 2, w - 4, h - 4, "#2c343c");
    for (let i = 0; i < 15; i += 1) s.p(x0 + 4 + i, y0 + 5, 1, h - 11, tone(COPPER, i % 2 ? -0.2 : 0.25 - Math.abs(i - 6) * 0.03));
    s.p(x0 + 3, y0 + 4, 1, h - 9, "#e8e2d0"), s.p(x0 + 19, y0 + 4, 2, h - 9, "#e8e2d0");
    s.line(x0 + 21, y0 + 7, x0 + 31, y0 + 9, "#e8c860", 2), s.line(x0 + 21, y0 + 17, x0 + 31, y0 + 15, "#e8c860", 2);
    s.disc(x0 + 31, y0 + 10, 1, 1, "#fff0b0"), s.disc(x0 + 31, y0 + 15, 1, 1, "#fff0b0");
    for (let i = 0; i < h - 5; i += 1) if (i < 14) s.veil(x0 + 4 + i, y0 + 3 + i, 5, 1, "#ffffff", 0.2);
    write(s, x0 + 4, y0 + h - 6, "12V", "#aeb8c0");
    if (o.f === "ossido") for (let i = 0; i < 26; i += 1) s.dot(x0 + 27 + (i % 7), y0 + 7 + ((i * 5) % 12), i % 2 ? "#3ab89a" : "#2a6a5a");
  },
  bobina: (s, x, y, o) => {
    s.veil(x - 11, y - 10, 29, 29, "#04060c", 0.34);
    if (o.old === 2 || o.seed % 3 === 0) {
      disk(s, x, y, 14, (u, v, q) => (q < 0.4 ? "#0e1a14" : tone("#5a6a4a", -(u + v) * 0.3)));
      for (let k = 0; k < 26; k += 1) { const a = (k / 26) * 6.283 + 0.1; if (k > 23) continue; s.line(x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a + 0.1) * 15, y + Math.sin(a + 0.1) * 15, tone(COPPER, 0.15 - (Math.cos(a) + Math.sin(a)) * 0.3)); }
      pad(s, x + 13, y + 12, 2), pad(s, x + 5, y + 16, 2);
    } else {
      bevel(s, x - 14, y - 14, 28, 28, "#b8c0c8", 0.32);
      for (let i = 0; i < 5; i += 1) s.p(x - 13, y - 12 + i * 6, 26, 1, "#a0a8b0");
      disk(s, x, y, 8, (u, v, q) => (q > 0.85 ? "#3a4048" : tone(["#d83a2a", "#e8c838", "#f0eee6", "#3a9a5a"][o.seed % 4]!, 0.1 - (u + v) * 0.25)));
      const a = o.f === "starato" ? 1.2 : 0.2;
      s.line(x - Math.cos(a) * 5, y - Math.sin(a) * 5, x + Math.cos(a) * 5, y + Math.sin(a) * 5, "#14161c", 2);
    }
    if (o.f === "starato") s.p(x + 9, y - 13, 4, 2, "#ffffff"), s.p(x + 12, y - 6, 3, 2, "#e8402a");
  },
  variabile: (s, x, y, o) => {
    const [w, h] = PARTS.variabile.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    shadow(s, x0, y0, w, h, 4);
    bevel(s, x0, y0, w, h, "#9aa2a8", 0.3);
    s.p(x0 + 3, y0 + 3, w - 15, h - 6, "#14181e");
    for (let i = 0; i < 9; i += 1) { s.p(x0 + 4 + i * 3, y0 + 4, 1, h - 8, "#e0c890"); for (let j = 0; j < h - 10; j += 1) if (j < 8 + Math.sin(i * 0.4) * 2 + (o.f === "starato" ? 11 : 3)) s.p(x0 + 5 + i * 3, y0 + 5 + j, 1, 1, "#c8d0d6"); }
    disk(s, x0 + w - 8, y, 7, (u, v, q) => (q > 0.85 ? "#5a4a1a" : tone("#d8b040", 0.12 - (u + v) * 0.3)));
    s.line(x0 + w - 8, y, x0 + w - 8 + Math.cos(o.seed) * 5, y + Math.sin(o.seed) * 5, "#3a2a0a", 2);
    if (o.f === "ossido") for (let i = 0; i < 40; i += 1) s.dot(x0 + 4 + ((i * 7) % 26), y0 + 5 + ((i * 11) % (h - 10)), i % 2 ? "#8a8474" : "#b8b09a");
  },
  sensore: (s, x, y, o) => {
    s.veil(x - 15, y - 14, 38, 38, "#04060c", 0.36);
    const mic = o.id === "mic";
    bevel(s, x - 19, y - 19, 38, 38, mic ? "#4a4e58" : "#1e2128", 0.3);
    for (const [a, b] of [[-15, -15], [15, 15], [-15, 15], [15, -15]] as const) screw(s, x + a, y + b, 2, a * 0.1 + b * 0.05);
    if (mic) disk(s, x, y, 14, (u, v, q) => (q > 0.9 ? tone("#c8d0d6", -(u + v) * 0.3) : (Math.round(u * 14) + Math.round(v * 14)) % 3 === 0 ? "#14161c" : tone("#a8b0b8", 0.1 - (u + v) * 0.3)));
    else {
      disk(s, x, y, 16, (u, v, q) => (q > 0.92 ? tone("#c8b060", -(u + v) * 0.3) : q > 0.72 ? tone("#2a2e38", 0.1 - (u + v) * 0.3) : tone(mix("#1a2a6a", "#6a2a7a", (u + 1) / 2), 0.05 - q * 0.45 + (u + v < -0.5 && q < 0.6 ? 0.25 : 0))));
      disk(s, x + (o.f === "starato" ? 3 : 0), y + (o.f === "starato" ? 2 : 0), 5, (u, v, q) => tone("#0c1020", 0.1 - q * 0.1)), s.disc(x - 5, y - 6, 3, 2, "#e8f0ff"), s.disc(x + 5, y + 6, 1, 1, "#8ab0f0");
    }
    if (o.f === "ossido") for (let k = 0; k < 5; k += 1) { let [a, b] = [x - 6 + k * 4, y + 3 - k * 2]; for (let i = 0; i < 12; i += 1) s.dot(a, b, i % 3 ? "#c8d8c8" : "#8aa890"), (a += Math.cos(k * 1.4 + i * 0.4)), (b += Math.sin(k * 1.1 + i * 0.5)); }
  },
  valvola: (s, x, y, o) => {
    const [w, h] = PARTS.valvola.size;
    const [x0, y0] = [x - w / 2, y - h / 2];
    s.veil(x0 + 5, y0 + 5, w, h, "#04060c", 0.34);
    bevel(s, x0 + 1, y0 + h - 11, w - 2, 11, "#3a2a20", 0.3);
    for (let i = 0; i < 5; i += 1) s.p(x0 + 4 + i * 5, y0 + h - 3, 2, 4, "#d8dee4");
    const gone = o.f === "aperto";
    for (let j = 0; j < h - 11; j += 1) for (let i = -12; i <= 12; i += 1) {
      const top = Math.max(0, 11 - j);
      const rr = Math.sqrt(Math.max(0, 1 - (top / 12) ** 2)) * 12;
      if (Math.abs(i) > rr) continue;
      const u = i / 12;
      const silver = j < 11 && !gone;
      s.dot(x + i, y0 + j, Math.abs(i) > rr - 1 ? tone("#a8c0c8", u < 0 ? 0.3 : -0.25) : silver ? tone(gone ? "#e8e4da" : "#8a96a0", 0.25 - Math.abs(u + 0.3) * 0.9) : gone ? tone("#dcd8cc", -0.1 - u * 0.2) : tone("#3e4a50", 0.05 - u * 0.2));
    }
    if (!gone) { s.p(x - 6, y0 + 13, 13, 19, "#5a626a"), s.p(x - 6, y0 + 13, 13, 1, "#aab4bc"), s.p(x - 6, y0 + 13, 1, 19, "#8a949c"); for (let k = 0; k < 4; k += 1) s.p(x - 4, y0 + 16 + k * 4, 9, 1, "#2a3038"); s.p(x - 1, y0 + 14, 2, 17, o.f === "stanco" ? "#6a3a6a" : "#c85a24"); }
    s.p(x - 9, y0 + 8, 2, 14, "#f4fafc"), s.dot(x - 8, y0 + 24, "#dceaf0");
  },
  campana: (s, x, y, o) => {
    for (const k of [-1, 1]) {
      s.veil(x + k * 17 - 10, y - 9, 28, 28, "#04060c", 0.34);
      disk(s, x + k * 17, y, 13, (u, v, q) => (q > 0.92 ? tone("#8a6a20", 0.1 - (u + v) * 0.3) : tone("#d8a838", 0.4 - q * 0.3 - (u + v) * 0.34)));
      disk(s, x + k * 17, y, 3, (u, v) => tone("#c8d0d6", -(u + v) * 0.4)), s.disc(x + k * 17 - 5, y - 6, 2, 1, "#ffffff");
    }
    const lean = o.f === "starato" ? 6 : 0;
    s.p(x - 2, y - 19, 4, 14, "#6a727a"), s.line(x, y - 8, x + lean, y + 12, "#c8d0d6", 2);
    disk(s, x + lean, y + 14, 4, (u, v) => tone("#b8c0c8", 0.2 - (u + v) * 0.4));
    bevel(s, x - 7, y - 21, 14, 8, "#4a3428", 0.3);
  },
};

/** I segni buoni per tutti: la crepa, la bruciatura, la crosta, l'anello intorno al piedino. */
function sign(s: Pix, k: PartKind, x: number, y: number, f: Fault, r: () => number) {
  const [w, h] = PARTS[k].size;
  if (f === "aperto" && !["fusibile", "interruttore", "cinghia", "ingranaggio", "altoparlante", "schermo", "lampada", "valvola", "resistenza", "motore", "tasti", "quarzo", "trasfo"].includes(k)) {
    let [a, b] = [x - w * 0.22, y - h * 0.34];
    for (let i = 0; i < 7; i += 1) { const [c, d] = [a + 2 + r() * w * 0.08, b + h * 0.1 + (r() - 0.4) * 3]; s.line(a, b, c, d, "#08080a"), s.line(a + 1, b, c + 1, d, "#c8ccd0"); (a = c), (b = d); }
  }
  if (f === "corto" && !["elettro", "diodo", "transistor", "regolatore"].includes(k)) { for (let i = 0; i < 70; i += 1) { const a = r() * 6.283, q = r() * r() * 13; s.dot(x + 6 + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, q < 5 ? "#060403" : ["#2a1c12", "#1a120c", "#6a5038"][i % 3]!); } s.disc(x + 6, y, 2, 1, "#c8b498"); }
  if (f === "ossido" && !["pila", "testina", "pot", "tasti", "rele", "variabile", "sensore"].includes(k)) for (let i = 0; i < 80; i += 1) { const top = i % 2 === 0; s.p(x - w / 2 + r() * w, top ? y - h / 2 + r() * 4 : y + h / 2 - 4 + r() * 4, 1 + (i % 5 === 0 ? 1 : 0), 1, ["#3ab89a", "#8ae0c0", "#2a7a6a", "#c8f0dc"][i % 4]!); }
  if (f === "saldatura") for (const i of [0, 1, 2]) { const [px, py] = k === "connettore" ? [x - 18 + i * 10, y + h / 2] : k === "transistor" ? [x + (i - 1) * 8, y + h / 2 - 2] : k === "quarzo" ? [x + (i ? 7 : -7), y + h / 2 + 2] : [x - w / 2 + 6 + i * 12, y + h / 2]; s.ring(px, py, 4, 4, "#0a0806"), s.ring(px, py, 3, 3, "#5a4a38"), s.dot(px, py, "#9aa2a8"); }
  if (f === "stanco" && ["lampada", "regolatore", "trasfo", "spina"].includes(k)) for (let i = 0; i < 50; i += 1) s.veil(x - w / 2 + r() * w, y - h / 2 + r() * h, 3, 2, "#3a2414", 0.3);
}
/** Disegna un pezzo, con il segno del guasto se la lente l'ha trovato. */
export function drawPart(s: Pix, kind: PartKind, x: number, y: number, o: PartOpt) {
  DRAW[kind](s, Math.round(x), Math.round(y), o, rnd(o.seed + 11));
  if (o.f) sign(s, kind, Math.round(x), Math.round(y), o.f, rnd(o.seed + 77));
  if (o.fresh) { const [w, h] = PARTS[kind].size; s.p(x + w / 2 - 4, y - h / 2 - 2, 5, 5, "#3ac878"), s.p(x + w / 2 - 4, y - h / 2 - 2, 5, 1, "#a8f0c8"), s.dot(x + w / 2 - 3, y - h / 2, "#ffffff"), s.dot(x + w / 2 - 2, y - h / 2 + 1, "#ffffff"), s.dot(x + w / 2 - 1, y - h / 2, "#ffffff"), s.dot(x + w / 2, y - h / 2 - 1, "#ffffff"); }
}
