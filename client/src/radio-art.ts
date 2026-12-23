// Il ricevitore, 480 × 270: la cascata dei segnali come arrivano davvero, le manopole, l'ago, l'antenna montata, la finestra
// sulla città (o sul paesaggio, se si viaggia) con il suo cielo. Le forme nella cascata sono la chiave del gioco: ogni modo di
// trasmettere ha la sua. Chi sta nel telefono vede i 276 punti centrali, dove c'è tutto quello che si tocca.
import type { Weather } from "../../shared/crowd.ts";
import { ANT_IDS, BAND_IDS, DEMOD_IDS, FILTERS, heard, mhz, sigAt, type Ant, type Band, type Demod, type Filter, type Knobs, type Live } from "../../shared/radio.ts";
import { Pix, bayer, grain, hash, mix, rnd, skyAt, smooth, tone, type C, type Sky } from "./pix.ts";
import { townOf, wordW, write } from "./towns-art.ts";
import type { Hit } from "./street-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const RW = 480;
export const RH = 270;
/** Il ricevitore sta fra questi due punti: il telefono mostra proprio questa parte. */
export const RX0 = 102;
export const RX1 = 378;

// ------------------------------------------------------------------ i colori della cascata
const ramp = (...c: string[]) => Array.from({ length: 12 }, (_, i) => { const k = (i / 11) * (c.length - 1); const j = Math.min(c.length - 2, Math.floor(k)); return mix(c[j]!, c[j + 1]!, k - j); });
export const SKIN: Record<string, number[]> = {
  fosforo: ramp("#03100a", "#0a3a20", "#1c9a54", "#5af09a", "#eafff0"),
  ambra: ramp("#120800", "#4a2404", "#b8640c", "#ffb63a", "#fff4d0"),
  ghiaccio: ramp("#040a1a", "#0c2c5a", "#1c7ab8", "#6ad8f8", "#f4ffff"),
  magma: ramp("#08040f", "#3c0f5a", "#b02c5c", "#ff8838", "#fff6b0"),
  viola: ramp("#0a0416", "#321060", "#8a2cc8", "#f070e8", "#fff0ff"),
  carta: ramp("#f0e8d0", "#dccfae", "#a8906a", "#5a4632", "#1a1210"),
};
const BODY: Record<string, C> = { grafite: "#3e444e", crema: "#d8ccac", rosso: "#a43038", bosco: "#3c6448", cielo: "#6a94b4", legno: "#8a5a34" };

// ------------------------------------------------------------------ la forma dei segnali
export const DW = 192; // quanto è larga la banda sullo schermo
export const ROW_MS = 160;
/** Quanto è acceso un segnale in un punto: u è la distanza dal centro, in punti. */
export function shape(s: Pick<Live, "demod" | "bw" | "seed">, u: number, t: number): number {
  const half = (FILTERS[s.bw]!.w * DW) / 2;
  const d = Math.abs(u);
  if (d > half + 1.2) return 0;
  const k = Math.floor(t / ROW_MS);
  const z = hash(`${s.seed}:${k}`);
  switch (s.demod) {
    case "am": {
      const voice = 0.3 + 0.7 * smooth(k, s.seed % 91, 2.4, 5);
      if (d < 1) return 1;
      return d < half ? (0.16 + 0.42 * voice * (1 - d / (half + 2))) * (Math.floor(d) % 2 ? 0.7 : 1) : 0;
    }
    case "fm": {
      const w = Math.max(1.6, half * (0.3 + 0.7 * Math.abs(Math.sin(k * 0.9 + (z % 7) * 0.25))));
      return d <= w ? (d > w - 1.4 ? 0.95 : 0.56 + 0.2 * ((z >> (Math.floor(d) % 9)) & 1)) : 0;
    }
    case "impulsi":
      return d <= Math.max(1.5, half * 0.8) ? ((z >>> 3) % 5 < 3 ? 0.96 : 0.06) : 0;
    default: {
      const rail = Math.max(1.4, half * 0.7);
      const side = (z >>> 5) & 1 ? u > 0 : u < 0;
      return Math.abs(d - rail) < 1 ? (side ? 1 : 0.42) : d < rail ? 0.16 : 0;
    }
  }
}
/** L'impronta di un segnale, piccola: quella che finisce nel diario. */
export const PRINT_W = 48;
export const PRINT_H = 24;
export function drawPrint(g: G, id: string) {
  const [skin, demod, bw, motion, seed] = id.split("|") as [string, Demod, string, Live["motion"], string];
  const s = new Pix(PRINT_W, PRINT_H);
  s.live = true, s.self = 255;
  const c = SKIN[skin] ?? SKIN.fosforo!;
  const l: Live = { key: "", band: "vhf", demod, bw: Number(bw) as Filter, motion, f: 0.125, p: 0.8, seed: Number(seed), name: null };
  for (let y = 0; y < PRINT_H; y += 1) {
    const t = y * ROW_MS * 1.6 + 4000;
    const q = sigAt(l, t);
    for (let x = 0; x < PRINT_W; x += 1) {
      const v = 0.05 + grain(x, y, l.seed) * 0.16 + (q.on ? shape(l, x - q.f * DW, y * ROW_MS) * q.a : 0);
      s.dot(x, y, c[Math.max(0, Math.min(11, Math.floor(v * 12)))]!);
    }
  }
  s.flush(g);
}

// ------------------------------------------------------------------ lo stato della scena
export type RxView = {
  city: string; aboard: "treno" | "nave" | "aereo" | null; land: string; hour: number; weather: Weather; signals: Live[]; knobs: Knobs; body: string; skin: string; rx: number; ant: Ant;
  charge: number; cap: number; rec: number | null; qsl: number; tapes: number; clones: number; van: boolean; score: number;
};
const SX = 116; // lo schermo
const SY = 92;
const SPEC = 20;
const FALL = 62;
const KNOB = { x: 344, y: 160, r: 17 };
const GAIN = { x: 128, y: 194, r: 8 };

type Made = { key: string; s: Pix; sky: Sky };
let made: Made | null = null;
const fall = { key: "", rows: new Uint8Array(DW * FALL), top: 0 };

