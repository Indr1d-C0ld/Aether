// La radio pirata, disegnata. Lo studio: ogni posto ha la sua struttura (la soffitta con le travi, la cantina con i piedi di
// chi passa, il campanile con la campana), e sopra ci stanno le pareti, la luce, gli attrezzi e la compagnia scelti da chi
// trasmette. Poi il nastro della diretta, la mappa con il cerchio della Guardia, le copertine dei dischi, le icone.
import type { Face } from "../../shared/crowd.ts";
import { CUES, CUE_IDS, GENRES, needle, type CueKind, type Genre, type Kit, type LiveSpec, type OnAirView, type PlaceId, type SetKey, type ShowId } from "../../shared/onair.ts";
import { sculpt } from "./blob.ts";
import { cat, person, under } from "./folk-art.ts";
import { bayer, grain, hash, mix, Pix, rnd, skyAt, tone, type C, type Sky } from "./pix.ts";
import { wordW, write } from "./towns-art.ts";

export const STU_W = 480;
export const STU_H = 190;
const F = 126;
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export type StudioView = { place: PlaceId; setup: Record<SetKey, string>; kit: Kit; hour: number; sky: string; on: boolean; power: number; discs: number; letters: number; guest: Face | null; genre: Genre | null; raid: boolean; ring: number; short: boolean };
export const studioOf = (v: OnAirView, guest: Face | null = null): StudioView => ({ place: v.place, setup: v.setup, kit: v.kit, hour: v.hour, sky: v.sky, on: Boolean(v.onNow), power: v.power, discs: v.discs.length, letters: v.letters.filter((l) => !l.done).length, guest, genre: v.onNow?.g ?? null, raid: Boolean(v.raid), ring: v.ring, short: v.short });
/** Dove si tocca. */
export const STUDIO_SPOTS = { microfono: { x: 206, y: 74, w: 44, h: 44 }, piatti: { x: 262, y: 96, w: 74, h: 28 }, palinsesto: { x: 88, y: 26, w: 66, h: 48 }, lettere: { x: 84, y: 92, w: 38, h: 52 }, trasmettitore: { x: 366, y: 60, w: 54, h: 78 }, finestra: { x: 268, y: 14, w: 86, h: 62 }, dischi: { x: 12, y: 74, w: 62, h: 66 }, ospite: { x: 350, y: 138, w: 46, h: 38 } };
export type StudioSpot = keyof typeof STUDIO_SPOTS;

const WIN = { x: 272, y: 18, w: 78, h: 54 };
export const LAMP: Record<string, C> = { rossa: "#ff3a4a", verde: "#4affa0", azzurra: "#4ad8ff", ambra: "#ffb42a", viola: "#c07aff" };
/** La città fuori: palazzi, finestre, e il traliccio della concorrenza che lampeggia. */
export function town(s: Pix, x: number, y: number, w: number, h: number, sky: Sky, seed: number, floor = 1) {
  s.self = 235;
  s.fade(x, y, w, h, sky.top, sky.low, 7);
  const r = rnd(seed);
  if (sky.night > 0.5 && !sky.grey) for (let i = 0; i < w * h * 0.006; i += 1) s.dot(x + r() * w, y + r() * h * 0.5, i % 3 ? "#8a94c8" : "#e8ecff");
  for (let k = 0; k < 2; k += 1) for (let u = x - 5; u < x + w; ) {
    const bw = 7 + r() * 13;
    const bh = ((k ? 10 : 20) + r() * h * 0.42) * floor;
    const [a, b] = [Math.max(x, u), Math.min(x + w, u + bw)];
    const c = k ? tone(sky.near, -0.1) : sky.far;
    if (b > a) { s.p(a, y + h - bh, b - a, bh, c), s.p(a, y + h - bh, b - a, 1, tone(c, 0.18)); for (let j = y + h - bh + 3; j < y + h - 2; j += 4) for (let i = a + 1; i < b - 2; i += 3) if (r() < 0.2 + sky.night * 0.34) s.p(i, j, 1, 2, sky.night > 0.4 ? ["#ffd880", "#ffb860", "#c8e0ff"][Math.floor(r() * 3)]! : tone(c, 0.14)); }
    u += bw + (k ? 1 : 0);
  }
  s.self = 0;
}
const frame = (s: Pix, c: C, w = WIN) => { s.p(w.x - 4, w.y - 4, w.w + 8, 4, c), s.p(w.x - 4, w.y - 4, w.w + 8, 1, tone(c, 0.35)), s.p(w.x - 4, w.y, 4, w.h, c), s.p(w.x - 4, w.y, 1, w.h, tone(c, 0.25)), s.p(w.x + w.w, w.y, 4, w.h, tone(c, -0.2)), s.p(w.x - 7, w.y + w.h, w.w + 14, 4, c), s.p(w.x - 7, w.y + w.h, w.w + 14, 1, tone(c, 0.4)), s.p(w.x - 7, w.y + w.h + 4, w.w + 14, 1, tone(c, -0.5)); };
const planks = (s: Pix, c: C, gapW = 17) => { for (let y = F; y < STU_H; y += 1) { const k = (y - F) / (STU_H - F); for (let x = 0; x < STU_W; x += 1) { const u = (x - 240) / (0.6 + k * 0.72); const b = Math.floor(u / gapW + 60); const q = tone(c, (grain(b, Math.floor((y - F + b * 11) / 24), 4) - 0.5) * 0.26 + (grain(Math.floor(u), y >> 1, 9) - 0.5) * 0.1); s.dot(x, y, Math.abs(u / gapW - Math.floor(u / gapW)) < 0.06 / (0.6 + k) ? tone(c, -0.45) : q); } } s.p(0, F, STU_W, 1, tone(c, -0.6)); };
const stones = (s: Pix, c: C, w: number, h: number, seed: number, y1 = F) => { s.p(0, 0, STU_W, y1, tone(c, -0.42)); for (let j = 0, y = 0; y < y1; j += 1, y += h) for (let x = -((j * 7 + seed) % w); x < STU_W; x += w) { const z = grain(x + seed, j, 3); const q = tone(c, (z - 0.5) * 0.3); s.p(x + 1, y + 1, w - 1, Math.min(h - 1, y1 - y - 1), q), s.p(x + 1, y + 1, w - 1, 1, tone(q, 0.16)), s.p(x + 1, Math.min(y1 - 1, y + h - 1), w - 1, 1, tone(q, -0.2)); if (z > 0.7) s.p(x + 3 + z * 4, y + 3, 3, 1, tone(q, -0.16)); } };

