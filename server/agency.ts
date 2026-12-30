// L'agenzia: chi bussa, i passi di un'indagine, il pannello di sughero, il rapporto e quello che succede dopo.
// Regole e tipi in shared/agency.ts, pedinamento e appostamento in shared/agency-play.ts, il caso in server/agency-gen.ts, le parole
// in server/agency-text.ts. La verità resta qui: a chi gioca arrivano solo gli indizi che ha trovato.
import type { AgentDoc, Game } from "./game.ts";
import type { installBench } from "./bench.ts";
import type { installBlock } from "./block.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installSite } from "./site.ts";
import type { installTravel } from "./travel.ts";
import type { Eff } from "./block-text.ts";
import { ACTS, HOW, type How } from "../shared/crowd.ts";
import { REGION_NAME, fmtCr, regionAt } from "../shared/rules.ts";
import {
  ALARM_MAX, CASES_MAX, CHORES, CHORES_DAY, COFFEE_COST, COFFEE_H, DIMS, FILE_DIMS, FOCUS, GEAR, HOURS, KINDS, KIND_IDS, LEAD_H, LEADS, LEVELS, MEAN_IDS, MOTIVE_IDS, NAMES, PAPER_COST, PRIZES, SETUP, SET_KEYS, SHOTS, STEPS, TORCH, blankBook, factText, rankOf,
  type AgencyPulse, type AgencyReply, type AgencyView, type Book, type CaseView, type ChoreKind, type ChoreView, type Clue, type Col, type Dim, type EndView, type Fact, type Gear, type Kind, type LeadKind, type Mark, type Mean, type Motive, type PastRow, type Person, type Rel,
  type SceneView, type SetKey, type Spot, type StepId, type StreetSet, type Suspect, type Thread,
} from "../shared/agency.ts";
import { judgeStake, runTail, type Input, type StakeSpec, type TailSpec } from "../shared/agency-play.ts";
import {
  ALARMED, BLUNDER, BLUNDER_NOTE, CHORE_KO, CHORE_OK, CHORE_TEXT, CHORE_THINGS, COFFEE, DECOYS, DROPPED, FATES, FATES_WRONG, FLED, HOW_CLUES, JAIL_WHY, LEAD_DONE, LEAD_PAID, LEAD_TEXT, LINES_DONE, LOYAL, NEIGH, NOTHING, PAPERS, PREMISES, PRESSED, QUIET, RED_FOUND, RED_KO, RED_NEXT,
  RED_OK, RED_TEXT, RIGHT_NO, RIGHT_YES, RIVALS, RUNNING, SECRETS, NEWS, SOLVED, SORRY_COST, STAKE_SAY, STUDY, STUDY_NONE, TAIL_OK, TAIL_SAY, TAKEN, TALK_OPEN, TALK_SHUT, TALK_SO, TOO_LATE, TRACE_ART, TREMBLE, TREMBLE_NO, UNRELATED, WHY_CLUES, WRONG, type Fate,
} from "./agency-text.ts";
import { allClues, clueOf, judge, mix, pick, plot, seeded, traits, weigh, type Env, type Plot } from "./agency-gen.ts";
import { RESIDENTS, TOWNS, agendaOf, hash, localDay, residentById, roll, townByName, weekdayOf, type Resident } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Out = { says: string; gains?: string[]; bad?: boolean; error?: string; clues?: Clue[]; mark?: AgencyReply["mark"]; tail?: AgencyReply["tail"]; shots?: boolean[] };
type LeadS = { id: string; kind: LeadKind; gives: string; nodeId: string | null; city: string; text: number; done: boolean; wait: boolean };
type SpotS = Spot & { key: string | null; says: string };
type Case = {
  id: string; p: Plot; at: number; due: number; pay: number; alarm: number; clues: Clue[]; threads: Thread[]; marks: Record<string, Partial<Record<Col, Mark>>>; wrong: number; spots: SpotS[]; scene: number; sceneMiss: number; seen: boolean; crossed: string[]; leads: LeadS[];
  talked: string[]; shut: Record<string, number>; asked: Record<string, StepId[]>; spotted: Record<string, number>; pressed: string[]; ran: boolean; held: string | null; week: number | null; spent: number; news: { text: string; n: number } | null; grew: number;
  tail: { pid: string; spec: TailSpec; street: StreetSet } | null; stake: { pid: string; spec: StakeSpec; street: StreetSet } | null;
};
type Offer = { id: string; p: Plot; pay: number };
type Chore = { id: string; kind: ChoreKind; pid: string; who: string; seed: number; text: number; pay: number; done: "bene" | "male" | null; live: { spec?: TailSpec | StakeSpec; street?: StreetSet; spots?: SpotS[]; at: number } | null };
type End = { id: string; kind: Kind; title: string; ok: boolean; stars: number; who: string; said: string; how: Mean; why: Motive; saidHow: Mean; saidWhy: Motive; proof: boolean; pay: number; client: string; city: string; story: string; cold: number | null; days: number };
type Me = {
  sign: string; setup: Record<SetKey, string>; owned: string[]; gear: Gear[]; cases: Case[]; end: End | null; past: PastRow[]; seq: number; book: Book; file: Record<string, Partial<Record<Dim, string>>>;
  day: { d: number; used: number; extra: number; focus: number; offers: Offer[]; chores: Chore[]; coffee: boolean; stake: boolean };
  red: { who: string | null; frags: { text: string; dim: Dim | null; val: string | null }[]; found: number; tries: number; wait: number; done: string[] };
  week: { n: number; score: number | null; /** il fascicolo rimesso nello scaffale: si riapre com'era, sbagli compresi */ kept?: Case } | null; last: { place: number; cr: number } | null;
};
type State = { me: Record<string, Me>; cold: Record<string, Record<string, number>>; rivals: Record<string, number>; rivalDay: number };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const weekN = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const freshSetup = (): Record<SetKey, string> => ({ insegna: "rossa", lampada: "verde", tende: "veneziane", muro: "intonaco", sedia: "legno", amico: "nessuno" });
const WEEKDAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const round = (n: number, k = 10) => Math.round(n / k) * k;
const ROOM = { x0: 26, x1: 454, y0: 92, y1: 124 };
/** Quello che si vede dalla finestra giusta, quando la persona è quella giusta. */
const HOT: Record<Kind, string[]> = {
  furto: ["nasconde", "conta", "nasconde"], ricatto: ["scrive", "conta", "scrive"], lettere: ["scrive", "nasconde", "scrive"], talpa: ["telefona2", "segnala", "scrive"], truffa: ["conta", "pacco", "scrive"], sabotaggio: ["nasconde", "attrezzi", "nasconde"],
  scomparsa: ["ospite", "valigia", "ospite"], testamento: ["brucia", "nasconde", "scrive"], ammiratore: ["fiori", "scrive", "fiori"], innocente: ["conta", "brucia", "nasconde"], fantasma: ["attrezzi", "segnala", "attrezzi"], doppiavita: ["ospite", "abbraccio", "ospite"],
};
const COLD_HOT = ["fiori", "valigia", "ospite", "pacco", "attrezzi", "scrive"];
const stepsOf = (d: Dim) => DIMS[d].by;

