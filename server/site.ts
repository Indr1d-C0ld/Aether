// Sul posto: si entra di persona nelle sedi delle aziende. Di giorno in mezzo alla gente, di notte fra chi fa la guardia. Chi
// ruba porta via un ricordo, chi collauda annota i difetti, chi monta di guardia cerca chi è entrato. Il tempo passa solo
// quando ti muovi: si può smettere a metà e riprendere domani. Piante in shared/site-plan.ts, regole in shared/site.ts.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import type { installBlock } from "./block.ts";
import type { installCrowd } from "./crowd.ts";
import type { installOrgs } from "./orgs.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import { RESIDENTS, residentById, townByName, type Resident } from "./crowd-gen.ts";
import { deptOf } from "./place-text.ts";
import { ASKS, FATES, GRABS, JUDGE, MAILS, MUTTERS, NEWS, RONDA_SAYS, SCOUTS, SITE_FLAWS, SITE_TEXT, TALKS, TIPS, TRASH, TRIALS, WATCHES, askById, flawById, type Fate, type Talk } from "./site-text.ts";
import { fmtCr } from "../shared/rules.ts";
import { staffed, statusLine } from "../shared/clock.ts";
import { ORG_KINDS } from "../shared/zones.ts";
import type { DeptId } from "../shared/places.ts";
import { GW, PLAN_NAME, SITES, at, buildLevel, hasPad, isDoor, objDef, xOf, yOf, type Level, type Obj } from "../shared/site-plan.ts";
import {
  BREATH, CARRY, DRESSES, DRESS_IDS, MAX_T, RONDA_T, RUNS_DAY, TOOLS, TOOL_IDS, beside, blankSite, canPass, camAngle, beamOn, exits, judgeCode, judgeSafe, levelOf, linger, litAt, los, newRun, noise, objName, parOf, pass, peek, raise, roomAt, route, seenFoes, tell, touching, useOf, walk,
  type ActRow, type Dress, type EndHow, type Foe, type Frame, type Mode, type PlaceRow, type Run, type RunView, type SiteBook, type SiteJob, type SiteOpt, type SitePulse, type SiteView, type Tip, type ToolId, type TrophyRow, type Way,
} from "../shared/site.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Loose = TrophyRow & { id: string; val: number; node: string };
type Job = SiteJob & { pid: string | null; ask: string | null };
type Me = {
  run: (Run & { org: string; city: string; job: string | null; loops: number }) | null; tools: Partial<Record<ToolId, number>>; dress: Dress[]; wear: Dress | null; tips: Record<string, Partial<Record<Tip, number>>>; scouted: Record<string, number>;
  day: { d: number; n: number; jobs: string[] }; last: Record<string, number>; took: Record<string, number>; job: Job | null; report: { org: string; node: string; pay: number; flaws: string[]; all: number; clean: boolean; pid: string | null } | null; rep: number;
  loose: Loose[]; shelf: TrophyRow[]; judge: { pid: string; node: string; org: string; pay: number } | null; book: SiteBook;
};
type State = { me: Record<string, Me>; vig: Record<string, { v: number; at: number }> };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const REST = 6 * H; // la stessa sede, due volte
const REFILL = 5 * DAY; // dopo quanto rimettono qualcosa nella teca
const today = () => Math.floor(now() / DAY);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
function r01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const of = <T>(a: readonly T[], s: string): T => a[Math.floor(r01(s) * a.length)]!;
const mixed = <T>(a: readonly T[], s: string): T[] => a.map((x, i) => ({ x, k: r01(`${s}:${i}`) })).sort((p, q) => p.k - q.k).map((p) => p.x);
const sgn = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
const opt = (id: string, label: string, sub: string, why: string | null = null, risk = 0): SiteOpt => ({ id, label, sub, why, risk });

