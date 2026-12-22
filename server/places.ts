// Dentro i sistemi (testi in server/place-text.ts e server/doc-text.ts, tipi in shared/places.ts).
// - La stanza del mestiere: un quadro di righe con persone vere, una delle quali non torna, e le leve del posto.
// - I documenti: ogni file si apre e si legge; dentro, a volte, c'è un filo da tirare.
// - Le giornate: un sistema su tre oggi non è come al solito (calendario, tempo, umore, compleanni), e ogni tanto da
//   qualche parte succede qualcosa. Quello che succede cambia quanto guardano.
import type { Game, AgentDoc, NodeDoc, OpDoc } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installZones } from "./zones.ts";
import type { installStocks } from "./stocks.ts";
import type { installOrgs } from "./orgs.ts";
import { RESIDENTS, TOWNS, atLocal, hash, localDay, localTime, roll, townByName, weekdayOf, type Resident } from "./crowd-gen.ts";
import { DEPTS, deptOf, type Dept, type Genre } from "./place-text.ts";
import { GENRE_NAME, LINES, MOODS, NOTES, genreOf, type Mood } from "./doc-text.ts";
import { CLEARANCE, ORG_KINDS } from "../shared/zones.ts";
import { WEATHER, type Weather } from "../shared/crowd.ts";
import { fmtCr, regionAt } from "../shared/rules.ts";
import { hoursOf, staffed } from "../shared/clock.ts";
import { DEPT_COUNT, MOOD_CHANCE, ODD_NEED, ODD_TRUST, oddPrize, type BoardRow, type DayRow, type DayView, type DeptId, type DocView, type LeverOpt, type LeverView, type OddView, type PlaceView } from "../shared/places.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Fact = { text: string; w: number; at: number; until: number };
type Odd = { day: number; st: "found" | "missed" | "done" };
type State = {
  facts: Record<string, Fact>;
  city: Record<string, { w: number; until: number }>; // città al buio, o con le volanti altrove
  region: Record<string, number>; // tutta la regione guarda il cielo fino a…
  odd: Record<string, Record<string, Odd>>;
  paid: Record<string, { day: number; c: number }>;
  finds: Record<string, string[]>;
  seen: Record<string, DeptId[]>;
};
type Deps = { orgs: ReturnType<typeof installOrgs>; zones: ReturnType<typeof installZones>; stocks: ReturnType<typeof installStocks>; crowd: ReturnType<typeof installCrowd> };

