// Il tribunale (regole in shared/court.ts, parole in server/court-text.ts, udienze in server/court-gen.ts). L'arresto resta quello di
// sempre, ma il sequestro è provvisorio: chi si presenta in aula può riavere tutto. Chi non ha guai trova le cause degli abitanti, la
// giuria popolare e la causa celebre della settimana. Quale frase è falsa, e quale atto lo dimostra, non esce mai da qui.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { Resident } from "./crowd-gen.ts";
import type { StoredFile } from "../shared/types.ts";
import { chipSlots, type Item } from "../shared/depth.ts";
import { MAX_HW, fmtCr, rankOf } from "../shared/rules.ts";
import { AIMS, tally } from "../shared/today.ts";
import {
  BACK, DOCKET, JUDGES, JUDGE_IDS, LAWYERS, LAWYER_IDS, LEAN, MOVES, OWN_DAYS, PREP, PREP_IDS, PRESS, SEATS, SERVICE_DAYS, SUITS, SUIT_IDS, TONES, TONE_IDS, TO_WIN, blankCourt, moodOf, starsOf, toneOn,
  type CaseKind, type CaseView, type CourtBook, type CourtPulse, type CourtReply, type CourtView, type DocView, type DutyView, type HearingView, type JudgeId, type JurorView, type LawyerId, type PrepId, type Side, type SuitId, type Tone, type VerdictView, type Who,
} from "../shared/court.ts";
import { dice, dutyCase, fill, shuffled, trial, whyOf, type Trial } from "./court-gen.ts";
import {
  APPEAL, BREAK, CALM, CLEAN, CLOSING, FAMOUS, HONEST, LAWYER_SAY, MISS, MISSED, PLEASAY, PREPSAY, PRESS_LOST, PRESS_WON, ROOM, TALES, TELL, TOPICS, TRUTH_IN, TRUTH_OUT, VERDICT, taleById, topicById,
} from "./court-text.ts";
import { RESIDENTS, hash, residentById } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Seize = { credits: number; files: StoredFile[]; chip: Item | null; cpu: number; modem: number };
type CaseS = {
  id: string; kind: CaseKind; seed: number; side: Side | null; accused: string | null; tale: string | null; crime: string; charges: string[]; city: string; until: number; grade: number; pay: number; judge: JudgeId;
  jury: string[]; pids: string[]; used: number; prep: Record<PrepId, number>; stars: string[]; friends: string[]; /** un testimone non si presenta */ gone: boolean; /** quanto pende già la giuria */ tilt: number; appeal: boolean; guilty: boolean; memo: string | null;
  done: null | "vinta" | "persa" | "accordo";
};
type StandS = { pressed: number[]; broken: number | null; done: null | "crollato" | "congedato"; read: boolean; appealed: boolean };
type Hear = { case: string; lawyer: LawyerId; suit: SuitId; at: number; lean: number[]; calls: number; press: number; stands: StandS[]; out: string[]; stars: string[]; power: boolean; shield: boolean; loud: number; press2: boolean; sees: boolean; wrong: number; hits: number; tones: Tone[]; closing: boolean; says: { who: string; text: string }[] };
type Me = {
  own: (CaseS & { seized: Seize; plea: { back: number; tries: number } | null }) | null; hearing: Hear | null; verdict: VerdictView | null; day: { d: number; docket: CaseS[]; duty: { seed: number; who: string; tale: string; done: null | { said: boolean; right: boolean; why: string } } }; week: { n: number; c: CaseS | null; best: number | null };
  suit: SuitId; suits: SuitId[]; service: { until: number; back: number; seized: Seize; items: { id: string; from: number }[] } | null; framed: string[]; topics: string[]; tales: string[]; book: CourtBook;
};
type State = { me: Record<string, Me> };

