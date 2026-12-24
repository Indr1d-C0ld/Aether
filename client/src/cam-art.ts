// La macchina fotografica vista da dietro: sopra c'è quello che si vede nel mirino, sotto il corpo di metallo e finta pelle, con
// il contascatti, l'esposimetro che si muove davvero e la linguetta della pellicola che c'è dentro.
import { PH, PW, type FilmId, type Pic } from "../../shared/photo.ts";
import { paneOn } from "./pane-art.ts";
import { SIZE, padOf, readFrame, shootScene, type Blip } from "./photo-art.ts";
import { Pix, bayer, grain, mix, skyAt, snap, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const CAM_W = 480;
export const CAM_H = 270;
export const VIEW_H = 160;
export const FILM_LOOK: Record<FilmId, { band: C; box: C; ink: C; iso: string }> = {
  colore: { band: "#e84a3a", box: "#ffc83c", ink: "#3a1a14", iso: "200" }, bn: { band: "#1c1e26", box: "#e8eaee", ink: "#1c1e26", iso: "400" }, seppia: { band: "#7a4a28", box: "#d8b484", ink: "#3a2010", iso: "64" }, notte: { band: "#f0e08c", box: "#1c2450", ink: "#cfd8ff", iso: "1600" },
  diapo: { band: "#ffffff", box: "#2a9a5c", ink: "#f0fff0", iso: "50" }, neon: { band: "#3ce8e0", box: "#d83aa8", ink: "#ffffff", iso: "320" }, infra: { band: "#ff9ab0", box: "#4a1420", ink: "#ffd8e0", iso: "750" }, istante: { band: "#4ab0e8", box: "#f8f4ea", ink: "#3a3a44", iso: "600" },
};
const NUM: Record<string, string[]> = { 0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "011", "001", "111"], 4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"], 6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"], 8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "111"] };
const say = (s: Pix, t: string, x: number, y: number, c: C, k = 1) => [...t].forEach((ch, i) => NUM[ch]?.forEach((r, j) => [...r].forEach((b, n) => b === "1" && s.p(x + (i * 4 + n) * k, y + j * k, k, k, c))));

/** La scatolina di una pellicola, 40 per 34: sul banco del negozio e sulla linguetta. */
export const FILM_W = 40;
export const FILM_H = 34;
export function drawFilmBox(g: G, id: string) {
  const s = new Pix(FILM_W, FILM_H);
  const tele = id === "tele";
  s.ambient("#ffffff", 0.96);
  s.a.fill(0x0b1016);
  if (tele) {
    // il teleobiettivo: un cannone, con la ghiera zigrinata e la lente viola
    s.drop(20, 30, 17, 3, 0.7);
    for (const [x, w, r, c] of [[3, 7, 7, "#c8ccd4"], [10, 9, 9, "#2a2c36"], [19, 6, 10, "#3a3e4a"], [25, 11, 12, "#22242c"]] as const) for (let j = -r; j <= r; j += 1) { const e = j / r; s.p(x, 18 + j, w, 1, tone(c, 0.3 - Math.abs(e + 0.35) * 0.7)); if (x === 19) for (let i = 0; i < w; i += 2) s.p(x + i, 18 + j, 1, 1, tone(c, -0.3 - e * 0.2)); }
    s.p(25, 10, 11, 1, "#e8584a"), s.disc(36, 18, 3, 11, "#4a3a78"), s.disc(36, 17, 2, 8, "#7a6ac0"), s.p(35, 11, 1, 5, "#e8e4ff");
  } else {
    const f = FILM_LOOK[id as FilmId];
    s.drop(20, 30, 17, 3, 0.7);
    // la scatola, di tre quarti
    for (let j = 0; j < 22; j += 1) for (let i = 0; i < 20; i += 1) s.dot(3 + i, 8 + j, tone(j > 13 && j < 18 ? f.band : f.box, 0.1 - (i / 20) * 0.12 - (j / 22) * 0.1));
    for (let j = 0; j < 22; j += 1) for (let i = 0; i < 5; i += 1) if (j - i * 0.6 > -3 && j - i * 0.6 < 20) s.dot(23 + i, 8 + j - Math.round(i * 0.6), tone(j > 13 && j < 18 ? f.band : f.box, -0.34));
    for (let i = 0; i < 20; i += 1) for (let j = 0; j < 3; j += 1) s.dot(3 + i + j * 1.7, 7 - j, tone(f.box, 0.36));
    say(s, f.iso, 3 + Math.floor((20 - f.iso.length * 4 + 1) / 2), 14, f.ink), s.p(6, 10, 14, 1, tone(f.ink, 0.2));
    // il rullino, con la coda che esce
    for (let i = 0; i < 11; i += 1) { const e = (i - 5) / 5; s.p(27 + i, 14, 1, 14, tone(f.box, 0.24 - Math.abs(e + 0.3) * 0.5)), s.p(27 + i, 21, 1, 3, tone(f.band, 0.2 - Math.abs(e + 0.3) * 0.5)); }
    s.p(26, 13, 13, 2, "#c8ccd4"), s.p(26, 27, 13, 2, "#8a909c"), s.p(30, 9, 5, 4, "#2a2c36"), s.p(31, 9, 1, 4, "#5a606c");
  }
  s.develop(), s.begin(), s.flush(g);
}

