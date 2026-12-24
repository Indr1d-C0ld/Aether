// L'appostamento: un palazzo di notte visto dal parabrezza. Dodici finestre, e dietro ognuna una stanza sua con chi ci vive;
// quello che succede lo decide shared/agency-play.ts, qui si dipinge. La finestra scelta si guarda anche da vicino.
import type { StreetSet } from "../../shared/agency.ts";
import { STAKE, windowAt, type StakeEvent } from "../../shared/agency-play.ts";
import type { Face } from "../../shared/crowd.ts";
import type { Pose } from "./figure.ts";
import { person } from "./folk-art.ts";
import { grain, hash, mix, Pix, rnd, skyAt, tone, type C } from "./pix.ts";
import { falling } from "./street-art.ts";
import { townOf } from "./towns-art.ts";

export const STAKE_W = 480;
export const STAKE_H = 270;
/** Una stanza vista da fuori. */
export const WIN_W = 64;
export const WIN_H = 44;
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const winBox = (w: number) => { const { col, row } = windowAt(w); return { x: 60 + col * 99, y: 24 + row * 62, w: WIN_W, h: WIN_H }; };

// ------------------------------------------------------------------ le stanze
const WALL: [C, C][] = [["#b87a52", "#8c5436"], ["#7a9a78", "#557454"], ["#c89a5a", "#9a7038"], ["#8a7ab0", "#645488"], ["#b86a6a", "#8a4848"], ["#6a92a8", "#486a80"], ["#c0ac80", "#948058"], ["#a87a98", "#7c5470"]];
const FOOT = 49;
type Room = { s: Pix; pic: [number, number]; cur: C };
function makeRoom(seed: number): Room {
  const s = new Pix(WIN_W, WIN_H);
  const r = rnd(seed);
  const [c, d] = WALL[Math.floor(r() * WALL.length)]!;
  const cur = ["#c83a4a", "#e8d8b0", "#3a6a9a", "#d8a040", "#6a9a5a", "#e0a0b0"][Math.floor(r() * 6)]!;
  s.p(0, 0, WIN_W, WIN_H, c);
  const pat = Math.floor(r() * 4);
  for (let y = 0; y < WIN_H; y += 1) for (let x = 0; x < WIN_W; x += 1) if (pat === 0 ? x % 8 < 2 : pat === 1 ? (x + y) % 8 === 0 || (x - y + 64) % 8 === 0 : pat === 2 ? x % 7 === 3 && y % 6 === (Math.floor(x / 7) % 2) * 3 : false) s.dot(x, y, d);
  s.p(0, 0, WIN_W, 2, tone(c, -0.35));
  // un quadro, che si può staccare
  const px = 12 + Math.floor(r() * 5);
  s.p(px + 1, 9, 15, 12, tone(c, -0.45)), s.p(px, 8, 15, 12, "#7a5028"), s.p(px, 8, 15, 1, "#c89858"), s.p(px + 2, 10, 11, 8, ["#5a8ab0", "#c8a058", "#6a9a6a"][Math.floor(r() * 3)]!), s.p(px + 2, 15, 11, 3, ["#3a6a4a", "#8a5a34", "#4a6a90"][Math.floor(r() * 3)]!), s.disc(px + 9, 12, 1, 1, "#fff0b0");
  // il mobile di fondo: libri, piatti, o un armadio
  const k = Math.floor(r() * 3);
  const mx = 44;
  if (k === 0) { s.p(mx, 12, 18, 32, "#6a4428"); for (let j = 0; j < 4; j += 1) { s.p(mx + 1, 14 + j * 8, 16, 7, "#2e1c12"); for (let x = mx + 1; x < mx + 16; ) { const w = 1 + Math.floor(r() * 2); const h = 4 + Math.floor(r() * 3); s.p(x, 21 + j * 8 - h, w, h, ["#8c2f3a", "#2f4a7c", "#2f6a50", "#b07a34", "#a8a090", "#5a4a80"][Math.floor(r() * 6)]!); x += w; } } }
  else if (k === 1) { s.p(mx, 20, 18, 24, "#8a5c38"), s.p(mx, 20, 18, 1, "#c89060"), s.p(mx + 1, 23, 7, 19, "#a06c42"), s.p(mx + 10, 23, 7, 19, "#a06c42"), s.dot(mx + 7, 32, "#f0d070"), s.dot(mx + 10, 32, "#f0d070"), s.disc(mx + 5, 17, 3, 3, "#5a8a9a"), s.p(mx + 11, 12, 4, 8, "#b04a3a"), s.disc(mx + 13, 10, 3, 3, "#5a9a4a"); }
  else { s.p(mx - 1, 10, 19, 34, "#4a3a30"), s.p(mx + 1, 13, 15, 31, "#7a5a40"), s.p(mx + 8, 13, 1, 31, "#3a2a20"), s.dot(mx + 6, 28, "#e8d8a0"), s.dot(mx + 10, 28, "#e8d8a0"); }
  // la lampada, e la sua luce
  const lx = 34;
  s.p(lx, 0, 1, 5, "#1a1622"), s.p(lx - 5, 5, 11, 1, "#f8f0d0"), s.p(lx - 4, 4, 9, 1, "#d8c890"), s.p(lx - 3, 3, 7, 1, "#b8a068");
  s.self = 255, s.p(lx - 4, 6, 9, 1, "#fffbe8"), s.self = 0;
  s.ambient("#ffe0a8", 0.72, "#ffd090", 0.6), s.lamp(lx, 9, 34, "#ffe8b0", 0.5, 1);
  s.develop(6);
  return { s, pic: [px, 8], cur };
}
const rooms = new Map<number, Room>();
const roomOf = (seed: number) => { let q = rooms.get(seed); if (!q) { if (rooms.size > 40) rooms.clear(); rooms.set(seed, (q = makeRoom(seed))); } return q; };

