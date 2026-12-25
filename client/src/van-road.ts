// La strada vista da dietro il furgone: righe che si allargano verso chi guarda, curve, e ai lati quello che cresce davvero in quel
// paesaggio. Le cose sono cartoncini dipinti una volta e ingranditi mentre arrivano. Tutto viene dalla stessa simulazione del server.
import { objAt, curveAt, TRACK, type DriveSpec, type DriveState, type Track } from "../../shared/van.ts";
import type { Land } from "../../shared/travel.ts";
import { EMPTY } from "./figure.ts";
import { bayer, grain, hash, mix, Pix, skyAt, smooth, snap, tone, type C, type Sky } from "./pix.ts";
import { falling } from "./street-art.ts";
import { biomeOf, nearThing, sceneEnv } from "./travel-land.ts";
import { hexOf, PAT, type Livery } from "./van-art.ts";
import { loneRear } from "./van-press.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const ROAD_W = 480;
export const ROAD_H = 200;
const HO = 86; // l'orizzonte
const Z0 = 9; // quanto è lontano il bordo basso dello schermo
const HALF = 214; // mezza carreggiata sul bordo basso
const FARZ = 260;

// ------------------------------------------------------------------ i cartoncini
type Card = { w: number; h: number; /** dove poggia */ ax: number; ay: number; c: Uint32Array; lit: Uint8Array; /** pixel del disegno per mezza carreggiata */ per: number };
const cards = new Map<string, Card>();
function card(key: string, w: number, h: number, per: number, draw: (s: Pix, x: number, y: number) => void): Card {
  let q = cards.get(key);
  if (q) return q;
  if (cards.size > 260) cards.clear();
  const s = new Pix(w, h);
  s.a.fill(EMPTY);
  draw(s, Math.floor(w / 2), h - 2);
  q = { w, h, ax: Math.floor(w / 2), ay: h - 2, c: s.a, lit: s.e, per };
  cards.set(key, q);
  return q;
}
const roadside = (land: Land, i: number, snow: boolean): Card => {
  const l = biomeOf(land).big, z = hash(`${land}${i}`) >>> 4;
  const list = l.length ? l : ([["scogli", 1]] as [string, number][]);
  let k = ((z % 997) / 997) * list.reduce((n, x) => n + x[1], 0);
  const kind = (list.find((x) => (k -= x[1]) < 0) ?? list[0]!)[0];
  return card(`${kind}${z % 5}${snow}`, 110, 84, 66, (s, x, y) => nearThing(sceneEnv(s, skyAt(12, "sereno"), z % 5, snow), kind, x - 10, y, z % 5, null));
};
const house = (city: string, i: number, dark: boolean): Card => card(`casa${city}${i % 6}${dark}`, 96, 96, 60, (s, x, y) => nearThing(sceneEnv(s, skyAt(dark ? 22 : 12, "sereno"), i, false), "palazzo", x - 18, y - 4, (hash(city + (i % 6)) >>> 4) % 97, city));
const CARS = ["#c83a40", "#3a6ab0", "#e8e4d8", "#4a8a5a", "#e0b040", "#6a4a8a", "#3a3e4c", "#d87a3c", "#7ab0b8"];
const autoRear = (z: number): Card => card(`auto${z % 9}`, 60, 46, 62, (s, x, y) => {
  const c = CARS[z % 9]!;
  s.p(x - 21, y - 7, 7, 8, "#15161e"), s.p(x + 14, y - 7, 7, 8, "#15161e");
  s.box(x - 24, y - 21, 48, 16, c, 0.26), s.p(x - 24, y - 21, 48, 2, tone(c, 0.35)), s.p(x - 23, y - 6, 46, 3, "#b8c0cc"), s.p(x - 23, y - 6, 46, 1, "#f4f8ff");
  for (let j = 0; j < 15; j += 1) { const w = 21 - j * 0.42; s.p(x - w, y - 22 - j, w * 2, 1, j > 12 ? tone(c, 0.3) : c); if (j > 1 && j < 12) s.p(x - w + 3, y - 22 - j, w * 2 - 6, 1, tone("#3a5268", j * 0.03)); }
  s.g(x - 23, y - 17, 7, 6, "#ff3a44", 170), s.g(x + 16, y - 17, 7, 6, "#ff3a44", 170), s.p(x - 16, y - 17, 3, 6, "#ffb040"), s.p(x + 13, y - 17, 3, 6, "#ffb040"), s.p(x - 7, y - 14, 14, 5, "#f0ead0"), s.p(x - 5, y - 12, 10, 1, "#2a2c38");
  if (z % 4 === 0) s.box(x - 14, y - 44, 28, 7, "#8a5a38", 0.3), s.p(x - 8, y - 44, 1, 7, "#d8b880"), s.p(x + 7, y - 44, 1, 7, "#d8b880");
});
const autoFront = (z: number): Card => card(`contro${z % 9}`, 60, 46, 62, (s, x, y) => {
  const c = CARS[(z + 4) % 9]!;
  s.p(x - 21, y - 7, 7, 8, "#15161e"), s.p(x + 14, y - 7, 7, 8, "#15161e");
  s.box(x - 24, y - 20, 48, 15, c, 0.26), s.p(x - 24, y - 20, 48, 2, tone(c, 0.35)), s.p(x - 13, y - 15, 26, 6, "#22242e"); for (let i = 0; i < 7; i += 1) s.p(x - 12 + i * 4, y - 15, 1, 6, "#8a929e");
  for (let j = 0; j < 15; j += 1) { const w = 20 - j * 0.42; s.p(x - w, y - 21 - j, w * 2, 1, j > 12 ? tone(c, 0.3) : c); if (j > 0 && j < 12) s.p(x - w + 2, y - 21 - j, w * 2 - 4, 1, tone("#6a9ab8", j * 0.02)); }
  s.disc(x - 8, y - 26, 3, 3, "#d8a888"), s.p(x - 11, y - 30, 7, 2, "#3a2a24"), s.p(x - 23, y - 6, 46, 3, "#b8c0cc");
  s.self = 255, s.disc(x - 18, y - 13, 4, 4, "#fff4c8"), s.disc(x + 18, y - 13, 4, 4, "#fff4c8"), s.disc(x - 18, y - 13, 2, 2, "#ffffff"), s.disc(x + 18, y - 13, 2, 2, "#ffffff"), s.self = 0;
});
const truck = (z: number): Card => card(`camion${z % 6}`, 72, 74, 66, (s, x, y) => {
  const c = ["#c8d0d8", "#d8a040", "#4a7a9a", "#a84a3c", "#5a8a6a", "#8a6aa0"][z % 6]!;
  for (const X of [-25, 15]) s.p(x + X, y - 9, 10, 10, "#15161e");
  s.box(x - 28, y - 68, 56, 58, c, 0.22), s.p(x - 28, y - 68, 56, 2, tone(c, 0.4)), s.p(x, y - 66, 1, 54, tone(c, -0.4));
  for (const X of [-10, -4, 4, 10]) s.p(x + X, y - 64, 1, 50, "#8a929e"); for (let j = 0; j < 4; j += 1) s.p(x - 27, y - 60 + j * 13, 54, 1, tone(c, -0.18));
  s.disc(x - 14, y - 46, 8, 8, "#fffaf0"), [() => s.disc(x - 14, y - 46, 4, 4, "#c83a4a"), () => s.p(x - 18, y - 49, 9, 6, "#3a6ab0"), () => s.line(x - 19, y - 42, x - 10, y - 50, "#3a8a4a", 3)][z % 3]!();
  s.p(x - 28, y - 11, 56, 4, "#2a2c38"), s.g(x - 27, y - 14, 6, 4, "#ff3a44", 170), s.g(x + 21, y - 14, 6, 4, "#ff3a44", 170); for (let i = 0; i < 9; i += 1) s.p(x - 18 + i * 4, y - 10, 2, 2, i % 2 ? "#ffd23d" : "#e04a3a");
});
const BEAST: Record<string, [rows: string[], key: Record<string, C>]> = {
  pecora: [["..wwwwwww...", ".wwwwwwwwwkk", "wwwwwwwwwkkk", "wwwwwwwwwwk.", ".wwwwwwwww..", "..k.k..k.k..", "..k.k..k.k.."], { w: "#f0ece0", k: "#3a3438" }],
  cervo: [["........h.h.", "........hhh.", ".........bb.", "bbbbbbbbbbbb", "bbbbbbbbb...", "wbbbbbbbb...", ".b.b...b.b..", ".b.b...b.b..", ".b.b...b.b.."], { b: "#a8703c", h: "#e0c8a0", w: "#fff4e0" }],
  capra: [["........h...", ".........hh.", "ggggggggggg.", "gggggggggg..", "ggggggggg...", ".g.g...g.g..", ".g.g...g.g.."], { g: "#c8b8a0", h: "#5a4a3c" }],
  oca: [["......ww..", "......wwoo", "......w...", ".wwwwww...", "wwwwwww...", ".wwwww....", "...o.o...."], { w: "#ffffff", o: "#ff9a3c" }],
  pinguino: [["..kkk..", ".kkkko.", ".kwww..", "kkwwwk.", "kkwwwk.", ".kwww..", ".oo.oo."], { k: "#22242e", w: "#fffaf0", o: "#ffb03c" }],
};
const beast = (land: Land, z: number): Card => { const l: string[] = land === "ghiaccio" ? ["pinguino", "cervo"] : land === "taiga" ? ["cervo"] : land === "alpi" || land === "deserto" || land === "savana" ? ["capra"] : land === "risaie" || land === "costa" || land === "mare" || land === "isole" ? ["oca"] : ["pecora", "cervo", "oca"]; const k = l[z % l.length]!; return card(`b${k}`, 44, 36, 66, (s, x, y) => { const [r, c] = BEAST[k]!; r.forEach((row, j) => [...row].forEach((q, i) => q !== "." && s.p(x - row.length * 1.5 + i * 3, y - r.length * 3 + j * 3, 3, 3, tone(c[q]!, j === 0 ? 0.14 : j > r.length - 3 ? -0.14 : 0)))); }); };
const works = (): Card => card("cantiere", 54, 44, 66, (s, x, y) => { for (const X of [-20, 17]) s.p(x + X, y - 26, 3, 26, "#c8ccd8"), s.p(x + X - 3, y - 1, 9, 2, "#5a5e6a"); for (let i = 0; i < 46; i += 1) s.p(x - 23 + i, y - 26, 1, 9, Math.floor((i + 3) / 6) % 2 ? "#fffaf0" : "#e8502c"); s.p(x - 23, y - 26, 46, 1, "#ffb090"), s.g(x - 20, y - 33, 6, 6, "#ffb42a", 255), s.g(x + 15, y - 33, 6, 6, "#ffb42a", 255); });
const post = (): Card => card("cartolina", 36, 46, 62, (s, x, y) => { s.self = 235, s.box(x - 13, y - 36, 26, 18, "#fffaf0", 0.16), s.p(x - 11, y - 34, 14, 14, "#5ac0e8"), s.disc(x - 3, y - 30, 2, 2, "#ffe070"), s.p(x - 11, y - 25, 14, 5, "#5aa860"), s.p(x + 7, y - 34, 4, 5, "#e04a5a"), s.p(x + 5, y - 26, 6, 1, "#8a90a0"), s.p(x + 5, y - 23, 6, 1, "#8a90a0"), s.self = 0; });
const sign = (n: number): Card => card(`lim${n}`, 30, 54, 66, (s, x, y) => { s.p(x - 1, y - 34, 2, 34, "#a8b0bc"), s.disc(x, y - 40, 10, 10, "#d82a34"), s.disc(x, y - 40, 7, 7, "#ffffff"); const D: Record<string, string[]> = { "5": ["###", "#..", "###", "..#", "###"], "7": ["###", "..#", ".#.", ".#.", ".#."], "0": ["###", "#.#", "#.#", "#.#", "###"] }; [...String(n)].forEach((d, i) => D[d]!.forEach((r, j) => [...r].forEach((c, k) => c === "#" && s.p(x - 4 + i * 5 + k, y - 42 + j, 1, 1, "#16171f")))); });

