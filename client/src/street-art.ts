// La strada di una città, in pixel art: i palazzi che ha davvero quella città, il cielo all'ora vera, il tempo che fa, le finestre
// accese di chi è sveglio, le insegne dei sistemi che conosci, e la gente che passa. Ogni figurina con un volto è una persona vera.
import type { StreetView } from "../../shared/crowd.ts";
import { atWindow, cat, dog, person, under, type Pose } from "./folk-art.ts";
import { Pix, bayer, grain, hash, mix, rnd, skyAt, smooth, tone, type C, type Sky } from "./pix.ts";
import { marks, streetLife, twoWheels } from "./street-life.ts";
import { nameOf, townOf, wordW, write, type Style, type Town } from "./towns-art.ts";
import type { ShopKind } from "../../shared/shops.ts";

export const STREET_H = 160;
const BASE = 124; // dove i palazzi toccano terra
const SHOP = 98; // dove finisce il piano terra
const CURB = 135;
export const SKY = 254; // il segno del cielo: davanti passano solo nuvole e stelle
export type Hit = { id: string; x: number; y: number; w: number; h: number };
const NEON = ["#ff3fd0", "#38e8ff", "#4aff8c", "#ffb42a", "#ff4a62", "#a878ff"];
const SIGN_COL: Record<string, string> = { neg: "#ff3fd0", ban: "#ffb42a", uff: "#38e8ff", pol: "#4a92ff", osp: "#4aff8c", tv: "#ff4a62", uni: "#d6e4ff", gov: "#ffb42a", tel: "#4aff8c", imp: "#ff9048", lab: "#a878ff", mil: "#ff4a62", mer: "#ff3fd0" };
/** Le insegne: un disegno di 9×9 per tipo di posto. */
const GLYPH: Record<string, string[]> = {
  neg: ["..#####..", ".#.....#.", ".#.....#.", "#########", "#.......#", "#.##.##.#", "#.......#", "#.......#", "#########"],
  ban: ["....#....", "..#####..", "#########", ".........", ".#.#.#.#.", ".#.#.#.#.", ".#.#.#.#.", ".........", "#########"],
  uff: ["#######..", "#.#.#.#..", "#######..", "#.#.#.###", "#######.#", "#.#.#.###", "#######.#", "#.....###", "#..#..#.#"],
  pol: [".#######.", ".#..#..#.", ".#.###.#.", ".#######.", ".#.###.#.", ".#..#..#.", "..#...#..", "...#.#...", "....#...."],
  osp: ["...###...", "...#.#...", "...#.#...", "####.####", "#.......#", "####.####", "...#.#...", "...#.#...", "...###..."],
  tv: ["..#...#..", "...#.#...", "#########", "#.....#.#", "#.....#.#", "#.....#.#", "#.....#.#", "#########", ".##...##."],
  uni: ["....#....", "..#####..", "#########", "..#####..", "..#####.#", "..#####.#", "........#", ".#######.", "........."],
  gov: ["....##...", "....###..", "....#....", "..#####..", "#########", ".#.#.#.#.", ".#.#.#.#.", ".#.#.#.#.", "#########"],
  tel: [".#######.", "#########", "##.....##", "...###...", "..#.#.#..", ".#.###.#.", ".#..#..#.", ".#######.", "........."],
  imp: ["....###..", "...###...", "..###....", ".######..", "...###...", "..###....", "..##.....", ".##......", ".#......."],
  lab: ["..#####..", "...#.#...", "...#.#...", "...#.#...", "..#...#..", ".#.#...#.", ".#######.", "#########", ".#######."],
  mil: ["....#....", "...###...", "#########", ".#######.", "..#####..", ".###.###.", ".#.....#.", ".........", "#########"],
  mer: ["..##.##..", ".#######.", "#..###..#", "#..###..#", "#########", ".###.###.", ".#######.", "..#.#.#..", "..#.#.#.."],
};
const SIGN_SHOP: Record<string, ShopKind> = { neg: "tv", mer: "frutta" };

type Slot = { x: number; y: number; w: number; h: number };
type Blink = { x: number; y: number; w: number; h: number; c: C; ms: number; k: number };
/** Una strada fatta apposta: un palazzo per ogni rete, nell'ordine dato. */
export type StreetLot = { key: string; shop: ShopKind | null; sign: string | null; open: boolean };
export type LotBox = { key: string; x: number; w: number; top: number };
type View = StreetView & { lots?: StreetLot[]; /** un altro tratto della stessa città: palazzi diversi, senza piazza */ part?: number };
export type Scene = { s: Pix; lots: LotBox[]; W: number; /** dove sta il monumento */ lx: number; key: string; slots: Slot[]; tv: Slot[]; blink: Blink[]; smoke: { x: number; y: number }[]; puddle: Float32Array; cafes: number[]; steam: number[]; lamps: number[]; wet: boolean; sky: Sky; town: Town; cats: [number, number, C][]; doors: (Hit & { dx: number })[] };
/** Quanto è larga, al massimo, la casa di una bottega. */
const LOT = 60;
/** Quanto dev'essere lunga la strada perché ci stiano tutte le botteghe, lo slargo e le insegne: su uno schermo stretto si scorre. */
export const streetWidth = (v: Pick<StreetView, "shops" | "signs">, w: number) => Math.max(w, 160 + LOT * (v.shops.length + Math.min(3, v.signs.length)));
export const lotsWidth = (n: number, w: number) => Math.max(w, n * LOT + 30);
type House = { x: number; w: number; top: number; floors: number; fh: number; style: Style; wall: C; seed: number; sign: string | null; shop: ShopKind | null };
type Env = Scene & { q: () => number; night: number; lit: number; shops: Map<ShopKind, boolean>; signs: string[]; snow: boolean; lampsQ: [number, number, number, C, number, number?][] };

export const WALLS: Record<Style, string[]> = {
  haus: ["#d8c8a8", "#e0d0b4", "#cdbd9f", "#d9c3a0", "#c9c0b0"], brick: ["#a04a38", "#8a4034", "#b06044", "#7c4a40", "#a86a50"], terra: ["#9a5a44", "#b08a60", "#8a4c40", "#a87850"],
  gable: ["#8a3c34", "#3c5a4a", "#c8944a", "#4a4a5c", "#a85a3c", "#d8c8a0"], med: ["#e0b070", "#d89068", "#e8cc98", "#d8a088", "#c8c098", "#e0c0a0"], panel: ["#a8aca8", "#b0a898", "#98a4ac", "#a89c98"],
  tower: ["#4a7494", "#4a6a8c", "#5a8090", "#50687c"], asia: ["#c4bcb0", "#b0a498", "#a8b0b4", "#c8b8a0", "#9c9ca4"], sand: ["#d8b888", "#e0c8a0", "#c8a478", "#d0b490"],
  trop: ["#4aa0a0", "#d8804a", "#d8b858", "#6a9a5c", "#c06060", "#e0d0b0"], deco: ["#f0b8b0", "#b0dcd0", "#f0e0b0", "#c0c8e8", "#f0d0e0"], modern: ["#c4c8cc", "#d0c8bc", "#a8b4bc", "#b8aca4"],
};

// ------------------------------------------------------------------ le finestre
type Win = { frame?: C; sill?: C | null; lintel?: C | null; arch?: boolean; kind?: "sash" | "casa" | "grid" | "wide" | "plain"; shut?: C | null; ac?: boolean };
function win(e: Env, x: number, y: number, w: number, h: number, wall: C, o: Win = {}) {
  const { s, q, night } = e;
  const { frame = "#e8e4d8", sill = tone(wall, 0.2), lintel = null, arch = false, kind = "casa", shut = null } = o;
  const z = q();
  const z2 = q();
  const on = night > 0.3 ? z < 0.1 + e.lit * 0.5 : z < 0.06;
  // il vano: scuro sopra e a sinistra, dove cade l'ombra del muro
  s.p(x - 1, y - 1, w + 2, h + 2, tone(wall, -0.42));
  s.p(x, y, w, h, frame);
  const gx = x + 1;
  const gy = y + 1;
  const gw = w - 2;
  const gh = h - 2;
  if (on) {
    const c = z < 0.05 && night > 0.3 ? "#7ab8ff" : ["#ffd27a", "#ffc060", "#ffdf9c", "#f8b45c", "#ffe8b8"][Math.floor(z2 * 5)]!;
    s.self = 255;
    s.p(gx, gy, gw, gh, tone(c, -0.1)), s.p(gx, gy, gw, Math.ceil(gh * 0.4), c), s.p(gx, gy + gh - 2, gw, 2, tone(c, -0.3));
    if (z2 < 0.35) s.p(gx, gy, 1, gh, tone(c, -0.38)), s.p(gx + gw - 1, gy, 1, gh, tone(c, -0.38)), gw > 5 && s.p(gx + 1, gy, 1, gh, tone(c, -0.2)); // le tende
    else if (z2 < 0.5) s.p(gx + 1, gy + gh - 4, 2, 4, "#5a3a28"), s.p(gx, gy + gh - 6, 4, 2, "#3c6a3a"), s.dot(gx + 1, gy + gh - 7, "#3c6a3a"); // una pianta
    else if (z2 < 0.62) s.p(gx + gw - 3, gy + 2, 2, 1, "#a85c3c"), s.p(gx + gw - 4, gy + 3, 4, 1, "#c87848"), s.p(gx + gw - 2, gy + 4, 1, gh - 5, "#6a4430"); // una lampada
    else if (z2 < 0.74) for (let i = 0; i < gw; i += 1) s.p(gx + i, gy + gh - 3 - (i % 3), 1, 3 + (i % 3), ["#a84a3c", "#4a6a9c", "#c8963c", "#4a7a58"][(i * 3 + Math.floor(z * 90)) % 4]!); // libri
    s.self = 0;
    if (z < 0.05 && night > 0.3) e.tv.push({ x: gx, y: gy, w: gw, h: gh });
  } else {
    const a = night > 0.3 ? "#1a2238" : e.sky.grey ? "#6a7890" : "#4a80ac";
    const b = night > 0.3 ? "#0e1426" : e.sky.grey ? "#48566e" : "#2c5078";
    s.p(gx, gy, gw, gh, b), s.p(gx, gy, gw, Math.ceil(gh * 0.45), a);
    if (night < 0.5) for (let i = 0; i < gh; i += 1) { const d = gw - 1 - Math.floor(i * 0.7) + (z2 > 0.5 ? 2 : 0); d >= 0 && d < gw && s.dot(gx + d, gy + i, tone(a, 0.4)), d - 1 >= 0 && d - 1 < gw && z2 > 0.3 && s.dot(gx + d - 1, gy + i, tone(a, 0.2)); }
    if (z2 > 0.55) { const t = z > 0.6 ? "#d8d4cc" : z > 0.3 ? "#c8b48c" : "#a8b4c8"; const k = night > 0.3 ? -0.5 : -0.06; if (z2 > 0.82) s.p(gx, gy, gw, Math.ceil(gh * (0.3 + z * 0.4)), tone(t, k)), s.p(gx, gy + Math.ceil(gh * (0.3 + z * 0.4)) - 1, gw, 1, tone(t, k - 0.2)); else s.p(gx, gy, Math.max(1, gw >> 2), gh, tone(t, k)), s.p(gx + gw - Math.max(1, gw >> 2), gy, Math.max(1, gw >> 2), gh, tone(t, k - 0.12)); }
  }
  // i listelli
  const m = on ? tone(frame, -0.35) : frame;
  if (kind === "casa") s.p(x + (w >> 1), gy, 1, gh, m), h > 9 && s.p(gx, gy + Math.floor(gh * 0.32), gw, 1, m);
  if (kind === "sash") s.p(gx, y + (h >> 1), gw, 1, m), h > 9 && s.p(x + (w >> 1), gy, 1, gh, m);
  if (kind === "grid") for (let i = 3; i < gw; i += 3) s.p(gx + i - 1, gy, 1, gh, m);
  if (kind === "grid") s.p(gx, y + (h >> 1), gw, 1, m);
  if (kind === "wide") s.p(x + (w >> 1), gy, 1, gh, m);
  s.p(gx, gy, gw, 1, on ? tone(frame, -0.2) : mix(tone(frame, -0.45), "#1a2238", 0.4));
  if (arch) s.dot(x, y, tone(wall, -0.1)), s.dot(x + w - 1, y, tone(wall, -0.1)), s.dot(x - 1, y - 1, wall), s.dot(x + w, y - 1, wall);
  if (lintel) s.p(x - 1, y - 3, w + 2, 2, lintel), s.p(x - 1, y - 3, w + 2, 1, tone(lintel, 0.18)), s.dot(x + (w >> 1), y - 4, lintel);
  if (sill) s.p(x - 2, y + h, w + 4, 1, tone(sill, 0.12)), s.p(x - 2, y + h + 1, w + 4, 1, tone(sill, -0.3)), s.p(x - 1, y + h + 2, w + 2, 1, tone(wall, -0.16));
  if (shut) for (const d of [x - 4, x + w + 1]) { s.p(d, y, 3, h, shut); for (let j = 1; j < h; j += 2) s.p(d, y + j, 3, 1, tone(shut, -0.24)); s.p(d + 2, y, 1, h, tone(shut, -0.34)), s.p(d, y, 3, 1, tone(shut, 0.16)); }
  if (o.ac && z2 < 0.3) ac(s, x + 1, y + h - 4);
  if (x > 3 && x < e.W - w - 3 && h > 7) e.slots.push({ x: gx, y: gy, w: gw, h: gh });
  return on;
}
function ac(s: Pix, x: number, y: number) {
  s.p(x, y, 7, 5, "#c8ccd0"), s.p(x, y, 7, 1, "#e8ecf0"), s.p(x + 6, y, 1, 5, "#8a9098"), s.p(x, y + 4, 7, 1, "#70767e");
  s.p(x + 1, y + 1, 3, 3, "#5a6068"), s.dot(x + 2, y + 2, "#a0a6ae"), s.p(x + 5, y + 5, 1, 4, "#4a5058");
}
function rail(s: Pix, x: number, y: number, w: number, h: number, c: C, kind: "ferro" | "muro" | "tubo" = "ferro") {
  s.p(x, y + h, w, 2, tone("#b0a898", kind === "muro" ? -0.1 : 0)), s.p(x, y + h + 2, w, 1, "#3a3440");
  if (kind === "muro") return s.box(x, y, w, h, c, 0.16);
  s.p(x, y, w, 1, tone(c, 0.2));
  for (let i = 0; i < w; i += kind === "ferro" ? 2 : 3) s.p(x + i, y + 1, 1, h - 1, c);
  if (kind === "ferro" && h > 4) s.p(x, y + h - 2, w, 1, c);
}
const pots = (e: Env, x: number, y: number, w: number) => {
  for (let i = 0; i < w - 2; i += 3) { const z = e.q(); if (z < 0.7) e.s.p(x + i, y - 2, 3, 2, "#3c7a44"), e.s.dot(x + i + 1, y - 3, z < 0.25 ? "#ff5c7a" : z < 0.45 ? "#ffd23d" : "#58a05a"), e.s.dot(x + i, y - 2, "#58a05a"); }
};
const laundry = (e: Env, x: number, y: number, w: number) => {
  e.s.sag(x, y, x + w, y, 1.4, "#c8ccd4");
  for (let i = 2; i < w - 4; ) { const c = ["#e8ecf4", "#c8505c", "#4a7ab0", "#e0b850", "#6aa08a", "#c88aa8"][Math.floor(e.q() * 6)]!; const k = 3 + Math.floor(e.q() * 3); const h = 4 + Math.floor(e.q() * 4); e.s.p(x + i, y + 1, k, h, c), e.s.p(x + i + k - 1, y + 1, 1, h, tone(c, -0.22)), e.s.p(x + i, y + 1, k, 1, tone(c, 0.2)), k > 4 && e.s.p(x + i + 2, y + h - 1, 1, 2, tone(c, -0.5)); i += k + 1 + Math.floor(e.q() * 2); }
};

