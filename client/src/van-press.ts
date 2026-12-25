// Il furgone della rivista, con la faccia tonda e la porta che scorre: di fianco, da dietro, e il piazzale dove si stampa.
// Più in basso, le copertine: ogni numero ne ha una, dipinta dal suo seme.
import type { CoverId } from "../../shared/loners.ts";
import { cat, person } from "./folk-art.ts";
import { bayer, grain, hash, mix, Pix, rnd, skyAt, smooth, tone, type C } from "./pix.ts";
import { falling } from "./street-art.ts";
import { town } from "./onair-art.ts";
import { wordW, write as word } from "./towns-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const PRESS_W = 480;
export const PRESS_H = 180;
const GY = 156;
const BODYC = "#5f8288", TOPC = "#e6dcc4", DARK = "#1c202c";
const L = 150, SK = 13, BELT = 38, H = 76, WH = [32, 122], WR = 12;
const topOf = (x: number) => (x < 7 ? H - 12 + Math.sqrt(Math.max(0, 1 - ((7 - x) / 7) ** 2)) * 12 : x > L - 26 ? BELT + (H - BELT) * Math.sqrt(Math.max(0, 1 - ((x - L + 26) / 27) ** 2.4)) : H);

/** Il loro furgone, muso a destra. door: quanto è aperta la porta (0–1). x: la coda; y: la terra. */
export function loneSide(s: Pix, x: number, y: number, o: { on?: boolean; door?: number; spin?: number; shut?: boolean } = {}) {
  const on = o.on ?? false, door = o.door ?? 0;
  s.drop(x + L / 2, y + 1, L * 0.55, 5, 0.42);
  s.p(x + 8, y - SK - 1, L - 16, 5, "#15161e"), s.tube(x - 5, y - SK + 1, 14, 3, "#6a6e7c");
  for (let i = 0; i < L; i += 1) {
    const t = Math.min(topOf(i), H);
    for (let h = SK; h < t; h += 1) {
      if (WH.some((w) => (i - w) ** 2 + (h - WR) ** 2 < (WR + 3) ** 2)) continue;
      // due colori divisi da una modanatura che scende sul muso a punta
      const drop = i > L - 24 ? ((i - L + 24) / 24) ** 1.6 * 13 : 0;
      const cream = h > BELT + 1 - drop, edge = Math.abs(h - BELT - 1 + drop) < 1;
      const u = (h - SK) / (t - SK);
      let k = h > t - 1.6 ? 0.34 : h > t - 4 ? 0.18 : u > 0.76 ? 0.06 : u < 0.1 ? -0.36 : u < 0.24 ? -0.18 : u < 0.36 ? -0.07 : 0.02;
      if (i < 2) k -= 0.24; else if (i > L - 4) k -= 0.16;
      let c: C = tone(cream ? TOPC : BODYC, k);
      if (edge) c = "#d8dee6";
      // la ruggine sotto, la vernice smangiata, un ritocco di un altro azzurro
      const z = smooth(i, h, 7, 3) * 0.6 + grain(i, h, 6) * 0.4;
      if (h < SK + 9 && z > 0.6) c = tone("#8a4a2a", (grain(i, h, 2) - 0.5) * 0.3);
      else if (!cream && i > 8 && i < 27 && h > 20 && h < 33) c = tone("#7a98b0", k);
      else if (cream && z > 0.83) c = tone(c, -0.1);
      s.p(x + i, y - 1 - h, 1, 1, c);
    }
  }
  for (const w of WH) for (let a = 0; a < 44; a += 1) { const A = (a / 43) * Math.PI; s.dot(x + w + Math.cos(A) * (WR + 3), y - 1 - WR - Math.sin(A) * (WR + 3), tone(BODYC, -0.4)); }
  // le tendine a quadretti, e sotto la luce di chi non dorme
  const glass = (wx: number, ww: number, curtain: boolean) => {
    for (let j = -2; j <= 19; j += 1) for (let i = -2; i <= ww + 1; i += 1) {
      const cr = (i < 0 || i >= ww ? 1 : 0) + (j < 0 || j >= 18 ? 1 : 0);
      if (cr > 1) continue;
      const e = cr > 0;
      const lit = on && !o.shut;
      const X = x + wx + i, Y = y - 47 - j;
      if (e) s.p(X, Y, 1, 1, i < -1 || j > 18 ? "#e8ecf2" : DARK);
      else if (curtain && (j > 4 || i < 5 || i > ww - 6 || o.shut)) { const q = (Math.floor(i / 3) + Math.floor(j / 3)) % 2; const c = q ? "#c86a4a" : "#ecd8b0"; lit ? s.g(X, Y, 1, 1, tone(c, -0.05 - j * 0.008), 170) : s.p(X, Y, 1, 1, tone(c, -0.2 + Math.sin(i * 1.3) * 0.12)); }
      else lit ? s.g(X, Y, 1, 1, tone("#7ad8f0", -0.1 - j * 0.014), 220) : s.p(X, Y, 1, 1, tone(on ? "#27304a" : "#6a9cb4", 0.1 - j * 0.012 + ((i + j) % 15 < 3 ? 0.22 : 0)));
    }
  };
  glass(10, 27, true), glass(98, 18, false);
  if (door < 0.5) glass(56, 28, true);
  for (let j = 0; j < 17; j += 1) { const a = 126, b = L - 5 - j * 0.42 - (j > 11 ? (j - 11) * 1.4 : 0); for (let i = a; i < b; i += 1) s.p(x + i, y - 48 - j, 1, 1, i === a ? DARK : tone(on ? "#27304a" : "#7ab0c8", 0.16 - j * 0.012 + ((i + j) % 12 < 3 ? 0.2 : 0))); }
  // le fughe, e la porta scorrevole
  for (const d of [94, 121]) for (let h = SK + 2; h < H - 5; h += 1) if ((d - WH[1]!) ** 2 + (h - WR) ** 2 > (WR + 4) ** 2) s.veil(x + d, y - 1 - h, 1, 1, "#05060b", 0.55);
  if (door > 0) {
    const a = 52, w = Math.round(38 * door);
    s.p(x + a, y - 69, w, 55, "#14121c"); s.self = 210;
    for (let j = 0; j < 51; j += 1) for (let i = 1; i < w - 1; i += 1) s.p(x + a + i, y - 67 + j, 1, 1, tone(mix("#6a4a34", "#ffb060", 0.35), -0.1 - j * 0.007 + (grain(i >> 1, j >> 1, 5) - 0.5) * 0.12));
    // scaffali di nastri, tre schermi, una lampadina, il cartello scritto a mano
    for (const [r, n] of [[0, 0], [1, 7]] as const) { s.p(x + a + 2, y - 53 + r * 10, w - 4, 1, "#2a1c14"); for (let i = 0; i < w - 6; i += 2) s.p(x + a + 3 + i, y - 58 + r * 10, 1, 5, ["#c84a4a", "#e8d8a0", "#4a7ab0", "#2a2c38", "#6a9a5a"][(i + n) % 5]!); }
    for (const [i, c] of [[3, "#7ae0ff"], [14, "#8affa8"], [25, "#ffd08a"]] as const) if (i + 9 < w) s.box(x + a + i, y - 38, 10, 9, "#2a2c38", 0.2), s.p(x + a + i + 2, y - 36, 6, 5, c), s.p(x + a + i + 2, y - 34, 4, 1, "#ffffff");
    s.p(x + a + 2, y - 27, w - 4, 2, "#8a5a38"), s.p(x + a + w / 2, y - 67, 1, 4, "#1c1420"), s.disc(x + a + w / 2, y - 62, 2, 2, "#fff4c8");
    s.self = 0;
    s.lamp(x + a + w / 2, y - 34, 60, "#ffc070", on ? 0.95 : 0.3, 1);
    // il pannello, tirato indietro sulla fiancata
    for (let h = SK + 3; h < H - 7; h += 1) s.p(x + a - 28, y - 1 - h, 2, 1, tone(h > BELT ? TOPC : BODYC, -0.36)), s.veil(x + a - 1, y - 1 - h, 1, 1, "#05060b", 0.7);
    s.p(x + a - 30, y - 41, w + 30, 1, "#3a4048");
  } else for (const d of [52, 90]) for (let h = SK + 3; h < H - 7; h += 1) s.veil(x + d, y - 1 - h, 1, 1, "#05060b", 0.5);
  s.p(x + 86, y - 37, 6, 2, "#d8dee6"), s.p(x + 98, y - 37, 6, 2, "#d8dee6");
  // le griglie dell'aria dietro, il paraurti, il faro tondo, la freccia
  for (let i = 0; i < 6; i += 1) s.veil(x + 40 + i * 2, y - 66, 1, 9, "#05060b", 0.5);
  s.box(x - 4, y - 20, 14, 6, "#d8dee6", 0.3), s.box(x + L - 11, y - 20, 15, 6, "#d8dee6", 0.3);
  s.disc(x + L - 3, y - 31, 5, 6, "#c0c8d2"), s.disc(x + L - 2, y - 31, 4, 5, "#fff4d0"), on && s.g(x + L - 3, y - 33, 3, 3, "#ffffff"), s.p(x + L - 13, y - 41, 5, 2, "#e8962c"), s.p(x, y - 38, 3, 11, "#a82430"), s.g(x, y - 36, 2, 4, "#ff4a50", on ? 200 : 60);
  s.box(x + 119, y - 54, 4, 9, "#3a3e4a", 0.3);
  // sul tetto: la cassa, le antenne, la parabola cucita con il filo di ferro
  s.p(x + 12, y - 81, 86, 1, "#c8d0dc"); for (let i = 0; i < 8; i += 1) s.p(x + 12 + i * 12, y - 81, 1, 5, "#8a929e");
  s.box(x + 16, y - 91, 30, 10, "#6a5038", 0.25), s.p(x + 16, y - 87, 30, 1, "#3a2a1c"), s.box(x + 49, y - 88, 16, 7, "#3a5a4a", 0.25);
  for (const [i, h] of [[70, 30], [76, 22], [112, 36]] as const) s.p(x + i, y - 77 - h, 1, h, "#a8b0bc"), s.disc(x + i, y - 77 - h, 1, 1, i === 112 && on ? "#ff5a5a" : "#e8ecf4");
  for (let i = -7; i <= 7; i += 1) s.line(x + 87 + i, y - 98 + (i * i) / 9, x + 87 + i, y - 91 + (i * i) / 40, tone("#c0c8d4", -i * 0.03)); s.p(x + 87, y - 91, 1, 10, "#6a7280"), s.p(x + 86, y - 100, 2, 2, "#e04a4a");
  // gli adesivi: un occhio, un fulmine, un disco, una lettera
  s.disc(x + 17, y - 27, 5, 3, "#f4f0e0"), s.disc(x + 17, y - 27, 2, 2, "#2a6a5a"), s.dot(x + 17, y - 27, "#0a0c14");
  s.line(x + 31, y - 34, x + 29, y - 30, "#ffd23d"), s.line(x + 29, y - 30, x + 32, y - 30, "#ffd23d"), s.line(x + 32, y - 30, x + 30, y - 26, "#ffd23d");
  s.disc(x + 104, y - 28, 4, 4, "#22242e"), s.disc(x + 104, y - 28, 1.4, 1.4, "#e04a5a"), s.box(x + 110, y - 31, 8, 6, "#f4ecd8", 0.1), s.line(x + 110, y - 31, x + 114, y - 28, "#a89878"), s.line(x + 117, y - 31, x + 114, y - 28, "#a89878");
  for (const w of WH) { const X = x + w, Y = y - WR; s.disc(X, Y, WR, WR, "#15161e"), s.ring(X, Y, WR, WR, "#2c2e3a"), s.disc(X, Y, 8, 8, "#e6dcc4"), s.disc(X, Y, 6, 6, "#c8d0dc"), s.disc(X - 1, Y - 1, 3, 3, "#f4f8ff"); for (let i = 0; i < 4; i += 1) { const a = i * 1.571 + (o.spin ?? 0); s.dot(X + Math.cos(a) * 7, Y + Math.sin(a) * 7, "#5a6070"); } }
}
/** Da dietro, per la strada: x al centro, y a terra. */
export function loneRear(s: Pix, x: number, y: number) {
  s.p(x - 25, y - 9, 9, 10, "#15161e"), s.p(x + 16, y - 9, 9, 10, "#15161e");
  for (let h = 7; h < 58; h += 1) { const e = h > 46 ? Math.round(12 - Math.sqrt(Math.max(0, 144 - (h - 46) ** 2))) : 0; for (let i = -28 + e; i < 28 - e; i += 1) s.p(x + i, y - h, 1, 1, tone(h > 31 ? TOPC : BODYC, h > 55 ? 0.3 : i < -25 ? 0.14 : i > 23 ? -0.24 : h < 13 ? -0.26 : 0)); }
  s.p(x - 27, y - 32, 54, 1, "#d8dee6"), s.p(x - 20, y - 50, 40, 15, DARK);
  for (let j = 0; j < 13; j += 1) for (let i = 0; i < 38; i += 1) s.p(x - 19 + i, y - 49 + j, 1, 1, i < 12 || i > 26 ? ((Math.floor(i / 3) + Math.floor(j / 3)) % 2 ? "#c86a4a" : "#ecd8b0") : tone("#6a9cb4", 0.1 - j * 0.03));
  s.p(x - 13, y - 26, 26, 1, tone(BODYC, -0.4)), s.p(x - 9, y - 20, 18, 6, "#f4ecc8"), s.p(x - 7, y - 18, 14, 2, "#2a2c38"), s.p(x - 30, y - 11, 60, 4, "#d8dee6"), s.p(x - 30, y - 11, 60, 1, "#ffffff");
  s.g(x - 26, y - 25, 5, 9, "#e02a3a", 190), s.g(x + 21, y - 25, 5, 9, "#e02a3a", 190), s.p(x - 26, y - 28, 5, 3, "#f0a030"), s.p(x + 21, y - 28, 5, 3, "#f0a030");
  s.disc(x + 14, y - 23, 4, 3, "#f4f0e0"), s.disc(x + 14, y - 23, 1.6, 1.6, "#2a6a5a");
  s.box(x - 18, y - 67, 24, 9, "#6a5038", 0.25), s.p(x + 16, y - 80, 1, 24, "#a8b0bc"), s.p(x - 23, y - 74, 1, 18, "#a8b0bc");
}

