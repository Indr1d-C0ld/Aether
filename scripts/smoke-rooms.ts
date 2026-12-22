// Le stanze del gateway: regole, pianta (limiti e salvataggio), rivali che ci provano (preso, derubato, ripreso), rivalsa
// che regge anche ore dopo, assalto di un giocatore alle stanze di un altro senza che la pianta trapeli.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { ALARM_MAX, CELLS, CLEAR_MAX, COLS, MODULES, STEP_ALARM, at, autoPlan, clearest, emptyPlan, newRun, parsePlan, planBudget, planCost, residentRun, seeded, step, type Plan, type Tape } from "../shared/rooms.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 6);
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (x) => {
      const m = JSON.parse(String(x)) as ServerMsg;
      if (m.t === "state") {
        state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
        r();
      }
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    const r = await new Promise<Res>((ok) => {
      pending.set(++seq, ok);
      ws.send(JSON.stringify({ t: "do", id: seq, a, p }));
    });
    await sleep(80);
    return r;
  };
  const until = async (f: (s: GameState) => boolean, ms = 6000) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(40)) if (f(state!)) return true;
    return false;
  };
  return { handle: `${h}_${tag}`, state: () => state!, act, until, den: (cmd: string, p: Record<string, unknown> = {}) => act("den", { cmd, ...p }) };
}
const plan = (text: string, vault = 1): Plan => ({ cells: [...text.replace(/[^SGEMT.]/g, "")].map((c) => ({ S: "sensor", G: "grate", E: "decoy", M: "mirror", T: "camera" })[c] ?? null) as Plan["cells"], vault });

// ---- le regole, da sole
const P = plan("S.... G.M.. T.E..");
check("la pianta di prova ha quindici stanze", P.cells.length === CELLS);
{
  const r = newRun();
  check("il primo passo può essere in ogni fila, un sensore si sente", step(P, r, "go", 0)!.alarm === STEP_ALARM + MODULES.sensor.alarm);
  check("poi ci si sposta di una fila per volta", step(P, r, "go", 2) === null && step(P, r, "go", 1) !== null);
  const b = step(P, r, "go", 1)!;
  check("lo specchio rimanda indietro, una volta sola", b.back === true && r.col === 1 && step(P, r, "go", 1)!.found === "empty" && r.col === 2);
}
{
  const r = newRun();
  for (let c = 0; c < COLS; c += 1) step(emptyPlan(), r, "go", 1);
  check("in fondo le tre porte: quella sbagliata fa rumore, quella giusta apre", step(emptyPlan(), r, "door", 0)!.real === false && step(emptyPlan(), r, "door", 1)!.real === true && r.state === "won");
}
{
  const [a, b] = [newRun(), newRun()];
  check("la chiave dimezza il rumore, e ce n'è una", step(P, a, "go", 1)!.alarm === 55 && step(P, b, "go", 1, true)!.alarm === 28 && step(P, b, "go", 1, true) === null);
  check("la sonda scopre senza entrare", step(P, newRun(), "probe", 2)!.found === "camera");
}
check("la via più pulita: vuota, e con un muro di grate", clearest(emptyPlan().cells) === 4 * STEP_ALARM + Math.ceil(STEP_ALARM / 2) && clearest(plan(".G... .G... .G...").cells) === 4 * STEP_ALARM + Math.ceil((STEP_ALARM + MODULES.grate.alarm) / 2));
check("una pianta senza via d'accesso non vale", parsePlan(plan(".G.G. SGSGS S.S.S"), 99) === null);
check("né una troppo cara, o con roba che non esiste", parsePlan(plan("GG... ..... SS..."), 5) === null && parsePlan({ cells: Array(15).fill("mina"), vault: 1 }, 99) === null && parsePlan({ cells: Array(15).fill("toString"), vault: 1 }, 99) === null);
check("le disposizioni di serie rispettano sempre le regole", [1, 2, 3, 4, 5].every((s) => Array.from({ length: 300 }, () => autoPlan(planBudget(s))).every((p) => planCost(p) <= planBudget(s) && clearest(p.cells) <= CLEAR_MAX)));
check("la casa di un abitante resta la stessa", JSON.stringify(autoPlan(11, seeded("x:1"))) === JSON.stringify(autoPlan(11, seeded("x:1"))));
check("un abitante finisce sempre la corsa", Array.from({ length: 2000 }, () => residentRun(autoPlan(20), Math.random())).every((x) => x.run.state !== "in" && x.steps.length < 41));

// ---- la pianta di un giocatore
const V = await bot("casa", "blue");
check("chi comincia ha già una disposizione, e non lo tocca nessuno", !V.state().den.saved && V.state().den.budget === planBudget(1) && planCost(V.state().den.plan) > 0 && !V.state().den.guarded);
await V.act("devGrant", { xp: 9000, credits: 20000 });
check("una pianta troppo cara non si monta", !(await V.den("save", { plan: plan("GGGG. SSSS. .....") })).ok);
check("quella giusta sì", (await V.den("save", { plan: emptyPlan() })).ok && V.state().den.saved && V.state().den.plan.cells.every((m) => m === null));

