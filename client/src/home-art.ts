// Casa tua, vista da dentro: è la prima cosa che si vede tornando. Ogni oggetto racconta un pezzo della giornata: il telefono
// che lampeggia, la valigia vicino al letto, il sughero con i casi, la radio sul davanzale. I mobili sono quelli del palazzo.
import type { SpotId } from "../../shared/today.ts";
import { sculpt, type Blob } from "./blob.ts";
import { dressOf } from "./folk-art.ts";
import { bayer, grain, mix, Pix, rnd, skyAt, smooth, tone, type C } from "./pix.ts";
import { outlook } from "./roof-art.ts";
import { wordW, write } from "./towns-art.ts";

export const HOME_W = 480;
export const HOME_H = 190;
const W = HOME_W;
const F = 126;
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
type P = (s: Pix) => void;
type L = (s: Pix, t: number) => void;
export type HomeView = { city: string; hour: number; sky: string; use: Record<string, string>; look: number; asleep: boolean; away: boolean; lit: SpotId[]; day: number };
/** Dove si tocca: chi sta davanti viene prima. */
export const HOME_SPOTS: Record<SpotId, { x: number; y: number; w: number; h: number }> = {
  borsone: { x: 138, y: 154, w: 46, h: 28 }, valigia: { x: 92, y: 144, w: 42, h: 36 }, giornale: { x: 12, y: 134, w: 46, h: 20 }, diario: { x: 208, y: 100, w: 25, h: 11 }, radio: { x: 200, y: 66, w: 32, h: 22 },
  terminale: { x: 254, y: 80, w: 52, h: 30 }, telefono: { x: 62, y: 78, w: 32, h: 24 }, sughero: { x: 62, y: 22, w: 58, h: 44 }, banco: { x: 322, y: 78, w: 60, h: 68 }, letto: { x: 98, y: 84, w: 94, h: 58 }, finestra: { x: 196, y: 12, w: 112, h: 66 }, porta: { x: 8, y: 34, w: 50, h: 96 },
};
const WIN = { x: 200, y: 14, w: 104, h: 66 };

