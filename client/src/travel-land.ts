// Il mondo fuori dal finestrino. Quattro strati che scorrono a velocità diverse, generati a tratti mentre arrivano: ogni
// colonna sa che paesaggio attraversa la linea in quel punto, che ora è lì e che tempo fa. Vicino alle città crescono le
// periferie, poi il profilo dei monumenti, poi la stazione. Le misure sono di una scena da 480 × 270.
import { t as tr } from "./i18n.ts";
import type { Weather } from "../../shared/crowd.ts";
import type { Land } from "../../shared/travel.ts";
import { EMPTY } from "./figure.ts";
import { Pix, bayer, grain, hash, mix, rnd, smooth, snap, tone, type C, type Sky } from "./pix.ts";
import { WALLS } from "./street-art.ts";
import { townOf, wordW, write, type Style as House } from "./towns-art.ts";

/** Il nome di una città com'è scritto sui cartelli: nella lingua di chi gioca, in maiuscolo e senza accenti. */
export const signOf = (city: string) => tr(city).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

export const TW = 480;
export const TH = 270;
/** L'orizzonte, dove poggia la campagna vicina, la testa della rotaia. */
export const HZ = 134;
export const NEAR = 160;
export const RAIL = 232;
export const CH = 240;
const PAD = 72;

export type Tract = { s0: number; s1: number; lands: Land[]; from: string; to: string };
export type Way = { tracts: Tract[]; seed: number };
/** Che cosa c'è intorno quando si sono fatti S pixel di strada. */
export function landAt(w: Way, S: number): Land {
  const t = w.tracts.find((q) => S < q.s1) ?? w.tracts.at(-1)!;
  const f = Math.max(0, Math.min(0.9999, (S - t.s0) / Math.max(1, t.s1 - t.s0)));
  return t.lands[Math.floor(f * t.lands.length)]!;
}
/** Le città lungo la strada: dove sta ognuna. */
export const stationsOf = (w: Way) => [{ S: w.tracts[0]!.s0, city: w.tracts[0]!.from }, ...w.tracts.map((t) => ({ S: t.s1, city: t.to }))];

// ------------------------------------------------------------------ di che cosa è fatto ogni paesaggio
type Biome = {
  /** il profilo in fondo: quanto si alza, quanto è aguzzo, di che colore, se ha la neve */
  far: [number, number, number, C, boolean?];
  /** la campagna a mezza distanza: quanto ondula, i colori dei campi */
  mid: [number, C[]];
  near: [number, C, C];
  sea?: boolean;
  /** che cosa ci cresce e ci abita: a mezza distanza e da vicino, con quanto è frequente */
  small: [string, number][];
  big: [string, number][];
};
const B: Record<Land, Biome> = {
  campi: { far: [8, 16, 0, "#6a8a78"], mid: [5, ["#8aa04a", "#c8b050", "#6a8c40", "#a88a50", "#d0bc60", "#7a9a48"]], near: [3, "#7a9a40", "#c0a848"], small: [["siepe", 5], ["alberi", 4], ["villa", 2], ["borgo", 1.4], ["pioppi", 2], ["traliccio", 0.8]], big: [["quercia", 4], ["pioppo", 3], ["casa", 1.6], ["fienile", 1], ["balle", 1.6], ["mucche", 1.6], ["siepe", 3], ["pecore", 1]] },
  colline: { far: [16, 24, 0, "#6a8878"], mid: [14, ["#7a9a4a", "#92a850", "#5e843e", "#a89a58", "#88a048"]], near: [7, "#7a9848", "#98a850"], small: [["vigna", 4], ["cipressi", 3], ["villa", 2.4], ["alberi", 3], ["borgo", 1.4], ["torre", 0.5]], big: [["cipresso", 4], ["ulivo", 3], ["casa", 1.8], ["vigna", 2.4], ["quercia", 2], ["muretto", 2], ["pecore", 1]] },
  alpi: { far: [34, 56, 1, "#6c7ca0", true], mid: [20, ["#4e7a48", "#3f6a44", "#5c8850", "#4a7048"]], near: [8, "#5c8a48", "#7aa058"], small: [["abeti", 7], ["baita", 1.6], ["borgo", 0.9]], big: [["abete", 7], ["baita", 1.4], ["mucche", 1.2], ["masso", 2], ["legna", 0.8]] },
  taiga: { far: [8, 16, 0, "#4e6a78"], mid: [7, ["#3c5e48", "#466a4c", "#34543f"]], near: [4, "#5a7450", "#6a8458"], small: [["abeti", 9], ["betulle", 3], ["izba", 0.8]], big: [["abete", 6], ["betulla", 5], ["izba", 0.9], ["legna", 0.8], ["masso", 0.8]] },
  steppa: { far: [3, 9, 0, "#8a8a78"], mid: [4, ["#b0a458", "#a89a50", "#bcae64", "#98924c"]], near: [3, "#b0a050", "#c4b468"], small: [["yurta", 1], ["traliccio", 1.4], ["ciuffi", 6], ["kurgan", 0.6]], big: [["ciuffi", 6], ["yurta", 0.9], ["cavalli", 1.1], ["masso", 0.8], ["pecore", 1.2], ["pozzo", 0.5]] },
  deserto: { far: [6, 14, 0, "#b07a5c"], mid: [9, ["#d8a868", "#e0b478", "#cc9858", "#d4a060"]], near: [6, "#d8a860", "#e8c080"], small: [["mesa", 1.2], ["cactus", 3], ["ciuffi", 4], ["oasi", 0.7]], big: [["cactus", 3], ["masso", 3], ["ciuffi", 4], ["teschio", 0.4], ["pompa", 0.7], ["tenda", 0.7]] },
  savana: { far: [4, 9, 0, "#9a8a78"], mid: [4, ["#c0a050", "#b89848", "#ccae5c", "#a89040"]], near: [3, "#c4a04c", "#d8b860"], small: [["acacie", 5], ["ciuffi", 5], ["capanne", 1], ["kili", 0.35]], big: [["acacia", 5], ["ciuffi", 5], ["termite", 1.2], ["baobab", 1], ["capanna", 0.9], ["zebre", 1]] },
  giungla: { far: [22, 34, 0.3, "#4a7a6c"], mid: [12, ["#2f6a40", "#3a7a48", "#286038", "#428450"]], near: [6, "#3c7a3c", "#4e8c44"], small: [["chiome", 10], ["palme", 4], ["capanne", 0.8]], big: [["gigante", 5], ["palma", 4], ["banano", 4], ["palafitta", 0.8], ["felci", 4]] },
  risaie: { far: [18, 40, 0.55, "#5e8a80"], mid: [6, ["#7ab058", "#94c068", "#68a050", "#a8c878"]], near: [2, "#78b050", "#98c460"], small: [["acqua", 7], ["bambu", 3], ["pagoda", 0.6], ["capanne", 1.4], ["palme", 1.6]], big: [["acqua", 5], ["bambu", 3], ["palma", 2], ["cappello", 2], ["palafitta", 1], ["bufalo", 1]] },
  costa: { far: [0, 10, 0.2, "#6a8a9c"], mid: [0, ["#3a7ea0"]], near: [6, "#a8a860", "#d8c890"], sea: true, small: [["vela", 1.6], ["isolotto", 0.8], ["barca", 1.4]], big: [["pino", 4], ["casa", 1.8], ["agave", 2.4], ["scogli", 2.4], ["ombrelloni", 1.2], ["barchetta", 1], ["palma", 1.4]] },
  mare: { far: [0, 0, 0, "#6a8a9c"], mid: [0, ["#2c6a94"]], near: [0, "#2c6a94", "#3c7aa4"], sea: true, small: [["vela", 0.7], ["nave", 0.6]], big: [] },
  isole: { far: [0, 16, 0.3, "#5c8494"], mid: [0, ["#2f7898"]], near: [5, "#6a9a58", "#8ab068"], sea: true, small: [["isolotto", 2.6], ["vela", 1], ["barca", 1]], big: [["pino", 4], ["palma", 2], ["scogli", 3], ["casa", 1], ["barchetta", 1.4]] },
  ghiaccio: { far: [22, 40, 0.8, "#8aa4c4", true], mid: [8, ["#dce8f4", "#c8d8ec", "#e8f0f8", "#d0def0"]], near: [5, "#dce8f4", "#f0f6fc"], small: [["abeti", 1.6], ["izba", 0.5], ["sastrugi", 5], ["traliccio", 0.7]], big: [["abete", 1.6], ["izba", 0.6], ["masso", 1.4], ["sastrugi", 5], ["palo", 1]] },
  fiume: { far: [6, 14, 0, "#5e8278"], mid: [4, ["#6a9a50", "#7aa858", "#5a8a48"]], near: [3, "#6a9848", "#8aac58"], small: [["fiume", 9], ["alberi", 4], ["villa", 1]], big: [["salice", 4], ["canne", 5], ["barchetta", 1.4], ["casa", 1], ["quercia", 1.6]] },
};
const BUILT: [string, number][] = [["palazzo", 9], ["fabbrica", 1.4], ["serbatoio", 1], ["alberi", 1.6]];

