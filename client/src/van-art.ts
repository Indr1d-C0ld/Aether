// Il furgone, disegnato: otto carrozzerie vere (profilo, finestrini, porte, fanali, quello che portano sul tetto), diciannove
// verniciature che seguono la lamiera, sei tipi di ruote, le insegne, gli adesivi, lo sporco. Poi il cortile dove dorme.
import { COLORS, SIGNS, type ModelId, type Paint, type PatternId, type SignId } from "../../shared/van.ts";
import { cat, person } from "./folk-art.ts";
import { town } from "./onair-art.ts";
import { bayer, grain, hash, mix, Pix, rnd, skyAt, smooth, tone, type C } from "./pix.ts";
import { falling, WALLS } from "./street-art.ts";
import { townOf, wordW, write } from "./towns-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export type Livery = { model: ModelId; paint: Paint; sign: SignId; dirt: number; stickers: string[]; name: string };
type Win = [x: number, h: number, w: number, hh: number, slant?: number];
/** Le misure sono in pixel: x dalla coda al muso, h da terra. */
type Body = { L: number; top: [number, number][]; skirt: number; wheels: number[]; r: number; belt: number; win: Win[]; doors: number[]; sign: [x: number, h: number, w: number, hh: number]; stick: [number, number]; nose: number; tail: number };
export const BODY: Record<ModelId, Body> = {
  pagnotta: { L: 158, top: [[0, 66], [4, 74], [14, 78], [104, 78], [112, 75], [124, 55], [128, 45], [150, 40], [156, 34], [158, 24]], skirt: 13, wheels: [32, 128], r: 13, belt: 38, win: [[108, 44, 17, 24, 9]], doors: [104, 128], sign: [22, 45, 66, 24], stick: [6, 60], nose: 28, tail: 28 },
  calabrone: { L: 122, top: [[0, 44], [66, 44], [67, 62], [72, 70], [96, 70], [104, 64], [112, 46], [119, 36], [122, 24]], skirt: 12, wheels: [22, 106], r: 10, belt: 34, win: [[74, 42, 26, 20, 6]], doors: [70, 102], sign: [9, 20, 56, 20], stick: [73, 38], nose: 26, tail: 24 },
  lumaca: { L: 166, top: [[0, 62], [5, 76], [16, 80], [128, 80], [142, 76], [154, 58], [160, 40], [166, 26]], skirt: 13, wheels: [36, 132], r: 13, belt: 40, win: [[18, 48, 28, 20], [52, 48, 28, 20], [118, 46, 12, 22], [134, 46, 16, 22, 9]], doors: [88, 114], sign: [53, 20, 62, 18], stick: [8, 70], nose: 30, tail: 30 },
  sorbetto: { L: 160, top: [[0, 72], [3, 78], [108, 78], [114, 72], [126, 50], [132, 44], [152, 40], [158, 32], [160, 24]], skirt: 13, wheels: [32, 130], r: 13, belt: 36, win: [[110, 46, 17, 22, 9]], doors: [104, 130], sign: [50, 16, 62, 17], stick: [5, 68], nose: 28, tail: 28 },
  espresso: { L: 174, top: [[0, 76], [3, 84], [12, 86], [116, 86], [126, 80], [144, 52], [150, 45], [168, 38], [174, 26]], skirt: 14, wheels: [36, 144], r: 13, belt: 44, win: [[120, 48, 21, 26, 13]], doors: [114, 144], sign: [22, 50, 78, 24], stick: [6, 72], nose: 30, tail: 34 },
  sirena: { L: 172, top: [[0, 76], [4, 84], [110, 84], [118, 78], [128, 74], [146, 50], [152, 44], [168, 39], [172, 26]], skirt: 14, wheels: [36, 142], r: 13, belt: 42, win: [[14, 56, 24, 16], [44, 56, 24, 16], [124, 46, 21, 24, 12]], doors: [80, 118, 146], sign: [54, 20, 70, 17], stick: [6, 78], nose: 30, tail: 34 },
  stambecco: { L: 160, top: [[0, 72], [2, 76], [104, 76], [110, 74], [118, 52], [120, 48], [154, 47], [158, 44], [160, 30]], skirt: 21, wheels: [32, 130], r: 16, belt: 44, win: [[10, 52, 24, 16], [40, 52, 24, 16], [80, 50, 28, 19, 4]], doors: [74, 112], sign: [51, 25, 60, 17], stick: [5, 48], nose: 36, tail: 34 },
  silenzio: { L: 170, top: [[0, 58], [6, 72], [22, 78], [100, 77], [124, 70], [146, 54], [160, 40], [168, 28], [170, 20]], skirt: 11, wheels: [34, 136], r: 13, belt: 40, win: [[92, 46, 24, 22, 3], [120, 46, 26, 20, 19]], doors: [88, 118], sign: [18, 44, 62, 22], stick: [8, 62], nose: 26, tail: 40 },
};
const topAt = (b: Body, x: number) => { const l = b.top; for (let i = 1; i < l.length; i += 1) if (x <= l[i]![0]) { const [x0, h0] = l[i - 1]!, [x1, h1] = l[i]!; const k = (x - x0) / Math.max(1, x1 - x0); return h0 + (h1 - h0) * (h1 < h0 && x1 - x0 < 9 ? k * k : k); } return l.at(-1)![1]; };
export const hexOf = (k: string) => COLORS[k]?.hex ?? "#8a94b0";

