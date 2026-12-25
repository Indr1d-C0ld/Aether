// La sagoma di una persona per strada, disegnata punto per punto: ventisette di altezza, di tre quarti verso destra.
// Pettinatura, barba, occhiali, cappello, età e vestito vengono dal ritratto; il mestiere può mettere una divisa sopra.
import { Pix, mix, tone, type C } from "./pix.ts";

export const EMPTY = 0xff000000;
export const SW = 30;
export const SH = 44;
/** Dove stanno i piedi nel foglietto, e la colonna che finisce sotto il punto chiesto. */
export const FOOT = 42;
export const MID = 13;
export type Pose = "walk" | "stand" | "phone" | "read" | "cup" | "sit" | "type" | "run" | "camera" | "chair" | "talk" | "carry" | "guitar" | "push" | "ride" | "sweep" | "brush";
/** Gli abiti di chi si difende in tribunale. */
export type Suit = "grigio" | "felpa" | "papillon" | "maglione" | "spilla" | "gessato";
const SUIT_K: Record<Suit, [string, C]> = { grigio: ["G", "#6c7488"], felpa: ["H", "#3f6fb0"], papillon: ["G", "#2c5c58"], maglione: ["N", "#b8503c"], spilla: ["G", "#7a5a34"], gessato: ["G", "#262c4c"] };
export type Kit = { hat?: "cap" | "helmet" | "cook" | "guard" | "wool" | "moto" | "feltro" | null; coat?: "camice" | "gilet" | "divisa" | "tuta" | "toga" | "grembiule" | "giacca" | "trench" | Suit | null; umbrella?: C | null; bag?: C | null; phones?: boolean };
/** Le lettere sono quelle di scripts/faces/hints.py. */
export type Dress = { skin: [C, C, C]; hair: [C, C]; cloth: [C, C]; seed: number; girl: boolean; cut: string; wear: string; chin: string; eyes: string; top: string; mark: string; age: string };

const LEGS = ["#2a3350", "#2c2c38", "#4a3a34", "#3a4a70", "#3c4034", "#23263a", "#6a5a4c", "#4a5a86"];
const SHOES: [C, C][] = [["#1a1620", "#0c0a10"], ["#4a2e24", "#241410"], ["#d8dce8", "#8a90a8"], ["#24202c", "#c8ccd8"], ["#8c2c38", "#e0e4ee"], ["#2c4a7c", "#d8dce8"]];
const TEES = ["#dfe4ee", "#c8b89c", "#2a2c3c", "#8c3440", "#3c6c78", "#d8a83c"];
const PACKS = ["#b8442e", "#2e6c8c", "#5a7a34", "#8a3c78", "#c8902c"];
// passo per passo: [ginocchio, piede, alzata] della gamba davanti; quella dietro è mezzo giro più in là
const STEP: [number, number, number][] = [[2, 4, 0], [1, 2, 0], [0, 0, 0], [-1, -2, 0], [-1, -4, 1], [1, -2, 3], [2, 1, 2], [3, 3, 1]];
const RUN: [number, number, number][] = [[3, 4, 0], [1, 1, 0], [-1, -3, 1], [-2, -6, 3], [0, -4, 5], [3, -1, 5], [4, 2, 3], [4, 5, 1]];
const BUSY = new Set<Pose>(["phone", "read", "cup", "type", "camera", "talk", "carry", "guitar", "push", "ride", "sweep", "brush"]);

