// Il premio alla fazione in minoranza: finché da una parte si è in pochi, ogni contratto consegnato paga di più.
// Contano tutti gli iscritti (non gli abitanti, né chi è sospeso), e ognuno guarda i compagni che ha, senza contare se
// stesso: così chi si iscrive trova proprio il premio che ha letto prima di scegliere. Si spegne da solo in equilibrio.
import type { Faction } from "./types.ts";

/** Il premio massimo, in percento, quando dall'altra parte non c'è nessuno a farti compagnia. */
export const MINORITY_MAX = 25;
/** Sotto questa differenza non c'è minoranza: con pochi giocatori uno in più o in meno è normale. */
export const MINORITY_GAP = 2;

/** `red` e `blue` sono gli iscritti veri, chi guarda compreso. */
export type Minority = { side: Faction; pct: number; red: number; blue: number };

export function minority(red: number, blue: number, self: Faction | null = null): Minority | null {
  const mates = { red: red - (self === "red" ? 1 : 0), blue: blue - (self === "blue" ? 1 : 0) };
  const few = Math.min(mates.red, mates.blue);
  const many = Math.max(mates.red, mates.blue);
  if (many - few < MINORITY_GAP) return null;
  const pct = Math.round((MINORITY_MAX * (1 - few / many)) / 5) * 5;
  return pct ? { side: mates.red < mates.blue ? "red" : "blue", pct, red, blue } : null;
}
