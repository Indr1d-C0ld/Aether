// Le scene di «Doppia vita» senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { JOB_IDS, OUTFIT_IDS, TRICK_IDS, faceOf, type PlaceId } from "../shared/alias.ts";
import type { OutFx, OutView, StanzaView } from "../client/src/alias-art.ts";

const face = (i: number) => { const r = RESIDENTS[i % RESIDENTS.length]!; return { id: r.id, sex: r.sex }; };
/** «posto,ora,meteo,chi 0-…,momento|-»: un'uscita. */
export function uscita(a: string[]): { v: OutView; fx: OutFx } {
  const [place = "bar", h = "18", sky = "sereno", who = "0", fx = "-"] = a, q = +who;
  return { v: { place: place as PlaceId, seed: 41 + q * 13, hour: +h, sky, me: { volto: q % 12, trick: TRICK_IDS[(q * 3 + 1) % 8]!, outfit: OUTFIT_IDS[(q * 3 + 2) % 10]! }, job: JOB_IDS[q % 12]!, cast: [face(8 + q * 7), face(33 + q * 5), face(70 + q * 3), face(115 + q)], talk: 0, doubt: fx === "no" ? 80 : 0 }, fx: fx === "-" ? null : { k: fx as "ok", at: 0 } };
}
/** «ora,meteo,quante cose hai,volto,trucco,vestito,fili»: la stanza. */
export function camera(a: string[]): StanzaView {
  const [h = "20", sky = "sereno", n = "10", volto = "1", trick = "2", outfit = "2", risk = "2"] = a;
  return { hour: +h, sky, seed: 5, guise: { volto: +volto, trick: TRICK_IDS[+trick]!, outfit: OUTFIT_IDS[+outfit]! }, job: "case", tricks: TRICK_IDS.slice(0, Math.max(1, Math.min(8, +n))), outfits: OUTFIT_IDS.slice(0, Math.max(1, +n)), pins: n === "1" ? [] : [2, 3, 6].map((t, i) => ({ face: faceOf(+volto, TRICK_IDS[t]!), doubt: i * 40, worn: i === 0 })), risk: +risk, notes: 2 };
}
