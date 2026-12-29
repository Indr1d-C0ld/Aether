// La gente, all'opera (tipi e numeri in shared/crowd.ts; chi sono e la loro giornata in server/crowd-gen.ts).
// Qui sta quello che cambia: chi conosci e quanto si fida, chi ha perso il lavoro o cambiato città, le storie in corso,
// i colpi che qualcuno prepara, i ritrovi. La giornata di ognuno si calcola al momento; si salva solo il resto.
import type { Game, AgentDoc, NodeDoc } from "./game.ts";
import type { NewsKind } from "../shared/orgs.ts";
import { fmtCr, regionAt } from "../shared/rules.ts";
import { clockLabel } from "../shared/clock.ts";
import { EXPLOITS } from "../shared/depth.ts";
import {
  ACTS, DRINK_COST, DRINK_TRUST, GATHERS, GATHER_MAX_DAY, HAND, HAND_H, HAND_TRUST, HELP_COST, HOW, KNOW_MAX, LINE_H, LINE_TRACE, TALK_H, TRUST, tradeById, travelCost,
  type CrowdNow, type GatherRow, type Hand, type How, type Moment, type NodeCrowd, type PersonView, type PlanRow, type Sign, type Slot, type StoryRow, type StreetRow, type StreetView,
} from "../shared/crowd.ts";
import type { Weather } from "../shared/crowd.ts";
import { airAt, placeOf } from "./air-gen.ts";
import { bend, riskOf, type Air } from "../shared/air.ts";
import { LONERS, RESIDENTS, TIE, TOWNS, agendaOf, outingOf, atLocal, fits, gathersIn, hash, isLoner, localDay, lonerDay, localTime, residentByHandle, residentById, roll, tiesOf, townByName, weatherOf, type Extra, type GatherAt, type Life, type Resident, type Tie, type Town } from "./crowd-gen.ts";
import { BACK, HAND_SAY, HELLO, JOB_JAIL, JOB_KO, JOB_OK, MOMENTS, MOTIVES_BLUE, MOTIVES_RED, TALK_BAD, TALK_GOOD, TALK_SO, TOPIC } from "./crowd-text.ts";
import { TALES, taleById, type Fx, type Opt, type Tale } from "./crowd-stories.ts";
import { WEATHER } from "../shared/crowd.ts";
import { isOpen, shopsOf } from "../shared/shops.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Know = { t: number; at: number; drink: number; hand: number; intro: number; ok?: boolean };
type Over = { city?: string; trade?: string; job?: string | null; jail?: number; with?: string | null; cut?: string[]; notes?: { at: number; text: string }[] };
type Tie2 = { id: string; tie: Tie };
type Story = {
  id: string; tale: string; step: string; at: number; until: number; cast: string[]; org: string | null; city: string; z: string; key: number;
  chosen: string | null; by: string | null; fans: string[]; job: { agentId: string; missionId: string; ok: string; ko: string } | null; hist: { at: number; text: string }[]; end: "bene" | "male" | "così" | null;
};
type State = {
  know: Record<string, Record<string, Know>>;
  over: Record<string, Over>;
  extras: (Extra & { pid: string })[];
  parties: { id: string; city: string; day: number; place: string }[];
  stories: Story[];
  past: { title: string; city: string; text: string; at: number; end: string }[];
  log: { id: string; at: number; pid: string | null; who: string; sub: string; text: string; tone: Moment["tone"]; near: string }[];
  went: Record<string, { day: number; ids: string[] }>;
  line: Record<string, number>;
  handAt: Record<string, Partial<Record<Hand, number>>>;
  tips: Record<string, { pid: string; day: number }[]>; // colpi di cui un giocatore sa
  helped: Record<string, string[]>; // "pid:giorno" → chi ha dato una mano
  told: Record<string, string>; // "pid:giorno" → chi ha avvisato
  nudge: Record<string, number>;
  sky: Record<string, { w: Weather; until: number }>; // il tempo cambiato da chi comanda le nuvole (server/places.ts)
  patrol: Record<string, number>; // città presidiate fino a…: i colpi in programma lì vanno male
  lastTale: Record<string, number>;
  seq: number;
  at: number; // ultimo battito
};
type Orgs = { news: (kind: NewsKind, text: string, n: NodeDoc | null, feed?: boolean) => void; isOrg: (n: NodeDoc) => boolean; org: (n: NodeDoc) => { rep: number; morale: number; cash: number; cuts: boolean; crisisSince: number; strikeUntil: number } };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const STORIES_MAX = 16;
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Che insegna ha, per strada, ogni tipo di sistema. */
export const SIGN: Partial<Record<string, string>> = { shop: "neg", bank: "ban", corp: "uff", law: "pol", med: "osp", news: "tv", edu: "uni", gov: "gov", telco: "tel", util: "imp", lab: "lab", mil: "mil", market: "mer" };
export function installCrowd(game: Game, orgs: Orgs) {
  const blank = (): State => ({ know: {}, over: {}, extras: [], parties: [], stories: [], past: [], log: [], went: {}, line: {}, handAt: {}, tips: {}, helped: {}, told: {}, nudge: {}, sky: {}, patrol: {}, lastTale: {}, seq: 0, at: now() });
  const state: State = { ...blank(), ...(game.store.get<Partial<State>>("crowd", "state") ?? {}) };
  let dirty = false;
  const dev = () => process.env.AETHER_DEV === "1";

  // ---------------------------------------------------------------- dove sono e cosa fanno
  const over = (pid: string): Over => (state.over[pid] ??= {});
  const townOf = (r: Resident): Town => townByName.get(state.over[r.id]?.city ?? r.city) ?? TOWNS[0]!;
  const tradeOf = (r: Resident) => tradeById.get(state.over[r.id]?.trade ?? "") ?? r.trade;
  const jobOf = (r: Resident) => {
    const o = state.over[r.id];
    const id = o && "job" in o ? (o.job ?? null) : r.job;
    return id && game.nodes.has(id) ? id : null;
  };
  /** L'aria di adesso: quella dell'atmosfera, piegata se una storia ha deciso il cielo. */
  const airNow = (t: Town): Air => { const a = still(airAt(placeOf(t), now())), s = state.sky[t.city]; return s && s.until > now() ? bend(a, s.w) : a; };
  /** Quando l'ora è ferma (nelle prove) lo è anche il cielo: niente temporali né burrasche, che cambiano da un giorno all'altro. */
  const still = (a: Air): Air => (game.clockForce ? { ...(a.w === "temporale" || a.w === "vento" ? bend(a, "nuvole") : a), wind: Math.min(a.wind, 40) } : a);
  const skyNow = (t: Town): Weather => airNow(t).w;
  const jailed = (r: Resident) => (state.over[r.id]?.jail ?? 0) > now();
  const ver = new Map<string, number>();
  let world = 0; // sale quando cambia qualcosa che riguarda i posti (chi lavora dove)
  const touch = (pid: string) => (ver.set(pid, (ver.get(pid) ?? 0) + 1), (world += 1), (dirty = true));

  /** Il colpo che una persona ha in agenda oggi: pochi ci provano, sempre di notte, sempre su sistemi alla loro portata. */
  function jobPlan(r: Resident, day: number): { from: number; node: NodeDoc } | null {
    if (r.side !== "red" || r.net < 0.4 || roll(`jb:${r.id}:${day}`) >= 0.055) return null;
    const t = townOf(r);
    const near = targetsNear(t);
    if (!near.length) return null;
    return { from: [22, 22.5, 23, 0.5, 1, 1.5][hash(`jh:${r.id}:${day}`) % 6]!, node: near[hash(`jn:${r.id}:${day}`) % near.length]! };
  }
  const nearCache = new Map<string, NodeDoc[]>();
  function targetsNear(t: Town) {
    let l = nearCache.get(t.city);
    if (!l) {
      const all = [...game.nodes.values()].filter((n) => orgs.isOrg(n) && game.tierOf(n) <= 2);
      l = all.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).slice(0, 6);
      nearCache.set(t.city, l);
    }
    return l;
  }
  function lifeOf(r: Resident, day: number): Life {
    const t = townOf(r);
    const extras: Extra[] = state.extras.filter((e) => e.pid === r.id && e.day === day);
    for (const p of state.parties) if (p.city === t.city && p.day === day && roll(`pt:${p.id}:${r.id}`) < 0.6) extras.push({ day, from: 21, to: 24, act: "ritrovo", place: p.place });
    // chi non ha altro in programma, ogni tanto parte
    const o = extras.length ? null : outingOf(r, day);
    if (o && !state.over[r.id]?.city) extras.push({ day, from: o.go, to: o.go + 3, act: "viaggio", place: o.line }, { day, from: o.go + 3, to: o.back, act: "trasferta", place: o.to, with: o.friend ? residentById.get(o.friend)!.name : null }, { day, from: o.back, to: o.back + 3, act: "viaggio", place: o.line });
    const j = jobPlan(r, day);
    if (j) extras.push({ day, from: j.from, to: j.from + 1, act: "colpo", place: j.node.org, nodeId: j.node.id });
    return { city: t.city, trade: tradeOf(r), job: jobOf(r), extras };
  }
  /** I tre della rivista quando il loro furgone è in strada. */
  const wheels = new Map<string, string>();
  const agendas = new Map<string, { day: number; ver: number; slots: Slot[] }>();
  function agenda(r: Resident, day: number): Slot[] {
    if (isLoner(r.id)) return wheels.has(r.id) ? [{ from: 0, to: 24, act: "viaggio", place: wheels.get(r.id)! }] : lonerDay(r, day);
    const v = ver.get(r.id) ?? 0;
    const key = `${r.id}:${((day % 2) + 2) % 2}`;
    const hit = agendas.get(key);
    if (hit && hit.day === day && hit.ver === v) return hit.slots;
    const slots = agendaOf(r, day, lifeOf(r, day));
    agendas.set(key, { day, ver: v, slots });
    return slots;
  }
  /** L'ora locale; nei test il mondo sta fermo alla sera (tutti in giro) o a notte fonda. */
  const hourAt = (x: number) => (game.clockForce === "giorno" ? 19 : game.clockForce === "notte" ? 4 : localTime(x, now()));
  function slotNow(r: Resident): Slot {
    if (jailed(r)) return { from: 0, to: 24, act: "cella", place: null };
    const t = townOf(r);
    const h = hourAt(t.x);
    const l = agenda(r, localDay(t.x, now()));
    const s = l.find((x) => h >= x.from && h < x.to) ?? l.at(-1)!;
    // chi è all'aperto fa i conti con il cielo: si ripara, cerca il fresco, gioca con la neve
    if (!OUTDOOR.has(s.act) || s.nodeId || game.clockForce) return s;
    const a = airNow(t), lv = riskOf(a).level, z = roll(`tempo:${r.id}:${localDay(t.x, now())}:${Math.floor(h)}`);
    const act = a.w === "neve" ? (z < 0.35 ? "neve" : lv > 1 && z < 0.7 ? "riparo" : null) : a.w === "temporale" ? (z < 0.8 ? "riparo" : null) : a.w === "pioggia" ? (z < 0.2 + lv * 0.25 ? "riparo" : null) : a.w === "afa" ? (z < 0.45 ? "fresco" : null) : a.w === "vento" && z < 0.12 ? "cappello" : null;
    return act ? { ...s, act, place: act === "riparo" ? RIPARI[hash(`${r.id}:rip`) % RIPARI.length]! : act === "fresco" ? FRESCHI[hash(`${r.id}:fre`) % FRESCHI.length]! : s.place } : s;
  }
  const OUTDOOR = new Set(["strada", "corsa", "cane", "foto", "giro"]);
  const RIPARI = ["sotto i portici", "sotto una tettoia", "dentro un portone", "sotto la pensilina del tram"];
  const FRESCHI = ["vicino a una fontana", "all'ombra di un cortile", "davanti ai frigoriferi del magazzino"];
  const actText = (s: Slot) => ACTS[s.act]?.label ?? s.act;

  // ---------------------------------------------------------------- chi conosci
  const knows = (a: AgentDoc) => (state.know[a.id] ??= {});
  const trust = (a: AgentDoc, pid: string) => state.know[a.id]?.[pid]?.t ?? 0;
  const met = (a: AgentDoc, pid: string) => Boolean(state.know[a.id]?.[pid]);
  function meet(a: AgentDoc, pid: string, t = 5) {
    const k = knows(a);
    if (k[pid]) return addTrust(a, pid, t);
    k[pid] = { t: Math.max(1, t), at: 0, drink: 0, hand: 0, intro: 0 };
    const ids = Object.keys(k);
    // la rubrica ha un limite: si dimentica la faccia che conta di meno
    if (ids.length > KNOW_MAX) delete k[ids.filter((x) => x !== pid).sort((x, y) => k[x]!.t - k[y]!.t)[0]!];
    game.bump(a, "cr:met");
    const cities = new Set(Object.keys(k).map((x) => townOf(residentById.get(x)!).city)).size;
    if (cities > (a.counters["cr:cities"] ?? 0)) game.bump(a, "cr:cities", cities - (a.counters["cr:cities"] ?? 0));
    dirty = true;
  }
  function addTrust(a: AgentDoc, pid: string, d: number) {
    const k = knows(a)[pid];
    if (!k) return;
    const before = k.t;
    // guadagnare la fiducia di chi già si fida è più lento
    k.t = Math.max(-50, Math.min(100, k.t + (d > 0 && k.t >= 40 ? d * 0.6 : d)));
    k.t = Math.round(k.t);
    if (before < TRUST.friend && k.t >= TRUST.friend) game.bump(a, "cr:friend");
    dirty = true;
  }
  const nameFor = (a: AgentDoc | null, r: Resident) => (!a || met(a, r.id) ? r.name : null);
  function streetRow(a: AgentDoc, r: Resident): StreetRow {
    const s = slotNow(r);
    const m = met(a, r.id);
    return { id: r.id, name: m ? r.name : null, handle: m || ACTS[s.act]?.on ? r.handle : null, trade: tradeOf(r).label, act: actText(s), place: s.place, trust: trust(a, r.id), face: { id: r.id, sex: r.sex }, story: state.stories.some((x) => !x.end && x.cast.includes(r.id) && visible(a, x)) };
  }
  const note = (pid: string, text: string) => {
    const o = over(pid);
    o.notes = [{ at: now(), text }, ...(o.notes ?? [])].slice(0, 5);
    dirty = true;
  };
  function tiesNow(pid: string): Tie2[] {
    const o = state.over[pid];
    const out = tiesOf(pid).filter((x) => !(o?.cut ?? []).includes(x.id)).map((x) => ({ ...x }));
    if (o?.with) {
      const hit = out.find((x) => x.id === o.with);
      if (hit) hit.tie = "coppia";
      else out.unshift({ id: o.with, tie: "coppia" });
    }
    return out;
  }

  // ---------------------------------------------------------------- quello che si vede succedere
  const WINDOW = 25 * 60_000;
  const fill = (text: string, s: Slot, t: Town, day: number) => text.replace("{p}", s.place ?? "in città").replace("{w}", s.with ?? "qualcuno").replace("{t}", WEATHER[weatherOf(t, day, s.from)]);
  function momentText(r: Resident, s: Slot, day: number) {
    const all = MOMENTS[s.act] ?? [];
    const pool = s.place ? all : all.filter((x) => !x.includes("{p}"));
    const l = pool.length ? pool : MOMENTS.strada!;
    return fill(l[hash(`mt:${r.id}:${day}:${s.from}`) % l.length]!, s, townOf(r), day);
  }
  function moments(a: AgentDoc): Moment[] {
    const t1 = now() + 40_000; // un pezzo di futuro: il client le fa comparire quando è l'ora
    const t0 = now() - WINDOW;
    const mine: Moment[] = [];
    const rest: Moment[] = [];
    for (const r of RESIDENTS) {
      if (jailed(r)) continue;
      const t = townOf(r);
      const day = localDay(t.x, t1);
      for (const s of agenda(r, day)) {
        if (s.from === 0) continue;
        const at = atLocal(t.x, day, s.from) + (hash(r.id) % 840) * 1000; // non tutti allo scoccare del quarto d'ora
        if (at < t0 || at > t1) continue;
        const known = met(a, r.id);
        // chi non conosci lo vedi passare: il soprannome se è in linea, se no il mestiere
        const who = known ? r.name : ACTS[s.act]?.on ? r.handle : cap(tradeOf(r).label);
        const sub = known || ACTS[s.act]?.on ? `${tradeOf(r).label} · ${t.city}` : t.city;
        (known ? mine : rest).push({ id: `${r.id}:${s.from}`, at, pid: r.id, who, sub, text: momentText(r, s, day), tone: s.act === "ritrovo" ? "ritrovo" : ACTS[s.act]?.on ? "rete" : "vita", known });
      }
    }
    const big: Moment[] = state.log.filter((x) => x.at > now() - 6 * H).slice(-10).map((x) => ({ ...x, known: Boolean(x.pid && met(a, x.pid)) }));
    rest.sort((x, y) => (hash(x.id) % 97) - (hash(y.id) % 97));
    return [...mine, ...big, ...rest.slice(0, Math.max(8, 34 - mine.length - big.length))].sort((x, y) => x.at - y.at);
  }
  function say(tone: Moment["tone"], r: Resident | null, city: string, text: string, who?: string) {
    state.seq += 1;
    state.log.push({ id: `k${state.seq}`, at: now(), pid: r?.id ?? null, who: who ?? r?.name ?? "", sub: r ? `${tradeOf(r).label} · ${city}` : city, text, tone, near: city });
    if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
    dirty = true;
  }

  // ---------------------------------------------------------------- i ritrovi
  const partyAt = (p: State["parties"][number]): GatherAt => ({ id: p.id, g: { id: "concerto", label: "Concerto in un magazzino", days: [], from: 21, hours: 3, hobby: [], give: "gente", at: null, gain: "nuove conoscenze" }, town: townByName.get(p.city)!, day: p.day, place: p.place, nodeId: null });
  function gathers(a: AgentDoc): GatherRow[] {
    const home = townByName.get(game.homeCity(a)) ?? null;
    const hx = home?.x ?? 170;
    const hy = home?.y ?? 50;
    // chi è in viaggio per davvero paga da dove si trova, se è più vicino
    const spot = townByName.get(game.here?.(a) ?? "") ?? null;
    const way = (t: Town) => travelCost(Math.min(Math.hypot(t.x - hx, t.y - hy), spot ? Math.hypot(t.x - spot.x, t.y - spot.y) : Infinity));
    const out: GatherRow[] = [];
    const went = wentToday(a);
    for (const t of TOWNS) {
      const day = localDay(t.x, now());
      for (const g of [...gathersIn(t, day), ...state.parties.filter((p) => p.city === t.city && p.day === day).map(partyAt)]) {
        const from = atLocal(t.x, day, g.g.from);
        const to = atLocal(t.x, day, g.g.from + g.g.hours);
        if (to < now() || from > now() + 8 * H) continue;
        const live = from <= now();
        const people = live ? RESIDENTS.filter((r) => townOf(r).city === t.city && slotNow(r).act === "ritrovo").length : 0;
        out.push({ id: g.id, kind: g.g.id, label: g.g.label, gain: g.g.gain, city: t.city, place: g.place, from, to, live, people, cost: way(t) + (g.g.give === "raro" ? 500 : g.g.give === "poker" ? 100 : 0), gone: went.includes(g.id), mine: t.city === home?.city });
      }
    }
    return out.sort((x, y) => Number(y.live) - Number(x.live) || (x.live ? x.cost - y.cost : x.from - y.from)).slice(0, 14);
  }
  function wentToday(a: AgentDoc): string[] {
    const day = Math.floor(now() / DAY);
    const w = state.went[a.id];
    return w && w.day === day ? w.ids : [];
  }
  const hasRoom = (a: AgentDoc) => a.storage.reduce((s, x) => s + x.size, 0) + 1 <= game.storageMax(a);
  function gift(a: AgentDoc, max: number) {
    const pool = EXPLOITS.filter((e) => e.rarity <= max && (max < 2 || e.rarity >= 1));
    const e = pick(pool);
    if (!hasRoom(a)) {
      a.credits += 150 + max * 150;
      return `archivio pieno: hai rivenduto il pezzo per ${fmtCr(150 + max * 150)}`;
    }
    game.giveItem(a, { kind: "exploit", code: e.code, rarity: e.rarity, name: e.name, desc: e.desc });
    return `hai preso «${e.name}»`;
  }
  function secret(a: AgentDoc): string {
    // un colpo che qualcuno prepara per stanotte, se c'è; se no un numero fuori elenco
    const plans = RESIDENTS.map((r) => ({ r, day: localDay(townOf(r).x, now()) })).filter(({ r, day }) => {
      const j = jobPlan(r, day);
      return j && !jailed(r) && atLocal(townOf(r).x, day, j.from) > now() + 10 * 60_000 && !(state.tips[a.id] ?? []).some((x) => x.pid === r.id && x.day === day);
    });
    const hidden = [...game.nodes.values()].filter((n) => n.hidden && !a.discovered.includes(n.id));
    if (plans.length && (Math.random() < 0.7 || !hidden.length)) {
      const { r, day } = pick(plans);
      state.tips[a.id] = [...(state.tips[a.id] ?? []).filter((x) => x.day >= day - 1), { pid: r.id, day }].slice(-12);
      meet(a, r.id, 2);
      return `${r.name} prepara qualcosa per stanotte: guarda la sua agenda`;
    }
    if (hidden.length) {
      const n = pick(hidden);
      game.discover(a, n);
      return `un numero che non è su nessun elenco: ${n.ip}`;
    }
    a.credits += 250;
    return `una dritta su un cavallo, e il cavallo ha vinto: ${fmtCr(250)}`;
  }
  function near(a: AgentDoc, t: Town, n: number) {
    const l = [...game.nodes.values()].filter((x) => orgs.isOrg(x) && !a.knownNodes.includes(x.id)).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y)).slice(0, n);
    for (const x of l) game.reveal(a, x.id);
    return l.length;
  }
  function go(a: AgentDoc, id: string): R {
    const g = gathers(a).find((x) => x.id === id);
    if (!g) return { ok: false, error: "quel ritrovo è già finito" };
    if (!g.live) return { ok: false, error: "non è ancora cominciato" };
    const went = wentToday(a);
    if (went.includes(id)) return { ok: false, error: "lì hai già fatto un salto" };
    if (went.length >= GATHER_MAX_DAY) return { ok: false, error: `per oggi basta: al massimo ${GATHER_MAX_DAY} ritrovi al giorno` };
    if (a.credits < g.cost) return { ok: false, error: `ti servono ${fmtCr(g.cost)}` };
    a.credits -= g.cost;
    state.went[a.id] = { day: Math.floor(now() / DAY), ids: [...went, id] };
    const town = townByName.get(g.city)!;
    const here = RESIDENTS.filter((r) => townOf(r).city === g.city && !jailed(r));
    const in1 = here.filter((r) => slotNow(r).act === "ritrovo");
    const crowd = (in1.length ? in1 : here).sort(() => Math.random() - 0.5);
    const give = GATHERS.find((x) => x.id === g.kind)?.give ?? "gente";
    const n = give === "gente" ? 4 : 2 + Math.floor(Math.random() * 2);
    const seen = crowd.slice(0, n);
    for (const r of seen) meet(a, r.id, give === "tavola" ? 14 : 8);
    let what = "";
    switch (give) {
      case "pezzo": what = gift(a, 1); break;
      case "raro": what = gift(a, 3); break;
      case "segreto": what = secret(a); break;
      case "fama": game.addFame(a, 6); what = "il pubblico ha battuto le mani: fama +6"; break;
      case "xp": {
        const xp = 60;
        a.xp += xp;
        what = `esperienza +${xp}`;
        break;
      }
      case "nodi": { const k = near(a, town, 3); what = k ? `sulla mappa ci sono ${k} nodi nuovi` : "conosci già tutto quello che trasmette qui"; break; }
      case "calore": { const d = Math.min(8, a.heat); a.heat -= d; what = d ? `calore −${d}` : "una bella serata, e nessuno che ti cerca"; break; }
      case "poker": if (Math.random() < 0.45) (a.credits += 260), (what = `hai vinto ${fmtCr(260)}`); else what = "hai perso la posta, e imparato un trucco"; break;
      case "tavola": what = "ti hanno tenuto il posto a tavola"; break;
      default: what = "hai stretto un sacco di mani";
    }
    game.bump(a, "cr:meet");
    game.robGather?.(a, g.kind);
    game.touch("agent", a.id);
    game.dirty.add(a.id);
    dirty = true;
    return { ok: true, note: `${g.label}: ${what}`, data: { met: seen.map((r) => streetRow(a, r)), what } };
  }

  // ---------------------------------------------------------------- i colpi della gente
  function planOf(a: AgentDoc, r: Resident): PlanRow | null {
    const t = townOf(r);
    const day = localDay(t.x, now());
    const j = jobPlan(r, day);
    if (!j || jailed(r)) return null;
    if (trust(a, r.id) < TRUST.plans && !(state.tips[a.id] ?? []).some((x) => x.pid === r.id && x.day === day)) return null;
    const at = atLocal(t.x, day, j.from);
    if (at < now()) return null;
    const key = `${r.id}:${day}`;
    return { pid: r.id, who: r.name, org: j.node.org, nodeId: j.node.id, at, helped: (state.helped[key] ?? []).includes(a.id), told: state.told[key] === a.id };
  }
  function planAct(a: AgentDoc, r: Resident, how: string): R {
    const p = planOf(a, r);
    if (!p) return { ok: false, error: "non c'è nessun colpo in programma" };
    const key = `${r.id}:${localDay(townOf(r).x, now())}`;
    if (p.helped || p.told) return { ok: false, error: "hai già fatto la tua parte" };
    if (how === "help") {
      if (a.credits < HELP_COST) return { ok: false, error: `ti servono ${fmtCr(HELP_COST)}` };
      a.credits -= HELP_COST;
      state.helped[key] = [...(state.helped[key] ?? []), a.id];
      addTrust(a, r.id, 8);
      game.touch("agent", a.id);
      dirty = true;
      return { ok: true, note: `${r.name} ha quello che serve. Se va bene, divide con te.` };
    }
    if (how === "tell") {
      state.told[key] ??= a.id;
      game.bump(a, "cr:told");
      dirty = true;
      return { ok: true, note: "la Guardia sa quando e dove. Aspettano." };
    }
    return { ok: false, error: "comando sconosciuto" };
  }
  function runJob(r: Resident, day: number, j: { node: NodeDoc }) {
    const key = `${r.id}:${day}`;
    const n = j.node;
    const helpers = (state.helped[key] ?? []).map((id) => game.agents.get(id)).filter((x): x is AgentDoc => Boolean(x));
    const teller = game.agents.get(state.told[key] ?? "") ?? null;
    const city = townOf(r).city;
    const ip = `${20 + (hash(r.id) % 190)}.${hash(`${r.id}b`) % 255}.${Math.floor(Math.random() * 255)}.${1 + Math.floor(Math.random() * 250)}`;
    const patrol = (state.patrol[city] ?? 0) > now();
    const odds = teller || patrol ? 0.08 : 0.55 - game.tierOf(n) * 0.08 + (helpers.length ? 0.28 : 0);
    const line = (pool: string[]) => pick(pool).replace("{p}", n.org);
    game.log(n, "CONNECT from {FROM}", { fromIp: ip });
    n.activity = Math.min(1, (n.activity ?? 0) + 0.2);
    if (Math.random() < odds) {
      game.log(n, "LOGIN admin from {FROM}", { fromIp: ip });
      const stole = Math.random() < 0.5;
      game.orgEvent?.(n, stole ? "furto" : "intrusione", r.handle);
      if (stole) game.fenceFlood?.(n, 0.3);
      const text = line(JOB_OK);
      say("colpo", r, city, text);
      note(r.id, `una notte fortunata: ${n.org}`);
      for (const a of helpers) {
        const share = 350 + game.tierOf(n) * 250;
        a.credits += share;
        addTrust(a, r.id, 14);
        game.bump(a, "cr:job");
        game.mail(a, r.name, "È andata", `Fatto, da ${n.org}. La tua parte è di ${fmtCr(share)}.`);
      }
    } else {
      game.log(n, "AUTH fail admin from {FROM}", { fromIp: ip });
      const jail = teller || patrol ? Math.random() < 0.9 : Math.random() < 0.35;
      say("colpo", r, city, line(jail ? JOB_JAIL : JOB_KO));
      if (jail) arrest(r, 20, n.org);
      else note(r.id, `un colpo andato storto: ${n.org}`);
      if (teller) {
        teller.credits += 300;
        game.addFame(teller, 3);
        game.mail(teller, "Guardia del Reticolo", "Segnalazione confermata", `${n.org}: eravamo già lì. Ti spettano ${fmtCr(300)}.`);
        // qualche volta la voce gira
        if (Math.random() < 0.3) addTrust(teller, r.id, -40), game.mail(teller, r.name, "So che sei tu", "Me l'ha detto chi mi ha messo le manette. Non farti più sentire.");
      }
      for (const a of helpers) game.mail(a, r.name, "È andata male", `Da ${n.org} ci aspettavano. I tuoi soldi sono andati, e quasi anch'io.`);
    }
    delete state.helped[key];
    delete state.told[key];
    touch(r.id);
  }
  function arrest(r: Resident, hours: number, why: string) {
    over(r.id).jail = now() + hours * H;
    note(r.id, `in custodia: ${why}`);
    touch(r.id);
    game.lifeBust?.(0.25); // un pesce piccolo: conta per la Guardia, ma da solo non fa partire una retata
  }

  // ---------------------------------------------------------------- le storie
  const story = (id: string) => state.stories.find((s) => s.id === id) ?? null;
  const stepOf = (s: Story) => taleById.get(s.tale)!.steps[s.step]!;
  function visible(a: AgentDoc, s: Story) {
    if (s.fans.includes(a.id) || s.cast.some((p) => trust(a, p) > 0)) return true;
    const t = townByName.get(s.city);
    const h = townByName.get(game.homeCity(a));
    if (!t || !h) return false;
    const d = (city: string) => Math.hypot((townByName.get(city)?.x ?? 999) - h.x, (townByName.get(city)?.y ?? 999) - h.y);
    // quelle dei dintorni, e comunque le tre più vicine: da nessuna parte del mondo si resta senza
    return d(s.city) < 32 || state.stories.filter((x) => !x.end && d(x.city) < d(s.city)).length < 3;
  }
  const words = (s: Story, text: string) =>
    text.replace(/\{([abcoyz])\}/g, (_, k: string) => (k === "o" ? (game.nodes.get(s.org ?? "")?.org ?? "un ufficio") : k === "y" ? s.city : k === "z" ? s.z : (residentById.get(s.cast["abc".indexOf(k)] ?? "")?.name ?? "qualcuno")));
  const tonight = (r: Resident) => {
    const t = townOf(r);
    const d = localDay(t.x, now());
    return localTime(t.x, now()) < 19.5 ? d : d + 1;
  };
  const extra = (pid: string, e: Extra) => {
    state.extras.push({ pid, ...e });
    if (state.extras.length > 320) state.extras.splice(0, state.extras.length - 320);
    touch(pid);
  };
  const jobIn = (city: string, tr: Resident["trade"], not?: string | null) => {
    const l = (townByName.get(city)?.nodes ?? []).filter((n) => n.id !== not && fits(tr, n) && game.nodes.has(n.id));
    return l.length ? pick(l).id : null;
  };
  function move(r: Resident, city: string) {
    const o = over(r.id);
    o.city = city;
    o.job = jobIn(city, tradeOf(r));
    note(r.id, `vive a ${city}`);
    touch(r.id);
  }
  function effect(s: Story, f: Fx) {
    const [a, b, c] = s.cast.map((x) => residentById.get(x)!);
    const n = game.nodes.get(s.org ?? "") ?? null;
    if (!a) return;
    switch (f) {
      case "a-parte": return void (b && move(a, townOf(b).city));
      case "a-via": return void move(a, s.z);
      case "coppia": if (b) (over(a.id).with = b.id), (over(b.id).with = a.id), touch(a.id), touch(b.id); return;
      case "rotti": {
        const x = b ?? c;
        if (!x) return;
        for (const [p, q] of [[a, x], [x, a]] as const) {
          const o = over(p.id);
          if (o.with === q.id) o.with = null;
          o.cut = [...new Set([...(o.cut ?? []), q.id])].slice(-6);
          touch(p.id);
        }
        return;
      }
      case "licenzia": {
        const o = over(a.id);
        o.trade = "senza";
        o.job = null;
        note(a.id, n ? `non lavora più da ${n.org}` : "ha perso il lavoro");
        return touch(a.id);
      }
      case "assume": {
        const o = over(a.id);
        const id = s.tale === "licenziato" ? jobIn(townOf(a).city, a.trade, s.org) : s.org;
        o.trade = a.trade.id;
        o.job = id;
        const e = id ? game.nodes.get(id) : null;
        note(a.id, e ? `ha un posto nuovo: ${e.org}` : "ha ricominciato a lavorare");
        return touch(a.id);
      }
      case "carcere-a": return arrest(a, 24, taleById.get(s.tale)!.title.toLowerCase());
      case "carcere-b": return void (b && arrest(b, 18, "un controllo andato male"));
      case "scandalo":
        if (!n || !orgs.isOrg(n)) return;
        orgs.org(n).rep = Math.max(0, orgs.org(n).rep - 18);
        orgs.org(n).morale = Math.max(0, orgs.org(n).morale - 10);
        orgs.news("gente", `Scandalo da ${n.org}: i documenti li ha portati fuori una persona che ci lavora.`, n);
        return;
      case "sciopero":
        if (!n || !orgs.isOrg(n)) return;
        orgs.org(n).strikeUntil = Math.max(orgs.org(n).strikeUntil, now() + 8 * H);
        orgs.news("gente", `Sciopero da ${n.org}: i cancelli restano chiusi fino a domani.`, n);
        return;
      case "allerta": if (n) (n.alertUntil = Math.max(n.alertUntil ?? 0, now() + 3 * H)), game.touch("node", n.id); return;
      case "sabota": if (n) game.orgEvent?.(n, "sabotaggio", a.handle); return;
      case "concerto": {
        const t = townByName.get(s.city)!;
        const day = localTime(t.x, now()) < 20 ? localDay(t.x, now()) : localDay(t.x, now()) + 1;
        state.parties = [...state.parties.filter((p) => p.day >= day - 1), { id: `band:${s.id}:${day}`, city: s.city, day, place: pick(["in un magazzino", "in un ex cinema", "sul tetto di un garage"]) }].slice(-12);
        for (const r of RESIDENTS) if (townOf(r).city === s.city) touch(r.id);
        return;
      }
      case "badge": {
        // chi ha seguito la storia ne ricava qualcosa: la porta di un'organizzazione, o un numero fuori elenco
        for (const id of s.fans) {
          const p = game.agents.get(id);
          if (!p) continue;
          if (n && orgs.isOrg(n)) {
            badge(p, n, 24);
            game.mail(p, a.name, "Una porta aperta", `Per un giorno a ${n.org} entri da operatore. Non fare rumore.`);
          } else game.mail(p, a.name, "Per te", `Ho pensato che potesse servirti: ${secret(p)}.`);
        }
        return;
      }
      case "incontro": {
        if (!b) return;
        const place = pick(["al bar sotto casa", "in un locale senza insegna", "al chiosco della stazione"]);
        if (townOf(a).city !== townOf(b).city) return;
        extra(a.id, { day: tonight(a), from: 20, to: 21.5, act: "incontro", place, with: b.name });
        extra(b.id, { day: tonight(b), from: 20, to: 21.5, act: "incontro", place, with: a.name });
        return;
      }
      case "visita": return extra(a.id, { day: tonight(a), from: 17, to: 18.5, act: "visita", place: n?.kind === "med" ? n.org : "in ambulatorio" });
      case "viaggio-a": return extra(a.id, { day: tonight(a), from: 21, to: 24, act: "viaggio" });
    }
  }
  function badge(a: AgentDoc, n: NodeDoc, hours: number) {
    const l = ((n as unknown as { badges?: { agentId: string; until: number }[] }).badges ??= []);
    l.push({ agentId: a.id, until: now() + hours * H });
    if (l.length > 20) l.splice(0, l.length - 20);
    game.reveal(a, n.id);
    game.touch("node", n.id);
  }
  function enter(s: Story, key: string) {
    const tale = taleById.get(s.tale)!;
    const st = tale.steps[key]!;
    const [lo, hi] = st.h ?? [3, 5];
    s.step = key;
    s.at = now();
    s.until = now() + (lo + Math.random() * (hi - lo)) * H;
    s.chosen = null;
    s.by = null;
    s.job = null;
    const text = words(s, st.text);
    s.hist.push({ at: now(), text });
    const a = residentById.get(s.cast[0]!)!;
    say("storia", a, s.city, text, tale.title);
    for (const f of st.fx ?? []) effect(s, f);
    if (tale.id === "spia" && key === "1") {
      // chi parla passa ogni sera dal caffè; gli altri due hanno una serata qualunque, ma alla stessa ora
      s.cast.forEach((pid, i) => {
        const r = residentById.get(pid)!;
        const d = localDay(townOf(r).x, now());
        for (const day of [d, d + 1]) extra(pid, i === s.key ? { day, from: 19, to: 19.75, act: "questura", place: null } : { day, from: 19, to: 20, act: i % 2 ? "bar" : "spesa", place: i % 2 ? "al bar dei tassisti" : "al mercato coperto" });
      });
    }
    if (st.end) {
      s.end = st.end;
      s.until = now() + 4 * H;
      note(a.id, tale.title.toLowerCase());
      for (const id of s.fans) {
        const p = game.agents.get(id);
        if (!p) continue;
        if (st.end === "bene") {
          game.bump(p, "cr:good");
          for (const c of s.cast) if (met(p, c)) addTrust(p, c, 8);
          thank(p, a, text);
        } else {
          if (st.end === "male") game.bump(p, "cr:bad");
          game.mail(p, a.name, tale.title, text);
        }
      }
    } else if (st.opts?.length) {
      for (const p of game.agents.values()) {
        if (p.npc || (!s.fans.includes(p.id) && !s.cast.some((c) => trust(p, c) >= 30))) continue;
        if (now() - (state.nudge[p.id] ?? 0) < 3 * H && !s.fans.includes(p.id)) continue;
        state.nudge[p.id] = now();
        game.mail(p, a.name, tale.title, `${text}\n\nSe vuoi metterci le mani, mi trovi fra le Persone.`);
      }
    }
    dirty = true;
  }
  /** Chi finisce bene grazie a te non se lo dimentica. */
  function thank(p: AgentDoc, a: Resident, text: string) {
    const z = Math.random();
    let what: string;
    if (z < 0.4) {
      const cr = 250 + Math.floor(Math.random() * 6) * 50;
      p.credits += cr;
      what = `${fmtCr(cr)}. Non dire di no.`;
    } else if (z < 0.7) what = `${cap(gift(p, 1))}.`;
    else {
      game.addFame(p, 4);
      what = "In città si parla bene di te: fama +4.";
    }
    game.touch("agent", p.id);
    game.mail(p, a.name, "Grazie", `${text}\n\n${what}`);
  }
  const busy = () => new Set(state.stories.filter((s) => !s.end).flatMap((s) => s.cast));
  function begin(tale: Tale, city: string): Story | null {
    const taken = busy();
    const okR = (r: Resident | undefined): r is Resident => Boolean(r && !taken.has(r.id) && !jailed(r));
    const inCity = RESIDENTS.filter((r) => townOf(r).city === city && okR(r));
    const want = tale.who;
    let as = tale.when === "arresto" ? RESIDENTS.filter((r) => jailed(r) && !taken.has(r.id)) : inCity.filter((r) => (!want?.a || want.a.includes(tradeOf(r).id)) && (!want?.employed || jobOf(r)));
    if (tale.when === "crisi") as = RESIDENTS.filter((r) => { const n = game.nodes.get(jobOf(r) ?? ""); return okR(r) && n && orgs.isOrg(n) && (orgs.org(n).cuts || orgs.org(n).crisisSince > 0); });
    if (want?.far) as = as.filter((r) => tiesNow(r.id).some((t) => t.tie === "in linea" && okR(residentById.get(t.id))));
    if (!as.length) return null;
    const a = pick(as);
    const here = townOf(a).city;
    const cast = [a];
    const mates = RESIDENTS.filter((r) => r.id !== a.id && okR(r));
    if (tale.cast >= 2) {
      const l = want?.far ? tiesNow(a.id).filter((t) => t.tie === "in linea").map((t) => residentById.get(t.id)).filter(okR)
        : want?.b ? mates.filter((r) => want.b!.includes(tradeOf(r).id)).sort((p, q) => dist(p, a) - dist(q, a)).slice(0, 2)
        : want?.pair ? tiesNow(a.id).map((t) => residentById.get(t.id)).filter((r): r is Resident => okR(r) && townOf(r).city === here)
        : mates.filter((r) => townOf(r).city === here);
      if (!l.length) return null;
      cast.push(pick(l));
    }
    if (tale.cast >= 3) {
      const l = mates.filter((r) => townOf(r).city === here && !cast.includes(r));
      if (!l.length) return null;
      cast.push(pick(l));
    }
    let org: string | null = null;
    if (tale.org?.[0] === "lavoro") org = jobOf(a);
    else if (tale.org) {
      const t = townOf(a);
      const l = [...game.nodes.values()].filter((n) => tale.org!.includes(n.kind) && orgs.isOrg(n) && n.id !== jobOf(a)).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) + game.tierOf(p) * 14 - Math.hypot(q.x - t.x, q.y - t.y) - game.tierOf(q) * 14);
      org = l.length ? pick(l.slice(0, 3)).id : null;
    }
    if (tale.org && !org) return null;
    state.seq += 1;
    const z = want?.far ? townOf(cast[1]!).city : pick(TOWNS.filter((t) => t.city !== here)).city;
    const s: Story = { id: `s${state.seq}`, tale: tale.id, step: tale.start, at: now(), until: 0, cast: cast.map((r) => r.id), org, city: here, z, key: Math.floor(Math.random() * tale.cast), chosen: null, by: null, fans: [], job: null, hist: [], end: null };
    state.stories.push(s);
    state.lastTale[tale.id] = now();
    enter(s, tale.start);
    return s;
  }
  const dist = (p: Resident, q: Resident) => Math.hypot(townOf(p).x - townOf(q).x, townOf(p).y - townOf(q).y);
  function spawnStory() {
    const live = state.stories.filter((s) => !s.end);
    const dark = [...game.nodes.values()].find((n) => n.city && townByName.has(n.city) && game.nodeMarks?.(n).dark)?.city ?? null;
    const cand = TALES.filter((t) => !live.some((s) => s.tale === t.id) && now() - (state.lastTale[t.id] ?? 0) > 20 * H && (t.when !== "buio" || dark) && (t.when !== "arresto" || RESIDENTS.some(jailed)));
    if (!cand.length) return;
    // una volta su due comincia dove c'è un giocatore che può accorgersene
    const players = [...game.agents.values()].filter((a) => !a.npc && !a.awaiting && now() - (a.lastSeen ?? 0) < 7 * DAY);
    for (let i = 0; i < 6; i += 1) {
      let r = Math.random() * cand.reduce((s, t) => s + t.w, 0);
      const tale = cand.find((t) => (r -= t.w) < 0) ?? cand[0]!;
      let city = pick(TOWNS).city;
      if (players.length && Math.random() < 0.55) {
        const p = pick(players);
        const h = townByName.get(game.homeCity(p));
        const l = [...Object.keys(state.know[p.id] ?? {}).slice(-20).map((x) => townOf(residentById.get(x) ?? RESIDENTS[0]!).city), ...TOWNS.filter((t) => h && Math.hypot(t.x - h.x, t.y - h.y) < 32).map((t) => t.city)];
        if (l.length) city = pick(l);
      }
      if (tale.when === "buio") city = dark!;
      if (begin(tale, city)) return;
    }
  }
  function advance(s: Story) {
    const st = stepOf(s);
    const l = st.next ?? [];
    if (!l.length) return;
    let r = Math.random() * l.reduce((q, x) => q + x[1], 0);
    enter(s, (l.find((x) => (r -= x[1]) < 0) ?? l[0]!)[0]);
  }
  /** Il lavoro preso per una storia: consegnato, la storia va dove volevi; scaduto o lasciato, no. */
  function checkJob(s: Story) {
    if (!s.job) return;
    const m = game.missions.get(s.job.missionId);
    const a = game.agents.get(s.job.agentId);
    const { ok, ko } = s.job;
    if (m?.status === "done") {
      if (a) addTrust(a, s.cast[0]!, 20);
      return enter(s, ok);
    }
    if (!m || m.status !== "taken" || m.expiresAt < now()) enter(s, ko);
  }
  function choose(a: AgentDoc, sid: string, oid: string): R {
    const s = story(sid);
    if (!s || !visible(a, s)) return { ok: false, error: "quella storia non c'è più" };
    checkJob(s);
    const o = (stepOf(s).opts ?? []).find((x) => x.id === oid);
    if (!o || s.end) return { ok: false, error: "la storia è andata avanti senza di te" };
    const why = blocked(a, s, o);
    if (why) return { ok: false, error: why };
    a.credits -= o.cost ?? 0;
    if (o.gain) a.credits += o.gain;
    if (o.fame) game.addFame(a, o.fame);
    if (o.ethics) a.ethics = Math.max(-100, Math.min(100, a.ethics + o.ethics));
    if (o.heat) a.heat = Math.min(100, a.heat + o.heat);
    for (const p of s.cast) meet(a, p, 1);
    if (o.trust) addTrust(a, s.cast[0]!, o.trust);
    if (o.trustB && s.cast[1]) addTrust(a, s.cast[1], o.trustB);
    if (!s.fans.includes(a.id)) s.fans.push(a.id);
    game.bump(a, "cr:story");
    game.touch("agent", a.id);
    game.dirty.add(a.id);
    const j = o.job?.[a.faction];
    if (o.job && j) {
      const n = game.nodes.get(s.org!)!;
      const red = a.faction === "red";
      const m = game.baseMission(a.faction, red ? "chain" : "audit", n);
      m.title = j.title;
      m.brief = `${words(s, stepOf(s).text)}\n${residentById.get(s.cast[0]!)!.name} conta su di te.`;
      m.objectives = [...(red && j.deed !== "admin" ? [{ deed: "admin", n: 1, nodeId: n.id, label: `Diventa admin da ${n.org}` }] : []), { deed: j.deed, n: j.n ?? 1, nodeId: n.id, label: words(s, j.label) }];
      if (red) m.requires = game.secRequires(n);
      else (m.requires = ["patch"]), (m.clientAccess = true), ((m as unknown as { clientNodes: string[] }).clientNodes = [n.id]);
      m.reward = 300 + game.tierOf(n) * 250;
      m.expiresAt = now() + 6 * H;
      m.ownerId = a.id;
      m.status = "taken";
      m.takenBy = a.id;
      m.takenAt = now();
      game.missions.set(m.id, m);
      game.touch("mission", m.id);
      game.reveal(a, n.id);
      s.job = { agentId: a.id, missionId: m.id, ok: o.job.ok, ko: o.job.ko };
      s.chosen = o.label;
      s.by = a.id;
      s.until = Math.max(s.until, m.expiresAt + 10 * 60_000);
      dirty = true;
      return { ok: true, note: `${j.title}: il lavoro è nella tua bacheca, hai sei ore`, data: { job: m.id } };
    }
    const right = s.tale === "spia" ? "abc"[s.key] === o.id.slice(-1) : o.odds === undefined || Math.random() < o.odds;
    enter(s, right ? o.to! : (o.ko ?? o.to!));
    const last = s.hist.at(-1)!;
    (last as { by?: string }).by = o.label;
    return { ok: true, note: last.text, data: { good: right } };
  }
  function blocked(a: AgentDoc, s: Story, o: Opt): string | null {
    if (s.chosen) return s.by === a.id ? "aspetta di vedere come va" : "se ne sta già occupando qualcuno";
    if (o.side && o.side !== a.faction) return "non è un lavoro per te";
    if (o.need && trust(a, s.cast[0]!) < o.need) return "non si fida abbastanza";
    if (o.cost && a.credits < o.cost) return `ti servono ${fmtCr(o.cost)}`;
    if (o.job && !s.org) return "non sai da dove cominciare";
    return null;
  }
  function storyRow(a: AgentDoc, s: Story): StoryRow {
    const st = stepOf(s);
    const m = s.job?.agentId === a.id ? game.missions.get(s.job.missionId) : null;
    return {
      id: s.id, title: taleById.get(s.tale)!.title, city: s.city,
      cast: s.cast.map((p) => residentById.get(p)!).map((r) => ({ id: r.id, name: r.name, trade: tradeOf(r).label, trust: trust(a, r.id), face: { id: r.id, sex: r.sex } })),
      hist: s.hist.slice(-6), until: s.end ? null : s.until,
      opts: s.end ? [] : (st.opts ?? []).filter((o) => !o.side || o.side === a.faction).map((o) => ({ id: o.id, label: words(s, o.label), note: [o.cost ? fmtCr(o.cost) : "", o.gain ? `+${fmtCr(o.gain)}` : "", o.job ? "un lavoro vero, sei ore" : o.odds ? (o.odds >= 0.65 ? "probabile" : "incerto") : ""].filter(Boolean).join(" · ") || null, why: blocked(a, s, o) })),
      job: m ? { title: m.title, until: m.expiresAt } : null, chosen: s.by === a.id ? s.chosen : null, end: s.end,
    };
  }

  // ---------------------------------------------------------------- parlare, bere, chiedere
  const talkSet = (a: AgentDoc, r: Resident): How[] => {
    const all = Object.keys(HOW) as How[];
    const seed = `${a.id}:${r.id}:${Math.floor(now() / (TALK_H * H))}`;
    const mid = all.filter((h) => h !== r.temper.best[0] && h !== r.temper.bad);
    return [r.temper.best[0]!, r.temper.bad, mid[hash(seed) % mid.length]!].sort((x, y) => hash(seed + x) - hash(seed + y));
  };
  function unreachable(r: Resident): string | null {
    const s = slotNow(r);
    if (s.act === "dorme") return "dorme: riprova più tardi";
    if (s.act === "cella") return "è in custodia, e non riceve visite";
    if (s.act === "viaggio") return "è in viaggio, e il telefono non prende";
    if (s.act === "colpo") return "adesso non risponde: ha altro da fare";
    return null;
  }
  const waitText = (ms: number) => (ms > H ? `fra ${Math.ceil(ms / H)} h` : `fra ${Math.max(1, Math.ceil(ms / 60_000))} min`);
  function talk(a: AgentDoc, r: Resident, how: How): R {
    const no = unreachable(r);
    if (no) return { ok: false, error: no };
    const k0 = knows(a)[r.id];
    if (k0 && now() - k0.at < TALK_H * H) return { ok: false, error: `vi siete appena parlati: riprova ${waitText(TALK_H * H - now() + k0.at)}` };
    if (!talkSet(a, r).includes(how)) return { ok: false, error: "non è il momento per quello" };
    const first = !k0;
    if (first) meet(a, r.id, 1);
    const k = knows(a)[r.id]!;
    k.at = now();
    const s = slotNow(r);
    const good = r.temper.best.includes(how);
    const bad = r.temper.bad === how;
    addTrust(a, r.id, good ? 9 : bad ? -4 : 3);
    if (good) k.ok = true;
    game.bump(a, "cr:talk");
    if (good) game.bump(a, "cr:click");
    game.touch("agent", a.id);
    dirty = true;
    const topic = TOPIC[ACTS[s.act]?.on ? "rete" : s.act] ?? TOPIC[ACTS[s.act]?.at ?? "casa"]!;
    const says = `${pick(good ? TALK_GOOD : bad ? TALK_BAD : TALK_SO)}${good ? ` ${pick(topic)}` : ""}`;
    return { ok: true, note: first ? `adesso conosci ${r.name}` : undefined, data: { says, good, bad, person: person(a, r) } };
  }
  function drink(a: AgentDoc, r: Resident): R {
    const no = drinkWhy(a, r);
    if (no) return { ok: false, error: no };
    a.credits -= DRINK_COST;
    knows(a)[r.id]!.drink = now();
    addTrust(a, r.id, DRINK_TRUST);
    game.bump(a, "cr:drink");
    game.touch("agent", a.id);
    return { ok: true, note: `hai offerto da bere a ${r.name}`, data: { person: person(a, r) } };
  }
  function drinkWhy(a: AgentDoc, r: Resident): string | null {
    const k = state.know[a.id]?.[r.id];
    if (!k) return "prima parlaci";
    const no = unreachable(r);
    if (no) return no;
    const s = slotNow(r);
    if (["lavoro", "ronda", "giro"].includes(s.act)) return "sta lavorando: a fine turno";
    if (now() - k.drink < 20 * H) return "ha già bevuto abbastanza, per oggi";
    if (a.credits < DRINK_COST) return `ti servono ${fmtCr(DRINK_COST)}`;
    return null;
  }
  const strangers = (a: AgentDoc, r: Resident) => tiesNow(r.id).filter((t) => t.tie !== "vecchi conti" && !met(a, t.id)).map((t) => residentById.get(t.id)!);
  function introWhy(a: AgentDoc, r: Resident): string | null {
    const k = state.know[a.id]?.[r.id];
    if (!k || k.t < TRUST.intro) return `serve fiducia ${TRUST.intro}`;
    if (now() - k.intro < 12 * H) return `riprova ${waitText(12 * H - now() + k.intro)}`;
    if (!strangers(a, r).length) return "conosci già tutti i suoi amici";
    return unreachable(r);
  }
  function intro(a: AgentDoc, r: Resident): R {
    const no = introWhy(a, r);
    if (no) return { ok: false, error: no };
    const x = pick(strangers(a, r));
    knows(a)[r.id]!.intro = now();
    addTrust(a, r.id, -3);
    meet(a, x.id, 14);
    game.bump(a, "cr:intro");
    game.touch("agent", a.id);
    return { ok: true, note: `${r.name} ti presenta ${x.name}: ${tradeOf(x).label}, ${townOf(x).city}`, data: { person: person(a, r), met: x.id } };
  }
  function handWhy(a: AgentDoc, r: Resident): { why: string | null; until: number | null } {
    const k = state.know[a.id]?.[r.id];
    const kind = tradeOf(r).hand;
    if (!k || k.t < TRUST.hand) return { why: `serve fiducia ${TRUST.hand}`, until: null };
    if (now() - k.hand < HAND_H * H) return { why: `riprova ${waitText(HAND_H * H - now() + k.hand)}`, until: k.hand + HAND_H * H };
    const other = state.handAt[a.id]?.[kind] ?? 0;
    if (now() - other < 6 * H) return { why: `un favore così l'hai appena avuto: riprova ${waitText(6 * H - now() + other)}`, until: other + 6 * H };
    if (kind === "chiavi" && !jobOf(r)) return { why: "adesso non lavora da nessuna parte", until: null };
    if (kind === "occhio" && a.heat < 1) return { why: "nessuno ti sta cercando", until: null };
    return { why: unreachable(r), until: null };
  }
  function hand(a: AgentDoc, r: Resident): R {
    const w = handWhy(a, r);
    if (w.why) return { ok: false, error: w.why };
    const kind = tradeOf(r).hand;
    const k = knows(a)[r.id]!;
    const big = k.t >= 80;
    k.hand = now();
    (state.handAt[a.id] ??= {})[kind] = now();
    addTrust(a, r.id, -HAND_TRUST);
    let what: string;
    switch (kind) {
      case "linea":
        state.line[a.id] = now() + LINE_H * H;
        what = "per due ore i trace contro di te corrono più piano";
        break;
      case "chiavi": {
        const n = game.nodes.get(jobOf(r)!)!;
        badge(a, n, 24);
        what = `per un giorno a ${n.org} entri da operatore`;
        break;
      }
      case "occhio": {
        const d = Math.min(a.heat, big ? 30 : 20);
        a.heat -= d;
        what = `calore −${Math.round(d)}`;
        break;
      }
      case "stampa":
        game.addFame(a, big ? 10 : 6);
        say("vita", r, townOf(r).city, `racconta in giro le imprese di ${a.handle}`);
        what = `fama +${big ? 10 : 6}`;
        break;
      case "voce": what = secret(a); break;
      case "merce": what = gift(a, big ? 2 : 1); break;
    }
    game.bump(a, "cr:hand");
    game.touch("agent", a.id);
    game.dirty.add(a.id);
    dirty = true;
    return { ok: true, note: cap(what), data: { says: pick(HAND_SAY[kind]!), person: person(a, r) } };
  }

  // ---------------------------------------------------------------- viste
  /** Quello che un'indagine ha insegnato di una persona: lo riempie server/agency.ts. */
  const signs: { of: ((a: AgentDoc, pid: string) => string[]) | null } = { of: null };
  /** Il carattere si legge da come saluta, finché non lo si è capito. */
  const hello = (a: AgentDoc, r: Resident) => (state.know[a.id]?.[r.id]?.ok ? r.temper.label : HELLO[r.temper.id]![hash(`ag:${r.id}`) % HELLO[r.temper.id]!.length]!);
  function person(a: AgentDoc, r: Resident): PersonView {
    const t = townOf(r);
    const s = slotNow(r);
    const day = localDay(t.x, now());
    const k = state.know[a.id]?.[r.id];
    const tr = k?.t ?? 0;
    const st = state.stories.find((x) => !x.end && x.cast.includes(r.id) && visible(a, x));
    const open = tr >= TRUST.agenda || st?.tale === "spia";
    const j = jobOf(r);
    const until = k && now() - k.at < TALK_H * H ? k.at + TALK_H * H : null;
    const no = unreachable(r);
    const hw = handWhy(a, r);
    const hi = HELLO[r.temper.id]!;
    // il colpo in programma si vede solo a chi lo sa: negli altri casi l'agenda dice che resta in casa
    const plan = planOf(a, r);
    const slots = open ? agenda(r, day).map((x) => (x.act === "colpo" && !plan ? { ...x, act: "tv", place: null, nodeId: null } : x)) : null;
    return {
      id: r.id, name: k ? r.name : cap(tradeOf(r).label), handle: k || ACTS[s.act]?.on ? r.handle : null, age: r.age, trade: tradeOf(r).label, city: t.city, clock: clockLabel(t.x, now()), face: { id: r.id, sex: r.sex },
      trust: tr, met: Boolean(k), temper: k?.ok ? r.temper.label : null, act: s.act === "colpo" && !plan ? ACTS.irc!.label : actText(s), place: s.act === "colpo" && !plan ? null : s.place, with: s.with ?? null,
      works: k ? (j ? { nodeId: j, name: game.nodes.get(j)!.org } : null) : null,
      say: no ? "" : hi[hash(`he:${r.id}:${Math.floor(now() / H)}`) % hi.length]!,
      talk: { how: talkSet(a, r), why: no ?? (until ? `riprova ${waitText(until - now())}` : null), until },
      drink: drinkWhy(a, r), hand: { kind: tradeOf(r).hand, ...hw }, intro: introWhy(a, r),
      agenda: slots, hour: hourAt(t.x), signs: signs.of?.(a, r.id) ?? [],
      friends: k ? tiesNow(r.id).map((x) => ({ id: x.id, name: met(a, x.id) || tr >= TRUST.agenda ? residentById.get(x.id)!.name : "?", tie: TIE[x.tie], known: met(a, x.id) })) : [],
      likes: tr >= 15 ? r.hobbies.map((h) => ACTS[h]!.label) : [], about: k ? r.about : "",
      plan, story: st ? st.id : null, notes: k ? (state.over[r.id]?.notes ?? []).slice(0, 3).map((x) => x.text) : [],
    };
  }
  const counts = { at: 0, up: 0, on: 0, out: 0, jobs: 0, cities: [] as CrowdNow["cities"], online: [] as Resident[] };
  /** Il censimento: quanti sono svegli, in linea, per strada. Si rifà al massimo ogni venti secondi. */
  function census() {
    if (now() - counts.at < 20_000 && counts.at <= now()) return counts;
    const by = new Map<string, CrowdNow["cities"][number]>(TOWNS.map((t) => [t.city, { city: t.city, x: t.x, y: t.y, up: 0, on: 0, all: 0 }]));
    Object.assign(counts, { at: now(), up: 0, on: 0, out: 0, jobs: 0, online: [] });
    for (const r of RESIDENTS) {
      const s = slotNow(r);
      const c = by.get(townOf(r).city)!;
      c.all += 1;
      if (s.act === "dorme" || s.act === "cella") continue;
      c.up += 1;
      counts.up += 1;
      if (ACTS[s.act]?.on) (c.on += 1), (counts.on += 1), counts.online.push(r);
      if (ACTS[s.act]?.at === "fuori") counts.out += 1;
      if (s.act === "colpo") counts.jobs += 1;
    }
    counts.cities = [...by.values()];
    return counts;
  }
  /** Chi è in linea con chi: qualche filo da disegnare sulla mappa. */
  function calls() {
    const on = census().online;
    const out: CrowdNow["calls"] = [];
    for (const r of on) {
      const pal = tiesNow(r.id).find((t) => t.tie === "in linea" || t.tie === "coppia");
      const q = pal ? residentById.get(pal.id)! : null;
      const a = townOf(r);
      const b = q ? townOf(q) : TOWNS[hash(`cl:${r.id}:${Math.floor(now() / H)}`) % TOWNS.length]!;
      if (a.city !== b.city) out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      if (out.length >= 24) break;
    }
    return out;
  }
  function pulseView(a: AgentDoc) {
    const c = census();
    return { at: now(), up: c.up, on: c.on, all: RESIDENTS.length, out: c.out, jobs: c.jobs, cities: c.cities, calls: calls() };
  }
  function view(a: AgentDoc): CrowdNow {
    for (const s of state.stories) checkJob(s);
    const mine = Object.keys(knows(a));
    const friends = mine.map((id) => residentById.get(id)).filter((r): r is Resident => Boolean(r)).map((r) => streetRow(a, r)).sort((x, y) => y.trust - x.trust);
    return {
      ...pulseView(a), met: mine.length, moments: moments(a), gathers: gathers(a),
      stories: state.stories.filter((s) => visible(a, s)).map((s) => storyRow(a, s)).sort((x, y) => Number(Boolean(x.end)) - Number(Boolean(y.end)) || Number(y.opts.some((o) => !o.why)) - Number(x.opts.some((o) => !o.why))).slice(0, 10),
      past: state.past.slice(0, 8), home: townByName.has(game.homeCity(a)) ? game.homeCity(a) : nearestTown(a).city, friends, line: state.line[a.id] ?? 0,
    };
  }
  const nearestTown = (a: AgentDoc) => {
    const x = game.homeX(a);
    return [...TOWNS].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]!;
  };
  function street(a: AgentDoc, city: string): StreetView | null {
    const t = townByName.get(city);
    if (!t) return null;
    const h = hourAt(t.x);
    const here = RESIDENTS.filter((r) => townOf(r).city === city);
    // chi è partito non si vede; chi è arrivato da fuori sì
    const rows = [...RESIDENTS, ...LONERS].map((r) => ({ r, s: slotNow(r) })).filter(({ r, s }) => (s.act === "trasferta" ? s.place === city : s.act !== "viaggio" && townOf(r).city === city));
    const signs: Sign[] = t.nodes.filter((n) => game.nodes.has(n.id) && a.knownNodes.includes(n.id)).slice(0, 8).map((n) => ({ nodeId: n.id, label: n.org, kind: SIGN[n.kind] ?? "uff" }));
    return {
      city, clock: clockLabel(t.x, now()), hour: h, weather: skyNow(t),
      people: rows.filter((x) => x.s.act !== "dorme").map((x) => streetRow(a, x.r)).sort((x, y) => y.trust - x.trust),
      asleep: rows.filter((x) => x.s.act === "dorme").length, working: rows.filter((x) => ACTS[x.s.act]?.at === "lavoro").length, home: rows.filter((x) => ACTS[x.s.act]?.at === "casa").length, signs, all: here.length, shops: shopsOf(city).map((kind) => ({ kind, open: isOpen(kind, h) })),
    };
  }
  let guards = { world: -1, map: new Map<string, Resident>() };
  function guardOf(n: NodeDoc) {
    if (guards.world !== world) {
      guards = { world, map: new Map() };
      for (const r of RESIDENTS) if (["guardia", "custode"].includes(tradeOf(r).id) && jobOf(r)) guards.map.set(jobOf(r)!, r);
    }
    return guards.map.get(n.id) ?? null;
  }
  /** Chi fa la guardia a un sistema conta: di turno è un occhio in più, in pausa o a letto con la febbre è un occhio in meno. */
  function guardState(n: NodeDoc): { r: Resident; f: number; on: boolean; why: string } | null {
    const r = guardOf(n);
    if (!r) return null;
    const s = slotNow(r);
    if (s.act === "ronda") return { r, f: 0.95, on: true, why: "di turno: i trace corrono un po' di più" };
    if (s.act === "pranzo") return { r, f: 1.15, on: false, why: "in pausa: i trace corrono più piano" };
    if (["cella", "visita", "viaggio", "trasferta"].includes(s.act)) return { r, f: 1.12, on: false, why: "assente, e nessuno copre il turno: i trace corrono più piano" };
    return { r, f: 1, on: false, why: "fuori turno: c'è chi copre" };
  }
  function nodeCrowd(a: AgentDoc, n: NodeDoc): NodeCrowd {
    const here = RESIDENTS.filter((r) => slotNow(r).nodeId === n.id && slotNow(r).act !== "colpo").map((r) => streetRow(a, r));
    const g = guardState(n);
    return { here, guard: g ? { name: nameFor(a, g.r), on: g.on, why: g.why } : null };
  }

  // ---------------------------------------------------------------- agganci al resto del gioco
  const prevWatch = game.orgWatch;
  game.orgWatch = (n) => (prevWatch?.(n) ?? 1) * (game.clockForce ? 1 : (guardState(n as NodeDoc)?.f ?? 1));
  const prevTurf = game.turfTrace;
  game.turfTrace = (op, agent) => (prevTurf?.(op, agent) ?? 1) * ((state.line[agent.id] ?? 0) > now() ? LINE_TRACE : 1);
  /** Un privato che mette in bacheca un lavoro: un nome, un mestiere, una città, e un motivo. */
  game.crowdClient = (side) => {
    const r = pick(RESIDENTS);
    if (jailed(r) || (r.side !== "any" && r.side !== side)) return null;
    return { pid: r.id, name: `${r.name} (${tradeOf(r).label}, ${townOf(r).city})`, why: pick(side === "red" ? MOTIVES_RED : MOTIVES_BLUE) };
  };
  game.crowdDone = (agent, pid) => {
    const r = residentById.get(pid);
    if (!r) return;
    meet(agent, r.id, 12);
    game.bump(agent, "cr:client");
    game.mail(agent, r.name, "Lavoro fatto bene", `Non pensavo che qualcuno l'avrebbe preso. ${pick(["Ti devo un favore.", "Se passi da queste parti, chiedi di me.", "Il mio numero ce l'hai, adesso."])}`);
  };
  /** Chi è in linea su ReticoloNet in questo momento (server/irc.ts li fa entrare nei canali). */
  game.crowdOnline = () => [...RESIDENTS, ...LONERS].filter((r) => slotNow(r).act === "irc" && !(game.clockForce && hash(r.id) % 3)).map((r) => ({ id: r.id, handle: r.handle, name: r.name, side: r.side, city: townOf(r).city, clock: clockLabel(townOf(r).x, now()), trade: tradeOf(r).id, temper: r.temper.id, hour: hourAt(townOf(r).x), weather: weatherOf(townOf(r), localDay(townOf(r).x, now()), hourAt(townOf(r).x)), hobbies: r.hobbies, job: game.nodes.get(jobOf(r) ?? "")?.org ?? null }));
  /** Scrivere a qualcuno in privato conta come farci due parole. */
  game.crowdPm = (a, handle) => {
    const r = residentByHandle.get(handle.toLowerCase());
    if (!r) return null;
    const k = state.know[a.id]?.[r.id];
    if (!k) meet(a, r.id, 2);
    else if (now() - k.at >= TALK_H * H) (k.at = now()), addTrust(a, r.id, 2);
    game.dirty.add(a.id);
    return { name: r.name, trust: trust(a, r.id), first: !k };
  };
  game.crowdGossip = () => {
    const l = state.log.filter((x) => now() - x.at < 3 * H && x.tone !== "vita");
    if (!l.length) return null;
    const x = pick(l);
    return { who: x.who, city: x.near, text: x.text, tone: x.tone };
  };

  // ---------------------------------------------------------------- il battito
  function pulse() {
    const t0 = Math.max(state.at, now() - H);
    state.at = now();
    dirty = true;
    if (!game.on("npcActive")) return;
    for (const r of RESIDENTS) {
      const t = townOf(r);
      const o = state.over[r.id];
      if (o?.jail && o.jail <= now()) {
        delete o.jail;
        touch(r.id);
        say("vita", r, t.city, pick(BACK));
      }
      if (jailed(r)) continue;
      for (const day of [localDay(t.x, now()), localDay(t.x, t0)].filter((d, i, l) => l.indexOf(d) === i)) {
        const j = jobPlan(r, day);
        if (!j) continue;
        const at = atLocal(t.x, day, j.from + 0.5);
        if (at > t0 && at <= now()) runJob(r, day, j);
      }
    }
    for (const s of [...state.stories]) {
      checkJob(s);
      if (s.until > now() || s.job) continue;
      if (s.end) {
        state.stories.splice(state.stories.indexOf(s), 1);
        state.past = [{ title: taleById.get(s.tale)!.title, city: s.city, text: s.hist.at(-1)?.text ?? "", at: s.at, end: s.end }, ...state.past].slice(0, 24);
      } else advance(s);
    }
    const live = state.stories.filter((s) => !s.end).length;
    if (live < 9 || (live < STORIES_MAX && Math.random() < 0.03)) spawnStory();
    for (const a of game.agents.values()) if (!a.npc && game.online.has(a.id)) nudge(a);
    // pulizia: gli appuntamenti passati e i colpi vecchi non servono più
    const old = Math.floor(now() / DAY) - 2;
    if (state.extras.some((e) => e.day < old)) state.extras = state.extras.filter((e) => e.day >= old);
    state.parties = state.parties.filter((p) => p.day >= old);
    for (const m of [state.helped, state.told]) for (const k of Object.keys(m)) if (Number(k.split(":")[1]) < old) delete (m as Record<string, unknown>)[k];
    for (const [c, x] of Object.entries(state.sky)) if (x.until < now()) delete state.sky[c];
    for (const [c, u] of Object.entries(state.patrol)) if (u < now()) delete state.patrol[c];
    for (const [id, l] of Object.entries(state.tips)) state.tips[id] = l.filter((x) => x.day >= old);
  }
  /** Ogni tanto chi si fida di te si fa vivo da solo: un invito, un pensiero, un avvertimento. */
  function nudge(a: AgentDoc) {
    if (now() - (state.nudge[a.id] ?? 0) < 5 * H || Math.random() > 0.05) return;
    const pals = Object.entries(state.know[a.id] ?? {}).filter(([, k]) => k.t >= 40).map(([id]) => residentById.get(id)!).filter((r) => r && !unreachable(r));
    if (!pals.length) return;
    const r = pick(pals);
    const t = townOf(r);
    state.nudge[a.id] = now();
    const g = gathers(a).find((x) => x.city === t.city && x.live && !x.gone);
    if (g) return game.mail(a, r.name, "Ci vieni?", `A ${t.city} c'è gente: ${g.label.toLowerCase()}, ${g.place}.\nTi tengo un posto.`);
    const n = jobOf(r) ? game.nodes.get(jobOf(r)!) : null;
    if (n && Math.random() < 0.4) {
      const boss = guardState(n);
      return game.mail(a, r.name, "Una cosa dal lavoro", `Lavoro da ${n.org}, lo sai.\n${boss && !boss.on ? "Adesso chi dovrebbe guardare i monitor non li guarda." : "Oggi i controlli sono quelli di sempre."}\nIo non ti ho scritto.`);
    }
    if (Math.random() < 0.5) {
      const cr = 100 + Math.floor(Math.random() * 5) * 50;
      a.credits += cr;
      game.touch("agent", a.id);
      return game.mail(a, r.name, "Ti dovevo qualcosa", `Ho rimesso a posto i conti, e c'eri anche tu: ${fmtCr(cr)}.`);
    }
    game.mail(a, r.name, "Tutto bene?", pick(["È un po' che non ti sento. Qui le solite cose.", "Ho visto una luce accesa e ho pensato a te.", "Se passi, c'è del caffè.", "Volevo solo sapere se eri ancora fra i vivi."]));
  }
  game.onPulse.push(pulse);
  // un mondo appena nato ha già qualche storia cominciata
  if (!state.stories.length && !state.past.length && game.on("npcActive")) {
    for (let i = 0; i < 10; i += 1) spawnStory();
    for (const s of state.stories) (s.at -= Math.floor(Math.random() * 4 * H)), (s.until = Math.max(now() + 20 * 60_000, s.until - Math.floor(Math.random() * 4 * H)));
    state.log.forEach((x, i) => (x.at = now() - (state.log.length - i) * 9 * 60_000));
  }

  // ---------------------------------------------------------------- azioni
  function act(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "now");
    if (cmd === "now") return { ok: true, data: view(a) };
    if (cmd === "pulse") return { ok: true, data: pulseView(a) };
    if (cmd === "street") {
      const v = street(a, String(p.city ?? ""));
      return v ? { ok: true, data: v } : { ok: false, error: "città sconosciuta" };
    }
    if (cmd === "node") {
      const n = game.nodes.get(String(p.nodeId ?? ""));
      return n && a.knownNodes.includes(n.id) ? { ok: true, data: nodeCrowd(a, n) } : { ok: false, error: "nodo sconosciuto" };
    }
    if (cmd === "go") return go(a, String(p.id ?? ""));
    if (cmd === "story") return choose(a, String(p.id ?? ""), String(p.opt ?? ""));
    if (cmd === "dev" && dev()) return devAct(a, p);
    const r = residentById.get(String(p.id ?? ""));
    if (!r) return { ok: false, error: "non c'è nessuno con quel nome" };
    if (cmd === "who") return { ok: true, data: person(a, r) };
    if (cmd === "talk") return talk(a, r, String(p.how ?? "") as How);
    if (cmd === "drink") return drink(a, r);
    if (cmd === "intro") return intro(a, r);
    if (cmd === "hand") return hand(a, r);
    if (cmd === "plan") {
      const x = planAct(a, r, String(p.how ?? ""));
      return x.ok ? { ...x, data: { person: person(a, r) } } : x;
    }
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (typeof p.trust === "number") meet(a, String(p.id), 1), (knows(a)[String(p.id)]!.t = p.trust), (dirty = true);
    if (typeof p.tale === "string") {
      const s = begin(taleById.get(p.tale)!, String(p.city ?? game.homeCity(a)));
      if (s) s.fans.push(a.id);
      return { ok: Boolean(s), data: s };
    }
    if (typeof p.step === "string") enter(story(String(p.id))!, p.step);
    // una sera in cui questi residenti sono tutti in linea: quanti lo siano davvero dipende dal giorno
    if (p.irc) for (const r of RESIDENTS.filter((x) => hash(x.id) % 3 === 0).slice(0, 24)) state.extras.push({ pid: r.id, day: localDay(townOf(r).x, now()), from: 18, to: 22, act: "irc", place: null }), touch(r.id);
    if (p.irc) game.ircFolk?.();
    if (typeof p.jail === "string") arrest(residentById.get(p.jail)!, 10, "prova");
    if (p.jobs) return { ok: true, data: RESIDENTS.map((r) => ({ id: r.id, j: jobPlan(r, localDay(townOf(r).x, now())) })).filter((x) => x.j).map((x) => ({ id: x.id, from: x.j!.from, node: x.j!.node.id })) };
    if (typeof p.run === "string") {
      const r = residentById.get(p.run)!;
      const day = localDay(townOf(r).x, now());
      runJob(r, day, { node: game.nodes.get(String(p.node))! });
    }
    if (p.pulse) pulse();
    if (p.board) {
      // la bacheca di un mondo appena nato è più vecchia della gente: qui si rifà
      for (const m of game.missions.values()) if (m.status === "open" && !m.postedBy && !m.ownerId) (m.status = "expired"), game.touch("mission", m.id);
      game.fillBoard();
    }
    if (p.reset) (state.know[a.id] = {}), (state.went = {}), (state.handAt = {});
    return { ok: true, data: { stories: state.stories, over: state.over, log: state.log.slice(-10), line: state.line } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "crowd" ? act(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      for (const m of [state.know, state.went, state.line, state.handAt, state.tips, state.nudge]) for (const id of Object.keys(m)) if (!game.agents.has(id)) delete (m as Record<string, unknown>)[id];
      game.store.put("crowd", "state", state);
      dirty = false;
    },
    /** Quello che serve alle stanze dei mestieri (server/places.ts). */
    api: {
      row: streetRow, hourAt, plan: (r: Resident) => jobPlan(r, localDay(townOf(r).x, now())), unreachable, clock: (t: Town) => clockLabel(t.x, now()), meet, addTrust, met, trust, say, note, townOf, tradeOf, jobOf, jailed, slotNow, tiesNow, gift, near, extra, tonight, skyNow, airNow, agenda, street, hello,
      secret: (a: AgentDoc) => ((dirty = true), secret(a)),
      free(r: Resident) {
        delete over(r.id).jail;
        note(r.id, "a casa prima del previsto");
        touch(r.id);
      },
      sky(city: string, w: Weather, until: number) {
        state.sky[city] = { w, until };
        dirty = true;
      },
      /** I tre della rivista cambiano città, o partono. */
      loners(city: string, road: string | null) {
        for (const r of LONERS) { over(r.id).city = city; if (road) wheels.set(r.id, road); else wheels.delete(r.id); touch(r.id); }
      },
      gossip: () => game.crowdGossip?.() ?? null,
      patrol(city: string, until: number) {
        state.patrol[city] = until;
        dirty = true;
      },
      line(a: AgentDoc, ms: number) {
        state.line[a.id] = Math.max(state.line[a.id] ?? 0, now() + ms);
        dirty = true;
      },
      /** un badge da operatore, per qualche ora */
      badge: (a: AgentDoc, n: NodeDoc, hours: number) => ((dirty = true), badge(a, n, hours)),
      /** hai capito che carattere ha */
      learned(a: AgentDoc, pid: string) { const k = state.know[a.id]?.[pid]; if (!k || k.ok) return false; k.ok = true; return (dirty = true); },
      tempered: (a: AgentDoc, pid: string) => Boolean(state.know[a.id]?.[pid]?.ok),
      jail: (r: Resident, hours: number, why: string) => ((dirty = true), arrest(r, hours, why)),
      hired: (r: Resident) => Boolean(state.over[r.id] && "job" in state.over[r.id]! && state.over[r.id]!.job && state.over[r.id]!.job !== r.job),
    },
    signs,
    /** Per le prove e la simulazione. */
    state,
    regionOf: (city: string) => regionAt(townByName.get(city)!.x, townByName.get(city)!.y),
  };
}
