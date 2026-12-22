// Le facce della gente: ritratti 24×24 disegnati dal codice. Lo stesso numero dà sempre la stessa faccia.
import type { Face } from "../../shared/crowd.ts";

const SKIN = [["#f2c9a4", "#d49a72", "#fbe0c6"], ["#e0a878", "#b87a50", "#f0c49a"], ["#c68a5c", "#96603a", "#dda878"], ["#9c6440", "#6e4228", "#b87e56"], ["#74462c", "#4e2c1a", "#925e3e"], ["#5a3522", "#3a2014", "#764a32"]];
const HAIR = [["#1a1420", "#352a40"], ["#3a2218", "#5e3a26"], ["#6e4526", "#96683c"], ["#b88a42", "#e0b868"], ["#8c3020", "#c05032"], ["#8a90a4", "#c4cadc"], ["#c02a9a", "#ff5cd0"], ["#1c8ca8", "#4cdcf4"], ["#2c8a4c", "#58d884"]];
const CLOTH = [["#24406e", "#3a62a4"], ["#6e2438", "#a43c56"], ["#2c5a44", "#46886a"], ["#5a4a24", "#8c763c"], ["#43306e", "#6a4ea4"], ["#34394c", "#565e7a"], ["#7a4420", "#b06c38"], ["#1c5460", "#308494"]];
const BACK = [["#0d1a30", "#14264a"], ["#1c1030", "#2c1a4c"], ["#0e2226", "#163a3e"], ["#28141c", "#40202c"], ["#1a1c28", "#282c40"], ["#241c0e", "#3a2e18"]];

const cache = new Map<string, string>();
/** Bit a pescata dal seme: ogni tratto ne prende qualcuno. */
const dice = (seed: number) => {
  let s = seed >>> 0 || 1;
  return (n: number) => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s % n;
  };
};
export type Look = { skin: string[]; hair: string[]; cloth: string[]; style: number; extra: number };
/** I colori di una persona, uguali nel ritratto e nella figurina per strada. */
export function lookOf(f: Face): Look {
  const d = dice(f.seed);
  return { skin: SKIN[d(SKIN.length)]!, hair: HAIR[d(10) < 7 ? d(6) : 6 + d(3)]!, cloth: CLOTH[d(CLOTH.length)]!, style: d(6), extra: d(12) };
}

