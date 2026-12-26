// Da dove vengono le reti che leggono numeri: quaranta corsie, e in ognuna una rete nasce, parla per qualche settimana e poi tace,
// lasciando il posto alla prossima. Nessuno stato: chiunque, in qualunque momento, trova le stesse. Regole: shared/numbers.ts.
import { DAY, FORMAT_IDS, HOP_IDS, LANG_IDS, OWNERS, OWNER_IDS, RULE_IDS, TOOL_IDS, VICE_IDS, VOICE_IDS, WAY_IDS, airingsOn, dayOf, frac, mark, type Airing, type FormatId, type Grade, type HopId, type KeyId, type LangId, type Net, type OwnerId, type RuleId, type ViceId } from "../shared/numbers.ts";
import { lonOf } from "../shared/air.ts";
import { TOWNS } from "./crowd-gen.ts";

export const LANES = 40;
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
/** Le prime tre corsie ronzano; le altre parlano a orario. */
const BUZZ = 3;
const SEA = new Set(["New York", "Los Angeles", "Miami", "Vancouver", "L'Avana", "Lima", "Buenos Aires", "Rio de Janeiro", "Lisbona", "Dublino", "Helsinki", "Stoccolma", "Istanbul", "Atene", "Lagos", "Dakar", "Casablanca", "Accra", "Luanda", "Dubai", "Mumbai", "Karachi", "Singapore", "Giacarta", "Manila", "Hong Kong", "Shanghai", "Tokyo", "Osaka", "Sydney", "Perth", "Auckland", "Brisbane"]);
const SIXTY = new Set(["New York", "Los Angeles", "Chicago", "Toronto", "Città del Messico", "Miami", "Vancouver", "Houston", "Denver", "Montréal", "Atlanta", "L'Avana", "Bogotá", "Lima", "San Paolo", "Caracas", "Rio de Janeiro", "Manaus", "Riad", "Manila", "Seul", "Osaka"]);
/** Quanto è insolita: la somma di quello che la rende diversa dalle altre. */
function gradeOf(n: Pick<Net, "format" | "voice" | "rule" | "hop" | "key" | "owner" | "tool">): Grade {
  let q = 0;
  if (["ibrido", "parole", "melodia"].includes(n.format)) q += 1; if (["bimba", "coro", "doppia", "dado", "sussurro"].includes(n.voice)) q += 1;
  if (["finale", "luna", "quinto"].includes(n.rule)) q += 1; if (["eco", "sigla", "salto"].includes(n.hop)) q += 1; if (["automa", "solitudine", "gioco"].includes(n.owner)) q += 2; if (["sega", "fischio", "chitarra"].includes(n.tool)) q += 1; if (n.key === "libro" || n.key === "traffico") q += 1;
  return q <= 1 ? 1 : q === 2 ? 2 : q === 3 ? 3 : q <= 5 ? 4 : 5;
}
function make(lane: number, g: number, born: number, dies: number): Net {
  const id = `n${lane}.${g}`, f = (k: string) => frac(`${id}:${k}`), buzz = lane < BUZZ;
  const owner: OwnerId = from(OWNER_IDS.filter((o) => o !== "ignoto"), `${id}:chi`), lost = !buzz && f("muto") < 0.026, key: KeyId = lost ? "muto" : from(WAY_IDS, `${id}:key`);
  const format: FormatId = buzz ? "ronzio" : from(FORMAT_IDS.filter((x) => x !== "ronzio"), `${id}:formato`), voice = format === "morse" ? "mano" as const : from(VOICE_IDS.filter((v) => v !== "mano"), `${id}:voce`);
  const lang: LangId = format === "morse" ? "nessuna" : from(LANG_IDS.filter((l) => l !== "nessuna"), `${id}:lingua`), rule: RuleId = from(RULE_IDS, `${id}:regola`), hop: HopId = buzz ? "fissa" : from(HOP_IDS, `${id}:salti`);
  const town = from(TOWNS, `${id}:luogo`), many = ["finale", "coppia", "festivi", "terzo"].includes(rule) ? 7 : rule === "ogni" ? 4 : 5, turns: number[] = [];
  for (let i = 0; turns.length < many && i < 60; i += 1) { const t = mark(`${id}:turno:${i}`) % 70; if (turns.every((x) => Math.abs(x - t) > 3)) turns.push(t); }
  const freqs = Array.from({ length: 6 }, (_, i) => Math.round((3300 + i * 2050 + f(`f${i}`) * 1900) / 5) * 5), vices: ViceId[] = [];
  // il ronzio della corrente dice sempre la verità; gli altri vizi si scelgono fra quelli possibili in quel posto
  vices.push(owner === "mercanti" || owner === "gioco" ? "generatore" : SIXTY.has(town.city) ? "rete60" : "rete50");
  const can = VICE_IDS.filter((v) => !["rete50", "rete60", "generatore"].includes(v) && (SEA.has(town.city) || !["gabbiani", "sirena"].includes(v)) && (Math.abs(town.lat) < 28 || v !== "zanzare") && (lost || v !== "silenzio"));
  for (let i = 0; vices.length < 4 && i < 20; i += 1) { const v = from(can, `${id}:vizio:${i}`); if (!vices.includes(v)) vices.push(v); }
  const tool = from(TOOL_IDS, `${id}:strumento`), base = { format, voice, rule, hop, key, owner, tool };
  return { id, seed: mark(id), code: "", born, dies, ...base, lang, owner: lost ? "ignoto" : owner, grade: lost ? 6 : gradeOf(base), p: mark(`${id}:p`) % 10, turns: turns.sort((a, b) => a - b), freqs, twin: 760 + (mark(`${id}:twin`) % 9) * 85, call: String(100 + (mark(`${id}:sigla`) % 99_900)).padStart(5, "0"), vices, nulls: 0.08 + f("vuoti") * 0.2, city: town.city, lat: town.lat, lon: lonOf(town.x), kw: OWNERS[owner].kw * (0.8 + f("kw") * 0.5) };
}
const memo = new Map<string, Net>();
/** La rete che occupa una corsia in un certo momento. Le vite vanno da tre a undici settimane. */
export function laneAt(lane: number, ms: number): Net {
  const span = Math.round(21 + frac(`corsia:${lane}`) * 56), shift = Math.floor(frac(`fase:${lane}`) * span), d = dayOf(ms) + shift, g = Math.floor(d / span), id = `n${lane}.${g}`;
  let n = memo.get(id);
  if (!n) { const born = (g * span - shift) * DAY; n = make(lane, g, born, born + span * DAY); n.code = `${{ inglese: "E", tedesco: "G", russo: "S", polacco: "S", ceco: "S", nessuna: "M" }[n.lang as string] ?? "V"}${String(100 + lane * 20 + ((g * 7 + lane * 3) % 20)).padStart(2, "0")}`; if (memo.size > 4000) memo.clear(); memo.set(id, n); }
  return n;
}
export const netsAt = (ms: number): Net[] => Array.from({ length: LANES }, (_, i) => laneAt(i, ms));
/** Una rete dal suo nome, anche se nel frattempo ha smesso. */
export function netById(id: string): Net | null {
  const q = /^n(\d{1,2})\.(\d{1,6})$/.exec(id); if (!q) return null; const lane = Number(q[1]), g = Number(q[2]); if (lane >= LANES) return null;
  const span = Math.round(21 + frac(`corsia:${lane}`) * 56), shift = Math.floor(frac(`fase:${lane}`) * span); return laneAt(lane, (g * span - shift) * DAY + 1000);
}
/** Tutte le trasmissioni di un giorno, di chi è vivo quel giorno. */
const days = new Map<number, Airing[]>();
export function dayAirings(day: number): Airing[] { let l = days.get(day); if (!l) { l = netsAt(day * DAY + DAY / 2).flatMap((n) => airingsOn(n, day)); if (days.size > 60) days.clear(); days.set(day, l); } return l; }

