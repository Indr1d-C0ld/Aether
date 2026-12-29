// Un automa che ripara come una persona attenta: vede solo quello che vede chi gioca (sintomi, segni, misure) e ne tira le
// conseguenze. Serve a misurare se il tempo di riferimento, le stelle e la paga sono giusti, apparecchio per apparecchio.
// Uso: node scripts/bench-bot.ts [prove] [nudo|pieno] [occhio 0-1: quanto guarda bene prima di toccare]
import { tempDir } from "./temp-dir.ts";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { MODELS, PARTS, modelById, nodeOf, toolFor, type BenchReply, type BenchView, type ModelId, type UnitView } from "../shared/bench.ts";

process.env.AETHER_DEV = "1";
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installOrgs } = await import("../server/orgs.ts");
const { installCrowd } = await import("../server/crowd.ts");
const { installShops } = await import("../server/shops.ts");
const { installBlock } = await import("../server/block.ts");
const { installTravel } = await import("../server/travel.ts");
const { installBench } = await import("../server/bench.ts");
const { RESIDENTS } = await import("../server/crowd-gen.ts");

const N = Number(process.argv[2] ?? 20);
const kit = process.argv[3] === "pieno";
const eye = Number(process.argv[4] ?? 1);
const dir = tempDir("aether-bench-");
const game = new Game(new Store(join(dir, "s.db")), { toast() {} } as never);
const orgs = installOrgs(game);
const crowd = installCrowd(game, orgs);
const shops = installShops(game, crowd);
const block = installBlock(game, crowd, shops);
const travel = installTravel(game, crowd, shops, block);
installBench(game, crowd, shops, block, travel);
const a = game.createAgent("automa", "red", undefined, true);
type Rep = { ok: boolean; error?: string; data?: BenchReply };
const go = (p: Record<string, unknown>) => game.socialAct!(a, "bench", p) as Rep;
const view = () => (game.socialAct!(a, "bench", { cmd: "view" }) as { data: BenchView }).data;

