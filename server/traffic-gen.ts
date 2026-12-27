// Chi c'è in cielo. Circa quattromila macchine nascono dal seme, hanno una casa, un mestiere e un'età, e in ogni momento stanno da qualche parte.
// Nessuno stato: la stessa ora dà lo stesso cielo a tutti. Regole e modelli: shared/traffic.ts.
import {
  DAY, DOODLES, DOODLE_IDS, JOBS, LIVERY_IDS, MODELS, NICKS, OPS, QUIRKS, SHAPES, clamp, frac, mark, modelById, opById,
  type Field, type Grade, type JobId, type Livery, type LiveryId, type Model, type Op, type OpKind, type Pt, type ShapeId,
} from "../shared/traffic.ts";
import { hourAtLon, lonOf } from "../shared/air.ts";
import { ahead, bearingTo, kmApart, type Spot } from "../shared/hf.ts";
import { airAt, placeOf } from "./air-gen.ts";
import { TOWNS, localDay, townByName, type Town } from "./crowd-gen.ts";
import { flightsFrom as allFlights } from "./travel.ts";

export type OddKind = "orologio" | "quota" | "bussola" | "falso" | "copia" | "muto" | "disegno" | "sempre" | "lenta" | "vigilia";
export type Plane = {
  id: string; code: string; reg: string; model: Model; year: number; op: Op; old: Op | null; livery: Livery; nick: string; quirk: string; base: string; kind: "linea" | "casa" | "giramondo" | "strano"; job: JobId; num: number; born: number; dies: number; hours: number;
  odd: OddKind | null; day: number; /** solo per chi porta il codice di un'altra macchina */ of: string | null; /** da dove parte davvero il segnale di chi non esiste */ src: Pt | null; from: number; to: number; dood: string | null;
};
/** In quel momento, visto dalla città: chilometri a est e a nord. */
export type Fix = { x: number; y: number; alt: number; kmh: number; hdg: number; climb: -1 | 0 | 1; job: JobId; shape: ShapeId; to: string; since: number };
const YEAR = 2039, MIN = 60_000, H = 3600_000, TAU = Math.PI * 2;
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
const spots = new Map<string, Spot>(TOWNS.map((t) => [t.city, { lat: t.lat, lon: lonOf(t.x) }]));
export const spotOf = (c: string): Spot => spots.get(c)!;
export const CITY_IDS = TOWNS.map((t) => t.city);
const cityNo = new Map(CITY_IDS.map((c, i) => [c, i]));
const goMemo = new Map<string, string[]>();
const flightsFrom = (c: string): string[] => { let l = goMemo.get(c); if (!l) goMemo.set(c, (l = allFlights(c))); return l; };
const HUB = [...CITY_IDS].map((c) => ({ c, n: flightsFrom(c).length })).filter((x) => x.n >= 6).map((x) => x.c);

// ------------------------------------------------------------------ i campi intorno
const FIELD_NAMES = "Tre Pozzi|Colle Vento|Acquachiara|Sant'Elmo Alto|Le Saline|Campo Nord|Piana Grande|Ponte Rotto|La Cisterna|Fienile Vecchio|Cava Bianca|Due Mulini|Torre Spenta|Pratolungo|Idroscalo|Canneto|Bivio Sud|La Fornace|Quattro Venti|Monte Calvo|Riva Bassa|Il Vivaio|Casello 9|Lagoscuro|Terrarossa|Pietrafitta|Le Antenne|Boscofermo|Passo Corto|La Dogana Vecchia|Zuccherificio|Ferrovia Est|Isolotto|Campo dei Gelsi|Vallescura|Capolinea".split("|");
const fieldMemo = new Map<string, Field[]>();
/** Sei campi, tutti raggiungibili: piste, prati, un idroscalo. */
export function fieldsOf(city: string): Field[] {
  let l = fieldMemo.get(city); if (l) return l; const names = [...FIELD_NAMES].sort((a, b) => frac(`${city}:${a}`) - frac(`${city}:${b}`)), turn = frac(`${city}:giro`) * TAU;
  l = names.slice(0, 6).map((name, id) => { const z = `campo:${city}:${id}`, a = turn + (id / 6) * TAU + (frac(z) - 0.5) * 0.6, d = 28 + frac(`${z}:d`) * 62; return { id, name, x: Math.round(Math.sin(a) * d), y: Math.round(Math.cos(a) * d), run: Math.round((700 + frac(`${z}:r`) * 2900) / 50) * 50, lights: frac(`${z}:l`) < 0.6 }; });
  fieldMemo.set(city, l); return l;
}
export const windAloft = (city: string, ms: number): { dir: number; kmh: number } => { const a = airAt(placeOf(townByName.get(city)!), ms); return { dir: (a.dir + 14 + 360) % 360, kmh: Math.round(18 + a.wind * 2.3) }; };

