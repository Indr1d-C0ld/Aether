// Il centralino, disegnato: la stanza con il quadro delle spine (telefono, parete, luce e compagnia scelti da chi gioca, gli attrezzi
// che si vedono crescere), la telefonata a due metà con il filo in mezzo, il quadro del turno, le icone di voci, scopi e destinazioni.
import type { Face } from "../../shared/crowd.ts";
import { AIMS, DESKS, DESK_IDS, MASKS, SLOTS, type AimId, type BeatKind, type CallView, type CallsView, type DeskId, type Kit, type MaskId, type Mood, type SceneId, type SetKey, type ShiftSpec } from "../../shared/calls.ts";
import { sculpt } from "./blob.ts";
import { cat, closeUp, person, under } from "./folk-art.ts";
import { town } from "./onair-art.ts";
import { grain, mix, Pix, rnd, skyAt, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const ROOM_W = 480;
export const ROOM_H = 190;
const F = 132;
export type RoomView = { setup: Record<SetKey, string>; kit: Kit; hour: number; sky: string; open: boolean; rings: number; live: boolean; tapped: boolean; hush: boolean };
export const roomOf = (v: CallsView): RoomView => ({ setup: v.setup, kit: v.kit, hour: v.hour, sky: v.sky, open: v.open, rings: v.rings.length, live: Boolean(v.call), tapped: Boolean(v.tapped), hush: v.hush > v.now });
/** Dove si tocca. */
export const ROOM_SPOTS = { quadro: { x: 146, y: 14, w: 196, h: 92 }, telefono: { x: 366, y: 84, w: 44, h: 32 }, parete: { x: 18, y: 16, w: 106, h: 74 }, nastro: { x: 414, y: 84, w: 48, h: 32 }, finestra: { x: 366, y: 14, w: 90, h: 60 }, linea: { x: 126, y: 20, w: 20, h: 92 } } as const;
export type RoomSpot = keyof typeof ROOM_SPOTS;
const WIN = { x: 372, y: 18, w: 78, h: 52 };
const BD = { x: 150, y: 14, w: 188, h: 92 };
export const GLOW: Record<string, C> = { neon: "#d8e8ff", verde: "#a8ffb0", spie: "#ffb060", carta: "#ffd0a0", insegna: "#ff9ac8" };
const jack = (i: number) => ({ x: BD.x + 14 + (i % 16) * 10.6, y: BD.y + 34 + Math.floor(i / 16) * 11 });
const lampAt = (i: number) => ({ x: BD.x + 14 + (i % 16) * 10.6, y: BD.y + 12 + Math.floor(i / 16) * 8 });

const WALL: Record<string, (s: Pix) => void> = {
  mappa: (s) => {
    s.box(20, 18, 102, 70, "#8a5a38", 0.3), s.p(23, 21, 96, 64, "#e8dcb8"), s.p(23, 21, 96, 1, "#fff8dc");
    const r = rnd(5);
    for (let k = 0; k < 4; k += 1) sculpt(s, [{ x: 38 + k * 22, y: 38 + (k % 2) * 22, rx: 13, ry: 9, c: "#b8c898" }, { x: 46 + k * 20, y: 44 + (k % 2) * 14, rx: 8, ry: 6, c: "#b8c898" }], { line: 0.2, k: 0.4 });
    const pt = Array.from({ length: 13 }, () => [30 + r() * 82, 28 + r() * 50] as const);
    pt.forEach(([x, y], i) => { const [a, b] = pt[(i + 1) % 13]!; s.line(x, y, a, b, ["#c83a3a", "#2a6ac8", "#1a1a2a"][i % 3]!); });
    for (const [x, y] of pt) s.disc(x, y, 1.6, 1.6, "#ffd23d"), s.dot(x, y, "#8a1c1c");
  },
  piastrelle: (s) => { for (let y = 14; y < 104; y += 9) for (let x = 0; x < 146; x += 9) { const c = tone("#5a9a84", (grain(x, y, 3) - 0.5) * 0.18); s.p(x, y, 8, 8, c), s.p(x, y, 8, 1, tone(c, 0.3)), s.p(x, y, 1, 8, tone(c, 0.18)), s.p(x + 8, y, 1, 9, "#2a4a42"), s.p(x, y + 8, 9, 1, "#2a4a42"); } s.p(0, 104, 146, 3, "#d8c890"), s.p(0, 104, 146, 1, "#fff4c8"); },
  orologi: (s) => { for (let i = 0; i < 6; i += 1) { const [x, y] = [36 + (i % 3) * 34, 36 + Math.floor(i / 3) * 34]; s.disc(x, y, 13, 13, ["#c83a4a", "#2a6ac8", "#d8a030", "#2a8a5a", "#7a4ac8", "#c86a2a"][i]!), s.disc(x, y, 11, 11, "#f4eedc"), s.disc(x - 1, y - 1, 9, 9, "#fffaf0"); for (let k = 0; k < 12; k += 1) s.dot(x + Math.cos(k / 1.91) * 9.4, y + Math.sin(k / 1.91) * 9.4, "#3a3440"); s.p(x - 8, y + 15, 17, 3, "#2a2632"), s.p(x - 6, y + 16, 13, 1, "#d8c890"); } },
  rubriche: (s) => { for (let j = 0; j < 4; j += 1) { s.wood(16, 36 + j * 20, 110, 3, "#8a5a38", { step: 3, seed: j }); let x = 18; const r = rnd(j + 40); while (x < 118) { const w = 5 + Math.floor(r() * 6), h = 13 + Math.floor(r() * 4), c = ["#e8b830", "#d8d0b0", "#c85a3a", "#4a7a9a", "#e8d870", "#6a8a5a"][Math.floor(r() * 6)]!; s.box(x, 36 + j * 20 - h, w, h, c, 0.3), s.p(x + 1, 40 + j * 20 - h, w - 2, 2, tone(c, 0.4)), (x += w + (r() < 0.12 ? 5 : 0)); } } },
  murale: (s) => { s.p(12, 14, 118, 82, "#2a3a6a"); for (let i = 0; i < 9; i += 1) { const [x, y] = [26 + (i % 3) * 38, 28 + Math.floor(i / 3) * 26], c = ["#ff5a7a", "#ffd23d", "#4affc8", "#ff8a4a", "#8a7aff", "#ff5ac8", "#4ad8ff", "#b8ff5a", "#fff0c8"][i]!; const u = i % 2 ? 1 : -1; for (let k = -9; k <= 9; k += 1) s.p(x + k, y + (Math.abs(k) > 5 ? 3 : 0) * u, 2, 4, c); s.p(x - 10, y + 2 * u, 5, 6, c), s.p(x + 6, y + 2 * u, 5, 6, c), s.p(x - 8, y - 1, 14, 1, "#ffffff"); for (let k = 0; k < 9; k += 1) s.dot(x + 11 + k, y + 5 + Math.sin(k * 1.4) * 2, c); } },
};
const PHONE: Record<string, [body: C, lit: C, dial: C]> = { nero: ["#24222e", "#6a6880", "#d8d0c0"], rosso: ["#c82a34", "#ff8a80", "#fff0e0"], crema: ["#dccfa8", "#fff8e0", "#7a5a38"], trasparente: ["#8ac8d8", "#e8ffff", "#ff5ac8"], ottone: ["#b8863c", "#ffe8a0", "#fff8e8"] };
function phone(s: Pix, x: number, y: number, id: string, up = false) {
  const [b, l, d] = PHONE[id] ?? PHONE.nero!;
  s.box(x, y + 9, 26, 12, b, 0.32), s.p(x + 3, y + 6, 20, 3, b), s.p(x + 3, y + 6, 20, 1, l), s.disc(x + 13, y + 14, 5, 5, d), s.disc(x + 13, y + 14, 2, 2, b);
  for (let i = 0; i < 8; i += 1) s.dot(x + 13 + Math.cos(i / 1.27) * 3.6, y + 14 + Math.sin(i / 1.27) * 3.6, "#1a1620");
  if (!up) s.p(x - 2, y + 1, 30, 4, b), s.p(x - 2, y + 1, 30, 1, l), s.p(x - 3, y + 3, 7, 5, b), s.p(x + 22, y + 3, 7, 5, b), s.p(x - 3, y + 3, 6, 1, l);
  if (id === "crema") s.box(x + 28, y + 12, 10, 9, "#8a3a3a", 0.3), s.p(x + 30, y + 14, 6, 1, "#ffe8a0");
  if (id === "trasparente") s.dot(x + 4, y + 17, "#ffd23d"), s.dot(x + 6, y + 18, "#4affa0"), s.dot(x + 21, y + 17, "#ff5a5a"), s.line(x + 3, y + 12, x + 7, y + 18, "#ff5ac8");
}
function tape(s: Pix, x: number, y: number, lv: number) {
  if (!lv) return s.p(x + 8, y + 14, 16, 7, "#f0e8d0"), s.p(x + 8, y + 14, 16, 1, "#ffffff"), s.p(x + 10, y + 17, 10, 1, "#8a80a0"), s.line(x + 20, y + 18, x + 29, y + 11, "#e8a030");
  const w = [0, 24, 34, 44][lv]!, h = [0, 13, 22, 28][lv]!;
  s.box(x, y + 21 - h, w, h, lv === 1 ? "#4a4e60" : lv === 2 ? "#8a8478" : "#b0a890", 0.3), s.p(x, y + 21 - h, w, 1, "#e8e4d8");
  if (lv === 1) s.p(x + 4, y + 11, 16, 5, "#d8c890"), s.disc(x + 8, y + 13, 1.6, 1.6, "#1a1620"), s.disc(x + 16, y + 13, 1.6, 1.6, "#1a1620"), s.p(x + 3, y + 18, 18, 1, "#8a8ea4");
  else { for (const X of [x + w * 0.28, x + w * 0.72]) s.disc(X, y + 28 - h, 6, 6, "#d8dce8"), s.disc(X, y + 28 - h, 5, 5, "#5a3a28"), s.disc(X, y + 28 - h, 2, 2, "#e8ecf4"); s.p(x + 3, y + 16, w - 6, 3, "#2a2832"); if (lv === 3) for (let i = 0; i < 4; i += 1) s.p(x + 4 + i * 10, y + 9, 7, 5, "#fff0c0"), s.line(x + 7 + i * 10, y + 13, x + 9 + i * 10, y + 10, "#c82a2a"); }
}
const PALS: Record<string, (s: Pix, t: number) => void> = {
  nessuno: () => {},
  gatto: (s, t) => cat(s, 306, 14, "#d88a4a", Math.floor(t / 9000) % 3 !== 0, Math.sin(t / 520)),
  felce: (s) => { s.box(350, 104, 14, 12, "#b85a3a", 0.3), s.p(349, 104, 16, 2, "#e89070"); const r = rnd(4); for (let i = 0; i < 11; i += 1) { const a = -0.2 - (i / 10) * 2.7, l = 14 + r() * 9; for (let k = 2; k < l; k += 1) { const [x, y] = [357 + Math.cos(a) * k, 103 + Math.sin(a) * k + (k * k) / 46]; s.dot(x, y, "#2a7a3a"), s.p(x - 1, y + 1, 1, 1, "#5ac86a"), k % 2 && s.p(x + 1, y - 1, 1, 1, "#8ae88a"); } } },
  pesce: (s, t) => { s.disc(357, 107, 9, 9, "#a8e0f0"), s.disc(357, 108, 7.6, 7.6, "#4a9ac8"), s.p(350, 101, 14, 1, "#e8ffff"), s.p(351, 112, 12, 3, "#e8c880"); const x = 357 + Math.sin(t / 900) * 4, d = Math.cos(t / 900) > 0 ? 1 : -1; s.self = 200, s.p(x - 2, 106, 5, 3, "#ff8a2a"), s.p(x - 4 * d, 105, 2, 5, "#ffb060"), s.dot(x + 2 * d, 106, "#1a1420"), (s.self = 0); s.dot(355, 103 - ((t / 300) % 3), "#ffffff"), s.p(351, 103, 2, 4, "#e8ffff"); },
  pappagallo: (s, t) => { const b = Math.sin(t / 260) > 0.7 ? 1 : 0; s.p(132, 34, 1, 40, "#c8ccd8"), s.p(124, 62, 17, 2, "#a87840"); sculpt(s, [{ x: 132, y: 52, rx: 5, ry: 8, a: 0.15, c: "#3ac86a" }, { x: 133, y: 43 + b, rx: 4, ry: 4, z: 2, c: "#3ac86a" }, { x: 136, y: 54, rx: 2.4, ry: 6, a: 0.2, z: 3, c: "#ffd23d" }, { x: 131, y: 67, rx: 1.6, ry: 6, c: "#2a6ae8" }], { line: 0.4 }); s.p(136, 42 + b, 3, 3, "#ffb03a"), s.dot(134, 42 + b, "#1a1420"); },
};
function board(s: Pix) {
  const { x, y, w, h } = BD;
  s.veil(x + 3, y + 4, w + 4, h + 4, "#04060c", 0.45);
  s.wood(x - 4, y - 6, w + 8, h + 8, "#7a4a2c", { step: 9, seed: 3 }), s.p(x - 4, y - 6, w + 8, 1, "#d89a68"), s.p(x - 4, y - 6, 1, h + 8, "#b07848"), s.p(x + w + 3, y - 6, 1, h + 8, "#2a160c");
  s.p(x + 4, y + 2, w - 8, h - 8, "#1e1c28"), s.p(x + 4, y + 2, w - 8, 1, "#0a0a10"), s.p(x + 4, y + h - 7, w - 8, 1, "#4a485c");
  for (let i = 0; i < 32; i += 1) { const l = lampAt(i); s.disc(l.x, l.y, 2.4, 2.4, "#8a7a50"), s.disc(l.x, l.y, 1.5, 1.5, "#4a3c2c"); }
  s.p(x + 8, y + 27, w - 16, 1, "#b8863c");
  for (let i = 0; i < 64; i += 1) { const j = jack(i); s.disc(j.x, j.y, 2.8, 2.8, "#b8863c"), s.dot(j.x - 1, j.y - 2, "#ffe8a0"), s.disc(j.x, j.y, 1.4, 1.4, "#08070c"), s.p(j.x - 3, j.y + 4, 6, 1, i % 16 === 5 || i % 16 === 11 ? "#c83a3a" : "#8a8698"); }
  // il ripiano inclinato con le spine
  s.wood(x - 8, y + h, w + 16, 9, "#9a6238", { step: 9, seed: 8 }), s.p(x - 8, y + h, w + 16, 1, "#f0b880"), s.p(x - 8, y + h + 9, w + 16, 3, "#3a2012");
  for (let i = 0; i < 14; i += 1) { const X = x + 6 + i * 13; s.p(X, y + h - 5, 4, 7, "#c8ccd8"), s.p(X, y + h - 5, 1, 7, "#ffffff"), s.p(X + 1, y + h - 8, 2, 3, "#e0b050"), s.p(X, y + h + 1, 4, 2, ["#c83a3a", "#2a8a5a", "#d8a030"][i % 3]!); }
  for (const dx of [-4, w - 6]) s.wood(x + dx, y + h + 12, 10, 34, "#6a3e24", { step: 10, seed: dx + 9 }), s.p(x + dx, y + h + 12, 1, 34, "#a87048");
  s.p(x + 6, y + h + 12, w - 12, 18, "#1a100c");
}
const made = new Map<string, Pix>();
function build(v: RoomView): Pix {
  const s = new Pix(ROOM_W, ROOM_H);
  const sky = skyAt(v.hour, v.sky);
  const n = sky.night;
  s.plaster(0, 0, ROOM_W, F, "#7a7488", 0.09, 4);
  s.p(0, 100, ROOM_W, F - 100, "#4a5a6a"); for (let x = 0; x < ROOM_W; x += 20) s.p(x, 102, 1, F - 102, "#2e3a48"), s.p(x + 1, 102, 1, F - 102, "#6a7c8e");
  s.p(0, 98, ROOM_W, 3, "#8a9aa8"), s.p(0, 98, ROOM_W, 1, "#c8d8e4"), s.p(0, F - 5, ROOM_W, 5, "#2a3440"), s.p(0, F - 5, ROOM_W, 1, "#5a6a7a");
  s.tiles(0, F, ROOM_W, ROOM_H - F, "#8a7a6a", { s: 14, t: 8, gap: "#4a4038", alt: "#5a6068", seed: 2, shine: true });
  for (const [y, c] of [[2, "#8a5a4a"], [8, "#5a7a88"]] as const) s.tube(0, y, ROOM_W, 5, c); for (const x of [60, 252, 420]) s.box(x, 0, 6, 14, "#a8a0a0", 0.3);
  WALL[v.setup.parete]?.(s);
  // la finestra sulla strada
  town(s, WIN.x, WIN.y, WIN.w, WIN.h, sky, 31);
  s.box(WIN.x - 5, WIN.y - 5, WIN.w + 10, 5, "#c8c0b0", 0.3), s.box(WIN.x - 5, WIN.y, 5, WIN.h, "#c8c0b0", 0.3), s.box(WIN.x + WIN.w, WIN.y, 5, WIN.h, "#a8a090", 0.3), s.box(WIN.x - 8, WIN.y + WIN.h, WIN.w + 16, 5, "#d8d0c0", 0.3), s.p(WIN.x + 38, WIN.y, 2, WIN.h, "#c8c0b0"), s.p(WIN.x, WIN.y + 20, WIN.w, 2, "#c8c0b0");
  // la cassetta della linea: più giri, più cavi
  s.box(128, 76, 14, 24, "#6a7484", 0.3), s.p(131, 80, 8, 3, "#e8d870"); for (let i = 0; i <= v.kit.linea * 2 + 1; i += 1) for (let y = 13; y < 76; y += 1) s.p(129 + i * 1.6 + Math.sin(y / (9 + i) + i) * 1.4, y, 1, 1, ["#c83a3a", "#1a1a24", "#d8a030", "#2a7ac8", "#3aa86a", "#e8e0d0", "#8a4ac8", "#1a1a24"][i % 8]!);
  board(s);
  // il tavolino con il telefono e il registratore
  s.wood(364, 114, 104, 5, "#8a5a38", { step: 5, seed: 6 }), s.p(364, 114, 104, 1, "#d8a070"), s.p(364, 119, 104, 2, "#2a160c"); for (const x of [368, 458]) s.p(x, 121, 5, 38, "#6a4026"), s.p(x, 121, 1, 38, "#a87048");
  s.wood(376, 136, 80, 4, "#6a4026", { step: 4, seed: 2 }); for (let i = 0; i < 6; i += 1) s.box(378 + i * 12, 124 + (i % 2), 10, 12 - (i % 2), ["#e8b830", "#d8d0b0", "#c85a3a", "#4a7a9a", "#e8d870", "#6a8a5a"][i]!, 0.3);
  phone(s, 372, 93, v.setup.telefono!), tape(s, 416, 93, v.kit.nastro);
  // i rumori di fondo: nastri su una mensola, poi la valigia
  s.wood(16, 118, 92, 4, "#8a5a38", { step: 4, seed: 9 }), s.p(16, 118, 92, 1, "#d8a070"); for (const x of [20, 100]) s.p(x, 122, 4, 32, "#5a3a24");
  for (let i = 0; i < 2 + v.kit.rumori * 3; i += 1) { const x = 20 + i * 7; s.disc(x + 4, 111, 6, 6, i % 2 ? "#c8ccd8" : "#a8a0b8"), s.disc(x + 4, 111, 4, 4, ["#5a3a28", "#8a3a3a", "#2a5a7a"][i % 3]!), s.disc(x + 4, 111, 1.4, 1.4, "#ffffff"); }
  if (v.kit.rumori >= 3) { s.box(30, 136, 60, 24, "#7a4a3a", 0.3), s.p(30, 147, 60, 1, "#2a1610"), s.p(52, 131, 16, 3, "#c8a060"), s.p(52, 131, 2, 5, "#c8a060"), s.p(66, 131, 2, 5, "#c8a060"); for (const x of [34, 82]) s.p(x, 144, 5, 6, "#e0c070"); s.p(40, 140, 10, 5, "#4ad8ff"), s.p(72, 152, 8, 5, "#ffd23d"); }
  // la cuffia di riserva, e l'oscilloscopio con quella migliore
  if (v.kit.cuffia >= 2) s.box(318, 88, 18, 16, "#8a8478", 0.3), s.p(320, 90, 14, 9, "#0c2a1c");
  // la luce
  const L = v.setup.luce!;
  if (L === "neon" || L === "spie") s.box(196, 0, 92, 4, "#c8ccd8", 0.3), s.g(200, 3, 84, 2, L === "neon" ? "#ffffff" : "#4a4e5c");
  if (L === "verde") s.p(346, 86, 2, 28, "#b8863c"), s.p(341, 112, 12, 2, "#e0b050"), s.p(337, 80, 20, 6, "#2a9a5a"), s.p(337, 80, 20, 1, "#a8ffc8"), s.g(339, 86, 16, 1, "#fff8c0");
  if (L === "carta") for (const [x, y, c] of [[70, 22, "#ffb070"], [146, 14, "#ffe0a0"], [352, 16, "#ff9a8a"]] as const) { s.p(x, 0, 1, y - 8, "#2a2430"); s.self = 220; for (let j = -8; j <= 8; j += 1) { const w = Math.sqrt(64 - j * j) * 1.2 + 1; s.p(x - w, y + j, w * 2, 1, j % 3 ? c : tone(c, -0.2)); } s.self = 0; }
  if (L === "insegna") { s.box(196, -2, 92, 13, "#3a1a3a", 0.3); s.self = 255; s.p(200, 1, 84, 7, "#ff5a9a"); for (let i = 0; i < 9; i += 1) s.p(204 + i * 9, 2, 5, 2, "#fff0f8"), s.p(203 + i * 9, 3, 2, 3, "#fff0f8"), s.p(208 + i * 9, 3, 2, 3, "#fff0f8"); s.self = 0; }
  // la sedia
  under(s, 236, 177, 22, 0.5), s.p(233, 163, 4, 10, "#8a929e"), s.p(233, 163, 1, 10, "#d8dce4"); for (const d of [-14, -7, 0, 7, 14]) s.line(235, 171, 235 + d, 175, "#6a727e"), s.p(234 + d, 175, 3, 2, "#2a2630");
  s.box(222, 158, 28, 6, "#c84a4a", 0.3), s.p(224, 158, 24, 1, "#f08a7a"), s.box(218, 137, 6, 20, "#c84a4a", 0.3), s.p(219, 139, 1, 16, "#f08a7a"), s.p(220, 155, 3, 6, "#6a727e");
  const g = GLOW[L] ?? "#ffffff";
  const low = L === "spie" ? 0.62 : 0.86;
  s.ambient(mix("#7a80b8", "#e8e4e0", (1 - n) * 0.75), (0.74 + (1 - n) * 0.12) * low, mix("#8a80a0", "#d8d0c8", (1 - n) * 0.7), (0.72 + (1 - n) * 0.06) * low);
  if (L === "neon") s.lamp(242, 10, 210, g, 0.62, 0.8);
  if (L === "verde") s.lamp(347, 92, 110, "#e8ffc0", 1, 0.9);
  if (L === "spie") s.lamp(244, 30, 120, g, 0.62, 0.8);
  if (L === "carta") s.lamp(70, 26, 80, g, 0.75), s.lamp(146, 20, 90, g, 0.7), s.lamp(352, 22, 90, "#ffb0a0", 0.75);
  if (L === "insegna") s.lamp(242, 12, 170, g, 0.8, 0.8);
  s.lamp(244, 74, 120, "#ffd8a0", 0.5, 0.8);
  if (n < 0.5) s.lamp(411, 50, 110, "#f4f0e0", 0.55 * (1 - n));
  [0, 6, 12, 20].forEach((e, i) => (s.shade(0, 0, 30 - e, ROOM_H, 0.94 - i * 0.01), s.shade(ROOM_W - 30 + e, 0, 30 - e, ROOM_H, 0.94 - i * 0.01)));
  s.develop(7);
  return s;
}
export function drawRoom(g: G, v: RoomView, t: number) {
  const key = JSON.stringify([v.setup, v.kit, Math.floor(v.hour * 2), v.sky]);
  let s = made.get(key);
  if (!s) { if (made.size > 3) made.clear(); made.set(key, (s = build(v))); }
  s.begin();
  const awake = v.open && !v.hush;
  if (/pioggia|temporale/.test(v.sky)) for (let i = 0; i < 40; i += 1) { const [x, y] = [WIN.x + grain(i, 21) * WIN.w, WIN.y + ((grain(i, 22) * 90 + t / 6) % WIN.h)]; s.beam(x, y, "#a8c0f0", 0.42), s.beam(x, y + 1, "#a8c0f0", 0.28); }
  if (v.sky === "neve") for (let i = 0; i < 26; i += 1) s.g(WIN.x + ((grain(i, 21) * WIN.w + Math.sin(t / 700 + i) * 4 + WIN.w) % WIN.w), WIN.y + ((grain(i, 22) * 90 + t / 40) % WIN.h), 1, 1, "#ffffff");
  s.self = 255;
  if (awake) {
    // le spie: quelle di chi chiama lampeggiano forte, le altre fanno la vita della città
    for (let i = 0; i < 32; i += 1) {
      const l = lampAt(i);
      const mine = i % 5 === 2 && Math.floor(i / 5) < v.rings;
      const on = mine ? Math.floor(t / 320) % 2 === 0 : grain(i, Math.floor(t / 2600 + grain(i, 4) * 3), 8) < 0.16;
      if (!on) continue;
      const c = mine ? "#ffb42a" : ["#ffe8a0", "#a8ffc8", "#ffd0b0"][i % 3]!;
      s.disc(l.x, l.y, mine ? 2.4 : 1.6, mine ? 2.4 : 1.6, c), s.dot(l.x, l.y - 1, "#ffffff");
      if (mine) for (let y = -9; y <= 9; y += 1) for (let x = -9; x <= 9; x += 1) { const d = Math.hypot(x, y); if (d < 9) s.beam(l.x + x, l.y + y, c, 0.32 * (1 - d / 9)); }
    }
    s.self = 0;
    // i cavi già infilati
    const cords: [number, number, C][] = [[3, 20, "#c83a3a"], [9, 40, "#2a8a5a"], ...(v.live ? ([[6, 24, "#ffd23d"]] as [number, number, C][]) : [])];
    for (const [a, b, c] of cords) { const j = jack(b), X = BD.x + 8 + a * 13; s.sag(X, BD.y + BD.h - 6, j.x, j.y, 10, tone(c, -0.3)), s.sag(X, BD.y + BD.h - 7, j.x, j.y - 1, 10, c), s.p(j.x - 1, j.y - 2, 3, 4, "#e0b050"); if (v.live && c === "#ffd23d") { const k = (t / 700) % 1; s.g(X + (j.x - X) * k - 1, BD.y + BD.h - 6 + (j.y - BD.y - BD.h + 6) * k + Math.sin(k * Math.PI) * 8 - 1, 3, 3, "#ffffff"); } }
  }
  s.self = 0;
  // chi sta al quadro, visto di tre quarti, con la sedia e la cuffia
  closeUp(s, 236, 172, null, { pose: "chair", dir: 1, seed: 11, kit: { phones: true, coat: "giacca" } });
  if (v.kit.cuffia >= 2) { s.self = 255; for (let i = 0; i < 14; i += 1) { const a = v.live ? 3 : awake ? 1 : 0; s.dot(320 + i, 94 + Math.sin(i * 0.9 + t / 90) * a * Math.sin(t / 310 + i / 3), v.tapped ? "#ff5a5a" : "#4affa0"); } s.self = 0; }
  if (v.kit.nastro >= 2 && awake) { const w = v.kit.nastro === 2 ? 34 : 44, h = v.kit.nastro === 2 ? 22 : 28; for (const k of [0.28, 0.72]) for (let i = 0; i < 3; i += 1) { const a = t / 480 + i * 2.09; s.dot(416 + w * k + Math.cos(a) * 3.6, 121 - h + Math.sin(a) * 3.6, "#d8a070"); } }
  PALS[v.setup.compagno!]?.(s, t);
  if (v.live && Math.floor(t / 240) % 2) s.g(383, 90, 2, 2, "#ffd23d"), s.g(390, 88, 2, 2, "#ffd23d");
  if (v.setup.luce === "neon" && Math.floor(t / 90) % 57 === 0) for (let x = 200; x < 284; x += 1) s.g(x, 3, 1, 2, "#7a88a8");
  // una tazza che fuma
  if (v.setup.compagno !== "felce" && v.setup.compagno !== "pesce") { s.box(352, 107, 7, 7, "#d8d0c0", 0.3), s.p(353, 107, 5, 1, "#4a2a1a"); for (let i = 0; i < 3; i += 1) { const z = (t / 2300 + i / 3) % 1; s.fogDisc(355 + Math.sin(z * 7 + i) * 2, 105 - z * 14, 1 + z * 2.2, "#e8e8f4", 0.3 * (1 - z)); } }
  if (v.tapped) for (let y = 0; y < ROOM_H; y += 1) for (let x = 0; x < 60; x += 1) { const k = 0.3 * (1 - x / 60) * (0.6 + 0.4 * Math.sin(t / 300)); s.beam(x, y, "#3a6aff", k), s.beam(ROOM_W - 1 - x, y, "#ff3a4a", k); }
  if (!v.open || v.hush) for (let y = 0; y < 30; y += 1) s.veil(BD.x - 4 + 0, BD.y - 6 + y * 3.4, BD.w + 8, 3.4, "#c8c4d0", v.hush ? 0.72 : 0.5);
  s.flush(g);
}

// ------------------------------------------------------------------ la telefonata
export const CALL_W = 480;
export const CALL_H = 150;
const HALF = 236;
const FL = 118;
const O = 244; // da dove comincia l'altra metà
type Room = (s: Pix, r: () => number, out: ReturnType<typeof skyAt>) => void;
const win = (s: Pix, x: number, y: number, w: number, h: number, out: ReturnType<typeof skyAt>, seed: number, c: C) => { town(s, x, y, w, h, out, seed), s.box(x - 4, y - 4, w + 8, 4, c, 0.3), s.box(x - 4, y, 4, h, c, 0.3), s.box(x + w, y, 4, h, c, 0.3), s.box(x - 6, y + h, w + 12, 4, c, 0.3), s.p(x + (w >> 1), y, 2, h, c); };
const PAPER: [C, C][] = [["#8a6a7a", "#a8849a"], ["#5a7a78", "#749a94"], ["#a8845a", "#c8a47a"], ["#5a648a", "#7484a8"], ["#8a5a50", "#ac786a"], ["#6a7a50", "#8a9a6a"]];
const wall = (s: Pix, r: () => number) => { const [a, b] = PAPER[Math.floor(r() * PAPER.length)]!; s.p(O, 0, HALF, FL, a); const k = Math.floor(r() * 3); for (let y = 0; y < FL; y += 1) for (let x = 0; x < HALF; x += 1) if (k === 0 ? x % 12 < 5 : k === 1 ? Math.abs((x % 16) - 8) + Math.abs((y % 16) - 8) < 3 : (x + (Math.floor(y / 10) % 2) * 7) % 14 === 0 && y % 10 < 5) s.dot(O + x, y, b); s.p(O, FL - 6, HALF, 6, tone(a, -0.35)), s.p(O, FL - 6, HALF, 1, tone(a, 0.2)); };
const floor = (s: Pix, c: C) => { s.wood(O, FL, HALF, CALL_H - FL, c, { step: 8, vert: false, seed: 5 }), s.p(O, FL, HALF, 1, "#1a1210"); };
const PLACE: Record<SceneId, Room> = {
  casa: (s, r, o) => {
    wall(s, r), floor(s, "#8a5c3c"), win(s, O + 24, 22, 58, 46, o, 7, "#d8c8a8");
    s.box(O + 156, 62, 62, 40, "#7a4a30", 0.3), s.box(O + 164, 38, 42, 25, "#3a3440", 0.3), s.g(O + 168, 42, 28, 17, "#6ab0d8"), s.g(O + 170, 50, 14, 9, "#e8c070"), s.p(O + 199, 44, 3, 3, "#d8d0c0"), s.p(O + 184, 26, 1, 12, "#a8acb8"), s.line(O + 184, 38, O + 172, 24, "#a8acb8");
    for (let i = 0; i < 3; i += 1) s.box(O + 96 + i * 20, 24 + (i % 2) * 6, 14, 18, "#c8a060", 0.3), s.p(O + 98 + i * 20, 26 + (i % 2) * 6, 10, 14, ["#4a8a9a", "#d87a5a", "#e8dcc0"][i]!), s.disc(O + 103 + i * 20, 33 + (i % 2) * 6, 3, 3, ["#ffe0a0", "#5a2a3a", "#7a6a5a"][i]!);
    for (let y = 0; y < 14; y += 1) s.p(O + 60 - y, 128 + y, 120 + y * 2, 1, y % 5 === 1 ? "#e8c070" : y % 5 === 3 ? "#3a5a7a" : "#a83a44");
  },
  letto: (s, r, o) => {
    wall(s, r), floor(s, "#6a4a3a"), win(s, O + 152, 18, 54, 44, o, 11, "#b8a890");
    s.box(O + 16, 66, 8, 52, "#7a4a30", 0.3), s.p(O + 24, 84, 100, 24, "#5a6ab0"), s.p(O + 24, 84, 100, 2, "#a8b8f0"); for (let i = 0; i < 9; i += 1) s.p(O + 28 + i * 11, 88 + (i % 3) * 5, 6, 3, "#8a9ae0"); s.p(O + 24, 78, 30, 9, "#f0ece0"), s.p(O + 24, 78, 30, 1, "#ffffff"), s.box(O + 122, 92, 6, 26, "#7a4a30", 0.3);
    s.box(O + 136, 92, 26, 26, "#8a5a3a", 0.3), s.p(O + 148, 74, 2, 18, "#c8a860"), s.p(O + 140, 66, 18, 9, "#ffe0a0"), s.g(O + 141, 74, 16, 1, "#fff8d8"), s.g(O + 138, 86, 9, 5, "#c82a2a");
  },
  ufficio: (s, _r, o) => {
    s.p(O, 0, HALF, FL, "#8a94a0"), s.tiles(O, 0, HALF, 14, "#b8c0c8", { s: 22, t: 7, gap: "#7a848e", seed: 2 }), floor(s, "#5a6470"); for (const x of [30, 130]) s.g(O + x, 9, 60, 3, "#f0f8ff");
    win(s, O + 16, 26, 66, 38, o, 19, "#c8ccd4"); for (let y = 28; y < 40; y += 3) s.p(O + 16, y, 66, 1, "#d8dce4");
    for (let i = 0; i < 3; i += 1) { s.box(O + 164 + i * 22, 52, 20, 58, "#6a7a8a", 0.3); for (let j = 0; j < 4; j += 1) s.p(O + 166 + i * 22, 55 + j * 14, 16, 11, "#8a9aaa"), s.p(O + 171 + i * 22, 59 + j * 14, 6, 2, "#e0e4ec"); }
    s.box(O + 108, 24, 40, 28, "#b08a5a", 0.3); for (let i = 0; i < 7; i += 1) s.p(O + 112 + (i % 4) * 9, 28 + Math.floor(i / 4) * 11, 6, 7, ["#ffe88a", "#a8e0ff", "#ffb0c0", "#ffffff"][i % 4]!);
  },
  bancone: (s, r, o) => {
    s.p(O, 0, HALF, FL, "#6a4a3a"), floor(s, "#a89078"); for (let j = 0; j < 3; j += 1) { s.wood(O + 84, 28 + j * 22, 140, 4, "#a87048", { step: 4, seed: j }); for (let x = 0; x < 134; x += 9) { const h = 8 + r() * 8, c = ["#4aa87a", "#d88a3a", "#c84a5a", "#6ab0d8", "#e8dcb0", "#8a5ac8"][Math.floor(r() * 6)]!; s.box(O + 87 + x, 28 + j * 22 - h, 6, h, c, 0.35), s.p(O + 88 + x, 31 + j * 22 - h, 4, 3, "#fff4dc"); } }
    win(s, O + 14, 22, 54, 48, o, 23, "#d8b070");
    for (const x of [100, 150, 200]) s.p(O + x, 0, 1, 10, "#1a1410"), s.p(O + x - 6, 10, 13, 5, "#d8a040"), s.g(O + x - 4, 15, 9, 1, "#fff4c0");
  },
  impianto: (s) => {
    s.bricks(O, 0, HALF, FL, "#5a5a68", { bw: 12, bh: 6, seed: 4 }), s.p(O, FL, HALF, CALL_H - FL, "#4a5058"); for (let y = FL; y < CALL_H; y += 5) for (let x = (y % 10) * 1.2; x < HALF; x += 12) s.p(O + x, y, 6, 1, "#7a848e"); s.p(O, FL, HALF, 1, "#14161c");
    s.tube(O, 10, HALF, 10, "#c86a3a"), s.tube(O, 26, HALF, 6, "#4a8aa8"); for (const x of [30, 118, 200]) s.box(O + x, 7, 6, 16, "#e8a070", 0.3);
    for (let i = 0; i < 2; i += 1) { const X = O + 150 + i * 46; s.cyl(X, 48, 36, 70, i ? "#6a8a6a" : "#8a8a9a"), s.disc(X + 18, 66, 8, 8, "#e8e4d8"), s.line(X + 18, 66, X + 23, 61, "#c82a2a"), s.p(X + 8, 84, 20, 4, "#e8c030"); for (let k = 0; k < 5; k += 1) s.p(X + 8 + k * 4, 84, 2, 4, "#1a1620"); }
    s.box(O + 14, 44, 44, 56, "#7a8a96", 0.3); for (let i = 0; i < 12; i += 1) s.g(O + 20 + (i % 4) * 9, 50 + Math.floor(i / 4) * 9, 4, 4, ["#4affa0", "#ff5a4a", "#ffd23d", "#2a3a44"][(i * 7) % 4]!); s.p(O + 20, 80, 32, 2, "#2a2e38"), s.p(O + 32, 76, 6, 10, "#c82a2a");
  },
  guida: (s, _r, o) => {
    // il parabrezza, e la strada che viene incontro
    s.p(O, 0, HALF, CALL_H, "#2a2832"), town(s, O + 10, 12, HALF - 20, 66, o, 41), s.self = 220, s.p(O + 10, 62, HALF - 20, 24, "#4a4c58"), (s.self = 0);
    for (let j = 0; j < 14; j += 1) s.p(O + 10, 12 + j, 14 - j, 1, "#2a2832"), s.p(O + HALF - 24 + j, 12 + j, 14 - j, 1, "#2a2832"); s.p(O + 10, 84, HALF - 20, 2, "#14121a"), s.p(O, 86, HALF, 22, "#4a4038"), s.p(O, 86, HALF, 2, "#8a7a68"), s.p(O, 108, HALF, 42, "#4a4454"), s.box(O + 160, 104, 40, 46, "#8a5a48", 0.3), s.box(O + 168, 96, 24, 10, "#a87058", 0.3), s.box(O + 30, 116, 60, 34, "#3a3646", 0.3), s.p(O + 38, 122, 44, 2, "#8a8698");
    s.box(O + 96, 92, 50, 12, "#1c1a24", 0.3), s.g(O + 100, 95, 26, 6, "#ffb42a"), s.p(O + 130, 95, 5, 5, "#c8ccd8"), s.p(O + 138, 95, 5, 5, "#c8ccd8"); for (const x of [30, 48]) s.disc(O + x, 97, 7, 7, "#e8e4d8"), s.line(O + x, 97, O + x + 4, 93, "#c82a2a");
    s.p(O + 110, 12, 2, 5, "#8a8698"), s.box(O + 92, 16, 38, 9, "#1c1a24", 0.3), s.g(O + 94, 18, 34, 5, "#6a7a9a"), s.p(O + 111, 26, 1, 8, "#c8a060"), s.disc(O + 111, 37, 3, 3, "#3ac86a");
  },
  corsia: (s, _r, o) => {
    s.p(O, 0, HALF, FL, "#b8d0cc"), s.p(O, 62, HALF, FL - 62, "#6aa098"), s.p(O, 60, HALF, 3, "#e8f4f0"), s.tiles(O, FL, HALF, CALL_H - FL, "#c8d4d0", { s: 13, t: 6, gap: "#8aa09c", seed: 3, shine: true }), win(s, O + 18, 14, 50, 40, o, 29, "#f0f4f4");
    for (const x of [94, 160]) { s.p(O + x, 90, 56, 10, "#f4f8fa"), s.p(O + x, 90, 56, 1, "#ffffff"), s.p(O + x + 16, 88, 40, 7, "#7ab0d8"), s.p(O + x, 84, 14, 7, "#ffffff"), s.p(O + x - 2, 72, 3, 44, "#a8b8c0"), s.p(O + x + 55, 82, 3, 34, "#a8b8c0"), s.p(O + x, 100, 56, 2, "#a8b8c0"); s.p(O + x + 4, 42, 1, 32, "#c8d4dc"), s.p(O + x + 1, 42, 7, 9, "#d8f0ff"); s.g(O + x + 30, 46, 18, 12, "#0c2a22"); }
    s.p(O + 100, 14, 9, 25, "#ffffff"), s.p(O + 92, 22, 25, 9, "#ffffff"), s.p(O + 102, 16, 5, 21, "#e83a4a"), s.p(O + 94, 24, 21, 5, "#e83a4a");
  },
  bar: (s, r) => {
    s.p(O, 0, HALF, FL, "#3a2438"), s.wood(O, 74, HALF, FL - 74, "#5a3424", { step: 12, seed: 4 }), floor(s, "#4a2c24"); s.self = 255; for (let i = 0; i < 26; i += 1) s.p(O + 24 + i * 2, 24 + Math.sin(i / 3) * 5, 2, 2, "#ff5ac8"); s.ring(O + 50, 27, 34, 15, "#4ad8ff"), (s.self = 0);
    for (let j = 0; j < 2; j += 1) { s.p(O + 128, 38 + j * 22, 92, 2, "#d8a060"); for (let x = 0; x < 88; x += 8) { const h = 10 + r() * 6, c = ["#3a9a6a", "#d8742a", "#8a3ac8", "#d8c060", "#2a7ac8"][Math.floor(r() * 5)]!; s.p(O + 130 + x, 38 + j * 22 - h, 5, h, c), s.p(O + 131 + x, 34 + j * 22 - h, 2, 4, c), s.p(O + 130 + x, 38 + j * 22 - h, 1, h, tone(c, 0.5)); } }
    for (const x of [150, 200]) s.p(O + x, 0, 1, 12, "#1a1018"), s.p(O + x - 5, 12, 11, 5, "#c83a4a"), s.g(O + x - 3, 17, 7, 1, "#ffe8b0"); s.wood(O + 118, 88, 112, 6, "#a8683a", { step: 6, seed: 2 }), s.p(O + 118, 88, 112, 1, "#ffc890"), s.p(O + 122, 94, 106, 24, "#4a2818");
  },
  strada: (s, r, o) => {
    town(s, O, 0, HALF, 84, o, 53), s.p(O, 84, HALF, 34, "#7a7884"), s.p(O, 84, HALF, 1, "#c8c4d0"), s.p(O, FL, HALF, CALL_H - FL, "#3a3a46"), s.p(O, FL, HALF, 3, "#a8a4b0"); for (let x = 0; x < HALF; x += 18) s.p(O + x, 86, 1, 32, "#5a5864");
    s.bricks(O + 146, 0, 90, 90, "#9a5a4a", { bw: 9, bh: 5, seed: 7 }), s.box(O + 160, 40, 60, 50, "#2a4a5a", 0.3), s.g(O + 163, 48, 54, 34, "#ffd890"); for (let i = 0; i < 6; i += 1) s.p(O + 158 + i * 11, 34, 11, 9, i % 2 ? "#f0e8d8" : "#d84a4a"); for (let i = 0; i < 5; i += 1) s.p(O + 168 + i * 9, 72 - r() * 8, 6, 10, ["#4a8a5a", "#c85a3a", "#5a6ab0"][i % 3]!);
    s.cyl(O + 30, 6, 4, 112, "#4a5460"), s.p(O + 30, 6, 26, 3, "#4a5460"), s.g(O + 46, 9, 12, 3, "#fff0b0");
  },
};
const rooms = new Map<string, Pix>();
const DARK: Partial<Record<SceneId, number>> = { letto: 0.7, bar: 0.86, guida: 0.95, impianto: 0.9 };
function halves(v: Pick<CallView, "scene" | "seed" | "hour" | "sky" | "mask">): Pix {
  const key = `${v.scene}:${v.seed}:${Math.floor(v.hour)}:${v.sky}:${v.mask}`;
  let s = rooms.get(key);
  if (s) return s;
  if (rooms.size > 3) rooms.clear();
  s = new Pix(CALL_W, CALL_H);
  const out = skyAt(v.hour, v.sky);
  // di qua: il quadro da vicino, i cavi, la maschera appesa al suo gancio
  s.wood(0, 0, HALF, FL, "#5a3826", { step: 12, seed: 6 }), s.p(0, FL, HALF, CALL_H - FL, "#7a4c30"), s.p(0, FL, HALF, 2, "#e0a070"), s.p(0, FL + 12, HALF, 20, "#2a1810");
  s.p(10, 10, 130, 74, "#1c1a26"), s.p(10, 10, 130, 1, "#08070c"), s.p(10, 83, 130, 1, "#5a586c");
  for (let j = 0; j < 4; j += 1) for (let i = 0; i < 8; i += 1) { const [x, y] = [22 + i * 15, 22 + j * 17]; s.disc(x, y, 5, 5, "#b8863c"), s.disc(x - 1, y - 1, 3.6, 3.6, "#e8c878"), s.disc(x, y, 2.4, 2.4, "#08070c"), s.p(x - 5, y + 7, 10, 2, "#8a8698"); }
  s.box(152, 14, 72, 58, "#8a6a4a", 0.3), s.p(156, 18, 64, 50, "#d8c8a0"); for (let i = 0; i < 180; i += 1) s.dot(156 + grain(i, 2) * 64, 18 + grain(i, 3) * 50, "#c0ac80");
  s.disc(188, 43, 23, 23, tone(MASKS[v.mask].color, -0.45)), s.ring(188, 43, 23, 23, MASKS[v.mask].color);
  const ic = icon(`m:${v.mask}`);
  for (let y = 0; y < IC; y += 1) for (let x = 0; x < IC; x += 1) { const c = ic.a[y * IC + x]!; if (c !== EMPTY) s.p(176 + x, 31 + y, 1, 1, c); }
  for (let i = 0; i < 6; i += 1) { const x = 24 + i * 20; s.p(x, FL - 9, 7, 11, "#c8ccd8"), s.p(x, FL - 9, 2, 11, "#ffffff"), s.p(x + 2, FL - 14, 3, 5, "#e0b050"), s.p(x, FL + 1, 7, 3, ["#c83a3a", "#2a8a5a", "#d8a030"][i % 3]!); }
  // di là: dove squilla
  PLACE[v.scene](s, rnd(v.seed % 9973), out);
  const dim = (DARK[v.scene] ?? 1) * (0.84 + (1 - out.night) * 0.16);
  s.ambient(mix("#8a90c8", "#f0ece4", 0.5 + (1 - out.night) * 0.5), 0.92, mix("#8a80a0", "#e0d8d0", 0.5 + (1 - out.night) * 0.5), 0.92), s.shade(O, 0, HALF, CALL_H, dim);
  s.lamp(76, 40, 120, "#ffd8a0", 0.5), s.lamp(188, 40, 60, MASKS[v.mask].color, 0.35);
  if (v.scene === "letto") s.lamp(O + 149, 72, 90, "#ffd890", 0.9); else if (v.scene === "bar") s.lamp(O + 50, 28, 90, "#ff8ad0", 0.6), s.lamp(O + 175, 20, 80, "#ffd8a0", 0.7); else if (v.scene !== "strada" && v.scene !== "guida") s.lamp(O + 120, 14, 150, "#fff0d8", 0.42);
  s.develop(7);
  rooms.set(key, s);
  return s;
}
const FEEL: Record<Mood, C> = { sereno: "#4affa0", curioso: "#4ad8ff", teso: "#ffb42a", brusco: "#ff4a5a" };
const zig = (s: Pix, t: number, amp: number, c: C) => { let py = 0; for (let y = 0; y < CALL_H; y += 1) { const a = Math.sin(y * 0.55 + t / 70) * Math.sin(y * 0.13 - t / 190) * amp; for (let k = Math.min(py, a); k <= Math.max(py, a); k += 1) s.g(HALF + 3 + k, y, 1, 1, c); py = a; } };
/** talk: chi sta parlando adesso. */
export function drawCall(g: G, v: Pick<CallView, "scene" | "seed" | "hour" | "sky" | "mask" | "face" | "mood" | "bel" | "band"> & { kind: BeatKind | null; talk: "tu" | "loro" | null }, t: number) {
  const s = halves(v);
  s.begin();
  const c = FEEL[v.mood];
  // il cavo infilato, con la voce che ci corre dentro
  s.sag(47, FL - 12, 97, 39, 26, "#8a2020"), s.sag(47, FL - 13, 97, 38, 26, "#e84a4a"), s.p(95, 34, 5, 9, "#e0b050"), s.p(95, 34, 2, 9, "#fff0c0");
  s.self = 255;
  for (let i = 0; i < 8; i += 1) { const on = i === 5 || grain(i, Math.floor(t / 1700), 6) < 0.25; if (on) s.disc(22 + i * 15, 14, 1.6, 1.6, i === 5 ? c : "#ffe0a0"); }
  s.self = 0;
  // chi risponde
  const act = v.scene === "guida";
  const x = O + (act ? 176 : v.scene === "letto" ? 80 : 118), y = act ? 154 : v.scene === "letto" ? 128 : v.scene === "ufficio" || v.scene === "bancone" ? 146 : 144;
  if (!act) under(s, x, y + 1, 19, 0.5);
  const shy = v.mood === "brusco" && Math.floor(t / 90) % 2 ? 1 : 0;
  closeUp(s, x + shy, y, { face: v.face as Face }, { pose: "phone", dir: -1 });
  if (v.scene === "bancone") s.wood(O + 60, 126, 176, 6, "#b07848", { step: 6, seed: 2 }), s.p(O + 60, 126, 176, 1, "#ffd0a0"), s.p(O + 64, 132, 172, 18, "#5a3422");
  if (v.scene === "ufficio") s.wood(O + 70, 126, 120, 5, "#a88860", { step: 5, seed: 2 }), s.p(O + 74, 131, 112, 19, "#5a4a3c"), s.box(O + 146, 108, 26, 18, "#c8c4b4", 0.3), s.g(O + 149, 111, 20, 11, "#2a5a7a");
  if (act) s.ring(O + 150, 122, 17, 11, "#14121a"), s.ring(O + 150, 122, 16, 10, "#4a4656"), s.p(O + 134, 121, 33, 2, "#14121a");
  if (act) for (let i = 0; i < 5; i += 1) { const k = (t / 900 + i / 5) % 1; s.g(O + 118 - k * 34, 64 + k * k * 20, 2 + k * 8, 1 + k * 2, "#f0e8c0"); }
  if (/pioggia|temporale/.test(v.sky) && (v.scene === "strada" || act)) for (let i = 0; i < 70; i += 1) s.beam(O + grain(i, 21) * HALF, (grain(i, 22) * 200 + t / 5) % (act ? 80 : CALL_H), "#b8d0ff", 0.5);
  // la voce: a sinistra o a destra, secondo chi parla
  if (v.talk) for (let i = 0; i < 3; i += 1) { const k = (t / 700 + i / 3) % 1; const [cx, cy] = v.talk === "loro" ? [x - 26, y - 46] : [150, 58]; const col = v.talk === "loro" ? c : MASKS[v.mask].color; for (let a = -8; a <= 8; a += 1) s.beam(cx - Math.cos(a / 12) * (4 + k * 14) * (v.talk === "loro" ? 1 : -1), cy + Math.sin(a / 12) * (4 + k * 14), col, 0.8 * (1 - k)); }
  if (v.kind) { const ic = icon(`b:${v.kind}`); const [bx, by] = [Math.min(CALL_W - 34, x + 26), Math.max(4, y - 92) + Math.sin(t / 500)]; s.self = 255; s.disc(bx + 12, by + 12, 14, 14, "#f8f4ec"), s.p(bx + 1, by + 22, 5, 5, "#f8f4ec"), s.p(bx - 1, by + 26, 3, 3, "#f8f4ec"); for (let j = 0; j < IC; j += 1) for (let i = 0; i < IC; i += 1) { const q = ic.a[j * IC + i]!; if (q !== EMPTY) s.p(bx + i, by + j, 1, 1, q); } s.self = 0; }
  // il filo in mezzo: più c'è confidenza più è calmo, più c'è sospetto più trema
  s.g(HALF, 0, 8, CALL_H, "#0c0a14");
  zig(s, t, v.talk ? 3 : 1.4, c);
  if (v.band >= 2) for (let j = 0; j < CALL_H; j += 1) for (let i = 0; i < 26; i += 1) s.beam(CALL_W - 1 - i, j, "#ff3a4a", (v.band - 1) * 0.16 * (1 - i / 26) * (0.7 + 0.3 * Math.sin(t / 240)));
  s.flush(g);
}

// ------------------------------------------------------------------ il turno alle spine
export const SHIFT_W = 480;
export const SHIFT_H = 132;
let desk: Pix | null = null;
export const slotAt = (i: number) => ({ x: 40 + i * 80, y: 24 });
export const holeAt = (i: number) => ({ x: 20 + i * 40, y: 104 });
export type ShiftFx = { t: number; slot: number; to: DeskId; ok: boolean }[];
/** sel: la spia che si sta collegando. */
export function drawShift(g: G, spec: ShiftSpec, t: number, marks: readonly number[], sel: number | null, fx: ShiftFx, ms: number) {
  if (!desk) {
    const s = (desk = new Pix(SHIFT_W, SHIFT_H));
    s.wood(0, 0, SHIFT_W, SHIFT_H, "#5a3826", { step: 11, seed: 3 }), s.box(6, 6, SHIFT_W - 12, SHIFT_H - 12, "#262432", 0.2), s.p(6, 78, SHIFT_W - 12, 2, "#b8863c"), s.p(6, 78, SHIFT_W - 12, 1, "#ffe0a0");
    for (let i = 0; i < SLOTS; i += 1) { const { x, y } = slotAt(i); s.disc(x, y, 15, 15, "#8a6a34"), s.disc(x - 1, y - 1, 13, 13, "#d8b060"), s.disc(x, y, 11, 11, "#1c1420"), s.p(x - 12, y + 19, 24, 5, "#d8d0b8"), s.p(x - 8, y + 21, 16, 1, "#6a6070"); }
    DESK_IDS.forEach((d, i) => { const { x, y } = holeAt(i); s.disc(x, y, 9, 9, "#8a6a34"), s.disc(x - 1, y - 1, 7.4, 7.4, "#e8c878"), s.disc(x, y, 5, 5, "#08070c"), s.p(x - 12, y - 19, 24, 5, tone(DESKS[d].color, -0.1)), s.p(x - 12, y - 19, 24, 1, "#ffffff"); });
    for (const x of [12, SHIFT_W - 15]) for (const y of [12, SHIFT_H - 15]) s.p(x, y, 3, 3, "#c8a860"), s.dot(x, y, "#fff0c0");
    s.ambient("#f0e8f0", 0.92), s.lamp(240, 10, 260, "#ffe8c0", 0.3), s.develop(6);
  }
  const s = desk;
  s.begin();
  for (let i = 0; i < SLOTS; i += 1) {
    const { x, y } = slotAt(i);
    const at = spec.calls.findIndex((c, k) => c.slot === i && !marks[k] && t >= c.t && t <= c.t + c.wait);
    if (at < 0) continue;
    const c = spec.calls[at]!;
    const left = 1 - (t - c.t) / c.wait;
    const col = c.hot ? "#ff4a5a" : left < 0.35 ? "#ff9a3a" : "#ffd23d";
    const on = Math.floor(ms / (left < 0.35 ? 110 : 260)) % 2 === 0;
    s.self = 255;
    s.disc(x, y, 10, 10, on ? col : tone(col, -0.45)), on && s.disc(x - 3, y - 3, 3, 3, "#ffffff");
    for (let a = 0; a < 40 * left; a += 1) s.p(x + Math.sin((a / 40) * 6.283) * 17 - 0.5, y - Math.cos((a / 40) * 6.283) * 17 - 0.5, 2, 2, col);
    s.self = 0;
    if (on) for (let j = -26; j <= 26; j += 1) for (let k = -26; k <= 26; k += 1) { const d = Math.hypot(k, j); if (d > 17 && d < 26) s.beam(x + k, y + j, col, 0.26 * (1 - (d - 17) / 9)); }
    if (sel === i) s.ring(x, y, 20, 20, "#ffffff"), s.sag(x, y + 10, x + Math.sin(ms / 300) * 16, 70, 5, "#e84a4a");
  }
  // i cavi degli ultimi collegamenti
  for (const f of fx) {
    const k = t - f.t;
    if (k < 0 || k > 2.4) continue;
    const a = slotAt(f.slot), b = holeAt(DESK_IDS.indexOf(f.to)), c = f.ok ? DESKS[f.to].color : "#ff4a5a";
    s.sag(a.x, a.y + 8, b.x, b.y, 16, tone(c, -0.35)), s.sag(a.x, a.y + 7, b.x, b.y - 1, 16, c), s.p(b.x - 2, b.y - 4, 5, 8, "#f0e0b0");
    if (f.ok) { const q = (k * 1.4) % 1; s.g(a.x + (b.x - a.x) * q - 1, a.y + 8 + (b.y - a.y - 8) * q + Math.sin(q * Math.PI) * 13 - 1, 3, 3, "#ffffff"); }
    else for (let i = 0; i < 5; i += 1) s.g(b.x + (grain(i, Math.floor(ms / 80)) - 0.5) * 20, b.y + (grain(i, Math.floor(ms / 80), 3) - 0.5) * 16, 2, 2, "#ffe0a0");
  }
  s.flush(g);
}

// ------------------------------------------------------------------ le icone
export const IC = 24;
const EMPTY = 0xff000001;
type D = (s: Pix) => void;
const horn: (s: Pix, x: number, y: number, c: C) => void = (s, x, y, c) => { s.p(x, y, 18, 5, c), s.p(x, y, 18, 1, tone(c, 0.5)), s.p(x, y + 3, 5, 5, c), s.p(x + 13, y + 3, 5, 5, c); };
const MASK: Record<MaskId, D> = {
  te: (s) => { s.disc(12, 9, 6, 7, "#f0c8a0"), s.p(6, 3, 12, 4, "#5a3a4a"), s.p(5, 5, 2, 5, "#5a3a4a"), s.dot(10, 9, "#1a1420"), s.dot(14, 9, "#1a1420"), s.p(10, 13, 4, 1, "#a84a4a"), s.p(4, 17, 16, 5, "#4a7ac8"), s.p(4, 17, 16, 1, "#8ab8ff"); },
  sbagliato: (s) => { horn(s, 3, 6, "#4a9ac8"), s.line(7, 14, 17, 22, "#ff4a5a", 2), s.line(17, 14, 7, 22, "#ff4a5a", 2); },
  sondaggio: (s) => { s.p(4, 3, 16, 19, "#b0804a"), s.p(6, 5, 12, 15, "#fff8e8"), s.p(9, 2, 6, 4, "#c8ccd8"); for (let i = 0; i < 3; i += 1) s.p(7, 8 + i * 4, 3, 3, i === 1 ? "#d8d0c0" : "#3aa86a"), s.p(11, 9 + i * 4, 6, 1, "#8a8090"); },
  pacco: (s) => { s.p(3, 8, 18, 13, "#c8945a"), s.p(3, 8, 18, 1, "#ffd8a0"), s.p(10, 8, 4, 13, "#f0dca8"), s.p(3, 4, 18, 4, "#a8743e"), s.p(10, 4, 4, 4, "#d8c090"), s.p(5, 16, 4, 3, "#ffffff"); },
  condominio: (s) => { s.p(5, 2, 14, 20, "#b86a4a"), s.p(5, 2, 14, 1, "#f0a888"); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 3; i += 1) s.p(7 + i * 4, 4 + j * 4, 2, 3, (i + j) % 3 ? "#ffe08a" : "#3a2a44"); s.p(10, 18, 4, 4, "#4a2a20"), s.disc(20, 5, 2, 3, "#4ab8e8"); },
  smarriti: (s) => { for (let i = 0; i < 10; i += 1) s.p(12 - i, 3 + i * 0.8, i * 2 + 1, 1, i % 4 < 2 ? "#6aa83a" : "#a8d86a"); s.p(12, 11, 1, 9, "#8a5a38"), s.p(9, 19, 4, 2, "#8a5a38"), s.p(9, 17, 1, 3, "#8a5a38"), s.p(12, 1, 1, 3, "#8a5a38"); },
  linea: (s) => { s.p(11, 2, 2, 20, "#8a5a38"), s.p(4, 5, 16, 2, "#a87048"), s.p(6, 10, 12, 2, "#a87048"); for (const x of [4, 9, 14, 19]) s.p(x, 3, 2, 2, "#4affc8"); s.sag(0, 6, 11, 7, 3, "#d8dce8"), s.sag(13, 7, 23, 6, 3, "#d8dce8"), s.p(15, 14, 7, 5, "#e8c030"), s.line(18, 14, 16, 18, "#1a1420"); },
  radio: (s) => { s.p(8, 2, 8, 12, "#d8dce8"), s.p(8, 2, 8, 1, "#ffffff"); for (let y = 4; y < 12; y += 2) s.p(9, y, 6, 1, "#7a7e90"); s.p(6, 9, 1, 6, "#ff5a9a"), s.p(17, 9, 1, 6, "#ff5a9a"), s.p(7, 15, 10, 1, "#ff5a9a"), s.p(11, 16, 2, 4, "#8a8ea0"), s.p(7, 20, 10, 2, "#8a8ea0"), s.dot(20, 4, "#ffd23d"), s.dot(3, 4, "#ffd23d"); },
  biblioteca: (s) => { s.p(3, 6, 5, 16, "#7a4ac8"), s.p(8, 4, 4, 18, "#d8a030"), s.p(12, 7, 5, 15, "#3a8a6a"), s.line(18, 8, 21, 21, "#c84a4a", 3), s.p(4, 9, 3, 2, "#e0c8ff"), s.p(9, 8, 2, 3, "#fff0c0"), s.p(13, 10, 3, 2, "#c8ffe0"), s.p(2, 21, 20, 1, "#8a5a38"); },
  scuola: (s) => { s.p(3, 6, 18, 3, "#c88a50"), s.p(3, 6, 18, 1, "#ffc890"), s.p(5, 9, 2, 12, "#8a929e"), s.p(17, 9, 2, 12, "#8a929e"), s.p(6, 3, 7, 3, "#e84a5a"), s.p(6, 3, 7, 1, "#ff9aa0"), s.disc(17, 4, 2, 2, "#5ac84a"), s.p(6, 14, 12, 2, "#a87048"); },
  contatore: (s) => { s.p(4, 3, 16, 18, "#8a98a8"), s.p(4, 3, 16, 1, "#e0e8f0"), s.p(6, 6, 12, 5, "#14121c"), s.p(7, 7, 2, 3, "#ffffff"), s.p(10, 7, 2, 3, "#ffffff"), s.p(13, 7, 2, 3, "#ff5a5a"), s.disc(12, 16, 3, 3, "#e8e4d8"), s.line(12, 16, 14, 14, "#c82a2a"); },
  personale: (s) => { s.p(9, 2, 6, 7, "#8a5a38"), s.p(9, 2, 2, 7, "#c08a5a"), s.p(6, 9, 12, 4, "#5a3a28"), s.p(5, 13, 14, 2, "#c83a4a"), s.p(3, 17, 18, 5, "#fff8e8"), s.ring(12, 19, 4, 2, "#6a9aff"); },
  giornale: (s) => { s.p(3, 4, 18, 17, "#f0ece0"), s.p(5, 6, 14, 3, "#2a2632"), s.p(5, 11, 6, 7, "#8aa0b0"); for (let i = 0; i < 4; i += 1) s.p(13, 11 + i * 2, 6, 1, "#7a7486"); s.line(17, 22, 23, 14, "#e8a030", 2); },
  oroscopo: (s) => { s.disc(12, 11, 8, 8, "#8a5ae8"), s.disc(10, 9, 4, 4, "#d0b0ff"), s.p(5, 19, 14, 3, "#c89040"), s.p(5, 19, 14, 1, "#ffe0a0"), s.p(13, 13, 1, 3, "#fff0a0"), s.p(12, 14, 3, 1, "#fff0a0"), s.dot(3, 4, "#ffd23d"), s.dot(21, 6, "#ffd23d"); },
  ristorante: (s) => { s.p(2, 19, 20, 2, "#c8ccd8"); for (let j = 0; j < 9; j += 1) { const w = Math.sqrt(81 - (8 - j) ** 2); s.p(12 - w, 10 + j, w * 2, 1, j < 3 ? "#ffffff" : "#d8dce8"); } s.p(11, 7, 3, 3, "#ff7a4a"), s.p(6, 13, 2, 4, "#ffffff"); },
  coro: (s) => { s.p(5, 16, 5, 4, "#7ae08a"), s.p(14, 13, 5, 4, "#7ae08a"), s.p(9, 4, 1, 13, "#7ae08a"), s.p(18, 2, 1, 12, "#7ae08a"), s.p(9, 3, 10, 3, "#a8ffb8"), s.dot(3, 7, "#ffd23d"), s.dot(21, 19, "#ffd23d"); },
};
const AIM: Record<AimId, D> = {
  chiacchiera: (s) => { s.p(2, 4, 13, 9, "#ffb86a"), s.p(4, 13, 3, 3, "#ffb86a"), s.p(9, 10, 13, 9, "#fff0d8"), s.p(17, 19, 3, 3, "#fff0d8"); for (let i = 0; i < 3; i += 1) s.p(12 + i * 3, 14, 2, 2, "#a86a2a"); },
  orari: (s) => { s.disc(12, 12, 10, 10, "#3a8ab0"), s.disc(12, 12, 8, 8, "#f4faff"), s.line(12, 12, 12, 6, "#1a1a2a", 2), s.line(12, 12, 17, 14, "#c83a3a"); },
  amici: (s) => { for (const [x, c, d] of [[7, "#e8b890", "#3a9a5a"], [16, "#c08a60", "#5ac87a"]] as const) s.disc(x, 8, 4, 4, c), s.p(x - 4, 4, 8, 2, "#4a2a34"), s.p(x - 5, 13, 10, 8, d), s.p(x - 5, 13, 10, 1, "#c8ffd0"); },
  voce: (s) => { s.p(3, 9, 5, 7, "#c8a030"), s.line(8, 9, 18, 3, "#ffe06a", 2), s.p(8, 9, 4, 7, "#ffe06a"), s.p(12, 7, 3, 11, "#ffe06a"), s.p(15, 5, 3, 15, "#ffe06a"), s.p(18, 3, 2, 19, "#fff4b8"), s.p(5, 16, 3, 5, "#c8a030"); },
  lavoro: (s) => { s.p(3, 8, 18, 13, "#8a5a38"), s.p(3, 8, 18, 1, "#d89a68"), s.p(9, 4, 6, 2, "#5a3a28"), s.p(8, 4, 2, 4, "#5a3a28"), s.p(14, 4, 2, 4, "#5a3a28"), s.p(3, 13, 18, 1, "#3a2418"), s.p(10, 12, 4, 4, "#e8c060"); },
  segreto: (s) => { s.p(5, 10, 14, 12, "#a87ae8"), s.p(5, 10, 14, 1, "#e8d0ff"), s.p(7, 4, 2, 6, "#d8dce8"), s.p(15, 4, 2, 6, "#d8dce8"), s.p(8, 2, 8, 2, "#d8dce8"), s.disc(12, 15, 2, 2, "#1a1424"), s.p(11, 16, 2, 4, "#1a1424"); },
  mano: (s) => { s.p(2, 14, 5, 7, "#4a7ac8"), s.p(7, 13, 12, 5, "#f0c090"), s.p(16, 11, 5, 3, "#f0c090"), s.p(7, 18, 9, 2, "#c89060"), s.disc(14, 6, 4, 4, "#ff7ab0"), s.p(13, 3, 2, 7, "#ffffff"), s.p(10, 5, 8, 2, "#ffffff"); },
  avviso: (s) => { for (let j = 0; j < 18; j += 1) s.p(12 - j * 0.58, 3 + j, j * 1.16 + 1, 1, j > 15 ? "#2a9a64" : "#4affa0"); s.p(11, 8, 3, 7, "#0c2a1c"), s.p(11, 17, 3, 2, "#0c2a1c"); },
  scusa: (s) => { s.line(12, 12, 12, 22, "#3a8a4a", 2), s.p(7, 16, 5, 2, "#5ac86a"); for (let i = 0; i < 6; i += 1) s.disc(12 + Math.cos(i * 1.047) * 5, 8 + Math.sin(i * 1.047) * 5, 2.6, 2.6, i % 2 ? "#ffffff" : "#e0dcf0"); s.disc(12, 8, 2.4, 2.4, "#ffd23d"); },
};
const BEATI: Record<BeatKind, D> = {
  domanda: (s) => { s.p(8, 4, 8, 3, "#2a6ac8"), s.p(14, 6, 3, 6, "#2a6ac8"), s.p(7, 5, 3, 3, "#2a6ac8"), s.p(11, 11, 4, 3, "#2a6ac8"), s.p(11, 13, 3, 3, "#2a6ac8"), s.p(11, 18, 3, 3, "#2a6ac8"); },
  dubbio: (s) => { s.disc(12, 12, 9, 9, "#ffb84a"), s.p(6, 8, 5, 2, "#7a4210"), s.line(14, 7, 18, 5, "#7a4210", 2), s.p(8, 11, 2, 3, "#2a2030"), s.p(15, 10, 2, 3, "#2a2030"), s.p(8, 17, 4, 1, "#7a4210"), s.p(12, 16, 5, 1, "#7a4210"); },
  sfogo: (s) => { for (let j = 0; j < 12; j += 1) { const w = j < 7 ? j * 0.8 : 5.5 - (j - 7) * 0.6; s.p(12 - w, 5 + j, w * 2 + 1, 1, j < 4 ? "#a8d8ff" : "#3a8ad8"); } s.p(9, 13, 2, 3, "#e8f8ff"); },
  battuta: (s) => { s.disc(12, 12, 8, 8, "#ffc83a"), s.p(8, 8, 2, 3, "#2a2030"), s.p(14, 8, 2, 3, "#2a2030"), s.p(7, 13, 10, 2, "#8a2a2a"), s.p(8, 15, 8, 2, "#8a2a2a"), s.p(8, 13, 8, 1, "#ffffff"); },
  fretta: (s) => { s.p(6, 3, 12, 2, "#8a5a38"), s.p(6, 19, 12, 2, "#8a5a38"); for (let j = 0; j < 14; j += 1) { const w = Math.abs(7 - j) * 0.7 + 0.6; s.p(12 - w, 5 + j, w * 2, 1, j > 9 || (j < 5 && j > 2) ? "#e8a030" : "#c8e0f0"); } },
  vanto: (s) => { s.p(7, 4, 10, 8, "#e8b030"), s.p(7, 4, 3, 8, "#fff0a0"), s.p(8, 12, 8, 2, "#c88a1a"), s.p(11, 14, 2, 4, "#c88a1a"), s.p(8, 18, 8, 3, "#8a5a38"), s.ring(6, 7, 3, 3, "#e8b030"), s.ring(18, 7, 3, 3, "#e8b030"); },
  curiosita: (s) => { s.disc(10, 10, 7, 7, "#5a6a7a"), s.disc(10, 10, 5, 5, "#a8e0ff"), s.p(7, 7, 3, 2, "#ffffff"), s.line(15, 15, 20, 20, "#8a5a38", 3); },
  prova: (s) => { s.p(5, 3, 14, 18, "#e8e0d0"), s.p(5, 3, 14, 1, "#ffffff"), s.p(8, 7, 3, 3, "#3aa86a"), s.p(12, 8, 5, 1, "#5a5468"), s.p(8, 12, 3, 3, "#c83a3a"), s.p(12, 13, 5, 1, "#5a5468"), s.p(9, 17, 6, 1, "#8a8090"); },
  silenzio: (s) => { for (let i = 0; i < 3; i += 1) s.p(3 + i * 7, 10, 5, 5, "#5a5468"), s.p(4 + i * 7, 10, 3, 1, "#9a94a8"); },
  congedo: (s) => { s.p(6, 3, 10, 18, "#8a5a38"), s.p(6, 3, 10, 1, "#d8a070"), s.p(13, 12, 2, 2, "#ffd23d"), s.line(16, 12, 22, 12, "#2a9a5a", 2), s.line(19, 9, 22, 12, "#2a9a5a", 2), s.line(19, 15, 22, 12, "#2a9a5a", 2); },
};
const DESKI: Record<DeskId, D> = {
  stazione: (s) => { s.p(5, 3, 14, 15, "#3aa8d0"), s.p(5, 3, 14, 1, "#c8f4ff"), s.p(7, 6, 10, 6, "#14243a"), s.p(7, 14, 3, 2, "#ffe08a"), s.p(14, 14, 3, 2, "#ffe08a"), s.line(6, 18, 3, 22, "#8a929e"), s.line(17, 18, 20, 22, "#8a929e"), s.p(5, 20, 14, 1, "#8a929e"); },
  ospedale: (s) => { s.p(3, 3, 18, 18, "#f4f8fa"), s.p(10, 5, 4, 14, "#e83a4a"), s.p(5, 10, 14, 4, "#e83a4a"); },
  giornale: MASK.giornale, biblioteca: MASK.biblioteca,
  teatro: (s) => { s.p(3, 4, 11, 9, "#ff8ad8"), s.p(5, 13, 7, 3, "#ff8ad8"), s.p(5, 7, 2, 2, "#3a1430"), s.p(10, 7, 2, 2, "#3a1430"), s.p(6, 11, 5, 1, "#3a1430"), s.p(11, 10, 11, 9, "#8a5ae8"), s.p(13, 19, 7, 3, "#8a5ae8"), s.p(13, 13, 2, 2, "#1a1030"), s.p(18, 13, 2, 2, "#1a1030"), s.p(15, 17, 4, 1, "#1a1030"), s.dot(14, 18, "#1a1030"), s.dot(19, 18, "#1a1030"); },
  porto: (s) => { s.ring(12, 5, 2, 2, "#8ab8ff"), s.p(11, 7, 2, 14, "#4a8aff"), s.p(7, 9, 10, 2, "#4a8aff"), s.line(4, 14, 7, 19, "#4a8aff", 2), s.line(20, 14, 17, 19, "#4a8aff", 2), s.p(7, 19, 10, 2, "#4a8aff"); },
  mercato: (s) => { for (let i = 0; i < 5; i += 1) s.p(2 + i * 4, 4, 4, 6, i % 2 ? "#ffffff" : "#5ac84a"); s.p(3, 14, 18, 7, "#a87048"), s.disc(7, 13, 3, 3, "#e84a3a"), s.disc(13, 13, 3, 3, "#ffa03a"), s.disc(18, 13, 2.4, 2.4, "#8ad84a"); },
  meteo: (s) => { s.disc(16, 7, 5, 5, "#ffd23d"), s.disc(8, 12, 5, 5, "#f0f4fa"), s.disc(14, 13, 5, 4, "#d8e4f0"), s.p(4, 13, 15, 4, "#d8e4f0"); for (const x of [6, 11, 16]) s.p(x, 19, 1, 3, "#4aa8e8"); },
  taxi: (s) => { s.p(9, 3, 6, 3, "#1a1620"), s.p(10, 4, 4, 1, "#ffffff"), s.p(6, 6, 12, 5, "#ffd23d"), s.p(8, 7, 8, 4, "#a8e0ff"), s.p(2, 11, 20, 7, "#ffd23d"), s.p(2, 11, 20, 1, "#fff4b0"); for (let i = 0; i < 10; i += 1) s.p(2 + i * 2, 14 + (i % 2), 1, 1, "#1a1620"); s.disc(7, 19, 3, 3, "#1a1620"), s.disc(17, 19, 3, 3, "#1a1620"); },
  radio: MASK.radio,
  idraulico: (s) => { s.p(3, 6, 12, 5, "#8ab0b8"), s.p(3, 6, 12, 1, "#e0f8ff"), s.p(12, 8, 5, 8, "#8ab0b8"), s.p(7, 2, 5, 4, "#4affc8"), s.p(5, 2, 9, 2, "#4affc8"), s.p(13, 18, 3, 3, "#4ab8ff"), s.dot(14, 17, "#c8f0ff"); },
  comune: (s) => { for (let j = 0; j < 6; j += 1) s.p(12 - j * 1.8, 2 + j, j * 3.6 + 1, 1, "#d8dce8"); s.p(2, 8, 20, 2, "#ffffff"); for (let i = 0; i < 4; i += 1) s.p(4 + i * 5, 10, 2, 8, "#c0c8d8"); s.p(2, 18, 20, 3, "#a0a8b8"); },
};
const icons = new Map<string, Pix>();
const DRAW: Record<string, Record<string, D>> = { m: MASK, a: AIM, b: BEATI, d: DESKI };
function icon(id: string): Pix {
  let s = icons.get(id);
  if (!s) { s = new Pix(IC, IC); s.a.fill(EMPTY); s.self = 255; const [k, x] = id.split(":"); DRAW[k!]?.[x!]?.(s); icons.set(id, s); }
  return s;
}
/** m:voce, a:scopo, b:cosa c'è sotto, d:destinazione */
export function drawCallIcon(g: G, id: string) {
  const s = icon(id);
  const img = g.createImageData(IC, IC);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < IC && y < IC && s.a[y * IC + x] !== EMPTY;
  for (let y = 0; y < IC; y += 1) for (let x = 0; x < IC; x += 1) {
    const i = y * IC + x;
    let c = s.a[i]!;
    if (c === EMPTY) { if (!(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue; c = 0x0c0a14; }
    img.data[i * 4] = c >> 16, (img.data[i * 4 + 1] = (c >> 8) & 255), (img.data[i * 4 + 2] = c & 255), (img.data[i * 4 + 3] = 255);
  }
  g.putImageData(img, 0, 0);
}
export const ICONS = Object.entries(DRAW).flatMap(([k, o]) => Object.keys(o).map((x) => `${k}:${x}`));
void AIMS;
