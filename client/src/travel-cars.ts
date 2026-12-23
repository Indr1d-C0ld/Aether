// I mezzi visti in sezione: fuori la livrea, dentro i sedili, i tavolini, le lampade. Gli interni hanno tutti la stessa pianta
// (due locali ai lati, uno grande in mezzo) e materiali diversi; quello che cambia davvero è il guscio: carrozza, scafo, fusoliera.
import type { Style } from "../../shared/travel.ts";
import { EMPTY, type Pose } from "./figure.ts";
import { person } from "./folk-art.ts";
import { Pix, grain, hash, mix, tone, type C, type Sky } from "./pix.ts";
import { RAIL, TH, TW, signOf } from "./travel-land.ts";
import { write, wordW } from "./towns-art.ts";

export type Seat = { x: number; y: number; dir: 1 | -1; car: 0 | 1 | 2; z: number; pose?: Pose; after?: (jolt: number) => void };
export type Rider = { sleep: boolean; talk: boolean; busy: boolean };
export type CarEnv = { now: number; S: number; speed: number; alt: number; jolt: number; sky: Sky; dark: boolean; next: string; weather: string };
type Live = (e: CarEnv) => void;
export type Car = { seats: Seat[]; mine: number; stand: { x: number; y: number }; walk: [number, number]; glass: { x: number; y: number; w: number; h: number }[]; back: Live[]; front: Live[]; inside: (x: number, y: number) => boolean };
export type CarSpec = { kind: "treno" | "nave" | "aereo"; style: Style; first: boolean; sky: Sky; weather: string; line: string; hour: number };

/** Il pavimento, il soffitto, dove comincia e dove finisce il locale grande. */
const FL = 214;
const CE = 170;
const A = 46;
const Z = 434;

type Look = {
  body: C; line: C; roof: C; wall: C; wains: C; trim: C; floor: C; seat: C; light: C; lk: number;
  chair: "poltrona" | "panca" | "moderna" | "vimini" | "aereo"; curtain: C | null; table: C | null; lamp: "paralume" | "neon" | "globo" | "ventola" | "gabbia"; win: [number, number, "quadra" | "tonda" | "ovale"]; bunks?: boolean; wood?: boolean;
};
const L: Record<Style, Look> = {
  epoca: { body: "#1f3a70", line: "#dcb45c", roof: "#b8bcc2", wall: "#a0683c", wains: "#6e4028", trim: "#e0b860", floor: "#7a2c38", seat: "#96263c", light: "#ffd49a", lk: 0.86, chair: "poltrona", curtain: "#a8324a", table: "#8a5030", lamp: "paralume", win: [34, 20, "quadra"], wood: true },
  notte: { body: "#2c2658", line: "#b8a0ec", roof: "#8a8ca0", wall: "#5c5a8c", wains: "#3c3a68", trim: "#a8a4d8", floor: "#3a3458", seat: "#4c62b0", light: "#c8c4ff", lk: 0.6, chair: "panca", curtain: "#6a5ab0", table: "#7a78a8", lamp: "globo", win: [26, 18, "quadra"], bunks: true },
  veloce: { body: "#eceff3", line: "#e03a4c", roof: "#c8ced6", wall: "#dfe4ea", wains: "#b8c2ce", trim: "#8a96a6", floor: "#4a5670", seat: "#2f4f8c", light: "#f4f4f0", lk: 0.56, chair: "moderna", curtain: null, table: "#a8b2c0", lamp: "neon", win: [58, 19, "quadra"] },
  acciaio: { body: "#b4bcc6", line: "#c8443c", roof: "#a0a8b2", wall: "#d8ccb0", wains: "#5a8a94", trim: "#c8ccd4", floor: "#6a5a50", seat: "#d0703c", light: "#fff0d0", lk: 0.86, chair: "moderna", curtain: "#5a8a94", table: "#b89868", lamp: "neon", win: [56, 23, "quadra"] },
  russo: { body: "#2f6244", line: "#e4bc44", roof: "#7a848a", wall: "#c89c68", wains: "#9a6a40", trim: "#e0c078", floor: "#a83c38", seat: "#3f6a8c", light: "#ffd8a0", lk: 0.82, chair: "panca", curtain: "#f0ece0", table: "#b07c4c", lamp: "globo", win: [30, 18, "quadra"], bunks: true, wood: true },
  coloniale: { body: "#6e3c2c", line: "#ecd8a4", roof: "#d8d0bc", wall: "#c08c54", wains: "#7c4e30", trim: "#ecd8a4", floor: "#8a5c3c", seat: "#e0c890", light: "#ffdca4", lk: 0.84, chair: "vimini", curtain: null, table: "#9a643c", lamp: "ventola", win: [36, 22, "quadra"], wood: true },
  traghetto: { body: "#f0f2f2", line: "#2c74b8", roof: "#d0d8dc", wall: "#e4ecec", wains: "#4a94b8", trim: "#a8b4bc", floor: "#4e7a70", seat: "#e8843c", light: "#f0f8ff", lk: 0.9, chair: "moderna", curtain: null, table: "#d8dce0", lamp: "neon", win: [44, 17, "quadra"] },
  liner: { body: "#20222e", line: "#f0ece0", roof: "#f0ece4", wall: "#ecd8b0", wains: "#7a3c2c", trim: "#e8c060", floor: "#a8683c", seat: "#2c7a78", light: "#ffe0a8", lk: 0.94, chair: "poltrona", curtain: "#c8963c", table: "#6a3424", lamp: "globo", win: [18, 18, "tonda"] },
  cargo: { body: "#9a3a34", line: "#e8e4dc", roof: "#c8ccc8", wall: "#b4c4b0", wains: "#6a8a78", trim: "#8a968c", floor: "#5a5e60", seat: "#4a5a7c", light: "#fff0c4", lk: 0.78, chair: "panca", curtain: null, table: "#a88c68", lamp: "gabbia", win: [14, 14, "tonda"] },
  battello: { body: "#f0e8d4", line: "#3c7a54", roof: "#c85a44", wall: "#f0e4c4", wains: "#4a8a64", trim: "#ffffff", floor: "#a8784c", seat: "#d8b880", light: "#ffd8a0", lk: 0.84, chair: "vimini", curtain: null, table: "#b88454", lamp: "ventola", win: [36, 22, "quadra"], wood: true },
  jet: { body: "#d2d9e1", line: "#2c62b8", roof: "#eef1f4", wall: "#c8d0da", wains: "#94a2b4", trim: "#8a96a6", floor: "#34415e", seat: "#2f55a0", light: "#fff4e0", lk: 0.52, chair: "aereo", curtain: null, table: null, lamp: "neon", win: [9, 12, "ovale"] },
  elica: { body: "#c8ccc0", line: "#d8803c", roof: "#c8ccc0", wall: "#8c9a84", wains: "#6a7864", trim: "#b4bca4", floor: "#5a5448", seat: "#9a5a34", light: "#ffe8b8", lk: 0.78, chair: "aereo", curtain: null, table: null, lamp: "gabbia", win: [13, 12, "ovale"] },
};

