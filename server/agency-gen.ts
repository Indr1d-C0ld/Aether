// Chi è che lascia quali segni, e come si costruisce un caso: chi è stato, che tracce restano, chi mente sull'alibi e perché.
// Tutto esce da un seme: lo stesso seme fa lo stesso caso, ed è così che il caso freddo della settimana è uguale per tutti.
import { ACTS, type Slot } from "../shared/crowd.ts";
import {
  DIM_IDS, DIMS, KINDS, LEVELS, MOTIVE_IDS, MUTE, factText, type Clue, type ClueKind, type Dim, type Kind, type LeadKind, type Mean, type Motive,
} from "../shared/agency.ts";
import { SEEN } from "../shared/agency-looks.ts";
import { ALIBI, CHECK_NO, CHECK_OK, HOW_CLUES, MOTIVE_OF, PREMISES, SECRETS, TRACE, TRACE_ART, WHY_CLUES, type Cat } from "./agency-text.ts";
import { RESIDENTS, hash, residentById, roll, tiesOf, townByName, type Resident } from "./crowd-gen.ts";
import { keepsPet, petOf } from "./photo-gen.ts";

export type Rnd = () => number;
export const seeded = (seed: number | string): Rnd => { let s = typeof seed === "string" ? hash(seed) : seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const pick = <T>(a: readonly T[], r: Rnd = Math.random): T => a[Math.floor(r() * a.length)]!;
export const weigh = <T>(l: [T, number][], r: Rnd = Math.random): T => { let z = r() * l.reduce((s, x) => s + x[1], 0); return (l.find((x) => (z -= x[1]) < 0) ?? l[0]!)[0]; };
export const mix = <T>(l: readonly T[], r: Rnd = Math.random): T[] => { const o = [...l]; for (let i = o.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!]; } return o; };

// ------------------------------------------------------------------ i segni di ognuno
const SCENT: Record<string, string> = { elettricista: "officina", metro: "officina", porto: "officina", camion: "officina", corriere: "officina", farmacia: "sapone", corsia: "sapone", chef: "limone", estetista: "vaniglia" };
const RIDE: Record<string, string> = { taxi: "auto", camion: "auto", corriere: "motorino", metro: "tram", cargo: "auto" };
const of = (l: [string, number][], s: string) => { let z = roll(s) * l.reduce((q, x) => q + x[1], 0); return (l.find((x) => (z -= x[1]) < 0) ?? l[0]!)[0]; };
const memo = new Map<string, Record<Dim, string>>();
/** «?» quando non si può dire: su quello non si costruisce nessun indizio. */
export function traits(r: Resident): Record<Dim, string> {
  const hit = memo.get(r.id);
  if (hit) return hit;
  const [occhiali, capelli, vestito] = (SEEN[r.id] ?? "? ? ?").split(" ") as [string, string, string];
  const pet = keepsPet(r) ? petOf(r.id).sp : null;
  const t: Record<Dim, string> = {
    mano: roll(`ag:mano:${r.id}`) < 0.3 ? "sinistra" : "destra",
    scarpa: of(r.sex === "f" ? [["37", 4], ["39", 5], ["41", 3]] : [["39", 1], ["41", 4], ["43", 5], ["45", 3]], `ag:scarpa:${r.id}`),
    vizio: of([["filtro", 3], ["rollate", 2.4], ["gomma", 3], ["menta", 2.4], ["stecchino", 2], ["niente", 2]], `ag:vizio:${r.id}`),
    inchiostro: of([["blu", 4], ["nero", 4], ["verde", 2.4], ["viola", 2]], `ag:inchiostro:${r.id}`),
    profumo: SCENT[r.trade.id] && roll(`ag:lav:${r.id}`) < 0.6 ? SCENT[r.trade.id]! : of([["lavanda", 3], ["limone", 3], ["tabacco", 3], ["sapone", 3], ["officina", 1.4], ["vaniglia", 2.4]], `ag:profumo:${r.id}`),
    pelo: pet === "gatto" || pet === "cane" ? pet : pet === "pappagallo" ? "penne" : pet === "criceto" || pet === "coniglio" ? "?" : "niente",
    mezzo: RIDE[r.trade.id] && roll(`ag:mez:${r.id}`) < 0.75 ? RIDE[r.trade.id]! : of([["bici", 3.4], ["motorino", 2.4], ["auto", 3], ["tram", 3.4], ["piedi", 1.6]], `ag:mezzo:${r.id}`),
    voce: of([["bassa", 3], ["roca", 2.4], ["squillante", 3], ["naso", 2]], `ag:voce:${r.id}`),
    occhiali, capelli, vestito,
  };
  memo.set(r.id, t);
  return t;
}

