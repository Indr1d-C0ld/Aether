// Gli arredi delle sedi, visti un po' dall'alto: il piano sopra, la faccia davanti. x è il bordo sinistro, b la riga a cui
// poggiano, w la larghezza in punti. Quello che si muove (spie, schermi, pendoli) sta in LIVE e si ridipinge a ogni immagine.
import type { ObjKind } from "../../shared/site-plan.ts";
import { Pix, grain, mix, tone, type C } from "./pix.ts";

type Q = { seed: number; used: boolean; tint: string };
type Draw = (s: Pix, x: number, b: number, w: number, q: Q) => void;
const INK = "#14121c";
const WOOD = "#8a5c34";
const DARK = "#4a3020";
const STEEL = "#8c96a8";
const IRON = "#4c5464";
const pick = <T,>(l: readonly T[], n: number): T => l[Math.abs(n) % l.length]!;

/** Un solido: piano profondo d, faccia alta h. */
export function bx(s: Pix, x: number, b: number, w: number, d: number, h: number, c: C, top?: C) {
  const t = top ?? tone(c, 0.16);
  s.p(x, b - h - d, w, d, t);
  s.p(x, b - h - d, w, 1, tone(t, 0.18));
  s.p(x, b - h - d, 1, d, tone(t, 0.1));
  s.p(x + w - 1, b - h - d + 1, 1, d - 1, tone(t, -0.16));
  s.p(x, b - h, w, h, c);
  s.p(x, b - h, w, 1, tone(c, 0.08));
  s.p(x + w - 1, b - h, 1, h, tone(c, -0.26));
  s.p(x, b - 1, w, 1, tone(c, -0.38));
}
const legs = (s: Pix, x: number, b: number, w: number, h: number, c: C) => { s.p(x + 1, b - h, 2, h, c), s.p(x + w - 3, b - h, 2, h, tone(c, -0.2)), s.p(x + 3, b - h, w - 6, h - 1, "#000000"); };
/** Un tavolo: piano, bordo, gambe, e il buio sotto. */
function table(s: Pix, x: number, b: number, w: number, d: number, h: number, c: C) {
  legs(s, x, b, w, h, tone(c, -0.25));
  s.veil(x + 3, b - h, w - 6, h - 1, "#0c0a14", 0.55);
  s.p(x, b - h - d, w, d, tone(c, 0.12)), s.p(x, b - h - d, w, 1, tone(c, 0.3)), s.p(x, b - h, w, 2, tone(c, -0.18));
}
function chair(s: Pix, x: number, b: number, c: C, back = true) {
  s.p(x + 1, b - 4, 1, 4, INK), s.p(x + 7, b - 4, 1, 4, INK);
  s.p(x, b - 8, 9, 5, c), s.p(x, b - 8, 9, 1, tone(c, 0.2)), s.p(x, b - 4, 9, 1, tone(c, -0.3));
  if (back) s.p(x, b - 14, 9, 6, tone(c, -0.12)), s.p(x, b - 14, 9, 1, tone(c, 0.16)), s.p(x + 1, b - 9, 7, 1, tone(c, -0.35));
}
/** Uno schermo visto da davanti, che fa luce. */
function crt(s: Pix, x: number, b: number, w: number, h: number, glow: C, lines = 3) {
  s.p(x, b - h, w, h, "#c8c4b4"), s.p(x, b - h, w, 1, "#e8e4d4"), s.p(x + w - 1, b - h, 1, h, "#8c887c");
  s.g(x + 1, b - h + 1, w - 3, h - 3, tone(glow, -0.55), 200);
  for (let i = 0; i < lines; i += 1) s.g(x + 2, b - h + 2 + i * 2, Math.max(2, Math.floor((w - 5) * (0.5 + grain(x + i, b, 5) * 0.5))), 1, glow, 255);
}
const paper = (s: Pix, x: number, y: number, k: number) => { s.p(x, y, 4, 3, k % 2 ? "#e8e4d6" : "#d8dce8"), s.p(x + 1, y + 1, 2, 1, "#9aa0b4"); };
/** Un armadio contro il muro. */
function tall(s: Pix, x: number, b: number, w: number, h: number, c: C) { bx(s, x + 1, b, w - 2, 5, h, c); }
function plant(s: Pix, x: number, b: number, k: number) {
  const leaf = pick(["#4a8a4c", "#3c7a5c", "#6a9a48", "#3a7448"], k);
  const pot = pick(["#b0603c", "#c8c4b8", "#5a6a8c", "#8c4434"], k >> 2);
  s.p(x + 5, b - 7, 10, 6, pot), s.p(x + 4, b - 8, 12, 2, tone(pot, 0.2)), s.p(x + 13, b - 6, 2, 5, tone(pot, -0.3)), s.p(x + 6, b - 1, 8, 1, tone(pot, -0.4));
  for (let i = 0; i < 34; i += 1) {
    const a = grain(i, k, 3) * 6.283;
    const r = 1.5 + grain(i, k, 7) * 6.5;
    const lx = x + 10 + Math.cos(a) * r;
    const ly = b - 15 + Math.sin(a) * r * 0.95;
    s.p(lx, ly, 2, 2, tone(leaf, (Math.sin(a) < 0 ? 0.16 : -0.22) + (grain(i, k, 9) - 0.5) * 0.24));
  }
  if (k % 5 === 0) for (let i = 0; i < 4; i += 1) s.p(x + 5 + i * 3, b - 19 + (i % 2) * 4, 2, 2, "#e86a80");
}
const sofa = (s: Pix, x: number, b: number, w: number, c: C) => {
  s.p(x + 1, b - 18, w - 2, 9, tone(c, -0.1)), s.p(x + 1, b - 18, w - 2, 2, tone(c, 0.2));
  s.p(x + 1, b - 10, w - 2, 7, tone(c, 0.1)), s.p(x + 1, b - 4, w - 2, 4, tone(c, -0.24)), s.p(x + 1, b - 1, w - 2, 1, INK);
  s.p(x, b - 13, 4, 12, c), s.p(x, b - 13, 4, 1, tone(c, 0.25)), s.p(x + w - 4, b - 13, 4, 12, tone(c, -0.12)), s.p(x + w - 4, b - 13, 4, 1, tone(c, 0.2));
  for (let i = 20; i < w - 4; i += 18) s.p(x + i, b - 17, 1, 12, tone(c, -0.3));
};
const shelf = (s: Pix, x: number, b: number, w: number, c: C, fill: (i: number, row: number, X: number, Y: number) => void) => {
  bx(s, x + 1, b, w - 2, 5, 22, c);
  for (let r = 0; r < 3; r += 1) {
    const Y = b - 20 + r * 7;
    s.p(x + 3, Y, w - 6, 5, "#17131c");
    for (let i = 0; i * 3 < w - 8; i += 1) fill(i, r, x + 4 + i * 3, Y);
    s.p(x + 2, Y + 5, w - 4, 1, tone(c, 0.18));
  }
};
const BOOKS = ["#a8403c", "#3c6a9c", "#4c8a5c", "#c89a3c", "#7a4a8c", "#d8d0bc", "#4a4a5c", "#b86a34"];
const books = (seed: number) => (s: Pix) => (i: number, r: number, X: number, Y: number) => { const z = grain(i, r, seed); if (z < 0.1) return; const h = 3 + Math.floor(z * 3); s.p(X, Y + 5 - h, 2, h, pick(BOOKS, Math.floor(z * 97))), s.p(X, Y + 5 - h, 1, h, tone(pick(BOOKS, Math.floor(z * 97)), 0.2)); };
const barrel = (s: Pix, x: number, b: number, c: C) => { s.cyl(x, b - 16, 13, 15, c), s.disc(x + 6, b - 16, 6, 2, tone(c, 0.25)), s.p(x, b - 11, 13, 1, tone(c, -0.35)), s.p(x, b - 6, 13, 1, tone(c, -0.35)); };
const carton = (s: Pix, x: number, b: number, w: number, h: number, k: number) => { const c = pick(["#b08a5c", "#a07a4c", "#c09a6c"], k); bx(s, x, b, w, 4, h, c); s.p(x + Math.floor(w / 2) - 1, b - h - 4, 2, h + 3, tone(c, 0.24)); if (k % 3 === 0) s.p(x + 1, b - h + 2, 3, 2, "#3c3a48"); };

