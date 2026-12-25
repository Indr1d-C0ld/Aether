// Le scene del tribunale senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { JUDGE_IDS, LAWYER_IDS, SUIT_IDS, type Tone } from "../shared/court.ts";
import type { AulaFx, AulaView, HallView } from "../client/src/court-art.ts";

const face = (i: number) => { const r = RESIDENTS[i % RESIDENTS.length]!; return { id: r.id, sex: r.sex }; };
/** «architettura 0-3,ora,meteo,umore -2…2 o misto,momento|-,arringa»: l'aula. momento: rotto, sbagliato, tono, vinta, persa */
export function udienza(a: string[]): { v: AulaView; fx: AulaFx } {
  const [k = "0", h = "10", sky = "sereno", mood = "misto", fx = "-", closing = "", who = "0"] = a;
  const n = +k, q = +who;
  return {
    v: { seed: 40 + n + q * 4, hour: +h, sky, judge: JUDGE_IDS[(n * 3 + q) % 8]!, witness: closing ? null : face(12 + n * 9 + q), fallen: fx === "rotto", jury: Array.from({ length: 7 }, (_, i) => ({ face: face(30 + i * 13 + n * 5 + q), mood: (mood === "misto" ? [2, -1, 1, 0, -2, 1, 0][i]! : +mood) as 0 })), lawyer: LAWYER_IDS[(n * 2 + q) % 9]!, suit: SUIT_IDS[(n + q) % 8]!, accused: n % 2 ? face(77 + n) : null, closing: Boolean(closing), calls: 3 },
    fx: fx === "-" ? null : { k: fx as "rotto", at: 0, tone: "cuore" as Tone },
  };
}
/** «ora,meteo,causa tua,giurato»: il corridoio. */
export function corridoio(a: string[]): HallView {
  const [h = "10", sky = "sereno", own = "1", duty = "1"] = a;
  return { hour: +h, sky, own: own === "1", live: own === "2", duty: duty === "1", people: [face(5), face(60), face(121)], seed: 31 };
}