// ------------------------------------------------------------------ le facciate
function cornice(s: Pix, x: number, y: number, w: number, c: C, teeth = true) {
  s.p(x - 2, y - 3, w + 4, 2, tone(c, 0.16)), s.p(x - 2, y - 3, w + 4, 1, tone(c, 0.32)), s.p(x - 1, y - 1, w + 2, 1, tone(c, -0.12)), s.p(x, y, w, 1, tone(c, -0.42)), s.p(x, y + 1, w, 1, tone(c, -0.24));
  if (teeth) for (let i = 1; i < w; i += 4) s.p(x + i, y, 2, 1, tone(c, 0.06));
}
const stains = (e: Env, b: House, y: number, h: number) => {
  // colature sotto i davanzali e umidità in basso
  for (let i = 0; i < b.w / 7; i += 1) { const x = b.x + 1 + Math.floor(e.q() * (b.w - 3)); const k = 4 + Math.floor(e.q() * 12); e.s.veil(x, y + Math.floor(e.q() * (h - k)), 1, k, "#2a2430", 0.16); }
};
/** Il tetto di coppi: torna la riga del colmo. */
function coppi(s: Pix, { x, w, top, seed }: House) {
  const te = "#c06a44";
  s.p(x - 3, top - 2, w + 6, 2, tone(te, -0.42));
  for (let j = 0; j < 8; j += 1) for (let i = -3 + (j >> 1); i < w + 3 - (j >> 1); i += 1) { const u = (((i + 90) % 4) + 4) % 4; s.dot(x + i, top - 3 - j, tone(te, (u === 0 ? 0.2 : u === 3 ? -0.3 : 0) + (j % 3 === 0 ? -0.14 : 0) + (grain(i >> 2, j >> 1, seed) - 0.5) * 0.22)); }
  return top - 9;
}
function facade(e: Env, b: House) {
  const { s, q } = e;
  const { x, w, top, floors, fh, wall } = b;
  const H = SHOP - top;
  const rowY = (f: number) => top + 4 + f * fh;
  const cols = (ww: number, gap: number, m = 4) => { const n = Math.max(1, Math.floor((w - m * 2 + gap) / (ww + gap))); const x0 = x + Math.round((w - (n * ww + (n - 1) * gap)) / 2); return Array.from({ length: n }, (_, i) => x0 + i * (ww + gap)); };
  const edge = () => { s.p(x, top, 1, H, tone(wall, 0.14)), s.p(x + w - 1, top, 1, H, tone(wall, -0.3)), s.p(x + w - 2, top, 1, H, tone(wall, -0.14)); };
  switch (b.style) {
    case "haus": {
      s.plaster(x, top, w, H, wall, 0.045, b.seed);
      for (let y = top + 6; y < SHOP; y += 7) for (const d of [x, x + w - 5]) s.p(d, y, 5, 1, tone(wall, -0.16)); // bugne d'angolo
      edge();
      const cc = cols(7, 6);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        for (const cx of cc) win(e, cx, y, 7, 11, wall, { frame: "#f0ece0", lintel: f % 2 ? null : tone(wall, 0.12), sill: f % 2 ? tone(wall, 0.1) : null });
        if (f === floors - 1 || f === 0) { rail(s, x + 2, y + 8, w - 4, 4, "#22222e"); if (q() < 0.6) pots(e, x + 4 + Math.floor(q() * (w - 18)), y + 8, 12); }
        else s.p(x, y + 14, w, 1, tone(wall, 0.18)), s.p(x, y + 15, w, 1, tone(wall, -0.2));
      }
      cornice(s, x, top, w, wall);
      if (e.town.styles[0] === "med") { roof(e, { ...b, x: x + 6, w: w - 12 }, coppi(s, b), ["chimney", "antenna", "none"]); break; }
      // il tetto d'ardesia con gli abbaini e i comignoli
      const sl = q() < 0.7 ? "#56607a" : "#6a7488";
      for (let j = 0; j < 12; j += 1) { const d = Math.floor(j / 3.4); for (let i = d; i < w - d; i += 1) s.dot(x + i, top - 4 - j, tone(sl, (j % 3 === 0 ? -0.16 : 0) + (((i + (j / 3 | 0) * 2) % 4 === 0) ? -0.12 : 0) + (i < d + 2 ? 0.16 : i > w - d - 4 ? -0.2 : 0))); }
      s.p(x + 3, top - 16, w - 6, 1, tone(sl, 0.28));
      for (const cx of cols(7, 12, 8)) { s.p(cx - 1, top - 14, 9, 11, tone(sl, -0.34)), win(e, cx, top - 12, 7, 8, sl, { frame: "#e8e4d8", sill: null }), s.p(cx - 2, top - 15, 11, 2, tone(sl, 0.22)), s.p(cx, top - 16, 7, 1, tone(sl, 0.3)); }
      chimney(e, x + 5, top - 15, "#b07858"), w > 50 && chimney(e, x + w - 13, top - 15, "#b07858");
      break;
    }
    case "brick": {
      s.bricks(x, top, w, H, wall, { bw: 5, bh: 2, seed: b.seed }), edge(), stains(e, b, top, H);
      const st = "#cfc0a4";
      const cc = cols(7, 6);
      for (let f = 0; f < floors; f += 1) for (const cx of cc) win(e, cx, rowY(f) + 1, 7, 10, wall, { frame: q() < 0.5 ? "#e0dccc" : "#3c4a48", kind: "sash", lintel: st, sill: st, ac: true });
      // la scala antincendio
      if (w > 34) {
        const fx = cc[Math.floor(cc.length / 2) - 1] ?? cc[0]!;
        const fw = 19;
        const iron = "#1e1c26";
        for (let f = 0; f < floors; f += 1) {
          const y = rowY(f) + 13;
          s.veil(fx - 2, y + 2, fw + 2, 3, "#0a0a16", 0.3), s.p(fx - 3, y, fw + 2, 1, "#4a4654"), s.p(fx - 3, y + 1, fw + 2, 1, iron), s.p(fx - 3, y - 5, fw + 2, 1, iron);
          for (let i = 0; i <= fw + 1; i += 3) s.p(fx - 3 + i, y - 5, 1, 5, iron);
          if (f < floors - 1) for (let i = 0; i < fh; i += 1) { const k = f % 2 ? i : fh - i; s.dot(fx + Math.round((k / fh) * 12), y + i, iron), s.dot(fx + 3 + Math.round((k / fh) * 12), y + i, iron), i % 2 && s.p(fx + Math.round((k / fh) * 12), y + i, 3, 1, "#4a4654"); }
        }
      }
      cornice(s, x, top, w, q() < 0.5 ? "#6a8a7c" : st);
      s.p(x, top - 5, w, 2, tone(wall, -0.2)), s.p(x, top - 6, w, 1, st);
      roof(e, b, top - 6, ["water", "stairs", "mast", "vent"]);
      break;
    }
    case "terra": {
      const n = Math.max(1, Math.round(w / 26));
      const uw = Math.floor(w / n);
      s.bricks(x, top, w, H, wall, { bw: 5, bh: 2, seed: b.seed }), edge();
      for (let i = 0; i < n; i += 1) {
        const ux = x + i * uw;
        if (i) s.p(ux, top, 1, H, tone(wall, -0.34)), s.p(ux + 1, top, 1, H, tone(wall, 0.1));
        for (let f = 0; f < floors; f += 1) for (const d of [4, 15]) win(e, ux + d, rowY(f), 7, f === floors - 1 ? 12 : 10, wall, { frame: "#f4f0e4", kind: "sash", lintel: "#e8e0cc", sill: "#e8e0cc", arch: true });
      }
      s.p(x - 1, top - 2, w + 2, 3, "#e8e0cc"), s.p(x - 1, top + 1, w + 2, 1, "#8a7c70"), s.p(x - 1, top - 2, w + 2, 1, "#fff8e4");
      for (let j = 0; j < 9; j += 1) for (let i = 0; i < w; i += 1) s.dot(x + i, top - 3 - j, tone("#5c5a68", (j % 3 === 0 ? -0.18 : 0) + ((i + ((j / 3) | 0) * 2) % 5 === 0 ? -0.1 : 0) + (grain(i, j, b.seed) - 0.5) * 0.1));
      s.p(x, top - 12, w, 1, "#8a8894");
      for (let i = 0; i <= n; i += 1) { const cx = Math.min(x + w - 11, Math.max(x, x + i * uw - 5)); s.bricks(cx, top - 20, 10, 12, tone(wall, -0.1), { bw: 4, bh: 2 }), s.p(cx - 1, top - 21, 12, 2, "#c8b898"); for (let k = 0; k < 3; k += 1) s.cyl(cx + 1 + k * 3, top - 25, 2, 4, "#c87850"); if (i % 2 === 0) e.smoke.push({ x: cx + 4, y: top - 26 }); }
      break;
    }
    case "gable": {
      // case strette una accanto all'altra, ognuna col suo frontone
      const n = Math.max(1, Math.round(w / 27));
      const uw = Math.floor(w / n);
      for (let i = 0; i < n; i += 1) {
        const ux = x + i * uw;
        const ww = i === n - 1 ? w - i * uw : uw;
        const pal = e.town.walls ?? WALLS.gable;
        const c = pal[Math.floor(q() * pal.length)]!;
        const tp = top + Math.floor(q() * 9);
        const hh = SHOP - tp;
        const lightWall = lum0(c) > 150;
        if (lightWall) s.plaster(ux, tp, ww, hh, c, 0.05, i); else s.bricks(ux, tp, ww, hh, c, { bw: 4, bh: 2, seed: i + b.seed });
        const g = Math.floor(q() * 3);
        const cw = "#f0e8d4";
        for (let j = 0; j < 15; j += 1) {
          const k = g === 0 ? Math.floor(j / 3) * 3 * 0.78 : g === 1 ? (j < 7 ? j * 0.5 : 3 + (j - 7) * 1.15) : j * 0.8;
          const d = Math.min((ww >> 1) - 2, Math.round(k));
          s.p(ux + d, tp - 1 - j, ww - d * 2, 1, j % 3 === 1 && !lightWall ? tone(c, -0.2) : c), s.p(ux + d - (g === 1 ? 1 : 0), tp - 1 - j, 2, 1, cw), s.p(ux + ww - d - 2 + (g === 1 ? 1 : 0), tp - 1 - j, 2, 1, tone(cw, -0.18));
        }
        s.p(ux + (ww >> 1) - 4, tp - 17, 8, 2, cw), s.p(ux + (ww >> 1) - 1, tp - 12, 3, 1, "#2a2430"), s.p(ux + (ww >> 1), tp - 12, 1, 5, "#2a2430"); // la trave col gancio
        win(e, ux + (ww >> 1) - 3, tp - 8, 6, 8, c, { frame: cw, arch: true, sill: cw });
        s.p(ux, tp, 1, hh, tone(c, 0.18)), s.p(ux + ww - 1, tp, 1, hh, tone(c, -0.36)), s.p(ux, tp, ww, 1, cw), s.p(ux, tp + 1, ww, 1, tone(c, -0.3));
        const m = Math.max(2, Math.floor((ww - 3) / 8));
        const m0 = ux + Math.round((ww - (m * 8 - 2)) / 2);
        for (let f = 0; f < floors; f += 1) if (tp + 4 + f * fh + 11 < SHOP) for (let k = 0; k < m; k += 1) win(e, m0 + k * 8, tp + 4 + f * fh, 6, 11, c, { frame: cw, sill: f % 2 ? cw : null, kind: "casa" });
      }
      break;
    }
    case "med": {
      s.plaster(x, top, w, H, wall, 0.075, b.seed), edge(), stains(e, b, top, H);
      for (let i = 0; i < 2; i += 1) if (q() < 0.5) { const px = x + 2 + Math.floor(q() * (w - 14)); const py = top + 8 + Math.floor(q() * (H - 20)); s.bricks(px, py, 6 + Math.floor(q() * 5), 5, "#b06a4c", { bw: 4, bh: 2 }); } // l'intonaco caduto
      const sh = ["#3c6a54", "#5a4434", "#4a6a8c", "#6a3c34"][Math.floor(q() * 4)]!;
      const cc = cols(6, 11, 6);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        const bal = q() < 0.45;
        for (const cx of cc) {
          win(e, cx, y, 6, bal ? 12 : 10, wall, { frame: "#e8e0cc", shut: q() < 0.86 ? sh : null, sill: bal ? null : "#e8dcc0" });
          if (bal) { rail(s, cx - 5, y + 8, 16, 4, "#22222e"); q() < 0.5 && pots(e, cx - 4, y + 8, 14); }
          else if (q() < 0.3) pots(e, cx - 1, y + 10, 8);
        }
        if (!bal && cc.length > 1 && q() < 0.4) laundry(e, cc[0]! + 2, y + 12, cc[1]! - cc[0]! + 4);
      }
      if (q() < 0.4) for (let j = 0; j < H; j += 1) { const vw = 3 + Math.round(smooth(j, 3, 5, b.seed) * 7); for (let i = 0; i < vw; i += 1) if (grain(i, j, b.seed) < 0.82) s.dot(x + i, top + j, ["#2f6a3c", "#3f8048", "#265432"][Math.floor(grain(i, j, 8) * 3)]!); } // il rampicante
      // tegole
      roof(e, { ...b, x: x + 6, w: w - 12 }, coppi(s, b), ["chimney", "antenna", "chimney", "none"]);
      break;
    }
    case "panel": {
      s.plaster(x, top, w, H, wall, 0.05, b.seed);
      const pw = 14;
      const alt = ["#7a9ab0", "#c88a5c", "#8aa07c", "#b0848c"][Math.floor(q() * 4)]!;
      const n = Math.floor(w / pw);
      for (let f = 0; f < floors; f += 1) {
        const y = top + 1 + f * fh;
        s.p(x, y + fh - 1, w, 1, tone(wall, -0.3)), s.p(x, y, w, 1, tone(wall, 0.12));
        for (let i = 0; i < n; i += 1) {
          const px = x + Math.round((i * w) / n);
          const ww = Math.round(((i + 1) * w) / n) - Math.round((i * w) / n);
          s.p(px, y, 1, fh, tone(wall, -0.26));
          if (i % 3 === 1) {
            // la loggia, a volte chiusa coi vetri
            s.p(px + 1, y + 1, ww - 2, fh - 3, tone(wall, -0.5)), win(e, px + 2, y + 2, ww - 4, fh - 7, wall, { frame: q() < 0.5 ? "#e0dccc" : "#7a5a44", kind: q() < 0.5 ? "grid" : "casa", sill: null });
            s.box(px, y + fh - 7, ww, 6, q() < 0.7 ? alt : tone(alt, -0.2), 0.14), q() < 0.3 && laundry(e, px + 1, y + fh - 9, ww - 2), q() < 0.2 && pots(e, px + 2, y + fh - 7, ww - 3);
          } else win(e, px + 3, y + 3, ww - 6, 9, wall, { frame: "#e4e4e0", kind: "casa", sill: tone(wall, 0.1), ac: true });
        }
      }
      edge(), stains(e, b, top, H);
      s.p(x - 1, top - 3, w + 2, 4, tone(wall, -0.08)), s.p(x - 1, top - 3, w + 2, 1, tone(wall, 0.24)), s.p(x, top + 1, w, 1, tone(wall, -0.4));
      roof(e, b, top - 3, ["antenna", "stairs", "vent", "antenna", "dish"]);
      break;
    }
    case "tower": {
      const g = wall;
      for (let j = 0; j < H; j += 1) for (let i = 0; i < w; i += 1) { const r = smooth(x + i + j * 0.6, j, 17, b.seed); s.dot(x + i, top + j, tone(mix(g, e.night > 0.3 ? "#1a2440" : e.sky.low, (1 - j / H) * 0.42), r > 0.62 ? 0.14 : r < 0.34 ? -0.12 : 0)); }
      const mw = 5;
      const off = x + ((w % mw) >> 1);
      for (let y = top + 2, f = 0; y < SHOP - 4; y += 8, f += 1) {
        s.p(x, y + 6, w, 2, tone(g, -0.4)), s.p(x, y + 6, w, 1, tone(g, -0.2));
        const lamp = e.night > 0.3 && q() < 0.62;
        for (let cx = off; cx + mw <= x + w; cx += mw) { const z = q(); if (e.night > 0.3 ? (lamp ? z < 0.72 : z < 0.12) : z < 0.03) { const c = z < 0.3 ? "#ffe6b0" : z < 0.6 ? "#e8f0ff" : "#ffd28a"; s.g(cx + 1, y, mw - 1, 6, tone(c, -0.12)), s.g(cx + 1, y, mw - 1, 2, c), z < 0.24 && s.g(cx + 1, y + 4, mw - 1, 2, "#6a5a5c"), z > 0.6 && s.g(cx + 2, y + 3, 1, 3, "#5a4a50"); } if (f && f % 2 && cx > 3 && cx < e.W - 14 && cx + mw * 2 < x + w && z < 0.3) e.slots.push({ x: cx + 1, y: y - 3, w: mw * 2 - 1, h: 9 }); }
      }
      for (let cx = off; cx < x + w; cx += mw) s.p(cx, top, 1, H, tone(g, -0.34));
      s.p(x, top, 2, H, tone(g, 0.3)), s.p(x + w - 3, top, 3, H, tone(g, -0.36)), s.p(x, top - 2, w, 3, "#8a94a4"), s.p(x, top - 2, w, 1, "#c4ccd8");
      if (top > 6) roof(e, b, top - 2, ["mast", "vent", "stairs"]);
      break;
    }
    case "asia": {
      s.tiles(x, top, w, H, wall, { s: 3, t: 1, seed: b.seed, shine: false, gap: tone(wall, -0.1) }), edge(), stains(e, b, top, H);
      const cc = cols(11, 5, 4);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        const kind = q();
        for (const cx of cc) {
          win(e, cx, y, 11, 10, wall, { frame: "#a8b0b8", kind: "wide", sill: null });
          if (kind < 0.55) { rail(s, cx - 2, y + 6, 15, 5, "#8a929c", "tubo"), q() < 0.4 && laundry(e, cx - 1, y + 2, 13), q() < 0.6 && ac(s, cx + 5, y + 6); }
          else s.p(cx - 1, y + 10, 13, 1, tone(wall, 0.2)), q() < 0.7 && ac(s, cx + Math.floor(q() * 4), y + 10);
        }
      }
      s.cyl(x + w - 4, top, 2, H, "#8a8c94"), s.p(x + 2, top, 1, H, "#4a4c58");
      s.p(x - 1, top - 3, w + 2, 4, tone(wall, -0.1)), s.p(x - 1, top - 3, w + 2, 1, tone(wall, 0.24));
      // le insegne verticali, una sull'altra
      const nn = 1 + (q() < 0.6 ? 1 : 0);
      for (let i = 0; i < nn; i += 1) {
        const word = nameOf(e.town, (["bar", "cafe", "tv", "giochi", "foto"] as const)[Math.floor(q() * 5)]!, Math.floor(q() * 90));
        const hh = Math.min(H - 10, [...word].length * 6 + 5);
        const c = NEON[Math.floor(q() * NEON.length)]!;
        const sx = i % 2 ? x + 1 : x + w - 9;
        const sy = top + 4 + Math.floor(q() * Math.max(1, H - hh - 8));
        const on = e.night > 0.25;
        s.p(sx - 1, sy + 3, 11, 1, "#3a3c48"), s.p(sx, sy, 9, hh, "#14121c"), s.g(sx + 1, sy + 1, 7, hh - 2, on ? mix(c, "#14121c", 0.66) : tone(c, -0.42), on ? 255 : 0), on ? s.g(sx, sy, 9, 1, c) : s.p(sx, sy, 9, 1, tone(c, -0.2)), s.p(sx + 8, sy, 1, hh, "#0a0a12");
        s.self = on ? 255 : 0, write(s, sx + 2, sy + 3, word, on ? mix(c, "#ffffff", 0.55) : "#f0ece0", true), s.self = 0;
        if (on) e.blink.push({ x: sx, y: sy, w: 9, h: hh, c, ms: 2400 + q() * 3000, k: q() * 9 }), e.lampsQ.push([sx + 4, sy + hh / 2, 24, c, 0.75]);
      }
      roof(e, b, top - 3, ["tank", "board", "vent", "tank", "antenna"]);
      break;
    }
    case "sand": {
      s.plaster(x, top, w, H, wall, 0.06, b.seed), edge(), stains(e, b, top, H);
      const cc = cols(7, 7, 5);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        s.p(x, y + 14, w, 1, tone(wall, 0.2)), s.p(x, y + 15, w, 1, tone(wall, -0.2));
        cc.forEach((cx, i) => {
          if ((i + f) % 3 === 1) {
            // la mashrabiya: un bovindo di legno traforato
            const wd = "#7a4a30";
            s.box(cx - 2, y - 1, 11, 14, wd, 0.24); for (let j = 0; j < 9; j += 1) for (let k = 0; k < 9; k += 1) (j + k) % 2 === 0 && s.dot(cx - 1 + k, y + 1 + j, e.night > 0.3 && q() < 0.75 ? "#ffb85c" : tone(wd, -0.44)); s.p(cx - 3, y - 2, 13, 1, tone(wd, 0.25)), s.p(cx - 1, y + 13, 9, 1, tone(wd, -0.4)), s.p(cx + 1, y + 14, 5, 1, tone(wd, -0.4));
          } else {
            win(e, cx, y + 1, 7, 10, wall, { frame: "#5a4030", arch: true, sill: tone(wall, 0.18), kind: "casa", ac: true });
            s.p(cx - 1, y, 1, 11, tone(wall, 0.16)), s.p(cx + 1, y - 2, 5, 1, tone(wall, 0.22)), s.p(cx, y - 1, 7, 1, tone(wall, 0.2)), s.p(cx + 2, y, 3, 1, tone(wall, -0.5)), s.dot(cx + 3, y - 3, tone(wall, 0.2));
          }
        });
      }
      for (let i = 0; i < w; i += 5) s.p(x + i, top - 4, 3, 4, tone(wall, 0.05)), s.p(x + i, top - 4, 3, 1, tone(wall, 0.24)), s.p(x + i + 2, top - 4, 1, 4, tone(wall, -0.2));
      s.p(x, top - 1, w, 2, tone(wall, 0.12)), s.p(x, top + 1, w, 1, tone(wall, -0.3));
      if (q() < 0.35 && w > 36) { const r = 9; const dx = x + (w >> 1); const dc = q() < 0.5 ? "#4aa0a0" : tone(wall, 0.1); for (let j = 0; j <= r; j += 1) { const k = Math.round(r * Math.sqrt(1 - (j / (r + 0.5)) ** 2)); s.p(dx - k, top - 4 - j, k * 2 + 1, 1, dc), s.p(dx - k + 1, top - 4 - j, 2, 1, tone(dc, 0.3)), s.p(dx + (k >> 1), top - 4 - j, (k >> 1) + 1, 1, tone(dc, -0.24)); } s.p(dx, top - 18, 1, 5, "#d8a838"); }
      else roof(e, b, top - 2, ["dish", "antenna", "tank", "dish"]);
      break;
    }
    case "trop": {
      s.plaster(x, top, w, H, wall, 0.09, b.seed), edge(), stains(e, b, top, H), stains(e, b, top, H);
      const cc = cols(9, 6, 4);
      const c2 = tone(wall, 0.4);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        const ver = (f + b.seed) % 2 === 0;
        if (ver) {
          // la veranda con le colonnine
          s.p(x + 1, y - 2, w - 2, 14, tone(wall, -0.44));
          for (const cx of cc) win(e, cx, y, 9, 10, tone(wall, -0.3), { frame: "#d8d0bc", kind: "grid", sill: null });
          for (let i = 0; i < w; i += 13) s.cyl(x + i, y - 2, 2, 14, c2);
          rail(s, x + 1, y + 7, w - 2, 5, tone(c2, -0.06), q() < 0.5 ? "muro" : "tubo"), q() < 0.55 && laundry(e, x + 4 + Math.floor(q() * 8), y, Math.min(24, w - 14));
        } else for (const cx of cc) {
          win(e, cx, y + 1, 9, 9, wall, { frame: "#d8d0bc", kind: "grid", sill: c2, ac: true });
          if (q() < 0.5) for (let i = 0; i < 13; i += 1) s.p(cx - 2 + i, y - 2, 1, 2 + (i % 2 ? 0 : 1), i % 2 ? "#a8a49c" : "#7c7a78"); // la tettoia di lamiera
        }
      }
      s.p(x - 2, top - 2, w + 4, 3, c2), s.p(x - 2, top + 1, w + 4, 1, tone(wall, -0.44));
      for (let i = 0; i < 4; i += 1) q() < 0.6 && s.p(x + 4 + Math.floor((i * w) / 4), top - 6, 1, 4, "#8a5a44"); // i ferri del piano che verrà
      roof(e, b, top - 2, ["bluetank", "dish", "antenna", "bluetank"]);
      break;
    }
    case "deco": {
      s.plaster(x, top, w, H, wall, 0.035, b.seed), edge();
      const ac2 = ["#48b0a8", "#e87a8c", "#f0a848", "#6a8ad0"][Math.floor(q() * 4)]!;
      const mid = x + (w >> 1);
      const cc = cols(9, 5, 4).filter((cx) => Math.abs(cx + 4 - mid) > 9);
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        s.p(x, y - 3, w, 2, tone(wall, 0.3)), s.p(x, y - 1, w, 1, tone(wall, -0.22)), s.p(x, y - 4, w, 1, ac2);
        for (const cx of cc) win(e, cx, y + 1, 9, 9, wall, { frame: "#f8f4e8", kind: "grid", sill: null });
      }
      // la pinna centrale, col nome acceso
      const fy = Math.max(3, top - 14);
      s.p(mid - 7, fy, 15, SHOP - fy, tone(wall, 0.2)), s.p(mid - 7, fy, 1, SHOP - fy, tone(wall, 0.44)), s.p(mid + 7, fy, 1, SHOP - fy, tone(wall, -0.24)), s.p(mid - 5, fy - 2, 11, 2, tone(wall, 0.3)), s.p(mid - 3, fy - 4, 7, 2, ac2);
      for (const d of [-5, 5]) s.p(mid + d, fy + 3, 1, SHOP - fy - 6, ac2);
      const word = ["RITZ", "HOTEL", "REX", "PALMA", "LIDO", "ROXY"][Math.floor(q() * 6)]!;
      const on = e.night > 0.25;
      s.self = on ? 255 : 0, write(s, mid - 2, fy + 7, word, on ? "#ffd0e8" : ac2, true), s.self = 0;
      for (let y = fy + 14 + word.length * 6; y < SHOP - 8; y += 11) s.disc(mid, y, 3, 3, "#f8f4e8"), s.g(mid - 1, y - 2, 3, 5, on ? "#ffd890" : "#4a80a8", on ? 255 : 0);
      if (on) { e.lampsQ.push([mid, fy + 18, 34, "#ff5cc0", 0.9]); s.g(x, top - 1, w, 1, "#ff6ac8"), s.g(x, top + fh + 1, w, 1, "#4ae8ff"), e.lampsQ.push([x + 8, top + 6, 26, "#ff5cc0", 0.5], [x + w - 8, top + fh, 26, "#38e8ff", 0.5]); }
      s.p(x, top - 3, w, 2, tone(wall, 0.24));
      break;
    }
    default: {
      s.plaster(x, top, w, H, wall, 0.035, b.seed), edge();
      const fr = q() < 0.5 ? "#4a5260" : "#8a6a4c";
      for (let f = 0; f < floors; f += 1) {
        const y = rowY(f);
        s.p(x + 2, y - 1, w - 4, 12, tone(wall, -0.5));
        for (let cx = x + 3; cx + 8 <= x + w - 3; cx += 9) win(e, cx, y, 9, 10, wall, { frame: fr, kind: "plain", sill: null });
        s.p(x, y + 11, w, 1, tone(wall, 0.3)), s.p(x, y + 12, w, 1, tone(wall, -0.14));
        if (f % 2 === 0) for (let i = x + 4 + ((f * 5) % 9); i < x + w - 6; i += 18) s.box(i, y - 1, 5, 12, q() < 0.6 ? "#a87850" : tone(wall, 0.1), 0.16); // pannelli frangisole
      }
      s.p(x - 1, top - 3, w + 2, 4, tone(wall, 0.1)), s.p(x - 1, top - 3, w + 2, 1, tone(wall, 0.36)), s.p(x, top + 1, w, 1, tone(wall, -0.36));
      if (q() < 0.45) { pots(e, x + 2, top - 3, w - 4), pots(e, x + 4, top - 4, w - 10), s.p(x + 8, top - 12, 1, 9, "#6a5a4c"), s.p(x + 22, top - 12, 1, 9, "#6a5a4c"), s.p(x + 5, top - 13, 21, 1, "#8a7a64"); }
      else roof(e, b, top - 3, ["vent", "stairs", "mast", "dish"]);
    }
  }
  if (e.snow) for (let i = -1; i <= w; i += 1) { const y = topAt(e, x + i); y < SHOP && s.p(x + i, y, 1, 1 + Math.round(smooth(i, 1, 6, b.seed) * 2), "#eef4ff"); }
}
const lum0 = (c: C) => { const n = typeof c === "number" ? c : parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const topAt = (e: Env, x: number) => { if (x < 0 || x >= e.W) return 999; for (let y = 0; y < BASE; y += 1) if (e.s.e[y * e.W + x] !== SKY && e.s.e[y * e.W + x] !== 253) return y; return 999; };
function chimney(e: Env, x: number, y: number, c: C) {
  const { s } = e;
  s.bricks(x, y - 7, 8, 9, c, { bw: 3, bh: 2 }), s.p(x, y - 7, 1, 9, tone(c, 0.2)), s.p(x + 7, y - 7, 1, 9, tone(c, -0.34)), s.p(x - 1, y - 9, 10, 2, tone(c, 0.12)), s.cyl(x + 1, y - 12, 2, 3, "#c06a44"), s.cyl(x + 5, y - 12, 2, 3, "#c06a44");
  if (e.q() < 0.6) e.smoke.push({ x: x + 2, y: y - 13 });
}
type RoofBit = "water" | "stairs" | "mast" | "vent" | "chimney" | "antenna" | "none" | "dish" | "tank" | "board" | "bluetank";
function roof(e: Env, b: House, y: number, kinds: RoofBit[]) {
  const { s, q } = e;
  let x = b.x + 3 + Math.floor(q() * 5);
  while (x < b.x + b.w - 14) {
    const k = kinds[Math.floor(q() * kinds.length)]!;
    let w = 10;
    if (k === "water") {
      w = 16;
      for (const d of [1, 6, 11]) s.p(x + d, y - 8, 1, 8, "#3a2c28"); s.line(x + 1, y - 1, x + 11, y - 7, "#3a2c28");
      for (let i = 0; i < 13; i += 1) s.p(x + i, y - 19, 1, 11, tone("#8a5c40", i < 2 ? 0.1 : i < 5 ? 0.24 : i > 9 ? -0.36 : i % 2 ? -0.08 : 0)); s.p(x, y - 15, 13, 1, "#3a2c28"), s.p(x, y - 11, 13, 1, "#3a2c28");
      for (let j = 0; j < 5; j += 1) s.p(x + j - 1 + (j >> 1), y - 20 - j, 15 - (j + (j >> 1)) * 2, 1, tone("#5c4a48", j === 0 ? -0.3 : 0.06));
    } else if (k === "stairs") (w = 16), s.box(x, y - 10, 13, 10, tone(b.wall, -0.06)), s.p(x + 4, y - 7, 5, 7, "#3a3c48"), s.p(x + 5, y - 6, 3, 6, "#5a6470"), s.p(x - 1, y - 11, 15, 1, tone(b.wall, 0.2)), e.night > 0.3 && (s.g(x + 5, y - 9, 3, 1, "#ffe0a0"), e.lampsQ.push([x + 6, y - 6, 12, "#ffc070", 0.8]));
    else if (k === "mast") (w = 12), s.p(x + 4, y - 22, 1, 22, "#8a94a8"), s.line(x, y, x + 4, y - 10, "#6a7488"), s.line(x + 9, y, x + 4, y - 10, "#6a7488"), s.p(x + 2, y - 18, 5, 1, "#8a94a8"), s.p(x + 3, y - 14, 3, 1, "#8a94a8"), e.blink.push({ x: x + 4, y: y - 23, w: 1, h: 1, c: "#ff4050", ms: 900, k: x });
    else if (k === "vent") (w = 14), s.box(x, y - 6, 11, 6, "#8a929c"), [1, 3, 5].forEach((i) => s.p(x + 1, y - i, 6, 1, "#5a626c")), s.p(x + 8, y - 5, 2, 4, "#5a626c"), s.cyl(x + 11, y - 9, 2, 9, "#a0a8b0"), e.smoke.push({ x: x + 11, y: y - 10 });
    else if (k === "chimney") (w = 13), chimney(e, x, y, "#b0704c");
    else if (k === "antenna") (w = 11), s.p(x + 4, y - 15, 1, 15, "#5a6070"), s.p(x, y - 14, 9, 1, "#7a8294"), s.p(x + 1, y - 11, 7, 1, "#7a8294"), [0, 2, 4, 6, 8].forEach((i) => s.p(x + i, y - 15, 1, 3, "#7a8294"));
    else if (k === "dish") (w = 14), s.disc(x + 5, y - 7, 5, 5, "#d8dce4"), s.disc(x + 6, y - 6, 3, 3, "#a0a8b8"), s.line(x + 5, y - 7, x + 10, y - 11, "#5a6070"), s.p(x + 5, y - 2, 1, 2, "#5a6070"), s.p(x + 3, y - 1, 5, 1, "#5a6070");
    else if (k === "tank") (w = 16), s.tube(x, y - 11, 12, 8, "#b8c0c8"), s.p(x + 3, y - 11, 1, 8, "#7a828c"), s.p(x + 8, y - 11, 1, 8, "#7a828c"), s.p(x + 1, y - 3, 1, 3, "#5a6068"), s.p(x + 10, y - 3, 1, 3, "#5a6068"), s.p(x + 5, y - 13, 3, 2, "#8a929c");
    else if (k === "bluetank") (w = 13), s.cyl(x, y - 10, 9, 9, "#3a78c0"), s.p(x, y - 7, 9, 1, "#2a5890"), s.p(x + 2, y - 12, 5, 2, "#5a98d8"), s.p(x - 1, y - 1, 11, 1, "#5a5454");
    else if (k === "board" && b.w > 34) {
      w = 34;
      const c = NEON[Math.floor(q() * NEON.length)]!;
      const on = e.night > 0.25;
      const word = nameOf(e.town, "tv", Math.floor(q() * 50));
      const bw = Math.max(26, wordW(word) + 8);
      for (const d of [3, bw - 4]) s.p(x + d, y - 6, 1, 6, "#4a4c58"); s.line(x + 3, y, x + bw - 4, y - 6, "#4a4c58");
      s.p(x, y - 19, bw, 13, "#1a1a26"), s.g(x + 1, y - 18, bw - 2, 11, on ? mix(c, "#14121c", 0.72) : mix(c, "#e8e4d8", 0.4), on ? 255 : 0), s.self = on ? 255 : 0, write(s, x + Math.round((bw - wordW(word)) / 2), y - 15, word, on ? mix(c, "#ffffff", 0.5) : "#22202c"), s.self = 0;
      if (on) e.blink.push({ x, y: y - 19, w: bw, h: 13, c, ms: 3100, k: x }), e.lampsQ.push([x + bw / 2, y - 8, 30, c, 0.6]);
    }
    x += w + 3 + Math.floor(q() * 9);
  }
}

// ------------------------------------------------------------------ il piano terra
const GOODS: Record<ShopKind, [string, string, string]> = { cafe: ["#8a5030", "#ffc870", "#6a2c1c"], libri: ["#5c4030", "#ffd890", "#2c4a3c"], pane: ["#a87040", "#ffdc98", "#b85c3c"], tv: ["#24304c", "#7ac8ff", "#22304e"], fiori: ["#3c5c44", "#ffe8c0", "#2f6a48"], barbiere: ["#4a5a6c", "#e8f4ff", "#a83444"], farmacia: ["#c8d8d4", "#e8fff4", "#2a8a5c"], bucato: ["#8ab0c0", "#e0f4ff", "#3a7ca0"], frutta: ["#7a6a48", "#ffe4a8", "#3c7a44"], giochi: ["#2c1c4c", "#d07aff", "#4a1c6c"], dischi: ["#4a2c40", "#ffb878", "#1c1a28"], moda: ["#8a7470", "#ffeed4", "#22202c"], bar: ["#4a2430", "#ff9a5c", "#5a1c2c"], video: ["#2c2c50", "#8ac0ff", "#b82c4c"], foto: ["#4a4a58", "#ffe8a0", "#e0a020"] };
function goods(e: Env, k: ShopKind, x: number, y: number, w: number, h: number) {
  // quello che si vede in vetrina
  const { s, q } = e;
  const b = y + h;
  const row = (step: number, f: (cx: number, i: number) => void) => { for (let i = 0; i * step + step <= w; i += 1) f(x + 1 + i * step, i); };
  if (k === "cafe" || k === "bar") {
    s.p(x, y + 2, w, 1, "#5a3420"), row(3, (cx, i) => { const c = ["#4a8a5c", "#c88a3c", "#a83c4c", "#d8e0ec", "#4a6aa0"][(i * 3) % 5]!; s.p(cx, y, 1, 2, c), s.p(cx, y + 4, 2, 3, c), s.dot(cx, y + 3, c); }), s.p(x, y + 7, w, 1, "#5a3420"), s.p(x, b - 5, w, 5, "#6a3c26"), s.p(x, b - 5, w, 1, "#c88b5c");
    if (w > 18) s.p(x + 4, b - 9, 7, 4, "#b8c0cc"), s.p(x + 4, b - 9, 7, 1, "#e8ecf4"), s.p(x + 6, b - 7, 1, 2, "#3a3440");
  } else if (k === "libri" || k === "video" || k === "dischi") {
    for (let j = 0; j < h - 2; j += 5) { s.p(x, y + j + 4, w, 1, "#4a3024"); for (let i = 0; i < w - 1; i += 2) s.p(x + i, y + j + (q() < 0.3 ? 1 : 0), 2, 4, ["#a83c3c", "#3c5a8c", "#c8963c", "#3c7a5c", "#7a4a8c", "#d8d0bc"][Math.floor(q() * 6)]!), q() < 0.5 && s.dot(x + i, y + j + 2, "#f0e0b0"); }
  } else if (k === "tv") {
    row(9, (cx, i) => { for (const j of [0, 8]) if (y + j + 7 <= b) { s.p(cx, y + j, 8, 6, "#2a2c3a"), s.p(cx + 1, y + j + 1, 5, 4, ["#5ac0ff", "#ff7ac0", "#7affb0", "#ffd070"][(i + j) % 4]!), s.p(cx + 1, y + j + 1, 5, 1, "#e8f4ff"), s.dot(cx + 6, y + j + 2, "#ff5060"); if (j === 0) e.tv.push({ x: cx + 1, y: y + 1, w: 5, h: 4 }); } });
  } else if (k === "pane") {
    s.p(x, y + 5, w, 1, "#7a4a2c"), row(4, (cx, i) => { s.p(cx, y + 2 + (i % 2), 3, 3 - (i % 2), "#d89048"), s.p(cx, y + 2 + (i % 2), 3, 1, "#f0c078"), s.p(cx, b - 3, 3, 2, i % 3 ? "#c87838" : "#f0d0a0"), s.dot(cx + 1, b - 4, i % 3 ? "#e8a860" : "#e85c6c"); }), s.p(x, b - 1, w, 1, "#e8dcc4");
  } else if (k === "fiori") {
    for (let i = 0; i < w; i += 1) for (let j = 0; j < 8; j += 1) { const z = grain(x + i, y + j, 3); z < 0.55 + j * 0.05 && s.dot(x + i, b - 8 + j, z < 0.12 ? "#ff5c8a" : z < 0.2 ? "#ffd23d" : z < 0.27 ? "#f4f0ff" : z < 0.4 ? "#58a85c" : "#2f7040"); }
  } else if (k === "barbiere") {
    row(11, (cx) => { s.p(cx + 1, y, 7, 7, "#c0dcec"), s.p(cx + 1, y, 7, 1, "#8a6a4c"), s.p(cx + 2, b - 6, 5, 3, "#a83444"), s.p(cx + 2, b - 9, 2, 4, "#c04858"), s.p(cx + 4, b - 3, 1, 3, "#b8c0cc"); });
  } else if (k === "farmacia") {
    for (let j = 0; j < h - 3; j += 4) { s.p(x, y + j + 3, w, 1, "#a8bcb8"); for (let i = 0; i < w - 1; i += 3) s.p(x + i, y + j + (i % 2), 2, 3 - (i % 2), ["#ffffff", "#5ac08a", "#e87a8a", "#7ab0e0"][Math.floor(q() * 4)]!); }
  } else if (k === "bucato") row(9, (cx) => { s.box(cx, b - 10, 8, 10, "#e0e8ec", 0.2), s.disc(cx + 4, b - 5, 2, 2, "#4a7a9c"), s.p(cx + 1, b - 9, 4, 1, "#8aa0b0"); });
  else if (k === "frutta") { for (let j = 0; j < 2; j += 1) row(7, (cx, i) => { const c = ["#e8503c", "#f0a030", "#7ac04a", "#f0d840", "#a04ac0", "#e87a4a"][(i + j * 2) % 6]!; s.p(cx, y + 4 + j * 7, 6, 3, "#8a5c38"), s.p(cx, y + 2 + j * 7, 6, 2, c), s.dot(cx + 1, y + 1 + j * 7, c), s.dot(cx + 4, y + 1 + j * 7, c), s.dot(cx + 1, y + 2 + j * 7, tone(c, 0.4)); }); }
  else if (k === "giochi") row(9, (cx, i) => { s.box(cx, y + 1, 7, h - 1, ["#5a2c9c", "#c83c6c", "#2c6ab0"][i % 3]!, 0.2), s.p(cx + 1, y + 3, 5, 4, "#0c1020"), s.p(cx + 2, y + 4, 2, 1, "#7affb0"), s.dot(cx + 4, y + 5, "#ffd23d"), s.p(cx + 1, y + 8, 5, 1, "#e8ecf4"), e.tv.push({ x: cx + 1, y: y + 3, w: 5, h: 4 }); });
  else if (k === "moda") row(9, (cx, i) => { const c = ["#c83c5c", "#3c6ab0", "#e0c060", "#4a8a6c"][Math.floor(q() * 4)]!; s.p(cx + 3, y + 1, 2, 2, "#e8d0b8"), s.p(cx + 1, y + 3, 6, 5, c), s.p(cx + 1, y + 3, 1, 5, tone(c, -0.3)), i % 2 ? s.p(cx + 1, y + 8, 6, 4, c) : s.p(cx + 2, y + 8, 4, 4, "#3a3c54"), s.p(cx + 3, b - 2, 2, 2, "#8a8490"); });
  else row(7, (cx, i) => { s.p(cx, y + 1 + (i % 2) * 2, 6, 5, "#e8e4d8"), s.p(cx + 1, y + 2 + (i % 2) * 2, 4, 3, ["#5a90c0", "#c07a5a", "#6a9a5c"][i % 3]!), s.p(cx + 1, b - 4, 4, 3, "#22202c"), s.dot(cx + 2, b - 3, "#8ab8d8"); });
}
function shopfront(e: Env, b: House) {
  const { s, q } = e;
  const { x, w } = b;
  const kind = b.shop!;
  const [wood, glow, frame0] = GOODS[kind];
  const frame = tone(frame0, 0.04);
  const open = e.shops.get(kind) ?? false;
  s.p(x, SHOP, w, BASE - SHOP, tone(b.wall, -0.1)), s.p(x, SHOP, w, 1, tone(b.wall, 0.2)), s.p(x, SHOP + 1, w, 1, tone(b.wall, -0.4));
  s.p(x + 2, SHOP + 2, w - 4, BASE - SHOP - 2, frame), s.p(x + 2, SHOP + 2, 1, BASE - SHOP - 2, tone(frame, 0.24)), s.p(x + w - 3, SHOP + 2, 1, BASE - SHOP - 2, tone(frame, -0.36));
  const name = nameOf(e.town, kind, b.seed);
  // la fascia col nome
  const on = e.night > 0.25 && open;
  s.box(x + 3, SHOP + 2, w - 6, 8, tone(frame, -0.12), 0.2);
  const nw = wordW(name);
  const nx = x + Math.round((w - nw) / 2);
  const nc = NEON[b.seed % NEON.length]!;
  if (nw < w - 8) s.self = on ? 255 : 0, write(s, nx, SHOP + 4, name, on ? mix(nc, "#ffffff", 0.45) : mix("#f4e8c8", frame, 0.05)), s.self = 0;
  if (on) e.lampsQ.push([x + w / 2, SHOP + 6, Math.min(44, w * 0.6), nc, 0.5]);
  const dw = 9;
  const dx = b.seed % 2 ? x + w - dw - 5 : x + 5;
  const gx = b.seed % 2 ? x + 5 : x + dw + 8;
  const gw = w - dw - 13;
  e.doors.push({ id: `shop:${kind}`, x, y: SHOP, w, h: BASE - SHOP, dx });
  const gy = SHOP + 11;
  const gh = 12;
  s.p(gx - 1, gy - 1, gw + 2, gh + 2, tone(frame, -0.45));
  if (open) {
    s.self = e.night > 0.3 ? 235 : 60;
    s.p(gx, gy, gw, gh, tone(wood, 0.08)), s.p(gx, gy, gw, 3, mix(wood, glow, 0.6)), s.p(gx, gy + 3, gw, 3, mix(wood, glow, 0.3));
    goods(e, kind, gx, gy, gw, gh);
    s.self = 0;
    if (e.night > 0.3) e.lampsQ.push([gx + gw / 2, BASE + 4, Math.max(26, gw * 0.95), glow, 0.95], [gx + gw / 2, gy + 6, gw * 0.8, glow, 0.3]);
    else for (let i = 0; i < gh; i += 1) { s.veil(gx + gw - 5 - i, gy + i, 2, 1, "#e8f4ff", 0.3), s.veil(gx + gw - 9 - i, gy + i, 1, 1, "#e8f4ff", 0.2); }
  } else {
    for (let i = 0; i < gh; i += 1) s.p(gx, gy + i, gw, 1, i % 2 ? "#7a8290" : "#949ca8"); s.p(gx, gy + gh - 1, gw, 1, "#4a505c");
    if (q() < 0.6) tag(e, gx + 3 + Math.floor(q() * Math.max(1, gw - 18)), gy + 3);
  }
  s.p(gx, gy, 1, gh, tone(frame, 0.1)), gw > 30 && s.p(gx + (gw >> 1), gy, 1, gh, tone(frame, 0.1));
  s.box(gx - 1, gy + gh + 1, gw + 2, BASE - gy - gh - 1, tone(frame, 0.02), 0.18);
  // la porta a vetri
  s.p(dx - 1, gy - 1, dw + 2, BASE - gy + 1, tone(frame, -0.5)), s.box(dx, gy, dw, BASE - gy, tone(frame, 0.12), 0.2), s.g(dx + 2, gy + 2, dw - 4, 6, on ? mix(glow, wood, 0.2) : e.night > 0.3 ? "#1a2238" : "#4a708c", on ? 235 : 0), s.dot(dx + (b.seed % 2 ? 1 : dw - 2), gy + 8, "#ffd23d"), open && s.p(dx + 3, gy + 4, 3, 2, "#e8ecf4");
  // la tenda: a righe, con l'ombra sotto
  if (["cafe", "pane", "frutta", "fiori", "moda", "bar"].includes(kind) && q() < 0.86) {
    const c = kind === "frutta" ? "#3c8a54" : kind === "bar" ? "#8a2438" : ["#c8404c", "#3c7a5c", "#d8883c", "#3c5a9c"][b.seed % 4]!;
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < gw + 4; i += 1) { const st = Math.floor(i / 4) % 2; s.dot(gx - 2 + i, gy - 1 + j, tone(st ? "#f0ece0" : c, 0.14 - j * 0.07)); }
    for (let i = 0; i < gw + 4; i += 1) { const st = Math.floor(i / 4) % 2; (i % 4 !== 3) && s.dot(gx - 2 + i, gy + 4, tone(st ? "#f0ece0" : c, -0.3)); }
    s.veil(gx, gy + 5, gw, 2, "#0a0a16", 0.34);
  }
  if (kind === "farmacia") { s.p(x + w - 8, SHOP - 9, 9, 9, "#14241c"), s.g(x + w - 5, SHOP - 8, 3, 7, "#4aff8c", 255), s.g(x + w - 7, SHOP - 6, 7, 3, "#4aff8c", 255), e.night > 0.25 && e.lampsQ.push([x + w - 4, SHOP - 4, 26, "#4aff8c", 0.8]); }
  if (kind === "barbiere") { for (let j = 0; j < 10; j += 1) s.p(dx + (b.seed % 2 ? -4 : dw + 1), gy + j, 2, 1, ["#e8ecf4", "#c83a4c", "#e8ecf4", "#3a62b0"][j % 4]!); }
  if (kind === "frutta" && open) for (let i = 0; i < Math.min(4, Math.floor(gw / 10)); i += 1) { const cx = gx + i * 10; const c = ["#e8503c", "#f0a030", "#7ac04a", "#f0d840"][(i + b.seed) % 4]!; s.box(cx, BASE - 5, 9, 5, "#a87848", 0.2), s.p(cx + 1, BASE - 7, 7, 2, c), s.dot(cx + 2, BASE - 8, c), s.dot(cx + 5, BASE - 8, tone(c, 0.2)), s.dot(cx + 2, BASE - 7, tone(c, 0.4)); }
  if (kind === "fiori" && open) for (let i = 0; i < Math.min(4, Math.floor(gw / 8)); i += 1) { const cx = gx + i * 8; s.cyl(cx, BASE - 5, 6, 5, "#8a94a0"); for (let k = 0; k < 9; k += 1) s.dot(cx - 1 + ((k * 5) % 8), BASE - 6 - (k % 4), k % 3 ? "#3c8a4c" : ["#ff5c8a", "#ffd23d", "#f4f0ff", "#c06aff"][(i + b.seed) % 4]!); }
  if (kind === "cafe" && open && !e.wet && !e.snow) e.cafes.push(gx + 2);
}
function tag(e: Env, x: number, y: number) {
  const c = NEON[Math.floor(e.q() * NEON.length)]!;
  for (let i = 0; i < 14; i += 1) { const yy = y + Math.round(Math.sin(i * 1.3) * 2 + 2); e.s.p(x + i, yy, 1, 3, tone(c, -0.12)), i % 4 === 0 && e.s.dot(x + i, yy + 4, tone(c, -0.3)); }
}
/** Il portone di chi ci abita: gradini, citofono, cassette della posta. */
function doorway(e: Env, b: House) {
  const { s, q } = e;
  const { x, w } = b;
  const st = ["brick", "terra", "gable"].includes(b.style) ? "#b8a890" : tone(b.wall, -0.1);
  if (b.style === "tower" || b.style === "modern") return lobby(e, b, "#ffe0a8");
  s.p(x, SHOP, w, BASE - SHOP, st);
  for (let j = 0, k = 0; j < BASE - SHOP; j += 6, k += 1) { s.p(x, SHOP + j + 5, w, 1, tone(st, -0.26)), s.p(x, SHOP + j, w, 1, tone(st, 0.12)); for (let i = k % 2 ? 6 : 0; i < w; i += 12) s.p(x + i, SHOP + j, 1, 6, tone(st, -0.26)); }
  s.p(x - 1, SHOP - 1, w + 2, 2, tone(st, 0.28)), s.p(x, SHOP + 1, w, 1, tone(st, -0.4)), s.p(x, BASE - 3, w, 3, tone(st, -0.3)), s.p(x + w - 1, SHOP, 1, BASE - SHOP, tone(st, -0.4));
  const n = Math.max(1, Math.floor(w / 40));
  const uw = Math.floor(w / n);
  for (let i = 0; i < n; i += 1) {
    const dx = x + i * uw + Math.round(uw / 2) - 5 + (q() < 0.5 ? -6 : 5);
    const c = ["#2c5a4c", "#8a2c34", "#24406e", "#5a3424", "#c8a03c", "#22202c"][Math.floor(q() * 6)]!;
    s.p(dx - 3, SHOP + 3, 17, BASE - SHOP - 3, tone(st, 0.2)), s.p(dx - 3, SHOP + 3, 17, 1, tone(st, 0.4)), s.p(dx - 1, SHOP + 5, 13, BASE - SHOP - 5, "#15121c");
    s.g(dx, SHOP + 5, 11, 4, e.night > 0.3 ? "#ffd080" : "#6a90a8", e.night > 0.3 ? 255 : 0), s.p(dx + 5, SHOP + 5, 1, 4, c), s.p(dx + 2, SHOP + 5, 1, 4, c), s.p(dx + 8, SHOP + 5, 1, 4, c);
    s.box(dx, SHOP + 10, 11, 14, c, 0.24); for (const [a, h] of [[2, 4], [8, 4]] as const) s.p(dx + 1, SHOP + 9 + a, 4, h, tone(c, -0.2)), s.p(dx + 6, SHOP + 9 + a, 4, h, tone(c, -0.2)), s.p(dx + 1, SHOP + 9 + a + h, 4, 1, tone(c, 0.2)), s.p(dx + 6, SHOP + 9 + a + h, 4, 1, tone(c, 0.2)); s.dot(dx + 5, SHOP + 17, "#ffd23d"), s.p(dx + 5, SHOP + 10, 1, 14, tone(c, -0.4));
    s.p(dx - 2, BASE - 2, 15, 1, "#d0c8b8"), s.p(dx - 3, BASE - 1, 17, 1, "#a8a090");
    s.p(dx + 15, SHOP + 11, 3, 6, "#a8b0bc"), [0, 2, 4].forEach((j) => s.dot(dx + 16, SHOP + 12 + j, "#4a5260"));
    if (e.night > 0.3) s.g(dx - 5, SHOP + 6, 2, 3, "#fff0c0"), e.lampsQ.push([dx + 4, SHOP + 12, 24, "#ffc878", 0.95]);
    for (const wx of [dx - 17, dx + 21]) if (wx > x + 3 && wx + 9 < x + w - 2) { win(e, wx, SHOP + 6, 9, 11, st, { frame: "#e8e0cc", sill: tone(st, 0.2) }), e.slots.pop(); for (let k = 0; k < 9; k += 2) s.p(wx + k, SHOP + 6, 1, 11, "#2a2834"); s.p(wx, SHOP + 11, 9, 1, "#2a2834"); }
  }
  if (q() < 0.3) tag(e, x + 3 + Math.floor(q() * Math.max(1, w - 24)), SHOP + 14);
}
function lobby(e: Env, b: House, glow: C, frame: C = "#5a6474") {
  const { s, q } = e;
  const { x, w } = b;
  s.p(x, SHOP, w, 26, tone(frame, -0.1)), s.p(x, SHOP, w, 3, tone(frame, 0.24)), s.p(x, SHOP + 3, w, 1, tone(frame, -0.4));
  const on = e.night > 0.25;
  s.self = on ? 230 : 40;
  s.p(x + 3, SHOP + 5, w - 6, 18, "#4a4a58"), s.p(x + 3, SHOP + 5, w - 6, 5, mix(glow, "#4a4a58", 0.3)), s.p(x + 3, SHOP + 10, w - 6, 5, mix(glow, "#4a4a58", 0.6)), s.p(x + 3, SHOP + 20, w - 6, 3, "#8a8078");
  for (let i = x + 7; i < x + w - 8; i += 12) s.p(i, SHOP + 6, 5, 1, "#fffbe8");
  const m = x + (w >> 1);
  s.p(m - 10, SHOP + 16, 20, 6, "#8a5a3c"), s.p(m - 10, SHOP + 16, 20, 1, "#d8a070"), s.p(m - 1, SHOP + 12, 3, 4, "#2c3a54"), s.p(m - 1, SHOP + 9, 3, 3, "#d8a888");
  for (const px of [x + 6, x + w - 11]) s.p(px + 1, SHOP + 19, 3, 3, "#c8ccd4"), s.p(px, SHOP + 13, 5, 6, "#3c7a4c"), s.p(px + 1, SHOP + 11, 2, 3, "#58a05c");
  s.self = 0;
  for (let i = x + 3; i < x + w - 3; i += 9) s.p(i, SHOP + 5, 1, 19, frame);
  s.p(x + 2, SHOP + 23, w - 4, 3, tone(frame, 0.1)), s.p(m - 7, SHOP + 5, 15, 21, tone(frame, -0.4)), s.g(m - 6, SHOP + 6, 6, 20, on ? mix(glow, "#5a5a68", 0.4) : "#4a7090", on ? 220 : 0), s.g(m + 1, SHOP + 6, 6, 20, on ? mix(glow, "#5a5a68", 0.4) : "#4a7090", on ? 220 : 0), s.p(m - 1, SHOP + 15, 1, 4, "#e8ecf4"), s.p(m + 1, SHOP + 15, 1, 4, "#e8ecf4");
  if (!on) for (let i = 0; i < 18; i += 1) s.veil(x + w - 12 - i, SHOP + 5 + i, 3, 1, "#e8f4ff", 0.24);
  if (on) e.lampsQ.push([m, BASE + 4, w * 0.7, glow, 0.8]);
  void q;
}
/** Il piano terra dei sistemi che conosci: ognuno col suo aspetto. */
function office(e: Env, b: House, k: string) {
  const { s } = e;
  const { x, w } = b;
  const m = x + (w >> 1);
  const on = e.night > 0.25;
  const top = (c: C) => (s.p(x, SHOP, w, 26, c), s.p(x - 1, SHOP - 1, w + 2, 3, tone(c, 0.24)), s.p(x, SHOP + 2, w, 1, tone(c, -0.4)), s.p(x, BASE - 2, w, 2, tone(c, -0.3)));
  const pane = (px: number, py: number, pw: number, ph: number, c: C, n: C = "#4a7898") => (s.p(px - 1, py - 1, pw + 2, ph + 2, "#1c1c28"), s.g(px, py, pw, ph, on ? c : n, on ? 235 : 0), s.g(px, py, pw, Math.ceil(ph / 3), on ? tone(c, 0.24) : tone(n, 0.2), on ? 235 : 0));
  if (k === "ban") {
    top("#c8bca4"); for (let i = x + 4; i < x + w - 6; i += 12) s.cyl(i, SHOP + 4, 5, 20, "#e0d6c0"), s.p(i - 1, SHOP + 3, 7, 2, "#f0e8d4"), s.p(i - 1, BASE - 3, 7, 3, "#b0a48c"); s.p(m - 8, SHOP + 4, 17, 22, "#8a7c68"), s.box(m - 6, SHOP + 6, 6, 20, "#b8862c", 0.3), s.box(m + 1, SHOP + 6, 6, 20, "#b8862c", 0.3), [0, 6, 12].forEach((j) => (s.p(m - 5, SHOP + 8 + j, 4, 4, "#8a5c18"), s.p(m + 2, SHOP + 8 + j, 4, 4, "#8a5c18"))); if (on) e.lampsQ.push([m, SHOP + 12, 30, "#ffd078", 1]);
  } else if (k === "pol") {
    top("#5c6c84"); for (let i = 0; i < w; i += 1) for (let j = 0; j < 4; j += 1) s.dot(x + i, SHOP + 21 + j, (Math.floor(i / 4) + (j >> 1)) % 2 ? "#e8ecf4" : "#24406e"); for (const px of [x + 5, x + w - 18]) pane(px, SHOP + 6, 13, 12, "#dfeaff"), [0, 3, 6, 9].forEach((j) => s.p(px, SHOP + 8 + j, 13, 1, on ? "#a8b8d8" : "#3a5a7a")); s.p(m - 7, SHOP + 5, 15, 21, "#1c1c28"), s.box(m - 6, SHOP + 6, 6, 20, "#2c4c80"), s.box(m + 1, SHOP + 6, 6, 20, "#2c4c80"); for (const d of [-10, 10]) s.p(m + d - 1, SHOP + 5, 4, 1, "#2a2c3a"), s.g(m + d - 1, SHOP + 6, 4, 5, "#4a92ff"), e.lampsQ.push([m + d, SHOP + 8, 26, "#4a92ff", on ? 1 : 0.12]);
  } else if (k === "osp") {
    top("#d8e0e4"), s.p(x, SHOP + 4, w, 3, "#c83a4c"); pane(m - 11, SHOP + 9, 22, 17, "#e8fff4", "#6aa0a8"), s.p(m, SHOP + 9, 1, 17, "#8aa0a8"), s.p(m - 14, SHOP + 7, 28, 2, "#a8b4bc"); for (const px of [x + 5, x + w - 14]) pane(px, SHOP + 10, 9, 9, "#dcfff0", "#6aa0a8"); if (on) e.lampsQ.push([m, BASE, 36, "#c8ffe4", 1]);
  } else if (k === "tv" || k === "neg" || k === "lab") {
    const c = k === "lab" ? "#b89aff" : "#8ad0ff"; top(k === "lab" ? "#b8bcc8" : "#3a3448"); pane(x + 5, SHOP + 6, w - 24, 15, k === "lab" ? "#e4d8ff" : "#3a4a78"); s.self = on ? 235 : 90; if (k === "lab") for (let i = 0; i < w - 30; i += 8) { const cc = NEON[(i / 8) % 6 | 0]!; s.p(x + 8 + i, SHOP + 13, 4, 6, cc), s.p(x + 9 + i, SHOP + 10, 2, 3, "#e8ecf4"), s.p(x + 8 + i, SHOP + 13, 1, 6, tone(cc, 0.4)); } else for (let i = 0; i + 11 < w - 24; i += 11) for (const j of [0, 8]) s.p(x + 6 + i, SHOP + 6 + j, 9, 6, "#14141e"), s.p(x + 7 + i, SHOP + 7 + j, 7, 4, NEON[(i + j) % 6]!), e.tv.push({ x: x + 7 + i, y: SHOP + 7 + j, w: 7, h: 4 }); s.self = 0; s.p(x + w - 16, SHOP + 5, 12, 21, "#1c1c28"), s.box(x + w - 15, SHOP + 6, 10, 20, "#4a4c60"), s.g(x + w - 13, SHOP + 9, 6, 6, on ? c : "#4a7898", on ? 235 : 0); if (on) e.lampsQ.push([m, BASE, w * 0.6, c, 0.9]);
  } else if (k === "uni" || k === "gov") {
    top("#c4b8a0"); for (let i = x + 4; i < x + w - 8; i += 13) if (Math.abs(i + 4 - m) > 13) { s.p(i, SHOP + 7, 9, 13, tone("#c4b8a0", 0.2)), pane(i + 1, SHOP + 9, 7, 10, "#ffdc98"), s.p(i + 2, SHOP + 8, 5, 1, "#1c1c28"), s.p(i + 4, SHOP + 8, 1, 11, "#e8e0cc"); } s.p(m - 9, SHOP + 4, 19, 22, "#e0d6c0"), s.p(m - 6, SHOP + 8, 13, 18, "#2a1c1c"), s.p(m - 5, SHOP + 6, 11, 2, "#2a1c1c"), s.box(m - 5, SHOP + 10, 5, 16, "#6a3c26"), s.box(m + 1, SHOP + 10, 5, 16, "#6a3c26"), s.p(m - 11, BASE - 2, 23, 1, "#e0d6c0"), s.p(m - 13, BASE - 1, 27, 1, "#b0a48c"); if (k === "gov") for (const [d, c1, c2] of [[-14, "#3c7ac0", "#e8ecf4"], [14, "#c83a4c", "#ffd23d"]] as const) s.line(m + d, SHOP + 6, m + d + (d < 0 ? -5 : 5), SHOP - 6, "#d8dce4"), s.p(m + d + (d < 0 ? -9 : 3), SHOP - 5, 7, 3, c1), s.p(m + d + (d < 0 ? -9 : 3), SHOP - 2, 7, 3, c2); if (on) e.lampsQ.push([m, SHOP + 10, 32, "#ffd890", 1]);
  } else if (k === "tel" || k === "imp") {
    top(k === "tel" ? "#7a8a84" : "#8a8478"); s.p(x + 4, SHOP + 5, w - 26, 21, "#4a505c"); for (let i = 0; i < 20; i += 2) s.p(x + 5, SHOP + 6 + i, w - 28, 1, "#8a929e"), s.p(x + 5, SHOP + 7 + i, w - 28, 1, "#6a727e"); for (let i = 0; i < w - 26; i += 1) s.p(x + 4 + i, BASE - 3, 1, 3, Math.floor(i / 3) % 2 ? "#ffc21e" : "#22202c"); s.box(x + w - 18, SHOP + 6, 11, 20, k === "tel" ? "#3a6a58" : "#a85c2c"), s.p(x + w - 16, SHOP + 8, 7, 5, "#22202c"), s.p(x + w - 15, SHOP + 16, 5, 5, "#ffc21e"), s.p(x + w - 13, SHOP + 17, 1, 2, "#22202c"), s.dot(x + w - 13, SHOP + 20, "#22202c"); s.cyl(x + w - 5, SHOP + 3, 2, 23, "#a8b0b8"); if (on) s.g(x + w - 15, SHOP + 4, 5, 1, "#fff0c0"), e.lampsQ.push([x + w - 13, SHOP + 8, 26, "#ffd890", 1]);
  } else if (k === "mil") {
    top("#8a8c7c"); for (let i = 0; i < w; i += 11) s.p(x + i, SHOP + 3, 1, 21, "#6c6e60"); s.p(m - 10, SHOP + 5, 21, 21, "#2a2c28"); for (let i = 0; i < 21; i += 1) s.p(m - 10 + i, SHOP + 5, 1, 21, i % 3 ? "#5c6450" : "#464c3c"); for (let i = 0; i < w; i += 1) s.p(x + i, SHOP - 6 + Math.round(Math.sin(i * 0.9) * 2), 1, 1, "#a8b0b8"), i % 3 === 0 && s.dot(x + i, SHOP - 5 + Math.round(Math.cos(i) * 2), "#d8dce4"); for (const d of [-16, 14]) s.g(m + d, SHOP + 7, 3, 3, "#ff4a62"), e.lampsQ.push([m + d + 1, SHOP + 8, 20, "#ff4a62", on ? 1 : 0.1]);
  } else lobby(e, b, "#cfe8ff");
}
function plaque(e: Env, b: House, k: string) {
  // l'insegna sporgente col disegno: il sistema che conosci in città
  const { s } = e;
  const c = SIGN_COL[k] ?? "#38e8ff";
  const x = Math.max(2, b.x + 3);
  const y = SHOP - 19;
  const on = e.night > 0.2;
  s.p(x + 6, y - 3, 1, 3, "#3a3c48"), s.p(x, y - 3, 7, 1, "#3a3c48"), s.veil(x + 2, y + 2, 15, 15, "#05060b", 0.4);
  s.p(x, y, 15, 15, "#12121c"), s.g(x, y, 15, 1, on ? c : tone(c, -0.3), on ? 255 : 0), s.g(x, y + 14, 15, 1, on ? c : tone(c, -0.3), on ? 255 : 0), s.g(x, y, 1, 15, on ? c : tone(c, -0.3), on ? 255 : 0), s.g(x + 14, y, 1, 15, on ? c : tone(c, -0.3), on ? 255 : 0);
  s.g(x + 1, y + 1, 13, 13, mix(c, "#10101a", 0.84), on ? 255 : 0);
  (GLYPH[k] ?? GLYPH.uff!).forEach((l, j) => [...l].forEach((ch, i) => ch === "#" && s.g(x + 3 + i, y + 3 + j, 1, 1, on ? mix(c, "#ffffff", 0.4) : mix(c, "#ffffff", 0.15), on ? 255 : 90)));
  if (on) e.blink.push({ x, y, w: 15, h: 15, c, ms: 2700, k: b.seed % 9 }), e.lampsQ.push([x + 7, y + 7, 32, c, 0.95], [x + 8, BASE + 4, 22, c, 0.5]);
}

