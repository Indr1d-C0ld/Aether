// La giornata (regole in shared/today.ts): mette in fila quello che gli altri sistemi sanno già, sceglie che cosa mostrarti
// secondo come giochi, tiene i propositi e scrive il diario. Non aggiunge scadenze: le legge.
import { SETS } from "../shared/slow.ts";
import { GRADES, SETS as SKY_SETS } from "../shared/traffic.ts";
import { SETS as SALA_SETS } from "../shared/sala.ts";
import type { AgentDoc, Game } from "./game.ts";
import { TRACKS } from "../shared/achievements.ts";
import { KINDS, SATS, STATIONS } from "../shared/orbit.ts";
import { WEATHER, type CrowdNow, type Face, type Weather } from "../shared/crowd.ts";
import { featDef } from "../shared/depth.ts";
import { fmtCr, rankOf } from "../shared/rules.ts";
import { TAB_XP } from "../shared/guide.ts";
import { AIMS, AIMS_MAX, AIM_GAIN, AREAS, AREA_IDS, FULL_GAIN, MOOD_IDS, NOTE_MAX, PAGES_MAX, aimById, tally, type Aim, type AimRow, type AreaId, type Card, type Habits, type MoodId, type News, type Page, type Slot, type SpotId, type TodayView } from "../shared/today.ts";
import type { AgencyView } from "../shared/agency.ts";
import type { OnAirView } from "../shared/onair.ts";
import { JOB_KIND, type FurgoReply } from "../shared/van.ts";
import type { LoneReply } from "../shared/loners.ts";
import { AIMS as ASKS, type CallsReply } from "../shared/calls.ts";
import { HAZARDS, LEVELS } from "../shared/air.ts";
import type { SkyReply } from "../shared/sky.ts";
import { METRICS, type LedgerReply } from "../shared/ledger.ts";
import type { AliasReply } from "../shared/alias.ts";
import { PLACES } from "../shared/alias.ts";
import type { CourtReply } from "../shared/court.ts";
import type { BenchView } from "../shared/bench.ts";
import type { BlockView } from "../shared/block.ts";
import type { PhotoView } from "../shared/photo.ts";
import type { RadioView } from "../shared/radio.ts";
import type { SiteView } from "../shared/site.ts";
import type { TravelView } from "../shared/travel.ts";
import { atLocal, hash, localDay, residentById, roll, townByName, weatherOf } from "./crowd-gen.ts";
import { seenAs, streetPic } from "./photo-gen.ts";
import { FULL_LINES, HELLO, HELLO_AWAY, HELLO_SKY, LINES, QUIET, TITLES } from "./today-text.ts";
import type { World } from "./world.ts";

const now = () => Date.now();
const DAY = 86400_000;
const HOUR = 3600_000;
const today = () => Math.floor(now() / DAY);
const FRESH = 12_000;
/** Raccogliere le carte costa (fino a un decimo di secondo): dopo un'azione si rifanno, ma ci si riposa dieci volte il tempo che ci è voluto. */
const REST = 10;

type DayDoc = { d: number; c0: Record<string, number>; cr0: number; xp0: number; feats0: number; aims: string[]; offer: string[]; swapped: boolean; paid: string[]; full: boolean; min: number; hours: Record<number, number>; cities: Record<string, number>; mood: MoodId | null; note: string; noted?: boolean; felt?: boolean };
type Me = { day: DayDoc; pages: Page[]; hours: number[]; week: number[]; min: number; days: number; full: number; kept: number; /** gli oggetti della stanza già toccati */ spots?: SpotId[] };
type State = { me: Record<string, Me> };
type R = { ok: boolean; error?: string; note?: string; data?: unknown };

/** I contatori che la giornata guarda: gli altri non si fotografano. */
const KEYS = [...new Set([...AREA_IDS.flatMap((a) => AREAS[a].by.map(([k]) => k)), ...AIMS.flatMap((a) => a.keys), ...LINES.map((l) => l.k), "arrests"])];
const EXACT = new Set(KEYS.filter((k) => !k.endsWith("*")));
const PREFIX = KEYS.filter((k) => k.endsWith("*")).map((k) => k.slice(0, -1));
const watched = (k: string) => EXACT.has(k) || PREFIX.some((p) => k.startsWith(p));

