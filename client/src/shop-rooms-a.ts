// Gli interni delle botteghe, prima metà: caffè, bar, libreria, panetteria, elettronica, fiori, barbiere, farmacia.
// Il primo posto è di chi sta al banco, gli altri di chi è entrato. seed cambia i colori da una città all'altra.
import type { CabId } from "../../shared/arcade.ts";
import { grain, mix, rnd, tone, type C } from "./pix.ts";
import { BOOKS, F, LEDS, PLACE_H, blink, type RoomKit } from "./room-kit.ts";

export type ShopLook = { seed: number; cabs: CabId[] };
export type ShopRoom = (k: RoomKit, v: ShopLook) => void;
export const H = PLACE_H;
/** Una fra più scelte, sempre la stessa per quella città. */
export const one = <T>(v: ShopLook, l: readonly T[], k = 0): T => l[(v.seed >>> (k * 3)) % l.length]!;

export const cafe: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, text, line } = k;
  const [wall, tile] = one(v, [["#d8b888", "#2f6a5a"], ["#c89a78", "#7a2c38"], ["#b8b090", "#2f4a72"]] as const);
  k.amb("#ffdcb0", 0.44, "#e8c8a8", 0.42), k.plaster(wall, F, 0.05), k.tiles(tile, 58, F, 6, tone(tile, 0.12)), p(0, 56, k.W, 2, "#6a4028"), p(0, 56, k.W, 1, "#a87448"), k.cornice("#6a4028", 5), k.skirt("#4a2c1c", 4);
  k.floor("check", "#e0d4bc", "#5a3a34", "#e8dcc4", 0.2);
  // la lavagna del menù, con le voci a gesso
  box(m - 30, 10, 60, 24, "#7a4c2c", 0.35), p(m - 28, 12, 56, 20, "#1c2a28"), s.plaster(m - 28, 12, 56, 20, "#1c2a28", 0.12, 4);
  for (let i = 0; i < 5; i += 1) p(m - 25, 15 + i * 3, 12 + (i * 7) % 9, 1, i ? "#c8d4cc" : "#ffd890"), p(m - 1, 15 + i * 3, 4, 1, "#f0b0a0"), p(m + 7, 15 + i * 3, 10 + (i * 5) % 7, 1, i ? "#c8d4cc" : "#ffd890"), p(m + 23, 15 + i * 3, 3, 1, "#f0b0a0");
  disc(m + 2, 25, 0, 0, "#c8d4cc");
  // mensole con tazze e barattoli
  for (const [x, w] of [[m - 78, 44], [m + 34, 44]] as const) for (const y of [36, 51]) {
    box(x, y, w, 2, "#8a5a34", 0.35), p(x, y + 2, w, 1, tone(wall, -0.4));
    for (let i = 0; i * 6 < w - 4; i += 1) { const z = grain(i, y, x); const X = x + 2 + i * 6; if (z < 0.6) { const c = ["#f0ece0", "#c8503c", "#3a7a8a", "#e0b050"][Math.floor(z * 6.6)]!; p(X, y - 4, 4, 4, c), p(X, y - 4, 1, 4, tone(c, 0.3)), p(X + 4, y - 3, 1, 2, c), z < 0.3 && (p(X, y - 8, 4, 3, tone(c, -0.08)), p(X, y - 8, 1, 3, tone(c, 0.25)), p(X + 4, y - 7, 1, 1, c)); } else p(X, y - 8, 4, 8, "#c8dce0"), p(X, y - 6, 4, 6, ["#4a2c1c", "#8a5a34", "#d8b070"][Math.floor(z * 30) % 3]!), p(X, y - 9, 4, 2, "#a83c30"), p(X, y - 7, 1, 7, "#f0f8f8"); }
  }
  // il banco, con la vetrinetta delle paste
  k.counter(m - 62, F + 20, 124, { c: "#7a4a30", top: "#d8c8b0", h: 20 });
  at(F + 20, () => {
    const T = F;
    // la macchina: cromata, con l'aquila in cima
    box(m - 52, T - 19, 38, 17, "#c0c4d0", 0.4), box(m - 50, T - 23, 34, 4, "#a83038", 0.35), p(m - 52, T - 8, 38, 2, "#5a5e6c"), p(m - 49, T - 17, 32, 5, "#2a2c38"), [0, 1, 2].forEach((i) => (g(m - 47 + i * 11, T - 16, 2, 2, i === 1 ? "#39ff88" : "#ffb84a", lit ? 255 : 0), p(m - 48 + i * 11, T - 8, 5, 2, "#3a2c24"), p(m - 50 + i * 11, T - 7, 2, 1, "#8a5a34"), p(m - 46 + i * 11, T - 6, 1, 2, "#8a8e9c"))), p(m - 37, T - 27, 8, 4, "#e0b850"), p(m - 40, T - 26, 3, 1, "#e0b850"), p(m - 29, T - 26, 3, 1, "#e0b850"), p(m - 52, T - 2, 38, 2, "#6a7080"), p(m - 13, T - 14, 1, 10, "#c8ccd8"), p(m - 13, T - 4, 1, 1, "#ffffff");
    k.mug(m - 46, T - 2, "#f0ece0"), k.mug(m - 24, T - 2, "#f0ece0");
    // la vetrinetta
    p(m + 8, T - 15, 46, 15, "#4a3828"), s.self = lit ? 90 : 0, s.fade(m + 9, T - 14, 44, 13, "#f8e8c0", "#c89860", 3), s.self = 0, p(m + 9, T - 8, 44, 1, "#e8f0f4");
    for (let i = 0; i < 9; i += 1) { const X = m + 11 + i * 4.8; p(X, T - 10, 4, 2, ["#c87c38", "#e8c070", "#8a4a24"][i % 3]!), p(X + 1, T - 11, 2, 1, tone(["#c87c38", "#e8c070", "#8a4a24"][i % 3]!, 0.3)); i % 2 ? (p(X, T - 4, 4, 3, "#f0d8d8"), p(X, T - 5, 4, 1, "#d84a5a")) : disc(X + 1, T - 3, 2, 1, "#c8843c"); }
    p(m + 8, T - 16, 46, 1, "#f0f8ff"), p(m + 8, T - 15, 1, 15, "#d8ecf4"), p(m + 53, T - 15, 1, 15, "#8aa8b8"), p(m + 13, T - 14, 1, 6, "#ffffff"), p(m + 15, T - 14, 1, 4, "#ffffff");
    lit && s.lamp(m + 31, T - 8, 34, "#ffd890", 0.4);
    box(m - 9, T - 11, 13, 11, "#8a2c34", 0.3), g(m - 7, T - 9, 9, 3, lit ? "#7ae0a0" : "#1a3a2c", lit ? 255 : 0), [0, 1].forEach((r) => [0, 1, 2].forEach((q) => p(m - 7 + q * 3, T - 5 + r * 2, 2, 1, "#f0ece0")));
  });
  k.smoke(m - 14, F - 20, "#ffffff", 26, 0.42), k.smoke(m - 44, F - 22, "#ffffff", 16, 0.25);
  for (const x of [m - 46, m, m + 46]) k.hang(x, 44, "globe", "#ffd8a0", 0.72);
  // ai lati: la vetrina sulla strada, i tavolini di marmo, il telefono a gettoni
  sides(82, 62, (x, i) => {
    if (i === 0) {
      box(x + 8, 24, 20, 40, "#7a4c2c", 0.3), p(x + 10, 26, 16, 36, "#22303c"), at(F, () => { box(x + 12, 32, 12, 18, "#c83a3a", 0.3), p(x + 14, 34, 3, 9, "#15121c"), p(x + 13, 33, 5, 2, "#22161a"), p(x + 13, 42, 5, 2, "#22161a"), [0, 1, 2].forEach((r) => [0, 1].forEach((q) => p(x + 19 + q * 2, 35 + r * 2, 1, 1, "#f0ece0"))), p(x + 19, 44, 4, 2, "#8a8e9c"), line(x + 15, 44, x + 17, 56, "#22161a"), line(x + 17, 56, x + 20, 50, "#22161a"); }), text(x + 13, 27, "TEL", "#ffd890");
      k.lamp(x + 18, 40, 22, "#ffd890", 0.5), k.spot(x + 18, F + 12, "phone", -1);
    } else k.win(x + 8, 18, 40, 40, { c: "#6a4028", cols: 2, rows: 1, seed: i + v.seed % 7, curtain: i % 4 === 1 ? "#a83c44" : undefined, sun: 1.1 });
    const tx = x + (i % 2 ? 14 : 18);
    k.table(tx, F + 31, 26, "#8a5434", 13), at(F + 31, () => { k.mug(tx + 5, F + 18, "#f0ece0", i % 3 === 0), p(tx + 14, F + 17, 8, 1, "#f0ece0"), p(tx + 15, F + 15, 5, 2, "#c87c38"); });
    k.chair(tx - 5, F + 32, 1, "#4a2c1c", "#a83c44"), k.chair(tx + 31, F + 32, -1, "#4a2c1c", "#a83c44"), k.spot(tx - 5, F + 32, i % 2 ? "read" : "cup", 1), k.spot(tx + 31, F + 32, "talk", -1);
  });
  k.spot(m - 14, F + 8, "stand", 1, { coat: "grembiule" }), k.spot(m - 28, F + 33, "cup", 1), k.spot(m + 20, F + 34, "talk", -1), k.spot(m + 36, F + 33, "stand", -1);
};

