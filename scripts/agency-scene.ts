// Le scene dell'agenzia senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { GEAR_IDS, SETUP, type SceneView, type SetKey, type StreetSet } from "../shared/agency.ts";
import type { OfficeView } from "../client/src/agency-office.ts";
import { press, stakePlan, tailBot, tailPlan, tailStart, tick, type TailSpec } from "../shared/agency-play.ts";
import { ACTS, type StakeView } from "../client/src/agency-stake.ts";
import type { TailView } from "../client/src/agency-tail.ts";

const via = (city = "Roma", h = "18", weather = "sereno"): StreetSet => ({ city, hour: +h, day: 20_600, weather });
const volto = (i: number) => { const r = RESIDENTS[i % RESIDENTS.length]!; return { id: r.id, sex: r.sex } as TailView["face"]; };
/** «città,ora,meteo,decimo di secondo,seme,trench»: un pedinamento a metà, con chi pedina bene. */
export function pedina(a: string[]): Omit<TailView, "frac"> {
  const [city, h, w, at = "200", seed = "7", trench = "1"] = a;
  const spec: TailSpec = { seed: +seed, see: 190, lose: 238, coat: 0.8, crowd: 1, paper: +seed % 2 === 0, soft: false, does: ["mano:sinistra", "vizio:gomma", "mezzo:bici"] };
  const plan = tailPlan(spec), st = tailStart(spec), keys = tailBot(spec);
  let i = 0, me = 0;
  while (!st.end && st.t < +at) { while (i < keys.length && keys[i]![0] <= st.t) press(spec, plan, st, keys[i]![1]), (i += 1); me = st.me; tick(spec, plan, st); }
  return { street: via(city, h, w), spec, plan, st, prev: { me }, face: volto(+seed * 11), trench: trench === "1", flash: null };
}
/** Il primo decimo in cui la persona seguita fa una certa cosa. */
export const quando = (seed: number, k: "fa" | "volta") => tailPlan(pedina(["Roma", "12", "sereno", "0", String(seed)]).spec).segs.find((g) => g.k === k)!.a + 8;

/** «città,meteo,seme,finestra guardata»: un appostamento; e «atto» da solo, per vederne uno per finestra. */
export function finestre(a: string[]): { v: StakeView; pick: number } {
  const [city = "Roma", w, seed = "5", pick = "5"] = a;
  const v: StakeView = { street: via(city, "22", w), seed: +seed, win: 5, face: volto(+seed * 13), events: stakePlan({ seed: +seed, win: 5, shots: 3, key: ["nasconde", "conta", "scrive"] }) };
  return { v, pick: +pick };
}
export function atti(from: number): { v: StakeView; pick: number } {
  const q = finestre(["Stoccolma", "sereno", String(from + 3)]);
  return { v: { ...q.v, events: Object.keys(ACTS).slice(from, from + 12).map((k, w) => ({ a: 0, b: 999, w, k, i: -1 })) }, pick: 0 };
}

/** «bottega|stanza,quale,x,y,seme,quanti già trovati»: il sopralluogo. */
export function buio(a: string[]) {
  const [k = "bottega", id = "libri", x = "200", y = "104", seed = "3", got = "2"] = a;
  const arts = ["fazzoletto", "chiave", "orma", "tazza", "nodo", "vetro", "biglietto", "gomitolo", "tesserino", "monete"];
  const spots = arts.map((q, i) => ({ i, x: 34 + i * 45, y: 96 + ((i * 13 + +seed * 7) % 28), k: q, got: i < +got }));
  return { v: { seed: +seed, room: { k, id }, spots, secs: 70, r: 30, left: null } as NonNullable<SceneView>, q: { x: +x, y: +y, k: 1, tap: null } };
}

/** «ora,meteo,pieno|nudo,casi,arredo=scelta+…»: l'ufficio. */
export function ufficio(a: string[]): OfficeView {
  const [h = "21", sky = "pioggia", kit = "pieno", n = "2", over = ""] = a;
  const setup = { ...Object.fromEntries(Object.entries(SETUP).map(([k, x]) => [k, Object.keys(x.opts)[0]!])), ...Object.fromEntries(over.split("+").filter(Boolean).map((x) => x.split("="))) } as Record<SetKey, string>;
  return { sign: "Il Filo Rosso", setup, gear: kit === "pieno" ? GEAR_IDS : [], hour: +h, sky, cases: +n, pinned: Array.from({ length: +n * 4 }, (_, i) => volto(i * 17 + 3)), client: kit === "vuoto" ? null : volto(+h * 7), second: +n > 0 };
}
