// Le cose sul tavolo: ognuna poggia sul punto (x, y), a metà della sua base. Quelle pericolose e le loro gemelle innocue hanno
// la stessa forma, e si distinguono solo da vicino: una riga di segni, un cuore, un codice a barre.
import { sculpt } from "./blob.ts";
import { grain, mix, tone, type C, type Pix } from "./pix.ts";
import type { ItemId } from "../../shared/photo.ts";

/** Un foglio steso sul piano, visto di sbieco: f dà il colore di ogni punto (o niente). */
export function sheet(s: Pix, cx: number, cy: number, w: number, h: number, sk: number, f: (i: number, j: number) => C | null, thick = 1) {
  s.drop(cx + 2, cy - h / 2 + 2, w / 2 + 5, h / 2 + 4, 0.62);
  const at = (j: number) => Math.round(cx - w / 2 + (h / 2 - j) * sk);
  for (let t = 0; t < thick; t += 1) s.p(at(h - 1), cy + t, w, 1, tone(f(w >> 1, h - 1) ?? "#888888", -0.45));
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const c = f(i, j); if (c !== null) s.dot(at(j) + i, cy - h + j, c); }
}
/** Un'ellisse punto per punto: u e v vanno da -1 a 1. */
export function oval(s: Pix, cx: number, cy: number, rx: number, ry: number, f: (u: number, v: number, x: number, y: number) => C | null) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
      const u = (x - cx) / rx;
      const v = (y - cy) / ry;
      if (u * u + v * v > 1) continue;
      const c = f(u, v, x, y);
      if (c !== null) s.dot(x, y, c);
    }
}
/** Un piatto: il bordo in luce, la conca, la riga colorata. */
export function plate(s: Pix, cx: number, cy: number, rx: number, ry: number, c: C = "#eef0f2", band: C | null = null) {
  s.drop(cx + 3, cy + ry * 0.55, rx + 6, ry * 0.9, 0.5);
  oval(s, cx, cy + 3, rx, ry, () => tone(c, -0.42));
  oval(s, cx, cy, rx, ry, (u, v) => { const r = Math.hypot(u, v); return r > 0.96 ? tone(c, v < 0 ? -0.06 : 0.28) : band !== null && r > 0.84 && r < 0.9 ? band : r > 0.72 ? tone(c, -(u + v) * 0.05) : r > 0.68 ? tone(c, u + v < 0 ? -0.2 : 0.14) : tone(c, -0.06 + (u + v) * 0.05); });
}
/** Una scodella: fuori la pancia, dentro quello che c'è. */
export function bowl(s: Pix, cx: number, cy: number, rx: number, h: number, c: C, inside: (u: number, v: number, x: number, y: number) => C | null, deco?: C) {
  const ry = rx * 0.4;
  s.drop(cx + 4, cy + 1, rx + 5, ry * 0.8, 0.45);
  for (let j = 0; j < h; j += 1) {
    const k = j / h;
    const w = rx * (0.46 + 0.54 * Math.sqrt(1 - k * k * 0.98));
    for (let x = -Math.round(w); x <= w; x += 1) {
      const u = x / w;
      const y = cy - h + j + Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * ry * (1 - k * 0.55));
      s.p(cx + x, y, 1, 2, tone(deco !== undefined && k > 0.2 && k < 0.34 ? deco : c, (u < -0.35 ? 0.1 - (-0.35 - u) * 0.5 : 0.1 - (u + 0.35) * 0.42) - k * 0.14));
    }
  }
  s.p(cx - Math.round(rx * 0.42), cy + Math.round(ry * 0.45), Math.round(rx * 0.84), 2, tone(c, -0.45));
  oval(s, cx, cy - h, rx, ry, (u, v) => (Math.hypot(u, v) > 0.92 ? tone(c, v < 0 ? 0.02 : 0.32) : tone(c, -0.2 + v * 0.1)));
  oval(s, cx, cy - h + 1, rx * 0.88, ry * 0.82, inside);
}
const line = (i: number, j: number, rows: [number, number, number][]) => rows.some(([y, a, b]) => j === y && i >= a && i < b);
const PAPER = "#f2efe4";