export function buildCar(s: Pix, o: CarSpec): Car {
  const k = L[o.style];
  const { sky } = o;
  const night = sky.night;
  const seats: Seat[] = [];
  const glass: Car["glass"] = [];
  const back: Live[] = [];
  const front: Live[] = [];
  const seed = hash(`${o.line}:${o.style}`) % 997;
  const plane = o.kind === "aereo";
  const hole = (x: number, y: number, w: number, h: number) => { for (let j = Math.max(0, y); j < Math.min(TH, y + h); j += 1) for (let i = Math.max(0, x); i < Math.min(TW, x + w); i += 1) s.a[j * TW + i] = EMPTY; };
  s.ambient(sky.light, sky.lightK);

  // ---------------------------------------------------------------- il guscio
  if (o.kind === "treno") trainShell(s, o, k, back, front);
  else if (o.kind === "nave") shipShell(s, o, k, seed, back, front);
  else planeShell(s, o, k, back, front);

  // ---------------------------------------------------------------- dentro
  const outside = [s.lr.slice(), s.lg.slice(), s.lb.slice()]; // le lampade di dentro non illuminano il tetto
  const rooms: [number, number][] = [[0, 34], [A, Z], [446, TW]];
  // la luce del giorno entra dai vetri, quella di dentro la fanno le lampade
  const dim = 0.34 + (1 - night) * 0.34;
  for (const [x0, x1] of rooms)
    for (let y = CE; y <= FL + 1; y += 1) for (let x = x0; x < x1; x += 1) { const i = y * TW + x; (s.lr[i]! *= dim), (s.lg[i]! *= dim), (s.lb[i]! *= dim); }
  for (const [x0, x1] of rooms) {
    const w = x1 - x0;
    s.p(x0, CE, w, FL - CE + 1, k.wall);
    if (k.wood) for (let i = 0; i < w; i += 1) { const u = (x0 + i) % 8; for (let y = CE; y <= FL; y += 1) { const z = grain(Math.floor((x0 + i) / 8), 3, seed); s.dot(x0 + i, y, tone(k.wall, u === 0 ? -0.22 : u === 1 ? 0.14 : (z - 0.5) * 0.16 + (grain(x0 + i, y >> 2, 6) < 0.16 ? -0.1 : 0))); } }
    else for (let i = 0; i < w; i += 1) if ((x0 + i) % 43 === 0) s.p(x0 + i, CE, 1, FL - CE, tone(k.wall, -0.12));
    // il soffitto, lo zoccolo, il pavimento
    s.p(x0, CE, w, 3, tone(k.wall, 0.26)), s.p(x0, CE + 3, w, 1, tone(k.wall, -0.3));
    s.p(x0, 198, w, 16, k.wains), s.p(x0, 197, w, 1, k.trim), s.p(x0, 198, w, 1, tone(k.wains, -0.3));
    for (let i = 0; i < w - 6; i += 22) if (!plane) s.p(x0 + i + 3, 201, 16, 10, tone(k.wains, 0.1)), s.p(x0 + i + 3, 201, 16, 1, tone(k.wains, -0.24)), s.p(x0 + i + 3, 201, 1, 10, tone(k.wains, -0.24)), s.p(x0 + i + 4, 210, 15, 1, tone(k.wains, 0.26));
    s.p(x0, FL - 2, w, 3, k.floor), s.p(x0, FL - 2, w, 1, tone(k.floor, 0.18));
    for (let i = 0; i < w; i += 1) { const z = grain(x0 + i, 9, seed); s.dot(x0 + i, FL - 1, tone(k.floor, z < 0.2 ? -0.16 : z > 0.84 ? 0.16 : 0)); if (["epoca", "russo", "liner"].includes(o.style) && (x0 + i) % 6 < 2) s.dot(x0 + i, FL, k.trim); }
  }
  const seat = (x: number, dir: 1 | -1, car: 0 | 1 | 2) => { chair(s, x, dir, k, o.first); seats.push({ x, y: FL - 1, dir, car, z: 4 }); };
  const window = (cx: number, y = 176) => {
    const [w, h, shape] = k.win;
    const x = Math.round(cx - w / 2);
    if (shape === "quadra") {
      s.p(x - 2, y - 2, w + 4, h + 4, tone(k.trim, -0.1)), s.p(x - 2, y - 2, w + 4, 1, tone(k.trim, 0.3)), s.p(x - 1, y - 1, w + 2, h + 2, tone(k.wall, -0.5)), hole(x, y, w, h);
      s.p(x - 3, y + h + 2, w + 6, 1, tone(k.trim, 0.2));
      if (w > 40) s.p(x + (w >> 1), y, 1, h, tone(k.trim, -0.34));
      else if (o.style === "epoca" || o.style === "russo" || o.style === "coloniale") s.p(x, y + 5, w, 1, tone(k.trim, -0.24));
    } else {
      const [rx, ry] = [w / 2, h / 2];
      const [mx, my] = [cx, y + ry];
      const oval = (a: number, b: number, c: C | null) => { for (let j = -Math.ceil(b); j <= b; j += 1) for (let i = -Math.ceil(a); i <= a; i += 1) if ((Math.abs(i / a)) ** 2.4 + (Math.abs(j / b)) ** 2.4 <= 1) c === null ? hole(Math.round(mx + i), Math.round(my + j), 1, 1) : s.dot(mx + i, my + j, c); };
      oval(rx + 3, ry + 3, tone(k.trim, 0.1)), oval(rx + 2, ry + 2, tone(k.trim, -0.24)), oval(rx, ry, null);
      if (shape === "tonda") for (let a = 0; a < 8; a += 1) s.dot(mx + Math.cos(a * 0.785) * (rx + 2.4), my + Math.sin(a * 0.785) * (ry + 2.4), tone(k.trim, 0.5));
      if (plane && grain(cx, 2, seed) < 0.3) s.p(mx - rx + 1, my - ry, w - 2, Math.round(h * 0.45), "#d4d8dc"), s.p(mx - rx + 1, my - ry + Math.round(h * 0.45), w - 2, 1, "#a8b0b8"); // la tendina
    }
    glass.push({ x, y, w, h });
    if (night < 0.6) s.lamp(cx, y + h + 6, w * 0.9 + 8, sky.light, 0.42, 0.9);
    if (k.curtain) {
      const c = k.curtain;
      s.p(x - 5, y - 4, w + 10, 2, k.trim);
      for (const q of [0, 1]) for (let i = 0; i < 7; i += 1) { const X = q ? x + w + 3 - i : x - 4 + i; const len = h + 3 - (i > 4 ? (i - 4) * 5 : 0); s.p(X, y - 2, 1, len, tone(c, i % 3 === 0 ? 0.14 : i % 3 === 1 ? 0 : -0.22)); }
      for (let i = 0; i < w + 8; i += 1) s.p(x - 4 + i, y - 2, 1, 3 + (Math.sin(i / 2.6) > 0 ? 1 : 0), tone(c, i % 4 === 0 ? 0.16 : -0.08));
      s.p(x - 4, y + 12, 4, 1, k.trim), s.p(x + w, y + 12, 4, 1, k.trim);
    }
  };
  const table = (x: number, i: number) => {
    if (!k.table) return;
    s.depth = 6;
    const c = k.table;
    s.p(x - 9, FL - 13, 18, 2, c), s.p(x - 9, FL - 13, 18, 1, tone(c, 0.28)), s.p(x - 1, FL - 11, 2, 9, tone(c, -0.3)), s.p(x - 4, FL - 3, 8, 1, tone(c, -0.4));
    if (["epoca", "liner", "russo"].includes(o.style) || o.first) { s.p(x - 10, FL - 13, 20, 1, "#f4f0e8"); for (let q = 0; q < 20; q += 1) s.p(x - 10 + q, FL - 12, 1, 2 + (q % 5 < 2 ? 1 : 0), q % 4 === 0 ? "#c8c4c0" : "#eeeae2"); }
    s.depth = 5;
    const y = FL - 14;
    if (k.lamp === "paralume" || (o.first && k.lamp !== "neon")) s.p(x, y - 6, 1, 6, k.trim), s.p(x - 1, y, 3, 1, k.trim), s.g(x - 3, y - 10, 7, 4, "#ffcf8a", 235), s.g(x - 2, y - 11, 5, 1, "#ffe8bc"), s.g(x - 3, y - 7, 7, 1, "#e8944c", 220), s.lamp(x, y - 5, 30, "#ffbe74", 0.62);
    const z = (i * 7 + seed) % 8;
    if (z === 0) s.p(x + 3, y - 2, 6, 1, "#c84c4c"), s.p(x + 3, y - 1, 6, 1, "#f0ece0"), s.p(x + 4, y - 3, 5, 1, "#3c6a9c");
    if (z === 1) s.p(x - 8, y - 3, 3, 4, "#e8ecf0"), s.dot(x - 5, y - 2, "#e8ecf0"), s.p(x - 8, y - 3, 3, 1, "#6a4030"), s.p(x + 4, y - 3, 3, 4, "#e8ecf0"), s.p(x + 4, y - 3, 3, 1, "#6a4030");
    if (z === 2) s.p(x + 3, y - 1, 6, 1, "#b8c0c8"), s.p(x + 8, y - 6, 1, 5, "#8a929c"), s.g(x + 4, y - 5, 4, 4, "#7ad8f0", 200);
    if (z === 3) for (let q = 0; q < 6; q += 1) s.dot(x - 8 + q, y - (q % 2), q % 2 ? "#f4f0e4" : "#2c2830"), s.dot(x - 8 + q, y - 1 - (q % 3), q < 3 ? "#f4f0e4" : "#2c2830");
    if (z === 4) s.p(x - 7, y - 4, 2, 5, "#4a7a9c"), s.dot(x - 7, y - 6, "#e85a6c"), s.dot(x - 6, y - 7, "#f0c84a"), s.dot(x - 8, y - 5, "#5a9a4c"), s.dot(x - 5, y - 6, "#f4f0ec");
    if (z === 5) s.p(x - 8, y - 7, 2, 8, "#2f6a44"), s.dot(x - 7, y - 8, "#c8a040"), s.p(x + 4, y - 3, 2, 2, "#c83c4c"), s.dot(x + 4, y, "#d8e4ec");
    if (z === 6) s.p(x - 8, y - 1, 7, 2, "#e8e4d8"), s.p(x - 7, y - 1, 5, 1, "#7a7a80");
    if (z === 7) s.p(x + 3, y - 1, 5, 2, "#d89a4c"), s.p(x + 4, y - 2, 3, 1, "#f0c070"), s.p(x - 7, y - 3, 3, 4, "#c8a060"), s.p(x - 7, y - 3, 3, 1, "#a8502c");
    if (o.style === "russo") s.p(x + 5, y - 5, 3, 6, "#c0c8d0"), s.p(x + 5, y - 6, 3, 2, "#b8642c");
    s.depth = 0;
  };
  const light = (x: number, r: number) => {
    const lk = k.lk * (1 + night * 0.3);
    s.lamp(x, CE + 12, r, k.light, lk, 0.9), s.lamp(x, FL - 6, r * 0.95, k.light, lk * 0.62, 0.7);
    if (k.lamp === "neon") s.g(x - 14, CE + 1, 28, 2, "#ffffff"), s.g(x - 14, CE + 3, 28, 1, k.light);
    else if (k.lamp === "globo") s.p(x, CE, 1, 3, k.trim), s.g(x - 2, CE + 3, 5, 3, "#fff4d8"), s.g(x - 1, CE + 6, 3, 1, k.light), o.style === "liner" && (s.p(x - 6, CE + 3, 13, 1, k.trim), [-6, 6].forEach((d) => s.g(x + d - 1, CE + 1, 3, 2, "#fff4d8")));
    else if (k.lamp === "gabbia") s.p(x - 3, CE, 7, 2, "#4a4e54"), s.g(x - 2, CE + 2, 5, 3, "#fff0b8"), s.p(x, CE + 2, 1, 4, "#6a6e74");
    else if (k.lamp === "paralume") s.p(x - 5, CE + 1, 11, 1, k.trim), s.g(x - 3, CE + 2, 7, 2, "#ffe4b0");
    else {
      s.p(x, CE, 1, 5, k.trim), s.g(x - 1, CE + 6, 3, 2, "#ffe8b8");
      back.push((e) => { const w = Math.abs(Math.cos(e.now / 130)) * 12 + 1; s.p(x - w, CE + 5 + e.jolt, w * 2 + 1, 1, "#5a3a28"), s.p(x - 1, CE + 4 + e.jolt, 3, 2, "#e0c078"); });
    }
  };
  const bags = (x: number, w: number) => {
    // la rete dei bagagli sopra i finestrini
    if (plane) return;
    s.p(x, CE + 5, w, 1, k.trim);
    for (let i = 0; i < w - 5; ) { const z = grain(x + i, 5, seed); const bw = 5 + Math.floor(z * 7); if (z < 0.72 && i + bw < w) { const c = ["#8a4a34", "#3c5a7c", "#4a6a4c", "#a87c44", "#6a4a6c", "#2c2c3a"][Math.floor(z * 60) % 6]!; const h = 3 + (Math.floor(z * 90) % 2); s.p(x + i, CE + 5 - h + 1, bw, h, c), s.p(x + i, CE + 5 - h + 1, bw, 1, tone(c, 0.22)); } i += bw + 2; }
  };

  if (plane) {
    const pitch = 37;
    const n = 10;
    for (let x = A + 12; x < Z - 4; x += o.style === "jet" ? 18.5 : 37) window(Math.round(x + 4), 181);
    // le cappelliere e le file
    if (o.style === "jet") for (let i = 0; i < 9; i += 1) { const x = A + 4 + i * 42; s.box(x, CE + 1, 41, 9, "#dfe5ec", 0.2), s.p(x + 1, CE + 9, 39, 1, "#8a96a6"), s.p(x + 1, CE + 10, 39, 1, "#6e7a8c"), s.p(x + 17, CE + 7, 7, 1, "#8a94a0"), i === 5 && (s.p(x + 12, CE + 2, 22, 8, "#4a5260"), s.p(x + 14, CE + 5, 9, 5, "#a84a3c"), s.p(x + 25, CE + 6, 7, 4, "#3c6a8c")); }
    else for (let x = A + 22; x < Z; x += 37) s.p(x, CE, 3, FL - CE, tone(k.trim, 0.1)), s.p(x + 2, CE, 1, FL - CE, tone(k.trim, -0.34)), [176, 190, 204].forEach((y) => s.dot(x + 1, y, "#dce0d0"));
    for (let i = 0; i < n; i += 1) seat(A + 30 + i * pitch, 1, 1);
    for (const x of [100, 200, 300, 390]) light(x, 66);
    if (o.style === "elica") { s.depth = 6; for (let i = 0; i < 5; i += 1) for (let j = 0; j < 3 - (i % 2); j += 1) { const c = ["#a87c4c", "#8a6238", "#b88c5c"][(i + j) % 3]!; if (i < 2) s.box(A + 1 + i * 9, FL - 9 - j * 8, 9, 8, c, 0.2); } s.depth = 0; }
  } else {
    const M = [68, 154, 240, 326];
    for (const m of M) {
      window(m + 43);
      if (k.bunks) {
        for (const x of [m + 1, m + 61]) { s.p(x, 183, 24, 2, tone(k.seat, 0.12)), s.p(x, 185, 24, 1, tone(k.wall, -0.4)), s.p(x, 180, 24, 3, grain(x, 1, seed) < 0.6 ? "#e8e4dc" : tone(k.seat, 0.2)), s.p(x + (x === m + 1 ? 0 : 19), 178, 5, 3, "#f4f4f0"), s.p(x + 12, 170, 1, 13, k.trim); if (grain(x, 1, seed) < 0.6) s.p(x + 5, 179, 14, 2, ["#7a3c4c", "#3c6a5c", "#6a5a9c", "#a8783c"][Math.floor(grain(x, 2, seed) * 4)]!), s.p(x + 7, 178, 9, 1, tone("#7a6a7c", 0.1)); }
        s.lamp(m + 13, 190, 13, "#ffd8a0", 0.5), s.g(m + 3, 187, 2, 2, "#ffe0a8"), s.g(m + 81, 187, 2, 2, "#ffe0a8");
      } else bags(m + 2, 20), bags(m + 64, 20);
      seat(m + 12, 1, 1), seat(m + 74, -1, 1), table(m + 43, M.indexOf(m));
      light(m + 43, 62);
    }
    for (const m of [154, 240, 326]) { const c = k.bunks ? tone(k.wall, -0.12) : k.trim; if (k.bunks || o.first) s.p(m - 1, CE + 4, 2, FL - CE - 6, c), s.p(m - 1, CE + 4, 1, FL - CE - 6, tone(c, 0.24)); }
    // i vestiboli, con la porta
    for (const [x, d] of [[A, 1], [Z - 20, -1]] as const) {
      s.p(x, CE + 4, 20, FL - CE - 5, tone(k.wall, -0.12)), s.box(x + 5, CE + 9, 11, FL - CE - 11, tone(k.wains, 0.08), 0.24), s.g(x + 7, CE + 12, 7, 11, night > 0.4 ? "#3a4468" : "#9ac0d4", 120), s.p(x + (d > 0 ? 14 : 6), CE + 28, 1, 3, k.trim);
      s.p(x + (d > 0 ? 19 : 0), CE + 4, 1, FL - CE - 5, tone(k.wall, -0.4));
      light(x + 10, 26);
    }
    if (o.style === "russo") s.depth = 6, s.cyl(A + 3, FL - 24, 9, 16, "#d0a848", 0.4), s.p(A + 5, FL - 28, 5, 4, "#c09838"), s.p(A + 2, FL - 8, 11, 7, "#7a5034"), s.g(A + 6, FL - 10, 3, 1, "#ff8a3a"), s.p(A + 11, FL - 13, 3, 1, "#d0a848"), (s.depth = 0);
    if (o.style === "liner") { s.depth = 6; s.p(Z - 19, FL - 17, 17, 9, "#1c1a22"), s.p(Z - 19, FL - 18, 17, 1, "#4a4654"), s.p(Z - 21, FL - 11, 5, 2, "#f4f4ec"), s.p(Z - 18, FL - 8, 2, 7, "#1c1a22"), s.p(Z - 5, FL - 8, 2, 7, "#1c1a22"), s.line(Z - 18, FL - 19, Z - 5, FL - 29, "#2c2a36", 2); s.depth = 0; }
    if (o.style === "veloce" || o.style === "traghetto") for (const x of [111, 283]) { s.p(x - 26, CE + 1, 52, 7, "#0e1420"); back.push((e) => { const w = o.style === "veloce" ? `${signOf(e.next)}  ${Math.round(e.speed * 304)} KM/H` : signOf(e.next); const W = wordW(w) + 30; const X = x + 26 - Math.floor((e.now / 60) % (W + 52)); ticker(s, x - 25, CE + 2 + e.jolt, 50, X, w, "#ffb84a"); }); }
  }

  // ---- i due locali ai lati: il ristorante e i bagagli
  window(17), window(464);
  bar(s, k, seed), light(17, 34);
  seats.push({ x: 27, y: FL - 1, dir: -1, car: 0, z: 4, pose: "sit" }, { x: 7, y: FL - 1, dir: 1, car: 0, z: 2, pose: "cup" });
  s.depth = 0;
  seat(458, 1, 2);
  seats.push({ x: 473, y: FL - 1, dir: -1, car: 2, z: 4, pose: "phone" });
  { s.depth = 6; const l: [number, number, number, number, C][] = [[447, 7, 8, 6, "#8a4a34"], [448, 14, 7, 6, "#3c5a7c"]]; for (const [x, y, w, h, c] of l) s.box(x, FL - y, w, h, c, 0.24), s.p(x + 2, FL - y + 2, 1, h - 3, "#e0c078"); s.depth = 0; }
  light(464, 34);
  for (let i = 0; i < TW * TH; i += 1) { const y = (i / TW) | 0; if (y < CE - 1 || y > FL + 1) { const k2 = y > FL + 1 ? Math.max(0, 0.5 - (y - FL) * 0.03) : 0; s.lr[i] = outside[0]![i]! * (1 - k2) + s.lr[i]! * k2, (s.lg[i] = outside[1]![i]! * (1 - k2) + s.lg[i]! * k2), (s.lb[i] = outside[2]![i]! * (1 - k2) + s.lb[i]! * k2); } }
  // l'ombra sotto il soffitto e negli angoli
  for (const [x0, x1] of rooms) s.shade(x0, CE, x1 - x0, 5, 0.82), s.shade(x0, FL - 3, x1 - x0, 4, 0.86);
  for (const x of [34, Z]) {
    // il soffietto, la paratia
    if (o.kind === "treno") for (let i = 0; i < 12; i += 1) s.p(x + i, CE + 2, 1, FL - CE - 1, i % 3 === 0 ? "#3a3c46" : i % 3 === 1 ? "#24262e" : "#1a1c24");
    else s.p(x, CE, 12, FL - CE + 1, tone(k.wall, -0.26)), s.box(x + 2, CE + 10, 8, FL - CE - 10, tone(k.wains, 0.06), 0.24), s.p(x + 8, CE + 28, 1, 2, k.trim);
  }
  return { seats, mine: plane ? 3 : 2, stand: { x: plane ? 176 : 188, y: FL + 1 }, walk: [A + 8, Z - 8], glass, back, front, inside: (x, y) => y >= CE - 10 && y <= FL + 4 && x >= 0 };
}
/** Un cartello luminoso con la scritta che scorre. */
function ticker(s: Pix, x: number, y: number, w: number, X: number, text: string, c: C) {
  const q = new Pix(w, 5);
  q.a.fill(EMPTY), write(q, X - x, 0, text, c);
  s.self = 255;
  for (let i = 0; i < q.a.length; i += 1) if (q.a[i] !== EMPTY) s.dot(x + (i % w), y + Math.floor(i / w), q.a[i]!);
  s.self = 0;
}
function bar(s: Pix, k: Look, seed: number) {
  s.depth = 3;
  s.p(12, FL - 15, 9, 14, tone(k.wains, 0.1)), s.p(11, FL - 16, 11, 2, tone(k.trim, 0.1)), s.p(12, FL - 14, 1, 13, tone(k.wains, 0.3));
  for (let i = 0; i < 3; i += 1) { const c = ["#2f7a4c", "#b8642c", "#c8c4d8"][(i + seed) % 3]!; s.p(12 + i * 3, FL - 21, 2, 5, c), s.dot(12 + i * 3, FL - 22, tone(c, 0.3)); }
  s.p(24, FL - 8, 6, 2, k.seat), s.p(26, FL - 6, 2, 5, k.trim);
  s.depth = 0;
}
/** Un sedile, visto di fianco: dir è dove guarda chi si siede. */
function chair(s: Pix, x: number, dir: 1 | -1, k: Look, first: boolean) {
  const c = first && k.chair !== "poltrona" ? mix(k.seat, "#8a2c3c", 0.4) : k.seat;
  const X = (d: number, w = 1) => (dir > 0 ? x + d : x - d - w + 1);
  const y = FL;
  s.depth = 3;
  const put = (d: number, yy: number, w: number, h: number, q: C) => s.p(X(d, w), yy, w, h, q);
  if (k.chair === "poltrona") {
    put(-10, y - 23, 5, 21, c), put(-10, y - 23, 1, 21, tone(c, dir > 0 ? 0.2 : -0.2)), put(-9, y - 24, 3, 1, tone(c, 0.26)), put(-6, y - 22, 1, 14, tone(c, -0.24));
    for (let j = 0; j < 4; j += 1) s.dot(X(-8), y - 20 + j * 4, tone(c, -0.3));
    put(-5, y - 9, 12, 4, tone(c, 0.08)), put(-5, y - 9, 12, 1, tone(c, 0.28)), put(-9, y - 5, 16, 2, tone(c, -0.24)), put(-9, y - 3, 2, 2, k.trim), put(5, y - 3, 2, 2, k.trim), put(-9, y - 26, 3, 2, "#f0ece4");
  } else if (k.chair === "panca") {
    put(-11, y - 22, 3, 21, tone(c, -0.1)), put(-11, y - 23, 3, 1, tone(c, 0.3)), put(-8, y - 9, 16, 3, c), put(-8, y - 9, 16, 1, tone(c, 0.26)), put(-10, y - 6, 18, 1, tone(c, -0.36)), put(-9, y - 5, 2, 4, "#5a5450"), put(6, y - 5, 2, 4, "#5a5450");
  } else if (k.chair === "moderna") {
    put(-9, y - 25, 4, 18, c), put(-9, y - 25, 1, 18, tone(c, 0.2)), put(-8, y - 28, 4, 4, tone(c, 0.14)), put(-8, y - 28, 4, 1, tone(c, 0.36)), put(-9, y - 9, 16, 3, tone(c, 0.06)), put(-9, y - 9, 16, 1, tone(c, 0.24)), put(-5, y - 14, 9, 1, "#5a6270"), put(-4, y - 6, 3, 5, "#6a7280"), put(-6, y - 2, 8, 1, "#4a505c"), first && put(-8, y - 27, 1, 3, k.trim);
  } else if (k.chair === "vimini") {
    for (let j = 0; j < 20; j += 1) for (let i = 0; i < 4; i += 1) s.dot(X(-10 + i - (j < 5 ? 1 : 0)), y - 24 + j, (i + j) % 2 ? tone(c, 0.08) : tone(c, -0.26));
    put(-8, y - 9, 15, 3, "#c85a4c"), put(-8, y - 9, 15, 1, "#e88a74"), put(-9, y - 6, 16, 1, tone(c, -0.3)), put(-8, y - 5, 1, 4, tone(c, -0.2)), put(5, y - 5, 1, 4, tone(c, -0.2)), put(-7, y - 5, 12, 1, tone(c, -0.1));
  } else {
    // in aereo: schienali alti, uno dietro l'altro
    put(-9, y - 26, 4, 18, c), put(-9, y - 26, 1, 18, tone(c, 0.24)), put(-9, y - 29, 4, 3, tone(c, 0.16)), put(-8, y - 29, 2, 1, "#f0f2f4"), put(-9, y - 9, 15, 3, tone(c, 0.04)), put(-9, y - 9, 15, 1, tone(c, 0.24)), put(-6, y - 14, 10, 1, "#6a7280"), put(-7, y - 6, 2, 5, "#7a828e"), put(3, y - 6, 2, 5, "#7a828e"), put(-10, y - 20, 1, 6, tone(c, -0.3)), put(-11, y - 14, 1, 5, "#d8dce0");
  }
  s.depth = 0;
}

