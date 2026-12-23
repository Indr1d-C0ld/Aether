// La gente disegnata: figurine alte ventisette pixel, con i colori del ritratto di ognuno. Ogni posa si disegna una volta
// sola e si conserva; il contorno scuro le stacca dai muri, qualunque cosa ci sia dietro.
import type { Face } from "../../shared/crowd.ts";
import { lookOf, type Look } from "./faces.ts";
import { Pix, bayer, hash, hex, mix, snap, tone, type C } from "./pix.ts";

const EMPTY = 0xff000000;
const SW = 24;
const SH = 36;
/** Dove stanno i piedi nel foglietto della figurina. */
const FOOT = 34;
export type Pose = "walk" | "stand" | "phone" | "read" | "cup" | "sit" | "type" | "run" | "camera" | "chair" | "talk" | "carry";
export type Kit = { hat?: "cap" | "helmet" | "cook" | "guard" | "wool" | null; coat?: "camice" | "gilet" | "divisa" | "tuta" | "toga" | "grembiule" | "giacca" | null; umbrella?: C | null; bag?: C | null; phones?: boolean };
type Dress = { skin: [C, C, C]; hair: [C, C]; cloth: [C, C]; long: boolean; bald: boolean; seed: number; girl: boolean };
const LEGS = ["#2a3350", "#2c2c38", "#4a3a34", "#3a4a70", "#3c4034", "#1e2030", "#6a5a4c"];
const SHOES = ["#1a1620", "#3a2620", "#d8dce8", "#24202c"];
// passo per passo: [ginocchio, piede, alzata] della gamba davanti; quella dietro è mezzo giro più in là
const STEP: [number, number, number][] = [[2, 4, 0], [1, 2, 0], [0, 0, 0], [-1, -2, 0], [-1, -4, 1], [1, -2, 3], [2, 1, 2], [3, 3, 1]];
const RUN: [number, number, number][] = [[3, 4, 0], [1, 1, 0], [-1, -3, 1], [-2, -6, 3], [0, -4, 5], [3, -1, 5], [4, 2, 3], [4, 5, 1]];
const cache = new Map<string, Uint32Array>();

