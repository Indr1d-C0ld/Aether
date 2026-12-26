// Il robot, disegnato pezzo per pezzo: cinquantasei parti, ognuna con la sua forma, montate su un corpo solo.
// La casa e il banco stanno in robot-room.ts, i posti da esplorare in robot-places.ts, il ring in robot-ring.ts.
import { COATS, PARTS, type CoatId, type Grade, type Mood, type PartId, type Shape, type SlotId } from "../../shared/robot.ts";
import { bayer, grain, hash, mix, Pix, tone, type C } from "./pix.ts";

export type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const coat = (k: CoatId): C => COATS[k][1];
const INK = "#1c2030", STEEL = "#aeb6c4", BRASS = "#d8a83a";
type Pt = [x: number, y: number];
/** Come sta: quanto è inclinato, come muove le braccia, dove guarda, se ha gli occhi chiusi. */
export type Pose = { lean?: number; arms?: number; look?: number; shut?: boolean; bob?: number; step?: number; talk?: boolean; glow?: C; up?: boolean };

// ------------------------------------------------------------------ misure
/** Larghezza e altezza del corpo e della testa, altezza delle gambe. */
const BODY: Partial<Record<PartId, Pt>> = { latta: [28, 22], tostapane: [32, 20], cassetta: [34, 20], radiosveglia: [34, 18], estintore: [20, 30], valigia: [32, 24], distributore: [30, 32], boa: [28, 28] };
const HEAD: Partial<Record<PartId, Pt>> = { barattolo: [18, 20], televisore: [28, 22], teiera: [26, 18], casco: [24, 20], lampada: [26, 18], centralina: [22, 20], acquario: [24, 21], registratore: [28, 17] };
const LEGS: Partial<Record<PartId, number>> = { ruote: 9, molle: 16, cingoli: 11, pattini: 17, scarpe: 18, treppiede: 20, ragno: 14, binario: 10 };
/** Dove stanno gli occhi, a che distanza dal centro e a che altezza dal fondo della testa. */
const EYE: Partial<Record<PartId, Pt>> = { barattolo: [4, 11], televisore: [5, 12], teiera: [5, 9], casco: [5, 9], lampada: [4, 6], centralina: [5, 13], acquario: [5, 10], registratore: [7, 9] };

const lit = (s: Pix, x: number, y: number, w: number, h: number, c: C) => s.box(x, y, w, h, c, 0.26);
const bolt = (s: Pix, x: number, y: number) => { s.p(x, y, 2, 2, "#e8ecf4"), s.dot(x + 1, y + 1, "#6a7288"); };
/** Ruggine, graffi o una lucidata: quanto è buono l'esemplare si vede. */
function finish(s: Pix, x: number, y: number, w: number, h: number, g: Grade, seed: number) {
  if (g <= 2) for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const z = grain(x + i, y + j, seed), q = grain((x + i) >> 2, (y + j) >> 1, seed + 3); if (q > (g === 1 ? 0.7 : 0.88) && z > 0.35) s.veil(x + i, y + j, 1, 1, "#8a4a24", 0.62); }
  if (g >= 4) for (let i = 0; i < Math.min(w, h) - 3; i += 1) s.veil(x + 3 + Math.floor(i * 0.5), y + h - 3 - i, 2, 1, "#ffffff", 0.34);
  if (g === 5) s.p(x + 1, y + h - 2, w - 2, 1, "#ffd23d"), s.p(x + 1, y + 1, w - 2, 1, "#fff0a8");
}

// ------------------------------------------------------------------ gambe (x al centro, y a terra)
function legs(s: Pix, k: PartId, x: number, y: number, c: C, t: number, step = 0) {
  const a = Math.sin(step) * 2, b = -a, up = (n: number) => Math.max(0, n);
  if (k === "ruote") { lit(s, x - 13, y - 9, 26, 4, c); for (const [i, d] of [-10, 10].entries()) { s.disc(x + d, y - 3, 3, 3, "#2a2e3c"), s.disc(x + d, y - 3, 1, 1, STEEL), s.dot(x + d + Math.cos(step * 2 + i) * 2, y - 3 + Math.sin(step * 2 + i) * 2, "#6a7288"); } s.p(x + 7, y - 6, 2, 2, "#c8504a"); }
  else if (k === "molle") { for (const [d, o] of [[-7, a], [7, b]] as const) { for (let i = 0; i < 6; i += 1) s.line(x + d - 4, y - 14 + i * 2 - up(o) * (i / 6), x + d + 4, y - 13 + i * 2 - up(o) * (i / 6), i % 2 ? "#8a92a4" : "#dce2ec"); s.p(x + d - 5, y - 2 - up(o), 10, 2, c), s.p(x + d - 5, y - 2 - up(o), 10, 1, tone(c, 0.3)); } lit(s, x - 12, y - 17, 24, 3, c); }
  else if (k === "cingoli") { for (const d of [-9, 9]) { s.p(x + d - 7, y - 9, 14, 9, "#262a38"), s.p(x + d - 6, y - 10, 12, 1, "#3a4054"), s.p(x + d - 6, y, 12, 1, "#141722"); for (let i = 0; i < 5; i += 1) { const q = (i * 3 + Math.floor(step * 2)) % 14; s.p(x + d - 7 + q, y - 10, 1, 2, "#6a7288"), s.p(x + d - 7 + ((14 - q) % 14), y - 1, 1, 2, "#6a7288"); } s.disc(x + d - 3, y - 5, 2, 2, c), s.disc(x + d + 3, y - 5, 2, 2, c), s.dot(x + d - 3, y - 5, INK), s.dot(x + d + 3, y - 5, INK); } lit(s, x - 6, y - 12, 12, 4, c); }
  else if (k === "pattini") { for (const [d, o] of [[-7, a], [7, b]] as const) { const q = y - up(o); s.cyl(x + d - 2, q - 17, 4, 9, STEEL), s.p(x + d - 4, q - 10, 9, 6, "#f4f0e8"), s.p(x + d + 3, q - 7, 4, 3, "#f4f0e8"), s.p(x + d - 4, q - 10, 9, 1, "#ffffff"), s.p(x + d - 2, q - 8, 5, 1, "#e87a9a"), s.p(x + d - 2, q - 6, 5, 1, "#e87a9a"), s.p(x + d - 5, q - 4, 12, 1, "#5a6274"); for (const w of [-3, 0, 4]) s.disc(x + d + w, q - 1, 1, 1, c); } }
  else if (k === "scarpe") { for (const [d, o] of [[-7, a], [7, b]] as const) { const q = y - up(o); s.cyl(x + d - 2, q - 18, 4, 12, STEEL), s.p(x + d - 2, q - 12, 4, 2, "#6a7288"), s.p(x + d - 4, q - 6, 10, 5, c), s.p(x + d - 4, q - 6, 6, 1, tone(c, 0.35)), s.p(x + d - 5, q - 1, 12, 1, "#f4f4f0"), s.p(x + d - 1, q - 6, 1, 3, "#ffffff"), s.p(x + d + 1, q - 5, 1, 2, "#ffffff"), s.p(x + d + 4, q - 4, 3, 2, "#f4f4f0"); } }
  else if (k === "treppiede") { s.line(x - 1, y - 20, x - 13, y - 1, "#c89a5a", 2), s.line(x, y - 20, x + 12, y - 1, "#8a6434", 2), s.line(x, y - 20, x, y - 1, "#a87c44", 2), s.p(x - 15, y - 1, 4, 1, INK), s.p(x + 11, y - 1, 4, 1, INK), s.p(x - 1, y - 1, 4, 1, INK), s.p(x - 7, y - 10, 15, 1, BRASS), lit(s, x - 6, y - 21, 12, 4, c); }
  else if (k === "ragno") { for (let i = 0; i < 6; i += 1) { const d = i < 3 ? -1 : 1, n = i % 3, o = Math.sin(step + n * 2 + (d > 0 ? 3 : 0)) * 1.6, kx = x + d * (13 + n * 3), ky = y - 13 + n * 2; s.line(x + d * 5, y - 9, kx, ky, tone(c, -0.15 + n * 0.1), 2), s.line(kx, ky, x + d * (12 + n * 4), y - 1 - up(o), tone(c, -0.3), 2), s.p(x + d * (12 + n * 4), y - 1 - up(o), 2, 1, INK); } lit(s, x - 8, y - 14, 16, 6, c); }
  else { lit(s, x - 14, y - 10, 28, 5, c), s.p(x - 16, y - 8, 2, 2, BRASS), s.p(x + 14, y - 8, 2, 2, BRASS); for (const d of [-9, 0, 9]) s.disc(x + d, y - 3, 3, 3, "#3a2a24"), s.ring(x + d, y - 3, 2, 2, "#c86a3a"), s.dot(x + d, y - 3, STEEL); const q = Math.cos(step * 1.4) * 2; s.p(x - 9 + q, y - 3, 18, 1, "#dce2ec"); }
  void t;
}