type Act = { s: Pix; t: number; /** da quanto dura, in secondi */ a: number; who: Face | null; seed: number; pic: [number, number] };
const one = (q: Act, x: number, pose: Pose, dir = 1, fr = 0, dy = 0, who: Face | null = q.who, seed = q.seed) => person(q.s, x, FOOT + dy, who ? { face: who } : null, { pose, dir, frame: fr, seed, depth: 255 });
const table = (s: Pix, x: number, w: number, y = 34, c: C = "#8a5c36") => { s.p(x, y, w, 3, c), s.p(x, y, w, 1, tone(c, 0.35)), s.p(x, y + 3, w, 7, tone(c, -0.35)); };
const puff = (s: Pix, x: number, y: number, t: number, c: C, k = 0.5, n = 3) => { for (let i = 0; i < n; i += 1) { const z = (t / 900 + i / n) % 1; s.fogDisc(x + Math.sin(z * 6 + i) * 2, y - z * 14, 1.5 + z * 2.5, c, k * (1 - z)); } };
const note = (s: Pix, x: number, y: number, c: C) => { s.p(x, y, 1, 5, c), s.p(x - 2, y + 4, 3, 2, c), s.p(x + 1, y, 2, 1, c), s.dot(x + 2, y + 1, c); };
export const ACTS: Record<string, (q: Act) => void> = {
  legge: (q) => {
    // ogni tanto gira pagina, e intanto dondola un piede
    const { s, t } = q; const z = (t % 3200) / 420;
    one(q, 26, "read", 1, 0, t % 6400 < 3200 ? 0 : 1);
    if (z < 1) { const a = Math.PI * z; s.line(34, 28, 34 - Math.cos(a) * 6, 28 - Math.sin(a) * 6, "#fffbe8", 2); }
  },
  telefona: (q) => {
    // parla, si gira, ascolta: il filo del telefono lo segue
    const { s, t } = q; const k = Math.floor(t / 1300) % 3;
    one(q, 26 + (k === 1 ? 2 : 0), "phone", k === 2 ? -1 : 1);
    s.box(48, 26, 8, 9, "#c83a4a", 0.3), s.p(50, 28, 4, 4, "#f0e8d8"), s.sag(k === 2 ? 31 : k === 1 ? 25 : 23, 31, 49, 33, 5 + Math.sin(t / 340) * 2, "#1a1622");
    if (k !== 2) for (let i = 0; i < 2; i += 1) if ((t / 300 + i) % 3 < 2) s.p(40 + i * 3, 15 - i * 2, 1, 3 + i, "#fff0c0");
  },
  balla: (q) => { const f = Math.floor(q.t / 260); one(q, 26 + [0, 3, 0, -3][f % 4]!, "talk", f % 8 < 4 ? 1 : -1, f, f % 2 ? 1 : 0); note(q.s, 44 + Math.sin(q.t / 300) * 2, 12 - ((q.t / 90) % 8) + 6, "#ffd23d"), note(q.s, 10 - Math.sin(q.t / 260) * 2, 18 - ((q.t / 70) % 9) + 4, "#ff8ac0"); },
  annaffia: (q) => { const { s, t } = q; one(q, 22, "stand"); s.p(48, 34, 9, 8, "#b85a38"), s.p(47, 33, 11, 2, "#d87a50"); for (const [a, b] of [[46, 24], [52, 20], [57, 25], [49, 27]] as const) s.line(52, 33, a, b, "#4aa858", 2); s.box(30, 24, 7, 6, "#4a8ab0", 0.3), s.line(36, 27, 43, 23, "#4a8ab0", 2); for (let i = 0; i < 4; i += 1) s.dot(44 + i, 24 + ((t / 50 + i * 4) % 10), "#a8e0ff"); },
  cucina: (q) => { const { s, t } = q; one(q, 24, "talk", 1, Math.floor(t / 240)); s.box(36, 34, 26, 10, "#c8ccd4", 0.3); const y = 30 + (Math.sin(t / 200) > 0.7 ? -3 : 0); s.p(40, y, 13, 4, "#2a2c38"), s.p(33, y + 1, 7, 1, "#5a4030"), s.p(41, y - 1, 11, 1, "#f0c040"); for (let i = 0; i < 5; i += 1) s.g(42 + i * 2, 33, 1, 1 + ((t / 90 + i) % 2), "#4a9aff"); puff(s, 47, 28, t, "#ffffff", 0.5); },
  stira: (q) => { const { s, t } = q; one(q, 24, "talk"); s.p(28, 33, 32, 2, "#c8d0dc"), s.p(28, 33, 32, 1, "#ffffff"), s.line(36, 35, 50, 44, "#8a92a0", 1), s.line(50, 35, 36, 44, "#8a92a0", 1), s.p(38, 31, 18, 3, "#e87a9a"); const x = 40 + Math.sin(t / 420) * 7; s.p(x, 28, 8, 4, "#4a90c8"), s.p(x + 1, 26, 6, 1, "#1a1622"), s.p(x, 31, 9, 1, "#e8ecf4"); puff(s, x + 4, 28, t, "#ffffff", 0.45); },
  tv: (q) => { const { s, t } = q; one(q, 20, "chair", 1, 0, -2); s.box(42, 22, 18, 15, "#4a3428", 0.3); s.g(44, 24, 11, 10, ["#8ad4ff", "#c0e8ff", "#6aa8e0", "#a0f0d0"][Math.floor(t / 340) % 4]!); s.g(46 + ((t / 180) % 6), 28, 3, 5, "#2a4a7a"), s.p(57, 25, 1, 1, "#ffd23d"), s.p(44, 37, 14, 7, "#6a4830"), s.line(48, 22, 44, 14, "#8a92a0"), s.line(51, 22, 56, 14, "#8a92a0"); s.fog((x, y) => { const d = Math.hypot(x - 48, y - 28); return d < 44 ? 0.24 * (1 - d / 44) * (0.7 + Math.sin(t / 170) * 0.3) : 0; }, "#8ad4ff"); },
  chitarra: (q) => { one(q, 28, "guitar", 1, Math.floor(q.t / 220)); note(q.s, 48, 20 - ((q.t / 100) % 9), "#8affc0"); },
  ginnastica: (q) => { const f = Math.abs(Math.sin(q.t / 420)); one(q, 28, "stand", 1, 0, Math.round(f * 7)); const y = Math.round(24 + f * 6 - (1 - f) * 12); for (const a of [16, 38]) q.s.box(a, y, 5, 7, "#3a3e4a", 0.3); q.s.p(20, y + 3, 19, 1, "#c8d0dc"); },
  guarda: (q) => { const l = Math.floor(q.t / 2100) % 2; one(q, 34 - l * 3, "cup", l ? 1 : -1, Math.floor(q.t / 500)); puff(q.s, l ? 40 : 25, 24, q.t, "#ffffff", 0.55, 2); },
  // ---- quello che non farebbe davanti a tutti
  nasconde: (q) => {
    const { s, t, pic: [x, y] } = q;
    s.p(x, y, 15, 12, "#15121c"), s.p(x + 1, y + 1, 13, 10, "#2a222c"), s.p(x + 2, y + 4, 8, 6, "#c8a040"), s.p(x + 2, y + 4, 8, 1, "#fff0a0");
    const k = (Math.sin(t / 500) + 1) / 2;
    one(q, x + 24 - k * 3, "talk", -1, k > 0.5 ? 0 : 2);
    s.line(x + 15, y + 1, x + 21, y + 16, "#7a5028", 3), s.p(x + 13 - k * 5, y + 5, 6, 4, "#e8d8b0"), s.p(x + 13 - k * 5, y + 5, 6, 1, "#ffffff");
  },
  conta: (q) => { const { s, t } = q; one(q, 24, "talk", 1, Math.floor(t / 160)); table(s, 30, 32); for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3 - (i === 2 ? 1 : 0); j += 1) s.p(38 + i * 8, 32 - j * 2, 7, 2, "#4aa868"), s.p(38 + i * 8, 32 - j * 2, 7, 1, "#a0e8b0"), s.dot(41 + i * 8, 33 - j * 2, "#e8f8e0"); const f = (t / 220) % 1; s.p(31 + f * 9, 28 - Math.sin(f * 3.1) * 6, 6, 3, "#6ac888"), s.p(31 + f * 9, 28 - Math.sin(f * 3.1) * 6, 6, 1, "#d0ffd8"); },
  scrive: (q) => { const { s, t } = q; one(q, 24, "talk", 1, 1); table(s, 28, 34); s.p(38, 30, 14, 4, "#f4efe0"), s.p(38, 30, 14, 1, "#ffffff"); const n = Math.floor(t / 130) % 11; s.p(39, 32, n, 1, "#2a4a9a"); s.line(39 + n, 31, 43 + n, 23, "#1a1622", 1), s.p(55, 24, 5, 1, "#4a9a6a"), s.p(54, 25, 7, 3, "#4aa870"), s.p(57, 28, 1, 6, "#c8a050"), s.g(55, 28, 5, 1, "#fff8d8"); s.fog((x, y) => { const d = Math.hypot(x - 50, (y - 31) * 1.4); return d < 18 ? 0.3 * (1 - d / 18) : 0; }, "#fff0b0"); },
  telefona2: (q) => { const { s, t } = q; const look = Math.floor(t / 900) % 3 === 0; one(q, 30, "phone", look ? -1 : 1); s.fog(() => 0.4, "#140e22"); s.p(20, 26, 2, 2, "#ff4a5a"), s.g(20, 26, 2, 2, Math.sin(t / 200) > 0 ? "#ff6a6a" : "#7a1a24"); for (const [x, w] of [[0, 17], [47, 17]] as const) for (let i = 0; i < w; i += 1) s.p(x + i, 0, 1, WIN_H, tone("#5a3040", (i % 4) * 0.08 - 0.1)); },
  segnala: (q) => { const { s, t } = q; one(q, 30, "camera"); s.fog(() => 0.5, "#0c0c1c"); const on = [1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0][Math.floor(t / 170) % 16]; s.disc(42, 21, 3, 3, "#3a3e4a"); if (on) { s.g(40, 19, 5, 5, "#ffffff"); for (let y = 0; y < WIN_H; y += 1) for (let x = 0; x < WIN_W; x += 1) { const d = Math.hypot(x - 42, y - 21); if (d < 26) s.beam(x, y, "#fff4c0", 0.8 * (1 - d / 26)); } } },
  pacco: (q) => { const { s, t } = q; one(q, 22, "talk", 1, Math.floor(t / 300)); table(s, 28, 34); s.box(38, 21, 18, 13, "#b8894e", 0.3), s.p(46, 21, 2, 13, "#e8d8a8"), s.p(38, 27, 18, 1, "#e8d8a8"), s.line(44, 20, 47, 17, "#e8d8a8"), s.line(50, 20, 47, 17, "#e8d8a8"), s.p(40, 30, 5, 3, "#f4f0e0"), s.p(41, 31, 3, 1, "#c83a4a"); },
  attrezzi: (q) => { const { s, t } = q; one(q, 20, "talk", 1, Math.floor(t / 420)); table(s, 27, 35, 33, "#5a6470"); s.line(32, 32, 43, 28, "#8a929e", 2), s.line(43, 28, 45, 30, "#8a929e", 2), s.box(46, 27, 6, 5, "#e0483a", 0.3), s.p(52, 28, 6, 2, "#c8d0dc"), s.p(47, 31, 3, 3, "#1a1622"), s.line(33, 28, 38, 24, "#e8c040", 2), s.p(38, 22, 3, 3, "#8a929e"); const g = Math.floor(t / 260) % 5; s.dot([36, 43, 56, 39, 50][g]!, [30, 28, 28, 22, 27][g]!, "#ffffff"); },
  ospite: (q) => { const { s, t } = q; s.p(42, 6, 18, 38, "#ffe8b0"), s.p(42, 6, 18, 1, "#7a5028"), s.p(41, 6, 2, 38, "#7a5028"), s.p(59, 6, 2, 38, "#7a5028"); one(q, 21, "talk", 1, Math.floor(t / 300)); one(q, 45, q.a < 1 ? "stand" : "talk", -1, Math.floor(t / 340) + 2, 0, null, q.seed + 31); },
  valigia: (q) => { const { s, t } = q; const k = Math.floor(t / 620) % 2; one(q, 18 + k * 2, "talk", 1, k * 2); s.p(27, 36, 36, 8, "#7a90b8"), s.p(27, 36, 36, 1, "#b0c4e8"); s.box(33, 28, 24, 9, "#8a4a2c", 0.3), s.p(33, 15, 24, 13, "#6a3820"), s.p(35, 17, 20, 9, "#d8b890"), s.p(35, 28, 20, 3, ["#c83a4a", "#4a8ab0"][k]!), s.p(39, 27, 8, 2, "#f0f0f0"), s.p(33, 28, 24, 1, "#e8c070"); if (k) s.p(27, 23, 7, 5, "#e8d060"); },
  brucia: (q) => { const { s, t } = q; one(q, 22, "talk", 1, 0); s.p(38, 34, 18, 4, "#c8d0dc"), s.p(38, 34, 18, 1, "#ffffff"), s.p(40, 38, 14, 6, "#8a92a0"); s.p(40, 25, 7, 6, "#f0e8d0"), s.p(41, 27, 5, 1, "#6a6678"); for (let i = 0; i < 9; i += 1) { const h = 4 + ((hash(`${i}${Math.floor(t / 90)}`) % 100) / 100) * 9; s.g(40 + i, 33 - h, 1, h, i % 3 === 1 ? "#fff0a0" : "#ff8a2a"); } puff(s, 45, 20, t, "#4a4656", 0.6, 4); for (let y = 0; y < WIN_H; y += 1) for (let x = 0; x < WIN_W; x += 1) { const d = Math.hypot(x - 44, y - 28); if (d < 30) s.beam(x, y, "#ff9040", 0.22 * (1 - d / 30) * (0.8 + Math.sin(t / 80) * 0.2)); } },
  fiori: (q) => { const { s, t } = q; one(q, 22, "carry", 1, 0); const y = Math.round(Math.sin(t / 700)); for (let i = 0; i < 10; i += 1) s.p(33 - Math.floor(i / 4) + 0, 34 - i + y, 6 + i * 0.7, 1, i % 3 ? "#f0e4f0" : "#d0c0dc"); for (const [a, b, c] of [[30, 20, "#ff5a7a"], [35, 17, "#ffffff"], [40, 20, "#ff8ab0"], [33, 23, "#e03a5a"], [38, 24, "#ffd0e0"], [43, 24, "#ff5a7a"], [36, 21, "#ffd23d"]] as const) s.disc(a, b + y, 2, 2, c), s.dot(a, b + y, tone(c, -0.3)); s.line(29, 24 + y, 26, 20 + y, "#4aa858"), s.line(44, 21 + y, 48, 17 + y, "#4aa858"); },
  abbraccio: (q) => { const { s, t } = q; const b = Math.sin(t / 800) > 0 ? 1 : 0; one(q, 27, "talk", 1, 1, b); one(q, 35, "talk", -1, 1, b, null, q.seed + 47); const z = (t / 1600) % 1; const [x, y] = [31 + Math.sin(z * 6) * 2, 12 - z * 8]; s.p(x - 3, y, 3, 2, "#ff5a7a"), s.p(x + 1, y, 3, 2, "#ff5a7a"), s.p(x - 3, y + 2, 7, 1, "#ff5a7a"), s.p(x - 2, y + 3, 5, 1, "#e03a5a"), s.p(x - 1, y + 4, 3, 1, "#e03a5a"), s.dot(x, y + 5, "#e03a5a"); },
};
/** Che cosa c'è in una foto, a parole. */
export const ACT_NAME: Record<string, string> = {
  legge: "legge in piedi", telefona: "telefona", balla: "balla, e nessuno guarda", annaffia: "annaffia una pianta", cucina: "cucina qualcosa", stira: "stira", tv: "guarda la televisione", chitarra: "suona la chitarra", ginnastica: "fa ginnastica", guarda: "guarda fuori, con una tazza in mano",
  nasconde: "nasconde qualcosa dietro un quadro", conta: "conta dei soldi", scrive: "scrive, con la lampada bassa", telefona2: "telefona al buio, a bassa voce", segnala: "fa segnali con una torcia", pacco: "lega un pacco", attrezzi: "prepara degli attrezzi", ospite: "fa entrare qualcuno",
  valigia: "riempie una valigia", brucia: "brucia dei fogli", fiori: "ha in mano dei fiori", abbraccio: "abbraccia qualcuno",
};