// ------------------------------------------------------------------ il pennello dei dintorni
export type Env = { s: Pix; sky: Sky; night: number; snow: boolean; wind: boolean; q: () => number };
const lit = (e: Env, x: number, y: number, w: number, h: number, dark: C, k = 0.7, c: C = "#ffd27a") => {
  if (e.night > 0.35 && e.q() < k) e.s.g(x, y, w, h, c), w > 1 && h > 1 && e.s.g(x, y, w, 1, tone(c, 0.3)), e.s.lamp(x + w / 2, y + h, 7 + w * 2, c, 0.34);
  else e.s.p(x, y, w, h, dark), e.s.dot(x, y, tone(dark, 0.3));
};
/** Fumo a retino: punti pieni e punti vuoti, così va bene anche sopra il cielo che si vedrà dopo. */
function puff(s: Pix, x: number, y: number, r: number, c: C, k: number) {
  for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) if (i * i + j * j <= r * r + 0.4 && bayer(Math.round(x) + i, Math.round(y) + j) + 0.5 < k * (1.25 - (i * i + j * j) / (r * r + 0.4) * 0.6)) s.dot(x + i, y + j, tone(c, j < 0 ? 0.12 : -0.1));
}
/** Una chioma a palle di foglie: buia sotto, chiara dove prende il sole. */
function leaves(e: Env, x: number, y: number, rx: number, ry: number, c: C, seed: number, dense = 1) {
  const { s } = e;
  for (let j = -Math.ceil(ry); j <= ry; j += 1)
    for (let i = -Math.ceil(rx); i <= rx; i += 1) {
      const n = smooth(i + 40, j + 40, 3.2, seed) * 0.5 + grain(i, j, seed) * 0.12;
      const d = (i / rx) ** 2 + (j / ry) ** 2 + n * 0.55;
      if (d > 1.12 * dense) continue;
      const l = -(i / rx) * 0.45 - (j / ry) * 0.75 + (n - 0.28) * 1.5;
      const v = l > 0.62 ? 0.3 : l > 0.3 ? 0.14 : l > -0.05 ? 0 : l > -0.42 ? -0.17 : -0.33;
      s.dot(x + i, y + j, e.snow && j < -ry * 0.3 + n * 6 && l > 0 ? mix(c, "#f0f6ff", 0.85) : tone(c, v));
    }
}
function conifer(e: Env, x: number, y: number, h: number, c: C, seed: number) {
  const { s } = e;
  s.p(x, y - 3, h > 24 ? 2 : 1, 3, "#4a3428");
  const n = Math.max(3, Math.round(h / 5));
  const th = (h - 3) / n;
  for (let k = 0; k < n; k += 1)
    for (let j = 0; j < th + 1; j += 1) {
      const f = (k + (j / th) * 0.85) / n; // 0 in cima
      const w = Math.max(0, Math.round(f * h * 0.27 * (0.7 + 0.42 * (j / th)) + (grain(j, k, seed) - 0.5) * 2));
      const yy = y - h + Math.round(k * th + j);
      for (let i = -w; i <= w; i += 1) {
        const edge = i < -w * 0.3;
        const v = (edge ? 0.14 : i > w * 0.35 ? -0.24 : -0.04) + (j < 1 && k ? -0.18 : 0) + (grain(i, yy, seed) < 0.2 ? -0.12 : 0);
        s.dot(x + i, yy, e.snow && j < 2 && grain(i, k, seed) < 0.75 ? "#e8f0fa" : tone(c, v));
      }
    }
  s.dot(x, y - h, tone(c, 0.2));
}
function palm(e: Env, x: number, y: number, h: number, seed: number) {
  const { s } = e;
  const lean = (grain(seed, 2) - 0.5) * h * 0.36;
  for (let j = 0; j < h; j += 1) { const k = j / h; const X = x + lean * k * k; s.p(X, y - j, h > 24 ? 2 : 1, 1, j % 3 ? "#9a7a54" : "#6e5238"), h > 24 && s.dot(X + 1, y - j, "#6e5238"); }
  const X = x + lean;
  const Y = y - h;
  const r = h * 0.42;
  for (let k = 0; k < 9; k += 1) {
    const a = -2.9 + (k / 8) * 2.7 + (grain(seed, k) - 0.5) * 0.3;
    for (let q = 0; q < r; q += 0.7) {
      const u = q / r;
      const px = X + Math.cos(a) * q;
      const py = Y + Math.sin(a) * q * 0.62 + u * u * r * 0.72;
      const c = k % 3 === 0 ? "#2c6a38" : k % 3 === 1 ? "#4a9048" : "#3a7c40";
      s.dot(px, py, tone(c, 0.12 - u * 0.2));
      if (u > 0.15 && h > 16) s.p(px, py + 1, 1, 1 + Math.round((1 - u) * 2.5), tone(c, -0.14));
    }
  }
  h > 20 && (s.dot(X, Y + 1, "#8a5a2c"), s.dot(X + 1, Y + 2, "#a87038"));
}
function umbrella(e: Env, x: number, y: number, h: number, c: C, seed: number) {
  // l'acacia della savana e il pino marittimo: tronco sottile, chioma piatta
  const { s } = e;
  const r = h * 0.62;
  s.line(x, y, x + 1, y - h * 0.72, "#5a4030", h > 24 ? 2 : 1), s.line(x, y - h * 0.4, x - r * 0.45, y - h * 0.78, "#5a4030"), s.line(x + 1, y - h * 0.45, x + r * 0.5, y - h * 0.8, "#4a3428");
  leaves(e, x, y - h * 0.86, r, h * 0.16 + 1, c, seed), leaves(e, x + r * 0.3, y - h * 0.95, r * 0.55, h * 0.1 + 1, c, seed + 1);
}
function trunk(e: Env, x: number, y: number, h: number, c: C = "#5a4032", w = 3) {
  e.s.p(x - (w >> 1), y - h, w, h, c), e.s.p(x - (w >> 1), y - h, 1, h, tone(c, 0.22)), w > 2 && e.s.p(x + (w >> 1), y - h, 1, h, tone(c, -0.3)), e.s.p(x - (w >> 1) - 1, y - 1, w + 2, 1, tone(c, -0.2));
}
/** Una casa di campagna vista di fianco, con il tetto spiovente. */
function cottage(e: Env, x: number, y: number, w: number, h: number, wall: C, roof: C, o: { door?: C; thatch?: boolean; chimney?: boolean; wood?: boolean; steep?: number } = {}) {
  const { s, q } = e;
  const rh = Math.round(h * (o.steep ?? 0.62));
  s.p(x, y - h, w, h, wall);
  if (o.wood) for (let j = 0; j < h; j += 3) s.p(x, y - h + j, w, 1, tone(wall, -0.24));
  else for (let i = 0; i < (w * h) / 26; i += 1) s.dot(x + q() * w, y - q() * h, tone(wall, q() < 0.5 ? -0.08 : 0.08));
  s.p(x, y - h, 1, h, tone(wall, 0.16)), s.p(x + w - 2, y - h, 2, h, tone(wall, -0.2)), s.p(x, y - 1, w, 1, tone(wall, -0.34)), s.p(x, y - h, w, 1, tone(wall, -0.36));
  for (let j = 0; j < rh; j += 1) {
    const d = Math.round((j / rh) * w * 0.16) - 2;
    for (let i = d; i < w - d; i += 1) s.dot(x + i, y - h - 1 - j, e.snow && grain(x + i, j, 3) < 0.93 ? tone("#e4eef8", j % 3 ? 0 : -0.08) : tone(roof, (j % (o.thatch ? 2 : 3) === 0 ? -0.18 : 0) + (i < d + 2 ? 0.16 : 0) + (i > w - d - 4 ? -0.18 : 0) + (grain(x + i, j, 8) - 0.5) * 0.16));
  }
  s.p(x + Math.round(w * 0.16) - 2, y - h - rh, w - Math.round(w * 0.32) + 4, 1, e.snow ? "#ffffff" : tone(roof, 0.26));
  if (o.chimney !== false && w > 13) { const cx = x + Math.round(w * 0.72); s.box(cx, y - h - rh - 3, 4, 6, "#9a6a54", 0.2), s.p(cx - 1, y - h - rh - 4, 6, 1, e.snow ? "#f0f6ff" : "#5a4038"); if (e.night > 0.2 || e.snow) for (let k = 0; k < 8; k += 1) puff(s, cx + 1 + Math.sin(k * 0.8) * 1.5 + k * 0.9, y - h - rh - 6 - k * 1.7, 1 + k * 0.2, "#c8ccd8", 0.8 - k * 0.09); }
  const n = Math.max(1, Math.floor((w - 6) / 8));
  const dn = Math.floor(q() * (n + 0.99));
  for (let i = 0; i <= n; i += 1) {
    const wx = x + 3 + Math.round((i * (w - 9)) / Math.max(1, n));
    if (i === dn && h > 8) s.p(wx, y - Math.min(9, h - 2), 4, Math.min(9, h - 2), o.door ?? "#5a3a28"), s.p(wx, y - Math.min(9, h - 2), 1, Math.min(9, h - 2), tone(o.door ?? "#5a3a28", 0.2)), s.dot(wx + 3, y - 4, "#e0b860");
    else s.p(wx - 1, y - h + 3, 5, 5, "#e8e4d8"), lit(e, wx, y - h + 4, 3, 3, "#3c5068");
  }
}
/** Un palazzo di periferia, con lo stile della città che si avvicina. */
function flats(e: Env, x: number, y: number, w: number, h: number, style: House, seed: number, walls?: string[]) {
  const { s } = e;
  const list = walls ?? WALLS[style];
  const c = list[seed % list.length]!;
  const glass = style === "tower";
  s.p(x, y - h, w, h, c);
  if (["brick", "terra", "gable"].includes(style)) s.bricks(x, y - h, w, h, c, { bw: 3, bh: 1, seed });
  const [ww, wh, gx, gy] = glass ? [3, 3, 1, 2] : style === "panel" || style === "modern" ? [4, 3, 2, 4] : [3, 4, 3, 4];
  const n = Math.max(1, Math.floor((w - 3) / (ww + gx)));
  const x0 = x + Math.round((w - n * (ww + gx) + gx) / 2);
  for (let j = 4; j + wh < h - 3; j += wh + gy) {
    if (style === "panel") s.p(x, y - h + j + wh + 1, w, 1, tone(c, -0.18));
    for (let i = 0; i < n; i += 1) lit(e, x0 + i * (ww + gx), y - h + j, ww, wh, glass ? tone(c, i % 3 ? -0.1 : 0.14) : e.sky.grey ? "#4a586c" : "#3e6284", 0.42, ["#ffd27a", "#ffe6b0", "#ffbe68", "#cfe4ff"][Math.floor(e.q() * 4)]);
  }
  s.p(x, y - h, 1, h, tone(c, 0.2)), s.p(x + w - 2, y - h, 2, h, tone(c, -0.26)), s.p(x - 1, y - h - 1, w + 2, 2, tone(c, 0.12)), s.p(x, y - h + 1, w, 1, tone(c, -0.34));
  if (["med", "haus", "gable", "terra"].includes(style)) for (let j = 0; j < 6; j += 1) s.p(x - 1 + j, y - h - 2 - j, w + 2 - j * 2, 1, e.snow ? "#e8f0f8" : tone(style === "med" ? "#b8623e" : "#5a5e70", j % 2 ? -0.12 : 0.06));
  else if (e.snow) s.p(x - 1, y - h - 2, w + 2, 1, "#f0f6ff");
  else if (seed % 3 === 0) s.box(x + (w >> 1), y - h - 6, 5, 5, "#7a6a60", 0.2), s.p(x + (w >> 1), y - h - 7, 5, 1, "#4a4038");
  else if (seed % 3 === 1) s.p(x + 4, y - h - 9, 1, 8, "#3a3c48"), s.p(x + 2, y - h - 8, 5, 1, "#3a3c48"), s.p(x + 3, y - h - 6, 3, 1, "#3a3c48"), e.night > 0.4 && s.g(x + 4, y - h - 10, 1, 1, "#ff4a4a");
}
const HERD: Record<string, [string[], Record<string, C>]> = {
  mucche: [["............kk", ".wwwkkwwwwwwkw", "wwkkkkwwwkkwpp", "w.wkkwwwwwkw..", "w.wwwwwwwwww..", "..w.w....w.w..", "..k.k....k.k.."], { w: "#f0ece4", k: "#2c2628", p: "#e0a098" }],
  pecore: [["..wwwww..", ".wwwwwwwk", ".wwwwwwkk", "..wwwww..", "..k...k.."], { w: "#ece8dc", k: "#3a3234" }],
  cavalli: [["............h..", "...........hbb.", "..........hbbbb", "hbbbbbbbbbbb.bb", "hbbbbbbbbbbb...", "h.bbbbbbbbb....", "h.bb.....bb....", "..b.b....b.b...", "..b.b....b.b...", "..k.k....k.k..."], { b: "#8a5434", h: "#3a2420", k: "#2a1c18" }],
  zebre: [["...........kw.", "..........kwkw", "kwkwkwkwkwkwkk", "wkwkwkwkwkw...", "kwkwkwkwkw....", "k.w......k....", "..k.w...w.k...", "..k.k...k.k..."], { k: "#262228", w: "#f0ece4" }],
  bufalo: [["..........ccc.", ".ddddddddddc..", "dddddddddddddd", "dddddddddddddn", "ddddddddddd...", "d.dd....dd....", "..dd....dd...."], { d: "#4e4850", c: "#c8bca8", n: "#2a262c" }],
};
const herd = (e: Env, k: string, x: number, y: number, flip: boolean) => { const [rows, key] = HERD[k]!; e.s.drop(x + rows[0]!.length / 2, y, rows[0]!.length / 2, 2, 0.6), e.s.art(x, y - rows.length, rows, key, flip); };

