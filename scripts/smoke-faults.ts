// Il registro dei difetti: un errore vero nel server non ferma il gioco, diventa una riga sola con il suo conto, si legge
// solo da questa macchina, si chiude dal pannello e si riapre da solo se ricapita; e le pagine rotte di chi gioca
// arrivano senza poter riempire il registro. Alla fine, quello che resta su disco.
// Uso: scripts/test-all.sh (server e test condividono AETHER_DB)
import { readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import WebSocket from "ws";
import type { Fault, FaultReport } from "../shared/faults.ts";
import type { ServerMsg } from "../shared/types.ts";
import { Store } from "../server/db.ts";

const port = process.argv[2] ?? "7077";
const store = new Store(process.env.AETHER_DB!);
store.createAccount("admin", "provadmin99", "ag_testadmin");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 6);
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
async function open(m: Record<string, unknown>) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const pend = new Map<number, (r: Res) => void>();
  let id = 0;
  const ok = await new Promise<boolean>((done) => {
    ws.on("open", () => ws.send(JSON.stringify(m)));
    ws.on("message", (d) => {
      const x = JSON.parse(String(d)) as ServerMsg;
      if (x.t === "res") pend.get(x.id)?.(x);
      if (x.t === "auth_ok" || x.t === "auth_err") done(x.t === "auth_ok");
    });
  });
  return { ok, do: async (a: string, p: Record<string, unknown> = {}) => (await sleep(40), new Promise<Res>((r) => (pend.set((id += 1), r), ws.send(JSON.stringify({ t: "do", id, a, p }))))) };
}
const base = `http://127.0.0.1:${port}`;
const health = async () => (await (await fetch(`${base}/health`)).json()) as { ok: boolean; version: string; faults: number };
const report = async () => (await (await fetch(`${base}/faults`)).json()) as FaultReport;
const version = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

const adm = await open({ t: "auth", mode: "login", handle: "admin", pass: "provadmin99" });
const p1 = await open({ t: "auth", mode: "register", handle: `Uno_${tag}`, pass: "segreto123", faction: "red" });
const p2 = await open({ t: "auth", mode: "register", handle: `Due_${tag}`, pass: "segreto123", faction: "blue" });
check("si entra", adm.ok && p1.ok && p2.ok);
{
  const h = await health();
  check("un server appena nato non ha difetti, e dice la sua versione", h.ok && h.version === version && h.faults === 0, JSON.stringify(h));
}
let row: Fault;
{
  const r = await p1.do("devGrant", { boom: true });
  check("un errore del server diventa una risposta, non un silenzio", !r.ok && Boolean(r.error) && !/difetto di prova|Error/.test(r.error ?? ""), r.error ?? "");
  check("e la partita va avanti", (await p1.do("today", { cmd: "view" })).ok);
  await p2.do("devGrant", { boom: true });
  await p1.do("devGrant", { boom: true });
  const d = await report();
  row = d.rows[0]!;
  check("lo stesso errore è una riga sola, con quante volte è successo", d.rows.length === 1 && row.n === 3 && d.open === 1 && d.day === 1 && (await health()).faults === 1, JSON.stringify(d.rows));
  check("la riga dice dove, che cosa, in che punto del codice e con quale versione", /devGrant/.test(row.where) && /difetto di prova/.test(row.text) && /^server\/game\.ts:\d+$/.test(row.at) && row.version === version && row.last >= row.first, JSON.stringify(row));
  check("e non dice chi giocava", !JSON.stringify(d).includes(tag));
}
{
  check("chi arriva dal sito pubblico non lo legge", (await fetch(`${base}/faults`, { headers: { "x-forwarded-for": "203.0.113.9" } })).headers.get("content-type")?.includes("json") !== true);
  const ip = Object.values(networkInterfaces()).flat().find((x) => x && x.family === "IPv4" && !x.internal)?.address;
  const far = ip ? await fetch(`http://${ip}:${port}/faults`).then(async (r) => (r.headers.get("content-type")?.includes("json") ? r.text() : "")).catch(() => "") : "";
  check("e nemmeno dalla rete di casa", !far.includes("difetto di prova"), far.slice(0, 80));
  check("il pannello è solo dell'amministratore", !(await p1.do("admin.faults")).ok && !(await p1.do("admin.faultDone", { id: "*" })).ok);
}
{
  const d = (await adm.do("admin.faults")).data as FaultReport & { weigh: { kind: string; n: number; bytes: number }[] };
  check("dal pannello si vede tutto, compreso quanto pesa il mondo", d.rows[0]?.id === row.id && d.weigh.length >= 3 && d.weigh.every((w) => w.kind && w.n > 0 && w.bytes > 0) && d.weigh.every((w, i) => !i || w.bytes <= d.weigh[i - 1]!.bytes), JSON.stringify(d.weigh?.slice(0, 3)));
  check("chiuso, non conta più", (await adm.do("admin.faultDone", { id: row.id })).ok && (await health()).faults === 0 && (await report()).open === 0 && (await report()).rows.length === 1);
  await p1.do("devGrant", { boom: true });
  const again = (await report()).rows[0]!;
  check("se ricapita si riapre da solo, con il conto che continua", again.id === row.id && !again.done && again.n === 4 && (await health()).faults === 1, JSON.stringify(again));
}
{
  check("una pagina rotta arriva dallo schermo di chi gioca", (await p1.do("oops", { view: "agency", text: "TypeError: Cannot read properties of undefined (reading 'x') <img src=x> pippo@posta.it 10.1.2.3" })).ok);
  const r = (await report()).rows.find((x) => x.where === "schermo agency");
  check("ripulita: niente codice, indirizzi o posta", Boolean(r) && !/[<>@]|10\.1\.2\.3/.test(r!.text) && r!.text.length <= 200 && r!.at === "", JSON.stringify(r));
  for (let i = 0; i < 20; i += 1) await p1.do("oops", { view: `v${i}`, text: "abcdefghij".slice(0, 1 + (i % 10)).repeat(1 + i) });
  const n = (await report()).rows.filter((x) => x.where.startsWith("schermo")).length;
  check("e una persona sola non può riempire il registro", n <= 5, String(n));
  await p2.do("oops", { view: { a: 1 }, text: { b: 2 } });
  await p2.do("oops", {});
  check("dati storti non fanno danni", (await health()).ok && (await report()).rows.every((x) => typeof x.text === "string" && x.where.length <= 60));
}
{
  let ok = false;
  for (let i = 0; i < 120 && !ok; i += 1) {
    const s = store.get<{ rows: Fault[] }>("faults", "state");
    ok = Boolean(s?.rows.some((x) => x.id === row.id && x.n === 4) && s.rows.some((x) => x.where === "schermo agency"));
    if (!ok) await sleep(500);
  }
  check("il registro resta fra un riavvio e l'altro", ok);
  check("«ho visto tutto» li chiude insieme", (await adm.do("admin.faultDone", { id: "*" })).ok && (await health()).faults === 0);
}
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nIl registro dei difetti: tutto regolare");
process.exit(fails.length ? 1 : 0);