// ------------------------------------------------------------------ una macchina
const W = [12, 6, 3, 1.4, 0.6, 0, 0];
const models = (ok: (m: Model) => boolean, z: string): Model => { const l = MODELS.filter((m) => ok(m) && W[m.rare]! > 0), tot = l.reduce((n, m) => n + W[m.rare]!, 0); let k = frac(z) * tot; for (const m of l) if ((k -= W[m.rare]!) <= 0) return m; return l[0] ?? MODELS[0]!; };
const opWith = (ok: (o: Op) => boolean, z: string): Op => { const l = OPS.filter(ok), tot = l.reduce((n, o) => n + o.w, 0); let k = frac(z) * tot; for (const o of l) if ((k -= o.w) <= 0) return o; return l[0] ?? OPS[0]!; };
const HEX = "0123456789ABCDEF";
/** Il codice comincia con il blocco del Paese in cui è immatricolata: qui, della città. */
const codeOf = (city: string, z: string) => { const b = (cityNo.get(city) ?? 0) + 16; return `${HEX[b >> 4]}${HEX[b & 15]}${[0, 1, 2, 3].map((i) => HEX[mark(`${z}:c${i}`) % 16]).join("")}`; };
const AB = "ABCDEFGHJKLMNPRSTUVWXYZ";
const regOf = (city: string, z: string) => `${AB[(cityNo.get(city) ?? 0) % 23]}${AB[Math.floor((cityNo.get(city) ?? 0) / 23) * 7 + 2]}-${[0, 1, 2, 3].map((i) => AB[mark(`${z}:r${i}`) % 23]).join("")}`;
const OP_FOR: Partial<Record<JobId, OpKind[]>> = { linea: ["linea"], posta: ["cargo"], misura: ["ditta"], taratura: ["servizio"], tempesta: ["servizio"], trapianto: ["servizio"], incendio: ["servizio"], sorveglianza: ["ombra"], scuola: ["club"], veleggio: ["club"], raduno: ["club"], affari: ["ditta"], pacchi: ["cargo"], ronda: ["servizio"], cantiere: ["ditta"], striscione: ["ditta"], campi: ["ditta"], traffico: ["ditta"], turisti: ["ditta", "piccola", "club"], tournee: ["ditta", "piccola"], vuoto: ["linea"], consegna: ["linea", "ditta"], prova: ["ditta"], ultimo: ["linea", "cargo"], sonda: ["servizio"] };
const OP_ONE: Partial<Record<JobId, string>> = { taratura: "tarature", tempesta: "meteo", sonda: "meteo", trapianto: "soccorso", incendio: "boschi", ronda: "guardia", campi: "agricola", striscione: "striscioni", misura: "catasto", prova: "prove", pacchi: "pacchi", giro: "doposcuola", veleggio: "veleggio" };
function make(id: string, base: string, job: JobId, kind: Plane["kind"], born: number, dies: number, now: number, fix: Partial<Plane> = {}): Plane {
  const r = (k: string) => frac(`${id}:${k}`), J = JOBS[job], day = Math.floor(now / DAY), one = OP_ONE[job];
  const okOp = (o: Op) => (one ? o.id === one : (OP_FOR[job] ?? ["linea"]).includes(o.kind)) && o.fams.some((f) => J.fams.includes(f) && MODELS.some((m) => m.fam === f && m.rare < 5));
  const first = fix.op ?? opWith(okOp, `${id}:comp`), model = fix.model ?? (job === "tempesta" ? modelById.get("nasone")! : job === "taratura" ? modelById.get("tarla")! : job === "sonda" ? modelById.get("sonda")! : job === "veleggio" ? models((m) => m.fam === "aliante", `${id}:mod`) : job === "trapianto" ? (r("t") < 0.6 ? modelById.get("trave")! : modelById.get("lama")!) : job === "ronda" ? modelById.get(r("t") < 0.75 ? "perlustratore" : "vedetta")! : job === "incendio" ? modelById.get("pellicano")! : models((m) => J.fams.includes(m.fam) && first.fams.includes(m.fam) && m.id !== "coriandolo" && (kind !== "linea" || m.kmh > 440), `${id}:mod`));
  // a un certo punto della vita, qualcuna cambia padrone
  const then = born + (dies - born) * (0.3 + r("quando") * 0.5), sold = !one && !fix.op && r("venduta") < 0.42 && now > then ? opWith((o) => okOp(o) && o.id !== first.id && o.fams.includes(model.fam), `${id}:poi`) : null, op = sold ?? first;
  const top = Math.min(YEAR, model.to), year = Math.round(model.from + (top - model.from) * (r("anno") ** 0.7)), old = clamp((YEAR - year) / 60), lk: LiveryId = fix.livery?.kind ?? (r("vernice") < 0.76 ? "solita" : sold && now < then + 90 * DAY ? "mista" : from(LIVERY_IDS, `${id}:vernice2`));
  const c: [string, string, string] = lk === "nuda" ? ["#b4bcc8", op.c[1], op.c[2]] : lk === "bianca" ? ["#f4f4f0", "#f4f4f0", "#e8e8e4"] : lk === "retro" ? ["#e8dcc0", op.c[2], op.c[1]] : lk === "stinta" ? [op.c[0], "#a89c8c", op.c[2]] : lk === "mista" ? [op.c[0], (sold ? first : op).c[1], (sold ? first : op).c[2]] : op.c;
  return { id, code: codeOf(base, id), reg: regOf(base, id), model, year, op, old: sold ? first : null, livery: { c, mark: lk === "bianca" ? "niente" : op.mark, band: lk === "retro" ? 1 : lk === "festa" ? 3 : lk === "bianca" ? 0 : op.band, kind: lk, old }, nick: from(NICKS, `${id}:nome`), quirk: from(QUIRKS, `${id}:vizio`), base, kind, job, num: 100 + (mark(`${id}:n`) % 880), born, dies, hours: Math.round((YEAR - year) * (kind === "linea" ? 2600 : 380) * (0.6 + r("ore") * 0.5)) + Math.floor((now - born) / DAY) * (kind === "linea" ? 8 : 1), odd: null, day, of: null, src: null, from: 0, to: 24, dood: null, ...fix };
}
const memo = new Map<string, Plane>();
const keep = (k: string, f: () => Plane): Plane => { let p = memo.get(k); if (!p) { if (memo.size > 24_000) memo.clear(); memo.set(k, (p = f())); } return p; };
/** Le vite delle macchine: da otto mesi a tre anni sulla stessa corsia, poi ne arriva un'altra. */
const lifeOf = (z: string) => { const span = 240 + (mark(`vita:${z}`) % 800); return { span, shift: mark(`fase:${z}`) % span }; };
const alive = (z: string, day: number) => { const { span, shift } = lifeOf(z), g = Math.floor((day + shift) / span); return { g, born: (g * span - shift) * DAY, dies: ((g + 1) * span - shift) * DAY }; };
// le macchine sono le stesse per tutto il giorno: vernici e padroni cambiano di notte
const of = (z: string, day: number, f: (id: string, born: number, dies: number) => Plane): Plane => { const { g, born, dies } = alive(z, day); return keep(`${z}.${g}@${day}`, () => f(`${z}.${g}`, born, dies)); };

