// Un account solo non può fermare il server, e un'iscrizione salva tutto il mondo.
// Si accende un server come quello pubblico (senza AETHER_DEV, un salvataggio ogni cinque minuti) su un mondo suo, e gli si dà addosso:
// raffiche di azioni, connessioni che chiedono e non leggono, troppe finestre, e la corrente che va via subito dopo un'iscrizione.
// Uso: node scripts/smoke-limits.ts [porta]
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import { TOOLS } from "../shared/bench.ts";
import type { GameState, ServerMsg } from "../shared/types.ts";

const { Game } = await import("../server/game.ts");
const { Store } = await import("../server/db.ts");
const { installWorld, saveWorld } = await import("../server/world.ts");

const port = Number(process.argv[2] ?? 7077) + 3000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fails: string[] = [];
const check = (name: string, ok: unknown, more: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(more)}`}`); if (!ok) fails.push(name); };
const until = async (f: () => boolean, ms = 20_000) => { for (const end = Date.now() + ms; Date.now() < end && !f(); ) await sleep(50); return f(); };

// ---- il mondo di prova: uno che conosce 250 nodi, uno appena arrivato, uno che compra
const dir = mkdtempSync(join(tmpdir(), "aether-limiti-")), db = join(dir, "mondo.db");
const tokens: Record<string, string> = {};
let buyer = "";
{
  const game = new Game(new Store(db), { toast() {} }), world = installWorld(game, () => {});
  const vis = [...game.nodes.values()].filter((n) => !n.hidden && !n.inner && n.kind !== "gateway" && n.kind !== "home").map((n) => n.id);
  for (const [h, known] of [["Tanti", 250], ["Nuovo", 0], ["Altro", 60], ["Compra", 0]] as const) {
    const a = game.createAgent(h, "red");
    if (known) a.knownNodes = [...new Set([...a.knownNodes, ...vis.slice(0, known)])];
    if (h !== "Nuovo") (a.xp = 9000), (a.credits = 50_000);
    if (h === "Compra") buyer = a.id;
    game.store.createAccount(h, "chiave123", a.id);
    tokens[h] = game.store.issueToken(a.id);
  }
  saveWorld(game, world.keep);
  game.store.db.close();
}
const env: NodeJS.ProcessEnv = { ...process.env, AETHER_DB: db, AETHER_PORT: String(port), AETHER_HOST: "127.0.0.1", AETHER_FLUSH_S: "300" };
for (const k of ["AETHER_DEV", "AETHER_FAST", "AETHER_LIMITS"]) delete env[k];
const srv = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server/main.ts"], { cwd: join(import.meta.dirname, ".."), stdio: ["ignore", "ignore", "inherit"], env });
process.on("exit", () => (srv.kill("SIGKILL"), rmSync(dir, { recursive: true, force: true })));
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => process.exit(130));
srv.on("exit", (code) => { if (code !== null) console.log(`FAIL il server si è chiuso da solo (${code})`), process.exit(1); });
for (let i = 0; i < 300 && !(await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.ok, () => false)); i += 1) await sleep(100);
const mb = () => Math.round(Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${srv.pid}/status`, "utf8"))![1]) / 1024);

type Res = Extract<ServerMsg, { t: "res" }>;
/** `from`: l'indirizzo da cui sembra arrivare, come lo scriverebbe Apache. */
function conn(first: object, from = "10.0.0.1") {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { "x-forwarded-for": from } });
  let seq = 0;
  const wait = new Map<number, (r: Res) => void>();
  const c = {
    ws, states: 0, state: null as GameState | null, auth: "", code: 0, refused: 0, res: 0,
    act: (a: string, p: object = {}) => new Promise<Res>((r) => { const id = ++seq; wait.set(id, r); setTimeout(() => r({ t: "res", id, ok: false, error: "nessuna risposta" }), 20_000).unref(); ws.send(JSON.stringify({ t: "do", id, a, p })); }),
    /** manda e non aspetta */
    shout: (a: string, p: object = {}) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ t: "do", id: 0, a, p })); },
    in: () => until(() => c.auth !== "" || c.code !== 0),
  };
  ws.on("open", () => ws.send(JSON.stringify(first)));
  ws.on("error", () => undefined);
  ws.on("close", (code) => (c.code = code));
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw)) as ServerMsg;
    if (m.t === "auth_ok") c.auth = "ok";
    if (m.t === "auth_err") c.auth = m.error;
    if (m.t === "state" || m.t === "delta") c.states += 1;
    if (m.t === "state") c.state = { ...m.s, nodes: m.s.nodes ?? c.state?.nodes ?? [] } as GameState;
    if (m.t === "delta" && c.state) c.state = { ...c.state, ...m.s, nodes: c.state.nodes } as GameState;
    if (m.t === "res") (c.res += 1), !m.ok && /troppe richieste/.test(m.error ?? "") && (c.refused += 1), wait.get(m.id)?.(m), wait.delete(m.id);
  });
  return c;
}
const enter = async (h: string, delta = true, from?: string) => { const c = conn({ t: "hello", token: tokens[h], lang: "it", delta }, from); await c.in(); await until(() => c.states > 0); return c; };

// ---- chi gioca normalmente non incontra nessun limite
const other = await enter("Altro", true, "10.0.0.2");
{
  let slow = 0;
  for (let i = 0; i < 8; i += 1) { const n = other.states, r = await other.act("today", { cmd: "view" }); if (!r.ok) slow += 1; await until(() => other.states > n, 1500); await sleep(150); }
  check("otto azioni di fila: tutte accettate, e ognuna con il suo stato", !slow && other.states >= 9, [slow, other.states]);
}

// ---- una raffica: gli stati si raggruppano, e alla fine non manca niente
{
  const loud = await enter("Tanti"), n0 = loud.states, t0 = Date.now();
  for (let i = 0; i < 150; i += 1) loud.shout("readMail", { id: "x" }), await sleep(40);
  await until(() => loud.res >= 150);
  const secs = (Date.now() - t0) / 1000, n = loud.states - n0;
  check(`${loud.res} azioni in ${secs.toFixed(1)} s: gli stati mandati sono ${n}`, loud.res === 150 && n <= 12 + 10 * secs && n < 110, [loud.res, n, secs]);
  const r = await loud.act("pref", {}), was = loud.states;
  check("dopo la raffica si gioca ancora", loud.ws.readyState === loud.ws.OPEN && (r.ok || !/troppe/.test(r.error ?? "")) && (await until(() => loud.states > was, 5000)), r);
  loud.ws.terminate();
}

// ---- sedici connessioni che chiedono senza sosta da un indirizzo: chi gioca da un altro quasi non se ne accorge
{
  const l = await Promise.all(Array.from({ length: 16 }, (_, i) => enter(i % 2 ? "Tanti" : "Nuovo")));
  let go = true;
  const noise = l.map(async (c) => { while (go) c.shout("readMail", { id: "x" }), await sleep(42); });
  const waits: number[] = [];
  for (const end = Date.now() + 8000; Date.now() < end; await sleep(150)) { const t = performance.now(); await other.act("readMail", { id: "x" }); waits.push(Math.round(performance.now() - t)); }
  go = false, await Promise.all(noise);
  waits.sort((a, b) => a - b);
  const mid = waits[waits.length >> 1]!;
  check(`sotto assalto, dall'altro indirizzo: ${waits.length} risposte, di solito in ${mid} ms, al massimo in ${waits.at(-1)}`, waits.length >= 10 && mid < 400, waits);
  for (const c of l) c.ws.terminate();
  await sleep(1500);
}

