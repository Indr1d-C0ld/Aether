// Che stazione si sta ascoltando: la musica di fondo prende il suo genere, finché non arriva un inseguimento.
import type { Genre } from "../../shared/onair.ts";
import { music } from "./music.ts";

export type Tuned = { id: string; name: string } | null;
let on: Tuned = null;
const fans = new Set<() => void>();
export const tuned = () => on;
export const onTune = (f: () => void) => (fans.add(f), () => void fans.delete(f));
/** Cambia stazione, o solo quello che la stazione sta passando. */
export function tuneTo(to: Tuned, g: Genre | null) {
  music.tune(to ? g : null);
  if (to?.id === on?.id) return;
  on = to;
  for (const f of fans) f();
}
