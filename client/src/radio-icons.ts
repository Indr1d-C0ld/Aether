// Le icone dell'etere, ventiquattro per ventiquattro: gli apparecchi dentro le reti, gli aggeggi in tasca alla gente, le copie, gli strumenti.
import { EMPTY } from "./figure.ts";
import { Pix, grain, mix, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
type Draw = (s: Pix) => void;
export const IC = 24;
const K = "#14161e";
const W = "#eef2f6";
const M = "#a8b0bc";
const D = "#4a505e";
/** Una scatola con la luce in alto a sinistra e l'ombra in basso a destra. */
const b = (s: Pix, x: number, y: number, w: number, h: number, c: C) => { s.p(x, y, w, h, c), s.p(x, y, w, 1, tone(c, 0.32)), s.p(x, y + 1, 1, h - 1, tone(c, 0.16)), s.p(x + w - 1, y + 1, 1, h - 1, tone(c, -0.26)), s.p(x, y + h - 1, w, 1, tone(c, -0.38)); };
const card = (s: Pix, c: C, stripe: C) => { b(s, 2, 6, 20, 13, c), s.p(2, 8, 20, 3, stripe); };
const waves = (s: Pix, x: number, y: number, c: C) => { for (const r of [3, 5, 7]) for (let a = -0.8; a <= 0.8; a += 0.2) s.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, c); };