/** Le cose piccole, a mezza distanza. x, y: dove poggiano. */
function small(e: Env, k: string, x: number, y: number, seed: number, city: string | null) {
  const { s, q } = e;
  const g = (c: C) => tone(c, -0.06);
  switch (k) {
    case "siepe": for (let i = 0; i < 16 + seed % 14; i += 1) { const h = 1 + Math.round(grain(x + i, 1) * 2.4); s.p(x + i, y - h, 1, h + 1, tone("#3e6a3a", grain(i, seed) * 0.2 - 0.14)), s.dot(x + i, y - h, "#6a9450"); } break;
    case "alberi": for (let i = 0; i < 4; i += 1) { const r = 3 + q() * 2.6; const X = x + i * 6 + q() * 3; s.p(X, y - 2, 1, 3, "#4a3828"), leaves(e, X, y - r - 1, r, r * 0.95, g(["#4a7c3c", "#5a8c44", "#3e6e3c", "#7a9440"][Math.floor(q() * 4)]!), seed + i); } break;
    case "pioppi": for (let i = 0; i < 6; i += 1) leaves(e, x + i * 5, y - 6, 1.9, 6 + q() * 2, g("#56863e"), seed + i); break;
    case "cipressi": for (let i = 0; i < 3 + seed % 4; i += 1) leaves(e, x + i * 5, y - 6 + (i % 2), 1.5, 6 + q() * 2.5, "#2f5638", seed + i); break;
    case "vigna": for (let j = 0; j < 4; j += 1) for (let i = 0; i < 26; i += 1) i % 3 && s.dot(x + i + j * 2, y - 8 + j * 3 + Math.round(i * 0.08), i % 3 === 1 ? "#4a7a38" : "#6e9a48"); break;
    case "abeti": for (let i = 0; i < 6; i += 1) conifer(e, x + i * 4 + Math.floor(q() * 3), y + (i % 2), 8 + Math.floor(q() * 8), ["#2f5a44", "#2a5040", "#3a6648"][Math.floor(q() * 3)]!, seed + i); break;
    case "betulle": for (let i = 0; i < 5; i += 1) { const X = x + i * 4; const h = 10 + Math.floor(q() * 4); s.p(X, y - h, 1, h, "#d8dcd8"), s.dot(X, y - (h >> 1), "#3a3a3c"), leaves(e, X, y - h, 2.4, 4, "#a8a848", seed + i, 0.9); } break;
    case "acacie": for (let i = 0; i < 3; i += 1) umbrella(e, x + i * 13 + Math.floor(q() * 5), y + (i % 2), 9 + Math.floor(q() * 4), "#6a8038", seed + i); break;
    case "chiome": for (let i = 0; i < 7; i += 1) leaves(e, x + i * 5, y - 4 - q() * 6, 4 + q() * 3, 3.6 + q() * 2.6, ["#2a6a3c", "#3a7e44", "#1f5834", "#4c9048"][Math.floor(q() * 4)]!, seed + i); break;
    case "palme": for (let i = 0; i < 3; i += 1) palm(e, x + i * 9, y, 11 + Math.floor(q() * 6), seed + i); break;
    case "bambu": for (let i = 0; i < 12; i += 1) { const h = 9 + Math.floor(q() * 7); s.line(x + i * 1.6, y, x + i * 1.6 + 2, y - h, i % 2 ? "#5a9048" : "#7aac54"), s.p(x + i * 1.6 + 1, y - h - 1, 3, 2, "#8abc60"); } break;
    case "ciuffi": for (let i = 0; i < 9; i += 1) { const X = x + i * 4 + q() * 3; s.p(X, y - 1 + (i % 3), 2, 1, "#8a8440"), s.dot(X, y - 2 + (i % 3), "#c8bc70"); } break;
    case "cactus": for (let i = 0; i < 3; i += 1) { const X = x + i * 11; const h = 6 + Math.floor(q() * 4); s.p(X, y - h, 1, h, "#4e7a44"), s.p(X - 2, y - h + 2, 1, 3, "#4e7a44"), s.dot(X - 1, y - h + 4, "#4e7a44"), s.p(X + 2, y - h + 1, 1, 3, "#3e6638"), s.dot(X + 1, y - h + 3, "#3e6638"); } break;
    case "mesa": { const h = 18 + seed % 14; const w = 30 + seed % 24; for (let j = 0; j < h; j += 1) { const d = Math.round(j > h * 0.55 ? 0 : (h * 0.55 - j) * 0.9); s.p(x - d, y - j, w + d * 2, 1, tone(["#c07a50", "#b06a48", "#cc8a5c", "#a86040"][Math.floor(j / 3 + seed) % 4]!, grain(j, seed) * 0.1)), s.p(x + w + d - Math.round(w * 0.28), y - j, Math.round(w * 0.28), 1, tone("#8a4c3c", grain(j, 4) * 0.08)); } for (let i = 0; i < w; i += 5) s.p(x + i + Math.floor(q() * 3), y - h + 1, 1, Math.floor(h * 0.4), "#8e5440"); break; }
    case "oasi": s.disc(x + 16, y, 14, 1.6, e.night > 0.4 ? "#2c3c6c" : "#5ab0c8"); for (let i = 0; i < 5; i += 1) palm(e, x + 4 + i * 6, y - 1 + (i % 2) * 2, 9 + Math.floor(q() * 5), seed + i); break;
    case "kurgan": s.disc(x + 14, y + 2, 14, 7, "#a09448"), s.disc(x + 12, y + 1, 10, 6, "#b4a858"), s.p(x + 13, y - 9, 1, 4, "#6a6458"); break;
    case "kili": { const w = 64; for (let i = -w; i <= w; i += 1) { const h = Math.min(30, (w - Math.abs(i)) * 0.62) + smooth(i, 0, 6, seed) * 3; s.p(x + i, y - h, 1, h, mix("#7a7484", e.sky.far, 0.5)), h > 22 && s.p(x + i, y - h, 1, h - 21 + grain(i, 3) * 4, mix("#f4f8ff", e.sky.far, 0.2)); } break; }
    case "acqua": for (let j = 0; j < 3; j += 1) { const w = 18 + Math.floor(q() * 12); s.p(x + j * 4, y - 5 + j * 4, w, 2, mix(e.sky.low, "#8ac0c8", 0.3)), s.p(x + j * 4, y - 6 + j * 4, w, 1, "#4a7a3c"), s.p(x + j * 4 + 3, y - 5 + j * 4, w >> 1, 1, tone(e.sky.low, 0.3)); for (let i = 0; i < w; i += 3) s.dot(x + j * 4 + i, y - 4 + j * 4, "#7ab850"); } break;
    case "fiume": for (let j = 0; j < 7; j += 1) { const X = x - 14 + Math.round(Math.sin(j * 0.7 + seed) * 3) - j * 2; s.p(X, y - 5 + j, 44 + j * 4, 1, mix(e.sky.low, "#3a7ca0", 0.3 + j * 0.08)), j % 2 && s.p(X + 8 + (seed % 12), y - 5 + j, 9, 1, tone(e.sky.low, 0.34)); } break;
    case "sastrugi": for (let i = 0; i < 5; i += 1) s.p(x + i * 7, y - 2 + (i % 3), 6, 1, "#b0c4e0"), s.p(x + i * 7 + 1, y - 3 + (i % 3), 5, 1, "#ffffff"); break;
    case "villa": cottage(e, x, y, 12 + seed % 6, 7, ["#e4d4b0", "#d8b890", "#e8e0cc", "#d8a888"][seed % 4]!, "#a8583c", { chimney: false }), leaves(e, x - 3, y - 4, 3, 4, "#4a7a3c", seed); break;
    case "baita": s.p(x, y - 4, 14, 4, "#e0d8c8"), cottage(e, x, y - 4, 14, 5, "#8a5a38", "#6a4a3a", { chimney: false, wood: true, steep: 0.9 }); break;
    case "izba": cottage(e, x, y, 14, 7, "#8a6244", "#4a5a5c", { wood: true, door: "#3a6a8a", steep: 0.9 }); break;
    case "capanne": for (let i = 0; i < 3; i += 1) { const X = x + i * 9; s.p(X, y - 4, 6, 4, "#b88a5c"), s.p(X + 2, y - 3, 2, 3, "#3a2620"); for (let j = 0; j < 4; j += 1) s.p(X - 2 + j, y - 5 - j, 10 - j * 2, 1, tone("#c8a860", j % 2 ? -0.16 : 0.04)); e.night > 0.4 && s.g(X + 2, y - 3, 2, 2, "#ffb050"); } break;
    case "yurta": for (let i = 0; i < 2; i += 1) { const X = x + i * 15; s.p(X, y - 5, 11, 5, "#e8e4d8"), s.p(X, y - 3, 11, 1, "#c05a3c"), s.disc(X + 5, y - 5, 5, 3, "#f0ece0"), s.p(X + 4, y - 4, 3, 4, "#b0402c"), s.p(X + 8, y - 5, 3, 5, "#c0bcb4"), s.p(X + 4, y - 9, 3, 1, "#6a5a4c"); } break;
    case "borgo": { for (let i = 0; i < 6; i += 1) cottage(e, x + i * 8, y + (i % 3), 9 + (i % 3) * 2, 6 + (i % 2) * 2, ["#e0cca8", "#d8b48c", "#e4dcc8", "#c89c80"][(i + seed) % 4]!, i % 3 ? "#a8583c" : "#7a5044", { chimney: false }); const X = x + 22; s.box(X, y - 20, 6, 20, "#d4c4a4", 0.16), s.p(X + 2, y - 17, 2, 3, "#3a3440"); for (let j = 0; j < 8; j += 1) s.p(X + (j >> 1) - 1 + (j ? 1 : 0), y - 21 - j, Math.max(1, 6 - j), 1, "#6a4a4c"); break; }
    case "torre": s.box(x, y - 20, 8, 20, "#a89a84", 0.18), s.p(x - 1, y - 22, 2, 3, "#a89a84"), s.p(x + 3, y - 22, 2, 3, "#a89a84"), s.p(x + 7, y - 22, 2, 3, "#8a7c6a"), lit(e, x + 3, y - 16, 2, 3, "#2c2630"); break;
    case "pagoda": for (let k = 0; k < 4; k += 1) { const w = 15 - k * 3; s.p(x + k * 1.5 + 2, y - 5 - k * 6, w - 4, 5, "#a03c30"), lit(e, x + 6, y - 4 - k * 6, 3, 3, "#3a1c1c"), s.p(x + k * 1.5 - 1, y - 6 - k * 6, w + 2, 1, "#2e4a48"), s.p(x + k * 1.5, y - 7 - k * 6, w, 1, "#4a6e68"), s.dot(x + k * 1.5 - 2, y - 7 - k * 6, "#4a6e68"), s.dot(x + k * 1.5 + w + 1, y - 7 - k * 6, "#2e4a48"); } s.p(x + 7, y - 32, 1, 7, "#d8b050"); break;
    case "traliccio": { const c = "#6a7080"; const h = 24; s.line(x, y, x + 3, y - h, c), s.line(x + 8, y, x + 5, y - h, c); for (let j = 4; j < h; j += 5) { const d = (j / h) * 3; s.p(x + d, y - j, 8 - d * 2, 1, c), s.line(x + d, y - j, x + 8 - d, y - j - 4, tone(c, -0.15)); } s.p(x - 4, y - h + 3, 16, 1, c), s.p(x - 2, y - h + 8, 12, 1, c); break; }
    case "vela": s.p(x, y + 1, 7, 1, "#e8e4dc"), s.p(x + 1, y + 2, 5, 1, "#8a4a3c"); for (let j = 0; j < 8; j += 1) s.p(x + 3 - Math.floor((8 - j) * 0.36), y - 8 + j + 1, 1 + Math.floor(j * 0.4), 1, "#f4f0e8"), s.p(x + 4, y - 7 + j, 1 + Math.floor(j * 0.3), 1, "#c8ccd8"); break;
    case "barca": s.p(x, y + 1, 12, 2, "#3a5a7c"), s.p(x + 1, y + 3, 10, 1, "#a03c34"), s.p(x + 7, y - 3, 4, 4, "#e8e4dc"), lit(e, x + 8, y - 2, 2, 1, "#2c3c50"), s.p(x + 4, y - 7, 1, 8, "#5a4a40"), s.line(x + 4, y - 7, x, y, "#8a8a90"); break;
    case "nave": { const c = ["#8a3c34", "#2c4a6c", "#3a5a4a"][seed % 3]!; s.p(x, y - 1, 34, 4, c), s.p(x + 1, y + 3, 32, 1, "#6a2c2c"); for (let i = 0; i < 6; i += 1) s.p(x + 2 + i * 4, y - 4 - (i % 3), 4, 3 + (i % 3), ["#c8743c", "#4a7ab0", "#b8b0a0", "#5a9068"][(i + seed) % 4]!); s.p(x + 28, y - 10, 5, 9, "#e4e4e0"), lit(e, x + 29, y - 9, 3, 1, "#2c3c50"); break; }
    case "isolotto": { const w = 22 + seed % 26; for (let i = 0; i < w; i += 1) { const h = Math.max(1, Math.round(Math.sin((i / w) * 3.14) * (7 + seed % 7) + smooth(i, 0, 4, seed) * 3)); s.p(x + i, y + 2 - h, 1, h, "#8a8478"), s.p(x + i, y + 2 - h, 1, Math.max(1, h - 3), i < w * 0.6 ? "#5a8a4c" : "#44703f"); } s.p(x - 2, y + 2, w + 4, 1, tone(e.sky.low, 0.2)); if (seed % 3 === 0) cottage(e, x + (w >> 1), y - 7, 9, 5, "#f0ece0", "#4a7ab0", { chimney: false }); break; }
    // la periferia
    case "palazzo": { const t = townOf(city ?? "Roma"); for (let i = 0; i < 2; i += 1) { const z = hash(`${seed}:${i}`); const w = 13 + (z % 9); flats(e, x + i * 15, y + 2, w, 16 + ((z >>> 4) % 26), t.styles[(z >>> 9) % t.styles.length]!, z % 97, t.walls); } break; }
    case "fabbrica": for (let i = 0; i < 3; i += 1) { s.p(x + i * 9, y - 9, 9, 11, "#8a5a4c"); for (let j = 0; j < 5; j += 1) s.p(x + i * 9 + j * 1.8, y - 10 - j, 9 - j * 1.8, 1, "#6a7888"); lit(e, x + i * 9 + 2, y - 5, 5, 2, "#3a4a5c"); } for (const d of [22, 30]) s.cyl(x + d, y - 32, 3, 32, "#a86a54"), s.p(x + d, y - 30, 3, 2, "#e8e0d4"), s.p(x + d, y - 26, 3, 2, "#c84838"); break;
    case "serbatoio": s.cyl(x, y - 10, 13, 11, "#c8ccd0"), s.p(x, y - 11, 13, 1, "#e8ecf0"), s.cyl(x + 15, y - 8, 11, 9, "#b0b8c0"), s.p(x + 4, y - 6, 4, 2, "#c84838"); break;
  }
}
/** Le cose grandi, appena oltre la scarpata. */
function big(e: Env, k: string, x: number, y: number, seed: number, city: string | null) {
  const { s, q } = e;
  switch (k) {
    case "quercia": trunk(e, x, y, 14, "#5a4030", 4), s.line(x, y - 12, x - 7, y - 22, "#4a3428", 2), s.line(x + 1, y - 12, x + 8, y - 21, "#4a3428", 2); for (const [i, j, r] of [[-9, 25, 9], [8, 24, 9], [0, 33, 11], [-2, 22, 8]] as const) leaves(e, x + i, y - j, r, r * 0.82, ["#4c7c38", "#5c8c40", "#6a8a3a"][seed % 3]!, seed + i); break;
    case "pioppo": for (let i = 0; i < 3; i += 1) trunk(e, x + i * 11, y, 8, "#6a5a48", 2), leaves(e, x + i * 11, y - 24, 4.4, 20 + (i % 2) * 3, "#5c8c40", seed + i); break;
    case "cipresso": for (let i = 0; i < 1 + seed % 3; i += 1) trunk(e, x + i * 10, y, 5, "#4a3830", 2), leaves(e, x + i * 10, y - 21 - (i % 2) * 3, 3.6, 19 + (i % 2) * 3, "#2e5638", seed + i); break;
    case "ulivo": s.line(x, y, x - 2, y - 9, "#6a5a4c", 3), s.line(x - 1, y - 8, x + 5, y - 14, "#5a4a40", 2); for (const [i, j] of [[-6, 15], [5, 17], [0, 20]] as const) leaves(e, x + i, y - j, 7, 5.4, "#8a9a74", seed + i); break;
    case "salice": trunk(e, x, y, 16, "#5a4a38", 4), leaves(e, x, y - 27, 13, 8, "#7aa04c", seed); for (let i = -12; i <= 12; i += 2) for (let j = 0; j < 15 + grain(i, seed) * 8; j += 1) (j + i) % 4 && s.dot(x + i + Math.sin(j / 4 + i) * 0.8, y - 23 + j, j % 3 ? "#8ab058" : "#5c843e"); break;
    case "pino": umbrella(e, x, y, 34 + seed % 9, "#3f6e40", seed); break;
    case "acacia": umbrella(e, x, y, 28 + seed % 10, "#74883c", seed); break;
    case "abete": for (let i = 0; i < 3; i += 1) conifer(e, x + i * 12 + Math.floor(q() * 4), y + (i % 2) * 2, 30 + Math.floor(q() * 18), ["#2c5a42", "#346a4a", "#27503c"][i]!, seed + i); break;
    case "betulla": for (let i = 0; i < 3; i += 1) { const X = x + i * 9; const h = 34 + Math.floor(q() * 8); s.p(X, y - h, 2, h, "#e4e8e4"), s.p(X + 1, y - h, 1, h, "#a8b0b0"); for (let j = 3; j < h; j += 4 + (j % 3)) s.p(X, y - j, 1 + (j % 2), 1, "#3a3a40"); leaves(e, X, y - h - 1, 6, 9, e.snow ? "#b0b8a0" : "#b4b04c", seed + i, 0.86), leaves(e, X + 3, y - h + 10, 4.4, 5, "#a0a444", seed + i + 9, 0.8); } break;
    case "palma": palm(e, x, y, 32 + seed % 12, seed), seed % 2 && palm(e, x + 12, y, 24 + seed % 8, seed + 5); break;
    case "gigante": s.p(x - 2, y - 44, 4, 44, "#6a5240"), s.p(x - 2, y - 44, 1, 44, "#8a6e54"), s.line(x - 6, y, x - 1, y - 9, "#5a4434", 2), s.line(x + 5, y, x + 1, y - 9, "#4a3628", 2); for (const [i, j, r] of [[-11, 43, 10], [10, 44, 11], [0, 51, 12]] as const) leaves(e, x + i, y - j, r, r * 0.62, ["#2f7440", "#3d8646", "#256236"][(seed + r) % 3]!, seed + i); for (const i of [-9, 5, 11]) for (let j = 0; j < 14 + (seed % 9); j += 1) s.dot(x + i + Math.sin(j / 3) * 0.7, y - 38 + j, "#4a8a44"); break;
    case "banano": case "felci": for (let i = 0; i < 7; i += 1) { const a = -2.7 + i * 0.38; const L = k === "banano" ? 20 : 13; for (let u = 0; u < L; u += 1) { const X = x + Math.cos(a) * u; const Y = y - (k === "banano" ? 6 : 1) + Math.sin(a) * u * 1.05 + (u * u) / (L * 2.2); const w = k === "banano" ? 2.4 * Math.sin((u / L) * 3) : 1.6 * (1 - u / L); s.p(X - w / 2, Y - w / 2, 1 + w, 1 + w, tone(i % 2 ? "#4a9a48" : "#3a8440", 0.1 - (u / L) * 0.2)), u % 3 === 0 && s.dot(X, Y, "#8ac868"); } } k === "banano" && s.p(x - 1, y - 7, 2, 7, "#7a8a4c"); break;
    case "bambu": for (let i = 0; i < 11; i += 1) { const h = 32 + Math.floor(q() * 14); const X = x + i * 3; for (let j = 0; j < h; j += 1) s.dot(X + (j * j) / 460, y - j, j % 7 === 0 ? "#3e6a34" : i % 2 ? "#6aa04c" : "#88b860"); for (let j = 0; j < 5; j += 1) s.line(X + 2, y - h + 3 + j * 5, X + (j % 2 ? 7 : -3), y - h + 5 + j * 5, "#8ac060"); } break;
    case "baobab": { const c: C = "#8a705c"; s.p(x - 6, y - 22, 13, 22, c), s.p(x - 6, y - 22, 3, 22, tone(c, 0.18)), s.p(x + 3, y - 22, 4, 22, tone(c, -0.24)), s.p(x - 8, y - 4, 17, 4, c); for (const [a, b] of [[-16, 38], [-8, 42], [2, 44], [11, 40], [18, 35]] as const) s.line(x, y - 21, x + a, y - b, tone(c, a > 0 ? -0.2 : 0), 2), leaves(e, x + a, y - b, 5, 3, "#7a8c44", seed + a); break; }
    case "termite": for (let j = 0; j < 17; j += 1) s.p(x - Math.round((17 - j) * 0.3) + Math.round(grain(j, seed) * 2), y - j, 2 + Math.round((17 - j) * 0.55), 1, tone("#b0643c", j % 4 === 0 ? -0.14 : 0.04)); break;
    case "cactus": { const h = 24 + seed % 9; const c = "#4e8048"; const col = (X: number, Y: number, w: number, hh: number) => { s.cyl(X, Y - hh, w, hh, c, 0.3), s.p(X + (w >> 1), Y - hh + 1, 1, hh - 1, tone(c, -0.3)), s.p(X + 1, Y - hh - 1, w - 2, 1, tone(c, 0.24)); }; col(x, y, 5, h), col(x - 7, y - 11, 4, 9), s.p(x - 5, y - 12, 5, 3, c), col(x + 8, y - 8, 4, 11), s.p(x + 5, y - 9, 4, 3, tone(c, -0.12)), seed % 2 && s.p(x + 1, y - h - 2, 3, 2, "#f0a0b8"); break; }
    case "ciuffi": for (let i = 0; i < 7; i += 1) { const X = x + i * 6 + q() * 4; for (let j = 0; j < 6; j += 1) s.line(X, y + 2, X + (j - 2.5) * 1.5 + (e.wind ? 2 : 0), y - 5 - q() * 4, ["#a89c50", "#c8bc6c", "#8a8440"][j % 3]!); } break;
    case "canne": for (let i = 0; i < 16; i += 1) { const h = 12 + Math.floor(q() * 10); const X = x + i * 2.4; s.line(X, y + 2, X + 2, y - h, i % 3 ? "#7a9a48" : "#5c843e"), i % 3 === 0 && s.p(X + 1.6, y - h - 4, 2, 5, "#7a4a2c"); } break;
    case "agave": for (let i = 0; i < 9; i += 1) { const a = -2.9 + i * 0.34; s.line(x, y, x + Math.cos(a) * 11, y + Math.sin(a) * 12, i % 2 ? "#6a9a80" : "#4e7c6a", 2), s.line(x, y - 1, x + Math.cos(a) * 11, y + Math.sin(a) * 12, "#98c0a4"); } if (seed % 2) s.p(x, y - 32, 2, 22, "#8a9a5c"), [0, 1, 2, 3].forEach((i) => s.p(x - 4 + (i % 2), y - 32 + i * 4, 9 - (i % 2) * 2, 2, "#d8c860")); break;
    case "siepe": for (let i = 0; i < 40; i += 1) { const h = 5 + Math.round(smooth(x + i, 0, 5, 2) * 5); for (let j = 0; j < h; j += 1) s.dot(x + i, y - j, tone("#3e6e38", (j > h - 3 ? 0.18 : -0.1) + (grain(x + i, j) - 0.5) * 0.24)); } break;
    case "vigna": for (let i = 0; i < 4; i += 1) { s.p(x + i * 12, y - 11, 1, 12, "#6a5040"); for (let u = -4; u < 6; u += 1) for (let j = 0; j < 6; j += 1) grain(u + i * 9, j, seed) < 0.72 && s.dot(x + i * 12 + u, y - 10 + j, tone("#5c8a3c", (grain(u, j, 2) - 0.4) * 0.4)); s.p(x + i * 12 - 1, y - 5, 2, 3, "#5a3a7c"); } s.p(x - 4, y - 11, 46, 1, "#8a8c94"); break;
    case "muretto": s.bricks(x, y - 5, 38, 6, "#a89c88", { bw: 4, bh: 2, seed }), s.p(x, y - 6, 38, 1, "#c8bca4"); break;
    case "masso": s.ball(x, y - 5, 7, "#8a8684", 0.34), s.ball(x + 11, y - 3, 4, "#7a7678", 0.34), e.snow && s.p(x - 4, y - 12, 8, 2, "#f0f6ff"); break;
    case "scogli": for (const [i, r] of [[0, 8], [14, 6], [-12, 5]] as const) { for (let j = 0; j < r + 3; j += 1) s.p(x + i - Math.round((r + 3 - j) * 0.6), y + 3 - j, Math.round((r + 3 - j) * 1.3), 1, tone("#6a6468", (j % 3 ? 0 : -0.14) + 0.1 - (j / r) * -0.1)); s.p(x + i - r + 1, y + 3, r * 2, 1, "#dcecf4"); } break;
    case "casa": cottage(e, x, y, 30 + seed % 12, 17, ["#e4d0a8", "#d8a880", "#ece4d0", "#c8b498", "#e0b8a0"][seed % 5]!, ["#a85438", "#8a4a3c", "#6a5a5c"][seed % 3]!), leaves(e, x - 6, y - 7, 6, 7, "#4c7c3c", seed); break;
    case "baita": s.p(x, y - 8, 32, 8, "#ded6c6"), s.p(x, y - 8, 32, 1, "#a8a094"), cottage(e, x, y - 8, 32, 13, "#8a5636", "#5c4640", { wood: true, steep: 0.86 }), s.p(x - 2, y - 11, 36, 1, "#5a3624"); for (let i = 0; i < 34; i += 3) s.p(x - 1 + i, y - 11, 1, 4, "#6a4028"), i % 2 && s.p(x + i, y - 12, 2, 2, "#d84a5c"); break;
    case "izba": cottage(e, x, y, 32, 15, "#8a6040", "#4c5e60", { wood: true, door: "#3a7090", steep: 0.95 }), s.p(x + 2, y - 17, 28, 1, "#e8e4d8"); break;
    case "fienile": s.p(x, y - 20, 34, 20, "#a03c30"); for (let i = 0; i < 34; i += 4) s.p(x + i, y - 20, 1, 20, "#7a2c26"); for (let j = 0; j < 10; j += 1) s.p(x + j * 1.1 - 2, y - 21 - j, 38 - j * 2.2, 1, e.snow ? "#e4eef8" : tone("#5a5058", j % 3 ? 0 : -0.16)); s.p(x + 11, y - 14, 12, 14, "#f0ece0"), s.p(x + 12, y - 13, 10, 13, "#8a3028"), s.line(x + 12, y - 13, x + 21, y - 1, "#f0ece0"), s.line(x + 21, y - 13, x + 12, y - 1, "#f0ece0"), s.cyl(x + 37, y - 34, 10, 34, "#b8bcc4"), s.disc(x + 42, y - 34, 5, 4, "#d8dce4"); break;
    case "balle": for (let i = 0; i < 3; i += 1) { const X = x + i * 20; s.drop(X + 2, y + 2, 9, 2, 0.6), s.ball(X, y - 5, 6, "#d8b458", 0.3), s.ring(X, y - 5, 4, 4, "#b08c3c"), s.ring(X, y - 5, 2, 2, "#b08c3c"); } break;
    case "mucche": case "pecore": case "cavalli": case "zebre": for (let i = 0; i < 3; i += 1) herd(e, k, x + i * 20 + Math.floor(q() * 6), y + Math.floor(q() * 6) - 1, q() < 0.4); break;
    case "bufalo": s.p(x - 6, y - 1, 34, 3, mix(e.sky.low, "#6aa0a8", 0.3)), herd(e, k, x, y + 1, q() < 0.5), s.p(x + 4, y - 9, 1, 3, "#f4f8ff"), s.dot(x + 5, y - 9, "#f4f8ff"), s.dot(x + 6, y - 9, "#e8a040"); break;
    case "acqua": s.p(x, y - 2, 52, 5, mix(e.sky.low, "#7ab4bc", 0.35)), s.p(x, y - 3, 52, 1, "#5a4a38"), s.p(x + 10, y - 1, 18, 1, tone(e.sky.low, 0.3)); for (let i = 0; i < 52; i += 4) for (let j = 0; j < 2; j += 1) s.p(x + i + j * 2, y - 3 + j * 3, 1, 3, "#88c858"); break;
    case "cappello": for (let i = 0; i < 2; i += 1) { const X = x + i * 17; s.p(X, y - 9, 5, 6, ["#4a6a9c", "#a84a44"][i]!), s.p(X + 1, y - 3, 1, 4, "#3a3440"), s.p(X + 3, y - 3, 1, 4, "#3a3440"), s.p(X - 3, y - 11, 11, 1, "#d8bc78"), s.p(X - 1, y - 12, 7, 1, "#e8d090"), s.p(X + 1, y - 13, 3, 1, "#f0dca0"), s.line(X + 5, y - 7, X + 8, y - 2, "#e0b890"); } break;
    case "palafitta": for (const i of [2, 13, 25]) s.p(x + i, y - 8, 2, 9, "#5a4030"); s.p(x, y - 9, 30, 2, "#7a5a3c"), s.p(x + 3, y - 20, 24, 11, "#a8784c"); for (let i = 0; i < 24; i += 3) s.p(x + 3 + i, y - 20, 1, 11, "#8a5e3a"); lit(e, x + 7, y - 17, 4, 5, "#3a2a24"), lit(e, x + 18, y - 17, 5, 8, "#2c2020", 0.5); for (let j = 0; j < 9; j += 1) s.p(x - 2 + j * 1.4, y - 21 - j, 34 - j * 2.8, 1, tone("#b89850", j % 2 ? -0.16 : 0.06)); s.line(x + 29, y - 9, x + 34, y, "#6a4a34"); break;
    case "capanna": for (let i = 0; i < 2; i += 1) { const X = x + i * 25; s.cyl(X, y - 10, 17, 10, "#b8845a", 0.22), s.p(X + 7, y - 8, 4, 8, "#3a2420"), e.night > 0.4 && s.g(X + 7, y - 7, 4, 6, "#ffa848"); for (let j = 0; j < 10; j += 1) s.p(X - 3 + j, y - 11 - j, 23 - j * 2, 1, tone("#c8a458", j % 2 ? -0.18 : 0.04)); } break;
    case "yurta": s.cyl(x, y - 11, 25, 11, "#ece6d8", 0.24), s.p(x, y - 8, 25, 1, "#b84a34"), s.p(x, y - 4, 25, 1, "#4a7a9c"); for (let j = 0; j < 8; j += 1) { const w = Math.round(12.5 * Math.sqrt(1 - (j / 9) ** 2)); s.p(x + 12 - w, y - 12 - j, w * 2 + 1, 1, tone("#f0ece0", j * -0.015)), s.p(x + 12 + (w >> 1), y - 12 - j, w >> 1, 1, "#c8c0b0"); } s.p(x + 9, y - 10, 7, 10, "#c0502c"), s.p(x + 10, y - 9, 2, 8, "#e0a040"), s.p(x + 13, y - 9, 2, 8, "#e0a040"), s.p(x + 11, y - 22, 3, 3, "#5a4a40"); for (let k = 0; k < 8; k += 1) puff(s, x + 12 + k * 1.2, y - 24 - k * 2, 1 + k * 0.2, "#d0d4dc", 0.8 - k * 0.09); break;
    case "pozzo": s.p(x, y - 24, 1, 24, "#7a6a5c"), s.line(x, y - 22, x + 26, y - 30, "#7a5a40"), s.p(x + 25, y - 30, 1, 20, "#c8c0b0"), s.box(x + 20, y - 7, 11, 8, "#9a9084", 0.2); break;
    case "teschio": s.art(x, y - 6, ["h.......h", "hh.....hh", ".hwwwwwh.", "..wkwkw..", "..wwwww..", "...www...", "...wkw..."], { w: "#f0e8d8", h: "#c8b490", k: "#3a2c28" }); break;
    case "pompa": s.p(x, y - 12, 2, 12, "#3a3c48"), s.line(x + 8, y, x + 5, y - 20, "#4a4c58", 2), s.line(x + 12, y, x + 6, y - 20, "#4a4c58", 2), s.line(x - 6, y - 16, x + 20, y - 24, "#c8643c", 3), s.box(x + 15, y - 24, 8, 8, "#b04a30", 0.2), s.p(x - 8, y - 18, 3, 9, "#c8643c"), s.p(x - 7, y - 9, 1, 9, "#a8acb4"); break;
    case "tenda": for (let j = 0; j < 14; j += 1) for (let i = -j; i <= j; i += 1) s.dot(x + 15 + i * 1.3, y - 14 + j, (Math.floor((i + 40) / 4) % 2 ? "#5a3a34" : "#a88460") as C); s.p(x + 13, y - 8, 5, 8, e.night > 0.4 ? "#ffb050" : "#2c1c1c"), s.p(x + 15, y - 17, 1, 4, "#6a4a38"); break;
    case "legna": for (let r = 0; r < 4; r += 1) for (let i = 0; i < 9 - r; i += 1) s.disc(x + i * 5 + r * 2.5, y - 2 - r * 4, 2, 2, "#a87848"), s.dot(x + i * 5 + r * 2.5, y - 2 - r * 4, "#6a4428"), s.dot(x + i * 5 + r * 2.5 - 1, y - 3 - r * 4, "#d8ac74"); e.snow && s.p(x + 6, y - 17, 28, 2, "#f0f6ff"); break;
    case "palo": s.p(x, y - 30, 2, 30, "#6a5444"), s.p(x - 5, y - 28, 12, 1, "#6a5444"), s.dot(x - 5, y - 29, "#c8d8e4"), s.dot(x + 6, y - 29, "#c8d8e4"); break;
    case "ombrelloni": for (let i = 0; i < 4; i += 1) { const X = x + i * 14; s.p(X, y - 9, 1, 10, "#e8e4dc"); for (let j = 0; j < 4; j += 1) for (let u = -6; u <= 6; u += 1) if (Math.abs(u) <= 3 + j) s.dot(X + u, y - 13 + j, (Math.abs(u + 20) >> 1) % 2 ? ["#e84a4c", "#f0b83c", "#3c8ac8", "#4aa870"][i]! : "#f8f4ec"); s.p(X + 4, y - 2, 8, 1, "#4a9ac0"); } break;
    case "barchetta": s.p(x, y - 4, 26, 3, "#d8dce0"), s.p(x + 2, y - 1, 22, 2, "#3c6a94"), s.p(x + 4, y + 1, 18, 1, "#2a4a6c"), s.p(x, y - 5, 26, 1, "#a8703c"), s.p(x + 8, y - 6, 9, 2, "#c89058"), s.line(x + 18, y - 6, x + 29, y + 1, "#a87848"); break;
    case "sastrugi": for (let i = 0; i < 6; i += 1) s.p(x + i * 9, y - 1 + (i % 3) * 2, 9, 1, "#a8bedc"), s.p(x + i * 9 + 1, y - 2 + (i % 3) * 2, 7, 1, "#ffffff"); break;
    case "palazzo": { const t = townOf(city ?? "Roma"); const z = hash(`v${seed}`); flats(e, x, y + 4, 30 + (z % 14), 30 + ((z >>> 5) % 22), t.styles[(z >>> 9) % t.styles.length]!, z % 89, t.walls); break; }
    case "fabbrica": for (let i = 0; i < 3; i += 1) { s.bricks(x + i * 15, y - 16, 15, 18, "#8a5244", { bw: 4, bh: 2, seed }); for (let j = 0; j < 9; j += 1) s.p(x + i * 15 + j * 1.7, y - 17 - j, 15 - j * 1.7, 1, j % 3 ? "#7a8c9c" : "#4a5668"); lit(e, x + i * 15 + 3, y - 11, 9, 5, "#3a4a5c", 0.8, "#ffb84a"); } s.cyl(x + 40, y - 54, 5, 54, "#a8604c"); for (const j of [50, 42]) s.p(x + 40, y - j, 5, 3, "#ece4d8"); for (let k = 0; k < 12; k += 1) puff(s, x + 42 - k * 2.6, y - 57 - k * 1.5, 2 + k * 0.45, "#b8b8c4", 0.95 - k * 0.07); break;
    case "serbatoio": for (const d of [0, 17]) s.line(x + 2 + d * 0.3, y, x + 5 + d * 0.4, y - 26, "#6a6e7c"), s.line(x + 12 + d * 0.5, y, x + 9 + d * 0.3, y - 26, "#5a5e6c"); s.cyl(x, y - 42, 19, 16, "#a8b8c4", 0.34), s.p(x - 1, y - 43, 21, 1, "#d8e4ec"); for (let j = 0; j < 5; j += 1) s.p(x + j * 2, y - 44 - j, 19 - j * 4, 1, "#b04a3c"); break;
    case "alberi": for (let i = 0; i < 2; i += 1) trunk(e, x + i * 18, y, 12, "#5a4434", 3), leaves(e, x + i * 18, y - 20, 9, 10, "#4e7e40", seed + i); break;
  }
}
const pickW = (l: [string, number][], z: number) => { let k = z * l.reduce((n, x) => n + x[1], 0); return l.find((x) => (k -= x[1]) < 0)?.[0] ?? null; };

