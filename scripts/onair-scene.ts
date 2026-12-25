// Le scene della radio pirata senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { DISCS } from "../server/onair-text.ts";
import { KIT_KEYS, SETUP, SET_KEYS, liveBot, liveSpec, type Genre, type Kit, type PlaceId, type SetKey, type ShowId } from "../shared/onair.ts";
import type { LiveFx, StudioView } from "../client/src/onair-art.ts";

const volto = (i: number) => { const r = RESIDENTS[i % RESIDENTS.length]!; return { id: r.id, sex: r.sex } as StudioView["guest"]; };
/** «posto,ora,meteo,attrezzi da 0 a 3,acceso|spento|bussano,arredo=scelta+…,ospite»: lo studio. */
export function studio(a: string[]): StudioView {
  const [place = "soffitta", h = "21", sky = "sereno", kit = "1", on = "acceso", set = "", guest = ""] = a;
  const k = Math.max(0, Math.min(3, +kit));
  const pick = Object.fromEntries(set.split("+").filter(Boolean).map((x) => x.split("=")));
  const setup = Object.fromEntries(SET_KEYS.map((s) => [s, pick[s] ?? Object.keys(SETUP[s].opts)[k % Object.keys(SETUP[s].opts).length]!])) as Record<SetKey, string>;
  return { place: place as PlaceId, setup, kit: Object.fromEntries(KIT_KEYS.map((q) => [q, k])) as Kit, hour: +h, sky, on: on !== "spento", power: on === "spento" ? 0 : Math.max(1, k), discs: 8 + k * 20, letters: 1 + k, guest: guest ? volto(+guest) : null, genre: (["jazz", "sintetica", "notturna", "disco"] as Genre[])[k]!, raid: on === "bussano", ring: on === "bussano" ? 100 : 20, short: k === 3 };
}
/** «secondo,programma,genere,seme»: la diretta a metà, condotta da una mano attenta. */
export function diretta(a: string[]) {
  const [at = "14", s = "musica", g = "jazz", seed = "7"] = a;
  const spec = liveSpec(+seed, s as ShowId, g as Genre, { mic: 1, mixer: 1, piatti: 1, antenna: 1 });
  const t = +at;
  const input = liveBot(spec);
  const marks = spec.cues.map((c) => (c.t < t - 0.1 ? 1 : 0));
  const fx: LiveFx = spec.cues.filter((c) => c.t < t && t - c.t < 0.35).map((c) => ({ t: c.t, k: c.k, m: 2 }));
  const knob = input.knob.findLast(([x]) => x <= t)?.[1] ?? 0;
  return { spec, t, knob, marks, fx };
}
export const copertina = (i: number) => { const d = DISCS[i % DISCS.length]!; return `${d.id}:${d.g}:${d.rare}`; };