// ------------------------------------------------------------------ il treno
function trainShell(s: Pix, o: CarSpec, k: Look, back: Live[], front: Live[]) {
  const snow = o.weather === "neve";
  const two = o.style === "coloniale";
  for (const [x0, x1] of [[-6, 34], [A, Z], [446, TW + 6]] as const) {
    const w = x1 - x0;
    // il tetto bombato, con le sue cose
    for (let j = 0; j < 11; j += 1) { const d = j < 4 ? (4 - j) * 2 : 0; s.p(x0 + d, 159 + j, w - d * 2, 1, tone(k.roof, 0.24 - j * 0.055)); }
    if (o.style === "epoca" || two) { s.p(x0 + 14, 153, w - 28, 6, tone(k.roof, -0.06)), s.p(x0 + 14, 152, w - 28, 1, tone(k.roof, 0.3)); for (let i = 18; i < w - 24; i += 12) s.p(x0 + i, 154, 8, 3, o.sky.night > 0.3 ? "#e8b060" : "#4a5a6c"), o.sky.night > 0.3 && s.g(x0 + i, 154, 8, 3, "#ffc878", 220); }
    if (o.style === "acciaio" || o.style === "veloce") for (let i = 30; i < w - 40; i += 90) s.box(x0 + i, 154, 34, 6, tone(k.roof, -0.1), 0.24), [0, 1, 2, 3].forEach((q) => s.p(x0 + i + 4 + q * 7, 156, 5, 2, tone(k.roof, -0.4)));
    if (o.style === "russo") for (let i = 24; i < w; i += 70) s.cyl(x0 + i, 150, 6, 9, "#6a7278"), s.p(x0 + i - 1, 149, 8, 2, "#8a9298");
    if (snow) for (let i = 4; i < w - 4; i += 1) s.p(x0 + i, 158 - (grain(x0 + i, 1) < 0.5 ? 1 : 0), 1, 3, "#f0f6ff");
    // la fiancata sotto il taglio e il telaio
    const y = FL + 1;
    s.p(x0, y, w, 11, k.body);
    if (o.style === "acciaio") for (let j = 0; j < 11; j += 1) s.p(x0, y + j, w, 1, tone(k.body, j % 3 === 0 ? 0.26 : j % 3 === 1 ? 0 : -0.24));
    else s.p(x0, y, w, 1, tone(k.body, 0.24)), s.p(x0, y + 10, w, 1, tone(k.body, -0.34)), s.p(x0, y + 2, w, 1, k.line), s.p(x0, y + 8, w, 1, k.line);
    if (o.style === "veloce") s.p(x0, y + 3, w, 3, k.line);
    if (o.style === "acciaio") s.p(x0, y + 4, w, 2, k.line), s.p(x0, y + 6, w, 1, "#2c4a8c");
    s.p(x0, y + 11, w, 2, "#24262e");
    for (const x of [x0, x1 - 2]) s.p(x, CE - 4, 2, FL - CE + 5, tone(two ? k.line : k.body, x === x0 ? 0.2 : -0.26));
    s.p(x0, CE - 2, w, 2, tone(two ? k.line : k.body, 0.1)), s.p(x0, CE - 1, w, 1, tone(k.body, -0.3));
  }
  const name = ({ epoca: "GRAND EXPRESS", notte: "NIGHT EXPRESS", veloce: "INTERCITY", acciaio: "TRANSCONTINENTAL", russo: "BOCTOK", coloniale: "MAIL EXPRESS" } as Record<string, string>)[o.style] ?? "EXPRESS";
  if (o.style !== "veloce" && o.style !== "acciaio") write(s, Math.round(TW / 2 - wordW(name) / 2), FL + 4, name, k.line);
  // casse, serbatoi e carrelli
  for (const [x, w, c] of [[158, 40, "#3a3c46"], [206, 26, "#4a3c38"], [240, 50, "#33363f"], [298, 24, "#3e4048"]] as [number, number, C][]) s.box(x, FL + 13, w, 8, c, 0.2), s.p(x + 3, FL + 16, w - 6, 1, tone(c, -0.3));
  for (const x of [12, 92, 364, 470]) {
    s.p(x - 26, 224, 52, 4, "#2c2e38"), s.p(x - 26, 224, 52, 1, "#5a5e6c"), s.p(x - 5, 221, 10, 6, "#3c3e4a");
    for (const d of [-16, 16]) front.push((e) => wheel(s, x + d, RAIL - 6 + 0, e.S, e.jolt));
    for (const d of [-16, 16]) s.box(x + d - 4, 223, 8, 5, "#4a4c58", 0.24);
  }
  for (const x of [34, Z]) s.p(x - 4, 221, 20, 2, "#3a3c46"), s.disc(x + 6, 222, 2, 2, "#5a5e6c"); // i ganci
  if (o.style === "veloce" || o.style === "acciaio" || o.style === "notte") back.push((e) => {
    // il pantografo, che ogni tanto fa una scintilla
    const y = 140;
    s.line(306, 156 + e.jolt, 318, 148 + e.jolt, "#5a606c", 1), s.line(318, 148 + e.jolt, 306, y + 1, "#7a828e", 1), s.p(298, y, 17, 1, "#a8b0bc"), s.p(297, y + 1, 2, 1, "#a8b0bc"), s.p(314, y + 1, 2, 1, "#a8b0bc");
    if (e.speed > 0.3 && Math.sin(e.now / 97) * Math.sin(e.now / 410) > 0.82) { s.self = 255; s.p(304, y - 2, 4, 3, "#dff4ff"), s.dot(302, y - 3, "#8ad4ff"), s.dot(309, y - 4, "#8ad4ff"); s.self = 0; }
  });
  if (o.style === "epoca" || o.style === "coloniale") back.push((e) => {
    // la locomotiva è più avanti: il suo fumo passa sopra il tetto
    if (e.speed < 0.05) return;
    const c = e.sky.night > 0.4 ? mix("#7a7c98", "#30324c", e.sky.night * 0.6) : mix("#f4f4f8", e.sky.low, 0.2);
    for (let i = 0; i < 54; i += 1) { const u = (e.now / 5200 + i / 54) % 1; const z = grain(i, 3, 9); const x = TW + 34 - u * 430; const y = 147 - u ** 0.8 * 40 + Math.sin(i * 2.1 + u * 4) * (2 + u * 7); s.fogDisc(x, y, 3 + u * 9 + z * 4, tone(c, z < 0.4 ? -0.1 : 0), (1 - u) ** 1.7 * 0.95); }
  });
  if (o.style === "russo") back.push((e) => { for (let i = 0; i < 7; i += 1) { const u = ((e.now / 2600 + i / 7) % 1); s.fogDisc(73 - u * (20 + e.speed * 90), 146 - u * 20, 2 + u * 5, "#c8ccd4", (1 - u) * 0.5); } });
}
function wheel(s: Pix, x: number, y: number, S: number, jolt: number) {
  void jolt;
  const a = (S / 6) % 6.283;
  s.disc(x, y, 6, 6, "#3c3e4a"), s.ring(x, y, 6, 6, "#8a90a0"), s.ring(x, y, 5, 5, "#1c1e26");
  for (let i = 0; i < 4; i += 1) s.line(x, y, x + Math.cos(a + i * 1.571) * 4, y + Math.sin(a + i * 1.571) * 4, "#6a7080");
  s.p(x - 1, y - 1, 2, 2, "#b8bec8");
}