// ------------------------------------------------------------------ il piazzale
export type PressScene = { city: string | null; hour: number; sky: string; /** si vedono: qui, e vi conoscete */ who: boolean; road: boolean; pick: string | null };
const made = new Map<string, Pix>();
/** Dove si toccano. */
export const PRESS_SPOTS = { l01: { x: 340, y: 100, w: 34, h: 58 }, l02: { x: 84, y: 100, w: 34, h: 58 }, l03: { x: 196, y: 96, w: 40, h: 58 } } as const;
function back(v: PressScene): Pix {
  const s = new Pix(PRESS_W, PRESS_H), sky = skyAt(v.hour, v.sky), n = sky.night, on = n > 0.3, z = hash(v.city ?? "nebbia") >>> 4, r = rnd(z);
  s.ambient(sky.light, 0.84 * sky.lightK);
  town(s, 0, 0, PRESS_W, 118, sky, z % 999, 1.1);
  if (v.road) {
    // in strada: guardrail, campi che scappano
    for (let y = 104; y < PRESS_H; y += 1) for (let x = 0; x < PRESS_W; x += 1) s.p(x, y, 1, 1, y < 132 ? tone(mix("#5a7a48", sky.mid, 0.2), (smooth(x, y * 3, 22, z % 9) - 0.5) * 0.4) : tone("#3a3e4a", (grain(x, y, 3) - 0.5) * 0.1 - (y < 134 ? 0.3 : 0)));
    s.p(0, 126, PRESS_W, 3, "#b8c0cc"), s.p(0, 126, PRESS_W, 1, "#f0f4f8"); for (let x = 6; x < PRESS_W; x += 34) s.p(x, 126, 3, 9, "#7a828e");
  } else {
    // il muro in fondo con i manifesti a strati, la rete, il piazzale di cemento
    s.bricks(0, 96, PRESS_W, 40, tone(["#8a5a4a", "#7a6a5c", "#5c6878", "#8a7a5a"][z % 4]!, -0.08), { bw: 10, bh: 4, seed: z % 90 }), s.p(0, 92, PRESS_W, 4, "#a89c88"), s.p(0, 96, PRESS_W, 1, "#1c1a22");
    for (let i = 0; i < 17; i += 1) { const X = 6 + i * 28 + r() * 9, Y = 100 + r() * 8, w = 12 + r() * 8, h = 15 + r() * 7, c = ["#e8dcc0", "#c84a4a", "#4a7a9a", "#d8a840", "#6a9a7a", "#e8e8ec"][Math.floor(r() * 6)]!; if (r() < 0.2) continue; s.p(X, Y, w, h, tone(c, -0.12)), s.p(X, Y, w, 1, tone(c, 0.2)); s.p(X + 2, Y + 3, w - 4, 3, tone(c, -0.5)); for (let j = 8; j < h - 2; j += 2) s.p(X + 2, Y + j, 3 + r() * (w - 6), 1, tone(c, -0.38)); if (i % 4 === 0) s.disc(X + w / 2, Y + 9, 3, 3, tone(c, -0.55)); }
    for (let y = 134; y < PRESS_H; y += 1) for (let x = 0; x < PRESS_W; x += 1) { const c = (Math.floor((x - 240) / (1 + (y - 134) / 60) + 400) % 74 < 1 || (y - 134) % 23 === 0) ? -0.3 : 0; s.p(x, y, 1, 1, tone("#6a6c74", c + (smooth(x, y * 2, 13, 5) - 0.5) * 0.3 + (grain(x, y, 2) - 0.5) * 0.08)); }
    s.shade(0, 134, PRESS_W, 5, 0.6);
    for (let i = 0; i < 40; i += 1) { const X = r() * PRESS_W; s.line(X, 136, X + (r() - 0.5) * 4, 135 - r() * 5, "#6a8a4a"); }
    // il lampione, e il filo delle fotografie
    s.p(52, 36, 3, 118, "#3a3e4a"), s.p(52, 36, 1, 118, "#6a7080"), s.p(48, 150, 11, 5, "#2a2e3a"), s.p(52, 33, 22, 3, "#3a3e4a"), s.p(68, 36, 12, 4, "#2a2e3a");
    if (on) s.g(69, 40, 10, 2, "#fff0c0"), s.lamp(76, 108, 118, "#ffc878", n, 1), s.cone(74, 42, 150, 7, 78, "#ffd08a", 0.4 * n);
    if (v.sky === "neve") for (let y = 134; y < PRESS_H; y += 1) for (let x = 0; x < PRESS_W; x += 1) if (smooth(x, y * 2, 14, 6) + grain(x, y) * 0.16 > 0.46) s.dot(x, y, tone("#dce6f4", (smooth(x, y * 2, 9, 3) - 0.6) * 0.3));
    loneSide(s, 150, GY, { on, door: v.who ? 1 : 0, shut: !v.who });
    // il tavolo del ciclostile, le risme, il caffè, la lanterna
    if (v.who) {
      s.drop(396, GY + 6, 46, 5, 0.4), s.wood(352, 131, 88, 4, "#9a6a40", { vert: false, step: 4, seed: 3 }), s.p(352, 131, 88, 1, "#d8a878"); for (const X of [357, 432]) s.line(X, 135, X + (X < 400 ? 8 : -8), 160, "#5a4030", 2);
      s.box(388, 113, 30, 18, "#4a6a72", 0.3), s.cyl(394, 102, 18, 13, "#2c303c"), s.p(396, 104, 14, 1, "#8a94a6"), s.p(418, 119, 11, 1, "#f4f0e4"), s.p(418, 121, 11, 1, "#d8d0c0"), s.line(412, 108, 421, 102, "#c8d0dc", 1), s.disc(422, 101, 1.6, 1.6, "#c84a4a");
      for (let i = 0; i < 8; i += 1) s.p(422 + (i % 2), 129 - i, 14, 1, i % 2 ? "#e8e0cc" : "#fffaf0"); s.box(356, 126, 7, 6, "#c84a4a", 0.25), s.box(366, 122, 14, 9, "#f0e8d0", 0.12), s.p(368, 124, 9, 1, "#5a5668"), s.p(368, 126, 7, 1, "#5a5668");
      s.p(384, 122, 1, 9, "#2a2c38"), s.g(382, 118, 5, 5, "#ffe8a0", on ? 255 : 90); if (on) s.lamp(384, 118, 70, "#ffc070", 0.8, 0.9);
      for (let i = 0; i < 3; i += 1) s.box(444 + (i % 2) * 3, 144 - i * 10, 24, 10, ["#c89a5c", "#b8884c", "#d8ac70"][i]!, 0.24), s.p(454 + (i % 2) * 3, 144 - i * 10, 3, 10, "#f0e0b8");
    } else for (let i = 0; i < 2; i += 1) s.box(326 + i * 26, 141, 22, 14, "#b8884c", 0.24), s.p(335 + i * 26, 141, 3, 14, "#f0e0b8");
  }
  if (/pioggia|temporale/.test(v.sky)) s.shade(0, 134, PRESS_W, PRESS_H - 134, 0.84);
  for (let i = 0; i < 5; i += 1) s.shade(0, 0, 20 - i * 4, PRESS_H, 0.95), s.shade(PRESS_W - 20 + i * 4, 0, 20 - i * 4, PRESS_H, 0.95);
  s.develop(7);
  return s;
}
const face = (id: string) => ({ face: { id, sex: "m" as const } });
export function drawPress(g: G, v: PressScene, t: number) {
  const key = JSON.stringify([v.city, Math.floor(v.hour * 2), v.sky, v.who, v.road]);
  let s = made.get(key);
  if (!s) { if (made.size > 4) made.clear(); made.set(key, (s = back(v))); }
  s.begin();
  const on = skyAt(v.hour, v.sky).night > 0.3;
  if (v.road) {
    for (let x = -((t / 5) % 60); x < PRESS_W; x += 60) s.p(x, 166, 30, 2, "#d8d8d0");
    loneSide(s, 160, GY + 4 + (Math.floor(t / 130) % 5 === 0 ? 1 : 0), { on, spin: t / 60 });
    if (on) for (let i = 0; i < 90; i += 1) for (let j = -i / 7; j < i / 7; j += 1) s.beam(312 + i, GY - 24 + j + i / 9, "#fff0c0", 0.34 * (1 - i / 90));
    for (let i = 0; i < 4; i += 1) { const k = (t / 700 + i / 4) % 1; s.fogDisc(154 - k * 34, GY - 9 - k * 9, 2 + k * 6, "#c8ccd4", 0.4 * (1 - k)); }
  } else {
    // le fotografie stese ad asciugare
    s.sag(55, 52, 236, 60, 12, "#c8ccd8");
    const wind = v.sky === "vento" ? 2.6 : 0.9;
    for (let i = 0; i < 8; i += 1) { const X = 74 + i * 19, k = (X - 55) / 181, Y = 52 + k * 8 + Math.sin(k * Math.PI) * 12, w = Math.sin(t / 620 + i) * wind; s.p(X + 4, Y, 1, 2, "#e0a040"); for (let j = 0; j < 12; j += 1) s.p(X + w * (j / 12), Y + 2 + j, 10, 1, j < 1 || j > 9 ? "#f4f0e6" : "#f4f0e6"), j > 0 && j < 10 && s.p(X + 1 + w * (j / 12), Y + 2 + j, 8, 1, tone(["#3a4a5a", "#5a4a4a", "#3a5a4a", "#4a4260"][i % 4]!, j < 5 ? 0.3 - j * 0.03 : -0.1)); s.p(X + 3 + (i % 3) + w * 0.4, Y + 7, 3, 5, "#d8d4c8"); }
    if (v.who) {
      const f = Math.floor(t / 260);
      const ring = (id: string, x: number, y: number) => { if (v.pick === id) for (let a = 0; a < 40; a += 1) s.g(x + Math.cos(a / 6.366) * 15, y + 1 + Math.sin(a / 6.366) * 4, 1, 1, "#ffb42a"); };
      ring("l02", 101, 157), ring("l01", 357, 160), ring("l03", 215, 158);
      const m = Math.floor(t / 4200) % 3;
      person(s, 101, 157, face("l02"), { pose: m === 0 ? "camera" : m === 1 ? "talk" : "stand", frame: f, dir: 1 });
      if (m === 0 && t % 4200 < 90) s.g(108, 122, 4, 4, "#ffffff"), s.g(105, 125, 10, 1, "#ffffff"), s.g(109, 119, 1, 11, "#ffffff");
      person(s, 215, 158, face("l03"), { pose: Math.floor(t / 7000) % 3 === 2 ? "guitar" : "type", frame: f, dir: 1 });
      person(s, 357, 160, face("l01"), { pose: Math.floor(t / 5600) % 2 ? "read" : "talk", frame: f, dir: 1 });
      // la manovella gira, i fogli escono
      const k = (t / 900) % 1; s.p(419, 118 + k * 9, 12, 1, "#ffffff"), s.p(420, 119 + k * 9, 8, 1, "#c8c0b0");
      s.line(412, 108, 412 + Math.cos(t / 143) * 9, 108 + Math.sin(t / 143) * 7, "#c8d0dc", 1), s.disc(412 + Math.cos(t / 143) * 9, 107 + Math.sin(t / 143) * 7, 1.6, 1.6, "#c84a4a");
      for (let i = 0; i < 3; i += 1) { const q = (t / 2400 + i / 3) % 1; s.fogDisc(360 + Math.sin(q * 6 + i) * 3, 124 - q * 18, 1.3 + q * 3, "#e8e4f0", 0.3 * (1 - q)); }
      cat(s, 456, 124, "#d88a4a", Math.floor(t / 9000) % 3 !== 0, Math.sin(t / 600));
    } else if (on) { const x = 206 + Math.sin(t / 2100) * 9; for (let j = 0; j < 10; j += 1) for (let i = -4; i <= 4; i += 1) if (i * i + (j - 4) ** 2 < 17 || j > 7) s.veil(x + i, GY - 60 + j, 1, 1, "#2a1a20", 0.45); }
    if (on) for (let i = 0; i < 4; i += 1) s.g(74 + Math.sin(t / 310 + i * 2) * 8, 46 + Math.cos(t / 230 + i) * 6, 1, 1, "#fff0c0");
  }
  if (!v.city) for (let y = 0; y < PRESS_H; y += 1) for (let x = 0; x < PRESS_W; x += 1) { const k = 0.5 + smooth(x + t / 60, y * 2, 40, 3) * 0.5; if (k > 0.45 + bayer(x, y) * 0.5) s.dot(x, y, tone("#8a94a8", (k - 0.8) * 0.4 - (on ? 0.4 : 0))); }
  falling(s, PRESS_W, v.sky, t, on);
  s.flush(g);
}

