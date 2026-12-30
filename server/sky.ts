// Il tempo che fa, all'opera (regole in shared/sky.ts e shared/air.ts, centri di pressione in server/air-gen.ts, parole in server/sky-text.ts).
// L'atmosfera non ha stato: qui si salva quello che ne fa chi gioca, e le allerte in corso, che le città superano o no secondo chi si dà da fare.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installOrgs } from "./orgs.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installScars } from "./scars.ts";
import { fmtCr } from "../shared/rules.ts";
import { kmOf } from "../shared/van.ts";
import type { Weather } from "../shared/crowd.ts";
import { airFrom, dragOf, feelsLike, moonAt, riskOf, roseOf, sunAt, type Air, type HazardId, type Risk } from "../shared/air.ts";
import {
  ASKS, CLOUDS, CLOUD_IDS, CONF, DEEDS, GAS, HANDS, JOBS_MAX, PROBE_COST, PROBE_H, RECS, REC_IDS, REMEDIES, SIGHT_IDS, TOOLS, TOOL_IDS, TROUBLES, WINDS, ZONES, bandOf, chaseScore, chaseStep, coreDist, confScore, dayScore, deedById, degScore, goalOf, newChase, sightOf, skyScore, windBand,
  type AlertRow, type AskKind, type ChAct, type Chase, type ClientRow, type CloudId, type DayRow, type Frame, type Guess, type JobState, type Look, type MapSky, type PastAlert, type RecId, type Series, type SightId, type SkyCtx, type SkyPulse, type SkyReply, type SkyView, type StormRow, type ToolId, type TroubleId,
} from "../shared/sky.ts";
import { RESIDENTS, TOWNS, atLocal, hash, localDay, localTime, residentById, roll, townByName, type Town } from "./crowd-gen.ts";
import { airAt, cellsAt, guessCells, kpAt, placeOf } from "./air-gen.ts";
import { ALERT_KO, ALERT_OK, ALERT_ON, CH_END, CLIENTS, CLOUD_NO, CLOUD_OK, DAY_SAY, DEED_NO, DEED_OK, FIX_NO, FIX_OK, FOUND, LAUNCH, LEAVE, SAYINGS, SAYING_NO, SAYING_OK, clientById } from "./sky-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Job = ClientRow & JobState & { client: string; said: number | Weather };
type DayBet = { city: string; at: number; mine: Guess; desk: Guess; done: DayRow["done"] };
type Me = {
  open: boolean; tools: Partial<Record<ToolId, { bad: TroubleId | null; seen: number }>>;
  probe: null | { up: number; down: number; km: number; city: string; pid: string; told: boolean }; fresh: number;
  day: { d: number; hands: number; chases: number; looks: string[] }; look: (Look & { real: CloudId; sights: SightId | null }) | null; clouds: Partial<Record<CloudId, number>>; sights: SkyView["sights"];
  slot: number; offers: (ClientRow & { client: string })[]; jobs: Job[]; rep: number; days: DayBet[]; streak: number;
  storms: { h: number; l: StormRow[] }; chase: Chase | null; from: StormRow | null; best: number; saying: { d: number; said: number | null }; log: SkyView["log"]; book: Record<string, number>; past: PastAlert[];
};
type Alert = { id: string; city: string; kind: HazardId; level: Risk["level"]; name: string | null; from: number; low: number; help: number; folk: number; by: Record<string, number>; did: Record<string, string[]> };
type World = { alerts: Alert[]; rest: Record<string, number>; records: SkyView["records"]; at: number };

const now = () => Date.now();
const MIN = 60_000, H = 3600_000, DAY = 24 * H;
const LOOKS = 16, CHASES = 2, DESK = 0.35;
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const by = <T>(l: readonly T[], k: string): T => l[hash(k) % l.length]!;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const has = <K extends string>(o: Partial<Record<K, unknown>>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);
const dev = () => process.env.AETHER_DEV === "1";
const wet = (a: Air) => a.rain > 0;
const DOW = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

