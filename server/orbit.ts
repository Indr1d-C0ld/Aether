// Il cielo sopra, all'opera (regole e orbite in shared/orbit.ts, parole in server/orbit-text.ts).
// Le orbite non hanno stato: qui si salva quello che ognuno ha ricevuto, e le due cose che sono di tutti, i satelliti risvegliati e la quota della Rondine.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installOrgs } from "./orgs.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { Sky } from "./sky.ts";
import { fmtCr } from "../shared/rules.ts";
import { moonAt } from "../shared/air.ts";
import {
  airing, antFor, autoAim, bookMax, CMDS, COVER_K, COVER_MIN, DEAD_IDS, FAULT_IDS, FAULTS, GEARS, GEAR_IDS, glintsOf, GROUPS, HEAR, lessKey, linesOf, litAt, lookAt, MEMORIES, okSamples, passesOf, quality, SATS, SAT_IDS, SCENE_IDS, SECRET_AT, SELL, SHEETS, STATIONS, STATION_IDS, STRIPS, sunOver, telemetry, trackOf, under,
  type Adopted, type CmdId, type FaultId, type GearId, type Got, type OrbPulse, type OrbReply, type OrbView, type Pass, type PassRow, type SatId, type SatKind, type SceneId, type Sheet, type Site, type StationId, type Telemetry,
} from "../shared/orbit.ts";
import { RESIDENTS, TOWNS, hash, localDay, residentById, roll, townByName, type Town } from "./crowd-gen.ts";
import { cellsAt, kpAt, placeOf } from "./air-gen.ts";
import { CALLS, COPY_NO, COPY_OK, COUNT_NO, COUNT_OK, EYE_NO, EYE_OK, FIX_SAY, FIX_WRONG, HEAR_OK, LOOKUPS, MEMORY, PASS_MEH, PASS_NO, PASS_OK, SHEET, SHIFT, SHIFT_END, SNIPPETS, SPY_OK, TALKS, TITLES, WAKE } from "./orbit-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Mine = Got & { real?: number; line?: number };
type Me = {
  open: boolean; gear: GearId[]; books: (Pass & { city: string; noise: number })[]; done: Record<string, { how: "si" | "no" | "auto"; los: number }>; eyed: Record<string, number>;
  got: Mine[]; heard: OrbView["heard"]; day: { d: number; office: number; clients: number }; crew: number; talks: number[]; cover: number; cities: string[];
  copied: Partial<Record<StationId, number>>; step: Partial<Record<StationId, number>>; pages: StationId[]; sheets: Sheet[]; dead: Partial<Record<SatId, { left: FaultId[]; tel: Telemetry; at: number }>>;
  memories: number[]; shift: { d: number; n: number }; end: boolean; scenes: Partial<Record<SceneId, number>>; eyes: number; book: Record<string, number>; log: OrbView["log"]; n: number;
};
type World = { adopted: Partial<Record<SatId, Adopted & { id: string }>>; alt: number; at: number; folk: number; /** quanti giocatori fanno i turni */ hands: number };