/** L'ossatura di ogni posto: muri, soffitto, pavimento, finestra. */
const SHELL: Record<PlaceId, (s: Pix, sky: Sky) => void> = {
  soffitta: (s, sky) => {
    s.wood(0, 0, STU_W, F, "#7a5a40", { step: 11, vert: false, seed: 3 });
    planks(s, "#7a5638");
    town(s, WIN.x, WIN.y, WIN.w, WIN.h, sky, 41);
    const [cx, cy] = [WIN.x + WIN.w / 2, WIN.y + WIN.h / 2];
    for (let y = WIN.y - 3; y < WIN.y + WIN.h + 3; y += 1) for (let x = WIN.x - 3; x < WIN.x + WIN.w + 3; x += 1) { const d = Math.hypot((x - cx) / (WIN.w / 2), (y - cy) / (WIN.h / 2)); if (d > 1) s.dot(x, y, tone("#7a5a40", (grain(x >> 3, Math.floor(y / 11), 5) - 0.5) * 0.15 - (Math.floor(y) % 11 === 0 ? 0.35 : 0))); else if (d > 0.9) s.dot(x, y, y < cy ? "#b88a5c" : "#5a3a24"); }
    s.p(cx - 1, WIN.y + 3, 2, WIN.h - 6, "#6a4428"), s.p(WIN.x + 4, cy - 1, WIN.w - 8, 2, "#6a4428"), s.p(cx - 1, WIN.y + 3, 1, WIN.h - 6, "#b88a5c"), s.p(WIN.x + 4, cy - 1, WIN.w - 8, 1, "#b88a5c");
    // le falde del tetto, che scendono dai lati, e le travi
    for (const d of [0, 1]) for (let j = 0; j < 92; j += 1) { const w = 88 - j * 0.96; const x = d ? STU_W - w : 0; s.p(x, j, w, 1, tone("#6a4a34", (Math.floor(j / 9) % 2 ? -0.08 : 0.02) - j * 0.001)); s.p(d ? x : w - 4, j, 4, 1, "#a87850"), s.p(d ? x : w - 1, j, 1, 1, "#3a2418"); }
    for (const x of [92, 236, 384]) s.p(x, 0, 9, 9, "#a87850"), s.p(x, 0, 9, 1, "#d8a878"), s.p(x, 9, 9, 1, "#3a2418");
    s.p(0, 9, STU_W, 5, "#8a6040"), s.p(0, 9, STU_W, 1, "#c8966a"), s.p(0, 14, STU_W, 2, "#3a2418");
  },
  cantina: (s, sky) => {
    stones(s, "#8a5a4a", 15, 7, 4);
    s.p(0, F, STU_W, STU_H - F, "#5a5650"); for (let i = 0; i < 3800; i += 1) s.dot(grain(i, 1) * STU_W, F + grain(i, 2) * (STU_H - F), tone("#5a5650", (grain(i, 3) - 0.5) * 0.3)); s.p(0, F, STU_W, 1, "#2a2624");
    for (const [x, y, w] of [[70, 168, 60], [330, 180, 70], [214, 176, 34]] as const) for (let j = 0; j < 4; j += 1) s.p(x + j * 2, y + j, w - j * 5, 1, "#3e4650");
    // la finestrella in alto: dal marciapiede si vedono solo i piedi
    const b = { x: WIN.x, y: 18, w: WIN.w, h: 26 };
    s.self = 235, s.fade(b.x, b.y, b.w, b.h, sky.mid, sky.low, 6), s.p(b.x, b.y + b.h - 6, b.w, 6, "#6a6a74"), s.p(b.x, b.y + b.h - 6, b.w, 1, "#a0a0aa"), (s.self = 0);
    frame(s, "#6a6e78", b); for (let i = 1; i < 7; i += 1) s.p(b.x + i * 11, b.y, 2, b.h, "#3a3e48"), s.p(b.x + i * 11, b.y, 1, b.h, "#8a8e98");
    // i tubi
    s.tube(0, 8, STU_W, 6, "#8a6a5a"), s.tube(0, 3, STU_W, 4, "#6a7a88"); for (const x of [54, 190, 372]) s.box(x, 6, 7, 10, "#b08a70", 0.3); s.p(430, 14, 5, F - 14, "#8a6a5a"), s.p(430, 14, 1, F - 14, "#c09a84"), s.disc(432, 70, 6, 6, "#c83a3a"), s.disc(432, 70, 3, 3, "#8a5a4a");
  },
  tetto: (s, sky) => {
    town(s, 0, 0, STU_W, F, sky, 77, 1.6);
    s.p(0, 88, STU_W, F - 88, "#8a6458"), stones2(s); s.p(0, 86, STU_W, 5, "#b0a89c"), s.p(0, 86, STU_W, 1, "#e0d8cc"), s.p(0, 91, STU_W, 1, "#4a3a34");
    s.p(0, F, STU_W, STU_H - F, "#4a4c58"); for (let i = 0; i < 5200; i += 1) s.dot(grain(i, 1) * STU_W, F + grain(i, 2) * (STU_H - F), ["#3c3e4a", "#5e606c", "#74768a"][i % 3]!);
    s.p(0, F, STU_W, 1, "#1c1c26");
    // comignoli, e un telo tirato sopra il banco
    for (const [x, h] of [[24, 34], [440, 42]] as const) s.box(x, 88 - h + 6, 18, h, "#9a5a48", 0.25), s.p(x - 2, 88 - h + 4, 22, 3, "#c8887a"), s.p(x + 3, 88 - h - 3, 4, 8, "#6a4a44"), s.p(x + 11, 88 - h - 3, 4, 8, "#6a4a44");
    for (let i = 0; i < 268; i += 1) { const y = 6 + Math.sin((i / 267) * Math.PI) * 7; s.p(104 + i, y, 1, 7, Math.floor(i / 16) % 2 ? "#d8c8a0" : "#c85a48"), s.p(104 + i, y, 1, 1, "#fff0d0"), s.p(104 + i, y + 7, 1, 1, "#5a3028"); }
    for (const x of [104, 370]) s.p(x, 8, 3, F + 20, "#7a5a40"), s.p(x, 8, 1, F + 20, "#c09a70");
  },
  cisterna: (s, sky) => {
    for (let x = 0; x < STU_W; x += 1) { const k = Math.sin((x / STU_W) * Math.PI); s.p(x, 0, 1, F, tone("#4a7a80", -0.34 + k * 0.4 + (Math.floor(x / 48) % 2 ? 0.02 : -0.02))); }
    for (let x = 0; x < STU_W; x += 48) { s.p(x, 0, 2, F, "#2c4c54"), s.p(x + 2, 0, 1, F, "#8ab8b8"); for (let y = 6; y < F; y += 9) s.dot(x + 5, y, "#a8d0d0"), s.dot(x - 4, y, "#a8d0d0"), s.dot(x + 5, y + 1, "#24404a"); }
    for (const y of [40, 82]) s.p(0, y, STU_W, 2, "#2c4c54"), s.p(0, y + 2, STU_W, 1, "#8ab8b8"); for (let i = 0; i < 26; i += 1) { const x = grain(i, 5) * STU_W; const y = 42 + grain(i, 6) * 40; for (let j = 0; j < 8 + grain(i, 7) * 22; j += 1) s.veil(x, y + j, 1 + (i % 2), 1, "#8a4a2a", 0.4 - j * 0.012); }
    s.p(0, F, STU_W, STU_H - F, "#5a6a70"); for (let y = F; y < STU_H; y += 4) for (let x = (y % 8) * 2; x < STU_W; x += 8) s.p(x, y, 4, 1, "#86989c"), s.p(x, y + 1, 4, 1, "#38464c"); s.p(0, F, STU_W, 1, "#1c2a30");
    town(s, WIN.x, WIN.y, WIN.w, WIN.h, sky, 9, 0.62); round(s, "#8aa8a8", "#4a7a80");
  },
  fabbrica: (s, sky) => {
    stones(s, "#7a6a64", 18, 8, 9);
    s.p(0, F, STU_W, STU_H - F, "#66605e"); for (let i = 0; i < 3000; i += 1) s.dot(grain(i, 1) * STU_W, F + grain(i, 2) * (STU_H - F), tone("#66605e", (grain(i, 3) - 0.5) * 0.26)); for (let x = -40; x < STU_W; x += 96) s.line(x + 60, F, x, STU_H, "#4a4644"); s.p(0, F, STU_W, 1, "#2a2624"), s.p(20, 178, 440, 3, "#d8a82a"); for (let x = 20; x < 460; x += 14) s.p(x, 178, 6, 3, "#2a2624");
    const b = { x: 170, y: 14, w: 196, h: 62 };
    town(s, b.x, b.y, b.w, b.h, sky, 23); frame(s, "#4a5058", b); for (let x = 0; x <= b.w; x += 14) s.p(b.x + x, b.y, 2, b.h, "#3a4048"), s.p(b.x + x, b.y, 1, b.h, "#7a828c"); for (let y = 0; y <= b.h; y += 12) s.p(b.x, b.y + y, b.w, 2, "#3a4048"), s.p(b.x, b.y + y, b.w, 1, "#7a828c");
    for (const [x, y] of [[3, 1], [8, 3], [11, 0], [5, 4]] as const) s.p(b.x + 2 + x * 14, b.y + 2 + y * 12, 12, 10, "#5a6a70"), s.line(b.x + 4 + x * 14, b.y + 4 + y * 12, b.x + 11 + x * 14, b.y + 10 + y * 12, "#8a9aa0");
    // la gru a ponte e la catena
    s.p(0, 4, STU_W, 6, "#c8902a"), s.p(0, 4, STU_W, 1, "#ffd070"), s.p(0, 10, STU_W, 1, "#5a3a10"); for (let y = 10; y < 44; y += 3) s.p(142 + (y % 2), y, 2, 2, "#9aa2ae"); s.p(140, 44, 6, 2, "#9aa2ae"), s.p(144, 46, 2, 5, "#9aa2ae"), s.p(140, 50, 5, 2, "#9aa2ae");
  },
  barca: (s, sky) => {
    s.wood(0, 0, STU_W, F, "#8a5a3a", { step: 13, vert: false, seed: 8 }); for (let y = 12; y < F; y += 13) for (let x = 10; x < STU_W; x += 34) s.dot(x, y - 4, "#e8c080");
    planks(s, "#a07448", 13);
    s.p(0, 0, STU_W, 8, "#e8e0cc"), s.p(0, 8, STU_W, 2, "#a89a80"); for (let x = 16; x < STU_W; x += 62) s.p(x, 0, 8, 10, "#c8bca0"), s.p(x, 0, 1, 10, "#fff8e8");
    // gli oblò: fuori, il porto che dondola
    s.self = 235, s.fade(WIN.x, WIN.y, WIN.w, WIN.h, sky.top, sky.low, 7), s.fade(WIN.x, WIN.y + 34, WIN.w, WIN.h - 34, mix(sky.low, "#1c4a6a", 0.6), "#12304a", 5), s.p(WIN.x + 48, WIN.y + 24, 16, 10, sky.near), s.p(WIN.x + 54, WIN.y + 14, 2, 10, sky.near), (s.self = 0);
    round(s, "#d8a850", "#8a5a3a");
    for (const x of [40, 446]) { s.disc(x, 46, 15, 15, "#b8863c"), s.disc(x, 46, 12, 12, sky.low), s.p(x - 11, 50, 23, 6, "#1c4a6a"), s.ring(x, 46, 14, 14, "#f0c878"); }
    s.disc(422, 104, 12, 12, "#f0ece0"), s.disc(422, 104, 6, 6, "#8a5a3a"); for (const [x, y] of [[-10, -3], [7, -3], [-2, -11], [-2, 7]] as const) s.p(422 + x, 104 + y, 5, 5, "#d83a3a");
  },
  campanile: (s, sky) => {
    stones(s, "#9a9080", 26, 13, 5);
    s.p(0, F, STU_W, STU_H - F, "#8a8272"); for (let j = 0, y = F; y < STU_H; j += 1, y += 9 + j * 2) for (let x = -(j % 2) * 20; x < STU_W; x += 44 + j * 4) s.p(x + 1, y + 1, 42 + j * 4, 8 + j * 2, tone("#8a8272", (grain(x, j, 2) - 0.5) * 0.2)), s.p(x + 1, y + 1, 42 + j * 4, 1, "#b0a892"); s.p(0, F, STU_W, 1, "#3a342a");
    // l'arco aperto, e la campana
    town(s, WIN.x - 4, 8, WIN.w + 8, 74, sky, 55, 0.5);
    for (let j = 0; j < 30; j += 1) { const w = Math.sqrt(1 - ((29 - j) / 30) ** 2) * (WIN.w / 2 + 4); const cx = WIN.x + WIN.w / 2; s.p(WIN.x - 4, 8 + j, cx - w - WIN.x + 4, 1, "#7e7566"), s.p(cx + w, 8 + j, WIN.x + WIN.w + 4 - cx - w, 1, "#7e7566"), s.p(cx - w - 2, 8 + j, 2, 1, "#c8bea8"), s.p(cx + w, 8 + j, 2, 1, "#5a5244"); }
    s.p(WIN.x - 6, 38, 2, 44, "#c8bea8"), s.p(WIN.x + WIN.w + 4, 38, 2, 44, "#5a5244"), s.p(WIN.x - 12, 80, WIN.w + 24, 5, "#b0a690"), s.p(WIN.x - 12, 80, WIN.w + 24, 1, "#e0d8c4");
    s.wood(180, 0, 90, 7, "#6a4a30", { step: 7, seed: 2 });
  },
  roulotte: (s, sky) => {
    s.p(0, 0, STU_W, F, "#d8ccb0"); for (let y = 0; y < F; y += 1) if (y % 6 === 0) s.p(0, y, STU_W, 1, "#c0b294"); for (let x = 7; x < STU_W; x += 22) for (let y = 14; y < 78; y += 18) s.p(x, y + (x % 3), 2, 4, "#e0906a"), s.p(x + 1, y - 2 + (x % 3), 1, 8, "#e8b088");
    s.p(0, 84, STU_W, F - 84, "#a8693c"), s.p(0, 83, STU_W, 2, "#e8b070"); for (let x = 0; x < STU_W; x += 36) s.p(x, 86, 1, F - 86, "#7a4526"), s.p(x + 30, 100, 3, 6, "#e0c070");
    s.p(0, F, STU_W, STU_H - F, "#7a8a6a"); for (let y = F; y < STU_H; y += 8) for (let x = 0; x < STU_W; x += 8) if (((x + y - F) >> 3) % 2) s.p(x, y, 8, 8, "#a8b490"); s.p(0, F, STU_W, 1, "#3a3a2a");
    for (let j = 0; j < 40; j += 1) { const w = 40 - Math.sqrt(1600 - (40 - j) ** 2); s.p(0, j, w, 1, "#8a7a5c"), s.p(STU_W - w, j, w, 1, "#8a7a5c"), s.p(w, j, 1, 1, "#f8f0d8"), s.p(STU_W - w - 1, j, 1, 1, "#f8f0d8"); }
    const b = { x: 262, y: 24, w: 98, h: 42 };
    town(s, b.x, b.y, b.w, b.h, sky, 12, 0.6); frame(s, "#c8ccd4", b); for (const x of [b.x - 2, b.x + b.w - 14]) for (let i = 0; i < 16; i += 1) s.p(x + i, b.y - 3, 1, b.h - 4 + (i % 4), i % 4 < 2 ? "#e8785a" : "#c85a44");
  },
};
function stones2(s: Pix) { for (let j = 0, y = 92; y < F; j += 1, y += 6) for (let x = -(j % 2) * 7; x < STU_W; x += 14) { const c = tone("#9a5e4e", (grain(x, j, 6) - 0.5) * 0.28); s.p(x + 1, y, 13, 5, c), s.p(x + 1, y, 13, 1, tone(c, 0.14)); } }
/** Un oblò grande, con la ghiera e i bulloni. */
function round(s: Pix, rim: C, wall: C) {
  const [cx, cy, rx, ry] = [WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, WIN.w / 2, WIN.h / 2];
  for (let y = WIN.y - 2; y <= WIN.y + WIN.h + 2; y += 1) for (let x = WIN.x - 2; x <= WIN.x + WIN.w + 2; x += 1) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d > 1.02) s.dot(x, y, tone(wall, (grain(x >> 2, y >> 2, 4) - 0.5) * 0.08)); else if (d > 0.84) s.dot(x, y, tone(rim, (cy - y) / 90 + (d > 0.98 ? -0.3 : d < 0.87 ? -0.35 : 0))); }
  for (let i = 0; i < 12; i += 1) { const a = i / 1.91; s.dot(cx + Math.cos(a) * rx * 0.93, cy + Math.sin(a) * ry * 0.93, tone(rim, 0.5)); }
}