// ---- con IPv6 una casa ha miliardi di indirizzi: si conta la rete
{
  const l = Array.from({ length: 24 }, (_, i) => conn({ t: "hello", token: "nessuno" }, `2001:db8:aa:bb::${(i + 1).toString(16)}`));
  await until(() => l.every((c) => c.auth !== "" || c.code !== 0));
  const same = conn({ t: "hello", token: "nessuno" }, "2001:db8:aa:bb:1:2:3:4"), far = conn({ t: "hello", token: "nessuno" }, "2001:db8:aa:cc::1");
  await until(() => (same.code !== 0 || same.auth !== "") && far.auth !== "");
  check("ventiquattro connessioni da una rete IPv6, la venticinquesima no; da un'altra rete sì", l.every((c) => c.code === 0) && same.code === 1013 && far.code === 0 && far.auth !== "", [l.map((c) => c.code), same.code, far.code]);
  for (const c of [...l, same, far]) c.ws.terminate();
}

// ---- un file che non c'è è un 404, non la pagina del gioco
{
  const get = (p: string) => fetch(`http://127.0.0.1:${port}${p}`).then((r) => r.status);
  check("un file sparito con una versione nuova risponde 404", (await get("/assets/index-vecchio.js")) === 404 && (await get("/niente.png")) === 404);
}

