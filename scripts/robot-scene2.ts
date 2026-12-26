// Altri quadri di prova del robot: la casa, i ricordi, i cimeli.
import * as R from "../client/src/robot-room.ts";
import type { Tela } from "./sky-shots.ts";
import { drawMap, drawPlace, CA_H, CA_W, MAP_H, MAP_W, type MapView } from "../client/src/robot-places.ts";
import { drawRing, RI_H, RI_W } from "../client/src/robot-ring.ts";
import { PLACE_IDS, planOf, newRun, specsOf, runBatch, botCmds, corpo } from "./robot-scene.ts";
import { spotOf, type PlaceId } from "../shared/robot.ts";
import { forma } from "./robot-scene.ts";
export function mappa(k: PlaceId, seed: number, n: number, all = false): MapView {
  const s = specsOf(corpo(3)), r = newRun(planOf(k, seed), s); for (let i = 0; i < n && !r.end; i += 1) runBatch(r, botCmds(r, s), s);
  const seen = new Set(all ? r.plan.tiles.map((_, i) => i) : r.seen);
  return { place: k, tiles: r.plan.tiles.map((t, i) => (seen.has(i) ? t : null)), dirs: r.plan.dirs, start: r.plan.start, loot: r.plan.loot.map((l, i) => ({ c: l.c, kind: l.kind, got: r.got.includes(i) })).filter((l) => seen.has(l.c)), seen: [...seen], open: r.open, plugs: r.plugs, turn: r.t, shape: forma(3), x: r.x, y: r.y, d: r.d, foes: r.foes, ev: [], step: 0, spot: spotOf(s) };
}
export async function altri(what: string, voci: string[], one: (w: number, h: number, f: (g: never) => void) => Tela): Promise<Tela[]> {
  if (what === "ricordi") return Array.from({ length: 12 }, (_, i) => one(R.ME_W, R.ME_H, (g) => R.drawMem(g, R.memKey(i, voci[0] !== "0" || i < 6))));
  if (what === "cimeli") return Array.from({ length: 40 }, (_, i) => one(R.RE_W, R.RE_H, (g) => R.drawRelic(g, `${i}|${i === 39 && voci[0] ? 0 : 1}`)));
  if (what === "casa") return voci.map((v) => { const [i, h, w, st] = v.split(","); return one(R.RH_W, R.RH_H, (g) => R.drawHome(g, { shape: forma(+i!, st === "stanco" ? "stanco" : st === "contento" ? "contento" : "sereno"), name: "Tredici", hour: +h!, w: w || "sereno", relics: Array.from({ length: 24 }, (_, k) => (k * 7) % 40), notes: 5, mems: 9, bag: 24, out: st === "via", awake: st !== "spento", charge: 70, hat: st === "cappello" }, 5200)); });
  if (what === "cartoline") return PLACE_IDS.map((k, i) => one(CA_W, CA_H, (g) => drawPlace(g, `${k}|${i === 9 && voci[0] ? 1 : 0}`)));
  if (what === "mappe") return voci.map((v) => { const [k, seed, n, all] = v.split(","); return one(MAP_W, MAP_H, (g) => drawMap(g, mappa(k as PlaceId, +seed!, +n!, all === "1"), 2300)); });
  if (what === "ring") return voci.map((v) => { const [a, b, st] = v.split(","); return one(RI_W, RI_H, (g) => drawRing(g, { a: forma(+a!), b: forma(+b!), pa: st === "fuori" ? 4 : 3, pb: st === "fuori" ? 9 : 5, la: st ? 0.8 : 0, lb: st ? 0.7 : 0, armsA: st ? 0.8 : 0, armsB: 0, hit: st === "colpo" ? "b" : null, down: st === "terra" ? "b" : null, out: st === "fuori" ? "b" : null, cheer: st ? 1 : 0.1, seed: 5 }, 3100)); });
  throw new Error(what);
}
