// I colpi in squadra (per i blu: le retate). Tre posti, tre vie a ogni giro, e ognuno vede una cosa sola: la regia le
// guardie, lo scasso le serrature, i dati il bottino. Rende convergere sulla stessa via, quindi bisogna segnalarsi quello
// che si vede. Aperta l'uscita si vota: fuori subito, o ancora un giro con l'allarme più alto.
// Qui stanno le regole, senza orologio né rete: le usano il server (server/heist.ts) e la misura (scripts/heist-sim.ts).

export type HeistRole = "regia" | "scasso" | "dati";
export const ROLES: HeistRole[] = ["regia", "scasso", "dati"];
/** guardia 0 libera · 1 sensore · 2 guardia; serratura e bottino da 1 a 3 */
export type HeistPath = { name: string; guard: 0 | 1 | 2; lock: 1 | 2 | 3; loot: 1 | 2 | 3 };
export type HeistPick = { path: number | null; special: boolean };
export type HeistPicks = Record<HeistRole, HeistPick>;
export type HeistState = { round: number; alarm: number; progress: number; loot: number };
export type HeistRound = { path: number | null; together: number; gain: number; loot: number; alarm: number; guard: 0 | 1 | 2; diverted: boolean };

export type HeistTier = { name: string; minXp: number; goal: number; unit: number; xp: number; quiet: number };
/** goal: varchi da aprire · unit: crediti per punto di bottino (in tutto, si divide in tre) · quiet: allarme di base a giro */
export const HEIST_TIERS: HeistTier[] = [
  { name: "Lavoretto", minXp: 0, goal: 9, unit: 240, xp: 90, quiet: 5 },
  { name: "Colpo grosso", minXp: 800, goal: 13, unit: 420, xp: 180, quiet: 6 },
  { name: "Colpo impossibile", minXp: 3000, goal: 16, unit: 700, xp: 320, quiet: 7 },
];
export const GUARD_ALARM = [0, 18, 40] as const;
/** Una serratura facile apre più varchi: 1 → 3, 2 → 2, 3 → 1. */
export const lockGain = (lock: number) => 4 - lock;
export const SPLIT_ALARM = 7; // ognuno che resta su un'altra via
export const IDLE_ALARM = 6; // nessuno allo scasso
export const FORCE_GAIN = 2;
export const SPECIAL_ALARM = 7; // forzare o svuotare fa rumore; il diversivo no
export const SPECIALS = 2; // a testa, una in più con lo strumento a v3
export const HEIST_ROUND_S = 20;
/** L'allarme di base cresce di uno a ogni giro: la notte non dura per sempre. */
export const HEIST_MAX_ROUNDS = 14;
/** Fra un colpo pagato per intero e il successivo; prima si gioca lo stesso, per un quarto. */
export const HEIST_REST_H = 2;
export const HEIST_REST_PAY = 0.25;
/** Ogni compagno vero (non un abitante) alza la paga di tutti. */
export const HEIST_FRIEND = 0.2;
export const HEIST_HEAT = { won: 6, lost: 18 };

export const PATHS = ["Atrio", "Condotti", "Montacarichi", "Magazzino", "Tetto", "Garage", "Scala di servizio", "Sala macchine", "Archivio", "Cavedio", "Mensa", "Uffici"];

export function dealPaths(rnd: () => number = Math.random): HeistPath[] {
  const names = [...PATHS];
  const three = <T,>(a: T, b: T, c: T, wa: number, wb: number): T => {
    const r = rnd();
    return r < wa ? a : r < wa + wb ? b : c;
  };
  const out = Array.from({ length: 3 }, (): HeistPath => ({ name: names.splice(Math.floor(rnd() * names.length), 1)[0]!, guard: three<0 | 1 | 2>(0, 1, 2, 0.28, 0.36), lock: three<1 | 2 | 3>(1, 2, 3, 0.33, 0.34), loot: three<1 | 2 | 3>(1, 2, 3, 0.36, 0.34) }));
  // una strada c'è sempre: mai tre guardie
  if (out.every((p) => p.guard === 2)) out[Math.floor(rnd() * 3)]!.guard = 1;
  return out;
}

/** Un giro. La via è quella dello scasso: gli altri servono solo se sono lì. */
export function resolveRound(s: HeistState, paths: HeistPath[], picks: HeistPicks, tier: HeistTier): { state: HeistState; round: HeistRound } {
  const at = picks.scasso.path;
  let alarm = tier.quiet + s.round;
  let gain = 0;
  let loot = 0;
  let guard: 0 | 1 | 2 = 0;
  let diverted = false;
  const together = at === null ? 0 : ROLES.filter((r) => picks[r].path === at).length;
  if (at === null) alarm += IDLE_ALARM;
  else {
    const p = paths[at]!;
    guard = p.guard;
    const cover = picks.regia.path === at;
    diverted = cover && picks.regia.special;
    alarm += diverted ? 0 : Math.round(GUARD_ALARM[p.guard] * (cover ? 0.5 : 1));
    alarm += SPLIT_ALARM * (3 - together);
    gain = lockGain(p.lock) + (picks.scasso.special ? FORCE_GAIN : 0);
    if (picks.scasso.special) alarm += SPECIAL_ALARM;
    if (picks.dati.path === at) {
      loot = p.loot * (picks.dati.special ? 2 : 1);
      if (picks.dati.special) alarm += SPECIAL_ALARM;
    }
  }
  const state = { round: s.round + 1, alarm: Math.min(100, s.alarm + alarm), progress: Math.min(tier.goal, s.progress + gain), loot: s.loot + loot };
  return { state, round: { path: at, together, gain, loot, alarm, guard, diverted } };
}