const now = () => Date.now();
const DAY = 86400_000;
const today = () => Math.floor(now() / DAY);
const weekN = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const has = <K extends string>(o: Record<K, unknown>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";
const noPrep = () => Object.fromEntries(PREP_IDS.map((k) => [k, 0])) as Record<PrepId, number>;

export function installCourt(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops> }) {
  const people = w.crowd.api;
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("court", "state") ?? {}) };
  let dirty = false;
  const res = (id: string) => residentById.get(id)!;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `tb:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`tb:${k}`] ?? 0; if (n > c) game.bump(a, `tb:${k}`, n - c); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const who = (id: string): Who => { const r = res(id); return { id, name: r.name, face: { id, sex: r.sex }, trade: people.tradeOf(r).label }; };
  const log = (m: Me, title: string, side: Side, won: boolean, votes: number, tone: "ok" | "no" | "info") => { m.book.log = [{ at: now(), title, side, won, votes, tone }, ...m.book.log].slice(0, 40); };
  const homeOf = (a: AgentDoc) => w.shops.home(a).city;
  /** chi vive in una città, e poi tutti gli altri, in un ordine che dipende dal seme */
  const crowdOf = (city: string, seed: number, not: readonly string[]) => {
    const l = shuffled(RESIDENTS.filter((r) => !not.includes(r.id) && !people.jailed(r)), dice(seed));
    return [...l.filter((r) => people.townOf(r).city === city), ...l.filter((r) => people.townOf(r).city !== city)].map((r) => r.id);
  };
  /** Testimoni e giuria: metà dei posti alla città, il resto a chi viene da fuori. */
  function cast(city: string, seed: number, n: number, not: readonly string[]) {
    const l = crowdOf(city, seed, not);
    const pids = l.slice(0, n);
    return { pids, jury: shuffled(l.slice(n, n + SEATS), dice(seed ^ 77)) };
  }
  function build(kind: CaseKind, seed: number, o: { accused: string | null; tale: string | null; crime: string; charges?: string[]; city: string; until: number; grade: number; pay: number; n: number; tilt: number; guilty: boolean }): CaseS {
    return { id: `${kind}-${seed.toString(36)}`, kind, seed, side: kind === "mio" ? "difesa" : null, accused: o.accused, tale: o.tale, crime: o.crime, charges: o.charges ?? [], city: o.city, until: o.until, grade: o.grade, pay: o.pay, judge: JUDGE_IDS[seed % JUDGE_IDS.length]!, ...cast(o.city, seed, o.n, o.accused ? [o.accused] : []), used: 0, prep: noPrep(), stars: [], friends: [], gone: false, tilt: o.tilt, appeal: false, guilty: o.guilty, memo: null, done: null };
  }

  // ---------------------------------------------------------------- il ruolo del giorno
  function docket(a: AgentDoc, d: number): CaseS[] {
    const m = state.me[a.id];
    const until = (d + 1) * DAY;
    const seen = m?.tales ?? [];
    const r = dice(hash(`ruolo:${a.id}:${d}`));
    // prima chi è davvero in custodia, poi le storie del quartiere
    const held = shuffled(RESIDENTS.filter((x) => people.jailed(x)), r).slice(0, 2);
    const tales = shuffled(TALES, r).sort((x, y) => Number(seen.includes(x.id)) - Number(seen.includes(y.id)));
    return Array.from({ length: DOCKET }, (_, i) => {
      const seed = hash(`causa:${a.id}:${d}:${i}`);
      const h = held[i];
      const t = h ? null : tales[i]!;
      const p = h ?? shuffled(RESIDENTS.filter((x) => !people.jailed(x)), r)[0]!;
      const grade = i + 1;
      return build("ruolo", seed, { accused: p.id, tale: t?.id ?? null, crime: t?.crime ?? "un colpo finito male", city: people.townOf(p).city, until, grade, pay: 170 + grade * 90, n: 3, tilt: -17 - grade * 6, guilty: r() < 0.5 });
    });
  }
  function celebre(n: number): CaseS {
    const seed = hash(`celebre:${n}`);
    const t = FAMOUS[n % FAMOUS.length]!;
    const p = RESIDENTS[seed % RESIDENTS.length]!;
    return build("celebre", seed, { accused: p.id, tale: t.id, crime: t.crime, city: p.city, until: ((n + 1) * 7 - 3) * DAY, grade: 3, pay: 640, n: 4, tilt: -52, guilty: n % 2 === 0 });
  }
  const blank = (): Me => ({ own: null, hearing: null, verdict: null, day: { d: 0, docket: [], duty: { seed: 0, who: "", tale: "", done: null } }, week: { n: 0, c: null, best: null }, suit: "solito", suits: ["solito"], service: null, framed: [], topics: [], tales: [], book: blankCourt() });
  function newDay(a: AgentDoc, m: Me) {
    const d = today();
    // la causa che si sta discutendo resta in piedi anche se passa la mezzanotte
    const live = m.day.docket.filter((c) => m.hearing?.case === c.id);
    const seed = hash(`giurato:${a.id}:${d}`);
    const r = dice(seed);
    m.day = { d, docket: [...live, ...docket(a, d)].slice(0, DOCKET), duty: { seed, who: RESIDENTS[Math.floor(r() * RESIDENTS.length)]!.id, tale: TALES[Math.floor(r() * TALES.length)]!.id, done: null } };
    dirty = true;
  }
  const meOf = (a: AgentDoc): Me => {
    const m = (state.me[a.id] ??= blank());
    if (m.day.d !== today()) newDay(a, m);
    if (m.week.n !== weekN() && !(m.hearing && m.hearing.case === m.week.c?.id)) (m.week = { n: weekN(), c: celebre(weekN()), best: null }), (dirty = true);
    late(a, m);
    return m;
  };
  const caseOf = (m: Me, id: unknown): CaseS | null => (m.own?.id === id ? m.own : (m.day.docket.find((c) => c.id === id) ?? (m.week.c?.id === id ? m.week.c : null)));
  const nameOf = (a: AgentDoc, c: CaseS) => (c.accused ? res(c.accused).name : a.handle);
  const accusedOf = (a: AgentDoc, c: CaseS): Who => (c.accused ? who(c.accused) : { id: "", name: a.handle, face: { id: "", sex: "m" } });
  const titleOf = (a: AgentDoc, c: CaseS) => (c.tale ? taleById.get(c.tale)!.title : `La Corte contro ${nameOf(a, c)}`);
  const textOf = (a: AgentDoc, c: CaseS) => (c.tale ? fill(taleById.get(c.tale)!.text, { who: nameOf(a, c) }) : c.kind === "mio" ? "La Guardia ha portato via quello che ha trovato. È un sequestro provvisorio: decide la Corte." : `La Guardia ha fermato ${nameOf(a, c)}, a ${c.city}. Chi conosce la storia è in corridoio, e aspetta di essere chiamato.`);
  const trialOf = (a: AgentDoc, c: CaseS): Trial => trial(c.seed, { side: c.side ?? "difesa", who: nameOf(a, c), pids: c.pids, grade: c.grade, avoid: [] });
  const standsOf = (a: AgentDoc, c: CaseS) => { const t = trialOf(a, c); return c.gone ? { ...t, stands: t.stands.slice(0, -1) } : t; };

  // ---------------------------------------------------------------- l'arresto, il sequestro, chi non si presenta
  game.onFramed = (a, id) => { const m = meOf(a); m.framed = [...m.framed, id].slice(-20); dirty = true; };
  game.onArrest = (a, x) => {
    const m = meOf(a);
    const old = m.own && !m.own.done ? m.own : null;
    const files = x.files.filter((f) => !f.cargo);
    // due arresti di fila: i procedimenti si riuniscono
    const seized: Seize = { credits: x.credits + (old?.seized.credits ?? 0), files: [...(old?.seized.files ?? []), ...files].slice(-60), chip: x.chip ?? old?.seized.chip ?? null, cpu: x.cpu + (old?.seized.cpu ?? 0), modem: x.modem + (old?.seized.modem ?? 0) };
    const weight = x.charges.reduce((n, c) => n + c.severity, 0);
    const framed = x.charges.length > 0 && x.charges.every((c) => m.framed.includes(c.id));
    if (m.hearing && m.hearing.case === m.own?.id) m.hearing = null;
    m.framed = [];
    const c = build("mio", hash(`mio:${a.id}:${now()}`), { accused: null, tale: null, crime: x.reason, charges: [...(old?.charges ?? []), ...x.charges.map((q) => `${q.text} (${q.where})`)].slice(-8), city: homeOf(a), until: now() + OWN_DAYS * DAY, grade: weight >= 8 ? 3 : weight >= 4 ? 2 : 1, pay: 0, n: weight >= 8 ? 4 : 3, tilt: -15 - Math.min(16, weight * 1.5) - Math.min(8, a.arrests * 2) + (framed ? 10 : 0), guilty: !framed });
    m.own = { ...c, seized, plea: null };
    touch(a);
  };
  function late(a: AgentDoc, m: Me) {
    if (m.own && !m.own.done && now() > m.own.until && m.hearing?.case !== m.own.id) {
      m.own = null;
      log(m, `La Corte contro ${a.handle}`, "difesa", false, 0, "no");
      game.mail(a, "TRIBUNALE DI MERIDIA", "Deciso in tua assenza", "Sette giorni sono passati e in aula non si è visto nessuno. Il sequestro diventa definitivo. Il fascicolo è chiuso.");
      stat(a, "late");
      dirty = true;
    }
    const s = m.service;
    if (s && now() > s.until) { m.service = null; game.mail(a, "TRIBUNALE DI MERIDIA", "Lavori utili scaduti", "Il tempo per i lavori utili è finito. Quello che era sequestrato resta dov'è."); dirty = true; }
    else if (s && served(a, s).every((x) => x.have >= x.n)) {
      m.service = null;
      m.book.served += 1;
      stat(a, "served");
      const gains = giveBack(a, m, s.seized, s.back);
      game.mail(a, "TRIBUNALE DI MERIDIA", "Lavori utili conclusi", `La città ringrazia, a modo suo. Ti viene restituito: ${gains.join(", ") || "un attestato di carta"}.`);
      game.out.toast(a.id, "Lavori utili conclusi: ti restituiscono una parte del sequestro.", "ok");
      dirty = true;
    }
  }
  const done = (a: AgentDoc, keys: string[]) => tally(a.counters, keys.map((k) => [k, 1] as [string, number]));
  const served = (a: AgentDoc, s: NonNullable<Me["service"]>) => s.items.map((x) => { const t = AIMS.find((q) => q.id === x.id)!; return { label: t.label, n: t.n, have: Math.max(0, Math.min(t.n, done(a, t.keys) - x.from)) }; });
  function giveBack(a: AgentDoc, m: Me, s: Seize, part: number): string[] {
    if (part <= 0) return [];
    const out: string[] = [];
    const cr = Math.round(s.credits * part);
    if (cr) (a.credits += cr), (m.book.back += cr), stat(a, "back", cr), out.push(`+${fmtCr(cr)}`);
    const room = Math.max(0, game.storageMax(a) - a.storage.reduce((n, f) => n + f.size, 0));
    let used = 0;
    const files = s.files.filter((f) => !f.expiresAt || f.expiresAt > now()).slice(0, Math.floor(s.files.length * part + 1e-9)).filter((f) => !a.storage.some((x) => x.key === f.key) && (used + f.size <= room ? ((used += f.size), true) : false));
    if (files.length) a.storage.push(...files), out.push(files.length === 1 ? "un file dal tuo archivio" : `${files.length} file dal tuo archivio`);
    if (part >= 0.5) {
      const up = part >= 1 ? { cpu: s.cpu, modem: s.modem } : { cpu: s.cpu, modem: 0 };
      if (up.cpu) (a.hw.cpu = Math.min(MAX_HW, a.hw.cpu + up.cpu)), out.push("la CPU di prima");
      if (up.modem) (a.hw.modem = Math.min(MAX_HW, a.hw.modem + up.modem)), out.push("il modem di prima");
    }
    if (s.chip && part >= 1) {
      if (a.chips.length < chipSlots(rankOf(a.xp, a.faction).index)) a.chips.push(s.chip), out.push(`il chip «${s.chip.name}»`);
      else (a.credits += 400), out.push(`${fmtCr(400)} al posto del chip`);
    }
    touch(a);
    return out;
  }
  const seizeView = (s: Seize) => ({ credits: s.credits, files: s.files.length, chip: s.chip?.name ?? null, hw: [...(s.cpu ? [s.cpu === 1 ? "un livello di CPU" : `${s.cpu} livelli di CPU`] : []), ...(s.modem ? [s.modem === 1 ? "un livello di modem" : `${s.modem} livelli di modem`] : [])] });

  // ---------------------------------------------------------------- l'accordo
  const pleaBase = (m: Me, c: CaseS) => clamp(0.42 + c.tilt / 200 + (m.book.won > 5 ? 0.05 : 0), 0.2, 0.5);
  const pleaOf = (m: Me) => (m.own ? (m.own.plea ??= { back: Math.round(pleaBase(m, m.own) * 100) / 100, tries: 3 }) : null);
  const pleaOdds = (m: Me) => clamp(0.55 + ((m.book.lawyers.a06?.[1] ?? 0) > 0 ? 0.08 : 0) - (3 - (m.own?.plea?.tries ?? 3)) * 0.1, 0.2, 0.75);

  // ---------------------------------------------------------------- quello che si vede di una causa
  function jurors(a: AgentDoc, c: CaseS, h: Hear | null): JurorView[] {
    const all = c.prep.giurati > 0 || Boolean(h?.sees);
    return c.jury.map((id, i) => {
      const known = people.met(a, id);
      const lean = h ? h.lean[i]! : 0;
      return { who: who(id), temper: all || (known && people.tempered(a, id)) ? res(id).temper.id : null, mood: moodOf(lean), lean: h?.sees ? Math.round(lean) : null, known };
    });
  }
  const friendsOf = (a: AgentDoc, c: CaseS) => Object.entries(w.crowd.state.know[a.id] ?? {}).filter(([id, k]) => k.t >= 35 && !c.friends.includes(id) && id !== c.accused && !c.jury.includes(id) && !c.pids.includes(id) && residentById.has(id) && !people.jailed(res(id))).sort((x, y) => y[1].t - x[1].t).slice(0, 8).map(([id]) => who(id));
  function caseView(a: AgentDoc, c: CaseS): CaseView {
    const t = c.prep.elenco ? standsOf(a, c) : null;
    return {
      id: c.id, kind: c.kind, side: c.side, title: titleOf(a, c), text: textOf(a, c), city: c.city, accused: accusedOf(a, c), crime: c.crime, charges: c.charges, until: c.until, grade: c.grade, pay: c.pay, judge: c.judge, moves: MOVES[c.kind] - c.used, movesMax: MOVES[c.kind], prep: c.prep,
      roster: t ? t.stands.map((s) => ({ who: who(s.pid), about: s.claims.filter((x) => x.topic).map((x) => topicById.get(x.topic!)!.title) })) : null,
      jury: jurors(a, c, null), friends: c.side && !c.done && c.prep.amico < PREP.amico.max ? friendsOf(a, c) : [], fakes: c.gone, appeal: c.appeal, done: c.done,
    };
  }
  const docViews = (t: Trial, h: Hear): DocView[] => t.docs.map((d) => ({ id: d.id, kind: d.kind, title: d.title, text: d.text, star: h.stars.includes(d.id), out: h.out.includes(d.id) }));
  function hearingView(a: AgentDoc, m: Me, h: Hear): HearingView | null {
    const c = caseOf(m, h.case);
    if (!c) return null;
    const t = standsOf(a, c);
    const s = t.stands[h.at];
    const q = h.stands[h.at];
    const town = people.townOf(res(c.pids[0]!));
    return {
      id: c.id, kind: c.kind, title: titleOf(a, c), city: c.city, side: c.side!, accused: accusedOf(a, c), judge: c.judge, lawyer: h.lawyer, suit: h.suit, seed: c.seed % 9973, hour: people.hourAt(town.x), sky: people.skyNow(town),
      calls: h.calls, callsMax: JUDGES[c.judge].calls + (c.prep.sonno ? 1 : 0) + (LAWYERS[h.lawyer].calls ?? 0), press: h.press, jury: jurors(a, c, h), votes: h.lean.filter((x) => x >= 0).length, docs: docViews(t, h),
      stand: s && q && !h.closing ? {
        n: h.at + 1, of: t.stands.length, who: who(s.pid), done: q.done, read: q.read ? (s.honest ? "sincero" : "mente") : null, appealed: q.appealed,
        claims: s.claims.map((x, i) => {
          const on = q.pressed.includes(i);
          const line = hash(`${c.seed}:${h.at}:${i}`);
          return { text: x.vague && !on ? x.vague : x.text, pressed: on ? (x.doc ? TELL[line % TELL.length]! : CALM[line % CALM.length]!) : null, nervous: on && Boolean(x.doc), broken: q.broken === i ? whyOf(x.topic!, x.text) : null };
        }),
      } : null,
      power: h.power, shield: h.shield, broken: h.hits,
      spoken: h.tones.length,
      closing: h.closing ? CLOSING.map((l, i) => Object.fromEntries(TONE_IDS.map((k) => [k, l[k][(c.seed >>> (i * 3)) % l[k].length]!])) as Record<Tone, string>) : null,
      says: h.says.slice(-6),
    };
  }
  function dutyView(m: Me): DutyView {
    const d = m.day.duty;
    const t = taleById.get(d.tale)!;
    const k = dutyCase(d.seed, res(d.who).name);
    return { id: `g-${m.day.d}`, title: t.title, text: fill(t.text, { who: res(d.who).name }), who: who(d.who), claims: k.claims, docs: k.docs.map((x) => ({ id: x.id, kind: x.kind, title: x.title, text: x.text, star: false, out: false })), done: d.done };
  }
  function board(a: AgentDoc, m: Me) {
    const n = weekN();
    const you = Object.entries(state.me).filter(([, x]) => x.week.n === n && x.week.best !== null).map(([id, x]) => ({ name: game.agents.get(id)?.handle ?? "?", score: x.week.best!, you: id === a.id }));
    const r = dice(hash(`albo:${n}`));
    const them = shuffled(RESIDENTS.filter((x) => ["pm", "agente", "tribunale", "archivista", "giornalista", "docente"].includes(x.trade.id)), r).slice(0, 6).map((x) => ({ name: x.name, score: 38 + Math.floor(r() * 52), you: false }));
    void m;
    return [...you, ...them].sort((x, y) => y.score - x.score).slice(0, 10);
  }
  function rivals(a: AgentDoc) {
    return Object.entries(state.me).flatMap(([id, x]) => {
      const o = game.agents.get(id);
      const c = x.own;
      if (!o || !c || c.done || id === a.id || o.staff || o.npc || now() > c.until) return [];
      const why = a.faction !== "blue" ? "le memorie d'accusa le firma solo chi sta con i blu" : c.memo && c.memo !== a.id ? "c'è già una memoria depositata" : c.memo === a.id ? "la tua memoria è agli atti" : x.hearing?.case === c.id ? "l'udienza è cominciata" : null;
      return [{ id: c.id, handle: o.handle, charges: c.charges.length, until: c.until, mine: c.memo === a.id, why }];
    }).slice(0, 12);
  }
  function view(a: AgentDoc): CourtView {
    const m = meOf(a);
    const city = homeOf(a);
    const t = people.townOf(RESIDENTS.find((r) => people.townOf(r).city === city) ?? RESIDENTS[0]!);
    const p = m.own && !m.own.done ? pleaOf(m) : null;
    return {
      now: now(), city, hour: people.hourAt(t.x), sky: people.skyNow(t), own: m.own && !m.own.done ? { ...caseView(a, m.own), seized: seizeView(m.own.seized), plea: p && !m.own.appeal ? { back: p.back, tries: p.tries, odds: pleaOdds(m) } : null } : null,
      docket: m.day.docket.map((c) => caseView(a, c)), duty: dutyView(m), week: { n: weekN(), until: ((weekN() + 1) * 7 - 3) * DAY, c: caseView(a, m.week.c!), tried: Boolean(m.week.c!.done), best: m.week.best, board: board(a, m) },
      rivals: rivals(a), hearing: m.hearing ? hearingView(a, m, m.hearing) : null, verdict: m.verdict, service: m.service ? { until: m.service.until, back: m.service.back, items: served(a, m.service) } : null, suit: m.suit, suits: m.suits,
      lawyers: LAWYER_IDS.map((id) => ({ id, ok: m.book.won >= LAWYERS[id].need, wins: m.book.lawyers[id]?.[1] ?? 0 })), topicMax: TOPICS.length, curiousMax: TALES.length + FAMOUS.length, book: m.book,
    };
  }
  const reply = (a: AgentDoc, says = "", gains: string[] = [], bad = false): R => { touch(a); return { ok: true, data: { says, gains, bad, view: view(a) } satisfies CourtReply }; };

  // ---------------------------------------------------------------- in aula
  /** Sposta la giuria: d per tutti, più quello che ognuno pensa del tono. */
  function sway(c: CaseS, h: Hear, d: number, tone: Tone | null = null, o: { like?: number; dislike?: number; flat?: number; calm?: boolean; mul?: number } = {}) {
    let sum = 0;
    c.jury.forEach((id, i) => {
      const k = tone ? toneOn(res(id).temper.id, tone) : 0;
      let x = d + (tone ? (k > 0 ? (o.like ?? LEAN.like) : k < 0 ? (o.calm ? 0 : (o.dislike ?? LEAN.dislike)) : (o.flat ?? LEAN.flat)) : 0);
      x = x * (o.mul ?? 1) + (d ? (Math.random() - 0.5) * 6 : 0);
      h.lean[i] = clamp(h.lean[i]! + x, -60, 70);
      sum += x;
    });
    return sum / c.jury.length;
  }
  const say = (h: Hear, name: string, text: string) => { h.says.push({ who: name, text }); if (h.says.length > 10) h.says.shift(); };
  function begin(a: AgentDoc, m: Me, c: CaseS, lawyer: LawyerId) {
    const t = standsOf(a, c);
    const suit = SUITS[m.suit];
    const h: Hear = {
      case: c.id, lawyer, suit: m.suit, at: 0, calls: JUDGES[c.judge].calls + (c.prep.sonno ? 1 : 0) + (LAWYERS[lawyer].calls ?? 0), press: PRESS + (t.stands.length > 3 ? 2 : 0), stands: t.stands.map(() => ({ pressed: [], broken: null, done: null, read: false, appealed: false })),
      out: [], stars: [...c.stars], power: true, shield: false, loud: 0, press2: false, sees: false, wrong: 0, hits: 0, tones: [], closing: false, says: [],
      lean: c.jury.map((id) => {
        const k = res(id).temper.id;
        return c.tilt + (Math.random() - 0.5) * 12 + c.friends.length * LEAN.friend + (suit.likes.includes(k) ? LEAN.suit : suit.hates.includes(k) ? -LEAN.suit : 0) + clamp(people.trust(a, id) / 8, -6, 8);
      }),
    };
    say(h, LAWYERS[lawyer].name, LAWYER_SAY[lawyer]![0]);
    m.hearing = h;
  }
  function next(a: AgentDoc, c: CaseS, h: Hear) {
    h.at += 1;
    if (h.at >= standsOf(a, c).stands.length) h.closing = true;
  }
  const scoreOf = (h: Hear, votes: number, n: number, lies: number) => clamp(Math.round((votes / SEATS) * 45 + (lies ? h.hits / lies : 1) * 40 + Math.max(0, 15 - h.wrong * 5) - (n - h.stands.filter((s) => s.done).length) * 5), 0, 100);

  function finish(a: AgentDoc, m: Me, c: CaseS, h: Hear, quit = false) {
    const t = standsOf(a, c);
    const votes = quit ? 0 : h.lean.filter((x) => x >= 0).length;
    const won = votes >= TO_WIN;
    const lies = t.stands.filter((s) => !s.honest).length;
    const score = quit ? 0 : scoreOf(h, votes, t.stands.length, lies);
    const stars = starsOf(won, votes, h.wrong);
    const side = c.side!;
    const b = m.book;
    const gains: string[] = [];
    c.done = won ? "vinta" : "persa";
    b.trials += 1; b.wrong += h.wrong; b.broken += h.hits; b[side === "difesa" ? "def" : "acc"] += 1;
    const j = (b.judges[c.judge] ??= [0, 0]), l = (b.lawyers[h.lawyer] ??= [0, 0]);
    j[0] += 1; l[0] += 1;
    stat(a, "trial"); stat(a, `judge:${c.judge}`); stat(a, `suit:${h.suit}`); stat(a, side === "difesa" ? "def" : "acc");
    if (c.tale) { if (!b.curious.includes(c.tale)) b.curious.push(c.tale), stat(a, "tale"); m.tales = [...m.tales.filter((x) => x !== c.tale), c.tale].slice(-24); }
    if (won) {
      b.won += 1; b.streak += 1; b.bestStreak = Math.max(b.bestStreak, b.streak);
      j[1] += 1; l[1] += h.lawyer === "a08" ? 2 : 1;
      stat(a, "win"); peak(a, "streak", b.streak); stat(a, `lawyer:${h.lawyer}`); stat(a, side === "difesa" ? "defwin" : "accwin");
      if (votes >= SEATS) (b.unanimous += 1), stat(a, "all7");
      if (votes === TO_WIN) stat(a, "hair");
      if (stars === 3) stat(a, "star3");
      if (!h.wrong) stat(a, "clean");
      if (!h.power) stat(a, "power"); else stat(a, "alone");
      if (h.lawyer === "a01") stat(a, "poor");
      if (c.appeal) stat(a, "appealwin");
      if (c.kind !== "mio" && c.grade === 3) stat(a, "hard");
    } else { b.streak = 0; stat(a, "lose"); }
    const fame = won ? (c.kind === "celebre" ? 8 : c.kind === "mio" ? 5 : 1 + c.grade) * (h.lawyer === "a07" && h.press2 ? 2 : 1) : 0;
    if (fame) game.addFame(a, fame), gains.push(`fama +${fame}`);
    const xp = Math.round((won ? 30 + stars * 14 : 12) * (0.8 + c.grade * 0.2) * (c.kind === "celebre" ? 1.6 : 1));
    if (!quit) (a.xp += xp), gains.push(`+${xp} XP`);
    if (c.kind !== "mio") {
      const cr = quit ? 0 : Math.round(c.pay * (won ? 0.7 + stars * 0.15 : 0.25));
      if (cr) (a.credits += cr), (b.earned += cr), game.bump(a, "earned", cr), stat(a, "coins", cr), gains.push(`+${fmtCr(cr)}`);
    }
    let canAppeal: number | null = null, choose = false, truth: string | null = null;
    if (c.kind === "mio" && m.own) {
      if (won) {
        gains.push(...giveBack(a, m, m.own.seized, BACK.assolto));
        stat(a, "acquit");
        if (!c.guilty) { const cr = 300 + c.charges.length * 60; (a.credits += cr), gains.push(`${fmtCr(cr)} di risarcimento`), stat(a, "framed"); truth = "Un mese dopo, nei registri, è saltato fuori il vero indirizzo. Non era il tuo."; }
        game.feed(`Tribunale di ${c.city}: assoluzione per «${a.handle}», ${votes} voti su ${SEATS}.`, "sys");
        settleMemo(a, c, false);
      } else {
        canAppeal = c.appeal ? null : 350 + c.grade * 150;
        choose = true;
        game.feed(`Tribunale di ${c.city}: condanna per «${a.handle}», ${SEATS - votes} voti su ${SEATS}.`, "sys");
      }
    } else if (c.accused) {
      const p = res(c.accused);
      const free = won === (side === "difesa");
      if (!quit) {
        if (people.met(a, p.id)) people.addTrust(a, p.id, side === "difesa" ? (won ? 12 : 2) : won ? -14 : -5); else if (won && side === "difesa") people.meet(a, p.id, 14);
        if (won && side === "difesa") gains.push(`${p.name}: fiducia ↑`);
        if (people.jailed(p)) { if (free) people.free(p), stat(a, "freed"); else if (won) people.jail(p, 10, "condanna confermata in aula"); }
        truth = fill((c.guilty ? TRUTH_OUT : TRUTH_IN)[c.seed % 3]!, { who: p.name });
        // chi difende un innocente, o ne fa condannare uno, se lo porta dietro
        const e = free === !c.guilty ? 2 : won ? -2 : 0;
        if (e) (a.ethics = clamp(a.ethics + e, -100, 100)), gains.push(`etica ${e > 0 ? "+" : "−"}${Math.abs(e)}`);
        if (free === !c.guilty) stat(a, "just"); else stat(a, "unjust");
        if (c.kind === "celebre") (m.week.best = Math.max(m.week.best ?? 0, score)), stat(a, "week"), won && stat(a, "weekwin"), peak(a, "weekbest", score);
      }
    }
    for (const f of c.friends) if (won) people.addTrust(a, f, 3);
    log(m, titleOf(a, c), side, won, votes, won ? "ok" : "no");
    m.verdict = {
      id: c.id, kind: c.kind, side, title: titleOf(a, c), accused: accusedOf(a, c), won, votes, score, stars, gains, truth, canAppeal, pick: choose, press: pick(won ? PRESS_WON : PRESS_LOST),
      jury: c.jury.map((id, i) => ({ who: who(id), yes: !quit && h.lean[i]! >= 0, temper: res(id).temper.label })),
      recap: t.stands.map((s, i) => { const x = s.claims.find((q) => q.doc); return { who: res(s.pid).name, claim: x?.text ?? null, doc: x ? t.docs.find((d) => d.id === x.doc)!.title : null, why: x ? whyOf(x.topic!, x.text) : "Diceva la verità.", hit: h.stands[i]!.done === (s.honest ? "congedato" : "crollato") }; }),
    };
    m.hearing = null;
    if (c.kind === "mio" && won) m.own = null;
    return reply(a, quit ? "Una sedia vuota, e la Corte decide lo stesso." : `${pick(VERDICT[won ? "vinta" : "persa"])} ${LAWYERS[h.lawyer].name}: ${LAWYER_SAY[h.lawyer]![won ? 1 : 2]}`, gains, !won);
  }
  function settleMemo(a: AgentDoc, c: CaseS, lost: boolean) {
    const o = c.memo ? game.agents.get(c.memo) : null;
    if (!o) return;
    if (lost) (o.credits += 260), (o.xp += 40), stat(o, "memowin"), game.mail(o, "TRIBUNALE DI MERIDIA", `La tua memoria su ${a.handle}`, `La Corte ha dato ragione all'accusa. +${fmtCr(260)}, +40 XP.`);
    else game.mail(o, "TRIBUNALE DI MERIDIA", `La tua memoria su ${a.handle}`, "La Corte ha deciso per l'assoluzione. La memoria resta agli atti, e nella memoria di qualcuno.");
    game.touch("agent", o.id), game.dirty.add(o.id);
  }

  // ---------------------------------------------------------------- azioni
  function prep(a: AgentDoc, m: Me, c: CaseS, id: PrepId, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error });
    const d = PREP[id];
    if (!c.side) return no("prima decidi da che parte stare");
    if (c.done) return no("questa causa è già decisa");
    if (m.hearing?.case === c.id) return no("l'udienza è cominciata");
    if (c.used >= MOVES[c.kind]) return no("non c'è più tempo prima dell'udienza");
    if (c.prep[id] >= d.max + (id === "scambio" && m.book.won >= LAWYERS.a09.need ? 1 : 0)) return no("questo l'hai già fatto");
    if (a.credits < d.cost) return no(`servono ${fmtCr(d.cost)}`);
    let says = PREPSAY[id] ?? "", bad = false;
    const gains: string[] = [];
    if (id === "perito") {
      const t = standsOf(a, c);
      const s = t.stands.flatMap((x) => x.claims).find((x) => x.doc && !c.stars.includes(x.doc));
      if (!s) return no("non c'è altro da periziare");
      c.stars.push(s.doc!);
      gains.push(`un atto segnato: ${t.docs.find((x) => x.id === s.doc)!.title}`);
    }
    if (id === "amico") {
      const f = friendsOf(a, c).find((x) => x.id === p.pid);
      if (!f) return no("scegli qualcuno che si fida di te");
      c.friends.push(f.id);
      people.addTrust(a, f.id, -3);
      stat(a, "friend");
      gains.push(`${f.name} parlerà bene di te`);
    }
    if (id === "scambio") {
      const i = Number(p.i);
      if (!Number.isInteger(i) || !c.jury[i]) return no("scegli un posto in giuria");
      const fresh = crowdOf(c.city, c.seed + c.prep.scambio + 13, [...c.jury, ...c.pids, ...c.friends, ...(c.accused ? [c.accused] : [])]).find((x) => res(x).temper.id !== res(c.jury[i]!).temper.id)!;
      gains.push(`esce ${res(c.jury[i]!).name}, entra ${res(fresh).name}`);
      c.jury[i] = fresh;
      stat(a, "swap");
    }
    if (id === "sgambetto") {
      if (c.kind === "celebre") return no("su questa causa ci sono troppi occhi");
      a.ethics = clamp(a.ethics - 8, -100, 100);
      gains.push("etica −8");
      if (Math.random() < 0.58) (c.gone = true), (says = PREPSAY["sgambetto-ok"]!), gains.push("un testimone in meno"), stat(a, "dirty");
      else (c.tilt -= 12), (says = PREPSAY["sgambetto-ko"]!), (bad = true), gains.push("la giuria parte prevenuta"), game.addHeat(a, 8, "hai provato a far sparire un testimone"), stat(a, "dirtyko");
    }
    a.credits -= d.cost;
    if (d.cost) gains.push(`−${fmtCr(d.cost)}`);
    c.used += 1;
    c.prep[id] += 1;
    stat(a, "prep");
    return reply(a, says, gains, bad);
  }
  function power(a: AgentDoc, m: Me, c: CaseS, h: Hear): R {
    const L = LAWYERS[h.lawyer];
    const t = standsOf(a, c);
    const s = t.stands[h.at];
    if (!h.power) return { ok: false, error: "l'ha già fatto, in questa udienza" };
    if (!s || h.closing) return { ok: false, error: "è tardi: tocca all'arringa" };
    const useful = t.stands.slice(h.at).flatMap((x) => x.claims).map((x) => x.doc).filter((x): x is string => Boolean(x));
    let text = "";
    if (h.lawyer === "a01") (h.calls += 1), (text = "Cinque minuti di pausa. Il giudice torna di umore migliore.");
    if (h.lawyer === "a02") (h.stands[h.at]!.read = true), (text = s.honest ? "«Mani ferme. Dice la verità.»" : "«Ha visto l'anello? Lo gira a ogni ora che dice. Mente.»");
    if (h.lawyer === "a03") (h.stands[h.at]!.appealed = false), (h.loud = 1), (text = "Si alza, aspetta che cada il silenzio, e ti lascia la parola.");
    if (h.lawyer === "a04") (h.shield = true), (text = "«Eccezione. Articolo novanta.» Il giudice sfoglia. Ci vorrà un po'.");
    if (h.lawyer === "a05") { const l = shuffled(t.docs.filter((d) => !useful.includes(d.id) && !h.out.includes(d.id)), Math.random); const k = l.slice(0, Math.ceil(l.length / 2)); if (!k.length) return { ok: false, error: "il fascicolo è già ridotto all'osso" }; h.out.push(...k.map((d) => d.id)); text = "«Questi non servono.» Un mucchietto di carte cambia lato del tavolo."; }
    if (h.lawyer === "a06") { const low = h.lean.map((x, i) => [x, i] as const).sort((x, y) => x[0] - y[0]).slice(0, 2); for (const [, i] of low) h.lean[i] = Math.min(20, h.lean[i]! + 18); text = "Due parole in corridoio, una stretta di mano. Due sedie, in giuria, smettono di scricchiolare."; }
    if (h.lawyer === "a07") (h.press2 = true), sway(c, h, 5), (text = "Entrano due fotografi. In giuria tutti si pettinano, e ascoltano meglio.");
    if (h.lawyer === "a08") { const k = 1 + Math.min(2, Math.floor((m.book.lawyers.a08?.[1] ?? 0) / 3)); const l = useful.filter((x) => !h.stars.includes(x)).slice(0, k); if (!l.length) return { ok: false, error: "gli atti che servono sono già segnati" }; h.stars.push(...l); text = l.length === 1 ? "«Stanotte ho messo un segno su un atto. Non so ancora perché, ma serve.»" : "«Ho messo dei segni. Tutti utili, credo. Quasi sicuro.»"; }
    if (h.lawyer === "a09") { h.sees = true; const i = s.claims.findIndex((x) => x.doc); if (i >= 0 && !h.stands[h.at]!.pressed.includes(i)) h.stands[h.at]!.pressed.push(i); text = i >= 0 ? "«La terza cosa che ha detto. O la seconda. Riascolti bene: una non torna.»" : "«Non perda tempo: questa persona dice il vero. Guardi la giuria, piuttosto.»"; }
    h.power = false;
    say(h, L.name, text);
    return reply(a);
  }

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "view");
    const no = (error: string): R => ({ ok: false, error });
    if (p.dev !== undefined && dev()) return devAct(a, m, p);
    if (cmd === "view") return { ok: true, data: { says: "", gains: [], bad: false, view: view(a) } satisfies CourtReply };
    if (cmd === "suit") {
      if (!has(SUITS, p.id)) return no("questo vestito non esiste");
      if (!m.suits.includes(p.id)) { const cost = SUITS[p.id].cost; if (a.credits < cost) return no(`servono ${fmtCr(cost)}`); a.credits -= cost; m.suits.push(p.id); stat(a, "wardrobe"); }
      m.suit = p.id;
      return reply(a);
    }
    if (cmd === "duty") {
      const d = m.day.duty;
      if (d.done) return no("per oggi hai già votato");
      const k = dutyCase(d.seed, res(d.who).name);
      const said = p.yes === true || p.yes === "si"; // credi a chi testimonia
      const right = said === !k.lies;
      d.done = { said, right, why: k.lies ? `${k.why} Le accuse non reggevano.` : "Tutto quello che è stato detto trova conferma negli atti." };
      const b = m.book;
      b.duty += 1; b.dutyRun = right ? b.dutyRun + 1 : 0;
      stat(a, "duty");
      if (right) (b.dutyRight += 1), stat(a, "dutyright"), peak(a, "dutyrun", b.dutyRun), (a.xp += 18), (a.credits += 40), game.bump(a, "earned", 40);
      return reply(a, right ? "Il tuo voto era quello giusto." : "Il tuo voto era quello sbagliato, stavolta.", right ? ["+18 XP", `+${fmtCr(40)}`] : [], !right);
    }
    if (cmd === "memo") {
      const x = rivals(a).find((q) => q.id === p.id);
      if (!x) return no("questa causa non c'è più");
      if (x.why) return no(x.why);
      const [oid, o] = Object.entries(state.me).find(([, q]) => q.own?.id === p.id)!;
      const c = o.own!;
      c.memo = a.id;
      if (c.pids.length < 4) c.pids = [...c.pids, crowdOf(c.city, c.seed + 5, [...c.jury, ...c.pids, ...c.friends])[0]!];
      else c.tilt -= 5;
      stat(a, "memo");
      const them = game.agents.get(oid)!;
      game.mail(them, "TRIBUNALE DI MERIDIA", "Una memoria contro di te", `${a.handle} ha depositato una memoria d'accusa. In aula ci sarà un testimone in più, o una giuria meno paziente.`);
      return reply(a, "La memoria è agli atti: tre pagine, due allegati, un timbro.", ["se la Corte ti dà ragione, incassi"]);
    }
    if (cmd === "close") { // la sentenza si mette via
      if (!m.verdict) return no("non c'è nessuna sentenza da leggere");
      if (m.verdict.pick) return no("prima decidi che cosa fare della condanna");
      m.verdict = null;
      return reply(a);
    }
    if (cmd === "appealCase") {
      const v = m.verdict, c = m.own;
      if (!v?.pick || !c || v.canAppeal === null) return no("non si può più ricorrere");
      if (a.credits < v.canAppeal) return no(`servono ${fmtCr(v.canAppeal)}`);
      a.credits -= v.canAppeal;
      const seed = hash(`appello:${c.seed}`);
      m.own = { ...c, ...cast(c.city, seed, c.pids.length, []), seed, judge: JUDGE_IDS[seed % JUDGE_IDS.length]!, used: 2, prep: noPrep(), stars: [], friends: [], gone: false, tilt: c.tilt - 4, appeal: true, done: null, until: now() + 3 * DAY };
      m.verdict = null;
      stat(a, "appeal");
      return reply(a, "Il ricorso è depositato. Altra aula, altra giuria, le stesse sedie scomode.", ["tre giorni per presentarti"]);
    }
    if (cmd === "pick") {
      const v = m.verdict, c = m.own;
      if (!v?.pick || !c) return no("non c'è niente da decidere");
      if (p.id === "multa") {
        const cr = Math.min(a.credits, clamp(Math.round(a.credits * 0.06), 80, 900));
        a.credits -= cr;
        settleMemo(a, c, true);
        (v.pick = false), (v.canAppeal = null), (m.own = null), (m.verdict = null);
        stat(a, "fine");
        return reply(a, "Paghi allo sportello tre. Lo sportello tre chiude mentre stai contando.", cr ? [`−${fmtCr(cr)}`, "il sequestro diventa definitivo"] : ["il sequestro diventa definitivo"]);
      }
      if (p.id !== "servizio") return no("scegli: multa, lavori utili o ricorso");
      const r = dice(c.seed ^ 91);
      const items = shuffled(AIMS.filter((x) => x.size === 1 && !x.side && (x.xp ?? 0) <= a.xp && !["caccia", "rete", "amici", "stanze"].includes(x.area)), r).filter((x, i, l) => l.findIndex((q) => q.area === x.area) === i).slice(0, 3);
      m.service = { until: now() + SERVICE_DAYS * DAY, back: BACK.servizio, seized: c.seized, items: items.map((x) => ({ id: x.id, from: done(a, x.keys) })) };
      settleMemo(a, c, true);
      (m.own = null), (m.verdict = null);
      stat(a, "service");
      return reply(a, "Tre cose da fare per la città, con una pettorina che non è della tua misura.", ["alla fine torna una parte del sequestro"]);
    }
    if (cmd === "plea") {
      const c = m.own;
      if (!c || c.done || c.appeal) return no("non c'è nessuna proposta");
      if (m.hearing?.case === c.id) return no("l'udienza è cominciata: non si tratta più");
      const q = pleaOf(m)!;
      if (p.do === "alza") {
        if (q.tries < 1) return no("più di così non si alza");
        const good = Math.random() < pleaOdds(m);
        q.tries = good ? q.tries - 1 : 0;
        q.back = clamp(Math.round((q.back + (good ? 0.09 : -0.08)) * 100) / 100, 0.1, 0.8);
        stat(a, good ? "haggle" : "haggleko");
        return reply(a, pick(PLEASAY[good ? "su" : "no"]), [], !good);
      }
      if (p.do !== "firma") return no("firma, oppure tratta");
      const gains = giveBack(a, m, c.seized, q.back);
      settleMemo(a, c, true);
      m.own = null;
      m.book.pleas += 1;
      stat(a, "plea");
      log(m, `La Corte contro ${a.handle}`, "difesa", false, 0, "info");
      return reply(a, "Una firma, una fotocopia, una stretta di mano. Il processo non comincerà mai.", gains);
    }
    if (cmd === "take") {
      const c = caseOf(m, p.id);
      if (!c || c.kind === "mio") return no("questa causa non è a ruolo");
      if (c.side) return no("l'hai già presa");
      if (c.done) return no("questa causa è già decisa");
      if (p.side !== "difesa" && p.side !== "accusa") return no("scegli da che parte stare");
      c.side = p.side;
      stat(a, "take");
      return reply(a, p.side === "difesa" ? "Il fascicolo passa di mano. «Grazie», dice qualcuno in corridoio." : "Il fascicolo passa di mano. L'accusa ha un tavolo più grande, e una sedia che cigola.");
    }
    if (cmd === "prep") {
      const c = caseOf(m, p.id);
      if (!c) return no("questa causa non c'è più");
      if (!has(PREP, p.do)) return no("scegli che cosa fare");
      return prep(a, m, c, p.do, p);
    }
    if (cmd === "start") {
      const c = caseOf(m, p.id);
      if (m.hearing) return no("sei già in aula");
      if (m.verdict) return no("prima leggi la sentenza");
      if (!c || c.done) return no("questa causa non c'è più");
      if (!c.side) return no("prima decidi da che parte stare");
      if (!has(LAWYERS, p.lawyer)) return no("scegli chi ti affianca");
      const L = LAWYERS[p.lawyer];
      if (m.book.won < L.need) return no(`${L.name} accetta solo chi ha già vinto ${L.need} cause`);
      if (a.credits < L.fee) return no(`servono ${fmtCr(L.fee)}`);
      a.credits -= L.fee;
      begin(a, m, c, p.lawyer);
      return reply(a);
    }
    // da qui in poi si è in aula
    const h = m.hearing;
    const c = h && caseOf(m, h.case);
    if (!h || !c) { if (h) m.hearing = null; return no("non sei in aula"); }
    const t = standsOf(a, c);
    const J = JUDGES[c.judge];
    if (cmd === "quit") return finish(a, m, c, h, true);
    if (cmd === "power") return power(a, m, c, h);
    if (cmd === "closing") {
      if (!h.closing) return no("prima vanno sentiti tutti");
      if (!has(TONES, p.tone)) return no("scegli come dirlo");
      const i = h.tones.length;
      const twice = h.tones.filter((x) => x === p.tone).length;
      const d = sway(c, h, 0, p.tone, { like: LEAN.closeLike - twice * 3, dislike: LEAN.closeDislike, flat: LEAN.closeFlat - twice }) ;
      if (p.tone === J.loves) sway(c, h, LEAN.judgeLoves); else if (p.tone === J.hates) sway(c, h, LEAN.judgeHates);
      if (i === 1) sway(c, h, h.hits * LEAN.proof);
      const l = CLOSING[i]![p.tone];
      say(h, a.handle, l[(c.seed >>> (i * 3)) % l.length]!);
      say(h, "", pick(ROOM[d > 2.5 ? "su" : d < 0 ? "giu" : "boh"]));
      h.tones.push(p.tone);
      stat(a, `tone:${p.tone}`);
      if (h.tones.length < CLOSING.length) return reply(a);
      return finish(a, m, c, h);
    }
    const s = t.stands[h.at], q = h.stands[h.at];
    if (h.closing || !s || !q) return no("tocca all'arringa");
    if (cmd === "next") { if (!q.done) return no("chi testimonia è ancora seduto"); next(a, c, h); return reply(a); }
    if (q.done) return no("chi testimonia ha già finito");
    if (cmd === "press") {
      const i = Number(p.i);
      if (!Number.isInteger(i) || !s.claims[i]) return no("scegli una frase");
      if (q.pressed.includes(i)) return no("su questa frase hai già insistito");
      if (h.press < 1) return no("la Corte non ammette altre domande così");
      h.press -= 1;
      q.pressed.push(i);
      stat(a, "press");
      c.jury.forEach((id, k) => { const x = res(id).temper.id; h.lean[k] = clamp(h.lean[k]! + (x === "curioso" ? 2 : x === "fretta" ? -2 : 0), -60, 70); });
      return reply(a);
    }
    if (cmd === "appeal") {
      if (!has(TONES, p.tone)) return no("scegli come dirlo");
      if (q.appealed) return no("la giuria ti ha già ascoltato: un testimone alla volta");
      q.appealed = true;
      const d = sway(c, h, 0, p.tone, { calm: h.loud > 0, mul: h.loud ? (LAWYERS.a03.appeal ?? 1) : 1 });
      h.loud = 0;
      if (p.tone === J.loves) sway(c, h, LEAN.judgeLoves); else if (p.tone === J.hates) sway(c, h, LEAN.judgeHates);
      say(h, a.handle, pick(APPEAL[p.tone]));
      say(h, "", pick(ROOM[d > 3 ? "su" : d < 0 ? "giu" : "boh"]));
      stat(a, "speech"); stat(a, `tone:${p.tone}`);
      return reply(a);
    }
    if (cmd === "object") {
      const i = Number(p.i);
      const x = Number.isInteger(i) ? s.claims[i] : undefined;
      const d = t.docs.find((y) => y.id === p.doc);
      if (!x || !d || h.out.includes(d.id)) return no("scegli una frase e un atto");
      if (x.vague && !q.pressed.includes(i)) return no("così è troppo vago per contestarlo: prima insisti");
      if (h.calls < 1) return no("il giudice non ammette altre contestazioni");
      if (x.doc === d.id) {
        q.broken = i;
        q.done = "crollato";
        h.hits += 1;
        sway(c, h, LEAN.right);
        if (!m.book.topics.includes(d.topic)) m.book.topics.push(d.topic), stat(a, "topic");
        stat(a, "break");
        if (!q.pressed.length) stat(a, "sharp");
        if (x.vague) stat(a, "vague");
        say(h, res(s.pid).name, pick(BREAK));
        people.met(a, s.pid) && people.addTrust(a, s.pid, -2);
        return reply(a, whyOf(x.topic!, x.text));
      }
      h.wrong += 1;
      stat(a, "miss");
      if (h.shield) (h.shield = false), say(h, LAWYERS[h.lawyer].name, "«Come dicevo: eccezione.» Il richiamo non finisce a verbale.");
      else { h.calls -= 1; sway(c, h, s.honest ? LEAN.onHonest : LEAN.wrong); say(h, J.name, pick(s.honest ? HONEST : MISS)); }
      return reply(a, "", [], true);
    }
    if (cmd === "pass") {
      q.done = "congedato";
      sway(c, h, s.honest ? LEAN.clean : LEAN.missed);
      say(h, "", pick(s.honest ? CLEAN : MISSED));
      if (s.honest) stat(a, "honest"); else stat(a, "fooled");
      return reply(a, "", [], !s.honest);
    }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- il tempo che passa
  game.onPulse.push(() => { for (const [id, m] of Object.entries(state.me)) { const a = game.agents.get(id); if (a && (m.own || m.service)) late(a, m); } });
  game.courtPulse = (a): CourtPulse => {
    const m = state.me[a.id];
    if (!m) return null;
    return { own: Boolean(m.own && !m.own.done), live: Boolean(m.hearing || m.verdict?.pick), duty: m.day.d !== today() || !m.day.duty.done };
  };
  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.won === "number") m.book.won = p.won;
    if (p.fresh) newDay(a, m);
    if (p.week) m.week = { n: weekN(), c: celebre(weekN()), best: null };
    if (p.late && m.own) m.own.until = 0, late(a, m);
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (Array.isArray(p.lean) && m.hearing) m.hearing.lean = p.lean.map(Number);
    if (p.arrest) game.charge(a, "accesso abusivo a sistema informatico", 2, "prova", p.arrest === "framed"), game.arrest(a, "prova");
    if (p.arrest) a.jailUntil = 0;
    dirty = true;
    const c = m.hearing && caseOf(m, m.hearing.case);
    return { ok: true, data: { m, trial: c ? standsOf(a, c) : null, duty: dutyCase(m.day.duty.seed, res(m.day.duty.who).name), tempers: c?.jury.map((x) => res(x).temper.id) ?? null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "court" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("court", "state", state);
    },
    state, view, trialOf: standsOf,
  };
}