// ------------------------------------------------------------------ gli strati, a tratti
export type Tile = { key: string; y0: number; h: number; a: Uint32Array };
type Core = "far" | "mid" | "near" | "strada";
export type LayerId = Core | "nubi" | "sotto" | "sopra" | "porto" | "molo" | "scalo" | "pista";
/** Quanti pixel fa ogni strato per ogni pixel di binario; da che riga a che riga. */
export const RATIO: Record<LayerId, number> = { far: 0.012, mid: 0.05, near: 0.22, strada: 1, nubi: 0.006, sotto: 0.03, sopra: 0.16, porto: 0.4, molo: 1, scalo: 0.3, pista: 1 };
const SPAN: Record<LayerId, [number, number]> = { far: [40, HZ + 8], mid: [84, 160], near: [92, RAIL], strada: [70, TH], nubi: [0, 128], sotto: [150, 240], sopra: [186, TH], porto: [60, 176], molo: [186, TH], scalo: [60, 190], pista: [180, TH] };
const HAZE: Record<LayerId, number> = { far: 0.6, mid: 0.24, near: 0.05, strada: 0, nubi: 0, sotto: 0, sopra: 0, porto: 0.1, molo: 0, scalo: 0.1, pista: 0 };
let brush: Pix | null = null;

export type View = { way: Way; sky: Sky; weather: Weather; hour: number; kind: "treno" | "nave" | "aereo"; river: boolean; wire: "fili" | "catenaria" };
/** Quanto si è vicini a una città, da 0 a 1, e quale. */
function townAt(v: View, S: number, reach: number) {
  let best: { city: string; k: number } | null = null;
  for (const t of stationsOf(v.way)) { const k = 1 - Math.abs(S - t.S) / reach; if (k > 0 && (!best || k > best.k)) best = { city: t.city, k }; }
  return best;
}
// Ogni pianta e ogni casa al suo posto: niente palme sui Grandi Laghi, cactus in Arabia, iurte in Texas o zebre in India.
const AMERICHE = new Set(["New York", "Los Angeles", "Chicago", "Toronto", "Vancouver", "Montréal", "Houston", "Miami", "Atlanta", "Denver", "Città del Messico", "L'Avana", "Bogotá", "Lima", "Santiago", "Buenos Aires", "San Paolo", "Rio de Janeiro", "Caracas", "Manaus"]);
const IURTE = new Set(["Almaty", "Tashkent", "Novosibirsk", "Pechino"]);
const INDIA = new Set(["Mumbai", "Delhi", "Dacca", "Karachi"]);
const TIEPIDE = new Set(["Lisbona", "Hong Kong", "Houston", "Shanghai"]); // hanno i platani, ma al mare crescono le palme
export function native(kk: string, city: string): string {
  const { tree } = townOf(city);
  const warm = tree === "palma" || tree === "pino" || tree === "acacia" || TIEPIDE.has(city);
  if (!warm) {
    if (kk === "palme") return "alberi";
    if (kk === "palma") return "salice";
    if (kk === "agave") return "ciuffi";
    if (kk === "ombrelloni") return "barchetta";
    if (kk === "pino" && tree !== "ciliegio") return "abete"; // sulle coste del Giappone i pini ci sono
  }
  if (kk === "cactus" && !AMERICHE.has(city)) return "ciuffi";
  if (kk === "tenda" && AMERICHE.has(city)) return "cactus";
  if (kk === "yurta" && !IURTE.has(city)) return "alberi";
  if (kk === "kurgan" && AMERICHE.has(city)) return "ciuffi";
  if (INDIA.has(city)) return ({ zebre: "mucche", baobab: "acacia", kili: "acacie", pagoda: "capanne" } as Record<string, string>)[kk] ?? kk;
  return kk;
}
/** La stazione più vicina a un punto della linea: decide che cosa ci cresce. */
const nearest = (v: View, S: number) => stationsOf(v.way).reduce((p, t) => (Math.abs(t.S - S) < Math.abs(p.S - S) ? t : p)).city;
function paintTile(id: LayerId, k: number, v: View): Uint32Array {
  const [y0, y1] = SPAN[id];
  const s = (brush ??= new Pix(CH + PAD * 2, TH));
  s.a.fill(EMPTY), s.e.fill(0), (s.live = false), (s.self = 0);
  const X0 = k * CH - PAD; // il mondo alla colonna 0
  const r = RATIO[id];
  const { sky } = v;
  s.ambient(sky.light, sky.lightK);
  const snowy = v.weather === "neve";
  const land = (X: number) => landAt(v.way, X / r);
  const e: Env = { s, sky, night: sky.night, snow: snowy, wind: v.weather === "vento" || v.weather === "temporale", q: rnd(hash(`${id}:${k}:${v.way.seed}`)) };
  const seed = v.way.seed % 997;
  const avg = (X: number, f: (b: Biome, l: Land) => number, d: number) => { let n = 0; for (let i = -2; i <= 2; i += 1) { const l = land(X + i * d); n += f(B[l], l); } return n / 5; };
  const water = (y: number, X: number) => { const d = (y - HZ) / 26; const z = smooth(X, y * 11, 26, 5); return z > 0.76 ? tone(sky.low, 0.24) : z > 0.6 ? mix(sky.low, "#3c86ac", 0.45 + d * 0.2) : mix(sky.mid, sky.night > 0.5 ? "#142850" : "#24688e", 0.55 + d * 0.3); };

  if (id === "far") {
    for (let i = 0; i < s.w; i += 1) {
      const X = X0 + i;
      const h = avg(X, (b) => {
        const [lo, hi, sharp] = b.far;
        const n = sharp > 0.5 ? 1 - Math.abs(smooth(X, 1, 34, seed) * 2 - 1) * 0.8 - Math.abs(smooth(X, 2, 13, seed) * 2 - 1) * 0.34 : smooth(X, 1, sharp ? 21 : 40, seed) * 0.78 + smooth(X, 2, 14, seed) * 0.22;
        return hi ? lo * 0.6 + Math.max(0, n) * hi : -6;
      }, 9);
      const l = land(X);
      const b = B[l];
      const sharp = b.far[2] > 0.5;
      const top = Math.round(HZ - h);
      const up = smooth(X - 2, 1, 12, seed) - smooth(X + 2, 1, 12, seed); // il versante al sole
      for (let y = top; y < HZ + 8; y += 1) {
        const j = y - top;
        const c = b.far[3];
        const face = up + (smooth(X + j * 0.7, y * 0.6, 7, seed + 4) - 0.5) * 0.5;
        const rock = tone(c, (face > 0.06 ? 0.16 : face < -0.1 ? -0.14 : 0) + (j === 0 ? 0.12 : 0));
        const white = b.far[4] && j < h * 0.42 + (smooth(X, y, 5, seed + 8) - 0.5) * h * 0.5;
        s.dot(i, y, white ? (face > -0.04 ? "#f4f8ff" : "#a4b8dc") : rock);
      }
    }
  } else if (id === "mid") {
    for (let i = 0; i < s.w; i += 1) {
      const X = X0 + i;
      const h = avg(X, (b) => (b.sea ? 0 : 2 + (smooth(X, 3, 46, seed + 2) * 0.75 + smooth(X, 4, 15, seed + 2) * 0.25) * b.mid[0]), 14);
      const l = land(X + (grain(X, 1, seed) - 0.5) * 16);
      const b = B[l];
      const top = b.sea ? HZ : Math.round(HZ + 5 - h);
      const cols = b.mid[1];
      for (let y = top; y < 160; y += 1) {
        if (b.sea) { if (v.kind === "aereo") s.dot(i, y, water(y, X)); continue; } // il mare vero lo muove chi disegna la scena
        const j = y - top;
        const patch = Math.floor((X + j * 2.6 + 9000) / 34);
        const row = Math.floor((y - top) / 7);
        const c = cols[Math.floor(grain(patch, row, seed) * cols.length)]!;
        const furrow = l !== "alpi" && l !== "taiga" && l !== "ghiaccio" ? ((X + j * 3) % 5 === 0 ? -0.09 : 0) : 0;
        const v2 = (j < 1 ? 0.18 : 0) + furrow + (smooth(X, y, 6, seed + 1) - 0.5) * 0.24 + (((X + j * 2.6 + 9000) % 34) | 0 ? 0 : -0.2);
        s.dot(i, y, snowy && l !== "ghiaccio" ? mix(tone(c, v2), "#e4eef8", 0.74) : tone(c, v2));
      }
    }
    const cell = 15;
    const list: [number, number, string, number, string | null][] = [];
    for (let c = Math.floor(X0 / cell); c <= (X0 + s.w) / cell; c += 1) {
      const z = grain(c, 21, seed);
      const ax = c * cell + Math.floor(z * 8);
      const l = land(ax);
      const tw = v.kind === "treno" || v.river ? townAt(v, ax / r, 3600) : null;
      const suburb = tw && grain(c, 23, seed) < tw.k * 2.2;
      const b = B[l];
      if (!suburb && grain(c, 22, seed) > (b.sea ? 0.2 : 0.62)) continue;
      const kk = pickW(suburb ? BUILT : b.small, grain(c, 24, seed));
      if (kk) list.push([ax, (b.sea ? HZ + 1 : HZ + 5) + Math.floor(grain(c, 25, seed) * 13), suburb ? kk : native(kk, nearest(v, ax / r)), hash(`${c}:${seed}`) % 9973, tw?.city ?? null]);
    }
    for (const [ax, y, kk, sd, city] of list.sort((p, q) => p[1] - q[1])) small(e, kk, ax - X0, y, sd, city);
  } else if (id === "near") {
    for (let i = 0; i < s.w; i += 1) {
      const X = X0 + i;
      const h = avg(X, (b) => (smooth(X, 5, 60, seed + 6) * 0.7 + smooth(X, 6, 19, seed + 6) * 0.3) * b.near[0], 20);
      const l = land(X + (grain(X, 2, seed) - 0.5) * 24);
      const b = B[l];
      const top = l === "mare" ? HZ + 18 : Math.round(NEAR - 4 - h);
      for (let y = top; y < RAIL; y += 1) {
        const j = y - top;
        if (l === "mare") { if (v.kind === "aereo") s.dot(i, y, water(y - 6, X)); continue; }
        const z = smooth(X, y * 5, 26, seed + 7);
        const band = Math.floor(Math.sqrt(j) * 1.7);
        const c = mix(b.near[1], b.near[2], Math.max(0, Math.min(1, Math.floor((z * 1.6 - 0.3 + grain(band, 8, seed) * 0.4 + bayer(X & 3, y) * 0.24) * 4) / 4)));
        const v2 = (j === 0 ? 0.2 : 0) + (band % 2 ? -0.05 : 0.03) + (grain(X, y, 3) < 0.07 ? 0.14 : grain(X >> 1, y, 4) < 0.09 ? -0.12 : 0) - (j / 90) * 0.16;
        s.dot(i, y, snowy && l !== "ghiaccio" ? mix(tone(c, v2), "#e8f0fa", 0.8) : tone(c, v2));
      }
    }
    const cell = 46;
    for (let c = Math.floor((X0 - 40) / cell); c <= (X0 + s.w + 40) / cell; c += 1) {
      const z = grain(c, 31, seed);
      const ax = c * cell + Math.floor(z * 24);
      const tw = townAt(v, ax / r, 3000);
      const suburb = tw && grain(c, 33, seed) < tw.k * 2.4;
      const b = B[land(ax)];
      if (!suburb && grain(c, 32, seed) > 0.74) continue;
      const kk = pickW(suburb ? BUILT : b.big, grain(c, 34, seed));
      if (kk) big(e, suburb ? kk : native(kk, nearest(v, ax / r)), ax - X0, NEAR + Math.floor(grain(c, 35, seed) * 5), hash(`g${c}:${seed}`) % 9973, tw?.city ?? null);
    }
  } else if (id === "strada") trackside(s, X0, v, e, land, seed);
  else if (id === "nubi" || id === "sotto" || id === "sopra") clouds(id, s, X0, v);
  else for (const t of stationsOf(v.way)) { const x = t.S * r - X0; if (x > (id === "pista" ? -4800 : -520) && x < s.w + (id === "pista" ? 4800 : 520)) (id === "porto" ? harbour : id === "molo" ? pier : id === "scalo" ? terminal : runway)(s, Math.round(x), t.city, v, e); }

  // luce, foschia e palette: i punti vuoti restano vuoti
  const [w, h] = [CH, y1 - y0];
  const out = new Uint32Array(w * h);
  const thick = v.weather === "nebbia" ? 0.34 : v.weather === "pioggia" || v.weather === "neve" || v.weather === "temporale" ? 0.14 : 0;
  const hz = id === "strada" ? thick * 0.3 : Math.min(0.92, HAZE[id] + thick * (id === "near" ? 1 : 1.6));
  const far = id === "far" ? sky.far : mix(sky.far, sky.low, 0.35);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const o = (y + y0) * s.w + x + PAD;
      const c = s.a[o]!;
      if (c === EMPTY) { out[y * w + x] = EMPTY; continue; }
      const l = s.e[o]! / 255;
      const d = bayer(x, y) * 8 * (1 - l);
      const g = hz * (1 - l * 0.7);
      const f = (sh: number, L: number) => { const m = ((c >> sh) & 255) * (l + (1 - l) * L); return Math.max(0, Math.min(255, m + (((far >> sh) & 255) - m) * g + d)); };
      out[y * w + x] = snap(f(16, s.lr[o]!), f(8, s.lg[o]!), f(0, s.lb[o]!));
    }
  return out;
}