/** Quello che si mette al muro, dietro il banco. */
const WALL: Record<string, (s: Pix) => void> = {
  uova: (s) => { panel(s, "#a89a84"); for (let y = 26; y < 108; y += 7) for (let x = 162; x < 262; x += 7) s.disc(x + 3, y + 3, 2.4, 2.4, "#c4b69e"), s.dot(x + 2, y + 2, "#e8dcc4"), s.p(x + 2, y + 6, 4, 1, "#7a6e5a"); },
  manifesti: (s) => { const l: [number, number, C, C][] = [[161, 24, "#d83a4a", "#ffe0a0"], [193, 28, "#1c2a5a", "#4ad8ff"], [226, 23, "#e8b030", "#3a1a2a"], [164, 66, "#2a5a4a", "#ff8ac8"], [197, 70, "#ece4d0", "#c83a3a"], [230, 65, "#5a2a7a", "#b4ff5a"]]; l.forEach(([x, y, c, d], i) => { s.veil(x + 2, y + 2, 29, 39, "#04060c", 0.5), s.p(x, y, 29, 38, c), s.p(x, y, 29, 1, tone(c, 0.3)); if (i % 3 === 0) for (let k = 0; k < 9; k += 1) { const a = k / 1.43; s.line(x + 14, y + 16, x + 14 + Math.cos(a) * 12, y + 16 + Math.sin(a) * 12, d); } else if (i % 3 === 1) s.disc(x + 14, y + 15, 9, 9, d), s.disc(x + 14, y + 15, 5, 5, c), s.dot(x + 14, y + 15, d); else for (let k = 0; k < 6; k += 1) s.p(x + 4 + k * 4, y + 24 - ((k * 7) % 5) * 3, 3, 3 + ((k * 7) % 5) * 3, d); s.p(x + 4, y + 30, 21, 2, d), s.p(x + 7, y + 34, 14, 1, d); s.dot(x + 1, y + 1, "#f0f0f0"), s.dot(x + 27, y + 1, "#f0f0f0"); }); },
  sughero: (s) => { panel(s, "#b08048"); for (let i = 0; i < 2200; i += 1) s.dot(162 + grain(i, 1) * 100, 24 + grain(i, 2) * 84, ["#8a5e30", "#d0a068", "#9a6c3a"][i % 3]!); for (const [x, y] of [[211, 22], [211, 66]] as const) s.p(x, y, 1, 44, "#6a4424"); s.p(161, 66, 102, 1, "#6a4424"); },
  velluto: (s) => { for (let i = 0; i < 106; i += 1) { const h = 96; s.p(158 + i, 20, 1, h, tone("#8a1c38", Math.sin(i * 0.62) * 0.3 - 0.05)); } s.p(154, 17, 114, 3, "#d8a840"), s.p(154, 17, 114, 1, "#ffe8a0"); for (let i = 0; i < 106; i += 4) s.p(158 + i, 114, 2, 3, "#d8a840"); },
  graffiti: (s) => { const w = "ONDA"; [...w].forEach((ch, i) => { for (const [d, c] of [[3, "#1a1626"], [1.5, "#ff5ac8"], [0, "#ffe23d"]] as const) big(s, 161 + i * 25 + d, 40 + (i % 2) * 6 + d, ch, c); }); for (let i = 0; i < 60; i += 1) s.dot(158 + grain(i, 3) * 106, 26 + grain(i, 4) * 80, ["#4ad8ff", "#ff5ac8", "#b4ff5a"][i % 3]!); for (const x of [170, 204, 241]) for (let j = 0; j < 14 + (x % 9); j += 1) s.p(x, 84 + j, 1, 1, "#ff5ac8"); s.line(160, 96, 262, 92, "#4ad8ff", 2), s.line(256, 86, 264, 92, "#4ad8ff", 2), s.line(256, 99, 264, 92, "#4ad8ff", 2); },
};
const panel = (s: Pix, c: C) => { s.veil(160, 24, 108, 90, "#04060c", 0.4), s.p(158, 20, 106, 92, tone(c, -0.3)), s.p(158, 20, 106, 1, tone(c, 0.3)), s.p(160, 22, 102, 88, c); };
const GLYPH: Record<string, string[]> = { O: ["01110", "11011", "11011", "11011", "01110"], N: ["10011", "11011", "11111", "11011", "11001"], D: ["11110", "11011", "11011", "11011", "11110"], A: ["01110", "11011", "11111", "11011", "11011"] };
const big = (s: Pix, x: number, y: number, ch: string, c: C) => GLYPH[ch]!.forEach((r, j) => [...r].forEach((b, i) => b === "1" && s.p(x + i * 4.4, y + j * 7, 5, 8, c)));

const LIGHTS: Record<string, (s: Pix) => void> = {
  nuda: (s) => { s.p(180, 0, 1, 26, "#2a2430"), s.p(178, 26, 5, 4, "#8a7a5a"), s.g(177, 30, 7, 7, "#fffbe0"), s.g(178, 37, 5, 1, "#ffe8a0"); },
  scrivania: (s) => { s.disc(140, 119, 6, 2, "#1e6a5a"), s.line(140, 117, 146, 101, "#d8dce0", 1), s.line(146, 101, 158, 94, "#d8dce0", 1); for (let i = 0; i < 6; i += 1) s.p(156 - i, 92 + i, 8 + i * 2, 1, tone("#2a9a7a", 0.2 - i * 0.06)); s.g(152, 98, 17, 1, "#fffbe0"); },
  lucine: (s) => { for (const [a, b] of [[96, 212], [212, 330], [330, 440]] as const) s.sag(a, 15, b, 15, 13, "#2a3a2a"); for (let i = 0; i < 44; i += 1) { const x = 98 + i * 7.8; const [a, b] = x < 212 ? [96, 212] : x < 330 ? [212, 330] : [330, 440]; const k = (x - a) / (b - a); s.g(x, 16 + Math.sin(k * Math.PI) * 13, 2, 2, ["#ffd23d", "#ff6a8a", "#4ad8ff", "#8aff8a"][i % 4]!); } },
  sfera: (s) => { s.p(254, 0, 1, 14, "#8a8a9a"); for (let y = -11; y <= 11; y += 1) for (let x = -11; x <= 11; x += 1) if (x * x + y * y <= 121) s.dot(254 + x, 25 + y, tone(["#a8b8d8", "#7a8ab0", "#e8f0ff", "#c89ad8"][(Math.floor((x + 20) / 3) * 5 + Math.floor((y + 20) / 3) * 3) % 4]!, (-x - y) / 40)); },
};
const PALS: Record<string, (s: Pix, t: number) => void> = {
  nessuno: () => {},
  gatto: (s, t) => cat(s, 178, 118, "#5a5466", Math.floor(t / 11000) % 3 !== 0, Math.sin(t / 520)),
  pianta: (s) => { s.p(120, 140, 17, 16, "#c83a3a"), s.p(120, 140, 17, 2, "#ff8a7a"), s.p(133, 142, 4, 14, "#8a2020"), s.line(120, 141, 128, 133, "#c8ccd8"); const r = rnd(8); for (let i = 0; i < 9; i += 1) { const a = -0.3 - r() * 2.5; const l = 14 + r() * 16; const [x, y] = [128 + Math.cos(a) * l, 138 + Math.sin(a) * l]; s.line(128, 139, x, y, "#2a6a3a"); sculpt(s, [{ x, y, rx: 5, ry: 2.4, a: a + 0.4, c: i % 2 ? "#4aa85a" : "#3a8a4a" }], { line: 0.35 }); } },
  pappagallo: (s, t) => { const b = Math.sin(t / 260) > 0.7 ? 1 : 0; s.p(352, 66, 1, 52, "#c8ccd8"), s.p(344, 90, 17, 2, "#a87840"); sculpt(s, [{ x: 352, y: 80, rx: 5, ry: 8, a: 0.15, c: "#e83a4a" }, { x: 353, y: 71 + b, rx: 4, ry: 4, z: 2, c: "#e83a4a" }, { x: 356, y: 82, rx: 2.4, ry: 6, a: 0.2, z: 3, c: "#3a8ae8" }, { x: 352, y: 95, rx: 1.6, ry: 6, c: "#ffc83a" }], { line: 0.4 }); s.p(348, 70 + b, 3, 2, "#fff4d8"), s.p(346, 71 + b, 3, 2, "#3a3440"), s.dot(350, 70 + b, "#12101a"); },
  robot: (s, t) => { const x = 128; const y = 156; under(s, x, y + 1, 9, 0.4); s.p(x - 6, y - 5, 4, 5, "#7a8494"), s.p(x + 2, y - 5, 4, 5, "#7a8494"), s.box(x - 7, y - 18, 14, 13, "#b0b8c8", 0.3), s.p(x - 4, y - 15, 8, 5, "#2a3444"), s.box(x - 5, y - 27, 11, 8, "#c8d0dc", 0.3), s.p(x, y - 31, 1, 4, "#8a929e"); const k = Math.floor(t / 700) % 3; s.self = 255, s.p(x - 3, y - 24, 2, 2, "#ffb42a"), s.p(x + 2, y - 24, 2, 2, "#ffb42a"), s.p(x - 3 + k * 2, y - 13, 2, 1, "#4affa0"), s.dot(x, y - 32, Math.floor(t / 500) % 2 ? "#ff4a5a" : "#5a1a20"), (s.self = 0), s.line(x - 7, y - 16, x - 11, y - 9 + Math.sin(t / 300) * 2, "#8a929e", 2), s.line(x + 6, y - 16, x + 11, y - 10, "#8a929e", 2); },
};