// ------------------------------------------------------------------ le verniciature
/** Il colore della lamiera nel punto (x dalla coda, h da terra). glow: brilla da sé. */
export const PAT: Record<PatternId, (x: number, h: number, b: Body, B: C, T: C) => C | { glow: C }> = {
  tinta: (_x, _h, _b, B) => B,
  duetoni: (x, h, b, B, T) => { const k = b.belt - 2 + (x > b.L - 34 ? ((x - b.L + 34) / 34) ** 2 * -9 : 0); return h < k - 2 ? T : h < k ? tone(B, 0.4) : B; },
  striscia: (x, h, b, B, T) => { const k = b.belt - 4 - x * 0.02; return (h > k && h < k + 5) || (h > k - 5 && h < k - 2) || (h > k - 8 && h < k - 6.5) ? T : B; },
  fulmine: (x, h, b, B, T) => { const u = x / b.L; const k = b.belt + (u < 0.36 ? 14 - u * 16 : u < 0.46 ? -4 + (u - 0.36) * 170 : 11 - (u - 0.46) * 34); const w = 3 + u * 5; return Math.abs(h - k) < w ? T : Math.abs(h - k) < w + 1.4 ? tone(T, -0.45) : B; },
  fiamme: (x, h, b, B, T) => { const d = (b.L - x) / (b.L * 0.72); const lick = 1 - d + (smooth(x, h * 2.4, 13, 4) - 0.5) * 0.8 - Math.abs(h - b.belt + 6) / 74 - (Math.sin(h * 0.72) * 0.5 + 0.5) * d * 0.42; return lick > 0.52 ? "#ffe070" : lick > 0.34 ? "#ff9a2c" : lick > 0.17 ? T : lick > 0.12 ? tone(T, -0.4) : B; },
  onde: (x, h, b, B, T) => { const k = b.belt + Math.sin(x / 11) * 4; const l = b.belt - 11 + Math.sin(x / 9 + 2) * 3; return h < l ? tone(T, -0.28) : h < l + 1.4 ? "#f0fbff" : h < k ? T : h < k + 1.4 ? "#f0fbff" : B; },
  scacchi: (x, h, b, B, T) => (h > b.belt - 13 && h < b.belt - 1 ? ((Math.floor(x / 4) + Math.floor((h - b.belt + 13) / 4)) % 2 ? T : tone(B, 0.2)) : B),
  pois: (x, h, _b, B, T) => { const r = Math.floor(h / 13), X = x + (r % 2) * 8; return ((X % 16) - 8) ** 2 + ((h % 13) - 6.5) ** 2 < 12 ? T : B; },
  tramonto: (x, h, b, B, T) => { const sx = b.L * 0.36, d = Math.hypot(x - sx, (h - b.belt + 4) * 1.05); if (h > b.belt - 5 && d < 21) return Math.floor(h) % 5 === 0 && h < b.belt + 9 ? "#ff7a5a" : h > b.belt + 7 ? "#ffe48a" : "#ffb45a"; if (h < b.belt - 5) return Math.floor(h * 1.4 + Math.sin(x / 7) * 1.4) % 5 === 0 ? "#ffb45a" : tone(T, -0.34); const k = (h - b.belt) / 40 + bayer(Math.floor(x), Math.floor(h)) * 0.16; return k < 0.22 ? "#ff8a5a" : k < 0.45 ? "#e85a7a" : k < 0.7 ? T : B; },
  stelle: (x, h, b, B, T) => { const z = grain(Math.floor(x), Math.floor(h), 31); const m = Math.hypot(x - b.L * 0.2, h - b.belt - 22); if (m < 7 && Math.hypot(x - b.L * 0.2 - 3, h - b.belt - 24) > 6) return { glow: "#fff0c0" }; if (z > 0.988) return { glow: "#ffffff" }; const k = smooth(x, h * 1.8, 17, 9) + (h - 40) / 160; return k > 0.68 ? T : k > 0.6 ? mix(B, T, 0.5) : tone(B, -0.42); },
  patchwork: (x, h, _b, B, T) => { const i = Math.floor(x / 21), j = Math.floor((h + (i % 2) * 7) / 17), z = grain(i, j, 5); const e = x % 21 < 1 || (h + (i % 2) * 7) % 17 < 1; const c = z < 0.3 ? T : z < 0.42 ? "#8a5a3c" : z < 0.55 ? tone(B, -0.24) : z < 0.66 ? "#7a8a94" : B; return e && z < 0.66 ? (Math.floor(x + h) % 3 ? tone(c, -0.45) : "#d8dce4") : c; },
  ondulato: (x, h, b, B, T) => { if (h > b.belt - 3 && h < b.belt + 1) return T; const k = Math.floor(x) % 5; return tone(B, k === 0 ? 0.24 : k === 1 ? 0.1 : k === 3 ? -0.14 : k === 4 ? -0.26 : 0); },
  vespa: (x, h, b, B, T) => (x < b.L * 0.58 ? (Math.floor((x + h * 0.4) / 10) % 2 ? T : B) : h < b.belt - 8 ? T : B),
  margherite: (x, h, b, B, T) => { const i = Math.floor(x / 23), j = Math.floor(h / 21); const cx = i * 23 + 7 + grain(i, j, 3) * 9, cy = j * 21 + 6 + grain(i, j, 4) * 9, dx = x - cx, dy = h - cy, d = Math.hypot(dx, dy); if (d < 2.1) return "#ffc83a"; if (d < 5.6 && Math.cos(Math.atan2(dy, dx) * 6) > -0.25) return "#fffaf0"; return h < b.belt - 9 + Math.sin(x / 8) * 1.6 ? T : B; },
  zucchero: (x, h, b, B, T) => { const drip = b.belt + 13 + Math.sin(x / 6.5) * 5 + Math.sin(x / 3.1) * 2; if (h < drip) return h > drip - 1.3 ? tone(B, -0.24) : B; const i = Math.floor(x / 6), j = Math.floor(h / 5); if (grain(i, j, 8) > 0.42) { const u = x % 6, v = h % 5; if (grain(i, j, 9) > 0.5 ? v >= 2 && v < 3 && u < 3 : u >= 2 && u < 3 && v < 3) return ["#ff5a7a", "#4ac8ff", "#ffd23d", "#7ae05a", "#b07aff"][Math.floor(grain(i, j, 10) * 5)]!; } return T; },
  bustine: (x, h, b, B, T) => { const e = (h > b.belt - 7 && h < b.belt - 1) || (h > b.belt + 34 && h < b.belt + 39); return e ? [T, "#f4f0e4", "#d83a40", "#f4f0e4"][Math.floor((x + h) / 6) % 4]! : B; },
  soccorso: (x, h, b, B, T) => { if (h > b.belt - 9 && h < b.belt - 1) return Math.floor((x + (h > b.belt - 5 ? 5 : 0)) / 5) % 2 ? T : "#ffe04a"; if (h > b.belt + 1 && h < b.belt + 3) return T; return B; },
  mimetica: (x, h, _b, B, T) => { const k = smooth(x, h * 1.3, 11, 2), l = smooth(x, h * 1.3, 8, 7); return l > 0.68 ? tone(B, -0.46) : k > 0.58 ? T : k < 0.34 ? tone(B, -0.24) : B; },
  circuito: (x, h, _b, B, T) => { const X = Math.floor(x), Y = Math.floor(h), i = Math.floor(X / 12), j = Math.floor(Y / 9), z = grain(i, j, 12), u = X % 12, v = Y % 9; if (z > 0.36 && v === 4 && u < 9) return { glow: T }; if (z > 0.62 && u === 8 && v >= 4) return { glow: T }; if (z > 0.36 && Math.abs(u - 8) <= 1 && Math.abs(v - 4) <= 1) return { glow: tone(T, 0.4) }; return B; },
};