export const bar: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line, text } = k;
  const [w1, w2] = one(v, [["#1c3a4a", "#28566a"], ["#33204a", "#4a2f68"], ["#1f3d34", "#2f5a4c"]] as const);
  k.amb("#a8b8ff", 0.34, "#ffb890", 0.36), k.paper(w1, w2), k.wains("#4a2a20", 30), k.cornice("#2a1a18", 5), k.floor("wood", "#54301f", "#38201a", "#744830", 0.34);
  // il palco piccolo, con la tenda e la luce addosso
  const X0 = m - 84;
  at(F + 6, () => {
    for (let i = 0; i < 54; i += 1) { const h = F - 12; p(X0 + i, 10, 1, h, tone("#8a1c34", [0.12, 0.02, -0.18, -0.3, -0.12, 0.04][i % 6]!)); }
    p(X0 - 2, 8, 58, 3, "#c89a40"), p(X0 - 2, 8, 58, 1, "#ffe090");
    for (let i = 0; i < 54; i += 3) p(X0 + i, 11 + ((i * 5) % 7 < 3 ? 3 : 2), 3, 1, "#e8c060");
    k.shadow(X0 - 2, F + 8, 58), box(X0 - 2, F, 58, 8, "#6a3a24", 0.3), p(X0 - 2, F, 58, 2, "#a8683c");
    // il pianoforte e il microfono
    box(X0 + 30, F - 22, 22, 22, "#1a1420", 0.4), p(X0 + 28, F - 13, 26, 3, "#22182a"), p(X0 + 29, F - 13, 22, 1, "#f0ece0"), [0, 1, 2, 3, 4, 5].forEach((i) => p(X0 + 31 + i * 3, F - 13, 1, 1, "#15121c")), p(X0 + 34, F - 20, 12, 5, "#f0ece0"), p(X0 + 36, F - 18, 8, 1, "#6a6478"), p(X0 + 40, F - 20, 1, 5, "#a8a090");
    p(X0 + 12, F - 25, 1, 25, "#c8ccd8"), p(X0 + 9, F - 1, 7, 1, "#8a8e9c"), disc(X0 + 13, F - 26, 1, 1, "#3a3e4c");
  });
  lit && s.lamp(X0 + 20, F - 10, 40, "#ffd8a0", 0.95), lit && live.push(() => { for (let j = 0; j < 62; j += 1) for (let i = -Math.round(j * 0.26) - 2; i <= j * 0.26 + 2; i += 1) s.beam(X0 + 22 + i, 14 + j, "#ffe8c0", 0.05); });
  // il muro di bottiglie dietro il banco
  p(m - 18, 14, 100, 40, "#120e18"), box(m - 20, 12, 104, 3, "#7a4a2c", 0.35), box(m - 20, 52, 104, 3, "#7a4a2c", 0.35);
  for (const [r, y] of [[0, 32], [1, 51]] as const) {
    s.self = lit ? 150 : 0, s.fade(m - 18, y - 15, 100, 15, tone(LEDS[(v.seed + r) % 5]!, -0.85), tone(LEDS[(v.seed + r) % 5]!, -0.4), 5), s.self = 0;
    lit && s.lamp(m + 32, y - 5, 60, LEDS[(v.seed + r) % 5]!, 0.34, 0.4);
    for (let i = 0; i < 24; i += 1) { const x = m - 16 + i * 4; const z = grain(i, r, v.seed % 91); const c = ["#3f9a58", "#c88434", "#7a2a6a", "#3a72c0", "#b84a30", "#d0dcec", "#d8b030"][Math.floor(z * 7)]!; const h = 7 + Math.floor(grain(i, r, 5) * 4); p(x, y - h, 3, h, c), p(x, y - h, 1, h, tone(c, 0.45)), p(x + 2, y - h, 1, h, tone(c, -0.4)), p(x + 1, y - h - 3, 1, 3, tone(c, 0.12)), p(x, y - Math.round(h * 0.6), 3, 2, "#efe6cc"); }
    r === 0 && box(m - 18, y, 100, 2, "#7a4a2c", 0.35);
  }
  // il bicchiere al neon
  if (lit) live.push((t) => { const c = blink(t, 2, 1300) ? "#ff4ab8" : "#ff8ad0"; s.self = 255; line(m - 16, 60, m - 9, 68, c), line(m - 2, 60, m - 9, 68, c), p(m - 16, 60, 15, 1, c), p(m - 9, 68, 1, 6, c), p(m - 12, 74, 7, 1, c), p(m - 12, 62, 6, 1, "#4ad8e8"), line(m - 6, 64, m, 55, "#7aff9a"), s.self = 0; }), s.lamp(m - 9, 66, 26, "#ff4ab8", 0.5);
  k.counter(m - 24, F + 19, 110, { c: "#4a2430", top: "#a8604a", h: 20 });
  at(F + 19, () => {
    const T = F - 1;
    p(m + 2, T - 13, 3, 13, "#d8b050"), p(m - 5, T - 16, 18, 4, "#e8c468"), p(m - 5, T - 16, 18, 1, "#fff0b8"), [[-3, "#c83a3a"], [3, "#2f7a4a"], [9, "#e8ecf4"]].forEach(([x, c]) => (p(m + Number(x), T - 23, 3, 7, String(c)), p(m + Number(x), T - 23, 1, 7, tone(String(c), 0.4))));
    for (const [x, c] of [[24, "#e0a030"], [31, "#e0a030"], [44, "#d84a6a"], [66, "#5ad0b0"]] as const) g(m + x, T - 6, 4, 6, c, lit ? 110 : 0), p(m + x, T - 7, 4, 2, "#fff4e0"), p(m + x, T - 5, 1, 5, tone(c, 0.5));
    p(m + 52, T - 5, 9, 5, "#8a5a34"), [0, 1, 2, 3].forEach((i) => p(m + 53 + i * 2, T - 6, 1, 2, "#e8c890")), p(m + 74, T - 9, 7, 9, "#c8dce8"), p(m + 74, T - 9, 7, 1, "#f0f8ff");
  });
  for (const x of [-12, 14, 40, 66]) k.stool(m + x, F + 32, "#c8883c", 14);
  for (const x of [12, 38, 64]) k.hang(m + x, 60, "cup", "#ffc070", 0.66, "#1f4a4a");
  // ai lati: biliardo, freccette, divanetti
  sides(90, 70, (x, i) => {
    if (i % 2 === 0) {
      const y = F + 30;
      disc(x + 34, 34, 10, 10, "#22161a"), disc(x + 34, 34, 9, 9, "#e8dcc0"), disc(x + 34, 34, 7, 7, "#2f7a4a"), disc(x + 34, 34, 6, 6, "#e8dcc0"), disc(x + 34, 34, 4, 4, "#c83a3a"), disc(x + 34, 34, 3, 3, "#e8dcc0"), disc(x + 34, 34, 1, 1, "#c83a3a"), line(x + 36, 32, x + 41, 28, "#ffd23d");
      at(y, () => { k.shadow(x + 8, y, 54), p(x + 12, y - 9, 4, 9, "#4a2418"), p(x + 54, y - 9, 4, 9, "#4a2418"), box(x + 8, y - 18, 54, 10, "#6a3420", 0.3), p(x + 11, y - 18, 48, 5, one(v, ["#1f7a4a", "#2a4a9a", "#8a2438"])), p(x + 11, y - 18, 48, 1, "#0f3a24"), [["#f0ece0", 20], ["#ffd23d", 31], ["#c83a3a", 35], ["#2f5ac0", 39], ["#15121c", 46]].forEach(([c, d], q) => p(x + Number(d), y - 17 + (q % 3), 2, 2, String(c))), [11, 34, 57].forEach((d) => p(x + d, y - 18, 2, 2, "#0a0810")); });
      k.hang(x + 35, 48, "tube", "#d8ffd0", 0.7), k.spot(x + 4, F + 26, "stand", 1), k.spot(x + 66, F + 34, "cup", -1);
    } else {
      k.frame(x + 12, 20, 20, 16, i, "#8a6a34"), k.poster(x + 40, 18, 16, 24, ["#c8a050", "#8a3c5a", "#3a7a8a"][i % 3]!, i);
      k.sofa(x + 10, F + 12, 44, "#8a2c44"), k.table(x + 20, F + 30, 24, "#6a3a24"), at(F + 30, () => { g(x + 31, F + 14, 3, 4, "#ffd890", lit ? 255 : 0), k.lamp(x + 32, F + 14, 26, "#ffb060", 0.7), p(x + 24, F + 14, 3, 4, "#e0a030"); });
      k.spot(x + 20, F + 13, "sit", 1), k.spot(x + 44, F + 13, "cup", -1);
    }
  });
  k.spot(m + 20, F + 8, "stand", 1, { coat: "grembiule" }), k.spot(m - 12, F + 32, "cup", 1, {}, 8), k.spot(m + 40, F + 32, "talk", -1, {}, 8), k.spot(X0 + 16, F + 1, "talk", 1), k.spot(m + 66, F + 32, "chair", -1, {}, 8);
  void text;
};

