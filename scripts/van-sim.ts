// Le veglie e la guida, giocate da mani diverse: quanto rende il furgone a chi sta attento, a chi rischia, a chi va a caso.
// node scripts/van-sim.ts [veglie per mano]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as V from "../shared/van.ts";
process.env.AETHER_DEV = "1";
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
type View = V.FurgoView;
type Reply = V.FurgoReply;
const N = Number(process.argv[2] ?? 120);
const dir = mkdtempSync(join(tmpdir(), "aether-van-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
installWorld(game, () => {});
const kits: Record<string, string[]> = {
  "di serie": ["cesta", "fornello"], "occhio e voce": ["periscopio", "scanner", "bobine", "fornello", "tendina", "batteria"], "da maestri": ["periscopio", "monitor", "scanner", "bobine", "camera", "tele"],
};
const hands: Record<string, (s: NonNullable<View["stake"]>) => { cmd: string; id?: string }> = {
  attenta: (s) => {
    const law = s.things.find((x) => x.k === "pattuglia");
    if (law?.ttl === 1) return { cmd: "hide" };
    if (s.att > 82) return { cmd: "leave" };
    const l = s.things.filter((x) => x.sense && !x.why && x.odds >= 45).sort((a, b) => b.have.length * 30 + b.odds - (a.have.length * 30 + a.odds));
    if (s.nerve <= 1 || !l.length || s.att > 66) return { cmd: s.things.some((x) => x.k === "gatto") ? "take" : "rest", id: s.things.find((x) => x.k === "gatto")?.id };
    return { cmd: "take", id: l[0]!.id };
  },
  ingorda: (s) => { const l = s.things.filter((x) => x.sense && !x.why); return l.length ? { cmd: "take", id: l[0]!.id } : { cmd: "rest" }; },
  timida: (s) => (s.att > 35 || s.turn > 6 ? { cmd: "leave" } : s.things.some((x) => x.sense && x.odds > 70 && !x.why) ? { cmd: "take", id: s.things.find((x) => x.sense && x.odds > 70 && !x.why)!.id } : { cmd: "rest" }),
  "a caso": (s) => { const l = [...s.things.filter((x) => x.sense && !x.why).map((x) => ({ cmd: "take", id: x.id })), { cmd: "rest" }, { cmd: "hide" }]; return l[Math.floor(Math.random() * l.length)]!; },
};
let n = 0;
for (const [kn, kit] of Object.entries(kits)) for (const [hn, hand] of Object.entries(hands)) {
  const a = game.createAgent(`Furgo${(n += 1)}`, "red", undefined, true);
  const act = (cmd: string, p: Record<string, unknown> = {}) => game.socialAct!(a, "van", { cmd, ...p }) as { ok: boolean; error?: string; data?: unknown };
  act("open");
  const slots: (string | null)[] = Array(8).fill(null);
  let i = 0;
  for (const k of kit) { const w = V.MODS[k as "tele"].w; slots[i] = k; if (w === 2) slots[i + 1] = "="; i += w; }
  act("x", { dev: 1, van: JSON.stringify({ slots: slots.slice(0, 8), dirt: 10 }) });
  let cr = 0, xp = 0, full = 0, burnt = 0, turns = 0, seen = 0, knocks = 0;
  for (let k = 0; k < N; k += 1) {
    act("x", { dev: 1, credits: 50_000, set: JSON.stringify({ hot: {}, jobs: [], card: null }) });
    const me = (act("x", { dev: 1 }).data as { m: { day: { veglie: number } } }).m; me.day.veglie = 0;
    const v = (act("view").data as Reply).view;
    const sp = v.spots[Math.floor(Math.random() * v.spots.length)]!;
    act("sign", { id: hn === "a caso" ? "niente" : (["pane", "pacchi"] as const).find((s) => V.fitOf(s, sp.id, v.hour) === 2) ?? "niente" });
    const [c0, x0] = [a.credits, a.xp];
    let r = act("stake", { spot: sp.id });
    if (!r.ok) throw new Error(r.error);
    for (;;) {
      const d = r.data as Reply;
      if (d.end) { full += d.end.got.filter((g) => g.have.length === 3).length; seen += d.end.got.length; burnt += Number(d.end.how === "bruciato"); turns += d.end.turns; break; }
      const s = d.view.stake!;
      if (s.knock) { knocks += 1; const right = (act("x", { dev: 1 }).data as { right: string }).right; r = act("knock", { id: Math.random() < (hn === "a caso" ? 0.33 : 0.85) ? right : s.knock.opts.find((o) => o.id !== right)!.id }); }
      else { const h = hand(s); r = act(h.cmd, { id: h.id }); }
      if (!r.ok) throw new Error(`${r.error}`);
    }
    cr += a.credits - c0; xp += a.xp - x0; a.heat = 0;
  }
  const q = (x: number) => (x / N).toFixed(2).padStart(6);
  console.log(kn.padEnd(14), hn.padEnd(8), "ritratti", q(full), "volti", q(seen), "bruciato", `${Math.round((burnt / N) * 100)}%`.padStart(4), "quarti", q(turns), "CR", q(cr), "XP", q(xp), "bussano", q(knocks));
}
rmSync(dir, { recursive: true, force: true });
process.exit(0);
