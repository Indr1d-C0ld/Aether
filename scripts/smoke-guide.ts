// La guida alla prima missione: due giocatori nuovi fanno soltanto quello che la guida dice (shared/guide.ts), e arrivano
// alla consegna. Il nodo di prova è stato rovinato apposta da altri. Poi: chiuderla, riaprirla, schede che si aprono.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { closedTabs, guideStep, myLines, type GuideUi } from "../shared/guide.ts";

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
  const ui: GuideUi = { view: "map", route: [], selected: null };
  const seen: string[] = [];
  const errors: string[] = [];
  let best = 0;
  for (let i = 0; i < 400; i += 1) {
    const s = b.state();
    // come fa il deck: al collegamento la console, allo stacco la mappa
    if (s.op && ui.view === "map" && ui.route.length + 1 && seen.at(-1) === "connect") ui.view = "conn";
    if (!s.op && ui.view === "conn") (ui.view = "map"), (ui.route = []);
    const st = guideStep(s, ui);
    if (!st) break;
    if (seen.at(-1) !== st.id) seen.push(st.id);
    if (st.n < best) errors.push(`${st.id}: torna indietro da ${best} a ${st.n}`);
    best = Math.max(best, st.n);
    if (!st.wait && !st.hot && !st.act) errors.push(`${st.id}: niente da toccare`);
    if (st.id === stop || st.id === "next") break;
    const m = s.missions.find((x) => x.id === s.me.guide!.mission);
    let r: Res | null = null;
    if (st.act?.kind === "go") ui.view = st.act.view;
    else if (st.act?.kind === "select") ui.selected = st.act.node;
    else if (st.id === "take") r = await b.act("take", { missionId: m!.id });
    else if (st.id === "hop") ui.route = [...ui.route, ui.selected!];
    else if (st.id === "connect") r = await b.act("connect", { chain: [...ui.route, ui.selected] });
    else if (st.id === "firewall" || st.id === "breaker") r = await b.act("run", { tool: st.id });
    else if (st.id === "copy") r = await b.act("copy", { fileId: "syllabus" });
    else if (st.id === "logs") r = await b.act("run", { tool: "logdel", logIds: myLines(s) });
    else if (st.id === "client") r = await b.act("clientLogin");
    else if (st.id === "harden") r = await b.act("run", { tool: "patch", mode: "harden" });
    else if (st.id === "leave") r = await b.act("disconnect");
    else if (st.id === "deliver") r = await b.act("deliver", { missionId: m!.id });
    else if (st.wait) await sleep(250);
    else errors.push(`${st.id}: passo senza azione`);
    if (r && !r.ok) errors.push(`${st.id}: ${r.error}`);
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
  await b.act("run", { tool: "firewall" });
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
check("chi comincia ha la guida e poche schede", red.state().me.guide?.stage === "job" && closedTabs(red.state()).length === 12);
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