function paint(d: Dress, pose: Pose, frame: number, kit: Kit): Uint32Array {
  const s = new Pix(SW, SH);
  s.a.fill(EMPTY);
  const { p, dot } = s;
  const X = 6; // il corpo comincia qui
  const [sk, sk1, sk2] = d.skin;
  const k0 = kit.coat === "camice" ? "#dfe6f0" : kit.coat === "divisa" ? "#2c4470" : kit.coat === "tuta" ? "#c8641e" : kit.coat === "toga" ? "#22202c" : kit.coat === "giacca" ? "#4a1828" : d.cloth[0];
  const k1 = kit.coat ? tone(k0, -0.3) : d.cloth[1];
  const kd = mix(tone(k0, -0.36), k1, 0.3);
  const kh = tone(k0, 0.2);
  const style = kit.coat ? (kit.coat === "camice" || kit.coat === "toga" ? 1 : 0) : d.girl && d.seed % 3 === 0 ? 4 : d.seed % 4;
  const leg = kit.coat === "tuta" ? tone(k0, -0.12) : kit.coat === "divisa" ? "#22304e" : LEGS[(d.seed >>> 3) % LEGS.length]!;
  const shoe = SHOES[(d.seed >>> 5) % SHOES.length]!;
  const skirt = style === 4;
  const low = pose === "type" || pose === "chair"; // su una sedia: il sedile è alto sei
  const sit = pose === "sit" || low;
  const walk = pose === "walk" || pose === "run";
  const T = pose === "run" ? RUN : STEP;
  const top = FOOT - 27 + (low ? 4 : sit ? 6 : walk && frame % 4 === 0 ? 1 : 0) + (pose === "stand" && frame % 8 === 7 ? 0 : 0);
  const lean = pose === "run" ? 1 : 0;
  // --- gambe
  const legAt = (q: [number, number, number], far: boolean) => {
    const c = skirt ? (far ? sk2 : sk1) : far ? tone(leg, -0.35) : leg;
    const hy = top + 17;
    const n = FOOT - 2 - q[2] - hy;
    for (let i = 0; i <= n; i += 1) {
      const u = i / Math.max(1, n);
      const x = u < 0.5 ? q[0] * u * 2 : q[0] + (q[1] - q[0]) * (u - 0.5) * 2;
      const w = skirt ? 2 : i > n * 0.62 ? 2 : 3;
      p(X + 3 + Math.round(x) + (far ? 1 : 0), hy + i, w, 1, c);
      if (!far && !skirt) dot(X + 3 + Math.round(x) + w - 1, hy + i, tone(leg, -0.24));
    }
    const fx = X + 3 + Math.round(q[1]) + (far ? 1 : 0);
    p(fx, FOOT - 1 - q[2], 4, 1, far ? tone(shoe, -0.3) : shoe);
    p(fx, FOOT - 2 - q[2], 3, 1, far ? tone(shoe, -0.3) : tone(shoe, 0.12));
  };
  if (sit) {
    const y = top + 17;
    p(X + 4, y, 7, 3, skirt ? k0 : leg), p(X + 4, y + 2, 7, 1, skirt ? kd : tone(leg, -0.3));
    p(X + 8, y + 3, 3, FOOT - y - 5, skirt ? sk1 : tone(leg, -0.12)), p(X + 8, FOOT - 2, 4, 2, shoe);
  } else if (walk) legAt(T[(frame + 4) % 8]!, true), legAt(T[frame % 8]!, false);
  else legAt([0, 1, 0], true), legAt([0, -1, 0], false);
  // --- braccio lontano
  const sw = walk ? Math.round(-T[frame % 8]![1] * (pose === "run" ? 0.7 : 0.62)) : 0;
  const arm = (x: number, y: number, dx: number, dy: number, c: C, hand: C, far = false) => {
    const n = Math.max(1, Math.abs(dy));
    for (let i = 0; i < n; i += 1) p(X + x + Math.round((dx * i) / n), y + Math.sign(dy || 1) * i, 2, 1, far ? tone(c, -0.3) : c);
    p(X + x + dx, y + dy, 2, 2, hand);
  };
  const sleeve = style === 3 && !kit.coat ? sk1 : k0; // la maglietta ha le maniche corte
  const sy = top + 10;
  const hands = pose === "phone" || pose === "read" || pose === "cup" || pose === "type" || pose === "camera" || pose === "talk" || pose === "carry";
  if (!hands) arm(6 + lean, sy + 1, -sw, 7, sleeve === sk1 ? sk2 : kd, sk2, true);
  // --- busto
  const long = style === 1;
  const bt = top + 9;
  const bh = long ? 13 : 9;
  p(X + 1 + lean, bt, 7, 1, k0);
  p(X + lean, bt + 1, 9, bh - 1, k0);
  p(X + lean, bt + 1, 1, bh - 1, kd), p(X + 1 + lean, bt + 1, 1, bh - 2, tone(k0, -0.12));
  p(X + 5 + lean, bt, 3, 1, kh), p(X + 7 + lean, bt + 2, 1, bh - 4, kh);
  p(X + 8 + lean, bt + 1, 1, bh - 1, tone(k0, -0.08));
  p(X + 1 + lean, bt + bh - 1, 8, 1, kd);
  if (style === 0) p(X + 6 + lean, bt, 2, 6, kit.coat === "giacca" ? "#e8ecf4" : tone(k1, 0.45)), dot(X + 6 + lean, bt + 5, kd), p(X + 5 + lean, bt, 1, 5, kd), kit.coat && p(X + 7 + lean, bt + 1, 1, 4, "#15121c");
  if (style === 1) p(X + 6 + lean, bt + 1, 1, bh - 2, kd), p(X + lean, bt + 7, 9, 1, tone(k0, -0.42)), p(X + 6 + lean, bt, 2, 2, kit.coat === "camice" ? "#6ab0c8" : tone(k1, 0.35));
  if (style === 2) p(X - 1, bt - 1, 4, 3, kd), p(X, bt - 1, 2, 1, k0), p(X + 5, bt + 5, 3, 2, kd), dot(X + 7, bt + 1, "#e8ecf4"), dot(X + 7, bt + 2, "#e8ecf4");
  if (style === 3) p(X + 1, bt + 4, 8, 1, tone(k1, 0.2)), p(X + 1, bt + 5, 8, 1, kd);
  if (skirt) {
    for (let i = 0; i < 6; i += 1) p(X + 1 - (i >> 1), bt + bh - 1 + i, 7 + (i >> 1) * 2, 1, i === 5 ? kd : k0), dot(X + 1 - (i >> 1), bt + bh - 1 + i, kd), dot(X + 4 + ((i + frame) % 3), bt + bh + i - 1, kh);
    p(X, bt + 7, 9, 1, tone(k1, 0.1));
  }
  if (kit.coat === "gilet") p(X, bt + 1, 9, 8, "#ffa01e"), p(X, bt + 3, 9, 1, "#e8f4a0"), p(X, bt + 6, 9, 1, "#e8f4a0"), p(X, bt + 1, 1, 8, "#b85c10");
  if (kit.coat === "divisa") p(X + 6, bt + 2, 2, 2, "#ffd23d"), p(X, bt + 8, 9, 1, "#15121c"), dot(X + 7, bt + 8, "#ffd23d"), p(X + 2, bt, 3, 1, "#6a86b8");
  if (kit.coat === "grembiule") p(X + 3, bt + 2, 6, 12, "#e8ecf4"), p(X + 3, bt + 2, 1, 12, "#a8b0c8"), p(X + 6, bt, 1, 2, "#e8ecf4");
  // --- borsa
  if (kit.bag) p(X - 2, bt + 7, 4, 6, kit.bag), p(X - 2, bt + 7, 4, 1, tone(kit.bag, 0.25)), p(X - 2, bt + 12, 4, 1, tone(kit.bag, -0.35)), s.line(X - 1, bt + 6, X + 6, bt, tone(kit.bag, -0.3));
  // --- testa: di tre quarti, verso destra
  const hx = X + 1 + lean;
  const hy = top;
  const [h0, h1] = d.hair;
  p(hx + 2, hy + 8, 3, 2, sk2); // collo
  if (d.long && !d.bald) p(hx - 1, hy + 3, 3, 9, h1), p(hx, hy + 3, 2, 10, h0), dot(hx + 1, hy + 11, h1);
  p(hx + 1, hy + 2, 7, 5, sk), p(hx + 2, hy + 7, 5, 1, sk1), p(hx + 2, hy + 8, 4, 1, sk1);
  p(hx + 1, hy + 4, 1, 3, sk2), dot(hx + 8, hy + 5, sk1); // orecchio e naso
  p(hx + 7, hy + 6, 1, 1, sk2), dot(hx + 6, hy + 7, tone(sk2, -0.2)); // sotto il naso, la bocca
  dot(hx + 6, hy + 4, "#120e18"), dot(hx + 5, hy + 4, tone(sk, 0.35)), p(hx + 5, hy + 3, 3, 1, d.bald ? sk2 : mix(h1, sk2, 0.35));
  if (d.bald) p(hx + 1, hy + 1, 6, 2, sk), p(hx + 2, hy, 4, 1, sk), dot(hx + 4, hy + 1, tone(sk, 0.4)), p(hx, hy + 3, 1, 3, sk2), p(hx, hy + 2, 1, 1, sk1);
  else {
    p(hx + 1, hy, 6, 1, h0), p(hx, hy + 1, 8, 1, h0), p(hx, hy + 2, 5, 1, h0), p(hx, hy + 3, 2, 2, h0), p(hx, hy + 5, 1, 2, h1);
    p(hx + 3, hy, 3, 1, tone(h0, 0.22)), p(hx + 4, hy + 1, 2, 1, tone(h0, 0.16)), p(hx, hy + 2, 1, 4, h1);
    if (d.seed % 3 === 1) p(hx + 5, hy + 2, 3, 1, h0); // la frangia
    if (d.seed % 5 === 2 && !d.long) p(hx + 2, hy - 1, 4, 1, h0), p(hx + 1, hy - 1, 1, 1, h1);
    if (d.seed % 5 === 4 && d.girl) p(hx - 2, hy + 1, 3, 3, h0), dot(hx - 2, hy + 3, h1); // lo chignon
  }
  if (kit.hat === "cap") p(hx, hy - 1, 8, 3, k1), p(hx + 6, hy + 2, 4, 1, tone(k1, -0.3)), p(hx + 2, hy - 1, 4, 1, tone(k1, 0.2));
  if (kit.hat === "guard") p(hx - 1, hy - 1, 9, 2, "#22304e"), p(hx, hy - 2, 8, 1, "#33466e"), p(hx, hy + 1, 8, 1, "#0c1020"), p(hx + 6, hy + 2, 3, 1, "#15121c"), dot(hx + 6, hy, "#ffd23d");
  if (kit.hat === "helmet") p(hx, hy - 1, 8, 3, "#ffc21e"), p(hx + 1, hy - 2, 6, 1, "#ffe27a"), p(hx - 1, hy + 2, 11, 1, "#c88a12");
  if (kit.hat === "cook") p(hx, hy - 3, 8, 4, "#eef2fa"), p(hx - 1, hy - 5, 10, 3, "#ffffff"), p(hx, hy, 8, 1, "#b8c0d4");
  if (kit.hat === "wool") p(hx, hy - 1, 8, 3, k1), p(hx, hy + 2, 8, 1, tone(k1, 0.25)), p(hx + 2, hy - 2, 4, 1, k1), p(hx + 3, hy - 3, 2, 1, tone(k1, 0.4));
  if (kit.phones) p(hx + 2, hy - 1, 4, 1, "#4a5070"), p(hx + 1, hy, 1, 3, "#4a5070"), p(hx + 1, hy + 3, 2, 3, "#ff5c7a"), p(hx + 1, hy + 3, 1, 3, "#a82848");
  // --- braccio vicino
  if (pose === "phone") arm(3, sy + 1, 4, 3, kh, sk1), p(X + 8, sy + 1, 1, 3, sk), p(X + 8, sy - 4, 2, 5, "#15121c"), p(X + 9, sy - 1, 1, 3, sk1);
  else if (pose === "read") arm(3, sy + 1, 5, 5, tone(k0, -0.1), sk1), p(X + 7, sy + 1, 7, 5, "#eef2fa"), p(X + 7, sy + 1, 1, 5, "#a8b0c8"), p(X + 9, sy + 2, 4, 1, "#7a86a4"), p(X + 9, sy + 4, 3, 1, "#7a86a4");
  else if (pose === "cup") arm(3, sy + 1, 5, 4, tone(k0, -0.1), sk1), p(X + 9, sy + 2, 3, 3, "#eef2fa"), p(X + 9, sy + 2, 3, 1, "#6a3a20");
  else if (pose === "camera") arm(3, sy + 1, 5, -2, tone(k0, -0.1), sk1), p(X + 8, sy - 6, 5, 4, "#22202c"), p(X + 12, sy - 5, 2, 2, "#7ab4d8"), p(X + 9, sy - 7, 2, 1, "#e8ecf4");
  else if (pose === "talk") arm(6, sy + 1, 5, frame % 4 < 2 ? 1 : -3, kd, sk2, true), arm(3, sy + 1, 5, frame % 4 < 2 ? -3 : 2, tone(k0, -0.1), sk1);
  else if (pose === "carry") arm(3, sy + 1, 4, 4, tone(k0, -0.1), sk1), p(X + 6, sy - 1, 9, 7, "#b8894e"), p(X + 6, sy - 1, 9, 1, "#dcb274"), p(X + 10, sy - 1, 2, 7, "#e8d8a8"), p(X + 6, sy + 5, 9, 1, "#7c5730");
  else if (pose === "type") arm(3, sy + 2, 6, 4, tone(k0, -0.1), sk1), p(X + 9, sy + 5 + (frame % 2), 2, 1, sk);
  else if (sit) arm(3, sy + 2, 4, 5, tone(k0, -0.1), sk1);
  else if (pose === "run") arm(3 + lean, sy + 1, sw > 0 ? 3 : -3, 4, tone(k0, -0.1), sk1);
  else arm(3 + lean, sy + 1, walk ? sw : 0, 7, sleeve === sk1 ? sk1 : tone(k0, -0.1), sk1), sleeve === sk1 && p(X + 3 + lean, sy + 1, 3, 2, k0);
  if (kit.umbrella) {
    const u = kit.umbrella;
    p(X + 11, top - 5, 1, 19, "#aab4cc"), arm(4, sy + 1, 6, 3, tone(k0, -0.1), sk1), p(X + 11, sy + 3, 1, 3, "#aab4cc");
    for (let i = 0; i < 5; i += 1) { const w = [3, 8, 13, 16, 18][i]!; p(X + 8 - (w >> 1), top - 10 + i, w, 1, i < 2 ? tone(u, 0.25) : u), p(X + 8 + (w >> 1) - Math.ceil(w / 4), top - 10 + i, Math.ceil(w / 4), 1, tone(u, -0.28)); }
    for (let i = 0; i < 18; i += 4) p(X - 1 + i, top - 5, 2, 1, tone(u, -0.35));
  }
  return s.a;
}

