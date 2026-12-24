// Le sedi da disegnare senza browser: un gioco vero in memoria, una persona finta che entra, e la vista che ne esce.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SceneIn } from "../client/src/site-art.ts";
import { GH, GW, at, xOf, yOf, type Level } from "../shared/site-plan.ts";
import { levelOf, tick, type Run, type RunView, type SiteView } from "../shared/site.ts";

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
const dir = mkdtempSync(join(tmpdir(), "aether-sede-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} } as never);
const orgs = installOrgs(game);
const crowd = installCrowd(game, orgs);
const shops = installShops(game, crowd);
const block = installBlock(game, crowd, shops);
const travel = installTravel(game, crowd, shops, block);
const site = installSite(game, orgs, crowd, shops, block, travel);
const a = game.createAgent("figura", "red", undefined, true);
a.knownNodes = [...game.nodes.values()].filter((n) => (n as unknown as { inner?: string }).inner).map((n) => n.id); // anche quello che sta sotto terra
const go = (p: Record<string, unknown>) => game.socialAct!(a, "site", p) as { ok: boolean; error?: string; data?: SiteView };

/** Tutte le sedi e tutte le notti di guardia del mondo: si guardano una volta sola. */
let world: { sites: { city: string; p: SiteView["places"][number] }[]; nights: { city: string; id: string; dept: string }[] } | null = null;
function index() {
  return (world ??= TOWNS.reduce((w, t) => {
    (travel.state.at as Record<string, string>)[a.id] = t.city;
    const v = go({ cmd: "view" }).data!;
    w.sites.push(...v.places.map((p) => ({ city: t.city, p })));
    w.nights.push(...v.jobs.filter((j) => j.kind === "ronda").map((j) => ({ city: t.city, id: j.id, dept: j.dept as string })));
    return w;
  }, { sites: [], nights: [] } as NonNullable<typeof world>));
}
/** "mestiere[,notte|giorno|ronda|collaudo[,scatti[,tutto|poco[,numero della sede[,stanza[,stato della prima guardia[,extra]]]]]]]" */
export function sede(q: string[]): { v: RunView; q: SceneIn; l: Level } {
  const [dept = "casino", when = "notte", ticks = "9", show = "tutto", nth = "0", room = "", st = "", extra = ""] = q;
  go({ cmd: "dev", reset: true, day: when === "giorno", credits: 9000, heat: 0, tools: { grimaldelli: 2, suole: 1, moneta: 4, spray: 2, torcia: extra.includes("torcia") ? 1 : 0 }, dress: ["tecnico", "pulizie", "guardia", "camice", "giacca"], wear: ["tecnico", "pulizie", "guardia", "camice", "giacca"].find((d) => extra.includes(d)) ?? null });
  const all = index().sites.filter((x) => x.p.dept === dept);
  const pick = all[+nth % Math.max(1, all.length)];
  if (!pick) throw new Error(`nessuna sede di ${dept}`);
  (travel.state.at as Record<string, string>)[a.id] = pick.city;
  const ways = go({ cmd: "view" }).data!.places.find((x) => x.id === pick.p.id)!.ways;
  const way = ways.find((w) => !w.why && w.id === (when === "giorno" ? "main" : "service")) ?? ways.find((w) => !w.why)!;
  let night: { city: string; id: string; dept: string } | undefined;
  if (when === "ronda") {
    // le ronde le offre la città: si cerca una notte di guardia in quel mestiere, o la prima che c'è
    const jobs = index().nights;
    night = jobs.find((j) => j.dept === dept) ?? jobs[+nth % jobs.length]!;
    (travel.state.at as Record<string, string>)[a.id] = night.city;
  }
  const e = go(night ? { cmd: "job", id: night.id } : { cmd: "enter", node: pick.p.id, way: way.id });
  if (!e.ok) throw new Error(e.error);
  const r = site.state.me[a.id]!.run! as Run;
  const l = levelOf(r);
  const cs = room ? [...l.cells].flatMap((c, i) => (l.rooms[c]?.type === room && !l.solid[i] ? [i] : [])) : [];
  if (cs.length) { const c = cs[Math.floor(cs.length / 2)]!; r.x = xOf(c), r.y = yOf(c); }
  for (let i = 0; i < +ticks && !r.end; i += 1) tick(l, r);
  r.known = show === "tutto" ? Object.keys(l.rooms) : r.known;
  r.caught = null;
  const g = r.foes.find((f) => f.k === "guardia");
  if (g && st) { g.st = st as typeof g.st; g.off = 0; if (cs.length) { const near = [...l.cells.keys()].filter((c) => !l.solid[c] && l.rooms[l.cells[c]!] && Math.abs(Math.hypot(xOf(c) - r.x, yOf(c) - r.y) - 3) < 0.7)[2]; if (near !== undefined) g.x = xOf(near), g.y = yOf(near), g.a = Math.atan2(r.y - g.y, r.x - g.x); } g.sus = st === "insegue" ? 100 : 64; }
  if (extra.includes("allarme")) r.alarm = r.t + 40;
  if (extra.includes("buio")) r.power = r.t + 30;
  if (extra.includes("nascosto")) r.hide = 0;
  if (extra.includes("rumore")) r.marks.push({ t: r.t, c: at(8, 7), k: "rumore" }, { t: r.t - 1, c: at(15, 4), k: "passi" }, { t: r.t - 2, c: at(18, 10), k: "porta" });
  if (extra.includes("fine")) { r.end = { how: "fuori", text: "", gains: [], stars: 2 } as unknown as Run["end"]; for (let c = 0; c < GW * GH && r.path.length < 90; c += 1) if (!l.solid[c] && l.rooms[l.cells[c]!]) r.path.push(c); r.spots = r.path.slice(20, 60).filter((_, i) => i % 19 === 0); }
  const v = go({ cmd: "view" }).data!.run!;
  const foes = new Map(v.foes.map((f) => [f.i, { x: f.x, y: f.y, a: f.a, step: f.st === "giro" || f.st === "insegue" ? 0.3 : -1 }]));
  return { v, l, q: { t: 0, me: { x: v.x, y: v.y, a: v.a, step: extra.includes("cammina") ? 0.3 : -1 }, foes, sel: null, aim: false, look: 3, route: [] } };
}
