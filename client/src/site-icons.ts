// Le cose che si portano via, quelle che si portano dentro e i vestiti per passare inosservati: ventiquattro per ventiquattro.
// Un trofeo per mestiere, e nessuno somiglia a un altro.
import { EMPTY } from "./figure.ts";
import { Pix, grain, mix, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
type Draw = (s: Pix) => void;
export const SIC = 24;
const K = "#14161e";
const W = "#eef2f6";
const M = "#a8b0bc";
const D = "#4a505e";
const GOLD = "#e8b84c";
const b = (s: Pix, x: number, y: number, w: number, h: number, c: C) => { s.p(x, y, w, h, c), s.p(x, y, w, 1, tone(c, 0.32)), s.p(x, y + 1, 1, h - 1, tone(c, 0.16)), s.p(x + w - 1, y + 1, 1, h - 1, tone(c, -0.26)), s.p(x, y + h - 1, w, 1, tone(c, -0.36)); };
const lines = (s: Pix, x: number, y: number, w: number, n: number, c: C, gap = 2) => { for (let i = 0; i < n; i += 1) s.p(x, y + i * gap, i % 3 === 2 ? w - 3 : w, 1, c); };
const key = (s: Pix, c: C, x: number, y: number) => { s.ring(x, y, 4, 4, c), s.ring(x, y, 3, 3, tone(c, 0.3)), s.p(x + 4, y - 1, 11, 3, c), s.p(x + 4, y - 1, 11, 1, tone(c, 0.4)), s.p(x + 10, y + 2, 2, 3, c), s.p(x + 13, y + 2, 2, 4, c), s.p(x + 4, y + 1, 11, 1, tone(c, -0.3)); };
/** La divisa su una gruccia. */
const coat = (s: Pix, c: C, long: boolean, more: (s: Pix) => void) => {
  s.p(11, 1, 2, 3, M), s.p(12, 0, 3, 1, M), s.line(4, 7, 12, 3, M), s.line(20, 7, 12, 3, M);
  const h = long ? 16 : 12;
  s.p(6, 6, 12, h, c), s.p(2, 7, 4, 10, tone(c, 0.1)), s.p(18, 7, 4, 10, tone(c, -0.2)), s.p(3, 6, 3, 1, tone(c, 0.28)), s.p(18, 6, 3, 1, c), s.p(6, 6, 12, 1, tone(c, 0.28)), s.p(17, 7, 1, h - 1, tone(c, -0.26)), s.p(6, 5 + h, 12, 1, tone(c, -0.36));
  if (!long) s.p(6, 18, 5, 5, tone(c, -0.12)), s.p(13, 18, 5, 5, tone(c, -0.22)), s.p(6, 18, 12, 1, K);
  more(s);
};

export const SITE_ICON: Record<string, Draw> = {
  // ---------------------------------------------- i trofei, uno per mestiere
  "t:casino": (s) => { s.disc(12, 12, 11, 11, "#b8303c"), s.ring(12, 12, 11, 11, "#6a1420"); for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4 + 0.2; s.disc(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, 1.4, 1.4, W); } s.disc(12, 12, 6, 6, GOLD), s.ring(12, 12, 6, 6, "#8a5c1c"), s.p(8, 10, 1, 5, K), s.p(10, 10, 1, 5, K), s.p(11, 11, 1, 1, K), s.p(12, 12, 1, 1, K), s.p(13, 11, 1, 1, K), s.p(14, 10, 1, 5, K), s.p(6, 5, 5, 1, "#f08a8a"); },
  "t:hotel": (s) => { b(s, 10, 9, 13, 13, "#7a3428"), s.p(12, 13, 1, 5, GOLD), s.p(14, 13, 3, 1, GOLD), s.p(16, 13, 1, 5, GOLD), s.p(14, 15, 3, 1, GOLD), s.p(14, 17, 3, 1, GOLD), s.p(18, 16, 1, 1, GOLD), s.p(20, 13, 1, 5, GOLD), s.disc(13, 11, 1, 1, K), s.ring(8, 6, 4, 4, M), key(s, "#c8a050", 5, 5), s.line(9, 9, 12, 11, M); },
  "t:bancone": (s) => { b(s, 4, 2, 16, 20, "#3a2a3c"), s.p(4, 2, 3, 20, "#241828"), s.p(8, 5, 10, 6, "#e8dcc0"), lines(s, 9, 6, 8, 2, "#7a5a48"), s.p(20, 6, 1, 15, "#e8dcc0"), s.disc(15, 17, 3, 3, "#6a3c24"), s.disc(15, 17, 2, 2, "#3a2a3c"), s.line(9, 14, 12, 20, "#c84a4a"), s.p(9, 15, 1, 5, "#c84a4a"); },
  "t:pegni": (s) => { s.p(11, 0, 3, 3, GOLD), s.ring(12, 2, 3, 2, "#a87828"), s.disc(12, 13, 10, 10, "#a87828"), s.disc(12, 13, 9, 9, GOLD), s.disc(12, 13, 7, 7, "#f4ecd8"); for (const [x, y] of [[12, 7], [18, 13], [12, 19], [6, 13]] as const) s.p(x, y, 1, 1, K); s.line(12, 13, 15, 15, K, 2), s.line(12, 13, 14, 8, K), s.dot(12, 13, "#c83c3c"), s.line(6, 9, 9, 6, "#fff8d8"); },
  "t:viaggi": (s) => { b(s, 1, 6, 22, 13, "#e8d8b0"), s.p(1, 6, 22, 4, "#2a5a8c"), s.p(3, 7, 8, 1, W), s.line(14, 9, 20, 7, W), s.p(16, 7, 2, 3, W), s.p(3, 12, 6, 1, D), s.p(3, 15, 9, 1, M); for (let i = 0; i < 6; i += 1) s.dot(16, 7 + i * 2, K); s.ring(18, 14, 3, 3, "#c83c4c"), s.p(17, 14, 3, 1, "#c83c4c"), s.p(10, 12, 4, 2, "#1c1c24"); },
  "t:porto": (s) => { s.sag(1, 3, 23, 5, 8, M), s.sag(1, 4, 23, 6, 8, D), s.disc(12, 14, 8, 8, "#b8342c"), s.disc(12, 13, 7, 7, "#d84a3c"), s.ring(12, 13, 6, 6, "#8a1c1c"), s.p(8, 11, 1, 3, W), s.p(9, 13, 2, 1, W), s.p(10, 10, 1, 6, W), s.p(14, 10, 1, 6, W), s.p(13, 11, 1, 1, W), s.p(8, 7, 4, 1, "#f8a090"); },
  "t:negozio": (s) => { b(s, 1, 11, 22, 11, "#c89a5c"), s.p(1, 11, 22, 3, "#e8c088"), s.p(4, 16, 9, 3, W), s.p(5, 17, 6, 1, "#c83c4c"), b(s, 7, 3, 11, 9, "#2a3448"), s.p(9, 5, 5, 4, "#4af0d0"), s.dot(16, 5, "#ff5a4a"), s.dot(16, 7, "#ffd23d"), s.p(12, 0, 1, 3, M), s.dot(12, 0, "#4af0d0"); },
  "t:linea": (s) => { for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4 + 0.15; s.p(11 + Math.cos(a) * 9, 11 + Math.sin(a) * 8.4, 4, 4, "#8a94a4"); } s.disc(12, 12, 8, 7, "#a8b4c4"), s.ring(12, 12, 8, 7, "#5a6474"), s.disc(13, 12, 3, 3, K), s.line(6, 9, 9, 7, W), s.line(5, 14, 9, 16, "#2a4a9c"), s.line(15, 17, 18, 15, "#c83c3c"), s.p(10, 6, 5, 1, "#2a4a9c"); },
  "t:codice": (s) => { b(s, 2, 2, 20, 20, "#2a4a8c"), s.p(6, 2, 12, 7, "#c8ced8"), s.p(13, 3, 3, 5, "#2a3448"), s.p(5, 12, 14, 9, W), s.p(8, 14, 3, 1, "#c83c4c"), s.p(8, 14, 1, 5, "#c83c4c"), s.p(10, 14, 1, 5, "#c83c4c"), s.p(8, 18, 3, 1, "#c83c4c"), s.dot(12, 18, "#c83c4c"), s.p(14, 14, 1, 5, "#c83c4c"), s.p(16, 17, 2, 2, M), s.dot(4, 20, K); },
  "t:pratiche": (s) => { s.disc(12, 5, 4, 4, "#8a4a2c"), s.disc(11, 4, 2, 2, "#c07a4c"), s.p(10, 8, 4, 5, "#6a3420"), b(s, 5, 12, 14, 4, "#8a4a2c"), s.p(5, 16, 14, 1, K), s.p(2, 18, 20, 5, "#f0ece0"), s.p(3, 19, 18, 3, "#3c9a54"); for (let i = 0; i < 8; i += 1) s.p(4 + i * 2, 20, 1, 1, W); },
  "t:torre": (s) => { s.ring(12, 11, 9, 9, D), s.ring(12, 11, 8, 8, "#7a8494"), s.p(0, 13, 24, 11, EMPTY), b(s, 1, 11, 6, 9, "#2c6a4c"), b(s, 17, 11, 6, 9, "#2c6a4c"), s.p(2, 13, 2, 5, K), s.p(20, 13, 2, 5, K), s.line(5, 20, 12, 22, D), s.p(11, 20, 5, 3, K), s.p(14, 20, 2, 2, M), s.p(9, 14, 1, 1, "#58f0a0"), s.p(12, 14, 1, 1, "#58f0a0"), s.p(15, 14, 1, 1, "#58f0a0"); },
  "t:celle": (s) => { s.p(1, 6, 11, 14, "#ece4cc"), s.p(12, 6, 11, 14, "#dcd2b4"), s.p(1, 20, 22, 2, "#7a3428"), s.p(0, 7, 1, 15, "#7a3428"), s.p(23, 7, 1, 15, "#7a3428"), s.p(12, 6, 1, 14, "#8a7c5c"), lines(s, 2, 8, 9, 6, "#a89c7c"), s.p(14, 7, 6, 13, K), s.line(15, 18, 18, 4, M, 2), s.line(16, 16, 18, 6, W), s.line(18, 4, 19, 1, "#c8843c", 3); },
  "t:udienze": (s) => { s.line(8, 11, 21, 21, "#a8683c", 3), s.line(9, 11, 21, 20, "#d89a5c"), s.line(4, 12, 12, 4, "#6a3c20", 6), s.line(4, 10, 10, 4, "#a8683c", 2), s.line(3, 9, 8, 14, GOLD), s.line(8, 4, 13, 9, GOLD), b(s, 2, 20, 11, 3, "#5a3018"); },
  "t:centrale": (s) => { s.p(1, 2, 22, 20, "#d8cca0"), s.p(1, 2, 22, 1, W), s.line(1, 9, 22, 6, "#a8b8c0", 2), s.line(8, 2, 10, 21, "#b8a878"), s.line(1, 17, 22, 14, "#b8a878"), s.p(9, 2, 1, 20, "#c4b688"); const l = [[5, 6], [16, 4], [13, 12], [6, 16], [18, 17]] as const; l.forEach(([x, y], i) => { if (i) s.line(l[i - 1]![0], l[i - 1]![1] + 1, x, y + 1, "#c83c4c"); }); l.forEach(([x, y], i) => { s.disc(x, y, 1.4, 1.4, i === 4 ? "#ffd23d" : "#d8302c"), s.p(x, y + 2, 1, 2, K); }); },
  "t:sportello": (s) => { b(s, 4, 2, 16, 20, W), s.p(4, 2, 16, 4, "#c83c3c"); for (let i = 0; i < 3; i += 1) s.p(6 + i * 4, 9, 3, 7, K), s.p(7 + i * 4, 10, 1, 5, W); s.p(6, 18, 12, 1, M), s.p(6, 3, 5, 1, W); for (let i = 0; i < 8; i += 1) s.p(4 + i * 2, 22, 1, 1, W); },
  "t:aule": (s) => { b(s, 3, 2, 18, 20, "#2c6a54"), s.p(3, 2, 3, 20, "#1c4a3a"), s.p(8, 5, 11, 5, "#ece4cc"), s.p(9, 6, 1, 3, K), s.p(11, 6, 1, 3, K), s.p(12, 6, 1, 1, K), s.p(14, 6, 1, 3, K), s.p(16, 6, 1, 3, K), s.p(8, 13, 11, 7, "#3c8a6c"); for (let i = 0; i < 4; i += 1) s.line(9 + i * 3, 14, 11 + i * 3, 16, "#e86a5a"), s.line(11 + i * 3, 14, 9 + i * 3, 16, "#e86a5a"); },
  "t:scaffali": (s) => { b(s, 5, 1, 14, 21, "#7a2c4c"), s.p(5, 1, 3, 21, "#4a1830"), s.p(10, 4, 7, 1, GOLD), s.p(10, 6, 7, 1, GOLD), s.disc(13, 12, 3, 3, GOLD), s.disc(13, 12, 2, 2, "#7a2c4c"), s.p(19, 3, 2, 18, "#ece4cc"), s.p(14, 17, 7, 6, "#f0e8d0"), s.p(15, 18, 5, 1, "#c83c3c"), s.p(15, 20, 4, 1, M); },
  "t:corsia": (s) => { b(s, 2, 1, 20, 22, "#142a40"), s.p(4, 3, 16, 18, "#1c3c5a"), s.p(11, 3, 2, 17, "#a8d0e0"); for (let i = 0; i < 5; i += 1) s.sag(4, 6 + i * 3, 11, 5 + i * 3, 2, "#7ab0c8"), s.sag(13, 5 + i * 3, 20, 6 + i * 3, 2, "#7ab0c8"); s.disc(8, 13, 2, 2, "#ffd84a"), s.dot(8, 13, W), s.dot(5, 11, "#ffd84a"), s.dot(10, 10, "#ffd84a"), s.p(4, 1, 3, 2, M); },
  "t:ricette": (s) => { b(s, 3, 3, 18, 19, "#5a3c24"), s.p(5, 4, 15, 17, "#e0d0a4"), lines(s, 7, 6, 9, 3, "#6a4a34"), s.p(12, 12, 6, 7, "#4a8a5c"), s.p(13, 10, 4, 2, "#8a6a4c"), s.p(13, 14, 4, 3, W), s.p(14, 14, 2, 1, K), s.p(14, 16, 2, 1, K), s.p(6, 14, 1, 5, "#4a8a3c"), s.dot(5, 14, "#4a8a3c"), s.dot(7, 15, "#4a8a3c"), s.dot(5, 17, "#4a8a3c"), s.disc(8, 19, 1, 1, "#c83c4c"); },
  "t:regia": (s) => { b(s, 1, 5, 22, 14, "#22242e"), s.p(4, 7, 16, 5, "#f0e8c8"), s.p(5, 8, 12, 1, "#c83c3c"), s.p(5, 10, 9, 1, D), s.p(5, 13, 14, 4, "#0c0e14"), s.disc(8, 15, 2, 2, W), s.disc(16, 15, 2, 2, W), s.dot(8, 15, K), s.dot(16, 15, K), s.p(10, 14, 4, 2, "#5a3c24"); },
  "t:bozze": (s) => { s.p(2, 2, 20, 20, "#ece8d8"), s.p(2, 2, 20, 1, W), s.p(21, 3, 1, 19, "#b8b09c"), s.p(4, 4, 16, 3, K), s.p(5, 5, 14, 1, "#ece8d8"), s.p(4, 9, 8, 7, "#8a94a4"), s.p(5, 13, 6, 3, "#4a505e"), s.disc(8, 11, 1, 1, W), lines(s, 14, 9, 6, 4, "#7a7466"), lines(s, 4, 18, 7, 2, "#7a7466"), lines(s, 14, 18, 6, 2, "#7a7466"), s.p(15, 1, 7, 3, "#c83c3c"); },
  "t:quadro": (s) => { b(s, 5, 15, 14, 8, "#5a6272"), s.p(7, 17, 10, 2, K), s.line(12, 17, 17, 6, M, 3), s.line(11, 17, 16, 6, W), s.disc(17, 5, 4, 4, "#d8302c"), s.disc(16, 4, 2, 2, "#ff8a7a"), s.dot(7, 21, "#ffd23d"), s.dot(16, 21, "#4aff8c"); },
  "t:pompe": (s) => { s.p(10, 19, 5, 5, "#a87c3c"), s.p(9, 20, 7, 2, GOLD), s.disc(12, 11, 10, 10, "#a87c3c"), s.disc(12, 11, 9, 9, GOLD), s.disc(12, 11, 7, 7, W); for (let i = 0; i < 7; i += 1) { const a = 2.4 + i * 0.78; s.dot(12 + Math.cos(a) * 6, 11 + Math.sin(a) * 6, i > 4 ? "#d8302c" : K); } s.line(12, 11, 8, 15, "#d8302c", 2), s.dot(12, 11, K); },
  "t:semafori": (s) => { s.disc(12, 9, 8, 8, "#2a5ad8"), s.disc(12, 9, 6, 6, "#4a8aff"), s.disc(10, 7, 3, 3, "#a8d0ff"), s.p(9, 6, 2, 2, W), s.line(9, 12, 11, 9, GOLD), s.line(11, 9, 13, 12, GOLD), s.line(13, 12, 15, 9, GOLD), s.p(8, 16, 8, 2, M), s.p(8, 18, 8, 1, D), s.p(8, 19, 8, 2, M), s.p(10, 21, 4, 2, D); },
  "t:tabulati": (s) => { s.line(5, 6, 18, 17, "#c8302c", 5), s.line(4, 5, 17, 16, "#f05a4c", 2), s.disc(5, 6, 4, 4, "#c8302c"), s.disc(18, 17, 4, 4, "#c8302c"), s.disc(4, 5, 2, 2, "#f05a4c"), s.p(3, 8, 5, 2, "#7a1418"), s.p(15, 19, 6, 2, "#7a1418"), s.sag(20, 20, 23, 2, 3, K); },
  "t:cassette": (s) => { key(s, "#d8b050", 6, 8), s.p(11, 14, 12, 8, "#c8ae70"), s.p(11, 14, 12, 1, "#f0dca0"), s.p(11, 21, 12, 1, "#7a6840"), s.line(8, 11, 13, 15, M), s.p(13, 17, 3, 1, K), s.p(15, 17, 1, 1, K), s.p(13, 18, 3, 1, K), s.p(13, 19, 1, 1, K), s.p(17, 17, 1, 3, K), s.p(19, 17, 3, 1, K), s.p(19, 18, 3, 1, K), s.p(21, 17, 1, 3, K); },
  "t:borsa": (s) => { s.disc(12, 12, 9, 9, "#a87828"), s.p(2, 14, 20, 9, EMPTY), s.disc(12, 11, 8, 8, GOLD), s.p(3, 14, 18, 3, "#a87828"), s.p(2, 16, 20, 2, GOLD), s.p(2, 16, 20, 1, "#fff0b0"), s.p(10, 0, 4, 4, "#8a4a2c"), s.disc(12, 19, 2, 2, "#8a5c1c"), s.p(7, 6, 2, 6, "#fff0b0"), s.p(1, 22, 22, 2, "#5a3018"); },
  "t:radar": (s) => { b(s, 1, 2, 22, 20, "#0c2c1c"); for (let i = 0; i < 5; i += 1) s.p(2, 5 + i * 4, 20, 1, "#1c5a3c"), s.p(4 + i * 4, 3, 1, 18, "#1c5a3c"); for (let i = 0; i < 9; i += 1) s.p(4 + i * 2, 17 - Math.round(Math.sin(i * 0.9) * 4 + i), 2, 2, i === 8 ? W : "#58f0a0"); s.p(3, 19, 6, 2, "#ece4a0"), s.p(4, 20, 4, 1, K); },
  "t:esperimenti": (s) => { s.p(8, 1, 8, 2, "#b0603c"), s.p(9, 3, 6, 18, "#c8e4ec"), s.disc(12, 20, 3, 3, "#c8e4ec"), s.p(9, 9, 6, 11, "#7ae04a"), s.disc(12, 20, 2, 2, "#7ae04a"), s.p(9, 9, 6, 1, "#c8ff9a"), s.dot(11, 13, W), s.dot(13, 16, W), s.dot(12, 6, "#c8ff9a"), s.p(10, 3, 1, 16, W), s.p(6, 11, 13, 5, "#ffd23d"), s.p(7, 12, 11, 1, K), s.p(7, 14, 8, 1, K), s.p(16, 14, 1, 1, "#d8302c"); },
  "t:macchine": (s) => { s.p(1, 5, 22, 14, "#e0cc94"), s.p(1, 5, 22, 1, "#f8ecc4"), s.p(1, 18, 22, 1, "#a89460"), s.p(1, 5, 2, 2, EMPTY); for (let r = 0; r < 4; r += 1) for (let i = 0; i < 9; i += 1) if (grain(i, r, 8) > 0.45) s.p(3 + i * 2, 7 + r * 3, 1, 2, "#5a4420"); s.disc(17, 15, 4, 4, "#3c9a54"), s.disc(15, 13, 2, 2, "#5ac074"), s.disc(19, 13, 2, 2, "#5ac074"), s.disc(15, 17, 2, 2, "#5ac074"), s.disc(19, 17, 2, 2, "#5ac074"), s.line(17, 18, 18, 22, "#2c6a3c"); },
  // ---------------------------------------------- gli attrezzi
  "u:grimaldelli": (s) => { b(s, 1, 12, 22, 9, "#5a3a24"), s.p(2, 14, 20, 1, "#8a5c3a"); for (let i = 0; i < 5; i += 1) s.p(4 + i * 4, 3 + (i % 2) * 2, 1, 14, i % 2 ? M : W), s.p(4 + i * 4 - (i % 3 ? 1 : 0), 3 + (i % 2) * 2, 2, 1, W); s.p(11, 17, 3, 2, GOLD); },
  "u:suole": (s) => { for (const [x, y] of [[2, 1], [13, 3]] as const) { s.p(x + 1, y, 7, 20, "#2a2e3a"), s.p(x, y + 2, 9, 8, "#2a2e3a"), s.p(x, y + 14, 8, 5, "#2a2e3a"); for (let i = 0; i < 6; i += 1) s.p(x + 1, y + 2 + i * 3, 6, 1, i % 2 ? "#4af0b0" : "#5a6272"); } },
  "u:corda": (s) => { for (let i = 0; i < 4; i += 1) s.ring(11, 13, 9 - i * 2, 8 - i * 2, i % 2 ? "#c89a5c" : "#e8c488"); s.line(18, 8, 22, 1, "#c89a5c", 2), s.ring(20, 18, 3, 4, "#ff7a3c"), s.p(20, 14, 2, 1, W); },
  "u:macchina": (s) => { b(s, 1, 6, 22, 14, "#2c303c"), s.p(1, 10, 22, 5, "#7a5030"), b(s, 7, 2, 9, 5, "#5a606e"), s.p(9, 3, 5, 2, "#fff0b0"), s.disc(12, 13, 5, 5, K), s.disc(12, 13, 4, 4, "#3a4a7a"), s.disc(12, 13, 2, 2, "#7ab0e8"), s.dot(11, 12, W), s.p(3, 7, 2, 2, "#ff5a4a"); },
  "u:torcia": (s) => { s.line(4, 20, 13, 11, "#3a4254", 5), s.line(4, 18, 12, 10, "#6a748a"), s.line(13, 11, 16, 8, M, 7), s.disc(17, 7, 4, 4, "#ff4a4a"), s.disc(17, 7, 2, 2, "#ffb0a8"), s.p(8, 14, 2, 1, "#ff5a4a"), s.line(20, 3, 23, 1, "#ff8a8a"), s.line(21, 8, 23, 8, "#ff8a8a"), s.line(16, 2, 16, 0, "#ff8a8a"); },
  "u:moneta": (s) => { for (const [x, y, c] of [[7, 16, "#c8843c"], [16, 17, "#c8ced8"], [12, 8, GOLD]] as const) s.disc(x, y + 1, 6, 5, tone(c, -0.35)), s.disc(x, y, 6, 5, c), s.ring(x, y, 5, 4, tone(c, 0.28)), s.p(x - 1, y - 2, 2, 4, tone(c, -0.3)); },
  "u:spray": (s) => { b(s, 7, 8, 11, 15, "#8a3cc0"), s.p(7, 12, 11, 5, W), s.p(9, 13, 6, 1, "#8a3cc0"), s.p(9, 15, 4, 1, "#8a3cc0"), s.p(8, 6, 9, 2, M), s.p(10, 3, 5, 3, W), puffs(s); },
  "u:disturbatore": (s) => { b(s, 4, 8, 16, 14, "#22262e"), s.p(6, 10, 12, 5, "#0c1c14"); for (let i = 0; i < 11; i += 1) s.p(6 + i, 11 + (i * 7) % 4, 1, 1, "#4aff8c"); s.disc(8, 18, 1.4, 1.4, "#ff5a3a"), s.disc(15, 18, 1.4, 1.4, M), s.p(7, 1, 1, 7, M), s.p(16, 1, 1, 7, M), s.dot(7, 0, "#ff5a3a"), s.dot(16, 0, "#ff5a3a"); },
  "u:bocconcini": (s) => { b(s, 3, 9, 18, 14, "#c8a878"), s.p(3, 7, 4, 3, "#e0c498"), s.p(9, 6, 5, 4, "#e0c498"), s.p(16, 7, 5, 3, "#e0c498"), s.p(7, 14, 10, 3, W), s.disc(7, 14, 2, 2, W), s.disc(7, 17, 2, 2, W), s.disc(16, 14, 2, 2, W), s.disc(16, 17, 2, 2, W), s.disc(8, 6, 2, 2, "#8a4a2c"), s.disc(14, 4, 2, 2, "#a8603c"), s.disc(18, 6, 2, 2, "#8a4a2c"); },
  "u:termos": (s) => { b(s, 6, 7, 10, 16, "#3a7a5c"), s.p(6, 11, 10, 5, "#e8d890"), s.disc(11, 13, 2, 2, W), s.dot(11, 13, GOLD), b(s, 7, 2, 8, 5, M), s.p(16, 10, 3, 1, D), s.p(18, 10, 1, 8, D), s.p(16, 18, 3, 1, D), s.line(20, 5, 21, 2, W), s.line(17, 4, 18, 1, W); },
  // ---------------------------------------------- i vestiti
  "v:tecnico": (s) => coat(s, "#d0702a", false, (q) => { q.p(8, 6, 1, 12, "#f0e060"), q.p(15, 6, 1, 12, "#f0e060"), q.p(6, 12, 12, 1, "#f0e060"), q.p(13, 8, 3, 3, "#8c4218"), q.p(14, 7, 1, 2, W); }),
  "v:pulizie": (s) => coat(s, "#4a9a86", false, (q) => { q.p(8, 8, 8, 10, "#8ad0bc"), q.p(9, 13, 6, 3, "#6ab8a2"), q.p(9, 6, 1, 2, "#8ad0bc"), q.p(14, 6, 1, 2, "#8ad0bc"), q.p(2, 15, 4, 4, "#f0d83c"), q.p(18, 15, 4, 4, "#d8c02c"); }),
  "v:guardia": (s) => coat(s, "#33508a", false, (q) => { q.p(11, 6, 2, 9, "#141a30"), q.p(7, 9, 3, 3, "#ffd76a"), q.dot(8, 10, W), q.p(6, 16, 12, 2, K), q.p(11, 16, 2, 2, GOLD), q.p(2, 7, 4, 1, GOLD), q.p(18, 7, 4, 1, GOLD); }),
  "v:camice": (s) => coat(s, "#e4eaf2", true, (q) => { q.p(11, 6, 2, 15, "#8aa4bc"), q.p(14, 9, 3, 1, "#c84848"), q.p(7, 15, 3, 1, M), q.p(14, 15, 3, 1, M), q.sag(8, 6, 15, 6, 6, D), q.disc(14, 11, 1, 1, D); }),
  "v:base": (s) => coat(s, "#5a7a4c", false, (q) => { q.p(9, 5, 6, 2, "#3c5634"), q.line(10, 6, 10, 11, "#e6e0c8"), q.line(13, 6, 13, 10, "#e6e0c8"), q.p(8, 14, 8, 4, "#48663c"), q.p(8, 14, 8, 1, "#7a9a68"), q.p(6, 9, 12, 1, "#c8b468"), q.p(6, 11, 12, 1, "#c8b468"); }),
  "v:giacca": (s) => coat(s, "#3a3448", false, (q) => { q.p(10, 6, 4, 8, W), q.p(11, 6, 2, 8, "#b8324a"), q.line(9, 6, 11, 12, "#5a5270"), q.line(14, 6, 12, 12, "#5a5270"), q.p(14, 9, 2, 1, W), q.dot(12, 15, GOLD); }),
  // ---------------------------------------------- il resto del bottino
  "l:trofeo": (s) => { s.p(7, 3, 10, 9, GOLD), s.disc(12, 12, 5, 3, GOLD), s.p(7, 3, 10, 1, "#fff0b0"), s.ring(6, 7, 3, 3, GOLD), s.ring(18, 7, 3, 3, GOLD), s.p(11, 14, 3, 4, "#a87828"), b(s, 7, 18, 11, 4, "#5a3018"), s.p(9, 5, 2, 6, "#fff0b0"); },
  "l:contanti": (s) => { for (let i = 0; i < 3; i += 1) b(s, 3 + i, 14 - i * 5, 18, 7, "#4a9a5c"), s.disc(12 + i, 17 - i * 5, 2, 2, "#8ad09a"), s.p(9 + i, 14 - i * 5, 6, 1, "#e8d8a0"); },
  "l:carte": (s) => { b(s, 3, 3, 16, 19, "#c89a4c"), s.p(6, 2, 14, 17, "#ece8d8"), lines(s, 8, 5, 9, 5, M), s.p(11, 15, 8, 3, "#c83c3c"), s.p(12, 16, 6, 1, W); },
  "l:impianto": (s) => { b(s, 3, 9, 18, 11, "#22262e"), s.p(5, 11, 8, 4, "#0c1c14"), s.p(6, 12, 5, 1, "#4aff8c"), s.dot(16, 12, "#4aff8c"), s.dot(18, 12, "#ffb42a"), s.p(6, 20, 2, 3, "#3a7ac0"), s.p(11, 20, 2, 3, "#3a7ac0"), s.p(16, 20, 2, 3, "#3a7ac0"), s.p(17, 2, 1, 7, M), s.ring(17, 2, 2, 2, "#5af0ff"); },
  "l:commissione": (s) => { b(s, 2, 6, 20, 14, "#e8dcc0"), s.line(2, 6, 12, 14, "#a89878"), s.line(21, 6, 12, 14, "#a89878"), s.disc(12, 14, 3, 3, "#c8302c"), s.dot(11, 13, "#ff8a7a"); },
};
function puffs(s: Pix) { for (const [x, y] of [[18, 3], [20, 1], [21, 4], [19, 6], [22, 6]] as const) s.disc(x, y, 1, 1, "#c88aff"); }
const cache = new Map<string, Uint32Array>();
function pixels(id: string): Uint32Array {
  let a = cache.get(id);
  if (!a) {
    const s = new Pix(SIC, SIC);
    s.a.fill(EMPTY);
    (SITE_ICON[id] ?? SITE_ICON["l:commissione"]!)(s);
    const f = (x: number, y: number) => x >= 0 && y >= 0 && x < SIC && y < SIC && s.a[y * SIC + x] !== EMPTY;
    a = s.a.slice();
    for (let y = 0; y < SIC; y += 1) for (let x = 0; x < SIC; x += 1) if (!f(x, y) && (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1))) a[y * SIC + x] = 0x0a0c14;
    cache.set(id, a);
  }
  return a;
}
const BACK: Record<string, [string, string]> = { t: ["#3a2a14", "#8a6428"], u: ["#1c2a4c", "#34508c"], v: ["#2c1c3c", "#5a3a70"], l: ["#1c3428", "#34684c"] };
export function drawSIcon(g: G, id: string) {
  const s = new Pix(SIC, SIC);
  const [lo, hi] = BACK[id[0]!] ?? BACK.l!;
  s.live = true, s.self = 255;
  s.fade(0, 0, SIC, SIC, hi, lo, 4);
  const a = pixels(id);
  for (let i = 0; i < a.length; i += 1) if (a[i] !== EMPTY) s.out[i] = a[i]!;
  s.flush(g);
}
// ------------------------------------------------------------------ la mensola dei trofei
export const SHELF_W = 236;
export const SHELF_H = 172;
const ORDER = ["casino", "hotel", "bancone", "pegni", "viaggi", "porto", "negozio", "linea", "codice", "pratiche", "torre", "celle", "udienze", "centrale", "sportello", "aule", "scaffali", "corsia", "ricette", "regia", "bozze", "quadro", "pompe", "semafori", "tabulati", "cassette", "borsa", "radar", "esperimenti", "macchine"];
type Spot = { id: string; x: number; y: number; w: number; h: number };
let wall: { key: string; s: Pix; at: Spot[] } | null = null;
function shelfOf(have: string[], key: string) {
  const s = new Pix(SHELF_W, SHELF_H);
  s.wood(0, 0, SHELF_W, SHELF_H, "#4a2e1c", { step: 9, seed: 5 });
  s.p(0, 0, SHELF_W, 3, "#8a5a34"), s.p(0, 0, 4, SHELF_H, "#7a4c2a"), s.p(SHELF_W - 4, 0, 4, SHELF_H, "#5a3820"), s.p(0, SHELF_H - 4, SHELF_W, 4, "#7a4c2a");
  s.ambient("#d8d0e8", 0.66);
  const at: Spot[] = [];
  for (let r = 0; r < 5; r += 1) {
    const y = 32 + r * 33;
    s.p(4, y, SHELF_W - 8, 4, "#9a6a3e"), s.p(4, y, SHELF_W - 8, 1, "#d0985c"), s.p(4, y + 4, SHELF_W - 8, 1, "#2a180e");
    for (let i = 0; i < 6; i += 1) at.push({ id: ORDER[r * 6 + i]!, x: 12 + i * 37, y: y - 25, w: 28, h: 28 });
  }
  for (const c of at) have.includes(c.id) ? s.lamp(c.x + 13, c.y + 10, 24, "#ffd890", 0.95) : s.p(c.x + 6, c.y + 24, 14, 1, "#2a180e");
  s.develop(5);
  return { key, s, at };
}
/** Trenta posti su cinque assi di legno: quelli vuoti hanno solo la polvere intorno. Torna dove si può toccare. */
export function drawShelf(g: G, have: string[], sel: string | null, t: number) {
  const k0 = have.join();
  if (!wall || wall.key !== k0) wall = shelfOf(have, k0);
  const { s, at } = wall;
  s.begin();
  s.self = 255;
  at.forEach((c, k) => {
    if (sel === c.id) { s.g(c.x - 2, c.y - 3, 30, 1, "#ffe08a"), s.g(c.x - 2, c.y + 24, 30, 1, "#ffe08a"), s.g(c.x - 2, c.y - 3, 1, 28, "#ffe08a"), s.g(c.x + 27, c.y - 3, 1, 28, "#ffe08a"); }
    const a = pixels(`t:${c.id}`);
    const got = have.includes(c.id);
    for (let j = 0; j < SIC; j += 1) for (let i = 0; i < SIC; i += 1) if (a[j * SIC + i] !== EMPTY) {
      if (got) s.g(c.x + 1 + i, c.y + j, 1, 1, a[j * SIC + i]!);
      else if ((i + j) % 2 === 0) s.beam(c.x + 1 + i, c.y + j, "#000000", 0), (s.out[(c.y + j) * SHELF_W + c.x + 1 + i] = 0x140a08);
    }
    if (got) { const q = (t / 1600 + k * 0.37) % 4; if (q < 0.35) { const x = c.x + 5 + Math.round(q * 40); s.g(x, c.y + 4, 1, 3, "#ffffff"), s.g(x - 1, c.y + 5, 3, 1, "#ffffff"); } }
  });
  s.flush(g);
  return at;
}
void mix;
