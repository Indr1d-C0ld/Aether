// Quello che ogni tanto c'è in una stanza, sopra il disegno e mai nei dati: si vede, si lascia la scheda, e non c'è più.
import type { Air } from "../../shared/air-of.ts";
import { hash } from "./pix.ts";

type G = CanvasRenderingContext2D;
type Box = [number, number, number, number];
/** Dove stanno le cose in ogni stanza: vetro, muro libero, pavimento, orologio, angolo buio, chi copiare e dove metterlo. */
type Room = { h: number; glass?: Box; wall: [number, number]; floor: [number, number]; clock?: [number, number, number]; dark?: [number, number]; twin?: { from: Box; to: [number, number] }; far?: [number, number]; still?: Box };
const ROOM: Record<string, Room> = {
  agency: { h: 184, glass: [27, 51, 31, 34], wall: [116, 60], floor: [250, 172], clock: [147, 31, 6], dark: [446, 128] },
  alias: { h: 196, glass: [122, 12, 64, 18], wall: [392, 60], floor: [240, 186], dark: [34, 96], still: [210, 16, 52, 136] },
  calls: { h: 190, glass: [370, 14, 80, 56], wall: [58, 93], floor: [330, 180], twin: { from: [216, 118, 40, 62], to: [160, 118] } },
  court: { h: 176, glass: [18, 26, 44, 78], wall: [184, 72], floor: [300, 168], twin: { from: [118, 94, 30, 50], to: [330, 96] } },
  numbers: { h: 260, glass: [24, 24, 84, 80], wall: [112, 130], floor: [420, 250], dark: [70, 150] },
  onair: { h: 190, glass: [286, 28, 50, 32], wall: [68, 30], floor: [120, 180], dark: [44, 96] },
  orbit: { h: 270, wall: [420, 236], floor: [330, 256], far: [226, 184] },
  record: { h: 262, wall: [280, 150], floor: [150, 254], dark: [360, 240], far: [410, 232] },
  robot: { h: 250, glass: [36, 32, 78, 78], wall: [230, 60], floor: [330, 238], dark: [362, 180] },
  sala: { h: 260, glass: [104, 28, 54, 18], wall: [112, 58], floor: [420, 252], clock: [342, 48, 9], dark: [24, 236], twin: { from: [228, 164, 48, 84], to: [396, 164] } },
  sky: { h: 270, wall: [440, 120], floor: [230, 256], far: [106, 176] },
  slow: { h: 260, glass: [364, 16, 24, 54], wall: [236, 60], floor: [150, 252], dark: [60, 176] },
  traffic: { h: 260, glass: [318, 26, 82, 62], wall: [60, 60], floor: [380, 252], dark: [440, 230] },
  van: { h: 190, glass: [54, 12, 28, 32], wall: [104, 60], floor: [260, 184], far: [196, 74] },
};
let on: { a: Air; seen: number; frame: number | null; ack: boolean; kept: HTMLCanvasElement | null } | null = null, tab = "", told: ((i: string) => void) | null = null, lit = new Map<string, number>();
export function hushSet(a: Air | null, view: string, tell: (i: string) => void) { told = tell; if (view !== tab) (tab = view), (on = null); if (!a || a.v !== view || a.o || on?.a.i === a.i || (on && on.ack)) return; on = { a, seen: 0, frame: null, ack: false, kept: null }; }
/** La scena principale della scheda è davvero sullo schermo? */
export const hushRoom = () => { const r = ROOM[tab]; return Boolean(r && performance.now() - (lit.get(tab) ?? -1e9) < 900); };
const mine = (w: number, h: number) => { const r = ROOM[tab]; return r && w === 480 && h === r.h ? r : null; };
export const hushLeave = (_w: number, _h: number) => () => { if (on?.ack) on = null; };
/** Una stanza che trattiene il fiato: il tempo del disegno si ferma, e poi riprende da dove era. */
export function hushClock(w: number, h: number, t: number): number { if (!on || on.a.k !== "fermo" || !mine(w, h) || on.seen < 40) return t; if (on.seen > 40 + 19 * 12) return t; on.frame ??= t; return on.frame; }

