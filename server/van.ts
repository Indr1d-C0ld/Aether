// Il furgone (regole in shared/van.ts, parole in server/van-text.ts): si allestisce e si vernicia, si guida da una città all'altra, si
// parcheggia per una veglia. Chi passa davanti ai finestrini è chi in quel momento sta davvero in quella città.
import type { AgentDoc, Game } from "./game.ts";
import type { installAgency } from "./agency.ts";
import type { installCalls } from "./calls.ts";
import type { installCrowd } from "./crowd.ts";
import type { installOnAir } from "./onair.ts";
import type { installShops } from "./shops.ts";
import type { installSite } from "./site.ts";
import type { installTravel } from "./travel.ts";
import type { Resident } from "./crowd-gen.ts";
import { dragOf } from "../shared/air.ts";
import { fmtCr } from "../shared/rules.ts";
import type { Face } from "../shared/crowd.ts";
import {
  FUEL_CR, MODELS, MODEL_IDS, MODS, PART_IDS, PATTERNS, ROADS, SENSES, SENSE_IDS, SIGNS, SPOTS, SPOT_IDS, TURNS, VEGLIE,
  blankVanBook, easyMs, ferryCr, fitOf, fits, fixCr, freeCells, isDriveInput, isPaint, kmOf, litres, nerveMax, oddsOf, paintCost, pairsIn, roadsFrom, runDrive, showOf, statsOf, towCr, wattMax, within,
  type DriveResult, type DriveSpec, type FurgoReply, type FurgoView, type JobKind, type JobView, type KnockView, type ModId, type ModelId, type Paint, type PartId, type Sense, type SignId, type Slot, type SpotId, type StakeEnd, type StakeNote, type StakeView, type ThingKind, type ThingView, type TripRow, type VanBook, type VanPulse, type VanView, type Who,
} from "../shared/van.ts";
import {
  BROKESAY, BURN, CARDS, DAWN, DODGE, DRIVESAY, EASYSAY, FERRYSAY, GATTO, GOOD, HIDE, JOBDONE, JOBKO, JOBTEXT, KNOCK, KNOCKKO, KNOCKOK, LEAVE, LOW, MISS, PATTUGLIA, REST, SEDE, SEE, SEEN, SEGNALE, WASH, cardById, type CEff,
} from "./van-text.ts";
import { LONECARDS, OPENSAY, STAKESAY } from "./loners-text.ts";
import { RESIDENTS, hash, residentById, townByName } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type VanS = { paint: Paint; sign: SignId; slots: Slot[]; wear: Record<PartId, number>; fuel: number; dirt: number; km: number; name: string };
type JobS = { id: string; kind: JobKind; client: string; q: string | null; text: number; from: string; to: string; cells: number; cr: number; until: number; state: "offerta" | "presa"; /** parole sue, se non viene dalla bacheca */ say?: string; /** com'è andato il viaggio finora: il tratto peggiore */ whole: number };
type Thing = { id: string; k: ThingKind; sense: Sense | null; pid: string | null; node: string | null; text: string; ttl: number; diff: number };
type Knock = { pid: string | null; text: string; opts: { id: string; label: string }[]; right: string };
type Stake = { spot: SpotId; city: string; turn: number; at: number; att: number; nerve: number; watt: number; fit: 0 | 1 | 2; cast: string[]; things: Thing[]; knock: Knock | null; knocked: number; notes: StakeNote[]; signs: Record<string, Sense[]>; tips: { node: string; sense: Sense }[]; waves: number; cats: number; trace: number[]; seed: number; hid: boolean; n: number; h0: number; boost?: Sense | null; lone?: boolean };
type Me = {
  open: boolean; cur: ModelId; vans: Partial<Record<ModelId, VanS>>; bag: ModId[]; signs: SignId[]; city: string; road: { from: string; to: string; id: string; ferry: boolean; at: number; until: number } | null; drive: { spec: DriveSpec; from: string; to: string; id: string; at: number } | null; stake: Stake | null; card: string | null; seen: string[];
  day: { d: number; veglie: number; city: string; seq: number; /** lavori di oggi già presi: non tornano in bacheca */ gone?: string[] }; jobs: JobS[]; hot: Record<string, number>; stickers: string[]; book: VanBook;
};
type State = { me: Record<string, Me> };
/** Quello che i tre della rivista (server/loners.ts) hanno da dire su strade, veglie e consegne. */
type Lone = {
  like?: (a: AgentDoc, n: number) => string; card?: (a: AgentDoc, city: string) => string | null; near?: (city: string) => boolean;
  stake?: (a: AgentDoc, city: string) => { near: boolean; sense: Sense | null; pid: string | null };
  ended?: (a: AgentDoc, city: string, spot: SpotId, full: string[]) => boolean; done?: (a: AgentDoc, kind: JobKind, cells: number) => string;
};
const loneCard = new Map(LONECARDS.map((c) => [c.id, c]));
const cardOf = (id: string) => cardById.get(id) ?? loneCard.get(id) ?? null;

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const mix = <T>(l: readonly T[]): T[] => { const o = [...l]; for (let i = o.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!]; } return o; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sgn = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
const dev = () => process.env.AETHER_DEV === "1";
const has = <K extends string>(o: Record<K, unknown>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const TAKEN = 3; // lavori presi insieme

export function installVan(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; site: ReturnType<typeof installSite>; agency: ReturnType<typeof installAgency>; onair: ReturnType<typeof installOnAir>; calls: ReturnType<typeof installCalls> }) {
  const people = w.crowd.api;
  const lone: Lone = {};
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("van", "state") ?? {}) };
  let dirty = false;
  const res = (id: string) => residentById.get(id)!;
  const faceOf = (r: Resident): Face => ({ id: r.id, sex: r.sex });
  const town = (c: string) => townByName.get(c)!;
  const fresh = (k: ModelId): VanS => ({ paint: { ...MODELS[k].paint }, sign: "niente", slots: Array.from({ length: MODELS[k].cells }, () => null), wear: { motore: 82, gomme: 82, freni: 82 }, fuel: MODELS[k].tank, dirt: 10, km: 0, name: "" });
  const blank = (a: AgentDoc): Me => {
    const v = fresh("pagnotta");
    v.wear = { motore: 58, gomme: 64, freni: 70 }; v.dirt = 72; v.fuel = 24;
    v.slots[0] = "cesta"; v.slots[1] = "fornello";
    return { open: false, cur: "pagnotta", vans: { pagnotta: v }, bag: [], signs: ["niente", "pane", "pacchi"], city: w.shops.home(a).city, road: null, drive: null, stake: null, card: null, seen: [], day: { d: 0, veglie: 0, city: "", seq: 0 }, jobs: [], hot: {}, stickers: [], book: blankVanBook() };
  };
  const van = (m: Me) => m.vans[m.cur]!;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `fu:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`fu:${k}`] ?? 0; if (n > c) game.bump(a, `fu:${k}`, n - c); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 30); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const spend = (a: AgentDoc, m: Me, cr: number): string | null => { if (a.credits < cr) return `servono ${fmtCr(cr)}`; a.credits -= cr; m.book.spent += cr; return null; };
  const cash = (a: AgentDoc, m: Me, n: number) => { a.credits += n; m.book.earned += n; game.bump(a, "earned", n); stat(a, "coins", n); return `+${fmtCr(n)}`; };
  const known = (a: AgentDoc, pid: string) => people.met(a, pid);
  const nameOf = (a: AgentDoc, r: Resident) => (known(a, r.id) ? r.name : cap(people.tradeOf(r).label));
  const whoOf = (a: AgentDoc, id: string, real = false): Who => { const r = res(id); return { id, name: real ? r.name : nameOf(a, r), trade: people.tradeOf(r).label, city: people.townOf(r).city, face: faceOf(r) }; };
  const trust = (a: AgentDoc, r: Resident, n: number) => { if (known(a, r.id)) return people.addTrust(a, r.id, n), `${r.name}: fiducia ${sgn(n)}`; if (n > 0) people.meet(a, r.id, n + 3); return `adesso conosci ${r.name}`; };
  const youOf = (a: AgentDoc) => w.travel.cityNow(a);
  const here = (a: AgentDoc, m: Me) => !m.road && youOf(a) === m.city;
  const stats = (m: Me) => statsOf(van(m).slots, m.cur);

  const meOf = (a: AgentDoc): Me => {
    const m = (state.me[a.id] ??= blank(a));
    if (m.road && now() >= m.road.until) landed(a, m);
    // un volante lasciato a metà strada, una veglia lasciata a metà
    if (m.drive && now() - m.drive.at > 30 * 60_000) m.drive = null;
    if (m.stake && now() - m.stake.at > 3 * H) endStake(a, m, "via");
    if (m.open && (m.day.d !== today() || m.day.city !== m.city)) newDay(m, a);
    m.jobs = m.jobs.filter((j) => j.until > now());
    return m;
  };
  function newDay(m: Me, a: AgentDoc) {
    if (m.day.d !== today()) (m.day.veglie = 0), (m.day.gone = []), (m.day.d = today());
    m.day.city = m.city;
    for (const [k, u] of Object.entries(m.hot)) if (u < now()) delete m.hot[k];
    m.jobs = m.jobs.filter((j) => j.state === "presa");
    m.jobs.push(...makeJobs(a, m).filter((j) => !m.day.gone?.includes(j.id) && !m.jobs.some((x) => x.id === j.id)));
    dirty = true;
  }

  // ---------------------------------------------------------------- i lavori
  const folkIn = (city: string) => RESIDENTS.filter((r) => { const s = people.slotNow(r); return !people.jailed(r) && (s.act === "trasferta" ? s.place === city : s.act !== "viaggio" && people.townOf(r).city === city); });
  function makeJobs(a: AgentDoc, m: Me): JobS[] {
    const seed = `${a.id}:${today()}:${m.city}`;
    const near = roadsFrom(m.city);
    const locals = RESIDENTS.filter((r) => people.townOf(r).city === m.city && !people.jailed(r));
    if (!locals.length || !near.length) return [];
    const kinds: JobKind[] = ["passaggio", hash(`${seed}k`) % 2 ? "trasporto" : "fragile", "veglia"];
    return kinds.map((kind, i) => {
      const z = hash(`${seed}:${i}`);
      const c = locals[z % locals.length]!;
      let to = near[(z >>> 5) % near.length]!.to;
      // a volte si va più lontano: due tratti invece di uno
      if (kind !== "veglia" && (z >>> 9) % 3 === 0) { const far = roadsFrom(to).filter((r) => r.to !== m.city); if (far.length) to = far[(z >>> 11) % far.length]!.to; }
      const pals = RESIDENTS.filter((r) => people.townOf(r).city === to && r.id !== c.id && !people.jailed(r));
      const q = kind === "veglia" ? pals[(z >>> 7) % Math.max(1, pals.length)] : undefined;
      const km = kmOf(town(m.city), town(to));
      const cells = kind === "passaggio" ? 0 : kind === "trasporto" ? 2 + ((z >>> 13) % 3) : kind === "fragile" ? 2 : 0;
      const base = { passaggio: 60, trasporto: 70, fragile: 95, veglia: 150 }[kind];
      return { id: `${today()}:${m.city}:${i}`, kind, client: c.id, q: q?.id ?? null, text: (z >>> 3) % JOBTEXT[kind].length, from: m.city, to, cells, cr: Math.round((base + Math.min(220, km * 0.035)) / 5) * 5, until: now() + 3 * DAY, state: "offerta" as const, whole: 100 };
    }).filter((j) => j.kind !== "veglia" || j.q);
  }
  const load = (m: Me) => m.jobs.filter((j) => j.state === "presa").reduce((n, j) => n + j.cells, 0);
  const room = (m: Me) => freeCells(van(m).slots) - load(m);
  const jobText = (j: JobS) => j.say ?? JOBTEXT[j.kind][j.text]!.replaceAll("{c}", j.to).replaceAll("{q}", j.q ? res(j.q).name : "");
  function jobView(a: AgentDoc, m: Me, j: JobS): JobView {
    const taken = m.jobs.filter((x) => x.state === "presa").length;
    const why = j.state === "presa" ? null : taken >= TAKEN ? "hai già tre lavori in mano" : j.cells > room(m) ? (j.cells - Math.max(0, room(m)) === 1 ? "manca una casella libera" : `mancano ${j.cells - Math.max(0, room(m))} caselle libere`) : null;
    const need = j.kind === "passaggio" ? "arrivare con il furgone almeno al 50%" : j.kind === "trasporto" ? `${j.cells} caselle libere` : j.kind === "fragile" ? "due caselle libere, e arrivare almeno all'80%" : "vista, voce e scatto della stessa persona";
    return { id: j.id, kind: j.kind, client: whoOf(a, j.client, true), text: jobText(j), from: j.from, to: j.to, cells: j.cells, need, cr: j.cr, until: j.until, state: j.state, aboard: j.state === "presa" && j.kind !== "veglia", why, target: j.q ? whoOf(a, j.q, true) : null };
  }
  /** All'arrivo: chi doveva scendere scende. */
  function deliver(a: AgentDoc, m: Me): string[] {
    const out: string[] = [];
    for (const j of [...m.jobs]) {
      if (j.state !== "presa" || j.kind === "veglia" || j.to !== m.city) continue;
      m.jobs = m.jobs.filter((x) => x !== j);
      const c = res(j.client);
      const ok = j.whole >= (j.kind === "fragile" ? 80 : 50) || j.kind === "trasporto";
      if (!ok) { out.push(JOBKO[j.kind === "passaggio" ? 1 : 0]!.replace("{p}", c.name)); if (known(a, c.id)) out.push(trust(a, c, -3)); stat(a, "spoiled"); continue; }
      finishJob(a, m, j, c, out);
    }
    return out;
  }
  function finishJob(a: AgentDoc, m: Me, j: JobS, c: Resident, out: string[]) {
    const soft = j.kind === "passaggio" ? Math.min(6, stats(m).conforto) : 0;
    const cr = Math.round(j.cr * (j.kind === "trasporto" && m.cur === "espresso" ? 1.25 : 1) + soft * 8);
    out.push(pick(JOBDONE[j.kind]).replace("{p}", c.name), cash(a, m, cr), trust(a, c, 4 + Math.floor(soft / 2)));
    a.xp += 10; out.push("+10 XP");
    m.book.jobs[j.kind] = (m.book.jobs[j.kind] ?? 0) + 1;
    stat(a, "job"); stat(a, `job:${j.kind}`);
    if (soft >= 5) stat(a, "comfy");
    if (j.kind === "fragile" && j.whole >= 98) stat(a, "eggs");
    if (j.id.startsWith("lone:")) out.push(lone.done?.(a, j.kind, j.cells) ?? "");
    line(m, `${c.name}: lavoro fatto`, "ok");
  }

  // ---------------------------------------------------------------- le strade
  const roadOf = (id: unknown) => ROADS.find((r) => r.id === id);
  function moved(a: AgentDoc, m: Me, id: string, to: string): string[] {
    const out: string[] = [];
    const r = roadOf(id)!;
    const km = kmOf(town(r.a), town(r.b));
    const b = m.book;
    m.city = to;
    b.km += km; van(m).km += km; b.byModel[m.cur] = (b.byModel[m.cur] ?? 0) + km;
    stat(a, "km", km); stat(a, `drive:${m.cur}`);
    if (!b.roads.includes(id)) b.roads.push(id), stat(a, "road");
    for (const l of new Set(r.lands)) (b.lands[l] = (b.lands[l] ?? 0) + 1), stat(a, `land:${l}`);
    if (!m.stickers.includes(to)) m.stickers.push(to), stat(a, "sticker"), (a.xp += 12), out.push(`un adesivo nuovo: ${to}`, "+12 XP");
    out.push(...deliver(a, m));
    newDay(m, a);
    const theirs = lone.card?.(a, to);
    if (theirs) m.card = theirs;
    else if (Math.random() < 0.45) { const pool = CARDS.filter((c) => !m.seen.includes(c.id)); if (!pool.length) m.seen = []; m.card = pick(pool.length ? pool : CARDS).id; }
    return out;
  }
  function wear(m: Me, km: number, r: DriveResult | null) {
    const v = van(m);
    const d = MODELS[m.cur];
    const k = (1.2 + Math.min(6, km / 700)) / d.tough;
    v.wear.motore = clamp(v.wear.motore - k * (r ? 0.8 + r.peak / 300 : 0.6), 0, 100);
    v.wear.gomme = clamp(v.wear.gomme - k * (r ? 0.9 + r.off * 0.12 : 0.7), 0, 100);
    v.wear.freni = clamp(v.wear.freni - k * (r ? 0.8 + r.hits * 0.2 : 0.6), 0, 100);
    if (r) { const hurt = ((100 - r.whole) * 0.16) / d.tough; v.wear.motore = clamp(v.wear.motore - hurt, 0, 100); v.wear.gomme = clamp(v.wear.gomme - hurt, 0, 100); }
    v.dirt = clamp(v.dirt + 5 + km / 900, 0, 100);
  }
  function landed(a: AgentDoc, m: Me) {
    const q = m.road!;
    m.road = null;
    const b = m.book;
    const km = kmOf(town(q.from), town(q.to));
    // chi era a bordo arriva con il furgone; chi nel frattempo è partito per conto suo resta dov'è
    if (youOf(a) === q.from) w.travel.moveTo(a, q.to);
    if (q.ferry) (b.ferries += 1), stat(a, "ferry"); else (b.easy += 1), stat(a, "slow"), wear(m, km, null);
    b.trips = [{ at: q.until, from: q.from, to: q.to, model: m.cur, km, how: q.ferry ? "traghetto" as const : "calma" as const, r: null, lim: 0 }, ...b.trips].slice(0, 20);
    const gains = moved(a, m, q.id, q.to);
    line(m, `${q.from} → ${q.to}, ${q.ferry ? "in traghetto" : "con calma"}`, "ok");
    game.out.toast(a.id, `Il furgone è arrivato a ${q.to}.`, "ok");
    for (const g of gains.slice(0, 5)) line(m, g, "ok");
    touch(a);
  }
  function specOf(m: Me, id: string, to: string): DriveSpec {
    const v = van(m);
    const d = MODELS[m.cur];
    const f = roadsFrom(m.city).find((r) => r.road.id === id)!;
    const t = town(m.city);
    const km = kmOf(t, town(to));
    const part = (p: PartId) => 0.72 + 0.28 * Math.min(1, v.wear[p] / 70);
    return { seed: Math.floor(Math.random() * 2 ** 31), lands: f.lands, hour: people.hourAt(t.x), sky: people.skyNow(t), vmax: Math.round(d.vmax * part("motore") * (load(m) > 3 ? 0.95 : 1)), acc: d.acc * part("motore"), grip: d.grip * part("gomme") * (m.cur === "stambecco" ? 1.08 : 1) * (v.paint.wheels === "tassello" ? 1.06 : v.paint.wheels === "disco" ? 1.04 : 1), brake: d.brake * part("freni"), tough: d.tough, siren: m.cur === "sirena", hard: clamp(km / 6000, 0.1, 1), lone: Boolean(lone.near?.(m.city) || lone.near?.(to)) };
  }
  const goWhy = (a: AgentDoc, m: Me): string | null => (m.road ? "il furgone è già in viaggio" : m.stake ? "prima chiudi la veglia" : !here(a, m) ? "il furgone è in un'altra città" : null);

  // ---------------------------------------------------------------- le veglie
  const spotsOf = (m: Me) => { const seed = `${m.city}:${today()}`; return [...SPOT_IDS].sort((x, y) => hash(seed + x) - hash(seed + y)).slice(0, 4); };
  const hourOf = (city: string) => people.hourAt(town(city).x);
  const stakeWhy = (a: AgentDoc, m: Me): string | null => goWhy(a, m) ?? (m.day.veglie >= VEGLIE ? "per oggi gli occhi chiedono pietà" : null);
  const note = (s: Stake, text: string, tone: StakeNote["tone"] = "info") => { s.notes = [{ turn: s.turn, text, tone }, ...s.notes].slice(0, 12); };
  const vary = (l: readonly string[], s: Stake) => l[hash(`${s.seed}:${s.n++}`) % l.length]!;
  function spawn(m: Me, s: Stake): Thing | null {
    const sp = SPOTS[s.spot];
    const z = Math.random();
    const id = `t${s.n++}`;
    const law = 0.07 * sp.law * (1 + s.att / 120);
    if (s.turn > 0 && z < law && !s.things.some((x) => x.k === "pattuglia")) return { id, k: "pattuglia", sense: null, pid: null, node: null, text: vary(PATTUGLIA, s), ttl: 2, diff: 0 };
    if (z < law + 0.05) return { id, k: "gatto", sense: null, pid: null, node: null, text: vary(GATTO, s), ttl: 2, diff: 0 };
    if (z < law + 0.15) return { id, k: "segnale", sense: "orecchio", pid: null, node: null, text: vary(SEGNALE, s), ttl: 2, diff: 2 + Math.floor(Math.random() * 3) };
    const nodes = town(s.city).nodes;
    if (z < law + 0.24 && nodes.length) { const n = pick(nodes); const live = game.nodes.get(n.id); if (live) { const sense = pick(SENSE_IDS); return { id, k: "sede", sense, pid: null, node: n.id, text: vary(SEDE[sense], s).replace("{o}", live.org), ttl: 3, diff: 2 + Math.floor(Math.random() * 2) }; } }
    // chi passa: si preferisce chi ha ancora qualcosa da dare
    const free = s.cast.flatMap((pid) => SENSE_IDS.filter((k) => !(s.signs[pid] ?? []).includes(k) && !s.things.some((x) => x.pid === pid)).map((k) => [pid, k] as const));
    if (!free.length) return null;
    const wantId = m.jobs.find((j) => j.state === "presa" && j.kind === "veglia" && j.to === s.city)?.q;
    const l = free.filter(([p]) => p === wantId);
    // chi si è già visto una volta tende a ripassare
    const again = free.filter(([p]) => s.signs[p]?.length);
    const [pid, sense] = pick(l.length && Math.random() < 0.55 ? l : again.length && Math.random() < 0.6 ? again : free);
    return { id, k: "gente", sense, pid, node: null, text: vary(SEE[sense], s), ttl: 3 + Math.floor(Math.random() * 3), diff: Math.max(1, 1 + Math.floor(Math.random() * 4) - (s.signs[pid]?.length ?? 0)) };
  }
  function startStake(a: AgentDoc, m: Me, spot: SpotId): R {
    const h = hourOf(m.city);
    const st = stats(m);
    const awake = folkIn(m.city).filter((r) => people.slotNow(r).act !== "dorme");
    // se in giro c'è poca gente, passa anche chi arriva dalle città vicine
    const near = roadsFrom(m.city).flatMap((r) => folkIn(r.to)).filter((r) => people.slotNow(r).act !== "dorme");
    const target = m.jobs.find((j) => j.state === "presa" && j.kind === "veglia" && j.to === m.city)?.q;
    const n = Math.round(clamp(3 * SPOTS[spot].folk * (within(h, SPOTS[spot].busy) ? 1.25 : 0.8), 2, 4)) + (m.cur === "sorbetto" ? 1 : 0);
    const cast = [...new Set([...(target ? [target] : []), ...mix(awake).map((r) => r.id), ...mix(near).map((r) => r.id), ...mix(folkIn(m.city)).map((r) => r.id)])].slice(0, n);
    // se in città c'è il furgone della rivista, uno dei tre passa di qui, e gli altri guardano le spalle
    const l3 = lone.stake?.(a, m.city);
    if (l3?.pid) cast.splice(1, 0, l3.pid), cast.length > 4 && cast.pop();
    const s: Stake = { spot, city: m.city, turn: 0, at: now(), att: m.hot[m.city] ? 24 : 4, nerve: nerveMax(st), watt: wattMax(st, m.cur), fit: fitOf(van(m).sign, spot, h), cast, things: [], knock: null, knocked: 0, notes: [], signs: {}, tips: [], waves: 0, cats: 0, trace: [], seed: Math.floor(Math.random() * 1e9), hid: false, n: 0, h0: h, boost: l3?.sense ?? null, lone: Boolean(l3?.near) };
    if (s.lone) s.nerve = Math.min(nerveMax(st), s.nerve + 1), note(s, pick(STAKESAY), "ok");
    const mate = game.robVan?.(a);
    if (mate) (s.att = Math.max(0, s.att - 3)), note(s, mate, "ok");
    m.stake = s;
    m.day.veglie += 1;
    for (let i = 0; i < 3; i += 1) { const t = spawn(m, s); if (t) s.things.push(t); }
    s.trace.push(Math.round(s.att));
    stat(a, "stake"); stat(a, `spot:${spot}`); stat(a, `sign:${van(m).sign}`);
    if (h < 5 || h >= 22) stat(a, "night");
    if (s.fit === 2) stat(a, "fit");
    return { ok: true, data: reply(a, "") };
  }
  const showNow = (m: Me, s: Stake) => showOf(m.cur, stats(m), s.fit, van(m).dirt);
  /** Un quarto d'ora: le cose passano, l'attenzione cresce, e a volte qualcuno bussa. */
  function pass(a: AgentDoc, m: Me, s: Stake): StakeEnd | null {
    const show = showNow(m, s);
    s.att += 3.4 * show * (s.lone ? 0.8 : 1);
    for (const x of s.things) x.ttl -= 1;
    for (const x of s.things.filter((q) => q.ttl <= 0 && q.k === "pattuglia")) {
      void x;
      if (s.hid) note(s, vary(DODGE, s), "ok"), (m.book.dodged += 1), stat(a, "dodge");
      else (s.att += 26 * show), note(s, vary(SEEN, s), "no");
    }
    s.things = s.things.filter((x) => x.ttl > 0);
    if (s.nerve <= 0) { s.att += 5; const lost = s.things.find((x) => x.k !== "pattuglia"); if (lost) s.things = s.things.filter((x) => x !== lost); note(s, vary(LOW, s), "no"); }
    s.hid = false;
    s.turn += 1;
    s.att = clamp(s.att, 0, 100);
    s.trace.push(Math.round(s.att));
    if (s.att >= 100) return endStake(a, m, "bruciato");
    if (s.turn >= TURNS) return endStake(a, m, "alba");
    const rich = SPOTS[s.spot].folk * (within((s.h0 + s.turn / 4) % 24, SPOTS[s.spot].busy) ? 1 : 0.75) * (m.cur === "sorbetto" ? 1.25 : 1);
    for (let i = 0; i < 2 && s.things.length < 4; i += 1) if (Math.random() < 0.62 * rich || !s.things.length) { const t = spawn(m, s); if (t) s.things.push(t); }
    if ((s.att >= 42 && s.knocked === 0) || (s.att >= 72 && s.knocked === 1) || (m.cur === "sorbetto" && s.knocked === 0 && s.turn >= 4)) {
      const [q, ...l] = pick(KNOCK[van(m).sign]);
      const o = mix(l!.map((label, i) => ({ label, i })));
      s.knock = { pid: s.cast[hash(`${s.seed}k${s.knocked}`) % s.cast.length] ?? null, text: q!, opts: o.map((x, i) => ({ id: `r${i}`, label: x.label! })), right: `r${o.findIndex((x) => x.i === 0)}` };
      s.knocked += 1;
      m.book.knocks += 1;
    }
    return null;
  }
  function take(a: AgentDoc, m: Me, s: Stake, t: Thing): StakeEnd | null {
    const show = showNow(m, s);
    s.things = s.things.filter((x) => x !== t);
    if (t.k === "gatto") { s.nerve = Math.min(nerveMax(stats(m)), s.nerve + 2); s.cats += 1; stat(a, "cat"); note(s, "Il gatto approva. Anche tu, adesso, respiri meglio.", "ok"); return pass(a, m, s); }
    const k = t.sense!;
    s.watt -= SENSES[k].watt;
    s.nerve -= 1;
    s.att += SENSES[k].noise * show;
    if (Math.random() < oddsOf(stats(m)[k] + (s.boost === k ? 2 : 0), t.diff)) {
      m.book.signs[k] += 1;
      stat(a, `sense:${k}`);
      if (t.k === "gente") {
        const l = (s.signs[t.pid!] ??= []);
        if (!l.includes(k)) l.push(k);
        if (l.length === 3) note(s, `Ritratto completo: ${nameOf(a, res(t.pid!))}.`, "ok"), stat(a, "full"); else note(s, vary(GOOD[k], s), "ok");
      } else { if (t.k === "sede") s.tips.push({ node: t.node!, sense: k }); else s.waves += 1; note(s, vary(GOOD[k], s), "ok"); }
    } else note(s, vary(MISS, s), "no");
    return pass(a, m, s);
  }
  function endStake(a: AgentDoc, m: Me, how: StakeEnd["how"]): StakeEnd {
    const s = m.stake!;
    m.stake = null;
    const b = m.book;
    const gains: string[] = [];
    const burnt = how === "bruciato";
    // chi scappa si lascia dietro i fogli sparsi: restano solo i ritratti con almeno due segni
    const got = Object.entries(s.signs).filter(([, l]) => !burnt || l.length >= 2);
    let xp = 4 + s.turn;
    let cr = 0;
    let full = 0;
    for (const [pid, l] of got) {
      const r = res(pid);
      if (!b.people.includes(pid)) b.people.push(pid), stat(a, "face");
      xp += l.length * 2;
      cr += l.length * 9;
      if (l.length >= 2) { w.calls.plan(a, pid, 24 * H); gains.push(`${nameOf(a, r)}: sai che cosa fa oggi`); }
      if (l.length >= 3) {
        full += 1; cr += 30; xp += 6;
        const clue = w.agency.hear(a, pid, "da una veglia");
        if (clue) gains.push(clue);
        const j = m.jobs.find((x) => x.state === "presa" && x.kind === "veglia" && x.q === pid);
        if (j) (m.jobs = m.jobs.filter((x) => x !== j)), finishJob(a, m, j, res(j.client), gains);
      }
    }
    if (full && !burnt) { const r = res(got.find(([, l]) => l.length === 3)![0]); gains.push(w.onair.hear(a, `Una storia vista da un parabrezza, a ${s.city}. Chi c'era dentro non lo sa ancora.`, r.name, r.id) ? "una notizia vera sul tavolo della tua radio" : "una notizia vera, buona per una radio"); }
    if (full && !burnt && lone.ended?.(a, s.city, s.spot, got.filter(([, l]) => l.length === 3).map(([pid]) => pid))) gains.push("una storia da raccontare alla rivista");
    if (!burnt) for (const t of s.tips) {
      const n = game.nodes.get(t.node);
      if (!n) continue;
      game.reveal(a, n.id);
      w.site.tip(a, n.id, t.sense === "orecchio" ? "turni" : t.sense === "occhio" ? "giri" : "pianta", 48 * H);
      gains.push(`${n.org}: ${t.sense === "orecchio" ? "i turni" : t.sense === "occhio" ? "i giri" : "la pianta"}, per due giorni`);
      stat(a, "tip");
    }
    if (s.waves && !burnt) { const n = people.near(a, town(s.city), s.waves); gains.push(n ? `${n === 1 ? "un nodo nuovo" : `${n} nodi nuovi`} sulla mappa` : cash(a, m, 40 * s.waves)); stat(a, "wave", s.waves); }
    if (cr) gains.push(cash(a, m, cr));
    if (burnt) { m.hot[s.city] = now() + 2 * DAY; b.burnt += 1; stat(a, "burnt"); game.addHeat(a, 4, "un furgone fermo da troppo tempo"); gains.push(`a ${s.city} per due giorni ci fanno caso`); }
    else {
      stat(a, "watch");
      if (full >= 2) stat(a, "two");
      if (how === "alba") stat(a, "dawn");
      if (s.turn >= 6 && s.att < 20) stat(a, "ghost");
      if (s.att >= 85) stat(a, "edge");
    }
    a.xp += xp; gains.push(`+${xp} XP`);
    b.veglie += 1; b.full += full; b.turns += s.turn; b.spots[s.spot] = (b.spots[s.spot] ?? 0) + 1;
    b.stakes = [{ at: now(), city: s.city, spot: s.spot, turns: s.turn, full, seen: Object.keys(s.signs).length, how, trace: s.trace }, ...b.stakes].slice(0, 16);
    line(m, `${SPOTS[s.spot].label}, ${s.city}: ${burnt ? "furgone riconosciuto" : full === 1 ? "un ritratto completo" : `${full} ritratti completi`}`, burnt ? "no" : full ? "ok" : "info");
    dirty = true;
    return { how, spot: s.spot, city: s.city, turns: s.turn, got: Object.entries(s.signs).map(([id, have]) => ({ who: whoOf(a, id), have })), gains: [...new Set(gains)], trace: s.trace };
  }

  const MAPXY: FurgoView["map"] = Object.fromEntries([...new Set(ROADS.flatMap((r) => [r.a, r.b]))].map((c) => { const t = town(c); return [c, [Math.round(t.x), Math.round(t.y)]]; }));
  // ---------------------------------------------------------------- viste
  function vanView(m: Me): VanView {
    const v = van(m);
    const st = statsOf(v.slots, m.cur);
    return { model: m.cur, paint: v.paint, sign: v.sign, slots: v.slots, wear: Object.fromEntries(PART_IDS.map((p) => [p, Math.round(v.wear[p])])) as Record<PartId, number>, fuel: Math.round(v.fuel), dirt: Math.round(v.dirt), km: v.km, stats: st, fix: Object.fromEntries(PART_IDS.map((p) => [p, fixCr(p, Math.round(v.wear[p]), st.attrezzi)])) as Record<PartId, number>, name: v.name };
  }
  function stakeView(a: AgentDoc, m: Me, s: Stake): StakeView {
    const st = stats(m);
    const things: ThingView[] = s.things.map((t) => {
      const r = t.pid ? res(t.pid) : null;
      const why = t.sense && s.watt < SENSES[t.sense].watt ? "batteria scarica" : null;
      return { id: t.id, k: t.k, sense: t.sense, pid: t.pid, name: r ? nameOf(a, r) : t.k === "sede" ? "Una sede" : t.k === "segnale" ? "Un segnale" : t.k === "gatto" ? "Un gatto" : "La Guardia", trade: r ? people.tradeOf(r).label : "", face: r ? faceOf(r) : null, text: t.text, ttl: t.ttl, diff: t.diff, odds: t.sense ? Math.round(oddsOf(st[t.sense] + (s.boost === t.sense ? 2 : 0), t.diff) * 100) : 100, have: r ? (s.signs[r.id] ?? []) : [], why };
    });
    const k = s.knock;
    const knock: KnockView | null = k ? { who: k.pid ? whoOf(a, k.pid) : null, text: k.text, opts: k.opts } : null;
    const extra = [...s.tips.map((t) => game.nodes.get(t.node)?.org ?? "").filter(Boolean), ...(s.waves ? [s.waves === 1 ? "un segnale" : `${s.waves} segnali`] : [])];
    return { spot: s.spot, city: s.city, turn: s.turn, hour: (s.h0 + s.turn / 4) % 24, att: Math.round(s.att), nerve: s.nerve, nerveMax: nerveMax(st), watt: s.watt, wattMax: wattMax(st, m.cur), fit: s.fit, show: Math.round(showNow(m, s) * 100), things, knock, notes: s.notes, low: s.nerve <= 0, folk: s.cast.map((id) => people.row(a, res(id))), got: Object.entries(s.signs).map(([id, have]) => ({ who: whoOf(a, id), have })), extra, trace: s.trace, seed: s.seed, lone: Boolean(s.lone) };
  }
  function view(a: AgentDoc): FurgoView {
    const m = meOf(a);
    const t = town(m.city);
    const h = people.hourAt(t.x);
    const v = van(m);
    const you = youOf(a);
    const gw = goWhy(a, m);
    const c = m.card ? cardOf(m.card) : null;
    return {
      now: now(), open: m.open, van: vanView(m), garage: MODEL_IDS.map((k) => ({ model: k, have: Boolean(m.vans[k]) })), bag: m.bag, signs: m.signs, city: m.city, here: here(a, m), you, hour: h, sky: people.skyNow(t), tow: you && you !== m.city ? towCr(kmOf(t, town(you))) : 0, hot: m.hot[m.city] && m.hot[m.city]! > now() ? m.hot[m.city]! : 0,
      road: m.road ? { from: m.road.from, to: m.road.to, ferry: m.road.ferry, at: m.road.at, until: m.road.until } : null, drive: m.drive ? { spec: m.drive.spec, from: m.drive.from, to: m.drive.to, km: kmOf(town(m.drive.from), town(m.drive.to)) } : null, stake: m.stake ? stakeView(a, m, m.stake) : null,
      card: c ? { id: c.id, text: c.text, opts: c.opts.map((o) => ({ id: o.id, label: o.label, note: o.eff.cr && o.eff.cr < 0 ? fmtCr(-o.eff.cr) : null, why: o.eff.cr && a.credits < -o.eff.cr ? `servono ${fmtCr(-o.eff.cr)}` : null })) } : null,
      roads: m.open ? roadsFrom(m.city).map(({ road, to, lands }) => { const q = town(to); const km = kmOf(t, q); const l = litres(km, m.cur); return { id: road.id, to, ferry: road.ferry, name: road.name, lands, km, litres: road.ferry ? 0 : l, cr: road.ferry ? ferryCr(km) : 0, easy: Math.round(easyMs(km, road.ferry) * (game.clockForce ? 1 : Math.max(dragOf(people.airNow(t), road.ferry ? "nave" : "strada"), dragOf(people.airNow(q), road.ferry ? "nave" : "strada")))), sky: people.skyNow(q), hour: people.hourAt(q.x), done: m.book.roads.includes(road.id), sticker: m.stickers.includes(to), why: gw ?? (road.ferry ? (a.credits < ferryCr(km) ? `servono ${fmtCr(ferryCr(km))}` : null) : v.fuel < l ? "non basta quello che c'è nel serbatoio" : v.wear.motore < 8 ? "il motore non parte: va riparato" : null) }; }).sort((x, y) => x.km - y.km) : [],
      jobs: m.jobs.map((j) => jobView(a, m, j)), spots: spotsOf(m).map((id) => ({ id, fit: fitOf(v.sign, id, h), folk: Math.round(SPOTS[id].folk * (within(h, SPOTS[id].busy) ? 1.25 : 0.8) * 100) })), veglie: Math.max(0, VEGLIE - m.day.veglie), stakeWhy: stakeWhy(a, m), stickers: m.stickers, lone: Boolean(lone.near?.(m.city)), folk: folkIn(m.city).filter((r) => people.slotNow(r).act !== "dorme").slice(0, 6).map((r) => people.row(a, r)), book: m.book, map: MAPXY,
    };
  }
  const reply = (a: AgentDoc, says: string, gains: string[] = [], bad = false, x: Partial<Pick<FurgoReply, "drive" | "end">> = {}): FurgoReply => { touch(a); return { says, gains, bad, view: view(a), ...x }; };
  function pulseOf(a: AgentDoc): VanPulse {
    const m = state.me[a.id];
    if (!m?.open) return null;
    return { jobs: m.jobs.filter((j) => j.state === "presa").length, road: m.road && m.road.until > now() ? m.road.until : null, live: Boolean(m.drive || m.stake), card: Boolean(m.card) };
  }
  function effect(a: AgentDoc, m: Me, e: CEff): string[] {
    const out: string[] = [];
    if (e.cr) { if (e.cr > 0) out.push(cash(a, m, e.cr)); else { const n = Math.min(a.credits, -e.cr); a.credits -= n; m.book.spent += n; out.push(`−${fmtCr(n)}`); } }
    if (e.xp) a.xp += e.xp, out.push(`+${e.xp} XP`);
    if (e.fame) game.addFame(a, e.fame), out.push(`fama ${sgn(e.fame)}`);
    if (e.ethics) a.ethics = clamp(a.ethics + e.ethics, -100, 100), out.push(`etica ${sgn(e.ethics)}`);
    if (e.heat && e.heat > 0) game.addHeat(a, e.heat, "un incontro lungo la strada");
    if (e.heat && e.heat < 0 && a.heat >= 1) { const d = Math.min(a.heat, -e.heat); a.heat -= d; out.push(`calore −${Math.round(d)}`); }
    if (e.gift) out.push(people.gift(a, e.gift));
    if (e.near) { const n = people.near(a, town(m.city), e.near); if (n) out.push(`${n === 1 ? "un nodo nuovo" : `${n} nodi nuovi`} sulla mappa`); }
    if (e.lone) out.push(lone.like?.(a, e.lone) ?? "");
    if (e.meet) { const l = folkIn(m.city).filter((r) => !known(a, r.id)); if (l.length) { const r = pick(l); people.meet(a, r.id, 6); out.push(`adesso conosci ${r.name}`); } }
    if (e.dirt) (van(m).dirt = clamp(van(m).dirt + e.dirt, 0, 100)), out.push("il furgone è più sporco");
    if (e.fuel) (van(m).fuel = Math.min(MODELS[m.cur].tank, van(m).fuel + e.fuel)), out.push("il serbatoio è più pieno");
    return out;
  }

  // ---------------------------------------------------------------- azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "view");
    const no = (error: string): R => ({ ok: false, error });
    const ok = (says: string, gains: string[] = [], bad = false, x: Partial<Pick<FurgoReply, "drive" | "end">> = {}): R => ({ ok: true, data: reply(a, says, gains, bad, x) });
    if (p.dev !== undefined && dev()) return devAct(a, m, p);
    if (cmd === "view") return { ok: true, data: { says: "", gains: [], bad: false, view: view(a) } satisfies FurgoReply };
    if (cmd === "open") {
      if (m.open) return no("le chiavi le hai già");
      m.open = true; m.city = youOf(a) ?? w.shops.home(a).city; m.stickers = [m.city];
      stat(a, "open"); stat(a, "sticker"); newDay(m, a);
      line(m, "Hai rimesso in moto il vecchio furgone del pane.", "ok");
      return ok("Tossisce due volte, si offende, parte. Dal vano arriva un odore di pane di trent'anni fa.\n" + OPENSAY);
    }
    if (!m.open) return no("prima servono le chiavi");
    const v = van(m);
    // ---- al volante
    if (cmd === "driveEnd") {
      if (!m.drive) return no("non stai guidando");
      if (!isDriveInput(p.input)) return no("non si capisce che strada hai fatto");
      const q = m.drive;
      const r = runDrive(q.spec, p.input);
      if (!dev() && now() - q.at < r.secs * 800) return no("il viaggio non è ancora finito");
      m.drive = null;
      const b = m.book;
      const km = kmOf(town(q.from), town(q.to));
      const used = litres(km, m.cur) * (0.85 + r.peak / 900);
      v.fuel = Math.max(0, v.fuel - (r.end === "rotto" ? used / 2 : used));
      wear(m, km, r);
      b.drives += 1; b.secs += r.secs; b.hits += r.hits; b.near += r.near; b.cards += r.cards; b.fines += r.fines; b.peak = Math.max(b.peak, r.peak); b.horn += r.horn; b.litres += used;
      stat(a, "drive"); stat(a, "near", r.near); stat(a, "card", r.cards); stat(a, "horn", r.horn); peak(a, "peak", r.peak);
      const row: TripRow = { at: now(), from: q.from, to: q.to, model: m.cur, km, how: "guida", r, lim: q.spec.vmax };
      b.trips = [row, ...b.trips].slice(0, 20);
      const gains: string[] = [];
      if (r.fines) { const cr = Math.min(a.credits, r.fines * 35); a.credits -= cr; b.spent += cr; gains.push(`multa: −${fmtCr(cr)}`); stat(a, "fine", r.fines); game.addHeat(a, r.fines, "un autovelox"); }
      const drive = { r, from: q.from, to: q.to, spec: q.spec };
      if (r.end === "rotto") {
        b.broke += 1; stat(a, "broke");
        for (const j of m.jobs) if (j.state === "presa") j.whole = Math.min(j.whole, 40);
        line(m, `${q.from} → ${q.to}: rimasti a metà strada`, "no");
        return ok(pick(BROKESAY), gains, true, { drive });
      }
      for (const j of m.jobs) if (j.state === "presa") j.whole = Math.min(j.whole, r.whole);
      b.best = Math.max(b.best, r.score);
      if (r.cards) gains.push(r.cards === 1 ? "una cartolina presa al volo" : `${r.cards} cartoline prese al volo`, cash(a, m, r.cards * 12));
      const xp = 8 + Math.round(r.score / 6);
      a.xp += xp; gains.push(`+${xp} XP`);
      if (r.hits === 0) (b.clean += 1), stat(a, "clean");
      if (r.score >= 90) stat(a, "drive90");
      if (r.cards >= 4) stat(a, "allcards");
      if (r.whole <= 15) stat(a, "wreck");
      if (!r.fines && r.peak >= 120) stat(a, "fast");
      if (q.spec.hour < 5 || q.spec.hour >= 22) stat(a, "nightdrive");
      if (["pioggia", "temporale", "neve", "nebbia"].includes(q.spec.sky)) stat(a, "storm");
      w.travel.moveTo(a, q.to);
      gains.push(...moved(a, m, q.id, q.to));
      line(m, `${q.from} → ${q.to}: ${r.score} su 100`, r.score >= 60 ? "ok" : "info");
      return ok(r.score >= 85 ? DRIVESAY[Math.random() < 0.5 ? 0 : 1]! : r.whole >= 40 ? DRIVESAY[2]! : DRIVESAY[3]!, gains, false, { drive });
    }
    if (cmd === "driveQuit") { if (!m.drive) return no("non stai guidando"); m.drive = null; return ok("Fai inversione al primo spiazzo e torni a parcheggiare."); }
    if (m.drive) return no("hai le mani sul volante");
    // ---- la veglia
    if (["take", "rest", "hide", "leave", "knock"].includes(cmd)) {
      const s = m.stake;
      if (!s) return no("non c'è nessuna veglia");
      const st = stats(m);
      const done = (end: StakeEnd | null): R => (end ? ok(pick(end.how === "bruciato" ? BURN : end.how === "alba" ? DAWN : LEAVE), end.gains, end.how === "bruciato", { end }) : ok(""));
      if (cmd === "leave") return done(endStake(a, m, "via"));
      if (cmd === "knock") {
        const k = s.knock;
        if (!k) return no("non bussa nessuno");
        if (!k.opts.some((o) => o.id === p.id)) return no("scegli che cosa rispondere");
        const right = k.right === p.id;
        s.knock = null;
        if (right) { s.att -= m.cur === "pagnotta" ? 26 : 18; m.book.fooled += 1; stat(a, "fool"); note(s, vary(KNOCKOK, s), "ok"); if (k.pid) { const r = res(k.pid); if (m.cur === "pagnotta" || v.sign === "pane") people.meet(a, r.id, 2); } }
        else { s.att += 14 * showNow(m, s) * (m.cur === "pagnotta" ? 0.6 : 1); note(s, vary(KNOCKKO, s), "no"); }
        s.att = clamp(s.att, 0, 100);
        s.trace[s.trace.length - 1] = Math.round(s.att);
        return done(s.att >= 100 ? endStake(a, m, "bruciato") : null);
      }
      if (s.knock) return no("c'è qualcuno al finestrino");
      if (cmd === "rest") { s.nerve = Math.min(nerveMax(st), s.nerve + 3 + Math.floor(st.calma / 3)); s.att = Math.max(0, s.att - 4); note(s, vary(REST, s)); return done(pass(a, m, s)); }
      if (cmd === "hide") { s.hid = true; s.att = Math.max(0, s.att - 11); s.nerve = Math.max(0, s.nerve - 1); note(s, vary(HIDE, s)); return done(pass(a, m, s)); }
      const t = s.things.find((x) => x.id === p.id);
      if (!t) return no("è già passato");
      if (t.k === "pattuglia") return no("quella è meglio non fissarla");
      if (t.sense && s.watt < SENSES[t.sense].watt) return no("batteria scarica");
      return done(take(a, m, s, t));
    }
    if (m.stake) return no("prima chiudi la veglia");
    if (cmd === "stake") { if (!has(SPOTS, p.spot) || !spotsOf(m).includes(p.spot)) return no("lì oggi non si parcheggia"); const why = stakeWhy(a, m); if (why) return no(why); return startStake(a, m, p.spot); }
    // ---- l'incontro lungo la strada
    if (cmd === "card") {
      const c = m.card ? cardOf(m.card) : null;
      const o = c?.opts.find((x) => x.id === p.id);
      if (!c || !o) return no("quell'incontro è già alle spalle");
      if (o.eff.cr && a.credits < -o.eff.cr) return no(`servono ${fmtCr(-o.eff.cr)}`);
      m.card = null;
      m.seen = [...m.seen, c.id].slice(-CARDS.length);
      const good = o.eff.odds === undefined || Math.random() < o.eff.odds;
      m.book.cards2 += 1;
      stat(a, "tale"); stat(a, `tale:${c.id}`);
      return ok(good ? o.say : o.eff.ko!, effect(a, m, good ? o.eff : (o.eff.bad ?? {})), !good);
    }
    // ---- le strade
    if (cmd === "drive" || cmd === "easy") {
      const r = view(a).roads.find((x) => x.id === p.id);
      if (!r) return no("da qui quella strada non parte");
      if (r.why) return no(r.why);
      if (cmd === "drive") {
        if (r.ferry) return no("sul traghetto si sta a braccia conserte");
        m.drive = { spec: specOf(m, r.id, r.to), from: m.city, to: r.to, id: r.id, at: now() };
        m.card = null;
        return ok("");
      }
      if (r.ferry) spend(a, m, r.cr); else v.fuel = Math.max(0, v.fuel - r.litres * 0.9);
      m.card = null;
      m.road = { from: m.city, to: r.to, id: r.id, ferry: r.ferry, at: now(), until: now() + (process.env.AETHER_FAST === "1" ? 400 : r.easy) };
      return ok(r.ferry ? FERRYSAY[0]! : pick(EASYSAY), r.ferry ? [`−${fmtCr(r.cr)}`] : []);
    }
    if (m.road) { if (!["paint", "sign", "buyMod", "name"].includes(cmd)) return no("il furgone è in viaggio"); }
    if (cmd === "tow") {
      const you = youOf(a);
      if (!you) return no("prima scendi dal mezzo su cui sei");
      if (you === m.city) return no("il furgone è già qui");
      const cr = towCr(kmOf(town(m.city), town(you)));
      const e = spend(a, m, cr); if (e) return no(e);
      m.city = you; m.book.tows += 1; m.card = null; stat(a, "tow"); newDay(m, a);
      return ok("Arriva su una bisarca, in mezzo a sei auto nuove che lo guardano male.", [`−${fmtCr(cr)}`]);
    }
    // ---- i lavori
    if (cmd === "job") {
      const j = m.jobs.find((x) => x.id === p.id);
      if (!j) return no("quel lavoro non c'è più");
      if (j.state === "presa") { m.jobs = m.jobs.filter((x) => x !== j); if (known(a, j.client)) people.addTrust(a, j.client, -2); return ok("Hai lasciato il lavoro a qualcun altro."); }
      if (!here(a, m)) return no("il furgone è in un'altra città");
      const why = jobView(a, m, j).why;
      if (why) return no(why);
      j.state = "presa"; (m.day.gone ??= []).push(j.id);
      return ok(j.kind === "veglia" ? "Un nome, una fotografia di spalle, e una stretta di mano." : j.kind === "passaggio" ? "Sale, sistema la borsa e chiede se può scegliere la musica." : "Tutto dentro, legato con tre corde e un nodo inventato.");
    }
    // ---- l'officina
    if (cmd === "fuel") {
      const n = Math.ceil(MODELS[m.cur].tank - v.fuel);
      if (n < 1) return no("il serbatoio è già pieno");
      const buy = Math.min(n, Math.floor(a.credits / FUEL_CR));
      if (buy < 1) return no(`servono ${fmtCr(FUEL_CR)}`);
      spend(a, m, buy * FUEL_CR); v.fuel = Math.min(MODELS[m.cur].tank, v.fuel + buy); stat(a, "fuel", buy);
      return ok("", [`−${fmtCr(buy * FUEL_CR)}`]);
    }
    if (cmd === "fix") {
      if (!(PART_IDS as string[]).includes(String(p.id))) return no("quel pezzo non c'è");
      const id = p.id as PartId;
      const left = Math.round(v.wear[id]);
      if (left >= 99) return no("è già come nuovo");
      const t = stats(m).attrezzi;
      const cr = fixCr(id, left, t);
      const e = spend(a, m, cr); if (e) return no(e);
      v.wear[id] = 100; stat(a, "fix"); if (t >= 4) stat(a, "selffix");
      return ok("", [`−${fmtCr(cr)}`]);
    }
    if (cmd === "wash") { if (v.dirt < 5) return no("è già pulito"); if (v.dirt >= 90) stat(a, "mud"); v.dirt = 0; m.book.washes += 1; stat(a, "wash"); return ok(WASH[0]!); }
    if (cmd === "paint") {
      if (!isPaint(p.paint)) return no("questa vernice non esiste");
      const q: Paint = { body: p.paint.body, trim: p.paint.trim, pattern: p.paint.pattern, wheels: p.paint.wheels };
      const only = PATTERNS[q.pattern].only;
      if (only && only !== m.cur) return no("questo motivo sta bene solo a un altro modello");
      const cr = paintCost(v.paint, q);
      if (!cr) return no("è già così");
      const e = spend(a, m, cr); if (e) return no(e);
      v.paint = q; m.book.paints += 1; stat(a, "paint"); stat(a, `pat:${q.pattern}`);
      return ok("", [`−${fmtCr(cr)}`]);
    }
    if (cmd === "sign") {
      if (!has(SIGNS, p.id)) return no("questa insegna non esiste");
      const gains: string[] = [];
      if (!m.signs.includes(p.id)) { const cr = SIGNS[p.id].cost; const e = spend(a, m, cr); if (e) return no(e); m.signs.push(p.id); stat(a, "sign"); gains.push(`−${fmtCr(cr)}`); }
      v.sign = p.id;
      return ok("", gains);
    }
    if (cmd === "name") { v.name = String(p.name ?? "").replace(/[^\p{L}\p{N} '.-]/gu, "").trim().slice(0, 14); stat(a, "name"); return ok(""); }
    if (cmd === "buyMod") {
      if (!has(MODS, p.id)) return no("pezzo sconosciuto");
      const d = MODS[p.id];
      if (d.only && !m.vans[d.only]) return no("questo pezzo esiste solo per un altro modello");
      if (countOf(m, p.id) >= (d.only ? 1 : Object.keys(m.vans).length)) return no("ne hai già uno per furgone");
      const e = spend(a, m, d.cost); if (e) return no(e);
      m.bag.push(p.id); stat(a, "mod");
      return ok(d.note, [`−${fmtCr(d.cost)}`]);
    }
    if (cmd === "place") {
      if (!has(MODS, p.id) || !m.bag.includes(p.id)) return no("quel pezzo non è in magazzino");
      const d = MODS[p.id];
      if (d.only && d.only !== m.cur) return no("questo pezzo sta solo sul suo modello");
      const i = Number(p.at);
      if (!fits(v.slots, i, p.id)) return no("lì non ci sta");
      if (freeCells(v.slots) - d.w < load(m)) return no("quelle caselle servono al carico");
      v.slots[i] = p.id; if (d.w === 2) v.slots[i + 1] = "=";
      m.bag.splice(m.bag.indexOf(p.id), 1);
      const pairs = pairsIn(v.slots).length;
      peak(a, "pairs", pairs);
      if (!freeCells(v.slots)) stat(a, "packed");
      return ok("");
    }
    if (cmd === "pull") {
      const i = Number(p.at);
      const id = v.slots[i];
      if (!id || id === "=") return no("quella casella è vuota");
      v.slots[i] = null; if (MODS[id].w === 2) v.slots[i + 1] = null;
      m.bag.push(id);
      return ok("");
    }
    if (cmd === "buyVan") {
      if (!has(MODELS, p.id)) return no("questo modello non esiste");
      if (m.vans[p.id]) return no("ce l'hai già");
      const e = spend(a, m, MODELS[p.id].cost); if (e) return no(e);
      m.vans[p.id] = fresh(p.id); stat(a, "van"); stat(a, `own:${p.id}`);
      line(m, `Un furgone nuovo: ${MODELS[p.id].label}`, "ok");
      return ok(MODELS[p.id].note, [`−${fmtCr(MODELS[p.id].cost)}`, `un furgone nuovo: ${MODELS[p.id].label}`]);
    }
    if (cmd === "switch") {
      if (!has(MODELS, p.id) || !m.vans[p.id]) return no("quel furgone non è tuo");
      if (p.id === m.cur) return no("è già quello che usi");
      if (load(m) > freeCells(m.vans[p.id]!.slots)) return no("il carico non ci sta: prima libera qualche casella");
      m.cur = p.id;
      return ok("");
    }
    return no("comando sconosciuto");
  }
  const countOf = (m: Me, id: ModId) => m.bag.filter((x) => x === id).length + Object.values(m.vans).reduce((n, v) => n + v!.slots.filter((x) => x === id).length, 0);

  game.onPulse.push(() => { for (const [id, m] of Object.entries(state.me)) { const a = game.agents.get(id); if (a && m.road && now() >= m.road.until) landed(a, m); } });
  game.vanPulse = pulseOf;

  function devAct(a: AgentDoc, m0: Me, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = p.reset ? meOf(a) : m0;
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (typeof p.van === "string") Object.assign(van(m), JSON.parse(p.van));
    if (typeof p.stake === "string" && m.stake) Object.assign(m.stake, JSON.parse(p.stake));
    if (typeof p.at === "string" && townByName.has(p.at)) (m.city = p.at), w.travel.moveTo(a, p.at), newDay(m, a);
    if (p.fresh) (m.day.d = 0), newDay(m, a);
    if (p.land && m.road) (m.road.until = 0), landed(a, m);
    if (typeof p.card === "string") m.card = p.card;
    dirty = true;
    return { ok: true, data: { m, right: m.stake?.knock?.right ?? null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "van" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("van", "state", state);
    },
    state, view, lone,
    /** Perché quel lavoro della rivista non si può prendere, adesso. */
    jobWhy(a: AgentDoc, city: string, cells: number): string | null {
      const m = meOf(a);
      if (!m.open) return "serve un furgone";
      if (m.road || m.city !== city) return "il furgone è in un'altra città";
      if (m.stake) return "prima chiudi la veglia";
      if (m.jobs.filter((j) => j.state === "presa").length >= TAKEN) return "hai già tre lavori in mano";
      const k = cells - Math.max(0, room(m));
      return k > 0 ? (k === 1 ? "manca una casella libera" : `mancano ${k} caselle libere`) : null;
    },
    addJob(a: AgentDoc, j: Pick<JobS, "id" | "kind" | "client" | "from" | "to" | "cells" | "cr"> & { say: string }) { const m = meOf(a); m.jobs.push({ ...j, q: null, text: 0, until: now() + 3 * DAY, state: "presa", whole: 100 }); touch(a); },
    /** Il furgone è qui, adesso, pronto a partire? (lo chiede la radio quando la Guardia bussa) */
    ready: (a: AgentDoc, city: string) => { const m = state.me[a.id]; return Boolean(m?.open && !m.road && !m.stake && m.city === city); },
  };
}