function deck(s: Pix, v: StudioView) {
  // il banco: un tavolo lungo, visto di fronte
  const [x, y, w] = [132, 118, 222];
  s.veil(x - 4, y + 42, w + 10, 5, "#04060c", 0.5);
  s.depth = 162;
  s.wood(x, y, w, 7, "#9a6a44", { step: 7, seed: 5 }), s.p(x, y, w, 1, "#e8b880"), s.p(x, y + 7, w, 2, "#2a160c");
  for (const dx of [5, w - 52]) { s.wood(x + dx, y + 9, 46, 34, "#6a4430", { step: 11, seed: dx }); s.p(x + dx, y + 9, 1, 34, "#a87850"), s.p(x + dx + 45, y + 9, 1, 34, "#2a160c"); for (let j = 0; j < 3; j += 1) s.p(x + dx + 4, y + 12 + j * 10, 38, 8, "#7e5438"), s.p(x + dx + 4, y + 12 + j * 10, 38, 1, "#b0805a"), s.p(x + dx + 19, y + 15 + j * 10, 8, 2, "#e0c070"); }
  s.p(x + 52, y + 9, w - 104, 28, "#241610"); s.sag(196, 128, 236, 128, 14, "#12101a"), s.sag(206, 128, 262, 128, 20, "#c83a3a"), s.sag(222, 128, 292, 128, 10, "#12101a");
  // il banco di regia
  const m = v.kit.mixer;
  const mw = 26 + m * 7;
  const mx = 170 - m * 2;
  s.box(mx, 110 - m, mw, 9 + m, m === 3 ? "#b0a890" : "#2c2e3c", 0.3), s.p(mx, 109 - m, mw, 2, m === 3 ? "#e8e0c8" : "#6a6e84");
  for (let i = 0; i < Math.floor((mw - 5) / 4); i += 1) s.p(mx + 3 + i * 4, 112 - m, 1, 5 + m, "#0c0c14"), s.p(mx + 2 + i * 4, 113 - m + ((i * 5) % (3 + m)), 3, 2, ["#e8e8f0", "#ff5a5a", "#4ad8ff", "#ffd23d"][i % 4]!);
  if (m) { s.p(mx + 2, 102 - m * 2, mw - 4, 7 + m, "#1c1e2a"), s.p(mx + 2, 102 - m * 2, mw - 4, 1, "#5a5e74"); }
  // i piatti
  const k = v.kit.piatti;
  for (let i = 0; i < (k >= 2 ? 2 : 1); i += 1) { const X = 266 + i * 34; s.box(X, 112, 30, 7, k ? "#3a3c4a" : "#c87a4a", 0.3), s.p(X, 111, 30, 1, k ? "#8a8ea4" : "#f0b080"), s.disc(X + 13, 111, 11, 2, "#12101a"), s.p(X + 5, 110, 14, 1, "#3a3848"), s.disc(X + 13, 111, 3, 1, i ? "#4ad8ff" : "#ff5a5a"), s.line(X + 27, 106, X + 20, 110, "#d8dce8"), s.p(X + 26, 105, 2, 6, "#a8acb8"); if (!k) s.p(X, 92, 30, 18, "#b0683c"), s.p(X + 2, 94, 26, 14, "#8a4c2a"), s.disc(X + 15, 101, 5, 5, "#5a2e1a"), s.p(X, 92, 30, 1, "#e8a070"); }
  if (k === 3) { s.box(334, 92, 20, 26, "#8a8478", 0.3); for (const yy of [99, 111]) s.disc(344, yy, 5, 5, "#e8e4d8"), s.disc(344, yy, 3, 3, "#6a4a30"), s.disc(344, yy, 1, 1, "#12101a"); s.p(338, 104, 12, 2, "#2a2832"); }
  // il telefono, una tazza, un foglio
  s.box(142, 111, 17, 8, "#c83a3a", 0.3), s.p(140, 107, 21, 4, "#d84a4a"), s.p(140, 107, 21, 1, "#ff9a90"), s.p(140, 110, 5, 3, "#a82a2a"), s.p(156, 110, 5, 3, "#a82a2a"), s.disc(150, 115, 3, 3, "#f0ece0"), s.dot(150, 115, "#3a3440");
  s.box(248, 112, 7, 7, "#3a8a9a", 0.3), s.p(248, 112, 7, 1, "#3a2010"), s.ring(256, 115, 2, 2, "#5ab0c0");
  s.p(212, 117, 22, 2, "#f4f0e0"), s.p(213, 116, 20, 1, "#d8d0b8");
  s.depth = 0;
}
/** Il microfono sta sul davanti, sopra il banco. */
function mike(s: Pix, lv: number, on: C | null) {
  if (lv === 0) { s.p(226, 100, 1, 18, "#5a5e6c"), s.box(222, 88, 9, 13, "#d8d0b8", 0.3), s.p(223, 90, 7, 4, "#8a826c"), s.dot(224, 91, "#2a2832"), s.dot(226, 91, "#2a2832"), s.dot(228, 91, "#2a2832"); }
  else if (lv === 1) s.line(222, 118, 226, 102, "#8a929e", 1), s.p(218, 117, 12, 2, "#4a4e5c"), s.tube(222, 94, 9, 4, "#6a6e7c"), s.disc(231, 95, 4, 4, "#c8ccd8"), s.disc(231, 95, 2, 2, "#8a929e");
  else if (lv === 2) { s.p(226, 102, 1, 16, "#c8a860"), s.p(219, 117, 15, 2, "#8a6a34"), s.box(221, 84, 11, 18, "#d8c080", 0.3); for (let j = 86; j < 100; j += 2) s.p(222, j, 9, 1, "#7a6030"); s.p(221, 92, 11, 1, "#fff0c0"); }
  else { s.line(170, 98, 196, 68, "#9aa2ae", 2), s.line(196, 68, 224, 82, "#9aa2ae", 2), s.disc(196, 68, 2, 2, "#e8ecf4"), s.p(168, 98, 5, 12, "#5a5e6c"), s.ring(227, 92, 9, 9, "#c8ccd8"), s.box(222, 84, 10, 17, "#e0e4ec", 0.3); for (let j = 86; j < 94; j += 2) s.p(223, j, 8, 1, "#8a92a4"); s.p(222, 95, 10, 1, "#d8a840"); }
  if (on) s.self = 255, s.p(lv === 3 ? 226 : 225, lv === 3 ? 98 : 103, 2, 1, on), (s.self = 0);
}
function shelf(s: Pix, n: number) {
  const { x, y, w, h } = STUDIO_SPOTS.dischi;
  s.veil(x + w, y + 4, 5, h - 2, "#04060c", 0.4), s.wood(x, y, w, h, "#5a3a26", { step: 9, seed: 4 }), s.p(x, y, w, 1, "#b0805a"), s.p(x, y, 1, h, "#8a6040");
  for (let j = 0; j < 3; j += 1) { const Y = y + 3 + j * 21; s.p(x + 3, Y, w - 6, 18, "#1c100a"); const full = Math.max(0, Math.min(1, n / 24 - j)); for (let i = 0; i < (w - 9) * full; i += 2) { const z = hash(`${j}:${i}`); s.p(x + 4 + i, Y + 2 + (z % 2), 2, 16 - (z % 2), ["#c84a4a", "#e8c060", "#4a8ac8", "#e8e0d0", "#4aa07a", "#8a5ab0", "#d87a3a", "#2a2a3a"][z % 8]!), s.dot(x + 4 + i, Y + 4 + (z % 8), "#fff8e8"); } s.p(x + 3, Y + 18, w - 6, 2, "#8a6040"), s.p(x + 3, Y + 18, w - 6, 1, "#c8966a"); }
  // un disco in mostra, sopra la mensola
  s.p(x + 18, y - 24, 24, 24, "#e84a8a"), s.p(x + 18, y - 24, 24, 1, "#ffa0c8"), s.disc(x + 30, y - 12, 8, 8, "#1c1630"), s.disc(x + 30, y - 12, 3, 3, "#ffd23d"), s.dot(x + 30, y - 12, "#1c1630");
}
function rack(s: Pix, v: StudioView) {
  const { x, y, w } = STUDIO_SPOTS.trasmettitore;
  s.veil(x + w, y + 6, 6, 74, "#04060c", 0.45), s.box(x, y, w, 78, "#4a5464", 0.3), s.p(x + 3, y + 3, w - 6, 72, "#2c3442");
  // valvole, quadranti, interruttori
  s.p(x + 5, y + 6, w - 10, 20, "#12161f"); for (let i = 0; i < 4; i += 1) { const X = x + 8 + i * 10; s.p(X, y + 10, 7, 13, "#3a4454"), s.p(X + 1, y + 9, 5, 1, "#5a6474"), s.p(X + 1, y + 22, 5, 2, "#8a7450"); if (i <= v.power && v.power) s.g(X + 2, y + 12, 3, 8, i % 2 ? "#ff9a3a" : "#ffb85a"); else s.p(X + 2, y + 12, 3, 8, "#4a5464"); }
  for (const i of [0, 1]) s.p(x + 6 + i * 22, y + 29, 19, 13, "#e8dcb0"), s.p(x + 6 + i * 22, y + 29, 19, 1, "#fff8d8"), s.ring(x + 15 + i * 22, y + 41, 7, 7, "#8a7a50"), s.p(x + 6 + i * 22, y + 42, 19, 4, "#2c3442");
  for (let i = 0; i < 6; i += 1) s.p(x + 7 + i * 7, y + 48, 4, 6, "#1a1e28"), s.p(x + 8 + i * 7, y + 48 + (i % 2) * 3, 2, 3, "#c8ccd8");
  for (let j = 0; j < 5; j += 1) s.p(x + 6, y + 58 + j * 3, w - 12, 1, "#161a24");
  if (v.short) s.box(x + 5, y - 12, 32, 12, "#6a5a44", 0.3), s.p(x + 8, y - 9, 14, 6, "#f0d890"), s.disc(x + 30, y - 6, 3, 3, "#2a2430"), s.dot(x + 30, y - 8, "#ffffff");
  // il cavo che sale, e un modello dell'antenna che c'è sul tetto
  s.line(x + 44, y, x + 50, 14, "#12101a", 2), s.p(x + 49, 0, 2, 15, "#12101a");
  const a = v.kit.antenna; const X = 444; const top = 96 - a * 20; if (a === 0) s.line(x + 50, 18, 474, 34, "#c8803a"), s.line(474, 34, 468, 60, "#c8803a"); else { for (const d of [-1, 1]) s.line(X + d * (5 + a * 2), 128, X, top, "#c84a3a", 1); for (let yy = 124; yy > top + 5; yy -= 8) { const q = ((yy - top) / (128 - top)) * (5 + a * 2); s.line(X - q, yy, X + q * 0.8, yy - 7, "#e8e4e0"); } s.p(X, top - 8, 1, 9, "#e8ecf4"); if (a === 3) for (const d of [-1, 1]) s.line(X, top + 6, X + d * 22, 130, "#8a92a4"); }
}
/** Il tabellone del palinsesto: ventiquattro caselle colorate intorno alle ore. */
function board(s: Pix, hour: number) {
  const { x, y, w, h } = STUDIO_SPOTS.palinsesto;
  s.veil(x + 3, y + 3, w, h, "#04060c", 0.45), s.p(x, y, w, h, "#2a3a34"), s.p(x, y, w, 2, "#b08a5a"), s.p(x, y + h - 2, w, 2, "#7a5a38"), s.p(x, y, 2, h, "#b08a5a"), s.p(x + w - 2, y, 2, h, "#7a5a38");
  for (let i = 0; i < 24; i += 1) { const [a, b] = [x + 5 + (i % 6) * 10, y + 6 + Math.floor(i / 6) * 10]; const z = hash(`pal${i}`); if (z % 5) s.p(a, b, 7, 6, ["#ff8a7a", "#ffe08a", "#8ad8ff", "#a8f0a8"][z % 4]!), s.p(a + 1, b + 2, 4, 1, "#4a4a5a"), s.p(a + 1, b + 4, 3, 1, "#4a4a5a"); else s.p(a, b + 3, 7, 1, "#5a7a6a"); }
  const i = Math.floor(hour) % 24; const [a, b] = [x + 4 + (i % 6) * 10, y + 5 + Math.floor(i / 6) * 10]; s.self = 200; s.p(a, b, 9, 1, "#ffffff"), s.p(a, b + 7, 9, 1, "#ffffff"), s.p(a, b, 1, 8, "#ffffff"), s.p(a + 8, b, 1, 8, "#ffffff"); s.self = 0;
}
function mailbag(s: Pix, n: number) {
  const { x, y } = STUDIO_SPOTS.lettere;
  under(s, x + 18, y + 50, 17, 0.4);
  sculpt(s, [{ x: x + 18, y: y + 34, rx: 17, ry: 16, c: "#a89468" }, { x: x + 18, y: y + 20, rx: 13, ry: 5, z: 2, c: "#c0ac7c" }], { line: 0.35 });
  s.p(x + 7, y + 18, 23, 4, "#5a4a2c"), s.p(x + 13, y + 33, 11, 7, "#e8e0c8"), s.line(x + 13, y + 33, x + 18, y + 37, "#8a7a5a"), s.line(x + 24, y + 33, x + 18, y + 37, "#8a7a5a");
  for (let i = 0; i < Math.min(5, n + 1); i += 1) { const [a, b] = [x + 5 + i * 5, y + 11 - ((i * 7) % 5)]; s.p(a, b, 10, 9, ["#f4f0e4", "#f0dca8", "#c8e0f0", "#f4c8c8"][i % 4]!), s.p(a, b, 10, 1, "#ffffff"), s.p(a + 7, b + 1, 2, 2, "#d83a4a"); }
}

