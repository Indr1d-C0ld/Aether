// Quanto è difficile una telefonata: quattro modi di giocare, migliaia di chiamate vere al motore, con l'orologio finto.
// Uso: node scripts/calls-sim.ts [giorni]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AIM_IDS, BEATS, GATES, MASKS, type AimId, type CallsReply, type MaskId } from "../shared/calls.ts";
import { HOW, type How } from "../shared/crowd.ts";

const days = Number(process.argv[2] ?? 60);
let fake = Date.now();
Date.now = () => fake;
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
const dir = mkdtempSync(join(tmpdir(), "aether-calls-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
const world = installWorld(game, () => {});
const HOWS = Object.keys(HOW) as How[];
const pick = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
/** read: quante volte capisce che cosa c'è sotto; greed: fino a che sospetto continua; masks: sceglie la voce adatta; kit: attrezzi */
type P = { name: string; read: number; greed: number; fit: boolean; kit: number; te?: boolean; reckless?: boolean };
const PLAYERS: P[] = [
  { name: "esperta mano", read: 0.92, greed: 55, fit: true, kit: 3 }, { name: "mano attenta", read: 0.75, greed: 50, fit: true, kit: 1 }, { name: "alle prime armi", read: 0.55, greed: 45, fit: false, kit: 0 },
  { name: "chi vuole tutto", read: 0.75, greed: 200, fit: true, kit: 1, reckless: true }, { name: "a caso", read: 0.2, greed: 60, fit: false, kit: 0 }, { name: "sempre la propria voce", read: 0.75, greed: 55, fit: true, kit: 0, te: true },
];
const rows: string[][] = [["chi gioca", "chiamate", "pulite", "brusche", "scoperte", "stanche", "gradini", "tre su tre", "battute", "ascolti", "CR/g", "XP/g", "fiducia 60"]];
for (const [i, w] of PLAYERS.entries()) {
  const a = game.createAgent(`sim${i}`, "red", undefined, true);
  a.credits = 1e6;
  const go = (cmd: string, p: Record<string, unknown> = {}) => game.socialAct!(a, "calls", { cmd, ...p }) as { ok: boolean; error?: string; data?: CallsReply };
  go("open");
  const m = world.calls.state.me[a.id]!;
  for (const k of ["cuffia", "nastro", "rumori", "linea"] as const) m.kit[k] = w.kit;
  if (w.kit === 3) m.masks = Object.keys(MASKS) as MaskId[];
  const cr0 = a.credits, xp0 = a.xp;
  const n = { calls: 0, pulito: 0, brusco: 0, smascherato: 0, stanco: 0, segreteria: 0, steps: 0, top: 0, turns: 0 };
  let cost = 0;
  for (let d = 0; d < days; d += 1) {
    for (let tries = 0; tries < 24; tries += 1) {
      fake += 20 * 60_000;
      let v = go("view").data!.view;
      if (v.tapped) { const c0 = a.credits; go("tap", { id: "cambia" }); cost += c0 - a.credits; v = go("view").data!.view; }
      if (!v.coins) break;
      const l = v.people.filter((x) => !x.why && !["muto", "segreteria"].includes(x.state));
      if (!l.length) continue;
      const who = w.te ? (l.filter((x) => x.known)[Math.floor(Math.random() * 12)] ?? pick(l)) : pick(l);

      const have = v.masks.filter((x) => x.have && x.id !== "te" && !x.burnt.includes(who.city)).map((x) => x.id);
      const same = who.mask && have.includes(who.mask) ? who.mask : null;
      const mask: MaskId = w.te ? "te" : w.fit ? (same ?? have.sort((x, y) => MASKS[y].ice - MASKS[y].sus - (MASKS[x].ice - MASKS[x].sus))[Math.floor(Math.random() * Math.min(3, have.length))] ?? "te") : have.length ? pick(have) : "te";

      const good = MASKS[mask].good.filter((x) => x !== "avviso" && x !== "scusa" && (mask !== "te" || ["chiacchiera", "amici", "voce"].includes(x)));
      const aim: AimId = w.fit ? pick(good) : pick(AIM_IDS.filter((x) => x !== "avviso" && x !== "scusa" && (mask !== "te" || ["chiacchiera", "amici", "voce"].includes(x))));
      let q = go("dial", { pid: who.id, mask, aim });
      if (!q.ok || !q.data!.view.call) continue;
      n.calls += 1;
      for (let g = 0; g < 40; g += 1) {
        const c = world.calls.state.me[a.id]!.call;
        if (!c) break;
        fake += 6000;
        const sees = w.kit ? c.sus : Math.round(c.sus / 25) * 25;
        if (c.step < 3 && c.bel >= GATES[c.step]! && (w.reckless || sees < w.greed + 15)) q = go("ask");
        else if (c.beat.exit && (c.step >= 3 || sees > w.greed || (c.step >= 1 && c.turn >= 9))) q = go("bye");
        else if (!w.reckless && sees > 78) q = go("bye");
        else if (c.beat.quiz) { const o = q.data!.view.call!.beat.quiz!.opts; q = go("fact", { id: (o.find((x) => x.known) ?? pick(o)).id }); }
        else {
          if (go("view").data!.view.call!.hints && Math.random() < 0.3) go("hint");
          const cut = world.calls.state.me[a.id]!.call!.cut;
          const best = BEATS[c.beat.kind].best.filter((h) => !cut.includes(h));
          q = go("say", { how: Math.random() < w.read && best.length ? best[0] : pick(HOWS.filter((h) => !cut.includes(h))) });
        }
        if (!q.ok) throw new Error(q.error);
        if (q.data!.end) { const e = q.data!.end; n[e.kind] += 1; n.steps += e.step; if (e.step >= 3) n.top += 1; n.turns += e.row.turns; break; }
      }
    }
    fake = Math.ceil(fake / 86_400_000) * 86_400_000 + Math.floor(Math.random() * 20) * 3600_000 * 0.5;
  }
  const c = Math.max(1, n.calls);
  const pc = (x: number) => `${Math.round((x / c) * 100)}%`;
  rows.push([w.name, String(n.calls), pc(n.pulito), pc(n.brusco), pc(n.smascherato), pc(n.stanco), (n.steps / c).toFixed(2), pc(n.top), (n.turns / c).toFixed(1), String(world.calls.state.me[a.id]!.book.taps), String(Math.round((a.credits - cr0) / days)), String(Math.round((a.xp - xp0) / days)), String(Object.values(world.crowd.state.know[a.id] ?? {}).filter((k) => k.t >= 60).length)]);
}
for (const r of rows) console.log(r.map((x, i) => (i ? x.padStart(11) : x.padEnd(24))).join(""));
rmSync(dir, { recursive: true, force: true });
process.exit(0);