// ------------------------------------------------------------------ un caso
export type Lie = { claim: Cat; lie: boolean; secret: number | null };
export type Lead = { kind: LeadKind; gives: string };
export type Plot = {
  kind: Kind; prem: number; seed: number; city: string; level: number; client: string; cast: string[]; who: string; how: Mean; why: Motive; dims: Dim[]; hows: number[]; whys: number[];
  day: number; hour: number; alibi: Record<string, Lie>; motives: Record<string, Motive[]>;
  /** quello che si sa subito, quello che c'è per terra, quello che danno le piste. */
  first: string[]; floor: string[]; leads: Lead[];
  /** quello che all'inizio nessuno sa: lo portano le piste, o i giorni che passano. */
  hold: string[];
};
export type Env = {
  /** chi abita in una città, adesso */
  town: (r: Resident) => string;
  /** fuori dai giochi: in custodia, o già in un altro caso */
  off: (r: Resident) => boolean;
  slot: (r: Resident, day: number, h: number) => Slot;
  leads: LeadKind[];
};
export const catOf = (s: Slot): Cat => (s.act === "dorme" ? "sonno" : ["lavoro", "ronda", "giro"].includes(s.act) ? "lavoro" : ACTS[s.act]?.on ? "rete" : ACTS[s.act]?.at === "casa" ? "casa" : "fuori");
const CATS: Cat[] = ["lavoro", "rete", "casa", "fuori", "sonno"];

