// Le immagini a scansione lenta, all'opera (regole in shared/slow.ts, stazioni in server/slow-gen.ts, parole in server/slow-text.ts).
// Le stazioni e quello che mostrano sono uguali per tutti; le immagini di chi gioca girano davvero, e chi le riceve le vede con i suoi disturbi.
// Alla pagina arriva la descrizione della scena, perché è lei a disegnarla; le risposte alle letture restano qui.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installSite } from "./site.ts";
import type { installBlock } from "./block.ts";
import type { installPhoto } from "./photo.ts";
import type { installRobot } from "./robot.ts";
import type { Numbers } from "./numbers.ts";
import { fmtCr } from "../shared/rules.ts";
import { LEAK_IDS, PARTS, partOf, type Part, type Pic } from "../shared/photo.ts";
import { WEATHER, type Weather } from "../shared/crowd.ts";
import { shapeOf } from "../shared/robot.ts";
import { lonOf } from "../shared/air.ts";
import { sunOver } from "../shared/orbit.ts";
import { HF_HI, HF_LO, goodBand, kmApart, strengthAt, type Spot } from "../shared/hf.ts";
import {
  DAY, FATE_IDS, FIGURES, GEARS, GEAR_IDS, GOOD, GROUNDS, LINES, MODES, MODE_IDS, READ_IDS, SETS, SHOWS, SLANT_MAX, STEPS, TOPIC_IDS, TURN, at, clamp, dayOf, driftOf, frac, keysOf, linesOf, lookOf, mark, okHand, okNarrow, palLevel, rankOf, readsFor, rigOf, score, topicOf, turnOf, zoneOf,
  type Airing, type CaseCard, type Echo, type FateId, type GearId, type GroundId, type ModeId, type PalCard, type Play, type ReadId, type Shot, type Signal, type SlowPulse, type SlowReply, type SlowView, type Src, type StCard, type StId, type Station, type Subject, type Take, type TopicId,
} from "../shared/slow.ts";
import { kpAt, airAt, placeOf } from "./air-gen.ts";
import { localDay, RESIDENTS, residentById, TOWNS, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { streetPic } from "./photo-gen.ts";
import { dayAirings, hourOf, pieceOf, shotOf, stationById, stationsAt, subjectOn } from "./slow-gen.ts";
import { BUSY, CASES, COPIED, DECOY, FATE_SAYS, FIXED, FREE, GONE, LEFT, LEVEL_UP, MERGED, NIGHT, NIGHT_NO, PATCHED, PIECE, PIECES, PLACE_NO, PLACE_OK, POOR, READ_NO, READ_YES, ROOM, RUDE, SAYS, SENT, SHOW, SILENT, SNOWED, TAKEN, TOPIC_ASK, TWIN_YES, UNFIXED, WHOLE, WHY } from "./slow-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Know = { at: number; n: number; best: number; cands: string[] | null; city: boolean; wait: number; twin: boolean; last: number };
type Pal = { pts: number; sent: number; got: number; last: number; day: number; topics: TopicId[]; says: string; deep: boolean };
type Tuning = Play & { key: string; st: StId | null; by: string | null; from: string | null; at: number; khz: number; city: string; t0: number; meet: boolean };
type Me = {
  open: boolean; gear: GearId[]; takes: Take[]; st: Record<StId, Know>; pals: Record<string, Pal>; echoes: Echo[]; mine: Shot[]; keys: string[]; claimed: string[]; decoys: string[]; pieces: string[]; cases: string[]; pts: number; n: number; play: Tuning | null;
  asked: { khz: number; free: boolean; until: number } | null; sentAt: number; day: { d: number; sent: number }; leave: { from: number; until: number; got: number } | null; leftAt: number; show: { week: number; take: string; pts: number } | null; lastShow: { place: number; title: string } | null; seenEcho: number; book: Record<string, number>; log: SlowView["log"];
  gone: Record<string, Gone>;
};
/** Quello che si sa di un'immagine buttata: se la si riprende è la stessa, non una nuova. */
type Gone = Pick<Take, "reads" | "wait" | "asked" | "hot"> & { at: number; fixed: boolean };
/** Le immagini di chi gioca, in giro per un giorno. */
type Aired = { id: string; aid: string; by: string; shot: Shot; mode: ModeId; khz: number; city: string; lat: number; lon: number; kw: number; at: number; heard: string[] };

const now = () => Date.now();
const MIN = 60_000, H = 3600_000, WEEK_MS = 7 * DAY;
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
const isIn = <T extends string>(l: readonly T[], k: unknown): k is T => typeof k === "string" && (l as readonly string[]).includes(k);
const dev = () => process.env.AETHER_DEV === "1";
const weekNow = () => Math.floor((now() - 4 * DAY) / WEEK_MS);
const fill = (t: string, o: Record<string, string>) => t.replace(/\{(\w)\}/g, (_, k: string) => o[k] ?? "");
const TOWN_LIST = TOWNS.map((t) => ({ city: t.city, lat: Math.round(t.lat * 10) / 10, lon: Math.round(lonOf(t.x) * 10) / 10 }));
const FLOOR = 0.12, SENDS = 14, REST = 2 * MIN, KEEP = { takes: 72, st: 90, pals: 90, echoes: 24 };
const PRIZES = [900, 600, 420, 260, 180, 120], RIVALS = 11;
const LOOKS: Weather[] = ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve"], PART_IDS = Object.keys(PARTS) as Part[];
const skyThen = (t: Town, ms: number) => lookOf(airAt(placeOf(t), ms).w);
/** I due argomenti che stanno a cuore a una persona: sempre gli stessi. */
const tasteOf = (r: Resident): TopicId[] => { const a = r.hobbies.includes("gatto") ? "gatti" as const : from(TOPIC_IDS, `${r.id}:gusto`), b = from(TOPIC_IDS.filter((t) => t !== a), `${r.id}:gusto2`); return [a, b]; };

export function installSlow(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; site: ReturnType<typeof installSite>; block: ReturnType<typeof installBlock>; photo: ReturnType<typeof installPhoto>; robot: ReturnType<typeof installRobot>; numbers: Numbers }) {
  const people = w.crowd.api, mine = new Map<string, Me>(), dirty = new Set<string>();
  const air: Aired[] = game.store.get<Aired[]>("slow", "world") ?? []; let airDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `ss:${k}`, n); };
  const first = (a: AgentDoc, k: string) => { if (a.counters[`ss:${k}`] === undefined) stat(a, k); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`ss:${k}`] ?? 0; if (n > c) game.bump(a, `ss:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const write = (m: Me, text: string) => { m.log.unshift({ at: now(), text }), (m.log.length = Math.min(m.log.length, 40)); };
  const touch = (a: AgentDoc) => { dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id); };
  const points = (a: AgentDoc, m: Me, n: number) => { const r = rankOf(m.pts); m.pts += n; if (rankOf(m.pts) > r) stat(a, "rank"); };
  const blank = (): Me => ({ open: false, gear: [], takes: [], st: {}, pals: {}, echoes: [], mine: [], keys: [], claimed: [], decoys: [], pieces: [], cases: [], pts: 0, n: 0, play: null, asked: null, sentAt: 0, day: { d: 0, sent: 0 }, leave: null, leftAt: 0, show: null, lastShow: null, seenEcho: 0, book: {}, log: [], gone: {} });
  function meOf(a: AgentDoc): Me { let m = mine.get(a.id); if (!m) mine.set(a.id, (m = { ...blank(), ...(game.store.get<Partial<Me>>("slow", a.id) ?? {}) })); return m; }
  const here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? w.shops.home(a);
  const spotOf = (t: Town): Spot => ({ lat: t.lat, lon: lonOf(t.x) });
  const callOf = (a: AgentDoc) => a.handle.toUpperCase().normalize("NFD").replace(/[^A-Z0-9 .-]/g, " ").trim().slice(0, 16) || "SENZA NOME";
  const heard = (t: Town, s: { lat: number; lon: number; kw: number }, khz: number, ms: number) => /* nella stessa città basta un filo */ kmApart(s, spotOf(t)) < 120 ? 0.86 : clamp(strengthAt(khz, s.kw, s, spotOf(t), ms, kpAt(ms)) - people.airNow(t).charge * 0.08);
  /** Dal Belvedere si riceve quando passa sopra casa, non attraverso il mondo. */
  const reach = (t: Town, s: Station, khz: number, ms: number) => (s.kind === "belvedere" ? (frac(`bel:${t.city}:${Math.floor(ms / TURN)}`) < 0.45 ? 0.45 + frac(`bel2:${t.city}:${Math.floor(ms / TURN)}`) * 0.5 : 0) : heard(t, s, khz, ms));

  // ---------------------------------------------------------------- chi si sente adesso
  type Sig = Signal & { x: Airing | null; s: Station | null; p: Aired | null };
  const sigId = (s: string) => `i${mark(s).toString(36)}`, takeKey = (x: Airing) => `${x.st}:${x.day}:${x.k}`;
  const onAt = (p: Aired, t: number) => { const t0 = Math.floor(p.at / TURN); return t - t0 <= 2 || frac(`${p.id}:${t}`) < 0.24; };
  function signals(a: AgentDoc, m: Me, ms = now()): Sig[] {
    const t = here(a), turn = Math.floor(ms / TURN), till = (turn + 1) * TURN, out: Sig[] = [], base = { x: null, s: null, p: null, st: null, by: null, meet: false, mode: null };
    const z = `chi:${t.city}:${Math.floor(ms / (40 * MIN))}`, day = sunOver(t.lat, lonOf(t.x), ms) > 5;
    for (let i = 0; i < 5 + (mark(z) % 4); i += 1) { const kind = from(["voce", "voce", "musica", "tasti", "disturbo"] as const, `${z}:${i}:k`), id = sigId(`${z}:${i}`), f = frac(`${z}:${i}:f`); out.push({ ...base, id, khz: Math.round((day ? 5500 + f * 12_000 : HF_LO + 100 + f * 9000) / 5) * 5, q: Math.round((0.2 + frac(`${z}:${i}:q`) * 0.7) * 100) / 100, kind, till, done: m.decoys.includes(id) }); }
    const best = new Map<number, Sig>();
    for (const x of dayAirings(dayOf(ms))) {
      if (x.turn !== turnOf(ms)) continue; const s = stationById(x.st)!, q = reach(t, s, x.khz, ms); if (q < FLOOR) continue; const k = m.st[s.id], tk = m.takes.find((y) => y.key === takeKey(x));
      const g: Sig = { id: sigId(`${t.city}:${takeKey(x)}`), khz: x.khz, q, kind: "immagine", till, st: k && k.n >= 1 ? s.id : null, by: null, done: Boolean(tk && score(tk.lines) >= 92), meet: s.meet, mode: k && k.n >= 2 ? s.mode : null, x, s, p: null };
      // al ritrovo si parla uno alla volta: si sente chi arriva più forte
      if (s.meet) { const o = best.get(x.khz); if (!o || q > o.q) best.set(x.khz, g); } else out.push(g);
    }
    for (const p of air) { if (p.aid === a.id || ms - p.at > DAY || !onAt(p, turn)) continue; const q = heard(t, p, p.khz, ms); if (q < FLOOR) continue; out.push({ ...base, id: sigId(`${t.city}:${p.id}`), khz: p.khz, q, kind: "immagine", till, by: p.by, done: m.takes.some((y) => y.key === p.id && score(y.lines) >= 92), p }); }
    return [...out, ...best.values()].sort((x, y) => x.khz - y.khz);
  }

  // ---------------------------------------------------------------- un'immagine entra
  function gotCase(a: AgentDoc, m: Me): CaseCard | null { const l = CASES.filter((c) => !m.cases.includes(c.id)); if (!l.length) return null; const c = pick(l); m.cases.push(c.id), stat(a, "case"), peak(a, "cases", m.cases.length); return c; }
  /** Un'immagine esce dal cassetto, ma di lei ci si ricorda per due giorni: finché la si può ancora ricevere. */
  function forget(m: Me, x: Take) {
    m.takes = m.takes.filter((y) => y !== x);
    const { reads, wait, asked, hot } = x, n = now();
    m.gone[x.key] = { at: n, reads, wait, asked, hot, fixed: x.fixed || Boolean(x.again) };
    m.gone = Object.fromEntries(Object.entries(m.gone).filter(([, g]) => n - g.at < 2 * DAY).sort(([, p], [, q]) => q.at - p.at).slice(0, 200));
  }
  function store(a: AgentDoc, m: Me, t: Omit<Take, "id" | "opts" | "fixed" | "seen" | "keep" | "reads" | "wait" | "asked" | "hot" | "about">, more: Partial<Take> = {}): Take {
    const was = m.gone[t.key], z = `${t.key}:${a.id}`, opts = t.sure ? [t.mode] : [t.mode, ...MODE_IDS.filter((x) => x !== t.mode && (MODES[x].order === "grigio") === (MODES[t.mode].order === "grigio")).sort((x, y) => frac(`${z}:${x}`) - frac(`${z}:${y}`)).slice(0, 3)].sort((x, y) => frac(`${z}:o:${x}`) - frac(`${z}:o:${y}`));
    const x: Take = { id: `t${(m.n += 1)}`, ...t, opts, fixed: false, seen: !t.auto, keep: false, reads: { ...was?.reads }, wait: was?.wait ?? 0, asked: was?.asked ?? false, hot: was?.hot ?? null, about: "", ...(was?.fixed ? { again: true } : {}), ...more }; m.takes.unshift(x);
    // il cassetto non è infinito: escono le più vecchie che nessuno ha voluto tenere
    while (m.takes.length > KEEP.takes) { const i = m.takes.findLastIndex((y, j) => j > 0 && !y.keep && !(y.hot && !y.hot.done) && m.show?.take !== y.id); forget(m, m.takes[i > 0 ? i : m.takes.length - 1]!); }
    if (was) return x;
    stat(a, "take"), count(m, "immagini"); if (t.auto && !t.pal) stat(a, "tape"); first(a, `turn:${Math.floor(turnOf(t.at) / 18)}`), first(a, `in:${t.city}`);
    return x;
  }
  /** Due ricezioni della stessa immagine si coprono i buchi a vicenda. */
  const merge = (x: Take, lines: number[], tint: number[], narrow: number[]) => { let up = 0; for (let i = 0; i < STEPS; i += 1) if (lines[i]! > x.lines[i]!) (up += lines[i]! - x.lines[i]!), (x.lines[i] = lines[i]!), (x.tint[i] = tint[i]!), (x.narrow[i] = narrow[i]!); return up; };
  const know = (a: AgentDoc, m: Me, s: Station): { k: Know; fresh: boolean } => {
    let k = m.st[s.id]; if (k) return { k, fresh: false }; k = m.st[s.id] = { at: now(), n: 0, best: 0, cands: s.city && s.odd !== "pagina" && !["ripetitore", "parati", "disturbo"].includes(s.kind) ? TOWNS.map((t) => t.city) : null, city: !s.city && !s.odd, wait: 0, twin: false, last: now() };
    stat(a, "station"), first(a, `kind:${s.kind}`), peak(a, "stations", Object.keys(m.st).length); const ids = Object.keys(m.st); if (ids.length > KEEP.st) { const old = ids.filter((i) => i !== s.id && !m.takes.some((t) => t.st === i)).sort((i, j) => m.st[i]!.last - m.st[j]!.last)[0]; if (old) delete m.st[old]; }
    return { k, fresh: true };
  };
  // di una stazione non si dice da dove né a che ora: è quello che c'è da capire guardando
  const aboutOf = (s: Subject, blind = false): string => { if (s.k !== "foto") return ""; const p = s.pic; return p.k === "tavolo" ? "" : blind ? (p.k === "cielo" ? "Un pezzo di cielo, sopra i tetti" : p.k === "bottega" ? "Dentro una bottega, da qualche parte" : "Una strada, da qualche parte") : `${p.city}, ${PARTS[partOf(p.h)]}`; };
  function addKeys(a: AgentDoc, m: Me, keys: string[]): number { let n = 0; for (const k of keys) if (!m.keys.includes(k) && SETS.some((s) => s.need.includes(k))) m.keys.push(k), (n += 1); if (n) stat(a, "square", n); for (const s of SETS) if (!m.claimed.includes(s.id) && keys.some((k) => s.need.includes(k)) && s.need.every((k) => m.keys.includes(k))) first(a, `full:${s.id}`); return n; }
  /** Raddrizzata: adesso si sa chi l'ha mandata, e va al suo posto. */
  function develop(a: AgentDoc, m: Me, x: Take): string[] {
    const gains: string[] = [], s = x.st ? stationById(x.st) : null, pts = score(x.lines); x.about = aboutOf(x.shot.s, Boolean(x.st) && !m.st[x.st!]?.city);
    if (x.again) return ["questa la conoscevi già"];
    if (s) {
      const { k, fresh } = know(a, m, s); k.n += 1, (k.last = now()), (k.best = Math.max(k.best, pts)); if (fresh) gains.push(cash(a, 50 + s.grade * 15)), write(m, s.call ? `Prima immagine di ${s.call}.` : "Un'immagine senza nominativo."); if (s.grade >= 4) stat(a, "rare"); if (s.odd) stat(a, `odd:${s.odd}`);
      if (s.odd === "pagina") { const p = pieceOf(s, dayOf(x.at), Number(x.key.split(":")[2])), key = `${p.net}:${p.i}`; if (p.net && !m.pieces.includes(key)) { m.pieces.push(key), stat(a, "piece"); if ([0, 1, 2].every((i) => m.pieces.includes(`${p.net}:${i}`))) { const nm = w.numbers.gift(a, p.net); stat(a, "page"), gains.push(nm ? fill(PIECES, { k: nm }) : "una pagina di codice intera"); } else gains.push(pick(PIECE)); } }
      points(a, m, s.grade >= 4 ? 3 : 1);
    }
    first(a, `mode:${x.mode}`), first(a, `flaw:${x.shot.flaw}`), first(a, `frame:${x.shot.frame}`), first(a, `topic:${topicOf(x.shot.s)}`), stat(a, "fix"); if (pts >= 85) stat(a, "clean"); if (x.shot.gen) stat(a, "copyof");
    if (pts >= GOOD) { const n = addKeys(a, m, keysOf({ shot: x.shot, mode: x.mode, kind: s?.kind ?? null, grade: s?.grade ?? null })); if (n) gains.push(n === 1 ? "una casella in più nelle serie" : `${n} caselle in più nelle serie`), points(a, m, n); }
    gains.push(xp(a, Math.round(6 + pts / 8)));
    // qualcuno la rivuole: chi si riconosce, o chi ha dimenticato una cosa sul tavolo
    const p = x.shot.s.k === "foto" ? x.shot.s.pic : null, z = `${x.key}:${a.id}:rivuole`;
    if (p && !x.pal && !x.by) { const leak = (p.items ?? []).some((i) => (LEAK_IDS as string[]).includes(i)), who = leak ? (s?.pid ? residentById.get(s.pid) : from(RESIDENTS.filter((r) => r.city === p.city), z)) : p.who.length && frac(z) < 0.14 ? residentById.get(p.who[0]!.id) : null; if (who) x.hot = { pid: who.id, name: who.name, why: from(WHY[leak ? "cosa" : "persona"], z), until: now() + 3 * DAY, done: null }, stat(a, "hot"); }
    return gains;
  }

  // ---------------------------------------------------------------- il tempo che passa
  function palOf(a: AgentDoc, m: Me, id: string): Pal { let p = m.pals[id]; if (!p) { p = m.pals[id] = { pts: 0, sent: 0, got: 0, last: now(), day: 0, topics: [], says: "", deep: false }; stat(a, "pal"), peak(a, "pals", Object.keys(m.pals).length); const ids = Object.keys(m.pals); if (ids.length > KEEP.pals) delete m.pals[ids.filter((i) => i !== id).sort((i, j) => m.pals[i]!.pts - m.pals[j]!.pts || m.pals[i]!.last - m.pals[j]!.last)[0]!]; } return p; }
  const autoHand = (seed: string, k = 0.36) => driftOf(seed).map((v, i) => clamp(v + (frac(`${seed}:mano:${i}`) - 0.5) * k, -1.5, 1.5));
  const zeros = () => Array.from({ length: STEPS }, () => 0);
  function turn(a: AgentDoc, m: Me) {
    const n = now(), d = localDay(w.shops.home(a).x, n); if (m.day.d !== d) (m.day = { d, sent: 0 }), dirty.add(a.id); if (m.play && n > m.play.t0 + 30 * MIN) m.play = null; if (m.asked && n > m.asked.until) m.asked = null;
    // la bobina della notte
    if (m.leave && n >= m.leave.until) {
      const l = m.leave, t = here(a), got: { x: Airing; s: Station; q: number }[] = []; m.leave = null, dirty.add(a.id);
      for (let ms = l.from; ms < l.until; ms += TURN) { let top: (typeof got)[number] | null = null; for (const x of dayAirings(dayOf(ms))) { if (x.turn !== turnOf(ms)) continue; const s = stationById(x.st)!; if (!s.meet || m.gone[takeKey(x)] || m.takes.some((y) => y.key === takeKey(x))) continue; const q = reach(t, s, x.khz, at(x.day, x.turn) + TURN / 2); if (q >= 0.2 && (!top || q > top.q)) top = { x, s, q }; } if (top) got.push(top); }
      const max = rigOf(m.gear).tapes, take = got.sort((p, q) => q.q - p.q).slice(0, max); for (const { x, s, q } of take) { const seed = `notte:${takeKey(x)}:${a.id}`, r = linesOf(seed, autoHand(seed), zeros(), q, s.mode, rigOf(m.gear)); store(a, m, { key: takeKey(x), shot: shotOf(s, x.day, x.k), st: s.id, by: null, pal: null, at: at(x.day, x.turn), khz: x.khz, city: t.city, mode: s.mode, sure: true, ...r, narrow: zeros(), slant: s.slant, shift: 0, auto: true }); }
      stat(a, "night"), write(m, take.length ? pick(NIGHT) : NIGHT_NO);
    }
    for (const x of m.takes) if (x.hot && !x.hot.done && x.hot.until < n) (x.hot = null), write(m, GONE), dirty.add(a.id);
    // la mostra della settimana passata
    if (m.show && m.show.week < weekNow()) { const s = m.show, place = placeAt(s.week, s.pts), t = showOf(s.week); m.show = null, (m.lastShow = { place, title: t.title }), dirty.add(a.id), stat(a, "shown"); if (place === 1) stat(a, "won"); if (place <= 3) stat(a, "podium"); if (place <= PRIZES.length) cash(a, PRIZES[place - 1]!); a.xp += Math.max(10, 90 - place * 8), points(a, m, Math.max(1, 8 - place)), write(m, fill(place === 1 ? SHOW.first : SHOW.won, { n: String(place), t: t.title })); }
  }
  const showOf = (week: number) => SHOWS[((week % SHOWS.length) + SHOWS.length) % SHOWS.length]!;
  const placeAt = (week: number, pts: number) => 1 + Array.from({ length: RIVALS }, (_, i) => 38 + frac(`mostra:${week}:${i}`) * 88).filter((x) => x > pts).length;
  const showPts = (x: Take) => { const s = x.st ? stationById(x.st) : null; return score(x.lines) * 0.75 + (s?.grade ?? 2) * 6 + Object.keys(x.reads).length * 4 + (x.shot.gen ? -6 : 4) + frac(`${x.key}:gusto`) * 10; };

  // ---------------------------------------------------------------- quello che si vede
  function srcsOf(a: AgentDoc, m: Me): Src[] {
    const t = here(a), ms = now(), h = hourOf(t, ms), sky = people.airNow(t).w, day = localDay(t.x, ms), z = `mia:${a.id}:${day}:${Math.floor(h)}`, out: Src[] = [];
    const street = streetPic(t.city, h, day, sky, z, []); out.push({ id: "cielo", label: "Il cielo di qui", s: { k: "foto", pic: { ...street, k: "cielo", x: 120, seed: mark(`tetto:${t.city}`) % 9973 } } }, { id: "strada", label: "La strada qui sotto", s: { k: "foto", pic: street } });
    const rm = game.robPulse?.(a)?.open ? w.robot.meOf(a) : null, shape = rm ? shapeOf(rm.body, "sereno") : null; if (shape) out.push({ id: "robot", label: "Il robot, in posa", s: { k: "robot", shape, ground: "raggi" } });
    out.push({ id: "stanza", label: "La tua stanza", s: roomOf(a) });
    for (const x of (w.photo.state.me[a.id]?.roll ?? []).slice(0, 12)) if (x.pic.k !== "tessere") out.push({ id: `f:${x.id}`, label: x.pic.k === "tavolo" ? "Dal telefono: un tavolo" : `Dal telefono: ${x.pic.city}`, s: { k: "foto", pic: x.pic } });
    for (const x of m.takes.filter((y) => y.fixed && score(y.lines) >= GOOD && y.shot.s.k !== "stanza").slice(0, 6)) out.push({ id: `r:${x.id}`, label: "Una ricevuta, da ripassare", s: x.shot.s });
    return out;
  }
  function roomOf(a: AgentDoc): Subject { const t = w.shops.home(a), rm = game.robPulse?.(a)?.open ? w.robot.meOf(a) : null; return { k: "stanza", room: { city: t.city, hour: hourOf(t, now()), sky: people.airNow(t).w, use: w.block.useOf(a.id), look: w.block.lookOf(a.id), day: localDay(t.x, now()), bot: rm ? shapeOf(rm.body, "sereno") : null } }; }
  function stCard(m: Me, id: StId): StCard | null {
    const s = stationById(id), k = m.st[id]; if (!s || !k) return null; const seen = k.n >= 3;
    return { id, call: s.call, seed: s.seed, kind: s.kind, grade: s.grade, mode: s.mode, flaw: s.flaw, takes: k.n, best: k.best, slant: s.slant, cands: k.city ? null : k.cands?.length ?? null, candList: !k.city && k.cands && k.cands.length <= 12 ? k.cands : [], place: KIND_PLACE(s), city: k.city ? s.city : null, lat: k.city && s.kind !== "belvedere" ? s.lat : null, lon: k.city && s.kind !== "belvedere" ? s.lon : null, wait: k.wait > now() ? k.wait : 0, rule: seen ? s.rule : null, turns: seen ? s.turns : [], khz: s.meet ? 0 : s.khz, pid: k.city ? s.pid : null, twin: k.twin ? s.twin : null, last: k.last, state: now() < s.dies ? "in onda" : "in silenzio" };
  }
  const KIND_PLACE = (s: Station) => (s.city || s.odd ? null : ({ polo: "la base Meridiana, in Antartide", nave: "una nave, in mezzo all'oceano", belvedere: "il Belvedere, sopra le nostre teste", spedizione: "una spedizione, lontano da tutto" } as Record<string, string>)[s.kind] ?? null);
  function palCard(id: string, p: Pal): PalCard | null { const r = residentById.get(id); if (!r) return null; return { id, name: r.name, face: r.sex, city: people.townOf(r).city, trade: people.tradeOf(r).label, pts: p.pts, level: palLevel(p.pts), sent: p.sent, got: p.got, likes: tasteOf(r).filter((t) => p.topics.includes(t)), last: p.last, says: p.says }; }
  function view(a: AgentDoc): SlowView {
    const m = meOf(a); turn(a, m); const n = now(), t = here(a), sp = spotOf(t), kp = kpAt(n), wk = weekNow(), sh = showOf(wk);
    return {
      now: n, city: t.city, hour: hourOf(t, n), w: people.airNow(t).w, kp, aboard: !w.travel.cityNow(a), credits: a.credits, handle: a.handle, call: callOf(a), band: goodBand(sp, n, kp), gear: m.gear, rig: rigOf(m.gear), signals: signals(a, m).map(({ x: _x, s: _s, p: _p, ...g }) => g), takes: m.takes, stations: Object.keys(m.st).map((id) => stCard(m, id)).filter((x): x is StCard => Boolean(x)).sort((x, y) => y.last - x.last),
      pals: Object.entries(m.pals).map(([id, p]) => palCard(id, p)).filter((x): x is PalCard => Boolean(x)).sort((x, y) => y.pts - x.pts || y.last - x.last), echoes: m.echoes, srcs: srcsOf(a, m), asked: m.asked, sent: m.day.sent, sentMax: SENDS, rest: Math.max(0, m.sentAt + REST - n), leave: m.leave, canLeave: !m.leave && n - m.leftAt > 10 * H,
      keys: m.keys, claimed: m.claimed, show: { week: wk, title: sh.title, topic: sh.topic, until: (wk + 1) * WEEK_MS + 4 * DAY, mine: m.show?.week === wk ? { take: m.show.take, pts: Math.round(m.show.pts), place: placeAt(wk, m.show.pts) } : null, last: m.lastShow }, cases: m.cases.map((id) => CASES.find((c) => c.id === id)!).filter(Boolean), casesAll: CASES.length, pts: m.pts, rank: rankOf(m.pts), book: m.book, log: m.log, alive: stationsAt(n).length, towns: TOWN_LIST,
    };
  }

  // ---------------------------------------------------------------- leggere
  /** Le possibilità e la risposta giusta. Nessuna delle due dipende dal caso: riaprire la domanda non la cambia. */
  function quizOf(m: Me, x: Take, r: ReadId): { opts: NonNullable<SlowReply["quiz"]>["opts"]; right: string; tap?: boolean } | null {
    const p = x.shot.s.k === "foto" ? x.shot.s.pic : null, z = `${x.key}:${r}`, mix = <T extends { id: string }>(l: T[]) => l.sort((a, b) => frac(`${z}:${a.id}`) - frac(`${z}:${b.id}`));
    if (!readsFor(x.shot, x.st ? Object.keys(m.st).length : 0).includes(r)) return null;
    if (r === "luce") return { opts: PART_IDS.map((k) => ({ id: k, label: PARTS[k] })), right: partOf(p!.h) };
    if (r === "tempo") return { opts: LOOKS.map((k) => ({ id: k, label: WEATHER[k] })), right: lookOf(p!.w) };
    if (r === "strada") { const l = [p!.city, ...TOWNS.map((t) => t.city).filter((c) => c !== p!.city).sort((a, b) => frac(`${z}:${a}`) - frac(`${z}:${b}`)).slice(0, 3)]; return { opts: mix(l.map((c) => ({ id: c, label: c, pic: streetPic(c, 13, 0, "sereno", `rif:${c}`, []) }))), right: p!.city }; }
    if (r === "copie") return { opts: ["Nessuna: è l'originale", "Una", "Due", "Tre o più"].map((label, i) => ({ id: String(i), label })), right: String(Math.min(3, x.shot.gen)) };
    if (r === "ritocco") return { opts: [{ id: "intera", label: "Nessuno l'ha toccata" }], right: x.shot.patch ? "" : "intera", tap: true };
    if (r === "fondo") return { opts: ["Nel rosso", "Nel verde", "Nel blu"].map((label, i) => ({ id: String(i), label })).concat({ id: "no", label: "Da nessuna parte" }), right: x.shot.under ? String(x.shot.under.ch) : "no" };
    // l'inclinazione: si confronta con le altre stazioni del cassetto
    const s = x.st ? stationById(x.st) : null; if (!s) return null; const twins = Object.keys(m.st).filter((id) => id !== s.id && Math.abs((stationById(id)?.slant ?? 9) - s.slant) < 0.004), rest = Object.keys(m.st).filter((id) => id !== s.id && !twins.includes(id)).sort((a, b) => frac(`${z}:${a}`) - frac(`${z}:${b}`)), l = [...twins.slice(0, 1), ...rest].slice(0, 3);
    return { opts: [...mix(l.map((id) => ({ id, label: stationById(id)!.call || "senza nominativo", slant: stationById(id)!.slant }))), { id: "no", label: "Nessuna di queste" }], right: twins[0] ?? "no" };
  }
  function narrowDown(a: AgentDoc, m: Me, x: Take, r: ReadId): string[] {
    const s = x.st ? stationById(x.st) : null, k = s ? m.st[s.id] : null, p = x.shot.s.k === "foto" ? x.shot.s.pic : null; if (!s || !k?.cands || k.city || !p || p.city !== s.city) return []; const ms = x.at + 5 * MIN, was = k.cands.length, home = townByName.get(p.city)!;
    const ok = (c: string) => { const t = townByName.get(c)!; return r === "luce" ? partOf(hourOf(t, ms)) === partOf(p.h) : r === "tempo" ? skyThen(t, ms) === lookOf(p.w) : r === "strada" ? kmApart(spotOf(t), spotOf(home)) < 4200 : true; };
    k.cands = k.cands.filter((c) => c === s.city || ok(c)); const n = k.cands.length; return n < was ? [n === 1 ? "resta una città sola" : `restano ${n} città su ${was}`] : [];
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error }), m = meOf(a);
    if (p.dev && dev()) return devAct(a, m, p);
    turn(a, m);
    const say = (says: string, gains: string[] = [], more: Partial<SlowReply> = {}): R => (touch(a), { ok: true, data: { says, gains, ...more, view: view(a) } satisfies SlowReply });
    const x = typeof p.id === "string" ? m.takes.find((t) => t.id === p.id) : undefined;
    switch (p.cmd) {
      case "view": { if (p.open) { first(a, "open"); if (!m.open) m.open = true; dirty.add(a.id); } if (p.seen) { for (const t of m.takes) t.seen = true; m.seenEcho = now(), dirty.add(a.id); } return say(""); }
      case "buy": { if (!isIn(GEAR_IDS, p.id)) return no("quell'attrezzo non esiste"); if (m.gear.includes(p.id)) return no("ce l'hai già"); const g = GEARS[p.id]; if (a.credits < g.cost) return no(`servono ${fmtCr(g.cost)}`); cash(a, -g.cost), m.gear.push(p.id), stat(a, "gear"), peak(a, "gears", m.gear.length); return say(g.note); }
      case "tune": {
        const g = signals(a, m).find((s) => s.id === p.id); if (!g) return no("lì, adesso, non c'è più nessuno"); const t = here(a), ms = now();
        if (g.kind !== "immagine") { if (!m.decoys.includes(g.id)) m.decoys = [g.id, ...m.decoys].slice(0, 60), stat(a, "decoy"); return say(pick(DECOY[g.kind])); }
        const seed = `${g.id}:${a.id}:${(m.n += 1)}`, s = g.s, key = g.x ? takeKey(g.x) : g.p!.id, tail = g.x ? { ...g.x } : null; let shot = s ? shotOf(s, tail!.day, tail!.k) : g.p!.shot, st: StId | null = s?.id ?? null, k = key;
        if (s?.odd === "eco" && m.mine.length > 1) shot = { ...m.mine[1]!, head: "", frame: "nuda", gen: 1 };
        // una volta ogni tanto, dopo tante immagini, ne arriva una che nessuno ha trasmesso
        if (!s?.meet && s && (a.counters["ss:take"] ?? 0) >= 25 && !a.counters["ss:room"] && frac(`${key}:${a.id}:stanza`) < 0.05) (shot = { s: roomOf(a), frame: "nuda", head: "", flaw: "niente", gen: 0, patch: null, under: null, seed: 7 }), (st = null), (k = `stanza:${a.id}`);
        const sure = g.q > 0.3 && frac(`${seed}:testa`) < 0.72, slant = k !== key ? 0.4 : s?.slant ?? Math.round((frac(`${g.p!.aid}:storta`) - 0.5) * 1.4 * 1000) / 1000;
        const pl: Tuning = { sig: g.id, seed, q: g.q, shot, mode: s?.mode ?? g.p!.mode, sure, late: 0, slant, shift: sure ? 0 : 24 + (mark(`${seed}:giro`) % 190), call: s && m.st[s.id] ? s.call : g.p?.by ?? "", key: k, st, by: g.p?.by ?? null, from: g.p?.id ?? null, at: tail ? at(tail.day, tail.turn) : ms, khz: g.khz, city: t.city, t0: ms, meet: g.meet };
        m.play = pl, stat(a, "tune"); const { sig, q, mode, late, shift, call } = pl; return say("", [], { play: { sig, seed, q, shot, mode, sure, late, slant, shift, call } });
      }
      case "take": {
        const c = m.play; if (!c) return no("la trasmissione è finita"); if (!okHand(p.hand) || !okNarrow(p.narrow)) return no("sullo schermo non c'è niente"); m.play = null;
        const r = linesOf(c.seed, p.hand, p.narrow, c.q, c.mode, rigOf(m.gear)), pts = score(r.lines), old = m.takes.find((t) => t.key === c.key); if (c.by) { const src = air.find((q) => q.id === c.from); if (src && !src.heard.includes(a.id)) { src.heard.push(a.id), (airDirty = true); const o = game.agents.get(src.aid); if (o) { const om = meOf(o), q = here(a); om.echoes.unshift({ id: `e${(om.n += 1)}`, at: now(), who: a.handle, pid: null, city: q.city, km: Math.round(kmApart(src, spotOf(q))), q: c.q, lines: r.lines, mode: c.mode, says: "", shot: src.shot, liked: false, player: true }), (om.echoes.length = Math.min(om.echoes.length, KEEP.echoes)), stat(o, "seenby"), touch(o), game.out.toast(o.id, "Qualcuno in rete ha ricevuto una tua immagine.", "ok"); } } stat(a, "peer"); }
        if (pts < 14) return stat(a, "snow"), say(pick(SNOWED), [], { bad: true });
        if (old) { const was = score(old.lines), up = merge(old, r.lines, r.tint, p.narrow as number[]); if (up > 0.2) stat(a, "merge"); const gains = up > 0 ? [`da ${was} a ${score(old.lines)} su cento`] : []; if (old.fixed && was < GOOD && score(old.lines) >= GOOD) { const s = old.st ? stationById(old.st) : null, n = addKeys(a, m, keysOf({ shot: old.shot, mode: old.mode, kind: s?.kind ?? null, grade: s?.grade ?? null })); if (n) gains.push(n === 1 ? "una casella in più nelle serie" : `${n} caselle in più nelle serie`); } return say(pick(up > 0.2 ? MERGED : SNOWED), gains, { take: old.id }); }
        const known = Boolean(m.gone[c.key]), t = store(a, m, { key: c.key, shot: c.shot, st: c.st, by: c.by, pal: null, at: c.at, khz: c.khz, city: c.city, mode: c.mode, sure: c.sure, ...r, narrow: p.narrow as number[], slant: c.slant, shift: c.shift, auto: false }); if (known) return say(pick(pts >= 40 ? TAKEN : SNOWED), ["questa la conoscevi già"], { take: t.id }); if (pts >= 95) stat(a, "perfect"); if (c.q < 0.28 && pts >= GOOD) stat(a, "faint"); if (!c.sure) stat(a, "late"); if ((p.narrow as number[]).every((n) => !n) && pts >= 80) stat(a, "wide");
        const s = c.st ? stationById(c.st) : null; if (s && s.kind !== "belvedere") { const km = kmApart(s, spotOf(here(a))); count(m, "km", Math.round(km)); if (km > 9000) stat(a, "far"); } if (c.key.startsWith("stanza:")) stat(a, "room"), write(m, ROOM);
        return say(c.key.startsWith("stanza:") ? ROOM : pick(pts >= 40 ? TAKEN : SNOWED), [xp(a, Math.round(3 + pts / 14))], { take: t.id, got: Math.random() < 0.1 ? gotCase(a, m) : null });
      }
      case "fix": {
        if (!x) return no("quell'immagine non c'è più"); if (x.fixed) return no("è già dritta"); if (!isIn(MODE_IDS, p.mode) || !x.opts.includes(p.mode)) return no("scegli uno dei formati proposti"); const sl = Number(p.slant), sh = Number(p.shift); if (!Number.isFinite(sl) || Math.abs(sl) > SLANT_MAX || !Number.isFinite(sh)) return no("quella misura non esiste");
        const off = Math.abs((((sh - x.shift) % 240) + 360) % 240 - 120); stat(a, "try"); if (p.mode !== x.mode) return stat(a, "mismode"), say(UNFIXED.mode, [], { bad: true }); if (Math.abs(sl - x.slant) > rigOf(m.gear).true_) return say(UNFIXED.slant, [], { bad: true }); if (off > 10) return say(UNFIXED.shift, [], { bad: true });
        x.fixed = true, (x.seen = true); if (!x.sure && !x.again) stat(a, "guess"); const gains = develop(a, m, x); return say(score(x.lines) >= GOOD ? pick(FIXED) : POOR, gains, { take: x.id, got: !x.again && Math.random() < 0.16 ? gotCase(a, m) : null });
      }
      case "ask": {
        if (!x) return no("quell'immagine non c'è più"); if (x.asked) return no("l'hai già chiesta: ce ne vuole un'altra"); if (!x.st && !x.by) return no("nessuno, al ritrovo, l'ha vista passare"); if (score(x.lines) >= 92) return no("più intera di così non diventa"); const pal = Object.values(m.pals).some((q) => palLevel(q.pts) >= 2), cost = pal ? 0 : 60; if (a.credits < cost) return no(`servono ${fmtCr(cost)}`); if (cost) cash(a, -cost);
        x.asked = true, stat(a, "ask"); const was = score(x.lines), z = `${x.key}:${a.id}:copia`; merge(x, Array.from({ length: STEPS }, (_, i) => Math.round((0.35 + frac(`${z}:${i}`) * 0.65) * 100) / 100), zeros(), zeros()); const s = x.st ? stationById(x.st) : null, gains = [`da ${was} a ${score(x.lines)} su cento`]; if (x.fixed && was < GOOD && score(x.lines) >= GOOD) { const n = addKeys(a, m, keysOf({ shot: x.shot, mode: x.mode, kind: s?.kind ?? null, grade: s?.grade ?? null })); if (n) gains.push(n === 1 ? "una casella in più nelle serie" : `${n} caselle in più nelle serie`); }
        return say(pick(COPIED), gains, { take: x.id });
      }
      case "keep": { if (!x) return no("quell'immagine non c'è più"); if (!x.keep && m.takes.filter((t) => t.keep).length >= 40) return no("la parete è piena: togline una"); x.keep = !x.keep; if (x.keep) stat(a, "wall"); return say(x.keep ? "Appesa alla parete, con uno spillo rosso." : "Tolta dalla parete. Resta un quadratino più chiaro."); }
      case "bin": { if (!x) return no("quell'immagine non c'è più"); if (m.show?.take === x.id) return no("è alla mostra: non si può buttare"); if (x.hot && !x.hot.done) return no("qualcuno la rivuole: prima decidi"); forget(m, x); if (!x.again) stat(a, "bin"); return say("Nel cestino. Le immagini cadono piano, anche quelle."); }
      case "read": {
        if (!x?.fixed) return no("prima va raddrizzata"); if (!isIn(READ_IDS, p.read)) return no("quella strada non c'è"); if (x.reads[p.read]) return no("quella domanda ha già una risposta"); if (score(x.lines) < 25) return no("c'è troppa neve per leggerci qualcosa"); const q = quizOf(m, x, p.read); if (!q) return no("su questa immagine non ha senso"); return say("", [], { quiz: { read: p.read, opts: q.opts, tap: q.tap } });
      }
      case "answer": {
        if (!x?.fixed) return no("prima va raddrizzata"); if (!isIn(READ_IDS, p.read)) return no("quella strada non c'è"); if (x.reads[p.read]) return no("quella domanda ha già una risposta"); if (x.wait > now()) return no("riposa gli occhi un momento, poi si riprova"); const r = p.read, q = quizOf(m, x, r); if (!q) return no("su questa immagine non ha senso");
        const pt = x.shot.patch, px = Number(p.x), py = Number(p.y), hit = r === "ritocco" && pt && p.pick === undefined && px >= pt.x - 8 && px <= pt.x + pt.w + 8 && py >= pt.y - 8 && py <= pt.y + pt.h + 8, ok = r === "ritocco" && pt ? Boolean(hit) : p.pick === q.right; stat(a, "readtry");
        if (!ok) { x.wait = now() + (m.gear.includes("lampada") ? 90_000 : 4 * MIN), stat(a, "misread"); return say(READ_NO[r], [], { bad: true }); }
        x.reads[r] = q.right || "toccata", stat(a, "read"), stat(a, `read:${r}`), addKeys(a, m, [`r:${r}`]), points(a, m, 2); if (Object.keys(x.reads).length >= readsFor(x.shot, x.st ? 9 : 0).length) stat(a, "allread");
        const gains = [xp(a, 16), ...narrowDown(a, m, x, r)]; let says = pick(READ_YES[r]), under: SlowReply["under"];
        if (r === "ritocco") { if (pt) stat(a, "patch"), addKeys(a, m, ["patch"]), gains.push(cash(a, 140)), (says = fill(pick(PATCHED), { s: people.secret(a) })); else says = WHOLE; }
        if (r === "fondo") { if (x.shot.under) { under = x.shot.under.t, stat(a, "under"), addKeys(a, m, ["under"]); const town = here(a), doors = w.site.doors(a, town.city), node = doors.length ? from(doors, `${x.key}:sede`) : null; if (node) w.site.tip(a, node.id, "pianta", 48 * H), gains.push(`c'è disegnata la pianta di ${node.name}`); else gains.push(cash(a, 200)); } else says = WHOLE; }
        if (r === "firma" && q.right !== "no") { const s = stationById(x.st!)!, o = stationById(q.right)!; m.st[s.id]!.twin = true; if (m.st[o.id]) m.st[o.id]!.twin = o.twin === s.id; stat(a, "twin"), gains.push(cash(a, 260)); if (s.pid === null && o.pid && m.st[s.id]!.cands) m.st[s.id]!.cands = m.st[s.id]!.cands!.slice(); says = fill(TWIN_YES, { k: s.call || "Chi non ha nominativo", j: o.call || "chi non ha nominativo" }); }
        return say(says, gains, { take: x.id, under, got: Math.random() < 0.2 ? gotCase(a, m) : null });
      }
      case "place": {
        const s = typeof p.st === "string" ? stationById(p.st) : null, k = s ? m.st[s.id] : null; if (!s || !k) return no("quella stazione non è nel cassetto"); if (k.city) return no("il posto lo sai già"); if (!k.cands) return no("questa non si lascia trovare"); if (k.cands.length > 12) return no("ci sono ancora troppe città possibili"); if (!k.cands.includes(String(p.city))) return no("quella città è già esclusa"); if (k.wait > now()) return no("prima serve un'altra immagine, o un po' di pazienza");
        if (p.city !== s.city) { k.cands = k.cands.filter((c) => c !== p.city), (k.wait = now() + 40 * MIN), stat(a, "misplace"); return say(PLACE_NO, [], { bad: true }); }
        k.city = true; for (const t of m.takes) if (t.st === s.id && t.fixed) t.about = aboutOf(t.shot.s); stat(a, "place"), first(a, `at:${s.city}`), points(a, m, 6), write(m, `${s.call || "Chi non ha nominativo"} trasmette da ${s.city}.`); const gains = [xp(a, 45), cash(a, 140 + s.grade * 50)]; if (s.pid) people.meet(a, s.pid, 8), palOf(a, m, s.pid).pts += 2, gains.push("un contatto in più in rubrica"); return say(PLACE_OK, gains, { got: Math.random() < 0.5 ? gotCase(a, m) : null });
      }
      case "fate": {
        if (!x?.hot || x.hot.done) return no("questa non la rivuole nessuno"); if (!isIn(FATE_IDS, p.pick)) return no("quella scelta non c'è"); const f: FateId = p.pick, h = x.hot, gains: string[] = []; h.done = f, stat(a, "fate"), first(a, `fate:${f}`), stat(a, `end:${f}`), points(a, m, 2); const eth = (n: number) => { a.ethics = clamp(a.ethics + n, -100, 100); };
        if (f === "tieni") gains.push(xp(a, 30)); if (f === "rendi") people.meet(a, h.pid, 20), eth(4), gains.push("più fiducia, da chi l'ha riavuta"); if (f === "pubblica") gains.push(cash(a, 420)), eth(-5), people.note(h.pid, "compare sul giornale, per una fotografia arrivata dalla radio"), stat(a, "news"); if (f === "guardia") (a.heat = Math.max(0, a.heat - 14)), gains.push("meno calore addosso"), people.note(h.pid, "ha ricevuto una visita della Guardia, per via di una fotografia"); if (f === "ritocca") (a.heat = Math.min(100, a.heat + 9)), gains.push(cash(a, 260)), people.meet(a, h.pid, 8);
        return say(FATE_SAYS[f], gains);
      }
      case "listen": { const khz = Number(p.khz); if (!(khz >= HF_LO && khz <= HF_HI)) return no("fuori dalla scala"); const busy = signals(a, m).some((s) => Math.abs(s.khz - khz) <= 4); m.asked = { khz, free: !busy, until: now() + 4 * MIN }, stat(a, "listen"); return say(busy ? BUSY : pick(FREE), [], { bad: busy }); }
      case "send": return send(a, m, p, say, no);
      case "leave": { if (m.leave) return no("la bobina sta già girando"); if (now() - m.leftAt < 10 * H) return no("la bobina si sta ancora riavvolgendo"); m.leave = { from: now(), until: now() + 8 * H, got: 0 }, (m.leftAt = now()), stat(a, "leave"); return say(LEFT); }
      case "claim": { const s = SETS.find((q) => q.id === p.id); if (!s) return no("quella serie non esiste"); if (m.claimed.includes(s.id)) return no("l'attestato ce l'hai già"); if (!s.need.every((k) => m.keys.includes(k))) return no("mancano ancora delle caselle"); m.claimed.push(s.id), stat(a, "set"), peak(a, "sets", m.claimed.length), m.claimed.length >= 10 && game.feat(a, "gallery"), points(a, m, 12), write(m, `Serie completa: «${s.label}».`); return say(`Attestato firmato a matita, timbrato storto. «${s.label}» è tua.`, [cash(a, 260 + s.need.length * 45), xp(a, 80)], { got: gotCase(a, m) }); }
      case "show": { if (!x?.fixed) return no("prima va raddrizzata"); const wk = weekNow(), t = showOf(wk); if (m.show?.week === wk) return no("per questa settimana hai già scelto"); if (topicOf(x.shot.s) !== t.topic) return no("non è l'argomento della mostra"); if (score(x.lines) < GOOD) return no("così disturbata non la prendono"); m.show = { week: wk, take: x.id, pts: showPts(x) }, stat(a, "show"); return say("Consegnata al banco della mostra, con il suo cartoncino. Si saprà lunedì."); }
    }
    return no("comando sconosciuto");
  }

  /** Quanto spesso risponde qualcuno: conta l'ora, la strada che fa il segnale, se la cosa piace e se vi conoscete. */
  function send(a: AgentDoc, m: Me, p: Record<string, unknown>, say: (t: string, g?: string[], more?: Partial<SlowReply>) => R, no: (e: string) => R): R {
    const khz = Math.round(Number(p.khz)); if (!isIn(MODE_IDS, p.mode)) return no("scegli un formato"); if (!(khz >= HF_LO && khz <= HF_HI)) return no("fuori dalla scala"); if (m.day.sent >= SENDS) return no("per oggi l'antenna è calda: domani"); if (now() - m.sentAt < REST) return no("fra una trasmissione e l'altra si lascia respirare la frequenza");
    let s: Subject; const g = p.sign as Record<string, unknown> | undefined;
    if (p.src === "cartello") { if (!g || !Object.hasOwn(GROUNDS, String(g.ground)) || !Object.hasOwn(FIGURES, String(g.figure)) || !Number.isInteger(g.line) || !LINES[g.line as number] || !Number.isInteger(g.hue) || (g.hue as number) < 0 || (g.hue as number) > 5) return no("il cartello non è completo"); s = { k: "cartello", sign: { ground: g.ground as GroundId, figure: g.figure as never, line: g.line as number, hue: g.hue as number } }; }
    else { const q = srcsOf(a, m).find((y) => y.id === p.src); if (!q) return no("quell'immagine non c'è più"); s = q.s; }
    const t = here(a), ms = now(), mode = p.mode, r = rigOf(m.gear), topic = topicOf(s), old = typeof p.src === "string" && p.src.startsWith("r:") ? m.takes.find((q) => `r:${q.id}` === p.src) : undefined, sp = spotOf(t), head = callOf(a);
    const shot: Shot = old ? { ...old.shot, gen: Math.min(3, old.shot.gen + 1) } : { s, frame: "banda", head, flaw: "niente", gen: 0, patch: null, under: null, seed: mark(`${a.id}:${ms}`) % 99_991 }, free = m.asked && m.asked.free && m.asked.khz === khz && m.asked.until > ms;
    m.sentAt = ms, (m.day.sent += 1), stat(a, "send"), count(m, "trasmesse"), first(a, `smode:${mode}`), first(a, `stopic:${topic}`), first(a, `src:${p.src === "cartello" ? "cartello" : String(p.src).startsWith("f:") ? "foto" : old ? "ripassata" : String(p.src)}`); m.mine.unshift(shot), (m.mine.length = Math.min(m.mine.length, 5)), (m.asked = null);
    if (!free && signals(a, m).some((q) => Math.abs(q.khz - khz) <= 4)) { stat(a, "rude"); return say(RUDE, [], { bad: true, echoes: [] }); }
    if (free) stat(a, "polite");
    air.unshift({ id: `p${ms.toString(36)}${mark(a.id) % 997}`, aid: a.id, by: a.handle, shot, mode, khz, city: t.city, lat: sp.lat, lon: sp.lon, kw: r.kw, at: ms, heard: [] }), (air.length = Math.min(air.length, 60)), (airDirty = true);
    // chi c'è: i corrispondenti, più qualcuno che passava di lì
    const z = `${a.id}:${ms}`, crowd = [...new Set([...Object.keys(m.pals), ...Array.from({ length: 34 }, (_, i) => from(RESIDENTS, `${z}:${i}`).id)])].map((id) => residentById.get(id)!).filter(Boolean), got: Echo[] = [], gains: string[] = []; let up: string | null = null;
    const who = crowd.map((c) => { const ct = people.townOf(c), pal = m.pals[c.id], likes = tasteOf(c).includes(topic), q = c.city === t.city && ct.city === t.city ? 0.9 : heard(ct, { ...sp, kw: r.kw + 0.4 }, khz, ms), lv = pal ? palLevel(pal.pts) : 0; return { c, ct, pal, likes, q, lv, p: (people.slotNow(c).act === "dorme" ? 0.03 : 0.34) + (likes ? 0.3 : 0) + lv * 0.08 }; }).filter((k) => k.q > 0.16 && frac(`${z}:${k.c.id}:c'è`) < k.p).sort((x, y) => y.lv * 0.12 + y.q - x.lv * 0.12 - x.q).slice(0, 3);
    for (const { c, ct, pal, likes, q } of who) {
      const seed = `${z}:${c.id}`, ln = linesOf(seed, autoHand(seed, 0.3), zeros(), q + r.lens * 0.06, mode, { ...rigOf([]), gain: 0.05 }), pts = score(ln.lines), before = pal ? palLevel(pal.pts) : 0, k = palOf(a, m, c.id), same = k.topics.at(-1) === topic && k.sent > 1, d = dayOf(ms);
      k.sent += 1, (k.last = ms), (k.topics = [...k.topics.filter((y) => y !== topic), topic].slice(-11)); if (pts >= 40 && (k.day !== d || k.sent <= 2)) (k.pts += 1 + (likes ? 1 : 0) + (same ? 0 : 1)), (k.day = d);
      const says = fill(pts < 40 ? pick(SAYS.poor) : same ? pick(SAYS.same) : k.sent === 1 ? pick(SAYS.first) : likes ? pick(SAYS.liked) : before >= 2 && frac(seed) < 0.5 ? pick(SAYS.known) : pick(SAYS.plain), { n: a.handle, c: ct.city }) + (likes || k.sent !== 2 ? "" : ` ${TOPIC_ASK[tasteOf(c)[0]!]}`); k.says = says;
      const km = Math.round(kmApart(sp, spotOf(ct))); got.push({ id: `e${(m.n += 1)}`, at: ms, who: c.name, pid: c.id, city: ct.city, km, q, lines: ln.lines, mode, says, shot, liked: likes && pts >= 40, player: false }); if (likes && pts >= 40) stat(a, "liked"); stat(a, "echo"), count(m, "risposte"), first(a, `zone:${zoneOf(ct.lat, lonOf(ct.x))}`), addKeys(a, m, [`z:${zoneOf(ct.lat, lonOf(ct.x))}`]), peak(a, "km", km);
      // in cambio, un'immagine sua
      if (pts >= 40) { const tp = likes && frac(`${seed}:pari`) < 0.7 ? topic : frac(`${seed}:suo`) < 0.6 ? tasteOf(c)[mark(seed) % 2]! : from(TOPIC_IDS, `${seed}:t`), back: Shot = { s: subjectOn(tp, ct, ms, `${seed}:in cambio`, c), frame: from(["nuda", "riga", "bianca", "banda", "francobollo", "fiori", "rombi", "nastro", "stelle", "onde"] as const, c.id), head: c.name.toUpperCase().normalize("NFD").replace(/[^A-Z ]/g, ""), flaw: from(["niente", "capello", "caffe", "lavato", "caldo", "freddo", "polvere", "ronzio"] as const, `${c.id}:difetto`), gen: 0, patch: null, under: null, seed: mark(seed) % 99_991 }; const t2 = store(a, m, { key: `pal:${c.id}:${ms}`, shot: back, st: null, by: null, pal: c.id, at: ms, khz, city: t.city, mode, sure: true, lines: ln.lines.map((n) => Math.min(1, Math.round((n + 0.1) * 100) / 100)), tint: ln.tint, narrow: zeros(), slant: 0, shift: 0, auto: false }, { fixed: true, seen: false }); develop(a, m, t2), (k.got += 1); }
      const lv = palLevel(k.pts); if (lv > before && LEVEL_UP[lv]) { up = fill(LEVEL_UP[lv]!, { p: c.name, c: ct.city, s: lv === 3 ? people.secret(a) : "" }), write(m, up), stat(a, "level"), peak(a, "toplevel", lv), people.meet(a, c.id, 5 + lv * 5), gains.push(up); }
    }
    m.echoes = [...got, ...m.echoes].slice(0, KEEP.echoes), points(a, m, 1 + got.length), gains.push(xp(a, 5 + got.length * 9)); if (!got.length) stat(a, "silence"); if (got.length === 3) stat(a, "trio"); return say(got.length ? pick(SENT) : pick(SILENT), gains, { echoes: got });
  }

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits; if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    // tante immagini in una volta, prese da trasmissioni vere degli ultimi giorni
    const add = (s: Station, x: Airing, fixed: boolean) => { if (m.takes.some((t) => t.key === takeKey(x))) return; const seed = `${a.id}:${takeKey(x)}`, r = linesOf(seed, autoHand(seed), zeros(), typeof p.q === "number" ? p.q : 0.85, s.mode, rigOf(m.gear)), t = store(a, m, { key: takeKey(x), shot: s.odd === "eco" && m.mine[1] ? m.mine[1] : shotOf(s, x.day, x.k), st: s.id, by: null, pal: null, at: at(x.day, x.turn), khz: x.khz, city: here(a).city, mode: s.mode, sure: !p.unsure, ...r, narrow: zeros(), slant: s.slant, shift: p.unsure ? 90 : 0, auto: false }); if (fixed) (t.fixed = true), develop(a, m, t); };
    if (typeof p.takes === "number") { let n = 0; for (let d = dayOf(now()) - 1; d > dayOf(now()) - 40 && n < p.takes; d -= 1) for (const x of dayAirings(d)) { const s = stationById(x.st)!; if (n >= p.takes || (typeof p.kind === "string" && s.kind !== p.kind) || (typeof p.st === "string" && s.id !== p.st) || (typeof p.odd === "string" && s.odd !== p.odd) || (typeof p.what === "string" && !keysOf({ shot: shotOf(s, x.day, x.k), mode: s.mode, kind: s.kind, grade: s.grade }).includes(p.what)) || (p.patch && !shotOf(s, x.day, x.k).patch) || (p.under && !shotOf(s, x.day, x.k).under)) continue; add(s, x, p.fixed !== false), (n += 1); } }
    if (p.night && m.leave) (m.leave.from -= 9 * H), (m.leave.until = now() - 1); if (p.rested) (m.sentAt = 0), (m.leftAt = 0), (m.day.sent = 0); for (const x of m.takes) if (p.calm) x.wait = 0; if (p.calm) for (const k of Object.values(m.st)) k.wait = 0; if (p.monday && m.show) m.show.week -= 1; if (p.near && air[0]) Object.assign(air[0], { lat: spotOf(here(a)).lat, lon: spotOf(here(a)).lon }); if (p.cases) while (gotCase(a, m)); if (p.keys) addKeys(a, m, SETS.flatMap((s) => [...s.need])); if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    if (typeof p.hot === "string") { const x = m.takes.find((t) => t.id === p.hot); if (x) x.hot = { pid: RESIDENTS[5]!.id, name: RESIDENTS[5]!.name, why: WHY.persona[1]!, until: now() + DAY, done: null }; }
    touch(a); const x = typeof p.id === "string" ? m.takes.find((t) => t.id === p.id) : null;
    return { ok: true, data: { m, ans: x ? { mode: x.mode, slant: x.slant, shift: x.shift, reads: Object.fromEntries(READ_IDS.map((r) => [r, x.fixed ? quizOf(m, x, r)?.right ?? null : null])), patch: x.shot.patch, city: x.st ? stationById(x.st)?.city : null } : null, view: view(a), stations: stationsAt(now()), sigs: signals(a, m).map((s) => ({ id: s.id, kind: s.kind, by: s.by, q: s.q, st: s.s?.id })) } };
  }

  let beat = 0;
  game.onPulse.push(() => { if (now() - beat < 2 * MIN) return; beat = now(); for (const [id, m] of mine) { const a = game.agents.get(id); if (a && !a.npc && ((m.leave && m.leave.until <= now()) || (m.show && m.show.week < weekNow()))) turn(a, m), touch(a); } const old = air.length; for (let i = air.length - 1; i >= 0; i -= 1) if (now() - air[i]!.at > DAY || !game.agents.has(air[i]!.aid)) air.splice(i, 1); if (air.length !== old) airDirty = true; });
  game.slowPulse = (a): SlowPulse => { const m = mine.get(a.id) ?? (a.counters["ss:open"] ? meOf(a) : null); if (!m?.open) return null; return { tape: m.takes.some((t) => t.auto && !t.seen), hot: m.takes.some((t) => t.hot && !t.hot.done), echo: m.echoes.some((e) => e.player && e.at > m.seenEcho) }; };
  const prevAct = game.socialAct; game.socialAct = (a, name, p) => (name === "slow" ? run(a, p) : (prevAct?.(a, name, p) ?? null));
  return {
    save() { for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("slow", id, m); else game.store.remove("slow", id), mine.delete(id); } dirty.clear(); if (airDirty) (airDirty = false), game.store.put("slow", "world", air); },
    meOf, view, air,
  };
}
export type Slow = ReturnType<typeof installSlow>;
export type { Pic };
