// Il registro: le regole (misure, primati, stile, scommesse, voti a occhio, settimane), le parole e il loro inglese; poi numeri veri: una
// connessione che diventa scatola nera, i crediti con la loro provenienza, la sala, la taratura, il bollettino, e quello che non deve
// uscire dal server prima di rispondere. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { achId, TRACKS } from "../shared/achievements.ts";
import { AREAS, AREA_IDS } from "../shared/today.ts";
import {
  AXES, AXIS_IDS, beats, beatsFor, DUEL_IDS, DUEL_LEVELS, duelGoal, FINISH_IDS, FINISHES, FLOW_EXTRA, GAUGES, GAUGE_IDS, GROUPS, HOW, LIVES, LIVE_IDS, MARKS, markOf, METRICS, METRIC_IDS, RANGES, RECORDS, RECORD_IDS, SLOTS_WALL, SPANS, STEP_LABEL, styleOf, TUNE_TRIES, weekOf, weekStart,
  type Flows, type LedgerReply, type LedgerView, type OpFull, type Series, type Versus, type WorldView,
} from "../shared/ledger.ts";
import { areasOf } from "../server/ledger.ts";
import * as TXT from "../server/ledger-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = LedgerReply & { ok: boolean; error?: string };
type Dev = { m: { tuning: { target: number } | null; guess: { l: { was: number }[] }; pieces: { tunedAt: number }[] }; view: LedgerView };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set(["Radar", "Nixie"]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify;

// ---- le regole
{
  check(`${METRIC_IDS.length} misure, ognuna con un nome suo`, new Set(METRIC_IDS.map((k) => METRICS[k].label)).size === METRIC_IDS.length);
  check("un primato si batte solo davvero", beats("veloce", 40, 41) && !beats("veloce", 41, 41) && !beats("veloce", 42, 41) && beats("lunga", 42, 41) && !beats("lunga", 0, undefined) && beats("saldo", 1, undefined));
  check("più lontano, più battiti; ma non dice da che parte", [0, 1, 2, 7, 20, 50, 100].every((g, i, l) => !i || beatsFor(g) >= beatsFor(l[i - 1]!)) && beatsFor(1) === 0 && beatsFor(2) === 1 && beatsFor(100) === 12);
  // con sei giri si trova sempre, ragionando: ogni risposta taglia via quasi tutto
  const solve = (target: number) => { let left = Array.from({ length: 93 }, (_, i) => i + 4); for (let n = 1; n <= TUNE_TRIES; n += 1) { const at = left.length < 4 ? left[left.length >> 1]! : n === 1 ? 30 : left.map((q) => [q, Math.max(...Object.values(left.reduce<Record<number, number>>((o, x) => ((o[beatsFor(Math.abs(x - q))] = (o[beatsFor(Math.abs(x - q))] ?? 0) + 1), o), {})))] as const).sort((a, b) => a[1] - b[1])[0]![0], b = beatsFor(Math.abs(at - target)); if (!b) return n; left = left.filter((x) => beatsFor(Math.abs(x - at)) === b); } return 99; };
  const tries = Array.from({ length: 93 }, (_, i) => solve(i + 4));
  check(`una taratura si risolve sempre ragionando (al più ${Math.max(...tries)} giri)`, Math.max(...tries) <= TUNE_TRIES);
  check("i voti a occhio", markOf(100, 100, 300) === "spaccato" && markOf(85, 100, 300) === "vicino" && markOf(140, 100, 300) === "insomma" && markOf(290, 100, 300) === "lontano" && markOf(0, 100, 300) === "lontano");
  check("tre livelli, sempre più in alto", DUEL_IDS.every((k) => [0, 7, 900].every((av) => duelGoal(k, av, 0) <= duelGoal(k, av, 1) && duelGoal(k, av, 1) < duelGoal(k, av, 2))) && DUEL_LEVELS.every((l, i) => !i || l.pay > DUEL_LEVELS[i - 1]!.pay));
  check("la settimana comincia di lunedì", new Date(weekStart(2900) * 86400_000).getUTCDay() === 1 && weekOf(weekStart(2900)) === 2900 && weekOf(weekStart(2900) + 6) === 2900 && weekOf(weekStart(2900) + 7) === 2901);
  const areas = AXIS_IDS.flatMap((k) => AXES[k].areas);
  check("ogni attività pende da una parte sola", new Set(areas).size === areas.length && AREA_IDS.every((k) => k === "misure" || areas.includes(k)), AREA_IDS.filter((k) => !areas.includes(k)).join());
  const titles = [...AXIS_IDS.map((k) => styleOf({ [AXES[k].areas[0]!]: 9 }).title), ...AXIS_IDS.flatMap((k) => AXIS_IDS.filter((q) => q !== k).map((q) => styleOf({ [AXES[k].areas[0]!]: 9, [AXES[q].areas[0]!]: 4 }).title)), styleOf({}).title, styleOf(Object.fromEntries(AREA_IDS.map((k) => [k, 5]))).title];
  check(`${titles.length} stili, tutti diversi`, new Set(titles).size === titles.length);
  check("i contatori vanno alle loro attività", areasOf("a:deliver").some(([k]) => k === "rete") && areasOf("cr:talk").some(([k]) => k === "gente") && !areasOf("rg:best").length);
  const all = [...METRIC_IDS.flatMap((k) => [METRICS[k].label, METRICS[k].note]), ...Object.values(GROUPS), ...Object.values(FLOW_EXTRA).map((x) => x.label), ...GAUGE_IDS.flatMap((k) => [GAUGES[k].label, GAUGES[k].note]), ...FINISH_IDS.map((k) => FINISHES[k].label), ...Object.values(SPANS).map((x) => x.label), ...LIVE_IDS.flatMap((k) => [LIVES[k].label, LIVES[k].note]), ...Object.values(HOW).map((x) => x.label), ...Object.values(STEP_LABEL), ...RECORD_IDS.flatMap((k) => [RECORDS[k].label, RECORDS[k].note]), ...AXIS_IDS.map((k) => AXES[k].label), ...titles, ...DUEL_LEVELS.map((x) => x.label), ...Object.values(MARKS).map((x) => x.label), ...Object.values(RANGES).map((x) => x.label), AREAS.misure.label, AREAS.misure.who];
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
  const { ASK_EVER, ...rest } = TXT, words = [...flat(rest), ...ASK_EVER.map((x) => x[1])].map((s) => s.replace("{n}", "12").replace("{m}", "7").replace("{d}", "lunedì").replace("{h}", "21:00"));
  const no = lost(new Set([...all, ...words]));
  check(`${new Set([...all, ...words]).size} frasi del registro, tutte con il loro inglese`, !no.length, `${no.length}: ${no.slice(0, 14).join(" | ")}`);
  const mine = TRACKS.filter((x) => x.key.startsWith("rg:")).flatMap((t) => t.names.map((name, i) => ({ id: achId(t.key, i), name })));
  check(`${mine.length} traguardi del registro, tradotti`, mine.length === 140 && !lost(mine.map((x) => x.name)).length, lost(mine.map((x) => x.name)).slice(0, 5).join(" | "));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => {
    const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => { const id = ++seq; pending.set(id, r); ws.send(J({ t: "do", id, a, p })); }));
    line = mine;
    return mine;
  };
  const on = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("ledger", { cmd, tz: 60, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  while (!state) await sleep(50);
  return {
    state: () => state!, act, on, ask: async <T>(cmd: string, p: Record<string, unknown> = {}) => (await act("ledger", { cmd, tz: 60, ...p })).data as T, see: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("ledger", { cmd: "view", dev: true, tz: 60, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 60; i += 1) { if ((state!.me.counters[`rg:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
    until: async (f: () => unknown, ms = 20_000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(60)) if (f()) return true; return false; },
  };
}
const a = await bot("Pennino", "red");
await sleep(400);
const first = await a.see();
check("si parte con tre strumenti già alla parete", first.pieces.length === 3 && first.pieces.every((p) => p.slot !== null && p.drift === 0));
check("le domande a occhio arrivano senza la risposta", first.guesses.length === 3 && first.guesses.every((g) => g.done === null && !("was" in g)) && !J(first.guesses).includes("was"));

// ---- una connessione diventa una scatola nera
await a.dev({ credits: 1000 });
const tut = a.state().missions.find((m) => m.title === "Prova di collegamento")!;
await a.act("take", { missionId: tut.id });
await a.act("connect", { chain: ["r-sable", "r-kiln", "halcyon-uni"] });
await a.act("run", { tool: "firewall" }), await a.act("run", { tool: "breaker" });
check("dentro da admin", await a.until(() => a.state().op?.access === "admin"));
await a.act("copy", { fileId: "syllabus" });
await a.until(() => !a.state().op?.tasks?.length);
await sleep(2300);
await a.act("disconnect");
let v = await a.see();
const o = v.ops[0]!, full = await a.ask<OpFull>("op", { id: o.id });
check("la scatola nera c'è, con rimbalzi e accesso", v.ops.length === 1 && o.hops === 2 && o.access === "admin" && o.how === "clean" && o.steps >= 2, J(o));
check("la rotta parte da casa e arriva al bersaglio", full.route.length === 4 && full.route[0]!.name === "il tuo gateway" && full.route.at(-1)!.name === o.name && full.route.every((h) => h.x >= 0 && h.x <= 320 && h.y >= 0 && h.y <= 180));
check("il nastro va avanti e il monitor sta fra zero e cento", full.trail.length >= 2 && full.trail.every(([s, p], i, l) => p >= 0 && p <= 100 && (!i || s >= l[i - 1]![0])) && full.trail.at(-1)![0] === o.secs, J(full.trail));
check("e racconta che cosa è successo", full.log.some(([, k]) => k === "t:copy") && full.log.every(([, k]) => Object.hasOwn(STEP_LABEL, k)), J(full.log));
check("il primo primato c'è, ma non fa rumore", v.best.veloce?.v === o.secs && v.best.rotta?.v === 2 && !v.bestLog.length);
check("rivedere e mettere da parte", (await a.act("ledger", { cmd: "play", id: o.id })).ok && (await a.on("star", { id: o.id })).view.ops[0]!.star && (await a.count("play")) && (await a.count("star")));
check("una scatola che non c'è non si apre", !(await a.on("op", { id: "boh" })).ok && !(await a.on("op", { id: 7 })).ok);

// ---- i crediti, con la loro provenienza
const cr0 = a.state().me.credits;
await a.act("deliver", { missionId: tut.id });
v = await a.see();
let f = await a.ask<Flows>("flows", { range: "g7" });
const net = f.by.find((x) => x.id === "rete");
check("la consegna finisce nel lavoro in rete", Boolean(net && net.in > 0) && v.today.contratti === 1, J([f.by, v.today, cr0]));
const spent = await a.on("buy", { kind: "termometro", finish: "rosso" });
f = await a.ask<Flows>("flows", { range: "g7" });
check("quello che si compra qui esce dalla voce del registro", spent.ok && f.by.find((x) => x.id === "misure")?.out === GAUGES.termometro.cost, J(f.by));
check("entrate, spese e saldo tornano", f.rows.length === 7 && f.rows.at(-1)!.in === v.today.entrate && f.rows.at(-1)!.out === f.by.reduce((n, x) => n + x.out, 0) && f.saldo.at(-1) === spent.view.credits, J([f.rows.at(-1), f.saldo.at(-1), spent.view.credits]));

// ---- la sala
const th = spent.view.pieces.at(-1)!;
check("lo strumento nuovo va nel primo posto libero", th.kind === "termometro" && th.slot === 0 && th.finish === "rosso");
v = (await a.on("hang", { id: th.id, slot: 1 })).view;
check("appeso su un posto occupato, si scambiano", v.pieces.find((p) => p.id === th.id)!.slot === 1 && v.pieces.find((p) => p.kind === "ago")!.slot === 0);
v = (await a.on("set", { id: th.id, src: "ora:gente" })).view;
const pt = v.pieces.find((p) => p.id === th.id)!;
check("legge gli abitanti svegli, dal vivo", pt.value > 0 && pt.value <= 365 && pt.max === 365);
check("legge un contatore, da sempre", (await a.on("set", { id: th.id, src: "file", span: "sempre" })).view.pieces.find((p) => p.id === th.id)!.value === (a.state().me.counters["t:copy"] ?? 0));
check("niente misure, posti o vernici inventate", !(await a.on("set", { id: th.id, src: "toString" })).ok && !(await a.on("hang", { id: th.id, slot: SLOTS_WALL })).ok && !(await a.on("hang", { id: th.id, slot: 1.5 })).ok && !(await a.on("set", { id: th.id, finish: "constructor" })).ok && !(await a.on("buy", { kind: "__proto__" })).ok);
await a.dev({ credits: 9000 });
for (const k of GAUGE_IDS) await a.on("buy", { kind: k, finish: "ottone" });
v = await a.see();
check("dieci alla parete, gli altri nel cassetto", v.pieces.filter((p) => p.slot !== null).length === SLOTS_WALL && v.pieces.some((p) => p.slot === null) && new Set(v.pieces.map((p) => p.slot).filter((s) => s !== null)).size === SLOTS_WALL);
const before = v.credits, sold = v.pieces.find((p) => p.kind === "pianeti")!, back = await a.on("scrap", { id: sold.id });
check("smontare rende qualcosa, mai più di quanto è costato", back.view.credits === before + Math.floor(GAUGES.pianeti.cost * 0.4));

// ---- la taratura
check("uno strumento tarato non si tara", !(await a.on("tune", { id: th.id })).ok);
const old = await a.dev({ old: 12 });
check("dopo dodici giorni sbaglia", old.view.pieces.every((p) => p.drift !== 0 && Math.abs(p.drift) <= 18));
const tn = await a.on("tune", { id: th.id });
check("il bersaglio della taratura non esce dal server", tn.ok && Boolean(tn.view.tuning) && !J(tn).includes("target"));
const goal = (await a.dev()).m.tuning!.target, off = await a.on("turn", { at: Math.max(0, goal - 30) });
check("lontano, batte", off.view.tuning!.tries[0]!.beats === beatsFor(Math.min(30, goal)));
const done = await a.on("turn", { at: goal });
check("trovato: dice di nuovo la verità", done.ok && !done.view.tuning && done.view.pieces.find((p) => p.id === th.id)!.drift === 0 && (await a.count("ear")));
await a.on("tune", { id: v.pieces[0]!.id });
const g2 = (await a.dev()).m.tuning!.target, wrong = g2 > 50 ? 0 : 100;
let last = off;
for (let i = 0; i < TUNE_TRIES; i += 1) last = await a.on("turn", { at: wrong });
check("sei giri a vuoto e si ricomincia", Boolean(last.bad) && !last.view.tuning && last.view.pieces[0]!.drift !== 0);

// ---- le scommesse
let d = await a.on("duel", { m: "banco", level: 2 });
check("una scommessa parte da un minimo, per chi non ha un passato", d.ok && d.view.duels[0]!.goal === duelGoal("banco", 0, 2) && d.view.duels[0]!.have === 0);
check("due volte la stessa no", !(await a.on("duel", { m: "banco", level: 0 })).ok && !(await a.on("duel", { m: "calore", level: 0 })).ok && !(await a.on("duel", { m: "ops", level: 5 })).ok);
await a.dev({ count: "bn:done", n: 2 });
check("va avanti con i numeri veri", (await a.see()).duels[0]!.have === 2);
await a.dev({ count: "bn:done", n: 4 });
const w0 = (await a.see()), won = await a.on("claim", { id: w0.duels[0]!.id });
check("vinta, e si riscuote una volta sola", w0.duels[0]!.done === "vinta" && won.view.credits === w0.credits + DUEL_LEVELS[2]!.pay && !won.view.duels.length && !(await a.on("claim", { id: w0.duels[0]!.id })).ok);
check("la stessa misura riposa fino a fine settimana", !(await a.on("duel", { m: "banco", level: 2 })).ok && won.view.paused.includes("banco"));
d = await a.on("duel", { m: "viaggi", level: 0 });
await a.dev({ expire: true });
v = await a.see();
check("scaduta, è persa e non costa niente", v.duels[0]!.done === "persa" && v.duelsLost === 1 && v.credits === d.view.credits && !(await a.on("claim", { id: v.duels[0]!.id })).ok);

// ---- a occhio
{
  const l = (await a.dev()).m.guess.l, r = await a.on("guess", { i: 0, n: l[0]!.was });
  check("il numero giusto è spaccato, e adesso la risposta si vede", r.view.guesses[0]!.done?.mark === "spaccato" && r.view.guesses[0]!.done.was === l[0]!.was && r.view.credits - v.credits === MARKS.spaccato.pay);
  check("non si risponde due volte, né fuori scala", !(await a.on("guess", { i: 0, n: 1 })).ok && !(await a.on("guess", { i: 1, n: 1e12 })).ok && !(await a.on("guess", { i: 1, n: -4 })).ok && !(await a.on("guess", { i: 9, n: 4 })).ok && !(await a.on("guess", { i: 1, n: "3" })).ok);
}

// ---- mesi di passato
const past = await a.dev({ fake: 200 });
v = past.view;
check("il bollettino delle settimane passate è uscito, una volta per settimana", v.bulletins.length === 3 && new Set(v.bulletins.map((b) => b.w)).size === 3 && v.bulletins.every((b) => b.lines.length >= 2 && b.days.length === 7 && !b.read), J(v.bulletins.map((b) => [b.w, b.lines])));
check("e l'app lo sa", await a.until(() => a.state().me.ledger?.news));
check("ogni riga del bollettino ha il suo inglese", !lost(v.bulletins.flatMap((b) => [...b.lines, b.title])).length, lost(v.bulletins.flatMap((b) => [...b.lines, b.title])).join(" | "));
for (const b of v.bulletins) await a.on("read", { w: b.w });
check("letto, non lampeggia più", (await a.until(() => a.state().me.ledger && !a.state().me.ledger!.news)) && (await a.count("news", 3)));
const s = await a.ask<Series>("series", { ids: ["punti", "saldo", "calore"], range: "g365" });
check("un anno di righe: prima del registro non c'è zero, c'è niente", s.rows.punti!.length === 365 && s.rows.punti![0] === null && typeof s.rows.punti!.at(-2) === "number" && s.hours.length === 7 && s.hours.every((h) => h.length === 24));
check("quattro misure alla volta, e solo quelle vere", !(await a.on("series", { ids: ["__proto__", 3], range: "g7" })).ok && Object.keys((await a.ask<Series>("series", { ids: METRIC_IDS, range: "x" })).rows).length === 4);
const vs = await a.ask<Versus>("versus", {}), foe = vs.rivals[0]!, vs2 = await a.ask<Versus>("versus", { id: foe.id });
check("la classifica torna, e il confronto ha trenta giorni", vs.places.every((p) => p.pos >= 1 && p.pos <= p.of && p.top >= p.median) && vs2.race!.id === foe.id && vs2.race!.them.length === 30 && vs2.race!.them.some((n) => n !== null));
check("degli altri si vede solo quello che è già in classifica", vs.rivals.every((r) => J(Object.keys(r).sort()) === J(["faction", "handle", "id", "npc"])));
const w = await a.ask<WorldView>("world");
check("il Reticolo, giorno per giorno", w.days.length >= 1 && w.now.trust >= 0 && w.now.trust <= 100 && w.now.index > 10 && w.now.red >= 0);
const csv = await a.ask<{ ids: string[]; rows: unknown[] }>("export");
check("si porta via tutto", csv.ids.length === METRIC_IDS.length && csv.rows.length >= 200);
check("la presenza è quella vera, non quella di domani", (await a.on("view", { tz: 99999 })).ok && (await a.on("view", { tz: "x" })).ok && (await a.see()).day === v.day);
check("il pannello «Oggi» sa del registro", J((await a.act("today", { cmd: "view" })).data).length > 100);
console.log(fails.length ? `\n${fails.length} falliti:\n- ${fails.join("\n- ")}` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