type Draw = (s: Pix, x: number, y: number, z: number) => void;
const note = (own: (i: number, j: number) => C | null): Draw => (s, x, y) => sheet(s, x, y, 24, 17, 0.35, (i, j) => (i > 19 && j > 12 ? (i - 19 + (j - 12) > 5 ? null : "#fff6b0") : own(i, j) ?? (j < 3 ? "#eec83c" : (i + j) % 11 === 0 ? "#f6da5c" : "#fbe26a")));
const card = (c: C, own: (i: number, j: number) => C | null): Draw => (s, x, y) => sheet(s, x, y, 28, 17, 0.3, (i, j) => ((i === 0 || i === 27) && (j === 0 || j === 16) ? null : own(i, j) ?? tone(c, j === 0 ? 0.3 : i + j * 1.4 > 26 ? 0.06 : -0.04)), 1);
const badge = (own: (i: number, j: number) => C | null, cord: C): Draw => (s, x, y) => {
  for (let a = 0; a < 40; a += 1) { const k = (a / 40) * 6.28; const px = x - 4 + Math.cos(k) * 17 + Math.sin(k * 2) * 3; const py = y - 20 + Math.sin(k) * 7; s.p(px, py, 2, 1, a % 5 ? cord : tone(cord, 0.35)), s.p(px + 1, py + 1, 1, 1, tone(cord, -0.5)); }
  sheet(s, x + 2, y, 26, 18, 0.2, (i, j) => (j === 0 && i > 10 && i < 16 ? "#3a4048" : j === 1 && i > 11 && i < 15 ? "#c8ced8" : own(i, j) ?? (j < 5 ? cord : "#f4f5f6")));
};
const FOLD = (i: number, j: number) => { const a = Math.abs(i - 14) * 0.72; return Math.abs(j - (11 - a * 1.06)) < 0.8 && j < 12; };