// ------------------------------------------------------------------ la nave
function shipShell(s: Pix, o: CarSpec, k: Look, seed: number, back: Live[], front: Live[]) {
  const on = o.sky.night > 0.3;
  const { style } = o;
  // lo scafo
  const y0 = FL + 1;
  s.p(0, y0, TW, 34, k.body), s.p(0, y0, TW, 1, tone(k.body, 0.3)), s.p(0, y0 + 1, TW, 1, k.line);
  for (let j = 0; j < 34; j += 1) for (let i = 0; i < TW; i += 1) { const z = grain(i >> 2, j, seed); if (z < 0.02) s.dot(i, y0 + j, tone(k.body, -0.1)); if (i % 60 === 0 || j === 15) s.dot(i, y0 + j, tone(k.body, -0.16)); }
  if (style === "cargo") for (let i = 0; i < 26; i += 1) { const x = Math.floor(grain(i, 3, seed) * TW); s.veil(x, y0 + 3 + grain(i, 4) * 10, 1 + (i % 3), 8 + grain(i, 5) * 12, "#6a3820", 0.5); }
  s.p(0, 238, TW, 14, style === "traghetto" ? "#2c7a5c" : style === "battello" ? "#8a4a38" : "#8c2f34");
  if (style === "traghetto") s.p(0, y0 + 8, TW, 6, k.line);
  if (style !== "battello") for (let x = 14; x < TW; x += 27) s.disc(x, y0 + 8, 3, 3, tone(k.line, -0.1)), s.disc(x, y0 + 8, 2, 2, on && grain(x, 7, seed) < 0.62 ? "#ffd27a" : "#2c3c50"), on && grain(x, 7, seed) < 0.62 && s.g(x - 1, y0 + 7, 3, 3, "#ffd88a");
  else {
    // la grande ruota, sotto il salone, dentro la sua cassa dipinta
    for (let j = 0; j < 30; j += 1) { const w = Math.round(Math.sqrt(1 - ((30 - j) / 31) ** 2) * 66); s.p(240 - w, y0 + 1 + j, w * 2, 1, k.line), j > 1 && s.p(240 - w + 4, y0 + 1 + j, w * 2 - 8, 1, "#f0e8d4"), j > 5 && s.p(240 - Math.max(0, w - 9), y0 + 1 + j, Math.max(0, w - 9) * 2, 1, "#2a1c1e"); }
    front.push((e) => { for (let i = 0; i < 12; i += 1) { const a = (e.S / 26 + (i * 6.283) / 12) % 6.283; const [x, y] = [240 + Math.cos(a) * 48, 250 + Math.sin(a) * 25]; if (y < 246) s.line(240, 249, x, y, "#d8604a", 1), s.p(x - 6, y - 1, 13, 3, "#e86a4c"), s.p(x - 6, y - 1, 13, 1, "#ffa07a"); } for (let q = 0; q < 60; q += 1) { const a = 3.3 + (q / 60) * 2.84; s.dot(240 + Math.cos(a) * 34, 250 + Math.sin(a) * 18, "#a83c30"); } s.disc(240, 247, 5, 4, "#e0b84c"); if (e.speed > 0.1) for (let i = 0; i < 30; i += 1) { const u = (e.now / 700 + i / 30) % 1; s.self = 255, s.dot(196 - u * 26 + (i % 7), 242 - Math.sin(u * 3.1) * (6 + (i % 5)), "#f0f8ff"), (s.self = 0); } });
  }
  // il ponte sopra il salone
  const W: C = style === "cargo" ? "#c8ccc8" : "#f0ece4";
  s.p(0, 160, TW, 10, W), s.p(0, 160, TW, 1, "#ffffff"), s.p(0, 168, TW, 2, tone(W, -0.24)), s.p(0, 158, TW, 2, "#a8784c"), s.p(0, 158, TW, 1, "#c89868");
  for (const [x, w] of [[34, 12], [Z, 12]] as const) s.p(x, CE, w, FL - CE + 1, tone(W, -0.1));
  const deck = 158;
  const rail = (x0: number, x1: number) => { for (let x = x0; x < x1; x += 7) s.p(x, deck - 13, 1, 13, "#e8ecee"); for (const y of [13, 9, 5]) s.p(x0, deck - y, x1 - x0, 1, y === 13 ? "#b8844c" : "#d8dee2"); };
  const smoke = (x: number, y: number, c: C) => back.push((e) => { for (let i = 0; i < 22; i += 1) { const u = (e.now / 5200 + i / 22) % 1; s.fogDisc(x - u * (40 + e.speed * 130), y - u * 34 - Math.sin(i + u * 4) * 3, 4 + u * 13, c, (1 - u) * 0.5); } });
  if (style === "liner") {
    // due fumaioli inclinati, le scialuppe, le luci a festone
    for (const X of [214, 392]) { for (let j = 0; j < 78; j += 1) { const x = X + Math.round((78 - j) * -0.12); s.cyl(x, 80 + j, 46, 1, j < 14 ? "#1c1c26" : j < 19 ? "#f0ece0" : "#d8643c", 0.3); } s.p(X - 10, 79, 46, 1, "#3a3a46"); smoke(X + 12, 74, "#3a3c4c"); }
    for (const x of [58, 128, 300]) { s.p(x - 2, 132, 2, 27, "#d8dce0"), s.p(x + 40, 132, 2, 27, "#d8dce0"), s.p(x - 2, 131, 7, 2, "#d8dce0"), s.p(x + 35, 131, 7, 2, "#d8dce0"); for (let j = 0; j < 9; j += 1) s.p(x + 3 + (j > 4 ? (j - 4) * 2 : 0), 138 + j, 34 - (j > 4 ? (j - 4) * 4 : 0), 1, j < 2 ? "#c8642c" : tone("#f0ece4", -j * 0.03)); s.p(x + 4, 136, 32, 2, "#b8a888"); }
    s.p(24, 60, 2, 98, "#c8a060"), s.line(25, 62, 196, 86, "#6a6e7c"), s.line(25, 62, 0, 84, "#6a6e7c");
    for (let i = 0; i < 24; i += 1) { const x = 26 + i * 7; s.g(x, 63 + Math.round(i * 0.98 + Math.sin((i / 24) * 3.14) * 7), 2, 2, on ? ["#ffe08a", "#ffb0a0", "#a0e0ff"][i % 3]! : "#e8e0c8", on ? 255 : 0); }
    rail(0, TW);
  } else if (style === "traghetto") {
    s.p(330, 118, 120, 40, "#f0f2f2"), s.p(330, 118, 120, 1, "#ffffff"), s.p(334, 124, 112, 11, "#24384c"); for (let x = 334; x < 446; x += 14) s.p(x, 124, 2, 11, "#f0f2f2"), on && s.g(x + 3, 126, 9, 7, "#3c8a8c", 160); s.p(326, 115, 128, 3, "#d0d8dc"), s.p(330, 142, 120, 3, k.line);
    s.p(388, 88, 2, 27, "#d8dce0"), s.g(388, 86, 2, 2, "#ff4a4a"), back.push((e) => { const w = Math.round(Math.cos(e.now / 420) * 11); s.p(389 - Math.abs(w), 97, Math.abs(w) * 2 + 1, 2, "#e8ecf0"); });
    for (let j = 0; j < 48; j += 1) s.cyl(196 - Math.round((48 - j) * 0.14), 110 + j, 44, 1, j < 7 ? "#20242e" : j > 16 && j < 32 ? "#f0f2f2" : k.line, 0.28);
    for (let i = 0; i < 9; i += 1) s.disc(218 - 4, 134, 6 - (i > 4 ? 3 : 0), 6 - (i > 4 ? 3 : 0), i > 4 ? "#f0f2f2" : "#e8a03c");
    smoke(212, 104, "#8a8e98");
    for (const x of [36, 74, 112, 268]) s.tube(x, 144, 22, 10, "#f0ece4", 0.26), s.p(x + 6, 144, 2, 10, "#e8843c"), s.p(x + 15, 144, 2, 10, "#e8843c"), s.p(x + 2, 154, 3, 4, "#8a929a"), s.p(x + 17, 154, 3, 4, "#8a929a");
    rail(0, 326), rail(452, TW);
  } else if (style === "cargo") {
    const cs = ["#c8643c", "#3c6a9c", "#4a8a5c", "#c8a040", "#8a4a7c", "#b0b4bc", "#a83c3c", "#2f7a7c"];
    for (const [x0, n] of [[-20, 3], [336, 3]] as const) for (let i = 0; i < n; i += 1) for (let j = 0; j < 3 + ((i + seed) % 2); j += 1) { const c = cs[hash(`${x0}:${i}:${j}:${seed}`) % 8]!; const [x, y] = [x0 + i * 54, 142 - j * 17]; s.p(x, y, 53, 16, c), s.p(x, y, 53, 1, tone(c, 0.3)), s.p(x, y + 15, 53, 1, tone(c, -0.4)); for (let q = 2; q < 52; q += 3) s.p(x + q, y + 2, 1, 12, tone(c, -0.2)), s.p(x + q + 1, y + 2, 1, 12, tone(c, 0.1)); s.p(x, y, 1, 16, tone(c, 0.2)), s.p(x + 52, y, 1, 16, tone(c, -0.4)), s.p(x + 18, y + 5, 14, 5, "#f0ece4"), s.p(x + 20, y + 7, 9, 1, tone(c, -0.3)); }
    s.p(158, 92, 160, 66, "#eceee8"), s.p(158, 92, 160, 1, "#ffffff"), s.p(316, 92, 2, 66, "#b8bcb8"), s.p(150, 88, 176, 4, "#d8dcd8"), s.p(164, 98, 148, 10, "#1c2c3c"); for (let x = 164; x < 312; x += 15) s.p(x, 98, 2, 10, "#eceee8"), on && s.g(x + 3, 100, 10, 6, "#2f6a6c", 170);
    for (let j = 0; j < 2; j += 1) for (let x = 172; x < 306; x += 17) s.p(x - 1, 117 + j * 19, 9, 9, "#b0b4b0"), s.p(x, 118 + j * 19, 7, 7, on && grain(x, j, seed) < 0.55 ? "#ffd27a" : "#3c5064"), on && grain(x, j, seed) < 0.55 && s.g(x, 118 + j * 19, 7, 7, "#ffd27a", 240);
    s.p(236, 58, 3, 30, "#e0b040"), s.g(236, 56, 3, 2, "#ff4a4a"), back.push((e) => { const w = Math.round(Math.cos(e.now / 520) * 13); s.p(237 - Math.abs(w), 70, Math.abs(w) * 2 + 1, 2, "#f0f0ec"); });
    for (let j = 0; j < 40; j += 1) s.cyl(284, 52 + j, 26, 1, j < 6 ? "#1c1c24" : j < 24 && j > 12 ? "#e8e4dc" : "#2c4a7c", 0.3);
    smoke(296, 46, "#4a4c58");
  } else {
    // il battello di fiume: il secondo ponte con le amache e il tetto rosso
    s.p(6, 112, TW - 12, 5, k.roof), s.p(6, 112, TW - 12, 1, tone(k.roof, 0.3)), s.p(6, 117, TW - 12, 2, "#8a3a30");
    for (let x = 8; x < TW - 10; x += 4) s.p(x, 119, 3, 3 - (x % 8 ? 0 : 1), "#ffffff");
    for (let x = 14; x < TW; x += 58) s.p(x, 118, 3, 40, "#ffffff"), s.p(x + 2, 118, 1, 40, "#c8ccc8");
    for (let i = 0; i < 6; i += 1) { const x = 24 + i * 76; const c = ["#d85a4c", "#e8b03c", "#4a9a8c", "#c87aa8"][(i + seed) % 4]!; if (i === 3) continue; for (let u = 0; u < 34; u += 1) { const y = 131 + Math.round(Math.sin((u / 34) * 3.14) * 9); s.p(x + u, y, 1, 4, tone(c, u % 5 === 0 ? -0.2 : 0.05)), s.dot(x + u, y, tone(c, 0.3)); } }
    for (const X of [196, 262]) { s.cyl(X, 46, 12, 66, "#24242e", 0.3); for (let i = -2; i < 14; i += 3) s.p(X + i, 41, 2, 6, "#24242e"); s.p(X - 2, 46, 16, 2, "#c8a040"); smoke(X + 6, 38, "#4a4a54"); }
    for (let x = 0; x < TW; x += 6) s.p(x, deck - 12, 2, 12, "#ffffff"), s.p(x + 2, deck - 12, 1, 12, "#c0c4c0"), s.dot(x + 3, deck - 7, "#ffffff"); s.p(0, deck - 13, TW, 2, "#ffffff"), s.p(0, deck - 11, TW, 1, "#a8aca8");
    if (on) for (let x = 40; x < TW; x += 58) s.g(x, 121, 4, 4, "#ffd890"), s.lamp(x + 2, 126, 34, "#ffc878", 0.8);
  }
  if (on) for (let x = 30; x < TW; x += 90) s.lamp(x, deck - 8, 30, "#ffd890", 0.6);
  // chi passeggia sul ponte
  back.push((e) => {
    const awake = o.hour > 7 && o.hour < 23.5;
    for (let i = 0; i < (awake ? 5 : 1); i += 1) {
      const stroll = i % 2 === 0;
      const u = stroll ? ((e.now / 1000) * 9 + i * 150) % (TW + 60) : 0;
      const x = stroll ? (i % 4 ? TW + 30 - u : u - 30) : 80 + ((i * 137 + seed) % 330);
      if (style === "cargo" && (x < 150 || x > 326)) continue;
      person(s, x, deck - 1 + e.jolt, null, { pose: stroll ? "walk" : i === 1 ? "camera" : "stand", frame: Math.floor(e.now / 140) + i, dir: stroll ? (i % 4 ? -1 : 1) : i % 3 ? 1 : -1, seed: 90 + ((seed + i * 13) % 700), depth: 255 });
    }
  });
  // gabbiani, di giorno
  if (o.hour > 6 && o.hour < 19.5) front.push((e) => { for (let i = 0; i < 4; i += 1) { const x = 120 + i * 84 + Math.sin(e.now / 2100 + i * 2) * 46; const y = 66 + i * 11 + Math.sin(e.now / 1300 + i) * 9; const f = Math.floor(e.now / 170 + i) % 4; s.self = 255; s.p(x - 1, y, 4, 1, "#ffffff"), s.dot(x + 3, y, "#e8a040"); for (const d of [-1, 1]) s.line(x + 1, y, x + 1 + d * 4, y + [-2, 0, 2, 0][f]!, "#dce4ec"), s.dot(x + 1 + d * 5, y + [-3, 0, 3, 0][f]!, "#4a5060"); s.self = 0; } });
}