/** I valori di una riga della cascata: fruscio, segnali, e il temporale quando c'è. */
function rowOf(v: RxView, k: number, out: Uint8Array, o: number) {
  const t = k * ROW_MS;
  const l = v.signals.filter((s) => s.band === v.knobs.band).map((s) => ({ s, q: sigAt(s, t) })).filter((x) => x.q.on);
  const gain = 0.45 + v.knobs.gain * 0.9;
  const bolt = v.weather === "temporale" && v.knobs.band === "corte" && hash(`f:${k}`) % 23 === 0;
  for (let x = 0; x < DW; x += 1) {
    let n = (0.02 + grain(x, k, 7) * 0.13 + smooth(x, k, 9, 3) * 0.05) * gain + (bolt ? 0.2 + grain(x, k, 9) * 0.4 : 0);
    for (const { s, q } of l) n += shape(s, x - q.f * DW, t) * (0.3 + 0.7 * q.a) * (0.62 + v.knobs.gain * 0.5);
    out[o + x] = Math.max(0, Math.min(11, Math.floor(n * 11.5)));
  }
}

// ------------------------------------------------------------------ la finestra
const WIN = { x: 118, y: 8, w: 244, h: 74 };
function windowBack(s: Pix, v: RxView, sky: Sky) {
  const { x, y, w, h } = WIN;
  const keepA = s.a.slice();
  const keepE = s.e.slice();
  const o = s.self;
  s.self = 255;
  s.fade(x, y, w, 40, sky.top, sky.mid, 5), s.fade(x, y + 40, w, h - 40, sky.mid, sky.low, 5);
  const q = rnd(hash(`fin:${v.city}`));
  if (sky.night > 0.5 && !sky.grey) for (let i = 0; i < 46; i += 1) s.dot(x + q() * w, y + q() * 44, mix(sky.top, "#e8f0ff", 0.3 + q() * 0.6));
  if (sky.night > 0.7 && !sky.grey) s.disc(x + 204, y + 15, 6, 6, "#f0ecd0"), s.disc(x + 201, y + 13, 5, 5, sky.top);
  if (!v.aboard) {
    // la città: il suo profilo, poi i tetti di fronte
    const t = townOf(v.city);
    const c = mix(sky.far, sky.low, 0.2);
    for (let i = -1; i < 14; i += 1) { const bw = 13 + (hash(`b${i}`) % 9); const bh = 9 + (hash(`h${i}${v.city}`) % 13); s.p(x + i * 19, y + h - 6 - bh, bw, bh + 6, tone(c, (i % 3) * 0.03)); }
    t.far(s, x + 74 + (hash(v.city) % 80), y + h - 4, tone(c, 0.04), sky.night > 0.4);
    const near = sky.near;
    for (let i = 0; i < 9; i += 1) {
      const bw = 26 + (hash(`n${i}${v.city}`) % 16);
      const bh = 8 + (hash(`m${i}${v.city}`) % 12);
      const bx = x + i * 31 - 8;
      s.p(bx, y + h - bh, bw, bh, tone(near, (i % 2) * 0.08)), s.p(bx, y + h - bh, bw, 1, tone(near, 0.2));
      for (let j = 0; j < 8; j += 1) { const wx = bx + 3 + (j % 4) * 6; const wy = y + h - bh + 3 + (j >> 2) * 5; if (wx < bx + bw - 3 && sky.night > 0.4 && hash(`w${i}${j}${v.city}`) % 5 < 3) s.p(wx, wy, 2, 2, j % 3 ? "#ffd88a" : "#ffb85a"); }
      if (i % 3 === 1) s.p(bx + 8, y + h - bh - 9, 1, 9, tone(near, -0.2)), s.p(bx + 5, y + h - bh - 8, 7, 1, tone(near, -0.2)), s.p(bx + 6, y + h - bh - 5, 5, 1, tone(near, -0.2));
      if (i % 3 === 2) s.box(bx + 5, y + h - bh - 6, 7, 6, tone(near, 0.1)), s.p(bx + 6, y + h - bh, 1, 2, near);
    }
  }
  s.self = o;
  // quello che è uscito dalla cornice lo copre il muro
  return () => { for (let j = y - 2; j < y + h; j += 1) for (const [a, b] of [[x - 26, x], [x + w, x + w + 34]] as const) for (let i = a; i < b; i += 1) { const k = j * RW + i; s.a[k] = keepA[k]!, s.e[k] = keepE[k]!; } };
}
function windowLive(s: Pix, v: RxView, sky: Sky, t: number) {
  const { x, y, w, h } = WIN;
  const inside = (fx: () => void) => fx();
  const a0 = v.aboard ? x : x + 8;
  const a1 = v.aboard ? x + w : x + w - 7;
  const pane = (i: number, j: number) => i >= a0 && i < a1 && j >= y && j < y + h && (Boolean(v.aboard) || !((i >= x + 80 && i < x + 83) || (i >= x + 163 && i < x + 166)));
  if (v.aboard) inside(() => {
    const sea = v.aboard === "nave" || v.land === "mare";
    if (v.aboard === "aereo") {
      for (let i = 0; i < 9; i += 1) { const cx = x + w - (((t / 60) * (0.4 + (i % 3) * 0.25) + i * 61) % (w + 70)) + 34; const cy = y + 40 + (i % 4) * 9; clip(s, () => { for (let j = 0; j < 4; j += 1) s.disc(cx + j * 9 - 14, cy - (j % 2) * 3, 9 - (j % 2) * 2, 5, mix(sky.low, "#f8fbff", sky.night > 0.5 ? 0.12 : 0.6)); }); }
      s.p(x, y + 56, 92, 4, tone(sky.near, 0.3)), s.p(x + 80, y + 48, 12, 9, tone(sky.near, 0.36)), Math.sin(t / 260) > 0.6 && s.p(x + 90, y + 49, 2, 2, "#ff4a4a");
    } else {
      const speed = v.aboard === "nave" ? 0.012 : 0.06;
      for (let i = 0; i < w; i += 1) {
        const far = sea ? 6 : 14 + Math.round(smooth(i + t * speed * 0.25, 2, 34, 4) * 18);
        s.p(x + i, y + h - 10 - far, 1, far + 10, sea ? mix(sky.low, "#1c5a80", 0.6) : mix(sky.far, sky.low, 0.15));
        if (!sea) { const n = 5 + Math.round(smooth(i + t * speed, 8, 13, 6) * 13); s.p(x + i, y + h - n, 1, n, sky.near); }
      }
      if (sea) for (let j = 0; j < 14; j += 1) for (let i = 0; i < w; i += 1) { const z = grain((i + Math.round(t * speed * (1 + j * 0.2)) + j * 9) >> 2, j, 5); if (z > 0.8) s.dot(x + i, y + h - 14 + j, mix(sky.mid, "#e8f8ff", 0.35)); else if (z < 0.2) s.dot(x + i, y + h - 14 + j, mix("#0e3a5a", sky.low, 0.2)); }
      else { const px = x + w - ((t * 0.16) % (w + 90)); if (px > x && px < x + w - 2) s.p(px, y + 18, 2, h - 18, tone(sky.near, -0.2)), s.p(Math.max(x, px - 5), y + 22, 12, 1, tone(sky.near, -0.2)); }
    }
  });
  // un aereo che passa, piano, quando il cielo è pulito
  if (!v.aboard && (v.weather === "sereno" || v.weather === "vento")) { const px = (t / 90) % (w + 160) - 30; if (px > 2 && px < w - 8) s.p(x + px, y + 12, 5, 1, mix(sky.mid, "#ffffff", 0.7)), s.dot(x + px + 1, y + 11, mix(sky.mid, "#ffffff", 0.5)), sky.night > 0.4 && Math.sin(t / 200) > 0 && s.dot(x + px + 4, y + 13, "#ff4a4a"); }
  // chi cerca un'antenna: un furgone con la sua, che gira, laggiù
  if (v.van) {
    const vx = x + 150 + Math.round(Math.sin(t / 2600) * 26);
    const vy = y + h - 13;
    s.p(vx, vy, 26, 10, "#8a909c"), s.p(vx + 20, vy + 2, 6, 5, "#3a4a60"), s.p(vx, vy, 26, 1, "#b8bec8"), s.p(vx + 3, vy + 9, 5, 4, "#16141c"), s.p(vx + 18, vy + 9, 5, 4, "#16141c");
    const a = Math.cos(t / 420) * 6;
    s.p(vx + 9, vy - 7, 1, 7, "#c8ccd4"), s.line(vx + 9 - a, vy - 7, vx + 9 + a, vy - 7, "#e8ecf4");
    if (Math.sin(t / 170) > 0) s.p(vx + 22, vy - 2, 3, 2, "#ffb000"), glow(s, vx + 23, vy - 2, 26, "#ffa020", 0.34);
  }
  if (v.weather === "pioggia" || v.weather === "temporale") {
    for (let i = 0; i < 44; i += 1) { const px = (hash(`g${i}`) % w) - ((t / 26 + i * 7) % 22) * 0.25; const py = (t / 5 + (hash(`k${i}`) % 90)) % h; if (pane(x + px - 1, y) && pane(x + px, y) && py < h - 5) s.line(x + px, y + py, x + px - 1, y + py + 4, mix(sky.low, "#cfe0f0", 0.4)); }
    for (let i = 0; i < 9; i += 1) { const px = hash(`d${i}`) % w; const py = (t / 70 + (hash(`e${i}`) % 60) * 3) % (h + 20); if (pane(x + px, y) && py < h - 3) s.p(x + px, y + py, 1, 3, mix(sky.mid, "#ffffff", 0.5)); }
    if (v.weather === "temporale" && hash(`l${Math.floor(t / 90)}`) % 41 === 0) s.fog((i, j) => (pane(i, j) ? 0.55 : -1), "#e8f0ff");
  }
  if (v.weather === "neve") for (let i = 0; i < 40; i += 1) { const px = ((hash(`s${i}`) % w) + Math.sin(t / 900 + i) * 5 + w) % w; const py = (t / 38 + (hash(`q${i}`) % 90)) % h; if (pane(Math.round(x + px), y)) s.dot(x + px, y + py, "#f4f8ff"); }
  // la nebbia sale dalla strada, a banchi, e resta fuori dal vetro
  if (v.weather === "nebbia") { const d = t / 420; s.fog((i, j) => (pane(i, j) ? Math.min(1, (j - y) / 46) ** 1.4 * 0.62 + (smooth(i + d, j * 2.6, 26, 5) - 0.5) * 0.34 : -1), mix(sky.low, "#d8dce4", 0.45)); }
}
/** Disegna solo dentro la finestra. */
function clip(s: Pix, f: () => void) {
  const { x, y, w, h } = WIN;
  const keep = s.out.slice();
  f();
  for (let j = 0; j < RH; j += 1) {
    if (j >= y && j < y + h) { const o = j * RW; s.out.set(keep.subarray(o, o + x), o), s.out.set(keep.subarray(o + x + w, o + RW), o + x + w); } else if (j > y - 12 && j < y + h + 12) s.out.set(keep.subarray(j * RW, (j + 1) * RW), j * RW);
  }
}
const glow = (s: Pix, cx: number, cy: number, r: number, c: C, k: number) => { for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.hypot(x, y) / r; if (d < 1) s.beam(cx + x, cy + y, c, k * (1 - d) * (1 - d)); } };