export const libri: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const wall = one(v, ["#3f5a48", "#5a3a44", "#3a4a68"]);
  k.amb("#ffd8a8", 0.42, "#e8c098", 0.4), k.plaster(wall, F, 0.05), k.cornice("#6a4024", 5), k.floor("wood", "#94602f", "#6e4224", "#b07a40", 0.12), k.rug(m, F + 15, H - 3, 130, one(v, ["#7a2838", "#28506a", "#6a5a24"]), "#d8a860");
  // la vetrina a riquadri con la panca e i cuscini
  k.win(m - 28, 12, 56, 44, { c: "#8a5630", cols: 4, rows: 3, seed: 3 + (v.seed % 5), sun: 1.3 });
  at(F + 4, () => { box(m - 34, F - 14, 68, 18, "#8a5630", 0.3), p(m - 34, F - 14, 68, 3, "#b87c48"), box(m - 31, F - 19, 18, 6, "#c8503c", 0.3), box(m + 13, F - 19, 18, 6, "#d8a83c", 0.3), [0, 1, 2, 3].forEach((i) => (p(m - 30 + i * 16, F - 8, 12, 9, tone("#8a5630", -0.2)), p(m - 30 + i * 16, F - 8, 12, 1, "#4a2c18")));
    for (let i = 0; i < 4; i += 1) p(m - 10 + (i % 2), F - 16 - i * 3, 12 - (i % 2) * 2, 3, BOOKS[(i * 2 + v.seed) % 9]!), p(m - 10 + (i % 2), F - 16 - i * 3, 12 - (i % 2) * 2, 1, tone(BOOKS[(i * 2 + v.seed) % 9]!, 0.3)); });
  // il gatto della sezione viaggi, acciambellato sulla pila
  live.push((t) => { const x = m - 11; const y = F - 28; const c = one(v, ["#e09040", "#5a5a68", "#e8e0d0"], 1); const b = Math.sin(t / 1100) > 0.2 ? 1 : 0; p(x + 1, y - 5 - b, 12, 6 + b, c), p(x, y - 3, 14, 4, c), p(x + 2, y - 6 - b, 9, 1, tone(c, 0.18)), p(x + 11, y - 4, 5, 5, tone(c, 0.06)), p(x + 11, y - 5, 1, 1, c), p(x + 15, y - 5, 1, 1, c), p(x + 12, y - 1, 1, 1, "#22161a"), p(x + 14, y - 1, 1, 1, "#22161a"), p(x - 1, y - 1, 9, 2, tone(c, -0.2)), [3, 6, 9].forEach((i) => p(x + i, y - 4 - b, 1, 2, tone(c, -0.28))); const z = (t / 700) % 4; z < 3 && p(x + 17 + z * 2, y - 8 - z * 3, 2, 1, "#c8d0e8"); });
  // scaffali, e la scala che scorre
  sides(38, 50, (x, i) => k.bookcase(x, F + 3, 47, 76, { c: "#7a4a28", row: 12, colors: i % 3 === 0 ? BOOKS : i % 3 === 1 ? ["#c8503c", "#e0a040", "#3a7a8a", "#e8dcc0", "#6a3a5a", "#4a6a3a"] : ["#8c2f3a", "#30405f", "#a87434", "#2f5a4a", "#d8c8a0"] }));
  at(F + 12, () => { const x = m + 46; line(x, F + 11, x + 9, 22, "#c88c50", 2), line(x + 14, F + 11, x + 22, 22, "#94602f", 2); for (let j = 0; j < 10; j += 1) p(x + 1 + j * 1.2, F + 5 - j * 7, 15, 2, j % 2 ? "#a86c3c" : "#d89c5c"); });
  // il banco della cassa, con le novità
  k.counter(m - 86, F + 24, 50, { c: "#7a4628", top: "#c08850", h: 19 });
  at(F + 24, () => { const T = F + 5; k.bankers(m - 78, T), box(m - 62, T - 12, 16, 12, "#a88448", 0.35), p(m - 60, T - 10, 12, 3, "#1c1a22"), g(m - 58, T - 10, 8, 2, "#7ae0a0", lit ? 255 : 0), [0, 1].forEach((r) => [0, 1, 2].forEach((q) => p(m - 60 + q * 4, T - 5 + r * 2, 3, 1, "#f0ece0"))); for (let i = 0; i < 3; i += 1) p(m - 44 + (i % 2), T - 3 - i * 3, 9, 3, BOOKS[(i + 4) % 9]!), p(m - 44 + (i % 2), T - 1 - i * 3, 9, 1, "#f0e8d0"); });
  // il tavolo delle pile, storto
  const y = F + 36;
  k.table(m - 14, y, 56, "#a06a38", 12);
  at(y, () => { for (let q = 0; q < 5; q += 1) { const n = 2 + ((q * 3 + v.seed) % 4); for (let i = 0; i < n; i += 1) { const c = BOOKS[(q * 2 + i + v.seed) % 9]!; const d = ((q + i) % 3) - 1; p(m - 11 + q * 11 + d, y - 15 - i * 3, 9, 3, c), p(m - 11 + q * 11 + d, y - 15 - i * 3, 9, 1, tone(c, 0.32)), p(m - 3 + q * 11 + d, y - 14 - i * 3, 1, 1, "#f0e8d0"); } } });
  // pile per terra, una poltrona sotto la lampada
  sides(84, 96, (x, i) => {
    at(F + 22, () => { for (let q = 0; q < 3; q += 1) for (let j = 0; j < 3 + ((q + i) % 4); j += 1) { const c = BOOKS[(q * 4 + j + i) % 9]!; p(x + 6 + q * 13 + (j % 2), F + 19 - j * 3, 11, 3, c), p(x + 6 + q * 13 + (j % 2), F + 19 - j * 3, 11, 1, tone(c, 0.3)); } });
    k.sofa(x + 54, F + 28, 24, one(v, ["#a8482c", "#2c6a6a", "#7a3a6a"])), k.lampFloor(x + 50, F + 24), k.spot(x + 64, F + 29, "sit", -1);
  });
  k.hang(m - 60, 50, "cup", "#ffd890", 0.7, "#2f5a4a"), k.hang(m + 62, 46, "cup", "#ffd890", 0.6, "#2f5a4a"), k.dust(m - 50, 20, 110, 90, 22);
  k.spot(m - 62, F + 12, "read", 1), k.spot(m + 20, F + 24, "read", -1), k.spot(m + 56, F + 16, "stand", 1), k.spot(m - 26, F + 38, "read", 1);
  void disc;
};

