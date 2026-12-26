// I dieci posti da esplorare, visti dall'alto e un poco di fronte: pavimenti, muri, trappole, chi fa la ronda, e il robot in piccolo.
// Le caselle che non si sono ancora viste restano al buio: il browser non sa che cosa c'è.
import { cell as at, live, MH, MW, type Dir, type Foe, type LootKind, type PlaceId, type Shape, type Tile } from "../../shared/robot.ts";
import { coat, type G } from "./robot-art.ts";
import { bayer, grain, hash, mix, Pix, smooth, tone, type C } from "./pix.ts";

export const TW = 36, TH = 28, OX = 6, OY = 14;
export const MAP_W = MW * TW + OX * 2;
export const MAP_H = MH * TH + OY + 6;
export type MapView = { place: PlaceId; tiles: (Tile | null)[]; dirs: Record<number, Dir>; start: number; loot: { c: number; kind: LootKind; got: boolean }[]; seen: number[]; open: boolean; plugs: number[]; turn: number; shape: Shape; x: number; y: number; d: Dir; foes: Foe[]; ev: string[]; step: number; spot: number };
type Theme = { floor: C; alt: C; kind: "assi" | "piastrelle" | "grata" | "terra" | "cemento" | "moquette"; wall: C; face: "mattoni" | "lamiera" | "pannelli" | "scaffali" | "vetro" | "faldoni" | "rottami" | "tubi"; amb: C; k: number; lamp: C };
const THEME: Record<PlaceId, Theme> = {
  cantina: { floor: "#6a5a50", alt: "#5e5048", kind: "cemento", wall: "#8a5a44", face: "mattoni", amb: "#9a90a8", k: 0.62, lamp: "#ffd08a" },
  condotti: { floor: "#7a8494", alt: "#6c7686", kind: "grata", wall: "#8a94a6", face: "lamiera", amb: "#98a8c8", k: 0.62, lamp: "#a8d0ff" },
  discarica: { floor: "#7a6446", alt: "#6a563c", kind: "terra", wall: "#8a6a5a", face: "rottami", amb: "#a094b0", k: 0.66, lamp: "#ffc87a" },
  fabbrica: { floor: "#6a6e7c", alt: "#5e6270", kind: "cemento", wall: "#b0524a", face: "pannelli", amb: "#b0a0b8", k: 0.62, lamp: "#ff9ac8" },
  museo: { floor: "#8a7a68", alt: "#54484a", kind: "piastrelle", wall: "#3e6a64", face: "pannelli", amb: "#8a98c0", k: 0.6, lamp: "#ffe8b0" },
  metro: { floor: "#8a8e98", alt: "#7c808c", kind: "piastrelle", wall: "#c8b05a", face: "tubi", amb: "#a8b0c8", k: 0.62, lamp: "#e8f0ff" },
  serra: { floor: "#7a7050", alt: "#6a6246", kind: "terra", wall: "#6aa07a", face: "vetro", amb: "#a8c0a8", k: 0.7, lamp: "#e8ffb0" },
  archivio: { floor: "#5e6e78", alt: "#54626c", kind: "piastrelle", wall: "#8a7250", face: "faldoni", amb: "#90a4b8", k: 0.62, lamp: "#ffe0a0" },
  nave: { floor: "#8a6a48", alt: "#7c5e40", kind: "assi", wall: "#d0d4d8", face: "lamiera", amb: "#90a0c8", k: 0.62, lamp: "#ffd8a0" },
  magazzini: { floor: "#7a5068", alt: "#6c465c", kind: "moquette", wall: "#a89478", face: "scaffali", amb: "#a898b8", k: 0.62, lamp: "#ffd0e0" },
};
const X = (x: number) => OX + x * TW, Y = (y: number) => OY + y * TH;