export const PROPS: Record<ObjKind, Draw> = {
  // ---------------------------------------------------------------- quello che si usa
  rack: (s, x, b, w, q) => {
    tall(s, x, b, w, 26, "#2a3040");
    s.p(x + 3, b - 24, w - 6, 21, "#151924");
    for (let i = 0; i < 6; i += 1) s.p(x + 4, b - 23 + i * 3, w - 8, 2, i % 2 ? "#39435a" : "#2e3648"), s.p(x + 4, b - 23 + i * 3, w - 8, 1, "#4a566e");
    s.p(x + w - 4, b - 24, 1, 21, "#5c6880");
    if (q.used) s.g(x + 5, b - 4, 3, 1, "#ffb84a", 255);
  },
  schedario: (s, x, b, w, q) => {
    const c = pick(["#6c7a70", "#7a7468", "#5c6a84"], q.seed);
    tall(s, x, b, w, 22, c);
    for (let i = 0; i < 3; i += 1) { const Y = b - 20 + i * 7; const open = q.used && i === 1; s.p(x + 3, Y, w - 6, 6, tone(c, open ? 0.2 : 0.1)), s.p(x + 3, Y + 5, w - 6, 1, tone(c, -0.35)), s.p(x + 7, Y + 2, 6, 1, INK), s.p(x + 7, Y + 1, 6, 1, "#d8d4c8"); if (open) s.p(x + 4, Y - 2, w - 8, 3, "#e8e0c8"), s.p(x + 5, Y - 2, 1, 2, "#b86a34"), s.p(x + 10, Y - 2, 1, 2, "#3c6a9c"); }
  },
  cassaforte: (s, x, b, w, q) => {
    bx(s, x + 2, b, w - 4, 5, 17, "#48505c");
    s.p(x + 4, b - 15, w - 8, 13, "#5c6674"), s.p(x + 4, b - 15, w - 8, 1, "#8a96a8");
    if (q.used) s.p(x + 5, b - 14, w - 10, 11, "#0c0c14"), s.p(x + 6, b - 5, 4, 2, "#8a7a4c"), s.p(x + w - 6, b - 16, 3, 14, "#6c7686");
    else s.ring(x + 9, b - 9, 3, 3, "#d8dce4"), s.dot(x + 9, b - 9, "#ffe08a"), s.p(x + 13, b - 10, 1, 4, "#c8a84c"), s.p(x + 9, b - 13, 1, 1, "#ff5a4a");
  },
  teca: (s, x, b, w, q) => {
    bx(s, x + 3, b, w - 6, 4, 8, "#5a3426");
    s.p(x + 4, b - 6, w - 8, 1, "#c89a4c");
    s.p(x + 4, b - 22, w - 8, 14, q.used ? "#2a3040" : "#304058"), s.p(x + 4, b - 23, w - 8, 1, "#a8c8e0"), s.p(x + 4, b - 22, 1, 14, "#90b0cc"), s.p(x + w - 5, b - 22, 1, 14, "#4a6480");
    if (!q.used) s.p(x + 7, b - 11, 6, 3, "#8c2c44"), s.g(x + 8, b - 16, 4, 5, "#ffd45a", 170), s.g(x + 9, b - 17, 2, 1, "#fff2b8", 230), s.g(x + 8, b - 16, 1, 3, "#fff6d0", 230);
    else s.p(x + 7, b - 11, 6, 3, "#5c2436");
    s.p(x + 5, b - 21, 2, 7, "#5a7490");
  },
  monitor: (s, x, b, w, q) => {
    table(s, x + 1, b, w - 2, 9, 7, "#4a4e5c");
    for (let i = 0; i < 3; i += 1) crt(s, x + 3 + i * 12, b - 10, 11, 10, "#8ab8a8", 0);
    s.p(x + 8, b - 11, 20, 2, "#2a2c38"), s.p(x + 9, b - 11, 18, 1, "#6a7084");
    if (q.seed % 2) s.p(x + 31, b - 13, 3, 3, "#c84c3c");
  },
  armadietti: (s, x, b, w, q) => {
    const c = pick(["#5a7a9c", "#7a8a6c", "#9c6a54"], q.seed);
    bx(s, x + 1, b, w - 2, 5, 24, c);
    for (let i = 0; i < 4; i += 1) { const X = x + 2 + i * 9; s.p(X, b - 23, 8, 21, tone(c, i % 2 ? 0.08 : 0)), s.p(X + 8, b - 23, 1, 21, tone(c, -0.4)); for (let j = 0; j < 3; j += 1) s.p(X + 2, b - 21 + j * 2, 4, 1, tone(c, -0.35)); s.p(X + 6, b - 12, 1, 3, "#d8dce4"); if ((q.seed >> i) % 3 === 0) s.p(X + 2, b - 9, 4, 3, pick(["#e8d85a", "#e86a80", "#8ad0e8"], i)); }
  },
  contatore: (s, x, b, w) => {
    tall(s, x, b, w, 21, "#8c8a7c");
    s.p(x + 4, b - 19, w - 8, 16, "#34363e"), s.p(x + w / 2 - 1, b - 23, 3, 3, "#f0c040"), s.p(x + w / 2, b - 22, 1, 1, INK);
    for (let i = 0; i < 6; i += 1) s.p(x + 5 + (i % 3) * 4, b - 17 + Math.floor(i / 3) * 7, 3, 5, "#565a66"), s.p(x + 6 + (i % 3) * 4, b - 16 + Math.floor(i / 3) * 7, 1, 2, i % 4 ? "#e8e8f0" : "#e04a3a");
  },
  telefono: (s, x, b) => { bx(s, x + 4, b, 12, 4, 10, "#6a4e38"); s.p(x + 5, b - 16, 10, 4, "#a83434"), s.p(x + 5, b - 16, 10, 1, "#e06a5a"), s.p(x + 7, b - 14, 6, 1, "#4c1a20"), s.p(x + 4, b - 18, 12, 2, "#c84444"), s.p(x + 4, b - 17, 3, 2, "#a83434"), s.p(x + 13, b - 17, 3, 2, "#8c2828"); },
  sirena: (s, x, b, _w, q) => { s.p(x + 6, b - 27, 8, 9, "#b8302c"), s.p(x + 6, b - 27, 8, 1, "#f0705c"), s.p(x + 13, b - 26, 1, 8, "#7a1c1e"), s.p(x + 8, b - 24, 4, 4, "#f0ece0"), s.p(x + 9, b - 23, 2, 2, q.used ? "#ffd040" : "#b8302c"), s.p(x + 8, b - 30, 4, 3, "#e8483a"), s.p(x + 8, b - 30, 1, 2, "#ffb0a0"); bx(s, x + 5, b, 10, 3, 5, "#7a2a28"); },
  caffe: (s, x, b, w, q) => {
    const c = pick(["#8c3c34", "#3c5c7a", "#4a4a54"], q.seed);
    tall(s, x, b, w, 25, c);
    s.g(x + 4, b - 23, w - 8, 6, "#ffe2a0", 200), s.p(x + 6, b - 22, 3, 4, "#6a3c24"), s.p(x + 10, b - 21, 4, 1, "#6a3c24"), s.p(x + 10, b - 19, 3, 1, "#6a3c24");
    s.p(x + 5, b - 13, w - 10, 8, "#17131c"), s.p(x + 8, b - 9, 4, 4, "#f0ece4"), s.p(x + 9, b - 12, 2, 2, "#8a90a0"), s.p(x + 4, b - 15, 2, 1, "#58e08a"), s.p(x + 7, b - 15, 2, 1, "#e0b040");
  },
  grata: (s, x, b) => { s.p(x + 3, b - 15, 14, 11, "#565e6e"), s.p(x + 3, b - 15, 14, 1, "#98a4b8"), s.p(x + 4, b - 14, 12, 9, "#0e0e16"); for (let i = 0; i < 4; i += 1) s.p(x + 4, b - 13 + i * 2, 12, 1, "#6c7688"); for (const [i, j] of [[3, 15], [16, 15], [3, 5], [16, 5]] as const) s.dot(x + i, b - j, "#d8dce8"); },
  guardaroba: (s, x, b, w, q) => { const c = pick(["#7a4c2c", "#5c3c2c", "#8c6a48"], q.seed); tall(s, x, b, w, 26, c), s.p(x + 9, b - 25, 1, 23, tone(c, -0.45)), s.p(x + 3, b - 23, 5, 19, tone(c, 0.08)), s.p(x + 11, b - 23, 5, 19, tone(c, 0.04)), s.p(x + 7, b - 14, 1, 3, "#e0c060"), s.p(x + 11, b - 14, 1, 3, "#e0c060"), s.p(x + 1, b - 1, w - 2, 1, INK); },
  computer: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 8, 7, "#a08058"); crt(s, x + 5, b - 9, 11, 10, q.used ? "#5a8ab8" : "#7ae0a8", 3); s.p(x + 4, b - 10, 11, 2, "#d8d4c4"), s.p(x + 5, b - 10, 9, 1, "#a8a494"); if (q.seed % 2) s.p(x + 16, b - 11, 2, 3, "#e8e4da"); },
  cestino: (s, x, b, _w, q) => { const c = pick(["#5a6070", "#3c6a5c", "#7a4a3c"], q.seed); s.cyl(x + 5, b - 10, 10, 9, c), s.p(x + 5, b - 11, 10, 2, tone(c, 0.3)), s.p(x + 6, b - 10, 8, 1, INK); if (!q.used) s.p(x + 7, b - 13, 4, 3, "#e8e4d8"), s.p(x + 10, b - 12, 3, 2, "#c8ccd8"); else s.p(x + 14, b - 3, 4, 3, "#e8e4d8"), s.p(x + 1, b - 2, 3, 2, "#c8ccd8"); },
  bacheca: (s, x, b, _w, q) => { s.p(x + 2, b - 28, 16, 14, "#6a4a2c"), s.p(x + 2, b - 28, 16, 1, "#a87c4c"), s.p(x + 3, b - 27, 14, 12, "#2c3a34"); for (let i = 0; i < 8; i += 1) { const X = x + 4 + (i % 4) * 3; const Y = b - 26 + Math.floor(i / 4) * 6; s.dot(X, Y, "#c8ccd8"); if (!(q.used && i !== 6)) s.p(X, Y + 1, 1, 3, "#e0c050"), s.dot(X + 1, Y + 3, "#e0c050"); } bx(s, x + 4, b, 12, 3, 6, "#5a4030"); },
  telone: (s, x, b, w, q) => { const c = pick(["#4c6a5a", "#6a6450", "#54607a"], q.seed); s.p(x + 1, b - 12, w - 2, 11, c), s.p(x + 3, b - 17, w - 8, 6, tone(c, 0.12)), s.p(x + 4, b - 18, w - 11, 1, tone(c, 0.28)); for (let i = 0; i < 4; i += 1) s.line(x + 3 + i * 4, b - 14 + (i % 2), x + 1 + i * 5, b - 2, tone(c, -0.26)); s.p(x + 1, b - 2, w - 2, 1, tone(c, -0.4)), s.line(x + 2, b - 8, x + w - 3, b - 10, "#c8b888"); },
  // ---------------------------------------------------------------- di tutti
  scrivania: (s, x, b, w, q) => { const c = pick(["#a07a4c", "#8c8c94", "#7a5030"], q.seed); table(s, x + 1, b, w - 2, 10, 7, c); s.p(x + w - 13, b - 7, 10, 6, tone(c, -0.08)), s.p(x + w - 10, b - 5, 4, 1, "#e0dcc8"); paper(s, x + 5, b - 15, q.seed), paper(s, x + 11, b - 13, q.seed + 1); s.p(x + 24, b - 22, 1, 7, "#3c3c48"), s.p(x + 21, b - 24, 7, 3, pick(["#3c8a5c", "#c84c3c", "#d8b04c"], q.seed)), s.p(x + 20, b - 15, 8, 2, "#3c3c48"); s.p(x + 31, b - 14, 4, 3, pick(["#5a7ab0", "#b85a4c"], q.seed)); },
  pianta: (s, x, b, _w, q) => plant(s, x, b, q.seed),
  sedie: (s, x, b, w, q) => { const c = pick(["#b8543c", "#3c6a8c", "#c8983c", "#5a7a54"], q.seed); for (let i = 0; i * 12 < w - 8; i += 1) chair(s, x + 2 + i * 12, b, c); },
  divano: (s, x, b, w, q) => sofa(s, x, b, w, pick(["#8c3c44", "#3c5a7c", "#6a6a48", "#7a5434"], q.seed)),
  tavolo: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 11, 6, pick(["#9c7044", "#c8bca4", "#6a4a34"], q.seed)); if (q.seed % 3 === 0) s.p(x + 9, b - 14, 4, 3, "#e8e4da"), s.p(x + 26, b - 12, 4, 3, "#e8e4da"); else if (q.seed % 3 === 1) paper(s, x + 8, b - 14, 1), paper(s, x + 20, b - 12, 2), paper(s, x + 28, b - 15, 3); else s.p(x + 15, b - 16, 9, 4, "#d8b04c"), s.p(x + 15, b - 16, 9, 1, "#f0d480"); },
  libreria: (s, x, b, w, q) => shelf(s, x, b, w, pick([WOOD, DARK, "#6c6c74"], q.seed), books(q.seed)(s)),
  scaffale: (s, x, b, w, q) => shelf(s, x, b, w, "#6a7484", (i, r, X, Y) => { if (i % 4) return; const z = Math.floor(grain(i, r, q.seed) * 60); if (z < 9) return; const c = pick(["#b08a5c", "#5a7a9c", "#a84c3c", "#c8bca0"], z); s.p(X, Y + 1, 10, 4, c), s.p(X, Y + 1, 10, 1, tone(c, 0.2)), s.p(X + 3, Y + 2, 3, 1, tone(c, -0.4)); }),
  scatole: (s, x, b, _w, q) => { carton(s, x + 2, b, 11, 8, q.seed), carton(s, x + 9, b, 9, 6, q.seed + 1), q.seed % 2 && carton(s, x + 4, b - 9, 9, 6, q.seed + 2); },
  lavandino: (s, x, b, w) => { for (let i = 0; i < 2; i += 1) { const X = x + 3 + i * 18; s.p(X, b - 32, 14, 10, "#8ab0c4"), s.p(X, b - 32, 14, 1, "#d8ecf4"), s.p(X + 2, b - 31, 3, 7, "#c4e0ec"); bx(s, X, b - 4, 14, 6, 4, "#d8e0e8"), s.p(X + 3, b - 13, 8, 4, "#8ca0b0"), s.p(X + 6, b - 17, 2, 4, "#b8c4d0"), s.p(X + 5, b - 4, 4, 4, "#a8b4c0"); } void w; },
  bagno: (s, x, b, w) => { tall(s, x, b, w, 26, "#5c8a94"), s.p(x + 3, b - 24, w - 6, 20, "#74a4ac"), s.p(x + 3, b - 24, w - 6, 1, "#a8d0d4"), s.p(x + 14, b - 14, 2, 3, "#d8dce4"), s.p(x + 9, b - 20, 2, 4, "#e8ecf0"), s.p(x + 8, b - 18, 4, 1, "#e8ecf0"), s.p(x + 3, b - 3, w - 6, 2, "#1a2028"); },
  secchio: (s, x, b) => { s.cyl(x + 3, b - 9, 9, 8, "#d8b83c"), s.p(x + 3, b - 10, 9, 2, "#5a7a8c"), s.line(x + 13, b - 24, x + 9, b - 9, "#b08a5c", 1), s.p(x + 13, b - 4, 5, 3, "#c8ccd4"), s.p(x + 13, b - 2, 6, 1, "#8c90a0"), s.line(x + 16, b - 22, x + 15, b - 4, "#b08a5c", 1); },
  frigo: (s, x, b, w, q) => { tall(s, x, b, w, 26, "#c8ccd0"), s.p(x + 2, b - 17, w - 4, 1, "#7a8290"), s.p(x + 14, b - 24, 1, 5, "#6a7080"), s.p(x + 14, b - 14, 1, 6, "#6a7080"); for (let i = 0; i < 4; i += 1) s.p(x + 4 + (i % 3) * 3, b - 14 + i * 3, 2, 2, pick(["#e86a5a", "#5aa0e0", "#f0d050", "#6ac07a"], q.seed + i)); },
  stampante: (s, x, b) => { bx(s, x + 3, b, 14, 4, 6, "#7a6a58"), bx(s, x + 3, b - 8, 14, 5, 5, "#c8c4b8"), s.p(x + 5, b - 20, 10, 4, "#f0ece0"), s.p(x + 6, b - 11, 8, 1, INK), s.p(x + 6, b - 10, 8, 3, "#e8e4d8"), s.g(x + 14, b - 12, 2, 1, "#58e08a"); },
  lavagna: (s, x, b, w, q) => { const white = q.seed % 2 === 0; s.p(x + 3, b - 30, w - 6, 16, white ? "#d8dce4" : "#24483c"), s.p(x + 3, b - 30, w - 6, 1, white ? "#ffffff" : "#8a6a44"), s.p(x + 3, b - 15, w - 6, 2, white ? "#8a90a0" : "#8a6a44"); const k = white ? ["#3c5ab0", "#c83c3c", "#2c8a4c"] : ["#e8ece0", "#f0d880", "#e8ece0"]; for (let i = 0; i < 5; i += 1) s.p(x + 6 + (i % 2) * 14, b - 27 + i * 2, 5 + Math.floor(grain(i, q.seed, 4) * 9), 1, pick(k, i)); s.ring(x + 28, b - 22, 4, 3, k[1]!), s.line(x + 20, b - 20, x + 24, b - 22, k[0]!); },
  quadro: (s, x, b, _w, q) => { const k = q.seed % 5; s.p(x + 3, b - 17, 14, 11, "#c89a4c"), s.p(x + 3, b - 17, 14, 1, "#f0d080"), s.p(x + 4, b - 16, 12, 9, ["#6a9ac8", "#d89a5c", "#3c4a6c", "#c8c0a8", "#8c3c4c"][k]!); if (k === 0) s.p(x + 4, b - 11, 12, 4, "#3c6a4a"), s.disc(x + 12, b - 14, 1, 1, "#fff0b0"); else if (k === 1) s.p(x + 7, b - 14, 6, 7, "#3c2a34"), s.p(x + 8, b - 14, 4, 4, "#e8b890"); else if (k === 2) s.disc(x + 10, b - 12, 3, 3, "#e8e4c8"), s.p(x + 4, b - 9, 12, 2, "#1c2438"); else if (k === 3) s.p(x + 6, b - 14, 3, 5, "#b83c3c"), s.p(x + 10, b - 12, 4, 4, "#3c5ab0"); else s.line(x + 5, b - 9, x + 14, b - 15, "#f0d060"), s.p(x + 6, b - 14, 2, 2, "#f0ece0"); },
  tappeto: (s, x, b, w, q) => { const c = pick(["#7a2c34", "#2c4a6c", "#5c4a2c"], q.seed); s.p(x + 1, b - 15, w - 2, 14, c), s.p(x + 3, b - 13, w - 6, 10, tone(c, 0.14)), s.p(x + 5, b - 11, w - 10, 6, c); for (let i = 0; i < w - 14; i += 6) s.dot(x + 8 + i, b - 8, "#e0c070"), s.dot(x + 7 + i, b - 9, tone(c, 0.35)), s.dot(x + 9 + i, b - 7, tone(c, 0.35)); for (let i = 0; i < 14; i += 2) s.dot(x, b - 15 + i, "#d8c8a0"), s.dot(x + w - 1, b - 15 + i, "#d8c8a0"); },
  estintore: (s, x, b) => { s.cyl(x + 7, b - 14, 6, 11, "#d0302c"), s.p(x + 8, b - 16, 3, 2, "#2a2a34"), s.p(x + 11, b - 15, 3, 1, "#2a2a34"), s.p(x + 8, b - 10, 4, 3, "#f0ece0"), s.p(x + 5, b - 19, 9, 2, "#e8e4dc"); },
  banco: (s, x, b, w, q) => { const c = pick([WOOD, "#54627a", "#7a7468"], q.seed); bx(s, x + 1, b, w - 2, 8, 11, c), s.p(x + 1, b - 19, w - 2, 2, tone(c, 0.35)); for (let i = 0; i < w - 12; i += 12) s.p(x + 5 + i, b - 9, 9, 7, tone(c, -0.1)), s.p(x + 5 + i, b - 9, 9, 1, tone(c, 0.12)); crt(s, x + w - 18, b - 16, 11, 9, "#8ac8f0", 2); s.p(x + 8, b - 18, 10, 4, "#e8e4d4"), s.p(x + 13, b - 18, 1, 4, "#a8a494"), s.p(x + 24, b - 19, 3, 3, "#e0b84c"), s.p(x + 25, b - 20, 1, 1, "#fff0b0"); },
  tornelli: (s, x, b) => { bx(s, x + 6, b, 8, 7, 10, STEEL), s.p(x + 8, b - 16, 4, 2, "#2a3040"), s.g(x + 9, b - 16, 2, 1, "#ff5a4a"), s.line(x + 14, b - 9, x + 19, b - 5, "#d8dce8", 1), s.line(x + 6, b - 9, x + 1, b - 5, "#d8dce8", 1); },
  orologio: (s, x, b) => { s.disc(x + 10, b - 12, 5, 5, "#3c3a44"), s.disc(x + 10, b - 12, 4, 4, "#f0ece0"); for (const [i, j] of [[0, -3], [3, 0], [0, 3], [-3, 0]] as const) s.dot(x + 10 + i, b - 12 + j, "#6a6874"); },
  fontana: (s, x, b, w) => { s.disc(x + w / 2, b - 6, 17, 6, "#8a8c94"), s.disc(x + w / 2, b - 7, 17, 5, "#b0b4bc"), s.disc(x + w / 2, b - 7, 15, 4, "#2c5c84"), s.disc(x + w / 2, b - 8, 11, 2, "#4c8cb4"), s.cyl(x + w / 2 - 2, b - 20, 5, 13, "#a0a4ac"), s.disc(x + w / 2, b - 20, 6, 2, "#c4c8d0"); },
  aiuola: (s, x, b, w, q) => { s.p(x + 1, b - 9, w - 2, 9, "#6a5a4c"), s.p(x + 1, b - 9, w - 2, 1, "#a89a88"), s.p(x + 1, b - 1, w - 2, 1, INK); for (let i = 0; i < 46; i += 1) { const X = x + 2 + grain(i, q.seed, 1) * (w - 6); const Y = b - 16 + grain(i, q.seed, 2) * 10; s.p(X, Y, 3, 2, tone("#3c7a44", (grain(i, q.seed, 3) - 0.4) * 0.5)); } for (let i = 0; i < 9; i += 1) s.p(x + 3 + grain(i, q.seed, 5) * (w - 8), b - 17 + grain(i, q.seed, 6) * 9, 2, 2, pick(["#e86a80", "#f0d050", "#e8e8f8", "#c07ae0"], q.seed + (i % 2))); },
  panchina: (s, x, b, w) => { legs(s, x + 3, b, w - 6, 5, "#3c3c48"); for (let i = 0; i < 3; i += 1) s.p(x + 2, b - 9 + i * 2, w - 4, 1, "#b0804c"), s.p(x + 2, b - 8 + i * 2, w - 4, 1, "#7a5230"); s.p(x + 2, b - 14, w - 4, 2, "#b0804c"), s.p(x + 2, b - 12, w - 4, 1, "#6a4628"); },
  // ---------------------------------------------------------------- dei mestieri
  roulette: (s, x, b, w) => { s.disc(x + 8, b - 3, 7, 3, DARK); table(s, x + 1, b, w - 2, 13, 5, "#7a3c24"), s.p(x + 3, b - 17, w - 6, 9, "#1c6a44"), s.p(x + 3, b - 17, w - 6, 1, "#3c9a6c"); s.disc(x + 10, b - 13, 6, 4, "#3a1c14"), s.disc(x + 10, b - 13, 5, 3, "#c89a4c"), s.disc(x + 10, b - 13, 2, 1, "#f0d890"); for (let i = 0; i < 12; i += 1) s.p(x + 19 + (i % 6) * 3, b - 16 + Math.floor(i / 6) * 4, 2, 3, i % 2 ? "#c02c34" : "#16141c"); s.p(x + 22, b - 12, 2, 2, "#f0d050"), s.p(x + 31, b - 15, 2, 2, "#5aa0e0"); },
  slot: (s, x, b, w, q) => { const c = pick(["#b02c5a", "#3c4cb0", "#b0702c", "#2c8a6c"], q.seed); tall(s, x, b, w, 25, c), s.g(x + 3, b - 29, w - 6, 5, "#ffd45a", 220), s.p(x + 5, b - 28, w - 10, 3, c), s.p(x + 4, b - 21, w - 8, 8, "#f0ece0"), s.p(x + 4, b - 21, w - 8, 1, INK); for (let i = 0; i < 3; i += 1) s.p(x + 5 + i * 4, b - 19, 3, 4, pick(["#e03c3c", "#f0b030", "#3ca04c", "#7a3cc0"], q.seed + i * 3)); s.p(x + 5, b - 11, w - 10, 3, tone(c, 0.3)), s.p(x + 7, b - 5, 6, 3, INK), s.p(x + w - 2, b - 21, 1, 8, "#d8dce4"), s.p(x + w - 2, b - 23, 2, 2, "#e03c3c"); },
  carte: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 12, 5, "#6a3420"), s.p(x + 3, b - 16, w - 6, 8, "#24604a"), s.p(x + 3, b - 16, w - 6, 1, "#4c9070"); for (let i = 0; i < 6; i += 1) s.p(x + 6 + i * 5, b - 15 + (i % 2) * 3, 3, 4, "#f0ece0"), s.dot(x + 7 + i * 5, b - 14 + (i % 2) * 3, i % 3 ? "#16141c" : "#d02c34"); s.p(x + 17, b - 11, 3, 2, pick(["#f0d050", "#e86a5a"], q.seed)); },
  letto: (s, x, b, w, q) => { const c = pick(["#a84c54", "#4c6a9c", "#5a8a6c", "#c8a04c"], q.seed); s.p(x + 1, b - 20, 5, 18, DARK), s.p(x + 1, b - 20, 5, 2, WOOD); bx(s, x + 5, b, w - 6, 11, 5, "#e8e4dc"), s.p(x + 15, b - 16, w - 16, 14, c), s.p(x + 15, b - 16, w - 16, 1, tone(c, 0.25)), s.p(x + 15, b - 5, w - 16, 4, tone(c, -0.2)), s.p(x + 7, b - 15, 7, 8, "#ffffff"), s.p(x + 7, b - 8, 7, 1, "#b8bcc8"); for (let i = 18; i < w - 4; i += 5) s.p(x + i, b - 15, 1, 9, tone(c, -0.12)); },
  valigie: (s, x, b, _w, q) => { const a = pick(["#8c4c2c", "#3c5a7a", "#7a2c3c"], q.seed); const c = pick(["#c8a04c", "#4a6a54", "#6a6a78"], q.seed >> 1); bx(s, x + 2, b, 9, 4, 11, a), s.p(x + 5, b - 17, 3, 2, INK), s.p(x + 2, b - 8, 9, 1, tone(a, 0.3)), bx(s, x + 10, b, 8, 4, 8, c), s.p(x + 12, b - 14, 3, 2, INK), s.p(x + 11, b - 6, 3, 2, "#e8e4d8"); },
  carrello: (s, x, b) => { s.p(x + 3, b - 14, 14, 2, STEEL), s.p(x + 3, b - 6, 14, 2, STEEL), s.p(x + 3, b - 14, 1, 11, IRON), s.p(x + 16, b - 14, 1, 11, IRON), s.p(x + 5, b - 18, 5, 4, "#e8ecf0"), s.p(x + 11, b - 17, 4, 3, "#5ab0a0"), s.p(x + 6, b - 9, 8, 3, "#c84c4c"), s.disc(x + 5, b - 2, 1, 1, INK), s.disc(x + 15, b - 2, 1, 1, INK); },
  spina: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 8, 12, "#6a3c20"), s.p(x + 1, b - 20, w - 2, 3, "#a86c38"), s.p(x + 1, b - 4, w - 2, 1, "#c8a04c"); for (let i = 0; i < 4; i += 1) s.p(x + 4 + i * 14, b - 11, 11, 7, "#7a4a28"), s.p(x + 4 + i * 14, b - 11, 11, 1, "#a87848"); s.p(x + 10, b - 26, 8, 7, "#c8ccd4"), s.p(x + 11, b - 28, 1, 3, "#b83c3c"), s.p(x + 14, b - 28, 1, 3, "#3c6ab8"), s.p(x + 16, b - 28, 1, 3, "#e0b040"); for (let i = 0; i < 5; i += 1) s.p(x + 26 + i * 6, b - 22 + (i % 2), 3, 4, pick(["#e8c060", "#d8e4ec", "#b85a3c"], q.seed + i)), s.p(x + 26 + i * 6, b - 22 + (i % 2), 3, 1, "#ffffff"); },
  sgabelli: (s, x, b, w, q) => { for (let i = 0; i < 3; i += 1) { const X = x + 3 + i * 13; if (X > x + w - 9) break; s.p(X + 3, b - 8, 2, 7, STEEL), s.p(X + 1, b - 2, 6, 1, IRON), s.disc(X + 3.5, b - 9, 4, 2, pick(["#b83c3c", "#3c7a5c"], q.seed)), s.p(X + 1, b - 11, 5, 1, "#f0a090"); } },
  jukebox: (s, x, b, w) => { tall(s, x, b, w, 24, "#7a3450"), s.g(x + 3, b - 28, w - 6, 3, "#ff8ab0", 220), s.g(x + 2, b - 25, 2, 20, "#58e0d0", 200), s.g(x + w - 4, b - 25, 2, 20, "#ffb84a", 200), s.p(x + 5, b - 23, w - 10, 7, "#1c1828"), s.disc(x + 9, b - 20, 3, 2, "#2c2838"), s.dot(x + 9, b - 20, "#e86a5a"); for (let i = 0; i < 4; i += 1) s.p(x + 5, b - 14 + i * 3, w - 10, 1, "#c89a4c"); },
  vetrina: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 8, 6, "#5a4030"), s.p(x + 2, b - 17, w - 4, 11, "#33465c"), s.p(x + 2, b - 17, w - 4, 1, "#a8c8dc"), s.p(x + 2, b - 17, 1, 10, "#7a98b0"); for (let i = 0; i < 6; i += 1) s.p(x + 5 + i * 5, b - 11 + (i % 2) * 2, 3, 2, pick(["#f0d060", "#e8ecf4", "#e06a8a", "#60c8d8"], q.seed + i * 5)), s.dot(x + 5 + i * 5, b - 12 + (i % 2) * 2, "#ffffff"); s.line(x + 7, b - 16, x + 3, b - 10, "#7a98b0"); },
  orologi: (s, x, b, w, q) => { for (let i = 0; i < 2; i += 1) { const X = x + 2 + i * 8; const c = pick([WOOD, DARK, "#6a3a24"], q.seed + i); bx(s, X, b, 8, 3, 23 - i * 3, c), s.disc(X + 3.5, b - 20 + i * 3, 2, 2, "#f0ead8"), s.dot(X + 4, b - 20 + i * 3, INK), s.p(X + 2, b - 15 + i * 3, 4, 10, "#1c1418"); } void w; },
  chitarre: (s, x, b, w, q) => { for (let i = 0; i < 4; i += 1) { const X = x + 3 + i * 9; const c = pick(["#b8542c", "#2c2c38", "#c89a3c", "#7a2c3c"], q.seed + i); s.p(X + 2, b - 32, 1, 9, "#5a3c24"), s.disc(X + 2.5, b - 19, 3, 3, c), s.disc(X + 2.5, b - 23, 2, 2, c), s.dot(X + 2, b - 20, INK), s.p(X + 1, b - 23, 1, 2, tone(c, 0.3)); } bx(s, x + 2, b, w - 4, 3, 5, "#5a4030"); },
  globo: (s, x, b) => { s.p(x + 9, b - 6, 2, 5, WOOD), s.p(x + 5, b - 2, 10, 2, DARK), s.ball(x + 10, b - 12, 6, "#3c7ab0"), s.p(x + 7, b - 15, 4, 3, "#6aa050"), s.p(x + 11, b - 11, 3, 3, "#8ab058"), s.p(x + 6, b - 10, 2, 2, "#6aa050"), s.ring(x + 10, b - 12, 7, 7, "#c89a4c"); },
  partenze: (s, x, b, w) => { s.p(x + 1, b - 33, w - 2, 17, "#1a1c26"), s.p(x + 1, b - 33, w - 2, 1, "#5a6078"); for (let r = 0; r < 4; r += 1) for (let i = 0; i < 11; i += 1) if (grain(i, r, 41) > 0.16) s.g(x + 4 + i * 5, b - 31 + r * 4, 4, 2, i > 8 ? (r % 3 ? "#58e08a" : "#ff6a5a") : "#f0c860", 210); bx(s, x + 2, b, w - 4, 3, 6, "#4a5064"); },
  container: (s, x, b, w, q) => { const c = pick(["#b0482c", "#2c6a8c", "#4c7a44", "#b88c2c", "#6a4a7a"], q.seed); bx(s, x + 1, b, w - 2, 9, 21, c); for (let i = 3; i < w - 4; i += 3) s.p(x + i, b - 19, 1, 17, tone(c, i % 2 ? -0.2 : -0.12)); s.p(x + 8, b - 15, 16, 6, tone(c, 0.12)), s.p(x + 9, b - 13, 13, 1, "#f0ece0"), s.p(x + 9, b - 11, 8, 1, "#f0ece0"), s.p(x + w - 12, b - 19, 1, 17, tone(c, -0.45)), s.p(x + w - 9, b - 18, 1, 15, "#d8dce4"), s.p(x + w - 5, b - 18, 1, 15, "#d8dce4"); },
  bobina: (s, x, b) => { s.disc(x + 10, b - 10, 8, 8, "#a87c48"), s.ring(x + 10, b - 10, 8, 8, "#6a4a28"), s.disc(x + 10, b - 10, 5, 5, "#2a2c38"), s.ring(x + 10, b - 10, 4, 4, "#4c5064"), s.disc(x + 10, b - 10, 1.4, 1.4, "#d8b880"); },
  muletto: (s, x, b, w) => { s.p(x + 4, b - 25, 2, 23, IRON), s.p(x + 9, b - 25, 2, 23, IRON), s.p(x + 1, b - 5, 10, 2, "#8a92a4"), bx(s, x + 11, b - 3, w - 14, 7, 9, "#e0a02c"), s.p(x + 14, b - 28, 18, 2, "#3a3c48"), s.p(x + 14, b - 27, 1, 10, "#3a3c48"), s.p(x + 31, b - 27, 1, 10, "#3a3c48"), s.p(x + 20, b - 20, 7, 5, "#2a2c38"), s.disc(x + 16, b - 3, 3, 3, INK), s.disc(x + 31, b - 3, 3, 3, INK), s.dot(x + 16, b - 3, STEEL), s.dot(x + 31, b - 3, STEEL); },
  merci: (s, x, b, w, q) => shelf(s, x, b, w, "#a8643c", (i, r, X, Y) => { if (i % 3) return; const z = Math.floor(grain(i, r, q.seed) * 90); if (z < 8) return; const c = pick(["#e0b84c", "#c84c44", "#4c8ac0", "#6aa85c", "#e8e4d4", "#8a5cb0"], z); s.p(X, Y + (z % 2), 7, 5 - (z % 2), c), s.p(X, Y + (z % 2), 7, 1, tone(c, 0.24)), s.p(X + 2, Y + 3, 3, 1, tone(c, -0.35)); }),
  cassa: (s, x, b) => { bx(s, x + 2, b, 16, 5, 9, "#7a6a54"), bx(s, x + 5, b - 9, 10, 4, 4, "#3c404c"), s.g(x + 6, b - 20, 8, 3, "#58e0a8", 200), s.p(x + 6, b - 15, 8, 1, "#c8ccd4"), s.p(x + 6, b - 13, 8, 1, "#c8ccd4"); },
  nastro: (s, x, b, w) => { legs(s, x + 2, b, w - 4, 6, IRON), s.p(x, b - 14, w, 9, "#2c2e38"), s.p(x, b - 15, w, 1, "#f0c040"), s.p(x, b - 6, w, 2, "#f0c040"); for (let i = 0; i < w; i += 6) s.p(x + i, b - 6, 3, 2, "#2a2a30"); },
  braccio: (s, x, b) => { bx(s, x + 5, b, 11, 5, 5, "#5a606c"), s.p(x + 8, b - 20, 5, 12, "#e08a2c"), s.p(x + 8, b - 20, 1, 12, "#ffc070"), s.disc(x + 10, b - 20, 3, 3, "#c06a1c"), s.line(x + 10, b - 21, x + 2, b - 26, "#e08a2c", 3), s.disc(x + 2, b - 25, 2, 2, "#3c404c"), s.p(x, b - 23, 2, 4, STEEL), s.p(x + 3, b - 23, 2, 4, STEEL); },
  pressa: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 7, 10, "#4c6a5c"), s.p(x + 4, b - 33, w - 8, 9, "#5c7a6c"), s.p(x + 4, b - 33, w - 8, 1, "#9ab8a8"), s.p(x + 4, b - 26, 4, 10, "#3c5448"), s.p(x + w - 8, b - 26, 4, 10, "#3c5448"), s.p(x + 14, b - 25, 12, 5, "#a0a8b4"), s.p(x + 14, b - 25, 12, 1, "#e0e4ec"), s.p(x + 10, b - 31, 6, 3, "#f0c040"), s.p(x + 12, b - 31, 1, 3, INK), s.p(x + 14, b - 31, 1, 3, INK); },
  postazioni: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 10, 7, "#8c8478"); for (let i = 0; i < 2; i += 1) crt(s, x + 4 + i * 18, b - 11, 12, 10, pick(["#7ae0a8", "#8ac8f0", "#f0c070"], q.seed + i), 3), s.p(x + 4 + i * 18, b - 11, 11, 2, "#d8d4c4"); s.p(x + 17, b - 14, 3, 4, pick(["#e86a5a", "#5a9ae0"], q.seed)); },
  calcetto: (s, x, b, w) => { legs(s, x + 2, b, w - 4, 7, DARK), s.p(x + 1, b - 19, w - 2, 13, "#7a4a28"), s.p(x + 1, b - 19, w - 2, 1, "#c08a50"), s.p(x + 4, b - 17, w - 8, 8, "#3c9a54"), s.p(x + w / 2, b - 17, 1, 8, "#d8f0d8"); for (let i = 0; i < 6; i += 1) s.p(x + 7 + i * 5, b - 21, 1, 15, "#c8ccd4"), s.p(x + 6 + i * 5, b - 15 + (i % 3), 3, 2, i % 2 ? "#d83c3c" : "#3c5ad8"); },
  timbri: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 10, 7, "#7a6444"); paper(s, x + 6, b - 15, 0), paper(s, x + 12, b - 13, 1); for (let i = 0; i < 4; i += 1) s.p(x + 20 + i * 4, b - 17, 2, 3, DARK), s.p(x + 19 + i * 4, b - 14, 3, 1, pick(["#c83c3c", "#3c5ac8"], i + q.seed)); s.p(x + 4, b - 10, 6, 1, "#c83c3c"); },
  pile: (s, x, b, _w, q) => { for (let k = 0; k < 2; k += 1) { const h = 9 + ((q.seed >> k) % 3) * 4; for (let i = 0; i < h; i += 2) s.p(x + 2 + k * 8 + ((i * 3 + q.seed) % 2), b - 2 - i, 8, 2, (i / 2) % 3 ? "#d8d0b8" : pick(["#b88a5c", "#8a9ab8", "#c86a5c"], i + q.seed)), s.p(x + 2 + k * 8 + ((i * 3 + q.seed) % 2), b - 1 - i, 8, 1, "#8a8474"); s.p(x + 2 + k * 8, b - 4 - h, 8, 3, "#ece6d2"); } },
  console: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 6, 9, "#5a6478"), s.p(x + 2, b - 20, w - 4, 8, "#3a4256"); for (let i = 0; i < 3; i += 1) s.g(x + 4 + i * 12, b - 19, 10, 6, i === 1 ? "#0c3a2c" : "#10304a", 220); for (let i = 0; i < 11; i += 1) s.p(x + 4 + i * 3, b - 11, 2, 1, pick(["#ff6a5a", "#58e08a", "#f0c050", "#8ac8f0"], i * 7 + q.seed)); },
  vetrata: (s, x, b) => { s.p(x + 9, b - 14, 2, 13, IRON), s.p(x + 5, b - 2, 10, 2, IRON), s.p(x + 4, b - 19, 12, 5, "#3c4a5c"), s.p(x + 4, b - 19, 12, 1, "#8a9cb8"), s.p(x + 3, b - 18, 2, 3, "#a8c8e0"), s.p(x + 15, b - 18, 2, 3, "#a8c8e0"); },
  sbarre: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 4, 26, "#3a3c40"), s.p(x + 3, b - 25, w - 6, 24, "#17181e"), s.p(x + 5, b - 9, 14, 3, "#6a5c48"), s.p(x + 5, b - 12, 5, 3, "#b8b4a8"), s.p(x + w - 11, b - 8, 5, 6, "#b8bcc4"); for (let i = 3; i < w - 3; i += 4) s.p(x + i, b - 25, 1, 24, "#9aa2b0"), s.p(x + i + 1, b - 25, 1, 24, "#4c525e"); s.p(x + 3, b - 14, w - 6, 1, "#9aa2b0"), s.p(x + w / 2, b - 15, 4, 4, "#c8a04c"); },
  giudice: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 7, 18, "#6a3c1e"), s.p(x + 5, b - 14, w - 10, 11, "#7c4a28"), s.p(x + 5, b - 14, w - 10, 1, "#b07a44"), s.p(x + w / 2 - 6, b - 35, 12, 13, "#5a2c1a"), s.p(x + w / 2 - 5, b - 34, 10, 10, "#8c2c34"), s.disc(x + w / 2, b - 8, 4, 4, "#c89a4c"), s.p(x + w / 2 - 2, b - 9, 5, 1, "#6a4420"), s.p(x + 10, b - 24, 6, 2, "#8c5c34"), s.p(x + 14, b - 26, 3, 4, "#b07a44"), s.p(x + w - 16, b - 24, 8, 3, "#ece6d2"); },
  panche: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 6, 5, "#8a5a30"), s.p(x + 1, b - 17, w - 2, 7, "#7a4c26"), s.p(x + 1, b - 17, w - 2, 1, "#b8844c"); for (let i = 14; i < w - 4; i += 14) s.p(x + i, b - 16, 1, 6, "#4a2c18"); },
  bilancia: (s, x, b) => { bx(s, x + 5, b, 10, 4, 6, "#5a4030"), s.p(x + 9, b - 26, 2, 17, "#d8b050"), s.p(x + 3, b - 25, 14, 1, "#f0d070"), s.sag(x + 1, b - 18, x + 6, b - 18, 2, "#d8b050"), s.sag(x + 13, b - 16, x + 18, b - 16, 2, "#d8b050"), s.line(x + 3, b - 25, x + 1, b - 18, "#a88838"), s.line(x + 3, b - 25, x + 6, b - 18, "#a88838"), s.line(x + 16, b - 25, x + 13, b - 16, "#a88838"), s.line(x + 16, b - 25, x + 18, b - 16, "#a88838"); },
  mappa: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 13, 6, "#5a4a3c"), s.p(x + 4, b - 18, w - 8, 10, "#c8bc94"), s.p(x + 4, b - 18, w - 8, 1, "#ece0b8"); for (let i = 0; i < 5; i += 1) s.line(x + 6 + i * 9, b - 18, x + 10 + i * 9, b - 9, "#8c9a78"); s.line(x + 5, b - 13, x + w - 6, b - 15, "#6a9ab8", 2); for (let i = 0; i < 5; i += 1) s.p(x + 9 + i * 10, b - 17 + Math.floor(grain(i, q.seed, 2) * 7), 2, 2, i % 2 ? "#d83c3c" : "#3c5ad8"); },
  radio: (s, x, b, w, q) => { tall(s, x, b, w, 23, "#4a5448"); for (let i = 0; i < 3; i += 1) s.p(x + 4, b - 21 + i * 7, w - 8, 5, "#262c28"), s.g(x + 5, b - 20 + i * 7, 5, 2, pick(["#f0b050", "#58e08a"], i + q.seed), 210), s.disc(x + 13, b - 19 + i * 7, 1, 1, "#c8ccc4"); s.line(x + 15, b - 28, x + 18, b - 40, "#c8ccd4"); },
  sportello: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 6, 11, pick(["#6a5a44", "#546278"], q.seed)), s.p(x + 2, b - 31, w - 4, 15, "#5c7a8c"), s.p(x + 2, b - 31, w - 4, 2, "#a8a090"), s.p(x + 3, b - 28, 6, 9, "#8ab0c0"), s.disc(x + w / 2, b - 19, 4, 2, "#1c2430"), s.p(x + w / 2 - 6, b - 36, 13, 5, "#1c2030"), s.g(x + w / 2 - 4, b - 35, 9, 3, "#f0c050", 200); },
  numeri: (s, x, b) => { s.p(x + 8, b - 14, 4, 13, "#8a8c94"), s.p(x + 5, b - 2, 10, 2, IRON), s.p(x + 4, b - 25, 12, 12, "#c83c3c"), s.p(x + 4, b - 25, 12, 1, "#f08a7a"), s.p(x + 6, b - 22, 8, 4, "#f0ece0"), s.p(x + 9, b - 14, 3, 5, "#f0ece0"), s.p(x + 8, b - 21, 1, 2, INK), s.p(x + 11, b - 21, 1, 2, INK); },
  banchi: (s, x, b, w, q) => { for (let i = 0; i < 2; i += 1) { const X = x + 2 + i * 19; table(s, X, b, 17, 9, 6, "#c8a068"); if ((q.seed >> i) % 2) s.p(X + 4, b - 13, 7, 4, "#e8e4d4"), s.p(X + 7, b - 13, 1, 4, "#a8a490"); else s.p(X + 5, b - 12, 5, 3, pick(["#4c8ac0", "#c84c44"], q.seed)); s.p(X + 13, b - 14, 2, 2, "#e06a5a"); } },
  cattedra: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 9, 10, "#8a5c34"), s.p(x + 5, b - 8, w - 10, 6, "#7a4e2a"), s.p(x + 7, b - 16, 9, 4, "#e8e4d4"), s.p(x + 11, b - 16, 1, 4, "#a8a490"), s.disc(x + 28, b - 15, 2, 2, "#d8343c"), s.dot(x + 28, b - 18, "#4a8a3c"), s.dot(x + 27, b - 16, "#ff9a8a"); },
  scheletro: (s, x, b) => { s.p(x + 14, b - 32, 1, 30, IRON), s.p(x + 7, b - 2, 9, 2, IRON), s.disc(x + 10, b - 27, 3, 3, "#ece6d0"), s.dot(x + 9, b - 27, INK), s.dot(x + 11, b - 27, INK), s.p(x + 9, b - 24, 3, 1, "#c8c0a4"), s.p(x + 10, b - 23, 1, 12, "#ece6d0"); for (let i = 0; i < 4; i += 1) s.p(x + 7, b - 21 + i * 2, 7, 1, "#ece6d0"); s.p(x + 5, b - 21, 1, 8, "#d8d0b8"), s.p(x + 15, b - 21, 1, 8, "#d8d0b8"), s.p(x + 8, b - 12, 5, 2, "#ece6d0"), s.p(x + 8, b - 10, 1, 8, "#ece6d0"), s.p(x + 12, b - 10, 1, 8, "#d8d0b8"); },
  libri: (s, x, b, w, q) => shelf(s, x, b, w, "#6a4426", books(q.seed + 3)(s)),
  leggio: (s, x, b) => { s.p(x + 9, b - 11, 2, 10, WOOD), s.p(x + 5, b - 2, 10, 2, DARK), s.p(x + 3, b - 18, 14, 8, "#a87848"), s.p(x + 4, b - 18, 6, 7, "#f0ead8"), s.p(x + 11, b - 18, 5, 7, "#e4dcc4"), s.p(x + 5, b - 16, 4, 1, "#9a9484"), s.p(x + 5, b - 14, 4, 1, "#9a9484"), s.p(x + 12, b - 16, 3, 1, "#9a9484"); },
  barella: (s, x, b, w, q) => { legs(s, x + 3, b, w - 6, 5, STEEL), s.p(x + 1, b - 16, w - 2, 12, "#e4ecf0"), s.p(x + 1, b - 16, w - 2, 1, "#ffffff"), s.p(x + 1, b - 6, w - 2, 2, "#8a98a8"), s.p(x + 14, b - 15, w - 17, 9, pick(["#8ac0c8", "#a8c8a0", "#c8b8d8"], q.seed)), s.p(x + 3, b - 14, 8, 7, "#ffffff"), s.p(x + 3, b - 8, 8, 1, "#b8c4d0"), s.p(x, b - 20, 2, 16, "#b8c4d0"), s.p(x + w - 2, b - 14, 2, 10, "#8a98a8"); },
  flebo: (s, x, b) => { s.p(x + 9, b - 30, 1, 28, "#c8d0d8"), s.p(x + 5, b - 2, 10, 1, "#8a94a4"), s.p(x + 6, b - 30, 8, 1, "#c8d0d8"), s.p(x + 5, b - 28, 4, 7, "#d8ecf4"), s.p(x + 5, b - 24, 4, 3, "#8ad0e0"), s.line(x + 7, b - 21, x + 12, b - 10, "#a8c8d8"), s.disc(x + 5, b - 2, 1, 1, INK), s.disc(x + 14, b - 2, 1, 1, INK); },
  medicine: (s, x, b, w, q) => { shelf(s, x, b, w, "#d8e0e4", (i, r, X, Y) => { const z = Math.floor(grain(i, r, q.seed) * 70); if (z < 6) return; s.p(X, Y + 1 + (z % 2), 2, 4 - (z % 2), pick(["#e86a6a", "#6aa8e0", "#f0e8d8", "#6ac08a", "#e8b84c"], z)); }), s.p(x + w - 11, b - 27, 7, 7, "#3ca05c"), s.p(x + w - 9, b - 26, 3, 5, "#ffffff"), s.p(x + w - 10, b - 25, 5, 3, "#ffffff"); },
  alambicchi: (s, x, b, w) => { table(s, x + 1, b, w - 2, 10, 7, "#d0d4d8"); s.disc(x + 9, b - 16, 3, 3, "#58c088"), s.p(x + 8, b - 22, 2, 4, "#b8e0e8"), s.disc(x + 19, b - 15, 3, 2, "#e08a3c"), s.p(x + 18, b - 21, 2, 4, "#b8e0e8"), s.line(x + 10, b - 22, x + 18, b - 20, "#b8e0e8"), s.p(x + 26, b - 18, 9, 5, "#8a6a4c"), s.p(x + 28, b - 21, 2, 4, "#c84c8a"), s.p(x + 32, b - 21, 2, 4, "#5a8ae0"); },
  mixer: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 12, 7, "#3c4050"); for (let i = 0; i < 16; i += 1) s.p(x + 4 + i * 3.4, b - 18, 1, 9, "#1c1e28"), s.p(x + 3.6 + i * 3.4, b - 17 + Math.floor(grain(i, q.seed, 8) * 7), 2, 2, pick(["#e8e8f0", "#ff6a5a", "#f0c050", "#5ac8e0"], i >> 2)); s.g(x + 4, b - 5, w - 8, 2, "#58e08a", 160); },
  telecamera: (s, x, b) => { s.line(x + 10, b - 13, x + 4, b - 1, IRON), s.line(x + 10, b - 13, x + 16, b - 1, IRON), s.p(x + 10, b - 13, 1, 11, STEEL), bx(s, x + 4, b - 13, 13, 4, 7, "#2c3040"), s.p(x + 1, b - 21, 4, 5, "#4a5268"), s.p(x + 1, b - 20, 1, 3, "#8ac8f0"), s.g(x + 14, b - 23, 2, 2, "#ff3a4a", 255); },
  scena: (s, x, b, w) => { sofa(s, x, b, 22, "#b8543c"), sofa(s, x + w - 22, b, 22, "#b8543c"), table(s, x + 23, b, w - 46, 6, 4, "#d8c8a0"), s.p(x + w / 2 - 2, b - 15, 4, 6, "#4a7ab0"), s.p(x + w / 2 - 3, b - 20, 2, 5, "#e86a80"), s.p(x + w / 2 + 1, b - 19, 2, 4, "#f0d060"); },
  rotativa: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 7, 22, "#4a5c54"); for (let i = 0; i < 4; i += 1) s.disc(x + 9 + i * 14, b - 13, 5, 5, "#8a94a0"), s.disc(x + 9 + i * 14, b - 13, 4, 4, "#d8d4c4"), s.dot(x + 9 + i * 14, b - 13, INK); s.p(x + 3, b - 7, w - 6, 3, "#ece8d8"); for (let i = 0; i < w - 12; i += 7) s.p(x + 6 + i, b - 6, 4, 1, "#8a8678"); s.g(x + w - 9, b - 26, 3, 2, "#58e08a"); },
  balle: (s, x, b) => { s.cyl(x + 2, b - 17, 16, 15, "#d8d0bc"), s.disc(x + 9.5, b - 17, 7, 3, "#ece4d0"), s.ring(x + 9.5, b - 17, 4, 2, "#b8b09c"), s.disc(x + 9.5, b - 17, 1.4, 1, INK), s.p(x + 2, b - 9, 16, 1, "#a8a08c"); },
  luminoso: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 12, 6, "#5a5c68"), s.g(x + 4, b - 17, w - 8, 9, "#e8f0e8", 190); for (let i = 0; i < 4; i += 1) s.g(x + 6 + i * 8, b - 16 + (i % 2) * 3, 6, 4, pick(["#3a3c48", "#6a5a4c", "#4c5a6c"], i + q.seed), 60); s.p(x + 32, b - 21, 1, 7, INK), s.disc(x + 32, b - 21, 2, 1, "#c84c3c"); },
  trasformatore: (s, x, b, w) => { bx(s, x + 2, b, w - 4, 8, 18, "#6a7462"); for (let i = 6; i < w - 8; i += 4) s.p(x + i, b - 15, 2, 13, tone("#6a7462", -0.3)); for (let i = 0; i < 3; i += 1) { const X = x + 8 + i * 11; for (let k = 0; k < 4; k += 1) s.p(X - 2 + (k % 2), b - 28 - k * 3, 5 - (k % 2) * 2, 2, "#b86a44"); s.p(X, b - 41, 1, 3, "#d8dce4"); } s.p(x + 14, b - 13, 12, 7, "#f0c040"), s.line(x + 21, b - 12, x + 18, b - 9, INK), s.line(x + 18, b - 9, x + 21, b - 9, INK), s.line(x + 21, b - 9, x + 18, b - 7, INK); },
  leve: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 5, 23, "#5c6450"); s.p(x + 3, b - 21, w - 6, 7, "#22261e"); for (let i = 0; i < 4; i += 1) s.disc(x + 10 + i * 13, b - 18, 3, 3, "#ece8d8"), s.line(x + 10 + i * 13, b - 18, x + 11 + i * 13 + (i % 2), b - 20, "#c83c3c"); for (let i = 0; i < 8; i += 1) { const up = (q.seed >> i) & 1; s.p(x + 6 + i * 6.5, b - 11, 2, 8, "#22261e"), s.p(x + 6 + i * 6.5, b - (up ? 13 : 6), 2, 4, i === 5 ? "#d83c3c" : "#d8dce4"), s.p(x + 5 + i * 6.5, b - (up ? 14 : 3), 4, 2, i === 5 ? "#ff6a5a" : "#3a3c44"); } },
  isolatori: (s, x, b) => { for (let i = 0; i < 2; i += 1) { const X = x + 5 + i * 9; s.p(X - 2, b - 3, 6, 3, IRON); for (let k = 0; k < 6; k += 1) s.p(X - 2 + (k % 2), b - 6 - k * 3, 6 - (k % 2) * 2, 2, k % 2 ? "#7a4a38" : "#b0644a"), s.p(X - 2 + (k % 2), b - 6 - k * 3, 1, 2, "#e8a888"); s.disc(X + 1, b - 24, 2, 2, "#d8dce4"); } },
  pompa: (s, x, b, w, q) => { const c = pick(["#3c7a9c", "#4c8a64"], q.seed); bx(s, x + 2, b, w - 4, 4, 4, IRON), s.tube(x + 4, b - 18, 18, 13, c), s.p(x + 7, b - 18, 1, 13, tone(c, -0.35)), s.p(x + 17, b - 18, 1, 13, tone(c, -0.35)), s.disc(x + 28, b - 12, 7, 7, tone(c, 0.12)), s.disc(x + 28, b - 12, 4, 4, tone(c, -0.25)), s.disc(x + 28, b - 12, 1.4, 1.4, "#d8dce4"), s.p(x + 26, b - 28, 5, 10, tone(c, -0.12)), s.p(x + 25, b - 29, 7, 2, STEEL); },
  vasca: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 12, 5, "#8a949c"), s.p(x + 3, b - 16, w - 6, 9, "#1c5a7c"), s.p(x + 3, b - 16, w - 6, 1, "#10384c"), s.p(x + 3, b - 8, w - 6, 1, "#4c9cc0"); },
  valvole: (s, x, b, w) => { s.tube(x, b - 28, w, 4, "#5a8a9c"), s.tube(x, b - 20, w, 4, "#b06a4c"), s.p(x + 8, b - 18, 4, 18, "#4c7484"), s.p(x + 28, b - 26, 4, 26, "#8c5038"); for (const [i, c, y] of [[10, "#d83c3c", 14], [30, "#3c6ad8", 12]] as const) s.ring(x + i, b - y, 5, 4, c), s.ring(x + i, b - y, 4, 3, tone(c, 0.3)), s.line(x + i - 4, b - y, x + i + 4, b - y, c), s.line(x + i, b - y - 3, x + i, b - y + 3, c); s.disc(x + 20, b - 26, 3, 3, "#f0ece0"), s.line(x + 20, b - 26, x + 22, b - 28, "#d83c3c"); },
  plastico: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 14, 6, "#6a5a44"), s.p(x + 3, b - 19, w - 6, 11, "#3c4a44"); s.p(x + 3, b - 14, w - 6, 2, "#22262c"), s.p(x + 18, b - 19, 2, 11, "#22262c"), s.p(x + 40, b - 19, 2, 11, "#22262c"); for (let i = 0; i < 9; i += 1) { const X = x + 5 + (i % 5) * 11; const h = 3 + Math.floor(grain(i, q.seed, 2) * 6); s.p(X, b - (i < 5 ? 15 : 9) - h, 5, h, pick(["#c8bca4", "#a8685a", "#8a9ab0"], i + q.seed)), s.p(X, b - (i < 5 ? 15 : 9) - h, 5, 1, "#f0e8d4"); } },
  semaforo: (s, x, b) => { s.p(x + 9, b - 14, 2, 13, IRON), s.p(x + 5, b - 2, 10, 2, IRON), s.p(x + 6, b - 32, 8, 19, "#2c3430"), s.p(x + 6, b - 32, 8, 1, "#6a7870"); for (let i = 0; i < 3; i += 1) s.disc(x + 9.5, b - 28 + i * 6, 2, 2, ["#5a1c1c", "#5a4a14", "#1c4a28"][i]!); },
  centralino: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 7, 10, "#6a4a30"), s.p(x + 2, b - 32, w - 4, 16, "#3c3430"), s.p(x + 2, b - 32, w - 4, 1, "#a88458"); for (let r = 0; r < 4; r += 1) for (let i = 0; i < 16; i += 1) s.dot(x + 6 + i * 3.2, b - 30 + r * 3, grain(i, r, q.seed) > 0.75 ? "#ffd060" : "#8a8070"); for (let i = 0; i < 5; i += 1) s.sag(x + 7 + i * 10, b - 26 + (i % 3) * 3, x + 14 + i * 9, b - 14, 3, pick(["#c83c3c", "#e0b040", "#3c8a5c"], i)); },
  permutatore: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 6, 25, "#3c4048"); for (let i = 0; i < 9; i += 1) s.p(x + 3 + i * 4, b - 24, 3, 22, i % 2 ? "#565c68" : "#4a505c"); for (let i = 0; i < 16; i += 1) { const X = x + 4 + grain(i, q.seed, 1) * (w - 14); s.sag(X, b - 22 + (i % 7) * 3, X + 8, b - 20 + (i % 6) * 3, 2, pick(["#e0604c", "#e0c04c", "#5ab0e0", "#e8e8f0", "#6ac07a"], i)); } },
  cassette: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 5, 25, "#a08a54"); for (let r = 0; r < 4; r += 1) for (let i = 0; i < 5; i += 1) { const X = x + 3 + i * 7; const Y = b - 23 + r * 6; s.p(X, Y, 6, 5, (i * 3 + r + q.seed) % 11 === 0 ? "#5a4c30" : "#c8ae70"), s.p(X, Y, 6, 1, "#ecd89c"), s.p(X + 5, Y, 1, 5, "#7a6840"), s.dot(X + 2, Y + 2, INK), s.dot(X + 3, Y + 2, "#5a4c30"); } },
  preziosi: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 11, 7, "#4c3a5c"), s.p(x + 3, b - 17, w - 6, 9, "#2c4a3c"); for (let i = 0; i < 4; i += 1) s.p(x + 6 + (i % 2) * 7, b - 15 + (i >> 1) * 3, 6, 3, "#f0c850"), s.p(x + 6 + (i % 2) * 7, b - 15 + (i >> 1) * 3, 6, 1, "#fff0a8"); for (let i = 0; i < 5; i += 1) s.p(x + 23 + (i % 3) * 4, b - 15 + (i % 2) * 4, 2, 2, pick(["#e84c6a", "#5ae0f0", "#6af08a", "#f0f0ff"], i + q.seed)); },
  scambi: (s, x, b, w, q) => { bx(s, x + 1, b, w - 2, 8, 9, "#3c5a4a"), s.p(x + 1, b - 18, w - 2, 2, "#c8a850"); for (let i = 0; i < 3; i += 1) crt(s, x + 5 + i * 19, b - 13, 12, 9, i === q.seed % 3 ? "#ff7a6a" : "#7ae08a", 3); for (let i = 0; i < 4; i += 1) s.p(x + 4 + i * 14, b - 5, 5, 2, "#e8e4d0"); },
  listino: (s, x, b, w, q) => { s.p(x + 1, b - 33, w - 2, 17, "#10141a"), s.p(x + 1, b - 33, w - 2, 1, "#c8a850"), s.p(x + 1, b - 17, w - 2, 1, "#c8a850"); let y = b - 24; for (let i = 0; i < w - 8; i += 1) { const v = y + Math.round((grain(i >> 1, q.seed, 6) - 0.5) * 3.4); y = Math.max(b - 30, Math.min(b - 20, v)); s.g(x + 4 + i, y, 1, 1, (q.seed + (i >> 4)) % 2 ? "#ff6a5a" : "#58e08a", 230); } bx(s, x + 2, b, w - 4, 3, 5, "#4a4234"); },
  schermo: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 8, 9, "#48544c"), s.disc(x + 12, b - 17, 9, 6, "#22302a"), s.disc(x + 12, b - 17, 8, 5, "#0a2a18"); s.g(x + 24, b - 20, 11, 7, "#0c2c20", 220); for (let i = 0; i < 6; i += 1) s.p(x + 24 + i * 2, b - 11, 1, 1, i % 2 ? "#f0c050" : "#ff6a5a"), s.p(x + 5 + i * 5, b - 6, 3, 3, "#5c6a60"); },
  mappamuro: (s, x, b, w, q) => { s.p(x + 1, b - 34, w - 2, 19, "#12283c"), s.p(x + 1, b - 34, w - 2, 1, "#5a7a98"); for (let i = 0; i < 90; i += 1) { const X = grain(i, 3, 11); const Y = grain(i, 5, 12); if (Math.sin(X * 9 + 1) + Math.cos(Y * 6 + X * 4) > 0.25) s.g(x + 3 + X * (w - 8), b - 32 + Y * 14, 2, 1, "#4c9c8c", 190); } for (let i = 0; i < 5; i += 1) s.g(x + 6 + grain(i, q.seed, 1) * (w - 14), b - 31 + grain(i, q.seed, 2) * 12, 1, 1, i % 2 ? "#ffb84a" : "#ff5a5a"); bx(s, x + 2, b, w - 4, 3, 5, "#3c4450"); },
  cappa: (s, x, b, w) => { bx(s, x + 1, b, w - 2, 7, 11, "#b8c0c8"), s.p(x + 2, b - 34, w - 4, 6, "#8a949c"), s.p(x + 12, b - 42, 14, 8, "#a0aab4"), s.p(x + 3, b - 28, w - 6, 11, "#3c5a6c"), s.p(x + 3, b - 28, w - 6, 1, "#c8e4f0"), s.p(x + 9, b - 20, 4, 4, "#58e0a0"), s.p(x + 10, b - 23, 2, 3, "#c8e4ec"), s.p(x + 20, b - 20, 5, 4, "#e08ac0"), s.p(x + 30, b - 22, 2, 6, "#c8a04c"), s.g(x + 12, b - 27, 14, 1, "#e0f4ff", 220); },
  provette: (s, x, b, w, q) => { table(s, x + 1, b, w - 2, 10, 7, "#c8d0d4"); s.p(x + 5, b - 15, 15, 3, "#a87c4c"); for (let i = 0; i < 5; i += 1) s.p(x + 6 + i * 3, b - 20, 2, 6, "#d8ecf4"), s.p(x + 6 + i * 3, b - 17, 2, 3, pick(["#e84c5a", "#5ac0e0", "#8ae05a", "#e0a03c", "#b05ae0"], i + q.seed)); s.p(x + 25, b - 21, 3, 7, "#3c4450"), s.p(x + 23, b - 23, 4, 4, "#5a6474"), s.p(x + 24, b - 14, 9, 2, "#3c4450"), s.p(x + 27, b - 17, 5, 1, "#8a94a4"); },
  cavie: (s, x, b, _w, q) => { bx(s, x + 2, b, 16, 4, 7, "#6a7078"), bx(s, x + 3, b - 8, 14, 4, 9, "#8a929c"), s.p(x + 4, b - 16, 12, 7, "#2a2420"); s.p(x + 6, b - 12, 5, 3, q.seed % 2 ? "#f0ece4" : "#b08a5c"), s.dot(x + 10, b - 12, "#e05a6a"), s.p(x + 11, b - 11, 2, 1, "#e0a0a0"); for (let i = 0; i < 6; i += 1) s.p(x + 4 + i * 2, b - 16, 1, 7, "#b8c0c8"); },
  reattore: (s, x, b, w) => { bx(s, x + 3, b, w - 6, 6, 5, "#4a5460"), s.cyl(x + 7, b - 32, w - 14, 24, "#3c6474"), s.disc(x + w / 2, b - 32, (w - 14) / 2, 3, "#a8b8c4"), s.g(x + 12, b - 27, w - 24, 15, "#2ad0b0", 200), s.g(x + 13, b - 27, 3, 15, "#a8fff0", 230), s.p(x + 7, b - 11, w - 14, 3, "#a8b8c4"); },
  nastri: (s, x, b, w, q) => { tall(s, x, b, w, 26, "#b8b4a4"), s.p(x + 3, b - 25, w - 6, 14, "#2c3038"), s.disc(x + 7, b - 20, 3, 3, "#8a7a64"), s.disc(x + 13, b - 16, 3, 3, "#8a7a64"), s.dot(x + 7, b - 20, "#e8e8f0"), s.dot(x + 13, b - 16, "#e8e8f0"), s.p(x + 4, b - 9, w - 8, 1, pick(["#c84c3c", "#3c6ac8"], q.seed)), s.p(x + 4, b - 6, 5, 3, "#8a8678"); },
  torre: (s, x, b, w, q) => { bx(s, x + 2, b, w - 4, 7, 24, "#22283a"), s.p(x + 3, b - 23, w - 6, 21, "#2e3650"); for (let i = 0; i < 5; i += 1) s.p(x + 4, b - 21 + i * 4, w - 8, 2, "#1a2032"); s.g(x + 3, b - 23, 1, 21, pick(["#3ac8f0", "#b05af0", "#58e08a"], q.seed), 200); },
  freddo: (s, x, b, w) => { tall(s, x, b, w, 24, "#a8b4bc"); for (let i = 0; i < 5; i += 1) s.p(x + 4, b - 22 + i * 2, w - 8, 1, "#5a6874"); s.g(x + 4, b - 10, 6, 3, "#8ae0ff", 200), s.disc(x + 13, b - 5, 2, 2, "#6a7884"); },
};