export type StakeView = { street: StreetSet; seed: number; win: number; face: Face; events: StakeEvent[] };
/** Una finestra: la stanza, chi c'è, i vetri. `s` è di 64×44. */
export function paintWindow(s: Pix, v: StakeView, w: number, sec: number, t: number) {
  const z = hash(`${v.seed}finestra${w}`);
  const ev = v.events.find((e) => e.w === w && sec >= e.a && sec < e.b);
  const next = v.events.some((e) => e.w === w && sec >= e.a - 1.6 && sec < e.b + 1.2);
  const lit = Boolean(ev) || next || z % 5 < 2;
  const R = roomOf(z);
  if (!lit) {
    s.base.fill(0x141828), s.begin();
    for (let y = 0; y < WIN_H; y += 1) for (let x = 0; x < WIN_W; x += 1) { const k = (x + y * 1.3) % 46; s.p(x, y, 1, 1, k < 7 ? "#232a44" : k > 12 && k < 15 ? "#1e2440" : y < 14 ? "#1a2036" : "#121624"); }
    for (const [x, q] of [[0, 1], [WIN_W - 9, -1]] as const) for (let i = 0; i < 9; i += 1) s.p(x + i, 0, 1, WIN_H, mix(R.cur, "#10121e", 0.78 + ((i * q + 9) % 3) * 0.05));
  } else {
    s.base.set(R.s.base), s.lr.set(R.s.lr), s.lg.set(R.s.lg), s.lb.set(R.s.lb);
    s.begin();
    if (ev) {
      const q: Act = { s, t: t + z % 5000, a: sec - ev.a, who: w === v.win ? v.face : null, seed: z % 97, pic: R.pic };
      ACTS[ev.k]?.(q);
    }
    for (const [x, q] of [[0, 1], [WIN_W - 7, -1]] as const) for (let i = 0; i < 7; i += 1) s.p(x + i, 0, 1, WIN_H, tone(R.cur, -0.18 + ((i * q + 9) % 3) * 0.09));
    s.p(0, 0, WIN_W, 2, tone(R.cur, -0.3));
  }
  // i vetri: la croce del telaio e un riflesso
  s.p(31, 0, 2, WIN_H, "#e8dfc8"), s.p(33, 0, 1, WIN_H, "#6a6250"), s.p(0, 13, WIN_W, 1, "#e8dfc8"), s.p(0, 14, WIN_W, 1, "#7a7260");
  for (let i = 0; i < 9; i += 1) s.beam(6 + i, 11 - i, "#c0d0ff", 0.3), s.beam(8 + i, 11 - i, "#c0d0ff", 0.2);
}