// ------------------------------------------------------------------ l'aereo
function planeShell(s: Pix, o: CarSpec, k: Look, back: Live[], front: Live[]) {
  const jet = o.style === "jet";
  const on = o.sky.night > 0.3;
  // la fusoliera: un tubo che prende la luce da sopra
  for (let y = 154; y < 240; y += 1) { const u = (y - 154) / 86; const v = u < 0.16 ? 0.1 + u : u < 0.6 ? 0.2 - (u - 0.16) * 0.5 : -0.02 - (u - 0.6) * 1.15; s.p(0, y, TW, 1, tone(k.body, v)); }
  for (let x = 20; x < TW; x += 46) for (let y = 156; y < 238; y += 1) y % 2 && s.dot(x, y, tone(k.body, -0.14));
  s.p(0, 219, TW, 4, k.line), s.p(0, 223, TW, 1, tone(k.line, 0.4)), s.p(0, CE - 3, TW, 1, tone(k.body, -0.3)), s.p(0, CE - 2, TW, 2, tone(k.body, 0.2));
  if (!jet) for (let x = 6; x < TW; x += 5) s.dot(x, 158, tone(k.body, -0.24)), s.dot(x, 226, tone(k.body, -0.3));
  // la stiva, sotto il pavimento
  s.p(54, 225, 122, 11, "#2a2e38"), s.p(54, 225, 122, 1, "#14161c");
  for (let i = 0; i < 12; i += 1) { const c = ["#8a4a34", "#3c5a7c", "#4a6a4c", "#a87c44", "#6a4a6c", "#c8503c"][hash(`b${i}${o.line}`) % 6]!; const h = 6 + (i % 3) * 2; s.box(56 + i * 10, 236 - h, 9, h, c, 0.24), s.p(59 + i * 10, 235 - h, 3, 1, "#d8dce0"); }
  s.lamp(116, 230, 44, "#ffe0b0", 0.5);
  if (jet) {
    // l'ala che viene verso di noi e il suo motore
    for (let j = 0; j < 34; j += 1) { const x0 = 206 - Math.round(j * 1.5); const x1 = 344 - Math.round(j * 2.3); s.p(x0, 226 + j, x1 - x0, 1, tone("#c4ccd6", 0.16 - j * 0.012)), s.p(x0, 226 + j, 10, 1, "#a0aab6"), s.p(x1 - 4, 226 + j, 4, 1, "#eef2f6"); }
    s.p(154, 259, 116, 2, "#8a94a0"), s.line(222, 228, 172, 258, "#98a2ae"), s.line(300, 228, 236, 258, "#d8dee6");
    s.tube(214, 246, 62, 21, "#dde2e8", 0.34), s.p(214, 250, 8, 13, "#6a727e"), s.p(208, 253, 7, 7, "#4a505a"), s.p(270, 246, 6, 21, "#8a929c"), s.p(238, 246, 5, 21, k.line);
    front.push((e) => { const r = 9; s.disc(277, 256, 3, r, "#20242e"); for (let i = 0; i < 4; i += 1) { const a = e.now / 34 + i * 1.57; s.line(277, 256, 277 + Math.cos(a) * 2.4, 256 + Math.sin(a) * (r - 1), "#7a8494"); } s.p(276, 255, 3, 3, "#d8dee6"); if (Math.floor(e.now / 90) % 13 === 0) (s.self = 255), s.p(152, 258, 3, 3, "#ff4a4a"), (s.self = 0); });
    front.push((e) => { if (e.alt > 0.36) return; for (const [x, n] of [[196, 2], [420, 1]] as const) { s.p(x, 238, 3, 12, "#8a929c"); for (let i = 0; i < n; i += 1) s.disc(x - 3 + i * 9, 253, 5, 5, "#1c1e26"), s.disc(x - 3 + i * 9, 253, 2, 2, "#a8b0ba"); } });
  } else {
    // ala alta con il montante, il motore e l'elica
    s.tube(170, 142, 134, 11, "#c8ccc0", 0.36), s.p(160, 146, 10, 4, "#a8ac9c"), s.p(170, 150, 134, 1, "#7a8074"), s.p(170, 143, 134, 2, k.line);
    s.line(212, 153, 176, 236, "#a8ac9c", 3), s.line(258, 153, 246, 236, "#b4b8a8", 3);
    s.tube(280, 137, 56, 18, "#b0b4a4", 0.34), s.p(330, 139, 6, 14, "#6a7064"), s.p(290, 152, 16, 4, "#5a5e54"), s.p(296, 137, 4, 18, k.line);
    front.push((e) => { const r = 40; for (let j = -r; j <= r; j += 1) if ((j + Math.floor(e.now / 23)) % 5 < 2) s.veil(339, 146 + j, 3, 1, Math.abs(j) > r - 4 ? "#f0c040" : "#c8ccd0", 0.6); const a = Math.sin(e.now / 31) * r; s.p(339, 146 + Math.min(0, a), 2, Math.abs(a), "#4a4e48"), s.disc(339, 146, 3, 4, "#d8803c"), s.dot(341, 145, "#ffd0a0"); });
    front.push((e) => { const y = 238; s.line(200, y, 188, y + 10, "#8a8e80", 2), s.disc(188, 252, 6, 6, "#1c1e22"), s.disc(188, 252, 2, 2, "#b8bcac"); void e; });
    if (on) s.g(168, 146, 2, 2, "#ff4a4a");
  }
  back.push((e) => { if (e.alt < 0.6 || !jet) return; for (let i = 0; i < 40; i += 1) s.veil(0 + i * 5, 256 + Math.sin(i / 3) * 0.6, 5, 2, "#ffffff", 0.34 * (1 - i / 60)); });
}