export const ICON: Record<string, Draw> = {
  // ---------------------------------------------- dentro le reti
  "d:stampante": (s) => { s.p(7, 2, 10, 7, W), s.p(8, 4, 7, 1, M), s.p(8, 6, 5, 1, M), b(s, 2, 8, 20, 9, "#5a6272"), s.p(4, 10, 3, 1, "#4aff8c"), s.p(8, 10, 2, 1, "#ffb42a"), s.p(5, 14, 14, 2, K), s.p(6, 15, 12, 6, W), s.p(8, 17, 8, 1, "#5a8ac8"), s.p(8, 19, 6, 1, M); },
  "d:telecamera": (s) => { b(s, 3, 7, 15, 8, "#d8dee6"), s.disc(18, 11, 4, 4, "#3a4050"), s.disc(18, 11, 2, 2, "#4a90d8"), s.dot(17, 10, W), s.p(5, 9, 2, 2, "#ff3a4a"), s.line(8, 15, 5, 20, M, 2), s.p(2, 19, 6, 3, D), s.p(3, 5, 12, 2, tone("#d8dee6", -0.2)); },
  "d:televisore": (s) => { b(s, 1, 4, 22, 15, "#2a2e3a"), s.p(3, 6, 18, 11, "#2a6ac0"), s.p(3, 12, 18, 5, "#4aa058"), s.disc(16, 9, 2, 2, "#ffe070"), s.p(6, 9, 4, 5, "#e8c0a0"), s.p(5, 13, 6, 4, "#c84858"), s.p(6, 8, 4, 2, "#4a3020"), s.p(7, 19, 3, 2, D), s.p(14, 19, 3, 2, D), s.p(5, 21, 14, 1, M), s.line(3, 6, 8, 6, mix("#2a6ac0", W, 0.6)); },
  "d:archivio": (s) => { b(s, 4, 2, 16, 20, "#3e4656"); for (let i = 0; i < 4; i += 1) s.p(6, 4 + i * 4, 12, 3, "#22262e"), s.p(6, 4 + i * 4, 12, 1, "#5a6474"), s.dot(16, 5 + i * 4, i === 2 ? "#ff5a3a" : "#4aff8c"), s.p(7, 5 + i * 4, 4, 1, M); s.p(6, 20, 3, 1, "#5af0ff"); },
  "d:termostato": (s) => { s.disc(12, 12, 10, 10, "#c8ced6"), s.disc(12, 12, 8, 8, "#1c2434"); for (let i = 0; i < 9; i += 1) { const a = 2.6 + i * 0.48; s.p(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, 1, 1, i < 5 ? "#5ab0ff" : "#ff7a3a"); } s.p(8, 9, 1, 6, "#ffb42a"), s.p(8, 9, 3, 1, "#ffb42a"), s.p(10, 11, 1, 1, "#ffb42a"), s.p(8, 12, 3, 1, "#ffb42a"), s.p(10, 12, 1, 3, "#ffb42a"), s.p(8, 14, 3, 1, "#ffb42a"), s.p(13, 9, 3, 1, "#ffb42a"), s.p(13, 9, 1, 6, "#ffb42a"), s.p(15, 9, 1, 6, "#ffb42a"), s.p(13, 14, 3, 1, "#ffb42a"); },
  "d:frigorifero": (s) => { b(s, 5, 1, 14, 22, "#dfe6ec"), s.p(5, 8, 14, 1, "#8a94a4"), s.p(7, 4, 1, 3, D), s.p(7, 11, 1, 6, D), s.p(11, 3, 6, 4, "#1c2a44"), s.p(12, 4, 3, 1, "#5af0ff"), s.p(11, 11, 3, 3, "#ffd23d"), s.p(14, 13, 3, 4, "#ff7a9a"), s.dot(12, 11, "#c83a4a"); },
  "d:robot": (s) => { s.disc(12, 14, 10, 7, "#2a2e38"), s.disc(12, 12, 10, 7, "#e4e8ee"), s.disc(12, 12, 7, 5, "#c8ced8"), s.disc(12, 11, 3, 2, "#3a4050"), s.p(11, 10, 2, 1, "#4aff8c"), s.p(4, 17, 3, 1, "#5af0ff"), s.p(17, 17, 3, 1, "#5af0ff"), s.p(1, 20, 2, 1, "#8a7a60"), s.p(20, 21, 2, 1, "#8a7a60"); },
  "d:cassa": (s) => { b(s, 3, 11, 18, 9, "#6a7284"), b(s, 7, 3, 11, 7, "#2a2e3a"), s.p(8, 4, 9, 4, "#2aa870"), s.p(9, 5, 4, 1, W), s.p(14, 5, 2, 2, W), s.p(11, 10, 3, 1, D); for (let i = 0; i < 8; i += 1) s.p(5 + (i % 4) * 3, 13 + (i >> 2) * 2, 2, 1, i === 7 ? "#ff5a3a" : W); s.p(4, 18, 16, 2, "#3a4050"), s.p(17, 13, 3, 4, "#ffd23d"); },
  "d:musica": (s) => { b(s, 2, 3, 9, 18, "#3a3240"), b(s, 13, 3, 9, 18, "#3a3240"); for (const x of [6, 17]) s.disc(x, 15, 3, 3, "#1a1820"), s.disc(x, 15, 1, 1, "#d8a040"), s.disc(x, 7, 2, 2, "#1a1820"), s.dot(x, 7, M); s.p(11, 1, 3, 1, "#ff3fd0"), s.p(14, 1, 1, 5, "#ff3fd0"), s.disc(12, 6, 1, 1, "#ff3fd0"); },
  "d:luci": (s) => { s.disc(12, 9, 7, 7, "#c878ff"), s.disc(10, 7, 3, 3, "#ecc8ff"), s.p(9, 16, 7, 1, "#8a50b8"), s.p(9, 17, 7, 4, M), s.p(9, 18, 7, 1, D), s.p(9, 20, 7, 1, D), s.p(11, 21, 3, 1, D), s.line(2, 4, 3, 5, "#ffb0e8"), s.line(21, 4, 20, 5, "#ffb0e8"), s.p(1, 10, 2, 1, "#ffb0e8"), s.p(21, 10, 2, 1, "#ffb0e8"); },
  "d:serratura": (s) => { b(s, 4, 2, 16, 20, "#8a5a38"), s.p(6, 4, 12, 7, tone("#8a5a38", -0.14)), s.p(6, 14, 12, 6, tone("#8a5a38", -0.14)), b(s, 13, 9, 6, 8, "#d8dee6"), s.disc(16, 12, 1, 1, "#4a90ff"), s.p(15, 14, 2, 2, K), s.p(9, 12, 5, 2, "#e0b040"), waves(s, 18, 6, "#5af0ff"); },
  "d:acquario": (s) => { b(s, 2, 5, 20, 15, "#3a8ab8"), s.p(2, 4, 20, 2, D), s.p(3, 6, 18, 1, "#a8e4f8"), s.p(3, 16, 18, 3, "#d8b878"), s.p(5, 12, 5, 3, "#ff8a3a"), s.p(10, 11, 1, 5, "#ff8a3a"), s.dot(6, 13, K), s.p(14, 9, 4, 2, "#ffe050"), s.p(13, 8, 1, 4, "#ffe050"), s.dot(17, 9, K), s.p(18, 12, 1, 5, "#3aa858"), s.p(16, 13, 1, 4, "#5ac878"), s.dot(8, 9, W), s.dot(9, 7, W), s.p(4, 20, 3, 2, D), s.p(17, 20, 3, 2, D); },
  "d:tornello": (s) => { b(s, 2, 7, 6, 15, "#6a7284"), b(s, 17, 7, 5, 15, "#6a7284"), s.p(3, 9, 4, 3, "#4aff8c"), s.disc(9, 11, 2, 2, M), s.line(9, 11, 16, 11, "#d8dee6", 2), s.line(9, 12, 13, 18, "#d8dee6", 2), s.line(9, 10, 13, 5, "#d8dee6", 2), s.p(18, 9, 3, 2, "#ff5a3a"); },
  "d:centralino": (s) => { b(s, 2, 9, 20, 12, "#c8b890"), s.p(4, 3, 16, 4, "#4a3a34"), s.p(3, 4, 5, 5, "#4a3a34"), s.p(16, 4, 5, 5, "#4a3a34"), s.p(4, 3, 16, 1, "#7a6458"); for (let i = 0; i < 9; i += 1) s.p(5 + (i % 3) * 3, 12 + Math.floor(i / 3) * 3, 2, 2, W); for (let i = 0; i < 4; i += 1) s.p(16, 11 + i * 2, 4, 1, i === 1 ? "#ff5a3a" : i === 2 ? "#4aff8c" : "#6a6050"); },
  "d:sala": (s) => { b(s, 3, 2, 18, 11, W), s.p(5, 4, 5, 1, "#5a8ac8"), s.p(5, 6, 8, 1, M), s.p(5, 10, 2, 2, "#4aa058"), s.p(8, 8, 2, 4, "#ffb42a"), s.p(11, 6, 2, 6, "#e04a5a"), s.p(15, 5, 4, 1, M), s.p(15, 7, 4, 1, M), b(s, 2, 16, 20, 3, "#8a5a38"), s.p(4, 19, 2, 3, "#5a3a24"), s.p(18, 19, 2, 3, "#5a3a24"), s.disc(12, 16, 3, 1, "#2a2e3a"), s.dot(12, 16, "#ff5a3a"); },
  "d:ascensore": (s) => { b(s, 3, 1, 18, 22, "#7a8290"), s.p(5, 6, 14, 16, "#2a2e3a"), s.p(5, 6, 6, 16, "#c8ced8"), s.p(13, 6, 6, 16, "#b0b8c4"), s.p(11, 6, 2, 16, "#ffe8a0"), s.p(8, 2, 8, 3, "#1a1c24"), s.p(9, 3, 1, 1, "#ff7a3a"), s.p(11, 3, 2, 1, "#ff7a3a"), s.p(14, 3, 1, 1, "#ff7a3a"), s.p(20, 12, 1, 2, "#4aff8c"); },
  "d:tabellone": (s) => { b(s, 1, 4, 22, 14, "#1c1e28"); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 9; i += 1) (i * 7 + j * 5) % 6 && s.p(3 + i * 2, 6 + j * 3, 1, 2, j === 1 ? "#4aff8c" : "#ffb42a"); s.p(4, 18, 2, 4, D), s.p(18, 18, 2, 4, D), s.p(1, 3, 22, 1, M); },
  "d:distributore": (s) => { b(s, 4, 1, 16, 22, "#b83a48"), s.p(6, 3, 8, 13, "#1c2434"); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 3; i += 1) s.p(6 + i * 3, 4 + j * 3, 2, 2, ["#ffd23d", "#4ac080", "#5aa8ff", "#ff8a3a", "#f0a0c0"][(i + j * 2) % 5]!); s.p(15, 4, 4, 2, "#5af0ff"), s.p(16, 8, 2, 4, D), s.p(6, 18, 9, 3, K), s.p(16, 14, 2, 1, W); },
  // ---------------------------------------------- in tasca alla gente
  "p:auricolari": (s) => { b(s, 5, 11, 14, 10, W), s.p(5, 14, 14, 1, M), s.p(11, 16, 2, 1, "#4aff8c"), s.disc(7, 5, 2, 2, W), s.p(7, 6, 2, 5, W), s.disc(16, 5, 2, 2, W), s.p(15, 6, 2, 5, W), s.dot(6, 5, D), s.dot(17, 5, D); },
  "p:orologio": (s) => { s.p(8, 1, 8, 6, "#3a4a70"), s.p(8, 17, 8, 6, "#3a4a70"), s.p(9, 2, 1, 4, "#5a6a98"), b(s, 6, 6, 12, 12, "#2a2e38"), s.p(8, 8, 8, 8, "#0c1420"), s.line(9, 13, 11, 13, "#ff4a62"), s.line(11, 13, 12, 9, "#ff4a62"), s.line(12, 9, 13, 14, "#ff4a62"), s.p(14, 13, 2, 1, "#ff4a62"), s.p(18, 10, 1, 3, M); },
  "p:tastiera": (s) => { b(s, 1, 7, 22, 12, "#c8ced8"); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 9; i += 1) s.p(3 + i * 2, 9 + j * 2, 1, 1, (i + j) % 7 ? "#5a6272" : "#ff5a3a"); s.p(7, 16, 10, 1, "#5a6272"), waves(s, 14, 4, "#5af0ff"); },
  "p:tracciatore": (s) => { s.ring(12, 4, 3, 3, M), s.disc(12, 14, 8, 8, W), s.disc(12, 14, 6, 6, "#d8dee6"), s.disc(12, 14, 3, 3, "#4a90ff"), s.dot(11, 13, W), s.p(11, 6, 3, 2, M); },
  "p:bilancia": (s) => { s.p(4, 6, 16, 3, "#d8dee6"), s.p(3, 5, 18, 1, W), s.p(10, 9, 4, 3, M), b(s, 4, 12, 16, 9, "#e04a5a"), s.p(7, 14, 10, 4, "#1c2434"), s.p(9, 15, 1, 2, "#5af0ff"), s.p(11, 15, 1, 2, "#5af0ff"), s.p(13, 15, 2, 2, "#5af0ff"), s.disc(9, 3, 2, 2, "#ff8a3a"), s.disc(14, 3, 2, 2, "#e8c040"); },
  "p:monopattino": (s) => { s.line(16, 3, 18, 18, "#d8dee6", 2), s.p(12, 2, 7, 2, D), s.p(11, 2, 2, 2, "#ff5a3a"), s.p(4, 17, 14, 3, "#4ac080"), s.p(4, 17, 14, 1, "#8af0b0"), s.disc(5, 20, 2, 2, K), s.disc(18, 20, 2, 2, K), s.dot(5, 20, M), s.dot(18, 20, M), s.p(18, 8, 2, 2, "#ffe070"); },
  "p:cassa": (s) => { b(s, 2, 7, 20, 11, "#3a7ac0"), s.disc(7, 12, 4, 4, "#1c2434"), s.disc(7, 12, 1, 1, M), s.disc(17, 12, 4, 4, "#1c2434"), s.disc(17, 12, 1, 1, M), s.p(6, 4, 12, 2, D), s.p(5, 4, 2, 4, D), s.p(17, 4, 2, 4, D), s.p(11, 9, 2, 1, "#ff5a3a"), s.p(11, 11, 2, 5, "#7ab8f0"); },
  "p:auto": (s) => { s.p(5, 6, 13, 6, "#c83a4a"), s.p(6, 5, 11, 1, "#e86a78"), s.p(7, 7, 4, 4, "#a8dcf0"), s.p(12, 7, 5, 4, "#a8dcf0"), b(s, 1, 11, 22, 6, "#c83a4a"), s.disc(6, 17, 3, 3, K), s.disc(18, 17, 3, 3, K), s.dot(6, 17, M), s.dot(18, 17, M), s.p(21, 12, 2, 2, "#ffe070"), s.p(1, 12, 1, 2, "#ff8a3a"), s.p(10, 13, 2, 1, tone("#c83a4a", -0.4)); },
  "p:peluche": (s) => { s.disc(6, 5, 3, 3, "#a8703c"), s.disc(18, 5, 3, 3, "#a8703c"), s.disc(12, 8, 7, 6, "#c08a50"), s.disc(12, 18, 6, 5, "#c08a50"), s.disc(12, 18, 3, 3, "#e8c890"), s.disc(12, 10, 3, 2, "#e8c890"), s.p(8, 7, 2, 2, K), s.p(15, 7, 2, 2, K), s.p(11, 9, 3, 1, K), s.disc(5, 17, 2, 3, "#a8703c"), s.disc(19, 17, 2, 3, "#a8703c"), s.p(10, 14, 5, 2, "#ff4a62"); },
  "p:collare": (s) => { s.ring(12, 9, 9, 6, "#c83a4a"), s.ring(12, 9, 8, 5, "#e86a78"), s.ring(12, 10, 9, 6, "#8a2434"), s.p(11, 15, 3, 2, M), s.disc(12, 19, 3, 3, "#ffd23d"), s.p(12, 18, 1, 2, "#8a6a1c"), s.p(4, 6, 2, 1, W), s.p(18, 6, 2, 1, W); },
  "p:lampada": (s) => { for (let i = 0; i < 9; i += 1) s.p(8 - (i >> 1), 2 + i, 8 + (i >> 1) * 2, 1, tone("#ffb060", 0.24 - i * 0.03)); s.p(4, 11, 16, 1, "#fff0c0"), s.p(11, 12, 3, 7, "#8a5a38"), b(s, 7, 19, 11, 3, "#8a5a38"), s.line(17, 12, 17, 15, M); },
  "p:macchinafoto": (s) => { b(s, 2, 6, 20, 14, "#3a3e4a"), s.p(2, 10, 20, 5, "#6a4a38"), s.p(8, 3, 8, 3, "#5a606e"), s.disc(12, 13, 5, 5, "#1a1c24"), s.disc(12, 13, 3, 3, "#2a5a90"), s.dot(11, 11, W), s.p(18, 7, 2, 2, "#ffe070"), s.p(4, 5, 3, 1, "#ff5a3a"); },
  "p:sigaretta": (s) => { b(s, 7, 10, 10, 12, "#8a4ac0"), s.p(7, 9, 10, 2, "#d8dee6"), s.p(10, 7, 4, 2, M), s.p(9, 15, 6, 4, "#1c1430"), s.p(10, 16, 4, 2, "#5af0ff"); for (const [x, y] of [[12, 5], [11, 3], [13, 2], [14, 4], [10, 1]] as const) s.p(x, y, 2, 1, "#ff8a3a"); s.dot(12, 4, "#ffe070"); },
  "p:console": (s) => { b(s, 1, 6, 22, 13, "#e0584a"), s.p(6, 8, 12, 9, "#1a1c24"), s.p(7, 9, 10, 7, "#6ab84a"), s.p(9, 13, 2, 2, K), s.p(13, 11, 3, 1, K), s.p(12, 14, 4, 1, "#3a7a2c"), s.p(2, 11, 3, 1, K), s.p(3, 10, 1, 3, K), s.dot(20, 10, "#ffe070"), s.dot(21, 12, "#5af0ff"), s.p(4, 15, 1, 1, K), s.p(19, 15, 1, 1, K); },
  // ---------------------------------------------- le copie
  "c:cancello": (s) => { b(s, 7, 8, 10, 14, "#5a6272"), s.disc(12, 12, 2, 2, "#ff5a3a"), s.disc(12, 17, 2, 2, "#4ac080"), s.p(11, 3, 2, 5, M), waves(s, 13, 4, "#5af0ff"); },
  "c:garage": (s) => { s.p(1, 3, 22, 19, "#c8a080"), s.p(1, 2, 22, 2, "#a84a3c"), s.p(4, 6, 16, 16, "#2a2430"); for (let i = 0; i < 4; i += 1) s.p(4, 6 + i * 2, 16, 1, "#d8dee6"), s.p(4, 7 + i * 2, 16, 1, "#8a94a4"); s.disc(8, 19, 2, 2, K), s.disc(16, 19, 2, 2, K), s.p(6, 16, 12, 3, "#3a7ac0"), s.p(7, 17, 2, 1, "#ffe070"), s.p(15, 17, 2, 1, "#ffe070"); },
  "c:auto": (s) => { s.disc(8, 8, 6, 6, "#2a2e38"), s.p(4, 8, 9, 6, "#2a2e38"), s.p(5, 5, 6, 1, D), s.disc(8, 7, 1, 1, "#ff5a3a"), s.p(6, 10, 5, 2, "#4ac080"), s.line(12, 13, 20, 21, "#d8dee6", 3), s.p(17, 15, 2, 2, M), s.p(20, 18, 2, 2, M), waves(s, 14, 5, "#5af0ff"); },
  "c:campanello": (s) => { b(s, 6, 2, 12, 20, "#d8b060"), s.p(8, 4, 8, 4, "#8a6a30"), s.p(9, 5, 6, 1, "#f8ecc8"), s.disc(12, 14, 4, 4, "#f0f2f6"), s.disc(12, 14, 2, 2, "#c83a4a"), s.dot(11, 13, W), s.p(9, 20, 6, 1, "#8a6a30"); },
  "c:allarme": (s) => { b(s, 4, 9, 16, 12, "#e0e4ea"), s.disc(12, 7, 5, 4, "#ff4a4a"), s.dot(10, 5, "#ffc0c0"), s.p(6, 9, 12, 2, M); for (let i = 0; i < 4; i += 1) s.p(7, 13 + i * 2, 10, 1, D); s.line(1, 3, 4, 5, "#ff8a6a"), s.line(22, 3, 19, 5, "#ff8a6a"), s.p(0, 8, 3, 1, "#ff8a6a"), s.p(21, 8, 3, 1, "#ff8a6a"); },
  "c:macchinina": (s) => { s.line(12, 2, 14, 9, M), s.dot(12, 1, "#ff5a3a"), s.p(7, 9, 10, 4, "#ffd23d"), s.p(9, 10, 6, 3, "#1c2434"), b(s, 2, 12, 20, 5, "#ffd23d"), s.p(2, 14, 20, 1, "#e04a5a"), s.disc(6, 18, 4, 4, K), s.disc(18, 18, 4, 4, K), s.disc(6, 18, 1, 1, "#e04a5a"), s.disc(18, 18, 1, 1, "#e04a5a"); },
  "c:lavanderia": (s) => { b(s, 3, 2, 18, 20, "#e0e6ec"), s.p(3, 6, 18, 1, M), s.p(5, 3, 3, 2, "#5aa8ff"), s.dot(18, 4, "#4aff8c"), s.disc(12, 14, 6, 6, D), s.disc(12, 14, 5, 5, "#6ac0e8"), s.p(8, 14, 9, 4, "#c878b8"), s.p(10, 12, 4, 3, "#ffd23d"), s.dot(9, 11, W); },
  "c:badge": (s) => { s.line(8, 0, 11, 6, "#3a7ac0", 2), s.line(16, 0, 13, 6, "#3a7ac0", 2), b(s, 5, 6, 14, 17, W), s.p(5, 8, 14, 3, "#3a7ac0"), s.p(10, 7, 4, 1, D), s.p(7, 13, 5, 6, "#e0b898"), s.p(7, 12, 5, 2, "#4a3020"), s.p(7, 18, 5, 2, "#c84858"), s.p(13, 13, 4, 1, D), s.p(13, 15, 3, 1, M), s.p(13, 18, 4, 3, "#e0b040"); },
  "c:albergo": (s) => { card(s, "#6a2434", "#d8b060"), s.p(4, 13, 1, 4, W), s.p(6, 13, 1, 4, W), s.p(4, 15, 3, 1, W), s.p(10, 14, 6, 1, "#d8b060"), s.p(10, 16, 9, 1, "#a87a40"), s.p(16, 12, 4, 3, "#e0b040"); },
  "c:mezzi": (s) => { card(s, "#2a8a6a", "#f0f2f6"), s.p(5, 12, 9, 4, "#ffd23d"), s.p(6, 13, 2, 2, "#1c2434"), s.p(9, 13, 2, 2, "#1c2434"), s.dot(6, 17, K), s.dot(12, 17, K), waves(s, 14, 14, W); },
  "c:concerto": (s) => { s.ring(12, 12, 10, 7, "#ff3fd0"), s.ring(12, 12, 9, 6, "#ff8ae8"), s.ring(12, 13, 10, 7, "#a82488"), b(s, 8, 15, 9, 6, "#1c1430"), s.p(10, 16, 1, 3, "#ffe070"), s.p(12, 17, 1, 2, "#5af0ff"), s.p(14, 16, 1, 3, "#4aff8c"), s.dot(5, 6, W), s.dot(19, 7, W); },
  "c:distributore": (s) => { b(s, 3, 9, 11, 7, "#3a7ac0"), s.disc(5, 12, 1, 1, K), s.p(14, 11, 7, 3, "#e0b040"), s.p(16, 11, 1, 3, "#8a6a1c"), s.p(18, 11, 1, 3, "#8a6a1c"), s.p(13, 17, 8, 5, W), s.p(14, 18, 6, 1, "#5a3420"), s.p(21, 18, 1, 3, W), s.dot(15, 15, M), s.dot(18, 14, M), s.p(7, 11, 5, 2, W); },
  "c:palestra": (s) => { card(s, "#e8a030", "#1c1e28"), s.p(5, 14, 2, 4, K), s.p(7, 13, 2, 6, K), s.p(9, 15, 6, 2, D), s.p(15, 13, 2, 6, K), s.p(17, 14, 2, 4, K); },
  "c:vuota": (s) => { card(s, "#e8ecf2", "#c0c8d2"), s.p(4, 13, 6, 4, "#e0b040"), s.p(6, 13, 1, 4, "#a87a20"), s.p(4, 15, 6, 1, "#a87a20"), waves(s, 14, 15, "#8a94a4"); },
  // ---------------------------------------------- gli strumenti
  "a:stilo": (s) => { for (let i = 0; i < 4; i += 1) s.line(5 + i * 4, 19 - i * 5, 9 + i * 4, 14 - i * 5, i % 2 ? W : M, i < 2 ? 2 : 1); b(s, 2, 18, 7, 5, "#2a2e38"); },
  "a:filo": (s) => { s.disc(10, 13, 9, 9, "#a8642c"), s.disc(10, 13, 5, 5, "#5a3a24"), s.disc(10, 13, 2, 2, "#c8a070"); for (const r of [6, 8]) s.ring(10, 13, r, r, "#e89a50"); s.sag(16, 6, 23, 2, 2, "#e89a50"); },
  "a:spira": (s) => { for (const r of [9, 8]) s.ring(12, 10, r, r, r === 9 ? "#c87a34" : "#f0b060"); b(s, 8, 18, 9, 5, "#2a2e38"), s.p(12, 20, 1, 1, "#ff5a3a"), s.disc(12, 10, 2, 2, "#5af0ff"); },
  "a:discone": (s) => { s.p(2, 5, 21, 1, W), s.p(12, 1, 1, 5, M); for (let i = -4; i <= 4; i += 1) s.line(12, 7, 12 + i * 2.4, 18 - Math.abs(i), i % 2 ? W : M); s.p(11, 6, 3, 3, D), s.p(12, 17, 1, 6, D); },
  "a:direttiva": (s) => { s.line(2, 17, 21, 7, D, 2); [8, 7, 6, 5, 4].forEach((h, i) => s.line(4 + i * 4, 16 - i * 2 - h, 4 + i * 4, 16 - i * 2 + h, i === 1 ? "#f0b060" : W)); s.p(10, 14, 2, 9, D); },
  "a:parabola": (s) => { for (let j = -9; j <= 9; j += 1) { const w = Math.round(Math.sqrt(81 - j * j) * 0.75); for (let i = -w; i <= w; i += 1) s.dot(13 + i, 10 + j, tone("#cfd6de", -0.24 + ((i + w) / (2 * w + 1)) * 0.44)); } s.line(13, 10, 4, 5, D, 2), s.disc(4, 5, 2, 2, "#f0b060"), s.p(12, 18, 3, 5, D), s.p(8, 22, 11, 1, M); },
  "r:0": (s) => { b(s, 2, 8, 20, 13, "#d8ccac"), s.p(4, 10, 8, 9, "#6a5a40"); for (let i = 0; i < 4; i += 1) s.p(4, 11 + i * 2, 8, 1, "#a89870"); s.p(14, 10, 6, 3, "#f8ecc0"), s.disc(17, 17, 2, 2, D), s.line(18, 8, 22, 1, M), s.p(2, 14, 20, 2, "#c8b050"); },
  "r:1": (s) => { b(s, 1, 8, 15, 9, "#2a2e38"), s.p(16, 10, 5, 5, M), s.p(17, 11, 3, 1, D), s.p(17, 13, 3, 1, D), s.p(3, 10, 3, 1, "#4aff8c"), s.p(3, 13, 9, 2, "#5aa8ff"), s.p(1, 11, 1, 3, "#e0b040"); },
  "r:2": (s) => { b(s, 1, 5, 22, 15, "#3e444e"), s.p(3, 7, 12, 8, "#0a3a20"), s.line(3, 13, 6, 12, "#5af09a"), s.line(6, 12, 8, 8, "#5af09a"), s.line(8, 8, 10, 13, "#5af09a"), s.line(10, 13, 14, 12, "#5af09a"), s.disc(19, 12, 3, 3, M), s.dot(20, 11, D), s.p(17, 7, 4, 2, "#f8ecc0"); for (let i = 0; i < 6; i += 1) s.p(3 + i * 2, 17, 1, 1, "#ffb42a"); s.p(0, 8, 1, 9, M), s.p(23, 8, 1, 9, M); },
  "r:3": (s) => { b(s, 0, 4, 24, 17, "#c8ced6"), s.p(2, 6, 14, 10, "#1a0830"), s.p(4, 12, 1, 4, "#ff8838"), s.p(7, 8, 1, 8, "#fff6b0"), s.p(10, 11, 1, 5, "#ff8838"), s.p(13, 10, 1, 6, "#b02c5c"); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 2; i += 1) s.p(18 + i * 3, 6 + j * 3, 2, 2, j === 3 ? "#ff5a3a" : D); s.p(2, 18, 7, 2, W), s.p(3, 18, 3, 1, "#a83a34"); },
  "b:0": (s) => { b(s, 8, 5, 8, 17, "#e0b040"), s.p(10, 3, 4, 2, M), s.p(8, 5, 8, 6, "#2a2e38"), s.p(11, 14, 2, 4, W), s.p(10, 15, 4, 2, W); },
  "b:1": (s) => { for (let i = 0; i < 3; i += 1) b(s, 3 + i * 6, 6, 5, 14, ["#3a7ac0", "#4a8ad0", "#3a7ac0"][i]!), s.p(4 + i * 6, 4, 3, 2, M); s.p(3, 11, 17, 3, "#f0e8d0"), s.line(18, 4, 22, 2, "#ff4a4a"); },
  "b:2": (s) => { b(s, 4, 6, 16, 16, "#3c6448"), s.p(6, 13, 12, 7, tone("#3c6448", -0.2)), s.p(8, 3, 8, 3, "#2a4634"), s.p(6, 8, 12, 3, "#1a1c24"); for (let i = 0; i < 5; i += 1) s.p(7 + i * 2, 9, 1, 1, "#5af09a"); s.p(11, 15, 2, 4, "#ffe070"), s.p(10, 16, 4, 2, "#ffe070"); },
  "k:0": (s) => { b(s, 3, 6, 18, 12, "#2a7a4a"), s.p(5, 8, 6, 5, K), s.p(13, 8, 3, 3, M), s.p(5, 18, 13, 3, "#e0b040"); for (let i = 0; i < 6; i += 1) s.p(6 + i * 2, 18, 1, 3, "#8a6a1c"); s.p(18, 8, 1, 1, "#4aff8c"); },
  "k:1": (s) => { b(s, 2, 10, 15, 10, "#2a7a4a"), s.p(4, 12, 5, 4, K), s.line(18, 14, 18, 1, "#2a2e38", 2), s.p(16, 13, 4, 3, "#e0b040"), s.p(4, 20, 10, 2, "#e0b040"), waves(s, 12, 5, "#5af0ff"); },
  "k:2": (s) => { b(s, 1, 9, 13, 8, "#2a5a9a"), b(s, 8, 14, 13, 8, "#2a7a4a"), s.p(3, 11, 4, 3, K), s.p(10, 16, 4, 3, K), s.line(15, 9, 17, 1, "#2a2e38", 2), s.line(21, 14, 22, 3, "#2a2e38", 2), s.dot(11, 11, "#4aff8c"), s.dot(18, 16, "#4aff8c"); },
  "n:0": (s) => { b(s, 7, 9, 10, 13, "#3a6ad0"), s.p(9, 3, 6, 6, M), s.p(10, 5, 1, 2, D), s.p(13, 5, 1, 2, D), s.line(12, 11, 12, 19, W), s.line(12, 11, 14, 13, W), s.line(14, 13, 10, 17, W), s.line(10, 13, 14, 17, W), s.line(14, 17, 12, 19, W); },
  "n:1": (s) => { b(s, 4, 11, 12, 11, "#3a6ad0"), s.p(6, 6, 8, 5, M), s.line(18, 20, 18, 2, "#2a2e38", 2), s.p(15, 18, 4, 3, D), s.line(10, 13, 10, 20, W), s.line(10, 13, 12, 15, W), s.line(12, 15, 8, 18, W), s.line(8, 15, 12, 18, W), s.line(12, 18, 10, 20, W); },
  "n:2": (s) => { b(s, 3, 9, 18, 13, "#c83aa8"), s.line(6, 9, 4, 1, "#2a2e38", 2), s.line(18, 9, 20, 1, "#2a2e38", 2), s.p(5, 11, 8, 6, "#1c1430"), s.p(6, 14, 1, 2, "#4aff8c"), s.p(8, 12, 1, 4, "#4aff8c"), s.p(10, 13, 1, 3, "#4aff8c"), s.disc(17, 13, 2, 2, W), s.p(5, 19, 2, 1, "#ffe070"), s.p(8, 19, 2, 1, "#ffe070"); },
};
const cache = new Map<string, Uint32Array>();
/** L'icona con il suo contorno, in punti; EMPTY dove non c'è niente. */
function pixels(id: string): Uint32Array {
  let a = cache.get(id);
  if (!a) {
    const s = new Pix(IC, IC);
    s.a.fill(EMPTY);
    (ICON[id] ?? ICON["c:vuota"]!)(s);
    const f = (x: number, y: number) => x >= 0 && y >= 0 && x < IC && y < IC && s.a[y * IC + x] !== EMPTY;
    a = s.a.slice();
    for (let y = 0; y < IC; y += 1) for (let x = 0; x < IC; x += 1) if (!f(x, y) && (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1))) a[y * IC + x] = 0x0a0c14;
    cache.set(id, a);
  }
  return a;
}
/** Dentro un'altra scena, senza fondo. `kind` è un aggeggio che qualcuno ha in tasca. */
export function icon24(s: Pix, x: number, y: number, kind: string) {
  const a = pixels(`p:${kind}`);
  for (let j = 0; j < IC; j += 1) for (let i = 0; i < IC; i += 1) if (a[j * IC + i] !== EMPTY) s.g(x + i, y + j, 1, 1, a[j * IC + i]!, s.self);
}
const BACK: Record<string, [string, string]> = { d: ["#1c2a4c", "#34508c"], p: ["#1c3444", "#2c6a78"], c: ["#3a2a1c", "#7a5630"], a: ["#1c3428", "#34684c"], r: ["#2c1c3c", "#5a3a70"], b: ["#3c1c24", "#74343c"], k: ["#1c2a4c", "#34508c"], n: ["#1c3444", "#2c6a78"] };
export function drawRIcon(g: G, id: string) {
  const s = new Pix(IC, IC);
  const [lo, hi] = BACK[id[0]!] ?? BACK.d!;
  s.live = true, s.self = 255;
  s.fade(0, 0, IC, IC, hi, lo, 4);
  for (let i = 0; i < 30; i += 1) grain(i, 3) < 0.4 && s.dot((i * 7) % IC, (i * 11) % IC, mix(hi, "#ffffff", 0.08));
  const a = pixels(id);
  for (let i = 0; i < a.length; i += 1) if (a[i] !== EMPTY) s.out[i] = a[i]!;
  s.flush(g);
}