export const pane: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const [t1, t2] = one(v, [["#e8e4d8", "#3a6aa8"], ["#e8dcc8", "#a84a3a"], ["#dce4e0", "#3a7a6a"]] as const);
  k.amb("#ffe0b8", 0.5, "#f0d0a8", 0.46), k.tiles(t1, 0, F, 8), k.tiles(t2, 62, 70, 8, tone(t2, 0.3)), k.cornice("#8a5a38", 5), k.skirt("#6a4028", 5), k.floor("check", "#d8c4a0", "#a87c54", "#e0cca8", 0.1);
  // il forno a legna, con la bocca accesa
  at(F, () => {
    s.bricks(m - 40, 12, 80, F - 12, "#a85c3c", { bw: 8, bh: 4, vary: 0.2, seed: 9 }), box(m - 44, 8, 88, 5, "#c8a070", 0.35);
    for (let a = 0; a <= 40; a += 1) { const q = Math.PI + (a / 40) * Math.PI; const X = m + Math.cos(q) * 26; const Y = 58 + Math.sin(q) * 24; box(X - 3, Y - 3, 6, 6, a % 2 ? "#c87850" : "#b86440", 0.2); }
    disc(m, 58, 22, 20, "#1a0c0c"), p(m - 22, 58, 45, 10, "#1a0c0c"), p(m - 30, 68, 60, 5, "#8a8e9c"), p(m - 30, 68, 60, 1, "#d8dce8"), p(m - 30, 72, 60, 1, "#4a4e5c");
    p(m - 14, 76, 28, 10, "#22161a"), box(m - 13, 77, 26, 8, "#3a3e4c", 0.3), p(m - 4, 80, 8, 1, "#c8ccd8");
    disc(m, 22, 6, 6, "#c8ccd8"), disc(m, 22, 5, 5, "#f0ece0"), line(m, 22, m + 3, 19, "#c83a3a");
  });
  s.lamp(m, 56, 58, "#ff9040", lit ? 1.1 : 0.7);
  live.push((t) => {
    for (let i = 0; i < 34; i += 1) { const x = m - 17 + i; const h = 4 + 9 * Math.abs(Math.sin(i * 0.7 + t / 190) * Math.sin(i * 0.31 - t / 270)); g(x, 66 - h, 1, h, "#e85a1c"), g(x, 66 - h * 0.7, 1, h * 0.7, "#ffa030"), g(x, 66 - h * 0.35, 1, h * 0.35, "#ffe890"); }
    [[-14, 0], [-4, 1], [7, 2]].forEach(([d, i]) => (disc(m + d! + 3, 65, 5, 2, "#8a4a20"), p(m + d!, 63, 7, 1, "#d88c44"), p(m + d! + 1 + i!, 64, 1, 1, "#5a2c10")));
  });
  // ceste di pane alle pareti, e la pala
  const loaf = (x: number, y: number, z: number) => { const c = ["#d8944c", "#b87030", "#e8b468", "#9a5828"][z % 4]!; if (z % 3 === 0) p(x, y - 4, 10, 4, c), p(x + 1, y - 5, 8, 1, tone(c, 0.3)), [2, 5, 8].forEach((d) => p(x + d, y - 4, 1, 2, tone(c, 0.45))); else if (z % 3 === 1) disc(x + 4, y - 3, 4, 3, c), p(x + 2, y - 5, 4, 1, tone(c, 0.35)), p(x + 2, y - 3, 5, 1, tone(c, -0.25)), p(x + 4, y - 5, 1, 4, tone(c, -0.25)); else for (let i = 0; i < 3; i += 1) line(x + i * 3, y, x + i * 3 + 3, y - 11, c, 2), p(x + i * 3 + 2, y - 8, 1, 1, tone(c, 0.4)); };
  sides(46, 50, (x, i) => {
    at(F + 2, () => {
      k.shadow(x + 2, F + 3, 46), p(x + 2, 22, 46, F - 20, tone("#8a5a38", -0.35));
      for (let r = 0; r < 4; r += 1) { const y = 37 + r * 16; box(x + 2, y, 46, 3, "#a8703c", 0.3), p(x + 3, y - 14, 44, 14, tone("#6a3c20", -0.2)), p(x + 3, y - 3, 44, 3, "#c89458"), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((q) => p(x + 4 + q * 4, y - 3, 2, 3, "#a8703c")); for (let q = 0; q < 4; q += 1) loaf(x + 4 + q * 11, y - 3, Math.floor(grain(q, r, i + v.seed % 17) * 12)); }
      p(x + 1, 20, 2, F - 17, "#a8703c"), p(x + 47, 20, 2, F - 17, "#8a5a30");
    });
    if (i % 2 === 0) at(F + 28, () => { const X = x + 14; for (const [d, h] of [[0, 18], [15, 15]] as const) { k.shadow(X + d, F + 28, 15), s.ball(X + d + 7, F + 20, 7, "#e8dcc0", 0.3), p(X + d, F + 28 - h + 3, 15, h - 3, "#e4d8bc"), p(X + d + 11, F + 28 - h + 4, 4, h - 4, "#b8a888"), p(X + d + 3, F + 28 - h, 9, 4, "#d8ccb0"), p(X + d + 4, F + 28 - h + 1, 7, 1, "#8a6a4a"), disc(X + d + 6, F + 21, 3, 2, "#c89040"); } });
    else k.table(x + 8, F + 30, 34, "#b88850", 14), at(F + 30, () => { p(x + 10, F + 14, 30, 2, "#f4ecd8"), disc(x + 18, F + 13, 5, 2, "#f0dcb0"), disc(x + 31, F + 13, 4, 2, "#f0dcb0"), p(x + 23, F + 12, 6, 2, "#c89458"); });
  });
  at(F + 8, () => { line(m + 44, F + 7, m + 38, 30, "#c89458", 2), box(m + 33, 18, 11, 13, "#d8a868", 0.3); });
  // la vetrina del banco
  k.counter(m - 58, F + 23, 116, { c: "#c8a070", top: "#f0e8dc", h: 22, kind: "glass" });
  at(F + 23, () => {
    lit && s.lamp(m, F + 12, 62, "#ffe0a0", 0.6, 0.2);
    for (let i = 0; i < 16; i += 1) { const x = m - 54 + i * 6.8; const y = F + 17; const z = (i * 5 + v.seed) % 5; if (z === 0) disc(x + 2, y - 2, 3, 2, "#e8a850"), p(x + 1, y - 3, 3, 1, "#ffe0a0"); else if (z === 1) p(x, y - 4, 5, 4, "#f0e0d0"), p(x, y - 5, 5, 1, "#d84a5a"), p(x + 2, y - 6, 1, 1, "#ff6a7a"); else if (z === 2) line(x, y - 1, x + 5, y - 3, "#c87830", 2), p(x + 2, y - 3, 1, 1, "#ffd890"); else if (z === 3) disc(x + 2, y - 2, 2, 2, "#8a4a24"), p(x + 2, y - 2, 1, 1, "#22120c"), p(x + 1, y - 4, 2, 1, "#ff9ac0"); else p(x, y - 3, 5, 3, "#7a4020"), p(x, y - 3, 5, 1, "#f0e8dc"); }
    const T = F + 1;
    box(m - 50, T - 13, 18, 13, "#c8503c", 0.35), box(m - 48, T - 17, 14, 4, "#a83c30", 0.3), g(m - 46, T - 16, 10, 2, "#7ae0a0", lit ? 255 : 0), [0, 1, 2].forEach((r) => [0, 1, 2].forEach((q) => p(m - 47 + q * 5, T - 11 + r * 3, 3, 2, "#f0ece0")));
    p(m + 24, T - 2, 24, 2, "#c8ccd8"), p(m + 34, T - 8, 4, 6, "#8a8e9c"), disc(m + 36, T - 13, 6, 6, "#c8ccd8"), disc(m + 36, T - 13, 5, 5, "#f4f0e8"), line(m + 36, T - 13, m + 39, T - 16, "#c83a3a"), loaf(m + 6, T, 0), loaf(m - 14, T, 1);
  });
  k.hang(m - 44, 34, "cup", "#ffe0a8", 0.7, "#c8503c"), k.hang(m + 48, 34, "cup", "#ffe0a8", 0.7, "#c8503c");
  k.smoke(m - 12, 40, "#e8d8c8", 30, 0.24);
  k.spot(m - 6, F + 10, "stand", 1, { hat: "cook", coat: "grembiule" }), k.spot(m - 34, F + 36, "stand", 1), k.spot(m + 18, F + 37, "carry", -1), k.spot(m + 46, F + 36, "talk", -1);
};

