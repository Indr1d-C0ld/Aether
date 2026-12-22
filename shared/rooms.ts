// Le stanze del gateway: fra l'ingresso e la cassaforte ci sono tre corridoi di cinque stanze, e in fondo tre porte.
// Chi difende dispone i moduli; chi entra vede solo un segnale per stanza, e il segnale può mentire.
// Regole pure: le usano il server (assalti e abitanti), il client (pianta, registrazioni, collaudo) e il simulatore.

export const ROWS = 3;
export const COLS = 5;
export const CELLS = ROWS * COLS;
export const ALARM_MAX = 100;
/** Ogni passo fa un po' di rumore. */
export const STEP_ALARM = 9;
export const WRONG_DOOR = 18;
export const RUN_PROBES = 2;
export const RUN_KEYS = 1;

export type RoomModule = "sensor" | "grate" | "decoy" | "mirror" | "camera";
/** Quello che si sente dalla stanza accanto. */
export type Signal = "quiet" | "hum" | "hot";
export const MODULES: Record<RoomModule, { name: string; cost: number; max: number; alarm: number; signal: Signal; does: string }> = {
  sensor: { name: "Sensore", cost: 1, max: 7, alarm: 28, signal: "hum", does: "Sente chi passa: allarme +28." },
  grate: { name: "Grata", cost: 2, max: 4, alarm: 46, signal: "hot", does: "Va forzata, e fa un gran rumore: allarme +46." },
  decoy: { name: "Esca", cost: 1, max: 4, alarm: 0, signal: "hot", does: "Da fuori sembra una grata. Dentro non c'è niente." },
  mirror: { name: "Specchio", cost: 2, max: 2, alarm: 12, signal: "hum", does: "Rimanda indietro di una stanza, una volta sola: allarme +12." },
  camera: { name: "Telecamera", cost: 2, max: 2, alarm: 6, signal: "quiet", does: "Da fuori non si nota. Riprende chi passa: saprai chi era, anche se scappa." },
};
export const MODULE_IDS = Object.keys(MODULES) as RoomModule[];
export const SIGNAL_WORD: Record<Signal, string> = { quiet: "silenzio", hum: "ronza", hot: "scotta" };

export type Plan = { cells: (RoomModule | null)[]; vault: number };
export const emptyPlan = (): Plan => ({ cells: Array(CELLS).fill(null), vault: 1 });
export const at = (row: number, col: number) => row * COLS + col;
/** Punti da spendere, secondo il livello delle Difese. */
export const planBudget = (shield: number) => 5 + 3 * Math.max(1, Math.min(5, shield));
export const planCost = (p: Plan) => p.cells.reduce((s, m) => s + (m ? MODULES[m].cost : 0), 0);
/**
 * L'allarme di chi sapesse già tutto e scegliesse la via più pulita (con la chiave usata nel posto migliore).
 * Oltre CLEAR_MAX la pianta non vale: una casa in cui non si può entrare non è una sfida, e nessuno ci proverebbe.
 */
export const CLEAR_MAX = 80;
export function clearest(cells: Plan["cells"]): number {
  const cost = (row: number, col: number) => {
    const m = cells[at(row, col)];
    return STEP_ALARM + (m ? MODULES[m].alarm + (m === "mirror" ? STEP_ALARM : 0) : 0);
  };
  // per ogni fila: allarme senza aver usato la chiave, e dopo averla usata
  let cur = [0, 1, 2].map((row) => [cost(row, 0), Math.ceil(cost(row, 0) / 2)] as const);
  for (let col = 1; col < COLS; col += 1) {
    const from = cur;
    cur = [0, 1, 2].map((row) => {
      const near = [0, 1, 2].filter((x) => Math.abs(x - row) <= 1);
      const [free, used] = [0, 1].map((k) => Math.min(...near.map((x) => from[x]![k]!)));
      const c = cost(row, col);
      return [free! + c, Math.min(used! + c, free! + Math.ceil(c / 2))] as const;
    });
  }
  return Math.min(...cur.flat());
}
export const planEmpty = (p: Plan) => p.cells.every((m) => !m);
export const signalOf = (m: RoomModule | null): Signal => (m ? MODULES[m].signal : "quiet");

/** Una pianta che arriva dalla rete: null se non è valida o costa troppo. */
export function parsePlan(raw: unknown, budget: number): Plan | null {
  const p = raw as Partial<Plan> | null;
  if (!p || !Array.isArray(p.cells) || p.cells.length !== CELLS) return null;
  if (!Number.isInteger(p.vault) || p.vault! < 0 || p.vault! >= ROWS) return null;
  if (!p.cells.every((m) => m === null || (typeof m === "string" && Object.hasOwn(MODULES, m)))) return null;
  const plan: Plan = { cells: [...p.cells], vault: p.vault! };
  if (planCost(plan) > budget || MODULE_IDS.some((m) => plan.cells.filter((x) => x === m).length > MODULES[m].max)) return null;
  if (clearest(plan.cells) > CLEAR_MAX) return null;
  return plan;
}