/** Lo slargo: un parapetto, le aiuole, e la città che si vede fino in fondo. */
function parapet(e: Env, x: number, w: number) {
  const { s, town } = e;
  const st = town.styles[0]!;
  const y = 108;
  const c = ["haus", "med", "sand", "deco"].includes(st) ? "#d8ccb4" : "#a8a8ac";
  // la siepe dietro
  for (let i = 0; i < w; i += 1) { const h = 5 + Math.round(smooth(x + i, 1, 5, 6) * 4); for (let j = 0; j < h; j += 1) { const z = grain(x + i, j, 12); s.dot(x + i, y + 3 - j, e.snow && j > h - 3 ? "#eef4ff" : z < 0.05 ? "#ff7a9c" : tone("#3c7a48", (j > h - 3 ? 0.2 : j < 2 ? -0.3 : 0) + (z - 0.5) * 0.4)); } }
  if (["haus", "med", "sand", "deco", "gable", "terra"].includes(st)) {
    s.p(x, y + 3, w, 13, "#3a3c4c"); // balaustra di pietra
    for (let i = 2; i < w - 2; i += 6) s.p(x + i + 1, y + 5, 3, 8, c), s.p(x + i, y + 7, 5, 3, c), s.p(x + i, y + 7, 1, 3, tone(c, 0.2)), s.p(x + i + 4, y + 7, 1, 3, tone(c, -0.3)), s.p(x + i + 3, y + 5, 1, 8, tone(c, -0.24));
    s.p(x, y + 2, w, 3, c), s.p(x, y + 2, w, 1, tone(c, 0.3)), s.p(x, y + 5, w, 1, tone(c, -0.4)), s.p(x, y + 13, w, 3, c), s.p(x, y + 13, w, 1, tone(c, 0.2)), s.p(x, y + 15, w, 1, tone(c, -0.36));
    for (const d of [0, (w >> 1) - 4, w - 8]) s.box(x + d, y, 8, 16, c, 0.2), s.p(x + d - 1, y - 1, 10, 2, tone(c, 0.24)), s.ball(x + d + 4, y - 4, 3, c, 0.34);
  } else {
    s.box(x, y + 10, w, 6, c, 0.18), s.p(x, y - 2, w, 2, "#5a6474"), s.p(x, y - 2, w, 1, "#8a94a4"), s.p(x, y + 4, w, 1, "#4a5260");
    for (let i = 0; i < w; i += 4) s.p(x + i, y, 1, 10, "#4a5260");
    for (let i = 0; i <= w - 3; i += Math.max(12, Math.floor((w - 3) / 3))) s.p(x + i, y - 4, 3, 14, "#5a6474"), s.p(x + i, y - 4, 1, 14, "#8a94a4"), s.p(x + i, y - 5, 3, 1, "#a8b0bc");
  }
}

