// La guida alla prima missione: due giocatori nuovi fanno soltanto quello che la guida dice (shared/guide.ts), e arrivano
// alla consegna. Il nodo di prova è stato rovinato apposta da altri. Poi: chiuderla, riaprirla, schede che si aprono.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { HUNT_PATH, closedTabs, guideStep, myLines, type GuideUi } from "../shared/guide.ts";
import { minority } from "../shared/balance.ts";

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
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "state") {
        state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
        r();
      }
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    const res = await new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
    await sleep(90);
    return res;
  };
  return { state: () => state!, act };
}
type Bot = Awaited<ReturnType<typeof bot>>;

/** Fa quello che dice il passo, come farebbe chi tocca il comando illuminato. Torna i passi visti. */
async function follow(b: Bot, stop?: string) {
  const ui: GuideUi = { view: "map", route: [], selected: null, notes: [] };
  const seen: string[] = [];
  const errors: string[] = [];
  let best = 0;
  for (let i = 0; i < 400; i += 1) {
    const s = b.state();
    // come fa il deck: al collegamento la console, allo stacco la mappa
    if (s.op && ui.view === "map" && ui.route.length + 1 && seen.at(-1)?.startsWith("connect")) ui.view = "conn";
    if (!s.op && ui.view === "conn") (ui.view = "map"), (ui.route = []);
    const st = guideStep(s, ui);
    if (!st) break;
    if (seen.at(-1) !== st.id) seen.push(st.id);
    if (st.n < best) errors.push(`${st.id}: torna indietro da ${best} a ${st.n}`);
    best = Math.max(best, st.n);
    if (!st.wait && !st.hot && !st.act) errors.push(`${st.id}: niente da toccare`);
    if (st.id === stop || st.id === "next" || st.id === "hunted") break;
    const m = s.missions.find((x) => x.id === s.me.guide!.mission);
    let r: Res | null = null;
    if (st.act?.kind === "go") ui.view = st.act.view;
    else if (st.act?.kind === "select") ui.selected = st.act.node;
    else if (st.id === "take") r = await b.act("take", { missionId: m!.id });
    else if (st.id === "hop") ui.route = [...ui.route, ui.selected!];
    else if (st.id.startsWith("connect")) r = await b.act("connect", { chain: [...ui.route, ui.selected] });
    else if (st.id === "firewall" || st.id === "breaker") r = await b.act("run", { tool: st.id });
    else if (st.id === "copy") r = await b.act("copy", { fileId: "syllabus" });
    else if (st.id === "logs") r = await b.act("run", { tool: "logdel", logIds: myLines(s) });
    else if (st.id === "client") r = await b.act("clientLogin");
    else if (st.id === "harden") r = await b.act("run", { tool: "patch", mode: "harden" });
    else if (st.id.startsWith("read")) {
      // la riga illuminata, letta com'è scritta: si segna il primo indirizzo
      const line = s.op!.logs!.find((l) => st.hot!.includes(l.id));
      const ip = /\d+\.\d+\.\d+\.\d+/.exec(line?.text ?? "")?.[0];
      if (ip) ui.notes!.push(ip);
      else errors.push(`${st.id}: la riga non c'è`);
    } else if (st.id.startsWith("leave")) r = await b.act("disconnect");
    else if (st.id === "deliver") r = await b.act("deliver", { missionId: m!.id, ...(m!.needsAnswer ? { answer: ui.notes!.at(-1) } : {}) });
    else if (st.wait) await sleep(250);
    else errors.push(`${st.id}: passo senza azione`);
    if (r && !r.ok) errors.push(`${st.id}: ${r.error}`);
    // la mossa è partita: prima di guardare il passo dopo si aspetta lo stato nuovo, che su una macchina carica può tardare
    if (r?.ok) for (let k = 0; k < 40 && b.state() === s; k += 1) await sleep(50);
    if (errors.length > 4) break;
  }
  return { seen, errors, ui };
}