// ------------------------------------------------------------------ il furgone, da dietro
/** Le misure del retro: mezza larghezza, altezza, quanto è tondo in alto. */
const REAR: Record<string, [hw: number, h: number, round: number]> = { pagnotta: [28, 56, 6], calabrone: [23, 50, 5], lumaca: [29, 58, 9], sorbetto: [28, 56, 3], espresso: [30, 64, 5], sirena: [30, 62, 4], stambecco: [30, 56, 3], silenzio: [30, 56, 12] };
export function vanRear(v: Livery, brake: boolean): Card {
  return card(`van${JSON.stringify([v.model, v.paint, Math.round(v.dirt / 12)])}${brake}`, 84, 104, 1, (s, x, y) => {
    const [hw, H, R] = REAR[v.model]!, B = hexOf(v.paint.body), T = hexOf(v.paint.trim), f = PAT[v.paint.pattern];
    const body = { L: hw * 2, belt: 34, skirt: 8 } as never;
    s.p(x - hw + 3, y - 10, 9, 11, "#15161e"), s.p(x + hw - 12, y - 10, 9, 11, "#15161e"); for (let j = 0; j < 5; j += 1) s.p(x - hw + 3, y - 9 + j * 2, 9, 1, "#2a2c36"), s.p(x + hw - 12, y - 9 + j * 2, 9, 1, "#2a2c36");
    if (v.model === "calabrone") s.p(x - 4, y - 9, 8, 9, "#15161e");
    for (let h = 7; h < H; h += 1) {
      const e = h > H - R ? Math.round(R - Math.sqrt(Math.max(0, R * R - (h - H + R) ** 2))) : 0;
      for (let i = -hw + e; i < hw - e; i += 1) {
        const q = f(i + hw, h, body, B, T), g = typeof q === "object";
        const k = h > H - 2 ? 0.34 : i < -hw + e + 2 ? 0.16 : i > hw - e - 4 ? -0.26 : h < 13 ? -0.3 : h < 20 ? -0.1 : 0;
        let c = tone(g ? q.glow : q, g ? 0 : k);
        if (grain(i, h, 6) * 0.5 + smooth(i, h, 6, 3) * 0.5 < (v.dirt / 100) * (1.2 - h / H)) c = mix(c, "#6a4e34", 0.55);
        g ? s.g(x + i, y - h, 1, 1, c) : s.p(x + i, y - h, 1, 1, c);
      }
    }
    // due ante, i vetri, le cerniere, la targa
    s.p(x, y - H + 4, 1, H - 13, tone(B, -0.5)), s.p(x + 1, y - H + 4, 1, H - 13, tone(B, 0.2));
    const wy = y - H + 8, wh = Math.min(17, H * 0.29);
    for (const d of [-1, 1]) { const X = d < 0 ? x - hw + 7 : x + 4, w = hw - 11; s.p(X - 1, wy - 1, w + 2, wh + 2, "#1c202c"); for (let j = 0; j < wh; j += 1) for (let i = 0; i < w; i += 1) s.p(X + i, wy + j, 1, 1, tone("#5a88a4", 0.12 - (j / wh) * 0.34 + ((i + j) % 13 < 3 ? 0.26 : 0))); s.p(d < 0 ? x - hw : x + hw - 2, y - H + 14, 2, 5, "#b8c0cc"), s.p(d < 0 ? x - hw : x + hw - 2, y - 24, 2, 5, "#b8c0cc"); }
    s.p(x + 3, y - 30, 2, 6, "#e8ecf4"), s.p(x - 9, y - 15, 18, 6, "#f4ecc8"), s.p(x - 7, y - 13, 14, 2, "#2a2c38");
    s.p(x - hw - 1, y - 9, hw * 2 + 2, 4, v.model === "silenzio" ? "#3a4458" : "#b8c0cc"), s.p(x - hw - 1, y - 9, hw * 2 + 2, 1, v.model === "silenzio" ? "#8ab0c8" : "#ffffff");
    for (const d of [-1, 1]) { const X = d < 0 ? x - hw + 1 : x + hw - 6; s.g(X, y - 23, 5, 8, brake ? "#ff5a5a" : "#b8283a", brake ? 255 : 150), s.g(X, y - 21, 5, 2, brake ? "#ffd0c0" : "#e04a50", brake ? 255 : 150), s.p(X, y - 26, 5, 3, "#f0a030"); }
    v.stickers.slice(0, 20).forEach((c, i) => { const z = hash(c) >>> 4; s.p(x - hw + 7 + (i % 5) * 4, y - H + 28 + Math.floor(i / 5) * 4, 3, 3, ["#ff5a6a", "#ffd23d", "#4ac8ff", "#7ae07a", "#ff9ad8", "#f4f4f4", "#ff9a3c", "#b08aff"][z % 8]!); });
    const top = y - H;
    if (v.model === "pagnotta") for (const [i, w] of [[-18, 14], [-2, 18]] as const) s.box(x + i, top - 7, w, 8, "#c89a5c", 0.25), s.p(x + i + 1, top - 9, w - 2, 2, "#e8b870");
    if (v.model === "lumaca") { for (let i = -20; i <= 20; i += 1) s.p(x + i, top - 9, 1, 10, Math.floor((i + 40) / 5) % 2 ? "#e8dcc0" : "#c84a4a"); s.p(x - 22, top - 11, 44, 3, tone(T, 0.1)); for (let j = 0; j < 6; j += 1) s.p(x - 22, y - 44 + j * 6, 8, 1, "#e8ecf4"); }
    if (v.model === "sorbetto") { for (let j = 0; j < 14; j += 1) { const w = 1 + j * 0.45; for (let i = -w; i <= w; i += 1) s.dot(x + i, top - 1 - j, Math.round(i + j) % 4 === 0 ? "#a8682c" : "#e8b060"); } s.ball(x - 5, top - 18, 6, "#ff9ab8"), s.ball(x + 5, top - 18, 6, "#a8e0c0"), s.ball(x, top - 24, 6, "#fff0d0"), s.disc(x, top - 31, 2, 2, "#d82a3c"); }
    if (v.model === "espresso") for (const [i, r] of [[-14, 7], [2, 9], [17, 6]] as const) s.ball(x + i, top - 5, r * 0.72, "#b89a6c");
    if (v.model === "sirena") s.p(x - 18, top - 2, 36, 3, "#3a3e4a"), s.p(x - 16, top - 8, 12, 6, "#3a7ae0"), s.p(x + 4, top - 8, 12, 6, "#e04a5a");
    if (v.model === "stambecco") s.disc(x + 7, y - 27, 11, 11, "#17181f"), s.disc(x + 7, y - 27, 6, 6, tone(B, -0.2)), s.p(x - 28, top - 5, 56, 1, "#2c2e38"), s.box(x - 22, top - 12, 11, 10, "#c83a30", 0.3), s.tube(x - 6, top - 11, 26, 8, "#8a6a48");
    if (v.model === "silenzio") s.g(x - hw + 5, y - 31, hw * 2 - 10, 2, brake ? "#ff8aa0" : T, 220);
    if (v.model === "calabrone") { for (let i = -22; i <= 22; i += 1) s.p(x + i, top + 3 - Math.round((1 - (i / 22) ** 2) * 6), 1, 17, tone("#7a8a6c", Math.sin(i / 3) * 0.14)); s.p(x - 23, top + 20, 46, 2, tone(T, 0.2)); }
  });
}