export function installSky(game: Game, w: { crowd: ReturnType<typeof installCrowd>; orgs: ReturnType<typeof installOrgs>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; scars: ReturnType<typeof installScars> }) {
  const people = w.crowd.api;
  const mine = new Map<string, Me>();
  const dirty = new Set<string>();
  const world: World = { alerts: [], rest: {}, records: {}, at: 0, ...(game.store.get<Partial<World>>("sky", "world") ?? {}) };
  let worldDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `me:${k}`, n); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`me:${k}`] ?? 0; if (n > c) game.bump(a, `me:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };

  const blank = (): Me => ({
    open: false, tools: { barometro: { bad: null, seen: now() }, termometro: { bad: null, seen: now() } }, probe: null, fresh: 0, day: { d: 0, hands: 0, chases: 0, looks: [] }, look: null, clouds: {}, sights: {}, slot: 0, offers: [], jobs: [], rep: 20, days: [], streak: 0,
    storms: { h: 0, l: [] }, chase: null, from: null, best: 0, saying: { d: 0, said: null }, log: [], book: {}, past: [],
  });
  function meOf(a: AgentDoc): Me {
    let m = mine.get(a.id);
    if (!m) mine.set(a.id, (m = { ...blank(), ...(game.store.get<Partial<Me>>("sky", a.id) ?? {}) }));
    return m;
  }
  const home = (a: AgentDoc) => w.shops.home(a);
  const here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? home(a);
  const today = (a: AgentDoc) => localDay(home(a).x, now());
  const truth = (t: Town, ms: number) => airAt(placeOf(t), ms);
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const localText = (t: Town, ms: number) => { const d = localDay(t.x, ms) - localDay(t.x, now()), h = Math.floor(localTime(t.x, ms) + 0.02); return `${d === 0 ? "oggi" : d === 1 ? "domani" : DOW[(((localDay(t.x, ms) + 4) % 7) + 7) % 7]} alle ${String(h % 24).padStart(2, "0")}`; };

  // ---------------------------------------------------------------- la stazione
  const skillOf = (m: Me) => { const q = TOOL_IDS.reduce((n, k) => n + (m.tools[k] && !m.tools[k]!.bad ? TOOLS[k].q : 0), 0); return clamp((q / 100) * 0.8 + (m.fresh > now() ? 0.15 : 0), 0.05, 0.95); };
  /** Che cosa è successo agli strumenti da quando qualcuno li ha guardati: lo decide il tempo che ha fatto davvero. */
  function wear(a: AgentDoc, m: Me) {
    const t = home(a), h1 = Math.floor(now() / H);
    for (const k of TOOL_IDS) {
      const q = m.tools[k];
      if (!q) continue;
      const from = Math.max(Math.floor(q.seen / H) + 1, h1 - 96);
      if (from > h1) continue;
      q.seen = now(), dirty.add(a.id);
      if (q.bad) continue;
      for (let h = from; h <= h1 && !q.bad; h += 1) {
        const x = truth(t, h * H), z = roll(`guai:${a.id}:${k}:${h}`), out = k !== "barometro" && k !== "sismo" && k !== "magnete", month = new Date(h * H).getUTCMonth(), fall = t.lat >= 0 ? month >= 8 && month <= 10 : month >= 2 && month <= 4, spring = t.lat >= 0 ? month >= 2 && month <= 4 : month >= 8 && month <= 10;
        q.bad = x.charge > 0.75 && z < 0.02 ? "bruciato" : !out ? (z < 0.0012 ? "ragnatela" : null)
          : (x.w === "neve" || (x.t < -1 && x.hum > 0.75)) && z < 0.04 ? "ghiaccio" : x.wind > 52 && z < 0.06 ? "storto" : fall && x.wind > 22 && z < 0.02 ? "foglie" : x.wind > 34 && x.hum < 0.5 && z < 0.03 ? "polvere" : spring && z < 0.0022 ? "nido" : x.wind > 36 && x.hum > 0.7 && z < 0.02 ? "sale" : x.w === "nebbia" && z < 0.02 ? "ragnatela" : null;
      }
      if (q.bad) stat(a, "broke");
    }
  }
  const READ: Record<ToolId, (a: Air, ms: number, t: Town) => [string, string]> = {
    barometro: (a) => [`${Math.round(a.p)} hPa`, a.dp <= -2 ? "scende in fretta" : a.dp < -0.6 ? "scende" : a.dp >= 2 ? "sale in fretta" : a.dp > 0.6 ? "sale" : "fermo"],
    termometro: (a) => [`${a.t.toFixed(1).replace(".", ",")}°`, `se ne sentono ${feelsLike(a)}`],
    igrometro: (a) => [`${Math.round(a.hum * 100)}%`, a.hum > 0.85 ? "l'aria si beve" : a.hum < 0.35 ? "aria secca" : "aria normale"],
    banderuola: (a) => [roseOf(a.dir), `${a.dir}°`],
    anemometro: (a) => [`${a.wind} km/h`, ["calma", "una brezza", "vento teso", "vento forte"][windBand(a.wind)]!],
    pluviometro: (a) => [a.rain ? `${String(a.rain).replace(".", ",")} mm/h` : "asciutto", a.w === "neve" ? "neve, sciolta" : a.rain > 10 ? "ribalta senza sosta" : a.rain ? "uno scatto ogni tanto" : "nemmeno una goccia"],
    eliografo: (_a, ms, t) => { const d = localDay(t.x, ms), n = Array.from({ length: 24 }, (_, h) => atLocal(t.x, d, h)).filter((x) => x <= ms && sunAt(t.lat, placeOf(t).lon, x) > 3 && truth(t, x).cloud < 0.45).length; return [n === 1 ? "un'ora di sole" : `${n} ore di sole`, "da stamattina"]; },
    fulmini: (a) => [a.charge > 0 ? `${Math.round(a.charge * a.charge * 46)} al minuto` : "silenzio", a.charge > 0.7 ? "vicini" : a.charge ? "lontani" : "il campanello dorme"],
    occhio: (a) => [`${Math.round(a.cloud * 8)}/8`, "di cielo coperto"],
    satellite: (_a, ms, t) => { const c = cellsAt(ms).filter((x) => x.low).map((x) => ({ x, d: Math.hypot(((x.lon - placeOf(t).lon + 540) % 360) - 180, x.lat - t.lat) })).sort((p, q) => p.d - q.d)[0]!; return [c.x.name ? `«${c.x.name}»` : "una bassa", `a ${Math.round(c.d * 95)} km, ${Math.round(1013 + c.x.d)} hPa`]; },
    magnete: (_a, ms) => { const k = kpAt(ms); return [`Kp ${String(k).replace(".", ",")}`, k >= 6 ? "tempesta magnetica" : k >= 4 ? "l'ago trema" : "ago fermo"]; },
    sismo: (_a, ms) => { const n = TOWNS.filter((x) => truth(x, ms).charge > 0.6).length; return [n === 1 ? "un temporale" : `${n} temporali`, "nel mondo, in questo momento"]; },
  };

  // ---------------------------------------------------------------- la carta
  const frames = new Map<string, Frame>();
  /** La carta fra h ore (o h ore fa), vista dall'Ufficio o da chi ha la bravura `skill`. */
  function frame(h: number, skill: number, who: string): Frame {
    const base = Math.floor(now() / H), q = h <= 0 ? 0 : Math.round(skill * 20) / 20, key = h <= 0 ? `v:${base + h}` : `${who}:${q}:${base}:${h}`;
    let f = frames.get(key);
    if (f) return f;
    const ms = (base + h) * H, run = Math.floor(base / 6) * 6 * H;
    const cells = h <= 0 ? cellsAt(ms) : guessCells(run, ms, q, who), before = h <= 0 ? null : guessCells(run, ms - 3 * H, q, who);
    f = {
      h, cells, kp: kpAt(ms),
      towns: TOWNS.map((t) => { const a = before ? airFrom(cells, before, placeOf(t), ms) : truth(t, ms); return [t.city, a.w, Math.round(a.t), a.wind, a.dir, a.rain, riskOf(a).level]; }),
    };
    if (frames.size > 600) frames.clear();
    frames.set(key, f);
    return f;
  }
  function guessAir(t: Town, ms: number, skill: number, who: string): Air {
    if (ms <= now()) return truth(t, ms);
    const run = Math.floor(now() / (6 * H)) * 6 * H, q = Math.round(skill * 20) / 20;
    return airFrom(guessCells(run, ms, q, who), guessCells(run, ms - 3 * H, q, who), placeOf(t), ms);
  }

  // ---------------------------------------------------------------- guardare su
  function ctxOf(t: Town, ms: number): SkyCtx {
    const p = placeOf(t);
    return { a: ms - now() < H && now() - ms < H ? people.airNow(t) : truth(t, ms), past: truth(t, ms - 2 * H), next: truth(t, ms + 2 * H), h: localTime(t.x, ms), lat: t.lat, sun: sunAt(t.lat, p.lon, ms), moon: moonAt(ms), kp: kpAt(ms), sea: t.lat >= 0 ? 1 : -1, summer: Math.cos((((ms / DAY + 173) % 365.25) / 365.25) * 2 * Math.PI) };
  }
  function cloudOf(c: SkyCtx, z: number): CloudId {
    const a = c.a, l: CloudId[] = a.w === "temporale" ? (z < 0.2 ? ["rotore"] : z < 0.34 ? ["mammelle"] : ["incudine"]) : a.w === "pioggia" || a.w === "neve" ? (z < 0.2 ? ["stratocumuli"] : ["nembostrati"]) : a.w === "nebbia" ? ["strati"] : a.w === "vento" ? (z < 0.5 ? ["lenticolari"] : ["stratocumuli", "cirri"])
      : a.cloud > 0.5 ? ["altostrati", "stratocumuli", "strati", "altocumuli"] : a.cloud > 0.35 ? (c.past.w === "temporale" ? ["mammelle"] : ["altocumuli", "pecorelle", "velo", "torri", "stratocumuli"]) : a.cloud > 0.16 ? (c.sun > 8 && a.t > 12 ? ["cumuli", "torri", "cumuli", "altocumuli"] : ["cirri", "pecorelle", "velo", "scie"]) : z < 0.45 ? ["limpido"] : ["scie", "cirri", "cumuli"];
    return l[Math.floor(z * 977) % l.length]!;
  }
  function lookUp(a: AgentDoc, m: Me): Look | string {
    const t = here(a), key = `${t.city}:${Math.floor(now() / H)}`;
    if (w.travel.cityNow(a) === null) return "da un finestrino il cielo passa troppo in fretta";
    if (m.look?.key === key) return m.look;
    if (m.day.looks.length >= LOOKS) return "ti fa male il collo: per oggi il cielo può bastare";
    const c = ctxOf(t, now()), seed = hash(`${a.id}:${key}`), z = (seed % 1000) / 1000, real = cloudOf(c, z);
    const near = CLOUD_IDS.filter((k) => k !== real).sort((p, q) => Number(CLOUDS[q].h === CLOUDS[real].h) - Number(CLOUDS[p].h === CLOUDS[real].h) || hash(`${seed}:${p}`) - hash(`${seed}:${q}`)).slice(0, 5).sort((p, q) => hash(`${q}:${seed}`) - hash(`${p}:${seed}`)).slice(0, 3);
    // il più raro ha la precedenza, e la fortuna aumenta un poco per quello che non hai mai visto
    const l = SIGHT_IDS.filter((k) => sightOf(k).ok(c) && roll(`${seed}:${k}`) < sightOf(k).p * (m.sights[k] ? 0.8 : 1.35)).sort((p, q) => sightOf(q).rare - sightOf(p).rare), sight = l[0] ?? null;
    m.look = { key, city: t.city, hour: c.h, sun: Math.round(c.sun * 10) / 10, moon: c.moon, sky: c.a.w, cloud: null, real, opts: [real, ...near].sort((p, q) => hash(`${p}${seed}o`) - hash(`${q}${seed}o`)), right: null, sight, sights: sight, spot: sight ? (sightOf(sight).low ? 3 + (hash(`${seed}:dove`) % 3) : hash(`${seed}:dove`) % ZONES) : 0, seen: false, seed: seed % 99991, kp: c.kp, lat: t.lat, wind: c.a.wind };
    m.day.looks.push(key), stat(a, "look");
    return m.look;
  }
  /** A chi guarda non si dice il nome della nuvola; che c'è qualcosa in cielo, il disegno lo mostra. */
  const lookView = (l: Me["look"]): Look | null => { if (!l) return null; const { real, sights: _s, ...x } = l; return { ...x, cloud: real }; };

  // ---------------------------------------------------------------- chi chiede una previsione
  function answerOf(t: Town, x: Pick<ClientRow, "ask" | "at" | "hours">): { yes: boolean; t: number; w: Weather } {
    const l = Array.from({ length: Math.max(1, x.hours) }, (_, i) => truth(t, x.at + i * H)), y = ASKS[x.ask].yes;
    return { yes: y ? l.some(y) : false, t: l[0]!.t, w: l[0]!.w };
  }
  function restock(a: AgentDoc, m: Me) {
    const slot = Math.floor(now() / (6 * H));
    if (m.slot === slot) { m.offers = m.offers.filter((o) => o.until > now()); return; }
    m.slot = slot, dirty.add(a.id);
    const out: Me["offers"] = [], used = new Set(m.jobs.filter((j) => !j.done).map((j) => j.client));
    for (let i = 0; i < 5; i += 1) {
      const k = `${a.id}:${slot}:${i}`, c = by(CLIENTS.filter((x) => !used.has(x.id)), `cli:${k}`), z = roll(`dove:${k}`), asks = Object.keys(c.asks) as AskKind[];
      used.add(c.id);
      const at = Math.ceil((now() + (3 + Math.floor(roll(`quando:${k}`) * (i < 2 ? 9 : 42))) * H) / H) * H;
      // una domanda vale la pena se in quella città la risposta non è ovvia: si guarda la giornata prima e quella dopo
      const towns = [z < 0.4 ? home(a) : z < 0.6 ? here(a) : by(TOWNS, `cit:${k}`), ...Array.from({ length: 14 }, (_, q) => by(TOWNS, `cit${q}:${k}`))];
      let t = towns[0]!, ask = by(asks, `ask:${k}`);
      for (const [q, x] of towns.entries()) {
        const s = asks[(hash(k) + q) % asks.length]!, y = ASKS[s].yes;
        if (y) { const l = Array.from({ length: 17 }, (_, n) => y(truth(x, at + (n - 8) * 4 * H))), n = l.filter(Boolean).length; if (n < 2 || n > 15) continue; }
        t = x, ask = s; break;
      }
      const here2 = RESIDENTS.filter((r) => people.townOf(r).city === t.city), fit = here2.filter((r) => c.trades?.includes(people.tradeOf(r).id)), r = by(fit.length ? fit : here2.length ? here2 : RESIDENTS, `chi:${k}`), far = (at - now()) / H;
      out.push({ client: c.id, id: `${slot}.${i}`, who: c.who, pid: r.id, person: r.name, sex: r.sex, city: t.city, ask, text: c.asks[ask]!.replaceAll("{c}", t.city), at, hours: ASKS[ask].yes ? 3 : 1, local: localText(t, at), pay: Math.round((c.pay * (0.75 + Math.min(1, far / 40) * 0.7) * (0.8 + m.rep / 125)) / 5) * 5, until: Math.min(at - 1.5 * H, (slot + 1) * 6 * H + 2 * H) });
    }
    m.offers = out;
  }
  const deskGuess = (t: Town, ms: number): Guess => { const x = guessAir(t, ms, DESK, "ufficio"); return { w: x.w, t: Math.round(x.t), wind: windBand(x.wind) }; };
  /** Le città su cui si può fare la previsione di domani. */
  function dayTowns(a: AgentDoc): Town[] {
    const d = today(a), l = [home(a), here(a), by(TOWNS, `cdg:${d}`), by(TOWNS, `cdg2:${d}`)];
    return l.filter((t, i) => l.findIndex((x) => x.city === t.city) === i).slice(0, 3);
  }
  const noonOf = (t: Town) => Math.ceil(atLocal(t.x, localDay(t.x, now()) + 1, 12) / H) * H;
  function settle(a: AgentDoc, m: Me, loud = true) {
    for (const j of m.jobs) {
      if (j.done || now() < j.at + j.hours * H) continue;
      const t = townByName.get(j.city)!, r = answerOf(t, j), how = ASKS[j.ask].how, c = clientById.get(j.client)!;
      const score = how === "sicurezza" ? confScore(Number(j.said), r.yes) : how === "gradi" ? degScore(Number(j.said), r.t) : skyScore(j.said as Weather, r.w), right = how === "sicurezza" ? (r.yes ? Number(j.said) > 50 : Number(j.said) < 50) : score >= 0.5, pay = Math.round((j.pay * score) / 5) * 5;
      j.done = { right, score: Math.round(score * 100), pay, was: how === "gradi" ? `${r.t.toFixed(1).replace(".", ",")}°` : how === "cielo" ? r.w : r.yes ? "sì" : "no", says: by(right ? c.good : c.bad, j.id).replaceAll("{c}", j.city) };
      if (pay) cash(a, pay);
      m.rep = clamp(m.rep + (right ? 2 + Math.round(score * 3) : score > 0.3 ? -1 : -5), 0, 100);
      stat(a, "job"), count(m, "job"), stat(a, `ask:${j.ask}`);
      if (right) { stat(a, "right"), count(m, "right"), a.xp += 14; if (a.counters[`me:cli:${j.client}`] === undefined) stat(a, `cli:${j.client}`); people.meet(a, j.pid, 4); if (score >= 0.98) stat(a, "sure"); m.streak += 1, peak(a, "row", m.streak); } else m.streak = 0;
      peak(a, "rep", m.rep);
      if (loud) game.out.toast(a.id, `${j.who}, ${j.city}: ${right ? "avevi ragione" : "avevi torto"}${pay ? `, +${fmtCr(pay)}` : ""}`, right ? "ok" : "warn");
      dirty.add(a.id);
    }
    m.jobs = m.jobs.filter((j) => !j.done || now() - j.at < 3 * DAY).slice(-24);
    for (const b of m.days) {
      if (b.done || now() < b.at) continue;
      const x = truth(townByName.get(b.city)!, b.at), mineS = dayScore(b.mine, x), deskS = dayScore(b.desk, x), win = mineS > deskS, pay = Math.round(mineS * 0.7) + (win ? 40 : 0);
      b.done = { was: { w: x.w, t: Math.round(x.t), wind: windBand(x.wind) }, mine: mineS, desk: deskS };
      cash(a, pay), (a.xp += 10), stat(a, "day"), count(m, "day"), count(m, "daySum", mineS), count(m, "deskSum", deskS);
      if (win) stat(a, "beat"), count(m, "beat"), (m.rep = clamp(m.rep + 3, 0, 100));
      if (mineS >= 95) stat(a, "perfect");
      m.log = [...m.log, { at: b.at, city: b.city, mine: mineS, desk: deskS }].slice(-60);
      if (loud) game.out.toast(a.id, `Previsione per ${b.city}: ${mineS} punti su 100, l'Ufficio ${deskS}. +${fmtCr(pay)}`, win ? "ok" : "info");
      dirty.add(a.id);
    }
    m.days = m.days.filter((b) => !b.done || now() - b.at < 4 * DAY).slice(-12);
    const p = m.probe;
    if (p && !p.told && now() >= p.down) { p.told = true, dirty.add(a.id); if (loud) game.out.toast(a.id, `La sonda è scesa a ${p.city}: qualcuno l'ha trovata`, "info"); }
  }

  // ---------------------------------------------------------------- la caccia
  function stormsFor(a: AgentDoc, m: Me): StormRow[] {
    const h = Math.floor(now() / (2 * H)), t = here(a);
    if (m.storms.h === h && m.storms.l.length) return m.storms.l;
    const cells = cellsAt(now());
    const l = TOWNS.map((x) => ({ x, a: truth(x, now()), km: kmOf(t, x) })).filter((q) => (q.a.charge > 0.55 || q.a.wind > 62) && q.km < 7500).sort((p, q) => q.a.charge + q.a.wind / 160 - p.km / 6000 - (p.a.charge + p.a.wind / 160 - q.km / 6000)).slice(0, 4)
      .map(({ x, a: q, km }): StormRow => ({ id: `${h}:${x.city}`, city: x.city, name: cells.filter((c) => c.name && Math.hypot(c.lat - x.lat, ((c.lon - placeOf(x).lon + 540) % 360) - 180) < c.r).map((c) => c.name)[0] ?? null, w: q.w, wind: q.wind, charge: Math.round(q.charge * 100), cost: Math.round((km / 40) / 5) * 5, km: Math.round(km), tape: false }));
    const old = by(TOWNS.filter((x) => Math.abs(x.lat) > 20), `nastro:${a.id}:${h}`);
    m.storms = { h, l: [...l, { id: `${h}:nastro`, city: old.city, name: null, w: "temporale", wind: 40 + (hash(`n${h}`) % 40), charge: 70, cost: 0, km: 0, tape: true }] }, dirty.add(a.id);
    return m.storms.l;
  }
  const tapeKey = (s: StormRow) => `cielo:${s.id}`;
  /** Un nastro già visto: si rivede per allenarsi, ma non paga e non conta. */
  const rerun = (a: AgentDoc, s: StormRow | null) => Boolean(s?.tape && game.given(a, tapeKey(s)));
  function endChase(a: AgentDoc, m: Me): { says: string; gains: string[]; bad: boolean } {
    const c = m.chase!, f = m.from!, s = chaseScore(c), k = c.over === "fermo" ? "fermo" : s.pts >= 65 ? "alto" : s.pts >= 30 ? "medio" : "basso";
    if (f.tape && !game.once(a, tapeKey(f), 3 * H)) return { says: pick(CH_END[k]), gains: [`${s.pts} punti`, "nastro già visto: solo allenamento"], bad: k === "fermo" };
    const cr = Math.round((s.pts * (f.tape ? 1.2 : 2.6 + f.charge / 100)) / 5) * 5, gains = [`${s.pts} punti`];
    if (cr) gains.push(cash(a, cr));
    gains.push(xp(a, 8 + Math.round(s.pts / 4)));
    stat(a, "chase"), count(m, "chase"), stat(a, "probe", c.put.filter((p) => p.hit).length), stat(a, "shot", c.shots.filter((x) => x.pts >= 13).length);
    if (s.pts >= 70) stat(a, "chase70");
    if (c.put.filter((p) => p.hit).length >= 2) stat(a, "both");
    if (s.pts >= 45 && !c.dents) stat(a, "dry");
    if (!f.tape) stat(a, `storm:${f.city}`);
    if (f.name) stat(a, `named:${f.name}`);
    if (!f.tape && s.sonde) m.fresh = Math.max(m.fresh, now() + 6 * H), gains.push("previsioni più precise per sei ore");
    peak(a, "chasetop", s.pts), (m.best = Math.max(m.best, s.pts));
    return { says: pick(CH_END[k]), gains, bad: k === "fermo" };
  }

  // ---------------------------------------------------------------- le allerte, che riguardano tutti
  function scan(force = false) {
    const t0 = now();
    if (!force && t0 - world.at < 10 * MIN) return;
    world.at = t0, worldDirty = true;
    for (const [c, u] of Object.entries(world.rest)) if (u < t0) delete world.rest[c];
    const cells = cellsAt(t0);
    for (const t of TOWNS) {
      const x = people.airNow(t), r = riskOf(x), al = world.alerts.find((q) => q.city === t.city);
      const v: Record<RecId, number> = { caldo: x.t, freddo: x.t, vento: x.wind, pioggia: x.rain, bassa: x.p, alta: x.p };
      for (const k of REC_IDS) { const o = world.records[k]; if (!o || (RECS[k].up ? v[k] > o.v : v[k] < o.v)) world.records[k] = { v: v[k], city: t.city, at: t0 }; }
      if (al) {
        if (r.level > al.level && r.kind === al.kind) al.level = r.level;
        al.low = r.level >= 1 ? 0 : al.low || t0;
        // anche gli abitanti si danno da fare, senza aspettare nessuno
        if (al.help < goalOf(al.level) && Math.random() < 0.04) (al.help += 1), (al.folk += 1);
        if (al.low && t0 - al.low > 40 * MIN) close(al);
      } else if (r.level >= 2 && world.alerts.length < 6 && !world.rest[t.city]) open(t, r, cells.filter((c) => c.name && Math.hypot(c.lat - t.lat, ((c.lon - placeOf(t).lon + 540) % 360) - 180) < c.r)[0]?.name ?? null);
    }
  }
  function open(t: Town, r: Risk, name: string | null): Alert {
    const al: Alert = { id: `${t.city}:${Math.floor(now() / MIN)}`, city: t.city, kind: r.kind, level: r.level, name, from: now(), low: 0, help: 0, folk: 0, by: {}, did: {} };
    world.alerts.push(al), (worldDirty = true);
    w.orgs.news("meteo", `${pick(ALERT_ON[r.kind]).replaceAll("{c}", t.city)}${name ? `. La tempesta si chiama ${name}` : ""}.`, null);
    return al;
  }
  function close(al: Alert) {
    world.alerts = world.alerts.filter((x) => x !== al), (world.rest[al.city] = now() + 10 * H), (worldDirty = true);
    const ok = al.help >= goalOf(al.level), hard = al.level >= 3;
    if (!ok && hard) w.scars.dim(al.city, 5);
    if (ok || hard) w.orgs.news("meteo", `${pick(ok ? ALERT_OK : ALERT_KO).replaceAll("{c}", al.city)}.`, null);
    for (const [id, n] of Object.entries(al.by)) {
      const a = game.agents.get(id);
      if (!a || !n) continue;
      const m = meOf(a);
      m.past = [{ city: al.city, kind: al.kind, level: al.level, at: now(), ok, mine: n }, ...m.past].slice(0, 20), dirty.add(id);
      if (!ok) { game.out.toast(id, `${al.city}: non è bastato. Però c'eri`, "info"); continue; }
      const cr = 50 * al.level + n * 22;
      cash(a, cr), game.addFame(a, al.level), (a.ethics = clamp(a.ethics + 1, -100, 100)), (a.xp += 12 + n * 3), stat(a, "saved");
      if (hard) stat(a, "savedred");
      game.out.toast(id, `${al.city} ha retto, anche grazie a te: +${fmtCr(cr)}`, "ok"), game.touch("agent", id), game.dirty.add(id);
    }
  }
  const deedsFor = (a: AgentDoc, al: Alert) => { const l = DEEDS.filter((d) => d.kinds.includes(al.kind) && (!d.side || d.side === a.faction)), z = (d: { id: string }) => hash(`${al.id}:${d.id}`); return [...l.filter((d) => !d.greedy).sort((p, q) => z(p) - z(q)).slice(0, 5), ...l.filter((d) => d.greedy).sort((p, q) => z(p) - z(q)).slice(0, 1)]; };
  const alertRow = (a: AgentDoc, m: Me, al: Alert): AlertRow => ({
    id: al.id, city: al.city, kind: al.kind, level: al.level, name: al.name, from: al.from, help: al.help, goal: goalOf(al.level), mine: al.by[a.id] ?? 0, folk: al.folk,
    deeds: deedsFor(a, al).map(({ id, label, pts, cost, greedy, here: h }) => ({ id, label, pts, cost, greedy, why: al.did[a.id]?.includes(id) ? "fatto" : h && here(a).city !== al.city ? `bisogna essere a ${al.city}` : m.day.hands >= HANDS ? "per oggi hai dato tutto" : a.credits < cost ? `servono ${fmtCr(cost)}` : null })),
  });

  // ---------------------------------------------------------------- i proverbi, alla prova dei fatti
  const said = new Map<string, { pc: number; n: number }>();
  function proof(id: string, t: Town, d1: number): { pc: number; n: number } {
    const key = `${id}:${t.city}:${d1}`;
    let r = said.get(key);
    if (r) return r;
    const at = (d: number, h: number) => truth(t, atLocal(t.x, d, h)), dow = (d: number) => (((d + 4) % 7) + 7) % 7, rains = (d: number, h: number, n: number) => { for (let i = 1; i <= n; i += 2) if (wet(at(d, h + i))) return true; return false; };
    const F: Record<string, (d: number) => boolean | null> = {
      rosso: (d) => { const x = at(d, 19); return x.cloud > 0.1 && x.cloud < 0.42 && !x.rain ? !wet(at(d + 1, 12)) : null; }, pecorelle: (d) => { const x = at(d, 15); return x.cloud > 0.3 && x.cloud < 0.6 && !x.rain ? rains(d, 15, 24) : null; }, nebbia: (d) => (at(d, 7).w === "nebbia" ? !wet(at(d, 15)) : null),
      barometro: (d) => (at(d, 12).dp < -1.6 ? rains(d, 12, 12) : null), tuono: (d) => (at(d, 12).w === "temporale" ? wet(at(d, 18)) : null), stellato: (d) => (at(d, 23).cloud < 0.25 ? at(d + 1, 7).t < at(d, 7).t : null), sereno: (d) => (wet(at(d, 12)) ? [15, 19, 23, 31, 35].some((h) => at(d, h).w === "sereno") : null),
      tramontana: (d) => { const x = at(d, 12); return x.wind > 14 && (x.dir > 315 || x.dir < 45) ? at(d + 1, 12).t < x.t : null; }, caldo: (d) => (at(d, 14).t - at(d - 1, 14).t > 3 ? rains(d, 14, 24) : null), sabato: (d) => (dow(d) === 6 ? rains(d, 0, 23) : null), furgone: (d) => (dow(d) === 2 ? rains(d + 1, 0, 23) : null),
      alta: (d) => (at(d, 9).p > 1020 ? !rains(d, 9, 12) : null), treventi: (d) => (at(d, 12).wind > 34 ? rains(d, 24, 48) : null), lunedi: (d) => (dow(d) === 0 ? at(d, 12).cloud > 0.45 || wet(at(d, 12)) : null), mattino: (d) => at(d, 8).w === at(d, 20).w, luna: (d) => { const p = moonAt(atLocal(t.x, d, 12)); return Math.abs(p - 0.5) < 0.05 ? !rains(d, 0, 23) : null; },
    };
    let n = 0, y = 0;
    for (let i = 3; i <= 183; i += 1) { const v = F[id]!(d1 - i); if (v !== null) (n += 1), (y += v ? 1 : 0); }
    said.size > 400 && said.clear();
    said.set(key, (r = { n, pc: n ? Math.round((100 * y) / n) : 0 }));
    return r;
  }
  /** Il proverbio di oggi: solo quelli che nella propria città si possono misurare. */
  function sayingOf(a: AgentDoc) { const d = today(a), t = home(a), l = SAYINGS.map((_, i) => SAYINGS[(d * 7 + i) % SAYINGS.length]!); return l.find((s) => proof(s.id, t, d).n >= 5) ?? l[0]!; }

  for (const a of game.recent()) game.warm.push(() => void sayingOf(a));

  // ---------------------------------------------------------------- quello che si vede
  function turn(a: AgentDoc, m: Me) { const d = today(a); if (m.day.d !== d) (m.day = { d, hands: 0, chases: 0, looks: [] }), dirty.add(a.id); if (m.saying.d !== d) m.saying = { d, said: null }; }
  function view(a: AgentDoc): SkyView {
    const m = meOf(a);
    turn(a, m), wear(a, m), settle(a, m), restock(a, m);
    const t = here(a), hm = home(a), n = now(), x = people.airNow(t), hx = people.airNow(hm), sk = skillOf(m), sy = sayingOf(a), pr = m.saying.said === null ? null : proof(sy.id, hm, m.saying.d);
    const p = m.probe, up = p ? n < p.down : false;
    return {
      now: n, city: t.city, hour: people.hourAt(t.x), air: x, feels: feelsLike(x), risk: riskOf(x), sun: sunAt(t.lat, placeOf(t).lon, n), moon: moonAt(n), kp: kpAt(n), lat: t.lat, roof: { city: hm.city, hour: people.hourAt(hm.x), air: hx, sun: sunAt(hm.lat, placeOf(hm).lon, n) }, credits: a.credits, open: m.open,
      tools: TOOL_IDS.filter((k) => m.tools[k]).map((k) => { const bad = m.tools[k]!.bad, [reads, sub] = bad ? ["—", TROUBLES[bad].label] : READ[k](hx, n, hm); return { id: k, reads, sub, bad }; }), skill: Math.round(sk * 100), desk: Math.round(DESK * 100),
      probe: p ? { up, at: p.down, km: p.km, city: p.city, who: up ? null : residentById.get(p.pid)!.name, pid: up ? null : p.pid, back: false } : null, freshUntil: m.fresh,
      look: m.look?.key === `${t.city}:${Math.floor(n / H)}` ? lookView(m.look) : null, looks: LOOKS - m.day.looks.length, clouds: m.clouds, sights: m.sights,
      offers: m.offers.map(({ client: _c, ...o }) => o), jobs: [...m.jobs].reverse().map(({ client: _c, said: _s, ...j }) => j), rep: m.rep,
      days: [...dayTowns(a).filter((c) => !m.days.some((b) => b.city === c.city && b.at === noonOf(c))).map((c): DayRow => ({ city: c.city, at: noonOf(c), local: localText(c, noonOf(c)), mine: null, desk: deskGuess(c, noonOf(c)), done: null })), ...[...m.days].reverse().map((b): DayRow => ({ city: b.city, at: b.at, local: localText(townByName.get(b.city)!, b.at), mine: b.mine, desk: b.desk, done: b.done }))], streak: m.streak,
      storms: stormsFor(a, m).map((s) => (rerun(a, s) ? { ...s, seen: true } : s)), chase: m.chase, chaseFrom: m.from, chasesLeft: CHASES - m.day.chases, best: m.best,
      alerts: [...world.alerts].sort((p2, q) => q.level - p2.level || q.from - p2.from).map((al) => alertRow(a, m, al)), past: m.past, hands: HANDS - m.day.hands,
      forecast: Array.from({ length: 13 }, (_, i) => { const q = i ? guessAir(t, (Math.floor(n / H) + i * 6) * H, sk, a.id) : x; return { h: i * 6, w: q.w, t: Math.round(q.t), rain: q.rain, wind: q.wind }; }),
      saying: { d: m.saying.d, id: sy.id, text: sy.text, asks: sy.asks, said: m.saying.said, was: pr ? bandOf(pr.pc) : null, pc: pr?.pc ?? null, n: pr?.n ?? null }, records: world.records, log: m.log, book: m.book,
    };
  }
  function series(t: Town, days: number): Series {
    const step = days > 7 ? 6 : 3, n = Math.round((days * 24) / step), from = (Math.floor(now() / H) - n * step) * H;
    return { city: t.city, from, step, rows: Array.from({ length: n + 1 }, (_, i) => { const x = truth(t, from + i * step * H); return { w: x.w, t: x.t, p: x.p, rain: x.rain, wind: x.wind }; }) };
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error });
    const m = meOf(a);
    if (p.dev && dev()) return devAct(a, m, p);
    turn(a, m);
    const say = (says: string, gains: string[] = [], bad = false): R => (dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id), { ok: true, data: { says, gains, bad, view: view(a) } satisfies SkyReply });
    switch (p.cmd) {
      case "view": if (p.open) { stat(a, "open"); if (!m.open) m.open = true; } return say("");
      case "map": return { ok: true, data: { cells: cellsAt(now()), kp: kpAt(now()), towns: TOWNS.map((t) => { const x = people.airNow(t); return { city: t.city, x: t.x, y: t.y, w: x.w, t: Math.round(x.t), level: riskOf(x).level }; }) } satisfies MapSky };
      case "frames": {
        const own = p.who === "tua", sk = own ? skillOf(m) : DESK;
        stat(a, "chart");
        return { ok: true, data: Array.from({ length: 17 }, (_, i) => frame(-24 + i * 6, sk, own ? a.id : "ufficio")) };
      }
      case "series": { const t = townByName.get(String(p.city)); if (!t) return no("quella città non è sulla carta"); if (a.counters[`me:city:${t.city}`] === undefined) stat(a, `city:${t.city}`); return { ok: true, data: series(t, p.days === 30 ? 30 : 7) }; }
      case "table": { const t = townByName.get(String(p.city)); if (!t) return no("quella città non è sulla carta"); const sk = skillOf(m); return { ok: true, data: Array.from({ length: 24 }, (_, i) => { const ms = (Math.floor(now() / H) + (i + 1) * 3) * H, q = guessAir(t, ms, sk, a.id), d = guessAir(t, ms, DESK, "ufficio"); return { at: ms, local: localText(t, ms), mine: { w: q.w, t: Math.round(q.t), wind: q.wind, rain: q.rain }, desk: { w: d.w, t: Math.round(d.t), wind: d.wind, rain: d.rain } }; }) }; }
      // ------ il tetto
      case "buy": {
        if (!has(TOOLS, p.id)) return no("quello strumento non esiste");
        if (m.tools[p.id]) return no("ce l'hai già, sul tetto");
        const x = TOOLS[p.id];
        if (a.credits < x.cost) return no(`servono ${fmtCr(x.cost)}`);
        a.credits -= x.cost, (m.tools[p.id] = { bad: null, seen: now() }), stat(a, "tool"), peak(a, "tools", Object.keys(m.tools).length);
        return say(`${x.label}: montato, livellato, e salutato dai piccioni.`, [`−${fmtCr(x.cost)}`]);
      }
      case "fix": {
        const q = has(TOOLS, p.id) ? m.tools[p.id] : undefined;
        if (!q) return no("quello strumento non c'è");
        if (!q.bad) return no("funziona già");
        if (!has(REMEDIES, p.how)) return no("con che cosa?");
        const f = TROUBLES[q.bad], bad = q.bad;
        if (f.fix !== p.how) return stat(a, "clumsy"), say(FIX_NO[bad], [], true);
        if (a.credits < f.cost) return no(`servono ${fmtCr(f.cost)}`);
        a.credits -= f.cost, (q.bad = null), (q.seen = now()), stat(a, "fix"), stat(a, `trouble:${bad}`), count(m, "fix");
        return say(FIX_OK[bad], [...(f.cost ? [`−${fmtCr(f.cost)}`] : []), xp(a, 5)]);
      }
      case "launch": {
        const g = typeof p.gas === "number" && Object.hasOwn(GAS, p.gas) ? GAS[p.gas as 0] : undefined;
        if (!g) return no("quanto gas?");
        if (m.probe) return no("una sonda per volta: prima recupera l'altra");
        if (a.credits < PROBE_COST) return no(`servono ${fmtCr(PROBE_COST)}`);
        const t = home(a), x = people.airNow(t);
        if (x.wind > 60) return no("con questo vento il pallone non arriva nemmeno al parapetto");
        a.credits -= PROBE_COST;
        // il vento la porta: si cerca una città sottovento, lontana quanto basta
        const far = (900 + x.wind * 40) * g.far * (0.7 + Math.random() * 0.6), dir = ((x.dir + 180) * Math.PI) / 180, X = t.x + ((Math.sin(dir) * far) / 111 / Math.max(0.3, Math.cos((t.lat * Math.PI) / 180))) * (320 / 360), Y = t.y - (Math.cos(dir) * far) / 111;
        const c = [...TOWNS].sort((q, r) => Math.hypot(q.x - X, q.y - Y) - Math.hypot(r.x - X, r.y - Y))[0]!, l = RESIDENTS.filter((r) => people.townOf(r).city === c.city && !people.jailed(r)), r = pick(l.length ? l : RESIDENTS);
        const km = Math.round((g.km[0] + Math.random() * (g.km[1] - g.km[0])) * 10) / 10;
        m.probe = { up: now(), down: now() + (process.env.AETHER_FAST === "1" ? 300 : (1.5 + Math.random() * 2.5) * H), km, city: people.townOf(r).city, pid: r.id, told: false }, (m.fresh = Math.max(m.fresh, now()) + PROBE_H * H);
        stat(a, "launch"), peak(a, "high", Math.floor(km)), count(m, "launch");
        return say(pick(LAUNCH), [`−${fmtCr(PROBE_COST)}`, `scoppierà a ${String(km).replace(".", ",")} km`, `previsioni più precise per ${PROBE_H} ore`]);
      }
      case "recover": {
        const q = m.probe;
        if (!q || now() < q.down) return no("la sonda è ancora per aria");
        const there = here(a).city === q.city, r = residentById.get(q.pid)!, post = there ? 0 : 25;
        if (a.credits < post) return no(`per la spedizione servono ${fmtCr(post)}`);
        a.credits -= post, (m.probe = null), people.meet(a, r.id, there ? 12 : 6), stat(a, "back"); if (there) stat(a, "backself"); if (a.counters[`me:fell:${q.city}`] === undefined) stat(a, `fell:${q.city}`);
        return say(`${r.name}: ${pick(FOUND)}`, [post ? `−${fmtCr(post)} di spedizione` : "ripresa di persona", `${r.name}: ora vi conoscete`, xp(a, 12)]);
      }
      // ------ il cielo
      case "look": { const l = lookUp(a, m); return typeof l === "string" ? no(l) : say(""); }
      case "name": {
        const l = m.look;
        if (!l || l.right !== null) return no("prima guarda su");
        if (!has(CLOUDS, p.id) || !l.opts.includes(p.id)) return no("fra queste non c'è");
        l.right = p.id === l.real, stat(a, "cloudtry");
        if (!l.right) return say(pick(CLOUD_NO).replace("{x}", CLOUDS[l.real].label.toLowerCase()), [], true);
        const first = !m.clouds[l.real];
        m.clouds[l.real] = (m.clouds[l.real] ?? 0) + 1, stat(a, "cloud"), stat(a, `cloud:${l.real}`);
        return say(pick(CLOUD_OK), [cash(a, first ? 40 : 12), xp(a, first ? 12 : 4), ...(first ? ["una nuvola nuova nell'album"] : [])]);
      }
      case "spot": {
        const l = m.look, z = p.zone;
        if (!l || l.seen || !l.sights) return no("non c'è altro da vedere, adesso");
        if (typeof z !== "number" || !Number.isInteger(z) || z < 0 || z >= ZONES) return no("dove?");
        const s = sightOf(l.sights);
        if (!s.wide && z !== l.spot) return say("Lì c'è solo cielo. Guarda meglio.", [], true);
        l.seen = true;
        const first = !m.sights[l.sights], o = m.sights[l.sights];
        m.sights[l.sights] = { n: (o?.n ?? 0) + 1, at: o?.at ?? now(), city: o?.city ?? l.city }, stat(a, "sight"), stat(a, `sight:${l.sights}`);
        if (s.rare >= 3) stat(a, "rare"); if (s.rare === 4) stat(a, "unique");
        return say(`${s.label}. ${s.note}`, [cash(a, (first ? 50 : 15) * s.rare), xp(a, (first ? 10 : 4) * s.rare), ...(first ? ["un fenomeno nuovo nell'album"] : [])]);
      }
      // ------ le previsioni
      case "answer": {
        const o = m.offers.find((x) => x.id === p.id);
        if (!o || o.until < now()) return no("questa richiesta è scaduta");
        if (m.jobs.filter((j) => !j.done).length >= JOBS_MAX) return no(`${JOBS_MAX} risposte in sospeso bastano: aspetta che il cielo parli`);
        const how = ASKS[o.ask].how, v = p.v;
        if (how === "sicurezza" ? !(CONF as readonly unknown[]).includes(v) : how === "gradi" ? !(typeof v === "number" && Number.isInteger(v) && v >= -60 && v <= 60) : !has(HELLO, v)) return no("questa non è una risposta");
        m.offers = m.offers.filter((x) => x !== o);
        m.jobs.push({ ...o, said: v as number | Weather, ans: how === "sicurezza" ? `sì al ${v}%` : how === "gradi" ? `${v}°` : String(v), done: null });
        stat(a, "answer"), (m.rep = clamp(m.rep, 0, 100));
        return say(pick(LEAVE));
      }
      case "day": {
        const t = townByName.get(String(p.city)), v = p.w, g = p.t, k = p.wind;
        if (!t || !dayTowns(a).includes(t)) return no("per quella città oggi non si raccolgono previsioni");
        const at = noonOf(t);
        if (m.days.some((b) => b.city === t.city && b.at === at)) return no("la previsione per domani l'hai già data");
        if (!has(HELLO, v) || typeof g !== "number" || !Number.isInteger(g) || Math.abs(g) > 60 || typeof k !== "number" || !Number.isInteger(k) || k < 0 || k >= WINDS.length) return no("manca un pezzo: cielo, gradi, vento");
        m.days.push({ city: t.city, at, mine: { w: v, t: g, wind: k }, desk: deskGuess(t, at), done: null }), stat(a, "bet");
        return say(pick(DAY_SAY));
      }
      // ------ la caccia
      case "chase": {
        const s = stormsFor(a, m).find((x) => x.id === p.id);
        if (m.chase && !m.chase.over) return no("sei già in mezzo a un campo, col vento che monta");
        if (!s) return no("quel temporale se n'è andato");
        if (!s.tape && m.day.chases >= CHASES) return no("due cacce al giorno bastano: le gomme ringraziano");
        if (!s.tape && w.travel.cityNow(a) === null) return no("non da qui: sei in viaggio");
        if (a.credits < s.cost) return no(`per la benzina servono ${fmtCr(s.cost)}`);
        a.credits -= s.cost, (m.chase = newChase(1 + Math.floor(Math.random() * 1e9))), (m.from = s);
        if (!s.tape) m.day.chases += 1; else if (!rerun(a, s)) stat(a, "tape");
        return say("", s.cost ? [`−${fmtCr(s.cost)} di benzina`] : []);
      }
      case "step": {
        if (!m.chase || m.chase.over) return no("non stai inseguendo niente");
        const k = p.k;
        if (k !== "vai" && k !== "foto" && k !== "sonda" && k !== "aspetta" && k !== "via") return no("mossa sconosciuta");
        const n = chaseStep(m.chase, k === "vai" ? { k, x: Number(p.x), y: Number(p.y) } : ({ k } as ChAct));
        if (!n) return no("questa mossa non si può fare");
        m.chase = n;
        if (coreDist(n) < 2.2 && !n.over && !rerun(a, m.from)) stat(a, "close");
        if (!n.over) return say(n.last === "foto" ? `Foto: ${n.shots.at(-1)!.pts} punti su 20.` : n.hail ? "Grandine: qualcosa ha perso la vernice." : "");
        const e = endChase(a, m);
        return say(e.says, e.gains, e.bad);
      }
      // ------ le allerte
      case "deed": {
        const al = world.alerts.find((x) => x.id === p.id), d = deedById.get(String(p.deed));
        if (!al) return no("l'allerta è finita");
        if (!d || !deedsFor(a, al).includes(d)) return no("questo, qui, non serve");
        const why = alertRow(a, m, al).deeds.find((x) => x.id === d.id)!.why;
        if (why) return no(why);
        a.credits -= d.cost, (m.day.hands += 1), (al.did[a.id] = [...(al.did[a.id] ?? []), d.id]), (worldDirty = true);
        const ok = Math.random() < d.p, gains = d.cost ? [`−${fmtCr(d.cost)}`] : [];
        stat(a, "deed"); if (a.counters[`me:deed:${d.id}`] === undefined) stat(a, `deed:${d.id}`);
        if (!ok) return say(pick(DEED_NO), gains, true);
        if (d.greedy) {
          stat(a, "greedy"), (a.ethics = clamp(a.ethics - (d.id === "video" ? 0 : 3), -100, 100));
          if (d.id === "buio") game.addHeat(a, 4, "turni copiati durante un'allerta");
          return say(DEED_OK[d.id]!, [...gains, cash(a, d.id === "scommetti" ? 190 : d.id === "buio" ? 170 : d.id === "ombrelli" ? 130 : 90)]);
        }
        al.help += d.pts, (al.by[a.id] = (al.by[a.id] ?? 0) + d.pts), stat(a, "help", d.pts), (m.rep = clamp(m.rep + 1, 0, 100)), stat(a, `haz:${al.kind}`);
        return say(DEED_OK[d.id]!, [...gains, `+${d.pts} per ${al.city}`, xp(a, 4 + d.pts * 2)]);
      }
      // ------ il proverbio
      case "saying": {
        if (m.saying.said !== null) return no("su questo proverbio hai già detto la tua");
        const b = p.band;
        if (typeof b !== "number" || !Number.isInteger(b) || b < 0 || b > 3) return no("quante volte?");
        m.saying.said = b;
        const r = proof(sayingOf(a).id, home(a), m.saying.d), ok = bandOf(r.pc) === b;
        stat(a, "saying"); if (ok) stat(a, "sayok");
        return say(pick(ok ? SAYING_OK : SAYING_NO), ok ? [cash(a, 60), xp(a, 8)] : [], !ok);
      }
    }
    return no("comando sconosciuto");
  }

  const HELLO: Record<Weather, 1> = { sereno: 1, nuvole: 1, pioggia: 1, temporale: 1, nebbia: 1, neve: 1, vento: 1, afa: 1 };

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (typeof p.sky === "string") people.sky(String(p.city ?? here(a).city), p.sky as Weather, now() + DAY);
    if (p.tools) for (const k of TOOL_IDS) m.tools[k] ??= { bad: null, seen: now() };
    if (has(TOOLS, p.tool) && m.tools[p.tool]) m.tools[p.tool]!.bad = (p.bad as TroubleId) ?? null;
    if (typeof p.sight === "string" && m.look) (m.look.sight = m.look.sights = p.sight as SightId), (m.look.seen = false);
    if (typeof p.due === "string") for (const j of m.jobs) if (j.id === p.due) j.at = now() - 5 * H;
    if (p.dueDays) for (const b of m.days) if (!b.done) b.at = now() - H;
    if (typeof p.alert === "string") { const [c, k, l] = p.alert.split(":"); world.alerts = world.alerts.filter((x) => x.city !== c); open(townByName.get(c!)!, { kind: k as HazardId, level: Number(l) as 2 }, null); }
    if (p.scan) scan(true);
    if (typeof p.end === "string") { const al = world.alerts.find((x) => x.id === p.end); if (al) { if (typeof p.help === "number") al.help = p.help; close(al); } }
    if (p.newDay) m.day = { d: today(a), hands: 0, chases: 0, looks: [] };
    if (p.land && m.probe) m.probe.down = now() - 1;
    if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    dirty.add(a.id);
    const t = here(a);
    return { ok: true, data: { m, world, view: view(a), real: m.look?.real ?? null, answers: m.offers.map((o) => ({ id: o.id, ...answerOf(townByName.get(o.city)!, o) })), days: dayTowns(a).map((c) => ({ city: c.city, a: truth(c, noonOf(c)) })), sees: SIGHT_IDS.filter((k) => sightOf(k).ok(ctxOf(t, now()))), said: SAYINGS.map((s) => ({ id: s.id, ...proof(s.id, home(a), today(a)) })) } };
  }

  // ---------------------------------------------------------------- come pesa sul resto del mondo
  // con il maltempo i sistemi vanno a gruppi elettrogeni, col caldo a mezza velocità: guardano un poco meno
  const eyes = (city: string) => { const a = people.airNow(townByName.get(city)!), l = riskOf(a); return l.level >= 3 ? 0.86 : l.level === 2 ? 0.92 : l.level === 1 && l.kind !== "nebbia" ? 0.97 : 1; };
  const prevWatch = game.orgWatch;
  game.orgWatch = (n) => (prevWatch?.(n) ?? 1) * (game.clockForce || !(n as NodeDoc).city || !townByName.has((n as NodeDoc).city!) ? 1 : eyes((n as NodeDoc).city!));
  w.travel.skyDrag = (from, to, kind) => (game.clockForce ? 1 : Math.max(dragOf(people.airNow(from), kind), dragOf(people.airNow(to), kind)));
  let beat = 0;
  game.onPulse.push(() => {
    scan();
    if (now() - beat < 4 * MIN) return;
    beat = now();
    for (const [id, m] of mine) { const a = game.agents.get(id); if (a && !a.npc && (m.jobs.some((j) => !j.done) || m.days.some((b) => !b.done) || m.probe)) { const cr = a.credits; settle(a, m, game.online.has(id)); if (a.credits !== cr) game.touch("agent", id), game.dirty.add(id); } }
  });
  game.skyPulse = (a): SkyPulse => {
    const m = meOf(a), x = people.airNow(here(a));
    return { alerts: world.alerts.length, done: m.offers.filter((o) => o.until > now()).length, bad: Object.values(m.tools).filter((t) => t.bad).length, here: { w: x.w, t: Math.round(x.t), level: riskOf(x).level } };
  };
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "sky" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("sky", id, m); else game.store.remove("sky", id), mine.delete(id); }
      dirty.clear();
      if (worldDirty) (worldDirty = false), game.store.put("sky", "world", world);
    },
    meOf, view, world, scan,
    /** Fotografie dall'alto: per qualche ora le previsioni di chi le ha prese migliorano (server/orbit.ts). */
    refresh(a: AgentDoc, h: number) { const m = meOf(a); m.fresh = Math.min(Math.max(m.fresh, now()) + h * H, now() + 48 * H), dirty.add(a.id); },
    /** Le allerte che contano per la pagina di oggi. */
    alertsNow: () => world.alerts,
    eyes,
  };
}
export type Sky = ReturnType<typeof installSky>;
