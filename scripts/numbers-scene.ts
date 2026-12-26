// Quadri di prova per numbers-shots.ts e smoke-numbers-art.ts.
import { GEAR_IDS, driftOf, type Signal } from "../shared/numbers.ts";
import * as R from "../client/src/numbers-room.ts";
import * as F from "../client/src/numbers-fall.ts";
import type { Tela } from "./sky-shots.ts";
type One = (w: number, h: number, f: (g: never) => void) => Tela;
export const stanza = (o: Partial<R.RoomView> = {}): R.RoomView => ({ hour: 23, w: "sereno", city: "Lisbona", gear: [...GEAR_IDS], khz: 6900, on: 1, tapes: 2, sheets: 8, pins: [{ x: 0.5, y: 0.3 }, { x: 0.3, y: 0.4 }], marks: 19, cases: 12, mail: true, ...o });
const sg = (khz: number, q: number, kind: Signal["kind"], even: boolean, w: number, net: string | null = null, done = false): Signal => ({ id: `${khz}`, khz, q, kind, even, w, till: 0, net, done });
export const segnali: Signal[] = [sg(3600, 0.6, "musica", false, 9), sg(4625, 0.8, "ronzio", true, 2), sg(5470, 0.5, "voce", false, 6), sg(6900, 0.9, "voce", true, 6, "n5.1"), sg(8200, 0.4, "disturbo", false, 14), sg(9400, 0.7, "tasti", true, 2), sg(11200, 0.7, "dati", true, 5), sg(13300, 0.5, "tasti", false, 2, null, true)];
export async function quadri(what: string, voci: string[], one: One): Promise<Tela[]> {
  if (what === "stanza") return [stanza(), stanza({ hour: 12, gear: [], sheets: 2, cases: 0, mail: false, tapes: 0 }), stanza({ hour: 19.5, w: "pioggia", gear: ["filo", "nastri"] }), stanza({ hour: 7, w: "neve", gear: ["telaio", "lampada"] })].slice(0, Number(voci[0] ?? 4)).map((v) => one(R.NR_W, R.NR_H, (g) => R.drawRoom(g, v, 900)));
  if (what === "attrezzi") return GEAR_IDS.map((k, i) => one(R.NG_W, R.NG_H, (g) => R.drawTool(g, `${k}|${i === 4 ? 0 : 1}`)));
  if (what === "cascata") return [[3000, 18000], [5500, 9500], [6600, 7200]].map(([lo, hi]) => one(F.WF_W, F.WF_H, (g) => F.drawFall(g, { lo: lo!, hi: hi!, at: 6900, signals: segnali, band: [3000, 7500], noise: 0.2 }, 90_000)));
  if (what === "mano") return [0, 1].map((k) => one(F.HA_W, F.HA_H, (g) => F.drawHand(g, { seed: "prova", q: k ? 0.3 : 0.9, hand: driftOf("prova").slice(0, 8).map((x, i) => x + (i % 5 === 3 ? 0.5 : 0.05)), i: 8.4, now: driftOf("prova")[8]! + k * 0.5, wide: 0.05 }, 900)));
  return (await import("./numbers-scene2.ts")).altri(what, voci, one);
}