export function installToday(game: Game, w: Pick<World, "crowd" | "shops" | "block" | "travel" | "orgs" | "sky" | "orbit" | "robot" | "numbers" | "slow" | "traffic" | "sala">) {
  const people = w.crowd.api;
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("today", "state") ?? {}) };
  let dirty = false;
  const cache = new Map<string, { at: number; ms: number; old: boolean; cards: Card[]; slots: Slot[]; news: News[] }>();
  /** È successo qualcosa: le carte raccolte sono da rifare. */
  const stale = (id: string) => { const hit = cache.get(id); if (hit) hit.old = true; };

  const shot = (a: AgentDoc) => Object.fromEntries(Object.entries(a.counters).filter(([k]) => watched(k)));
  const blankDay = (a: AgentDoc): DayDoc => ({ d: today(), c0: shot(a), cr0: a.credits, xp0: a.xp, feats0: a.feats.length, aims: [], offer: [], swapped: false, paid: [], full: false, min: 0, hours: {}, cities: {}, mood: null, note: "" });
  const homeOf = (a: AgentDoc) => w.shops.home(a);
  const cityOf = (a: AgentDoc) => w.travel.cityNow(a) ?? homeOf(a).city;

  function meOf(a: AgentDoc): Me {
    let m = state.me[a.id];
    if (!m) {
      m = state.me[a.id] = { day: blankDay(a), pages: [], hours: Array.from({ length: 24 }, () => 0), week: Array.from({ length: 7 }, () => 0), min: 0, days: 0, full: 0, kept: 0 };
      m.day.offer = offerFor(a, m, 0);
      dirty = true;
      tried(a);
    }
    if (m.day.d !== today()) turn(a, m);
    return m;
  }
  /** Un giorno finisce: se si è fatto qualcosa diventa una pagina, e se ne apre una bianca. */
  function turn(a: AgentDoc, m: Me) {
    m.min += m.day.min;
    if (m.day.min >= 1 || m.day.note) {
      m.pages = [pageOf(a, m), ...m.pages.filter((p) => p.d !== m.day.d)].slice(0, PAGES_MAX);
      m.days += 1;
      game.bump(a, "td:page");
    }
    m.day = blankDay(a);
    m.day.offer = offerFor(a, m, 0);
    cache.delete(a.id);
    dirty = true;
  }

  // ---------------------------------------------------------------- come giochi
  const delta = (a: AgentDoc, m: Me) => Object.fromEntries(Object.entries(shot(a)).map(([k, v]) => [k, Math.max(0, v - (m.day.c0[k] ?? 0))]).filter(([, v]) => v)) as Record<string, number>;
  const byArea = (c: Record<string, number>) => Object.fromEntries(AREA_IDS.map((k) => [k, tally(c, AREAS[k].by)]).filter(([, n]) => n)) as Partial<Record<AreaId, number>>;
  /** Il peso di ogni cosa: tutta la carriera conta poco, le ultime due settimane molto, oggi più di tutto. */
  function shares(a: AgentDoc, m: Me): Partial<Record<AreaId, number>> {
    const sum: Partial<Record<AreaId, number>> = {};
    const add = (by: Partial<Record<AreaId, number>>, k: number) => {
      const total = Object.values(by).reduce((x, y) => x + y, 0);
      if (total) for (const [id, n] of Object.entries(by)) sum[id as AreaId] = (sum[id as AreaId] ?? 0) + (n / total) * k;
    };
    add(byArea(a.counters), 1);
    for (const p of m.pages) { const age = m.day.d - p.d; if (age <= 14) add(p.by, 1 - age / 16); }
    add(byArea(delta(a, m)), 1.5);
    const all = Object.values(sum).reduce((x, y) => x + y, 0) || 1;
    return Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round((v / all) * 1000) / 1000]));
  }
  const opened = (a: AgentDoc, view: string) => !a.guide || a.xp >= (TAB_XP[view] ?? 0);

  // ---------------------------------------------------------------- i propositi
  /** Sei proposte: tre di quello che ti piace, due lì vicino, una di una cosa mai fatta. */
  function offerFor(a: AgentDoc, m: Me, round: number): string[] {
    const sh = shares(a, m);
    const key = `${a.id}:${m.day.d}:${round}`;
    const old = new Set([...m.day.offer, ...m.day.aims]);
    const can = AIMS.filter((x) => (!x.side || x.side === a.faction) && a.xp >= (x.xp ?? 0) && opened(a, AREAS[x.area].view) && !old.has(x.id));
    const dice = (x: Aim) => roll(`${key}:${x.id}`);
    const out: Aim[] = [];
    const take = (l: Aim[], n: number) => { for (const x of l) { if (n <= 0) return; if (out.includes(x) || out.filter((o) => o.area === x.area).length > 1) continue; out.push(x), (n -= 1); } };
    take([...can].sort((x, y) => (sh[y.area] ?? 0) * (0.5 + dice(y)) - (sh[x.area] ?? 0) * (0.5 + dice(x))), 3);
    take([...can].filter((x) => (sh[x.area] ?? 0) < 0.04).sort((x, y) => dice(y) - dice(x)), 1);
    take([...can].filter((x) => x.size < 3).sort((x, y) => dice(y) - dice(x)), 6 - out.length);
    return out.map((x) => x.id);
  }
  const have = (d: Record<string, number>, x: Aim) => Math.min(x.n, tally(d, x.keys.map((k) => [k, 1] as [string, number])));
  function aimRows(a: AgentDoc, m: Me): AimRow[] {
    const d = delta(a, m);
    return m.day.aims.map((id) => ({ id, have: m.day.paid.includes(id) ? aimById.get(id)!.n : have(d, aimById.get(id)!), done: m.day.paid.includes(id) }));
  }
  /** Un contatore è salito: forse un proposito è mantenuto. */
  function check(a: AgentDoc, k: string) {
    const m = state.me[a.id];
    if (!m || m.day.d !== today() || m.day.paid.length >= m.day.aims.length) return;
    let d: Record<string, number> | null = null;
    for (const id of m.day.aims) {
      const x = aimById.get(id);
      if (!x || m.day.paid.includes(id) || !x.keys.includes(k)) continue;
      if (have((d ??= delta(a, m)), x) < x.n) continue;
      m.day.paid.push(id);
      m.kept += 1;
      dirty = true;
      const g = AIM_GAIN[x.size];
      a.credits += g.cr;
      a.xp += g.xp;
      game.bump(a, "earned", g.cr);
      game.bump(a, "td:aim");
      if (x.size === 3) game.bump(a, "td:big");
      if (!(a.counters[`td:in:${x.area}`] ?? 0)) game.bump(a, "td:areas");
      game.bump(a, `td:in:${x.area}`);
      game.out.toast(a.id, `Proposito mantenuto: ${x.label}. +${fmtCr(g.cr)}, +${g.xp} XP`, "ok");
      if (m.day.paid.length === AIMS_MAX && !m.day.full) {
        m.day.full = true;
        m.full += 1;
        a.credits += FULL_GAIN.cr;
        a.xp += FULL_GAIN.xp;
        game.bump(a, "earned", FULL_GAIN.cr);
        game.bump(a, "td:full");
        if (new Set(m.day.aims.map((q) => aimById.get(q)!.area)).size === AIMS_MAX) game.bump(a, "td:mixed");
        game.out.toast(a.id, `Giornata piena: tre propositi su tre. +${fmtCr(FULL_GAIN.cr)}, +${FULL_GAIN.xp} XP`, "ok");
      }
    }
  }
  /** Quante attività diverse hai provato in tutto: si rifà il conto, così vale anche quello che c'era già. */
  function tried(a: AgentDoc) {
    const n = Object.keys(byArea(a.counters)).length - (a.counters["td:try"] ?? 0);
    if (n > 0) game.bump(a, "td:try", n);
  }
  const bump0 = game.bump.bind(game);
  game.bump = (a, k, n = 1) => {
    const r = bump0(a, k, n);
    if (!a.npc && !k.startsWith("td:") && watched(k)) {
      stale(a.id), check(a, k);
      if (a.counters[k] === n) tried(a); // la prima volta di qualcosa
    }
    return r;
  };

  // ---------------------------------------------------------------- il diario
  function marksOf(a: AgentDoc, m: Me): Page["marks"] {
    const out: Page["marks"] = [];
    const r0 = rankOf(m.day.xp0, a.faction);
    const r1 = rankOf(a.xp, a.faction);
    if (r1.index > r0.index) out.push({ at: 0, text: `Grado nuovo: ${r1.name}`, k: "grado" });
    if ((a.counters.arrests ?? 0) > (m.day.c0.arrests ?? 0)) out.push({ at: 0, text: "Una notte in custodia", k: "arresto" });
    for (const id of a.feats.slice(m.day.feats0)) {
      const [key, tier] = id.split("#");
      const name = tier === undefined ? featDef(id)?.name : TRACKS.find((t) => t.key === key)?.names[Number(tier) as 0 | 1 | 2 | 3];
      if (name) out.push({ at: 0, text: name, k: "traguardo" });
    }
    const home = homeOf(a).city;
    for (const c of Object.keys(m.day.cities)) if (c !== home) out.push({ at: 0, text: c, k: "arrivo" });
    return out.slice(0, 14);
  }
  function pageOf(a: AgentDoc, m: Me): Page {
    const d = delta(a, m);
    const by = byArea(d);
    const seed = `${a.id}:${m.day.d}`;
    const of = <T,>(l: readonly T[], k: string): T => l[Math.floor(roll(`${seed}:${k}`) * l.length)]!;
    const top = (Object.entries(by) as [AreaId, number][]).sort((x, y) => y[1] - x[1]).map(([k]) => k);
    // al più due righe per ogni cosa, e prima quelle che hanno riempito la giornata
    const lines: string[] = [];
    for (const area of top) for (const l of LINES.filter((x) => x.area === area && d[x.k]).sort((x, y) => d[y.k]! - d[x.k]!).slice(0, 2)) lines.push(of(d[l.k] === 1 ? l.one : l.many, l.k).replaceAll("{n}", String(d[l.k])));
    const start = m.day.d * DAY;
    const met = Object.entries(w.crowd.state.know[a.id] ?? {}).filter(([, k]) => k.at >= start && k.at < start + DAY).sort((x, y) => y[1].at - x[1].at).map(([id]) => residentById.get(id)!).filter(Boolean).slice(0, 3);
    if (met.length) lines.push(met.length === 1 ? `Fra le facce di oggi: ${met[0]!.name}.` : `Fra le facce di oggi: ${met.slice(0, -1).map((r) => r.name).join(", ")} e ${met.at(-1)!.name}.`);
    if (m.day.full) lines.push(of(FULL_LINES, "full"));
    const city = Object.entries(m.day.cities).sort((x, y) => y[1] - x[1])[0]?.[0] ?? cityOf(a);
    const t = townByName.get(city) ?? homeOf(a);
    const h = Number(Object.entries(m.day.hours).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 18);
    const sky = weatherOf(t, m.day.d, h);
    const quiet = !lines.length;
    return {
      d: m.day.d, city, sky, title: quiet ? of(QUIET.title, "t") : of(TITLES[top[0] ?? "casa"], "t"), lines: quiet ? [of(QUIET.lines, "l")] : lines.slice(0, 9), by,
      cr: a.credits - m.day.cr0, xp: a.xp - m.day.xp0, min: Math.round(m.day.min), aims: aimRows(a, m), full: m.day.full,
      pic: streetPic(city, h + 0.25, m.day.d, sky, seed, met.map((r, i) => seenAs(r, (["strada", "giro", "spesa"] as const)[i % 3]!))),
      mood: m.day.mood, note: m.day.note, marks: marksOf(a, m),
    };
  }

  // ---------------------------------------------------------------- che cosa ti aspetta
  const read = <T,>(a: AgentDoc, act: string, p: Record<string, unknown> = { cmd: "view" }): T | null => {
    try {
      const r = game.socialAct?.(a, act, p);
      return r?.ok ? (r.data as T) : null;
    } catch (err) {
      game.onActFault(`giornata/${act}`, err); // una scheda rotta non deve portarsi via la prima pagina
      return null;
    }
  };
  function gather(a: AgentDoc) {
    const hit = cache.get(a.id);
    if (hit && now() - hit.at < (hit.old ? Math.min(FRESH, hit.ms * REST) : FRESH)) return hit;
    const began = performance.now();
    const cards: (Card & { score: number })[] = [];
    const slots: Slot[] = [];
    const news: News[] = [];
    const t0 = now();
    const home = homeOf(a);
    const base = atLocal(home.x, localDay(home.x, t0), 0);
    const loc = (at: number) => Math.round(((at - base) / HOUR) * 100) / 100;
    const add = (c: Omit<Card, "until" | "pay" | "who"> & Partial<Card> & { score: number }) => {
      if (!opened(a, c.go.view)) return;
      const left = c.until ? c.until - t0 : Infinity;
      if (left <= 0) return;
      const hot = left < 3 * HOUR && c.tone === "aperto";
      cards.push({ until: null, pay: null, who: null, ...c, tone: hot ? "urgente" : c.tone, score: c.score + (hot ? 40 : 0) });
      if (c.until && (c.tone === "aperto" || c.tone === "urgente") && loc(c.until) < 24) slots.push({ id: `s:${c.id}`, from: loc(c.until), to: null, title: c.title, sub: "scade", k: "scadenza", go: c.go });
    };
    const face = (r: { id: string; name: string | null; face: Face | null } | null | undefined): Card["who"] => (r?.name && r.face ? { id: r.id, name: r.name, face: r.face } : null);

    // la guida: chi arriva ha una cosa sola da fare
    if (a.guide && a.guide.stage !== "off") add({ id: "guida", area: "rete", tone: "urgente", spot: "terminale", title: "C'è un lavoro per te", text: "Il primo è facile, e nessuno ti mette fretta. La guida ti accompagna passo per passo.", go: { view: "board" }, act: "Vai in Bacheca", score: 200 });
    // i contratti presi
    for (const m of game.missions.values()) {
      if (m.takenBy !== a.id || m.status !== "taken") continue;
      add({ id: `m:${m.id}`, area: a.faction === "red" ? "rete" : "caccia", tone: "aperto", spot: "terminale", title: m.title, text: m.brief, go: { view: "board" }, act: "Riprendi", until: m.expiresAt || null, pay: m.reward, score: 70 });
    }
    for (const i of game.incidents.values()) {
      if (i.actorId !== a.id || i.resolved || !i.touched || i.sweepAt < t0) continue;
      add({ id: `i:${i.opId}`, area: "rete", tone: "urgente", spot: "terminale", title: `La Guardia guarda i log di ${game.nodes.get(i.nodeId)?.org ?? "un sistema"}`, text: "Le tue righe sono ancora lì. Cancellale prima che le leggano.", go: { view: "map" }, act: "Apri la mappa", until: i.sweepAt, score: 95 });
    }
    const unread = a.mail.filter((x) => x.unread);
    if (unread.length) add({ id: "posta", area: "rete", tone: "aperto", spot: "terminale", title: unread.length === 1 ? "Una lettera da leggere" : `${unread.length} lettere da leggere`, from: unread[0]!.from, text: unread[0]!.subject, go: { view: "mail" }, act: "Leggi", score: 44 + Math.min(12, unread.length) });

    // la gente
    const c = read<CrowdNow>(a, "crowd", { cmd: "now" });
    if (c) {
      for (const s of c.stories) {
        if (s.end || s.chosen || !s.opts.some((o) => !o.why)) continue;
        const who = s.cast.find((x) => x.trust > 0) ?? s.cast[0];
        add({ id: `st:${s.id}`, area: "gente", tone: "invito", spot: "telefono", title: s.title, text: s.hist.at(-1)?.text ?? "Qualcuno deve decidere, e potresti essere tu.", go: { view: "people", tab: "storie" }, act: "Di' la tua", until: s.until, who: who ? { id: who.id, name: who.name, face: who.face } : null, score: 34 + (s.cast.some((x) => x.trust > 0) ? 16 : 0) });
      }
      const here = new Set([home.city, cityOf(a)]);
      for (const g of c.gathers) {
        const near = here.has(g.city);
        if (near && loc(g.from) < 26 && loc(g.to) > -2) slots.push({ id: `g:${g.id}`, from: loc(g.from), to: loc(g.to), title: g.label, sub: g.city === home.city ? g.place : g.city, k: g.mine ? "tuo" : "ritrovo", go: { view: "people", tab: "ritrovi" } });
        if (!near || g.gone || g.to < t0 || g.from > t0 + 12 * HOUR) continue;
        add({ id: `g:${g.id}`, area: "gente", tone: "invito", spot: "finestra", title: g.live ? `${g.label}, adesso` : g.label, text: `${g.city}, ${g.place}. Chi ci va torna con ${g.gain}.`, go: { view: "people", tab: "ritrovi" }, act: g.live ? "Vacci" : "Guarda", until: g.to, pay: null, score: g.live ? 46 : 26 });
      }
      for (const x of c.moments) if (x.at > t0 - 6 * HOUR && ["storia", "colpo", "ritrovo"].includes(x.tone)) news.push({ at: x.at, text: x.text, k: "gente", go: { view: "people", tab: "storie" } });
    }

    // il palazzo
    const b = read<BlockView>(a, "block");
    if (b?.me) {
      const ask = b.flats.find((f) => f.favor && f.home && f.favor.opts.some((o) => !o.why));
      if (ask?.favor && b.me.favors > 0) add({ id: "favore", area: "casa", tone: "invito", spot: "porta", title: ask.who?.name ? `Bussa ${ask.who.name}` : "Bussano alla porta", text: ask.favor.text, go: { view: "people", tab: "palazzo", at: home.city }, act: "Apri", who: face(ask.who), score: 38 });
      if (b.me.rest === null && a.heat >= 25) add({ id: "letto", area: "casa", tone: a.heat >= 70 ? "aperto" : "invito", spot: "letto", title: a.heat >= 70 ? "Il calore è alto: dormici sopra" : "Una dormita non guasta", text: "A letto il calore scende, e il mondo si dimentica un poco di te.", go: { view: "people", tab: "palazzo", at: home.city }, act: "Vai a letto", score: 20 + a.heat * 0.5 });
      if (b.ballot.length && !b.ballot.some((x) => x.mine)) add({ id: "voto", area: "casa", tone: "invito", spot: "porta", title: "Sulle scale si vota", text: "Il palazzo deve scegliere il prossimo lavoro in comune, e il tuo voto conta come gli altri.", go: { view: "people", tab: "palazzo", at: home.city }, act: "Vota", until: b.until, score: 22 });
    }

    // i viaggi
    const tp = game.travelPulse?.(a) ?? null;
    if (tp) slots.push({ id: "arrivo", from: loc(tp.end), to: null, title: `Arrivo a ${tp.to}`, sub: "il tuo viaggio", k: "arrivo", go: { view: "people", tab: "viaggi" } });
    const carry = read<TravelView>(a, "travel")?.desk.job;
    if (carry) add({ id: "pacco", area: "viaggi", tone: "aperto", spot: "valigia", title: `Una consegna per ${carry.to}`, text: `In valigia: ${carry.what}. Qualcuno, all'altro capo, guarda l'orologio.`, go: { view: "people", tab: "viaggi" }, act: "Guarda i treni", until: carry.until, pay: carry.pay, score: 62 });
    if (!tp && !carry && cityOf(a) !== home.city) add({ id: "ritorno", area: "viaggi", tone: "invito", spot: "valigia", title: `Sei ancora a ${cityOf(a)}`, text: `Casa è a ${home.city}. Il tabellone delle partenze cambia ogni pochi minuti.`, go: { view: "people", tab: "viaggi" }, act: "Le partenze", score: 24 });

    // l'etere
    const rf = game.radioPulse?.(a) ?? null;
    if (rf?.van) add({ id: "furgone", area: "etere", tone: "urgente", spot: "radio", title: "Un furgone gira intorno al tuo isolato", text: "Ha l'antenna sul tetto e nessuna fretta. Spegni, oppure cambia posto.", go: { view: "radio" }, act: "Spegni", until: null, score: 120 });
    const rv = opened(a, "radio") ? read<RadioView>(a, "radio") : null;
    if (rv?.job) add({ id: "rfjob", area: "etere", tone: "aperto", spot: "radio", title: "Un incarico nell'etere", from: rv.job.client, text: rv.job.what, go: { view: "radio", tab: "incarichi" }, act: "Riprendi", until: rv.job.until ?? null, pay: rv.job.pay, score: 60 });
    else if (rv?.offers.length) { const o = rv.offers[0]!; add({ id: "rfoff", area: "etere", tone: "invito", spot: "radio", title: "Cercano un orecchio fino", from: o.client, text: o.what, go: { view: "radio", tab: "incarichi" }, act: "Ascolta", pay: o.pay, score: 24 }); }
    if (rv?.fox && !rv.foxWhy) add({ id: "volpe", area: "etere", tone: "invito", spot: "radio", title: "C'è una trasmittente nascosta in città", text: "Si trova girando l'antenna e camminando. Vince chi arriva prima.", go: { view: "radio", tab: "incarichi" }, act: "Cercala", score: 20 });

    // sul posto
    const sv = opened(a, "site") ? read<SiteView>(a, "site") : null;
    if (sv) {
      if (sv.run) add({ id: "sede", area: "sedi", tone: "urgente", spot: "borsone", title: "Hai lasciato una porta aperta alle tue spalle", text: "Il tempo, là dentro, è fermo dove l'hai lasciato.", go: { view: "site" }, act: "Torna dentro", score: 130 });
      for (const x of sv.loose.slice(0, 2)) add({ id: `lo:${x.id}`, area: "sedi", tone: "aperto", spot: "borsone", title: "Hai in borsa una cosa che scotta", from: x.org, text: `${x.label}. Decidi che cosa farne.`, go: { view: "site" }, act: "Decidi", pay: x.val, score: 58 });
      if (sv.job) add({ id: "sejob", area: "sedi", tone: "aperto", spot: "borsone", title: `Ti aspettano a ${sv.job.org}`, text: sv.job.text, go: { view: "site" }, act: "Riprendi", until: sv.job.until, pay: sv.job.pay, who: face(sv.job.who), score: 60 });
      else { const j = sv.jobs.find((x) => !x.why); if (j) add({ id: "seoff", area: "sedi", tone: "invito", spot: "borsone", title: j.kind === "commissione" ? "Una commissione delicata" : j.kind === "collaudo" ? "Ti pagano per entrare" : "Serve qualcuno di ronda", text: j.text, go: { view: "site", tab: "incarichi" }, act: "Leggi", pay: j.pay, who: face(j.who), score: 26 }); }
    }

    // il telefono
    const ph = opened(a, "photo") ? read<PhotoView>(a, "photo") : null;
    if (ph) {
      const msg = ph.msgs.find((x) => !x.read);
      if (msg) add({ id: "msg", area: "foto", tone: "aperto", spot: "telefono", title: ph.unread === 1 ? "Un messaggio sul telefono" : `${ph.unread} messaggi sul telefono`, from: msg.from?.name ?? "Numero sconosciuto", text: msg.text, go: { view: "photo", tab: "messaggi" }, act: "Leggi", score: 42 });
      const rq = ph.reqs.find((x) => !x.done);
      if (rq) add({ id: "foto", area: "foto", tone: "invito", spot: "telefono", title: "Qualcuno cerca una fotografia", text: rq.text, go: { view: "photo", tab: "macchina" }, act: "Prendi la macchina", pay: rq.pay, who: face(rq.from), score: 25 });
      const cs = ph.cases.find((x) => !x.done);
      if (cs) add({ id: "indagine", area: "foto", tone: "invito", spot: "telefono", title: "Un'indagine fra le foto", text: cs.text, go: { view: "photo", tab: "indagini" }, act: "Guarda bene", pay: cs.pay, who: face(cs.from), score: 23 });
      if (!ph.show.entry) slots.push({ id: "mostra", from: loc(ph.show.until), to: null, title: "Si chiude la mostra", sub: "le foto della settimana", k: "sistema", go: { view: "photo", tab: "rullino" } });
    }

    // il banco
    const bv = opened(a, "bench") ? read<BenchView>(a, "bench") : null;
    if (bv) {
      const j = [...bv.jobs].filter((x) => !x.week).sort((x, y) => x.due - y.due)[0];
      if (j) add({ id: `bn:${j.id}`, area: "banco", tone: "aperto", spot: "banco", title: "Sul banco c'è un lavoro a metà", text: j.text, go: { view: "bench" }, act: "Riprendi il cacciavite", until: j.due, pay: j.pay, who: face(j.who), score: 58 });
      else if (bv.offers.length) { const o = bv.offers[0]!; add({ id: `bo:${o.id}`, area: "banco", tone: "invito", spot: "banco", title: bv.offers.length === 1 ? "Qualcuno aspetta con una cosa rotta" : `In ${bv.offers.length} aspettano con una cosa rotta`, text: o.text, go: { view: "bench", tab: "clienti" }, act: "Apri bottega", pay: o.pay, who: face(o.who), score: 25 }); }
    }

    // l'agenzia
    const av = opened(a, "agency") ? read<AgencyView>(a, "agency") : null;
    if (av) {
      if (av.end) add({ id: "fine", area: "agenzia", tone: "urgente", spot: "sughero", title: `Hai un nome in mano: ${av.end.title}`, text: "Adesso tocca a te decidere che cosa farne.", go: { view: "agency" }, act: "Decidi", score: 110 });
      for (const k of av.cases.slice(0, 3)) add({ id: `ag:${k.id}`, area: "agenzia", tone: "aperto", spot: "sughero", title: k.title, text: k.news?.text ?? k.text, go: { view: "agency", tab: "casi" }, act: "Torna al sughero", until: k.due, pay: k.pay, who: face(k.client), score: 60 });
      if (!av.cases.length && av.offers.length) { const o = av.offers[0]!; add({ id: `ao:${o.id}`, area: "agenzia", tone: "invito", spot: "sughero", title: o.title, text: o.text, go: { view: "agency" }, act: "Ascolta", pay: o.pay, who: face(o.client), score: 28 }); }
      const ch = av.chores.find((x) => !x.done && !x.why);
      if (ch) add({ id: `ac:${ch.id}`, area: "agenzia", tone: "gusto", spot: "sughero", title: "Un lavoretto da mezz'ora", text: ch.text, go: { view: "agency", tab: "pratiche" }, act: "Prendilo", pay: ch.pay, who: face(ch.client), score: 14 });
    }

    // la radio pirata
    const ov = opened(a, "onair") ? read<OnAirView>(a, "onair") : null;
    if (ov?.open) {
      if (ov.raid) add({ id: "bussa", area: "onda", tone: "urgente", spot: "radio", title: "La Guardia è alla porta della stazione", text: ov.raid.text, go: { view: "onair" }, act: "Decidi", until: ov.raid.until, score: 112 });
      const l = ov.letters.filter((x) => !x.done);
      if (l.length) add({ id: `ol:${l[0]!.id}`, area: "onda", tone: "invito", spot: "radio", title: l.length === 1 ? "Una lettera per la tua stazione" : `${l.length} lettere per la tua stazione`, text: l[0]!.text, go: { view: "onair", tab: "posta" }, act: "Leggi", who: face({ id: l[0]!.pid ?? "", name: l[0]!.from, face: l[0]!.who }), score: 30 });
      for (const x of ov.wishes.slice(0, 1)) add({ id: `ow:${x.who}`, area: "onda", tone: "aperto", spot: "radio", title: `Una promessa in diretta a ${x.who}`, text: `Aspetta di sentire: ${x.what}`, go: { view: "onair", tab: "palinsesto" }, act: "Apri il palinsesto", until: x.until, score: 50 });
      if (!ov.raid && ov.voice > 0 && !ov.liveWhy) add({ id: "ov", area: "onda", tone: "gusto", spot: "radio", title: ov.white ? "Notte bianca: tutti in ascolto" : "Il microfono è libero", text: ov.white ? "È sabato sera e nessuno dorme. Una diretta, adesso, la sentono in tanti." : "Una diretta di quarantotto secondi, e poi il disco giusto.", go: { view: "onair" }, act: "Vai in diretta", score: ov.white ? 40 : 15 });
    } else if (ov) add({ id: "oa", area: "onda", tone: "gusto", spot: "radio", title: "Una soffitta con un trasmettitore", text: "Scalda già. Manca solo qualcuno che dica qualcosa.", go: { view: "onair" }, act: "Vai a vedere", score: 16 });
    // il centralino
    const cv = opened(a, "calls") ? (read<CallsReply>(a, "calls")?.view ?? null) : null;
    if (cv?.open) {
      if (cv.tapped) add({ id: "ascolta", area: "filo", tone: "urgente", spot: "telefono", title: "C'è chi ascolta sulla linea", text: cv.tapped.text, go: { view: "calls", tab: "quadro" }, act: "Decidi", until: cv.tapped.until, score: 104 });
      const x = cv.rings[0];
      if (x) add({ id: `cr:${x.id}`, area: "filo", tone: "invito", spot: "telefono", title: cv.rings.length === 1 ? "Una spia accesa al centralino" : `${cv.rings.length} spie accese al centralino`, text: x.text, go: { view: "calls", tab: "quadro" }, act: "Rispondi", ...(x.pid && x.face ? { who: face({ id: x.pid, name: x.from, face: x.face }) } : {}), score: 34 });
      const j = cv.jobs.find((q) => !q.done);
      if (j && cv.coins > 0 && !cv.tapped) add({ id: `cj:${j.id}`, area: "filo", tone: "invito", spot: "telefono", title: `Una telefonata per conto di ${j.client.name}`, text: `${ASKS[j.aim].label}: ${j.who.name}, ${j.who.city}.`, go: { view: "calls", tab: "incarichi" }, act: "Leggi l'incarico", who: face({ id: j.client.id, name: j.client.name, face: j.client.face }), score: 27 });
      if (cv.shifts > 0 && !cv.shiftWhy) add({ id: "cs", area: "filo", tone: "gusto", spot: "telefono", title: "Un posto libero alle spine", text: "Sessanta secondi, dodici destinazioni, una città che ha fretta di parlarsi.", go: { view: "calls", tab: "quadro" }, act: "Fai un turno", score: 14 });
    } else if (cv) add({ id: "co", area: "filo", tone: "gusto", spot: "telefono", title: "In fondo al corridoio squilla qualcosa", text: "Un vecchio centralino, ancora attaccato. Manca solo chi risponde.", go: { view: "calls" }, act: "Vai a vedere", score: 17 });
    // il registro
    const lv = opened(a, "record") ? (read<LedgerReply>(a, "ledger")?.view ?? null) : null;
    if (lv) {
      const won = lv.duels.find((q) => q.done === "vinta"), news = lv.bulletins.find((q) => !q.read), bet = lv.duels.filter((q) => !q.done).sort((x, y) => y.have / y.goal - x.have / x.goal)[0], off = lv.pieces.filter((q) => q.slot !== null && q.drift).length;
      if (won) add({ id: `rgw:${won.id}`, area: "misure", tone: "aperto", spot: "giornale", title: "Hai vinto una scommessa contro di te", text: `${METRICS[won.m].label}: ${Math.round(won.have)}, e ne bastavano ${won.goal}.`, go: { view: "record", tab: "sfide" }, act: "Riscuoti", pay: won.pay, score: 60 });
      if (news) add({ id: `rgn:${news.w}`, area: "misure", tone: "gusto", spot: "giornale", title: "È uscito il bollettino della settimana", text: `Il titolo è «${news.title}».`, go: { view: "record", tab: "bollettino" }, act: "Leggilo", score: 33 });
      if (bet && bet.have >= bet.goal * 0.5) add({ id: `rgb:${bet.id}`, area: "misure", tone: "aperto", spot: "giornale", title: "La scommessa è a buon punto", text: `${METRICS[bet.m].label}: ${Math.round(bet.have)} su ${bet.goal}.`, go: { view: "record", tab: "sfide" }, act: "Guarda", until: bet.until, pay: bet.pay, score: 24 });
      if (lv.guesses.every((q) => !q.done)) add({ id: `rgg:${lv.day}`, area: "misure", tone: "gusto", spot: "giornale", title: "Tre domande a occhio", text: "Riguardano te e il Reticolo. Non vale contare sulle dita.", go: { view: "record", tab: "sfide" }, act: "Tira a indovinare", score: 12 });
      if (off) add({ id: "rgt", area: "misure", tone: "gusto", spot: "giornale", title: off === 1 ? "Uno strumento sbaglia i conti" : `${off} strumenti sbagliano i conti`, text: "Serve un orecchio, e un giro di vite.", go: { view: "record", tab: "sala" }, act: "Vai a tarare", score: 15 });
    }
    // il meteo: un'allerta riguarda tutti, il resto chi ci è già salito
    {
      const al = [...w.sky.alertsNow()].sort((x, y) => y.level - x.level).find((x) => x.city === home.city) ?? w.sky.alertsNow().find((x) => x.level >= 3), open = opened(a, "sky"), sv = open ? (read<SkyReply>(a, "sky")?.view ?? null) : null;
      const row = al && sv?.alerts.find((x) => x.id === al.id);
      if (al && !row?.mine) add({ id: `mea:${al.id}`, area: "cielo", tone: al.city === home.city ? "urgente" : "aperto", spot: "finestra", title: `${al.city}: ${LEVELS[al.level]}`, text: `Per ${HAZARDS[al.kind].label}. Chi può dà una mano, chi vuole ne approfitta.`, go: { view: "sky", tab: "allerte" }, act: "Guarda che cosa serve", score: al.city === home.city ? 82 : 38 });
      if (sv) {
        const o = [...sv.offers].sort((x, y) => y.pay - x.pay)[0], bad = sv.tools.filter((x) => x.bad), bet = sv.days.find((x) => !x.mine);
        if (sv.chase && !sv.chase.over) add({ id: "mec", area: "cielo", tone: "aperto", spot: "borsone", title: "Un temporale ti aspetta in mezzo a un campo", text: "La caccia è rimasta a metà: lui non si è mosso, e nemmeno tu.", go: { view: "sky", tab: "caccia" }, act: "Riprendi la caccia", score: 66 });
        if (o && sv.jobs.filter((j) => !j.done).length < 6) add({ id: `meo:${o.id}`, area: "cielo", tone: "invito", spot: "finestra", title: `${o.who}, a ${o.city}`, text: o.text, go: { view: "sky", tab: "previsioni" }, act: "Rispondi", until: o.until, pay: o.pay, score: 26 });
        if (sv.probe && !sv.probe.up) add({ id: `mep:${sv.probe.at}`, area: "cielo", tone: "aperto", spot: "telefono", title: "Qualcuno ha trovato la tua sonda", text: `${sv.probe.who} chiama da ${sv.probe.city}.`, go: { view: "sky", tab: "tetto" }, act: "Riprendila", score: 42 });
        if (bad.length) add({ id: "met", area: "cielo", tone: "gusto", spot: "finestra", title: bad.length === 1 ? "Uno strumento sul tetto non risponde" : `${bad.length} strumenti sul tetto non rispondono`, text: "Il tempo che fa lascia il segno anche su chi lo misura.", go: { view: "sky", tab: "tetto" }, act: "Sali a vedere", score: 17 });
        if (bet) add({ id: `med:${bet.at}`, area: "cielo", tone: "gusto", spot: "finestra", title: `Che tempo farà domani a ${bet.city}?`, text: "L'Ufficio ha già detto la sua. Si può fare meglio.", go: { view: "sky", tab: "previsioni" }, act: "Fai la previsione", score: 14 });
      }
    }
    // la Sala: rapporti di cui si sa l'esito, buste che scadono, pratiche sul tavolo
    {
      const q = opened(a, "sala") ? w.sala.view(a) : null;
      if (q) {
        const fresh = w.sala.news(a), done = q.past.find((x) => fresh.past.includes(x.id)), full = SALA_SETS.find((s) => !q.claimed.includes(s.id) && s.need.every((k) => q.keys.includes(k))), late = q.practices.filter((x) => !x.sent).sort((x, y) => x.until - y.until)[0], big = q.letters.find((l) => l.size === "grande"), small = q.letters[0];
        if (done?.result) add({ id: `lsr:${done.id}`, area: "sala", tone: "aperto", spot: "radio", title: "Si sa com'è andata", text: `Il rapporto su ${done.city}: ${done.result.says}`, go: { view: "sala", tab: `rapporto:${done.id}` }, act: "Leggi l'esito", score: 52 });
        if (fresh.self) add({ id: `lsi:${q.self?.at}`, area: "sala", tone: "aperto", spot: "porta", title: "Una busta senza francobollo", text: "Era fra le altre. Non è una richiesta.", go: { view: "sala", tab: "archivio:io" }, act: "Aprila", score: 40 });
        if (late && late.until - now() < 3 * 3_600_000 && late.rolls) add({ id: `lsu:${late.id}`, area: "sala", tone: "urgente", spot: "radio", title: "Un rapporto da mandare", text: `${late.from} aspetta notizie da ${late.city}.`, go: { view: "sala", tab: `rapporto:${late.id}` }, act: "Scrivilo", until: late.until, pay: late.pay, score: 74 });
        else if (late) add({ id: `lsp:${late.id}`, area: "sala", tone: "aperto", spot: "radio", title: "Una pratica sul tavolo", text: `${late.city}: il rapporto non è ancora partito.`, go: { view: "sala", tab: `notte:${late.id}` }, act: "Riprendila", until: late.until, score: 30 });
        if (full) add({ id: `lss:${full.id}`, area: "sala", tone: "aperto", spot: "radio", title: "Una serie della Sala è completa", text: `«${full.label}»: c'è un premio da ritirare.`, go: { view: "sala", tab: "archivio" }, act: "Ritiralo", score: 41 });
        if (big && q.practices.length < 3) add({ id: `lsb:${big.id}`, area: "sala", tone: "invito", spot: "radio", title: "Una busta grossa", text: `${big.from} chiede di ${big.city}. Ci vorranno giorni.`, go: { view: "sala", tab: "buste" }, act: "Aprila", until: big.until, pay: big.pay, score: 33 });
        else if (small && !late) add({ id: `lsl:${small.id}`, area: "sala", tone: "invito", spot: "radio", title: "C'è posta in Sala", text: `${small.from} chiede di ${small.city}.`, go: { view: "sala", tab: "buste" }, act: "Leggi la posta", until: small.until, pay: small.pay, score: 24 });
        if (!q.joint.answer && !q.joint.mine.bear && q.joint.hands >= 4) add({ id: `lsj:${q.joint.week}`, area: "sala", tone: "gusto", spot: "radio", title: "Tutti cercano lo stesso segnale", text: q.joint.what, go: { view: "sala", tab: "archivio:comune" }, act: "Metti la tua riga", until: q.joint.until, score: 17 });
      }
    }
    // il traffico: chi chiede aiuto, chi gira sopra casa, chi ha cambiato vernice
    {
      const q = opened(a, "traffic") ? w.traffic.view(a) : null;
      if (q) {
        const full = SKY_SETS.find((s) => !q.claimed.includes(s.id) && s.need.every((k) => q.keys.includes(k))), news = q.watch.find((x) => x.news), open = q.cases.find((x) => !x.verdict && x.until > now()), rare = q.blips.find((b) => !b.pid && b.q > 0.4 && b.known.length < 2 && !b.car), want = q.wants.find((x) => !x.done), known = q.blips.find((b) => (b.grade ?? 0) >= 4);
        if (q.sos && !q.sos.done) add({ id: q.sos.id, area: "rotte", tone: "urgente", spot: "radio", title: "Qualcuno, lassù, chiede aiuto", text: `${q.sos.name || "Qualcuno"}: ${q.sos.why}`, go: { view: "traffic", tab: "schermo" }, act: "Rispondi", until: q.sos.until, score: 82 });
        if (q.guard && !q.guard.hid) add({ id: `tfg:${q.guard.from}`, area: "rotte", tone: "urgente", spot: "finestra", title: "SENTINELLA punta verso casa tua", text: "C'è ancora qualche minuto per tirare le tende.", go: { view: "traffic", tab: "schermo" }, act: "Corri in soffitta", until: q.guard.until, score: 78 });
        if (q.night?.ready) add({ id: `tfn:${q.night.until}`, area: "rotte", tone: "aperto", spot: "radio", title: "Il rotolo di carta è finito", text: "Il registratore ha scritto chi è passato, a modo suo.", go: { view: "traffic", tab: "quaderno" }, act: "Leggilo", score: 38 });
        if (news) add({ id: `tfw:${news.pid}`, area: "rotte", tone: "aperto", spot: "radio", title: `Notizie di ${news.name}`, text: news.news!, go: { view: "traffic", tab: `quaderno:${news.pid}` }, act: "Apri la scheda", score: 34 });
        if (full) add({ id: `tfs:${full.id}`, area: "rotte", tone: "aperto", spot: "radio", title: "Una serie di aerei è completa", text: `«${full.label}»: c'è un premio da ritirare.`, go: { view: "traffic", tab: "quaderno" }, act: "Ritiralo", score: 41 });
        if (q.meet?.ready) add({ id: `tfm:${q.meet.week}`, area: "rotte", tone: "aperto", spot: "giornale", title: "Tre notti, due aziende, un paese piccolo", text: `${q.meet.a} e ${q.meet.b} si vedono a ${q.meet.town}. Non lo sa ancora nessuno.`, go: { view: "traffic", tab: "indagini" }, act: "Decidi", score: 47 });
        if (open) add({ id: `tfc:${open.id}`, area: "rotte", tone: "aperto", spot: "radio", title: "Un fascicolo aperto in soffitta", text: `${open.name}: manca il timbro.`, go: { view: "traffic", tab: `indagini:${open.id}` }, act: "Riprendilo", until: open.until, score: 28 });
        if (known) add({ id: `tfr:${known.bid}`, area: "rotte", tone: "invito", spot: "finestra", title: `Passa ${known.name || "un mezzo raro"}`, text: `Un incontro ${GRADES[known.grade!].label}. È sopra ${q.sky} adesso.`, go: { view: "traffic", tab: "finestra" }, act: "Vai alla finestra", score: 32 });
        else if (rare) add({ id: `tfb:${rare.bid}`, area: "rotte", tone: "invito", spot: "radio", title: "Un segnale senza nome", text: "Passa adesso, e dice qualcosa. Fra poco è dietro l'orizzonte.", go: { view: "traffic", tab: "schermo" }, act: "Aggancialo", score: 21 });
        if (want) add({ id: `tfq:${want.id}`, area: "rotte", tone: "gusto", spot: "telefono", title: `${want.who} cerca un aereo`, text: want.text, go: { view: "traffic", tab: "quaderno" }, act: "Guarda chi cerca", until: want.until, pay: want.pay, score: 16 });
      }
    }
    // le immagini: qualcuno ne rivuole una, qualcuno ha risposto, e quelle prese di notte
    {
      const q = opened(a, "slow") ? w.slow.view(a) : null;
      if (q && (q.takes.length || q.echoes.length)) {
        const hot = q.takes.find((t) => t.hot && !t.hot.done), tape = q.takes.filter((t) => t.auto && !t.seen).length, bent = q.takes.find((t) => !t.fixed && !t.auto), near = q.stations.find((s) => !s.city && s.cands !== null && s.cands <= 6 && s.wait <= now()), full = SETS.find((s) => !q.claimed.includes(s.id) && s.need.every((k) => q.keys.includes(k))), echo = q.echoes.find((e) => e.player && now() - e.at < 86_400_000), on = q.signals.find((s) => s.kind === "immagine" && !s.done && s.q > 0.4 && s.till > now());
        if (hot) add({ id: `ssh:${hot.id}`, area: "righe", tone: "urgente", spot: "radio", title: `${hot.hot!.name} rivuole un'immagine`, text: hot.hot!.why, go: { view: "slow", tab: `tavolo:${hot.id}` }, act: "Decidi", until: hot.hot!.until, score: 66 });
        if (tape) add({ id: `sst:${q.leave?.from ?? q.takes[0]!.at}`, area: "righe", tone: "aperto", spot: "radio", title: "Il monitor non ha dormito", text: tape === 1 ? "La bobina ha preso un'immagine. È storta, ma c'è." : `La bobina ha preso ${tape} immagini. Sono storte, ma ci sono.`, go: { view: "slow", tab: "tavolo" }, act: "Accendi il tavolo", score: 39 });
        if (full) add({ id: `sss:${full.id}`, area: "righe", tone: "aperto", spot: "radio", title: "Una serie è completa", text: `«${full.label}»: c'è un attestato da ritirare.`, go: { view: "slow", tab: "album" }, act: "Ritiralo", score: 42 });
        if (echo) add({ id: `sse:${echo.id}`, area: "righe", tone: "gusto", spot: "radio", title: `${echo.who} ha ricevuto una tua immagine`, text: `È arrivata a ${echo.city}, e si vede come.`, go: { view: "slow", tab: "amici" }, act: "Guarda come", score: 31 });
        if (near) add({ id: `ssn:${near.id}`, area: "righe", tone: "aperto", spot: "radio", title: "Restano poche città", text: `${near.call || "Chi non ha nominativo"}: ${near.cands === 1 ? "ne resta una" : `ne restano ${near.cands}`}. Si può provare a dirla.`, go: { view: "slow", tab: "archivio" }, act: "Apri la carta", score: 27 });
        else if (bent) add({ id: `ssf:${bent.id}`, area: "righe", tone: "gusto", spot: "radio", title: "Un'immagine ancora storta", text: "È sul vetro, e pende. Basta poco.", go: { view: "slow", tab: `tavolo:${bent.id}` }, act: "Raddrizzala", score: 23 });
        if (on) add({ id: `sso:${on.id}`, area: "righe", tone: "invito", spot: "radio", title: "Passa un'immagine", text: on.meet ? "Al ritrovo qualcuno sta trasmettendo, una riga alla volta." : "Una battuta regolare, sulle onde corte. Fra poco finisce.", go: { view: "slow", tab: "ritrovo" }, act: "Accendi il monitor", until: on.till, score: 26 });
      }
    }
    // i numeri: un nastro da ascoltare, un posto dove andare, una scheda a metà
    {
      const nv = opened(a, "numbers") ? w.numbers.view(a) : null;
      if (nv?.nets.length) {
        const tape = nv.sheets.find((s) => s.auto && !s.seen), lead = nv.leads.find((l) => !l.sent), ask = nv.nets.find((n) => n.ask && !n.wait), put = nv.nets.find((n) => !n.city && n.fixes.length >= 3 && !n.wait), on = nv.signals.find((s) => s.net && !s.done && s.till > now()), nm = (id: string) => nv.nets.find((n) => n.id === id)?.name ?? "";
        if (tape) add({ id: `nut:${tape.id}`, area: "numeri", tone: "aperto", spot: "radio", title: "Il registratore si è acceso da solo", text: `Ha trovato ${nm(tape.net)}, all'ora che avevi detto tu.`, go: { view: "numbers", tab: "schede" }, act: "Leggi il foglio", score: 40 });
        if (lead) add({ id: `nul:${lead.id}`, area: "numeri", tone: lead.city === home.city ? "urgente" : "aperto", spot: "radio", title: `I numeri dicono ${lead.city}`, text: lead.text, go: { view: "numbers", tab: "tavolo" }, act: "Verifica di persona", until: lead.until, score: lead.city === home.city ? 70 : 37 });
        if (put) add({ id: `nuc:${put.id}`, area: "numeri", tone: "aperto", spot: "radio", title: "Le fasce si incrociano", text: `Tre rilevamenti di ${put.name}: da qualche parte, lì sotto, c'è un'antenna.`, go: { view: "numbers", tab: "carta" }, act: "Metti lo spillo", score: 28 });
        else if (ask) add({ id: `nus:${ask.id}`, area: "numeri", tone: "gusto", spot: "radio", title: "Una scheda da compilare", text: `${ask.name}: la voce, la lingua, la sigla. Meglio prima di dimenticarsele.`, go: { view: "numbers", tab: "schede" }, act: "Compila la scheda", score: 24 });
        if (on) add({ id: `nuo:${on.net}`, area: "numeri", tone: "invito", spot: "radio", title: `${nm(on.net!)} sta leggendo`, text: "La stessa voce, altri numeri. Fra poco saluta e smette.", go: { view: "numbers", tab: "ascolto" }, act: "Vai alla radio", until: on.till, score: 30 });
      }
    }
    // il robot: è tornato, ha una domanda, sta aspettando un comando
    {
      const rv = opened(a, "robot") ? w.robot.view(a) : null;
      if (rv?.open) {
        if (rv.report) add({ id: `ror:${rv.report.at}`, area: "latta", tone: "aperto", spot: "porta", title: "Il robot è tornato a casa", text: rv.report.lines[0]!, go: { view: "robot", tab: "casa" }, act: "Senti com'è andata", score: 34 });
        else if (rv.run) add({ id: "rog", area: "latta", tone: "aperto", spot: "banco", title: "Il robot è là fuori, e aspetta te", text: rv.run.job, go: { view: "robot", tab: "esplora" }, act: "Dagli un comando", score: 36 });
        else if (rv.talk) add({ id: `rot:${rv.talk.id}`, area: "latta", tone: "gusto", spot: "banco", title: "Il robot ha una domanda", text: rv.talk.says, go: { view: "robot", tab: "casa" }, act: "Rispondi", score: 25 });
        if (rv.tale === "pronto") add({ id: "roz", area: "latta", tone: "aperto", spot: "diario", title: "I ricordi stanno in fila", text: "Dodici, e raccontano di qualcuno che è tornato tardi.", go: { view: "robot", tab: "ricordi" }, act: "Ascoltali", score: 45 });
      } else if (rv) add({ id: "rob", area: "latta", tone: "gusto", spot: "banco", title: "C'è un robot da finire", text: "I pezzi sono nella scatola sotto il banco. Mancano solo le mani di qualcuno.", go: { view: "robot", tab: "banco" }, act: "Montalo", score: 27 });
    }
    // le orbite: conta quello che passa adesso, e quello che aspetta una risposta
    {
      const ov = opened(a, "orbit") ? w.orbit.view(a) : null;
      if (ov) {
        const p = ov.next, soon = p && p.aos - now() < 25 * 60_000, wait = ov.got.filter(w.orbit.isOpen), st = ov.stations.find((q) => q.on && !q.heard && q.step < 3), big = wait.find((q) => q.kind === "casa") ?? wait.find((q) => q.kind === "spento") ?? wait[0];
        if (p && soon) add({ id: `obp:${p.id}`, area: "orbite", tone: p.sat === "belvedere" || p.sat === "rondine" ? "urgente" : "aperto", spot: "radio", title: p.aos <= now() ? `${w.orbit.nameOf(p.sat)} è sopra di te` : `Fra poco passa ${w.orbit.nameOf(p.sat)}`, text: `${KINDS[SATS[p.sat].kind].one}, fino a ${p.max} gradi di altezza.`, go: { view: "orbit", tab: "cupola" }, act: "Punta l'antenna", until: p.los, score: p.sat === "belvedere" || p.sat === "rondine" ? 62 : 34 });
        if (big) add({ id: `obw:${big.id}`, area: "orbite", tone: "aperto", spot: "radio", title: wait.length === 1 ? "Una registrazione aspetta" : `${wait.length} registrazioni aspettano`, text: `La prima è di ${w.orbit.nameOf(big.sat)}, sopra ${big.city}.`, go: { view: "orbit", tab: "ricevuti" }, act: "Ascolta", score: 31 });
        if (st) add({ id: `obn:${st.id}:${st.from}`, area: "orbite", tone: "gusto", spot: "radio", title: `${STATIONS[st.id].label} sta leggendo numeri`, text: STATIONS[st.id].sounds, go: { view: "orbit", tab: "numeri" }, act: "Prendi una matita", until: st.to, score: 23 });
        if (ov.rondine && !ov.rondine.today) add({ id: "obr", area: "orbite", tone: "aperto", spot: "radio", title: "Stanotte tocca a te", text: "Cinque numeri, letti piano. Lei è già in ascolto.", go: { view: "orbit", tab: "rondine" }, act: "Fai il tuo turno", score: 44 });
      }
    }
    // le identità
    const iv = opened(a, "alias") ? (read<AliasReply>(a, "alias")?.view ?? null) : null;
    if (iv) {
      const hot = iv.list.find((q) => q.burning), risky = iv.list.find((q) => q.risks.length), lazy = iv.list.find((q) => !q.habitDone && !q.burning), out = iv.list.find((q) => !q.burning);
      if (hot) add({ id: `idb:${hot.id}`, area: "nomi", tone: "urgente", spot: "valigia", title: `${hot.name} sta per bruciare`, text: hot.burning!.text, go: { view: "alias", tab: "fascicolo" }, act: "Decidi", who: face({ id: hot.burning!.who.id, name: hot.burning!.who.name, face: hot.burning!.who.face }), score: 99 });
      if (iv.scene) add({ id: "ids", area: "nomi", tone: "aperto", spot: "valigia", title: "Qualcuno aspetta una risposta", text: `${iv.scene.title}. Per loro sei ${iv.scene.name}.`, go: { view: "alias" }, act: "Torna lì", score: 86 });
      else if (risky && iv.steps > 0) { const k = risky.risks[0]!; add({ id: `idr:${k.id}`, area: "nomi", tone: "aperto", spot: "valigia", title: `Due versioni di ${risky.name}`, text: `${k.a.name} e ${k.b.name} si conoscono, e hanno sentito storie diverse.`, go: { view: "alias", tab: "fascicolo" }, act: "Vai a sistemare", until: k.due, score: 52 }); }
      const inv = iv.invites.find((q) => q.done === null && (!q.job || iv.list.some((x) => x.job === q.job && !x.burning)));
      if (out && inv && iv.steps > 0 && !iv.scene) add({ id: `idi:${inv.id}`, area: "nomi", tone: "invito", spot: "valigia", title: inv.title, text: `${inv.text} ${PLACES[inv.place].label}.`, go: { view: "alias", tab: "uscite" }, act: "Scegli chi essere", pay: inv.pay, score: 29 });
      if (lazy && !iv.scene) add({ id: `idh:${lazy.id}`, area: "nomi", tone: "gusto", spot: "valigia", title: lazy.habitText, text: `Lo fa ogni giorno ${lazy.name}. Quindi anche tu.`, go: { view: "alias", tab: "fascicolo" }, act: "Rispetta l'abitudine", score: 18 });
      if (!iv.list.length) add({ id: "idn", area: "nomi", tone: "gusto", spot: "valigia", title: "Un biglietto da visita in bianco", text: "Manca il nome, il mestiere e tutto il resto. La prima identità è gratis.", go: { view: "alias" }, act: "Inventa una persona", score: 19 });
      if (!iv.double.done) add({ id: `idd:${iv.double.id}`, area: "nomi", tone: "gusto", spot: "valigia", title: `Chi è ${iv.double.name}?`, text: "Ognuno ricorda qualcosa. Due ricordi non possono essere veri insieme.", go: { view: "alias", tab: "facce" }, act: "Confronta i ricordi", score: 13 });
    }
    // il furgone, e quello degli altri tre
    const tv = opened(a, "court") || game.courtPulse?.(a)?.own ? (read<CourtReply>(a, "court")?.view ?? null) : null;
    if (tv) {
      if (tv.verdict?.pick) add({ id: "tbp", area: "toga", tone: "urgente", spot: "giornale", title: "Una sentenza aspetta la tua risposta", text: "Multa, lavori utili o ricorso: decidi tu.", go: { view: "court" }, act: "Decidi", score: 96 });
      else if (tv.hearing) add({ id: "tbh", area: "toga", tone: "aperto", spot: "giornale", title: "Un'udienza lasciata a metà", text: `${tv.hearing.title}. Il giudice guarda l'orologio.`, go: { view: "court" }, act: "Torna in aula", score: 88 });
      if (tv.own && tv.hearing?.id !== tv.own.id && !tv.verdict) add({ id: `tbo:${tv.own.id}`, area: "toga", tone: "urgente", spot: "giornale", title: "La Corte ti aspetta", text: tv.own.text, go: { view: "court", tab: "causa" }, act: "Prepara la causa", until: tv.own.until, score: 92 });
      if (tv.service) { const x = tv.service.items.find((q) => q.have < q.n); if (x) add({ id: "tbs", area: "toga", tone: "aperto", spot: "giornale", title: "Lavori utili", text: `Manca ancora questo: ${x.label}.`, go: { view: "court" }, act: "Vedi", until: tv.service.until, score: 46 }); }
      const c = tv.docket.find((q) => !q.done);
      if (c) add({ id: `tbc:${c.id}`, area: "toga", tone: "invito", spot: "giornale", title: c.title, text: c.text, go: { view: "court", tab: "bacheca" }, act: c.side ? "Prepara l'udienza" : "Leggi il fascicolo", pay: c.pay, until: c.until, who: c.accused.id ? face({ id: c.accused.id, name: c.accused.name, face: c.accused.face }) : null, score: c.side ? 33 : 23 });
      if (!tv.duty.done) add({ id: `tbg:${tv.duty.id}`, area: "toga", tone: "gusto", spot: "giornale", title: "C'è un posto in giuria", text: tv.duty.text, go: { view: "court", tab: "giuria" }, act: "Vota", score: 15 });
    }
    const fv = opened(a, "van") ? (read<FurgoReply>(a, "van")?.view ?? null) : null;
    if (fv?.open) {
      if (fv.stake) add({ id: "fs", area: "ruote", tone: "aperto", spot: "finestra", title: "Una veglia lasciata a metà", text: `Il furgone è ancora fermo a ${fv.stake.city}, con le luci spente.`, go: { view: "van" }, act: "Torna al finestrino", score: 70 });
      if (fv.card) add({ id: `fc:${fv.card.id}`, area: "ruote", tone: "invito", spot: "finestra", title: "Lungo la strada è successo qualcosa", text: fv.card.text, go: { view: "van", tab: "cortile" }, act: "Decidi", score: 38 });
      const j = fv.jobs.filter((x) => x.state === "presa").sort((x, y) => x.until - y.until)[0];
      if (j) add({ id: `fj:${j.id}`, area: "ruote", tone: "aperto", spot: "finestra", title: `Una promessa di quattro ruote a ${j.client.name}`, text: j.text, go: { view: "van", tab: j.to === fv.city ? "veglie" : "strade" }, act: j.to === fv.city ? "Vai" : `Verso ${j.to}`, until: j.until, pay: j.cr, who: face({ id: j.client.id, name: j.client.name, face: j.client.face }), score: 44 });
      const o = j ? undefined : fv.jobs.find((x) => x.state === "offerta" && !x.why);
      if (o && fv.here) add({ id: `fo:${o.id}`, area: "ruote", tone: "invito", spot: "finestra", title: `${JOB_KIND[o.kind]}: serve un furgone`, text: o.text, go: { view: "van", tab: "cortile" }, act: "Leggi", pay: o.cr, who: face({ id: o.client.id, name: o.client.name, face: o.client.face }), score: 24 });
      if (fv.veglie > 0 && !fv.stakeWhy) add({ id: "fv", area: "ruote", tone: "gusto", spot: "finestra", title: "Un posto libero sotto un lampione", text: `Il furgone è a ${fv.city}. Le finestre, a quest'ora, raccontano parecchio.`, go: { view: "van", tab: "veglie" }, act: "Fermati a guardare", score: 13 });
      const lv = read<LoneReply>(a, "lone")?.view ?? null;
      if (lv?.here) add({ id: "lg", area: "ruote", tone: "invito", spot: "finestra", title: lv.who[0]!.met ? "Il furgone della rivista è in città" : "Un vecchio furgone con tre antenne", text: lv.who[0]!.met ? "Le tende sono tirate e la macchina da stampa è accesa: qualcuno discute di virgole." : "È parcheggiato qui vicino. Da dentro, tre voci parlano tutte insieme.", go: { view: "van", tab: "rivista" }, act: lv.who[0]!.met ? "Passa a trovarli" : "Vai a bussare", score: 41 });
      else if (lv?.issues.some((x) => x.have && !x.read)) add({ id: `ln:${lv.issues[0]!.n}`, area: "ruote", tone: "gusto", spot: "giornale", title: "È arrivata la rivista", text: "Dentro una busta senza mittente, piegata in quattro.", go: { view: "van", tab: "rivista" }, act: "Leggi", score: 21 });
    } else if (fv) add({ id: "fa", area: "ruote", tone: "gusto", spot: "finestra", title: "In cortile c'è un furgone del pane", text: "È fermo da anni. Qualcuno ha lasciato un biglietto sotto il tergicristallo.", go: { view: "van" }, act: "Scendi a vedere", score: 18 });

    // il gateway: chi è passato mentre non guardavi
    const tapes = read<{ tapes?: { seen: boolean }[] }>(a, "den", { cmd: "view" })?.tapes?.filter((x) => !x.seen).length ?? 0;
    if (tapes) add({ id: "nastri", area: "stanze", tone: "aperto", spot: "terminale", title: "Qualcuno è passato dalle tue stanze", text: "C'è un nastro della visita. Guarda dove si è fermato.", go: { view: "gateway" }, act: "Guarda il nastro", score: 52 });

    // un lavoro adatto dalla bacheca
    const free = [...game.missions.values()].filter((m) => m.status === "open" && m.faction === a.faction && (m.minXp ?? 0) <= a.xp && (m.requires ?? []).every((q) => (a.tools as Record<string, number>)[q]) && (!m.expiresAt || m.expiresAt > t0 + 20 * 60_000)).sort((x, y) => y.reward - x.reward)[0];
    if (free) add({ id: `f:${free.id}`, area: a.faction === "red" ? "rete" : "caccia", tone: "gusto", spot: "terminale", title: `In bacheca: ${free.title}`, text: free.brief, go: { view: "board" }, act: "Guarda il contratto", pay: free.reward, score: 24 });

    // i posti con una giornata diversa dal solito
    for (const x of read<{ org: string; city: string; day: { label: string; text: string; from: number; to: number; now: boolean; until: number } }[]>(a, "place", { cmd: "days" })?.slice(0, 6) ?? []) {
      if (x.day.now) news.push({ at: null, from: x.org, text: x.day.text, k: "posto", go: { view: "map" } });
    }
    for (const n of w.orgs.newsSince(t0 - 18 * HOUR).slice(-30).reverse()) news.push({ at: n.at, text: n.text, k: "mondo", go: { view: "world" } });

    // un assaggio di quello che non provi mai
    const sh = shares(a, meOf(a));
    const never = AREA_IDS.filter((k) => (sh[k] ?? 0) < 0.01 && k !== (a.faction === "red" ? "caccia" : "rete") && opened(a, AREAS[k].view) && !cards.some((x) => x.area === k && x.tone !== "gusto"));
    if (never.length && !(a.guide && a.guide.stage !== "off")) {
      const k = never[hash(`${a.id}:${today()}`) % never.length]!;
      add({ id: `n:${k}`, area: k, tone: "diverso", spot: SPOT[k], title: `Non hai mai provato: ${AREAS[k].label}`, text: TRY[k], go: { view: AREAS[k].view }, act: "Dai un'occhiata", score: 18 });
    }
    // chi ama una cosa la trova più in alto; mai più di due carte dello stesso genere
    const lit = [...cards].filter((x) => x.tone === "urgente" || x.tone === "aperto").map((x) => x.spot);
    for (const x of cards) x.score += (sh[x.area] ?? 0) * (x.tone === "urgente" ? 0 : 60);
    cards.sort((x, y) => y.score - x.score);
    const out: Card[] = [];
    for (const { score: _score, ...x } of cards) if (out.filter((o) => o.area === x.area).length < 2 && out.length < 9) out.push(x);
    const odd = cards.find((x) => x.tone === "diverso");
    if (odd && !out.some((x) => x.id === odd.id)) { const { score: _s, ...x } = odd; out.splice(Math.min(out.length, 8), 1, x); }
    // se in città oggi non c'è niente, si guarda altrove: è un buon motivo per prendere un treno
    if (c && slots.filter((x) => x.k === "ritrovo").length < 3) for (const g of [...c.gathers].filter((q) => !q.gone && !slots.some((x) => x.id === `g:${q.id}`) && loc(q.from) < 24 && loc(q.to) > loc(t0)).sort((x, y) => x.from - y.from).slice(0, 4)) slots.push({ id: `g:${g.id}`, from: Math.max(0, loc(g.from)), to: loc(g.to), title: g.label, sub: g.city, k: "ritrovo", go: { view: "people", tab: "ritrovi" } });
    slots.sort((x, y) => x.from - y.from);
    news.sort((x, y) => (y.at ?? 0) - (x.at ?? 0));
    const mix: News[] = [];
    for (const k of ["mondo", "gente", "posto"] as const) mix.push(...news.filter((n, i) => n.k === k && news.findIndex((q) => q.text === n.text && q.from === n.from) === i).slice(0, 3));
    const res = { at: t0, ms: performance.now() - began, old: false, cards: out, slots: slots.filter((x) => x.from < 24 && (x.to ?? x.from) > 0).slice(0, 14), news: mix, lit: [...new Set(lit)] };
    if (cache.size > 200) cache.clear();
    cache.set(a.id, res);
    return res;
  }

  function hello(a: AgentDoc, h: number, sky: Weather): string {
    const here = cityOf(a);
    const k = `${a.id}:${today()}:${Math.floor(h / 3)}`;
    if (here !== homeOf(a).city) return HELLO_AWAY[hash(k) % HELLO_AWAY.length]!.replace("{c}", here);
    const own = HELLO_SKY[sky];
    if (own && hash(k) % 2) return own[hash(`${k}s`) % own.length]!;
    const l = HELLO[h < 5 ? "notte" : h < 8 ? "alba" : h < 13 ? "mattina" : h < 18 ? "pomeriggio" : h < 23 ? "sera" : "notte"];
    return l[hash(k) % l.length]!;
  }

  function view(a: AgentDoc): TodayView {
    const m = meOf(a);
    const home = homeOf(a);
    const h = people.hourAt(home.x);
    const day = localDay(home.x, now());
    const sky = people.skyNow(home);
    const g = gather(a) as ReturnType<typeof gather> & { lit: SpotId[] };
    const eve = weatherOf(home, day, 21);
    const abroad = cityOf(a) === home.city ? null : cityOf(a);
    const rain: News[] = h < 20 && eve !== sky ? [{ at: null, text: `Stasera a ${home.city}: ${WEATHER[eve]}.`, k: "tempo", go: null }] : [];
    const b = { use: w.block.useOf(a.id), look: w.block.lookOf(a.id) };
    return {
      d: m.day.d, city: home.city, hour: h, clock: people.clock(home), sky, abroad, hello: hello(a, h, sky), cards: g.cards, slots: g.slots, news: [...rain, ...g.news], aims: aimRows(a, m), offer: m.day.offer, swapped: m.day.swapped, full: m.day.full,
      home: { use: b.use, look: b.look, asleep: h < 5.5 && !abroad }, lit: g.lit, pages: m.pages.length, until: (m.day.d + 1) * DAY,
    };
  }
  function habits(a: AgentDoc): Habits {
    const m = meOf(a);
    const share = shares(a, m);
    const top = (Object.entries(share) as [AreaId, number][]).sort((x, y) => y[1] - x[1]);
    const rich = [...m.pages].map((p) => ({ d: p.d, n: Object.values(p.by).reduce((x, y) => x + y, 0) })).sort((x, y) => y.n - x.n)[0] ?? null;
    const all = byArea(a.counters);
    return { share, who: top.length ? AREAS[top[0]![0]].who : "chi è appena arrivato", hours: m.hours, week: m.week, days: m.days, min: Math.round(m.min + m.day.min), full: m.full, kept: m.kept, best: rich, never: AREA_IDS.filter((k) => !all[k]) };
  }

  // ---------------------------------------------------------------- il tempo che passa
  let last = now();
  game.onPulse.push(() => {
    const t = now();
    const mins = Math.min(5, (t - last) / 60_000);
    last = t;
    for (const id of game.online) {
      const a = game.agents.get(id);
      if (!a || a.npc) continue;
      const m = meOf(a);
      const home = homeOf(a);
      const h = Math.floor(people.hourAt(home.x)) % 24;
      m.day.min += mins;
      m.day.hours[h] = (m.day.hours[h] ?? 0) + mins;
      m.hours[h] = Math.round(((m.hours[h] ?? 0) + mins) * 100) / 100;
      const wd = new Date(t).getUTCDay();
      m.week[wd] = Math.round(((m.week[wd] ?? 0) + mins) * 100) / 100;
      const c = w.travel.cityNow(a);
      if (c) m.day.cities[c] = (m.day.cities[c] ?? 0) + mins;
      dirty = true;
    }
  });

  // ---------------------------------------------------------------- comandi
  const no = (error: string): R => ({ ok: false, error });
  function cmd(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a);
    const ok = (note?: string): R => ({ ok: true, ...(note ? { note } : {}), data: view(a) });
    switch (String(p.cmd ?? "")) {
      case "view":
        return ok();
      case "aim": {
        const x = aimById.get(String(p.id ?? ""));
        if (!x) return no("quel proposito non esiste");
        if (m.day.aims.includes(x.id)) {
          if (m.day.paid.includes(x.id)) return no("quello l'hai già mantenuto");
          m.day.aims = m.day.aims.filter((q) => q !== x.id);
          if (!m.day.offer.includes(x.id)) m.day.offer.push(x.id);
          dirty = true;
          return ok();
        }
        if (!m.day.offer.includes(x.id)) return no("quel proposito oggi non è nella lista");
        if (m.day.aims.length >= AIMS_MAX) return no(`tre propositi bastano: togline uno prima`);
        // quello che hai già cominciato oggi conta, ma un proposito già mantenuto non è un proposito
        if (have(delta(a, m), x) >= x.n) return no("quello oggi l'hai già fatto: scegline uno che manca");
        m.day.aims.push(x.id);
        game.bump(a, "td:chosen");
        dirty = true;
        return ok();
      }
      case "swap": {
        if (m.day.swapped) return no("la lista si cambia una volta al giorno");
        m.day.swapped = true;
        m.day.offer = offerFor(a, m, 1);
        dirty = true;
        return ok();
      }
      case "mood": {
        const x = MOOD_IDS.find((q) => q === p.id) ?? null;
        if (x && !m.day.felt) game.bump(a, "td:mood"), (m.day.felt = true);
        m.day.mood = x;
        dirty = true;
        return ok();
      }
      case "note": {
        const text = String(p.text ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, NOTE_MAX);
        const d = p.d === undefined ? m.day.d : Number(p.d);
        if (d === m.day.d) {
          if (text && !m.day.noted) game.bump(a, "td:note"), (m.day.noted = true); // una volta al giorno: cancellare e riscrivere non conta
          m.day.note = text;
        } else {
          const pg = m.pages.find((x) => x.d === d);
          if (!pg) return no("quella pagina non c'è più");
          pg.note = text;
        }
        dirty = true;
        return { ok: true, note: text ? "scritto" : "cancellato" };
      }
      case "touch": {
        const x = SPOT_IDS.find((q) => q === p.id);
        if (!x) return no("quell'oggetto nella stanza non c'è");
        if (!(m.spots ??= []).includes(x)) m.spots.push(x), game.bump(a, "td:spot"), (dirty = true);
        return { ok: true };
      }
      case "diary":
        return { ok: true, data: [pageOf(a, m), ...m.pages.slice(0, PAGES_MAX)] };
      case "habits":
        return { ok: true, data: habits(a) };
      case "dev": {
        if (process.env.AETHER_DEV !== "1") return no("comando sconosciuto");
        if (Array.isArray(p.offer)) m.day.offer = p.offer.map(String).filter((x) => aimById.has(x));
        if (p.bump) for (const [k, n] of Object.entries(p.bump as Record<string, number>)) game.bump(a, k, n);
        if (p.use) w.block.state.use[a.id] = { ...w.block.useOf(a.id), ...(p.use as Record<string, string>) };
        if (typeof p.min === "number") m.day.min += p.min;
        if (typeof p.hour === "number") {
          m.day.hours[p.hour] = 60;
          const min = Number(p.min) || 0, wd = (new Date(now()).getUTCDay() + 1 + m.pages.length) % 7;
          for (const [d, k] of [[-1, 0.3], [0, 0.6], [1, 0.1]] as const) m.hours[(p.hour + d + 24) % 24]! += Math.round(min * k);
          m.week[wd]! += min;
        }
        if (p.mood) m.day.mood = p.mood as MoodId;
        if (typeof p.note === "string") m.day.note = p.note;
        if (Array.isArray(p.aims)) for (const x of p.aims.map(String)) if (aimById.has(x) && !m.day.aims.includes(x)) m.day.aims.push(x);
        if (p.turn) { for (const x of m.pages) x.d -= 1; m.day.min = Math.max(1, m.day.min), (m.day.d -= 1), turn(a, m); }
        cache.delete(a.id);
        return ok();
      }
      default:
        return no("comando sconosciuto");
    }
  }
  const prev = game.socialAct;
  game.socialAct = (a, act, p) => (act === "today" ? cmd(a, p) : (prev?.(a, act, p) ?? null));

  return {
    view,
    /** Per le prove. */
    state,
    save() {
      if (!dirty) return;
      for (const id of Object.keys(state.me)) if (!game.agents.has(id)) delete state.me[id];
      game.store.put("today", "state", state);
      dirty = false;
    },
  };
}