const made = new Map<string, Pix>();
function build(v: StudioView): Pix {
  const s = new Pix(STU_W, STU_H);
  const sky = skyAt(v.hour, v.sky);
  SHELL[v.place](s, sky);
  if (v.place !== "fabbrica" && v.place !== "tetto") WALL[v.setup.parete]?.(s);
  else { s.p(156, 78, 112, 40, "#5a4a3a"), s.p(156, 78, 112, 1, "#a8886a"); }
  // il tappeto sotto il banco
  for (let j = 0; j < 30; j += 1) { const w = 286 + j * 1.6; const x = 243 - w / 2; s.p(x, 146 + j, w, 1, j < 2 || j > 27 ? "#e0b050" : "#2a4a6a"); if (j > 2 && j < 27) for (let i = 5; i < w - 5; i += 1) { const q = Math.abs(((i + (j >> 1)) % 26) - 13) + Math.abs((j % 13) - 6); if (q < 5) s.dot(x + i, 146 + j, q < 2 ? "#ffd880" : "#c85a4a"); } }
  board(s, v.hour), shelf(s, v.discs), rack(s, v), mailbag(s, v.letters);
  LIGHTS[v.setup.luce]?.(s);
  deck(s, v);
  // la sedia di chi viene ospite
  { const [x, y] = [372, 170]; under(s, x, y + 2, 11, 0.4); for (const d of [-7, 6]) s.p(x + d, y - 9, 2, 11, "#8a929e"); s.box(x - 10, y - 13, 20, 4, "#d8783a", 0.3), s.box(x + 7, y - 30, 4, 19, "#d8783a", 0.3); }
  // l'insegna «in onda», spenta: quando si accende ci pensa la luce
  s.box(190, 5, 46, 13, "#1c1a24", 0.3);
  const n = sky.night;
  const out = v.place === "tetto";
  s.ambient(mix("#8088c0", "#ece8e4", (1 - n) * 0.8), (out ? 0.6 : 0.66) + (1 - n) * 0.2, mix("#7a7090", "#d8d0c8", (1 - n) * 0.7), 0.62 + (1 - n) * 0.14);
  if (v.setup.luce === "nuda") s.lamp(180, 34, 130, "#ffe8b0", 0.8, 0.9);
  if (v.setup.luce === "scrivania") s.lamp(160, 104, 82, "#fff0c0", 0.95, 0.8), s.lamp(300, 60, 90, "#ffd8b0", 0.3);
  if (v.setup.luce === "lucine") for (const [x, c] of [[130, "#ffd890"], [212, "#ffb0c0"], [290, "#b0e0ff"], [370, "#ffd890"], [430, "#c0ffc8"]] as const) s.lamp(x, 30, 70, c, 0.5, 0.9);
  if (v.setup.luce === "sfera") s.lamp(254, 30, 120, "#d8c8ff", 0.6, 0.9), s.lamp(180, 80, 80, "#ffc8f0", 0.4);
  if (v.power) s.lamp(392, 78, 46, "#ff9a4a", 0.25 + v.power * 0.12, 0.8);
  s.lamp(44, 90, 60, "#ffe0b8", 0.36, 0.9);
  if (n < 0.5 && !out) s.lamp(311, 60, 120, "#f4f0e0", 0.55 * (1 - n));
  if (!out) [0, 6, 12, 20].forEach((e, i) => (s.shade(0, 0, 30 - e, STU_H, 0.94 - i * 0.01), s.shade(STU_W - 30 + e, 0, 30 - e, STU_H, 0.94 - i * 0.01)));
  s.develop(7);
  return s;
}
/** Le barre che ballano a tempo: finte, ma sempre d'accordo con il genere. */
const beat = (g: Genre | null, t: number, i: number) => { const bpm = { sintetica: 118, notturna: 62, ballata: 74, punk: 176, jazz: 132, disco: 122, orchestra: 66, popolare: 112, rap: 92, industriale: 126 }[g ?? "notturna"]; const p = ((t / 60000) * bpm) % 1; return 0.25 + 0.55 * (1 - p) ** 1.6 * (0.6 + 0.4 * Math.sin(i * 2.1 + t / 900)) + 0.2 * Math.abs(Math.sin(t / 310 + i * 1.7)); };
export function drawStudio(g: G, v: StudioView, t: number) {
  const key = JSON.stringify([v.place, v.setup, v.kit, Math.floor(v.hour * 2), v.sky, v.power, Math.floor(v.discs / 3), v.letters, v.short]);
  let s = made.get(key);
  if (!s) { if (made.size > 3) made.clear(); made.set(key, (s = build(v))); }
  s.begin();
  const lamp = LAMP[v.setup.insegna] ?? "#ff3a4a";
  const sky = skyAt(v.hour, v.sky);
  const w = v.place === "tetto" ? { x: 0, y: 14, w: STU_W, h: 72 } : v.place === "fabbrica" ? { x: 172, y: 16, w: 192, h: 58 } : v.place === "cantina" ? { x: WIN.x, y: 18, w: WIN.w, h: 20 } : v.place === "roulotte" ? { x: 278, y: 26, w: 66, h: 38 } : { x: WIN.x + 14, y: WIN.y + 8, w: WIN.w - 28, h: WIN.h - 16 };
  if (/pioggia|temporale/.test(v.sky)) for (let i = 0; i < w.w * 0.7; i += 1) { const [x, y] = [w.x + grain(i, 21) * w.w, w.y + ((grain(i, 22) * 90 + t / 6) % w.h)]; s.beam(x, y, "#a8c0f0", 0.42), s.beam(x, y + 1, "#a8c0f0", 0.28); }
  if (v.sky === "neve") for (let i = 0; i < w.w * 0.5; i += 1) s.g(w.x + ((grain(i, 21) * w.w + Math.sin(t / 700 + i) * 4 + w.w) % w.w), w.y + ((grain(i, 22) * 90 + t / 40) % w.h), 1, 1, "#ffffff");
  // i piedi di chi passa davanti alla cantina
  if (v.place === "cantina") for (let i = 0; i < 2; i += 1) { const x = ((t / (24 + i * 9) + i * 190) % 260) - 60; if (x > 2 && x < WIN.w - 8) for (const d of [0, 1]) { const st = Math.sin(t / 130 + d * 3.1 + i) * 4; s.p(WIN.x + x + st, 24, 3, 11, i ? "#2a3048" : "#4a3a34"), s.p(WIN.x + x + st, 35, 5, 3, "#14121c"); } }
  // il faro di una macchina di servizio, se il cerchio è stretto
  if (v.ring >= 60 && sky.night > 0.2) { const x = w.x + ((t / 22) % (w.w + 40)) - 20; for (let i = 0; i < 16; i += 1) if (x + i > w.x && x + i < w.x + w.w) for (let j = 0; j < w.h; j += 1) s.beam(x + i, w.y + j, Math.floor(t / 260) % 2 ? "#4a7aff" : "#ff4a5a", 0.16 * (1 - Math.abs(i - 8) / 8)); }
  if (v.place === "campanile") { const a = v.on ? Math.sin(t / 900) * 2 : 0; for (let j = 0; j < 22; j += 1) { const q = 6 + (j / 22) ** 2 * 9 + (j > 19 ? 2 : 0); s.p(311 - q + a * (j / 22), 14 + j, q * 2, 1, tone("#b8863c", 0.2 - Math.abs(j - 5) * 0.02)), s.p(311 - q + a * (j / 22) + 2, 14 + j, 2, 1, "#f0d080"); } s.disc(311 + a * 1.6, 38, 2, 2, "#6a4a20"); }
  // chi trasmette, dietro il banco, con le cuffie; e chi è venuto ospite
  const talk = v.on && Math.floor(t / 5200) % 3 !== 0;
  person(s, 208, 123, null, { pose: talk ? "talk" : "stand", dir: 1, frame: Math.floor(t / 260), seed: 11, kit: { phones: true, coat: "giacca" }, depth: 130 });
  if (v.guest) person(s, 368, 169, { face: v.guest }, { pose: "chair", dir: -1, frame: Math.floor(t / 420) });
  mike(s, v.kit.mic, v.on ? lamp : null);
  PALS[v.setup.compagno]?.(s, t);
  // l'insegna
  const lit = v.on && !(v.raid && Math.floor(t / 160) % 2);
  s.self = lit ? 255 : 0;
  s.p(192, 7, 42, 9, lit ? tone(lamp, -0.25) : "#2a2632");
  write(s, 213 - Math.floor(wordW("ON AIR") / 2), 9, "ON AIR", lit ? "#ffffff" : "#5a5468");
  s.self = 0;
  if (lit) for (let j = 0; j < 40; j += 1) for (let i = 0; i < 100; i += 1) { const d = Math.hypot((i - 50) / 50, (j - 6) / 34); if (d < 1) s.beam(163 + i, 5 + j, lamp, 0.3 * (1 - d)); }
  // le barre del banco di regia, i quadranti, i piatti che girano
  if (v.on) {
    s.self = 255;
    if (v.kit.mixer) { const m = v.kit.mixer; const mw = 26 + m * 7; const mx = 170 - m * 2; for (let i = 0; i < Math.floor((mw - 8) / 3); i += 1) { const h = Math.round(beat(v.genre, t, i) * (6 + m)); for (let j = 0; j < h; j += 1) s.p(mx + 4 + i * 3, 108 - m - j, 2, 1, j > 4 + m ? "#ff4a5a" : j > 2 + m ? "#ffd23d" : "#4affa0"); } }
    for (const i of [0, 1]) { const a = -2.5 + beat(v.genre, t, i * 3) * 1.8; s.line(381 + i * 22, 101, 381 + i * 22 + Math.cos(a) * 7, 101 + Math.sin(a) * 8, "#c82a2a"); }
    s.self = 0;
    for (let i = 0; i < (v.kit.piatti >= 2 ? 2 : 1); i += 1) { const a = t / 280 + i; const X = 279 + i * 34; s.dot(X + Math.cos(a) * 8, 111 + Math.sin(a), "#a8a4c0"), s.dot(X - Math.cos(a) * 8, 111 - Math.sin(a), "#6a667c"); }
    if (v.kit.piatti === 3) for (const y of [99, 111]) for (let i = 0; i < 3; i += 1) { const a = t / 500 + i * 2.09; s.dot(344 + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, "#e8e4d8"); }
    // le note che escono dalla cassa
    const c = GENRES[v.genre ?? "notturna"].color;
    for (let i = 0; i < 5; i += 1) { const z = (t / 3800 + i / 5) % 1; const [x, y] = [352 + Math.sin(z * 9 + i) * 7 + z * 14, 92 - z * 70]; s.self = 255; if (z < 0.86) s.p(x, y, 3, 2, c), s.p(x + 2, y - 5, 1, 6, c), s.p(x + 3, y - 5, 2, 1, c); s.self = 0; }
  }
  if (v.setup.luce === "sfera") for (let i = 0; i < 46; i += 1) { const a = i * 2.4 + t / 2600; const r = 40 + ((i * 37) % 190); const [x, y] = [254 + Math.cos(a) * r, 74 + Math.sin(a * 1.3 + i) * 62]; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) s.beam(x + dx, y + dy, ["#ff9ae8", "#9ad8ff", "#ffe89a"][i % 3]!, 0.5); }
  if (v.setup.luce === "lucine") { s.self = 255; for (let i = 0; i < 44; i += 3) if (Math.sin(t / 600 + i) > 0.6) { const x = 98 + i * 7.8; const [a, b] = x < 212 ? [96, 212] : x < 330 ? [212, 330] : [330, 440]; s.p(x, 16 + Math.sin(((x - a) / (b - a)) * Math.PI) * 13, 2, 2, "#ffffff"); } s.self = 0; }
  for (let i = 0; i < 3; i += 1) { const z = (t / 2300 + i / 3) % 1; s.fogDisc(251 + Math.sin(z * 7 + i) * 2, 109 - z * 15, 1 + z * 2.4, "#e8e8f4", 0.34 * (1 - z)); }
  if (v.raid) for (let y = 0; y < STU_H; y += 1) for (let x = 0; x < 60; x += 1) { const k = 0.34 * (1 - x / 60); s.beam(x, y, Math.floor(t / 280) % 2 ? "#3a6aff" : "#ff3a4a", k), s.beam(STU_W - 1 - x, y, Math.floor(t / 280) % 2 ? "#ff3a4a" : "#3a6aff", k); }
  s.flush(g);
}

