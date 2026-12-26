// Quello che serve a guardare terrazza, carta, caccia e icone in Node: vedi sky-shots.ts.
//   tetto "ora,sole,tempo,quanti strumenti,guaio,città" · carta "strato,ore" · caccia "seme,turni,ora,nastro" · icone
import { WEATHER, type Weather } from "../shared/crowd.ts";
import { chaseBot, chaseStep, newChase, TOOL_IDS, TROUBLES, type Frame, type TroubleId } from "../shared/sky.ts";
import { bend, riskOf } from "../shared/air.ts";
import { airAt, cellsAt, kpAt, placeOf } from "../server/air-gen.ts";
import { TOWNS, townByName } from "../server/crowd-gen.ts";
import * as A from "../client/src/sky-art.ts";
import type { Tela } from "./sky-shots.ts";

export const T0 = Date.UTC(2026, 11, 26, 14);
export function carta(a: string[]): A.CartaView {
  const h = +(a[1] || 0), ms = T0 + h * 3600_000, cells = cellsAt(ms);
  const frame: Frame = { h, cells, kp: kpAt(ms), towns: TOWNS.map((t) => { const x = airAt(placeOf(t), ms); return [t.city, x.w, Math.round(x.t), x.wind, x.dir, x.rain, riskOf(x).level]; }) };
  return { frame, ms, layer: (a[0] || "cielo") as A.Layer, pick: "Roma", towns: TOWNS, key: `k${h}` };
}
export function tetto(a: string[]): A.TettoView {
  const w = (a[2] || "sereno") as Weather, n = +(a[3] || 12), city = a[5] || "Roma";
  return { city, hour: +(a[0] || 13), sun: +(a[1] || 40), moon: 0.35, air: bend(airAt(placeOf(townByName.get(city)!), T0), w), seed: 42, probe: true, kp: 5, tools: TOOL_IDS.slice(0, n).map((id, i) => ({ id, bad: a[4] === "tutti" ? (Object.keys(TROUBLES)[i % 8] as TroubleId) : ((a[4] || null) as TroubleId | null) })) };
}
export function caccia(a: string[]): A.CacciaView { let c = newChase(+(a[0] || 7)); for (let i = 0; i < +(a[1] || 0) && !c.over; i += 1) c = chaseStep(c, chaseBot(c))!; return { c, hour: +(a[2] || 17), city: "Austin", tape: Boolean(a[3]), over: null }; }
export async function altre(what: string, voci: string[], one: (w: number, h: number, f: (g: Tela) => void) => Tela): Promise<Tela[]> {
  if (what === "icone") return (Object.keys(WEATHER) as Weather[]).flatMap((w) => [false, true].map((n) => one(A.WX_W, A.WX_H, (g) => A.drawWx(g, w, n))));
  return voci.map((v) => { const a = v.split(","); return what === "carta" ? one(A.CARTA_W, A.CARTA_H, (g) => A.drawCarta(g, carta(a), 1000)) : what === "tetto" ? one(A.TETTO_W, A.TETTO_H, (g) => A.drawTetto(g, tetto(a), 1300)) : one(A.CACCIA_W, A.CACCIA_H, (g) => A.drawCaccia(g, caccia(a), 1210)); });
}
