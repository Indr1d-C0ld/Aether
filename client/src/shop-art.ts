// L'interno di una bottega: la parte ferma si dipinge una volta e si conserva, a ogni immagine si muovono macchine e persone.
// Il primo posto è di chi sta al banco; gli altri, prima chi c'è davvero, poi qualcuno senza nome. Di chi c'è davvero, e dei
// cabinati, si restituisce il rettangolo da toccare.
import type { ShopView } from "../../shared/shops.ts";
import { person, under } from "./folk-art.ts";
import { hash, Pix, rnd } from "./pix.ts";
import { F, PLACE_H, makeKit, type RoomKit } from "./room-kit.ts";
import * as A from "./shop-rooms-a.ts";
import * as B from "./shop-rooms-b.ts";
import type { Hit } from "./street-art.ts";
import type { CabId } from "../../shared/arcade.ts";

export { PLACE_H as SHOP_H };
const { H: _h, one: _o, ...ra } = A;
const { cabScreen: _c, ...rb } = B;
const ROOMS = { ...ra, ...rb } as unknown as Record<ShopView["kind"], A.ShopRoom>;
let made: { key: string; k: RoomKit } | null = null;
type V = Pick<ShopView, "city" | "kind" | "hour" | "open" | "keeper" | "people"> & { cabs: { id: CabId }[] | null };

/** La bottega chiusa, a luci spente, per chi ci entra con una torcia. */
export function darkShop(kind: string, seed: number, W: number): RoomKit {
  const k = makeKit(new Pix(W, PLACE_H), W, false, 2);
  (ROOMS as Record<string, A.ShopRoom>)[kind]!(k, { seed, cabs: [] });
  k.finish();
  return k;
}

/** I posti dei quattro cabinati, dal centro della sala. */
export const CAB_X = [-86, -54, 26, 58];

export function drawShop(g: CanvasRenderingContext2D, W: number, v: V, t: number, pick: string | null = null): Hit[] {
  const hour = Math.floor(v.hour * 4) / 4;
  const key = `${v.kind}|${v.city}|${W}|${v.open}|${hour}`;
  const seed = hash(`${v.city}:${v.kind}`);
  if (made?.key !== key) {
    const k = makeKit(new Pix(W, PLACE_H), W, v.open, hour);
    ROOMS[v.kind](k, { seed, cabs: (v.cabs ?? []).map((c) => c.id) });
    k.finish();
    made = { key, k };
  }
  const { s, live, over, spots, m } = made.k;
  const hits: Hit[] = [];
  s.begin();
  for (const f of live) f(t);
  if (v.open) {
    const q = rnd(hash(`${v.city}${v.kind}${Math.floor(hour / 2)}`));
    const folk: { y: number; draw: () => void }[] = [];
    let n = 0;
    spots.forEach((o, i) => {
      const z = q();
      const r = i === 0 ? v.keeper : o.x > 6 && o.x < W - 6 ? v.people[n] : undefined;
      if (i && r) n += 1;
      if (o.x < -8 || o.x > W + 8 || (i && !r && z > 0.34)) return;
      const up = o.up ?? 0;
      const f = Math.floor(t / (o.pose === "type" ? 210 : 420) + i * 3);
      if (r) hits.push({ id: r.id, x: o.x - 9, y: o.y - up - 32, w: 18, h: 34 });
      folk.push({ y: o.y, draw: () => (up < 3 && under(s, o.x, o.y), person(s, o.x, o.y - up, r ? { face: r.face } : null, { pose: o.pose, frame: f, dir: o.dir, seed: i * 7 + (seed % 60), depth: o.y, ...(o.kit ? { kit: o.kit } : {}) })) });
    });
    // chi entra, dà un'occhiata e se ne va
    const x = ((t / 90) % (W + 260)) - 30;
    if (x < W + 20) folk.push({ y: F + 41, draw: () => (under(s, x, F + 41), person(s, x, F + 41, null, { pose: "walk", frame: Math.floor(t / 130), dir: 1, seed: Math.floor(t / 90 / (W + 260)) * 13 + (seed % 40) })) });
    folk.sort((a, b) => a.y - b.y).forEach((f) => f.draw());
    if (v.cabs) v.cabs.forEach((c, i) => hits.push({ id: `cab:${c.id}`, x: m + CAB_X[i]!, y: F - 60, w: 28, h: 66 }));
  }
  for (const f of over) f(t);
  const h = hits.find((x) => x.id === pick);
  if (h) for (const [a, b, dx, dy] of [[h.x, h.y, 1, 1], [h.x + h.w, h.y, -1, 1], [h.x, h.y + h.h, 1, -1], [h.x + h.w, h.y + h.h, -1, -1]] as const) s.self = 255, s.g(dx > 0 ? a : a - 3, b, 4, 1, "#ffd23d"), s.g(a, dy > 0 ? b : b - 3, 1, 4, "#ffd23d"), s.self = 0;
  s.flush(g);
  return hits;
}