// ---- derubato: stanze vuote, si arriva sempre
const cr = V.state().me.credits;
const t1 = (await V.den("dev", { who: "NYX" })).data as Tape;
await V.until((s) => s.den.tapes.length === 1);
check("con le stanze vuote il rivale arriva alla cassaforte, ma prende poco", t1.end === "robbed" && t1.loss === 600 && V.state().me.credits === cr - 600);
check("la registrazione non dice chi era", t1.who === null && V.state().den.tapes[0]!.who === null && !V.state().den.tapes[0]!.seen);
const m1 = V.state().missions.find((m) => m.title.startsWith("Rivalsa"));
check("c'è la rivalsa, e dura un giorno", Boolean(m1) && m1!.expiresAt - Date.now() > 20 * 3600_000 && V.state().mail.some((m) => m.subject === "Intrusione nel tuo gateway"));
// la catena si risale dai log veri
let to = V.state().me.gatewayIp;
let ip = V.state().me.gatewayLogs.filter((l) => l.text.startsWith("LOGIN")).at(-1)!.text.split(" ").at(-1)!;
for (let i = 0; i < 4; i += 1) {
  const relay = V.state().nodes.find((n) => n.ip === ip);
  if (!relay) break;
  await V.act("connect", { chain: [relay.id] });
  await V.until((s) => Boolean(s.op?.logs));
  const l = V.state().op!.logs!.filter((x) => x.text.startsWith("ROUTE") && x.text.endsWith(`-> ${to}`)).at(-1);
  await V.act("disconnect");
  if (!l) break;
  to = ip;
  ip = l.text.split(" ")[1]!;
}
await V.act("take", { missionId: m1!.id });
const d1 = await V.act("deliver", { missionId: m1!.id, answer: ip });
check("seguendo i log si arriva a lui e si torna in pari", d1.ok && V.state().me.credits > cr);
check("guardarla la segna come vista", (await V.den("seen", { id: V.state().den.tapes[0]!.id })).ok && V.state().den.tapes[0]!.seen);

// ---- ripreso: telecamere su tutte le vie
await V.act("devGrant", { credits: 90000, hw: { shield: 5 } });
check("Difese più alte, più punti", V.state().den.budget > planBudget(1));
// la più robusta fra tante di serie
const strong = Array.from({ length: 400 }, () => autoPlan(V.state().den.budget)).sort((a, b) => clearest(b.cells) - clearest(a.cells))[0]!;
check("una pianta robusta si monta", (await V.den("save", { plan: strong })).ok);
let caught: Tape | null = null;
for (let i = 0; i < 80 && !caught; i += 1) {
  const c0 = V.state().me.credits;
  const t = (await V.den("dev")).data as Tape;
  if (t.end !== "caught") continue;
  caught = t;
  await V.until((s) => s.me.credits !== c0);
  check("chi viene preso paga, e ha un nome", t.gain > 0 && V.state().me.credits === c0 + t.gain && Boolean(t.who));
}
check("prima o poi uno resta chiuso dentro", Boolean(caught));
check("il suo indirizzo è in rubrica, e il rivale si ricorda", V.state().me.known.some((k) => k.handle === caught?.who) && V.state().den.foes.some((f) => f.handle === caught?.who && f.caught > 0));
check("si tengono le ultime otto registrazioni", V.state().den.tapes.length <= 8);
check("conta per i traguardi", (V.state().me.counters["den:caught"] ?? 0) > 0);