// ------------------------------------------------------------------ accanto ai binari
export const HALL = 330; // mezza stazione
/** Un tunnel o un ponte di ferro, dove la linea lo chiede. */
export function worksAt(w: Way, S: number): "galleria" | "ponte" | null {
  const k = Math.floor(S / 5200);
  const at = (k + 0.35 + grain(k, 61, w.seed % 997) * 0.2) * 5200;
  if (Math.abs(S - at) > 640 || stationsOf(w).some((t) => Math.abs(at - t.S) < 2400)) return null;
  const l = landAt(w, at);
  return l === "alpi" || (l === "colline" && k % 2) ? "galleria" : l === "fiume" || (l === "giungla" && k % 3 === 0) || (l === "colline" && k % 3 === 0) ? "ponte" : null;
}
function trackside(s: Pix, X0: number, v: View, e: Env, land: (X: number) => Land, seed: number) {
  const { sky } = v;
  const snowy = v.weather === "neve";
  const V0 = RAIL + 9;
  for (let i = 0; i < s.w; i += 1) {
    const X = X0 + i;
    const l = land(X);
    const b = B[l];
    const w = worksAt(v.way, X);
    // la massicciata, le traversine, la rotaia
    for (let y = RAIL - 1; y < V0; y += 1) { const z = grain(X, y, 5); s.dot(i, y, snowy ? mix("#8a8684", "#e8f0fa", z < 0.6 ? 0.8 : 0.3) : tone("#7c7672", z < 0.25 ? -0.24 : z > 0.8 ? 0.2 : 0)); }
    if ((((X % 9) + 9) % 9) < 4) s.p(i, RAIL + 2, 1, 2, "#5a4438"), s.dot(i, RAIL + 2, "#7a6250");
    s.dot(i, RAIL, "#c8ccd4"), s.dot(i, RAIL + 1, "#6a5650");
    if (w === "ponte") {
      for (let y = V0 - 3; y < TH; y += 1) s.dot(i, y, y < V0 + 3 ? tone("#8a4038", y === V0 - 3 ? 0.2 : -0.1) : smooth(X, y * 3, 9, 5) > 0.66 ? tone(sky.low, 0.1) : mix(sky.low, "#2a6484", 0.55));
      continue;
    }
    const line = V0 + Math.round(smooth(X, 9, 30, seed) * 3);
    for (let y = V0; y < TH; y += 1) {
      const z = smooth(X, y * 7, 34, seed + 9);
      const u = (y - V0) / (TH - V0);
      const c = l === "mare" ? "#8a867c" : y < line ? "#7a7268" : mix(b.near[1], b.near[2], Math.max(0, Math.min(1, Math.floor((z * 1.5 - 0.35 + bayer(X & 3, y) * 0.3) * 4) / 4)));
      // fili d'erba allungati dalla corsa, più scuri verso chi guarda
      const blade = grain(X >> 2, y, 6);
      // la neve: dune basse con la cresta al sole e il fianco azzurro, più larghe verso chi guarda
      const dune = snowy ? Math.sin((X + Math.sin(X / 61) * 26) / (15 + u * 20) + y * (0.62 - u * 0.24)) + (smooth(X, y * 3, 19, seed + 3) - 0.5) * 1.5 : 0;
      s.dot(i, y, snowy ? (y < line ? mix(c, "#dfe9f6", 0.8) : grain(X, y, 15) < 0.012 ? "#ffffff" : dune > 0.72 ? "#ffffff" : dune > 0 ? "#eaf1fb" : dune > -0.7 ? "#d3e0f2" : "#b9cbe6") : tone(c, 0.02 - u * 0.3 + (blade < 0.12 ? 0.12 : blade > 0.86 ? -0.1 : 0)));
      if (!snowy && y > line + 2 && grain(X, y, 12) < 0.004 && !["deserto", "mare", "ghiaccio"].includes(l)) s.dot(i, y, ["#f4f0e0", "#f0c84a", "#e87a8c"][Math.floor(grain(X, 13) * 3)]!);
    }
    // l'erba alta in primo piano
    if (!snowy && !["deserto", "ghiaccio", "mare"].includes(l) && grain(X, 7, seed) < 0.34) { const h = 3 + Math.floor(grain(X, 8, seed) * 9); s.line(i, TH - 1, i + 2, TH - h, tone(b.near[1], grain(X, 9) * 0.3 - 0.26)); }
  }
  // cespugli, cartelli e segnali
  for (let c = Math.floor(X0 / 58); c <= (X0 + s.w) / 58; c += 1) {
    const ax = c * 58 + Math.floor(grain(c, 41, seed) * 40);
    if (worksAt(v.way, ax) || stationsOf(v.way).some((t) => Math.abs(ax - t.S) < HALL + 60)) continue;
    const l = land(ax);
    const z = grain(c, 42, seed);
    const x = ax - X0;
    if (z < 0.36 && !["deserto", "ghiaccio", "steppa", "mare"].includes(l)) leaves(e, x, TH - 4, 11, 9, B[l].near[1], c & 1023);
    else if (z < 0.36) s.ball(x, TH - 3, 7, "#8a8078", 0.3);
    else if (z < 0.42) s.box(x, V0 - 5, 5, 9, "#e8e4dc", 0.2), s.p(x + 1, V0 - 3, 3, 1, "#2a2c38"), s.p(x + 1, V0 - 1, 2, 1, "#2a2c38");
    else if (z < 0.47) s.p(x, 206, 2, 40, "#4a4c58"), s.box(x - 2, 198, 6, 13, "#1c1e28", 0.2), s.g(x - 1, 200, 3, 3, "#39ff88"), s.p(x - 1, 205, 3, 3, "#5a2028"), s.lamp(x, 201, 12, "#39ff88", 0.5);
  }
  // i pali: la catenaria o il telegrafo, uno ogni tratto di fili
  for (let X = Math.floor(X0 / 120) * 120; X <= X0 + s.w; X += 120) {
    const x = X - X0;
    const near = stationsOf(v.way).some((t) => Math.abs(X - t.S) < HALL);
    const w = worksAt(v.way, X + 60);
    if (w === "galleria") continue;
    if (v.wire === "catenaria") {
      if (X % 240 === 0 && !near) s.cyl(x, 122, 3, RAIL - 122, "#7a8290", 0.3), s.p(x - 16, 128, 18, 1, "#7a8290"), s.line(x - 16, 128, x, 120, "#6a7280"), s.p(x - 15, 129, 1, 4, "#a86a4c");
      s.p(x, 138, 120, 1, "#3a3e4c"), s.sag(x, 130, x + 120, 130, 5, "#3a3e4c");
      for (let i = 20; i < 120; i += 20) s.p(x + i, 134, 1, 4, "#3a3e4c");
    } else if (!near) {
      s.p(x, 112, 2, RAIL - 112, "#5a4438"), s.p(x, 112, 1, RAIL - 112, "#7a5e4c");
      for (const y of [114, 119]) s.p(x - 7, y, 16, 1, "#5a4438"), [-7, -3, 5, 8].forEach((d) => s.dot(x + d, y - 1, "#bcd4dc"));
      for (const [d, y] of [[-7, 113], [8, 113], [-3, 118], [5, 118]] as const) s.sag(x + d, y, x + 120 + d, y, 9, "#343642");
      if (grain(X, 3, seed) < 0.24) for (let i = 0; i < 5; i += 1) s.p(x + 30 + i * 5, 118 + Math.round(Math.sin(((30 + i * 5) / 120) * 3.14) * 9) - 1, 2, 2, "#1c1a24");
    }
    if (w === "ponte") for (let q = 0; q < 2; q += 1) { const c = "#8a4038"; const x1 = x + q * 60; s.p(x1, 118, 4, RAIL - 114, c), s.p(x1, 118, 1, RAIL - 114, tone(c, 0.2)), s.line(x1 + 2, 122, x1 + 60, RAIL, c, 3), s.line(x1 + 60, 122, x1 + 2, RAIL, tone(c, -0.18), 3), s.p(x1, 116, 60, 5, c), s.p(x1, 116, 60, 1, tone(c, 0.24)); for (let i = 3; i < 60; i += 6) s.dot(x1 + i, 118, tone(c, 0.3)); }
  }
  for (const t of stationsOf(v.way)) if (t.S + HALL + 90 > X0 && t.S - HALL - 90 < X0 + s.w) station(s, t.S - X0, t.city, v, e);
}