// ---------------------------------------------------------------- i mobili, grandi: gli stessi del palazzo
const MURI: Record<string, P> = {
  crepe: (s) => {
    s.plaster(0, 0, W, F, "#8f8a7e", 0.06, 5);
    for (const [x0, y0, n] of [[132, 8, 34], [318, 70, 24], [448, 12, 40], [70, 70, 14]] as const) { let [x, y] = [x0, y0]; for (let i = 0; i < n; i += 1) s.dot(x, y, "#5a564c"), s.dot(x + 1, y, "#a8a294"), (x += grain(i, x0) > 0.62 ? 1 : grain(i, x0) < 0.3 ? -1 : 0), (y += 1); }
    for (let i = 0; i < 60; i += 1) s.veil(430 + grain(i, 1) * 34, 8 + grain(i, 2) * 26, 6, 2, "#5e6a5c", 0.16);
    s.bricks(334, 92, 24, 12, "#9a5a44", { bw: 7, bh: 3, seed: 2 });
  },
  verde: (s) => { s.p(0, 0, W, F, "#3c6a54"); for (let x = 0; x < W; x += 24) s.p(x, 0, 10, F, "#42735b"); for (let y = 6; y < F; y += 16) for (let x = (y % 32 < 16 ? 5 : 17); x < W; x += 24) s.art(x - 3, y, [".a.a.", "aabaa", ".bcb.", "..d..", ".d.d."], { a: "#8ab884", b: "#b8d49a", c: "#f0e0a0", d: "#2c5442" }); },
  notte: (s) => { s.plaster(0, 0, W, F, "#2a3768", 0.04, 9); for (let i = 0; i < 110; i += 1) { const [x, y] = [grain(i, 11) * W, grain(i, 12) * F]; const b = grain(i, 13); s.dot(x, y, b > 0.6 ? "#f0e6a8" : "#7c88c0"); if (b > 0.86) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) s.dot(x + a, y + c, "#a8a68c"); } },
  rosa: (s) => { s.p(0, 0, W, F, "#a8747c"); for (let x = 0; x < W; x += 16) s.p(x, 0, 1, F, "#bc8a8e"), s.p(x + 1, 0, 1, F, "#94646e"); for (let y = 8; y < F; y += 18) for (let x = (y % 36 < 18 ? 8 : 0); x < W; x += 16) s.art(x - 2, y, [".a.", "aba", ".a.", ".c."], { a: "#e0b0ae", b: "#f4dcc0", c: "#7a5a54" }); },
  mattoni: (s) => s.bricks(0, 0, W, F, "#96503c", { bw: 11, bh: 5, vary: 0.2, seed: 21 }),
  legno: (s) => { s.wood(0, 0, W, F, "#8c5e3a", { step: 11, vert: true, seed: 17 }); for (let x = 0; x < W; x += 66) s.p(x, 0, 3, F, "#5a3822"), s.p(x + 3, 0, 1, F, "#b8865a"); },
};
const [LX, LY] = [158, 30];
const LUCE: Record<string, { c: C; k: number; draw: P }> = {
  nuda: { c: "#ffe2a4", k: 0.62, draw: (s) => { s.p(LX, 7, 1, LY - 12, "#1c1820"), s.p(LX - 2, LY - 6, 5, 4, "#3a3440"), s.p(LX - 2, LY - 6, 5, 1, "#8a8290"), s.self = 255, s.disc(LX, LY + 2, 4, 4, "#ffeab0"), s.disc(LX, LY + 2, 2, 2, "#ffffff"), s.self = 0; } },
  paralume: { c: "#ffd098", k: 0.72, draw: (s) => { s.p(LX, 7, 1, LY - 16, "#1c1820"); for (let j = -12; j <= 12; j += 1) { const w = Math.sqrt(1 - (j / 12.6) ** 2) * 15; s.g(LX - w, LY + j, w * 2, 1, (j + 12) % 4 === 0 ? "#e0aa68" : tone("#ffe0ac", -Math.abs(j) * 0.012), 235); } } },
  neon: { c: "#ff86d0", k: 0.82, draw: (s) => { s.p(LX - 30, 12, 60, 3, "#2a2432"), s.self = 255; const z = [[-28, 26], [-18, 18], [-10, 28], [2, 18], [10, 28], [18, 18], [28, 26]] as const; for (let i = 0; i + 1 < z.length; i += 1) s.line(LX + z[i]![0], z[i]![1], LX + z[i + 1]![0], z[i + 1]![1], "#ff5cc0", 2), s.line(LX + z[i]![0], z[i]![1], LX + z[i + 1]![0], z[i + 1]![1], "#ffd8f0"); s.self = 0; } },
  cristallo: { c: "#fff0d0", k: 0.92, draw: (s) => { s.p(LX, 7, 1, 8, "#c8a050"), s.disc(LX, 16, 3, 3, "#d8b060"); for (const [r, y] of [[20, 24], [13, 32]] as const) { for (let i = -r; i <= r; i += 1) s.dot(LX + i, y + (1 - (i / r) ** 2) * 3, "#e0b860"); for (let i = -r; i <= r; i += 4) s.g(LX + i, y - 4 + (1 - (i / r) ** 2) * 3, 1, 3, "#fff8d8"), s.g(LX + i, y + 3 + (1 - (i / r) ** 2) * 3, 1, 3, i % 8 ? "#a8d8f0" : "#ffffff", 200), s.g(LX + i + 1, y + 4 + (1 - (i / r) ** 2) * 3, 1, 1, "#e8c8f8", 200); } s.g(LX, 40, 1, 4, "#ffffff"), s.g(LX - 1, 41, 3, 2, "#c8e8ff"); } },
};
/** Il letto sta di fianco, la testa verso la porta: x 100-190. */
const quilt = (s: Pix, x: number, y: number, w: number, h: number, c: C, c1: C, seed: number) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const f = Math.sin(i * 0.22 + j * 0.35 + smooth(i, j, 9, seed) * 5); const q = (Math.floor((i + j * 0.5) / 11) + Math.floor(j / 8)) % 2; s.dot(x + i, y + j, tone(q ? c : c1, f * 0.09 + (j === 0 ? 0.16 : 0) - (j / h) * 0.12 + (bayer(i, j) * 0.05))); } };
const pillow = (s: Pix, x: number, y: number, c: C = "#e8e4dc") => sculpt(s, [{ x, y, rx: 11, ry: 6, a: -0.12, c }, { x: x + 3, y: y + 1, rx: 9, ry: 5, z: 1, a: 0.1, c }], { line: 0.35 });
const LETTO: Record<string, { y: number; draw: P }> = {
  materasso: { y: 122, draw: (s) => { s.veil(98, 139, 94, 4, "#04060c", 0.5), s.box(100, 126, 88, 14, "#b8b0a0", 0.2); for (let x = 102; x < 187; x += 6) s.p(x, 127, 2, 12, "#7a90a8"); s.p(100, 125, 88, 2, "#d8d0c0"), pillow(s, 114, 121), quilt(s, 126, 120, 63, 14, "#5a6a88", "#66789a", 3); } },
  singolo: { y: 109, draw: (s) => { s.veil(98, 139, 94, 4, "#04060c", 0.5), s.box(98, 96, 5, 45, "#7a4e30", 0.3), s.box(186, 108, 5, 33, "#7a4e30", 0.3), s.wood(103, 124, 83, 9, "#8a5a38", { step: 5, seed: 4 }), s.p(103, 133, 83, 6, "#120c10"), s.box(102, 113, 85, 12, "#e0dace", 0.15), pillow(s, 114, 108), quilt(s, 126, 107, 62, 21, "#a84a4a", "#c06a58", 5); } },
  ottone: { y: 105, draw: (s) => { s.veil(94, 139, 102, 4, "#04060c", 0.5); for (const [x, y] of [[97, 78], [189, 94]] as const) { s.cyl(x, y, 3, 140 - y, "#d0a040"), s.disc(x + 1, y - 2, 2, 2, "#f0d070"); } for (let i = 0; i < 4; i += 1) s.p(98, 84 + i * 6, 14, 1, "#d8a848"); s.p(100, 82, 10, 1, "#f0d070"), s.p(100, 131, 90, 3, "#b88a34"), s.p(100, 134, 90, 5, "#120c10"), s.box(100, 113, 90, 18, "#ece6da", 0.12), pillow(s, 112, 104, "#f4f0e8"), pillow(s, 120, 107, "#e0c8d0"), quilt(s, 130, 104, 61, 27, "#3a5a8a", "#4a70a4", 7); for (let x = 130; x < 191; x += 5) s.dot(x, 131, "#e0b860"), s.dot(x, 132, "#e0b860"); } },
  capsula: { y: 106, draw: (s) => { s.veil(94, 139, 102, 4, "#04060c", 0.55), s.box(95, 76, 98, 64, "#c4ccd8", 0.25), s.p(95, 76, 98, 3, "#eef2f8"), s.p(100, 82, 88, 44, "#181c2e"), s.g(101, 83, 86, 2, "#8ae0ff", 230), s.box(101, 113, 86, 12, "#dfe4ee", 0.12), pillow(s, 113, 108, "#f0f4fa"), quilt(s, 125, 108, 60, 14, "#5a4a8a", "#6c5ca0", 9); for (let i = 0; i < 20; i += 1) s.p(168 + i, 82, 1, 44 - (i % 4), tone("#7a3c5a", Math.sin(i * 1.1) * 0.25)); s.p(98, 129, 92, 8, "#9aa4b4"), s.g(102, 132, 3, 2, "#4affa0"), s.g(107, 132, 3, 2, "#ffb42a"), write(s, 150, 131, "07", "#3a4252"); } },
};
/** Schermo acceso: righe di testo, un grafico, una mappa. */
const screen = (s: Pix, x: number, y: number, w: number, h: number, k: number, on: boolean) => {
  s.box(x - 2, y - 2, w + 4, h + 4, "#2c2a36", 0.3), s.g(x, y, w, h, on ? (["#06281c", "#0a1c34", "#28101e"] as const)[k % 3]! : "#0c0e14", on ? 255 : 60);
  if (!on) return;
  const c = (["#4affa0", "#5ac8ff", "#ff7ab0"] as const)[k % 3]!;
  if (k % 3 === 0) for (let j = 1; j < h - 1; j += 2) s.g(x + 1, y + j, 2 + grain(j, k) * (w - 5), 1, j % 5 === 0 ? "#d8ffe8" : c);
  else if (k % 3 === 1) for (let i = 1; i < w - 1; i += 2) { const q = 1 + smooth(i, k, 4, 3) * (h - 3); s.g(x + i, y + h - 1 - q, 1, q, c); }
  else for (let i = 0; i < 7; i += 1) { const [a, b] = [x + 2 + grain(i, 4) * (w - 4), y + 2 + grain(i, 5) * (h - 4)]; s.g(a, b, 1, 1, "#ffe0f0"); if (i) s.self = 255, s.line(a, b, x + 2 + grain(i - 1, 4) * (w - 4), y + 2 + grain(i - 1, 5) * (h - 4), "#8a3a60"), s.self = 0; }
};
const keys = (s: Pix, x: number, y: number, w = 24) => { s.p(x, y, w, 4, "#5a5868"), s.p(x, y, w, 1, "#9a98a8"); for (let i = 1; i < w - 1; i += 2) s.dot(x + i, y + 1, "#d8d4e0"), s.dot(x + i, y + 2, "#c0bccc"); };
/** Il tavolo sta sotto la finestra, contro il muro: x 200-312, il piano a y 108. */
const TAVOLO: Record<string, (s: Pix, on: boolean) => void> = {
  campeggio: (s, on) => { s.p(204, 108, 104, 5, "#5a7a6a"), s.p(204, 108, 104, 1, "#a0c4ac"), s.p(204, 112, 104, 1, "#2a3a34"); for (const [a, b] of [[210, 230], [302, 282]] as const) s.line(a, 113, b, 148, "#a8b0bc", 2), s.line(b, 113, a, 148, "#7a828e", 2); s.box(262, 92, 32, 16, "#3a3844", 0.3), screen(s, 265, 94, 24, 11, 0, on), keys(s, 264, 106, 28); },
  terminale: (s, on) => { s.wood(200, 108, 112, 6, "#8c5c3a", { step: 6, seed: 2 }), s.p(200, 108, 112, 1, "#dca670"), s.p(200, 114, 112, 2, "#2c180e"), s.wood(202, 116, 6, 34, "#6e4630", { step: 4, vert: true }), s.wood(272, 116, 38, 32, "#74492e", { step: 6, vert: true, seed: 4 }); for (let j = 0; j < 3; j += 1) s.p(274, 118 + j * 10, 34, 8, "#865638"), s.p(274, 118 + j * 10, 34, 1, "#b8825a"), s.p(288, 121 + j * 10, 7, 2, "#d8b050"); s.box(260, 78, 38, 26, "#c8c0ac", 0.25), s.p(264, 104, 30, 4, "#a89e88"), screen(s, 265, 82, 28, 17, 0, on), s.g(293, 101, 2, 1, "#4affa0"), keys(s, 256, 105, 26); },
  banco: (s, on) => { s.p(198, 108, 116, 5, "#6a7c86"), s.p(198, 108, 116, 1, "#c0d0d8"), s.p(198, 113, 116, 2, "#1c242a"); for (const x of [202, 306]) s.cyl(x, 115, 4, 34, "#7a8a94"); s.p(204, 134, 104, 2, "#5a6a74"), s.box(212, 120, 26, 14, "#4a5662", 0.3), s.box(242, 118, 22, 16, "#7a5a3a", 0.3), s.g(216, 124, 8, 5, "#4affa0", 200); screen(s, 262, 84, 32, 19, 0, on), s.p(274, 104, 8, 4, "#4a4854"), s.box(296, 90, 16, 18, "#3a4650", 0.3), s.g(298, 93, 12, 7, "#0a2c1c"); for (let i = 0; i < 12; i += 1) s.g(298 + i, 96 + Math.sin(i) * 2.4, 1, 1, "#7affb0"); s.disc(300, 104, 1, 1, "#e8c060"), s.disc(306, 104, 1, 1, "#e85a5a"), keys(s, 256, 105, 26); },
  regia: (s, on) => { s.p(196, 108, 120, 6, "#2c2c3a"), s.p(196, 108, 120, 1, "#7a7a94"), s.g(196, 114, 120, 1, "#ff5cc0", 220); for (const x of [200, 306]) s.box(x, 115, 6, 34, "#3a3a4c", 0.3); s.box(276, 118, 24, 30, "#1c1c28", 0.35); for (let i = 0; i < 4; i += 1) s.g(280, 122 + i * 6, 12, 2, (["#4affa0", "#5ac8ff", "#ff7ab0", "#ffd23d"] as const)[i]!, 210); screen(s, 236, 84, 28, 18, 1, on), screen(s, 268, 78, 32, 22, 0, on), screen(s, 304, 86, 14, 18, 2, on); for (const x of [248, 282, 309]) s.p(x, 102, 4, 6, "#4a4858"); keys(s, 254, 105, 30); },
};
const cushion = (s: Pix, x: number, y: number, rx: number, ry: number, c: C, more: Partial<Blob> = {}): Blob => ({ x, y, rx, ry, c, ...more });
/** Il salotto: davanti a destra, x 386-452. */
const SALOTTO: Record<string, P> = {
  scatole: (s) => { s.veil(386, 158, 70, 4, "#04060c", 0.5); const box = (x: number, y: number, w: number, h: number, w0: string) => { s.box(x, y, w, h, "#b08450", 0.22), s.p(x + w / 2 - 3, y, 6, h, "#c8a068"), s.p(x, y + 4, w, 1, "#8a6034"), write(s, x + 4, y + h - 11, w0, "#5a3c20"); }; box(390, 126, 34, 34, "LIBRI"), box(418, 134, 34, 26, "CAVI"), box(396, 104, 30, 23, "BOH"); s.p(396, 103, 12, 2, "#c8a068"), s.line(408, 103, 414, 97, "#c8a068", 2); },
  poltrona: (s) => { s.veil(388, 158, 60, 4, "#04060c", 0.5); const c = "#7a2c4a"; sculpt(s, [cushion(s, 418, 124, 24, 26, c), cushion(s, 418, 146, 25, 11, tone(c, 0.12), { z: 9 }), cushion(s, 394, 141, 7, 17, c, { z: 12 }), cushion(s, 442, 141, 7, 17, c, { z: 12 })], { soft: 1.4 }); for (const [x, y] of [[408, 114], [418, 112], [428, 114], [413, 124], [423, 124]] as const) s.dot(x, y, "#3a1424"), s.dot(x, y - 1, "#c0708c"); for (const x of [394, 438]) s.p(x, 156, 4, 5, "#4a2c1c"); sculpt(s, [cushion(s, 412, 138, 9, 7, "#d8a848", { a: 0.4 })], { line: 0.4 }); },
  amaca: (s) => { s.veil(384, 160, 72, 3, "#04060c", 0.35), s.line(382, 92, 386, 160, "#6a4428", 3), s.line(456, 92, 452, 160, "#6a4428", 3), s.p(378, 159, 12, 3, "#4a2c1c"), s.p(448, 159, 12, 3, "#4a2c1c"); for (let i = 0; i <= 66; i += 1) { const k = i / 66; const y = 100 + Math.sin(k * Math.PI) * 34; const h = 3 + Math.sin(k * Math.PI) * 10; for (let j = 0; j < h; j += 1) s.dot(386 + i, y + j, tone(["#e0683c", "#f0c860", "#3a8a8a", "#e8dcc0"][Math.floor(i / 5) % 4]!, (j / h) * -0.3 + bayer(i, j) * 0.08)); if (i % 5 === 0 && i > 8 && i < 60) s.p(386 + i, y + h, 1, 3, "#e8dcc0"); } },
  divano: (s) => { s.veil(378, 158, 82, 4, "#04060c", 0.5); const c = "#3a6a72"; sculpt(s, [cushion(s, 402, 128, 20, 18, c), cushion(s, 436, 128, 20, 18, c), cushion(s, 402, 146, 20, 9, tone(c, 0.12), { z: 8 }), cushion(s, 436, 146, 20, 9, tone(c, 0.12), { z: 8 }), cushion(s, 382, 142, 6, 15, c, { z: 11 }), cushion(s, 456, 142, 6, 15, c, { z: 11 })], { soft: 1.2 }); s.p(382, 154, 74, 4, tone(c, -0.4)); for (const x of [384, 450]) s.p(x, 157, 4, 4, "#3a2418"); sculpt(s, [cushion(s, 394, 136, 8, 7, "#e0a050", { a: 0.3 })], { line: 0.4 }), sculpt(s, [cushion(s, 444, 136, 8, 7, "#c85a6a", { a: -0.3 })], { line: 0.4 }); },
  cabinato: (s) => { s.veil(396, 160, 52, 4, "#04060c", 0.55); const c = "#2c3c8a"; s.p(400, 84, 40, 76, c), s.p(400, 84, 3, 76, tone(c, 0.25)), s.p(437, 84, 3, 76, tone(c, -0.35)), s.p(400, 70, 40, 14, "#1a1a2a"), s.g(403, 72, 34, 10, "#ffcc3d", 245), write(s, 420 - wordW("NOVA") / 2, 74, "NOVA", "#a82040"), s.p(405, 88, 30, 24, "#101018"), s.g(407, 90, 26, 20, "#0c1034"); for (let i = 0; i < 5; i += 1) s.g(410 + i * 4, 93 + (i % 2) * 3, 3, 2, ["#ff5a6a", "#4affa0", "#ffd23d", "#5ac8ff", "#ff7ad0"][i]!); s.g(419, 106, 3, 2, "#ffffff"); for (let j = 0; j < 9; j += 1) s.p(400 - j * 0.5, 114 + j, 40 + j, 1, tone("#3a3a4c", 0.2 - j * 0.03)); s.p(410, 111, 2, 5, "#d8d8e0"), s.disc(411, 111, 2, 2, "#e83a4a"); for (let i = 0; i < 3; i += 1) s.disc(422 + i * 5, 118, 1, 1, ["#ffd23d", "#4affa0", "#5ac8ff"][i]!); s.box(412, 132, 16, 18, "#1c1c28", 0.3), s.g(416, 138, 2, 4, "#ff5a5a"), s.g(422, 138, 2, 4, "#ff5a5a"); for (let i = 0; i < 6; i += 1) s.line(403, 128 + i * 4, 409, 124 + i * 4, i % 2 ? "#ff5cc0" : "#ffcc3d"), s.line(436, 128 + i * 4, 431, 124 + i * 4, i % 2 ? "#ff5cc0" : "#ffcc3d"); },
};
/** La parete a destra della finestra: x 318-378, y 16-66. */
const PARETE: Record<string, P> = {
  chiodo: (s) => { s.p(347, 30, 2, 2, "#d8dce4"), s.dot(348, 32, "#2a2a32"), s.veil(332, 34, 32, 26, "#ffffff", 0.08); },
  poster: (s) => { s.veil(330, 19, 40, 52, "#04060c", 0.4), s.p(327, 15, 40, 52, "#f0e8d4"), s.fade(329, 17, 36, 34, "#2c1850", "#ff6a4a", 7), s.disc(347, 40, 9, 9, "#ffd060"); for (let i = 0; i < 6; i += 1) s.p(338, 42 + i * 2, 18, 1, "#e8604a"); for (let i = 0; i < 12; i += 1) { const h = 4 + grain(i, 6) * 12; s.p(329 + i * 3, 51 - h, 3, h, "#180c2c"); } s.p(329, 51, 36, 14, "#180c2c"), write(s, 347 - wordW("REPLICA") / 2, 54, "REPLICA", "#ffd060"), s.p(335, 62, 24, 1, "#a87a9a"), s.p(345, 14, 4, 2, "#d8d0a0"); },
  mappa: (s) => { s.veil(323, 21, 56, 40, "#04060c", 0.4), s.p(320, 18, 56, 40, "#6a4428"), s.p(321, 19, 54, 1, "#b88858"), s.p(322, 20, 52, 36, "#88b4c4"); for (let y = 0; y < 36; y += 1) for (let x = 0; x < 52; x += 1) { const [u, v] = [x / 52, y / 36]; const land = (Math.hypot((u - 0.2) * 1.5, (v - 0.3) * 1.2) < 0.18) || (Math.hypot((u - 0.29) * 2.6, (v - 0.68)) < 0.2) || (Math.hypot((u - 0.52) * 2.2, (v - 0.62)) < 0.2) || (Math.hypot((u - 0.66) * 0.95, (v - 0.29) * 1.4) < 0.2) || (Math.hypot((u - 0.87) * 1.7, (v - 0.76) * 1.6) < 0.1); if (land && smooth(x, y, 3, 8) > 0.24) s.dot(322 + x, 20 + y, smooth(x, y, 5, 2) > 0.55 ? "#d0c080" : "#8ab070"); } for (const [x, y, c] of [[334, 30, 0], [350, 28, 1], [351, 40, 2], [366, 32, 0], [338, 43, 1], [367, 47, 2], [357, 31, 0]] as const) s.disc(x, y, 1, 1, ["#e83a4a", "#ffd23d", "#3a6ae8"][c]!), s.dot(x - 1, y - 1, "#ffffff"); s.sag(334, 30, 350, 28, 3, "#e83a4a"), s.sag(350, 28, 366, 32, 3, "#e83a4a"); },
  vinili: (s) => { for (const y of [38, 62]) { s.veil(320, y + 3, 58, 3, "#04060c", 0.4), s.wood(318, y, 60, 3, "#8a5a38", { step: 3 }), s.p(318, y, 60, 1, "#d8a068"); } const r = rnd(31); for (const y of [18, 42]) for (let x = 320; x < 374; ) { const w = 1 + Math.floor(r() * 2); if (y === 42 && x > 344 && x < 366) { x += 1; continue; } const h = 18 + r() * 2; s.p(x, y + 20 - h, w, h, ["#c84a4a", "#e0b050", "#3a7a8a", "#6a4a8a", "#d8d0c0", "#2c3448", "#4a8a5a"][Math.floor(r() * 7)]!); x += w; } s.box(345, 44, 20, 18, "#f0e4c8", 0.15), s.disc(355, 53, 7, 7, "#181820"), s.disc(355, 53, 2, 2, "#e83a4a"), s.ring(355, 53, 5, 5, "#3a3a48"); },
  insegna: (s) => { s.p(320, 22, 58, 34, "#1c1a26"), s.p(320, 22, 58, 1, "#4a4658"), s.self = 255; s.ring(349, 39, 26, 14, "#3ae0ff"), s.ring(349, 39, 25, 13, "#b8f6ff"), write(s, 349 - wordW("APERTO") / 2, 36, "APERTO", "#ff5c8a"), s.self = 0; },
};
/** L'angolo in fondo a destra: x 456-478. */
const ANGOLO: Record<string, P> = {
  vuoto: () => {},
  ficus: (s) => { s.box(456, 114, 16, 16, "#b05a38", 0.3), s.p(455, 113, 18, 2, "#d87a50"), s.line(464, 113, 462, 74, "#6a4a30", 2), s.line(462, 96, 454, 80, "#6a4a30"), s.line(462, 88, 472, 70, "#6a4a30"); const r = rnd(8); sculpt(s, Array.from({ length: 26 }, () => ({ x: 451 + r() * 24, y: 54 + r() * 38, rx: 5, ry: 3, a: r() * 3, z: r() * 6, c: r() > 0.5 ? "#3a8a4a" : "#56a65a" })), { line: 0.4 }); },
  lava: (s) => { s.box(454, 112, 20, 18, "#5a3a28", 0.3), s.p(459, 106, 10, 6, "#9aa2ae"), s.p(459, 106, 10, 1, "#e8ecf4"); for (let i = 0; i < 28; i += 1) { const w = 5.6 - Math.abs(i - 9) * 0.16; s.g(464 - w + 0.5, 105 - i, w * 2, 1, "#5c2488", 225); } s.p(461, 73, 7, 5, "#9aa2ae"), s.p(461, 73, 7, 1, "#e8ecf4"); },
  acquario: (s) => { s.box(442, 106, 36, 24, "#4a3426", 0.3), s.p(446, 110, 13, 16, "#5c4230"), s.p(462, 110, 13, 16, "#5c4230"), s.p(442, 78, 36, 28, "#a8c8d4"), s.self = 200, s.fade(444, 81, 32, 24, "#4ab8d8", "#1c5a88", 5), s.self = 0; for (let i = 0; i < 32; i += 1) s.g(444 + i, 103 + (i % 3 ? 0 : -1), 1, 2, i % 2 ? "#d8c090" : "#a88c60", 160); for (const [x, h] of [[448, 13], [452, 9], [470, 15]] as const) for (let j = 0; j < h; j += 1) s.g(x + Math.sin(j * 0.7), 102 - j, 2, 1, j % 3 ? "#3aa060" : "#6ad080", 170); s.g(444, 79, 32, 1, "#f0fcff"), s.p(442, 76, 36, 3, "#2a2832"); },
  bibite: (s) => { s.veil(446, 128, 34, 4, "#04060c", 0.5), s.box(446, 58, 32, 72, "#c02838", 0.3), s.g(449, 61, 18, 40, "#fff4d8", 235); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) s.g(450 + i * 4, 63 + j * 10, 3, 7, ["#e84a4a", "#4a9ae8", "#58c070", "#f0a030"][(i + j) % 4]!, 220), s.g(450 + i * 4, 63 + j * 10, 1, 7, "#ffffff", 220); s.p(449, 71, 18, 1, "#a8b0bc"), s.p(449, 81, 18, 1, "#a8b0bc"), s.p(449, 91, 18, 1, "#a8b0bc"), s.p(470, 66, 5, 14, "#1c1a24"), s.g(471, 68, 3, 2, "#4affa0"), s.g(471, 72, 3, 1, "#ffd23d"), s.p(449, 110, 26, 12, "#1c1a24"), s.p(449, 110, 26, 1, "#ff7a80"); },
};
/** Un disegno modellato che si muove appena: ogni posa si fa una volta sola, sulla parte ferma, e poi si ricopia. */
let poses = new Map<string, Uint32Array>();
let posesOf: Pix | null = null;
function still(s: Pix, key: string, x: number, y: number, w: number, h: number, draw: () => void) {
  if (posesOf !== s) (posesOf = s), (poses = new Map());
  const old = poses.get(key);
  if (old) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const o = (y + j) * W + x + i; const c = old[j * w + i]!; if (c !== s.base[o]) s.out[o] = c; } return; }
  draw();
  if (poses.size > 90) poses.clear();
  const a = new Uint32Array(w * h);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) a[j * w + i] = s.out[(y + j) * W + x + i]!;
  poses.set(key, a);
}
const COMPAGNIA: Record<string, L> = {
  nessuno: () => {},
  canarino: (s, t) => { s.p(316, 8, 1, 8, "#c8a050"); for (let i = -8; i <= 8; i += 4) s.p(316 + i, 18, 1, 18, "#e0c070"); s.ring(316, 18, 8, 5, "#e0c070"), s.p(307, 36, 19, 3, "#a87c34"); const h = Math.sin(t / 260) > 0.72 ? 1 : 0; const d = Math.floor(t / 4200) % 2 ? 1 : -1; s.p(311, 32, 11, 1, "#8a5a34"), s.p(314, 26 - h, 5, 6, "#ffd83d"), s.p(314 + d, 24 - h, 4, 3, "#ffe880"), s.p(d > 0 ? 319 : 313, 25 - h, 1, 1, "#ff8a3a"), s.dot(316 + d, 25 - h, "#1a1218"), s.p(d > 0 ? 312 : 318, 30 - h, 3, 1, "#d8a020"); },
  gatto: (s, t) => {
    const up = Math.floor(t / 11000) % 3 === 0; const z = Math.round(Math.sin(t / 900) * 2) / 4; const c = (x: number, y: number): C => (Math.sin(x * 0.9 + y * 0.35) > 0.5 ? "#a8642c" : "#d8903e");
    still(s, `gatto${up}${z}`, 304, 134, 50, 44, () => {
    if (up) sculpt(s, [{ x: 330, y: 163, rx: 9, ry: 11, c }, { x: 329, y: 149 + z, rx: 7, ry: 6.4, z: 5, c }, { x: 324, y: 143 + z, rx: 2.4, ry: 4, a: -0.3, z: 6, c: "#c07830" }, { x: 334, y: 143 + z, rx: 2.4, ry: 4, a: 0.3, z: 6, c: "#c07830" }, { x: 329, y: 166, rx: 5, ry: 7, z: 6, c: "#f0dcc0" }], { fur: 0.06 }), s.p(326, 148 + z, 2, 2, "#b8f060"), s.p(331, 148 + z, 2, 2, "#b8f060"), s.dot(329, 151 + z, "#f08a90");
    else sculpt(s, [{ x: 330, y: 167 - z * 0.6, rx: 15, ry: 7 + z * 0.5, c }, { x: 319, y: 168, rx: 6.4, ry: 5, z: 6, c }, { x: 315, y: 163, rx: 2, ry: 3, z: 6, c: "#c07830" }, { x: 322, y: 163, rx: 2, ry: 3, z: 6, c: "#c07830" }], { fur: 0.06 }), s.p(316, 168, 2, 1, "#4a2a14"), s.p(320, 168, 2, 1, "#4a2a14");
    });
    const w = Math.sin(t / 700) * 3; s.line(up ? 338 : 344, 171, up ? 346 : 350, 167 + w, "#c07830", 2);
  },
  cane: (s, t) => {
    const b = Math.round(Math.sin(t / 900) * 2) * 0.3; const c = "#a8683a";
    still(s, `cane${b}`, 296, 152, 66, 26, () => { sculpt(s, [{ x: 334, y: 165 - b, rx: 19, ry: 8 + b, c }, { x: 350, y: 168, rx: 8, ry: 5, z: 2, c }], { fur: 0.05 }), sculpt(s, [{ x: 314, y: 165, rx: 9, ry: 7, z: 6, c: "#b87846" }, { x: 306, y: 168, rx: 6, ry: 4, z: 10, c: "#e0c0a0" }, { x: 319, y: 166, rx: 3.4, ry: 7, a: 0.3, z: 12, c: "#6a3c20" }], { fur: 0.05 });
    s.p(300, 166, 3, 3, "#1a1218"), s.p(310, 163, 3, 1, "#1a1218"), s.p(310, 172, 6, 2, "#d83a4a"); }); s.line(354, 166, 361, 161 + Math.sin(t / 380) * 3, c, 2);
  },
  robot: (s, t) => { const k = (t / 9000) % 2; const x = 214 + (k < 1 ? k : 2 - k) * 130; const y = 168 + Math.sin(t / 2100) * 4; s.veil(x - 13, y + 4, 26, 3, "#04060c", 0.45), s.disc(x, y + 1, 13, 5, "#2a2c38"), s.disc(x, y - 1, 13, 5, "#d8dce4"), s.disc(x, y - 1, 9, 3, "#b0b8c4"), s.p(x - 3, y - 3, 7, 2, "#3a3e4c"), s.self = 255, s.dot(x - 8, y, "#4affa0"), s.dot(x + (Math.floor(t / 300) % 2 ? 8 : 7), y, "#ff5a6a"), s.self = 0; },
};