// ------------------------------------------------------------------ quello che sta sul marciapiede
function tree(e: Env, x: number, kind: Town["tree"]) {
  const { s, q } = e;
  const y = BASE + 4;
  const seed = Math.floor(q() * 999);
  s.p(x - 5, y - 1, 11, 3, "#3c3430"), s.p(x - 5, y - 1, 11, 1, "#6a6470");
  const leaf = (cx: number, cy: number, r: number, c: C, sq = 0.8) => {
    for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) {
      const d = Math.hypot(i, j / sq) / r + (smooth(cx + i, cy + j, 3, seed) - 0.5) * 0.7;
      if (d > 0.95) continue;
      const l = (-i * 0.5 - j) / r + (grain((cx + i) >> 1, (cy + j) >> 1, seed) - 0.5) * 1.3;
      s.dot(cx + i, cy + j, e.snow && j < -r * 0.35 && l > 0.2 ? "#eef4ff" : tone(c, l > 0.75 ? 0.3 : l > 0.25 ? 0.13 : l < -0.75 ? -0.42 : l < -0.25 ? -0.22 : 0));
    }
  };
  if (kind === "palma") {
    const h = 48 + Math.floor(q() * 12);
    const b = q() < 0.5 ? -1 : 1;
    let tx = x;
    for (let j = 0; j < h; j += 1) { tx = x + Math.round(((j / h) ** 2) * 5 * b); s.p(tx - 1, y - j, 3, 1, j % 3 === 0 ? "#6a5240" : "#9a7a5a"), s.dot(tx - 1, y - j, "#b8967a"), s.dot(tx + 1, y - j, "#5a4434"); }
    const ty = y - h;
    for (const [a, l] of [[-2.9, 15], [-2.4, 17], [-1.9, 14], [-1.2, 14], [-0.7, 17], [-0.2, 15], [0.3, 12], [2.8, 12]] as const) for (let k = 0; k < l; k += 1) { const u = k / l; const px = tx + Math.cos(a) * k; const py = ty + Math.sin(a) * k * 0.8 + u * u * 11; s.p(px, py, 2, 1, tone("#3c8a4c", a > -1.5 ? -0.16 : 0.12)), s.p(px, py + 1, 1, 2 + Math.round((1 - u) * 2), k % 2 ? "#2a6a3c" : "#3c8a4c"); }
    s.p(tx - 2, ty, 5, 3, "#7a5a3c");
  } else if (kind === "abete") {
    s.p(x - 1, y - 10, 3, 10, "#5a4030");
    for (let j = 0; j < 46; j += 1) { const t = j % 11; const w = Math.round((1 - j / 50) * 13 * (0.62 + (1 - t / 11) * 0.42)); for (let i = -w; i <= w; i += 1) { const z = grain(x + i, j, seed); if (Math.abs(i) > w - 2 && z < 0.4) continue; s.dot(x + i, y - 8 - j, e.snow && t > 7 ? "#eef4ff" : tone("#2c6a50", (i < -w * 0.2 ? 0.14 : i > w * 0.4 ? -0.3 : 0) + (t < 3 ? -0.2 : 0) + (z - 0.5) * 0.24)); } }
  } else if (kind === "pino") {
    const h = 42;
    s.line(x, y, x + 2, y - h, "#7a5440", 2), s.line(x + 2, y - h + 12, x - 8, y - h - 2, "#7a5440"), s.line(x + 2, y - h + 10, x + 11, y - h - 2, "#6a4636");
    leaf(x - 7, y - h - 4, 9, "#3c7044", 0.5), leaf(x + 10, y - h - 4, 9, "#346440", 0.5), leaf(x + 1, y - h - 8, 12, "#44804c", 0.5);
  } else if (kind === "acacia") {
    s.line(x, y, x - 2, y - 26, "#6a4a38", 2), s.line(x - 2, y - 24, x - 12, y - 38, "#6a4a38"), s.line(x - 1, y - 26, x + 10, y - 38, "#5c4030");
    leaf(x - 10, y - 40, 11, "#7a9044", 0.36), leaf(x + 9, y - 42, 11, "#6a8440", 0.36), leaf(x, y - 45, 13, "#869c4c", 0.36);
  } else {
    const c = kind === "ciliegio" ? "#f0a8c0" : ["#4a8a4c", "#5a9448", "#3f7a4c"][seed % 3]!;
    s.cyl(x - 1, y - 24, 3, 24, "#7a6450"), s.dot(x, y - 12, "#4a3a30"), s.line(x, y - 20, x - 7, y - 32, "#6a5444"), s.line(x + 1, y - 20, x + 8, y - 32, "#5c4838");
    leaf(x - 7, y - 33, 9, c), leaf(x + 8, y - 34, 9, c), leaf(x + 1, y - 42, 11, c), leaf(x, y - 32, 8, tone(c, -0.12));
  }
}
function lampPost(e: Env, x: number) {
  const { s, town } = e;
  const y = BASE + 5;
  const c = "#2c303c";
  const old = ["haus", "terra", "gable", "med"].includes(town.styles[0]!);
  const on = e.night > 0.25;
  if (old) {
    s.cyl(x - 1, y - 44, 2, 44, c, 0.4), s.p(x - 2, y - 6, 4, 6, c), s.p(x - 3, y - 1, 6, 2, tone(c, 0.1)), s.p(x - 3, y - 36, 6, 1, c), s.p(x - 2, y - 53, 5, 1, c), s.g(x - 2, y - 52, 5, 7, on ? "#fff0b8" : "#a8b8c4", on ? 255 : 0), s.p(x - 3, y - 52, 1, 6, c), s.p(x + 3, y - 52, 1, 6, c), s.p(x - 2, y - 45, 5, 1, c), s.p(x - 1, y - 55, 3, 2, c);
    if (on) e.lampsQ.push([x, y - 48, 30, "#ffd488", 1.15], [x, y + 2, 40, "#ffc870", 0.95, 0.4]), s.cone(x, y - 44, y + 26, 4, 26, "#ffc870", 0.16);
    e.lamps.push(x);
  } else {
    s.cyl(x - 1, y - 58, 2, 58, "#6a7280", 0.3), s.p(x - 2, y - 5, 4, 5, "#5a626e"), s.p(x, y - 59, 12, 1, "#6a7280"), s.p(x + 1, y - 58, 3, 1, "#6a7280"), s.p(x + 8, y - 59, 8, 2, "#5a626e"), s.g(x + 9, y - 57, 6, 1, on ? "#fff4d0" : "#c4ccd4", on ? 255 : 0);
    if (on) e.lampsQ.push([x + 12, y - 54, 26, "#ffdc9c", 0.8], [x + 12, y + 3, 46, "#ffd088", 1, 0.4]), s.cone(x + 12, y - 56, y + 26, 3, 30, "#ffd088", 0.17);
    e.lamps.push(x + 12);
  }
}
function furniture(e: Env, x: number, k: number) {
  const { s, q } = e;
  const y = BASE + 4;
  if (k === 0) { const c = "#7a5034"; s.p(x + 1, y - 4, 2, 5, "#2a2c38"), s.p(x + 17, y - 4, 2, 5, "#2a2c38"), [0, 2].forEach((j) => (s.p(x, y - 9 + j, 20, 1, tone(c, 0.2)), s.p(x, y - 8 + j, 20, 1, tone(c, -0.2)))), s.p(x - 1, y - 5, 22, 2, tone(c, 0.12)), s.p(x - 1, y - 3, 22, 1, tone(c, -0.4)); } // panchina
  else if (k === 1) s.cyl(x, y - 9, 7, 10, "#3c5a4c"), s.p(x - 1, y - 10, 9, 2, "#2c443a"), s.p(x + 1, y - 7, 5, 1, "#1c2c26"), s.p(x + 1, y - 11, 5, 1, "#1c2c26"), s.p(x + 2, y - 12, 3, 2, "#e8ecf4"); // cestino
  else if (k === 2) s.cyl(x + 1, y - 7, 5, 7, "#c83a3c"), s.p(x, y - 9, 7, 2, "#e0504c"), s.p(x + 2, y - 11, 3, 2, "#c83a3c"), s.p(x - 1, y - 6, 2, 2, "#a82c30"), s.p(x + 6, y - 6, 2, 2, "#a82c30"), s.p(x, y, 7, 1, "#7a2028"); // idrante
  else if (k === 3) {
    // cabina del telefono
    const c = e.town.left && e.town.script === "lat" ? "#c02c38" : "#3a6a9c";
    s.p(x, y - 28, 14, 29, c), s.p(x, y - 28, 1, 29, tone(c, 0.3)), s.p(x + 13, y - 28, 1, 29, tone(c, -0.4)), s.p(x - 1, y - 30, 16, 3, tone(c, 0.12)), s.p(x + 1, y - 31, 12, 1, tone(c, 0.24)), s.g(x + 2, y - 27, 10, 2, e.night > 0.3 ? "#fff0c8" : "#e8ecf4", e.night > 0.3 ? 255 : 0), s.g(x + 2, y - 24, 10, 20, e.night > 0.3 ? "#ffe4a8" : "#6a90a8", e.night > 0.3 ? 200 : 0), s.p(x + 7, y - 20, 4, 8, "#2a2c38"), s.p(x + 8, y - 19, 2, 2, "#a8b0bc"), s.p(x + 6, y - 20, 1, 6, "#15121c");
    for (let i = 2; i < 13; i += 5) s.p(x + i - 1, y - 24, 1, 20, c); for (let j = -19; j < -4; j += 5) s.p(x + 2, y + j, 10, 1, c); if (e.night > 0.3) e.lampsQ.push([x + 7, y - 12, 26, "#ffe0a0", 0.8]);
  } else if (k === 4) {
    // l'edicola
    const c = "#2f6a54"; s.p(x, y - 25, 30, 26, c), s.p(x - 2, y - 28, 34, 4, tone(c, 0.18)), s.p(x - 2, y - 28, 34, 1, tone(c, 0.4)), s.p(x - 1, y - 24, 32, 1, tone(c, -0.45)), s.g(x + 2, y - 22, 26, 12, e.night > 0.3 ? "#ffd890" : "#7a6a50", e.night > 0.3 ? 220 : 0);
    s.self = e.night > 0.3 ? 200 : 0; for (let j = 0; j < 3; j += 1) for (let i = 0; i < 6; i += 1) { const p = NEON[Math.floor(q() * 6)]!; s.p(x + 3 + i * 4, y - 21 + j * 4, 3, 3, tone(p, -0.1)), s.p(x + 3 + i * 4, y - 21 + j * 4, 3, 1, "#f4f0e4"); } s.self = 0; s.box(x + 1, y - 9, 28, 9, tone(c, -0.08)); for (let i = 0; i < 4; i += 1) s.p(x + 3 + i * 6, y - 11, 5, 2, "#e8ecf4"), s.p(x + 3 + i * 6, y - 10, 5, 1, "#8a90a0"); if (e.night > 0.3) e.lampsQ.push([x + 15, y - 12, 34, "#ffd080", 0.9]);
  } else if (k === 5) s.box(x, y - 12, 9, 10, e.town.left ? "#c02c38" : "#2f62a8"), s.p(x + 1, y - 13, 7, 1, "#5a90d0"), s.p(x + 2, y - 9, 5, 1, "#0c1020"), s.p(x + 2, y - 6, 5, 3, "#e8ecf4"), s.p(x + 1, y - 2, 1, 3, "#2a2c38"), s.p(x + 7, y - 2, 1, 3, "#2a2c38"); // buca delle lettere
  else if (k === 6) bike(s, x, y, NEON[Math.floor(q() * 6)]!);
  else if (k === 7) { // la metropolitana
    s.p(x, y - 9, 24, 10, "#1a1c26"); for (let j = 0; j < 5; j += 1) s.p(x + 2 + j * 4, y - 7 + j * 2, 20 - j * 4, 1, tone("#6a7080", -j * 0.12)); rail(s, x - 1, y - 10, 26, 10, "#3a6a54", "tubo"), s.p(x + 1, y - 34, 1, 26, "#3a3c48"), s.g(x - 3, y - 41, 9, 9, e.night > 0.3 ? "#4a92ff" : "#3a72c8", e.night > 0.3 ? 255 : 0), s.self = 255, write(s, x, y - 39, "M", "#ffffff"), s.self = 0; if (e.night > 0.3) e.lampsQ.push([x + 1, y - 37, 26, "#4a92ff", 0.8]);
  } else if (k === 8) { const c = "#a8623c"; s.box(x, y - 6, 16, 7, c, 0.2), s.p(x - 1, y - 7, 18, 2, tone(c, 0.16)); for (let i = 0; i < 16; i += 1) { const h = 2 + Math.round(smooth(x + i, 2, 3, 5) * 6); for (let j = 0; j < h; j += 1) { const z = grain(x + i, j, 4); s.dot(x + i, y - 8 - j, z < 0.1 ? "#ff5c8a" : z < 0.18 ? "#ffd23d" : z < 0.6 ? "#3c8a4c" : "#2c6a3c"); } } }
  else s.p(x, y - 16, 2, 17, "#5a626e"), s.p(x - 5, y - 27, 12, 12, "#2f62a8"), s.p(x - 4, y - 26, 10, 10, "#e8ecf4"), s.p(x - 3, y - 23, 8, 5, "#2f62a8"), s.p(x - 2, y - 22, 2, 2, "#bfe0f0"), s.p(x + 1, y - 22, 2, 2, "#bfe0f0"), s.dot(x - 2, y - 18, "#15121c"), s.dot(x + 3, y - 18, "#15121c"); // la fermata
}
function bike(s: Pix, x: number, y: number, c: C) {
  s.ring(x + 4, y - 4, 4, 4, "#22242e"), s.ring(x + 16, y - 4, 4, 4, "#22242e"), s.dot(x + 4, y - 4, "#8a929e"), s.dot(x + 16, y - 4, "#8a929e");
  s.line(x + 4, y - 4, x + 8, y - 10, c), s.line(x + 8, y - 10, x + 14, y - 10, c), s.line(x + 14, y - 11, x + 16, y - 4, c), s.line(x + 8, y - 10, x + 10, y - 4, c), s.line(x + 10, y - 4, x + 14, y - 10, c), s.line(x + 4, y - 4, x + 10, y - 4, c), s.p(x + 6, y - 12, 4, 1, "#22202c"), s.p(x + 13, y - 13, 4, 1, "#22202c");
}