// ---- all'ingresso si scarica poco: le pagine arrivano quando si aprono
{
  const text = (p: string) => fetch(`http://127.0.0.1:${port}/${p}`).then((r) => r.text());
  const html = await text(""), first = html.match(/src="[^"]*(assets\/index-[^"]+\.js)"/)?.[1];
  if (first) {
    const seen = new Map<string, string>(), walk = async (f: string) => { if (seen.has(f)) return; seen.set(f, ""), seen.set(f, await text(f)); for (const m of seen.get(f)!.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) await walk(`assets/${m[1]}`); };
    await walk(first);
    const kb = Math.round([...seen.values()].reduce((n, x) => n + gzipSync(x).length, 0) / 1024);
    check(`l'ingresso scarica ${kb} KB compressi, meno di 230`, kb > 40 && kb < 230, [...seen.keys()]);
  } else console.log("--   client non compilato: il peso dell'ingresso non si misura");
}

// ---- troppe finestre con lo stesso handle
{
  const l = [];
  for (let i = 0; i < 8; i += 1) l.push(await enter("Nuovo", false)); // senza differenze: a ogni invio lo stato intero
  const ninth = conn({ t: "hello", token: tokens.Nuovo, lang: "it", delta: true });
  await ninth.in();
  check("otto finestre entrano, la nona no, e sa perché", l.every((c) => c.auth === "ok") && /troppe finestre/.test(ninth.auth), [l.map((c) => c.auth), ninth.auth, ninth.code]);
  l.pop()!.ws.close();
  await sleep(500);
  const back = conn({ t: "hello", token: tokens.Nuovo, lang: "it", delta: true });
  await back.in();
  check("chiusa una, si rientra", back.auth === "ok", back.auth);
  back.ws.terminate(), ninth.ws.terminate();

  // ---- quelle rimaste chiedono e non leggono
  for (const c of l) (c.ws as unknown as { _socket: { pause(): void } })._socket.pause();
  const m0 = mb();
  let peak = m0;
  for (const end = Date.now() + 15_000; Date.now() < end; ) { for (const c of l) c.shout("readMail", { id: "x" }); await sleep(45); peak = Math.max(peak, mb()); }
  check(`sette connessioni che non leggono per 15 s: la memoria passa da ${m0} a ${peak} MB al massimo`, peak - m0 < 60, [m0, peak]);
  const n = other.states, r = await other.act("today", { cmd: "view" });
  check("intanto gli altri giocano", r.ok && (await until(() => other.states > n, 5000)), r);
  // chi ricomincia a leggere si ritrova in pari
  const c = l[0]!, was = c.states;
  (c.ws as unknown as { _socket: { resume(): void } })._socket.resume();
  const again = c.ws.readyState !== c.ws.OPEN || (await until(() => c.states > was, 10_000));
  check("chi ricomincia a leggere riceve di nuovo lo stato", again && Boolean(c.state), [c.states, was, c.code]);
  for (const x of l) x.ws.terminate();
}

// ---- un'iscrizione, e subito dopo va via la corrente
{
  await sleep(1500);
  const c = await enter("Compra"), cr = c.state!.me.credits;
  let tool = "";
  for (const id of Object.keys(TOOLS)) if ((await c.act("bench", { cmd: "tool", id })).ok && (await until(() => c.state!.me.credits < cr, 1500))) { tool = id; break; }
  const spent = cr - c.state!.me.credits;
  const neo = conn({ t: "auth", mode: "register", handle: "Appena", pass: "chiave123", faction: "blue", lang: "it", delta: true });
  await neo.in();
  srv.kill("SIGKILL");
  await until(() => srv.signalCode !== null);
  const store = new Store(db);
  const docs = store.all<{ id: string; credits: number; handle: string }>("agent"), disk = docs.find((x) => x.id === buyer)!.credits;
  const has = Boolean(store.get<{ me: Record<string, { tools: string[] }> }>("bench", "state")?.me[buyer]?.tools.includes(tool));
  check("dopo un'iscrizione su disco ci sono insieme i crediti spesi e l'attrezzo comprato", neo.auth === "ok" && spent > 0 && disk === cr - spent && has && docs.some((x) => x.handle === "Appena"), { auth: neo.auth, tool, spent, disk, has });
  store.db.close();
}
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nTutto a posto");
process.exit(fails.length ? 1 : 0);