export const tv: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const wall = one(v, ["#2c2a50", "#3c2444", "#1f3a50"]);
  k.amb("#b8c0ff", 0.36, "#a8a8e0", 0.36), k.plates(wall, 46, 26), k.floor("carpet", one(v, ["#3a3470", "#5a2a58", "#24506a"]), "#22204a", "#6a64b0"), k.skirt("#1a1830", 5), k.cornice("#1c1a30", 5);
  // la parete di televisori: tutti sullo stesso canale, tranne uno
  at(F, () => { box(m - 52, 11, 104, 60, "#15131f", 0.4); });
  const odd = v.seed % 5 + 10;
  for (let r = 0; r < 3; r += 1)
    for (let q = 0; q < 5; q += 1) {
      const x = m - 50 + q * 20;
      const y = 13 + r * 19;
      const i = r * 5 + q;
      const body = ["#8a5a3a", "#3a3c48", "#c8c0b0", "#7a2c38", "#2c4a5a"][(i * 3 + v.seed) % 5]!;
      box(x, y, 19, 17, body, 0.3), p(x + 2, y + 2, 12, 11, "#0a0a12"), p(x + 15, y + 3, 2, 2, "#e8d8b0"), p(x + 15, y + 7, 2, 1, tone(body, -0.5)), p(x + 15, y + 9, 2, 1, tone(body, -0.5)), p(x + 2, y + 14, 15, 1, tone(body, -0.35));
      lit && live.push((t) => (k.scr(i === odd ? "noise" : r === 1 && q === 2 ? "face" : (["face", "map", "wave", "bars"] as const)[Math.floor(t / 9000) % 4]!, x + 3, y + 3, 10, 9, i === odd ? "#d8e0f0" : "#7ab8ff", i === odd ? 3 : 2, t)));
    }
  lit && s.lamp(m, 40, 74, "#8ab0ff", 0.8, 0.8), lit && s.lamp(m, F + 14, 60, "#7aa0ff", 0.5, 0.4);
  k.neon(m - 12, 4, "HI-FI", one(v, ["#ff4ab8", "#39ff88", "#ffb84a"]), 1);
  // il banco: vetro, valvole, e il modem dimostrativo con le lucine
  k.counter(m - 50, F + 24, 100, { c: "#3a3860", top: "#8a88b8", h: 20, kind: "glass" });
  at(F + 24, () => {
    for (let i = 0; i < 17; i += 1) { const x = m - 46 + i * 5.6; const y = F + 18; const z = (i * 3 + v.seed) % 4; if (z === 0) p(x, y - 5, 3, 5, "#c8dce8"), p(x + 1, y - 4, 1, 3, lit ? "#ffb050" : "#8a5a30"), p(x, y, 3, 1, "#3a3c48"); else if (z === 1) p(x, y - 2, 4, 2, "#15181c"), p(x, y, 1, 1, "#d8dce8"), p(x + 2, y, 1, 1, "#d8dce8"); else if (z === 2) disc(x + 1, y - 2, 2, 2, "#c86a2c"), p(x + 1, y - 2, 1, 1, "#22161a"); else p(x, y - 4, 2, 4, "#3a6ad0"), p(x, y - 4, 2, 1, "#a8c8ff"); }
    const T = F + 4;
    box(m - 40, T - 7, 28, 7, "#d0ccc0", 0.3), p(m - 38, T - 5, 16, 3, "#22242e"), k.phone(m - 6, T, "#2c2c38"), k.crt(m + 14, T, "#6af0a0", { w: 20, h: 16, kind: "code", seed: 2 }), k.keys(m + 36, T, 11);
    p(m - 38, T - 9, 6, 2, "#c83a3a"), p(m - 30, T - 9, 3, 2, "#3a6ad0");
  });
  live.push((t) => { for (let i = 0; i < 7; i += 1) g(m - 37 + i * 2, F, 1, 1, blink(t, i * 3, 90 + i * 40) ? "#ff4a4a" : "#4a1a1a"); });
  // ai lati: impianti stereo che pulsano, bobine di cavo, antenne
  sides(56, 48, (x, i) => {
    if (i % 4 < 2) {
      at(F + 6, () => {
        k.shadow(x + 3, F + 7, 40);
        for (const X of [x + 3, x + 33]) { box(X, F - 46, 12, 52, "#3a2820", 0.3), p(X + 1, F - 45, 10, 50, "#15121c"), disc(X + 5, F - 36, 4, 4, "#3a3c48"), disc(X + 5, F - 36, 1, 1, "#8a8e9c"), disc(X + 5, F - 14, 5, 5, "#3a3c48"), disc(X + 5, F - 14, 2, 2, "#8a8e9c"), disc(X + 5, F - 25, 2, 2, "#5a5e6c"); }
        for (let r = 0; r < 5; r += 1) box(x + 15, F - 44 + r * 10, 18, 9, r % 2 ? "#c8c4b8" : "#2a2c38", 0.3), p(x + 17, F - 42 + r * 10, 9, 3, "#0a0a12"), disc(x + 30, F - 39 + r * 10, 1, 1, r % 2 ? "#5a5e6c" : "#c8ccd8"), p(x + 17, F - 37 + r * 10, 6, 1, r % 2 ? "#8a8678" : "#5a5e6c");
      });
      lit && live.push((t) => { for (let r = 0; r < 5; r += 1) for (let q = 0; q < 9; q += 1) { const on = q < 2 + 7 * Math.abs(Math.sin(t / 210 + r * 1.7 + q * 0.4 + i)); g(x + 17 + q, F - 42 + r * 10, 1, 3, on ? (q > 6 ? "#ff5a5a" : r % 2 ? "#ffb84a" : "#39ff88") : "#12201a"); } });
      k.poster(x + 14, 16, 20, 18, ["#e8b040", "#4ac0c8", "#e05a8a"][i % 3]!, i + 1);
    } else {
      k.bookcase(x + 2, F + 4, 44, 66, { kind: "goods", c: "#5a6078", metal: true, row: 13, colors: ["#3a3c48", "#c8c4b8", "#e8a830", "#3a6ad0", "#c83a4a", "#4ac0a0"] });
      at(F + 26, () => { for (const [d, c] of [[4, "#c83a3a"], [18, "#3a8a5a"], [31, "#e8b030"]] as const) disc(x + d + 5, F + 20, 6, 6, c), disc(x + d + 5, F + 20, 4, 4, tone(c, -0.35)), s.ring(x + d + 5, F + 20, 5, 5, tone(c, 0.3)), disc(x + d + 5, F + 20, 1, 1, "#c89458"); });
    }
  });
  k.hang(m - 62, 14, "tube", "#c8d0ff", 0.6), k.hang(m + 62, 14, "tube", "#c8d0ff", 0.6);
  k.spot(m - 4, F + 12, "stand", 1), k.spot(m - 30, F + 38, "stand", 1), k.spot(m + 26, F + 37, "phone", -1), k.spot(m + 56, F + 34, "carry", 1);
  void line;
};

