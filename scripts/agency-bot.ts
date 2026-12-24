// Un automa che investiga come una persona attenta. I testi li capisce chiedendo al generatore che cosa vogliono dire, ma usa solo
// gli indizi che ha davvero trovato, spende ore e crediti come chiunque e ogni tanto si sbaglia (attenzione sotto 1).
// Serve a vedere se i casi si chiudono nei giorni dati, con quante stelle, e quanto rendono all'ora.
// Uso: node scripts/agency-bot.ts [casi per livello] [nudo|pieno] [attenzione 0-1]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DIMS, KINDS, KIND_IDS, type AgencyReply, type AgencyView, type CaseView } from "../shared/agency.ts";
import { stakePlan, tailBot } from "../shared/agency-play.ts";

process.env.AETHER_DEV = "1";
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installOrgs } = await import("../server/orgs.ts");
const { installCrowd } = await import("../server/crowd.ts");
const { installShops } = await import("../server/shops.ts");
const { installBlock } = await import("../server/block.ts");
const { installTravel } = await import("../server/travel.ts");
const { installAgency } = await import("../server/agency.ts");
const { judge, traits } = await import("../server/agency-gen.ts");
const { HOW_CLUES, WHY_CLUES } = await import("../server/agency-text.ts");
const { residentById } = await import("../server/crowd-gen.ts");
type Plot = import("../server/agency-gen.ts").Plot;

