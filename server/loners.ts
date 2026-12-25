// I tre della rivista (regole in shared/loners.ts, parole in server/loners-text.ts): girano il mondo con il loro furgone, una strada alla
// volta, e ogni due giorni stampano un numero con quello che nel mondo è successo davvero. Dove sono loro, si può bussare.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installOnAir } from "./onair.ts";
import type { installTravel } from "./travel.ts";
import type { installVan } from "./van.ts";
import { WEATHER } from "../shared/crowd.ts";
import { fmtCr } from "../shared/rules.ts";
import { ROADS, SENSES, SPOTS, kmOf, roadsFrom, type Sense, type SpotId } from "../shared/van.ts";
import {
  AD_CR, ANGLES, COPY_CR, DAY_ISSUE, DEPTH, KEEP, LONE_IDS, SUB_CR, SUB_N, TITLE, WAYS, WAY_IDS, blankLoneBook, isLone,
  type Angle, type Issue, type LoneBook, type LoneId, type LoneJob, type LonePulse, type LoneReply, type LoneView, type Piece, type ProofLine, type Tale, type Way,
} from "../shared/loners.ts";
import { ADTEXT, ANAGRAMS, ANA_OPTS, ANNUNCI, BOSS, CRANKS, DUNSAY, FERRO, FOES, FOTO, HIDDEN, JOBEND, JOBSAY, LETTERE, LONEJOBS, NAME, PUBLIC, RIGHTPROOF, SOLDSAY, STORYTEXT, TOPICS, TRICKSAY, VOCE, WRONGPROOF } from "./loners-text.ts";
import { LONERS, RESIDENTS, hash, isLoner, residentById, townByName } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Dun = { room: number; hp: number; gold: number; foe: number; last: { die: number; ok: boolean; say: string } | null };
type Me = {
  have: number[]; read: number[]; lead: number[]; air: number[]; ana: number[]; sub: number; tales: Tale[]; said: string[]; gone: string[]; proof: { lines: ProofLine[]; wrong: number; out: number[] } | null;
  day: { d: number; proofs: number; dun: boolean; trick: boolean; card: boolean }; dun: Dun | null; trick: Sense | null; book: LoneBook;
};
type Place = { city: string; road: { to: string; at: number; until: number } | null; leave: number; since: number; past: string[] };
type State = { me: Record<string, Me>; place: Place; issues: Issue[]; run: number; runs: number[]; next: { pid: string | null; by: string; angle: Angle; city: string; spot: SpotId }[]; ad: { city: string; by: string } | null };

const now = () => Date.now();
const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const dev = () => process.env.AETHER_DEV === "1";
const fast = () => process.env.AETHER_FAST === "1";
const numberOf = (d: number) => Math.floor(d / DAY_ISSUE) - 10200;
const sgn = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
const TALES = 6;

