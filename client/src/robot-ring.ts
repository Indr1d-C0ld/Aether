// Il ring della Lega della latta: una palestra di sabato, le gradinate piene, nove assi numerate col gesso e due robot.
import { RING, type Shape } from "../../shared/robot.ts";
import { bot, type G, type Pose } from "./robot-art.ts";
import { Pix, rnd, tone, type C } from "./pix.ts";
import { write } from "./towns-art.ts";

export const RI_W = 480;
export const RI_H = 236;
export type RingView = { a: Shape; b: Shape; pa: number; pb: number; /** da −1 a 1: quanto è inclinato */ la: number; lb: number; armsA: number; armsB: number; hit: "a" | "b" | "tutti" | null; down: "a" | "b" | null; out: "a" | "b" | null; cheer: number; seed: number };
const RX = 78, STEP = 36, RY = 196;
export const ringX = (p: number) => RX + 18 + p * STEP;
type Fan = { x: number; y: number; c: C; h: C; k: C; p: number; sign: number };
const fans = (seed: number): Fan[] => { const r = rnd(seed), out: Fan[] = []; for (let row = 0; row < 4; row += 1) for (let i = 0; i < 27; i += 1) { if (r() < 0.12) continue; out.push({ x: 6 + i * 18 + (row % 2) * 9 + Math.floor(r() * 4), y: 62 + row * 22, c: ["#c8504a", "#4a7ac0", "#5a9a6a", "#d8a83a", "#8a5aa8", "#c8ccd4", "#d87a4a", "#3a4a6a"][Math.floor(r() * 8)]!, h: ["#2a1c18", "#5a3a28", "#8a5a34", "#c8a060", "#b8b8c0", "#1c1a24"][Math.floor(r() * 6)]!, k: ["#e8c0a0", "#c89470", "#8a5a40", "#f0d0b4", "#a87450"][Math.floor(r() * 5)]!, p: r() * 6.28, sign: r() }); } return out; };
let memo: { seed: number; s: Pix; f: Fan[] } | null = null;
function base(seed: number): Pix {
  const s = new Pix(RI_W, RI_H); s.bricks(0, 0, RI_W, 56, "#7a5a5a", { bw: 11, bh: 4, seed: 3 });
  for (let i = 0; i < 6; i += 1) { const x = 24 + i * 76; s.p(x, 6, 48, 24, "#2a3044"), s.self = 200, s.fade(x + 2, 8, 44, 20, "#1c2c5a", "#4a5a94", 4), s.self = 0; for (let k = 1; k < 4; k += 1) s.p(x + k * 12, 6, 1, 24, "#5a6274"); s.p(x, 17, 48, 1, "#5a6274"); }
  s.p(0, 34, RI_W, 3, "#8a92a4"), s.p(0, 34, RI_W, 1, "#dce2ec");
  s.box(156, 34, 168, 17, "#e8dcb8", 0.2), s.p(159, 37, 162, 11, "#a8323a"), write(s, 171, 39, "LEGA DELLA LATTA", "#fff0c0"); for (const x of [162, 312]) for (let k = 0; k < 5; k += 1) s.line(x, 42, x + Math.cos(k * 1.257 - 1.57) * 4, 42 + Math.sin(k * 1.257 - 1.57) * 4, "#ffd23d");
  for (let r = 0; r < 4; r += 1) s.wood(0, 58 + r * 22, RI_W, 22, r % 2 ? "#6a4a34" : "#74523a", { step: 11, seed: r }), s.p(0, 58 + r * 22, RI_W, 1, "#a87850");
  s.wood(0, 146, RI_W, RI_H - 146, "#a8743e", { step: 8, seed: 7 }); s.p(0, 146, RI_W, 2, "#3a2820"); for (let x = 0; x < RI_W; x += 1) { const y = 226 - Math.round(Math.sqrt(Math.max(0, 1 - ((x - 240) / 236) ** 2)) * 60); s.p(x, y, 1, 2, "#e8e0d0"); }
  // la pedana
  s.p(RX - 8, RY + 2, RING * STEP + 16, 20, "#3a2820"), s.p(RX - 8, RY - 8, RING * STEP + 16, 12, "#c89a5e"); for (let i = 0; i < RING; i += 1) { s.wood(RX + i * STEP, RY - 8, STEP - 1, 11, i % 2 ? "#c8965a" : "#d8a868", { step: 4, seed: i }); s.p(RX + i * STEP, RY - 8, 1, 11, "#7a5230"); write(s, RX + i * STEP + 15, RY + 9, String(Math.abs(i - 4) || 0), i === 4 ? "#ffd23d" : "#c8a888"); }
  s.p(RX - 8, RY - 8, RING * STEP + 16, 1, "#ffe0a8"), s.p(RX - 8, RY + 4, RING * STEP + 16, 2, "#c8463a"); for (const x of [RX - 14, RX + RING * STEP + 8]) s.cyl(x, RY - 30, 6, 52, "#c8463a"), s.disc(x + 3, RY - 31, 4, 3, "#ffd23d"); for (const h of [12, 22]) for (const [a, b] of [[RX - 60, RX - 12], [RX + RING * STEP + 13, RX + RING * STEP + 60]] as const) s.sag(a, RY - h - 4, b, RY - h, 4, "#f4ecd8");
  // il tavolo della giuria, con il gong e lo scolapasta in palio
  s.box(6, 176, 48, 26, "#4a5a7a", 0.2), s.p(6, 176, 48, 2, "#8aa0c8"), s.p(10, 183, 40, 12, "#e8dcb8"), write(s, 13, 186, "GIURIA", "#3a2820"), s.disc(18, 170, 6, 6, "#d8a83a"), s.ring(18, 170, 5, 5, "#fff0a8"), s.p(30, 172, 16, 1, "#dce2ec"); for (let j = 0; j < 6; j += 1) s.p(31 + j * 0.5, 171 - j, 14 - j, 1, tone("#c8d0dc", 0.2 - j * 0.07)); for (let k = 0; k < 4; k += 1) s.dot(33 + k * 3, 168, "#3a4258"); s.p(28, 170, 3, 2, "#c8d0dc"), s.p(45, 170, 3, 2, "#c8d0dc");
  s.ambient("#8a88b8", 0.44, "#a898a8", 0.52), s.lamp(240, 160, 230, "#ffe8b8", 1.15, 0.6), s.cone(150, 0, 204, 8, 90, "#fff0c8", 0.34), s.cone(330, 0, 204, 8, 90, "#fff0c8", 0.34), s.lamp(30, 172, 60, "#ffd89a", 0.7), s.drop(240, RY + 24, 180, 8, 0.6);
  for (const x of [150, 330]) s.g(x - 10, 0, 20, 3, "#fffbe8"); s.develop(8); void seed; return s;
}
export function drawRing(g: G, v: RingView, t: number) {
  if (memo?.seed !== v.seed) memo = { seed: v.seed, s: base(v.seed), f: fans(v.seed) }; const { s, f } = memo; s.begin();
  for (const q of f) { const up = Math.max(0, Math.sin(t / (260 - v.cheer * 120) + q.p)) * (1 + v.cheer * 5), y = q.y + 14 - Math.round(up); s.p(q.x - 5, y, 11, 9, q.c), s.p(q.x - 5, y, 11, 1, tone(q.c, 0.25)), s.p(q.x - 3, y - 8, 7, 8, q.k), s.p(q.x - 3, y - 9, 7, 3, q.h), s.p(q.x + 3, y - 8, 1, 5, q.h), s.dot(q.x - 1, y - 4, "#1c1418"), s.dot(q.x + 2, y - 4, "#1c1418"); if (v.cheer > 0.4 && q.p > 3.4) s.p(q.x - 7, y - 8, 2, 9, q.k), s.p(q.x + 6, y - 8, 2, 9, q.k), s.p(q.x - 1, y - 2, 3, 1, "#8a2a24"); if (q.sign > 0.955) s.p(q.x - 9, y - 21, 19, 10, "#f4ecd4"), s.p(q.x, y - 11, 1, 8, "#a87850"), q.sign > 0.98 ? (s.disc(q.x - 2, y - 17, 2, 2, "#e85a4a"), s.disc(q.x + 2, y - 17, 2, 2, "#e85a4a"), s.p(q.x - 2, y - 15, 5, 2, "#e85a4a"), s.dot(q.x, y - 13, "#e85a4a")) : write(s, q.x - 7, y - 19, "OLE", "#3a5ac0"); }
  for (let i = 0; i < 26; i += 1) { const q = (t / 50 + i * 37) % 150, x = 100 + ((i * 53) % 280) + Math.sin(t / 1100 + i) * 6; s.beam(x, 30 + q, "#fff0c8", 0.28); }
  const one = (w: "a" | "b") => { const sh = w === "a" ? v.a : v.b, p = w === "a" ? v.pa : v.pb, l = w === "a" ? v.la : v.lb, fell = v.down === w, out = v.out === w, x = ringX(p), y = out ? RY + 32 : RY - 4, pose: Pose = { lean: l, arms: w === "a" ? v.armsA : v.armsB, look: w === "a" ? 1 : -1, shut: fell }; for (let i = -22; i <= 22; i += 1) s.veil(x + i, y - 1, 1, 3, "#000000", 0.45 * (1 - Math.abs(i) / 23)); bot(s, sh, x, y + (fell ? 4 : 0), t + (w === "b" ? 700 : 0), fell ? { ...pose, bob: 0, lean: w === "a" ? -1 : 1 } : pose); if (fell || out) for (let i = 0; i < 5; i += 1) { const a = i * 1.257 + t / 260; s.g(x + Math.cos(a) * 18, y - 78 + Math.sin(a) * 6, 2, 2, "#ffd23d"), s.g(x + Math.cos(a) * 18, y - 79 + Math.sin(a) * 6, 1, 4, "#fff4b0"); } };
  if (v.pa <= v.pb) one("b"), one("a"); else one("a"), one("b");
  if (v.hit) { const x = v.hit === "a" ? ringX(v.pa) + 14 : v.hit === "b" ? ringX(v.pb) - 14 : (ringX(v.pa) + ringX(v.pb)) / 2, y = RY - 42; s.self = 255; for (let i = 0; i < 9; i += 1) { const a = i * 0.698 + 0.2, r = i % 2 ? 15 : 9; s.line(x + Math.cos(a) * 4, y + Math.sin(a) * 4, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 2 ? "#ffd23d" : "#ffffff", 2); } s.disc(x, y, 4, 4, "#ffffff"); s.self = 0; }
  s.flush(g);
}
