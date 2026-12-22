// Robustezza del server in rete: messaggi e indirizzi malformati non lo fanno cadere, gli accessi non fermano il mondo,
// le differenze di stato ricostruiscono lo stato intero, chi cambia handle non lascia fantasmi in linea.
// Uso: scripts/test-all.sh
import { connect } from "node:net";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";

const port = Number(process.argv[2] ?? "7077");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tag = Math.random().toString(36).slice(2, 6);
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
const health = async () => (await (await fetch(`http://127.0.0.1:${port}/health`)).json()) as { ok: boolean; online: number };
const alive = async () => health().then((h) => h.ok, () => false);
const rawGet = (path: string) =>
  new Promise<string>((r) => {
    const s = connect(port, "127.0.0.1", () => s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
    let out = "";
    s.on("data", (d) => (out += d));
    s.on("close", () => r(out.split("\r\n")[0] ?? ""));
    s.on("error", () => r("errore"));
  });

// ---- indirizzi
for (const p of ["/%ff", "//", "/%", "/%00", "/../package.json", "/%2e%2e/%2e%2e/package.json", "/..%2fpackage.json"]) {
  const line = await rawGet(p);
  check(`GET ${p}: risposta (${line.slice(9, 12)}), server in piedi`, line.startsWith("HTTP/1.1") && (await alive()));
}
check("fuori da dist non si legge niente", !(await (await fetch(`http://127.0.0.1:${port}/..%2fpackage.json`)).text()).includes('"dependencies"'));

// ---- messaggi, prima dell'accesso
const open = () =>
  new Promise<WebSocket>((r) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    ws.on("open", () => r(ws));
    ws.on("error", () => undefined);
  });
const evil = await open();
for (const m of ["null", "1", '"x"', "[]", "{}", "{", '{"t":null}', '{"t":"hello","token":{"a":1}}', '{"t":"hello","token":null}', '{"t":"auth","mode":"login","handle":{"toString":1},"pass":{"toString":1}}', '{"t":"auth","mode":"register","handle":[],"pass":[]}', '{"t":"do","id":1,"a":null}']) evil.send(m);
await sleep(700);
check("messaggi malformati senza accesso: server in piedi", await alive());
evil.close();

// ---- un giocatore con le differenze e una seconda finestra con lo stato intero
type Bot = { state: () => GameState | null; act: (a: unknown, p?: unknown) => Promise<Extract<ServerMsg, { t: "res" }>>; ws: WebSocket; kinds: Record<string, number>; bytes: () => number; auth: (m: object) => Promise<string> };
async function bot(delta: boolean): Promise<Bot> {
  const ws = await open();
  let state: GameState | null = null;
  let bytes = 0;
  let seq = 0;
  const kinds: Record<string, number> = {};
  const pending = new Map<number, (m: Extract<ServerMsg, { t: "res" }>) => void>();
  let onAuth: (s: string) => void = () => undefined;
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw)) as ServerMsg;
    kinds[m.t] = (kinds[m.t] ?? 0) + 1;
    bytes += String(raw).length;
    if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
    if (m.t === "delta" && state) {
      const s = { ...state, ...m.s } as GameState;
      for (const k of m.gone ?? []) delete (s as unknown as Record<string, unknown>)[k];
      const by = new Map(state.nodes.map((n) => [n.id, n]));
      for (const id of m.lost ?? []) by.delete(id);
      for (const n of m.nodes ?? []) by.set(n.id, n);
      state = { ...s, nodes: [...by.values()] };
    }
    if (m.t === "res") pending.get(m.id)?.(m);
    if (m.t === "auth_ok") onAuth(m.token);
    if (m.t === "auth_err") onAuth("");
  });
  return {
    ws,
    kinds,
    state: () => state,
    bytes: () => bytes,
    auth: (m) => new Promise((r) => ((onAuth = r), ws.send(JSON.stringify({ t: "auth", mode: "register", pass: "segreto123", faction: "red", delta, ...m })))),
    act: (a, p = {}) =>
      new Promise((r) => {
        const id = ++seq;
        pending.set(id, r);
        ws.send(JSON.stringify({ t: "do", id, a, p }));
      }),
  };
}
const A = await bot(true);
const B = await bot(false);
await A.auth({ handle: `diff_${tag}` });
await B.auth({ mode: "login", handle: `diff_${tag}` });
await A.act("devGrant", { credits: 5000, xp: 9000, tools: { proxy: 3, wardialer: 3 } });
await A.act("connect", { chain: ["r-sable", "r-kiln", "halcyon-uni"] });
await sleep(1500);
await A.act("disconnect");
await A.act("wardial", { region: "eu" });
await sleep(4000);
await A.act("readMail", { id: "x" });
await sleep(150);
const norm = (s: GameState) => JSON.stringify({ ...s, serverNow: 0, nodes: [...s.nodes].sort((x, y) => x.id.localeCompare(y.id)) }, (_, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x.localeCompare(y))) : v));
check("le differenze ricostruiscono lo stato intero", norm(A.state()!) === norm(B.state()!));
check(`e pesano molto meno (${Math.round(A.bytes() / 1024)} KB contro ${Math.round(B.bytes() / 1024)})`, A.bytes() < B.bytes() / 3 && A.kinds.state === 1);

// ---- parametri ostili, da dentro
for (const p of [null, 5, "x", [], { id: { toString: 1 } }, { cmd: { toString: 1 } }]) for (const a of ["bbs", "zone", "pay", "stock", "connect"]) await A.act(a, p), await sleep(40);
const ghost = await A.act("bbs", { cmd: "call", bbs: "constructor" });
check("un BBS che si chiama «constructor» non esiste", !ghost.ok && ghost.error !== "errore interno");
A.ws.send('{"t":"do","id":9,"a":{"x":1}}');
await sleep(200);
check("parametri ostili: server in piedi, giocatore collegato", (await alive()) && A.ws.readyState === A.ws.OPEN);

// ---- cambio di handle sulla stessa connessione
B.ws.close();
await sleep(200);
const on0 = (await health()).online;
await A.auth({ handle: `altro_${tag}` });
check("chi cambia handle non lascia un fantasma in linea", (await health()).online === on0);

// ---- accessi insieme: il mondo non si ferma
const crowd = await Promise.all(Array.from({ length: 12 }, () => bot(true)));
let worst = 0;
let go = true;
const probe = (async () => {
  while (go) {
    const t0 = performance.now();
    await health();
    worst = Math.max(worst, performance.now() - t0);
    await sleep(5);
  }
})();
const toks = await Promise.all(crowd.map((c, i) => c.auth({ handle: `folla${i}_${tag}` })));
go = false;
await probe;
check(`dodici registrazioni insieme: tutte dentro, attesa massima ${Math.round(worst)} ms`, toks.every(Boolean) && worst < 400);
const twins = await Promise.all([await bot(true), await bot(true)].map((c) => c.auth({ handle: `gemello_${tag}` })));
check("due registrazioni dello stesso handle insieme: ne passa una", twins.filter(Boolean).length === 1);

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
