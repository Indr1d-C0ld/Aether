// Il robot, all'opera (pezzi, posti e ring in shared/robot.ts, parole in server/robot-text.ts).
// Il server tiene i conti: la pianta dei posti e la mano dell'avversario non arrivano al browser finché non si sono viste.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installSite } from "./site.ts";
import { fmtCr } from "../shared/rules.ts";
import {
  AXIS_IDS, bondOf, BOUTS_DAY, cell, COAT_IDS, complete, CURE_CR, ERRANDS, fixCost, GRADES, handOf, isCmds, isCoat, isHand, isPart, LEAGUE, MEMS, newBout, newRun, NOTES, oddsOf, PARTS, PART_IDS, PLACES, PLACE_IDS, planOf, priceOf, QUIRKS, QUIRK_IDS, readsOf, RELICS, rngOf, round, runBatch, RUNS_DAY, shapeOf, SLOT_IDS, specsOf, STYLE_IDS, TALKS_DAY, typeOf,
  type Body, type Bout, type CoatId, type ErrandId, type Frame, type Grade, type Mood, type Move, type Outing, type PartId, type Piece, type PlaceId, type QuirkId, type Report, type Rival, type RobPulse, type RobReply, type RobView, type Run, type RunSeen, type SlotId, type StyleId, type Temper,
} from "../shared/robot.ts";
import { hash, localDay, RESIDENTS, roll, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { BORN, DRAW, ERR_NO, ERR_OK, GOT, LINES, LOSE, MEMORY, MEMORY_LATE, RIVAL_NAMES, RUN_END, RUN_JOB, STYLE_BY, TALE, TALE_READY, TALKS, VAN, WEEK, WIN } from "./robot-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Ring = { id: string; seed: number; bout: Bout; hand: Move[]; friendly: boolean; rival: Rival };
type Me = {
  open: boolean; name: string; born: number; body: Body; bag: Piece[]; coats: CoatId[]; temper: Temper; bond: number; charge: number; at: number; happy: number;
  talk: string | null; said: string[]; day: { d: number; talks: number; runs: number; bouts: number; gone: PlaceId[]; line: boolean };
  run: Run | null; job: string; ring: Ring | null; week: number; pts: number; beaten: string[]; last: number | null; /** i punti delle settimane chiuse: la classifica di allora non cambia più */ past: Record<number, number>;
  out: Outing | null; report: Report | null; mems: number[]; tale: "cerca" | "pronto" | "fatto"; diary: RobView["diary"]; notes: number[]; relics: number[]; seen: PartId[]; quirks: QuirkId[]; book: Record<string, number>; n: number;
};

const now = () => Date.now();
const MIN = 60_000, H = 3600_000, DAY = 24 * H, WEEK_MS = 7 * DAY;
/** Una carica piena torna in tre ore. */
const FULL_H = 3;
const COST = { run: 24, bout: 14 } as const;
const BAG = 40;
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const has = <K extends string>(o: Partial<Record<K, unknown>>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";
/** Le settimane della Lega cominciano di lunedì. */
const weekNow = () => Math.floor((now() - 4 * DAY) / WEEK_MS);
const weekEnd = (w: number) => (w + 1) * WEEK_MS + 4 * DAY;
const START: PartId[] = ["barattolo", "latta", "ruote", "forchette", "bottoni", "campanello", "stilo", "lampada", "cicalino"];

export function installRobot(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; site: ReturnType<typeof installSite> }) {
  const people = w.crowd.api;
  const mine = new Map<string, Me>();
  const dirty = new Set<string>();
  /** I robot degli altri giocatori, per la Lega: solo quelli già accesi. */
  const others = new Map<string, true>(Object.entries(game.store.get<Record<string, true>>("robot", "world") ?? {}));
  let worldDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `ro:${k}`, n); };
  const first = (a: AgentDoc, k: string) => { if (a.counters[`ro:${k}`] === undefined) stat(a, k); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`ro:${k}`] ?? 0; if (n > c) game.bump(a, `ro:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const write = (m: Me, text: string) => { m.diary.unshift({ at: now(), text }), (m.diary.length = Math.min(m.diary.length, 40)); };
  const touch = (a: AgentDoc) => { dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id); };

  const blank = (id: string): Me => ({
    open: false, name: "", born: 0, body: {}, bag: START.map((part, i) => ({ id: `p${i + 1}`, part, grade: (roll(`grado:${id}:${i}`) < 0.6 ? 2 : 1) as Grade, coat: "latta", from: "la scatola sotto il banco", quirk: null, known: false, worn: 0 })), coats: ["latta", "crema", "ruggine"],
    temper: { curioso: 0, ciarliero: 0, testardo: 0, tenero: 0 }, bond: 0, charge: 100, at: now(), happy: 0, talk: null, said: [], day: { d: 0, talks: 0, runs: 0, bouts: 0, gone: [], line: false }, run: null, job: "", ring: null, week: weekNow(), pts: 0, beaten: [], last: null, past: {},
    out: null, report: null, mems: [], tale: "cerca", diary: [], notes: [], relics: [], seen: [...START], quirks: [], book: {}, n: START.length,
  });
  function meOf(a: AgentDoc): Me {
    let m = mine.get(a.id);
    if (m) return m;
    mine.set(a.id, (m = { ...blank(a.id), ...(game.store.get<Partial<Me>>("robot", a.id) ?? {}) }));
    // chi aveva venduto un pezzo della scatola prima di accendere il robot lo ritrova: senza, non si accenderebbe più
    if (!m.open) for (const b of blank(a.id).bag) if (!covers(m, PARTS[b.part].slot)) m.n += 1, m.bag.push({ ...b, id: `p${m.n}` }), dirty.add(a.id);
    return m;
  }
  /** C'è almeno un pezzo per quel posto, montato o nella scatola (senza contare `but`)? */
  function covers(m: Me, slot: SlotId, but?: Piece): boolean { const b = m.body[slot]; return Boolean(b && b !== but) || m.bag.some((q) => q !== but && PARTS[q.part].slot === slot); }
  const here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? w.shops.home(a);
  const aboard = (a: AgentDoc) => w.travel.cityNow(a) === null;
  const parts = (m: Me) => SLOT_IDS.map((k) => m.body[k]).filter((x): x is Piece => Boolean(x));
  const wornAvg = (m: Me) => { const l = parts(m); return l.length ? l.reduce((n, p) => n + p.worn, 0) / l.length : 0; };
  const moodOf = (m: Me): Mood => (m.out ? "via" : wornAvg(m) > 45 ? "ammaccato" : m.charge < 25 ? "stanco" : m.happy > now() ? "contento" : m.talk ? "assorto" : "sereno");

  // ---------------------------------------------------------------- i pezzi
  function make(m: Me, from: string, luck = 0, part?: PartId, r: () => number = Math.random): Piece {
    // quello che costa di più si trova di meno
    const l = part ? [part] : PART_IDS, sum = l.reduce((n, k) => n + 1 / (60 + PARTS[k].cost), 0); let z = r() * sum, id = l[0]!; for (const k of l) if ((z -= 1 / (60 + PARTS[k].cost)) <= 0) { id = k; break; }
    let q = clamp(r() + luck, 0, 0.999), g: Grade = 5; for (const k of [1, 2, 3, 4, 5] as Grade[]) if ((q -= GRADES[k].odds) < 0) { g = k; break; }
    m.n += 1;
    return { id: `p${m.n}`, part: id, grade: g, coat: r() < 0.45 ? "latta" : COAT_IDS[Math.floor(r() * COAT_IDS.length)]!, from, quirk: r() < 0.24 ? QUIRK_IDS[Math.floor(r() * QUIRK_IDS.length)]! : null, known: false, worn: r() < 0.4 ? Math.floor(r() * 45) : 0 };
  }
  /** Un pezzo entra nella scatola: se è piena si vende da sé il peggiore che non è montato. */
  function take(a: AgentDoc, m: Me, p: Piece): string {
    m.bag.push(p), stat(a, "piece"), count(m, "pezzi"), first(a, `grade:${p.grade}`), first(a, `slot:${PARTS[p.part].slot}`);
    if (p.grade === 5) stat(a, "unique");
    if (!m.seen.includes(p.part)) m.seen.push(p.part), peak(a, "kinds", m.seen.length);
    if (!m.coats.includes(p.coat)) m.coats.push(p.coat), peak(a, "coats", m.coats.length);
    if (m.bag.length > BAG) { const x = [...m.bag].filter((q) => q !== p && (m.open || covers(m, PARTS[q.part].slot, q))).sort((i, j) => priceOf(i) - priceOf(j))[0] ?? p; m.bag.splice(m.bag.indexOf(x), 1), cash(a, priceOf(x)); }
    touch(a);
    return PARTS[p.part].label;
  }
  /** Quello che montato fa un difetto, dopo un po' si riconosce. */
  function learn(a: AgentDoc, m: Me, l: QuirkId[]) { for (const p of parts(m)) if (p.quirk && !p.known && l.includes(p.quirk)) { p.known = true, stat(a, "quirk"); if (!m.quirks.includes(p.quirk)) m.quirks.push(p.quirk), peak(a, "quirks", m.quirks.length); write(m, `${QUIRKS[p.quirk].label}. Adesso lo so anch'io.`); } }
  const wear = (a: AgentDoc, m: Me, n: number, k = 2) => { const l = parts(m).filter((p) => p.worn < 100); for (let i = 0; i < k && l.length; i += 1) { const p = pick(l), was = p.worn; p.worn = Math.min(100, Math.round(p.worn + n / k)); if (was < 100 && p.worn >= 100) stat(a, "broken"); } };
  const bond = (a: AgentDoc, m: Me, n: number) => { const b = bondOf(m.bond); m.bond = Math.min(200, m.bond + n); if (bondOf(m.bond) > b) stat(a, "bond"); };
  const lean = (a: AgentDoc, m: Me, d: Partial<Temper>) => { for (const k of AXIS_IDS) m.temper[k] = clamp(m.temper[k] + (d[k] ?? 0), -10, 10); const t = typeOf(m.temper); if (t !== "ancora nuovo di zecca") first(a, `type:${AXIS_IDS.map((k) => (m.temper[k] >= 0 ? "p" : "m")).join("")}`), first(a, "temper"); if (AXIS_IDS.some((k) => Math.abs(m.temper[k]) >= 10)) first(a, "extreme"); };

  // ---------------------------------------------------------------- il tempo che passa
  function turn(a: AgentDoc, m: Me) {
    const n = now(), d = localDay(w.shops.home(a).x, n);
    if (m.charge < 100 && !m.out) m.charge = Math.min(100, m.charge + ((n - m.at) / (FULL_H * H)) * 100);
    m.at = n;
    if (m.day.d !== d) { m.day = { d, talks: 0, runs: 0, bouts: 0, gone: [], line: false }; if (m.open) ask(m); dirty.add(a.id); }
    if (m.open && !m.day.line && Math.random() < 0.5) { m.day.line = true; const k = [...AXIS_IDS].sort((x, y) => Math.abs(m.temper[y]) - Math.abs(m.temper[x]))[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * 4)]!; const l = LINES[k][m.temper[k] >= 0 ? 1 : 0].filter((t) => !m.diary.some((q) => q.text === t)); if (l.length) write(m, pick(l)); }
    if (m.week !== weekNow()) {
      if (m.open && m.pts > 0) { const k = 1 + leagueOf(a, m, m.week, 1).filter((x) => x.pts > m.pts).length; m.last = k, stat(a, "week"); if (k <= 3) { stat(a, "podium"); if (k === 1) stat(a, "champion"), game.feed(`Il robot di ${a.handle} vince la settimana della Lega della latta.`, a.faction); const cr = [600, 350, 200][k - 1]!; cash(a, cr); const p = make(m, "la Lega della latta", 0.5 - k * 0.1); take(a, m, p); game.mail(a, "LEGA DELLA LATTA", k === 1 ? "Primo posto" : "Sul podio", `${WEEK(k)}\n\nPremio: ${fmtCr(cr)}.`); } write(m, WEEK(k)); }
      if (m.pts > 0) { m.past[m.week] = m.pts; for (const k of Object.keys(m.past).map(Number).sort((x, y) => x - y).slice(0, -30)) delete m.past[k]; }
      m.week = weekNow(), (m.pts = 0), (m.beaten = []); if (m.ring && !m.ring.friendly) m.ring = null; dirty.add(a.id);
    }
    if (m.out && m.out.until <= n) back(a, m);
  }
  function ask(m: Me) { if (m.talk || m.day.talks >= TALKS_DAY) return; const l = TALKS.filter((t) => !m.said.includes(t.id)); m.talk = pick(l.length ? l : TALKS).id; }

  // ---------------------------------------------------------------- i ricordi
  function remember(a: AgentDoc, m: Me): string {
    const i = MEMORY.findIndex((_, k) => !m.mems.includes(k));
    if (i < 0) return MEMORY_LATE;
    m.mems.push(i), stat(a, "memory");
    if (m.mems.length >= MEMS && m.tale === "cerca") (m.tale = "pronto"), game.mail(a, m.name || "IL ROBOT", "Mi ricordo", TALE_READY);
    return MEMORY[i]!;
  }

  // ---------------------------------------------------------------- le uscite
  function back(a: AgentDoc, m: Me) {
    const o = m.out!, e = ERRANDS[o.kind], s = specsOf(m.body), ok = Math.random() < oddsOf(s, o.kind, m.bond), lines = [pick((ok ? ERR_OK : ERR_NO)[o.kind])], gains: string[] = [];
    m.out = null, (m.at = now()), (m.charge = Math.max(5, 70 - o.hours * 6));
    let piece: Piece | null = null;
    const k = ok ? 1 : 0.35;
    stat(a, "errand"), stat(a, `go:${o.kind}`), count(m, o.kind), ok ? stat(a, "errand:ok") : stat(a, "errand:no");
    if (o.hours >= 8) stat(a, "long");
    if (e.cr) gains.push(cash(a, Math.round((e.cr * o.hours * k * (0.8 + Math.random() * 0.4) * (0.7 + s[e.stat] * 0.06)) / 5) * 5));
    if (Math.random() < 1 - (1 - e.piece) ** o.hours * (ok ? 1 : 1 / (1 - e.piece * 0.6))) { piece = make(m, o.kind === "cassonetti" ? "i cassonetti" : "una passeggiata", s.fiuto * 0.018); gains.push(take(a, m, piece)); }
    if (o.kind === "vedetta" && ok && o.to) { const n = game.nodes.get(o.to); if (n) { w.site.tip(a, n.id, "giri", 36 * H); if (o.hours >= 4) w.site.tip(a, n.id, "pianta", 36 * H); gains.push(o.hours >= 4 ? "sai i giri della ronda e la pianta" : "sai i giri della ronda"), stat(a, "lookout"); } }
    if (o.kind === "visita") { const r = o.to ? RESIDENTS.find((x) => x.id === o.to) : null; if (r) { people.meet(a, r.id, ok ? 4 + o.hours * 2 : 1), stat(a, "visit"), gains.push(ok ? "un po' di fiducia in più" : "si sono intravisti"), people.note(r.id, "ha ricevuto la visita di un robot di latta"); if (ok && Math.random() < 0.22) gains.push(people.secret(a)); } }
    if (o.kind === "passeggiata" && Math.random() < (ok ? 0.35 : 0.1)) lines.push(remember(a, m)), gains.push("un ricordo");
    if ((o.kind === "passeggiata" || o.kind === "cassonetti") && Math.random() < 0.4) { const x = relic(a, m, Math.floor(Math.random() * 1e6)); gains.push(x); }
    if (o.kind === "guardia") gains.push("casa più tranquilla");
    gains.push(xp(a, 6 + o.hours * 3)), bond(a, m, 1 + Math.min(3, o.hours * 0.4)), lean(a, m, Object.fromEntries(Object.entries(e.tempers).map(([q, n]) => [q, n! * 0.5]))), wear(a, m, e.wear * o.hours * (ok ? 1 : 1.8) * (0.6 + Math.random() * 0.8));
    // chi sta fuori a lungo impara anche i propri difetti
    if (o.hours >= 4) learn(a, m, parts(m).filter((p) => p.quirk && Math.random() < 0.4).map((p) => p.quirk!));
    m.report = { kind: o.kind, ok, lines, gains, piece, at: now() }, (m.happy = ok ? now() + 2 * H : 0), ask(m);
    if (game.online.has(a.id)) game.out.toast(a.id, `${m.name} è tornato a casa`, "ok");
    touch(a);
  }
  function relic(a: AgentDoc, m: Me, k: number): string { const i = k % RELICS.length; stat(a, "relic"); if (m.relics.includes(i)) return cash(a, 45); m.relics.push(i), peak(a, "shelf", m.relics.length); return RELICS[i]!; }

  // ---------------------------------------------------------------- i posti
  const placesOf = (a: AgentDoc, m: Me) => { const t = here(a), l = [...PLACE_IDS].sort((x, y) => roll(`posto:${t.city}:${m.day.d}:${x}`) - roll(`posto:${t.city}:${m.day.d}:${y}`)).slice(0, 5).sort((x, y) => PLACES[x].hard - PLACES[y].hard); return l.map((id) => ({ id, seed: hash(`pianta:${id}:${t.city}:${m.day.d}:${a.id}`) % 1e8, done: m.day.gone.includes(id) })); };
  const seenFoes = (r: Run) => { const s = new Set(r.seen); return (f: { x: number; y: number }) => s.has(cell(f.x, f.y)); };
  function seenRun(m: Me): RunSeen | null {
    const r = m.run; if (!r) return null;
    const { plan, foes, n: _n, ...rest } = r, s = new Set(r.seen);
    return { ...rest, place: plan.place, seed: 0, start: plan.start, tiles: plan.tiles.map((t, i) => (s.has(i) ? t : null)), dirs: Object.fromEntries(Object.entries(plan.dirs).filter(([k]) => s.has(Number(k)))), loot: plan.loot.map((l, i) => ({ c: l.c, kind: l.kind, got: r.got.includes(i) })).filter((l) => s.has(l.c)), foes: foes.filter(seenFoes(r)), slots: specsOf(m.body).slots, job: m.job };
  }
  function closeRun(a: AgentDoc, m: Me, r: Run): { says: string; note?: string; gains: string[]; piece: Piece | null } {
    const how = r.end!, P = PLACES[r.plan.place], s = specsOf(m.body), gains: string[] = []; let piece: Piece | null = null, extra = "";
    const keep = how === "fuori" ? r.got : how === "spento" ? r.got.filter((_, i) => i % 2 === 0) : [];
    for (const i of keep) {
      const l = r.plan.loot[i]!, z = rngOf(l.k);
      if (l.kind === "pezzo") { const p = make(m, P.label, (l.c === r.plan.goal ? 0.22 : 0) + P.hard * 0.08 + s.fiuto * 0.012, undefined, z); gains.push(take(a, m, p)); if (!piece || p.grade > piece.grade) piece = p; }
      else if (l.kind === "cimelio") gains.push(relic(a, m, l.k));
      else if (l.kind === "biglietto") { const k = l.k % NOTES.length; stat(a, "note"); if (!m.notes.includes(k)) m.notes.push(k), peak(a, "notes", m.notes.length); gains.push("un biglietto"), (extra ||= NOTES[k]!); }
      else gains.push("un ricordo"), (extra = remember(a, m));
    }
    const all = how === "fuori" && r.got.length === r.plan.loot.length;
    stat(a, "run"), stat(a, `end:${how}`), count(m, "giri"), count(m, "mosse", r.cmds), stat(a, "cmd", r.cmds);
    if (how === "fuori") {
      stat(a, "out"), stat(a, `place:${r.plan.place}`), gains.push(xp(a, 15 + P.hard * 12 + r.got.length * 4)), (m.happy = now() + 3 * H);
      if (r.got.some((i) => r.plan.loot[i]!.c === r.plan.goal)) stat(a, "goal");
      if (all) stat(a, "all"); if (!r.alarm && r.plan.foes.some((f) => f.kind === "ronda")) stat(a, "ghost"); if (!r.hurt) stat(a, "whole"); if (r.e <= 3) stat(a, "fumes"); if (P.hard === 2) stat(a, "hard");
      peak(a, "places", PLACE_IDS.filter((k) => a.counters[`ro:place:${k}`]).length);
      // chi ha camminato sopra i soffitti sa com'è fatto il palazzo
      if (r.plan.place === "condotti") { const l = w.site.doors(a, here(a).city); if (l.length) { const n = pick(l); w.site.tip(a, n.id, "pianta", 48 * H), gains.push("la pianta di una sede della città"); } }
    }
    if (how !== "richiamato") wear(a, m, 3 + r.hurt * 0.55, 3), bond(a, m, how === "fuori" ? 2 : 1);
    learn(a, m, r.known);
    write(m, pick(RUN_END[how])), ask(m);
    return { says: m.diary[0]!.text, ...(extra ? { note: extra } : {}), gains, piece };
  }

  // ---------------------------------------------------------------- la Lega
  const memo = new Map<string, Rival[]>();
  function rivalsOf(week: number): Rival[] {
    const key = String(week), q = memo.get(key); if (q) return q;
    const pool = RESIDENTS.filter((r) => r.hobbies.some((h) => ["saldatore", "giochi", "radio", "scarica"].includes(h))).sort((x, y) => roll(`lega:${week}:${x.id}`) - roll(`lega:${week}:${y.id}`)), names = [...RIVAL_NAMES].sort((x, y) => roll(`nome:${week}:${x}`) - roll(`nome:${week}:${y}`)), fake = { n: 0 } as Me;
    const l = pool.slice(0, LEAGUE).map((r: Resident, i): Rival => {
      const z = rngOf(hash(`rivale:${week}:${i}`)), lv = i / (LEAGUE - 1), body: Body = {};
      for (const k of SLOT_IDS) { const o = PART_IDS.filter((p) => PARTS[p].slot === k).sort((x, y) => PARTS[x].cost - PARTS[y].cost), part = o[clamp(Math.floor(lv * 5 + z() * 3), 0, o.length - 1)]!; body[k] = { ...make(fake, "", 0, part, z), id: `r${i}${k}`, grade: clamp(Math.round(1 + lv * 2.6 + z() * 1.4), 1, 5) as Grade, quirk: null, worn: 0 }; }
      return { id: `r${i}`, name: names[i]!, owner: r.name, face: { id: r.id, sex: r.sex }, city: r.city, style: STYLE_IDS[Math.floor(z() * STYLE_IDS.length)]!, body, specs: specsOf(body), pts: Math.round(6 + lv * 26 + z() * 6), real: false, beaten: false };
    });
    memo.clear(), memo.set(key, l);
    return l;
  }
  const styleOf = (t: Temper): StyleId => { const k = [...AXIS_IDS].sort((x, y) => Math.abs(t[y]) - Math.abs(t[x]))[0]!; return Math.abs(t[k]) < 2 ? "specchio" : t[k] < 0 ? "geometra" : STYLE_BY[k]!; };
  /** Chi gioca davvero e ha un robot acceso è in classifica con il suo. */
  function realOf(a: AgentDoc, week: number): Rival[] {
    const out: Rival[] = [];
    for (const id of others.keys()) { const b = game.agents.get(id); if (!b || id === a.id || b.npc || game.banned(b)) continue; const m = meOf(b); if (!m.open || !complete(m.body)) continue; const body = Object.fromEntries(SLOT_IDS.map((k) => [k, { ...m.body[k]!, quirk: null, known: true, from: "" }])) as Body; out.push({ id: `g:${id}`, name: m.name, owner: b.handle, face: null, city: w.shops.home(b).city, style: styleOf(m.temper), body, specs: { ...specsOf(body), quirks: [] }, pts: m.week === week ? m.pts : (m.past[week] ?? 0), real: true, beaten: false }); }
    return out.sort((x, y) => y.pts - x.pts).slice(0, 8);
  }
  /** I punti degli avversari crescono con i giorni: `part` è quanta settimana è passata. */
  const leagueOf = (a: AgentDoc, m: Me, week = weekNow(), part = clamp((now() - week * WEEK_MS - 4 * DAY) / WEEK_MS, 0, 1)): Rival[] => [...rivalsOf(week).map((r) => ({ ...r, pts: Math.floor(r.pts * part) })), ...realOf(a, week)].map((r) => ({ ...r, beaten: m.beaten.includes(r.id) })).sort((x, y) => y.pts - x.pts || (x.id < y.id ? -1 : 1));
  const deal = (q: Ring) => { q.hand = handOf(q.rival.style, q.bout, q.seed); };
  function tells(m: Me, q: Ring): (Move | null)[] { const n = readsOf(specsOf(m.body)), l = [0, 1, 2].sort((x, y) => roll(`occhio:${q.seed}:${q.bout.round}:${x}`) - roll(`occhio:${q.seed}:${q.bout.round}:${y}`)).slice(0, n); return q.hand.map((h, i) => (l.includes(i) ? h : null)); }
  function closeBout(a: AgentDoc, m: Me, q: Ring): { says: string; gains: string[]; piece: Piece | null } {
    const won = q.bout.end === "a", draw = q.bout.end === "pari", gains: string[] = []; let piece: Piece | null = null;
    stat(a, "bout"), count(m, "incontri"), bond(a, m, won ? 2 : 1.5), wear(a, m, won ? 5 : 11);
    if (won) {
      count(m, "vinti"), stat(a, "win"), stat(a, `beat:${q.rival.style}`), stat(a, `by:${q.bout.how}`), (m.happy = now() + 3 * H);
      const again = m.beaten.includes(q.id), p = again ? 1 : 3; m.pts += p, gains.push(p === 1 ? "+1 punto" : "+3 punti");
      if (!again) m.beaten.push(q.id), peak(a, "beaten", m.beaten.length);
      gains.push(cash(a, again ? 20 : 60 + Math.round(q.rival.specs.presa * 6)), xp(a, again ? 5 : 20));
      if (!again && Math.random() < 0.3) (piece = make(m, "la Lega della latta", 0.12)), gains.push(take(a, m, piece));
      if (q.bout.round <= 2) stat(a, "quick"); if (q.bout.a.bal <= 2) stat(a, "edge"); if (q.rival.specs.weight >= specsOf(m.body).weight + 6) stat(a, "david"); if (q.rival.real) stat(a, "player");
    } else if (draw) stat(a, "draw"), (m.pts += 1), gains.push("+1 punto", xp(a, 8)); else stat(a, "lose"), gains.push(xp(a, 8));
    // dopo l'incontro ci si conosce anche fuori dal ring
    if (q.rival.face) people.meet(a, q.rival.face.id, won ? 3 : 5);
    peak(a, "pts", m.pts), learn(a, m, parts(m).filter((x) => x.quirk && Math.random() < 0.25).map((x) => x.quirk!)), ask(m);
    const says = pick(won ? WIN : draw ? DRAW : LOSE); write(m, says);
    return { says, gains, piece };
  }

  // ---------------------------------------------------------------- quello che si vede
  const show = (p: Piece): Piece => (p.known ? p : { ...p, quirk: null });
  function view(a: AgentDoc): RobView {
    const m = meOf(a); turn(a, m);
    const t = here(a), specs = specsOf(m.body), league = m.open ? leagueOf(a, m) : [], body = Object.fromEntries(Object.entries(m.body).map(([k, p]) => [k, show(p)])) as Body, known = parts(m).filter((p) => p.known && p.quirk).map((p) => p.quirk!), tk = TALKS.find((x) => x.id === m.talk);
    return {
      now: now(), credits: a.credits, handle: a.handle, city: t.city, hour: people.hourAt(t.x), w: people.airNow(t).w, aboard: aboard(a),
      open: m.open, name: m.name, born: m.born, body, specs: { ...specs, quirks: known }, bag: m.bag.map(show), coats: m.coats, temper: m.temper, type: typeOf(m.temper), bond: Math.floor(m.bond), mood: moodOf(m), charge: Math.round(m.charge), full: m.charge >= 100 || m.out ? 0 : now() + (1 - m.charge / 100) * FULL_H * H,
      talk: tk && m.open && !m.out ? { id: tk.id, says: tk.q, opts: tk.o.map((o) => o.t) } : null, talks: TALKS_DAY - m.day.talks, places: placesOf(a, m).map((x) => ({ ...x, seed: 0 })), runs: RUNS_DAY - m.day.runs, run: seenRun(m), bouts: BOUTS_DAY - m.day.bouts,
      ring: m.ring ? { bout: m.ring.bout, rival: m.ring.rival, tells: m.ring.bout.end ? [] : tells(m, m.ring), friendly: m.ring.friendly } : null, league, pts: m.pts, rank: 1 + league.filter((x) => x.pts > m.pts).length, week: { until: weekEnd(weekNow()), last: m.last },
      out: m.out, report: m.report ? { ...m.report, piece: m.report.piece ? show(m.report.piece) : null } : null, mems: m.mems, memText: m.mems.map((i) => MEMORY[i]!), tale: m.tale, diary: m.diary, notes: m.notes.map((i) => NOTES[i]!), relics: m.relics, seen: m.seen, quirks: m.quirks, book: m.book,
      friends: m.open ? realOf(a, weekNow()).map((r) => { const o = meOf(game.agents.get(r.id.slice(2))!); return { name: r.name, owner: r.owner, shape: shapeOf(r.body, "sereno"), type: typeOf(o.temper), bond: bondOf(o.bond) }; }) : [],
    };
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error }), m = meOf(a);
    if (p.dev && dev()) return devAct(a, m, p);
    turn(a, m);
    const say = (says: string, gains: string[] = [], more: Partial<RobReply> = {}): R => (touch(a), { ok: true, data: { says, gains, ...more, ...(more.piece ? { piece: show(more.piece) } : {}), view: view(a) } satisfies RobReply });
    const find = (id: unknown): Piece | undefined => m.bag.find((x) => x.id === id) ?? parts(m).find((x) => x.id === id);
    const idle = (): string | null => (!m.open ? "prima va acceso" : m.out ? "adesso è fuori" : m.run ? "è già in giro: guidalo, o richiamalo" : m.ring ? "è sul ring" : null);
    switch (p.cmd) {
      case "view": if (p.open) first(a, "open"); return say("");
      // ------ il banco
      case "mount": {
        const q = m.bag.find((x) => x.id === p.id);
        if (!q) return no("quel pezzo non è nella scatola");
        if (m.open && idle()) return no(idle()!);
        const k: SlotId = PARTS[q.part].slot, old = m.body[k];
        m.bag.splice(m.bag.indexOf(q), 1), (m.body[k] = q); if (old) m.bag.push(old);
        stat(a, "mount"); const s = specsOf(m.body); peak(a, "weight", s.weight); for (const x of ["passo", "presa", "fiuto", "quiete", "memoria", "garbo"] as const) if (s[x] >= 10) first(a, `ten:${x}`);
        if (complete(m.body)) { const l = parts(m); if (l.every((x) => x.grade >= 4)) first(a, "fine"); if (new Set(l.map((x) => x.coat)).size === 1) first(a, "mono"); if (new Set(l.map((x) => x.coat)).size === 7) first(a, "harlequin"); }
        return say(old ? "Fuori uno, dentro l'altro. Tre viti, e nessuna avanzata." : "Al suo posto, come se ci fosse sempre stato.");
      }
      case "wake": case "name": {
        const name = String(p.name ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
        if (name.length < 2) return no("un nome di almeno due lettere");
        if (p.cmd === "name") { if (!m.open) return no("prima va acceso"); m.name = name, first(a, "rename"); return say("Lo ripete piano, due volte. Gli va bene."); }
        if (m.open) return no("è già sveglio");
        if (!complete(m.body)) return no("manca ancora qualche pezzo");
        m.open = true, (m.name = name), (m.born = now()), (m.charge = 100), others.set(a.id, true), (worldDirty = true);
        for (const k of AXIS_IDS) m.temper[k] = Math.floor(Math.random() * 5) - 2;
        stat(a, "wake"), ask(m); const line = pick(BORN); write(m, "Mi sono acceso. C'era qualcuno.");
        return say(line, [xp(a, 40)]);
      }
      case "paint": {
        const q = find(p.id); if (!q) return no("quel pezzo non c'è"); if (!isCoat(p.coat) || !m.coats.includes(p.coat)) return no("quella vernice non l'hai ancora trovata"); if (q.coat === p.coat) return no("è già di quel colore"); if (a.credits < 20) return no(`servono ${fmtCr(20)}`);
        q.coat = p.coat, cash(a, -20), stat(a, "paint"); const l = parts(m); if (complete(m.body) && new Set(l.map((x) => x.coat)).size === 1) first(a, "mono"); if (complete(m.body) && new Set(l.map((x) => x.coat)).size === 7) first(a, "harlequin");
        return say("Due mani, e un'ora per asciugare. Si guarda nel cucchiaio.", [`−${fmtCr(20)}`]);
      }
      case "fix": {
        const l = p.id === "tutti" ? parts(m).filter((x) => x.worn > 0) : [find(p.id)].filter((x): x is Piece => Boolean(x && x.worn > 0));
        if (!l.length) return no("non c'è niente da aggiustare");
        const cr = l.reduce((n, x) => n + Math.max(5, fixCost(x)), 0); if (a.credits < cr) return no(`servono ${fmtCr(cr)}`);
        for (const x of l) { if (x.worn >= 100) stat(a, "revive"); x.worn = 0; }
        cash(a, -cr), stat(a, "fix", l.length); if (m.open) bond(a, m, 1);
        return say("Una goccia d'olio, un colpetto, un'altra goccia. Scricchiola di meno.", [`−${fmtCr(cr)}`]);
      }
      case "cure": {
        const q = find(p.id); if (!q?.quirk || !q.known) return no("lì non c'è niente da correggere"); if (a.credits < CURE_CR) return no(`servono ${fmtCr(CURE_CR)}`);
        q.quirk = null, cash(a, -CURE_CR), stat(a, "cure"); return say("Fatto: adesso è come tutti gli altri. Si guarda le mani, poi guarda te.", [`−${fmtCr(CURE_CR)}`]);
      }
      case "sell": {
        const q = m.bag.find((x) => x.id === p.id); if (!q) return no("si vende solo quello che è nella scatola");
        if (!m.open && !covers(m, PARTS[q.part].slot, q)) return no("questo serve per accenderlo: è l'unico che hai per quel posto");
        m.bag.splice(m.bag.indexOf(q), 1), stat(a, "sell"); return say("Il rigattiere lo gira fra le dita e non fa domande.", [cash(a, priceOf(q))]);
      }
      // ------ due parole
      case "talk": {
        const t = TALKS.find((x) => x.id === m.talk), o = t?.o[Number(p.opt)]; if (!t || !o || m.out) return no("adesso non ha niente da chiedere");
        m.talk = null, (m.day.talks += 1), (m.said = [t.id, ...m.said].slice(0, TALKS.length - 4)), stat(a, "talk"), lean(a, m, o.d), bond(a, m, o.bond ?? 2);
        if (m.day.talks < TALKS_DAY) ask(m);
        return say(o.r);
      }
      // ------ i posti
      case "go": {
        const why = idle(); if (why) return no(why); if (aboard(a)) return no("in viaggio non può scendere"); if (!complete(m.body)) return no("gli manca un pezzo");
        const q = placesOf(a, m).find((x) => x.id === p.place); if (!q) return no("quel posto oggi non si raggiunge"); if (q.done) return no("lì oggi c'è già stato"); if (m.day.runs >= RUNS_DAY) return no("per oggi ha camminato abbastanza"); if (m.charge < COST.run) return no("è scarico: dagli il tempo di riprendersi");
        m.charge -= COST.run, (m.day.runs += 1), m.day.gone.push(q.id), (m.run = newRun(planOf(q.id, q.seed), specsOf(m.body))), (m.job = pick(RUN_JOB[q.id])), stat(a, "enter");
        return say("");
      }
      case "cmds": {
        const r = m.run; if (!r) return no("adesso non è in giro"); if (!isCmds(p.list)) return no("quei comandi non li capisce"); const s = specsOf(m.body); if (p.list.length > s.slots) return no(`tiene a mente ${s.slots} comandi per volta`);
        const frames: Frame[] = runBatch(r, p.list, s), ok = seenFoes(r); for (const f of frames) f.foes = f.foes.filter(ok);
        if (!r.end) return say("", [], { frames });
        const end = closeRun(a, m, r), how = r.end; m.run = null; return say(end.says, end.gains, { frames, piece: end.piece, note: end.note, end: how, bad: how !== "fuori" });
      }
      case "recall": { const r = m.run; if (!r) return no("adesso non è in giro"); r.end = "richiamato"; const e = closeRun(a, m, r); m.run = null; return say(e.says, e.gains, { end: "richiamato" }); }
      // ------ le uscite lunghe
      case "send": {
        const why = idle(); if (why) return no(why); if (!has(ERRANDS, p.kind)) return no("quello non lo sa fare"); const e = ERRANDS[p.kind], h = Number(p.hours); if (!e.hours.includes(h)) return no("quante ore?"); if (!complete(m.body)) return no("gli manca un pezzo"); if (m.charge < 20) return no("è scarico: dagli il tempo di riprendersi");
        let to: string | null = null; const t = w.shops.home(a);
        if (p.kind === "vedetta") { const l = w.site.doors(a, t.city); if (!l.length) return no("in città non c'è una sede da guardare"); to = (l.find((n) => n.id === p.to) ?? pick(l)).id; }
        if (p.kind === "visita") { const l = RESIDENTS.filter((r) => people.townOf(r).city === t.city && !people.jailed(r)), k = l.filter((r) => people.met(a, r.id)); if (!l.length) return no("in città non c'è nessuno da trovare"); to = pick(k.length && Math.random() < 0.7 ? k : l).id; }
        m.out = { kind: p.kind, from: now(), until: now() + h * H, to, hours: h }, (m.report = null); return say("Si sistema la testa, controlla le tasche, che non ha, e va.");
      }
      case "call": { if (!m.out) return no("è già a casa"); m.out = null, (m.at = now()), (m.charge = Math.min(m.charge, 60)), stat(a, "call"); return say("È tornato indietro a metà strada. Non ha chiesto perché."); }
      case "read": m.report = null; return say("");
      // ------ il ring
      case "fight": {
        const why = idle(); if (why) return no(why); if (!complete(m.body)) return no("gli manca un pezzo"); const r = leagueOf(a, m).find((x) => x.id === p.id); if (!r) return no("quel robot non è in classifica"); if (m.day.bouts >= BOUTS_DAY) return no("per oggi il ring è chiuso"); if (m.charge < COST.bout) return no("è scarico: dagli il tempo di riprendersi");
        m.charge -= COST.bout, (m.day.bouts += 1); m.ring = { id: r.id, seed: Math.floor(Math.random() * 1e9), bout: newBout(specsOf(m.body), r.specs), hand: [], friendly: false, rival: r }, deal(m.ring); return say("");
      }
      case "hand": {
        const q = m.ring; if (!q || q.bout.end) return no("non è sul ring"); if (!isHand(p.hand)) return no("tre mosse, né più né meno");
        for (const x of p.hand) first(a, `move:${x}`);
        const blows = round(q.bout, p.hand, q.hand, specsOf(m.body), q.rival.specs); if (blows.length === 3 && blows.every((b) => b.win === "a")) stat(a, "clean3");
        if (!q.bout.end) return deal(q), say("", [], { blows });
        const e = closeBout(a, m, q); return say(e.says, e.gains, { blows, piece: e.piece, end: q.bout.end!, bad: q.bout.end === "b" });
      }
      case "leave": { const q = m.ring; if (!q) return no("non è sul ring"); if (!q.bout.end) { q.bout.end = "b", (q.bout.how = "punti"), stat(a, "bout"), stat(a, "lose"), count(m, "incontri"); } m.ring = null; return say(""); }
      // ------ chi c'era prima
      case "tale": {
        const o = TALE.find((x) => x.id === p.opt); if (m.tale !== "pronto" || !o) return no("la storia non è ancora intera");
        m.tale = "fatto", stat(a, "tale"), first(a, `tale:${o.id}`), game.feat(a, "tredici"), bond(a, m, 20), write(m, o.line);
        const q = { ...make(m, "il Laboratorio Tarassaco", 0, o.id === "porta" ? "barattolo" : o.id === "lettera" ? "silenzio" : "registratore"), grade: 5 as Grade, coat: "perla" as CoatId, quirk: null, known: true, worn: 0 }; return say(o.r, [take(a, m, q), xp(a, 150)], { piece: q });
      }
    }
    return no("comando sconosciuto");
  }

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (isPart(p.piece)) m.bag.push({ ...make(m, "il banco di prova", 0, p.piece), grade: clamp(Number(p.grade ?? 3), 1, 5) as Grade, quirk: has(QUIRKS, p.quirk) ? p.quirk : null, known: Boolean(p.known), worn: Number(p.worn ?? 0) });
    if (p.full) (m.charge = 100), (m.day = { ...m.day, talks: 0, runs: 0, bouts: 0, gone: [] }), ask(m);
    if (p.due && m.out) m.out.until = now() - 1;
    if (typeof p.mem === "number") for (let i = 0; i < p.mem; i += 1) remember(a, m);
    if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    if (typeof p.worn === "number") for (const x of parts(m)) x.worn = p.worn;
    touch(a);
    return { ok: true, data: { m, view: view(a) } };
  }

  // ---------------------------------------------------------------- come pesa sul resto del mondo
  const gone = (a: AgentDoc) => { const m = mine.get(a.id) ?? (others.has(a.id) ? meOf(a) : null); return m?.open ? m : null; };
  /** Se fa la guardia, chi entra lavora peggio, e lui se ne ricorda la faccia. */
  game.robGuard = (a) => { const m = gone(a); if (m?.out?.kind !== "guardia" || m.out.until <= now()) return null; const s = specsOf(m.body); return { slow: 0.04 + s.fiuto * 0.012, sees: Math.random() < 0.25 + s.fiuto * 0.05 }; };
  game.robSaw = (a, who, caught) => { const m = gone(a); if (!m) return; stat(a, "guard"), bond(a, m, 2); if (caught) stat(a, "guard:caught"); write(m, caught ? `Preso: ${who}. Gli ho detto che siamo chiusi.` : `Ho visto passare ${who}. L'ho guardato bene.`), touch(a); };
  /** Alle veglie nel furgone viene volentieri, se vi conoscete e se è a casa. */
  game.robVan = (a) => { const m = gone(a); if (!m || m.out || m.run || m.ring || m.bond < 10 || m.charge < 10) return null; m.charge -= 8, stat(a, "van"), bond(a, m, 1), touch(a); return pick(VAN); };
  /** Fra quello che si apre al banco, e ai ritrovi giusti, ogni tanto c'è un pezzo per lui. */
  function gift(a: AgentDoc, from: string, luck = 0) { const m = meOf(a), p = make(m, from, luck); take(a, m, p); game.out.toast(a.id, `${pick(GOT)}${PARTS[p.part].label}`, "ok"); }
  game.robGather = (a, kind) => { if (kind === "robot") gift(a, "la battaglia dei robot", 0.25), stat(a, "gather"); else if (kind === "saldature" || kind === "cimeli") gift(a, "un ritrovo"); };
  const bump0 = game.bump.bind(game);
  game.bump = (a, k, n = 1) => { const r = bump0(a, k, n); if (!a.npc && k === "bn:done" && Math.random() < 0.4) gift(a, "il banco", 0.05); return r; };

  let beat = 0;
  game.onPulse.push(() => {
    if (now() - beat < MIN) return; beat = now();
    for (const [id, m] of mine) { const a = game.agents.get(id); if (a && !a.npc && m.out && m.out.until <= now()) turn(a, m), touch(a); }
    // chi è uscito prima di un riavvio torna lo stesso
    for (const id of others.keys()) if (!game.agents.has(id)) others.delete(id), (worldDirty = true); else if (!mine.has(id)) meOf(game.agents.get(id)!);
  });
  game.robPulse = (a): RobPulse => { const m = gone(a); if (!m) return null; return { open: true, back: Boolean(m.report), talk: Boolean(m.talk && !m.out && m.day.talks < TALKS_DAY), run: Boolean(m.run || (m.ring && !m.ring.bout.end)), name: m.name }; };
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "robot" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("robot", id, m); else game.store.remove("robot", id), mine.delete(id); }
      dirty.clear();
      if (worldDirty) (worldDirty = false), game.store.put("robot", "world", Object.fromEntries(others));
    },
    meOf, view,
  };
}
export type Robot = ReturnType<typeof installRobot>;
