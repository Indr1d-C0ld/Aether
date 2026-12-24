// Il banco visto da chi ci lavora: la parete, l'insegna, gli strumenti comprati, i lavori in attesa, la tazza, la compagnia.
// E la piazza del mercatino, con le bancarelle, chi vende, chi guarda e chi porta a spasso il cane.
import { grain, hash, mix, Pix, rnd, skyAt, smooth, tone, type C } from "./pix.ts";
import { gadget, type Look } from "./bench-devices.ts";
import { drawPart, wire } from "./bench-parts.ts";
import { sculpt } from "./blob.ts";
import { dog, person, under } from "./folk-art.ts";
import { townOf, write, wordW } from "./towns-art.ts";
import { PARTS, type BenchView, type Gear, type ModelId, type PartKind, type SetKey, type Tool } from "../../shared/bench.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const DARK = "#1c1e24";
const STEEL = "#b4bcc4";
const box = (s: Pix, x: number, y: number, w: number, h: number, c: C) => { s.box(x, y, w, h, c, 0.3); s.p(x + 1, y + 1, w - 2, 1, tone(c, 0.16)); };
const knob = (s: Pix, x: number, y: number, r: number, c: C, a = -1) => { s.disc(x + 1, y + 1, r, r, "#0a0b10"), s.disc(x, y, r, r, c), s.dot(x - r + 1, y - r + 1, tone(c, 0.6)), s.line(x, y, x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), tone(c, 0.75)); };
const S7 = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
const num = (s: Pix, x: number, y: number, t: string, c: C) => [...t].forEach((q, i) => { const g = S7[+q]!; const X = x + i * 6; g[0] === "1" && s.g(X + 1, y, 2, 1, c), g[1] === "1" && s.g(X, y + 1, 1, 2, c), g[2] === "1" && s.g(X + 3, y + 1, 1, 2, c), g[3] === "1" && s.g(X + 1, y + 3, 2, 1, c), g[4] === "1" && s.g(X, y + 4, 1, 2, c), g[5] === "1" && s.g(X + 3, y + 4, 1, 2, c), g[6] === "1" && s.g(X + 1, y + 6, 2, 1, c); });

