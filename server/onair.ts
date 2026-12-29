// Radio pirata (regole in shared/onair.ts, parole in server/onair-text.ts): la stazione di chi gioca, il palinsesto che va da
// solo, chi si sintonizza ora per ora secondo la propria giornata, la redazione, la posta, le stazioni rivali e la Guardia.
// Gli ascolti si contano sugli abitanti veri: ognuno porta con sé il suo pianerottolo.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import type { installAgency } from "./agency.ts";
import type { installCrowd } from "./crowd.ts";
import type { installLaw } from "./law.ts";
import type { installOrgs } from "./orgs.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { Resident, Town } from "./crowd-gen.ts";
import { airAt, placeOf } from "./air-gen.ts";
import { LINES } from "../shared/travel.ts";
import { fmtCr } from "../shared/rules.ts";
import {
  ANGLES, BOX_MAX, CALM, CHECK_COST, DECOY, EDITION_MAX, GENRES, GENRE_IDS, KIT, KIT_KEYS, LOOKOUT, MOTTOS, NAMES, NAME_OK, PLACES, PLACE_IDS, POWERS, PRIZES, PRUDENCE, RELAY_COST, RELAY_MAX, RING_COOL, RIVAL_ACTS, SETUP, SET_KEYS, SHORT_COST, SHOWS, SHOW_IDS, TIRED_AT, VOICE,
  between, blankBook, freqOk, isLiveInput, judgeLive, liveSpec, masteryOf,
  type Angle, type Book, type Cell, type DayKind, type EditionRow, type Genre, type HourRow, type Kit, type LetterView, type Listener, type LiveResult, type LiveSpec, type NewsKind, type NewsRow, type OnAirPulse, type OnAirReply, type OnAirView, type Opt, type PlaceId, type RivalAct, type SetKey, type ShowId, type StationRow,
} from "../shared/onair.ts";
import {
  AIRED, CHECK_FALSE, CHECK_TRUE, DECOY_SAY, DISCS, FLIP, GUESTS, GUEST_DONE, GUEST_YES, HOAX, LETTERS, LIVE_SAY, LOOKOUT_SAY, MOVE_SAY, ON_LINES, QUIET_SAY, RAID_OPTS, RAID_TEXT, RIVALS, RUMOURS, SKY_LINES, WHITE_LINES, discById, type LEff,
} from "./onair-text.ts";
import { RESIDENTS, atLocal, hash, localDay, localTime, residentById, roll, townByName, weekdayOf } from "./crowd-gen.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Ed = EditionRow & { org: string | null; pid: string | null; truth: boolean };
type LetterS = { id: string; pid: string; q: string | null; done: string | null };
type Wish = { pid: string; s?: ShowId; g?: Genre; until: number };
type Me = {
  open: boolean; name: string; motto: string; freq: number; place: PlaceId; power: number; powerAt: number; prudence: number; quiet: boolean; ring: number; seed: number; kit: Kit; short: boolean; relays: string[]; setup: Record<SetKey, string>; owned: string[]; sigla: { g: Genre; seed: number };
  grid: Record<DayKind, Cell[]>; love: Record<string, number>; hours: HourRow[]; box: number; skill: Partial<Record<ShowId, number>>; live: { spec: LiveSpec; at: number } | null; lived: { hour: number; score: number; s: ShowId; g: Genre } | null;
  day: { d: number; voice: number; guest: boolean; lookout: boolean; letters: LetterS[]; stall: { city: string; sold: string[] }; rel: string[] }; edition: Ed[]; used: string[]; checked: Record<string, boolean>; recent: string[]; wishes: Wish[]; guest: { pid: string } | null; discs: string[]; decoyAt: number; decoyUntil: number;
  /** storie arrivate per telefono */ heard?: { key: string; text: string; who: string; pid: string; at: number }[]; raid: { until: number } | null; rel: Record<string, number>; twins: string[]; last: { place: number; cr: number } | null; book: Book;
};
type State = { me: Record<string, Me>; week: { n: number; score: Record<string, number> }; prev: Record<string, number>; hour: number };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const weekN = (at = now()) => Math.floor((at / DAY + 3) / 7);
const hourN = (at = now()) => Math.floor(at / H);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const sgn = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
const dev = () => process.env.AETHER_DEV === "1";
const PORTS = new Set(LINES.filter((l) => l.kind === "nave").flatMap((l) => l.stops));
const has = <K extends string>(o: Record<K, unknown>, k: unknown): k is K => typeof k === "string" && Object.hasOwn(o, k);

/** Quanto è libero l'orecchio, secondo quello che si sta facendo. Chi manca non ascolta. */
const EAR: Record<string, number> = {
  sveglia: 0.85, strada: 0.4, lavoro: 0.3, ronda: 0.75, giro: 0.7, pranzo: 0.35, cena: 0.5, spesa: 0.2, irc: 0.55, bbs: 0.55, scarica: 0.6, codice: 0.7, saldatore: 0.85, radio: 0.95, scacchi: 0.35, ansi: 0.75, tracker: 0.2, corsa: 0.6, palestra: 0.4,
  bar: 0.3, giochi: 0.15, legge: 0.4, cucina: 0.85, piante: 0.7, gatto: 0.6, tv: 0.15, cane: 0.45, carte: 0.35, foto: 0.4, incontro: 0.1, visita: 0.1, ritrovo: 0.1, questura: 0.3, viaggio: 0.45, trasferta: 0.4, colpo: 0.2,
};
/** Chi lavora con una radio accesa accanto. */
const DESK: Record<string, number> = { taxi: 0.95, camion: 0.95, corriere: 0.6, elettronica: 0.8, elettricista: 0.7, estetista: 0.85, bar: 0.75, chef: 0.75, custode: 0.8, porto: 0.6, guardia: 0.85, cargo: 0.6, farmacia: 0.5, corsia: 0.45, centralino: 0.2, dj: 0.1, metro: 0.3, docente: 0.05, tribunale: 0.05 };
/** I gusti: vengono da chi una persona è, e non cambiano da un giorno all'altro. */
const tastes = new Map<string, { g: Record<Genre, number>; s: Record<ShowId, number> }>();
export function tasteOf(r: Resident) {
  let t = tastes.get(r.id);
  if (!t) {
    const g = Object.fromEntries(GENRE_IDS.map((k) => [k, clamp(roll(`gusto:${r.id}:${k}`) * 0.75 + r.hobbies.filter((h) => GENRES[k].likes.includes(h)).length * 0.22 + GENRES[k].young * ((40 - r.age) / 22), 0.03, 1)])) as Record<Genre, number>;
    const s = Object.fromEntries(SHOW_IDS.map((k) => [k, clamp(0.12 + roll(`prog:${r.id}:${k}`) * 0.55 + r.hobbies.filter((h) => SHOWS[k].likes.includes(h)).length * 0.2 + (SHOWS[k].trades.includes(r.trade.id) ? 0.28 : 0), 0.05, 1)])) as Record<ShowId, number>;
    tastes.set(r.id, (t = { g, s }));
  }
  return t;
}
const likes = (r: Resident, c: NonNullable<Cell>) => { const t = tasteOf(r); const m = SHOWS[c.s].mus; return t.s[c.s] * (1 - m * 0.65) + t.g[c.g] * m * 0.65; };
const crowdOf = (r: Resident) => 40 + (hash(`casa:${r.id}`) % 220);
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => { const dx = Math.abs(a.x - b.x); return Math.hypot(Math.min(dx, 320 - dx), a.y - b.y); };
const fade = (d: number, reach: number) => (reach <= 0 ? 0 : d <= 3 ? 1 : clamp(1.12 - d / reach, 0, 1) ** 0.7);
/** Il sabato sera, fino all'alba: nessuno dorme, e le radio restano accese. */
export const isWhite = (x: number, at: number) => { const h = localTime(x, at); const w = weekdayOf(localDay(x, at)); return (w === 6 && h >= 21) || (w === 0 && h < 4); };
const kindOf = (x: number, at: number): DayKind => { const w = weekdayOf(localDay(x, at)); return w === 0 || w === 6 ? "festivo" : "feriale"; };
const rivalNow = (id: string, at: number): NonNullable<Cell> => { const r = RIVALS.find((q) => q.id === id)!; const h = hourN(at); return { s: r.shows[hash(`${id}:p:${h}`) % r.shows.length]!, g: r.genres[hash(`${id}:g:${h}`) % r.genres.length]! }; };

