// Il registro (regole in shared/ledger.ts, parole in server/ledger-text.ts). Game chiama game.meter a ogni contatore, azione, connessione:
// qui si tiene il conto per giorno e per ora, si scrivono le scatole nere, si sa da dove arrivano i crediti. I giorni sono quelli di chi
// gioca: il client manda il proprio fuso. Ogni giocatore ha il suo documento, salvato solo quando cambia.
import type { AgentDoc, Game, NodeDoc, OpDoc } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installStocks } from "./stocks.ts";
import type { installTravel } from "./travel.ts";
import { RESIDENTS, hash, localDay, localTime, townByName } from "./crowd-gen.ts";
import { dice, fill, shuffled } from "./court-gen.ts";
import { fmtCr } from "../shared/rules.ts";
import { ACH_TOTAL } from "../shared/achievements.ts";
import { AREAS, AREA_IDS, tally, type AreaId } from "../shared/today.ts";
import {
  AXIS_IDS, DRIFT_DAYS, DUELS_MAX, DUEL_DAYS, DUEL_IDS, DUEL_LEVELS, DUEL_ON, FINISHES, GAUGES, GUESSES, LIVES, MARKS, METRICS, METRIC_IDS, OPS_KEEP, PIECES_MAX, RANGES, RECORD_IDS, RECORDS, SLOTS_WALL, SPANS, STARS_MAX, STEP_LABEL, TUNE_TRIES,
  beats, beatsFor, duelGoal, markOf, metricOf, styleOf, weekOf, weekStart,
  type Best, type Bulletin, type Day, type DuelLevel, type FinishId, type FlowId, type Flows, type GaugeId, type GuessMark, type LedgerPulse, type LedgerReply, type LedgerView, type LiveId, type Metric, type MetricId, type OpBrief, type OpFull, type Piece, type PieceView, type RangeId, type RecordId, type Rival, type Series, type SourceId, type SpanId, type Versus, type WorldDay, type WorldView,
} from "../shared/ledger.ts";
import { ASK_EVER, ASK_WEEK, ASK_WORLD, BUY_SAY, DAYS, HANG_SAY, MARK_SAY, NEWS, TUNE_NO, TUNE_OK, WIN_SAY } from "./ledger-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Areas = Partial<Record<AreaId, number>>;
type Rec = { d: number; m: Day; a: Areas; h: number[]; f: Partial<Record<FlowId, [number, number]>> };
type Duel = { id: string; m: MetricId; level: DuelLevel; goal: number; have: number; until: number; done: "vinta" | "persa" | null };
type Guess = { q: string; unit: Metric["unit"]; was: number; max: number; done: { said: number; mark: GuessMark; pay: number } | null };
type Me = {
  since: number; tz: number; days: Rec[]; last: { cr: number; xp: number; feats: number }; ops: OpFull[]; total: number; run: number; best: Partial<Record<RecordId, Best>>; bestLog: LedgerView["bestLog"];
  sit: { from: number; last: number }; pieces: Piece[]; seq: number; tuning: { id: string; target: number; tries: { at: number; beats: number }[] } | null; tuned: number;
  duels: Duel[]; /** scommesse già riscosse: fino a quando quella misura riposa */ paused: Partial<Record<MetricId, number>>; won: number; lost: number; guess: { d: number; l: Guess[] }; guessRun: { sum: number; n: number; perfect: number }; news: Bulletin[]; week: number; streak: number;
};
type World = { days: WorldDay[]; hours: WorldView["hours"]; snaps: Record<string, Record<string, [number, number]>>; base: number };

const now = () => Date.now();
const MIN = 60_000;
const DAY = 86400_000;
const KEEP = 400;
const R1 = (n: number) => Math.round(n * 10) / 10;
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const has = <K extends string>(o: Partial<Record<K, unknown>>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";
const median = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : 0; };

// quali misure e quali attività alimenta un contatore: si cerca una volta sola
const BY_KEY = new Map<string, MetricId[]>();
for (const id of METRIC_IDS) for (const k of metricOf(id).keys ?? []) BY_KEY.set(k, [...(BY_KEY.get(k) ?? []), id]);
const AREA_MEMO = new Map<string, [AreaId, number][]>();
export function areasOf(key: string): [AreaId, number][] {
  let l = AREA_MEMO.get(key);
  if (!l) {
    l = AREA_IDS.flatMap((a) => AREAS[a].by.filter(([k]) => (k.endsWith("*") ? key.startsWith(k.slice(0, -1)) : k === key)).map(([, w]) => [a, w] as [AreaId, number]));
    if (AREA_MEMO.size > 5000) AREA_MEMO.clear();
    AREA_MEMO.set(key, l);
  }
  return l;
}
/** A che attività appartengono i crediti mossi da un'azione: quello che non è qui è lavoro in rete. */
const ACT_AREA: Record<string, FlowId> = {
  stock: "affari", front: "affari", fence: "affari", fenceMarket: "affari", intel: "affari", buyListing: "affari", listFile: "affari", black: "affari", leak: "affari", court: "toga", alias: "nomi", calls: "filo", onair: "onda", van: "ruote", lone: "ruote", bench: "banco", agency: "agenzia", photo: "foto", site: "sedi", radio: "etere", travel: "viaggi",
  shop: "botteghe", block: "casa", crowd: "gente", cit: "gente", life: "gente", nemesis: "gente", mw: "virus", bbs: "linea", irc: "linea", wardial: "linea", den: "stanze", buyHw: "stanze", buyTool: "stanze", heist: "amici", crewCreate: "amici", crewDonate: "amici", crewGrant: "amici", crewLeave: "amici", pay: "amici", tradeAccept: "amici", duelOffer: "amici", duelAccept: "amici", postBounty: "amici", cancelBounty: "amici", turf: "amici",
  preside: "caccia", counter: "caccia", deploySensor: "caccia", sweepSensors: "caccia", hireAnalyst: "caccia", today: "premi", ledger: "misure", sky: "cielo", orbit: "orbite", robot: "latta", numbers: "numeri", slow: "righe", traffic: "rotte", sala: "sala",
};