// ------------------------------------------------------------------ l'immagine
let S: Pix | null = null;
let back: { key: string; a: Uint32Array; far: Float32Array } | null = null;
/** Il fondale: cielo, sole o luna, profilo lontano, largo due schermi perché in curva scorre. */
function backdrop(q: DriveSpec, land: Land, sky: Sky): NonNullable<typeof back> {
  const key = `${land}${q.hour.toFixed(1)}${q.sky}${q.seed}`;
  if (back?.key === key) return back;
  const W = ROAD_W * 2, a = new Uint32Array(W * (HO + 1)), b = biomeOf(land), [lo, hi, sharp, col, cap] = b.far, far = new Float32Array(W);
  const put = (x: number, y: number, c: number) => { a[y * W + ((x % W) + W) % W] = snap(c >> 16, (c >> 8) & 255, c & 255); };
  for (let y = 0; y <= HO; y += 1) for (let x = 0; x < W; x += 1) { const k = y / HO + bayer(x, y) * 0.07; put(x, y, k < 0.55 ? mix(sky.top, sky.mid, k / 0.55) : mix(sky.mid, sky.low, (k - 0.55) / 0.45)); }
  if (!sky.grey) { const sx = 620, hy = sky.night > 0.6 ? 20 : 18 + Math.abs(q.hour - 13) * 6; const r = sky.night > 0.6 ? 7 : 9; for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) if (x * x + y * y <= r * r && hy + y > 0 && hy + y < HO) put(sx + x, Math.round(hy) + y, sky.night > 0.6 ? (Math.hypot(x - 3, y - 2) < 2 ? 0xc8c8b8 : 0xf4f0dc) : 0xfff0b8); if (sky.night > 0.5) for (let i = 0; i < 150; i += 1) put(Math.floor(grain(i, 1, 3) * W), Math.floor(grain(i, 2, 3) * 60), i % 4 ? 0x9aa4d8 : 0xffffff); }
  const c0 = mix(col, sky.low, 0.46 + sky.night * 0.1), c1 = mix(b.mid[1][0]!, sky.near, 0.36 + sky.night * 0.42);
  for (let x = 0; x < W; x += 1) {
    const e = Math.min(1, Math.min(x, W - x) / 40), u = x / 26, n = smooth(u * 10, 0, 17, 5) * 0.6 + (sharp > 0.3 ? Math.abs(((u * 1.7 + grain(Math.floor(u / 2), 4) * 2) % 2) - 1) * 0.5 : smooth(u * 10, 0, 7, 8) * 0.4);
    const h = Math.round((lo + (hi - lo) * n) * 0.92 * e + lo * 0.2); far[x] = h;
    for (let j = 0; j < h; j += 1) { const y = HO - j; const snowy = cap && j > h * 0.66 + grain(x, j) * 5; put(x, y, snowy ? mix("#f4f8ff", sky.low, 0.24 + sky.night * 0.4) : mix(c0, sky.low, Math.max(0, 0.32 - (j / Math.max(1, h)) * 0.4)) ); if (sharp > 0.3 && grain(x >> 1, j >> 1, 2) > 0.72 && !snowy) put(x, y, tone(c0, -0.1)); }
    const m = b.sea ? 0 : Math.round(2 + smooth(x, 3, 19, 6) * (b.mid[0] * 0.55 + 3)); for (let j = 0; j < m; j += 1) put(x, HO - j, tone(c1, j === m - 1 ? 0.14 : (grain(x >> 2, j >> 1, 7) - 0.5) * 0.14));
  }
  return (back = { key, a, far });
}
export const landOf = (q: DriveSpec, s: number): Land => q.lands[Math.max(0, Math.min(q.lands.length - 1, Math.floor((s / TRACK) * q.lands.length)))]!;
const BLIP = 0.0021;
const NOISE = Int8Array.from({ length: 4096 }, (_, i) => Math.round((grain(i & 63, i >> 6, 3) - 0.5) * 17));
const PUD = Uint8Array.from({ length: 16384 }, (_, i) => (smooth(i & 127, i >> 7, 9, 8) > 0.56 ? 1 : 0));
export type RoadScene = { spec: DriveSpec; track: Track; st: DriveState; /** quanto si è fatto fra due passi della simulazione, 0-1 */ frac: number; van: Livery; from: string; to: string; steer: number };
export function drawRoad(g: G, v: RoadScene, t: number) {
  const s = (S ??= new Pix(ROAD_W, ROAD_H)), { spec: q, track: k, st } = v;
  const sky = skyAt(q.hour, q.sky), night = sky.night, snow = q.sky === "neve", wet = q.sky === "pioggia" || q.sky === "temporale";
  const S0 = st.s + (st.end ? 0 : (st.v / 3.6 / 20) * v.frac), out = s.out;
  s.begin(), (s.self = 255);
  const land = landOf(q, S0), bk = backdrop(q, land, sky);
  // la curva davanti: per ogni metro, di quanto si sposta la mezzeria
  const cx = new Float32Array(FARZ + 2);
  let ang = 0;
  for (let z = 1; z <= FARZ + 1; z += 1) (ang += curveAt(k, S0 + z) * BLIP), (cx[z] = cx[z - 1]! + ang);
  let head = 0;
  for (let u = 0; u < S0; u += 25) head += curveAt(k, u) * 3.4;
  const shift = ((Math.round(head) % (ROAD_W * 2)) + ROAD_W * 2) % (ROAD_W * 2), jolt = st.shake ? Math.round(Math.sin(t / 22) * Math.min(3, st.shake)) : 0;
  for (let y = 0; y <= HO; y += 1) for (let x = 0; x < ROAD_W; x += 1) out[y * ROAD_W + x] = bk.a[y * ROAD_W * 2 + ((x + shift) % (ROAD_W * 2))]!;
  const amb = [((sky.light as number) >> 16) / 255, (((sky.light as number) >> 8) & 255) / 255, ((sky.light as number) & 255) / 255].map((c) => c * sky.lightK * (1 - night * 0.42)) as [number, number, number];
  const haze = q.sky === "nebbia" ? 2.6 : snow || wet ? 1.4 : 0.8;
  const low = sky.low as number;
  /** Il colore di una cosa a z metri: la luce del cielo, i fari di notte, la foschia lontano. */
  const lit = (c: number, z: number, beam: number, self: number) => {
    const f = Math.min(0.92, (z / FARZ) ** 1.3 * haze), b = beam * night;
    const ch = (sh: number, i: 0 | 1 | 2) => { const w = (c >> sh) & 255, l = self ? 1 : Math.min(1.15, amb[i] + b * [1, 0.92, 0.74][i]!); return Math.min(255, w * l) * (1 - f) + ((low >> sh) & 255) * f; };
    return snap(ch(16, 0), ch(8, 1), ch(0, 2));
  };
  const sxOf = (x: number, z: number) => { const zz = Math.max(0, Math.min(FARZ, z)), i = Math.floor(zz), c = cx[i]! + (cx[i + 1]! - cx[i]!) * (zz - i); return ROAD_W / 2 + (x - st.x + c) * ((HALF * Z0) / (z + Z0)); };
  const yOf = (z: number) => HO + ((ROAD_H - HO) * Z0) / (z + Z0);
  // il terreno e l'asfalto, riga per riga
  const puddle = mix(0x565965, sky.mid, 0.5) as number, seaC = [0.1, 0.24, 0.38].map((n) => mix("#2f7898", sky.low, n) as number), gl = q.lands.map((l) => biomeOf(l).near).map((nb) => mix(nb[1], "#8a7a60", 0.6) as number), rice = mix(sky.low, "#7ab4bc", 0.4) as number;
  const near = q.lands.map((l) => biomeOf(l).near);
  for (let y = HO + 1; y < ROAD_H; y += 1) {
    const z = Math.min(FARZ, ((ROAD_H - HO) * Z0) / (y - HO) - Z0);
    const w = (HALF * Z0) / (z + Z0), mid = sxOf(0, z), d = S0 + z, band = Math.floor(d / 7) % 2, L = landOf(q, d), nb = near[q.lands.indexOf(L)]!, verge = gl[q.lands.indexOf(L)]!, sea = biomeOf(L).sea;
    const gA = snow ? 0xdce6f2 : (mix(nb[1], nb[2], band ? 0.16 : 0.5) as number), gB = snow ? 0xc4d2e6 : (tone(gA, -0.1) as number);
    const dash = Math.floor(d / 4.5) % 2 === 0;
    for (let x = 0; x < ROAD_W; x += 1) {
      const u = (x - mid) / w, au = Math.abs(u);
      const beam = z < 74 ? Math.max(0, 1 - Math.abs(x - (ROAD_W / 2)) / (60 + (z < 24 ? 130 - z * 2 : 82))) * (1 - z / 74) * 1.7 : 0;
      let c: number;
      if (au < 1.02) {
        c = snow ? (Math.abs(Math.abs(u - 0.31) - 0.26) < 0.07 || Math.abs(Math.abs(u + 0.62) - 0.22) < 0.06 ? 0x5a5e6c : 0xb8c4d6) : band ? 0x5c5f6c : 0x565965;
        if (z < 40 && !snow) { const n = NOISE[((Math.floor(d * 3) & 63) << 6) | (Math.floor(u * 90) & 63)]!; c += n * 0x10101; }
        if (au > 0.95 && au < 0.99) c = 0xe8e4d8; else if (Math.abs(u + 0.31) < 0.022) c = 0xe8c040; else if (dash && Math.abs(u - 0.31) < 0.018) c = 0xe8e4d8;
        if (wet && z < 90 && PUD[((Math.floor(d * 2.1) & 127) << 7) | (Math.floor(u * 40) & 127)]) c = puddle;
        if (au > 0.99) c = 0x3a3c46;
      } else if (sea && u < -1.5) { c = seaC[Math.round(1 + Math.sin(d / 2.3 + t / 620 + x / 23))]!; if (u > -1.6) c = 0xe8dcb0; }
      else if (au < 1.12) c = snow ? 0xaab8cc : verge;
      else { c = NOISE[((Math.floor(d * 1.2) & 63) << 6) | (Math.floor(u * 30) & 63)]! > 2 ? gB : gA; if (L === "risaie" && Math.floor(d / 5) % 3 && Math.floor(u * 2.2) % 2) c = rice; }
      out[y * ROAD_W + x] = lit(c, z, beam, 0);
    }
  }
  // le cose in piedi, da lontano a vicino
  const put = (c: Card, X: number, z: number, o: { flip?: boolean; lift?: number; size?: number } = {}) => {
    const sc = (((HALF * Z0) / (z + Z0)) / c.per) * 0.36 * (o.size ?? 1) * (c.per > 50 ? 1.02 : 1), W = c.w * sc, H = c.h * sc;
    if (W < 1 || H < 1) return;
    const x0 = Math.round(X - c.ax * sc), y0 = Math.round(yOf(z) - c.ay * sc - (o.lift ?? 0) * sc);
    const beam = z < 80 ? Math.max(0, 1 - Math.abs(X - ROAD_W / 2) / 170) * (1 - z / 80) : 0;
    for (let j = Math.max(0, -y0); j < H && y0 + j < ROAD_H; j += 1) for (let i = Math.max(0, -x0); i < W && x0 + i < ROAD_W; i += 1) {
      const a = Math.min(c.w - 1, Math.floor(i / sc)), p = Math.min(c.h - 1, Math.floor(j / sc)) * c.w + (o.flip ? c.w - 1 - a : a), n = c.c[p]!;
      if (n === EMPTY) continue;
      out[(y0 + j) * ROAD_W + x0 + i] = lit(n, z, beam, c.lit[p]!);
    }
  };
  const flat = (X: number, z: number, half: number, col: number, edge: number) => { const w = ((HALF * Z0) / (z + Z0)) * half, y = yOf(z), h = Math.max(0.6, ((yOf(Math.max(0, z - 1.6)) - yOf(z + 1.6)) / 2)); for (let j = -Math.ceil(h); j <= h; j += 1) { const Y = Math.round(y + j); if (Y <= HO || Y >= ROAD_H) continue; const e = Math.sqrt(Math.max(0, 1 - (j / (h + 0.5)) ** 2)) * w; for (let i = -e; i <= e; i += 1) { const x = Math.round(X + i); if (x >= 0 && x < ROAD_W) out[Y * ROAD_W + x] = lit(Math.abs(i) > e - 1.4 || j < -h * 0.5 ? edge : col, z, z < 60 ? 0.6 : 0, 0); } } };
  type Item = { z: number; f: () => void };
  const items: Item[] = [];
  const i0 = Math.floor(S0 / 11);
  for (let i = i0; i < i0 + 22; i += 1) for (const side of [-1, 1]) {
    const d = i * 11 + (side > 0 ? 5 : 0), z = d - S0, h = hash(`${q.seed}l${i}${side}`) >>> 4;
    if (z < 0.4 || z > 235) continue;
    const L = landOf(q, d), town = d < 90 ? v.from : d > TRACK - 170 ? v.to : null;
    if (biomeOf(L).sea && side < 0 && !town) continue;
    if (!town && h % 10 > 6) continue;
    const c = town ? house(town, h % 6, night > 0.4) : roadside(L, h % 40, snow);
    const X = side * (town ? 1.62 + (h % 5) * 0.08 : 1.42 + (h % 13) * 0.09);
    items.push({ z, f: () => put(c, sxOf(X, z), z, { flip: h % 3 === 0 && !town, size: town ? 3.1 : 2.5 }) });
  }
  // paletti e, in curva, le frecce
  for (let i = Math.floor(S0 / 20); i < S0 / 20 + 9; i += 1) { const z = i * 20 - S0; if (z < 0.4) continue; for (const X of [-1.1, 1.1]) items.push({ z, f: () => { const x = Math.round(sxOf(X, z)), y = Math.round(yOf(z)), sc = Z0 / (z + Z0), h = Math.max(1, Math.round(34 * sc)), w = Math.max(1, Math.round(5 * sc)); for (let j = 0; j < h; j += 1) for (let a = 0; a < w; a += 1) if (x + a >= 0 && x + a < ROAD_W && y - j > 0 && y - j < ROAD_H) out[(y - j) * ROAD_W + x + a] = lit(j > h * 0.62 && j < h * 0.84 ? (X > 0 ? 0xff6a4a : 0xf4f4f4) : j > h * 0.84 ? 0x22242e : 0xe8e8ec, z, 0.7, j > h * 0.62 && j < h * 0.84 && night > 0.5 ? 1 : 0); } }); }
  for (const z0 of k.zones) { const z = z0.a - S0; if (z > 0.4 && z < 200) items.push({ z, f: () => (put(sign(z0.lim), sxOf(1.24, z), z, { size: 1.7 }), put(sign(z0.lim), sxOf(-1.24, z), z, { size: 1.7 })) }); }
  // il furgone della rivista, se è da queste parti, è la prima automobile che si raggiunge
  const theirs = q.lone ? k.objs.findIndex((o) => o.k === "auto" && o.s > 180) : -1;
  k.objs.forEach((o, i) => {
    if (st.done[i] === 3 || (st.done[i] === 2 && o.k !== "pozza" && o.k !== "buca" && o.k !== "auto" && o.k !== "camion")) return;
    const p = objAt(k, st, i), z = p.s + (o.v / 20) * v.frac - S0;
    if (z < 0.2 || z > FARZ - 10) return;
    const X = sxOf(p.x, z);
    items.push({ z, f: () => {
      if (o.k === "buca") flat(X, z, 0.17, 0x22232c, 0x7a7c88);
      else if (o.k === "pozza") flat(X, z, 0.26, mix(sky.mid, "#ffffff", 0.16) as number, 0x3a4a62);
      else {
        flat(X, z, o.k === "camion" ? 0.24 : o.k === "cartolina" ? 0.08 : 0.2, 0x262833, 0x2e303c);
        put(i === theirs ? card("rivista", 74, 90, 62, loneRear) : o.k === "auto" ? autoRear(o.z) : o.k === "contro" ? autoFront(o.z) : o.k === "camion" ? truck(o.z) : o.k === "animale" ? beast(landOf(q, p.s), o.z) : o.k === "cantiere" ? works() : post(), X, z, { size: o.k === "camion" ? 1.24 : o.k === "animale" ? 1.05 : 1.15, lift: o.k === "cartolina" ? 4 + Math.sin(t / 240 + i) * 3 : o.k === "animale" ? Math.abs(Math.sin(t / 130)) * 2 : 0, flip: o.k === "animale" && o.x > 0 });
      }
    } });
  });
  items.sort((a, b) => b.z - a.z).forEach((x) => x.f());
  // il furgone: si inclina in curva, sobbalza, lascia polvere o schizzi
  const spr = vanRear(v.van, Boolean(st.key & 4)), X = ROAD_W / 2 + v.steer * 5, Y = ROAD_H - 8 + jolt + (st.v > 20 ? Math.round(Math.sin(t / 60) * 0.5) : 0), sc = 1.16;
  for (let j = -4; j <= 4; j += 1) for (let i = -44; i <= 44; i += 1) if ((i / 44) ** 2 + (j / 4) ** 2 < 1) s.veil(X + i, ROAD_H - 7 + j, 1, 1, "#0a0c14", 0.5);
  const off = Math.abs(st.x) > 1.02;
  if (st.v > 25) for (let i = 0; i < (off ? 16 : wet || st.slide ? 10 : 0); i += 1) { const a = (t / 380 + i / 9) % 1; s.fogDisc(X + (i % 2 ? 30 : -30) + (grain(i, 3) - 0.5) * 30, ROAD_H - 6 - a * 22, 2 + a * 7, off ? (snow ? "#f0f4fc" : "#b89a70") : "#c8dcf0", 0.4 * (1 - a)); }
  for (let j = 0; j < spr.h * sc; j += 1) for (let i = 0; i < spr.w * sc; i += 1) { const p = Math.floor(j / sc) * spr.w + Math.floor(i / sc), n = spr.c[p]!; if (n === EMPTY) continue; const lean = Math.round(((spr.h * sc - j) / 60) * v.steer * 2), x = Math.round(X - spr.ax * sc + i + lean), y = Math.round(Y - spr.ay * sc + j); if (x >= 0 && x < ROAD_W && y >= 0 && y < ROAD_H) out[y * ROAD_W + x] = lit(n, 0, 0.22, spr.lit[p]!); }
  if (q.siren && st.horn > 10) { const l = Math.floor(t / 120) % 2; for (let j = -26; j < 26; j += 1) for (let i = -26; i < 26; i += 1) { const d = Math.hypot(i, j); if (d < 26) s.beam(X + (l ? -12 : 12) + i, Y - 78 + j, l ? "#3a7aff" : "#ff3a4a", 0.8 * (1 - d / 26)); } }
  if (st.horn > 60 && !q.siren) for (let r = 0; r < 3; r += 1) for (let a = -0.7; a < 0.7; a += 0.06) s.g(X + Math.sin(a) * (44 + r * 9 + (80 - st.horn)), Y - 40 - Math.cos(a) * (44 + r * 9 + (80 - st.horn)), 1, 1, "#ffe8a0");
  s.self = 0;
  if (q.sky !== "nebbia") falling(s, ROAD_W, q.sky, t * 1.6, night > 0.3);
  s.flush(g);
}
