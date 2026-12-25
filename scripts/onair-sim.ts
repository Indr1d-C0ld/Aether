// Misura della radio pirata: quanti si sintonizzano, quanto si incassa e quanto in fretta si stringe il cerchio, contro
// palinsesti e modi di giocare diversi. Uso: node scripts/onair-sim.ts [giorni]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SHOWS, type Genre, type ShowId } from "../shared/onair.ts";

process.env.AETHER_DEV = "1";
const days = Number(process.argv[2] ?? 14);
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
const H = 3600_000;
let fake = Date.now();
Date.now = () => fake;

type Way = { name: string; power: number; place: string; prudence: number; kit: number; lives: number; score: number; grid?: (h: number) => [ShowId, Genre] | null; short?: boolean };
const best = (h: number): [ShowId, Genre] => { const l = (Object.keys(SHOWS) as ShowId[]).filter((s) => { const [a, b] = SHOWS[s].best; return a < b ? h >= a && h < b : h >= a || h < b; }); return [l[(h * 5) % l.length]!, (["jazz", "popolare", "notturna", "sintetica", "ballata"] as Genre[])[h % 5]!]; };
const ways: Way[] = [
  { name: "appena aperta, com'è", power: 1, place: "soffitta", prudence: 65, kit: 0, lives: 0, score: 0 },
  { name: "vicini, una diretta al giorno", power: 2, place: "soffitta", prudence: 65, kit: 1, lives: 1, score: 65 },
  { name: "palinsesto pieno, tre dirette", power: 2, place: "fabbrica", prudence: 65, kit: 2, lives: 3, score: 80, grid: best },
  { name: "a tutta forza, onde corte", power: 3, place: "cisterna", prudence: 85, kit: 3, lives: 3, score: 90, grid: best, short: true },
  { name: "solo musica, una sola", power: 2, place: "soffitta", prudence: 65, kit: 1, lives: 0, score: 0, grid: () => ["musica", "punk"] },
];
for (const w of ways) {
  const dir = mkdtempSync(join(tmpdir(), "onair-"));
  const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
  const world = installWorld(game, () => {});
  const id = game.createAgent("PIRATA", "red", undefined, true).id;
  const a = game.agents.get(id)!;
  const act = (p: Record<string, unknown>) => { const r = game.act(id, "onair", p); if (!r.ok) throw new Error(`${JSON.stringify(p)}: ${r.error}`); return r.data as never; };
  act({ cmd: "open" });
  a.credits = 100000;
  const m = world.onair.state.me[id]!;
  Object.assign(m, { power: w.power, place: w.place, prudence: w.prudence, kit: { mic: w.kit, mixer: w.kit, piatti: w.kit, antenna: w.kit }, short: Boolean(w.short) });
  if (w.grid) for (const d of ["feriale", "festivo"] as const) for (let h = 0; h < 24; h += 1) { const c = w.grid(h); m.grid[d][h] = c && { s: c[0], g: c[1] }; }
  const rows: string[] = [];
  let quiet = 0;
  let raids = 0;
  for (let d = 0; d < days; d += 1) {
    let n = 0;
    let on = 0;
    const box0 = m.box;
    m.box = 0;
    for (let h = 0; h < 24; h += 1) {
      if (w.lives && (h === 8 || (w.lives > 1 && (h === 19 || h === 21)))) { const c = m.grid.feriale[h] ?? { s: "musica" as ShowId, g: "jazz" as Genre }; m.lived = { hour: Math.floor(fake / H), score: w.score, s: c.s, g: c.g }; m.skill[c.s] = (m.skill[c.s] ?? 0) + 1; }
      const k = m.hours.length ? m.hours.at(-1)!.at : 0;
      world.onair.hourEnds(fake);
      fake += H;
      if (m.hours.at(-1)?.at !== k && m.hours.length) (n += m.hours.at(-1)!.n), (on += 1);
      if (m.quiet) quiet += 1;
      if (m.raid) (raids += 1), act({ cmd: "raid", id: "paga" }), Object.assign(m, { place: w.place, power: w.power });
    }
    void box0;
    if ([0, 2, 6, 13, 20, 27].includes(d) || d === days - 1) rows.push(`g${d + 1}: ${on ? (n / on).toFixed(1) : 0} a ora, ${Object.values(m.love).filter((x) => x >= 60).length} fedeli, ${Math.round(m.box)} cr, cerchio ${Math.round(m.ring)}`);
  }
  const rank = Object.entries(world.onair.state.week.score).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k === id ? "TU" : k} ${v}`).join(", ");
  console.log(`${w.name}, arriva a ${world.onair.view(a).reach} persone\n   ${rows.join("\n   ")}\n   silenzi prudenti ${quiet} h, bussate ${raids}, picco ${m.book.peak}, città ${m.book.cities.length}\n   ${rank}`);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
