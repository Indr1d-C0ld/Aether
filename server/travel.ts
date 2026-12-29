// I viaggi: si compra un biglietto per una linea vera, e per qualche minuto si è a bordo, con gli abitanti che vanno dove
// devono andare. A ogni tratto capita qualcosa; chi scappa o porta dati in testa rischia i controlli. All'arrivo si è lì di
// persona: le botteghe e i ritrovi di quella città non fanno più pagare lo spostamento. Regole in shared/travel.ts, testi in
// travel-text.ts. Il viaggio va avanti anche a pagina chiusa: chi non c'è non rischia niente, e non incontra nessuno.
import type { AgentDoc, Game } from "./game.ts";
import type { installBlock } from "./block.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import { RESIDENTS, TOWNS, localDay, residentById, tiesOf, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { HOW, type How, type StreetRow, type Weather } from "../shared/crowd.ts";
import { fmtCr } from "../shared/rules.ts";
import { GIFTS, hash } from "../shared/shops.ts";
import {
  CLASSES, GRID, HALT, HUBS, IMPLANTS, JOBS_DAY, KEY_IDS, LINES, OVER, SHEET, SIGHTS, SIGHT_MS, blankBook, clsFare, fare, legMs, nearLand, payOf, sightById, sightFits, span,
  type Book, type Came, type CardRow, type Cls, type Dep, type Desk, type Hint, type JobView, type Kind, type Land, type LogRow, type Offer, type PaxRow, type Style, type TravelPulse, type TravelView, type TripView,
} from "../shared/travel.ts";
import { CARGO, CHAT, CHECKS, CHECK_SAYS, HEAD, HOLD, MEAL, SCENES, STOPS, TREAT, TRUSTED, WELCOME, WHYS, type Ctx, type Scene, type TEff, type TOpt } from "./travel-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Leg = { from: string; to: string; dep: number; arr: number; lands: Land[] };
type Pax = { id: string; on: number; off: number; from: string; to: string; why: string; w: string | null; talked: boolean; treated: boolean; car: number };
type SlotKind = "scena" | "fermata" | "biglietti" | "frontiera" | "caccia" | "testa";
type Slot = { kind: SlotKind; at: number; until: number; id?: string; pid?: string | null; done?: boolean };
type Trip = {
  line: string; kind: Kind; style: Style; name: string; cls: Cls; paid: number; seed: number; start: number; legs: Leg[]; pax: Pax[]; slots: Slot[]; sights: { id: string; at: number; seen: boolean; fresh: boolean }[];
  log: LogRow[]; did: string[]; hailed: string[]; dist: number; cost?: number; late?: number;
};
type Job = { from: string; to: string; what: string; size: number; hot: boolean; pay: number; until: number; whole: number; key: string[]; grid: string[]; tries: number; sender: string };
type State = {
  at: Record<string, string>;
  trip: Record<string, Trip>;
  came: Record<string, Came>;
  today: Record<string, { day: number; jobs: string[] }>;
  job: Record<string, Job>;
  level: Record<string, number>;
  album: Record<string, { c: string[]; s: string[]; l: string[] }>;
  used: Record<string, string[]>; // le ultime scene viste, per non ripetersi
  book: Record<string, Book>;
};

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const FINE = 0.08;
const CARD_MS = 70_000;
/** Dentro lo stesso paese non ci sono frontiere. */
const LANDS_OF = [["New York", "Los Angeles", "Chicago", "Miami", "Houston", "Denver", "Atlanta"], ["Toronto", "Vancouver", "Montréal"], ["San Paolo", "Rio de Janeiro", "Manaus"], ["Roma", "Milano"], ["Mosca", "Novosibirsk"], ["Mumbai", "Delhi"], ["Shanghai", "Pechino"], ["Tokyo", "Osaka"], ["Sydney", "Melbourne", "Perth", "Brisbane"]];
const border = (a: string, b: string) => !LANDS_OF.some((l) => l.includes(a) && l.includes(b));

// ------------------------------------------------------------------ la rete: chi arriva dove
type Edge = { dep: string; kind: Kind; style: Style; name: string; from: string; to: string; stops: string[]; lands: Land[][] };
const hubsOf = (t: Town) => Object.keys(HUBS).filter((h) => h !== t.city).sort((p, q) => span(townByName.get(p)!, t) - span(townByName.get(q)!, t)).slice(0, 2);
export function flightsFrom(city: string): string[] {
  const t = townByName.get(city)!;
  const out = new Set<string>(HUBS[city] ?? []);
  if (!HUBS[city]) for (const h of hubsOf(t)) out.add(h);
  else for (const o of TOWNS) if (o.city !== city && !HUBS[o.city] && hubsOf(o).includes(city)) out.add(o.city);
  return [...out];
}
/** Tutte le partenze da una città: per ogni linea il verso, le fermate che restano e i paesaggi. */
const DEPS = new Map<string, Edge[]>(TOWNS.map((t) => {
  const out: Edge[] = [];
  for (const l of LINES) {
    const i = l.stops.indexOf(t.city);
    if (i < 0) continue;
    const e = (dir: "+" | "-", stops: string[], lands: Land[][]) => stops.length && out.push({ dep: `${l.id}:${dir}`, kind: l.kind, style: l.style, name: l.name, from: t.city, to: stops.at(-1)!, stops, lands });
    e("+", l.stops.slice(i + 1), l.legs.slice(i));
    e("-", l.stops.slice(0, i).reverse(), l.legs.slice(0, i).reverse().map((x) => [...x].reverse()));
  }
  for (const c of flightsFrom(t.city)) {
    const o = townByName.get(c)!;
    const d = span(t, o);
    // il paesaggio sotto: la terra di partenza, il mare se è lontano, la terra d'arrivo
    out.push({ dep: `volo:${c}`, kind: "aereo", style: d < 24 ? "elica" : "jet", name: `Volo AE ${100 + (hash(`fl:${[t.city, c].sort().join()}`) % 800) + (t.city < c ? 0 : 1)}`, from: t.city, to: c, stops: [c], lands: [d > 30 ? [nearLand(t.city), "mare", nearLand(c)] : [nearLand(t.city), nearLand(c)]] });
  }
  return [t.city, out];
}));
const dist = (a: string, b: string) => span(townByName.get(a)!, townByName.get(b)!);

