// La gente vista dall'alto: venti pixel, quattro direzioni. Capelli, pelle, barba, occhiali e vestito vengono dal ritratto;
// la divisa sta sopra. Chi gioca deve capire da che parte guarda ognuno con un'occhiata sola: di fronte due occhi, di spalle
// solo capelli, di lato un profilo.
import type { Face } from "../../shared/crowd.ts";
import type { Dress as Suit } from "../../shared/site.ts";
import { dressOf } from "./folk-art.ts";
import { EMPTY, type Dress } from "./figure.ts";
import { Pix, hash, mix, snap, tone, type C } from "./pix.ts";

export type MiniPose = "walk" | "stand" | "work" | "phone" | "sleep" | "hands" | "run" | "sneak";
export type Uniform = Suit | "agente" | "ombra" | null;
const W = 23;
const H = 27;
const CX = 11;
const FY = 24;
const KIT: Record<Exclude<Uniform, null>, [cloth: string, dark: string, legs: string, hat: string | null]> = {
  guardia: ["#33508a", "#223a68", "#1e2a48", "#26396a"], agente: ["#262c40", "#181c2c", "#171b2a", "#1c2236"], tecnico: ["#d0702a", "#9c4c1c", "#8c4218", "#e0a030"],
  pulizie: ["#4a9a86", "#30705f", "#3a4a60", null], camice: ["#e4eaf2", "#aab4c8", "#4a5878", null], giacca: ["#3a3448", "#262234", "#262234", null], ombra: ["#34384e", "#22253a", "#1e2032", "#2a2e44"],
};
/** Il disegno: dir 0 su, 1 destra, 2 giù, 3 sinistra (specchiata da chi chiama). */
function draw(d: Dress, dir: 0 | 1 | 2, pose: MiniPose, f: number, u: Uniform): Uint32Array {
  const s = new Pix(W, H);
  s.a.fill(EMPTY);
  const { p, dot } = s;
  const [sk, sk1, sk2] = d.skin;
  const [h0, h1] = d.hair;
  const kit = u ? KIT[u] : null;
  const k0: C = kit ? kit[0] : d.cloth[0];
  const k1: C = kit ? kit[1] : d.cloth[1];
  const kh = tone(k0, 0.18);
  const leg: C = kit ? kit[2] : ["#2a3350", "#2c2c38", "#4a3a34", "#3a4a70", "#3c4034", "#23263a"][(d.seed >>> 3) % 6]!;
  const legD = tone(leg, -0.3);
  const shoe = "#14121c";
  const long = u === "camice" || (!u && (d.wear === "C" || d.wear === "L"));
  const skirt = !u && d.girl && d.seed % 3 === 0;
  const moving = pose === "walk" || pose === "run" || pose === "sneak";
  const st = moving ? f & 3 : 0;
  const bob = moving && st % 2 === 1 ? 1 : 0;
  const low = pose === "sneak" ? 2 : 0;
  const y0 = FY - 20 + low + bob; // la cima della testa
  const T = y0 + 9; // le spalle
  const sit = pose === "sleep" ? 3 : 0;
  // --- le gambe
  const L = FY - 5 + sit;
  if (dir === 1) {
    const a = moving ? [2, 0, -2, 0][st]! : 0;
    const lift = moving && st % 2 ? 1 : 0;
    if (skirt) p(CX - 3, L - 2, 6, 3, k1);
    p(CX - 1 - a, L, 3, 4 - lift, legD), p(CX - 1 - a, L + 4 - lift, 4, 1, shoe);
    p(CX - 1 + a, L, 3, 4, leg), p(CX - 1 + a, L + 4, 4, 1, shoe);
  } else {
    const a = moving ? [1, 0, -1, 0][st]! : 0;
    if (skirt) p(CX - 4, L - 2, 8, 3, k1);
    p(CX - 3, L, 3, 4 - Math.max(0, a), leg), p(CX - 3, L + 4 - Math.max(0, a), 3, 1, shoe);
    p(CX + 1, L, 3, 4 - Math.max(0, -a), legD), p(CX + 1, L + 4 - Math.max(0, -a), 3, 1, shoe);
    dot(CX, L, legD);
  }
  // --- il busto
  const B = T + sit;
  const bh = L - B + (long ? 3 : 0);
  const swing = moving ? [1, 0, -1, 0][st]! : 0;
  const hand = u === "pulizie" ? "#e8d048" : sk1;
  if (dir === 1) {
    p(CX - 3, B, 6, bh, k0), p(CX - 3, B, 1, bh, k1), p(CX - 2, B, 4, 1, kh);
    // il braccio di qua
    if (pose === "work") p(CX, B + 2, 5, 2, k1), p(CX + 5, B + 2, 2, 2, hand);
    else if (pose === "phone") p(CX, B + 1, 3, 2, k1), p(CX + 2, B - 3, 2, 4, k1), p(CX + 2, B - 5, 2, 2, hand), p(CX + 3, B - 6, 1, 3, "#1a1c28");
    else if (pose === "hands") p(CX - 1, B - 5, 2, 6, k1), p(CX - 1, B - 7, 2, 2, hand);
    else p(CX - 1 + swing, B + 1, 2, 5, k1), p(CX - 1 + swing * 2, B + 6, 2, 2, hand);
  } else {
    p(CX - 4, B, 8, bh, k0), p(CX - 3, B, 6, 1, kh), p(CX + 3, B + 1, 1, bh - 1, k1);
    const arm = (x: number, up: number) => {
      if (pose === "hands") return p(x, B - 6, 2, 7, k1), p(x, B - 8, 2, 2, hand);
      if (pose === "work") return p(x, B + 1, 2, 4, k1), p(x + (x < CX ? 1 : -1), B + 4, 2, 2, hand);
      if (pose === "phone" && x > CX) return p(x, B - 1, 2, 4, k1), p(x - 1, B - 4, 2, 3, hand), p(x + 1, B - 6, 1, 4, "#1a1c28");
      p(x, B + 1, 2, 5 - up, x < CX ? k0 : k1), p(x, B + 6 - up, 2, 2, hand);
    };
    arm(CX - 6, Math.max(0, swing)), arm(CX + 4, Math.max(0, -swing));
    if (dir === 2) {
      // davanti: bottoni, cravatte, stemmi
      if (u === "guardia" || u === "agente") dot(CX - 3, B + 2, "#ffd76a"), p(CX - 1, B + 1, 1, bh - 1, "#141a30"), p(CX - 4, L - 1, 8, 1, "#12141f"), dot(CX - 1, L - 1, "#d8c070");
      else if (u === "camice") p(CX - 1, B, 2, bh, "#7a9ab8"), p(CX + 1, B + 2, 2, 1, "#c84848");
      else if (u === "giacca") p(CX - 1, B, 2, 4, "#e8e4ea"), p(CX - 1, B + 1, 1, 4, "#b8324a");
      else if (u === "tecnico") p(CX - 3, B, 1, 5, "#f0d060"), p(CX + 2, B, 1, 5, "#f0d060"), p(CX - 4, B + 4, 8, 1, "#e8e2c0");
      else if (u === "pulizie") p(CX - 3, B + 1, 6, 6, tone(k0, 0.3)), p(CX - 2, B + 4, 4, 2, k0);
      else if (u === "ombra") p(CX - 1, B, 1, bh, k1), dot(CX - 2, B, "#8a90b0");
      else if ("TSN".includes(d.wear)) p(CX - 3, B + 3, 6, 1, kh);
      else p(CX - 1, B, 2, bh, mix(k0, "#e8e2d4", 0.6)), p(CX - 1, B, 1, bh, k1);
    } else {
      if (u === "agente" || u === "guardia") p(CX - 3, B + 3, 6, 1, u === "agente" ? "#c8d0e0" : k1), p(CX - 4, L - 1, 8, 1, "#12141f");
      if (u === "ombra" || (!u && d.seed % 4 === 0)) p(CX - 3, B + 1, 6, 6, u ? "#4a4030" : ["#b8442e", "#2e6c8c", "#5a7a34"][d.seed % 3]!), p(CX - 3, B + 1, 6, 1, u ? "#6a5c44" : "#e0d8c8");
    }
  }
  // --- la testa
  const y = y0 + sit;
  const cut = d.cut;
  const bald = cut === "b" || cut === "z";
  const lng = "lwdu".includes(cut);
  const curly = "cu".includes(cut);
  const hair = bald ? sk1 : h0;
  const hairD = bald ? sk2 : h1;
  if (dir === 1) {
    p(CX - 4, y + 1, 8, 7, hair), p(CX - 3, y, 6, 1, hair), p(CX - 4, y + 2, 1, 5, hairD);
    p(CX, y + 3, 4, 5, sk), p(CX - 1, y + 5, 1, 3, sk1), p(CX, y + 8, 3, 1, sk1), dot(CX + 4, y + 5, sk);
    dot(CX + 2, y + 5, "#1a1420"), p(CX - 1, y + 5, 1, 2, sk1);
    if (lng) p(CX - 4, y + 6, 3, 5, hair), p(CX - 4, y + 6, 1, 5, hairD);
    if (d.chin !== "-") p(CX, y + 7, 4, 2, hairD);
    if (d.eyes !== "-") p(CX + 1, y + 5, 3, 1, "#c8d4e8"), dot(CX, y + 5, "#2a2838");
  } else if (dir === 2) {
    p(CX - 4, y + 1, 8, 7, hair), p(CX - 3, y, 6, 1, hair), p(CX - 4, y + 1, 1, 6, hairD), p(CX + 3, y + 1, 1, 6, hairD);
    p(CX - 3, y + 3, 6, 5, sk), p(CX - 2, y + 8, 4, 1, sk1), p(CX + 2, y + 4, 1, 4, sk1);
    if (!bald) p(CX - 3, y + 3, 2, 1, hair), p(CX + 1, y + 3, 2, 1, hair), curly && (dot(CX - 5, y + 3, hair), dot(CX + 4, y + 3, hair), dot(CX - 5, y + 5, hairD), dot(CX + 4, y + 5, hairD));
    if (pose === "sleep") p(CX - 2, y + 6, 1, 1, sk2), p(CX + 1, y + 6, 1, 1, sk2);
    else dot(CX - 2, y + 5, "#1a1420"), dot(CX + 1, y + 5, "#1a1420");
    if (lng) p(CX - 5, y + 4, 2, 6, hair), p(CX + 3, y + 4, 2, 6, hairD);
    if (d.chin !== "-") p(CX - 3, y + 7, 6, 1, hairD), p(CX - 2, y + 8, 4, 1, hairD);
    else dot(CX, y + 7, sk2);
    if (d.eyes !== "-" && pose !== "sleep") p(CX - 3, y + 5, 2, 1, "#c8d4e8"), p(CX + 1, y + 5, 2, 1, "#c8d4e8"), dot(CX - 1, y + 5, "#2a2838"), dot(CX, y + 5, "#2a2838"), dot(CX - 2, y + 5, "#1a1420"), dot(CX + 1, y + 5, "#1a1420");
  } else {
    p(CX - 4, y + 1, 8, 7, hair), p(CX - 3, y, 6, 1, tone(hair, 0.14)), p(CX + 2, y + 1, 2, 7, hairD), p(CX - 2, y + 8, 4, 1, sk1);
    p(CX - 2, y + 2, 2, 1, tone(hair, 0.2));
    if (lng) p(CX - 4, y + 7, 8, 4, hair), p(CX + 2, y + 7, 2, 4, hairD);
    if (curly) dot(CX - 5, y + 3, hair), dot(CX + 4, y + 3, hairD), dot(CX - 5, y + 6, hair), dot(CX + 4, y + 6, hairD);
  }
  // --- il cappello
  const hat = kit?.[3];
  if (hat) {
    const hl = tone(hat, 0.22);
    if (u === "ombra") {
      // il berretto di lana di chi non vuole farsi notare
      p(CX - 4, y, 8, 3, hat), p(CX - 3, y - 1, 6, 1, hl), p(CX - 4, y + 2, 8, 1, tone(hat, -0.25));
    } else {
      p(CX - 4, y - 1, 8, 3, hat), p(CX - 3, y - 2, 6, 1, hl), p(CX - 4, y + 1, 8, 1, u === "tecnico" ? "#c07820" : "#12162a");
      if (dir === 2) p(CX - 3, y + 2, 6, 1, u === "tecnico" ? "#f0c050" : "#0e1020"), u !== "tecnico" && dot(CX - 1, y, "#ffd76a"), u !== "tecnico" && dot(CX, y, "#ffd76a");
      if (dir === 1) p(CX + 3, y + 1, 3, 1, u === "tecnico" ? "#f0c050" : "#0e1020");
    }
  }
  return s.a;
}