/** Chi può c'entrare: la gente della città, poi quella delle città più vicine. */
export function pool(city: string, env: Env, n: number): Resident[] {
  const t = townByName.get(city)!;
  const all = RESIDENTS.filter((r) => !env.off(r)).map((r) => { const q = townByName.get(env.town(r))!; return { r, d: Math.hypot(q.x - t.x, q.y - t.y) + (hash(`${r.id}${city}`) % 100) / 100 }; });
  return all.sort((a, b) => a.d - b.d).slice(0, n).map((x) => x.r);
}
/** I segni che bastano, insieme, a lasciarne in piedi uno solo. */
function lock(who: Resident, cast: Resident[], n: number, r: Rnd, look: boolean): Dim[] | null {
  const me = traits(who);
  const others = cast.filter((x) => x !== who);
  const ok = DIM_IDS.filter((d) => me[d] !== "?" && !MUTE.has(me[d]) && others.every((x) => traits(x)[d] !== "?"));
  const out = (d: Dim, x: Resident) => traits(x)[d] !== me[d];
  // da solo, nessun segno deve bastare
  const soft = ok.filter((d) => others.some((x) => !out(d, x)) && others.some((x) => out(d, x)));
  // i colori che si vedono da un ritratto sono i più belli da usare, e i più rari: quando ci sono, passano avanti
  if (look && !soft.some((d) => d === "vestito" || d === "capelli")) return null;
  // se nemmeno tutti i segni insieme lo separano dagli altri, è inutile provare
  if (soft.length < n || !others.every((x) => soft.some((d) => out(d, x)))) return null;
  const w = (d: Dim) => (d === "vestito" || d === "capelli" ? 5 : d === "pelo" || d === "vizio" || d === "profumo" ? 1.8 : d === "occhiali" ? 0.7 : d === "mano" ? 0.6 : 1);
  // chi esclude ogni segno, in bit: così si guardano tutte le combinazioni in un momento, invece di tirare a caso
  const all = (1 << others.length) - 1;
  const bits = soft.map((d) => others.reduce((z, x, i) => z | (out(d, x) ? 1 << i : 0), 0));
  const good: [Dim[], number][] = [];
  const go = (from: number, l: number[]) => {
    if (l.length === n) {
      const ds = l.map((i) => soft[i]!);
      const eye = ds.filter((d) => DIMS[d].eye).length, heard = ds.filter((d) => DIMS[d].heard).length;
      if (eye > 1 || heard > 2) return;
      // ognuno dev'essere escluso, e ogni segno deve servire a qualcosa
      if (l.reduce((z, i) => z | bits[i]!, 0) !== all || (n <= 3 && l.some((i) => l.reduce((z, q) => (q === i ? z : z | bits[q]!), 0) === all))) return;
      good.push([ds, ds.reduce((z, d) => z * w(d), 1)]);
      return;
    }
    for (let i = from; i <= soft.length - (n - l.length); i += 1) go(i + 1, [...l, i]);
  };
  go(0, []);
  return good.length ? mix(weigh(good, r), r) : null;
}
/** Tre indizi su com'è andata, che insieme lasciano un modo solo. */
export function howSet(kind: Kind, how: Mean, r: Rnd): number[] | null {
  const M = KINDS[kind].means;
  const l = HOW_CLUES.map((_, i) => i).filter((i) => HOW_CLUES[i]!.fits.includes(how));
  const left = (s: number[]) => M.filter((m) => s.every((i) => HOW_CLUES[i]!.fits.includes(m))).length;
  for (let k = 0; k < 80; k += 1) {
    const s = mix(l, r).slice(0, 3);
    if (s.length === 3 && left(s) === 1 && (k > 50 || s.every((i) => left([i]) > 1))) return s;
  }
  return null;
}
export function plot(seed: number, o: { kind: Kind; city: string; level: number; prem?: number; day: number }, env: Env): Plot | null {
  const r = seeded(seed);
  const K = KINDS[o.kind];
  const L = LEVELS[o.level - 1]!;
  const near = pool(o.city, env, 16 + o.level * 3);
  if (near.length < L.cast + 1) return null;
  const locals = near.filter((x) => env.town(x) === o.city);
  const client = pick(locals.length ? locals : near, r);
  const rest = near.filter((x) => x !== client);
  let who: Resident | null = null;
  let cast: Resident[] = [];
  let dims: Dim[] | null = null;
  const look = r() < 0.4;
  // chi sta in città capita più spesso di chi sta fuori; i pesi si fanno una volta sola
  const odds = rest.map((q, i) => [q, env.town(q) === o.city ? 5 : 3 / (1 + i * 0.2)] as [Resident, number]);
  for (let k = 0; k < 220 && !dims; k += 1) {
    cast = [];
    while (cast.length < L.cast) { const x = weigh(odds, r); if (!cast.includes(x)) cast.push(x); }
    who = pick(cast, r);
    dims = lock(who, cast, L.dims, r, look && k < 120);
  }
  if (!dims || !who) return null;
  const how = pick(K.means, r);
  const hows = howSet(o.kind, how, r);
  if (!hows) return null;
  // il movente: chi è stato ne ha uno vero, e a volte anche uno che inganna
  const why = pick(K.motives, r);
  const motives: Plot["motives"] = {};
  for (const x of cast) {
    const mine = x === who ? why : pick(K.motives.filter((m) => m !== why || r() < 0.4), r);
    motives[x.id] = [mine];
    if (r() < (o.level === 1 ? 0.15 : 0.45)) motives[x.id]!.push(pick(K.motives.filter((m) => m !== mine), r));
    motives[x.id] = mix(motives[x.id]!, r);
  }
  const fit = WHY_CLUES.map((_, i) => i).filter((i) => WHY_CLUES[i]!.fits.includes(why));
  const false2 = motives[who.id]!.find((m) => m !== why);
  const sharp = fit.filter((i) => (!false2 || !WHY_CLUES[i]!.fits.includes(false2)) && WHY_CLUES[i]!.fits.filter((m) => K.motives.includes(m)).length < 4);
  if (!sharp.length) return null;
  const y1 = pick(sharp, r);
  const whys = [y1, ...mix(fit.filter((i) => i !== y1), r).slice(0, 1)];
  // dov'erano quella sera: lo dice la loro vera agenda. Chi è stato mente, e a volte mente anche chi non c'entra
  const hour = Math.round((19.5 + r() * 4) * 2) / 2;
  const alibi: Plot["alibi"] = {};
  const liars = new Set([who.id]);
  if (o.level > 1 || r() < 0.35) liars.add(pick(cast.filter((x) => x !== who), r).id);
  if (o.level === 3) liars.add(pick(cast.filter((x) => x !== who), r).id);
  for (const x of cast) {
    const real = catOf(env.slot(x, o.day, hour));
    const lie = liars.has(x.id);
    alibi[x.id] = { lie, claim: lie ? pick(CATS.filter((c) => c !== real), r) : real, secret: lie && x !== who ? Math.floor(r() * SECRETS.length) : null };
  }
  // che cosa si trova, e dove
  const heard = dims.filter((d) => DIMS[d].heard);
  const ground = mix(dims.filter((d) => !DIMS[d].heard), r);
  const hold: string[] = [];
  if (heard.length > 1) hold.push(`t:${heard[1]!}`);
  if (o.level > 1 && ground.length > 1) hold.push(`t:${ground.pop()!}`);
  const eye = heard[0] ? [`t:${heard[0]}`] : [`h:${hows[0]!}`];
  const hs = hows.map((i) => `h:${i}`).filter((k) => !eye.includes(k));
  hold.push(hs.pop()!);
  const floor = mix([...ground.map((d) => `t:${d}`), ...hs, `y:${whys[0]!}`], r);
  const extra = mix([`y:${whys[1] ?? whys[0]!}`, `v:${who.id}`, ...cast.filter((x) => x !== who && alibi[x.id]!.lie).map((x) => `v:${x.id}`), `m:${who.id}:0`, ...cast.map((x) => `m:${x.id}:0`)], r);
  const gives = [...mix(hold, r), ...extra.filter((k) => !floor.includes(k))];
  const kinds = mix(env.leads, r);
  // ogni pista tenuta da parte ha la sua strada: se sono di più delle piste del livello, se ne apre un'altra
  const leads: Lead[] = Array.from({ length: Math.max(L.leads, hold.length) }, (_, i) => ({ kind: kinds[i % kinds.length]!, gives: gives[i]! }));
  return { kind: o.kind, prem: o.prem ?? Math.floor(r() * PREMISES[o.kind].length), seed, city: o.city, level: o.level, client: client.id, cast: mix(cast, r).map((x) => x.id), who: who.id, how, why, dims, hows, whys, day: o.day, hour, alibi, motives, first: eye, floor, leads, hold: gives.slice(0, hold.length + 1) };
}