/** Quanto pesa una via per chi vede tutto: serve agli abitanti e alla misura. */
export const pathScore = (p: { guard: number; lock: number; loot: number }, open: boolean) => -[0, 1.1, 3][p.guard]! + (open ? 0 : lockGain(p.lock) * 0.9) + p.loot * 0.7;
/** Il parere di un posto su una via, da quello che vede: buona, così così, pessima. */
export function opinion(role: HeistRole, p: HeistPath): -1 | 0 | 1 {
  const v = role === "regia" ? 3 - p.guard : role === "scasso" ? 4 - p.lock : p.loot;
  return v >= 3 ? 1 : v === 2 ? 0 : -1;
}
/** La via che i pareri indicano. Un abitante sceglie così; a parità, la prima. */
export function bestByOpinion(votes: Partial<Record<HeistRole, (-1 | 0 | 1 | null)[]>>, open: boolean): number {
  const w: Record<HeistRole, number> = { regia: 1.5, scasso: open ? 0.1 : 0.9, dati: 0.7 };
  const score = [0, 1, 2].map((i) => ROLES.reduce((s, r) => s + (votes[r]?.[i] ?? 0) * w[r] - (r === "regia" && votes[r]?.[i] === -1 ? 0.8 : 0), 0));
  return score.indexOf(Math.max(...score));
}

// ---------------------------------------------------------------- viste per il client
export type HeistSeat = { role: HeistRole; who: string; npc: boolean; me: boolean; auto: boolean; online: boolean; votes: (-1 | 0 | 1 | null)[] | null; pick: HeistPick; left: number; exit: boolean };
/** Di ogni via si riceve solo quello che vede il proprio posto. */
export type HeistPathView = { name: string; guard?: 0 | 1 | 2; lock?: 1 | 2 | 3; loot?: 1 | 2 | 3 };
export type HeistRoomView = {
  id: string;
  phase: "lobby" | "play" | "end";
  tier: number;
  org: string;
  host: string;
  mine: HeistRole;
  iHost: boolean;
  seats: (HeistSeat | { role: HeistRole; who: null })[];
  until: number; // fine del ritrovo o del giro
  state: HeistState;
  goal: number;
  paths: HeistPathView[];
  last: (HeistRound & { name: string | null }) | null;
  result: { won: boolean; pay: number; xp: number; why: string; rest: boolean } | null;
};
export type HeistView = { room: HeistRoomView | null; open: { id: string; tier: number; org: string; host: string; free: HeistRole[] }[]; restUntil: number };

/** I due mestieri giocano con le stesse regole e parole diverse. */
export const HEIST_WORDS = {
  red: {
    title: "Colpi in squadra",
    intro: "Tre posti, un sistema fisico da svuotare, e ognuno vede una cosa sola. Si vince parlandosi. I posti vuoti li prendono gli abitanti.",
    roles: { regia: "Regia", scasso: "Scasso", dati: "Dati" },
    does: { regia: "Vedi le guardie. Copri la via dove passano gli altri.", scasso: "Vedi le serrature. La via la apri tu.", dati: "Vedi il bottino. Se siete insieme, lo prendi." },
    special: { regia: "Diversivo", scasso: "Forza", dati: "Svuota tutto" },
    specialHint: { regia: "la guardia di quella via se ne va", scasso: "due varchi in più, e rumore", dati: "bottino doppio, e rumore" },
    guard: ["via libera", "sensore", "guardia"],
    loot: ["poco", "discreto", "ricco"],
    haul: "bottino",
  },
  blue: {
    title: "Retate in squadra",
    intro: "Tre posti, il covo di una banda, e ognuno vede una cosa sola. Si vince parlandosi. I posti vuoti li prendono gli abitanti.",
    roles: { regia: "Regia", scasso: "Irruzione", dati: "Prove" },
    does: { regia: "Vedi le vedette. Copri la via dove passano gli altri.", scasso: "Vedi le porte. La via la apri tu.", dati: "Vedi le prove. Se siete insieme, le raccogli." },
    special: { regia: "Depistaggio", scasso: "Ariete", dati: "Sequestra tutto" },
    specialHint: { regia: "la vedetta di quella via se ne va", scasso: "due varchi in più, e rumore", dati: "prove doppie, e rumore" },
    guard: ["via libera", "telecamera", "vedetta"],
    loot: ["poche", "discrete", "schiaccianti"],
    haul: "prove",
  },
} as const;
export const LOCK_WORD = ["facile", "media", "dura"] as const;