/** Ogni attrezzo poggia sulla riga y, e comincia a sinistra in x. t < 0: è fermo. */
type Item = (s: Pix, x: number, y: number, t: number) => void;
export const TOOL_ART: Record<Tool | Gear, Item> = {
  lente: (s, x, y) => { s.line(x + 22, y - 8, x + 34, y - 2, "#5a2a1a", 5), s.line(x + 22, y - 9, x + 34, y - 3, "#a85a3a", 1); s.disc(x + 13, y - 14, 12, 12, "#8a6420"), s.disc(x + 13, y - 14, 10, 10, "#c8dce0"); for (let i = 0; i < 9; i += 1) s.p(x + 6 + i, y - 20 + i * 0.6, 3, 2, "#eef8fa"); s.ring(x + 13, y - 14, 11, 11, "#e8c060"); },
  tester: (s, x, y, t) => { box(s, x + 6, y - 36, 24, 36, "#e8b828"), s.p(x + 9, y - 33, 18, 10, "#9aa87a"); write(s, x + 12, y - 31, t < 0 ? "0.0" : "1.52", "#1c2418"); s.disc(x + 18, y - 14, 7, 7, DARK), s.line(x + 18, y - 14, x + 22, y - 19, "#ffffff"); for (let i = 0; i < 9; i += 1) s.dot(x + 18 + Math.cos(i * 0.7) * 9, y - 14 + Math.sin(i * 0.7) * 9, "#5a4410"); s.disc(x + 11, y - 3, 1, 1, "#c8303a"), s.disc(x + 24, y - 3, 1, 1, DARK); wire(s, [[x + 11, y - 3], [x + 4, y + 2], [x - 2, y - 2]], "#c8303a"), wire(s, [[x + 24, y - 3], [x + 34, y + 2], [x + 40, y - 4]], DARK); },
  mano: (s, x, y) => { box(s, x + 8, y - 18, 24, 18, "#3a6a8a"), s.p(x + 8, y - 13, 24, 3, "#e8e2d0"); for (const [i, c] of [[11, "#d83a2a"], [17, "#e8c838"], [23, "#3ab870"], [28, "#e8752a"]] as const) s.p(x + i, y - 34 - (i % 5), 4, 12, c), s.p(x + i, y - 34 - (i % 5), 1, 12, tone(c, 0.5)), s.p(x + i + 1, y - 22 - (i % 5), 2, 5, STEEL); s.line(x + 14, y - 18, x + 6, y - 34, "#c83a3a", 2), s.line(x + 6, y - 34, x + 4, y - 40, STEEL, 2); },
  oscillo: (s, x, y, t) => {
    box(s, x, y - 44, 66, 44, "#8a96a0"), s.p(x + 3, y - 41, 60, 38, "#6a7680");
    s.p(x + 6, y - 38, 34, 30, "#0a0b10");
    for (let j = 0; j < 28; j += 1) for (let i = 0; i < 32; i += 1) s.g(x + 7 + i, y - 37 + j, 1, 1, i % 8 === 0 || j % 7 === 0 ? "#14442c" : "#0a2418");
    if (t >= 0) for (let i = 0; i < 32; i += 1) { const v = Math.sin((i + t / 40) / 3.4) * 7 + Math.sin((i + t / 60) / 1.7) * 2; s.g(x + 7 + i, y - 23 + v, 1, 2, "#6affa0"); }
    for (let i = 0; i < 6; i += 1) knob(s, x + 47 + (i % 2) * 10, y - 35 + Math.floor(i / 2) * 11, 3, i === 5 ? "#e8752a" : "#e8e2d0", i); s.disc(x + 46, y - 5, 1, 1, "#e8c040"), s.disc(x + 56, y - 5, 1, 1, "#e8c040"), s.p(x + 4, y, 6, 1, DARK), s.p(x + 56, y, 6, 1, DARK), s.p(x + 14, y - 47, 38, 3, "#3a4048");
  },
  termo: (s, x, y, t) => { s.p(x + 11, y - 12, 9, 12, DARK), s.p(x + 7, y - 2, 18, 2, "#3a3e48"); box(s, x + 2, y - 34, 28, 23, "#e8752a"), s.p(x + 5, y - 31, 22, 16, DARK); for (let j = 0; j < 14; j += 1) for (let i = 0; i < 20; i += 1) { const d = Math.hypot(i - 10 - (t < 0 ? 0 : Math.sin(t / 900) * 3), j - 7) / 11; s.g(x + 6 + i, y - 30 + j, 1, 1, d < 0.25 ? "#fff0b0" : d < 0.45 ? "#f8a03a" : d < 0.7 ? "#c83a6a" : d < 0.95 ? "#5a1a8a" : "#1c0c4a"); } },
  limite: (s, x, y, t) => { box(s, x, y - 34, 50, 34, "#4a5a7a"), s.p(x + 4, y - 30, 28, 11, "#100a0a"); num(s, x + 7, y - 28, "12", "#ff5a3a"), s.g(x + 19, y - 22, 1, 1, "#ff5a3a"), num(s, x + 21, y - 28, t < 0 ? "0" : "5", "#ff5a3a"); knob(s, x + 41, y - 25, 4, "#d8dce0", 0.6), knob(s, x + 41, y - 11, 4, "#d8dce0", -2), s.disc(x + 9, y - 8, 3, 3, "#c8303a"), s.disc(x + 19, y - 8, 3, 3, DARK), s.disc(x + 29, y - 8, 3, 3, "#3a9a5a"); s.p(x + 5, y, 6, 1, DARK), s.p(x + 38, y, 6, 1, DARK); },
  stazione: (s, x, y, t) => { box(s, x, y - 24, 30, 24, "#23262e"), s.p(x + 4, y - 20, 22, 10, "#0a0b10"), num(s, x + 6, y - 19, "350", t < 0 ? "#5a1a10" : "#ff7a2a"), knob(s, x + 15, y - 5, 3, "#e8752a", -0.5); for (let i = 0; i < 9; i += 1) s.line(x + 36 + i * 1.2, y - 4 - i * 3, x + 44 + i * 1.2, y - 2 - i * 3, "#c8d0d6"); s.line(x + 38, y - 3, x + 54, y - 40, "#e8752a", 3), s.line(x + 38, y - 3, x + 40, y - 9, STEEL, 2); s.p(x + 34, y - 4, 18, 4, DARK), s.p(x + 36, y - 5, 9, 2, "#e8d84a"); if (t >= 0) for (let q = 0; q < 4; q += 1) { const z = (t / 2600 + q / 4) % 1; s.fogDisc(x + 40 + Math.sin(t / 500 + q) * 3 * z, y - 10 - z * 34, 1 + z * 4, "#aab0c0", (1 - z) * 0.35); } },
  ultra: (s, x, y, t) => { box(s, x, y - 22, 52, 22, "#c0c8d0"), s.p(x + 3, y - 22, 46, 7, "#3a4a5a"), s.p(x + 4, y - 21, 44, 5, "#4a9ac8"); for (let i = 0; i < 11; i += 1) s.g(x + 6 + ((i * 7 + (t < 0 ? 0 : Math.floor(t / 120))) % 40), y - 20 + (i % 3), 2, 1, "#c8f0ff"); s.p(x + 6, y - 11, 14, 6, "#0a0b10"), num(s, x + 8, y - 11, "03", "#5affb0"), knob(s, x + 42, y - 8, 4, DARK, 0.3), s.p(x + 24, y - 9, 8, 3, "#e8752a"); },
  cassetti: (s, x, y) => { box(s, x, y - 58, 66, 58, "#3a5a8a"); const r = rnd(4); for (let j = 0; j < 8; j += 1) for (let i = 0; i < 6; i += 1) { const [a, b] = [x + 3 + i * 10, y - 55 + j * 7]; s.p(a, b, 9, 6, "#a8c0cc"), s.p(a, b, 9, 1, "#e0f0f4"), s.p(a + 1, b + 3, 7, 2, ["#c86a2a", "#3a6ab0", "#c8a83a", "#5a3a2a", "#c8303a", "#4a8a5a", "#d8dce0"][Math.floor(r() * 7)]!), s.p(a + 3, b + 2, 3, 1, "#f4f0e4"), s.p(a, b + 5, 9, 1, "#4a5a68"); } },
  braccio: (s, x, y) => { s.disc(x + 18, y - 3, 15, 4, "#2a2e36"), s.disc(x + 18, y - 4, 14, 3, "#4a505c"); s.line(x + 18, y - 4, x + 18, y - 22, STEEL, 2), s.line(x + 6, y - 24, x + 32, y - 20, STEEL, 2); for (const [a, b, d] of [[4, 26, -1], [32, 22, 1]] as const) s.line(x + a, y - b, x + a + d * 3, y - b - 11, "#c89a34", 2), s.line(x + a + d * 5, y - b, x + a + d * 3, y - b - 11, "#e8c860", 1), s.disc(x + a, y - b, 2, 2, "#8a929a"); s.p(x + 4, y - 40, 26, 7, "#2f6b4a"), s.p(x + 4, y - 40, 26, 1, "#6ab88a"), s.p(x + 9, y - 38, 6, 3, DARK), s.p(x + 19, y - 38, 6, 3, DARK); },
  lampada: (s, x, y, t) => { s.p(x + 40, y - 6, 10, 6, "#3a3e48"), s.line(x + 44, y - 6, x + 38, y - 34, "#dfe5ea", 2), s.line(x + 38, y - 34, x + 18, y - 46, "#dfe5ea", 2), s.disc(x + 38, y - 34, 2, 2, "#6a727a"); s.disc(x + 14, y - 40, 14, 9, "#e8ecf0"), s.disc(x + 14, y - 39, 11, 6, t < 0 ? "#8ab0b8" : "#e8fbff"); s.ring(x + 14, y - 39, 11, 6, "#9aa2aa"); if (t >= 0) s.g(x + 6, y - 42, 7, 2, "#ffffff"); },
};
const lamps: Record<string, Item> = {
  braccio: (s, x, y) => { s.disc(x + 10, y - 2, 11, 3, "#8a1a22"), s.disc(x + 10, y - 3, 10, 3, "#d83040"); s.line(x + 10, y - 4, x + 2, y - 48, "#c8303a", 2), s.line(x + 2, y - 48, x + 34, y - 84, "#c8303a", 2), s.line(x + 4, y - 44, x + 1, y - 52, STEEL), s.disc(x + 2, y - 48, 3, 3, "#8a929a"); for (let i = 0; i < 16; i += 1) s.p(x + 28 + i * 0.6 - i * 0.7, y - 88 + i, 8 + i * 1.6, 1, tone("#d83040", 0.25 - i * 0.03)); s.g(x + 28, y - 72, 22, 2, "#fff4d0"); },
  verde: (s, x, y) => { s.p(x + 4, y - 4, 28, 4, "#8a6420"), s.p(x + 4, y - 4, 28, 1, "#f0d080"), s.p(x + 17, y - 34, 2, 30, "#d8b050"); for (let i = 0; i < 13; i += 1) s.p(x - 4 + (13 - i) * 0.5, y - 46 + i, 44 - (13 - i), 1, tone("#1e8a5a", 0.3 - i * 0.03)); s.g(x - 2, y - 33, 40, 2, "#fff0c0"), s.line(x + 28, y - 33, x + 28, y - 24, "#d8b050"), s.disc(x + 28, y - 23, 1, 1, "#ffe0a0"); },
  nuda: (s, x) => { for (let q = 0; q < 64; q += 1) s.p(x + 34 + Math.sin(q / 18) * 2, q, 1, 1, "#14161c"); s.p(x + 31, 62, 7, 7, "#8a6420"), s.disc(x + 34, 75, 6, 7, "#fff0c0"); s.g(x + 30, 70, 9, 11, "#fff8dc"), s.g(x + 33, 72, 3, 4, "#ffd070"); },
  tubo: (s, x) => { const q = x + 206; s.p(q + 40, 0, 2, 4, "#14161c"), s.p(q + 150, 0, 2, 4, "#14161c"), box(s, q + 16, 3, 160, 6, "#c8d0d8"), s.g(q + 20, 9, 152, 4, "#f0f8ff"), s.g(q + 20, 9, 152, 1, "#ffffff"), s.p(q + 16, 9, 4, 4, DARK), s.p(q + 172, 9, 4, 4, DARK); },
};
const cups: Record<string, Item> = {
  bianca: (s, x, y) => { box(s, x, y - 18, 16, 18, "#eef0f2"), s.ring(x + 18, y - 9, 4, 5, "#d8dce0"), s.p(x + 1, y - 18, 14, 2, "#5a3418"), s.dot(x + 12, y - 18, "#8a7a68"), s.dot(x + 13, y - 17, "#8a7a68"); },
  robot: (s, x, y) => { box(s, x, y - 20, 17, 20, "#3a8ab0"), s.ring(x + 19, y - 10, 4, 5, "#3a8ab0"), s.p(x + 4, y - 14, 9, 7, "#e8ecf0"), s.g(x + 6, y - 12, 2, 2, "#ffb030"), s.g(x + 10, y - 12, 2, 2, "#ffb030"), s.p(x + 8, y - 17, 1, 3, "#e8ecf0"), s.p(x + 1, y - 20, 15, 2, "#5a3418"); },
  smalto: (s, x, y) => { box(s, x, y - 17, 18, 17, "#f0ece0"), s.p(x, y - 17, 18, 2, "#2a5ab0"), s.ring(x + 20, y - 9, 4, 5, "#2a5ab0"), s.p(x + 4, y - 6, 4, 3, "#3a3630"), s.p(x + 2, y - 15, 14, 1, "#3a2010"); },
  the: (s, x, y) => { sculpt(s, [{ x: x + 12, y: y - 9, rx: 12, ry: 9, c: "#b84a3a" }]), s.line(x + 23, y - 9, x + 30, y - 16, "#b84a3a", 3), s.ring(x - 1, y - 10, 4, 5, "#8a3428"), s.p(x + 8, y - 19, 8, 2, "#8a3428"), s.disc(x + 12, y - 20, 1, 1, "#e8c060"); },
  bibita: (s, x, y) => { s.cyl(x + 2, y - 24, 13, 24, "#d83a3a"), s.p(x + 2, y - 24, 13, 2, "#dfe5ea"), s.p(x + 2, y - 15, 13, 5, "#f4f0e4"), write(s, x + 4, y - 15, "GAS", "#c8303a"), s.line(x + 10, y - 24, x + 15, y - 36, "#e8e2d0", 2), s.line(x + 11, y - 27, x + 14, y - 34, "#d83a3a"); },
};
const friends: Record<string, Item> = {
  nessuno: () => {},
  gatto: (s, x, y, t) => {
    const b = (Math.sin((t < 0 ? 0 : t) / 1100) + 1) * 0.6;
    const f = (X: number, Y: number) => { const d = (X - x - 30) / 5 + Math.sin((Y - y) / 4) * 0.5; return Y < y - 7 && Math.abs(d - Math.round(d)) < 0.2 ? "#9a5e2a" : "#d8964e"; };
    sculpt(s, [{ x: x + 30, y: y - 9 - b * 0.5, rx: 21, ry: 10 + b * 0.5, c: f }, { x: x + 44, y: y - 7, rx: 9, ry: 7, z: 1, c: f }], { fur: 0.08 });
    for (let i = 0; i < 34; i += 1) { const a = i / 34; s.disc(x + 50 - i * 0.9, y - 3 + Math.sin(a * 3) * 1.4, 2, 2, i % 9 < 2 ? "#9a5e2a" : i > 30 ? "#f4e0c0" : "#e0a25a"), s.dot(x + 50 - i * 0.9, y - 5 + Math.sin(a * 3) * 1.4, "#f0bc7c"); }
    for (const q of [4, 15]) for (let i = 0; i < 6; i += 1) s.p(x + q - Math.floor(i / 2), y - 22 + i, 1 + i, 1, i > 2 && i < 5 ? "#e8a8a0" : "#c07a3a");
    sculpt(s, [{ x: x + 10, y: y - 10, rx: 10, ry: 8, z: 6, c: "#e0a25a" }, { x: x + 10, y: y - 6, rx: 5, ry: 3.6, z: 13, c: "#f4e4cc" }], { fur: 0.06 });
    for (const q of [8, 10, 12]) s.p(x + q, y - 17, 1, 3, "#9a5e2a");
    s.p(x + 4, y - 10, 4, 1, "#3a2414"), s.dot(x + 3, y - 11, "#3a2414"), s.p(x + 12, y - 10, 4, 1, "#3a2414"), s.dot(x + 16, y - 11, "#3a2414"), s.p(x + 9, y - 8, 2, 1, "#d86a6a"), s.dot(x + 9, y - 6, "#8a5a3a"), s.dot(x + 11, y - 6, "#8a5a3a");
    if (t >= 0) for (let i = 0; i < 2; i += 1) { const z = (t / 3600 + i / 2) % 1; if (z < 0.8) s.self = 255, write(s, x - 2 - z * 9, y - 26 - z * 16, "Z", tone("#dfe8ff", -z * 0.5)), s.self = 0; }
  },
  pianta: (s, x, y, t) => { for (let i = 0; i < 9; i += 1) { const a = -2.6 + i * 0.27 + Math.sin((t < 0 ? 0 : t) / 1900 + i) * 0.02; const L = 22 + (i % 3) * 7; for (let q = 0; q < L; q += 1) { const k = q / L; s.p(x + 20 + Math.cos(a) * q, y - 14 + Math.sin(a) * q + k * k * 9, 2 + Math.round(Math.sin(k * 3) * 3), 2, tone(i % 2 ? "#3a8a4a" : "#5aa85a", 0.1 - k * 0.2)); } } for (let j = 0; j < 14; j += 1) s.p(x + 11 + j * 0.3, y - 14 + j, 19 - j * 0.6, 1, tone("#b85a34", 0.2 - j * 0.03)); s.p(x + 9, y - 15, 23, 3, "#c86a40"), s.p(x + 9, y - 15, 23, 1, "#e89a68"); },
  radio: (s, x, y, t) => { box(s, x + 2, y - 22, 40, 22, "#3a8a7a"), s.disc(x + 13, y - 11, 8, 8, DARK), s.disc(x + 13, y - 11, 6, 6, "#4a5058"), s.p(x + 24, y - 18, 15, 6, "#ffe8a0"), s.p(x + 30, y - 18, 1, 6, "#d8301a"), knob(s, x + 28, y - 5, 2, "#e8e2d0"), knob(s, x + 36, y - 5, 2, "#e8e2d0"), s.line(x + 38, y - 22, x + 48, y - 44, "#dfe5ea"); if (t >= 0) for (let i = 0; i < 3; i += 1) { const z = (t / 2400 + i / 3) % 1; const [a, b] = [x + 8 + i * 9 + Math.sin(z * 9 + i) * 3, y - 26 - z * 30]; s.g(a, b, 2, 2, z < 0.85 ? "#ffe08a" : "#8a7440"), s.g(a + 2, b - 5, 1, 6, z < 0.85 ? "#ffe08a" : "#8a7440"); } },
  papera: (s, x, y) => { sculpt(s, [{ x: x + 18, y: y - 7, rx: 13, ry: 8, c: "#f4c828" }, { x: x + 10, y: y - 17, rx: 7, ry: 7, z: 3, c: "#f4c828" }, { x: x + 28, y: y - 11, rx: 5, ry: 4, z: 1, a: -0.6, c: "#f4c828" }]); s.p(x, y - 17, 5, 3, "#e8752a"), s.p(x, y - 17, 5, 1, "#ffa858"), s.dot(x + 8, y - 19, "#14161c"), s.dot(x + 8, y - 20, "#ffffff"); },
};
function sign(s: Pix, k: string, name: string, x: number, y: number, w: number, t: number | null) {
  const n = name.toUpperCase();
  const tw = wordW(n);
  const bx = Math.round(x + (w - tw - 20) / 2);
  const W = tw + 20;
  if (k === "neon") {
    if (t === null) { s.p(bx, y, W, 22, "#12141a"), s.p(bx, y, W, 1, "#3a3e48"), s.p(bx + 8, y - 8, 1, 8, "#14161c"), s.p(bx + W - 9, y - 8, 1, 8, "#14161c"); return; }
    const on = Math.floor(t / 90) % 71 !== 0;
    const c = on ? "#ff5a9a" : "#5a2038";
    s.self = 255; write(s, bx + 10, y + 8, n, c); s.self = 0;
    for (let i = 0; i < W - 6; i += 1) s.g(bx + 3 + i, y + 3, 1, 1, on ? "#4ae0ff" : "#1c4a5a"), s.g(bx + 3 + i, y + 18, 1, 1, on ? "#4ae0ff" : "#1c4a5a");
    if (on) for (let j = -14; j < 36; j += 1) for (let i = -10; i < W + 10; i += 1) { const d = Math.max(Math.abs(i - W / 2) / (W / 2 + 12), Math.abs(j - 11) / 25); if (d < 1 && (j < 0 || j > 21 || i < 0 || i > W)) s.beam(bx + i, y + j, "#c83a8a", (1 - d) * 0.35); }
    return;
  }
  if (t !== null) return;
  s.p(bx + 12, y - 10, 1, 10, "#14161c"), s.p(bx + W - 13, y - 10, 1, 10, "#14161c");
  s.veil(bx + 3, y + 3, W, 20, "#04060c", 0.4);
  if (k === "legno") s.wood(bx, y, W, 20, "#8a5a30", { step: 7, seed: 5 }), s.p(bx, y, W, 1, "#d8a060"), write(s, bx + 11, y + 8, n, "#f0d8a0"), write(s, bx + 10, y + 7, n, "#2a1608");
  else if (k === "smalto") { box(s, bx, y, W, 20, "#1e3a8a"), s.p(bx + 2, y + 2, W - 4, 16, "#24489e"); for (const [a, b, d, e] of [[3, 3, W - 6, 1], [3, 16, W - 6, 1], [3, 3, 1, 14], [W - 4, 3, 1, 14]] as const) s.p(bx + a, y + b, d, e, "#e8ecf4"); write(s, bx + 10, y + 8, n, "#ffffff"), s.disc(bx + 5, y + 18, 2, 1, "#5a3a24"); }
  else { for (let j = 0; j < 20; j += 1) s.p(bx + (j % 5 === 0 ? 1 : 0), y + j, W - (j % 7 === 0 ? 2 : 0), 1, tone("#b88a50", (j % 4 === 0 ? -0.1 : 0.05) + (smooth(j, 3, 4) - 0.5) * 0.1)); write(s, bx + 10, y + 8, n, "#2a1c10"), s.p(bx + 3, y - 2, 9, 5, "#d8d0b0"), s.p(bx + W - 12, y - 2, 9, 5, "#d8d0b0"); }
}
const walls: Record<string, (s: Pix, x: number, y: number) => void> = {
  pannello: (s, x, y) => { s.p(x, y, 196, 72, "#9a7448"), s.p(x, y, 196, 1, "#d8b080"), s.p(x, y + 71, 196, 1, "#4a3420"); for (let j = 5; j < 70; j += 7) for (let i = 5; i < 194; i += 7) s.dot(x + i, y + j, "#3a2614"), s.dot(x + i, y + j + 1, "#c89a68");
    for (const [a, c, L] of [[12, "#d83a2a", 40], [24, "#e8c838", 34], [35, "#3a8ad0", 28], [45, "#3ab870", 23]] as const) s.veil(x + a + 3, y + 12, 5, L, "#04060c", 0.3), s.p(x + a, y + 10, 6, 14, c), s.p(x + a, y + 10, 1, 14, tone(c, 0.5)), s.p(x + a + 2, y + 24, 2, L - 14, STEEL);
    // pinze, tronchesi, martelletto, seghetto, nastro
    for (const [a, c] of [[62, "#c8303a"], [84, "#2a6ab0"]] as const) s.line(x + a + 5, y + 14, x + a + 9, y + 30, "#8a929a", 4), s.line(x + a + 13, y + 14, x + a + 9, y + 30, "#a8b0b8", 4), s.line(x + a + 9, y + 30, x + a + 2, y + 58, c, 4), s.line(x + a + 9, y + 30, x + a + 16, y + 58, c, 4), s.disc(x + a + 10, y + 30, 2, 2, "#5a626c");
    s.p(x + 112, y + 20, 5, 42, "#a86a34"), s.p(x + 112, y + 20, 1, 42, "#d8a068"), s.p(x + 104, y + 12, 22, 9, "#6a727c"), s.p(x + 104, y + 12, 22, 1, "#c8d0d6"); s.disc(x + 146, y + 26, 13, 13, DARK), s.disc(x + 146, y + 26, 6, 6, "#e8e2d0"), s.disc(x + 146, y + 26, 4, 4, "#9a7448"), s.p(x + 157, y + 26, 3, 16, DARK); s.disc(x + 176, y + 28, 11, 11, "#d8dce0"), s.disc(x + 176, y + 28, 8, 8, "#a8b0b8"), s.disc(x + 176, y + 28, 3, 3, "#9a7448"); for (let i = 0; i < 4; i += 1) wire(s, [[x + 134 + i * 14, y + 48], [x + 130 + i * 14, y + 58], [x + 138 + i * 14, y + 66]], ["#c8303a", "#e8c838", "#3ab870", "#3a8ad0"][i]!); },
  schema: (s, x, y) => { s.veil(x + 4, y + 4, 190, 72, "#04060c", 0.35), s.p(x, y, 190, 72, "#e8e6d4"), s.p(x, y, 190, 1, "#ffffff"); const ink = "#2a4a8a"; const r = rnd(8); for (let i = 0; i < 26; i += 1) { const [a, b] = [x + 8 + Math.floor(r() * 11) * 16, y + 8 + Math.floor(r() * 5) * 13]; const h = r() < 0.5; s.p(a, b, h ? 16 : 1, h ? 1 : 13, ink); if (r() < 0.3) s.ring(a + 6, b, 4, 4, ink); else if (r() < 0.4) for (let q = 0; q < 8; q += 1) s.dot(a + 3 + q, b + (q % 2 ? 2 : -2), ink); else if (r() < 0.5) s.p(a + 4, b - 3, 1, 7, ink), s.p(a + 7, b - 3, 1, 7, ink), s.p(a + 5, b, 2, 1, "#e8e6d4"); } s.p(x + 126, y + 52, 58, 15, "#f4f2e4"), s.p(x + 126, y + 52, 58, 1, ink), write(s, x + 130, y + 57, "RONDINE 6", ink); for (const [a, b] of [[3, 3], [186, 3], [3, 68], [186, 68]] as const) s.disc(x + a, y + b, 1, 1, "#d83a2a"); },
  calendario: (s, x, y) => { s.veil(x + 64, y + 4, 62, 70, "#04060c", 0.35), s.p(x + 60, y, 62, 70, "#f4f0e4"); for (let j = 0; j < 34; j += 1) for (let i = 0; i < 58; i += 1) s.dot(x + 62 + i, y + 2 + j, j < 20 - Math.abs(i - 30) * 0.4 && j > 8 ? tone("#6a8ab0", 0.2 - j * 0.01) : j < 22 ? tone("#8ac0e0", 0.3 - j * 0.02) : tone("#5a9a4a", (grain(i, j) - 0.5) * 0.3)); s.p(x + 60, y + 37, 62, 8, "#c8303a"), write(s, x + 80, y + 39, "MARZO", "#ffffff"); for (let i = 0; i < 31; i += 1) s.p(x + 64 + (i % 7) * 8, y + 48 + Math.floor(i / 7) * 4, 4, 2, i === 13 ? "#c8303a" : i % 7 === 6 ? "#d88a8a" : "#8a8678"); s.p(x + 90, y - 4, 2, 5, "#14161c"); },
  orologi: (s, x, y) => { [[24, "ROMA", 1.1], [90, "TOKYO", 3.4], [156, "NUUK", 5.2]].forEach(([a, n, h]) => { const [cx, cy] = [x + (a as number) + 8, y + 28]; s.disc(cx + 3, cy + 4, 24, 24, "#101218"), s.disc(cx, cy, 24, 24, "#3a3e48"), s.disc(cx, cy, 21, 21, "#f4f0e4"); for (let i = 0; i < 12; i += 1) s.p(cx + Math.cos(i * 0.5236) * 18, cy + Math.sin(i * 0.5236) * 18, i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#3a3630"); s.line(cx, cy, cx + Math.cos(h as number) * 10, cy + Math.sin(h as number) * 10, "#14161c", 2), s.line(cx, cy, cx + Math.cos(-0.6) * 16, cy + Math.sin(-0.6) * 16, "#14161c"), s.disc(cx, cy, 1, 1, "#d83a2a"); s.p(cx - 14, y + 58, 29, 9, "#d8b050"), write(s, cx - wordW(n as string) / 2, y + 60, n as string, "#3a2a10"); }); },
  foto: (s, x, y) => { const r = rnd(12); for (let i = 0; i < 9; i += 1) { const [a, b] = [x + 6 + (i % 5) * 38 + r() * 6, y + 2 + Math.floor(i / 5) * 36 + r() * 5]; s.veil(a + 3, b + 3, 30, 30, "#04060c", 0.35), s.p(a, b, 30, 30, "#f4f0e4"), s.p(a + 3, b + 3, 24, 19, ["#3a5a7a", "#7a4a3a", "#4a7a5a", "#6a4a7a", "#8a7a3a"][i % 5]!); const c = ["#e8752a", "#c8303a", "#e8e2d0", "#e8c838", "#8a929a"][(i * 3) % 5]!; s.box(a + 8, b + 9, 14, 10, c), s.disc(a + 12, b + 14, 2, 2, DARK), s.disc(a + 15, b, 1, 1, "#d83a2a"); } },
};

export const HUB_W = 480;
export const HUB_H = 270;
/** Dove si tocca: i lavori sul banco, e gli attrezzi. */
export type HubSpot = { id: string; x: number; y: number; w: number; h: number };
const BENCH = 178;
const jobX = (n: number, i: number) => (n > 4 ? 92 + i * 74 : 102 + i * 84);
export const hubSpots = (ids: string[]): HubSpot[] => ids.slice(0, 5).map((id, i) => ({ id, x: jobX(Math.min(5, ids.length), i), y: 160, w: ids.length > 4 ? 72 : 84, h: 70 }));
const hubs = new Map<string, Pix>();
export function drawHub(g: G, v: Pick<BenchView, "setup" | "tools" | "gear" | "sign" | "jobs" | "shelf"> & { hour?: number }, t: number) {
  const hour = Math.floor(v.hour ?? 20);
  const stars = [...v.shelf].filter((u) => u.fixed).sort((a, b) => b.value - a.value).slice(0, 2);
  const key = JSON.stringify([v.setup, v.tools, v.gear, v.sign, hour, v.jobs.map((j) => [j.unit.model, j.unit.shell, j.unit.tested]), stars.map((u) => u.id + u.shell)]);
  let s = hubs.get(key);
  const jobs = v.jobs.slice(0, 5);
  const jx = (i: number) => jobX(jobs.length, i);
  if (!s) {
    s = new Pix(HUB_W, HUB_H);
    const sky = skyAt(hour, "sereno");
    const day = 1 - sky.night;
    s.ambient(mix("#8a94c0", "#e8e8f0", day * 0.6), 0.6 + day * 0.18, "#b4a4b0", 0.54 + day * 0.14);
    // la parete
    s.plaster(0, 0, HUB_W, BENCH, "#6a8078", 0.035, 6), s.p(0, 0, HUB_W, 3, "#2a3238");
    walls[v.setup.muro]?.(s, 14, 46);
    sign(s, v.setup.insegna, v.sign, 14, 14, 200, null);
    // la mensola di destra, con i pezzi migliori
    for (let k = 0; k < 7; k += 1) s.veil(262, 100 + k, 206, 6, "#04060c", 0.09);
    s.wood(258, 94, 208, 6, "#8a5a34", { step: 6, seed: 9 }), s.p(258, 94, 208, 1, "#d8a468"), s.p(258, 100, 208, 1, "#2a1a10"); for (const x of [272, 446]) s.p(x, 100, 4, 12, "#6a727a"), s.p(x, 100, 1, 12, "#c8d0d6");
    if (!stars.length) { const bx = [[272, 40, "#b88a50"], [318, 28, "#a87a44"], [398, 46, "#c09058"]] as const; for (const [x, w, c] of bx) box(s, x, 94 - w * 0.6, w, w * 0.6, c), s.p(x + w / 2 - 3, 94 - w * 0.6, 6, w * 0.6, tone(c, 0.18)), write(s, x + 4, 94 - 9, "?", "#5a3a1a"); }
    // il ripiano degli strumenti
    s.p(0, 158, HUB_W, 21, "#241a14"); for (let i = 0; i < 8; i += 1) s.p(i * 60, 158, 3, 21, "#4a3424");
    const r = rnd(3); for (let i = 0; i < 34; i += 1) { const x = 6 + i * 14; if (r() < 0.24 || x % 60 < 6 || x % 60 > 48) continue; const h = 7 + r() * 9; box(s, x, 178 - h, 11, h, ["#8a5a34", "#3a5a7a", "#6a3a3a", "#5a6a4a", "#a8905a"][Math.floor(r() * 5)]!); }
    s.wood(0, 152, HUB_W, 6, "#9a683c", { step: 6, seed: 4 }), s.p(0, 152, HUB_W, 1, "#e0ac70"), s.p(0, 158, HUB_W, 2, "#1a100a");
    // il piano, con il tappetino
    s.wood(0, BENCH, HUB_W, 60, "#8a5c36", { step: 10, seed: 7 }), s.p(0, BENCH, HUB_W, 1, "#c89460");
    for (let i = 0; i < 40; i += 1) { const x = grain(i, 1) * 480, y = BENCH + 6 + grain(i, 2) * 48; s.veil(x, y, 3 + grain(i, 3) * 14, 1, "#2a1608", 0.4); }
    const mats: Record<string, [C, C]> = { verde: ["#1f5a46", "#3a8a6a"], blu: ["#2a4a7a", "#4a72b0"], sughero: ["#b08048", "#d8a868"], nero: ["#1e2128", "#4a505c"], rosa: ["#d87a94", "#f4b8c8"], giornale: ["#d8d0b8", "#8a8474"] };
    const [mc, ml] = mats[v.setup.tappeto] ?? mats.verde!;
    for (let j = 0; j < 48; j += 1) { const e = j * 0.55; s.p(96 - e, BENCH + 7 + j, 348 + e * 1.4, 1, v.setup.tappeto === "giornale" ? (j % 4 < 2 ? mc : tone(mc, -0.12)) : tone(mc, (j % 9 === 0 ? 0.12 : 0) + (j < 1 ? 0.3 : 0))); if (j % 9 !== 0) for (let i = 0; i < 24; i += 1) s.dot(96 - e + (i / 24) * (348 + e * 1.4), BENCH + 7 + j, tone(ml, -0.15)); }
    // il fronte, con i cassetti
    s.p(0, 238, HUB_W, 32, "#4a2e1a"), s.p(0, 238, HUB_W, 2, "#a8744a"), s.p(0, 240, HUB_W, 1, "#1a0e06");
    for (let i = 0; i < 4; i += 1) box(s, 6 + i * 119, 244, 111, 24, "#6a4428"), s.p(50 + i * 119, 254, 24, 4, "#d8b050"), s.p(50 + i * 119, 254, 24, 1, "#fff0b8"), s.p(50 + i * 119, 258, 24, 1, "#2a1a0a"), s.p(14 + i * 119, 248, 30, 7, "#e8e2d0"), write(s, 16 + i * 119, 249, ["VITI", "FILI", "BOH", "NO!"][i]!, "#3a3630");
    // le luci
    const warm = v.setup.lume === "tubo" ? "#e0ecff" : v.setup.lume === "verde" ? "#f0f0b0" : "#ffdca0";
    if (v.setup.lume === "tubo") s.lamp(310, 20, 460, warm, 0.8, 0.75), s.lamp(150, 210, 300, warm, 0.45, 0.6);
    else if (v.setup.lume === "nuda") s.lamp(60, 76, 330, warm, 0.95, 0.8), s.lamp(300, 220, 260, warm, 0.34);
    else s.lamp(62, 150, 230, warm, 0.95, 0.7), s.lamp(230, 215, 300, warm, 0.62, 0.55), s.lamp(360, 60, 180, "#ffd8a8", 0.42);
    if (day > 0.4) for (let j = 0; j < 90; j += 1) if (j % 11 < 7) s.shade(330 + j * 0.8, 6 + j, 74, 1, 1.35);
    stars.forEach((u, i) => gadget(s!, 266 + i * 98, 24, u.model, { shell: u.shell, sticker: u.sticker, gem: u.gem, mods: u.mods, led: u.led, on: false }));
    // gli attrezzi comprati, uno accanto all'altro
    for (const it of tools(v)) if (!(it.id in SHAKY)) TOOL_ART[it.id](s, it.x, it.y, -1);
    lamps[v.setup.lume]?.(s, 18, v.setup.lume === "braccio" || v.setup.lume === "verde" ? 214 : 0, 0);
    for (let k = 0; k < 4; k += 1) s.veil(452 + k, 231 + k * 0.5, 26, 3, "#04060c", 0.16);
    cups[v.setup.tazza]?.(s, 454, 233, 0);
    jobs.forEach((j, i) => { for (let k = 0; k < 5; k += 1) s!.veil(jx(i) + 6 + k, 227 + k, 84 - k * 2, 3, "#04060c", 0.14); gadget(s!, jx(i), 160, j.unit.model, { shell: j.unit.shell, on: false, sticker: j.unit.sticker, mods: j.unit.mods }); });
    s.develop(5);
    if (hubs.size > 5) hubs.clear();
    hubs.set(key, s);
  }
  s.begin();
  s.self = 0;
  for (const it of tools(v)) if (it.id in SHAKY) TOOL_ART[it.id](s, it.x, it.y, t);
  stars.forEach((u, i) => { if (u.fixed) gadget(s!, 266 + i * 98, 24, u.model, { shell: u.shell, sticker: u.sticker, gem: u.gem, mods: u.mods, led: u.led, on: true, t }); });
  friends[v.setup.amico]?.(s, 402, 152, t);
  sign(s, v.setup.insegna, v.sign, 14, 14, 200, t);
  // il vapore della tazza e la polvere nella luce
  if (v.setup.tazza !== "bibita") for (let q = 0; q < 5; q += 1) { const z = (t / 3200 + q / 5) % 1; s.fogDisc(461 + Math.sin(t / 700 + q * 2) * 3 * z, 212 - z * 26, 1 + z * 4, "#d8d8e0", (1 - z) * 0.3); }
  for (let q = 0; q < 14; q += 1) { const z = (t / 15000 + q * 0.13) % 1; s.beam(60 + ((q * 37) % 170) + Math.sin(t / 2200 + q) * 7, 210 - z * 90, "#ffe8b8", 0.3 * Math.sin(z * 3.14)); }
  const MARK: Record<string, string[]> = { ripara: ["#...#", "##.##", ".###.", "..#..", "..#..", "..#.."], dati: ["#####", "#.#.#", "###.#", "#...#", "#...#", "#####"], stima: [".###.", "#...#", "...#.", "..#..", ".....", "..#.."], rifai: ["..###", "..###", ".###.", ".#...", "##...", "#...."], sfida: ["#####", "#####", ".###.", "..#..", "..#..", ".###."] };
  jobs.forEach((j, i) => { const lit = Math.sin(t / 420 + i) > 0.2; const [x, y] = [jx(i) + 76, 157]; s!.g(x, y, 11, 12, j.week ? "#e8c040" : "#f4f0e4"), s!.g(x, y + 11, 11, 1, "#8a8474"); s!.self = 255; s!.art(x + 3, y + 3, MARK[j.week ? "sfida" : j.kind]!, { "#": lit ? "#c8303a" : "#3a3630" }); s!.self = 0; });
  s.flush(g);
}
const SHAKY: Partial<Record<Tool | Gear, true>> = { oscillo: true, termo: true, stazione: true, ultra: true };
function tools(v: Pick<BenchView, "tools" | "gear">): { id: Tool | Gear; x: number; y: number }[] {
  const out: { id: Tool | Gear; x: number; y: number }[] = [{ id: "tester", x: 52, y: 226 }];
  const has = (k: Tool | Gear) => (v.tools as string[]).includes(k) || (v.gear as string[]).includes(k);
  if (has("oscillo")) out.push({ id: "oscillo", x: 64, y: 152 });
  if (has("limite")) out.push({ id: "limite", x: 134, y: 152 });
  if (has("stazione")) out.push({ id: "stazione", x: 188, y: 152 });
  if (has("cassetti")) out.push({ id: "cassetti", x: 247, y: 152 });
  if (has("termo")) out.push({ id: "termo", x: 314, y: 152 });
  if (has("ultra")) out.push({ id: "ultra", x: 347, y: 152 });
  if (has("braccio")) out.push({ id: "braccio", x: 2, y: 236 });
  if (has("lampada")) out.push({ id: "lampada", x: 430, y: 152 });
  if (!has("cassetti")) out.push({ id: "mano", x: 254, y: 152 });
  return out;
}

// ------------------------------------------------------------------ le figurine degli attrezzi, degli arredi e dei ricambi
export const ICON_W = 72;
export const ICON_H = 62;
/** «tool:oscillo», «lume:verde», «tazza:robot», «amico:gatto», «muro:schema», «insegna:neon», «tappeto:blu», «part:chip». */
export function drawItem(g: G, k: string) {
  const [kind, id] = k.split(":") as [string, string];
  const wide = kind === "muro" || kind === "insegna";
  const s = new Pix(ICON_W, ICON_H);
  s.ambient("#ccd2e8", 0.72);
  s.plaster(0, 0, ICON_W, ICON_H, kind === "part" ? "#2c4a40" : "#46525c", 0.05, 3);
  if (kind === "part") {
    const [w, h] = PARTS[id as PartKind].size;
    const z = Math.max(1, Math.ceil(Math.max(w / 66, h / 54)));
    const q = new Pix(ICON_W * z, ICON_H * z);
    q.p(0, 0, q.w, q.h, "#2c4a40");
    drawPart(q, id as PartKind, q.w / 2, q.h / 2, { seed: 7, old: 2 });
    for (let y = 0; y < ICON_H; y += 1) for (let x = 0; x < ICON_W; x += 1) { let [r, gg, b] = [0, 0, 0]; for (let j = 0; j < z; j += 1) for (let i = 0; i < z; i += 1) { const c = q.a[(y * z + j) * q.w + x * z + i]!; (r += c >> 16), (gg += (c >> 8) & 255), (b += c & 255); } const n = z * z; s.dot(x, y, (Math.round(r / n) << 16) | (Math.round(gg / n) << 8) | Math.round(b / n)); }
  } else {
    if (!wide) s.wood(0, ICON_H - 9, ICON_W, 9, "#7a5030", { step: 9, seed: 2 }), s.p(0, ICON_H - 9, ICON_W, 1, "#c89460");
    const y = ICON_H - 6;
    if (kind === "tool") { const w: Partial<Record<string, number>> = { oscillo: 66, limite: 50, stazione: 58, termo: 30, ultra: 52, cassetti: 66, braccio: 38, lampada: 52, lente: 36, tester: 40, mano: 38 }; TOOL_ART[id as Tool](s, Math.round((ICON_W - (w[id] ?? 40)) / 2), y, 400); }
    else if (kind === "tappeto") { const m: Record<string, C> = { verde: "#1f5a46", blu: "#2a4a7a", sughero: "#b08048", nero: "#1e2128", rosa: "#d87a94", giornale: "#d8d0b8" }; for (let j = 0; j < 30; j += 1) s.p(12 - j * 0.3, 22 + j, 48 + j * 0.6, 1, tone(m[id]!, j % 6 === 0 ? 0.2 : (grain(j, 1) - 0.5) * 0.05)), j % 6 !== 0 && [0, 1, 2, 3, 4, 5].forEach((i) => s.dot(14 - j * 0.3 + i * (9 + j * 0.12), 22 + j, tone(m[id]!, 0.24))); }
    else if (kind === "lume") { if (id === "nuda") { s.p(35, 0, 1, 18, "#14161c"), s.p(32, 18, 7, 6, "#8a6420"), s.g(31, 24, 9, 12, "#fff4d0"), s.lamp(35, 30, 60, "#ffe0a0", 0.8); } else if (id === "tubo") box(s, 4, 20, 64, 7, "#c8d0d8"), s.g(7, 27, 58, 4, "#f0f8ff"), s.lamp(36, 34, 60, "#e0ecff", 0.7); else if (id === "braccio") { s.disc(30, y - 1, 11, 3, "#d83040"), s.line(30, y - 3, 22, 32, "#c8303a", 2), s.line(22, 32, 42, 14, "#c8303a", 2); for (let i = 0; i < 13; i += 1) s.p(38 - i * 0.2, 9 + i, 7 + i * 1.3, 1, tone("#d83040", 0.25 - i * 0.03)); s.g(36, 22, 22, 2, "#fff4d0"), s.lamp(48, 30, 50, "#ffe0a0", 0.7); } else lamps.verde!(s, 18, y, 0), s.lamp(36, 34, 50, "#fff0b0", 0.7); }
    else if (kind === "tazza") cups[id]?.(s, 26, y, 0);
    else if (kind === "amico") friends[id]?.(s, id === "gatto" ? 8 : 16, y, 0);
    else if (kind === "insegna") { sign(s, id, "Aperto", 0, 20, ICON_W, null); if (id === "neon") { s.live = false; const o = s.self; s.self = 255; write(s, 24, 28, "APERTO", "#ff5a9a"); s.p(15, 23, 42, 1, "#4ae0ff"), s.p(15, 38, 42, 1, "#4ae0ff"); s.self = o; } }
    else if (kind === "muro") { const q = new Pix(224, 80); q.p(0, 0, 224, 80, "#46525c"); walls[id]?.(q, 6, 4); for (let yy = 0; yy < 26; yy += 1) for (let x = 0; x < 72; x += 1) { let [r, gg, b] = [0, 0, 0]; for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const c = q.a[Math.min(79, yy * 3 + j) * 224 + Math.min(223, x * 3 + i)]!; (r += c >> 16), (gg += (c >> 8) & 255), (b += c & 255); } s.dot(x, 18 + yy, (Math.round(r / 9) << 16) | (Math.round(gg / 9) << 8) | Math.round(b / 9)); } }
  }
  s.lamp(18, 6, 90, "#ffeccc", 0.55);
  s.develop(3), s.out.set(s.base), s.flush(g);
}

// ------------------------------------------------------------------ la piazza
export const PIAZZA_H = 150;
const small = new Map<string, Uint32Array>();
/** Un apparecchio grande 32×24, ridotto a mano a mano che serve. */
function tiny(s: Pix, x: number, y: number, id: ModelId, look: Look) {
  const k = `${id}|${look.shell}|${look.gem}`;
  let a = small.get(k);
  if (!a) {
    const q = new Pix(96, 72);
    q.a.fill(0xff00ff), q.lr.fill(1), q.lg.fill(1), q.lb.fill(1);
    gadget(q, 0, 0, id, look);
    a = new Uint32Array(32 * 24);
    for (let j = 0; j < 24; j += 1) for (let i = 0; i < 32; i += 1) { let [r, gg, b, n] = [0, 0, 0, 0]; for (let v = 0; v < 3; v += 1) for (let u = 0; u < 3; u += 1) { const c = q.a[(j * 3 + v) * 96 + i * 3 + u]!; if (c !== 0xff00ff) (r += c >> 16), (gg += (c >> 8) & 255), (b += c & 255), (n += 1); } a[j * 32 + i] = n > 3 ? (Math.round(r / n) << 16) | (Math.round(gg / n) << 8) | Math.round(b / n) : 0xff00ff; }
    if (small.size > 80) small.clear();
    small.set(k, a);
  }
  for (let j = 0; j < 24; j += 1) for (let i = 0; i < 32; i += 1) { const c = a[j * 32 + i]!; if (c !== 0xff00ff) s.dot(x + i, y + j, c); }
}
const squares = new Map<string, Pix>();
const TOP = 92;
export const stallSpots = (ids: string[]): HubSpot[] => { const step = 480 / Math.max(2, Math.ceil(ids.length / 2)); return ids.map((id, i) => ({ id, x: Math.round(step * (i >> 1) + step / 2 - 43 + (i % 2) * 54), y: TOP - 24, w: 34, h: 30 })); };
/** Il tempo che fa, sopra la piazza: gocce che rimbalzano, fiocchi, banchi di nebbia che passano, foglie nel vento. */
function air(s: Pix, W: number, w: string, t: number) {
  const H = PIAZZA_H;
  const o = s.self;
  s.near = 255;
  if (w === "neve") {
    s.self = 255;
    for (let k = 0; k < 230; k += 1) { const big = k % 5 === 0; const y = (t / (30 + (k % 4) * 9) + grain(k, 1) * H) % H; const x = (grain(k, 2) * W + Math.sin(t / 900 + k) * 5 + W) % W; s.p(x, y, big ? 2 : 1, big ? 2 : 1, k % 3 ? "#f0f4ff" : "#c8d4ec"); }
  } else if (w === "pioggia" || w === "temporale") {
    const n = w === "temporale" ? 260 : 170;
    s.self = 255;
    for (let k = 0; k < n; k += 1) {
      const y = (t / 2.4 + grain(k, 1) * H * 3) % (H + 8), x = (grain(k, 2) * (W + 40) - y * 0.12 + W) % W;
      for (let j = 0; j < 5; j += 1) s.dot(x - j * 0.2, y - j, k % 3 ? "#8aa0bc" : "#b8cce4");
    }
    // i cerchietti dove cadono
    for (let k = 0; k < 46; k += 1) { const c = Math.floor(t / 420 + grain(k, 5) * 9), p = (t / 420 + grain(k, 5) * 9) % 1; const x = grain(k, c) * W, y = 124 + grain(c, k) * 24, q = Math.round(p * 4); if (p < 0.8) s.dot(x - q, y, "#c0d0e4"), s.dot(x + q, y, "#c0d0e4"), q && s.dot(x, y - 1, "#a0b4cc"); }
    if (w === "temporale" && t % 9000 < 130) s.veil(0, 0, W, H, "#e0eaff", 0.42);
  } else if (w === "nebbia") {
    for (let k = 0; k < 14; k += 1) {
      const y = 30 + k * 8, x = ((t / (70 + (k % 5) * 16) + grain(k, 3) * (W + 340)) % (W + 340)) - 290;
      for (let j = 0; j < 15; j += 1) { const a = Math.sin(((j + 0.5) / 15) * Math.PI); s.veil(x + (1 - a) * 90 + grain(j, k) * 26, y + j, 90 + a * 180 - grain(j, k, 2) * 40, 1, "#bcc4d2", 0.05 + a * 0.15); }
    }
  } else if (w === "vento") {
    for (let k = 0; k < 16; k += 1) { const x = ((t / (9 + (k % 4) * 3) + grain(k, 1) * (W + 60)) % (W + 60)) - 30, y = 58 + grain(k, 2) * 84 + Math.sin(t / 210 + k * 2) * 9; const c = ["#c8842a", "#a85a2a", "#8a9a3a", "#d8b04a"][k % 4]!; if (Math.floor(t / 140 + k) % 2) s.p(x, y, 3, 1, c), s.p(x + 1, y + 1, 1, 1, tone(c, -0.3)); else s.p(x, y, 2, 2, c); }
    for (let k = 0; k < 5; k += 1) { const x = ((t / 3.4 + grain(k, 7) * (W + 500)) % (W + 500)) - 90, y = 66 + grain(k, 8) * 70; for (let i = 0; i < 46; i += 1) if ((i + k) % 7) s.veil(x + i, y + Math.sin(i / 9) * 2, 1, 1, "#f0f4ff", 0.24); }
  } else if (w === "afa") {
    // l'aria trema sopra i sassi caldi
    for (let y = 104; y < 126; y += 3) { const d = Math.round(Math.sin(t / 260 + y) * 1.4); if (d) for (let x = 2; x < W - 2; x += 1) if (grain(x >> 4, y, Math.floor(t / 700)) > 0.6) s.out[y * W + x] = s.out[y * W + x + d]!; }
  }
  s.self = o;
}
/** Le bancarelle: una ogni due pezzi. */
export function drawPiazza(g: G, v: { city: string; hour: number; w: string; market: boolean; rows: { id: string; model: ModelId; shell: string; gem: Look["gem"]; sold: boolean }[] }, sel: string | null, t: number) {
  const town = townOf(v.city);
  const W = 480;
  const n = Math.max(2, Math.ceil(v.rows.length / 2));
  const step = W / n;
  const spots = stallSpots(v.rows.map((r) => r.id));
  const key = JSON.stringify([v.city, Math.floor(v.hour * 2), v.w, v.rows]);
  let s = squares.get(key);
  const sky = skyAt(v.hour, v.w);
  if (!s) {
    s = new Pix(W, PIAZZA_H);
    const r = rnd(hash(v.city));
    const snow = v.w === "neve", wet = v.w === "pioggia" || v.w === "temporale";
    s.self = 255;
    s.fade(0, 0, W, 34, sky.top, sky.mid, 9), s.fade(0, 34, W, 36, sky.mid, sky.low, 9);
    if (sky.night > 0.7) for (let i = 0; i < 60; i += 1) s.dot(r() * W, r() * 40, tone("#aab4e0", r() * 0.5));
    s.self = Math.round(120 * sky.night + 60);
    // le case della piazza
    let x = -6;
    while (x < W) {
      const w = 34 + Math.floor(r() * 34), h = 30 + Math.floor(r() * 26);
      const y = 76 - h;
      const c = (town.walls ?? ["#c8a888", "#b8b0a0", "#a89890", "#c89a80", "#98a0a8"])[Math.floor(r() * (town.walls?.length ?? 5))]!;
      s.self = 0;
      s.plaster(x, y, w, h, c, 0.05, x), s.p(x, y, w, 2, tone(c, 0.2)), s.p(x + w - 1, y, 1, h, tone(c, -0.4)), s.p(x - 1, y - 2, w + 2, 3, tone("#8a5a44", r() * 0.3 - 0.15));
      if (snow) for (let i = -1; i <= w; i += 1) { const q = 2 + Math.round(grain(i >> 2, x, 4) * 2); s.p(x + i, y - 2 - q, 1, q + 1, i === w || i < 0 ? "#c4d0e6" : "#eef3ff"); }
      for (let j = 6; j < h - 14; j += 12) for (let i = 5; i < w - 7; i += 10) { const lit = sky.night > 0.35 && r() < 0.45; if (lit) s.g(x + i, y + j, 5, 7, r() < 0.3 ? "#8ac8ff" : "#ffd88a", 230); else s.p(x + i, y + j, 5, 7, "#3a4658"), s.p(x + i, y + j, 5, 1, "#7a8aa0"); s.p(x + i - 1, y + j + 7, 7, 1, snow ? "#eef3ff" : tone(c, 0.3)); }
      s.p(x + 4, 66, w - 9, 10, "#2a2c36"), s.p(x + 4, 63, w - 9, 3, ["#b8403a", "#3a7a5a", "#3a5a9a", "#c89a3a"][Math.floor(r() * 4)]!);
      x += w + 1;
    }
    s.self = 0;
    // il selciato
    for (let y = 76; y < PIAZZA_H; y += 1) for (let i = 0; i < W; i += 1) { const k = (y - 70) / 14; const u = Math.floor((i - 240) / (4 + k * 2.4) + (Math.floor((y - 76) / (2 + k)) % 2) * 0.5), q = Math.floor((y - 76) / (2 + k)); s.dot(i, y, tone("#8a8478", (grain(u, q, 5) - 0.5) * 0.34 + ((y - 76) % Math.ceil(2 + k) === 0 ? -0.18 : 0) - (wet ? 0.24 : 0))); }
    s.p(0, 76, W, 1, "#5a564c");
    // la neve resta a chiazze, calpestata dove passa la gente; la pioggia lascia le pozzanghere, con il cielo dentro
    if (snow) for (let y = 77; y < PIAZZA_H; y += 1) for (let i = 0; i < W; i += 1) { const q = smooth(i / 26, y / 7, 1, 3) * 0.75 + grain(i, y, 6) * 0.25 - (y > 126 && y < 146 ? 0.2 : 0); if (q > 0.36) s.dot(i, y, tone("#e4ecfa", (q - 0.6) * 0.34 - 0.04)); }
    if (wet) for (let k = 0; k < 13; k += 1) { const x = r() * W, y = 122 + r() * 24, a = 12 + r() * 22, b = 1.4 + r() * 2.2; for (let j = -Math.ceil(b); j <= b; j += 1) { const q = Math.sqrt(Math.max(0, 1 - (j / b) ** 2)) * a; if (q < 1) continue; s.p(x - q, y + j, q * 2, 1, tone(mix(sky.low, "#5a6478", 0.45), j < 0 ? -0.2 : 0.06)); if (j === 0) s.p(x - q * 0.4, y, q * 0.7, 1, tone(sky.low, 0.24)); } }
    // due alberi e i fili con le lampadine
    for (const tx of [14, 452]) { s.p(tx, 34, 4, 46, "#5a4028"); for (let i = 0; i < 46; i += 1) { const a = r() * 6.28, q = r() * 18; s.disc(tx + 2 + Math.cos(a) * q, 26 + Math.sin(a) * q * 0.7, 4, 3, tone(snow && Math.sin(a) < 0.1 && i % 3 ? "#e8eefb" : "#4a7a3a", r() * 0.4 - 0.25)); } }
    // la nebbia mangia prima le case, poi i sassi in fondo
    if (v.w === "nebbia") for (let y = 0; y < 128; y += 1) s.veil(0, y, W, 1, tone(sky.low, 0.02), y < 76 ? 0.42 + (y / 76) * 0.34 : 0.7 * (1 - (y - 76) / 52));
    s.ambient(sky.light, sky.lightK * 0.86, mix(sky.light, "#ffdca8", sky.night * 0.4), sky.lightK * 0.8);
    // le bancarelle
    const cl = [["#c83a3a", "#f0e8d8"], ["#2a6a9a", "#f0e8d8"], ["#3a8a5a", "#f4ecc8"], ["#d8903a", "#f0e8d8"], ["#7a4a9a", "#f0e4f0"]] as const;
    for (let i = 0; i < n; i += 1) {
      const c = cl[(i + Math.floor(hash(v.city) % 5)) % 5]!;
      const cx = Math.round(step * i + step / 2);
      for (let k = 0; k < 6; k += 1) s.veil(cx - 46 + k, 120 + k, 96 - k * 2, 3, "#04060c", 0.12);
      s.p(cx - 42, 40, 2, 84, "#8a929a"), s.p(cx + 40, 40, 2, 84, "#6a727a");
      s.p(cx - 40, TOP - 26, 80, 26, "#2a2430"), s.veil(cx - 40, TOP - 26, 80, 12, "#000000", 0.3);
      for (let j = 0; j < 16; j += 1) { const e = j * 0.5; for (let q = 0; q < 84 + e * 2; q += 1) s.dot(cx - 42 - e + q, 38 + j, tone(Math.floor(((q - e) / (84 + 0.01)) * 11) % 2 ? c[1] : c[0], 0.2 - j * 0.03)); }
      for (let q = 0; q < 11; q += 1) s.disc(cx - 45 + q * 9, 55, 4, 3, q % 2 ? c[1] : c[0]);
      if (snow) for (let q = -44; q < 44; q += 1) { const h = 3 + Math.round(smooth(q / 9, i, 1, 8) * 4); s.p(cx + q, 39 - h + (Math.abs(q) > 41 ? 2 : 0), 1, h, "#eef3ff"), s.dot(cx + q, 39, "#b8c6e0"); }
      // il tavolo con la tovaglia che scende
      s.p(cx - 44, TOP, 88, 5, tone(c[1], -0.1)), s.p(cx - 44, TOP, 88, 1, "#ffffff");
      for (let q = 0; q < 88; q += 1) s.p(cx - 44 + q, TOP + 5, 1, 24 + (q % 8 < 4 ? 1 : 0), tone(c[0], -0.16 + Math.sin(q / 3.2) * 0.12));
      s.p(cx - 16, TOP + 12, 32, 10, "#f4f0e4"), write(s, cx - 13, TOP + 14, ["USATO", "RADIO", "VARIE", "TUTTO", "RARO"][i % 5]!, "#3a3630");
      s.lamp(cx, 70, 70, "#ffd8a0", 0.35 + sky.night * 0.75);
    }
    v.rows.forEach((q, i) => { if (!q.sold) for (let k = 0; k < 2; k += 1) s!.veil(spots[i]!.x + 3, TOP - 1 + k, 28, 2, "#04060c", 0.3); if (!q.sold) tiny(s!, spots[i]!.x, TOP - 23, q.model, { shell: q.shell, gem: q.gem }); });
    s.develop(5);
    if (squares.size > 4) squares.clear();
    squares.set(key, s);
  }
  s.begin();
  // i fili di lampadine
  for (let i = 0; i < W; i += 1) { const k = (i % 120) / 120; const y = 26 + Math.sin(k * Math.PI) * 9; s.p(i, y, 1, 1, "#1c1e26"); if (i % 15 === 7) { const lit = sky.night > 0.3; const c = ["#ffe08a", "#ff9a6a", "#8ae0ff", "#b0ff9a"][Math.floor(i / 15) % 4]!; (lit ? s.g : s.p)(i - 1, y + 1, 2, 3, c); if (lit) for (let q = -5; q <= 5; q += 1) for (let z = -5; z <= 5; z += 1) { const d = Math.hypot(q, z) / 5.5; if (d < 1) s.beam(i + q, y + 2 + z, c, (1 - d) * 0.3); } } }
  const f = Math.floor(t / 130);
  // chi vende, dietro il banco: si vede dalla cintola in su
  for (let i = 0; i < n; i += 1) { const cx = Math.round(step * i + step / 2); person(s, cx, TOP + 5, null, { pose: Math.floor(t / 2600 + i) % 3 ? "stand" : "talk", frame: f, dir: i % 2 ? -1 : 1, seed: hash(`${v.city}.${i}`) % 97, kit: i % 2 ? { hat: "cap" } : {} }); }
  // il banco torna davanti a chi vende
  for (let i = 0; i < n; i += 1) { const cx = Math.round(step * i + step / 2); for (let y = TOP; y < TOP + 9; y += 1) for (let x = cx - 14; x < cx + 20; x += 1) if (x >= 0 && x < W) s.out[y * W + x] = s.base[y * W + x]!; }
  for (const q of spots) { const i = v.rows.findIndex((r) => r.id === q.id); if (v.rows[i]!.sold) continue; for (let y = TOP - 23; y < TOP + 1; y += 1) for (let x = Math.max(0, q.x); x < Math.min(W, q.x + 32); x += 1) s.out[y * W + x] = s.base[y * W + x]!; if (q.id === sel) { const z = Math.round(Math.sin(t / 250) + 1); for (const [a, b, d, e] of [[-2 - z, -26 - z, 8, 1], [-2 - z, -26 - z, 1, 8], [27 + z, -26 - z, 8, 1], [34 + z, -26 - z, 1, 8]] as const) s.g(q.x + a, TOP + b, d, e, "#ffd84a"); } }
  // la gente che passa, guarda, si ferma
  const crowd = v.market ? 11 : 5;
  const walk: { x: number; y: number; draw: () => void }[] = [];
  for (let i = 0; i < crowd; i += 1) {
    const back = i % 2 === 1;
    const lap = (t / (52 + ((i * 7) % 5) * 11) + i * 151 + (i % 3) * 40) % (W + 260);
    const stop = lap % 170 > 118; // ogni tanto ci si ferma a guardare
    const x0 = Math.floor(lap / 170) * 170 + Math.min(118, lap % 170);
    const x = back ? W + 60 - x0 * 1.1 : x0 * 1.1 - 60;
    const y = 128 + (i % 4) * 5;
    const seed = (i * 31 + Math.floor((t / 60 + i * 97) / (W + 260)) * 13 + hash(v.city)) % 97;
    walk.push({ x, y, draw: () => (under(s!, x, y), person(s!, x, y, null, { pose: stop ? (i % 3 === 0 ? "phone" : "stand") : "walk", frame: f + i, dir: back ? -1 : 1, seed, depth: 255, kit: v.w === "pioggia" || v.w === "temporale" ? { umbrella: ["#c8303a", "#3a5ab0", "#e8c838"][i % 3]! } : i % 4 === 0 ? { bag: "#c89a5a" } : {} }), i === 2 && dog(s!, x + (back ? -14 : 14), y, f, back ? -1 : 1)) });
  }
  for (const q of walk.sort((a, b) => a.y - b.y)) if (q.x > -20 && q.x < W + 20) q.draw();
  air(s, W, v.w, t);
  s.flush(g);
}

// ------------------------------------------------------------------ chi aspetta
export const QUEUE_H = 130;
const waitX = (n: number, i: number) => Math.round(150 + i * Math.min(78, 330 / Math.max(1, n)));
export const queueSpots = (ids: string[]): HubSpot[] => ids.map((id, i) => ({ id, x: waitX(ids.length, i) - 18, y: 62, w: Math.round(Math.min(78, 330 / ids.length)) - 4, h: 58 }));
const waits = new Map<string, Pix>();
/** La bottega dalla parte dei clienti: la porta, la vetrina con il tempo che fa, e la fila con le cose rotte in mano. */
export function drawQueue(g: G, v: { hour: number; w: string; sign: string; rows: { id: string; model: ModelId; face: { id: string; sex: "m" | "f" }; new?: boolean }[] }, sel: string | null, t: number) {
  const W = 480;
  const F = 116;
  const px = (i: number) => waitX(v.rows.length, i);
  const sky = skyAt(v.hour, v.w);
  const key = JSON.stringify([Math.floor(v.hour * 2), v.w, v.sign]);
  let s = waits.get(key);
  if (!s) {
    s = new Pix(W, QUEUE_H);
    const night = sky.night;
    s.plaster(0, 0, W, 92, "#7a8a6e", 0.04, 4), s.p(0, 0, W, 3, "#2e3428");
    for (let i = 0; i < W; i += 12) s.p(i, 62, 11, 38, i % 24 ? "#6a4a30" : "#70502f"), s.p(i, 62, 1, 38, "#a07a50"), s.p(i + 11, 62, 1, 38, "#2e1e12");
    s.p(0, 60, W, 3, "#8a6440"), s.p(0, 60, W, 1, "#c8a070"), s.p(0, 98, W, 3, "#3a2618");
    // la vetrina: fuori, la strada e il tempo che fa
    s.box(286, 10, 180, 50, "#5a4028", 0.3), s.self = 255;
    s.fade(290, 13, 172, 30, sky.top, sky.low, 7);
    const r = rnd(21);
    for (let x = 290; x < 462;) { const w = 14 + Math.floor(r() * 16), h = 10 + Math.floor(r() * 18); s.p(x, 57 - h, Math.min(w, 462 - x), h, tone("#4a5268", -night * 0.35)); for (let q = 3; q < h - 3; q += 5) for (let i = 2; i < Math.min(w, 462 - x) - 3; i += 5) if (r() < 0.5) s.p(x + i, 57 - h + q, 2, 3, night > 0.35 ? "#ffd88a" : "#8a94a8"); x += w + 1; }
    if (v.w === "pioggia" || v.w === "temporale") for (let i = 0; i < 90; i += 1) { const [a, b] = [290 + r() * 170, 13 + r() * 40]; s.p(a, b, 1, 3, "#a8c0d8"); }
    if (v.w === "neve") for (let i = 0; i < 80; i += 1) s.dot(290 + r() * 170, 13 + r() * 44, "#f0f4ff");
    if (v.w === "neve") for (let i = 290; i < 462; i += 1) { const h = 2 + Math.round(smooth(i / 14, 2, 1, 5) * 4); s.p(i, 57 - h, 1, h, "#eef3ff"); }
    if (v.w === "nebbia") for (let j = 0; j < 40; j += 1) s.veil(290, 17 + j, 172, 1, "#b8c0cc", 0.12 + (j / 40) * 0.6);
    for (let i = 0; i < 26; i += 1) s.veil(300 + i, 14 + i * 1.6, 18, 2, "#ffffff", 0.1), s.veil(386 + i, 14 + i * 1.6, 9, 2, "#ffffff", 0.1);
    s.self = 0;
    s.p(375, 12, 3, 46, "#5a4028"), s.p(286, 57, 180, 3, "#8a6440"), s.p(286, 57, 180, 1, "#d8b080");
    write(s, 291 + Math.max(0, Math.round((170 - wordW(v.sign.toUpperCase())) / 2)), 18, v.sign.toUpperCase(), night > 0.5 ? "#ffe0a0" : "#f4ecd8");
    // la porta
    s.box(224, 12, 50, 88, "#4a3220", 0.3), s.self = 200, s.fade(229, 17, 40, 48, sky.mid, sky.low, 5), s.self = 0, s.p(229, 40, 40, 2, "#4a3220"), s.p(248, 17, 2, 48, "#4a3220"), s.disc(266, 70, 2, 2, "#e8c060"), s.p(229, 72, 40, 22, "#5a3e28"), s.p(229, 72, 40, 1, "#8a6440"); s.p(236, 24, 27, 9, "#f4f0e4"), write(s, 238, 26, "APERTO", "#3a8a4a");
    // lo scaffale dei ritiri, a sinistra
    s.p(96, 8, 118, 50, "#3a281a"); for (const y of [30, 56]) s.wood(96, y, 118, 3, "#8a5a34", { step: 3, seed: y }), s.p(96, y, 118, 1, "#d8a468");
    const c = ["#b8403a", "#d8a03a", "#3a7a9a", "#5a8a4a", "#8a5a9a", "#c8c0b0"];
    for (const y of [30, 56]) for (let x = 99; x < 206;) { const w = 9 + Math.floor(r() * 12), h = 7 + Math.floor(r() * 12); box(s, x, y - h, w, h, c[Math.floor(r() * 6)]!), s.p(x + 2, y - h + 3, 5, 3, "#f4f0e4"), (x += w + 2 + Math.floor(r() * 4)); }
    // il pavimento a scacchi
    for (let y = 101; y < QUEUE_H; y += 1) for (let i = 0; i < W; i += 1) { const k = 1 + (y - 101) / 20; const a = Math.floor((i - 240) / (15 * k)), b = Math.floor((y - 101) / (5 * k)); s.dot(i, y, tone((a + b) % 2 ? "#b0a890" : "#6a4a3a", (grain(i, y, 3) - 0.5) * 0.06)); }
    // il banco, davanti a sinistra
    for (let k = 0; k < 5; k += 1) s.veil(0, 121 + k, 104 - k, 1, "#04060c", 0.2);
    s.p(0, 76, 96, 46, "#5a3a22"); for (let i = 4; i < 92; i += 22) box(s, i, 84, 19, 32, "#6e482c"); s.wood(0, 72, 102, 6, "#a87444", { step: 6, seed: 3 }), s.p(0, 72, 102, 1, "#e8bc80"), s.p(0, 78, 102, 1, "#24140a");
    s.disc(78, 71, 7, 2, "#8a6420"), s.disc(78, 68, 6, 4, "#e8c050"), s.disc(78, 64, 1, 1, "#fff0b0"), s.dot(75, 66, "#ffffff");
    box(s, 8, 46, 34, 26, "#3a7a6a"), s.p(12, 50, 26, 8, "#0a140c"), s.p(12, 61, 26, 8, "#d8d4c4"); for (let i = 0; i < 6; i += 1) s.p(14 + i * 4, 62, 3, 2, "#6a665a"), s.p(14 + i * 4, 65, 3, 2, "#6a665a"); s.self = 255, write(s, 15, 52, "0.00", "#5affb0"), s.self = 0;
    s.ambient(mix("#b0acc0", "#f0ecd8", 1 - night), 0.62 + (1 - night) * 0.18, "#c0a898", 0.66);
    s.p(168, 0, 1, 8, "#14161c"); for (let i = 0; i < 8; i += 1) s.p(168 - i * 1.4, 8 + i, 1 + i * 2.8, 1, tone("#c8303a", 0.2 - i * 0.04)); s.g(159, 16, 19, 2, "#fff0c8");
    s.lamp(168, 26, 190, "#ffe0a8", 0.75, 0.8), s.lamp(376, 60, 150, sky.light, 0.5 * (1 - night)), s.lamp(40, 30, 120, "#ffe0a8", 0.4);
    s.develop(5);
    if (waits.size > 4) waits.clear();
    waits.set(key, s);
  }
  s.begin();
  const f = Math.floor(t / 130);
  glow(s, t);
  v.rows.forEach((r, i) => {
    const [x, y] = [px(i), F + (i % 2) * 4];
    const on = r.id === sel;
    under(s!, x, y), person(s!, x, y, { face: r.face }, { pose: Math.floor(t / 3100 + i * 1.7) % 5 === 0 ? "phone" : Math.floor(t / 2300 + i) % 4 === 0 ? "talk" : "stand", frame: f + i, dir: -1, depth: 255 });
    for (let k = 0; k < 3; k += 1) s!.veil(x + 8 + k, y - 1 + k, 34 - k * 2, 1, "#04060c", 0.3);
    s!.box(x + 9, y - 6, 32, 6, "#a87a48", 0.3), s!.p(x + 23, y - 6, 4, 6, "#d8c8a0");
    tiny(s!, x + 9, y - 30, r.model, {});
    if (on) { const z = Math.round(Math.sin(t / 250) + 1); s!.g(x - 3, y - 40 - z, 7, 2, "#ffd84a"), s!.g(x - 2, y - 38 - z, 5, 1, "#ffd84a"), s!.g(x - 1, y - 37 - z, 3, 1, "#ffd84a"), s!.g(x, y - 36 - z, 1, 1, "#ffd84a"); }
  });
  s.flush(g);
}
const glow = (s: Pix, t: number) => { const k = Math.sin(t / 700) * 1.4; s.disc(168, 17, 1, 1, "#ffffff"); for (let j = 0; j < 26; j += 1) for (let i = -j * 0.5; i < j * 0.5; i += 1) if ((i + j) % 2 === 0) s.beam(168 + i + k * 0.2, 19 + j, "#ffe8b8", 0.1 * (1 - j / 26)); };
