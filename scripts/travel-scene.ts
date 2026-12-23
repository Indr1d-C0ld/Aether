// Un viaggio di prova per disegnarlo senza server: la linea, i passeggeri, il momento.
import { RESIDENTS, townByName } from "../server/crowd-gen.ts";
import type { Weather } from "../shared/crowd.ts";
import { HALT, LINES, SHEET, legMs, nearLand, sightById, SIGHT_MS, type Land, type TripView } from "../shared/travel.ts";
import type { SceneView } from "../client/src/travel-art.ts";

const dist = (a: string, b: string) => { const [p, q] = [townByName.get(a)!, townByName.get(b)!]; const dx = Math.abs(p.x - q.x); return Math.hypot(Math.min(dx, 320 - dx), p.y - q.y); };
export function viaggio(dep: string, from: string, sec: number, hour: number, weather: string, sight: string | null, more: Partial<TripView> = {}): { view: SceneView; now: number } {
  const now = 1_000_000_000;
  const fly = dep.startsWith("volo:");
  const l = LINES.find((x) => x.id === dep);
  if (!fly && !l) throw new Error(`linea ignota: ${dep}`);
  const kind = fly ? "aereo" : l!.kind;
  const stops = fly ? [from, dep.slice(5)] : l!.stops.slice(l!.stops.indexOf(from));
  const lands: Land[][] = fly ? [dist(from, stops[1]!) > 30 ? [nearLand(from), "mare", nearLand(stops[1]!)] : [nearLand(from), nearLand(stops[1]!)]] : l!.legs.slice(l!.stops.indexOf(from));
  const style = fly ? (dist(from, stops[1]!) < 24 ? "elica" : "jet") : l!.style;
  let t0 = now - sec * 1000;
  const legs = stops.slice(1).map((c, i) => { const ms = legMs(kind, dist(stops[i]!, c), SHEET[style].pace); const [p, q] = [townByName.get(stops[i]!)!, townByName.get(c)!]; const g = { from: stops[i]!, to: c, dep: t0, arr: t0 + ms, lands: lands[i]!, x0: p.x, x1: q.x, sky: weather as Weather, sky1: weather as Weather }; t0 += ms + HALT; return g; });
  const seed = [...dep].reduce((n, c) => n * 7 + c.charCodeAt(0), 5) % 9973;
  const pax = Array.from({ length: 7 }, (_, i) => { const r = RESIDENTS[(seed * 13 + i * 29) % RESIDENTS.length]!; return { who: { id: r.id, name: null, handle: null, trade: "", act: "", place: null, trust: 0, face: { id: r.id, sex: r.sex }, story: false }, from, to: stops.at(-1)!, on: true, talked: false, treated: false, hows: [], why: null, car: i < 4 ? 1 : i % 2 ? 0 : 2 }; });
  const s = sight && sightById.has(sight) ? { id: sight, at: now - SIGHT_MS * 0.5, until: now + SIGHT_MS * 0.5, seen: false, fresh: false } : null;
  const trip = sec < 0 ? null : ({ line: dep, kind, style, name: "", cls: "seconda", start: legs[0]!.dep, end: legs.at(-1)!.arr, legs, pax, mates: [], card: null, next: 0, log: [], sight: s, did: [], off: null, seed, ...more } as unknown as TripView);
  return { now, view: { kind, style, cls: "seconda", city: from, hour, at: now, weather: weather as Weather, trip, me: 7, pick: null, line: dep } };
}