export const fiori: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const wall = one(v, ["#8aa890", "#c8a8a0", "#a0a8c0"]);
  k.amb("#f0ffe8", 0.52, "#dce8d0", 0.5), k.plaster(wall, F, 0.06), k.cornice("#e8e4d8", 5), k.skirt("#6a7a64", 5), k.floor("marble", "#c8c4b4", "#a0a090", "#e0dccc", 0.24);
  k.win(m - 34, 9, 68, 48, { c: "#e8e8dc", cols: 5, rows: 3, arch: true, seed: 5 + (v.seed % 7), sun: 1.6 });
  const PET = ["#ff5c8a", "#ffd23d", "#f4f0ff", "#c06aff", "#ff8a4a", "#e8304a", "#6aa8ff", "#ffb0d0"];
  /** Un secchio di fiori: gambi, foglie, e corolle con il cuore. */
  const bucket = (x: number, y: number, z: number, h = 16) => {
    const c = PET[z % 8]!;
    const q = rnd(z * 31 + 7);
    for (let i = 0; i < 9; i += 1) { const a = x + 1 + q() * 11; const b = y - 9 - q() * (h - 5); line(x + 6, y - 8, a, b, i % 2 ? "#3c8a4c" : "#2c6a3c"); }
    for (let i = 0; i < 10; i += 1) p(x + q() * 12, y - 10 - q() * 6, 2, 1, i % 2 ? "#4aa05a" : "#2c7a44");
    for (let i = 0; i < 9; i += 1) { const a = Math.round(x + 1 + q() * 11); const b = Math.round(y - 10 - q() * (h - 5)); const f = i % 4 === 3 ? tone(c, 0.35) : c; p(a - 1, b, 3, 1, f), p(a, b - 1, 1, 3, f), z % 3 === 0 && (p(a - 1, b - 1, 3, 3, f), p(a - 1, b + 1, 1, 1, tone(c, -0.3))), p(a, b, 1, 1, z % 2 ? "#ffe890" : tone(c, -0.35)); }
    const k0 = ["#8a94a0", "#b87850", "#5a7a8a", "#d8d4c8"][z % 4]!;
    for (let j = 0; j < 9; j += 1) p(x + 1 + (j >> 2), y - 9 + j, 11 - (j >> 2) * 2, 1, tone(k0, j < 1 ? 0.3 : -0.03 * j)), p(x + 1 + (j >> 2), y - 9 + j, 1, 1, tone(k0, 0.35)), p(x + 10 - (j >> 2), y - 9 + j, 2, 1, tone(k0, -0.35));
    p(x + 4, y - 6, 5, 3, "#f4f0e0"), p(x + 5, y - 5, 3, 1, "#c83a3a");
  };
  // la scala di legno con i secchi, tre gradini
  sides(40, 54, (x, i) => {
    for (const [r, y, h] of [[0, F + 6, 34], [1, F + 16, 20], [2, F + 26, 8]] as const) at(y, () => {
      r === 0 && k.shadow(x, F + 26, 50);
      box(x + 1, y - h, 49, 3, "#b08050", 0.3), p(x + 2, y - h + 3, 47, h - 3, tone("#6a4a30", -0.1 - r * 0.08)), [4, 22, 44].forEach((d) => p(x + d, y - h + 3, 2, h - 3, "#8a6040"));
      for (let q = 0; q < 4; q += 1) bucket(x + 1 + q * 12, y - h, Math.floor(grain(q, r, i + (v.seed % 23)) * 40), 17);
    });
    // piante appese al soffitto
    const X = x + 24;
    line(X, 0, X - 5, 14, "#c8b088"), line(X, 0, X + 5, 14, "#c8b088"), p(X - 6, 14, 13, 6, "#b0583a"), p(X - 6, 14, 13, 1, "#d8785a");
    for (let q = 0; q < 9; q += 1) { const L = 6 + ((q * 7 + i * 3) % 15); for (let j = 0; j < L; j += 1) { const a = X - 7 + q * 1.8 + Math.sin(j / 3 + q) * 1.4; p(a, 15 + j, 1, 1, j % 3 ? "#3f9a58" : "#6ac070"), j % 3 === 1 && p(a + (q % 2 ? 1 : -1), 15 + j, 1, 1, "#2c7a48"); } }
  });
  // il tavolo da lavoro: carta, spago, forbici, un mazzo a metà
  k.counter(m - 42, F + 24, 84, { c: "#7a9a80", top: "#e8dcc0", h: 19 });
  at(F + 24, () => {
    const T = F + 5;
    s.tube(m - 38, T - 7, 22, 6, "#d8b080"), p(m - 38, T - 7, 2, 6, "#a87c50"), p(m - 17, T - 3, 14, 3, "#e0c090"), p(m - 14, T - 4, 10, 1, "#f0d8b0");
    for (let i = 0; i < 7; i += 1) line(m + 1, T - 1, m + 10 + (i % 3), T - 9 + i, "#3c8a4c"), disc(m + 12 + (i % 3) * 2, T - 9 + i, 1, 1, PET[(i + v.seed) % 8]!);
    p(m - 2, T - 4, 6, 4, "#f4ecd8"), p(m, T - 3, 1, 2, "#c83a3a"), line(m + 20, T - 1, m + 26, T - 4, "#c8ccd8"), line(m + 20, T - 4, m + 26, T - 1, "#c8ccd8"), disc(m + 19, T - 1, 1, 1, "#c83a3a"), disc(m + 19, T - 4, 1, 1, "#c83a3a");
    p(m + 31, T - 9, 8, 9, "#3a8a9a"), p(m + 31, T - 9, 1, 9, "#7ac8d8"), line(m + 39, T - 6, m + 45, T - 11, "#3a8a9a"), s.ring(m + 34, T - 11, 3, 2, "#2c6a7a");
  });
  // una farfalla è entrata dalla porta
  live.push((t) => { const x = m + Math.sin(t / 2100) * 46 + Math.sin(t / 700) * 8; const y = 50 + Math.sin(t / 1300) * 18; const o = Math.floor(t / 90) % 2; p(x, y, 1, 2, "#22161a"), p(x - (o ? 2 : 1), y - 1, o ? 2 : 1, 2, "#ffb84a"), p(x + 1, y - 1, o ? 2 : 1, 2, "#ff8a3a"); });
  lit && k.hang(m - 26, 40, "cup", "#fff0c8", 0.5, "#e8e4d8"), lit && k.hang(m + 26, 40, "cup", "#fff0c8", 0.5, "#e8e4d8"), k.dust(m - 50, 20, 100, 90, 20);
  k.spot(m - 8, F + 12, "stand", 1, { coat: "grembiule" }), k.spot(m - 26, F + 37, "stand", 1), k.spot(m + 22, F + 38, "carry", -1), k.spot(m + 40, F + 37, "phone", -1);
  void g;
};