export function installLedger(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; stocks: ReturnType<typeof installStocks> }) {
  const people = w.crowd.api;
  const mine = new Map<string, Me>();
  const dirty = new Set<string>();
  const world: World = { days: [], hours: [], snaps: {}, base: 0, ...(game.store.get<Partial<World>>("ledger", "world") ?? {}) };
  let worldDirty = false;
  const live = new Map<string, { op: OpFull; cr0: number; every: number; at: number }>();
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `rg:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`rg:${k}`] ?? 0; if (n > c) game.bump(a, `rg:${k}`, n - c); };
  const mark = (a: AgentDoc) => void dirty.add(a.id);

  // ---------------------------------------------------------------- il foglio di ognuno
  const blank = (a: AgentDoc): Me => {
    const t = now();
    const piece = (id: string, kind: GaugeId, src: SourceId, span: SpanId, finish: FinishId, slot: number): Piece => ({ id, kind, src, span, finish, slot, tunedAt: t });
    return {
      since: t, tz: 60, days: [], last: { cr: a.credits, xp: a.xp, feats: a.feats.length }, ops: [], total: 0, run: 0, best: {}, bestLog: [], sit: { from: 0, last: 0 },
      pieces: [piece("s1", "ago", "punti", "oggi", "nero", 1), piece("s2", "lampadine", "minuti", "settimana", "ottone", 2), piece("s3", "segmenti", "contratti", "settimana", "acciaio", 6)], seq: 3, tuning: null, tuned: 0,
      duels: [], paused: {}, won: 0, lost: 0, guess: { d: 0, l: [] }, guessRun: { sum: 0, n: 0, perfect: 0 }, news: [], week: 0, streak: 0,
    };
  };
  function meOf(a: AgentDoc): Me {
    let m = mine.get(a.id);
    if (!m) {
      m = { ...blank(a), ...(game.store.get<Partial<Me>>("ledger", a.id) ?? {}) };
      mine.set(a.id, m);
    }
    return m;
  }
  const dayAt = (m: Me, t: number) => Math.floor((t + m.tz * MIN) / DAY);
  const hourOf = (m: Me, t: number) => Math.floor(((t + m.tz * MIN) % DAY) / 3600_000);
  function rec(m: Me): Rec {
    const d = dayAt(m, now()), l = m.days.at(-1);
    // un orologio spostato indietro non apre un giorno nuovo: si continua sull'ultimo foglio
    if (l && l.d >= d) return l;
    const r: Rec = { d, m: {}, a: {}, h: Array.from({ length: 24 }, () => 0), f: {} };
    m.days.push(r);
    if (m.days.length > KEEP) m.days.splice(0, m.days.length - KEEP);
    return r;
  }
  const slice = (m: Me, from: number, to: number) => m.days.filter((r) => r.d >= from && r.d <= to);
  function total(l: Rec[], id: MetricId): number {
    const g = metricOf(id).agg;
    if (g === "ultimo") return l.findLast((r) => r.m[id] !== undefined)?.m[id] ?? 0;
    return R1(l.reduce((n, r) => (g === "massimo" ? Math.max(n, r.m[id] ?? 0) : n + (r.m[id] ?? 0)), 0));
  }
  const sheet = (l: Rec[]): Day => Object.fromEntries(METRIC_IDS.map((id) => [id, total(l, id)] as const).filter(([, n]) => n));
  const sumAreas = (l: Rec[]): Areas => { const o: Areas = {}; for (const r of l) for (const k of Object.keys(r.a) as AreaId[]) o[k] = R1((o[k] ?? 0) + r.a[k]!); return o; };
  const busy = (r: Rec) => (r.m.punti ?? 0) > 0 || (r.m.minuti ?? 0) >= 1;

  // ---------------------------------------------------------------- i primati
  /** loud: si annuncia. Nello stesso giorno un primato può salire ancora, ma si annuncia una volta sola. */
  function best(a: AgentDoc, m: Me, id: RecordId, v: number, loud = true) {
    const old = m.best[id];
    if (!beats(id, v, old?.v)) return;
    const again = old && RECORDS[id].fmt !== "secondi" && dayAt(m, old.at) === dayAt(m, now());
    if (again) (old.v = v), (old.at = now());
    else m.best[id] = { v, at: now(), was: old?.v ?? null, n: (old?.n ?? -1) + 1 };
    if (old && !again) {
      m.bestLog = [{ id, v, was: old.v, at: now() }, ...m.bestLog].slice(0, 40);
      stat(a, "best"), stat(a, `best:${id}`);
      if (loud) game.out.toast(a.id, `Primato battuto: ${RECORDS[id].label}`, "ok");
    } else if (again && m.bestLog[0]?.id === id) m.bestLog[0].v = v;
    mark(a);
  }

  // ---------------------------------------------------------------- quello che si conta
  function add(a: AgentDoc, m: Me, id: MetricId, n: number) {
    if (!(n > 0) || !Number.isFinite(n)) return;
    const r = rec(m);
    r.m[id] = R1((r.m[id] ?? 0) + n);
    for (const d of m.duels) if (!d.done && d.m === id && d.until > now()) { d.have = R1(d.have + n); if (d.have >= d.goal) { d.done = "vinta"; m.won += 1; stat(a, "duelwin"); if (d.level === 2) stat(a, "duelhard"); stat(a, `duelon:${d.m}`); game.out.toast(a.id, `Scommessa vinta: ${metricOf(d.m).label}`, "ok"); game.dirty.add(a.id); } }
    if (id === "punti") best(a, m, "giorno", Math.round(r.m.punti!));
    if (id === "entrate") best(a, m, "incasso", r.m.entrate!);
    if (id === "contratti") best(a, m, "consegne", r.m.contratti!);
    if (id === "ops") best(a, m, "connessioni", r.m.ops!);
    mark(a);
  }
  const level = (m: Me, id: MetricId, v: number) => { const r = rec(m); r.m[id] = metricOf(id).agg === "massimo" ? Math.max(r.m[id] ?? 0, Math.round(v)) : Math.round(v); };
  /** Chi sta facendo qualcosa in questo momento, e a che voce vanno i crediti che muove. */
  let acting: { id: string; src: FlowId } | null = null;
  const whose = (a: AgentDoc): FlowId => (acting?.id === a.id ? acting.src : "attesa");
  /** I crediti che mancano o avanzano dall'ultima volta: di chi sono? */
  function settle(a: AgentDoc, m: Me, src: FlowId) {
    const to = a.credits, n = Math.round(to - m.last.cr);
    m.last.cr = to;
    if (!n) return;
    const f = (rec(m).f[src] ??= [0, 0]);
    if (n > 0) f[0] += n; else f[1] -= n;
    add(a, m, n > 0 ? "entrate" : "uscite", Math.abs(n));
    if (n > 0) best(a, m, "colpo", n);
    best(a, m, "saldo", Math.round(to), false);
  }
  /** Quello che non passa dai contatori: esperienza, fama, calore, saldo, figurine. */
  function sync(a: AgentDoc, m: Me) {
    if (a.xp > m.last.xp) add(a, m, "xp", a.xp - m.last.xp);
    if (a.feats.length > m.last.feats) add(a, m, "traguardi", a.feats.length - m.last.feats);
    m.last.xp = a.xp, m.last.feats = a.feats.length;
    level(m, "saldo", a.credits), level(m, "fama", a.fame), level(m, "calore", a.heat);
    mark(a);
  }
  const step = (a: AgentDoc, key: string) => {
    const q = live.get(a.id);
    if (!q || !has(STEP_LABEL, key)) return;
    if (q.op.log.length < 80) q.op.log.push([Math.round((now() - q.op.at) / 1000), key]);
    q.op.steps += 1;
  };
  game.meter = {
    bump(a, key, n) {
      if (key.startsWith("rg:") && !areasOf(key).length) return;
      const m = meOf(a);
      for (const id of BY_KEY.get(key) ?? []) add(a, m, id, n);
      const l = areasOf(key);
      if (l.length) {
        const r = rec(m);
        let pts = 0;
        for (const [k, q] of l) (r.a[k] = R1((r.a[k] ?? 0) + q * n)), (pts += q * n);
        if (pts > 0) {
          add(a, m, "punti", pts);
          const h = hourOf(m, now());
          r.h[h] = R1(r.h[h]! + pts);
          if (h < 5) stat(a, "night", 1);
          best(a, m, "varia", Object.keys(r.a).length, false);
          peak(a, "varied", Object.keys(r.a).length);
        }
      }
      step(a, key);
    },
    open(a, name) {
      settle(a, meOf(a), "attesa");
      acting = { id: a.id, src: ACT_AREA[name] ?? "rete" };
    },
    close(a) {
      const m = meOf(a);
      settle(a, m, whose(a));
      acting = null;
      sync(a, m);
    },
    op(op, a) {
      const q = track(op, a);
      const all = op.trace.hopTimes.reduce((s, v) => s + v, 0);
      const pc = op.trace.active && all > 0 ? Math.min(100, Math.round((100 * op.trace.progressMs) / all)) : 0;
      if (pc > q.op.peak) q.op.peak = pc;
      if (op.boostUntil > now()) q.op.pushed = true;
      const s = Math.round((now() - q.op.at) / 1000);
      if (s < q.at) return;
      q.op.trail.push([s, pc]);
      if (q.op.trail.length > 72) (q.op.trail = q.op.trail.filter((_, i) => i % 2 === 0)), (q.every *= 2);
      q.at = s + q.every;
    },
    end(op, a, how) {
      const m = meOf(a), q = track(op, a), o = q.op;
      live.delete(a.id);
      if (how === "caught") settle(a, m, "multe");
      o.secs = Math.max(1, Math.round((now() - o.at) / 1000)), o.how = how, o.access = op.access, o.credits = Math.round(a.credits - q.cr0);
      if (how === "caught") o.peak = 100;
      o.trail.push([o.secs, how === "caught" ? 100 : (o.trail.at(-1)?.[1] ?? 0)]);
      m.total += 1, m.run = how === "clean" ? m.run + 1 : 0;
      add(a, m, "ops", 1);
      stat(a, "ops");
      if (o.steps || o.secs >= 8) {
        m.ops.unshift(o);
        const old = m.ops.filter((x) => !x.star).slice(OPS_KEEP);
        if (old.length) m.ops = m.ops.filter((x) => !old.includes(x));
      }
      if (how === "clean" && o.access === "admin" && o.steps) {
        best(a, m, "veloce", o.secs);
        if (o.secs <= 60) stat(a, "swift");
      }
      if (how === "clean" && o.peak >= 95) stat(a, "breath");
      if (o.secs >= 900) stat(a, "long");
      best(a, m, "lunga", o.secs), best(a, m, "rotta", o.hops);
      if (how === "clean") best(a, m, "brivido", o.peak);
      best(a, m, "attrezzi", o.steps), best(a, m, "pulita", m.run, false);
      mark(a);
    },
  };
  function track(op: OpDoc, a: AgentDoc) {
    let q = live.get(a.id);
    if (q && q.op.id === op.id) return q;
    const at = (n: NodeDoc | null | undefined) => ({ x: Math.round(n?.x ?? 0), y: Math.round(n?.y ?? 0), name: !n ? "un sistema che non c'è più" : n.kind === "gateway" ? "un gateway privato" : n.name });
    const home = game.homePos(a), route = [{ ...home, name: "il tuo gateway" }, ...op.chain.map((id) => at(game.node(id)))], end = game.node(op.chain.at(-1)!);
    q = { cr0: a.credits, every: 2, at: 0, op: { id: op.id, at: op.connectedAt, secs: 0, name: route.at(-1)!.name, kind: end?.kind ?? "corp", hops: op.chain.length - 1, how: "clean", access: op.access, peak: 0, credits: 0, star: false, steps: 0, route, trail: [], log: [], night: Boolean(end && game.whenOk("notte", end.id, now())), pushed: false } };
    live.set(a.id, q);
    return q;
  }

  // ---------------------------------------------------------------- il battito: tempo, presenze, scommesse, settimane
  let lastBeat = now();
  game.onPulse.push(() => {
    const t = now(), gone = Math.min(2 * MIN, t - lastBeat);
    lastBeat = t;
    acting = null;
    for (const id of game.online) {
      const a = game.agents.get(id);
      if (!a || a.npc) continue;
      const m = meOf(a);
      if (t - m.sit.last > 10 * MIN) m.sit.from = t;
      m.sit.last = t;
      add(a, m, "minuti", gone / MIN);
      best(a, m, "seduta", Math.floor((t - m.sit.from) / MIN), false);
      settle(a, m, "attesa"), sync(a, m);
      turn(a, m);
    }
    for (const id of live.keys()) if (!game.ops.has(id)) live.delete(id);
    seeWorld(t);
  });
  /** Quello che cambia col calendario: le presenze, le scommesse scadute, il bollettino del lunedì. */
  function turn(a: AgentDoc, m: Me) {
    const d = dayAt(m, now());
    let n = 0;
    const seen = new Set(m.days.filter(busy).map((r) => r.d));
    for (let i = seen.has(d) ? d : d - 1; seen.has(i); i -= 1) n += 1;
    if (n !== m.streak) (m.streak = n), mark(a);
    if (n) best(a, m, "striscia", n, false), peak(a, "streak", n);
    peak(a, "days", seen.size);
    for (const x of m.duels) if (!x.done && x.until <= now()) (x.done = "persa"), (m.lost += 1), mark(a);
    if (m.duels.some((x) => x.done === "persa" && now() - x.until > 3 * DAY)) m.duels = m.duels.filter((x) => !(x.done === "persa" && now() - x.until > 3 * DAY));
    const wk = weekOf(d);
    if (!m.week) (m.week = wk), mark(a);
    if (m.week < wk) {
      for (let q = Math.max(m.week, wk - 3); q < wk; q += 1) publish(a, m, q);
      m.week = wk;
      mark(a);
    }
    const l7 = slice(m, d - 6, d);
    if (l7.length) best(a, m, "settimana", Math.round(total(l7, "punti")), false);
  }
  const lineOf = (k: keyof typeof NEWS, r: () => number, v: Record<string, string | number> = {}) => fill(NEWS[k][Math.floor(r() * NEWS[k].length)]!, v);
  function publish(a: AgentDoc, m: Me, wk: number) {
    const from = weekStart(wk), l = slice(m, from, from + 6), before = slice(m, from - 7, from - 1);
    if (!l.some(busy) || m.news.some((x) => x.w === wk)) return;
    const s = sheet(l), p = before.some(busy) ? sheet(before) : null, r = dice(hash(`foglio:${a.id}:${wk}`));
    const pts = Math.round(s.punti ?? 0), old = Math.round(p?.punti ?? 0);
    const lines = [!p ? lineOf(m.days[0]!.d < from ? "back" : "first", r, { n: pts }) : Math.abs(pts - old) <= Math.max(3, old * 0.06) ? lineOf("flat", r, { n: pts }) : lineOf(pts > old ? "up" : "down", r, { n: pts, m: Math.abs(pts - old) })];
    const more: string[] = [];
    const top = [...l].sort((x, y) => (y.m.punti ?? 0) - (x.m.punti ?? 0))[0]!;
    if ((top.m.punti ?? 0) >= 5 && l.length > 1) more.push(lineOf("peak", r, { d: DAYS[(((top.d + 3) % 7) + 7) % 7]!, n: Math.round(top.m.punti!) }));
    const hours = Array.from({ length: 24 }, (_, h) => l.reduce((n, x) => n + x.h[h]!, 0)), hh = hours.indexOf(Math.max(...hours));
    if (hours[hh]! >= 5) more.push(lineOf("hour", r, { h: `${hh}:00` }));
    const net = Math.round((s.entrate ?? 0) - (s.uscite ?? 0));
    if (Math.abs(net) >= 20) more.push(lineOf(net > 0 ? "gain" : "loss", r, { n: Math.abs(net) }));
    if (net > 0) stat(a, "green");
    if ((s.tracciato ?? 0) >= 2) more.push(lineOf("caught", r, { n: s.tracciato! })); else if (!s.tracciato && (s.ops ?? 0) >= 5) more.push(lineOf("clean", r, { n: s.ops! }));
    if ((s.gente ?? 0) >= 2) more.push(lineOf("people", r, { n: s.gente! }));
    if ((s.viaggi ?? 0) >= 2) more.push(lineOf("roads", r, { n: s.viaggi! }));
    if ((s.banco ?? 0) >= 2) more.push(lineOf("hands", r, { n: s.banco! }));
    const won = m.bestLog.filter((x) => { const d = dayAt(m, x.at); return d >= from && d <= from + 6; }).length;
    if (won >= 2) more.push(lineOf("best", r, { n: won }));
    const min = Math.round(s.minuti ?? 0);
    if (min >= 24) more.push(lineOf("time", r, { n: min, m: Math.floor(min / 8) }));
    const kinds = Object.keys(sumAreas(l)).length;
    if (kinds >= 7) more.push(lineOf("many", r, { n: kinds }));
    if ((s.calore ?? 0) >= 70) more.push(lineOf("hot", r, { n: s.calore! }));
    const st = styleOf(sumAreas(l));
    if (st.first) stat(a, `style:${st.first}`);
    m.news = [{ w: wk, from, m: s, p, title: st.title, days: Array.from({ length: 7 }, (_, i) => Math.round(l.find((x) => x.d === from + i)?.m.punti ?? 0)), lines: [...lines, ...shuffled(more, r).slice(0, 5)], read: false }, ...m.news].slice(0, 26);
    game.dirty.add(a.id);
  }

  // ---------------------------------------------------------------- il mondo
  let awake = { at: 0, n: 0 };
  const awakeNow = () => {
    if (now() - awake.at > 10 * MIN) awake = { at: now(), n: RESIDENTS.filter((r) => { const x = people.townOf(r).x, h = localTime(x, now()), l = people.agenda(r, localDay(x, now())); return (l.find((s) => h >= s.from && h < s.to) ?? l.at(-1))?.act !== "dorme"; }).length };
    return awake.n;
  };
  const sharers = () => [...game.agents.values()].filter((a) => !a.staff && !a.awaiting);
  function seeWorld(t: number) {
    const d = Math.floor(t / DAY), all = sharers(), ops = all.reduce((n, a) => n + a.stats.ops, 0);
    let l = world.days.at(-1);
    if (!l || l.d < d) {
      world.base = ops;
      world.days.push((l = { d, red: 0, blue: 0, trust: 0, index: 0, ops: 0, jail: 0 }));
      if (world.days.length > KEEP) world.days.shift();
    }
    Object.assign(l, { red: Math.round(game.meta.war.red), blue: Math.round(game.meta.war.blue), trust: game.lawView?.()?.trust ?? 50, index: w.stocks.index(), ops: Math.max(l.ops, ops - world.base), jail: Math.max(l.jail, all.filter((a) => a.jailUntil > t).length) });
    const h = Math.floor(t / 3600_000);
    if ((world.hours.at(-1)?.h ?? 0) < h) world.hours = [...world.hours, { h, red: l.red, blue: l.blue, trust: l.trust, index: l.index }].slice(-72);
    world.snaps[d] = Object.fromEntries(all.map((a) => [a.id, [a.xp, Math.round(a.fame)] as [number, number]]));
    const old = Object.keys(world.snaps).map(Number).sort((x, y) => x - y);
    for (const k of old.slice(0, Math.max(0, old.length - 45))) delete world.snaps[k];
    worldDirty = true;
  }

  // ---------------------------------------------------------------- le letture degli strumenti
  function liveValue(a: AgentDoc, id: LiveId): [number, number, Metric["unit"]] {
    const { red, blue } = game.meta.war;
    if (id === "ora:calore") return [Math.round(a.heat), 100, ""];
    if (id === "ora:saldo") return [Math.round(a.credits), nice(Math.max(1000, meOf(a).best.saldo?.v ?? a.credits)), "CR"];
    if (id === "ora:fama") return [Math.round(a.fame), nice(Math.max(50, a.fame)), ""];
    if (id === "ora:fiducia") return [game.lawView?.()?.trust ?? 50, 100, "%"];
    if (id === "ora:rossi") return [red + blue > 0 ? Math.round((100 * red) / (red + blue)) : 50, 100, "%"];
    if (id === "ora:borsa") return [w.stocks.index(), 150, ""];
    return [awakeNow(), RESIDENTS.length, ""];
  }
  /** Fondo scala: il primo numero tondo sopra. */
  const nice = (n: number) => { if (n <= 10) return 10; const p = 10 ** Math.floor(Math.log10(n)); return [1, 1.5, 2, 3, 5, 7.5, 10].map((k) => k * p).find((k) => k >= n)!; };
  function driftOf(p: Piece): number {
    const late = (now() - p.tunedAt) / DAY - DRIFT_DAYS;
    return late <= 0 ? 0 : Math.max(1, Math.min(18, Math.round(late * 1.5))) * (hash(`${p.id}:${p.tunedAt}`) % 2 ? 1 : -1);
  }
  function read(a: AgentDoc, m: Me, p: Piece): PieceView {
    const today = dayAt(m, now()), out = { ...p, drift: driftOf(p) };
    const last = (id: MetricId, n: number) => Array.from({ length: n }, (_, i) => m.days.find((r) => r.d === today - n + 1 + i)?.m[id] ?? 0);
    if (GAUGES[p.kind].reads === "stile") { const s = styleOf(p.span === "sempre" ? lifeAreas(a) : sumAreas(slice(m, today - SPANS[p.span].days + 1, today))); return { ...out, value: 0, max: Math.max(10, ...AXIS_IDS.map((k) => s.axes[k])), days: AXIS_IDS.map((k) => s.axes[k]), unit: "%", label: "Stile" }; }
    if (has(LIVES, p.src)) {
      const [value, max, unit] = liveValue(a, p.src);
      const past = p.src === "ora:fiducia" ? "trust" : p.src === "ora:borsa" ? "index" : null;
      const days = past ? world.days.slice(-14).map((q) => q[past]) : p.src === "ora:rossi" ? world.days.slice(-14).map((q) => (q.red + q.blue ? Math.round((100 * q.red) / (q.red + q.blue)) : 50)) : p.src === "ora:gente" ? [value] : last(p.src === "ora:calore" ? "calore" : p.src === "ora:saldo" ? "saldo" : "fama", 14);
      return { ...out, value, max, unit, days: Array.from({ length: 14 }, (_, i) => days[i - 14 + days.length] ?? 0), label: LIVES[p.src].label };
    }
    const id = p.src as MetricId, q = metricOf(id), n = SPANS[p.span].days;
    const value = p.span === "sempre" && q.keys && q.agg === "somma" ? tally(a.counters, q.keys.map((k) => [k, 1])) : total(n ? slice(m, today - n + 1, today) : m.days, id);
    // il fondo scala di oggi è il giorno migliore; quello di una settimana, la settimana migliore vista finora
    const roof = q.agg !== "somma" ? Math.max(...m.days.slice(-90).map((r) => r.m[id] ?? 0), value) : p.span === "oggi" ? Math.max(...m.days.slice(-90).map((r) => r.m[id] ?? 0), value) : value * 1.15;
    return { ...out, value: Math.round(value), max: id === "calore" ? 100 : nice(roof), days: last(id, 14), unit: q.unit, label: q.label };
  }
  const lifeAreas = (a: AgentDoc): Areas => Object.fromEntries(AREA_IDS.map((k) => [k, Math.round(tally(a.counters, AREAS[k].by))] as const).filter(([, n]) => n));

  // ---------------------------------------------------------------- a occhio
  function guesses(a: AgentDoc, m: Me): Guess[] {
    const d = dayAt(m, now());
    // un orologio spostato indietro non riapre un giorno già stimato
    if (d <= m.guess.d && m.guess.l.length) return m.guess.l;
    const r = dice(hash(`occhio:${a.id}:${d}`)), l7 = slice(m, d - 7, d - 1), nodes = [...game.nodes.values()], all = sharers();
    const own: [string, number, Metric["unit"]][] = [
      ...(Object.keys(ASK_WEEK) as MetricId[]).map((k) => [ASK_WEEK[k]!, Math.round(total(l7, k)), metricOf(k).unit] as [string, number, Metric["unit"]]),
      ...ASK_EVER.map(([k, q]) => [q, Math.round(a.counters[k] ?? 0), k === "earned" ? "CR" : ""] as [string, number, Metric["unit"]]),
    ].filter(([, n]) => n >= 6) as [string, number, Metric["unit"]][];
    const out: [string, number, Metric["unit"]][] = [
      [ASK_WORLD.nodi, nodes.length, ""], [ASK_WORLD.banche, nodes.filter((n) => n.kind === "bank").length, ""], [ASK_WORLD.relay, nodes.filter((n) => n.kind === "relay").length, ""], [ASK_WORLD.svegli, awakeNow(), ""], [ASK_WORLD.casa, nodes.filter((n) => n.kind === "home").length, ""], [ASK_WORLD.handle, all.length, ""],
      [ASK_WORLD.ricchezza, Math.round(Math.max(0, ...all.map((x) => x.credits))), "CR"], [ASK_WORLD.indice, w.stocks.index(), ""], [ASK_WORLD.traguardi, ACH_TOTAL, ""], [ASK_WORLD.righe, nodes.reduce((n, x) => n + x.logs.length, 0), ""],
    ];
    const l = [...shuffled(own, r).slice(0, 2), ...shuffled(out.filter(([, n]) => n >= 5), r)].slice(0, GUESSES);
    m.guess = { d, l: l.map(([q, was, unit]) => ({ q, was, unit, max: nice(was * (1.25 + r() * 2.2)), done: null })) };
    mark(a);
    return m.guess.l;
  }

  // ---------------------------------------------------------------- quello che si vede
  const cityOf = (a: AgentDoc) => w.travel.cityNow(a) ?? w.shops.home(a).city;
  /** La settimana media delle ultime quattro finite, per le scommesse. */
  function averages(m: Me): LedgerView["averages"] {
    const d = dayAt(m, now()), n = Math.max(1, Math.min(4, Math.ceil((d - (m.days[0]?.d ?? d)) / 7)));
    return Object.fromEntries(DUEL_IDS.map((k) => [k, R1(total(slice(m, d - 7 * n, d - 1), k) / n)]));
  }
  const brief = ({ route: _r, trail: _t, log: _l, night: _n, pushed: _p, ...b }: OpFull): OpBrief => b;
  function view(a: AgentDoc): LedgerView {
    const m = meOf(a);
    settle(a, m, whose(a)), sync(a, m), turn(a, m);
    const d = dayAt(m, now()), r = rec(m), city = cityOf(a), t = townByName.get(city)!;
    return {
      now: now(), day: d, since: m.since, hour: people.hourAt(t.x), sky: people.skyNow(t), city, credits: a.credits, heat: Math.round(a.heat), today: r.m, todayAreas: r.a, week: sheet(slice(m, d - 6, d)), before: sheet(slice(m, d - 13, d - 7)),
      pieces: m.pieces.map((p) => read(a, m, p)), best: m.best, bestLog: m.bestLog, style: styleOf(lifeAreas(a)), styleNow: styleOf(sumAreas(slice(m, d - 27, d))), streak: m.streak,
      duels: m.duels.map((x) => ({ ...x, pay: DUEL_LEVELS[x.level]!.pay })), averages: averages(m), paused: DUEL_IDS.filter((k) => (m.paused[k] ?? 0) > now()), guesses: guesses(a, m).map((g) => ({ q: g.q, unit: g.unit, max: g.max, done: g.done ? { ...g.done, was: g.was } : null })), guessRun: m.guessRun,
      bulletins: m.news, ops: m.ops.map(brief), opsTotal: m.total, tuned: m.tuned, tuning: m.tuning ? { id: m.tuning.id, tries: m.tuning.tries } : null, duelsWon: m.won, duelsLost: m.lost,
    };
  }
  function series(a: AgentDoc, m: Me, ids: MetricId[], days: number): Series {
    const to = dayAt(m, now()), from = to - days + 1, first = m.days[0]?.d ?? to, by = new Map(m.days.map((r) => [r.d, r]));
    const l = Array.from({ length: days }, (_, i) => from + i);
    return {
      from, days,
      rows: Object.fromEntries(ids.map((id) => { let held = 0; return [id, l.map((d) => { if (d < first) return null; const v = by.get(d)?.m[id]; if (metricOf(id).agg === "ultimo") return (held = v ?? held); return v ?? 0; })]; })),
      hours: Array.from({ length: 7 }, (_, q) => Array.from({ length: 24 }, (_, h) => R1(m.days.filter((r) => r.d >= from && (((r.d + 3) % 7) + 7) % 7 === q).reduce((n, r) => n + r.h[h]!, 0)))),
      areas: l.map((d) => by.get(d)?.a ?? {}),
    };
  }
  function flows(m: Me, days: number): Flows {
    const to = dayAt(m, now()), from = to - days + 1, l = slice(m, from, to), by = new Map<FlowId, { id: FlowId; in: number; out: number }>();
    for (const r of l) for (const [k, [i, o]] of Object.entries(r.f) as [FlowId, [number, number]][]) { const q = by.get(k) ?? { id: k, in: 0, out: 0 }; (q.in += i), (q.out += o), by.set(k, q); }
    let held: number | null = null;
    return { from, days, rows: Array.from({ length: days }, (_, i) => { const r = l.find((x) => x.d === from + i); return { d: from + i, in: r?.m.entrate ?? 0, out: r?.m.uscite ?? 0 }; }), by: [...by.values()].sort((x, y) => y.in + y.out - x.in - x.out), saldo: Array.from({ length: days }, (_, i) => (held = l.find((x) => x.d === from + i)?.m.saldo ?? held)) };
  }
  function versus(a: AgentDoc, id: unknown): Versus {
    const all = sharers(), foe = typeof id === "string" ? all.find((x) => x.id === id && x !== a) : undefined;
    const row = (k: Versus["places"][number]["id"], f: (x: AgentDoc) => number) => { const l = all.map(f), my = f(a); return { id: k, mine: Math.round(my), pos: l.filter((n) => n > my).length + 1, of: l.length, median: Math.round(median(l)), top: Math.round(Math.max(...l)) }; };
    const to = Math.floor(now() / DAY), days = Array.from({ length: 30 }, (_, i) => to - 29 + i);
    const gain = (who: string) => { let base: number | null = null; return days.map((d) => { const v = world.snaps[d]?.[who]?.[0]; if (v === undefined) return null; base ??= v; return Math.max(0, v - base); }); };
    const lines = all.map((x) => gain(x.id));
    return {
      rivals: all.filter((x) => x !== a).sort((x, y) => Math.abs(x.xp - a.xp) - Math.abs(y.xp - a.xp)).slice(0, 40).map((x): Rival => ({ id: x.id, handle: x.handle, faction: x.faction, npc: x.npc })),
      places: [row("xp", (x) => x.xp), row("crediti", (x) => x.credits), row("fama", (x) => x.fame), row("ombra", (x) => x.stats.clean * 10 + x.stats.ops * 2 - x.stats.caught * 15)],
      race: { id: foe?.id ?? null, from: days[0]!, me: gain(a.id), them: foe ? gain(foe.id) : days.map(() => null), mid: days.map((_, i) => { const l = lines.map((q) => q[i]).filter((n): n is number => n !== null && n !== undefined); return l.length ? Math.round(median(l)) : null; }) },
    };
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error });
    const m = meOf(a);
    if (typeof p.tz === "number" && Number.isInteger(p.tz) && Math.abs(p.tz) <= 840 && p.tz !== m.tz) (m.tz = p.tz), mark(a);
    if (p.dev && dev()) return devAct(a, m, p);
    const say = (says: string, gains: string[] = [], bad = false): R => (mark(a), game.touch("agent", a.id), game.dirty.add(a.id), { ok: true, data: { says, gains, bad, view: view(a) } satisfies LedgerReply });
    const pay = (cr: number, fame = 0) => { a.credits += cr; if (cr) game.bump(a, "earned", cr); if (fame) a.fame += fame; };
    const piece = m.pieces.find((x) => x.id === p.id);
    const range = () => RANGES[has(RANGES, p.range) ? (p.range as RangeId) : "g30"].days;
    switch (p.cmd) {
      case "view":
        if (p.open) stat(a, "open");
        return say("");
      case "series": {
        const ids = (Array.isArray(p.ids) ? p.ids : []).filter((x): x is MetricId => has(METRICS, x)).slice(0, 4);
        if (!ids.length) return no("scegli almeno una misura");
        settle(a, m, whose(a)), sync(a, m);
        for (const k of ids) if (!a.counters[`rg:see:${k}`]) stat(a, `see:${k}`);
        return { ok: true, data: series(a, m, ids, range()) };
      }
      case "flows": return settle(a, m, whose(a)), sync(a, m), { ok: true, data: flows(m, range()) };
      case "op": { const o = m.ops.find((x) => x.id === p.id); return o ? { ok: true, data: o } : no("questa scatola nera non c'è più"); }
      case "play": if (!m.ops.some((x) => x.id === p.id)) return no("questa scatola nera non c'è più"); return stat(a, "play"), { ok: true };
      case "star": {
        const o = m.ops.find((x) => x.id === p.id);
        if (!o) return no("questa scatola nera non c'è più");
        if (!o.star && m.ops.filter((x) => x.star).length >= STARS_MAX) return no(`si possono tenere da parte ${STARS_MAX} scatole`);
        o.star = !o.star;
        if (o.star) stat(a, "star");
        return say(o.star ? "Messa da parte: non verrà sovrascritta." : "Torna nel mucchio: quando arrivano le nuove, le più vecchie si riscrivono.");
      }
      case "versus": if (typeof p.id === "string") stat(a, "rival"); return { ok: true, data: versus(a, p.id) };
      case "world": seeWorld(now()); return { ok: true, data: { days: world.days.slice(-90), hours: world.hours, now: world.days.at(-1)! } satisfies WorldView };
      case "export": stat(a, "export"); return { ok: true, data: { ids: METRIC_IDS, rows: m.days.map((r) => ({ d: r.d, m: r.m })) } };
      case "read": {
        const x = m.news.find((q) => q.w === p.w);
        if (!x) return no("quel bollettino non c'è");
        if (!x.read) (x.read = true), stat(a, "news");
        return say("");
      }
      // ------ la sala
      case "buy": {
        if (!has(GAUGES, p.kind)) return no("quello strumento non esiste");
        if (m.pieces.length >= PIECES_MAX) return no("il cassetto è pieno: smonta qualcosa");
        const g = GAUGES[p.kind], cost = g.cost || (m.pieces.some((x) => x.kind === p.kind) ? 60 : 0);
        if (a.credits < cost) return no(`servono ${fmtCr(cost)}`);
        a.credits -= cost;
        const slot = freeSlot(m), id = `s${(m.seq += 1)}`;
        m.pieces.push({ id, kind: p.kind, src: "punti", span: g.reads === "stile" ? "mese" : "oggi", finish: has(FINISHES, p.finish) ? p.finish : "nero", slot, tunedAt: now() });
        stat(a, "buy"), stat(a, `kind:${p.kind}`), walls(a, m);
        return say(pick(BUY_SAY), cost ? [`−${fmtCr(cost)}`] : []);
      }
      case "hang": {
        if (!piece) return no("quello strumento non c'è");
        const slot = p.slot;
        if (slot === null) return (piece.slot = null), say("Nel cassetto, avvolto in uno straccio.");
        if (typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot >= SLOTS_WALL) return no("quel posto non c'è");
        const other = m.pieces.find((x) => x.slot === slot && x !== piece);
        if (other) other.slot = piece.slot;
        piece.slot = slot;
        stat(a, "hang"), walls(a, m);
        return say(pick(HANG_SAY));
      }
      case "set": {
        if (!piece) return no("quello strumento non c'è");
        if (p.src !== undefined) { if (!has(METRICS, p.src) && !has(LIVES, p.src)) return no("quella misura non esiste"); piece.src = p.src as SourceId; if (!a.counters[`rg:src:${piece.src}`]) stat(a, `src:${piece.src}`); }
        if (p.span !== undefined) { if (!has(SPANS, p.span)) return no("quel periodo non esiste"); piece.span = p.span; }
        if (p.finish !== undefined) { if (!has(FINISHES, p.finish)) return no("quella finitura non esiste"); if (piece.finish !== p.finish) { piece.finish = p.finish; stat(a, `finish:${p.finish}`); } }
        return say("");
      }
      case "scrap": {
        if (!piece) return no("quello strumento non c'è");
        if (m.pieces.length <= 1) return no("uno bisogna tenerlo");
        const back = Math.floor(GAUGES[piece.kind].cost * 0.4);
        m.pieces = m.pieces.filter((x) => x !== piece);
        if (m.tuning?.id === piece.id) m.tuning = null;
        a.credits += back;
        return say("Smontato: le viti buone restano a te.", back ? [`+${fmtCr(back)}`] : []);
      }
      case "tune": {
        if (!piece) return no("quello strumento non c'è");
        if (!driftOf(piece)) return no("questo strumento dice già la verità");
        m.tuning = { id: piece.id, target: 4 + Math.floor(Math.random() * 93), tries: [] };
        return say("");
      }
      case "turn": {
        const q = m.tuning, x = q && m.pieces.find((k) => k.id === q.id);
        if (!q || !x) return no("non stai tarando niente");
        const at = p.at;
        if (typeof at !== "number" || !Number.isInteger(at) || at < 0 || at > 100) return no("la vite non arriva fin lì");
        const b = beatsFor(Math.abs(at - q.target));
        q.tries.push({ at, beats: b });
        if (!b) {
          x.tunedAt = now(), m.tuned += 1, m.tuning = null;
          stat(a, "tune"); if (q.tries.length <= 3) stat(a, "ear");
          return say(pick(TUNE_OK), [q.tries.length === 1 ? "al primo colpo" : `in ${q.tries.length} giri`]);
        }
        if (q.tries.length >= TUNE_TRIES) return (m.tuning = null), say(pick(TUNE_NO), [], true);
        return say("");
      }
      // ------ le scommesse
      case "duel": {
        const lv = p.level;
        if (!has(DUEL_ON, p.m) || (lv !== 0 && lv !== 1 && lv !== 2)) return no("questa scommessa non si può fare");
        const id = p.m as MetricId;
        if (m.duels.filter((x) => x.done !== "persa").length >= DUELS_MAX) return no("tre scommesse alla volta bastano");
        if ((m.paused[id] ?? 0) > now() || m.duels.some((x) => x.m === id && x.until > now())) return no("su questa c'è già una scommessa: aspetta che passi la settimana");
        m.duels = m.duels.filter((x) => x.m !== id);
        const goal = duelGoal(id, averages(m)[id] ?? 0, lv);
        m.duels.push({ id: `${id}:${now()}`, m: id, level: lv, goal, have: 0, until: now() + DUEL_DAYS * DAY, done: null });
        stat(a, "duel");
        return say("Scommessa fatta. Chi perde offre da bere, e chi vince beve.");
      }
      case "claim": {
        const x = m.duels.find((q) => q.id === p.id);
        if (!x || x.done !== "vinta") return no("qui non c'è niente da riscuotere");
        const l = DUEL_LEVELS[x.level]!;
        // il posto si libera subito, ma la stessa misura riparte solo a settimana finita
        m.duels = m.duels.filter((q) => q !== x);
        m.paused = { ...Object.fromEntries(Object.entries(m.paused).filter(([, t]) => t > now())), [x.m]: x.until };
        pay(l.pay, l.fame);
        return say(pick(WIN_SAY), [`+${fmtCr(l.pay)}`, `+${l.fame} fama`]);
      }
      case "guess": {
        const g = typeof p.i === "number" ? guesses(a, m)[p.i] : undefined, n = p.n;
        if (!g || g.done) return no("a questa domanda hai già risposto");
        if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > g.max) return no("quel numero non sta sulla scala");
        const k = markOf(Math.round(n), g.was, g.max);
        g.done = { said: Math.round(n), mark: k, pay: MARKS[k].pay };
        pay(MARKS[k].pay);
        m.guessRun.n += 1, m.guessRun.sum += { spaccato: 3, vicino: 2, insomma: 1, lontano: 0 }[k];
        stat(a, "guess"); if (k === "spaccato") stat(a, "spot");
        if (k === "spaccato" || k === "vicino") stat(a, "near");
        if (m.guess.l.every((q) => q.done && (q.done.mark === "spaccato" || q.done.mark === "vicino"))) (m.guessRun.perfect += 1), stat(a, "eye");
        return say(pick(MARK_SAY[k]), MARKS[k].pay ? [`+${fmtCr(MARKS[k].pay)}`] : [], k === "lontano");
      }
    }
    return no("comando sconosciuto");
  }
  const freeSlot = (m: Me) => { for (let i = 0; i < SLOTS_WALL; i += 1) if (!m.pieces.some((x) => x.slot === i)) return i; return null; };
  const walls = (a: AgentDoc, m: Me) => { const l = m.pieces.filter((x) => x.slot !== null); peak(a, "wall", l.length); peak(a, "tones", new Set(l.map((x) => x.finish)).size); };

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") (a.credits = p.credits), (m.last.cr = p.credits);
    if (p.old) for (const x of m.pieces) x.tunedAt = now() - Number(p.old) * DAY;
    // tante giornate finte ma verosimili, per guardare i grafici: solo nelle prove
    if (typeof p.fake === "number") {
      const to = dayAt(m, now()), r = dice(7), n = Math.min(390, p.fake);
      let cr = 800, fama = 5;
      m.days = Array.from({ length: n }, (_, i) => {
        const d = to - n + i, off = r() < 0.16, k = off ? 0 : (0.4 + r() * 0.9) * (0.5 + i / n) * (((d + 3) % 7) > 4 ? 1.6 : 1), c = (q: number) => Math.round(k * q * (0.5 + r()));
        const inn = c(420), out = Math.min(cr + inn, c(330)); cr += inn - out; fama = Math.max(3, fama * 0.98 + c(6));
        const h = Array.from({ length: 24 }, (_, q) => (off ? 0 : R1(Math.max(0, Math.exp(-((((q + 3) % 24) - 23.5) ** 2) / 9) * c(26) + (q === 13 ? c(8) : 0)))));
        const ar: Areas = {}; if (!off) for (const x of shuffled(AREA_IDS, r).slice(0, 2 + Math.floor(r() * 5))) ar[x] = c(18);
        const f: Rec["f"] = off ? {} : { rete: [Math.round(inn * 0.55), Math.round(out * 0.1)], banco: [Math.round(inn * 0.25), Math.round(out * 0.15)], stanze: [0, Math.round(out * 0.6)], affari: [Math.round(inn * 0.2), Math.round(out * 0.15)] };
        return { d, h, a: ar, f, m: { punti: c(90), minuti: c(70), xp: c(240), fama: Math.round(fama), traguardi: c(2), ops: c(7), pulite: c(5), tracciato: r() < 0.08 ? 1 : 0, rimbalzi: c(24), nodi: c(2), file: c(6), contratti: c(3), calore: Math.min(100, c(40)), entrate: inn, uscite: out, saldo: cr, gente: c(2), viaggi: c(1), sedi: c(1), foto: c(4), banco: c(2), casi: r() < 0.1 ? 1 : 0, chiamate: c(3), udienze: r() < 0.06 ? 1 : 0, nomi: c(1) } };
      });
      m.since = now() - n * DAY, m.week = weekOf(to) - 3, m.streak = 0, m.guess = { d: 0, l: [] };
      turn(a, m);
      world.days = Array.from({ length: 90 }, (_, i) => ({ d: Math.floor(now() / DAY) - 90 + i, red: 30000 + i * 120 + Math.round(r() * 80), blue: 24000 + i * 95 + Math.round(r() * 90), trust: Math.round(50 + 24 * Math.sin(i / 9) + r() * 6), index: Math.round(88 + 14 * Math.sin(i / 13) + r() * 5), ops: 180 + Math.round(r() * 90), jail: Math.floor(r() * 4) }));
      const all = sharers();
      world.snaps = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [Math.floor(now() / DAY) - 30 + i, Object.fromEntries(all.map((x, q) => [x.id, [Math.max(0, x.xp - (30 - i) * (x === a ? 210 : 40 + ((q * 53) % 260))), 0]]))]));
    }
    if (typeof p.shift === "number") for (const r of m.days) r.d -= p.shift;
    if (typeof p.week === "number") (m.week = weekOf(dayAt(m, now())) - p.week), turn(a, m);
    if (p.expire) for (const x of m.duels) x.until = now() - 1;
    if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    if (p.guess) m.guess = { d: 0, l: [] };
    if (p.beat) game.beat();
    mark(a);
    return { ok: true, data: { m, world, live: [...live.values()], view: view(a) } };
  }
  game.ledgerPulse = (a): LedgerPulse => {
    const m = meOf(a);
    return { news: m.news.some((x) => !x.read), won: m.duels.filter((x) => x.done === "vinta").length, drift: m.pieces.filter((x) => x.slot !== null && driftOf(x)).length };
  };
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "ledger" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("ledger", id, m); else game.store.remove("ledger", id), mine.delete(id); }
      dirty.clear();
      if (worldDirty) (worldDirty = false), game.store.put("ledger", "world", world);
    },
    meOf, view, world, read,
  };
}