function floor(s: Pix, h: Theme, x: number, y: number, cx: number, cy: number) {
  const odd = (cx + cy) % 2 === 1, c = odd ? h.alt : h.floor;
  if (h.kind === "assi") s.wood(x, y, TW, TH, c, { step: 7, seed: cx * 3 + cy });
  else if (h.kind === "piastrelle") s.tiles(x, y, TW, TH, h.floor, { s: 11, t: 8, alt: h.alt, seed: cx + cy * 9 });
  else if (h.kind === "grata") { s.p(x, y, TW, TH, c); for (let i = 0; i < TW; i += 6) s.p(x + i, y, 1, TH, tone(c, -0.18)); s.p(x, y, TW, 1, tone(c, 0.2)), s.p(x, y, 1, TH, tone(c, 0.12)), s.p(x, y + TH - 1, TW, 1, tone(c, -0.35)), s.p(x + TW - 1, y, 1, TH, tone(c, -0.3)); for (const [i, j] of [[3, 3], [TW - 5, 3], [3, TH - 5], [TW - 5, TH - 5]] as const) s.p(x + i, y + j, 2, 2, tone(c, 0.3)), s.dot(x + i + 1, y + j + 1, tone(c, -0.4)); }
  else if (h.kind === "moquette") { for (let j = 0; j < TH; j += 1) for (let i = 0; i < TW; i += 1) { const u = (x + i) % 18, v = (y + j) % 14, on = Math.abs(u - 9) / 9 + Math.abs(v - 7) / 7; s.dot(x + i, y + j, tone(h.floor, (grain(x + i, y + j, 2) - 0.5) * 0.14 + (on < 0.3 ? 0.24 : on > 0.94 && on < 1.1 ? -0.2 : 0))); } }
  else for (let j = 0; j < TH; j += 1) for (let i = 0; i < TW; i += 1) { const n = smooth(x + i, y + j, 9, 4), m = grain(x + i, y + j, 6); s.dot(x + i, y + j, tone(h.floor, (n - 0.5) * 0.36 + (m > 0.94 ? 0.2 : m < 0.05 ? -0.2 : 0))); }
  if (h.kind === "cemento") { if (grain(cx, cy, 3) > 0.7) s.line(x + 5, y + 6, x + 16, y + 15, tone(c, -0.3)), s.line(x + 16, y + 15, x + 14, y + 23, tone(c, -0.3)); s.p(x, y, TW, 1, tone(c, -0.14)); }
  if (h.kind === "terra") for (let i = 0; i < 4; i += 1) if (grain(cx * 5 + i, cy, 8) > 0.5) { const u = x + 3 + Math.floor(grain(cx + i, cy, 1) * 28), v = y + 3 + Math.floor(grain(cx, cy + i, 2) * 20); s.p(u, v, 3, 2, "#a8a090"), s.p(u, v, 2, 1, "#d0c8b4"); }
}
/** Un muro: la cima, e la faccia se sotto si cammina. */
function wall(s: Pix, h: Theme, x: number, y: number, cx: number, cy: number, face: boolean) {
  const c = h.wall, z = grain(cx, cy, 5); s.p(x, y, TW, TH, tone(c, -0.52)); for (let j = 0; j < TH; j += 1) for (let i = 0; i < TW; i += 1) if (grain(x + i, y + j, 1) > 0.9) s.dot(x + i, y + j, tone(c, -0.44)); 
  if (!face) return;
  const Fy = y + 7, H = TH - 7; s.p(x, y + 5, TW, 2, tone(c, 0.12));
  if (h.face === "mattoni") { s.bricks(x, Fy, TW, H, c, { bw: 8, bh: 4, seed: cx }); if (z > 0.7) s.cyl(x + 12, Fy, 5, H, "#7a5a44"), s.p(x + 11, Fy + 8, 7, 2, "#5a4434"); else if (z < 0.3) { s.p(x + 6, Fy + 6, 24, 2, "#a87850"); for (let i = 0; i < 4; i += 1) s.p(x + 8 + i * 6, Fy + 1, 3, 5, ["#3a7a4a", "#7a2a34", "#3a7a4a", "#5a4a8a"][i]!), s.p(x + 9 + i * 6, Fy - 1, 1, 2, "#d8c8a0"); } }
  else if (h.face === "lamiera") { for (let i = 0; i < TW; i += 1) s.p(x + i, Fy, 1, H, tone(c, Math.sin(i * 1.05) * 0.14)); s.p(x, Fy, TW, 1, tone(c, 0.3)), s.p(x, Fy + H - 3, TW, 3, tone(c, -0.35)); if (z > 0.72) { s.disc(x + 18, Fy + 9, 6, 6, tone(c, -0.3)), s.disc(x + 18, Fy + 9, 5, 5, "#1c3a5a"), s.disc(x + 16, Fy + 7, 2, 2, "#5a9ac8"); for (let i = 0; i < 6; i += 1) s.dot(x + 18 + Math.cos(i) * 6, Fy + 9 + Math.sin(i) * 6, "#e8ecf4"); } else if (z < 0.24) { s.p(x + 9, Fy + 4, 18, 10, "#1c222e"); for (let i = 0; i < 4; i += 1) s.p(x + 9, Fy + 5 + i * 2, 18, 1, tone(c, 0.1)); } }
  else if (h.face === "pannelli") { s.p(x, Fy, TW, H, c), s.p(x, Fy, TW, 1, tone(c, 0.3)), s.p(x + 3, Fy + 3, TW - 6, H - 8, tone(c, -0.12)), s.p(x + 3, Fy + 3, TW - 6, 1, tone(c, -0.35)), s.p(x + 3, Fy + H - 6, TW - 6, 1, tone(c, 0.2)), s.p(x, Fy + H - 3, TW, 3, tone(c, -0.4)); if (z > 0.55) { s.box(x + 9, Fy + 3, 18, 12, "#d8a83a", 0.3), s.p(x + 11, Fy + 5, 14, 8, h.amb), s.p(x + 11, Fy + 9, 14, 4, tone(c, -0.2)), s.disc(x + 18, Fy + 8, 2, 2, "#f0e4c0"); } }
  else if (h.face === "tubi") { s.tiles(x, Fy, TW, H, c, { s: 7, t: 4, seed: cx }); s.p(x, Fy + 6, TW, 3, "#3a5ac0"); if (z > 0.6) s.box(x + 5, Fy + 3, 26, 11, "#f0ece0", 0.15), s.p(x + 7, Fy + 5, 22, 7, z > 0.8 ? "#d8604a" : "#4a9ac8"), s.disc(x + 14, Fy + 8, 2, 2, "#ffe8a0"), s.p(x + 19, Fy + 6, 8, 1, "#ffffff"), s.p(x + 19, Fy + 9, 6, 1, "#ffffff"); }
  else if (h.face === "vetro") { s.p(x, Fy, TW, H, "#3a5a64"), s.fade(x + 1, Fy + 1, TW - 2, H - 8, "#5a8aa0", "#a8d0c0", 4); for (let i = 0; i < TW; i += 12) s.p(x + i, Fy, 2, H, c); s.p(x, Fy, TW, 2, tone(c, 0.2)), s.p(x, Fy + H - 7, TW, 7, "#8a5a44"); for (let i = 0; i < 12; i += 1) { const u = x + 2 + Math.floor(grain(cx * 9 + i, cy, 4) * 31), k = 4 + Math.floor(grain(cx + i, cy, 7) * 9); s.line(u, Fy + H - 6, u + (i % 3) - 1, Fy + H - 6 - k, i % 2 ? "#3a8a44" : "#6ac05a"), i % 4 === 0 ? s.disc(u, Fy + H - 7 - k, 1, 1, ["#ff7a9a", "#ffd23d", "#ffffff"][i % 3]!) : undefined; } }
  else if (h.face === "faldoni" || h.face === "scaffali") { s.p(x, Fy, TW, H, tone(c, -0.45)); for (let r = 0; r < 2; r += 1) { let u = x + 2; while (u < x + TW - 4) { const w = h.face === "faldoni" ? 3 : 4 + Math.floor(grain(u, cy, 3) * 4), k = h.face === "faldoni" ? 7 : 4 + Math.floor(grain(u, cy, 6) * 4), g2 = h.face === "faldoni" ? ["#b8a07a", "#8a9aa8", "#a87a5a", "#c8b890"] : ["#e8706a", "#6ab0d8", "#ffd06a", "#8ad09a", "#c89ae0"]; const cc = g2[Math.floor(grain(u, cy + r, 9) * g2.length)]!; if (grain(u, r, 12) > 0.15) s.p(u, Fy + 8 + r * 10 - k, w - 1, k, cc), s.p(u, Fy + 8 + r * 10 - k, w - 1, 1, tone(cc, 0.3)), h.face === "faldoni" ? s.dot(u + 1, Fy + 5 + r * 10, "#3a3028") : undefined; u += w; } s.p(x, Fy + 8 + r * 10, TW, 2, c), s.p(x, Fy + 8 + r * 10, TW, 1, tone(c, 0.3)); } s.p(x, Fy, 1, H, tone(c, 0.1)); }
  else for (let i = 0; i < 16; i += 1) { const u = x + Math.floor(grain(cx * 7 + i, cy, 4) * 27), v = Fy + Math.floor((i / 16) * (H - 8)), w = 6 + Math.floor(grain(i, cx, 9) * 9), k = 5 + Math.floor(grain(i, cy, 2) * 5), cc = ["#a8603c", "#7a8494", "#c8b060", "#5a7a94", "#8a5044", "#dce0e4"][Math.floor(grain(cx + i, cy, 11) * 6)]!; s.box(u, v, Math.min(w, x + TW - u), Math.min(k, y + TH - v), cc, 0.28); if (i % 4 === 0) s.disc(u + 3, v + 3, 2, 2, "#1c2030"), s.dot(u + 3, v + 3, "#c8d0dc"); }
}
function thing(s: Pix, t: Tile, x: number, y: number, d: Dir, h: Theme, open: boolean) {
  if (t === "acqua") { for (let j = 1; j < TH - 1; j += 1) for (let i = 1; i < TW - 1; i += 1) { const q = Math.hypot((i - 18) / 18, (j - 14) / 14) + (smooth(x + i, y + j, 6, 3) - 0.5) * 0.4; if (q < 0.98) s.dot(x + i, y + j, q > 0.86 ? "#8ac8d8" : mix("#1e4a78", "#3a86ac", smooth(x + i * 2, y + j * 3, 7, 8))); } }
  if (t === "buco") { for (let j = 1; j < TH - 1; j += 1) for (let i = 1; i < TW - 1; i += 1) { const q = Math.hypot((i - 18) / 16, (j - 14) / 12) + (smooth(x + i, y + j, 4, 5) - 0.5) * 0.24; if (q < 1) s.dot(x + i, y + j, q > 0.86 ? tone(h.floor, 0.25) : j < 9 ? tone(h.floor, -0.55) : "#07080f"); } for (let i = 0; i < 4; i += 1) s.p(x + 3 + i * 8, y + TH - 3, 4, 2, i % 2 ? "#ffd23d" : "#1c2030"); }
  if (t === "scossa") { s.box(x + 4, y + 4, TW - 8, TH - 8, "#4a5064", 0.25); for (let i = 0; i < 4; i += 1) s.p(x + 7 + i * 6, y + 7, 3, TH - 14, "#c87a3a"), s.p(x + 7 + i * 6, y + 7, 1, TH - 14, "#f0b070"); for (const [i, j] of [[5, 5], [TW - 7, 5], [5, TH - 7], [TW - 7, TH - 7]] as const) s.p(x + i, y + j, 2, 2, "#ffd23d"); }
  if (t === "nastro") { const v = d % 2 === 0; s.p(x + (v ? 4 : 0), y + (v ? 0 : 3), v ? TW - 8 : TW, v ? TH : TH - 6, "#2a2e3c"); if (v) s.p(x + 2, y, 3, TH, "#8a92a4"), s.p(x + TW - 5, y, 3, TH, "#8a92a4"), s.p(x + 2, y, 1, TH, "#dce2ec"); else s.p(x, y + 2, TW, 3, "#8a92a4"), s.p(x, y + TH - 5, TW, 3, "#8a92a4"), s.p(x, y + 2, TW, 1, "#dce2ec"); }
  if (t === "porta") { if (open) return; s.p(x, y, TW, TH, "#22242e"), s.box(x + 1, y + 2, TW - 2, TH - 3, "#b0703a", 0.3); for (let i = 0; i < 5; i += 1) s.p(x + 4 + i * 6, y + 5, 4, TH - 9, tone("#b0703a", -0.22)), s.p(x + 4 + i * 6, y + 5, 1, TH - 9, "#e0a060"); s.g(x + TW / 2 - 2, y + 1, 4, 2, "#ff4a3a"); }
  if (t === "leva") { s.box(x + 9, y + 8, 18, 16, "#5a6274", 0.3), s.p(x + 11, y + 13, 14, 3, "#1c2030"), s.line(x + 18, y + 14, x + (open ? 26 : 10), y + 4, "#dce2ec", 2), s.disc(x + (open ? 26 : 10), y + 3, 2, 2, "#e85a4a"), s.g(x + 13, y + 19, 3, 2, open ? "#2a4a34" : "#ffb03a"), s.g(x + 20, y + 19, 3, 2, open ? "#5aff9a" : "#1c3a28"); }
  if (t === "presa") { s.box(x + 10, y + 7, 16, 14, "#e8e0d0", 0.2), s.p(x + 14, y + 11, 2, 4, "#2a2430"), s.p(x + 20, y + 11, 2, 4, "#2a2430"), s.g(x + 17, y + 17, 2, 2, "#5aff9a"); }
}
function base(v: MapView): Pix {
  const s = new Pix(MAP_W, MAP_H), h = THEME[v.place]; s.p(0, 0, MAP_W, MAP_H, "#0a0c16"); s.ambient(h.amb, h.k);
  const T = (x: number, y: number) => (x < 0 || y < 0 || x >= MW || y >= MH ? null : v.tiles[at(x, y)]);
  for (let y = 0; y < MH; y += 1) for (let x = 0; x < MW; x += 1) {
    const t = T(x, y), px = X(x), py = Y(y); if (!t) { for (let j = 0; j < TH; j += 1) for (let i = 0; i < TW; i += 1) { const q = smooth(px + i, py + j, 12, 2); s.dot(px + i, py + j, q > 0.62 ? "#12162a" : q < 0.36 ? "#0a0c16" : "#0e1120"); } continue; }
    if (t === "muro") { const u = T(x, y + 1); wall(s, h, px, py, x, y, Boolean(u && u !== "muro")); continue; }
    floor(s, h, px, py, x, y); thing(s, t, px, py, v.dirs[at(x, y)] ?? 0, h, v.open);
    if (T(x, y - 1) === "muro") s.shade(px, py, TW, 6, 0.62, 5); if (T(x - 1, y) === "muro") s.shade(px, py, 5, TH, 0.72, 4);
    if (grain(x * 3, y * 5, hash(v.place) % 50) > 0.8) s.lamp(px + 18, py + 10, 74, h.lamp, 0.62, 0.8);
  }
  const ex = X(v.start % MW), ey = Y(Math.floor(v.start / MW)); s.p(ex + 3, ey + 4, TW - 6, TH - 8, "#2a5a44"), s.p(ex + 5, ey + 6, TW - 10, TH - 12, "#3a7a5c"); for (let i = 0; i < 6; i += 1) s.p(ex + 9 + i, ey + 8 + i, 2, 1, "#c8ffe0"), s.p(ex + 9 + i, ey + 19 - i, 2, 1, "#c8ffe0"); s.p(ex + 16, ey + 13, 11, 2, "#c8ffe0"), s.lamp(ex + 18, ey + 14, 60, "#8affc0", 0.6);
  // il bordo del buio, a retino
  for (let y = 0; y < MH; y += 1) for (let x = 0; x < MW; x += 1) if (T(x, y)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (T(x + dx, y + dy) === null) { if (dx) for (let i = 0; i < 9; i += 1) for (let j = 0; j < TH; j += 1) if (bayer(i, j) < 0.95 - i * 0.11) s.dot(X(x) + (dx > 0 ? TW - 1 - i : i), Y(y) + j, "#0c0f1c"); if (dy) for (let j = 0; j < 8; j += 1) for (let i = 0; i < TW; i += 1) if (bayer(i, j) < 0.95 - j * 0.12) s.dot(X(x) + i, Y(y) + (dy > 0 ? TH - 1 - j : j), "#0c0f1c"); }
  s.develop(6); return s;
}

// ------------------------------------------------------------------ chi si muove
/** Il robot in piccolo, riconoscibile: testa, corpo e vernici sono i suoi. (x, y) sono i piedi. */
export function mini(s: Pix, v: Shape, x: number, y: number, d: Dir, step: number, t: number) {
  const b = v.body, H = b.testa ? coat(b.testa[1]) : "#aeb6c4", B = b.corpo?.[0] === "estintore" ? "#c83a34" : b.corpo ? coat(b.corpo[1]) : "#aeb6c4", L = b.gambe ? coat(b.gambe[1]) : "#5a6274", k = b.testa?.[0], a = Math.round(Math.sin(step) * 1.4), bob = Math.abs(a) ? 1 : 0;
  s.veil(x - 9, y - 1, 19, 3, "#000000", 0.45), s.veil(x - 7, y + 2, 15, 1, "#000000", 0.3);
  s.p(x - 5, y - 4 - Math.max(0, a), 4, 4, "#2a3044"), s.p(x + 2, y - 4 - Math.max(0, -a), 4, 4, "#2a3044"), s.p(x - 5, y - 1 - Math.max(0, a), 4, 1, L), s.p(x + 2, y - 1 - Math.max(0, -a), 4, 1, L);
  const y1 = y - 4 - bob; s.box(x - 7, y1 - 11, 15, 11, B, 0.3); if (d === 2) s.p(x - 4, y1 - 8, 9, 5, "#f0e4c8"), s.p(x - 2, y1 - 6, 5, 1, "#c8504a"); else if (d === 0) s.p(x - 4, y1 - 9, 9, 7, "#3a4258"), s.p(x - 3, y1 - 8, 3, 5, "#d8a83a"), s.p(x + 1, y1 - 8, 3, 5, "#d8a83a");
  s.p(x - 10, y1 - 9 + a, 3, 7, "#8a92a4"), s.p(x + 8, y1 - 9 - a, 3, 7, "#8a92a4"), s.p(x - 10, y1 - 3 + a, 3, 2, "#dce2ec"), s.p(x + 8, y1 - 3 - a, 3, 2, "#dce2ec");
  const hy = y1 - 12, dx = d === 1 ? 1 : d === 3 ? -1 : 0;
  if (k === "acquario") s.disc(x, hy - 5, 7, 6, "#5ab0d8"), s.p(x - 4, hy - 9, 3, 1, "#e8fcff"); else if (k === "casco") s.disc(x, hy - 5, 7, 6, H), s.p(x - 7, hy - 3, 15, 3, H), s.p(x - 1, hy - 11, 2, 4, "#f4f0e4"); else if (k === "lampada") for (let j = 0; j < 9; j += 1) s.p(x - 3 - j * 0.5, hy - 10 + j, 7 + j, 1, tone(H, 0.2 - j * 0.05)); else s.box(x - 7, hy - 10, 15, 10, H, 0.32);
  if (k === "televisore" || k === "centralina") s.line(x, hy - 10, x + 3, hy - 15, "#c8d0dc"), s.g(x + 3, hy - 16, 2, 2, "#ff5a4a"); if (k === "teiera") s.line(x + 8, hy - 4, x + 11, hy - 8, H, 2), s.p(x - 1, hy - 12, 3, 2, "#d8a83a"); if (k === "registratore") s.p(x - 5, hy - 13, 11, 2, "#1c2030"); if (k === "barattolo") s.p(x - 8, hy - 11, 17, 2, "#e8ecf4");
  if (d !== 0) { const sh = Math.sin(t / 1900) > 0.985; for (const e of d === 2 ? [-3, 3] : [dx * 1, dx * 5]) { s.p(x + e - 1, hy - 7, 3, 4, "#141a2c"); if (!sh) s.g(x + e - (dx < 0 ? 1 : 0), hy - 6, 2, 2, b.occhi?.[0] === "gatto" ? "#ffb03a" : b.occhi?.[0] === "spie" ? "#5aff9a" : "#e8f8ff"); } } else s.p(x - 3, hy - 6, 7, 1, tone(H, -0.35)), s.p(x - 3, hy - 4, 7, 1, tone(H, -0.35));
}
const GUARD: Record<PlaceId, [C, C]> = { cantina: ["#5a6a8a", "#2a3044"], condotti: ["#e88a3a", "#f4d03a"], discarica: ["#6a7a4a", "#4a3a2c"], fabbrica: ["#5a6a8a", "#2a3044"], museo: ["#2a3a6a", "#1c2444"], metro: ["#3a4a5a", "#1c222e"], serra: ["#4a9a5a", "#e0c880"], archivio: ["#8a6a4a", "#5a4a44"], nave: ["#24407a", "#f0ece0"], magazzini: ["#6a3a5a", "#2a1c30"] };
function guard(s: Pix, p: PlaceId, x: number, y: number, d: Dir, step: number, busy: boolean) {
  const [c, hat] = GUARD[p], a = Math.round(Math.sin(step) * 1.5), dx = d === 1 ? 1 : d === 3 ? -1 : 0;
  s.veil(x - 8, y - 1, 17, 3, "#000000", 0.45); s.p(x - 4, y - 8 - Math.max(0, a), 4, 8, "#2a2e40"), s.p(x + 1, y - 8 - Math.max(0, -a), 4, 8, "#2a2e40"), s.p(x - 5, y - 1 - Math.max(0, a), 5, 1, "#14161f"), s.p(x + 1, y - 1 - Math.max(0, -a), 5, 1, "#14161f");
  s.box(x - 6, y - 20, 13, 13, c, 0.28), s.p(x - 6, y - 9, 13, 2, "#1c1a20"), s.p(x, y - 9, 2, 2, "#d8a83a"), s.p(x - 9, y - 18 + a, 3, 9, tone(c, -0.15)), s.p(x + 7, y - 18 - a, 3, 9, tone(c, -0.25)); if (d === 2) s.p(x + 2, y - 18, 3, 2, "#ffd23d");
  s.p(x - 4, y - 28, 9, 8, "#e0b088"), s.p(x - 4, y - 22, 9, 2, "#c89068"), s.p(x - 5, y - 31, 11, 4, hat), s.p(x - 5, y - 31, 11, 1, tone(hat, 0.3)), s.p(x - 6 + dx * 2, y - 27, 13, 1, tone(hat, -0.3)); if (d === 0) s.p(x - 4, y - 27, 9, 5, "#5a4030"); else for (const e of dx ? [dx * 2 + 1] : [-2, 2]) s.p(x + e, y - 25, 1, 2, "#2a1c1c");
  const hx = x + (d === 3 ? -9 : 8), hy = y - 11 + a; s.p(hx, hy, 4, 3, "#ffd23d"), s.g(hx + (d === 3 ? -2 : 4), hy, 2, 3, "#fffbe0"); if (busy) s.p(x, y - 42, 3, 6, "#ffd23d"), s.p(x, y - 35, 3, 2, "#ffd23d");
}
function polisher(s: Pix, x: number, y: number, d: Dir, t: number) { s.veil(x - 13, y - 1, 27, 3, "#000000", 0.45); s.disc(x, y - 4, 13, 5, "#5a6274"), s.disc(x, y - 6, 13, 5, "#c8d0dc"), s.disc(x, y - 7, 10, 3, "#e85a4a"), s.p(x - 6, y - 9, 9, 1, "#ff9a8a"); const dx = [0, 9, 0, -9][d]!, dy = [-3, 0, 3, 0][d]!; s.g(x + dx - 1, y - 7 + dy, 3, 2, Math.floor(t / 200) % 2 ? "#ffd23d" : "#fff8d0"); for (let i = 0; i < 5; i += 1) { const a = t / 90 + i * 1.26; s.p(x + Math.cos(a) * 14, y - 3 + Math.sin(a) * 5, 2, 1, "#f4f0e4"); } }
function loot(s: Pix, k: LootKind, x: number, y: number, t: number, goal: boolean) {
  const b = Math.round(Math.sin(t / 400 + x) * 1.4), Y0 = y - 6 + b; s.veil(x - 6, y - 1, 13, 2, "#000000", 0.4);
  if (k === "pezzo") { for (let i = 0; i < 8; i += 1) { const a = i * 0.785 + t / 1600; s.p(x + Math.cos(a) * 7 - 1, Y0 - 4 + Math.sin(a) * 6 - 1, 3, 3, goal ? "#ffd23d" : "#aeb6c4"); } s.disc(x, Y0 - 4, 6, 5, goal ? "#e8a82a" : "#8a92a4"), s.disc(x, Y0 - 4, 4, 3, goal ? "#ffe88a" : "#c8d0dc"), s.disc(x, Y0 - 4, 2, 2, "#2a2e3c"); }
  else if (k === "cimelio") s.box(x - 6, Y0 - 7, 13, 9, "#a8603c", 0.3), s.p(x - 6, Y0 - 4, 13, 1, "#5a2c1c"), s.p(x - 1, Y0 - 5, 3, 3, "#ffd23d"); else if (k === "biglietto") s.p(x - 6, Y0 - 7, 13, 9, "#f4ecd4"), s.line(x - 6, Y0 - 7, x, Y0 - 3, "#a89a78"), s.line(x + 6, Y0 - 7, x, Y0 - 3, "#a89a78"), s.disc(x, Y0 - 2, 1, 1, "#c8463a");
  else { s.p(x - 5, Y0 - 9, 11, 11, "#f4ead0"), s.p(x - 4, Y0 - 8, 9, 7, "#8a6a4a"), s.disc(x, Y0 - 5, 2, 2, "#d8b88a"); }
  const q = (t / 700 + x) % 4; if (q < 1) s.g(x + 5, Y0 - 10, 1, 3, "#ffffff"), s.g(x + 4, Y0 - 9, 3, 1, "#ffffff");
}
let memo: { key: string; s: Pix } | null = null;
export function drawMap(g: G, v: MapView, t: number) {
  const key = `${v.place}|${v.tiles.map((x) => x?.[0] ?? "-").join("")}|${v.open}|${v.start}`; if (memo?.key !== key) memo = { key, s: base(v) }; const s = memo.s; s.begin();
  v.tiles.forEach((k, c) => { const x = X(c % MW), y = Y(Math.floor(c / MW));
    if (k === "acqua") for (let i = 0; i < 3; i += 1) { const q = (t / 60 + i * 13 + c * 7) % 30; s.veil(x + 4 + ((i * 11 + c) % 20), y + 6 + i * 7, 6 + Math.sin(q / 5) * 3, 1, "#d8f4ff", 0.45); }
    if (k === "scossa") { if (live(c, v.turn)) { for (let i = 0; i < 3; i += 1) { let px = x + 7, py = y + 8 + i * 5; for (let j = 0; j < 6; j += 1) { const nx = px + 4, ny = y + 8 + i * 5 + ((hash(`${Math.floor(t / 70)}${c}${i}${j}`) % 7) - 3); s.self = 255, s.line(px, py, nx, ny, j % 2 ? "#ffffff" : "#8ad8ff"), (s.self = 0), (px = nx), (py = ny); } } for (let i = 0; i < 40; i += 1) s.beam(x + (hash(`${i}${c}`) % 36), y + (hash(`a${i}${c}`) % 28), "#5ab0ff", 0.4); } else s.g(x + 17, y + 13, 2, 2, live(c, v.turn + 1) ? "#ffb03a" : "#2a4a34"); }
    if (k === "nastro") { const d = v.dirs[c] ?? 0, q = Math.floor(t / 90) % 12; for (let i = -1; i < 4; i += 1) { const u = i * 12 + q; for (let j = -4; j <= 4; j += 1) { const f = u - Math.abs(j); const [px, py] = d === 1 ? [f, 14 + j] : d === 3 ? [TW - 1 - f, 14 + j] : d === 2 ? [18 + j * 1.6, f] : [18 + j * 1.6, TH - 1 - f]; if (f >= 0 && f < (d % 2 ? TW : TH)) s.p(x + px, y + py, 2, 1, "#ffd23d"); } } } });
  // la torcia di chi è di ronda: si vede fin dove arriva
  const things: [number, () => void][] = [];
  for (const [i, f] of v.foes.entries()) { const x = X(f.x) + 18, y = Y(f.y) + 23; if (f.kind === "ronda") { const busy = f.busy > v.turn, dx = [0, 1, 0, -1][f.d]!, dy = [-1, 0, 1, 0][f.d]!; let far = v.spot; for (let k = 1; k <= v.spot; k += 1) { const c = v.tiles[at(Math.round(f.x) + dx * k, Math.round(f.y) + dy * k)]; if (!c || c === "muro" || (c === "porta" && !v.open)) { far = k - 0.5; break; } } if (!busy) for (let a = 4; a < far * (dx ? TW : TH); a += 1) for (let b = -a * 0.42; b <= a * 0.42; b += 1) { const px = x + dx * a + (dx ? 0 : b * 1.3), py = y - 8 + dy * a + (dx ? b * 0.8 : 0); if (bayer(Math.round(px), Math.round(py)) < 0.62 - (a / (far * 40)) * 0.3) s.beam(px, py, "#ffe08a", 0.26); } things.push([y, () => guard(s, v.place, x, y, f.d, (f.x + f.y) * 9 + i, busy)]); } else things.push([y, () => polisher(s, x, y, f.d, t)]); }
  for (const [i, l] of v.loot.entries()) if (!l.got) { const x = X(l.c % MW) + 18, y = Y(Math.floor(l.c / MW)) + 20; things.push([y - 1, () => loot(s, l.kind, x, y, t, i === 0 && l.kind === "pezzo")]); }
  const bx = X(v.x) + 18, by = Y(v.y) + 24, hop = v.ev.includes("salto") ? Math.sin(Math.min(1, v.step % 1) * Math.PI) * 14 : 0;
  things.push([by, () => mini(s, v.shape, bx + (v.ev.includes("scossa") ? (Math.floor(t / 40) % 2) * 2 - 1 : 0), by - hop, v.d, v.step * 6.28, t)]);
  for (const [, f] of things.sort((a, b) => a[0] - b[0])) f();
  if (v.ev.includes("muro") || v.ev.includes("urto")) for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + t / 300; s.g(bx + Math.cos(a) * 13, by - 32 + Math.sin(a) * 5, 2, 2, "#ffd23d"); }
  if (v.ev.includes("fischio")) for (let i = 0; i < 3; i += 1) { const q = (t / 260 + i) % 3; s.g(bx + 10 + q * 7, by - 30 - q * 5, 1, 6, "#8affc0"), s.g(bx + 8 + q * 7, by - 25 - q * 5, 3, 2, "#8affc0"); }
  if (v.ev.includes("sentito")) { s.self = 255; for (const q of [0, 1]) { const r = ((t / 12 + q * 60) % 120); s.ring(bx, by - 14, r, r * 0.78, "#5ac8ff"); } s.self = 0; }
  if (v.ev.includes("visto")) s.g(bx - 1, by - 46, 3, 7, "#ff5a4a"), s.g(bx - 1, by - 37, 3, 3, "#ff5a4a");
  s.flush(g);
}

