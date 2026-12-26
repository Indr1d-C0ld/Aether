// La stanza d'ascolto, di notte: il ricevitore acceso, i registratori, il sughero con le schede, il calendario, la carta, lo schedario.
import type { GearId } from "../../shared/numbers.ts";
import { bayer, grain, hash, mix, Pix, skyAt, smooth, tone, type C } from "./pix.ts";
import { isLand, type G } from "./orbit-art.ts";
import { wordW, write } from "./towns-art.ts";

export const NR_W = 480;
export const NR_H = 260;
export type RoomView = { hour: number; w: string; city: string; gear: GearId[]; khz: number; on: number; tapes: number; sheets: number; pins: { x: number; y: number }[]; marks: number; cases: number; mail: boolean };
const DESK = 178;
export const roomSpots = {
  ascolto: { x: 176, y: 98, w: 148, h: 82 }, schede: { x: 20, y: 122, w: 98, h: 56 }, calendario: { x: 132, y: 22, w: 58, h: 62 }, carta: { x: 204, y: 16, w: 148, h: 76 }, tavolo: { x: 128, y: 190, w: 158, h: 54 }, archivio: { x: 392, y: 92, w: 80, h: 142 },
};
const PAPER = "#f2e8cc";

function base(v: RoomView): Pix {
  const s = new Pix(NR_W, NR_H), sk = skyAt(v.hour, v.w), night = sk.night, day = 1 - night;
  // carta da parati a rombi, con la striscia di legno
  for (let y = 0; y < DESK; y += 1) for (let x = 0; x < NR_W; x += 1) { const u = Math.abs(((x + 1200) % 22) - 11), q = Math.abs(((y + 1200) % 26) - 13), edge = Math.abs(u / 11 + q / 13 - 1); s.dot(x, y, tone("#46586a", (smooth(x, y, 26, 5) - 0.5) * 0.22 + (edge < 0.07 ? 0.16 : u < 2 && q < 2 ? 0.26 : 0))); }
  s.wood(0, 134, NR_W, DESK - 134, "#5a4034", { step: 15, vert: true, seed: 6 }), s.p(0, 131, NR_W, 3, "#8a6248"), s.p(0, 131, NR_W, 1, "#b88864"), s.p(0, 134, NR_W, 1, "#2e2018");
  // la finestra, con la persiana a mezz'asta e la città dietro
  s.box(18, 18, 98, 94, "#8a6a4c", 0.28), s.self = 255; s.fade(24, 24, 86, 52, sk.top, sk.mid, 6), s.fade(24, 70, 86, 36, sk.mid, sk.low, 4);
  if (night > 0.5 && !sk.grey) for (let i = 0; i < 44; i += 1) s.dot(24 + Math.floor(grain(i, 1, 9) * 86), 24 + Math.floor(grain(i, 2, 9) * 48), grain(i, 3, 9) > 0.75 ? "#ffffff" : "#7a88b8");
  for (let i = 0; i < 11; i += 1) { const h = 14 + (hash(`${v.city}:${i}`) % 26), x = 24 + i * 8, c = mix(sk.near, "#10162c", 0.45 + night * 0.35); s.p(x, 106 - h, Math.min(8, 110 - x), h, c); if (i % 4 === 1) s.p(x + 3, 98 - h, 1, 8, c); for (let a = 3; a < h - 3; a += 5) for (const b of [1, 4]) if (grain(i * 5 + b, a, 4) < 0.16 + night * 0.34) s.p(x + b, 106 - h + a, 2, 2, night > 0.4 ? "#ffcf74" : "#c8dcec"); }
  s.self = 0; s.p(65, 24, 4, 82, "#8a6a4c"), s.p(24, 62, 86, 3, "#8a6a4c"); for (let i = 0; i < 6; i += 1) s.p(24, 24 + i * 4, 86, 3, tone("#c8b898", -0.05 - i * 0.03)), s.p(24, 27 + i * 4, 86, 1, "#6a5c48"); s.p(14, 111, 106, 6, "#a07c58"), s.p(14, 111, 106, 1, "#d8b088");
  // il filo dell'antenna entra dalla finestra
  if (v.gear.includes("filo")) s.sag(112, 30, 206, 100, 10, "#1c1e28");
  // il calendario
  s.p(132, 24, 58, 60, "#3a2a22"), s.p(134, 22, 56, 60, PAPER), s.p(134, 22, 56, 12, "#a83a34"); for (let i = 0; i < 9; i += 1) s.p(138 + i * 6, 20, 2, 4, "#c8ccd8"); for (let r = 0; r < 5; r += 1) for (let c = 0; c < 7; c += 1) { const i = r * 7 + c; s.p(138 + c * 7, 38 + r * 8, 6, 7, i % 7 > 4 ? "#e0cfa8" : "#fbf5e4"); if (i < v.marks) s.disc(141 + c * 7, 41 + r * 8, 2, 2, i % 3 ? "#2a4a8a" : "#b8382e"); } s.p(142, 26, 40, 3, "#f0c8b8");
  // la carta del mondo, con gli spilli
  s.box(204, 16, 148, 76, "#6a4a30", 0.3); for (let y = 0; y < 68; y += 1) for (let x = 0; x < 140; x += 1) { const lon = (x / 140) * 360 - 180, lat = 82 - (y / 68) * 140, land = isLand(lon, lat); s.dot(208 + x, 20 + y, tone(land ? "#d8bc84" : "#7ea6b0", (smooth(x * 2, y * 2, 9, 3) - 0.5) * 0.24 + (x % 20 === 0 || y % 17 === 0 ? -0.1 : 0))); }
  for (const x of [278]) s.shade(x, 20, 2, 68, 0.86, 1); for (const q of v.pins.slice(0, 40)) { const X = 208 + q.x * 140, Y = 20 + q.y * 68; s.p(X, Y - 3, 1, 4, "#c8ccd8"), s.disc(X, Y - 4, 1, 1, "#e0402e"); }
  // il sughero con le schede appuntate
  s.box(20, 122, 98, 54, "#7a5436", 0.3); for (let y = 0; y < 46; y += 1) for (let x = 0; x < 90; x += 1) s.dot(24 + x, 126 + y, tone("#c0945c", (grain(x, y, 2) - 0.5) * 0.3)); for (let i = 0; i < Math.min(10, v.sheets); i += 1) { const x = 27 + (i % 5) * 17 + (hash(`f${i}`) % 3), y = 129 + Math.floor(i / 5) * 21 + (hash(`g${i}`) % 3); s.shade(x + 1, y + 1, 14, 17, 0.7, 1), s.p(x, y, 14, 16, i % 4 === 2 ? "#cfe0e4" : PAPER); for (let k = 0; k < 4; k += 1) s.p(x + 2, y + 4 + k * 3, 6 + (hash(`h${i}${k}`) % 5), 1, "#5a6a8a"); s.dot(x + 7, y + 1, i % 2 ? "#e0402e" : "#2a6ac8"); }
  // la scrivania
  s.wood(0, DESK, NR_W, NR_H - DESK, "#7c5236", { step: 21, seed: 3 }), s.p(0, DESK - 3, NR_W, 4, "#b0805a"), s.p(0, DESK + 1, NR_W, 2, "#3e2618");
  // lo schedario di metallo
  s.drop(434, 238, 48, 7, 0.5), s.box(392, 92, 80, 142, "#5a7068", 0.24); for (let i = 0; i < 4; i += 1) { const y = 98 + i * 34; s.box(397, y, 70, 30, "#6e867c", 0.2), s.p(420, y + 7, 24, 8, "#e8dcc0"), s.p(422, y + 10, 8 + (i * 5) % 12, 1, "#4a4438"), s.p(422, y + 19, 20, 3, "#c8ccd0"), s.p(422, y + 22, 20, 1, "#2a3a36"); } for (let i = 0; i < Math.min(12, Math.ceil(v.cases / 2)); i += 1) s.p(402 + i * 5, 88 - (i % 3), 4, 6 + (i % 3), i % 2 ? "#e0c890" : "#c89a5a");
  // la lampada
  const L = v.gear.includes("lampada"); s.p(344, 172, 26, 5, "#8a6a34"), s.p(344, 172, 26, 1, "#e0b860"), s.p(355, 132, 3, 40, "#b08a40"), s.p(355, 132, 1, 40, "#f0d080"); for (let j = 0; j < 13; j += 1) s.p(346 - j * 0.9, 118 + j, 21 + j * 1.8, 1, tone(L ? "#1e8a5a" : "#b87a3a", 0.4 - j * 0.06)); s.g(337, 131, 40, 2, "#fff2c0");
  // il ricevitore: pannello, scala, lo strumento, le manopole
  s.shade(172, 176, 158, 6, 0.55, 5), s.box(176, 104, 148, 74, "#4a5460", 0.3), s.p(180, 108, 140, 66, "#5c6876"); for (let i = 0; i < 4; i += 1) s.disc(183 + (i % 2) * 134, 111 + (i >> 1) * 60, 1, 1, "#c8d0dc"); s.box(188, 112, 90, 28, "#1c2028", 0.3), s.box(284, 112, 32, 28, "#1c2028", 0.3);
  for (const [x, r] of [[204, 13], [262, 10]] as const) s.disc(x, 157, r, r, "#22262e"), s.disc(x - 1, 156, r - 2, r - 2, "#3c4450"), s.ring(x, 157, r - 1, r - 1, "#7a8494"), s.disc(x - 1, 156, 3, 3, "#a8b2c0"); for (let i = 0; i < 5; i += 1) s.p(224 + i * 6, 150, 3, 9, "#c8d0dc"), s.p(224 + i * 6, 157, 3, 3, "#6a7484"); for (let i = 0; i < 9; i += 1) for (let j = 0; j < 4; j += 1) s.disc(283 + i * 4, 150 + j * 5, 1, 1, "#22262e");
  // registratori a bobine
  const T = v.gear.includes("nastri") ? 2 : 1; for (let i = 0; i < T; i += 1) { const y = 146 - i * 40; s.box(120, y, 50, 32, i ? "#6a5a4a" : "#3e4a58", 0.28), s.p(124, y + 24, 42, 5, "#22262e"), s.p(126, y + 25, 8, 3, "#e8dcc0"), s.p(138, y + 25, 4, 3, "#d8483a"); }
  // cuffie, tazza, fogli, matita, orologio campione
  if (v.gear.includes("cuffie")) s.ring(312, 196, 13, 10, "#22242c"), s.ring(312, 196, 12, 9, "#3c404c"), s.disc(300, 202, 5, 6, "#2a2c36"), s.disc(324, 202, 5, 6, "#2a2c36"), s.disc(300, 202, 3, 4, "#8a5a44"), s.disc(324, 202, 3, 4, "#8a5a44"), s.sag(324, 207, 380, 198, 14, "#1c1e26");
  s.drop(96, 224, 18, 5, 0.5), s.cyl(84, 200, 24, 24, "#c8563c"), s.disc(96, 200, 11, 3, "#7a2e20"), s.disc(96, 200, 9, 2, "#3a2014"), s.ring(110, 211, 5, 6, "#c8563c");
  for (const [x, y, w, k] of [[196, 196, 74, 1], [140, 192, 72, 0]] as const) { s.shade(x + 3, y + 3, w, 44, 0.7, 3); for (let j = 0; j < 44; j += 1) s.p(x - Math.floor(j * 0.2), y + j, w + Math.floor(j * 0.12), 1, j % 8 === 7 ? "#a8bccc" : PAPER); if (!k) for (let r = 0; r < Math.min(5, v.sheets); r += 1) for (let c = 0; c < 5; c += 1) s.p(x + 5 + c * 12 - r * 1.6, y + 4 + r * 8, 9, 2, "#2e3e6e"), s.dot(x + 7 + c * 12 - r * 1.6, y + 4 + r * 8, PAPER); }
  s.line(222, 236, 250, 214, "#e8b030", 3), s.line(249, 214, 254, 210, "#f0d8b0", 2), s.dot(255, 209, "#22242c");
  if (v.gear.includes("orologio")) s.box(284, 158, 0, 0, "#000000"), s.box(334, 200, 42, 22, "#2e3440", 0.3), s.p(338, 204, 34, 12, "#0c1410");
  if (v.gear.includes("telaio")) { s.line(372, 26, 390, 48, "#c89a5a", 2), s.line(390, 48, 372, 70, "#c89a5a", 2), s.line(372, 70, 354, 48, "#c89a5a", 2), s.line(354, 48, 372, 26, "#c89a5a", 2), s.p(371, 26, 2, 92, "#8a6438"); for (let i = 1; i < 4; i += 1) s.line(372, 26 + i * 3, 390 - i * 3, 48, "#d87a3a", 1), s.line(372, 70 - i * 3, 354 + i * 3, 48, "#d87a3a", 1); }
  if (v.gear.includes("bussola")) s.disc(414, 80, 0, 0, "#000000"), s.disc(66, 206, 13, 6, "#5a3a22"), s.disc(66, 203, 13, 6, "#c89a4a"), s.disc(66, 203, 10, 4, "#f0e4c0"), s.line(60, 204, 72, 202, "#c83a2e", 1);
  if (v.gear.includes("preselettore")) s.box(284, 92, 40, 12, "#7a8a6a", 0.3), s.disc(292, 98, 3, 3, "#22262e"), s.disc(304, 98, 3, 3, "#22262e"), s.p(311, 95, 9, 5, "#f0c860");
  if (v.gear.includes("terra")) s.p(8, 176, 7, 10, "#d8d0b8"), s.p(10, 179, 3, 4, "#4a8a4a"), s.line(12, 184, 26, 214, "#5aa85a", 2), s.line(26, 214, 60, 226, "#5aa85a", 2), s.p(9, 177, 2, 1, "#f4f0e0");
  // luci
  s.ambient(mix("#4a5688", "#d4d4d0", day), 0.62 + day * 0.24, mix("#4a4668", "#b8a898", day), 0.56 + day * 0.18);
  const warm = L ? "#e8f0b0" : "#ffc880"; s.lamp(357, 142, 170, warm, 1.15 - day * 0.55, 0.8), s.cone(357, 133, 236, 18, 100, warm, 0.45 - day * 0.2), s.lamp(150, 190, 170, "#ffc890", 0.42 - day * 0.3, 0.8), s.lamp(233, 126, 110, "#ffb860", 0.65 - day * 0.4, 0.7), s.lamp(66, 66, 120, mix("#5a78d8", "#fff2dc", day), 0.34 + day * 0.5), s.lamp(434, 120, 90, "#a8b8d8", 0.24);
  s.shade(0, 0, NR_W, 14, 0.75, 12), s.develop(8);
  return s;
}
const reel = (s: Pix, x: number, y: number, r: number, a: number, on: boolean) => { s.disc(x, y, r, r, "#c8ccd4"), s.disc(x, y, r - 2, r - 2, "#4a3428"), s.disc(x, y, 3, 3, "#e8ecf4"); for (let i = 0; i < 3; i += 1) { const q = a + (i * Math.PI * 2) / 3; s.line(x + Math.cos(q) * 3, y + Math.sin(q) * 3, x + Math.cos(q) * (r - 2), y + Math.sin(q) * (r - 2), on ? "#e8ecf4" : "#98a0ac", 1); } };
let memo: { key: string; s: Pix } | null = null;
export function drawRoom(g: G, v: RoomView, t: number) {
  const key = JSON.stringify([Math.round(v.hour * 2), v.w, v.city, v.gear, Math.min(10, v.sheets), Math.min(35, v.marks), v.pins, Math.ceil(v.cases / 2)]), s = memo?.key === key ? memo.s : (memo = { key, s: base(v) }).s;
  s.begin(), (s.self = 255);
  // la pioggia e la neve ai vetri
  if (v.w === "pioggia" || v.w === "temporale" || v.w === "neve") for (let i = 0; i < 34; i += 1) { const x = 25 + ((i * 37) % 84), y = 50 + ((t / (v.w === "neve" ? 60 : 9) + i * 23) % 54); if (Math.abs(x - 67) > 2 && Math.abs(y - 63) > 2) v.w === "neve" ? s.dot(x, y, "#f4f8ff") : s.p(x, y, 1, 3, "#a8c4e0"); }
  // la scala parlante
  s.p(191, 115, 84, 22, "#f0b850"); for (let i = 0; i < 84; i += 1) for (const j of [0, 21]) s.dot(191 + i, 115 + j, "#c87a24"); for (let i = 0; i < 16; i += 1) s.p(194 + i * 5, 128, 1, i % 5 ? 3 : 6, "#5a3410"); const X = 194 + ((v.khz - 3000) / 15000) * 77; s.p(X, 116, 1, 20, "#d02a1c"); const w = String(v.khz); s.p(232 - wordW(w) / 2 - 1, 117, wordW(w) + 2, 8, "#ffd884"), write(s, Math.round(232 - wordW(w) / 2), 118, w, "#4a2408");
  // lo strumento del segnale
  s.p(287, 115, 26, 22, "#e8f0d0"); for (let i = 0; i < 7; i += 1) s.dot(289 + i * 4, 119 + Math.abs(i - 3), i > 4 ? "#d02a1c" : "#3a4030"); const a = -2.3 + (v.on ? 1 + Math.sin(t / 170) * 0.28 + Math.sin(t / 61) * 0.14 : 0.16 + Math.sin(t / 420) * 0.08); s.line(300, 136, 300 + Math.cos(a) * 17, 136 + Math.sin(a) * 17, "#2a2020", 1);
  // le bobine girano quando c'è un appuntamento in lista
  const T = v.gear.includes("nastri") ? 2 : 1; for (let i = 0; i < T; i += 1) { const y = 157 - i * 40, on = v.tapes > i, q = on ? t / 420 : 0.4; reel(s, 134, y, 9, q, on), reel(s, 157, y, 9, q * 1.3, on), on && Math.floor(t / 600) % 2 && s.p(146, y + 14, 3, 3, "#ff5040"); }
  if (v.gear.includes("orologio")) { const m = Math.floor(v.hour * 60) % 1440, tx = `${String(Math.floor(m / 60)).padStart(2, "0")}${Math.floor(t / 500) % 2 ? ":" : " "}${String(m % 60).padStart(2, "0")}`; write(s, 342, 207, tx, "#5affa0"); }
  // il vapore della tazza
  for (let i = 0; i < 3; i += 1) { const q = (t / 1900 + i / 3) % 1; s.fogDisc(93 + i * 3 + Math.sin(t / 500 + i * 2) * 3, 196 - q * 24, 3 + q * 4, "#c8d0e0", 0.3 * (1 - q)); }
  if (v.mail) { const b = Math.sin(t / 300) > 0; s.p(404, 82, 14, 9, "#fff8e0"), s.line(404, 82, 411, 87, "#a89878", 1), s.line(417, 82, 411, 87, "#a89878", 1), b && s.disc(418, 82, 2, 2, "#ff5a4a"); }
  s.self = 0, s.flush(g);
}
/** Gli attrezzi, uno per uno. */
export const NG_W = 56;
export const NG_H = 44;
export function drawTool(g: G, id: string) {
  const [k, own] = id.split("|") as [GearId, string], s = new Pix(NG_W, NG_H); s.self = 255; const on = own === "1";
  for (let y = 0; y < NG_H; y += 1) for (let x = 0; x < NG_W; x += 1) s.dot(x, y, y > 36 ? tone("#5a3e2c", (grain(x >> 2, y, 3) - 0.5) * 0.3) : tone(on ? "#2c4250" : "#1c2438", Math.floor((0.2 - y / 90 + (bayer(x, y) - 0.5) * 0.12) * 8) / 8));
  const D: Record<GearId, () => void> = {
    filo: () => { for (let i = 0; i < 6; i += 1) s.ring(28, 24, 13 - i, 11 - i, i % 2 ? "#e08a4a" : "#a85a28"); s.line(38, 30, 50, 12, "#e08a4a", 1), s.disc(50, 11, 2, 2, "#f4f0e4"); },
    telaio: () => { for (let i = 0; i < 4; i += 1) s.line(28, 4 + i * 2, 42 - i * 2, 18, "#e08a4a", 1), s.line(42 - i * 2, 18, 28, 32 - i * 2, "#e08a4a", 1), s.line(28, 32 - i * 2, 14 + i * 2, 18, "#e08a4a", 1), s.line(14 + i * 2, 18, 28, 4 + i * 2, "#e08a4a", 1); s.p(27, 4, 3, 32, "#a87a48"), s.box(19, 34, 19, 5, "#7a5434", 0.3); },
    preselettore: () => { s.box(9, 14, 38, 23, "#7a8c68", 0.3), s.disc(18, 26, 6, 6, "#22262e"), s.disc(18, 26, 3, 3, "#c8d0dc"), s.p(28, 18, 15, 9, "#ffd070"), s.line(34, 26, 38, 19, "#c8301c", 1), s.disc(31, 32, 2, 2, "#22262e"), s.disc(39, 32, 2, 2, "#22262e"); },
    cuffie: () => { (() => { for (let i = 0; i <= 40; i += 1) { const q = Math.PI + (i / 40) * Math.PI; s.p(28 + Math.cos(q) * 14, 22 + Math.sin(q) * 15, 2, 2, "#22242c"), s.dot(28 + Math.cos(q) * 13, 22 + Math.sin(q) * 14, "#8a92a4"); } })(), s.box(10, 20, 8, 15, "#3a3c48", 0.3), s.box(38, 20, 8, 15, "#3a3c48", 0.3), s.p(17, 22, 3, 11, "#a8684a"), s.p(36, 22, 3, 11, "#a8684a"); },
    nastri: () => { s.box(7, 8, 42, 29, "#4a5666", 0.3); reel(s, 18, 19, 9, 0.5, true), reel(s, 38, 19, 9, 1.4, true), s.p(11, 31, 34, 4, "#1c2028"), s.p(13, 32, 5, 2, "#ff5040"), s.p(20, 32, 5, 2, "#e8dcc0"); },
    orologio: () => { s.box(8, 13, 40, 24, "#3a4250", 0.3), s.p(12, 17, 32, 11, "#0c1812"), write(s, 14, 20, "21:00", "#5affa0"), s.p(13, 31, 6, 3, "#c8d0dc"), s.p(22, 31, 6, 3, "#c8d0dc"), s.p(37, 31, 6, 3, "#d8483a"); },
    bussola: () => { s.disc(28, 25, 17, 11, "#6a4426"), s.disc(28, 22, 17, 11, "#c89a4a"), s.disc(28, 22, 13, 8, "#f0e6c8"); for (let i = 0; i < 12; i += 1) s.dot(28 + Math.cos(i * 0.5236) * 11, 22 + Math.sin(i * 0.5236) * 6, "#3a2a1a"); s.line(20, 25, 28, 22, "#e8ecf4", 1), s.line(28, 22, 37, 18, "#d0301c", 2); },
    terra: () => { s.p(10, 27, 36, 10, "#5a7a3a"), s.p(10, 27, 36, 2, "#8ab058"), s.p(26, 9, 4, 24, "#c8d0dc"), s.p(26, 9, 1, 24, "#ffffff"), s.box(23, 11, 10, 5, "#d8a84a", 0.3), s.sag(32, 13, 50, 7, 7, "#4ac05a"); },
    lampada: () => { s.p(20, 33, 17, 4, "#c89a4a"), s.p(27, 20, 3, 14, "#e0b860"); for (let j = 0; j < 11; j += 1) s.p(16 - j * 0.6, 9 + j, 24 + j * 1.2, 1, tone("#1e9a62", 0.42 - j * 0.07)); s.p(12, 20, 32, 2, "#fff4c0"), s.dot(37, 25, "#e0b860"), s.p(37, 21, 1, 4, "#e0b860"); },
  };
  D[k]?.(); if (!on) for (let y = 0; y < NG_H; y += 1) for (let x = 0; x < NG_W; x += 1) if ((x + y) % 2) s.veil(x, y, 1, 1, "#10162a", 0.35);
  s.develop(0), s.begin(), s.flush(g);
}
export type { C };