// ------------------------------------------------------------------ la diretta
export const LIVE_W = 480;
export const LIVE_H = 150;
const HEAD_X = 104;
const PX = 46; // punti per secondo
export type LiveFx = { t: number; k: CueKind; m: 0 | 1 | 2 }[];
let tape: Pix | null = null;
const GLYPHS: Record<CueKind, (s: Pix, x: number, y: number, c: C) => void> = {
  disco: (s, x, y, c) => { s.disc(x, y, 7, 7, "#0c0a14"), s.ring(x, y, 5, 5, "#4a4860"), s.disc(x, y, 2, 2, c); },
  voce: (s, x, y, c) => { s.p(x - 3, y - 7, 6, 9, c), s.p(x - 2, y - 8, 4, 1, c), s.p(x - 2, y - 5, 4, 1, "#0c0a14"), s.p(x - 2, y - 3, 4, 1, "#0c0a14"), s.p(x - 5, y - 1, 1, 4, "#e8ecf4"), s.p(x + 4, y - 1, 1, 4, "#e8ecf4"), s.p(x - 4, y + 3, 8, 1, "#e8ecf4"), s.p(x - 1, y + 4, 2, 3, "#e8ecf4"); },
  linea: (s, x, y, c) => { s.p(x - 7, y - 5, 14, 3, c), s.p(x - 7, y - 3, 4, 4, c), s.p(x + 3, y - 3, 4, 4, c), s.p(x - 4, y + 1, 8, 5, c), s.p(x - 2, y + 2, 1, 1, "#0c0a14"), s.p(x + 1, y + 2, 1, 1, "#0c0a14"), s.p(x - 2, y + 4, 1, 1, "#0c0a14"), s.p(x + 1, y + 4, 1, 1, "#0c0a14"); },
  sigla: (s, x, y, c) => { s.p(x - 5, y + 2, 4, 3, c), s.p(x + 2, y, 4, 3, c), s.p(x - 2, y - 7, 1, 10, c), s.p(x + 5, y - 8, 1, 9, c), s.p(x - 2, y - 7, 8, 2, c); },
};
/** Il nastro scorre verso la testina: ogni battuta è una casella da prendere sulla linea. In basso, la lancetta. */
export function drawLive(g: G, spec: LiveSpec, t: number, knob: number, marks: readonly number[], fx: LiveFx, lamp: C) {
  if (!tape) (tape = new Pix(LIVE_W, LIVE_H)), tape.develop(0);
  const s = tape;
  s.begin();
  s.self = 255;
  s.p(0, 0, LIVE_W, LIVE_H, "#14111e");
  // il pannello di legno e metallo
  s.p(0, 0, LIVE_W, 6, "#6a4a32"), s.p(0, 0, LIVE_W, 1, "#b88a60"), s.p(0, 6, LIVE_W, 1, "#1a100a");
  const top = 14;
  const lane = 19;
  CUE_IDS.forEach((k, i) => {
    const y = top + i * lane;
    s.p(0, y, LIVE_W, lane - 2, i % 2 ? "#1e1a2c" : "#221e32");
    for (let x = -((t * PX) % (PX / 2)); x < LIVE_W; x += PX / 2) s.p(x, y + lane - 3, 1, 1, "#4a4468");
    s.p(0, y, 82, lane - 2, "#2c2740"), s.p(82, y, 2, lane - 2, "#0c0a14");
    GLYPHS[k](s, 14, y + 8, CUES[k].color);
    write(s, 30, y + 6, CUES[k].key, "#e8e4f8");
    const hit = fx.find((f) => f.k === k && t - f.t < 0.35);
    if (hit) { const q = 1 - (t - hit.t) / 0.35; const c = hit.m === 2 ? "#ffffff" : hit.m === 1 ? CUES[k].color : "#ff3a4a"; for (let x = 84; x < 84 + 60 * q; x += 1) s.veil(x, y, 1, lane - 2, c, 0.55 * q); s.p(40, y + 4, 34 * q, 9, c); }
  });
  const bottom = top + lane * 4;
  s.p(HEAD_X - 1, top - 4, 3, bottom - top + 5, "#ffffff"), s.p(HEAD_X + 2, top - 4, 1, bottom - top + 5, lamp), s.p(HEAD_X - 2, top - 4, 1, bottom - top + 5, lamp);
  for (let i = 0; i < 4; i += 1) s.p(HEAD_X - 4 + i, top - 8 + i, 9 - i * 2, 1, lamp);
  spec.cues.forEach((c, i) => {
    if (c.late && t < c.t - 0.05) return;
    const x = HEAD_X + (c.t - t) * PX + (c.late ? 0 : 0);
    const lx = c.late ? Math.max(HEAD_X, HEAD_X + 60 - (t - c.t) * 40) : x;
    if (lx < 88 || lx > LIVE_W + 12 || (c.late && t - c.t > 1.7)) return;
    const y = top + CUE_IDS.indexOf(c.k) * lane + 8;
    if (marks[i]) { for (let q = 0; q < 6; q += 1) s.dot(lx + Math.cos(q) * 8, y + Math.sin(q) * 5, "#6a6488"); return; }
    const col = c.late ? (Math.floor(t * 9) % 2 ? "#ff3a4a" : "#ffffff") : CUES[c.k].color;
    const gone = !c.late && t - c.t > 0.8;
    s.p(lx - 11, y - 8, 22, 17, gone ? "#3a3448" : tone(col, -0.55)), s.p(lx - 11, y - 8, 22, 1, gone ? "#5a5468" : col), s.p(lx - 11, y + 8, 22, 1, gone ? "#2a2438" : tone(col, -0.3)), s.p(lx - 11, y - 8, 1, 17, gone ? "#5a5468" : col), s.p(lx + 10, y - 8, 1, 17, gone ? "#2a2438" : tone(col, -0.3));
    GLYPHS[c.k](s, lx, y, gone ? "#6a6488" : c.late ? "#ffffff" : col);
  });
  // la lancetta: una scala lunga, il verde in mezzo, e quello che balla
  const y = bottom + 10;
  const [x0, w] = [92, 376];
  s.p(x0 - 6, y - 4, w + 12, 42, "#e8dcb0"), s.p(x0 - 6, y - 4, w + 12, 1, "#fff8dc"), s.p(x0 - 6, y + 37, w + 12, 1, "#8a7a50"), s.p(x0 - 6, y - 4, 1, 42, "#fff8dc");
  const n = needle(spec, t, knob);
  const a = 0.5 - spec.green;
  const b = 0.5 + spec.green;
  for (let i = 0; i <= w; i += 1) { const k = i / w; const c = k >= a && k <= b ? "#3aa860" : k < a - 0.16 || k > b + 0.16 ? "#d83a3a" : "#e0a030"; s.p(x0 + i, y + 6, 1, 7, bayer(i, 0) > 0 ? c : tone(c, -0.12)); if (i % 19 === 0) s.p(x0 + i, y + 13, 1, i % 95 === 0 ? 6 : 3, "#3a3024"); }
  s.p(x0 + a * w, y + 3, 1, 14, "#1a5a30"), s.p(x0 + b * w, y + 3, 1, 14, "#1a5a30");
  const nx = x0 + n * w;
  for (let i = 0; i < 9; i += 1) s.p(nx - (8 - i) / 2, y + 22 - i, 9 - i, 1, "#c82a2a"); s.p(nx, y - 1, 1, 24, "#c82a2a"), s.p(nx + 1, y - 1, 1, 24, "#7a1010");
  // la manopola
  { const [cx, cy] = [44, y + 17]; s.disc(cx, cy, 21, 21, "#0c0a14"), s.disc(cx, cy, 19, 19, "#4a465c"); for (let i = 0; i < 24; i += 1) { const q = i / 3.82; s.dot(cx + Math.cos(q) * 18, cy + Math.sin(q) * 18, i % 2 ? "#8a86a0" : "#2a2638"); } s.disc(cx, cy, 14, 14, "#6a6680"), s.disc(cx - 2, cy - 2, 9, 9, "#8a86a0"); const q = -1.571 + knob * 4.4; s.line(cx + Math.cos(q) * 4, cy + Math.sin(q) * 4, cx + Math.cos(q) * 13, cy + Math.sin(q) * 13, "#ffffff", 2); }
  // quanto manca
  s.p(0, LIVE_H - 3, LIVE_W, 3, "#2c2740"), s.p(0, LIVE_H - 3, (Math.min(spec.secs, Math.max(0, t)) / spec.secs) * LIVE_W, 3, lamp);
  s.self = 0;
  s.flush(g);
}

