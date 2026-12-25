// Le scene del furgone senza un server: per guardare i disegni, per le prove e per le figure.
import type { Weather } from "../shared/crowd.ts";
import type { Land } from "../shared/travel.ts";
import { HZ, MODELS, MODS, driveBot, driveStart, driveTick, trackOf, type DriveSpec, type ModId, type ModelId, type Slot, type PatternId, type SignId } from "../shared/van.ts";
import type { YardView } from "../client/src/van-art.ts";
import type { RoadScene } from "../client/src/van-road.ts";
import type { StakeScene } from "../client/src/van-stake.ts";
import type { PressScene } from "../client/src/van-press.ts";
import type { CoverId } from "../shared/loners.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";
import type { RoomView } from "../client/src/van-room.ts";

const CITIES = ["Roma", "Milano", "Parigi", "Londra", "Tokyo", "Oslo", "Cairo", "Lima", "Berlino", "Madrid", "Praga", "Vienna"];
/** «modello,ora,meteo,città,insegna,motivo,colore,rifinitura,ruote,sporco,stato»: il cortile. */
export function cortile(a: string[]): YardView {
  const [m = "pagnotta", h = "11", sky = "sereno", city = "Roma", sign = "niente", pat = "", body = "", trim = "", wheels = "", dirt = "8", on = ""] = a;
  const p = MODELS[m as ModelId].paint;
  return { van: { model: m as ModelId, paint: { body: body || p.body, trim: trim || p.trim, pattern: (pat || p.pattern) as PatternId, wheels: wheels || p.wheels }, sign: (sign || "niente") as SignId, dirt: +dirt, stickers: CITIES, name: on === "nome" ? "Gina" : "" }, city, hour: +h, sky, open: on !== "telo", here: true, parabola: on === "parabola", tent: on === "tenda", road: on === "via" };
}
/** «modello,ora,meteo,città,pezzo+pezzo+…,carico»: l'interno. */
export function interno(a: string[]): RoomView {
  const [m = "pagnotta", h = "20", sky = "sereno", city = "Roma", kit = "", load = "0"] = a;
  const slots: Slot[] = Array(MODELS[m as ModelId].cells).fill(null);
  let i = 0;
  for (const k of kit.split("+").filter(Boolean)) { if (k !== "-") { slots[i] = k as ModId; if (MODS[k as ModId].w === 2) slots[i + 1] = "="; } i += k === "-" ? 1 : MODS[k as ModId].w; }
  return { model: m as ModelId, paint: MODELS[m as ModelId].paint, slots: slots.slice(0, MODELS[m as ModelId].cells), hour: +h, sky, city, load: +load, moving: false };
}
/** «paese,ora,meteo,modello,secondi,seme,da,a»: al volante, dopo un po' di strada fatta bene. */
export function guida(a: string[]): RoadScene {
  const [lands = "campi", h = "12", sky = "sereno", m = "pagnotta", secs = "14", seed = "5", from = "Roma", to = "Milano"] = a;
  const d = MODELS[m as ModelId];
  const spec: DriveSpec = { seed: +seed, lands: lands.split("+") as Land[], hour: +h, sky: sky as Weather, vmax: d.vmax, acc: d.acc, grip: d.grip, brake: d.brake, tough: d.tough, siren: m === "sirena", hard: 0.5 };
  const track = trackOf(spec), st = driveStart(track), input = driveBot(spec);
  let i = 0, key = 0;
  while (!st.end && st.t < +secs * HZ) { while (i < input.length && input[i]![0] <= st.t) (key = input[i]![1]), (i += 1); driveTick(spec, track, st, key); }
  return { spec, track, st, frac: 0, van: { model: m as ModelId, paint: d.paint, sign: "niente", dirt: 12, stickers: CITIES, name: "" }, from, to, steer: (key & 2 ? 1 : 0) - (key & 1 ? 1 : 0) };
}
/** «città,ora,meteo,pezzo+pezzo,attenzione,stato,seme»: una veglia; stato: niente, bussa, ronda, gatto. */
export function veglia(a: string[]): StakeScene {
  const [city = "Roma", h = "21", sky = "sereno", kit = "", att = "20", st = "", seed = "7"] = a;
  const l = [0, 1, 2, 3].map((i) => RESIDENTS[(+seed * 31 + i * 17) % 365]!), face = (i: number) => ({ id: l[i]!.id, sex: l[i]!.sex });
  const th = (id: string, k: "gente" | "sede" | "segnale" | "pattuglia" | "gatto", pid: string | null) => ({ id, k, sense: null, pid, name: "", trade: "", face: null, text: "", ttl: 3, diff: 1, odds: 80, have: [], why: null });
  return { v: { city, lone: st === "rivista", hour: +h, folk: l.map((r) => ({ id: r.id, name: r.name, handle: null, trade: r.trade.label, act: "strada", place: null, trust: 0, face: { id: r.id, sex: r.sex }, story: false })), things: [th("a", "gente", l[1]!.id), th("b", "sede", null), th("c", "segnale", null), ...(st === "ronda" ? [th("d", "pattuglia", null)] : st === "gatto" ? [th("e", "gatto", null)] : [])], knock: st === "bussa" ? { who: { id: l[2]!.id, name: l[2]!.name, trade: "", city, face: face(2) }, text: "", opts: [] } : null, att: +att, low: false, seed: +seed, turn: 6, watt: 14 }, sky: sky as Weather, day: 20600, slots: kit.split("+").filter(Boolean) as Slot[], pick: "a", body: "#ecd9ae" };
}
/** «città,ora,meteo,stato(noi|chiuso|strada)»: il piazzale della rivista. */
export const piazzale = (a: string[]): PressScene => ({ city: a[0] || null, hour: +(a[1] ?? 21), sky: a[2] || "sereno", who: (a[3] ?? "noi") === "noi", road: a[3] === "strada", pick: a[4] ?? null });
/** «copertina,numero,seme». */
export const copertina = (a: string[]) => ({ cover: (a[0] ?? "citta") as CoverId, n: +(a[1] ?? 206), seed: +(a[2] ?? 12345678) });