/** Una riparazione, dall'inizio alla fine. Torna minuti, sbagli e stelle. */
export function repair(u: UnitView, close: Record<string, unknown> = {}): { min: number; par: number; wrong: number; stars: number; steps: number; ok: boolean; says: string } {
  const m = modelById.get(u.model)!;
  const id = u.id;
  let steps = 0;
  let says = "";
  const do1 = (p: Record<string, unknown>) => { steps += 1; const r = go({ unit: id, ...p }); if (r.data?.unit) u = r.data.unit; says = r.error ?? r.data?.says ?? ""; if (process.env.TRACCIA) console.log("   ", u.min, JSON.stringify(p), says); return r; };
  const looked = new Set<string>();
  const tried = new Set<string>();
  const swapped = new Set<string>();
  const fixOf = (sign: string): string => (/verde|marrone di polvere|pista della manopola|muffa|lamelle|briciole/.test(sign) ? "pulisci" : /anello|ballano/.test(sign) ? "risalda" : /regolazione|storta|avanti rispetto|collare|avvitato|martelletto|puntato/.test(sign) ? "regola" : "cambia");
  for (let turn = 0; turn < 60; turn += 1) {
    if (m.hv && !u.safe) do1({ cmd: "drain" });
    const signs = Object.entries(u.signs).filter(([k]) => !tried.has(k));
    if (signs.length) { const [k, s] = signs[0]!; tried.add(k); do1({ cmd: "fix", node: k, fix: fixOf(s.says), hold: null }); if (!Object.keys(u.signs).length) { do1({ cmd: "power" }); if (m.hv) do1({ cmd: "drain" }); } continue; }
    if (u.tested && u.outs!.every((o) => o.v === 2)) break;
    // la catena che porta all'uscita malata: si segue all'indietro
    const bad = u.outs!.filter((o) => o.v !== 2).map((o) => o.node);
    const chain: string[] = [];
    const walk = (k: string) => { if (chain.includes(k)) return; chain.push(k); for (const p of nodeOf(m, k)!.from) walk(p); };
    bad.forEach(walk);
    const fresh = u.reads.filter((x) => !x.old);
    const read = (k: string) => fresh.find((x) => x.node === k);
    const short = fresh.filter((x) => x.short);
    if (short.length) { // il corto: si cambia sulla linea, partendo dai soliti sospetti
      if (kit && !u.hot) { do1({ cmd: "heat" }); if (m.hv) do1({ cmd: "drain" }); }
      const line = u.hot?.length ? u.hot : m.nodes.map((n) => n.id).filter((k) => chain.includes(k) && !tried.has(k) && PARTS[nodeOf(m, k)!.kind].f.corto).sort((x, y) => (m.weak.includes(y) ? 9 : 0) + PARTS[nodeOf(m, y)!.kind].f.corto! - (m.weak.includes(x) ? 9 : 0) - PARTS[nodeOf(m, x)!.kind].f.corto!);
      const k = line[0];
      if (!k) { do1({ cmd: "power" }); tried.clear(); continue; }
      tried.add(k);
      do1({ cmd: "fix", node: k, fix: "cambia", hold: null });
      do1({ cmd: "power" });
      continue;
    }
    // un pezzo che dà male mentre chi lo nutre dà bene è il colpevole
    const good = (k: string) => read(k)?.v === 2 || swapped.has(k);
    const guilty = chain.find((k) => { const r = read(k); if (!r || r.v === 2 || swapped.has(k)) return false; return nodeOf(m, k)!.from.every(good); });
    if (guilty) {
      if (!looked.has(guilty)) { looked.add(guilty); do1({ cmd: "look", node: guilty }); if (Object.keys(u.signs).some((k) => !tried.has(k))) continue; }
      // il tester non sa dire se un segnale è bello: chi sta a monte e si può regolare o pulire si prova prima di cambiare
      if (read(guilty)!.v !== 0) {
        const up: string[] = [];
        const back = (k: string) => { if (up.includes(k)) return; up.push(k); for (const p of nodeOf(m, k)!.from) if (read(p)?.rough || !read(p) || p === guilty) back(p); };
        back(guilty);
        const soft = up.find((k) => !tried.has(k) && (PARTS[nodeOf(m, k)!.kind].f.starato || PARTS[nodeOf(m, k)!.kind].f.ossido));
        if (soft) { tried.add(soft); const f = PARTS[nodeOf(m, soft)!.kind].f; if (f.starato) do1({ cmd: "fix", node: soft, fix: "regola", hold: null }); if (f.ossido) do1({ cmd: "fix", node: soft, fix: "pulisci", hold: null }); do1({ cmd: "power" }); if (m.hv) do1({ cmd: "drain" }); continue; }
        const hard = up.find((k) => !swapped.has(k));
        if (hard) { swapped.add(hard); tried.add(hard); do1({ cmd: "fix", node: hard, fix: "cambia", hold: null }); do1({ cmd: "power" }); if (m.hv) do1({ cmd: "drain" }); continue; }
      }
      const n = nodeOf(m, guilty)!;
      const v = read(guilty)!.v;
      const f = PARTS[n.kind].f;
      const how = v === 0 ? (f.saldatura && !PARTS[n.kind].plug && tried.has(guilty) ? "risalda" : "cambia") : tried.has(guilty) ? "cambia" : f.starato ? "regola" : f.ossido ? "pulisci" : "cambia";
      tried.add(guilty);
      if (how === "cambia") swapped.add(guilty);
      do1({ cmd: "fix", node: guilty, fix: how, hold: null });
      do1({ cmd: "power" });
      if (m.hv) do1({ cmd: "drain" });
      continue;
    }
    // prima un'occhiata, dove i punti deboli sono tanti; poi si misura a metà strada
    const next = [...chain].sort((x, y) => (m.weak.includes(y) ? 1 : 0) - (m.weak.includes(x) ? 1 : 0)).find((k) => !u.seen.includes(k) && !looked.has(k));
    if (next && looked.size < Math.ceil(3 * eye)) { looked.add(next); do1({ cmd: "look", node: next }); continue; }
    const open = chain.filter((k) => !read(k));
    const bads = chain.filter((k) => read(k) && read(k)!.v !== 2);
    const pool = bads.length ? nodeOf(m, bads.at(-1)!)!.from.filter((k) => !read(k)) : open.filter((_, i) => i === Math.floor(open.length / 3));
    const q = pool[0] ?? open[0];
    if (!q) { do1({ cmd: "power" }); if (tried.size > 20) break; for (const k of chain) if (!looked.has(k)) { looked.add(k); do1({ cmd: "look", node: k }); break; } if (looked.size >= chain.length) break; continue; }
    const sig = PARTS[nodeOf(m, q)!.kind].sig;
    const tool = toolFor(sig);
    do1({ cmd: "probe", node: q, tool: tool === "oscillo" && !kit ? "tester" : tool });
  }
  const o = { min: u.min, par: u.par, wrong: u.wrong };
  const r = go({ cmd: "close", unit: id, ...close });
  return { ...o, stars: r.data?.closed?.stars ?? 0, steps, ok: r.ok, says: r.error ?? r.data?.says ?? says };
}