// ------------------------------------------------------------------ corpo (x al centro, y il fondo)
function trunk(s: Pix, k: PartId, x: number, y: number, c: C, t: number, g: Grade) {
  const [w, h] = BODY[k]!, x0 = x - w / 2, y0 = y - h;
  if (k === "latta") { s.cyl(x0, y0 + 2, w, h - 2, c, 0.3), s.p(x0 - 1, y0, w + 2, 3, tone(c, 0.2)), s.p(x0 - 1, y0 + 2, w + 2, 1, tone(c, -0.35)), s.p(x0 + 3, y0 + 6, w - 6, 11, "#f0e4c0"), s.p(x0 + 3, y0 + 6, w - 6, 1, "#c8504a"), s.p(x0 + 3, y0 + 16, w - 6, 1, "#c8504a"); for (const d of [6, 13, 20]) s.disc(x0 + d, y0 + 11, 2, 2, "#c88a4a"), s.dot(x0 + d, y0 + 11, "#8a5424"); }
  else if (k === "tostapane") { lit(s, x0, y0 + 2, w, h - 2, c), s.p(x0 + 2, y0, w - 4, 2, tone(c, 0.35)), s.p(x0 + 5, y0 + 1, w - 10, 2, "#1a1420"), s.p(x0 + w - 1, y0 + 6, 4, 3, INK); s.p(x0, y - 4, w, 3, tone(c, -0.35)); for (let i = 0; i < 4; i += 1) s.p(x0 + 4 + i * 6, y0 + 6, 3, 7, tone(c, -0.18)); const j = Math.max(0, Math.sin(t / 2600) - 0.9) * 40; s.p(x0 + 8, y0 - 3 - j, 13, 4, "#d89a54"), s.p(x0 + 9, y0 - 4 - j, 11, 1, "#8a5424"); }
  else if (k === "cassetta") { lit(s, x0, y0 + 3, w, h - 3, c), s.p(x0, y0 + 9, w, 1, tone(c, -0.45)), s.p(x - 7, y0, 14, 2, INK), s.p(x - 8, y0 + 1, 2, 3, INK), s.p(x + 6, y0 + 1, 2, 3, INK); for (const d of [-10, 8]) s.p(x + d, y0 + 8, 4, 4, BRASS), s.p(x + d + 1, y0 + 10, 2, 1, INK); s.p(x0 + 3, y0 + 13, w - 6, 1, tone(c, 0.2)); }
  else if (k === "radiosveglia") { lit(s, x0, y0, w, h, c), s.p(x0 + 3, y0 + 3, 20, 8, "#1a0c10"); s.g(x0 + 5, y0 + 5, 1, 4, "#ff4a3a"), s.g(x0 + 5, y0 + 5, 3, 1, "#ff4a3a"), s.g(x0 + 7, y0 + 5, 1, 4, "#ff4a3a"); if (Math.floor(t / 600) % 2 === 0) s.g(x0 + 10, y0 + 5, 1, 1, "#ff4a3a"), s.g(x0 + 10, y0 + 8, 1, 1, "#ff4a3a"); s.g(x0 + 13, y0 + 5, 1, 4, "#ff4a3a"), s.g(x0 + 16, y0 + 5, 4, 1, "#ff4a3a"), s.g(x0 + 16, y0 + 7, 4, 1, "#ff4a3a"), s.g(x0 + 19, y0 + 7, 1, 2, "#ff4a3a"), s.g(x0 + 16, y0 + 5, 1, 2, "#ff4a3a"); for (let i = 0; i < 5; i += 1) s.p(x0 + 25, y0 + 3 + i * 2, 6, 1, tone(c, -0.45)); s.disc(x0 + 7, y0 + 14, 2, 2, STEEL), s.disc(x0 + 14, y0 + 14, 2, 2, STEEL); }
  else if (k === "estintore") { const q = mix("#c83a34", c, 0.35); s.cyl(x0, y0 + 5, w, h - 5, q, 0.42), s.p(x0 + 2, y0 + 2, w - 4, 3, tone(q, 0.2)), s.p(x0 + 5, y0, w - 10, 3, STEEL), s.p(x0 + 2, y0 + 12, w - 4, 9, "#f4ecd8"), s.p(x0 + 4, y0 + 14, w - 8, 1, "#c83a34"), s.p(x0 + 4, y0 + 16, w - 10, 1, "#5a5a6a"), s.p(x0 + 4, y0 + 18, w - 9, 1, "#5a5a6a"), s.p(x0, y - 3, w, 2, tone(q, -0.4)); }
  else if (k === "valigia") { const q = mix("#a87444", c, 0.45); lit(s, x0, y0 + 2, w, h - 2, q), s.p(x - 5, y0, 10, 2, "#4a2c1c"), s.p(x0 + 5, y0 + 2, 3, h - 2, tone(q, -0.35)), s.p(x0 + w - 8, y0 + 2, 3, h - 2, tone(q, -0.35)), s.p(x0 + 6, y0 + 9, 1, 3, BRASS), s.p(x0 + w - 7, y0 + 9, 1, 3, BRASS); s.p(x - 6, y0 + 7, 11, 7, "#5a9ac8"), s.p(x - 5, y0 + 11, 9, 2, "#f0e4b0"), s.p(x - 1, y0 + 16, 7, 5, "#e8d8a8"), s.p(x, y0 + 17, 5, 1, "#c8504a"); for (const [i, j] of [[0, 2], [w - 3, 2], [0, h - 3], [w - 3, h - 3]] as const) s.p(x0 + i, y0 + j, 3, 3, BRASS); }
  else if (k === "distributore") { lit(s, x0, y0, w, h, c), s.p(x0 + 3, y0 + 3, 17, 17, "#142038"); for (let r = 0; r < 3; r += 1) for (let i = 0; i < 4; i += 1) s.p(x0 + 4 + i * 4, y0 + 4 + r * 5, 3, 4, ["#e85a4a", "#5ac88a", "#ffd23d", "#5a9ae0", "#e88ac8"][(i * 2 + r * 3) % 5]!); s.veil(x0 + 3, y0 + 3, 6, 17, "#c8e8ff", 0.2), s.p(x0 + 23, y0 + 5, 4, 6, INK), s.g(x0 + 24, y0 + 6, 2, 1, "#5aff9a"), s.p(x0 + 24, y0 + 14, 2, 3, STEEL), s.p(x0 + 4, y0 + 23, 18, 5, "#0e1220"), s.p(x0 + 4, y0 + 23, 18, 1, STEEL); }
  else { const q = mix("#e8743a", c, 0.35); for (let j = 0; j < h; j += 1) { const r = Math.sqrt(Math.max(0, 1 - ((j - h * 0.52) / (h * 0.56)) ** 2)) * (w / 2); for (let i = -Math.floor(r); i <= r; i += 1) s.dot(x + i, y0 + j, tone(j > h * 0.4 && j < h * 0.62 ? "#f4f0e4" : q, 0.26 - ((i + w / 2) / w) * 0.62)); } s.p(x - 3, y0 - 2, 6, 3, STEEL), bolt(s, x - 9, y - 7), bolt(s, x + 7, y - 7); }
  finish(s, x0 + 1, y0 + 3, w - 2, h - 4, g, hash(k) % 97);
}