/** Scarabocchia una figurina: x è il centro, y la riga dei piedi. */
export function blit(s: Pix, a: Uint32Array, x: number, y: number, flip: boolean, dim = 0, depth = Math.round(y)) {
  const x0 = Math.round(x) - 11;
  const y0 = Math.round(y) - FOOT;
  // la luce si prende all'altezza del petto, così una persona non si fa a strisce
  const li = Math.max(0, Math.min(s.h - 1, y0 + 20)) * s.w + Math.max(0, Math.min(s.w - 1, Math.round(x)));
  const f = (v: number) => Math.max(0.58, Math.min(1.12, 0.3 + v * 0.8));
  const r = f(s.lr[li]!) - dim;
  const g = f(s.lg[li]!) - dim;
  const b = f(s.lb[li]!) - dim;
  const cl = (v: number) => (v > 255 ? 255 : v);
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= SW || j >= SH ? EMPTY : a[j * SW + i]!);
  for (let j = -1; j <= SH; j += 1)
    for (let i = -1; i <= SW; i += 1) {
      const X = x0 + (flip ? SW - 1 - i : i);
      const Y = y0 + j;
      if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) continue;
      const c = at(i, j);
      const o = Y * s.w + X;
      if (s.z[o]! > depth) continue; // davanti c'è un mobile
      if (c !== EMPTY) s.out[o] = snap(cl((c >> 16) * r), cl(((c >> 8) & 255) * g), cl((c & 255) * b));
      else if (at(i - 1, j) !== EMPTY || at(i + 1, j) !== EMPTY || at(i, j - 1) !== EMPTY || (j < SH - 2 && at(i, j + 1) !== EMPTY)) {
        const q = s.out[o]!;
        s.out[o] = snap((q >> 16) * 0.38, ((q >> 8) & 255) * 0.38, (q & 255) * 0.44 + 5);
      }
    }
}
const MUTED = [["#5a6c9c", "#3e4a70"], ["#84608c", "#5c4266"], ["#4a8078", "#345e58"], ["#a67e50", "#785a38"], ["#6e6ea0", "#4e4e76"], ["#5682a8", "#3c5e7c"], ["#a8585c", "#783e44"], ["#76905a", "#546840"], ["#b8a88c", "#86785e"], ["#464c68", "#32364e"]];
const FACES3: [string, string, string][] = [["#e0b090", "#b88468", "#8c5c4c"], ["#c08a64", "#946448", "#6c4434"], ["#94603f", "#704630", "#4c2e22"], ["#e8c4a8", "#c49880", "#946c5c"]];
const HAIRS2: [string, string][] = [["#33262a", "#1e181e"], ["#5a4030", "#3c2a22"], ["#7a7480", "#56525e"], ["#241e28", "#16121a"], ["#8a6a44", "#604830"]];
export type Who = { face: Face } | null;
/** Una persona in piedi, che cammina, che legge: row null è un passante qualunque, dai colori spenti. */
export function person(s: Pix, x: number, y: number, who: Who, o: { pose?: Pose; frame?: number; dir?: number; seed?: number; kit?: Kit; dim?: number; depth?: number } = {}) {
  const { pose = "stand", frame = 0, dir = 1, seed = 0, kit = {}, dim = 0 } = o;
  const f = pose === "walk" || pose === "run" ? ((frame % 8) + 8) % 8 : pose === "type" ? frame & 1 : pose === "talk" ? frame & 3 : 0;
  const key = `${who ? who.face.id : `?${seed}`}|${pose}|${f}|${kit.hat ?? ""}|${kit.coat ?? ""}|${kit.umbrella ?? ""}|${kit.bag ?? ""}|${kit.phones ? 1 : 0}`;
  let a = cache.get(key);
  if (!a) {
    let d: Dress;
    if (who) {
      const l: Look = lookOf(who.face);
      // i tre toni della pelle in ordine, dal più chiaro
      const sk = l.skin.map(hex).sort((p, q) => lum(q) - lum(p));
      const hr = l.hair.map(hex).sort((p, q) => lum(q) - lum(p));
      d = { skin: [mix(sk[0]!, sk[1]!, 0.4), mix(sk[1]!, sk[2]!, 0.12), tone(sk[2]!, 0.02)], hair: [tone(hr[0]!, 0.06), hr[1]!], cloth: [l.cloth[0]!, l.cloth[1]!], long: l.long, bald: l.bald, seed: l.seed, girl: who.face.sex === "f" };
    } else {
      const z = hash(`passante${seed}`);
      const sk = FACES3[z % 4]!;
      d = { skin: sk.map((c) => mix(c, "#6a6880", 0.04)) as [number, number, number], hair: HAIRS2[z % 4 === 1 || z % 4 === 2 ? [0, 2, 3][(z >>> 4) % 3]! : (z >>> 4) % 5]!, cloth: MUTED[(z >>> 7) % 10] as [string, string], long: (z >>> 10) % 3 === 0, bald: (z >>> 12) % 11 === 0, seed: z >>> 3, girl: (z >>> 10) % 3 === 0 };
    }
    a = paint(d, pose, f, kit);
    if (cache.size > 900) cache.clear();
    cache.set(key, a);
  }
  blit(s, a, x, y, dir < 0, dim, o.depth);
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
  if (l.long && !l.bald) s.p(cx - 3, b - 8 + bob, 7, 5, q(hr[1]!));
  s.p(cx - 2, b - 9 + bob, 5, 6, q(sk[0]!)), s.p(cx - 2, b - 5 + bob, 5, 1, q(sk[1]!)), s.p(cx - 2, b - 9 + bob, 1, 5, q(sk[1]!)), s.p(cx - 1, b - 4, 3, 1, q(sk[2]!));
  s.dot(cx, b - 7 + bob, 0x120e18), s.dot(cx + 2, b - 7 + bob, 0x120e18);
  if (!l.bald) s.p(cx - 3, b - 10 + bob, 7, 2, q(hr[0]!)), s.p(cx - 2, b - 11 + bob, 5, 1, q(hr[0]!, 0.15)), s.p(cx - 3, b - 8 + bob, 1, 3, q(hr[1]!));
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