// ------------------------------------------------------------------ il cerchio della Guardia
export const MAP_W = 240;
export const MAP_H = 130;
const maps = new Map<string, Pix>();
/** Il quartiere visto dall'alto: strade, un corso d'acqua, un parco; sopra, il cerchio che si stringe. */
export function drawRing(g: G, city: string, fix: { x: number; y: number }, ring: number, on: boolean, power: number, t: number) {
  let s = maps.get(city);
  if (!s) {
    if (maps.size > 4) maps.clear();
    maps.set(city, (s = new Pix(MAP_W, MAP_H)));
    const z = hash(`mappa:${city}`);
    const r = rnd(z);
    s.self = 255;
    s.p(0, 0, MAP_W, MAP_H, "#1c2438");
    const skew = (r() - 0.5) * 0.5;
    const cw = 17 + Math.floor(r() * 9);
    const chh = 12 + Math.floor(r() * 7);
    for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) {
      const u = x + y * skew;
      const v = y - x * skew * 0.4;
      const [i, j] = [Math.floor(u / cw), Math.floor(v / chh)];
      const [fu, fv] = [u - i * cw, v - j * chh];
      const main = i % 5 === 2 || j % 4 === 1;
      const road = fu < (i % 5 === 2 ? 4 : 2) || fv < (j % 4 === 1 ? 4 : 2);
      const river = Math.abs(y - (40 + (z % 50)) - Math.sin(x / (30 + (z % 17)) + z) * 13 - x * 0.12);
      const park = Math.hypot((x - 40 - (z % 150)) / 26, (y - 92 + (z % 30)) / 15) < 1;
      const b = grain(i, j, 7);
      const sub = grain(Math.floor(u / 6), Math.floor(v / 5), 9);
      let c: C = road ? (main ? "#5a688c" : "#3a4464") : tone(b < 0.12 ? "#3a4a6a" : "#2a3450", (sub - 0.5) * 0.3 + (fu < 4 || fv < 3 ? 0.08 : 0));
      if (park) c = road ? "#4a6a50" : tone("#2c5a40", (grain(x >> 1, y >> 1, 3) - 0.5) * 0.4);
      if (river < 8) c = road && main ? "#6a789a" : tone("#1c4a7a", (grain(x >> 2, y, 5) - 0.5) * 0.2);
      else if (river < 9.5) c = "#7a8ab0";
      s.dot(x, y, c);
    }
    s.self = 0;
    s.develop(5);
  }
  s.begin();
  const cx = 14 + fix.x * 23;
  const cy = 14 + fix.y * 19;
  const k = ring / 100;
  const R = 150 * (1 - k) ** 1.25 + 9;
  // il centro del cerchio non è la stazione, finché non lo è davvero
  const ox = cx + Math.sin(fix.x * 7 + fix.y) * R * 0.45;
  const oy = cy + Math.cos(fix.x * 5 + 1) * R * 0.3;
  const hot: C = ring >= 70 ? "#ff3a4a" : ring >= 40 ? "#ffb42a" : "#4ad8ff";
  s.self = 255;
  for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) { const d = Math.hypot(x - ox, y - oy); if (d > R) s.veil(x, y, 1, 1, "#080a14", 0.55); else if (d > R - 1.6) s.g(x, y, 1, 1, hot); else if (d > R - 7 && bayer(x, y) > 0.1) s.beam(x, y, hot, 0.3); }
  if (on) for (let i = 0; i < 3; i += 1) { const z = (t / 1700 + i / 3) % 1; const r = z * (12 + power * 11); for (let q = 0; q < 60; q += 1) { const a = q / 9.55; s.beam(cx + Math.cos(a) * r, cy + Math.sin(a) * r, "#8affc8", 0.8 * (1 - z)); } }
  // i furgoni: girano sul bordo, poi dentro
  const n = ring < 15 ? 0 : ring < 40 ? 1 : ring < 70 ? 2 : 3;
  for (let i = 0; i < n; i += 1) { const a = t / (5200 - i * 700) * (i % 2 ? -1 : 1) + i * 2.3; const [x, y] = [ox + Math.cos(a) * R * 0.86, oy + Math.sin(a) * R * 0.7]; s.p(x - 5, y - 3, 11, 6, "#d8dce8"), s.p(x - 5, y - 3, 11, 1, "#ffffff"), s.p(x + 3, y - 2, 2, 3, "#2a3a5a"), s.p(x - 1, y - 5, 2, 2, Math.floor(t / 240 + i) % 2 ? "#ff3a4a" : "#3a6aff"), s.dot(x - 3, y + 3, "#0a0a12"), s.dot(x + 3, y + 3, "#0a0a12"); }
  s.p(cx - 1, cy - 9, 3, 9, "#e8ecf4"), s.p(cx, cy - 12, 1, 3, "#e8ecf4"), s.p(cx - 3, cy, 7, 2, "#a8b0c0"), s.p(cx - 1, cy - 13, 3, 2, on && Math.floor(t / 420) % 2 ? "#ff3a4a" : "#7a2430");
  s.self = 0;
  s.flush(g);
}

// ------------------------------------------------------------------ copertine e icone
export const COVER = 36;
const covers = new Map<string, Pix>();
const DUO: [C, C, C][] = [["#e84a5a", "#ffe0a8", "#2a1430"], ["#1c3a6a", "#ffb84a", "#f4f0e4"], ["#f0c040", "#2a2438", "#d84a3a"], ["#2a7a6a", "#f4e8c8", "#e86a4a"], ["#5a2a7a", "#ff8ad0", "#ffe88a"], ["#e8e0cc", "#c83a3a", "#22304a"], ["#14121e", "#4ad8ff", "#ff4a9a"], ["#d87a3a", "#fff0c8", "#3a1c28"]];
/** Una copertina per ogni disco, con il gusto del suo genere. Quelle rare hanno il bollino. */
export function drawCover(g: G, id: string) {
  let s = covers.get(id);
  if (!s) {
    const [disc = "", gen = "jazz", rare = "0"] = id.split(":");
    const z = hash(`copertina:${disc}`);
    const r = rnd(z);
    const [a, b, c] = DUO[z % DUO.length]!;
    s = new Pix(COVER, COVER);
    s.self = 255;
    s.p(0, 0, 36, 36, "#0c0a14"), s.p(1, 1, 34, 34, a);
    const q = s;
    const M: Record<string, () => void> = {
      sintetica: () => { q.fade(1, 1, 34, 20, tone(a, -0.3), b, 5); q.disc(18, 16, 9, 9, c); for (let j = 14; j < 26; j += 3) q.p(8, j, 21, 1, a); q.p(1, 22, 34, 13, tone(a, -0.5)); for (let i = -6; i < 7; i += 1) q.line(18 + i * 2, 22, 18 + i * 7, 35, b); for (const y of [22, 24, 27, 31]) q.p(1, y, 34, 1, b); },
      notturna: () => { q.fade(1, 1, 34, 34, "#0c1030", tone(a, -0.35), 6); q.disc(26, 9, 5, 5, "#f8f0d0"), q.disc(24, 8, 4, 4, "#141a3c"); for (let x = 1; x < 34; ) { const w = 3 + r() * 5; const h = 6 + r() * 14; q.p(x, 35 - h, Math.min(w, 35 - x), h, "#0a0c18"); for (let y = 37 - h; y < 34; y += 3) if (r() < 0.5) q.dot(x + 1 + r() * (w - 2), y, "#ffd880"); x += w; } },
      ballata: () => { q.disc(13, 15, 7, 7, b), q.disc(23, 15, 7, 7, b); for (let j = 0; j < 14; j += 1) q.p(6.5 + j * 0.85, 17 + j, 23 - j * 1.7, 1, b); q.line(18, 9, 15, 17, a, 2), q.line(15, 17, 20, 21, a, 2), q.line(20, 21, 17, 30, a, 2); },
      punk: () => { for (let i = 0; i < 8; i += 1) q.p(1, 1 + i * 5, 34, 2, i % 2 ? tone(a, -0.3) : a); for (let i = 0; i < 6; i += 1) q.p(3 + i * 5, 8 + (z >> i) % 5, 5, 8, i % 2 ? c : b), q.p(4 + i * 5, 10 + (z >> i) % 5, 3, 1, i % 2 ? b : c); q.line(3, 31, 32, 20, c, 2), q.line(3, 22, 32, 32, c, 2); },
      jazz: () => { q.p(1, 1, 12, 34, b), q.disc(23, 12, 6, 7, c), q.p(21, 17, 3, 10, c), q.line(24, 15, 30, 26, tone(b, -0.1), 2), q.disc(30, 28, 3, 3, tone(b, -0.1)); for (let i = 0; i < 6; i += 1) q.p(3, 4 + i * 5, 4 + ((z >> i) % 6), 2, a); },
      disco: () => { for (let i = 0; i < 16; i += 1) { const w = i / 2.55; q.line(18, 18, 18 + Math.cos(w) * 26, 18 + Math.sin(w) * 26, i % 2 ? b : c, 2); } q.p(0, 0, 36, 1, "#0c0a14"), q.p(0, 35, 36, 1, "#0c0a14"), q.p(0, 0, 1, 36, "#0c0a14"), q.p(35, 0, 1, 36, "#0c0a14"); for (let y = -9; y <= 9; y += 1) for (let x = -9; x <= 9; x += 1) if (x * x + y * y < 82) q.dot(18 + x, 18 + y, ["#e8f0ff", "#9ab0d8", "#c8a0e0", "#ffffff"][(Math.floor((x + 12) / 3) * 3 + Math.floor((y + 12) / 3)) % 4]!); },
      orchestra: () => { q.p(4, 4, 28, 28, "#f0e8d0"), q.p(5, 5, 26, 26, a), q.p(6, 6, 24, 24, "#f0e8d0"); for (let i = 0; i < 5; i += 1) q.p(8, 12 + i * 3, 20, 1, "#5a4a3a"); for (let i = 0; i < 4; i += 1) { const y = 12 + ((z >> (i * 2)) % 5) * 2; q.p(10 + i * 5, y, 3, 2, "#1a1420"), q.p(12 + i * 5, y - 6, 1, 7, "#1a1420"); } },
      popolare: () => { q.p(1, 24, 34, 11, "#5a8a3a"), q.fade(1, 1, 34, 23, "#8ad0f0", "#f8e8b0", 4), q.disc(8, 9, 4, 4, "#ffd23d"); for (let i = 0; i < 5; i += 1) q.p(9 + i * 4, 17, 3, 9, i % 2 ? b : "#f4f0e4"); q.p(5, 15, 5, 13, a), q.p(28, 15, 5, 13, a), q.p(5, 15, 5, 1, tone(a, 0.4)), q.dot(7, 19, "#f4f0e4"), q.dot(7, 23, "#f4f0e4"), q.dot(30, 19, "#f4f0e4"), q.dot(30, 23, "#f4f0e4"); },
      rap: () => { q.p(1, 1, 34, 34, tone(a, -0.2)); for (let y = 2; y < 35; y += 5) for (let x = (y % 2) * 4; x < 34; x += 8) q.p(x + 1, y, 7, 4, tone(a, 0.05)); q.p(5, 13, 26, 14, "#1a1824"), q.p(5, 13, 26, 1, "#6a6888"), q.disc(11, 20, 4, 4, "#5a5878"), q.disc(25, 20, 4, 4, "#5a5878"), q.disc(11, 20, 1, 1, b), q.disc(25, 20, 1, 1, b), q.p(16, 16, 5, 4, c), q.p(8, 10, 20, 3, "#3a3850"), q.p(10, 9, 16, 1, "#8a88a8"); },
      industriale: () => { const n = 6 + (z % 4) * 2; const m = tone(a, -0.45); q.p(1, 1, 34, 34, m); for (let i = 0; i < 9; i += 1) q.line(i * 8 - 30, 35, i * 8 + 4, 1, i % 2 ? b : tone(m, -0.4), 3); q.p(1, 1, 34, 6, tone(m, -0.4)), q.p(1, 29, 34, 6, tone(m, -0.4)); const [x, y] = [14 + (z % 9), 15 + ((z >>> 4) % 6)]; for (let i = 0; i < n; i += 1) q.p(x - 1 + Math.cos((i / n) * 6.283) * 10, y - 1 + Math.sin((i / n) * 6.283) * 10, 3, 3, "#8a92a0"); q.disc(x, y, 9, 9, "#8a92a0"), q.disc(x - 1, y - 1, 7, 7, "#a8b0bc"), q.disc(x, y, 3 + ((z >>> 2) % 3), 3 + ((z >>> 2) % 3), tone(m, -0.4)), q.disc(x, y, 1, 1, c); q.p(0, 0, 1, 36, "#0c0a14"), q.p(35, 0, 1, 36, "#0c0a14"), q.p(0, 0, 36, 1, "#0c0a14"), q.p(0, 35, 36, 1, "#0c0a14"); },
    };
    (M[gen] ?? M.jazz!)();
    for (let i = 0; i < 34; i += 1) s.veil(1 + i, 1, 1, 1, "#ffffff", 0.35), s.veil(1, 1 + i, 1, 1, "#ffffff", 0.25), s.veil(34, 1 + i, 1, 1, "#000000", 0.35), s.veil(1 + i, 34, 1, 1, "#000000", 0.35);
    if (rare !== "0") { const m: C = rare === "2" ? "#ffd23d" : "#d8dce8"; s.disc(29, 29, 5, 5, "#0c0a14"), s.disc(29, 29, 4, 4, m), s.p(29, 26, 1, 7, tone(m, 0.5)), s.p(26, 29, 7, 1, tone(m, 0.5)); }
    s.self = 0;
    s.develop(0);
    if (covers.size > 120) covers.clear();
    covers.set(id, s);
  }
  s.begin();
  s.flush(g);
}