export function installSite(game: Game, orgs: ReturnType<typeof installOrgs>, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>, travel: ReturnType<typeof installTravel>) {
  const people = crowd.api;
  const state: State = { me: {}, vig: {}, ...(game.store.get<Partial<State>>("site", "state") ?? {}) };
  let dirty = false;
  const luck = new Map<string, number>(); // nelle prove: il prossimo tiro di qualcuno
  const roll = (a: AgentDoc) => { const z = luck.get(a.id); luck.delete(a.id); return z ?? Math.random(); };
  const dev = () => process.env.AETHER_DEV === "1";
  const forced = new Map<string, boolean>(); // nelle prove: giorno o notte
  const blank = (): Me => ({ run: null, tools: {}, dress: [], wear: null, tips: {}, scouted: {}, day: { d: 0, n: 0, jobs: [] }, last: {}, took: {}, job: null, report: null, rep: 0, loose: [], shelf: [], judge: null, book: blankSite() });
  const meOf = (a: AgentDoc): Me => (state.me[a.id] ??= blank());
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n) game.bump(a, `st:${k}`, n); };

  // ---------------------------------------------------------------- quanto stanno all'erta, dopo quello che è successo
  const vigOf = (id: string) => { const v = state.vig[id]; return v ? Math.max(0, v.v - ((now() - v.at) / H) * 2) : 0; };
  const warn = (id: string, n: number) => { state.vig[id] = { v: clamp(vigOf(id) + n, 0, 100), at: now() }; dirty = true; };
  const secOf = (id: string) => { const v = vigOf(id); return v >= 60 ? 2 : v >= 25 ? 1 : 0; };
  const prevWatch = game.orgWatch;
  game.orgWatch = (n) => (prevWatch?.(n) ?? 1) * (1 + vigOf(n.id) / 400);

  // ---------------------------------------------------------------- le sedi di una città
  const innerOf = (n: NodeDoc) => (n as unknown as { inner?: string }).inner;
  /** Le sale sotto terra di ogni città: ci arriva chi le ha scoperte dal Reticolo, o chi è già uscito dal palazzo di sopra. */
  const below = new Map<string, string[]>();
  for (const n of game.nodes.values()) if (innerOf(n) && n.city) below.set(n.city, [...(below.get(n.city) ?? []), n.id]);
  const nodesOf = (a: AgentDoc, m: Me, city: string) =>
    [...townByName.get(city)!.nodes.map((n) => n.id), ...(below.get(city) ?? [])].map((id) => game.nodes.get(id)).filter((n): n is NodeDoc => {
      if (!n || n.hidden || !deptOf(n)) return false;
      const inner = innerOf(n);
      return inner ? a.knownNodes.includes(n.id) || (m.book.places[inner]?.best ?? 0) > 0 : ORG_KINDS.includes(n.kind);
    });
  const tierOf = (n: NodeDoc) => 1 + game.tierOf(n);
  const deptId = (n: NodeDoc) => deptOf(n)!.id as DeptId;
  const xCity = (city: string) => townByName.get(city)!.x;
  function dayAt(a: AgentDoc, n: NodeDoc): boolean {
    const f = forced.get(a.id);
    if (f !== undefined) return f;
    if (innerOf(n)) return false; // là sotto è sempre notte
    const h = people.hourAt(n.x);
    return staffed(n.kind, n.x, now()) && h >= 7 && h < 20;
  }
  const PUBLIC = new Set(["shop", "bank", "med", "gov", "edu", "news"]);
  const guardsOf = (city: string, node: string) => RESIDENTS.filter((r) => /guardia|custode/.test(people.tradeOf(r).id) && !people.jailed(r) && people.townOf(r).city === city).sort((p, q) => Number(people.jobOf(q) === node) - Number(people.jobOf(p) === node));
  const staffOf = (city: string, node: string) => {
    const l = RESIDENTS.filter((r) => !people.jailed(r) && people.townOf(r).city === city && !/guardia|custode/.test(people.tradeOf(r).id));
    return [...l.filter((r) => people.jobOf(r) === node), ...mixed(l.filter((r) => people.jobOf(r) !== node), `${node}:${today()}`).slice(0, 2)];
  };
  const hasBadge = (a: AgentDoc, n: NodeDoc) => ((n as unknown as { badges?: { agentId: string; until: number }[] }).badges ?? []).some((b) => b.agentId === a.id && b.until > now());
  /** Sei collegato adesso a quel sistema? */
  const online = (a: AgentDoc, n: NodeDoc) => { const op = game.ops.get(a.id); return op && op.chain.at(-1) === n.id && op.access ? op.access : null; };
  const tipOf = (m: Me, id: string, t: Tip) => (m.tips[id]?.[t] ?? 0) > now();
  const lvl = (m: Me, t: ToolId) => m.tools[t] ?? 0;

  function waysOf(a: AgentDoc, m: Me, n: NodeDoc, day: boolean, open: boolean): PlaceRow["ways"] {
    const tier = tierOf(n);
    const pass = hasBadge(a, n) || tipOf(m, n.id, "badge");
    const sky = people.skyNow(townByName.get(n.city!)!);
    const pick2 = lvl(m, "grimaldelli");
    return [
      { id: "main", label: "Ingresso principale", sub: day ? (open ? "aperto al pubblico" : "c'è chi chiede dove vai") : "di notte è chiuso a chiave", why: day || pick2 >= 2 || (pass && tier < 4) ? null : "serve un badge, o attrezzi di livello 2" },
      { id: "service", label: "Porta di servizio", sub: pass ? "il badge funziona" : tier > 1 ? "si apre con un badge" : "ha una serratura vecchia", why: pass || pick2 >= (tier > 1 ? 2 : 1) || (day && (m.wear === "tecnico" || m.wear === "pulizie")) ? null : tier > 1 ? "serve un badge, o attrezzi di livello 2" : "servono degli attrezzi" },
      { id: "roof", label: "Dal tetto", sub: sky === "pioggia" || sky === "neve" ? "con questo tempo si scivola, ma si sente meno" : "si cala dalla botola", why: innerOf(n) ? "là sotto non c'è nessun tetto" : !lvl(m, "corda") ? "serve una corda" : sky === "temporale" ? "non con questo temporale" : null },
    ];
  }
  function placeRow(a: AgentDoc, m: Me, n: NodeDoc): PlaceRow {
    const day = dayAt(a, n);
    const open = day && PUBLIC.has(n.kind);
    const dept = deptId(n);
    const tier = tierOf(n);
    const sec = secOf(n.id);
    const b = m.book.places[n.id];
    const l = levelOf({ name: n.id, dept, tier, sec });
    const known = tipOf(m, n.id, "pianta") || (b?.best ?? 0) > 0;
    const last = m.last[n.id] ?? 0;
    const scoutDay = (m.scouted[n.id] ?? 0) === today();
    const friend = staffOf(n.city!, n.id).find((r) => people.jobOf(r) === n.id && people.trust(a, r.id) >= 20) ?? guardsOf(n.city!, n.id).find((r) => people.jobOf(r) === n.id && people.trust(a, r.id) >= 20);
    return {
      id: n.id, org: n.org, dept, tier, day, open, hours: innerOf(n) ? "sotto terra, dove è sempre notte" : statusLine(n.kind, n.x, now()), vig: Math.round(vigOf(n.id)), guards: Math.max(1, l.routes.length - (tipOf(m, n.id, "turni") ? 1 : 0)), rule: l.rule,
      ways: waysOf(a, m, n, day, open), tips: (Object.keys(TIPS) as Tip[]).filter((t) => tipOf(m, n.id, t)),
      scouts: Object.entries(SCOUTS).map(([id, s]) => ({ id, label: s.label, sub: id === "chi" && friend ? friend.name : s.sub, why: scoutDay ? "per oggi hai già chiesto in giro" : id === "chi" && !friend ? "nessuno che ci lavora si fida abbastanza di te" : id === "rete" && !hasBadge(a, n) && !online(a, n) ? "prima entra nel loro sistema, dal Reticolo" : null })),
      why: last > now() - REST && !dev() ? "ci sei appena stato: lascia passare qualche ora" : null, been: b?.n ?? 0, best: b?.best ?? 0, got: (m.took[n.id] ?? 0) > now() - REFILL, badge: hasBadge(a, n), job: m.job?.node === n.id && m.job.kind !== "ronda" ? m.job.kind : null,
      plan: known ? { name: n.id, dept, tier, sec } : null, shape: PLAN_NAME[l.plan]!, hall: SITES[dept].hall, trophy: SITE_TEXT[dept].trophy, twist: SITE_TEXT[dept].twist, air: SITE_TEXT[dept].air,
    };
  }

  // ---------------------------------------------------------------- chi ti cerca: commissioni, collaudi, notti di guardia
  function offers(a: AgentDoc, m: Me, city: string): Job[] {
    const gone = m.day.d === today() ? m.day.jobs : [];
    const nodes = nodesOf(a, m, city).filter((n) => ORG_KINDS.includes(n.kind) && !innerOf(n));
    const folk = RESIDENTS.filter((r) => people.townOf(r).city === city && !people.jailed(r));
    if (!nodes.length) return [];
    const out: Job[] = [];
    const k = `${city}:${today()}`;
    const base = (kind: Job["kind"], i: number, n: NodeDoc, who: Resident | null): Job => {
      const tier = tierOf(n);
      return { id: `${kind}:${k}:${i}`, kind, node: n.id, org: n.org, dept: deptId(n), city, who: who ? people.row(a, who) : null, pid: who?.id ?? null, ask: null, text: "", what: "", pay: 0, hours: 24, until: null, why: null };
    };
    for (let i = 0; i < 2 && folk.length; i += 1) {
      const who = of(folk, `sa:${k}:${i}`);
      const n = of(nodes, `sn:${k}:${i}`);
      const q = of(ASKS, `sq:${k}:${i}`);
      const j = base("commissione", i, n, who);
      out.push({ ...j, ask: q.id, text: q.text, what: q.what, pay: Math.round((q.pay * (0.85 + tierOf(n) * 0.12)) / 10) * 10, hours: 36 });
    }
    for (let i = 0; i < 2; i += 1) {
      const n = of(nodes, `sc:${k}:${i}`);
      if (out.some((j) => j.node === n.id)) continue;
      out.push({ ...base("collaudo", i, n, null), text: of(TRIALS, `st:${k}:${i}`), what: "Entrare, annotare i difetti, uscire", pay: Math.round(((260 + tierOf(n) * 85) * (1 + Math.min(100, m.rep) / 130) * (a.faction === "blue" ? 1.15 : 1)) / 10) * 10, hours: 48 });
    }
    const n = of(nodes, `sg:${k}`);
    out.push({ ...base("ronda", 0, n, null), text: of(WATCHES, `sw:${k}`), what: "Un turno di guardia, stanotte", pay: Math.round(((240 + tierOf(n) * 60) * (a.faction === "blue" ? 1.15 : 1)) / 10) * 10, hours: 0 });
    return out.filter((j) => !gone.includes(j.id) && m.job?.id !== j.id);
  }
  const jobOut = (a: AgentDoc, j: Job): SiteJob => { const { pid, ask: _q, ...rest } = j; return { ...rest, who: pid ? people.row(a, residentById.get(pid)!) : null }; };
  function takeJob(a: AgentDoc, m: Me, city: string, id: string): R {
    const j = offers(a, m, city).find((x) => x.id === id);
    if (!j) return { ok: false, error: "quell'incarico non c'è più" };
    if (j.kind !== "ronda" && m.job) return { ok: false, error: "un incarico alla volta" };
    if (m.day.d !== today()) m.day = { d: today(), n: 0, jobs: [] };
    if (j.kind === "ronda") {
      const r = begin(a, m, game.nodes.get(j.node)!, "ronda", "main", j);
      if (r.ok) m.day.jobs.push(j.id);
      return r;
    }
    m.day.jobs.push(j.id);
    m.job = { ...j, until: now() + j.hours * H };
    if (j.pid) people.meet(a, j.pid, 2);
    changed(a);
    return { ok: true, data: { says: j.kind === "collaudo" ? "Ti danno una lettera firmata. Dentro non lo sa nessuno: se ti fermano, la mostri, e la prova finisce lì." : "Un cenno, e basta. Certe cose non si mettono per iscritto." } };
  }

  // ---------------------------------------------------------------- si entra
  function begin(a: AgentDoc, m: Me, n: NodeDoc, mode: Mode, way: Way, job: Job | null): R {
    if (m.run) return { ok: false, error: "sei già dentro da qualche parte" };
    if (m.report) return { ok: false, error: "prima consegna il rapporto dell'ultimo collaudo" };
    if (m.judge) return { ok: false, error: "prima decidi che cosa fare di chi hai preso" };
    if (m.day.d !== today()) m.day = { d: today(), n: 0, jobs: m.day.d === today() ? m.day.jobs : [] };
    if (m.day.n >= RUNS_DAY && !dev()) return { ok: false, error: "per oggi basta: le gambe non ti reggono più" };
    const row = placeRow(a, m, n);
    if (mode !== "ronda") {
      if (row.why) return { ok: false, error: row.why };
      const w = row.ways.find((x) => x.id === way)!;
      if (w.why) return { ok: false, error: w.why };
    }
    const day = mode === "ronda" ? false : row.day;
    const sky = people.skyNow(townByName.get(n.city!)!);
    const guards = guardsOf(n.city!, n.id).slice(0, 4).map((r) => r.id);
    const access = online(a, n);
    const thief = mode === "ronda" ? pick(RESIDENTS.filter((r) => people.townOf(r).city === n.city && !people.jailed(r) && !guards.includes(r.id) && !/guardia|custode|agente/.test(people.tradeOf(r).id)).concat(RESIDENTS.slice(0, 1))) : null;
    const run = newRun(
      {
        mode, node: n.id, name: n.id, dept: row.dept, tier: row.tier, sec: secOf(n.id), way, at: now(), hour: mode === "ronda" ? 23 + Math.random() * 0.9 : people.hourAt(n.x), day, open: row.open && mode !== "ronda", wet: sky === "pioggia" || sky === "temporale",
        dress: mode === "ronda" ? "guardia" : m.wear, tools: Object.fromEntries(Object.entries(m.tools).filter(([, v]) => v)) as Run["tools"], badge: row.badge || row.tips.includes("badge"), eyes: row.tips.includes("giri") || Boolean(access), plan: row.tips.includes("pianta") || row.best > 0, codeKnown: row.tips.includes("codice"),
      },
      { guards, staff: staffOf(n.city!, n.id).slice(0, 8).map((r) => r.id), thief: thief?.id ?? null },
    );
    if (day && mode === "colpo") run.cover = game.alias?.cover(a, n.kind) ?? null;
    if (run.cover) tell(run, `All'ingresso dici un altro nome: ${run.cover.name}.`, "info");
    const l = levelOf(run);
    if (!hasPad(l)) run.codeKnown = true; // niente tastierini: nessuno perde tempo a cercare il codice
    if (row.tips.includes("turni") && mode !== "ronda") { const i = run.foes.findLastIndex((f) => f.k === "guardia"); if (run.foes.filter((f) => f.k === "guardia").length > 1) run.foes.splice(i, 1), run.foes.forEach((f, k) => (f.i = k)); }
    if (mode !== "ronda") for (const t of ["turni", "badge"] as const) if (m.tips[n.id]) delete m.tips[n.id]![t];
    if (access === "admin") (run.camOff = 80), tell(run, "Dal Reticolo, le loro telecamere guardano la registrazione di ieri.", "ok");
    // chi arriva con gli attrezzi fa un po' di rumore, chi scende dal tetto si guarda intorno dall'alto
    if (mode !== "ronda" && way !== "roof" && !run.badge && !day) noise(l, run, run.x, run.y, 4 - lvl(m, "grimaldelli"));
    if (mode === "collaudo") {
      const fit = mixed(SITE_FLAWS, `fl:${n.id}:${now()}`).map((f) => ({ f, o: l.objs.filter((o) => f.on.includes(o.k)) })).filter((x) => x.o.length);
      const used = new Set<number>();
      for (const x of fit) { const o = x.o.find((q) => !used.has(q.i)); if (o && run.flaws.length < 5) used.add(o.i), run.flaws.push({ id: x.f.id, o: o.i, seen: false }); }
    }
    if (mode === "colpo" && job?.ask) {
      const l2 = l.objs.filter((o) => ["schedario", "cassaforte", "scrivania"].includes(o.k));
      const o = l2.filter((q) => q.k === "schedario").length && r01(`qo:${job.id}`) < 0.65 ? l2.filter((q) => q.k === "schedario") : l2;
      run.quest = { o: of(o, `qw:${job.id}`).i, what: job.what };
    }
    if (mode !== "ronda") run.tools.termos = run.tools.termos ?? 0;
    peek(l, run);
    m.run = { ...run, org: row.org, city: n.city!, job: job?.id ?? null, loops: 0 };
    if (job?.kind === "ronda") m.run.flags.push(`paga:${job.pay}`);
    (m.day.n += 1), (m.book.runs += 1), (m.book.ways[way] += 1), (m.last[n.id] = now());
    if (!m.book.cities.includes(n.city!)) m.book.cities.push(n.city!), stat(a, "city");
    stat(a, "run");
    if (way === "roof") stat(a, "roof");
    changed(a);
    return { ok: true, data: { says: mode === "ronda" ? "Torcia, chiavi, e una radio che gracchia. Il palazzo, adesso, è tuo." : SITE_TEXT[run.dept].air, frames: [], stop: null } };
  }

  // ---------------------------------------------------------------- che cosa si può fare da qui
  type Do = SiteOpt & { n?: number; go: (r: NonNullable<Me["run"]>, l: Level) => string };
  const near = (l: Level, r: Run, o: Obj) => touching(l, r.x, r.y, o);
  const freeDoor = (l: Level, r: Run, c: number) => canPass(l, r, c, false);
  const loot = (r: Run) => (r.loot.length >= CARRY ? "hai le tasche piene: tre cose bastano" : null);
  function objOpts(a: AgentDoc, m: Me, l: Level, r: NonNullable<Me["run"]>, o: Obj): Do[] {
    const out: Do[] = [];
    const add = (x: SiteOpt, n: number, go: Do["go"]) => out.push({ ...x, n, go });
    const use = useOf(o.k);
    const done = r.used.includes(o.i);
    const steps = (n: number) => (n === 1 ? "1 passo" : `${n} passi`);
    const flaw = r.flaws.find((f) => f.o === o.i && !f.seen);
    if (flaw) add(opt("difetto", "Annota il difetto", flawById.get(flaw.id)!.label), 1, () => { flaw.seen = true; r.notes.push(flawById.get(flaw.id)!.label); return "Segnato, con l'ora e un disegnino."; });
    if (r.mode === "ronda") {
      if (use === "monitor") add(opt("monitor", "Guarda i monitor", steps(2)), 2, () => {
        const t = r.foes.find((f) => f.k === "ladro")!;
        const q = roomAt(l, at(t.x, t.y));
        const cam = l.cams.length > 0 && q && l.cams.some((k) => l.cells[at(k.x, k.y)] === q.id);
        if (cam) r.marks.push({ t: r.t + 3, c: at(t.x, t.y), k: "telecamera" });
        return cam ? `Una sagoma, un attimo: ${q!.label}.` : "Sale vuote. Una sedia che gira ancora, ma da ferma.";
      });
      if (use === "luce" && !r.day) add(opt("luce", "Accendi tutte le luci", "da qui in poi si vede tutto, bolletta compresa"), 1, () => { r.day = true; r.flags.push("bolletta"); return "I neon si svegliano uno alla volta. Adesso non c'è più buio in cui nascondersi."; });
      if (use === "telefono") add(opt("chiama", "Chiama qui chi è di turno con te", steps(1)), 1, () => { const c = r.foes.find((f) => f.k === "collega")!; (c.tx = r.x), (c.ty = r.y), (c.w = 0); return "«Arrivo, arrivo. Non toccare niente.»"; });
      return out;
    }
    const trial = r.mode === "collaudo";
    const no = trial ? "col permesso si guarda, non si tocca" : null;
    if (r.quest && ["schedario", "cassaforte", "scrivania"].includes(o.k) && !r.flags.includes(`cercato:${o.i}`) && !r.loot.some((x) => x.k === "commissione") && (o.k !== "cassaforte" || done))
      add(opt("cerca", "Cerca quello che ti hanno chiesto", `${r.quest.what} · ${steps(3)}`, loot(r)), 3, () => {
        r.flags.push(`cercato:${o.i}`);
        if (o.i !== r.quest!.o) return "Qui non c'è. Rimetti tutto com'era, più o meno.";
        r.loot.push({ k: "commissione", label: r.quest!.what, val: 0 });
        return `Trovato. ${r.quest!.what}: più leggero di quanto pensavi.`;
      });
    if (use === "rete") add(opt("ponte", "Lascia un ponte sulla rete", `${steps(6)} · per un giorno entri da operatore`, done ? "l'hai già fatto" : no), 6, () => { r.used.push(o.i); r.loot.push({ k: "impianto", label: "Un ponte nella loro rete", val: 0 }); return "Una lucina verde fra cento lucine verdi. Nessuno la conterà."; });
    if (use === "carte") add(opt("foto", "Fotografa le carte", `${steps(lvl(m, "macchina") ? 4 : 8)} · valgono qualcosa`, done ? "le hai già viste" : no ?? loot(r)), lvl(m, "macchina") ? 4 : 8, () => { r.used.push(o.i); const v = Math.round((70 + r.tier * 45 + Math.random() * 60) * (lvl(m, "macchina") ? 1.3 : 1)); r.loot.push({ k: "carte", label: "Carte riservate, fotografate", val: v }); return "Pagine e pagine, un po' storte. Si legge tutto."; });
    if (use === "trofeo") {
      const got = (m.took[r.node] ?? 0) > now() - REFILL;
      const t = SITE_TEXT[r.dept];
      const loud = r.tier >= 3 && r.power <= r.t && !r.flags.includes("teca");
      add(opt("teca", `Prendi: ${t.trophy}`, `${steps(5)}${loud ? " · la teca è collegata all'allarme" : ""}`, done ? "la teca è vuota" : got ? "è ancora vuota dall'ultima volta" : no ?? loot(r), loud ? 45 : 0), 5, () => {
        r.used.push(o.i);
        r.loot.push({ k: "trofeo", label: t.trophy, val: t.val });
        if (loud && roll(a) < 0.45) return raise(l, r, 40, "La teca era collegata."), noise(l, r, r.x, r.y, 11), "L'hai in mano. E da qualche parte ha cominciato a suonare.";
        return t.tell;
      });
      if (loud && lvl(m, "grimaldelli") >= 2 && !trial) add(opt("filo", "Scollega prima il filo", steps(6), done || got ? "non c'è più niente da rubare" : null), 6, () => { r.flags.push("teca"); return "Un filo sottile come un capello, e adesso non porta più niente a nessuno."; });
    }
    if (use === "monitor") {
      add(opt("occhi", "Guarda i monitor", `${steps(2)} · poi sai dove sono tutti`, r.eyes ? "lo sai già" : null), 2, () => { r.eyes = true; r.known = Object.keys(l.rooms); r.plan = true; return "Dodici riquadri grigi. In ognuno, qualcuno che crede di non essere visto."; });
      add(opt("loop", "Manda in onda la registrazione di ieri", `${steps(5)} · per 70 passi le telecamere non contano`, !l.cams.length ? "qui non ci sono telecamere" : r.camOff > r.t ? "lo stanno già guardando" : null), 5, () => { r.camOff = r.t + 70; r.loops += 1; m.book.cams += 1; stat(a, "cam"); return "Sui monitor è di nuovo ieri notte. Era una notte tranquilla."; });
      add(opt("nastro", "Cancella quello che hanno visto", steps(6), r.wiped ? "non c'è più niente da cancellare" : trial ? "in un collaudo le registrazioni servono" : null), 6, () => { r.wiped = true; r.alert = Math.max(0, r.alert - 25); return "Neve. Qualcuno domani dirà che era una cassetta vecchia."; });
    }
    if (use === "divise") {
      const fit: Dress = COATS.has(r.dept) ? "camice" : r.tier >= 4 ? "guardia" : o.i % 2 ? "pulizie" : "tecnico";
      add(opt("divisa", `Cambiati: ${DRESSES[fit].label.toLowerCase()}`, steps(3), r.dress === fit ? "ce l'hai già addosso" : null), 3, () => { r.dress = fit; r.flags.push("divisa"); stat(a, "dress"); return "Ti sta un po' larga. È la cosa più credibile che hai addosso."; });
    }
    if (use === "luce") add(opt("corrente", "Stacca la corrente", "buio per 45 passi: niente telecamere, niente raggi. Verranno a vedere", r.power > r.t ? "è già tutto spento" : null), 1, () => {
      r.power = r.t + 45;
      m.book.cuts += 1;
      stat(a, "cut");
      const g = r.foes.filter((f) => f.k === "guardia" && f.st !== "insegue").sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y))[0];
      if (g) (g.from = "giro"), (g.st = "cerca"), (g.tx = xOf(beside(l, o)[0]!)), (g.ty = yOf(beside(l, o)[0]!)), (g.w = 0);
      raise(l, r, 8, "");
      return "Clac. Il silenzio, quando si ferma tutto, è un rumore anche quello.";
    });
    if (use === "telefono") add(opt("finta", "Chiama la guardiola con la voce di un altro", `${steps(2)} · mandi via chi è più vicino`, done ? "al secondo scherzo non ci casca nessuno" : null), 2, () => {
      r.used.push(o.i);
      const g = r.foes.filter((f) => f.k === "guardia" && f.st !== "insegue" && f.off <= r.t).sort((p, q) => Math.hypot(p.x - r.x, p.y - r.y) - Math.hypot(q.x - r.x, q.y - r.y))[0];
      const far = l.routes.flat().sort((p, q) => Math.hypot(xOf(q) - r.x, yOf(q) - r.y) - Math.hypot(xOf(p) - r.x, yOf(p) - r.y))[0]!;
      if (g) (g.from = "giro"), (g.st = "cerca"), (g.tx = xOf(far)), (g.ty = yOf(far)), (g.w = 0), (g.sus = 0);
      return g ? "«Dall'altra parte dell'edificio? Vado subito.» Passi che si allontanano." : "Squilla a vuoto. Dev'essere in giro.";
    });
    if (use === "allarme") add(opt("incendio", "Fai suonare l'antincendio", "escono tutti, e fra poco arriva qualcuno", done ? "sta già suonando" : trial ? "il permesso non arriva fin qui" : null), 1, () => {
      r.used.push(o.i);
      m.book.fires += 1;
      stat(a, "fire");
      for (const f of r.foes) if (f.k === "gente") (f.st = "fuori"); else if (f.k === "guardia" && f.st !== "insegue") (f.from = "giro"), (f.st = "cerca"), (f.tx = xOf(l.entry.main)), (f.ty = yOf(l.entry.main)), (f.w = 14);
      if (r.alarm === null) r.alarm = r.t + 55;
      r.alert = Math.max(r.alert, 60);
      return "Suona tutto. In fila per due, verso l'uscita, come alle elementari.";
    });
    if (use === "caffe") {
      add(opt("caffe", "Prendi un caffè", "ti torna il fiato"), 2, () => { r.breath = BREATH; noise(l, r, r.x, r.y, 3); return "Corto, amaro, tiepido. Perfetto."; });
      if ((r.tools.termos ?? 0) > 0) add(opt("camomilla", "Versaci la camomilla", "chi fa la guardia, prima o poi, si versa un bicchiere"), 2, () => {
        r.tools.termos = (r.tools.termos ?? 1) - 1;
        m.tools.termos = Math.max(0, lvl(m, "termos") - 1);
        const g = r.foes.filter((f) => f.k === "guardia" && f.st !== "insegue" && f.st !== "dorme").sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y))[0];
        if (g) (g.st = "dorme"), (g.w = 55), (g.sus = 0);
        m.book.naps += 1;
        stat(a, "nap");
        return g ? "Dopo dieci minuti, da qualche parte, qualcuno russa piano." : "Resta lì a raffreddarsi. Qualcuno domani dormirà benissimo.";
      });
    }
    if (use === "grata") for (const g of l.objs.filter((q) => q.k === "grata" && q.i !== o.i).slice(0, 2)) add(opt(`grata:${g.i}`, `Striscia fino ${toRoom(roomAt(l, at(g.x, g.y))?.label ?? "di là")}`, `${steps(4)} nei condotti`), 4, () => { (r.x = g.x), (r.y = g.y), (r.hide = null); r.path.push(at(g.x, g.y)); m.book.vents += 1; stat(a, "vent"); return "Polvere, buio, e un biglietto di chi è passato prima: «non a destra»."; });
    if (use === "nascondi") add(opt("nascondi", "Nasconditi qui", "finché stai fermo non ti vede nessuno", r.foes.some((f) => f.st === "insegue" && f.run < 2) ? "ti stanno guardando" : null), 1, () => { r.hide = o.i; m.book.hides += 1; stat(a, "hide"); return "Buio, e il tuo respiro che sembra fortissimo."; });
    if (use === "schermo") add(opt("posta", "Leggi la posta aperta", steps(4), done ? "l'hai già letta" : null), 4, () => { r.used.push(o.i); const z = roll(a); if (z < 0.42 && !r.codeKnown) return (r.codeKnown = true), r.notes.push(`Codice: ${r.code}`), `«Il nuovo codice è ${r.code}. Non scrivetelo da nessuna parte.»`; if (z < 0.6 && !r.eyes) return (r.eyes = true), "L'orario delle ronde, a colori, con le note a margine. Adesso sai dove sono."; return pick(MAILS); });
    if (use === "cestino") add(opt("fruga", "Fruga nel cestino", steps(2), done ? "solo cartacce" : null), 2, () => {
      r.used.push(o.i);
      const z = roll(a);
      if (z < 0.2 && !r.badge) return (r.badge = true), "Un badge di prova, buttato via intero. Funziona ancora.";
      if (z < 0.45 && !r.codeKnown) { const i = Math.floor(Math.random() * 4); r.notes.push(`Codice: ${[...r.code].map((c, k) => (k === i ? c : "·")).join("")}`); return `Un foglietto appallottolato: la cifra numero ${i + 1} è un ${r.code[i]}.`; }
      if (z < 0.55) { const v = 5 + Math.floor(Math.random() * 40); a.credits += v; return `Dentro una busta «per il caffè»: ${fmtCr(v)}. Il caffè lo offri tu.`; }
      return pick(TRASH);
    });
    if (use === "chiavi") add(opt("chiavi", "Prendi il mazzo di chiavi", "apre tutte le porte a chiave", r.keys ? "le hai già in tasca" : null), 2, () => { r.keys = true; raise(l, r, 4, ""); return "Quaranta chiavi e un portachiavi a forma di papera. Una papera pesantissima."; });
    return out;
  }
  const COATS = new Set<DeptId>(["corsia", "ricette", "esperimenti"]);
  /** «la sala» → «alla sala»: la lingua lo vuole. */
  const toRoom = (label: string) => label.replace(/^la /, "alla ").replace(/^il /, "al ").replace(/^lo /, "allo ").replace(/^l'/, "all'").replace(/^gli /, "agli ").replace(/^i /, "ai ").replace(/^le /, "alle ");

  function doorOpts(a: AgentDoc, m: Me, l: Level, r: NonNullable<Me["run"]>, c: number): Do[] {
    const d = l.doors.find((q) => q.c === c)!;
    const out: Do[] = [];
    const add = (x: SiteOpt, n: number, go: Do["go"]) => out.push({ ...x, n, go });
    if (r.mode === "ronda") {
      if (d.k === "porta" && !r.used.includes(1000 + c)) add(opt("sbarra", "Chiudi a doppia mandata", "chi scappa ci perde tempo"), 1, () => { r.used.push(1000 + c); r.free = r.free.filter((q) => q !== c); return "Due giri di chiave. Per chi non ha la chiave, sono tanti."; });
      return out;
    }
    if (d.k !== "porta" || freeDoor(l, r, c)) return out;
    const g = lvl(m, "grimaldelli");
    const open = (says: string) => { r.free.push(c); m.book.doors += 1; stat(a, "lock"); return says; };
    if (d.lock === "chiave") { const n = [0, 8, 5, 3][g]!; add(opt("scassina", "Lavora la serratura", g ? `${n} passi` : "servono degli attrezzi", g ? null : "servono degli attrezzi"), n, () => (noise(l, r, r.x, r.y, 4 - g), open("Uno scatto, poi un altro. La porta cambia idea."))); }
    if (d.lock === "badge") { const n = g >= 3 ? 5 : 8; add(opt("lettore", "Convinci il lettore", g >= 2 ? `${n} passi` : "servono attrezzi di livello 2", g >= 2 ? null : "servono attrezzi di livello 2"), n, () => (noise(l, r, r.x, r.y, 3), open("Il lettore ci pensa su, poi fa una lucina verde."))); }
    {
      const ear = l.rooms[[-GW, GW, -1, 1].map((k) => l.cells[c + k]!).find((q) => l.rooms[q] && q !== l.cells[at(r.x, r.y)])!];
      if (ear) add(opt("ascolta", "Appoggia l'orecchio", "1 passo"), 1, () => { const who = r.foes.filter((f) => l.cells[at(f.x, f.y)] === ear.id && f.st !== "fuori"); if (!r.known.includes(ear.id)) r.known.push(ear.id); return who.length ? (who.some((f) => f.k === "guardia") ? pick(MUTTERS) : "Una sedia che cigola. Qualcuno c'è.") : "Silenzio. Un silenzio vuoto, non uno che ascolta."; });
    }
    add(opt("spalla", "Buttala giù", "si sente in tutto l'edificio"), 1, () => { r.forced += 1; noise(l, r, r.x, r.y, 9); raise(l, r, 14, "Uno schianto."); return open("Lo schianto rimbomba fino al tetto. La porta non era più giovane."); });
    return out;
  }
  const fits = (f: Foe, t: Talk) => t.to === "tutti" ? f.k === "gente" || f.k === "guardia" : t.to === f.k;
  function foeOpts(a: AgentDoc, m: Me, l: Level, r: NonNullable<Me["run"]>, f: Foe): Do[] {
    if (r.mode === "ronda") return [];
    const out: Do[] = [];
    if (f.k === "cane") {
      if ((r.tools.bocconcini ?? 0) > 0) out.push({ ...opt("bocconcino", "Dagli un bocconcino", "da qui in poi è un amico"), n: 1, go: () => { r.tools.bocconcini! -= 1; m.tools.bocconcini = Math.max(0, lvl(m, "bocconcini") - 1); (f.st = "dorme"), (f.off = 9999), (f.sus = 0); m.book.dogs += 1; stat(a, "dog"); return "Scodinzola, si siede, dà la zampa. Era un cane da guardia, fino a un attimo fa."; } });
      return out;
    }
    if (f.off > r.t || f.st === "insegue" || f.st === "telefona") return out;
    const who = f.who ? residentById.get(f.who)! : null;
    for (const t of TALKS) {
      if (!fits(f, t) || (t.dress && t.dress !== r.dress) || r.flags.includes(`${t.id}:${f.i}`)) continue;
      if (t.eff === "badge" && r.badge) continue;
      if (t.eff === "codice" && r.codeKnown) continue;
      if (t.eff === "giri" && r.eyes) continue;
      const trust = who ? people.trust(a, who.id) : 0;
      if (t.id === "amicizia" && trust < 40) continue;
      const risk = t.risk ? clamp(t.risk - trust / 250 + (r.day ? 0 : 0.15) + (r.dress ? -0.05 : 0.08), 0.03, 0.85) : 0;
      out.push({
        ...opt(t.id, t.label, who && people.met(a, who.id) ? `parli con ${who.name}` : people.tradeOf(who ?? RESIDENTS[0]!).label.toLowerCase(), null, Math.round(risk * 100)), n: 1,
        go: () => {
          r.flags.push(`${t.id}:${f.i}`);
          m.book.talks += 1;
          stat(a, "talk");
          const fill = (s: string) => s.replaceAll("{p}", (guardsOf(r.city, r.node)[1] ?? RESIDENTS[3]!).name.split(" ")[0]!);
          if (risk && roll(a) < risk) { f.sus = Math.max(f.sus, 70); raise(l, r, 8, ""); if (who && people.met(a, who.id)) people.addTrust(a, who.id, -2); return `!${fill(t.bad)}`; }
          f.sus = 0;
          if (who) people.met(a, who.id) ? people.addTrust(a, who.id, 1) : people.meet(a, who.id, 2);
          if (t.eff === "tranquilli") f.off = r.t + 45;
          if (t.eff === "amici") f.off = 9999;
          if (t.eff === "distratti") { const far = l.routes.flat().sort((p, q) => Math.hypot(xOf(q) - r.x, yOf(q) - r.y) - Math.hypot(xOf(p) - r.x, yOf(p) - r.y))[0]!; (f.from = f.k === "gente" ? "lavora" : "giro"), (f.st = "cerca"), (f.tx = xOf(far)), (f.ty = yOf(far)), (f.w = 0); }
          if (t.eff === "badge") r.badge = true;
          if (t.eff === "codice") (r.codeKnown = true), r.notes.push(`Codice: ${r.code}`);
          if (t.eff === "giri") (r.eyes = true), (f.off = r.t + 20);
          return fill(t.says);
        },
      });
    }
    return out;
  }
  /** Tutto quello che è a portata di mano, adesso. */
  function reach(a: AgentDoc, m: Me, l: Level, r: NonNullable<Me["run"]>): (Omit<ActRow, "opts"> & { opts: Do[] })[] {
    if (r.caught !== null || r.end) return [];
    const out: (Omit<ActRow, "opts"> & { opts: Do[] })[] = [];
    for (const f of r.foes) if (Math.hypot(f.x - r.x, f.y - r.y) <= 1.5 && f.st !== "via" && f.st !== "fuori" && los(l, r, r.x, r.y, f.x, f.y)) {
      const opts = foeOpts(a, m, l, r, f);
      const who = f.who ? residentById.get(f.who)! : null;
      if (opts.length) out.push({ k: "foe", ref: f.i, label: f.k === "cane" ? "il cane" : who && people.met(a, who.id) ? who.name : "qualcuno", opts, pad: null });
    }
    for (const o of l.objs) if (near(l, r, o)) {
      const opts = objOpts(a, m, l, r, o);
      const safe = o.k === "cassaforte" && !r.used.includes(o.i) && r.mode === "colpo";
      if (opts.length || safe) out.push({ k: "obj", ref: o.i, label: objName(o.k), opts, pad: safe ? { kind: "ghiere", hint: "tre ghiere: ▲ più su, ▼ più giù, ● è lui", tries: r.tries[`o${o.i}`] ?? [] } : null });
    }
    for (const d of l.doors) if (Math.abs(xOf(d.c) - r.x) + Math.abs(yOf(d.c) - r.y) === 1) {
      const opts = doorOpts(a, m, l, r, d.c);
      const pad = d.k === "porta" && d.lock === "codice" && !freeDoor(l, r, d.c) && r.mode !== "ronda";
      if (opts.length || pad) out.push({ k: "door", ref: d.c, label: d.lock === "codice" ? "porta con tastierino" : d.lock === "badge" ? "porta con lettore" : d.lock ? "porta chiusa a chiave" : "porta", opts, pad: pad ? { kind: "tastiera", hint: `tasti consumati: ${[...r.code].sort().join(" ")}`, tries: r.tries[`d${d.c}`] ?? [] } : null });
    }
    for (const [i, k] of l.cams.entries()) if (Math.hypot(k.x - r.x, k.y - r.y) <= 2.3 && !r.blind.includes(i) && r.mode !== "ronda" && (r.tools.spray ?? 0) > 0 && los(l, r, r.x, r.y, k.x, k.y))
      out.push({ k: "cam", ref: i, label: "telecamera", pad: null, opts: [{ ...opt("spray", "Coprila con la bomboletta", "1 passo"), n: 1, go: () => { r.blind.push(i); r.tools.spray! -= 1; m.tools.spray = Math.max(0, lvl(m, "spray") - 1); m.book.cams += 1; stat(a, "cam"); return "Pssst. Da adesso guarda una nuvola bianca."; } }] });
    const way = exits(l).indexOf(at(r.x, r.y));
    if (way >= 0 && r.mode !== "ronda") out.push({ k: "exit", ref: way, label: ["ingresso principale", "porta di servizio", "botola del tetto"][way]!, pad: null, opts: [{ ...opt("esci", "Esci da qui", r.loot.length ? "con quello che hai preso" : "a mani vuote"), n: 0, go: () => "" }] });
    return out;
  }

  // ---------------------------------------------------------------- come va a finire
  function grabOpts(a: AgentDoc, m: Me, l: Level, r: NonNullable<Me["run"]>): SiteOpt[] {
    const f = r.foes[r.caught!]!;
    const who = f.who ? residentById.get(f.who)! : null;
    const out: SiteOpt[] = [];
    const g = (id: string, why: string | null = null, risk = 0, sub?: string) => out.push(opt(id, GRABS[id]!.label, sub ?? GRABS[id]!.sub, why, risk));
    if (r.mode === "collaudo") g("permesso");
    if (f.k === "cane" && (r.tools.bocconcini ?? 0) > 0) out.push(opt("bocconcino", "Un bocconcino, in fretta", "da qui in poi è un amico"));
    if (who && people.trust(a, who.id) >= 40) g("amico", null, 0, who.name);
    g("scappa", r.breath < 2 ? "non hai più fiato" : null, Math.round((1 - runOdds(r, f)) * 100));
    if (f.k !== "cane") {
      const cost = bribe(r, f);
      g("mancia", a.credits < cost ? `ti servono ${fmtCr(cost)}` : r.flags.includes("mancia") ? "hai già provato" : null, f.k === "agente" ? 85 : 42, fmtCr(cost));
      g("scusa", r.flags.includes("scusa") ? "l'hai già raccontata" : f.k === "agente" ? "non sono qui per ascoltare" : null, Math.round((1 - lieOdds(l, r)) * 100));
    }
    g("arrenditi", null, 0, r.open && !r.loot.length ? "ti accompagnano alla porta, e basta" : GRABS.arrenditi!.sub);
    return out;
  }
  const runOdds = (r: Run, f: Foe) => clamp(0.28 + (r.breath / BREATH) * 0.45 - (f.k === "agente" ? 0.15 : f.k === "cane" ? 0.1 : 0) - (r.flags.filter((x) => x === "scappa").length * 0.12), 0.08, 0.9);
  const lieOdds = (l: Level, r: Run) => clamp((r.day ? 0.4 : 0.15) + (r.dress ? (1 - Math.min(1, pass(l, r, null))) * 0.35 : 0) - r.loot.length * 0.08, 0.05, 0.85);
  const bribe = (r: Run, f: Foe) => (f.k === "agente" ? 600 : 140) + r.tier * 60;
  function grab(a: AgentDoc, m: Me, id: string): R {
    const r = m.run!;
    const l = levelOf(r);
    if (r.caught === null || r.end) return { ok: false, error: "non ti ha preso nessuno" };
    const o = grabOpts(a, m, l, r).find((x) => x.id === id);
    if (!o) return { ok: false, error: "adesso non si può" };
    if (o.why) return { ok: false, error: o.why };
    const f = r.foes[r.caught]!;
    const who = f.who ? residentById.get(f.who)! : null;
    const away = (n: number) => { (r.caught = null), (f.st = f.k === "agente" ? "cerca" : "giro"), (f.off = r.t + n), (f.sus = 0), (f.w = 0), (f.run = 0); };
    const bad = o.risk > 0 && roll(a) < o.risk / 100;
    r.flags.push(id);
    if (id === "permesso") return finish(a, m, "fermato", GRABS.permesso!.says);
    if (id === "arrenditi") return finish(a, m, r.open && !r.loot.length ? "scortato" : "preso", GRABS.arrenditi!.says);
    if (id === "bocconcino") { r.tools.bocconcini! -= 1; m.tools.bocconcini = Math.max(0, lvl(m, "bocconcini") - 1); away(9999); f.st = "dorme"; m.book.dogs += 1; stat(a, "dog"); changed(a); return { ok: true, data: { says: "Un attimo di riflessione, poi vince la gola.", bad: false } }; }
    if (id === "amico") { away(9999); people.addTrust(a, who!.id, -8); changed(a); return { ok: true, data: { says: GRABS.amico!.says, bad: false } }; }
    if (id === "mancia") { const c = bribe(r, f); a.credits -= c; if (bad) { raise(l, r, 10, ""); changed(a); return { ok: true, data: { says: GRABS.mancia!.bad, gains: [`−${fmtCr(c)}`], bad: true } }; } away(60); stat(a, "bribe"); changed(a); return { ok: true, data: { says: GRABS.mancia!.says, gains: [`−${fmtCr(c)}`], bad: false } }; }
    if (id === "scusa") { if (bad) { raise(l, r, 10, ""); changed(a); return { ok: true, data: { says: GRABS.scusa!.bad, bad: true } }; } away(50); changed(a); return { ok: true, data: { says: GRABS.scusa!.says, bad: false } }; }
    // si corre
    if (bad) return finish(a, m, "preso", GRABS.scappa!.bad);
    away(7);
    f.st = "insegue";
    r.breath = Math.max(0, r.breath - 2);
    raise(l, r, 25, "Scappa!");
    m.book.flees += 1;
    stat(a, "flee");
    changed(a);
    return { ok: true, data: { says: GRABS.scappa!.says, bad: false } };
  }
  const HEAT: Record<EndHow, number> = { fuori: 0, preso: 14, scortato: 3, rinuncia: 0, fermato: 0, sfuggito: 0, alba: 0 };
  function finish(a: AgentDoc, m: Me, how: EndHow, says: string): R {
    const r = m.run!;
    const n = game.nodes.get(r.node);
    const l = levelOf(r);
    const gains: string[] = [];
    const cr = (v: number) => { if (v) (a.credits += v), (m.book.earned += Math.max(0, v)), game.bump(a, "earned", Math.max(0, v)), gains.push(v > 0 ? `+${fmtCr(v)}` : `−${fmtCr(-v)}`); };
    const xp = (v: number) => { (a.xp += v), gains.push(`esperienza +${v}`); };
    const heat = (v: number) => { if (v > 0) { const h = a.heat; game.addHeat(a, v, `la tua visita a ${r.org}`); const d = Math.round(a.heat - h); if (d) gains.push(`calore ${sgn(d)}`); } };
    const news = (k: keyof typeof NEWS) => { if (n) orgs.news(k === "furto" || k === "allarme" ? "intrusione" : k === "ronda" ? "difesa" : "legge", pick(NEWS[k]).replaceAll("{o}", r.org).replaceAll("{c}", r.city), n); };
    const out = how === "fuori";
    const rich = r.loot.length > 0;
    let stars = 0;
    const b = m.book;
    if (r.mode === "colpo") {
      if (out) {
        for (const x of r.loot) {
          if (x.k === "carte") cr(x.val), (b.papers += 1), stat(a, "paper");
          if (x.k === "contanti") cr(x.val), (b.safes += 1), stat(a, "safe");
          if (x.k === "impianto" && n) { ((n as unknown as { badges?: { agentId: string; until: number }[] }).badges ??= []).push({ agentId: a.id, until: now() + 24 * H }); game.reveal(a, n.id); game.touch("node", n.id); (b.racks += 1), stat(a, "rack"); gains.push(`per 24 ore entri da operatore in ${n.org}`); }
          if (x.k === "trofeo") { m.took[r.node] = now(); m.loose.push({ id: `t${now()}${Math.floor(Math.random() * 99)}`, dept: r.dept, label: x.label, tell: SITE_TEXT[r.dept].tell, org: r.org, city: r.city, at: now(), val: Math.round(x.val * (0.75 + r.tier * 0.08)), node: r.node }); stat(a, "trophy"); gains.push(`in borsa: ${x.label}`); }
          if (x.k === "commissione" && m.job) { const j = m.job; const q = askById.get(j.ask!)!; cr(j.pay); if (j.pid) people.addTrust(a, j.pid, q.trust), gains.push(`fiducia ${sgn(q.trust)}`); a.ethics = clamp(a.ethics + q.eth, -100, 100); (b.asks += 1), stat(a, "ask"); m.job = null; m.rep = Math.min(100, m.rep + 3); }
        }
        stars = rich ? 1 + Number(r.seen === 0) + Number(r.t <= parOf(r.tier)) : 0;
        xp(12 + r.tier * 6 + r.loot.length * 14 + stars * 10);
        heat(r.wiped ? 0 : Math.min(18, Math.round(r.seen * 2 + (r.alarm !== null ? 8 : 0) + r.forced)));
        if (a.faction === "red" && rich) game.meta.war.red += 1;
        if (a.faction === "blue" && rich) a.ethics = clamp(a.ethics - 3, -100, 100);
        if (r.loot.some((x) => x.k === "trofeo")) news("furto"); else if (r.alarm !== null) news("allarme");
        warn(r.node, (rich ? 14 : 2) + (r.alarm !== null ? 30 : r.seen ? 10 : 0));
      } else if (how === "preso") {
        const blame = r.cover ? (game.alias?.left(a, r.cover.name, "preso") ?? false) : false; // la colpa resta al nome finto
        heat(blame ? Math.round((HEAT.preso + r.tier * 3) / 2) : HEAT.preso + r.tier * 3);
        if (blame) gains.push(`nel verbale c'è scritto ${r.cover!.name}`);
        const fine = Math.min(Math.round(a.credits * 0.08), 200 + r.tier * 150);
        cr(-fine);
        if (n && !blame) game.charge(a, r.loot.length ? "furto in una sede" : "intrusione in una sede", r.loot.length ? 2 : 1, r.org);
        warn(r.node, 20);
        news("preso");
      } else if (how === "scortato") heat(3), warn(r.node, 6), r.cover && game.alias?.left(a, r.cover.name, "scortato");
      if (how === "fuori" && r.cover) game.alias?.left(a, r.cover.name, "fuori");
    } else if (r.mode === "collaudo") {
      const seen = r.flaws.filter((f) => f.seen);
      const j = m.job;
      if (seen.length && j) m.report = { org: r.org, node: r.node, pay: j.pay, flaws: seen.map((f) => f.id), all: r.flaws.length, clean: out, pid: null };
      stars = out ? Number(seen.length > 0) + Number(seen.length === r.flaws.length) + Number(r.seen === 0) : 0;
      (b.flaws += seen.length), stat(a, "flaw", seen.length);
      xp(10 + seen.length * 6 + stars * 8);
      if (!seen.length) gains.push("niente da mettere nel rapporto: il permesso vale ancora");
      else m.job = null, (b.trials += 1), stat(a, "trial");
      m.last[r.node] = seen.length ? now() : 0;
    } else {
      const pay = Number(r.flags.find((x) => x.startsWith("paga:"))?.slice(5) ?? 300) * (r.flags.includes("bolletta") ? 0.85 : 1);
      const thief = r.foes.find((f) => f.k === "ladro")!;
      if (thief.st === "preso") { (stars = 1 + Number(!r.flags.includes("bolletta")) + Number(r.t <= 90)); cr(Math.round(pay)); (b.thieves += 1), stat(a, "thief"); m.judge = { pid: thief.who ?? RESIDENTS[0]!.id, node: r.node, org: r.org, pay: Math.round(pay) }; warn(r.node, -30); }
      else if (how === "alba") cr(Math.round(pay * 0.6)), (stars = 1);
      else cr(Math.round(pay * (thief.loot ? 0.2 : 0.6))), thief.loot && news("furto");
      (b.watches += 1), stat(a, "watch");
      xp(18 + stars * 12);
    }
    // il registro
    b.how[how] = (b.how[how] ?? 0) + 1;
    b.steps += r.path.length, (b.ticks += r.t), stat(a, "steps", r.path.length);
    const pl = (b.places[r.node] ??= { n: 0, best: 0, caught: 0, stars: 0 });
    pl.n += 1;
    if (out && r.mode === "colpo" && rich) {
      (b.out += 1), stat(a, "out");
      pl.best = pl.best ? Math.min(pl.best, r.t) : r.t;
      b.best = b.best ? Math.min(b.best, r.t) : r.t;
      if (r.seen === 0) (b.ghost += 1), stat(a, "ghost");
      if (r.alert === 0 && !r.forced) (b.clean += 1), stat(a, "clean");
      if (r.t <= parOf(r.tier)) (b.fast += 1), stat(a, "fast");
    } else if (out) pl.best = pl.best || r.t;
    if (how === "preso") (b.caught += 1), (pl.caught += 1), stat(a, "caught");
    pl.stars = Math.max(pl.stars, stars);
    b.log = [{ at: now(), name: r.node, org: r.org, city: r.city, dept: r.dept, tier: r.tier, sec: r.sec, mode: r.mode, how, t: r.t, stars, seen: r.seen, path: thin(r.path), spots: r.spots.slice(-12), loot: r.loot.map((x) => x.label) }, ...b.log].slice(0, 20);
    if (r.mode !== "ronda" && !m.tips[r.node]?.pianta && out) (m.tips[r.node] ??= {}).pianta = now() + 90 * DAY;
    r.end = { how, text: says, gains, stars };
    r.known = Object.keys(l.rooms);
    changed(a);
    return { ok: true, data: { says, gains, bad: how === "preso", stop: "fine", frames: [] } };
  }
  /** Il percorso, senza i quadretti in mezzo ai tratti dritti: si ridisegna uguale e pesa un terzo. */
  const thin = (p: number[]) => p.filter((c, i) => i === 0 || i === p.length - 1 || c - p[i - 1]! !== p[i + 1]! - c).slice(-160);

  // ---------------------------------------------------------------- i comandi, dentro
  const after = (a: AgentDoc, m: Me, res: { frames: Frame[]; stop: string | null }, says = "", bad = false): R => {
    const r = m.run!;
    const l = levelOf(r);
    peek(l, r);
    changed(a);
    const thief = r.mode === "ronda" ? r.foes.find((f) => f.k === "ladro")! : null;
    if (thief?.st === "preso") return withFrames(finish(a, m, "fuori", RONDA_SAYS.preso), res.frames);
    if (thief?.st === "via") return withFrames(finish(a, m, "sfuggito", RONDA_SAYS.via), res.frames);
    if (thief && r.t >= RONDA_T) return withFrames(finish(a, m, "alba", RONDA_SAYS.alba), res.frames);
    if (!thief && r.t >= MAX_T && r.caught === null) return withFrames(finish(a, m, "preso", "Si è fatto giorno, e sei ancora qui. Ti trova chi viene ad aprire."), res.frames);
    return { ok: true, data: { says, bad, frames: res.frames, stop: res.stop } };
  };
  const withFrames = (r: R, frames: Frame[]): R => ({ ...r, data: { ...(r.data as object), frames } });
  function move(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const r = m.run!;
    const l = levelOf(r);
    const c = Number(p.c);
    if (!Number.isInteger(c) || c < 0 || c >= l.cells.length) return { ok: false, error: "non si passa di lì" };
    const here = at(r.x, r.y);
    let to: number | null = c;
    if (l.solid[c] || (isDoor(l.cells[c]!) && !canPass(l, r, c, false))) {
      // si è toccato un arredo o una porta chiusa: ci si avvicina
      const o = l.objs.find((q) => q.y === yOf(c) && c >= at(q.x, q.y) && c < at(q.x, q.y) + q.w);
      const spots = isDoor(l.cells[c]!) ? [-GW, GW, -1, 1].map((k) => c + k).filter((q) => q >= 0 && q < l.cells.length && !l.solid[q]) : o ? beside(l, o) : [];
      if (spots.includes(here)) return { ok: true, data: { frames: [], stop: "qui" } };
      to = spots.map((q) => ({ q, n: route(l, r, here, q, false)?.length ?? 999 })).filter((x) => x.n < 999).sort((x, y) => x.n - y.n)[0]?.q ?? null;
    }
    if (to === here) return { ok: true, data: { frames: [], stop: "qui" } };
    const res = to === null ? null : walk(l, r, to, p.fast === true);
    if (!res) return { ok: false, error: "di lì non si arriva: c'è una porta chiusa, o qualcuno in mezzo" };
    return after(a, m, res);
  }
  function act(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const r = m.run!;
    const l = levelOf(r);
    const row = reach(a, m, l, r).find((x) => x.k === p.k && x.ref === Number(p.ref));
    const o = row?.opts.find((x) => x.id === p.opt);
    if (!row || !o) return { ok: false, error: "da qui non ci arrivi" };
    if (o.why) return { ok: false, error: o.why };
    if (row.k === "exit") return finish(a, m, "fuori", r.mode === "collaudo" ? "Fuori, con il taccuino pieno e nessuno che ti corra dietro." : r.loot.length ? "L'aria di fuori ha un altro sapore, con le tasche piene." : "Esci come sei entrato. A volte basta aver visto.");
    if (r.hide !== null && o.id !== "nascondi") r.hide = null;
    const key = `${row.k}${row.ref}:${o.id}`;
    const need = Math.max(0, (o.n ?? 1) - (r.prog[key] ?? 0));
    const res = linger(l, r, need);
    if (!res.done || (r.caught !== null && res.stop)) {
      r.prog[key] = (r.prog[key] ?? 0) + res.frames.length;
      return after(a, m, res, r.caught !== null ? "" : "Ti fermi a metà: è cambiato qualcosa. Puoi riprendere da dove eri.");
    }
    delete r.prog[key];
    const says = o.go(r, l);
    const bad = says.startsWith("!");
    const said = bad ? says.slice(1) : says;
    tell(r, said, bad ? "no" : "ok");
    return after(a, m, res, said, bad);
  }
  function pad(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const r = m.run!;
    const l = levelOf(r);
    const row = reach(a, m, l, r).find((x) => x.k === p.k && x.ref === Number(p.ref) && x.pad);
    const v = String(p.v ?? "");
    if (!row) return { ok: false, error: "da qui non ci arrivi" };
    const door = row.k === "door";
    if (door ? !/^\d{4}$/.test(v) : !/^\d{3}$/.test(v)) return { ok: false, error: door ? "servono quattro cifre" : "servono tre numeri" };
    const res = linger(l, r, door ? 1 : 2);
    const key = `${door ? "d" : "o"}${row.ref}`;
    const mark = door ? judgeCode(r.code, v) : judgeSafe(r.safe, v);
    const tries = [...(r.tries[key] ?? []), { v, r: mark }].slice(-8);
    r.tries[key] = tries;
    if (/^●+$/.test(mark)) {
      if (door) { r.codeKnown = true; r.free.push(row.ref); m.book.codes += 1; m.book.doors += 1; stat(a, "code"); return after(a, m, res, "Un bip più gentile degli altri. Aperta."); }
      r.used.push(row.ref);
      const full = r.loot.length >= CARRY;
      const val = Math.round((90 + r.tier * 95) * (0.8 + Math.random() * 0.5));
      if (!full) r.loot.push({ k: "contanti", label: "Il contenuto della cassaforte", val });
      return after(a, m, res, full ? "Si apre. Ma non hai più tasche." : `Si apre con un sospiro. Dentro: ${fmtCr(val)}, e una fotografia di qualcuno in vacanza.`);
    }
    if (door && tries.length % 4 === 0) { raise(l, r, 14, "Il tastierino si è messo a suonare."); noise(l, r, r.x, r.y, 6); return after(a, m, res, "Quarto errore: il tastierino suona, e non piano.", true); }
    return after(a, m, res, "", false);
  }
  function tool(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const r = m.run!;
    const l = levelOf(r);
    const id = String(p.id) as ToolId;
    if (r.mode === "ronda") return { ok: false, error: "di guardia bastano torcia e chiavi" };
    if (!TOOLS[id] || (r.tools[id] ?? 0) <= 0) return { ok: false, error: "non ne hai" };
    if (id === "disturbatore") {
      if (r.camOff > r.t) return { ok: false, error: "le telecamere non vedono già niente" };
      r.camOff = r.t + 20;
    } else if (id === "moneta") {
      const c = Number(p.c);
      if (!Number.isInteger(c) || c < 0 || c >= l.cells.length || l.solid[c] === 2) return { ok: false, error: "tira la moneta dove può rotolare" };
      if (Math.hypot(xOf(c) - r.x, yOf(c) - r.y) > 7.5 || !los(l, r, r.x, r.y, xOf(c), yOf(c))) return { ok: false, error: "da qui non ci arrivi" };
      noise(l, r, xOf(c), yOf(c), 7);
      m.book.coins += 1;
      stat(a, "coin");
    } else return { ok: false, error: "si usa quando serve, da vicino" };
    r.tools[id]! -= 1;
    m.tools[id] = Math.max(0, lvl(m, id) - 1);
    const res = linger(l, r, 1);
    return after(a, m, res, id === "moneta" ? "Tin, tin, tin… rotola per un tempo lunghissimo." : "Sui monitor nevica. Hai venti passi.");
  }
  function send(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const r = m.run!;
    const l = levelOf(r);
    const c = Number(p.c);
    const mate = r.foes.find((f) => f.k === "collega");
    if (r.mode !== "ronda" || !mate) return { ok: false, error: "non c'è nessuno da mandare" };
    if (!Number.isInteger(c) || c < 0 || c >= l.cells.length || l.solid[c] || !route(l, r, at(mate.x, mate.y), c, true)) return { ok: false, error: "lì non ci arriva" };
    (mate.tx = xOf(c)), (mate.ty = yOf(c)), (mate.w = 0);
    return after(a, m, linger(l, r, 1), `Alla radio: «Ricevuto. Vado ${toRoom(roomAt(l, c)?.label ?? "di là")}.»`);
  }

  // ---------------------------------------------------------------- fuori: sopralluoghi, borsa, oggetti, rapporto
  function scout(a: AgentDoc, m: Me, city: string, p: Record<string, unknown>): R {
    const n = nodesOf(a, m, city).find((x) => x.id === p.node);
    if (!n) return { ok: false, error: "quella sede non è in questa città" };
    const s = SCOUTS[String(p.how)];
    const row = placeRow(a, m, n).scouts.find((x) => x.id === p.how);
    if (!s || !row) return { ok: false, error: "non si può" };
    if (row.why) return { ok: false, error: row.why };
    const pads = hasPad(buildLevel(n.id, deptId(n), tierOf(n), secOf(n.id)));
    const left = (Object.keys(s.says) as Tip[]).filter((t) => !tipOf(m, n.id, t) && (t !== "codice" || pads));
    m.scouted[n.id] = today();
    stat(a, "scout");
    changed(a);
    if (!left.length) return { ok: true, data: { says: "Niente che non sapessi già. Ma è sempre bello guardare un palazzo che non sa di essere guardato." } };
    const t = left[Math.floor(roll(a) * left.length)]!;
    (m.tips[n.id] ??= {})[t] = now() + (t === "codice" ? 2 : t === "pianta" ? 90 : t === "giri" ? 4 : 3) * DAY;
    const who = [...staffOf(city, n.id), ...guardsOf(city, n.id)].find((r) => people.jobOf(r) === n.id && people.trust(a, r.id) >= 20);
    if (p.how === "chi" && who) people.addTrust(a, who.id, 1);
    return { ok: true, data: { says: `${s.says[t]!.replaceAll("{p}", who?.name.split(" ")[0] ?? "Qualcuno")}\n${TIPS[t].got}`, gains: [`sai: ${TIPS[t].label}`] } };
  }
  function buy(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const id = String(p.id ?? "");
    const d = DRESSES[id as Dress];
    const t = TOOLS[id as ToolId];
    if (d && Object.hasOwn(DRESSES, id)) {
      if (m.dress.includes(id as Dress)) return { ok: false, error: "è già nel tuo armadio" };
      if (a.credits < d.cost) return { ok: false, error: `ti servono ${fmtCr(d.cost)}` };
      a.credits -= d.cost;
      m.dress.push(id as Dress);
      m.wear = id as Dress;
    } else if (t && Object.hasOwn(TOOLS, id)) {
      const have = lvl(m, id as ToolId);
      if (have >= t.max) return { ok: false, error: "di più non ne porti" };
      const cost = costOf(id as ToolId, have);
      if (a.credits < cost) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
      a.credits -= cost;
      m.tools[id as ToolId] = have + 1;
    } else return { ok: false, error: "non esiste" };
    changed(a);
    return { ok: true, data: { says: "" } };
  }
  function fate(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const x = m.loose.find((q) => q.id === p.id);
    const f = String(p.what) as Fate;
    if (!x || !Object.hasOwn(FATES, f)) return { ok: false, error: "non ce l'hai più" };
    m.loose = m.loose.filter((q) => q !== x);
    const gains: string[] = [];
    let says = "";
    if (f === "vendi") { a.credits += x.val; m.book.earned += x.val; game.bump(a, "earned", x.val); gains.push(`+${fmtCr(x.val)}`); says = "Conta i soldi, chiude la valigetta, e non ti ha mai visto."; stat(a, "fence"); }
    if (f === "tieni") { const had = m.shelf.some((q) => q.dept === x.dept); const { id: _i, val: _v, node: _n, ...row } = x; m.shelf = [row, ...m.shelf.filter((q) => q.dept !== x.dept)]; if (!had) { stat(a, "kinds"); a.xp += 25; gains.push("esperienza +25"); } says = had ? "Prende il posto di quello che avevi. Il vecchio torna indietro, in una busta." : "Una luce piccola, uno scaffale, un cartellino. Fa la sua figura."; }
    if (f === "restituisci") { a.ethics = clamp(a.ethics + 5, -100, 100); game.addFame(a, 3); a.xp += 20; warn(x.node, -25); gains.push("etica +5", "fama +3", "esperienza +20"); says = "Domani qualcuno aprirà una busta e resterà a guardarla per un pezzo."; stat(a, "back"); }
    changed(a);
    return { ok: true, data: { says, gains } };
  }
  const quiz = (m: Me) => (m.report ? m.report.flaws.map((id) => { const f = flawById.get(id)!; return { id, title: f.label, opts: mixed([f.right, ...f.wrong], `q:${m.report!.node}:${id}`) }; }) : []);
  function report(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const q = m.report;
    if (!q) return { ok: false, error: "non c'è un rapporto da consegnare" };
    const ans = (p.ans ?? {}) as Record<string, unknown>;
    const qs = quiz(m);
    if (qs.some((x) => typeof ans[x.id] !== "number")) return { ok: false, error: "scegli un rimedio per ogni difetto" };
    const right = qs.filter((x) => x.opts[Number(ans[x.id])] === flawById.get(x.id)!.right).length;
    const pay = Math.round((q.pay * (0.25 + 0.55 * (right / Math.max(1, q.all)) + (q.clean ? 0.2 : 0))) / 5) * 5;
    a.credits += pay;
    m.book.earned += pay;
    game.bump(a, "earned", pay);
    const up = right === q.all ? 8 : right >= q.all / 2 ? 4 : 1;
    m.rep = Math.min(100, m.rep + up);
    a.xp += 15 + right * 8;
    if (a.faction === "blue") game.meta.war.blue += 1;
    // chi ha ricevuto un buon rapporto ripara davvero
    if (right >= 3) warn(q.node, 12);
    m.report = null;
    changed(a);
    return { ok: true, data: { says: right === q.all ? "Lo leggono in piedi, tutto. Poi qualcuno dice: «Da domani si cambia.»" : right ? "Annuiscono, prendono appunti, litigano fra loro. Un buon segno." : "Ti ringraziano. Il rapporto finisce in un cassetto senza serratura.", gains: [`+${fmtCr(pay)}`, `esperienza +${15 + right * 8}`, `reputazione +${up}`, `rimedi giusti: ${right} su ${qs.length}`] } };
  }
  function judge(a: AgentDoc, m: Me, id: string): R {
    const j = m.judge;
    if (!j) return { ok: false, error: "non hai preso nessuno" };
    if (!Object.hasOwn(JUDGE, id)) return { ok: false, error: "non si può" };
    const r = residentById.get(j.pid)!;
    m.judge = null;
    const e = id === "consegna" ? { cr: 90, xp: 20, trust: -25, heat: -4 } : id === "ascolta" ? { xp: 25, trust: 12, secret: true } : { trust: 26, xp: 15 };
    const gains = block.apply(a, r, e as Parameters<typeof block.apply>[2], people.townOf(r).city);
    if (id === "consegna") { people.jail(r, 8, j.org); if (a.faction === "blue") game.meta.war.blue += 1; }
    if (id === "lascia") { a.ethics = clamp(a.ethics + 3, -100, 100); gains.push("etica +3"); (m.book.freed += 1), stat(a, "free"); warn(j.node, 8); }
    changed(a);
    return { ok: true, data: { says: id === "consegna" ? `${r.name} non dice una parola. Sulla porta si gira: «Bella torcia.»` : id === "ascolta" ? `${r.name} parla per un'ora. Quando arriva la volante, tu sai più cose di loro.` : `${r.name} si ferma un secondo sulla soglia. «Non lo dimentico.» E poi è già strada.`, gains } };
  }

  // ---------------------------------------------------------------- quello che si vede
  function runView(a: AgentDoc, m: Me): RunView | null {
    const r = m.run;
    if (!r) return null;
    const l = levelOf(r);
    const all = r.plan || r.end;
    const see = (c: number) => { const q = roomAt(l, c); return Boolean(all || (q && r.known.includes(q.id))); };
    const around = (c: number) => [c, c - 1, c + 1, c - GW, c + GW, c - GW - 1, c - GW + 1, c + GW - 1, c + GW + 1].some((k) => k >= 0 && k < l.cells.length && see(k));
    const here = roomAt(l, at(r.x, r.y));
    const name = (f: Foe) => { const w = f.who ? residentById.get(f.who)! : null; return w && (people.met(a, w.id) || f.st === "preso") ? w.name : null; };
    const showQuest = r.quest && (r.eyes || r.plan) ? r.quest.o : null;
    const f = r.caught !== null && r.mode !== "ronda" ? r.foes[r.caught]! : null;
    return {
      mode: r.mode, org: r.org, dept: r.dept, tier: r.tier, hour: r.hour, day: r.day, t: r.t, max: r.mode === "ronda" ? RONDA_T : MAX_T, x: r.x, y: r.y, a: r.a, hide: r.hide !== null, dress: r.dress, breath: r.breath, tools: r.tools,
      map: l.cells.map((ch, c) => (around(c) ? ch : " ")).join(""),
      rooms: Object.values(l.rooms).filter((q) => all || r.known.includes(q.id)).map((q) => ({ id: q.id, type: q.type, label: q.label, lit: litAt(l, r, q.cells[0]!), floor: q.floor, tint: q.tint })),
      objs: l.objs.filter((o) => see(at(o.x, o.y))).map((o) => ({ ...o, used: r.used.includes(o.i), flaw: r.flaws.some((q) => q.o === o.i && !q.seen && Math.hypot(o.x - r.x, o.y - r.y) <= 5 && los(l, r, r.x, r.y, o.x, o.y) > 0) })),
      doors: l.doors.filter((d) => around(d.c)).map((d) => ({ c: d.c, lock: d.lock, free: d.k === "porta" ? freeDoor(l, r, d.c) : false, k: d.k })),
      cams: l.cams.filter((k) => see(at(k.x, k.y))).map((k, i) => ({ x: k.x, y: k.y, a: camAngle(k, r.t), off: r.camOff > r.t || r.power > r.t || r.blind.includes(i) })),
      beams: l.beams.filter((b) => see(at(b.x0, b.y))).map((b) => ({ x0: b.x0, x1: b.x1, y: b.y, on: beamOn(b, r.t) && r.power <= r.t && r.camOff <= r.t })),
      foes: (r.end ? [] : seenFoes(l, r)).map((q) => { const w = r.foes[q.i]!.who; const p = w ? residentById.get(w)! : null; return { ...q, who: p && !q.vague ? { id: p.id, sex: p.sex } : null, name: q.vague ? null : name(r.foes[q.i]!) }; }),
      marks: r.marks, alert: Math.round(r.alert), alarm: r.alarm === null ? null : Math.max(0, r.alarm - r.t), here: here?.label ?? "la soglia", cover: r.cover?.name ?? null, safe: Math.round((1 - Math.min(1, pass(l, r, null))) * 100),
      caught: f ? { title: f.k === "cane" ? "Il cane ti ha preso per la manica" : f.k === "agente" ? "«Ferma lì. Mani in vista.»" : name(f) ? `${name(f)} ti tiene per un braccio` : "Qualcuno ti tiene per un braccio", text: f.k === "cane" ? "Non morde. Ma non molla." : r.day ? "Intorno, tutti hanno smesso di parlare." : "La torcia dritta negli occhi. Per un momento non parla nessuno.", opts: grabOpts(a, m, l, r) } : null,
      log: r.log, loot: r.loot, goals: goalsOf(r), notes: r.notes, keys: r.keys, badge: r.badge, codeKnown: r.codeKnown, eyes: r.eyes, exit: exits(l).includes(at(r.x, r.y)) ? "qui" : null, flaws: r.flaws.filter((q) => q.seen).map((q) => ({ id: q.id, label: flawById.get(q.id)!.label })),
      end: r.end, path: r.path.slice(-400), spots: r.spots, plan: r.plan, par: parOf(r.tier), quest: r.quest?.what ?? null, questAt: showQuest, wet: r.wet,
      outs: ([["main", l.entry.main], ["service", l.entry.service], ["roof", l.entry.roof]] as [Way, number][]).filter(([, c]) => see(c)).map(([k, c]) => ({ c, k })),
      acts: reach(a, m, l, r).map((x) => ({ ...x, opts: x.opts.map(({ go: _g, n: _n, ...o }) => o) })),
    };
  }
  function goalsOf(r: Run): RunView["goals"] {
    if (r.mode === "collaudo") return [{ id: "difetti", label: `Difetti annotati: ${r.flaws.filter((f) => f.seen).length} su ${r.flaws.length}`, done: r.flaws.every((f) => f.seen) }, { id: "esci", label: "Esci senza farti fermare", done: r.end?.how === "fuori" }];
    if (r.mode === "ronda") return [{ id: "ladro", label: "Prendi chi è entrato", done: r.foes.some((f) => f.st === "preso") }, { id: "alba", label: "Oppure arriva all'alba", done: r.end?.how === "alba" }];
    return [
      ...(r.quest ? [{ id: "commissione", label: r.quest.what, done: r.loot.some((x) => x.k === "commissione") }] : []),
      { id: "trofeo", label: SITE_TEXT[r.dept].trophy, done: r.loot.some((x) => x.k === "trofeo") }, { id: "contanti", label: "La cassaforte", done: r.loot.some((x) => x.k === "contanti") },
      { id: "carte", label: "Le carte riservate", done: r.loot.some((x) => x.k === "carte") }, { id: "impianto", label: "Un ponte sulla rete", done: r.loot.some((x) => x.k === "impianto") },
    ];
  }
  function settle(a: AgentDoc, m: Me) {
    if (m.job && m.job.until! < now() && m.run?.job !== m.job.id) {
      const j = m.job;
      m.job = null;
      m.rep = Math.max(0, m.rep - 2);
      if (j.pid) people.addTrust(a, j.pid, -3);
      game.out.toast(a.id, "Un incarico sul posto è scaduto", "warn");
      changed(a);
    }
    if (m.run && !m.run.end && travel.cityNow(a) !== m.run.city) finish(a, m, "rinuncia", "Hai lasciato la città prima di finire. Il palazzo è rimasto lì."), (m.run.end!.text = "Hai lasciato la città prima di finire. Il palazzo è rimasto lì.");
  }
  function view(a: AgentDoc): SiteView {
    const m = meOf(a);
    settle(a, m);
    const w = travel.where(a);
    const ok = !w.kind;
    return {
      city: w.city, aboard: !ok, night: w.hour < 7 || w.hour >= 20, hour: w.hour, sky: w.sky, places: ok && !m.run ? nodesOf(a, m, w.city).map((n) => placeRow(a, m, n)) : [], run: runView(a, m), look: block.lookOf(a.id),
      bag: { tools: m.tools, dress: m.dress, wear: m.wear }, left: Math.max(0, RUNS_DAY - (m.day.d === today() ? m.day.n : 0)), jobs: ok && !m.run ? offers(a, m, w.city).map((j) => jobOut(a, j)) : [], job: m.job ? jobOut(a, m.job) : null, rep: m.rep,
      report: m.report ? { org: m.report.org, pay: m.report.pay, qs: quiz(m) } : null, loose: m.loose.map(({ node: _n, ...x }) => x), shelf: m.shelf, judge: m.judge ? { who: people.row(a, residentById.get(m.judge.pid)!), org: m.judge.org } : null, book: m.book,
    };
  }
  game.sitePulse = (a): SitePulse => {
    const m = state.me[a.id];
    return m && ((m.run && !m.run.end) || m.job || m.loose.length || m.report || m.judge) ? { run: Boolean(m.run && !m.run.end), job: m.job?.until ?? null, loose: m.loose.length + Number(Boolean(m.report)) + Number(Boolean(m.judge)) } : null;
  };

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    if (cmd === "view") return { ok: true, data: view(a) };
    const m = meOf(a);
    settle(a, m);
    const done = (r: R): R => (r.ok ? { ...r, data: { says: "", gains: [], bad: false, ...(r.data as object), site: view(a) } } : r);
    if (cmd === "close") { if (!m.run?.end) return { ok: false, error: "non hai ancora finito" }; m.run = null; changed(a); return done({ ok: true }); }
    if (["move", "act", "pad", "tool", "send", "wait", "grab", "quit"].includes(cmd)) {
      const r = m.run;
      if (!r || r.end) return { ok: false, error: "non sei dentro nessuna sede" };
      if (cmd === "grab") return done(grab(a, m, String(p.opt ?? "")));
      if (cmd === "quit") return done(finish(a, m, r.mode === "ronda" ? "sfuggito" : r.mode === "collaudo" ? "fermato" : r.open && !r.loot.length ? "scortato" : "preso", r.mode === "ronda" ? "Posi la torcia. Qualcun altro finirà il turno." : "Ti siedi per terra e aspetti. Non ci vuole molto."));
      if (r.caught !== null) return { ok: false, error: "ti tengono per un braccio" };
      if (cmd === "move") return done(move(a, m, p));
      if (cmd === "act") return done(act(a, m, p));
      if (cmd === "pad") return done(pad(a, m, p));
      if (cmd === "tool") return done(tool(a, m, p));
      if (cmd === "send") return done(send(a, m, p));
      return done(after(a, m, linger(levelOf(r), r, clamp(Math.floor(Number(p.n) || 1), 1, 12))));
    }
    if (m.run && !m.run.end) return { ok: false, error: "prima esci di qui" };
    if (m.run?.end && cmd !== "fate" && cmd !== "judge" && cmd !== "report") m.run = null;
    if (cmd === "fate") return done(fate(a, m, p));
    if (cmd === "judge") return done(judge(a, m, String(p.what ?? "")));
    if (cmd === "report") return done(report(a, m, p));
    if (cmd === "wear") { const d = p.id === null ? null : (String(p.id) as Dress); if (d && !m.dress.includes(d)) return { ok: false, error: "non è nel tuo armadio" }; m.wear = d; changed(a); return done({ ok: true }); }
    if (cmd === "drop") { if (!m.job) return { ok: false, error: "non hai un incarico" }; if (m.job.pid) people.addTrust(a, m.job.pid, -2); m.job = null; m.rep = Math.max(0, m.rep - 2); changed(a); return done({ ok: true }); }
    const city = travel.cityNow(a);
    if (!city) return { ok: false, error: "sei in viaggio: qui non ci sono palazzi" };
    if (cmd === "buy") return done(buy(a, m, p));
    if (cmd === "job") return done(takeJob(a, m, city, String(p.id ?? "")));
    if (cmd === "scout") return done(scout(a, m, city, p));
    if (cmd === "enter") {
      const n = nodesOf(a, m, city).find((x) => x.id === p.node);
      if (!n) return { ok: false, error: "quella sede non è in questa città" };
      const way = (["main", "service", "roof"] as const).find((x) => x === p.way);
      if (!way) return { ok: false, error: "da dove?" };
      const j = m.job?.node === n.id ? m.job : null;
      return done(begin(a, m, n, j?.kind === "collaudo" ? "collaudo" : "colpo", way, j));
    }
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = meOf(a);
    if (typeof p.luck === "number") luck.set(a.id, p.luck);
    if (typeof p.day === "boolean") forced.set(a.id, p.day);
    if (p.day === null) forced.delete(a.id);
    if (typeof p.credits === "number" && Number.isFinite(p.credits)) a.credits = p.credits;
    if (typeof p.heat === "number" && Number.isFinite(p.heat)) a.heat = clamp(p.heat, 0, 90);
    if (p.tools && typeof p.tools === "object") Object.assign(m.tools, p.tools);
    if (Array.isArray(p.dress)) m.dress = p.dress.map(String).filter((d): d is Dress => DRESS_IDS.includes(d as Dress));
    if (typeof p.wear === "string" || p.wear === null) m.wear = p.wear as Dress | null;
    if (typeof p.node === "string" && Array.isArray(p.tips)) for (const t of p.tips) (m.tips[p.node] ??= {})[t as Tip] = now() + DAY;
    if (typeof p.node === "string" && typeof p.vig === "number") state.vig[p.node] = { v: p.vig, at: now() };
    if (p.run && typeof p.run === "object" && m.run) Object.assign(m.run, p.run);
    if (p.book && typeof p.book === "object") Object.assign(m.book, p.book);
    if (p.me && typeof p.me === "object") Object.assign(m, p.me);
    if (Array.isArray(p.log)) m.book.log = p.log as typeof m.book.log;
    if (Array.isArray(p.shelf)) m.shelf = p.shelf as TrophyRow[];
    if (Array.isArray(p.loose)) m.loose = p.loose as Loose[];
    if (p.job && typeof p.job === "object") { const c = travel.cityNow(a); if (c) { m.day.jobs = []; const j = offers(a, m, c).find((x) => x.kind === (p.job as { kind: string }).kind); if (j) m.job = { ...j, ...(p.job as Partial<Job>), until: now() + DAY }; } }
    if (p.late && m.job) m.job.until = now() - 1;
    if (p.fresh) (m.last = {}), (m.took = {}), (m.scouted = {}), (m.day = { d: 0, n: 0, jobs: [] });
    changed(a);
    return { ok: true, data: { me: m, level: m.run ? { ...levelOf(m.run), solid: [...levelOf(m.run).solid] } : null, right: m.report ? Object.fromEntries(quiz(m).map((q) => [q.id, q.opts.indexOf(flawById.get(q.id)!.right)])) : null, vig: typeof p.node === "string" ? vigOf(p.node) : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "site" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const [id, m] of Object.entries(state.me)) {
        if (!game.agents.has(id)) { delete state.me[id]; continue; }
        for (const k of Object.keys(m.last)) if (m.last[k]! < now() - DAY) delete m.last[k];
        for (const k of Object.keys(m.took)) if (m.took[k]! < now() - REFILL) delete m.took[k];
        for (const [k, t] of Object.entries(m.tips)) { for (const q of Object.keys(t) as Tip[]) if (t[q]! < now()) delete t[q]; if (!Object.keys(t).length) delete m.tips[k]; }
      }
      for (const k of Object.keys(state.vig)) if (vigOf(k) <= 0) delete state.vig[k];
      game.store.put("site", "state", state);
    },
    /** Per le prove. */
    state, view, nodesOf,
    /** Le sedi di una città in cui si può entrare di persona. */
    doors: (a: AgentDoc, city: string) => nodesOf(a, meOf(a), city),
    /** Una dritta su una sede, arrivata da un'altra parte (una foto, server/photo.ts). */
    tip(a: AgentDoc, node: string, t: Tip, ms: number) {
      const m = meOf(a);
      (m.tips[node] ??= {})[t] = Math.max(m.tips[node]?.[t] ?? 0, now() + ms);
      dirty = true;
    },
  };
}
export const costOf = (id: ToolId, have: number) => (id === "grimaldelli" || id === "suole" ? TOOLS[id].cost * (have + 1) : TOOLS[id].cost);
void xOf, objDef, SITES, TOOL_IDS;