export const LINES = 1500;
const line = (n: number, day: number): Plane => of(`a${n}`, day, (id, born, dies) => { const base = frac(`${id}:casa`) < 0.62 ? from(HUB, `${id}:hub`) : from(CITY_IDS, `${id}:citta`), cargo = frac(`${id}:carico`) < 0.17; return make(id, base, "linea", "linea", born, dies, day * DAY, cargo ? { op: opWith((o) => o.kind === "cargo" && o.fams.includes("cargo"), `${id}:comp`), model: models((m) => m.fam === "cargo" && m.kmh > 440, `${id}:mod`) } : {}); });
/** Le macchine di casa: quarantasei posti per città, ognuno con il suo lavoro. */
const SLOTS: JobId[] = ["scuola", "scuola", "scuola", "scuola", "veleggio", "veleggio", "posta", "posta", "posta", "affari", "affari", "affari", "affari", "misura", "campi", "turisti", "turisti", "traffico", "pacchi", "pacchi", "ronda", "vuoto", "vuoto", "vuoto", "trapianto", "raduno", "raduno", "sonda", "cantiere", "tournee", "striscione", "taratura", "tempesta", "consegna", ...Array<JobId>(12).fill("linea")];
/** Navette verso i paesi intorno: più fitte dove i grandi voli passano di rado. */
const thin = new Map(CITY_IDS.map((c) => [c, clamp(1 - (flightsFrom(c).length - 2) / 8)]));
export const HOME = SLOTS.length;
const slotJob = (c: number, s: number, g: number): JobId => { const j = SLOTS[s]!, z = frac(`posto:${c}:${s}:${g}`); if (j === "tempesta") return z < 0.35 ? "tempesta" : z < 0.7 ? "incendio" : "raduno"; if (j === "consegna") return z < 0.4 ? "consegna" : z < 0.7 ? "prova" : "ultimo"; if (j === "tournee") return z < 0.5 ? "tournee" : "affari"; if (j === "taratura") return z < 0.45 ? "taratura" : "misura"; if (s === 12) return z < 0.5 ? "sorveglianza" : "affari"; return j; };
const local = (c: number, s: number, day: number): Plane => of(`b${c}.${s}`, day, (id, born, dies) => { const j = slotJob(c, s, alive(`b${c}.${s}`, day).g), hot = j === "raduno" && frac(`${id}:caldo`) < 0.4; return make(id, CITY_IDS[c]!, j, "casa", born, dies, day * DAY, j === "linea" ? { op: opWith((o) => (o.kind === "linea" || o.kind === "piccola") && o.fams.includes("regionale"), `${id}:comp`), model: models((m) => m.fam === "regionale", `${id}:mod`) } : hot ? { op: opById.get("ariacalda")!, model: modelById.get("mongolfiera")! } : {}); });
/** Le rarità girano il mondo: ogni tre giorni in una città diversa. */
const STARS: [string, JobId, string | null][] = [["gigante", "consegna", "ferro"], ["sigaro", "turisti", "soloun"], ["muta", "sorveglianza", "nessuna"], ["muta", "prova", "nessuna"], ["albatro", "turisti", "isolani"], ["albatro", "raduno", "vecchieali"], ["freccia", "ultimo", "fenice"], ["vampa", "raduno", "vecchieali"], ["vampa", "prova", "vecchieali"], ["ala", "prova", "prove"], ["ala", "prova", "prove"], ["anello", "prova", "prove"], ["coriandolo", "giro", "doposcuola"], ["coriandolo", "giro", "doposcuola"], ["coriandolo", "giro", "doposcuola"], ["nube", "turisti", "striscioni"], ["salsicciotto", "striscione", "striscioni"], ["salsicciotto", "striscione", "striscioni"], ["costellata", "raduno", "vecchieali"], ["quadro", "ultimo", "fenice"], ["gozzo", "consegna", "ferro"], ["gozzo", "consegna", "ferro"], ["gruone", "cantiere", "cisterna"], ["gruone", "cantiere", "cisterna"], ["nasone", "tempesta", "meteo"], ["remora", "affari", "poltrone"], ["bitandem", "cantiere", "cisterna"], ["duepiani", "consegna", "pacifica"], ["tregambe", "raduno", "vecchieali"], ["argento", "turisti", "postale"]];
export const TOUR = STARS.length * 3;
const star = (n: number, day: number): Plane => { const [m, j, o] = STARS[n % STARS.length]!; return of(`c${n}`, day, (id, born, dies) => make(id, from(CITY_IDS, `${id}:casa`), j, "giramondo", born, dies, day * DAY, { op: opById.get(o!)!, model: modelById.get(m)!, base: CITY_IDS[mark(`${id}:tappa:${Math.floor(day / 3)}`) % CITY_IDS.length]! })); };
export const TOTAL = LINES + HOME * CITY_IDS.length + TOUR;

