// La gente disegnata: figurine alte ventisette pixel, con i colori del ritratto di ognuno. Ogni posa si disegna una volta
// sola e si conserva; il contorno scuro le stacca dai muri, qualunque cosa ci sia dietro.
import type { Face } from "../../shared/crowd.ts";
import { lookOf, type Look } from "./faces.ts";
import { EMPTY, FOOT, MID, SH, SW, paint, type Dress, type Kit, type Pose } from "./figure.ts";
import { Pix, bayer, hash, hex, mix, snap, tone, type C } from "./pix.ts";

export type { Kit, Pose };

/** Un foglietto, la colonna e la riga che poggiano sul punto chiesto, e il riquadro pieno: il resto è vuoto e non si guarda. */
type Sprite = { a: Uint32Array; w: number; h: number; mid: number; foot: number; l: number; t: number; r: number; b: number };
const cache = new Map<string, Sprite>();
function crop(a: Uint32Array, w: number, h: number, mid: number, foot: number): Sprite {
  const o = { a, w, h, mid, foot, l: w, t: h, r: 0, b: 0 };
  for (let i = 0; i < a.length; i += 1) if (a[i] !== EMPTY) { const x = i % w; const y = (i / w) | 0; o.l = Math.min(o.l, x), o.r = Math.max(o.r, x), o.t = Math.min(o.t, y), o.b = y; }
  return o;
}
const keep = (key: string, make: () => Sprite) => {
  let q = cache.get(key);
  if (!q) {
    if (cache.size > 900) cache.clear();
    cache.set(key, (q = make()));
  }
  return q;
};