// ---------------------------------------------------------------- le cose che ci sono sempre
const cork = (s: Pix, lit: boolean) => {
  const { x, y, w, h } = HOME_SPOTS.sughero;
  s.veil(x + 3, y + 3, w, h, "#04060c", 0.4), s.p(x, y, w, h, "#6a4424"), s.p(x, y, w, 1, "#c08a54"), s.p(x + 3, y + 3, w - 6, h - 6, "#b08048");
  for (let i = 0; i < 520; i += 1) s.dot(x + 3 + grain(i, 1) * (w - 6), y + 3 + grain(i, 2) * (h - 6), ["#8a5e30", "#d0a068", "#9a6c3a"][i % 3]!);
  const note: [number, number, number, number, C][] = [[6, 6, 13, 10, "#f4e8a0"], [23, 5, 12, 14, "#f0ece0"], [40, 7, 12, 9, "#c8e0f0"], [8, 21, 12, 14, "#f0ece0"], [25, 23, 14, 9, "#f0c0b8"], [42, 21, 10, 13, "#f4e8a0"]];
  note.slice(0, lit ? 6 : 4).forEach(([a, b, q, r, c], i) => { s.veil(x + a + 1, y + b + 1, q, r, "#1a1008", 0.5), s.p(x + a, y + b, q, r, c); if (i === 1 || i === 3) s.p(x + a + 1, y + b + 1, q - 2, r - 5, "#7a98b0"), s.disc(x + a + q / 2, y + b + 5, 2, 2, "#d8a88a"), s.p(x + a + 2, y + b + 7, q - 4, 2, "#4a3c5a"); else for (let k = 2; k < r - 1; k += 2) s.p(x + a + 1, y + b + k, q - 3 - (k % 4), 1, "#8a8698"); });
  if (lit) s.sag(x + 29, y + 6, x + 46, y + 22, 3, "#e03040"), s.sag(x + 14, y + 22, x + 29, y + 6, 2, "#e03040"), s.sag(x + 14, y + 22, x + 46, y + 22, 5, "#e03040");
  for (const [a, b, q] of note.slice(0, lit ? 6 : 4)) s.disc(x + a + q / 2, y + b, 1, 1, "#e03040"), s.dot(x + a + q / 2, y + b - 1, "#ffb0a8");
};
const bench: P = (s) => {
  const x = 324;
  s.veil(x - 2, 146, 62, 4, "#04060c", 0.5);
  // la rastrelliera: cacciaviti, pinze, un rocchetto di stagno
  s.p(x + 2, 78, 52, 22, "#4a5a62"), s.p(x + 2, 78, 52, 1, "#8aa0aa"); for (let j = 81; j < 99; j += 4) for (let i = 4; i < 52; i += 4) s.dot(x + 2 + i, j, "#2c383e");
  for (let i = 0; i < 4; i += 1) s.p(x + 7 + i * 5, 82, 2, 6, ["#e84a3a", "#ffc83d", "#3a8ae8", "#58c070"][i]!), s.p(x + 7 + i * 5, 88, 1, 7, "#d8dce4");
  s.line(x + 29, 82, x + 32, 94, "#c83a4a", 2), s.line(x + 34, 82, x + 31, 94, "#c83a4a", 2), s.disc(x + 45, 88, 5, 5, "#c8ccd4"), s.disc(x + 45, 88, 2, 2, "#3a3e48"), s.ring(x + 45, 88, 4, 4, "#8a909c");
  s.wood(x, 112, 58, 6, "#a87848", { step: 6, seed: 8 }), s.p(x, 112, 58, 1, "#e8b880"), s.p(x, 118, 58, 2, "#3a2214"); for (const a of [2, 51]) s.wood(x + a, 120, 5, 27, "#7a5230", { step: 5, vert: true });
  s.p(x + 7, 136, 44, 2, "#6a4628"), s.box(x + 10, 126, 16, 10, "#4a7a5a", 0.3), s.box(x + 30, 122, 18, 14, "#c88a3a", 0.3), s.p(x + 34, 127, 10, 4, "#f0e8d0");
  // l'apparecchio aperto, il saldatore, il gatto a pile
  s.box(x + 18, 99, 24, 13, "#d8ccb0", 0.25), s.p(x + 21, 102, 12, 7, "#22302a"), s.p(x + 23, 104, 3, 2, "#d8a030"), s.p(x + 28, 103, 3, 4, "#3a8a5a"), s.dot(x + 25, 107, "#e8e8f0"), s.p(x + 36, 103, 3, 3, "#5a5460"), s.line(x + 40, 100, x + 47, 90, "#a8b0bc"), s.cyl(x + 48, 106, 5, 6, "#5a626e"), s.line(x + 50, 106, x + 55, 98, "#e85a3a", 2), s.p(x + 4, 108, 10, 4, "#e8e4d8"), s.p(x + 5, 107, 7, 1, "#c03a4a");
};
const door = (s: Pix, k: number) => {
  const [x, y] = [14, 40];
  s.p(x - 6, y - 6, 52, F - y + 6, "#4a3226"), s.p(x - 6, y - 6, 52, 1, "#b0805a"), s.p(x - 6, y - 6, 1, F - y + 6, "#8a6248");
  const c = (["#5a3440", "#3c5a50", "#7a4e30", "#3a4a6a"] as const)[k % 4]!;
  s.wood(x, y, 40, F - y, c, { step: 10, vert: true, seed: k }); for (const [a, b, h] of [[5, 6, 30], [5, 44, 32]] as const) for (const d of [0, 17]) s.p(x + a + d, y + b, 13, h, tone(c, -0.16)), s.p(x + a + d, y + b, 13, 1, tone(c, -0.45)), s.p(x + a + d, y + b + h - 1, 13, 1, tone(c, 0.2)), s.p(x + a + d + 12, y + b, 1, h, tone(c, 0.14));
  s.disc(x + 20, y + 24, 2, 2, "#c8a050"), s.dot(x + 20, y + 24, "#181420"), s.disc(x + 35, y + 47, 2, 2, "#e0b860"), s.dot(x + 34, y + 46, "#fff0b8"), s.p(x + 33, y + 38, 5, 4, "#a88a50"), s.p(x + 30, y + 33, 8, 1, "#c8a050");
  s.p(x, F - 2, 40, 2, "#1a1014"), s.p(x + 1, F + 1, 40, 8, "#6a5a40"), s.p(x + 1, F + 1, 40, 1, "#a08a60"); for (let i = 0; i < 38; i += 2) s.dot(x + 2 + i, F + 9, "#8a7650"); write(s, x + 21 - wordW("CIAO") / 2, F + 2, "CIAO", "#c0a878");
};
const suitcase: P = (s) => { const [x, y] = [94, 148]; s.veil(x, y + 29, 38, 4, "#04060c", 0.5), s.box(x, y, 36, 30, "#9a5a34", 0.28), s.p(x + 1, y + 10, 34, 1, "#6a3a20"), s.p(x + 7, y, 4, 30, "#c89050"), s.p(x + 25, y, 4, 30, "#c89050"), s.p(x + 7, y, 1, 30, "#e8b878"), s.p(x + 25, y, 1, 30, "#e8b878"), s.p(x + 13, y - 4, 10, 2, "#4a2a18"), s.p(x + 13, y - 4, 2, 4, "#4a2a18"), s.p(x + 21, y - 4, 2, 4, "#4a2a18"); for (const [a, b] of [[0, 0], [33, 0], [0, 27], [33, 27]] as const) s.p(x + a, y + b, 3, 3, "#d8b060"); s.disc(x + 18, y + 18, 4, 4, "#e8dcc0"), s.disc(x + 18, y + 18, 2, 2, "#3a7a9a"), s.p(x + 13, y + 3, 9, 5, "#e84a4a"), s.p(x + 14, y + 5, 7, 1, "#ffffff"); };
const duffel: P = (s) => { const [x, y] = [160, 170]; s.veil(x - 22, y + 8, 46, 4, "#04060c", 0.5), sculpt(s, [{ x, y, rx: 22, ry: 10, d: 12, c: "#3c4654" }, { x: x - 17, y, rx: 5, ry: 9, z: 5, c: "#2c343e" }, { x: x + 17, y, rx: 5, ry: 9, z: 5, c: "#2c343e" }], { line: 0.45 }), s.p(x - 13, y - 5, 26, 1, "#c8ccd4"); for (let i = -12; i < 13; i += 2) s.dot(x + i, y - 5, "#7a828e"); s.sag(x - 10, y - 8, x + 10, y - 8, -7, "#6a7684"), s.sag(x - 10, y - 7, x + 10, y - 7, -7, "#4a5460"), s.p(x + 4, y, 8, 4, "#d8a030"), s.p(x - 9, y - 9, 3, 16, "#6a7684"), s.p(x + 14, y - 8, 9, 2, "#8a929e"), s.p(x + 22, y - 10, 2, 6, "#b8c0cc"); };
const news: P = (s) => { const [x, y] = [18, 140]; s.veil(x, y + 10, 34, 2, "#04060c", 0.4); for (let j = 0; j < 11; j += 1) s.p(x + j * 0.5, y + j, 30, 1, j === 0 ? "#f8f4e8" : "#dcd6c4"); s.p(x + 3, y + 2, 20, 2, "#26242e"); for (let j = 0; j < 3; j += 1) s.p(x + 4 + j, y + 5 + j * 2, 11, 1, "#8a8678"); s.p(x + 18, y + 5, 9, 5, "#6a7480"), s.p(x + 19, y + 7, 7, 2, "#a8b0b8"), s.p(x + 5, y + 10, 30, 1, "#a09a88"); };
const phoneShelf: P = (s) => { s.veil(64, 104, 30, 3, "#04060c", 0.4), s.wood(62, 100, 32, 4, "#8a5a38", { step: 4 }), s.p(62, 100, 32, 1, "#dca670"), s.line(66, 104, 66, 112, "#4a2e1c", 2), s.line(89, 104, 89, 112, "#4a2e1c", 2), s.box(70, 82, 12, 18, "#22222e", 0.4), s.g(71, 84, 10, 13, "#16243a", 160), s.p(68, 97, 16, 3, "#5a5868"), s.p(68, 97, 16, 1, "#a8a6b8"), s.sag(84, 98, 92, 112, 3, "#2a2a34"), s.cyl(86, 93, 5, 7, "#c85a4a"), s.p(86, 93, 5, 1, "#4a2a18"); };
const radio: P = (s) => { const [x, y] = [203, 70]; s.veil(x + 2, y + 13, 26, 2, "#04060c", 0.4), s.line(x + 24, y, x + 34, y - 14, "#c8ccd8"), s.box(x, y, 27, 14, "#8a3c30", 0.3), s.p(x + 2, y + 2, 11, 10, "#3a2420"); for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) s.dot(x + 3 + i * 2, y + 3 + j * 2, "#a87a5a"); s.g(x + 15, y + 3, 10, 4, "#ffd890", 220), s.g(x + 20, y + 3, 1, 4, "#e83a3a"), s.disc(x + 17, y + 10, 1, 1, "#e8d0a0"), s.disc(x + 23, y + 10, 1, 1, "#e8d0a0"), s.p(x, y - 1, 27, 1, "#d87a60"); };
const diary: P = (s) => { const [x, y] = [210, 103]; s.p(x, y, 20, 5, "#7a2c3c"), s.p(x, y, 20, 1, "#c8606c"), s.p(x + 1, y + 1, 18, 1, "#f0e8d0"), s.p(x + 1, y + 4, 19, 1, "#4a1824"), s.p(x + 13, y - 1, 2, 8, "#e8c060"), s.line(x + 3, y - 2, x + 15, y - 4, "#3a6ae8"), s.dot(x + 16, y - 4, "#f0f0f0"), s.cyl(x + 25, y - 4, 7, 9, "#e8e0d0"), s.p(x + 25, y - 4, 7, 1, "#5a3018"); };
/** Tu, di spalle, davanti allo schermo: si vedono i capelli, la felpa e la sedia. */
function me(s: Pix, v: HomeView, t: number) {
  const d = dressOf(null, 2000 + v.look * 7);
  const [x, y] = [244, 122];
  const q = (n: number) => Math.round(n * 2) / 2;
  const b = q(Math.sin(t / 1150) * 0.7);
  const a = Math.floor(t / 2600) % 4 !== 3 ? q(Math.sin(t / 95) * 0.9) : 0;
  const [h0, h1] = d.hair;
  const c = d.cloth[0];
  const nod = q(Math.sin(t / 3300) * 1.2);
  still(s, `io${a},${b},${nod}`, x - 28, y - 42, 58, 92, () => {
  sculpt(s, [
    { x: x - 14, y: y + 6 + a, rx: 5, ry: 12, a: 0.34, z: 2, c: tone(c, -0.08) }, { x: x + 15, y: y + 5 - a, rx: 5, ry: 12, a: -0.5, z: 2, c: tone(c, -0.02) },
    { x, y: y + 10 + b * 0.4, rx: 15, ry: 18, z: 4, c }, { x, y: y - 5 + b, rx: 15, ry: 7, z: 4, c },
    { x, y: y - 10 + b, rx: 5, ry: 6, z: 3, c: d.skin[1] },
  ], { line: 0.5 });
  // il cappuccio sulle spalle
  sculpt(s, [{ x, y: y - 6 + b, rx: 10, ry: 5, z: 9, c: tone(c, 0.08) }], { line: 0.4 });
  const long = /[mlwt]/.test(d.cut);
  const hair = (px: number, py: number): C => (Math.sin(px * 1.3 + py * 0.2) > 0.3 ? h0 : mix(h0, h1, 0.5));
  sculpt(s, [
    { x: x - 9 + nod, y: y - 19 + b, rx: 2.4, ry: 3.4, z: 2, c: d.skin[1] }, { x: x + 9 + nod, y: y - 19 + b, rx: 2.4, ry: 3.4, z: 2, c: d.skin[1] },
    { x: x + nod, y: y - 21 + b, rx: 9.6, ry: 11, z: 8, c: hair }, ...(long ? [{ x: x + nod * 0.7, y: y - 10 + b, rx: 9, ry: 11, z: 11, c: hair }] : []), ...(d.cut === "b" || d.cut === "u" ? [{ x: x + nod, y: y - 33 + b, rx: 5, ry: 4.4, z: 9, c: hair }] : []),
  ], { line: 0.5, fur: 0.05 });
  // la sedia: lo schienale davanti alla schiena
  s.p(x - 13, y + 17, 27, 3, "#2a2834"), s.p(x - 13, y + 17, 27, 1, "#6a6880"); for (let i = -12; i <= 12; i += 6) s.p(x + i, y + 20, 2, 11, "#2a2834"), s.p(x + i, y + 20, 1, 11, "#5a586e"); s.p(x - 13, y + 31, 27, 3, "#3a3848"), s.p(x - 1, y + 34, 3, 8, "#4a4858"), s.line(x - 12, y + 45, x, y + 41, "#2a2834", 2), s.line(x + 12, y + 45, x, y + 41, "#2a2834", 2), s.p(x - 14, y + 45, 4, 3, "#16141c"), s.p(x + 11, y + 45, 4, 3, "#16141c");
  });
}
/** La sedia vuota, quando dormi o sei via. */
const chair: P = (s) => { const [x, y] = [244, 122]; s.p(x - 13, y - 6, 27, 3, "#2a2834"), s.p(x - 13, y - 6, 27, 1, "#6a6880"); for (let i = -12; i <= 12; i += 6) s.p(x + i, y - 3, 2, 32, "#2a2834"), s.p(x + i, y - 3, 1, 32, "#5a586e"); s.p(x - 15, y + 26, 31, 4, "#3a3848"), s.p(x - 15, y + 26, 31, 1, "#6a6880"), s.p(x - 1, y + 30, 3, 12, "#4a4858"), s.line(x - 12, y + 45, x, y + 41, "#2a2834", 2), s.line(x + 12, y + 45, x, y + 41, "#2a2834", 2), s.p(x - 14, y + 45, 4, 3, "#16141c"), s.p(x + 11, y + 45, 4, 3, "#16141c"); };