if (import.meta.main) {
  go({ cmd: "dev", credits: 1e7, ...(kit ? { kit: true } : {}) });
  const rows: { id: ModelId; n: number; min: number; par: number; wrong: number; stars: number; pay: number; steps: number }[] = [];
  let fail = 0;
  for (const m of MODELS.filter((x) => !process.env.SOLO || x.id === process.env.SOLO)) for (const n of [1, 2, 3]) {
    const l: (ReturnType<typeof repair> & { pay: number })[] = [];
    for (let i = 0; i < N; i += 1) {
      // si salta la parte del cliente: il guasto a caso viene dal seme
      go({ cmd: "dev", job: m.id, seed: i * 131 + n * 7 + 1, pid: RESIDENTS[i % RESIDENTS.length]!.id, book: JSON.stringify({ done: n === 1 ? 0 : 60 }) });
      const v = view();
      const o = v.offers[0]!;
      const c0 = a.credits;
      const t = go({ cmd: "take", id: o.id });
      if (!t.data?.unit) { console.log("non preso", t.error); break; }
      const u = t.data.unit;
      const truth = (game.socialAct!(a, "bench", { cmd: "dev" }) as { data: { truth: { id: string; st: object }[] } }).data.truth.find((x) => x.id === u.id)!;
      if (n > 1 && Object.keys(truth.st).length < n) { go({ cmd: "drop", id: view().jobs[0]!.id }); continue; }
      if (process.env.TRACCIA) console.log(m.id, JSON.stringify(truth.st));
      const r = repair(u);
      if (!r.ok || !r.stars) (fail += 1), fail < 6 && console.log("  ko", m.id, n, JSON.stringify(truth.st), r.says, r.steps);
      if (view().jobs.length) go({ cmd: "drop", id: view().jobs[0]!.id });
      l.push({ ...r, pay: a.credits - c0 });
    }
    const avg = (f: (x: (typeof l)[number]) => number) => l.reduce((s, x) => s + f(x), 0) / Math.max(1, l.length);
    rows.push({ id: m.id, n, min: avg((x) => x.min), par: avg((x) => x.par), wrong: avg((x) => x.wrong), stars: avg((x) => x.stars), pay: avg((x) => x.pay), steps: avg((x) => x.steps) });
  }
  for (const m of MODELS) console.log(m.id.padEnd(11), rows.filter((r) => r.id === m.id).map((r) => `${r.n}: ${r.min.toFixed(0).padStart(3)}/${r.par.toFixed(0).padStart(3)} min ${r.stars.toFixed(1)}★ ${r.wrong.toFixed(1)}✗ ${r.pay.toFixed(0).padStart(4)}cr ${r.steps.toFixed(0)}p`).join("  |  "));
  const all = (n: number, f: (r: (typeof rows)[number]) => number) => (rows.filter((r) => r.n === n).reduce((s, r) => s + f(r), 0) / MODELS.length).toFixed(2);
  for (const n of [1, 2, 3]) console.log(`guasti ${n}: tempo/riferimento ${all(n, (r) => r.min / r.par)}, stelle ${all(n, (r) => r.stars)}, sbagli ${all(n, (r) => r.wrong)}, netto ${all(n, (r) => r.pay)}`);
  console.log("falliti", fail);
  rmSync(dir, { recursive: true, force: true });
  process.exit(0);
}