type Rnd = () => number;
/** Numeri a caso ripetibili, da un testo: la stessa casa ha le stesse stanze per tutta la settimana. */
export function seeded(text: string): Rnd {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Una disposizione ragionevole: quella di partenza dei giocatori, e quella degli abitanti. */
export function autoPlan(budget: number, rnd: Rnd = Math.random): Plan {
  const p: Plan = { cells: Array(CELLS).fill(null), vault: Math.floor(rnd() * ROWS) };
  const bag: RoomModule[] = ["sensor", "grate", "sensor", "decoy", "sensor", "mirror", "grate", "camera", "sensor", "decoy", "grate", "sensor", "mirror", "camera"];
  let left = budget;
  for (const m of bag) {
    if (MODULES[m].cost > left) continue;
    // meglio riempire una colonna alla volta: una stanza da sola si aggira
    const free = [...p.cells.keys()].filter((i) => !p.cells[i] && clearest(p.cells.map((x, k) => (k === i ? m : x))) <= CLEAR_MAX);
    if (!free.length) continue;
    const weight = (i: number) => [1, 6, 12][[0, 1, 2].filter((row) => p.cells[at(row, i % COLS)]).length]!;
    let r = rnd() * free.reduce((s, i) => s + weight(i), 0);
    const spot = free.find((i) => (r -= weight(i)) <= 0) ?? free[0]!;
    p.cells[spot] = m;
    left -= MODULES[m].cost;
  }
  return p;
}

// ---------------------------------------------------------------- la corsa
/** Colonna −1: ancora fuori. Colonna 4: davanti alle porte. */
export type Run = {
  row: number;
  col: number;
  alarm: number;
  probes: number;
  keys: number;
  seen: Record<number, RoomModule | "empty">; // stanze conosciute: attraversate o sondate
  spent: number[]; // moduli già scattati
  doors: Record<number, boolean>; // porte conosciute: vera o no
  marked: boolean; // ripreso da una telecamera
  state: "in" | "won" | "caught" | "left";
};
export const newRun = (): Run => ({ row: 1, col: -1, alarm: 0, probes: RUN_PROBES, keys: RUN_KEYS, seen: {}, spent: [], doors: {}, marked: false, state: "in" });

/** Dove si può andare da qui: la fila accanto, o la stessa. Da fuori tutte, e in fondo le tre porte sono tutte a portata. */
export const nextRows = (r: Run) => [0, 1, 2].filter((x) => r.col < 0 || r.col >= COLS - 1 || Math.abs(x - r.row) <= 1);

export type Step = { act: "go" | "probe" | "door" | "peek" | "leave"; row: number; col: number; found?: RoomModule | "empty"; real?: boolean; key?: boolean; back?: boolean; alarm: number };

/** Un passo: cambia la corsa e dice che cosa è successo. Null se la mossa non si può fare. */
export function step(plan: Plan, r: Run, act: Step["act"], row: number, key = false): Step | null {
  if (r.state !== "in") return null;
  const col = r.col + 1;
  const say = (s: Partial<Step>): Step => {
    r.alarm = Math.min(ALARM_MAX, r.alarm);
    if (r.alarm >= ALARM_MAX && r.state === "in") r.state = "caught";
    return { act, row, col, alarm: r.alarm, ...s };
  };
  if (act === "leave") {
    r.state = "left";
    return say({ row: r.row, col: r.col });
  }
  if (!Number.isInteger(row) || !nextRows(r).includes(row)) return null;
  if (act === "probe" || act === "peek") {
    if (r.probes < 1) return null;
    if (col >= COLS) {
      if (row in r.doors) return null;
      r.probes -= 1;
      r.doors[row] = plan.vault === row;
      return say({ act: "peek", real: r.doors[row] });
    }
    const c = at(row, col);
    if (c in r.seen) return null;
    r.probes -= 1;
    r.seen[c] = plan.cells[c] ?? "empty";
    return say({ act: "probe", found: r.seen[c] });
  }
  if (col >= COLS) {
    if (r.doors[row] === false) return null;
    r.row = row;
    r.doors[row] = plan.vault === row;
    if (r.doors[row]) r.state = "won";
    else r.alarm += WRONG_DOOR;
    return say({ act: "door", real: r.doors[row] });
  }
  if (key && r.keys < 1) return null;
  const c = at(row, col);
  const m = r.spent.includes(c) ? null : plan.cells[c]!;
  if (key) r.keys -= 1;
  r.seen[c] = plan.cells[c] ?? "empty";
  const noise = STEP_ALARM + (m ? MODULES[m].alarm : 0);
  r.alarm += key ? Math.ceil(noise / 2) : noise;
  if (m) r.spent.push(c);
  if (m === "camera") r.marked = true;
  const back = m === "mirror";
  if (!back) (r.row = row), (r.col = col);
  return say({ act: "go", found: m ?? "empty", ...(key ? { key: true } : {}), ...(back ? { back: true } : {}) });
}

// ---------------------------------------------------------------- un abitante che ci prova
/** Quanto si aspetta di pagare per una stanza, da quello che sente. */
const GUESS: Record<Signal, number> = { quiet: 2, hum: 22, hot: 30 };

/** Una corsa intera di un abitante: più è bravo (0-1), meglio legge i segnali e meno esita. */
export function residentRun(plan: Plan, skill: number, rnd: Rnd = Math.random): { run: Run; steps: Step[] } {
  skill = Math.min(0.75, skill); // nessuno è infallibile: altrimenti si potrebbe prevedere ogni passo
  const r = newRun();
  const steps: Step[] = [];
  const push = (s: Step | null) => s && steps.push(s);
  while (r.state === "in" && steps.length < 40) {
    const col = r.col + 1;
    if (r.alarm > 62 + skill * 24 && col < COLS && rnd() < 0.6) {
      push(step(plan, r, "leave", 0));
      break;
    }
    const rows = nextRows(r);
    if (col >= COLS) {
      const open = rows.filter((x) => r.doors[x] !== false);
      if (!open.length) {
        push(step(plan, r, "leave", 0));
        break;
      }
      const sure = open.find((x) => r.doors[x]);
      const row = sure ?? open[Math.floor(rnd() * open.length)]!;
      if (sure === undefined && open.length > 1 && r.probes > 0) push(step(plan, r, "peek", row));
      else push(step(plan, r, "door", row));
      continue;
    }
    const cost = (row: number) => {
      const c = at(row, col);
      const k = r.seen[c];
      if (k !== undefined) return r.spent.includes(c) || k === "empty" ? 0 : MODULES[k].alarm;
      return GUESS[signalOf(plan.cells[c]!)] + (rnd() - 0.5) * 34 * (1 - skill);
    };
    const best = rows.map((row) => ({ row, c: cost(row) })).sort((a, b) => a.c - b.c)[0]!;
    const cell = at(best.row, col);
    if (best.c > 12 && !(cell in r.seen) && r.probes > 0 && rnd() < 0.3 + skill * 0.5) {
      push(step(plan, r, "probe", best.row));
      continue;
    }
    push(step(plan, r, "go", best.row, best.c > 14 && r.keys > 0 && rnd() < 0.4 + skill * 0.5));
  }
  if (r.state === "in") push(step(plan, r, "leave", 0));
  return { run: r, steps };
}

// ---------------------------------------------------------------- quello che si vede
/** L'assalto in corso, per chi attacca: segnali della colonna davanti, e solo le stanze che conosce. */
export type RunView = Run & { ahead: Signal[]; last: Step | null };
export type TapeEnd = "robbed" | "caught" | "fled";
export type Tape = { id: string; at: number; plan: Plan; steps: Step[]; end: TapeEnd; who: string | null; loss: number; gain: number; seen: boolean };
/** Un rivale che torna: quante volte ci ha provato, e com'è andata. */
export type Foe = { handle: string; tries: number; caught: number; robbed: number };
export type DenView = { plan: Plan; budget: number; saved: boolean; tapes: Tape[]; foes: Foe[]; guarded: boolean };
export const TAPES_KEPT = 8;

// ---------------------------------------------------------------- quanto costa e quanto rende
/** Un abitante che arriva alla cassaforte: una parte piccola del conto, con un tetto. */
export const NPC_LOOT = { share: 0.06, max: 600 };
/** Chi lo prende: una taglia, più alta se le difese sono modeste. */
export const CATCH_PAY = 250;
export const CATCH_XP = 60;
/** Ore fra un tentativo e l'altro (da, a), e dopo un furto riuscito. */
export const TRY_H = { min: 7, max: 15, afterLoss: 22, first: 1.5 };
/** Chi viene preso impara: bravura in più per ogni volta, fino a un tetto. */
export const LEARN = { each: 0.05, max: 0.15 };
/** Tentativi al massimo mentre il giocatore non si fa vedere. */
export const TRY_ABSENT = 3;