export function installTravel(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>) {
  /** Quanto rallenta il maltempo: lo riempie server/sky.ts. */
  const hooks: { skyDrag?: (from: Town, to: Town, kind: Kind) => number } = {};
  const people = crowd.api;
  const blank = (): State => ({ at: {}, trip: {}, came: {}, today: {}, job: {}, level: {}, album: {}, used: {}, book: {} });
  const state: State = { ...blank(), ...(game.store.get<Partial<State>>("travel", "state") ?? {}) };
  let dirty = false;
  const forced = new Map<string, string>(); // nelle prove: la prossima scena
  let luck: number | null = null; // nelle prove: il prossimo tiro
  const roll = () => { const z = luck; luck = null; return z ?? Math.random(); };
  const dev = () => process.env.AETHER_DEV === "1";
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  const album = (a: AgentDoc) => (state.album[a.id] ??= { c: [], s: [], l: [] });
  const bookOf = (a: AgentDoc) => (state.book[a.id] ??= blankBook());
  const dayOf = (a: AgentDoc) => { const t = state.today[a.id]; return t && t.day === today() ? t : (state.today[a.id] = { day: today(), jobs: [] }); };
  /** Dove si trova chi gioca: in viaggio, da nessuna parte. */
  const at = (a: AgentDoc) => (townByName.has(state.at[a.id] ?? "") ? state.at[a.id]! : shops.home(a).city);
  game.here = (a) => (state.trip[a.id] ? null : (state.at[a.id] ?? null));
  const capOf = (a: AgentDoc) => IMPLANTS[clamp(state.level[a.id] ?? 0, 0, IMPLANTS.length - 1)]!.cap;
  const known = (r: Resident) => people.slotNow(r).act;

  // ---------------------------------------------------------------- dove siamo adesso
  function pos(t: Trip) {
    const n = now();
    let i = t.legs.findIndex((l) => n < l.arr + HALT);
    if (i < 0) i = t.legs.length - 1;
    const l = t.legs[i]!;
    const f = clamp((n - l.dep) / (l.arr - l.dep), 0, 0.999);
    const [p, q] = [townByName.get(l.from)!, townByName.get(l.to)!];
    let dx = q.x - p.x;
    if (Math.abs(dx) > 160) dx -= Math.sign(dx) * 320;
    const x = (p.x + dx * f + 320) % 320;
    return { i, leg: l, f, halted: n >= l.arr || n < l.dep, x, land: l.lands[Math.floor(f * l.lands.length)]!, sky: people.skyNow(f < 0.5 ? p : q) };
  }
  const endOf = (t: Trip) => t.legs.at(-1)!.arr;
  const nightAt = (h: number) => h < 6 || h >= 20;
  const aboard = (t: Trip, p: Pax) => { const { i } = pos(t); return p.on <= i && p.off > (now() >= t.legs[i]!.arr ? i + 1 : i); };
  const onboard = (t: Trip) => t.pax.filter((p) => aboard(t, p) && !people.jailed(residentById.get(p.id)!));
  function ctx(a: AgentDoc, t: Trip): Ctx {
    const p = pos(t);
    const h = people.hourAt(p.x);
    const j = state.job[a.id];
    return { kind: t.kind, style: t.style, cls: t.cls, hour: h, night: nightAt(h), land: p.land, sky: p.sky, heat: a.heat, job: j ? { hot: j.hot, over: j.size > capOf(a) } : null, pax: onboard(t).length };
  }

  // ---------------------------------------------------------------- la partenza
  function board(a: AgentDoc, city: string): Dep[] {
    const t = townByName.get(city)!;
    return DEPS.get(city)!.map((e) => {
      let ms = 0;
      let cost = 0;
      let from = t.city;
      const stops = e.stops.map((c, i) => {
        const d = dist(from, c);
        ms += legMs(e.kind, d, SHEET[e.style].pace) + (i ? HALT : 0);
        cost += fare(e.kind, d, SHEET[e.style].price);
        from = c;
        return { city: c, ms, cost };
      });
      return { id: e.dep, kind: e.kind, style: e.style, name: e.name, stops, gate: 1 + (hash(`gt:${city}:${e.dep}:${today()}`) % (e.kind === "aereo" ? 40 : 18)) };
    }).sort((p, q) => ["treno", "nave", "aereo"].indexOf(p.kind) - ["treno", "nave", "aereo"].indexOf(q.kind) || p.stops[0]!.ms - q.stops[0]!.ms);
  }
  /** Chi viaggia con te: abitanti delle città della linea, che partono davvero e hanno un motivo. */
  function crew(a: AgentDoc, path: string[], line: string, n: number): Pax[] {
    const last = path.length - 1;
    const out: Pax[] = [];
    const score = new Map<Resident, number>();
    for (const r of RESIDENTS) {
      const c = path.indexOf(people.townOf(r).city);
      const s = people.slotNow(r);
      if (people.jailed(r) || s.act === "colpo" || s.act === "trasferta") continue;
      if (s.act === "viaggio" && s.place !== line) continue;
      const far = c >= 0 ? 0 : Math.min(...path.map((x) => dist(x, people.townOf(r).city)));
      if (c < 0 && s.act !== "viaggio" && far > 26) continue;
      const pal = tiesOf(r.id).some((x) => path.includes(people.townOf(residentById.get(x.id)!).city) && people.townOf(residentById.get(x.id)!).city !== people.townOf(r).city);
      score.set(r, Math.random() * 3 + (s.act === "viaggio" ? 6 : 0) + (pal ? 1.6 : 0) + (people.met(a, r.id) ? 1 : 0) - (["lavoro", "ronda"].includes(s.act) ? 1.4 : 0) - (s.act === "dorme" ? 1.8 : 0) - far * 0.09);
    }
    for (const [r] of [...score].sort((p, q) => q[1] - p[1]).slice(0, n)) {
      const c = path.indexOf(people.townOf(r).city);
      // chi abita più avanti torna a casa; chi abita a una fermata di mezzo sale lì
      const home = c === last || (c > 0 && Math.random() < 0.4);
      const on = home ? 0 : c > 0 ? c : 0;
      const friend = home ? undefined : tiesOf(r.id).map((x) => residentById.get(x.id)!).find((x) => path.indexOf(people.townOf(x).city) > on);
      const off = home ? c : friend ? path.indexOf(people.townOf(friend).city) : on + 1 + Math.floor(Math.random() * (last - on));
      const l = WHYS.filter((x) => x.w && x.fit(r, Boolean(friend)));
      let z = Math.random() * l.reduce((k, x) => k + x.w, 0);
      const why = home ? "casa" : l.find((x) => (z -= x.w) < 0)!.id;
      out.push({ id: r.id, on, off, from: path[on]!, to: path[off]!, why, w: friend?.name ?? null, talked: false, treated: false, car: out.length < 4 ? 1 : out.length % 2 ? 0 : 2 });
      const t = people.townOf(r);
      const h = Math.floor(people.hourAt(t.x) * 4) / 4;
      const day = localDay(t.x, now());
      if (people.slotNow(r).act !== "viaggio") {
        people.extra(r.id, { day, from: h, to: Math.min(24, h + 0.75), act: "viaggio", place: line });
        if (!home && h < 23) people.extra(r.id, { day, from: h + 0.75, to: Math.min(24, h + 6), act: "trasferta", place: path[off]!, with: friend?.name ?? null });
      }
    }
    return out;
  }
  function go(a: AgentDoc, dep: string, to: string, cls: Cls): R {
    if (state.trip[a.id]) return { ok: false, error: "sei già in viaggio" };
    const from = at(a);
    const e = DEPS.get(from)!.find((x) => x.dep === dep);
    if (!e) return { ok: false, error: "da qui questa linea non parte" };
    const n = e.stops.indexOf(to) + 1;
    if (!n) return { ok: false, error: "questa linea non ferma lì" };
    if (!Object.hasOwn(CLASSES, cls)) return { ok: false, error: "scegli dove sederti" };
    if (cls === "senza" && e.kind === "aereo") return { ok: false, error: "senza biglietto, su un aereo, non si sale" };
    const path = [from, ...e.stops.slice(0, n)];
    const full = path.slice(1).reduce((k, c, i) => k + fare(e.kind, dist(path[i]!, c), SHEET[e.style].price), 0);
    // una tessera dei mezzi copiata vale una seconda classe in treno (server/radio.ts)
    const free = e.kind === "treno" && cls === "seconda" && Boolean(game.freeRide?.(a, true));
    const cost = free ? 0 : clsFare(cls, full);
    if (a.credits < cost) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
    a.credits -= cost;
    let t0 = now() + 3000;
    const legs = path.slice(1).map((c, i): Leg => {
      const ms = Math.round(legMs(e.kind, dist(path[i]!, c), SHEET[e.style].pace) * (hooks.skyDrag?.(townByName.get(path[i]!)!, townByName.get(c)!, e.kind) ?? 1));
      const l = { from: path[i]!, to: c, dep: t0, arr: t0 + ms, lands: e.lands[i]! };
      t0 += ms + HALT;
      return l;
    });
    const t: Trip = {
      line: dep, kind: e.kind, style: e.style, name: e.name, cls, paid: full, seed: hash(`${a.id}:${now()}`) % 1e6, start: now(), legs, pax: crew(a, path, e.name, cls === "prima" ? 5 : e.kind === "aereo" ? 7 : 6),
      cost, slots: [], sights: [], log: [], did: [], hailed: [], dist: path.slice(1).reduce((k, c, i) => k + dist(path[i]!, c), 0),
    };
    const job = state.job[a.id];
    legs.forEach((l, i) => {
      const ms = l.arr - l.dep;
      const k = Math.max(1, Math.round(ms / 100_000));
      const step = (ms - 24_000) / k;
      // al massimo un controllo per tratto, e solo se c'è un motivo
      const hot = Boolean(job?.hot);
      const check: SlotKind | null = cls === "senza" && Math.random() < (e.style === "cargo" ? 0.28 : 0.65) ? "biglietti" : hot && e.kind !== "aereo" && Math.random() < 0.34 ? "caccia" : border(l.from, l.to) && Math.random() < 0.1 + a.heat / 160 + (hot ? 0.25 : 0) ? "frontiera" : null;
      const where = check ? Math.floor(Math.random() * k) : -1;
      const head = job && job.size > capOf(a) ? 0.55 : job ? 0.2 : 0;
      for (let q = 0; q < k; q += 1) {
        const s0 = l.dep + 12_000 + step * q + Math.random() * Math.max(0, step - CARD_MS) * 0.6;
        t.slots.push({ kind: q === where ? check! : Math.random() < head ? "testa" : "scena", at: Math.round(s0), until: Math.round(Math.min(l.arr - 4000, s0 + Math.max(50_000, Math.min(CARD_MS + 20_000, step - 6000)))) });
      }
      if (i < legs.length - 1) t.slots.push({ kind: "fermata", at: l.arr, until: l.arr + HALT + 20_000 });
      // che cosa si vede dal finestrino, e quando
      const [p, q] = [townByName.get(l.from)!, townByName.get(l.to)!];
      const views = (ms > 200_000 ? 2 : 1) + (e.style === "elica" ? 1 : 0); // chi vola basso ne vede una in più
      for (let z = 0; z < views; z += 1) {
        const f = ((z + 0.25 + Math.random() * 0.5) * (ms - 50_000)) / (views * ms) + 20_000 / ms;
        let dx = q.x - p.x;
        if (Math.abs(dx) > 160) dx -= Math.sign(dx) * 320;
        const land = l.lands[Math.min(l.lands.length - 1, Math.floor(f * l.lands.length))]!;
        const night = nightAt(people.hourAt((p.x + dx * f + 320) % 320));
        const mine = album(a).s;
        const all = SIGHTS.filter((s) => sightFits(s, e.kind, land, night, people.skyNow(f < 0.5 ? p : q)) && !t.sights.some((x) => x.id === s.id));
        let w = Math.random() * all.reduce((m, s) => m + s.w * (mine.includes(s.id) ? 1 : 2.5), 0);
        const s = all.find((x) => (w -= x.w * (mine.includes(x.id) ? 1 : 2.5)) < 0);
        if (s) t.sights.push({ id: s.id, at: Math.round(l.dep + ms * f), seen: false, fresh: false });
      }
    });
    state.trip[a.id] = t;
    delete state.came[a.id];
    changed(a);
    return { ok: true };
  }

  // ---------------------------------------------------------------- quello che capita a bordo
  const slotOf = (t: Trip) => t.slots.find((s) => !s.done && s.at <= now() && now() < s.until) ?? null;
  const allScenes = new Map<string, Scene>([...SCENES, ...STOPS, ...HEAD].map((s) => [s.id, s]));
  /** La scena si decide quando comincia, secondo dove si è, che tempo fa e chi c'è. */
  function fill(a: AgentDoc, t: Trip, s: Slot) {
    if (s.id) return;
    dirty = true;
    const here = onboard(t);
    if (s.kind in CHECKS) {
      s.id = String(Math.floor(Math.random() * CHECKS[s.kind as keyof typeof CHECKS].text.length));
      return;
    }
    const c = ctx(a, t);
    const used = (state.used[a.id] ??= []);
    const from = (l: Scene[], old = false) => l.filter((x) => x.on.includes(t.kind) && (!x.who || here.length) && (!x.fit || x.fit(c)) && (old || !used.includes(x.id)));
    const pool = s.kind === "fermata" ? STOPS : s.kind === "testa" ? HEAD : SCENES;
    const want = forced.get(a.id);
    let l = want ? [...allScenes.values()].filter((x) => x.id === want) : from(pool);
    if (!l.length) l = from(pool, true);
    if (!l.length) l = from(SCENES, true);
    forced.delete(a.id);
    let z = Math.random() * l.reduce((n, x) => n + x.w, 0);
    const x = l.find((q) => (z -= q.w) < 0) ?? l[0]!;
    s.id = x.id;
    if (x.who) s.pid = pick(here.filter((p) => p.car === 1).length ? here.filter((p) => p.car === 1) : here).id;
    used.push(x.id);
    if (used.length > 24) used.splice(0, used.length - 24);
  }
  const friendOn = (a: AgentDoc, t: Trip) => onboard(t).map((p) => residentById.get(p.id)!).filter((r) => people.trust(a, r.id) >= 25).sort((p, q) => people.trust(a, q.id) - people.trust(a, p.id))[0] ?? null;
  type Way = { id: string; label: string; cost: number; risk: number };
  /** Le vie d'uscita da un controllo, con il rischio di ognuna in percento. */
  function ways(a: AgentDoc, t: Trip, kind: SlotKind): Way[] {
    const c = ctx(a, t);
    const pal = friendOn(a, t);
    const k = (a.faction === "blue" ? 0.5 : 1) * (t.style === "traghetto" ? 0.6 : 1); // chi fa la guardia ha un tesserino; all'imbarco dei traghetti si passa in fretta
    const r = (n: number) => clamp(Math.round(n), 3, 90);
    const out: Way[] = [];
    if (kind === "biglietti") {
      out.push({ id: "bagno", label: "Chiuditi in bagno", cost: 0, risk: r(c.night ? 28 : 38) }, { id: "dormi", label: "Fai finta di dormire", cost: 0, risk: r(c.night ? 25 : 52) }, { id: "paga", label: "Paga adesso, con il sovrapprezzo", cost: Math.round((t.paid * 1.5) / 5) * 5, risk: 0 });
      if (pal) out.push({ id: "amico", label: `Fatti coprire da ${pal.name}`, cost: 0, risk: r(10) });
    } else if (kind === "frontiera") {
      const base = r((8 + a.heat * 0.6 + (c.job?.hot ? 20 : 0) - (t.cls === "prima" ? 10 : 0)) * k);
      out.push({ id: "documenti", label: "Mostra i documenti", cost: 0, risk: base }, { id: "falsi", label: "Mostra documenti falsi", cost: 120, risk: r(base * 0.42) }, { id: "mancia", label: "Dimentica una banconota nel passaporto", cost: 60 + Math.round(a.heat) * 3, risk: 14 });
      const al = game.alias?.border(a);
      if (al) out.push({ id: "alias", label: `Mostra i documenti di ${al.name}`, cost: 0, risk: r(base * al.mul) });
      if (t.kind !== "aereo") out.push({ id: "bagagli", label: "Nasconditi fra i bagagli", cost: 0, risk: 30 });
      if (pal) out.push({ id: "amico", label: `Fatti coprire da ${pal.name}`, cost: 0, risk: r(base * 0.4) });
    } else {
      out.push({ id: "bagagli", label: "Nasconditi fra i bagagli", cost: 0, risk: r(34 * k) }, { id: "carrozza", label: "Continua a cambiare posto", cost: 0, risk: r((t.cls === "prima" ? 34 : 44) * k) }, { id: "falsi", label: "Mostra documenti falsi", cost: 120, risk: 22 });
      if (pal) out.push({ id: "amico", label: `Fatti coprire da ${pal.name}`, cost: 0, risk: r(12) });
    }
    return out;
  }
  const say = (a: AgentDoc, t: Trip, text: string, pid: string | null) => text.replaceAll("{p}", pid ? residentById.get(pid)!.name : "qualcuno").replaceAll("{c}", pos(t).leg.to);
  function card(a: AgentDoc, t: Trip): CardRow | null {
    const s = slotOf(t);
    if (!s) return null;
    fill(a, t, s);
    if (s.kind in CHECKS) {
      return { id: s.kind, tag: "controllo", text: CHECKS[s.kind as keyof typeof CHECKS].text[Number(s.id)]!, pid: null, until: s.until, opts: ways(a, t, s.kind).map((w) => ({ ...w, why: a.credits < w.cost ? `ti servono ${fmtCr(w.cost)}` : null })) };
    }
    const x = allScenes.get(s.id!)!;
    return { id: x.id, tag: s.kind === "fermata" ? "fermata" : s.kind === "testa" && HEAD.includes(x) ? "corriere" : "viaggio", text: say(a, t, x.text, s.pid ?? null), pid: s.pid ?? null, until: s.until, opts: x.opts.map((o) => ({ id: o.id, label: say(a, t, o.label, s.pid ?? null), cost: o.cost ?? 0, risk: o.risk ? Math.round(o.risk * 100) : null, why: a.credits < (o.cost ?? 0) ? `ti servono ${fmtCr(o.cost!)}` : null })) };
  }
  /** Tutto quello che deve ancora succedere si sposta in avanti. */
  function late(t: Trip, ms: number) {
    const n = now();
    t.late = (t.late ?? 0) + ms;
    for (const l of t.legs) {
      if (l.arr <= n) continue;
      l.arr += ms;
      if (l.dep > n) l.dep += ms;
    }
    for (const s of t.slots) if (s.at > n) (s.at += ms), (s.until += ms);
    for (const s of t.sights) if (s.at > n) s.at += ms;
  }
  /** Si scende alla prossima. */
  function cut(t: Trip) {
    const { i } = pos(t);
    t.legs.length = i + 1;
    const end = endOf(t);
    t.slots = t.slots.filter((s) => s.at < end);
    t.sights = t.sights.filter((s) => s.at < end);
    t.dist = t.legs.reduce((k, l) => k + dist(l.from, l.to), 0);
  }
  function apply(a: AgentDoc, t: Trip, r: Resident | null, e: TEff): string[] {
    const { others, late: ms, leak, off, souvenir, meet, ...rest } = e;
    const city = pos(t).leg.to;
    const out: string[] = [];
    const here = onboard(t).map((p) => residentById.get(p.id)!);
    out.push(...block.apply(a, r ?? here[0] ?? RESIDENTS[0]!, r ? rest : { ...rest, trust: undefined }, city));
    if (others) {
      const l = here.filter((x) => x !== r && people.met(a, x.id));
      const stranger = here.find((x) => x !== r && !people.met(a, x.id));
      for (const x of l) people.addTrust(a, x.id, others);
      if (l.length) out.push(`con chi conosci a bordo: fiducia ${others > 0 ? "+" : "−"}${Math.abs(others)}`);
      else if (others > 0 && stranger) people.meet(a, stranger.id, others + 2), out.push(`hai conosciuto ${stranger.name}`);
    }
    if (meet) {
      const x = here.find((q) => !people.met(a, q.id));
      if (x) people.meet(a, x.id, 5), out.push(`hai conosciuto ${x.name}`);
      else out.push(...block.apply(a, r ?? RESIDENTS[0]!, { meet: true }, city));
    }
    if (souvenir) {
      const g = pick(GIFTS.filter((x) => x.cost > 0 && x.cost <= 120));
      const s = shops.pocket(a, g.id);
      if (s) out.push(s);
      else (a.credits += 25), out.push("la borsa dei regali è piena: l'hai rivenduto a prezzo di costo");
    }
    const j = state.job[a.id];
    if (leak && j) {
      const w = j.whole;
      j.whole = clamp(w - leak, 0, 100);
      const d = w - j.whole;
      if (d) out.push(d > 0 ? `dati persi: ${d}%` : `dati ritrovati: ${-d}%`);
    }
    if (ms) late(t, ms * 1000), out.push(`ritardo: ${ms} secondi`);
    if (off) cut(t), out.push(`scendi a ${pos(t).leg.to}`);
    return out;
  }
  function choose(a: AgentDoc, id: string): R {
    const t = state.trip[a.id]!;
    const s = slotOf(t);
    const c = s && card(a, t);
    if (!s || !c) return { ok: false, error: "è già passata" };
    const row = c.opts.find((o) => o.id === id);
    if (!row) return { ok: false, error: "scegli che cosa fare" };
    if (row.why) return { ok: false, error: row.why };
    if (s.kind in CHECKS) return check(a, t, s, id);
    const o = allScenes.get(s.id!)!.opts.find((x) => x.id === id) as TOpt;
    const r = s.pid ? residentById.get(s.pid)! : null;
    s.done = true;
    a.credits -= o.cost ?? 0;
    const bad = Boolean(o.risk && roll() < o.risk);
    if (r && !people.met(a, r.id)) people.meet(a, r.id, 2);
    const text = say(a, t, bad ? o.badly! : o.says, s.pid ?? null);
    const gains = apply(a, t, r, bad ? o.bad! : o.eff);
    game.bump(a, "tr:scene");
    return note(a, t, text, gains, bad);
  }
  function note(a: AgentDoc, t: Trip, text: string, gains: string[], bad = false): R {
    t.log.push({ at: now(), text, gains });
    if (t.log.length > 12) t.log.shift();
    changed(a);
    return { ok: true, data: { says: text, gains, bad } };
  }
  /** Un controllo: o passa, o costa. */
  function check(a: AgentDoc, t: Trip, s: Slot, id: string): R {
    const w = ways(a, t, s.kind).find((x) => x.id === id)!;
    const pal = friendOn(a, t);
    s.done = true;
    a.credits -= w.cost;
    t.cost = (t.cost ?? 0) + w.cost;
    const bad = w.risk > 0 && roll() * 100 < w.risk;
    const book = bookOf(a);
    if (id === "alias") game.alias?.crossed(a, !bad);
    if (bad) book.ko += 1;
    else if (id !== "paga") book.ok += 1;
    const cr = a.credits;
    const text = say(a, t, pick(CHECK_SAYS[id]![bad ? "ko" : "ok"]), pal?.id ?? null);
    const j = state.job[a.id];
    let gains: string[];
    if (!bad) {
      gains = apply(a, t, id === "amico" ? pal : null, { xp: id === "paga" ? 3 : 10, ...(id === "amico" ? { trust: 2 } : {}) });
      if (id === "paga") t.cls = "seconda";
      else game.bump(a, "tr:check");
    } else if (s.kind === "biglietti") {
      const fine = Math.max(40, t.paid * 2);
      gains = a.credits >= fine ? apply(a, t, null, { cr: -fine, heat: 1 }) : apply(a, t, null, { heat: 1, off: true });
      if (a.credits >= 0 && t.cls === "senza" && !gains.some((x) => x.startsWith("scendi"))) t.cls = "seconda";
    } else {
      const fine = Math.min(300, Math.round((a.credits * FINE) / 10) * 10);
      gains = apply(a, t, null, { heat: s.kind === "caccia" ? 2 : 4, ...(s.kind === "frontiera" && fine ? { cr: -fine } : {}), ...(j?.hot ? { leak: s.kind === "caccia" ? 40 : 30 } : {}) });
    }
    if (bad) book.fines += Math.max(0, cr - a.credits);
    return note(a, t, text, gains, bad);
  }
  /** Due parole con chi viaggia: una volta a testa. */
  const howsOf = (t: Trip, r: Resident): How[] => {
    const k = `${t.seed}:${r.id}`;
    const mid = (Object.keys(HOW) as How[]).filter((h) => h !== r.temper.best[0] && h !== r.temper.bad);
    return [r.temper.best[0]!, r.temper.bad, mid[hash(k) % mid.length]!].sort((x, y) => hash(k + x) - hash(k + y));
  };
  function talk(a: AgentDoc, t: Trip, p: Pax, how: How): R {
    const r = residentById.get(p.id)!;
    if (p.talked) return { ok: false, error: "vi siete già parlati: il resto è panorama" };
    if (!howsOf(t, r).includes(how)) return { ok: false, error: "non è il momento per quello" };
    p.talked = true;
    const k = r.temper.best.includes(how) ? "good" : r.temper.bad === how ? "bad" : "so";
    if (!people.met(a, r.id)) people.meet(a, r.id, 2);
    const gains = apply(a, t, r, { trust: { good: 9, so: 4, bad: -3 }[k] + (t.style === "epoca" && k !== "bad" ? 2 : 0), xp: 3 });
    let text = pick(CHAT[how][k]);
    if (k === "good" && roll() < 0.5) {
      const x = TRUSTED[people.tradeOf(r).hand]!;
      text += ` ${x.text}`;
      gains.push(...apply(a, t, null, x.eff));
    }
    game.bump(a, "tr:talk");
    return note(a, t, text, gains, k === "bad");
  }
  function treat(a: AgentDoc, t: Trip, p: Pax): R {
    if (p.treated) return { ok: false, error: "hai già offerto tu" };
    const price = t.style === "russo" ? 0 : 20; // il samovar è di tutti
    if (a.credits < price) return { ok: false, error: `ti servono ${fmtCr(price)}` };
    p.treated = true;
    a.credits -= price;
    return note(a, t, pick(TREAT), apply(a, t, residentById.get(p.id)!, { trust: 4 }));
  }
  function roam(a: AgentDoc, t: Trip, what: string): R {
    if (t.did.includes(what)) return { ok: false, error: "già fatto, in questo viaggio" };
    if (what === "mensa") {
      const cost = t.cls === "prima" || t.style === "liner" ? 0 : 35;
      if (a.credits < cost) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
      a.credits -= cost;
      t.did.push(what);
      return note(a, t, pick(MEAL), apply(a, t, null, { xp: t.style === "liner" ? 16 : 8, meet: true, heat: -1 }));
    }
    t.did.push(what);
    const z = roll();
    if (z < (t.style === "coloniale" ? 0.7 : 0.45)) return note(a, t, pick(HOLD.good), apply(a, t, null, Math.random() < 0.5 ? { part: true } : { souvenir: true, xp: 3 }));
    if (z < (t.style === "coloniale" ? 0.9 : 0.72)) return note(a, t, pick(HOLD.none), apply(a, t, null, { xp: 5 }));
    return note(a, t, pick(HOLD.bad), apply(a, t, null, t.cls === "senza" ? { heat: 2, off: t.legs.length - 1 > pos(t).i } : { heat: 3 }), true);
  }
  function look(a: AgentDoc, t: Trip): R {
    const s = t.sights.find((x) => !x.seen && x.at <= now() + 1500 && now() < x.at + SIGHT_MS + 3000);
    if (!s) return { ok: false, error: "fuori, per ora, solo strada" };
    s.seen = true;
    const l = album(a).s;
    s.fresh = !l.includes(s.id);
    if (s.fresh) l.push(s.id), game.bump(a, "tr:sight");
    const x = sightById.get(s.id)!;
    const xp = (s.fresh ? 15 : 4) * (t.style === "acciaio" ? 2 : 1);
    a.xp += xp;
    return note(a, t, `${x.label}. ${x.text}`, [`esperienza +${xp}`, ...(s.fresh ? ["una vista nuova nell'album"] : [])]);
  }

  // ---------------------------------------------------------------- l'arrivo
  function arrive(a: AgentDoc, t: Trip) {
    const city = t.legs.at(-1)!.to;
    delete state.trip[a.id];
    state.at[a.id] = city;
    const al = album(a);
    const gains: string[] = [];
    const fresh = !al.c.includes(city);
    game.bump(a, "tr:trip");
    game.bump(a, "tr:km", Math.round(t.dist * 125));
    if (t.cls === "senza") game.bump(a, "tr:free");
    if (fresh) al.c.push(city), game.bump(a, "tr:city"), (a.xp += 20), gains.push("esperienza +20", "una cartolina nuova nell'album");
    // il registro: una riga per viaggio, e i conti di ogni mezzo
    const book = bookOf(a);
    const km = Math.round(t.dist * 125);
    const row = (book.by[t.style] ??= [0, 0]);
    if (!row[0]) game.bump(a, "tr:style");
    row[0] += 1, (row[1] += km);
    book.trips += 1, (book.km += km), (book.ms += endOf(t) - t.start), (book.late += t.late ?? 0), (book.spent += t.cost ?? 0);
    book.last.unshift({ at: now(), from: t.legs[0]!.from, to: city, name: t.name, style: t.style, cls: t.cls, km, ms: endOf(t) - t.start, cost: t.cost ?? 0 });
    book.last.length = Math.min(book.last.length, 30);
    // la cuccetta e il fiume fanno scendere il calore
    const cool = Math.min(a.heat, t.style === "notte" ? 2 : t.style === "battello" ? t.legs.length : 0);
    if (cool >= 1) (a.heat -= cool), gains.push(`calore −${Math.round(cool)}`);
    const line = t.line.split(":")[0]!;
    if (line !== "volo" && !al.l.includes(line)) al.l.push(line), game.bump(a, "tr:line");
    const j = state.job[a.id];
    if (j && j.size > capOf(a)) j.whole = Math.max(0, j.whole - 4 * t.legs.length);
    // chi ti vuole bene ogni tanto viene alla stazione
    let text: string | null = null;
    const pal = RESIDENTS.filter((r) => people.townOf(r).city === city && people.trust(a, r.id) >= 30 && !people.jailed(r) && !["dorme", "viaggio", "trasferta", "lavoro", "ronda"].includes(known(r))).sort((p, q) => people.trust(a, q.id) - people.trust(a, p.id))[0];
    if (pal && roll() < 0.6) {
      text = pick(WELCOME).replace("{p}", pal.name);
      gains.push(...block.apply(a, pal, { trust: 3 }, city));
    }
    state.came[a.id] = { city, from: t.legs[0]!.from, name: t.name, kind: t.kind, at: now(), text, gains, fresh };
    changed(a);
    game.out.toast(a.id, `Sei a ${city}`, "ok");
  }
  /** Ogni secondo: chi è arrivato, chi ha un controllo addosso, chi non ha risposto. */
  function tick() {
    game.eachSafely("battito: viaggio", Object.entries(state.trip), ([id, t]) => {
      const a = game.agents.get(id);
      if (!a) {
        delete state.trip[id];
        return;
      }
      const on = game.online.has(id);
      for (const s of t.slots) {
        if (s.done || s.at > now()) continue;
        if (now() < s.until) {
          if (!s.id) fill(a, t, s), changed(a), on && s.kind in CHECKS && game.out.toast(id, "Controllo a bordo: decidi che cosa fare", "warn");
        } else {
          // chi non risponde mostra i documenti che ha; chi non è in linea dorme, e nessuno lo sveglia
          if (on && s.id && s.kind in CHECKS) check(a, t, s, s.kind === "biglietti" ? "dormi" : s.kind === "frontiera" ? "documenti" : "carrozza");
          s.done = true;
          changed(a);
        }
      }
      if (now() >= endOf(t)) arrive(a, t);
    });
  }
  function expire() {
    for (const [id, j] of Object.entries(state.job)) {
      if (j.until + 12 * H > now()) continue;
      delete state.job[id];
      const a = game.agents.get(id);
      if (a) bookOf(a).lost += 1;
      if (a) game.mail(a, residentById.get(j.sender)?.name ?? "Mittente", "Non serve più", `Quello che avevi in testa non interessa più a nessuno.\nAbbiamo cancellato tutto a distanza. Forse hai sentito un formicolio.`), changed(a);
      dirty = true;
    }
  }
  game.onPulse.push(expire);
  game.travelPulse = (a): TravelPulse => {
    const t = state.trip[a.id];
    return t ? { to: t.legs.at(-1)!.to, end: endOf(t), kind: t.kind, card: Boolean(slotOf(t)) } : null;
  };

  // ---------------------------------------------------------------- il corriere
  const SIZES = [[20, 40, 60, 80], [60, 80, 120, 160], [120, 160, 240, 320]];
  function offers(a: AgentDoc, city: string): Offer[] {
    const day = today();
    const t = townByName.get(city)!;
    const taken = dayOf(a).jobs;
    const cap = capOf(a);
    return [0, 1, 2].map((i): Offer => {
      const id = `${city}:${day}:${i}`;
      const near = TOWNS.filter((x) => { const d = span(x, t); return x.city !== city && (i === 0 ? d < 16 : i === 1 ? d >= 10 && d < 45 : d >= 40); });
      const l = near.length ? near : TOWNS.filter((x) => x.city !== city);
      const to = l[hash(`jt:${id}`) % l.length]!;
      const c = CARGO[(hash(`jc:${city}:${day}`) + i * 5) % CARGO.length]!; // tre carichi diversi
      const size = SIZES[i]![hash(`js:${id}`) % 4]!;
      const folk = RESIDENTS.filter((r) => people.townOf(r).city === city);
      const from = folk[hash(`jf:${id}`) % Math.max(1, folk.length)] ?? RESIDENTS[0]!;
      const over = size > cap;
      const why = taken.includes(id) ? "già preso" : state.job[a.id] ? "hai già la testa piena" : taken.length >= JOBS_DAY ? `per oggi basta: al massimo ${JOBS_DAY} carichi al giorno` : size > cap * OVER ? `non ci sta: il tuo impianto arriva a ${cap * OVER} giga, forzando` : null;
      return { id, to: to.city, what: c.what, from: people.row(a, from), size, hot: c.hot, pay: payOf(span(to, t), size, c.hot), hours: [3, 6, 12][i]! / (over ? 2 : 1), over, why };
    });
  }
  function take(a: AgentDoc, id: string): R {
    const o = offers(a, at(a)).find((x) => x.id === id);
    if (!o) return { ok: false, error: "quest'offerta non c'è più" };
    if (o.why) return { ok: false, error: o.why };
    const l = [...KEY_IDS].sort(() => Math.random() - 0.5);
    const key = l.slice(0, 3);
    state.job[a.id] = { from: at(a), to: o.to, what: o.what, size: o.size, hot: o.hot, pay: o.pay, until: now() + o.hours * H, whole: 100, key, grid: l.slice(0, GRID).sort(() => Math.random() - 0.5), tries: 0, sender: o.from.id };
    dayOf(a).jobs.push(id);
    if (!people.met(a, o.from.id)) people.meet(a, o.from.id, 3);
    changed(a);
    return { ok: true, data: { key } };
  }
  function deliver(a: AgentDoc, keys: unknown): R {
    const j = state.job[a.id];
    if (!j) return { ok: false, error: "non hai niente da consegnare" };
    if (state.trip[a.id] || at(a) !== j.to) return { ok: false, error: `ti aspettano a ${j.to}` };
    const l = Array.isArray(keys) ? [...new Set(keys.map(String))] : [];
    if (l.length !== 3) return { ok: false, error: "le immagini sono tre" };
    if (!l.every((k) => j.key.includes(k))) {
      j.tries += 1;
      changed(a);
      if (j.tries < 3) return { ok: true, data: { says: `Non è la chiave giusta. ${l.filter((k) => j.key.includes(k)).length} su 3.`, gains: [], bad: true } };
      delete state.job[a.id];
      bookOf(a).lost += 1;
      return { ok: true, data: { says: "Tre tentativi, e l'impianto si è chiuso da solo. I dati non torneranno più.", gains: people.met(a, j.sender) ? block.apply(a, residentById.get(j.sender)!, { trust: -6 }, j.from) : [], bad: true } };
    }
    const isLate = now() > j.until;
    const pay = Math.round((j.pay * (j.whole / 100) * [1, 0.8, 0.5][j.tries]! * (isLate ? 0.4 : 1)) / 10) * 10;
    delete state.job[a.id];
    const folk = RESIDENTS.filter((r) => people.townOf(r).city === j.to && !people.jailed(r));
    const r = folk.length ? folk[hash(`${j.sender}:${j.what}`) % folk.length]! : residentById.get(j.sender)!;
    const gains = block.apply(a, r, { cr: pay, trust: 5, xp: j.hot ? 40 : 25, ...(j.hot && !isLate ? { fame: 1 } : {}) }, j.to);
    const book = bookOf(a);
    book.loads += 1, (book.earned += pay);
    game.bump(a, "tr:job");
    if (j.hot) game.bump(a, "tr:hot");
    if (j.whole === 100 && !j.tries && !isLate) game.bump(a, "tr:clean");
    changed(a);
    return { ok: true, data: { says: `${r.name} ha guardato lo schermo riempirsi. ${j.whole === 100 ? "«C'è tutto.»" : j.whole >= 70 ? "«C'è quasi tutto.»" : "«C'è quello che è rimasto.»"}`, gains, bad: false } };
  }
  function desk(a: AgentDoc): Desk {
    const j = state.job[a.id];
    const level = clamp(state.level[a.id] ?? 0, 0, IMPLANTS.length - 1);
    const job: JobView | null = j ? { to: j.to, from: j.from, what: j.what, size: j.size, hot: j.hot, pay: j.pay, until: j.until, whole: j.whole, over: j.size > capOf(a), tries: j.tries, late: now() > j.until, grid: !state.trip[a.id] && at(a) === j.to ? j.grid : null } : null;
    return { offers: state.trip[a.id] ? [] : offers(a, at(a)), job, cap: IMPLANTS[level]!.cap, level, left: Math.max(0, JOBS_DAY - dayOf(a).jobs.length) };
  }

  // ---------------------------------------------------------------- come arrivarci
  /** La strada migliore fra due città, con i cambi: la più veloce o la meno cara. */
  function route(from: string, to: string, by: "ms" | "cost"): Hint | null {
    type N = { w: number; ms: number; cost: number; prev: string | null; via: Edge | null };
    const best = new Map<string, N>([[from, { w: 0, ms: 0, cost: 0, prev: null, via: null }]]);
    const done = new Set<string>();
    for (;;) {
      const c = [...best].filter(([k]) => !done.has(k)).sort((p, q) => p[1].w - q[1].w)[0];
      if (!c) return null;
      if (c[0] === to) break;
      done.add(c[0]);
      for (const e of DEPS.get(c[0])!) {
        let ms = 0;
        let cost = 0;
        let at0 = c[0];
        for (const s of e.stops) {
          const d = dist(at0, s);
          ms += legMs(e.kind, d, SHEET[e.style].pace) + (at0 === c[0] ? 0 : HALT);
          cost += fare(e.kind, d, SHEET[e.style].price);
          at0 = s;
          const w = c[1].w + (by === "ms" ? ms + 45_000 : cost * 1000 + ms / 1000 + 2000);
          if (w < (best.get(s)?.w ?? Infinity)) best.set(s, { w, ms: c[1].ms + ms, cost: c[1].cost + cost, prev: c[0], via: e });
        }
      }
    }
    const legs: Hint["legs"] = [];
    for (let c = to; c !== from; c = best.get(c)!.prev!) { const n = best.get(c)!; legs.unshift({ dep: n.via!.dep, name: n.via!.name, kind: n.via!.kind, from: n.prev!, to: c }); }
    return { to, legs, ms: best.get(to)!.ms, cost: best.get(to)!.cost };
  }

  // ---------------------------------------------------------------- quello che si vede
  function tripView(a: AgentDoc, t: Trip): TripView {
    const rows = (p: Pax): PaxRow => {
      const r = residentById.get(p.id)!;
      const w = WHYS.find((x) => x.id === p.why)!;
      const who = people.row(a, r);
      if (t.slots.some((s) => s.pid === r.id)) who.name = r.name; // chi ti ha rivolto la parola ha detto come si chiama
      return { who, from: p.from, to: p.to, on: aboard(t, p), talked: p.talked, treated: p.treated, hows: howsOf(t, r), why: p.talked ? w.text.replaceAll("{z}", p.to).replace("{w}", p.w ?? "qualcuno") : null, car: p.car };
    };
    const { i } = pos(t);
    const mates = Object.entries(state.trip).filter(([id, x]) => id !== a.id && x.line === t.line && x.legs.some((l, k) => l.from === t.legs[i]!.from && k === pos(x).i)).map(([id]) => ({ id, handle: game.agents.get(id)!.handle, look: block.lookOf(id), hailed: t.hailed.includes(id) }));
    const s = t.sights.find((x) => now() < x.at + SIGHT_MS + 3000);
    const c = card(a, t);
    const next = Math.min(...[...t.slots.filter((x) => !x.done).flatMap((x) => [x.at, x.until]), ...t.legs.flatMap((l) => [l.dep, l.arr]), ...t.sights.map((x) => x.at - 30_000)].filter((x) => x > now()));
    return {
      line: t.line, kind: t.kind, style: t.style, name: t.name, cls: t.cls, start: t.start, end: endOf(t), seed: t.seed, next: Number.isFinite(next) ? next : endOf(t), did: t.did, card: c, mates, log: t.log,
      legs: t.legs.map((l) => { const [p, q] = [townByName.get(l.from)!, townByName.get(l.to)!]; return { from: l.from, to: l.to, dep: l.dep, arr: l.arr, lands: l.lands, x0: p.x, x1: q.x, sky: people.skyNow(p) as Weather, sky1: people.skyNow(q) as Weather }; }),
      pax: t.pax.filter((p) => !people.jailed(residentById.get(p.id)!)).map(rows), off: i < t.legs.length - 1 ? t.legs[i]!.to : null,
      sight: s && s.at - 32_000 < now() ? { id: s.id, at: s.at, until: s.at + SIGHT_MS, seen: s.seen, fresh: s.fresh } : null,
    };
  }
  function view(a: AgentDoc): TravelView {
    const t = state.trip[a.id] ?? null;
    const p = t && pos(t);
    const here = at(a);
    const town = townByName.get(p ? (p.f < 0.5 ? p.leg.from : p.leg.to) : here)!;
    const al = album(a);
    const came = state.came[a.id];
    const pals: StreetRow[] = t ? [] : RESIDENTS.filter((r) => { const s = people.slotNow(r); return s.act === "viaggio" || (s.act === "trasferta" && s.place === here); }).sort((q, w) => people.trust(a, w.id) - people.trust(a, q.id)).slice(0, 8).map((r) => people.row(a, r));
    return {
      now: now(), at: here, home: shops.home(a).city, came: came && now() - came.at < 20 * 60_000 ? came : null, hour: people.hourAt(p ? p.x : town.x), clock: people.clock(town), weather: p ? (p.sky as Weather) : people.skyNow(town), trip: t && tripView(a, t),
      board: t ? [] : board(a, here), desk: desk(a), album: { cities: al.c, sights: al.s, lines: al.l }, pals, look: block.lookOf(a.id), book: state.book[a.id] ?? blankBook(),
    };
  }

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    const t0 = state.trip[a.id];
    if (t0 && now() >= endOf(t0)) arrive(a, t0);
    const t = state.trip[a.id];
    const done = (r: R): R => (r.ok ? { ...r, data: { says: "", gains: [], bad: false, ...(r.data as object), travel: view(a) } } : r);
    if (cmd === "view") return { ok: true, data: view(a) };
    if (cmd === "route") {
      const to = String(p.to ?? "");
      const from = t ? t.legs.at(-1)!.to : at(a);
      if (!townByName.has(to)) return { ok: false, error: "quella città non esiste" };
      return { ok: true, data: { fast: from === to ? null : route(from, to, "ms"), cheap: from === to ? null : route(from, to, "cost") } };
    }
    if (cmd === "go") return done(go(a, String(p.dep ?? ""), String(p.to ?? ""), String(p.cls ?? "seconda") as Cls));
    if (cmd === "take") return t ? { ok: false, error: "i carichi si prendono da fermi" } : done(take(a, String(p.id ?? "")));
    if (cmd === "deliver") return done(deliver(a, p.keys));
    if (cmd === "drop") {
      const j = state.job[a.id];
      if (!j) return { ok: false, error: "non hai niente in testa" };
      delete state.job[a.id];
      bookOf(a).lost += 1;
      if (people.met(a, j.sender)) people.addTrust(a, j.sender, -4);
      changed(a);
      return done({ ok: true, data: { says: "Cancellato. Per un attimo hai dimenticato anche il tuo numero di telefono.", gains: ["fiducia −4"] } });
    }
    if (cmd === "implant") {
      const n = clamp(state.level[a.id] ?? 0, 0, IMPLANTS.length - 1) + 1;
      const x = IMPLANTS[n];
      if (!x) return { ok: false, error: "più di così non ci sta" };
      if (t) return { ok: false, error: "non a bordo: qui trema tutto" };
      if (a.credits < x.cost) return { ok: false, error: `ti servono ${fmtCr(x.cost)}` };
      a.credits -= x.cost;
      state.level[a.id] = n;
      changed(a);
      return done({ ok: true, data: { says: `Ventidue minuti, anestesia locale. Adesso in testa ti stanno ${x.cap} giga.`, gains: [] } });
    }
    if (!t) return { ok: false, error: "non sei in viaggio" };
    if (cmd === "card") return done(choose(a, String(p.opt ?? "")));
    if (cmd === "look") return done(look(a, t));
    if (cmd === "roam") return done(roam(a, t, p.what === "bagagli" ? "bagagli" : "mensa"));
    if (cmd === "off") {
      if (pos(t).i >= t.legs.length - 1) return { ok: false, error: "la prossima è già la tua" };
      cut(t);
      const { to } = t.legs.at(-1)!;
      if (now() >= endOf(t)) arrive(a, t); // il mezzo è fermo proprio lì
      changed(a);
      return done({ ok: true, data: { says: `Scendi a ${to}.` } });
    }
    if (cmd === "hail") {
      const id = String(p.id ?? "");
      const o = state.trip[id];
      const b = game.agents.get(id);
      if (!o || !b || o.line !== t.line) return { ok: false, error: "non è più a bordo" };
      if (t.hailed.includes(id)) return { ok: false, error: "vi siete già salutati" };
      t.hailed.push(id);
      a.xp += 5;
      b.xp += 5;
      game.out.toast(id, `${a.handle} viaggia con te: ti saluta da due file più in là`, "info");
      changed(b);
      return done(note(a, t, `${b.handle} ha alzato gli occhi, e ha salutato.`, ["esperienza +5"]));
    }
    const x = t.pax.find((q) => q.id === String(p.pid ?? ""));
    if (!x || !aboard(t, x)) return { ok: false, error: "non è più a bordo" };
    if (cmd === "talk") return done(talk(a, t, x, String(p.how ?? "") as How));
    if (cmd === "treat") return done(treat(a, t, x));
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    const t = state.trip[a.id];
    if (p.reset) for (const m of [state.at, state.trip, state.came, state.today, state.job, state.level, state.album, state.used, state.book]) delete (m as Record<string, unknown>)[a.id];
    if (p.again) delete state.today[a.id];
    if (typeof p.at === "string" && townByName.has(p.at)) delete state.trip[a.id], (state.at[a.id] = p.at);
    if (typeof p.heat === "number" && Number.isFinite(p.heat)) a.heat = clamp(p.heat, 0, 100);
    if (typeof p.credits === "number" && Number.isFinite(p.credits)) a.credits = p.credits;
    if (typeof p.luck === "number") luck = p.luck;
    if (typeof p.scene === "string" && allScenes.has(p.scene)) forced.set(a.id, p.scene);
    if (t && typeof p.skip === "number" && Number.isFinite(p.skip)) {
      const ms = p.skip * 1000;
      t.start -= ms;
      for (const l of t.legs) (l.dep -= ms), (l.arr -= ms);
      for (const s of t.slots) (s.at -= ms), (s.until -= ms);
      for (const s of t.sights) s.at -= ms;
    }
    // una scena, un controllo o una vista subito
    if (t && typeof p.slot === "string") {
      for (const s of t.slots) if (!s.done && s.at <= now()) s.done = true;
      t.slots.unshift({ kind: p.slot as SlotKind, at: now() - 10, until: now() + 60_000 });
    }
    if (t && typeof p.sight === "string" && sightById.has(p.sight)) t.sights = [{ id: p.sight, at: now() - 10, seen: false, fresh: false }];
    if (p.expire && state.job[a.id]) (state.job[a.id]!.until = now() - (p.expire === "tutto" ? 13 * H : 1000)), expire();
    if (p.tick) tick();
    if (p.job && typeof p.job === "object") {
      const j = p.job as Partial<Job>;
      state.job[a.id] = { from: at(a), to: "Roma", what: CARGO[0]!.what, size: 40, hot: false, pay: 300, until: now() + H, whole: 100, key: KEY_IDS.slice(0, 3), grid: KEY_IDS.slice(0, GRID), tries: 0, sender: RESIDENTS[0]!.id, ...j };
    }
    changed(a);
    return { ok: true, data: { trip: state.trip[a.id] ?? null, job: state.job[a.id] ?? null, at: at(a), counters: Object.fromEntries(Object.entries(a.counters).filter(([k]) => k.startsWith("tr:"))) } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "travel" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return Object.assign(hooks, {
    tick,
    save() {
      if (!dirty) return;
      for (const m of [state.at, state.trip, state.came, state.today, state.job, state.level, state.album, state.used, state.book]) for (const id of Object.keys(m)) if (!game.agents.has(id)) delete (m as Record<string, unknown>)[id];
      game.store.put("travel", "state", state);
      dirty = false;
    },
    /** Per le prove. */
    state, deps: DEPS, route, at,
    /** Arrivati in città con un mezzo proprio (server/van.ts). Falso se intanto si è a bordo di altro. */
    moveTo(a: AgentDoc, city: string): boolean {
      const t = state.trip[a.id];
      if (t) { if (now() < endOf(t)) return false; arrive(a, t); }
      state.at[a.id] = city;
      const al = album(a);
      if (!al.c.includes(city)) al.c.push(city), game.bump(a, "tr:city");
      changed(a);
      return true;
    },
    /** Dove si è adesso, con che cielo e con chi intorno: a bordo, o in città (lo usa la radio). */
    /** Solo la città, senza contare chi c'è: costa niente. Null a bordo. */
    cityNow(a: AgentDoc): string | null {
      const t = state.trip[a.id];
      return t && now() < endOf(t) ? null : t ? t.legs.at(-1)!.to : at(a);
    },
    where(a: AgentDoc): { key: string; city: string; to: string | null; kind: Kind | null; style: Style | null; line: string; hour: number; x: number; land: Land; sky: Weather; leg: number; folk: Resident[] } {
      const t = state.trip[a.id];
      if (t && now() < endOf(t)) {
        const p = pos(t);
        return { key: `${t.line}:${t.start}:${p.i}`, city: p.f < 0.5 ? p.leg.from : p.leg.to, to: p.leg.to, kind: t.kind, style: t.style, line: t.line, hour: people.hourAt(p.x), x: p.x, land: p.land, sky: p.sky, leg: p.i, folk: onboard(t).map((q) => residentById.get(q.id)!) };
      }
      const city = t ? t.legs.at(-1)!.to : at(a);
      const town = townByName.get(city)!;
      const folk = RESIDENTS.filter((r) => { const s = people.slotNow(r); return s.act === "trasferta" ? s.place === city : s.act !== "viaggio" && people.townOf(r).city === city && !people.jailed(r); });
      return { key: city, city, to: null, kind: null, style: null, line: "", hour: people.hourAt(town.x), x: town.x, land: nearLand(city), sky: people.skyNow(town), leg: 0, folk };
    },
  });
}
