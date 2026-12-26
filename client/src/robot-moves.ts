// Le sei mosse del ring, come figurine di gesso: due sagome e il gesto che le distingue.
import type { Move } from "../../shared/robot.ts";
import type { G } from "./robot-art.ts";
import { bayer, mix, Pix, tone, type C } from "./pix.ts";
export const MO_W = 44;
export const MO_H = 34;
const BACK: Record<Move, [C, C]> = { spinta: ["#5a2420", "#a8483a"], aggancio: ["#4a2a5a", "#8a4aa0"], parata: ["#1e3a5a", "#3a78b0"], finta: ["#1e4a3a", "#3a9a74"], carica: ["#5a4214", "#b8882a"], respiro: ["#2a3a5a", "#5a8ab8"] };
export function drawMove(g: G, id: string) {
  const m = id as Move, s = new Pix(MO_W, MO_H), [lo, hi] = BACK[m]; s.self = 255;
  for (let y = 0; y < MO_H; y += 1) for (let x = 0; x < MO_W; x += 1) s.dot(x, y, mix(hi, lo, Math.floor((Math.hypot(x - 22, y - 15) / 26 + bayer(x, y) * 0.25) * 4) / 4));
  s.p(0, 28, MO_W, 6, tone(lo, -0.3)), s.p(0, 28, MO_W, 1, tone(hi, 0.35));
  /** Una sagoma: x al centro dei piedi, l quanto si inclina, c il colore, d da che parte guarda. */
  const man = (x: number, c: C, d: 1 | -1, l = 0, up = 0) => { s.p(x - 4, 24 - up, 3, 4, "#1c2030"), s.p(x + 2, 24 - up, 3, 4, "#1c2030"), s.box(x - 5 + l, 14 - up, 11, 10, c, 0.3), s.box(x - 4 + l * 2, 6 - up, 9, 8, tone(c, 0.12), 0.3), s.p(x + l * 2 + (d > 0 ? 1 : -3), 9 - up, 2, 2, "#1c2030"), s.p(x + l * 2 + (d > 0 ? 4 : 0), 9 - up, 1, 2, "#1c2030"); };
  const me: C = "#f0e4c8", him: C = "#8a92a4";
  if (m === "spinta") man(13, me, 1, 2), man(33, him, -1, 1), s.p(20, 15, 8, 4, "#ffd23d"), s.p(26, 13, 3, 8, "#fff4b0"), s.p(1, 13, 4, 1, "#ffffff"), s.p(2, 17, 5, 1, "#ffffff"), s.p(1, 21, 4, 1, "#ffffff");
  if (m === "aggancio") man(15, me, 1, 1), man(30, him, -1, -1), s.ring(23, 17, 8, 5, "#ffd23d"), s.ring(23, 18, 8, 5, "#fff4b0"), s.p(30, 14, 3, 3, "#ffd23d");
  if (m === "parata") man(17, me, 1, -1), s.p(26, 5, 4, 20, "#dce8f8"), s.p(26, 5, 1, 20, "#ffffff"), s.p(30, 7, 1, 16, "#5a9ad0"), s.line(36, 9, 32, 12, "#ffd23d"), s.line(37, 16, 32, 16, "#ffd23d"), s.line(36, 23, 32, 20, "#ffd23d");
  if (m === "finta") { for (const [x, a] of [[29, 0.25], [24, 0.4]] as const) s.veil(x - 5, 7, 11, 20, me, a); man(14, me, 1, -1); s.line(37, 14, 30, 9, "#ffffff"), s.line(30, 9, 23, 5, "#ffffff"), s.line(23, 5, 26, 3, "#ffffff"), s.line(23, 5, 26, 7, "#ffffff"); }
  if (m === "carica") { man(18, me, 1, -2); for (let i = 0; i < 3; i += 1) s.disc(5 + i * 3, 26 - i, 2 - i * 0.5, 2 - i * 0.5, "#e8d8a8"); for (let i = 0; i < 3; i += 1) { const x = 28 + i * 5; s.line(x, 11, x + 4, 16, "#ffd23d", 2), s.line(x + 4, 16, x, 21, "#ffd23d", 2); } }
  if (m === "respiro") man(22, me, 1), s.ring(22, 15, 13, 12, "#a8e0ff"), s.p(8, 5, 5, 1, "#ffffff"), s.p(7, 7, 4, 1, "#ffffff"), s.p(33, 4, 5, 1, "#ffffff"), s.p(35, 6, 4, 1, "#ffffff"), s.p(21, 17, 3, 3, "#e85a6a");
  s.develop(0), s.begin(), s.flush(g);
}