export const THINGS: Record<ItemId, Draw> = {
  pass: note((i, j) => (j === 7 || j === 9 ? (i > 3 && i < 18 && grain(i, j, 5) > 0.32 ? "#3a3450" : null) : j === 8 && i > 3 && i < 18 && i % 2 ? "#3a3450" : line(i, j, [[13, 6, 17], [12, 14, 16], [14, 14, 16]]) ? "#c8402c" : null)),
  lista: note((i, j) => (line(i, j, [[5, 4, 10], [8, 4, 13], [11, 4, 10], [13, 4, 11], [15, 5, 11]]) ? (j > 12 ? "#c8402c" : grain(i, j, 2) > 0.2 ? "#3a3450" : null) : null)),
  tess: badge((i, j) => (i > 2 && i < 9 && j > 6 && j < 16 ? (j < 11 && i > 3 && i < 8 ? "#e0b090" : j < 8 ? "#4a3428" : "#4a6a9a") : i > 11 && i < 23 && (j === 7 || j === 9) ? "#3a4252" : i > 10 && i < 24 && j > 11 && j < 16 ? ([0, 1, 3, 4, 6, 9, 10, 12].includes(i - 11) ? "#16181e" : "#ffffff") : null), "#2f6ec4"),
  fiera: badge((i, j) => (Math.abs(i - 13) + Math.abs(j - 11) < 5 ? (Math.abs(i - 13) + Math.abs(j - 11) < 3 ? "#ffd23d" : "#f08a2c") : (i + j) % 6 === 0 ? "#f8b8d0" : j > 15 ? "#c23a78" : null), "#c23a78"),
  imbarco: (s, x, y) => sheet(s, x, y, 34, 14, 0.4, (i, j) => (j < 3 ? "#2a62b8" : i === 23 ? (j % 2 ? null : "#c8d0dc") : i > 25 && i < 32 && j > 4 && j < 12 ? ((i * 3) % 4 < 2 ? "#14161c" : "#ffffff") : line(i, j, [[5, 2, 8], [5, 14, 20], [9, 2, 13], [11, 2, 9]]) ? "#2a3448" : (j === 5 && i > 9 && i < 13) || (i === 11 && j > 3 && j < 7) ? "#e0582c" : "#f4f6fa")),
  bus: (s, x, y) => sheet(s, x, y, 34, 14, 0.4, (i, j) => (j < 3 ? "#2a8a5a" : i === 23 ? (j % 2 ? null : "#c8d0dc") : Math.abs(Math.hypot((i - 28) * 0.8, j - 8) - 3.4) < 0.7 ? "#7a3a9a" : line(i, j, [[5, 2, 11], [8, 2, 16], [11, 2, 9]]) ? "#3a4a42" : "#f2f4e8")),
  carta: card("#26324e", (i, j) => (i > 3 && i < 8 && j > 4 && j < 9 ? ((i + j) % 2 ? "#e8c050" : "#b88a2c") : j === 11 && i > 2 && i < 25 && (i - 3) % 6 < 4 ? "#dfe6f0" : line(i, j, [[14, 3, 13]]) ? "#9aa8c4" : Math.hypot(i - 21, (j - 5) * 1.1) < 2.6 ? "#e0483c" : Math.hypot(i - 24, (j - 5) * 1.1) < 2.6 ? "#f0a83c" : null)),
  punti: card("#7a4a2c", (i, j) => { const u = (i - 3) % 5; const v = (j - 5) % 6; const n = Math.floor((i - 3) / 5) + Math.floor((j - 5) / 6) * 5; return i > 2 && i < 28 && j > 4 && j < 16 && u < 3 && v < 3 ? (n === 9 ? (u === 1 && v === 1 ? "#7a4a2c" : "#e8d4b4") : "#e84a3c") : j === 2 && i > 3 && i < 18 ? "#f0dcb8" : null; }),
  busta: (s, x, y) => sheet(s, x, y, 30, 20, 0.35, (i, j) => (i > 23 && i < 29 && j > 1 && j < 7 ? ((i + j) % 2 ? "#c8443c" : "#e88a5c") : line(i, j, [[9, 9, 22], [11, 9, 19], [13, 9, 24], [17, 4, 17]]) ? (j === 17 ? "#b83a2c" : "#2c3a58") : i === 0 || j === 0 || i === 29 || j === 19 ? "#d8d0b8" : "#f4eeda")),
  lettera: (s, x, y) => sheet(s, x, y, 30, 20, 0.35, (i, j) => { const a = Math.abs(i - 15); return a < 5 && j > 7 && j < 15 && (j < 10 ? Math.abs(a - 2) < 2.2 : a < 15 - j) ? (j < 10 && a > 2 ? "#ff7a88" : "#d8344c") : FOLD(i, j) ? "#cfc4a4" : line(i, j, [[17, 9, 21]]) ? "#2c3a58" : i === 0 || j === 0 || i === 29 || j === 19 ? "#d8d0b8" : "#f4eeda"; }),
  turni: (s, x, y) => sheet(s, x, y, 30, 21, 0.3, (i, j) => (j < 4 ? "#30405e" : i % 4 === 0 || j % 4 === 0 ? "#a8b0bc" : i < 4 ? "#5a6478" : grain(i >> 2, j >> 2, 3) > 0.6 ? ["#e0704c", "#4c9ad0", "#e8b83c"][Math.floor(grain(i >> 2, j >> 2, 8) * 3)]! : "#f6f7f8")),
  partite: (s, x, y) => sheet(s, x, y, 30, 21, 0.3, (i, j) => (Math.abs(Math.hypot(i - 18, (j - 12) * 1.2) - 5) < 0.8 ? "#d8302c" : j < 4 ? "#3a7a44" : i % 4 === 0 || j % 4 === 0 ? "#a8b0bc" : j % 4 === 2 && i % 4 !== 1 && i > 3 ? "#7a848e" : "#f6f7f8")),
  atto: (s, x, y) => { sheet(s, x + 3, y - 2, 28, 21, 0.3, () => "#dcdfe4"); sheet(s, x, y, 28, 22, 0.3, (i, j) => (j > 2 && j < 7 && i > 14 && i < 26 ? (j === 3 || j === 6 || i === 15 || i === 25 || i % 2 ? "#d0302c" : PAPER) : j > 8 && j % 2 === 0 && i > 2 && i < 25 && !(i > 15 && i < 18) ? (i > 17 ? "#30384a" : "#7a8494") : line(i, j, [[3, 3, 11], [5, 3, 9]]) ? "#30384a" : "#f8f8f4")); },
  ricetta: (s, x, y) => { sheet(s, x + 3, y - 2, 28, 21, 0.3, () => "#dfd9c8"); sheet(s, x, y, 28, 22, 0.3, (i, j) => { const r = Math.hypot(i - 19, (j - 14) * 1.2) + (grain(i, j, 4) - 0.5) * 1.6; return r < 5 ? (r > 3.8 ? "#b84a20" : "#e07a3c") : j > 7 && j % 2 === 0 && i > 2 && i < (j % 4 ? 23 : 18) ? "#8a7a68" : line(i, j, [[3, 6, 21]]) ? "#a83a2c" : line(i, j, [[5, 9, 18]]) ? "#c8b48c" : PAPER; }); },
  tazza: (s, x, y, z) => {
    const c = ["#d85a4a", "#3f8ac4", "#e8e2d0", "#4a9a6c", "#e0a83c"][z % 5]!;
    s.drop(x + 5, y + 1, 17, 7, 0.45);
    for (let a = 0; a < 60; a += 1) if (grain(a, 1, z) > 0.3) { const k = (a / 60) * 6.283; s.veil(x - 17 + Math.cos(k) * 9, y + 1 + Math.sin(k) * 4, 1, 1, "#5a3018", 0.5); }
    s.ring(x + 11, y - 9, 5, 5, tone(c, -0.12)), s.ring(x + 11, y - 9, 4, 4, tone(c, -0.35)), s.p(x + 8, y - 13, 1, 10, tone(c, -0.3));
    for (let i = -9; i <= 9; i += 1) { const d = Math.round(Math.sqrt(1 - (i / 9.6) ** 2) * 4); s.p(x + i, y - 17, 1, 14 + d, tone(c, i < -5 ? (i + 9) * 0.06 - 0.1 : 0.16 - (i + 5) * 0.045)); }
    s.p(x - 6, y - 11, 11, 2, tone(c, 0.42));
    oval(s, x, y - 17, 9, 4, (u, v) => (Math.hypot(u, v) > 0.82 ? tone(c, v < 0 ? 0.1 : 0.4) : v < -0.4 ? tone("#4a2814", -0.2) : u < -0.2 && v < 0.2 ? "#8a5230" : "#5a3218"));
  },
  penna: (s, x, y, z) => { const c = ["#2458b8", "#c0302c", "#1c1e24"][z % 3]!; for (let i = 0; i < 30; i += 1) { const py = y - 2 - i * 0.34; s.p(x - 15 + i, py + 2, 1, 1, tone("#3a2a20", 0)), s.p(x - 15 + i, py - 1, 1, 1, tone(i < 4 ? "#d8c08c" : i < 20 ? "#f0f2f6" : c, 0.25)), s.p(x - 15 + i, py, 1, 2, i < 3 ? "#3a3a40" : i < 6 ? "#d8c08c" : i < 20 ? "#dce2ea" : c); } s.p(x + 9, y - 12, 7, 1, tone(c, 0.4)); },
  occhiali: (s, x, y, z) => {
    const c = z % 2 ? "#2a2426" : "#8a3a24";
    s.drop(x, y - 2, 19, 6, 0.6);
    for (const d of [-9, 9]) oval(s, x + d, y - 5, 8, 5, (u, v) => { const r = Math.hypot(u, v); return r > 0.78 ? tone(c, u + v < -0.5 ? 0.35 : 0) : u + v < -0.35 && u + v > -0.7 ? "#f0f8ff" : null; });
    s.p(x - 2, y - 7, 4, 2, c), s.line(x - 16, y - 7, x - 11, y - 17, c, 2), s.line(x + 16, y - 7, x + 13, y - 17, c, 2), s.p(x - 15, y - 12, 3, 3, "#e8e4d8");
  },
  chiavi: (s, x, y) => {
    s.drop(x + 1, y - 5, 21, 9, 0.55);
    for (const r of [6, 5]) s.ring(x - 1, y - 15, r, r - 1, r === 6 ? "#e8ecf2" : "#7a828e");
    // ogni chiave: la testa forata, il gambo, i denti
    for (const [ax, ay, bx, by, c] of [[-5, -13, -18, -1, "#e0b84c"], [-1, -10, -3, 3, "#c8d0dc"]] as const) {
      const n = 13;
      for (let i = 0; i <= n; i += 1) { const [px, py] = [x + ax + ((bx - ax) * i) / n, y + ay + ((by - ay) * i) / n]; s.p(px + 1, py + 1, 2, 2, tone(c, -0.5)), s.p(px, py, 2, 2, tone(c, 0.1)); if (i > n - 6 && i % 2) s.p(px + 2, py, 2, 1, tone(c, -0.1)); }
      oval(s, x + ax, y + ay, 5, 4, (u, v) => (Math.hypot(u, v) < 0.34 ? "#22242c" : tone(c, u + v < -0.4 ? 0.45 : u + v > 0.7 ? -0.3 : 0.08)));
    }
    sculpt(s, [{ x: x + 11, y: y - 9, rx: 8, ry: 4.6, a: 0.45, c: (px, py) => ((px + py) % 4 === 0 ? "#3a88b8" : "#6ab8e0") }, { x: x + 19, y: y - 4, rx: 3.4, ry: 4.4, a: 0.9, c: "#3a88b8" }], { line: 0.45 }), s.p(x + 6, y - 13, 2, 2, "#ffffff"), s.dot(x + 7, y - 12, "#101418");
  },
  quaderno: (s, x, y, z) => { const c = ["#2c6a5a", "#8a2f3c", "#33508a"][z % 3]!; sheet(s, x, y, 30, 21, 0.3, (i, j) => (i < 2 ? "#dfe3ea" : i > 26 && i < 29 ? tone(c, -0.4) : i > 8 && i < 22 && j > 6 && j < 13 ? (j === 9 && i > 10 && i < 19 ? "#2a3040" : "#f0ead8") : tone(c, j === 0 ? 0.25 : grain(i, j, 3) * 0.08)), 3); for (let j = 0; j < 9; j += 1) s.p(x - 15 - j * 0.6 + 3, y - 3 - j * 2.2, 3, 1, "#d8dee8"); },
  candela: (s, x, y) => {
    s.drop(x + 2, y, 13, 5, 0.5), oval(s, x, y - 1, 11, 4.4, (u, v) => (Math.hypot(u, v) > 0.8 ? "#e8c878" : "#a8803c"));
    s.cyl(x - 5, y - 20, 11, 19, "#f0e4cc", 0.3), s.p(x - 6, y - 15, 2, 9, "#f8f0dc"), s.p(x + 4, y - 18, 2, 6, "#d8c8a4"), oval(s, x, y - 20, 5, 2, (_u, v) => (v < 0 ? "#fff4d0" : "#f8e0a0")), s.p(x, y - 24, 1, 4, "#2a2020");
    s.g(x - 1, y - 30, 3, 6, "#ffb83c"), s.g(x, y - 33, 1, 4, "#ffe08a"), s.g(x, y - 28, 1, 3, "#ffffff"), s.g(x - 1, y - 25, 3, 1, "#e0603c");
    s.lamp(x, y - 28, 46, "#ffb860", 0.5);
  },
  mela: (s, x, y, z) => { const c = z % 2 ? "#cc2f2c" : "#7ab03c"; s.drop(x + 3, y, 14, 6, 0.45); sculpt(s, [{ x: x - 4, y: y - 9, rx: 8.5, ry: 9.5, c: (px, py) => (grain(px, py >> 1, 4) > 0.8 ? tone(c, 0.2) : c) }, { x: x + 4, y: y - 9, rx: 8.5, ry: 9.5, c }], { soft: 3 }); sculpt(s, [{ x: x + 10, y: y - 11, rx: 5, ry: 6, z: 9, d: 2, c: "#f4e8c0" }], { line: 0.3 }), s.line(x, y - 18, x + 3, y - 23, "#5a3a20", 2), s.p(x + 4, y - 23, 6, 3, "#5a9a3c"), s.p(x + 5, y - 24, 4, 1, "#8ac85c"), s.p(x - 8, y - 14, 3, 3, tone(c, 0.5)); },
  dadi: (s, x, y) => { for (const [dx, dy, c, n] of [[-8, 0, "#f0ece0", 6], [7, -4, "#c8302c", 1]] as const) { const [X, Y] = [x + dx, y + dy]; const k = c === "#f0ece0" ? "#20222a" : "#ffffff"; s.drop(X + 3, Y, 11, 5, 0.5), s.box(X - 6, Y - 10, 12, 10, c), s.p(X - 5, Y - 13, 12, 3, tone(c, 0.25)), s.p(X + 6, Y - 12, 2, 10, tone(c, -0.3)); if (n === 6) for (const a of [-4, 2]) for (const b of [-9, -6, -3]) s.p(X + a, Y + b, 2, 2, k); else s.p(X - 1, Y - 6, 3, 3, k); s.p(X, Y - 12, 2, 1, k); } },
  sveglia: (s, x, y) => {
    s.drop(x + 3, y, 16, 6, 0.45);
    for (const d of [-7, 6]) s.line(x + d, y - 4, x + d * 1.3, y, "#8a6a2c", 2);
    for (const d of [-7, 7]) sculpt(s, [{ x: x + d, y: y - 24, rx: 5.5, ry: 4, a: d * 0.05, c: "#e0b84c" }]); s.p(x, y - 28, 2, 5, "#a88434"), s.p(x - 3, y - 29, 7, 2, "#c89c40");
    s.disc(x, y - 12, 12, 12, "#c83a34"), s.disc(x - 1, y - 13, 11, 11, "#e45a4a"), s.disc(x, y - 12, 9, 9, "#f6f2e6"), s.ring(x, y - 12, 9, 9, "#8a2620");
    for (let a = 0; a < 12; a += 1) s.dot(x + Math.cos(a * 0.5236) * 7.4, y - 12 + Math.sin(a * 0.5236) * 7.4, "#30343e");
    s.line(x, y - 12, x + 4, y - 15, "#20242e", 1), s.line(x, y - 12, x - 2, y - 18, "#20242e", 1), s.dot(x, y - 12, "#c83a34");
  },
  cuffie: (s, x, y) => { s.drop(x + 2, y - 2, 20, 8, 0.55); for (let a = 0; a <= 30; a += 1) { const k = Math.PI * (1 + a / 30); s.p(x + Math.cos(k) * 14, y - 8 + Math.sin(k) * 15, 3, 3, a < 12 ? "#5a6070" : "#2c303a"); } for (const d of [-13, 13]) sculpt(s, [{ x: x + d, y: y - 7, rx: 5, ry: 7.5, c: "#24272e" }, { x: x + d * 0.72, y: y - 7, rx: 3.6, ry: 6.5, z: -2, c: "#8a4038" }]); s.sag(x + 13, y - 1, x + 26, y - 6, 4, "#1c1e24"); },
  floppy: (s, x, y, z) => { const c = ["#20242e", "#2a4a9a", "#a03030"][z % 3]!; sheet(s, x, y, 25, 20, 0.3, (i, j) => (i > 23 && j < 2 ? null : j < 7 && i > 5 && i < 18 ? (i > 13 && i < 16 && j > 0 && j < 6 ? "#1a1c22" : tone("#b8c0cc", i < 8 ? 0.3 : 0)) : j > 9 && i > 2 && i < 22 ? (j === 10 ? "#d84a3c" : j % 3 === 1 && i > 4 && i < 17 ? "#3a4258" : "#f4f2ea") : tone(c, j === 0 ? 0.3 : 0.04)), 2); },
  cassetta: (s, x, y, z) => { const c = ["#2c3040", "#e8e4d8", "#b8c4d0"][z % 3]!; sheet(s, x, y, 32, 20, 0.28, (i, j) => { const r = Math.min(Math.hypot(i - 10, (j - 11) * 1.3), Math.hypot(i - 21, (j - 11) * 1.3)); return j > 16 && i > 6 && i < 25 ? tone(c, -0.25) : j > 7 && j < 15 && i > 5 && i < 26 ? (r < 3 ? (r < 1.4 ? "#1a1c22" : "#f0f2f4") : i > 12 && i < 19 ? "#3a2418" : "#14161c") : j > 1 && j < 16 && i > 2 && i < 29 ? (j < 6 ? (j === 4 && i > 5 && i < 22 ? "#2a3a78" : "#f8f4e4") : j === 6 ? "#e8743c" : "#e0a83c") : tone(c, j === 0 ? 0.25 : 0); }, 3); },
  monete: (s, x, y) => { for (const [dx, dy, r, c] of [[-9, -4, 6, "#c87a44"], [3, -8, 6, "#d8dce4"], [9, 0, 7, "#e0b84c"], [-3, 1, 5, "#c0c6d0"]] as const) { s.drop(x + dx + 2, y + dy + 1, r + 2, 4, 0.6), oval(s, x + dx, y + dy + 1, r, r * 0.5, () => tone(c, -0.5)), oval(s, x + dx, y + dy, r, r * 0.5, (u, v) => { const k = Math.hypot(u, v); return k > 0.8 ? tone(c, u + v < 0 ? 0.45 : 0) : k < 0.4 ? tone(c, -0.22) : c; }); } },
  forbici: (s, x, y, z) => { const c = z % 2 ? "#e0622c" : "#2c62b8"; s.drop(x, y - 5, 17, 6, 0.62); s.line(x - 2, y - 8, x + 16, y - 16, "#8a929e", 2), s.line(x - 2, y - 9, x + 16, y - 17, "#e8eef4", 1), s.line(x - 3, y - 10, x + 17, y - 8, "#a8b0bc", 2), s.line(x - 3, y - 11, x + 17, y - 9, "#f4f8fc", 1); for (const [dx, dy] of [[-10, -4], [-11, -14]] as const) s.ring(x + dx, y + dy, 6, 4, c), s.ring(x + dx, y + dy, 5, 3, tone(c, -0.25)), s.ring(x + dx, y + dy - 1, 6, 4, tone(c, 0.25)); s.disc(x + 1, y - 10, 1, 1, "#3a4048"); },
  gru: (s, x, y, z) => {
    const c = ["#e86a8a", "#5ab0e0", "#f0ece0", "#8ac85c"][z % 4]!;
    const tri = (a: number[], q: C) => { const [x0, y0, x1, y1, x2, y2] = a as [number, number, number, number, number, number]; const ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); for (let Y = Math.min(y0, y1, y2); Y <= Math.max(y0, y1, y2); Y += 1) for (let X = Math.min(x0, x1, x2); X <= Math.max(x0, x1, x2); X += 1) { const u = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / ar; const v = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / ar; if (u >= 0 && v >= 0 && u + v <= 1) s.dot(x + X, y + Y, q); } };
    s.drop(x + 2, y, 14, 5, 0.55), tri([-3, -8, -20, -17, -6, -2], tone(c, -0.25)), tri([2, -8, 17, -20, 6, -2], tone(c, -0.12)), tri([-8, -8, -6, -28, 4, -6], tone(c, 0.3)), tri([-4, -8, 9, -29, 7, -6], tone(c, 0.08)), tri([-8, -8, 8, -8, 0, 0], tone(c, -0.3)), tri([-20, -17, -24, -13, -17, -15], tone(c, 0.2));
  },
  cacciavite: (s, x, y, z) => { const c = z % 2 ? "#d8a02c" : "#c03028"; s.drop(x, y - 3, 18, 5, 0.6); for (let i = 0; i < 34; i += 1) { const py = y - 3 - i * 0.28; if (i < 14) for (let k = -2; k < 4; k += 1) s.dot(x - 17 + i, py + k, tone(c, k < 0 ? 0.35 : k > 2 ? -0.4 : (i % 3 === 0 ? -0.2 : 0))); else s.p(x - 17 + i, py, 1, 2, i > 30 ? "#6a727e" : "#c8d0dc"), s.p(x - 17 + i, py, 1, 1, "#f0f4f8"); } },
  calcolatrice: (s, x, y) => sheet(s, x, y, 22, 26, 0.22, (i, j) => (j > 1 && j < 8 && i > 1 && i < 20 ? (i === 2 || j === 2 ? "#4a5a48" : (i > 9 && i % 3 && j > 3 && j < 7) ? "#1c2a1c" : "#a8c49a") : j > 9 && (j - 10) % 4 < 3 && (i - 2) % 5 < 4 && i > 1 && i < 21 ? (i > 16 ? "#e8803c" : (j - 10) % 4 === 0 ? "#e8ebf0" : "#c0c6d0") : "#3c4250"), 3),
  cornice: (s, x, y) => { s.drop(x + 5, y - 1, 19, 6, 0.5), s.box(x - 14, y - 32, 28, 32, "#8a5a30", 0.35), s.p(x - 12, y - 30, 24, 28, "#5a3818"), s.p(x - 11, y - 29, 22, 26, "#f4efe2"); for (let j = 0; j < 20; j += 1) s.p(x - 8, y - 26 + j, 16, 1, j < 11 ? mix("#ffb060", "#ffe0a0", j / 11) : mix("#4a90b8", "#2a5a88", (j - 11) / 9)); s.p(x + 1, y - 18, 5, 2, "#fff4c0"); for (const d of [-4, 0]) s.p(x + d, y - 17, 3, 8, "#2a1c28"), s.p(x + d, y - 19, 2, 2, "#2a1c28"); s.p(x - 10, y - 28, 6, 1, "#ffffff"); },
  fiore: (s, x, y, z) => {
    const c = ["#f0c83c", "#e85a7a", "#f4f4f8", "#c86ae0"][z % 4]!;
    s.drop(x + 3, y, 12, 5, 0.5);
    for (let i = -6; i <= 6; i += 1) { const u = i / 6; s.p(x + i, y - 16, 1, 16 + Math.round(Math.sqrt(1 - u * u) * 2), tone("#4a9a78", i < -3 ? 0.3 : i > 2 ? -0.35 : i === -1 ? 0.45 : 0)); } s.cyl(x - 3, y - 23, 6, 8, "#4a9a78", 0.4), s.p(x - 4, y - 24, 8, 2, "#8ad0b0");
    s.line(x, y - 24, x + 2, y - 36, "#4a8a3c", 1), s.p(x + 2, y - 31, 6, 2, "#5aa84c"), s.p(x + 3, y - 32, 4, 1, "#8ad068");
    for (let a = 0; a < 7; a += 1) sculpt(s, [{ x: x + 2 + Math.cos(a * 0.9) * 6, y: y - 40 + Math.sin(a * 0.9) * 5, rx: 4.2, ry: 3, a: a * 0.9, c }], { line: 0.35 }); s.disc(x + 2, y - 40, 3, 2, "#c87a20"), s.p(x + 1, y - 41, 2, 1, "#f0b84c");
  },
  fiammiferi: (s, x, y) => { sheet(s, x, y, 28, 14, 0.35, (i, j) => (j > 11 ? "#5a3a28" : i > 6 && i < 21 && j > 2 && j < 10 ? (Math.abs(i - 13.5) + Math.abs(j - 6) * 1.6 < 5 ? "#f0c040" : "#a02820") : "#d8402c"), 5); s.line(x + 10, y + 3, x + 24, y - 4, "#e8cc98", 1), s.p(x + 24, y - 6, 2, 3, "#c03028"); },
  gomitolo: (s, x, y, z) => { const c = ["#d8506a", "#5a8ad0", "#e8a03c"][z % 3]!; s.drop(x + 3, y, 16, 6, 0.45); sculpt(s, [{ x, y: y - 12, rx: 13, ry: 12, c: (px, py) => { const k = Math.sin((px - x) * 0.9 + (py - y) * 0.6) + Math.sin((px - x) * 0.4 - (py - y) * 1.1) * 0.8; return tone(c, k > 0.7 ? 0.22 : k < -0.7 ? -0.28 : 0); } }]); s.sag(x + 8, y - 1, x + 30, y + 2, 4, c), s.sag(x + 8, y, x + 30, y + 3, 4, tone(c, -0.4)); },
  orsetto: (s, x, y) => {
    const c = "#b07a44"; const l = "#dcb484";
    s.drop(x + 3, y, 18, 6, 0.45);
    sculpt(s, [{ x, y: y - 10, rx: 10, ry: 10, c }, { x: x - 9, y: y - 4, rx: 6, ry: 4.4, z: 5, c }, { x: x + 9, y: y - 4, rx: 6, ry: 4.4, z: 5, c }, { x: x - 11, y: y - 13, rx: 4, ry: 7, a: 0.5, z: 2, c }, { x: x + 11, y: y - 13, rx: 4, ry: 7, a: -0.5, z: 2, c }, { x: x - 8, y: y - 32, rx: 4.4, ry: 4.4, c }, { x: x + 8, y: y - 32, rx: 4.4, ry: 4.4, c }, { x, y: y - 25, rx: 11, ry: 9.5, z: 4, c }, { x, y: y - 22, rx: 5, ry: 4, z: 11, c: l }], { fur: 0.2 });
    s.p(x - 10, y - 4, 3, 2, l), s.p(x + 8, y - 4, 3, 2, l), s.disc(x - 5, y - 27, 1, 1, "#16120e"), s.dot(x - 5, y - 28, "#ffffff"), s.line(x + 3, y - 28, x + 6, y - 25, "#3a2414"), s.line(x + 6, y - 28, x + 3, y - 25, "#3a2414"), s.p(x - 1, y - 24, 3, 2, "#2a1a10"), s.p(x, y - 22, 1, 2, "#5a3a20"), s.p(x - 5, y - 16, 11, 2, "#c8384c"), s.p(x - 1, y - 17, 3, 4, "#e85a6a");
  },
  conchiglia: (s, x, y) => { s.drop(x + 2, y, 15, 6, 0.5); for (let a = -13; a <= 13; a += 1) { const k = (a / 13) * 1.25; for (let r = 3; r < 19 - Math.abs(a) * 0.1; r += 0.5) s.dot(x + Math.sin(k) * r, y - 2 - Math.cos(k) * r, tone(a % 4 === 0 ? "#d88a6a" : "#f4c8a8", (r > 16 ? 0.2 : 0) - Math.max(0, a) * 0.018 + (Math.round(r) % 5 === 0 ? -0.12 : 0))); } s.p(x - 5, y - 3, 11, 3, "#e0a484"), s.p(x - 4, y - 3, 6, 1, "#fce0c8"); },
  cioccolata: (s, x, y) => { sheet(s, x + 1, y, 34, 17, 0.3, (i, j) => (i < 12 ? (i % 6 === 5 || j % 8 === 7 ? "#3a1c10" : i % 6 === 0 || j % 8 === 0 ? "#9a5a34" : "#6a3820") : i < 15 ? ((i + j) % 2 ? "#f0f4f8" : "#aab4c0") : j > 4 && j < 12 && i > 18 ? "#f0d8a0" : j < 2 || j > 14 ? "#8a2434" : "#b8384a"), 3); },
};
