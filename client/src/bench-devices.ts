// Gli apparecchi visti da fuori, come stanno su una mensola: ventiquattro, ognuno con la sua forma, il suo colore di fabbrica e
// quello che fa quando è acceso. Ridipinti, con un'altra spia, un adesivo, una modifica, o in edizione dorata.
import { grain, Pix, rnd, tone, type C } from "./pix.ts";
import { HUE } from "./bench-board.ts";
import { write, wordW } from "./towns-art.ts";
import { LEDS, SHELLS, modelById, type Family, type Gem, type ModelId } from "../../shared/bench.ts";

export const DW = 96;
export const DH = 72;
export type Look = { on?: boolean; shell?: string; led?: string; sticker?: string; gem?: Gem | null; mods?: string[]; t?: number };
type O = { c: C; led: C; on: boolean; t: number; mods: number };
type Draw = (s: Pix, x: number, y: number, o: O) => void;
const DARK = "#1c1e24";
const STEEL = "#b4bcc4";

/** Un corpo di plastica o di latta con gli spigoli tondi: luce in alto a sinistra, ombra in basso a destra. */
function body(s: Pix, x: number, y: number, w: number, h: number, c: C, r = 3, k = 0.3) {
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    const cx = i < r ? r - i - 0.5 : i >= w - r ? i - (w - r) + 0.5 : 0;
    const cy = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
    const q = Math.hypot(cx, cy);
    if (cx && cy && q > r) continue;
    const edge = i === 0 || j === 0 || i === w - 1 || j === h - 1 || (cx > 0 && cy > 0 && q > r - 1);
    const up = j < h / 2 && (j < 2 || (cy > 0 && q > r - 1.6 && cx < r));
    s.dot(x + i, y + j, edge ? tone(c, j < h * 0.4 && i < w * 0.8 ? 0.05 : -0.55) : up ? tone(c, k * 1.2) : j > h - 3 ? tone(c, -k * 1.1) : i > w - 3 ? tone(c, -k * 0.8) : tone(c, k * 0.4 - (j / h) * k * 0.7 - (i / w) * k * 0.3));
  }
}
const dots = (s: Pix, x: number, y: number, w: number, h: number, c: C, step = 3) => { for (let j = 0; j < h; j += step) for (let i = (j / step) % 2 ? 1 : 0; i < w; i += step) s.dot(x + i, y + j, c), s.dot(x + i, y + j + 1, tone(c, 0.35)); };
const slots = (s: Pix, x: number, y: number, w: number, n: number, c: C, step = 3) => { for (let i = 0; i < n; i += 1) s.p(x, y + i * step, w, 1, tone(c, -0.6)), s.p(x, y + i * step + 1, w, 1, tone(c, 0.18)); };
const knob = (s: Pix, x: number, y: number, r: number, c: C, a = -1) => { s.disc(x + 1, y + 1, r, r, "#0a0b10"); for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (Math.hypot(i, j) <= r + 0.3) s.dot(x + i, y + j, tone(c, 0.12 - ((i + j) / r) * 0.24)); s.line(x, y, x + Math.cos(a) * (r - 0.5), y + Math.sin(a) * (r - 0.5), tone(c, 0.7)); };
const led = (s: Pix, x: number, y: number, o: O, r = 1) => { if (o.on) s.g(x, y, r + 1, r + 1, o.led), s.g(x, y, 1, 1, "#ffffff"); else s.p(x, y, r + 1, r + 1, tone(o.led, -0.7)); };
const S7 = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
const digit = (s: Pix, x: number, y: number, n: number, c: C, on: boolean, w = 5, h = 9) => { const g = S7[n]!, k = (h - 1) / 2; const q = (a: number, b: number, d: number, e: number) => (on ? s.g(x + a, y + b, d, e, c) : s.p(x + a, y + b, d, e, tone(c, -0.86))); if (g[0] === "1") q(1, 0, w - 2, 1); if (g[1] === "1") q(0, 1, 1, k - 1); if (g[2] === "1") q(w - 1, 1, 1, k - 1); if (g[3] === "1") q(1, k, w - 2, 1); if (g[4] === "1") q(0, k + 1, 1, k - 1); if (g[5] === "1") q(w - 1, k + 1, 1, k - 1); if (g[6] === "1") q(1, h - 1, w - 2, 1); };
/** Uno schermo di vetro bombato; acceso mostra f. */
const glass = (s: Pix, x: number, y: number, w: number, h: number, on: boolean, f: (i: number, j: number) => C, off: C = "#2a3436") => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const u = (i - w / 2 + 0.5) / (w / 2), v = (j - h / 2 + 0.5) / (h / 2); if (Math.pow(Math.abs(u), 6) + Math.pow(Math.abs(v), 6) > 1) continue; const shine = u < -0.1 && v < -0.2 && u + v > -1.2 && u - v > -0.4 && u - v < 0; if (on) s.g(x + i, y + j, 1, 1, tone(f(i, j), shine ? 0.18 : -Math.hypot(u, v) * 0.18)); else s.dot(x + i, y + j, tone(off, shine ? 0.35 : 0.08 - v * 0.12)); } };
const wood = (s: Pix, x: number, y: number, w: number, h: number, c: C) => s.wood(x, y, w, h, c, { step: 5, vert: false, seed: 3 });
const lcd = "#8a9a5a";