// ------------------------------------------------------------------ la facciata e la macchina
type Made = { key: string; s: Pix };
let made: Made | null = null;
const cells = Array.from({ length: STAKE.cols * STAKE.rows }, () => new Pix(WIN_W, WIN_H));
export const lens = new Pix(WIN_W, WIN_H);
const BRICK: Record<string, C> = { haus: "#8a6a58", brick: "#8a4434", terra: "#a8683c", gable: "#6a4a3c", med: "#b08058", panel: "#7a8088", tower: "#5a6478", asia: "#8a7a68", sand: "#b89a6a", trop: "#5a8a7a", deco: "#a88a78", modern: "#6a7078" };
function facade(v: StakeView): Pix {
  const s = new Pix(STAKE_W, STAKE_H);
  const sky = skyAt(v.street.hour, v.street.weather);
  const style = townOf(v.street.city).styles[hash(v.street.city) % townOf(v.street.city).styles.length]!;
  const c = BRICK[style] ?? "#8a6a58";
  const r = rnd(v.seed);
  s.self = 254, s.fade(0, 0, STAKE_W, 220, sky.top, sky.low, 8);
  for (let i = 0; i < 40; i += 1) { const [x, y] = [grain(i, 3) * 480, grain(i, 4) * 120]; if (!sky.grey) s.dot(x, y, i % 4 ? "#5c6498" : "#e8ecff"); }
  s.self = 0;
  // i vicini: due muri bui ai lati
  s.p(0, 34, 40, 190, "#2a2c3c"), s.p(444, 18, 36, 206, "#262838"); for (let j = 0; j < 9; j += 1) for (const [x, k] of [[8, 0], [24, 1], [456, 2]] as const) { const on = grain(j, k, 7) > 0.72; s.g(x, 44 + j * 19, 9, 12, on ? "#e8b860" : "#161a28", on ? 200 : 60); }
  // la facciata
  if (["brick", "gable", "terra"].includes(style)) s.bricks(40, 8, 404, 214, c, { bw: 9, bh: 4, vary: 0.13, seed: v.seed % 99 });
  else s.plaster(40, 8, 404, 214, c, 0.05, 6);
  for (let i = 0; i < 26; i += 1) { const [x, y, w] = [44 + r() * 380, 20 + r() * 180, 6 + r() * 22]; for (let j = 0; j < 7; j += 1) s.veil(x + j, y + j * 2, w - j, 2, tone(c, r() < 0.5 ? -0.3 : 0.12), 0.24); }
  s.p(36, 4, 412, 6, tone(c, 0.12)), s.p(36, 4, 412, 1, tone(c, 0.45)), s.p(36, 10, 412, 2, tone(c, -0.5)); for (let x = 40; x < 444; x += 8) s.p(x, 7, 4, 3, tone(c, -0.3));
  for (const y of [76, 138, 200]) s.p(40, y, 404, 4, tone(c, 0.16)), s.p(40, y, 404, 1, tone(c, 0.42)), s.p(40, y + 4, 404, 2, tone(c, -0.48));
  // le grondaie, i fili, un condizionatore
  for (const x of [43, 437]) s.tube(x, 10, 4, 212, "#5a6470"), [40, 100, 160].forEach((y) => s.p(x - 1, y, 6, 2, "#8a929e"));
  for (let w = 0; w < 12; w += 1) {
    const { x, y } = winBox(w);
    s.p(x - 5, y - 6, WIN_W + 10, 5, tone(c, 0.26)), s.p(x - 5, y - 6, WIN_W + 10, 1, tone(c, 0.55)), s.p(x - 5, y - 1, WIN_W + 10, 1, tone(c, -0.5));
    s.p(x - 3, y - 1, WIN_W + 6, WIN_H + 3, "#3a3028"), s.p(x - 3, y - 1, 1, WIN_H + 3, "#8a7a64"), s.p(x - 6, y + WIN_H + 1, WIN_W + 12, 3, tone(c, 0.36)), s.p(x - 6, y + WIN_H + 1, WIN_W + 12, 1, tone(c, 0.7)), s.p(x - 5, y + WIN_H + 4, WIN_W + 10, 1, tone(c, -0.55));
    const k = Math.floor(r() * 5);
    if (k === 0) for (let i = 0; i < 7; i += 1) s.p(x + 4 + i * 8, y + WIN_H - 3, 6, 4, "#b05a38"), s.disc(x + 7 + i * 8, y + WIN_H - 5, 3, 2, i % 2 ? "#4a9a4a" : "#3a7a3a"), s.dot(x + 6 + i * 8, y + WIN_H - 6, ["#ff5a7a", "#ffd23d", "#ffffff"][i % 3]!);
    if (k === 1) { s.box(x + 68, y + 28, 16, 13, "#c0c6ce", 0.3), s.disc(x + 74, y + 34, 4, 4, "#6a727e"), s.ring(x + 74, y + 34, 2, 2, "#a8b0ba"); for (let j = 0; j < 10; j += 1) s.veil(x + 70, y + 42 + j, 5, 1, "#2a2018", 0.3); }
    if (k === 2) { s.line(x + 70, y + 8, x + 86, y + 6, "#8a929e"); for (let i = 0; i < 3; i += 1) s.p(x + 71 + i * 5, y + 8, 4, 7 + (i % 2) * 3, ["#e8e4d8", "#c83a4a", "#4a7ab0"][i]!); }
  }
  // la notte, e la luce che esce dalle finestre
  s.ambient(mix(sky.light, "#a8a0c8", 0.5), 0.72, "#a898c0", 0.62);
  for (let w = 0; w < 12; w += 1) { const { x, y } = winBox(w); s.lamp(x + 32, y + 24, 54, "#ffd090", 0.42, 0.8); }
  s.lamp(20, 214, 90, "#ffc870", 0.7), s.lamp(462, 210, 90, "#ffc870", 0.7);
  // la strada e il marciapiede davanti
  s.p(0, 208, STAKE_W, 62, "#3a3c4a"), s.p(0, 208, STAKE_W, 2, "#8a8c98"), s.p(0, 210, STAKE_W, 1, "#1c1c26");
  for (const x of [20, 462]) s.p(x - 1, 96, 3, 114, "#2a2c38"), s.p(x - 5, 90, 11, 7, "#3a3c4a"), s.g(x - 4, 92, 9, 5, "#fff0c0");
  inside(s);
  // dentro: il verde degli strumenti, l'ambra del lampione
  s.lamp(98, 240, 66, "#8af0d0", 0.55, 0.6), s.lamp(230, 244, 60, "#a0ffd0", 0.4, 0.7), s.lamp(350, 206, 96, "#ffd8a0", 0.8, 0.5);
  s.develop(6);
  return s;
}
/** Il cruscotto, il volante, il montante, quello che ci si porta per una sera lunga. */
function inside(s: Pix) {
  const D = 212;
  s.depth = 200;
  for (let x = 0; x < STAKE_W; x += 1) { const y = D + 5 - Math.round(Math.sin((x / STAKE_W) * Math.PI) * 6); s.p(x, y, 1, STAKE_H - y, "#2a2230"), s.dot(x, y, "#6a5a70"), s.dot(x, y + 1, "#4a3e52"); }
  for (let i = 0; i < 700; i += 1) s.dot(grain(i, 1) * 480, 220 + grain(i, 2) * 50, i % 2 ? "#332a3a" : "#221b28");
  // la radio e gli strumenti
  s.box(196, 236, 74, 26, "#15121c", 0.3), s.g(202, 240, 40, 9, "#1c4a34"), s.g(202, 247, 40, 1, "#4affa0"); for (let i = 0; i < 10; i += 1) s.g(204 + i * 4, 242, 1, i % 5 === 0 ? 5 : 3, "#8affc0"); s.g(224, 240, 1, 9, "#ff5a4a"); for (const x of [251, 262]) s.disc(x, 246, 4, 4, "#8a7a60"), s.disc(x, 246, 3, 3, "#c8b890"), s.dot(x, 243, "#1a1622"); for (let i = 0; i < 6; i += 1) s.p(202 + i * 11, 254, 8, 4, "#3a3444"), s.p(202 + i * 11, 254, 8, 1, "#6a6078");
  s.disc(74, 238, 19, 14, "#0e0c14"), s.disc(122, 238, 19, 14, "#0e0c14"); for (const [x, a] of [[74, -2.4], [122, -2.2]] as const) { for (let i = 0; i < 11; i += 1) { const q = 2.4 + (i / 10) * 4.5; s.g(x + Math.cos(q) * 15, 239 + Math.sin(q) * 10, 1, 1, i > 8 ? "#ff5a4a" : "#8ae0c0"); } s.line(x, 239, x + Math.cos(a) * 11, 239 + Math.sin(a) * 8, "#ff6a4a"); }
  // il volante
  for (let i = 0; i < 260; i += 1) { const a = Math.PI + (i / 259) * Math.PI; for (let k = 0; k < 7; k += 1) s.dot(98 + Math.cos(a) * (62 - k), 274 + Math.sin(a) * (50 - k), k === 0 ? "#6a5a50" : k < 3 ? "#3a2e2c" : "#1c1618"); }
  s.p(92, 252, 12, 18, "#1c1618"), s.disc(98, 268, 14, 10, "#2a2220"), s.disc(98, 268, 5, 4, "#c8a050");
  // sul cruscotto: la tazza, la macchina con il teleobiettivo, un panino, il taccuino
  s.box(316, 202, 15, 18, "#f0ece0", 0.25), s.p(316, 208, 15, 5, "#c83a4a"), s.p(315, 200, 17, 3, "#e8e4d8"), s.p(317, 201, 13, 1, "#5a3018");
  s.box(352, 198, 34, 20, "#1c1a22", 0.35), s.p(352, 203, 34, 2, "#8a8478"), s.p(360, 194, 13, 5, "#2a2830"), s.p(376, 195, 6, 3, "#c8c4b8"), s.disc(380, 208, 10, 9, "#0c0b10"), s.disc(383, 208, 9, 8, "#2a2830"), s.disc(385, 208, 6, 6, "#1c3a5a"), s.disc(384, 206, 2, 2, "#8ac8f0"), s.p(355, 206, 5, 2, "#c83a4a"); s.sag(353, 199, 318, 226, 12, "#5a4030");
  s.p(414, 212, 34, 5, "#e8e0c8"), s.p(414, 212, 34, 1, "#ffffff"), s.p(414, 217, 34, 1, "#a89c80"), s.p(414, 211, 34, 2, "#c83a4a"); s.line(424, 210, 444, 206, "#f0c040", 2), s.dot(445, 205, "#1a1622");
  s.disc(286, 217, 14, 4, "#d89a50"), s.disc(286, 214, 13, 4, "#e8b468"), s.p(275, 216, 23, 2, "#6aa84a"), s.p(277, 217, 20, 1, "#e0584a"); for (let i = 0; i < 6; i += 1) s.dot(278 + i * 3, 212 + (i % 2), "#fff0c8");
  // il montante e il tettuccio
  for (let y = 0; y < 216; y += 1) { const w = 9 - y * 0.026; s.p(0, y, w, 1, "#1c1822"), s.dot(w, y, "#4a4252"), s.p(STAKE_W - w, y, w, 1, "#1c1822"), s.dot(STAKE_W - w - 1, y, "#4a4252"); }
  s.p(0, 0, STAKE_W, 3, "#1c1822"), s.p(0, 3, STAKE_W, 1, "#4a4252");
  s.depth = 0;
}
const boxOf = (s: Pix, x: number, y: number, c: C) => { s.self = 255; for (const [a, b, dx, dy] of [[x - 5, y - 5, 1, 1], [x + WIN_W + 4, y - 5, -1, 1], [x - 5, y + WIN_H + 4, 1, -1], [x + WIN_W + 4, y + WIN_H + 4, -1, -1]] as const) for (let i = 0; i < 12; i += 1) s.dot(a + i * dx, b, c), s.dot(a + i * dx, b + dy, c), i < 9 && (s.dot(a, b + i * dy, c), s.dot(a + dx, b + i * dy, c)); s.self = 0; };
export function drawStake(g: G, v: StakeView, q: { sec: number; pick: number | null; /** quando è partito l'ultimo scatto */ snap: number }, t: number) {
  const key = `${v.seed}|${v.street.city}|${v.street.weather}`;
  if (made?.key !== key) made = { key, s: facade(v) };
  const { s } = made;
  s.begin();
  for (let w = 0; w < cells.length; w += 1) {
    const c = cells[w]!;
    paintWindow(c, v, w, q.sec, t);
    const { x, y } = winBox(w);
    for (let j = 0; j < WIN_H; j += 1) s.out.set(c.out.subarray(j * WIN_W, (j + 1) * WIN_W), (y + j) * STAKE_W + x);
  }
  // l'albero di fronte si muove appena, un gatto passa sul cornicione
  { const x = ((t / 42) % 900) - 60; if (x > 40 && x < 440) { const y = 137; s.p(x, y - 5, 9, 4, "#15121c"), s.p(x + 8, y - 8, 4, 4, "#15121c"), s.dot(x + 8, y - 9, "#15121c"), s.dot(x + 11, y - 9, "#15121c"), s.line(x, y - 5, x - 4, y - 9 + Math.sin(t / 200) * 2, "#15121c"); const f = Math.floor(t / 130) % 2; s.p(x + 1 + f, y - 1, 1, 2, "#15121c"), s.p(x + 7 - f, y - 1, 1, 2, "#15121c"), s.dot(x + 10, y - 7, "#c8f060"); } }
  if (q.pick !== null) { const { x, y } = winBox(q.pick); boxOf(s, x, y, "#ffd23d"); }
  s.near = 199;
  falling(s, STAKE_W, v.street.weather, t, true);
  // le gocce sul vetro, e il tergicristallo
  if (v.street.weather === "pioggia" || v.street.weather === "temporale") { const wipe = (t % 2600) / 2600; for (let i = 0; i < 90; i += 1) { const [x, y0] = [12 + grain(i, 11) * 456, grain(i, 12) * 200]; const age = (t / 2600 + grain(i, 13)) % 1; if (age < 0.14) continue; const y = y0 + age * age * 14; s.beam(x, y, "#c8dcff", 0.55), s.beam(x, y + 1, "#c8dcff", 0.3), s.beam(x + 1, y, "#ffffff", 0.2); } const a = Math.PI + 0.25 + (wipe < 0.4 ? Math.sin((wipe / 0.4) * Math.PI) : 0) * 2.4; for (let k = 0; k < 170; k += 1) { const [x, y] = [250 + Math.cos(a) * k, 216 + Math.sin(a) * k * 0.95]; if (y > 6) s.dot(x, y, k > 60 ? "#0e0c14" : "#3a3a46"), s.dot(x + 1, y, "#0e0c14"); } }
  s.near = 255;
  // il fumo del caffè, il pino profumato allo specchietto
  for (let i = 0; i < 4; i += 1) { const z = (t / 2600 + i / 4) % 1; s.fogDisc(323 + Math.sin(z * 7 + i) * 3, 199 - z * 26, 2 + z * 4, "#d8dcf0", 0.28 * (1 - z)); }
  const w = Math.sin(t / 1300) * 2;
  s.p(214, 0, 52, 13, "#15121c"), s.p(216, 2, 48, 9, "#2a3450"), s.p(218, 3, 20, 2, "#5a6a98"), s.line(238, 13, 238 + w, 24, "#e8e4d8"); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) s.p(238 + w - j - i * 0.6, 24 + i * 4 + j, 1 + j * 2 + i, 1, i % 2 ? "#3a9a5a" : "#2f8048"); s.p(237 + w, 40, 3, 3, "#7a5030");
  if (t - q.snap < 160) s.fog(() => 0.75 * (1 - (t - q.snap) / 160), "#ffffff");
  s.flush(g);
}
/** La finestra scelta, da vicino. */
export function drawLens(g: G, v: StakeView, w: number, sec: number, t: number, snap: number) {
  paintWindow(lens, v, w, sec, t);
  if (t - snap < 160) lens.fog(() => 0.8 * (1 - (t - snap) / 160), "#ffffff");
  // l'obiettivo: gli angoli scuri
  lens.fog((x, y) => { const d = Math.hypot((x - 31.5) / 36, (y - 21.5) / 26); return d > 0.86 ? Math.min(0.9, (d - 0.86) * 4) : 0; }, "#05060b");
  lens.flush(g);
}