// ------------------------------------------------------------------ testa (x al centro, y il fondo)
function head(s: Pix, k: PartId, x: number, y: number, c: C, t: number, g: Grade) {
  const [w, h] = HEAD[k]!, x0 = x - w / 2, y0 = y - h;
  if (k === "barattolo") { s.cyl(x0, y0 + 2, w, h - 2, c, 0.36), s.p(x0 - 1, y0, w + 2, 3, "#dce2ec"), s.p(x0 - 1, y0 + 2, w + 2, 1, "#8a92a4"), s.p(x0, y - 5, w, 3, "#8a3a24"), s.p(x0 + 4, y - 4, 3, 1, "#f0d8a0"), s.p(x0 + 9, y - 4, 5, 1, "#f0d8a0"), s.p(x0, y - 1, w, 1, tone(c, -0.45)); }
  else if (k === "televisore") { s.line(x - 1, y0, x - 8, y0 - 9, STEEL), s.line(x + 1, y0, x + 9, y0 - 8, STEEL), s.p(x - 9, y0 - 10, 2, 2, BRASS), s.p(x + 8, y0 - 9, 2, 2, BRASS), lit(s, x0, y0, w, h, c), s.p(x0 + 2, y0 + 3, 20, 15, "#0c1a24"), s.g(x0 + 3, y0 + 4, 18, 13, "#1e4a54", 200); for (let j = 0; j < 13; j += 2) s.veil(x0 + 3, y0 + 4 + j, 18, 1, "#8affe0", 0.1); s.disc(x0 + 25, y0 + 6, 1, 1, BRASS), s.disc(x0 + 25, y0 + 11, 1, 1, BRASS), s.p(x0 + 24, y0 + 15, 3, 1, INK), s.p(x0 + 24, y0 + 17, 3, 1, INK); }
  else if (k === "teiera") { for (let j = 3; j < h; j += 1) { const r = Math.min(10, 6 + Math.sqrt(Math.max(0, (j - 2) * (h + 3 - j))) * 0.62); for (let i = -Math.floor(r); i <= r; i += 1) s.dot(x + i, y0 + j, tone(c, 0.32 - ((i + 10) / 20) * 0.7)); } s.line(x + 9, y - 5, x + 14, y0 + 4, tone(c, -0.1), 2), s.p(x + 13, y0 + 3, 4, 2, tone(c, 0.2)), s.ring(x - 11, y - 8, 4, 5, tone(c, -0.35)), s.p(x - 7, y0 + 2, 14, 2, tone(c, 0.25)), s.p(x - 1, y0 - 1, 3, 3, BRASS); if (Math.sin(t / 1700) > 0.4) for (let i = 0; i < 3; i += 1) { const q = (t / 260 + i * 4) % 12; s.veil(x + 16 + Math.sin(q) * 2, y0 + 1 - q, 2, 2, "#ffffff", 0.5 - q * 0.035); } }
  else if (k === "casco") { for (let j = 0; j < h; j += 1) { const r = j < 11 ? Math.sqrt(Math.max(0, 1 - ((11 - j) / 11) ** 2)) * 12 : 12 - (j - 11) * 0.15; for (let i = -Math.floor(r); i <= r; i += 1) s.dot(x + i, y0 + j, tone(c, 0.36 - ((i + 12) / 24) * 0.7 - j * 0.006)); } s.p(x - 2, y0, 4, 7, "#f4f0e4"), s.p(x - 10, y0 + 7, 20, 8, "#18203a"), s.p(x - 10, y0 + 7, 20, 1, "#5a7ab0"), s.veil(x - 9, y0 + 8, 5, 6, "#a8d0ff", 0.3), s.p(x - 12, y - 3, 24, 2, tone(c, -0.45)); }
  else if (k === "lampada") { for (let j = 0; j < 14; j += 1) { const r = 4 + j * 0.65; for (let i = -Math.floor(r); i <= r; i += 1) s.dot(x + i, y0 + j, tone(c, 0.34 - ((i + r) / (2 * r)) * 0.66)); } s.p(x - 2, y0 - 3, 4, 4, INK), s.p(x - 12, y0 + 14, 25, 1, "#fff4c8"), s.g(x - 10, y0 + 15, 21, 1, "#ffe28a"), s.p(x - 1, y0 + 15, 3, 3, STEEL); }
  else if (k === "centralina") { lit(s, x0, y0, w, h, c), s.p(x0 + 3, y - 6, w - 6, 4, "#101624"); const n = Math.floor(t / 1400) % 7; for (let i = 0; i < 7; i += 1) s.g(x0 + 4 + i * 2, y - 5, 1, 2, i === n ? "#ffb03a" : "#4a3018"); s.p(x - 2, y0 - 3, 4, 3, STEEL), s.line(x, y0 - 3, x + 4, y0 - 8, "#5a6274"), s.g(x + 3, y0 - 9, 3, 2, "#ff5a4a"), bolt(s, x0 + 1, y0 + 1), bolt(s, x0 + w - 3, y0 + 1); }
  else if (k === "acquario") { s.disc(x, y - 10, 12, 10, "#5aa0c8"); for (let j = -10; j <= 10; j += 1) for (let i = -12; i <= 12; i += 1) { const q = Math.hypot(i / 12, j / 10); if (q < 0.94) s.dot(x + i, y - 10 + j, j < -4 ? tone("#b8dcec", -0.1 - q * 0.1) : mix("#3a8ab8", "#7ad0e0", 0.5 - i * 0.03 + bayer(x + i, y + j) * 0.12)); } s.p(x - 11, y - 14, 23, 1, "#e8fcff"), s.p(x - 8, y - 3, 17, 2, "#d8b06a"), s.p(x - 7, y - 4, 4, 1, c), s.p(x + 3, y - 5, 1, 2, "#4ab06a"), s.p(x + 5, y - 7, 1, 4, "#4ab06a"); for (let i = 0; i < 3; i += 1) { const q = (t / 330 + i * 3.3) % 10; s.dot(x - 5 + i * 5 + Math.sin(q) * 1, y - 4 - q, "#e8fcff"); } s.line(x - 8, y - 16, x - 5, y - 18, "#ffffff"), s.p(x - 7, y0 - 1, 14, 2, c), s.p(x - 8, y - 1, 16, 1, tone(c, -0.3)); }
  else { lit(s, x0, y0, w, h, c), s.p(x0 + 2, y0 + 3, w - 4, 10, "#e8e0cc"), s.p(x0 + 4, y0 + 4, w - 8, 8, "#1c1824"); for (const d of [-7, 7]) { s.disc(x + d, y - 9, 4, 4, "#f0ece0"), s.disc(x + d, y - 9, 3, 3, "#2a2430"); for (let i = 0; i < 3; i += 1) s.dot(x + d + Math.cos(t / 500 + i * 2.1) * 3, y - 9 + Math.sin(t / 500 + i * 2.1) * 3, "#ffffff"); } for (let i = 0; i < 5; i += 1) s.p(x0 + 4 + i * 4, y - 3, 3, 2, i === 1 ? "#ff5a4a" : INK); s.p(x0 + 5, y0 - 4, w - 10, 2, INK), s.p(x0 + 5, y0 - 3, 2, 3, INK), s.p(x0 + w - 7, y0 - 3, 2, 3, INK); }
  finish(s, x0 + 2, y0 + 2, w - 4, Math.max(4, h - 6), k === "acquario" ? 3 : g, hash(k) % 89);
}