// ------------------------------------------------------------------ quello che si muove
type Live = (s: Pix, x: number, b: number, w: number, t: number, q: Q) => void;
const blink = (t: number, k: number, per: number) => (t / per + grain(k, 7, 3) * 9) % 1;
export const LIVE: Partial<Record<ObjKind, Live>> = {
  rack: (s, x, b, w, t, q) => { for (let i = 0; i < 6; i += 1) for (let k = 0; k < 3; k += 1) if (blink(t, i * 5 + k + q.seed, 380 + k * 170) < 0.6) s.g(x + 5 + k * 3, b - 22 + i * 3, 1, 1, k === 2 ? "#ffb84a" : "#58f08a"); void w; },
  torre: (s, x, b, w, t, q) => { for (let i = 0; i < 5; i += 1) if (blink(t, i + q.seed, 520) < 0.7) s.g(x + w - 7, b - 21 + i * 4, 2, 1, i % 2 ? "#58f08a" : "#3ac8f0"); },
  nastri: (s, x, b, _w, t, q) => { const a = t / 420 + q.seed; for (const [i, j] of [[7, 20], [13, 16]] as const) s.dot(x + i + Math.cos(a) * 2, b - j + Math.sin(a) * 2, "#f0ece0"), s.dot(x + i - Math.cos(a) * 2, b - j - Math.sin(a) * 2, "#f0ece0"); },
  monitor: (s, x, b, _w, t) => { for (let i = 0; i < 3; i += 1) { const X = x + 4 + i * 12; s.g(X, b - 19, 8, 7, i === Math.floor(t / 2400) % 3 ? "#3c5a54" : "#24403c"); s.g(X + 1, b - 15, 6, 2, "#5a8074"), s.g(X + ((t / 500 + i * 3) % 7), b - 17, 1, 3, "#a8d8c8"); if (blink(t, i, 90) < 0.3) s.g(X, b - 19 + ((t / 60 + i * 5) % 7), 8, 1, "#7aa898"); } },
  computer: (s, x, b, _w, t, q) => { if (!q.used && blink(t, x, 900) < 0.5) s.g(x + 8, b - 12, 2, 1, "#c8ffe0"); },
  postazioni: (s, x, b, _w, t) => { for (let i = 0; i < 2; i += 1) if (blink(t, x + i, 800) < 0.5) s.g(x + 7 + i * 18, b - 14, 2, 1, "#ffffff"); },
  slot: (s, x, b, w, t, q) => { for (let i = 0; i < 5; i += 1) s.g(x + 4 + i * 3, b - 30, 1, 1, (Math.floor(t / 220) + i) % 3 ? "#8a5a20" : "#fff0a0"); if (blink(t, q.seed, 3000) < 0.2) s.g(x + 5 + (Math.floor(t / 80) % 3) * 4, b - 19, 3, 4, "#ffffff"); void w; },
  jukebox: (s, x, b, w, t) => { const c = ["#ff8ab0", "#ffb84a", "#58e0d0", "#b08aff"]; for (let i = 0; i < 5; i += 1) s.g(x + 2, b - 25 + i * 4, 2, 3, c[(Math.floor(t / 260) + i) % 4]!), s.g(x + w - 4, b - 25 + i * 4, 2, 3, c[(Math.floor(t / 260) + i + 2) % 4]!); },
  orologi: (s, x, b, _w, t, q) => { for (let i = 0; i < 2; i += 1) s.p(x + 5 + i * 8 + Math.round(Math.sin(t / 420 + i * 1.7 + q.seed) * 1.4), b - 9 + i * 3, 2, 2, "#e0b850"); },
  orologio: (s, x, b, _w, t) => { const a = (t / 60000) * 6.283; s.line(x + 10, b - 12, x + 10 + Math.round(Math.sin(a) * 3), b - 12 - Math.round(Math.cos(a) * 3), "#c83c3c"), s.line(x + 10, b - 12, x + 9, b - 14, INK); },
  partenze: (s, x, b, w, t) => { if (blink(t, 4, 2600) < 0.12) { const r = Math.floor(t / 2600) % 4; for (let i = 0; i < 9; i += 1) if ((t / 60 + i) % 2 < 1) s.g(x + 4 + i * 5, b - 31 + r * 4, 4, 2, "#8a7440"); } void w; },
  console: (s, x, b, _w, t, q) => { const a = t / 700 + q.seed; s.line(x + 21, b - 16, x + 21 + Math.round(Math.cos(a) * 4), b - 16 + Math.round(Math.sin(a) * 2), "#58f0a0"); for (let i = 0; i < 2; i += 1) s.g(x + 5 + i * 24 + ((t / 900 + i * 4) % 8), b - 17 + i, 1, 1, "#8ad8ff"); },
  schermo: (s, x, b, _w, t, q) => { const o = s.self; s.self = 255; const a = t / 900 + q.seed; for (let k = 0; k < 5; k += 1) s.line(x + 12, b - 17, x + 12 + Math.round(Math.cos(a - k * 0.12) * 7), b - 17 + Math.round(Math.sin(a - k * 0.12) * 4), tone("#58f0a0", -k * 0.18)); for (let i = 0; i < 3; i += 1) { const z = ((a - i * 2.1) % 6.283 + 6.283) % 6.283; if (z < 2.4) s.dot(x + 12 + Math.cos(i * 2.1) * 5, b - 17 + Math.sin(i * 2.1) * 3, z < 1 ? "#e0ffe8" : "#58c088"); } for (let i = 0; i < 9; i += 1) s.dot(x + 25 + i, b - 17 + Math.round(Math.sin(t / 200 + i) * 2), "#58f0a0"); s.self = o; },
  mappamuro: (s, x, b, w, t, q) => { for (let i = 0; i < 5; i += 1) if (blink(t, i + q.seed, 1300) < 0.4) { const X = x + 6 + grain(i, q.seed, 1) * (w - 14); const Y = b - 31 + grain(i, q.seed, 2) * 12; s.g(X - 1, Y, 3, 1, "#ffd8a0"), s.g(X, Y - 1, 1, 3, "#ffd8a0"); } },
  listino: (s, x, b, w, t, q) => { for (let i = 0; i < 7; i += 1) s.g(x + 4 + ((i * 9 - Math.floor(t / 90) + 9000) % (w - 10)), b - 19, 5, 1, (i + q.seed) % 2 ? "#ff8a7a" : "#8af0a8"); },
  semaforo: (s, x, b, _w, t, q) => { const k = Math.floor(t / 1600 + q.seed) % 3; const o = s.self; s.self = 255; s.disc(x + 9.5, b - 28 + k * 6, 2, 2, ["#ff4a3a", "#ffc83a", "#4af07a"][k]!); s.self = o; },
  plastico: (s, x, b, w, t) => { for (let i = 0; i < 6; i += 1) s.g(x + 4 + ((t / (70 + i * 9) + i * 11) % (w - 9)), b - 14 + (i % 2), 2, 1, i % 2 ? "#ff6a5a" : "#fff0c0"); },
  centralino: (s, x, b, _w, t, q) => { for (let i = 0; i < 6; i += 1) if (blink(t, i + q.seed, 700) < 0.4) s.g(x + 6 + Math.floor(grain(i, q.seed, 9) * 16) * 3.2, b - 30 + Math.floor(grain(i, q.seed, 10) * 4) * 3, 1, 1, "#fff0a0"); },
  nastro: (s, x, b, w, t) => { for (let i = 0; i < 4; i += 1) { const X = x + ((t / 45 + i * 16) % (w - 6)); s.p(X, b - 14, 6, 5, i % 2 ? "#b8bcc8" : "#c88a4c"), s.p(X, b - 14, 6, 1, "#f0ece0"); } for (let i = 0; i < 10; i += 1) s.p(x + ((t / 45 + i * 6) % w), b - 8, 1, 1, "#5a5e6c"); },
  vasca: (s, x, b, w, t) => { for (let i = 0; i < 7; i += 1) s.p(x + 5 + ((i * 13 + t / 160) % (w - 14)), b - 15 + (i % 4) * 2, 5, 1, i % 2 ? "#3c8cb4" : "#6ac0dc"); },
  fontana: (s, x, b, w, t) => { for (let i = 0; i < 12; i += 1) { const k = ((t / 700 + i / 12) % 1); const d = i % 2 ? 1 : -1; s.p(x + w / 2 + d * k * (6 + (i % 3) * 3), b - 23 + (k * k * 16 - k * 5), 1, 2, "#a8dcf4"); } },
  caffe: (s, x, b, _w, t, q) => { if (q.used || blink(t, x, 2000) < 0.5) s.g(x + 4, b - 15, 2, 1, "#a8ffc8"); },
  reattore: (s, x, b, w, t) => { for (let i = 0; i < 6; i += 1) { const k = (t / (900 + i * 130) + i / 6) % 1; s.g(x + 13 + (i * 5) % (w - 26), b - 13 - k * 13, 1, 1, "#e0fff8"); } },
  freddo: (s, x, b, _w, t) => { s.dot(x + 13 + Math.round(Math.cos(t / 90)), b - 5 + Math.round(Math.sin(t / 90)), "#d8e4ec"); },
  telecamera: (s, x, b, _w, t) => { if (blink(t, 2, 1000) < 0.5) s.g(x + 14, b - 23, 2, 2, "#5a1a20"); },
  sirena: (s, x, b, _w, t, q) => { if (q.used && blink(t, 1, 300) < 0.5) s.g(x + 7, b - 31, 6, 4, "#ff8a6a"); },
  teca: (s, x, b, _w, t, q) => { if (!q.used) { const k = (t / 1700 + grain(q.seed, 1, 2)) % 1; if (k < 0.25) { const X = x + 8 + Math.round(k * 16); s.g(X, b - 17, 1, 3, "#ffffff"), s.g(X - 1, b - 16, 3, 1, "#ffffff"); } } },
  stampante: (s, x, b, _w, t) => { if (blink(t, x, 5200) < 0.25) s.p(x + 6, b - 10, 8, 2 + (Math.floor(t / 130) % 3), "#f8f4e8"); },
  cavie: (s, x, b, _w, t, q) => { const k = Math.floor(t / 600 + q.seed) % 5; s.dot(x + 6 + k, b - 10, "#f0ece4"); },
};
/** Quanta luce fa da sé un oggetto, al buio: colore, raggio, forza. */
export const GLOW: Partial<Record<ObjKind, [string, number, number]>> = {
  rack: ["#5af0a0", 22, 0.3], torre: ["#5ac8f0", 24, 0.3], monitor: ["#8ad8c0", 44, 0.62], computer: ["#7ae0a8", 30, 0.55], postazioni: ["#9ad8e8", 38, 0.5], slot: ["#ffb060", 30, 0.55], jukebox: ["#ff9ac0", 44, 0.75], caffe: ["#ffd890", 28, 0.5], partenze: ["#f0c060", 40, 0.45],
  console: ["#6ac8f0", 36, 0.45], schermo: ["#58f0a0", 36, 0.5], mappamuro: ["#5ab0d8", 40, 0.45], listino: ["#8ae08a", 40, 0.45], reattore: ["#40f0d0", 54, 0.9], scambi: ["#8ae08a", 36, 0.4], luminoso: ["#e8f4e8", 40, 0.7], sportello: ["#f0c050", 24, 0.3], mixer: ["#58e08a", 26, 0.35], centralino: ["#ffd060", 30, 0.35], semaforo: ["#ff9a5a", 24, 0.4], radio: ["#f0b050", 20, 0.35], cassa: ["#58e0a8", 18, 0.3], cappa: ["#d0ecff", 30, 0.45], teca: ["#ffd060", 20, 0.45], freddo: ["#8ae0ff", 18, 0.3],
};
void mix;