const N = Number(process.argv[2] ?? 24);
const kit = process.argv[3] === "pieno";
const eye = Number(process.argv[4] ?? 1);
const dir = mkdtempSync(join(tmpdir(), "aether-agency-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} } as never);
game.clockForce = "giorno";
const crowd = installCrowd(game, installOrgs(game));
const shops = installShops(game, crowd);
const block = installBlock(game, crowd, shops);
const travel = installTravel(game, crowd, shops, block);
installAgency(game, crowd, shops, block, travel, null, null);
const a = game.createAgent("automa", "red", undefined, true);
type Rep = { ok: boolean; error?: string; data?: AgencyReply };
const go = (p: Record<string, unknown>) => game.socialAct!(a, "agency", p) as Rep;
const see = () => (game.socialAct!(a, "agency", { cmd: "view" }) as { data: AgencyView }).data;
const dev = (p: Record<string, unknown>) => (game.socialAct!(a, "agency", { cmd: "dev", ...p }) as { data: { cases: { id: string; p: Plot; spots: { i: number; key: string | null }[] }[] } }).data;

let hours = 0;
let days = 1;
let spent = 0;
const HPD = kit ? 11 : 10;
let used = 0;
const now2 = (c: CaseView | undefined, id: string) => see().cases.find((x) => x.id === id) ?? c;
class Late extends Error {}
/** Un passo: se le ore del giorno sono finite si va a dormire. */
function act(p: Record<string, unknown>, h: number): AgencyReply | null {
  if (used + h > HPD) (days += 1), (used = 0), dev({ skip: true });
  const c0 = a.credits;
  dev({ hours: HPD - used - HPD });
  const r = go(p);
  if (!r.ok) return null;
  spent += Math.max(0, c0 - a.credits);
  used += h;
  hours += h;
  return r.data!;
}
function solve(id: string): { stars: number; ok: boolean; pay: number } {
  const truth = dev({}).cases.find((x) => x.id === id)!;
  const p = truth.p;
  const link = () => {
    const c = now2(undefined, id);
    if (!c) throw new Late();
    const ids = [...c.clues.map((x) => x.id), ...p.cast.map((x) => `p:${x}`)];
    for (const x of ids) for (const y of ids) {
      if (x >= y || c.threads.some((t) => t.a === x && t.b === y)) continue;
      const j = judge(p, x, y);
      if (!j) continue;
      const cur = now2(undefined, id)!;
      if (cur.marks[j.pid]?.[j.col] === "si") continue;
      const rel = Math.random() < eye ? j.rel : j.rel === "si" ? "no" : "si";
      let r = go({ cmd: "link", case: id, a: x, b: y, rel });
      if (!r.ok && /occhi stanchi/.test(r.error ?? "")) (days += 1), (used = 0), dev({ skip: true }), (r = go({ cmd: "link", case: id, a: x, b: y, rel }));
      if (r.data?.bad) go({ cmd: "link", case: id, a: x, b: y, rel: j.rel });
    }
  };
  // con la torcia si può tornare: quello che è sfuggito è ancora lì
  const search = (h: number) => {
    const r = act({ cmd: "scena", case: id }, h);
    if (r) for (const s of truth.spots) if (s.key && Math.random() < 0.55 + eye * 0.43) go({ cmd: "spot", case: id, i: s.i });
    go({ cmd: "leave", case: id });
    return r;
  };
  search(2);
  link();
  const out = (c: CaseView, pid: string) => Object.entries(c.marks[pid] ?? {}).some(([k, v]) => v === "no" && k !== "ora" && k !== "movente");
  for (let turn = 0; turn < 40; turn += 1) {
    const c = now2(undefined, id);
    if (!c) throw new Late();
    const open = c.suspects.filter((s) => !out(c, s.id));
    const traces = c.clues.filter((x) => x.k === "traccia").map((x) => x.dim!);
    const how = KINDS[p.kind].means.filter((m) => c.clues.filter((x) => x.k === "come").every((x) => HOW_CLUES[Number(x.id.slice(2))]!.fits.includes(m)));
    const proof = c.clues.some((x) => x.k === "prova");
    if (open.length <= 1 && proof && how.length === 1) break;
    // chi ha ancora qualcosa da dire sui segni trovati
    const next = open.length > 1 ? open.flatMap((s) => traces.filter((d) => !DIMS[d].eye && !c.clues.some((x) => x.id === `f:${s.id}:${d}`)).flatMap((d) => DIMS[d].by.map((st) => ({ s, st })))).filter(({ s, st }) => !s.why[st] || /ore/.test(s.why[st]!)) : [];
    const best = next.sort((x, y) => x.s.h[x.st]! - y.s.h[y.st]!)[0];
    let did: AgencyReply | null = null;
    if (best) {
      const { s, st } = best;
      if (st === "parla") did = act({ cmd: "step", case: id, pid: s.id, step: "parla", how: residentById.get(s.id)!.temper.best[0] }, s.h.parla!);
      else if (st === "pedina") { did = act({ cmd: "step", case: id, pid: s.id, step: "pedina" }, s.h.pedina!); if (did) { const t = now2(undefined, id)!.tail!; go({ cmd: "tailEnd", case: id, inputs: tailBot(t.spec, 1 - eye, turn) }); } }
      else did = act({ cmd: "step", case: id, pid: s.id, step: st }, s.h[st]!);
    }
    if (!did) {
      const l = c.leads.find((x) => !x.done);
      const only = open.length === 1 ? open[0]! : null;
      if (only && !proof && !only.why.apposta) {
        did = act({ cmd: "step", case: id, pid: only.id, step: "apposta" }, only.h.apposta!);
        if (did) { const k = now2(undefined, id)!.stake!; go({ cmd: "stakeEnd", case: id, shots: stakePlan(k.spec).filter((e) => e.i >= 0).map((e) => [e.a + 0.8, e.w]) }); }
      } else if (l) did = act({ cmd: "lead", case: id, id: l.id }, 2);
      if (!did && c.sceneWhy === null && open.length > 1) did = search(c.sceneH);
      // l'ultimo giorno si firma con quello che si ha
      if (!did && c.due - Date.now() < 86_400_000) break;
      if (!did) { if (process.env.TRACCIA) console.log('  fermo', days, open.map((s) => `${s.id} ${s.act} ${JSON.stringify(s.why)}`).join(' | '), traces.join(), 'prova', proof, how.length); if (turn > 36) break; (days += 1), (used = 0), dev({ skip: true }); }
    }
    link();
  }
  const c = now2(undefined, id)!;
  const open = c.suspects.filter((s) => !out(c, s.id));
  const who = (open[0] ?? c.suspects[0]!).id;
  const fits = <T,>(l: T[], ok: (x: T) => boolean) => l.filter(ok)[0] ?? l[0]!;
  const how = fits(KINDS[p.kind].means, (m) => c.clues.filter((x) => x.k === "come").every((x) => HOW_CLUES[Number(x.id.slice(2))]!.fits.includes(m)));
  const mine = p.motives[who]!.filter((_, i) => c.clues.some((x) => x.id === `m:${who}:${i}`));
  const why = fits(mine.length ? mine : KINDS[p.kind].motives, (m) => c.clues.filter((x) => x.k === "perche").every((x) => WHY_CLUES[Number(x.id.slice(2))]!.fits.includes(m)));
  go({ cmd: "report", case: id, who, how, why });
  const e = see().end!;
  const c0 = a.credits;
  go({ cmd: "fate", id: e.fates[0]!.id });
  return { stars: e.stars, ok: e.ok, pay: a.credits - c0 };
}
if (traits(residentById.get("c001")!).mano === "?") throw new Error("segni");
dev({ credits: 1e6, ...(kit ? { kit: true } : {}) });
for (const lv of [1, 2, 3]) {
  const t = { n: 0, ok: 0, stars: 0, hours: 0, days: 0, pay: 0, spent: 0, late: 0 };
  for (let k = 0; k < N; k += 1) {
    dev({ offer: KIND_IDS[k % 12], level: lv, seed: lv * 1000 + k });
    const o = see().offers[0]!;
    (hours = 0), (days = 1), (spent = 0), (used = 0);
    const r = go({ cmd: "take", id: o.id });
    if (!r.ok) { console.log("no", r.error); continue; }
    const c = see().cases.at(-1)!;
    let e = { stars: 0, ok: false, pay: 0 };
    try { e = solve(c.id); } catch (err) { if (!(err instanceof Late)) throw err; t.n += 1; t.late += 1; t.days += days; t.hours += hours; continue; }
    t.n += 1; t.ok += Number(e.ok); t.stars += e.stars; t.hours += hours; t.days += days; t.pay += e.pay; t.spent += spent;
    if (process.env.TRACCIA) console.log(lv, o.kind, e, { hours, days, spent });
  }
  const q = (n: number) => (n / t.n).toFixed(1);
  console.log(`livello ${lv}: ${t.ok}/${t.n} giusti · stelle ${q(t.stars)} · ore ${q(t.hours)} · giorni ${q(t.days)} (fuori tempo ${t.late}) · paga ${q(t.pay)} · spese ${q(t.spent)} · crediti l'ora ${((t.pay - t.spent) / t.hours).toFixed(0)}`);
}
rmSync(dir, { recursive: true, force: true });
process.exit(0);