const DRAW: Record<ModelId, Draw> = {
  rondine: (s, x, y, o) => {
    s.line(x + 14, y + 22, x + 20, y + 11, "#5a3418", 3), s.p(x + 20, y + 9, 56, 4, "#8a5228"), s.p(x + 20, y + 9, 56, 1, "#c88a54"), s.line(x + 76, y + 11, x + 82, y + 22, "#5a3418", 3);
    body(s, x + 9, y + 20, 78, 50, o.c, 5);
    for (let i = 0; i < 24; i += 1) s.p(x + 13 + i * 3, y + 23, 2, 1, "#f0d8a8"), s.p(x + 13 + i * 3, y + 66, 2, 1, "#e0c890");
    for (let i = 0; i < 13; i += 1) s.p(x + 11, y + 26 + i * 3, 1, 2, "#f0d8a8"), s.p(x + 84, y + 26 + i * 3, 1, 2, "#c8a878");
    for (let j = -14; j <= 14; j += 1) for (let i = -14; i <= 14; i += 1) { const q = Math.hypot(i, j); if (q <= 14 && i % 3 === 0 && j % 3 === 0) s.p(x + 31 + i, y + 45 + j, 2, 2, "#1c100a"); }
    s.ring(x + 31, y + 45, 17, 17, "#d8b050"), s.ring(x + 31, y + 45, 16, 16, "#8a6420");
    s.p(x + 52, y + 28, 29, 17, "#5a4418");
    for (let j = 0; j < 15; j += 1) for (let i = 0; i < 27; i += 1) (o.on && o.mods ? s.g : s.p)(x + 53 + i, y + 29 + j, 1, 1, tone("#f0e4c0", -j * 0.012));
    for (let i = 0; i < 9; i += 1) s.p(x + 55 + i * 3, y + 31, 1, i % 2 ? 3 : 5, "#5a3a20"); write(s, x + 55, y + 37, "6 8 12", "#8a3a24"); s.p(x + 66, y + 30, 1, 13, "#d8301a");
    knob(s, x + 60, y + 55, 7, "#d8b050", -0.6), knob(s, x + 76, y + 55, 4, "#d8b050", 0.4), led(s, x + 82, y + 47, o);
    write(s, x + 25, y + 62, "MERLA", "#f0d8a8");
  },
  passeggio: (s, x, y, o) => {
    // le cuffie, appoggiate dietro
    for (let i = 0; i <= 60; i += 1) { const a = Math.PI + (i / 60) * Math.PI; s.p(x + 66 + Math.cos(a) * 20, y + 34 + Math.sin(a) * 24, 2, 2, i % 9 < 2 ? "#ffffff" : "#8a929a"); }
    for (const q of [47, 85]) s.disc(x + q, y + 40, 8, 9, "#e8752a"), s.disc(x + q - 1, y + 38, 5, 6, "#ff9a58"), s.p(x + q - 2, y + 32, 4, 9, DARK);
    s.line(x + 50, y + 50, x + 54, y + 66, DARK, 1), s.line(x + 84, y + 50, x + 74, y + 68, DARK, 1);
    body(s, x + 10, y + 10, 42, 60, o.c, 4);
    s.p(x + 13, y + 7, 7, 4, STEEL), s.p(x + 22, y + 7, 7, 4, STEEL), s.p(x + 31, y + 7, 7, 4, "#e8752a"), s.p(x + 40, y + 8, 7, 3, "#5a6068");
    body(s, x + 15, y + 17, 32, 36, tone(o.c, -0.25), 2), s.p(x + 18, y + 24, 26, 18, "#14161c");
    s.p(x + 19, y + 25, 24, 16, "#d8d4c4"), s.p(x + 19, y + 25, 24, 4, "#3a6ab0"), s.p(x + 24, y + 31, 14, 7, DARK);
    const a = o.on ? o.t / 200 : 0.4;
    for (const q of [27, 35]) { s.disc(x + q, y + 34, 2, 2, "#f0ead8"); s.dot(x + q + Math.cos(a) * 2, y + 34 + Math.sin(a) * 2, "#14161c"); }
    for (let i = 0; i < 16; i += 1) s.veil(x + 20 + i, y + 25 + i, 4, 1, "#ffffff", 0.2);
    write(s, x + 15, y + 56, "WP-2", "#f4f6f8"), led(s, x + 45, y + 57, o), s.p(x + 15, y + 63, 32, 1, tone(o.c, 0.4));
  },
  girasole: (s, x, y, o) => {
    body(s, x + 6, y + 4, 84, 34, tone(o.c, -0.12), 4);
    for (let i = 0; i < 74; i += 1) for (let j = 0; j < 24; j += 1) s.dot(x + 11 + i, y + 9 + j, (i + j) % 3 === 0 ? "#6a5030" : (i - j + 90) % 3 === 0 ? "#c8a868" : "#a88848");
    s.p(x + 38, y + 1, 20, 4, "#8a5a24"), s.p(x + 38, y + 1, 20, 1, "#d8a050"), s.p(x + 39, y + 30, 18, 6, DARK), write(s, x + 41, y + 31, "V 33", "#f0d890");
    body(s, x + 3, y + 40, 90, 30, o.c, 4);
    s.p(x + 7, y + 43, 82, 4, tone(o.c, -0.35));
    // il piatto in prospettiva, con il disco
    s.disc(x + 38, y + 49, 32, 10, "#0a0b10"), s.disc(x + 38, y + 47, 31, 10, o.mods ? "#7a1a2a" : "#3a3e48"), s.disc(x + 38, y + 46, 29, 9, "#15171d");
    for (const q of [25, 21, 17, 13]) s.ring(x + 38, y + 46, q, q * 0.31, "#2c3038");
    const a = o.on ? o.t / 260 : 0.7;
    for (let q = 10; q < 28; q += 1) s.dot(x + 38 + Math.cos(a) * q, y + 46 + Math.sin(a) * q * 0.31, "#8a92a0"), s.dot(x + 38 - Math.cos(a) * q, y + 46 - Math.sin(a) * q * 0.31, "#8a92a0");
    s.disc(x + 38, y + 46, 8, 3, "#e8752a"), s.p(x + 38, y + 44, 1, 2, "#ffffff");
    s.disc(x + 80, y + 46, 5, 3, STEEL), s.line(x + 80, y + 44, x + 73, y + 52, "#e8edf2", 2), s.line(x + 73, y + 52, x + 60, y + 50, "#e8edf2", 2), s.p(x + 56, y + 49, 6, 4, DARK);
    knob(s, x + 78, y + 62, 4, "#f0e8d0", 0.4), knob(s, x + 66, y + 62, 4, "#f0e8d0", 1.9), led(s, x + 86, y + 61, o), s.p(x + 10, y + 59, 20, 7, "#f0e4c0"), write(s, x + 12, y + 60, "GIRI", "#7a3a1a");
  },
  polimonda: (s, x, y, o) => {
    s.p(x + 2, y + 24, 5, 46, "#7a4a24"), s.p(x + 89, y + 24, 5, 46, "#5a3418"), wood(s, x + 2, y + 24, 5, 46, "#8a5228"), wood(s, x + 89, y + 24, 5, 46, "#7a4622");
    body(s, x + 7, y + 22, 82, 30, o.c, 1);
    s.p(x + 7, y + 50, 82, 19, "#14161c");
    for (let i = 0; i < 14; i += 1) { const kx = x + 9 + i * 5.6; const dn = o.on && Math.floor(o.t / 300) % 14 === (i * 5) % 14; s.p(kx, y + 51, 5, dn ? 17 : 16, dn ? "#d8d0bc" : "#f4f0e4"), s.p(kx + 4, y + 51, 1, 16, "#a8a08c"), s.p(kx, y + 66, 5, 2, "#c8c0ac"); }
    for (let i = 0; i < 13; i += 1) if (![2, 6, 9, 13].includes(i % 14) && i % 7 !== 2 && i % 7 !== 6) s.p(x + 12.6 + i * 5.6, y + 51, 3, 10, "#15171d"), s.p(x + 12.6 + i * 5.6, y + 51, 1, 9, "#4a505c");
    for (let r = 0; r < 2; r += 1) for (let i = 0; i < 8; i += 1) knob(s, x + 14 + i * 8, y + 29 + r * 11, 3, ["#e8e2d0", "#e8752a", "#e8e2d0", "#3ab8a0"][(i + r) % 4]!, i * 0.8 + r);
    for (let i = 0; i < 8; i += 1) s.p(x + 13 + i * 8, y + 34, 3, 1, tone(o.c, 0.5));
    s.p(x + 76, y + 26, 10, 7, "#0a0b10"), led(s, x + 78, y + 28, o), led(s, x + 82, y + 28, { ...o, on: o.on && Math.floor(o.t / 260) % 2 === 0 }), write(s, x + 76, y + 40, "PM2", "#f0e4c0");
  },
  tamburo: (s, x, y, o) => {
    body(s, x + 3, y + 26, 90, 44, o.c, 3);
    s.p(x + 7, y + 30, 34, 13, "#14060a"); digit(s, x + 11, y + 32, 1, "#ff4a3a", o.on), digit(s, x + 18, y + 32, 2, "#ff4a3a", o.on), digit(s, x + 25, y + 32, 0, "#ff4a3a", o.on), s.p(x + 33, y + 38, 4, 2, "#5a1a1a");
    for (let i = 0; i < 6; i += 1) knob(s, x + 48 + i * 8, y + 34, 3, i === 5 ? "#e8752a" : "#d8dce0", i * 0.7);
    for (let i = 0; i < 6; i += 1) s.p(x + 46 + i * 8, y + 40, 4, 1, tone(o.c, 0.45));
    const st = Math.floor(o.t / 130) % 16;
    for (let i = 0; i < 16; i += 1) { const c = ["#d83a3a", "#e8752a", "#e8c838", "#e8e2d0"][i >> 2]!; const [px, py] = [x + 7 + i * 5.2, y + 50]; const lit = o.on && i === st; s.p(px, py, 4, 11, "#0a0b10"); (lit ? s.g : s.p)(px, py, 4, 9, lit ? tone(c, 0.45) : c); s.p(px, py, 4, 1, tone(c, 0.5)); if (o.on && [0, 4, 7, 10, 12].includes(i)) s.g(px + 1, py - 3, 2, 1, "#ff5a4a"); else s.p(px + 1, py - 3, 2, 1, "#4a1a1a"); }
    write(s, x + 8, y + 63, "TR-5", "#f4f6f8"), write(s, x + 28, y + 63, "RITMO", tone(o.c, 0.5)), led(s, x + 86, y + 64, o);
  },
  cubo: (s, x, y, o) => {
    s.line(x + 60, y + 14, x + 82, y + 1, "#dfe5ea"), s.line(x + 60, y + 14, x + 40, y, "#dfe5ea"), s.disc(x + 82, y + 1, 1, 1, "#ffffff"), s.disc(x + 40, y, 1, 1, "#ffffff");
    s.p(x + 30, y + 10, 34, 4, tone(o.c, -0.3)), s.p(x + 30, y + 10, 34, 1, tone(o.c, 0.3));
    body(s, x + 14, y + 13, 68, 55, o.c, 9, 0.36);
    s.p(x + 24, y + 67, 8, 3, DARK), s.p(x + 64, y + 67, 8, 3, DARK);
    body(s, x + 19, y + 18, 46, 40, "#1a1c22", 7, 0.3);
    const bars = ["#e8e8e0", "#e8d83a", "#3ad8d8", "#3ac83a", "#d83ad8", "#d83a3a", "#3a4ad8"];
    glass(s, x + 22, y + 21, 40, 34, o.on, (i, j) => (o.mods ? tone("#ffb030", -0.3 - (j % 2) * 0.2 + (j > 24 ? 0.2 : 0)) : j > 26 ? tone("#2a2c33", grain(i, j, Math.floor(o.t / 80)) * 0.4) : tone(bars[Math.floor(i / 5.8)]!, j % 2 ? -0.18 : 0)));
    knob(s, x + 73, y + 26, 5, "#e8e2d0", -0.8), knob(s, x + 73, y + 39, 5, "#e8e2d0", 0.6), slots(s, x + 68, y + 48, 11, 4, o.c);
    write(s, x + 24, y + 60, "TELLURIA", tone(o.c, 0.65)), led(s, x + 60, y + 61, o);
  },
  occhio: (s, x, y, o) => {
    s.p(x + 34, y + 8, 40, 5, DARK), s.p(x + 34, y + 8, 40, 1, "#5a606c"), s.p(x + 34, y + 8, 5, 14, DARK), s.p(x + 69, y + 8, 5, 14, DARK);
    body(s, x + 24, y + 20, 66, 34, o.c, 3);
    s.p(x + 50, y + 25, 34, 20, tone(o.c, -0.4)), s.p(x + 52, y + 27, 30, 16, tone(o.c, 0.08)), s.p(x + 55, y + 30, 24, 8, "#14161c"), s.disc(x + 61, y + 34, 2, 2, "#d8d4c4"), s.disc(x + 73, y + 34, 2, 2, "#d8d4c4");
    // l'obiettivo, di tre quarti
    s.p(x + 4, y + 24, 22, 24, "#15171d"), s.p(x + 4, y + 24, 22, 2, "#4a505c"), s.p(x + 14, y + 24, 2, 24, "#3a3e48"), s.p(x + 20, y + 24, 1, 24, "#c8d0d6");
    s.disc(x + 6, y + 36, 6, 12, "#0a0b10"), s.disc(x + 6, y + 36, 5, 10, "#23262e"), s.disc(x + 6, y + 36, 4, 8, "#2a3a8a"), s.disc(x + 5, y + 32, 1, 2, "#dfe8ff"), s.dot(x + 8, y + 41, "#b06ad8");
    s.p(x + 66, y + 14, 24, 9, "#15171d"), s.p(x + 66, y + 14, 24, 1, "#5a606c"), s.disc(x + 89, y + 18, 3, 4, "#2a2c33");
    body(s, x + 36, y + 54, 26, 16, "#23262e", 3), s.p(x + 70, y + 54, 16, 6, "#15171d"), s.p(x + 20, y + 14, 12, 5, "#3a3e48"), dots(s, x + 21, y + 15, 10, 4, "#0a0b10", 2);
    write(s, x + 28, y + 25, "V8", "#f4f6f8"), write(s, x + 28, y + 46, "LUMEN", tone(o.c, 0.55));
    if (o.on && Math.floor(o.t / 500) % 2 === 0) s.g(x + 27, y + 34, 3, 3, "#ff3a2a"); else s.p(x + 27, y + 34, 3, 3, "#5a1a1a"); led(s, x + 45, y + 27, o);
  },
  lampo: (s, x, y, o) => {
    if (o.on) { s.p(x + 24, y + 60, 48, 11, "#f4f0e4"), s.p(x + 28, y + 60, 40, 7, "#5a7a8a"), s.p(x + 28, y + 64, 40, 3, "#7a9a6a"); }
    for (let j = 0; j < 22; j += 1) s.p(x + 24 - j * 0.3, y + 6 + j, 48 + j * 0.6, 1, tone(o.c, 0.1 - j * 0.01));
    s.p(x + 24, y + 6, 48, 1, tone(o.c, 0.5));
    body(s, x + 12, y + 26, 72, 38, o.c, 5);
    s.p(x + 16, y + 56, 64, 3, DARK);
    ["#d83a3a", "#e8752a", "#e8c838", "#3ab870", "#3a7ad0"].forEach((c, i) => s.p(x + 44 + i * 2, y + 27, 2, 28, c));
    s.disc(x + 49, y + 40, 15, 15, "#0a0b10"), s.ring(x + 49, y + 40, 14, 14, "#8a929a"), s.disc(x + 49, y + 40, 10, 10, "#23262e"), s.disc(x + 49, y + 40, 6, 6, "#2a2a5a"), s.disc(x + 46, y + 36, 2, 2, "#e8f0ff"), s.dot(x + 53, y + 44, "#8a6ab8");
    body(s, x + 28, y + 9, 26, 14, "#dfe5ea", 2); for (let i = 0; i < 11; i += 1) s.p(x + 30 + i * 2, y + 11, 1, 10, "#a8b4c0");
    if (o.on && o.t % 3000 < 160) s.g(x + 28, y + 9, 26, 14, "#ffffff");
    s.p(x + 60, y + 10, 9, 8, DARK), s.p(x + 62, y + 12, 5, 4, "#6a8ab0"), s.disc(x + 22, y + 40, 4, 4, "#d83a3a"), s.disc(x + 21, y + 39, 2, 2, "#ff8a7a"), led(s, x + 76, y + 33, o), write(s, x + 67, y + 48, "IST", "#5a5648");
  },
  nastroteca: (s, x, y, o) => {
    body(s, x + 16, y + 26, 34, 14, tone(o.c, -0.2), 2), s.p(x + 20, y + 28, 26, 9, "#14161c"), s.p(x + 21, y + 29, 24, 3, "#e8e2d0"), write(s, x + 23, y + 33, "FILM", "#8a929a");
    body(s, x + 2, y + 38, 92, 32, o.c, 2);
    s.p(x + 5, y + 50, 86, 16, DARK), s.p(x + 5, y + 50, 86, 1, "#0a0b10");
    s.p(x + 8, y + 53, 36, 11, "#061416");
    const on2 = o.on && Math.floor(o.t / 600) % 2 === 0;
    [1, 2, 0, 0].forEach((n, i) => digit(s, x + 11 + i * 7 + (i > 1 ? 3 : 0), y + 54, n, "#4af0e0", o.on && (o.mods > 0 || on2 || true)));
    if (on2) s.g(x + 25, y + 56, 1, 1, "#4af0e0"), s.g(x + 25, y + 60, 1, 1, "#4af0e0");
    for (let i = 0; i < 6; i += 1) s.p(x + 50 + i * 7, y + 54, 5, 8, i === 4 ? "#c8303a" : STEEL), s.p(x + 50 + i * 7, y + 54, 5, 1, "#ffffff");
    slots(s, x + 58, y + 42, 30, 2, o.c), write(s, x + 7, y + 42, "TELLURIA VR", tone(o.c, 0.6)), led(s, x + 46, y + 57, o);
  },
  astro: (s, x, y, o) => {
    for (const [q, d] of [[6, 1], [78, -1]] as const) { body(s, x + q - 2, y + 10, 15, 26, DARK, 3), s.p(x + q + 3, y + 1, 4, 12, "#2a2e36"), s.p(x + q + 3, y + 1, 1, 12, "#6a707c"), s.disc(x + q + 5, y + 2, 3, 3, "#3a3e48"), s.disc(x + q + 1, y + 14, 2, 2, "#d83a3a"); for (let i = 0; i < 24; i += 1) s.dot(x + q + 5 + Math.sin(i / 4) * 3 * d, y + 36 + i * 0.6, DARK); }
    s.p(x + 34, y + 20, 28, 16, "#23262e"), s.p(x + 36, y + 14, 24, 14, "#1a1c22"), s.p(x + 38, y + 16, 20, 9, "#e8752a"), write(s, x + 40, y + 18, "NAVE", "#ffffff");
    body(s, x + 4, y + 34, 88, 36, "#2a2c33", 3);
    for (let i = 0; i < 8; i += 1) s.p(x + 8, y + 37 + i * 2, 80, 1, i % 2 ? "#1a1c22" : "#3e424c");
    wood(s, x + 5, y + 55, 86, 13, o.c), s.p(x + 5, y + 55, 86, 1, "#d8b050"), s.p(x + 5, y + 67, 86, 1, "#14100c");
    for (let i = 0; i < 6; i += 1) s.p(x + 12 + i * 5 + (i > 2 ? 43 : 0), y + 41, 3, 9, "#0a0b10"), s.p(x + 12 + i * 5 + (i > 2 ? 43 : 0), y + 41 + (i % 2) * 4, 3, 5, "#dfe5ea");
    write(s, x + 36, y + 59, "ASTRO", "#ffe0a0"), led(s, x + 84, y + 60, o), s.p(x + 34, y + 36, 28, 3, "#0a0b10");
  },
  tascabile: (s, x, y, o) => {
    body(s, x + 26, y + 2, 44, 68, o.c, 5);
    body(s, x + 30, y + 6, 36, 29, "#4a4e5a", 3, 0.2);
    s.p(x + 35, y + 10, 26, 21, tone(lcd, -0.4));
    for (let j = 0; j < 20; j += 1) for (let i = 0; i < 25; i += 1) (o.on && o.mods ? s.g : s.p)(x + 35 + i, y + 10 + j, 1, 1, tone(lcd, 0.14 - (i + j) * 0.004));
    if (o.on) { const j = Math.abs(Math.sin(o.t / 260)) * 6; for (let i = 0; i < 5; i += 1) if (i !== 3) s.p(x + 36 + i * 5, y + 26, 4, 3, "#2a3a1c"); s.p(x + 40 + ((o.t / 90) % 16), y + 22 - j, 4, 4, "#1c2a14"), s.p(x + 52, y + 12, 6, 2, "#3a4a24"); }
    led(s, x + 32, y + 19, o), write(s, x + 31, y + 37, "KOBOLD", "#3a4a8a");
    s.p(x + 34, y + 44, 4, 12, DARK), s.p(x + 30, y + 48, 12, 4, DARK), s.p(x + 34, y + 44, 4, 1, "#5a606c"), s.p(x + 30, y + 48, 4, 1, "#5a606c");
    s.disc(x + 52, y + 52, 3, 3, "#a83a5a"), s.disc(x + 60, y + 48, 3, 3, "#a83a5a"), s.dot(x + 51, y + 51, "#ff9ab8"), s.dot(x + 59, y + 47, "#ff9ab8"), s.line(x + 38, y + 63, x + 42, y + 61, "#6a6e78", 2), s.line(x + 46, y + 63, x + 50, y + 61, "#6a6e78", 2);
    for (let i = 0; i < 4; i += 1) s.line(x + 56 + i * 3, y + 65, x + 59 + i * 3, y + 59, tone(o.c, -0.4));
  },
  robi: (s, x, y, o) => {
    const k = o.on ? Math.round(Math.sin(o.t / 180)) : 0;
    for (const [q, d] of [[33, k], [51, -k]] as const) body(s, x + q, y + 53 - Math.max(0, d), 12, 14, STEEL, 1), body(s, x + q - 3, y + 64 - Math.max(0, d), 18, 6, "#4a525c", 2);
    for (const [q, d] of [[19, k], [70, -k]] as const) body(s, x + q, y + 28, 7, 19, STEEL, 2), body(s, x + q - 1, y + 45 + d, 9, 7, "#d83a2a", 2), s.p(x + q + 2, y + 50 + d, 3, 3, DARK);
    body(s, x + 27, y + 24, 42, 31, o.c, 2);
    s.p(x + 32, y + 29, 32, 13, "#14161c"); for (let i = 0; i < 4; i += 1) (o.on && Math.floor(o.t / 160) % 4 === i ? s.g : s.p)(x + 34 + i * 7, y + 31, 6, 9, ["#e8c838", "#3ab870", "#e8752a", "#3a8ad0"][i]!);
    slots(s, x + 33, y + 45, 30, 3, o.c), s.p(x + 27, y + 24, 42, 1, tone(o.c, 0.6)); for (const [a, b] of [[29, 26], [66, 26], [29, 52], [66, 52]] as const) s.dot(x + a, y + b, "#ffe0b0");
    body(s, x + 34, y + 6, 28, 17, STEEL, 3), s.p(x + 38, y + 11, 20, 6, DARK);
    for (const q of [40, 51]) (o.on ? s.g : s.p)(x + q, y + 12, 5, 4, o.on ? o.led : "#5a4a2a"), o.on && s.g(x + q + 1, y + 13, 2, 2, "#ffffff");
    s.p(x + 42, y + 19, 12, 2, "#5a626c"), s.p(x + 47, y, 2, 6, "#8a929a"), s.disc(x + 48, y, 2, 2, "#d83a2a"), s.p(x + 31, y + 12, 3, 5, "#d83a2a"), s.p(x + 62, y + 12, 3, 5, "#d83a2a");
  },
  cabina: (s, x, y, o) => {
    s.line(x + 14, y + 69, x + 24, y + 20, "#7a4a24", 4), s.line(x + 80, y + 69, x + 70, y + 20, "#7a4a24", 4), s.p(x + 8, y + 64, 80, 5, "#a86a34"), s.p(x + 8, y + 64, 80, 1, "#d8a060");
    for (let j = 0; j < 58; j += 1) { const k = j / 58; s.p(x + 14 - k * 6, y + 6 + j, 68 + k * 12, 1, tone(o.c, 0.14 - k * 0.2)); }
    s.p(x + 14, y + 6, 68, 1, tone(o.c, 0.6));
    const r = rnd(9);
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < 6; i += 1) { const [px, py] = [x + 15 - j + i * (11 + j * 0.3), y + 10 + j * 10]; if (r() < 0.86) { const w = r() < 0.2 ? 9 : 7; s.p(px, py, w, 5, "#1a1c22"), s.p(px, py, w, 1, "#4a505c"); for (let q = 0; q < w; q += 2) s.dot(px + q, py - 1, "#dfe5ea"), s.dot(px + q, py + 5, "#dfe5ea"); if (r() < 0.25) s.p(px + 2, py + 1, 4, 3, "#f0ece0"); } else s.disc(px + 3, py + 2, 3, 3, "#3a5ab8"); if (r() < 0.6) s.p(px + 9, py + 1, 1, 4, "#e8a040"); }
    for (let i = 0; i < 12; i += 1) s.p(x + 24 + i * 4, y + 59, 2, 5, "#e8c040");
    for (let i = 0; i < 5; i += 1) o.on ? s.g(x + 66 + i * 3, y + 8, 2, 1, (Math.floor(o.t / 150) + i) % 3 ? "#5a1a1a" : "#ff5a4a") : s.p(x + 66 + i * 3, y + 8, 2, 1, "#4a1a1a"); led(s, x + 18, y + 8, o);
    s.p(x + 36, y + 41, 26, 9, "#f0ece0"), write(s, x + 38, y + 43, "KOBOLD", "#c8303a");
  },
  libra: (s, x, y, o) => {
    for (let j = 0; j < 14; j += 1) s.p(x + 6 - j * 0.3, y + 28 + j, 84 + j * 0.6, 1, tone(o.c, 0.24 - j * 0.02));
    for (let i = 0; i < 16; i += 1) s.p(x + 30 + i * 3, y + 30, 1, 7, tone(o.c, -0.35));
    body(s, x + 1, y + 40, 94, 30, o.c, 4);
    s.p(x + 6, y + 45, 84, 21, tone(o.c, -0.42));
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 16; i += 1) { const kx = x + 7 + i * 4.8 + j * 0.9; if (kx > x + 85) continue; s.p(kx, y + 46 + j * 5, 4, 4, "#3a2a20"), s.p(kx, y + 46 + j * 5, 4, 1, "#7a5a44"), s.dot(kx + 1, y + 47 + j * 5, "#e8d8b8"); }
    s.p(x + 24, y + 61, 38, 4, "#3a2a20"), s.p(x + 24, y + 61, 38, 1, "#7a5a44"), s.p(x + 85, y + 46, 4, 18, "#8a6a4a");
    ["#d83a3a", "#e8752a", "#e8c838", "#3ab870", "#3a7ad0"].forEach((c, i) => s.p(x + 8, y + 31 + i, 14, 1, c)), write(s, x + 64, y + 33, "64", "#5a4430"), led(s, x + 84, y + 35, o);
  },
  valigia: (s, x, y, o) => {
    s.p(x + 34, y + 1, 28, 3, DARK), s.p(x + 34, y + 1, 3, 7, DARK), s.p(x + 59, y + 1, 3, 7, DARK), s.p(x + 34, y + 1, 28, 1, "#6a707c");
    body(s, x + 8, y + 7, 80, 41, o.c, 3);
    s.p(x + 14, y + 12, 50, 31, DARK);
    for (let j = 0; j < 27; j += 1) for (let i = 0; i < 46; i += 1) { const row = Math.floor(j / 4); const txt = j % 4 < 2 && i > 1 && i < 6 + ((row * 17) % 38) && grain(i >> 1, row, 4) > 0.24; o.on ? s.g(x + 16 + i, y + 14 + j, 1, 1, txt ? "#ff9a2a" : "#2a1204") : s.p(x + 16 + i, y + 14 + j, 1, 1, tone("#3a2416", 0.1 - j * 0.006)); }
    for (let i = 0; i < 2; i += 1) s.p(x + 68, y + 13 + i * 9, 16, 6, DARK), s.p(x + 70, y + 15 + i * 9, 12, 1, "#5a606c"), led(s, x + 81, y + 17 + i * 9, { ...o, on: o.on && i === 0 });
    slots(s, x + 68, y + 33, 16, 4, o.c);
    s.p(x + 8, y + 48, 80, 2, "#0a0b10");
    for (let j = 0; j < 19; j += 1) s.p(x + 7 - j * 0.3, y + 50 + j, 82 + j * 0.6, 1, tone(o.c, j === 0 ? 0.4 : 0.05 - j * 0.014));
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 15; i += 1) s.p(x + 11 + i * 5 - j * 0.3, y + 52 + j * 4, 4, 3, i === 14 && j < 2 ? "#e8752a" : "#d0ccb8"), s.p(x + 11 + i * 5 - j * 0.3, y + 54 + j * 4, 4, 1, "#7a7868");
  },
  aghi: (s, x, y, o) => {
    const up = o.on ? Math.floor(o.t / 200) % 4 : 0;
    for (let j = 0; j < 38; j += 1) s.p(x + 20, y + j, 56, 1, Math.floor((j + up) / 4) % 2 ? "#e4eedf" : "#f8f8f0");
    for (let j = 0; j < 9; j += 1) s.dot(x + 22, y + 2 + j * 4, "#5a6058"), s.dot(x + 73, y + 2 + j * 4, "#5a6058"), s.p(x + 27, y + 3 + j * 4 - up, 14 + ((j * 13) % 26), 1, "#6a6e78"), j % 3 === 0 && s.p(x + 27, y + 5 + j * 4 - up, 36, 1, "#a8acb4");
    body(s, x + 4, y + 32, 88, 38, o.c, 4);
    s.p(x + 12, y + 36, 72, 13, DARK), s.p(x + 12, y + 36, 72, 1, "#0a0b10"), s.p(x + 14, y + 44, 68, 2, "#8a929a");
    const h = o.on ? 26 + Math.abs(((o.t / 8) % 100) - 50) : 30;
    s.p(x + h, y + 39, 10, 8, "#3a3e48"), s.p(x + h, y + 39, 10, 1, "#8a92a0"), s.p(x + h + 3, y + 46, 4, 2, "#dfe5ea");
    knob(s, x + 92, y + 42, 4, DARK, 0), slots(s, x + 12, y + 53, 40, 4, o.c), write(s, x + 14, y + 65 - 1, "A24", "#8a4a24");
    for (let i = 0; i < 3; i += 1) s.p(x + 60 + i * 8, y + 56, 6, 4, "#5a5a54"), s.p(x + 60 + i * 8, y + 56, 6, 1, "#a8a89c"); led(s, x + 62, y + 63, o), led(s, x + 70, y + 63, { ...o, on: o.on && up % 2 === 0 });
  },
  conto: (s, x, y, o) => {
    for (let j = 0; j < 22; j += 1) s.p(x + 18 - j * 0.3, y + 14 + j, 60 + j * 0.6, 1, tone(o.c, 0.25 - j * 0.018));
    s.p(x + 22, y + 18, 52, 14, "#06100e"), s.p(x + 22, y + 18, 52, 1, "#000000");
    [...String(1705)].forEach((n, i) => digit(s, x + 40 + i * 8, y + 20, +n, o.mods ? "#ff5a4a" : "#5affb0", o.on, 6, 10));
    if (o.on) s.g(x + 26, y + 29, 1, 1, "#5affb0");
    body(s, x + 11, y + 35, 74, 35, o.c, 3);
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 6; i += 1) { const c = i === 5 ? (j === 3 ? "#d83a2a" : "#e8752a") : i === 4 ? "#5a6a7a" : "#3a342c"; const [kx, ky] = [x + 16 + i * 11, y + 39 + j * 7]; s.p(kx, ky + 1, 9, 6, "#0a0806"), s.p(kx, ky, 9, 5, c), s.p(kx, ky, 9, 1, tone(c, 0.45)), i < 4 && s.p(kx + 4, ky + 2, 1, 2, "#f0e8d8"), i >= 4 && s.p(kx + 3, ky + 2, 3, 1, "#ffffff"); }
    led(s, x + 80, y + 37, o), s.p(x + 24, y + 15, 14, 2, tone(o.c, -0.35));
  },
  bigrigio: (s, x, y, o) => {
    const dx = o.on && Math.floor(o.t / 90) % 24 < 10 ? (Math.floor(o.t / 45) % 2 ? 1 : -1) : 0;
    for (let j = 0; j < 42; j += 1) { const k = j / 42; s.p(x + 27 - k * 17, y + 27 + j, 42 + k * 34, 1, tone(o.c, 0.16 - k * 0.3)); s.dot(x + 27 - k * 17, y + 27 + j, tone(o.c, 0.4)); }
    s.p(x + 9, y + 66, 78, 4, tone(o.c, -0.45)), s.p(x + 27, y + 27, 42, 1, tone(o.c, 0.5));
    // la cornetta
    s.p(x + 20 + dx, y + 14, 56, 8, tone(o.c, -0.35)), s.p(x + 20 + dx, y + 14, 56, 2, tone(o.c, 0.05));
    for (const q of [8, 68]) body(s, x + q + dx, y + 11, 20, 17, tone(o.c, -0.35), 6);
    s.p(x + 32, y + 23, 6, 6, "#e8edf2"), s.p(x + 58, y + 23, 6, 6, "#e8edf2");
    // il disco
    s.disc(x + 48, y + 47, 17, 16, "#23262e"), s.disc(x + 48, y + 46, 16, 15, "#e8e4d8");
    for (let i = 0; i < 10; i += 1) { const a = -0.6 - i * 0.52; s.disc(x + 48 + Math.cos(a) * 11.5, y + 46 + Math.sin(a) * 10.8, 2, 2, "#3a3e48"), s.dot(x + 47 + Math.cos(a) * 11.5, y + 45 + Math.sin(a) * 10.8, "#c8d0d6"); }
    s.disc(x + 48, y + 46, 6, 6, tone(o.c, 0.1)), s.disc(x + 48, y + 46, 5, 5, "#f4f0e4"), s.p(x + 45, y + 45, 6, 1, "#8a8474"), s.p(x + 45, y + 47, 5, 1, "#8a8474"), s.line(x + 62, y + 55, x + 65, y + 57, "#e8edf2", 2);
    for (let i = 0; i < 20; i += 1) s.ring(x + 6 + Math.sin(i * 0.6) * 1.2, y + 28 + i * 2, 2, 1, "#4a4e56"); led(s, x + 76, y + 62, o);
  },
  eco: (s, x, y, o) => {
    body(s, x + 4, y + 26, 88, 44, o.c, 4);
    for (let k = 0; k < 2; k += 1) { const q = x + 9 + k * 29; s.p(q, y + 31, 26, 17, "#0a0b10"), s.p(q + 1, y + 32, 24, 15, "#3a3630"), s.p(q + 3, y + 34, 20, 11, k ? "#d8d4c4" : "#2a4a7a"), s.p(q + 7, y + 38, 12, 5, DARK); const a = o.on ? o.t / 240 + k : 0; for (const z of [10, 16]) s.disc(q + z, y + 40, 1, 1, "#f0ead8"), s.dot(q + z + Math.cos(a) * 1.4, y + 40 + Math.sin(a) * 1.4, DARK); for (let i = 0; i < 10; i += 1) s.veil(q + 2 + i, y + 32 + i, 3, 1, "#ffffff", 0.2); }
    s.p(x + 68, y + 31, 20, 14, "#14060a"); digit(s, x + 71, y + 33, 1, "#ff5a4a", o.on), digit(s, x + 79, y + 33, 1, "#ff5a4a", o.on);
    for (let i = 0; i < 6; i += 1) s.p(x + 10 + i * 9, y + 53, 7, 6, i === 0 ? "#e8752a" : "#c8c0b0"), s.p(x + 10 + i * 9, y + 53, 7, 1, "#ffffff"), s.p(x + 10 + i * 9, y + 58, 7, 1, "#5a5448");
    dots(s, x + 67, y + 49, 21, 15, "#14120e", 3), write(s, x + 10, y + 63, "ECO-2", tone(o.c, 0.65)); if (o.on && Math.floor(o.t / 420) % 2) s.g(x + 84, y + 28, 2, 2, o.led); else s.p(x + 84, y + 28, 2, 2, tone(o.led, -0.7));
  },
  bip: (s, x, y, o) => {
    const dx = o.on && Math.floor(o.t / 1600) % 3 === 0 ? (Math.floor(o.t / 50) % 2 ? 1 : 0) : 0;
    s.p(x + 24 + dx, y + 30, 48, 4, "#8a929a"), s.p(x + 24 + dx, y + 30, 48, 1, "#dfe5ea");
    body(s, x + 16 + dx, y + 33, 64, 37, o.c, 5);
    s.p(x + 22 + dx, y + 39, 44, 15, "#0a0b10"); for (let j = 0; j < 13; j += 1) for (let i = 0; i < 42; i += 1) s.p(x + 23 + dx + i, y + 40 + j, 1, 1, tone("#93a07a", 0.1 - (i + j) * 0.004));
    if (o.on) [..."31274"].forEach((n, i) => { const g = S7[+n]!; const q = [x + 26 + dx + i * 8, y + 42] as const; const c = "#1c2418"; g[0] === "1" && s.p(q[0] + 1, q[1], 3, 1, c), g[1] === "1" && s.p(q[0], q[1] + 1, 1, 3, c), g[2] === "1" && s.p(q[0] + 4, q[1] + 1, 1, 3, c), g[3] === "1" && s.p(q[0] + 1, q[1] + 4, 3, 1, c), g[4] === "1" && s.p(q[0], q[1] + 5, 1, 3, c), g[5] === "1" && s.p(q[0] + 4, q[1] + 5, 1, 3, c), g[6] === "1" && s.p(q[0] + 1, q[1] + 8, 3, 1, c); });
    s.p(x + 70 + dx, y + 39, 6, 6, "#c8303a"), s.p(x + 70 + dx, y + 39, 6, 1, "#ff9a8a"), s.p(x + 70 + dx, y + 48, 6, 6, STEEL), s.p(x + 70 + dx, y + 48, 6, 1, "#ffffff");
    write(s, x + 23 + dx, y + 59, "TELLURIA", tone(o.c, 0.6)), led(s, x + 72 + dx, y + 61, o); for (let i = 0; i < 4; i += 1) s.p(x + 58 + dx + i * 3, y + 58, 1, 6, tone(o.c, -0.6));
  },
  mattone: (s, x, y, o) => {
    s.p(x + 60, y, 5, 22, DARK), s.p(x + 60, y, 1, 22, "#6a707c"), s.p(x + 61, y, 3, 2, "#5a606c");
    body(s, x + 28, y + 16, 40, 54, o.c, 4);
    s.p(x + 33, y + 20, 22, 4, "#0a0b10"), dots(s, x + 34, y + 21, 20, 3, "#4a505c", 2);
    s.p(x + 33, y + 27, 30, 9, "#0a1408"); [..."207"].forEach((n, i) => digit(s, x + 37 + i * 8, y + 28, +n, "#7aff5a", o.on, 5, 7));
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < 3; i += 1) { const c = j === 4 ? ["#3ab870", "#c8ccd0", "#d83a3a"][i]! : "#c8ccd0"; s.p(x + 34 + i * 10, y + 40 + j * 5, 8, 4, c), s.p(x + 34 + i * 10, y + 40 + j * 5, 8, 1, "#ffffff"), s.p(x + 34 + i * 10, y + 43 + j * 5, 8, 1, "#6a707c"), s.dot(x + 38 + i * 10, y + 41 + j * 5, "#3a3e48"); }
    s.p(x + 40, y + 66, 16, 1, "#0a0b10"), led(s, x + 59, y + 21, o); s.p(x + 68, y + 30, 3, 34, tone(o.c, -0.5));
  },
  mezzanotte: (s, x, y, o) => {
    body(s, x + 3, y + 32, 90, 36, DARK, 3);
    wood(s, x + 4, y + 33, 88, 6, o.c), wood(s, x + 4, y + 33, 7, 34, tone(o.c, -0.1)), wood(s, x + 85, y + 33, 7, 34, tone(o.c, -0.2)), s.p(x + 4, y + 32, 88, 1, tone(o.c, 0.5));
    body(s, x + 30, y + 27, 36, 6, "#e8dcc0", 2), s.p(x + 40, y + 28, 16, 2, "#c8b890");
    s.p(x + 13, y + 42, 46, 20, "#1a0606"); [0, 6, 4, 1].forEach((n, i) => digit(s, x + 16 + i * 10 + (i > 1 ? 3 : 0), y + 45, n, "#ff3a2a", o.on, 7, 13)); if (o.on && Math.floor(o.t / 500) % 2) s.g(x + 37, y + 49, 1, 1, "#ff3a2a"), s.g(x + 37, y + 54, 1, 1, "#ff3a2a");
    slots(s, x + 62, y + 43, 20, 4, "#3a3e48"), s.p(x + 62, y + 56, 20, 6, "#f0e4c0"), s.p(x + 70, y + 56, 1, 6, "#d8301a"), s.p(x + 64, y + 58, 1, 2, "#5a4a30"), s.p(x + 75, y + 58, 1, 2, "#5a4a30"), knob(s, x + 90, y + 58, 3, "#d8b050"), s.p(x + 10, y + 68, 8, 2, "#0a0b10"), s.p(x + 78, y + 68, 8, 2, "#0a0b10"), led(s, x + 55, y + 44, o);
  },
  ticchio: (s, x, y, o) => {
    s.p(x + 24, y + 12, 38, 4, DARK), s.p(x + 24, y + 12, 38, 1, "#6a707c"), s.p(x + 24, y + 12, 4, 12, DARK), s.p(x + 58, y + 12, 4, 12, DARK);
    body(s, x + 8, y + 23, 66, 47, o.c, 4);
    s.p(x + 13, y + 28, 36, 25, DARK), s.p(x + 15, y + 30, 32, 21, "#f0ead4"), s.p(x + 15, y + 30, 32, 1, "#a8a08a");
    for (let i = 0; i < 9; i += 1) { const a = -2.5 + i * 0.23; for (let q = 14; q < 17; q += 1) s.dot(x + 31 + Math.cos(a) * q, y + 50 + Math.sin(a) * q, i > 6 ? "#d8301a" : "#3a3630"); }
    const a = o.on ? -2.2 + Math.abs(Math.sin(o.t / 340)) * 0.5 : -2.5; for (let q = 0; q < 15; q += 1) (o.on && o.mods ? s.g : s.p)(x + 31 + Math.cos(a) * q, y + 50 + Math.sin(a) * q, 1, 1, "#c8301a"); s.disc(x + 31, y + 50, 2, 1, DARK);
    knob(s, x + 61, y + 35, 6, DARK, -0.8), knob(s, x + 61, y + 52, 4, DARK, 0.6), s.disc(x + 22, y + 61, 5, 5, DARK), s.disc(x + 22, y + 61, 2, 2, "#e8b828"); for (let k = 0; k < 3; k += 1) { const z = k * 2.094 - 1.57; s.disc(x + 22 + Math.cos(z) * 3, y + 61 + Math.sin(z) * 3, 1, 1, "#e8b828"); }
    write(s, x + 32, y + 59, "CURIEL", "#5a4410"), led(s, x + 68, y + 62, o);
    s.p(x + 80, y + 22, 9, 40, STEEL), s.p(x + 80, y + 22, 2, 40, "#ffffff"), s.p(x + 87, y + 22, 2, 40, "#6a727a"), s.p(x + 80, y + 46, 9, 12, DARK), s.disc(x + 84, y + 22, 4, 2, "#5a626c"); for (let i = 0; i < 20; i += 1) s.ring(x + 84 - i * 0.6, y + 62 + Math.sin(i / 3) * 3, 1, 2, "#23262e");
  },
  tostino: (s, x, y, o) => {
    const up = o.on ? 0 : 7;
    for (const q of [24, 48]) { for (let j = 0; j < 22 - up; j += 1) for (let i = 0; i < 22; i += 1) { const top = j < 8 ? Math.hypot((i - (i < 11 ? 6 : 16)) / 6.6, (j - 6) / 6.5) : 0; if (top <= 1 && i > 0 && i < 21) s.dot(x + q + i, y + 8 + up + j, i < 2 || i > 19 || top > 0.84 ? "#8a4a1a" : tone("#d8a058", (grain(i, j) - 0.5) * 0.35 - (o.mods && Math.hypot(i - 7, j - 9) < 1.6 ? 0.6 : 0) - (o.mods && Math.hypot(i - 14, j - 9) < 1.6 ? 0.6 : 0) - (o.mods && Math.abs(Math.hypot(i - 10.5, j - 11) - 5) < 0.8 && j > 12 ? 0.6 : 0))); } }
    body(s, x + 8, y + 28, 78, 38, o.c, 8, 0.45);
    for (let i = 0; i < 66; i += 1) { const k = i / 66; s.veil(x + 14 + i, y + 38, 1, 20, k < 0.2 ? "#ffffff" : k > 0.42 && k < 0.56 ? "#2a3a5a" : k > 0.75 ? "#0a1020" : "#ffffff", k < 0.2 ? 0.35 : k > 0.42 && k < 0.56 ? 0.3 : k > 0.75 ? 0.22 : 0.06); }
    s.p(x + 20, y + 29, 56, 3, "#23262e"), s.p(x + 22, y + 30, 24, 1, o.on ? "#ff6a2a" : "#0a0b10"), s.p(x + 50, y + 30, 24, 1, o.on ? "#ff6a2a" : "#0a0b10"); if (o.on) s.g(x + 22, y + 30, 24, 1, "#ff7a2a"), s.g(x + 50, y + 30, 24, 1, "#ff7a2a");
    s.p(x + 86, y + 34, 2, 24, DARK), s.p(x + 84, y + (o.on ? 52 : 38), 8, 5, DARK), s.p(x + 84, y + (o.on ? 52 : 38), 8, 1, "#6a707c"), knob(s, x + 74, y + 54, 5, DARK, -0.4), led(s, x + 62, y + 54, o), write(s, x + 20, y + 52, "VENANZI", "#5a626c");
    s.p(x + 14, y + 66, 12, 4, DARK), s.p(x + 68, y + 66, 12, 4, DARK);
  },
};
/** Dove si attacca l'adesivo, e dove il nastro con la matricola. */
const SPOT: Record<ModelId, [number, number]> = { rondine: [66, 47], passeggio: [36, 56], girasole: [46, 58], polimonda: [58, 24], tamburo: [58, 60], cubo: [68, 58], occhio: [38, 36], lampo: [66, 27], nastroteca: [44, 40], astro: [64, 56], tascabile: [46, 57], robi: [31, 44], cabina: [66, 52], libra: [48, 29], valigia: [74, 34], aghi: [54, 60], conto: [68, 13], bigrigio: [68, 34], eco: [54, 27], bip: [22, 57], mattone: [57, 24], mezzanotte: [62, 61], ticchio: [48, 58], tostino: [38, 38] };
const STICK: Record<string, [string[], Record<string, C>]> = {
  stella: [["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", ".#...#."], { "#": "#ffd84a" }], cuore: [[".##.##.", "#o#####", "#######", "#######", ".#####.", "..###..", "...#..."], { "#": "#e83a5a", o: "#ffc0cc" }], fulmine: [["...##..", "..##...", ".##....", ".#####.", "...##..", "..##...", "..#...."], { "#": "#ffe04a" }],
  teschio: [[".#####.", "#######", "#o###o#", "#######", ".##o##.", "..###..", "..#.#.."], { "#": "#f4f0e4", o: "#e83a7a" }], gatto: [["#.....#", "##...##", "#######", "#o###o#", "#######", "##ppp##", ".#####."], { "#": "#3a3e48", o: "#8aff8a", p: "#ff9ab0" }], fungo: [["..###..", ".#o###.", "#####o#", "#o#####", "..www..", "..www..", "..www.."], { "#": "#d83a2a", o: "#ffffff", w: "#f0e4c8" }],
  razzo: [["...#...", "..###..", "..#o#..", "..###..", ".#####.", ".#.#.#.", "...f..."], { "#": "#e8ecf4", o: "#3a8ad8", f: "#ff9a2a" }], occhio: [[".......", ".#####.", "#wwkww#", "#wkkkw#", "#wwkww#", ".#####.", "......."], { "#": "#2a2c33", w: "#ffffff", k: "#3a7ad8" }], fiore: [["..##...", ".#oo#..", "##oo##.", ".####..", "...g...", "..gg...", "...g..."], { "#": "#ff8ac0", o: "#ffd84a", g: "#3aa85a" }],
  onda: [[".......", ".##....", "#..#..#", "....##.", ".##....", "#..#..#", "....##."], { "#": "#4ab8e8" }], dado: [["#######", "#o###o#", "#######", "###o###", "#######", "#o###o#", "#######"], { "#": "#f4f0e8", o: "#c8303a" }], luna: [["..###..", ".##....", "##.....", "##.....", "##.....", ".##...#", "..####."], { "#": "#ffe8a0" }],
  pesce: [[".......", "..###.#", ".####.#", "#o#####", ".####.#", "..###.#", "......."], { "#": "#ff9a4a", o: "#14161c" }], freccia: [["...#...", "..###..", ".#####.", "...#...", "...#...", "...#...", ".#####."], { "#": "#d83a2a" }], mano: [["..#.#..", ".##.##.", ".#####.", "######.", ".#####.", "..####.", "..###.."], { "#": "#e8b088" }],
};
/** L'apparecchio in una scena: (x, y) è l'angolo in alto a sinistra di un riquadro di 96×72, e poggia sulla riga y+70. */
export function gadget(s: Pix, x: number, y: number, id: ModelId, look: Look = {}) {
  const c = look.gem === "oro" ? "#d8a830" : SHELLS[look.shell ?? "origine"]?.c || HUE[id]!;
  DRAW[id]!(s, x, y, { c, led: LEDS[look.led ?? "ambra"]?.c ?? "#ffb030", on: look.on ?? false, t: look.t ?? 700, mods: look.mods?.length ?? 0 });
  const [sx, sy] = SPOT[id]!;
  const k = look.sticker && STICK[look.sticker];
  if (k) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) s.art(x + sx + a, y + sy + b, k[0], Object.fromEntries(Object.keys(k[1]).map((q) => [q, "#ffffff"]))); s.art(x + sx, y + sy, k[0], k[1]); }
  if (look.gem === "prova") s.p(x + sx - 14, y + sy + 1, 15, 7, "#f0e8c8"), s.p(x + sx - 14, y + sy + 1, 15, 1, "#ffffff"), write(s, x + sx - 13, y + sy + 2, "003", "#2a3a8a");
  if (look.gem === "errore") s.p(x + sx - 9, y + sy, 9, 8, "#f4f0e4"), s.art(x + sx - 7, y + sy + 1, ["#####", "...##", "..##.", "##...", "#####"], { "#": "#c8303a" });
  if (look.gem === "oro") for (const [a, b] of [[20, 34], [74, 40], [48, 26]] as const) s.g(x + a, y + b - 2, 1, 5, "#fff4c0"), s.g(x + a - 2, y + b, 5, 1, "#fff4c0");
}
const WALL: Record<Family, [C, C]> = { suono: ["#4a3a5a", "#7a5a3a"], immagini: ["#2e4a5e", "#6a5038"], giochi: ["#5a2e46", "#6a4a34"], calcolo: ["#2e5248", "#70563a"], voci: ["#3a4468", "#6a4e36"], casa: ["#6a4a34", "#5a3e2a"] };
/** La figurina dell'apparecchio: la sua parete, un ripiano, la luce da sinistra. */
export function drawGadget(g: Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">, id: ModelId, look: Look = {}) {
  const s = new Pix(DW, DH + 6);
  const [w, b] = WALL[modelById.get(id)!.fam];
  s.ambient("#c8d0e8", 0.62);
  s.plaster(0, 0, DW, DH + 6, w, 0.03, 5);
  s.p(0, DH - 2, DW, 8, b), s.p(0, DH - 2, DW, 1, tone(b, 0.4)), s.wood(0, DH - 1, DW, 7, b, { step: 7, seed: 2 }), s.p(0, DH + 5, DW, 1, tone(b, -0.6));
  for (let k = 0; k < 4; k += 1) s.veil(10 + k, DH - 1, 80 - k * 2, 2 + k, "#04060c", 0.16);
  s.lamp(26, 8, 110, "#ffe8c0", 0.78, 0.9);
  gadget(s, 0, 0, id, look);
  s.develop(3);
  s.out.set(s.base);
  s.flush(g);
}