const now = () => Date.now();
const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const pickR = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const hourLabel = (h: number) => (h >= 24 ? "24:00" : `${pad(h)}:${pad((h % 1) * 60)}`);
/** Le leve che fanno sparire il calore hanno un'attesa in comune, dappertutto: se no basterebbe girare i tribunali. */
const HEAT = new Set(["hotel.stanza", "udienze.rinvia", "centrale.scheda"]);
const HEAT_CD = 3 * H;
/** Oltre le prime sei scoperte al giorno, le storie valgono meno. */
const ODD_FULL = 6;
const ON_AIR = [
  { id: "sveglia", label: "«Sveglia: state guardando la cosa sbagliata.»", sub: "in città ne parlano per giorni" },
  { id: "silenzio", label: "Quaranta secondi di silenzio, e una sedia vuota", sub: "nessuno capisce, tutti ricordano" },
  { id: "grazie", label: "«Grazie a chi fa il turno di notte.»", sub: "chi ti conosce in città ti vuole più bene" },
  { id: "maschera", label: "Una maschera che ride, e la voce accelerata", sub: "più fama, più calore" },
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = <T>(a: readonly T[], r: () => number) => {
  const l = [...a];
  for (let i = l.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [l[i], l[j]] = [l[j]!, l[i]!];
  }
  return l;
};

export function installPlaces(game: Game, { orgs, zones, stocks, crowd }: Deps) {
  const people = crowd.api;
  const blank = (): State => ({ facts: {}, city: {}, region: {}, odd: {}, paid: {}, finds: {}, seen: {} });
  const state: State = { ...blank(), ...(game.store.get<Partial<State>>("places", "state") ?? {}) };
  let dirty = false;
  // nei test veloci le giornate e i fatti spontanei sono spenti, per non spostare i tempi dei trace
  const auto = process.env.AETHER_FAST !== "1";
  const forced = new Map<string, string>(); // solo per le prove: la giornata di un nodo
  const dev = () => process.env.AETHER_DEV === "1";

  const isPlace = (n: NodeDoc) => ORG_KINDS.includes(n.kind) && Boolean(deptOf(n));
  const townX = (n: NodeDoc) => townByName.get(n.city ?? "") ?? null;
  const dayOf = (n: NodeDoc) => localDay(n.x, now());
  const hourOf = (n: NodeDoc) => (game.clockForce === "giorno" ? 11 : game.clockForce === "notte" ? 3 : localTime(n.x, now()));
  const adminName = (n: NodeDoc) => zones.staffOf(n)[0]?.name ?? "chi amministra";

  // i file del mestiere: due per sistema, sempre gli stessi, aggiunti anche ai mondi già cominciati
  for (const n of game.nodes.values()) {
    if (!isPlace(n) || n.hidden || n.files.some((f) => f.id.startsWith("pl"))) continue;
    const d = deptOf(n)!;
    const r = rng(hash(`fl:${n.id}`));
    for (const [i, f] of shuffle(d.files, r).slice(0, 2).entries())
      n.files.push({ id: `pl${i + 1}`, name: f[0], size: f[1], encryption: Math.min(f[2], 1 + game.tierOf(n)), value: f[3], preview: f[4], deleted: false, deletedAt: null, honeypot: null });
    game.touch("node", n.id);
  }

  // ---------------------------------------------------------------- le persone di un posto
  const nearby = new Map<string, Resident[]>();
  /** Chi può comparire sul quadro: chi vive in città, poi chi è di passaggio dalle città vicine. */
  function folk(n: NodeDoc): Resident[] {
    const l = nearby.get(n.id);
    if (l) return l;
    const out = [...RESIDENTS].sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y) || hash(a.id) - hash(b.id)).slice(0, 14);
    nearby.set(n.id, out);
    return out;
  }
  const others = new Map<string, NodeDoc[]>();
  function neighbours(n: NodeDoc): NodeDoc[] {
    const l = others.get(n.id);
    if (l) return l;
    const reg = regionAt(n.x, n.y);
    const out = [...game.nodes.values()].filter((x) => x.id !== n.id && orgs.isOrg(x) && isPlace(x) && regionAt(x.x, x.y) === reg).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y)).slice(0, 14);
    others.set(n.id, out);
    return out;
  }
  /** Riempie un modello: la stessa persona per tutta la riga, numeri e ore sempre nuovi. */
  function fill(text: string, n: NodeDoc, r: () => number, p: Resident, q: Resident, x: string) {
    return text
      .replaceAll("{p}", p.name).replaceAll("{q}", q.name).replaceAll("{x}", x)
      .replaceAll("{o}", n.org).replaceAll("{c}", n.city ?? "una città senza nome").replaceAll("{a}", adminName(n))
      .replace(/\{n\}/g, () => String(3 + Math.floor(r() * 37)))
      .replace(/\{h\}/g, () => `${pad(r() * 24)}:${pad(r() * 60)}`)
      .replace(/\{m\}/g, () => fmtCr(40 + Math.floor(r() * 186) * 10));
  }

  // ---------------------------------------------------------------- il quadro di oggi
  type Board = { rows: BoardRow[]; odd: number; why: string; pid: string };
  const boards = new Map<string, { day: number; b: Board }>();
  function board(n: NodeDoc): Board {
    const day = dayOf(n);
    const hit = boards.get(n.id);
    if (hit && hit.day === day) return hit.b;
    const d = deptOf(n)!;
    const r = rng(hash(`bd:${n.id}:${day}`));
    const who = shuffle(folk(n), r);
    const near = neighbours(n);
    const odd = d.o[Math.floor(r() * d.o.length)]!;
    const lines: { t: string; odd: boolean }[] = [...shuffle(d.n, r).slice(0, 4).map((t) => ({ t, odd: false })), { t: d.s[Math.floor(r() * d.s.length)]!, odd: false }, { t: odd[0], odd: true }];
    const mixed = shuffle(lines, r);
    let pid = "";
    const rows = mixed.map((l, i) => {
      const p = who[(i * 2) % who.length]!;
      const q = who[(i * 2 + 1) % who.length]!;
      if (l.odd) pid = p.id;
      return { i, text: fill(l.t, n, r, p, q, near[Math.floor(r() * Math.max(1, near.length))]?.org ?? "un fornitore"), pid: p.id };
    });
    const b = { rows, odd: mixed.findIndex((l) => l.odd), why: odd[1], pid };
    boards.set(n.id, { day, b });
    return b;
  }
  const oddOf = (a: AgentDoc, n: NodeDoc) => {
    const o = state.odd[a.id]?.[n.id];
    return o && o.day === dayOf(n) ? o : null;
  };
  const paidToday = (a: AgentDoc) => {
    const p = state.paid[a.id];
    return p && p.day === Math.floor(now() / DAY) ? p.c : 0;
  };
  const prizeFor = (a: AgentDoc, n: NodeDoc) => Math.round((oddPrize(game.tierOf(n)) * (paidToday(a) < ODD_FULL ? 1 : 0.35)) / 10) * 10;
  function oddView(a: AgentDoc, n: NodeDoc): OddView {
    const o = oddOf(a, n);
    const b = board(n);
    const prize = prizeFor(a, n);
    if (!o) return { state: "open", row: null, why: null, prize };
    return { state: o.st, row: b.odd, why: b.why, prize };
  }

  // ---------------------------------------------------------------- le giornate
  const birthday = (r: Resident, at: number) => {
    const d = new Date(at);
    return hash(`bd:${r.id}`) % 365 === Math.floor((Date.UTC(2001, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2001, 0, 1)) / DAY);
  };
  let crews = { at: 0, map: new Map<string, Resident[]>() };
  function crewOf(n: NodeDoc): Resident[] {
    if (now() - crews.at > 2 * MIN) {
      crews = { at: now(), map: new Map() };
      for (const r of RESIDENTS) {
        const j = people.jobOf(r);
        if (j && !people.jailed(r)) crews.map.set(j, [...(crews.map.get(j) ?? []), r]);
      }
    }
    return crews.map.get(n.id) ?? [];
  }
  type Today = { m: Mood; who: Resident | null } | null;
  const moodCache = new Map<string, { at: number; day: number; v: Today }>();
  /** La situazione di un sistema in un certo giorno. Quelle legate allo stato (umore, scioperi, tempo) valgono solo oggi. */
  function moodOf(n: NodeDoc, day = dayOf(n)): Today {
    const force = forced.get(n.id);
    if (force) return { m: MOODS.find((m) => m.id === force)!, who: crewOf(n)[0] ?? folk(n)[0]! };
    if (!auto || !isPlace(n) || n.hidden || n.inner) return null;
    const c = moodCache.get(n.id);
    if (c && c.day === day && now() - c.at < 5 * MIN) return c.v;
    const today = day === dayOf(n);
    const v = compute(n, day, today);
    if (today) moodCache.set(n.id, { at: now(), day, v });
    return v;
  }
  function compute(n: NodeDoc, day: number, today: boolean): Today {
    const ok = (m: Mood) => !m.kinds || m.kinds.includes(n.kind);
    const on = (m: Mood, p: number) => roll(`ms:${m.id}:${n.id}:${day}`) < p;
    const crew = crewOf(n);
    const week = weekdayOf(day);
    const free = ["ufficio", "negozio"].includes(hoursOf(n.kind)) && week === 0;
    const o = today ? orgs.org(n) : null;
    const t = townX(n);
    const sky = today && t ? people.skyNow(t) : null;
    const at = atLocal(n.x, day, 12);
    let who: Resident | null = null;
    for (const m of MOODS) {
      if (!m.need || !ok(m)) continue;
      const hit =
        m.need === "sciopero" ? today && Boolean(game.orgStrike?.(n))
        : m.need === "compleanno" ? !free && Boolean((who = crew.find((r) => birthday(r, at)) ?? null))
        : m.need === "nuovo" ? today && !free && Boolean((who = crew.find((r) => people.hired(r)) ?? null)) && on(m, 0.5)
        : m.need === "tagli" ? Boolean(o?.cuts)
        : m.need === "paura" ? (o?.fear ?? 0) >= 45
        : m.need === "crisi" ? Boolean(o?.crisisSince)
        : m.need === "morale" ? (o?.morale ?? 60) < 38 && on(m, 0.7)
        : m.need === "pioggia" ? (sky === "pioggia" || sky === "temporale") && on(m, 0.1)
        : m.need === "neve" ? sky === "neve" && on(m, 0.6)
        : m.need === "afa" ? sky === "afa" && on(m, 0.25)
        : m.need === "lunedi" ? week === 1 && on(m, 0.08)
        : m.need === "venerdi" ? week === 5 && on(m, 0.14)
        : false;
      if (hit) return { m, who };
    }
    if (roll(`md:${n.id}:${day}`) >= MOOD_CHANCE * 0.7) return null;
    const pool = MOODS.filter((m) => !m.need && ok(m) && !(free && m.h[0] >= 8 && m.h[1] <= 20));
    return pool.length ? { m: pool[hash(`mp:${n.id}:${day}`) % pool.length]!, who: null } : null;
  }
  const moodText = (t: NonNullable<Today>, s: string) => s.replace("{p}", t.who?.name ?? "qualcuno");
  const factOf = (n: NodeDoc) => {
    const f = state.facts[n.id];
    return f && f.until > now() ? f : null;
  };
  const moodOn = (n: NodeDoc) => {
    const t = moodOf(n);
    if (!t) return null;
    const h = hourOf(n);
    return forced.has(n.id) || (h >= t.m.h[0] && h < t.m.h[1]) ? t : null;
  };
  function dayViews(n: NodeDoc): DayView[] {
    const out: DayView[] = [];
    const f = factOf(n);
    if (f) out.push({ id: "fatto", label: "È appena successo", text: f.text, good: f.w > 1, from: 0, to: 0, now: true, until: f.until });
    const t = moodOf(n);
    if (t) out.push({ id: t.m.id, label: moodText(t, t.m.label), text: moodText(t, t.m.text), good: t.m.good, from: t.m.h[0], to: t.m.h[1], now: Boolean(moodOn(n)), until: atLocal(n.x, dayOf(n), t.m.h[1]) });
    return out;
  }
  const cityW = (n: NodeDoc) => {
    const c = state.city[n.city ?? ""];
    return c && c.until > now() ? c.w : 1;
  };
  const skyWatch = (n: NodeDoc) => ((state.region[regionAt(n.x, n.y)] ?? 0) > now() ? 1.2 : 1);

  const prevWatch = game.orgWatch;
  game.orgWatch = (n) => {
    const x = n as NodeDoc;
    return (prevWatch?.(n) ?? 1) * (factOf(x)?.w ?? 1) * (moodOn(x)?.m.w ?? 1) * cityW(x) * skyWatch(x);
  };
  const prevSpeed = game.twistSpeed;
  game.twistSpeed = (op, modem) => (prevSpeed?.(op, modem) ?? 1) * (moodOn(game.nodes.get(op.chain.at(-1)!)!)?.m.speed ?? 1);
  const prevMarks = game.nodeMarks;
  game.nodeMarks = (n) => {
    const m = prevMarks?.(n) ?? {};
    const x = n as NodeDoc;
    if (!isPlace(x)) return m;
    const f = factOf(x);
    const t = f ? null : moodOn(x);
    return { ...m, dark: m.dark || cityW(x) >= 1.3, day: f ? (f.w > 1 ? "+" : "-") : t ? (t.m.good ? "+" : "-") : null };
  };
  const prevConnect = game.onConnect;
  game.onConnect = (op, agent, target) => {
    prevConnect?.(op, agent, target);
    if (agent.npc || !isPlace(target)) return;
    const t = moodOn(target);
    const f = factOf(target);
    if (t?.m.lv && op.clearance < t.m.lv) op.clearance = t.m.lv;
    if (t?.m.proxy) op.bypass.proxy = true;
    if (t?.m.firewall) op.bypass.firewall = true;
    if (f) game.out.toast(agent.id, `${target.org}: ${f.text}.`, f.w > 1 ? "ok" : "warn");
    else if (t) game.out.toast(agent.id, `${moodText(t, t.m.label)}: ${moodText(t, t.m.text)}.`, t.m.good ? "ok" : "warn");
    if (t?.m.good || (f && f.w > 1)) game.bump(agent, "pl:day");
  };
  const prevExtra = game.opExtra;
  game.opExtra = (op, me, target) => ({ ...(prevExtra?.(op, me, target) ?? {}), dept: isPlace(target) ? deptOf(target)!.id : null });

  /** Succede qualcosa da qualche parte: lo sanno tutti, e per un po' cambia quanto guardano. */
  function happen(n: NodeDoc, text: string, w: number, min: number) {
    state.facts[n.id] = { text, w, at: now(), until: now() + min * MIN };
    if (n.city && !n.inner) people.say("posto", null, n.city, `${text}.`, n.org);
    for (const a of game.online) if (game.agents.get(a)?.knownNodes.includes(n.id)) game.dirty.add(a);
    dirty = true;
  }
  game.onPulse.push(() => {
    const t = now();
    for (const [id, f] of Object.entries(state.facts)) if (f.until < t) delete state.facts[id];
    for (const [c, x] of Object.entries(state.city)) if (x.until < t) delete state.city[c];
    for (const [c, u] of Object.entries(state.region)) if (u < t) delete state.region[c];
    const old = Math.floor(t / DAY) - 2;
    for (const l of Object.values(state.odd)) for (const [id, o] of Object.entries(l)) if (o.day < old) delete l[id];
    dirty = true;
    if (!auto || !game.on("npcActive") || Math.random() > 0.075) return;
    // più spesso dove a quest'ora c'è gente
    const pool = [...game.nodes.values()].filter((n) => isPlace(n) && !n.hidden && !n.inner && n.city && !factOf(n) && (staffed(n.kind, n.x, t) || Math.random() < 0.15));
    if (!pool.length) return;
    const n = pickR(pool);
    const [text, w] = pickR(deptOf(n)!.f);
    happen(n, text, w, 30 + Math.floor(Math.random() * 45));
  });

  // ---------------------------------------------------------------- le leve
  const lkey = (d: Dept, id: string, n: NodeDoc) => `pl:${d.id}.${id}:${n.id}`;
  const inside = () => RESIDENTS.filter((r) => people.jailed(r));
  const seeded = (n: NodeDoc, tag: string) => rng(hash(`${tag}:${n.id}:${dayOf(n)}`));
  function optsFor(a: AgentDoc, n: NodeDoc, d: Dept, l: Dept["l"][number]): LeverOpt[] {
    const person = (r: Resident): LeverOpt => ({ id: r.id, label: r.name, sub: `${people.tradeOf(r).label} · ${people.townOf(r).city}` });
    if (l[4] === "chi") return folk(n).filter((r) => !people.jailed(r)).sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id)).slice(0, 6).map(person);
    if (l[4] === "cella") return inside().sort((x, y) => people.trust(a, y.id) - people.trust(a, x.id) || Math.hypot(x.x - n.x, x.y - n.y) - Math.hypot(y.x - n.x, y.y - n.y)).slice(0, 6).map(person);
    const org = (x: NodeDoc, sub?: string): LeverOpt => ({ id: x.id, label: x.org, sub: sub ?? `${x.sub ?? ""} · ${x.city ?? ""}` });
    if (l[4] === "dove") {
      const near = neighbours(n);
      const known = near.filter((x) => a.knownNodes.includes(x.id));
      return [...known, ...near.filter((x) => !known.includes(x))].slice(0, 5).map((x) => org(x));
    }
    switch (`${d.id}.${l[0]}`) {
      case "casino.trucca": return [{ id: "rosso", label: "Rosso", sub: "come sempre" }, { id: "nero", label: "Nero", sub: "come mai" }];
      case "regia.interrompi": return ON_AIR;
      case "pompe.cielo": return (["sereno", "pioggia", "temporale", "nebbia", "neve"] as Weather[]).map((w) => ({ id: w, label: cap(WEATHER[w]), sub: `su ${n.city ?? "tutta la città"}, per un giorno` }));
      case "bozze.titolo": return neighbours(n).filter((x) => x.kind !== "shop").slice(0, 2).flatMap((x) => [{ ...org(x, "un elogio: la reputazione sale"), id: `${x.id}|su` }, { ...org(x, "una stroncatura: la reputazione scende"), id: `${x.id}|giu` }]);
      case "borsa.prezzo": return shuffle(stocks.listed(), seeded(n, "br")).slice(0, 2).flatMap((x) => [{ ...org(x, "in su"), id: `${x.id}|su` }, { ...org(x, "in giù"), id: `${x.id}|giu` }]);
      case "cassette.cassetta": { const r = seeded(n, "cs"); return [0, 1, 2].map((i) => ({ id: String(i), label: `Cassetta ${100 + Math.floor(r() * 800)}`, sub: ["la più vecchia", "la più pesante", "quella senza nome"][i]! })); }
      case "macchine.cavo": return [{ id: "0", label: "Il cavo rosso", sub: "teso, spolverato" }, { id: "1", label: "L'altro rosso", sub: "un giro di nastro" }, { id: "2", label: "Quello quasi rosso", sub: "sparisce nel muro" }];
      default: return [];
    }
  }
  function whyNot(a: AgentDoc, op: OpDoc, n: NodeDoc, d: Dept, l: Dept["l"][number]): string | null {
    const [id, , need, , pick, cost] = l;
    if (zones.level(op) < need) return `serve il livello ${CLEARANCE[need as 0 | 1 | 2 | 3]}`;
    const left = Math.max(a.cooldowns?.[lkey(d, id, n)] ?? 0, HEAT.has(`${d.id}.${id}`) ? (a.cooldowns?.["pl:heat"] ?? 0) : 0) - now();
    if (left > 0) return left > 90 * MIN ? `di nuovo fra ${Math.round(left / H)} h` : `di nuovo fra ${Math.ceil(left / MIN)} min`;
    if (cost && a.credits < cost) return `ti servono ${fmtCr(cost)}`;
    if (pick === "cella" && !inside().length) return "oggi non c'è dentro nessuno per cui valga la pena";
    if (HEAT.has(`${d.id}.${id}`) && a.heat < 1) return "non ti cerca nessuno";
    return null;
  }
  function levers(a: AgentDoc, op: OpDoc, n: NodeDoc, d: Dept): LeverView[] {
    return d.l.filter((l) => !l[1] || l[1] === a.faction).map((l) => ({ id: l[0], need: l[2], pick: l[4], cost: l[5], name: l[6], desc: l[7], blocked: whyNot(a, op, n, d, l), opts: optsFor(a, n, d, l) }));
  }
  const room = (a: AgentDoc, size: number) => a.storage.reduce((s, x) => s + x.size, 0) + size <= game.storageMax(a);
  const repute = (n: NodeDoc, d: number) => {
    const o = orgs.org(n);
    o.rep = Math.max(0, Math.min(100, o.rep + d));
  };
  const cash = (n: NodeDoc, d: number) => void (orgs.org(n).cash += d);
  /** Una mossa che lascia una traccia (e può far partire il monitor). */
  function noise(a: AgentDoc, op: OpDoc, n: NodeDoc, line: string) {
    if (op.access === "client") return;
    game.noisy(op, a, n);
    game.log(n, line, { opId: op.id, actorId: a.id, fromIp: game.prevIp(op, a) });
    op.touched = true;
  }
  const cool = (a: AgentDoc, d: number) => {
    const x = Math.min(d, Math.ceil(a.heat));
    a.heat = Math.max(0, a.heat - d);
    return x;
  };

  /** Che cosa succede davvero tirando una leva: torna quello che si legge, o un errore. */
  function effect(a: AgentDoc, op: OpDoc, n: NodeDoc, key: string, arg: string): { note?: string; error?: string; bad?: boolean } {
    const tier = game.tierOf(n);
    const city = n.city ?? "";
    const who = RESIDENTS.find((r) => r.id === arg) ?? null;
    const [nid, dir] = arg.split("|");
    const other = game.nodes.get(nid ?? "") ?? null;
    const known = () => RESIDENTS.filter((r) => people.townOf(r).city === city && !people.jailed(r));
    const pay = (base: number, note: string) => {
      const c = base + tier * 120;
      a.credits += c;
      game.orgEvent?.(n, "difesa", a.handle);
      a.stats.defense += 1;
      game.meta.war.blue += 1;
      return { note: `${note}: ${fmtCr(c)}` };
    };
    const jam = (x: NodeDoc, text: string, w: number, min: number) => {
      game.reveal(a, x.id);
      happen(x, text, w, min);
    };
    switch (key) {
      case "casino.trucca": {
        if (Math.random() < 0.72) {
          const c = 320 + tier * 180 + Math.floor(Math.random() * 300);
          a.credits += c;
          cash(n, -c);
          return { note: `${arg === "nero" ? "Nero" : "Rosso"}. Il croupier ti guarda, tu guardi altrove: ${fmtCr(c)}` };
        }
        n.alertUntil = now() + 15 * MIN;
        return { bad: true, note: "la pallina esita, poi va dove vuole lei. Qualcuno al piano di sopra ha visto: sistema in allerta" };
      }
      case "casino.debito": cash(n, -400); people.addTrust(a, who!.id, 20); return { note: `${who!.name} non deve più niente a nessuno. Tranne che a te` };
      case "hotel.stanza": return { note: `una notte senza nome in fondo al corridoio: calore −${cool(a, 6)}` };
      case "hotel.bottiglia": people.addTrust(a, who!.id, 10); return { note: `${who!.name} legge il biglietto due volte, e sorride` };
      case "bancone.trenta": jam(other!, "trenta pizze alla reception, e nessuno le ha ordinate", 1.3, 30); return { note: `da ${other!.org} stanno contando le pizze: per mezz'ora non guarderanno altro` };
      case "bancone.giro": {
        const l = known().filter((r) => people.slotNow(r).act !== "dorme").slice(0, 6);
        for (const r of l) people.met(a, r.id) ? people.addTrust(a, r.id, 5) : people.meet(a, r.id, 5);
        return { note: l.length ? `${l.length} bicchieri alzati verso di te` : "a quest'ora il locale è vuoto: hai bevuto con chi lava i piatti, ed è stata una bella serata" };
      }
      case "pegni.riscatta": people.addTrust(a, who!.id, 26); return { note: `${who!.name} trova il pacchetto davanti alla porta, e resta lì a guardarlo` };
      case "pegni.retro": return { note: people.gift(a, 2) };
      case "viaggi.biglietto": {
        const d = people.tonight(who!) + 1;
        people.extra(who!.id, { day: d, from: 8, to: 20, act: "viaggio", place: null } as never);
        people.addTrust(a, who!.id, 22);
        people.note(who!.id, "un biglietto arrivato da chissà chi");
        return { note: `domani ${who!.name} parte. In agenda c'è già scritto` };
      }
      case "viaggi.ritarda":
        repute(n, -4), game.addFame(a, 4), (a.heat = Math.min(100, a.heat + 4));
        orgs.news("sabotaggio", `${n.org}: tabellone impazzito, tutte le partenze in ritardo. Sul display, per un minuto, solo la scritta «BUON VIAGGIO».`, n);
        people.say("posto", null, city, "Il tabellone delle partenze segna solo destinazioni inventate. Qualcuno ha chiesto un biglietto lo stesso.", n.org);
        return { note: "tutto fermo, e un migliaio di persone col naso in su: fama +4" };
      case "viaggi.passaporti": case "celle.ronde": case "centrale.pattuglia":
        people.patrol(city, now() + 14 * H);
        return pay(260, `${city || "la città"} è presidiata fino a domani, e ti pagano le ore`);
      case "porto.devia": game.orgEvent?.(n, "furto", a.handle); return { note: `il container giusto, al molo sbagliato: ${people.gift(a, Math.min(2, 1 + Math.floor(tier / 2)))}` };
      case "porto.pesa": return pay(280, "quattro tonnellate in più del dichiarato, segnalate");
      case "negozio.more": people.addTrust(a, who!.id, 12); return { note: `${who!.name} era in ritardo da mesi. Non più` };
      case "negozio.sottobanco": return { note: people.gift(a, 1) };
      case "linea.rallenta": {
        cash(n, -500 - tier * 200);
        const moved = stocks.push(n, -0.06 - Math.random() * 0.04);
        return { note: moved ? `la linea va al passo, e il titolo di ${n.org} ha già cominciato a scendere` : "la linea va al passo, e al telefono si danno la colpa a vicenda" };
      }
      case "linea.pezzo": game.orgEvent?.(n, "furto", a.handle); return { note: `il centounesimo pezzo: ${people.gift(a, 2)}` };
      case "linea.regime": stocks.push(n, 0.04); cash(n, 400); return pay(300, "la linea canta di nuovo");
      case "codice.ramo": game.orgEvent?.(n, "furto", a.handle); return { note: `in mezzo a migliaia di righe, quella buona: ${people.gift(a, 2)}` };
      case "codice.riga": zones.badge(other!, a.id); game.reveal(a, other!.id); return { note: `${other!.org} aggiorna il programma stanotte: per un giorno lì entri da operatore` };
      case "codice.rileggi": return pay(320, "un errore vecchio di otto anni, chiuso");
      case "pratiche.liquida": cash(n, -500); people.addTrust(a, who!.id, 22); return { note: `domani ${who!.name} aprirà una busta, e si siederà` };
      case "pratiche.riservato": {
        if (!room(a, 3)) return { error: "archivio pieno" };
        const value = 5 + Math.min(4, tier + 1);
        a.storage.push({ key: `st_${hash(n.id + a.id).toString(16)}${now().toString(36)}`, name: `fascicolo_${100 + (hash(`fs:${n.id}:${dayOf(n)}`) % 900)}.doc`, nodeId: n.id, fileId: "fascicolo", size: 3, at: now(), rarity: value >= 7 ? 2 : 1, value });
        game.orgEvent?.(n, "furto", a.handle);
        return { note: "copiato nel tuo archivio: sulla copertina c'è solo il numero" };
      }
      case "torre.ascensori": happen(n, "ascensori fermi fra un piano e l'altro, e la sicurezza sulle scale", 1.35, 20); return { note: "quaranta persone chiuse fra un piano e l'altro. Hai venti minuti" };
      case "torre.ufficio": people.addTrust(a, who!.id, 14); return { note: `${who!.name} avrà una finestra. Dà sul parcheggio, ma è una finestra` };
      case "torre.badge": return pay(300, "dodici badge tagliati a metà con le forbici");
      case "celle.libera":
        people.free(who!), people.met(a, who!.id) ? people.addTrust(a, who!.id, 34) : people.meet(a, who!.id, 34);
        people.say("storia", who, people.townOf(who!).city, "esce con tre mesi d'anticipo. Dice che è stato un errore di stampa, e ride.");
        return { note: `${who!.name} stanotte dorme a casa, e sa chi ringraziare` };
      case "celle.pacco": people.met(a, who!.id) ? people.addTrust(a, who!.id, 16) : people.meet(a, who!.id, 16); return { note: `${who!.name} ha ricevuto i biscotti. Mancava la lima, e ha apprezzato` };
      case "udienze.rinvia": return { note: `rinviata a data da destinarsi: calore −${cool(a, 8)}` };
      case "udienze.anticipa": game.addFame(a, 3); return pay(300, "tre processi in cima al mucchio, e fama +3");
      case "centrale.altrove":
        state.city[city] = { w: Math.max(1.2, cityW(n)), until: now() + H };
        people.say("posto", null, city, "Tutte le volanti corrono verso la periferia. In periferia non succede niente.", n.org);
        return { note: `per un'ora, a ${city || "questa città"}, i trace vanno più piano` };
      case "centrale.scheda": return { note: `dietro lo schedario c'era già altra roba: calore −${cool(a, 14)}` };
      case "sportello.timbra": people.addTrust(a, who!.id, 18); a.ethics = Math.min(100, a.ethics + 1); return { note: `il timbro fa un bel rumore. ${who!.name} non ci sperava più` };
      case "sportello.multe":
        game.addFame(a, 4);
        for (const r of known()) if (people.met(a, r.id)) people.addTrust(a, r.id, 4);
        people.say("posto", null, city, "Le multe di oggi non esistono più. In coda qualcuno ha applaudito.", n.org);
        return { note: `una giornata senza multe a ${city || "tutta la città"}: fama +4` };
      case "sportello.ordine": return pay(240, "tre doppioni e un falso, fuori dall'archivio");
      case "aule.voto": people.addTrust(a, who!.id, 20); return { note: `la media di ${who!.name} adesso fa un'altra figura` };
      case "aule.lezione": a.xp += 60; return { note: "due ore, un registratore, e una cosa che non sapevi: esperienza +60" };
      case "aule.appello": return pay(240, "le facce tornano con i nomi");
      case "scaffali.proroga": people.addTrust(a, who!.id, 9); return { note: `${who!.name} può finire il capitolo` };
      case "scaffali.chiuso": { const k = people.near(a, townX(n) ?? TOWNS[0]!, 3); return k ? { note: `fra due elenchi del telefono: ${k} indirizzi che non conoscevi` } : { error: "conosci già tutto quello che c'è negli elenchi di questa città" }; }
      case "corsia.visita": {
        people.extra(who!.id, { day: people.tonight(who!) + 1, from: 10, to: 11, act: "visita", place: n.org } as never);
        people.addTrust(a, who!.id, 20);
        return { note: `${who!.name}: domani alle dieci, non fra sei mesi` };
      }
      case "corsia.cercapersone": happen(n, "suonano tutti i cercapersone insieme, e nessuno sa perché", 1.35, 20); return { note: "corrono tutti, in tutte le direzioni. Hai venti minuti" };
      case "corsia.cartelle": a.ethics = Math.min(100, a.ethics + 1); return pay(280, "un'allergia segnata dove serviva");
      case "ricette.ricetta": people.addTrust(a, who!.id, 15); a.ethics = Math.min(100, a.ethics + 1); return { note: `per ${who!.name} era già pagata. Chi sta al banco non ha detto da chi` };
      case "ricette.scorta": (a.buffs ??= {}).cpu = Math.max(a.buffs.cpu ?? 0, now() + 30 * MIN); return { note: "sa di metallo e di temporale: per mezz'ora la tua CPU corre una volta e mezza" };
      case "regia.interrompi": {
        const m = ON_AIR.find((x) => x.id === arg)!;
        const loud = arg === "maschera";
        game.addFame(a, loud ? 14 : 9);
        a.heat = Math.min(100, a.heat + (loud ? 12 : 6));
        if (arg === "grazie") for (const r of known()) if (people.met(a, r.id)) people.addTrust(a, r.id, 6);
        orgs.news("gente", `${n.org}, trasmissione interrotta per quaranta secondi. Sugli schermi: ${m.label.replace(/^«|»$/g, "")}`, n);
        people.say("posto", null, city, `Per quaranta secondi su tutti gli schermi della città: ${m.label}`, n.org);
        return { note: `quaranta secondi tuoi, su tutti gli schermi: fama +${loud ? 14 : 9}` };
      }
      case "regia.dedica":
        people.addTrust(a, who!.id, 14);
        people.say("posto", who, people.townOf(who!).city, "sente il proprio nome alla radio, e poi una canzone. Alza il volume.");
        return { note: `questa è per ${who!.name}. Tre minuti e quaranta` };
      case "regia.segnale": return pay(300, "la portante è firmata, e chi ci prova sente solo fruscio");
      case "bozze.titolo": {
        if (!other) return { error: "scegli un titolo" };
        const up = dir === "su";
        repute(other, up ? 7 : -7);
        stocks.push(other, up ? 0.05 : -0.05);
        orgs.news("economia", up ? `«${other.org}, il futuro abita qui»: prima pagina di ${n.org}.` : `«${other.org}, cosa non ci dicono»: prima pagina di ${n.org}.`, other);
        return { note: `domattina lo leggeranno tutti: la reputazione di ${other.org} ${up ? "sale" : "scende"}` };
      }
      case "bozze.trafiletto": game.addFame(a, 6); return { note: "dieci righe a pagina sette, e nessun nome: fama +6" };
      case "quadro.buio":
        state.city[city] = { w: 1.3, until: now() + 30 * MIN };
        game.orgEvent?.(n, "intrusione", a.handle);
        people.say("posto", null, city, "Va via la luce. Qualcuno, da una finestra, comincia a cantare.", n.org);
        return { note: `${city || "il quartiere"} è al buio per mezz'ora: lì i sistemi guardano molto meno` };
      case "quadro.bolletta": people.addTrust(a, who!.id, 13); return { note: `${who!.name} guarda la bolletta, la gira, la riguarda` };
      case "quadro.carico": return pay(320, "carichi in equilibrio, e nessuno se n'è accorto");
      case "pompe.cielo":
        if (!city) return { error: "da qui il cielo non si vede" };
        people.sky(city, arg as Weather, now() + DAY);
        people.say("posto", null, city, "Il cielo cambia di colpo, come se qualcuno avesse girato una manopola.", n.org);
        return { note: `guarda fuori, a ${city}: ${WEATHER[arg as Weather]}, fino a domani` };
      case "pompe.allaga": jam(other!, "un idrante aperto allaga l'ingresso, e sono tutti fuori con le scope", 1.3, 30); return { note: `davanti a ${other!.org} c'è un lago: per mezz'ora guarderanno in basso` };
      case "pompe.filtri": return pay(280, "analisi vere, con numeri veri");
      case "semafori.ingorgo": jam(other!, "un ingorgo davanti al portone: chi doveva dare il cambio è fermo in macchina", 1.25, 45); return { note: `da ${other!.org} aspettano il cambio di turno. Aspetteranno` };
      case "semafori.ondaverde": people.line(a, H); return { note: "tutti i verdi per te, tutti i rossi per loro: un'ora di trace più lenti" };
      case "semafori.soccorsi": a.ethics = Math.min(100, a.ethics + 1); repute(n, 2); return pay(280, "tre minuti guadagnati, e qualcuno stasera torna a casa");
      case "tabulati.ascolta": {
        const t = people.tiesNow(who!.id).map((x) => RESIDENTS.find((r) => r.id === x.id)).find((r) => r && !people.met(a, r.id));
        people.met(a, who!.id) || people.meet(a, who!.id, 4);
        if (!t) return { note: `${who!.name} chiama sempre gli stessi numeri, e li conosci già tutti` };
        people.meet(a, t.id, 14);
        return { note: `il numero che ${who!.name} fa più spesso è quello di ${t.name}. Adesso è anche in rubrica da te` };
      }
      case "tabulati.dirotta": people.line(a, H); return { note: "la tua linea passa da tre città in più: per un'ora i trace corrono più piano" };
      case "tabulati.rintraccia": return { note: cap(people.secret(a)) };
      case "cassette.cassetta": {
        game.orgEvent?.(n, "furto", a.handle);
        const x = Math.random();
        if (x < 0.34) return { note: `dentro, avvolto in un giornale vecchio: ${people.gift(a, 3)}` };
        if (x < 0.64) { const c = 700 + tier * 350; a.credits += c; return { note: `contanti, in mazzette da poco: ${fmtCr(c)}` }; }
        if (x < 0.82) return { note: `una lettera, e in fondo alla lettera: ${people.secret(a)}` };
        return { note: pickR(["una ciocca di capelli e una fotografia. Hai richiuso piano", "vuota. Qualcuno è arrivato prima di te, e ha lasciato un biglietto: «scusa»", "un panino. Fresco, tra l'altro"]) };
      }
      case "cassette.fido": cash(n, -600); people.addTrust(a, who!.id, 21); return { note: `a ${who!.name} hanno detto di sì, e non sanno spiegare perché` };
      case "cassette.riscontro": return pay(340, "ogni chiave al suo gancio");
      case "borsa.prezzo": {
        if (!other || !stocks.push(other, dir === "su" ? 0.09 : -0.09)) return { error: "titolo non quotato" };
        return { note: `trenta secondi di numeri inventati, e ${other.org} ${dir === "su" ? "vola" : "precipita"} davvero` };
      }
      case "borsa.vigila": return pay(360, "tre ordini troppo fortunati, segnalati");
      case "radar.eco": {
        const reg = regionAt(n.x, n.y);
        state.region[reg] = now() + 20 * MIN;
        game.addFame(a, 8), (a.heat = Math.min(100, a.heat + 10));
        orgs.news("sabotaggio", `${n.org}: per venti minuti un oggetto non identificato sullo schermo. Era un puntino disegnato bene.`, n);
        people.say("posto", null, city, "Suona una sirena che nessuno aveva mai sentito. Dopo venti minuti smette, e nessuno spiega.", n.org);
        return { note: "tutta la regione guarda il cielo: per venti minuti i sistemi, qui, guardano meno. Fama +8" };
      }
      case "radar.verifica": return pay(360, "era una cicogna. Verificata");
      case "esperimenti.campione":
        if (Math.random() < 0.65) return game.orgEvent?.(n, "furto", a.handle), { note: `nella scatola del pranzo, fra due fette di pane: ${people.gift(a, 3)}` };
        n.alertUntil = now() + 20 * MIN;
        return { bad: true, note: "la scatola suona. Le scatole del pranzo non dovrebbero suonare: sistema in allerta" };
      case "esperimenti.parametro": {
        const x = Math.random();
        if (x < 0.3) { stocks.push(n, 0.08), repute(n, 5), (a.xp += 40); orgs.news("economia", `${n.org} annuncia una scoperta. Alla domanda su come ci siano arrivati, un lungo silenzio.`, n); return { note: "una virgola fuori posto, ed è una scoperta: il merito se lo prendono loro, l'esperienza tu (+40)" }; }
        if (x < 0.7) { happen(n, "un esperimento esce dal vetro, e tutti escono dall'edificio", 1.4, 25); return { note: "evacuazione. Ordinata, quasi elegante: hai venticinque minuti" }; }
        people.say("posto", null, city, "Per qualche minuto tutti i cani della città guardano dalla stessa parte.", n.org);
        return { note: "non succede niente. Poi, molto lontano, abbaia un cane, e un altro, e un altro" };
      }
      case "esperimenti.sospendi": a.ethics = Math.min(100, a.ethics + 1); return pay(340, "prova sospesa, volontari a casa");
      case "macchine.cavo":
        if (Number(arg) === Math.floor(Math.random() * 3)) return (op.frozenUntil = now() + 25_000), { note: "era quello giusto: il monitor si spegne, e il trace resta fermo per 25 secondi" };
        n.alertUntil = now() + 10 * MIN;
        return { bad: true, note: "si spegne la luce del bagno, e qualcuno viene a vedere perché: sistema in allerta" };
      case "macchine.copia": return pay(320, "la copia della copia parte al primo colpo");
      default: return { error: "leva sconosciuta" };
    }
  }
  function pull(a: AgentDoc, op: OpDoc, n: NodeDoc, d: Dept, id: string, arg: string): R {
    const l = d.l.find((x) => x[0] === id && (!x[1] || x[1] === a.faction));
    if (!l) return { ok: false, error: "leva sconosciuta" };
    const why = whyNot(a, op, n, d, l);
    if (why) return { ok: false, error: why };
    if (l[4] && !optsFor(a, n, d, l).some((o) => o.id === arg)) return { ok: false, error: "scegli prima su chi, o su cosa" };
    // chi non ti conosce ancora, dopo, ti conosce
    if (l[4] === "chi" && !people.met(a, arg)) people.meet(a, arg, 1);
    const key = `${d.id}.${id}`;
    const r = effect(a, op, n, key, arg);
    if (r.error) return { ok: false, error: r.error };
    a.credits -= l[5];
    const cds = (a.cooldowns ??= {});
    cds[lkey(d, id, n)] = now() + l[3] * MIN;
    if (HEAT.has(key)) cds["pl:heat"] = now() + HEAT_CD;
    noise(a, op, n, `PANEL ${d.id}.${id} from {FROM}`);
    game.bump(a, "pl:lever");
    game.deed(a, "pl:lever", n);
    game.deed(a, `pl:${key}`, n);
    changed(a, n);
    return { ok: true, note: r.note!, data: { place: view(a, op, n), bad: Boolean(r.bad) } };
  }
  function changed(a: AgentDoc, n: NodeDoc) {
    game.touch("agent", a.id);
    game.touch("node", n.id);
    game.dirty.add(a.id);
    dirty = true;
  }

  // ---------------------------------------------------------------- quello che non torna
  function point(a: AgentDoc, op: OpDoc, n: NodeDoc, row: number): R {
    if (zones.level(op) < ODD_NEED) return { ok: false, error: `serve il livello ${CLEARANCE[ODD_NEED]}` };
    if (oddOf(a, n)) return { ok: false, error: "qui, per oggi, hai già guardato" };
    const b = board(n);
    if (!b.rows[row]) return { ok: false, error: "scegli una riga" };
    const good = row === b.odd;
    (state.odd[a.id] ??= {})[n.id] = { day: dayOf(n), st: good ? "found" : "missed" };
    if (good) {
      game.bump(a, "pl:odd");
      game.deed(a, "pl:odd", n);
    } else if (a.faction === "red") noise(a, op, n, "QUERY repeated on board from {FROM}");
    changed(a, n);
    return { ok: true, note: good ? `ecco cosa non torna: ${b.why}` : "no: quella riga aveva una spiegazione. Quella giusta, ormai, l'hanno sistemata", data: { place: view(a, op, n), good } };
  }
  function settle(a: AgentDoc, op: OpDoc, n: NodeDoc, way: string): R {
    const o = oddOf(a, n);
    if (o?.st !== "found") return { ok: false, error: "non c'è niente da decidere" };
    const b = board(n);
    const r = RESIDENTS.find((x) => x.id === b.pid)!;
    let note: string;
    if (way === "taci") {
      people.met(a, r.id) ? people.addTrust(a, r.id, ODD_TRUST) : people.meet(a, r.id, ODD_TRUST);
      note = `${r.name} sa che sai, e sa che non hai detto niente`;
    } else if ((way === "vendi" && a.faction === "red") || (way === "segnala" && a.faction === "blue")) {
      const c = prizeFor(a, n);
      a.credits += c;
      const day = Math.floor(now() / DAY);
      state.paid[a.id] = { day, c: paidToday(a) + 1 };
      if (way === "vendi") (a.heat = Math.min(100, a.heat + 2)), (a.ethics = Math.max(-100, a.ethics - 1));
      else game.addFame(a, 2), game.orgEvent?.(n, "difesa", a.handle), (a.stats.defense += 1);
      if (people.met(a, r.id)) people.addTrust(a, r.id, -12);
      if (n.city && !n.inner) people.say("storia", null, n.city, `Si viene a sapere che ${b.why}.`, n.org);
      note = way === "vendi" ? `la storia è venduta: ${fmtCr(c)}` : `segnalato: ${fmtCr(c)}`;
    } else return { ok: false, error: "scelta sconosciuta" };
    o.st = "done";
    changed(a, n);
    return { ok: true, note, data: { place: view(a, op, n) } };
  }

  // ---------------------------------------------------------------- i documenti
  const week = () => Math.floor(now() / (7 * DAY));
  type Find = { line: string; label: string; done: string; act: (a: AgentDoc) => string };
  function findIn(n: NodeDoc, fileId: string, r: () => number): Find | null {
    if (r() > 0.3) return null;
    const near = neighbours(n);
    const x = near[Math.floor(r() * near.length)];
    const p = folk(n)[Math.floor(r() * folk(n).length)]!;
    const z = r();
    if (z < 0.34 && x) return { line: `C'è un indirizzo scritto a mano: ${x.org}, ${x.ip}.`, label: "Annota l'indirizzo", done: "Annotato", act: (a) => (game.reveal(a, x.id) ? `${x.org} è sulla tua mappa` : `${x.org} lo conoscevi già, ma adesso sai che qui lo conoscono`) };
    if (z < 0.6) return { line: `«Per qualunque cosa, chiedere di ${p.name}. Dite che siete del giro.»`, label: "Segnati il nome", done: "In rubrica", act: (a) => (people.met(a, p.id) ? people.addTrust(a, p.id, 6) : people.meet(a, p.id, 12), `${p.name} è in rubrica, e il giro garantisce per te`) };
    if (z < 0.74 && x) return { line: `Un codice d'ingresso per ${x.org}, valido ancora un giorno.`, label: "Tieni il codice", done: "In tasca", act: (a) => (zones.badge(x, a.id), game.reveal(a, x.id), `per un giorno da ${x.org} entri da operatore`) };
    if (z < 0.84) return { line: "Una data, un'ora e un nome, scritti piccoli. Stanotte qualcuno ci prova.", label: "Impara la pagina a memoria", done: "Lo sai a memoria", act: (a) => cap(people.secret(a)) };
    const c = 120 + Math.floor(r() * 30) * 10;
    return { line: `Un buono al portatore mai riscosso: ${fmtCr(c)}.`, label: "Riscuoti il buono", done: "Riscosso", act: (a) => ((a.credits += c), `il buono valeva ancora: ${fmtCr(c)}`) };
  }
  function docOf(a: AgentDoc, n: NodeDoc, f: NodeDoc["files"][number]) {
    const r = rng(hash(`dc:${n.id}:${f.id}:${week()}`));
    const d = deptOf(n);
    const own = d?.files.find((x) => x[0] === f.name);
    const g: Genre = own?.[5] ?? genreOf(f.name);
    const who = shuffle(folk(n), r);
    const near = neighbours(n);
    const say = (t: string, i: number) => fill(t, n, r, who[(i * 2) % who.length]!, who[(i * 2 + 1) % who.length]!, near[Math.floor(r() * Math.max(1, near.length))]?.org ?? "un fornitore");
    const pool = shuffle(LINES[g], r).slice(0, 4);
    const local = d && (own || g === "elenco" || g === "scheda" || g === "tecnico") ? shuffle(d.n, r).slice(0, 2) : [];
    const lines = [f.preview, ...shuffle([...pool, ...local], r).map((t, i) => say(t, i))];
    // chi legge con attenzione riconosce un file messo lì apposta
    if (f.honeypot) lines.splice(3, 0, pickR(["Le date sono tutte giuste, le firme tutte uguali.", "Non c'è un errore di battitura. In sei pagine, nemmeno uno.", "Sembra scritto per essere letto da qualcuno."]));
    const find = f.honeypot || n.kind === "gateway" ? null : findIn(n, f.id, r);
    if (find) lines.push(find.line);
    else if (near.length && r() < 0.3) {
      // un'anticipazione vera: quello che il calendario ha già deciso per domani da qualcun altro
      const x = near.find((y) => compute(y, dayOf(y) + 1, false));
      const t = x && auto ? compute(x, dayOf(x) + 1, false) : null;
      if (x && t) lines.push(`Appunto: domani, da ${x.org}, «${moodText(t, t.m.label)}».`);
    }
    const day = new Date(now() - Math.floor(r() * 40) * DAY);
    return { g, lines, note: r() < 0.55 ? say(NOTES[Math.floor(r() * NOTES.length)]!, 3) : null, date: `${pad(day.getUTCDate())}/${pad(day.getUTCMonth() + 1)} ${pad(r() * 24)}:${pad(r() * 60)}`, find };
  }
  function fileFor(op: OpDoc, n: NodeDoc, id: string) {
    if (op.access !== "admin" && op.access !== "client") return { error: "serve l'accesso admin" };
    const f = n.files.find((x) => x.id === id && !x.deleted);
    if (!f || n.kind === "gateway" || n.kind === "relay") return { error: "questo non si può leggere" };
    if (f.encryption && !op.decrypted.has(f.id)) return { error: "è cifrato: prima decifralo" };
    if (f.loot || f.cache) return { error: "non è un documento: è un pacchetto" };
    return { f };
  }
  function read(a: AgentDoc, op: OpDoc, n: NodeDoc, id: string, take: boolean): R {
    const x = fileFor(op, n, id);
    if (!x.f) return { ok: false, error: x.error! };
    const d = docOf(a, n, x.f);
    const key = `${n.id}:${id}:${week()}`;
    const mine = (state.finds[a.id] ??= []);
    let note: string | undefined;
    if (take) {
      if (!d.find) return { ok: false, error: "qui non c'è niente da portare via" };
      if (mine.includes(`!${key}`)) return { ok: false, error: "già fatto" };
      note = d.find.act(a);
      mine.push(`!${key}`);
      game.bump(a, "pl:find");
      game.deed(a, "pl:find", n);
      changed(a, n);
    } else if (!mine.includes(key)) {
      mine.push(key);
      game.bump(a, "pl:read");
      game.deed(a, "pl:read", n);
      dirty = true;
    }
    if (mine.length > 600) mine.splice(0, mine.length - 600);
    const v: DocView = { title: x.f.name, kind: GENRE_NAME[d.g], date: d.date, lines: d.lines, note: d.note, find: d.find ? { label: mine.includes(`!${key}`) ? d.find.done : d.find.label, done: mine.includes(`!${key}`) } : null };
    return { ok: true, note, data: v };
  }

  // ---------------------------------------------------------------- viste e azioni
  function view(a: AgentDoc, op: OpDoc, n: NodeDoc): PlaceView {
    const d = deptOf(n)!;
    const open = zones.level(op) >= ODD_NEED;
    if (open && !(state.seen[a.id] ?? []).includes(d.id)) {
      state.seen[a.id] = [...(state.seen[a.id] ?? []), d.id];
      game.bump(a, "pl:dept");
      dirty = true;
    }
    const here = crewOf(n).filter((r) => people.slotNow(r).nodeId === n.id);
    return {
      dept: d.id, name: d.name, blurb: d.blurb, need: ODD_NEED, open,
      lit: game.clockForce ? game.clockForce === "giorno" : staffed(n.kind, n.x, now()), hour: Math.round(hourOf(n) * 10) / 10,
      rows: open ? board(n).rows : [], odd: open ? oddView(a, n) : null, levers: levers(a, op, n, d), day: dayViews(n),
      crew: here.slice(0, 5).map((r) => ({ seed: hash(r.id), sex: r.sex })),
    };
  }
  /** I sistemi che conosci e che oggi non sono come al solito: prima quelli in corso, poi quelli più tardi. */
  function days(a: AgentDoc): DayRow[] {
    const out: DayRow[] = [];
    for (const id of a.knownNodes) {
      const n = game.nodes.get(id);
      if (!n || !isPlace(n) || n.hidden) continue;
      for (const day of dayViews(n)) if (day.now || day.until > now()) out.push({ nodeId: n.id, org: n.org, city: n.city ?? "", day });
    }
    const rank = (x: DayRow) => (x.day.now ? 0 : 2) + (x.day.id === "fatto" ? 0 : 1) + (x.day.good ? 0 : 0.5);
    return out.sort((x, y) => rank(x) - rank(y) || x.day.until - y.day.until).slice(0, 24);
  }
  function act(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "days") return { ok: true, data: days(a) };
    if (cmd === "day") {
      const n = game.nodes.get(String(p.nodeId ?? ""));
      if (!n || !a.knownNodes.includes(n.id)) return { ok: false, error: "nodo sconosciuto" };
      return { ok: true, data: { dept: isPlace(n) ? { id: deptOf(n)!.id, name: deptOf(n)!.name } : null, day: isPlace(n) ? dayViews(n) : [] } };
    }
    if (cmd === "dev" && dev()) return devAct(a, p);
    const op = game.ops.get(a.id);
    const n = op ? game.nodes.get(op.chain.at(-1)!) : null;
    if (!op || !n) return { ok: false, error: "non sei collegato" };
    if (cmd === "read" || cmd === "find") return read(a, op, n, String(p.fileId ?? ""), cmd === "find");
    if (!isPlace(n)) return { ok: false, error: "qui non c'è niente da vedere" };
    if (cmd === "view") return { ok: true, data: view(a, op, n) };
    if (cmd === "odd") return point(a, op, n, Math.floor(Number(p.row ?? -1)));
    if (cmd === "way") return settle(a, op, n, String(p.way ?? ""));
    if (cmd === "pull") return pull(a, op, n, deptOf(n)!, String(p.id ?? ""), String(p.arg ?? ""));
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    const n = game.nodes.get(String(p.nodeId ?? ""));
    if (typeof p.mood === "string" && n) p.mood ? forced.set(n.id, p.mood) : forced.delete(n.id);
    if (typeof p.fact === "string" && n) happen(n, p.fact, Number(p.w ?? 1.3), 30);
    if (n && p.reveal) game.reveal(a, n.id), n.inner && ((a.buffs ??= {})[`pivot:${n.id}`] = now() + H);
    const op = game.ops.get(a.id);
    if (op && p.clean) {
      const at = game.nodes.get(op.chain.at(-1)!);
      if (at) at.logs = at.logs.filter((l) => l.opId !== op.id);
      op.touched = false;
      op.grave = false;
    }
    if (op && p.inside) (op.access = "admin"), (op.bypass = { ...op.bypass, proxy: true, firewall: true, monitor: true }), (op.trace.active = false);
    if (op && typeof p.level === "number") (op.access = "none"), (op.clearance = p.level);
    if (p.honey && n) n.files.find((f) => f.id === p.honey)!.honeypot = { ownerId: "prova" } as never;
    if (p.where) return { ok: true, data: DEPTS.map((d) => ({ dept: d.id, nodes: [...game.nodes.values()].filter((x) => isPlace(x) && !x.hidden && deptOf(x)!.id === d.id).map((x) => x.id) })) };
    if (p.reset) (state.odd[a.id] = {}), (state.finds[a.id] = []), (state.paid = {}), (a.cooldowns = Object.fromEntries(Object.entries(a.cooldowns ?? {}).filter(([k]) => !k.startsWith("pl:"))));
    game.dirty.add(a.id);
    return { ok: true, data: { board: n && isPlace(n) ? board(n) : null, facts: state.facts, city: state.city, region: state.region, crew: n ? crewOf(n).map((r) => r.id) : [], mood: n ? moodOf(n)?.m.id : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "place" ? act(a, p) : (prevAct?.(a, name, p) ?? null));

  if (DEPTS.length !== DEPT_COUNT) console.error(`AETHER · stanze dei mestieri: ${DEPTS.length} invece di ${DEPT_COUNT}`);
  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const m of [state.odd, state.paid, state.finds, state.seen]) for (const id of Object.keys(m)) if (!game.agents.has(id)) delete (m as Record<string, unknown>)[id];
      // delle letture vecchie non serve ricordarsi
      const w = week();
      for (const [id, l] of Object.entries(state.finds)) state.finds[id] = l.filter((k) => Number(k.split(":").at(-1)) >= w - 1);
      game.store.put("places", "state", state);
    },
    state,
    moodOf,
    compute,
    board,
  };
}
