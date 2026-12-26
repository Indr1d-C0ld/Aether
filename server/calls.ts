// Il centralino (regole in shared/calls.ts, parole in server/calls-text.ts): le telefonate dal vivo con gli abitanti. Chi risponde lo fa
// secondo la propria giornata, il proprio carattere e quello che ricorda; il server tiene per sé quanto sospetta davvero.
import type { AgentDoc, Game } from "./game.ts";
import type { installAgency } from "./agency.ts";
import type { installCrowd } from "./crowd.ts";
import type { installLaw } from "./law.ts";
import type { installOnAir } from "./onair.ts";
import type { installShops } from "./shops.ts";
import type { installSite } from "./site.ts";
import type { Resident } from "./crowd-gen.ts";
import { fmtCr } from "../shared/rules.ts";
import { ACTS, WEATHER, type Face, type How, HOW } from "../shared/crowd.ts";
import {
  AIMS, AIM_IDS, ASK_SUS, BEATS, BEAT_IDS, BURN_D, COINS, DESK_IDS, DESK_LINES, GATES, KIT, KIT_KEYS, LINE_CUT, MASKS, MASK_IDS, SECS, SETUP, SET_KEYS, SHIFTS, START_MASKS, TAP_CAUGHT, TAP_COOL, TAP_HARD, TOPIC_IDS, TURNS_MAX,
  blankBook, extraSecs, isShiftInput, judge, judgeShift, masteryOf, shiftSpec,
  type AimId, type BeatKind, type Book, type CallEnd, type CallView, type CallsPulse, type CallsReply, type CallsView, type EndKind, type HardView, type JobRule, type JobView, type Kit, type Line, type MaskId, type NumRow, type Opt, type Quality, type RingView, type SceneId, type SetKey, type ShiftResult, type ShiftSpec, type Topic,
} from "../shared/calls.ts";
import {
  ASK, BEAT, BOAST, CONFIDE, DESK, END, GIVE, GRIPE, HARDTEXT, HELLO, JOBDONE, JOBTEXT, KNOWN, MACHINE, OPEN, QUIZ, QUIZSAY, REACT, RINGS, SAY, SHIFTSAY, TAP, TAPSAY, TELL, TIRED, ringById, type REff,
} from "./calls-text.ts";
import { RESIDENTS, hash, localDay, residentById, roll } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Quiz = { topic: Topic; opts: { id: string; label: string }[]; right: string; known: boolean };
type Live = {
  pid: string; mask: MaskId; aim: AimId; bel: number; sus: number; turn: number; step: number; at: number; turnAt: number; seed: number; beat: { kind: BeatKind; text: string; quiz: Quiz | null; exit: boolean };
  lines: Line[]; hints: number; cut: How[]; used: string[]; slips: number; hard: boolean; burnt: boolean; scene: SceneId; lates: number; rights: number; alias?: string | null;
};
type RingS = { id: string; at: number; pid: string | null; q: string | null; done: boolean };
type JobS = { id: string; client: string; pid: string; aim: AimId; step: number; rule: JobRule | null; mask: MaskId | null; text: string; cr: number; done: boolean };
type Me = {
  open: boolean; kit: Kit; setup: Record<SetKey, string>; owned: string[]; masks: MaskId[]; skill: Partial<Record<MaskId, number>>; easy: boolean; call: Live | null; tap: number; tapAt: number; tapped: { until: number; text: string } | null; hush: number;
  day: { d: number; used: number; shifts: number; rings: RingS[]; jobs: JobS[]; dialed: Record<string, number>; hard: boolean }; seen: string[];
  /** città in cui una voce è stata smascherata, e fino a quando */ burnt: Record<string, number>; /** chi se l'è presa */ grudge: Record<string, number>; /** con che voce ti conoscono, e quanto ci si sono abituati */ fam: Record<string, { mask: MaskId; n: number; calls: number }>;
  /** quello che si è saputo al telefono */ file: Record<string, { plan?: number; all?: boolean }>; hard: { n: number; got: number }; shift: { spec: ShiftSpec; at: number } | null; warned: string[]; book: Book;
};
type State = { me: Record<string, Me> };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const weekN = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sgn = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
const dev = () => process.env.AETHER_DEV === "1";
const has = <K extends string>(o: Record<K, unknown>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);

const DESKY: Record<string, SceneId> = { taxi: "guida", camion: "guida", corriere: "guida", metro: "guida", corsia: "corsia", bar: "bancone", elettronica: "bancone", farmacia: "bancone", estetista: "bancone", chef: "bancone", sportello: "bancone", croupier: "bancone", elettricista: "impianto", porto: "impianto", cargo: "impianto", guardia: "impianto", dj: "bar", musicista: "bar" };
/** Dove squilla il telefono. */
const sceneOf = (act: string, trade: string): SceneId => (act === "dorme" ? "letto" : ["lavoro", "ronda", "giro"].includes(act) ? (DESKY[trade] ?? "ufficio") : ["bar", "karaoke", "giochi", "concerto", "carte", "ritrovo", "incontro"].includes(act) ? "bar" : ACTS[act]?.at === "casa" ? "casa" : "strada");
/** Dove il telefono si spegne. */
const OFF = new Set(["cinema", "concerto", "visita", "colloquio", "corso", "palestra", "corsa"]);
/** Che cosa viene più facile da dire, secondo il carattere. */
const BIAS: Record<string, Partial<Record<BeatKind, number>>> = {
  secco: { fretta: 1.8, silenzio: 2.2, sfogo: 0.5 }, ciarla: { sfogo: 1.9, vanto: 1.5, silenzio: 0.2 }, guardingo: { dubbio: 2.2, prova: 1.8, domanda: 1.3 }, allegro: { battuta: 2.6, sfogo: 0.6 },
  fretta: { fretta: 2.8, silenzio: 0.3 }, blu: { sfogo: 2.2, silenzio: 2 }, fiero: { vanto: 2.8, prova: 1.2 }, curioso: { curiosita: 2.4, domanda: 1.8 },
};

