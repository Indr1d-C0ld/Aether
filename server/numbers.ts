// Le stazioni di numeri, all'opera (regole in shared/numbers.ts, reti in server/numbers-gen.ts, tavolo in server/numbers-code.ts, parole in server/numbers-text.ts).
// Le reti sono le stesse per tutti; quello che qualcuno decide di farne, anche. Le soluzioni non escono mai da qui prima del tempo.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installSite } from "./site.ts";
import { fmtCr } from "../shared/rules.ts";
import { STATIONS, STATION_IDS, airing as orbAiring, sunOver } from "../shared/orbit.ts";
import { lonOf } from "../shared/air.ts";
import { HF_HI, HF_LO, bearingTo, goodBand, kmApart, strengthAt, type Spot } from "../shared/hf.ts";
import {
  DAY, EARS, FATE_IDS, FORMAT_IDS, GEARS, GEAR_IDS, HOP_IDS, LANG_IDS, RULES, RULE_IDS, STEPS, TOOL_IDS, TURN, TURNS, VOICE_IDS, WAYS, WAY_IDS, airingsOn, at, copyOut, dayOf, driftOf, frac, holesIn, mark, okTune, rankOf, rigOf, turnOf,
  type Airing, type Book, type CaseCard, type FateId, type Fix, type FormatId, type GearId, type HopId, type LangId, type Lead, type Mark, type Net, type NetCard, type NetId, type NumPulse, type NumReply, type NumView, type RuleId, type Sheet, type Signal, type ToolId, type ViceId, type VoiceId, type WayId,
} from "../shared/numbers.ts";
import { kpAt } from "./air-gen.ts";
import { localDay, RESIDENTS, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { dayAirings, groupsOf, isNull, netById, netsAt } from "./numbers-gen.ts";
import { puzzleOf } from "./numbers-code.ts";
import { ANSWER, CASES, CLUB, COPIED, DECOY, DIG, FACTS, FATE_SAYS, FILE_NO, FILE_OK, HOLED, MET, NICKS, NULLED, OWN_TEXT, PAD_FOUND, PLACE_NO, PLACE_OK, RULE_NO, RULE_OK, SEND, TAPE, TUNE_NO, WAY_NO, WAY_YES, type FactKind } from "./numbers-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Know = { at: number; n: number; filed: boolean; vices: ViceId[]; fixes: Fix[]; right: number; rule: boolean; hop: boolean; city: boolean; wait: number; way: WayId | null; read: boolean; fate: FateId | null; last: number; leadDay: number };
type Tune = { sig: string; net: NetId; day: number; k: number; rep: 0 | 1; turn: number; khz: number; city: string; q: number; seed: string; at: number };
type Me = {
  open: boolean; ear: string; ears: string[]; gear: GearId[]; nets: Record<NetId, Know>; sheets: Sheet[]; marks: Mark[]; books: Book[]; leads: Lead[]; pads: NetId[]; cases: string[]; pts: number; tune: Tune | null; decoys: string[];
  book: Record<string, number>; log: NumView["log"]; day: { d: number; buy: boolean }; n: number; seenWeek: number;
};
type World = { nick: Record<NetId, string>; names: Record<NetId, { t: string; by: string; id: string; at: number }>; fate: Record<NetId, { k: FateId; at: number }> };

const now = () => Date.now();
const MIN = 60_000, H = 3600_000, WEEK_MS = 7 * DAY;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
const has = (o: object, k: unknown): k is string => typeof k === "string" && Object.hasOwn(o, k);
const isIn = <T extends string>(l: readonly T[], k: unknown): k is T => typeof k === "string" && (l as readonly string[]).includes(k);
const dev = () => process.env.AETHER_DEV === "1";
const weekNow = () => Math.floor((now() - 4 * DAY) / WEEK_MS);
const TOWN_LIST = [...townByName.values()].map((t) => ({ city: t.city, lat: Math.round(t.lat * 10) / 10, lon: Math.round(lonOf(t.x) * 10) / 10 }));
const PAD_CR = 900;
/** Sotto questa soglia c'è solo fruscio. */
const FLOOR = 0.12;
const KEEP = { sheets: 60, marks: 320, nets: 90 };
const fill = (t: string, o: Record<string, string>) => t.replace(/\{(\w)\}/g, (_, k: string) => o[k] ?? "");

export function installNumbers(game: Game, w: { crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; site: ReturnType<typeof installSite> }) {
  const people = w.crowd.api;
  const mine = new Map<string, Me>();
  const dirty = new Set<string>();
  const world: World = { nick: {}, names: {}, fate: {}, ...(game.store.get<Partial<World>>("numbers", "world") ?? {}) };
  let worldDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `nu:${k}`, n); };
  const first = (a: AgentDoc, k: string) => { if (a.counters[`nu:${k}`] === undefined) stat(a, k); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`nu:${k}`] ?? 0; if (n > c) game.bump(a, `nu:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const write = (m: Me, text: string) => { m.log.unshift({ at: now(), text }), (m.log.length = Math.min(m.log.length, 40)); };
  const touch = (a: AgentDoc) => { dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id); };
  const points = (a: AgentDoc, m: Me, n: number) => { const r = rankOf(m.pts); m.pts += n; if (rankOf(m.pts) > r) stat(a, "rank"); };

  const blank = (): Me => ({ open: false, ear: "", ears: EARS.filter((e) => !e.cost).map((e) => e.city), gear: [], nets: {}, sheets: [], marks: [], books: [], leads: [], pads: [], cases: [], pts: 0, tune: null, decoys: [], book: {}, log: [], day: { d: 0, buy: false }, n: 0, seenWeek: 0 });
  function meOf(a: AgentDoc): Me { let m = mine.get(a.id); if (!m) mine.set(a.id, (m = { ...blank(), ...(game.store.get<Partial<Me>>("numbers", a.id) ?? {}) })); return m; }
  const here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? w.shops.home(a);
  const spotOf = (city: string): Spot => { const t = townByName.get(city)!; return { lat: t.lat, lon: lonOf(t.x) }; };
  /** Da dove ascolta: la propria città, o casa di qualcuno del Circolo. */
  const earOf = (a: AgentDoc, m: Me) => (m.ear && m.ears.includes(m.ear) ? m.ear : here(a).city);
  /** Chi ospita il ricevitore in una città: sempre la stessa persona, scelta fra chi ci abita. */
  const hostOf = (city: string): Resident | null => { const l = RESIDENTS.filter((r) => r.city === city); return l.find((r) => r.hobbies.includes("radio" as never)) ?? l[mark(`ospite:${city}`) % Math.max(1, l.length)] ?? null; };
  const rig = (a: AgentDoc, m: Me) => { const r = rigOf(m.gear); if (game.robPulse?.(a)?.open) r.books += 1; return r; };

  // ---------------------------------------------------------------- le reti, con quello che è successo
  const shiftOf = (n: Net, ms: number) => { const f = world.fate[n.id]; return f && ms >= f.at && (f.k === "vendi" || f.k === "avverti") ? 60 + (mark(`${n.id}:sposta`) % 14) * 15 : 0; };
  const stateOf = (n: Net, ms: number): NetCard["state"] => { if (ms >= n.dies) return "muta"; const f = world.fate[n.id]; if (f?.k !== "consegna" || ms < f.at) return "in onda"; return ms < f.at + 8 * DAY ? "solo vuoti" : "muta"; };
  const real = (n: Net, x: Airing): Airing | null => { const t = at(x.day, x.turn); return stateOf(n, t) === "muta" ? null : { ...x, khz: x.khz + shiftOf(n, t) }; };
  function onAir(ms: number): { n: Net; x: Airing }[] { const t = turnOf(ms); return dayAirings(dayOf(ms)).filter((x) => x.turn === t).flatMap((x) => { const n = netById(x.net)!, y = real(n, x); return y ? [{ n, x: y }] : []; }); }
  const emptyAt = (n: Net, day: number, k: number) => isNull(n, day, k) || stateOf(n, at(day, n.turns[k] ?? 0)) === "solo vuoti";
  /** Il soprannome che gira al Circolo. Due reti che si sentono negli stessi mesi non si chiamano mai allo stesso modo. */
  function nick(n: Net): string {
    const has = world.nick[n.id]; if (has) return has;
    const near = (id: string) => { const o = netById(id); return Boolean(o && o.dies + 30 * DAY > n.born && o.born < n.dies + 30 * DAY); }, used = new Set<string>();
    for (const [id, t] of Object.entries(world.nick)) if (near(id)) used.add(t.toLowerCase());
    for (const [id, x] of Object.entries(world.names)) if (near(id)) used.add(x.t.toLowerCase());
    const i = mark(`${n.id}:nome`), t = NICKS.map((_, k) => NICKS[(i + k) % NICKS.length]!).find((x) => !used.has(x.toLowerCase())) ?? n.code;
    world.nick[n.id] = t, (worldDirty = true); return t;
  }
  const nameOf = (n: Net) => world.names[n.id]?.t ?? (now() - n.born > 9 * DAY ? nick(n) : n.code);
  const listenerOf = (n: Net): Resident => from(RESIDENTS, `${n.id}:ascolta`);
  const heard = (city: string, n: Net, khz: number, ms: number) => { const rx = spotOf(city), air = people.airNow(townByName.get(city)!); return clamp(strengthAt(khz, n.kw, n, rx, ms, kpAt(ms)) - air.charge * 0.08); };

  // ---------------------------------------------------------------- che cosa dicono, una volta capiti
  type Msg = { kind: FactKind | "vuoto" | "loro"; text: string; city: string | null; node: string | null; pid: string | null };
  function messageOf(a: AgentDoc, n: Net, day: number, k: number): Msg {
    const z = `${n.id}:${day}:${k}:msg`; if (emptyAt(n, day, k)) return { kind: "vuoto", text: "Nessun messaggio.", city: null, node: null, pid: null };
    const own = OWN_TEXT[n.owner]; if (own && frac(`${z}:o`) < 0.7) return { kind: "loro", text: from(own, z), city: null, node: null, pid: null };
    let kind = from<FactKind>(["consegna", "consegna", "incontro", "sede", "sede", "persona", "attesa", "saluto", "errore"], `${z}:k`); const r = listenerOf(n), towns = [...townByName.values()], c = kind === "incontro" ? people.townOf(r).city : from(towns, `${z}:c`).city;
    const doors = kind === "sede" ? w.site.doors(a, c) : []; if (kind === "sede" && !doors.length) kind = "attesa";
    const node = doors.length ? doors[mark(`${z}:n`) % doors.length]! : null;
    return { kind, text: fill(from(FACTS[kind], `${z}:t`), { c, n: node?.name ?? "", p: r.name, h: String(17 + (mark(`${z}:h`) % 6)) }), city: c, node: node?.id ?? null, pid: r.id };
  }
  const readable = (s: Sheet) => s.holes <= 12;
  /** Un messaggio capito porta da qualche parte, una volta al giorno per rete. */
  function follow(a: AgentDoc, m: Me, n: Net, s: Sheet, k: number): string[] {
    const q = m.nets[n.id]!, g = messageOf(a, n, s.day, k); s.text = g.text, stat(a, "text"), first(a, `msg:${g.kind}`);
    if (g.kind === "vuoto" || g.kind === "loro" || q.leadDay === dayOf(now())) return []; q.leadDay = dayOf(now());
    if ((g.kind === "consegna" || g.kind === "incontro") && m.leads.length < 6) { m.leads.push({ id: `l${(m.n += 1)}`, net: n.id, kind: g.kind, city: g.city!, until: now() + 3 * DAY, text: g.text, pid: g.kind === "incontro" ? g.pid : null, sent: 0 }), stat(a, "lead"); return ["un appuntamento da verificare"]; }
    if (g.kind === "sede" && g.node) { w.site.tip(a, g.node, "giri", 48 * H), w.site.tip(a, g.node, "pianta", 48 * H), stat(a, "sitetip"); return ["sai i giri della ronda e la pianta"]; }
    if (g.kind === "persona" && g.pid) { people.meet(a, g.pid, 4); return ["un nome in più in rubrica"]; }
    return [];
  }

  // ---------------------------------------------------------------- copiare
  function gotCase(a: AgentDoc, m: Me): CaseCard | null { const l = CASES.filter((c) => !m.cases.includes(c.id)); if (!l.length) return null; const c = pick(l); m.cases.push(c.id), stat(a, "case"), peak(a, "cases", m.cases.length); return c; }
  function fixFrom(a: AgentDoc, m: Me, q: Know, n: Net, city: string, str: number): boolean {
    const rx = spotOf(city), old = q.fixes.find((f) => f.city === city), k = (old?.n ?? 0) + 1, r = rig(a, m), base = clamp(17 - str * 8 - r.sharp * 7, 4, 18), wide = Math.round(Math.max(3, base / Math.sqrt(k)) * 10) / 10;
    if (city === n.city && n.key !== "muto") return false;
    const true_ = n.key === "muto" ? frac(`${n.id}:${city}:verso`) * 360 : bearingTo(rx, n), off = (frac(`${n.id}:${city}:e1`) + frac(`${n.id}:${city}:e2`) - 1) * wide * 0.92, f: Fix = { city, ...rx, deg: Math.round((((true_ + off) % 360) + 360) % 360 * 10) / 10, wide, n: k };
    if (old) q.fixes[q.fixes.indexOf(old)] = f; else q.fixes.push(f), stat(a, "fix"), peak(a, "fixes", q.fixes.length);
    return !old;
  }
  function know(a: AgentDoc, m: Me, n: Net): { q: Know; fresh: boolean } {
    let q = m.nets[n.id]; if (q) return { q, fresh: false };
    q = m.nets[n.id] = { at: now(), n: 0, filed: false, vices: [], fixes: [], right: 0, rule: n.format === "ronzio", hop: n.format === "ronzio", city: false, wait: 0, way: null, read: false, fate: null, last: now(), leadDay: 0 };
    stat(a, "net"), peak(a, "nets", Object.keys(m.nets).length);
    // il cassetto non è infinito: escono per prime le reti mute mai schedate
    const ids = Object.keys(m.nets); if (ids.length > KEEP.nets) { const x = ids.filter((id) => id !== n.id).sort((i, j) => Number(m.nets[i]!.read) - Number(m.nets[j]!.read) || Number(m.nets[i]!.filed) - Number(m.nets[j]!.filed) || m.nets[i]!.last - m.nets[j]!.last)[0]!; delete m.nets[x]; m.sheets = m.sheets.filter((s) => s.net !== x), (m.marks = m.marks.filter((s) => s.net !== x)); }
    return { q, fresh: true };
  }
  /** Un foglio entra nel cassetto; se è la ripetizione di uno che c'è già, i buchi si tappano a vicenda. */
  function take(a: AgentDoc, m: Me, n: Net, x: Airing, city: string, str: number, hand: number[], seed: string, auto: boolean): { s: Sheet; gains: string[]; fresh: boolean; again: boolean; found: CaseCard | null } {
    const { q, fresh } = know(a, m, n), empty = emptyAt(n, x.day, x.k), full = groupsOf(n, x.day, x.k, empty), got = copyOut(full, seed, hand, str, rig(a, m)), gains: string[] = [], old = m.sheets.find((s) => s.net === n.id && s.day === x.day && s.id.endsWith(`:${x.k}`));
    if (old) {
      const was = old.holes; old.groups = old.groups.map((g, i) => [...g].map((c, j) => (c === "·" ? got[i]![j]! : c)).join("")), (old.holes = holesIn(old.groups)), (old.seen = !auto);
      if (old.holes < was) stat(a, "patched", was - old.holes), gains.push(was - old.holes === 1 ? "un buco tappato" : `${was - old.holes} buchi tappati`); if (was && !old.holes) stat(a, "whole");
      if (q.read && !old.text && readable(old)) gains.push(...follow(a, m, n, old, x.k)); return { s: old, gains, fresh: false, again: true, found: null };
    }
    const vice = frac(`${n.id}:${x.day}:${x.k}:vizio`) < 0.55 || q.n === 0 ? from(n.vices, `${n.id}:${x.day}:${x.k}:quale`) : null, holes = holesIn(got), s: Sheet = { id: `${n.id}:${x.day}:${x.k}`, net: n.id, at: at(x.day, x.turn), khz: x.khz, day: x.day, turn: x.turn, city, q: str, call: n.call, groups: got, holes, empty: empty && holes < 30, auto, seen: !auto, text: null, vice };
    m.sheets.unshift(s); if (m.sheets.length > KEEP.sheets) m.sheets.length = KEEP.sheets;
    if (!m.marks.some((k) => k.net === n.id && k.day === x.day && k.turn === x.turn)) m.marks.unshift({ net: n.id, day: x.day, turn: x.turn, khz: x.khz, by: "io" }); if (m.marks.length > KEEP.marks) m.marks.length = KEEP.marks;
    q.n += 1, (q.last = now()), stat(a, "sheet"), count(m, "fogli"), count(m, "cifre", 50 - holes), stat(a, "digits", 50 - holes), first(a, `turn:${Math.floor(x.turn / 18)}`), first(a, `ear:${city}`);
    if (!holes) stat(a, "clean"); if (empty) stat(a, "null"); if (auto) stat(a, "tape"); if (str < 0.28 && holes <= 12) stat(a, "faint"); if (x.rep) stat(a, "second");
    const km = kmApart(n, spotOf(city)); if (n.key !== "muto") count(m, "km", Math.round(km)), km > 9000 && stat(a, "far");
    if (vice && !q.vices.includes(vice)) q.vices.push(vice), stat(a, "vice"), first(a, `vice:${vice}`), gains.push("un particolare in più");
    if (fixFrom(a, m, q, n, city, str)) gains.push("un rilevamento da un punto nuovo");
    points(a, m, holes ? 1 : 2), gains.push(xp(a, Math.round(5 + (50 - holes) / 6)));
    if (fresh) gains.push(cash(a, 40)), write(m, `Prima ricezione di ${n.code}, a ${x.khz} kHz.`);
    if (q.read && readable(s)) gains.push(...follow(a, m, n, s, x.k));
    const found = fresh && Math.random() < 0.3 ? gotCase(a, m) : null;
    return { s, gains, fresh, again: false, found };
  }

  // ---------------------------------------------------------------- il tempo che passa
  function turn(a: AgentDoc, m: Me) {
    const n = now(), d = localDay(w.shops.home(a).x, n);
    if (m.day.d !== d) (m.day = { d, buy: false }), dirty.add(a.id);
    if (m.tune && n > m.tune.at + 30 * MIN) m.tune = null;
    for (const b of [...m.books]) {
      const end = at(b.day, b.turn) + TURN; if (end > n) continue; m.books.splice(m.books.indexOf(b), 1), dirty.add(a.id);
      const net = netById(b.net), x = net && airingsOn(net, b.day).filter((y) => y.turn === b.turn).map((y) => real(net, y)).find((y) => y && Math.abs(y.khz - b.khz) <= 10); stat(a, "booked");
      if (!net || !x) { stat(a, "blank"), count(m, "nastri vuoti"), write(m, `${net ? nameOf(net) : ""}: ${TAPE.no}`); continue; }
      const q = know(a, m, net).q; q.right += 1, stat(a, "right"), peak(a, "streak", q.right), points(a, m, 3); if (q.right >= 3 && !q.rule) (q.rule = true), stat(a, "rule"); if (q.right >= 4 && !q.hop) (q.hop = true), stat(a, "hop");
      const str = heard(b.city, net, x.khz, at(b.day, b.turn) + TURN / 2); if (str < FLOOR) { write(m, `${nameOf(net)}: ${TAPE.far}`); continue; }
      const seed = `${b.id}:${a.id}`, hand = driftOf(seed).map((v, i) => clamp(v + (frac(`${seed}:mano:${i}`) - 0.5) * 0.34, -1.5, 1.5)); take(a, m, net, x, b.city, str, hand, seed, true), write(m, `${nameOf(net)}: ${TAPE.ok}`);
    }
    for (const l of [...m.leads]) if (l.sent && l.sent <= n) { m.leads.splice(m.leads.indexOf(l), 1), dirty.add(a.id); const ok = l.sent <= l.until && frac(`${l.id}:${a.id}:arriva`) < 0.8; stat(a, "sent"); if (ok) cash(a, 180), stat(a, "dig"), count(m, "consegne trovate"); write(m, ok ? pick(DIG.got) : pick(DIG.late)); } else if (!l.sent && l.until <= n) m.leads.splice(m.leads.indexOf(l), 1), dirty.add(a.id);
  }

  // ---------------------------------------------------------------- quello che si vede
  /** Le altre voci dell'etere: ogni ora ce ne sono di diverse, e nessuna legge numeri. */
  function decoysAt(city: string, ms: number): Signal[] {
    const h = Math.floor(ms / (40 * MIN)), z = `finta:${city}:${h}`, n = 9 + (mark(z) % 6), sun = sunOver(spotOf(city).lat, spotOf(city).lon, ms), kinds = ["voce", "voce", "voce", "musica", "musica", "tasti", "tasti", "ronzio", "disturbo", "dati"] as const;
    return Array.from({ length: n }, (_, i) => { const f = frac(`${z}:${i}:f`), khz = Math.round((sun > 5 ? 5500 + f * 12_300 : HF_LO + 100 + f * 8900) / 5) * 5, kind = from(kinds, `${z}:${i}:k`); return { id: `s${mark(`${z}:${i}`).toString(36)}`, khz, q: Math.round((0.2 + frac(`${z}:${i}:q`) * 0.7) * 100) / 100, kind, even: false, w: kind === "musica" ? 9 : kind === "voce" ? 6 : kind === "disturbo" ? 14 : kind === "dati" ? 5 : 2, till: (h + 1) * 40 * MIN, net: null, done: false }; });
  }
  const sigId = (city: string, x: Airing) => `s${mark(`vera:${city}:${x.net}:${x.day}:${x.turn}`).toString(36)}`;
  const KIND: Partial<Record<FormatId, Signal["kind"]>> = { morse: "tasti", ronzio: "ronzio", ibrido: "dati" };
  function signals(a: AgentDoc, m: Me): (Signal & { real: { n: Net; x: Airing } | null })[] {
    const ms = now(), city = earOf(a, m), out: (Signal & { real: { n: Net; x: Airing } | null })[] = decoysAt(city, ms).map((s) => ({ ...s, done: m.decoys.includes(s.id), real: null }));
    for (const { n, x } of onAir(ms)) { const q = heard(city, n, x.khz, ms); if (q < FLOOR) continue; const kind = KIND[n.format] ?? "voce"; out.push({ id: sigId(city, x), khz: x.khz, q, kind, even: true, w: kind === "voce" ? 6 : kind === "dati" ? 5 : 2, till: at(x.day, x.turn) + TURN, net: (m.nets[n.id]?.n ?? 0) >= 2 ? n.id : null, done: m.sheets.some((s) => s.id === `${n.id}:${x.day}:${x.k}` && (!s.holes || s.turn === x.turn)), real: { n, x } }); }
    return out.sort((p, q) => p.khz - q.khz);
  }
  const some = <T extends string>(l: readonly T[], right: T, z: string, n = 4): T[] => [right, ...[...l].filter((x) => x !== right).sort((x, y) => frac(`${z}:${x}`) - frac(`${z}:${y}`)).slice(0, n - 1)].sort((x, y) => frac(`${z}:o:${x}`) - frac(`${z}:o:${y}`));
  /** Quello che gli altri soci segnano sul calendario, per le reti che conosci. */
  function clubMarks(m: Me): Mark[] {
    const d = dayOf(now()), t = turnOf(now()), out: Mark[] = [];
    for (const id of Object.keys(m.nets)) { const n = netById(id); if (!n || n.format === "ronzio") continue; for (let i = 0; i < 14; i += 1) for (const x0 of airingsOn(n, d - i)) { if (i === 0 && x0.turn >= t) continue; const x = real(n, x0); if (x && frac(`socio:${id}:${x.day}:${x.turn}`) < 0.3 && !m.marks.some((q) => q.net === id && q.day === x.day && q.turn === x.turn)) out.push({ net: id, day: x.day, turn: x.turn, khz: x.khz, by: "circolo" }); } }
    return out;
  }
  const daysOf = (m: Me, id: NetId, club: Mark[]) => new Set([...m.marks, ...club].filter((x) => x.net === id).map((x) => x.day)).size;
  function card(a: AgentDoc, m: Me, id: NetId, club: Mark[]): NetCard | null {
    const n = netById(id), q = m.nets[id]; if (!n || !q) return null;
    const z = `${id}:${a.id}`, days = daysOf(m, id, club), nm = world.names[id], r = q.read ? listenerOf(n) : null, ruleReady = q.filed && !q.rule && days >= 4, hopReady = q.filed && !q.hop && days >= 4;
    // fra le regole proposte non ce n'è un'altra che spieghi gli stessi giorni
    const same = (x: RuleId) => { const d = dayOf(now()); for (let i = 0; i < 28; i += 1) if (RULES[x].on(d - i, n.p) !== RULES[n.rule].on(d - i, n.p)) return false; return true; };
    // il Circolo aggiunge un rilevamento per conto suo, dopo qualche foglio
    const extra: Fix[] = q.n >= 3 && !q.city ? (() => { const c = from(EARS.filter((e) => e.city !== n.city), `${id}:circolo`).city; if (q.fixes.some((f) => f.city === c)) return []; const rx = spotOf(c), dir = n.key === "muto" ? frac(`${id}:${c}:verso`) * 360 : bearingTo(rx, n); return [{ city: c, ...rx, deg: Math.round((((dir + (frac(`${id}:${c}:e1`) + frac(`${id}:${c}:e2`) - 1) * 11) % 360) + 360) % 360 * 10) / 10, wide: 12, n: 1 }]; })() : [];
    return {
      id, code: n.code, name: nameOf(n), named: nm?.by ?? null, canName: q.filed && !nm, filed: q.filed, format: q.filed ? n.format : null, voice: q.filed ? n.voice : null, lang: q.filed ? n.lang : null, tool: q.filed ? n.tool : null, grade: q.filed ? n.grade : null, seed: n.seed,
      ask: q.filed || !q.n ? null : { format: some(FORMAT_IDS, n.format, `${z}:f`), voice: some(VOICE_IDS, n.voice, `${z}:v`), lang: some(LANG_IDS, n.lang, `${z}:l`), tool: some(TOOL_IDS, n.tool, `${z}:t`) },
      sheets: q.n, vices: q.vices, fixes: [...q.fixes, ...extra], right: q.right, rule: q.rule ? n.rule : null, hop: q.hop ? n.hop : null, ruleOpts: ruleReady ? some(RULE_IDS.filter((x) => x === n.rule || !same(x)), n.rule, `${z}:r`) : [], hopOpts: hopReady ? some(HOP_IDS, n.hop, `${z}:h`) : [], daysHeard: days,
      owner: q.read ? n.owner : null, city: q.city ? n.city : null, lat: q.city ? n.lat : null, lon: q.city ? n.lon : null, wait: q.wait > now() ? q.wait : 0, signs: q.n >= 3 ? [WAYS[n.key === "muto" ? "blocco" : n.key].sign] : [], way: q.way, read: q.read,
      listener: r ? { id: r.id, name: r.name, city: people.townOf(r).city, trade: people.tradeOf(r).label, face: r.sex } : null, fate: q.fate, state: stateOf(n, now()), last: q.last,
    };
  }
  /** Il bollettino del lunedì: quello che è successo davvero la settimana prima. */
  const bull = new Map<number, string[]>();
  function bulletin(): NumView["bulletin"] {
    const week = weekNow(), q = bull.get(week); if (q) return { week, lines: q };
    const end = week * WEEK_MS + 4 * DAY, start = end - WEEK_MS, lines: string[] = [], z = `boll:${week}`, was = netsAt(start), is = netsAt(end), nm = (n: Net) => world.names[n.id]?.t ?? nick(n);
    for (const n of is.filter((x) => !was.some((y) => y.id === x.id)).slice(0, 2)) lines.push(fill(from(CLUB.born, `${z}:${n.id}`), { f: String(Math.round(n.freqs[0]! / 100) * 100) }));
    for (const n of was.filter((x) => !is.some((y) => y.id === x.id)).slice(0, 2)) lines.push(fill(from(CLUB.gone, `${z}:${n.id}`), { k: nm(n), n: String(Math.max(2, Math.round((end - n.dies) / DAY))) }));
    for (const [id, x] of Object.entries(world.names)) { const n = netById(id); if (n && x.at >= start && x.at < end && lines.length < 6) lines.push(fill(CLUB.named[0]!, { a: x.by, k: n.code, t: x.t })); }
    for (const [id, x] of Object.entries(world.fate)) { const n = netById(id); if (n && x.at >= start && x.at < end && CLUB.fate[x.k] && lines.length < 8) lines.push(fill(CLUB.fate[x.k], { k: nm(n) })); }
    for (let i = 0; i < 2; i += 1) { const r = from(RESIDENTS, `${z}:socio:${i}`); lines.push(fill(CLUB.folk[(mark(z) + i) % CLUB.folk.length]!, { p: r.name, c: r.city })); }
    lines.push(from(CLUB.end, z)); bull.clear(), bull.set(week, lines); return { week, lines };
  }
  function view(a: AgentDoc): NumView {
    const m = meOf(a); turn(a, m);
    const n = now(), city = earOf(a, m), t = townByName.get(city)!, rx = spotOf(city), kp = kpAt(n), club = clubMarks(m), own = here(a).city, r = rig(a, m);
    return {
      now: n, city, hour: people.hourAt(t.x), aboard: w.travel.cityNow(a) === null, sun: Math.round(sunOver(rx.lat, rx.lon, n)), kp, w: people.airNow(t).w, credits: a.credits, handle: a.handle, ear: city, band: goodBand(rx, n, kp),
      ears: [{ city: own, who: "", own: true, cost: 0, sun: Math.round(sunOver(spotOf(own).lat, spotOf(own).lon, n)) }, ...EARS.filter((e) => e.city !== own).map((e) => ({ city: e.city, who: hostOf(e.city)?.name ?? "", own: m.ears.includes(e.city), cost: e.cost, sun: Math.round(sunOver(spotOf(e.city).lat, spotOf(e.city).lon, n)) }))],
      gear: m.gear, rig: r, towns: TOWN_LIST, signals: signals(a, m).map(({ real: _r, ...s }) => s), nets: Object.keys(m.nets).map((id) => card(a, m, id, club)).filter((x): x is NetCard => Boolean(x)).sort((x, y) => y.last - x.last), sheets: m.sheets, marks: [...m.marks, ...club].filter((x) => x.day > dayOf(n) - 14),
      books: m.books, bookMax: r.books, leads: m.leads, cases: m.cases.map((id) => CASES.find((c) => c.id === id)!).filter(Boolean), casesAll: CASES.length, pts: m.pts, rank: rankOf(m.pts), pads: m.pads, book: m.book, bulletin: bulletin(), alive: netsAt(n).filter((x) => stateOf(x, n) !== "muta").length, log: m.log,
      known: STATION_IDS.map((id) => ({ label: STATIONS[id].label, khz: STATIONS[id].khz, on: orbAiring(id, n).on, step: a.counters["ob:copy"] ? 1 : 0 })),
    };
  }

  // ---------------------------------------------------------------- le azioni
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const no = (error: string): R => ({ ok: false, error }), m = meOf(a);
    if (p.dev && dev()) return devAct(a, m, p);
    turn(a, m);
    const say = (says: string, gains: string[] = [], more: Partial<NumReply> = {}): R => (touch(a), { ok: true, data: { says, gains, ...more, view: view(a) } satisfies NumReply });
    const n = typeof p.net === "string" ? netById(p.net) : null, q = n ? m.nets[n.id] : undefined;
    switch (p.cmd) {
      case "view": if (p.open) { first(a, "open"); if (!m.open) (m.open = true), dirty.add(a.id); m.seenWeek = weekNow(); for (const s of m.sheets) s.seen = true; dirty.add(a.id); } return say("");
      case "ear": {
        const own = here(a).city; if (p.city === own) { m.ear = "", (m.tune = null); return say("Di nuovo dalla tua finestra."); }
        const e = EARS.find((x) => x.city === p.city); if (!e) return no("lì il Circolo non ha nessuno");
        if (!m.ears.includes(e.city)) { if (a.credits < e.cost) return no(`servono ${fmtCr(e.cost)}`); cash(a, -e.cost), m.ears.push(e.city), stat(a, "host"), peak(a, "ears", m.ears.length); const r = hostOf(e.city); if (r) people.meet(a, r.id, 6); }
        m.ear = e.city, (m.tune = null), stat(a, "away"); return say("La cornetta sul tavolo, la radio accesa, la finestra aperta su un'altra città.");
      }
      case "buy": {
        if (!isIn(GEAR_IDS, p.id)) return no("quell'attrezzo non esiste"); if (m.gear.includes(p.id)) return no("ce l'hai già"); const g = GEARS[p.id]; if (a.credits < g.cost) return no(`servono ${fmtCr(g.cost)}`);
        cash(a, -g.cost), m.gear.push(p.id), stat(a, "gear"), peak(a, "gears", m.gear.length); return say(g.note);
      }
      case "tune": {
        const s = signals(a, m).find((x) => x.id === p.id); if (!s) return no("lì, adesso, non c'è più nessuno");
        if (!s.real) { if (!m.decoys.includes(s.id)) m.decoys = [s.id, ...m.decoys].slice(0, 60), stat(a, "decoy"), first(a, `decoy:${s.kind}`); return say(pick(DECOY[s.kind])); }
        const { n: net, x } = s.real, city = earOf(a, m), seed = `${net.id}:${x.day}:${x.turn}:${a.id}:${m.n += 1}`, empty = emptyAt(net, x.day, x.k), vice = from(net.vices, `${net.id}:${x.day}:${x.k}:quale`);
        m.tune = { sig: s.id, net: net.id, day: x.day, k: x.k, rep: x.rep, turn: x.turn, khz: x.khz, city, q: s.q, seed, at: now() }, stat(a, "tune");
        return say("", [], { tune: { sig: s.id, seed, groups: groupsOf(net, x.day, x.k, empty), q: s.q, call: net.call, format: net.format, voice: net.voice, lang: net.lang, tool: net.tool, seedNet: net.seed, vice } });
      }
      case "copy": {
        const c = m.tune; if (!c) return no("la trasmissione è finita"); if (!okTune(p.hand)) return no("sul foglio non c'è niente"); const net = netById(c.net)!; m.tune = null;
        const g = take(a, m, net, { net: net.id, day: c.day, k: c.k, rep: c.rep, turn: c.turn, khz: c.khz }, c.city, c.q, p.hand, c.seed, false);
        return say(g.s.empty ? pick(NULLED) : g.s.holes > 24 ? pick(HOLED) : pick(COPIED), g.gains, { sheet: g.s, got: g.found, bad: g.s.holes > 24 });
      }
      case "file": {
        if (!n || !q || !q.n) return no("prima serve un foglio"); if (q.filed) return no("la scheda c'è già"); if (q.wait > now()) return no("riascolta il nastro con calma: fra poco si riprova");
        const ok = [p.format === n.format, p.voice === n.voice, p.lang === n.lang, p.tool === n.tool].filter(Boolean).length;
        if (ok < 4) { q.wait = now() + 3 * MIN, stat(a, "misfile"); return say(fill(FILE_NO, { n: String(ok) }), [], { bad: true }); }
        q.filed = true, (q.wait = 0), stat(a, "file"), count(m, "schede"), points(a, m, 4); for (const k of [`format:${n.format}`, `voice:${n.voice}`, `lang:${n.lang}`, `tool:${n.tool}`, `grade:${n.grade}`]) if (a.counters[`nu:${k}`] === undefined) stat(a, k), stat(a, `all:${k.split(":")[0]}`); if (n.grade >= 4) stat(a, "rare"); if (n.grade === 5) stat(a, "rarest"); if (n.grade === 6) stat(a, "unfiled");
        write(m, `${n.code} ha una scheda.`); return say(FILE_OK, [xp(a, 14 + n.grade * 6), cash(a, 30 + n.grade * 20)], { got: Math.random() < 0.35 ? gotCase(a, m) : null });
      }
      case "name": {
        if (!n || !q?.filed) return no("prima va schedata"); if (world.names[n.id]) return no("un nome ce l'ha già"); const t = String(p.name ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24); if (t.length < 3) return no("un nome di almeno tre lettere");
        if (Object.values(world.names).some((x) => x.t.toLowerCase() === t.toLowerCase()) || Object.entries(world.nick).some(([id, x]) => id !== n.id && x.toLowerCase() === t.toLowerCase())) return no("quel nome è già di un'altra");
        world.names[n.id] = { t, by: a.handle, id: a.id, at: now() }, (worldDirty = true), stat(a, "name"), points(a, m, 2); return say("Da oggi, in tutti i quaderni, si chiama così.", [xp(a, 15)]);
      }
      case "rule": case "hop": {
        if (!n || !q) return no("quella rete non è nel cassetto"); const c = card(a, m, n.id, clubMarks(m))!, l: readonly string[] = p.cmd === "rule" ? c.ruleOpts : c.hopOpts; if (!l.length) return no("sul calendario ci sono ancora pochi segni"); if (!l.includes(String(p.pick))) return no("scegli una delle quattro"); if (q.wait > now()) return no("prima serve qualche segno in più");
        if (p.pick !== (p.cmd === "rule" ? n.rule : n.hop)) { q.wait = now() + 2 * H, stat(a, "misrule"); return say(RULE_NO, [], { bad: true }); }
        if (p.cmd === "rule") (q.rule = true), first(a, `rule:${n.rule}`), stat(a, "rule"); else (q.hop = true), first(a, `hop:${n.hop}`), stat(a, "hop"); if (q.rule && q.hop) stat(a, "clock"); points(a, m, 4); return say(RULE_OK, [xp(a, 25)]);
      }
      case "book": {
        if (!n || !q) return no("quella rete non è nel cassetto"); const day = Number(p.day), t = Number(p.turn), khz = Number(p.khz), city = earOf(a, m);
        if (!Number.isInteger(day) || !Number.isInteger(t) || t < 0 || t >= TURNS || !(khz >= HF_LO && khz <= HF_HI + 2000)) return no("quell'appuntamento non esiste"); if (at(day, t) < now() || day > dayOf(now()) + 7) return no("fra adesso e sette giorni"); if (n.format === "ronzio") return no("quella non smette mai: basta girare la manopola");
        if (m.books.length >= rig(a, m).books) return no("i registratori sono tutti occupati"); if (m.books.some((b) => b.day === day && b.turn === t)) return no("a quell'ora stai già registrando"); m.books.push({ id: `b${(m.n += 1)}`, net: n.id, day, turn: t, khz: Math.round(khz), city }), stat(a, "book"); return say("Il registratore aspetta. È bravo, in quello.");
      }
      case "unbook": { const b = m.books.find((x) => x.id === p.id); if (!b) return no("quel nastro non c'è"); m.books.splice(m.books.indexOf(b), 1); return say("Nastro riavvolto."); }
      case "place": {
        if (!n || !q) return no("quella rete non è nel cassetto"); if (q.city) return no("il posto lo sai già"); const c = card(a, m, n.id, [])!; if (c.fixes.length < 3) return no("servono almeno tre rilevamenti, da città diverse"); if (!townByName.has(String(p.city))) return no("quella città non è sulla carta"); if (q.wait > now()) return no("prima serve una misura migliore");
        if (n.key === "muto" || p.city !== n.city) { q.wait = now() + 3 * H, stat(a, "misplace"); return say(PLACE_NO, [], { bad: true }); }
        q.city = true, stat(a, "place"), first(a, `at:${n.city}`), count(m, "luoghi trovati"), points(a, m, 6), write(m, `${nameOf(n)} trasmette da ${n.city}.`); if (c.fixes.length === 3) stat(a, "three"); peak(a, "farthest", Math.round(kmApart(n, spotOf(w.shops.home(a).city))));
        return say(PLACE_OK, [xp(a, 45), cash(a, 120 + n.grade * 50)], { got: Math.random() < 0.5 ? gotCase(a, m) : null });
      }
      case "pad": {
        if (!n || !q || q.n < 3) return no("prima servono tre fogli"); if (n.key !== "blocco") return no("il Circolo non ha niente, su questa rete"); if (m.pads.includes(n.id)) return no("la pagina ce l'hai già"); if (m.day.buy) return no("una pagina al giorno: chi le vende non ama la fretta"); if (a.credits < PAD_CR) return no(`servono ${fmtCr(PAD_CR)}`);
        cash(a, -PAD_CR), (m.day.buy = true), m.pads.push(n.id), stat(a, "pad"); return say("Una busta dentro una busta. Dentro, venti cifre e nessuna spiegazione.");
      }
      case "table": {
        if (!n || !q || q.n < 3) return no("prima servono tre fogli"); if (!isIn(WAY_IDS, p.way)) return no("quella strada non c'è"); if (q.read) return no("quel codice lo leggi già"); q.way = p.way; return say("", [], { puzzle: puzzleOf(n, p.way, m.pads.includes(n.id), dayOf(q.at)).puzzle });
      }
      case "solve": {
        if (!n || !q || !q.way || q.n < 3) return no("sul tavolo non c'è niente"); if (q.read) return no("quel codice lo leggi già"); if (q.wait > now()) return no("gli occhi si incrociano: una pausa, poi si riprova"); const way = q.way, k = puzzleOf(n, way, m.pads.includes(n.id), dayOf(q.at));
        stat(a, "try"); if (!k.ok(p.ans)) { q.wait = now() + 10 * MIN, stat(a, "wrong"); return say(WAY_NO[way], [], { bad: true }); }
        q.read = true, (q.wait = 0), stat(a, "read"), first(a, `way:${way}`), stat(a, `by:${way}`), first(a, `owner:${n.owner}`), count(m, "codici capiti"), points(a, m, 10), people.meet(a, listenerOf(n).id, 1), write(m, `${nameOf(n)}: adesso si legge.`); const gains = [xp(a, 60 + n.grade * 15), cash(a, 200 + n.grade * 80)];
        for (const s of m.sheets.filter((x) => x.net === n.id && readable(x))) gains.push(...follow(a, m, n, s, Number(s.id.split(":")[2])));
        return say(WAY_YES[way], gains, { got: gotCase(a, m) });
      }
      case "go": case "send": {
        const l = m.leads.find((x) => x.id === p.id); if (!l) return no("quell'appuntamento è passato"); if (l.sent) return no("ci sta già andando qualcuno");
        if (p.cmd === "send") { if (l.kind === "incontro") return no("aspettano te, non un sostituto"); if (a.credits < 60) return no(`servono ${fmtCr(60)}`); cash(a, -60), (l.sent = now() + (5 + (mark(l.id) % 6)) * H); return say(SEND); }
        if (w.travel.cityNow(a) !== l.city) return no("bisogna essere in quella città"); m.leads.splice(m.leads.indexOf(l), 1), stat(a, "dig"), points(a, m, 3);
        if (l.kind === "incontro" && l.pid) { people.meet(a, l.pid, 14), stat(a, "met"); return say(pick(MET), [xp(a, 40), people.secret(a)]); }
        count(m, "consegne trovate"); const net = netById(l.net)!; return say(pick(DIG.got), [cash(a, 260 + net.grade * 70), xp(a, 35)], { got: Math.random() < 0.5 ? gotCase(a, m) : null });
      }
      case "fate": {
        if (!n || !q?.read) return no("prima bisogna capire che cosa dicono"); if (q.fate) return no("hai già scelto"); if (!isIn(FATE_IDS, p.pick)) return no("quella scelta non c'è"); const f = p.pick, r = listenerOf(n), gains: string[] = [];
        q.fate = f, stat(a, "fate"), first(a, `fate:${f}`), stat(a, `end:${f}`), points(a, m, 3); if (f !== "tieni" && f !== "rispondi" && !world.fate[n.id]) (world.fate[n.id] = { k: f, at: now() }), (worldDirty = true); else if (f === "rispondi" && !world.fate[n.id]) (world.fate[n.id] = { k: f, at: now() }), (worldDirty = true);
        if (f === "vendi") gains.push(cash(a, 350 + n.grade * 260)), (a.ethics = clamp(a.ethics - 6, -100, 100)); if (f === "consegna") (a.heat = Math.max(0, a.heat - 20)), (a.ethics = clamp(a.ethics + 3, -100, 100)), gains.push("meno calore addosso"), people.note(r.id, "ha ricevuto una visita della Guardia, per via di una radio");
        if (f === "avverti") people.meet(a, r.id, 25), (a.ethics = clamp(a.ethics + 5, -100, 100)), gains.push("molta fiducia, da una persona sola"), people.note(r.id, "ha cambiato la serratura, e ha regalato la radio"); if (f === "tieni") gains.push(xp(a, 60));
        if (f === "rispondi") { a.heat = Math.min(100, a.heat + 14), gains.push(cash(a, 200 + n.grade * 120)); if (n.owner === "solitudine") { game.feat(a, "cisei"); return say(ANSWER, [xp(a, 120)]); } }
        return say(FATE_SAYS[f], gains);
      }
    }
    return no("comando sconosciuto");
  }

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    const n = typeof p.net === "string" ? netById(p.net) : null;
    // tanti fogli in una volta, presi da trasmissioni vere degli ultimi giorni
    if (n && typeof p.sheets === "number") { let k = 0; for (let d = dayOf(now()); d > dayOf(now()) - 30 && k < p.sheets; d -= 1) for (const x of airingsOn(n, d)) if (!x.rep && k < p.sheets && at(d, x.turn) < now()) { const s = `${a.id}:${d}:${x.k}`; take(a, m, n, x, typeof p.city === "string" ? p.city : (m.ears[k % m.ears.length] ?? "Lisbona"), 0.8, driftOf(s), s, false), (k += 1); } }
    if (n && m.nets[n.id]) { const q = m.nets[n.id]!; q.wait = 0; if (p.known) q.filed = q.rule = q.hop = q.city = true; if (p.read) q.read = true; }
    if (p.due) for (const b of m.books) (b.day = dayOf(now()) - 1);
    if (p.arrive) for (const l of m.leads) if (l.sent) l.sent = now() - 1;
    if (p.cases) while (gotCase(a, m));
    if (typeof p.count === "string") game.bump(a, p.count, Number(p.n ?? 1));
    touch(a);
    const ans = n ? { n, way: n.key } : null;
    return { ok: true, data: { m, ans, view: view(a), nets: netsAt(now()), nicks: netsAt(now()).map(nick) } };
  }

  // ---------------------------------------------------------------- come si lega al resto
  /** Pagine di codice in giro per il mondo: in una radio aperta sul banco, dentro una sede, in tasca al robot. */
  const bump0 = game.bump.bind(game), ODDS: Record<string, number> = { "bn:done": 0.12, "st:out": 0.2, "ro:out": 0.12, "fu:watch": 0.15 };
  game.bump = (a, k, n = 1) => {
    const r = bump0(a, k, n), o = ODDS[k];
    if (o && !a.npc && Math.random() < o) { const m = mine.get(a.id) ?? (a.counters["nu:net"] ? meOf(a) : null), id = m && Object.keys(m.nets).find((x) => { const y = netById(x); return y?.key === "blocco" && !m.nets[x]!.read && !m.pads.includes(x); }); if (m && id) { const t = fill(pick(PAD_FOUND), { k: nameOf(netById(id)!) }); m.pads.push(id), stat(a, "pad"), stat(a, "padfound"), write(m, t), game.out.toast(a.id, t, "ok"), touch(a); } }
    return r;
  };
  let beat = 0;
  game.onPulse.push(() => { if (now() - beat < 2 * MIN) return; beat = now(); for (const [id, m] of mine) { const a = game.agents.get(id); if (a && !a.npc && (m.books.some((b) => at(b.day, b.turn) + TURN <= now()) || m.leads.some((l) => l.sent && l.sent <= now()))) turn(a, m), touch(a); } });
  game.numPulse = (a): NumPulse => { const m = mine.get(a.id) ?? (a.counters["nu:open"] ? meOf(a) : null); if (!m?.open) return null; return { book: m.sheets.some((s) => s.auto && !s.seen), lead: m.leads.some((l) => !l.sent && l.city === w.travel.cityNow(a)), on: 0 }; };
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "numbers" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("numbers", id, m); else game.store.remove("numbers", id), mine.delete(id); }
      dirty.clear();
      if (worldDirty) { worldDirty = false; for (const o of [world.names, world.fate]) for (const id of Object.keys(o)) { const n = netById(id); if (!n || now() > n.dies + 60 * DAY) delete o[id]; } for (const id of Object.keys(world.nick)) { const n = netById(id); if (!n || now() > n.dies + 400 * DAY) delete world.nick[id]; } game.store.put("numbers", "world", world); }
    },
    meOf, view, world,
    /** Una pagina di codice arrivata da un'altra parte: torna il nome della rete, se chi gioca la conosce già. */
    gift(a: AgentDoc, id: string): string | null { const m = meOf(a), n = netById(id); if (!n || !m.nets[id] || m.pads.includes(id)) return null; m.pads.push(id), stat(a, "pad"), stat(a, "padfound"), touch(a); return nameOf(n); },
  };
}
export type Numbers = ReturnType<typeof installNumbers>;
void STEPS, has; export type { HopId, LangId, ToolId, VoiceId };