// ------------------------------------------------------------------ quello che non torna, città per città e giorno per giorno
export type Jam = { x: number; y: number; from: number; to: number; r: number };
/** Le stranezze che non sono di nessuna macchina vera. Le ore sono quelle locali. */
const oddMemo = new Map<string, Plane[]>();
export function oddsOf(c: number, day: number): Plane[] {
  const key = `${c}:${day}`; let l = oddMemo.get(key); if (l) return l; l = []; const city = CITY_IDS[c]!, z = (k: string) => `strano:${c}:${day}:${k}`, r = (k: string) => frac(z(k)), hrs = (k: string, len: number) => { const a = Math.floor(6 + r(`${k}:ora`) * (17 - len)); return { from: a, to: a + len }; }, born = day * DAY - 400 * DAY, dies = day * DAY + 400 * DAY;
  const fl = fieldsOf(city);
  if (r("falso") < 0.6) { const f = fl[mark(z("dove")) % 6]!; const reg = from(CITY_IDS, z("reg")), id = `f1.${c}.${day}`; l.push(make(id, city, "vuoto", "strano", born, dies, day * DAY, { odd: "falso", code: codeOf(reg, id), reg: regOf(reg, id), src: [f.x + Math.round((r("sx") - 0.5) * 20), f.y + Math.round((r("sy") - 0.5) * 20)], ...hrs("falso", 5) })); }
  if (r("copia") < 0.5) { const j = from(["affari", "posta", "misura"] as JobId[], z("cj")), real = line(mark(z("vero")) % LINES, day); l.push({ ...make(`f2.${c}.${day}`, city, j, "strano", born, dies, day * DAY, {}), odd: "copia", of: real.id, code: real.code, reg: real.reg, op: real.op, num: real.num, ...hrs("copia", 5) }); }
  if (r("muto") < 0.5) l.push(make(`f3.${c}.${day}`, city, r("mj") < 0.5 ? "affari" : "sorveglianza", "strano", born, dies, day * DAY, { odd: "muto", op: opById.get(r("mo") < 0.5 ? "grigia" : "nessuna")!, ...hrs("muto", 5) }));
  if (r("disegno") < 0.34) { const m = r("chi") < 0.6 ? modelById.get("calabrone")! : r("chi") < 0.85 ? modelById.get("spillo")! : modelById.get("cicogna")!; l.push(make(`f4.${c}.${day}`, city, "prova", "strano", born, dies, day * DAY, { odd: "disegno", dood: from(DOODLE_IDS, z("che")), model: m, op: opById.get(m.id === "calabrone" ? "aeroclub" : "prove")!, ...hrs("disegno", 4) })); }
  if (oddMemo.size > 600) oddMemo.clear(); oddMemo.set(key, l); return l;
}
export function jamOf(c: number, day: number): Jam | null { const z = `macchia:${c}:${day}`; if (frac(z) > 0.3) return null; const f = fieldsOf(CITY_IDS[c]!)[mark(`${z}:f`) % 6]!, a = Math.floor(7 + frac(`${z}:h`) * 10); return { x: Math.round(f.x * 0.8 + (frac(`${z}:x`) - 0.5) * 24), y: Math.round(f.y * 0.8 + (frac(`${z}:y`) - 0.5) * 24), from: a, to: a + 6, r: 60 + frac(`${z}:r`) * 40 }; }
/** Uno strumento stanco, ogni tanto. Dura un giorno: la notte dopo ci mettono le mani. */
export const wearOf = (p: Plane, day: number): OddKind | null => (p.odd || p.kind === "strano" ? p.odd : frac(`${p.id}:guasto:${day}`) < 0.05 + p.livery.old * 0.05 ? from(["orologio", "quota", "bussola"] as const, `${p.id}:che:${day}`) : null);
/** Un giorno su quaranta, in ogni città, quasi nessuno decolla. */
export const quietDay = (c: number, day: number) => frac(`sciopero:${c}:${day}`) < 0.025;

// il volo che non atterra: ogni diciannove giorni, sopra ogni città
export const EVER = (day: number): Plane => keep(`sempre@${day}`, () => make("z1", "Reykjavík", "ultimo", "strano", 0, 1, 0, { odd: "sempre", model: modelById.get("costellata")!, op: opById.get("atlantica")!, code: "00004F", reg: "—", year: 1952, day, livery: { c: ["#b4bcc8", "#1c4a7a", "#e84a3a"], mark: "stella", band: 1, kind: "nuda", old: 1 }, from: 0, to: 24 }));
export const everHour = (c: number, day: number): number | null => ((day + c * 7) % 19 === 0 ? 2 + frac(`sempre:${c}:${day}`) * 19 : null);
/** Chi disegna una carta un pezzo al giorno: una stagione per città. */
export const SEASON = 60, STROKES = 14;
export const slowCity = (season: number) => mark(`lenta:${season}`) % CITY_IDS.length;
export const seasonOf = (day: number) => Math.floor(day / SEASON);
export const SLOW = (day: number): Plane => { const s = seasonOf(day), city = CITY_IDS[slowCity(s)]!; return keep(`lenta@${day}`, () => make(`z2.${s}`, city, "misura", "strano", s * SEASON * DAY, (s + 1) * SEASON * DAY, day * DAY, { odd: "lenta", model: modelById.get("geometra")!, op: opById.get("catasto")!, from: 9, to: 15 })); };
/** La carta intera: un colle, il suo sentiero, e una croce. Ogni giorno se ne vola un tratto. */
const CHART: Pt[][] = [[[0, 70], [18, 58]], [[18, 58], [34, 36]], [[34, 36], [50, 22]], [[50, 22], [66, 34]], [[66, 34], [82, 56]], [[82, 56], [100, 68]], [[12, 82], [40, 74]], [[40, 74], [58, 80], [90, 78]], [[50, 22], [50, 6]], [[42, 12], [58, 12]], [[44, 16], [56, 16]], [[30, 60], [44, 52], [50, 40]], [[62, 58], [74, 70]], [[74, 58], [62, 70]]];
export const strokeOf = (day: number): Pt[] => CHART[(day % SEASON) % STROKES]!;
export const strokeNo = (day: number) => (day % SEASON) % STROKES;

/** Ritrova una macchina dal suo nome, com'è in quel giorno. */
export function planeById(id: string, day: number): Plane | null {
  let m = /^a(\d{1,4})\.(\d{1,5})$/.exec(id); if (m) { const n = Number(m[1]); if (n >= LINES) return null; const p = line(n, dayIn(`a${n}`, Number(m[2]), day)); return p.id === id ? p : null; }
  m = /^b(\d{1,2})\.(\d{1,2})\.(\d{1,5})$/.exec(id); if (m) { const c = Number(m[1]), s = Number(m[2]); if (c >= CITY_IDS.length || s >= HOME) return null; const p = local(c, s, dayIn(`b${c}.${s}`, Number(m[3]), day)); return p.id === id ? p : null; }
  m = /^c(\d{1,2})\.(\d{1,5})$/.exec(id); if (m) { const n = Number(m[1]); if (n >= TOUR) return null; const p = star(n, dayIn(`c${n}`, Number(m[2]), day)); return p.id === id ? p : null; }
  m = /^f([1-4])\.(\d{1,2})\.(\d{4,6})$/.exec(id); if (m) return Number(m[2]) < CITY_IDS.length ? (oddsOf(Number(m[2]), Number(m[3])).find((p) => p.id === id) ?? null) : null;
  if (id === "z1") return EVER(day); m = /^z2\.(\d{1,5})$/.exec(id); if (m) return SLOW(clamp(day, Number(m[1]) * SEASON, Number(m[1]) * SEASON + SEASON - 1)); return null;
}
const dayIn = (z: string, g: number, day: number) => { const { span, shift } = lifeOf(z); return clamp(day, g * span - shift, (g + 1) * span - shift - 1); };