// ------------------------------------------------------------------ la cartolina del posto
export const CA_W = 120;
export const CA_H = 76;
/** "posto|fatto" */
export function drawPlace(g: G, id: string) {
  const [p, done] = id.split("|") as [PlaceId, string], h = THEME[p], s = new Pix(CA_W, CA_H), n = hash(p) % 40; s.ambient(h.amb, h.k + 0.12);
  for (let x = 0; x < 4; x += 1) wall(s, h, x * TW - 8, -2, x + n, 1, true), wall(s, h, x * TW - 8, 20, x + n + 5, 3, true); s.p(0, 0, CA_W, 4, tone(h.wall, -0.6)); for (let y = 0; y < 2; y += 1) for (let x = 0; x < 4; x += 1) floor(s, h, x * TW - 8, 48 + y * TH, x, y); s.shade(0, 48, CA_W, 7, 0.6, 6);
  s.lamp(60, 34, 66, h.lamp, 1.1), s.lamp(12, 60, 50, h.lamp, 0.4);
  const B = (x: number, y: number, w: number, k: number, c: C) => s.box(x, y, w, k, c, 0.28);
  if (p === "cantina") { s.cyl(12, 34, 22, 26, "#8a5a34"), s.p(12, 40, 22, 2, "#c8a04a"), s.p(12, 53, 22, 2, "#c8a04a"); for (const d of [0, 24]) s.ring(80 + d, 56, 9, 9, "#1c2030"), s.ring(80 + d, 56, 8, 8, "#c8d0dc"); s.line(80, 56, 90, 42, "#c8463a", 2), s.line(90, 42, 104, 56, "#c8463a", 2), s.line(80, 56, 98, 44, "#c8463a", 1), s.p(86, 39, 8, 2, "#2a2024"), s.line(100, 40, 104, 36, "#c8d0dc", 2); }
  if (p === "condotti") { B(66, 18, 46, 34, "#9aa4b4"), s.p(70, 22, 38, 26, "#0c1018"); for (let i = 0; i < 6; i += 1) s.p(70, 23 + i * 4, 38, 2, "#6a7486"); s.disc(28, 34, 15, 15, "#5a6476"), s.disc(28, 34, 13, 13, "#141a26"); for (let i = 0; i < 4; i += 1) s.line(28, 34, 28 + Math.cos(i * 1.57 + 0.4) * 11, 34 + Math.sin(i * 1.57 + 0.4) * 11, "#aeb8c8", 3); s.disc(28, 34, 3, 3, "#e8ecf4"); }
  if (p === "discarica") { B(8, 24, 24, 34, "#e8ecf0"), s.p(8, 36, 24, 1, "#8a92a4"), s.p(27, 28, 2, 6, "#5a6274"), s.p(27, 40, 2, 9, "#5a6274"); s.p(66, 40, 44, 4, "#c8463a"); for (let i = 0; i < 22; i += 1) s.p(88 - i, 18 + i, i * 2, 1, Math.floor(i / 4) % 2 ? "#f4ecd8" : "#e85a4a"); s.p(87, 14, 2, 46, "#d8a83a"), s.p(70, 44, 2, 12, "#d8a83a"), s.p(104, 44, 2, 12, "#d8a83a"), B(64, 56, 48, 5, "#7a5a9a"), B(100, 47, 10, 6, "#f4f0e4"); }
  if (p === "fabbrica") { s.p(0, 50, CA_W, 8, "#2a2e3c"), s.p(0, 50, CA_W, 2, "#aeb6c4"); for (let i = 0; i < 9; i += 1) s.disc(6 + i * 14, 58, 3, 3, "#5a6274"); for (const [i, c] of (["#5a9ae0", "#ffd23d", "#6ac8a0", "#e88ab0"] as C[]).entries()) { const x = 14 + i * 28; B(x - 6, 36, 13, 9, c), B(x - 5, 28, 11, 8, tone(c, 0.2)), s.p(x - 2, 31, 2, 2, "#1c2030"), s.p(x + 2, 31, 2, 2, "#1c2030"), s.p(x - 5, 45, 4, 5, "#3a4054"), s.p(x + 2, 45, 4, 5, "#3a4054"); if (i === 3) s.p(x - 6, 27, 14, 10, tone(h.wall, -0.1)); } }
  if (p === "museo") { B(18, 20, 40, 40, "#8a6a3a"), s.p(21, 23, 34, 30, "#16283a"), s.veil(21, 23, 12, 30, "#c8e8ff", 0.2), B(33, 36, 11, 12, "#c8d0dc"), B(34, 28, 9, 8, "#e0e4ec"), s.g(36, 31, 2, 2, "#ffb03a"), s.g(40, 31, 2, 2, "#ffb03a"), s.p(28, 55, 20, 3, "#f0e4c0"); B(72, 40, 34, 14, "#2a3a34"), s.cyl(76, 28, 7, 12, "#1c2430"), B(94, 30, 12, 24, "#c8463a"), s.p(96, 32, 8, 7, "#ffe8a0"); for (let i = 0; i < 3; i += 1) s.disc(78 + i * 12, 57, 5, 5, "#c8463a"), s.disc(78 + i * 12, 57, 2, 2, "#d8a83a"); s.sag(10, 60, 66, 60, 6, "#a82a34"); }
  if (p === "metro") { s.p(0, 58, CA_W, 18, "#14161f"), s.p(0, 56, CA_W, 3, "#ffd23d"), s.p(0, 66, CA_W, 2, "#8a92a4"), s.p(0, 73, CA_W, 2, "#8a92a4"); B(26, 10, 70, 14, "#1c2030"), s.g(30, 15, 24, 3, "#ffb03a"), s.g(58, 15, 5, 3, "#ffb03a"), s.g(67, 15, 25, 3, "#5a3a14"); B(10, 40, 30, 4, "#a87850"), s.p(12, 44, 3, 12, "#5a6274"), s.p(35, 44, 3, 12, "#5a6274"); s.disc(94, 38, 8, 8, "#f4f0e4"), s.ring(94, 38, 8, 8, "#2a3044"), s.line(94, 38, 94, 33, "#1c2030"), s.line(94, 38, 98, 40, "#1c2030"); }
  if (p === "serra") { for (const [x, k] of [[16, 26], [60, 32], [102, 24]] as const) { s.cyl(x - 6, 52, 13, 10, "#c8643c"); for (let i = 0; i < 11; i += 1) { const a = -2.8 + i * 0.25; s.line(x, 52, x + Math.cos(a) * k * 0.7, 52 + Math.sin(a) * k, i % 2 ? "#3a8a44" : "#6ac05a", 2); } s.disc(x + 4, 52 - k * 0.7, 2, 2, "#ff7a9a"); } B(78, 50, 14, 11, "#5a9ac8"), s.line(92, 52, 100, 44, "#5a9ac8", 2); s.cyl(36, 38, 8, 22, "#4a9a54"), s.p(32, 44, 4, 8, "#4a9a54"), s.p(44, 41, 4, 7, "#4a9a54"), s.p(36, 36, 8, 2, "#aeb6c4"), s.g(39, 41, 2, 2, "#ff5a4a"); }
  if (p === "archivio") { for (let y = 56; y < CA_H; y += 1) for (let x = 0; x < CA_W; x += 1) s.dot(x, y, mix("#1e4a68", "#4a8aa8", smooth(x, y * 3, 8, 3))); for (const [x, y, c] of [[14, 54, "#c8b890"], [52, 58, "#a87a5a"], [88, 55, "#8a9aa8"]] as const) B(x, y, 18, 7, c), s.p(x + 4, y + 2, 9, 2, "#f4f0e4"); B(38, 22, 20, 38, "#6a7a6a"); for (let i = 0; i < 4; i += 1) s.p(40, 25 + i * 8, 16, 6, "#8a9a88"), s.p(46, 27 + i * 8, 4, 1, "#1c2430"); s.line(74, 26, 74, 60, "#a87850", 2), s.line(84, 26, 84, 60, "#a87850", 2); for (let i = 0; i < 6; i += 1) s.p(74, 29 + i * 5, 12, 2, "#c89a6a"); }
  if (p === "nave") { for (const x of [20, 96]) s.disc(x, 28, 11, 11, "#c8a04a"), s.disc(x, 28, 8, 8, "#1e4a78"), s.p(x - 7, 29, 15, 4, "#3a86ac"), s.line(x - 4, 24, x, 21, "#a8d8f0"); s.ring(58, 36, 15, 15, "#8a5a34"), s.ring(58, 36, 14, 14, "#c89a6a"), s.disc(58, 36, 3, 3, "#d8a83a"); for (let i = 0; i < 8; i += 1) s.line(58, 36, 58 + Math.cos(i * 0.785) * 19, 36 + Math.sin(i * 0.785) * 19, "#a87850", 1); s.p(56, 50, 5, 12, "#7a5230"); for (let i = 0; i < 3; i += 1) s.ring(96, 60 + i * 2, 11, 4, i % 2 ? "#e8d8b0" : "#c8b080"); }
  if (p === "magazzini") { for (let i = 0; i < 11; i += 1) B(66 + i * 5, 60 - i * 4, 20, 5, "#7a8494"); s.line(66, 50, 116, 10, "#1c2030", 3), B(10, 18, 34, 42, "#c8a04a"), s.p(13, 21, 13, 36, "#5a4a6a"), s.p(28, 21, 13, 36, "#5a4a6a"), s.g(18, 13, 4, 3, "#5aff9a"), s.g(32, 13, 4, 3, "#3a4a44"); s.disc(54, 52, 7, 7, "#c88a5a"), s.disc(54, 42, 5, 5, "#d89a6a"), s.disc(50, 37, 2, 2, "#c88a5a"), s.disc(58, 37, 2, 2, "#c88a5a"), s.p(52, 41, 1, 2, "#1c2030"), s.p(56, 41, 1, 2, "#1c2030"); }
  if (done === "1") for (let y = 0; y < CA_H; y += 1) for (let x = 0; x < CA_W; x += 1) s.veil(x, y, 1, 1, "#141a30", 0.55);
  s.develop(6), s.begin(), s.flush(g);
}