// ------------------------------------------------------------------ la parte ferma, tutta insieme
let made: Scene | null = null;
let fogMap: Float32Array | null = null;
/** Un banco di nebbia largo 512 pixel che si richiude su sé stesso. */
function fogOf() {
  if (!fogMap) { fogMap = new Float32Array(256 * (STREET_H >> 1)); for (let y = 0; y < STREET_H >> 1; y += 1) for (let x = 0; x < 256; x += 1) { const k = Math.min(1, x / 64); fogMap[y * 256 + x] = smooth(x, y * 2.4, 23, 5) * k + smooth(x + 256, y * 2.4, 23, 5) * (1 - k); } }
  return fogMap;
}
/** La parte ferma di un tratto di strada, già illuminata: per chi ci fa muovere sopra qualcos'altro. */
export const streetPart = (v: StreetView, part: number, W: number): Scene => build({ ...v, part }, W, "");
function build(v: View, W: number, key: string): Scene {
  const s = new Pix(W, STREET_H);
  const town = townOf(v.city);
  const sky = skyAt(v.hour, v.weather);
  const wet = v.weather === "pioggia" || v.weather === "temporale";
  const e: Env = { s, W, key, lots: [], slots: [], tv: [], blink: [], smoke: [], puddle: new Float32Array(W * STREET_H), cafes: [], steam: [], lamps: [], wet, sky, town, cats: [], lx: 0, q: rnd(hash(v.part === undefined ? v.city : `${v.city}/${v.part}`)), night: sky.night, lit: v.all ? (v.all - v.asleep) / v.all : 0.5, shops: new Map(v.shops.map((x) => [x.kind, x.open])), doors: [], signs: v.signs.map((x) => x.kind), snow: v.weather === "neve", lampsQ: [] };
  const { q } = e;
  // il cielo, a retino
  s.self = SKY;
  s.fade(0, 0, W, 52, sky.top, sky.mid, 7), s.fade(0, 52, W, 60, sky.mid, sky.low, 8);
  const day = v.hour >= 6 && v.hour < 19;
  const clear = !sky.grey;
  if ((clear || v.weather === "nuvole") && v.part === undefined) {
    const k = day ? (v.hour - 6) / 13 : ((v.hour + 5) % 24) / 11;
    const x = Math.round(18 + k * (W - 36));
    const y = Math.round(50 - Math.sin(k * Math.PI) * 34);
    const c = day ? (k < 0.14 || k > 0.84 ? "#ffb070" : "#fff4c8") : "#e8ecff";
    for (let j = -26; j <= 26; j += 1) for (let i = -26; i <= 26; i += 1) { const d = Math.hypot(i, j); if (d < 26) { const z = (1 - (d - 6) / 20) ** 2 + bayer(x + i, y + j) * 0.22; if (z > 0.08) s.veil(x + i, y + j, 1, 1, c, Math.round(Math.min(1, z) * 4) / 4 * (day ? 0.62 : 0.36)); } }
    s.disc(x, y, 6, 6, c);
    if (!day) for (let j = -5; j <= 5; j += 1) for (let i = -5; i <= 5; i += 1) { const z = grain(i, j, 77); z < 0.16 && i * i + j * j < 26 && s.dot(x + i, y + j, "#c4ccec"), i + j > 2 && i * i + j * j < 34 && s.dot(x + i, y + j, "#b0b8dc"); }
  }
  if (sky.night > 0.7 && clear) for (let i = 0; i < W / 5; i += 1) { const x = Math.floor(q() * W); const y = Math.floor(q() ** 1.4 * 66); s.dot(x, y, i % 7 === 0 ? "#ffffff" : i % 3 ? "#5c6498" : "#a8b4e0"), i % 23 === 0 && (s.dot(x - 1, y, "#6a74a8"), s.dot(x + 1, y, "#6a74a8"), s.dot(x, y - 1, "#6a74a8"), s.dot(x, y + 1, "#6a74a8")); }
  // il fondale: prima il profilo della città, poi i palazzi vicini; la foschia li schiarisce in basso
  s.self = 253;
  const on = sky.night > 0.3;
  const pub = v.lots?.findIndex((q) => q.sign === "pub") ?? -1;
  const lx = pub >= 0 ? Math.floor((W - v.lots!.length * LOT) / 2) + pub * LOT + LOT / 2 : Math.round(W * (0.4 + (hash(v.city) % 100) / 420));
  { const r = rnd(hash(v.city) + 5); for (let x = -6; x < W; ) { const w = 9 + Math.floor(r() * 15); const h = 8 + Math.floor(r() * 22); if (Math.abs(x + w / 2 - lx) > 36) { s.p(x, 104 - h, w, h + 14, tone(sky.far, 0.05)), s.p(x, 104 - h, 1, h + 14, tone(sky.far, 0.14)); if (on) for (let j = 2; j < h; j += 3) for (let i = 1; i < w - 1; i += 2) if (r() < 0.24) s.dot(x + i, 104 - h + j, "#8a6a58"); } x += w + 1; } }
  e.lx = lx;
  town.far(s, lx, 106, on ? mix(sky.far, "#c09070", 0.3) : tone(sky.far, -0.14), on); // di notte i monumenti sono illuminati
  for (let y = 50; y < 112; y += 1) for (let x = 0; x < W; x += 1) if (s.e[y * W + x] === 253) s.veil(x, y, 1, 1, sky.low, (Math.floor(((y - 50) / 62) * 6 + bayer(x, y) * 0.9 + 0.5) / 6) * (v.weather === "nebbia" ? 0.85 : on ? 0.16 : 0.3));
  { const r = rnd(hash(v.city) + 9); for (let x = -4; x < W; ) { const w = 14 + Math.floor(r() * 18); const h = Math.abs(x + w / 2 - lx) < 58 ? -2 + Math.floor(r() * 7) : 16 + Math.floor(r() * 26); const c = tone(sky.near, (r() - 0.5) * 0.12); s.p(x, 100 - h, w, h + 26, c), s.p(x, 100 - h, w, 1, tone(c, 0.14)), s.p(x + w - 2, 100 - h, 2, h + 26, tone(c, -0.12)); if (r() < 0.4 && h > 9) s.p(x + 3, 97 - h, 5, 3, c), s.p(x + 9, 92 - h, 1, 8, c); for (let j = 3; j < h + 14; j += 5) for (let i = 2; i < w - 3; i += 4) s.p(x + i, 100 - h + j, 2, 3, on && r() < 0.42 ? (r() < 0.8 ? "#c8904c" : "#7a94c8") : tone(c, on ? -0.2 : 0.12)); x += w; } }
  s.self = 0;
  // terra sotto i palazzi
  s.p(0, BASE, W, STREET_H - BASE, "#7a7c88");
  // i palazzi
  const houses: House[] = [];
  let x = -Math.floor(q() * 6);
  let i = 0;
  // le botteghe della città ci sono tutte, sempre le stesse; in mezzo, i sistemi conosciuti e i portoni di chi ci abita
  const shops = v.shops.map((d) => d.kind);
  const signs = e.signs.filter((k) => !(SIGN_SHOP[k] && shops.includes(SIGN_SHOP[k]!)));
  const own = new Set(e.signs.filter((k) => !signs.includes(k)));
  const open = W < 260 ? 62 : 88; // lo slargo da cui si vede il monumento
  let seen = v.part !== undefined;
  const { lots } = v;
  if (lots) { seen = true; x = Math.floor((W - lots.length * LOT) / 2) - 52; i = -1; shops.length = 0; signs.length = 0; }
  while (x < W) {
    const lot = lots?.[i];
    if (lot && !lot.shop && lot.sign === "pub") {
      parapet(e, x, LOT);
      e.lots.push({ key: lot.key, x, w: LOT, top: 84 });
      x += LOT, i += 1;
      continue;
    }
    if (!seen && x > lx - open / 2 - 22) {
      seen = true;
      parapet(e, x, lx + open / 2 - x);
      x = Math.round(lx + open / 2);
      continue;
    }
    const style = town.styles[(i + town.styles.length + (hash(v.city) % 5) + (v.part ?? 0) * 3) % town.styles.length]!;
    let w = { haus: 58, brick: 48, terra: 54, gable: 56, med: 46, panel: 72, tower: 52, asia: 38, sand: 48, trop: 46, deco: 58, modern: 56 }[style] + Math.floor(q() * 14);
    let cut = false;
    if (!seen && x + w > lx - open / 2) (w = Math.max(30, Math.round(lx - open / 2 - x))), (cut = w < 46); // si ferma dove comincia lo slargo
    const fh = style === "tower" ? 8 : { haus: 17, brick: 17, terra: 17, gable: 16, med: 17, panel: 15, asia: 16, sand: 17, trop: 16, deco: 16, modern: 15 }[style as "haus"]!;
    const nf = Math.max(2, { haus: 3, brick: 3, terra: 2, gable: 3, med: 2, panel: 4, tower: 7, asia: 3, sand: 2, trop: 2, deco: 3, modern: 3 }[style] + (q() < 0.4 ? 1 : q() < 0.4 ? -1 : 0) * (style === "tower" ? 2 : 1));
    const pal = town.walls && ["med", "haus", "gable", "trop", "sand", "asia", "brick"].includes(style) && !(style === "brick" && !v.city.startsWith("Pech")) ? town.walls : WALLS[style];
    const top = SHOP - nf * fh - 4;
    // quanto posto resta, e quante botteghe devono ancora starci: se è poco, tocca a loro
    const left = W - x - (seen ? 0 : open + 46);
    const tight = left - w < shops.length * LOT;
    let shop: ShopKind | null = null;
    let sign: string | null = null;
    if (lots) (w = i < 0 ? 51 : LOT - 1), lot && ((shop = lot.shop), (sign = lot.sign));
    else if (!cut && shops.length && (tight || (i > 0 && q() < 0.62))) {
      shop = shops.shift()!;
      w = Math.max(46, Math.min(LOT, w));
      sign = [...own].find((k) => SIGN_SHOP[k] === shop) ?? null;
    } else if (signs.length && x < W - 24 && !cut) sign = signs.shift()!;
    if (lot) e.lots.push({ key: lot.key, x, w, top });
    houses.push({ x, w, top, floors: nf, fh, style, wall: pal[Math.floor(q() * pal.length)]!, seed: Math.floor(q() * 1e6) | (x < 0 ? 1 : 0), sign, shop });
    x += w + (lots ? 1 : 0) + (!lots && !tight && q() < 0.16 ? 10 : 0);
    i += 1;
  }
  for (const b of houses) {
    s.p(b.x + b.w, Math.max(b.top, 0), 1, BASE - b.top, "#1c1a26");
    facade(e, b);
    if (b.shop) shopfront(e, b);
    else if (b.sign) office(e, b, b.sign);
    else doorway(e, b);
    if (b.sign) plaque(e, b, b.sign);
    if (q() < 0.12) e.cats.push([b.x + 8 + Math.floor(q() * (b.w - 20)), 0, ["#2c2a34", "#c88a4a", "#d8d4cc"][Math.floor(q() * 3)]!]);
  }
  // i vicoli fra una casa e l'altra: bui, con una scatola e un tubo
  for (let k = 0; k + 1 < houses.length; k += 1) { const a = houses[k]!; const b = houses[k + 1]!; const g = b.x - a.x - a.w; if (g > 4 && g < 16) { s.p(a.x + a.w, SHOP - 30, g, BASE - SHOP + 30, "#2c2c3c"), s.p(a.x + a.w, SHOP - 30, 2, BASE - SHOP + 30, "#1c1c28"), s.p(a.x + a.w + 2, BASE - 7, 6, 7, "#8a6a48"), s.p(a.x + a.w + 2, BASE - 7, 6, 1, "#b08a60"), e.steam.push(a.x + a.w + 5); } }
  // cavi fra un palazzo e l'altro
  if (["asia", "trop", "panel", "med"].includes(town.styles[0]!)) for (let k = 0; k + 1 < houses.length; k += 1) { const a = houses[k]!; const b = houses[k + 1]!; if (b.x - a.x - a.w > 16) continue; const y0 = Math.max(a.top, b.top) + 12; for (const d of [0, 5]) s.sag(Math.round(a.x + a.w * 0.4), y0 + d, Math.round(b.x + b.w * 0.5), y0 + 3 + d, 7, "#1a1a24"); }
  ground(e);
  // alberi, lampioni e arredi, senza accavallarsi
  const step = 88;
  for (let lx2 = 30 + Math.floor(q() * 20), k = 0; lx2 < W; lx2 += step, k += 1) {
    lampPost(e, lx2);
    if (lx2 + 44 < W - 8) { const tx = lx2 + 42 + Math.floor(q() * 6); if (Math.abs(tx - lx) > open / 2 - 6) tree(e, tx, town.tree); else furniture(e, tx - 10, 0); }
    const f1 = Math.floor(q() * 10);
    furniture(e, lx2 + 14, town.bikes && q() < 0.7 ? 6 : f1 === 4 || f1 === 7 ? 0 : f1);
    if (lx2 + 78 < W) furniture(e, lx2 + 54, [4, 1, 8, 5, 7, 2][(k + hash(v.city)) % 6]!);
  }
  if (e.cats.length > 2) e.cats.length = 2;
  // ------ le luci
  s.ambient(sky.light, sky.lightK * (on ? 0.92 : 1), sky.light, sky.lightK * (on ? 0.8 : 0.96));
  if (!on && clear) {
    // l'ombra dei palazzi di fronte: lunga al mattino e alla sera, corta a mezzogiorno
    const high = Math.sin(((v.hour - 6) / 13) * Math.PI);
    const r = rnd(hash(v.city) + 21);
    for (let xx = 0; xx < W; ) { const w = 26 + Math.floor(r() * 40); const y0 = BASE - 6 - (1 - high) * 70 - r() * 26; for (let c = xx; c < Math.min(W, xx + w); c += 1) for (let y = Math.max(0, Math.round(y0 + (c - xx) * 0.1)); y < STREET_H; y += 1) { const o = y * W + c; s.lr[o]! *= 0.66, s.lg[o]! *= 0.74, s.lb[o]! *= 0.88; } xx += w; }
  }
  for (const [cx, cy, r, c, k, sq] of e.lampsQ) s.lamp(cx, cy, r, c, k * Math.max(0.12, Math.min(1, sky.night * 1.15)), sq ?? 1);
  s.shade(0, BASE - 2, W, 3, 0.8), s.shade(0, SHOP + 2, W, 2, 0.85);
  s.develop(7);
  return e;
}
function ground(e: Env) {
  const { s, W, wet, snow, q } = e;
  // il marciapiede, a lastre
  const c = e.town.styles[0] === "med" || e.town.styles[0] === "haus" ? "#a8a094" : "#989ca8";
  for (let y = BASE; y < CURB - 2; y += 1) for (let x = 0; x < W; x += 1) { const row = y < BASE + 3 ? 0 : y < BASE + 6 ? 1 : 2; const u = (x + row * 7 + (y - BASE) * 0) % 15; const z = grain(Math.floor((x + row * 7) / 15), row, 2); s.dot(x, y, snow && smooth(x, y, 7, 3) > 0.32 ? tone("#e8f0fc", (grain(x, y) - 0.5) * 0.08) : u === 0 || y === BASE + 3 || y === BASE + 6 ? tone(c, -0.26) : tone(c, (z - 0.5) * 0.16 + (grain(x, y, 6) < 0.06 ? -0.14 : 0) + (y === BASE ? -0.3 : 0))); }
  s.p(0, CURB - 2, W, 1, tone(c, 0.3)), s.p(0, CURB - 1, W, 2, tone(c, -0.12)), s.p(0, CURB + 1, W, 1, tone(c, -0.5));
  for (let x = 9; x < W; x += 26) s.p(x, CURB - 2, 1, 3, tone(c, -0.36));
  // l'asfalto: granuloso, rattoppato, coi segni delle ruote
  for (let y = CURB + 2; y < STREET_H; y += 1) for (let x = 0; x < W; x += 1) {
    const n = smooth(x, y * 2, 19, 4);
    const g = grain(x, y, 9);
    const rut = y === 147 || y === 148 || y === 157 ? -0.08 : 0;
    s.dot(x, y, snow && n > 0.42 && !rut ? tone("#d8e4f4", (g - 0.5) * 0.1) : tone(wet ? "#4a5066" : "#5c606e", (n - 0.5) * 0.16 + (g < 0.08 ? -0.16 : g > 0.94 ? 0.12 : 0) + rut));
  }
  for (let k = 0; k < W / 130; k += 1) { const x = Math.floor(q() * W); const w = 14 + Math.floor(q() * 20); s.p(x, CURB + 6 + Math.floor(q() * 8), w, 5, wet ? "#343848" : "#4a4e5c"); }
  for (let k = 0; k < W / 90; k += 1) { let x = q() * W; let y = CURB + 3; for (; y < STREET_H; y += 1) (x += (q() - 0.45) * 2.4), s.dot(x, y, wet ? "#2a2e3c" : "#3e4250"); }
  if (e.town.tram) for (const y of [146, 156]) s.p(0, y, W, 1, "#8a94a4"), s.p(0, y + 1, W, 1, "#2c303c");
  else for (let x = 5; x < W; x += 26) s.p(x, 156, 14, 2, "#d8d4c0"), s.p(x + 3, 156, 2, 1, "#8a8a84"), s.p(x + 10, 157, 1, 1, "#8a8a84");
  // strisce pedonali, tombini, caditoie
  const zx = Math.round(W * 0.7) - 14;
  if (!e.town.tram) for (let k = 0; k < 5; k += 1) for (let j = 0; j < STREET_H - CURB - 4; j += 1) s.p(zx + k * 8 - Math.round(j * 0.3), CURB + 3 + j, 4, 1, grain(k, j, 3) < 0.12 ? "#8a8a84" : "#d8dce0");
  for (let x = 48; x < W; x += 150) s.disc(x, 151, 6, 2, "#3a3e4a"), s.p(x - 4, 150, 9, 1, "#6a707e"), s.p(x - 3, 152, 7, 1, "#6a707e"), e.steam.push(-x);
  for (let x = 90; x < W; x += 120) s.p(x, CURB + 1, 9, 2, "#1c1e28"), [1, 3, 5, 7].forEach((d) => s.p(x + d, CURB + 1, 1, 2, "#6a707e"));
  // dove l'acqua si ferma
  for (let y = BASE; y < STREET_H; y += 1) for (let x = 0; x < W; x += 1) e.puddle[y * W + x] = wet ? Math.max(0, Math.min(1, (smooth(x, y * 3, 26, 12) - 0.36) * 3.4)) * (y < CURB ? 0.34 : 0.55) + (y < CURB ? 0.05 : 0.24) : 0;
}