// ------------------------------------------------------------------ quello che dicono
const five = (s: string) => String(mark(s) % 100_000).padStart(5, "0");
/** Un messaggio vuoto: succede, ed è normale. Dopo un arresto sono tutti così. */
export const isNull = (n: Net, day: number, k: number) => frac(`${n.id}:${day}:${k}:vuoto`) < n.nulls;
export function groupsOf(n: Net, day: number, k: number, empty: boolean): string[] {
  if (empty) return Array.from({ length: 10 }, () => "00000");
  const key = `${n.id}:${day}:${k}`, l = Array.from({ length: 10 }, (_, i) => five(`${key}:g${i}`));
  if (n.key === "riuso") l[0] = five(`${n.id}:pagina:${mark(key) % 3}`);
  if (n.key === "data") l[0] = `${String(new Date(day * DAY).getUTCDate()).padStart(2, "0")}${l[0]!.slice(2)}`;
  if (n.key === "libro") for (let i = 0; i < 10; i += 1) l[i] = `${String(1 + (mark(`${key}:p${i}`) % 212)).padStart(3, "0")}${1 + (mark(`${key}:r${i}`) % 9)}${1 + (mark(`${key}:w${i}`) % 9)}`;
  if (n.key === "pigro") return l.map((g) => { let o = ""; for (const c of g) { let d = Number(c); if (o && Number(o.at(-1)) === d) d = (d + 7) % 10; if (d === 0) d = 7; if (o && Number(o.at(-1)) === d) d = 3; o += d; } return o; });
  return l;
}