const memo = new Map<string, Uint32Array>();
export type Mini = { who?: Face | null; seed?: number; a: number; pose: MiniPose; frame: number; suit: Uniform; dim?: number };
/** Da un angolo, una delle quattro direzioni: 0 su, 1 destra, 2 giù, 3 sinistra. */
export const facing = (a: number): 0 | 1 | 2 | 3 => {
  const c = Math.cos(a);
  const n = Math.sin(a);
  return Math.abs(c) > Math.abs(n) * 1.05 ? (c > 0 ? 1 : 3) : n < 0 ? 0 : 2;
};
/** Disegna una persona con i piedi in (x, y). z è la riga a cui poggia, nella stessa misura di s.z. */
export function mini(s: Pix, x: number, y: number, z: number, o: Mini) {
  const f4 = facing(o.a);
  const dir = (f4 === 3 ? 1 : f4) as 0 | 1 | 2;
  const flip = f4 === 3;
  const fr = o.frame & 3;
  const key = `${o.who?.id ?? `?${o.seed ?? 0}`}|${dir}|${o.pose}|${fr}|${o.suit ?? ""}`;
  let a = memo.get(key);
  if (!a) {
    if (memo.size > 700) memo.clear();
    memo.set(key, (a = draw(dressOf(o.who ? { face: o.who } : null, o.seed ?? 0), dir, o.pose, fr, o.suit)));
  }
  const X0 = Math.round(x) - (flip ? W - 1 - CX : CX);
  const Y0 = Math.round(y) - FY;
  const li = Math.max(0, Math.min(s.h - 1, Math.round(y) - 6)) * s.w + Math.max(0, Math.min(s.w - 1, Math.round(x)));
  const lit = (v: number) => Math.max(0.5, Math.min(1.1, 0.3 + v * 0.78)) - (o.dim ?? 0);
  const r = lit(s.lr[li]!);
  const g = lit(s.lg[li]!);
  const b = lit(s.lb[li]!);
  const cl = (v: number) => (v > 255 ? 255 : v < 0 ? 0 : v);
  const pt = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= H ? EMPTY : a![j * W + i]!);
  for (let j = -1; j <= H; j += 1)
    for (let i = -1; i <= W; i += 1) {
      const X = X0 + (flip ? W - 1 - i : i);
      const Y = Y0 + j;
      if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) continue;
      const q = Y * s.w + X;
      if (s.z[q]! > z) continue;
      const c = pt(i, j);
      if (c !== EMPTY) s.out[q] = snap(cl((c >> 16) * r), cl(((c >> 8) & 255) * g), cl((c & 255) * b));
      else if (pt(i - 1, j) !== EMPTY || pt(i + 1, j) !== EMPTY || pt(i, j - 1) !== EMPTY || pt(i, j + 1) !== EMPTY) { const v = s.out[q]!; s.out[q] = snap((v >> 16) * 0.32, ((v >> 8) & 255) * 0.32, (v & 255) * 0.4 + 4); }
    }
}
/** Un cane da guardia, visto dall'alto: di lato quasi sempre, di muso o di coda quando va su o giù. */
export function hound(s: Pix, x: number, y: number, z: number, a: number, frame: number, calm: boolean) {
  const f4 = facing(a);
  const c = "#6a4a30";
  const d = "#33241c";
  const lite = "#b08050";
  const f = frame & 3;
  const put = (i: number, j: number, w: number, h: number, q: C) => {
    for (let jj = 0; jj < h; jj += 1) for (let ii = 0; ii < w; ii += 1) {
      const X = Math.round(x) + (f4 === 3 ? -(i + ii) : i + ii);
      const Y = Math.round(y) + j + jj;
      if (X >= 0 && Y >= 0 && X < s.w && Y < s.h && s.z[Y * s.w + X]! <= z) s.dot(X, Y, q);
    }
  };
  if (f4 === 1 || f4 === 3) {
    put(-6, -10, 11, 6, d), put(-5, -9, 9, 4, c), put(-5, -9, 9, 1, lite);
    put(4, -13, 6, 6, d), put(4, -12, 5, 4, c), put(8, -10, 3, 2, lite), put(10, -10, 1, 1, "#0e0c12"), put(7, -11, 1, 1, "#0e0c12"), put(4, -14, 2, 2, d), put(4, -8, 2, 1, "#d8324a");
    put(-8, -11 + (f % 2), 3, 1, d);
    for (const [i, k] of [[-5, 0], [-2, 1], [2, 1], [4, 0]] as const) put(i + ((f + k * 2) % 4 === 1 ? 1 : 0), -4, 2, 4, k ? d : c);
  } else {
    const up = f4 === 0;
    put(-3, -10, 7, 8, d), put(-2, -9, 5, 7, c), put(-1, -9, 2, 6, lite);
    if (up) put(-2, -14, 5, 5, d), put(-1, -13, 3, 3, c), put(-3, -14, 1, 2, d), put(3, -14, 1, 2, d), put(0, -3 + (f % 2), 1, 3, d);
    else put(-3, -9, 7, 7, d), put(-2, -8, 5, 5, c), put(-1, -4, 3, 2, lite), put(0, -4, 1, 1, "#0e0c12"), put(-2, -6, 1, 1, "#0e0c12"), put(2, -6, 1, 1, "#0e0c12"), put(-3, -10, 1, 2, d), put(3, -10, 1, 2, d);
    put(-3, -2, 2, 2 + (f % 2), d), put(2, -2, 2, 3 - (f % 2), d);
  }
  if (calm) put(-1, -18, 2, 1, "#ff7090"), put(2, -18, 2, 1, "#ff7090"), put(-1, -17, 5, 1, "#ff7090"), put(0, -16, 3, 1, "#ff7090"), put(1, -15, 1, 1, "#ff7090");
}
/** Il seme di chi gioca, uguale a quello delle altre scene. */
export const seedOf = (look: number) => 2000 + look * 7;
export const tint = (id: string) => hash(id);