// ------------------------------------------------------------------ i mezzi
/** Il furgone della rivista, parcheggiato: la faccia tonda, le tendine, le antenne storte. */
export function loneCar(s: Pix, x: number, y: number, on: boolean, t: number) {
  const top = "#e6dcc4", low = "#5f8288";
  s.veil(x + 1, y - 1, 48, 3, "#05060b", 0.5);
  for (let i = 0; i < 50; i += 1) {
    const h = i < 2 ? 23 + i : i > 40 ? 25 - ((i - 40) / 10) ** 2 * 12 : 25;
    for (let j = 4; j < h; j += 1) s.p(x + i, y - j, 1, 1, tone(j > (i > 42 ? 13 - (i - 42) * 0.7 : 13) ? top : low, j > h - 2 ? 0.26 : j < 6 ? -0.34 : i > 46 ? -0.12 : 0));
  }
  s.p(x, y - 13, 43, 1, "#d8dee6");
  for (const [i, w] of [[3, 10], [16, 10], [30, 7]] as const) for (let a = 0; a < w; a += 1) for (let j = 0; j < 7; j += 1) { const c: C = i === 30 ? (on ? "#7ad8f0" : "#6a9cb4") : (a + j) % 2 ? "#c86a4a" : "#ecd8b0"; if (on) s.g(x + i + a, y - 22 + j, 1, 1, c, 170); else s.p(x + i + a, y - 22 + j, 1, 1, tone(c, -0.12)); }
  for (let j = 0; j < 7; j += 1) s.p(x + 39, y - 22 + j, 4 + j * 0.45, 1, on ? "#27304a" : "#7ab0c8");
  s.p(x + 28, y - 24, 1, 19, tone(low, -0.4)), s.p(x + 38, y - 24, 1, 19, tone(low, -0.4)), s.p(x + 34, y - 12, 2, 1, "#e8ecf2");
  s.p(x - 1, y - 7, 4, 2, "#d8dee6"), s.p(x + 47, y - 7, 5, 2, "#d8dee6"), s.p(x, y - 13, 1, 4, "#c83040"), s.p(x + 48, y - 11, 2, 3, "#fff4d0");
  s.box(x + 5, y - 29, 11, 4, "#6a5038", 0.25), s.box(x + 18, y - 28, 6, 3, "#3a5a4a", 0.25);
  for (const [i, h] of [[27, 11], [35, 14]] as const) s.p(x + i, y - 25 - h, 1, h, "#a8b0bc"); if (on && Math.floor(t / 700) % 2) s.g(x + 35, y - 40, 1, 1, "#ff5a5a");
  s.disc(x + 6, y - 9, 2, 1.4, "#f4f0e0"), s.dot(x + 6, y - 9, "#2a6a5a"), s.dot(x + 12, y - 10, "#ffd23d"), s.dot(x + 11, y - 9, "#ffd23d"), s.dot(x + 12, y - 8, "#ffd23d");
  for (const i of [11, 40]) s.disc(x + i, y - 4, 4, 4, "#15161e"), s.disc(x + i, y - 4, 2.4, 2.4, "#e6dcc4"), s.dot(x + i, y - 4, "#8a929e");
}
export function car(s: Pix, x: number, y: number, c: C, c2: C, kind: "taxi" | "auto" | "furgone", on: boolean, dir: number, t: number) {
  const L = kind === "furgone" ? 46 : 44;
  const X = (i: number, w: number) => (dir > 0 ? x + i : x + L - i - w);
  const p = (i: number, j: number, w: number, h: number, q: C) => s.p(X(i, w), y - j, w, h, q);
  const g = (i: number, j: number, w: number, h: number, q: C) => s.g(X(i, w), y - j, w, h, q);
  s.veil(x + 1, y - 1, L - 2, 3, "#05060b", 0.5);
  const hi = tone(c, 0.3);
  const lo = tone(c, -0.32);
  const gl = on ? "#2a3a58" : "#7ab0cc";
  if (kind === "furgone") {
    p(0, 24, 32, 20, c), p(0, 24, 32, 1, hi), p(1, 25, 30, 1, tone(c, 0.1)), p(32, 20, 11, 16, c), p(33, 21, 8, 1, hi), p(43, 13, 3, 9, c), p(0, 8, 46, 4, lo), p(0, 12, 32, 1, c2), p(0, 14, 32, 1, c2);
    p(34, 19, 7, 6, gl), p(34, 19, 7, 1, tone(gl, 0.4)), p(35, 18, 1, 4, tone(gl, 0.4)), p(33, 12, 1, 8, lo), p(31, 24, 1, 20, lo), p(0, 24, 1, 20, tone(c, -0.14)), p(8, 21, 14, 5, tone(c, 0.2));
  } else {
    p(0, 12, 44, 8, c), p(2, 13, 40, 1, hi), p(0, 7, 44, 3, lo), p(1, 5, 42, 1, "#2a2c38");
    for (let i = 0; i < 7; i += 1) p(9 + Math.round(i * 0.9), 13 + i, 26 - Math.round(i * 1.9), 1, i === 6 ? hi : c);
    p(12, 18, 9, 5, gl), p(23, 18, 9, 5, gl), p(12, 18, 9, 1, tone(gl, 0.34)), p(23, 18, 9, 1, tone(gl, 0.34)), s.line(X(15, 1), y - 14, X(18, 1), y - 17, tone(gl, 0.5)), p(32, 14, 2, 1, gl), p(33, 15, 1, 1, c), p(11, 15, 1, 2, c);
    p(21, 19, 2, 12, lo), p(11, 12, 1, 6, lo), p(33, 12, 1, 6, lo), p(19, 11, 2, 1, "#d8dce4"), p(30, 11, 2, 1, "#d8dce4"), p(26, 16, 3, 3, on ? "#1a2234" : "#4a6070");
    if (kind === "taxi") { for (let i = 0; i < 40; i += 2) p(2 + i, 9 + ((i >> 1) % 2), 2, 1, c2); g(19, 23, 9, 3, on ? "#fff0c0" : "#f4f0e0"), p(19, 20, 9, 1, "#2a2c38"), p(21, 22, 5, 1, "#22202c"); }
  }
  p(0, 11, 2, 3, on ? "#ff3a4a" : "#b02c38"), g(L - 2, 11, 2, 3, on ? "#fffbe0" : "#e8ecf0"), p(L - 1, 7, 2, 2, "#a8b0bc"), p(-1, 7, 2, 2, "#a8b0bc");
  for (const i of [7, L - 14]) { s.disc(X(i, 7) + 3, y - 3, 4, 4, "#15161e"), s.disc(X(i, 7) + 3, y - 3, 2, 2, "#8a929e"); const a = (t / 60) * dir; s.dot(X(i, 7) + 3 + Math.round(Math.cos(a) * 1.5), y - 3 + Math.round(Math.sin(a) * 1.5), "#3a3e4a"); p(i - 1, 8, 9, 1, tone(c, -0.5)); }
  if (on) for (let i = 0; i < 46; i += 1) for (let j = -3; j < 6 + i * 0.16; j += 1) s.beam(dir > 0 ? x + L + i : x - i, y - 9 + j + i * 0.09, "#fff0c0", 0.42 * (1 - i / 46) * (1 - Math.abs(j - 1) / (7 + i * 0.16)));
}
export function bus(s: Pix, x: number, y: number, c: C, on: boolean, dir: number, tram: boolean, t: number) {
  const L = tram ? 104 : 84;
  const X = (i: number, w: number) => (dir > 0 ? x + i : x + L - i - w);
  const p = (i: number, j: number, w: number, h: number, q: C) => s.p(X(i, w), y - j, w, h, q);
  s.veil(x + 1, y - 1, L - 2, 3, "#05060b", 0.5);
  p(0, 32, L, 28, c), p(1, 33, L - 2, 1, tone(c, 0.3)), p(0, 32, L, 1, tone(c, 0.16)), p(0, 12, L, 1, tone(c, 0.24)), p(0, 11, L, 2, "#e8e4d4"), p(0, 7, L, 3, tone(c, -0.34)), p(0, 32, 1, 28, tone(c, -0.3));
  for (let i = 0; i + 11 < L - 12; i += 12) {
    const door = i === 36;
    s.g(X(4 + i, 10), y - 28, 10, door ? 23 : 13, on ? "#ffe4a8" : "#6a98b4", on ? 235 : 0), s.g(X(4 + i, 10), y - 28, 10, 3, on ? "#fff4d0" : "#9ac4d8", on ? 235 : 0), door && p(8 + i, 28, 1, 23, c);
    if (!door && grain(i, 4, Math.floor(t / 24000)) < 0.7) {
      // chi viaggia: ognuno con la sua testa, e qualcuno legge il giornale
      const z = Math.floor(grain(i, 7, Math.floor(t / 24000)) * 9973);
      const [sk, sd] = [["#e8bc98", "#b88468"], ["#c08a64", "#8c5c40"], ["#8c5a3c", "#5c3826"], ["#f0cca8", "#c49880"]][z % 4]!;
      const hair = ["#2a1e20", "#6a4028", "#c8a050", "#8a8490", "#a8442c", "#4c6cd8"][(z >>> 2) % 6]!;
      const coat = ["#4a5a7c", "#8a4a54", "#5a7a5c", "#6a5a7c", "#c88a3c"][(z >>> 4) % 5]!;
      const b = Math.sin(t / 240 + i) > 0.6 ? 1 : 0;
      const q = (a: number, j: number, w: number, h: number, c: C) => s.g(X(6 + i + a, w), y - j - b, w, h, c, on ? 200 : 0);
      if (z % 3) q(-1, 26, 3, z % 3 === 1 ? 7 : 4, hair);
      q(0, 19, 6, 4, coat), q(0, 19, 6, 1, tone(coat, 0.2)), q(1, 24, 4, 5, sk), q(1, 20, 4, 1, sd), q(4, 23, 1, 1, "#120e18"), q(2, 23, 1, 1, "#120e18"), q(0, 26, 5, 2, hair), q(0, 24, 1, 3, hair), q(1, 26, 3, 1, tone(hair, 0.25));
      if (z % 5 === 0) q(3, 19, 5, 4, "#eef2fa"), q(4, 18, 3, 1, "#8a94b0");
    }
  }
  s.g(X(L - 9, 7), y - 28, 7, 14, on ? "#c8d8e8" : "#8ab8d0", on ? 160 : 0), p(L - 7, 19, 4, 6, "#2c3a54"), s.g(X(L - 6, 3), y - 22, 3, 3, "#c89070", on ? 160 : 0), s.g(X(L - 26, 15), y - 31, 15, 2, "#ffb42a", 255);
  p(0, 11, 2, 3, on ? "#ff3a4a" : "#b02c38"), s.g(X(L - 2, 2), y - 10, 2, 3, "#fffbe0", on ? 255 : 100);
  if (tram) p(40, 36, 14, 2, "#3a3e4a"), s.line(X(46, 1), y - 38, X(52, 1), y - 46, "#3a3e4a"), s.line(X(52, 1), y - 46, X(47, 1), y - 54, "#3a3e4a"), p(42, 55, 12, 1, "#8a929e"), p(50, 32, 3, 28, tone(c, -0.45));
  for (const i of tram ? [12, 24, 76, 88] : [12, 64]) s.disc(X(i, 7) + 3, y - 3, tram ? 3 : 4, tram ? 3 : 4, "#15161e"), s.disc(X(i, 7) + 3, y - 3, 1, 1, "#8a929e");
  if (on) for (let i = 0; i < 46; i += 1) for (let j = -3; j < 6 + i * 0.16; j += 1) s.beam(dir > 0 ? x + L + i : x - i, y - 8 + j + i * 0.09, "#fff0c0", 0.4 * (1 - i / 46) * (1 - Math.abs(j - 1) / (7 + i * 0.16)));
}