export function facePic(f: Face): string {
  const key = `${f.seed}${f.sex}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const g = c.getContext("2d")!;
  const p = (x: number, y: number, w: number, h: number, col: string) => ((g.fillStyle = col), g.fillRect(x, y, w, h));
  const { skin, hair, cloth, style, extra } = lookOf(f);
  const [sk, sh, hi] = skin as [string, string, string];
  const [h0, h1] = hair as [string, string];
  const [c0, c1] = cloth as [string, string];
  const d = dice(f.seed ^ 0x5bd1e995);
  const bg = BACK[d(BACK.length)]!;
  // sfondo a due toni, con una veneziana o i puntini
  p(0, 0, 24, 24, bg[0]!);
  const pat = d(3);
  for (let y = 0; y < 24; y += 1)
    for (let x = 0; x < 24; x += 1) if (pat === 0 ? y % 4 === 1 : pat === 1 ? (x + y) % 5 === 0 : (x % 6 === 2 && y % 6 === 3) || (x + 2 * y) % 23 === 0) p(x, y, 1, 1, bg[1]!);
  const f1 = f.sex === "f";
  // capelli dietro
  if (f1 && style !== 1) p(6, 6, 12, style === 0 ? 14 : style === 2 ? 11 : 9, h0), p(6, 7, 1, 8, h1);
  // spalle e vestito
  p(4, 19, 16, 5, c0);
  p(3, 21, 18, 3, c0);
  p(4, 19, 5, 1, c1);
  p(3, 21, 2, 1, c1);
  // collo
  p(10, 16, 4, 4, sh);
  p(10, 16, 3, 2, sk);
  if (extra % 3 === 0) p(9, 19, 6, 1, c1), p(11, 20, 2, 4, "#d6e4ff"), p(11, 20, 1, 4, "#aab8d8"); // camicia
  else if (extra % 3 === 1) p(9, 18, 6, 2, c1), p(10, 18, 4, 1, sh); // girocollo
  else p(8, 18, 2, 6, c1), p(14, 18, 2, 6, c1); // giacca aperta
  // testa
  p(7, 6, 10, 10, sk);
  p(8, 5, 8, 12, sk);
  p(9, 17, 6, 1, sh);
  p(15, 7, 2, 8, sh);
  p(14, 15, 2, 2, sh);
  p(8, 7, 2, 3, hi);
  // orecchie
  p(6, 10, 1, 3, sk);
  p(17, 10, 1, 3, sh);
  // occhi
  const eye = ["#1a1420", "#1c4a2c", "#22406e", "#4e2c1a"][d(4)]!;
  p(9, 10, 2, 2, "#eef4ff");
  p(13, 10, 2, 2, "#eef4ff");
  p(10, 10, 1, 2, eye);
  p(13, 10, 1, 2, eye);
  p(9, 9, 2, 1, f1 ? "#1a1420" : h0);
  p(13, 9, 2, 1, f1 ? "#1a1420" : h0);
  if (d(4) === 0) p(9, 10, 2, 1, sh), p(13, 10, 2, 1, sh); // palpebre pesanti
  // naso e bocca
  p(12, 11, 1, 3, sh);
  p(11, 13, 2, 1, sh);
  const mouth = d(4);
  if (mouth === 0) p(10, 15, 4, 1, "#7a2c34");
  else if (mouth === 1) p(10, 15, 4, 1, "#a43c4a"), p(9, 14, 1, 1, sh), p(14, 14, 1, 1, sh);
  else if (mouth === 2) p(10, 15, 3, 1, "#5a2028");
  else p(10, 14, 4, 2, "#5a2028"), p(10, 14, 4, 1, "#eef4ff");
  // barba
  if (!f1 && d(3) === 0) {
    const full = d(2);
    p(8, 14, 1, 3, h0);
    p(15, 14, 1, 3, h0);
    p(9, 16, 6, full ? 2 : 1, h0);
    if (full) p(9, 13, 6, 1, h0), p(10, 15, 4, 1, "#7a2c34");
  }
  // capelli davanti
  if (style === 0) p(7, 4, 10, 3, h0), p(6, 6, 2, 4, h0), p(16, 6, 2, 4, h0), p(8, 4, 5, 1, h1), p(9, 7, 4, 1, h0);
  else if (style === 1) p(8, 3, 8, 3, h0), p(7, 5, 10, 1, h0), p(9, 3, 4, 1, h1), p(7, 6, 1, 2, h0), p(16, 6, 1, 2, h0); // corti
  else if (style === 2) p(6, 4, 12, 3, h0), p(6, 7, 2, 3, h0), p(12, 7, 5, 1, h0), p(7, 4, 6, 1, h1), p(10, 3, 6, 1, h0); // ciuffo
  else if (style === 3) p(11, 0, 3, 6, h0), p(11, 0, 1, 5, h1), p(9, 4, 6, 2, h0), p(7, 5, 1, 4, sh), p(16, 5, 1, 4, sh); // cresta
  else if (style === 4) for (const [x, y, w] of [[7, 3, 3], [10, 2, 3], [13, 3, 4], [6, 5, 3], [15, 5, 3], [9, 4, 7], [6, 7, 1], [17, 7, 1]] as const) p(x, y, w, 2, h0), p(x, y, 1, 1, h1); // ricci
  else if (f1) p(7, 4, 10, 3, h0), p(10, 1, 4, 3, h0), p(10, 1, 2, 1, h1), p(7, 5, 3, 2, h0); // chignon
  else p(8, 4, 8, 1, sh), p(6, 8, 1, 3, h0), p(17, 8, 1, 3, h0); // rasati
  // quello che si porta addosso
  switch (extra) {
    case 0: case 1: // occhiali
      p(8, 9, 4, 1, "#0a0d18"), p(12, 9, 4, 1, "#0a0d18"), p(8, 12, 4, 1, "#0a0d18"), p(12, 12, 4, 1, "#0a0d18"), p(8, 9, 1, 4, "#0a0d18"), p(15, 9, 1, 4, "#0a0d18"), p(11, 10, 2, 1, "#0a0d18");
      break;
    case 2: // occhiali a specchio
      p(8, 9, 8, 3, "#0a0d18"), p(9, 9, 2, 2, "#2ef2ff"), p(13, 9, 2, 2, "#2ef2ff"), p(9, 9, 1, 1, "#d6ffff"), p(13, 9, 1, 1, "#d6ffff");
      break;
    case 3: // berretto
      p(7, 3, 10, 3, c0), p(8, 2, 8, 1, c0), p(5, 6, 13, 1, c1), p(8, 3, 3, 1, c1);
      break;
    case 4: // cuffie
      p(7, 2, 10, 1, "#7487b3"), p(5, 4, 2, 2, "#7487b3"), p(17, 4, 2, 2, "#45557d"), p(6, 3, 1, 1, "#7487b3"), p(17, 3, 1, 1, "#45557d"), p(4, 8, 3, 5, "#ff2bd6"), p(17, 8, 3, 5, "#a0148a"), p(4, 8, 1, 5, "#ff8ae8");
      break;
    case 5: // cappuccio
      p(5, 3, 14, 3, c0), p(4, 5, 3, 13, c0), p(17, 5, 3, 13, c0), p(7, 2, 10, 1, c0), p(5, 3, 8, 1, c1), p(4, 6, 1, 11, c1);
      break;
    case 6: // orecchini
      p(6, 13, 1, 2, "#ffd76a"), p(17, 13, 1, 2, "#ffd76a");
      break;
    case 7: // visore a un occhio
      p(12, 9, 5, 3, "#1a2544"), p(13, 10, 3, 1, "#ff3355"), p(17, 8, 1, 4, "#7487b3");
      break;
    case 8: // cerotto e cicatrice
      p(14, 6, 1, 3, "#eab8a0"), p(8, 13, 2, 1, "#f2e4c8");
      break;
  }
  const url = c.toDataURL();
  if (cache.size > 500) cache.clear();
  cache.set(key, url);
  return url;
}
