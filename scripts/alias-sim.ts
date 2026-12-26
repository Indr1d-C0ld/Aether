// Quanto dura una doppia vita: cinque modi di viverla, giorni veri al motore. Uso: node scripts/alias-sim.ts [giorni]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TRICK_IDS, JOB_IDS, PLACE_IDS, type AliasReply } from "../shared/alias.ts";

const days = Number(process.argv[2] ?? 60);
let fake = Date.now();
Date.now = () => fake;
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
const { residentById } = await import("../server/crowd-gen.ts");
const { doubleCase } = await import("../server/alias.ts");
const dir = mkdtempSync(join(tmpdir(), "aether-alias-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
const world = installWorld(game, () => {});
const pick = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
/** mem: quante volte ricorda la risposta; habit: cura le abitudini; fix: rimedia; many: quante identità */
type P = { name: string; mem: number; habit: number; fix: boolean; many: number; docs: boolean };
const PLAYERS: P[] = [
  { name: "memoria di ferro", mem: 0.98, habit: 1, fix: true, many: 1, docs: true }, { name: "con attenzione", mem: 0.9, habit: 0.9, fix: true, many: 2, docs: true }, { name: "tre vite di corsa", mem: 0.8, habit: 0.6, fix: false, many: 3, docs: false },
  { name: "distratta", mem: 0.6, habit: 0.5, fix: false, many: 1, docs: false }, { name: "a caso", mem: 0, habit: 0.2, fix: false, many: 1, docs: false },
];
const rows: string[][] = [["chi gioca", "uscite", "perfette", "scontri", "rimedi", "bruciate", "salvate", "solidità", "sospetti", "CR/g", "XP/g"]];
for (const [i, w] of PLAYERS.entries()) {
  const a = game.createAgent(`id${i}`, i % 2 ? "blue" : "red", undefined, true);
  a.credits = 50_000;
  const go = (cmd: string, p: Record<string, unknown> = {}) => game.socialAct!(a, "alias", { cmd, ...p }) as { ok: boolean; error?: string; data?: AliasReply };
  const need = (cmd: string, p: Record<string, unknown> = {}) => { const r = go(cmd, p); if (!r.ok) throw new Error(`${cmd}: ${r.error}`); return r.data!; };
  const m = () => world.alias.state.me[a.id]!;
  const v0 = () => need("view").view;
  const play = () => {
    const b = m().scene!.beat, right = b.right && Math.random() < w.mem ? b.right : null;
    const kind = residentById.get(b.pid)!.temper;
    const o = right ?? (b.kind === "gesto" && Math.random() < w.mem ? (b.opts.find((q) => kind.best.includes(q.id as "ascolta")) ?? b.opts.find((q) => q.id !== kind.bad))!.id : b.kind === "doppio" ? "sbaglio" : pick(b.opts).id);
    return need("answer", { opt: o }).view.scene;
  };
  let solid = 0, doubt = 0, seen = 0;
  const cr0 = a.counters.earned ?? 0, xp0 = a.xp;
  for (let d = 0; d < days; d += 1) {
    for (let v = need("view").view; v.list.length < w.many; v = need("view").view) {
      const f = v.draft;
      const trick = w.docs ? TRICK_IDS[v.list.length + 1]! : "nudo"; // chi sta attento si cambia la faccia
      if (!v.tricks.includes(trick)) need("buy", { id: trick });
      need("new", { name: f.names[0], job: pick(JOB_IDS), trick, outfit: "solito", habit: f.habits[0]!.id, facts: Object.fromEntries(f.facts.map((q) => [q.topic, Math.floor(Math.random() * 5)])) });
    }
    for (const x of need("view").view.list) {
      if (x.burning) { need("burn", { id: x.id, how: "confessa" }); continue; }
      if (Math.random() < w.habit) go("habit", { id: x.id });
      if (w.docs && x.doubt > 45 && v0().steps && !v0().list.find((q) => q.id === x.id)?.burning) { let s = need("out", { id: x.id, place: "museo" }).view.scene; while (s) s = play(); }
      if (w.docs && x.outs > 5) go("docs", { id: x.id });
      if (w.fix) for (const k of x.risks.slice(0, 2)) if (k.fix[0]) go("fix", { id: x.id, risk: k.id, pid: k.fix[0].pid });
    }
    for (let v = need("view").view; v.steps > 0; v = need("view").view) {
      const live = v.list.filter((x) => !x.burning);
      if (!live.length) break;
      const x = pick(live);
      const inv = v.invites.find((q) => q.done === null && (!q.job || q.job === x.job));
      let s = need(inv ? "invite" : "out", inv ? { id: x.id, invite: inv.id } : { id: x.id, place: pick(PLACE_IDS) }).view.scene;
      while (s) s = play();
    }
    const dd = m().day.double, c = doubleCase(dd.seed, dd.size);
    need("double", { pick: Math.random() < w.mem ? c.pair : [0, 1] });
    if (go("view").data!.view.double.choose) need("tell", { how: pick(["avvisa", "segnala"]) });
    for (const x of m().list) (solid += x.solid), (doubt += x.doubt), (seen += 1);
    for (let h = 0; h < 4; h += 1) (fake += 6 * 3600_000), go("view");
  }
  const b = m().book;
  rows.push([w.name, `${b.outs}`, `${Math.round((b.perfect / b.outs) * 100)}%`, `${b.clashes}`, `${b.fixed}`, `${b.burnt}`, `${b.saved}`, `${Math.round(solid / seen)}`, `${Math.round(doubt / seen)}`, `${Math.round(((a.counters.earned ?? 0) - cr0) / days)}`, `${Math.round((a.xp - xp0) / days)}`]);
}
for (const r of rows) console.log(r.map((c, i) => (i ? c.padStart(9) : c.padEnd(18))).join(""));
rmSync(dir, { recursive: true, force: true });
process.exit(0);
