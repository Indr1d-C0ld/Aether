// La Sala d'ascolto, all'opera (regole in shared/sala.ts, reti in server/sala-gen.ts, parole in server/sala-text.ts).
// La verità di una rete resta qui: alla pagina arriva solo quello che chi gioca ha raccolto, e l'esito quando il mondo lo decide.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installSite } from "./site.ts";
import type { installAgency } from "./agency.ts";
import type { installStocks } from "./stocks.ts";
import type { installOrgs } from "./orgs.ts";
import type { installRadio } from "./radio.ts";
import type { installOnAir } from "./onair.ts";
import type { installVan } from "./van.ts";
import type { Orbit } from "./orbit.ts";
import type { Robot } from "./robot.ts";
import type { Traffic } from "./traffic.ts";
import type { Margin } from "./margin.ts";
import { fmtCr } from "../shared/rules.ts";
import { hourAtLon } from "../shared/air.ts";
import { bearingTo } from "../shared/hf.ts";
import { RESIDENTS, localDay, residentById, townByName, type Resident, type Town } from "./crowd-gen.ts";
import {
  ADVICE_IDS, ASK_IDS, ASKS, BAITS, BAIT_IDS, BAIT_MS, BOH, COFFEE, COFFEE_MS, COMMON, COST, DAY, DODGES, DODGE_IDS, FIRST, FOCUS, FOCUS_MS, FOLKS, FOLK_IDS, FORMS, FORM_IDS, H, HOURS, LESSONS, LESSON_IDS, MIN, MODES, MODE_IDS, OPEN_MAX, PARTS, PART_IDS, PICKS, ROLL_H, ROLL_W, SEND_IDS, SETS, SIGNS_OF_NEED, SLOT_IDS, WORDS, WORD_IDS, AXIS_IDS,
  clamp, degTo, fitOf, frac, handGap, handOf, mark, planById, rackOf, rankOf, repOf, tapeOf, turned, worthOf,
  type AskId, type Bear, type CaseCard, type Chain, type Claim, type DodgeId, type FolkId, type HandRow, type Joint, type LessonId, type Letter, type Mark, type Mate, type PartId, type Practice, type Proof, type SalaPulse, type SalaReply, type SalaView, type Scored, type SelfDossier, type Sign, type Station, type WordId, type BaitId, type AdviceId, type SendId,
} from "../shared/sala.ts";
import { CITY_IDS, spotOf } from "./traffic-gen.ts";
import { around, callId, callOf, fateOf, labelOf, mixed, netById, netsIn, person, truthOf, winLabel, type Net } from "./sala-gen.ts";
import { PER, drillOf } from "./sala-quiz.ts";
import { CASES } from "./sala-cases.ts";
import * as T from "./sala-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Call = { a: number; b: number | null; v: number; h: number };
type Prac = {
  id: string; opened: number; from: string; text: string; pay: number; rolls: number; roll: { n: number; marks: (Mark & { own: Call | null })[]; left: number; got: number; quiet: boolean } | null; heard: Call[]; known: number[]; cork: { form: string; boss: string | null } | null; robotic: boolean; bears: (Bear & { id: string })[]; discs: number;
  proofs: Proof[]; baits: Practice["baits"]; aware: number; ver: number; dodges: DodgeId[]; bluff: boolean; mates: Practice["mates"]; sent: Practice["sent"]; result: Practice["result"]; seen: boolean; q: { kind: "mano"; op: number; right: number } | { kind: "disco"; right: number[] } | null; miss: number;
};
type Me = {
  open: boolean; focus: { v: number; at: number }; coffee: number; chain: Chain; owned: PartId[]; pracs: Prac[]; past: Prac[]; skip: string[]; seen: string[]; why: Record<string, string>; hands: Record<string, { n: number; at: number; city: string }>; bare: number; mates: Record<string, [number, number]>; curve: Partial<Record<WordId, [number, number]>>;
  lessons: LessonId[]; drill: { lesson: LessonId; n: number; salt: string } | null; keys: string[]; claimed: string[]; arc: string[]; joint: { w: number; bear: string | null; guess: string | null; paid: boolean }; self: (SelfDossier & { seen: boolean }) | null; selfAt: number; pts: number; rep: number; n: number; hint: number; book: Record<string, number>; log: SalaView["log"];
};
const now = () => Date.now(), dev = () => process.env.AETHER_DEV === "1";
const pick = <X>(l: readonly X[]): X => l[Math.floor(Math.random() * l.length)]!;
const from = <X>(l: readonly X[], s: string): X => l[mark(s) % l.length]!;
const isIn = <X extends string>(l: readonly X[], k: unknown): k is X => typeof k === "string" && (l as readonly string[]).includes(k);
const fill = (t: string, o: Record<string, string | number>) => t.replace(/\{(\w)\}/g, (_, k: string) => String(o[k] ?? ""));
const weekNow = (ms = now()) => Math.floor((ms - 4 * DAY) / (7 * DAY)), weekEnd = (k: number) => (k + 1) * 7 * DAY + 4 * DAY;
const COMPASS = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
const folkOf = (r: Resident): FolkId | null => FOLK_IDS.find((f) => FOLKS[f].trades.includes(r.trade.id)) ?? null;
const r1 = (n: number) => Math.round(n * 10) / 10;

