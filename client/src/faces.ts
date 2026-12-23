// Le facce della gente. I ritratti sono in client/public/art/crowd, uno per abitante, ricavati da quelli di
// PixelLab con scripts/faces/build.py; lo stesso strumento scrive in faces-data.ts i colori di ognuno, così la
// figurina che cammina per strada ha la pelle, i capelli e il vestito del suo ritratto.
import type { Face } from "../../shared/crowd.ts";
import { LOOKS } from "./faces-data.ts";

export type Look = { skin: string[]; hair: string[]; cloth: string[]; long: boolean; bald: boolean; seed: number };

/** I colori di una persona: tre per la pelle, due per i capelli, due per il vestito. */
export function lookOf(f: Face): Look {
  const s = LOOKS[f.id] ?? "ca8965fcb222433236358";
  const c = Array.from({ length: 7 }, (_, i) => `#${s.slice(i * 3, i * 3 + 3)}`);
  const seed = [...f.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return { skin: c.slice(0, 3), hair: c.slice(3, 5), cloth: c.slice(5, 7), long: s[21] === "l", bald: s[21] === "b", seed };
}