export function paint(d: Dress, pose: Pose, frame: number, kit: Kit): Uint32Array {
  const s = new Pix(SW, SH);
  s.a.fill(EMPTY);
  const { p, dot } = s;
  const X = 9; // il corpo comincia qui
  const [sk, sk1, sk2] = d.skin;
  const [h0, h1] = d.hair;
  const hh = tone(h0, 0.22);
  const z = d.seed;
  const { girl } = d;

  // --- che cosa indossa
  const suit = kit.coat && Object.hasOwn(SUIT_K, kit.coat) ? (kit.coat as Suit) : null;
  const wear = suit ? SUIT_K[suit][0] : kit.coat ? { camice: "L", gilet: "S", divisa: "U", tuta: "J", toga: "R", grembiule: "S", giacca: "G", trench: "C" }[kit.coat as "toga"] : d.wear;
  const white = wear === "L";
  const k0: C = suit ? SUIT_K[suit][1] : kit.coat === "divisa" ? "#2c4470" : kit.coat === "tuta" ? "#c8641e" : kit.coat === "toga" ? "#22202c" : kit.coat === "giacca" ? "#5a1c30" : kit.coat === "trench" ? "#a89a7c" : white ? "#dfe6f0" : d.cloth[0];
  const k1: C = kit.coat || white ? tone(k0, -0.24) : d.cloth[1];
  const kd = white ? mix("#8c98b8", k0, 0.25) : mix(tone(k0, -0.36), k1, 0.25);
  const km = tone(k0, white ? -0.1 : -0.14);
  const kh = white ? "#ffffff" : tone(k0, 0.2);
  const skirt = girl && !kit.coat && z % 3 === 0 && "TSNG".includes(wear);
  const tights = skirt && (wear === "N" || wear === "G" || z % 2 === 0);
  const leg: C = wear === "J" ? tone(k0, -0.12) : wear === "U" ? "#22304e" : wear === "G" ? tone(k0, -0.16) : wear === "R" ? "#1a1824" : LEGS[(z >>> 3) % LEGS.length]!;
  const under: C = TEES[(z >>> 6) % TEES.length]!; // la maglia sotto la giacca aperta
  const [shoe, sole] = wear === "G" || wear === "U" || wear === "R" ? SHOES[0]! : SHOES[(z >>> 5) % SHOES.length]!;
  
  // --- come sta
  const low = pose === "type" || pose === "chair"; // su una sedia: il sedile è alto sei
  const sit = pose === "sit" || low;
  const walk = pose === "walk" || pose === "run" || pose === "push";
  const T = pose === "run" ? RUN : STEP;
  const long = (wear === "L" || wear === "C" || wear === "R") && !sit; // seduti, il cappotto si raccoglie in grembo
  const old = d.age === "v";
  const top = FOOT - 27 + (low ? 4 : sit ? 6 : walk && frame % 4 === 0 ? 1 : 0);
  const lean = pose === "run" ? 1 : 0;
  const wide = !girl && (z >>> 9) % 4 === 0 ? 1 : 0;
  const free = !BUSY.has(pose) && !kit.umbrella;

  // --- zaino: sta dietro a tutto
  const pack = d.age === "g" && !kit.coat && !kit.bag && !sit && (z >>> 4) % 3 === 0 ? PACKS[(z >>> 7) % PACKS.length]! : null;
  if (pack) {
    const y = top + 9;
    p(X - 4 + lean, y + 1, 5, 9, pack), p(X - 3 + lean, y, 4, 1, tone(pack, 0.2)), p(X - 4 + lean, y + 1, 1, 9, tone(pack, -0.3)), p(X - 4 + lean, y + 6, 4, 3, tone(pack, -0.16)), p(X - 3 + lean, y + 6, 2, 1, tone(pack, 0.24)), dot(X - 2 + lean, y + 3, "#e8ecf4");
  }

  // --- gambe
  const legAt = (q: [number, number, number], far: boolean) => {
    const c: C = skirt ? (tights ? (far ? "#1c1826" : "#2c2638") : far ? sk2 : sk1) : far ? tone(leg, -0.34) : leg;
    const hy = top + 17;
    const n = FOOT - 2 - q[2] - hy;
    const ox = X + 3 + (far ? 1 : 0);
    for (let i = 0; i <= n; i += 1) {
      const u = i / Math.max(1, n);
      const x = u < 0.5 ? q[0] * u * 2 : q[0] + (q[1] - q[0]) * (u - 0.5) * 2;
      const w = skirt ? 2 : i > n * 0.66 ? 2 + (wide && !far ? 1 : 0) : 3;
      p(ox + Math.round(x), hy + i, w, 1, c);
      if (far || skirt) continue;
      dot(ox + Math.round(x), hy + i, tone(leg, -0.22)); // dietro in ombra, davanti la piega dei pantaloni
      if (i > 0 && i < n * 0.62) dot(ox + Math.round(x) + w - 1, hy + i, tone(leg, 0.14));
    }
    if (!skirt && !far) p(ox + Math.round(q[1]), FOOT - 3 - q[2], 3, 1, tone(leg, -0.3)); // l'orlo
    const fx = ox + Math.round(q[1]);
    const k = far ? -0.3 : 0;
    p(fx, FOOT - 1 - q[2], 5 - (girl ? 1 : 0), 1, tone(sole, k));
    p(fx, FOOT - 2 - q[2], 4 - (girl ? 1 : 0), 1, tone(shoe, k + 0.1)), dot(fx, FOOT - 2 - q[2], tone(shoe, k - 0.1));
    if (skirt && (z >>> 8) % 2 === 0) p(fx, FOOT - 6 - q[2], 2, 4, tone(shoe, k)); // stivali
  };
  if (sit) {
    const y = top + 17;
    const c: C = skirt ? (tights ? "#2c2638" : sk1) : leg;
    p(X + 4, y, 7, 3, skirt ? k0 : leg), p(X + 4, y, 7, 1, skirt ? kh : tone(leg, 0.14)), p(X + 4, y + 2, 6, 1, skirt ? kd : tone(leg, -0.3));
    p(X + 8, y + 3, 3, FOOT - y - 5, c), p(X + 8, y + 3, 1, FOOT - y - 5, tone(c, -0.24)), p(X + 8, FOOT - 2, 4, 1, shoe), p(X + 8, FOOT - 1, 5, 1, sole);
  } else if (pose === "ride") {
    // in sella: il ginocchio sale e scende con il pedale
    const ped = (k: number, c: C, sh: C) => {
      const a = ((frame + k) / 8) * 6.2832;
      const fx = X + 8 + Math.round(Math.cos(a) * 2);
      const fy = FOOT - 4 + Math.round(Math.sin(a) * 2);
      const kx = X + 10;
      const ky = Math.round((top + 17 + fy) / 2) - 1;
      s.line(X + 3, top + 17, kx - 2, ky, c, 3), s.line(kx - 1, ky, fx, fy - 1, c, 2), p(fx, fy, 4, 2, sh);
    };
    ped(4, tone(leg, -0.34), tone(shoe, -0.3)), ped(0, leg, shoe);
  } else if (walk) legAt(T[(frame + 4) % 8]!, true), legAt(T[frame % 8]!, false);
  else legAt([0, 1, 0], true), legAt([0, -1, 0], false);

  // --- braccia: spalla, gomito, mano
  const bare = wear === "T" ? 0.42 : wear === "S" && !kit.coat && (z >>> 10) % 2 === 0 ? 0.6 : 1; // fin dove arriva la manica
  const sy = top + 10;
  const arm = (x: number, y: number, ex: number, ey: number, hx: number, hy: number, far = false) => {
    const n1 = Math.max(1, Math.abs(ey), Math.abs(ex));
    const n2 = Math.max(1, Math.abs(hy - ey), Math.abs(hx - ex));
    const n = n1 + n2;
    const c = far ? kd : km;
    for (let i = 0; i < n; i += 1) {
      const a = i < n1 ? i / n1 : (i - n1) / n2;
      const u = X + x + Math.round(i < n1 ? ex * a : ex + (hx - ex) * a);
      const v = y + Math.round(i < n1 ? ey * a : ey + (hy - ey) * a);
      const on = i / n < bare;
      p(u, v, 2, 1, on ? c : far ? sk2 : sk1);
      if (!far) dot(u, v, on ? kd : sk2), on && i < n1 && dot(u + 1, v, k0);
    }
    if (bare === 1 && !far) p(X + x + hx, y + hy - 1, 2, 1, white ? "#aab4cc" : kd); // il polsino
    p(X + x + hx, y + hy, 2, 2, far ? sk2 : sk1), far || dot(X + x + hx + 1, y + hy, sk);
  };
  const sw = walk ? Math.round(-T[frame % 8]![1] * (pose === "run" ? 0.7 : 0.62)) : 0;
  const cane = old && free && !sit && pose !== "run" && z % 3 === 0;
  if (free && !sit) {
    if (pose === "run") arm(6 + lean, sy + 1, -sw > 0 ? 1 : -1, 3, -sw > 0 ? 4 : -2, 3, true);
    else if (cane) arm(6, sy + 1, 2, 3, 5, 5, true), p(X + 12, sy + 6, 1, FOOT - sy - 7, "#6a4426"), p(X + 11, sy + 5, 2, 1, "#a87444");
    else arm(6 + lean, sy + 1, Math.round(-sw * 0.3), 3, -sw, 7, true);
  }

  // --- busto, riga per riga
  const bt = top + 9;
  const bh = long ? 14 : wear === "G" ? 10 : 9;
  const row = (i: number): [number, number] => {
    if (i === 0) return [1 - wide, 7 + wide];
    if (i > 9) return [-(i > 11 ? 1 : 0) * (wear === "L" ? 0 : 1), 9 + (i > 11 ? 1 : 0)];
    if (!girl) return [-wide, 9 + wide];
    return i < 2 ? [0, 8] : i < 4 ? [0, 9] : i < 7 ? [1, 7] : [0, 9];
  };
  for (let i = 0; i < bh; i += 1) {
    const [a, w] = row(i);
    const y = bt + i;
    p(X + a + lean, y, w, 1, k0), dot(X + a + lean, y, kd), dot(X + a + 1 + lean, y, km);
    if (i > 0 && i < 6) dot(X + a + w - 2 + lean, y, kh);
    if (i > 6) dot(X + a + w - 1 + lean, y, km);
  }
  const L = X + lean;
  p(L + 3, bt, 4, 1, kh); // la luce sulle spalle
  if (!long && wear !== "G") p(L + 1, bt + 8, 7, 1, kd);
  dot(L + 3, bt + 5, km), dot(L + 4, bt + 6, km); // una piega
  if (wear === "T") {
    p(L + 4, bt, 3, 1, sk1), p(L + 4, bt + 1, 2, 1, tone(k0, 0.1));
    const v = (z >>> 11) % 4;
    if (v === 0) for (const i of [2, 4, 6]) p(L + 1, bt + i, 7, 1, k1);
    else if (v === 1) p(L + 4, bt + 3, 3, 3, tone(k0, 0.42)), dot(L + 5, bt + 4, k1);
    else if (v === 2) p(L + 1, bt + 5, 7, 3, k1);
  } else if (wear === "N") {
    p(L + 2, bt - 1, 5, 2, k0), p(L + 2, bt - 1, 1, 2, kd), p(L + 5, bt - 1, 2, 1, kh), p(L + 2, bt + 1, 5, 1, kd);
    for (let i = 1; i < 8; i += 2) dot(L + i, bt + 7, km), dot(L + i + 1, bt + 8, km);
  } else if (wear === "G") {
    const tie: C = girl ? under : ["#b02c3c", "#2c5ca8", "#c89a2c", "#3c7c5c"][(z >>> 12) % 4]!;
    p(L + 4, bt, 4, 1, "#e8ecf4"), p(L + 5, bt + 1, 3, 2, "#e8ecf4"), p(L + 6, bt + 3, 1, 2, "#c8d0e0");
    if (girl) p(L + 5, bt + 1, 2, 3, under), dot(L + 5, bt, sk1), dot(L + 6, bt, sk1);
    else p(L + 6, bt, 1, 5, tie), dot(L + 6, bt, tone(tie, 0.3));
    s.line(L + 4, bt + 1, L + 5, bt + 5, kh), dot(L + 3, bt + 1, kd), p(L + 7, bt + 3, 1, 3, kd), p(L + 6, bt + 5, 1, 5, kd), dot(L + 7, bt + 6, "#e8d8a0"), p(L + 1, bt + 6, 2, 1, kd), dot(L + 2, bt + 2, "#e8ecf4");
  } else if (white) {
    p(L + 5, bt, 3, 1, under), p(L + 6, bt + 1, 2, 6, under), long && p(L + 7, bt + 7, 1, 7, leg), p(L + 6, bt + 7, 1, long ? 7 : 2, kd), dot(L + 6, bt + 3, tone(under, -0.25));
    s.line(L + 4, bt, L + 5, bt + 3, kd), p(L + 5, bt + 4, 1, long ? 9 : 5, kh), p(L + 1, bt + 7, 3, 1, kd), long && p(L + 1, bt + 8, 3, 3, km), dot(L + 3, bt + 2, "#3c7cd0"), dot(L + 3, bt + 3, "#8c98b8"), long && p(L, bt + 13, 6, 1, kd);
  } else if (wear === "D") {
    p(L + 5, bt, 2, 1, sk1), p(L + 5, bt + 1, 2, 7, under), p(L + 5, bt + 1, 1, 7, tone(under, -0.2));
    p(L + 4, bt, 1, 8, kd), p(L + 3, bt, 1, 3, kh), p(L + 7, bt, 1, 8, k0), p(L + 7, bt, 1, 2, kh), p(L + 1, bt + 8, 3, 1, kd), p(L + 7, bt + 8, 1, 1, kd), p(L + 5, bt + 8, 2, 1, leg);
    p(L + 1, bt + 4, 3, 1, kd), dot(L + 2, bt + 4, "#d8c890"), dot(L + 4, bt + 6, "#e8ecf4");
  } else if (wear === "C") {
    p(L + 1, bt - 1, 3, 2, kd), p(L + 2, bt - 1, 1, 1, kh), p(L + 5, bt, 2, 1, under), p(L + 6, bt + 1, 1, long ? 13 : 7, kd);
    p(L, bt + 7, 9, 1, tone(k0, -0.46)), dot(L + 6, bt + 7, "#d8c890"), dot(L + 7, bt + 3, "#e8d8a0"), dot(L + 7, bt + 5, "#e8d8a0"), long && (dot(L + 7, bt + 9, "#e8d8a0"), p(L + 1, bt + 10, 3, 1, kd), p(L, bt + 13, 9, 1, kd));
  } else if (wear === "H") {
    p(L - 1, bt - 1, 4, 3, kd), p(L, bt - 1, 3, 1, k0), p(L + 1, bt, 2, 1, km), dot(L - 1, bt - 1, km);
    p(L + 4, bt + 5, 4, 3, km), p(L + 4, bt + 5, 4, 1, kd), dot(L + 4, bt + 6, kd), dot(L + 5, bt + 1, "#e8ecf4"), dot(L + 5, bt + 2, "#e8ecf4"), dot(L + 7, bt + 1, "#e8ecf4"), dot(L + 5, bt, sk1);
    if (z % 4 === 1) p(L + 3, bt + 3, 4, 1, k1);
  } else if (wear === "S") {
    p(L + 4, bt, 4, 1, tone(k0, 0.34)), dot(L + 5, bt, sk1), p(L + 6, bt + 1, 1, 7, km);
    for (const i of [2, 4, 6]) dot(L + 6, bt + i, tone(k0, 0.45));
    if (!skirt) p(L, bt + 8, 9, 1, "#2a1c18"), dot(L + 6, bt + 8, "#d8c060");
    p(L + 2, bt + 3, 2, 1, kd);
    if ((z >>> 11) % 3 === 0 && !kit.coat) for (let i = 1; i < 8; i += 1) for (let j = i % 2; j < 7; j += 2) dot(L + 1 + j, bt + i, i % 4 < 2 ? km : k1);
  }
  if (kit.coat === "divisa") p(L + 4, bt, 4, 1, "#6a86b8"), p(L + 6, bt + 1, 1, 6, "#15182c"), p(L + 7, bt + 2, 1, 2, "#ffd23d"), p(L + 1, bt, 2, 1, "#ffd23d"), p(L, bt + 8, 9, 1, "#15121c"), dot(L + 6, bt + 8, "#ffd23d"), p(L, bt + 8, 2, 2, "#15121c"), p(L + 2, bt + 3, 2, 1, "#1c2c4c");
  if (kit.coat === "tuta") p(L + 6, bt, 1, 9, kd), dot(L + 6, bt + 3, "#e8ecf4"), p(L + 3, bt + 2, 2, 2, "#ffd23d"), p(L, bt + 8, 9, 1, kd), p(L, bt + 5, 9, 1, "#e8e0a0");
  if (kit.coat === "toga") p(L + 5, bt - 1, 3, 3, "#e8ecf4"), p(L + 5, bt + 2, 2, 2, "#e8ecf4"), dot(L + 6, bt, "#a8b0c8"), p(L + 1, bt, 1, 5, "#8c2c38"), p(L + 4, bt + 4, 1, long ? 9 : 4, "#0f0d16");
  if (kit.coat === "gilet") p(L, bt + 1, 9, 8, "#ffa01e"), p(L + 1, bt, 6, 1, "#ffa01e"), p(L, bt + 3, 9, 1, "#e8f4a0"), p(L, bt + 6, 9, 1, "#e8f4a0"), p(L, bt + 1, 1, 8, "#b85c10"), p(L + 6, bt + 1, 1, 8, "#b85c10"), p(L + 2, bt, 1, 9, "#f4f8c8");
  if (kit.coat === "grembiule") p(L + 3, bt + 2, 6, sit ? 7 : 12, "#e8ecf4"), p(L + 3, bt + 2, 1, sit ? 7 : 12, "#a8b0c8"), p(L + 6, bt, 1, 2, "#e8ecf4"), sit || (p(L + 4, bt + 7, 4, 1, "#a8b0c8"), p(L + 4, bt + 8, 4, 2, "#d0d6e4")), p(L, bt + 6, 3, 1, "#e8ecf4");
  if (suit === "grigio") p(L + 6, bt, 1, 5, "#3c5c94"), dot(L + 6, bt, "#6a8cc8"), p(L + 1, bt + 3, 2, 1, "#e8ecf4");
  if (suit === "felpa") p(L + 1, bt + 3, 6, 1, "#e8ecf4"), p(L + 1, bt + 4, 6, 1, "#ffd23d");
  if (suit === "papillon") p(L + 5, bt + 1, 3, 5, "#e8ecf4"), p(L + 4, bt, 4, 2, "#e0405c"), dot(L + 6, bt, "#ffffff"), dot(L + 4, bt + 1, "#ffffff"), dot(L + 6, bt + 1, "#8c1c34"), dot(L + 6, bt + 3, "#8c98b8"), dot(L + 6, bt + 5, "#8c98b8");
  if (suit === "maglione") { p(L, bt + 2, 9, 1, "#f0e0c0"), p(L, bt + 5, 9, 1, "#f0e0c0"); for (let i = 0; i < 9; i += 1) dot(L + i, bt + 3 + (i % 2), "#f0e0c0"), i % 3 === 1 && dot(L + i, bt + 6, "#ffd23d"); }
  if (suit === "spilla") p(L + 6, bt, 1, 5, "#dfe4ee"), p(L + 2, bt + 1, 2, 2, "#ff4a5c"), dot(L + 2, bt + 1, "#ffd0d4"), p(L + 1, bt + 7, 2, 2, "#4c3820");
  if (suit === "gessato") { for (const i of [0, 2, 4, 8]) p(L + i, bt + 1, 1, 8, "#7c86b4"); p(L + 6, bt, 1, 5, "#c83048"), dot(L + 6, bt, "#ff8090"), dot(L + 1, bt + 2, "#ffffff"); }
  if (skirt) {
    const g0: C = wear === "G" ? k0 : z % 2 ? k1 : tone(leg, 0.1);
    for (let i = 0; i < (sit ? 1 : 6); i += 1) { const a = -(i >> 2); p(L + a, bt + 8 + i, 9 - a * 2, 1, i === 5 ? tone(g0, -0.3) : g0), dot(L + a, bt + 8 + i, tone(g0, -0.34)), dot(L + 3 + ((i + frame) % 2), bt + 8 + i, tone(g0, -0.2)), i > 0 && dot(L + 7, bt + 8 + i, tone(g0, 0.2)); }
    p(L, bt + 8, 9, 1, tone(g0, -0.4));
  }
  if (pack) p(L + 2, bt, 1, 7, tone(pack, -0.12)), dot(L + 2, bt + 7, tone(pack, -0.4));

  // --- borsa a tracolla
  if (kit.bag) { const b = kit.bag; s.line(X, bt + 6, X + 6, bt, tone(b, -0.3)), p(X - 3, bt + 7, 5, 6, b), p(X - 3, bt + 7, 5, 3, tone(b, 0.16)), p(X - 3, bt + 9, 5, 1, tone(b, -0.25)), dot(X - 1, bt + 9, "#e8d060"), p(X - 3, bt + 12, 5, 1, tone(b, -0.35)), p(X - 3, bt + 7, 1, 6, tone(b, -0.2)); }

  // --- testa
  const hx = X + 1 + lean + (old ? 1 : 0);
  const hy = top + (old ? 1 : 0);
  const cap = kit.hat ?? (d.top === "c" ? "cap" : d.top === "w" || d.top === "W" ? "wool" : null);
  const P = (x: number, y: number, w: number, h: number, c: C) => p(hx + x, hy + y, w, h, c);
  const D = (x: number, y: number, c: C) => dot(hx + x, hy + y, c);
  const cut = d.cut;
  if (wear !== "N" || kit.coat) P(2, 8, 4, 2, sk2), P(4, 8, 2, 1, sk1); // collo
  // i capelli che stanno dietro la testa
  if (cut === "l") P(-1, 2, 4, 11, h1), P(0, 2, 2, 11, h0), P(0, 4, 1, 6, hh), D(2, 12, h0), D(-1, 12, EMPTY);
  if (cut === "w") for (let i = 0; i < 11; i += 1) P(-1 - (i % 4 === 1 || i % 4 === 2 ? 1 : 0), 2 + i, 4, 1, i % 4 === 0 ? h1 : h0), i % 4 === 2 && D(0, 2 + i, hh);
  if (cut === "r") for (let k = 0; k < 4; k += 1) for (let i = 0; i < 10 - (k === 3 ? 3 : k % 2); i += 1) D(k - 1, 2 + i, (i + k) % 3 === 0 ? h1 : k % 2 ? h0 : tone(h0, -0.12));
  if (cut === "t") P(-2, 3, 2, 2, h0), D(-1, 3, girl ? ["#ff5c9c", "#5cd8ff", "#ffd23d"][z % 3]! : "#1c1824"), P(-3, 5, 2, 5, h0), P(-3, 5, 1, 6, h1), D(-2, 6, hh), D(-2, 10, h1);
  // il volto
  P(1, 2, 7, 5, sk), P(2, 7, 5, 1, sk1), P(1, 3, 1, 4, sk1), P(4, 2, 3, 1, mix(sk, "#ffffff", 0.16));
  D(1, 4, sk2), D(1, 5, sk2), D(2, 6, sk1), D(8, 5, sk1), D(6, 5, sk1), P(3, 7, 3, 1, sk2), D(7, 6, sk1); // orecchio, naso, mento
  const brow = d.chin !== "-" || !girl ? (cut === "b" ? mix(h1, sk2, 0.4) : mix(h1, sk2, 0.2)) : mix(h1, sk1, 0.35);
  P(3, 3, 2, 1, brow), P(6, 3, 2, 1, brow);
  D(4, 4, "#120e18"), D(7, 4, "#120e18"), D(3, 4, mix(sk, "#ffffff", 0.45)), D(6, 4, mix(sk, "#ffffff", 0.45));
  P(5, 6, 2, 1, girl ? mix("#c03850", sk2, 0.3) : tone(sk2, -0.18));
  // la barba
  const b0 = d.chin === "-" ? sk2 : h0;
  if (d.chin === "s") P(2, 6, 2, 1, mix(h1, sk1, 0.55)), P(2, 7, 5, 1, mix(h1, sk2, 0.5)), D(7, 6, mix(h1, sk1, 0.55)), P(4, 5, 1, 1, mix(sk1, h1, 0.12));
  if (d.chin === "f" || d.chin === "x") P(1, 5, 1, 2, h1), P(2, 6, 2, 2, b0), P(4, 7, 4, 1, b0), D(7, 6, b0), P(5, 5, 3, 1, h1), P(3, 8, 4, 1, h1), D(3, 7, hh);
  if (d.chin === "x") P(3, 8, 5, 3, b0), P(3, 8, 1, 3, h1), P(4, 11, 3, 2, b0), D(5, 13, h1), D(6, 9, hh), D(5, 10, hh);
  if (d.chin === "g") P(5, 5, 3, 1, h1), P(5, 7, 2, 1, b0), D(5, 8, h1), D(6, 8, b0), D(4, 6, h1), D(7, 6, h1);
  if (d.chin === "m") P(4, 5, 4, 1, b0), D(4, 6, h1), D(8, 5, sk1);
  // --- i capelli
  const crown = (lift = 0) => { P(2, -lift, 5, 1, h0), P(1, 0, 6, 1, h0), P(0, 1, 8, 1, h0), P(0, 2, 3, 1, h0), P(0, 3, 1, 2, h0), D(0, 5, h1), P(3, -lift, 3, 1, hh), P(3, 1, 3, 1, tone(h0, 0.12)), P(0, 2, 1, 2, h1); };
  if (cut === "b" || cut === "z") {
    const c = cut === "z" ? mix(h0, sk1, 0.36) : sk;
    P(2, 0, 5, 1, c), P(1, 1, 7, 1, c), P(1, 2, 2, 1, cut === "z" ? c : sk1), P(0, 2, 1, 3, cut === "z" ? tone(c, -0.2) : sk2), P(3, cut === "z" ? 0 : 1, 3, 1, cut === "z" ? tone(c, 0.12) : mix(sk, "#ffffff", 0.35));
    if (cut === "z") D(1, 3, c), D(0, 5, sk2);
    else if (d.age !== "g" && z % 2) P(0, 3, 1, 3, h0), D(1, 3, h1), D(0, 5, h1);
  } else if (cut === "s") {
    crown();
    const v = z % 5;
    if (v === 0) P(4, -1, 4, 1, h0), D(7, 0, h0), P(5, -1, 2, 1, hh), P(1, 3, 1, 1, h1); // il ciuffo in su
    else if (v === 1) P(3, 2, 5, 1, h0), D(6, 2, h1), P(1, 3, 1, 1, h1); // la frangia
    else if (v === 2) D(1, -1, h0), D(3, -1, hh), D(5, -1, h0), D(7, 0, h0), D(0, 0, h1), P(3, 2, 2, 1, h0); // spettinati
    else if (v === 3) s.line(hx + 2, hy + 1, hx + 6, hy, h1), P(5, 1, 3, 1, h0), P(1, 3, 1, 2, h1); // la riga da una parte
    else P(0, 0, 2, 1, h1), P(1, 3, 1, 1, h1), P(4, 0, 3, 1, hh);
    if (girl) P(1, 3, 1, 3, h0), P(4, 2, 4, 1, h0), D(7, 3, h0), D(0, 6, h1);
  } else if (cut === "c") {
    for (let j = -2; j < (girl ? 7 : 5); j += 1) {
      const [a, w] = j === -2 ? [1, 6] : j === -1 ? [0, 8] : j < 2 ? [-1, 10] : j === 2 ? [-1, 4] : [-1 - (girl ? 1 : 0), 2 + (girl ? 1 : 0)];
      for (let i = a; i < a + w; i += 1) { const q = (i * 7 + j * 5 + z) % 6; D(i, j, q === 0 ? h1 : q === 3 && j < 2 ? hh : h0); }
    }
    if (girl) D(8, 2, h0), D(8, 3, h1), D(8, 4, h0), D(8, 5, h1);
    else D(7, 2, h1);
  } else if (cut === "m" || cut === "l" || cut === "w" || cut === "r") {
    crown();
    P(-1, 2, 1, 1, h0);
    if (cut === "m") P(-1, 2, 2, 6, h0), P(-1, 3, 1, 5, h1), P(0, 7, 3, 1, h1), P(1, 5, 1, 3, h0), D(0, 3, hh), D(0, 4, hh), D(8, 2, h0), P(8, 3, 1, 4, h1), D(7, 7, h1);
    else P(1, 3, 1, cut === "r" ? 5 : 4, h0), D(8, 2, h0), P(8, 3, 1, cut === "w" ? 7 : 5, h1);
    if (cut === "w") P(0, -1, 7, 1, h0), P(-1, 0, 1, 3, h0), P(2, -1, 3, 1, hh), D(8, 1, h0), D(9, 4, h1), D(9, 5, h1), D(9, 8, h1);
    if (cut === "r") P(1, -1, 6, 1, h0), D(2, -1, hh), D(4, 0, h1), D(6, 0, h1), D(5, -1, hh);
    else if (z % 3 === 0) P(4, 2, 4, 1, h0), D(5, 2, h1), D(7, 3, h0); // la frangetta
    else P(3, 2, 2, 1, h0), P(6, 2, 2, 1, h0);
  } else if (cut === "t" || cut === "d" || cut === "u") {
    crown();
    P(1, 3, 1, 1, h0), P(6, 1, 2, 1, h0), P(6, 2, 2, 1, z % 2 ? h0 : sk);
    if (cut === "u") P(1, -3, 4, 3, h0), P(2, -4, 2, 1, h0), P(1, -2, 1, 2, h1), D(3, -3, hh), D(2, -3, hh), P(2, 0, 3, 1, ["#ff5c9c", "#e8ecf4", "#ffb03d"][z % 3]!);
    if (cut === "d") {
      const tie = ["#ff5c9c", "#5cd8ff", "#ffd23d"][z % 3]!;
      P(3, 0, 1, 2, h1);
      for (let i = 0; i < 9; i += 1) P(i % 2 ? 0 : 1, 6 + i, 2, 1, i % 2 ? h0 : h1), i < 7 && P(7, 6 + i, 2, 1, i % 2 ? h0 : h1), i < 7 && D(i % 2 ? 7 : 8, 6 + i, i % 2 ? h1 : h0);
      P(0, 5, 2, 2, h0), D(1, 15, tie), D(7, 13, tie), D(1, 16, h0);
    }
  } else if (cut === "k") {
    const c = mix(h1, sk1, 0.5);
    P(0, 1, 8, 1, c), P(0, 2, 2, 3, c), D(0, 5, sk2), P(1, 0, 6, 1, c);
    for (let i = 0; i < 8; i += 1) { const u = [2, 3, 4, 4, 5, 5, 4, 2][i]!; P(i, 1 - u, 1, u, i % 2 ? h0 : tone(h0, -0.1)), D(i, 1 - u, hh); }
    P(-1, 1, 1, 3, h1);
  }
  // --- occhiali e segni
  if (d.eyes === "o") P(2, 4, 1, 1, "#1c1824"), D(3, 4, "#2a2434"), D(5, 4, "#2a2434"), D(4, 4, "#a8d0e8"), D(6, 4, "#2a2434"), D(7, 4, "#a8d0e8"), D(8, 4, "#2a2434"), D(4, 5, "#3a3244"), D(7, 5, "#3a3244"), D(4, 3, "#3a3244"), D(7, 3, "#3a3244");
  if (d.eyes === "n") P(2, 4, 7, 1, "#0e0c14"), P(3, 5, 2, 1, "#0e0c14"), D(7, 5, "#0e0c14"), D(4, 4, "#4c6c9c"), D(7, 4, "#4c6c9c");
  if (d.mark === "e") D(1, 6, "#ffd86a");
  if (d.mark === "i") D(2, 3, z % 2 ? "#4cf0ff" : "#ff4cc0"), D(2, 4, z % 2 ? "#1c7c98" : "#8c2468");
  if (d.mark === "t") D(3, 5, mix("#1c4c54", sk1, 0.25)), D(3, 6, mix("#1c4c54", sk1, 0.45));
  // --- in testa
  const hatC: C = kit.hat ? k1 : d.top === "w" ? "#a83450" : d.top === "W" ? ["#a83450", "#2c6c78", "#c8902c", "#3a4a78", "#5a6a3c"][z % 5]! : ["#2c3454", "#5a5044", "#34343c", "#7c2c34"][z % 4]!;
  if (cap) { for (let i = -5; i < 1; i += 1) P(-2, i, 12, 1, EMPTY); } // il cappello schiaccia i capelli
  if (cap === "cap") P(1, -1, 6, 1, tone(hatC, 0.14)), P(0, 0, 8, 2, hatC), P(0, 2, 8, 1, tone(hatC, -0.24)), P(6, 2, 5, 1, tone(hatC, -0.36)), P(3, -1, 3, 1, tone(hatC, 0.3)), D(5, 0, "#e8ecf4"), P(0, 0, 1, 2, tone(hatC, -0.2));
  if (cap === "guard") P(-1, -1, 10, 2, "#22304e"), P(0, -2, 8, 1, "#33466e"), P(0, 1, 8, 1, "#0c1020"), P(5, 2, 5, 1, "#15121c"), D(6, -1, "#ffd23d"), D(6, 0, "#ffd23d"), P(1, -1, 3, 1, "#3c5488");
  if (cap === "helmet") P(0, -1, 8, 3, "#ffc21e"), P(1, -2, 6, 1, "#ffe27a"), P(3, -2, 1, 4, "#e8a412"), P(-1, 2, 11, 1, "#c88a12"), P(4, -1, 2, 1, "#fff0b0");
  if (cap === "moto") { const c = ["#d8344c", "#e8ecf4", "#2c6cb0", "#f0b42c", "#3a3e4a"][z % 5]!; P(1, -2, 6, 1, tone(c, 0.24)), P(0, -1, 8, 3, c), P(-1, 0, 2, 6, c), P(-1, 0, 1, 6, tone(c, -0.3)), P(3, -2, 2, 4, tone(c, z % 2 ? 0.5 : -0.4)), P(1, 6, 3, 2, c), P(4, 2, 5, 1, "#1c1824"), P(3, 3, 6, 2, "#4a6890"), P(4, 3, 2, 1, "#a8d0e8"), P(0, 2, 3, 1, tone(c, -0.18)); }
  if (cap === "feltro") P(1, -3, 6, 1, "#5a4e46"), P(0, -2, 8, 3, "#4a4038"), P(3, -3, 2, 1, "#332c28"), P(0, -2, 2, 1, "#6a5e54"), P(0, 0, 8, 1, "#1c1820"), P(-2, 1, 12, 1, "#5a4e46"), P(-2, 2, 12, 1, "#2a2422"), P(8, 1, 2, 1, "#6a5e54");
  if (cap === "cook") P(0, -3, 8, 4, "#eef2fa"), P(-1, -5, 10, 3, "#ffffff"), P(0, 0, 8, 2, "#d0d6e4"), D(2, -4, "#c8d0e0"), D(5, -4, "#c8d0e0"), P(1, -2, 1, 2, "#c8d0e0"), P(4, -2, 1, 2, "#c8d0e0");
  if (cap === "wool") { P(1, -2, 6, 1, hatC), P(0, -1, 8, 3, hatC), P(0, 2, 8, 1, tone(hatC, 0.25)), P(3, -4, 2, 2, tone(hatC, 0.4)); for (let i = 0; i < 8; i += 2) D(i, 2, tone(hatC, -0.1)), D(i + 1, 0, tone(hatC, -0.18)); }
  if (kit.phones) P(2, -1, 4, 1, "#4a5070"), D(1, 0, "#4a5070"), P(0, 1, 1, 2, "#4a5070"), P(0, 3, 2, 3, "#ff5c7a"), P(0, 3, 1, 3, "#a82848");

  // --- braccio vicino e quello che tiene in mano
  const near = pose === "talk" ? frame % 4 < 2 : false;
  if (pose === "phone") arm(2, sy + 1, 2, 4, 6, 1), p(X + 8, sy - 4, 2, 5, "#15121c"), p(X + 8, sy - 4, 1, 1, "#4c6c9c"), p(X + 8, sy, 2, 2, sk1), dot(X + 9, sy, sk);
  else if (pose === "read") arm(2, sy + 1, 1, 4, 5, 5), p(X + 7, sy, 8, 6, "#eef2fa"), p(X + 7, sy, 1, 6, "#a8b0c8"), p(X + 11, sy, 1, 6, "#c8d0e0"), p(X + 8, sy + 1, 3, 1, "#3a4460"), p(X + 8, sy + 3, 3, 1, "#8a94b0"), p(X + 8, sy + 4, 2, 1, "#8a94b0"), p(X + 12, sy + 1, 2, 2, "#9aa8c4"), p(X + 12, sy + 4, 2, 1, "#8a94b0"), p(X + 7, sy + 4, 1, 2, sk1);
  else if (pose === "cup") arm(2, sy + 1, 1, 4, 6, 4), p(X + 9, sy + 1, 3, 4, "#eef2fa"), p(X + 9, sy + 1, 3, 1, "#7c4424"), p(X + 9, sy + 3, 3, 1, "#c86a3a"), p(X + 11, sy + 2, 1, 3, "#b8c0d4"), dot(X + 10, sy - 1 - (frame & 1), "#c8d0e0");
  else if (pose === "camera") arm(2, sy + 1, 3, 2, 6, -2), p(X + 8, sy - 6, 5, 4, "#22202c"), p(X + 8, sy - 6, 5, 1, "#4a4c5c"), p(X + 12, sy - 5, 2, 2, "#7ab4d8"), dot(X + 13, sy - 5, "#d8f0ff"), p(X + 9, sy - 7, 2, 1, "#e8ecf4"), p(X + 8, sy - 3, 2, 1, sk1);
  else if (pose === "talk") arm(6, sy + 1, 3, 1, 5, near ? 2 : -3, true), arm(2, sy + 1, 2, 3, 6, near ? -2 : 3);
  else if (pose === "carry") arm(2, sy + 1, 1, 4, 5, 4), p(X + 6, sy - 1, 9, 7, "#b8894e"), p(X + 6, sy - 1, 9, 1, "#dcb274"), p(X + 10, sy - 1, 2, 7, "#e8d8a8"), p(X + 6, sy + 5, 9, 1, "#7c5730"), p(X + 12, sy + 2, 2, 2, "#8c6438"), p(X + 6, sy + 4, 2, 2, sk1);
  else if (pose === "guitar") {
    const up = frame % 4 < 2 ? 0 : 1;
    arm(6, sy + 1, 3, 2, 7, -1, true);
    s.line(X + 7, sy + 4, X + 14, sy - 1, "#5a3420"), s.line(X + 7, sy + 5, X + 14, sy, "#3a2014"), p(X + 14, sy - 2, 2, 3, "#3a2014"), dot(X + 15, sy - 2, "#e8d8a0");
    p(X + 1, sy + 4, 8, 6, "#c8782c"), p(X + 2, sy + 3, 4, 1, "#e89a44"), p(X + 2, sy + 10, 5, 1, "#7c4418"), p(X + 1, sy + 4, 1, 6, "#7c4418"), p(X + 6, sy + 4, 1, 1, "#7c4418"), dot(X + 5, sy + 6, "#2a1810"), dot(X + 5, sy + 7, "#2a1810"), dot(X + 6, sy + 6, "#2a1810"), dot(X + 6, sy + 7, "#2a1810");
    arm(1, sy + 1, -1, 3, 3, 5 + up);
  } else if (pose === "push") arm(6, sy + 1, 2, 3, 7, 4, true), arm(2, sy + 1, 2, 4, 7, 4);
  else if (pose === "ride") arm(6, sy + 1, 2, 3, 7, 4, true), arm(3, sy + 1, 2, 3, 7, 4);
  else if (pose === "sweep") {
    const k = [0, 1, 2, 1][frame % 4]!;
    s.line(X + 5, sy, X + 9 + k * 2, FOOT - 4, "#b88a4c"), p(X + 7 + k * 2, FOOT - 4, 5, 1, "#8c2c38"), p(X + 6 + k * 2, FOOT - 3, 7, 2, "#d8b050"), p(X + 6 + k * 2, FOOT - 1, 7, 1, "#a87c30");
    arm(6, sy + 1, 2, 2, 5 + (k >> 1), 5, true), arm(2, sy + 1, 1, 3, 4, 2);
  } else if (pose === "brush") {
    const k = [0, 1, 0, -1][frame % 4]!;
    p(X + 4, sy + 6, 5, 3, "#b88a4c"), dot(X + 5, sy + 6, "#ff5c5c"), dot(X + 7, sy + 6, "#5cb8ff"), dot(X + 6, sy + 7, "#ffd23d"), dot(X + 8, sy + 7, "#5cd87a");
    arm(6, sy + 1, 1, 3, 1, 5, true), arm(2, sy + 1, 3, 2, 8, k), s.line(X + 9, sy + 1 + k, X + 12, sy - 1 + k, "#e8d8a8");
  } else if (pose === "type") arm(2, sy + 1, 1, 4, 7, 4 + (frame % 2)), p(X + 10, sy + 4 + ((frame + 1) % 2), 2, 1, sk);
  else if (kit.umbrella) arm(3, sy + 1, 2, 3, 7, 1);
  else if (sit) arm(2, sy + 1, 0, 4, 5, 6);
  else if (pose === "run") arm(2 + lean, sy + 1, sw > 0 ? 1 : -2, 3, sw > 0 ? 5 : -1, 3);
  else arm(2 + lean, sy + 1, Math.round(sw * 0.3) - (sw < 0 ? 1 : 0), 3, sw, 7);
  if (kit.umbrella) {
    const u = kit.umbrella;
    p(X + 10, top - 8, 1, 20, "#aab4cc"), p(X + 10, sy + 2, 1, 2, sk1), p(X + 10, top + 13, 2, 1, "#6a4426"), dot(X + 10, top - 14, "#e8ecf4");
    for (let i = 0; i < 7; i += 1) {
      const w = [4, 9, 13, 16, 18, 19, 20][i]!;
      const a = X + 10 - (w >> 1);
      const y = top - 13 + i;
      p(a, y, w, 1, i < 2 ? tone(u, 0.22) : u);
      for (const q of [0.24, 0.5, 0.76]) dot(a + Math.round(w * q), y, tone(u, -0.2)); // le stecche
      p(a + w - Math.ceil(w / 5), y, Math.ceil(w / 5), 1, tone(u, -0.26)), i > 0 && i < 5 && dot(a + 2, y, tone(u, 0.4));
    }
    for (let i = 0; i < 20; i += 1) if (i % 5 < 3) dot(X + i, top - 6, tone(u, -0.36));
  }
  return s.a;
}