export const barbiere: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line, text } = k;
  const [w1, seat] = one(v, [["#a8c0b8", "#a82c34"], ["#c8b098", "#2c5a7a"], ["#98a8c0", "#2f6a4a"]] as const);
  k.amb("#fff0dc", 0.48, "#e8dcd0", 0.46), k.plaster(w1, F, 0.04), k.tiles("#e8e8e0", 60, F, 5, "#e8e8e0"), p(0, 58, k.W, 2, "#c83a3a"), k.cornice("#e8e4d8", 5), k.skirt("#3a3c48", 4), k.floor("check", "#e4e4dc", "#2c2c38", "#f0f0e8", 0.36);
  /** Uno specchio con le lampadine: dentro, la parete di fronte e chi si siede. */
  const mirror = (x: number) => {
    box(x, 12, 46, 40, "#d8dce4", 0.35), s.self = lit ? 70 : 10, s.fade(x + 3, 15, 40, 22, "#6a94a4", "#4a7484", 5), s.fade(x + 3, 37, 40, 12, "#3a5a68", "#2a4450", 4), p(x + 3, 36, 40, 1, "#a84a4a"), s.self = 0;
    p(x + 7, 19, 13, 11, "#3a5a68"), p(x + 8, 20, 11, 9, "#8ac0d8"), p(x + 13, 20, 1, 9, "#3a5a68"), p(x + 8, 24, 11, 1, "#3a5a68"), p(x + 33, 19, 7, 10, "#8a6a4c"), p(x + 34, 20, 5, 6, "#c8a070");
    if (lit) disc(x + 25, 34, 4, 5, "#c89878"), p(x + 21, 28, 9, 4, "#4a2c20"), p(x + 21, 31, 1, 4, "#4a2c20"), p(x + 17, 40, 17, 9, "#c8d4d8"), p(x + 24, 39, 3, 2, "#c89878"), p(x + 17, 40, 17, 1, "#e8f4f8");
    s.veil(x + 6, 15, 4, 34, "#ffffff", 0.18), s.veil(x + 12, 15, 1, 34, "#ffffff", 0.18);
    for (let i = 0; i < 7; i += 1) for (const [X, Y] of [[x + 1 + i * 7, 13], ...(i < 5 ? [[x + 1, 14 + i * 8], [x + 43, 14 + i * 8]] : [])] as [number, number][]) g(X, Y, 2, 2, lit ? "#fff4d0" : "#a8a498", lit ? 255 : 0);
    lit && s.lamp(x + 23, 26, 44, "#fff0d0", 0.34);
    box(x - 2, 54, 50, 4, "#f0ece4", 0.3), p(x - 2, 58, 50, 1, "#6a7080");
    [["#3a72c0", 2], ["#3f9a58", 7], ["#d8dce8", 12], ["#c88434", 17], ["#d84a6a", 34], ["#e8d050", 39]].forEach(([c, d]) => (p(x + Number(d), 46, 4, 8, String(c)), p(x + Number(d), 46, 1, 8, tone(String(c), 0.45)), p(x + Number(d) + 1, 44, 2, 2, "#c8ccd8"))), p(x + 24, 50, 7, 4, "#c8dce8"), p(x + 25, 47, 1, 4, "#8a5a34"), p(x + 28, 46, 1, 5, "#c83a3a");
  };
  /** La poltrona: pelle, cromo, poggiapiedi. */
  const seatAt = (x: number, y: number, d: number) => at(y - 1, () => {
    const X = (i: number, w: number) => x + (d > 0 ? i : -i - w + 1);
    s.drop(x, y, 12, 4, 0.6), p(x - 6, y - 2, 13, 2, "#c8ccd8"), p(x - 1, y - 7, 3, 6, "#e8ecf4"), box(x - 9, y - 12, 19, 5, seat, 0.3), box(X(-10, 5), y - 27, 5, 16, seat, 0.3), box(X(-9, 5), y - 31, 5, 5, tone(seat, 0.1), 0.3), p(X(-7, 15), y - 16, 15, 2, "#e8ecf4"), p(X(-7, 15), y - 14, 15, 1, "#8a90a0"), line(X(8, 1), y - 7, X(12, 1), y - 3, "#c8ccd8"), p(X(10, 6), y - 3, 6, 2, "#c8ccd8");
  });
  for (const [i, x] of [[0, m - 56], [1, m + 10]] as const) mirror(x), seatAt(x + 22, F + 27, i ? -1 : 1);
  // l'insegna che gira, fra i due specchi
  at(F, () => { p(m - 4, 10, 9, 3, "#c8ccd8"), p(m - 4, 50, 9, 3, "#c8ccd8"), p(m - 3, 13, 7, 37, "#e8ecf4"), disc(m, 9, 2, 2, "#ffd23d"); });
  live.push((t) => { for (let y = 0; y < 37; y += 1) for (let x = 0; x < 7; x += 1) { const z = Math.floor((x * 1.2 + y + t / 90) / 4) % 4; g(m - 3 + x, 13 + y, 1, 1, tone(["#f0f0ec", "#d83a44", "#f0f0ec", "#3a62c0"][z]!, x < 1 ? -0.3 : x === 2 ? 0.3 : x > 5 ? -0.4 : 0), lit ? 190 : 0); } });
  lit && s.lamp(m, 32, 26, "#ffffff", 0.35);
  // capelli per terra, e la scopa
  const q = rnd(v.seed + 3);
  for (let i = 0; i < 22; i += 1) p(m - 48 + q() * 100, F + 24 + q() * 12, 2, 1, ["#3a241c", "#c8a050", "#5a3a28", "#8a2c1c"][i % 4]!);
  sides(66, 58, (x, i) => {
    if (i % 2 === 0) {
      k.seats(x + 8, F + 14, 3, seat), k.poster(x + 10, 16, 16, 22, "#e8c890", 1), k.poster(x + 30, 18, 14, 20, "#a8d0c8", 2), k.table(x + 46, F + 28, 12, "#5a5e6c", 9), at(F + 28, () => [0, 1, 2].forEach((d) => p(x + 47 + (d % 2), F + 18 - d, 9, 1, ["#e05a8a", "#4ac0c8", "#ffd23d"][d]!)));
      k.spot(x + 13, F + 13, "read", 1), k.spot(x + 37, F + 13, "sit", -1);
    } else {
      at(F + 6, () => { k.shadow(x + 10, F + 6, 34), box(x + 8, F - 20, 38, 27, "#6a4a38", 0.35), box(x + 7, F - 22, 40, 4, "#e8e4dc", 0.35), disc(x + 27, F - 20, 11, 2, "#8ab4c4"), p(x + 17, F - 21, 21, 1, "#5a7a8a"), p(x + 26, F - 30, 2, 8, "#c8ccd8"), p(x + 26, F - 30, 6, 2, "#c8ccd8"), box(x + 11, F - 15, 15, 19, "#7a5642", 0.25), box(x + 28, F - 15, 15, 19, "#7a5642", 0.25), p(x + 23, F - 7, 1, 4, "#e0b850"), p(x + 30, F - 7, 1, 4, "#e0b850"), [[12, "#3f9a58"], [40, "#c88434"]].forEach(([d, c]) => (p(x + Number(d), F - 28, 3, 6, String(c)), p(x + Number(d) + 1, F - 30, 1, 2, "#e8ecf4"))); });
      k.win(x + 12, 16, 30, 34, { c: "#e8e4d8", seed: i + 2, blinds: true }), at(F + 20, () => { line(x + 50, F + 18, x + 46, F - 24, "#c89458", 2), p(x + 46, F + 16, 10, 4, "#d8b050"); });
    }
  });
  lit && (s.lamp(m - 33, 60, 50, "#ffe8c8", 0.3), s.lamp(m + 33, 60, 50, "#ffe8c8", 0.3));
  k.spot(m - 14, F + 24, "brush", -1, { coat: "camice" }), k.spot(m - 34, F + 25, "chair", 1, {}, 9), k.spot(m + 32, F + 25, "chair", -1, {}, 9), k.spot(m + 58, F + 32, "stand", -1);
  void text;
};