/** Scarabocchia un foglietto sulla scena: x è il centro, y la riga dei piedi. */
function blit(s: Pix, { a, w, h, mid, foot, l, t, r: R, b: B }: Sprite, x: number, y: number, flip: boolean, dim = 0, depth = Math.round(y)) {
  const x0 = Math.round(x) - (flip ? w - 1 - mid : mid);
  const y0 = Math.round(y) - foot;
  // la luce si prende all'altezza del petto, così una persona non si fa a strisce
  const li = Math.max(0, Math.min(s.h - 1, y0 + foot - 14)) * s.w + Math.max(0, Math.min(s.w - 1, Math.round(x)));
  const f = (v: number) => Math.max(0.58, Math.min(1.12, 0.3 + v * 0.8));
  const r = f(s.lr[li]!) - dim;
  const g = f(s.lg[li]!) - dim;
  const b = f(s.lb[li]!) - dim;
  const cl = (v: number) => (v > 255 ? 255 : v);
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? EMPTY : a[j * w + i]!);
  for (let j = t - 1; j <= B + 1; j += 1)
    for (let i = l - 1; i <= R + 1; i += 1) {
      const X = x0 + (flip ? w - 1 - i : i);
      const Y = y0 + j;
      if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) continue;
      const c = at(i, j);
      const o = Y * s.w + X;
      if (s.z[o]! > depth) continue; // davanti c'è un mobile
      if (c !== EMPTY) s.out[o] = snap(cl((c >> 16) * r), cl(((c >> 8) & 255) * g), cl((c & 255) * b));
      else if (at(i - 1, j) !== EMPTY || at(i + 1, j) !== EMPTY || at(i, j - 1) !== EMPTY || (j < foot && at(i, j + 1) !== EMPTY)) {
        const q = s.out[o]!;
        s.out[o] = snap((q >> 16) * 0.38, ((q >> 8) & 255) * 0.38, (q & 255) * 0.44 + 5);
      }
    }
}
/** Una cosa qualunque disegnata come le figurine, con il contorno e la luce del posto: `draw` riceve il centro e la riga dei piedi. */
export function stamp(s: Pix, key: string, x: number, y: number, flip: boolean, draw: (q: Pix, X: number, Y: number) => void) {
  blit(s, keep(key, () => {
    const q = new Pix(72, 60);
    q.a.fill(EMPTY);
    draw(q, 36, 57);
    return crop(q.a, 72, 60, 36, 57);
  }), x, y, flip);
}
const MUTED = [["#5a6c9c", "#3e4a70"], ["#84608c", "#5c4266"], ["#4a8078", "#345e58"], ["#a67e50", "#785a38"], ["#6e6ea0", "#4e4e76"], ["#5682a8", "#3c5e7c"], ["#a8585c", "#783e44"], ["#76905a", "#546840"], ["#b8a88c", "#86785e"], ["#464c68", "#32364e"]];
const FACES3: [string, string, string][] = [["#e0b090", "#b88468", "#8c5c4c"], ["#c08a64", "#946448", "#6c4434"], ["#94603f", "#704630", "#4c2e22"], ["#e8c4a8", "#c49880", "#946c5c"]];
const HAIRS2: [string, string][] = [["#33262a", "#1e181e"], ["#5a4030", "#3c2a22"], ["#7a7480", "#56525e"], ["#241e28", "#16121a"], ["#8a6a44", "#604830"]];
export type Who = { face: Face } | null;
/** I colori e i tratti di una persona: dal suo ritratto, o tirati a sorte per chi passa e basta. */
export function dressOf(who: Who, seed: number): Dress {
  let d: Dress;
  if (who) {
    const l: Look = lookOf(who.face);
    // i tre toni della pelle in ordine, dal più chiaro
    const sk = l.skin.map(hex).sort((p, q) => lum(q) - lum(p));
    const hr = l.hair.map(hex).sort((p, q) => lum(q) - lum(p));
    d = { ...l, skin: [mix(sk[0]!, sk[1]!, 0.4), mix(sk[1]!, sk[2]!, 0.12), tone(sk[2]!, 0.02)], hair: [tone(hr[0]!, 0.06), hr[1]!], cloth: [l.cloth[0]!, l.cloth[1]!], seed: l.seed >>> 0, girl: who.face.sex === "f" };
  } else {
    const z = hash(`passante${seed}`);
    const y = hash(`tratti${seed}`);
    const sk = FACES3[z % 4]!;
    const girl = (z >>> 10) % 2 === 0;
    const of = (set: string, n: number) => set[(y >>> n) % set.length]!;
    const age = of("aaaaaagv", 3);
    const grey = age === "v" ? 2 : -1;
    d = {
      skin: sk.map((c) => mix(c, "#6a6880", 0.04)) as [number, number, number], hair: HAIRS2[grey >= 0 ? grey : z % 4 === 1 || z % 4 === 2 ? [0, 2, 3][(z >>> 4) % 3]! : (z >>> 4) % 5]!, cloth: MUTED[(z >>> 7) % 10] as [string, string], seed: y >>> 0, girl, age,
      cut: girl ? of("mmlwtduscl", 6) : of("sssszbcsmr", 6), wear: of("DDCCHSNGT", 9), chin: girl ? "-" : of("---fgms-", 12), eyes: of("-----oon", 15), top: of("---------c---c--W-", 18), mark: "-",
    };
  }
  return d;
}
/** Una persona in piedi, che cammina, che legge: row null è un passante qualunque, dai colori spenti. */
export function person(s: Pix, x: number, y: number, who: Who, o: { pose?: Pose; frame?: number; dir?: number; seed?: number; kit?: Kit; dim?: number; depth?: number } = {}) {
  const { pose = "stand", frame = 0, dir = 1, seed = 0, kit = {}, dim = 0 } = o;
  const f = pose === "walk" || pose === "run" || pose === "push" || pose === "ride" ? ((frame % 8) + 8) % 8 : pose === "type" ? frame & 1 : pose === "talk" || pose === "guitar" || pose === "sweep" || pose === "brush" ? frame & 3 : 0;
  const key = `${who ? who.face.id : `?${seed}`}|${pose}|${f}|${kit.hat ?? ""}|${kit.coat ?? ""}|${kit.umbrella ?? ""}|${kit.bag ?? ""}|${kit.phones ? 1 : 0}`;
  blit(s, keep(key, () => {
    const d = dressOf(who, seed);
    return crop(paint(d, pose, f, kit), SW, SH, MID, FOOT);
  }), x, y, dir < 0, dim, o.depth);
}
/** Una persona da vicino, alta il doppio: gli spigoli si arrotondano (Scale2x) e la luce le scivola sulla spalla. */
export function closeUp(s: Pix, x: number, y: number, who: Who, o: { pose?: Pose; frame?: number; dir?: number; seed?: number; kit?: Kit } = {}) {
  const { pose = "stand", frame = 0, dir = 1, seed = 0, kit = {} } = o;
  const f = pose === "talk" ? frame & 3 : 0;
  blit(s, keep(`2|${who ? who.face.id : `?${seed}`}|${pose}|${f}|${kit.hat ?? ""}|${kit.coat ?? ""}|${kit.umbrella ?? ""}|${kit.bag ?? ""}|${kit.phones ? 1 : 0}`, () => {
    const a = paint(dressOf(who, seed), pose, f, kit);
    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= SW || j >= SH ? EMPTY : a[j * SW + i]!);
    const W = SW * 2, H = SH * 2;
    const q = new Uint32Array(W * H).fill(EMPTY);
    for (let j = 0; j < SH; j += 1) for (let i = 0; i < SW; i += 1) {
      const p = at(i, j), n = at(i, j - 1), e = at(i + 1, j), z = at(i, j + 1), w = at(i - 1, j);
      const k = j * 2 * W + i * 2;
      (q[k] = w === n && w !== z && n !== e ? w : p), (q[k + 1] = n === e && n !== w && e !== z ? e : p), (q[k + W] = z === w && z !== e && w !== n ? w : p), (q[k + W + 1] = e === z && e !== n && z !== w ? e : p);
    }
    const c = q.slice();
    const no = (i: number, j: number) => i < 0 || j < 0 || i >= W || j >= H || c[j * W + i] === EMPTY;
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
      const v = c[j * W + i]!;
      if (v === EMPTY) continue;
      const k = no(i, j - 1) || no(i + 1, j) ? 0.16 : no(i - 1, j) || no(i, j + 1) ? -0.22 : c[(j - 1) * W + i] !== v && lum(c[(j - 1) * W + i]!) > lum(v) + 14 ? -0.1 : 0;
      if (k) q[j * W + i] = tone(v, k);
    }
    return crop(q, W, H, MID * 2, FOOT * 2 + 1);
  }), x, y, dir < 0);
}
export const lum = (n: number) => (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;

/** Ombra sotto i piedi, a retino. */
export function under(s: Pix, x: number, y: number, r = 7, k = 0.4) {
  for (let j = -1; j <= 1; j += 1) for (let i = -r; i <= r; i += 1) if ((i * i) / (r * r) + (j * j) / 2.4 < 1 && bayer(Math.round(x) + i, Math.round(y) + j) + 0.5 < k * 1.7 && !(s.z[Math.max(0, Math.min(s.h - 1, Math.round(y) + j)) * s.w + Math.max(0, Math.min(s.w - 1, Math.round(x) + i))]! > y)) s.veil(x + i, y + j, 1, 1, "#05060b", 0.62);
}

/** Qualcuno alla finestra, dal petto in su, dentro un riquadro w×h. */
export function atWindow(s: Pix, x: number, y: number, w: number, h: number, who: Face, t: number, i: number, glow: C | null) {
  const l = lookOf(who);
  const sk = l.skin.map(hex).sort((p, q) => lum(q) - lum(p));
  const hr = l.hair.map(hex).sort((p, q) => lum(q) - lum(p));
  const bob = Math.sin(t / 1100 + i * 2) > 0.55 ? 1 : 0;
  const cx = x + (w >> 1);
  const o = s.self;
  s.self = 255;
  const q = (c: number, k = 0) => (glow ? mix(tone(c, k - 0.12), glow, 0.18) : tone(c, k - 0.05));
  const b = y + h;
  s.p(Math.max(x, cx - 4), b - 3, Math.min(w, 8), 3, q(hex(l.cloth[0]!)));
  s.p(cx - 3, b - 4, 6, 1, q(hex(l.cloth[0]!), 0.15));
  const Y = b - 9 + bob;
  const hair = q(hr[0]!);
  const dark = q(hr[1]!);
  const { cut } = l;
  if ("lwmr".includes(cut)) s.p(cx - 4, Y + 1, 9, cut === "m" ? 5 : 8, dark), s.p(cx - 4, Y + 1, 1, 5, hair);
  if (cut === "c") s.p(cx - 4, Y - 2, 9, 5, hair), s.p(cx - 3, Y - 3, 7, 1, hair), s.dot(cx - 3, Y - 1, dark), s.dot(cx + 2, Y - 2, dark), s.dot(cx, Y - 3, q(hr[0]!, 0.2));
  if (cut === "u") s.p(cx - 1, Y - 4, 3, 2, hair), s.dot(cx, Y - 4, q(hr[0]!, 0.2));
  if (cut === "d") for (let i = 0; i < 6; i += 1) s.dot(cx - 3, Y + 3 + i, i % 2 ? hair : dark), s.dot(cx + 3, Y + 3 + i, i % 2 ? dark : hair);
  if (cut === "t") s.p(cx - 4, Y + 1, 2, 6, dark);
  s.p(cx - 2, Y, 5, 6, q(sk[0]!)), s.p(cx - 2, Y + 4, 5, 1, q(sk[1]!)), s.p(cx - 2, Y, 1, 5, q(sk[1]!)), s.p(cx - 1, b - 4, 3, 1, q(sk[2]!));
  s.dot(cx, Y + 2, 0x120e18), s.dot(cx + 2, Y + 2, 0x120e18);
  if ("fgsx".includes(l.chin)) s.p(cx - 1, Y + 4, 4, 1, dark), l.chin !== "g" && (s.dot(cx - 2, Y + 3, dark), s.p(cx - 1, Y + 5, 3, 1, dark));
  else s.dot(cx + 1, Y + 4, q(sk[2]!, -0.15));
  if (l.chin === "m") s.p(cx, Y + 3, 3, 1, dark);
  if (cut === "b") s.dot(cx, Y, q(sk[0]!, 0.3));
  else if (cut === "k") s.p(cx - 1, Y - 3, 4, 3, hair), s.p(cx, Y - 4, 2, 1, hair), s.p(cx - 3, Y, 1, 3, dark);
  else if (cut !== "c") s.p(cx - 3, Y - 1, 7, cut === "z" ? 1 : 2, hair), cut !== "z" && s.p(cx - 2, Y - 2, 5, 1, q(hr[0]!, 0.15)), s.p(cx - 3, Y + 1, 1, 3, dark);
  if (l.eyes === "n") s.p(cx - 1, Y + 2, 4, 1, 0x0e0c14);
  if (l.eyes === "o") s.dot(cx + 1, Y + 2, 0x3a3244), s.dot(cx - 1, Y + 2, 0x3a3244), s.dot(cx, Y + 3, 0x3a3244), s.dot(cx + 2, Y + 3, 0x3a3244);
  if (l.top !== "-") s.p(cx - 3, Y - 2, 7, 2, q(l.top === "w" ? 0xa83450 : 0x2c3454)), s.p(cx, Y, 5, 1, q(0x1c2238));
  s.self = o;
}

/** Un cane al guinzaglio. */
export function dog(s: Pix, x: number, y: number, frame: number, dir: number, c: C = "#b07a48") {
  const f = frame % 4;
  const D = tone(c, -0.3);
  const X = (i: number, w: number) => x + (dir > 0 ? i : -i - w + 1);
  const p = (i: number, j: number, w: number, h: number, q: C) => s.p(X(i, w), y - j, w, h, q);
  p(0, 7, 9, 4, c), p(0, 4, 9, 1, D), p(0, 7, 9, 1, tone(c, 0.18));
  p(8, 11, 5, 4, c), p(12, 9, 2, 2, c), p(13, 9, 1, 1, "#15121c"), p(8, 11, 2, 4, D), p(11, 10, 1, 1, "#15121c"), p(8, 8, 3, 1, "#ff3355");
  p(-2, 9 + (f % 2), 2, 2, c);
  p(f % 2 ? 0 : 1, 4, 1, 4, D), p(f % 2 ? 3 : 2, 4, 1, 4, c), p(f % 2 ? 6 : 7, 4, 1, 4, D), p(f % 2 ? 8 : 7, 4, 1, 4, c);
}
/** Un gatto seduto, o acciambellato. */
export function cat(s: Pix, x: number, y: number, c: C, sleep: boolean, tail: number) {
  if (sleep) return s.p(x, y - 4, 9, 4, c), s.p(x + 1, y - 5, 6, 1, tone(c, 0.15)), s.p(x + 6, y - 6, 4, 4, c), s.dot(x + 6, y - 7, c), s.dot(x + 9, y - 7, c), s.p(x, y - 1, 8, 1, tone(c, -0.35));
  s.p(x, y - 6, 5, 6, c), s.p(x + 1, y - 10, 5, 4, c), s.dot(x + 1, y - 11, c), s.dot(x + 5, y - 11, c), s.dot(x + 3, y - 8, "#c8f060"), s.dot(x + 5, y - 8, "#c8f060"), s.p(x, y - 6, 1, 6, tone(c, -0.3)), s.p(x - 2 - (tail > 0 ? 1 : 0), y - 2, 3, 1, c), s.dot(x - 3, y - 3 - (tail > 0 ? 1 : 0), c);
}
