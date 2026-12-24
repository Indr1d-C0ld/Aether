// Un automa che gioca «Sul posto» come una persona prudente: vede solo quello che vede chi gioca, aspetta che la guardia
// passi, si nasconde, usa quello che trova. Serve a misurare se le sedi sono difficili il giusto, mestiere per mestiere.
// Uso: node scripts/site-bot.ts [prove] [prudenza 0-1] [attrezzi: nudo|medio|pieno] [notte|giorno] [parte/parti]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GW, at, isDoor, xOf, yOf } from "../shared/site-plan.ts";
import { RONDA_T, beside, canPass, levelOf, los, route, type RunView, type SiteView } from "../shared/site.ts";

process.env.AETHER_DEV = "1";
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installOrgs } = await import("../server/orgs.ts");
const { installCrowd } = await import("../server/crowd.ts");
const { installShops } = await import("../server/shops.ts");
const { installBlock } = await import("../server/block.ts");
const { installTravel } = await import("../server/travel.ts");
const { installSite } = await import("../server/site.ts");
const { TOWNS } = await import("../server/crowd-gen.ts");

export const KITS = {
  nudo: { tools: { grimaldelli: 1 }, wear: null, dress: [] as string[] },
  medio: { tools: { grimaldelli: 2, suole: 1, moneta: 5, spray: 2 }, wear: "pulizie", dress: ["pulizie"] },
  pieno: { tools: { grimaldelli: 3, suole: 2, moneta: 9, spray: 5, corda: 1, macchina: 1, disturbatore: 3, bocconcini: 3, termos: 2 }, wear: "tecnico", dress: ["tecnico", "guardia"] },
};
const dir = mkdtempSync(join(tmpdir(), "aether-bot-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} } as never);
const orgs = installOrgs(game);
const crowd = installCrowd(game, orgs);
const shops = installShops(game, crowd);
const block = installBlock(game, crowd, shops);
const travel = installTravel(game, crowd, shops, block);
const site = installSite(game, orgs, crowd, shops, block, travel);
const a = game.createAgent("automa", "red", undefined, true);

type Rep = { ok: boolean; error?: string; data?: { site: SiteView; stop?: string | null; me?: { run: unknown } } };
const go = (p: Record<string, unknown>) => game.socialAct!(a, "site", p) as Rep;
let last: SiteView;
const loud = process.env.TRACCIA ? Number(process.env.TRACCIA) : 0; // racconta i primi colpi, mossa per mossa
let told = 0;
const say = (p: Record<string, unknown>) => {
  const r = go(p);
  if (r.ok && r.data?.site) last = r.data.site;
  if (p.cmd === "enter") told += 1;
  const v = last?.run;
  if (loud && told <= loud && v) console.log(`t${v.t} (${v.x},${v.y}) ${v.here} · ${JSON.stringify(p)} → ${r.ok ? (r.data?.stop ?? "ok") : r.error} · allerta ${v.alert} · ${v.foes.map((f) => `${f.k}${f.vague ? "?" : ""}(${f.x},${f.y}) ${f.st} ${f.sus}`).join(" ")}`);
  return r;
};

/** Un colpo intero. Torna come è finito e quanto ci ha messo. */
export function play(care: number): RunView {
  const mine = () => site.state.me[a.id]!.run!;
  const bad = new Map<string, number>();
  let idle = 0;
  for (let i = 0; i < 700; i += 1) {
    const v = last.run!;
    if (v.end) return v;
    if (v.caught) {
      const o = [...v.caught.opts].filter((x) => !x.why && x.id !== "arrenditi").sort((p, q) => p.risk - q.risk)[0] ?? v.caught.opts.find((x) => x.id === "arrenditi")!;
      say({ cmd: "grab", opt: o.id });
      continue;
    }
    const r = mine();
    const l = levelOf(r);
    const here = at(v.x, v.y);
    const foes = v.foes.filter((f) => f.k !== "gente" && f.st !== "dorme");
    const chase = foes.some((f) => f.st === "insegue");
    const wanted = v.mode === "collaudo" ? r.flaws.filter((f) => !f.seen).map((f) => l.objs[f.o]!) : l.objs.filter((o) => (["schedario", "teca", "cassaforte"].includes(o.k)) && !r.used.includes(o.i) && !bad.has(`o${o.i}`) && !(o.k === "schedario" && r.loot.some((x) => x.k === "carte")));
    const full = v.loot.length >= 2 || (v.loot.length && (v.alert > 55 || v.t > 170)) || v.t > 330 || !wanted.length || v.alarm !== null;
    // quello che è a portata di mano
    const goal = v.acts.flatMap((x) => (x.k === "obj" && !full ? x.opts.filter((o) => !o.why && ["foto", "teca", "difetto"].includes(o.id)).map((o) => ({ x, o })) : []))[0];
    if (full && !chase && v.acts.some((x) => x.k === "exit")) { say({ cmd: "act", k: "exit", ref: v.acts.find((x) => x.k === "exit")!.ref, opt: "esci" }); continue; }
    if (chase && v.acts.some((x) => x.k === "exit")) { say({ cmd: "act", k: "exit", ref: v.acts.find((x) => x.k === "exit")!.ref, opt: "esci" }); continue; }
    // il pericolo: qualcuno guarda di qua, o viene di qua
    const close = foes.filter((f) => Math.hypot(f.x - v.x, f.y - v.y) < (f.vague ? 3.5 : 6.5) && f.st !== "insegue");
    const seen = close.some((f) => !f.vague && Math.abs(Math.atan2(Math.sin(Math.atan2(v.y - f.y, v.x - f.x) - f.a), Math.cos(Math.atan2(v.y - f.y, v.x - f.x) - f.a))) < 1.1 && los(l, r, f.x, f.y, v.x, v.y) > 0);
    if (v.hide && close.length && idle < 14) { idle += 1; say({ cmd: "wait", n: 3 }); continue; }
    if (!chase && (seen || (close.length && Math.random() < care * 0.5)) && idle < 14) {
      idle += 1;
      const h = v.acts.find((x) => x.opts.some((o) => o.id === "nascondi" && !o.why));
      if (h) { say({ cmd: "act", k: "obj", ref: h.ref, opt: "nascondi" }); continue; }
      // il quadretto più vicino da cui non si è visti
      let best: { c: number; s: number } | null = null;
      for (let c = 0; c < l.cells.length; c += 1) {
        if (l.solid[c] || isDoor(l.cells[c]!) || Math.abs(xOf(c) - v.x) + Math.abs(yOf(c) - v.y) > 7) continue;
        const safe = close.every((f) => !los(l, r, f.x, f.y, xOf(c), yOf(c)));
        if (!safe) continue;
        const n = route(l, r, here, c, false)?.length;
        if (n === undefined) continue;
        const s = n - Math.min(...close.map((f) => Math.hypot(f.x - xOf(c), f.y - yOf(c)))) * 0.4;
        if (!best || s < best.s) best = { c, s };
      }
      if (best && best.c !== here) { say({ cmd: "move", c: best.c, fast: false }); continue; }
      say({ cmd: "wait", n: 2 });
      continue;
    }
    idle = Math.max(0, idle - 0.25);
    if (goal && !chase) { if (!say({ cmd: "act", k: "obj", ref: goal.x.ref, opt: goal.o.id }).ok) bad.set(`o${goal.x.ref}`, 1); continue; }
    // la cassaforte: con ▲ e ▼ si va per metà
    const safe = !full && v.acts.find((x) => x.pad?.kind === "ghiere");
    if (safe && !chase) {
      const lo = [0, 0, 0], hi = [9, 9, 9];
      for (const t of safe.pad!.tries) [...t.r].forEach((c, k) => { const n = Number(t.v[k]); if (c === "●") lo[k] = hi[k] = n; else if (c === "▲") lo[k] = Math.max(lo[k]!, n + 1); else hi[k] = Math.min(hi[k]!, n - 1); });
      say({ cmd: "pad", k: "obj", ref: safe.ref, v: lo.map((n, k) => Math.floor((n + hi[k]!) / 2)).join("") });
      continue;
    }
    // inseguiti: dove si arriva prima di chi insegue, meglio se è un'uscita, meglio se non si vede
    if (chase) {
      const hot = foes.filter((f) => f.st === "insegue");
      let best: { c: number; s: number } | null = null;
      for (let c = 0; c < l.cells.length; c += 1) {
        if (l.solid[c] || isDoor(l.cells[c]!)) continue;
        const n = route(l, r, here, c, false)?.length;
        if (!n || n > 16) continue;
        const his = Math.min(...hot.map((f) => route(l, r, at(f.x, f.y), c, true)?.length ?? 40));
        const mine2 = n - Math.min(n / 2, v.breath);
        if (his <= mine2 + 1) continue;
        const s = (his - mine2) + ([l.entry.main, l.entry.service].includes(c) ? 9 : 0) + (hot.every((f) => !los(l, r, f.x, f.y, xOf(c), yOf(c))) ? 4 : 0);
        if (!best || s > best.s) best = { c, s };
      }
      if (best && say({ cmd: "move", c: best.c, fast: true }).ok) continue;
      say({ cmd: "wait", n: 1 });
      continue;
    }
    // dove andare: verso il prossimo oggetto o verso un'uscita, porte comprese
    const outs = [l.entry.main, l.entry.service];
    const targets = full || chase ? outs : wanted.flatMap((o) => beside(l, o));
    const open = targets.map((c) => ({ c, n: route(l, r, here, c, false)?.length ?? 999 })).filter((x) => x.n < 999).sort((p, q) => p.n - q.n)[0];
    if (open && open.n) { if (!say({ cmd: "move", c: open.c, fast: chase && v.breath > 1 }).ok) say({ cmd: "wait", n: 1 }); continue; }
    if (open) { say({ cmd: "wait", n: 1 }); if (bad.set(`w${here}`, (bad.get(`w${here}`) ?? 0) + 1).get(`w${here}`)! > 6) for (const o of wanted) if (beside(l, o).includes(here)) bad.set(`o${o.i}`, 1); continue; }
    // una porta chiusa in mezzo: la prima sul percorso di chi può passare ovunque
    const all = targets.map((c) => route(l, r, here, c, true)).filter((p): p is number[] => Boolean(p)).sort((p, q) => p.length - q.length)[0];
    const door = all?.find((c) => !canPass(l, r, c, false));
    if (door === undefined) { for (const o of wanted) bad.set(`o${o.i}`, 1); say({ cmd: "wait", n: 2 }); continue; }
    const near = v.acts.find((x) => x.k === "door" && x.ref === door);
    if (!near) { if (!say({ cmd: "move", c: door, fast: chase }).ok) { say({ cmd: "wait", n: 1 }); bad.set(`d${door}`, (bad.get(`d${door}`) ?? 0) + 1); if (bad.get(`d${door}`)! > 5) for (const o of wanted) bad.set(`o${o.i}`, 1); } continue; }
    if (near.pad) {
      const ds = [...near.pad.hint.matchAll(/\d/g)].map((m) => m[0]!);
      const perms = (x: string[]): string[] => (x.length < 2 ? [x.join("")] : x.flatMap((c, i2) => perms([...x.slice(0, i2), ...x.slice(i2 + 1)]).map((q) => c + q)));
      const ok = perms(ds).filter((q) => near.pad!.tries.every((t) => [...t.v].every((c, k) => (q[k] === c) === (t.r[k] === "●"))));
      say({ cmd: "pad", k: "door", ref: door, v: ok[0]! });
      continue;
    }
    const o = near.opts.find((x) => !x.why && ["scassina", "lettore"].includes(x.id)) ?? near.opts.find((x) => x.id === "spalla")!;
    say({ cmd: "act", k: "door", ref: door, opt: o.id });
  }
  say({ cmd: "quit" });
  return last.run!;
}

/** Una notte di guardia: si corre dove si è sentito qualcosa, e intanto si gira. */
export function watch(): RunView {
  let leg = 0;
  let done = 0;
  for (let i = 0; i < 500; i += 1) {
    const v = last.run!;
    if (v.end) return v;
    const l = levelOf(site.state.me[a.id]!.run!);
    const t = v.foes.find((f) => f.k === "ladro");
    const m = v.marks.filter((x) => x.t > done).at(-1);
    const near = (c: number) => (l.solid[c] || isDoor(l.cells[c]!) ? ([c - 1, c + 1, c - GW, c + GW].find((q) => !l.solid[q] && !isDoor(l.cells[q] ?? "#")) ?? l.entry.main) : c);
    if (m) done = m.t;
    const to = t ? at(t.x, t.y) : m ? near(m.c) : l.routes.flat()[leg % l.routes.flat().length]!;
    if (at(v.x, v.y) === to) { leg += 1; say({ cmd: "wait", n: 1 }); continue; }
    const r = say({ cmd: "move", c: to, fast: Boolean(t) && v.breath > 0 });
    if (!r.ok) { leg += 1; say({ cmd: "wait", n: 1 }); } else if (!t && !m && at(last.run!.x, last.run!.y) === to) leg += 1;
  }
  return last.run!;
}
if (process.argv[5] === "ronda" && process.argv[1]?.endsWith("site-bot.ts")) {
  const how = new Map<string, number>();
  let n = 0, t = 0;
  for (const town of TOWNS) for (let k = 0; k < 2; k += 1) {
    go({ cmd: "dev", reset: true, credits: 5000 });
    (travel.state.at as Record<string, string>)[a.id] = town.city;
    const j = (go({ cmd: "view" }) as unknown as { data: SiteView }).data.jobs.find((x) => x.kind === "ronda");
    if (!j || !say({ cmd: "job", id: j.id }).ok) continue;
    const e = watch();
    n += 1; t += e.t;
    const key = e.end ? `${e.end.how}${e.end.how === "sfuggito" ? (site.state.me[a.id]!.run!.foes[0]!.loot ? " col bottino" : " a mani vuote") : ""}` : "senza fine";
    how.set(key, (how.get(key) ?? 0) + 1);
  }
  console.log(`${n} notti · ${[...how].map((x) => x.join(" ")).join(" · ")} · in media ${Math.round(t / n)} passi`);
  rmSync(dir, { recursive: true, force: true });
  process.exit(0);
}
if (process.argv[1]?.endsWith("site-bot.ts")) {
  const times = Number(process.argv[2] ?? 2);
  const care = Number(process.argv[3] ?? 0.6);
  const kit = KITS[(process.argv[4] ?? "medio") as keyof typeof KITS];
  const want = process.argv[5] ?? "notte";
  const [part, share] = (process.argv[6] ?? "0/1").split("/").map(Number) as [number, number]; // una parte delle sedi, per dividere il lavoro
  const by = new Map<string, { n: number; out: number; rich: number; seen: number; t: number; ghost: number }>();
  const how = new Map<string, number>();
  const why = new Map<string, number>();
  const t0 = Date.now();
  let runs = 0, gain = 0;
  for (let k = 0; k < times; k += 1) for (const town of TOWNS) {
    site.state.me[a.id] && (site.state.me[a.id]!.run = null);
    go({ cmd: "dev", reset: true, day: want === "giorno", credits: 5000, heat: 0, tools: kit.tools, dress: kit.dress, wear: kit.wear });
    a.jailUntil = 0; a.charges = []; a.knownNodes = [];
    (travel.state.at as Record<string, string>)[a.id] = town.city;
    const v = (go({ cmd: "view" }) as unknown as { data: SiteView }).data;
    for (const pl of v.places.filter((q, i) => i % share === part && (!process.env.MESTIERE || q.dept === process.env.MESTIERE))) {
      go({ cmd: "dev", fresh: true, credits: 5000, heat: 0, tools: kit.tools, node: pl.id, vig: 0 });
      a.jailUntil = 0; a.charges = [];
      const way = pl.ways.find((w) => !w.why && w.id === (want === "giorno" ? "main" : "service")) ?? pl.ways.find((w) => !w.why);
      if (!way) { how.set("nessun ingresso", (how.get("nessun ingresso") ?? 0) + 1); continue; }
      const r = say({ cmd: "enter", node: pl.id, way: way.id });
      if (!r.ok) { how.set(r.error!, (how.get(r.error!) ?? 0) + 1); continue; }
      const c0 = a.credits;
      const e = play(care);
      runs += 1;
      if (e.end!.how === "preso") { const r = site.state.me[a.id]!.run!; const f = r.foes[r.caught ?? 0]; const k = `${f?.k ?? "?"} · visto ${Math.min(4, r.seen)} volte · ${r.alarm !== null ? "allarme" : "senza allarme"} · ${r.flags.filter((x) => x === "scappa").length} fughe · stanza ${levelOf(r).rooms[levelOf(r).cells[at(r.x, r.y)]!]?.type ?? "porta"}`; why.set(k, (why.get(k) ?? 0) + 1); }
      gain += a.credits - c0;
      how.set(e.end!.how, (how.get(e.end!.how) ?? 0) + 1);
      const s = by.get(pl.dept) ?? { n: 0, out: 0, rich: 0, seen: 0, t: 0, ghost: 0 };
      s.n += 1; s.t += e.t;
      if (e.end!.how === "fuori") { s.out += 1; if (e.loot.length) s.rich += 1; if (e.end!.stars > 1) s.ghost += 1; }
      if (e.alarm !== null) s.seen += 1;
      by.set(pl.dept, s);
      say({ cmd: "close" });
      site.state.me[a.id]!.loose = [];
    }
  }
  if (why.size) console.log([...why].sort((x, y) => y[1] - x[1]).slice(0, 14).map((x) => `  ${x[1]} × ${x[0]}`).join("\n"));
  const pc = (x: number, n: number) => `${Math.round((100 * x) / n)}%`.padStart(4);
  for (const [d, s] of [...by].sort((x, y) => y[1].rich / y[1].n - x[1].rich / x[1].n)) console.log(`${d.padEnd(13)} prove ${String(s.n).padStart(3)} · con bottino ${pc(s.rich, s.n)} · fuori ${pc(s.out, s.n)} · allarme ${pc(s.seen, s.n)} · passi ${Math.round(s.t / s.n)}`);
  console.log(`${runs} colpi · ${[...how].map((x) => x.join(" ")).join(" · ")} · media ${Math.round(gain / runs)} cr · ${((Date.now() - t0) / runs).toFixed(0)} ms l'uno · durata massima ronda ${RONDA_T}`);
  console.log(`con bottino: ${pc([...by.values()].reduce((n, s) => n + s.rich, 0), runs)}`);
  rmSync(dir, { recursive: true, force: true });
  process.exit(0);
}
void GW;