function wheel(s: Pix, X: number, Y: number, r: number, k: string, T: C, spin: number) {
  s.disc(X, Y, r, r, "#15161e"), s.ring(X, Y, r, r, "#2c2e3a");
  if (k === "tassello") for (let i = 0; i < 18; i += 1) { const a = i / 2.865 + spin; s.p(X + Math.cos(a) * r - 1, Y + Math.sin(a) * r - 1, 2, 2, "#22242e"); }
  if (k === "bianche") s.disc(X, Y, r - 2.6, r - 2.6, "#e8e4d8"), s.disc(X, Y, r - 5, r - 5, "#15161e");
  const q = r - (k === "bianche" ? 5.6 : k === "tassello" ? 6 : 4.4);
  const c = k === "gomma" ? T : k === "tappi" ? "#c8d0dc" : k === "disco" ? "#aab4c4" : k === "tassello" ? "#4a4c56" : "#8a909c";
  s.disc(X, Y, q, q, tone(c, -0.2)), s.disc(X - 0.6, Y - 0.8, q - 1.2, q - 1.2, c);
  if (k === "disco") s.ring(X, Y, q - 2, q - 2, tone(c, -0.24)), s.p(X - 3, Y - q + 2, 4, 1, "#ffffff"), s.g(X, Y, 1, 1, "#7ef9ff");
  else if (k === "tappi") s.disc(X, Y, 2.4, 2.4, "#f4f8ff"), s.p(X - 3, Y - 4, 3, 1, "#ffffff"), s.dot(X + 2, Y + 2, "#5a6478");
  else { for (let i = 0; i < 5; i += 1) { const a = i * 1.257 + spin; s.disc(X + Math.cos(a) * q * 0.62, Y + Math.sin(a) * q * 0.62, 1.1, 1.1, "#1c1e28"); } s.disc(X, Y, 1.5, 1.5, tone(c, 0.4)); }
}