// ------------------------------------------------------------------ occhi (x al centro, y all'altezza degli occhi, d dal centro)
function eyes(s: Pix, k: PartId, x: number, y: number, d: number, c: C, t: number, q: Pose, g: Grade) {
  const l = Math.round((q.look ?? 0) * 1.4), shut = q.shut || Math.sin(t / 1900 + 1) > 0.985, one = (f: (i: -1 | 1, X: number) => void) => { f(-1, x - d), f(1, x + d); };
  if (shut) return one((_, X) => { s.p(X - 3, y, 6, 1, INK), s.p(X - 2, y + 1, 4, 1, tone(c, -0.3)); });
  if (k === "bottoni") one((i, X) => { const r = i < 0 ? 4 : 3, a = i < 0 ? "#3a5a9a" : "#c8504a"; s.disc(X, y, r, r, a), s.ring(X, y, r - 1, r - 1, tone(a, 0.35)); for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, 1]] as const) s.dot(X + u + l, y + v, "#f4f0e4"); });
  else if (k === "diapositive") one((_, X) => { s.p(X - 5, y - 4, 10, 9, INK), s.disc(X, y, 3, 3, "#dcecff"), s.disc(X + l, y, 2, 2, "#5a8ac8"), s.g(X + l - 1, y - 1, 1, 1, "#ffffff"); });
  else if (k === "spie") one((_, X) => { s.disc(X, y, 3, 3, "#143a24"), s.g(X - 1 + l, y - 2, 3, 4, "#5aff9a"), s.g(X - 1 + l, y - 2, 1, 1, "#e0ffe8"); });
  else if (k === "binocolino") { s.p(x - d, y - 2, d * 2, 3, BRASS); one((_, X) => { s.box(X - 4, y - 4, 8, 9, BRASS, 0.3), s.disc(X, y, 3, 3, "#1a2440"), s.dot(X - 1 + l, y - 1, "#c8e8ff"), s.dot(X + l, y, "#8ab8ff"); }); s.line(x + d + 4, y + 2, x + d + 8, y + 9, "#e8dcc0"); }
  else if (k === "occhiali") { one((_, X) => { s.disc(X, y, 4, 4, "#e8f4ff"), s.ring(X, y, 4, 4, "#7a4a24"), s.p(X - 1 + l, y - 1, 2, 3, INK); }), s.p(x - 1, y - 1, 3, 2, "#f0ece0"), s.p(x - d - 7, y - 1, 3, 1, "#7a4a24"), s.p(x + d + 5, y - 1, 3, 1, "#7a4a24"); }
  else if (k === "fanale") { s.disc(x, y, 6, 6, STEEL), s.disc(x, y, 5, 5, "#fff4c0"), s.g(x - 3, y - 3, 7, 6, "#fff0a0"), s.p(x - 5, y, 11, 1, "#d8b04a"), s.p(x, y - 5, 1, 11, "#d8b04a"), s.g(x - 1 + l, y - 1, 3, 3, "#ffffff"); }
  else if (k === "gatto") one((i, X) => { const a = i < 0 ? "#ff6a3a" : "#ffb03a"; s.p(X - 3, y - 3, 7, 6, tone(a, -0.45)); for (let v = 0; v < 3; v += 1) for (let u = 0; u < 3; u += 1) s.g(X - 2 + u * 2, y - 2 + v * 2, 1, 1, tone(a, (u + v) % 2 ? 0.35 : 0)); s.g(X + l, y - 3, 1, 5, "#1a1018"); });
  else { s.cyl(x - 2, y - 18, 5, 16, STEEL), s.p(x - 5, y - 23, 11, 6, c), s.p(x - 5, y - 23, 11, 1, tone(c, 0.3)), s.disc(x + 3 + l, y - 20, 2, 2, "#1a2440"), s.dot(x + 3 + l, y - 21, "#c8e8ff"), one((_, X) => { s.p(X - 3, y - 1, 6, 3, INK), s.g(X - 1 + l, y, 2, 1, "#5ac8ff"); }); }
  if (g === 5) s.g(x + d + 3, y - 4, 1, 1, "#fff8c0");
}

