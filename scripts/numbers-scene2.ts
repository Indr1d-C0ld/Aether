import { FORMAT_IDS, OWNER_IDS, TOOL_IDS, type Fix, type Grade } from "../shared/numbers.ts";
import { bearingTo } from "../shared/hf.ts";
import { lonOf } from "../shared/air.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import * as M from "../client/src/numbers-map.ts";
import * as K from "../client/src/numbers-card.ts";
import type { Tela } from "./sky-shots.ts";
type One = (w: number, h: number, f: (g: never) => void) => Tela;
export const towns = TOWNS.map((t) => ({ city: t.city, lat: t.lat, lon: lonOf(t.x) }));
const at = (c: string) => towns.find((t) => t.city === c)!;
export const fascia = (from: string, to: string, off = 1, wide = 7): Fix => ({ city: from, lat: at(from).lat, lon: at(from).lon, deg: bearingTo(at(from), at(to)) + off, wide, n: 1 });
export const carta = (o: Partial<M.MapView> = {}): M.MapView => ({ ms: Date.UTC(2026, 11, 26, 18), fixes: [fascia("Lisbona", "Mumbai"), fascia("Tokyo", "Mumbai", -3, 9), fascia("Nairobi", "Mumbai", 2, 5)], towns, pick: "Mumbai", found: null, pins: [at("Lima")], ear: "Lisbona", ...o });
export const scheda = (i: number, o: Partial<K.CardOf> = {}): string => JSON.stringify({ seed: i * 7919 + 13, format: FORMAT_IDS[i % 8]!, voice: "maestra", lang: "inglese", tool: TOOL_IDS[i % 10]!, grade: ((i % 6) + 1) as Grade, owner: i % 11 === 10 ? null : OWNER_IDS[i % 9]!, code: `${"EGSVM"[i % 5]}${100 + i * 37}`, city: true, state: i === 8 ? "muta" : i === 7 ? "solo vuoti" : "in onda", ...o });
export async function altri(what: string, voci: string[], one: One): Promise<Tela[]> {
  if (what === "carta") return [carta(), carta({ fixes: [], pick: null, found: at("Oslo") ?? at("Lima"), ms: Date.UTC(2026, 11, 26, 6) })].map((v) => one(M.NM_W, M.NM_H, (g) => M.drawMap(g, v, 700)));
  if (what === "schede") return [...Array.from({ length: Number(voci[0] ?? 15) }, (_, i) => scheda(i)), scheda(20, { format: null, grade: null, tool: null })].map((v) => one(K.NC_W, K.NC_H, (g) => K.drawNet(g, v)));
  if (what === "casi") return [...K.CASE_IDS.map((k) => `${k}|1`), "neve|0"].map((k) => one(K.NA_W, K.NA_H, (g) => K.drawCase(g, k)));
  return [];
}