// ------------------------------------------------------------------ le copertine
export const COVER_W = 132;
export const COVER_H = 176;
const INKS: [C, C, C][] = [["#e8462e", "#f4e8cc", "#1c1a26"], ["#2a7a8a", "#f4ecd4", "#141c2a"], ["#e8a020", "#f8f0d8", "#2a1a1c"], ["#7a3a8a", "#f0e8dc", "#181426"], ["#3a8a4a", "#f4f0d8", "#141e1a"], ["#d8386a", "#f4ecdc", "#1e1424"]];
/** Una copertina a tre inchiostri, un po' fuori registro come tutte le cose stampate di notte. */
export function drawCover(g: G, v: { n: number; cover: CoverId; seed: number }) {
  const s = new Pix(COVER_W, COVER_H), W = COVER_W, HH = COVER_H;
  const [ink, paper, dark] = INKS[(v.n + (v.seed >>> 7)) % INKS.length]!, r = rnd(v.seed >>> 4);
  const cx = W / 2, cy = 104;
  s.ambient("#ffffff", 1), s.p(0, 0, W, HH, paper);
  // il retino del cielo
  for (let y = 38; y < 154; y += 1) for (let x = 6; x < W - 6; x += 1) { const k = 1 - (y - 38) / 116 + (smooth(x, y, 26, v.n % 20) - 0.5) * 0.7; const dx = (x % 4) - 1.5, dy = (y % 4) - 1.5; if (dx * dx + dy * dy < k * 5.6) s.dot(x, y, ink); }
  const D = (x: number, y: number, w: number, h: number, c: C = dark) => s.p(x, y, w, h, c);
  const art: Record<CoverId, () => void> = {
    citta: () => { for (let i = 0; i < 9; i += 1) { const w = 12 + r() * 9, h = 34 + r() * 58, x = 6 + i * 13.4; D(x, 154 - h, Math.min(w, W - 6 - x), h); for (let j = 0; j < h - 6; j += 6) for (let q = 2; q < w - 3; q += 4) if (r() < 0.42 && x + q < W - 9) s.p(x + q, 157 - h + j, 2, 3, r() < 0.2 ? "#ffe07a" : paper); } s.disc(cx + 24, 60, 11, 11, paper), s.disc(cx + 29, 57, 10, 10, ink); for (let j = 0; j < 40; j += 1) s.p(cx - 14 - j * 0.35, 70 + j, 3 + j * 0.7, 1, mix(paper, "#ffe07a", 0.5)); },
    volto: () => { s.disc(cx, cy - 8, 25, 31, dark), s.p(cx - 9, cy + 18, 18, 14, dark), s.disc(cx, 154, 45, 24, dark), s.p(0, 154, W, 22, paper); s.disc(cx, cy - 6, 20, 25, mix(paper, ink, 0.2)); for (let y = cy - 30; y < cy + 20; y += 1) for (let x = cx; x < cx + 21; x += 1) if ((x - cx) ** 2 / 400 + (y - cy + 6) ** 2 / 625 < 1 && (x + y) % 2) s.dot(x, y, ink); D(cx - 24, cy - 14, 48, 9); s.p(cx - 10, cy + 6, 20, 2, dark), s.p(cx - 2, cy - 4, 3, 7, tone(paper, -0.3)); },
    antenna: () => { for (let j = 0; j < 84; j += 1) { const w = 2 + j * 0.2; s.p(cx - w, 70 + j, 2, 1, dark), s.p(cx + w - 1, 70 + j, 2, 1, dark); if (j % 11 === 0) s.p(cx - w, 70 + j, w * 2, 1, dark), s.line(cx - w, 70 + j, cx + w + 1, 81 + j, dark), s.line(cx + w, 70 + j, cx - w - 1, 81 + j, dark); } s.p(cx - 1, 56, 2, 16, dark), s.disc(cx, 55, 3, 3, "#ffe07a"); for (const R of [13, 22, 31, 40]) for (let a = -0.7; a < 0.7; a += 0.02) for (const d of [-1, 1]) s.p(cx + d * Math.cos(a) * R, 56 + Math.sin(a) * R, 2, 2, dark); D(6, 148, W - 12, 6); },
    furgone: () => { const x = 24, y = 146; for (let i = 0; i < 84; i += 1) { const h = i > 68 ? 48 - (i - 68) ** 1.5 * 0.42 : i < 4 ? 40 + i * 2 : 48; D(x + i, y - h, 1, h - 6); } for (const [i, w] of [[8, 17], [30, 17], [52, 12]] as const) s.p(x + i, y - 41, w, 13, "#ffe07a"); s.p(x + 68, y - 40, 9, 12, paper), s.p(x, y - 24, 84, 2, paper); for (const w of [18, 66]) s.disc(x + w, y - 5, 9, 9, dark), s.disc(x + w, y - 5, 5, 5, paper); s.p(x + 38, y - 66, 1, 18, dark), D(x + 10, y - 55, 24, 7); for (let j = 0; j < 30; j += 1) s.p(x + 84 + j, y - 22 - j * 0.2, 1, 6 + j * 0.5, mix(paper, "#ffe07a", 0.6)); D(6, 150, W - 12, 4); },
    gatto: () => { s.disc(cx, 140, 27, 30, dark), s.p(6, 154, W - 12, 22, paper), s.disc(cx, 92, 21, 18, dark); for (const d of [-1, 1]) for (let j = 0; j < 17; j += 1) s.p(cx + d * 13 - j * 0.42, 66 + j, j * 0.84 + 1, 1, dark); for (const d of [-9, 9]) s.disc(cx + d, 91, 6, 5, "#ffe07a"), s.p(cx + d, 86, 2, 10, dark); s.p(cx - 2, 99, 4, 2, ink); for (const d of [-1, 1]) for (const j of [0, 4]) s.line(cx + d * 8, 101 + j, cx + d * 30, 98 + j * 2, dark); for (let i = 0; i < 50; i += 1) s.disc(cx + 24 + Math.sin(i / 11) * 17, 148 - i, 3, 2, dark); s.disc(cx, 114, 3, 3, ink), s.p(cx - 13, 110, 26, 2, paper); },
    serratura: () => { s.disc(cx, 86, 27, 27, dark); for (let j = 0; j < 52; j += 1) s.p(cx - 9 - j * 0.24, 98 + j, 18 + j * 0.48, 1, dark); s.disc(cx, 86, 20, 20, "#ffe07a"); for (let j = 0; j < 42; j += 1) s.p(cx - 5 - j * 0.2, 100 + j, 10 + j * 0.4, 1, "#ffe07a"); s.disc(cx, 88, 11, 8, paper), s.disc(cx, 88, 6, 7, ink), s.disc(cx, 88, 3, 4, dark), s.dot(cx - 2, 86, "#ffffff"); },
    tempesta: () => { for (const [x, y, R] of [[34, 70, 17], [58, 62, 22], [88, 68, 19], [106, 76, 13], [20, 78, 11]] as const) s.disc(x, y, R, R * 0.8, dark); const z = [[70, 82], [55, 112], [68, 112], [52, 146]] as const; for (let i = 1; i < 4; i += 1) s.line(z[i - 1]![0], z[i - 1]![1], z[i]![0], z[i]![1], "#ffe07a", 5); for (let i = 0; i < 46; i += 1) { const X = 8 + r() * (W - 20), Y = 88 + r() * 56; s.line(X, Y, X - 3, Y + 8, dark); } D(6, 148, W - 12, 6); D(86, 132, 3, 16), s.disc(87, 128, 4, 4, dark), D(80, 116, 16, 2), s.disc(88, 117, 9, 4, dark); },
    occhio: () => { for (let a = -1; a <= 1; a += 0.008) { const h = Math.cos((a * Math.PI) / 2) * 27; s.p(cx + a * 53, cy - 8 - h, 1, h * 2, paper), s.p(cx + a * 53, cy - 10 - h, 1, 4, dark), s.p(cx + a * 53, cy - 9 + h, 1, 3, dark); } s.disc(cx, cy - 8, 21, 21, ink), s.ring(cx, cy - 8, 21, 21, dark), s.disc(cx, cy - 8, 11, 11, dark), s.disc(cx - 5, cy - 14, 4, 4, "#ffffff"); for (let i = 0; i < 18; i += 1) { const A = i / 2.865; s.line(cx + Math.cos(A) * 12, cy - 8 + Math.sin(A) * 12, cx + Math.cos(A) * 19, cy - 8 + Math.sin(A) * 19, dark); } for (let i = -4; i <= 4; i += 1) s.line(cx + i * 11, cy - 38 + i * i * 1.1, cx + i * 14, cy - 50 + i * i * 1.3, dark, 2); },
  };
  art[v.cover]();
  // la testata, in due righe, con l'ombra fuori registro
  s.p(0, 0, W, 37, dark), s.p(0, 37, W, 2, ink);
  const big = (t: string, y: number, c: C) => { const w = wordW(t) * 2, x0 = Math.round((W - w) / 2); const q = new Pix(wordW(t) + 2, 9); q.p(0, 0, q.w, q.h, "#000000"); word(q, 0, 1, t, "#ffffff"); for (let j = 0; j < 9; j += 1) for (let i = 0; i < q.w; i += 1) if (q.a[j * q.w + i] !== q.a[0]) s.p(x0 + i * 2 + 1, y + j * 2 + 1, 2, 2, ink), s.p(x0 + i * 2, y + j * 2, 2, 2, c); };
  big("TIRATURA", 2, paper), big("SOLITARIA", 18, paper);
  s.p(0, 154, W, 22, paper), s.p(0, 154, W, 1, dark);
  word(s, 7, 159, `N. ${v.n}`, dark), word(s, W - 7 - wordW("COPIA UNICA"), 159, "COPIA UNICA", dark);
  for (let i = 0; i < 22; i += 1) s.p(7 + i * 2, 167, (v.seed >> i) & 1 ? 2 : 1, 6, dark);
  word(s, W - 7 - wordW("8 CR"), 167, "8 CR", ink);
  // la piega, l'usura degli angoli, i graffi della macchina
  for (let y = 0; y < HH; y += 1) { s.veil(0, y, 2, 1, "#000000", 0.28), s.veil(2, y, 1, 1, "#ffffff", 0.3), s.veil(W - 1, y, 1, 1, "#000000", 0.2); for (let x = 0; x < W; x += 1) if (grain(x, y, v.n % 50) > 0.985) s.dot(x, y, mix(paper, dark, 0.2)); }
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, HH - 1], [W - 1, HH - 1]] as const) for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) if (Math.abs(i) + Math.abs(j) < 4 && x + i >= 0 && x + i < W && y + j >= 0 && y + j < HH) s.dot(x + i, y + j, tone(paper, -0.12));
  s.develop(0);
  s.begin();
  s.flush(g);
}