const SPOT_IDS: SpotId[] = ["porta", "telefono", "terminale", "radio", "banco", "sughero", "valigia", "finestra", "letto", "borsone", "giornale", "diario"];
/** Quale oggetto della stanza racconta ogni cosa, e perché vale la pena provarla. */
const SPOT: Record<AreaId, SpotId> = { numeri: "radio", righe: "radio", rotte: "finestra", sala: "radio", cielo: "finestra", orbite: "radio", latta: "banco", rete: "terminale", caccia: "terminale", gente: "finestra", casa: "porta", botteghe: "finestra", viaggi: "valigia", etere: "radio", sedi: "borsone", foto: "telefono", banco: "banco", agenzia: "sughero", onda: "radio", filo: "telefono", ruote: "finestra", toga: "giornale", nomi: "valigia", misure: "giornale", affari: "giornale", virus: "terminale", linea: "terminale", stanze: "terminale", amici: "porta" };
const TRY: Record<AreaId, string> = {
  sala: "C'è una stanza dove si ascolta chi si parla di nascosto, e si scrive un rapporto. Ogni frase vuole una probabilità: poi il mondo dice com'è andata.",
  rotte: "Lassù ognuno dice come si chiama, e nessuno controlla. In soffitta c'è uno schermo tondo: basta accenderlo e guardare chi passa.",
  righe: "Quel fischio regolare, sulle onde corte, è una fotografia. Basta tenerla fra due staffe per mezzo minuto, e guardare chi c'è.",
  numeri: "Fra i seimila e i settemila kHz, di notte, qualcuno legge cinquanta cifre e saluta. Non si sa chi. Si può cominciare dal come.",
  latta: "Sotto il banco c'è una scatola: un barattolo, due forchette, otto pile. Montati nell'ordine giusto, dicono buongiorno.",
  orbite: "Ventuno satelliti, un'antenna fatta con due bacchette. Ogni tanto uno passa proprio sopra casa, e ha qualcosa da dire.",
  cielo: "Sul tetto ci sono due strumenti e molto spazio. Il cielo cambia ogni ora, e ogni volta ha un nome.",
  misure: "Quanti passi, quante porte, quanti crediti: qui qualcuno ne tiene il conto. Quel qualcuno abita alla stessa parete degli strumenti.",
  nomi: "Un nome sul biglietto, uno sul citofono e uno vero, da qualche parte. L'importante è rispondere quando chiamano quello giusto.",
  toga: "Quattro frasi, un fascicolo, e una che non torna. Il giudice ha poca pazienza e la giuria ha già una sua idea.",
  rete: "Un sistema, una strada per arrivarci, e un trace che comincia a correre.",
  caccia: "Un log bucato, un indirizzo, e una strada da risalire fino a una porta.",
  gente: "Trecento persone con un mestiere, degli orari e qualcosa che non dicono. Si comincia con due parole.",
  casa: "Hai un appartamento, dei vicini e un muro sottile. Qualcuno, di sicuro, ha bisogno di una mano.",
  botteghe: "Ogni città ha le sue botteghe, con prezzi e orari loro. E una sala giochi dove i cabinati si giocano davvero.",
  viaggi: "Un biglietto, un posto accanto al finestrino e gente che racconta. Le città vere cominciano alla stazione.",
  etere: "Basta un'antenna da due soldi. L'aria è piena di voci, e nessuna è chiusa a chiave.",
  sedi: "Le sedi hanno porte vere, guardie vere, e ore giuste per entrare. Il tempo passa solo quando ti muovi.",
  foto: "La gente appende le foto della sua giornata senza guardare che cosa c'è sul tavolo. Tu guarda.",
  banco: "Un cacciavite, un apparecchio morto e qualcuno che ci tiene. I soldi sono pochi, ma puliti.",
  onda: "Un filo sul tetto, un disco sul piatto, e una città che forse ti sta a sentire.",
  filo: "Una cornetta calda, una voce che non è la tua, qualcuno che dice «pronto».",
  ruote: "Un motore che si raffredda ticchettando, e una città che non sa di averti qui.",
  agenzia: "Una sedia, una lampada e qualcuno che racconta. Il resto si fa a piedi.",
  affari: "I colpi muovono i prezzi. Chi lo sa prima compra prima.",
  virus: "Una creatura di codice si monta come un motore, e poi si lascia andare.",
  linea: "Il modem fischia, e dall'altra parte c'è una bacheca scritta da qualcuno.",
  stanze: "Dentro il tuo gateway ci sono stanze vere. Puoi decidere tu che cosa ci trova chi entra.",
  amici: "Una crew, un duello, un colpo in squadra. Se nessuno è in linea, ci sono gli abitanti.",
};