export function installAgency(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>, travel: ReturnType<typeof installTravel>, site: ReturnType<typeof installSite> | null, bench: ReturnType<typeof installBench> | null) {
  const people = crowd.api;
  const state: State = { me: {}, cold: {}, rivals: {}, rivalDay: 0, ...(game.store.get<Partial<State>>("agency", "state") ?? {}) };
  let dirty = false;
  const blankDay = (): Me["day"] => ({ d: 0, used: 0, extra: 0, focus: FOCUS, offers: [], chores: [], coffee: false, stake: false });
  const blank = (): Me => ({
    sign: NAMES[0]!, setup: freshSetup(), owned: [], gear: [], cases: [], end: null, past: [], seq: 0, book: blankBook(), file: {}, day: blankDay(), red: { who: null, frags: [], found: 0, tries: 0, wait: 0, done: [] }, week: null, last: null,
  });
  const meOf = (a: AgentDoc): Me => { const m = (state.me[a.id] ??= blank()); if (m.day.d !== today()) newDay(a, m); return m; };
  const changed = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n) game.bump(a, `ag:${k}`, n); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 24); };
  const cityOf = (a: AgentDoc) => travel.cityNow(a) ?? shops.home(a).city;
  const aboard = (a: AgentDoc) => !travel.cityNow(a);
  const res = (id: string) => residentById.get(id)!;
  const has = (m: Me, g: Gear) => m.gear.includes(g);
  function apply(a: AgentDoc, m: Me, r: Resident, e: Eff & { ethics?: number }): string[] {
    const { ethics, ...rest } = e;
    const c0 = a.credits;
    const out = block.apply(a, r, rest, people.townOf(r).city);
    if (a.credits > c0) (m.book.earned += a.credits - c0), game.bump(a, "earned", a.credits - c0), stat(a, "earned", a.credits - c0);
    if (ethics) (a.ethics = clamp(a.ethics + ethics, -100, 100)), out.push(`etica ${ethics > 0 ? "+" : "−"}${Math.abs(ethics)}`);
    return out;
  }
  const spend = (a: AgentDoc, m: Me, cr: number, c?: Case): string | null => { if (a.credits < cr) return `servono ${fmtCr(cr)}`; a.credits -= cr; m.book.spent += cr; if (c) c.spent += cr; return null; };
  const person = (a: AgentDoc, r: Resident, named = true): Person => ({ id: r.id, name: named || people.met(a, r.id) ? r.name : null, handle: r.handle, trade: people.tradeOf(r).label, city: people.townOf(r).city, face: { id: r.id, sex: r.sex }, trust: people.trust(a, r.id) });
  const env = (m: Me | null): Env => ({
    town: (r) => people.townOf(r).city,
    off: (r) => people.jailed(r) || Boolean(m?.cases.some((c) => c.week === null && (c.p.client === r.id || c.p.cast.includes(r.id)))),
    slot: (r, d, h) => { const l = people.agenda(r, d); return l.find((s) => h >= s.from && h < s.to) ?? l.at(-1)!; },
    leads: ["sistema", "sede", "etere", "foto", ...(bench ? (["banco"] as const) : [])],
  });
  /** Per il caso della settimana il mondo è quello di sempre, uguale per tutti: contano le città d'origine. */
  const fixed: Env = { town: (r) => r.city, off: () => false, slot: (r, d, h) => { const l = agendaOf(r, d, { city: r.city, trade: r.trade, job: r.job, extras: [] }); return l.find((s) => h >= s.from && h < s.to) ?? l.at(-1)!; }, leads: ["sistema"] };

  // ---------------------------------------------------------------- lo schedario
  /** Quello che si impara di una persona resta, anche a caso chiuso. */
  function learn(a: AgentDoc, m: Me, pid: string, d: Dim): boolean {
    const v = traits(res(pid))[d];
    if (v === "?" || DIMS[d].eye || m.file[pid]?.[d]) return false;
    if (!m.file[pid]) stat(a, "file");
    (m.file[pid] ??= {})[d] = v;
    stat(a, "fact");
    if (FILE_DIMS.every((x) => m.file[pid]![x] || traits(res(pid))[x] === "?")) stat(a, "whole");
    // chi si conosce da più tempo resta; oltre le duecento schede si perdono le più vuote
    const ids = Object.keys(m.file);
    if (ids.length > 240) delete m.file[ids.filter((x) => x !== pid && x !== m.red.who).sort((x, y) => Object.keys(m.file[x]!).length - Object.keys(m.file[y]!).length)[0]!];
    return true;
  }
  const factsOf = (m: Me, pid: string): Fact[] => FILE_DIMS.filter((d) => m.file[pid]?.[d]).map((d) => ({ dim: d, val: m.file[pid]![d]! }));

  // ---------------------------------------------------------------- la giornata
  function newDay(a: AgentDoc, m: Me) {
    // chi non ha trovato te, ieri, è andato da qualcun altro
    for (const o of m.day.offers) { const n = pick(RIVALS); state.rivals[n] = (state.rivals[n] ?? 0) + 1 + Math.floor(Math.random() * 4) * (o.p.level > 1 ? 1 : 0.5); }
    m.day = { ...blankDay(), d: today() };
    const here = cityOf(a);
    const home = shops.home(a).city;
    const seen = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      const city = i === 0 ? home : i === 1 ? here : weigh<string>([[home, 2], [here, 1], [pick(TOWNS).city, 3]]);
      const o = makeOffer(m, city, i, seen, city === home ? 1 : 1.15);
      if (o) m.day.offers.push(o), seen.add(o.p.kind), seen.add(o.p.client);
    }
    const chores = mix(Object.keys(CHORES) as ChoreKind[]).slice(0, CHORES_DAY);
    m.day.chores = chores.map((k, i) => makeChore(m, k, i, here));
    dirty = true;
  }
  function makeOffer(m: Me, city: string, i: number, not: Set<string>, far = 1, o: { kind?: Kind; level?: number; seed?: number; prem?: number } = {}): Offer | null {
    const s = m.book.solved;
    for (let k = 0; k < 24; k += 1) {
      const kind = o.kind ?? weigh(KIND_IDS.map((x) => [x, not.has(x) ? 0 : KINDS[x].w] as [Kind, number]));
      const level = o.level ?? (s < 1 ? 1 : weigh<number>([[1, s < 4 ? 5 : 2], [2, 4], [3, s < 4 ? 0 : s < 12 ? 2 : 4]]));
      const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
      const p = plot(seed, { kind, city, level, day: today() - 1, ...(o.prem !== undefined ? { prem: o.prem } : {}) }, env(m));
      if (!p || not.has(p.client)) continue;
      return { id: `o${today()}.${i}.${m.seq += 1}`, p, pay: round(LEVELS[level - 1]!.pay * (0.88 + (seed % 100) / 320) * far, 50) };
    }
    return null;
  }

  // ---------------------------------------------------------------- il luogo, con la torcia
  function scatter(n: number, r: () => number): [number, number][] {
    const out: [number, number][] = [];
    for (let k = 0; out.length < n && k < 4000; k += 1) {
      const x = ROOM.x0 + r() * (ROOM.x1 - ROOM.x0);
      const y = ROOM.y0 + r() * (ROOM.y1 - ROOM.y0);
      if (out.every(([u, v]) => Math.hypot(u - x, (v - y) * 1.6) > 34 - k / 200)) out.push([Math.round(x), Math.round(y)]);
    }
    return out;
  }
  const artOf = (key: string) => (key.startsWith("t:") ? TRACE_ART[key.slice(2) as Dim] ?? "foglio" : key.startsWith("h:") ? HOW_CLUES[Number(key.slice(2))]!.art : key.startsWith("y:") ? WHY_CLUES[Number(key.slice(2))]!.art : "foglio");
  function spotsFor(p: Plot): SpotS[] {
    const r = seeded(`${p.seed}:terra`);
    const junk = mix(DECOYS, r).slice(0, 3 + p.level);
    const l = [...p.floor.map((key) => ({ k: artOf(key), key: key as string | null, says: "" })), ...junk.map(([k, says]) => ({ k, key: null as string | null, says }))];
    const at = scatter(l.length, r);
    return mix(l, r).map((x, i) => ({ i, x: at[i]![0], y: at[i]![1], got: false, ...x }));
  }
  const torchOf = (m: Me) => ({ secs: TORCH.secs + (has(m, "torcia") ? 30 : 0), r: TORCH.r + (has(m, "torcia") ? 11 : 0) });
  const sceneView = (m: Me, seed: number, room: { k: "bottega" | "stanza"; id: string }, spots: SpotS[]): NonNullable<SceneView> => ({
    seed, room, spots: spots.map(({ i, x, y, k, got }) => ({ i, x, y, k, got })), ...torchOf(m), left: has(m, "polvere") ? spots.filter((s) => s.key && !s.got).length : null,
  });

  // ---------------------------------------------------------------- la strada, e la finestra
  function streetOf(r: Resident): StreetSet {
    const t = people.townOf(r);
    const h = people.hourAt(t.x);
    return { city: t.city, hour: Math.round(h * 100) / 100, day: localDay(t.x, now()), weather: people.skyNow(t) };
  }
  function tailSpec(m: Me, st: StreetSet, does: string[]): TailSpec {
    const night = st.hour < 6.5 || st.hour > 19.5;
    const wet = st.weather === "pioggia" || st.weather === "temporale" || st.weather === "neve";
    const see = 205 * (st.weather === "nebbia" ? 0.64 : wet ? 0.84 : 1) * (night ? 0.82 : 1);
    const lose = 238 * (st.weather === "nebbia" ? 0.76 : wet ? 0.9 : 1) * (night ? 0.92 : 1) + (has(m, "binocolo") ? 40 : 0);
    const busy = st.hour >= 7 && st.hour < 9.5 || st.hour >= 16.5 && st.hour < 21;
    return { seed: Math.floor(Math.random() * 1e9), see: Math.round(see), lose: Math.round(lose), coat: has(m, "trench") ? 0.72 : 1, crowd: busy ? 0.82 : night ? 1.12 : 1, paper: has(m, "giornale"), soft: has(m, "gomma"), does };
  }
  /** Che cosa fa mentre lo segui: i segni che si vedono per strada, e una cosa sola che non è un segno. */
  function doing(m: Me, r: Resident, want: Dim[], wet: boolean): string[] {
    const t = traits(r);
    const can = FILE_DIMS.filter((d) => stepsOf(d).includes("pedina") && t[d] !== "?" && !m.file[r.id]?.[d] && (d !== "scarpa" || wet) && !(d === "pelo" && t[d] === "niente"));
    const l = [...mix(can.filter((d) => want.includes(d))), ...mix(can.filter((d) => !want.includes(d)))].slice(0, 3).map((d) => `${d}:${t[d]}`);
    for (const x of mix(["posto", "telefono", "vetrina"])) if (l.length < 3) l.push(x);
    return mix(l);
  }
  function stakeSpec(m: Me, seed: number, key: string[]): StakeSpec {
    return { seed, win: hash(`fin:${seed}`) % 12, shots: SHOTS + (has(m, "tele") ? 1 : 0), key };
  }

  // ---------------------------------------------------------------- le ore
  const max = (m: Me) => HOURS + (has(m, "termos") ? 1 : 0) + m.day.extra;
  const left = (m: Me) => max(m) - m.day.used;
  const use = (a: AgentDoc, m: Me, h: number): string | null => { if (left(m) < h) return h > 1 ? `servono ${h} ore, e per oggi ne restano ${Math.max(0, left(m))}` : "per oggi hai finito le ore"; m.day.used += h; m.book.hours += h; stat(a, "hour", h); return null; };

  // ---------------------------------------------------------------- gli indizi
  function give(a: AgentDoc, m: Me, c: Case, key: string, src: string): Clue | null {
    if (key.startsWith("f:")) learn(a, m, key.split(":")[1]!, key.split(":")[2] as Dim);
    if (c.clues.some((x) => x.id === key)) return null;
    const clue = clueOf(c.p, key, src, now());
    c.clues.push(clue);
    if (clue.k === "traccia") (m.book.traces += 1), stat(a, "trace");
    return clue;
  }
  const real = (l: (Clue | null)[]): Clue[] => l.filter((x): x is Clue => x !== null);
  const need = (c: Case) => c.p.dims.filter((d) => !DIMS[d].eye);
  /** I segni che un passo può dire di una persona: prima quelli che servono al caso. */
  const tells = (m: Me, c: Case, pid: string, s: StepId): Dim[] => {
    const l = FILE_DIMS.filter((d) => stepsOf(d).includes(s) && traits(res(pid))[d] !== "?" && !m.file[pid]?.[d]);
    return [...mix(l.filter((d) => need(c).includes(d))), ...mix(l.filter((d) => !need(c).includes(d)))];
  };
  function alarm(a: AgentDoc, m: Me, c: Case, n: number): string[] {
    if (c.week !== null || c.ran) return [];
    c.alarm = clamp(c.alarm + n, 0, ALARM_MAX);
    if (c.alarm < 8) return n > 0 && c.alarm >= 4 ? [pick(ALARMED)] : [];
    c.ran = true;
    c.due = Math.min(c.due, now() + DAY);
    stat(a, "ran");
    line(m, RUNNING, "no");
    return [RUNNING];
  }
  const add = (c: Case, pid: string, s: StepId) => { (c.asked[pid] ??= []).includes(s) || c.asked[pid]!.push(s); };
  const did = (c: Case, pid: string, s: StepId) => Boolean(c.asked[pid]?.includes(s));

  function why(a: AgentDoc, m: Me, c: Case, r: Resident, s: StepId): string | null {
    if (c.week !== null) return "è un caso freddo: le carte sono già tutte qui";
    if (s !== "carte" && aboard(a)) return "sei in viaggio: aspetta di arrivare";
    const slot = people.slotNow(r);
    const out = slot.act === "cella" ? "è in custodia" : slot.act === "viaggio" || slot.act === "trasferta" ? "è fuori città" : null;
    if (s === "parla") {
      if (c.talked.includes(r.id)) return "ti ha già detto quello che doveva dire";
      if ((c.shut[r.id] ?? 0) === today()) return "oggi non ti apre: riprova domani";
      const no = people.unreachable(r);
      if (no) return no;
    }
    if (s === "pedina") {
      if (c.tail) return "stai già seguendo qualcuno";
      if ((c.spotted[r.id] ?? 0) === today()) return "oggi ti ha già visto: domani avrà dimenticato";
      if (did(c, r.id, "pedina") && !tells(m, c, r.id, "pedina").length) return "per strada non ha più niente da dirti";
      if (out ?? (slot.act === "dorme" ? "dorme: a quest'ora non esce" : null)) return out ?? "dorme: a quest'ora non esce";
    }
    if (s === "vicini" && did(c, r.id, "vicini") && !tells(m, c, r.id, "vicini").some((d) => need(c).includes(d))) return "hai già chiesto a tutti";
    if (s === "carte" && did(c, r.id, "carte")) return "le carte le hai già lette";
    if (s === "apposta") { if (m.day.stake) return "una sera, una finestra sola: domani"; if (c.stake) return "sei già in macchina, sotto un'altra finestra"; if (out) return out; if (c.clues.some((x) => x.id === "x" && x.pid === r.id) || did(c, r.id, "apposta")) return "quella finestra l'hai già guardata"; }
    if (s === "affronta") { if (c.marks[r.id]?.ora !== "no") return c.pressed.includes(r.id) ? "ha già detto tutto" : "prima devi sapere che ha mentito"; if (c.pressed.includes(r.id)) return "ha già detto tutto"; const no = people.unreachable(r); if (no) return no; }
    const h = cost(a, c, r, s);
    return left(m) < h ? "per oggi le ore non bastano" : null;
  }
  const waits = (r: Resident) => ACTS[people.slotNow(r).act]?.at !== "fuori";
  /** Fuori città ogni passo costa un'ora di strada; se la persona è in casa, tocca aspettare che esca. */
  const cost = (a: AgentDoc, c: Case, r: Resident | null, s: StepId) => STEPS[s].h + (s !== "carte" && !hereOf(a, c) ? 1 : 0) + (s === "pedina" && r && waits(r) ? 1 : 0);
  const hereOf = (a: AgentDoc, c: Case) => travel.cityNow(a) === c.p.city;

  // ---------------------------------------------------------------- i passi
  function talk(a: AgentDoc, m: Me, c: Case, r: Resident, how: How): Out {
    const good = r.temper.best.includes(how);
    const shut = r.temper.bad === how && people.trust(a, r.id) < 40;
    m.book.talks += 1;
    stat(a, "talk");
    if (shut) {
      c.shut[r.id] = today();
      m.book.shut += 1;
      stat(a, "shut");
      return { says: pick(TALK_SHUT), gains: [...apply(a, m, r, { trust: people.met(a, r.id) ? -2 : 0 }), ...alarm(a, m, c, 1)], bad: true };
    }
    const open = good || people.trust(a, r.id) >= 40;
    c.talked.push(r.id);
    if (open) (m.book.opened += 1), stat(a, "open");
    if (!people.met(a, r.id)) people.meet(a, r.id, 1);
    const q = c.p.alibi[r.id]!;
    const clues = [give(a, m, c, `a:${r.id}`, "a voce")];
    clues.push(give(a, m, c, `f:${r.id}:voce`, "a voce"));
    for (const d of tells(m, c, r.id, "parla").filter((x) => x !== "voce").slice(0, open ? 2 : 1)) clues.push(give(a, m, c, `f:${r.id}:${d}`, "a voce"));
    const gains: string[] = [];
    let says = pick(open ? TALK_OPEN : TALK_SO);
    if (has(m, "registratore")) gains.push(q.lie ? TREMBLE : TREMBLE_NO);
    if (open) {
      // di chi parla: di chi non sopporta, se c'è; mai di chi vuol bene
      const ties = people.tiesNow(r.id);
      const foe = ties.filter((x) => x.tie === "vecchi conti").map((x) => x.id);
      const pal = ties.filter((x) => x.tie !== "vecchi conti").map((x) => x.id);
      const l = c.p.cast.filter((id) => id !== r.id && !pal.includes(id) && !c.clues.some((x) => x.id === `m:${id}:0`));
      const about = l.find((id) => foe.includes(id)) ?? l[0];
      if (about) clues.push(give(a, m, c, `m:${about}:0`, r.name));
      else if (c.p.cast.some((id) => pal.includes(id))) says = pick(LOYAL);
    }
    a.xp += open ? 8 : 4;
    return { says, gains: [...gains, ...apply(a, m, r, { trust: good ? 3 : 1 })], clues: real(clues) };
  }
  function around(a: AgentDoc, m: Me, c: Case, r: Resident): Out {
    add(c, r.id, "vicini");
    m.book.neigh += 1;
    stat(a, "neigh");
    const q = c.p.alibi[r.id]!;
    const l = tells(m, c, r.id, "vicini");
    const must = l.filter((d) => need(c).includes(d));
    const clues = [...must, ...l.filter((d) => !must.includes(d))].slice(0, 2).map((d) => give(a, m, c, `f:${r.id}:${d}`, "in portineria"));
    if (q.claim === "casa" || q.claim === "sonno" || q.claim === "fuori") clues.push(give(a, m, c, `v:${r.id}`, "chi c'era"));
    c.p.motives[r.id]!.forEach((mo, i) => { if (["gelosia", "amore", "paura", "orgoglio", "gioco"].includes(mo)) clues.push(give(a, m, c, `m:${r.id}:${i}`, "in portineria")); });
    a.xp += 5;
    return { says: pick(NEIGH), clues: real(clues), gains: r.id === c.p.who && Math.random() < 0.25 ? alarm(a, m, c, 1) : [] };
  }
  /** Chi ha già aperto un sistema della città legge le carte senza pagare nessuno. */
  const free = (a: AgentDoc, c: Case) => townByName.get(c.p.city)!.nodes.some((x) => { const n = game.nodes.get(x.id) as unknown as { backdoors?: { ownerId: string }[]; badges?: { agentId: string; until: number }[] } | undefined; return Boolean(n?.backdoors?.some((b) => b.ownerId === a.id) || n?.badges?.some((b) => b.agentId === a.id && b.until > now())); });
  function papers(a: AgentDoc, m: Me, c: Case, r: Resident): Out {
    const price = free(a, c) ? 0 : Math.round(PAPER_COST * (has(m, "rubrica") ? 0.5 : 1));
    const e = price ? spend(a, m, price, c) : null;
    if (e) return { says: "", error: e };
    add(c, r.id, "carte");
    m.book.papers += 1;
    stat(a, "paper");
    const q = c.p.alibi[r.id]!;
    const clues = tells(m, c, r.id, "carte").map((d) => give(a, m, c, `f:${r.id}:${d}`, "in archivio"));
    if (q.claim === "lavoro" || q.claim === "rete") clues.push(give(a, m, c, `v:${r.id}`, "in archivio"));
    c.p.motives[r.id]!.forEach((mo, i) => { if (["soldi", "vendetta", "principio"].includes(mo)) clues.push(give(a, m, c, `m:${r.id}:${i}`, "in archivio")); });
    a.xp += 5;
    return { says: pick(PAPERS), clues: real(clues), gains: price ? [`−${fmtCr(price)}`] : ["gratis: in città hai già un sistema aperto"] };
  }
  function press(a: AgentDoc, m: Me, c: Case, r: Resident): Out {
    c.pressed.push(r.id);
    stat(a, "press");
    const q = c.p.alibi[r.id]!;
    if (r.id !== c.p.who) {
      c.marks[r.id] = { ...c.marks[r.id], ora: "si" };
      stat(a, "secret");
      const clue: Clue = { id: `n:${r.id}`, k: "nota", pid: r.id, dim: null, val: null, text: SECRETS[q.secret ?? 0]!, src: "messo alle strette", at: now() };
      c.clues.push(clue);
      return { says: SECRETS[q.secret ?? 0]!, clues: [clue], gains: [...apply(a, m, r, { trust: -3 }), "ha mentito, ma non c'entra"] };
    }
    const next = [...c.p.hows.map((i) => `h:${i}`), ...c.p.whys.map((i) => `y:${i}`), `m:${r.id}:0`, `m:${r.id}:1`].find((k) => !c.clues.some((x) => x.id === k) && !(k.endsWith(":1") && !c.p.motives[r.id]![1]));
    return { says: pick(PRESSED), clues: real(next ? [give(a, m, c, next, "sfuggito parlando")] : []), gains: [...apply(a, m, r, { trust: -5 }), ...alarm(a, m, c, 2)] };
  }
  /** Le cose viste per strada, e com'è finita. */
  const isInput = (l: unknown): l is Input[] => Array.isArray(l) && l.length <= 900 && l.every((x) => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && x[0] >= 0 && x[0] <= 5000 && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 5) && l.every((x, i) => !i || x[0] >= l[i - 1]![0]);
  function tailBook(a: AgentDoc, m: Me, e: ReturnType<typeof runTail>, st: StreetSet) {
    const n = e.notes.filter(Boolean).length;
    m.book.tails += 1;
    m.book.px += e.walked;
    m.book.notes += n;
    stat(a, "tail");
    stat(a, "note", n);
    stat(a, "px", Math.round(e.walked / 10));
    if (e.end === "visto") (m.book.seen += 1), stat(a, "spotted");
    if (e.end === "perso") (m.book.lost += 1), stat(a, "lost");
    if (e.end !== "ok") return;
    stat(a, "arrive");
    if (e.peak < 30) (m.book.clean += 1), stat(a, "ghost");
    if (st.hour < 6 || st.hour >= 21) stat(a, "night");
    if (["pioggia", "temporale", "neve"].includes(st.weather)) stat(a, "rain");
    if (st.weather === "nebbia") stat(a, "fog");
    if (n >= 3) stat(a, "full");
  }
  function tailEnd(a: AgentDoc, m: Me, c: Case, inputs: Input[]): Out {
    const { pid, spec, street } = c.tail!;
    const r = res(pid);
    c.tail = null;
    add(c, pid, "pedina");
    const e = runTail(spec, inputs);
    tailBook(a, m, e, street);
    const clues: (Clue | null)[] = [];
    const gains: string[] = [];
    spec.does.forEach((d, i) => {
      if (!e.notes[i]) return;
      if (d.includes(":")) return void clues.push(give(a, m, c, `f:${pid}:${d.split(":")[0]}`, "per strada"));
      const mo = c.p.motives[pid]!.map((_, k) => `m:${pid}:${k}`).find((k) => !c.clues.some((x) => x.id === k));
      if (mo && d !== "vetrina") clues.push(give(a, m, c, mo, "per strada"));
    });
    if (e.end === "ok") {
      const s = people.slotNow(r);
      const to = s.place && ACTS[s.act]?.at === "fuori" ? s.place : null;
      gains.push(to ? `è andata a finire ${/^(al|in|sul|vicino|a) /.test(to) ? to : `da ${to}`}` : "è andata a finire a casa");
      a.xp += 14;
    } else gains.push(...(e.end === "visto" ? ((c.spotted[pid] = today()), alarm(a, m, c, pid === c.p.who ? 3 : 1)) : []));
    return { says: pick(e.end === "ok" ? TAIL_OK : TAIL_SAY[e.end]), bad: e.end !== "ok", clues: real(clues), gains, tail: { end: e.end, notes: e.notes, peak: e.peak } };
  }
  const isShots = (l: unknown): l is [number, number][] => Array.isArray(l) && l.length <= 12 && l.every((x) => Array.isArray(x) && x.length === 2 && x.every((n) => typeof n === "number" && Number.isFinite(n)));
  function stakeEnd(a: AgentDoc, m: Me, c: Case, shots: [number, number][]): Out {
    const { pid, spec } = c.stake!;
    c.stake = null;
    const got = judgeStake(spec, shots);
    const n = got.filter(Boolean).length;
    m.book.stakes += 1;
    m.book.shots += Math.min(spec.shots, shots.length);
    m.book.good += n;
    stat(a, "stake");
    stat(a, "good", n);
    if (n >= 3) stat(a, "roll");
    if (!n) return { says: pick(STAKE_SAY.no), bad: true, shots: got, gains: alarm(a, m, c, pid === c.p.who ? 1 : 0) };
    add(c, pid, "apposta");
    a.xp += 16;
    if (pid === c.p.who) { stat(a, "proof"); return { says: pick(STAKE_SAY.ok), shots: got, clues: real([give(a, m, c, "x", "dalla finestra")]) }; }
    const text = pick(QUIET);
    const clue: Clue = { id: `q:${pid}`, k: "nota", pid, dim: null, val: null, text, src: "dalla finestra", at: now() };
    c.clues.push(clue);
    const extra = c.p.motives[pid]!.map((_, k) => `m:${pid}:${k}`).find((k) => !c.clues.some((x) => x.id === k));
    return { says: text, shots: got, clues: real([clue, extra ? give(a, m, c, extra, "dalla finestra") : null]), gains: ["niente a che vedere con il caso"] };
  }

  // ---------------------------------------------------------------- le piste che passano da altre parti
  function leadsFor(a: AgentDoc, m: Me, p: Plot, id: string): LeadS[] {
    const town = townByName.get(p.city)!;
    const nodes = town.nodes.map((n) => game.nodes.get(n.id)).filter((n): n is NonNullable<typeof n> => Boolean(n && !n.hidden && n.kind !== "home" && n.kind !== "relay" && n.kind !== "gateway")).sort((x, y) => game.tierOf(x) - game.tierOf(y));
    const doors = site ? site.doors(a, p.city) : [];
    return p.leads.map((l, i) => {
      const z = hash(`${p.seed}:pista:${i}`);
      let kind = l.kind;
      if (kind === "sede" && !doors.length) kind = "foto";
      if (kind === "sistema" && !nodes.length) kind = "etere";
      const n = kind === "sistema" ? nodes[z % Math.min(3, nodes.length)]! : kind === "sede" ? doors[z % doors.length]! : null;
      if (n && kind === "sistema") game.reveal(a, n.id);
      return { id: `${id}.${i}`, kind, gives: l.gives, nodeId: n?.id ?? null, city: p.city, text: z % LEAD_TEXT[kind].length, done: false, wait: false };
    });
  }
  function solveLead(a: AgentDoc, m: Me, c: Case, l: LeadS, paid: boolean): Clue[] {
    l.done = true;
    l.wait = false;
    m.book.leads += paid ? 0 : 1;
    if (!paid) stat(a, `lead:${l.kind}`), stat(a, "lead"), (a.xp += 20);
    // se quello che dava lo sai già, ne esce un'altra cosa
    const key = c.clues.some((x) => x.id === l.gives) ? [...c.p.hows.map((i) => `h:${i}`), ...c.p.whys.map((i) => `y:${i}`), ...c.p.cast.map((id) => `v:${id}`), ...c.p.cast.map((id) => `m:${id}:0`)].find((k) => !c.clues.some((x) => x.id === k)) : l.gives;
    const clue = key ? give(a, m, c, key, paid ? "da un contatto" : LEAD_DONE[l.kind]) : null;
    line(m, `${titleOf(c.p)}: ${LEADS[l.kind].label.toLowerCase()}, fatto`, "ok");
    changed(a);
    return clue ? [clue] : [];
  }
  /** Qualcosa di fatto altrove chiude una pista: il primo caso che l'aspettava. */
  function trip(a: AgentDoc, kind: LeadKind, ok: (l: LeadS) => boolean) {
    const m = state.me[a.id];
    if (!m || a.npc) return;
    for (const c of m.cases) { const l = c.leads.find((x) => x.kind === kind && !x.done && ok(x)); if (l) { solveLead(a, m, c, l, false); return; } }
  }
  const prevDeed = game.deed.bind(game);
  game.deed = (agent, d, node) => { prevDeed(agent, d, node); if (node && !agent.npc) trip(agent as AgentDoc, "sistema", (l) => l.nodeId === node.id); };
  const prevBump = game.bump.bind(game);
  game.bump = (agent, key, n) => {
    const out = prevBump(agent, key, n);
    const a = agent as AgentDoc;
    if (!a.npc && state.me[a.id]?.cases.length) {
      if (key === "st:out" && site) { const node = site.state.me[a.id]?.run?.node; trip(a, "sede", (l) => l.nodeId === node); }
      else if (key === "rf:rec") trip(a, "etere", (l) => l.city === travel.cityNow(a));
      else if (key === "ph:shot") trip(a, "foto", (l) => l.city === travel.cityNow(a));
    }
    return out;
  };
  if (bench) bench.on.tag = (a, tag, ok) => {
    const m = state.me[a.id];
    const c = m?.cases.find((x) => x.leads.some((l) => l.id === tag));
    const l = c?.leads.find((x) => x.id === tag);
    if (!m || !c || !l || l.done) return;
    if (ok) solveLead(a, m, c, l, false);
    else (l.wait = false), changed(a);
  };

  // ---------------------------------------------------------------- aprire e chiudere
  const titleOf = (p: Plot) => PREMISES[p.kind][p.prem]!.title;
  function open(a: AgentDoc, m: Me, p: Plot, pay: number, week: number | null): Case {
    m.seq += 1;
    const id = `k${m.seq}`;
    const c: Case = {
      id, p, at: now(), due: now() + LEVELS[p.level - 1]!.days * DAY, pay, alarm: 0, clues: [], threads: [], marks: {}, wrong: 0, spots: spotsFor(p), scene: 0, sceneMiss: 0, seen: false, crossed: [], leads: week === null ? leadsFor(a, m, p, id) : [], talked: [], shut: {}, asked: {}, spotted: {}, pressed: [],
      ran: false, held: null, week, spent: 0, news: null, grew: 0, tail: null, stake: null,
    };
    if (week === null) {
      for (const k of p.first) give(a, m, c, k, "chi ti ha chiamato");
      // quello che lo schedario sa già non va chiesto di nuovo
      for (const pid of p.cast) for (const d of need(c)) if (m.file[pid]?.[d]) give(a, m, c, `f:${pid}:${d}`, "schedario"), stat(a, "known");
    } else for (const k of mix(allClues(p), seeded(p.seed))) c.clues.push(clueOf(p, k, "dal fascicolo", now()));
    m.cases.push(c);
    return c;
  }
  /** Il caso va avanti anche da solo: ogni giorno che passa succede qualcosa, e se ne impara una cosa in più. */
  const NEWS_H = 20;
  function grow(a: AgentDoc, m: Me, c: Case) {
    while (c.week === null && c.grew < c.p.hold.length && now() - c.at > (c.grew + 1) * NEWS_H * H) {
      const key = c.p.hold[c.grew]!;
      const l = NEWS[c.p.kind];
      const text = l[(c.p.seed + c.grew) % l.length]!;
      c.grew += 1;
      c.news = { text, n: c.grew };
      if (!give(a, m, c, key, "dagli ultimi fatti")) { const x = [...c.p.cast.map((id) => `v:${id}`), ...c.p.cast.map((id) => `m:${id}:0`)].find((k) => !c.clues.some((q) => q.id === k)); if (x) give(a, m, c, x, "dagli ultimi fatti"); }
      stat(a, "news");
      line(m, `${titleOf(c.p)}: ${text}`);
      changed(a);
    }
  }
  const isDone = (c: Case) => c.p.cast.filter((id) => !Object.entries(c.marks[id] ?? {}).some(([k, v]) => v === "no" && k !== "ora" && k !== "movente"));
  function report(a: AgentDoc, m: Me, c: Case, who: string, how: Mean, mot: Motive): Out {
    const p = c.p;
    const ok = who === p.who;
    const proof = c.clues.some((x) => x.id === "x");
    const only = isDone(c);
    // una stella per il nome, una per il come, una per il perché, una per la prova, una se ogni altro nome è stato escluso con il filo
    const stars = ok ? 1 + Number(how === p.how) + Number(mot === p.why) + Number(proof) + Number(only.length === 1 && only[0] === p.who) : 0;
    const client = res(p.client);
    const days = Math.max(1, Math.ceil((now() - c.at) / DAY));
    m.cases = m.cases.filter((x) => x !== c);
    if (c.week !== null) {
      const score = Math.max(0, (ok ? 40 : 0) + (ok && how === p.how ? 20 : 0) + (ok && mot === p.why ? 20 : 0) + Math.max(0, 20 - c.wrong * 4) - (ok ? 0 : 10));
      (state.cold[c.week] ??= {})[a.id] = score;
      m.week = { n: c.week, score };
      m.book.colds += 1;
      m.book.best = Math.max(m.book.best ?? 0, score);
      stat(a, "cold");
      if (score >= 100) stat(a, "coldmax");
      a.xp += 20 + Math.round(score * 0.6);
      line(m, `Il caso freddo della settimana: ${score} punti su 100`, ok ? "ok" : "no");
      m.end = { id: c.id, kind: p.kind, title: titleOf(p), ok, stars, who: p.who, said: who, how: p.how, why: p.why, saidHow: how, saidWhy: mot, proof: false, pay: 0, client: p.client, city: p.city, story: ok ? "Un fascicolo che nessuno apriva da anni adesso ha un nome in copertina." : "Il fascicolo torna nello scaffale. Quello vero era un altro nome.", cold: score, days };
      return { says: "", gains: [`esperienza +${20 + Math.round(score * 0.6)}`] };
    }
    const b = m.book;
    const gains: string[] = [];
    let story: string;
    let pay = 0;
    if (ok) {
      pay = round(c.pay * (0.4 + 0.15 * stars));
      b.solved += 1;
      b.stars += stars;
      b.kinds[p.kind] = (b.kinds[p.kind] ?? 0) + 1;
      if (!b.cities.includes(p.city)) b.cities.push(p.city), stat(a, "city");
      b.streak += 1;
      if (b.streak > b.peak) (b.peak = b.streak), stat(a, "streak");
      stat(a, "solve");
      stat(a, "star", stars);
      stat(a, `kind:${p.kind}`);
      if (stars === 5) (b.five += 1), stat(a, "five");
      if (p.level === 3) stat(a, "dark");
      if (days <= 1) stat(a, "quick");
      if (c.ran) stat(a, "caught");
      if (!c.wrong && c.threads.length >= 4) stat(a, "sure");
      if (!c.spent) stat(a, "poor");
      if (c.alarm === 0) stat(a, "hush");
      if (p.city !== shops.home(a).city) stat(a, "away");
      if (proof) stat(a, "case");
      const xp = 30 + stars * 14 * p.level;
      a.xp += xp;
      gains.push(`esperienza +${xp}`);
      if (c.held) { const h = res(c.held); if (people.jailed(h)) people.free(h), (b.freed += 1), stat(a, "freed"), gains.push(`${h.name} torna a casa stasera`), gains.push(...apply(a, m, h, { trust: 14 })); }
      people.say("storia", null, p.city, SOLVED[p.kind], m.sign);
      gains.push(...redThread(a, m, p));
      story = SOLVED[p.kind];
      line(m, `${titleOf(p)}: ${"★".repeat(stars)}`, "ok");
    } else {
      b.wrong += 1;
      b.streak = 0;
      stat(a, "wrong");
      gains.push(...apply(a, m, client, { trust: -8 }), ...apply(a, m, res(who), { trust: -14 }));
      if (!KINDS[p.kind].soft && !people.jailed(res(who))) people.jail(res(who), 8, "un'agenzia ha fatto il nome sbagliato");
      people.note(who, BLUNDER_NOTE);
      story = pick(BLUNDER);
      line(m, `${titleOf(p)}: il nome sbagliato`, "no");
    }
    m.end = { id: c.id, kind: p.kind, title: titleOf(p), ok, stars, who: p.who, said: who, how: p.how, why: p.why, saidHow: how, saidWhy: mot, proof, pay, client: p.client, city: p.city, story, cold: null, days };
    m.past.unshift({ id: c.id, kind: p.kind, title: titleOf(p), city: p.city, stars, ok, at: now(), days, who: res(p.who).name, how: p.how, why: p.why, fate: null });
    m.past = m.past.slice(0, 60);
    return { says: "", gains, bad: !ok };
  }
  const fatesOf = (e: End): Fate[] => (e.cold !== null ? [] : e.ok ? FATES[e.kind] : FATES_WRONG);
  function fate(a: AgentDoc, m: Me, id: string): Out {
    const e = m.end!;
    const f = fatesOf(e).find((x) => x.id === id);
    if (!f) return { says: "", error: "scegli che cosa fare" };
    if (f.id === "scusa") { const no = spend(a, m, SORRY_COST); if (no) return { says: "", error: no }; }
    const other = res(e.ok ? e.who : e.said);
    const pay = round(e.pay * f.pay);
    const gains = [...apply(a, m, res(e.client), { ...f.client, ...(pay ? { cr: pay } : {}) }), ...apply(a, m, other, f.other).map((x) => `${other.name}: ${x}`)];
    people.note(other.id, f.mark);
    if (f.jail && !people.jailed(other)) people.jail(other, f.jail, "un'agenzia ha portato le carte in questura");
    m.book.fates[f.id] = (m.book.fates[f.id] ?? 0) + 1;
    stat(a, `fate:${f.id}`);
    const row = m.past.find((x) => x.id === e.id);
    if (row) row.fate = f.label;
    m.end = null;
    return { says: pick(f.says), gains };
  }
  function late(a: AgentDoc, m: Me, c: Case) {
    m.cases = m.cases.filter((x) => x !== c);
    if (c.week !== null) return;
    m.book.late += 1;
    m.book.streak = 0;
    stat(a, "late");
    if (people.met(a, c.p.client)) people.addTrust(a, c.p.client, -6);
    if (c.ran) { const r = res(c.p.who); const d = localDay(people.townOf(r).x, now()); const to = pick(TOWNS.filter((t) => t.city !== people.townOf(r).city)).city; for (const k of [0, 1]) people.extra(r.id, { day: d + 1 + k, from: 7, to: 24, act: "trasferta", place: to }); }
    if (c.held && people.jailed(res(c.held))) people.free(res(c.held));
    const n = pick(RIVALS);
    state.rivals[n] = (state.rivals[n] ?? 0) + 3;
    line(m, `${titleOf(c.p)}: ${c.ran ? FLED : pick(TOO_LATE)}`, "no");
    m.past.unshift({ id: c.id, kind: c.p.kind, title: titleOf(c.p), city: c.p.city, stars: 0, ok: false, at: now(), days: Math.ceil((now() - c.at) / DAY), who: "", how: c.p.how, why: c.p.why, fate: null });
    changed(a);
  }

  // ---------------------------------------------------------------- il filo rosso: chi manda i casi
  const RED_NEED = 5;
  function redThread(a: AgentDoc, m: Me, p: Plot): string[] {
    const q = m.red;
    if (!q.who) {
      const l = Object.keys(m.file).filter((id) => !q.done.includes(id) && id !== p.who);
      if (m.book.solved < 2 || !l.length) return [];
      q.who = pick(l);
      q.frags = [];
    }
    const r = res(q.who);
    const t = traits(r);
    const facts = FILE_DIMS.filter((d) => t[d] !== "?" && t[d] !== "niente");
    const all: Me["red"]["frags"] = [
      { text: `${RED_TEXT.region} Viene da qui: ${REGION_NAME[regionAt(r.x, r.y)]}.`, dim: null, val: null },
      ...mix(facts, seeded(`rosso:${r.id}`)).slice(0, 5).map((d) => ({ text: factText(d, t[d]), dim: d as Dim | null, val: t[d] as string | null })),
      { text: `${RED_TEXT.age} È del ${Math.floor((2039 - r.age) / 10) * 10}, o giù di lì.`, dim: null, val: null },
    ];
    const next = all.find((x) => !q.frags.some((y) => y.text === x.text));
    if (!next) return [];
    q.frags.push(next);
    stat(a, "red");
    return [RED_FOUND];
  }
  function name(a: AgentDoc, m: Me, pid: string): Out {
    const q = m.red;
    if (!q.who) return { says: "", error: "non c'è ancora nessun filo da tirare" };
    if (q.wait > now()) return { says: "", error: "riprova domani" };
    if (q.frags.length < 3) return { says: "", error: "servono almeno tre biglietti" };
    if (!residentById.has(pid) || !m.file[pid]) return { says: "", error: "cerca fra le persone dello schedario" };
    q.tries += 1;
    if (pid !== q.who) { q.wait = now() + 18 * H; return { says: pick(RED_KO), gains: apply(a, m, res(pid), { trust: -2 }), bad: true }; }
    q.found += 1;
    q.done.push(pid);
    q.who = null;
    q.frags = [];
    stat(a, "redfound");
    people.note(pid, "mandava casi a un'agenzia, senza firmarsi");
    line(m, `Il filo rosso: era ${res(pid).name}`, "ok");
    return { says: `${pick(RED_OK)} ${RED_NEXT}`, gains: apply(a, m, res(pid), { trust: 30, xp: 180, fame: 6, secret: true, cr: 900 }) };
  }

  // ---------------------------------------------------------------- il caso freddo
  const coldPlot = (w: number): Plot => {
    for (let k = 0; ; k += 1) { const seed = hash(`freddo:${w}:${k}`); const r = seeded(seed); const p = plot(seed, { kind: pick(KIND_IDS, r), city: pick(TOWNS, r).city, level: 3, day: (w * 7 - 3) }, fixed); if (p) return p; }
  };
  function coldRows(a: AgentDoc | null, w: number, all: boolean): { name: string; score: number; me: boolean }[] {
    const gone = all ? 1 : ((now() / DAY + 3) % 7) / 7;
    const l = RESIDENTS.map((r) => ({ r, k: hash(`cf:${w}:${r.id}`) })).sort((x, y) => x.k - y.k).slice(0, 15).filter((x) => roll(`cq:${w}:${x.r.id}`) < gone + 0.15);
    const rows = l.map(({ r }) => { const z = roll(`cp:${w}:${r.id}`); return { name: r.handle, score: z < 0.2 ? round(6 + z * 80, 4) : 40 + round(20 * (Math.floor(z * 10) % 3) + Math.max(0, 20 - Math.floor(roll(`cw:${w}:${r.id}`) * 7) * 4), 4), me: false }; });
    for (const [id, score] of Object.entries(state.cold[w] ?? {})) { const g = game.agents.get(id); if (g) rows.push({ name: g.handle, score, me: id === a?.id }); }
    return rows.sort((x, y) => y.score - x.score || Number(y.me) - Number(x.me));
  }
  function settle(a: AgentDoc, m: Me) {
    if (!m.week || m.week.n >= weekN()) return;
    const w = m.week;
    m.week = null;
    m.cases = m.cases.filter((c) => c.week === null);
    dirty = true;
    if (w.score === null) return;
    const place = coldRows(a, w.n, true).findIndex((x) => x.me) + 1;
    const cr = PRIZES[place - 1] ?? 0;
    m.last = { place, cr };
    if (cr) (a.credits += cr), (m.book.earned += cr), game.bump(a, "earned", cr), stat(a, "podium"), game.addFame(a, 6);
    if (place === 1) stat(a, "coldwin");
    line(m, `Caso freddo: posto ${place}`, place && place <= 3 ? "ok" : "info");
    changed(a);
  }

  // ---------------------------------------------------------------- pratiche veloci
  function makeChore(m: Me, kind: ChoreKind, i: number, city: string): Chore {
    const near = RESIDENTS.filter((r) => people.townOf(r).city === city && !people.jailed(r));
    const seed = Math.floor(Math.random() * 1e9);
    const who = kind === "volto" ? lineup(seed)[0]! : pick(near.length ? near : RESIDENTS);
    const client = pick((near.length > 1 ? near : RESIDENTS).filter((r) => r !== who));
    return { id: `p${today()}.${i}.${m.seq += 1}`, kind, pid: client.id, who: who.id, seed, text: seed % CHORE_TEXT[kind].length, pay: round(CHORES[kind].pay * (0.85 + (seed % 40) / 100), 5), done: null, live: null };
  }
  /** Cinque ritratti: uno solo ha tutti i segni della descrizione. Il primo della lista è quello giusto. */
  function lineup(seed: number): Resident[] {
    const r = seeded(seed);
    const eye: Dim[] = ["occhiali", "capelli", "vestito"];
    for (;;) {
      const who = pick(RESIDENTS, r);
      const t = traits(who);
      const know = eye.filter((d) => t[d] !== "?");
      if (know.length < 2) continue;
      // chi gli somiglia in quasi tutto è più difficile da scartare
      const l = mix(RESIDENTS.filter((x) => x !== who && x.sex === who.sex && know.every((d) => traits(x)[d] !== "?") && know.some((d) => traits(x)[d] !== t[d])), r).sort((x, y) => know.filter((d) => traits(y)[d] === t[d]).length - know.filter((d) => traits(x)[d] === t[d]).length);
      if (l.length >= 8) return [who, ...mix(l.slice(0, 8), r).slice(0, 4)];
    }
  }
  function choreView(a: AgentDoc, m: Me, q: Chore): ChoreView {
    const base = { id: q.id, kind: q.kind, text: CHORE_TEXT[q.kind][q.text]!, done: q.done, pay: q.pay, client: person(a, res(q.pid), false), why: null as string | null, live: null as ChoreView["live"] };
    if (!q.done && !q.live) base.why = q.kind !== "volto" && aboard(a) ? "sei in viaggio: aspetta di arrivare" : left(m) < CHORES[q.kind].h ? "per oggi le ore non bastano" : null;
    if (q.live && !q.done) {
      const face = person(a, res(q.who), false).face;
      if (q.kind === "segui") base.live = { k: "segui", pid: q.who, spec: q.live.spec as TailSpec, street: q.live.street!, face };
      if (q.kind === "finestra") base.live = { k: "finestra", pid: q.who, spec: q.live.spec as StakeSpec, street: q.live.street!, face };
      if (q.kind === "torcia") base.live = { k: "torcia", scene: sceneView(m, q.seed, choreRoom(q), q.live.spots!), what: CHORE_THINGS[q.seed % CHORE_THINGS.length]![1] };
      if (q.kind === "volto") { const l = lineup(q.seed); const t = traits(l[0]!); base.live = { k: "volto", traits: (["occhiali", "capelli", "vestito"] as Dim[]).filter((d) => t[d] !== "?").map((d) => factText(d, t[d])), faces: mix(l, seeded(q.seed + 9)).map((r) => ({ id: r.id, face: { id: r.id, sex: r.sex } })) }; }
    }
    return base;
  }
  const choreRoom = (q: Chore) => pick(Object.values(PREMISES).flat(), seeded(q.seed)).room;
  function startChore(a: AgentDoc, m: Me, q: Chore): Out {
    const e = use(a, m, CHORES[q.kind].h);
    if (e) return { says: "", error: e };
    q.live = { at: now() };
    const r = res(q.who);
    const st = streetOf(r);
    if (q.kind === "segui") (q.live.street = st), (q.live.spec = tailSpec(m, st, doing(m, r, [], ["pioggia", "temporale", "neve"].includes(st.weather))));
    if (q.kind === "finestra") (q.live.street = st), (q.live.spec = stakeSpec(m, q.seed, mix(COLD_HOT, seeded(q.seed)).slice(0, 3)));
    if (q.kind === "torcia") {
      const z = seeded(q.seed + 3);
      const what = CHORE_THINGS[q.seed % CHORE_THINGS.length]!;
      const l = [{ k: what[0], key: "x" as string | null, says: "" }, ...mix(DECOYS.filter(([k]) => k !== what[0]), z).slice(0, 7).map(([k, says]) => ({ k, key: null as string | null, says }))];
      const at = scatter(l.length, z);
      q.live.spots = mix(l, z).map((x, i) => ({ i, x: at[i]![0], y: at[i]![1], got: false, ...x }));
    }
    return { says: "" };
  }
  function endChore(a: AgentDoc, m: Me, q: Chore, ok: boolean, o: Partial<Out> = {}): Out {
    q.done = ok ? "bene" : "male";
    q.live = null;
    const gains = [...(o.gains ?? [])];
    if (ok) {
      m.book.chores += 1;
      stat(a, "chore");
      stat(a, `chore:${q.kind}`);
      a.xp += 12;
      gains.push(...apply(a, m, res(q.pid), { cr: q.pay, trust: 2 }), "esperienza +12");
      if (m.day.chores.every((x) => x.done === "bene")) stat(a, "sweep");
      line(m, `Pratica: ${CHORES[q.kind].label.toLowerCase()}`, "ok");
    }
    return { says: pick(ok ? CHORE_OK : CHORE_KO), bad: !ok, ...o, gains };
  }

  // ---------------------------------------------------------------- quello che si vede
  function whenText(p: Plot): string {
    const h = p.hour >= 24 ? p.hour - 24 : p.hour;
    return `${WEEKDAYS[weekdayOf(p.day)]}, verso le ${Math.floor(h)}${h % 1 ? ":30" : ""}`;
  }
  function caseView(a: AgentDoc, m: Me, c: Case): CaseView {
    const p = c.p;
    const steps: StepId[] = ["parla", "pedina", "vicini", "carte", "apposta", "affronta"];
    const only = isDone(c);
    const suspects: Suspect[] = p.cast.map((id) => {
      const r = res(id);
      const ties = people.tiesNow(id).filter((x) => p.cast.includes(x.id) || x.id === p.client);
      const w: Suspect["why"] = {};
      const h: Suspect["h"] = {};
      for (const s of steps) { const no = why(a, m, c, r, s); if (no) w[s] = no; h[s] = cost(a, c, r, s); }
      const s = people.slotNow(r);
      return {
        ...person(a, r), act: ACTS[s.act]?.label ?? s.act, why: w, h, wait: waits(r), tie: ties.length ? `${TIE_SAY[ties[0]!.tie] ?? "conosce"} ${res(ties[0]!.id).name}` : null, note: people.hello(a, r), lied: c.marks[id]?.ora === "no", facts: factsOf(m, id), talked: c.talked.includes(id), asked: c.asked[id] ?? [],
      };
    });
    const dims = [...new Set(c.clues.filter((x) => x.k === "traccia").map((x) => x.dim!))];
    const prem = PREMISES[p.kind][p.prem]!;
    const more = c.spots.some((s) => s.key && !s.got);
    const sh = cost(a, c, null, "scena") - (c.seen ? 1 : 0);
    return {
      id: c.id, kind: p.kind, title: prem.title, text: prem.text, city: p.city, here: hereOf(a, c), level: p.level, client: person(a, res(p.client)), at: c.at, due: c.due, pay: c.pay, when: whenText(p), alarm: c.alarm, suspects,
      news: c.news, next: c.week === null && c.grew < p.hold.length ? c.at + (c.grew + 1) * NEWS_H * H : null, clues: c.clues, threads: c.threads, marks: c.marks, cols: [...dims, "ora", "movente"], seen: c.seen, crossed: c.crossed, ran: c.ran, cold: c.week !== null, ripe: only.length === 1 && c.p.cast.every((id) => id === only[0] || Object.keys(c.marks[id] ?? {}).length) ? only[0]! : null,
      leads: c.leads.map((l) => { const n = l.nodeId ? game.nodes.get(l.nodeId) : null; return { id: l.id, kind: l.kind, text: LEAD_TEXT[l.kind][l.text]!, where: l.kind === "banco" ? "" : n?.org ?? l.city, nodeId: l.kind === "sistema" ? l.nodeId : null, pay: Math.round(LEADS[l.kind].pay * (has(m, "rubrica") ? 0.5 : 1)), done: l.done, wait: l.wait }; }),
      scene: c.scene && c.week === null ? sceneView(m, p.seed % 100_000, prem.room, c.spots) : null, sceneWhy: c.week !== null ? "è un caso freddo: le carte sono già tutte qui" : aboard(a) ? "sei in viaggio: aspetta di arrivare" : !more ? LINES_DONE : left(m) < sh ? "per oggi le ore non bastano" : null, sceneH: sh, focus: c.wrong,
      tail: c.tail, stake: c.stake,
    };
  }
  const TIE_SAY: Record<string, string> = { amicizia: "si vede spesso con", "in linea": "si scrive con", famiglia: "è parente di", coppia: "sta con", "vecchi conti": "non parla con" };
  function endView(a: AgentDoc, m: Me): EndView | null {
    const e = m.end;
    if (!e) return null;
    return { id: e.id, kind: e.kind, title: e.title, ok: e.ok, stars: e.stars, who: person(a, res(e.who)), said: person(a, res(e.said)), how: e.how, why: e.why, saidHow: e.saidHow, saidWhy: e.saidWhy, proof: e.proof, pay: e.pay, story: e.story, cold: e.cold !== null ? { score: e.cold } : null, fates: fatesOf(e).map((f) => ({ id: f.id, label: f.label, note: f.id === "scusa" ? `${f.note}: ${fmtCr(SORRY_COST)}` : f.note })) };
  }
  function rivalRows(m: Me) {
    if (state.rivalDay !== today()) {
      // le altre agenzie lavorano anche quando non le guardi
      const gap = state.rivalDay ? Math.min(30, today() - state.rivalDay) : 0;
      for (const n of RIVALS) state.rivals[n] = state.rivals[n] === undefined ? 6 + (hash(`riv:${n}`) % 60) : state.rivals[n]! + gap * (roll(`rv:${n}:${today()}`) < 0.5 ? 1 : 2);
      state.rivalDay = today();
      dirty = true;
    }
    return [...RIVALS.map((n) => ({ name: n, stars: Math.round(state.rivals[n] ?? 0), me: false })), { name: m.sign, stars: m.book.stars, me: true }].sort((x, y) => y.stars - x.stars);
  }
  function view(a: AgentDoc): AgencyView {
    const m = meOf(a);
    settle(a, m);
    const w = weekN();
    const city = travel.cityNow(a);
    const town = townByName.get(city ?? shops.home(a).city)!;
    const h = people.hourAt(town.x);
    return {
      sign: m.sign, rank: rankOf(m.book.solved), setup: m.setup, owned: m.owned, gear: m.gear, hours: Math.max(0, left(m)), hoursMax: max(m), focus: m.day.focus, focusMax: FOCUS, coffee: m.day.coffee, city, aboard: aboard(a), night: h < 6.5 || h >= 19.5, sky: people.skyNow(town), townHour: Math.round(h * 100) / 100,
      offers: m.day.offers.map(({ id, p, pay }) => ({ id, kind: p.kind, title: titleOf(p), text: PREMISES[p.kind][p.prem]!.text, city: p.city, level: p.level, days: LEVELS[p.level - 1]!.days, pay, client: person(a, res(p.client), false), far: p.city !== city })),
      cases: m.cases.map((c) => caseView(a, m, c)), chores: m.day.chores.map((q) => choreView(a, m, q)), end: endView(a, m), past: m.past, file: Object.keys(m.file).length, book: m.book, rivals: rivalRows(m),
      week: { n: w, done: m.week?.n === w ? m.week.score : null, board: coldRows(a, w, false), last: m.last, until: (w * 7 + 4) * DAY },
      red: { n: m.red.found, need: RED_NEED, frags: m.red.frags, found: m.red.found, tries: m.red.tries, wait: m.red.wait > now() ? m.red.wait : 0 },
    };
  }
  const pulseOf = (a: AgentDoc): AgencyPulse | null => { const m = state.me[a.id]; return m ? { cases: m.cases.length, end: m.end !== null } : null; };

  // ---------------------------------------------------------------- i comandi
  const reply = (a: AgentDoc, o: Out): R => {
    if (o.error) return { ok: false, error: o.error };
    changed(a);
    return { ok: true, data: { says: o.says, gains: o.gains ?? [], bad: Boolean(o.bad), view: view(a), ...(o.clues ? { clues: o.clues } : {}), ...(o.mark ? { mark: o.mark } : {}), ...(o.tail ? { tail: o.tail } : {}), ...(o.shots ? { shots: o.shots } : {}) } satisfies AgencyReply };
  };
  const no = (error: string): R => ({ ok: false, error });
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "");
    if (cmd === "view") return { ok: true, data: view(a) };
    if (cmd === "file") return { ok: true, data: Object.keys(m.file).map((id) => ({ ...person(a, res(id)), facts: factsOf(m, id), region: REGION_NAME[regionAt(res(id).x, res(id).y)], age: res(id).age })) };
    if (cmd === "dev") return process.env.AETHER_DEV === "1" ? devAct(a, m, p) : no("comando sconosciuto");
    if (cmd === "take") {
      const o = m.day.offers.find((x) => x.id === p.id);
      if (!o) return no("non c'è più nessuno ad aspettare");
      if (m.cases.filter((c) => c.week === null).length >= CASES_MAX) return no(`più di ${CASES_MAX} casi insieme non si seguono: prima chiudine uno`);
      const pl = o.p;
      m.day.offers = m.day.offers.filter((x) => x !== o);
      const c = open(a, m, pl, o.pay, null);
      if (pl.kind === "innocente") {
        // in cella c'è una persona vera: chi è già dentro, se c'è, o qualcuno vicino a chi ha chiamato
        const near = RESIDENTS.filter((r) => r.id !== pl.client && !pl.cast.includes(r.id));
        const h = near.find((r) => people.jailed(r) && people.townOf(r).city === pl.city) ?? near.find((r) => people.tiesNow(pl.client).some((t) => t.id === r.id && t.tie !== "vecchi conti")) ?? near.find((r) => people.townOf(r).city === pl.city) ?? near[0]!;
        if (!people.jailed(h)) people.jail(h, LEVELS[pl.level - 1]!.days * 24 + 6, JAIL_WHY);
        c.held = h.id;
        c.clues.push({ id: "n:cella", k: "nota", pid: null, dim: null, val: null, text: `In custodia c'è ${h.name}. Se trovi chi è stato davvero, torna a casa la sera stessa.`, src: "chi ti ha chiamato", at: now() });
      }
      m.book.took += 1;
      stat(a, "take");
      line(m, `Nuovo caso: ${titleOf(pl)}`);
      return reply(a, { says: pick(TAKEN), clues: c.clues });
    }
    if (cmd === "cold") {
      const w = weekN();
      if (m.week?.n === w && m.week.score !== null) return no("questa settimana hai già firmato");
      if (m.cases.some((c) => c.week === w)) return no("il fascicolo è già sul tuo tavolo");
      const kept = m.week?.n === w ? m.week.kept : undefined;
      m.week = { n: w, score: null };
      if (kept) {
        m.cases.push(kept);
        return reply(a, { says: "Il fascicolo è come l'avevi lasciato: gli appunti, e anche gli sbagli." });
      }
      open(a, m, coldPlot(w), 0, w);
      return reply(a, { says: "Un fascicolo grigio, legato con lo spago. Dentro c'è tutto: basta metterlo in ordine." });
    }
    if (cmd === "coffee") {
      if (m.day.coffee) return no("un altro caffè e ti tremano le mani");
      const e = spend(a, m, COFFEE_COST);
      if (e) return no(e);
      m.day.coffee = true;
      m.day.extra += COFFEE_H;
      stat(a, "coffee");
      return reply(a, { says: pick(COFFEE), gains: [`${COFFEE_H} ore in più, oggi`] });
    }
    if (cmd === "gear") {
      const id = String(p.id ?? "");
      if (!Object.hasOwn(GEAR, id)) return no("non esiste");
      if (has(m, id as Gear)) return no("ce l'hai già");
      const e = spend(a, m, GEAR[id as Gear].cost);
      if (e) return no(e);
      m.gear.push(id as Gear);
      stat(a, "gear");
      return reply(a, { says: "Nel cassetto, vicino allo spago." });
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
    if (cmd === "study") {
      const pid = String(p.pid ?? "");
      if (!residentById.has(pid) || !m.file[pid]) return no("cerca fra le persone dello schedario");
      const l = FILE_DIMS.filter((d) => !m.file[pid]![d] && traits(res(pid))[d] !== "?");
      if (!l.length) return no(STUDY_NONE);
      if (aboard(a)) return no("sei in viaggio: aspetta di arrivare");
      const e = use(a, m, 1);
      if (e) return no(e);
      const d = pick(l);
      learn(a, m, pid, d);
      stat(a, "study");
      return reply(a, { says: pick(STUDY), gains: [`${res(pid).name}: ${factText(d, traits(res(pid))[d])}`] });
    }
    if (cmd === "name") { const o = name(a, m, String(p.pid ?? "")); return reply(a, o); }
    if (cmd === "fate") return m.end ? (m.end.cold !== null ? ((m.end = null), reply(a, { says: "" })) : reply(a, fate(a, m, String(p.id ?? "")))) : no("non c'è niente da decidere");
    // ---- le pratiche veloci
    if (cmd === "chore" || cmd === "choreEnd") {
      const q = m.day.chores.find((x) => x.id === p.id);
      if (!q || q.done) return no("questa pratica è già chiusa");
      if (cmd === "chore") { if (q.live) return reply(a, { says: "" }); const w = choreView(a, m, q).why; return w ? no(w) : reply(a, startChore(a, m, q)); }
      if (!q.live) return no("prima bisogna cominciare");
      if (q.kind === "segui") {
        if (!isInput(p.inputs)) return no("non si capisce dov'eri");
        const e = runTail(q.live.spec as TailSpec, p.inputs);
        const st = q.live.street!;
        tailBook(a, m, e, st);
        const facts = (q.live.spec as TailSpec).does.map((d, i) => (e.notes[i] && d.includes(":") ? d.split(":")[0]! as Dim : null)).filter((d): d is Dim => d !== null);
        for (const d of facts) learn(a, m, q.who, d);
        const ok = e.end === "ok" && e.notes.filter(Boolean).length >= 1;
        return reply(a, endChore(a, m, q, ok, { tail: { end: e.end, notes: e.notes, peak: e.peak }, gains: facts.map((d) => `${res(q.who).name}: ${factText(d, traits(res(q.who))[d])}`) }));
      }
      if (q.kind === "finestra") {
        if (!isShots(p.shots)) return no("la pellicola è vuota");
        const got = judgeStake(q.live.spec as StakeSpec, p.shots);
        const n = got.filter(Boolean).length;
        (m.book.stakes += 1), (m.book.shots += p.shots.length), (m.book.good += n), stat(a, "stake"), stat(a, "good", n);
        if (n >= 3) stat(a, "roll");
        return reply(a, endChore(a, m, q, n >= 1, { shots: got }));
      }
      if (q.kind === "torcia") {
        const s = q.live.spots!.find((x) => x.i === p.spot);
        if (p.spot === -1 || now() - q.live.at > (torchOf(m).secs + 40) * 1000) return reply(a, endChore(a, m, q, false));
        if (!s) return no("lì non c'è niente");
        s.got = true;
        if (!s.key) return reply(a, { says: s.says });
        stat(a, "torch");
        return reply(a, endChore(a, m, q, true));
      }
      if (typeof p.pid !== "string") return no("scegli un ritratto");
      const right = p.pid === q.who;
      if (right) stat(a, "face");
      return reply(a, endChore(a, m, q, right));
    }
    // ---- da qui in poi serve un caso
    const c = m.cases.find((x) => x.id === p.case);
    if (!c) return no("questo fascicolo non è più aperto");
    if (cmd === "drop") {
      m.cases = m.cases.filter((x) => x !== c);
      if (c.week !== null) { m.week = { n: c.week, score: null, kept: c }; return reply(a, { says: "Il fascicolo torna nello scaffale, con i tuoi appunti dentro. Fino a lunedì lo ritrovi lì." }); }
      if (c.held && people.jailed(res(c.held))) people.free(res(c.held));
      m.book.streak = 0;
      stat(a, "drop");
      line(m, `${titleOf(c.p)}: restituito`, "info");
      return reply(a, { says: DROPPED, gains: apply(a, m, res(c.p.client), { trust: people.met(a, c.p.client) ? -3 : 0 }) });
    }
    if (cmd === "cross") {
      const pid = String(p.pid ?? "");
      if (!c.p.cast.includes(pid)) return no("non è fra i nomi del caso");
      c.crossed = c.crossed.includes(pid) ? c.crossed.filter((x) => x !== pid) : [...c.crossed, pid];
      return reply(a, { says: "" });
    }
    if (cmd === "link") {
      const [x, y] = [String(p.a ?? ""), String(p.b ?? "")];
      const rel = p.rel === "si" || p.rel === "no" ? (p.rel as Rel) : null;
      const real2 = (k: string) => c.clues.some((q) => q.id === k) || (k.startsWith("p:") && c.p.cast.includes(k.slice(2)));
      if (!rel || x === y || !real2(x) || !real2(y)) return no("prendi due cose dal pannello");
      const [u, v] = x < y ? [x, y] : [y, x];
      if (c.threads.some((t) => t.a === u && t.b === v)) return no("fra queste due c'è già un filo");
      if (c.week === null && m.day.focus <= 0) return no("per oggi hai gli occhi stanchi: il filo aspetta domani");
      const j = judge(c.p, u, v);
      if (!j) return reply(a, { says: pick(UNRELATED), bad: true });
      if (j.rel !== rel) {
        c.wrong += 1;
        m.book.wrongs += 1;
        stat(a, "tangle");
        if (c.week === null) m.day.focus -= 1;
        return reply(a, { says: pick(WRONG), bad: true });
      }
      c.threads.push({ a: u, b: v, rel, at: now() });
      const box = (c.marks[j.pid] ??= {});
      // due moventi si possono contraddire: se uno torna, conta quello
      if (!(j.col === "movente" && box.movente === "si")) box[j.col] = rel;
      m.book.threads += 1;
      stat(a, "thread");
      if (j.col === "ora") rel === "no" ? ((m.book.lies += 1), stat(a, "lie")) : ((m.book.alibis += 1), stat(a, "alibi"));
      a.xp += 3;
      return reply(a, { says: pick(rel === "si" ? RIGHT_YES : RIGHT_NO), mark: { pid: j.pid, col: j.col, m: rel } });
    }
    if (cmd === "report") {
      const [who, how, mot] = [String(p.who ?? ""), String(p.how ?? ""), String(p.why ?? "")];
      if (m.end) return no("prima decidi che cosa fare del caso appena chiuso");
      if (!c.p.cast.includes(who)) return no("scegli un nome");
      if (!KINDS[c.p.kind].means.includes(how as Mean) || !MEAN_IDS.includes(how as Mean)) return no("scegli come è andata");
      if (!KINDS[c.p.kind].motives.includes(mot as Motive) || !MOTIVE_IDS.includes(mot as Motive)) return no("scegli il perché");
      return reply(a, report(a, m, c, who, how as Mean, mot as Motive));
    }
    if (c.week !== null) return no("è un caso freddo: le carte sono già tutte qui");
    if (cmd === "scena") {
      const w = caseView(a, m, c).sceneWhy;
      if (w) return no(w);
      const e = use(a, m, cost(a, c, null, "scena") - (c.seen ? 1 : 0));
      if (e) return no(e);
      if (!c.seen) (m.book.scenes += 1), stat(a, "scene");
      c.seen = true;
      c.scene = now();
      return reply(a, { says: "" });
    }
    if (cmd === "spot") {
      if (!c.scene) return no("prima bisogna andarci");
      if (now() - c.scene > (torchOf(m).secs + 40) * 1000) { c.scene = 0; return reply(a, { says: "La pila è finita.", bad: true }); }
      if (p.i === -1) return reply(a, { says: pick(NOTHING), bad: true });
      const s = c.spots.find((x) => x.i === p.i && !x.got);
      if (!s) return no("lì non c'è niente");
      s.got = true;
      if (!s.key) return stat(a, "junk"), reply(a, { says: s.says, bad: true });
      const clue = give(a, m, c, s.key, "sul posto");
      if (!c.spots.some((x) => x.key && !x.got)) stat(a, "swept"), (c.scene = 0);
      return reply(a, { says: "", clues: real([clue]) });
    }
    if (cmd === "leave") { c.scene = 0; return reply(a, { says: "" }); }
    if (cmd === "lead") {
      const l = c.leads.find((x) => x.id === p.id && !x.done);
      if (!l) return no("questa pista è già chiusa");
      if (p.how === "banco") {
        if (l.kind !== "banco" || !bench) return no("non è una cosa da banco");
        if (l.wait) return no("è già sul banco delle riparazioni");
        bench.lend(a, res(c.p.client), l.id, `Era nella stanza, quella sera. ${titleOf(c.p)}: chi c'era l'ha lasciato acceso.`);
        l.wait = true;
        return reply(a, { says: "È sul tuo banco, nella scheda Riparazioni. Basta recuperare la memoria." });
      }
      if (left(m) < LEAD_H) return no("per oggi le ore non bastano");
      const price = Math.round(LEADS[l.kind].pay * (has(m, "rubrica") ? 0.5 : 1));
      const e = spend(a, m, price, c);
      if (e) return no(e);
      use(a, m, LEAD_H);
      return reply(a, { says: pick(LEAD_PAID), gains: [`−${fmtCr(price)}`], clues: solveLead(a, m, c, l, true) });
    }
    if (cmd === "tailEnd") return c.tail ? (isInput(p.inputs) ? reply(a, tailEnd(a, m, c, p.inputs)) : no("non si capisce dov'eri")) : no("non stai seguendo nessuno");
    if (cmd === "stakeEnd") return c.stake ? (isShots(p.shots) ? reply(a, stakeEnd(a, m, c, p.shots)) : no("la pellicola è vuota")) : no("non sei appostato da nessuna parte");
    if (cmd === "step") {
      const s = String(p.step ?? "") as StepId;
      const pid = String(p.pid ?? "");
      if (!Object.hasOwn(STEPS, s) || s === "scena") return no("comando sconosciuto");
      if (!c.p.cast.includes(pid)) return no("non è fra i nomi del caso");
      const r = res(pid);
      const w = why(a, m, c, r, s);
      if (w) return no(w);
      if (s === "parla" && !Object.hasOwn(HOW, String(p.how))) return no("scegli come cominciare");
      if (s === "carte" && a.credits < PAPER_COST && !free(a, c)) return no(`servono ${fmtCr(PAPER_COST)}`);
      const e = use(a, m, cost(a, c, r, s));
      if (e) return no(e);
      if (s === "parla") return reply(a, talk(a, m, c, r, p.how as How));
      if (s === "vicini") return reply(a, around(a, m, c, r));
      if (s === "carte") return reply(a, papers(a, m, c, r));
      if (s === "affronta") return reply(a, press(a, m, c, r));
      const st = streetOf(r);
      if (s === "pedina") { c.tail = { pid, spec: tailSpec(m, st, doing(m, r, need(c), ["pioggia", "temporale", "neve"].includes(st.weather))), street: st }; return reply(a, { says: "" }); }
      const seed = hash(`${c.p.seed}:finestra:${pid}:${m.day.d}`);
      m.day.stake = true;
      c.stake = { pid, spec: stakeSpec(m, seed, pid === c.p.who ? HOT[c.p.kind] : mix(COLD_HOT, seeded(seed)).slice(0, 3)), street: { ...st, hour: 21.5 + (seed % 8) / 4 } };
      return reply(a, { says: "" });
    }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- il tempo che passa
  function pulse() {
    for (const a of game.agents.values()) {
      const m = state.me[a.id];
      if (!m || a.npc) continue;
      for (const c of m.cases) grow(a, m, c);
      for (const c of m.cases.filter((x) => x.week === null && x.due < now())) late(a, m, c);
    }
    for (const w of Object.keys(state.cold)) if (Number(w) < weekN() - 3) delete state.cold[w], (dirty = true);
  }
  game.onPulse.push(pulse);
  game.agencyPulse = pulseOf;

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const me = p.reset ? meOf(a) : m;
    if (typeof p.credits === "number") a.credits = p.credits;
    if (p.fresh) newDay(a, me);
    if (typeof p.offer === "string") { const o = makeOffer(me, String(p.city ?? cityOf(a)), 9, new Set(), 1, { kind: p.offer as Kind, level: Number(p.level ?? 1), ...(p.seed !== undefined ? { seed: Number(p.seed) } : {}), ...(p.prem !== undefined ? { prem: Number(p.prem) } : {}) }); if (o) me.day.offers.unshift(o); }
    if (typeof p.chore === "string") me.day.chores.unshift(makeChore(me, p.chore as ChoreKind, 9, cityOf(a)));
    if (typeof p.hours === "number") me.day.used = -p.hours;
    if (typeof p.focus === "number") me.day.focus = p.focus;
    if (p.kit) me.gear = Object.keys(GEAR) as Gear[];
    if (p.setup) Object.assign(me.setup, p.setup);
    if (typeof p.book === "string") Object.assign(me.book, JSON.parse(p.book));
    const c = me.cases.find((x) => x.id === p.case) ?? me.cases[0];
    if (c && p.all) for (const k of [...allClues(c.p), "x"]) give(a, me, c, k, "di prova");
    if (c && typeof p.alarm === "number") alarm(a, me, c, p.alarm);
    if (c && p.late) c.due = 1;
    if (p.back && me.week) (me.week.n -= 1), (state.cold[me.week.n] = { [a.id]: me.week.score ?? 60 });
    if (p.red) { me.book.solved = Math.max(2, me.book.solved); learn(a, me, String(p.red), "mano"); (me.red.who = String(p.red)), (me.red.frags = []); for (let i = 0; i < 4; i += 1) redThread(a, me, { who: "" } as Plot); me.red.wait = 0; }
    if (typeof p.learn === "string") for (const id of p.learn.split(",")) for (const d of FILE_DIMS) learn(a, me, id, d);
    // un giorno intero: quello che scade, quello che succede, le ore di domani
    if (p.skip) { for (const x of me.cases) { (x.at -= DAY), (x.due -= DAY); for (const q of [x.shut, x.spotted]) for (const k of Object.keys(q)) q[k]! -= 1; } newDay(a, me); pulse(); }
    if (p.pulse) pulse();
    changed(a);
    return { ok: true, data: { cases: me.cases.map((x) => ({ id: x.id, p: x.p, spots: x.spots, leads: x.leads, alarm: x.alarm, held: x.held })), chores: me.day.chores.map((q) => ({ id: q.id, kind: q.kind, who: q.who, spots: q.live?.spots })), offers: me.day.offers, red: me.red, book: me.book, traits: typeof p.traits === "string" ? traits(res(p.traits)) : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name2, p) => (name2 === "agency" ? run(a, p) : (prevAct?.(a, name2, p) ?? null));
  /** Che cosa sa l'agenzia di una persona: lo mostra la sua scheda, nella rubrica. */
  crowd.signs.of = (a, pid) => { const m = state.me[a.id]; return m ? factsOf(m, pid).map((f) => factText(f.dim, f.val)) : []; };

  return {
    save() {
      if (!dirty) return;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("agency", "state", state);
      dirty = false;
    },
    state, view,
    /** Una cosa sentita per telefono: un indizio, se quella persona c'entra con un caso aperto; se no, un segno per lo schedario. */
    hear(a: AgentDoc, pid: string, src: string): string | null {
      const m = state.me[a.id];
      if (!m) return null;
      for (const c of m.cases) {
        if (c.week !== null || !c.p.cast.includes(pid)) continue;
        for (const who of mix([...c.p.cast])) for (const d of mix([...need(c)])) if (traits(res(who))[d] !== "?" && !m.file[who]?.[d]) { const q = give(a, m, c, `f:${who}:${d}`, src); if (q) return (dirty = true), `un indizio per «${titleOf(c.p)}»`; }
      }
      const d = mix(FILE_DIMS.filter((x) => traits(res(pid))[x] !== "?" && !m.file[pid]?.[x]))[0];
      if (!d || !learn(a, m, pid, d)) return null;
      dirty = true;
      return `nello schedario: ${factText(d, m.file[pid]![d]!)}`;
    },
  };
}
