// La strada di una città, in pixel art disegnata dal codice: il cielo all'ora vera, il tempo che fa, le finestre accese
// di chi è sveglio, le insegne dei sistemi che conosci, e la gente che passa. Ogni figurina è una persona vera.
import type { StreetView, StreetRow } from "../../shared/crowd.ts";
import { lookOf } from "./faces.ts";

export const STREET_H = 112;
const GROUND = 92;
type G = CanvasRenderingContext2D;
export type Hit = { id: string; x: number; y: number; w: number; h: number };
const h32 = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  return h >>> 0;
};
const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
type Sky = { bands: string[]; far: string; mid: string; night: number };
/** Il cielo per ora del giorno: notte, alba, giorno, tramonto. */
export function skyOf(h: number, w: string): Sky {
  const grey = ["pioggia", "temporale", "nebbia", "neve", "nuvole"].includes(w);
  if (h < 5 || h >= 21.5) return { bands: grey ? ["#090b16", "#0c0f1d", "#111527", "#171c33"] : ["#05060f", "#0a0c1e", "#10122e", "#1a1640"], far: "#0f1430", mid: "#0b0e20", night: 1 };
  if (h < 7.5) return { bands: grey ? ["#1c2036", "#2a2c46", "#3c3a56", "#544a62"] : ["#1a1a46", "#4a2a62", "#a04a6a", "#f08a5c"], far: "#3a2850", mid: "#1e1a38", night: 0.6 };
  if (h < 17.5) return { bands: grey ? ["#3a4662", "#46526e", "#55617c", "#66728c"] : ["#1e4a8c", "#2e66a8", "#4a88c0", "#7cb0d4"], far: grey ? "#36405a" : "#345c8c", mid: "#22304e", night: 0 };
  return { bands: grey ? ["#1a1c32", "#262640", "#38324e", "#4e405a"] : ["#1c1444", "#4c1e5c", "#962c62", "#e0603c"], far: "#34204a", mid: "#1a1430", night: h < 19 ? 0.45 : 0.85 };
}
const WALLS = [["#2a2440", "#3a3258", "#1c182c"], ["#332a34", "#4a3c48", "#221c24"], ["#1f2c42", "#2e405e", "#141d2c"], ["#36282a", "#523a38", "#241a1c"], ["#22322f", "#324a44", "#16211f"], ["#2c2c36", "#42424f", "#1c1c24"]];
const NEON = ["#ff2bd6", "#2ef2ff", "#39ff88", "#ffb000", "#ff3355", "#9d5cff"];
const SIGN_COL: Record<string, string> = { neg: "#ff2bd6", ban: "#ffb000", uff: "#2ef2ff", pol: "#3d8bff", osp: "#39ff88", tv: "#ff3355", uni: "#d6e4ff", gov: "#ffb000", tel: "#39ff88", imp: "#ff8a3c", lab: "#9d5cff", mil: "#ff3355", mer: "#ff2bd6" };
/** Le insegne: un disegnino di 7×7 per tipo di posto. */
const GLYPH: Record<string, string[]> = {
  neg: ["1111111", "1000001", "1011101", "1011101", "1000001", "1111111", "0100010"],
  ban: ["0001000", "0011100", "0111110", "1111111", "0101010", "0101010", "1111111"],
  uff: ["0111110", "0101010", "0111110", "0101010", "0111110", "0100010", "0111110"],
  pol: ["0001000", "0011100", "1111111", "0111110", "0011100", "0110110", "0100010"],
  osp: ["0011100", "0011100", "1111111", "1111111", "1111111", "0011100", "0011100"],
  tv: ["0100010", "0010100", "1111111", "1000001", "1000101", "1000001", "1111111"],
  uni: ["0001000", "0011100", "0111110", "1111111", "0111110", "0100011", "0011101"],
  gov: ["0001000", "0001110", "0001000", "0111110", "0101010", "0101010", "1111111"],
  tel: ["0111110", "1100011", "1011101", "0010100", "0111110", "0101010", "0111110"],
  imp: ["0000100", "0001100", "0011000", "0111110", "0001100", "0011000", "0010000"],
  lab: ["0011100", "0001000", "0001000", "0010100", "0111110", "1111111", "0111110"],
  mil: ["1000001", "0100010", "0011100", "0010100", "0011100", "0100010", "1000001"],
  mer: ["0100010", "1111111", "1010101", "1111111", "0111110", "0111110", "0100010"],
};
type House = { x: number; w: number; top: number; wall: string[]; cols: number; rows: number; shop: number; roof: number; neon: string; sign: string | null; seed: number };
let layoutKey = "";
let houses: House[] = [];
function layout(v: StreetView, W: number) {
  const key = `${v.city}:${W}:${v.signs.map((s) => s.kind).join()}`;
  if (key === layoutKey) return houses;
  layoutKey = key;
  houses = [];
  const r = rnd(h32(v.city));
  let x = -Math.floor(r() * 10);
  let i = 0;
  while (x < W) {
    const cols = 3 + Math.floor(r() * 4);
    const w = cols * 8 + 6;
    const rows = 3 + Math.floor(r() * 4);
    houses.push({ x, w, top: GROUND - 18 - rows * 10 - 4, wall: WALLS[Math.floor(r() * WALLS.length)]!, cols, rows, shop: Math.floor(r() * 4), roof: Math.floor(r() * 5), neon: NEON[Math.floor(r() * NEON.length)]!, sign: v.signs[i]?.kind ?? null, seed: Math.floor(r() * 1e9) });
    x += w + (r() < 0.2 ? 9 : 1);
    i += 1;
  }
  return houses;
}