// ------------------------------------------------------------------ voce (al centro del petto)
function voice(s: Pix, k: PartId, x: number, y: number, c: C, t: number, talk: boolean) {
  const v = talk ? Math.abs(Math.sin(t / 90)) : 0;
  if (k === "campanello") { s.disc(x, y, 4, 3, BRASS), s.p(x - 5, y + 2, 11, 2, tone(BRASS, -0.3)), s.p(x - 2, y - 2, 3, 1, "#fff0b0"), s.p(x, y - 4 + Math.round(v), 1, 2, INK); }
  else if (k === "citofono") { s.box(x - 5, y - 6, 11, 13, "#c8ccd4", 0.2); for (let i = 0; i < 3; i += 1) s.p(x - 3, y - 4 + i * 2, 7, 1, INK); s.p(x - 1, y + 3, 3, 2, "#e85a4a"), s.g(x + 3, y + 3, 1, 1, talk ? "#5aff9a" : "#2a4a34"); }
  else if (k === "armonica") { s.box(x - 8, y - 3, 17, 7, "#dce2ec", 0.3), s.p(x - 7, y, 15, 2, "#8a2a24"); for (let i = 0; i < 5; i += 1) s.p(x - 6 + i * 3, y, 2, 2, i === Math.floor(v * 4.9) && talk ? "#ffd23d" : INK); }
  else if (k === "cicalino") { s.disc(x, y, 4, 4, INK), s.disc(x, y, 1, 1, talk ? "#ffd23d" : "#5a6274"), s.p(x - 2, y - 3, 3, 1, "#4a5068"); }
  else if (k === "altoparlante") { s.box(x - 8, y - 7, 17, 15, "#2a2e3c", 0.3), s.disc(x, y, 6, 6, "#4a5068"), s.disc(x, y, 4 + Math.round(v), 4 + Math.round(v), "#1a1e2a"), s.disc(x, y, 1, 1, STEEL); for (const [i, j] of [[-7, -6], [7, -6], [-7, 6], [7, 6]] as const) s.dot(x + i, y + j, STEEL); }
  else if (k === "carillon") { s.box(x - 7, y - 4, 15, 9, "#8a3a5a", 0.3); s.tube(x - 5, y - 2, 11, 5, BRASS); for (let i = 0; i < 5; i += 1) s.dot(x - 4 + i * 2, y - 1 + ((i + Math.floor(t / 200)) % 3), INK); s.p(x + 8, y, 3, 1, STEEL), s.p(x + 10, y - 2, 1, 3, STEEL); }
  else if (k === "segreteria") { s.box(x - 8, y - 5, 17, 11, "#3a3440", 0.3), s.p(x - 6, y - 3, 8, 4, "#e8e0cc"), s.disc(x - 4, y - 1, 1, 1, INK), s.disc(x, y - 1, 1, 1, INK), s.g(x + 4, y - 3, 3, 3, talk || Math.floor(t / 700) % 2 ? "#ff4a3a" : "#5a1a18"), s.p(x - 6, y + 3, 3, 1, STEEL), s.p(x - 2, y + 3, 3, 1, STEEL); }
  else { s.p(x - 6, y - 5, 14, 10, "#d8ccb0"), s.p(x - 7, y - 6, 14, 10, "#faf4e4"), s.p(x - 5, y - 4, 9, 1, "#3a3440"), s.p(x - 5, y - 2, 6, 1, "#3a3440"), s.p(x - 5, y + 1, 8, 1, "#c8504a"); }
  void c;
}

