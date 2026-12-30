// Cose rotte: il banco da riparatore. Chi porta che cosa, le misure, le riparazioni, i mercatini, la mensola, la sfida della settimana.
// Apparecchi, pezzi e conti in shared/bench.ts; le parole in server/bench-text.ts. I guasti restano sul server: a chi gioca arriva solo quello che ha misurato.
import type { AgentDoc, Game } from "./game.ts";
import type { installBlock } from "./block.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import { RESIDENTS, hash, residentById, townByName, type Resident } from "./crowd-gen.ts";
import {
  ASK, ASK_OWN, BACK, CLEAN_NO, CLUE, CLUE_GEM, COLD, DRAINED, DUMP_PARTS, DUMP_UNIT, FIX_OK, FUSE, GUESS_KO, GUESS_OK, HAGGLE, HOT, LATE, LENS_FINE, LIMIT, NOTE_OK, PEEK_KO, PEEK_NO, PEEK_OK, POWER_KO, POWER_OK, RESOLDER_NO, SAG, SCREW, SEEK, SHOCK, SIGN, SOLD, SWAP_NO, THANKS,
  THANKS_FREE, THINGS, TUNE_NO, USE, WEEK_TITLE,
} from "./bench-text.ts";
import type { Eff } from "./block-text.ts";
import { fmtCr } from "../shared/rules.ts";
import {
  DATA_NODE, DRAWER, DRAWER_BIG, DUE_DAYS, DUMP_DAY, FAULT_IDS, FIXES, GEAR, GEMS, GEM_IDS, HAGGLE_DAY, JOBS_DAY, JOBS_MAX, JOINTS, LEDS, LED_COST, LENS_R, LENS_R2, MODELS, NAMES, PAINT_COST, PARTS, PART_IDS, READ, SETUP, SET_KEYS, SHELF_MAX, SHELLS, SHELL_IDS, STICKERS, STICK_COST, TOOLS,
  USES_DAY, blankBench, jointAt, levelOf, lineOf, modelById, nodeOf, outsOf, parOf, rankOf, solve, starsFor, toolFor, valueOf,
  type BenchBook, type BenchPulse, type BenchReply, type BenchView, type Client, type Fault, type Faults, type Fix, type Gear, type Gem, type Iron, type JobKind, type Joint, type Model, type ModelId, type OfferView, type OutState, type PartKind, type Reading, type SeekRow, type SetKey, type StallRow, type Tool, type UnitView, type Val, type WeekRow, type WeekView,
} from "../shared/bench.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Unit = {
  id: string; model: ModelId; st: Faults; nf: number; marks: string[]; seed: number; min: number; par: number; outs: OutState[]; reads: Reading[]; seen: string[]; signs: Record<string, { says: string; f: Fault }>; hot: string[] | null; done: { node: string; fix: Fix; joint: Joint | null }[];
  wrong: number; shocks: number; blown: number; joints: Joint[]; safe: boolean; tested: boolean; shell: string; led: string; sticker: string; mods: string[]; gem: Gem | null; stars: number; fixed: boolean; from: string; at: number; cost: number; thing: { i: number; node: string; s: "dentro" | "fuori" | "fatto" } | null; used: number;
};
type Wish = { shell: string; mod: string } | null;
type Offer = { id: string; pid: string; kind: JobKind; text: string; model: ModelId; nf: number; pay: number; symptom: string; wish: Wish; seed: number };
type Job = { id: string; pid: string; kind: JobKind; text: string; pay: number; due: number; wish: Wish; unit: Unit; week?: number; /** arriva da un caso dell'agenzia (server/agency.ts) */ tag?: string };
type Seek = { id: string; pid: string; model: ModelId; text: string; pay: number; done: boolean };
type Me = {
  tools: Tool[]; gear: Gear[]; parts: Partial<Record<PartKind, number>>; jobs: Job[]; shelf: Unit[]; know: Record<ModelId, number>; sign: string; setup: Record<SetKey, string>; owned: string[]; seq: number; book: BenchBook;
  day: { d: number; offers: Offer[]; taken: number; bought: string[]; hag: Record<string, number>; hagN: number; dump: number; uses: number; sold: number; seeks: Seek[] }; week: { n: number; min: number | null; /** la sfida rimessa nella scatola: si riprende da dov'era, sbagli compresi */ kept?: Job } | null; last: WeekView["last"];
};
type State = { me: Record<string, Me>; week: Record<string, Record<string, number>> };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const weekN = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
type Rnd = () => number;
const seeded = (seed: number | string): Rnd => { let s = typeof seed === "string" ? hash(seed) : seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = <T>(a: readonly T[], r: Rnd = Math.random): T => a[Math.floor(r() * a.length)]!;
const weigh = <T>(l: [T, number][], r: Rnd = Math.random): T => { let z = r() * l.reduce((s, x) => s + x[1], 0); return (l.find((x) => (z -= x[1]) < 0) ?? l[0]!)[0]; };
const RARE_W = [6, 3, 1];
const PRIZES: [number, number, number] = [1200, 650, 350];
const MULT = [0.25, 0.55, 0.8, 1, 1.2];
const freshSetup = (): Record<SetKey, string> => ({ tappeto: "verde", lume: "braccio", tazza: "bianca", muro: "pannello", insegna: "cartone", amico: "nessuno" });

/** I guasti di un apparecchio: i punti deboli cedono più spesso, e un corto si porta via anche il fusibile. */
export function breakIt(m: Model, n: number, r: Rnd, single = false): { st: Faults; marks: string[] } {
  const st: Faults = {};
  const marks: string[] = [];
  for (let k = 0; k < 40 && Object.keys(st).length < n; k += 1) {
    const x = weigh(m.nodes.map((q) => [q, st[q.id] ? 0 : Object.values(PARTS[q.kind].f).reduce((s, v) => s + v, 0) * (m.weak.includes(q.id) ? 3 : 1)] as [typeof q, number]), r);
    const f = weigh(FAULT_IDS.filter((z) => PARTS[x.kind].f[z]).map((z) => [z, PARTS[x.kind].f[z]!] as [Fault, number]), r);
    if (f === "corto" && Object.values(st).includes("corto")) continue;
    st[x.id] = f;
    const fuse = m.nodes.find((q) => q.kind === "fusibile");
    if (f === "corto" && fuse && !single) (st[fuse.id] = "aperto"), marks.push(fuse.id);
  }
  // si vede a occhio quello che lascia un segno; il resto va misurato
  for (const [id, f] of Object.entries(st)) {
    const k = nodeOf(m, id)!.kind;
    const p = f === "ossido" ? 0.9 : f === "corto" ? 0.75 : f === "saldatura" ? 0.85 : f === "starato" ? 0.55 : SIGN[f][k] ? 0.92 : 0.22;
    if (!marks.includes(id) && r() < p) marks.push(id);
  }
  return { st, marks };
}

export function installBench(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>, travel: ReturnType<typeof installTravel>) {
  const people = crowd.api;
  const state: State = { me: {}, week: {}, ...(game.store.get<Partial<State>>("bench", "state") ?? {}) };
  let dirty = false;
  const luck = new Map<string, number>();
  const chance = (a: AgentDoc) => { const z = luck.get(a.id); luck.delete(a.id); return z ?? Math.random(); };
  const blankDay = (): Me["day"] => ({ d: 0, offers: [], taken: 0, bought: [], hag: {}, hagN: 0, dump: 0, uses: 0, sold: 0, seeks: [] });
  const blank = (): Me => ({ tools: ["lente", "tester", "mano"], gear: [], parts: { fusibile: 4, elettro: 3, resistenza: 3, cinghia: 1, lampada: 1 }, jobs: [], shelf: [], know: {}, sign: NAMES[1]!, setup: freshSetup(), owned: [], seq: 0, book: blankBench(), day: blankDay(), week: null, last: null });
  const meOf = (a: AgentDoc): Me => { const m = (state.me[a.id] ??= blank()); if (m.day.d !== today()) newDay(a, m); return m; };
  const changed = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n) game.bump(a, `bn:${k}`, n); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 18); };
  const cityOf = (a: AgentDoc) => travel.cityNow(a) ?? shops.home(a).city;
  function apply(a: AgentDoc, m: Me, r: Resident | null, e: Eff & { ethics?: number }): string[] {
    const { ethics, ...rest } = e;
    const c0 = a.credits;
    const out = block.apply(a, r ?? RESIDENTS[0]!, r ? rest : { ...rest, trust: undefined, loan: undefined }, r ? people.townOf(r).city : cityOf(a));
    if (a.credits > c0) (m.book.earned += a.credits - c0), game.bump(a, "earned", a.credits - c0);
    if (ethics) (a.ethics = clamp(a.ethics + ethics, -100, 100)), out.push(`etica ${ethics > 0 ? "+" : "−"}${Math.abs(ethics)}`);
    return out;
  }
  const spend = (a: AgentDoc, m: Me, cr: number): string | null => { if (a.credits < cr) return `servono ${fmtCr(cr)}`; a.credits -= cr; m.book.spent += cr; return null; };
  const client = (a: AgentDoc, r: Resident): Client => ({ id: r.id, name: people.met(a, r.id) ? r.name : null, handle: r.handle, city: people.townOf(r).city, trade: people.tradeOf(r).label, face: { id: r.id, sex: r.sex }, trust: people.trust(a, r.id) });

  // ---------------------------------------------------------------- un apparecchio
  function build(m: Me, model: Model, n: number, seed: number, o: { single?: boolean; thing?: "tutti" | "miei" | null; scale?: number; from: string; cost?: number; gem?: Gem | null; shell?: string }): Unit {
    const r = seeded(seed);
    const { st, marks } = breakIt(model, n, r, o.single);
    m.seq += 1;
    const pool = o.thing ? THINGS.map((_, i) => i).filter((i) => o.thing === "tutti" || THINGS[i]!.opts.some((x) => !x.back)) : [];
    const thing = pool.length && r() < 0.17 ? { i: pick(pool, r), node: pick(model.nodes, r).id, s: "dentro" as const } : null;
    return {
      id: `u${m.seq}`, model: model.id, st, nf: Object.keys(st).length, marks, seed, min: 0, par: parOf(model, Object.keys(st).length, o.scale ?? 1), outs: outsOf(model, st), reads: [], seen: [], signs: {}, hot: null, done: [], wrong: 0, shocks: 0, blown: 0, joints: [], safe: false, tested: false,
      shell: o.shell ?? "origine", led: "ambra", sticker: "nessuno", mods: [], gem: o.gem ?? null, stars: 0, fixed: false, from: o.from, at: now(), cost: o.cost ?? 0, thing, used: 0,
    };
  }
  const symptom = (model: Model, st: Faults) => { const l = outsOf(model, st).filter((x) => x.v !== 2); return l.length ? pick(l, seeded(Object.keys(st).join())).says : "ogni tanto si spegne"; };
  const pickModel = (r: Resident | null, z: Rnd, only?: (m: Model) => boolean) => weigh(MODELS.filter((m) => !only || only(m)).map((m) => [m, RARE_W[m.rare]! * (r?.hobbies.some((h) => m.likes.includes(h)) ? 4 : 1)] as [Model, number]), z);
  const ironOf = (m: Me, u: Unit): Iron => { const r = seeded(u.seed + u.joints.length * 977 + 5); const w = m.gear.includes("stazione") ? 34 : 19; const lo = Math.round(46 + r() * 22 - (w - 19) / 2); return { ms: Math.round(1250 + r() * 900), lo, hi: Math.min(97, lo + w) }; };
  const unitView = (m: Me, u: Unit): UnitView => {
    const t = u.thing?.s === "fuori" ? THINGS[u.thing.i]! : null;
    const mine = m.shelf.includes(u);
    return {
      id: u.id, model: u.model, min: u.min, par: u.par, outs: u.outs, reads: u.reads, seen: u.seen, signs: u.signs, hot: u.hot, done: u.done, wrong: u.wrong, shocks: u.shocks, blown: u.blown, joints: u.joints, safe: u.safe, tested: u.tested, iron: ironOf(m, u), shell: u.shell, led: u.led, sticker: u.sticker, mods: u.mods, gem: u.gem,
      stars: u.stars, fixed: u.fixed, from: u.from, at: u.at, cost: u.cost, thing: t ? { label: t.label, text: t.text, opts: t.opts.filter((x) => !mine || !x.back).map((x) => ({ id: x.id, label: x.label })) } : null, used: u.used === today(), value: u.fixed ? sellPrice(m, u) : 0,
    };
  };
  const sellPrice = (m: Me, u: Unit) => Math.round((valueOf(modelById.get(u.model)!, u, u.stars) * Math.max(0.4, 1 - m.day.sold * 0.12)) / 5) * 5;
  const find = (m: Me, id: unknown): { u: Unit; job: Job | null } | null => { const job = m.jobs.find((j) => j.unit.id === id); if (job) return { u: job.unit, job }; const u = m.shelf.find((x) => x.id === id); return u ? { u, job: null } : null; };

  // ---------------------------------------------------------------- la giornata: chi arriva, chi cerca, che cosa c'è in piazza
  function newDay(a: AgentDoc, m: Me) {
    m.day = { ...blankDay(), d: today() };
    const free = RESIDENTS.filter((r) => !people.jailed(r) && !m.jobs.some((j) => j.pid === r.id));
    const known = free.filter((r) => people.trust(a, r.id) > 0);
    const home = shops.home(a).city;
    const near = free.filter((r) => people.townOf(r).city === home);
    const used = new Set<string>();
    const who = () => { for (let i = 0; i < 20; i += 1) { const l = Math.random() < 0.5 && known.length ? known : Math.random() < 0.45 && near.length ? near : free; const r = pick(l); if (!used.has(r.id)) return used.add(r.id), r; } return pick(free); };
    for (let i = 0; i < JOBS_DAY; i += 1) {
      const r = who();
      const kind = weigh<JobKind>([["ripara", 5], ["dati", 2], ["stima", 1.6], ["rifai", 1.6]]);
      const make = () => makeOffer(m, r, kind, `${today()}.${i}`, Math.floor(Math.random() * 1e9));
      // in fila non ci sono due apparecchi uguali
      let o = make();
      for (let k = 0; k < 12 && m.day.offers.some((x) => x.model === o.model); k += 1) o = make();
      m.day.offers.push(o);
    }
    for (let i = 0; i < 4; i += 1) {
      const r = who();
      const model = pickModel(r, Math.random);
      m.day.seeks.push({ id: `c${today()}.${i}`, pid: r.id, model: model.id, text: pick(SEEK).replace("{m}", model.name), pay: Math.round((model.val * (1.35 + Math.random() * 0.4)) / 10) * 10, done: false });
    }
    dirty = true;
  }
  function makeOffer(m: Me, r: Resident, kind: JobKind, id: string, seed: number, want?: ModelId): Offer {
    const z = seeded(seed + 1);
    const model = want ? modelById.get(want)! : pickModel(r, z, kind === "dati" ? (x) => Boolean(x.data) : undefined);
    const n = kind === "stima" ? 1 : m.book.done < 3 ? 1 : weigh<number>([[1, 5], [2, 4], [3, m.book.done > 14 ? 2.5 : 0.6]], z);
    const { st } = breakIt(model, n, seeded(seed), kind === "stima");
    const wish: Wish = kind === "rifai" ? { shell: pick(SHELL_IDS.slice(1), z), mod: pick(model.mods, z).id } : null;
    const extra = wish ? PAINT_COST + model.mods.find((x) => x.id === wish.mod)!.cost + 40 : 0;
    const text = (kind === "ripara" && z() < 0.45 ? pick(ASK_OWN[model.id]!, z) : pick(ASK[kind], z)).replace("{m}", model.name).replaceAll("{d}", model.data ?? "").replace("{s}", wish ? SHELLS[wish.shell]!.label : "").replace("{k}", wish ? model.mods.find((x) => x.id === wish.mod)!.label : "");
    const pay = Math.round(((90 + model.val * 0.42) * (0.65 + Object.keys(st).length * 0.33) * (kind === "stima" ? 0.6 : kind === "dati" ? 1.1 : 1) + extra) / 10) * 10;
    return { id: `o${id}`, pid: r.id, kind, text, model: model.id, nf: n, pay, symptom: symptom(model, st), wish, seed };
  }
  const marketDay = (city: string) => hash(`piazza:${city}`) % 3 === today() % 3;
  function stall(m: Me, city: string): (StallRow & { seed: number; n: number })[] {
    const n = 3 + (marketDay(city) ? 5 : 0);
    return Array.from({ length: n }, (_, i) => {
      const id = `${today()}.${city}.${i}`;
      const seed = hash(`st:${id}`);
      const r = seeded(seed);
      const model = weigh(MODELS.map((x) => [x, [6, 4, 2][x.rare]!] as [Model, number]), r);
      const gem = r() < 0.045 ? pick(GEM_IDS, r) : null;
      const faults = weigh<number>([[1, 4], [2, 4], [3, 2]], r);
      const { st } = breakIt(model, faults, seeded(seed + 7));
      const price = Math.round((model.val * (0.2 + r() * 0.22) * (gem ? 1.5 : 1)) / 5) * 5;
      const off = m.day.hag[id];
      const text = gem ? pick(CLUE_GEM, r) : r() < 0.5 ? pick(CLUE, r) : `«Fa così: ${symptom(model, st)}.»`;
      return { id, model: model.id, price: off ? Math.round((price * (1 - off)) / 5) * 5 : price, clue: text, gem, shell: r() < 0.3 ? pick(SHELL_IDS, r) : "origine", sold: m.day.bought.includes(id), haggled: off !== undefined, seed: seed + 7, n: faults };
    });
  }

  // ---------------------------------------------------------------- la sfida della settimana
  const weekModel = (w: number) => weigh(MODELS.map((x) => [x, x.nodes.length > 11 ? 3 : 1] as [Model, number]), seeded(`sfida:${w}`));
  function weekRows(a: AgentDoc | null, w: number, all: boolean): WeekRow[] {
    const model = weekModel(w);
    const par = parOf(model, 3);
    const gone = all ? 1 : ((now() / DAY + 3) % 7) / 7;
    const l = RESIDENTS.filter((r) => r.hobbies.includes("saldatore") || people.tradeOf(r).id === "elettronica").map((r) => ({ r, k: hash(`sf:${w}:${r.id}`) })).sort((x, y) => x.k - y.k).slice(0, 14);
    const rows: WeekRow[] = l.filter((x) => (hash(`qd:${w}:${x.r.id}`) % 100) / 100 < gone + 0.12).map(({ r }) => ({ who: r.handle, face: { id: r.id, sex: r.sex }, me: false, min: Math.round(par * (0.72 + ((hash(`tp:${w}:${r.id}`) % 1000) / 1000) * 1.25)) }));
    for (const [id, min] of Object.entries(state.week[w] ?? {})) { const g = game.agents.get(id); if (g) rows.push({ who: g.handle, face: null, me: id === a?.id, min }); }
    return rows.sort((x, y) => x.min - y.min);
  }
  function settle(a: AgentDoc, m: Me) {
    if (!m.week || m.week.n >= weekN()) return;
    const w = m.week;
    m.week = null;
    m.jobs = m.jobs.filter((j) => j.week === undefined);
    dirty = true;
    if (w.min === null) return;
    const rows = weekRows(a, w.n, true);
    const place = rows.findIndex((x) => x.me) + 1;
    const prize = PRIZES[place - 1] ?? 0;
    m.last = { place, of: rows.length, prize };
    if (prize) (a.credits += prize), (m.book.earned += prize), game.bump(a, "earned", prize), stat(a, "podium"), game.addFame(a, 6);
    if (place === 1) (m.book.wins += 1), stat(a, "win");
    line(m, `Sfida della settimana: posto ${place} su ${rows.length}`, place <= 3 ? "ok" : "info");
    changed(a);
  }
  function weekView(a: AgentDoc, m: Me): WeekView {
    const w = weekN();
    const model = weekModel(w);
    const mine = m.week?.n === w ? m.week.min : null;
    return { model: model.id, title: WEEK_TITLE[w % WEEK_TITLE.length]!, faults: 3, mine, busy: m.jobs.some((j) => j.week === w), rows: weekRows(a, w, false), ends: (Math.floor((now() / DAY + 3) / 7) * 7 + 4) * DAY, last: m.last };
  }

  // ---------------------------------------------------------------- quello che si vede
  function view(a: AgentDoc): BenchView {
    const m = meOf(a);
    settle(a, m);
    const city = cityOf(a);
    const offers: OfferView[] = m.day.offers.map((o) => ({ id: o.id, kind: o.kind, text: o.text, who: client(a, residentById.get(o.pid)!), pay: o.pay, model: o.model, symptom: o.symptom, wish: o.wish }));
    const seeks: SeekRow[] = m.day.seeks.filter((s) => !s.done).map((s) => ({ id: s.id, who: client(a, residentById.get(s.pid)!), model: s.model, text: s.text, pay: s.pay, have: m.shelf.some((u) => u.fixed && u.model === s.model && u.stars >= 3) }));
    const friends = RESIDENTS.filter((r) => people.met(a, r.id) && people.trust(a, r.id) > 0 && !people.jailed(r)).sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id)).slice(0, 14).map((r) => client(a, r));
    return {
      city, hour: people.hourAt(townByName.get(city)?.x ?? 0), w: people.skyNow(townByName.get(city) ?? shops.home(a)), home: people.hourAt(shops.home(a).x), sign: m.sign, setup: m.setup, owned: m.owned, tools: m.tools, gear: m.gear, parts: m.parts, room: room(m),
      jobs: m.jobs.map((j) => ({ id: j.id, kind: j.kind, text: j.text, who: client(a, residentById.get(j.pid)!), pay: j.pay, due: j.due, unit: unitView(m, j.unit), wish: j.wish, ...(j.week !== undefined ? { week: true } : {}) })),
      offers, takenToday: m.day.taken, stalls: stall(m, city).map(({ seed: _s, n: _n, ...x }) => x), market: marketDay(city) ? city : null, dump: { left: DUMP_DAY - m.day.dump }, seeks, shelf: m.shelf.map((u) => unitView(m, u)), usesLeft: USES_DAY - m.day.uses, soldToday: m.day.sold, friends, week: weekView(a, m), know: m.know, book: m.book, rank: rankOf(m.book.done), now: now(),
    };
  }
  const room = (m: Me) => (m.gear.includes("cassetti") ? DRAWER_BIG : DRAWER) - Object.values(m.parts).reduce((s, n) => s + (n ?? 0), 0);
  const pulseOf = (a: AgentDoc): BenchPulse => { const m = state.me[a.id]; return m ? { jobs: m.jobs.length, offers: m.day.d === today() ? m.day.offers.length : JOBS_DAY } : { jobs: 0, offers: 0 }; };

  // ---------------------------------------------------------------- le mani sull'apparecchio
  const takes = (m: Me, u: Unit, min: number) => { const l = levelOf(m.know[u.model] ?? 0); const t = Math.max(1, Math.round(min * (l >= 5 ? 0.8 : l >= 3 ? 0.9 : 1))); u.min += t; m.book.min += t; return t; };
  /** Toccare dentro senza aver scaricato: un apparecchio con l'alta tensione se lo ricorda. */
  function zap(a: AgentDoc, m: Me, u: Unit): string | null {
    if (!modelById.get(u.model)!.hv || u.safe) return null;
    u.shocks += 1;
    u.safe = true; // la scossa se l'è presa chi ripara: adesso è scarico
    m.book.shocks += 1;
    takes(m, u, 8);
    stat(a, "shock");
    return pick(SHOCK);
  }
  function find2(u: Unit, m: Model, id: string, r: number): string | null {
    const t = u.thing;
    if (!t || t.s !== "dentro") return null;
    const [p, q] = [nodeOf(m, id)!, nodeOf(m, t.node)!];
    if (Math.hypot(p.x - q.x, p.y - q.y) > r) return null;
    t.s = "fuori";
    return THINGS[t.i]!.label;
  }
  type Out = { says: string; gains?: string[]; bad?: boolean; error?: string };
  const found = (a: AgentDoc, m: Me, x: string | null): string[] => (x ? ((m.book.found += 1), stat(a, "found"), [`dentro c'era ${x}`]) : []);
  function look(a: AgentDoc, m: Me, u: Unit, id: string): Out {
    const model = modelById.get(u.model)!;
    const n = nodeOf(model, id)!;
    const R = m.gear.includes("lampada") ? LENS_R2 : LENS_R;
    takes(m, u, TOOLS.lente.min);
    m.book.tools.lente = (m.book.tools.lente ?? 0) + 1;
    const around = model.nodes.filter((x) => Math.hypot(x.x - n.x, x.y - n.y) <= R);
    const fresh: string[] = [];
    for (const x of around) {
      if (!u.seen.includes(x.id)) u.seen.push(x.id);
      const f = u.st[x.id];
      if (!f || !u.marks.includes(x.id) || u.signs[x.id]) continue;
      u.signs[x.id] = { says: SIGN[f][x.kind] ?? SIGN[f].tutti, f };
      fresh.push(u.signs[x.id]!.says);
    }
    const gains = found(a, m, find2(u, model, id, R));
    return { says: fresh.length ? fresh.join(" ") : Object.keys(u.signs).some((k) => around.some((x) => x.id === k)) ? "Niente di nuovo, oltre a quello che hai già visto." : pick(LENS_FINE), gains };
  }
  function probe(a: AgentDoc, m: Me, u: Unit, id: string, tool: Tool): Out {
    const model = modelById.get(u.model)!;
    const n = nodeOf(model, id)!;
    const sig = PARTS[n.kind].sig;
    if (!m.tools.includes(tool)) return { says: "", error: "questo strumento non ce l'hai ancora" };
    // il tester sente anche i segnali, ma dice solo se c'è qualcosa
    const rough = tool === "tester" && sig === "onda";
    if (!rough && toolFor(sig) !== tool) return { says: "", error: sig === "volt" ? "per questo ci vuole il tester" : sig === "onda" ? "per questo ci vuole l'oscilloscopio, o almeno il tester" : "questo si prova con la mano e l'orecchio" };
    const z = zap(a, m, u);
    takes(m, u, TOOLS[tool].min);
    m.book.tools[tool] = (m.book.tools[tool] ?? 0) + 1;
    const v = solve(model, u.st)[id]!;
    const short = tool === "tester" && Object.entries(u.st).some(([k, f]) => f === "corto" && lineOf(model, k).includes(id));
    const says = short ? "quasi zero ohm: il corto è su questa linea" : rough ? (v === 0 ? "nessun segnale" : "un segnale c'è, ma il tester non sa dire com'è") : READ[sig][v]!;
    u.reads = [...u.reads.filter((x) => x.node !== id), { node: id, tool, v: rough && v ? 2 : v, says, ...(short ? { short } : {}), ...(rough ? { rough } : {}) }];
    return { says: `${n.name}, alla prova: ${says}.`, gains: z ? [z] : [], bad: Boolean(z) };
  }
  function heat(a: AgentDoc, m: Me, u: Unit): Out {
    if (!m.tools.includes("termo")) return { says: "", error: "questo strumento non ce l'hai ancora" };
    const model = modelById.get(u.model)!;
    takes(m, u, TOOLS.termo.min);
    m.book.tools.termo = (m.book.tools.termo ?? 0) + 1;
    const l = Object.entries(u.st).filter(([k, f]) => f === "corto" || (f === "stanco" && PARTS[nodeOf(model, k)!.kind].sig === "volt"));
    u.hot = l.map(([k]) => k);
    if (model.hv) u.safe = false;
    return { says: l.length ? l.map(([k, f]) => `${nodeOf(model, k)!.name}: ${HOT[f === "corto" ? 0 : 1]}.`).join(" ") : COLD };
  }
  function power(a: AgentDoc, m: Me, u: Unit): Out {
    const model = modelById.get(u.model)!;
    takes(m, u, 2);
    u.tested = true;
    u.safe = !model.hv;
    const short = Object.values(u.st).includes("corto");
    let says = "";
    if (short) {
      const fuse = model.nodes.find((n) => n.kind === "fusibile");
      if (m.gear.includes("limite")) says = LIMIT;
      else if (fuse && !u.st[fuse.id]) (u.st[fuse.id] = "aperto"), u.marks.push(fuse.id), delete u.signs[fuse.id], (u.blown += 1), (m.book.blown += 1), stat(a, "fuse"), (says = pick(FUSE));
      else says = fuse ? pick(POWER_KO) : SAG;
    }
    u.outs = outsOf(model, u.st);
    const ok = u.outs.every((o) => o.v === 2);
    return { says: says || pick(ok ? POWER_OK : POWER_KO), bad: !ok };
  }
  function fix(a: AgentDoc, m: Me, u: Unit, id: string, how: Fix, hold: number | null): Out {
    const model = modelById.get(u.model)!;
    const n = nodeOf(model, id)!;
    const def = PARTS[n.kind];
    const f = u.st[id];
    if (how === "risalda" && def.plug) return { says: "", error: "questo pezzo è a incastro: non ha saldature" };
    if (how === "regola" && !def.f.starato) return { says: "", error: "qui non c'è niente da regolare" };
    if (how === "pulisci" && !def.f.ossido) return { says: "", error: "qui non ci sono contatti da pulire" };
    let cost = 0;
    if (how === "cambia" && !m.parts[n.kind]) { cost = Math.ceil(def.cost * (m.gear.includes("cassetti") ? 1 : 1.5)); const no = spend(a, m, cost); if (no) return { says: "", error: `non ne hai nel cassetto, e per comprarlo ${no}` }; }
    else if (how === "cambia") m.parts[n.kind]! -= 1;
    const gains: string[] = [];
    if (cost) gains.push(`ricambio: −${fmtCr(cost)}`);
    const z = zap(a, m, u);
    if (z) gains.push(z);
    const third = m.gear.includes("braccio") ? 2 : 0;
    const half = m.gear.includes("ultra") ? 0.5 : 1;
    takes(m, u, how === "cambia" ? FIXES.cambia.min - (def.plug ? 3 : 0) - third : how === "risalda" ? FIXES.risalda.min - third / 2 : FIXES[how].min * half);
    gains.push(...found(a, m, find2(u, model, id, 40)));
    for (const x of u.reads) x.old = true;
    u.hot = null;
    // lo stagno: con calma viene sempre buona, ma ci vuole di più
    let joint: Joint | null = null;
    if ((how === "cambia" && !def.plug) || how === "risalda") {
      joint = hold === null ? "buona" : jointAt(ironOf(m, u), hold);
      if (hold === null) takes(m, u, 4);
      u.joints.push(joint);
      m.book.joints[joint] += 1;
      stat(a, `joint:${joint}`);
      if (joint === "bruciata") { if (how === "risalda") takes(m, u, 3); return { says: JOINTS.bruciata.says, gains, bad: true }; }
    }
    const good = f !== undefined && (how === "cambia" || (how === "pulisci" && f === "ossido") || (how === "regola" && f === "starato") || (how === "risalda" && f === "saldatura"));
    u.done.push({ node: id, fix: how, joint });
    if (how === "cambia") (m.book.parts[n.kind] = (m.book.parts[n.kind] ?? 0) + 1), stat(a, "part");
    if (good) {
      delete u.st[id];
      delete u.signs[id];
      u.marks = u.marks.filter((x) => x !== id);
      m.book.faults[f!] = (m.book.faults[f!] ?? 0) + 1;
      stat(a, `fault:${f}`);
    } else if (how === "cambia") (u.wrong += 1), (m.book.wrong += 1), stat(a, "wrong");
    if (joint === "fredda" && chance(a) < 0.45) (u.st[id] = "saldatura"), u.marks.push(id);
    const says = good ? pick(FIX_OK[how]!) : how === "cambia" ? SWAP_NO : how === "pulisci" ? CLEAN_NO : how === "regola" ? TUNE_NO : RESOLDER_NO;
    return { says: joint && joint !== "buona" ? `${says} ${JOINTS[joint].says}` : says, gains, bad: !good };
  }

  // ---------------------------------------------------------------- si richiude
  function learn(a: AgentDoc, m: Me, u: Unit) {
    const l0 = levelOf(m.know[u.model] ?? 0);
    m.know[u.model] = (m.know[u.model] ?? 0) + Math.max(1, u.stars);
    const l1 = levelOf(m.know[u.model]!);
    if (l1 > l0) stat(a, "level", l1 - l0);
    if (l1 === 5 && l0 < 5) stat(a, "master");
  }
  function score(a: AgentDoc, m: Me, u: Unit, ok: boolean) {
    const b = m.book;
    u.stars = starsFor({ min: u.min, par: u.par, wrong: u.wrong, shocks: u.shocks, blown: u.blown, joints: u.joints, ok });
    b.done += 1;
    b.stars[u.stars - 1]! += 1;
    b.hours[Math.floor(people.hourAt(shops.home(a).x))]! += 1;
    const w = weekN();
    if (b.week.at(-1)?.[0] === w) b.week.at(-1)![1] += 1;
    else b.week = [...b.week, [w, 1] as [number, number]].slice(-16);
    if (!ok) return;
    if (!b.models[u.model]) stat(a, "model");
    b.models[u.model] = (b.models[u.model] ?? 0) + 1;
    if (!b.fast[u.model] || u.min < b.fast[u.model]!) b.fast[u.model] = u.min;
    stat(a, "done");
    if (u.stars === 5) stat(a, "five");
    if (!u.wrong) stat(a, "clean");
    if (u.min <= u.par * 0.55) stat(a, "quick");
    if (u.nf >= 3) stat(a, "hard");
    if (modelById.get(u.model)!.hv && !u.shocks) stat(a, "hv");
    const h = people.hourAt(shops.home(a).x);
    if (h < 5) stat(a, "night");
    learn(a, m, u);
  }
  function close(a: AgentDoc, m: Me, u: Unit, job: Job | null, p: Record<string, unknown>): Out & { stars?: number } {
    const model = modelById.get(u.model)!;
    const real = outsOf(model, u.st);
    const all = real.every((o) => o.v === 2);
    const gains: string[] = [];
    if (chance(a) < 0.16 && job?.kind !== "stima") (m.book.screws += 1), stat(a, "screw"), gains.push(pick(SCREW));
    if (!job) {
      if (!all) return { says: "", error: "non funziona ancora tutto: sulla mensola ci va solo chi sta bene" };
      score(a, m, u, true);
      u.fixed = true;
      a.xp += 8 + u.stars * 4;
      gains.push(`esperienza +${8 + u.stars * 4}`);
      if (u.gem) stat(a, "gem");
      stat(a, "shelf");
      line(m, `${model.name}: di nuovo in piedi, sulla mensola`, "ok");
      return { says: "Finisce sulla mensola, acceso.", gains, stars: u.stars };
    }
    if (job.week !== undefined) {
      if (!all) return { says: "", error: "la sfida vale solo se funziona tutto" };
      score(a, m, u, true);
      const min = u.min + u.wrong * 10 + u.shocks * 8 + u.blown * 5;
      (state.week[job.week] ??= {})[a.id] = min;
      m.week = { n: job.week, min };
      m.book.weeks += 1;
      stat(a, "week");
      m.jobs = m.jobs.filter((j) => j !== job);
      a.xp += 60;
      line(m, `Sfida della settimana: ${model.name} in ${min} minuti`, "ok");
      return { says: "Consegnato. Adesso si aspetta lunedì, e si guarda la classifica.", gains: [...gains, "esperienza +60"], stars: u.stars };
    }
    const r = residentById.get(job.pid)!;
    let ok = all;
    if (job.kind === "dati") ok = solve(model, u.st)[DATA_NODE[model.id]!] === 2;
    if (job.kind === "stima") { if (typeof p.guess !== "string" || !nodeOf(model, p.guess)) return { says: "", error: "indica il pezzo guasto" }; ok = u.st[p.guess] !== undefined; }
    if (job.kind === "rifai" && ok && (u.shell !== job.wish!.shell || !u.mods.includes(job.wish!.mod))) return { says: "", error: "funziona, ma non è ancora come lo voleva: mancano il colore o la modifica" };
    score(a, m, u, ok);
    m.jobs = m.jobs.filter((j) => j !== job);
    m.book.kinds[job.kind] = (m.book.kinds[job.kind] ?? 0) + 1;
    if (job.tag) on.tag?.(a, job.tag, ok);
    const met = people.met(a, r.id);
    if (!ok) {
      m.book.back += 1;
      stat(a, "back");
      gains.push(...apply(a, m, r, { trust: met ? -4 : 0 }));
      line(m, `${model.name}: è tornato indietro`, "no");
      return { says: job.kind === "stima" ? GUESS_KO : pick(BACK), gains, bad: true, stars: u.stars };
    }
    const price = p.price === "pezzi" || p.price === "regalo" ? p.price : "pieno";
    const pay = Math.round((job.pay * MULT[u.stars - 1]! * (price === "pieno" ? 1 : price === "pezzi" ? 0.35 : 0)) / 5) * 5;
    const trust = (u.stars >= 4 ? 4 : u.stars >= 3 ? 2 : 1) + (price === "regalo" ? 7 : price === "pezzi" ? 3 : 0);
    gains.push(...apply(a, m, r, { trust, cr: pay || undefined, xp: 10 + u.stars * 7, ...(price === "regalo" ? { ethics: 1 } : {}) }));
    if (!met) (m.book.met += 1), stat(a, "met");
    if (price === "regalo") (m.book.free += 1), stat(a, "free");
    stat(a, `kind:${job.kind}`);
    if (u.stars === 5) people.note(r.id, pick(NOTE_OK)), game.addFame(a, 1);
    line(m, `${model.name}: ${"★".repeat(u.stars)} · ${pay ? fmtCr(pay) : "un regalo"}`, "ok");
    let says = job.kind === "stima" ? GUESS_OK : price === "regalo" ? pick(THANKS_FREE) : pick(THANKS[u.stars - 1]!);
    if (job.kind === "dati") {
      if (p.peek) {
        m.book.peeked += 1;
        stat(a, "peek");
        const caught = chance(a) < 0.35;
        gains.push(...apply(a, m, r, { secret: true, ethics: -3, ...(caught ? { trust: -12 } : {}) }));
        says = caught ? PEEK_KO : PEEK_OK;
      } else (says = PEEK_NO), stat(a, "sealed"), gains.push(...apply(a, m, r, { trust: 2, ethics: 1 }));
    }
    return { says, gains, stars: u.stars, bad: false };
  }

  // ---------------------------------------------------------------- i comandi
  const reply = (a: AgentDoc, o: Out & { stars?: number }, u?: Unit): R => {
    if (o.error) return { ok: false, error: o.error };
    changed(a);
    const m = meOf(a);
    return { ok: true, data: { says: o.says, gains: o.gains ?? [], bad: Boolean(o.bad), view: view(a), ...(u ? { unit: unitView(m, u) } : {}), ...(o.stars && u ? { closed: { stars: o.stars, model: u.model } } : {}) } satisfies BenchReply };
  };
  const no = (error: string): R => ({ ok: false, error });
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "");
    if (cmd === "view") return { ok: true, data: view(a) };
    if (cmd === "dev") return process.env.AETHER_DEV === "1" ? devAct(a, m, p) : no("comando sconosciuto");
    if (cmd === "take") {
      const o = m.day.offers.find((x) => x.id === p.id);
      if (!o) return no("non c'è più nessuno ad aspettare");
      if (m.jobs.filter((j) => j.week === undefined && !j.tag).length >= JOBS_MAX) return no(`sul banco ci stanno ${JOBS_MAX} lavori: prima finiscine uno`);
      const model = modelById.get(o.model)!;
      const unit = build(m, model, o.nf, o.seed, { single: o.kind === "stima", thing: "tutti", scale: o.kind === "stima" ? 0.6 : o.kind === "dati" ? 0.85 : o.kind === "rifai" ? 1.15 : 1, from: "cliente" });
      m.day.offers = m.day.offers.filter((x) => x !== o);
      m.day.taken += 1;
      m.jobs.push({ id: `j${m.seq}`, pid: o.pid, kind: o.kind, text: o.text, pay: o.pay, due: now() + DUE_DAYS * DAY, wish: o.wish, unit });
      stat(a, "take");
      return reply(a, { says: "Sul banco. Adesso vediamo." }, unit);
    }
    if (cmd === "drop") {
      const j = m.jobs.find((x) => x.id === p.id);
      if (!j) return no("questo lavoro non c'è più");
      m.jobs = m.jobs.filter((x) => x !== j);
      if (j.week !== undefined) { m.week = { n: j.week, min: null, kept: j }; return reply(a, { says: "La sfida torna nella scatola, così com'è adesso. Fino a lunedì la ritrovi lì." }); }
      const r = residentById.get(j.pid)!;
      if (j.tag) on.tag?.(a, j.tag, false);
      return reply(a, { says: "L'hai restituito così com'era. Meglio dirlo subito che fra tre giorni.", gains: people.met(a, r.id) ? apply(a, m, r, { trust: -1 }) : [] });
    }
    if (cmd === "week") {
      const w = weekN();
      if (m.week?.n === w && m.week.min !== null) return no("questa settimana hai già consegnato");
      if (m.jobs.some((j) => j.week === w)) return no("è già sul tuo banco");
      const kept = m.week?.n === w ? m.week.kept : undefined;
      if (kept) {
        m.week = { n: w, min: null }, m.jobs.push(kept);
        return reply(a, { says: "La scatola è come l'avevi lasciata: il tempo e gli sbagli di prima contano ancora." }, kept.unit);
      }
      const unit = build(m, weekModel(w), 3, hash(`sfida:${w}:guasti`), { from: "sfida" });
      m.week = { n: w, min: null };
      m.jobs.push({ id: `j${m.seq}`, pid: RESIDENTS[hash(`gi:${w}`) % RESIDENTS.length]!.id, kind: "ripara", text: "Lo stesso apparecchio, gli stessi guasti, per tutti. Vince chi ci mette meno.", pay: 0, due: (Math.floor((now() / DAY + 3) / 7) * 7 + 4) * DAY, wish: null, unit, week: w });
      return reply(a, { says: "La scatola della sfida è sul banco. Il tempo conta, gli sbagli anche." }, unit);
    }
    // ---- in piazza
    if (cmd === "buy" || cmd === "haggle") {
      const s = stall(m, cityOf(a)).find((x) => x.id === p.id);
      if (!s || s.sold) return no("qualcuno l'ha già portato via");
      if (cmd === "haggle") {
        if (s.haggled) return no("ci hai già provato");
        if (m.day.hagN >= HAGGLE_DAY) return no("per oggi in piazza ti hanno già sentito abbastanza");
        const win = chance(a) < 0.55;
        m.day.hagN += 1;
        m.day.hag[s.id] = win ? 0.3 : 0;
        if (win) stat(a, "haggle");
        return reply(a, { says: pick(win ? HAGGLE.ok : HAGGLE.no), bad: !win });
      }
      if (m.shelf.length >= SHELF_MAX) return no("sulla mensola non c'è più posto");
      const e = spend(a, m, s.price);
      if (e) return no(e);
      const unit = build(m, modelById.get(s.model)!, s.n, s.seed, { thing: "miei", from: "mercatino", cost: s.price, gem: s.gem, shell: s.shell });
      m.shelf.unshift(unit);
      m.day.bought.push(s.id);
      m.book.bought += 1;
      stat(a, "buy");
      return reply(a, { says: "Te lo incarta in un giornale di dieci anni fa. Adesso è un problema tuo." }, unit);
    }
    if (cmd === "dump") {
      if (m.day.dump >= DUMP_DAY) return no("per oggi hai già frugato: domani arriva un altro camion");
      m.day.dump += 1;
      m.book.dumped += 1;
      stat(a, "dump");
      if (chance(a) < 0.5 && m.shelf.length < SHELF_MAX) {
        const model = pickModel(null, Math.random);
        const unit = build(m, model, 3, Math.floor(Math.random() * 1e9), { thing: "miei", from: "discarica", gem: Math.random() < 0.06 ? pick(GEM_IDS) : null });
        m.shelf.unshift(unit);
        return reply(a, { says: pick(DUMP_UNIT), gains: [`hai trovato: ${model.name}`] }, unit);
      }
      const got = salvage(m, PART_IDS.filter((k) => PARTS[k].cost < 45), 4);
      return reply(a, { says: pick(DUMP_PARTS), gains: got });
    }
    if (cmd === "sell") {
      const u = m.shelf.find((x) => x.id === p.unit);
      if (!u) return no("questo non è più sulla mensola");
      if (!u.fixed) return no("così com'è non lo vuole nessuno: prima va riparato");
      const model = modelById.get(u.model)!;
      const s = p.seek ? m.day.seeks.find((x) => x.id === p.seek && !x.done) : null;
      if (p.seek && (!s || s.model !== u.model || u.stars < 3)) return no("non è quello che cercava");
      const price = s ? Math.round(s.pay * (u.gem ? GEMS[u.gem].x : 1)) : sellPrice(m, u);
      if (!s) m.day.sold += 1;
      else s.done = true;
      m.shelf = m.shelf.filter((x) => x !== u);
      m.book.sold += 1;
      stat(a, "sold");
      if (s) stat(a, "seek");
      line(m, `${model.name}: venduto per ${fmtCr(price)}`, "ok");
      return reply(a, { says: pick(SOLD), gains: apply(a, m, s ? residentById.get(s.pid)! : null, { cr: price, ...(s ? { trust: 5 } : {}) }) });
    }
    if (cmd === "give") {
      const u = m.shelf.find((x) => x.id === p.unit);
      const r = residentById.get(String(p.pid ?? ""));
      if (!u || !u.fixed) return no("si regala solo quello che funziona");
      if (!r || !people.met(a, r.id)) return no("non vi conoscete abbastanza");
      const love = r.hobbies.some((h) => modelById.get(u.model)!.likes.includes(h));
      m.shelf = m.shelf.filter((x) => x !== u);
      stat(a, "give");
      line(m, `${modelById.get(u.model)!.name}: un regalo per ${r.name}`, "ok");
      return reply(a, { says: love ? "«Come facevi a sapere che ne cercavo uno?»" : "«È bellissimo. Che cos'è?»", gains: apply(a, m, r, { trust: love ? 12 : 6 }) });
    }
    if (cmd === "scrap") {
      const u = m.shelf.find((x) => x.id === p.unit);
      if (!u) return no("questo non è più sulla mensola");
      if (u.fixed) return no("funziona: smontarlo adesso sarebbe un delitto");
      m.shelf = m.shelf.filter((x) => x !== u);
      const kinds = modelById.get(u.model)!.nodes.filter((n) => !u.st[n.id]).map((n) => n.kind);
      stat(a, "scrap");
      return reply(a, { says: "Smontato con ordine: a qualcun altro servirà.", gains: salvage(m, kinds, 5) });
    }
    if (cmd === "use") {
      const u = m.shelf.find((x) => x.id === p.unit);
      if (!u || !u.fixed) return no("prima deve funzionare");
      if (u.used === today()) return no("per oggi l'hai già usato");
      if (m.day.uses >= USES_DAY) return no("due pause al giorno bastano: il banco aspetta");
      u.used = today();
      m.day.uses += 1;
      m.book.uses += 1;
      stat(a, "use");
      const e = USE[u.model]!;
      const k = 1 + u.mods.length * 0.25;
      const up = (n?: number) => (n ? Math.round(n * k) : undefined);
      return reply(a, { says: pick(e.says), gains: apply(a, m, null, { ...e.eff, xp: up(e.eff.xp), cr: up(e.eff.cr), heat: up(e.eff.heat), fame: up(e.eff.fame), line: up(e.eff.line) }) });
    }
    // ---- la bottega
    if (cmd === "tool" || cmd === "gear") {
      const id = String(p.id ?? "");
      if (!Object.hasOwn(cmd === "tool" ? TOOLS : GEAR, id)) return no("non esiste");
      const l = (cmd === "tool" ? m.tools : m.gear) as string[];
      if (l.includes(id)) return no("ce l'hai già");
      const e = spend(a, m, cmd === "tool" ? TOOLS[id as Tool].cost : GEAR[id as Gear].cost);
      if (e) return no(e);
      l.push(id);
      stat(a, "gear");
      return reply(a, { says: "Montato, provato, al suo posto." });
    }
    if (cmd === "part") {
      const k = String(p.kind ?? "") as PartKind;
      const n = clamp(Math.floor(Number(p.n ?? 1)) || 1, 1, 10);
      if (!Object.hasOwn(PARTS, k)) return no("non esiste");
      if (room(m) < n) return no("il cassetto dei ricambi è pieno");
      const e = spend(a, m, PARTS[k].cost * n);
      if (e) return no(e);
      m.parts[k] = (m.parts[k] ?? 0) + n;
      return reply(a, { says: "" });
    }
    if (cmd === "setup") {
      const k = String(p.key ?? "") as SetKey;
      const o = SET_KEYS.includes(k) && Object.hasOwn(SETUP[k].opts, String(p.id)) ? SETUP[k].opts[String(p.id)]! : null;
      if (!o) return no("non esiste");
      const key = `${k}.${String(p.id)}`;
      if (o.cost && !m.owned.includes(key)) { const e = spend(a, m, o.cost); if (e) return no(e); m.owned.push(key); stat(a, "deco"); }
      m.setup[k] = String(p.id);
      return reply(a, { says: "" });
    }
    if (cmd === "sign") {
      if (!NAMES.includes(String(p.name))) return no("non esiste");
      m.sign = String(p.name);
      return reply(a, { says: "" });
    }
    // ---- da qui in poi serve un apparecchio
    const at = find(m, p.unit);
    if (!at) return no("questo apparecchio non è più qui");
    const { u, job } = at;
    const model = modelById.get(u.model)!;
    if (cmd === "paint") {
      if (job && job.kind !== "rifai") return no("non è tuo: così l'hanno portato, così lo rivogliono");
      const [s, l, k] = [p.shell, p.led, p.sticker].map((x) => (typeof x === "string" ? x : null));
      if ((s && !Object.hasOwn(SHELLS, s)) || (l && !Object.hasOwn(LEDS, l)) || (k && !Object.hasOwn(STICKERS, k))) return no("non esiste");
      const cost = (s && s !== u.shell ? PAINT_COST : 0) + (l && l !== u.led ? LED_COST : 0) + (k && k !== u.sticker ? STICK_COST : 0);
      if (!cost) return no("è già così");
      const e = spend(a, m, cost);
      if (e) return no(e);
      if (s && s !== u.shell) (m.book.paint += 1), stat(a, "paint");
      (u.shell = s ?? u.shell), (u.led = l ?? u.led), (u.sticker = k ?? u.sticker);
      return reply(a, { says: "Tre mani leggere, e una notte ad asciugare che per fortuna qui dura un attimo.", gains: [`−${fmtCr(cost)}`] }, u);
    }
    if (cmd === "mod") {
      const x = model.mods.find((q) => q.id === p.id);
      if (!x) return no("non esiste");
      if (job && job.kind !== "rifai") return no("non è tuo: così l'hanno portato, così lo rivogliono");
      if (u.mods.includes(x.id)) return no("c'è già");
      const e = spend(a, m, x.cost);
      if (e) return no(e);
      u.mods.push(x.id);
      if (!u.fixed) takes(m, u, 6);
      m.book.mods += 1;
      stat(a, "mod");
      return reply(a, { says: `Modifica montata: ${x.label}. ${x.note.charAt(0).toUpperCase()}${x.note.slice(1)}.`, gains: [`−${fmtCr(x.cost)}`] }, u);
    }
    if (u.fixed) return no("funziona già: lascialo in pace");
    if (cmd === "thing") {
      const t = u.thing?.s === "fuori" ? THINGS[u.thing.i]! : null;
      const o = t?.opts.find((x) => x.id === p.opt && (job || !x.back));
      if (!t || !o) return no("non c'è niente da decidere");
      u.thing!.s = "fatto";
      if (o.back) stat(a, "back:thing");
      return reply(a, { says: o.says, gains: apply(a, m, job && job.week === undefined ? residentById.get(job.pid)! : null, o.eff) }, u);
    }
    if (cmd === "power") return reply(a, power(a, m, u), u);
    if (cmd === "drain") {
      if (!model.hv) return no("qui non c'è niente da scaricare");
      if (u.safe) return no("è già scarico");
      takes(m, u, 1);
      u.safe = true;
      return reply(a, { says: DRAINED }, u);
    }
    if (cmd === "heat") return reply(a, heat(a, m, u), u);
    if (cmd === "close") return reply(a, close(a, m, u, job, p), u);
    const node = String(p.node ?? "");
    if (!nodeOf(model, node)) return no("scegli un pezzo");
    if (cmd === "look") return reply(a, look(a, m, u, node), u);
    if (cmd === "probe") return Object.hasOwn(TOOLS, String(p.tool)) ? reply(a, probe(a, m, u, node, p.tool as Tool), u) : no("non esiste");
    if (cmd === "fix") return Object.hasOwn(FIXES, String(p.fix)) ? reply(a, fix(a, m, u, node, p.fix as Fix, typeof p.hold === "number" && Number.isFinite(p.hold) ? clamp(p.hold, 0, 60_000) : null), u) : no("non esiste");
    return no("comando sconosciuto");
  }
  function salvage(m: Me, kinds: PartKind[], n: number): string[] {
    const got: Partial<Record<PartKind, number>> = {};
    for (let i = 0; i < n && kinds.length && room(m) > 0; i += 1) { const k = pick(kinds); m.parts[k] = (m.parts[k] ?? 0) + 1; got[k] = (got[k] ?? 0) + 1; }
    const l = Object.entries(got).map(([k, x]) => `${PARTS[k as PartKind].label} ×${x}`);
    return l.length ? l : ["il cassetto dei ricambi è pieno"];
  }

  // ---------------------------------------------------------------- il tempo che passa
  function pulse() {
    for (const a of game.agents.values()) {
      const m = state.me[a.id];
      if (!m || a.npc) continue;
      for (const j of m.jobs.filter((x) => x.week === undefined && x.due < now())) {
        m.jobs = m.jobs.filter((x) => x !== j);
        if (j.tag) on.tag?.(a, j.tag, false);
        const r = residentById.get(j.pid)!;
        if (people.met(a, r.id)) people.addTrust(a, r.id, -4);
        line(m, `${modelById.get(j.unit.model)!.name}: ${pick(LATE)}`, "no");
        stat(a, "late");
        changed(a);
      }
    }
    for (const w of Object.keys(state.week)) if (Number(w) < weekN() - 3) delete state.week[w], (dirty = true);
  }
  game.onPulse.push(pulse);
  game.benchPulse = pulseOf;

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const me = p.reset ? meOf(a) : m;
    if (typeof p.luck === "number") luck.set(a.id, p.luck);
    if (typeof p.credits === "number") a.credits = p.credits;
    if (p.fresh) newDay(a, me);
    if (p.kit) (me.tools = Object.keys(TOOLS) as Tool[]), (me.gear = Object.keys(GEAR) as Gear[]);
    if (typeof p.job === "string") { const r = residentById.get(String(p.pid ?? RESIDENTS[0]!.id))!; me.day.offers.unshift(makeOffer(me, r, (p.kind as JobKind) ?? "ripara", `dev${me.seq += 1}`, Number(p.seed ?? 1), p.job)); }
    if (typeof p.shelf === "string") for (const id of p.shelf.split(",")) { const u = build(me, modelById.get(id)!, 1, 3, { from: "mercatino" }); (u.st = {}), (u.fixed = true), (u.stars = 5), (u.outs = outsOf(modelById.get(id)!, {})), me.shelf.push(u); }
    if (typeof p.unit === "string" && p.st) { const x = find(me, p.unit); if (x) (x.u.st = p.st as Faults), (x.u.marks = Object.keys(x.u.st)), (x.u.outs = outsOf(modelById.get(x.u.model)!, x.u.st)), (x.u.signs = {}), (x.u.seen = []), (x.u.reads = []); }
    if (typeof p.thing === "number") { const x = find(me, p.unit); if (x) x.u.thing = { i: p.thing, node: modelById.get(x.u.model)!.nodes[0]!.id, s: "fuori" }; }
    if (p.back && me.week) (me.week.n -= 1), (state.week[me.week.n] = { [a.id]: me.week.min ?? 60 });
    if (p.late) for (const j of me.jobs) j.due = 1;
    if (p.setup) Object.assign(me.setup, p.setup);
    if (typeof p.book === "string") Object.assign(me.book, JSON.parse(p.book));
    if (typeof p.know === "string") Object.assign(me.know, JSON.parse(p.know));
    if (p.pulse) pulse();
    changed(a);
    return { ok: true, data: { truth: [...me.jobs.map((j) => j.unit), ...me.shelf].map((u) => ({ id: u.id, model: u.model, st: u.st, marks: u.marks, thing: u.thing })), offers: me.day.offers.map((o) => ({ id: o.id, kind: o.kind, model: o.model })), book: me.book, city: cityOf(a) } };
  }
  /** Un apparecchio che arriva da un caso: conta solo quello che ha in memoria. */
  const on: { tag: ((a: AgentDoc, tag: string, ok: boolean) => void) | null } = { tag: null };
  function lend(a: AgentDoc, r: Resident, tag: string, text: string) {
    const m = meOf(a);
    const seed = hash(`${tag}:${a.id}`);
    const model = pickModel(null, seeded(seed), (x) => Boolean(x.data) && x.nodes.length < 13);
    const unit = build(m, model, m.book.done < 3 ? 1 : 2, seed, { scale: 0.85, from: "cliente" });
    m.jobs.push({ id: `j${m.seq}`, pid: r.id, kind: "dati", text, pay: 60, due: now() + 6 * DAY, wish: null, unit, tag });
    changed(a);
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "bench" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("bench", "state", state);
      dirty = false;
    },
    state, view, on, lend,
  };
}
export type { Val };
