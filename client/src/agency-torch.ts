// Il sopralluogo: una stanza vera a luci spente e una torcia. Quello che è rimasto per terra si vede solo dentro il cerchio di
// luce; dove si è già guardato resta un cartellino giallo con il numero.
import { ROOM_W, type SceneView } from "../../shared/agency.ts";
import { CH, CW, cut, NOTHING } from "./agency-icons.ts";
import { under } from "./folk-art.ts";
import { bayer, grain, hash, snap, type C } from "./pix.ts";
import { darkPlace } from "./place-art.ts";
import { darkShop } from "./shop-art.ts";
import { PLACE_H, type RoomKit } from "./room-kit.ts";
import { write } from "./towns-art.ts";

export const TORCH_H = PLACE_H;
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const kits = new Map<string, RoomKit>();
const kitOf = (v: NonNullable<SceneView>) => {
  const key = `${v.room.k}:${v.room.id}:${v.seed}`;
  let k = kits.get(key);
  if (!k) { if (kits.size > 3) kits.clear(); kits.set(key, (k = v.room.k === "bottega" ? darkShop(v.room.id, v.seed, ROOM_W) : darkPlace(v.room.id, ROOM_W))); }
  return k;
};
// gli indizi, rimpiccioliti di metà: la media di ogni quadratino
const SW = (CW + 2) / 2;
const SH = (CH + 2) / 2;
const small = new Map<string, Int32Array>();
function tiny(id: string): Int32Array {
  let q = small.get(id);
  if (!q) {
    const a = cut(id);
    q = new Int32Array(SW * SH).fill(-1);
    for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
      let [r, g, b, n, dark] = [0, 0, 0, 0, 0];
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const c = a[(y * 2 + j) * (CW + 2) + x * 2 + i]!; if (c === NOTHING) continue; if (c === 0x0e0c14) { dark += 1; continue; } (r += c >> 16), (g += (c >> 8) & 255), (b += c & 255), (n += 1); }
      if (n) q[y * SW + x] = (Math.min(255, (r / n) * 1.12) << 16) | (Math.min(255, (g / n) * 1.12) << 8) | Math.min(255, (b / n) * 1.12);
      else if (dark > 1) q[y * SW + x] = 0x120f18;
    }
    small.set(id, q);
  }
  return q;
}
export type TorchLook = { x: number; y: number; /** quanta pila resta, 0-1 */ k: number; /** l'ultimo punto toccato, per il lampo */ tap: { x: number; y: number; ok: boolean; at: number } | null };
export function drawTorch(g: G, v: NonNullable<SceneView>, q: TorchLook, t: number) {
  const { s, live, over } = kitOf(v);
  s.begin();
  for (const f of live) f(t);
  for (const f of over) f(t);
  s.fog((x, y) => 0.46 + (y < 14 ? 0.14 : 0) + Math.min(0.2, Math.abs(x - ROOM_W / 2) / 1200), "#04050c");
  // i fari di un'auto che passa fuori: per un momento attraversano la parete
  { const z = (t % 13_000) / 2600; if (z < 1) { const cx = -60 + z * (ROOM_W + 160); for (let y = 6; y < 92; y += 1) for (let x = Math.max(0, Math.floor(cx - 34 + y * 0.3)); x < Math.min(ROOM_W, cx + 34 + y * 0.3); x += 1) { const d = Math.abs(x - cx - y * 0.3) / 34; if (Math.floor((x - cx + 400) / 14) % 3 === 2) continue; const i = y * ROOM_W + x; const a = s.a[i]!; const f = 0.3 * (1 - d) + bayer(x, y) * 0.1; if (f > 0) { const o = s.out[i]!; s.out[i] = snap(Math.min(255, (o >> 16) + (a >> 16) * f), Math.min(255, ((o >> 8) & 255) + ((a >> 8) & 255) * f), Math.min(255, (o & 255) + (a & 255) * f)); } } } }
  // la pila che finisce trema
  const flick = q.k < 0.22 ? (Math.sin(t / 53) + Math.sin(t / 31) > 0.9 ? 0.45 : 0.9) : 1;
  const [cx, cy] = [q.x, q.y];
  const r = v.r * (0.8 + 0.2 * Math.min(1, q.k * 3));
  const [rx, ry] = [r, r * 0.8];
  const tint: C = q.k < 0.22 ? "#ffd890" : "#fff2cc";
  s.reveal(cx, cy, rx * 1.55, ry * 1.55, tint, 0.2 * flick);
  s.reveal(cx, cy, rx, ry, tint, 0.78 * flick);
  // gli indizi: si vedono quanto li illumina la torcia
  const lit = (x: number, y: number) => { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return d >= 1 ? 0 : Math.min(1, (1 - d) * 2.4) * flick; };
  for (const p of v.spots) {
    if (p.got) continue;
    const a = tiny(p.k);
    const [x0, y0] = [p.x - SW / 2, p.y - SH + 3];
    const near = lit(p.x, p.y - 3);
    if (near > 0.15) under(s, p.x, p.y + 3, 7, 0.4 * near);
    for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
      const c = a[y * SW + x]!;
      if (c < 0) continue;
      const [X, Y] = [Math.round(x0 + x), Math.round(y0 + y)];
      const f = lit(X, Y) + bayer(X, Y) * 0.12;
      if (f <= 0.08 || X < 0 || X >= ROOM_W || Y < 0 || Y >= TORCH_H) continue;
      const i = Y * ROOM_W + X;
      const o = s.out[i]!;
      const m = Math.min(1, f * 1.3);
      s.out[i] = snap((o >> 16) * (1 - m) + (c >> 16) * m, ((o >> 8) & 255) * (1 - m) + ((c >> 8) & 255) * m, (o & 255) * (1 - m) + (c & 255) * m);
    }
    // un luccichio, ogni tanto, appena fuori dalla luce: vale la pena di guardare lì
    const d = Math.hypot(p.x - cx, (p.y - cy) * 1.25);
    const z = (t + hash(`${v.seed}${p.i}`) % 5000) % 5000;
    if (d < r * 2.6 && d > r * 0.7 && z < 260) { const k = z < 90 || z > 180 ? 1 : 2; s.self = 255; for (let i = -k; i <= k; i += 1) s.dot(p.x + i, p.y - 3, i ? "#8a94b8" : "#ffffff"), s.dot(p.x, p.y - 3 + i, i ? "#8a94b8" : "#ffffff"); s.self = 0; }
  }
  // i cartellini numerati
  let n = 0;
  for (const p of [...v.spots].sort((a, b) => a.i - b.i)) {
    if (!p.got) continue;
    n += 1;
    const b = 0.45 + lit(p.x, p.y) * 0.55;
    s.self = 255;
    const c = snap(255 * b, 210 * b, 60 * b);
    for (let j = 0; j < 9; j += 1) s.p(p.x - 2 - j * 0.5, p.y - 6 + j, 5 + j, 1, j > 7 ? snap(150 * b, 110 * b, 20 * b) : c);
    write(s, p.x - (n > 9 ? 3 : 1), p.y - 4, String(n), "#1a1622");
    s.self = 0;
  }
  // il pulviscolo nel fascio
  for (let i = 0; i < 26; i += 1) { const [x, y] = [cx + (grain(i, 5) - 0.5) * rx * 2 + Math.sin(t / 900 + i) * 4, cy + (grain(i, 6) - 0.5) * ry * 2 - ((t / 160 + i * 9) % 16) + 8]; const f = lit(x, y); if (f > 0.3 && Math.sin(t / 300 + i * 2) > 0) s.beam(x, y, "#fff8e0", 0.35 * f); }
  if (q.tap && t - q.tap.at < 420) { const z = (t - q.tap.at) / 420; const R = 4 + z * 12; const c: C = q.tap.ok ? "#8affb8" : "#ff6a7a"; s.self = 255; for (let i = 0; i < 40; i += 1) { const a = (i / 40) * 6.283; if (bayer(i, 0) + 0.5 > z) s.dot(q.tap.x + Math.cos(a) * R, q.tap.y + Math.sin(a) * R * 0.8, c); } s.self = 0; }
  s.flush(g);
}