/** Il furgone di fianco, col muso a destra. x: la coda; y: la terra. */
export function vanSide(s: Pix, x: number, y: number, v: Livery, o: { on?: boolean; spin?: number; parabola?: boolean; tent?: boolean } = {}) {
  const b = BODY[v.model];
  const B = hexOf(v.paint.body), T = hexOf(v.paint.trim);
  const f = PAT[v.paint.pattern];
  const on = o.on ?? false;
  const glass = on ? "#28324e" : "#6aa0bc";
  s.drop(x + b.L / 2, y + 1, b.L * 0.54, 5, 0.4);
  // sotto: telaio, marmitta
  s.p(x + 8, y - b.skirt - 1, b.L - 16, 5, "#16171f"), s.tube(x - 3, y - b.skirt + 2, 15, 3, "#6a6e7c");
  // la scatola di chi ha il cassone dietro la cabina resta dello stesso colore, ma staccata
  for (let i = 0; i < b.L; i += 1) {
    const t = topAt(b, i + 0.5);
    for (let h = b.skirt; h < t; h += 1) {
      if (b.wheels.some((w) => (i - w) ** 2 + (h - b.r) ** 2 < (b.r + 3) ** 2)) continue;
      const q = f(i, h, b, B, T);
      const u = (h - b.skirt) / (t - b.skirt);
      // la luce scende dall'alto: tetto chiaro, una fascia lucida sopra la cintura, la pancia in ombra
      let k = h > t - 1.5 ? 0.36 : h > t - 4 ? 0.2 : u > 0.72 ? 0.07 : u > 0.6 ? 0.02 : u < 0.1 ? -0.38 : u < 0.24 ? -0.2 : u < 0.4 ? -0.08 : 0;
      if (Math.abs(h - b.belt) < 0.6) k -= 0.26; else if (Math.abs(h - b.belt - 1) < 0.6) k += 0.2;
      if (i < 2) k -= 0.22; else if (i < 4) k += 0.06;
      if (i > b.L - 4) k -= 0.12;
      const glow = typeof q === "object";
      let c = tone(glow ? q.glow : q, glow ? 0 : k);
      const mud = v.dirt / 100;
      if (mud > 0.08) { const near = Math.min(...b.wheels.map((w) => Math.hypot(i - w, h - b.r))); const z = smooth(i, h, 6, 3) * 0.6 + grain(i, h, 6) * 0.4; if (z < mud * (1.1 - u * 0.95) + (near < 25 ? mud * 0.34 : 0) - 0.12) c = mix(c, "#6a4e34", 0.4 + mud * 0.42); }
      if (glow) s.g(x + i, y - 1 - h, 1, 1, c); else s.p(x + i, y - 1 - h, 1, 1, c);
    }
  }
  // passaruota
  for (const w of b.wheels) for (let a = 0; a < 40; a += 1) { const A = (a / 39) * Math.PI; const [px, py] = [x + w + Math.cos(A) * (b.r + 3), y - 1 - b.r - Math.sin(A) * (b.r + 3)]; s.dot(px, py, tone(B, -0.5)); if (v.model === "stambecco") s.p(px - 1, py - 2, 3, 3, "#22242c"); }
  // fughe delle porte, maniglie, cerniere
  for (const d of b.doors) { const t = topAt(b, d); for (let h = b.skirt + 2; h < t - 4; h += 1) if (!b.wheels.some((w) => (d - w) ** 2 + (h - b.r) ** 2 < (b.r + 4) ** 2)) s.veil(x + d, y - 1 - h, 1, 1, "#0a0c14", 0.52), s.veil(x + d + 1, y - 1 - h, 1, 1, "#ffffff", 0.16); s.p(x + d - 8, y - b.belt + 4, 5, 2, "#d8dce4"), s.p(x + d - 8, y - b.belt + 5, 5, 1, "#5a6070"); }
  // finestrini, con il cielo che ci scivola sopra
  for (const [wx, wh, ww, hh, sl = 0] of b.win) for (let j = -1; j <= hh; j += 1) {
    const cut = sl ? Math.max(0, ((j + 1) / hh) * sl) : 0;
    const w = ww - cut;
    for (let i = -1; i <= w; i += 1) {
      const e = i < 0 || j < 0 || i >= w - 0.5 || j >= hh;
      const shine = (i + j * 0.8 + wx) % 17 < 4 ? 0.26 : (i + j * 0.8 + wx) % 17 < 6 ? 0.12 : 0;
      s.p(x + wx + i, y - 1 - wh - j, 1, 1, e ? "#1c202c" : tone(glass, (j / hh) * 0.3 - 0.12 + shine));
    }
  }
  const M = v.model;
  const chrome = (X: number, h: number, w: number, hh = 2) => { s.p(x + X, y - h, w, hh, "#b8c0cc"), s.p(x + X, y - h, w, 1, "#f4f8ff"), s.p(x + X, y - h + hh, w, 1, "#4a505e"); };
  // paraurti, fanali
  if (M === "silenzio") { s.g(x + b.L - 9, y - b.nose - 4, 8, 1, on ? "#ffffff" : "#c8ffff"), s.g(x + 1, y - b.tail - 6, 3, 9, on ? "#ff4a6a" : "#c03a54"), s.p(x + b.L - 24, y - 16, 22, 2, "#1c202c"); }
  else {
    chrome(-3, b.skirt + 5, 13, 3), chrome(b.L - 14, b.skirt + 5, 17, 3);
    s.disc(x + b.L - 5, y - b.nose - 3, 4, 4.4, "#c8d0dc"), s.disc(x + b.L - 4, y - b.nose - 3, 3, 3.4, "#fff4d0"), s.g(x + b.L - 5, y - b.nose - 5, 2, 2, "#ffffff", on ? 255 : 120);
    s.p(x, y - b.tail - 4, 3, 8, "#a82430"), s.g(x, y - b.tail - 3, 2, 3, on ? "#ff4a50" : "#e04a50", on ? 255 : 90), s.p(x, y - b.tail + 1, 3, 2, "#e8962c");
    s.p(x + b.L - 16, y - b.nose - 4, 3, 2, "#e8962c");
  }
  // lo specchietto
  { const [wx, wh, ww] = b.win.at(-1)!; s.p(x + wx + ww - 4, y - wh - 7, 2, 1, "#2a2e3a"), s.box(x + wx + ww - 3, y - wh - 12, 4, 8, "#3a3e4a", 0.3); }
  // l'insegna
  if (v.sign !== "niente") {
    const d = SIGNS[v.sign], [sx, sh, sw, hh] = b.sign, w = Math.min(sw, Math.max(38, wordW(d.motto) + 24)), X = x + sx + Math.floor((sw - w) / 2), Y = y - sh - hh + 1;
    s.veil(X + 1, Y + 1, w, hh, "#05060b", 0.4), s.p(X, Y, w, hh, "#f6efe0"), s.p(X, Y, w, 1, "#ffffff"), s.p(X, Y + hh - 1, w, 1, "#a89c88"), s.p(X + 1, Y + 1, w - 2, 2, d.color), s.p(X + 1, Y + hh - 3, w - 2, 2, d.color);
    signLogo(s, X + 9, Y + Math.floor(hh / 2), v.sign, d.color), write(s, X + 18 + Math.floor((w - 20 - wordW(d.motto)) / 2), Y + Math.floor(hh / 2) - 2, d.motto, "#2a2432");
  }
  // il nome, sotto il finestrino
  if (v.name) { const n = v.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(); const [wx, , ww] = b.win.at(-1)!; const X = x + Math.min(b.L - wordW(n) - 14, wx + Math.floor((ww - wordW(n)) / 2)); write(s, X + 1, y - b.belt + 9, n, tone(B, -0.5)), write(s, X, y - b.belt + 8, n, T === B ? "#ffffff" : tone(T, 0.2)); }
  // gli adesivi, uno per città
  v.stickers.slice(0, 73).forEach((c, i) => { const z = hash(c) >>> 4, X = x + b.stick[0] + (i % 3) * 4 + ((z >>> 3) % 2), Y = y - b.stick[1] + Math.floor(i / 3) * 4; if (i >= (v.model === "calabrone" ? 15 : 24)) return; const q = ["#ff5a6a", "#ffd23d", "#4ac8ff", "#7ae07a", "#ff9ad8", "#f4f4f4", "#ff9a3c", "#b08aff"][z % 8]!; s.p(X, Y, 3, 3, q), s.dot(X + (z % 3), Y + ((z >>> 4) % 3), "#22242e"); });
  EXTRA[M]?.(s, x, y, b, B, T, on);
  if (o.parabola) { const t = topAt(b, 50); s.p(x + 50, y - t - 8, 2, 8, "#8a92a2"); for (let i = -9; i <= 9; i += 1) { const h = Math.round((i * i) / 13); s.p(x + 51 + i, y - t - 14 + (6 - h) * 0.7, 1, 3, tone("#d8dce6", i * -0.02)); } s.line(x + 51, y - t - 11, x + 55, y - t - 19, "#5a6070"), s.g(x + 55, y - t - 20, 2, 2, "#ff5a5a"); }
  if (o.tent) { const t = topAt(b, 60); for (let j = 0; j < 17; j += 1) for (let i = -j; i <= j; i += 1) s.dot(x + 58 + i * 1.5, y - t - 20 + j, i > j * 0.2 ? "#a8622c" : tone("#e08a3c", -j * 0.01)); s.p(x + 30, y - t - 3, 56, 2, "#5a4a34"); }
  for (const w of b.wheels) wheel(s, x + w, y - b.r, b.r, v.paint.wheels, T, o.spin ?? 0);
}
const EXTRA: Record<ModelId, (s: Pix, x: number, y: number, b: Body, B: C, T: C, on: boolean) => void> = {
  pagnotta: (s, x, y, _b, B, T) => {
    // la lamiera ondulata anche sotto le altre vernici, la griglia a baffi, il portapane sul tetto
    for (let i = 8; i < 100; i += 6) for (let h = 42; h < 74; h += 1) s.veil(x + i, y - h, 1, 1, "#0a0c14", 0.12), s.veil(x + i + 1, y - h, 1, 1, "#ffffff", 0.12);
    for (let j = 0; j < 4; j += 1) s.p(x + 146 + j, y - 36 + j * 3, 8 - j, 1, "#e8ecf4");
    s.p(x + 20, y - 82, 72, 1, "#8a6a48"), s.p(x + 20, y - 85, 72, 1, "#a8845c"); for (let i = 0; i < 7; i += 1) s.p(x + 20 + i * 12, y - 85, 1, 6, "#6a4e34");
    for (const [i, w] of [[24, 17], [43, 14], [60, 19]] as const) s.box(x + i, y - 88, w, 8, "#c89a5c", 0.25), s.p(x + i + 1, y - 90, w - 2, 2, "#e8b870"), s.p(x + i + 2, y - 91, 4, 1, "#f4d090");
    void B, s.p(x + 126, y - 47, 24, 1, tone(T, 0.2));
  },
  calabrone: (s, x, y, _b, B, T) => {
    // il cassone con la sponda, e sopra il telo
    s.p(x, y - 45, 66, 2, tone(T, 0.1)); for (let i = 4; i < 64; i += 12) s.veil(x + i, y - 42, 1, 26, "#05060b", 0.3);
    for (let i = 0; i < 64; i += 1) { const h = 9 + Math.round(Math.sin((i / 63) * Math.PI) * 6); s.p(x + 1 + i, y - 45 - h, 1, h, tone("#7a8a6c", Math.sin(i / 3.4) * 0.12 - (i > 54 ? 0.2 : 0))), s.dot(x + 1 + i, y - 45 - h, "#a8b894"); }
    for (let i = 6; i < 62; i += 11) s.p(x + i, y - 48, 1, 5, "#d8c8a0");
    // un faro solo, al centro del muso
    s.disc(x + 116, y - 38, 4, 4, "#d8dce4"), s.disc(x + 117, y - 38, 3, 3, "#fff4d0"), s.p(x + 112, y - 17, 9, 2, "#1a1c26"), void B;
  },
  lumaca: (s, x, y, _b, B, T) => {
    // il tetto a soffietto, le tendine, la scaletta, la ruota di scorta davanti
    for (let i = 0; i < 82; i += 1) { const h = 4 + Math.round((1 - i / 82) * 15); s.p(x + 24 + i, y - 81 - h, 1, h, Math.floor(i / 5) % 2 ? "#e8dcc0" : "#c84a4a"), s.p(x + 24 + i, y - 83 - h, 1, 3, tone(T, i % 2 ? 0 : 0.08)); }
    for (const [wx, n] of [[18, 28], [52, 28]] as const) for (let i = 0; i < n; i += 1) { const e = Math.min(i, n - 1 - i); if (e < 8) s.p(x + wx + i, y - 68, 1, 20 - e, tone("#ffb870", (i % 3) * -0.12)); }
    for (let j = 0; j < 9; j += 1) s.p(x - 5, y - 74 + j * 6, 5, 1, "#c8d0dc"); s.p(x - 5, y - 76, 1, 52, "#e8ecf4");
    s.disc(x + 164, y - 36, 3, 9, "#1c1e28"), s.p(x + 162, y - 38, 1, 5, tone(B, 0.2));
  },
  sorbetto: (s, x, y, _b, B, T, on) => {
    // il banco con lo sportello aperto e la tenda a righe, il cono sul tetto
    s.p(x + 24, y - 66, 58, 25, "#2a2234"), s.g(x + 25, y - 65, 56, 23, on ? "#ffe8b0" : "#c8b89a", on ? 220 : 40), s.p(x + 25, y - 50, 56, 8, "#e8ecf4"), s.p(x + 25, y - 50, 56, 1, "#ffffff");
    for (let i = 0; i < 7; i += 1) { const c = ["#ff8ab0", "#fff0c8", "#8a5a3c", "#a8e0a0", "#b088d8", "#ffb04a", "#f4f4f4"][i]!; s.disc(x + 30 + i * 7.6, y - 51, 3, 2.4, c), s.dot(x + 29 + i * 7.6, y - 53, tone(c, 0.5)); }
    for (let i = 0; i < 62; i += 1) { const c = Math.floor(i / 6) % 2 ? "#fffaf0" : "#ff6a90"; for (let j = 0; j < 9 + (Math.floor(i / 6) % 2); j += 1) s.p(x + 22 + i + j * 0.0, y - 72 + j, 1, 1, tone(c, -j * 0.025)); }
    s.p(x + 20, y - 42, 66, 3, "#c8d0dc"), s.p(x + 20, y - 42, 66, 1, "#ffffff"), s.disc(x + 96, y - 56, 5, 5, "#fffaf0"), s.disc(x + 96, y - 56, 3, 3, "#ff8ab0");
    // il cono: cialda a quadretti e tre palline
    for (let j = 0; j < 20; j += 1) { const w = 1 + j * 0.42; for (let i = -w; i <= w; i += 1) s.dot(x + 54 + i, y - 79 - j, (Math.round(i + j) % 4 === 0 || Math.round(i - j + 80) % 4 === 0) ? "#a8682c" : i > w * 0.4 ? "#c88a44" : "#e8b060"); }
    s.ball(x + 48, y - 101, 7, "#ff9ab8"), s.ball(x + 60, y - 101, 7, "#a8e0c0"), s.ball(x + 54, y - 109, 7, "#fff0d0"), s.disc(x + 54, y - 117, 2, 2, "#d82a3c"), void B, void T;
  },
  espresso: (s, x, y, _b, _B, T) => {
    // la griglia di sfoghi, il portapacchi con i sacchi, il corno postale
    for (let j = 0; j < 4; j += 1) s.veil(x + 100, y - 74 + j * 3, 9, 1, "#05060b", 0.5);
    s.p(x + 16, y - 92, 84, 1, "#c8d0dc"), s.p(x + 16, y - 88, 84, 1, "#8a929e"); for (let i = 0; i < 8; i += 1) s.p(x + 16 + i * 12, y - 92, 1, 6, "#8a929e");
    for (const [i, r, c] of [[28, 9, "#b89a6c"], [46, 11, "#a8885c"], [66, 8, "#c8ac80"]] as const) s.ball(x + i, y - 92, r * 0.72, c), s.p(x + i - 2, y - 92 - r * 0.8, 4, 2, "#6a4e34");
    s.disc(x + 134, y - 40, 4, 4, tone(T, 0.1)), s.disc(x + 134, y - 40, 2, 2, "#2a2432"), s.p(x + 126, y - 42, 7, 1, tone(T, 0.2));
  },
  sirena: (s, x, y, _b, _B, _T, on) => {
    // il lampeggiante, il faro di lato, una croce che è diventata una stella
    s.p(x + 92, y - 88, 26, 3, "#3a3e4a"), s.cyl(x + 95, y - 94, 9, 6, "#3a7ae0"), s.cyl(x + 107, y - 94, 9, 6, "#e04a5a"), s.g(x + 98, y - 92, 2, 2, "#c8e8ff", on ? 255 : 100), s.g(x + 110, y - 92, 2, 2, "#ffc8c8", on ? 255 : 100);
    s.box(x + 8, y - 88, 30, 4, "#c8d0dc", 0.3), s.ball(x + 119, y - 68, 3, "#e8ecf4");
    const [X, Y] = [x + 99, y - 58]; for (let i = 0; i < 3; i += 1) { const a = (i * Math.PI) / 3; s.line(X - Math.cos(a) * 7, Y - Math.sin(a) * 7, X + Math.cos(a) * 7, Y + Math.sin(a) * 7, "#3a7ae0", 3); } s.disc(X, Y, 1.5, 1.5, "#ffffff");
  },
  stambecco: (s, x, y, _b, B) => {
    // portapacchi, taniche, scaletta, verricello, snorkel, ruota di scorta sul portellone
    s.p(x + 4, y - 82, 104, 1, "#3a3c46"), s.p(x + 4, y - 78, 104, 1, "#22242c"); for (let i = 0; i < 10; i += 1) s.p(x + 4 + i * 11, y - 82, 1, 6, "#2c2e38");
    s.box(x + 10, y - 92, 9, 13, "#c83a30", 0.3), s.box(x + 21, y - 92, 9, 13, "#4a6a3c", 0.3), s.tube(x + 36, y - 88, 34, 8, "#8a6a48"), s.p(x + 44, y - 88, 1, 8, "#3a2c20"), s.p(x + 62, y - 88, 1, 8, "#3a2c20"), s.wood(x + 76, y - 86, 26, 4, "#a8743c", { vert: false, step: 2 });
    for (let j = 0; j < 8; j += 1) s.p(x + 68, y - 74 + j * 6, 6, 1, "#2c2e38"); s.p(x + 68, y - 78, 1, 50, "#3a3c46"), s.p(x + 73, y - 78, 1, 50, "#3a3c46");
    s.disc(x - 4, y - 48, 4, 13, "#1a1b22"), s.disc(x - 4, y - 48, 2, 7, tone(B, -0.2));
    s.cyl(x + 113, y - 82, 4, 34, "#22242c"), s.p(x + 111, y - 84, 8, 3, "#2c2e38"), s.box(x + 156, y - 29, 9, 7, "#4a4e5a", 0.3), s.p(x + 164, y - 26, 3, 2, "#e8b030");
    for (let i = 0; i < 4; i += 1) s.disc(x + 86 + i * 7, y - 86, 3, 3, "#d8dce4"), s.disc(x + 87 + i * 7, y - 86, 2, 2, "#fff0c0");
  },
  silenzio: (s, x, y, b, _B, T, on) => {
    // nessuna maniglia, una vena di luce, i sensori sul tetto
    for (let i = 18; i < b.L - 16; i += 1) s.g(x + i, y - b.belt + 1, 1, 1, tone(T, Math.sin(i / 12) * 0.2), on ? 255 : 150);
    s.p(x + 58, y - 82, 20, 3, "#2a3040"), s.p(x + 60, y - 84, 16, 2, "#3a4458"), s.g(x + 72, y - 83, 2, 1, "#7ef9ff");
    s.p(x + 18, y - 13, b.L - 40, 1, "#4a5468"), s.g(x + 60, y - 9, 40, 1, T, on ? 200 : 90);
  },
};
/** Il disegnino di ogni ditta, che si riconosce da lontano. */
export function signLogo(s: Pix, x: number, y: number, k: SignId, c: C) {
  const d = tone(c, -0.42);
  const f: Partial<Record<SignId, () => void>> = {
    pane: () => { s.disc(x, y + 1, 6, 4, "#c8843c"), s.disc(x - 1, y, 5, 3, "#e8a850"); for (const i of [-3, 0, 3]) s.line(x + i - 1, y + 1, x + i + 1, y - 2, "#fff0c0"); },
    pacchi: () => { s.box(x - 5, y - 4, 11, 9, "#c08a50", 0.25), s.p(x - 1, y - 4, 2, 9, "#f0d8a0"), s.p(x - 5, y - 1, 11, 1, "#8a5c30"); },
    fiori: () => { for (let i = 0; i < 5; i += 1) s.disc(x + Math.cos(i * 1.257) * 3, y - 1 + Math.sin(i * 1.257) * 3, 1.8, 1.8, c); s.disc(x, y - 1, 1.4, 1.4, "#ffd23d"), s.line(x, y + 3, x + 1, y + 6, "#3a8a4a"); },
    idraulico: () => { for (let j = -5; j < 5; j += 1) { const w = j < 0 ? (j + 5) * 0.7 : Math.sqrt(Math.max(0, 25 - j * j)) * 0.8; s.p(x - w, y + j, w * 2, 1, j < 0 ? c : tone(c, -0.12)); } s.p(x - 2, y + 1, 1, 2, "#ffffff"); },
    luce: () => { s.line(x + 2, y - 6, x - 3, y, "#e8a020", 2), s.p(x - 3, y, 6, 1, "#e8a020"), s.line(x + 2, y, x - 2, y + 6, "#e8a020", 2); },
    televisori: () => { s.box(x - 6, y - 4, 13, 9, "#6a4a8a", 0.3), s.p(x - 4, y - 2, 7, 5, "#c8f0ff"), s.line(x, y - 4, x - 3, y - 7, d), s.line(x, y - 4, x + 3, y - 7, d); },
    zanzare: () => { s.p(x - 1, y - 3, 2, 7, "#2a2c38"), s.disc(x - 4, y - 2, 3, 1.4, "#c8e8ff"), s.disc(x + 4, y - 2, 3, 1.4, "#c8e8ff"), s.line(x - 5, y + 5, x + 5, y - 6, "#d82a3c", 1); },
    lavanderia: () => { s.ball(x - 2, y + 1, 4, "#8ad0f8"), s.ball(x + 4, y - 3, 2.6, "#c8ecff"), s.dot(x - 3, y - 1, "#ffffff"); },
    giornali: () => { s.box(x - 6, y - 5, 12, 10, "#e8e8ec", 0.2), s.p(x - 4, y - 3, 8, 2, "#2a2c38"); for (const j of [1, 3]) s.p(x - 4, y + j, 8, 1, "#8a90a0"); },
    gelati: () => { for (let j = 0; j < 7; j += 1) s.p(x - 3 + j * 0.45, y + j, 6 - j * 0.9, 1, "#c8843c"); s.ball(x, y - 2, 4, "#7af0d8"); },
    traslochi: () => { s.p(x - 5, y - 1, 10, 6, "#f0d8a0"); for (let j = 0; j < 5; j += 1) s.p(x - 1 - j * 1.4, y - 6 + j, 2 + j * 2.8, 1, c); s.p(x - 1, y + 2, 3, 3, "#6a4430"); },
    orchestra: () => { s.disc(x - 3, y + 4, 2, 1.6, d), s.disc(x + 4, y + 2, 2, 1.6, d), s.p(x - 2, y - 5, 1, 9, d), s.p(x + 5, y - 6, 1, 8, d), s.line(x - 2, y - 5, x + 5, y - 6, d, 2); },
    acquario: () => { s.disc(x - 1, y, 4, 2.8, "#ff9a3c"), s.line(x + 3, y, x + 6, y - 3, "#ff9a3c"), s.line(x + 3, y, x + 6, y + 3, "#ff9a3c"), s.p(x + 5, y - 2, 1, 4, "#ff9a3c"), s.dot(x - 3, y - 1, "#1a1c26"); },
    lampioni: () => { s.p(x - 3, y - 4, 1, 10, d), s.line(x - 3, y - 5, x + 2, y - 5, d), s.disc(x + 3, y - 3, 2.4, 1.6, "#ffd23d"), s.veil(x + 1, y - 1, 5, 6, "#ffe8a0", 0.6); },
  };
  f[k]?.();
}