export function installOnAir(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; orgs: ReturnType<typeof installOrgs>; law: ReturnType<typeof installLaw>; agency: ReturnType<typeof installAgency>; radio: { air: { stations: (city: string) => { id: string; name: string; freq: number; p: number }[] } } }) {
  const people = w.crowd.api;
  const state: State = { me: {}, week: { n: weekN(), score: {} }, prev: {}, hour: hourN(), ...(game.store.get<Partial<State>>("onair", "state") ?? {}) };
  let dirty = false;
  const grid0 = (): Record<DayKind, Cell[]> => ({ feriale: Array.from({ length: 24 }, () => null), festivo: Array.from({ length: 24 }, () => null) });
  const blankDay = (): Me["day"] => ({ d: 0, voice: 0, guest: false, lookout: false, letters: [], stall: { city: "", sold: [] }, rel: [] });
  const blank = (a: AgentDoc): Me => ({
    open: false, name: NAMES[hash(a.id) % NAMES.length]!, motto: MOTTOS[hash(`${a.id}m`) % MOTTOS.length]!, freq: 880 + (hash(`${a.id}f`) % 200), place: "soffitta", power: 1, powerAt: now(), prudence: 65, quiet: false, ring: 0, seed: hash(`${a.id}:${now()}`), kit: { mic: 0, mixer: 0, piatti: 0, antenna: 0 }, short: false, relays: [],
    setup: { parete: "uova", insegna: "rossa", luce: "nuda", compagno: "nessuno" }, owned: [], sigla: { g: "sintetica", seed: hash(`${a.id}s`) % 1000 }, grid: grid0(), love: {}, hours: [], box: 0, skill: {}, live: null, lived: null, day: blankDay(), edition: [], used: [], checked: {}, recent: [], wishes: [], guest: null,
    discs: [], decoyAt: 0, decoyUntil: 0, raid: null, rel: {}, twins: [], last: null, book: blankBook(),
  });
  const res = (id: string) => residentById.get(id)!;
  const homeOf = (a: AgentDoc): Town => townByName.get(w.shops.home(a).city)!;
  const meOf = (a: AgentDoc): Me => { const m = (state.me[a.id] ??= blank(a)); if (m.day.d !== today()) newDay(a, m); return m; };
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `on:${k}`, n); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 30); };
  const touch = (a: AgentDoc) => ((dirty = true), game.touch("agent", a.id), game.dirty.add(a.id));
  const on = (m: Me) => m.open && m.power > 0 && !m.quiet && !m.raid;
  const fansOf = (m: Me) => Object.values(m.love).filter((x) => x >= 60).length;
  const spend = (a: AgentDoc, m: Me, cr: number): string | null => { if (a.credits < cr) return `servono ${fmtCr(cr)}`; a.credits -= cr; m.book.spent += cr; return null; };

  // ---------------------------------------------------------------- il segnale
  const reachOf = (m: Me) => POWERS[m.power]!.r * PLACES[m.place].reach * (1 + m.kit.antenna * 0.14);
  function signal(a: AgentDoc, m: Me, t: Town, at: number): number {
    const home = homeOf(a);
    let s = fade(gap(home, t), reachOf(m));
    for (const c of m.relays) s = Math.max(s, 0.85 * fade(gap(townByName.get(c)!, t), 13));
    for (const id of m.twins) s = Math.max(s, 0.6 * fade(gap(townByName.get(RIVALS.find((r) => r.id === id)!.city)!, t), 34));
    const h = localTime(t.x, at);
    if (m.short && (h >= 20 || h < 6)) s = Math.max(s, 0.34);
    return s;
  }
  function earOf(r: Resident, t: Town, at: number): { ear: number; act: string } {
    if (people.jailed(r)) return { ear: 0, act: "cella" };
    const h = localTime(t.x, at);
    const l = people.agenda(r, localDay(t.x, at));
    const act = (l.find((s) => h >= s.from && h < s.to) ?? l.at(-1)!).act;
    const ear = act === "lavoro" ? (DESK[people.tradeOf(r).id] ?? 0.22) : (EAR[act] ?? 0);
    // quando fuori piove o nevica si resta in casa, e la radio resta accesa
    const wet = act !== "dorme" && airAt(placeOf(t), at).rain > 0 ? 1.15 : 1;
    return { ear: Math.min(1, (isWhite(t.x, at) ? Math.max(ear, act === "dorme" ? 0.35 : 0.6) : ear) * wet), act };
  }
  const cellOf = (a: AgentDoc, m: Me, at: number): Cell => { const x = homeOf(a).x; return m.lived?.hour === hourN(at) ? { s: m.lived.s, g: m.lived.g } : (m.grid[kindOf(x, at)][Math.floor(localTime(x, at))] ?? null); };
  /** Quanto è venuta bene quell'ora: da 0.05 a 1.2. */
  function qualityOf(a: AgentDoc, m: Me, c: NonNullable<Cell>, at: number): number {
    const d = SHOWS[c.s];
    const x = homeOf(a).x;
    const h = localTime(x, at);
    const mastery = masteryOf(m.skill[c.s] ?? 0);
    const own = m.discs.map((id) => discById.get(id)!).filter((q) => q.g === c.g);
    const music = d.mus * (m.kit.piatti * 0.045 + Math.min(7, own.length) * 0.03 + own.filter((q) => q.rare === 2).length * 0.04);
    const tired = Math.max(0, m.grid[kindOf(x, at)].filter((q) => q?.s === c.s && (d.mus < 0.5 || q.g === c.g)).length - TIRED_AT) * 0.05;
    const fit = between(h, d.best) ? 0.12 : -0.07;
    const desk = c.s === "notiziario" || c.s === "inchiesta" ? (m.edition.some((e) => !e.aired) ? 0.18 : -0.16) : c.s === "ospite" ? (m.guest ? 0.28 : -0.2) : 0;
    if (m.lived?.hour === hourN(at)) return clamp(0.4 + (m.lived.score / 100) * 0.62 + mastery * 0.03 + music * 0.5 + fit * 0.5 + desk * 0.5, 0.05, 1.2);
    return clamp(0.4 + mastery * 0.045 + (d.mic ? m.kit.mic * 0.045 : 0) + (m.kit.piatti === 3 ? 0.04 : 0) + music + fit + desk - Math.min(0.3, tired), 0.05, 1.05);
  }

  // ---------------------------------------------------------------- chi si sintonizza
  type Tuned = { r: Resident; act: string; like: number };
  function audience(at: number): Map<string, Tuned[]> {
    const mine = Object.keys(state.me).map((id) => ({ a: game.agents.get(id), m: state.me[id]! })).filter((x): x is { a: AgentDoc; m: Me } => Boolean(x.a) && on(x.m)).map((x) => { const c = cellOf(x.a, x.m, at); return c ? { ...x, c, q: qualityOf(x.a, x.m, c, at), home: homeOf(x.a).city, live: x.m.lived?.hour === hourN(at), sig: new Map<string, number>() } : null; }).filter((x) => x !== null);
    const riv = RIVALS.map((r) => ({ r, c: rivalNow(r.id, at), t: townByName.get(r.city)! }));
    const out = new Map<string, Tuned[]>([...mine.map((x) => [x.a.id, []] as [string, Tuned[]]), ...riv.map((x) => [x.r.id, []] as [string, Tuned[]])]);
    for (const r of RESIDENTS) {
      const t = people.townOf(r);
      const { ear, act } = earOf(r, t, at);
      if (ear < 0.05) continue;
      const l: { id: string; k: number; like: number }[] = [];
      for (const x of mine) {
        let s = x.sig.get(t.city);
        if (s === undefined) x.sig.set(t.city, (s = signal(x.a, x.m, t, at)));
        if (s < 0.05) continue;
        const like = likes(r, x.c);
        l.push({ id: x.a.id, like, k: s * (0.3 + 0.7 * like) * (0.45 + x.q) * (0.85 + (x.m.love[r.id] ?? 0) / 90) * (x.home === t.city ? 1.5 : 1) * (x.live ? 1.3 : 1) });
      }
      for (const x of riv) { const s = fade(gap(x.t, t), x.r.reach); if (s > 0.05) { const like = likes(r, x.c); l.push({ id: x.r.id, like, k: s * x.r.pull * 0.72 * (0.25 + 0.75 * like) }); } }
      if (!l.length) continue;
      const top = Math.max(...l.map((q) => q.k));
      const z = roll(`ascolto:${r.id}:${hourN(at)}`);
      if (z >= Math.min(0.96, ear * 1.25) * Math.min(1, 1.6 * top)) continue;
      const sum = l.reduce((n, q) => n + q.k ** 2.4, 0);
      let y = roll(`quale:${r.id}:${hourN(at)}`) * sum;
      const c = l.find((q) => (y -= q.k ** 2.4) < 0) ?? l.at(-1)!;
      out.get(c.id)!.push({ r, act, like: c.like });
    }
    return out;
  }

  // ---------------------------------------------------------------- un'ora che finisce
  function airNews(a: AgentDoc, m: Me, s: ShowId, tuned: Tuned[]) {
    const l = m.edition.filter((e) => !e.aired).slice(0, s === "inchiesta" ? 1 : EDITION_MAX);
    const k = clamp(tuned.length / 18, 0.35, 1.5) * (s === "inchiesta" ? 2 : 1);
    for (const e of l) {
      e.aired = true;
      m.book.aired += 1;
      stat(a, "news");
      stat(a, `angle:${e.angle}`);
      const hot = e.angle === "gonfiata" ? 1.8 : e.angle === "prudente" ? 0.4 : 1;
      const n = e.org ? game.nodes.get(e.org) : null;
      const flop = (why: string) => { for (const x of tuned) m.love[x.r.id] = Math.max(0, (m.love[x.r.id] ?? 0) - 6); e.out = why; line(m, why, "no"); };
      if (e.kind === "voce" && !e.truth && e.angle !== "prudente") { m.book.hoax += 1; stat(a, "hoax"); a.fame = Math.max(0, a.fame - 2); flop(pick(HOAX)); continue; }
      if (e.angle === "gonfiata" && Math.random() < 0.32) { a.fame = Math.max(0, a.fame - 1); flop(pick(FLIP)); continue; }
      if (n && w.orgs.isOrg(n)) hurt(a, m, e, n, k * hot);
      if (e.pid && people.met(a, e.pid)) people.addTrust(a, e.pid, e.angle === "prudente" ? 2 : e.angle === "gonfiata" ? -6 : e.angle === "dritta" ? -1 : 1);
      const up = (e.kind === "scoop" ? 5 : e.kind === "voce" ? 3 : 1.4) * (e.angle === "prudente" ? 0.6 : 1) * (s === "inchiesta" ? 1.6 : 1);
      for (const x of tuned) m.love[x.r.id] = Math.min(100, (m.love[x.r.id] ?? 0) + up);
      if (e.kind === "scoop") { m.book.scoops += 1; stat(a, "scoop"); a.fame += e.angle === "coperta" ? 1 : 4; if (e.angle !== "coperta" && a.heat !== undefined) a.heat = Math.min(100, a.heat + 3); }
      else if (e.kind === "voce") stat(a, "first"), (a.fame += 1);
      else if (e.kind === "caso") a.fame += 1;
      if (e.angle === "dritta" || e.angle === "gonfiata") m.ring = Math.min(100, m.ring + (e.kind === "scoop" ? 6 : 1.5));
      e.out = AIRED[e.kind];
      line(m, `In onda: ${ANGLES[e.angle].label}. ${AIRED[e.kind]}`, "ok");
    }
  }
  function hurt(a: AgentDoc, m: Me, e: Ed, n: NodeDoc, k: number) {
    const o = w.orgs.org(n);
    const big = e.kind === "scoop" ? 9 : e.kind === "voce" ? 4 : 2;
    o.rep = Math.max(0, o.rep - big * k);
    o.fear = Math.min(100, o.fear + big * 0.8 * k);
    if (e.kind !== "mondo") o.cash = Math.round(o.cash - big * 60 * k);
    if (n.kind === "law") w.law.move(-Math.round(big * 0.5 * k), e.angle === "coperta" ? null : a);
    if (e.kind === "scoop") w.orgs.news("gente", `${m.name} manda in onda i documenti di ${n.org}. La direzione non risponde al telefono.`, n);
  }
  function hourEnds(at: number) {
    const all = audience(at);
    if (state.week.n !== weekN(at)) weekEnds(weekN(at));
    for (const [id, l] of all) state.week.score[id] = (state.week.score[id] ?? 0) + l.length;
    for (const [id, m] of Object.entries(state.me)) {
      const a = game.agents.get(id);
      if (!a || !m.open) continue;
      const hour = hourN(at);
      if (!on(m)) { cool(a, m); continue; }
      const c = cellOf(a, m, at);
      const home = homeOf(a);
      const h = Math.floor(localTime(home.x, at));
      const part = clamp(((hour + 1) * H - m.powerAt) / H, 0.05, 1);
      if (!c) { m.ring = Math.min(100, m.ring + POWERS[m.power]!.ring * 0.3 * part); m.book.silence += 1; m.hours = [...m.hours, { at: hour * H, h, s: null, g: null, n: 0, crowd: 0, live: null, q: 0 }].slice(-48); guard(a, m); continue; }
      const tuned = all.get(id) ?? [];
      const q = qualityOf(a, m, c, at);
      const white = isWhite(home.x, at);
      const crowd = tuned.reduce((n, x) => n + crowdOf(x.r), 0);
      const live = m.lived?.hour === hour ? m.lived.score : null;
      const heard = new Set(tuned.map((x) => x.r.id));
      for (const x of tuned) {
        const d = q < 0.3 ? -1 : (1.4 + 4.6 * q * x.like) * part * (white ? 2 : 1);
        const l0 = m.love[x.r.id] ?? 0;
        m.love[x.r.id] = clamp(l0 + d, 0, 100);
        if (l0 < 60 && m.love[x.r.id]! >= 60) stat(a, "fan");
        const city = people.townOf(x.r).city;
        if (!m.book.cities.includes(city)) m.book.cities.push(city), stat(a, `city:${city}`);
        m.book.byCity[city] = (m.book.byCity[city] ?? 0) + 1;
        // chi ascolta tutte le sere finisce per fidarsi di una voce
        if (l0 >= 40 && people.met(a, x.r.id) && Math.random() < 0.025) people.addTrust(a, x.r.id, 1);
      }
      for (const k of Object.keys(m.love)) if (!heard.has(k)) { m.love[k] = m.love[k]! - (m.love[k]! >= 60 ? 0.07 : 0.14); if (m.love[k]! < 0.5) delete m.love[k]; }
      // la posta: le promesse mantenute
      for (const z of m.wishes.filter((x) => (x.s ? x.s === c.s : x.g === c.g && SHOWS[c.s].mus >= 0.2))) {
        m.love[z.pid] = Math.min(100, (m.love[z.pid] ?? 0) + 22);
        if (people.met(a, z.pid)) people.addTrust(a, z.pid, 4); else people.meet(a, z.pid, 5);
        m.book.wishes += 1;
        stat(a, "wish");
        line(m, `Promessa mantenuta: ${res(z.pid).name} ha alzato il volume.`, "ok");
        m.wishes = m.wishes.filter((x) => x !== z);
      }
      if (c.s === "notiziario" || c.s === "inchiesta") airNews(a, m, c.s, tuned);
      if (c.s === "ospite" && m.guest) {
        const r = res(m.guest.pid);
        const t = people.tradeOf(r);
        people.addTrust(a, r.id, 6);
        for (const x of tuned) if (people.tradeOf(x.r).id === t.id || x.r.hobbies.some((y) => r.hobbies.includes(y))) m.love[x.r.id] = Math.min(100, (m.love[x.r.id] ?? 0) + 7);
        m.love[r.id] = Math.min(100, (m.love[r.id] ?? 0) + 25);
        if (!m.book.guests.includes(t.id)) m.book.guests.push(t.id);
        stat(a, "guest");
        stat(a, `guest:${t.id}`);
        line(m, pick(GUEST_DONE).replace("{p}", r.name), "ok");
        m.guest = null;
      }
      const b = m.book;
      b.hours += 1; b.crowdHours += crowd; b.shows[c.s] = (b.shows[c.s] ?? 0) + 1; b.byShow[c.s] = (b.byShow[c.s] ?? 0) + tuned.length;
      if (SHOWS[c.s].mus > 0) b.genres[c.g] = (b.genres[c.g] ?? 0) + 1;
      b.byHour[h] = (b.byHour[h] ?? 0) + tuned.length;
      if (white) (b.nights += 1), stat(a, "white");
      if (crowd > b.peak) { stat(a, "peak", crowd - b.peak); Object.assign(b, { peak: crowd, peakAt: at, peakShow: c.s, peakCity: home.city }); }
      stat(a, "hour"); stat(a, `show:${c.s}`); stat(a, `h:${h}`); stat(a, "ears", tuned.length);
      if (SHOWS[c.s].mus > 0) stat(a, `genre:${c.g}`);
      m.skill[c.s] = (m.skill[c.s] ?? 0) + 0.15;
      const cr = tuned.reduce((n, x) => n + 1.1 + (m.love[x.r.id]! / 100), 0) ** 0.84 * (live !== null ? 1.6 : 1) - POWERS[m.power]!.cr * part;
      m.box = clamp(m.box + cr, 0, BOX_MAX);
      m.hours = [...m.hours, { at: hour * H, h, s: c.s, g: c.g, n: tuned.length, crowd, live, q: Math.round(q * 100) }].slice(-48);
      m.ring = Math.min(100, m.ring + POWERS[m.power]!.ring * PLACES[m.place].risk * part * (m.decoyUntil > now() ? 0.35 : 1) * (c.s === "inchiesta" ? 1.4 : 1));
      guard(a, m);
      for (const z of m.wishes.filter((x) => x.until < now())) { m.love[z.pid] = Math.max(0, (m.love[z.pid] ?? 0) - 15); line(m, `Promessa scaduta: ${res(z.pid).name} ha cambiato frequenza.`, "no"); }
      m.wishes = m.wishes.filter((x) => x.until >= now());
    }
    dirty = true;
  }
  function cool(a: AgentDoc, m: Me) {
    m.ring = Math.max(0, m.ring - RING_COOL);
    for (const k of Object.keys(m.love)) { m.love[k] = m.love[k]! - 0.1; if (m.love[k]! < 0.5) delete m.love[k]; }
    if (m.quiet && m.ring <= CALM) { m.quiet = false; m.powerAt = now(); line(m, "Strada libera: la stazione è tornata in onda.", "ok"); }
    if (m.raid && m.raid.until < now()) settle(a, m, "tardi");
  }
  function guard(a: AgentDoc, m: Me) {
    if (m.prudence && m.ring >= m.prudence) { m.quiet = true; m.book.prudent += 1; stat(a, "prudent"); line(m, QUIET_SAY, "info"); game.out.toast(a.id, QUIET_SAY, "info"); return; }
    if (m.ring >= 100 && !m.raid) { m.raid = { until: now() + 20 * H }; m.book.raids += 1; stat(a, "raid"); line(m, "La Guardia ha trovato la stazione.", "no"); game.out.toast(a.id, `${m.name}: la Guardia è alla porta.`, "bad"); }
  }
  function weekEnds(n: number) {
    const rank = Object.entries(state.week.score).sort((x, y) => y[1] - x[1]);
    rank.forEach(([id, s], i) => {
      const a = game.agents.get(id);
      const m = state.me[id];
      if (!a || !m || !s) return;
      const cr = PRIZES[i] ?? 0;
      m.last = { place: i + 1, cr };
      if (!m.book.top || i + 1 < m.book.top) m.book.top = i + 1;
      if (cr) { a.credits += cr; m.book.prizes += 1; m.book.earned += cr; game.bump(a, "earned", cr); stat(a, "prize"); if (i === 0) stat(a, "first1"); game.out.toast(a.id, `${m.name}: posto ${i + 1} nella classifica della settimana, ${fmtCr(cr)}.`, "ok"); touch(a); }
      line(m, `Classifica della settimana: posto ${i + 1}.`, cr ? "ok" : "info");
    });
    state.prev = Object.fromEntries(rank);
    state.week = { n, score: {} };
  }

  // ---------------------------------------------------------------- la giornata: la posta, le bancarelle
  function newDay(a: AgentDoc, m: Me) {
    for (const l of m.day.letters) if (!l.done) m.love[l.pid] = Math.max(0, (m.love[l.pid] ?? 0) - 3);
    m.day = { ...blankDay(), d: today() };
    m.edition = m.edition.filter((e) => !e.aired);
    m.used = m.used.slice(-80);
    if (m.open) mail(a, m);
    dirty = true;
  }
  function mail(a: AgentDoc, m: Me, only?: string) {
    const n = only ? 1 : 2 + (Object.keys(m.love).length >= 12 ? 1 : 0) + (fansOf(m) >= 10 ? 1 : 0);
    const loyal = Object.entries(m.love).filter(([, v]) => v > 4).map(([id]) => res(id));
    const near = RESIDENTS.filter((r) => people.townOf(r).city === homeOf(a).city);
    for (let i = 0; i < n; i += 1) {
      const free = LETTERS.filter((x) => (only ? x.id === only : !m.recent.includes(x.id) && !m.day.letters.some((y) => y.id === x.id)));
      for (let k = 0; k < 30 && free.length; k += 1) {
        const d = pick(free);
        // una lettera chiesta per nome (nelle prove) arriva anche se in città hanno già scritto tutti
        const r = pick(only && k > 14 ? RESIDENTS : loyal.length > 3 && Math.random() < 0.8 ? loyal : near.length ? near : RESIDENTS);
        if (m.day.letters.some((x) => x.pid === r.id) || people.jailed(r) || (d.fit && !only && !d.fit(r))) continue;
        let q: string | null = null;
        if (d.two) { const ties = people.tiesNow(r.id).filter((x) => x.tie !== "vecchi conti"); q = (ties.length ? pick(ties).id : pick(RESIDENTS.filter((x) => x.id !== r.id)).id); }
        m.day.letters.push({ id: d.id, pid: r.id, q, done: null });
        m.recent = [...m.recent, d.id].slice(-14);
        break;
      }
    }
  }
  const letterText = (s: string, l: LetterS) => s.replaceAll("{p}", res(l.pid).name).replaceAll("{q}", l.q ? res(l.q).name : "").replaceAll("{c}", people.townOf(res(l.pid)).city);
  function stallOf(m: Me, city: string) {
    if (m.day.stall.city !== city) m.day.stall = { city, sold: [] };
    const out: { id: string; cost: number; sold: boolean }[] = [];
    for (let i = 0; out.length < 4 && i < 40; i += 1) {
      const z = roll(`banco:${city}:${today()}:${i}`);
      const want = z < 0.07 ? 2 : z < 0.34 ? 1 : 0;
      const l = DISCS.filter((d) => d.rare === want);
      const d = l[hash(`disco:${city}:${today()}:${i}`) % l.length]!;
      if (!out.some((x) => x.id === d.id)) out.push({ id: d.id, cost: Math.round(([45, 150, 460][d.rare]! * (0.8 + roll(`prezzo:${d.id}:${today()}`) * 0.5)) / 5) * 5, sold: m.day.stall.sold.includes(d.id) || m.discs.includes(d.id) });
    }
    return out;
  }
  const give = (a: AgentDoc, m: Me, id: string) => { m.discs.push(id); m.book.discs = m.discs.length; stat(a, "disc"); const d = discById.get(id)!; if (d.rare === 2) stat(a, "rare"); if (DISCS.filter((x) => x.g === d.g).every((x) => m.discs.includes(x.id))) stat(a, "shelf"); return `disco: «${d.title}»`; };
  function randomDisc(m: Me, g?: Genre[]): string | null { const l = DISCS.filter((d) => !m.discs.includes(d.id) && (!g || g.includes(d.g))); return l.length ? pick(l).id : g ? randomDisc(m) : null; }
  function effect(a: AgentDoc, m: Me, l: LetterS, e: LEff): string[] {
    const out: string[] = [];
    const r = res(l.pid);
    if (e.trust) { const t0 = people.trust(a, r.id); if (people.met(a, r.id)) people.addTrust(a, r.id, e.trust); else if (e.trust > 0) people.meet(a, r.id, e.trust); const d = people.trust(a, r.id) - t0; if (d) out.push(`fiducia ${sgn(d)}`); }
    if (e.q && l.q && people.met(a, l.q)) people.addTrust(a, l.q, e.q), out.push(`${res(l.q).name}: fiducia ${sgn(e.q)}`);
    if (e.love) { m.love[r.id] = clamp((m.love[r.id] ?? 0) + e.love, 0, 100); out.push(e.love > 0 ? "ascolta più volentieri" : "ascolta meno volentieri"); }
    if (e.all) { for (const k of Object.keys(m.love)) m.love[k] = clamp(m.love[k]! + e.all, 0, 100); out.push(e.all > 0 ? "tutti ascoltano più volentieri" : "tutti ascoltano meno volentieri"); }
    if (e.cr) { const d = Math.max(e.cr, -a.credits); a.credits += d; if (d > 0) (m.book.earned += d), game.bump(a, "earned", d); out.push(d > 0 ? `+${fmtCr(d)}` : `−${fmtCr(-d)}`); }
    if (e.fame) (a.fame = Math.max(0, a.fame + e.fame)), out.push(`fama ${sgn(e.fame)}`);
    if (e.xp) (a.xp += e.xp), out.push(`+${e.xp} XP`);
    if (e.ring) (m.ring = clamp(m.ring + e.ring, 0, 100)), out.push(e.ring > 0 ? "il cerchio si stringe" : "il cerchio si allarga");
    if (e.heat) (a.heat = clamp(a.heat + e.heat, 0, 100)), out.push(`calore ${sgn(e.heat)}`);
    if (e.ethics) (a.ethics = clamp(a.ethics + e.ethics, -100, 100)), out.push(`etica ${sgn(e.ethics)}`);
    if (e.disc) { const id = randomDisc(m); if (id) out.push(give(a, m, id)); }
    if (e.want) { m.wishes.push({ pid: r.id, ...e.want, until: now() + 2 * DAY }); out.push("una promessa da mantenere"); }
    return out;
  }

  // ---------------------------------------------------------------- la redazione
  type Item = NewsRow & { org: string | null; pid: string | null; truth: boolean; storage?: string };
  function desk(a: AgentDoc, m: Me): Item[] {
    const out: Item[] = [];
    const add = (x: Omit<Item, "checked">) => { if (!m.used.includes(x.key)) out.push({ ...x, checked: x.kind === "voce" ? (m.checked[x.key] ?? null) : true }); };
    // quello che si è sentito al telefono (server/calls.ts)
    for (const x of (m.heard ?? []).filter((q) => now() - q.at < 60 * H)) add({ key: x.key, kind: "gente", text: x.text, about: x.who, org: null, pid: x.pid, truth: true });
    for (const s of a.storage) if (s.content && game.nodes.get(s.content.nodeId)) add({ key: `f:${s.key}`, kind: "scoop", text: s.content.kind === "scandal" ? `I documenti di ${s.content.org}: la prova di uno scandalo.` : `I documenti di ${s.content.org}: un progetto che nessuno doveva vedere.`, about: s.content.org, org: s.content.nodeId, pid: null, truth: true, storage: s.key });
    for (const c of (w.agency.state.me[a.id]?.past ?? []).filter((x) => x.ok).slice(0, 2)) add({ key: `c:${c.id}`, kind: "caso", text: `${c.title}: come è finita davvero.`, about: c.city, org: null, pid: null, truth: true });
    const big = [...game.nodes.values()].filter((n) => w.orgs.isOrg(n) && !n.hidden);
    for (let i = 0; i < 2 && big.length; i += 1) { const k = `voce:${a.id}:${today()}:${i}`; const n = big[hash(k) % big.length]!; add({ key: `v:${today()}:${i}`, kind: "voce", text: RUMOURS[hash(`${k}t`) % RUMOURS.length]!.replaceAll("{o}", n.org), about: n.org, org: n.id, pid: null, truth: roll(`${k}vera`) < 0.55 }); }
    const seen = new Set<string>();
    for (const n of w.orgs.newsSince(now() - 20 * H)) { if (seen.size >= 5) break; if (seen.has(n.text) || /manda in onda i documenti/.test(n.text)) continue; seen.add(n.text); add({ key: `w:${n.id}`, kind: "mondo", text: n.text, about: n.org ? (game.nodes.get(n.org)?.org ?? null) : null, org: n.org, pid: null, truth: true }); }
    for (const x of [...w.crowd.state.log].reverse().filter((q) => q.pid && q.tone !== "vita" && now() - q.at < 12 * H).slice(0, 4)) add({ key: `g:${x.id}`, kind: "gente", text: x.text, about: x.who, org: null, pid: x.pid, truth: true });
    return out;
  }

  // ---------------------------------------------------------------- la Guardia alla porta
  const friend = (a: AgentDoc) => RESIDENTS.filter((r) => ["agente", "pm", "analista"].includes(people.tradeOf(r).id) && people.trust(a, r.id) >= 40 && !people.jailed(r)).sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id))[0] ?? null;
  const fine = (m: Me) => 180 + m.power * 160 + m.kit.antenna * 60;
  /** Il furgone sotto casa, se c'è: lo dice server/van.ts. */
  const hub: { wheels: ((a: AgentDoc, city: string) => boolean) | null } = { wheels: null };
  function raidOpts(a: AgentDoc, m: Me): Opt[] {
    const f = friend(a);
    return [
      { id: "scappa", label: RAID_OPTS.scappa.label, note: RAID_OPTS.scappa.note, why: null },
      { id: "paga", label: RAID_OPTS.paga.label, note: fmtCr(fine(m)), why: a.credits < fine(m) ? `servono ${fmtCr(fine(m))}` : null },
      { id: "ultimo", label: RAID_OPTS.ultimo.label, note: RAID_OPTS.ultimo.note, why: null },
      ...(hub.wheels?.(a, homeOf(a).city) ? [{ id: "furgone", label: RAID_OPTS.furgone.label, note: RAID_OPTS.furgone.note, why: null }] : []),
      { id: "amico", label: RAID_OPTS.amico.label, note: f ? f.name : RAID_OPTS.amico.note, why: f ? null : "non conosci nessuno che possa farlo" },
    ];
  }
  function settle(a: AgentDoc, m: Me, how: string): { says: string; gains: string[]; bad: boolean } {
    m.raid = null;
    m.powerAt = now();
    const lose = (k: "antenna" | "mic" | "piatti"): string[] => (m.kit[k] > 0 ? ((m.kit[k] -= 1), [`${KIT[k].label}: ora ${KIT[k].steps[m.kit[k]]!.label}`]) : []);
    if (how === "scappa") {
      const ok = Math.random() < 0.62;
      m.ring = ok ? 25 : 35;
      m.place = "soffitta";
      m.seed = hash(`${a.id}:${now()}`);
      if (ok) (m.book.escaped += 1), stat(a, "escape");
      const out = { says: ok ? RAID_OPTS.scappa.ok : RAID_OPTS.scappa.ko, gains: ok ? [`+25 XP`] : lose(pick(["antenna", "mic", "piatti"] as const)), bad: !ok };
      if (ok) a.xp += 25;
      line(m, out.says, ok ? "ok" : "no");
      return out;
    }
    if (how === "furgone") {
      m.ring = 15; m.place = "soffitta"; m.seed = hash(`${a.id}:${now()}`); m.book.escaped += 1;
      stat(a, "escape"); game.bump(a, "fu:getaway"); a.xp += 20; line(m, RAID_OPTS.furgone.ok, "ok");
      return { says: RAID_OPTS.furgone.ok, gains: ["+20 XP"], bad: false };
    }
    if (how === "paga") { const cr = fine(m); spend(a, m, cr); m.ring = 15; stat(a, "fine"); line(m, RAID_OPTS.paga.ok, "info"); return { says: RAID_OPTS.paga.ok, gains: [`−${fmtCr(cr)}`], bad: false }; }
    if (how === "ultimo") {
      for (const k of Object.keys(m.love)) m.love[k] = Math.min(100, m.love[k]! + 12);
      a.fame += 6; m.ring = 0; m.place = "soffitta"; m.seed = hash(`${a.id}:${now()}`);
      const gains = ["fama +6", "tutti ascoltano più volentieri", ...lose("antenna")];
      stat(a, "lastmin"); line(m, RAID_OPTS.ultimo.ok, "ok");
      return { says: RAID_OPTS.ultimo.ok, gains, bad: false };
    }
    if (how === "amico") { const f = friend(a)!; people.addTrust(a, f.id, -15); m.ring = 10; stat(a, "friend"); line(m, RAID_OPTS.amico.ok, "ok"); return { says: RAID_OPTS.amico.ok, gains: [`${f.name}: fiducia −15`], bad: false }; }
    const cr = Math.min(a.credits, Math.round(fine(m) * 0.6));
    a.credits -= cr; m.book.spent += cr; m.ring = 20; m.power = 0;
    const gains = [`−${fmtCr(cr)}`, ...lose("antenna")];
    line(m, RAID_OPTS.tardi, "no"); game.out.toast(a.id, RAID_OPTS.tardi, "bad"); touch(a);
    return { says: RAID_OPTS.tardi, gains, bad: true };
  }

  // ---------------------------------------------------------------- quello che si vede
  const onLine = (m: { name: string }, c: NonNullable<Cell>, x: number, at: number): string => (isWhite(x, at) && hash(`${m.name}:${hourN(at)}`) % 2 ? WHITE_LINES[hourN(at) % WHITE_LINES.length]! : ON_LINES[c.s][hash(`${m.name}:${Math.floor(at / (12 * 60_000))}`) % ON_LINES[c.s].length]!);
  function liveWhy(a: AgentDoc, m: Me): string | null {
    if (!m.open) return "prima serve una stazione";
    if (m.raid) return "c'è la Guardia alla porta";
    if (m.quiet) return "la stazione aspetta che la strada sia libera";
    if (!m.power) return "la stazione è spenta";
    if (m.lived?.hour === hourN()) return "per quest'ora la diretta è già andata: si ricomincia allo scoccare della prossima";
    if (m.day.voice >= VOICE && !isWhite(homeOf(a).x, now())) return "la voce, per oggi, è finita";
    return null;
  }
  const helper = (a: AgentDoc): Resident | null => RESIDENTS.filter((r) => people.townOf(r).city === homeOf(a).city && people.trust(a, r.id) >= LOOKOUT.trust && !people.unreachable(r)).sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id))[0] ?? null;
  const relayWhy = (a: AgentDoc, m: Me): string | null => { const c = w.travel.cityNow(a); return !c ? "sei in viaggio" : c === homeOf(a).city ? "in questa città c'è già la stazione" : m.relays.includes(c) ? "qui c'è già un ripetitore" : m.relays.length >= RELAY_MAX ? "quattro ripetitori bastano" : a.credits < RELAY_COST ? `servono ${fmtCr(RELAY_COST)}` : null; };
  const actWhy = (m: Me, id: string, k: RivalAct): string | null => (m.day.rel.includes(id) ? "per oggi vi siete già parlati" : (m.rel[id] ?? 0) < RIVAL_ACTS[k].need ? "non vi conoscete abbastanza" : k === "gemella" && m.twins.includes(id) ? "siete già gemellati" : null);
  function stations(a: AgentDoc, m: Me, at: number): StationRow[] {
    const home = homeOf(a);
    const rows: StationRow[] = RIVALS.map((r) => { const c = rivalNow(r.id, at); return { id: r.id, name: r.name, freq: r.freq, mine: false, player: false, color: r.color, motto: r.motto, city: r.city, ...c, line: r.lines[Math.floor(at / (20 * 60_000)) % r.lines.length]!, week: state.week.score[r.id] ?? 0, last: state.prev[r.id] ?? 0, rel: Math.round(m.rel[r.id] ?? 0), here: fade(gap(townByName.get(r.city)!, home), r.reach) > 0.05, twin: m.twins.includes(r.id), acts: (Object.keys(RIVAL_ACTS) as RivalAct[]).map((k) => ({ id: k, why: m.open ? actWhy(m, r.id, k) : "prima serve una stazione" })) }; });
    for (const [id, x] of Object.entries(state.me)) {
      const b = game.agents.get(id);
      if (!b || !x.open) continue;
      const c = on(x) ? cellOf(b, x, at) : null;
      rows.push({ id, name: x.name, freq: x.freq, mine: id === a.id, player: true, color: GENRES[x.sigla.g].color, motto: x.motto, city: id === a.id ? homeOf(b).city : "", s: c?.s ?? null, g: c?.g ?? null, line: c ? onLine(x, c, homeOf(b).x, at) : "Solo fruscio.", week: state.week.score[id] ?? 0, last: state.prev[id] ?? 0, rel: null, here: signal(b, x, home, at) > 0.05 && on(x), twin: false, acts: id === a.id ? [] : [{ id: "saluta", why: !m.open ? "prima serve una stazione" : m.day.rel.includes(id) ? "per oggi vi siete già parlati" : null }] });
    }
    return rows;
  }
  function view(a: AgentDoc): OnAirView {
    const m = meOf(a);
    const t0 = now();
    const home = homeOf(a);
    const h = localTime(home.x, t0);
    const c = on(m) ? cellOf(a, m, t0) : null;
    const tuned = c ? (audience(t0).get(a.id) ?? []) : [];
    const isIn = new Set(tuned.map((x) => x.r.id));
    const who = (r: Resident, act: string): Listener => ({ id: r.id, name: people.met(a, r.id) ? r.name : null, handle: r.handle, trade: people.tradeOf(r).label, city: people.townOf(r).city, face: { id: r.id, sex: r.sex }, love: Math.round(m.love[r.id] ?? 0), now: isIn.has(r.id), act });
    const rest = Object.entries(m.love).filter(([id]) => !isIn.has(id)).sort((x, y) => y[1] - x[1]).slice(0, 24).map(([id]) => who(res(id), people.slotNow(res(id)).act));
    const here = w.travel.cityNow(a);
    const sky = people.skyNow(home);
    const lk = helper(a);
    const sunday = atLocal(0, localDay(0, t0) + ((8 - weekdayOf(localDay(0, t0))) % 7 || 7), 0);
    const guests = RESIDENTS.filter((r) => people.met(a, r.id) && people.trust(a, r.id) >= 10).sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id)).slice(0, 14);
    const seen = weekN(t0) + 1;
    return {
      now: t0, open: m.open, name: m.name, motto: m.motto, freq: m.freq, city: home.city, clock: people.clock(home), hour: h, day: kindOf(home.x, t0), sky, night: h < 6 || h >= 20, port: PORTS.has(home.city), here,
      place: m.place, power: m.power, prudence: m.prudence, quiet: m.quiet, ring: Math.round(m.ring), ringUp: on(m) ? Math.round(POWERS[m.power]!.ring * PLACES[m.place].risk * (m.decoyUntil > t0 ? 0.35 : 1) * 10) / 10 : -RING_COOL, fix: { x: 2 + (m.seed % 8), y: 1 + ((m.seed >>> 4) % 5) }, kit: { ...m.kit }, short: m.short, relays: m.relays, relayWhy: relayWhy(a, m),
      setup: m.setup, owned: m.owned, sigla: m.sigla, grid: m.grid, onNow: c, line: c ? (SKY_LINES[sky] && hourN() % 5 === 0 ? SKY_LINES[sky]! : onLine(m, c, home.x, t0)) : null,
      listeners: [...tuned.sort((x, y) => (m.love[y.r.id] ?? 0) - (m.love[x.r.id] ?? 0)).map((x) => who(x.r, x.act)), ...rest].slice(0, 80), fans: fansOf(m), reach: RESIDENTS.filter((r) => signal(a, m, people.townOf(r), t0) > 0.05).length, crowd: tuned.reduce((n, x) => n + crowdOf(x.r), 0), hours: m.hours, box: Math.floor(m.box),
      mastery: Object.fromEntries(SHOW_IDS.map((k) => [k, masteryOf(m.skill[k] ?? 0)])), live: m.live ? { spec: m.live.spec } : null, voice: Math.max(0, VOICE - m.day.voice), voiceMax: VOICE, liveWhy: liveWhy(a, m),
      news: m.open ? desk(a, m).map(({ org: _o, pid: _p, truth: _t, storage: _s, ...x }) => x) : [], edition: m.edition.map(({ org: _o, pid: _p, truth: _t, ...x }) => x),
      letters: m.day.letters.map((l): LetterView => { const d = LETTERS.find((x) => x.id === l.id)!; const r = res(l.pid); return { id: l.id, from: r.name, who: { id: r.id, sex: r.sex }, pid: r.id, trade: people.tradeOf(r).label, text: letterText(d.text, l), opts: d.opts.map((o) => ({ id: o.id, label: o.label, note: null, why: o.eff.cr && o.eff.cr < 0 && a.credits < -o.eff.cr ? `servono ${fmtCr(-o.eff.cr)}` : null })), done: l.done ? letterText(d.opts.find((o) => o.id === l.done)!.say, l) : null }; }),
      wishes: m.wishes.map((x) => ({ who: res(x.pid).name, what: x.s ? SHOWS[x.s].label : GENRES[x.g!].label, until: x.until })), guest: m.guest ? { name: res(m.guest.pid).name, topic: GUESTS[people.tradeOf(res(m.guest.pid)).id]! } : null,
      guests: guests.map((r) => ({ id: r.id, name: r.name, trade: people.tradeOf(r).label, face: { id: r.id, sex: r.sex }, trust: people.trust(a, r.id), why: m.guest ? "c'è già qualcuno in lista" : m.day.guest ? "un invito al giorno" : people.trust(a, r.id) < 25 ? "non si fida ancora abbastanza" : people.unreachable(r) })),
      discs: m.discs, stall: here ? stallOf(m, here) : [], decoyAt: m.decoyAt, lookout: { name: lk?.name ?? null, why: m.day.lookout ? "per oggi c'è già qualcuno alla finestra" : lk ? null : "in città nessuno si fida abbastanza, o nessuno può adesso" }, raid: m.raid ? { until: m.raid.until, text: RAID_TEXT, opts: raidOpts(a, m) } : null,
      stations: stations(a, m, t0), week: { until: (seen * 7 - 3) * DAY || sunday, last: m.last }, book: m.book, white: isWhite(home.x, t0),
    };
  }
  function pulseOf(a: AgentDoc): OnAirPulse {
    const m = state.me[a.id];
    return m?.open ? { on: on(m), g: on(m) ? (cellOf(a, m, now())?.g ?? null) : null, raid: m.raid?.until ?? null, mail: m.day.d === today() ? m.day.letters.filter((l) => !l.done).length : 0, name: m.name } : null;
  }

  // ---------------------------------------------------------------- i comandi
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const cmd = String(p.cmd ?? "view");
    if (p.dev && dev()) return devAct(a, m, p);
    if (cmd === "view") return { ok: true, data: view(a) };
    if (cmd === "discs") return { ok: true, data: DISCS };
    const no = (error: string): R => ({ ok: false, error });
    const say = (says: string, gains: string[] = [], bad = false, result?: LiveResult): R => (touch(a), { ok: true, data: { says, gains, bad, view: view(a), ...(result ? { result } : {}) } satisfies OnAirReply });
    if (cmd === "open") {
      if (m.open) return no("la stazione c'è già");
      m.open = true;
      m.powerAt = now();
      const start: [number, ShowId, Genre][] = [[7, "sveglia", m.sigla.g], [8, "musica", m.sigla.g], [12, "cucina", "popolare"], [18, "musica", m.sigla.g], [19, "notiziario", "sintetica"], [21, "telefonate", "ballata"], [23, "notturno", "notturna"]];
      for (const k of ["feriale", "festivo"] as const) for (const [h, s, g] of start) m.grid[k][h] = { s, g };
      for (let i = 0; i < 3; i += 1) { const id = randomDisc(m); if (id) m.discs.push(id); }
      mail(a, m);
      stat(a, "open");
      line(m, `${m.name} è in onda per la prima volta.`, "ok");
      return say("La lancetta si muove. Da qualche parte, in {c}, una radio smette di frusciare.".replace("{c}", homeOf(a).city), ["un palinsesto per cominciare", "tre dischi"]);
    }
    if (cmd === "sign") {
      if (p.name !== undefined) { const n = String(p.name).trim().replace(/\s+/g, " "); if (!NAME_OK.test(n)) return no("da due a venti lettere, senza simboli strani"); if (Object.entries(state.me).some(([id, x]) => id !== a.id && x.open && x.name.toLowerCase() === n.toLowerCase()) || RIVALS.some((r) => r.name.toLowerCase() === n.toLowerCase())) return no("questo nome va già in onda"); m.name = n; }
      if (p.motto !== undefined) { if (!MOTTOS.includes(String(p.motto))) return no("scegli un motto dalla lista"); m.motto = String(p.motto); }
      if (p.freq !== undefined) { const f = Number(p.freq); if (!freqOk(f)) return no("fra 88.0 e 107.9"); if (Object.entries(state.me).some(([id, x]) => id !== a.id && x.open && Math.abs(x.freq - f) < 2) || RIVALS.some((r) => Math.abs(r.freq - f) < 2)) return no("lì trasmette già qualcun altro"); if (f !== m.freq && m.open) stat(a, "retune"); m.freq = f; }
      if (p.sigla !== undefined) { const s = p.sigla as { g?: unknown; seed?: unknown }; if (!s || !has(GENRES, s.g)) return no("scegli un genere"); m.sigla = { g: s.g, seed: Math.abs(Math.floor(Number(s.seed) || 0)) % 1000 }; stat(a, "jingle"); }
      return say("");
    }
    if (!m.open) return no("prima serve una stazione");
    if (cmd === "raid") {
      if (!m.raid) return no("alla porta non c'è nessuno");
      const o = raidOpts(a, m).find((x) => x.id === p.id);
      if (!o) return no("scegli che cosa fare");
      if (o.why) return no(o.why);
      const r = settle(a, m, o.id);
      return say(r.says, r.gains, r.bad);
    }
    if (cmd === "cell" || cmd === "fill") {
      const day = p.day === "festivo" ? "festivo" : "feriale";
      const hs = (cmd === "fill" && Array.isArray(p.hours) ? p.hours : [p.h]).map(Number);
      if (!hs.length || hs.length > 24 || !hs.every((h) => Number.isInteger(h) && h >= 0 && h < 24)) return no("quell'ora non esiste");
      const c: Cell = p.s === null ? null : has(SHOWS, p.s) && has(GENRES, p.g) ? { s: p.s, g: p.g } : null;
      if (p.s !== null && !c) return no("scegli un programma e una musica");
      for (const h of hs) m.grid[day][h] = c;
      return say("");
    }
    if (cmd === "copy") { const f = p.from === "festivo" ? "festivo" : "feriale"; m.grid[f === "festivo" ? "feriale" : "festivo"] = m.grid[f].map((c) => (c ? { ...c } : null)); return say("Copiato."); }
    if (cmd === "power") {
      const n = Number(p.n);
      if (!Number.isInteger(n) || !POWERS[n]) return no("quella potenza non esiste");
      if (m.raid) return no("c'è la Guardia alla porta");
      if (n && !m.power) m.powerAt = now();
      m.power = n;
      if (n === 3) stat(a, "full");
      return say("");
    }
    if (cmd === "prudence") { const n = Number(p.n); if (!(PRUDENCE as readonly number[]).includes(n)) return no("scegli una soglia dalla lista"); m.prudence = n; if (m.quiet && (!n || m.ring < n)) (m.quiet = false), (m.powerAt = now()); return say(""); }
    if (cmd === "move") {
      if (!has(PLACES, p.id)) return no("quel posto non esiste");
      if (m.raid) return no("troppo tardi per traslocare: sono alla porta");
      if (p.id === "barca" && !PORTS.has(homeOf(a).city)) return no("qui non c'è il mare");
      if (p.id === m.place && m.ring < 20) return no("sei già qui, e nessuno ti cerca");
      const cost = p.id === "soffitta" ? 60 : PLACES[p.id].cost;
      const e = spend(a, m, m.place === "roulotte" ? Math.round(cost / 2) : cost);
      if (e) return no(e);
      m.place = p.id;
      m.ring = Math.round(m.ring * 0.25);
      m.seed = hash(`${a.id}:${now()}`);
      if (m.quiet && m.ring <= CALM) (m.quiet = false), (m.powerAt = now());
      m.book.moves += 1;
      stat(a, "move");
      stat(a, `place:${p.id}`);
      line(m, `Nuovo posto: ${PLACES[p.id].label}`, "info");
      return say(pick(MOVE_SAY), ["il cerchio si allarga"]);
    }
    if (cmd === "decoy") {
      if (m.decoyAt > now()) return no("l'esca di prima è ancora accesa");
      if (m.ring < 10) return no("nessuno ti cerca: sarebbe sprecata");
      const e = spend(a, m, DECOY.cost);
      if (e) return no(e);
      m.ring = Math.max(0, m.ring - DECOY.ring);
      m.decoyAt = now() + DECOY.wait * H;
      m.decoyUntil = now() + 6 * H;
      m.book.decoys += 1;
      if (m.quiet && m.ring <= CALM) (m.quiet = false), (m.powerAt = now());
      stat(a, "decoy");
      return say(DECOY_SAY, [`−${fmtCr(DECOY.cost)}`, "il cerchio si allarga"]);
    }
    if (cmd === "lookout") {
      const r = helper(a);
      if (m.day.lookout) return no("per oggi c'è già qualcuno alla finestra");
      if (!r) return no("in città nessuno si fida abbastanza, o nessuno può adesso");
      m.day.lookout = true;
      m.ring = Math.max(0, m.ring - LOOKOUT.ring);
      people.addTrust(a, r.id, 1);
      if (m.quiet && m.ring <= CALM) (m.quiet = false), (m.powerAt = now());
      stat(a, "lookout");
      return say(pick(LOOKOUT_SAY).replace("{p}", r.name), ["il cerchio si allarga", `${r.name}: fiducia +1`]);
    }
    if (cmd === "kit") {
      if (!has(KIT, p.id)) return no("attrezzo sconosciuto");
      const next = KIT[p.id].steps[m.kit[p.id] + 1];
      if (!next) return no("di meglio non ce n'è");
      const e = spend(a, m, next.cost);
      if (e) return no(e);
      m.kit[p.id] += 1;
      stat(a, "kit");
      return say(next.note, [`−${fmtCr(next.cost)}`]);
    }
    if (cmd === "short") { if (m.short) return no("le onde corte le hai già"); const e = spend(a, m, SHORT_COST); if (e) return no(e); m.short = true; stat(a, "short"); return say("Di notte, da stasera, ti sente anche chi sta dall'altra parte del mondo.", [`−${fmtCr(SHORT_COST)}`]); }
    if (cmd === "relay") {
      if (typeof p.drop === "string") { m.relays = m.relays.filter((c) => c !== p.drop); return say("Il ripetitore è smontato."); }
      const no2 = relayWhy(a, m);
      if (no2) return no(no2);
      const c = w.travel.cityNow(a)!;
      spend(a, m, RELAY_COST);
      m.relays.push(c);
      stat(a, "relay");
      return say(`Una scatola grigia su un tetto di ${c}: da stasera ripete tutto quello che dici.`, [`−${fmtCr(RELAY_COST)}`]);
    }
    if (cmd === "setup") {
      const k = p.k as SetKey;
      if (!SET_KEYS.includes(k) || !has(SETUP[k].opts, p.id)) return no("questo arredo non esiste");
      const o = SETUP[k].opts[p.id]!;
      if (o.cost && !m.owned.includes(`${k}.${p.id}`)) { const e = spend(a, m, o.cost); if (e) return no(e); m.owned.push(`${k}.${p.id}`); stat(a, "set"); }
      m.setup[k] = p.id;
      return say("");
    }
    if (cmd === "box") { const n = Math.floor(m.box); if (n < 1) return no("il barattolo è vuoto"); m.box -= n; a.credits += n; m.book.earned += n; game.bump(a, "earned", n); stat(a, "coins", n); return say("Monete, un bottone, e un biglietto con scritto: ancora.", [`+${fmtCr(n)}`]); }
    // ---- la redazione
    if (cmd === "check") { const x = desk(a, m).find((q) => q.key === p.key); if (!x || x.kind !== "voce") return no("questa notizia non ha bisogno di controlli"); if (x.checked !== null) return no("l'hai già controllata"); const e = spend(a, m, CHECK_COST); if (e) return no(e); m.checked[x.key] = x.truth; m.book.checked += 1; stat(a, "check"); return say(pick(x.truth ? CHECK_TRUE : CHECK_FALSE), [`−${fmtCr(CHECK_COST)}`], !x.truth); }
    if (cmd === "prepare") {
      if (!has(ANGLES, p.angle)) return no("scegli come raccontarla");
      if (m.edition.filter((e) => !e.aired).length >= EDITION_MAX) return no("tre notizie bastano: mandale in onda, prima");
      const x = desk(a, m).find((q) => q.key === p.key);
      if (!x) return no("questa notizia non c'è più");
      if (x.storage) { a.storage = a.storage.filter((s) => s.key !== x.storage); }
      m.edition.push({ key: x.key, kind: x.kind, text: x.text, angle: p.angle as Angle, aired: false, out: null, org: x.org, pid: x.pid, truth: x.truth });
      m.used.push(x.key);
      for (const k of Object.keys(m.checked)) if (!k.startsWith(`v:${today()}`)) delete m.checked[k];
      return say("");
    }
    // ---- la posta, gli ospiti, i dischi
    if (cmd === "letter") {
      const l = m.day.letters.find((x) => x.id === p.id && !x.done);
      const o = l && LETTERS.find((x) => x.id === l.id)!.opts.find((x) => x.id === p.opt);
      if (!l || !o) return no("a questa lettera hai già risposto");
      if (o.eff.cr && o.eff.cr < 0 && a.credits < -o.eff.cr) return no(`servono ${fmtCr(-o.eff.cr)}`);
      l.done = o.id;
      m.book.letters += 1;
      stat(a, "letter");
      stat(a, `mail:${l.id}`);
      return say(letterText(o.say, l), effect(a, m, l, o.eff));
    }
    if (cmd === "guest") {
      const g = view(a).guests.find((x) => x.id === p.pid);
      if (!g) return no("non vi conoscete abbastanza");
      if (g.why) return no(g.why);
      m.guest = { pid: g.id };
      m.day.guest = true;
      return say(pick(GUEST_YES), [`${g.name}: ${GUESTS[people.tradeOf(res(g.id)).id]!}`]);
    }
    if (cmd === "disc") {
      const c = w.travel.cityNow(a);
      const d = c && stallOf(m, c).find((x) => x.id === p.id);
      if (!d || d.sold) return no("quel disco non c'è più");
      const e = spend(a, m, d.cost);
      if (e) return no(e);
      m.day.stall.sold.push(d.id);
      return say("", [`−${fmtCr(d.cost)}`, give(a, m, d.id)]);
    }
    // ---- le altre stazioni
    if (cmd === "rival") {
      const k = p.k as RivalAct;
      const id = String(p.id ?? "");
      if (!has(RIVAL_ACTS, k)) return no("scegli che cosa fare");
      const other = state.me[id];
      if (other && id !== a.id && other.open) {
        if (k !== "saluta") return no("a una persona vera si scrive, o si manda un saluto");
        if (m.day.rel.includes(id)) return no("per oggi vi siete già parlati");
        m.day.rel.push(id);
        stat(a, "greet");
        line(other, `${m.name} ti ha dedicato un disco in diretta.`, "ok");
        for (const q of Object.keys(other.love)) other.love[q] = Math.min(100, other.love[q]! + 1);
        game.out.toast(id, `${m.name} ti ha dedicato un disco in diretta.`, "info");
        return say(`«E questo è per ${other.name}, che ci ascolta. Speriamo.»`);
      }
      const r = RIVALS.find((x) => x.id === id);
      if (!r) return no("quella stazione non esiste");
      const no2 = actWhy(m, id, k);
      if (no2) return no(no2);
      m.day.rel.push(id);
      const rel0 = m.rel[id] ?? 0;
      const gains: string[] = [];
      const shift = (n: number) => { m.rel[id] = clamp(rel0 + n, -100, 100); gains.push(`${r.name}: intesa ${sgn(n)}`); };
      if (k === "saluta") shift(rel0 < 0 ? 14 : 9), stat(a, "greet");
      if (k === "punge") {
        shift(-12);
        const back = Math.random() < 0.4;
        for (const q of Object.keys(m.love)) m.love[q] = clamp(m.love[q]! + (back ? -1 : 2.5), 0, 100);
        gains.push(back ? "tutti ascoltano meno volentieri" : "tutti ascoltano più volentieri");
        state.week.score[id] = Math.max(0, (state.week.score[id] ?? 0) * 0.97);
        m.book.duels += 1;
        stat(a, "duel");
        return say(back ? r.back : r.says.punge, gains, back);
      }
      if (k === "scambia") { shift(-10); const d = randomDisc(m, r.genres); if (d) gains.push(give(a, m, d)); stat(a, "swap"); }
      if (k === "gemella") { m.twins.push(id); shift(5); stat(a, "twin"); gains.push(`il tuo segnale arriva anche a ${r.city}`); }
      return say(r.says[k], gains);
    }
    // ---- la diretta
    if (cmd === "live") {
      const why = liveWhy(a, m);
      if (why) return no(why);
      const c = has(SHOWS, p.s) && has(GENRES, p.g) ? { s: p.s, g: p.g } : cellOf(a, m, now());
      if (!c) return no("scegli un programma");
      if (c.s === "silenzi") return no("i suoni della città si registrano: non c'è niente da condurre");
      m.live = { spec: liveSpec(Math.floor(Math.random() * 2 ** 31), c.s, c.g, m.kit), at: now() };
      return say("");
    }
    if (cmd === "liveEnd") {
      if (!m.live) return no("non c'è nessuna diretta");
      if (!isLiveInput(p.input)) return no("non si capisce che cosa è andato in onda");
      if (!dev() && now() - m.live.at < m.live.spec.secs * 800) return no("la diretta non è ancora finita");
      const { spec } = m.live;
      const r = judgeLive(spec, p.input);
      m.live = null;
      if (!isWhite(homeOf(a).x, now())) m.day.voice += 1;
      m.lived = { hour: hourN(), score: r.score, s: spec.s, g: spec.g };
      m.skill[spec.s] = (m.skill[spec.s] ?? 0) + 0.5 + r.score / 100;
      const b = m.book;
      const cuts = spec.cues.filter((c, i) => c.late && r.marks[i]).length;
      b.lives += 1; b.perfect += r.perfect; b.cues += r.marks.filter(Boolean).length; b.missed += r.marks.filter((x) => !x).length; b.cuts += cuts; b.green += Math.round(r.green * spec.secs);
      if (r.score > b.liveBest) b.liveBest = r.score;
      stat(a, "live"); stat(a, "perfect", r.perfect); stat(a, "cut", cuts); stat(a, "green", Math.round(r.green * spec.secs)); stat(a, `liveshow:${spec.s}`);
      if (r.score >= 75) stat(a, "good");
      if (r.score >= 92) stat(a, "top"), (a.fame += 2);
      if (r.marks.every(Boolean)) stat(a, "clean");
      if (localTime(homeOf(a).x, now()) < 5) stat(a, "nightlive");
      const tuned = audience(now()).get(a.id) ?? [];
      for (const x of tuned) m.love[x.r.id] = clamp((m.love[x.r.id] ?? 0) + (r.score - 35) / 12, 0, 100);
      const xp = 8 + Math.round(r.score / 5);
      const cr = Math.round(r.score * 0.9 + tuned.length * 1.5);
      a.xp += xp;
      m.box = Math.min(BOX_MAX, m.box + cr);
      line(m, `In diretta, ${SHOWS[spec.s].label}: ${r.score} su 100`, r.score >= 55 ? "ok" : "no");
      return say(pick(LIVE_SAY[r.score >= 92 ? "top" : r.score >= 70 ? "good" : r.score >= 45 ? "mid" : "bad"]), [`+${xp} XP`, `nel barattolo: ${fmtCr(cr)}`, ...(r.score >= 92 ? ["fama +2"] : [])], r.score < 35, r);
    }
    if (cmd === "liveQuit") { if (m.live) { m.live = null; m.day.voice += 1; } return say("Un disco lungo copre tutto."); }
    return no("comando sconosciuto");
  }

  // ---------------------------------------------------------------- il tempo che passa
  function pulse() {
    const h = hourN();
    // dopo una lunga pausa del server si recuperano al massimo sei ore
    if (h - state.hour > 6) state.hour = h - 6;
    while (state.hour < h) { hourEnds(state.hour * H + H / 2); state.hour += 1; dirty = true; }
  }
  game.onPulse.push(pulse);
  game.onairPulse = pulseOf;
  w.radio.air.stations = (city) => {
    const t = townByName.get(city)!;
    const at = now();
    const l = RIVALS.map((r) => ({ id: r.id, name: r.name, freq: r.freq, p: fade(gap(townByName.get(r.city)!, t), r.reach) }));
    for (const [id, m] of Object.entries(state.me)) { const a = game.agents.get(id); if (a && on(m) && cellOf(a, m, at)) l.push({ id, name: m.name, freq: m.freq, p: signal(a, m, t, at) }); }
    return l.filter((x) => x.p > 0.1).sort((x, y) => y.p - x.p);
  };

  function devAct(a: AgentDoc, m0: Me, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = p.reset ? meOf(a) : m0;
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.ring === "number") m.ring = p.ring;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (typeof p.letter === "string") mail(a, m, p.letter);
    if (p.fresh) newDay(a, m);
    if (typeof p.hours === "number") for (let i = 0; i < p.hours; i += 1) { m.powerAt = 0; hourEnds(now() - (p.hours - i) * H); }
    if (typeof p.at === "number") hourEnds(p.at);
    if (p.guard) guard(a, m);
    if (p.late && m.raid) (m.raid.until = 1), cool(a, m);
    if (p.week) weekEnds(weekN());
    if (p.pulse) pulse();
    dirty = true;
    return { ok: true, data: { m, week: state.week, prev: state.prev, news: desk(a, m), taste: typeof p.taste === "string" ? tasteOf(res(p.taste)) : null, air: typeof p.air === "string" ? w.radio.air.stations(p.air) : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "onair" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return Object.assign(hub, {
    save() {
      if (!dirty) return;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("onair", "state", state);
      dirty = false;
    },
    state, view, audience, hourEnds,
    /** Una storia sentita al telefono finisce sul tavolo della redazione. */
    hear(a: AgentDoc, text: string, who: string, pid: string) {
      const m = meOf(a);
      m.heard = [{ key: `t:${pid}:${now()}`, text, who, pid, at: now() }, ...(m.heard ?? [])].slice(0, 4);
      dirty = true;
      return m.open;
    },
  });
}