// ------------------------------------------------------------------ ogni immagine
/** Pioggia, neve, nebbia, vento, lampi: quello che sta davanti a tutto. */
export function falling(s: Pix, W: number, weather: string, t: number, on: boolean) {
  const v = { weather };
  const wet = weather === "pioggia" || weather === "temporale";
  if (wet) for (let i = 0; i < W * (v.weather === "temporale" ? 0.62 : 0.4); i += 1) { const z = hash(`p${i}`); const sp = 3.4 + (z % 3); const y = ((z % 400) + t / sp) % (s.h + 20) - 8; const x = ((z >>> 9) % (W + 60)) - y * 0.22; const l = 4 + (z % 4); for (let k = 0; k < l; k += 1) s.beam(x - k * 0.22, y + k, on ? "#7a98d8" : "#d8e8ff", (on ? 0.32 : 0.26) * (k / l + 0.3)); }
  if (v.weather === "temporale" && (t % 9000 < 90 || (t % 9000 > 160 && t % 9000 < 230))) { marks.push({ tag: "lampo", x: ((Math.floor(t / 9000) * 137) % W) - 14, y: 0, w: 28, h: 70 }); const bx = (Math.floor(t / 9000) * 137) % W; let x = bx; for (let y = 0; y < 70; y += 1) { x += (grain(y, bx) - 0.5) * 3.4; const X = Math.round(x); if (X >= 0 && X < W && s.e[y * W + X] === SKY) s.g(X, y, 2, 1, "#ffffff"); } s.fog((x, y) => (s.e[y * W + x] === SKY ? 0.34 : 0.17), "#c0d0ff"); }
  if (v.weather === "neve") for (let i = 0; i < W * 0.5; i += 1) { const z = hash(`n${i}`); const y = ((z % 300) + t / (38 + (z % 30))) % (s.h + 4); const x = (((z >>> 8) % W) + Math.sin(t / 900 + i) * 5 + W) % W; s.g(x, y, z % 7 === 0 ? 2 : 1, z % 7 === 0 ? 2 : 1, z % 3 ? "#ffffff" : "#c8d8f0"); }
  if (v.weather === "nebbia") { const f = fogOf(); const d = Math.floor(t / 130); s.fog((x, y) => (y < 20 ? 0 : f[(Math.min(y, STREET_H - 1) >> 1) * 256 + (((x + d) >> 1) & 255)]! * 0.62 * Math.min(1, (y - 20) / 60) * (y > 130 ? 0.6 : 1)), on ? "#4a5270" : "#c4ccd8"); }
  if (v.weather === "vento") for (let i = 0; i < W / 40; i += 1) { const z = hash(`v${i}`); const x = ((z % W) + t / (9 + (z % 5))) % (W + 20) - 10; const y = 70 + ((z >>> 6) % 74) + Math.sin(t / 170 + i) * 5; s.p(x, y, 2, 1, i % 2 ? "#c8903c" : "#a85c34"), s.dot(x + (Math.sin(t / 90 + i) > 0 ? 1 : 0), y + 1, "#7a4a2c"); }
  if (v.weather === "afa") for (let y = BASE + 8; y < s.h; y += 1) { const d = Math.round(Math.sin(y * 0.9 + t / 160) * 0.8); if (d) { const o = y * W; if (d > 0) s.out.copyWithin(o + 1, o, o + W - 1); else s.out.copyWithin(o, o + 1, o + W); } }
}
const HOME = /casa|dorme|linea|scrive|disegna|compone|guarda la tele|legge|cucina|cura le|litiga|tavola|colazione|scarica|saldatore|onde corte|scacchi|telefono/;
const ACT_BLUE = /linea|scarica|scrive|scacchi|ANSI|tele/;
type Ctx = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
/** Disegna la scena e torna dove sta ognuno, per poterlo toccare. */
export function drawStreet(g: Ctx, W: number, v: View, t: number, pickId: string | null, over: string | null = null, after?: (s: Pix, lots: LotBox[], sky: Sky) => void): Hit[] {
  const key = `${v.lots?.map((x) => x.key + (x.open ? 1 : 0)).join() ?? ""}:${v.shops.map((x) => x.kind + (x.open ? 1 : 0)).join()}:${v.city}:${W}:${v.weather}:${Math.floor(v.hour * 4)}:${v.signs.map((x) => x.kind).join()}:${v.all ? Math.round(((v.all - v.asleep) / v.all) * 5) : 3}`;
  if (made?.key !== key) made = build(v, W, key);
  const m = made;
  const { s, sky, wet, town } = m;
  const night = sky.night;
  const on = night > 0.3;
  const hits: Hit[] = [];
  s.begin();
  // le nuvole passano dietro ai palazzi: si dipinge solo dove c'è cielo
  const cloudy = sky.grey ? 7 : v.weather === "vento" ? 4 : 2;
  if (v.weather !== "nebbia") for (let i = 0; i < Math.ceil((cloudy * W) / 300); i += 1) {
    const z = hash(`nube${i}${v.city}`);
    const w = 34 + (z % 40);
    const x0 = (((z >>> 6) % (W + 80)) + (t / 1000) * (v.weather === "vento" ? 7 : 1.6) * (1 + (z % 3) * 0.3)) % (W + w + 20) - w;
    const y0 = 6 + ((z >>> 12) % (sky.grey ? 34 : 44));
    const c = sky.grey ? mix(sky.low, night > 0.5 ? "#2a3048" : "#dfe6f0", 0.45) : mix(sky.low, on ? "#4a4470" : "#ffffff", on ? 0.4 : 0.72);
    const d = mix(c, sky.mid, 0.5);
    for (let i2 = 0; i2 < w; i2 += 1) {
      const u = i2 / w;
      const h = Math.round((Math.sin(u * Math.PI) * 0.7 + 0.3) * (4 + smooth(i2, z % 97, 7) * 9));
      const X = Math.round(x0) + i2;
      if (X < 0 || X >= W) continue;
      for (let j = 0; j < h; j += 1) { const Y = y0 + 12 - j; if (Y >= 0 && s.e[Y * W + X] === SKY) (s.self = 255), s.dot(X, Y, j < h * 0.35 ? d : j > h - 3 ? tone(c, 0.12) : c), (s.self = 0); }
    }
  }
  if (night > 0.7 && !sky.grey) for (let i = 0; i < 6; i += 1) { const z = hash(`stella${i}`); if (Math.sin(t / 500 + i * 2.1) > 0.4) { const X = z % W; const Y = (z >>> 9) % 40; s.e[Y * W + X] === SKY && s.g(X, Y, 1, 1, "#ffffff"); } }
  // un aereo, ogni tanto
  { const k = (t / 1000) % 47; if (k < 20 && !sky.grey) { const X = Math.round((k / 20) * (W + 20) - 10); if (X >= 0 && X < W && s.e[14 * W + X] === SKY) on ? Math.sin(t / 160) > 0.2 && s.g(X, 14, 1, 1, "#ff5060") : (s.g(X, 14, 6, 1, "#f4f8ff"), s.g(X + 2, 13, 2, 3, "#d0dcec"), s.g(X - 9, 14, 8, 1, mix(sky.mid, "#ffffff", 0.35))); } }
  // televisori e insegne che tremano
  for (const [i, q] of m.tv.entries()) { const k = Math.sin(t / 230 + i * 3) + Math.sin(t / 87 + i); if (k > 0.5) for (let y = 0; y < q.h; y += 1) for (let x = 0; x < q.w; x += 1) s.beam(q.x + x, q.y + y, ["#ffffff", "#7ac8ff", "#ff9ad0"][i % 3]!, 0.16); }
  for (const b of m.blink) {
    if (b.w === 1) { Math.sin(t / 420 + b.k) > 0 && s.g(b.x, b.y, 1, 1, b.c); continue; }
    const k = Math.sin(t / b.ms + b.k);
    if (k > 0.985 && Math.floor(t / 70) % 2) for (let y = 0; y < b.h; y += 1) for (let x = 0; x < b.w; x += 1) s.veil(b.x + x, b.y + y, 1, 1, "#10101a", 0.6);
  }
  // il fumo dei comignoli, il vapore dei tombini
  const wind = v.weather === "vento" ? 3 : 1;
  m.smoke.slice(0, 9).forEach((q, i) => { for (let k = 0; k < 5; k += 1) { const z = (t / 85 + k * 9 + i * 5) % 45; const x = q.x + (z / 4) * wind + Math.sin(z / 5 + i) * 2; s.veil(x, q.y - z * 0.55, 2 + z / 13, 2, on ? "#5a6080" : "#e8ecf4", 0.44 * (1 - z / 45)); } });
  if (night > 0.2 || v.weather === "neve") m.steam.slice(0, 5).forEach((q, i) => { for (let k = 0; k < 6; k += 1) { const z = (t / 70 + k * 7 + i * 11) % 42; const x = Math.abs(q) + Math.sin(z / 6 + i + k) * 3; s.veil(x - z / 8, (q < 0 ? 149 : BASE - 8) - z * 0.8, 3 + z / 7, 2, "#c8d0e4", 0.26 * (1 - z / 42)); } });
  marks.length = 0;
  marks.push({ tag: "monumento", x: m.lx - 26, y: 52, w: 52, h: 56 });
  m.cats.forEach(([x], i) => (marks.push({ tag: "gatto", x: x - 7, y: BASE - 9, w: 16, h: 11 }), cat(s, x, BASE + 1, m.cats[i]![2], i % 2 === 0, Math.sin(t / 700 + i))));
  // i tavolini del caffè
  for (const x of m.cafes) for (const d of [0, 17]) { const y = BASE + 5; s.p(x + d + 2, y - 9, 9, 1, "#e8ecf0"), s.p(x + d + 2, y - 8, 9, 1, "#8a929e"), s.p(x + d + 6, y - 7, 1, 7, "#5a626e"), s.p(x + d + 4, y, 5, 1, "#5a626e"), s.p(x + d - 2, y - 11, 1, 11, "#a83c44"), s.p(x + d - 2, y - 6, 4, 1, "#c8505c"), s.p(x + d + 1, y - 5, 1, 5, "#a83c44"), s.p(x + d + 5, y - 11, 2, 2, "#ffffff"); }
  // la porta indicata: una cornice di luce, e una freccia che dondola
  for (const d of m.doors) {
    hits.push({ id: d.id, x: d.x, y: d.y, w: d.w, h: d.h });
    if (d.id !== over) continue;
    s.self = 255;
    for (const [a, b, w, h] of [[d.x + 1, d.y - 1, d.w - 2, 1], [d.x, d.y, 1, d.h], [d.x + d.w - 1, d.y, 1, d.h]] as const) s.g(a, b, w, h, "#ffd23d");
    const y = d.y - 9 + (Math.sin(t / 180) > 0 ? 1 : 0);
    s.g(d.dx + 2, y, 5, 2, "#ffd23d"), s.g(d.dx + 3, y + 2, 3, 1, "#ffd23d"), s.g(d.dx + 4, y + 3, 1, 1, "#ffd23d"), s.self = 0;
  }
  // chi è in casa sta alla finestra
  const inside = v.people.filter((x) => HOME.test(x.act));
  const out = v.people.filter((x) => !HOME.test(x.act));
  const used = new Set<Slot>();
  inside.forEach((x, i) => {
    const free = m.slots.filter((q) => !used.has(q) && ![...used].some((u) => Math.abs(u.x - q.x) + Math.abs(u.y - q.y) < 14));
    const q = free[(hash(x.id) + i * 7) % Math.max(1, free.length)];
    if (!q) return;
    used.add(q);
    const blue = ACT_BLUE.test(x.act);
    const c = blue ? (Math.sin(t / 200 + i) > -0.3 ? "#8ad4ff" : "#6ab8ec") : "#ffd890";
    s.g(q.x, q.y, q.w, q.h, tone(c, on ? 0 : -0.12)), s.g(q.x, q.y, q.w, 2, tone(c, 0.3)), s.g(q.x, q.y, 1, q.h, tone(c, -0.3));
    atWindow(s, q.x, q.y, q.w, q.h, x.face, t, i, blue ? "#6ab8ec" : null);
    if (x.id === pickId) for (const [a, b, w, h] of [[-2, -2, q.w + 4, 1], [-2, q.h + 1, q.w + 4, 1], [-2, -2, 1, q.h + 4], [q.w + 1, -2, 1, q.h + 4]] as const) s.g(q.x + a, q.y + b, w, h, "#ffb42a");
    else if (x.story) s.g(q.x + q.w - 1, q.y - 5, 2, 3, "#ff3fd0"), s.g(q.x + q.w - 1, q.y - 1, 2, 1, "#ff3fd0");
    else if (x.trust > 0) s.g(q.x + q.w, q.y - 2, 2, 2, "#4aff8c");
    hits.push({ id: x.id, x: q.x - 3, y: q.y - 3, w: q.w + 6, h: q.h + 6 });
  });
  if (wet) s.mirror(BASE + 1, CURB + 1, m.puddle, () => 0, 1.4);
  // la gente, dal fondo del marciapiede verso il bordo
  type P = { y: number; f: () => void };
  const crowd: P[] = [];
  const cold = v.weather === "neve";
  const busy = v.hour > 7 && v.hour < 21.5 ? 1.25 : 0.4;
  const n = Math.round((W / 52) * busy * (wet || cold ? 0.65 : 1));
  for (let i = 0; i < n; i += 1) {
    const z = hash(`${v.city}${i}`);
    const dir = z % 2 ? 1 : -1;
    const sp = 6 + (z % 7);
    const x = (((((i * 0.618) % 1) * (W + 40) + (dir * t * sp) / 1000) % (W + 40)) + W + 40) % (W + 40) - 20;
    const y = BASE + 3 + ((z >>> 5) % 3);
    const kit = { umbrella: wet ? NEON.map((c) => tone(c, -0.42))[z % 6]! : null, bag: !wet && z % 3 === 0 ? ["#6a4430", "#3a4a6a", "#5a2c3c"][(z >>> 8) % 3]! : null, hat: cold ? ("wool" as const) : z % 11 === 0 ? ("cap" as const) : null };
    if (wet) marks.push({ tag: "ombrelli", x: x - 9, y: y - 42, w: 18, h: 44 });
    crowd.push({ y, f: () => (under(s, x, y), person(s, x, y, null, { pose: "walk", frame: Math.floor((t * sp) / 1550 + i), dir, seed: z % 37, kit })) });
  }
  const from = marks.length;
  const life = streetLife(s, v, town, W, BASE, t, on);
  // chi sta fermo si fa spazio: mai uno davanti all'altro, né dietro un carretto
  const taken: [number, number][] = marks.slice(from).filter((q) => /carretto|musica|pittura/.test(q.tag)).map((q) => [q.x + q.w / 2, q.w / 2 + 8]);
  const stand = out.map((x) => !/strada|giro|corre|cane|spesa|viaggio/.test(x.act));
  const room = Math.min(20, ((W - 28) / Math.max(1, stand.filter(Boolean).length)) * 0.6);
  const place = (want: number) => {
    for (let d = 0; d < W; d += 3) for (const px of [want + d, want - d]) if (px >= 14 && px <= W - 14 && taken.every(([q, r]) => Math.abs(q - px) >= r)) return taken.push([px, room]), px;
    return want;
  };
  out.forEach((x, i) => {
    const z = hash(x.id);
    const run = /corre/.test(x.act);
    const still = stand[i]!;
    const dir = z % 2 ? 1 : -1;
    const sp = run ? 24 : 8;
    const px = still ? place(14 + (((z % 1000) / 1000 + i * 0.381) % 1) * (W - 28)) : ((((z % 997) + (dir * t * sp) / 1000) % (W + 30)) + W + 30) % (W + 30) - 15;
    const y = BASE + 6 + (i % 3);
    const pose: Pose = run ? "run" : !still ? "walk" : /fotografa/.test(x.act) ? "camera" : /bar|caff|pausa/.test(x.act) ? "cup" : /corso|colloquio|legge/.test(x.act) ? "read" : z % 5 === 0 ? "phone" : "stand";
    const kit = { umbrella: wet && !run ? NEON[z % 6]! : null, bag: /spesa/.test(x.act) ? "#d8c8a0" : /viaggio/.test(x.act) ? "#a8483c" : null, hat: cold ? ("wool" as const) : null, phones: run };
    if (kit.umbrella) marks.push({ tag: "ombrelli", x: px - 9, y: y - 42, w: 18, h: 44 });
    if (/cane/.test(x.act)) marks.push({ tag: "cane", x: px + dir * 11 - 8, y: y - 12, w: 16, h: 13 });
    crowd.push({ y, f: () => {
      under(s, px, y);
      person(s, px, y, x, { pose, frame: Math.floor(t / (run ? 80 : 190) + i), dir, kit });
      if (/cane/.test(x.act)) s.line(px + dir * 5, y - 10, px + dir * 13, y - 8, "#c8505c"), dog(s, px + dir * 11, y + 1, Math.floor(t / 150), dir, ["#b07a48", "#4a3c38", "#d8c8a8"][z % 3]!);
      const by = y - (kit.umbrella ? 43 : 35) - (Math.sin(t / 200) > 0 ? 1 : 0);
      if (x.id === pickId) s.g(px - 3, by, 7, 2, "#ffb42a"), s.g(px - 2, by + 2, 5, 1, "#ffb42a"), s.g(px - 1, by + 3, 3, 1, "#ffb42a"), s.g(px, by + 4, 1, 1, "#ffb42a");
      else if (x.story) s.g(px - 1, by - 1, 3, 4, "#ff3fd0"), s.g(px, by + 3, 1, 1, "#ff3fd0"), s.g(px - 1, by + 5, 3, 2, "#ff3fd0");
      else if (x.trust > 0) s.g(px - 1, by + 4, 3, 2, "#4aff8c"), s.g(px, by + 3, 1, 4, "#4aff8c");
    } });
    hits.push({ id: x.id, x: px - 8, y: y - 30, w: 16, h: 32 });
  });
  crowd.push(...life);
  // durante una veglia il furgone della rivista sta sull'altro marciapiede, dietro a chi passa
  if (v.lone) { const X = Math.round(W * 0.56) + (hash(v.city) % 90); crowd.push({ y: BASE + 4, f: () => loneCar(s, X, BASE + 5, on, t) }); }
  crowd.sort((a, b) => a.y - b.y).forEach((q) => q.f());
  // l'acqua a terra riflette tutto quello che c'è sopra
  const wob = (y: number) => Math.round(Math.sin(y * 1.3 + t / 230) * 1.4);
  if (wet) {
    s.mirror(CURB + 1, STREET_H, m.puddle, wob, 1.9);
    for (let i = 0; i < W / 7; i += 1) { const z = hash(`g${i}${Math.floor(t / 180 + i * 0.37)}`); const x = z % W; const y = BASE + 1 + ((z >>> 9) % (STREET_H - BASE - 2)); s.beam(x - 1, y, "#c8dcff", 0.4), s.beam(x + 1, y, "#c8dcff", 0.4), s.beam(x, y - 1, "#e8f4ff", 0.5); }
  }
  if (!v.lone && v.people.some((x) => x.id === "l01" || x.id === "l02" || x.id === "l03")) loneCar(s, Math.round(W * 0.62) + (hash(v.city) % 60), 150, on, t);
  twoWheels(s, v, W, 149, t, on, Boolean(town.left));
  // i mezzi: un taxi, un'auto, un furgone, l'autobus o il tram
  const slot = Math.floor(t / 13000);
  const c = (t % 13000) / 1000;
  const zz = hash(`${v.city}${slot}`);
  const rare = v.hour < 6 && zz % 3 !== 0;
  if (!rare) {
    const kind = zz % 7;
    const big = kind === 6 || (town.tram && kind === 5);
    const L = big ? 110 : 50;
    const dur = big ? 11 : 6.5 + (zz % 3);
    const dir = town.left ? -1 : 1;
    if (c < dur) {
      const k = c / dur;
      const x = Math.round(dir > 0 ? -L + k * (W + L * 2) : W + L - k * (W + L * 2));
      const y = big && town.tram ? 157 : 155;
      if (big || kind < 3) marks.push({ tag: big ? (town.tram ? "tram" : "autobus") : "taxi", x, y: y - (big ? 40 : 22), w: big ? (town.tram ? 104 : 84) : 44, h: big ? 40 : 22 });
      if (big) bus(s, x, y, town.tram ? ["#c8543c", "#3a7a5c", "#e8b830"][hash(v.city) % 3]! : town.left && town.script === "lat" ? "#c02c38" : ["#3a72b0", "#4a8a5c", "#d8883c"][hash(v.city) % 3]!, on, dir, Boolean(town.tram), t);
      else if (kind < 3) car(s, x, y, town.cab[0], town.cab[1], "taxi", on, dir, t);
      else if (kind === 3) car(s, x, y, "#d8d4c8", NEON[zz % 6]!, "furgone", on, dir, t);
      else car(s, x, y, ["#a83c3c", "#3c5a8c", "#d8d0bc", "#3a6a58", "#5a5668", "#c88a3c"][zz % 6]!, "#22202c", "auto", on, dir, t);
    }
  }
  // il tempo davanti a tutto
  falling(s, W, v.weather, t, on);
  after?.(s, m.lots, sky);
  s.flush(g);
  return hits;
}