/** La stazione: dietro il treno l'atrio e la pensilina, davanti il marciapiede. */
function station(s: Pix, x: number, city: string, v: View, e: Env) {
  const t = townOf(city);
  const z = hash(`st:${city}`);
  const { night } = v.sky;
  const on = night > 0.3;
  const L = x - HALL;
  const W = HALL * 2;
  const grand = ["haus", "terra", "brick", "med", "gable", "deco", "sand"].includes(t.styles[0]!);
  const wall: C = (t.walls ?? WALLS[t.styles[0]!])[z % (t.walls ?? WALLS[t.styles[0]!]).length]!;
  if (grand) {
    // l'atrio di pietra con le vetrate ad arco e l'orologio
    const [hx, hw, ht] = [x - 120, 240, 98];
    s.plaster(hx, ht, hw, RAIL - ht, wall, 0.05, z % 99), s.p(hx - 3, ht - 4, hw + 6, 4, tone(wall, 0.2)), s.p(hx - 3, ht - 5, hw + 6, 1, tone(wall, 0.36)), s.p(hx, ht, hw, 1, tone(wall, -0.4));
    for (let i = 0; i < 7; i += 1) {
      const ax = hx + 10 + i * 33;
      if (i === 3) continue;
      for (let j = 0; j < 34; j += 1) { const w = j < 10 ? Math.sqrt(1 - ((10 - j) / 10.5) ** 2) * 10 : 10; s.g(ax + 10 - w, ht + 14 + j, w * 2, 1, on ? tone("#ffcf82", -j * 0.008) : mix("#5a86a8", "#26425c", j / 34), on ? 255 : 0); }
      s.p(ax + 9, ht + 14, 2, 34, tone(wall, -0.3)), s.p(ax, ht + 27, 20, 1, tone(wall, -0.3)), s.p(ax - 2, ht + 48, 24, 2, tone(wall, 0.2));
      s.p(ax + 24, ht + 6, 5, 60, tone(wall, 0.08)), s.p(ax + 24, ht + 6, 1, 60, tone(wall, 0.24)), s.p(ax + 28, ht + 6, 1, 60, tone(wall, -0.24));
      on && s.lamp(ax + 10, ht + 34, 26, "#ffcf82", 0.4);
    }
    s.p(x - 24, ht - 20, 48, 78, tone(wall, 0.06)), s.p(x - 24, ht - 20, 1, 78, tone(wall, 0.3)), s.p(x + 23, ht - 20, 1, 78, tone(wall, -0.3)), s.p(x - 27, ht - 23, 54, 4, tone(wall, 0.22));
    for (let j = 0; j < 9; j += 1) s.p(x - 22 + j * 2.4, ht - 24 - j, 44 - j * 4.8, 1, tone("#5a6a70", j % 2 ? 0 : 0.14));
    s.disc(x, ht - 5, 9, 9, tone(wall, -0.3)), s.g(x - 7, ht - 12, 15, 15, "#f8f0d8", on ? 255 : 60), s.disc(x, ht - 5, 7, 7, "#f8f0d8"), s.ring(x, ht - 5, 8, 8, "#4a3a30");
    const h = v.hour;
    s.line(x, ht - 5, x + Math.sin((h / 12) * 6.283) * 4, ht - 5 - Math.cos((h / 12) * 6.283) * 4, "#1c1820"), s.line(x, ht - 5, x + Math.sin(h * 6.283) * 6, ht - 5 - Math.cos(h * 6.283) * 6, "#1c1820");
  } else {
    // la stazione nuova: vetro, travi bianche, un'onda per tetto
    for (let i = -190; i < 190; i += 1) {
      const top = 96 + Math.round(Math.cos(i / 46) * 7 + (i / 190) ** 2 * 10);
      s.p(x + i, top, 1, 4, i % 24 === 0 ? "#b0b8c4" : "#dce4ec"), s.p(x + i, top, 1, 1, "#ffffff"), s.p(x + i, top + 4, 1, 2, "#7a8494");
      if (Math.abs(i) < 170) s.g(x + i, top + 6, 1, 70, i % 12 === 0 ? "#5a6878" : on ? mix("#ffdca0", "#a87848", ((i + 200) % 12) / 20) : mix("#7aa8c8", "#3a5a78", ((i + 200) % 12) / 16), on && i % 12 ? 230 : 0);
    }
    for (let i = -160; i <= 160; i += 64) s.line(x + i, RAIL, x + i + 14, 104, "#e8ecf2", 3), s.line(x + i + 30, RAIL, x + i + 16, 104, "#b0b8c4", 3);
  }
  // la pensilina oltre il treno, con il nome della città
  s.p(L + 20, 146, W - 40, 4, "#3a4a50"), s.p(L + 20, 146, W - 40, 1, "#6a8088"), s.p(L + 20, 150, W - 40, 1, "#1c2428");
  for (let i = 0; i < W - 44; i += 6) s.p(L + 22 + i, 151, 3, 3, "#4a5e64"), s.dot(L + 23 + i, 154, "#4a5e64");
  for (let i = 30; i < W; i += 74) s.cyl(L + i, 150, 3, RAIL - 150, "#3a5a54", 0.3), on && (s.g(L + i + 34, 151, 9, 2, "#fff0c8"), s.lamp(L + i + 38, 156, 46, "#ffe0a0", 0.8));
  const name = signOf(city);
  const nw = wordW(name) + 12;
  for (const d of [-150, 150]) { const nx = Math.round(x + d - nw / 2); s.p(nx + 4, 128, 1, 18, "#2a3238"), s.p(nx + nw - 5, 128, 1, 18, "#2a3238"), s.g(nx, 128, nw, 11, "#1c3c7c", 150), s.g(nx, 128, nw, 1, "#7a9ae0", 180), s.g(nx, 138, nw, 1, "#f0f4ff", 180); const o = s.self; s.self = 255, write(s, nx + 6, 131, name, "#f4f8ff"), (s.self = o); }
  // il marciapiede davanti
  const P = RAIL + 6;
  const pave: C = v.weather === "neve" ? "#d0dcea" : grand ? "#a89c8c" : "#9aa0a8";
  s.p(L, P, W, TH - P, pave), s.p(L, P, W, 2, "#e0dcd0"), s.p(L, P + 2, W, 1, "#e8b83c"), s.p(L, P + 3, W, 1, tone(pave, -0.24));
  for (let i = 0; i < W; i += 16) s.line(L + i, P + 4, L + i - 7, TH, tone(pave, -0.14));
  for (const y of [P + 12, P + 22]) s.p(L, y, W, 1, tone(pave, -0.14));
  for (let i = 0; i < W * 3; i += 1) { const u = Math.floor(e.q() * W); s.dot(L + u, P + 4 + Math.floor(e.q() * 28), tone(pave, e.q() < 0.5 ? -0.08 : 0.08)); }
  s.p(L - 1, P, 1, TH - P, tone(pave, -0.4)), s.p(L + W, P, 1, TH - P, tone(pave, -0.4));
  if (["pioggia", "temporale"].includes(v.weather)) for (let i = 0; i < 9; i += 1) s.disc(L + 40 + i * 70, P + 18 + (i % 3) * 4, 13, 2, mix(v.sky.low, pave, 0.4));
}
/** Dove stanno le persone sulla banchina, in pixel dal centro della stazione. */
export function platformFolk(city: string, hour: number, n: number) {
  const q = rnd(hash(`pf:${city}:${Math.floor(hour * 2)}`));
  return Array.from({ length: n }, (_, i) => ({ x: Math.round((q() - 0.5) * (HALL * 1.8)), y: RAIL + 20 + Math.floor(q() * 14), seed: Math.floor(q() * 900), pose: (["stand", "phone", "read", "cup", "talk", "stand"] as const)[Math.floor(q() * 6)]!, dir: q() < 0.5 ? 1 : -1, walk: q() < 0.36, bag: q() < 0.6 ? ["#8a3c34", "#3a5a7c", "#4a6a44", "#6a4a34"][i % 4]! : null }));
}