const dim = (g: G, x: number, y: number, w: number, h: number, k: number) => { g.fillStyle = `rgba(4,5,12,${k})`; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const px = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Una figura in piedi, senza volto. */
function figure(g: G, cx: number, foot: number, tall: number, k: number, lean = 0) { const n = Math.max(3, Math.round(tall)); for (let i = 0; i < n; i += 1) { const u = i / n, w = u < 0.17 ? Math.sin(((u + 0.02) / 0.19) * Math.PI) * tall * 0.085 : u < 0.22 ? tall * 0.035 : u < 0.62 ? tall * (0.125 - (u < 0.28 ? (0.28 - u) * 0.8 : 0)) : tall * 0.1; dim(g, cx - w + lean * (1 - u), foot - n + i, Math.max(1, w * 2), 1, k); } }
const DRAW: Record<string, (g: G, r: Room, a: Air, t: number, age: number) => void> = {
  // qualcuno fuori, fermo. Più avanti si va, più è vicino
  vetro: (g, r, a) => { if (!r.glass) return; const [x, y, w, h] = r.glass; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const s = [0.34, 0.5, 0.8, 1.25, 1.5][a.z] ?? 0.5; figure(g, x + w * (0.3 + ((a.s % 7) / 7) * 0.4), y + h + (s > 1 ? h * 0.3 : 0), h * s, 0.86); g.restore(); },
  orologio: (g, r) => { if (!r.clock) return; const [x, y, q] = r.clock; px(g, x - q + 1, y - q + 1, q * 2 - 2, q * 2 - 2, "#cfc8b4"); px(g, x, y, q - 2, 1, "#14141c"); px(g, x, y - q + 2, 1, q - 2, "#14141c"); px(g, x, y, 1, 1, "#a02828"); },
  // un'ombra senza chi la fa
  ombra: (g, r, _a, t) => { const [x, y] = r.floor, d = Math.round(Math.sin(t / 2600) * 2); for (let i = 0; i < 46; i += 1) { const w = i < 9 ? 3 + Math.sin((i / 9) * Math.PI) * 4 : 9 - (i > 32 ? (i - 32) * 0.2 : 0); dim(g, x + d * (1 - i / 46) - w + i * 0.5, y - 46 * 0.35 + i * 0.35, w * 2, 1, 0.34); } },
  // passa davanti, una volta sola
  passa: (g, r, _a, _t, age) => { const u = (age - 5000) / 7000; if (u < 0 || u > 1) return; const x = -90 + u * 660; for (let i = 0; i < 90; i += 3) dim(g, x + i, 0, 3, r.h, 0.5 * Math.sin((i / 90) * Math.PI)); },
  // una luce, là in fondo, che risponde
  luce: (g, r, a, t) => { if (!r.far) return; const [x, y] = r.far, q = Math.floor(t / 380) % 24, b = "110100011010000000000000"[q] === "1"; px(g, x + (a.s % 9), y, 2, 2, b ? "#ffe9a8" : "#1a1830"); },
  lontano: (g, r, a, t) => { if (!r.far) return; const [x, y] = r.far, s = [9, 12, 16, 22, 26][a.z] ?? 12; figure(g, x + 24, y, s, 0.92, Math.sin(t / 4000) > 0.98 ? 1 : 0); },
  graffi: (g, r, a) => { const [x, y] = r.wall, n = 5 + a.z * 7; for (let i = 0; i < n; i += 1) { const c = i % 5, q = Math.floor(i / 5), bx = x + (q % 3) * 15, by = y + Math.floor(q / 3) * 11; if (c === 4) for (let j = 0; j < 9; j += 1) dim(g, bx - 1 + j, by + 7 - j * 0.7, 1, 1, 0.75); else dim(g, bx + c * 2, by + ((a.s >> c) & 1), 1, 7, 0.7); } },
  biglietto: (g, r, a) => { const [x, y] = r.wall; px(g, x, y, 34, 15, "#d8d0b8"); px(g, x, y + 14, 34, 1, "#9a917a"); px(g, x + 16, y - 1, 2, 2, "#a83a30"); g.save(); g.fillStyle = "#26222a"; g.font = "8px monospace"; g.textBaseline = "top"; g.fillText((a.t ?? "").slice(0, 7), x + 2, y + 4, 30); g.restore(); },
  cappotto: (g, r, _a, t) => { const [x, y] = r.wall; px(g, x, y - 2, 3, 2, "#8a7a5a"); for (let i = 0; i < 40; i += 1) { const w = 3 + Math.min(8, i * 0.9) + (i > 26 ? (i - 26) * 0.12 : 0); dim(g, x + 1 - w + (i > 30 ? Math.sin(t / 1900) * 0.6 : 0), y + i, w * 2, 1, 0.78); } dim(g, x + 1, y + 6, 1, 32, 0.6); },
  orme: (g, r, _a, _t, age) => { const [x, y] = r.floor, n = Math.min(7, Math.floor(age / 2600)); for (let i = 0; i < n; i += 1) dim(g, x - i * 22 + (i % 2) * 5, y - i * 1.6 - (i % 2) * 4, 7 - i * 0.4, 2, 0.46); },
  occhi: (g, r, _a, t, age) => { if (!r.dark || age < 6000) return; const [x, y] = r.dark; if (Math.floor(t / 260) % 41 === 0) return; px(g, x, y, 1, 1, "#d8c890"); px(g, x + 5, y, 1, 1, "#d8c890"); },
  mano: (g, r, a) => { if (!r.glass) return; const [x, y, w, h] = r.glass, cx = x + 8 + (a.s % Math.max(1, w - 24)), cy = y + h * 0.55; g.fillStyle = "rgba(214,224,236,0.34)"; g.fillRect(Math.round(cx), Math.round(cy), 7, 6); for (let i = 0; i < 4; i += 1) g.fillRect(Math.round(cx) + i * 2, Math.round(cy) - 5 - (i === 1 || i === 2 ? 1 : 0), 1, 5); g.fillRect(Math.round(cx) - 2, Math.round(cy) + 1, 2, 1); g.fillRect(Math.round(cx) + 8, Math.round(cy) - 4, 1, 5); },
  // metà della stanza è un po' più in là, e più scura
  meta: (g, r, _a, _t, age) => { const k = Math.min(0.42, Math.max(0, (age - 3000) / 60_000)); for (let i = 0; i < 12; i += 1) dim(g, 480 - 20 * (i + 1), 0, 20, r.h, k * (1 - i / 12)); },
  // chi c'è due volte
  doppio: (g, r, _a, _t, age) => { if (!r.twin || age < 1500) return; const [x, y, w, h] = r.twin.from, [tx, ty] = r.twin.to; g.save(); g.beginPath(); g.rect(tx + Math.round(w * 0.2), ty, Math.round(w * 0.6), Math.round(h * 0.34)); g.rect(tx + Math.round(w * 0.08), ty + Math.round(h * 0.34), Math.round(w * 0.84), Math.round(h * 0.66)); g.clip(); g.translate(tx + w, ty); g.scale(-1, 1); g.imageSmoothingEnabled = false; g.drawImage(g.canvas, x, y, w, h, 0, 0, w, h); dim(g, 0, 0, w, h, 0.22); g.restore(); },
  // lo specchio resta indietro
  riflesso: (g, r) => { if (!on || !r.still) return; const [x, y, w, h] = r.still; if (!on.kept || on.seen % 24 === 0) { const c = (on.kept ??= Object.assign(document.createElement("canvas"), { width: w, height: h })); c.getContext("2d")!.drawImage(g.canvas, x, y, w, h, 0, 0, w, h); } g.save(); g.translate(x + w, y); g.scale(-1, 1); g.imageSmoothingEnabled = false; g.drawImage(on.kept, 0, 0); g.restore(); },
};
export const HUSH_KINDS = Object.keys(DRAW), HUSH_ROOMS = ROOM;
export function hush(g: G, w: number, h: number, t: number) {
  const r = mine(w, h); if (!r) return; lit.set(tab, performance.now()); if (!on || !on.a.k || on.a.v !== tab) return; if (!on.seen) on.frame = null; on.seen += 1; if (on.seen === 1) start = performance.now(); const age = performance.now() - start; DRAW[on.a.k]?.(g, r, on.a, t, age);
  if (!on.ack && age > (on.a.k === "fermo" ? 9000 : on.a.k === "passa" ? 9000 : 6000)) on.ack = true, told?.(on.a.i);
}
let start = 0;
export const hushSeed = (s: string) => hash(s);
