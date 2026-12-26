// Doppia vita (regole in shared/alias.ts, parole in server/alias-text.ts). Le identità vivono nella memoria degli abitanti: chi ti ha
// incontrato ricorda che cosa gli hai raccontato, e quando due che si conoscono si vedono, confrontano. Le risposte giuste non escono
// mai da qui mentre un'uscita è in corso. Fuori di qui un'identità serve nelle sedi, al telefono e alle frontiere (game.alias).
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import { RESIDENTS, hash, residentById, townByName, type Resident } from "./crowd-gen.ts";
import { dice, fill, shuffled } from "./court-gen.ts";
import { fmtCr } from "../shared/rules.ts";
import {
  BURN, CLASH, DOCS, FACE_CLASH, HABIT_GAIN, HABIT_IDS, HABIT_MISS, INVITES, JOBS, NEW_COST, NOTE_COST, OPTS, OUTFITS, PLACES, SLOTS, START_FACTS, STEPS, TOPICS, TOPIC_IDS, TRICKS, VOLTI,
  ALIKE, alike, blankAlias, borderMul, coverMul, faceOf, soften, starsFor, voiceGain,
  type AliasBook, type AliasPulse, type AliasReply, type AliasView, type AliasView2, type BeatKind, type BurnId, type Draft, type EndView, type Guise, type HabitId, type JobId, type OutfitId, type PlaceId, type Risk, type SceneView, type TopicId, type TrickId, type Who,
} from "../shared/alias.ts";
import {
  BURN_END, BURN_SAY, CLASH_OK, CLASH_SAY, DOUBLE_ASK, DOUBLE_LOSE, DOUBLE_OPTS, DOUBLE_SAY, DOUBLE_WIN, ENDS, EVENTS, FACE_SAY, FACTS, FACT_NEW, FACT_NO, FACT_OK, FIRST, FIX_SAY, GESTI, GESTO_MEH, GESTO_NO, GESTO_OK, HABITS, LAST, QUIZ, QUIZ_NO, QUIZ_OK, WALK, eventById,
} from "./alias-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type FactsS = Partial<Record<TopicId, number>>;
type RiskS = { id: string; kind: "storia" | "volto" | "bene"; a: string; b: string; topic: TopicId | null; other: string | null; due: number };
export type AliasS = { id: string; name: string; job: JobId; guise: Guise; docs: number; solid: number; doubt: number; born: number; facts: FactsS; habit: HabitId; habitDay: number; run: number; outs: number; mem: Record<string, { at: number; f: FactsS }>; risks: RiskS[]; burning: { pid: string; at: number } | null };
type Invite = { id: string; ev: string; grade: number; pay: number; done: null | number };
type Beat = { kind: BeatKind; pid: string; topic: TopicId | null; text: string; opts: { id: string; text: string; out: boolean }[]; right: string | null; fresh: boolean; other: string | null };
type Scene = { alias: string; place: PlaceId; invite: string | null; i: number; n: number; good: number; bad: number; note: boolean; cast: string[]; asked: TopicId[]; quiz: string[]; wrong: string[]; dodged: boolean; beat: Beat; log: SceneView["log"]; seed: number };
type Dbl = { seed: number; size: number; done: null | { pick: [number, number]; right: boolean }; choose: boolean };
type Me = {
  volto: number; list: AliasS[]; worn: string | null; tricks: TrickId[]; outfits: OutfitId[]; notes: number; day: { d: number; used: number; invites: Invite[]; double: Dbl }; scene: Scene | null; end: EndView | null; draft: number; book: AliasBook;
};
type State = { me: Record<string, Me> };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const MEM_MAX = 40; // quante persone ricorda di te ogni identità
const LATE = 2 * DAY; // chi ti ha scoperto non aspetta per sempre
const today = () => Math.floor(now() / DAY);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const has = <K extends string>(o: Record<K, unknown>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";

/** «Due facce»: racconti su una persona sola, e due che non possono essere veri insieme. */
export function doubleCase(seed: number, size: number) {
  const r = dice(seed);
  const t = shuffled(TOPIC_IDS, r);
  const o = shuffled(Array.from({ length: OPTS }, (_, i) => i), r);
  const l = shuffled([{ t: t[0]!, o: o[0]! }, { t: t[0]!, o: o[1]! }, ...t.slice(1, size - 1).map((x) => ({ t: x, o: Math.floor(r() * OPTS) }))], r);
  const pair = l.map((x, i) => ({ x, i })).filter(({ x }) => x.t === t[0]).map(({ i }) => i) as [number, number];
  return { says: l.map((x) => FACTS[x.t].opts[x.o]![2]), pair, topic: TOPICS[t[0]!], name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`, who: shuffled(RESIDENTS, r).slice(0, size + 1).map((x) => x.id) };
}

export function installAlias(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel> }) {
  const people = w.crowd.api;
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("alias", "state") ?? {}) };
  let dirty = false;
  const luck = new Map<string, number>(); // nelle prove: il prossimo tiro di qualcuno
  const roll = (a: AgentDoc) => { const z = luck.get(a.id); luck.delete(a.id); return z ?? Math.random(); };
  const res = (id: string) => residentById.get(id)!;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `id:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`id:${k}`] ?? 0; if (n > c) game.bump(a, `id:${k}`, n - c); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const who = (id: string): Who => { const r = res(id); return { id, name: r.name, face: { id, sex: r.sex }, trade: people.tradeOf(r).label }; };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 50); };
  const cityOf = (a: AgentDoc) => w.travel.cityNow(a) ?? w.shops.home(a).city;
  const factText = (t: TopicId, o: number) => FACTS[t].opts[o]![0];
  const byId = (m: Me, id: unknown) => m.list.find((x) => x.id === id) ?? null;
  const worn = (m: Me | undefined) => (m?.worn ? byId(m, m.worn) : null);

  // ---------------------------------------------------------------- i giorni
  const blank = (): Me => ({ volto: 0, list: [], worn: null, tricks: ["nudo"], outfits: ["solito"], notes: 1, day: { d: 0, used: 0, invites: [], double: { seed: 0, size: 5, done: null, choose: false } }, scene: null, end: null, draft: hash(`foglio:${now()}`), book: blankAlias() });
  function newDay(a: AgentDoc, m: Me) {
    const d = today();
    const gap = m.day.d ? Math.min(30, d - m.day.d) : 0;
    for (const x of m.list) {
      const missed = clamp(d - 1 - Math.max(x.habitDay, Math.floor(x.born / DAY)), 0, Math.max(0, gap));
      if (missed > 0) (x.solid = clamp(x.solid - HABIT_MISS * missed, 0, 100)), (x.run = 0);
      x.doubt = clamp(x.doubt - (x.habitDay >= d - 1 ? 6 : 3) * gap, 0, 100); // chi si fa vedere ogni giorno dà meno da pensare
      peak(a, "old", Math.floor((now() - x.born) / DAY));
    }
    const r = dice(hash(`inviti:${a.id}:${d}`));
    const mine = new Set(m.list.map((x) => x.job));
    // sempre un invito per chiunque, e almeno uno per un mestiere che hai già, se ce n'è
    const open = shuffled(EVENTS.filter((e) => !e.need), r), fit = shuffled(EVENTS.filter((e) => e.need && mine.has(e.need)), r), rest = shuffled(EVENTS, r);
    const evs = [...new Set([open[0]!, ...(fit[0] ? [fit[0]] : []), ...rest])].slice(0, INVITES);
    const live = m.scene?.invite ? m.day.invites.filter((x) => x.id === m.scene!.invite) : [];
    m.day = {
      d, used: 0,
      invites: [...live, ...evs.map((e, i) => { const grade = i + 1; return { id: `${d}-${i}`, ev: e.id, grade, pay: Math.round((120 + grade * 95 + (e.need ? 70 : 0)) / 10) * 10, done: null }; })].slice(0, INVITES),
      double: { seed: hash(`facce:${a.id}:${d}`), size: m.book.doublesOk >= 20 ? 7 : m.book.doublesOk >= 6 ? 6 : 5, done: null, choose: false },
    };
    dirty = true;
  }
  const meOf = (a: AgentDoc): Me => {
    const m = (state.me[a.id] ??= blank());
    if (m.day.d !== today()) newDay(a, m);
    return m;
  };
  const left = (m: Me) => STEPS - m.day.used;

  // ---------------------------------------------------------------- chi ricorda che cosa
  function remember(m: Me, x: AliasS, pid: string, topic: TopicId | null, opt = 0) {
    const e = (x.mem[pid] ??= { at: now(), f: {} });
    e.at = now();
    if (topic) e.f[topic] = opt;
    const ids = Object.keys(x.mem);
    if (ids.length > MEM_MAX) { const old = ids.filter((q) => q !== pid).sort((p, q) => x.mem[p]!.at - x.mem[q]!.at)[0]!; delete x.mem[old]; x.risks = x.risks.filter((k) => k.a !== old && k.b !== old); }
    scan(m, x, pid);
  }
  /** Chi conosce pid, e ha sentito un'altra storia? Prima o poi si vedranno. */
  function scan(m: Me, x: AliasS, pid: string) {
    const mine = x.mem[pid];
    if (!mine) return;
    for (const t of people.tiesNow(pid)) {
      const add = (k: Omit<RiskS, "a" | "b" | "due">) => { if (!x.risks.some((q) => q.id === k.id)) x.risks.push({ ...k, a: pid, b: t.id, due: now() + (7 + (hash(k.id) % 22)) * H }); };
      const key = [pid, t.id].sort().join("+");
      const his = x.mem[t.id];
      if (his) {
        const both = TOPIC_IDS.filter((q) => mine.f[q] !== undefined && his.f[q] !== undefined);
        const off = both.filter((q) => mine.f[q] !== his.f[q]);
        for (const q of off) add({ id: `${key}:${q}`, kind: "storia", topic: q, other: null });
        if (both.length && !off.length) add({ id: `${key}:bene${both.length}`, kind: "bene", topic: null, other: null });
      }
      for (const y of m.list) if (y !== x && y.mem[t.id] && !y.burning && alike(x.guise, y.guise) >= ALIKE && !y.risks.some((q) => q.kind === "volto" && q.id.startsWith(`${key}:volto`))) add({ id: `${key}:volto:${y.id}`, kind: "volto", topic: null, other: y.id });
    }
    prune(x);
  }
  /** Un rischio resta finché le due storie sono diverse. */
  const prune = (x: AliasS) => { x.risks = x.risks.filter((k) => (k.kind === "storia" ? x.mem[k.a] && x.mem[k.b] && x.mem[k.a]!.f[k.topic!] !== x.mem[k.b]!.f[k.topic!] : x.mem[k.a])).slice(-30); };
  function doubt(a: AgentDoc, m: Me, x: AliasS, n: number, pid: string): number {
    const tidy = OUTFITS[x.guise.outfit].jobs.includes(x.job) ? 0.75 : 1;
    const d = n > 0 ? soften(n * tidy, x.solid, x.docs) : n;
    x.doubt = clamp(x.doubt + d, 0, BURN);
    if (x.doubt >= BURN && !x.burning) {
      x.burning = { pid, at: now() };
      if (m.worn === x.id) m.worn = null;
      line(m, `${x.name}: qualcuno ha messo insieme i pezzi`, "no");
      game.out.toast(a.id, `${x.name} sta per bruciare: qualcuno ha capito`, "bad");
      game.mail(a, "UN AMICO", "Sanno di te", `Il nome è ${x.name}. ${res(pid).name} ha messo insieme i pezzi. Decidi in fretta che cosa fare, nella scheda Identità.`);
    }
    return d;
  }
  function grave(a: AgentDoc, m: Me, x: AliasS, end: string) {
    const days = Math.floor((now() - x.born) / DAY);
    m.book.graves = [{ name: x.name, job: x.job, face: faceOf(x.guise.volto, x.guise.trick), days, outs: x.outs, end, at: now() }, ...m.book.graves].slice(0, 24);
    peak(a, "old", days);
    m.list = m.list.filter((y) => y !== x);
    for (const y of m.list) y.risks = y.risks.filter((k) => k.other !== x.id);
    if (m.worn === x.id) m.worn = null;
    if (m.scene?.alias === x.id) m.scene = null;
  }
  /** Il mondo va avanti: gli incontri in programma avvengono. */
  function settle(a: AgentDoc, m: Me) {
    for (const x of [...m.list]) {
      if (x.burning) { if (now() - x.burning.at > LATE && m.scene?.alias !== x.id) grave(a, m, x, "bruciata"), (m.book.burnt += 1), stat(a, "burn"), line(m, `${x.name}: hai aspettato troppo, e quel nome non serve più`, "no"), touch(a); continue; }
      if (m.scene?.alias === x.id) continue; // chi è fuori scena aspetta
      for (const k of x.risks.filter((q) => q.due <= now())) {
        x.risks = x.risks.filter((q) => q !== k);
        const A = res(k.a).name, B = res(k.b).name;
        const y = k.other ? byId(m, k.other) : null;
        if (k.kind === "volto" && (!y || alike(x.guise, y.guise) < ALIKE)) continue; // nel frattempo hai cambiato faccia
        const pool = k.kind === "bene" ? CLASH_OK : k.kind === "volto" ? FACE_SAY : CLASH_SAY;
        line(m, fill(pool[hash(k.id) % pool.length]!, { a: A, b: B, n: x.name, m: y?.name ?? "" }), k.kind === "bene" ? "ok" : "no");
        if (k.kind === "bene") (x.solid = clamp(x.solid + 3, 0, 100)), stat(a, "agree"), peak(a, "solid", x.solid);
        else {
          m.book.clashes += 1; stat(a, "clash");
          // dopo averne parlato si mettono d'accordo: vince la versione di chi è più sicuro
          if (k.topic) { const v = x.mem[k.a]!.f[k.topic]!; x.mem[k.b]!.f[k.topic] = v; }
          doubt(a, m, x, k.kind === "volto" ? FACE_CLASH : CLASH, k.a);
          if (y) doubt(a, m, y, FACE_CLASH, k.b);
          game.out.toast(a.id, `${A} e ${B} hanno confrontato quello che sanno di ${x.name}`, "warn");
        }
        prune(x);
        touch(a);
      }
    }
  }

  // ---------------------------------------------------------------- un'uscita
  function castOf(a: AgentDoc, x: AliasS, city: string, n: number): string[] {
    const l = RESIDENTS.filter((r) => !people.jailed(r) && people.townOf(r).city === city && people.slotNow(r).act !== "dorme");
    const all = l.length >= n ? l : RESIDENTS.filter((r) => !people.jailed(r) && people.townOf(r).city === city);
    // e poi chi è di passaggio: qualche faccia da un'altra città c'è sempre
    const away = shuffled(RESIDENTS.filter((r) => !people.jailed(r) && people.townOf(r).city !== city), Math.random).slice(0, 7);
    const pool = [...all, ...away], far = new Set(away.map((r) => r.id));
    const near = new Set(Object.keys(x.mem).flatMap((id) => people.tiesNow(id).map((t) => t.id)));
    // le amicizie di chi ti conosce già arrivano per prime: è così che girano le voci
    const score = (r: Resident) => Math.random() + (near.has(r.id) ? 0.55 : 0) + (x.mem[r.id] ? 0.15 : 0) - (far.has(r.id) ? 0.2 : 0);
    return pool.map((r) => ({ r, s: score(r) })).sort((p, q) => q.s - p.s).slice(0, n).map((q) => q.r.id);
  }
  /** Con che nome ti conosce già? Il tuo, o quello di un'altra identità. */
  function otherName(a: AgentDoc, m: Me, x: AliasS, pid: string): { id: string; name: string; k: number } | null {
    const y = m.list.filter((q) => q !== x && q.mem[pid]).sort((p, q) => alike(x.guise, q.guise) - alike(x.guise, p.guise))[0];
    if (y) return { id: y.id, name: y.name, k: alike(x.guise, y.guise) };
    return people.met(a, pid) ? { id: "", name: a.handle, k: x.guise.trick === "nudo" ? 0.8 : 0.35 } : null;
  }
  function makeBeat(a: AgentDoc, m: Me, x: AliasS, s: Omit<Scene, "beat">): Beat {
    const pid = s.cast[s.i % s.cast.length]!;
    const o = s.dodged ? null : otherName(a, m, x, pid);
    if (o && Math.random() < 0.25 + o.k * 0.7) return { kind: "doppio", pid, topic: null, text: fill(pick(DOUBLE_ASK), { n: o.name }), opts: DOUBLE_OPTS.map((q) => ({ id: q.id, text: q.text, out: false })), right: null, fresh: false, other: o.id };
    const ev = s.invite ? eventById.get(m.day.invites.find((q) => q.id === s.invite)!.ev)! : null;
    const z = Math.random();
    if (z < (ev?.need ? 0.42 : 0.2)) {
      const l = QUIZ[x.job].map((q, i) => ({ q, id: `${x.job}${i}` })).filter((q) => !s.quiz.includes(q.id));
      if (l.length) { const c = pick(l); s.quiz.push(c.id); const opts = shuffled(c.q.a.map((text, i) => ({ id: `q${i}`, text })), Math.random); return { kind: "mestiere", pid, topic: null, text: `«${c.q.q}»`, ...relabel(opts, "q0"), fresh: false, other: null }; }
    }
    if (z > 0.82) { const g = pick(GESTI[s.place]); return { kind: "gesto", pid, topic: null, text: g.t, opts: g.o.map(([h, text]) => ({ id: h, text, out: false })), right: null, fresh: false, other: null }; }
    const free = TOPIC_IDS.filter((t) => !s.asked.includes(t));
    const known = free.filter((t) => x.facts[t] !== undefined), blankT = free.filter((t) => x.facts[t] === undefined);
    const topic = pick(blankT.length && (!known.length || Math.random() < 0.3) ? blankT : known.length ? known : TOPIC_IDS);
    s.asked.push(topic);
    const right = x.facts[topic];
    const four = (m.day.invites.find((q) => q.id === s.invite)?.grade ?? 1) >= 2 ? 4 : 3;
    const others = shuffled(Array.from({ length: OPTS }, (_, i) => i).filter((i) => i !== right), Math.random);
    const list = right === undefined ? others.slice(0, 3) : [right, ...others.slice(0, four - 1)];
    return { kind: "fatto", pid, topic, text: `«${pick(FACTS[topic].ask)}»`, ...relabel(shuffled(list.map((i) => ({ id: `q${i}`, text: `«${FACTS[topic].opts[i]![1]}»` })), Math.random), right === undefined ? null : `q${right}`), fresh: right === undefined, other: null };
  }
  /** I numeri delle risposte non devono tradire quella giusta: escono come a, b, c. */
  const relabel = (l: { id: string; text: string }[], right: string | null) => ({ opts: l.map((q, i) => ({ id: "abcde"[i]!, text: q.text, out: false })), right: right === null ? null : "abcde"[l.findIndex((q) => q.id === right)]! });
  function begin(a: AgentDoc, m: Me, x: AliasS, place: PlaceId, inv: Invite | null): R {
    const n = inv ? inv.grade + 2 : 3;
    const base = { alias: x.id, place, invite: inv?.id ?? null, i: 0, n, good: 0, bad: 0, note: false, cast: castOf(a, x, cityOf(a), n), asked: [], quiz: [], wrong: [], dodged: false, log: [], seed: Math.floor(Math.random() * 1e9) } as Omit<Scene, "beat">;
    m.day.used += 1;
    m.end = null;
    m.worn = x.id;
    m.scene = { ...base, beat: makeBeat(a, m, x, base) };
    x.outs += 1; m.book.outs += 1;
    stat(a, "out"); stat(a, `place:${place}`); stat(a, `trick:${x.guise.trick}`); stat(a, `suit:${x.guise.outfit}`); stat(a, `job:${x.job}`);
    stat(a, `volto:${x.guise.volto}`);
    return reply(a);
  }
  function answer(a: AgentDoc, m: Me, id: string): R {
    const s = m.scene!, b = s.beat, x = byId(m, s.alias)!;
    const o = b.opts.find((q) => q.id === id);
    if (!o || o.out) return { ok: false, error: "scegli una risposta" };
    const r = res(b.pid), book = m.book;
    let tone: "ok" | "no" | "info" = "ok", says = "";
    s.log.push({ who: r.name, text: b.text, tone: "info" }, { who: x.name, text: o.text, tone: "info" });
    const miss = (n: number) => { s.bad += 1; tone = "no"; doubt(a, m, x, n, b.pid); };
    if (b.kind === "fatto") {
      const t = b.topic!;
      const opt = FACTS[t].opts.findIndex((q) => `«${q[1]}»` === o.text);
      const bt = (book.byTopic[t] ??= [0, 0]); bt[0] += 1;
      if (b.fresh) { x.facts[t] = opt; s.good += 1; book.improv += 1; bt[1] += 1; stat(a, "improv"); says = pick(FACT_NEW); peak(a, "full", Object.keys(x.facts).length); }
      else if (id === b.right) { s.good += 1; book.right += 1; bt[1] += 1; x.solid = clamp(x.solid + 2, 0, 100); stat(a, "right"); says = pick(FACT_OK); }
      else { miss(7); book.wrong += 1; stat(a, "wrong"); s.wrong.push(`${TOPICS[t]}: ${factText(t, x.facts[t]!)}`); says = pick(FACT_NO); }
      remember(m, x, b.pid, t, opt);
    } else if (b.kind === "mestiere") {
      if (id === b.right) { s.good += 1; book.quiz += 1; x.solid = clamp(x.solid + 2, 0, 100); stat(a, "quiz"); says = pick(QUIZ_OK); } else { miss(9); stat(a, "quizno"); says = pick(QUIZ_NO); s.wrong.push(`Il mestiere: ${JOBS[x.job].label}`); }
      remember(m, x, b.pid, null);
    } else if (b.kind === "gesto") {
      if (r.temper.best.includes(id as "ascolta")) { s.good += 1; stat(a, "charm"); says = pick(GESTO_OK); if (people.met(a, r.id)) people.learned(a, r.id); }
      else if (r.temper.bad === id) { miss(4); says = pick(GESTO_NO); } else { s.good += 1; tone = "info"; says = pick(GESTO_MEH); }
      remember(m, x, b.pid, null);
    } else {
      s.dodged = true;
      const y = b.other ? byId(m, b.other) : null, nm = y?.name ?? a.handle, tr = people.trust(a, r.id);
      const k = y ? alike(x.guise, y.guise) : x.guise.trick === "nudo" ? 0.8 : 0.35;
      const p = id === "sbaglio" ? 0.95 - k * 0.75 : id === "parente" ? 0.4 + x.solid * 0.003 + (y && x.facts.famiglia === 2 ? 0.35 : x.facts.famiglia === 2 ? 0.25 : 0) : clamp(tr / 60, 0.05, 0.95);
      const ok = roll(a) < p;
      says = fill(DOUBLE_SAY[id as "sbaglio"][ok ? "ok" : "no"], { n: nm });
      if (ok) { s.good += 1; book.dodge += 1; stat(a, "dodge"); stat(a, id === "sbaglio" ? "mistake" : id === "parente" ? "cousin" : "truth"); if (id === "verita") people.addTrust(a, r.id, 4); }
      else { miss(id === "verita" ? 20 : 15); if (y) doubt(a, m, y, 10, r.id); }
      remember(m, x, b.pid, null);
    }
    s.log.push({ who: "", text: says, tone });
    s.i += 1;
    if (x.burning) return finish(a, m, s, x);
    if (s.i >= s.n) return finish(a, m, s, x);
    s.beat = makeBeat(a, m, x, s);
    return reply(a, says, [], s.log.at(-1)!.tone === "no");
  }
  const cash = (a: AgentDoc, m: Me, n: number) => { a.credits += n; m.book.earned += n; game.bump(a, "earned", n); stat(a, "pay", n); return `+${fmtCr(n)}`; };
  function finish(a: AgentDoc, m: Me, s: Scene, x: AliasS): R {
    const inv = s.invite ? m.day.invites.find((q) => q.id === s.invite) ?? null : null;
    const ev = inv ? eventById.get(inv.ev)! : null;
    const stars = x.burning ? 0 : starsFor(s.good, s.n);
    const gains: string[] = [];
    const xp = Math.round((6 + stars * 7) * (inv ? 1 + inv.grade * 0.35 : 1));
    a.xp += xp; gains.push(`+${xp} XP`);
    const up = Math.min(100 - x.solid, stars * 2 + (inv ? inv.grade : 0) * Number(stars > 0));
    x.solid += up;
    if (up) gains.push(`solidità +${up}`);
    peak(a, "solid", x.solid);
    const bp = (m.book.byPlace[s.place] ??= [0, 0]); bp[0] += 1;
    if (stars === 3) { bp[1] += 1; m.book.perfect += 1; stat(a, "perfect"); if (!s.note) stat(a, "bare"); }
    if (inv && ev) {
      inv.done = stars;
      if (stars) gains.push(cash(a, m, Math.round((inv.pay * [0, 0.45, 0.8, 1][stars]!) / 5) * 5));
      stat(a, "invite"); if (inv.grade === 3 && stars >= 2) stat(a, "hard"); if (ev.need && stars === 3) stat(a, "expert");
      if (!m.book.events.includes(ev.id)) m.book.events.push(ev.id), stat(a, "event");
    } else if (stars) {
      const g = PLACES[s.place].gift;
      if (g === "voci") gains.push(`una voce: ${people.secret(a)}`);
      if (g === "crediti") gains.push(cash(a, m, 30 + stars * 25));
      if (g === "fiducia") { const l = s.cast.filter((id) => people.met(a, id)); for (const id of l) people.addTrust(a, id, stars + 1); const id = l.length ? null : s.cast[0]!; if (id) people.meet(a, id, 4), gains.push(`${res(id).name}: adesso vi conoscete`); else gains.push(l.length === 1 ? `${res(l[0]!).name}: fiducia +${stars + 1}` : `fiducia +${stars + 1} con ${l.length} persone`); }
      if (g === "calma") (a.heat = Math.max(0, a.heat - 2 - stars * 2)), gains.push(`calore −${2 + stars * 2}`);
      if (g === "xp") (a.xp += stars * 8), gains.push(`+${stars * 8} XP`);
      if (g === "solido") (x.solid = clamp(x.solid + stars * 2, 0, 100)), gains.push(`solidità +${stars * 2}`), peak(a, "solid", x.solid);
      if (g === "prove" && x.doubt) (x.doubt = Math.max(0, x.doubt - 5 - stars * 3)), gains.push(`sospetti −${5 + stars * 3}`);
      if (g === "nomi") { const l = RESIDENTS.filter((r) => people.townOf(r).city === cityOf(a) && !people.met(a, r.id) && !s.cast.includes(r.id)); for (const r of shuffled(l, Math.random).slice(0, stars > 2 ? 2 : 1)) people.meet(a, r.id, 6), gains.push(`${r.name}: una conoscenza nuova`); }
    }
    peak(a, "known", Object.keys(x.mem).length);
    const place = PLACES[s.place].label;
    line(m, `${x.name}, ${ev?.title ?? place}: ${s.good} su ${s.n}`, stars >= 2 ? "ok" : stars ? "info" : "no");
    m.end = { title: ev?.title ?? place, stars, text: x.burning ? fill(BURN_SAY[1]!, { w: res(x.burning.pid).name, n: x.name }) : pick(ENDS[stars]!), gains, good: s.good, n: s.n, place: s.place, name: x.name, face: faceOf(x.guise.volto, x.guise.trick), guise: x.guise, cast: [...new Set(s.cast)].map(who), seed: s.seed, bad: [...new Set(s.wrong)] };
    m.scene = null;
    return reply(a);
  }

  // ---------------------------------------------------------------- quello che si vede
  function draftOf(a: AgentDoc, m: Me): Draft {
    const r = dice(hash(`${a.id}:${m.draft}`));
    const last = shuffled(LAST, r);
    return { names: shuffled(FIRST, r).slice(0, 6).map((n, i) => `${n} ${last[i]}`), facts: shuffled(TOPIC_IDS, r).slice(0, START_FACTS).map((t) => ({ topic: t, opts: FACTS[t].opts.map((q) => q[0]) })), habits: shuffled(HABIT_IDS, r).slice(0, 4).map((id) => ({ id, text: HABITS[id].text })) };
  }
  function riskView(m: Me, x: AliasS, k: RiskS): Risk {
    const y = k.other ? byId(m, k.other) : null;
    const tell = (pid: string) => (k.topic ? factText(k.topic, x.mem[pid]!.f[k.topic]!) : "");
    return {
      id: k.id, kind: k.kind === "volto" ? "volto" : "storia", a: who(k.a), b: who(k.b), topic: k.topic, due: k.due, text: k.topic ? `per ${res(k.a).name}: ${tell(k.a)} · per ${res(k.b).name}: ${tell(k.b)}` : `la stessa faccia, ma ${res(k.b).name} la conosce come ${y?.name ?? "un'altra persona"}`,
      fix: (k.topic ? [k.a, k.b].filter((p) => x.mem[p]!.f[k.topic!] !== x.facts[k.topic!]) : [k.a]).map((pid) => ({ pid, name: res(pid).name })),
    };
  }
  function aliasView(a: AgentDoc, m: Me, x: AliasS): AliasView {
    const next = DOCS[x.docs + 1];
    return {
      id: x.id, name: x.name, job: x.job, face: faceOf(x.guise.volto, x.guise.trick), guise: x.guise, outfits: m.outfits, docs: x.docs, solid: Math.round(x.solid), doubt: Math.round(x.doubt), born: x.born, worn: m.worn === x.id,
      facts: Object.fromEntries(TOPIC_IDS.map((t) => [t, x.facts[t] === undefined ? null : factText(t, x.facts[t]!)])) as AliasView["facts"], habit: x.habit, habitText: HABITS[x.habit].text, habitDone: x.habitDay === today(), run: x.run, outs: x.outs,
      risks: x.risks.filter((k) => k.kind !== "bene").sort((p, q) => p.due - q.due).map((k) => riskView(m, x, k)),
      known: Object.entries(x.mem).sort((p, q) => q[1].at - p[1].at).map(([pid, e]) => ({ who: who(pid), at: e.at, facts: TOPIC_IDS.filter((t) => e.f[t] !== undefined).map((t) => ({ topic: t, text: factText(t, e.f[t]!), ok: e.f[t] === x.facts[t] })) })),
      burning: x.burning ? { who: who(x.burning.pid), text: fill(BURN_SAY[hash(x.id) % BURN_SAY.length]!, { w: res(x.burning.pid).name, n: x.name }), opts: burnOpts(a, x) } : null,
      next: next ? { cost: next.cost, label: next.label } : null,
    };
  }
  const odds = (a: AgentDoc, x: AliasS, id: BurnId) => (id === "sparisci" ? 1 : id === "confessa" ? clamp(0.25 + people.trust(a, x.burning!.pid) / 80, 0.1, 0.95) : clamp(0.25 + x.docs * 0.08 + (x.facts.famiglia === 2 ? 0.3 : 0), 0, 0.9));
  const burnOpts = (a: AgentDoc, x: AliasS) => (["sparisci", "confessa", "gemello"] as const).map((id) => ({ id, label: { sparisci: "Fai le valigie", confessa: "Racconta la verità", gemello: "«Siamo gemelli»" }[id], note: id === "sparisci" ? "quel nome finisce qui, e nessuno ti cerca" : `riesce ${Math.round(odds(a, x, id) * 100)} volte su 100, altrimenti calore`, why: null }));
  function sceneView(m: Me): SceneView | null {
    const s = m.scene;
    if (!s) return null;
    const x = byId(m, s.alias)!, ev = s.invite ? eventById.get(m.day.invites.find((q) => q.id === s.invite)?.ev ?? "") : null, r = res(s.beat.pid);
    return { alias: x.id, name: x.name, face: faceOf(x.guise.volto, x.guise.trick), guise: x.guise, job: x.job, place: s.place, invite: s.invite, title: ev?.title ?? PLACES[s.place].label, text: ev?.text ?? WALK[s.place], i: s.i, n: s.n, good: s.good, bad: s.bad, note: s.note, beat: { kind: s.beat.kind, who: who(s.beat.pid), hint: r.temper.label, text: s.beat.text, opts: s.beat.opts, fresh: s.beat.fresh }, cast: [...new Set(s.cast)].map(who), log: s.log.slice(-9), seed: s.seed };
  }
  function doubleView(m: Me): AliasView2["double"] {
    const d = m.day.double, c = doubleCase(d.seed, d.size);
    return { id: String(d.seed), name: c.name, face: { id: c.who[c.who.length - 1]!, sex: res(c.who[c.who.length - 1]!).sex }, says: c.says.map((text, i) => ({ who: who(c.who[i]!), text })), done: d.done ? { right: d.done.right, pick: d.done.pick, pair: c.pair, topic: c.topic } : null, choose: d.choose };
  }
  function view(a: AgentDoc): AliasView2 {
    const m = meOf(a);
    const city = cityOf(a), t = townByName.get(city)!;
    const live = Boolean(m.scene);
    // mentre sei fuori il fascicolo resta a casa: niente fatti, niente ricordi
    const list = m.list.map((x) => aliasView(a, m, x)).map((x) => (live ? { ...x, facts: Object.fromEntries(TOPIC_IDS.map((k) => [k, null])) as AliasView["facts"], known: [], risks: [] } : x));
    return {
      now: now(), city, hour: people.hourAt(t.x), sky: people.skyNow(t), steps: left(m), max: STEPS, credits: a.credits, volto: m.volto, list, worn: m.worn, tricks: m.tricks, outfits: m.outfits,
      invites: m.day.invites.map((q) => { const e = eventById.get(q.ev)!; return { id: q.id, place: e.place, title: e.title, text: e.text, grade: q.grade, pay: q.pay, job: e.need ?? null, done: q.done }; }),
      double: doubleView(m), scene: sceneView(m), end: m.end, draft: draftOf(a, m), book: m.book, known: new Set(m.list.flatMap((x) => Object.keys(x.mem))).size, notes: m.notes,
    };
  }
  const reply = (a: AgentDoc, says = "", gains: string[] = [], bad = false): R => { touch(a); return { ok: true, data: { says, gains, bad, view: view(a) } satisfies AliasReply }; };

  // ---------------------------------------------------------------- i comandi
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const no = (error: string): R => ({ ok: false, error });
    const cmd = String(p.cmd ?? "view");
    settle(a, m);
    if (p.dev !== undefined && dev()) return devAct(a, m, p);
    if (cmd === "view") return { ok: true, data: { says: "", gains: [], bad: false, view: view(a) } satisfies AliasReply };
    if (cmd === "close") { m.end = null; return reply(a); }
    if (cmd === "answer") return m.scene ? answer(a, m, String(p.opt ?? "")) : no("non c'è nessuno davanti a te");
    if (cmd === "note") {
      const s = m.scene;
      if (!s) return no("serve solo quando ti fanno una domanda");
      if (s.note) return no("il foglietto è già sudato: non si legge più");
      if (m.notes < 1) return no("non hai foglietti nella manica");
      if (!s.beat.right) return no("su questo il foglietto non dice niente");
      const l = shuffled(s.beat.opts.filter((o) => o.id !== s.beat.right), Math.random).slice(0, Math.max(1, s.beat.opts.length - 2));
      for (const o of l) o.out = true;
      s.note = true; m.notes -= 1; stat(a, "note");
      return reply(a, "Una sbirciata nella manica, e fai finta di guardare l'ora.");
    }
    if (cmd === "leave") {
      const s = m.scene;
      if (!s) return no("non sei fuori con nessuno");
      const x = byId(m, s.alias)!;
      doubt(a, m, x, 6, s.beat.pid);
      const inv = m.day.invites.find((q) => q.id === s.invite); if (inv) inv.done = 0;
      m.scene = null;
      stat(a, "leave");
      return reply(a, "Un cenno, una scusa, e sei già in strada. Qualcuno se ne ricorderà.", [], true);
    }
    if (m.scene) return no("prima finisci l'uscita");
    if (cmd === "double") {
      const d = m.day.double;
      if (d.done) return no("per oggi hai già deciso");
      const l = (Array.isArray(p.pick) ? p.pick : []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < d.size);
      if (l.length !== 2 || l[0] === l[1]) return no("servono due racconti");
      const c = doubleCase(d.seed, d.size);
      const right = c.pair.every((n) => l.includes(n));
      const b = m.book;
      d.done = { pick: [l[0]!, l[1]!].sort((q, z) => q - z) as [number, number], right }; d.choose = right;
      b.doubles += 1; b.doubleRun = right ? b.doubleRun + 1 : 0; b.bestDouble = Math.max(b.bestDouble, b.doubleRun);
      stat(a, "double");
      if (!right) return reply(a, pick(DOUBLE_LOSE), [], true);
      b.doublesOk += 1; a.xp += 16 + d.size;
      stat(a, "doubleok"); peak(a, "doublerun", b.doubleRun);
      return reply(a, pick(DOUBLE_WIN), [`+${16 + d.size} XP`]);
    }
    if (cmd === "tell") {
      const d = m.day.double;
      if (!d.choose) return no("non c'è niente da decidere");
      const c = doubleCase(d.seed, d.size);
      if (p.how === "avvisa") { d.choose = false; a.ethics = clamp(a.ethics + 2, -100, 100); a.heat = Math.max(0, a.heat - 5); stat(a, "warn"); return reply(a, `Un biglietto sotto la porta di ${c.name}: «Cambia una delle due storie». Il giorno dopo, un ringraziamento senza firma.`, ["calore −5"]); }
      if (p.how === "segnala") { d.choose = false; a.ethics = clamp(a.ethics + (a.faction === "blue" ? 2 : -3), -100, 100); stat(a, "tell"); const cr = a.faction === "blue" ? 170 : 130; return reply(a, `Due righe a chi cercava ${c.name}. Pagano in contanti, e non salutano.`, [cash(a, m, cr)]); }
      return no("avvisa o segnala?");
    }
    if (cmd === "notes") {
      if (m.notes >= 3) return no("tre foglietti bastano: la manica è piccola");
      if (a.credits < NOTE_COST) return no(`servono ${fmtCr(NOTE_COST)}`);
      a.credits -= NOTE_COST; m.notes += 1;
      return reply(a, "Scritto minuscolo, piegato in quattro.");
    }
    if (cmd === "volto") {
      const n = Number(p.n);
      if (!Number.isInteger(n) || n < 0 || n >= VOLTI) return no("questa faccia non esiste");
      if (m.list.length) return no("finché hai un'identità, la faccia sotto è quella");
      m.volto = n;
      return reply(a);
    }
    if (cmd === "buy") {
      const t = has(TRICKS, p.id) ? { l: m.tricks as string[], c: TRICKS[p.id].cost } : has(OUTFITS, p.id) ? { l: m.outfits as string[], c: OUTFITS[p.id].cost } : null;
      if (!t) return no("non è in vendita");
      if (t.l.includes(String(p.id))) return no("ce l'hai già");
      if (a.credits < t.c) return no(`servono ${fmtCr(t.c)}`);
      a.credits -= t.c; t.l.push(String(p.id)); stat(a, "wardrobe");
      return reply(a, "Appeso nell'armadio. Le grucce cominciano a mancare.");
    }
    if (cmd === "reroll") { m.draft = hash(`${m.draft}:${a.id}`); return reply(a); }
    if (cmd === "new") {
      if (m.list.length >= SLOTS) return no("tre vite sono già tante");
      const d = draftOf(a, m);
      const facts = (p.facts ?? {}) as Record<string, unknown>;
      const guise: Guise = { volto: m.volto, trick: p.trick as TrickId, outfit: p.outfit as OutfitId };
      if (!d.names.includes(String(p.name))) return no("scegli un nome");
      if (!has(JOBS, p.job)) return no("scegli un mestiere");
      if (!m.tricks.includes(guise.trick) || !m.outfits.includes(guise.outfit)) return no("non è nel tuo armadio");
      const habit = d.habits.find((h) => h.id === p.habit)?.id;
      if (!habit) return no("scegli un'abitudine");
      const f: FactsS = {};
      for (const q of d.facts) { const n = Number(facts[q.topic]); if (facts[q.topic] === undefined || !Number.isInteger(n) || n < 0 || n >= OPTS) return no("la storia ha ancora un buco"); f[q.topic] = n; }
      const cost = m.book.born ? NEW_COST : 0;
      if (a.credits < cost) return no(`servono ${fmtCr(cost)}`);
      a.credits -= cost;
      const x: AliasS = { id: `i${now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name: String(p.name), job: p.job, guise, docs: 0, solid: 12, doubt: 0, born: now(), facts: f, habit, habitDay: 0, run: 0, outs: 0, mem: {}, risks: [], burning: null };
      m.list.push(x); m.worn = x.id; m.book.born += 1; m.draft = hash(`${m.draft}:nuovo`);
      stat(a, "new"); peak(a, "trio", m.list.length);
      line(m, `${x.name}, ${JOBS[x.job].label}: nasce oggi, con vent'anni di ricordi`, "ok");
      return reply(a, `Da oggi esiste ${x.name}. Rileggi il fascicolo: quando sei fuori, resta a casa.`);
    }
    if (cmd === "wear") {
      if (p.id === null) { m.worn = null; return reply(a, "Il tuo nome, la tua giacca. Quasi scomodi."); }
      const x = byId(m, p.id);
      if (!x) return no("questa identità non c'è più");
      if (x.burning) return no("quel nome scotta: prima decidi che cosa farne");
      m.worn = x.id;
      return reply(a, `Allo specchio c'è ${x.name}.`);
    }
    const x = byId(m, p.id);
    if (!x) return no("questa identità non c'è più");
    if (cmd === "burn") {
      if (!x.burning) return no("non ce n'è bisogno");
      const how = (["sparisci", "confessa", "gemello"] as const).find((k) => k === p.how);
      if (!how) return no("decidi che cosa fare");
      const wid = x.burning.pid, wn = res(wid).name, ok = roll(a) < odds(a, x, how);
      const text = fill(BURN_END[how][ok ? "ok" : "no"], { w: wn, n: x.name });
      if (ok && how !== "sparisci") {
        x.burning = null; x.doubt = 30; x.risks = []; m.book.saved += 1;
        stat(a, how === "confessa" ? "confess" : "twin");
        if (how === "confessa") people.meet(a, wid, 8);
        line(m, `${x.name}: salva per un soffio`, "ok");
        return reply(a, text, ["sospetti: 30"]);
      }
      m.book.burnt += 1; stat(a, "burn");
      grave(a, m, x, how === "sparisci" ? "andata via" : "bruciata");
      if (!ok) game.addHeat(a, how === "confessa" ? 12 : 8, "un'identità scoperta");
      return reply(a, text, ok ? [] : [`calore +${how === "confessa" ? 12 : 8}`], !ok);
    }
    if (x.burning) return no("quel nome scotta: prima decidi che cosa farne");
    if (cmd === "habit") {
      const d = today();
      if (x.habitDay === d) return no("per oggi l'hai già fatto");
      x.run = x.habitDay === d - 1 ? x.run + 1 : 1;
      x.habitDay = d;
      const up = Math.min(100 - x.solid, HABIT_GAIN + Math.min(4, Math.floor(x.run / 3)));
      x.solid += up;
      const b = m.book; b.habits += 1; b.bestRun = Math.max(b.bestRun, x.run);
      stat(a, "habit"); stat(a, `rito:${x.habit}`); peak(a, "habitrun", x.run); peak(a, "solid", x.solid);
      return reply(a, pick(HABITS[x.habit].done), [`solidità +${Math.round(up)}`]);
    }
    if (cmd === "docs") {
      const n = DOCS[x.docs + 1];
      if (!n) return no("più di così, esisti davvero");
      if (a.credits < n.cost) return no(`servono ${fmtCr(n.cost)}`);
      a.credits -= n.cost; x.docs += 1; x.solid = clamp(x.solid + 6, 0, 100);
      stat(a, "docs"); if (x.docs === 3) stat(a, "life"); peak(a, "solid", x.solid);
      return reply(a, n.note, ["solidità +6"]);
    }
    if (cmd === "guise") {
      const g: Guise = { ...x.guise, trick: (p.trick as TrickId) ?? x.guise.trick, outfit: (p.outfit as OutfitId) ?? x.guise.outfit };
      if (!m.tricks.includes(g.trick) || !m.outfits.includes(g.outfit)) return no("non è nel tuo armadio");
      const other = g.trick !== x.guise.trick;
      x.guise = g;
      if (other) x.solid = clamp(x.solid - 5, 0, 100);
      return reply(a, other ? "Una faccia un po' diversa: chi ti conosceva ci mette un attimo in più." : "Ti sta bene. Si abbina perfino al nome.", other ? ["solidità −5"] : []);
    }
    if (cmd === "retire") { line(m, `${x.name}: ha cambiato città, dicono`, "info"); stat(a, "retire"); grave(a, m, x, "a riposo"); return reply(a, `${x.name} parte con una valigia leggera. Il fascicolo finisce in fondo al cassetto.`); }
    if (cmd === "fix") {
      const k = x.risks.find((q) => q.id === p.risk);
      if (!k || k.kind === "bene") return no("non c'è più niente da sistemare");
      const pid = [k.a, k.b].find((q) => q === p.pid);
      if (!pid || (k.topic && x.mem[pid]!.f[k.topic] === x.facts[k.topic])) return no("quella persona ha già la versione giusta");
      if (left(m) < 1) return no("per oggi basta uscire: riprova domani");
      m.day.used += 1; m.book.fixed += 1; stat(a, "fix");
      if (k.topic) (x.mem[pid]!.f[k.topic] = x.facts[k.topic]!), prune(x), scan(m, x, pid); else x.risks = x.risks.filter((q) => q !== k);
      return reply(a, pick(FIX_SAY));
    }
    if (cmd === "out" || cmd === "invite") {
      if (left(m) < 1) return no("per oggi basta uscire: riprova domani");
      if (cmd === "out") return has(PLACES, p.place) ? begin(a, m, x, p.place, null) : no("dove vuoi andare?");
      const inv = m.day.invites.find((q) => q.id === p.invite);
      if (!inv || inv.done !== null) return no("quell'invito è già scaduto");
      const e = eventById.get(inv.ev)!;
      if (e.need && e.need !== x.job) return no(`aspettano qualcuno di questo mestiere: ${JOBS[e.need].label}`);
      return begin(a, m, x, e.place, inv);
    }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- fuori di qui
  game.alias = {
    /** In una sede, di giorno: c'è un'identità che qui passa inosservata? */
    cover(a, kind) { const x = worn(state.me[a.id]); return x && !x.burning && JOBS[x.job].kinds.includes(kind) ? { name: x.name, mul: coverMul(x.solid, x.docs) } : null; },
    /** Com'è finita la visita. true: la colpa resta a quel nome, e non a te. */
    left(a, name, how) {
      const m = state.me[a.id], x = m?.list.find((q) => q.name === name);
      if (!m || !x) return false;
      const pid = Object.keys(x.mem)[0] ?? RESIDENTS[hash(x.id) % RESIDENTS.length]!.id;
      if (how === "fuori") { m.book.cover += 1; stat(a, "cover"); x.solid = clamp(x.solid + 2, 0, 100); touch(a); return false; }
      if (how === "scortato") { doubt(a, m, x, 14, pid); touch(a); return false; }
      const takes = x.solid >= 30;
      if (takes) m.book.blame += 1, stat(a, "blame");
      doubt(a, m, x, 400, pid);
      touch(a);
      return takes;
    },
    voice(a, mask) { const x = worn(state.me[a.id]); return x && !x.burning && (JOBS[x.job].masks as string[]).includes(mask) ? { name: x.name, ...voiceGain(x.solid) } : null; },
    called(a, pid, ok) { const m = state.me[a.id], x = worn(m); if (!m || !x) return; if (ok) (m.book.voice += 1), stat(a, "voice"); else doubt(a, m, x, 18, pid); touch(a); },
    border(a) { const x = worn(state.me[a.id]); return x && !x.burning ? { name: x.name, mul: borderMul(x.solid, x.docs) } : null; },
    crossed(a, ok) { const m = state.me[a.id], x = worn(m); if (!m || !x) return; if (ok) (m.book.border += 1), stat(a, "border"), (x.solid = clamp(x.solid + 2, 0, 100)); else doubt(a, m, x, 40, Object.keys(x.mem)[0] ?? RESIDENTS[hash(x.id) % RESIDENTS.length]!.id); touch(a); },
  };
  game.onPulse.push(() => { for (const [id, m] of Object.entries(state.me)) { const a = game.agents.get(id); if (a && m.list.length) settle(a, m); } });
  game.aliasPulse = (a): AliasPulse => {
    const m = state.me[a.id];
    if (!m || (!m.list.length && !m.scene)) return null;
    return { live: Boolean(m.scene), burning: m.list.some((x) => x.burning), risk: m.list.some((x) => x.risks.some((k) => k.kind !== "bene" && k.due - now() < 6 * H)), habit: m.list.some((x) => x.habitDay !== today()) };
  };
  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.luck === "number") luck.set(a.id, p.luck);
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (p.fresh) newDay(a, m);
    if (p.due) { for (const x of m.list) for (const k of x.risks) k.due = 0; settle(a, m); }
    if (typeof p.beat === "string" && m.scene) { const x = byId(m, m.scene.alias)!; for (let i = 0; i < 400 && m.scene.beat.kind !== p.beat; i += 1) (m.scene.asked = []), (m.scene.quiz = []), (m.scene.beat = makeBeat(a, m, x, m.scene)); }
    if (typeof p.doubt === "number" && m.list[0]) doubt(a, m, m.list[0], p.doubt, Object.keys(m.list[0].mem)[0] ?? RESIDENTS[0]!.id);
    touch(a);
    return { ok: true, data: { m, pair: doubleCase(m.day.double.seed, m.day.double.size).pair, view: view(a) } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "alias" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("alias", "state", state);
    },
    state, view, settle,
  };
}