// ------------------------------------------------------------------ le nuvole
/** I toni di una nuvola, dal lato in luce a quello in ombra, per l'ora e per il tempo. */
export function cloudTones(sky: Sky, weather: string): number[] {
  const wet = weather === "pioggia" || weather === "temporale";
  const n = sky.night;
  const hi = mix(mix(sky.low, "#ffffff", wet ? 0.12 : weather === "neve" ? 0.5 : 0.72), sky.grey ? "#3c4260" : "#38407a", n * 0.86);
  const lo = mix(mix(sky.mid, "#6a7494", wet ? 0.72 : 0.34), "#0c1030", n * 0.72);
  return [hi, mix(hi, lo, 0.24), mix(hi, lo, 0.5), mix(hi, lo, 0.76), tone(lo, wet ? -0.2 : -0.08)];
}
/** Un cumulo: tante palle una davanti all'altra, piatto sotto, a cinque toni con il retino. */
export function cloud(s: Pix, x: number, base: number, w: number, h: number, ramp: number[], seed: number) {
  const o = s.self;
  s.self = 255;
  const n = Math.round(5 + w / 8);
  const list: [number, number, number][] = [];
  for (let k = 0; k < n; k += 1) {
    const u = k / (n - 1);
    const z = grain(k, 1, seed);
    const r = Math.max(3, (0.36 + z * 0.42) * h * (0.42 + Math.sin(u * 3.14) * 0.62));
    const cx = x + (((k * 7) % n) / (n - 1)) * (w - r) + r / 2;
    const uu = (cx - x) / w;
    list.push([cx, base - r * 0.35 - Math.sin(Math.max(0, Math.min(1, uu)) * 3.14) * (h - r) * (0.35 + grain(k, 2, seed) * 0.65), r]);
  }
  // dal più alto al più basso: quelle davanti stanno sotto, e non fanno buchi scuri
  for (const [cx, cy, r] of list.sort((a, b) => a[1] - b[1]))
    for (let j = -Math.ceil(r); j <= r; j += 1)
      for (let i = -Math.ceil(r * 1.25); i <= r * 1.25; i += 1) {
        const d = (i / (r * 1.25)) ** 2 + (j / r) ** 2;
        const Y = Math.round(cy + j);
        if (d > 1 || Y > base) continue;
        const l = 0.68 - (j / r) * 0.36 - (i / r) * 0.14 - Math.max(0, (Y - base + h * 0.5) / h) * 1.15 + bayer(Math.round(cx + i), Y) * 0.2;
        s.dot(cx + i, Y, ramp[Math.max(0, Math.min(4, Math.floor((1 - l) * 4)))]!);
      }
  s.self = o;
}
const COVER: Record<string, number> = { sereno: 0.3, nuvole: 0.95, vento: 0.55, afa: 0.24, pioggia: 1, temporale: 1, neve: 0.9, nebbia: 0.6 };
function clouds(id: "nubi" | "sotto" | "sopra", s: Pix, X0: number, v: View) {
  const ramp = cloudTones(v.sky, v.weather);
  const seed = v.way.seed % 991;
  const cover = COVER[v.weather] ?? 0.4;
  if (id === "nubi") {
    // tre file: in alto quelle vicine e grandi, in basso quelle lontane e piccole
    const rows = [[118, 44, 22, 104, 28, 1], [62, 76, 18, 58, 14, 0.8], [34, 104, 14, 26, 6, 0.55]] as const;
    const at = (n: number, c: number) => {
      const [cell, y, dy, w, h, k] = rows[n]!;
      if (grain(c, cell, seed) > cover * k) return null;
      const z = grain(c, cell + 1, seed);
      return { x: c * cell + z * cell * 0.5, y: y + z * dy, w: w * (0.6 + z * 0.7), h: h * (0.7 + grain(c, cell + 2, seed) * 0.6) };
    };
    // una nuvola piccola non sta mai a metà dietro a una grande: sembrerebbe tagliata con le forbici
    const hidden = (n: number, q: { x: number; y: number; w: number; h: number }) => {
      for (let m = 0; m < n; m += 1) { const cell = rows[m]![0]; for (let c = Math.floor((q.x - 220) / cell); c <= (q.x + q.w) / cell; c += 1) { const b = at(m, c); if (b && q.x < b.x + b.w + 3 && q.x + q.w > b.x - 3 && q.y - q.h * 1.3 < b.y + 2 && q.y > b.y - b.h) return true; } }
      return false;
    };
    // con la pioggia e con la neve il cielo è coperto davvero: una coltre bassa, a onde, da un lato all'altro
    if (["pioggia", "temporale", "neve"].includes(v.weather)) {
      const bank: [number, number, number, number, number][] = [];
      for (let j = 0; j < 3; j += 1) for (let c = Math.floor((X0 - 160) / 46); c <= (X0 + s.w + 40) / 46; c += 1) { const z = grain(c, 80 + j, seed); bank.push([c * 46 + z * 26 - X0, 13 + j * 13 + z * 12, 84 + z * 50, 26 + grain(c, 90 + j, seed) * 12, c * 13 + j]); }
      s.p(0, 0, s.w, 14, ramp[3]!);
      for (const [x, y, w, h, q] of bank.sort((a, b) => a[1] - b[1])) cloud(s, x, y, w, h, [ramp[1]!, ramp[2]!, ramp[2]!, ramp[3]!, ramp[4]!], q);
    }
    for (let n = 0; n < 3; n += 1) {
      const cell = rows[n]![0];
      for (let c = Math.floor((X0 - 160) / cell); c <= (X0 + s.w + 20) / cell; c += 1) { const q = at(n, c); if (q && !hidden(n, q)) cloud(s, q.x - X0, q.y, q.w, q.h, ramp, c * 31 + cell); }
    }
    return;
  }
  const [cell, y, dy, w, h] = id === "sotto" ? [44, 186, 34, 72, 17] : [150, 262, 26, 170, 42];
  const list: [number, number, number, number][] = [];
  for (let c = Math.floor((X0 - 90) / cell); c <= (X0 + s.w + 90) / cell; c += 1) for (let j = 0; j < (id === "sotto" ? 3 : 1); j += 1) if (grain(c, 50 + j, seed) < 0.34 + cover * 0.66) list.push([c, j, y + (j * dy) / 2 + grain(c, 60 + j, seed) * 9, grain(c, 70 + j, seed)]);
  for (const [c, j, Y, z] of list.sort((a, b) => a[2] - b[2])) cloud(s, c * cell - X0 + z * cell * 0.6, Y, w * (0.6 + z * 0.6) * (1 + j * 0.25), h * (0.7 + z * 0.5) * (1 + j * 0.2), ramp, c * 37 + j);
}

