// Misura delle stanze del gateway: quante volte passano gli abitanti e un giocatore attento, contro piante diverse
// (shared/rooms.ts). Uso: node scripts/rooms-sim.ts [corse per caso]
import { COLS, MODULES, MODULE_IDS, at, autoPlan, emptyPlan, newRun, nextRows, parsePlan, planBudget, residentRun, signalOf, step, type Plan, type Run } from "../shared/rooms.ts";

const N = Number(process.argv[2] ?? 4000);
/** Un difensore che ci pensa: parte da una pianta e cambia una stanza alla volta finché ne prende di più. */
function goodPlan(budget: number, go: (p: Plan) => Run) {
  const rate = (p: Plan, n: number) => {
    let c = 0;
    for (let k = 0; k < n; k += 1) {
      const r = go(p);
      c += (r.state === "caught" ? 1 : r.state === "left" ? 0.6 : 0) + r.alarm / 500;
    }
    return c / n;
  };
  let best = autoPlan(budget);
  let score = rate(best, 200);
  for (let i = 0; i < 500; i += 1) {
    const cells = [...best.cells];
    const [x, y] = [Math.floor(Math.random() * cells.length), Math.floor(Math.random() * cells.length)];
    if (Math.random() < 0.5) [cells[x], cells[y]] = [cells[y]!, cells[x]!];
    else cells[x] = Math.random() < 0.25 ? null : MODULE_IDS[Math.floor(Math.random() * MODULE_IDS.length)]!;
    const p = parsePlan({ cells, vault: best.vault }, budget);
    if (!p) continue;
    const c = rate(p, 200);
    if (c >= score) (score = c), (best = p);
  }
  return best;
}
const draw = (p: Plan) => [0, 1, 2].map((r) => p.cells.slice(r * COLS, r * COLS + COLS).map((m) => ({ sensor: "S", grate: "G", decoy: "e", mirror: "M", camera: "T" })[m!] ?? "·").join("")).join(" / ");
/** Un giocatore attento: sceglie il segnale migliore guardando avanti, sonda le stanze che scottano, chiavi sulle sicure. */
function careful(plan: Plan): Run {
  const r = newRun();
  const cost = (row: number, col: number) => {
    const c = at(row, col);
    const k = r.seen[c];
    if (k !== undefined) return k === "empty" || r.spent.includes(c) ? 0 : MODULES[k].alarm;
    return { quiet: 2, hum: 22, hot: 26 }[signalOf(plan.cells[c]!)];
  };
  while (r.state === "in") {
    const col = r.col + 1;
    const rows = nextRows(r);
    if (col >= COLS) {
      const open = rows.filter((x) => r.doors[x] !== false);
      if (!open.length) return step(plan, r, "leave", 0), r;
      const sure = open.find((x) => r.doors[x]);
      if (sure === undefined && r.probes > 0 && open.length > 1) step(plan, r, "peek", open[0]!);
      else step(plan, r, "door", sure ?? open[0]!);
      continue;
    }
    // la fila di mezzo lascia più scelte dopo
    const best = [...rows].sort((a, b) => cost(a, col) + (a === 1 ? 0 : 2) - cost(b, col) - (b === 1 ? 0 : 2))[0]!;
    const c = cost(best, col);
    const hot = rows.find((x) => !(at(x, col) in r.seen) && signalOf(plan.cells[at(x, col)]!) === "hot");
    if (c >= 15 && hot !== undefined && r.probes > 1) step(plan, r, "probe", hot);
    else step(plan, r, "go", best, c >= 15 && r.keys > 0);
  }
  return r;
}
const pct = (n: number) => `${Math.round((n / N) * 100)}%`.padStart(4);
const row = (name: string, mk: () => Plan, go: (p: Plan) => Run) => {
  const n = { won: 0, caught: 0, left: 0, in: 0 };
  let marked = 0;
  let alarm = 0;
  for (let i = 0; i < N; i += 1) {
    const r = go(mk());
    n[r.state] += 1;
    if (r.marked) marked += 1;
    alarm += r.alarm;
  }
  console.log(`  ${name.padEnd(48)} presi ${pct(n.caught)} · scappati ${pct(n.left)} · arrivati ${pct(n.won)} · ripresi ${pct(marked)} · allarme ${Math.round(alarm / N)}`);
};
for (const shield of [1, 2, 3, 5]) {
  const b = planBudget(shield);
  console.log(`\nDifese ${shield} (${b} punti)`);
  for (const skill of [0.3, 0.7]) {
    if (shield === 1) row(`abitante ${skill}, stanze vuote`, emptyPlan, (p) => residentRun(p, skill).run);
    row(`abitante ${skill}, automatica`, () => autoPlan(b), (p) => residentRun(p, skill).run);
    const g = goodPlan(b, (p) => residentRun(p, skill).run);
    row(`abitante ${skill}, studiata ${draw(g)}`, () => g, (p) => residentRun(p, skill).run);
  }
  row("giocatore attento, automatica", () => autoPlan(b), careful);
  const g = goodPlan(b, careful);
  row(`giocatore attento, studiata ${draw(g)}`, () => g, careful);
}