export function installSala(game: Game, w: { margin: Margin; crowd: ReturnType<typeof installCrowd>; shops: ReturnType<typeof installShops>; travel: ReturnType<typeof installTravel>; site: ReturnType<typeof installSite>; agency: ReturnType<typeof installAgency>; stocks: ReturnType<typeof installStocks>; orgs: ReturnType<typeof installOrgs>; radio: ReturnType<typeof installRadio>; onair: ReturnType<typeof installOnAir>; van: ReturnType<typeof installVan>; orbit: Orbit; robot: Robot; traffic: Traffic }) {
  const people = w.crowd.api, mine = new Map<string, Me>(), dirty = new Set<string>();
  const world: { w: number; bears: { city: string; aid: string }[] } = { w: 0, bears: [], ...(game.store.get<{ w: number; bears: { city: string; aid: string }[] }>("sala", "world") ?? {}) }; let worldDirty = false;
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n > 0) game.bump(a, `ls:${k}`, n); };
  const first = (a: AgentDoc, k: string) => { if (a.counters[`ls:${k}`] === undefined) stat(a, k); };
  const peak = (a: AgentDoc, k: string, n: number) => { const c = a.counters[`ls:${k}`] ?? 0; if (n > c) game.bump(a, `ls:${k}`, n - c); };
  const cash = (a: AgentDoc, n: number) => { a.credits += n; if (n > 0) game.bump(a, "earned", n); return `${n < 0 ? "−" : "+"}${fmtCr(Math.abs(n))}`; };
  const xp = (a: AgentDoc, n: number) => { a.xp += n; return `+${n} XP`; };
  const count = (m: Me, k: string, n = 1) => { m.book[k] = (m.book[k] ?? 0) + n; };
  const write = (m: Me, text: string) => { m.log.unshift({ at: now(), text }), (m.log.length = Math.min(m.log.length, 40)); };
  const touch = (a: AgentDoc) => { dirty.add(a.id), game.touch("agent", a.id), game.dirty.add(a.id); };
  const points = (a: AgentDoc, m: Me, n: number) => { const r = rankOf(m.pts); m.pts += n; if (rankOf(m.pts) > r) stat(a, "rank", rankOf(m.pts) - r); };
  const fame = (a: AgentDoc, m: Me, n: number) => { m.rep = Math.max(0, m.rep + n); peak(a, "rep", m.rep); return n > 0 ? `+${n} di fiducia` : `−${-n} di fiducia`; };
  const blank = (): Me => ({ open: false, focus: { v: FOCUS, at: now() }, coffee: 0, chain: { ...FIRST }, owned: Object.values(FIRST), pracs: [], past: [], skip: [], seen: [], why: {}, hands: {}, bare: 0, mates: {}, curve: {}, lessons: [], drill: null, keys: [], claimed: [], arc: [], joint: { w: 0, bear: null, guess: null, paid: false }, self: null, selfAt: 0, pts: 0, rep: 0, n: 0, hint: 0, book: {}, log: [] });
  function meOf(a: AgentDoc): Me { let m = mine.get(a.id); if (!m) mine.set(a.id, (m = { ...blank(), ...(game.store.get<Partial<Me>>("sala", a.id) ?? {}) })); return m; }
  const homeOf = (a: AgentDoc): Town => w.shops.home(a), here = (a: AgentDoc): Town => townByName.get(w.travel.cityNow(a) ?? "") ?? homeOf(a);
  const hourIn = (city: string, ms: number) => hourAtLon(spotOf(city).lon, ms);
  const focusOf = (m: Me, ms = now()) => Math.min(Math.max(FOCUS, m.focus.v), m.focus.v + Math.max(0, Math.floor((ms - m.focus.at) / FOCUS_MS)));
  function spend(m: Me, n: number): string | null { const ms = now(), v = focusOf(m, ms); if (v < n) return "serve più attenzione: riposa un po', o fatti un caffè"; const left = v >= FOCUS ? 0 : (ms - m.focus.at) % FOCUS_MS; m.focus = { v: v - n, at: ms - left }; return null; }

  // ---------------------------------------------------------------- la catena
  function lentOf(a: AgentDoc): PartId[] {
    const rg = w.radio.state.me[a.id]?.gear, orb = a.counters["ob:open"] !== undefined || w.orbit.meOf(a).gear.length ? (w.orbit.meOf(a).gear as string[]) : [], tf = w.traffic.meOf(a).gear as string[];
    return PART_IDS.filter((p) => { const l = PARTS[p].lent; if (!l) return false; const [room, what] = l.split(":") as [string, string]; if (room === "etere") return what.startsWith("rx") ? (rg?.rx ?? 0) >= Number(what.slice(2)) : Boolean((rg?.ants as string[] | undefined)?.includes(what)); return (room === "orbite" ? orb : tf).includes(what); });
  }
  const hasPart = (a: AgentDoc, m: Me, p: PartId) => m.owned.includes(p) || lentOf(a).includes(p);

  // ---------------------------------------------------------------- le buste
  function citiesOf(a: AgentDoc, ms = now()): string[] { const home = homeOf(a).city, now2 = here(a).city, d = Math.floor(ms / DAY), near = [...new Set(around(home).map((r) => r.city))].filter((c) => c !== home && c !== now2); return [...new Set([home, now2, ...mixed(near, `sala:giro:${a.id}:${d}`).slice(0, 2)])]; }
  const seedOf = (a: AgentDoc, n: Net) => `busta:${n.id}:${a.id}`;
  function payOf(n: Net): number { const k = frac(`paga:${n.id}`); return Math.round(((n.size === "grande" ? 620 : 150) + k * (n.size === "grande" ? 380 : 110) + (n.grade - 1) * (n.size === "grande" ? 120 : 45)) / 10) * 10; }
  function ownHand(m: Me, z: string) { return m.n >= 12 && frac(`${z}:mia`) < 0.05; }
  function letterText(a: AgentDoc, m: Me, n: Net): { from: string; text: string } { const z = seedOf(a, n), who = frac(`${z}:chi`) < 0.5 ? T.FROM.any : a.faction === "blue" ? T.FROM.blue : T.FROM.red, text = fill(from(n.size === "grande" ? T.ASK_BIG : T.ASK_SMALL, `${z}:t`), { c: n.city }); return ownHand(m, z) ? { from: "Casella 19", text: `${text}\n${from(T.LETTER_OWN, z)}` } : { from: from(who, `${z}:w`), text }; }
  const signsOf = (n: Net) => AXIS_IDS.filter((k) => n.need[k] >= 0.62).map((k) => SIGNS_OF_NEED[k]);
  function lettersOf(a: AgentDoc, m: Me, ms = now()): Letter[] { const had = new Set([...m.pracs, ...m.past].map((p) => p.id)), rack = rackOf(m.chain); return citiesOf(a, ms).flatMap((c) => netsIn(c, ms)).filter((n) => !had.has(n.id) && !m.skip.includes(n.id) && n.close - ms > (n.size === "grande" ? 20 * H : 2 * H)).map((n) => ({ id: n.id, city: n.city, size: n.size, ...letterText(a, m, n), pay: payOf(n), until: n.close, sample: MODES[n.mode].sign, mode: n.mode, grade: n.grade, signs: signsOf(n), fit: fitOf(rack, n.need), mine: n.city === homeOf(a).city })); }

  // ---------------------------------------------------------------- tre colleghi, sempre quelli
  function matesOf(a: AgentDoc): { r: Resident; k: (typeof T.MATE_KINDS)[number] }[] { const l = mixed(around(homeOf(a).city).slice(0, 24), `colleghi:${a.id}`, (r) => r.id); return T.MATE_KINDS.map((k, i) => ({ r: l[i]!, k })); }
  function guessOf(n: Net, r: Resident, kind: string, aware: number): { ask: AskId; opts: string[]; word: WordId } {
    const z = `stima:${n.id}:${r.id}`, ask = ASK_IDS[mark(z) % 4]!, truth = truthOf(n, fateOf(n, aware))[ask], opts = n.asks.find((x) => x.id === ask)!.opts.map((o) => o.id), others = mixed(opts.filter((o) => o !== truth), z), right = frac(`${z}:g`) < (kind === "sicuro" ? 0.46 : kind === "incerto" ? 0.82 : 0.74);
    return kind === "orecchio" ? { ask, opts: mixed(right ? [truth, others[0]!] : others.slice(0, 2), `${z}:o`), word: "molto" } : { ask, opts: [right ? truth : others[0]!], word: kind === "sicuro" ? (frac(`${z}:p`) < 0.7 ? "certo" : "molto") : frac(`${z}:p`) < 0.5 ? "pari" : "probabile" };
  }

  // ---------------------------------------------------------------- quello che si è raccolto
  const isBoard = (p: Prac) => p.id.endsWith(":2") && frac(`${p.id}:sughero`) < 0.12 && p.heard.length >= 8;
  const idOf = (n: Net, p: Prac, c: { op: number; v: number }) => (p.known.includes(c.op) ? callId(n, c.op, 9) : callId(n, c.op, c.v));
  function nameOfOp(a: AgentDoc, m: Me, r: Resident): string | null { const h = m.hands[r.id]; return (h && h.n >= 2) || people.met(a, r.id) ? r.name : null; }
  function stationsOf(a: AgentDoc, m: Me, n: Net, p: Prac): Station[] {
    const out = new Map<string, Station>(), add = (op: number, v: number) => { const id = idOf(n, p, { op, v }), known = p.known.includes(op); if (out.has(id)) { if (known) out.get(id)!.name = callOf(n, op, p.ver); return; } const r = known ? person(n, op) : null, name = r ? nameOfOp(a, m, r) : null; out.set(id, { id, name: callOf(n, op, known ? p.ver : v), known, who: r ? (name ?? r.trade.label) : null, pid: name ? r!.id : null, folk: r ? folkOf(r) : null }); };
    if (n.noise) { if (p.heard.length) out.set("solo", { id: "solo", name: callOf(n, 0, 0), known: false, who: null, pid: null, folk: null }); return [...out.values()]; }
    for (const c of p.heard) { add(c.a, c.v); if (c.b !== null) add(c.b, c.v); } if (isBoard(p)) out.set("s0", { id: "s0", name: callOf(n, 40, 0), known: false, who: null, pid: null, folk: null }); return [...out.values()];
  }
  const heardOf = (n: Net, p: Prac) => p.heard.map((c, i) => ({ id: `h${i}`, a: n.noise ? "solo" : idOf(n, p, { op: c.a, v: c.v }), b: c.b === null ? null : idOf(n, p, { op: c.b, v: c.v }), hour: r1(c.h) }));
  const edgesIn = (p: Prac) => new Set(p.heard.filter((c) => c.b !== null).map((c) => `${c.a}>${c.b}`));
  const enough = (n: Net) => Math.max(3, Math.ceil(n.edges.length * (n.size === "grande" ? 0.6 : 0.7)));
  function proof(a: AgentDoc, p: Prac, x: Proof): boolean { if (p.proofs.some((q) => q.id === x.id)) return false; p.proofs.push(x), stat(a, "proof"); return true; }

  // ---------------------------------------------------------------- i punti da cui si prende la direzione
  type Post = Practice["posts"][number];
  function postsOf(a: AgentDoc, m: Me, n: Net, p: Prac): Post[] {
    const l: Omit<Post, "done" | "x" | "y">[] = [], home = homeOf(a).city, folk = RESIDENTS.filter((r) => r.city === n.city), sharp = m.chain.antenna === "direttiva" || m.chain.antenna === "spira" ? 0.8 : 1;
    if (n.city === home) l.push({ id: "casa", label: "Il tetto di casa", note: "Freddo, ma tuo.", wide: 15, cost: COST.bear });
    for (const r of w.traffic.meOf(a).roofs.filter((q) => q.until > now() && (q.id.startsWith(`n:${CITY_IDS.indexOf(n.city)}:`) || q.id === `f:${CITY_IDS.indexOf(n.city)}`)).slice(0, 3)) l.push({ id: r.id, label: "Un tetto del Traffico", note: "L'antenna è già montata: basta girarla.", wide: 10, cost: COST.bear });
    mixed(folk, `balconi:${n.id}`, (r) => r.id).slice(0, 3).forEach((r, i) => l.push({ id: `b:${r.id}`, label: `Il balcone di ${r.name}`, note: people.met(a, r.id) ? "Ti conosce: ti presta anche una sedia." : "Non chiede perché. Chiede se resti a cena.", wide: people.met(a, r.id) ? 12 : 15 + i * 2, cost: COST.bear }));
    if (w.van.ready(a, n.city)) l.push({ id: "furgone", label: "Il furgone, dal lato buio", note: "Preciso, ma prima o poi qualcuno si affaccia.", wide: 6, cost: COST.bear });
    const turn = frac(`punti:${n.id}`) * 6.28; return l.map((q, i) => { const g = turn + i * 2.4; return { ...q, wide: Math.round(q.wide * sharp), x: r1(Math.sin(g) * 9.2), y: r1(Math.cos(g) * 9.2), done: p.bears.some((b) => b.id === q.id) }; });
  }
  const discAll = (n: Net) => (n.noise ? 2 : n.size === "grande" ? 3 : 2);

  function pracView(a: AgentDoc, m: Me, p: Prac): Practice {
    const n = netById(p.id)!, over = Boolean(p.result);
    return {
      id: p.id, city: n.city, size: n.size, from: p.from, text: p.text, pay: p.pay, opened: p.opened, until: n.close, mode: n.mode, sample: MODES[n.mode].sign, grade: n.grade, signs: signsOf(n), fit: fitOf(rackOf(m.chain), n.need), heard: heardOf(n, p), stations: stationsOf(a, m, n, p), rolls: p.rolls, roll: p.roll ? { n: p.roll.n, left: p.roll.left, quiet: p.roll.quiet, marks: p.roll.marks.map(({ own: _, ...x }) => x) } : null,
      cork: p.cork as Practice["cork"], robotic: p.robotic, spots: n.spots, bears: p.bears.map(({ id: _, ...b }) => b), posts: over ? [] : postsOf(a, m, n, p), discs: p.discs, discAll: discAll(n), asks: n.asks, proofs: p.proofs.map((q, i) => ({ ...q, id: `f${i}` })), baits: p.baits.map((b) => (b.at > now() ? { ...b, done: null } : b)), aware: Math.round(p.aware), dodges: p.dodges.filter((d) => d !== "finta" || over), mates: p.mates, sent: p.sent, due: n.reveal, result: p.result, fresh: over && !p.seen,
    };
  }

  // ---------------------------------------------------------------- la ricerca di tutti
  const JOINT_NEED = 12;
  function jointOf(k: number) { const z = `comune:${k}`, src = CITY_IDS[mark(z) % CITY_IDS.length]!, far = mixed(CITY_IDS.filter((c) => c !== src), z), opts = [src]; for (const c of far) if (opts.length < 6 && opts.every((o) => Math.abs(spotOf(o).lon - spotOf(c).lon) > 14 || Math.abs(spotOf(o).lat - spotOf(c).lat) > 14)) opts.push(c); const eyes = mixed(CITY_IDS.filter((c) => !opts.includes(c)), `${z}:occhi`).slice(0, 8), t = T.JOINT[mark(`${z}:t`) % T.JOINT.length]!; return { src, opts: mixed(opts, `${z}:o`), eyes, what: t[0]!, story: t[1]! }; }
  const jointLine = (k: number, city: string, who: string, you: boolean, src: string) => { const s = spotOf(city), wide = 9; return { city, lat: s.lat, lon: s.lon, wide, who, you, deg: Math.round((bearingTo(s, spotOf(src)) + (frac(`riga:${k}:${city}`) - 0.5) * wide * 1.5 + 360) % 360) }; };
  function jointView(a: AgentDoc, m: Me, ms = now()): Joint {
    const k = weekNow(ms), j = jointOf(k), start = weekEnd(k - 1), lines: Joint["lines"] = []; j.eyes.forEach((c, i) => { if (ms > start + (6 + i * 20) * H) lines.push(jointLine(k, c, from(RESIDENTS.filter((r) => r.city === c), `occhio:${k}`).name, false, j.src)); });
    if (world.w === k) for (const b of world.bears) if (!lines.some((l) => l.city === b.city)) lines.push(jointLine(k, b.city, b.aid === a.id ? "Tu" : `@${game.agents.get(b.aid)?.handle ?? "…"}`, b.aid === a.id, j.src));
    const own = m.joint.w === k ? m.joint : { bear: null, guess: null }, done = lines.length >= JOINT_NEED; return { week: k, until: weekEnd(k), what: j.what, lines, opts: j.opts.map((c) => ({ city: c, lat: spotOf(c).lat, lon: spotOf(c).lon })), mine: { bear: Boolean(own.bear), guess: own.guess }, hands: lines.length, need: JOINT_NEED, answer: done ? j.src : null, got: done && own.guess === j.src, story: done ? j.story : null };
  }
  function settleJoint(a: AgentDoc, m: Me): void { const o = m.joint; if (!o.w || o.paid || !o.guess) return; const cur = weekNow(), j = jointOf(o.w); if (o.w === cur && !jointView(a, m).answer) return; o.paid = true; stat(a, "joint"); if (o.guess === j.src) { stat(a, "jointright"), points(a, m, 8); const c = cash(a, 260); fame(a, m, 5), write(m, `Ricerca comune: era a ${j.src}, e l'avevi detto. ${c}.`); } else write(m, `Ricerca comune: era a ${j.src}. ${j.story}`); touch(a); }

  // ---------------------------------------------------------------- quello che si scrive di chi ascolta
  function selfOf(a: AgentDoc, m: Me): SelfDossier {
    const b = m.book, lines: SelfDossier["lines"] = [], add = (text: string, p: number) => lines.push({ text, word: WORD_IDS.reduce((x, y) => (Math.abs(WORDS[y].p - p) < Math.abs(WORDS[x].p - p) ? y : x)) }), hrs = [0, 1, 2, 3].map((i) => b[`ora${i}`] ?? 0), all = Math.max(1, hrs.reduce((x, y) => x + y, 0)), top = hrs.indexOf(Math.max(...hrs)) as 0 | 1 | 2 | 3;
    add(fill(T.SELF.hour, { h: HOURS[top].label }), 0.4 + (hrs[top]! / all) * 0.55); add(fill(T.SELF.home, { c: homeOf(a).city }), 0.95); const cr = m.curve.certo ?? [0, 0]; if (cr[0] >= 3) add(cr[1] / cr[0] < 0.8 ? T.SELF.sure : T.SELF.shy, cr[1] / cr[0] < 0.8 ? 0.85 : 0.5); if (b.boh) add(T.SELF.boh, 0.85); if ((b.grandi ?? 0) >= 2) add(T.SELF.big, 0.7); if (b.apparecchi) add(T.SELF.noise, 0.7); if (b.esche) add(T.SELF.bait, 0.85); if (b.furgone) add(T.SELF.van, 0.85); const hn = Object.keys(m.hands).length; if (hn) add(hn === 1 ? "Riconosce una mano. La ricorda meglio di una faccia." : fill(T.SELF.hands, { n: hn }), 0.95); if (b.gatto) add(T.SELF.cat, 0.95); if (b.caffe) add(T.SELF.coffee, 0.95); if (b.gentile) add(T.SELF.kind, 0.7);
    const l = lines.slice(0, 2).concat(mixed(lines.slice(2), `profilo:${a.id}:${m.n}`, (x) => x.text).slice(0, 4)), g = w.margin.meOf(a).gone, clock = (ms: number) => { const h = hourIn(homeOf(a).city, ms); return `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`; }; if (g) l.push({ text: fill(T.SELF.gone, { a: clock(g[0]), b: clock(g[1]) }), word: "certo" }); l.push({ text: T.SELF.last, word: "pari" }); return { at: now(), lines: l, note: from(T.SELF_NOTE, `${a.id}:${m.n}`) };
  }

  const cardsOf = (m: Me) => m.arc.map((id) => CASES.find((c) => c.id === id)).filter((c): c is CaseCard => Boolean(c));
  function handsOf(a: AgentDoc, m: Me): HandRow[] {
    const l: HandRow[] = Object.entries(m.hands).map(([pid, h]): HandRow | null => { const r = residentById.get(pid); return r ? { pid, name: nameOfOp(a, m, r), trade: r.trade.label, folk: folkOf(r), tape: tapeOf(handOf(pid), "quaderno", pid), n: h.n, at: h.at, city: h.city } : null; }).filter((x): x is HandRow => Boolean(x)).sort((x, y) => y.at - x.at);
    if (m.bare && l.length) { const len = Math.min(...l.map((x) => x.tape.length)), tape = Array.from({ length: len }, (_, i) => r1(l.reduce((s, x) => s + x.tape[i]!, 0) / l.length)); l.splice(Math.min(3, l.length), 0, { pid: "", name: null, trade: T.HAND_BARE, folk: null, tape, n: l.length, at: m.bare, city: homeOf(a).city }); } return l;
  }
  function view(a: AgentDoc): SalaView {
    const m = meOf(a), ms = now(), home = homeOf(a), rack = rackOf(m.chain), f = focusOf(m, ms);
    return {
      now: ms, open: m.open, home: home.city, hour: hourIn(home.city, ms), w: people.airNow(home).w, credits: a.credits, side: a.faction === "blue" ? "blue" : "red", focus: f, focusAt: f >= FOCUS ? 0 : m.focus.at + (f - m.focus.v + 1) * FOCUS_MS, coffee: m.coffee + COFFEE_MS, chain: m.chain, owned: m.owned, lent: m.open ? lentOf(a) : [], rack, letters: m.open ? lettersOf(a, m, ms) : [], practices: m.pracs.map((p) => pracView(a, m, p)), past: m.past.map((p) => pracView(a, m, p)),
      mates: matesOf(a).map(({ r, k }): Mate => { const s = m.mates[r.id] ?? [0, 0]; return { pid: r.id, name: r.name, trade: r.trade.label, note: k.note, say: k.say, right: s[0], n: s[1] }; }), hands: handsOf(a, m), joint: jointView(a, m, ms), self: m.self ? { at: m.self.at, lines: m.self.lines, note: m.self.note, fresh: !m.self.seen } : null, robot: Boolean(w.robot.meOf(a).open) && m.hint < ms - 8 * H, warm: m.n >= 5 && frac(`sedia:${a.id}:${Math.floor(ms / (5 * H))}`) < 0.06, why: m.why,
      curve: WORD_IDS.map((x) => ({ word: x, n: m.curve[x]?.[0] ?? 0, right: m.curve[x]?.[1] ?? 0 })), lessons: m.lessons, keys: m.keys, claimed: m.claimed, arc: cardsOf(m), arcAll: CASES.length, pts: m.pts, rank: rankOf(m.pts), rep: m.rep, repRank: repOf(m.rep), book: m.book, log: m.log, roofs: w.traffic.meOf(a).roofs.filter((r) => r.until > ms).length,
    };
  }
  function addKeys(a: AgentDoc, m: Me, keys: string[]): string[] { let n = 0; for (const k of keys) if (!m.keys.includes(k) && SETS.some((s) => s.need.includes(k))) m.keys.push(k), (n += 1); if (n) stat(a, "square", n), points(a, m, n); for (const s of SETS) if (!m.claimed.includes(s.id) && keys.some((k) => s.need.includes(k)) && s.need.every((k) => m.keys.includes(k))) first(a, `full:${s.id}`); return n ? [n === 1 ? "una casella in più nelle serie" : `${n} caselle in più nelle serie`] : []; }
  function gotCase(a: AgentDoc, m: Me): CaseCard | null { const l = CASES.filter((c) => !m.arc.includes(c.id)); if (!l.length) return null; const c = pick(l); m.arc.push(c.id), stat(a, "case"); return c; }

  // ---------------------------------------------------------------- se ne accorgono
  function wary(a: AgentDoc, m: Me, n: Net, p: Prac, k: number): string | null {
    if (n.noise) return null; p.aware = clamp(p.aware + k * (0.5 + n.care), 0, 100); let says: string | null = null;
    for (const d of DODGE_IDS) if (p.aware >= DODGES[d].at && !p.dodges.includes(d)) { p.dodges.push(d), stat(a, "dodge"), addKeys(a, m, [`d:${d}`]); if (d === "nomi") p.ver += 1; if (d === "finta") p.bluff = true; says = T.DODGE[d]; if (d !== "finta") write(m, says); } return says;
  }
  /** Una prova che qualcuno ha lasciato apposta. Torna tutto, tranne un particolare. */
  function bluff(a: AgentDoc, n: Net, p: Prac, how: "ora" | "messaggio"): void { if (!p.bluff || !n.reason) return; p.bluff = false; const odd = from(T.ODDS, `${n.id}:stona`), z = `${n.id}:falsa`; if (how === "ora") { const h = ((n.reason.hour + 1 + (mark(z) % 3)) % 4) as 0 | 1 | 2 | 3; proof(a, p, { id: "x:ora", ask: "chi", text: HOURS[h].what, strong: true, odd }); } else { const o = n.asks[2]!.opts.filter((x) => x.id !== n.plan!.id && x.id !== "niente"), l = from(o, z); proof(a, p, { id: "x:cosa", ask: "cosa", text: fill(T.MSG_WHAT, { m: planMsg(l.id) }), strong: true, odd }); } }
  const planMsg = (id: string) => REASON_PLANS.get(id) ?? "";

  // ---------------------------------------------------------------- la notte sul rotolo
  function rollOf(a: AgentDoc, m: Me, n: Net, p: Prac): NonNullable<Prac["roll"]> {
    const ms = now(), z = `rotolo:${p.id}:${a.id}:${p.rolls}`, fit = fitOf(rackOf(m.chain), n.need), day = localDay(townByName.get(n.city)!.x, ms), quiet = m.n >= 3 && frac(`bianco:${n.city}:${day}`) < 0.012 && !m.book[`bianco:${day}`]; if (quiet) { m.book[`bianco:${day}`] = 1; return { n: p.rolls, marks: [], left: 0, got: 0, quiet: true }; }
    const half = p.dodges.includes("silenzio") ? 0.6 : 1, own = n.noise ? 0 : Math.max(2, Math.round((3 + fit * 5) * half)), base = MODES[n.mode].sign, jit = (s: Sign, k: string): Sign => (fit > 0.8 || frac(k) < fit ? s : { ...s, w: Math.max(1, s.w + (frac(`${k}w`) < 0.5 ? -1 : 1)), h: Math.max(1, s.h + (frac(`${k}h`) < 0.5 ? -1 : 1)) }), out: NonNullable<Prac["roll"]>["marks"] = [];
    const y0 = 20 + frac(`${n.id}:banda`) * (ROLL_H - 40), hop = n.need.band > 0.6, put = (h: number, y: number, sign: Sign, ink: number, call: Call | null) => out.push({ id: out.length, x: Math.round(clamp(h / 24) * (ROLL_W - 14) + 5), y: Math.round(clamp(y, 6, ROLL_H - 12)), sign, ink: Math.round(ink * 100) / 100, own: call });
    if (n.noise) { const step = n.noise.every * 0.25, at = frac(`${n.id}:parte`) * step; for (let h = at; h < 24; h += step) if (fit > 0.5 || frac(`${z}:${h}`) < 0.55 + fit * 0.6) put(h, y0, base, 0.35 + fit * 0.6, { a: 0, b: null, v: 0, h }); }
    else { const seen = edgesIn(p), fresh = mixed(n.edges.filter(([x, y]) => !seen.has(`${x}>${y}`)), z, String), old = mixed(n.edges, `${z}:v`, String); let i = 0; for (let k = 0; k < own; k += 1) { const e = frac(`${z}:n${k}`) < 0.72 && fresh[i] ? fresh[i++]! : old[k % old.length]!, h = (n.hours[(k + p.rolls * 5) % 12]! + (frac(`${z}:h${k}`) - 0.5) * 1.2 + 24) % 24; put(h, hop ? 14 + frac(`${z}:y${k}`) * (ROLL_H - 28) : y0 + (frac(`${z}:y${k}`) - 0.5) * 34, jit(base, `${z}:j${k}`), 0.3 + fit * 0.55 + frac(`${z}:i${k}`) * 0.15, { a: e[0], b: e[1], v: p.ver, h }); } }
    const other = mixed(MODE_IDS.filter((x) => x !== n.mode), `${z}:altri`), k = Math.round(22 + (1 - fit) * 14); for (let i = 0; i < k; i += 1) put(frac(`${z}:dx${i}`) * 24, 8 + frac(`${z}:dy${i}`) * (ROLL_H - 20), MODES[other[mark(`${z}:dk${i}`) % 7]!].sign, 0.25 + frac(`${z}:di${i}`) * 0.75, null);
    const l = mixed(out, `${z}:ordine`, (x) => String(x.id)).map((x, i) => ({ ...x, id: i })); return { n: p.rolls, marks: l, left: Math.min(PICKS, out.filter((x) => x.own).length), got: 0, quiet: false };
  }
  /** Che cosa dicono le chiamate raccolte finora. */
  function readCalls(a: AgentDoc, n: Net, p: Prac): string | null {
    if (n.noise) { if (p.heard.length >= 3) proof(a, p, { id: "solo", ask: "chi", text: T.ALONE, strong: false }); if (p.heard.length >= 5 && !p.robotic) { p.robotic = true, stat(a, "robotic"), proof(a, p, { id: "puntuale", ask: "chi", text: T.ROBOT_ROLL, strong: true }); return T.ROBOT_ROLL; } return null; }
    if (p.heard.length >= 5 && !p.proofs.some((x) => x.id === "ora")) { bluff(a, n, p, "ora"); const h = n.reason!.hour, [x, y] = HOURS[h].at; if (p.heard.filter((c) => c.h >= x - 0.7 && c.h <= y + 0.7).length >= p.heard.length * 0.5) { proof(a, p, { id: "ora", ask: "chi", text: HOURS[h].what, strong: false }); return HOURS[h].what; } } return null;
  }

  // ---------------------------------------------------------------- com'è andata
  const STAR_AT = [-60, 40, 110, 200, 300];
  function settle(a: AgentDoc, m: Me, p: Prac): void {
    if (p.result || !p.sent) return; const n = netById(p.id)!, fate = fateOf(n, p.aware), truth = truthOf(n, fate), lines: Scored[] = ASK_IDS.map((ask) => { const c = p.sent!.claims[ask], right = c ? c.opt === truth[ask] : null; return { ask, claim: c, right, truth: truth[ask], worth: c ? worthOf(c.word, right!) : BOH }; }), total = Math.round(lines.reduce((s, l) => s + l.worth * ASKS[l.ask].weight, 0)), stars = STAR_AT.reduce((s, x) => s + Number(total >= x), 0), gains: string[] = [], keys: string[] = [], to = p.sent.to, adv = p.sent.advice, ok = (k: AskId) => { const l = lines.find((x) => x.ask === k)!; return Boolean(l.claim && (l.right ? WORDS[l.claim.word].p > 0.5 : false)); };
    let trust = 0, seen = 0; for (const l of lines) { if (!l.claim) { stat(a, "boh"), count(m, "boh"); continue; } const c = (m.curve[l.claim.word] ??= [0, 0]); c[0] += 1; if (l.right) c[1] += 1; seen += 1; const q = p.proofs.find((x) => x.id === l.claim!.proof); trust += !q ? 0.85 : q.id.startsWith("x:") ? 0.6 : q.ask !== l.ask ? 0.75 : q.strong ? 1.2 : 1; if (q?.id.startsWith("x:")) stat(a, "fooled"); if (l.right) { stat(a, "right"), stat(a, `q_${l.ask}`); if (l.claim.word === "certo") stat(a, "sure"); if (WORDS[l.claim.word].p > 0.5) keys.push(`q:${l.ask}`); keys.push(`w:${l.claim.word}`); } else if (l.claim.word === "certo") stat(a, "oops"); if (!l.right && WORDS[l.claim.word].p < 0.5) keys.push(`w:${l.claim.word}`); }
    trust = seen ? trust / seen : 0.8; if (!p.proofs.some((x) => x.id.startsWith("x:"))) void 0; else if (!lines.some((l) => l.claim?.proof?.startsWith("x:"))) stat(a, "unfooled");
    for (const [i, g] of Object.entries(p.mates)) { const s = (m.mates[i] ??= [0, 0]); s[1] += 1; if (g.opts.includes(truth[g.ask])) s[0] += 1; const l = lines.find((x) => x.ask === g.ask)!; if (l.right && l.claim && WORDS[l.claim.word].p > 0.5 && !g.opts.includes(truth[g.ask])) stat(a, "outdid"); }
    const base = p.pay * [0, 0.2, 0.5, 0.8, 1, 1.25][stars]! * trust; if (to !== "cassetto" && base >= 1) gains.push(cash(a, Math.round(base * (to === "altrove" ? 1.5 : adv === "avvisa" ? 0.6 : 1)))); if (to === "cliente") gains.push(fame(a, m, [-4, -1, 1, 3, 6, 10][stars]! * (n.size === "grande" ? 2 : 1) || 1)); if (to === "altrove") { stat(a, "elsewhere"); if (frac(`voce:${p.id}:${a.id}`) < 0.4) stat(a, "leak"), gains.push(fame(a, m, -8)), write(m, T.LEAK); } if (to === "cassetto") stat(a, "drawer");
    gains.push(xp(a, (n.size === "grande" ? 60 : 24) + stars * (n.size === "grande" ? 30 : 12))); points(a, m, 2 + stars * (n.size === "grande" ? 3 : 1)); stat(a, "done"), count(m, "chiuse"), (m.n += 1), stat(a, `star${stars}`); if (stars >= 4) stat(a, "good"); if (n.size === "grande") stat(a, "bigdone"), count(m, "grandi"); peak(a, "score", Math.max(0, total)); m.book.fila = stars >= 4 ? (m.book.fila ?? 0) + 1 : 0; peak(a, "row", m.book.fila); first(a, `at:${n.city}`), peak(a, "cities", Object.keys(a.counters).filter((k) => k.startsWith("ls:at:")).length);
    const chi = ok("chi"), dove = ok("dove"); let end = n.noise ? n.noise.end : fate.off ? T.OFF : `${n.reason!.end}${fate.swap ? `\n${T.SWAP}` : ""}${fate.win !== n.win ? `\n${T.SLIP}` : ""}`; if (n.noise) { if (chi) stat(a, "noise"), count(m, "apparecchi"), keys.push(`n:${n.noise.id}`); end += `\n${chi ? T.NOISE_OK : T.NOISE_BAD}`; } else { if (chi) keys.push(`r:${n.reason!.id}`), first(a, `reason:${n.reason!.id}`); if (fate.off) stat(a, "calledoff"); }
    if (dove) keys.push(`p:${n.spot}`); if (stars >= 3) keys.push(`m:${n.mode}`, `g:${n.grade}`, `a:${adv}`, ...(n.noise ? ["s:1"] : n.ops.length === 4 ? ["s:4"] : n.ops.length >= 10 ? ["s:10"] : [])), stat(a, `mode_${n.mode}`), first(a, `grade:${n.grade}`);
    if (to !== "cassetto") {
      stat(a, `adv_${adv}`); if (chi && dove && !n.noise) { end += `\n${T.AFTER[adv]}`; const l = p.known.map((o) => person(n, o)); if (adv === "avvisa") for (const r of l.slice(0, 4)) people.meet(a, r.id, 4); if (adv === "conosci") { for (const r of l.slice(0, 3)) people.meet(a, r.id, 8), gains.push(`${r.name} adesso sa chi sei`); if (l.length) stat(a, "friend", Math.min(3, l.length)); } if (adv === "ferma") for (const r of l.slice(0, 3)) people.addTrust(a, r.id, -6); if (adv === "avvisa" || adv === "lascia") stat(a, "kind"), count(m, "gentile"); if (adv === "ferma" && n.reason!.serious) stat(a, "stopped"), gains.push(fame(a, m, 3)); if (n.reason!.serious) consequences(a, m, n, gains); }
      const d = lines.find((x) => x.ask === "dove")!; if (adv === "ferma" && d.claim && !d.right && WORDS[d.claim.word].p >= 0.7) { const r = from(RESIDENTS.filter((x) => x.city === n.city), `porta:${p.id}`); people.addTrust(a, r.id, -8), stat(a, "wrongdoor"), (end += `\n${fill(T.WRONG_DOOR, { n: r.name })}`); }
      if (stars === 5 && n.size === "grande" && frac(`notizia:${p.id}`) < 0.6) w.orgs.news("gente", pick(T.NEWS), null); else if (n.noise && stars >= 4 && frac(`notizia:${p.id}`) < 0.25) w.orgs.news("gente", fill(T.NEWS_NOISE, { c: n.city, n: n.noise.label.toLowerCase() }), null);
    }
    gains.push(...addKeys(a, m, keys)); if (Math.random() < 0.3 + stars * 0.08) { const c = gotCase(a, m); if (c) gains.push(`una scheda d'archivio: ${c.title}`); } calibrate(a, m);
    p.result = { lines, total, stars, says: T.STARS[stars]!, end, gains }; p.seen = false; p.roll = null, p.q = null; m.pracs = m.pracs.filter((x) => x !== p), m.past.unshift(p), (m.past.length = Math.min(m.past.length, 14)); write(m, `Rapporto su ${n.city}: ${T.STARS[stars]}`); touch(a);
  }
  /** Che cosa muove, fuori di qui, una faccenda seria. */
  function consequences(a: AgentDoc, m: Me, n: Net, gains: string[]): void {
    const id = n.reason!.id; if (id === "voci" || id === "listini") { const l = w.stocks.listed(); if (l.length) { const x = from(l, `titolo:${n.id}`); w.stocks.push(x, id === "voci" ? -0.04 : 0.04), stat(a, "stock"), gains.push(`il titolo ${x.org} si è mosso`); } }
    if (id === "colpo" || id === "ricambi") { const x = w.site.doors(a, n.city)[0]; if (x) w.site.tip(a, x.id, "pianta", 3 * DAY), stat(a, "tip"), gains.push(`una pianta della sede ${x.org}`); } void m;
  }
  /** La curva è buona quando le parole usate almeno cinque volte cadono vicino al loro numero. */
  function calibrate(a: AgentDoc, m: Me): void { let good = 0; for (const k of WORD_IDS) { const c = m.curve[k]; if (c && c[0] >= 5 && Math.abs(c[1] / c[0] - WORDS[k].p) <= 0.12) good += 1; } peak(a, "calib", good); }

  function turn(a: AgentDoc, m: Me): void {
    const ms = now(); for (const p of [...m.pracs]) { const n = netById(p.id); if (!n) { m.pracs = m.pracs.filter((x) => x !== p); continue; } if (p.sent && ms >= n.reveal) settle(a, m, p); else if (!p.sent && ms >= n.close) { m.pracs = m.pracs.filter((x) => x !== p), stat(a, "late"), write(m, `${n.city}: la busta è scaduta sul tavolo. La sedia di chi l'aveva mandata è ancora vuota.`), touch(a); } for (const b of p.baits) if (b.done === null && ms >= b.at) answer(a, m, n, p, b); }
    settleJoint(a, m); if (m.skip.length > 40) m.skip = m.skip.slice(-40); if (m.seen.length > 60) m.seen = m.seen.slice(-60); for (const k of Object.keys(m.why)) if (!lettersOf(a, m, ms).some((l) => l.id === k)) delete m.why[k];
    if (m.n >= 4 && ms - m.selfAt > 6 * DAY) { m.selfAt = ms; if (Math.random() < 0.6) (m.self = { ...selfOf(a, m), seen: false }), stat(a, "self"), touch(a); } if (!m.bare && Object.keys(m.hands).length >= 9 && Math.random() < 0.02) (m.bare = ms), touch(a);
  }
  function answer(a: AgentDoc, m: Me, n: Net, p: Prac, b: Prac["baits"][number]): void { const right = truthOf(n, fateOf(n, p.aware))[b.ask] === b.opt, u = frac(`esca:${p.id}:${b.id}`), yes = right ? u < 0.86 : u < 0.08; b.done = yes; const o = labelOf(n, b.ask, b.opt); proof(a, p, { id: `esca:${b.id}`, ask: b.ask, text: fill(yes ? T.BAIT_YES : T.BAIT_NO, { b: BAITS[b.bait], o }), strong: yes }); stat(a, yes ? "baityes" : "baitno"), write(m, fill(yes ? T.BAIT_YES : T.BAIT_NO, { b: BAITS[b.bait], o })), touch(a); }

  const no = (error: string): R => ({ ok: false, error });
  const sayFor = (a: AgentDoc) => (says: string, gains: string[] = [], more: Partial<SalaReply> = {}): R => { touch(a); return { ok: true, data: { view: view(a), says, gains, ...more } satisfies SalaReply }; };

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const m = meOf(a), cmd = String(p.cmd ?? "view"), ms = now(), say = sayFor(a); if (cmd === "dev") return dev() ? devAct(a, m, p) : no("comando sconosciuto");
    if (cmd === "view") { if (!m.open) { m.open = true, (m.selfAt = ms), stat(a, "open"), write(m, T.OPEN), touch(a); } turn(a, m); const l = lettersOf(a, m, ms).map((x) => x.id).filter((i) => !m.seen.includes(i)); if (l.length) m.seen.push(...l), touch(a); return { ok: true, data: { view: view(a), says: "", gains: [] } satisfies SalaReply }; }
    if (!m.open) return no("prima accendi la luce in Sala"); turn(a, m); const hr = hourIn(homeOf(a).city, ms), slot = hr < 4 ? 3 : hr < 9 ? 0 : hr < 17 ? 1 : 2;
    switch (cmd) {
      case "coffee": { if (ms < m.coffee + COFFEE_MS) return no("la caffettiera è ancora calda: più tardi"); m.focus = { v: focusOf(m, ms) + COFFEE, at: ms }, (m.coffee = ms), stat(a, "coffee"), count(m, "caffe"); return say(pick(T.COFFEE), [`+${COFFEE} di attenzione`]); }
      case "cat": { stat(a, "cat"), count(m, "gatto"); return say(pick(T.CAT)); }
      case "seen": { const x = m.past.find((q) => q.id === p.id); if (x) x.seen = true; else if (p.id === "io" && m.self) m.self.seen = true; else return no("pratica non trovata"); return say(""); }
      // ---- le buste
      case "why": { const l = lettersOf(a, m, ms).find((x) => x.id === p.id); if (!l) return no("busta non trovata"); m.why[l.id] = from(T.WHY, `perché:${l.id}`); stat(a, "why"); return say(m.why[l.id]!); }
      case "take": { const l = lettersOf(a, m, ms).find((x) => x.id === p.id); if (!l) return no("busta non trovata"); if (m.pracs.filter((x) => !x.sent).length >= OPEN_MAX) return no("sul tavolo c'è posto per tre pratiche: prima chiudine una"); m.pracs.unshift({ id: l.id, opened: ms, from: l.from, text: l.text, pay: l.pay, rolls: 0, roll: null, heard: [], known: [], cork: null, robotic: false, bears: [], discs: 0, proofs: [], baits: [], aware: 0, ver: 0, dodges: [], bluff: false, mates: {}, sent: null, result: null, seen: true, q: null, miss: 0 }); stat(a, "letter"), count(m, "buste"); if (l.size === "grande") stat(a, "big"); return say("La busta è aperta. Il cartoncino va in mezzo al sughero.", [], { practice: l.id }); }
      case "skip": { const l = lettersOf(a, m, ms).find((x) => x.id === p.id); if (!l) return no("busta non trovata"); m.skip.push(l.id), stat(a, "skip"); return say("La busta torna nella casella. Qualcun altro la aprirà."); }
      // ---- la catena
      case "buy": { const g = p.id; if (!isIn(PART_IDS, g)) return no("pezzo sconosciuto"); if (hasPart(a, m, g)) return no("ce l'hai già"); const c = PARTS[g].cost; if (a.credits < c) return no(`servono ${fmtCr(c)}`); const paid = cash(a, -c); m.owned.push(g), (m.chain = { ...m.chain, [PARTS[g].slot]: g }), stat(a, "part"), peak(a, "parts", m.owned.length - SLOT_IDS.length); return say(`${PARTS[g].label}: montato.`, [paid]); }
      case "mount": { const g = p.id; if (!isIn(PART_IDS, g)) return no("pezzo sconosciuto"); if (!hasPart(a, m, g)) return no("quel pezzo non ce l'hai"); if (m.chain[PARTS[g].slot] === g) return no("è già montato"); m.chain = { ...m.chain, [PARTS[g].slot]: g }; stat(a, "mount"); if (!m.owned.includes(g)) first(a, `lent:${g}`); if (rackOf(m.chain).far >= 1 && rackOf(m.chain).split >= 0.9) first(a, "sharp"); return say(`${PARTS[g].label}: montato.`); }
      // ---- la valigetta
      case "drill": { if (!isIn(LESSON_IDS, p.id)) return no("lezione sconosciuta"); m.drill = { lesson: p.id, n: 0, salt: `${a.id}:${ms}` }; return say("", [], { drill: drillOf(p.id, 0, m.drill.salt).drill }); }
      case "reply": {
        const q = m.drill; if (!q) return no("nessuna lezione aperta"); const cur = drillOf(q.lesson, q.n, q.salt); if (!cur.drill.opts.some((o) => o.id === p.value)) return no("risposta sconosciuta"); if (p.value !== cur.right) { stat(a, "drillbad"), (q.salt = `${q.salt}+`); return say("Non proprio. Guarda di nuovo la figura: questa è un'altra, ma la domanda è la stessa.", [], { bad: true, drill: drillOf(q.lesson, q.n, q.salt).drill }); }
        stat(a, "drill"), (q.n += 1); if (q.n < PER) return say("Giusto.", [], { drill: drillOf(q.lesson, q.n, q.salt).drill }); m.drill = null; const isNew = !m.lessons.includes(q.lesson), gains: string[] = []; if (isNew) m.lessons.push(q.lesson), stat(a, "lesson"), points(a, m, 3), gains.push(xp(a, 25), ...addKeys(a, m, [`l:${q.lesson}`])); return say(isNew ? `Lezione finita: ${LESSONS[q.lesson].label}.` : "Un ripasso non ha mai fatto male a nessuno.", gains, { drill: null });
      }
      // ---- la ricerca di tutti
      case "jointbear": { const k = weekNow(ms), c = here(a).city, j = jointView(a, m, ms); if (j.answer) return no("il segnale è già stato trovato"); if (m.joint.w === k && m.joint.bear) return no("la tua riga è già sulla carta"); if (j.lines.some((l) => l.city === c)) return no("da questa città c'è già una riga"); const e = spend(m, 2); if (e) return no(e); if (world.w !== k) (world.w = k), (world.bears = []); world.bears.push({ city: c, aid: a.id }), (worldDirty = true); if (m.joint.w !== k) m.joint = { w: k, bear: null, guess: null, paid: false }; m.joint.bear = c, stat(a, "jointbear"), points(a, m, 2); return say(`La tua riga parte da ${c}. Sulla carta di tutti, adesso, ce n'è una in più.`, [xp(a, 20)]); }
      case "jointguess": { const k = weekNow(ms), j = jointView(a, m, ms); if (j.answer) return no("il segnale è già stato trovato"); if (!j.opts.some((o) => o.city === p.city)) return no("città sconosciuta"); if (m.joint.w !== k) m.joint = { w: k, bear: null, guess: null, paid: false }; m.joint.guess = String(p.city); return say(`Hai scritto «${p.city}» su un foglietto. Si può cambiare fino alla fine.`); }
      case "claim": { const s = SETS.find((x) => x.id === p.id); if (!s) return no("serie sconosciuta"); if (m.claimed.includes(s.id)) return no("serie già ritirata"); if (!s.need.every((k) => m.keys.includes(k))) return no("mancano ancora delle caselle"); m.claimed.push(s.id), stat(a, "set"), points(a, m, 6); if (m.claimed.length === 10) game.feat(a, "sala"); return say(`Serie completa: ${s.label}.`, [cash(a, 180 + s.need.length * 40), xp(a, 60)]); }
    }
    // ---- da qui in poi serve una pratica aperta
    const x = m.pracs.find((q) => q.id === p.pid); if (!x) return no("pratica non trovata"); const n = netById(x.id)!; if (x.sent) return no("il rapporto è già partito");
    const more = (s: string, q: string | null) => (q ? `${s}\n${q}` : s), here1 = { practice: x.id };
    switch (cmd) {
      case "drop": { m.pracs = m.pracs.filter((q) => q !== x), m.skip.push(x.id), stat(a, "drop"); return say("Il cartoncino torna nella scatola. Capita."); }
      // ---- la notte
      case "roll": { if (x.roll && x.roll.left > 0) return no("prima finisci di leggere il rotolo aperto"); const e = spend(m, COST.roll); if (e) return no(e); x.rolls += 1; count(m, `ora${slot}`); x.roll = rollOf(a, m, n, x); stat(a, "roll"); if (x.roll.quiet) return say(from(T.ROLL_QUIET, x.id), [], here1); return say("Il rotolo è sul tavolo: ventiquattr'ore su un metro di carta.", [], here1); }
      case "pin": {
        const r = x.roll; if (!r || !r.left) return no("nessun rotolo da leggere"); const l = p.ids; if (!Array.isArray(l) || !l.length || l.length > r.left || new Set(l).size !== l.length || !l.every((i) => Number.isInteger(i) && r.marks[i as number])) return no("spilli non validi"); const good = (l as number[]).map((i) => r.marks[i]!).filter((q) => q.own), all = good.length === l.length && l.length === r.left; r.got = good.length, (r.left = 0); for (const g of good) x.heard.push(g.own!); if (x.heard.length > 90) x.heard = x.heard.slice(-90);
        stat(a, "pin", good.length), count(m, "spilli", good.length); if (all && l.length >= 4) stat(a, "clean"); const s = readCalls(a, n, x), wry = wary(a, m, n, x, 3); if (good.length) points(a, m, 1); return say(more(more(good.length >= l.length * 0.8 ? pick(T.ROLL_GOOD) : good.length ? pick(T.ROLL_MID) : pick(T.ROLL_BAD), s), wry), [xp(a, 2 + good.length * 2), good.length === 1 ? "un segno su cui contare" : `${good.length} segni su cui contare`], { ...here1, bad: !good.length });
      }
      // ---- la mano
      case "hand": {
        if (n.noise) { if (!x.heard.length) return no("prima leggi un rotolo"); const e = spend(m, COST.hand); if (e) return no(e); proof(a, x, { id: "polso", ask: "chi", text: "Confrontata con sé stessa, la riga è identica fino all'ultimo punto. Un polso non ci riesce.", strong: true }); x.robotic = true; return say("Confrontata con sé stessa, la riga è identica fino all'ultimo punto. Un polso non ci riesce.", [], here1); }
        if (p.id === "s0") { if (!isBoard(x)) return no("stazione sconosciuta"); return say("Di questo cartoncino non c'è nessun nastro. Il nome, sopra, è scritto bene.", [], here1); }
        const c = x.heard.flatMap((h) => [{ op: h.a, v: h.v }, ...(h.b === null ? [] : [{ op: h.b, v: h.v }])]).find((q) => idOf(n, x, q) === p.id); if (!c) return no("stazione sconosciuta"); if (x.known.includes(c.op)) return no("quella mano l'hai già riconosciuta"); const e = spend(m, COST.hand); if (e) return no(e); const q = 0.35 + fitOf(rackOf(m.chain), n.need) * 0.65, z = `mano:${x.id}:${c.op}:${ms}`, who = person(n, c.op), self = handOf(who.id), pool = mixed([...n.ops.filter((i) => i !== who.id), ...around(n.city).slice(0, 40).map((r) => r.id)], z).filter((i, k, l) => i !== who.id && l.indexOf(i) === k), far = pool.filter((i) => handGap(handOf(i), self) > 0.8), three: string[] = []; for (const i of far) if (three.length < 3 && three.every((t) => handGap(handOf(t), handOf(i)) > 0.4)) three.push(i);
        let opts = mixed([who.id, ...three], `${z}:o`); if (p.robot && w.robot.meOf(a).open && m.hint < ms - 8 * H) { opts = opts.filter((i) => i === who.id || i === three[0]); m.hint = ms; stat(a, "robot"); } x.q = { kind: "mano", op: c.op, right: opts.indexOf(who.id) }; const t = `testo:${x.id}:${ms}`; return say(p.robot && opts.length === 2 ? T.HAND_ROBOT : "", [], { ...here1, quiz: { kind: "mano", name: callOf(n, c.op, c.v), sample: tapeOf(self, t, `${z}:s`, q), opts: opts.map((i, k) => tapeOf(handOf(i), t, `${z}:${k}`, q)) } });
      }
      case "match": {
        const q = x.q; if (q?.kind !== "mano") return no("nessuna mano da confrontare"); if (!Number.isInteger(p.value) || (p.value as number) < 0 || (p.value as number) > 3) return no("scelta sconosciuta"); x.q = null; if (p.value !== q.right) { stat(a, "handbad"); return say(pick(T.HAND_NO), [], { ...here1, bad: true }); }
        x.known.push(q.op); const r = person(n, q.op), old = m.hands[r.id], gains = [xp(a, 8)]; m.hands[r.id] = { n: (old?.n ?? 0) + 1, at: ms, city: n.city }; stat(a, "hand"), points(a, m, 1); const nm = nameOfOp(a, m, r), f = folkOf(r); if (!old) stat(a, "handnew"), peak(a, "hands", Object.keys(m.hands).length), gains.push(T.HAND_NEW); else stat(a, "handold"), gains.push(fill(T.HAND_OLD, { n: nm ?? r.trade.label })); if (x.ver > 0) stat(a, "handver");
        if (f) gains.push(...addKeys(a, m, [`k:${f}`])), first(a, `folk:${f}`); proof(a, x, { id: `mano:${q.op}`, ask: "chi", text: `Una delle mani è di chi fa questo mestiere: ${r.trade.label}.`, strong: false }); const folk = n.reason!.folk, same = x.known.filter((o) => folkOf(person(n, o)) === folk).length; if (same >= 2) proof(a, x, { id: "gente", ask: "chi", text: FOLKS[folk].what, strong: true }); if (nm) { const g = w.agency.hear(a, r.id, "una mano sul tasto"); if (g) gains.push(g), stat(a, "clue"); } return say(pick(T.HAND_OK), gains, here1);
      }
      // ---- il sughero
      case "cork": {
        if (x.cork) return no("il disegno è già finito"); if (n.noise) return no("un cartoncino solo non fa una rete"); if (!isIn(FORM_IDS, p.form)) return no("forma sconosciuta"); if (edgesIn(x).size < enough(n)) return no(T.CORK_FEW); const ops = new Map(x.heard.flatMap((h) => [[idOf(n, x, { op: h.a, v: h.v }), h.a], ...(h.b === null ? [] : [[idOf(n, x, { op: h.b, v: h.v }), h.b]])] as [string, number][])), boss = p.boss === "nessuno" ? null : ops.get(String(p.boss)); if (boss === undefined) return no("scegli chi comanda, o nessuno"); const okForm = p.form === n.form, okBoss = n.form === "doppia" ? boss === 0 || boss === Math.max(2, Math.floor(n.ops.length / 2)) : boss === n.boss;
        if (!okForm || !okBoss) { const e = spend(m, COST.hand); if (e) return no(e); stat(a, "corkbad"); return say(pick(T.CORK_NO), [], { ...here1, bad: true }); } x.cork = { form: n.form!, boss: boss === null ? null : String(p.boss) }; proof(a, x, { id: "forma", ask: "chi", text: FORMS[n.form!].what, strong: true }); stat(a, "cork"), points(a, m, 2); return say(`${pick(T.CORK_OK)}\n${boss === null ? T.BOSS.no : fill(T.BOSS.yes, { n: callOf(n, boss, x.ver) })}`, [xp(a, 14), ...addKeys(a, m, [`f:${n.form}`])], here1);
      }
      // ---- il posto
      case "bear": {
        const q = postsOf(a, m, n, x).find((o) => o.id === p.id); if (!q) return no("da lì non si può"); if (q.done) return no("da lì l'hai già presa"); const e = spend(m, q.cost); if (e) return no(e); const s = n.spots.find((o) => o.id === n.spot)!, deg = Math.round((degTo(q.x, q.y, s.x, s.y) + (frac(`ago:${x.id}:${q.id}`) - 0.5) * q.wide * 1.7 + (q.id !== "furgone" && frac(`riflesso:${x.id}:${q.id}`) < 0.13 ? (frac(`da:${x.id}:${q.id}`) < 0.5 ? -1 : 1) * (q.wide + 14) : 0) + 360) % 360); x.bears.push({ id: q.id, x: q.x, y: q.y, deg, wide: q.wide, from: q.label }); stat(a, "bear"), points(a, m, 1); proof(a, x, { id: `ago:${q.id}`, ask: "dove", text: fill(T.BEAR_PROOF, { p: q.label, d: COMPASS[Math.round(deg / 45) % 8]!, w: q.wide }), strong: false }); if (x.bears.length === 3) proof(a, x, { id: "incrocio", ask: "dove", text: T.BEAR_THREE, strong: true }), stat(a, "cross");
        const van = q.id === "furgone"; if (van) stat(a, "van"), count(m, "furgone"); if (q.id.startsWith("b:")) people.meet(a, q.id.slice(2), 2); const wry = wary(a, m, n, x, van ? 14 : 2); return say(more(more(pick(T.BEAR_SAY), van && frac(`visto:${x.id}`) < 0.5 ? T.VAN_SEEN : null), wry), [xp(a, 5)], here1);
      }
      // ---- il disco
      case "disc": {
        if (!x.heard.length) return no("prima leggi un rotolo: serve un messaggio da mettere sul disco"); if (x.discs >= discAll(n)) return no("non ci sono altri messaggi"); if (n.noise) { const e = spend(m, COST.disc); if (e) return no(e); x.discs = 2; proof(a, x, { id: "vuoto", ask: "cosa", text: T.DISC_EMPTY, strong: true }), stat(a, "empty"); return say(T.DISC_EMPTY, [], here1); } if (x.discs === 2 && ms < n.born + (n.close - n.born) * 0.6) return no(T.DISC_LATE); const e = spend(m, COST.disc); if (e) return no(e);
        const fit = fitOf(rackOf(m.chain), n.need), z = `disco:${x.id}:${x.discs}:${ms}`, ks = Array.from({ length: x.discs + 1 }, (_, i) => 1 + (mark(`${z}:${i}`) % 11)); x.q = { kind: "disco", right: ks }; return say("", [], { ...here1, quiz: { kind: "disco", bars: ks.map((k, i) => turned(COMMON, k).map((v, j) => Math.round(clamp(v + (frac(`${z}:${i}:${j}`) - 0.5) * (8 + (1 - fit) * 36), 3, 100)))) } });
      }
      case "dial": {
        const q = x.q; if (q?.kind !== "disco") return no("nessun disco sul tavolo"); const l = p.turns; if (!Array.isArray(l) || l.length !== q.right.length || !l.every((v) => Number.isInteger(v) && v >= 0 && v < 12)) return no("disco non valido"); if (l.some((v, i) => v !== q.right[i])) { stat(a, "discbad"), (x.miss += 1); if (x.miss % 3 === 0) x.q = null; return say(pick(T.DISC_NO), [], { ...here1, bad: true }); } x.q = null; x.discs += 1, stat(a, "disc"), points(a, m, 2); let s = ""; const fate = fateOf(n, x.aware), at = (i: number) => winLabel(n.city, n.wins[i]!);
        if (x.discs === 1) { bluff(a, n, x, "messaggio"); s = fill(T.MSG_WHAT, { m: n.plan!.msg }); proof(a, x, { id: "cosa", ask: "cosa", text: s, strong: true }); } else if (x.discs === 2) { s = fill(T.MSG_WHEN, { t: at(n.win) }); proof(a, x, { id: "quando", ask: "quando", text: s, strong: true }); } else { s = fate.off ? T.MSG_LAST.off : fate.win !== n.win ? fill(T.MSG_LAST.slip, { t: at(fate.win) }) : T.MSG_LAST.ok; proof(a, x, { id: "ultimo", ask: "quando", text: s, strong: true }), stat(a, "disc3"); }
        const wry = wary(a, m, n, x, 4), c = Math.random() < 0.06 ? gotCase(a, m) : null; return say(more(more(pick(T.DISC_OK), s), wry), [xp(a, 10 * x.discs), ...(c ? [`una scheda d'archivio: ${c.title}`] : [])], { ...here1, got: c });
      }
      // ---- l'esca
      case "bait": {
        const b = p.bait, ask = p.ask, o = n.asks.find((q) => q.id === ask)?.opts.find((q) => q.id === p.opt); if (!isIn(BAIT_IDS, b)) return no("notizia sconosciuta"); if (!isIn(ASK_IDS, ask) || !o) return no("scelta sconosciuta"); if (x.baits.some((q) => q.at > ms)) return no("c'è già una notizia in giro: aspetta che torni"); if (x.baits.length >= 6) return no("a questa rete hai già raccontato abbastanza"); if (x.baits.some((q) => q.bait === b)) return no("questa l'hanno già sentita"); const e = spend(m, COST.bait); if (e) return no(e); const st = w.onair.state.me[a.id], air = Boolean(st?.open && st.power > 0 && !st.quiet && !st.raid);
        x.baits.push({ id: `e${x.baits.length}`, bait: b as BaitId, ask, opt: o.id, at: ms + BAIT_MS * (air ? 0.4 : 1), done: null }); stat(a, "bait"), count(m, "esche"); if (air) stat(a, "baitair"); w.margin.echo(a, `La voce s'interrompe, e legge una frase intera: «${BAITS[b]}».`, "numbers"); const wry = wary(a, m, n, x, 16); return say(more(more(fill(T.BAIT_OUT, { b: BAITS[b] }), air ? T.BAIT_ONAIR : null), wry), addKeys(a, m, [`b:${b}`]), here1);
      }
      // ---- i colleghi
      case "mate": { const q = matesOf(a).find((o) => o.r.id === p.id); if (!q) return no("collega sconosciuto"); if (x.mates[q.r.id]) return no("la sua stima è già sul tavolo"); if (!x.rolls) return no("vuole prima vedere un rotolo"); const e = spend(m, COST.ask); if (e) return no(e); x.mates[q.r.id] = guessOf(n, q.r, q.k.id, x.aware); stat(a, "mate"), people.meet(a, q.r.id, 2); return say(q.k.say, [], here1); }
      // ---- il rapporto
      case "send": {
        const to = p.to, adv = p.advice, raw = p.claims as Record<string, Claim> | undefined; if (!isIn(SEND_IDS, to)) return no("destinazione sconosciuta"); if (!isIn(ADVICE_IDS, adv)) return no("consiglio sconosciuto"); if (!raw || typeof raw !== "object") return no("rapporto non valido"); if (!x.rolls) return no("prima di scrivere serve almeno un rotolo"); const claims = {} as Record<AskId, Claim>; for (const k of ASK_IDS) { const c = Object.hasOwn(raw, k) ? raw[k] : null; if (!c) { claims[k] = null; continue; } if (typeof c !== "object" || !n.asks.find((q) => q.id === k)!.opts.some((o) => o.id === c.opt) || !isIn(WORD_IDS, c.word)) return no("rapporto non valido"); claims[k] = { opt: c.opt, word: c.word, proof: (typeof c.proof === "string" && x.proofs.find((_, i) => `f${i}` === c.proof)?.id) || null }; }
        if (ASK_IDS.every((k) => !claims[k])) stat(a, "allboh"); x.roll = null, x.q = null, (x.sent = { at: ms, to: to as SendId, advice: adv as AdviceId, claims }); stat(a, "report"), count(m, "rapporti"), first(a, `to:${to}`); if (ms - x.opened < 20 * MIN) stat(a, "quick"); if (x.proofs.length >= 8) stat(a, "thick"); return say(T.SENT[to as SendId], [], here1);
      }
    }
    return no("comando sconosciuto");
  }

  function devAct(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    m.open = true; if (typeof p.credits === "number") a.credits = p.credits; if (typeof p.focus === "number") m.focus = { v: p.focus, at: now() }; if (typeof p.set === "string") Object.assign(m, JSON.parse(p.set));
    if (typeof p.take === "string") { const n = netById(p.take); if (n && !m.pracs.some((q) => q.id === n.id)) m.pracs.unshift({ id: n.id, opened: now(), ...letterText(a, m, n), pay: payOf(n), rolls: 0, roll: null, heard: [], known: [], cork: null, robotic: false, bears: [], discs: 0, proofs: [], baits: [], aware: 0, ver: 0, dodges: [], bluff: false, mates: {}, sent: null, result: null, seen: true, q: null, miss: 0 }); }
    const x = m.pracs.find((q) => q.id === p.pid); if (x && typeof p.aware === "number") wary(a, m, netById(x.id)!, x, p.aware); if (x && p.baits) for (const b of x.baits) if (b.done === null) (b.at = now() - 1), answer(a, m, netById(x.id)!, x, b); if (x && p.settle) settle(a, m, x); if (p.keys) addKeys(a, m, SETS.flatMap((s) => s.need)); if (p.arc) while (gotCase(a, m)); if (p.self) m.self = { ...selfOf(a, m), seen: false }; if (p.bare) m.bare = now();
    if (typeof p.hands === "number") for (const r of around(homeOf(a).city).slice(0, p.hands)) m.hands[r.id] = { n: 1 + (mark(r.id) % 3), at: now() - (mark(r.id) % 40) * H, city: r.city }; const n = x ? netById(x.id) : null; dirty.add(a.id);
    return { ok: true, data: { m, net: n, truth: n ? truthOf(n, fateOf(n, x!.aware)) : null, q: x?.q ?? null, roll: x?.roll?.marks.filter((q) => q.own).map((q) => q.id) ?? [], drill: m.drill ? drillOf(m.drill.lesson, m.drill.n, m.drill.salt).right : null, joint: jointOf(weekNow()).src, view: view(a) } };
  }

  /** Una pratica breve già fatta. Non passa dai conti: né la curva, né le serie, né i traguardi. */
  w.margin.giver((a) => {
    const m = mine.get(a.id); if (!m?.open) return null; const l = lettersOf(a, m).find((x) => x.size !== "grande"), n = l && netById(l.id); if (!l || !n) return null; const truth = truthOf(n, fateOf(n, 0)), claims = Object.fromEntries(ASK_IDS.map((k) => [k, { opt: truth[k], word: "certo", proof: null }])) as unknown as NonNullable<Practice["sent"]>["claims"], lines = ASK_IDS.map((ask) => ({ ask, claim: claims[ask], right: true, truth: truth[ask], worth: worthOf("certo", true) })) as Scored[];
    m.past.unshift({ id: l.id, opened: now(), from: l.from, text: l.text, pay: l.pay, rolls: 0, roll: null, heard: [], known: [], cork: null, robotic: false, bears: [], discs: 0, proofs: [], baits: [], aware: 0, ver: 0, dodges: [], bluff: false, mates: {}, sent: { at: now(), to: "cliente", advice: "lascia", claims }, result: { lines, total: Math.round(lines.reduce((s, x) => s + x.worth * ASKS[x.ask].weight, 0)), stars: 5, says: T.STARS[5]!, end: n.noise ? n.noise.end : n.reason!.end, gains: [cash(a, l.pay)] }, seen: true, q: null, miss: 0 }), (m.past.length = Math.min(m.past.length, 14)), touch(a); return n.city;
  });

  let beat = 0; game.onPulse.push(() => { const n = now(); if (n - beat < MIN) return; beat = n; for (const [id, m] of mine) { const a = game.agents.get(id); if (!a) { mine.delete(id); continue; } if (!a.npc && m.open) turn(a, m); } });
  const mailMemo = new Map<string, { at: number; mail: boolean }>();
  game.salaPulse = (a): SalaPulse => { const m = mine.get(a.id) ?? (a.counters["ls:open"] ? meOf(a) : null); if (!m?.open) return null; let c = mailMemo.get(a.id); if (!c || now() - c.at > MIN) mailMemo.set(a.id, (c = { at: now(), mail: lettersOf(a, m).some((l) => !m.seen.includes(l.id)) })); return { mail: c.mail && lettersOf(a, m).some((l) => !m.seen.includes(l.id)), news: m.past.filter((x) => !x.seen).length + Number(Boolean(m.self && !m.self.seen)) }; };
  const prevAct = game.socialAct; game.socialAct = (a, name, p) => (name === "sala" ? run(a, p) : (prevAct?.(a, name, p) ?? null));
  return {
    save() { for (const id of dirty) { const m = mine.get(id); if (m && game.agents.has(id)) game.store.put("sala", id, m); else game.store.remove("sala", id), mine.delete(id); } dirty.clear(); if (worldDirty) (worldDirty = false), game.store.put("sala", "world", world); },
    meOf, view, news: (a: AgentDoc) => { const m = meOf(a); return { past: m.past.filter((x) => !x.seen).map((x) => x.id), self: Boolean(m.self && !m.self.seen) }; },
  };
}
const REASON_PLANS = new Map([...planById].map(([k, v]) => [k, v.msg]));
export type Sala = ReturnType<typeof installSala>;