// ------------------------------------------------------------------ i porti
function harbour(s: Pix, x: number, city: string, v: View, e: Env) {
  const t = townOf(city);
  const z = hash(`po:${city}`);
  const on = v.sky.night > 0.3;
  const [L, R] = [x - 300, x + 300];
  // la fila di case dietro il molo, poi i magazzini, le gru e il faro
  for (let X = L + 40, i = 0; X < R - 40; i += 1) { const q = hash(`${city}:${i}`); const w = 24 + (q % 18); flats(e, X, 152, w, 26 + ((q >>> 5) % 34), t.styles[(q >>> 10) % t.styles.length]!, q % 91, t.walls); X += w + (q % 3 ? 0 : 6); }
  for (const [d, c] of [[-170, "#a85a44"], [96, "#5a7a8a"]] as [number, C][]) { s.p(x + d, 138, 74, 16, c), s.p(x + d, 138, 74, 1, tone(c, 0.2)); for (let i = 0; i < 74; i += 3) s.p(x + d + i, 140, 1, 14, tone(c, -0.16)); for (let j = 0; j < 7; j += 1) s.p(x + d + j * 2, 137 - j, 74 - j * 4, 1, tone(c, j % 2 ? -0.3 : -0.2)); for (let i = 0; i < 3; i += 1) s.p(x + d + 8 + i * 24, 143, 13, 11, "#2c2a34"), on && s.g(x + d + 9 + i * 24, 144, 11, 9, i === z % 3 ? "#ffd27a" : "#3a3440", i === z % 3 ? 255 : 0); }
  for (const d of [-86, 40 + (z % 22)]) {
    const c = ["#d8a03c", "#c8503c", "#4a7ab0"][(z >>> 3) % 3]!;
    const X = x + d;
    s.p(X, 98, 3, 54, c), s.p(X + 20, 98, 3, 54, tone(c, -0.16)), s.line(X + 2, 148, X + 20, 122, tone(c, -0.1), 2), s.line(X + 2, 122, X + 20, 148, tone(c, -0.2), 2), s.p(X - 4, 96, 31, 4, c), s.line(X + 8, 96, X - 34, 78, c, 3), s.line(X + 12, 74, X + 10, 96, c, 2), s.line(X + 12, 74, X - 32, 78, "#6a6e7c"), s.line(X + 12, 74, X + 30, 95, "#6a6e7c"), s.box(X + 12, 88, 9, 8, "#e8e4dc", 0.2), s.p(X + 13, 90, 5, 3, "#3a5068"), s.p(X - 32, 80, 1, 30, "#3a3c48"), s.p(X - 35, 110, 7, 6, "#b8643c"), s.g(X + 11, 72, 2, 2, "#ff4a4a");
  }
  // i container a mucchi
  for (let i = 0; i < 9; i += 1) for (let j = 0; j < 1 + (hash(`c${i}${city}`) % 3); j += 1) { const c = ["#c8643c", "#3c6a9c", "#4a8a5c", "#c8a040", "#8a4a7c", "#b0b4bc"][hash(`${i}:${j}`) % 6]!; const X = x - 60 + i * 13 + (i > 3 ? 40 : 0); s.p(X, 146 - j * 7, 12, 6, c), s.p(X, 146 - j * 7, 12, 1, tone(c, 0.2)); for (let u = 2; u < 12; u += 2) s.p(X + u, 147 - j * 7, 1, 5, tone(c, -0.14)); }
  s.p(L, 152, R - L, 3, "#c0b8a8"), s.p(L, 155, R - L, 14, "#7a746c"), s.p(L, 155, R - L, 1, "#4a4640"), s.p(L, 165, R - L, 4, "#4c5a48");
  for (let X = L; X < R; X += 9) s.p(X, 156, 1, 12, "#5e5952");
  for (let X = L + 14; X < R; X += 46) s.p(X, 146, 1, 7, "#2c3038"), s.p(X, 145, 3, 1, "#2c3038"), on && (s.g(X + 1, 146, 2, 2, "#ffe0a0"), s.lamp(X + 2, 148, 15, "#ffd890", 0.7));
  // il faro in punta al molo
  const F = R + 14;
  for (let i = 0; i < 52; i += 1) s.p(F - 30 + i, 160 - Math.round(Math.sin((i / 52) * 3.14) * 7), 1, 9, tone("#5c585c", grain(i, 3) * 0.24 - 0.1));
  for (let j = 0; j < 44; j += 1) { const w = 5 + Math.round((j / 44) * 4); s.cyl(F - (w >> 1), 110 + j, w, 1, Math.floor(j / 9) % 2 ? "#c83c34" : "#f0ece4", 0.3); }
  s.p(F - 5, 108, 11, 2, "#3a3c48"), s.g(F - 2, 102, 5, 6, on ? "#fff4c0" : "#c8d8e0", on ? 255 : 60), s.p(F - 3, 100, 7, 2, "#a02c2c"), s.p(F, 97, 1, 3, "#3a3c48"), on && s.lamp(F, 105, 40, "#fff0b0", 0.8);
}
/** Il molo in primo piano: le bitte, le cime, i gabbiani, le casse. */
function pier(s: Pix, x: number, city: string, v: View, e: Env) {
  const snow = v.weather === "neve";
  const [L, W] = [x - HALL, HALL * 2];
  const P = 247;
  s.wood(L, P, W, TH - P, snow ? "#b8bcc4" : "#8a6e52", { step: 6, seed: 3 }), s.p(L, P, W, 2, snow ? "#f0f6ff" : "#b08e68"), s.p(L, P + 2, W, 1, "#4a3828");
  for (let X = L + 10; X < L + W; X += 54) s.cyl(X, P - 10, 7, 16, "#5a4434", 0.3), s.p(X, P - 11, 7, 1, snow ? "#ffffff" : "#8a6c50"), s.p(X, P - 3, 7, 2, "#c8b48c");
  for (let X = L + 70; X < L + W; X += 160) { s.p(X, P + 2, 9, 5, "#2c2e38"), s.p(X - 1, P + 1, 11, 2, "#4a4e5c"), s.sag(X - 46, 226, X + 4, P + 3, 7, "#d8c8a0"); }
  for (const [d, c] of [[-190, "#a87848"], [-174, "#8a5e3a"], [205, "#a87848"]] as [number, C][]) s.box(x + d, P - 7, 15, 13, c, 0.24), s.line(x + d + 1, P - 6, x + d + 13, P + 4, tone(c, -0.24)), s.p(x + d, P - 1, 15, 1, tone(c, -0.3));
  if (e.night > 0.3) for (let X = L + 30; X < L + W; X += 110) s.p(X, P - 44, 2, 46, "#2c3038"), s.g(X - 2, P - 46, 6, 3, "#ffe8b0"), s.lamp(X, P - 30, 50, "#ffd890", 0.9);
  const name = signOf(city);
  const nw = wordW(name) + 10;
  for (const d of [-110, 120]) { s.p(x + d + 4, P - 20, 2, 26, "#4a3a30"), s.p(x + d + nw - 6, P - 20, 2, 26, "#4a3a30"), s.box(x + d, P - 24, nw, 11, "#f0e8d4", 0.1), s.p(x + d, P - 24, nw, 1, "#3a5a7c"), s.p(x + d, P - 14, nw, 1, "#3a5a7c"), write(s, x + d + 5, P - 21, name, "#24344c"); }
}

// ------------------------------------------------------------------ gli aeroporti
function terminal(s: Pix, x: number, city: string, v: View, e: Env) {
  const on = v.sky.night > 0.3;
  const z = hash(`ap:${city}`);
  s.p(x - 260, 152, 520, 40, v.weather === "neve" ? "#dce6f0" : "#7e8288");
  for (let i = -170; i < 130; i += 1) {
    const top = 118 - Math.round(Math.sin((i + 170) / 95) ** 2 * 12);
    s.p(x + i, top, 1, 3, "#e8ecf0"), s.p(x + i, top + 3, 1, 1, "#8a929c");
    s.g(x + i, top + 4, 1, 152 - top - 4, i % 9 === 0 ? "#5a6470" : on ? mix("#ffe0a8", "#c8925c", ((i + 200) % 9) / 12) : mix("#8ab8d4", "#3c607e", ((i + 200) % 9) / 12), on && i % 9 ? 240 : 0);
  }
  s.p(x - 170, 134, 300, 2, "#c0c8d0");
  // la torre di controllo
  const T = x + 168;
  for (let j = 0; j < 62; j += 1) s.cyl(T - 4, 90 + j, 8, 1, "#d0d4d8", 0.3);
  for (let j = 0; j < 12; j += 1) s.p(T - 7 - (j >> 2), 88 - j, 15 + (j >> 2) * 2, 1, j > 2 && j < 9 ? (on ? "#8ad8c8" : "#3c6480") : "#c0c6cc"), j > 2 && j < 9 && on && s.g(T - 7 - (j >> 2), 88 - j, 15 + (j >> 2) * 2, 1, "#6ac8b8", 200);
  s.p(T - 8, 75, 17, 2, "#e8ecf0"), s.p(T, 60, 1, 15, "#c84838"), s.g(T, 59, 1, 1, "#ff4a4a");
  // le code degli altri aerei
  const cs = ["#c8384c", "#2c6ab0", "#e0a030", "#3a8a6a", "#6a4a9c"];
  for (let i = 0; i < 3; i += 1) { const X = x - 226 + i * 84 + (z % 14); const c = cs[(z + i) % 5]!; s.tube(X, 142, 62, 9, "#eceff2", 0.2), s.p(X + 60, 144, 4, 5, "#d0d8e0"); for (let j = 0; j < 17; j += 1) s.p(X - 3 + Math.round(j * 0.6), 142 - 17 + j, 9 + Math.round((17 - j) * 0.1), 1, tone(c, j < 2 ? 0.2 : 0)); for (let k = 0; k < 13; k += 1) s.dot(X + 8 + k * 4, 145, on ? "#ffe0a0" : "#4a6480"); s.p(X + 24, 150, 18, 2, "#a8b0b8"), s.p(X + 14, 151, 2, 4, "#2a2c34"), s.p(X + 50, 151, 2, 4, "#2a2c34"); }
  void e;
}
function runway(s: Pix, x: number, city: string, v: View) {
  const on = v.sky.night > 0.3;
  const wet = ["pioggia", "temporale"].includes(v.weather);
  const c: C = v.weather === "neve" ? "#a8b2be" : wet ? "#3c4250" : "#54575f";
  // la pista è lunga: da una parte si parte, dall'altra si arriva
  for (let i = 0; i < s.w; i += 1) for (let y = 190; y < TH; y += 1) s.dot(i, y, y < 226 ? tone(v.weather === "neve" ? "#dce6f0" : "#8a9a5c", Math.floor((smooth(i - x, y * 7, 30, 3) - 0.5) * 5) * 0.06 + (grain((i - x) >> 1, y, 4) < 0.1 ? 0.1 : 0)) : tone(c, (grain(i - x, y, 3) - 0.5) * 0.12));
  s.p(0, 226, s.w, 1, "#f0f0ea"), s.p(0, 227, s.w, 1, tone(c, -0.3));
  for (let i = 0; i < s.w; i += 1) { const X = i - x; if (((X % 46) + 460) % 46 < 26) s.p(i, 250, 1, 3, "#f0f0ea"); if (((X % 40) + 400) % 40 === 0) s.p(i, 223, 2, 3, "#3a3c44"), s.g(i, 222, 2, 1, on ? "#a8dcff" : "#d8e8f0", 255), on && s.lamp(i, 223, 11, "#7ac0ff", 0.7), s.g(i + 20, 266, 2, 2, on ? "#ffe8a0" : "#e8e4d0", 255), on && s.lamp(i + 20, 266, 13, "#ffe0a0", 0.8); }
  s.p(x - 14, 232, 4, 34, "#e0b83c"), s.p(x - 240, 262, 480, 1, "#e0b83c");
  for (const d of [-190, 180]) { s.p(x + d, 252, 26, 8, "#e0a83c"), s.p(x + d, 252, 26, 1, "#ffd878"), s.p(x + d + 18, 245, 8, 8, "#e8e4dc"), s.p(x + d + 20, 246, 5, 4, "#3a5068"), s.disc(x + d + 5, 261, 3, 3, "#1c1c24"), s.disc(x + d + 21, 261, 3, 3, "#1c1c24"); }
  void city;
}

// ------------------------------------------------------------------ la conserva dei tratti
const tiles = new Map<string, Tile>();
let budget = 0;
/** Quanti tratti si possono dipingere in questa immagine: il resto aspetta la prossima, e intanto va bene quello di prima. */
export const setBudget = (n: number) => (budget = n);
export function tile(id: LayerId, k: number, v: View): Tile | null {
  const slot = `${id}|${k}|${v.way.seed}`;
  const near = v.way.tracts.map((t) => `${Math.round(t.s1 / 400)}`).join();
  const key = `${Math.round(v.hour * (v.sky.night > 0.02 && v.sky.night < 0.98 ? 3 : 1))}|${v.weather}|${near}|${v.kind}`;
  const t = tiles.get(slot);
  if (t?.key === key || (t && budget <= 0)) return t;
  if (budget <= -6) return null;
  budget -= 1;
  if (tiles.size > 130) tiles.delete(tiles.keys().next().value!);
  const n: Tile = { key, y0: SPAN[id][0], h: SPAN[id][1] - SPAN[id][0], a: paintTile(id, k, v) };
  tiles.delete(slot), tiles.set(slot, n);
  return n;
}
export const layerSpan = SPAN;
/** Un oggetto dei dintorni da solo, per le cartoline. */
export const sceneEnv = (s: Pix, sky: Sky, seed: number, snow = false): Env => ({ s, sky, night: sky.night, snow, wind: false, q: rnd(seed) });
/** Che cosa cresce da vicino in un paesaggio, i suoi colori e il profilo in fondo. */
export const biomeOf = (l: Land) => B[l];
export { big as nearThing, conifer, cottage, flats, herd, leaves, palm, small as midThing, umbrella };
