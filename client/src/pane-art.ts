// La cornice del finestrino: chi fotografa da bordo ha sempre un vetro davanti. Ogni mezzo ha il suo: legno e tende sul treno
// d'epoca, gomma e tavolino sull'alta velocità, un oblò con i bulloni sulla nave, la plastica color panna e l'ala in aereo.
import { PH, PW } from "../../shared/photo.ts";
import type { Kind, Style } from "../../shared/travel.ts";
import { bayer, grain, mix, tone, type C } from "./pix.ts";

type Look = { x: number; y: number; w: number; h: number; n: number; wall: C; rim: C; rub: C; drape?: C; wood?: boolean; bolts?: boolean; desk?: C };
const OLD = { x: 16, y: 10, w: 208, h: 126, n: 14 };
const LOOK: Record<Style, Look> = {
  epoca: { ...OLD, wall: "#7a4428", rim: "#d8a848", rub: "#3a1e14", drape: "#a83040", wood: true, desk: "#8a5230" },
  notte: { ...OLD, wall: "#34406c", rim: "#b8bcc8", rub: "#181c30", drape: "#2c5a88", desk: "#a87850" },
  veloce: { x: 9, y: 9, w: 222, h: 130, n: 7, wall: "#d8dce4", rim: "#a8b0bc", rub: "#2a2e38", desk: "#c0c6d0" },
  acciaio: { x: 13, y: 12, w: 214, h: 122, n: 9, wall: "#b4bcc8", rim: "#e4e8f0", rub: "#22262e", desk: "#8a929e" },
  russo: { ...OLD, wall: "#8a5c34", rim: "#c8ccd4", rub: "#2c1c12", drape: "#e8dcc0", wood: true, desk: "#e4d8c0" },
  coloniale: { ...OLD, wall: "#3c6a4c", rim: "#d8b868", rub: "#1c3024", drape: "#e4c890", wood: true, desk: "#7a4c2c" },
  traghetto: { x: 14, y: 12, w: 212, h: 130, n: 5, wall: "#e4e8ea", rim: "#c8ccd0", rub: "#34424c", bolts: true },
  liner: { x: 36, y: 4, w: 168, h: 152, n: 2, wall: "#7c4a2c", rim: "#e0b04c", rub: "#4a2c18", bolts: true, wood: true },
  cargo: { x: 40, y: 6, w: 160, h: 148, n: 2, wall: "#8c9a8c", rim: "#b0b8b4", rub: "#2c3430", bolts: true },
  battello: { x: 12, y: 10, w: 216, h: 126, n: 12, wall: "#f0e4c8", rim: "#4a8a7c", rub: "#2c4a44", wood: true, desk: "#b87c48" },
  jet: { x: 44, y: 5, w: 152, h: 148, n: 3, wall: "#e4e2dc", rim: "#c8c6c0", rub: "#5a5e68" },
  elica: { x: 38, y: 8, w: 164, h: 140, n: 4, wall: "#c8c0ac", rim: "#a89c84", rub: "#4a463c" },
};
/** `raw` è la foto già tagliata, un colore a punto. */
export function paneOn(raw: Int32Array, kind: Kind, style: Style, dark: number, seed: number) {
  const L = LOOK[style];
  const [cx, cy, a, b] = [L.x + L.w / 2, L.y + L.h / 2, L.w / 2, L.h / 2];
  const at = (x: number, y: number) => y * PW + x;
  if (kind === "aereo") wing(raw, style, dark);
  // quanto si è fuori dal vetro, in punti: sotto zero si vede fuori
  const out = (x: number, y: number) => { const [u, v] = [Math.abs(x + 0.5 - cx) / a, Math.abs(y + 0.5 - cy) / b]; const q = (u ** L.n + v ** L.n) ** (1 / L.n); return (q - 1) * Math.min(a, b); };
  const dim = -0.42 * dark;
  const q8 = (v: number) => Math.round(v * 14) / 14;
  for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) {
    const d = out(x, y);
    const i = at(x, y);
    const lit = (x + y) / (PW + PH);
    if (d < 0) {
      if (d > -3) raw[i] = mix(raw[i]!, "#0a0c14", d > -1.2 ? 0.5 : 0.24);
      // il riflesso del vetro: due strisce oblique, a retino
      const k = (x + y * 0.8 + (seed % 60)) % 190;
      if ((k < 13 || (k > 18 && k < 22)) && (x + y) % 2 === 0) raw[i] = mix(raw[i]!, "#ffffff", 0.12);
      continue;
    }
    const nx = (x - cx) / a;
    const ny = (y - cy) / b;
    const lean = (nx + ny) / 2; // la luce entra dal vetro e prende il bordo opposto
    let c: number;
    if (d < 3) c = tone(L.rub, q8(lean * 0.3 + (d < 1 ? -0.1 : 0.06)));
    else if (d < 8) c = tone(L.rim, q8((d < 4.2 ? 0.34 : d > 6.8 ? -0.42 : 0.06) + lean * 0.4));
    else {
      const g = L.wood ? (grain(Math.floor(x / 11), y, 7) - 0.5) * 0.24 + (y % 26 === 0 ? -0.3 : 0) : (grain(x, y, 8) - 0.5) * 0.05;
      c = tone(L.wall, q8(-0.06 + (0.5 - lit) * 0.24 + g + (bayer(x, y) - 0.5) * 0.05 - (d < 11 ? 0.2 : 0)));
    }
    raw[i] = tone(c, dim);
  }
  if (L.bolts) {
    const big = L.n < 3;
    const n = big ? 12 : 16;
    for (let k = 0; k < n; k += 1) {
      const t = ((k + 0.5) / n) * Math.PI * 2;
      const [px, py] = [Math.cos(t), Math.sin(t)];
      const f = 1 / (Math.abs(px) ** L.n + Math.abs(py) ** L.n) ** (1 / L.n);
      const [X, Y] = [Math.round(cx + px * f * (a + (big ? 5 : 11))), Math.round(cy + py * f * (b + (big ? 5 : 11)))];
      for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) if (Math.hypot(i, j) < 2.5 && X + i >= 0 && X + i < PW && Y + j >= 0 && Y + j < PH) raw[at(X + i, Y + j)] = tone(L.rim, (i + j < -1 ? 0.45 : i + j > 1 ? -0.45 : 0.1) + dim * 0.8);
    }
  }
  if (L.drape) for (const side of [0, 1]) for (let y = 4; y < 142; y += 1) {
    // la tenda raccolta: larga in alto, stretta al laccio, morbida sotto
    const t = y / 142;
    const w = Math.round(t < 0.66 ? 36 - 22 * Math.sin((t / 0.66) * 1.57) ** 1.6 : 14 + 9 * Math.sin(((t - 0.66) / 0.34) * 1.7));
    for (let i = 0; i < w; i += 1) {
      const X = side ? PW - 1 - i : i;
      const f = Math.sin((i / w) * 13 + side) * 0.24 + (i > w - 2 ? -0.3 : 0) + (side ? 0.06 : -0.06);
      raw[at(X, y)] = t > 0.645 && t < 0.685 ? tone("#e8c058", q8(f * 0.8) + dim) : tone(L.drape, q8(f - t * 0.1) + dim);
    }
    if (y === 141) for (let i = 0; i < w; i += 1) { const X = side ? PW - 1 - i : i; raw[at(X, 142)] = mix(raw[at(X, 142)]!, "#0a0810", 0.5); }
  }
  if (L.drape) for (let y = 0; y < 5; y += 1) for (let x = 0; x < PW; x += 1) raw[at(x, y)] = tone(L.rim, (y === 0 ? 0.3 : y === 4 ? -0.5 : 0) + dim);
  if (L.desk) for (let y = 148; y < PH; y += 1) for (let x = 0; x < PW; x += 1) raw[at(x, y)] = tone(L.desk, q8((y === 148 ? 0.34 : y === 149 ? 0.12 : -0.05) + (L.wood ? (grain(Math.floor(x / 14), y, 3) - 0.5) * 0.16 : 0) - (y - 148) * 0.012 + (0.5 - x / PW) * 0.1) + dim);
}
/** L'ala, e la luce rossa in punta. */
function wing(raw: Int32Array, style: Style, dark: number) {
  const prop = style === "elica";
  const metal = prop ? "#e8dcc4" : "#ccd4de";
  const set = (x: number, y: number, c: number) => { if (x >= 0 && x < PW && y >= 0 && y < PH) raw[y * PW + x] = c; };
  for (let x = 70; x < PW; x += 1) {
    const k = (x - 70) / (PW - 70);
    const top = Math.round(prop ? 104 + k * 6 : 106 + k * 16);
    const bot = Math.round(prop ? 110 + k * 15 : 110 + k * 46);
    for (let y = top; y <= bot; y += 1) { const v = (y - top) / Math.max(1, bot - top); set(x, y, tone(metal, (y === top ? 0.42 : v > 0.72 ? -0.34 : v > 0.68 ? -0.5 : 0.04 - v * 0.14) - dark * 0.5 + (Math.abs(((x - v * 40) % 46) - 1) < 1 && v > 0.1 && v < 0.68 ? -0.16 : 0))); }
  }
  if (!prop) for (let j = 0; j < 15; j += 1) for (let i = 0; i < 6 - j / 4; i += 1) set(70 - Math.round(j * 0.5) + i, 106 - j, tone("#d84a4a", (i === 0 ? 0.3 : -0.05) - dark * 0.4));
  else { for (let j = -7; j <= 7; j += 1) for (let i = -17; i <= 13; i += 1) if (Math.hypot(i / 17, j / 7) < 1) set(150 + i, 112 + j, tone("#c8503c", (j < -3 ? 0.3 : j > 3 ? -0.35 : 0) - dark * 0.45)); for (let j = -27; j <= 27; j += 1) for (let i = -5; i <= 5; i += 1) { const d = Math.hypot(i / 5, j / 27); if (d < 1) set(131 + i, 112 + j, mix(raw[(112 + j) * PW + 131 + i]!, "#f0f4fa", d > 0.8 ? 0.4 : (i + j) % 2 ? 0.1 : 0.22)); } for (let j = -2; j <= 2; j += 1) set(131, 112 + j, 0x3a3038), set(132, 112 + j, 0x8a8088); }
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) set(68 + i, (prop ? 105 : 107) + j, 0xff4a4a);
}