// ------------------------------------------------------------------ dov'è
const place = (city: string, s: Spot): { x: number; y: number; km: number } => { const o = spotOf(city), km = kmApart(o, s), a = (bearingTo(o, s) * Math.PI) / 180; return { x: Math.sin(a) * km, y: Math.cos(a) * km, km }; };
const hdgOf = (dx: number, dy: number) => (Math.atan2(dx, dy) * 180) / Math.PI;
const norm = (d: number) => ((d % 360) + 360) % 360;
export type Leg = { a: string; b: string; km: number; t0: number; ms: number; k: number };
const BLOCK = 2 * DAY;
/** Due giorni alla volta: si va, si torna, si va. Alla fine si dorme a casa. */
export function legsOf(p: Plane, block: number): Leg[] {
  const l = flightsFrom(p.base).filter((c) => { const km = kmApart(spotOf(p.base), spotOf(c)); return p.model.fam === "regionale" || p.model.kmh < 640 ? km < 3200 : true; }), out: Leg[] = []; if (!l.length) return out;
  const b = from(l, `${p.id}:meta:${block}`), km = kmApart(spotOf(p.base), spotOf(b)), fly = (km / p.model.kmh) * H + 26 * MIN, gap = (45 + frac(`${p.id}:sosta`) * 70) * MIN, n = Math.max(1, Math.floor(BLOCK / (2 * (fly + gap)))), slack = Math.max(0, BLOCK - n * 2 * (fly + gap)); let t = block * BLOCK + frac(`${p.id}:parte`) * slack;
  for (let i = 0; i < n * 2; i += 1) { out.push({ a: i % 2 ? b : p.base, b: i % 2 ? p.base : b, km, t0: t, ms: fly, k: i }); t += fly + gap; } return out;
}
const legMemo = new Map<string, Leg[]>();
const legs = (p: Plane, block: number) => { const k = `${p.id}:${block}`; let l = legMemo.get(k); if (!l) { if (legMemo.size > 9000) legMemo.clear(); legMemo.set(k, (l = legsOf(p, block))); } return l; };
/** Un punto della rotta più breve fra due città. */
const along = (a: Spot, b: Spot, km: number, u: number): Spot => ahead(a, bearingTo(a, b), km * u);
function lineFix(p: Plane, city: string, ms: number): Fix | null {
  const l = legs(p, Math.floor(ms / BLOCK)).find((x) => ms >= x.t0 && ms < x.t0 + x.ms); if (!l) return null;
  const A = spotOf(l.a), B = spotOf(l.b), u = (ms - l.t0) / l.ms, s = along(A, B, l.km, u), o = place(city, s); if (o.km > 460) return null;
  const n = place(city, along(A, B, l.km, Math.min(1.001, u + 0.002))), done = u * l.km, left = (1 - u) * l.km, top = p.model.top * (0.86 + frac(`${p.id}:${l.k}:q`) * 0.12), up = clamp(done / 190), dn = clamp(left / 230), alt = Math.round((top * Math.min(up ** 0.8, dn)) / 25) * 25;
  return { x: o.x, y: o.y, alt, kmh: Math.round(p.model.kmh * (0.36 + 0.64 * Math.min(1, alt / 8500))), hdg: norm(hdgOf(n.x - o.x, n.y - o.y)), climb: up < 0.98 ? 1 : dn < 0.98 ? -1 : 0, job: "linea", shape: "dritto", to: l.b, since: l.t0 };
}
export type Sortie = { a: number; b: number; k: number };
/** Le uscite di un giorno, in ore locali: possono finire dopo mezzanotte. */
export function sortiesOf(p: Plane, day: number): Sortie[] {
  const J = JOBS[p.job], z = `${p.id}:${day}`; if (p.kind === "strano") return [{ a: p.from, b: p.to, k: 0 }]; if (frac(`${z}:ferma`) < (p.kind === "giramondo" ? 0.08 : p.job === "linea" ? 0.1 : 0.22)) return []; const wk = ((day % 7) + 7) % 7, we = wk === 2 || wk === 3; if (!we && (p.job === "raduno" || p.job === "veleggio") && frac(`${z}:feriale`) < 0.55) return [];
  const [h0, h1] = p.job === "linea" ? [5, 26] : J.h, n = p.job === "linea" ? 9 + Math.round(thin.get(p.base)! * 8) : p.job === "sorveglianza" || p.job === "giro" || p.job === "ultimo" ? 1 : 1 + (mark(`${z}:n`) % 3), w = (h1 - h0) / n, out: Sortie[] = [];
  for (let k = 0; k < n; k += 1) { const len = Math.min(w * 0.96, p.job === "linea" ? 1.5 : (J.mins[0] + frac(`${z}:${k}:d`) * (J.mins[1] - J.mins[0])) / 60); out.push({ a: h0 + k * w + frac(`${z}:${k}:s`) * (w - len), b: 0, k }), (out[k]!.b = out[k]!.a + len); } return out;
}
const poly = (l: Pt[], u: number, close = false): { p: Pt; d: Pt } => { const q = close ? [...l, l[0]!] : l, seg = q.slice(1).map((b, i) => Math.hypot(b[0] - q[i]![0], b[1] - q[i]![1])), tot = seg.reduce((a, b) => a + b, 0); let k = (close ? ((u % 1) + 1) % 1 : clamp(u)) * tot; for (let i = 0; i < seg.length; i += 1) { if (k <= seg[i]! || i === seg.length - 1) { const a = q[i]!, b = q[i + 1]!, t = clamp(k / (seg[i]! || 1)); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: [b[0] - a[0], b[1] - a[1]] }; } k -= seg[i]!; } return { p: q[0]!, d: [0, 1] }; };
export const lengthOf = (l: Pt[]) => l.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - l[i]![0], b[1] - l[i]![1]), 0);
/** L'aeroporto della città sta fuori, da una parte sola. */
export const portOf = (city: string): Pt => { const a = frac(`porto:${city}`) * TAU; return [Math.sin(a) * 14, Math.cos(a) * 14]; };
/** La strada di un'uscita, minuto per minuto. t in ore dall'inizio, len la sua durata. */
function path(p: Plane, day: number, s: Sortie, t: number, wind: { dir: number; kmh: number }): { x: number; y: number; alt: number; hdg: number; kmh: number; climb: -1 | 0 | 1; shape: ShapeId; to: string } | null {
  const J = JOBS[p.job], z = `${p.id}:${day}:${s.k}`, r = (k: string) => frac(`${z}:${k}`), len = s.b - s.a, P = portOf(p.base), v = Math.min(920, p.model.kmh) * 0.74, fl = fieldsOf(p.base), shape: ShapeId = p.odd === "disegno" ? "disegno" : p.odd === "falso" || (p.odd && J.shape === "campo") ? "campo" : p.odd === "sempre" ? "dritto" : p.job === "linea" ? "campo" : J.shape, alt = Math.min(p.model.top * 0.95, J.alt) * (0.82 + r("alt") * 0.3), city = p.base;
  const out = (q: Pt, d: Pt, a: number, k = v, climb: -1 | 0 | 1 = 0, to = city) => ({ x: q[0], y: q[1], alt: Math.max(20, Math.round(a / 10) * 10), hdg: norm(hdgOf(d[0], d[1])), kmh: Math.round(k), climb, shape, to });
  const c: Pt = (() => { const a = r("ca") * TAU, d = 6 + r("cd") * (J.km > 60 ? 60 : 34); return [Math.sin(a) * d, Math.cos(a) * d]; })(), ends = Math.min(1, t * 7, (len - t) * 7);
  switch (shape) {
    case "campo": {
      // va in un posto preciso, e alla prossima uscita torna. Corti: uno dei sei campi; lunghi: oltre l'orizzonte
      const far = J.km || 360, near = far < 120, f = fl[mark(`${p.id}:${day}:campo:${Math.floor(s.k / 2)}`) % 6]!, a = frac(`${p.id}:${day}:verso:${Math.floor(s.k / 2)}`) * TAU, d = far * (0.7 + frac(`${p.id}:${day}:lontano`) * 0.5), F: Pt = far < 30 ? [P[0] * 0.4 + Math.sin(a) * d, P[1] * 0.4 + Math.cos(a) * d] : near ? [f.x, f.y] : [Math.sin(a) * d, Math.cos(a) * d], reach = Math.hypot(F[0] - P[0], F[1] - P[1]), lap = p.odd ? Math.floor((t * v) / reach) : 0, back = (s.k + lap) % 2 === 1, A = back ? F : P, B = back ? P : F, km = reach, u = (t * v) / km - lap; if (u > 1) return null;
      const up = clamp((u * km) / Math.min(km * 0.4, 110)), dn = clamp(((1 - u) * km) / Math.min(km * 0.45, 130)), h = alt * Math.min(up ** 0.8, dn), bow = Math.sin(u * Math.PI) * km * (r(`arco${lap}`) - 0.5) * 0.16, nx = -(B[1] - A[1]) / km, ny = (B[0] - A[0]) / km, dir: Pt = [B[0] - A[0], B[1] - A[1]]; return out([A[0] + dir[0] * u + nx * bow, A[1] + dir[1] * u + ny * bow], dir, h, v * (0.6 + 0.4 * Math.min(up, dn)), up < 0.97 ? 1 : dn < 0.97 ? -1 : 0, back ? city : near ? f.name : "");
    }
    case "tondo": { const R = J.km * (0.75 + r("raggio") * 0.5), sg = r("verso") < 0.5 ? 1 : -1, a = r("fase") * TAU + (sg * t * v) / R; return out([c[0] + Math.sin(a) * R, c[1] + Math.cos(a) * R], [Math.cos(a) * sg, -Math.sin(a) * sg], alt * (0.4 + 0.6 * ends)); }
    case "ippodromo": case "otto": case "linea": {
      const L = J.km * (0.7 + r("lungo") * 0.5), w = L * 0.26, a = r("asse") * TAU, turn = ([x, y]: Pt): Pt => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)], pts: Pt[] = [], N = 36; for (let i = 0; i < N; i += 1) { const k = (i / N) * TAU; pts.push(turn(shape === "otto" ? [Math.sin(k) * L * 0.5, Math.sin(k * 2) * L * 0.2] : shape === "linea" ? [(i < N / 2 ? i / (N / 2) : 2 - i / (N / 2)) * L - L / 2, Math.sin((i < N / 2 ? i : N - i) * 0.7) * L * 0.09 + (i < N / 2 ? 0 : 0.6)] : [clamp(Math.cos(k) * 1.5, -1, 1) * L * 0.4 + Math.cos(k) * w * 0.4, Math.sin(k) * w])); }
      const q = poly(pts, (t * v) / lengthOf([...pts, pts[0]!]), true); return out(q.p, q.d, alt * (0.35 + 0.65 * ends));
    }
    case "righe": { const w = J.km * (0.7 + r("largo") * 0.5), step = Math.max(0.5, w / 13), a = r("asse") * TAU, k = t * v, row = Math.floor(k / (w + step)), in_ = k - row * (w + step), x = Math.min(in_, w), rows = 14, sg = row % 2 ? -1 : 1, yy = ((row % (rows * 2)) < rows ? row % rows : rows - (row % rows)) * step + Math.max(0, in_ - w), xx = sg > 0 ? x : w - x, q: Pt = [xx - w / 2, yy - (rows * step) / 2]; return out([c[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), c[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)], [Math.cos(a) * sg, Math.sin(a) * sg], alt); }
    case "pista": { const f = fl[mark(`${p.id}:scuola`) % 6]!, a = frac(`${p.base}:${f.id}:pista`) * TAU, box: Pt[] = [[-3, 0], [4, 0], [4, 3], [-4, 3], [-4, 0]], k = (t * v * 0.7) / 28, u = ((k % 1) + 1) % 1, q = poly(box, u, true), h = u < 0.12 ? 0.02 + u * 3 : u > 0.82 ? (1 - u) * 5 : 1; return out([f.x + q.p[0] * Math.cos(a) - q.p[1] * Math.sin(a), f.y + q.p[0] * Math.sin(a) + q.p[1] * Math.cos(a)], [q.d[0] * Math.cos(a) - q.d[1] * Math.sin(a), q.d[0] * Math.sin(a) + q.d[1] * Math.cos(a)], alt * h, v * 0.7, u < 0.2 ? 1 : u > 0.75 ? -1 : 0, f.name); }
    case "spirale": { const f = fl[mark(`${p.id}:prato`) % 6]!, go = t * 14, ax = r("asse") * TAU, a = t * 95, climbing = Math.floor(t * 5) % 2 === 0; return out([f.x + Math.sin(ax) * go + Math.sin(a) * 0.9, f.y + Math.cos(ax) * go + Math.cos(a) * 0.9], [Math.cos(a), -Math.sin(a)], alt * (0.45 + 0.4 * Math.abs(Math.sin(t * 2.5))) * (0.3 + 0.7 * ends), p.model.kmh * 0.8, climbing ? 1 : -1, f.name); }
    case "deriva": { const wd = ((wind.dir + 180) * Math.PI) / 180, st: Pt = p.job === "giro" ? [-Math.sin(wd) * 300 + Math.cos(wd) * 90 * (r("lato") - 0.5), -Math.cos(wd) * 300 - Math.sin(wd) * 90 * (r("lato") - 0.5)] : [fl[2]!.x * 0.5, fl[2]!.y * 0.5], k = wind.kmh * (p.job === "giro" ? 1 : 0.8), u = t / len; return out([st[0] + Math.sin(wd) * k * t, st[1] + Math.cos(wd) * k * t], [Math.sin(wd), Math.cos(wd)], p.job === "giro" ? 13_000 : u < 0.8 ? (u / 0.8) * 27_000 : (1 - u) * 5 * 27_000, k, p.job === "giro" ? 0 : u < 0.8 ? 1 : -1, ""); }
    case "fermo": { const a = t * 20 + r("f") * 6; return out([c[0] * 0.4 + Math.sin(a) * 0.5, c[1] * 0.4 + Math.cos(a * 0.7) * 0.5], [Math.cos(a), Math.sin(a)], alt, 18 + r("k") * 20); }
    case "disegno": { const d = DOODLES[p.dood!]!.p, k = v * len * 1.02 / lengthOf(d as Pt[]), q = poly(d as Pt[], t / len); return out([c[0] + (q.p[0] - 50) * k, c[1] - (q.p[1] - 50) * k], [q.d[0], -q.d[1]], p.model.top * 0.6); }
    default: { const a = frac(`${p.id}:${day}:rotta`) * TAU, off = (r("scarto") - 0.5) * 120, k = (t - len / 2) * v; return out([Math.sin(a) * k + Math.cos(a) * off, Math.cos(a) * k - Math.sin(a) * off], [Math.sin(a), Math.cos(a)], alt); }
  }
}
/** Dov'è una macchina, vista da una città. Null se è a terra, o altrove. */
export function fixOf(p: Plane, city: string, ms: number): Fix | null {
  if (p.kind === "linea") return lineFix(p, city, ms); const c = cityNo.get(city)!, lon = spotOf(p.odd === "sempre" ? city : p.base).lon;
  if (p.odd === "sempre") { const d = localDay(townByName.get(city)!.x, ms), h0 = everHour(c, d), h = hourAtLon(lon, ms); if (h0 === null || h < h0 || h > h0 + 1.4) return null; const q = path({ ...p, base: city }, d, { a: h0, b: h0 + 1.4, k: 0 }, h - h0, { dir: 0, kmh: 0 })!; return { ...q, alt: 6400, job: "ultimo", to: "", since: ms - (h - h0) * H }; }
  if (p.base !== city) return null; const t = townByName.get(city)!, h = hourAtLon(lon, ms), today = localDay(t.x, ms), wind = p.model.fam === "pallone" ? windAloft(city, ms - (ms % (6 * H))) : { dir: 0, kmh: 0 };
  if (p.odd === "lenta") { const st = strokeOf(Math.floor(ms / DAY)), k = (h - 9) / 6; if (k < 0 || k > 1) return null; const q = poly(st, k * 6 % 1), z = 0.8; return { x: (q.p[0] - 50) * z, y: (50 - q.p[1]) * z, alt: 2400, kmh: 210, hdg: norm(hdgOf(q.d[0], -q.d[1])), climb: 0, job: "misura", shape: "righe", to: "", since: ms - (h - 9) * H }; }
  for (const [day, hh] of [[today, h], [today - 1, h + 24]] as const) { if (p.kind === "strano" && day !== p.day) continue; const s = sortiesOf(p, day).find((x) => hh >= x.a && hh < x.b); if (!s) continue; const q = path(p, day, s, hh - s.a, wind); if (q) return { ...q, job: p.job, since: ms - (hh - s.a) * H }; }
  return null;
}