const now = () => Date.now();
const MIN = 60_000, H = 3600_000, DAY = 24 * H;
const OFFICE = 6, CLIENTS = 6, KEEP = 24, AHEAD = 14 * H, FORGET = 21 * DAY;
/** Dove la Rondine deve stare, e quanto scende da sola in un'ora. */
const HOME_ALT = 1131, SINK = 0.035, LIFT = 0.4;
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const has = <K extends string>(o: Partial<Record<K, unknown>>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";

export function installOrbit(game: Game, w: { crowd: ReturnType<typeof installCrowd>; orgs: ReturnType<typeof installOrgs>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; sky: Sky }) {
  const people = w.crowd.api;
  const mine = new Map<string, Me>();
  const dirty = new Set<string>();
  const world: World = { adopted: {}, alt: HOME_ALT, at: now(), folk: 0, hands: 0, ...(game.store.get<Partial<World>>("orbit", "world") ?? {}) };
  let worldDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `ob:${k}`, n); };
  const first = (a: AgentDoc, k: string) => { if (a.counters[`ob:${k}`] === undefined) stat(a, k); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`ob:${k}`] ?? 0; if (n > c) game.bump(a, `ob:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const good = (a: AgentDoc, n: number) => { a.ethics = clamp(a.ethics + n, -100, 100); };

  const blank = (): Me => ({
    open: false, gear: ["dipolo"], books: [], done: {}, eyed: {}, got: [], heard: {}, day: { d: 0, office: 0, clients: 0 }, crew: 0, talks: [], cover: 0, cities: [], copied: {}, step: {}, pages: [], sheets: [], dead: {}, memories: [], shift: { d: 0, n: 0 }, end: false, scenes: {}, eyes: 0, book: {}, log: [], n: 0,
  });
  function meOf(a: AgentDoc): Me { let m = mine.get(a.id); if (!m) mine.set(a.id, (m = { ...blank(), ...(game.store.get<Partial<Me>>("orbit", a.id) ?? {}) })); return m; }
  const here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? w.shops.home(a);
  const aboard = (a: AgentDoc) => w.travel.cityNow(a) === null;
  const today = (a: AgentDoc) => localDay(w.shops.home(a).x, now());
  const siteOf = (t: Town): Site => placeOf(t);
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const write = (m: Me, text: string) => { m.log.unshift({ at: now(), text }), (m.log.length = Math.min(m.log.length, 40)); };
  const readOf = (m: Me) => m.sheets.filter((s) => s.text).length;
  const found = (m: Me) => readOf(m) >= SECRET_AT;
  /** Un satellite spento che qualcuno ha risvegliato diventa la voce di tutti. */
  const kindOf = (id: SatId, a?: AgentDoc, pass = ""): SatKind => (!world.adopted[id] || (a && a.counters[`ob:woke:${id}`] === undefined && roll(`ancora:${pass}`) < 0.5) ? SATS[id].kind : "radio");
  const nameOf = (id: SatId) => world.adopted[id]?.name ?? SATS[id].label;
  /** Il fruscio di adesso: sole, fulmini e pioggia. */
  function noiseAt(t: Town) { const a = people.airNow(t), k = kpAt(now()); return Math.round(clamp(0.1 + (k >= 6 ? 0.12 : k >= 4.5 ? 0.06 : 0) + a.charge * 0.16 + (a.rain > 4 ? 0.04 : 0), 0.08, 0.4) * 100) / 100; }

  // ---------------------------------------------------------------- i passaggi
  const memo = new Map<string, { at: number; l: Pass[] }>();
  /** Tutti i passaggi sopra una città, da un'ora fa a stanotte. Uguali per tutti: si calcolano ogni venti minuti. */
  function passes(t: Town): Pass[] {
    const at = Math.floor(now() / (20 * MIN)), q = memo.get(t.city);
    if (q?.at === at) return q.l;
    const s = siteOf(t), l = SAT_IDS.flatMap((k) => passesOf(k, s, at * 20 * MIN - H, at * 20 * MIN + AHEAD + 20 * MIN)).sort((x, y) => x.aos - y.aos);
    if (memo.size > 90) memo.clear();
    memo.set(t.city, { at, l });
    return l;
  }
  for (const a of game.recent()) game.warm.push(() => void passes(here(a)));
  const mayHear = (m: Me, p: Pass) => p.sat !== "rondine" || found(m);
  function whyNot(m: Me, p: Pass): string | null { const s = SATS[p.sat]; return antFor(m.gear, s.band) ? null : s.band === "uhf" ? "serve un'antenna per i 435 MHz" : "serve una parabola"; }
  const row = (m: Me, p: Pass): PassRow => ({ ...p, booked: m.books.some((b) => b.id === p.id), done: m.done[p.id]?.how ?? null, why: whyNot(m, p), seen: Boolean(m.eyed[p.id]) });

  /** Quello che resta di un passaggio: dipende da chi passava. */
  function receive(a: AgentDoc, m: Me, p: Pass, city: string, lines: number[], auto: boolean): Mine | null {
    const q = quality(lines), t = townByName.get(city)!, kind = kindOf(p.sat, a, p.id), at = p.tca, id = `r${(m.n += 1)}`;
    m.done[p.id] = { how: auto ? "auto" : q >= 0.12 ? "si" : "no", los: p.los };
    if (q < 0.12) return stat(a, "snow"), null;
    const o = m.heard[p.sat];
    m.heard[p.sat] = { n: (o?.n ?? 0) + 1, best: Math.max(o?.best ?? 0, q), at };
    if (!m.cities.includes(city)) m.cities.push(city), stat(a, `city:${city}`);
    stat(a, auto ? "auto" : "catch"), stat(a, `kind:${kind}`), first(a, `sat:${p.sat}`), count(m, kind);
    if (!auto) { if (q >= 0.7) stat(a, "clean"); if (p.max >= 75) stat(a, "zenith"); if (sunOver(t.lat, placeOf(t).lon, at) < -6) stat(a, "dark"); peak(a, "best", Math.round(q * 100)); }
    const g: Mine = { id, sat: p.sat, kind, at, city, q, lines, auto };
    const z = (k: string) => roll(`${a.id}:${p.id}:${k}`);
    if (kind === "meteo") { const u = under(p.sat, at); Object.assign(g, { sold: false, lat: Math.round(u.lat * 10) / 10, lon: Math.round(u.lon * 10) / 10, cells: cellsAt(at).filter((c) => Math.abs(c.lat - u.lat) < 42 && Math.abs(((c.lon - u.lon + 540) % 360) - 180) < 48) } satisfies Partial<Mine>); }
    else if (kind === "occhi") {
      const n = 3 + Math.floor(z("n") * 6), low = Math.max(1, n - Math.floor(z("lo") * 4)), order = Array.from({ length: STRIPS }, (_, i) => i).sort((x, y) => z(`o${x}`) - z(`o${y}`)), u = under(p.sat, at);
      if (order.every((x, i) => x === i)) order.reverse();
      const town = [...TOWNS].sort((x, y) => Math.hypot(x.lat - u.lat, ((placeOf(x).lon - u.lon + 540) % 360) - 180) - Math.hypot(y.lat - u.lat, ((placeOf(y).lon - u.lon + 540) % 360) - 180))[0]!;
      Object.assign(g, { scene: SCENE_IDS[Math.floor(z("s") * SCENE_IDS.length)]!, seed: Math.floor(z("seed") * 9000), real: n, order, built: false, opts: [low, low + 1, low + 2, low + 3], right: null, went: null, over: town.city } satisfies Partial<Mine>);
    } else if (kind === "radio") {
      const u = under(p.sat, at), wide = RESIDENTS.filter((r) => { const q2 = people.townOf(r); return !people.jailed(r) && q2.city !== city && Math.hypot(q2.lat - u.lat, ((placeOf(q2).lon - u.lon + 540) % 360) - 180) < 32; }), r = (wide.length ? wide : RESIDENTS)[Math.floor(z("r") * (wide.length || RESIDENTS.length))]!, line = Math.floor(z("c") * CALLS.length), owner = world.adopted[p.sat];
      if (owner) { owner.heard = now(), (owner.n += 1), (worldDirty = true); if (owner.id !== a.id) { stat(a, "guest"); const o2 = game.agents.get(owner.id); if (o2) game.bump(o2, "ob:hosted", 1); } }
      Object.assign(g, { pid: r.id, who: r.name, face: { id: r.id, sex: r.sex }, from: people.townOf(r).city, says: CALLS[line]!.says, replies: CALLS[line]!.opts.map((x) => x[0]), line } satisfies Partial<Mine>);
    } else if (kind === "ponte") { const line = Math.floor(z("p") * SNIPPETS.length); Object.assign(g, { says: SNIPPETS[line]!, took: null, line } satisfies Partial<Mine>); }
    else if (kind === "casa") { const free = TALKS.map((_, i) => i).filter((i) => !m.talks.includes(i)), line = (free.length ? free : TALKS.map((_, i) => i))[Math.floor(z("t") * (free.length || TALKS.length))]!; Object.assign(g, { crew: TALKS[line]!.crew, says: TALKS[line]!.says, replies: TALKS[line]!.opts.map((x) => x[0]), done: false, line } satisfies Partial<Mine>); }
    else if (kind === "spento") {
      const d = (m.dead[p.sat] ??= { left: [...FAULT_IDS].sort((x, y) => roll(`${a.id}:${p.sat}:${x}`) - roll(`${a.id}:${p.sat}:${y}`)).slice(0, 3), tel: telemetry([], z), at });
      d.tel = telemetry(d.left, z), (d.at = at), Object.assign(g, { tel: d.tel, sent: null } satisfies Partial<Mine>);
    } else { const free = Array.from({ length: MEMORIES }, (_, i) => i).filter((i) => !m.memories.includes(i)), i = free.length ? free[Math.floor(z("m") * free.length)]! : Math.floor(z("m") * MEMORIES); if (free.length) m.memories.push(i), stat(a, "memory"); Object.assign(g, { memory: i, says: MEMORY[i]!, done: true } satisfies Partial<Mine>); stat(a, "rondine"); }
    m.got.unshift(g), (m.got.length = Math.min(m.got.length, KEEP));
    pages(a, m, g);
    return g;
  }
  /** Le pagine del cifrario: ognuna salta fuori da una cosa diversa. */
  function pages(a: AgentDoc, m: Me, g?: Mine): StationId[] {
    const b = m.book, ok: Record<StationId, boolean> = { carillon: (b.build ?? 0) >= 1, contabile: (b.worked ?? 0) >= 2, metronomo: m.crew >= 5, campane: (b.reply ?? 0) >= 3, zanzara: (b.hear ?? 0) >= 2, marea: g?.kind === "meteo" && g.q >= 0.6, orologiaio: m.cities.length >= 3, buonanotte: m.eyes >= 3 };
    const l = STATION_IDS.filter((k) => ok[k] && !m.pages.includes(k));
    for (const k of l) m.pages.push(k), stat(a, "page"), write(m, `Trovata una pagina di cifrario: ${STATIONS[k].label}.`), game.out.toast(a.id, `Una pagina di cifrario: ${STATIONS[k].label}`, "ok");
    return l;
  }
  /** Le registrazioni prenotate si fanno da sole, anche a gioco chiuso. */
  function settle(a: AgentDoc, m: Me, tell = false) {
    const due = m.books.filter((b) => b.los < now());
    if (due.length) {
      m.books = m.books.filter((b) => !due.includes(b)), dirty.add(a.id);
      for (const b of due) {
        const t = townByName.get(b.city), ant = antFor(m.gear, SATS[b.sat].band);
        if (!t || !ant || m.done[b.id]) continue;
        const track = trackOf(b, siteOf(t)), g = receive(a, m, b, b.city, linesOf(track, autoAim(track, m.gear), ant, m.gear, b.noise), true);
        write(m, g ? `Registrato ${nameOf(b.sat)}, sopra ${b.city}.` : `${nameOf(b.sat)} è passato sopra ${b.city}: solo fruscio.`);
        if (tell && g) game.out.toast(a.id, `Il registratore ha preso ${nameOf(b.sat)}`, "ok");
      }
    }
    for (const [k, x] of Object.entries(m.done)) if (x.los < now() - 2 * H) delete m.done[k], dirty.add(a.id);
    for (const [k, x] of Object.entries(m.eyed)) if (x < now() - 2 * H) delete m.eyed[k];
  }
  const turn = (a: AgentDoc, m: Me) => { const d = today(a); if (m.day.d !== d) (m.day = { d, office: 0, clients: 0 }), dirty.add(a.id); };

  // ---------------------------------------------------------------- i numeri
  const digits = (k: string) => String(hash(k) % 100000).padStart(5, "0");
  const keyOf = (id: StationId) => digits(`pagina:${id}`);
  const stepOf = (m: Me, id: StationId) => m.step[id] ?? 0;
  /** I gruppi di un foglietto: il primo dice quale pagina usare, gli altri sono cifre. */
  const groupsOf = (id: StationId, step: number) => [keyOf(id), ...Array.from({ length: GROUPS - 1 }, (_, i) => digits(`${id}:${step}:${i}`))];

  // ---------------------------------------------------------------- la Rondine
  /** Scende da sola, piano. Se nessuno fa il turno ci pensano gli altri otto: chi gioca aiuta, non regge il mondo da solo. */
  function sink() { const h = (now() - world.at) / H; if (h < 0.25) return; world.at = now(), (world.alt -= SINK * h); if (world.alt < HOME_ALT - 3) (world.alt += LIFT * 4), (world.folk += 1); world.alt = clamp(world.alt, HOME_ALT - 6, HOME_ALT + 6), (worldDirty = true); }
  const keepers = () => world.hands + 8;

  // ---------------------------------------------------------------- quello che si vede
  const clean = ({ real: _r, line: _l, ...g }: Mine): Got => ({ ...g, n: g.right === null || g.right === undefined ? undefined : _r });
  function view(a: AgentDoc): OrbView {
    const m = meOf(a);
    turn(a, m), settle(a, m), sink();
    const t = here(a), s = siteOf(t), n = now(), air = people.airNow(t), l = passes(t).filter((p) => p.los > n - 2 * MIN && mayHear(m, p)).map((p) => row(m, p)), fnd = found(m);
    return {
      now: n, site: s, hour: people.hourAt(t.x), sun: sunOver(s.lat, s.lon, n), moon: moonAt(n), w: air.w, cloud: air.cloud, kp: kpAt(n), noise: noiseAt(t), credits: a.credits, handle: a.handle, aboard: aboard(a), gear: m.gear, bookMax: bookMax(m.gear),
      passes: l.slice(0, 48), next: l.find((p) => p.los > n && !p.done && !p.why) ?? null, got: m.got.map(clean), heard: m.heard, left: { office: OFFICE - m.day.office, clients: CLIENTS - m.day.clients }, crew: m.crew, cover: m.cover > n ? m.cover : 0,
      stations: STATION_IDS.map((id) => { const q = airing(id, n); return { id, ...q, step: stepOf(m, id), heard: m.copied[id] === q.from, page: m.pages.includes(id) ? keyOf(id) : null }; }), sheets: m.sheets, read: readOf(m),
      dead: DEAD_IDS.map((sat) => { const d = m.dead[sat], w2 = world.adopted[sat]; return { sat, faults: d ? d.left.length : null, tel: d?.tel ?? null, at: d?.at ?? 0, adopted: w2 ? { by: w2.by, name: w2.name, at: w2.at, heard: w2.heard, n: w2.n } : null, mine: w2?.id === a.id }; }),
      rondine: fnd ? { alt: Math.round(world.alt * 10) / 10, keepers: keepers(), mine: m.shift.n, today: m.shift.d === today(a), memories: m.memories, done: m.end } : null,
      scenes: m.scenes, eyes: m.eyes, book: m.book, log: m.log,
    };
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error });
    const m = meOf(a);
    if (p.dev && dev()) return devAct(a, m, p);
    turn(a, m), settle(a, m);
    const say = (says: string, gains: string[] = [], bad = false, got?: Mine): R => (dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id), { ok: true, data: { says, gains, bad, view: view(a), ...(got ? { got: clean(got) } : {}) } satisfies OrbReply });
    const gotOf = (k: SatKind) => m.got.find((g) => g.id === p.got && g.kind === k);
    switch (p.cmd) {
      case "view": if (p.open) { stat(a, "open"); if (!m.open) (m.open = true), dirty.add(a.id); } return say("");
      case "buy": {
        if (!has(GEARS, p.id)) return no("quel pezzo non esiste");
        if (m.gear.includes(p.id)) return no("ce l'hai già");
        const g = GEARS[p.id];
        if (a.credits < g.cost) return no(`servono ${fmtCr(g.cost)}`);
        a.credits -= g.cost, m.gear.push(p.id), stat(a, "gear"), peak(a, "gears", m.gear.length);
        return say(`${g.label}: montata la staffa, stretto il dado, avanzata una vite.`, [`−${fmtCr(g.cost)}`]);
      }
      // ------ i passaggi
      case "book": {
        if (aboard(a)) return no("in viaggio non c'è un tetto dove lasciare l'antenna");
        const q = passes(here(a)).find((x) => x.id === p.id && mayHear(m, x)), i = m.books.findIndex((b) => b.id === p.id);
        if (i >= 0) return m.books.splice(i, 1), say("Prenotazione tolta.");
        if (!q || q.los < now()) return no("quel passaggio non c'è più");
        if (m.done[q.id]) return no("questo passaggio l'hai già ascoltato");
        const why = whyNot(m, q);
        if (why) return no(why);
        if (m.books.length >= bookMax(m.gear)) return no(`il registratore tiene ${bookMax(m.gear)} prenotazioni`);
        if (m.books.some((b) => b.aos < q.los && q.aos < b.los)) return no("a quell'ora il registratore ascolta già un altro satellite");
        m.books.push({ ...q, city: here(a).city, noise: noiseAt(here(a)) }), stat(a, "book");
        return say(m.gear.includes("rotore") ? "Prenotato. Il rotore farà il resto." : "Prenotato. L'antenna guarderà in alto e prenderà quello che può.");
      }
      case "catch": {
        if (aboard(a)) return no("in viaggio non c'è un tetto dove puntare l'antenna");
        const t = here(a), q = passes(t).find((x) => x.id === p.id && mayHear(m, x));
        if (!q) return no("quel passaggio non c'è più");
        if (now() < q.aos - 5000) return no("non è ancora sopra l'orizzonte");
        if (now() > q.los + 90_000) return no("è già tramontato");
        if (m.done[q.id]) return no("questo passaggio l'hai già ascoltato");
        const why = whyNot(m, q);
        if (why) return no(why);
        if (!okSamples(p.s)) return no("il nastro è rovinato");
        m.books = m.books.filter((b) => b.id !== q.id);
        const lines = linesOf(trackOf(q, siteOf(t)), p.s, antFor(m.gear, SATS[q.sat].band)!, m.gear, noiseAt(t)), g = receive(a, m, q, t.city, lines, false);
        if (!g) return say(pick(PASS_NO), [xp(a, 2)], true);
        const fresh = m.heard[q.sat]!.n === 1;
        return say(pick(g.q >= 0.5 ? PASS_OK : PASS_MEH), [`qualità ${Math.round(g.q * 100)}%`, xp(a, Math.round(4 + g.q * 14 + (fresh ? 14 : 0))), ...(fresh ? ["una cartolina nuova nell'album"] : [])], false, g);
      }
      case "eye": {
        const t = here(a), q = passes(t).find((x) => x.id === p.id && mayHear(m, x)), i = p.pick;
        if (!q || !q.eye || now() < q.aos || now() > q.los + 60_000) return no("adesso non si vede niente");
        if (aboard(a)) return no("dal finestrino il cielo scappa via");
        if (people.airNow(t).cloud > 0.6) return no("ci sono le nuvole davanti");
        if (m.eyed[q.id]) return no("questo l'hai già cercato");
        const l = glintsOf(q.id);
        if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= l.length) return no("quale luce?");
        m.eyed[q.id] = q.los, stat(a, "eyetry");
        if (l[i]!.kind !== "satellite") return say(EYE_NO[l[i]!.kind === "aereo" ? 0 : 1]!, [], true);
        m.eyes += 1, stat(a, "eye"), pages(a, m);
        return say(`${nameOf(q.sat)}. ${pick(EYE_OK)}`, [xp(a, m.gear.includes("binocolo") ? 14 : 8), ...(m.gear.includes("binocolo") ? [cash(a, 25)] : [])]);
      }
      // ------ quello che si è ricevuto
      case "office": {
        const g = gotOf("meteo");
        if (!g) return no("quella fotografia non c'è");
        if (g.sold) return no("questa l'Ufficio ce l'ha già");
        if (m.day.office >= OFFICE) return no("per oggi l'Ufficio ha abbastanza nuvole");
        const u = under(g.sat, g.at), storm = cellsAt(g.at).find((c) => c.name && Math.abs(c.lat - u.lat) < 16 && Math.abs(((c.lon - u.lon + 540) % 360) - 180) < 20);
        g.sold = true, (m.day.office += 1), w.sky.refresh(a, g.q >= 0.5 ? 6 : 2), stat(a, "office"); if (storm) stat(a, "storm");
        return say(storm ? `Al centro c'è «${storm.name}», vista da sopra. All'Ufficio si passano la fotografia di scrivania in scrivania.` : "L'Ufficio la appende accanto alle altre. Le tue previsioni, intanto, migliorano.", [cash(a, Math.round(25 + g.q * 85 + (storm ? 45 : 0))), `previsioni più precise per ${g.q >= 0.5 ? 6 : 2} ore`]);
      }
      case "build": {
        const g = gotOf("occhi"), o = p.order;
        if (!g) return no("quella fotografia non c'è");
        if (g.built) return no("è già ricomposta");
        if (!Array.isArray(o) || o.length !== STRIPS) return no("mancano delle strisce");
        if (!o.every((x, i) => x === i)) return stat(a, "askew"), say("Quasi. Da qualche parte una strada finisce in mare.", [], true);
        g.built = true, (g.order = o.map(Number)), stat(a, "build"), count(m, "build");
        const l = pages(a, m);
        return say(l.length ? "Le strisce combaciano. Sul bordo, a matita, qualcuno ha scritto dei numeri." : "Le strisce combaciano. Adesso si vede che cosa c'è là sotto.", [xp(a, 10)]);
      }
      case "count": {
        const g = gotOf("occhi"), n = p.n;
        if (!g?.built) return no("prima va ricomposta");
        if (g.right !== null) return no("li hai già contati");
        if (typeof n !== "number" || !g.opts!.includes(n)) return no("quanti?");
        g.right = n === g.real, stat(a, "count"); if (g.right) stat(a, "exact"), first(a, `scene:${g.scene}`);
        return g.right ? say(pick(COUNT_OK), [xp(a, 12)]) : say(pick(COUNT_NO).replace("{n}", String(g.real)), [], true);
      }
      case "sell": {
        const g = gotOf("occhi"), to = p.to;
        if (!g || g.right === null) return no("prima bisogna sapere che cosa si vede");
        if (g.went) return no("questa ha già preso la sua strada");
        if (!has(SELL, to)) return no("a chi?");
        if (to !== "tieni" && m.day.clients >= CLIENTS) return no("per oggi nessuno vuole più vedere niente");
        g.went = to, stat(a, `sell:${to}`), stat(a, "sold");
        const k = 0.5 + g.q * 0.5, ok = g.right ? 1 : 0.45;
        if (to === "tieni") return (m.scenes[g.scene!] = (m.scenes[g.scene!] ?? 0) + 1), say("Nell'album, con la data e nessun commento.", [xp(a, 6)]);
        m.day.clients += 1;
        if (to === "cliente") return good(a, -2), say(g.right ? SPY_OK[g.scene!] : "Il numero era sbagliato. Pagano la metà, e fanno il viso lungo.", [cash(a, Math.round(170 * k * ok))]);
        if (to === "giornale") { if (g.right) game.addFame(a, 2), w.orgs.news("gente", `Una fotografia dall'alto, arrivata senza firma, mostra quello che c'è vicino a ${g.over}.`, null); return say(g.right ? "Prima pagina, sotto la piega. La didascalia è tua, il nome no." : "Il giornale controlla, telefona, e non pubblica.", [cash(a, Math.round(95 * k * ok)), ...(g.right ? ["+2 fama"] : [])]); }
        const t = townByName.get(g.over!)!, l = RESIDENTS.filter((r) => people.townOf(r).city === t.city), r = l.length ? pick(l) : null;
        good(a, 2); if (r) people.meet(a, r.id, 7);
        return say(r ? `${r.name}, da ${t.city}: «Non lo sapeva nessuno. Adesso lo sanno tutti. Grazie.»` : "Qualcuno, là sotto, chiude le finestre in tempo.", [xp(a, 14), ...(r ? [`${r.name}: ora vi conoscete`] : [])]);
      }
      case "reply": {
        const g = gotOf("radio"), i = p.i;
        if (!g) return no("quella chiamata non c'è");
        if (g.reply) return no("avete già parlato");
        const o = typeof i === "number" && Number.isInteger(i) ? CALLS[g.line!]!.opts[i] : undefined;
        if (!o) return no("che cosa rispondi?");
        g.reply = o[1], people.meet(a, g.pid!, 8), stat(a, "reply"), count(m, "reply"), first(a, `pal:${g.pid}`);
        const l = pages(a, m);
        return say(l.length ? `${o[1]} Prima di sparire legge ad alta voce un foglietto trovato in un libro di ricette. Sono numeri.` : o[1], [`${g.who}: ora vi conoscete`, xp(a, 8)]);
      }
      case "hear": {
        const g = gotOf("ponte"), how = p.how;
        if (!g) return no("quella telefonata non c'è");
        if (g.took) return no("è già andata dove doveva andare");
        if (!has(HEAR, how)) return no("che cosa ne fai?");
        g.took = how, stat(a, "hear"), stat(a, `hear:${how}`), count(m, "hear");
        const l = pages(a, m), more = l.length ? " In mezzo alla linea, per tre secondi, una voce legge cinque cifre." : "";
        if (how === "vendi") return good(a, -2), say(HEAR_OK.vendi + more, [cash(a, Math.round(50 + g.q * 60))]);
        if (how === "restituisci") return good(a, 2), say(HEAR_OK.restituisci + more, [xp(a, 14)]);
        m.cover = now() + COVER_MIN * MIN;
        return say(HEAR_OK.copri + more, [`trace più lento per ${COVER_MIN} minuti`]);
      }
      case "talk": {
        const g = gotOf("casa"), i = p.i;
        if (!g) return no("il Belvedere è già oltre l'orizzonte");
        if (g.done) return no("avete già parlato");
        const o = typeof i === "number" && Number.isInteger(i) ? TALKS[g.line!]!.opts[i] : undefined;
        if (!o) return no("che cosa rispondi?");
        g.done = true, (g.reply = o[1]), (m.crew += 1 + o[2]), m.talks.push(g.line!); if (m.talks.length >= TALKS.length) m.talks = [];
        stat(a, "talk"), peak(a, "crew", m.crew);
        const l = pages(a, m);
        return say(l.length ? `${o[1]} Poi, piano: «C'è una pagina, vicino all'oblò. Te la leggo.»` : o[1], [xp(a, 8 + o[2] * 4)]);
      }
      case "command": {
        const g = gotOf("spento"), c = p.c;
        if (!g) return no("quella telemetria non c'è");
        if (g.sent) return no("un comando per passaggio: aspetta che torni");
        if (!has(CMDS, c)) return no("quale comando?");
        const d = m.dead[g.sat]!, f = d.left.find((x) => FAULTS[x].cmd === (c as CmdId));
        g.sent = c, (g.worked = Boolean(f)), stat(a, "command");
        if (!f) return stat(a, "wrongcmd"), say(pick(FIX_WRONG), [], true);
        d.left = d.left.filter((x) => x !== f), stat(a, "worked"), count(m, "worked"), pages(a, m);
        if (d.left.length) return say(FIX_SAY[f], [xp(a, 12), d.left.length === 1 ? "resta un guasto" : `restano ${d.left.length} guasti`]);
        delete m.dead[g.sat], stat(a, "wake"), first(a, `woke:${g.sat}`);
        const old = world.adopted[g.sat];
        if (!old) (world.adopted[g.sat] = { id: a.id, by: a.handle, name: SATS[g.sat].label, at: now(), heard: now(), n: 0 }), (worldDirty = true), w.orgs.news("gente", `${SATS[g.sat].label}, un satellite dato per morto, ha ripreso a trasmettere. A svegliarlo è stato qualcuno da un tetto di ${g.city}.`, null);
        return say(old ? `Risponde. Ma intanto l'aveva già svegliato ${old.by}: gli avete dato una mano in due.` : WAKE, [cash(a, 260), xp(a, 45), "+4 fama"].slice(0, (game.addFame(a, 4), 3)));
      }
      case "name": {
        const x = has(SATS, p.sat) ? world.adopted[p.sat] : undefined, n = typeof p.name === "string" ? p.name.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
        if (!x || x.id !== a.id) return no("il nome lo sceglie chi l'ha svegliato");
        if (!/^[\p{L}\d][\p{L}\d '’.-]{1,17}$/u.test(n)) return no("da due a diciotto lettere, cifre o spazi");
        if (SAT_IDS.some((k) => k !== p.sat && nameOf(k).toLowerCase() === n.toLowerCase())) return no("lassù qualcuno si chiama già così");
        x.name = n, (worldDirty = true), stat(a, "named");
        return say(`Da stanotte, negli elenchi, c'è scritto ${n}.`);
      }
      case "drop": { const i = m.got.findIndex((g) => g.id === p.got); if (i < 0) return no("non c'è"); m.got.splice(i, 1); return say(""); }
      // ------ i numeri
      case "listen": {
        if (!has(STATIONS, p.id)) return no("quella stazione non esiste");
        const q = airing(p.id, now()), st = stepOf(m, p.id);
        if (!q.on) return no("adesso su quella frequenza c'è solo mare");
        if (m.copied[p.id] === q.from) return no("questo l'hai già copiato: fra due ore cambia");
        if (st >= SHEETS) return no("ripete i foglietti che hai già");
        stat(a, "listen"), first(a, `st:${p.id}`);
        return { ok: true, data: { groups: groupsOf(p.id, st) } };
      }
      case "copy": {
        if (!has(STATIONS, p.id)) return no("quella stazione non esiste");
        const on = airing(p.id, now()), q = on.on ? on : airing(p.id, now() - 60_000), st = stepOf(m, p.id), l = p.groups; // finita da meno di un minuto vale ancora
        if (!q.on) return no("la trasmissione è finita");
        if (m.copied[p.id] === q.from || st >= SHEETS) return no("questo l'hai già copiato");
        if (!Array.isArray(l) || l.length !== GROUPS || !l.every((x) => typeof x === "string" && /^\d{0,5}$/.test(x))) return no("il foglietto è illeggibile");
        const real = groupsOf(p.id, st), ok = real.filter((x, i) => x === l[i]).length;
        if (ok < 3) return stat(a, "blot"), say(COPY_NO, [], true);
        m.copied[p.id] = q.from, (m.step[p.id] = st + 1), stat(a, "copy"); if (ok === GROUPS) stat(a, "perfect");
        m.sheets.unshift({ id: `${p.id}:${st}`, station: p.id, step: st, at: now(), groups: real, good: ok, text: null });
        return say(COPY_OK, [`${ok} gruppi giusti su ${GROUPS}`, xp(a, 4 + ok * 2)]);
      }
      case "read": {
        const s = m.sheets.find((x) => x.id === p.id);
        if (!s) return no("quel foglietto non c'è");
        if (s.text) return no("questo l'hai già letto");
        if (!has(STATIONS, p.page) || !m.pages.includes(p.page)) return no("quella pagina non ce l'hai");
        if (keyOf(p.page) !== s.groups[0]) return stat(a, "wrongpage"), say("Escono parole senza vocali. Il primo gruppo dice quale pagina serve.", [], true);
        if (p.v !== lessKey(s.groups[2]!, s.groups[0]!)) return say("Una cifra non torna. Si toglie la pagina dal gruppo, cifra per cifra: se non basta, si presta dieci.", [], true);
        const was = found(m);
        s.text = SHEET[s.station][s.step]!, stat(a, "read"), count(m, "read");
        if (!was && found(m)) return stat(a, "found"), game.feat(a, "swallow"), write(m, "Trovata la Rondine."), say(TITLES.found, [cash(a, 300), xp(a, 60), "un satellite nuovo nell'elenco"]);
        return say("I numeri diventano una voce.", [xp(a, 14)]);
      }
      case "shift": {
        if (!found(m)) return no("che turno?");
        const d = today(a);
        if (m.shift.d === d) return no("il tuo turno di oggi l'hai fatto");
        if (!m.shift.n) world.hands += 1;
        sink(), (world.alt = clamp(world.alt + LIFT, HOME_ALT - 6, HOME_ALT + 6)), (worldDirty = true), (m.shift = { d, n: m.shift.n + 1 }), stat(a, "shift");
        const end = !m.end && readOf(m) >= STATION_IDS.length * SHEETS;
        if (end) (m.end = true), stat(a, "end"), game.feat(a, "ninth"), write(m, "Il primo turno, con il nome in fondo all'elenco.");
        return say(end ? SHIFT_END : pick(SHIFT), [`+${Math.round(LIFT * 1000)} metri`, xp(a, end ? 80 : 10)]);
      }
    }
    return no("comando sconosciuto");
  }

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (p.gear) m.gear = [...GEAR_IDS];
    if (p.pages) m.pages = [...STATION_IDS];
    if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    const t = here(a);
    let got: Mine | null = null;
    // un passaggio qualunque di quel satellite, ricevuto con la qualità chiesta
    if (has(SATS, p.get)) { const q = Number(p.q ?? 0.8), at = now(); m.n += 1; got = receive(a, m, { id: `${p.get}:dev${m.n}:${t.city}`, sat: p.get, aos: at - 5 * MIN, los: at, tca: at - 2 * MIN, max: 60, az0: 0, az1: 180, eye: false }, t.city, Array.from({ length: 48 }, (_, i) => clamp(q + (roll(`${m.n}:${i}`) - 0.5) * 0.2, 0, 1)), false); }
    if (p.due) for (const b of m.books) b.los = now() - 1;
    if (typeof p.sheet === "string") { const [id, st] = p.sheet.split(":") as [StationId, string]; m.sheets.unshift({ id: `${id}:${st}`, station: id, step: Number(st), at: now(), groups: groupsOf(id, Number(st)), good: 5, text: p.read ? SHEET[id][Number(st)]! : null }), (m.step[id] = Math.max(stepOf(m, id), Number(st) + 1)); }
    if (p.wipe) world.adopted = {};
    if (typeof p.alt === "number") world.alt = p.alt;
    dirty.add(a.id);
    return { ok: true, data: { m, world, got, view: view(a), keys: Object.fromEntries(STATION_IDS.map((k) => [k, keyOf(k)])) } };
  }

  // ---------------------------------------------------------------- come pesa sul resto del mondo
  const prevTrace = game.mwTrace;
  game.mwTrace = (a) => (prevTrace?.(a) ?? 1) * ((mine.get((a as AgentDoc).id)?.cover ?? 0) > now() ? COVER_K : 1);
  let beat = 0;
  /** Quando il Belvedere passa al crepuscolo sopra una città con il cielo pulito, qualcuno per strada lo vede. */
  const told = new Map<string, number>();
  function lookUp() {
    const n = now(), rev = under("belvedere", n).rev;
    for (const t of TOWNS) {
      const s = siteOf(t);
      if (told.get(t.city) === rev || lookAt("belvedere", s, n).el < 25 || !litAt("belvedere", n)) continue;
      told.set(t.city, rev);
      const sun = sunOver(s.lat, s.lon, n);
      if (sun > -5 || sun < -28 || people.airNow(t).cloud > 0.45 || Math.random() < 0.4) continue;
      const l = RESIDENTS.filter((r) => people.townOf(r).city === t.city && !people.jailed(r) && !["dorme", "sonno", "letto"].includes(people.slotNow(r).act));
      if (l.length) people.say("posto", pick(l), t.city, pick(LOOKUPS));
    }
  }
  game.onPulse.push(() => {
    if (now() - beat < MIN) return;
    beat = now(), sink(), lookUp();
    for (const [id, m] of mine) { const a = game.agents.get(id); if (a && !a.npc && m.books.some((b) => b.los < now())) settle(a, m, game.online.has(id)), game.touch("agent", id), game.dirty.add(id); }
    for (const [k, x] of Object.entries(world.adopted) as [SatId, Adopted][]) if (now() - x.heard > FORGET) delete world.adopted[k], (worldDirty = true);
  });
  game.orbPulse = (a): OrbPulse => {
    const m = meOf(a), n = now(), l = m.open && !aboard(a) ? passes(here(a)) : [], can = (p: Pass) => p.los > n && !m.done[p.id] && mayHear(m, p) && !whyNot(m, p), over = l.find((p) => p.aos <= n && can(p));
    return { over: over?.sat ?? null, next: over ? 0 : (l.find((p) => p.aos > n && can(p))?.aos ?? 0), inbox: m.got.filter(open).length, station: STATION_IDS.find((k) => airing(k, n).on && m.copied[k] !== airing(k, n).from && stepOf(m, k) < SHEETS) ?? null, rondine: found(m) && m.shift.d !== today(a) };
  };
  /** Aspetta ancora qualcosa da chi l'ha ricevuto. */
  const open = (g: Got) => (g.kind === "meteo" ? !g.sold : g.kind === "occhi" ? !g.went : g.kind === "radio" ? !g.reply : g.kind === "ponte" ? !g.took : g.kind === "casa" ? !g.done : g.kind === "spento" ? !g.sent : false);
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "orbit" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("orbit", id, m); else game.store.remove("orbit", id), mine.delete(id); }
      dirty.clear();
      if (worldDirty) (worldDirty = false), game.store.put("orbit", "world", world);
    },
    meOf, view, world, passes, nameOf, isOpen: open,
  };
}
export type Orbit = ReturnType<typeof installOrbit>;
