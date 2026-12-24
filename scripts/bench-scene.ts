// Un apparecchio sul banco senza un server: per guardare i disegni, per le prove e per le figure.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { GEAR_IDS, MODELS, TOOL_IDS, outsOf, parOf, modelById, solve, type BenchView, type Faults, type Gem, type JobKind, type SetKey, type UnitView } from "../shared/bench.ts";

/** Un apparecchio con i guasti già scoperti dalla lente. */
export function unita(model: string, faults: Faults = {}, over: Partial<UnitView> = {}): UnitView {
  const m = modelById.get(model)!;
  return {
    id: "u1", model, min: 14, par: parOf(m, 2), outs: outsOf(m, faults), reads: [], seen: [], signs: Object.fromEntries(Object.entries(faults).map(([k, f]) => [k, { says: "", f }])), hot: null, done: [], wrong: 0, shocks: 0, blown: 0, joints: [], safe: true, tested: true,
    iron: { ms: 1500, lo: 50, hi: 70 }, shell: "origine", led: "ambra", sticker: "nessuno", mods: [], gem: null, stars: 0, fixed: false, from: "cliente", at: 0, cost: 0, thing: null, used: false, value: 0, ...over,
  };
}
/** «a=corto+b=ossido» in guasti. */
export const guasti = (t = ""): Faults => Object.fromEntries(t.split("+").filter(Boolean).map((x) => x.split("="))) as Faults;
export const acceso = (u: UnitView, f: Faults) => solve(modelById.get(u.model)!, f);

/** Il banco di chi ha comprato tutto, o niente: «ora,pieno|nudo,arredo=scelta+…». */
export function banco(a: string[]) {
  const [hour = "20", kit = "pieno", over = ""] = a;
  const full = kit !== "nudo";
  const setup = { tappeto: "verde", lume: "braccio", tazza: "bianca", muro: "pannello", insegna: "cartone", amico: full ? "gatto" : "nessuno", ...Object.fromEntries(over.split("+").filter(Boolean).map((x) => x.split("="))) } as Record<SetKey, string>;
  const kinds: JobKind[] = ["ripara", "dati", "stima", "rifai"];
  const jobs = (full ? ["girasole", "bip", "astro", "tostino"] : ["rondine"]).map((m, i) => ({ id: `j${i}`, kind: kinds[i]!, unit: unita(m, {}, { id: `u${i}` }) }));
  const shelf = full ? [unita("cubo", {}, { id: "s1", fixed: true, value: 900, shell: "menta", sticker: "stella" }), unita("robi", {}, { id: "s2", fixed: true, value: 800, gem: "oro" as Gem })] : [];
  return { hour: +hour, setup, tools: full ? TOOL_IDS : TOOL_IDS.slice(0, 3), gear: full ? GEAR_IDS : [], sign: full ? "Funziona ancora" : "Cose rotte", jobs, shelf } as unknown as BenchView & { hour: number };
}
export function piazza(a: string[]) {
  const [city = "Roma", h = "18", w = "sereno", feriale] = a;
  const rows = Array.from({ length: feriale ? 3 : 8 }, (_, i) => ({ id: `r${i}`, model: MODELS[(i * 5 + city.length * 3) % MODELS.length]!.id, shell: i % 4 === 2 ? "menta" : "origine", gem: null, sold: i === 4 }));
  return { city, hour: +h, w, market: !feriale, rows };
}
export function fila(a: string[]) {
  const [h = "11", w = "sereno", n = "5"] = a;
  const rows = RESIDENTS.slice(+h * 3, +h * 3 + +n).map((r, i) => ({ id: `o${i}`, model: MODELS[(i * 7 + +h) % MODELS.length]!.id, face: { id: r.id, sex: r.sex } }));
  return { hour: +h, w, sign: "Funziona ancora", rows };
}