export function installCalls(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; law: ReturnType<typeof installLaw>; agency: ReturnType<typeof installAgency>; onair: ReturnType<typeof installOnAir>; site: ReturnType<typeof installSite> }) {
  const people = w.crowd.api;
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("calls", "state") ?? {}) };
  let dirty = false;
  const blank = (): Me => ({
    open: false, kit: { cuffia: 0, nastro: 0, rumori: 0, linea: 0 }, setup: { telefono: "nero", parete: "mappa", luce: "neon", compagno: "nessuno" }, owned: [], masks: [...START_MASKS], skill: {}, easy: false, call: null, tap: 0, tapAt: now(), tapped: null, hush: 0,
    day: { d: 0, used: 0, shifts: 0, rings: [], jobs: [], dialed: {}, hard: false }, seen: [], burnt: {}, grudge: {}, fam: {}, file: {}, hard: { n: 0, got: 0 }, shift: null, warned: [], book: blankBook(),
  });
  const res = (id: string) => residentById.get(id)!;
  const faceOf = (r: Resident): Face => ({ id: r.id, sex: r.sex });
  const homeOf = (a: AgentDoc) => w.shops.home(a).city;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `ce:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`ce:${k}`] ?? 0; if (n > c) game.bump(a, `ce:${k}`, n - c); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 30); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const spend = (a: AgentDoc, m: Me, cr: number): string | null => { if (a.credits < cr) return `servono ${fmtCr(cr)}`; a.credits -= cr; m.book.spent += cr; return null; };
  const known = (a: AgentDoc, pid: string) => people.met(a, pid);
  const nameOf = (a: AgentDoc, r: Resident) => (known(a, r.id) ? r.name : cap(people.tradeOf(r).label));
  const phrase = (a: AgentDoc, m: Me, id: string) => { if (m.book.phrases.includes(id)) return false; m.book.phrases.push(id); stat(a, "phrase"); return true; };
  const phraseText = (id: string) => { const [k, x, n] = id.split(":"); return (k === "s" ? DESK[x as "taxi"]?.[Number(n)] : k === "m" ? MACHINE[Number(x)] : CONFIDE[x!]?.[Number(n)]) ?? ""; };
  const PHRASES = DESK_IDS.length * DESK_LINES + MACHINE.length + Object.values(CONFIDE).reduce((n, l) => n + l.length, 0);
  const meOf = (a: AgentDoc): Me => {
    const m = (state.me[a.id] ??= blank());
    if (m.day.d !== today()) newDay(a, m);
    cool(a, m);
    // una cornetta lasciata sul tavolo
    if (m.call && now() - m.call.turnAt > 15 * 60_000) finish(a, m, "stanco");
    return m;
  };

  // ---------------------------------------------------------------- la linea controllata
  function cool(a: AgentDoc, m: Me) {
    const h = (now() - m.tapAt) / H;
    if (h > 0.05) (m.tap = Math.max(0, m.tap - h * TAP_COOL)), (m.tapAt = now()), (dirty = true);
    if (m.tapped && now() > m.tapped.until) {
      m.tapped = null;
      m.tap = 35;
      game.addHeat(a, 12, "la Guardia ha ascoltato la tua linea");
      line(m, TAPSAY.tardi![0]!, "no");
      dirty = true;
    }
  }
  function heatLine(a: AgentDoc, m: Me, n: number) {
    m.tap = clamp(m.tap + (n > 0 ? n * LINE_CUT[m.kit.linea]! : n), 0, 100);
    if (m.tap >= 100 && !m.tapped) {
      m.tapped = { until: now() + 8 * H, text: pick(TAP) };
      m.book.taps += 1;
      stat(a, "tap");
      line(m, "La Guardia si è messa in ascolto sulla tua linea.", "no");
    }
  }
  const friend = (a: AgentDoc) => RESIDENTS.filter((r) => ["agente", "pm", "analista"].includes(people.tradeOf(r).id) && people.trust(a, r.id) >= 40 && !people.jailed(r))[0] ?? null;
  const swapCost = (m: Me) => 160 + m.kit.linea * 70;
  function tapOpts(a: AgentDoc, m: Me): Opt[] {
    const f = friend(a);
    return [
      { id: "cambia", label: "Sposta tutte le spine", note: fmtCr(swapCost(m)), why: a.credits < swapCost(m) ? `servono ${fmtCr(swapCost(m))}` : null },
      { id: "recita", label: "Recita una telefonata noiosa", note: "può non bastare", why: null },
      { id: "taci", label: "Spegni tutto per quattro ore", note: "non costa niente", why: null },
      { id: "amico", label: "Chiedi a chi lavora con la Guardia", note: f ? f.name : null, why: f ? null : "non conosci nessuno che possa farlo" },
    ];
  }

  // ---------------------------------------------------------------- una giornata nuova
  function newDay(a: AgentDoc, m: Me) {
    const d = today();
    const seed = `${a.id}:${d}`;
    // le chiamate mai sentite passano davanti
    const pool = [...RINGS].sort((x, y) => Number(m.seen.includes(x.id)) - Number(m.seen.includes(y.id)) || hash(seed + x.id) - hash(seed + y.id)).slice(0, 3);
    const t0 = Math.max(now(), d * DAY);
    m.day = { d, used: 0, shifts: 0, dialed: {}, hard: false, rings: pool.map((r, i) => ({ id: r.id, at: i ? t0 + (i * 4 + roll(`${seed}:${i}`) * 3) * H : t0, pid: null, q: null, done: false })), jobs: makeJobs(a, m, seed) };
    for (const [k, u] of Object.entries(m.burnt)) if (u < now()) delete m.burnt[k];
    for (const [k, f] of Object.entries(m.file)) if (!f.all && (f.plan ?? 0) < now()) delete m.file[k];
    const ids = Object.keys(m.fam);
    if (ids.length > 200) for (const k of ids.sort((x, y) => m.fam[x]!.n - m.fam[y]!.n).slice(0, ids.length - 200)) delete m.fam[k];
    if (m.hard.n !== weekN()) m.hard = { n: weekN(), got: 0 };
    dirty = true;
  }
  const palsOf = (r: Resident) => people.tiesNow(r.id).filter((t) => t.tie !== "vecchi conti").map((t) => res(t.id));
  function makeJobs(a: AgentDoc, m: Me, seed: string): JobS[] {
    const friends = Object.entries(w.crowd.state.know[a.id] ?? {}).filter(([, k]) => k.t >= 5).map(([id]) => res(id)).filter((r) => r && palsOf(r).length);
    const out: JobS[] = [];
    for (let i = 0; i < 3; i += 1) {
      const z = `${seed}:lavoro:${i}`;
      const l = i < 2 && friends.length > 2 ? friends : RESIDENTS.filter((r) => palsOf(r).length);
      const client = l[hash(z) % l.length]!;
      const pals = palsOf(client);
      const who = pals[hash(`${z}q`) % pals.length]!;
      const aims = (Object.keys(JOBTEXT) as AimId[]).filter((k) => !out.some((o) => o.aim === k));
      const aim = aims[hash(`${z}a`) % aims.length]!;
      const step = aim === "avviso" ? 1 : 1 + (hash(`${z}s`) % (m.book.clean > 20 ? 3 : m.book.clean > 5 ? 2 : 1));
      const masks = m.masks.filter((k) => k !== "te");
      const rules: JobRule[] = ["pulito", "corta", "quieta", ...(AIMS[aim].open && aim !== "avviso" ? (["voce"] as const) : []), ...(aim !== "avviso" ? (["maschera"] as const) : [])];
      const rule = roll(`${z}r`) < 0.6 ? rules[hash(`${z}x`) % rules.length]! : null;
      const l2 = JOBTEXT[aim]!;
      out.push({ id: `${today()}.${i}`, client: client.id, pid: who.id, aim, step, rule, mask: rule === "maschera" ? masks[hash(`${z}m`) % masks.length]! : null, text: l2[hash(`${z}t`) % l2.length]!.replaceAll("{q}", who.name), cr: 70 + step * 70 + (rule ? 50 : 0), done: false });
    }
    return out;
  }
  /** Le spie si accendono all'ora loro: chi chiama lo si decide allora, fra chi è sveglio. */
  function ripen(a: AgentDoc, m: Me) {
    for (const x of m.day.rings) {
      if (x.done || x.at > now() || x.pid) continue;
      const t = ringById.get(x.id)!;
      if (t.who === "null") continue;
      const [k, v] = t.who.split(":");
      const fit = (r: Resident) => (k === "trade" ? v!.split(",").includes(people.tradeOf(r).id) : k === "hobby" ? v!.split(",").some((h) => r.hobbies.includes(h)) : true) && palsOf(r).length > 0 && !people.jailed(r);
      const awake = RESIDENTS.filter((r) => fit(r) && !people.unreachable(r));
      const pals = awake.filter((r) => people.trust(a, r.id) >= 15);
      const l = pals.length && (k === "friend" || Math.random() < 0.4) ? pals : awake.length ? awake : RESIDENTS.filter(fit);
      const r = pick(l);
      x.pid = r.id;
      x.q = pick(palsOf(r)).id;
      dirty = true;
    }
  }

  // ---------------------------------------------------------------- chi risponde
  type Pick = "risponde" | "dorme" | "segreteria" | "muto";
  function pickup(a: AgentDoc, r: Resident): Pick {
    const s = people.slotNow(r);
    if (["cella", "viaggio", "colpo"].includes(s.act)) return "muto";
    if (s.act === "dorme") return people.trust(a, r.id) >= 35 ? "dorme" : "segreteria";
    if (OFF.has(s.act)) return "segreteria";
    const z = roll(`pronto:${r.id}:${Math.floor(now() / H)}`);
    return z < (["lavoro", "ronda", "giro"].includes(s.act) ? 0.82 : 0.93) ? "risponde" : "segreteria";
  }
  const knowsPlan = (a: AgentDoc, m: Me, pid: string) => people.trust(a, pid) >= 20 || (m.file[pid]?.plan ?? 0) > now();
  const actLabel = (act: string) => ACTS[act === "colpo" ? "irc" : act]?.label ?? "";
  /** Quello che si sa di una persona, a parole: è quello che si può usare al telefono. */
  function factsOf(a: AgentDoc, m: Me, r: Resident): string[] {
    const out: string[] = [];
    const all = m.file[r.id]?.all;
    if (knows(a, m, r, "posto")) out.push(`lavora qui: ${game.nodes.get(people.jobOf(r)!)!.org}`);
    if (knows(a, m, r, "amico")) for (const q of palsOf(r).slice(0, 2)) out.push(`frequenta ${q.name}`);
    if (knows(a, m, r, "passione")) for (const h of r.hobbies.slice(0, all ? 4 : 2)) out.push(actLabel(h));
    if (knows(a, m, r, "tempo")) out.push(WEATHER[people.skyNow(people.townOf(r))]);
    return out;
  }
  function knows(a: AgentDoc, m: Me, r: Resident, t: Topic): boolean {
    const tr = people.trust(a, r.id), all = Boolean(m.file[r.id]?.all);
    if (t === "mestiere") return true;
    if (t === "tempo") return known(a, r.id) || people.townOf(r).city === homeOf(a);
    if (t === "posto") return Boolean(people.jobOf(r)) && (all || known(a, r.id));
    if (t === "amico") return palsOf(r).length > 0 && (all || tr >= 20);
    return all || tr >= 15;
  }
  const burnKey = (mask: MaskId, city: string) => `${mask}@${city}`;
  function numRow(a: AgentDoc, m: Me, r: Resident): NumRow {
    const plan = knowsPlan(a, m, r.id);
    const s = people.slotNow(r);
    const t = people.townOf(r);
    const n = m.day.dialed[r.id] ?? 0;
    const f = m.fam[r.id];
    return {
      id: r.id, name: known(a, r.id) ? r.name : null, handle: known(a, r.id) ? r.handle : null, trade: people.tradeOf(r).label, city: t.city, clock: people.clock(t), face: faceOf(r), trust: people.trust(a, r.id), known: known(a, r.id), temper: people.tempered(a, r.id) ? r.temper.label : null,
      state: plan ? pickup(a, r) : "non si sa", act: plan ? actLabel(s.act) : null, why: n >= 2 ? "per oggi vi siete già sentiti due volte" : null, fam: f?.n ?? 0, mask: f?.mask ?? null, burnt: Boolean(m.grudge[r.id]), hard: hardOf().id === r.id, calls: f?.calls ?? 0, facts: factsOf(a, m, r), signs: w.crowd.signs.of?.(a, r.id) ?? [],
    };
  }
  let hardAt = { n: -1, id: "" };
  const hardOf = () => { if (hardAt.n !== weekN()) { const l = RESIDENTS.filter((r) => ["guardingo", "secco", "fretta"].includes(r.temper.id)); hardAt = { n: weekN(), id: l[hash(`numero:${weekN()}`) % l.length]!.id }; } return res(hardAt.id); };
  /** L'elenco del giorno: numeri aperti a caso, tre della propria città. */
  const books = new Map<string, { z: string; l: Resident[] }>();
  function bookOf(a: AgentDoc): Resident[] {
    const z = `elenco:${a.id}:${today()}:${homeOf(a)}`;
    const old = books.get(a.id);
    if (old?.z === z) return old.l;
    const sort = (l: Resident[]) => l.sort((x, y) => hash(z + x.id) - hash(z + y.id));
    const home = homeOf(a);
    const near = sort(RESIDENTS.filter((r) => people.townOf(r).city === home)).slice(0, 3);
    const l = [...near, ...sort(RESIDENTS.filter((r) => !near.includes(r))).slice(0, 6)];
    books.set(a.id, { z, l });
    return l;
  }

  // ---------------------------------------------------------------- la chiacchierata
  const fill = (s: string, r: Resident, seed: number) => { const l = palsOf(r); return s.replaceAll("{c}", people.townOf(r).city).replaceAll("{q}", l.length ? l[seed % l.length]!.name : "un'altra persona"); };
  function fresh(c: Live, l: readonly string[]): string {
    const free = l.filter((s) => !c.used.includes(s));
    const s = pick(free.length ? free : l);
    c.used.push(s);
    return s;
  }
  function quizFor(a: AgentDoc, m: Me, r: Resident): Quiz | null {
    const can = TOPIC_IDS.filter((t) => (t !== "posto" || people.jobOf(r)) && (t !== "amico" || palsOf(r).length));
    const ready = can.filter((t) => knows(a, m, r, t));
    const topic = pick(ready.length && Math.random() < 0.65 ? ready : can);
    const others = <T>(l: T[], n = 2) => [...l].sort(() => Math.random() - 0.5).slice(0, n);
    let right: [string, string], wrong: [string, string][];
    if (topic === "mestiere") { const t = people.tradeOf(r); right = [t.id, t.label]; const ids = new Set([t.id]); wrong = []; for (const q of others(RESIDENTS, 30)) { const x = people.tradeOf(q); if (!ids.has(x.id) && wrong.length < 2) ids.add(x.id), wrong.push([x.id, x.label]); } }
    else if (topic === "amico") { const l = palsOf(r); const q = pick(l); right = [q.id, q.name]; wrong = others(RESIDENTS.filter((x) => x.id !== r.id && !people.tiesNow(r.id).some((t) => t.id === x.id))).map((x) => [x.id, x.name]); }
    else if (topic === "tempo") { const s = people.skyNow(people.townOf(r)); right = [s, WEATHER[s]]; wrong = others(Object.entries(WEATHER).filter(([k]) => k !== s)) as [string, string][]; }
    else if (topic === "passione") { const h = pick(r.hobbies); right = [h, actLabel(h)]; wrong = others([...new Set(RESIDENTS.flatMap((x) => x.hobbies))].filter((h2) => !r.hobbies.includes(h2) && actLabel(h2))).map((h2) => [h2, actLabel(h2)]); }
    else { const n = game.nodes.get(people.jobOf(r)!)!; right = [n.id, n.org]; const orgs = new Set([n.org]); wrong = []; for (const q of others(RESIDENTS, 40)) { const j = people.jobOf(q); const x = j ? game.nodes.get(j) : null; if (x && !orgs.has(x.org) && wrong.length < 2) orgs.add(x.org), wrong.push([x.id, x.org]); } }
    if (wrong.length < 2) return null;
    // le sigle non dicono qual è quella giusta
    const opts = [right, ...wrong].sort(() => Math.random() - 0.5).map(([k, label], i) => ({ k, id: "abc"[i]!, label }));
    return { topic, opts: opts.map(({ id, label }) => ({ id, label })), right: opts.find((o) => o.k === right[0])!.id, known: knows(a, m, r, topic) };
  }
  function nextBeat(a: AgentDoc, m: Me, c: Live) {
    const r = res(c.pid);
    const last = c.beat?.kind;
    const bias = BIAS[r.temper.id] ?? {};
    let kind: BeatKind;
    const bye = last !== "congedo" && (c.turn >= TURNS_MAX - 2 || c.step >= 3 || (c.turn >= 3 && Math.random() < 0.13 + c.turn * 0.022));
    if (bye) kind = "congedo";
    else {
      const l = BEAT_IDS.filter((k) => k !== "congedo" && k !== last).map((k) => [k, BEATS[k].w * (bias[k] ?? 1) * (c.sus > 55 && (k === "dubbio" || k === "prova") ? 1.8 : 1) * (k === "prova" && (c.turn < 1 || (c.mask === "te" && known(a, c.pid))) ? 0.15 : 1)] as const);
      let z = Math.random() * l.reduce((n, [, x]) => n + x, 0);
      kind = l.find(([, x]) => (z -= x) <= 0)?.[0] ?? "domanda";
    }
    const quiz = kind === "prova" ? quizFor(a, m, r) : null;
    if (kind === "prova" && !quiz) kind = "dubbio";
    const trade = people.tradeOf(r).id;
    const own = (kind === "sfogo" ? GRIPE[trade] : kind === "vanto" ? BOAST[trade] : null)?.filter((s) => !c.used.includes(s)) ?? [];
    const text = kind === "prova" ? fresh(c, QUIZ[quiz!.topic]) : own.length && Math.random() < 0.55 ? fresh(c, own) : fresh(c, BEAT[kind as "dubbio"]);
    c.beat = { kind, text: fill(text, r, c.seed), quiz, exit: kind === "congedo" };
    c.cut = [];
    c.turnAt = now();
    c.lines.push({ who: "loro", text: c.beat.text });
  }
  function dial(a: AgentDoc, m: Me, pid: string, mask: MaskId, aim: AimId): R {
    const no = (error: string): R => ({ ok: false, error });
    if (m.call) return no("hai già una telefonata aperta");
    if (m.shift) return no("prima finisci il turno alle spine");
    const r = residentById.get(pid);
    if (!r) return no("questo numero non esiste");
    if (now() < m.hush) return no("il quadro è spento: riprova più tardi");
    if (m.tapped && mask !== "te") return no("c'è chi ascolta: per adesso si parla solo con la propria voce");
    if (m.day.used >= COINS) return no("per oggi hai finito i gettoni");
    if (!m.masks.includes(mask)) return no("questa voce non la sai ancora fare");
    if ((m.day.dialed[pid] ?? 0) >= 2) return no("per oggi vi siete già sentiti due volte");
    if (mask === "te" && !AIMS[aim].open) return no("una cosa così, con la tua voce, non te la direbbe");
    if ((aim === "avviso" || aim === "scusa") && mask !== "te") return no("questo si fa solo con la propria voce");
    if (aim === "scusa" && !m.grudge[pid]) return no("non hai niente da farti perdonare");
    if (aim === "avviso" && m.warned.includes(pid)) return no("lo sa già, e l'ha detto a tutto il palazzo");
    if (aim === "lavoro" && !people.jobOf(r)) return no("adesso non lavora da nessuna parte");
    const up = pickup(a, r);
    if (up === "muto") return { ok: true, data: reply(a, "Suona a vuoto. Dieci squilli, poi niente. Il gettone torna indietro.") };
    if (up === "segreteria") {
      const first = !m.day.dialed[`s:${pid}`];
      m.day.dialed[`s:${pid}`] = 1;
      if (!first) return { ok: true, data: reply(a, "Ancora la segreteria. Il gettone torna indietro.") };
      const i = hash(`segr:${pid}`) % MACHINE.length;
      m.book.machine += 1;
      stat(a, "machine");
      const nuova = phrase(a, m, `m:${i}`);
      const g = [...(nuova ? ["una frase nuova nel quaderno"] : []), "il gettone torna indietro"];
      if (mask === "te" && known(a, pid)) people.addTrust(a, pid, 1), g.unshift(`${r.name}: fiducia +1`);
      return { ok: true, data: reply(a, MACHINE[i]!, g) };
    }
    const d = MASKS[mask];
    const t = people.townOf(r);
    const s = people.slotNow(r);
    const trade = people.tradeOf(r).id;
    const tr = people.trust(a, pid);
    const f = m.fam[pid];
    const h = people.hourAt(t.x);
    const burnt = Boolean(m.burnt[burnKey(mask, t.city)]);
    const hard = hardOf().id === pid;
    const odd = f && f.mask !== mask && !(mask === "te" && tr > 0) ? Math.min(16, 4 + f.calls * 3) : 0; // la stessa voce, un altro nome
    const mastery = masteryOf(m.skill[mask] ?? 0);
    let bel = d.ice + (d.trades.includes(trade) ? 9 : 0) + Math.min(8, d.hobbies.filter((x) => r.hobbies.includes(x)).length * 4) + mastery * 2 + (f?.mask === mask ? f.n * 0.25 : 0);
    let sus = d.sus + (burnt ? 24 : 0) + odd + (r.temper.id === "guardingo" ? 6 : 0) - mastery * 1.5 + (d.good.includes(aim) ? 0 : 6) + (hard ? 14 : 0);
    if (mask === "te") (bel += clamp(tr, -10, 80) * 0.35), (sus -= clamp(tr, 0, 60) * 0.1);
    else (bel += m.kit.rumori * 2.5), (sus -= m.kit.rumori * 2);
    const name = mask === "te" ? null : (game.alias?.voice(a, mask) ?? null);
    if (name) (bel += name.bel), (sus -= name.sus);
    if (up === "dorme") (bel -= 8), (sus += 10);
    else if (mask !== "te" && (h >= 22 || h < 7)) sus += 9;
    if (m.grudge[pid]) (bel -= 10), (sus += 12);
    m.day.used += 1;
    m.day.dialed[pid] = (m.day.dialed[pid] ?? 0) + 1;
    if (hard) m.day.hard = true;
    const scene = sceneOf(s.act, trade);
    const c: Live = { pid, mask, aim, bel: clamp(bel, 5, 62), sus: clamp(sus, 2, 60), turn: 0, step: 0, at: now(), turnAt: now(), seed: Math.floor(Math.random() * 1e9), beat: { kind: "domanda", text: "", quiz: null, exit: false }, lines: [], hints: m.kit.nastro, cut: [], used: [], slips: 0, hard, burnt, scene, lates: 0, rights: 0, alias: name?.name ?? null };
    m.call = c;
    c.lines.push({ who: "loro", text: pick(HELLO[scene]) }, { who: "tu", text: pick(OPEN[mask]) });
    if (odd) c.lines.push({ who: "nota", text: KNOWN[0]! });
    else if (f && f.mask === mask && f.calls > 0) c.lines.push({ who: "loro", text: KNOWN[1]! });
    if (name) c.lines.push({ who: "nota", text: `Ti presenti come ${name.name}: un nome vero aiuta, anche quando è finto.` });
    nextBeat(a, m, c);
    return { ok: true, data: reply(a, "") };
  }
  /** Il silenzio si paga: chi ci mette troppo a rispondere sembra uno che legge un foglio. */
  function late(m: Me, c: Live) {
    if (m.easy || now() - c.turnAt <= (SECS + extraSecs(m.kit.cuffia) + 2.5) * 1000) return;
    c.sus += c.beat.kind === "silenzio" ? 2 : 8;
    c.lates += 1;
    m.book.silent += 1;
    c.lines.push({ who: "nota", text: pick(REACT.tardi) });
  }
  function after(a: AgentDoc, m: Me, c: Live): CallEnd | null {
    c.bel = clamp(c.bel, 0, 100);
    c.sus = clamp(c.sus, 0, 100);
    c.turn += 1;
    if (c.sus >= 100) return finish(a, m, "smascherato");
    if (c.turn >= TURNS_MAX) { c.lines.push({ who: "loro", text: TIRED[0]! }); return finish(a, m, "stanco"); }
    nextBeat(a, m, c);
    return null;
  }
  const grow = (c: Live, d: number) => { c.bel += d > 0 ? d * (1.12 - c.bel / 140) : d; };
  function say(a: AgentDoc, m: Me, c: Live, how: How): CallEnd | null {
    late(m, c);
    const r = res(c.pid);
    const k = c.beat.kind;
    const j = judge(k, how, r.temper);
    const hard = c.hard ? 1.25 : 1;
    const dodge = k === "prova" ? 9 : k === "congedo" ? 6 : 0;
    grow(c, j.bel);
    c.sus += (j.sus > 0 ? j.sus * hard : j.sus) + dodge + 2.5 + c.step * 2.5;
    if (j.q === "bene") (m.book.right += 1), (c.rights += 1), stat(a, "good");
    if (j.q === "male") (m.book.wrong += 1), (c.slips += 1);
    if (k === "silenzio" && how === "ascolta") stat(a, "hush");
    c.lines.push({ who: "tu", text: fresh(c, how === "racconta" ? TELL[c.mask] : SAY[how]) }, { who: "nota", text: pick(REACT[j.q]), tone: j.q });
    return after(a, m, c);
  }
  function answer(a: AgentDoc, m: Me, c: Live, id: string): CallEnd | null {
    late(m, c);
    const q = c.beat.quiz!;
    const ok = q.right === id;
    c.lines.push({ who: "tu", text: `«${cap(q.opts.find((o) => o.id === id)!.label)}.»` }, { who: "loro", text: pick(ok ? QUIZSAY.bene! : QUIZSAY.male!), tone: ok ? "bene" : "male" });
    if (ok) grow(c, 14), (c.sus -= 7), (m.book.right += 1), (c.rights += 1), stat(a, "quiz");
    else (c.bel -= 12), (c.sus += 24), (m.book.wrong += 1), (c.slips += 1);
    return after(a, m, c);
  }
  function ask(a: AgentDoc, m: Me, c: Live): CallEnd | null {
    late(m, c);
    const r = res(c.pid);
    c.sus += ASK_SUS[c.step]! * (MASKS[c.mask].good.includes(c.aim) ? 0.8 : 1.25) * (r.temper.id === "guardingo" ? 1.3 : 1);
    c.lines.push({ who: "tu", text: ASK[c.aim][c.step]! });
    if (c.sus < 100) c.lines.push({ who: "loro", text: fill(GIVE[c.aim][c.step]!, r, c.seed), tone: "bene" }), (c.step += 1);
    return after(a, m, c);
  }

  // ---------------------------------------------------------------- quello che si ottiene
  function favor(a: AgentDoc, r: Resident, big: boolean): string {
    const kind = people.tradeOf(r).hand;
    if (kind === "linea") return people.line(a, (big ? 3 : 1.5) * H), "i trace contro di te corrono più piano";
    if (kind === "chiavi") { const j = people.jobOf(r); const n = j ? game.nodes.get(j) : null; if (n) return people.badge(a, n, big ? 24 : 8), `${n.org}: un badge da operatore, per ${big ? 24 : 8} ore`; }
    if (kind === "occhio" && a.heat >= 1) { const d = Math.min(a.heat, big ? 18 : 9); a.heat -= d; return `calore −${Math.round(d)}`; }
    if (kind === "stampa") return game.addFame(a, big ? 5 : 2), `fama +${big ? 5 : 2}`;
    if (kind === "voce") return people.secret(a);
    if (kind === "merce") return people.gift(a, big ? 2 : 1);
    a.credits += big ? 260 : 120;
    return `+${fmtCr(big ? 260 : 120)}`;
  }
  const cash = (a: AgentDoc, m: Me, n: number) => { a.credits += n; m.book.earned += n; game.bump(a, "earned", n); stat(a, "coins", n); return `+${fmtCr(n)}`; };
  function news(a: AgentDoc, r: Resident): string {
    const c = people.townOf(r).city;
    return w.onair.hear(a, `Una storia arrivata per telefono da ${c}. Chi l'ha vista era alla finestra.`, r.name, r.id) ? "una notizia vera sul tavolo della tua radio" : "una notizia vera, buona per una radio";
  }
  function grant(a: AgentDoc, m: Me, c: Live, step: number): string[] {
    const r = res(c.pid);
    const te = c.mask === "te";
    const out: string[] = [];
    const add = (s: string | null) => { if (s) out.push(s); };
    const trust = (n: number) => { if (!known(a, r.id)) { people.meet(a, r.id, n); add(`adesso conosci ${r.name}`); } else people.addTrust(a, r.id, n), add(`${r.name}: fiducia ${sgn(n)}`); };
    const file = (m.file[r.id] ??= {});
    const done = [() => {}, () => {}, () => {}];
    switch (c.aim) {
      case "chiacchiera": done[0] = () => trust(te ? 5 : 2); done[1] = () => { trust(te ? 5 : 2); const l = CONFIDE[r.temper.id]!; const i = hash(`conf:${r.id}`) % l.length; if (phrase(a, m, `c:${r.temper.id}:${i}`)) add("una frase nuova nel quaderno"); }; done[2] = () => { if (a.heat >= 1) { const d = Math.min(a.heat, 5); a.heat -= d; add(`calore −${Math.round(d)}`); } if (people.learned(a, r.id)) add(`il suo carattere: ${r.temper.label}`); trust(te ? 6 : 3); }; break;
      case "orari": done[0] = () => { trust(1); file.plan = now() + 20 * H; add(`${r.name}: sai che cosa fa oggi`); }; done[1] = () => { file.plan = now() + 48 * H; if (people.learned(a, r.id)) add(`il suo carattere: ${r.temper.label}`); }; done[2] = () => { file.all = true; add(`${r.name}: sai chi frequenta e che cosa ama`); add(w.agency.hear(a, r.id, "per telefono")); }; break;
      case "amici": {
        const strangers = () => palsOf(r).filter((q) => !known(a, q.id));
        const intro = (n: number) => { const q = strangers()[0]; if (q) people.meet(a, q.id, n), add(`adesso conosci ${q.name}`); else trust(2); };
        done[0] = () => intro(4); done[1] = () => intro(14); done[2] = () => { file.all = true; for (let i = 0; i < 3 && strangers().length; i += 1) intro(10); trust(3); }; break;
      }
      case "voce": done[0] = () => add(news(a, r)); done[1] = () => { add(w.agency.hear(a, r.id, "per telefono")); add(cash(a, m, 60)); }; done[2] = () => { add(w.agency.hear(a, r.id, "per telefono")); add(cash(a, m, 120)); game.addFame(a, 3); add("fama +3"); }; break;
      case "lavoro": {
        const n = game.nodes.get(people.jobOf(r) ?? "");
        if (!n) break;
        done[0] = () => { game.reveal(a, n.id); w.site.tip(a, n.id, "turni", 48 * H); add(`${n.org}: i turni, per due giorni`); };
        done[1] = () => { w.site.tip(a, n.id, "pianta", 48 * H); w.site.tip(a, n.id, "giri", 48 * H); add(`${n.org}: la pianta e i giri, per due giorni`); };
        done[2] = () => { people.badge(a, n, 24); w.site.tip(a, n.id, "badge", 24 * H); add(`${n.org}: un badge da operatore, per ${24} ore`); };
        break;
      }
      case "segreto": done[0] = () => { const n = people.near(a, people.townOf(r), 2); add(n ? `${n === 1 ? "un nodo nuovo" : `${n} nodi nuovi`} sulla mappa` : cash(a, m, 50)); }; done[1] = () => add(people.secret(a)); done[2] = () => add(people.gift(a, 2)); break;
      case "mano": done[0] = () => add(cash(a, m, 70)); done[1] = () => add(favor(a, r, false)); done[2] = () => add(favor(a, r, true)); break;
      case "avviso": done[0] = () => { trust(3); heatLine(a, m, -12); a.ethics = clamp(a.ethics + 1, -100, 100); add("chi ascolta sulla linea si rilassa"); stat(a, "warn"); }; done[1] = () => { trust(3); heatLine(a, m, -12); }; done[2] = () => { m.warned = [r.id, ...m.warned].slice(0, 60); heatLine(a, m, -16); game.addFame(a, 2); add("fama +2"); w.law.move(0.3, a); }; break;
      case "scusa": done[0] = () => trust(3); done[1] = () => trust(5); done[2] = () => { trust(8); delete m.grudge[r.id]; delete m.fam[r.id]; const city = people.townOf(r).city; for (const k of Object.keys(m.burnt)) if (k.endsWith(`@${city}`)) delete m.burnt[k]; m.book.sorry += 1; stat(a, "sorry"); add(`a ${city} non se ne parla più`); }; break;
    }
    for (let i = 0; i < step; i += 1) done[i]!();
    // le righe uguali si sommano a occhio: se ne tiene una
    return [...new Set(out)];
  }
  function finish(a: AgentDoc, m: Me, kind: EndKind): CallEnd {
    const c = m.call!;
    m.call = null;
    const r = res(c.pid);
    const b = m.book;
    const city = people.townOf(r).city;
    const te = c.mask === "te";
    const step = kind === "smascherato" ? Math.max(0, c.step - 1) : c.step;
    const clean = kind === "pulito";
    c.lines.push({ who: "nota", text: pick(END[kind as "pulito"]) });
    const gains = grant(a, m, c, step);
    let got: string | null = null;
    const secs = Math.min(900, Math.round((now() - c.at) / 1000));
    b.calls += 1; b.secs += secs; b.steps += step; b.best = Math.max(b.best, Math.round(c.bel)); b.longest = Math.max(b.longest, secs);
    b.byAim[c.aim] = (b.byAim[c.aim] ?? 0) + 1;
    const bm = (b.byMask[c.mask] ??= [0, 0]); bm[0] += 1;
    const bt = (b.byTemper[r.temper.id] ??= [0, 0]); bt[0] += 1;
    const hour = Math.floor(people.hourAt(people.townOf(r).x)) % 24;
    b.byHour[hour]! += 1;
    if (!b.cities.includes(city)) b.cities.push(city);
    if (!b.people.includes(r.id)) b.people = [...b.people, r.id];
    stat(a, "call"); stat(a, "time", Math.round(secs / 60)); stat(a, `mask:${c.mask}`); stat(a, `aim:${c.aim}`); stat(a, `city:${city}`); stat(a, `temper:${r.temper.id}`); stat(a, `who:${people.tradeOf(r).id}`); stat(a, "step", step);
    if (hour < 5 || hour >= 23) stat(a, "night");
    const f = (m.fam[r.id] ??= { mask: c.mask, n: 0, calls: 0 });
    f.calls += 1;
    if (kind === "smascherato") {
      b.caught += 1; bm[1] += 1; b.streak = 0;
      stat(a, "caught");
      m.grudge[r.id] = now();
      f.n = 0;
      if (!te) (m.burnt[burnKey(c.mask, city)] = now() + BURN_D * DAY), gains.push(`${MASKS[c.mask].label}: per ${BURN_D} giorni a ${city} non ci crede più nessuno`);
      if (known(a, r.id)) people.addTrust(a, r.id, -12), gains.push(`${r.name}: fiducia −12`);
      heatLine(a, m, te ? 4 : TAP_CAUGHT);
      if (!te) game.addHeat(a, 3, "una telefonata finita male");
    } else {
      if (f.mask !== c.mask) (f.mask = c.mask), (f.n = 5);
      f.n = clamp(f.n + (clean ? 8 + step * 5 : kind === "brusco" ? -4 : 2), 0, 100);
      if (!te) heatLine(a, m, 1.5 + (c.sus >= 70 ? TAP_HARD : 0));
    }
    if (c.alias && (kind === "smascherato" || (clean && step))) game.alias?.called(a, r.id, clean);
    m.skill[c.mask] = (m.skill[c.mask] ?? 0) + (clean ? 1 + step * 0.5 : kind === "smascherato" ? 0.3 : 0.5);
    if (clean) {
      b.clean += 1; bt[1] += 1;
      b.streak += 1; b.bestStreak = Math.max(b.bestStreak, b.streak);
      stat(a, "clean"); peak(a, "streak", b.streak);
      const xp = 5 + step * 4 + (c.hard ? 10 : 0);
      a.xp += xp;
      gains.push(`+${xp} XP`);
      if (te) stat(a, "te");
      if (step >= 1 && c.burnt) stat(a, "blind");
      if (step >= 3) { stat(a, "top"); if (c.turn <= 8) stat(a, "short"); if (c.sus < 25) stat(a, "calm"); }
      if (step >= 1 && !c.slips && !c.lates) stat(a, "flawless");
      if (step >= 1 && r.temper.id === "guardingo") stat(a, "wary");
      if (step >= 1 && c.sus >= 80) stat(a, "edge");
      if (f.calls >= 5 && !te) stat(a, "usual");
      if (step >= 1) { const l = CONFIDE[r.temper.id]!; const i = Math.floor(Math.random() * l.length); if (Math.random() < 0.35 && phrase(a, m, `c:${r.temper.id}:${i}`)) got = l[i]!; }
    } else if (kind === "brusco") {
      b.brusque += 1; b.streak = 0;
      stat(a, "rude");
      if (known(a, r.id)) people.addTrust(a, r.id, -2), gains.push(`${r.name}: fiducia −2`);
    } else if (kind === "stanco") { b.tired += 1; b.streak = 0; }
    // le richieste di chi aspetta in linea
    if (kind !== "smascherato") for (const j of m.day.jobs) {
      if (j.done || j.pid !== r.id || j.aim !== c.aim || step < j.step) continue;
      if ((j.rule === "pulito" && !clean) || (j.rule === "voce" && !te) || (j.rule === "corta" && c.turn > 7) || (j.rule === "quieta" && c.sus >= 40) || (j.rule === "maschera" && c.mask !== j.mask)) continue;
      j.done = true;
      b.jobs += 1;
      stat(a, "job");
      if (known(a, j.client)) people.addTrust(a, j.client, 5); else people.meet(a, j.client, 6);
      gains.push(`${res(j.client).name}: ${pick(JOBDONE)}`, cash(a, m, j.cr));
    }
    if (c.hard && clean && step > m.hard.got) {
      const cr = (step - m.hard.got) * 220;
      if (!m.hard.got) (b.hard += 1), stat(a, "hard");
      if (step >= 3) stat(a, "hard3");
      m.hard.got = step;
      gains.push(`il numero difficile: ${cash(a, m, cr)}`);
    }
    const row = { at: now(), pid: r.id, name: nameOf(a, r), face: faceOf(r), city, mask: c.mask, aim: c.aim, step, end: kind, secs, turns: c.turn, sus: Math.round(c.sus), lines: c.lines.slice(-40) };
    b.past = [row, ...b.past].slice(0, 12);
    line(m, `${nameOf(a, r)}, ${city}: ${AIMS[c.aim].label}, ${step} su 3`, kind === "smascherato" ? "no" : step ? "ok" : "info");
    dirty = true;
    return { kind, row, step, gains, phrase: got };
  }

  // ---------------------------------------------------------------- le spie
  function ringView(a: AgentDoc, x: RingS): RingView {
    const t = ringById.get(x.id)!;
    const r = x.pid ? res(x.pid) : null;
    return { id: x.id, pid: x.pid, from: r ? nameOf(a, r) : "Numero sconosciuto", trade: r ? people.tradeOf(r).label : "", city: r ? people.townOf(r).city : "", face: r ? faceOf(r) : null, text: t.text.replaceAll("{q}", x.q ? res(x.q).name : ""), back: now() - x.at > 6 * H, opts: t.opts.map((o) => ({ id: o.id, label: o.label, note: o.eff.cr && o.eff.cr < 0 ? fmtCr(-o.eff.cr) : null, why: o.eff.cr && a.credits < -o.eff.cr ? `servono ${fmtCr(-o.eff.cr)}` : null })) };
  }
  function effect(a: AgentDoc, m: Me, x: RingS, e: REff): string[] {
    const out: string[] = [];
    const r = x.pid ? res(x.pid) : null;
    if (r && e.trust) { const n = now() - x.at > 6 * H && e.trust > 1 ? Math.ceil(e.trust / 2) : e.trust; if (!known(a, r.id)) { if (n > 0) people.meet(a, r.id, n), out.push(`adesso conosci ${r.name}`); } else people.addTrust(a, r.id, n), out.push(`${r.name}: fiducia ${sgn(n)}`); }
    if (e.meet && x.q) { const q = res(x.q); if (!known(a, q.id)) people.meet(a, q.id, 5), out.push(`adesso conosci ${q.name}`); }
    if (e.cr) { if (e.cr > 0) out.push(cash(a, m, e.cr)); else { const n = Math.min(a.credits, -e.cr); a.credits -= n; m.book.spent += n; out.push(`−${fmtCr(n)}`); } }
    if (e.xp) a.xp += e.xp, out.push(`+${e.xp} XP`);
    if (e.fame) game.addFame(a, e.fame), out.push(`fama ${sgn(e.fame)}`);
    if (e.ethics) a.ethics = clamp(a.ethics + e.ethics, -100, 100), out.push(`etica ${sgn(e.ethics)}`);
    if (e.heat && (e.heat > 0 || a.heat >= 1)) { const d = Math.min(a.heat, -e.heat); a.heat -= d; out.push(`calore −${Math.round(d)}`); }
    if (e.tap) heatLine(a, m, e.tap), out.push(e.tap < 0 ? "chi ascolta sulla linea si rilassa" : "sulla linea c'è più attenzione");
    if (e.gift) out.push(people.gift(a, e.gift));
    if (e.near) { const n = people.near(a, people.townOf(r ?? RESIDENTS[0]!), e.near); if (n) out.push(`${n === 1 ? "un nodo nuovo" : `${n} nodi nuovi`} sulla mappa`); }
    if (e.news && r) out.push(news(a, r));
    if (e.mask && !m.masks.includes(e.mask)) m.masks.push(e.mask), stat(a, "learn"), out.push(`una voce nuova: ${MASKS[e.mask].label}`);
    return out;
  }

  // ---------------------------------------------------------------- viste
  const moodOf = (c: Live): CallView["mood"] => (c.sus >= 72 ? "brusco" : c.sus >= 45 ? "teso" : c.bel >= 50 ? "curioso" : "sereno");
  function callView(a: AgentDoc, m: Me, c: Live): CallView {
    const r = res(c.pid);
    const t = people.townOf(r);
    const cu = m.kit.cuffia;
    const secs = m.easy ? null : SECS + extraSecs(cu);
    const q = c.beat.quiz;
    return {
      pid: c.pid, name: known(a, c.pid) ? r.name : null, trade: people.tradeOf(r).label, city: t.city, clock: people.clock(t), hour: people.hourAt(t.x), sky: people.skyNow(t), face: faceOf(r), scene: c.scene, seed: c.seed, mask: c.mask, aim: c.aim,
      bel: Math.round(c.bel), sus: cu >= 1 ? Math.round(c.sus) : null, band: c.sus >= 80 ? 3 : c.sus >= 55 ? 2 : c.sus >= 30 ? 1 : 0, mood: moodOf(c), turn: c.turn, turns: TURNS_MAX, step: c.step, gate: GATES[c.step] ?? 101,
      beat: { kind: cu >= 3 || c.beat.exit || c.beat.kind === "prova" ? c.beat.kind : null, text: c.beat.text, secs, left: secs === null ? null : Math.max(0, secs - (now() - c.turnAt) / 1000), exit: c.beat.exit, quiz: q ? { topic: q.topic, opts: q.opts.map((o) => ({ ...o, known: q.known && o.id === q.right })) } : null, cut: c.cut },
      lines: c.lines.slice(-14), hints: c.hints, got: AIMS[c.aim].steps.slice(0, c.step), easy: m.easy,
    };
  }
  function jobView(j: JobS): JobView {
    const c = res(j.client), r = res(j.pid);
    return { id: j.id, client: { id: c.id, name: c.name, face: faceOf(c) }, pid: j.pid, who: { name: r.name, trade: people.tradeOf(r).label, city: people.townOf(r).city, face: faceOf(r) }, aim: j.aim, step: j.step, rule: j.rule, mask: j.mask, text: j.text, cr: j.cr, done: j.done };
  }
  function hardView(a: AgentDoc, m: Me): HardView {
    const r = hardOf();
    return { pid: r.id, name: nameOf(a, r), trade: people.tradeOf(r).label, city: people.townOf(r).city, face: faceOf(r), got: m.hard.n === weekN() ? m.hard.got : 0, tried: m.day.hard, until: ((weekN() + 1) * 7 - 3) * DAY, cr: 220, text: HARDTEXT[weekN() % HARDTEXT.length]! };
  }
  const teacher = (a: AgentDoc, k: MaskId) => RESIDENTS.find((r) => MASKS[k].teach.includes(people.tradeOf(r).id) && people.trust(a, r.id) >= 30) ?? null;
  function view(a: AgentDoc, look?: unknown): CallsView {
    const m = meOf(a);
    const asked = typeof look === "string" && known(a, look) ? residentById.get(look) : undefined;
    ripen(a, m);
    const home = w.shops.home(a);
    const t = people.townOf(RESIDENTS.find((r) => people.townOf(r).city === home.city) ?? RESIDENTS[0]!);
    const pals = Object.entries(w.crowd.state.know[a.id] ?? {}).sort((x, y) => y[1].t - x[1].t).slice(0, 30).map(([id]) => res(id)).filter(Boolean);
    const extra = [...(asked ? [asked] : []), ...m.day.jobs.filter((j) => !j.done).map((j) => res(j.pid)), hardOf(), ...Object.keys(m.grudge).slice(-6).map(res), ...bookOf(a)];
    const people2 = [...new Set([...extra, ...pals])];
    return {
      now: now(), open: m.open, hour: people.hourAt(t.x), sky: people.skyNow(t), city: home.city, coins: COINS - m.day.used, coinsMax: COINS, easy: m.easy, kit: m.kit, setup: m.setup, owned: m.owned,
      masks: MASK_IDS.map((id) => ({ id, have: m.masks.includes(id), level: masteryOf(m.skill[id] ?? 0), teacher: m.masks.includes(id) ? null : (teacher(a, id)?.name ?? null), burnt: Object.entries(m.burnt).filter(([k, u]) => k.startsWith(`${id}@`) && u > now()).map(([k]) => k.split("@")[1]!) })),
      call: m.call ? callView(a, m, m.call) : null, tap: Math.round(m.tap), tapped: m.tapped ? { ...m.tapped, opts: tapOpts(a, m) } : null, hush: m.hush,
      rings: m.day.rings.filter((x) => !x.done && x.at <= now()).map((x) => ringView(a, x)), jobs: m.day.jobs.map(jobView), hard: hardView(a, m), people: people2.map((r) => numRow(a, m, r)),
      shift: m.shift ? { spec: m.shift.spec, lines: m.shift.spec.calls.map((c) => DESK[c.to][c.line]!) } : null, shifts: Math.max(0, SHIFTS - m.day.shifts), shiftWhy: m.call ? "prima chiudi la telefonata" : now() < m.hush ? "il quadro è spento" : m.day.shifts >= SHIFTS ? "per oggi i turni sono coperti" : null,
      phrases: m.book.phrases.map((id) => ({ id, text: phraseText(id) })), phraseMax: PHRASES, book: m.book,
    };
  }
  const reply = (a: AgentDoc, says: string, gains: string[] = [], bad = false, x: { end?: CallEnd | null; shift?: ShiftResult } = {}): CallsReply => { touch(a); return { says, gains, bad, view: view(a), ...(x.end ? { end: x.end } : {}), ...(x.shift ? { shift: x.shift } : {}) }; };
  function pulseOf(a: AgentDoc): CallsPulse {
    const m = state.me[a.id];
    if (!m?.open) return null;
    return { rings: m.day.d === today() ? m.day.rings.filter((x) => !x.done && x.at <= now()).length : 0, tapped: Boolean(m.tapped && m.tapped.until > now()), live: Boolean(m.call) };
  }

  // ---------------------------------------------------------------- azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "view");
    const no = (error: string): R => ({ ok: false, error });
    const ok = (says: string, gains: string[] = [], bad = false, x: { end?: CallEnd | null; shift?: ShiftResult } = {}): R => ({ ok: true, data: reply(a, says, gains, bad, x) });
    if (p.dev !== undefined && dev()) return devAct(a, m, p);
    if (cmd === "view") return { ok: true, data: { says: "", gains: [], bad: false, view: view(a, p.pid) } satisfies CallsReply };
    if (cmd === "open") { if (m.open) return no("il quadro è già acceso"); m.open = true; line(m, "Hai riacceso il vecchio centralino.", "ok"); return ok("Trentadue spie, sessanta spine, un odore di polvere calda. Poi una luce si accende da sola."); }
    if (!m.open) return no("prima accendi il quadro");
    if (cmd === "easy") { m.easy = !m.easy; return ok(""); }
    if (cmd === "dial") { if (!has(MASKS, p.mask)) return no("scegli una voce"); if (!has(AIMS, p.aim)) return no("scegli che cosa cerchi"); return dial(a, m, String(p.pid ?? ""), p.mask, p.aim); }
    if (["say", "fact", "ask", "bye", "hint"].includes(cmd)) {
      const c = m.call;
      if (!c) return no("non c'è nessuno in linea");
      if (cmd === "say") { if (!has(HOW, p.how)) return no("scegli come rispondere"); if (c.cut.includes(p.how)) return no("quella risposta l'hai già scartata"); return ok("", [], false, { end: say(a, m, c, p.how) }); }
      if (cmd === "fact") { if (!c.beat.quiz?.opts.some((o) => o.id === p.id)) return no("non te l'ha chiesto"); return ok("", [], false, { end: answer(a, m, c, String(p.id)) }); }
      if (cmd === "ask") { if (c.step >= 3) return no("ti ha già detto tutto"); if (c.bel < GATES[c.step]!) return no("è presto: non si fida abbastanza"); return ok("", [], false, { end: ask(a, m, c) }); }
      if (cmd === "hint") {
        if (c.hints < 1) return no("il nastro è finito");
        const l = (Object.keys(HOW) as How[]).filter((h) => !c.cut.includes(h)).map((h) => [h, judge(c.beat.kind, h, res(c.pid).temper)] as const).sort((x, y) => x[1].bel - x[1].sus - (y[1].bel - y[1].sus));
        if (l.length <= 2) return no("più di così il nastro non dice");
        c.hints -= 1;
        c.cut.push(l[0]![0]);
        stat(a, "rewind");
        return ok("");
      }
      return ok("", [], false, { end: finish(a, m, c.beat.exit ? "pulito" : "brusco") });
    }
    if (cmd === "ring") {
      if (m.call) return no("hai già una telefonata aperta");
      const x = m.day.rings.find((q) => q.id === p.id && !q.done && q.at <= now());
      const t = x && ringById.get(x.id)!;
      const o = t && t.opts.find((q) => q.id === p.opt);
      if (!x || !o) return no("quella spia si è spenta");
      if (o.eff.cr && o.eff.cr < 0 && a.credits < -o.eff.cr) return no(`servono ${fmtCr(-o.eff.cr)}`);
      ripen(a, m);
      x.done = true;
      const good = o.eff.odds === undefined || Math.random() < o.eff.odds;
      if (!m.seen.includes(x.id)) m.seen.push(x.id);
      if (m.seen.length >= RINGS.length) m.seen = [];
      m.book.answered += 1;
      stat(a, "ring");
      stat(a, `tale:${x.id}`);
      const name = x.q ? res(x.q).name : "";
      return ok((good ? o.say : o.eff.ko!).replaceAll("{q}", name), effect(a, m, x, good ? o.eff : (o.eff.bad ?? {})), !good);
    }
    if (cmd === "tap") {
      if (!m.tapped) return no("sulla linea non c'è nessuno");
      const o = tapOpts(a, m).find((x) => x.id === p.id);
      if (!o) return no("scegli che cosa fare");
      if (o.why) return no(o.why);
      if (o.id === "recita") {
        const good = Math.random() < 0.6;
        if (!good) { m.tapped.until = Math.min(m.tapped.until, now() + 2 * H); game.addHeat(a, 3, "la Guardia non ha creduto alla recita"); return ok(TAPSAY.recitano![0]!, ["la Guardia ascolta ancora"], true); }
        stat(a, "act");
        a.xp += 12;
      }
      m.tapped = null;
      m.tap = o.id === "taci" ? 20 : o.id === "cambia" ? 25 : 15;
      const gains = ["la linea è pulita"];
      if (o.id === "cambia") spend(a, m, swapCost(m)), gains.push(`−${fmtCr(swapCost(m))}`), stat(a, "swap");
      if (o.id === "taci") (m.hush = now() + 4 * H), gains.push("il quadro riparte fra quattro ore"), stat(a, "quiet");
      if (o.id === "recita") gains.push("+12 XP");
      if (o.id === "amico") { const f = friend(a)!; people.addTrust(a, f.id, -10); gains.push(`${f.name}: fiducia −10`); stat(a, "insider"); }
      return ok(TAPSAY[o.id]![0]!, gains);
    }
    if (cmd === "learn") {
      if (!has(MASKS, p.id)) return no("questa voce non esiste");
      if (m.masks.includes(p.id)) return no("questa voce la sai già fare");
      const t = teacher(a, p.id);
      const d = MASKS[p.id];
      if (!t) { const e = spend(a, m, d.cost); if (e) return no(e); }
      m.masks.push(p.id);
      stat(a, "learn");
      if (t) stat(a, "taught");
      return ok(t ? `${t.name} ti insegna: come si respira, dove si ride, quando si tossisce.` : "Una settimana di prove davanti allo specchio, in una notte sola.", [`una voce nuova: ${d.label}`, ...(t ? [] : [`−${fmtCr(d.cost)}`])]);
    }
    if (cmd === "kit") {
      if (!has(KIT, p.id)) return no("attrezzo sconosciuto");
      const next = KIT[p.id].steps[m.kit[p.id] + 1];
      if (!next) return no("di meglio non ce n'è");
      const e = spend(a, m, next.cost);
      if (e) return no(e);
      m.kit[p.id] += 1;
      stat(a, "kit");
      return ok(next.note, [`−${fmtCr(next.cost)}`]);
    }
    if (cmd === "setup") {
      const k = p.k as SetKey;
      if (!SET_KEYS.includes(k) || !has(SETUP[k].opts, p.id)) return no("questo arredo non esiste");
      const o = SETUP[k].opts[p.id]!;
      if (o.cost && !m.owned.includes(`${k}.${p.id}`)) { const e = spend(a, m, o.cost); if (e) return no(e); m.owned.push(`${k}.${p.id}`); stat(a, "set"); }
      m.setup[k] = p.id;
      return ok("");
    }
    if (cmd === "shift") {
      const why = view(a).shiftWhy;
      if (why) return no(why);
      m.shift = { spec: shiftSpec(Math.floor(Math.random() * 2 ** 31), m.kit.cuffia), at: now() };
      return ok("");
    }
    if (cmd === "shiftEnd") {
      if (!m.shift) return no("non c'è nessun turno");
      if (!isShiftInput(p.input)) return no("non si capisce che cosa hai collegato");
      if (!dev() && now() - m.shift.at < m.shift.spec.secs * 800) return no("il turno non è ancora finito");
      const { spec } = m.shift;
      const r = judgeShift(spec, p.input);
      m.shift = null;
      m.day.shifts += 1;
      const b = m.book;
      b.shifts += 1; b.shiftBest = Math.max(b.shiftBest, r.score); b.plugged += r.ok; b.crossed += r.wrong;
      stat(a, "shift"); stat(a, "plug", r.ok); stat(a, "cross", r.wrong); peak(a, "run", r.best);
      if (r.score >= 75) stat(a, "shift75");
      if (r.score >= 92) stat(a, "shift92");
      if (!r.wrong && !r.lost) stat(a, "shiftall");
      const heard = spec.calls.filter((_, i) => r.marks[i] === 2).filter((c) => phrase(a, m, `s:${c.to}:${c.line}`)).length;
      const xp = 6 + Math.round(r.score / 6);
      a.xp += xp;
      const gains = [cash(a, m, 20 + Math.round(r.score * 0.9)), `+${xp} XP`];
      if (heard) gains.push(heard === 1 ? "una frase nuova nel quaderno" : `${heard} frasi nuove nel quaderno`);
      line(m, `Un turno alle spine: ${r.score} su 100`, r.score >= 50 ? "ok" : "no");
      return ok(SHIFTSAY[r.score >= 92 ? "top" : r.score >= 70 ? "good" : r.score >= 40 ? "mid" : "bad"]![0]!, gains, r.score < 40, { shift: r });
    }
    if (cmd === "shiftQuit") { if (m.shift) (m.shift = null), (m.day.shifts += 1); return ok("Hai lasciato il posto al turno dopo."); }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- il tempo che passa
  game.onPulse.push(() => { for (const [id, m] of Object.entries(state.me)) { const a = game.agents.get(id); if (a && m.tapped && now() > m.tapped.until) cool(a, m); } });
  game.callsPulse = pulseOf;

  function devAct(a: AgentDoc, m0: Me, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = p.reset ? meOf(a) : m0;
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (typeof p.call === "string" && m.call) Object.assign(m.call, JSON.parse(p.call));
    if (typeof p.beat === "string" && m.call) (m.call.beat = { kind: p.beat as BeatKind, text: BEAT[p.beat as "dubbio"]?.[0] ?? "?", quiz: null, exit: p.beat === "congedo" }), (m.call.turnAt = now());
    if (p.quiz && m.call) m.call.beat = { kind: "prova", text: "?", quiz: quizFor(a, m, res(m.call.pid)), exit: false };
    if (p.fresh) newDay(a, m);
    if (p.ripe) for (const x of m.day.rings) x.at = Math.min(x.at, now());
    if (typeof p.ring === "string") m.day.rings.push({ id: p.ring, at: now(), pid: null, q: null, done: false });
    if (typeof p.tap === "number") (m.tap = 0), heatLine(a, m, p.tap / LINE_CUT[m.kit.linea]!);
    const awake = RESIDENTS.filter((r) => pickup(a, r) === "risponde").map((r) => r.id);
    dirty = true;
    return { ok: true, data: { m, awake, right: m.call?.beat.quiz?.right ?? null, temper: m.call ? res(m.call.pid).temper : null, day: localDay(people.townOf(RESIDENTS[0]!).x, now()) } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "calls" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("calls", "state", state);
    },
    state, view, pickup,
    /** Che cosa fa oggi una persona, visto da un'altra parte (server/van.ts). */
    plan(a: AgentDoc, pid: string, ms: number) { const f = (meOf(a).file[pid] ??= {}); f.plan = Math.max(f.plan ?? 0, now() + ms); dirty = true; },
  };
}
void AIM_IDS, KIT_KEYS;