/** Una figurina di 7×16: cammina, o sta ferma. */
export function figure(p: (x: number, y: number, w: number, h: number, c: string) => void, x: number, y: number, row: Pick<StreetRow, "face"> | null, step: number, dir: number, wet: boolean, tone = 0) {
  const l = row ? lookOf(row.face) : null;
  const skin = l?.skin[0] ?? ["#5a5470", "#4a4a60"][tone % 2]!;
  const hair = l?.hair[0] ?? "#24243a";
  const c0 = l?.cloth[0] ?? ["#262a44", "#2e2640", "#22303c"][tone % 3]!;
  const c1 = l?.cloth[1] ?? "#363c5c";
  const legs = l ? "#1a1e30" : "#181a2a";
  const o = dir > 0 ? 0 : 1;
  p(x, y + 15, 7, 1, "rgba(0,0,0,.4)");
  // gambe
  const k = step % 4;
  if (step < 0) p(x + 2, y + 11, 1, 5, legs), p(x + 4, y + 11, 1, 5, legs);
  else if (k === 0) p(x + 1, y + 11, 1, 4, legs), p(x + 5, y + 11, 1, 4, legs), p(x + 2, y + 11, 3, 1, legs);
  else if (k === 2) p(x + 2, y + 11, 1, 5, legs), p(x + 5, y + 12, 1, 2, legs), p(x + 3, y + 11, 2, 1, legs);
  else p(x + 2, y + 11, 1, 5, legs), p(x + 4, y + 11, 1, 5, legs);
  // busto
  p(x + 1, y + 5, 5, 6, c0);
  p(x + 1 + o * 4, y + 5, 1, 6, c1);
  p(x + (k === 1 ? 0 : 1), y + 6, 1, 4, c1);
  p(x + (k === 3 ? 6 : 5), y + 6, 1, 4, c0);
  // testa
  p(x + 2, y + 1, 3, 4, skin);
  p(x + 2, y, 3, 2, hair);
  p(x + (dir > 0 ? 1 : 5), y + 1, 1, 3, hair);
  if (row?.face.sex === "f" && l!.style !== 1) p(x + (dir > 0 ? 1 : 5), y + 1, 1, 5, hair);
  if (row) p(x + (dir > 0 ? 4 : 2), y + 2, 1, 1, "#05060b");
  if (l?.extra === 3) p(x + 1, y, 5, 1, l.cloth[1]!);
  if (l?.extra === 4) p(x + 3, y + 2, 1, 2, "#ff2bd6");
  if (wet) {
    const u = row ? NEON[row.face.seed % NEON.length]! : "#3a3f5e";
    p(x - 1, y - 3, 9, 1, u);
    p(x, y - 4, 7, 1, u);
    p(x + 2, y - 5, 3, 1, u);
    p(x + 3, y - 2, 1, 8, "#7487b3");
  }
}