// ------------------------------------------------------------------ braccia (dalle spalle, una per lato)
function arm(s: Pix, k: PartId, x: number, y: number, i: -1 | 1, c: C, up: number, t: number) {
  const ex = x + i * (5 + Math.abs(up) * 2), ey = y + 8 - up * 7, hx = ex + i * (1 + Math.abs(up) * 3), hy = ey + 7 - up * 12;
  const tube = (a: C) => { s.line(x, y, ex, ey, a, 3), s.line(ex, ey, hx, hy, tone(a, -0.12), 3), s.line(x, y, ex, ey, tone(a, 0.25), 1), s.disc(ex + 1, ey + 1, 2, 2, tone(a, -0.3)), s.disc(x + 1, y + 1, 2, 2, "#6a7288"); };
  const flip = up > 0.6 ? -1 : 1;
  if (k === "forchette") { tube(STEEL); for (const d of [-2, 0, 2]) s.p(hx + d, hy + (flip > 0 ? 3 : -7), 1, 6, "#eef2f8"); s.p(hx - 2, hy + (flip > 0 ? 2 : -2), 5, 2, "#c8d0dc"); }
  else if (k === "pinze") { tube(mix("#c83a34", c, 0.3)); s.line(hx, hy, hx - 3, hy + 6 * flip, "#5a6274", 2), s.line(hx + 1, hy, hx + 4, hy + 6 * flip, "#8a92a4", 2), s.p(hx - 2, hy + 6 * flip, 2, 2, "#3a4054"), s.p(hx + 3, hy + 6 * flip, 2, 2, "#3a4054"); }
  else if (k === "guanti") { tube(c); s.disc(hx + 1, hy + 3 * flip, 5, 5, "#d8604a"), s.disc(hx + 1 - i * 4, hy + 1 * flip, 2, 2, "#d8604a"), s.p(hx - 3, hy - 1 * flip, 8, 2, "#f0e4c0"); for (let j = 0; j < 3; j += 1) s.dot(hx - 1 + j * 2, hy + 4 * flip, "#f0b8a0"); }
  else if (k === "chele") { tube(BRASS); for (const d of [-1, 0, 1]) s.line(hx + 1, hy, hx + 1 + d * 5, hy + 4 * flip, "#e8ecf4", 2), s.line(hx + 1 + d * 5, hy + 4 * flip, hx + 1 + d * 2, hy + 8 * flip, "#a8b0c0", 1); s.disc(hx + 1, hy, 2, 2, "#c8504a"); }
  else if (k === "ombrello") { if (i < 0) { tube(STEEL), s.disc(hx + 1, hy + 2 * flip, 2, 2, STEEL); } else { s.line(x, y, x + 9, y - 2, STEEL, 2), s.p(x + 9, y - 26, 1, 34, "#7a4a24"), s.p(x + 9, y + 8, 4, 1, "#7a4a24"), s.p(x + 12, y + 6, 1, 2, "#7a4a24"); for (let j = 0; j < 9; j += 1) { const r = Math.sqrt(Math.max(0, 1 - ((8 - j) / 9) ** 2)) * 15; for (let u = -Math.floor(r); u <= r; u += 1) if (j < 7 || (Math.abs(u) + 2) % 6 > 1) s.dot(x + 9 + u, y - 27 + j, tone(Math.floor((u + 15) / 6) % 2 ? c : "#f4ecd8", 0.16 - ((u + 15) / 30) * 0.42)); } s.p(x + 9, y - 30, 1, 3, INK); } }
  else if (k === "pala") { tube("#5a4a44"); if (flip > 0) s.p(hx - 3, hy + 2, 9, 9, "#8a92a4"), s.p(hx - 3, hy + 2, 9, 1, "#dce2ec"), s.p(hx - 3, hy + 10, 9, 1, "#4a5068"), s.p(hx - 3, hy + 3, 1, 7, "#b8c0cc"); else s.p(hx - 3, hy - 9, 9, 9, "#8a92a4"), s.p(hx - 3, hy - 9, 9, 1, "#dce2ec"), s.p(hx - 3, hy - 1, 9, 1, "#4a5068"); }
  else if (k === "calamita") { tube(STEEL); const o = flip > 0 ? hy + 1 : hy - 9; s.p(hx - 4, o, 3, 9, "#d8483a"), s.p(hx + 3, o, 3, 9, "#d8483a"), s.p(hx - 3, flip > 0 ? o : o + 6, 8, 3, "#d8483a"), s.p(hx - 4, flip > 0 ? o + 7 : o, 3, 2, "#f0f4fa"), s.p(hx + 3, flip > 0 ? o + 7 : o, 3, 2, "#f0f4fa"); if (Math.floor(t / 500 + i) % 3 === 0) s.dot(hx, flip > 0 ? o + 10 : o - 2, "#e8ecf4"); }
  else { tube("#e8c8a0"); s.p(hx - 2, hy + (flip > 0 ? 1 : -4), 7, 4, "#f4dcb8"); for (let j = 0; j < 4; j += 1) s.p(hx - 2 + j * 2, hy + (flip > 0 ? 5 : -8), 1, 4 - (j % 3 === 0 ? 1 : 0), "#f4dcb8"); s.line(hx + 1, hy, hx + 1, y - 26, "#ffffff"), s.veil(hx + 1, y - 26, 1, Math.max(1, hy - y + 26), "#8a92a4", 0.7); }
}