// ------------------------------------------------------------------ il cortile
export const YARD_W = 480;
export const YARD_H = 190;
const GY = 168;
export type YardView = { van: Livery; city: string; hour: number; sky: string; open: boolean; here: boolean; parabola: boolean; tent: boolean; road: boolean };
const made = new Map<string, Pix>();
/** Dove si tocca il furgone. */
export const yardSpot = (m: ModelId) => ({ x: Math.round(236 - BODY[m].L / 2), y: GY - 96, w: BODY[m].L, h: 98 });
function yard(v: YardView): Pix {
  const s = new Pix(YARD_W, YARD_H);
  const sky = skyAt(v.hour, v.sky), n = sky.night, on = n > 0.3;
  const z = hash(v.city) >>> 4, T = townOf(v.city), r = rnd(z);
  const st = T.styles[z % T.styles.length]!, wall = (T.walls ?? WALLS[st])[z % (T.walls ?? WALLS[st]).length]!, wall2 = WALLS[T.styles.at(-1)!]![(z >>> 3) % 4]!;
  s.ambient(sky.light, 0.82 * sky.lightK);
  town(s, 0, 0, YARD_W, 112, sky, z % 999, 1.15);
  // il muro in fondo, con il filo dei panni e i vasi
  s.bricks(0, 92, YARD_W, 46, tone(wall2, -0.14), { bw: 9, bh: 4, seed: z % 99 }), s.p(0, 88, YARD_W, 4, tone(wall2, 0.2)), s.p(0, 92, YARD_W, 1, tone(wall2, -0.5));
  for (let i = 0; i < 26; i += 1) { const X = r() * YARD_W, l = 5 + r() * 20; for (let j = 0; j < l; j += 1) s.dot(X + Math.sin(j / 3 + i) * 1.6, 90 + j, ["#4a7a3c", "#6a9a48", "#3a6438"][(i + j) % 3]!); }
  // la casa a sinistra
  s.plaster(0, 0, 122, 138, wall, 0.09, z % 77), s.p(118, 0, 4, 138, tone(wall, -0.3)), s.p(0, 126, 122, 12, tone(wall, -0.24)), s.p(0, 126, 122, 1, tone(wall, 0.16));
  for (const [wx, wy, k] of [[14, 14, 0], [58, 14, 1], [14, 66, 2]] as const) {
    const lit = on && (z >> k) % 3 !== 0;
    s.p(wx - 3, wy - 3, 32, 40, tone(wall, 0.22)), s.p(wx, wy, 26, 34, "#2a3040"), s.self = lit ? 230 : 40, s.fade(wx + 1, wy + 1, 24, 32, lit ? "#ffe0a0" : on ? "#28304c" : "#8ab4cc", lit ? "#ffb860" : on ? "#1c2238" : "#5a8aa8", 4), s.self = 0;
    s.p(wx + 12, wy, 2, 34, tone(wall, 0.3)), s.p(wx, wy + 13, 26, 2, tone(wall, 0.3)), s.box(wx - 9, wy - 1, 8, 36, ["#3c6a5a", "#5a4a7a", "#8a4a3c"][z % 3]!, 0.2), s.box(wx + 27, wy - 1, 8, 36, ["#3c6a5a", "#5a4a7a", "#8a4a3c"][z % 3]!, 0.2);
    for (let j = 0; j < 34; j += 3) s.veil(wx - 8, wy + j, 6, 1, "#05060b", 0.3), s.veil(wx + 28, wy + j, 6, 1, "#05060b", 0.3);
    s.p(wx - 4, wy + 36, 34, 3, tone(wall, 0.3)), s.p(wx - 4, wy + 39, 34, 1, tone(wall, -0.4));
    if (k !== 1) for (let i = 0; i < 9; i += 1) s.disc(wx + 1 + i * 3, wy + 33 - (i % 3), 2.2, 2.4, ["#4a8a44", "#d8405a", "#5a9a4c", "#ffb03c"][(i + k) % 4]!);
  }
  // la scala di ferro e la porta di servizio
  s.p(62, 78, 26, 60, "#4a3428"), s.wood(64, 80, 22, 58, ["#6a4a34", "#3c5a6a", "#7a3c34"][(z >>> 5) % 3]!, { step: 6 }), s.disc(83, 110, 1.4, 1.4, "#e0b050"), s.p(60, 74, 30, 4, tone(wall, 0.3)), s.cyl(108, 0, 5, 138, "#6a7078");
  // il garage a destra, aperto, con la luce dentro
  const gx = 366;
  s.p(gx - 8, 34, 122, 104, tone(wall2, 0.06)), s.bricks(gx - 8, 34, 122, 104, tone(wall2, 0.04), { bw: 8, bh: 4, seed: 5 }), s.p(gx - 14, 28, 128, 6, "#5a5e6a"), s.p(gx - 14, 28, 128, 1, "#a8b0bc");
  s.p(gx, 54, 96, 84, "#1a1c28"); s.self = 40; s.fade(gx + 2, 60, 92, 78, "#6a5a48", "#3a322e", 5); s.self = 0;
  for (let j = 0; j < 4; j += 1) s.box(gx + 1, 46 + j * 4, 94, 4, "#8a92a0", 0.3);
  for (let j = 0; j < 3; j += 1) { s.wood(gx + 10, 80 + j * 17, 44, 2, "#8a5a38", { vert: false, step: 2, seed: j }); for (let X = gx + 12; X < gx + 50; ) { const w = 3 + Math.floor(r() * 5), h = 5 + Math.floor(r() * 7); s.box(X, 80 + j * 17 - h, w, h, ["#c83a40", "#3a6ab0", "#d8a030", "#4a8a5a", "#8a8e9a", "#a86aa0"][Math.floor(r() * 6)]!, 0.3), X += w + 1; } }
  s.box(gx + 62, 74, 28, 26, "#6a4c34", 0.2); for (let i = 0; i < 9; i += 1) s.line(gx + 65 + (i % 5) * 5, 77 + Math.floor(i / 5) * 12, gx + 66 + (i % 5) * 5, 84 + Math.floor(i / 5) * 12, ["#c8d0dc", "#e0a040", "#d8dce4"][i % 3]!);
  s.box(gx + 60, 116, 32, 22, "#b83a34", 0.28); for (let j = 0; j < 3; j += 1) s.p(gx + 62, 119 + j * 6, 28, 4, "#d85a4c"), s.p(gx + 73, 120 + j * 6, 6, 1, "#f4d0c0");
  s.p(gx + 46, 60, 1, 7, "#22242c"), s.p(gx + 40, 66, 13, 3, "#3a6a4a"), s.g(gx + 43, 69, 7, 2, "#fff4c8");
  s.lamp(gx + 46, 86, 60, "#ffc880", 0.8 + n * 0.5, 0.9);
  // il pavimento di pietra
  for (let y = 138; y < YARD_H; y += 1) { const k = (y - 138) / 52, row = Math.floor((y - 138) ** 0.86 / 4.2); for (let x = 0; x < YARD_W; x += 1) { const u = (x - 240) / (0.55 + k * 0.7) + row * 7 + 900, c = Math.floor(u / 13), e = u % 13 < 1 || Math.floor((y - 137) ** 0.86 / 4.2) !== row; s.dot(x, y, e ? "#3e3c48" : tone("#8a8490", (grain(c, row, z % 50) - 0.5) * 0.36 + (grain(x, y, 2) - 0.5) * 0.1 - 0.06)); } }
  s.shade(0, 138, YARD_W, 5, 0.6);
  for (const [X, Y, R] of [[150, 178, 20], [330, 182, 14]] as const) for (let j = -3; j <= 3; j += 1) for (let i = -R; i <= R; i += 1) if ((i / R) ** 2 + (j / 3) ** 2 < 0.8 + grain(i, j) * 0.3) s.veil(X + i, Y + j, 1, 1, "#1a1a28", 0.4);
  if (v.sky === "neve") {
    for (let x = 122; x < YARD_W; x += 1) { const k = 2 + smooth(x, 0, 9, 4) * 3, Y = x < 352 ? 89 : 29; s.p(x, Y - k, 1, k, "#e8f0fa"); }
    for (const X of [9, 53]) s.p(X, 49, 36, 2, "#e8f0fa");
    for (let y = 140; y < YARD_H; y += 1) for (let x = 0; x < YARD_W; x += 1) if (smooth(x, y * 2, 14, 6) + grain(x, y) * 0.16 > 0.44) s.dot(x, y, tone("#dce6f4", (smooth(x, y * 2, 9, 3) - 0.6) * 0.3));
  }
  // le cose lasciate in giro
  for (let i = 0; i < 3; i += 1) s.disc(352, 160 - i * 6, 13, 5, "#17181f"), s.disc(352, 159 - i * 6, 13, 4.6, "#2c2e38"), s.disc(352, 159 - i * 6, 6, 2, "#0c0d12");
  s.cyl(16, 142, 18, 26, "#3a6a9a"), s.p(16, 149, 18, 1, "#1c3a5a"), s.p(16, 159, 18, 1, "#1c3a5a"), s.disc(25, 142, 9, 2.6, "#5a8ab8");
  s.box(40, 154, 17, 13, "#c84a34", 0.3), s.p(44, 151, 9, 2, "#8a2c20"), s.p(43, 158, 11, 5, "#f0d060");
  s.box(430, 150, 24, 18, "#a8743c", 0.25), s.p(430, 158, 24, 1, "#6a4420"), s.box(436, 140, 16, 11, "#b8844a", 0.25);
  // il lampione a muro
  s.p(122, 56, 13, 2, "#2a2e3a"), s.p(131, 58, 9, 3, "#2a2e3a"); if (on) s.g(132, 61, 7, 3, "#fff0c0"), s.lamp(136, 90, 105, "#ffc070", 0.95 * n, 1.1), s.cone(135, 62, 168, 5, 90, "#ffd08a", 0.42 * n);
  if (on) s.p(350, 60, 9, 2, "#2a2e3a"), s.p(347, 62, 7, 3, "#2a2e3a"), s.g(347, 65, 7, 2, "#fff0c0"), s.lamp(332, 116, 120, "#ffd0a0", 0.62 * n, 0.8);
  const wet = /pioggia|temporale/.test(v.sky);
  const L = BODY[v.van.model].L;
  if (v.open || v.here) if (!v.road) vanSide(s, 236 - L / 2, GY, v.van, { on, parabola: v.parabola, tent: v.tent });
  if (!v.open) { // un telo sopra, le foglie, l'erba attorno alle ruote
    for (let i = -6; i < L + 6; i += 1) { const h = 84 - Math.max(0, i - 104) * 0.75 + Math.sin(i / 9) * 1.4 - (i < 0 ? 4 : 0); for (let j = 20 + Math.round(Math.sin(i / 7) * 4); j < h; j += 1) { const f = Math.sin(i / 5.5 + j / 22) * 0.16 + (j > h - 2 ? 0.3 : j < 30 ? -0.2 : 0); s.p(236 - L / 2 + i, GY - j, 1, 1, tone("#6a7a8c", f)); } }
    for (let i = 0; i < 5; i += 1) s.p(236 - L / 2 + 14 + i * 32, GY - 78, 2, 52, "#c8b080");
    for (let i = 0; i < 60; i += 1) { const X = 236 - L / 2 + r() * L; s.line(X, GY + 1, X + (r() - 0.5) * 4, GY - 3 - r() * 7, i % 2 ? "#5a8a44" : "#7aa850"); }
    for (let i = 0; i < 26; i += 1) s.p(160 + r() * L, GY - 30 - r() * 56, 2, 1, ["#c8843c", "#a85a2c", "#d8a840"][i % 3]!);
  }
  if (v.open && v.road) { for (const [a, b] of [[172, 200], [262, 292]] as const) for (let i = a; i < b; i += 1) s.veil(i, GY - 2 + (i % 2), 1, 2, "#16171f", 0.5); s.drop(236, GY, 40, 3, 0.3); }
  if (wet) s.shade(0, 138, YARD_W, 52, 0.86);
  for (let i = 0; i < 5; i += 1) s.shade(0, 0, 22 - i * 4, YARD_H, 0.95), s.shade(YARD_W - 22 + i * 4, 0, 22 - i * 4, YARD_H, 0.95);
  s.develop(7);
  return s;
}
export function drawYard(g: G, v: YardView, t: number) {
  const key = JSON.stringify([v.van, v.city, Math.floor(v.hour * 2), v.sky, v.open, v.here, v.parabola, v.tent, v.road]);
  let s = made.get(key);
  if (!s) { if (made.size > 4) made.clear(); made.set(key, (s = yard(v))); }
  s.begin();
  const on = skyAt(v.hour, v.sky).night > 0.3, z = hash(v.city) >>> 4;
  // i panni stesi, che si muovono
  s.sag(122, 44, 352, 40, 9, "#c8ccd8");
  const wind = v.sky === "vento" ? 3 : 1;
  for (let i = 0; i < 9; i += 1) { const X = 142 + i * 23, k = (X - 122) / 230, Y = 44 - k * 4 + Math.sin(k * Math.PI) * 9, w = 9 + ((z >> i) % 4) * 2, h = 12 + ((z >> (i + 2)) % 3) * 4, c = ["#f0ece0", "#c84a5a", "#4a7ab8", "#e8c050", "#8ab88a", "#d8a0c0"][(z + i * 5) % 6]!; if ((z >> i) % 5 === 0) continue; for (let j = 0; j < h; j += 1) { const o = Math.sin(t / 420 + i + j / 5) * (j / h) * 1.6 * wind; s.p(X + o, Y + j, w, 1, tone(c, j < 2 ? 0.1 : -0.04 - (j / h) * 0.14)), s.p(X + o + w - 2, Y + j, 2, 1, tone(c, -0.26)); } s.p(X + 1, Y - 1, 1, 2, "#c89a5c"), s.p(X + w - 2, Y - 1, 1, 2, "#c89a5c"); }
  // chi sistema qualcosa in garage, il gatto sul muro, le falene
  person(s, 414, 137, null, { pose: Math.floor(t / 5200) % 3 === 0 ? "stand" : "read", seed: z % 37, frame: 0, dir: -1, kit: { coat: "tuta" } });
  cat(s, 300 + (z % 40), 88, ["#d88a4a", "#3a3640", "#c8c4bc"][z % 3]!, Math.floor(t / 11000) % 3 === 0, Math.sin(t / 600));
  if (on) for (let i = 0; i < 4; i += 1) s.g(136 + Math.sin(t / 310 + i * 2) * 8, 66 + Math.cos(t / 230 + i) * 6, 1, 1, "#fff0c0");
  if (v.open && v.here && !v.road) {
    const b = BODY[v.van.model], x = 236 - b.L / 2;
    if (v.van.model === "silenzio") { const X = x + 18 + ((t / 22) % (b.L - 34)); s.g(X, GY - b.belt + 1, 7, 1, "#ffffff"); }
    if (v.van.model === "sirena" && Math.floor(t / 4000) % 4 === 0) { const l = Math.floor(t / 180) % 2; for (let j = -12; j < 12; j += 1) for (let i = -12; i < 12; i += 1) { const d = Math.hypot(i, j); if (d < 12) s.beam(x + (l ? 100 : 111) + i, GY - 91 + j, l ? "#3a7aff" : "#ff3a4a", 0.7 * (1 - d / 12)); } }
    if (v.van.model === "sorbetto" || v.van.model === "pagnotta") for (let i = 0; i < 3; i += 1) { const k = (t / 3400 + i / 3) % 1; s.fogDisc(x + 58 + Math.sin(k * 6 + i) * 4, GY - 94 - k * 26 - (v.van.model === "sorbetto" ? 26 : 0), 2 + k * 4, "#fff0d8", 0.22 * (1 - k)); }
  }
  falling(s, YARD_W, v.sky, t, on);
  s.flush(g);
}