export function installLoners(game: Game, w: { crowd: ReturnType<typeof installCrowd>; travel: ReturnType<typeof installTravel>; onair: ReturnType<typeof installOnAir>; van: ReturnType<typeof installVan> }) {
  const people = w.crowd.api;
  const town = (c: string) => townByName.get(c)!;
  const start = "New York";
  const state: State = { me: {}, place: { city: start, road: null, leave: now() + 9 * H, since: now(), past: [start] }, issues: [], run: 1400, runs: [], next: [], ad: null, ...(game.store.get<Partial<State>>("loners", "state") ?? {}) };
  let dirty = false;
  const blank = (): Me => ({ have: [], read: [], lead: [], air: [], ana: [], sub: 0, tales: [], said: [], gone: [], proof: null, day: { d: 0, proofs: 0, dun: false, trick: false, card: false }, dun: null, trick: null, book: blankLoneBook() });
  const meOf = (a: AgentDoc): Me => {
    let m = state.me[a.id];
    // la copia trovata nel cassetto del cruscotto
    if (!m) { m = state.me[a.id] = blank(); const old = state.issues.at(-1); if (old) m.have.push(old.n); dirty = true; }
    if (m.day.d !== today()) m.day = { d: today(), proofs: 0, dun: false, trick: false, card: false };
    m.tales = m.tales.filter((t) => t.at > now() - 8 * DAY);
    return m;
  };
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `lg:${k}`, n); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 24); };
  const cash = (a: AgentDoc, m: Me, n: number) => { a.credits += n; m.book.earned += n; game.bump(a, "earned", n); return `+${fmtCr(n)}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const spend = (a: AgentDoc, n: number): string | null => { if (a.credits < n) return `servono ${fmtCr(n)}`; a.credits -= n; return null; };
  const known = (a: AgentDoc) => people.met(a, "l01");
  const like = (a: AgentDoc, id: LoneId, n: number) => { if (people.met(a, id)) people.addTrust(a, id, n); else if (n > 0) people.meet(a, id, n + 3); return `${NAME[id]}: fiducia ${sgn(n)}`; };
  const all = (a: AgentDoc, n: number) => { const first = !known(a); for (const id of LONE_IDS) like(a, id, n); const m = meOf(a); if (first) stat(a, "met"), (m.book.met = now()), line(m, "Hai conosciuto i tre della rivista.", "ok"); seenIn(a, m); return first ? "adesso conosci John, Melvin e Ringo" : `i tre della rivista: fiducia ${sgn(n)}`; };
  const seenIn = (a: AgentDoc, m: Me) => { const c = state.place.city; if (!m.book.cities.includes(c)) m.book.cities.push(c), stat(a, "city"); };
  const isHere = (a: AgentDoc) => !state.place.road && w.travel.cityNow(a) === state.place.city;

  // ---------------------------------------------------------------- la strada
  const wheel = () => people.loners(state.place.city, state.place.road ? `la strada per ${state.place.road.to}` : null);
  /** Il primo passo verso una città lontana. */
  function toward(from: string, to: string): string | null {
    const prev = new Map<string, string>([[from, from]]);
    const q = [from];
    for (let c = q.shift(); c !== undefined; c = q.shift()) {
      if (c === to) { while (prev.get(c) !== from) c = prev.get(c)!; return c; }
      for (const r of roadsFrom(c)) if (!prev.has(r.to)) prev.set(r.to, c), q.push(r.to);
    }
    return null;
  }
  function roll() {
    const p = state.place;
    if (p.road) {
      if (now() < p.road.until) return;
      p.city = p.road.to; p.road = null; p.since = now(); p.past = [p.city, ...p.past].slice(0, 9);
      const came = state.ad?.city === p.city;
      p.leave = now() + (state.ad && !came ? 9 * MIN : (14 + Math.random() * 14) * H);
      if (came) { const a = game.agents.get(state.ad!.by); if (a) game.out.toast(a.id, `Hanno letto il tuo annuncio: il furgone della rivista è a ${p.city}.`, "ok"); state.ad = null; }
      wheel(); dirty = true;
      return;
    }
    if (now() < p.leave) return;
    const near = roadsFrom(p.city).map((r) => r.to);
    if (!near.length) { p.leave = now() + DAY; return; }
    const fresh = near.filter((c) => !p.past.includes(c));
    const to = (state.ad ? toward(p.city, state.ad.city) : null) ?? pick(fresh.length ? fresh : near);
    const ms = fast() ? 400 : state.ad ? 11 * MIN : Math.round(50 * MIN + Math.min(9000, kmOf(town(p.city), town(to))) * 500);
    p.road = { to, at: now(), until: now() + ms };
    for (const [id, m] of Object.entries(state.me)) { m.proof = null; const a = game.agents.get(id); if (a) game.dirty.add(id); }
    wheel(); dirty = true;
  }

  // ---------------------------------------------------------------- la rivista
  const seq = <T>(l: readonly T[], n: number, k = 7): T => l[(n * k) % l.length]!;
  function write(n: number): Issue {
    const seed = hash(`ts:${n}`);
    const home = state.place.city;
    const some = (i: number) => RESIDENTS[hash(`${seed}:${i}`) % RESIDENTS.length]!;
    const pieces: Piece[] = [];
    let cover = seq(CRANKS, n, 5);
    const sold = state.next.splice(0, 3);
    for (const s of sold) {
      const r = s.pid ? residentById.get(s.pid) : null;
      const a = game.agents.get(s.by);
      const [t, x] = STORYTEXT[s.angle]!;
      const f = (q: string) => q.replace("{c}", s.city).replace("{s}", SPOTS[s.spot].label).replace("{p}", r?.name ?? "Qualcuno");
      pieces.push({ by: "lettore", k: "inchiesta", title: f(t), text: f(x), city: s.city, pid: s.angle === "coperto" ? undefined : r?.id, sign: a?.handle });
    }
    if (pieces.length) (pieces[0]!.k = "copertina"), (cover = { cover: sold[0]!.angle === "coperto" ? "occhio" : "volto", by: "l01", title: pieces[0]!.title, text: pieces[0]!.text });
    else pieces.push({ by: cover.by, k: "copertina", title: cover.title, text: cover.text, city: home });
    // quello che è successo davvero, da quando è uscito l'ultimo numero
    const feed = game.meta.feed.filter((x) => x.at > now() - 3 * DAY && !x.text.includes(TITLE));
    const heads = ["Quello che gli altri mettono a pagina nove", "Succede, e non è un caso", "Il comunicato diceva un'altra cosa", "Una breve che breve non è"];
    for (let i = 0; i < 2 && feed.length; i += 1) { const x = feed.splice(hash(`${seed}f${i}`) % feed.length, 1)[0]!; pieces.push({ by: "l01", k: "mondo", title: heads[(n + i) % heads.length]!, text: x.text }); }
    const g = people.gossip();
    if (g) pieces.push({ by: "l01", k: "mondo", title: `Sentito a ${g.city}`, text: g.text, city: g.city });
    const seen = some(1), [ft, fx] = seq(FOTO, n);
    pieces.push({ by: "l02", k: "foto", title: ft!, text: fx!.replace("{c}", people.townOf(seen).city), city: people.townOf(seen).city });
    const [rt, rx] = seq(FERRO, n, 3);
    pieces.push({ by: "l03", k: "ferro", title: rt!, text: rx! });
    const [vt, vx] = seq(VOCE, n, 2), sign = seq(ANAGRAMS, n, 3);
    pieces.push({ by: "x", k: "voce", title: vt!, text: vx!, sign });
    for (const i of [2, 3]) { const r = RESIDENTS[(hash(`lettera:${n}`) + i * 151) % RESIDENTS.length]!, [t, x] = seq(LETTERE, n * 2 + i, 3), c = people.townOf(r).city; pieces.push({ by: "lettore", k: "lettera", title: t!.replace("{c}", c), text: x!.replace("{c}", c), sign: r.name, pid: r.id, city: c }); }
    if (state.ad) pieces.push({ by: "lettore", k: "annuncio", title: "", text: ADTEXT.replace("{c}", state.ad.city) });
    for (const i of [0, 1, 2]) pieces.push({ by: "lettore", k: "annuncio", title: "", text: seq(ANNUNCI, n * 3 + i, 1) });
    const opts = ANA_OPTS.map((x, i) => [hash(`${seed}o${i}`), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    return { n, at: now(), cover: cover.cover, title: cover.title, seed, pieces, anagram: { sign, opts, right: opts.indexOf(HIDDEN) } };
  }
  function press(force = false) {
    const n = force ? (state.issues[0]?.n ?? numberOf(today())) + 1 : numberOf(today());
    if (!force && (state.issues[0]?.n ?? -1) >= n) return;
    const first = !state.issues.length;
    if (first) state.issues.push(write(n - 1));
    const x = write(n);
    state.issues = [x, ...state.issues].slice(0, KEEP);
    state.run = Math.round(clamp(state.run * 0.97 + 45 + (hash(`run${n}`) % 60), 900, 90000));
    state.runs = [...state.runs, state.run].slice(-24);
    for (const [id, m] of Object.entries(state.me)) {
      const a = game.agents.get(id);
      if (!a || m.sub < 1) continue;
      m.sub -= 1; m.have.push(n);
      game.out.toast(id, `${TITLE}, numero ${n}: «${x.title}». La tua copia è arrivata.`, "info");
      if (!m.sub) game.out.toast(id, `L'abbonamento a ${TITLE} è finito.`, "warn");
      game.dirty.add(id);
    }
    if (!first) game.feed(`È uscito il numero ${n} di ${TITLE}: «${x.title}».`, "sys");
    dirty = true;
  }

  // ---------------------------------------------------------------- lavori, bozze, sotterraneo
  function jobsOf(a: AgentDoc, m: Me): LoneJob[] {
    const p = state.place;
    if (p.road) return [];
    const near = roadsFrom(p.city).filter((r) => !r.road.ferry);
    const l = near.length ? near : roadsFrom(p.city);
    if (!l.length) return [];
    const z = hash(`${a.id}:${p.since}`) >>> 3;
    return ["trasporto", "fragile", "passaggio"].map((k, i) => {
      const pool = LONEJOBS.filter((j) => j.kind === k);
      const j = pool[(z >>> i) % pool.length]!;
      const to = l[(z >>> (i * 3)) % l.length]!.to;
      const id = `lone:${p.since}:${i}`;
      return { id, kind: j.kind, who: j.who, text: j.text.replace("{c}", to), to, cells: j.cells, cr: j.cr + Math.round(Math.min(200, kmOf(town(p.city), town(to)) * 0.03) / 5) * 5, taken: m.gone.includes(id), why: w.van.jobWhy(a, p.city, j.cells) };
    });
  }
  function proofSheet(): Me["proof"] {
    const make: (() => [string, string, string])[] = [
      () => { const t = town(pick(ROADS).a), s = people.skyNow(t); const other = pick((Object.keys(WEATHER) as (keyof typeof WEATHER)[]).filter((x) => x !== s)); return [`A ${t.city}, in questo momento: ${WEATHER[s]}.`, `A ${t.city}, in questo momento: ${WEATHER[other]}.`, "il cielo si vede dalla pagina della città"]; },
      () => { const r = pick(RESIDENTS), c = people.townOf(r).city, o = pick(RESIDENTS.filter((x) => people.townOf(x).city !== c)); return [`${r.name} vive a ${c}.`, `${r.name} vive a ${people.townOf(o).city}.`, "le strade delle città, porta per porta"]; },
      () => { const r = pick(ROADS), far = pick(ROADS.filter((x) => ![r.a, r.b].includes(x.a) && !roadsFrom(r.a).some((y) => y.to === x.a))); return [`Da ${r.a} a ${r.b} si va senza tappe.`, `Da ${r.a} a ${far.a} si va senza tappe.`, "la carta delle strade"]; },
      () => { const t = pick([...townByName.values()].filter((x) => x.nodes.length > 2)), n = pick(t.nodes), o = pick([...townByName.values()].filter((x) => x.city !== t.city && !x.nodes.some((y) => y.org === n.org))); return [`${n.org}: la sede è a ${t.city}.`, `${n.org}: la sede è a ${o.city}.`, "la mappa del Reticolo"]; },
    ];
    const wrong = Math.floor(Math.random() * 4);
    const lines = [...make].sort(() => Math.random() - 0.5).map((f, i) => { const [ok, ko, where] = f(); return { text: i === wrong ? ko : ok, where }; });
    return { lines, wrong, out: [] };
  }
  const needOf = (d: Dun): Record<Way, number> => { const l = d.room >= DEPTH - 1 ? [5, 4, 4] : FOES[d.foe]!.need; return Object.fromEntries(WAY_IDS.map((k, i) => [k, clamp(l[i]! + (d.room >= 4 && d.room < DEPTH - 1 ? 1 : 0), 2, 6)])) as Record<Way, number>; };
  const prizeOf = (room: number) => (room >= DEPTH - 1 ? 140 : 12 + room * 9);
  function dunEnd(a: AgentDoc, m: Me, how: "die" | "out" | "win"): string[] {
    const d = m.dun!;
    const gold = how === "die" ? Math.floor(d.gold / 2) : d.gold;
    m.dun = null; m.day.dun = true;
    m.book.dun += 1; m.book.deep = Math.max(m.book.deep, d.room); m.book.gold += gold;
    stat(a, "dun"); if (how === "win") stat(a, "boss"); if (how === "win" && d.hp === 3) stat(a, "flawless"); stat(a, "gold", gold);
    line(m, how === "win" ? "Il drago si è abbonato." : `Il sotterraneo: ${d.room} ${d.room === 1 ? "stanza" : "stanze"}`, how === "die" ? "no" : "ok");
    return [...(gold ? [cash(a, m, gold)] : []), xp(a, 4 + d.room * 3), like(a, "l03", 2 + Math.floor(d.room / 2))];
  }

  // ---------------------------------------------------------------- vista
  const MAPXY = Object.fromEntries([...new Set(ROADS.flatMap((r) => [r.a, r.b]))].map((c) => { const t = town(c); return [c, [Math.round(t.x), Math.round(t.y)] as [number, number]]; }));
  const topicsAll = LONE_IDS.reduce((n, id) => n + TOPICS[id].length, 0);
  function view(a: AgentDoc): LoneView {
    const m = meOf(a);
    const p = state.place;
    const here = isHere(a);
    const met = known(a);
    const exact = here || m.sub > 0 || people.trust(a, "l01") >= 20 || state.ad?.by === a.id;
    const rumor = roadsFrom(p.city)[hash(`${p.since}`) % Math.max(1, roadsFrom(p.city).length)]?.to ?? p.city;
    const text = p.road ? (exact ? `In strada: da ${p.city} a ${p.road.to}, a settanta all'ora, in discesa.` : "Qualcuno li ha visti passare. Nessuno è d'accordo su dove.") : here ? `Sono qui, a ${p.city}. Il motore è ancora tiepido.` : exact ? `Fermi a ${p.city}.` : `Un lettore giura di averli visti dalle parti di ${rumor}.`;
    const t = town(p.city);
    const dayWhy = !here ? "bisogna essere dove sono loro" : !met ? "prima bussa" : null;
    const d = m.dun;
    return {
      now: now(), next: (Math.floor(today() / DAY_ISSUE) + 1) * DAY_ISSUE * DAY, run: state.run, runs: state.runs, sub: m.sub,
      issues: state.issues.map((x) => { const have = m.have.includes(x.n); return { n: x.n, at: x.at, cover: x.cover, title: x.title, seed: x.seed, have, read: m.read.includes(x.n), lead: m.lead.includes(x.n), air: m.air.includes(x.n), pieces: have ? x.pieces : null, anagram: have && x.anagram ? { sign: x.anagram.sign, opts: x.anagram.opts, done: m.ana.includes(x.n) } : null }; }),
      tales: m.tales.map((q) => { const r = residentById.get(q.pid)!; return { ...q, name: people.met(a, q.pid) ? r.name : people.tradeOf(r).label, face: { id: r.id, sex: r.sex }, spotName: SPOTS[q.spot as SpotId].label }; }),
      at: { exact, city: exact ? p.city : null, road: exact && p.road ? { from: p.city, to: p.road.to, until: p.road.until } : null, text, leave: exact && !p.road ? p.leave : null }, here, hour: people.hourAt(t.x), sky: people.skyNow(t), map: MAPXY,
      who: LONERS.map((r) => { const id = r.id as LoneId, s = people.slotNow(r), tr = people.trust(a, id); return { id, name: r.name, face: { id, sex: r.sex }, trade: r.trade.label, act: people.row(a, r).act, place: s.act === "viaggio" ? null : s.place, trust: tr, met, topics: TOPICS[id].map((q) => ({ id: q.id, label: q.label, said: m.said.includes(`${id}:${q.id}`), why: dayWhy ?? (tr < q.need ? `serve fiducia ${q.need}` : null) })) }; }),
      jobs: here && met ? jobsOf(a, m) : [], proof: m.proof && here ? { lines: m.proof.lines, out: m.proof.out } : null, proofs: Math.max(0, 3 - m.day.proofs),
      dun: d ? { room: d.room, hp: d.hp, gold: d.gold, foe: d.room >= DEPTH - 1 ? BOSS.text : FOES[d.foe]!.text, need: needOf(d), prize: prizeOf(d.room), last: d.last, boss: d.room >= DEPTH - 1 } : null, dunWhy: dayWhy ?? (m.day.dun ? "Ringo sta disegnando il prossimo piano: domani" : null),
      trick: m.trick, trickWhy: m.trick ? "quello di prima non l'hai ancora usato" : (dayWhy ?? (m.day.trick ? "per oggi la lezione è finita" : null)),
      ad: state.ad ? { city: state.ad.city, mine: state.ad.by === a.id } : null, adWhy: here ? "sono già qui" : state.ad ? "in ultima pagina c'è già un annuncio" : !m.sub && !met ? "gli annunci sono per chi è abbonato o li conosce" : !w.travel.cityNow(a) ? "prima fermati in una città" : null,
      book: m.book, topicsAll,
    };
  }

  // ---------------------------------------------------------------- azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "view");
    const no = (error: string): R => ({ ok: false, error });
    const ok = (says: string, gains: string[] = [], by: LoneId | null = null, bad = false): R => { touch(a); return { ok: true, data: { says, by, gains, bad, view: view(a) } satisfies LoneReply }; };
    if (p.dev !== undefined && dev()) {
      if (p.reset) delete state.me[a.id];
      if (typeof p.city === "string" && townByName.has(p.city)) state.place = { city: p.city, road: null, leave: now() + DAY, since: now(), past: [p.city] }, wheel();
      if (p.go) state.place.leave = 0, roll();
      if (p.land && state.place.road) state.place.road.until = 0, roll();
      if (p.press) press(true);
      if (typeof p.set === "string") Object.assign(meOf(a), JSON.parse(p.set));
      dirty = true;
      return { ok: true, data: { me: meOf(a), place: state.place, ad: state.ad, next: state.next, issue: state.issues[0] } };
    }
    if (cmd === "view") return { ok: true, data: { says: "", by: null, gains: [], bad: false, view: view(a) } satisfies LoneReply };
    const issue = state.issues.find((x) => x.n === p.n);
    if (cmd === "buy") {
      if (!issue) return no("quel numero è esaurito");
      if (m.have.includes(issue.n)) return no("ce l'hai già");
      const e = spend(a, COPY_CR); if (e) return no(e);
      m.have.push(issue.n); m.book.bought += 1; state.run += 1;
      return ok("Le dita ti restano nere per due giorni. È compreso nel prezzo.", [`−${fmtCr(COPY_CR)}`]);
    }
    if (cmd === "sub") {
      if (m.sub > SUB_N) return no("l'abbonamento è già lungo");
      const e = spend(a, SUB_CR); if (e) return no(e);
      m.sub += SUB_N; stat(a, "sub"); state.run += 5;
      const last = state.issues[0];
      if (last && !m.have.includes(last.n)) m.have.push(last.n), (m.sub -= 1);
      return ok("«Un abbonato!» «Vero?» «Con un nome!» «Falso, spero.» La prima copia parte subito.", [`−${fmtCr(SUB_CR)}`, "da adesso sai sempre dove sono"]);
    }
    if (cmd === "read" || cmd === "lead" || cmd === "air" || cmd === "ana") {
      if (!issue || !m.have.includes(issue.n)) return no("quel numero non ce l'hai");
      if (cmd === "read") { if (m.read.includes(issue.n)) return ok(""); m.read.push(issue.n); m.book.read += 1; stat(a, "read"); return ok("", [xp(a, 6)]); }
      if (cmd === "lead") {
        if (m.lead.includes(issue.n)) return no("quella pista l'hai già seguita");
        m.lead.push(issue.n);
        const n = people.near(a, town(issue.pieces[0]!.city ?? state.place.city), 2);
        stat(a, "lead");
        return ok(n ? "Fra le righe c'era un indirizzo. Fra gli indirizzi, un errore di stampa fatto apposta." : "La pista porta dove eri già. Arrivarci due volte vuol dire che è giusta.", [n ? `${n === 1 ? "un nodo nuovo" : `${n} nodi nuovi`} sulla mappa` : cash(a, m, 40), xp(a, 6)]);
      }
      if (cmd === "air") {
        if (m.air.includes(issue.n)) return no("l'hai già passata alla radio");
        m.air.push(issue.n);
        const on = w.onair.hear(a, issue.title, TITLE, "l01"); stat(a, "air"); state.run += 60;
        return ok(on ? "Il foglio è sul tavolo della tua radio, con una macchia di caffè al posto della firma." : "La tieni da parte: serve una radio, e quella è un'altra storia.", ["una notizia vera, buona per una radio"]);
      }
      if (m.ana.includes(issue.n) || !issue.anagram) return no("questa firma l'hai già sciolta");
      if (Number(p.i) !== issue.anagram.right) return ok("Le lettere non tornano. Ne avanza una, e ti guarda.", [], null, true);
      m.ana.push(issue.n); stat(a, "ana");
      return ok("Stesse lettere, altro ordine: chi scrive questa colonna si firma sempre così, e sempre in un altro modo.", [xp(a, 10), cash(a, m, 30)]);
    }
    if (cmd === "ad") {
      const why = view(a).adWhy; if (why) return no(why);
      const e = spend(a, AD_CR); if (e) return no(e);
      state.ad = { city: w.travel.cityNow(a)!, by: a.id }; state.place.leave = Math.min(state.place.leave, now() + 4 * MIN);
      m.book.ads += 1; stat(a, "ad");
      return ok(`«${ADTEXT.replace("{c}", state.ad.city)}» Lo leggeranno: leggono soltanto quella pagina.`, [`−${fmtCr(AD_CR)}`]);
    }
    // da qui in poi bisogna essere davanti al furgone
    if (!isHere(a)) return no("bisogna essere dove sono loro");
    if (cmd === "knock") {
      if (known(a)) return no("vi conoscete già");
      return ok("Da dentro: tre serrature, una catena, una discussione. Poi la porta scorre. «Chi ti manda?» «Nessuno.» «Risposta giusta.»", [all(a, 5), xp(a, 10)], "l01");
    }
    if (!known(a)) return no("prima bussa");
    seenIn(a, m);
    if (cmd === "topic") {
      if (!isLone(p.who)) return no("con chi?");
      const q = TOPICS[p.who].find((x) => x.id === p.id);
      if (!q) return no("di questo non si parla");
      if (people.trust(a, p.who) < q.need) return no(`serve fiducia ${q.need}`);
      const key = `${p.who}:${q.id}`;
      if (m.said.includes(key)) return ok(q.say, [], p.who);
      m.said.push(key); m.book.topics += 1; stat(a, "topic"); if (p.who === "l02" && q.id === "tango") stat(a, "tango");
      return ok(q.say, [like(a, p.who, 4), xp(a, 5)], p.who);
    }
    if (cmd === "sell") {
      const t = m.tales.find((x) => x.id === p.id);
      const how = p.how as Angle;
      if (!t) return no("quella storia non c'è più");
      if (!Object.hasOwn(ANGLES, how)) return no("scegli come raccontarla");
      m.tales = m.tales.filter((x) => x !== t);
      const r = residentById.get(t.pid)!;
      m.book.angles[how] += 1; stat(a, `angle:${how}`);
      if (how === "john" && !PUBLIC.has(people.tradeOf(r).id)) { a.ethics = clamp(a.ethics + 3, -100, 100); line(m, `${r.name}: John non l'ha pubblicata`); return ok(SOLDSAY.johnNo[1], [like(a, "l01", 7), "etica +3"], "l01"); }
      state.next.push({ pid: t.pid, by: a.id, angle: how, city: t.city, spot: t.spot as SpotId });
      m.book.sold += 1; stat(a, "sold"); state.run += how === "nome" ? 260 : 140;
      line(m, `Una storia da ${t.city}, nel prossimo numero`, "ok");
      if (how === "coperto") return ok(SOLDSAY.coperto[1], [cash(a, m, 120), like(a, "l02", 5), xp(a, 12)], "l02");
      if (how === "john") { game.addFame(a, 2); return ok(SOLDSAY.johnOk[1], [cash(a, m, 190), "fama +2", like(a, "l01", 6), xp(a, 16)], "l01"); }
      game.addFame(a, 3); a.ethics = clamp(a.ethics - 5, -100, 100); game.addHeat(a, 2, "una storia con nome e cognome");
      const gains = [cash(a, m, 260), "fama +3", "etica −5"];
      if (people.met(a, r.id)) people.addTrust(a, r.id, -12), gains.push(`${r.name}: fiducia −12`);
      return ok(SOLDSAY.nome[1], gains, "l01");
    }
    if (cmd === "job") {
      const j = jobsOf(a, m).find((x) => x.id === p.id);
      if (!j) return no("quel lavoro non c'è più");
      if (j.taken) return no("l'hai già preso");
      if (j.why) return no(j.why);
      w.van.addJob(a, { id: j.id, kind: j.kind, client: j.who, say: j.text, from: state.place.city, to: j.to, cells: j.cells, cr: j.cr });
      m.gone = [...m.gone, j.id].slice(-12);
      return ok(JOBSAY[j.who], ["un lavoro nel tuo furgone"], j.who);
    }
    if (cmd === "sheet") {
      if (m.proof) return ok("");
      if (m.day.proofs >= 3) return no("per oggi le bozze sono finite");
      m.proof = proofSheet(); m.day.proofs += 1;
      return ok("«Quattro righe. Una è falsa: ce l'ha messa qualcuno, o ce la siamo messa da soli. Trovala prima della stampa.»", [], "l01");
    }
    if (cmd === "hint") {
      if (!m.proof || m.proof.out.length) return no("Ringo ha già detto la sua");
      m.proof.out.push(pick([0, 1, 2, 3].filter((i) => i !== m.proof!.wrong)));
      return ok("«Quella è giusta, l'ho controllata io. Non chiedermi dove.»", [], "l03");
    }
    if (cmd === "proof") {
      const q = m.proof;
      if (!q) return no("prima prendi un foglio di bozze");
      const i = Number(p.i);
      if (!Number.isInteger(i) || i < 0 || i > 3) return no("quale riga?");
      m.proof = null; m.book.proofs += 1; stat(a, "proof");
      if (i !== q.wrong) return ok(`${WRONGPROOF}\nEra questa: ${q.lines[q.wrong]!.text}`, [xp(a, 3)], "l01", true);
      m.book.proofOk += 1; stat(a, "proofok"); state.run += 15;
      return ok(pick(RIGHTPROOF), [cash(a, m, q.out.length ? 35 : 65), like(a, "l01", 3), xp(a, 10)], "l01");
    }
    if (cmd === "dun") {
      const v = view(a);
      if (!m.dun) { if (v.dunWhy) return no(v.dunWhy); m.dun = { room: 0, hp: 3, gold: 0, foe: hash(`${a.id}${now()}`) % FOES.length, last: null }; return ok("Quaderno a quadretti, quattro dadi, una candela elettrica. «Siete in quattro davanti a una scala che scende. Chi va per primo?» Ti guardano.", [], "l03"); }
      const d = m.dun;
      if (p.way === "out") return d.room ? ok(DUNSAY.out, dunEnd(a, m, "out"), "l03") : no("almeno una stanza");
      if (!Object.hasOwn(WAYS, String(p.way))) return no("come?");
      const boss = d.room >= DEPTH - 1;
      const die = 1 + Math.floor(Math.random() * 6);
      const won = die >= needOf(d)[p.way as Way];
      d.last = { die, ok: won, say: boss ? (won ? BOSS.ok : BOSS.ko) : won ? FOES[d.foe]!.ok : FOES[d.foe]!.ko };
      if (won) { d.gold += prizeOf(d.room); d.room += 1; if (boss) return ok(`${BOSS.ok}\n${DUNSAY.win}`, dunEnd(a, m, "win"), "l03"); d.foe = (d.foe + 1 + Math.floor(Math.random() * (FOES.length - 1))) % FOES.length; }
      else { d.hp -= 1; if (d.hp <= 0) return ok(`${d.last.say}\n${DUNSAY.die}`, dunEnd(a, m, "die"), "l03", true); }
      return ok("");
    }
    if (cmd === "trick") {
      const why = view(a).trickWhy; if (why) return no(why);
      const k = String(p.sense);
      if (!Object.hasOwn(SENSES, k)) return no("quale trucco?");
      m.trick = k as Sense; m.day.trick = true; stat(a, "trick");
      return ok(TRICKSAY[k as Sense], [`${SENSES[k as Sense].label}: +2 alla prossima veglia`, like(a, k === "orecchio" ? "l03" : "l02", 2)], k === "orecchio" ? "l03" : "l02");
    }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- agganci al furgone di chi gioca
  w.van.lone.like = (a, n) => all(a, n);
  w.van.lone.card = (a, city) => { const m = meOf(a); if (state.place.road || state.place.city !== city || m.day.card) return null; m.day.card = true; stat(a, "card"); return known(a) ? pick(["lone-sosta", "lone-fuga", "lone-notte"]) : "lone-panne"; };
  w.van.lone.stake = (a, city) => { const m = meOf(a); const near = !state.place.road && state.place.city === city; const sense = m.trick; m.trick = null; if (near) stat(a, "stake"); if (near || sense) dirty = true; return { near, sense, pid: near ? pick(LONE_IDS) : null }; };
  w.van.lone.near = (city) => !state.place.road && state.place.city === city;
  w.van.lone.ended = (a, city, spot, full) => { const m = meOf(a); for (const pid of full) { if (isLoner(pid)) { stat(a, "shot"); continue; } m.tales = [{ id: `s${now().toString(36)}${pid}`, pid, city, spot, at: now() }, ...m.tales].slice(0, TALES); } dirty = true; return full.some((x) => !isLoner(x)); };
  w.van.lone.done = (a, kind, cells) => { const m = meOf(a); m.book.jobs += 1; stat(a, "job"); if (kind === "trasporto") (m.book.copies += cells * 100), stat(a, "copies", cells * 100), (state.run += cells * 30); line(m, "Una consegna per la rivista", "ok"); dirty = true; return JOBEND; };
  if (!state.issues.length) press();
  wheel();
  game.onPulse.push(() => { roll(); press(); });
  game.lonePulse = (a): LonePulse => { const m = state.me[a.id]; if (!m) return null; const l = state.issues[0]; return { fresh: Boolean(l && m.have.includes(l.n) && !m.read.includes(l.n)), here: isHere(a) }; };
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "lone" ? run(a, p) : (prevAct?.(a, name, p) ?? null));
  return {
    save() { if (!dirty) return; dirty = false; for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id]; game.store.put("loners", "state", state); },
    state, view,
  };
}