// ------------------------------------------------------------------ pila (di fianco, dietro la spalla)
function cell(s: Pix, k: PartId, x: number, y: number, c: C, t: number) {
  if (k === "stilo") { for (let i = 0; i < 4; i += 1) s.cyl(x - 7 + i * 4, y - 13, 3, 13, i % 2 ? "#c87a3a" : "#3a4054"), s.p(x - 6 + i * 4, y - 14, 1, 1, "#f0e8d0"); s.p(x - 8, y - 8, 17, 2, "#58b86a"); }
  else if (k === "trattore") { s.box(x - 11, y - 14, 22, 14, "#24283a", 0.35), s.p(x - 11, y - 14, 22, 3, "#d8a83a"), s.p(x - 8, y - 17, 4, 3, "#c83a34"), s.p(x + 4, y - 17, 4, 3, STEEL), s.p(x - 7, y - 8, 14, 4, "#f0ece0"), s.p(x - 5, y - 6, 3, 1, INK), s.p(x + 3, y - 6, 3, 1, INK), s.p(x + 4, y - 7, 1, 3, INK); }
  else if (k === "dinamo") { s.disc(x, y - 8, 8, 8, "#5a6274"), s.ring(x, y - 8, 7, 7, STEEL), s.disc(x, y - 8, 3, 3, "#c87a3a"); for (let i = 0; i < 4; i += 1) s.line(x, y - 8, x + Math.cos(t / 240 + i * 1.57) * 6, y - 8 + Math.sin(t / 240 + i * 1.57) * 6, "#e8ecf4"); s.p(x - 6, y - 1, 13, 2, c); }
  else if (k === "limoni") { for (const [i, [u, v]] of ([[-6, -4], [0, -4], [6, -4], [-3, -10], [3, -10]] as Pt[]).entries()) s.disc(x + u, y + v, 3, 3, "#f4d83a"), s.dot(x + u - 1, y + v - 2, "#fffab0"), s.dot(x + u + 3, y + v, "#c8a01a"), s.p(x + u, y + v - 4, 1, 2, i % 2 ? "#c87a3a" : STEEL); s.sag(x - 6, y - 8, x + 6, y - 8, 2, "#c83a34"); }
  else if (k === "solare") { s.line(x, y, x, y - 8, STEEL, 2); for (let j = 0; j < 12; j += 1) s.p(x - 10 + Math.floor(j / 3), y - 19 + j, 17, 1, j % 4 === 0 ? "#8ab0e8" : "#1c3a7a"); for (let i = 0; i < 4; i += 1) s.line(x - 9 + i * 5, y - 19, x - 6 + i * 5, y - 8, "#8ab0e8"); s.p(x - 10, y - 20, 17, 1, "#e8ecf4"); }
  else if (k === "carica") { const a = Math.cos(t / 700); s.p(x - 6, y - 8, 8, 3, BRASS); const w = Math.max(1, Math.round(Math.abs(a) * 6)); for (const d of [-1, 1]) s.disc(x + 4, y - 7 + d * 5, Math.max(2, w), 4, BRASS), s.disc(x + 4, y - 7 + d * 5, Math.max(0, w - 3), 1, "#6a4a14"); s.p(x + 3, y - 9, 3, 5, tone(BRASS, 0.3)); }
  else if (k === "furgoncino") { s.box(x - 10, y - 16, 20, 16, "#e8e4d8", 0.25), s.p(x - 10, y - 9, 20, 3, "#5a9ac8"), s.p(x - 3, y - 14, 6, 3, "#5a9ac8"), s.p(x - 2, y - 13, 4, 1, "#ffffff"), s.p(x - 6, y - 18, 3, 2, "#c83a34"), s.p(x + 3, y - 18, 3, 2, INK); }
  else { s.box(x - 8, y - 16, 16, 16, "#c8a44a", 0.35); for (let j = 0; j < 16; j += 1) for (let i = 0; i < 16; i += 1) if (grain((x + i) >> 1, (y + j) >> 1, 7) > 0.66) s.veil(x - 8 + i, y - 16 + j, 1, 1, "#fff0b0", 0.4); s.disc(x, y - 8, 4, 4, "#101830"), s.g(x - 2, y - 10, 5, 5, mix("#3a8aff", "#a8f0ff", 0.5 + Math.sin(t / 500) * 0.5)), s.g(x - 1, y - 9, 2, 2, "#ffffff"); }
}

// ------------------------------------------------------------------ tutto insieme
/** Quanto è alto, dai piedi alla cima della testa. */
export const tall = (v: Shape) => { const b = v.body; return (b.gambe ? LEGS[b.gambe[0]]! : 6) + (b.corpo ? BODY[b.corpo[0]]![1] : 18) + 1 + (b.testa ? HEAD[b.testa[0]]![1] : 0); };
/** Il robot intero, con i piedi in (x, y). I pezzi che mancano sono tratteggi di gesso. */
export function bot(s: Pix, v: Shape, x: number, y: number, t: number, q: Pose = {}) {
  const b = v.body, has = (k: SlotId) => b[k], breath = q.bob ?? Math.round(Math.sin(t / 620) * 0.6), lh = b.gambe ? LEGS[b.gambe[0]]! : 12, step = q.step ?? 0, dx = Math.round((q.lean ?? 0) * 4), hx = Math.round((q.lean ?? 0) * 8), droop = v.mood === "stanco" || v.mood === "ammaccato" ? 1 : 0;
  const by = y - lh - breath + (step ? Math.round(Math.abs(Math.sin(step)) * -1) : 0), [bw, bh] = b.corpo ? BODY[b.corpo[0]]! : [26, 22], top = by - bh, hw = b.testa ? HEAD[b.testa[0]]! : ([18, 18] as Pt);
  if (b.pila) cell(s, b.pila[0], x + dx - bw / 2 - 5, by - 3, coat(b.pila[1]), t);
  if (b.gambe) legs(s, b.gambe[0], x, y, coat(b.gambe[1]), t, step); else chalk(s, x - 9, y - 12, 18, 12);
  if (b.corpo) trunk(s, b.corpo[0], x + dx, by, coat(b.corpo[1]), t, b.corpo[2]); else chalk(s, x - 13, by - 22, 26, 22);
  if (b.testa) s.p(x + dx - 3, top - 2, 7, 3, "#5a6274");
  const hy = top - 1 + droop;
  if (has("testa")) head(s, b.testa![0], x + hx, hy, coat(b.testa![1]), t, b.testa![2]); else chalk(s, x - 9, hy - 18, 18, 18);
  const e = b.testa ? EYE[b.testa[0]]! : ([4, 9] as Pt);
  if (b.occhi) eyes(s, b.occhi[0], x + hx - (b.testa?.[0] === "televisore" ? 2 : 0), hy - e[1], e[0], coat(b.occhi[1]), t, { ...q, shut: q.shut }, b.occhi[2]); void hw;
  // il petto: la voce sta sotto, o accanto a quello che il corpo ha già
  if (b.voce) voice(s, b.voce[0], x + dx + (b.corpo?.[0] === "distributore" ? 4 : 0), by - (b.corpo ? { latta: 5, tostapane: 6, cassetta: 5, radiosveglia: 3, estintore: 13, valigia: 6, distributore: 7, boa: 11 }[b.corpo[0] as "latta"]! : 10), coat(b.voce[1]), t, Boolean(q.talk));
  const lift = q.arms ?? 0, sway = Math.sin(t / 900) * 0.05;
  for (const i of [-1, 1] as const) if (b.braccia) arm(s, b.braccia[0], x + dx + i * (bw / 2 + (i < 0 ? 0 : -1)), top + 5, i, coat(b.braccia[1]), q.up ? 1 : lift * (i > 0 ? 1 : 0.7) + sway * i, t); else chalk(s, x + dx + (i < 0 ? -bw / 2 - 7 : bw / 2 + 2), top + 5, 5, 15);
}
function chalk(s: Pix, x: number, y: number, w: number, h: number) { const c = "#c8d8e8"; for (let i = 0; i < w; i += 1) if (i % 4 < 2) s.veil(x + i, y, 1, 1, c, 0.7), s.veil(x + i, y + h - 1, 1, 1, c, 0.7); for (let j = 0; j < h; j += 1) if (j % 4 < 2) s.veil(x, y + j, 1, 1, c, 0.7), s.veil(x + w - 1, y + j, 1, 1, c, 0.7); }