// ---- l'assalto di un altro giocatore
const A = await bot("ladro", "red");
await A.act("devGrant", { xp: 9000, credits: 30000, hw: { memory: 5, cpu: 5 }, tools: { breaker: 3, firewall: 3, proxy: 3, monbypass: 3 } });
await V.den("save", { plan: plan("T.... ..... G....", 2) });
async function open(who: typeof A, target: string) {
  await who.act("connect", { chain: ["r-lantern", "r-kiln", "r-sable"], targetIp: target });
  await who.act("devGrant", { freeze: 60_000 }); // qui non si prova il trace
  for (const tool of ["monbypass", "proxy", "firewall", "breaker"]) {
    await who.act("run", { tool });
    if (tool !== "monbypass") await who.until((s) => !s.op?.tasks.some((t) => t.state === "run"), 20000);
  }
  return who.until((s) => s.op?.access === "admin", 25000);
}
check("il ladro entra da admin", await open(A, V.state().me.gatewayIp));
check("ma la cassaforte è dietro le stanze", !(await A.act("siphon")).ok && A.state().op!.rooms!.locked && A.state().op!.rooms!.run === null);
check("entra nelle stanze", (await A.den("enter")).ok && A.state().op!.rooms!.run!.ahead.join() === "quiet,quiet,hot");
check("la pianta dell'altro non arriva al suo client", !/"(camera|grate|vault|plan|cells)"/.test(JSON.stringify(A.state().op)));
await A.den("probe", { row: 2 });
check("la sonda dice che cosa c'è", A.state().op!.rooms!.run!.seen[at(2, 0)] === "grate" && A.state().op!.rooms!.run!.probes === 1);
await A.den("go", { row: 0 });
check("la telecamera non si vedeva", A.state().op!.rooms!.run!.last!.found === "camera" && A.state().op!.rooms!.run!.marked);
for (let c = 1; c < COLS; c += 1) await A.den("go", { row: 0 });
check("una mossa sbagliata non passa", !(await A.den("go", { row: 7 })).ok);
const [a0, v0] = [A.state().me.credits, V.state().me.credits];
await A.den("go", { row: 0 });
const won = await A.den("go", { row: 2 });
await V.until((s) => s.me.credits < v0);
check("porta giusta: la cassaforte si apre e i conti si svuotano", (won.data as { won?: boolean }).won === true && A.state().me.credits === a0 + 2000 && V.state().me.credits === v0 - 2000);
await A.act("disconnect");
await V.until((s) => s.den.tapes[0]?.loss === 2000);
const tp = V.state().den.tapes[0]!;
check("il proprietario ha la registrazione, col nome: l'ha ripreso", tp.end === "robbed" && tp.who === A.handle && tp.steps.length === 8 && V.state().mail.some((m) => m.subject.startsWith("La telecamera ha ripreso")));
check("i traguardi del ladro", A.state().me.counters["den:vault"] === 1);

// ---- preso nelle stanze di un altro
const W = await bot("vicino", "red");
await W.act("devGrant", { xp: 9000, credits: 20000 });
await W.den("save", { plan: plan("..... S.G.. .....") });
await A.act("devGrant", { cool: true });
if (await open(A, W.state().me.gatewayIp)) {
  await A.den("enter");
  for (let i = 0; i < COLS && A.state().op; i += 1) await A.den("go", { row: 1 });
  for (const row of [0, 2, 1]) if (A.state().op?.rooms?.run?.state === "in") await A.den("go", { row });
}
await W.until((s) => s.den.tapes.length > 0);
check("allarme a cento: preso, e chi abita lì lo sa", A.state().op === null && W.state().den.tapes[0]?.end === "caught" && W.state().den.tapes[0]?.steps.at(-1)?.alarm === ALARM_MAX && W.state().me.known.some((k) => k.handle === A.handle));

// ---- il calendario dei tentativi, con un motore in memoria e l'orologio finto (nei test veloci è spento)
delete process.env.AETHER_FAST;
const { mkdtempSync, rmSync } = await import("node:fs");
const { tmpdir } = await import("node:os");
const { join } = await import("node:path");
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installRooms } = await import("../server/rooms.ts");
const dir = mkdtempSync(join(tmpdir(), "aether-den-"));
const store = new Store(join(dir, "s.db"));
const game = new Game(store, { toast() {} });
const mod = installRooms(game);
const beat = game.onPulse.at(-1)!;
const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;
const mk = (h: string, xp: number) => {
  const a = game.createAgent(h, "red", undefined, true);
  Object.assign(a, { xp, credits: 50_000, lastSeen: clock });
  return a;
};
const [present, absent, rookie] = [mk("PRESENTE", 5000), mk("ASSENTE", 5000), mk("NUOVO", 50)];
game.online.add(present.id);
const views = (id: string) => (game.stateFor(id, true) as GameState).den;
const tries = (id: string) => views(id).foes.reduce((n, f) => n + f.tries, 0);
const run = (days: number) => {
  for (let i = 0; i < days * 288; i += 1) (clock += 300_000), beat();
};
run(10);
const [np, na] = [tries(present.id), tries(absent.id)];
check(`in dieci giorni chi è in linea ne riceve fra 10 e 35 (${np}), chi non c'è tre (${na}), chi comincia nessuno`, np >= 10 && np <= 35 && na === 3 && tries(rookie.id) === 0);
check("i conti restano interi e mai negativi, e l'assente perde al massimo 1.800 CR", [present, absent].every((a) => Number.isInteger(a.credits) && a.credits >= 0) && absent.credits >= 50_000 - 1800);
absent.lastSeen = clock;
run(4);
check(`chi torna e se ne va di nuovo ne riceve altri, al massimo tre (${tries(absent.id) - na})`, tries(absent.id) - na > 0 && tries(absent.id) - na <= 3);
mod.save();
const again = new Game(store, { toast() {} });
installRooms(again);
check("dopo un riavvio le registrazioni ci sono ancora", store.get<{ dens: Record<string, { tapes: unknown[] }> }>("den", "state")?.dens[present.id]?.tapes.length === 8);
Date.now = realNow;
rmSync(dir, { recursive: true, force: true });

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