/** Disegna la scena e torna dove sta ognuno, per poterlo toccare. */
export function drawStreet(g: G, W: number, v: StreetView, t: number, pickId: string | null): Hit[] {
  const p = (x: number, y: number, w: number, h: number, c: string) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), w, h));
  const sky = skyOf(v.hour, v.weather);
  const night = sky.night;
  const hits: Hit[] = [];
  const wet = v.weather === "pioggia" || v.weather === "temporale";
  // cielo a fasce, con un retino fra una e l'altra
  const bh = 20;
  for (let i = 0; i < 4; i += 1) {
    p(0, i * bh, W, bh, sky.bands[i]!);
    if (i) for (let x = i % 2; x < W; x += 2) p(x, i * bh - 1, 1, 1, sky.bands[i]!), p(x + 1, i * bh + 1, 1, 1, sky.bands[i - 1]!);
  }
  p(0, 80, W, 20, sky.bands[3]!);
  const r = rnd(h32(v.city) ^ 77);
  const clear = v.weather === "sereno" || v.weather === "vento" || v.weather === "afa";
  if (night > 0.7 && clear) for (let i = 0; i < W / 6; i += 1) {
    const x = Math.floor(r() * W);
    const y = Math.floor(r() * 44);
    if (Math.sin(t / 700 + i * 2.3) > -0.6) p(x, y, 1, 1, i % 5 ? "#8a98d0" : "#eef4ff");
  }
  // sole o luna, all'altezza dell'ora
  if (clear) {
    const day = v.hour >= 6 && v.hour < 19;
    const q = day ? (v.hour - 6) / 13 : ((v.hour + 24 - 19) % 24) / 11;
    const x = Math.round(14 + q * (W - 32));
    const y = Math.round(36 - Math.sin(q * Math.PI) * 28);
    const c = day ? (q < 0.12 || q > 0.88 ? "#ff9a5c" : "#ffe9a8") : "#dfe6ff";
    p(x + 1, y, 6, 8, c);
    p(x, y + 1, 8, 6, c);
    if (!day) p(x + 4, y + 1, 3, 5, sky.bands[1]!), p(x + 2, y + 3, 1, 1, "#aab4dc");
  } else {
    // nuvole che scorrono
    for (let i = 0; i < 5; i += 1) {
      const x = ((r() * W + t / 160 + i * 60) % (W + 60)) - 50;
      const y = 4 + Math.floor(r() * 22);
      const c = night > 0.7 ? "#1c2138" : night > 0.3 ? "#4a4660" : "#8a94ac";
      p(x, y + 3, 44, 4, c), p(x + 6, y, 18, 4, c), p(x + 22, y + 1, 14, 3, c), p(x + 4, y + 7, 34, 1, sky.bands[1]!);
    }
  }
  // città lontana: due file di sagome, con le lucine
  for (const [lay, base, c] of [[0, 50, sky.far], [1, 60, sky.mid]] as const) {
    const q = rnd(h32(v.city) + lay * 31);
    for (let x = -4; x < W; ) {
      const w = 7 + Math.floor(q() * 14);
      const h = 8 + Math.floor(q() * (lay ? 20 : 30));
      p(x, base - h, w, GROUND - base + h, c);
      if (q() < 0.25) p(x + (w >> 1), base - h - 5, 1, 5, c), night > 0.4 && Math.sin(t / 500 + x) > 0 && p(x + (w >> 1), base - h - 5, 1, 1, "#ff3355");
      if (night > 0.3) for (let yy = base - h + 2; yy < base + 14; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (q() < 0.2) p(xx, yy, 1, 1, lay ? "#6a5a3a" : "#4a4668");
      x += w + 1;
    }
  }
  // le case: finestre accese per chi è sveglio, buie per chi dorme
  const hs = layout(v, W);
  const slots: { x: number; y: number }[] = [];
  const doors: number[] = [];
  const lit = v.all ? (v.all - v.asleep) / v.all : 0.4;
  for (const b of hs) {
    const [w0, w1, w2] = b.wall as [string, string, string];
    const q = rnd(b.seed);
    p(b.x, b.top, b.w, GROUND - b.top, w0);
    p(b.x, b.top, 1, GROUND - b.top, w1);
    p(b.x + b.w - 2, b.top, 2, GROUND - b.top, w2);
    p(b.x - 1, b.top - 1, b.w + 2, 2, w1);
    p(b.x - 1, b.top + 1, b.w + 2, 1, w2);
    // mattoni qua e là
    for (let i = 0; i < b.w * 0.8; i += 1) p(b.x + 1 + Math.floor(q() * (b.w - 4)), b.top + 3 + Math.floor(q() * (GROUND - b.top - 22)), 2, 1, q() < 0.5 ? w1 : w2);
    // sul tetto: cisterna, antenna, parabola, comignolo, insegna
    if (b.roof === 0) p(b.x + 5, b.top - 9, 9, 6, "#4a3a34"), p(b.x + 5, b.top - 9, 9, 1, "#6a5448"), p(b.x + 6, b.top - 3, 1, 3, w2), p(b.x + 12, b.top - 3, 1, 3, w2), p(b.x + 7, b.top - 11, 5, 2, "#36281f");
    if (b.roof === 1) p(b.x + 8, b.top - 14, 1, 14, "#7487b3"), p(b.x + 5, b.top - 12, 7, 1, "#7487b3"), p(b.x + 6, b.top - 9, 5, 1, "#7487b3"), Math.sin(t / 420 + b.x) > 0.2 && p(b.x + 8, b.top - 15, 1, 1, "#ff3355");
    if (b.roof === 2) p(b.x + b.w - 13, b.top - 7, 6, 4, "#aab4dc"), p(b.x + b.w - 14, b.top - 6, 1, 3, "#dfe6ff"), p(b.x + b.w - 10, b.top - 3, 1, 3, "#7487b3");
    if (b.roof === 3) {
      p(b.x + 4, b.top - 6, 5, 6, w1), p(b.x + 3, b.top - 7, 7, 1, w2);
      for (let i = 0; i < 3; i += 1) { const z = (t / 90 + i * 9) % 26; p(b.x + 5 + Math.sin(z / 4 + i) * 2 + z / 5, b.top - 8 - z, 2, 1, `rgba(170,180,210,${(0.35 * (1 - z / 26)).toFixed(2)})`); }
    }
    for (let row = 0; row < b.rows; row += 1)
      for (let col = 0; col < b.cols; col += 1) {
        const x = b.x + 4 + col * 8;
        const y = b.top + 5 + row * 10;
        const z = q();
        const on = night > 0.3 ? z < 0.12 + lit * 0.55 : z < 0.12;
        const flick = z < 0.05 ? Math.sin(t / 130 + x * 7) * 0.5 + Math.sin(t / 47 + y) * 0.5 > 0 : true;
        p(x - 1, y - 1, 7, 8, w2);
        if (on) {
          const c = z < 0.05 ? (flick ? "#6ab4ff" : "#3a72c8") : z < 0.2 ? "#ffd88a" : z < 0.4 ? "#ffb85c" : "#e89a4a"; // il primo caso è un televisore acceso
          p(x, y, 5, 6, c);
          p(x, y, 5, 1, "#fff0c8");
          p(x + 2, y, 1, 6, w2);
          if (z > 0.3 && z < 0.36) p(x, y + 3, 2, 3, "#3a2218"); // una pianta
        } else {
          p(x, y, 5, 6, night > 0.3 ? "#0c1020" : "#3e5a80");
          p(x + 1, y + 1, 1, 3, night > 0.3 ? "#1a2240" : "#7ca4cc");
          p(x + 2, y, 1, 6, w2);
        }
        p(x - 1, y + 7, 7, 1, w1);
        if (z > 0.86) p(x, y + 5, 5, 1, "#2c5a34"), p(x + 1, y + 4, 1, 1, "#ff5c7a"), p(x + 3, y + 4, 1, 1, "#ffd76a");
        if (x > 2 && x < W - 8) slots.push({ x, y });
      }
    // piano terra: vetrina, portone, serranda o arcate
    const gy = GROUND - 15;
    p(b.x, gy - 2, b.w, 2, w2);
    const open = v.hour >= 8 && v.hour < 23;
    if (b.shop < 2) {
      p(b.x + 3, gy, b.w - 16, 13, "#0a0d18");
      if (open) {
        p(b.x + 4, gy + 1, b.w - 18, 11, b.shop ? "#c88a3c" : "#2c6a8c");
        p(b.x + 4, gy + 1, b.w - 18, 2, b.shop ? "#ffd88a" : "#7ce4ff");
        for (let i = 0; i < (b.w - 22) / 5; i += 1) p(b.x + 6 + i * 5, gy + 7 - (i % 3), 3, 5 + (i % 3), ["#4a2a1c", "#1c3a4c", "#5a2440"][i % 3]!);
      } else for (let i = 0; i < 12; i += 2) p(b.x + 4, gy + 1 + i, b.w - 18, 1, "#2a3048");
      // tenda a righe
      for (let i = 0; i < b.w - 14; i += 4) p(b.x + 2 + i, gy - 2, 2, 4, b.neon), p(b.x + 4 + i, gy - 2, 2, 4, "#d6e4ff");
    } else if (b.shop === 2) for (let i = 0; i < 2; i += 1) p(b.x + 4 + i * 9, gy + 1, 6, 9, "#0a0d18"), p(b.x + 5 + i * 9, gy + 2, 4, 6, night > 0.3 && i ? "#ffb85c" : "#141d38");
    else for (let i = 0; i < b.w - 14; i += 3) p(b.x + 3 + i, gy + 2, 2, 11, i % 2 ? w1 : w2);
    p(b.x + b.w - 11, gy + 1, 7, 14, "#12101c");
    p(b.x + b.w - 10, gy + 2, 5, 13, "#4a2c24");
    p(b.x + b.w - 7, gy + 8, 1, 1, "#ffd76a");
    p(b.x + b.w - 11, gy, 7, 1, night > 0.3 ? "#ffd88a" : w1);
    doors.push(b.x + b.w - 11);
    // l'insegna: il tipo di sistema che conosci in città, al neon
    if (b.sign) {
      const c = SIGN_COL[b.sign] ?? b.neon;
      const on = night < 0.3 || Math.sin(t / 900 + b.seed) > -0.93;
      const sx = b.x + 3;
      const sy = gy - 13;
      p(sx - 1, sy - 1, 11, 11, "#05060b");
      if (on && night > 0.3) p(sx - 2, sy - 2, 13, 13, `${c}22`);
      (GLYPH[b.sign] ?? GLYPH.uff!).forEach((l, yy) => [...l].forEach((ch, xx) => ch === "1" && p(sx + 1 + xx, sy + 1 + yy, 1, 1, on ? c : "#2a3048")));
    }
  }
  // fili fra i palazzi
  for (let x = 0; x < W; x += 1) {
    const u = (x % 90) / 90;
    p(x, 30 + Math.round(Math.sin(u * Math.PI) * 5), 1, 1, "#0a0d18");
  }
  // marciapiede e strada, lucida se piove
  p(0, GROUND, W, 3, "#4a5068");
  p(0, GROUND, W, 1, "#6a7290");
  for (let x = 0; x < W; x += 12) p(x, GROUND + 1, 1, 2, "#363c52");
  p(0, GROUND + 3, W, 1, "#1a1e30");
  p(0, GROUND + 4, W, STREET_H - GROUND - 4, wet ? "#141830" : "#1c1f2e");
  for (let x = -((t / 1e9) % 1); x < W; x += 22) p(x + 4, GROUND + 12, 10, 1, "#7a7a5c");
  if (night > 0.3) for (const b of hs) if (b.sign || b.shop < 2) {
    const c = b.sign ? (SIGN_COL[b.sign] ?? b.neon) : "#ffb85c";
    for (let i = 0; i < (wet ? 12 : 5); i += 1) p(b.x + 4 + ((i * 5 + Math.floor(t / 300)) % 9), GROUND + 5 + i, 4 - (i % 3), 1, `${c}${wet ? "44" : "1c"}`);
  }
  // lampioni
  for (let x = 24; x < W; x += 78) {
    p(x, GROUND - 32, 1, 33, "#2a3048");
    p(x, GROUND - 32, 7, 1, "#2a3048");
    p(x + 5, GROUND - 31, 4, 2, night > 0.3 ? "#fff0c8" : "#4a5068");
    if (night > 0.3) for (let i = 0; i < 29; i += 2) p(x + 7 - Math.floor(i / 3.4) - 1, GROUND - 29 + i, Math.floor(i / 1.7) + 2, 1, `rgba(255,216,138,${(0.12 - i * 0.0036).toFixed(3)})`);
  }
  // la gente: chi è in casa sta alla finestra, chi lavora in vetrina, chi è fuori cammina
  const out = v.people.filter((x) => !/casa|dorme|linea|scrive|disegna|compone|guarda la tele|legge|cucina|cura le|litiga|tavola|colazione|scarica|saldatore|onde corte|scacchi|telefono/.test(x.act));
  const inside = v.people.filter((x) => !out.includes(x));
  inside.forEach((x, i) => {
    const s = slots[(h32(x.id) + i * 7) % Math.max(1, slots.length)];
    if (!s) return;
    const l = lookOf(x.face);
    p(s.x, s.y, 5, 6, ACT_BLUE.test(x.act) ? (Math.sin(t / 200 + i) > -0.3 ? "#7ce4ff" : "#4ab4d8") : "#ffe0a0");
    const bob = Math.sin(t / 900 + i * 2) > 0.6 ? 1 : 0;
    p(s.x + 1, s.y + 1 + bob, 3, 3, l.skin[1]!);
    p(s.x + 1, s.y + bob, 3, 2, l.hair[0]!);
    p(s.x, s.y + 4 + bob, 5, 2 - bob, l.cloth[0]!);
    if (x.id === pickId) p(s.x - 2, s.y - 2, 9, 1, "#ffb000"), p(s.x - 2, s.y + 7, 9, 1, "#ffb000"), p(s.x - 2, s.y - 2, 1, 10, "#ffb000"), p(s.x + 6, s.y - 2, 1, 10, "#ffb000");
    hits.push({ id: x.id, x: s.x - 3, y: s.y - 3, w: 11, h: 13 });
  });
  // passanti senza nome: di giorno tanti, di notte pochi
  const n = Math.round((W / 40) * (v.hour > 7 && v.hour < 22 ? 1.5 : 0.5) * (wet || v.weather === "neve" ? 0.6 : 1));
  for (let i = 0; i < n; i += 1) {
    const z = h32(`${v.city}${i}`);
    const dir = z % 2 ? 1 : -1;
    const sp = 5 + (z % 7);
    const x = ((((z % 997) + (dir * t * sp) / 1000) % (W + 30)) + W + 30) % (W + 30) - 15;
    figure(p, x, GROUND - 14, null, Math.floor(t / 170 + i), dir, wet, z % 6);
  }
  out.forEach((x, i) => {
    const z = h32(x.id);
    const still = !/strada|giro|corre|cane|spesa|viaggio/.test(x.act);
    const dir = z % 2 ? 1 : -1;
    let px: number;
    if (still) px = 10 + ((z % 1000) / 1000) * (W - 30);
    else px = ((((z % 997) + (dir * t * (/corre/.test(x.act) ? 22 : 8)) / 1000) % (W + 20)) + W + 20) % (W + 20) - 10;
    const y = GROUND - 13 + (i % 2);
    figure(p, px, y, x, still ? -1 : Math.floor(t / (/corre/.test(x.act) ? 90 : 150) + i), dir, wet);
    if (/cane/.test(x.act)) p(px + dir * 9, y + 11, 5, 3, "#a0683c"), p(px + dir * 9 + (dir > 0 ? 4 : -1), y + 9, 2, 3, "#c08a58"), p(px + dir * 9, y + 14, 1, 2, "#6e4526"), p(px + dir * 9 + 4, y + 14, 1, 2, "#6e4526");
    // un segno sopra la testa di chi conosci, e di chi hai scelto
    if (x.id === pickId) p(px + 2, y - 8 - (Math.sin(t / 200) > 0 ? 1 : 0), 3, 2, "#ffb000"), p(px + 3, y - 6 - (Math.sin(t / 200) > 0 ? 1 : 0), 1, 1, "#ffb000");
    else if (x.story) p(px + 3, y - 8, 1, 3, "#ff2bd6"), p(px + 3, y - 4, 1, 1, "#ff2bd6");
    else if (x.trust > 0) p(px + 3, y - 5, 1, 1, "#39ff88");
    hits.push({ id: x.id, x: px - 4, y: y - 6, w: 15, h: 24 });
  });
  // ogni tanto passa un taxi, o un furgone
  const c = (t / 1000 + (h32(v.city) % 30)) % 24;
  if (c < 9) {
    const x = Math.round((c / 9) * (W + 70) - 35);
    const y = GROUND + 5;
    const taxi = h32(`${v.city}${Math.floor(t / 24000)}`) % 2;
    const body = taxi ? "#ffb000" : "#4a6a9c";
    p(x, y + 3, 26, 6, body);
    p(x + 5, y, 14, 4, body);
    p(x + 6, y + 1, 5, 3, "#7ce4ff");
    p(x + 12, y + 1, 6, 3, "#4ab4d8");
    if (taxi) p(x + 10, y - 2, 5, 2, "#fff0c8");
    p(x, y + 6, 26, 1, "#0a0d18");
    for (const w of [4, 18]) p(x + w, y + 7, 5, 4, "#05060b"), p(x + w + 1, y + 8, 2, 2, "#7487b3");
    p(x + 25, y + 4, 1, 2, "#fff0c8");
    p(x, y + 4, 1, 2, "#ff3355");
    if (night > 0.3) for (let i = 0; i < 16; i += 1) p(x + 26 + i, y + 4 - (i >> 3), 1, 3 + (i >> 2), `rgba(255,240,200,${(0.3 - i * 0.017).toFixed(3)})`);
  }
  // il tempo davanti a tutto
  if (wet) for (let i = 0; i < W / 3; i += 1) {
    const z = h32(`p${i}`);
    const y = ((z % 200) + t / 5) % (STREET_H + 10);
    p(((z >> 8) % (W + 20)) - y / 5, y, 1, 4, i % 3 ? "rgba(140,170,230,.35)" : "rgba(190,215,255,.5)");
  }
  if (v.weather === "temporale" && (t % 9000 < 90 || (t % 9000 > 160 && t % 9000 < 220))) p(0, 0, W, STREET_H, "rgba(214,228,255,.28)");
  if (v.weather === "neve") {
    p(0, GROUND, W, 1, "#eef4ff");
    for (const b of hs) p(b.x - 1, b.top - 2, b.w + 2, 1, "#eef4ff");
    for (let i = 0; i < W / 3; i += 1) {
      const z = h32(`n${i}`);
      const y = ((z % 200) + t / 45) % STREET_H;
      p(((z >> 8) % W) + Math.sin(t / 700 + i) * 3, y, i % 4 ? 1 : 2, 1, "#eef4ff");
    }
  }
  if (v.weather === "nebbia") for (let i = 0; i < 9; i += 1) p(0, 46 + i * 7, W, 7, `rgba(150,165,195,${(0.05 + i * 0.03 + Math.sin(t / 1500 + i) * 0.02).toFixed(3)})`);
  if (v.weather === "vento") for (let i = 0; i < 5; i += 1) { const x = ((h32(`v${i}`) % W) + t / 9) % (W + 20); p(x, 40 + ((h32(`v${i}`) >> 6) % 50) + Math.sin(t / 150 + i) * 3, 2, 1, i % 2 ? "#b88a42" : "#8c5a2c"); }
  return hits;
}
const ACT_BLUE = /linea|scarica|scrive|scacchi|ANSI|tele/;