// ------------------------------------------------------------------ dalle chiavi alle parole
/** Ogni indizio ha una chiave: t:segno, h:n, y:n, f:chi:segno, a:chi, v:chi, m:chi:n, x (la prova). */
export function clueOf(p: Plot, key: string, src: string, at: number): Clue {
  const [k, a, b] = key.split(":") as [string, string, string];
  const z = seeded(`${p.seed}:${key}`);
  const make = (kind: ClueKind, text: string, o: Partial<Clue> = {}): Clue => ({ id: key, k: kind, pid: null, dim: null, val: null, text, src, at, ...o });
  if (k === "t") return make("traccia", pick(TRACE[a as Dim][traits(residentById.get(p.who)!)[a as Dim]]!, z), { dim: a as Dim, art: TRACE_ART[a as Dim] ?? "foglio" });
  if (k === "h") return make("come", HOW_CLUES[Number(a)]!.text, { art: HOW_CLUES[Number(a)]!.art });
  if (k === "y") return make("perche", WHY_CLUES[Number(a)]!.text, { art: WHY_CLUES[Number(a)]!.art });
  if (k === "f") { const v = traits(residentById.get(a)!)[b as Dim]; return make("fatto", factText(b as Dim, v), { pid: a, dim: b as Dim, val: v }); }
  // in quattro dicono «ero a casa»: almeno che lo dicano con parole diverse
  const turn = (l: string[], same: (id: string) => boolean) => l[(hash(`${p.seed}:${k}`) + p.cast.filter(same).indexOf(a)) % l.length]!;
  if (k === "a") return make("alibi", turn(ALIBI[p.alibi[a]!.claim], (id) => p.alibi[id]!.claim === p.alibi[a]!.claim), { pid: a });
  if (k === "v") { const q = p.alibi[a]!; return make("verifica", turn((q.lie ? CHECK_NO : CHECK_OK)[q.claim], (id) => p.alibi[id]!.claim === q.claim && p.alibi[id]!.lie === q.lie), { pid: a }); }
  if (k === "m") return make("movente", pick(MOTIVE_OF[p.motives[a]![Number(b)] ?? p.motives[a]![0]!], z), { pid: a });
  if (k === "x") return make("prova", PREMISES[p.kind][p.prem]!.proof, { pid: p.who });
  return make("nota", "");
}
/** Che cosa c'entra una cosa con un'altra: null se niente, se no se vanno d'accordo. pid e col: che casella del taccuino si riempie. */
export function judge(p: Plot, a: string, b: string): { rel: "si" | "no"; pid: string; col: Dim | "ora" | "movente" } | null {
  const both = [a, b].map((x) => x.split(":") as [string, string, string]);
  const at = (k: string) => both.find((x) => x[0] === k);
  const t = at("t");
  const f = at("f");
  const face = at("p");
  const me = traits(residentById.get(p.who)!);
  if (t && f && t[1] === f[2]) return { rel: traits(residentById.get(f[1])!)[t[1] as Dim] === me[t[1] as Dim] ? "si" : "no", pid: f[1], col: t[1] as Dim };
  if (t && face && DIMS[t[1] as Dim].eye && p.cast.includes(face[1])) return { rel: traits(residentById.get(face[1])!)[t[1] as Dim] === me[t[1] as Dim] ? "si" : "no", pid: face[1], col: t[1] as Dim };
  const [q, v] = [at("a"), at("v")];
  if (q && v && q[1] === v[1]) return { rel: p.alibi[q[1]]!.lie ? "no" : "si", pid: q[1], col: "ora" };
  const [y, m] = [at("y"), at("m")];
  if (y && m) return { rel: WHY_CLUES[Number(y[1])]!.fits.includes(p.motives[m[1]]![Number(m[2])]!) ? "si" : "no", pid: m[1], col: "movente" };
  return null;
}
export const allClues = (p: Plot): string[] => [...p.dims.map((d) => `t:${d}`), ...p.hows.map((i) => `h:${i}`), ...p.whys.map((i) => `y:${i}`), ...p.cast.flatMap((id) => [`a:${id}`, `v:${id}`, ...p.motives[id]!.map((_, i) => `m:${id}:${i}`), ...p.dims.filter((d) => !DIMS[d].eye).map((d) => `f:${id}:${d}`)])];
export { MOTIVE_IDS, tiesOf };