type Body = { key: string; s: Pix };
let body: Body | null = null;
function build(film: FilmId, best: number): Pix {
  const s = new Pix(CAM_W, CAM_H);
  const f = FILM_LOOK[film];
  s.ambient("#c8d0e8", 0.74);
  s.p(0, VIEW_H, CAM_W, CAM_H - VIEW_H, "#0c0d14");
  const T = 178; // dove comincia la calotta
  const steel = (x: number, y: number, w: number, h: number, c: C = "#aeb6c2") => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const b = (grain(Math.floor((x + i) / 9), y + j, 3) - 0.5) * 0.07; s.dot(x + i, y + j, tone(c, Math.round((0.34 - (j / h) * 0.72 + (j === 0 ? 0.3 : j === h - 1 ? -0.3 : 0) + b + (i === 0 ? 0.2 : i === w - 1 ? -0.25 : 0)) * 14) / 14)); } };
  const knurl = (x: number, y: number, w: number, h: number, c: C = "#c0c6d0") => { for (let i = 0; i < w; i += 1) { const e = (i / (w - 1)) * 2 - 1; for (let j = 0; j < h; j += 1) s.dot(x + i, y + j, tone(c, Math.round((0.36 - Math.abs(e + 0.35) * 0.62 + (i % 3 === 0 ? -0.34 : 0)) * 14) / 14)); } s.p(x, y - 2, w, 2, tone(c, 0.24)), s.p(x + 1, y - 3, w - 2, 1, tone(c, 0.46)), s.p(x, y + h - 1, w, 1, tone(c, -0.6)); };
  // la calotta, il pentaprisma
  steel(14, T, 452, 26);
  for (let j = 0; j < 14; j += 1) steel(188 + Math.max(0, 9 - j), T - 14 + j, 104 - Math.max(0, 9 - j) * 2, 1, tone("#aeb6c2", 0.28 - j * 0.03));
  s.p(222, T - 17, 36, 3, "#2a2c36"), s.p(224, T - 17, 32, 1, "#5a6070"), s.p(220, T - 15, 40, 1, "#7a828e");
  // l'oculare, con la conchiglia di gomma
  s.box(210, T - 4, 60, 28, "#1c1d26"), s.p(212, T - 2, 56, 24, "#14151c");
  for (let j = 0; j < 16; j += 1) for (let i = 0; i < 44; i += 1) { const e = Math.hypot((i - 22) / 22, (j - 8) / 8); if (e < 1) s.g(218 + i, T + 2 + j, 1, 1, mix("#101830", "#6a8ad0", Math.max(0, 0.8 - e) * (0.5 + bayer(i, j) * 0.3) + (i + j < 17 && i + j > 13 ? 0.3 : 0)), 90); }
  // a sinistra il riavvolgimento, a destra i tempi, lo scatto, la leva
  knurl(48, T - 9, 34, 9), s.p(56, T - 14, 20, 2, "#d8dce4"), s.p(73, T - 17, 4, 4, "#22242c"), s.p(63, T - 12, 4, 1, "#7a828e");
  knurl(316, T - 11, 34, 11), s.p(332, T - 15, 2, 2, "#e84a3a");
  s.cyl(372, T - 5, 20, 5, "#c0c6d0");
  s.p(404, T - 5, 42, 4, "#c8ced8"), s.p(404, T - 6, 42, 1, "#eef2f8"), s.p(404, T - 1, 42, 1, "#4a505c"), s.disc(410, T - 6, 7, 3, "#aeb6c2"), s.p(440, T - 7, 9, 7, "#22242c"), s.p(441, T - 7, 7, 1, "#5a606c");
  // le finestrelle: contascatti e luce
  s.box(402, T + 6, 24, 14, "#1a1b22"), s.g(404, T + 8, 20, 10, "#f0ead8", 40), s.p(413, T + 6, 1, 2, "#e84a3a");
  s.box(102, T + 4, 62, 18, "#1a1b22"), s.g(104, T + 6, 58, 14, "#f0ead8", 40);
  for (let i = 0; i < 11; i += 1) s.g(108 + i * 5, T + 7, 1, i % 5 === 0 ? 4 : 2, i > 7 ? "#c83a30" : "#3a3a44", 40);
  // il nome della marca, inciso: una finestra con un vaso
  s.p(28, T + 7, 13, 11, "#6a7280"), s.p(29, T + 8, 11, 9, "#c8ced8"), s.p(34, T + 8, 1, 9, "#6a7280"), s.p(29, T + 12, 11, 1, "#6a7280"), s.p(27, T + 18, 15, 1, "#4a505c"), s.p(31, T + 14, 2, 3, "#c83a30"), s.p(30, T + 12, 4, 2, "#3a8a4c");
  // il dorso, in finta pelle
  const D = T + 26;
  for (let y = D; y < CAM_H; y += 1) for (let x = 14; x < 466; x += 1) { const a = grain(x >> 1, y >> 1, 11); const b = grain(x, y, 12); s.dot(x, y, tone("#33303a", Math.round(((a - 0.5) * 0.34 + (b > 0.88 ? 0.16 : b < 0.12 ? -0.2 : 0) - ((y - D) / 80) * 0.3) * 10) / 10)); }
  s.p(14, D, 452, 1, "#15141a"), s.p(14, D + 1, 452, 1, "#5a5664"), s.p(22, D + 5, 436, 1, "#1c1a22"), s.p(22, D + 6, 436, 1, "#4a4654");
  for (const x of [14, 464]) s.p(x, D, 2, CAM_H - D, "#15141a");
  // il portalinguetta, con il lembo della scatola di pellicola
  s.box(58, D + 14, 78, 46, "#9aa2ae"), s.p(61, D + 17, 72, 40, "#22232c");
  for (let j = 0; j < 36; j += 1) for (let i = 0; i < 66; i += 1) s.dot(64 + i, D + 19 + j, tone(j > 24 && j < 31 ? f.band : f.box, 0.12 - (i / 66) * 0.16 - (j / 36) * 0.1 + (grain(i, j, 21) > 0.95 ? -0.12 : 0)));
  say(s, f.iso, 97 - Math.floor((f.iso.length * 12) / 2) + 2, D + 25, f.ink, 3), s.p(68, D + 21, 20, 2, tone(f.ink, 0.1)), s.p(68, D + 52, 44, 1, f.ink);
  s.p(58, D + 40, 6, 8, "#c0c6d0"), s.p(130, D + 40, 6, 8, "#8a909c");
  // il poggiapollice a coste
  s.box(388, D + 16, 58, 44, "#2a2832", 0.2); for (let i = 0; i < 9; i += 1) s.p(392 + i * 6, D + 19, 3, 38, tone("#3e3a48", 0.1)), s.p(395 + i * 6, D + 19, 1, 38, "#121118");
  // cinque stelline adesive: quante ne ha fatte la foto migliore
  for (let i = 0; i < 5; i += 1) { const [x, y, on] = [204 + i * 18, D + 34, i < best]; ["0001000", "0011100", "1111111", "0111110", "0111110", "0110110", "0100010"].forEach((r, j) => [...r].forEach((b, n) => b === "1" && s.p(x + n, y + j, 1, 1, on ? tone("#ffc83c", 0.3 - (n + j) * 0.05) : tone("#24222a", n + j < 5 ? -0.3 : 0.12)))); }
  // la tracolla
  for (const [x, d] of [[2, 1], [472, -1]] as const) { s.box(x, T + 4, 7, 10, "#c0c6d0"), s.p(x + 2, T + 6, 3, 6, "#22242c"); for (let y = T + 12; y < CAM_H; y += 1) { const X = x + Math.round(Math.sin((y - T) / 20) * 2 * d); s.p(X, y, 6, 1, y % 7 < 2 ? "#e8b040" : "#a83848"), s.p(X, y, 1, 1, "#5a1c28"); } }
  s.lamp(150, T - 40, 230, "#fff0d8", 0.44), s.lamp(400, T + 30, 120, "#8ab0ff", 0.16);
  s.develop();
  return s;
}
/** Fuori dall'inquadratura è tutto in ombra. */
const dim = (v: number, odd: number) => { const m = mix(v, "#07080e", odd ? 0.66 : 0.54); return snap(m >> 16, (m >> 8) & 255, m & 255); };
export type CamState = { pic: Pic; x: number; y: number; z: 1 | 2; film: FilmId; left: number; best: number; /** da 0 a 1 mentre scatta */ snap: number };
/** L'ultima scena vista: da qui si legge che cosa c'era nel momento dello scatto. */
export const seen: { blips: Blip[]; t: number } = { blips: [], t: 0 };
/** Dove sta la scena sullo schermo: quelle strette si mettono al centro, quelle alte scorrono. */
export const layOf = (c: Pick<CamState, "pic" | "y" | "z">) => { const [w, h] = SIZE[c.pic.k]; return { ox: Math.floor((CAM_W - w) / 2), oy: h < VIEW_H ? (VIEW_H - h) / 2 : -Math.max(0, Math.min(h - VIEW_H, Math.round(c.y - (VIEW_H - PH / c.z) / 2))) }; };
export function drawCam(g: G, c: CamState, t: number) {
  const key = `${c.film}|${c.best}`;
  if (body?.key !== key) body = { key, s: build(c.film, c.best) };
  const { s } = body;
  const sc = shootScene({ ...c.pic, t });
  seen.blips = sc.blips, seen.t = t;
  s.begin();
  const { out } = s;
  const { ox, oy } = layOf(c);
  const [fw, fh] = [PW / c.z, PH / c.z];
  const pad = padOf({ k: c.pic.k, z: c.z });
  const [fx, fy] = [c.x + ox, c.y + oy - pad];
  for (let y = 0; y < VIEW_H; y += 1) for (let x = 0; x < CAM_W; x += 1) {
    const [X, Y] = [x - ox, y - oy];
    const i = (Y * sc.w + X) * 4;
    const v = X >= 0 && X < sc.w && Y >= 0 && Y < sc.h ? (sc.px[i]! << 16) | (sc.px[i + 1]! << 8) | sc.px[i + 2]! : 0x0c0a10;
    const inn = x >= fx && x < fx + fw && y >= fy && y < fy + fh;
    out[y * CAM_W + x] = inn ? v : dim(v, (x + y) % 2);
  }
  if (c.pic.k === "finestrino" && c.z === 1) {
    // il vetro e la sua cornice fanno parte della foto: si vedono già nel mirino
    const raw = new Int32Array(PW * PH);
    for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) raw[y * PW + x] = out[(y + fy) * CAM_W + x + fx]!;
    paneOn(raw, c.pic.ride!.kind, c.pic.ride!.style, skyAt(c.pic.h, c.pic.w).night, c.pic.ride!.seed);
    for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) { const v = raw[y * PW + x]!; out[(y + fy) * CAM_W + x + fx] = snap(v >> 16, (v >> 8) & 255, v & 255); }
  }
  s.self = 255;
  const mark = (x: number, y: number, w: number, h: number, n: number, col: C) => { for (const [a, b, dx, dy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]] as const) for (let i = 0; i < n; i += 1) s.g(a + i * dx, b, 1, 1, col), s.g(a, b + i * dy, 1, 1, col); };
  const r = readFrame(sc.blips, c.pic.k, c.x, c.y, c.z);
  // i terzi, a puntini; il quadratino della messa a fuoco sul soggetto
  for (const k of [1, 2]) { for (let i = 0; i < fh; i += 6) s.beam(fx + Math.round((fw * k) / 3), fy + i, "#ffffff", 0.42); for (let i = 0; i < fw; i += 6) s.beam(fx + i, fy + Math.round((fh * k) / 3), "#ffffff", 0.42); }
  mark(fx, fy, fw, fh, 11, "#f8fafc"), mark(fx + 1, fy + 1, fw - 2, fh - 2, 10, "#8a94a4");
  if (r.main) { const b = r.main; const q = Math.sin(t / 260) > 0 ? 1 : 0; mark(Math.round(b.x + ox) - 1 - q, Math.round(b.y + oy) - 1 - q, Math.round(b.w) + 2 + q * 2, Math.round(b.h) + 2 + q * 2, 4, "#5cff9a"); }
  // la lancetta segue la luce che c'è, con un tremito
  const T = 178;
  const lum = 1 - skyAt(c.pic.h, c.pic.w).night;
  const a = (c.pic.k === "bottega" ? 0.55 : 0.12 + lum * 0.74) + Math.sin(t / 700) * 0.02 + Math.sin(t / 190) * 0.008;
  for (let i = 0; i < 10; i += 1) s.g(133 + (a - 0.5) * 46 * (i / 9), T + 19 - i * 1.2, 1, 1, "#1c1c26");
  say(s, String(c.left).padStart(2, "0"), 407, T + 10, "#22222c", 1);
  // il pulsante: rosso quando è pronta, giù quando scatta
  const down = c.snap > 0 && c.snap < 0.5 ? 2 : 0;
  s.g(374, T - 9 + down, 16, 4 - down, c.left ? "#e8483c" : "#5a5a66"), s.g(375, T - 10 + down, 14, 1, c.left ? "#ff9a88" : "#8a8a96"), s.g(374, T - 6, 16, 1, "#5a1a18");
  // le tendine dell'otturatore
  if (c.snap > 0 && c.snap < 1) { const k = c.snap < 0.35 ? c.snap / 0.35 : c.snap < 0.6 ? 1 : 1 - (c.snap - 0.6) / 0.4; const h = Math.round((fh / 2) * k); for (let y = 0; y < h; y += 1) for (const Y of [fy + y, fy + fh - 1 - y]) s.g(fx, Y, fw, 1, y === h - 1 ? "#5a6070" : y % 9 === 0 ? "#1c1e28" : "#0a0b10"); }
  s.self = 0;
  s.flush(g);
  return r;
}
