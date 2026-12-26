// Le facce della gente. I ritratti sono in client/public/art/crowd, uno per abitante, ricavati da quelli di
// PixelLab con scripts/faces/build.py; lo stesso strumento scrive in faces-data.ts i colori di ognuno, così la
// figurina che cammina per strada ha la pelle, i capelli e il vestito del suo ritratto.
import type { Face } from "../../shared/crowd.ts";
import { LOOKS } from "./faces-data.ts";
import { TRIO_LOOKS } from "./faces-trio.ts";
import { COURT_LOOKS } from "./faces-court.ts";
import { VOLTI_LOOKS } from "./faces-volti.ts";

/** Oltre ai colori, le lettere di scripts/faces/hints.py: capelli, vestito, barba, occhiali, cappello, segno, età. */
export type Look = { skin: string[]; hair: string[]; cloth: string[]; cut: string; wear: string; chin: string; eyes: string; top: string; mark: string; age: string; seed: number };

/** Com'è fatta una persona: tre colori per la pelle, due per i capelli, due per il vestito, e i suoi tratti. */
export function lookOf(f: Face): Look {
  const s = LOOKS[f.id] ?? TRIO_LOOKS[f.id] ?? COURT_LOOKS[f.id] ?? VOLTI_LOOKS[f.id] ?? "ca8965fcb222433236358sD----a";
  const c = Array.from({ length: 7 }, (_, i) => `#${s.slice(i * 3, i * 3 + 3)}`);
  const seed = [...f.id].reduce((n, ch) => Math.imul(n ^ ch.charCodeAt(0), 0x01000193) >>> 0, 0x811c9dc5);
  return { skin: c.slice(0, 3), hair: c.slice(3, 5), cloth: c.slice(5, 7), cut: s[21]!, wear: s[22]!, chin: s[23]!, eyes: s[24]!, top: s[25]!, mark: s[26]!, age: s[27]!, seed: (seed ^ (seed >>> 13)) >>> 0 };
}