// ------------------------------------------------------------------ il cielo di una città
const passMemo = new Map<string, Plane[]>();
/** Le macchine di linea che in quei due giorni passano abbastanza vicino. */
function passing(city: string, ms: number): Plane[] {
  const block = Math.floor(ms / BLOCK), day = Math.floor(ms / DAY), key = `${city}:${day}`; let l = passMemo.get(key); if (l) return l; const o = spotOf(city); l = [];
  for (let n = 0; n < LINES; n += 1) { const p = line(n, day), g = legs(p, block)[0]; if (!g) continue; if (g.a === city || g.b === city) { l.push(p); continue; } const A = spotOf(g.a), B = spotOf(g.b), br = bearingTo(A, B), da = kmApart(A, o), db = kmApart(B, o); if (da + db > g.km + 700) continue; let near = Infinity; for (let i = 1; i < 24; i += 1) near = Math.min(near, kmApart(ahead(A, br, (g.km * i) / 24), o)); if (near < 460 + g.km / 40) l.push(p); }
  if (passMemo.size > 160) passMemo.clear(); passMemo.set(key, l); return l;
}
let warmed = "";
/** Prepara il giorno dopo un po' alla volta, così a mezzanotte nessuno aspetta. */
export function warm(ms: number) { const d = Math.floor((ms + 3 * H) / DAY), t = d * DAY + 1; if (warmed !== `${d}:fine`) { let [k, n] = warmed.split(":").map(Number) as [number, number]; if (k !== d) (k = d), (n = 0); for (let i = 0; i < 60 && n < LINES; i += 1, n += 1) legs(line(n, d), Math.floor(t / BLOCK)); warmed = n >= LINES ? `${d}:fine` : `${d}:${n}`; } }
export type Seen = { p: Plane; f: Fix; bid: string };
export const bidOf = (id: string, day: number) => `v${mark(`${id}:${day}:oggi`).toString(36)}`;
const skyMemo = new Map<string, Seen[]>();
/** Tutti quelli che adesso volano entro la portata, ascoltati o no. */
export function skyOver(city: string, ms: number): Seen[] {
  const tick = Math.floor(ms / 4000), key = `${city}:${tick}`; let l = skyMemo.get(key); if (l) return l; const t = tick * 4000, day = Math.floor(t / DAY), c = cityNo.get(city)!, ld = localDay(townByName.get(city)!.x, t), quiet = quietDay(c, ld); l = [];
  const add = (p: Plane) => { const f = fixOf(p, city, t); if (f && Math.hypot(f.x, f.y) < 440) l!.push({ p, f, bid: bidOf(p.id, day) }); };
  for (const p of passing(city, t)) if (!quiet || frac(`${p.id}:${ld}:s`) < 0.12) add(p); for (let s = 0; s < HOME; s += 1) { const p = local(c, s, day); if (!quiet || ["trapianto", "ronda", "sonda"].includes(p.job)) add(p); } for (let n = 0; n < TOUR; n += 1) { const p = star(n, day); if (p.base === city) add(p); }
  for (const d of [ld, ld - 1]) for (const p of oddsOf(c, d)) add(p); add(EVER(ld)); if (slowCity(seasonOf(day)) === c) add(SLOW(day));
  if (skyMemo.size > 400) skyMemo.clear(); skyMemo.set(key, l); return l;
}
/** Gli ultimi minuti, a ritroso, finché era in volo. */
export function trailOf(p: Plane, city: string, ms: number, n = 16, step = 60_000): Pt[] { const out: Pt[] = []; for (let i = 1; i <= n; i += 1) { const f = fixOf(p, city, ms - i * step); if (!f || Math.hypot(f.x, f.y) > 440) break; out.push([Math.round(f.x * 10) / 10, Math.round(f.y * 10) / 10]); } return out; }
export const jamNow = (city: string, ms: number): Jam | null => { const c = cityNo.get(city)!, t = townByName.get(city)!, h = hourAtLon(lonOf(t.x), ms), j = jamOf(c, localDay(t.x, ms)); return j && h >= j.from && h < j.to ? j : null; };
export const quietNow = (city: string, ms: number) => quietDay(cityNo.get(city)!, localDay(townByName.get(city)!.x, ms));
/** Dove è stata negli ultimi giorni: per chi la segue. */
export function diaryOf(p: Plane, ms: number, n = 6): { at: number; from: string; to: string; job: JobId; live: boolean }[] {
  const out: { at: number; from: string; to: string; job: JobId; live: boolean }[] = [];
  if (p.kind === "linea") { for (let b = Math.floor(ms / BLOCK); out.length < n && b > Math.floor(ms / BLOCK) - 6; b -= 1) for (const l of [...legs(p, b)].reverse()) if (l.t0 <= ms && out.length < n) out.push({ at: l.t0, from: l.a, to: l.b, job: "linea", live: ms < l.t0 + l.ms }); return out; }
  if (p.kind === "strano") return out; const t = townByName.get(p.base)!, h = hourAtLon(lonOf(t.x), ms), today = localDay(t.x, ms);
  for (let d = today; out.length < n && d > today - 9; d -= 1) for (const s of [...sortiesOf(p, d)].reverse()) { const at = ms - (h - s.a + (today - d) * 24) * H; if (at <= ms && out.length < n) out.push({ at, from: p.base, to: p.base, job: p.job, live: ms < at + (s.b - s.a) * H }); } return out;
}
/** Quanto è strano incontrarla qui. Non è scritto da nessuna parte: si conta. */
export function gradeOf(p: Plane, city: string): Grade {
  let q = p.model.rare + (JOBS[p.job].rare >= 2 ? 1 : 0) + (["festa", "retro", "mista"].includes(p.livery.kind) ? 1 : 0) + (p.op.w <= 2 ? 1 : 0) + (2039 - p.year > 55 ? 1 : 0) + (p.kind === "linea" && p.base !== city && !flightsFrom(city).includes(p.base) ? 1 : 0); if (p.odd === "sempre") q = 9; if (p.model.rare >= 5) q += 1;
  return clamp(q <= 0 ? 1 : q <= 1 ? 2 : q <= 3 ? 3 : q <= 4 ? 4 : q <= 5 ? 5 : 6, 1, 6) as Grade;
}
export const nameNow = (p: Plane): string => (p.odd === "sempre" ? "—" : !p.op.call ? "" : p.kind === "linea" || ["posta", "vuoto", "affari", "tournee"].includes(p.job) ? `${p.op.call} ${p.num}` : `${p.op.call} ${1 + (p.num % 40)}`);
export { SHAPES, type Town };