export const farmacia: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, text, line } = k;
  const ac = one(v, ["#1f9a5a", "#1f8a9a", "#3a7ac8"]);
  k.amb("#ecfff8", 0.56, "#dcece8", 0.52), k.tiles("#e4ece8", 0, F, 9, "#dce6e2"), p(0, 8, k.W, 4, ac), p(0, 8, k.W, 1, tone(ac, 0.4)), k.skirt("#8aa8a0", 4), k.floor("check", "#e8f0ec", "#b8d0c8", "#f4f8f6", 0.4);
  // la croce verde: cerchi di luce che si allargano
  at(F, () => { box(m - 15, 14, 31, 31, "#14281f", 0.3); });
  live.push((t) => {
    for (let y = 0; y < 27; y += 1) for (let x = 0; x < 27; x += 1) {
      const a = Math.abs(x - 13);
      const b = Math.abs(y - 13);
      if (!((a < 5 && b < 13) || (b < 5 && a < 13)) || (x + y) % 2) continue;
      const d = Math.max(a, b);
      g(m - 13 + x, 16 + y, 1, 1, !lit ? "#1a4a30" : Math.floor(t / 130) % 16 === d || Math.floor(t / 130) % 16 === d + 1 ? "#d8ffe8" : "#2ae07a");
    }
  });
  lit && s.lamp(m, 29, 42, "#4affa0", 0.6);
  // scaffali bianchi pieni di scatoline tutte in fila
  const shelf = (x: number, w: number, z: number) => at(F + 2, () => {
    k.shadow(x, F + 3, w), box(x, 16, w, F - 14, "#f0f4f2", 0.25), p(x, 14, w, 3, ac), p(x, 14, w, 1, tone(ac, 0.4));
    for (let r = 0; r < 6; r += 1) {
      const y = 28 + r * 11;
      p(x + 2, y - 9, w - 4, 9, "#c0d0cc"), p(x + 2, y - 9, w - 4, 1, "#98b0a8"), p(x + 1, y, w - 2, 2, "#f8fcfa"), p(x + 1, y + 1, w - 2, 1, "#a8bcb4");
      const c = [ac, "#e8584a", "#f0a83a", "#4a7ad8", "#c85aa8", "#e8e8f0"][(r * 2 + z + v.seed) % 6]!;
      const c2 = [ac, "#e8584a", "#f0a83a", "#4a7ad8", "#c85aa8", "#7ac0b8"][(r + z * 3 + 1) % 6]!;
      for (let i = 0; i * 4 < w - 7; i += 1) { if (grain(i, r, z) < 0.08) continue; const d = i * 4 < w * 0.55 ? c : c2; const h = i * 4 < w * 0.55 ? 6 : 7; p(x + 3 + i * 4, y - h, 3, h, "#f8f8f4"), p(x + 3 + i * 4, y - h + 1, 3, 2, d), p(x + 5 + i * 4, y - h, 1, h, tone(d, -0.2)); }
    }
  });
  shelf(m - 62, 42, 1), shelf(m + 20, 42, 4);
  k.door(m - 9, F, "#c8dcd4", { w: 18, h: 40, glass: true });
  sides(64, 48, (x, i) => {
    if (i % 4 < 2) shelf(x + 2, 44, i + 7);
    else k.win(x + 6, 18, 34, 38, { c: "#e8f0ec", blinds: true, seed: i }), k.seats(x + 6, F + 12, 3, ac), k.spot(x + 12, F + 11, "sit", 1);
    if (i === 0) at(F + 26, () => { const X = x + 14; k.shadow(X, F + 26, 14), box(X, F + 21, 16, 5, "#c8ccd8", 0.3), p(X + 6, F - 16, 4, 38, "#e8ecf4"), p(X + 9, F - 16, 1, 38, "#a8b0c0"), disc(X + 8, F - 20, 8, 8, "#c83a3a"), disc(X + 8, F - 20, 6, 6, "#f8f8f0"); }), live.push((t) => { const a = -1.2 + Math.sin(t / 900) * 0.08; line(x + 22, F - 20, x + 22 + Math.round(Math.cos(a) * 5), F - 20 + Math.round(Math.sin(a) * 5), "#c83a3a"); }), k.spot(x + 22, F + 24, "stand", -1, {}, 4);
    if (i === 1) at(F + 26, () => { const X = x + 16; k.shadow(X, F + 26, 18), box(X, F - 6, 18, 32, "#f0f4f2", 0.25); for (let r = 0; r < 4; r += 1) p(X + 1, F - 4 + r * 7, 16, 6, "#b8ccc4"), [0, 1, 2, 3].forEach((q) => p(X + 2 + q * 4, F - 2 + r * 7, 3, 4, ["#ffd23d", "#ff8ab0", "#7ac8ff", "#a8e08a"][(q + r) % 4]!)); });
  });
  // il banco, col computer delle ricette e i lecca lecca per i coraggiosi
  k.counter(m - 52, F + 25, 104, { c: "#dce8e4", top: "#ffffff", h: 20, kind: "steel" });
  at(F + 25, () => {
    const T = F + 5;
    p(m - 52, F + 14, 104, 3, ac), k.crt(m - 44, T, "#7af0c0", { w: 18, h: 14, kind: "table", seed: 6 }), k.keys(m - 25, T, 11), p(m - 8, T - 3, 13, 3, "#f8f8f4"), p(m - 6, T - 2, 9, 1, ac);
    disc(m + 16, T - 6, 4, 5, "#c8dce8"), p(m + 13, T - 11, 7, 2, "#e8ecf4"), [["#e8584a", 13], ["#ffd23d", 15], ["#4a7ad8", 17], ["#c85aa8", 19]].forEach(([c, d], i) => p(m + Number(d), T - 5 + (i % 3), 2, 2, String(c)));
    p(m + 28, T - 8, 1, 8, "#c0a060"), p(m + 22, T - 9, 13, 1, "#e0c070"), p(m + 20, T - 6, 5, 1, "#e0c070"), p(m + 32, T - 6, 5, 1, "#e0c070"), p(m + 26, T - 1, 5, 1, "#a88448"), p(m + 42, T - 7, 6, 7, ac), p(m + 43, T - 5, 4, 2, "#f8f8f4");
  });
  if (lit) k.digits(m - 7, 3, (t) => (Math.floor(t / 4000) % 2 ? `${Math.floor(k.hour)}:${String(Math.floor((k.hour % 1) * 60)).padStart(2, "0")}` : "21"), "#ff5a4a");
  k.hang(m - 36, 10, "tube", "#f0fff8", 0.5), k.hang(m + 36, 10, "tube", "#f0fff8", 0.5);
  k.spot(m - 2, F + 13, "stand", 1, { coat: "camice" }), k.spot(m - 26, F + 38, "stand", 1), k.spot(m + 24, F + 37, "phone", -1), k.spot(m + 46, F + 12, "carry", -1, { coat: "camice" });
  void text, void mix;
};