const made = new Map<string, Pix>();
function build(v: HomeView): Pix {
  const s = new Pix(W, HOME_H);
  const sky = skyAt(v.hour, v.sky);
  const dark = v.asleep || v.away;
  const lamp = LUCE[v.use.luce ?? "nuda"] ?? LUCE.nuda!;
  const on = !dark && sky.night > 0.12;
  (MURI[v.use.muri ?? "crepe"] ?? MURI.crepe!)(s);
  // soffitto, cornice, zoccolo
  s.p(0, 0, W, 5, "#3a3634"), s.p(0, 5, W, 1, "#a89c8a"), s.p(0, 6, W, 1, "#6a6258"), s.veil(0, 7, W, 3, "#04060c", 0.3), s.p(0, F - 7, W, 7, "#5a4436"), s.p(0, F - 7, W, 1, "#a8886a"), s.p(0, F - 1, W, 1, "#241812");
  // un tubo che corre in alto, con le sue staffe
  s.tube(320, 9, 160, 4, "#8a7468"); for (const x of [330, 396, 462]) s.p(x, 8, 3, 6, "#4a4048");
  // il pavimento
  for (let y = F; y < HOME_H; y += 1) { const k = (y - F) / (HOME_H - F); for (let x = 0; x < W; x += 1) { const u = (x - 240) / (0.6 + k * 0.72); const b = Math.floor(u / 15 + 60); s.dot(x, y, Math.abs(u / 15 + 60 - b) < 0.055 ? "#3c281c" : tone("#80593c", (grain(b, Math.floor((y - F + b * 11) / 24), 4) - 0.5) * 0.26 + (grain(Math.floor(u), y >> 1, 5) - 0.5) * 0.09)); } }
  s.p(0, F, W, 1, "#1c110c");
  // il tappeto: a losanghe, consumato dove passano le ruote della sedia
  for (let j = 0; j < 36; j += 1) { const w = 168 + j * 1.6; const x = 280 - w / 2; for (let i = 0; i < w; i += 1) { const edge = i < 4 || i > w - 5 || j < 2 || j > 33; const m = Math.abs(((i + 400 - Math.floor(w / 2)) % 26) - 13) + Math.abs((j % 18) - 9) * 1.2; s.dot(x + i, 146 + j, edge ? "#d8b070" : m < 3 ? "#f0d898" : m < 6 ? "#b84a4c" : m < 8 ? "#d88a58" : smooth(i, j, 6, 4) > 0.62 ? "#345070" : "#2c4664"); } for (const q of [x - 2, x + w]) if (j % 2) s.p(q, 146 + j, 2, 1, "#e8d8b0"); }
  // la finestra: il panorama vero della città, con il monumento in mezzo
  const { x: wx, y: wy, w: ww, h: wh } = WIN;
  s.p(wx - 5, wy - 5, ww + 10, wh + 10, "#6a4a34"), s.p(wx - 5, wy - 5, ww + 10, 1, "#c89868"), s.p(wx - 5, wy - 5, 1, wh + 10, "#a87850"), s.p(wx - 1, wy - 1, ww + 2, wh + 2, "#241812");
  const o = outlook({ city: v.city, hour: v.hour, weather: v.sky, seed: v.day % 7 });
  s.self = 255; for (let j = 0; j < wh; j += 1) for (let i = 0; i < ww; i += 1) s.dot(wx + i, wy + j, o.px[(50 + j) * 480 + Math.max(0, Math.min(479, o.lx - ww / 2 + i))]!); s.self = 0;
  s.p(wx + ww / 2 - 1, wy, 3, wh, "#6a4a34"), s.p(wx + ww / 2 - 1, wy, 1, wh, "#b08058"), s.p(wx, wy + 20, ww, 2, "#6a4a34"), s.p(wx, wy + 20, ww, 1, "#b08058");
  s.p(wx - 9, wy + wh + 4, ww + 18, 4, "#8a6244"), s.p(wx - 9, wy + wh + 4, ww + 18, 1, "#dca878"), s.veil(wx - 6, wy + wh + 8, ww + 12, 2, "#04060c", 0.35);
  // le tende, raccolte ai lati
  for (const d of [-1, 1]) for (let i = 0; i < 15; i += 1) { const x = d < 0 ? wx - 8 + i : wx + ww + 7 - i; const h = 74 - (i > 9 ? (i - 9) * 5 : 0); s.p(x, wy - 6, 1, h, tone("#a8584c", Math.sin(i * 1.15) * 0.22)); }
  s.tube(wx - 14, wy - 9, ww + 28, 3, "#c8a050"), s.disc(wx - 15, wy - 8, 2, 2, "#e8c870"), s.disc(wx + ww + 15, wy - 8, 2, 2, "#e8c870");
  // il termosifone sotto il davanzale
  for (let i = 0; i < 9; i += 1) s.cyl(212 + i * 7, 90, 6, 18, "#b8b4ac"); s.p(210, 91, 66, 1, "#e8e4dc");
  door(s, v.look), cork(s, v.lit.includes("sughero")), phoneShelf(s), PARETE[v.use.parete ?? "chiodo"]?.(s), lamp.draw(s);
  (ANGOLO[v.use.angolo ?? "vuoto"] ?? ANGOLO.vuoto!)(s), bench(s), (LETTO[v.use.letto ?? "materasso"] ?? LETTO.materasso!).draw(s);
  radio(s), s.depth = 118, (TAVOLO[v.use.tavolo ?? "campeggio"] ?? TAVOLO.campeggio!)(s, !dark), diary(s), s.depth = 0;
  (SALOTTO[v.use.salotto ?? "scatole"] ?? SALOTTO.scatole!)(s);
  news(s), v.away || suitcase(s), duffel(s);
  if (dark) chair(s);
  // la luce: il giorno entra dalla finestra, la sera si accende la lampada
  const day = 1 - sky.night;
  const dim = dark && day < 0.4 ? 0.72 : 1;
  s.ambient(mix("#7c86c4", sky.light, day), (0.6 + day * 0.27) * dim, mix("#6a6ca4", mix(sky.light, "#e8d8c8", 0.5), day), (0.54 + day * 0.23) * dim);
  if (on) s.lamp(LX, LY + 6, 190, lamp.c, lamp.k, 0.95), s.lamp(LX, LY + 2, 44, lamp.c, 0.3);
  if (!dark) s.lamp(276, 92, 60, v.use.tavolo === "regia" ? "#a0a8ff" : "#8affc8", 0.5 * (0.45 + sky.night * 0.75), 0.9), s.lamp(350, 84, 58, "#ffdca0", 0.55 * (0.3 + sky.night), 0.9);
  // il riquadro di sole, o di luna, sul pavimento
  const sl = v.sky === "sereno" || v.sky === "afa" ? 1 : 0.35;
  for (let y = F; y < HOME_H; y += 1) { const k = (y - F) / (HOME_H - F); const x0 = 196 - k * 46; const x1 = 300 + k * 10; for (let x = Math.floor(x0); x < x1; x += 1) { const q = (x - x0) / (x1 - x0); if (Math.abs(q - 0.5) < 0.02 || Math.abs(k - 0.42) < 0.03) continue; const i = y * W + x; const f = sl * (day > 0.4 ? 0.36 * day : 0.13); const c = day > 0.4 ? sky.light : "#8aa0ff"; const n = Number.parseInt(String(typeof c === "string" ? c.slice(1) : c.toString(16)), 16); s.lr[i]! += ((n >> 16) / 255) * f, s.lg[i]! += (((n >> 8) & 255) / 255) * f, s.lb[i]! += ((n & 255) / 255) * f; } }
  s.lamp(252, 48, 130, sky.light, day * 0.36, 0.8);
  if (v.use.parete === "insegna") s.lamp(349, 40, 66, "#ff7ab8", 0.5 * (0.35 + sky.night));
  if (v.use.angolo === "lava") s.lamp(464, 90, 44, "#c070ff", 0.6 * (0.3 + sky.night));
  if (v.use.angolo === "acquario") s.lamp(460, 90, 48, "#70d8ff", 0.6 * (0.3 + sky.night));
  if (v.use.angolo === "bibite") s.lamp(456, 82, 52, "#fff0d0", 0.6 * (0.3 + sky.night));
  if (v.use.salotto === "cabinato") s.lamp(420, 94, 54, "#ffd070", 0.5 * (0.3 + sky.night));
  if (v.use.letto === "capsula") s.lamp(144, 98, 50, "#90e0ff", 0.4 * (0.3 + sky.night));
  s.drop(244, 168, 26, 6, 0.6), s.shade(0, 0, 10, HOME_H, 0.8), s.shade(470, 0, 10, HOME_H, 0.8);
  s.develop(7);
  return s;
}
/** Chi dorme: la testa sul cuscino e la coperta che respira. */
function sleeper(s: Pix, v: HomeView, t: number) {
  const y = (LETTO[v.use.letto ?? "materasso"] ?? LETTO.materasso!).y - 3;
  const d = dressOf(null, 2000 + v.look * 7);
  const b = Math.round(Math.sin(t / 1500) * 3) * 0.3;
  const c = v.use.letto === "ottone" ? "#426498" : v.use.letto === "singolo" ? "#b45a50" : v.use.letto === "capsula" ? "#64549a" : "#607090";
  still(s, `sonno${b}`, 100, y - 14, 92, 32, () => sculpt(s, [{ x: 117, y: y - 2, rx: 9, ry: 7.4, z: 3, c: (px, py) => (Math.sin(px + py * 0.4) > 0.3 ? d.hair[0] : mix(d.hair[0], d.hair[1], 0.5)) }, { x: 142, y: y + 3 - b, rx: 18, ry: 8 + b, z: 5, c }, { x: 168, y: y + 5 - b * 0.4, rx: 19, ry: 6, z: 4, c }], { line: 0.42 }));
  const [zx, zy] = [126, y - 14];
  for (let i = 0; i < 3; i += 1) { const k = (t / 3600 + i / 3) % 1; if (k < 0.9) s.self = 255, s.art(zx + k * 20 + Math.sin(k * 6) * 2, zy - k * 26, i % 2 ? ["aaa", "..a", ".a.", "aaa"] : ["aaaa", "..a.", ".a..", "aaaa"], { a: mix("#c8d8ff", "#5a6aa0", k) }), s.self = 0; }
}
export function drawHome(g: G, v: HomeView, t: number, over: SpotId | null = null) {
  const key = JSON.stringify([v.city, Math.floor(v.hour * 3), v.sky, v.use, v.look % 4, v.asleep, v.away, v.lit.includes("sughero"), v.day]);
  let s = made.get(key);
  if (!s) { if (made.size > 3) made.clear(); made.set(key, (s = build({ ...v, hour: Math.floor(v.hour * 3) / 3 }))); }
  s.begin();
  const { x: wx, y: wy, w: ww, h: wh } = WIN;
  const pane = (x: number, y: number) => Math.abs(x - wx - ww / 2) > 2 && (y < wy + 20 || y > wy + 22) && !(x > 202 && x < 238 && y > 56);
  if (/pioggia|temporale/.test(v.sky)) {
    for (let i = 0; i < 60; i += 1) { const [x, y] = [wx + grain(i, 21) * ww, wy + ((grain(i, 22) * 90 + t / 6) % wh)]; if (pane(x, y)) s.beam(x, y, "#a8c0f0", 0.45), s.beam(x, y + 1, "#a8c0f0", 0.3); }
    // le gocce che scendono sul vetro
    for (let i = 0; i < 14; i += 1) { const x = wx + 2 + grain(i, 41) * (ww - 4); const y = wy + ((t / (60 + i * 14) + i * 31) % wh); if (pane(x, y)) s.beam(x, y, "#e8f0ff", 0.7), s.beam(x, y - 1, "#a8c0f0", 0.35), s.beam(x, y - 2, "#a8c0f0", 0.2); }
    if (v.sky === "temporale" && t % 9700 < 130) for (let y = wy; y < wy + wh; y += 1) for (let x = wx; x < wx + ww; x += 1) if (pane(x, y)) s.beam(x, y, "#d8e0ff", 0.55);
  }
  if (v.sky === "neve") for (let i = 0; i < 44; i += 1) { const [x, y] = [wx + ((grain(i, 21) * ww + Math.sin(t / 700 + i) * 4 + ww) % ww), wy + ((grain(i, 22) * 90 + t / 40) % wh)]; if (pane(x, y)) s.g(x, y, 1, 1, "#ffffff"); }
  if (v.asleep && !v.away) sleeper(s, v, t);
  if (!v.asleep && !v.away) {
    // il cursore che lampeggia
    if (Math.floor(t / 520) % 2) s.g(v.use.tavolo === "campeggio" ? 268 : 270, v.use.tavolo === "regia" ? 96 : 98, 3, 1, "#e8fff0");
    me(s, v, t);
  }
  COMPAGNIA[v.use.compagnia ?? "nessuno"]?.(s, t);
  if (v.use.angolo === "lava") for (let i = 0; i < 5; i += 1) { const z = (Math.sin(t / 1900 + i * 1.5) + 1) / 2; s.self = 255, s.disc(464 + Math.sin(t / 1500 + i * 2) * 1.6, 103 - z * 22, 1 + (i % 3), 1 + (i % 2), i % 2 ? "#ff8ad0" : "#ffb8e4"), s.self = 0; }
  if (v.use.angolo === "acquario") for (let i = 0; i < 3; i += 1) { const a = t / (1500 + i * 500) + i * 2; const [x, y] = [460 + Math.cos(a) * 12, 90 + i * 4 + Math.sin(a * 2.1) * 2]; const d = Math.sin(a) < 0 ? 1 : -1; s.self = 255, s.p(x - 2, y - 1, 5, 3, ["#ff8a3a", "#ffd23d", "#f05a9a"][i]!), s.p(x - d * 4, y - 1, 2, 3, ["#e06a20", "#e0a820", "#c83a78"][i]!), s.dot(x + d * 2, y - 1, "#101018"), s.self = 0; }
  if (v.use.salotto === "cabinato") { const x = 412 + ((t / 90) % 16); s.g(x, 103 - ((t / 40) % 10), 1, 2, "#ffffff"), Math.floor(t / 600) % 2 && s.g(412, 108, 16, 1, "#ffd23d"); }
  if (v.use.compagnia === "canarino" && Math.floor(t / 4200) % 3 === 0) for (let i = 0; i < 2; i += 1) { const k = ((t / 1600 + i / 2) % 1); s.self = 255, s.art(326 + k * 12, 20 - k * 8, ["aa", "a.", "a."], { a: "#ffe890" }), s.self = 0; }
  // il fumo della tazza, il pulviscolo nella luce
  for (let i = 0; i < 3; i += 1) { const z = (t / 2300 + i / 3) % 1; if (!v.asleep && !v.away) s.fogDisc(239 + Math.sin(z * 7 + i) * 2, 97 - z * 14, 1 + z * 2.2, "#e8e8f4", 0.32 * (1 - z)); }
  for (let i = 0; i < 20; i += 1) { const [x, y] = [180 + grain(i, 31) * 120 + Math.sin(t / 2100 + i) * 7, 84 + ((grain(i, 32) * 80 + t / 300) % 84)]; if (Math.sin(t / 800 + i * 1.7) > 0.3) s.beam(x, y, "#ffe8b8", 0.22); }
  // quello che ti aspetta si fa notare
  const beat = (Math.sin(t / 420) + 1) / 2;
  const lit = new Set(v.lit);
  if (lit.has("telefono")) { const q = t % 2600 < 700 ? (Math.floor(t / 45) % 2 ? 1 : -1) : 0; s.g(71 + q, 84, 10, 13, "#1c4a78"), s.g(72 + q, 86, 8, 4, "#e8f4ff"), s.g(73 + q, 87, 5, 1, "#3a6a9a"), s.g(72 + q, 92, 6, 2, "#4affa0"), s.g(79 + q, 85, 2, 2, "#ff4a5a"); for (let i = 0; i < 240; i += 1) { const a = i / 38; const r = 6 + (i % 14); s.beam(76 + Math.cos(a) * r, 90 + Math.sin(a) * r, "#5ab8ff", 0.09 * (0.4 + beat)); } }
  if (lit.has("radio")) { const k = (t / 1500) % 1; s.self = 255; for (let i = 0; i < 3; i += 1) { const r = 4 + ((k * 12 + i * 5) % 15); for (let a = -0.9; a < 0.9; a += 0.09) s.dot(237 + Math.cos(a - 0.5) * r, 56 + Math.sin(a - 0.5) * r, mix("#ffe89a", "#7a5a3a", r / 19)); } s.self = 0; }
  if (lit.has("terminale")) s.g(262, 82 + (v.use.tavolo === "campeggio" ? 11 : 0), 5, 4, Math.floor(t / 500) % 2 ? "#ffd23d" : "#7a5a10"), s.g(264, 83 + (v.use.tavolo === "campeggio" ? 11 : 0), 1, 2, "#1a1218");
  if (lit.has("porta") && t % 3400 < 900) { const q = Math.floor(t / 150) % 2; s.self = 255; for (const [a, b, c, d] of [[56, 62, 61, 58], [57, 68, 63, 68], [56, 74, 61, 78]] as const) s.line(a + q, b, c + q, d, "#ffd23d"); s.self = 0; }
  if (lit.has("banco")) for (let i = 0; i < 6; i += 1) { const k = (t / 700 + i / 6) % 1; if (t % 2300 < 1100) s.beam(376 + (grain(i, 7) - 0.5) * 24 * k, 97 - k * 9 + k * k * 20, "#ffd890", 1 - k); }
  // una spilla luminosa sopra ogni cosa che chiama
  s.self = 255;
  for (const id of lit) { const b = HOME_SPOTS[id]; const [x, y] = [b.x + b.w / 2, b.y - 7 - Math.round(beat * 2)]; s.art(x - 4, Math.max(1, y - 3), ["..kkkkk..", ".kaaaaak.", "kaaabaaak", "kaaabaaak", "kaaaaaaak", "kaaabaaak", ".kaaaaak.", "..kaaak..", "...kak...", "....k...."], { a: "#ffd23d", b: "#5a3808", k: "#1c1408" }); }
  if (over) { const b = HOME_SPOTS[over]; for (const [a, q, dx, dy] of [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]] as const) for (let i = 0; i < 7; i += 1) s.dot(a + i * dx, q, "#ffd23d"), s.dot(a, q + i * dy, "#ffd23d"); }
  s.self = 0;
  s.flush(g);
}
