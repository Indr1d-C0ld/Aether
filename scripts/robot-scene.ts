// Quadri di prova per robot-shots.ts e smoke-robot-art.ts.
import { COAT_IDS, PART_IDS, partsIn, SLOT_IDS, STYLE_IDS, PLACE_IDS, planOf, newRun, specsOf, runBatch, botCmds, newBout, round, handOf, type Body, type Grade, type Mood, type PartId, type Piece, type Shape } from "../shared/robot.ts";
import * as A from "../client/src/robot-art.ts";
import type { Tela } from "./sky-shots.ts";
/** Un robot qualunque, uguale a ogni prova: i è il numero. */
export const corpo = (i: number, grade?: Grade): Body => Object.fromEntries(SLOT_IDS.map((k, n) => { const l = partsIn(k), part = l[(i * (n % 2 ? 3 : 1) + n) % l.length]!; return [k, { id: `${i}${k}`, part, grade: grade ?? (((i + n) % 5) + 1) as Grade, coat: COAT_IDS[(i * 5 + n * (i % 3)) % COAT_IDS.length]!, from: "", quirk: null, known: true, worn: 0 } satisfies Piece]; })) as Body;
export const forma = (i: number, mood: Mood = "sereno"): Shape => { const b = corpo(i); return { body: Object.fromEntries(SLOT_IDS.map((k) => [k, [b[k]!.part, b[k]!.coat, b[k]!.grade]])) as Shape["body"], mood }; };
export async function quadri(what: string, voci: string[], one: (w: number, h: number, f: (g: never) => void) => Tela): Promise<Tela[]> {
  if (what === "pezzi") return PART_IDS.map((k: PartId, i) => one(A.PI_W, A.PI_H, (g) => A.drawPiece(g, `${k}|${COAT_IDS[(i * 5 + 2) % COAT_IDS.length]}|${(i % 5) + 1}|${i % 11 === 5 ? 80 : 0}|1`)));
  if (what === "robot") return (voci.length ? voci.map(Number) : Array.from({ length: 16 }, (_, i) => i)).map((i) => one(A.PO_W, A.PO_H, (g) => A.drawPortrait(g, JSON.stringify(forma(i)))));
  return (await import("./robot-scene2.ts")).altri(what, voci, one);
}
export { PLACE_IDS, STYLE_IDS, planOf, newRun, specsOf, runBatch, botCmds, newBout, round, handOf };