export const OI = 24;
const EMPTY = 0xff000001;
type D = (s: Pix) => void;
const SHOW: Record<ShowId, D> = {
  musica: (s) => { s.disc(12, 12, 10, 10, "#14121e"), s.ring(12, 12, 8, 8, "#3a3850"), s.ring(12, 12, 6, 6, "#3a3850"), s.disc(12, 12, 4, 4, "#4ad8ff"), s.dot(12, 12, "#ffffff"), s.line(6, 6, 9, 9, "#8a88a8"); },
  sveglia: (s) => { s.disc(6, 5, 3, 3, "#e0a030"), s.disc(18, 5, 3, 3, "#e0a030"), s.disc(12, 13, 9, 9, "#ffd23d"), s.disc(12, 13, 7, 7, "#fff8e0"), s.line(12, 13, 12, 8, "#2a2438"), s.line(12, 13, 16, 14, "#c83a3a"), s.p(5, 21, 3, 2, "#a87820"), s.p(16, 21, 3, 2, "#a87820"); },
  notiziario: (s) => { s.p(3, 4, 18, 17, "#f0ece0"), s.p(3, 4, 18, 1, "#ffffff"), s.p(5, 6, 14, 3, "#c83a3a"), s.p(5, 11, 6, 6, "#7a98b0"); for (let i = 0; i < 3; i += 1) s.p(13, 11 + i * 2, 6, 1, "#5a5468"); s.p(5, 18, 14, 1, "#8a8698"); },
  inchiesta: (s) => { s.p(3, 3, 13, 17, "#f0e8c8"), s.p(5, 6, 9, 1, "#8a8060"), s.p(5, 9, 9, 2, "#1a1420"), s.p(5, 13, 6, 1, "#8a8060"), s.line(17, 17, 22, 22, "#6a4428", 3), s.disc(14, 13, 6, 6, "#c8d0dc"), s.disc(14, 13, 4, 4, "#5ab0d8"), s.p(12, 11, 3, 1, "#ffffff"); },
  telefonate: (s) => { s.p(3, 6, 18, 5, "#2a9a68"), s.p(3, 6, 18, 1, "#8affc8"), s.p(3, 9, 5, 5, "#2a9a68"), s.p(16, 9, 5, 5, "#2a9a68"), s.p(6, 13, 12, 8, "#3ac888"), s.disc(12, 17, 3, 3, "#f0fff8"), s.dot(12, 17, "#1a4a34"); },
  ospite: (s) => { s.p(4, 3, 3, 13, "#d8783a"), s.p(4, 12, 15, 5, "#d8783a"), s.p(4, 12, 15, 1, "#ffb880"), s.p(5, 17, 2, 5, "#8a92a0"), s.p(16, 17, 2, 5, "#8a92a0"), s.disc(15, 6, 3, 3, "#ffd23d"), s.p(14, 9, 3, 1, "#a87820"); },
  romanzo: (s) => { s.p(2, 6, 10, 14, "#f0e8d0"), s.p(12, 6, 10, 14, "#e0d4b8"), s.p(11, 5, 2, 16, "#8a5aff"), s.p(2, 20, 20, 2, "#6a3ad8"); for (let i = 0; i < 5; i += 1) s.p(4, 8 + i * 2, 6, 1, "#8a8070"), s.p(14, 8 + i * 2, 6 - (i % 2) * 2, 1, "#8a8070"); },
  fiaba: (s) => { s.disc(10, 11, 8, 8, "#fff0b0"), s.p(0, 0, 0, 0, "#fff"); for (let y = 2; y < 21; y += 1) for (let x = 2; x < 22; x += 1) if (Math.hypot(x - 14, y - 9) < 6.6) s.a[y * OI + x] = EMPTY; for (const [x, y] of [[17, 6], [20, 13], [15, 17]] as const) s.p(x, y - 1, 1, 3, "#ff9ad8"), s.p(x - 1, y, 3, 1, "#ff9ad8"); },
  cucina: (s) => { s.p(3, 10, 15, 9, "#c8ccd8"), s.p(3, 10, 15, 1, "#ffffff"), s.p(2, 9, 17, 1, "#8a92a0"), s.p(18, 11, 5, 2, "#3a3440"), s.p(3, 18, 15, 1, "#6a7280"); for (const x of [6, 10, 14]) s.p(x, 3 + (x % 3), 1, 3, "#e8ecf4"), s.dot(x + 1, 2 + (x % 3), "#e8ecf4"); s.p(5, 13, 6, 3, "#8ad870"); },
  sport: (s) => { s.disc(12, 12, 9, 9, "#f4f4f8"), s.disc(12, 12, 3, 3, "#1a1824"); for (let i = 0; i < 5; i += 1) { const a = -1.57 + i * 1.257; s.line(12 + Math.cos(a) * 3, 12 + Math.sin(a) * 3, 12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, "#1a1824"), s.disc(12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 1, 1, "#1a1824"); } },
  oroscopo: (s) => { s.disc(12, 12, 10, 10, "#3a1c6a"), s.ring(12, 12, 9, 9, "#d070ff"); const p = [[7, 7], [12, 5], [17, 9], [14, 14], [8, 16]] as const; for (let i = 0; i < 4; i += 1) s.line(p[i]![0], p[i]![1], p[i + 1]![0], p[i + 1]![1], "#8a5ac8"); for (const [x, y] of p) s.p(x - 1, y, 3, 1, "#fff0b0"), s.p(x, y - 1, 1, 3, "#fff0b0"); },
  corso: (s) => { s.p(2, 4, 20, 14, "#2a5a44"), s.p(2, 4, 20, 1, "#a87850"), s.p(2, 17, 20, 2, "#a87850"), s.p(2, 4, 1, 14, "#a87850"), s.p(21, 4, 1, 14, "#a87850"), s.line(5, 13, 9, 8, "#f0f4e8"), s.line(9, 8, 12, 12, "#f0f4e8"), s.p(14, 8, 5, 1, "#f0f4e8"), s.p(14, 11, 4, 1, "#f0f4e8"), s.p(15, 16, 4, 1, "#ffffff"); },
  annunci: (s) => { s.p(4, 3, 16, 18, "#ffe08a"), s.p(4, 3, 16, 1, "#fff8d0"), s.p(7, 6, 10, 2, "#8a5a1a"), s.p(7, 10, 10, 1, "#a8803a"), s.p(7, 12, 7, 1, "#a8803a"); for (let i = 0; i < 5; i += 1) s.p(4 + i * 3.4, 16, 3, 6 - (i === 2 ? 5 : 0), "#ffe08a"), s.p(7 + i * 3.4, 16, 1, 6, "#8a5a1a"); s.disc(12, 3, 1, 1, "#e83a4a"); },
  notturno: (s) => { s.p(3, 8, 18, 12, "#e8e0f8"), s.p(3, 8, 18, 1, "#ffffff"), s.line(3, 8, 12, 15, "#8a7ab8"), s.line(20, 8, 12, 15, "#8a7ab8"), s.disc(18, 6, 4, 4, "#fff0b0"), s.disc(16, 5, 3, 3, "#3a2c6a"), s.p(10, 14, 4, 3, "#d83a5a"); },
  quiz: (s) => { s.p(6, 8, 12, 13, "#d83a5a"), s.p(6, 8, 12, 2, "#ff8a9a"), s.p(5, 4, 14, 4, "#f0e8d0"), s.p(5, 4, 14, 1, "#ffffff"), s.p(8, 12, 8, 6, "#fff8e8"), s.p(11, 13, 3, 1, "#8a2a4a"), s.p(13, 14, 1, 1, "#8a2a4a"), s.p(12, 15, 1, 1, "#8a2a4a"), s.p(12, 17, 1, 1, "#8a2a4a"); },
  silenzi: (s) => { s.p(4, 3, 16, 18, "#6a4a34"), s.p(6, 5, 12, 14, "#2a4a7a"), s.p(11, 5, 2, 14, "#6a4a34"), s.p(6, 11, 12, 2, "#6a4a34"), s.dot(8, 7, "#ffe8a0"), s.dot(15, 8, "#ffe8a0"), s.p(3, 20, 18, 2, "#a87850"), s.p(6, 15, 3, 4, "#14203c"), s.p(14, 14, 3, 5, "#14203c"), s.dot(7, 16, "#ffd880"); },
};
const icons = new Map<string, Pix>();
export function drawShow(g: G, id: string) {
  let s = icons.get(id);
  if (!s) {
    s = new Pix(OI, OI);
    s.a.fill(EMPTY);
    s.self = 255;
    SHOW[id as ShowId]?.(s);
    icons.set(id, s);
  }
  const img = g.createImageData(OI, OI);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < OI && y < OI && s!.a[y * OI + x] !== EMPTY;
  for (let y = 0; y < OI; y += 1) for (let x = 0; x < OI; x += 1) {
    const i = y * OI + x;
    let c = s.a[i]!;
    if (c === EMPTY) { if (!(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue; c = 0x0c0a14; }
    img.data[i * 4] = c >> 16, (img.data[i * 4 + 1] = (c >> 8) & 255), (img.data[i * 4 + 2] = c & 255), (img.data[i * 4 + 3] = 255);
  }
  g.putImageData(img, 0, 0);
}
