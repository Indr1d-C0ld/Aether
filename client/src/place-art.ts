// Le trenta stanze dei mestieri. La parte ferma (pareti, mobili, luci) si dipinge una volta per ogni quarto d'ora e si
// conserva; a ogni immagine si muovono schermi, macchine e persone. Di notte, dove non lavora nessuno, restano le spie e la
// torcia della ronda; chi è ancora fuori guarda da dietro un vetro.
import type { DeptId, PlaceView } from "../../shared/places.ts";
import { person, under } from "./folk-art.ts";
import { hash, Pix, rnd } from "./pix.ts";
import { F, PLACE_H, makeKit, type RoomKit } from "./room-kit.ts";
import * as A from "./rooms-a.ts";
import * as B from "./rooms-b.ts";

export { PLACE_H };
const ROOMS = { ...A, ...B } as Record<DeptId, A.Room>;
type V = Pick<PlaceView, "dept" | "lit" | "hour" | "open" | "crew" | "day">;
type Made = { key: string; k: RoomKit; glass: Float32Array | null };
let made: Made | null = null;

function build(key: string, W: number, v: V, hour: number): Made {
  const s = new Pix(W, PLACE_H);
  const k = makeKit(s, W, v.lit, hour);
  ROOMS[v.dept](k);
  k.finish();
  let glass: Float32Array | null = null;
  if (!v.open) { // il vetro smerigliato: riflessi di traverso, più opaco ai bordi
    glass = new Float32Array(W * PLACE_H);
    for (let y = 0; y < PLACE_H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const d = (x + y * 0.7) % 150;
        const edge = Math.min(x, W - 1 - x, y, PLACE_H - 1 - y);
        glass[y * W + x] = (edge < 3 ? 0.9 : edge < 10 ? 0.62 : 0.46) - (d < 26 ? 0.16 : d > 34 && d < 40 ? 0.12 : 0) + (y % 3 === 0 ? 0.07 : 0);
      }
  }
  return { key, k, glass };
}

/** La stanza a luci spente, per chi ci entra con una torcia. */
export function darkPlace(dept: string, W: number): RoomKit {
  const k = makeKit(new Pix(W, PLACE_H), W, false, 2);
  (ROOMS as Record<string, A.Room>)[dept]!(k);
  k.finish();
  return k;
}

/** Disegna la stanza. */
export function drawPlace(g: CanvasRenderingContext2D, W: number, v: V, t: number) {
  const hour = Math.floor(v.hour * 4) / 4;
  const key = `${v.dept}|${W}|${v.lit}|${v.open}|${hour}`;
  if (made?.key !== key) made = build(key, W, v, hour);
  const { k, glass } = made;
  const { s, live, over, spots } = k;
  s.begin();
  for (const f of live) f(t);
  if (v.lit) {
    const run = v.day.some((d) => d.now && d.id === "fatto");
    const q = rnd(hash(`${v.dept}${Math.floor(hour / 2)}`));
    const folk: { x: number; y: number; draw: () => void }[] = [];
    // prima chi lavora qui e c'è davvero, ognuno al suo posto; poi, senza nome, chi passa di qua a quest'ora
    spots.forEach((o, i) => {
      if (o.x < -8 || o.x > W + 8) return;
      const face = v.crew[i];
      if (!face && q() > 0.62) return;
      const up = o.up ?? 0;
      const f = Math.floor(t / (o.pose === "type" ? 210 : 420) + i * 3);
      folk.push({ x: o.x, y: o.y, draw: () => (up < 3 && under(s, o.x, o.y), person(s, o.x, o.y - up, face ? { face } : null, { pose: o.pose, frame: f, dir: o.dir, seed: i * 7 + (hash(v.dept) % 50), depth: o.y, ...(o.kit ? { kit: o.kit } : {}) })) });
    });
    const n = Math.max(1, Math.round(W / 210)) + (run ? 5 : 0);
    for (let i = 0; i < n; i += 1) {
      const dir = i % 2 ? 1 : -1;
      const sp = run ? 46 + i * 5 : 9 + i * 2;
      const x = ((((i * 0.618) % 1) * (W + 60) + (dir * t * sp) / 1000) % (W + 60) + W + 60) % (W + 60) - 30;
      const y = F + 36 + ((i * 5) % 7);
      folk.push({ x, y, draw: () => (under(s, x, y), person(s, x, y, null, { pose: run ? "run" : "walk", frame: Math.floor(t / (run ? 75 : 130) + i * 3), dir, seed: (hash(`${v.dept}${Math.floor(hour / 3)}`) % 97) + i * 13 })) });
    }
    folk.sort((a, b) => a.y - b.y).forEach((f) => f.draw());
  } else {
    // la ronda: passa, e per un momento si rivede tutto com'è
    const x = ((t / 46) % (W * 2.2 + 160)) - 60;
    if (x < W + 60) {
      s.reveal(x + 44, 62, 30, 34, "#fff0c8", 0.85), s.reveal(x + 40, F + 18, 34, 13, "#fff0c8", 0.5);
      for (let i = 0; i < 26; i += 1) for (let j = -Math.round(i * 0.55); j <= i * 0.55; j += 1) s.beam(x + 9 + i, F + 14 - i * 0.7 + j, "#fff0c8", 0.12 * (1 - i / 30));
      person(s, x, F + 30, null, { pose: "walk", frame: Math.floor(t / 150), dir: 1, seed: 4, kit: { coat: "divisa", hat: "guard" } }), s.g(x + 7, F + 17, 3, 2, "#fff8e0");
    }
  }
  for (const f of over) f(t);
  if (glass) s.fog((x, y) => glass[y * W + x]!, "#0c1428");
  s.flush(g);
}
