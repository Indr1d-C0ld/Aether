// Il premio alla fazione in minoranza: finché da una parte si è in pochi, ogni contratto consegnato paga di più.
// Si contano solo le persone che giocano davvero, e il premio si spegne da solo quando le parti si riequilibrano.
import type { Faction } from "./types.ts";

/** Il premio massimo, in percento, quando dall'altra parte non c'è nessuno a farti compagnia. */
export const MINORITY_MAX = 25;
/** Sotto questa differenza non c'è minoranza: con pochi giocatori uno in più o in meno è normale. */
export const MINORITY_GAP = 2;
/** Chi conta: almeno il primo lavoro consegnato, e visto negli ultimi giorni. */
export const MINORITY_XP = 100;
export const MINORITY_DAYS = 14;

export type Minority = { side: Faction; pct: number; red: number; blue: number };

export function minority(red: number, blue: number): Minority | null {
  const few = Math.min(red, blue);
  const many = Math.max(red, blue);
  if (many - few < MINORITY_GAP) return null;
  const pct = Math.round((MINORITY_MAX * (1 - few / many)) / 5) * 5;
  return pct ? { side: red < blue ? "red" : "blue", pct, red, blue } : null;
}
