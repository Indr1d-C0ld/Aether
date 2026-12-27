// Quanto regge il server: tanti giocatori finti insieme, su un mondo provvisorio, e quanto ci mette a rispondere.
// Ognuno conosce molti nodi; sei su dieci sono collegati a un sistema, e tutti fanno qualcosa ogni pochi secondi.
// Uso: node scripts/load.ts [giocatori,…] [secondi] [nodi conosciuti] · con PROF=cartella salva anche il profilo della CPU
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import WebSocket from "ws";
import { owned, tempDir } from "./temp-dir.ts";

const sizes = (process.argv[2] ?? "1,10,25,50,100").split(",").map(Number), secs = Number(process.argv[3] ?? 40), knows = Number(process.argv[4] ?? 250);
const root = join(import.meta.dirname, ".."), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const { Game } = await import("../server/game.ts");
const { Store } = await import("../server/db.ts");
const { installWorld, saveWorld } = await import("../server/world.ts");
const PAGES: [string, Record<string, unknown>][] = [["stock", {}], ["today", { cmd: "view" }], ["robot", { cmd: "view" }], ["radio", { cmd: "view" }], ["intel", { cmd: "view" }], ["front", { cmd: "view" }], ["ledger", { cmd: "view" }]];
const pct = (l: number[], p: number) => Math.round(([...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * p))] ?? 0) * 10) / 10;

console.log("giocatori | filo occupato % | attesa p50/p95/p99/max ms | risposta p50/p95/p99 ms | MB al minuto a testa | memoria MB | azioni riuscite");
for (const [k, n] of sizes.entries()) {
  const dir = tempDir("aether-carico-"), db = join(dir, "m.db"), port = 9300 + k;
  // il mondo di partenza: giocatori già avanti, metà rossi e metà blu
  const game = new Game(new Store(db), { toast() {} }), world = installWorld(game, () => {});
  const all = [...game.nodes.values()].filter((x) => !x.hidden && !x.inner && x.kind !== "gateway" && x.kind !== "home");
  const relays = all.filter((x) => x.kind === "relay" && (x.cls ?? "public") === "public").map((x) => x.id), goals = all.filter((x) => x.kind !== "relay").map((x) => x.id);
  const who = Array.from({ length: n }, (_, i) => {
    const a = game.createAgent(`Carico${i}`, i % 2 ? "blue" : "red");
    a.xp = 9000, a.credits = 1e6, a.fame = 60;
    a.knownNodes = [...new Set([...a.knownNodes, ...relays, ...[...goals].sort(() => Math.random() - 0.5).slice(0, Math.max(0, knows - relays.length))])];
    return { token: game.store.issueToken(a.id), goals: a.knownNodes.filter((x) => goals.includes(x)) };
  });
  saveWorld(game, world.keep);
  game.store.db.close();

  const probe = join(dir, "sonda"), prof = process.env.PROF ? ["--cpu-prof", `--cpu-prof-dir=${process.env.PROF}`, `--cpu-prof-name=carico-${n}.cpuprofile`] : [];
  const srv = owned(spawn(process.execPath, [...prof, "--import", join(root, "scripts/load-probe.mjs"), join(root, "server/main.ts")], { cwd: root, stdio: "ignore", env: { ...process.env, AETHER_DB: db, AETHER_PORT: String(port), AETHER_HOST: "127.0.0.1", AETHER_DEV: "1", AETHER_FLUSH_S: "15", PROBE: probe } }));
  for (let i = 0; i < 100; i += 1) { if (await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.ok, () => false)) break; await sleep(100); }

  let bytes = 0, on = false, ok = 0, tries = 0, stop = false;
  const lag: number[] = [], errs = new Map<string, number>();
  const run = who.map(async (w, i) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), wait = new Map<number, (m: { ok: boolean; error?: string }) => void>();
    let seq = 0;
    await new Promise<void>((r) => {
      ws.on("open", () => ws.send(JSON.stringify({ t: "hello", token: w.token, lang: "it", delta: true })));
      ws.on("message", (raw: Buffer) => {
        if (on) bytes += raw.length;
        const head = raw.toString("utf8", 0, 16);
        if (head.includes('"auth_ok"')) r();
        else if (head.includes('"res"')) { const m = JSON.parse(raw.toString()); wait.get(m.id)?.(m), wait.delete(m.id); }
      });
    });
    const act = async (a: string, p: Record<string, unknown> = {}) => {
      const id = ++seq, t = performance.now();
      const m = await new Promise<{ ok: boolean; error?: string }>((r) => (wait.set(id, r), ws.send(JSON.stringify({ t: "do", id, a, p }))));
      if (on) lag.push(performance.now() - t), (tries += 1), m.ok ? (ok += 1) : errs.set(`${a}: ${m.error}`, (errs.get(`${a}: ${m.error}`) ?? 0) + 1);
      return m;
    };
    const any = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]!;
    await sleep(Math.random() * 3000);
    while (!stop) {
      if (i % 10 < 6) {
        // una connessione vera, tenuta aperta: è qui che lo stato riparte quattro volte al secondo
        await act("connect", { chain: [...new Set([any(relays), any(relays), any(w.goals)])] });
        await act("devGrant", { freeze: 60_000 });
        for (let q = 0; q < 6 && !stop; q += 1) { await sleep(1500 + Math.random() * 2500); await act(...any(PAGES)); }
        await act("disconnect");
      } else await act(...any(PAGES));
      await sleep(1500 + Math.random() * 2500);
    }
    ws.close();
  });
  await sleep(8000);
  srv.kill("SIGUSR2"), (on = true);
  await sleep(secs * 1000);
  srv.kill("SIGUSR2"), (on = false), (stop = true);
  await Promise.race([Promise.all(run), sleep(12_000)]);
  const s = existsSync(`${probe}.1`) ? JSON.parse(readFileSync(`${probe}.1`, "utf8")) : {};
  console.log(`${n} | ${s.busy} | ${s.p50}/${s.p95}/${s.p99}/${s.max} | ${pct(lag, 0.5)}/${pct(lag, 0.95)}/${pct(lag, 0.99)} | ${(bytes / 1048576 / n / (secs / 60)).toFixed(2)} | ${s.rss} | ${ok}/${tries}`);
  if (errs.size) console.log(`   ${[...errs].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([e, c]) => `${c}× ${e}`).join(" · ")}`);
  const gone = new Promise((r) => srv.on("exit", r));
  srv.kill("SIGINT");
  await Promise.race([gone, sleep(20_000)]);
}
process.exit(0);
