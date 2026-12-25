// Le scene del centralino senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { KIT_KEYS, SETUP, SET_KEYS, shiftBot, shiftSpec, judgeShift, litOf, type BeatKind, type Kit, type MaskId, type Mood, type SceneId, type SetKey } from "../shared/calls.ts";
import type { RoomView, ShiftFx, drawCall } from "../client/src/calls-art.ts";

/** «ora,meteo,attrezzi da 0 a 3,acceso|chiamata|ascolto|spento|buio,spie,arredo=scelta+…»: la stanza. */
export function centralino(a: string[]): RoomView {
  const [h = "21", sky = "sereno", kit = "1", on = "acceso", rings = "2", set = ""] = a;
  const k = Math.max(0, Math.min(3, +kit));
  const pick = Object.fromEntries(set.split("+").filter(Boolean).map((x) => x.split("=")));
  const setup = Object.fromEntries(SET_KEYS.map((s) => [s, pick[s] ?? Object.keys(SETUP[s].opts)[k]!])) as Record<SetKey, string>;
  return { setup, kit: Object.fromEntries(KIT_KEYS.map((q) => [q, k])) as Kit, hour: +h, sky, open: on !== "spento", rings: +rings, live: on === "chiamata", tapped: on === "ascolto", hush: on === "buio" };
}
/** «luogo,ora,meteo,maschera,umore,che cosa c'è sotto,volto,seme»: la telefonata. */
export function telefonata(a: string[]): Parameters<typeof drawCall>[1] {
  const [scene = "casa", h = "19", sky = "sereno", mask = "pacco", mood = "sereno", kind = "sfogo", who = "12", seed = "77"] = a;
  const r = RESIDENTS[+who % RESIDENTS.length]!;
  return { scene: scene as SceneId, hour: +h, sky, mask: mask as MaskId, mood: mood as Mood, kind: kind === "-" ? null : (kind as BeatKind), face: { id: r.id, sex: r.sex }, seed: +seed, bel: 40, band: mood === "brusco" ? 3 : mood === "teso" ? 2 : 0, talk: "loro" };
}
/** «secondo,seme»: il turno a metà, con una mano attenta. */
export function turno(a: string[]) {
  const [at = "20", seed = "5"] = a;
  const spec = shiftSpec(+seed);
  const t = +at;
  const done = shiftBot(spec).filter(([x]) => x < t);
  const marks = judgeShift(spec, done).marks;
  const fx: ShiftFx = done.map(([x, slot, to]) => ({ t: x, slot, to, ok: true }));
  const sel = Array.from({ length: 6 }, (_, i) => i).find((i) => litOf(spec, marks, t, i) >= 0) ?? null;
  return { spec, t, marks, sel, fx };
}