// ---- qualcuno ha rovinato i due nodi di prova
const vandal = await bot("vandalo", "red");
const zealot = await bot("zelante", "blue");
for (const b of [vandal, zealot]) await b.act("devGrant", { xp: 9000, credits: 50000, tools: { proxy: 3, firewall: 3, breaker: 3, patch: 3, logdel: 3 }, hw: { cpu: 5, modem: 5, memory: 5 } });
const breakIn = async (b: Bot, node: string) => {
  await b.act("connect", { chain: ["r-sable", node] });
  await b.act("devGrant", { freeze: 120_000 });
  for (const tool of ["proxy", "firewall"]) await b.act("run", { tool });
  for (let i = 0; i < 60 && b.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
  await b.act("run", { tool: "breaker" });
  for (let i = 0; i < 120 && b.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
};
await breakIn(vandal, "halcyon-uni");
await vandal.act("delete", { fileId: "syllabus" });
for (let i = 0; i < 50 && vandal.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
const erased = !vandal.state().op?.files?.some((f) => f.id === "syllabus"); // ai rossi un file cancellato non compare
await vandal.act("disconnect");
await breakIn(zealot, "halcyon-uni");
await zealot.act("run", { tool: "patch", mode: "harden" });
for (let i = 0; i < 80 && zealot.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
await zealot.act("disconnect");
await breakIn(zealot, "lumen-news");
await zealot.act("run", { tool: "patch", mode: "harden" });
for (let i = 0; i < 80 && zealot.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
await zealot.act("disconnect");
const red = await bot("novizio", "red");
check("(il nodo di prova è davvero rovinato: file cancellato, firewall più alto)", erased && red.state().nodes.find((n) => n.id === "halcyon-uni")!.sec.firewall > 1);

// ---- rosso: solo quello che dice la guida
check("chi comincia ha la guida e poche schede", red.state().me.guide?.stage === "job" && closedTabs(red.state()).length === 14);
const c0 = red.state().me.credits;
const r = await follow(red);
check(`rosso: dalla bacheca alla consegna (${r.seen.join(" → ")})`, r.seen.at(-1) === "next" && r.errors.length === 0);
for (const e of r.errors) console.log("     ", e);
check("il rosso ha usato due relay, ripulito il log e incassato", ["relay", "hop", "logs", "leave", "deliver"].every((x) => r.seen.includes(x)) && red.state().me.credits > c0 && red.state().me.stats.caught === 0);
check("consegnato il primo lavoro si aprono le prime schede", !closedTabs(red.state()).includes("shop") && closedTabs(red.state()).includes("lab"));
await red.act("guide", { cmd: "off" });
check("chiusa la guida, non torna e non regala un altro lavoro", guideStep(red.state(), r.ui) === null && !(await red.act("guide", { cmd: "again" })).ok && !(await red.act("guide", { cmd: "on" })).ok);

// ---- blu
const blue = await bot("recluta", "blue");
const b = await follow(blue);
check(`blu: dalla bacheca alla consegna (${b.seen.join(" → ")})`, b.seen.at(-1) === "next" && b.errors.length === 0);
for (const e of b.errors) console.log("     ", e);

// ---- blu: la prima caccia
check("consegnato il primo turno, c'è una caccia da accettare", blue.state().missions.some((m) => m.type === "hunt" && m.id === blue.state().me.guide?.mission && m.status === "open"));
await blue.act("guide", { cmd: "on" });
await blue.act("take", { missionId: blue.state().me.guide!.mission });
const trail = () => blue.state().me.guide!.trail!;
check("accettata, le prove ci sono su tutti e tre i nodi", trail().map((x) => x.node).join() === HUNT_PATH.join() && trail().every((x) => x.line && x.ip));
const culprit = trail().at(-1)!.ip;
// intanto un rosso cancella il log del nodo violato
await breakIn(vandal, HUNT_PATH[0]!);
const lines = vandal.state().op!.logs!.filter((l) => !l.gap).map((l) => l.id);
await vandal.act("run", { tool: "logdel", logIds: lines });
for (let i = 0; i < 80 && vandal.state().op?.tasks.some((k) => k.state === "run"); i += 1) await sleep(200);
await vandal.act("disconnect");
await blue.act("guide", { cmd: "on" }); // si fa ridare lo stato
check(`(un rosso ha cancellato le prove: ${lines.length} righe)`, lines.length > 0 && !trail()[0]!.line);
const wrong = await blue.act("deliver", { missionId: blue.state().me.guide!.mission, answer: "1.2.3.4" });
check("un indirizzo sbagliato qui non costa il contratto", !wrong.ok && blue.state().missions.some((m) => m.id === blue.state().me.guide!.mission && m.mine));
const cr = blue.state().me.credits;
const h = await follow(blue);
check(`caccia: dal log al gateway (${h.seen.join(" → ")})`, h.seen.at(-1) === "hunted" && h.errors.length === 0);
for (const e of h.errors) console.log("     ", e);
check("il colpevole è quello vero, pagata e registrata", h.ui.notes!.at(-1) === culprit && blue.state().me.credits > cr && blue.state().me.stats.attributions === 1);
await blue.act("guide", { cmd: "off" });
check("finita la caccia la guida non torna", guideStep(blue.state(), h.ui) === null && !(await blue.act("guide", { cmd: "again" })).ok && !(await blue.act("guide", { cmd: "on" })).ok);

// ---- il premio a chi è in minoranza
check("minoranza: conta la differenza, e sparisce quando le parti si avvicinano", minority(3, 0)?.pct === 25 && minority(3, 1)?.side === "blue" && minority(3, 1)!.pct < 25 && minority(3, 2) === null && minority(0, 0) === null && minority(2, 9)?.side === "red");
check("il primo che arriva trova il premio che ha letto, e i compagni lo abbassano", minority(3, 1, "blue")?.pct === minority(3, 0)?.pct && minority(3, 1, "blue")?.blue === 1 && minority(3, 2, "blue")!.pct < 25 && minority(3, 3, "blue") === null && minority(3, 3, "red") === null);
// iscritti e basta: contano anche se non hanno ancora giocato
for (let i = 0; i < 4; i += 1) await bot(`folla${i}`, "red");
const poster = ((await (await fetch(`http://127.0.0.1:${port}/health`)).json()) as { minority: ReturnType<typeof minority> }).minority;
check(`con più rossi il premio va ai blu, e si legge prima di iscriversi (+${poster?.pct}%)`, poster?.side === "blue" && poster.pct > 0);
const late = await bot("tardivo", "blue");
const few = late.state().me.minority;
check(`appena entrato trova quel premio (${few?.blue} contro ${few?.red}: +${few?.pct}%)`, few?.side === "blue" && few.pct === poster!.pct && few.blue === poster!.blue + 1);
const base = late.state().missions.find((m) => m.id === late.state().me.guide!.mission)!.reward;
const c1 = late.state().me.credits;
await follow(late);
check("e la consegna lo paga davvero", late.state().me.credits - c1 === Math.round(base * (1 + few!.pct / 100)));

// ---- chi chiude, riapre, abbandona
const free = await bot("indocile", "red");
await free.act("guide", { cmd: "off" });
check("«faccio da me» la chiude", guideStep(free.state(), r.ui) === null);
await free.act("guide", { cmd: "on" });
check("e finché c'è il lavoro di prova si riapre", free.state().me.guide?.stage === "job");
await follow(free, "firewall");
await free.act("disconnect");
const back = await follow(free, "firewall");
check("chi stacca a metà ritrova la strada", back.seen.at(-1) === "firewall" && back.errors.length === 0);
await free.act("devGrant", { xp: 2000 });
check("con l'esperienza si apre tutto", closedTabs(free.state()).length === 0);

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