// ------------------------------------------------------------------ le cose ferme
function antenna(s: Pix, a: Ant) {
  const m = "#aeb6c0";
  const X = 428;
  const tripod = (top: number) => { s.cyl(X - 1, top, 3, 196 - top, "#6a707c"); for (const d of [-20, 20, 5]) s.line(X, 172, X + d, 210, "#4a4e58", 2); s.box(X - 4, 166, 9, 7, "#33363e"); };
  if (a === "stilo") { for (let i = 0; i < 5; i += 1) s.line(362 + i * 9, 80 - i * 14, 371 + i * 9, 66 - i * 14, i % 2 ? tone(m, 0.15) : m, i < 2 ? 2 : 1); s.disc(407, 10, 2, 2, "#d8dee6"), s.box(357, 76, 9, 6, "#24262c"); }
  if (a === "filo") {
    s.sag(368, 84, 392, 30, 6, "#c87a3a"), s.sag(392, 30, 480, 14, 10, "#c87a3a");
    for (const [x, y] of [[392, 30], [440, 27]] as const) s.box(x - 2, y - 3, 5, 7, "#e8e4d8");
    s.disc(430, 180, 17, 17, "#9a5c2a"), s.disc(430, 180, 8, 8, "#5a3a24"), s.disc(430, 180, 5, 5, "#3a2a20");
    for (let r = 9; r < 17; r += 2) s.ring(430, 180, r, r, r % 4 === 1 ? "#d88a4a" : "#b06a30");
  }
  if (a === "spira") { for (const r of [25, 24, 23]) s.ring(X, 146, r, r, r === 24 ? "#e0a050" : "#a8682c"); s.box(X - 6, 170, 13, 8, "#33363e"), s.cyl(X - 2, 178, 5, 24, "#55595f"), s.box(X - 15, 200, 31, 8, "#2a2c34"), s.disc(X, 174, 2, 2, "#ff5a3a"); }
  if (a === "discone") { tripod(108); for (let i = -4; i <= 4; i += 1) s.line(X, 96, X + i * 7, 136 - Math.abs(i), i % 2 ? m : tone(m, -0.2)); for (let i = -3; i <= 3; i += 1) s.p(X + i * 8 - 3, 91 + (Math.abs(i) >> 1), 7, 1, m); s.p(X - 26, 92, 53, 1, tone(m, 0.2)), s.p(X - 1, 72, 1, 20, m), s.box(X - 3, 92, 7, 6, "#d8dee6"); }
  if (a === "direttiva") { tripod(112); s.box(X - 38, 110, 80, 3, "#8a929e"); [22, 19, 17, 15, 13].forEach((h, i) => s.p(X - 34 + i * 17, 111 - h, 2, h * 2 + 1, i === 1 ? "#e0a050" : m)); s.box(X - 18, 106, 7, 11, "#33363e"); }
  if (a === "parabola") { tripod(130); for (let j = -26; j <= 26; j += 1) { const w = Math.round(Math.sqrt(26 * 26 - j * j) * 0.62); for (let i = -w; i <= w; i += 1) s.dot(X + i + 4, 116 + j, tone("#cfd6de", -0.24 + ((i + w) / (2 * w + 1)) * 0.42 - j * 0.004)); } s.ring(X + 4, 116, 16, 26, "#8a929e"), s.line(X + 4, 116, X - 22, 104, "#6a707c", 2), s.line(X - 4, 138, X - 22, 106, "#6a707c"), s.box(X - 28, 100, 8, 8, "#e0a050"); }
}
/** Una cartolina QSL appuntata al muro: ogni città ne manda una sola. */
function pinned(s: Pix, x: number, y: number, i: number) {
  const c = ["#e8dcc0", "#c8dce8", "#e8c8c0", "#d0e0c0", "#e8e4b0", "#dcc8e4"][i % 6]!;
  const l = i % 3 === 1;
  const [w, h] = l ? [13, 18] : [18, 12];
  s.p(x + 1, y + 1, w, h, "#15121c"), s.p(x, y, w, h, c), s.p(x + 1, y + 1, w - 2, Math.floor(h / 2), tone(c, -0.3 + (i % 4) * 0.05)), s.p(x + 2, y + Math.floor(h / 2) + 2, w - 5, 1, tone(c, -0.45)), s.p(x + 2, y + Math.floor(h / 2) + 4, w - 8, 1, tone(c, -0.35)), s.p(x + (w >> 1), y - 1, 2, 2, ["#ff3355", "#ffb000", "#2ef2ff"][i % 3]!);
}
function build(v: RxView, key: string, sky: Sky): Made {
  const s = new Pix(RW, RH);
  const night = sky.night;
  const wall = v.aboard === "nave" ? "#d8d4c4" : v.aboard === "aereo" ? "#c4c8d0" : v.aboard === "treno" ? "#7a4c34" : ["#4c5a74", "#6a5468", "#4a6660", "#74604c"][hash(v.city) % 4]!;
  // il muro
  if (v.aboard === "treno") s.wood(0, 0, RW, 200, wall, { step: 14, vert: true, seed: 3 });
  else s.plaster(0, 0, RW, 200, wall, 0.06, hash(v.city) % 99);
  if (v.aboard === "nave" || v.aboard === "aereo") for (let x = 6; x < RW; x += 34) for (const y of [4, 90, 190]) s.disc(x, y, 1, 1, tone(wall, -0.3)), s.dot(x, y - 1, tone(wall, 0.3));
  if (!v.aboard) { for (let x = 0; x < RW; x += 24) for (let y = 6; y < 196; y += 22) { const o = (y / 22) % 2 < 1 ? 0 : 12; s.dot(x + o, y, tone(wall, 0.16)), s.dot(x + o + 1, y + 1, tone(wall, 0.16)), s.dot(x + o - 1, y + 1, tone(wall, 0.16)); } s.box(0, 196, RW, 4, tone(wall, -0.3)); }
  // la finestra e la sua cornice
  windowBack(s, v, sky)();
  const { x, y, w, h } = WIN;
  const fr = v.aboard ? "#8a9098" : "#e4dcc8";
  s.box(x - 5, y - 5, w + 10, 5, fr), s.box(x - 5, y, 5, h, fr), s.box(x + w, y, 5, h, fr);
  if (!v.aboard) s.p(x + 80, y, 3, h, fr), s.p(x + 163, y, 3, h, fr), s.p(x + 82, y, 1, h, tone(fr, -0.3)), s.p(x + 165, y, 1, h, tone(fr, -0.3));
  else for (const [cx, cy, a, b] of [[x, y, 1, 1], [x + w - 1, y, -1, 1]] as const) for (let j = 0; j < 9; j += 1) for (let i = 0; i < 9 - j; i += 1) if ((9 - i) ** 2 + (9 - j) ** 2 > 84) s.p(cx + i * a, cy + j * b, 1, 1, fr);
  s.box(x - 9, y + h, w + 18, 5, fr);
  // le tende, solo a casa
  if (!v.aboard) for (const d of [0, 1]) for (let i = 0; i < 17; i += 1) { const X = d ? x + w + 9 - i : x - 9 + i; s.p(X, 2, 1, 86 - (i % 5), tone(["#a04a4a", "#3a6a7a", "#7a5a94"][hash(`t${v.city}`) % 3]!, Math.sin(i * 1.2) * 0.2)); }
  // il muro si riempie di cartoline
  const spots: [number, number][] = [];
  for (let j = 0; j < 5; j += 1) for (let i = 0; i < 4; i += 1) spots.push([4 + i * 23 + (j % 2) * 3, 8 + j * 21 + (i % 2) * 3]);
  for (let j = 0; j < 2; j += 1) for (let i = 0; i < 4; i += 1) spots.push([388 + i * 22 + (j % 2) * 3, 4 + j * 20 + (i % 2) * 3]);
  if (!v.aboard) spots.slice(0, Math.min(spots.length, v.qsl)).forEach(([a, b], i) => pinned(s, a, b, i));
  // la mensola: valvole, una radiolina, una pianta che resiste
  if (!v.aboard) {
    s.box(386, 66, 88, 4, "#7a5434"), s.p(392, 70, 3, 6, "#4a3020"), s.p(464, 70, 3, 6, "#4a3020");
    for (let i = 0; i < 3; i += 1) s.box(390 + i * 8, 62, 6, 4, "#33363e"), s.cyl(391 + i * 8, 52, 4, 10, "#a8c0c8"), s.p(392 + i * 8, 55, 2, 5, "#ff9a3a"), s.dot(392 + i * 8, 51, "#d8e8ee");
    s.box(418, 53, 24, 13, "#a84038"), s.p(420, 55, 9, 9, "#3a1a1a"); for (let i = 0; i < 4; i += 1) s.p(420, 56 + i * 2, 9, 1, "#6a3030");
    s.p(431, 56, 9, 3, "#f0dca0"), s.disc(435, 62, 2, 2, "#e8e4d8"), s.line(440, 53, 446, 46, "#aeb6c0");
    s.box(454, 58, 11, 8, "#c07a4a"); for (let i = 0; i < 9; i += 1) s.line(459, 58, 459 + (i - 4) * 2, 50 + Math.abs(i - 4), i % 2 ? "#4a9a5a" : "#2f7a48");
  }
  // il tavolo
  s.wood(0, 206, RW, 64, v.aboard ? "#8a7460" : "#6e4a30", { step: 12, seed: 8 });
  s.p(0, 206, RW, 1, tone("#8a6040", 0.3)), s.p(0, 207, RW, 1, tone("#6e4a30", 0.12));
  s.depth = 0;
  // la lampada
  s.box(18, 200, 34, 6, "#2c3038"), s.line(34, 200, 22, 158, "#8a92a0", 3), s.line(22, 158, 52, 124, "#8a92a0", 3), s.line(33, 200, 21, 158, "#565c68"), s.line(21, 158, 51, 124, "#565c68"), s.disc(22, 158, 3, 3, "#8a929e");
  for (let i = 0; i < 15; i += 1) s.p(50 - (i >> 1), 116 + i, 12 + i, 1, tone("#c8483c", 0.2 - i * 0.03));
  s.g(47, 131, 22, 2, night > 0.3 ? "#fff0b8" : "#b8a890", night > 0.3 ? 255 : 60);
  // la tazza e i nastri da lavorare
  s.box(66, 186, 17, 20, "#e8e4da"), s.ring(85, 195, 4, 6, "#e8e4da"), s.p(68, 187, 13, 2, "#3a2418"), s.p(70, 194, 9, 1, "#c8483c"), s.p(72, 192, 5, 5, "#c8483c");
  for (let i = 0; i < Math.min(6, v.tapes); i += 1) { const a = 14 + (i % 2) * 5; const b = 246 - i * 9; s.box(a, b, 46, 9, ["#2e333c", "#4a3a3a", "#33424a"][i % 3]!), s.p(a + 5, b + 2, 30, 4, ["#e8dcc0", "#c8e0e8", "#f0c8a0"][i % 3]!), s.p(a + 8, b + 4, 18, 1, "#5a5048"); }
  // il quaderno, la matita, le copie
  s.p(166, 224, 78, 42, "#15121c"), s.p(164, 222, 78, 42, "#ece4cc"), s.p(202, 222, 2, 42, "#c0b494"), s.p(164, 222, 78, 1, "#fff8e4");
  for (let j = 0; j < 8; j += 1) for (const o of [0, 41]) s.p(168 + o, 227 + j * 4, 12 + (hash(`q${j}${o}`) % 19), 1, "#6a7898");
  s.line(214, 250, 220, 238, "#c8483c"), s.line(220, 238, 226, 254, "#c8483c"), s.line(226, 254, 232, 244, "#c8483c");
  s.line(250, 262, 282, 246, "#e0b040", 3), s.line(282, 246, 286, 244, "#e8d8b8", 2), s.dot(287, 243, "#22202c"), s.line(248, 263, 251, 262, "#d87a7a", 3);
  for (let i = 0; i < Math.min(5, v.clones); i += 1) { const a = 306 + i * 11; const b = 226 + Math.abs(i - 2) * 3; s.p(a + 1, b + 1, 24, 16, "#15121c"), s.p(a, b, 24, 16, ["#e8ecf4", "#38b0c8", "#f0a040", "#8a6ad0", "#58b070"][i]!), s.p(a, b + 3, 24, 3, "#2a2c34"), s.p(a + 3, b + 9, 6, 4, "#e0b040"); }
  // cacciavite e stagno
  s.box(396, 238, 22, 7, "#c8483c"), s.p(418, 240, 26, 2, "#c0c8d0"), s.p(444, 239, 4, 4, "#a8b0b8");
  s.disc(456, 224, 11, 6, "#5a626c"), s.disc(456, 223, 7, 3, "#aeb6c0"), s.sag(462, 220, 480, 232, 6, "#c8d0d8");
  // ------------------------------------------------ la scatola
  const col = BODY[v.body] ?? BODY.grafite!;
  const Y = 80;
  const H = 126;
  s.p(RX0 + 14, 204, 26, 5, "#15141a"), s.p(RX1 - 40, 204, 26, 5, "#15141a");
  if (v.body === "legno") s.wood(RX0, Y, 276, H - 1, col, { step: 9, seed: 4 });
  else for (let j = 0; j < H - 1; j += 1) s.p(RX0, Y + j, 276, 1, tone(col, 0.1 - (j / H) * 0.2));
  s.p(RX0, Y, 276, 1, tone(col, 0.36)), s.p(RX0, Y + 1, 1, H - 2, tone(col, 0.2)), s.p(RX1 - 1, Y + 1, 1, H - 2, tone(col, -0.4)), s.p(RX0, Y + H - 2, 276, 1, tone(col, -0.45));
  for (const [cx, cy] of [[RX0, Y], [RX1 - 1, Y], [RX0, Y + H - 2], [RX1 - 1, Y + H - 2]] as const) s.p(cx, cy, 1, 1, wall);
  for (const [cx, cy] of [[RX0 + 5, Y + 5], [RX1 - 7, Y + 5], [RX0 + 5, Y + H - 8], [RX1 - 7, Y + H - 8]] as const) s.disc(cx, cy, 2, 2, tone(col, -0.3)), s.line(cx - 1, cy - 1, cx + 1, cy + 1, tone(col, 0.4));
  // il modello: nastro isolante, plastica, maniglie d'acciaio, etichetta dell'inventario
  if (v.rx === 0) s.p(RX0 + 30, Y - 1, 16, 6, "#c8b468"), s.p(RX0 + 30, Y + 4, 16, 1, "#8a7a40"), s.p(RX1 - 26, Y + H - 16, 26, 7, "#c8b468"), s.p(RX1 - 26, Y + H - 10, 26, 1, "#8a7a40"), s.p(RX0, Y + 60, 8, 9, "#4a90b0");
  if (v.rx === 1) s.p(RX0 + 24, Y + 2, 60, 1, tone(col, 0.5)), s.box(RX1 - 34, Y - 5, 20, 6, "#24262c"), s.p(RX1 - 30, Y - 3, 3, 2, "#39ff88");
  if (v.rx >= 2) for (const d of [RX0 - 7, RX1 + 1]) s.box(d, Y + 22, 6, 4, "#aeb6c0"), s.box(d, Y + 88, 6, 4, "#aeb6c0"), s.cyl(d + (d < 200 ? 0 : 3), Y + 22, 3, 70, "#d0d8e0");
  if (v.rx === 3) s.p(RX0 + 132, Y + 1, 38, 7, "#f4f0e4"), s.p(RX0 + 134, Y + 3, 10, 3, "#22202c"), write(s, RX0 + 147, Y + 2, "INV7", "#a83a34"), s.p(RX1 - 60, Y + 1, 42, 6, tone(col, -0.3));
  write(s, RX0 + 62, Y + 2, ["AETHER", "AETHER RX 2", "AETHER RX 40", "SPECTRUM 9000"][v.rx]!, tone(col, col === BODY.crema ? -0.5 : 0.5));
  // lo schermo
  s.box(SX - 5, SY - 3, DW + 10, SPEC + FALL + 6, "#14161c"), s.p(SX - 1, SY - 1, DW + 2, SPEC + FALL + 2, "#05070a");
  // lo strumento
  s.box(318, SY - 3, 52, 34, "#14161c"), s.g(320, SY - 1, 48, 27, v.skin === "carta" ? "#efe6c8" : "#f4e8c0", 120);
  for (let i = 0; i <= 8; i += 1) { const a = -2.36 + (i / 8) * 1.58; s.g(344 + Math.cos(a) * 21, SY + 24 + Math.sin(a) * 20, 1, 2, i > 5 ? "#c8303c" : "#2a2420", 150); }
  s.p(318, SY + 26, 52, 5, "#22242c");
  // il lettore della frequenza
  s.box(318, SY + 35, 52, 13, "#100a08");
  // la manopola grande: la sede, le tacche
  s.disc(KNOB.x, KNOB.y, KNOB.r + 3, KNOB.r + 3, tone(col, -0.3));
  for (let i = 0; i < 24; i += 1) { const a = (i / 24) * 6.283; s.dot(KNOB.x + Math.cos(a) * (KNOB.r + 5), KNOB.y + Math.sin(a) * (KNOB.r + 5), tone(col, 0.5)); }
  // la fila in basso: guadagno, filtro, modo, banda, batteria
  const lab = tone(col, col === BODY.crema ? -0.55 : 0.55);
  s.disc(GAIN.x, GAIN.y, GAIN.r + 1, GAIN.r + 1, tone(col, -0.35)), write(s, 140, 198, "GAIN", lab);
  write(s, 160, 181, "BW", lab), write(s, 193, 181, "MODE", lab), write(s, 251, 181, "BAND", lab);
  s.box(340, 196, 30, 7, "#100a08");
  antenna(s, v.ant);
  // ------------------------------------------------ le luci
  s.ambient(sky.light, 0.42 + sky.lightK * 0.42, mix(sky.light, "#c8b8a0", 0.4), 0.4 + sky.lightK * 0.34);
  s.lamp(240, 60, 210, sky.light, 0.24 + (1 - night) * 0.16);
  if (night > 0.3) s.lamp(58, 150, 128, "#ffcf88", 0.95), s.lamp(58, 214, 120, "#ffcf88", 0.5, 0.5);
  s.lamp(SX + DW / 2, SY + 40, 150, SKIN[v.skin]?.[8] ?? "#5af09a", 0.24 + night * 0.16);
  s.drop(240, 209, 150, 7, 0.45), s.drop(36, 208, 26, 4, 0.5), s.drop(75, 208, 13, 3, 0.55), s.drop(428, 210, 30, 4, 0.55);
  s.develop();
  return { key, s, sky };
}

