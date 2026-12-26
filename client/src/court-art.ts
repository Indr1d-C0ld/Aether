// Il tribunale, disegnato: il corridoio con le porte e la bacheca, l'aula (quattro architetture, le finestre sulla città vera, chi
// giudica, i sette della giuria, chi testimonia, chi ti affianca), le reazioni, e le icone di atti, toni, preparativi e vestiti.
import type { Face } from "../../shared/crowd.ts";
import { DOC_KINDS, LAWYER_IDS, PREP_IDS, SUIT_IDS, TONE_IDS, type DocKind, type HearingView, type JudgeId, type JurorView, type LawyerId, type PrepId, type SuitId, type Tone } from "../../shared/court.ts";
import { sculpt } from "./blob.ts";
import { closeUp, under, type Kit } from "./folk-art.ts";
import { town } from "./onair-art.ts";
import { bayer, grain, hash, mix, Pix, rnd, skyAt, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const AULA_W = 480;
export const AULA_H = 212;
const F = 150;
export type AulaView = { seed: number; hour: number; sky: string; judge: JudgeId; witness: Face | null; fallen: boolean; jury: { face: Face; mood: JurorView["mood"] }[]; lawyer: LawyerId; suit: SuitId; accused: Face | null; closing: boolean; calls: number };
export type AulaFx = { k: "rotto" | "sbagliato" | "tono" | "vinta" | "persa"; at: number; tone?: Tone } | null;
export const aulaOf = (h: HearingView): AulaView => ({ seed: h.seed, hour: h.hour, sky: h.sky, judge: h.judge, witness: h.stand?.who.face ?? null, fallen: h.stand?.done === "crollato", jury: h.jury.map((j) => ({ face: j.who.face, mood: j.mood })), lawyer: h.lawyer, suit: h.suit, accused: h.accused.id ? h.accused.face : null, closing: Boolean(h.closing), calls: h.calls });
export const AULA_SPOTS = { testimone: { x: 34, y: 96, w: 74, h: 78 }, giudice: { x: 184, y: 62, w: 112, h: 76 }, giuria: { x: 334, y: 80, w: 142, h: 96 }, fascicolo: { x: 122, y: 142, w: 96, h: 68 } } as const;
export type AulaSpot = keyof typeof AULA_SPOTS;
const coat = (id: SuitId): Kit => ({ coat: ({ solito: null, felpa: "felpa", maglione: "maglione", grigio: "grigio", papillon: "papillon", gessato: "gessato", spilla: "spilla", cappotto: "trench" } as const)[id] });
const jurorAt = (i: number) => (i < 4 ? { x: 352 + i * 34, y: 141 } : { x: 369 + (i - 4) * 34, y: 168 });
export const TONE_C: Record<Tone, C> = { logica: "#7ad0ff", cuore: "#ff8aa8", ironia: "#ffd23d", regole: "#b8a0ff" };

// ------------------------------------------------------------------ le pareti
type Style = { wood: C; rail: C; floor: C; alt: C; back: (s: Pix) => void; warm: C };
const arch = (s: Pix, x: number, y: number, w: number, h: number, sky: ReturnType<typeof skyAt>, seed: number, frame: C, round: boolean) => {
  town(s, x, y, w, h, sky, seed);
  if (round) for (let i = 0; i < w; i += 1) { const k = (i + 0.5) / w * 2 - 1; const cut = Math.round((1 - Math.sqrt(1 - k * k)) * (w / 2)); s.p(x + i, y, 1, cut, frame); if (cut) s.p(x + i, y + cut, 1, 1, tone(frame, -0.35)); }
  s.box(x - 4, y, 4, h, frame, 0.28), s.box(x + w, y, 4, h, frame, 0.28), s.box(x - 7, y + h, w + 14, 5, tone(frame, 0.1), 0.3), s.p(x - 7, y + h + 5, w + 14, 2, tone(frame, -0.5));
  s.p(x - 4, y - 3, w + 8, 3, frame), s.p(x - 4, y - 3, w + 8, 1, tone(frame, 0.3));
  s.p(x + (w >> 1) - 1, y, 2, h, frame), s.p(x + (w >> 1), y, 1, h, tone(frame, -0.3)); for (let j = y + 18; j < y + h - 4; j += 20) s.p(x, j, w, 2, frame), s.p(x, j + 1, w, 1, tone(frame, -0.3));
};
const curtain = (s: Pix, x: number, y: number, w: number, h: number, c: C) => { for (let i = 0; i < w; i += 1) { const k = Math.sin(i * 1.15) * 0.22; s.p(x + i, y, 1, h - Math.round(Math.abs(Math.sin(i * 0.55)) * 3), tone(c, k)); } s.p(x - 1, y + Math.round(h * 0.62), w + 2, 3, "#d8a840"), s.p(x - 1, y + Math.round(h * 0.62), w + 2, 1, "#ffe8a0"); };
const column = (s: Pix, x: number, c: C) => { s.cyl(x, 14, 14, F - 24, c, 0.3); for (let i = 2; i < 13; i += 3) s.p(x + i, 20, 1, F - 34, tone(c, -0.2)); s.box(x - 3, 8, 20, 7, tone(c, 0.12), 0.25), s.p(x - 5, 5, 24, 3, tone(c, 0.2)), s.box(x - 3, F - 12, 20, 7, tone(c, 0.05), 0.25), s.box(x - 5, F - 5, 24, 5, c, 0.25); };
const STYLES: Style[] = [
  { // marmo e velluto
    wood: "#6a3a26", rail: "#d8a840", floor: "#c8bcac", alt: "#7a6a68", warm: "#ffe8c0",
    back: (s) => { s.plaster(0, 0, AULA_W, F, "#b8aca4", 0.05, 3); for (let y = 0; y < F; y += 22) for (let x = (y / 22) % 2 ? -20 : 0; x < AULA_W; x += 40) s.p(x, y, 40, 1, "#9a8e88"), s.p(x, y, 1, 22, "#a0948c"), s.p(x + 1, y + 1, 38, 1, "#ccc2ba"); const r = rnd(9); for (let k = 0; k < 26; k += 1) { let [x, y] = [r() * AULA_W, r() * F]; for (let i = 0; i < 22; i += 1) s.veil(x, y, 1, 1, "#7a6a74", 0.35), (x += r() * 2.4 - 0.8), (y += r() * 2 - 0.6); } s.p(0, 0, AULA_W, 5, "#e0d6cc"), s.p(0, 5, AULA_W, 2, "#8a7e78"); for (const x of [106, 160, 306, 324]) if (x !== 324) column(s, x, "#d0c6bc"); },
  },
  { // noce
    wood: "#7a4628", rail: "#c88a4a", floor: "#8a5a34", alt: "#7a4c2a", warm: "#ffd8a0",
    back: (s) => { s.wood(0, 0, AULA_W, F, "#6a3e24", { step: 24, vert: true, seed: 4 }); for (let x = 4; x < AULA_W; x += 40) for (const [y, h] of [[10, 52], [70, 62]] as const) { s.box(x, y, 32, h, "#7c4a2c", 0.3), s.box(x + 4, y + 4, 24, h - 8, "#64381f", -0.22); } s.p(0, 0, AULA_W, 6, "#8a5632"), s.p(0, 6, AULA_W, 1, "#c88a54"), s.p(0, 64, AULA_W, 4, "#8a5632"), s.p(0, 64, AULA_W, 1, "#c88a54"); },
  },
  { // vetro e cemento
    wood: "#4a5a6e", rail: "#a8d8e8", floor: "#6a7484", alt: "#5e6878", warm: "#e8f4ff",
    back: (s) => { s.plaster(0, 0, AULA_W, F, "#8a94a2", 0.05, 7); for (let x = 0; x < AULA_W; x += 60) s.p(x, 0, 1, F, "#6c7684"), s.p(x + 1, 0, 1, F, "#a4aebc"); for (let y = 24; y < F; y += 48) s.p(0, y, AULA_W, 1, "#6c7684"); for (let y = 12; y < F; y += 24) for (let x = 12; x < AULA_W; x += 60) for (const d of [0, 36]) s.dot(x + d, y, "#5a6472"); s.wood(168, 0, 144, F, "#a8784a", { step: 6, vert: true, seed: 2 }); for (let x = 168; x < 312; x += 6) s.p(x, 0, 1, F, "#5a3a22"); s.g(168, 0, 144, 2, "#f4fbff"), s.g(0, 0, 160, 2, "#d8ecff"), s.g(320, 0, 160, 2, "#d8ecff"); },
  },
  { // un tribunale di paese
    wood: "#8a6238", rail: "#e0c080", floor: "#b86a4a", alt: "#a85c40", warm: "#fff0c8",
    back: (s) => { s.plaster(0, 0, AULA_W, 86, "#e4dcc0", 0.06, 5), s.plaster(0, 86, AULA_W, F - 86, "#6a9a84", 0.05, 6), s.p(0, 84, AULA_W, 3, "#3e6a58"), s.p(0, 84, AULA_W, 1, "#9ac8b0"); s.wood(0, 0, AULA_W, 6, "#6a4a2c", { step: 6 }); const r = rnd(12); for (const [x, y] of [[120, 12], [318, 30]] as const) for (let k = 0; k < 3; k += 1) { let [a, b] = [x + k * 5, y]; for (let i = 0; i < 26; i += 1) s.dot(a, b, "#a89c80"), (a += r() * 2.6 - 1.3), (b += 1); } for (let i = 0; i < 8; i += 1) s.box(116 + i * 5, 112, 4, 30, "#d8d4c8", 0.3); s.p(114, 116, 44, 3, "#c0bcb0"), s.p(114, 134, 44, 3, "#c0bcb0"); },
  },
];
const styleOf = (seed: number) => STYLES[seed % STYLES.length]!;
/** La bilancia appesa dietro chi giudica. */
function scales(s: Pix, x: number, y: number, c: C, tilt = 0) {
  const d = Math.round(tilt * 5);
  s.p(x, y, 2, 24, c), s.p(x - 6, y + 24, 14, 2, c), s.p(x - 3, y + 22, 8, 2, tone(c, 0.2)), s.ball(x + 1, y - 1, 2, tone(c, 0.2));
  s.line(x - 15, y + 4 + d, x + 16, y + 4 - d, c, 1), s.line(x - 15, y + 3 + d, x + 16, y + 3 - d, tone(c, 0.4), 1);
  for (const [X, D] of [[x - 15, d], [x + 16, -d]] as const) { s.line(X, y + 5 + D, X - 5, y + 14 + D, tone(c, -0.2)), s.line(X, y + 5 + D, X + 5, y + 14 + D, tone(c, -0.2)); s.p(X - 6, y + 14 + D, 13, 2, c), s.p(X - 6, y + 14 + D, 13, 1, tone(c, 0.4)), s.p(X - 4, y + 16 + D, 9, 1, tone(c, -0.3)); }
}
function panel(s: Pix, x: number, y: number, w: number, h: number, c: C, rail: C, step = 22) {
  s.wood(x, y, w, h, c, { step: 11, vert: true, seed: x });
  for (let X = x + 4; X + step - 6 <= x + w - 2; X += step) s.box(X, y + 7, step - 5, h - 13, tone(c, 0.1), 0.26), s.box(X + 3, y + 10, step - 11, h - 19, tone(c, -0.12), -0.2);
  s.box(x - 2, y, w + 4, 5, tone(c, 0.24), 0.3), s.p(x - 2, y, w + 4, 1, rail), s.p(x, y + 5, w, 2, tone(c, -0.5)), s.p(x, y + h - 3, w, 3, tone(c, -0.3)), s.p(x, y, 1, h, tone(c, 0.3)), s.p(x + w - 1, y, 1, h, tone(c, -0.45));
}
const made = new Map<string, Pix>();
const keep = (key: string, f: () => Pix) => { let s = made.get(key); if (!s) { if (made.size > 5) made.clear(); made.set(key, (s = f())); } return s; };
const WINS = [{ x: 26, y: 18, w: 54, h: 76 }, { x: 372, y: 14, w: 54, h: 58 }] as const;
function aula(v: AulaView): Pix {
  const s = new Pix(AULA_W, AULA_H);
  const st = styleOf(v.seed);
  const k = v.seed % STYLES.length;
  const sky = skyAt(v.hour, v.sky);
  st.back(s);
  for (const [i, w] of WINS.entries()) {
    arch(s, w.x, w.y, w.w, w.h, sky, v.seed + i * 17, k === 2 ? "#3a4654" : k === 0 ? "#d8cec4" : k === 1 ? "#4a2a18" : "#f0ead8", k < 2);
    if (k === 0) curtain(s, w.x - 13, w.y - 2, 13, w.h + 14, "#8a2236"), curtain(s, w.x + w.w, w.y - 2, 13, w.h + 14, "#8a2236"), s.p(w.x - 16, w.y - 6, w.w + 32, 4, "#d8a840"), s.p(w.x - 16, w.y - 6, w.w + 32, 1, "#ffe8a0");
    if (k === 3) s.box(w.x + 5, w.y + w.h - 7, 11, 7, "#c06a40", 0.3), sculpt(s, [{ x: w.x + 10, y: w.y + w.h - 11, rx: 7, ry: 4, c: "#4a9a4a" }, { x: w.x + 7, y: w.y + w.h - 13, rx: 2, ry: 2, z: 3, c: "#ff5a6a" }, { x: w.x + 13, y: w.y + w.h - 14, rx: 2, ry: 2, z: 3, c: "#ff5a6a" }], { line: 0.3 });
  }
  // dietro chi giudica: un pannello, la bilancia, il motto, l'orologio
  s.box(186, 10, 108, 88, k === 2 ? "#3a4858" : tone(st.wood, -0.1), 0.3), s.box(191, 15, 98, 80, k === 0 ? "#7a1e30" : k === 2 ? "#4c5e72" : tone(st.wood, 0.08), -0.2);
  if (k === 0) for (let x = 192; x < 288; x += 6) s.p(x, 16, 2, 78, "#8c2a3c");
  scales(s, 239, 20, k === 2 ? "#d8ecf4" : "#d8a840");
  s.p(202, 50, 76, 8, k === 2 ? "#d8ecf4" : "#d8a840"), s.p(202, 50, 76, 1, "#fff4c8"); for (let i = 0; i < 17; i += 1) s.p(206 + i * 4, 52, i % 5 === 4 ? 0 : 3, 1, "#4a2a18"), s.p(206 + i * 4 + (i % 2), 54, i % 5 === 4 ? 0 : 2, 2, "#4a2a18");
  s.disc(136, 30, 12, 12, "#4a2e1c"), s.disc(136, 30, 10, 10, "#f4eedc"), s.disc(135, 29, 8, 8, "#fffaf0"); for (let i = 0; i < 12; i += 1) s.dot(136 + Math.cos(i / 1.91) * 8.4, 30 + Math.sin(i / 1.91) * 8.4, "#2a2430");
  { const a = (v.hour / 6) * Math.PI - Math.PI / 2, b = (v.hour % 1) * Math.PI * 2 - Math.PI / 2; s.line(136, 30, 136 + Math.cos(a) * 4.6, 30 + Math.sin(a) * 4.6, "#1a1420"), s.line(136, 30, 136 + Math.cos(b) * 7, 30 + Math.sin(b) * 7, "#1a1420"), s.dot(136, 30, "#c83a3a"); }
  // un ritratto antico fra le finestre e l'aula: chi ha giudicato prima
  if (k !== 0) { s.box(320, 20, 34, 42, "#b8863c", 0.4), s.p(324, 24, 26, 34, "#3a2a30"), sculpt(s, [{ x: 337, y: 54, rx: 12, ry: 9, c: "#7a2434" }, { x: 337, y: 38, rx: 7, ry: 9, c: "#c8c0ac" }, { x: 330, y: 43, rx: 2.4, ry: 5, z: 3, c: "#d8d0bc" }, { x: 344, y: 43, rx: 2.4, ry: 5, z: 3, c: "#d8d0bc" }, { x: 337, y: 39, rx: 4.6, ry: 6, z: 4, c: "#d0a080" }, { x: 337, y: 32, rx: 6, ry: 2.6, z: 5, c: "#d8d0bc" }], { line: 0.3 }), s.p(334, 46, 6, 5, "#f0ece0"), s.dot(335, 38, "#1a1420"), s.dot(340, 38, "#1a1420"); }
  // il pavimento, con la corsia
  if (k === 1) for (let y = F; y < AULA_H; y += 1) { const z = (y - F) / (AULA_H - F); for (let x = 0; x < AULA_W; x += 1) { const u = (x - 240) / (0.6 + z * 0.8); const r = Math.floor((y - F) / (3 + z * 5)); const c = grain(Math.floor(u / 26 + (r % 2) * 0.5), r, 3); s.dot(x, y, tone(st.floor, (c - 0.5) * 0.3 + (Math.abs(u % 26) < 0.8 ? -0.3 : 0))); } }
  else for (let y = F; y < AULA_H; y += 1) { const z = 1 / (0.35 + ((y - F) / (AULA_H - F)) * 0.9); for (let x = 0; x < AULA_W; x += 1) { const a = Math.floor(((x - 240) * z) / 34 + 100), b = Math.floor(z * 5.2); const q = (a + b) % 2 === 0; s.dot(x, y, tone(q ? st.floor : st.alt, (grain(a, b, 4) - 0.5) * 0.14 + (grain(x, y, 2) - 0.5) * 0.05)); } }
  if (k !== 2) for (let y = F; y < AULA_H; y += 1) { const w = 26 + (y - F) * 0.5; s.p(240 - w, y, w * 2, 1, (y - F) % 9 === 8 ? "#6a1626" : "#8c2436"), s.p(240 - w, y, 3, 1, "#d8a840"), s.p(240 + w - 3, y, 3, 1, "#d8a840"); }
  s.p(0, F - 4, AULA_W, 4, tone(st.wood, -0.25)), s.p(0, F - 4, AULA_W, 1, tone(st.wood, 0.2));
  // il banco di chi giudica, sulla pedana
  s.depth = 141;
  s.box(160, 143, 160, 9, tone(st.wood, -0.2), 0.3), s.p(164, 152, 152, 3, "#0c0a12");
  panel(s, 178, 104, 124, 40, st.wood, st.rail, 24), s.box(174, 99, 132, 6, tone(st.wood, 0.3), 0.3), s.p(174, 99, 132, 1, st.rail);
  s.box(196, 91, 20, 8, "#7a2a34", 0.3), s.p(198, 93, 16, 1, "#e8c870"), s.box(198, 86, 17, 5, "#2a4a6a", 0.3), s.p(262, 93, 18, 6, "#f4eedc"), s.p(263, 92, 18, 1, "#ffffff"), s.p(268, 96, 9, 1, "#8a8090");
  s.p(288, 84, 2, 15, "#b8863c"), s.p(284, 97, 10, 2, "#e0b050"), s.box(281, 80, 17, 6, "#2a8a5a", 0.35), s.g(283, 86, 13, 1, "#fff8c8");
  // chi testimonia: una pedana con la ringhiera
  s.depth = 172;
  s.box(34, 170, 76, 8, tone(st.wood, -0.18), 0.3), panel(s, 38, 140, 68, 32, st.wood, st.rail, 22), s.p(96, 126, 2, 14, "#3a3a48"), s.disc(97, 124, 3, 3, "#1a1a24"), s.dot(96, 123, "#8a8aa4"), s.box(46, 135, 12, 5, "#f4eedc", 0.2);
  // la giuria: due file, due parapetti
  s.depth = 147;
  s.box(332, 121, 148, 27, tone(st.wood, -0.05), 0.3), s.p(332, 121, 148, 1, st.rail), s.p(332, 122, 148, 2, tone(st.wood, 0.25));
  s.depth = 178;
  panel(s, 334, 147, 146, 34, st.wood, st.rail, 24);
  // i due tavoli in primo piano
  s.depth = 205;
  for (const x of [120, 246]) { s.p(x + 3, 206, 92, 4, "#0c0a12"), s.box(x, 186, 98, 6, tone(st.wood, 0.2), 0.3), s.p(x, 186, 98, 1, tone(st.rail, 0.1)), panel(s, x + 4, 192, 90, 20, tone(st.wood, -0.1), tone(st.wood, 0.1), 22); }
  s.box(158, 178, 22, 8, "#c8a868", 0.3), s.p(160, 176, 20, 2, "#f4eedc"), s.p(161, 175, 18, 1, "#ffffff"), s.p(164, 181, 9, 2, "#a83a3a"), s.p(206, 178, 5, 8, "#a8d8e8"), s.p(206, 178, 1, 8, "#f0ffff"), s.p(207, 183, 3, 2, "#7ab8d0");
  s.box(286, 180, 24, 6, "#3a5a8a", 0.3), s.p(288, 178, 20, 2, "#f4eedc"), s.p(256, 180, 6, 6, "#e8e4d8"), s.p(256, 180, 6, 1, "#5a3420");
  s.depth = 0;
  // la luce: dalle finestre di giorno, dai lampadari la sera
  const n = sky.night;
  s.ambient(mix("#8088b8", "#e8e6e4", (1 - n) * 0.8), 0.74 + (1 - n) * 0.14, mix("#8a80a0", "#d8d0c8", (1 - n) * 0.7), 0.76 + (1 - n) * 0.06);
  for (const w of WINS) s.lamp(w.x + w.w / 2, w.y + w.h / 2, 130, sky.light, 0.42 * sky.lightK * (1 - n * 0.75));
  if (n < 0.5 && !sky.grey) for (const w of WINS) for (let y = F - 20; y < AULA_H; y += 1) { const d = (y - w.y - 40) * 0.42; const x0 = w.x + (w.x < 200 ? d : -d * 0.7); for (let x = x0; x < x0 + w.w; x += 1) { const X = Math.round(x); if (X < 0 || X >= AULA_W || Math.abs(((x - x0) % (w.w / 2)) - 1) < 1.5) continue; const o = y * AULA_W + X; s.lr[o]! += 0.22, (s.lg[o]! += 0.18), (s.lb[o]! += 0.1); } }
  s.lamp(240, 60, 190, st.warm, 0.36 + n * 0.55, 0.95), s.lamp(289, 90, 46, "#ffe8a0", 0.5 + n * 0.3), s.lamp(400, 116, 120, st.warm, 0.2 + n * 0.34, 0.8), s.lamp(72, 124, 90, st.warm, 0.22 + n * 0.36), s.lamp(210, 176, 130, st.warm, 0.14 + n * 0.28, 0.6);
  s.develop();
  return s;
}

/** Le teste di chi guarda, in primo piano. */
function crowd(s: Pix, seed: number, t: number) {
  for (let i = 0; i < 15; i += 1) {
    const x = 6 + i * 33 + grain(i, seed, 2) * 14;
    if (x > 112 && x < 352) continue;
    const y = 206 + grain(i, seed, 5) * 5 + (Math.sin(t / 1400 + i * 1.7) > 0.93 ? 1 : 0);
    const c = ["#1c1824", "#241c22", "#1a2028", "#2a2028"][i % 4]!;
    for (let j = -8; j < 8; j += 1) { const w = Math.sqrt(64 - j * j) * 0.86; s.g(x - w, y + j, w * 2, 1, j < -6 ? tone(c, 0.35) : c); }
    s.g(x - 12, y + 7, 24, 6, tone(c, -0.2));
  }
}
export function drawAula(g: G, v: AulaView, t: number, fx: AulaFx = null) {
  const s = keep(JSON.stringify(["a", v.seed % 97, v.seed % 4, Math.floor(v.hour * 4), v.sky]), () => aula(v));
  s.begin();
  weather(s, WINS, v.sky, t);
  const age = fx ? t - fx.at : 1e9;
  const hit = fx?.k === "sbagliato" && age < 1300 ? age : -1;
  const broke = fx?.k === "rotto" && age < 3200 ? age : -1;
  // chi giudica, e il martelletto
  closeUp(s, 240, 118, { face: { id: v.judge, sex: "m" } }, { pose: hit >= 0 ? "talk" : Math.floor(t / 5200) % 3 === 0 ? "read" : "stand", frame: Math.floor(t / 160), dir: v.closing ? 1 : -1, kit: { coat: "toga" } });
  const up = hit >= 0 ? Math.abs(Math.sin((hit / 1300) * Math.PI * 3)) : 0;
  s.p(222, 97, 14, 2, "#4a2614"), s.p(222, 97, 14, 1, "#a8683c");
  { const y = 91 - Math.round(up * 14); s.line(230, y + 3, 240, y + 5 + Math.round(up * 3), "#c88a54"), s.box(224, y, 8, 6, "#8a4a28", 0.35), s.p(226, y, 1, 6, "#d8a840"); }
  if (hit >= 0 && up < 0.35) for (let i = 0; i < 9; i += 1) { const a = Math.PI + (i / 8) * Math.PI; s.g(228 + Math.cos(a) * (9 + up * 10), 96 + Math.sin(a) * (7 + up * 8), 2, 1, "#ffe8a0"); }
  // la giuria: annuisce, scuote la testa, aspetta
  v.jury.forEach((j, i) => {
    const { x, y } = jurorAt(i);
    const w = Math.sin(t / 420 + i * 2.1);
    const calm = Math.sin(t / 2300 + i * 1.3) > 0.2;
    const dy = j.mood > 0 && calm && w > 0.3 ? 1 : 0;
    const dx = j.mood < 0 && calm ? Math.round(w * (j.mood < -1 ? 1.4 : 0.8)) : 0;
    const talk = broke >= 0 || (fx?.k === "vinta" && age < 6000);
    closeUp(s, x + dx, y + dy - (talk && Math.floor(t / 200 + i) % 3 === 0 ? 1 : 0), { face: j.face }, { pose: talk ? "talk" : (i * 7 + v.seed) % 5 === 0 ? "read" : "stand", frame: Math.floor(t / 170) + i, dir: -1 });
    const [lx, ly] = [x - 3, i < 4 ? 124 : 149];
    const c = ["#ff4a5a", "#ff9a4a", "#8a90a4", "#8ae06a", "#4affa0"][j.mood + 2]!;
    s.g(lx, ly, 6, 2, c), s.g(lx, ly, 6, 1, mix(c, "#ffffff", 0.45)); if (j.mood) for (let q = -5; q <= 5; q += 1) s.beam(lx + 3 + q, ly - 1, c, 0.3 * (1 - Math.abs(q) / 6));
  });
  // chi testimonia
  if (v.witness) {
    const shake = broke >= 0 ? Math.round(Math.sin(broke / 34) * 2 * (1 - broke / 3200)) : 0;
    under(s, 72, 168, 14, 0.4);
    closeUp(s, 72 + shake, 160 + (v.fallen ? 5 : 0), { face: v.witness }, { pose: v.fallen || v.closing ? "stand" : Math.sin(t / 1900) > -0.3 ? "talk" : "stand", frame: Math.floor(t / 190), dir: 1 });
    if (v.fallen && broke < 0) for (let i = 0; i < 3; i += 1) { const z = (t / 1500 + i / 3) % 1; s.g(60 + i * 12, 112 + z * 12, 1, 3, "#a8e0ff"); }
  }
  // dalla tua parte, e dall'altra
  const mine = Math.floor(t / 210);
  closeUp(s, 143, 199, { face: { id: v.lawyer, sex: "f" } }, { pose: Math.sin(t / 2600) > 0.4 ? "read" : "stand", frame: mine, dir: 1, kit: { coat: "toga" } });
  closeUp(s, 194, 199, null, { pose: v.closing || (fx?.k === "tono" && age < 2200) ? "talk" : "stand", frame: mine, dir: 1, seed: 11, kit: coat(v.suit) });
  const foe = LAWYER_IDS[(LAWYER_IDS.indexOf(v.lawyer) + 1 + (v.seed % 8)) % 9]!;
  closeUp(s, 276, 199, { face: { id: foe, sex: "m" } }, { pose: hit >= 0 ? "talk" : "read", frame: mine, dir: -1, kit: { coat: "toga" } });
  if (v.accused) closeUp(s, 308, 201, { face: v.accused }, { pose: "stand", dir: -1 });
  // le parole che attraversano l'aula
  if (fx?.k === "tono" && age < 2400) for (let i = 0; i < 34; i += 1) {
    const z = (age / 1500 - i * 0.018) % 1.4; if (z < 0 || z > 1) continue;
    const q = i % 7; const [x1, y1] = [jurorAt(q).x, jurorAt(q).y - 40];
    const x = 200 + (x1 - 200) * z, y = 152 + (y1 - 152) * z - Math.sin(z * Math.PI) * (30 + q * 4);
    s.g(x, y, 2, 2, TONE_C[fx.tone ?? "logica"]), s.beam(x - 2, y + 1, TONE_C[fx.tone ?? "logica"], 0.4);
  }
  if (broke >= 0) {
    for (let i = 0; i < 24; i += 1) { const a = grain(i, 3) * 6.28, r = (broke / 26) * (0.4 + grain(i, 4)), f = Math.sin(t / 90 + i); const x = 72 + Math.cos(a) * r, y = 112 + Math.sin(a) * r * 0.6 + (broke * broke) / 150000; if (y < 205) s.g(x, y, 4 + Math.round(f), 3, i % 4 ? "#fffaf0" : "#ffe0a0"), s.g(x + 1, y + 1, 2, 1, "#a8a0b8"); }
    if (broke < 1700) { const y = 88 - Math.round(Math.sin(Math.min(1, broke / 220) * Math.PI) * 5); s.g(67, y, 12, 21, "#1a0c14"), s.g(68, y + 1, 10, 19, "#ff4a5a"), s.g(71, y + 3, 4, 9, "#ffffff"), s.g(71, y + 14, 4, 4, "#ffffff"); }
  }
  if (fx?.k === "vinta") for (let i = 0; i < 90; i += 1) { const y = ((grain(i, 7) * 260 + age / 16) % 250) - 20, x = grain(i, 8) * AULA_W + Math.sin(t / 400 + i) * 6; if (age < 9000 || y > 0) s.g(x, y, 2, 1 + (i % 2), ["#ffd23d", "#ff6a8a", "#6adcff", "#8aff9a", "#ffffff"][i % 5]!); }
  crowd(s, v.seed, t);
  if (fx?.k === "persa") for (let y = 0; y < AULA_H; y += 1) for (let x = 0; x < AULA_W; x += 1) if (Math.hypot((x - 194) / 1.5, y - 170) > 46 + bayer(x, y) * 26) s.veil(x, y, 1, 1, "#0a0a1c", 0.46);
  s.flush(g);
}
export function weather(s: Pix, wins: readonly { x: number; y: number; w: number; h: number }[], sky: string, t: number) {
  for (const w of wins) {
    if (/pioggia|temporale/.test(sky)) for (let i = 0; i < 26; i += 1) { const x = w.x + grain(i, w.x) * w.w, y = w.y + ((grain(i, 22) * 90 + t / 6) % w.h); s.beam(x, y, "#a8c0f0", 0.42), s.beam(x, y + 1, "#a8c0f0", 0.28); }
    if (sky === "neve") for (let i = 0; i < 20; i += 1) s.g(w.x + 1 + ((grain(i, w.x) * w.w + Math.sin(t / 700 + i) * 4 + w.w) % (w.w - 2)), w.y + 6 + ((grain(i, 22) * 90 + t / 40) % (w.h - 8)), 1, 1, "#ffffff");
    if (sky === "temporale" && Math.floor(t / 110) % 61 === 0) s.veil(w.x, w.y + 4, w.w, w.h - 4, "#ffffff", 0.6);
  }
}

// ------------------------------------------------------------------ il corridoio
export const HALL_W = 480;
export const HALL_H = 176;
const HF = 138;
export type HallView = { hour: number; sky: string; own: boolean; live: boolean; duty: boolean; people: Face[]; seed: number };
export const HALL_SPOTS = { aula: { x: 196, y: 22, w: 88, h: 118 }, bacheca: { x: 86, y: 34, w: 82, h: 54 }, panca: { x: 84, y: 96, w: 96, h: 58 }, attaccapanni: { x: 306, y: 40, w: 44, h: 104 }, giurati: { x: 364, y: 40, w: 46, h: 100 }, sportello: { x: 420, y: 40, w: 58, h: 100 } } as const;
export type HallSpot = keyof typeof HALL_SPOTS;
const HWIN = [{ x: 14, y: 20, w: 48, h: 84 }] as const;
function hall(v: HallView): Pix {
  const s = new Pix(HALL_W, HALL_H);
  const sky = skyAt(v.hour, v.sky);
  s.plaster(0, 0, HALL_W, HF, "#c8b898", 0.05, 8);
  // la volta a botte dipinta e la fascia di marmo
  for (let y = 0; y < 14; y += 1) s.p(0, y, HALL_W, 1, tone("#5a6a8a", 0.2 - y * 0.03)); for (let x = 0; x < HALL_W; x += 32) for (let i = 0; i < 16; i += 1) s.p(x + i, 13 - Math.round(Math.sqrt(256 - i * i) * 0.45), 1, 2, "#d8b060"), s.p(x + 31 - i, 13 - Math.round(Math.sqrt(256 - i * i) * 0.45), 1, 2, "#d8b060");
  s.p(0, 14, HALL_W, 3, "#e8dcc0"), s.p(0, 17, HALL_W, 1, "#8a7a5c");
  for (let x = 0; x < HALL_W; x += 24) { s.box(x, 100, 24, HF - 100, "#7a6470", 0.16); const r = rnd(x + 3); let [a, b] = [x + r() * 20, 102 + r() * 10]; for (let i = 0; i < 24; i += 1) { if (b < HF && a < x + 23 && a > x) s.dot(a, b, "#a08a98"); (a += r() * 2 - 0.7), (b += r() * 2.2 - 0.5); } }
  s.box(0, 96, HALL_W, 4, "#d8ccb8", 0.25);
  for (let y = HF; y < HALL_H; y += 1) { const z = 1 / (0.35 + ((y - HF) / (HALL_H - HF)) * 0.9); for (let x = 0; x < HALL_W; x += 1) { const a = Math.floor(((x - 240) * z) / 30 + 100), b = Math.floor(z * 5); s.dot(x, y, tone((a + b) % 2 ? "#3e4454" : "#d0c8b8", (grain(a, b, 4) - 0.5) * 0.12)); } }
  s.p(0, HF - 3, HALL_W, 3, "#4a3a44");
  arch(s, HWIN[0].x, HWIN[0].y, HWIN[0].w, HWIN[0].h, sky, 77, "#e8dcc4", true);
  // la bacheca del ruolo
  s.box(86, 36, 82, 50, "#7a4a2a", 0.35), s.p(90, 40, 74, 42, "#3a6a50"); { const r = rnd(v.seed + 5); for (let i = 0; i < 8; i += 1) { const x = 92 + (i % 4) * 18 + r() * 3, y = 42 + Math.floor(i / 4) * 20 + r() * 3; s.p(x + 1, y + 1, 14, 16, "#24483a"), s.p(x, y, 14, 16, ["#fffaf0", "#f0e0b8", "#e8f0f8", "#ffe8d8"][i % 4]!), s.p(x + 2, y + 3, 9, 1, "#4a4a5c"), s.p(x + 2, y + 6, 10, 1, "#8a8a9c"), s.p(x + 2, y + 8, 7, 1, "#8a8a9c"), s.p(x + 2, y + 10, 9, 1, "#8a8a9c"), s.p(x + 6, y - 1, 2, 2, i % 3 ? "#ff4a5a" : "#ffd23d"); } }
  // la porta dell'aula: due battenti, il frontone, le colonne
  for (const x of [190, 278]) s.cyl(x, 36, 12, HF - 36, "#d8ccb8", 0.3), s.box(x - 3, 32, 18, 5, "#e8dcc8", 0.25), s.box(x - 3, HF - 8, 18, 8, "#c8bca8", 0.25);
  for (let i = 0; i < 14; i += 1) s.p(186 + i * 4, 31 - i, 108 - i * 8, 1, i === 13 ? "#f8f0e0" : tone("#d8ccb8", i * 0.012)); s.p(184, 31, 112, 2, "#a89c88"), scales(s, 239, 20, "#a87830");
  s.box(203, 38, 75, HF - 38, "#4a2816", 0.3); for (const x of [206, 241]) { s.wood(x, 41, 34, HF - 41, "#7c4a2a", { step: 12, vert: true, seed: x }); for (const [y, h] of [[46, 26], [76, 26], [106, 26]] as const) s.box(x + 5, y, 24, h, "#8c5632", 0.3), s.box(x + 8, y + 3, 18, h - 6, "#6a3c20", -0.24); }
  s.p(240, 41, 1, HF - 41, "#1a0c08"); for (const x of [234, 244]) s.p(x, 84, 3, 14, "#e0b050"), s.p(x, 84, 1, 14, "#fff0b0"), s.ball(x + 1, 82, 2, "#e0b050");
  // l'attaccapanni con le toghe
  s.box(306, 48, 44, 5, "#7a4a2a", 0.35); for (let i = 0; i < 4; i += 1) { const x = 312 + i * 10; s.p(x, 53, 2, 4, "#e0b050"); const c = ["#1a1a24", "#7a2436", "#22222e", "#4a5a7a"][i]!; for (let y = 57; y < 116 - (i % 2) * 8; y += 1) { const w = 3 + Math.min(4, (y - 57) * 0.4) + (y > 90 ? 1 : 0); for (let k = -w; k <= w; k += 1) s.dot(x + 1 + k, y, tone(c, Math.sin(k * 1.4 + i) * 0.18 + (k < -w + 1 ? 0.3 : 0))); } if (i % 2 === 0) s.p(x - 1, 58, 4, 9, "#f0f0f8"), s.p(x + 1, 58, 1, 9, "#a8a8c0"); }
  // la porta della giuria, con il numero sette
  s.box(364, 42, 44, HF - 42, "#d8ccb8", 0.25), s.box(368, 46, 36, HF - 46, "#2e5a4a", 0.3), s.box(373, 52, 26, 30, "#24483c", -0.22), s.box(373, 90, 26, 40, "#24483c", -0.22), s.p(399, 88, 3, 5, "#e0b050"), s.disc(386, 66, 8, 8, "#e0b050"), s.disc(386, 66, 6.6, 6.6, "#fff4d0"), s.p(383, 62, 7, 2, "#4a2614"), s.line(389, 63, 385, 71, "#4a2614", 2);
  // lo sportello della cancelleria
  s.box(420, 42, 58, 58, "#7a4a2a", 0.35), s.p(425, 48, 48, 46, "#2a2430"); s.self = 150; s.fade(426, 49, 46, 44, "#ffe0a0", "#c88a4a", 4); s.self = 90; for (let j = 0; j < 3; j += 1) { s.p(426, 60 + j * 12, 46, 1, "#6a4020"); const r = rnd(j + 60); for (let x = 427; x < 470; ) { const w = 3 + Math.floor(r() * 3); s.p(x, 51 + j * 12, w, 9, ["#a83a3a", "#3a5a8a", "#d8c890", "#4a7a5a"][Math.floor(r() * 4)]!), (x += w); } } s.self = 0;
  s.depth = 120; s.box(416, 96, 64, 5, "#8a5632", 0.3), s.box(420, 101, 60, 37, "#6a3e22", 0.25), s.box(426, 107, 22, 25, "#7c4a2a", 0.25), s.box(452, 107, 22, 25, "#7c4a2a", 0.25), s.depth = 0; s.box(430, 34, 40, 9, "#e8dcc0", 0.3); for (let i = 0; i < 8; i += 1) s.p(433 + i * 4, 37, 3, 3, "#5a3420");
  // la panca
  s.depth = 0; s.wood(84, 116, 100, 5, "#8a5632", { step: 5, seed: 2 }), s.wood(84, 108, 100, 5, "#8a5632", { step: 5, seed: 3 }), s.wood(82, 128, 104, 5, "#a06a40", { step: 5, seed: 5 }), s.p(82, 128, 104, 1, "#e0a878"); for (const x of [84, 132, 180]) s.p(x, 108, 4, 40, "#5a3420"), s.p(x, 108, 1, 40, "#a87048");
  // i lampadari
  for (const x of [130, 336]) { s.p(x, 0, 1, 20, "#4a3a2a"), s.g(x - 6, 20, 13, 7, "#fff4d8"), s.g(x - 4, 27, 9, 2, "#ffe8b0"), s.p(x - 7, 19, 15, 1, "#d8a840"); }
  const n = sky.night;
  s.ambient(mix("#8088b8", "#e8e4dc", (1 - n) * 0.8), 0.74 + (1 - n) * 0.12, "#a898a0", 0.7 + (1 - n) * 0.06);
  s.lamp(38, 60, 150, sky.light, 0.55 * sky.lightK * (1 - n * 0.7)); for (const x of [130, 336]) s.lamp(x, 26, 120, "#ffe0a8", 0.34 + n * 0.34); s.lamp(449, 74, 60, "#ffd090", 0.5);
  s.develop();
  return s;
}
export function drawHall(g: G, v: HallView, t: number) {
  const s = keep(JSON.stringify(["h", v.seed % 97, Math.floor(v.hour * 2), v.sky]), () => hall(v));
  s.begin();
  weather(s, HWIN, v.sky, t);
  // la luce rossa sopra la porta quando c'è un'udienza che ti aspetta
  if (v.live || v.own) { const on = v.live || Math.floor(t / 700) % 2 === 0; s.g(232, 33, 17, 4, on ? "#ff4a4a" : "#6a1a20"); if (on) for (let i = -12; i <= 12; i += 1) for (let j = 0; j < 10; j += 1) s.beam(240 + i, 37 + j, "#ff6a5a", 0.24 * (1 - Math.abs(i) / 13) * (1 - j / 10)); if (on) for (let i = 0; i < 4; i += 1) s.g(234 + i * 4, 34, 2, 2, "#ffe0d0"); }
  if (v.duty) { const y = 34 + Math.round(Math.sin(t / 380) * 1.5); s.g(383, y - 4, 7, 7, "#1a1014"), s.g(384, y - 3, 5, 5, "#ffd23d"), s.g(386, y - 2, 1, 2, "#4a2614"), s.g(386, y + 1, 1, 1, "#4a2614"); }
  closeUp(s, 449, 118, { face: { id: "a05", sex: "f" } }, { pose: Math.floor(t / 4200) % 2 ? "read" : "stand", dir: -1, kit: { coat: "divisa" } });
  v.people.slice(0, 3).forEach((f, i) => { closeUp(s, 104 + i * 30, 139, { face: f }, { pose: "sit", frame: Math.floor(t / 200), dir: i === 2 ? -1 : 1 }); });
  // chi passa con i fascicoli
  const w = (t / 36) % 760; if (w < 520) under(s, w - 20, 172, 14), closeUp(s, w - 20, 172, { face: { id: LAWYER_IDS[Math.floor(t / 27360) % 9]!, sex: "f" } }, { pose: "carry", dir: 1, kit: { coat: "toga" } });
  // il pulviscolo nel sole
  if (skyAt(v.hour, v.sky).night < 0.4) for (let i = 0; i < 26; i += 1) { const z = (t / 14000 + grain(i, 4)) % 1; s.beam(24 + grain(i, 5) * 90 + Math.sin(t / 2000 + i) * 5, 30 + z * 100, "#fff4c8", 0.5 * Math.sin(z * Math.PI)); }
  s.flush(g);
}

// ------------------------------------------------------------------ le icone: atti, toni, preparativi, vestiti
export const IC = 24;
const EMPTY = 0xff000001;
type D = (s: Pix) => void;
const sheet = (s: Pix, c: C = "#fffaf0") => { s.p(4, 2, 16, 20, c), s.p(4, 2, 16, 1, "#ffffff"), s.p(19, 3, 1, 19, tone(c, -0.18)), s.p(4, 21, 16, 1, tone(c, -0.22)); };
const lines = (s: Pix, y: number, n: number, c: C = "#8a88a0", w = 12) => { for (let i = 0; i < n; i += 1) s.p(6, y + i * 3, w - ((i * 5) % 4), 1, c); };
const DOC: Record<DocKind, D> = {
  orario: (s) => { sheet(s), s.p(4, 2, 16, 5, "#2a6ac8"), s.p(6, 4, 8, 1, "#ffffff"); for (let i = 0; i < 4; i += 1) s.p(6, 9 + i * 3, 4, 1, "#c83a4a"), s.p(12, 9 + i * 3, 6, 1, "#6a6a80"); },
  meteo: (s) => { sheet(s, "#e0f0ff"), s.disc(10, 9, 3.6, 3.6, "#ffc83d"), s.disc(13, 12, 3.4, 3, "#ffffff"), s.disc(9, 13, 3, 2.4, "#e8eef8"), s.p(7, 14, 9, 2, "#ffffff"); for (let i = 0; i < 3; i += 1) s.line(8 + i * 4, 17, 7 + i * 4, 19, "#3a7ae8"); },
  pianta: (s) => { sheet(s, "#2a5a9a"), s.p(6, 5, 12, 1, "#a8d8ff"), s.p(6, 5, 1, 14, "#a8d8ff"), s.p(17, 5, 1, 14, "#a8d8ff"), s.p(6, 18, 12, 1, "#a8d8ff"), s.p(11, 5, 1, 7, "#a8d8ff"), s.p(12, 12, 5, 1, "#a8d8ff"), s.disc(9, 15, 1.6, 1.6, "#ffd23d"); },
  tabulato: (s) => { s.p(3, 2, 18, 20, "#e8f4e8"); for (let i = 0; i < 5; i += 1) s.p(3, 4 + i * 4, 18, 2, "#b8dcb8"), s.dot(4, 3 + i * 4, "#5a6a5a"), s.dot(19, 3 + i * 4, "#5a6a5a"); for (let i = 0; i < 6; i += 1) s.p(6, 4 + i * 3, 5, 1, "#3a4a3a"), s.p(13, 4 + i * 3, 4, 1, "#3a4a3a"); s.p(3, 2, 18, 1, "#ffffff"); },
  perizia: (s) => { sheet(s), lines(s, 5, 3), s.disc(13, 14, 5, 5, "#4a4a60"), s.disc(13, 14, 3.8, 3.8, "#a8e4ff"), s.dot(11, 12, "#ffffff"), s.dot(12, 12, "#ffffff"), s.line(17, 18, 21, 22, "#a8683c", 2); },
  ricevuta: (s) => { s.p(6, 1, 12, 20, "#fffdf4"); for (let i = 0; i < 6; i += 1) s.p(6 + i * 2, 21 + (i % 2), 2, 1, "#fffdf4"); s.p(8, 4, 8, 2, "#4a4a5c"); for (let i = 0; i < 3; i += 1) s.p(8, 8 + i * 3, 4, 1, "#8a88a0"), s.p(14, 8 + i * 3, 2, 1, "#8a88a0"); s.p(8, 17, 8, 1, "#c83a4a"), s.p(17, 1, 1, 20, "#d8d4c4"); },
  foto: (s) => { s.p(3, 3, 18, 19, "#ffffff"), s.fade(5, 5, 14, 11, "#6ab8f0", "#ffd8a0", 3), s.p(5, 12, 14, 4, "#4a7a4a"), s.p(9, 8, 5, 6, "#c85a4a"), s.p(8, 7, 7, 1, "#7a2a2a"), s.p(11, 11, 2, 3, "#3a1a1a"), s.p(20, 4, 1, 18, "#c8c8d4"); },
  cartella: (s) => { sheet(s, "#f4fbf8"), s.p(9, 5, 6, 2, "#ff4a5a"), s.p(11, 3, 2, 6, "#ff4a5a"), lines(s, 12, 3, "#7a9a94"), s.p(8, 1, 8, 2, "#a8b0c0"); },
  registro: (s) => { s.p(3, 4, 18, 17, "#7a2a34"), s.p(3, 4, 18, 1, "#c85a64"), s.p(3, 4, 3, 17, "#4a1620"), s.p(8, 7, 10, 5, "#f0dca0"), s.p(9, 9, 8, 1, "#7a5a2a"), s.p(6, 19, 15, 2, "#fff4d8"), s.p(15, 2, 3, 4, "#ffd23d"); },
  verbale: (s) => { sheet(s), lines(s, 5, 4), s.disc(14, 17, 3.6, 3.6, "#c82a3a"), s.disc(13, 16, 2, 2, "#ff6a6a"), s.p(6, 17, 6, 1, "#2a4a9a"), s.p(7, 16, 2, 1, "#2a4a9a"); },
  giornale: (s) => { s.p(2, 4, 20, 17, "#ece6d4"), s.p(2, 4, 20, 1, "#ffffff"), s.p(4, 6, 16, 3, "#2a2632"), s.p(4, 11, 7, 7, "#8a94a8"), s.p(5, 14, 5, 4, "#4a5468"); for (let i = 0; i < 4; i += 1) s.p(13, 11 + i * 2, 7, 1, "#7a7688"); s.p(21, 5, 1, 16, "#b8b09c"); },
  lettera: (s) => { s.p(2, 6, 20, 14, "#f8ecd0"), s.p(2, 6, 20, 1, "#ffffff"), s.line(2, 6, 11, 14, "#b8a078"), s.line(21, 6, 12, 14, "#b8a078"), s.p(2, 19, 20, 1, "#c8b088"), s.disc(12, 14, 2.6, 2.6, "#c82a3a"), s.dot(11, 13, "#ff8a8a"); },
};
const TONE: Record<Tone, D> = {
  logica: (s) => { s.disc(12, 10, 7, 7, "#ffe88a"), s.disc(10, 8, 4, 4, "#fff8d0"), s.p(9, 17, 7, 2, "#b8bccc"), s.p(10, 19, 5, 2, "#8a8ea4"), s.line(9, 10, 11, 14, "#c88a2a"), s.line(15, 10, 13, 14, "#c88a2a"), s.p(9, 10, 7, 1, "#c88a2a"); },
  cuore: (s) => { s.disc(8, 9, 4.6, 4.6, "#ff5a7a"), s.disc(16, 9, 4.6, 4.6, "#ff5a7a"); for (let i = 0; i < 10; i += 1) s.p(4 + i, 11 + i, 17 - i * 2, 1, "#ff5a7a"); s.disc(7, 8, 1.8, 1.8, "#ffc0cc"), s.p(18, 10, 2, 3, "#c82a4a"); },
  ironia: (s) => { s.disc(12, 12, 9, 9, "#ffd23d"), s.disc(10, 9, 5, 5, "#ffe88a"), s.p(7, 9, 4, 2, "#3a2410"), s.p(14, 8, 3, 3, "#3a2410"), s.p(14, 5, 4, 1, "#3a2410"), s.line(7, 15, 12, 17, "#3a2410"), s.line(12, 17, 18, 13, "#3a2410"), s.p(13, 16, 3, 1, "#ffffff"); },
  regole: (s) => { s.p(3, 4, 18, 16, "#5a4ac8"), s.p(3, 4, 18, 1, "#a89aff"), s.p(3, 4, 2, 16, "#3a2a8a"), s.p(5, 18, 16, 2, "#fff4d8"), s.p(11, 7, 5, 1, "#ffe8a0"), s.p(10, 8, 2, 2, "#ffe8a0"), s.p(11, 10, 4, 1, "#ffe8a0"), s.p(14, 11, 2, 2, "#ffe8a0"), s.p(10, 13, 5, 1, "#ffe8a0"); },
};
const PREPS: Record<PrepId, D> = {
  elenco: (s) => { sheet(s); for (let i = 0; i < 3; i += 1) s.disc(8, 6 + i * 6, 1.8, 1.8, ["#e8b088", "#a8683c", "#ffd0a8"][i]!), s.p(11, 6 + i * 6, 7, 1, "#6a6a80"), s.p(11, 8 + i * 6, 5, 1, "#a8a6b8"); },
  perito: (s) => { s.disc(10, 10, 8, 8, "#c8ccd8"), s.disc(10, 10, 6.4, 6.4, "#9ae0ff"), s.disc(8, 8, 2.4, 2.4, "#ffffff"), s.line(16, 16, 22, 22, "#a8683c", 2), s.p(9, 12, 5, 1, "#2a6a9a"); },
  giurati: (s) => { for (const [x, y, c, h] of [[7, 9, "#e8b088", "#5a3420"], [17, 9, "#8a5a3c", "#1a1420"], [12, 12, "#ffd0a8", "#c88a3a"]] as const) s.disc(x, y, 3.6, 3.8, c), s.p(x - 3, y - 4, 7, 3, h), s.p(x - 5, y + 5, 11, 7, tone(h, 0.3)); },
  amico: (s) => { s.disc(9, 8, 4.4, 4.8, "#f0c8a0"), s.p(5, 3, 9, 4, "#a84a2a"), s.p(3, 14, 12, 8, "#3a8a6a"), s.p(3, 14, 12, 1, "#8ae0b8"), s.disc(18, 7, 3, 3, "#ff5a7a"), s.p(16, 8, 5, 2, "#ff5a7a"), s.p(17, 10, 3, 1, "#ff5a7a"), s.dot(8, 9, "#1a1420"), s.dot(11, 9, "#1a1420"); },
  sonno: (s) => { s.disc(11, 12, 8, 8, "#ffe8a0"); for (let y = 0; y < 24; y += 1) for (let x = 0; x < 24; x += 1) if (Math.hypot(x - 15, y - 9) < 7) s.dot(x, y, EMPTY); s.p(15, 4, 5, 1, "#a8c8ff"), s.line(19, 4, 15, 8, "#a8c8ff"), s.p(15, 8, 5, 1, "#a8c8ff"), s.p(18, 12, 3, 1, "#7a9ae0"), s.dot(19, 13, "#7a9ae0"), s.p(18, 14, 3, 1, "#7a9ae0"); },
  scambio: (s) => { s.p(9, 3, 7, 9, "#a86a3c"), s.p(9, 3, 7, 1, "#e0a878"), s.p(8, 12, 9, 3, "#c8844c"), s.p(8, 15, 2, 6, "#7a4a28"), s.p(15, 15, 2, 6, "#7a4a28"), s.line(2, 8, 6, 8, "#4affa0", 2), s.p(1, 7, 1, 4, "#4affa0"), s.line(18, 16, 22, 16, "#ff5a6a", 2), s.p(22, 15, 1, 4, "#ff5a6a"); },
  sgambetto: (s) => { s.p(3, 9, 18, 9, "#d8c8a0"), s.p(3, 9, 18, 1, "#fff0c8"), s.line(3, 9, 12, 15, "#a8946a"), s.line(20, 9, 12, 15, "#a8946a"), s.p(8, 4, 8, 6, "#5ac86a"), s.p(8, 4, 8, 1, "#b8ffc0"), s.disc(12, 7, 1.6, 1.6, "#1a6a3a"), s.p(4, 19, 16, 1, "#6a5a3a"); },
};
const bust = (s: Pix, c: C, o: { v?: C; line?: C } = {}) => { s.p(4, 8, 16, 14, c), s.p(7, 5, 10, 4, c), s.p(4, 8, 16, 1, tone(c, 0.35)), s.p(3, 11, 2, 11, tone(c, -0.15)), s.p(19, 11, 2, 11, tone(c, -0.3)); if (o.line) for (let x = 6; x < 20; x += 3) s.p(x, 9, 1, 13, o.line); if (o.v) for (let i = 0; i < 8; i += 1) s.p(8 + i / 2, 5 + i, 8 - i, 1, o.v); };
const SUIT: Record<SuitId, D> = {
  solito: (s) => { bust(s, "#6a8ab0"), s.disc(12, 5, 3, 1.6, "#e8b890"), s.p(9, 12, 7, 5, "#5a7898"); },
  grigio: (s) => { bust(s, "#8a8e9c", { v: "#ffffff" }), s.p(11, 7, 2, 9, "#3a4a8a"), s.dot(12, 18, "#3a3a48"); },
  felpa: (s) => { s.disc(12, 6, 6, 5, "#c84a4a"), s.disc(12, 7, 3.6, 3.4, "#5a1a24"), bust(s, "#e05a54"), s.p(7, 5, 10, 3, "#8a2a34"), s.p(10, 9, 1, 6, "#ffffff"), s.p(14, 9, 1, 5, "#ffffff"), s.p(8, 16, 9, 4, "#b83c40"); },
  papillon: (s) => { bust(s, "#2a2a3a", { v: "#ffffff" }), s.p(7, 6, 4, 5, "#ff5a8a"), s.p(14, 6, 4, 5, "#ff5a8a"), s.p(11, 7, 3, 3, "#c82a5a"), s.dot(8, 7, "#ffffff"), s.dot(9, 9, "#ffffff"), s.dot(15, 9, "#ffffff"), s.dot(16, 7, "#ffffff"); },
  cappotto: (s) => { bust(s, "#a87a4a", { v: "#3a2a24" }), s.p(5, 4, 4, 7, "#c8965c"), s.p(16, 4, 4, 7, "#8a6238"), s.p(4, 16, 16, 2, "#6a4a28"), s.p(11, 15, 3, 4, "#e0b050"); for (const y of [12, 20]) s.dot(9, y, "#3a2410"), s.dot(15, y, "#3a2410"); },
  maglione: (s) => { bust(s, "#3a9a6a"); for (let x = 5; x < 19; x += 1) s.dot(x, 11 + (x % 2), "#ffffff"), s.dot(x, 14 + ((x + 1) % 2), "#ff6a5a"), s.dot(x, 17 + (x % 2), "#ffe88a"); s.p(8, 4, 8, 3, "#2a7a50"); },
  spilla: (s) => { bust(s, "#4a5a8a", { v: "#e8ecf8" }), s.disc(17, 12, 2.6, 2.6, "#ffd23d"), s.disc(17, 12, 1.2, 1.2, "#ff4a5a"), s.dot(16, 11, "#ffffff"); },
  gessato: (s) => { bust(s, "#24284a", { line: "#6a74a8", v: "#ffffff" }), s.p(11, 6, 2, 10, "#c82a3a"), s.p(16, 12, 3, 2, "#ffffff"); },
};
const DRAW = { d: DOC, t: TONE, p: PREPS, s: SUIT } as const;
const icons = new Map<string, Pix>();
/** d:atto, t:tono, p:preparativo, s:vestito */
export function drawCourtIcon(g: G, id: string) {
  let s = icons.get(id);
  if (!s) {
    s = new Pix(IC, IC); s.a.fill(EMPTY);
    const [k, n] = id.split(":") as [keyof typeof DRAW, string];
    (DRAW[k] as Record<string, D>)[n]?.(s);
    icons.set(id, s);
  }
  const img = g.createImageData(IC, IC);
  const a = s.a;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < IC && y < IC && a[y * IC + x] !== EMPTY;
  for (let y = 0; y < IC; y += 1) for (let x = 0; x < IC; x += 1) {
    const i = y * IC + x;
    let c = a[i]!;
    if (c === EMPTY) { if (!(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue; c = 0x0c0a14; }
    img.data[i * 4] = c >> 16, (img.data[i * 4 + 1] = (c >> 8) & 255), (img.data[i * 4 + 2] = c & 255), (img.data[i * 4 + 3] = 255);
  }
  g.putImageData(img, 0, 0);
}
export const COURT_ICONS = [...DOC_KINDS.map((x) => `d:${x}`), ...TONE_IDS.map((x) => `t:${x}`), ...PREP_IDS.map((x) => `p:${x}`), ...SUIT_IDS.map((x) => `s:${x}`)];
export const hallSeed = (city: string, d: number) => hash(`${city}${d}`) % 9973;