// ------------------------------------------------------------------ un pezzo da solo
export const PI_W = 56;
export const PI_H = 48;
const GROUND: Record<SlotId, [C, C]> = { testa: ["#243450", "#3a5474"], corpo: ["#3a2c44", "#5a4464"], gambe: ["#1e3048", "#34607a"], braccia: ["#3c2430", "#704050"], occhi: ["#1e2848", "#34487a"], voce: ["#34244c", "#5c4488"], pila: ["#2c2c3c", "#54566c"] };
/** "parte|vernice|grado|consumo|noto" */
export function drawPiece(g: G, id: string) {
  const [k, co, gr, worn] = id.split("|") as [PartId, CoatId, string, string], s = new Pix(PI_W, PI_H), slot = PARTS[k].slot, c = coat(co), n = Number(gr) as Grade, [a, b] = GROUND[slot]; s.self = 255;
  for (let y = 0; y < PI_H; y += 1) for (let x = 0; x < PI_W; x += 1) s.dot(x, y, y > 39 ? tone(b, -0.35 - (y - 40) * 0.03) : mix(a, b, Math.floor((1 - Math.hypot((x - 28) / 34, (y - 22) / 28) + (bayer(x, y) - 0.5) * 0.16) * 6) / 6));
  s.p(0, 39, PI_W, 1, tone(b, 0.12)); for (let i = -16; i <= 16; i += 1) s.veil(28 + i, 41, 1, 2, "#000000", 0.4 * (1 - Math.abs(i) / 17));
  const under = s.a.slice(), on = (x: number, y: number) => s.a[y * PI_W + x] !== under[y * PI_W + x];
  if (slot === "testa") head(s, k, 28, 41, c, 0, n); else if (slot === "corpo") trunk(s, k, 28, 41, c, 0, n); else if (slot === "gambe") legs(s, k, 28, 41, c, 0, 0);
  else if (slot === "braccia") arm(s, k, 19, k === "ombrello" ? 30 : 18, -1, c, 0, 0), arm(s, k, 34, k === "ombrello" ? 32 : 18, 1, c, 0, 0);
  else if (slot === "occhi") eyes(s, k, 28, k === "periscopio" ? 34 : 22, 8, c, 0, {}, n); else if (slot === "voce") voice(s, k, 28, 24, c, 0, false); else cell(s, k, 28, 40, c, 0);
  // ruggine e crepe solo dove c'è il pezzo
  if (slot !== "testa" && slot !== "corpo" && n === 1) for (let y = 4; y < 42; y += 1) for (let x = 2; x < 54; x += 1) if (on(x, y) && grain(x >> 1, y >> 1, 5) > 0.66) s.veil(x, y, 1, 1, "#8a4a24", 0.6);
  if (Number(worn) >= 60) for (const x0 of [0, 11]) for (let y = 6; y < 41; y += 1) { const x = 18 + x0 + Math.round(Math.abs(((y * 3 + x0) % 14) - 7) * 0.8); if (on(x, y)) s.dot(x, y, "#0c0e18"), on(x + 1, y) && s.veil(x + 1, y, 1, 1, "#ffffff", 0.5); }
  const col = ["", "#6a7288", "#a8b0c4", "#5aff9a", "#5ac8ff", "#ffd23d"][n]!; for (let i = 0; i < n; i += 1) s.p(3 + i * 4, 3, 3, 3, col), s.p(3 + i * 4, 3, 3, 1, tone(col, 0.4));
  s.develop(0), s.begin(), s.flush(g);
}

// ------------------------------------------------------------------ il ritratto
export const PO_W = 96;
export const PO_H = 112;
/** Un ritratto intero, per la Lega e gli altri giocatori: id = JSON di Shape. */
export function drawPortrait(g: G, id: string) {
  const v = JSON.parse(id) as Shape, s = new Pix(PO_W, PO_H), z = hash(id) % 6, [a, b] = ([["#1e2c4c", "#46608c"], ["#342048", "#74508c"], ["#1a3044", "#3a7088"], ["#3c2030", "#844a5c"], ["#2a2a48", "#5c5c94"], ["#2a2c3c", "#5e6278"]] as [C, C][])[z]!; s.self = 255;
  for (let y = 0; y < PO_H; y += 1) for (let x = 0; x < PO_W; x += 1) s.dot(x, y, y > 98 ? tone(b, -0.4) : mix(a, b, Math.floor((1.05 - Math.hypot((x - 48) / 58, (y - 52) / 66) + (bayer(x, y) - 0.5) * 0.14) * 7) / 7));
  s.p(0, 98, PO_W, 1, tone(b, 0.1)); for (let i = -26; i <= 26; i += 1) s.veil(48 + i, 102, 1, 3, "#000000", 0.4 * (1 - Math.abs(i) / 27));
  bot(s, v, 50, 103, 0, { bob: 0, look: 0 }); s.develop(0), s.begin(), s.flush(g);
}