// ------------------------------------------------------------------ quello che si muove
const DIGIT = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
/** Un numero a sette segmenti, 5 × 9. */
function seg(s: Pix, x: number, y: number, ch: string, on: C, off: C) {
  if (ch === ".") return s.p(x, y + 8, 1, 1, on);
  const m = DIGIT[Number(ch)] ?? "0000000";
  const q = (i: number, a: number, b: number, w: number, h: number) => s.p(x + a, y + b, w, h, m[i] === "1" ? on : off);
  q(0, 1, 0, 3, 1), q(1, 0, 1, 1, 3), q(2, 4, 1, 1, 3), q(3, 1, 4, 3, 1), q(4, 0, 5, 1, 3), q(5, 4, 5, 1, 3), q(6, 1, 8, 3, 1);
}
/** Il gatto, sul coperchio che scotta appena. */
function lidCat(s: Pix, x: number, y: number, t: number, c: string, alert: boolean) {
  const br = Math.sin(t / 900) > 0.2 ? 1 : 0;
  const D = tone(c, -0.3);
  const L = tone(c, 0.18);
  const w = Math.sin(t / 700) * 3;
  // la coda pende davanti alla radio
  for (let i = 0; i < 24; i += 1) s.p(x + 1 + Math.round(Math.sin(i / 7) * 1.6 + (w * i * i) / 620), y - 2 + i, 3, 1, i > 18 ? L : i % 5 === 4 ? D : c);
  s.disc(x + 16, y - 7 - br, 15, 7 + br, c), s.p(x + 2, y - 5, 30, 5, c), s.p(x + 4, y - 1, 30, 1, D);
  for (let i = 0; i < 4; i += 1) s.p(x + 9 + i * 5, y - 13 - br + Math.abs(i - 1), 2, 5, D);
  const hy = alert ? y - 19 : y - 11;
  s.disc(x + 35, hy + 4, 7, 6, c), s.p(x + 28, y - 4, 13, 4, c);
  s.p(x + 29, hy - 5, 3, 4, c), s.p(x + 30, hy - 6, 1, 1, c), s.p(x + 38, hy - 5, 3, 4, c), s.p(x + 39, hy - 6, 1, 1, c), s.p(x + 30, hy - 3, 1, 2, "#e0a0a0"), s.p(x + 39, hy - 3, 1, 2, "#e0a0a0");
  if (alert) s.p(x + 32, hy + 3, 2, 3, "#d8f060"), s.p(x + 37, hy + 3, 2, 3, "#d8f060"), s.p(x + 33, hy + 3, 1, 3, "#15121c"), s.p(x + 37, hy + 3, 1, 3, "#15121c");
  else s.p(x + 31, hy + 4, 3, 1, D), s.p(x + 37, hy + 4, 3, 1, D);
  s.p(x + 35, hy + 6, 1, 1, "#e08080"), s.p(x + 33, hy + 8, 5, 1, L);
}
export function drawRx(g: G, v: RxView, now: number, t: number): Hit[] {
  const sky = skyAt(v.hour, v.weather);
  const key = [v.city, v.aboard, v.land, Math.floor(v.hour * 3), v.weather, v.body, v.skin, v.rx, v.ant, Math.min(28, v.qsl), Math.min(6, v.tapes), Math.min(5, v.clones)].join("|");
  if (made?.key !== key) made = build(v, key, sky);
  const { s } = made;
  s.begin();
  windowLive(s, v, sky, t);
  if (!v.aboard) for (const x of [WIN.x + 80, WIN.x + 163]) for (let y = WIN.y; y < WIN.y + WIN.h; y += 1) for (let i = 0; i < 3; i += 1) s.dot(x + i, y, s.base[y * RW + x + i]!);
  // ------------------------------------------------ la cascata
  const c = SKIN[v.skin] ?? SKIN.fosforo!;
  const k1 = Math.floor(now / ROW_MS);
  const fk = `${v.knobs.band}|${v.signals.map((q) => q.key).join()}|${v.weather}`;
  if (fall.key !== fk || k1 - fall.top > FALL || k1 < fall.top) (fall.key = fk), (fall.top = k1 - FALL);
  for (let k = fall.top + 1; k <= k1; k += 1) fall.rows.copyWithin(DW, 0, DW * (FALL - 1)), rowOf(v, k, fall.rows, 0);
  fall.top = k1;
  const o = s.self;
  s.self = 255;
  const top = SY + SPEC;
  for (let y = 0; y < FALL; y += 1) for (let x = 0; x < DW; x += 1) s.dot(SX + x, top + y, c[fall.rows[y * DW + x]!]!);
  // il profilo della banda in questo momento
  for (let x = 0; x < DW; x += 1) {
    const m = (fall.rows[x]! * 2 + fall.rows[DW + x]! + fall.rows[2 * DW + x]!) / 4;
    const h = Math.round((m / 11) * (SPEC - 3)) + 1;
    s.p(SX + x, SY, 1, SPEC, c[0]!), s.p(SX + x, top - h, 1, h, c[Math.min(5, 1 + (m >> 1))]!), s.dot(SX + x, top - h, c[Math.min(11, 5 + Math.floor(m / 2))]!);
  }
  for (let i = 1; i < 8; i += 1) for (let y = SY; y < top + FALL; y += 4) s.dot(SX + i * 24, y, c[v.rx === 3 ? 4 : 3]!);
  s.p(SX, top - 1, DW, 1, c[3]!);
  // dove si sta ascoltando: larga quanto il filtro
  const fx = SX + v.knobs.f * DW;
  const hw = (FILTERS[v.knobs.filter]!.w * DW) / 2;
  const rec = v.rec !== null;
  const mark: C = rec ? "#ff3a4a" : v.skin === "carta" ? "#c83c28" : v.skin === "magma" ? "#6af0ff" : "#ffd23d";
  for (let y = SY; y < top + FALL; y += 1) {
    for (let x = Math.ceil(fx - hw); x <= fx + hw; x += 1) if (x >= SX && x < SX + DW && (x + y) % 2 === 0 && y < top) s.dot(x, y, mix(s.out[y * RW + x]!, mark, 0.3));
    for (const x of [Math.round(fx - hw), Math.round(fx + hw)]) if (x >= SX && x < SX + DW && (y < top || y % 3 !== 2)) s.dot(x, y, mark);
  }
  if (fx >= SX && fx < SX + DW) s.p(fx - 1, SY, 3, 1, mark), s.dot(fx, SY + 1, mark), s.p(fx - 1, top + FALL - 1, 3, 1, mark), s.dot(fx, top + FALL - 2, mark);
  if (rec) { s.p(SX, top + FALL - 3, DW, 3, c[0]!), s.p(SX, top + FALL - 2, Math.round(DW * v.rec!), 1, "#ff3a4a"); if (t % 700 < 420) s.disc(SX + 6, SY + 6, 2, 2, "#ff3a4a"), write(s, SX + 11, SY + 4, "REC", "#ff8a8a"); }
  // il riflesso del vetro
  s.self = o;
  for (let i = 0; i < 26; i += 1) s.veil(SX + 150 + i, SY, 1, SPEC + FALL - i * 2, "#ffffff", 0.045);
  // ------------------------------------------------ l'ago e i numeri
  let lv = 0.04;
  for (const q of v.signals) lv = Math.max(lv, heard(q, v.knobs, now) * sigAt(q, now).a);
  lv = Math.min(1, lv * (0.55 + v.knobs.gain * 0.6) + (grain(Math.floor(t / 90), 3) - 0.5) * 0.09 + 0.05);
  const a = -2.36 + lv * 1.58;
  s.line(344, SY + 25, 344 + Math.cos(a) * 20, SY + 25 + Math.sin(a) * 20, "#a82028"), s.p(341, SY + 25, 7, 2, "#22242c");
  const txt = mhz(v.knobs.band, v.knobs.f);
  let x = 366 - [...txt].reduce((n, q) => n + (q === "." ? 2 : 6), 0);
  s.self = 255;
  for (const q of txt) seg(s, x, SY + 37, q, "#ffa030", "#2c1408"), (x += q === "." ? 2 : 6);
  // la manopola grande
  s.self = 0;
  const kc = v.body === "crema" || v.body === "legno" ? "#3a3230" : "#c8ced6";
  s.disc(KNOB.x, KNOB.y, KNOB.r, KNOB.r, tone(kc, -0.3)), s.disc(KNOB.x - 1, KNOB.y - 1, KNOB.r - 2, KNOB.r - 2, kc), s.disc(KNOB.x - 1, KNOB.y - 1, KNOB.r - 6, KNOB.r - 6, tone(kc, -0.08)), s.ring(KNOB.x - 1, KNOB.y - 1, KNOB.r - 5, KNOB.r - 5, tone(kc, 0.25));
  const turn = v.knobs.f * 22;
  for (let i = 0; i < 20; i += 1) { const z = turn + (i / 20) * 6.283; s.dot(KNOB.x + Math.cos(z) * (KNOB.r - 1), KNOB.y + Math.sin(z) * (KNOB.r - 1), tone(kc, i % 2 ? 0.3 : -0.45)); }
  s.disc(KNOB.x + Math.cos(turn) * 8, KNOB.y + Math.sin(turn) * 8, 2, 2, tone(kc, -0.45));
  // il guadagno
  s.disc(GAIN.x, GAIN.y, GAIN.r, GAIN.r, "#22242c"), s.disc(GAIN.x - 1, GAIN.y - 1, GAIN.r - 2, GAIN.r - 2, "#4a4e58");
  const ga = 2.2 + v.knobs.gain * 5;
  s.line(GAIN.x, GAIN.y, GAIN.x + Math.cos(ga) * 6, GAIN.y + Math.sin(ga) * 6, "#ffd23d", 2);
  // filtro, modo, banda: i tasti premuti si accendono
  const key3 = (px: number, w: number, on: boolean, q: C, draw: (cx: number, cy: number, c: C) => void) => { s.self = 0, s.p(px, 188, w, 13, "#14161c"), s.box(px + 1, on ? 190 : 189, w - 2, on ? 10 : 11, on ? "#5a606c" : "#3a3e48"); s.self = on ? 255 : 90; draw(px + (w >> 1), 195, on ? q : "#8a909c"); s.self = 0; };
  for (let i = 0; i < 3; i += 1) key3(158 + i * 10, 10, v.knobs.filter === i, "#6af0ff", (cx, cy, q) => { const w = [0, 1, 3][i]!; s.p(cx - w, cy - 2, w * 2 + 1, 1, q), s.p(cx - w, cy - 2, 1, 5, q), s.p(cx + w, cy - 2, 1, 5, q); });
  DEMOD_IDS.forEach((d, i) => key3(191 + i * 14, 13, v.knobs.demod === d, "#ffd23d", (cx, cy, q) => {
    if (d === "am") s.p(cx, cy - 3, 1, 7, q), s.p(cx - 3, cy - 1, 1, 3, q), s.p(cx + 3, cy - 1, 1, 3, q);
    if (d === "fm") for (let j = -3; j <= 3; j += 1) s.p(cx - (Math.abs(j) % 3) - 1, cy + j, (Math.abs(j) % 3) * 2 + 3, 1, q);
    if (d === "impulsi") for (let j = 0; j < 3; j += 1) s.p(cx - 3, cy - 3 + j * 3 - (j > 1 ? 0 : 0), 7, 1 + (j === 1 ? 1 : 0), q);
    if (d === "dati") s.p(cx - 3, cy - 3, 2, 7, q), s.p(cx + 2, cy - 3, 2, 7, q);
  }));
  BAND_IDS.forEach((b, i) => key3(250 + i * 12, 11, v.knobs.band === b, "#5af09a", (cx, cy, q) => write(s, cx - 1, cy - 2, `${i + 1}`, q)));
  // la spia di registrazione e la batteria
  s.disc(328, 199, 3, 3, "#3a1418"), s.self = 255, s.disc(328, 199, 2, 2, rec ? (t % 700 < 420 ? "#ff3a4a" : "#8a1c24") : "#5a1c20");
  const cells = Math.ceil((v.charge / Math.max(1, v.cap)) * 6);
  for (let i = 0; i < 6; i += 1) s.p(342 + i * 4 + (i ? 1 : 0), 198, 3, 3, i < cells ? (cells < 3 ? "#ff5a3a" : "#5af09a") : "#241c18");
  s.self = o;
  if (rec) glow(s, SX + 6, SY + 6, 18, "#ff2030", t % 700 < 420 ? 0.4 : 0.1);
  // il vapore, il gatto
  for (let i = 0; i < 9; i += 1) { const q = (t / 1700 + i / 9) % 1; s.veil(72 + Math.sin(i * 2 + t / 600) * 2.4 + (i % 3), 184 - q * 22, 2, 2, "#e8ecf4", 0.34 * (1 - q)); }
  if (!v.aboard) lidCat(s, 110, 81, t, ["#8a8c98", "#c8843c", "#3a3842", "#d8d0c0"][hash(v.city) % 4]!, v.van || rec);
  s.flush(g);
  const h = (id: string, a: number, b: number, w: number, z: number): Hit => ({ id, x: a, y: b, w, h: z });
  return [h("screen", SX, SY - 3, DW, SPEC + FALL + 6), h("knob", KNOB.x - 20, KNOB.y - 20, 40, 40), h("gain", GAIN.x - 11, GAIN.y - 11, 22, 22), h("rec", 322, 192, 13, 13), ...([0, 1, 2] as Filter[]).map((i) => h(`filter:${i}`, 158 + i * 10, 186, 10, 17)), ...DEMOD_IDS.map((d: Demod, i) => h(`demod:${d}`, 191 + i * 14, 186, 14, 17)), ...BAND_IDS.map((b: Band, i) => h(`band:${b}`, 250 + i * 12, 186, 12, 17))];
}
export const RX_SCREEN = { x: SX, w: DW };
export { ANT_IDS };
void wordW, void bayer;
