// Il pedinamento visto dalla strada: palazzi veri di quella città, uno dopo l'altro, con chi cammina davanti e voi dietro.
// La parte ferma è fatta a tratti, dipinti quando servono; una macchina da presa larga 480 scorre sopra e ci mette la gente,
// i mezzi, il tempo, e i posti dove nascondersi.
import type { StreetSet } from "../../shared/agency.ts";
import { nearCover, warned, TAIL, type TailPlan, type TailSpec, type TailState } from "../../shared/agency-play.ts";
import type { Face } from "../../shared/crowd.ts";
import { shopsOf, isOpen } from "../../shared/shops.ts";
import { CH, CW, cut, has, NOTHING } from "./agency-icons.ts";
import type { Pose } from "./figure.ts";
import { person, stamp, under } from "./folk-art.ts";
import { hash, Pix, tone, type C } from "./pix.ts";
import { car, falling, SKY, STREET_H, streetPart, type Scene } from "./street-art.ts";
import { write } from "./towns-art.ts";

export const TAIL_W = 480;
export const TAIL_H = STREET_H;
const PART = 480;
const LEAD = 200; // quanta strada c'è prima di dove si comincia
const Y = 130; // la riga dove poggiano i piedi
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;

const parts = new Map<string, Scene>();
function part(st: StreetSet, i: number): Scene {
  const key = `${st.city}|${Math.floor(st.hour * 2)}|${st.weather}|${i}`;
  let q = parts.get(key);
  if (!q) {
    if (parts.size > 6) parts.delete(parts.keys().next().value!);
    const all = shopsOf(st.city);
    const shops = all.filter((_, k) => k % 3 === i % 3).map((kind) => ({ kind, open: isOpen(kind, st.hour) }));
    q = streetPart({ city: st.city, hour: st.hour, day: st.day, weather: st.weather as never, shops, signs: [], people: [], clock: "", asleep: 0, working: 0, home: 0, all: 0 }, i, PART);
    parts.set(key, q);
  }
  return q;
}
/** Prepara il tratto che sta per entrare in scena, per non farlo aspettare. */
export const warmTail = (st: StreetSet, i: number) => void part(st, i);

// ------------------------------------------------------------------ dove ci si nasconde
const COVERS = ["edicola", "colonna", "cabina", "platano", "portone", "fioraio"] as const;
type Cover = (typeof COVERS)[number];
/** Mai due uguali di fila. */
export const coverOf = (seed: number, i: number): Cover => { let k = hash(`${seed}riparo`); for (let j = 0; j < i; j += 1) k += 1 + (hash(`${seed}${j}`) % (COVERS.length - 1)); return COVERS[k % COVERS.length]!; };
/** Come si chiamano, per chi non vede il disegno. */
export const COVER_NAME: Record<Cover, string> = { edicola: "un'edicola", colonna: "una colonna dei manifesti", cabina: "una cabina del telefono", platano: "un albero largo", portone: "un portone profondo", fioraio: "il banco dei fiori" };
const POSTERS: [C, C][] = [["#c83a4a", "#f4e0b0"], ["#2a6a8a", "#f0d050"], ["#e8d8b0", "#a83c2c"], ["#3a3a6a", "#ff9ac0"]];
const DRAW: Record<Cover, (s: Pix, X: number, B: number) => void> = {
  edicola: (s, X, B) => {
    s.box(X - 18, B - 34, 36, 34, "#2f6a52", 0.25), s.p(X - 21, B - 37, 42, 4, "#3f8a6a"), s.p(X - 21, B - 37, 42, 1, "#8ad0a8"), s.p(X - 21, B - 33, 42, 1, "#173a2c");
    for (let i = 0; i < 42; i += 4) s.p(X - 21 + i, B - 32, 2, 3, i % 8 ? "#f0e8d0" : "#c83a4a");
    s.p(X - 14, B - 28, 28, 13, "#ffe0a0"), s.p(X - 14, B - 28, 28, 1, "#fff4d0");
    for (let j = 0; j < 2; j += 1) for (let i = 0; i < 6; i += 1) s.p(X - 13 + i * 5, B - 26 + j * 6, 4, 5, ["#c83a4a", "#3a6ab0", "#e8c040", "#4a9a5a", "#f0f0f0", "#8a4aa0"][(i * 2 + j * 3) % 6]!), s.p(X - 12 + i * 5, B - 25 + j * 6, 2, 1, "#1a1622");
    s.p(X - 17, B - 14, 34, 3, "#8ad0a8"); for (let i = 0; i < 8; i += 1) s.p(X - 16 + i * 4, B - 11, 3, 5, i % 2 ? "#e8e4d4" : "#d8d0b8"), s.p(X - 15 + i * 4, B - 10, 2, 1, "#5a5666");
    s.p(X - 18, B - 4, 36, 1, "#173a2c");
  },
  colonna: (s, X, B) => {
    s.cyl(X - 11, B - 42, 22, 42, "#5a7a5a"); s.p(X - 14, B - 45, 28, 4, "#3f5a44"), s.p(X - 14, B - 45, 28, 1, "#9ac09a"), s.p(X - 9, B - 49, 18, 4, "#4f7054"), s.p(X - 3, B - 53, 6, 4, "#3f5a44"), s.dot(X, B - 54, "#e0c060");
    POSTERS.forEach(([a, b], i) => { const [x, y] = [X - 9 + (i % 2) * 9, B - 38 + (i >> 1) * 16]; s.p(x, y, 9, 14, a), s.p(x + 1, y + 2, 7, 2, b), s.disc(x + 4, y + 8, 2, 2, b), s.p(x + 1, y + 11, 6, 1, b), s.p(x, y, 9, 1, tone(a, 0.3)); });
    s.p(X - 13, B - 4, 26, 4, "#3f5a44"), s.p(X - 13, B - 4, 26, 1, "#8ab08a"); for (let j = 0; j < 40; j += 1) s.veil(X + 7, B - 42 + j, 4, 1, "#0a0c14", 0.35);
  },
  cabina: (s, X, B) => {
    s.box(X - 11, B - 44, 22, 44, "#c02c38", 0.25), s.p(X - 12, B - 46, 24, 3, "#e04a50"), s.p(X - 12, B - 46, 24, 1, "#ff9a8a"), s.p(X - 8, B - 43, 16, 4, "#fff4d8");
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 2; i += 1) s.p(X - 8 + i * 9, B - 37 + j * 8, 7, 7, j < 3 ? "#9ac0d0" : "#7a98a8"), s.p(X - 8 + i * 9, B - 37 + j * 8, 7, 1, "#d8f0f8"), s.line(X - 7 + i * 9, B - 32 + j * 8, X - 4 + i * 9, B - 36 + j * 8, "#e8f8ff");
    s.p(X + 2, B - 28, 5, 8, "#2a2c38"), s.p(X + 3, B - 27, 3, 2, "#8a929e"), s.p(X - 11, B - 3, 22, 3, "#7a1a24");
  },
  platano: (s, X, B) => {
    for (let j = 0; j < 50; j += 1) { const w = 12 + (j < 6 ? (6 - j) * 1.4 : 0) + Math.sin(j / 5) * 1; for (let i = 0; i < w; i += 1) { const k = i / w; const m = ((i * 7 + j * 3) % 11 < 3 || (i + j * 2) % 13 < 2); s.dot(X - w / 2 + i, B - j, tone(m ? "#a8a078" : "#6a6048", 0.22 - k * 0.6)); } }
    s.line(X - 2, B - 46, X - 12, B - 57, "#5a5040", 4), s.line(X + 2, B - 46, X + 13, B - 57, "#5a5040", 4);
    s.disc(X, B, 11, 2, "#4a4238"); for (let i = 0; i < 7; i += 1) s.dot(X - 9 + i * 3, B - 1, "#7a9a4a");
  },
  portone: (s, X, B) => {
    s.p(X - 15, B - 48, 30, 48, "#8a7f6c"), s.p(X - 15, B - 48, 30, 1, "#c8bca4"), s.p(X - 15, B - 48, 2, 48, "#a89c88"), s.p(X + 13, B - 48, 2, 48, "#5c5446"), s.p(X - 17, B - 50, 34, 3, "#9a8e7a"), s.p(X - 17, B - 50, 34, 1, "#c8bca4"), s.p(X - 17, B - 47, 34, 1, "#4a4238"); for (let j = 4; j < 46; j += 7) s.p(X - 15, B - j, 4, 1, "#6a604e"), s.p(X + 11, B - j, 4, 1, "#4a4238");
    s.p(X - 11, B - 44, 22, 44, "#15121c"); for (let j = 0; j < 44; j += 1) s.p(X + 3, B - 44 + j, 8, 1, j % 11 < 1 ? "#1c1420" : "#3a2a24"); s.p(X + 4, B - 40, 6, 14, "#2c2020"), s.p(X + 4, B - 20, 6, 14, "#2c2020"), s.disc(X + 5, B - 22, 1, 1, "#d8b050");
    s.p(X - 4, B - 46, 8, 3, "#e8e0c8"), write(s, X - 3, B - 46, "9", "#1a1622"), s.p(X - 17, B - 2, 34, 2, "#9a9080");
  },
  fioraio: (s, X, B) => {
    s.p(X - 20, B - 38, 40, 5, "#e8e4d8"); for (let i = 0; i < 40; i += 8) s.p(X - 20 + i, B - 38, 4, 6, "#4a9a6a"); s.p(X - 20, B - 38, 40, 1, "#ffffff"), s.p(X - 19, B - 33, 1, 33, "#6a5a48"), s.p(X + 18, B - 33, 1, 33, "#6a5a48");
    for (let j = 0; j < 3; j += 1) { const y = B - 4 - j * 8; s.p(X - 18 + j, y, 36 - j * 2, 3, ["#8a5c36", "#7a5030", "#6a4428"][j]!); for (let i = 0; i < 6; i += 1) { const x = X - 15 + i * 6 + (j % 2) * 2; s.p(x - 1, y - 3, 4, 3, "#5a7a88"), s.line(x, y - 3, x, y - 5, "#3f7a3a"), s.disc(x, y - 6, 2, 2, ["#ff6a8a", "#ffd23d", "#ffffff", "#c070e0", "#ff8a3a", "#6a9aff"][(i + j * 2) % 6]!), s.dot(x, y - 6, "#fff0a0"); } }
  },
};

/** L'icona del gesto, dentro un fumetto. */
function bubble(s: Pix, x: number, y: number, id: string | null, clear: boolean, c: C) {
  const [X, B] = [Math.round(Math.max(2, Math.min(s.w - 38, x - 18))), Math.max(1, y)];
  s.self = 255;
  s.p(X + 1, B, 34, 26, c), s.p(X, B + 1, 36, 24, c), s.p(X + 2, B + 1, 32, 24, clear ? "#f4efe0" : "#8a8c9c"), s.p(X + 1, B + 2, 34, 22, clear ? "#f4efe0" : "#8a8c9c");
  for (let i = 0; i < 5; i += 1) s.p(x - 2 + Math.floor(i / 2), B + 25 + i, 5 - i, 1, i < 4 ? (clear ? "#f4efe0" : "#8a8c9c") : c);
  if (clear && id && has(id)) { const a = cut(id); for (let j = 0; j < CH + 2; j += 1) for (let i = 0; i < CW + 2; i += 1) { const q = a[j * (CW + 2) + i]!; if (q !== NOTHING) s.dot(X + 3 + i, B + 1 + j, q); } }
  else for (let i = 0; i < 3; i += 1) s.disc(X + 11 + i * 7, B + 13, 2, 2, "#3a3c50");
  s.self = 0;
}
const eye = (s: Pix, x: number, y: number, open: boolean, c: C) => { s.self = 255; for (let i = -6; i <= 6; i += 1) { const h = open ? Math.round(3.4 * Math.sqrt(1 - (i * i) / 40)) : 1; s.p(x + i, y - h, 1, h * 2 + 1, i % 12 === 0 ? c : open ? "#ffffff" : c); } if (open) s.disc(x - 2, y, 2, 2, c), s.dot(x - 2, y, "#120e18"); s.self = 0; };

const cam = new Pix(TAIL_W, TAIL_H);
export type TailView = { street: StreetSet; spec: TailSpec; plan: TailPlan; st: TailState; /** quanto è passato dall'ultimo decimo di secondo, 0-1 */ frac: number; prev: { me: number }; face: Face; trench: boolean; /** il fumetto che si accende quando si annota */ flash: { ok: boolean; at: number } | null };
export function drawTail(g: G, v: TailView, t: number) {
  const { plan, st, spec } = v;
  const k = st.end ? 1 : v.frac;
  const at = Math.min(plan.T, st.t);
  const seg = plan.segs[plan.at[at]!]!;
  const tx = plan.x[at]! + (plan.x[Math.min(plan.T, at + 1)]! - plan.x[at]!) * k + LEAD;
  const me = v.prev.me + (st.me - v.prev.me) * k + LEAD;
  const d = tx - me;
  // la macchina da presa sta sui due, e se si allontanano segue chi scappa
  const cx = Math.round(Math.max(0, me - 150 + Math.max(0, d - 170) * 0.55));
  const i0 = Math.floor(cx / PART);
  const A = part(v.street, i0);
  const off = cx - i0 * PART;
  const B = off ? part(v.street, i0 + 1) : A;
  const s = cam;
  const cp = <T extends Uint32Array | Float32Array | Uint8Array>(dst: T, a: T, b: T) => { for (let y = 0; y < TAIL_H; y += 1) { const o = y * PART; dst.set(a.subarray(o + off, o + PART) as never, o); if (off) dst.set(b.subarray(o, o + off) as never, o + PART - off); } };
  cp(s.base, A.s.base, B.s.base), cp(s.a, A.s.a, B.s.a), cp(s.e, A.s.e, B.s.e), cp(s.z, A.s.z, B.s.z), cp(s.lr, A.s.lr, B.s.lr), cp(s.lg, A.s.lg, B.s.lg), cp(s.lb, A.s.lb, B.s.lb);
  s.begin();
  const night = A.sky.night;
  const on = night > 0.3;
  // la luna viaggia con voi
  if (on && !A.sky.grey) for (let j = -6; j <= 6; j += 1) for (let i = -6; i <= 6; i += 1) { const [X, Y2] = [392 + i, 26 + j]; if (i * i + j * j < 38 && s.e[Y2 * TAIL_W + X] === SKY) s.self = 255, s.dot(X, Y2, i + j > 4 ? "#b8c0e0" : (i * 3 + j * 5) % 7 === 0 ? "#c8cee8" : "#eef0ff"), s.self = 0; }
  for (const [q, dx] of [[A, -off], [B, PART - off]] as const) {
    if (q === B && !off) continue;
    for (const [i, w] of q.tv.entries()) if (Math.sin(t / 230 + i * 3) + Math.sin(t / 87 + i) > 0.5) for (let y = 0; y < w.h; y += 1) for (let x = 0; x < w.w; x += 1) s.beam(w.x + x + dx, w.y + y, ["#ffffff", "#8ad4ff", "#ff9ac0"][i % 3]!, 0.16);
    if (night > 0.2) q.steam.slice(0, 4).forEach((x0, i) => { for (let z0 = 0; z0 < 6; z0 += 1) { const z = (t / 70 + z0 * 7 + i * 11) % 42; s.veil(Math.abs(x0) + dx + Math.sin(z / 6 + i + z0) * 3, 150 - z * 0.7, 2 + z / 9, 2, on ? "#8a94b8" : "#ffffff", 0.24 * (1 - z / 42)); } });
  }
  const X = (x: number) => x - cx;
  const folk: { y: number; f: () => void }[] = [];
  const wet = A.wet;
  const snow = v.street.weather === "neve";
  // i ripari, con un segno a terra quando ci siete vicino
  plan.covers.forEach((c, i) => {
    const x = X(c + LEAD);
    if (x < -40 || x > TAIL_W + 40) return;
    const kind = coverOf(spec.seed, i);
    folk.push({ y: Y - 0.5, f: () => stamp(s, `riparo:${kind}`, x, Y, false, (q, a, b) => DRAW[kind](q, a, b)) });
    if (!st.end && Math.abs(c - st.me) <= TAIL.cover && !st.hid) { const y = 68 + (Math.sin(t / 160) > 0 ? 1 : 0); s.self = 255, s.p(x - 3, y, 7, 2, "#4aff9c"), s.p(x - 2, y + 2, 5, 1, "#4aff9c"), s.p(x - 1, y + 3, 3, 1, "#4aff9c"), s.dot(x, y + 4, "#4aff9c"), s.self = 0; }
  });
  // la gente che passa, per conto suo
  const h = v.street.hour;
  const n = h > 7 && h < 21.5 ? 11 : 4;
  const L = TAIL_W + 160;
  for (let i = 0; i < n; i += 1) {
    const z = hash(`${v.street.city}${spec.seed}${i}`);
    const dir = z % 2 ? 1 : -1;
    const wx = i * (L / n) + ((z >>> 6) % 40) + (dir * t * (7 + (z % 6))) / 1000 - cx;
    const x = ((wx % L) + L) % L - 80;
    const y = Y + ((z >>> 4) % 2 ? 2 : -3);
    folk.push({ y, f: () => (under(s, x, y), person(s, x, y, null, { pose: "walk", frame: Math.floor((t * (7 + (z % 6))) / 1550 + i), dir, seed: z % 61, kit: { umbrella: wet ? ["#8a3a78", "#2a7a8a", "#3a8a5a", "#9a7030"][z % 4]! : null, bag: !wet && z % 3 === 0 ? "#6a4430" : null, hat: snow ? "wool" : null } })) });
  }
  // chi seguite
  const gone = st.end === "ok" && t % 1e9 > 0;
  const act = seg.k === "fa" ? spec.does[seg.i]! : null;
  const looks = seg.k === "volta" || st.end === "visto";
  const wn = !st.end && warned(plan, at);
  const pose: Pose = st.end === "visto" ? "stand" : seg.k === "va" ? "walk" : looks ? "stand" : act ? (/^mano|^inchiostro/.test(act) ? "read" : act === "telefono" ? "phone" : /^vizio|^scarpa|^pelo|^mezzo/.test(act) ? "cup" : "stand") : hash(`${seg.a}`) % 3 ? "stand" : "read";
  const x2 = X(tx);
  const fy = Y + 3;
  if (!gone || st.gone < 1) folk.push({ y: fy, f: () => { under(s, x2, fy); person(s, x2, fy, { face: v.face }, { pose, frame: Math.floor(plan.x[at]! / 3.4 + k), dir: looks ? -1 : 1, kit: { umbrella: wet && pose === "walk" ? "#4a4e6a" : null, hat: snow ? "wool" : null } }); } });
  // voi
  const near = plan.covers.findIndex((c) => Math.abs(c - st.me) <= TAIL.cover);
  const behind = st.hid && near >= 0;
  const x1 = behind ? X(plan.covers[near]! + LEAD) + (coverOf(spec.seed, near) === "portone" ? -4 : -14) : X(me);
  const paper = st.hid && near < 0;
  const y1 = behind ? Y - 1 : Y + 3;
  const mp: Pose = st.busy ? "read" : paper ? "read" : st.hid || !st.mode ? "stand" : st.mode === 2 ? "run" : "walk";
  const kit = { coat: v.trench ? ("trench" as const) : ("giacca" as const), hat: "feltro" as const, umbrella: wet && mp !== "read" && !behind ? "#26222e" : null };
  folk.push({ y: y1, f: () => {
    if (!behind) under(s, x1, y1);
    person(s, x1, y1, null, { pose: mp, frame: Math.floor(st.me / 3.4 + k), dir: 1, seed: 7, kit, dim: behind ? 0.24 : 0, depth: 255 });
    if (paper) { const [a, b] = [x1 + 2, y1 - 33]; s.p(a, b, 15, 13, "#e8e4d4"), s.p(a + 7, b, 1, 13, "#a8a494"), s.p(a + 1, b + 1, 6, 2, "#2a2832"), s.p(a, b, 15, 1, "#ffffff"); for (let i = 0; i < 4; i += 1) s.p(a + 1, b + 7 + i * 2, 5, 1, "#8a8678"), s.p(a + 9, b + 7 + i * 2, 5, 1, "#8a8678"); for (const q of [3, 10]) s.disc(a + q, b + 5, 1, 1, "#1a1622"); }
  } });
  folk.sort((a, b) => a.y - b.y).forEach((q) => q.f());
  if (wet) { const wob = (y: number) => Math.round(Math.sin(y * 1.3 + t / 230) * 1.4); const mask = new Float32Array(TAIL_W * TAIL_H); cp(mask, A.puddle, B.puddle), s.mirror(137, TAIL_H, mask, wob, 1.9); }
  // un'auto ogni tanto, con i fari accesi
  { const slot = Math.floor(t / 9000); const c = (t % 9000) / 1000; const z = hash(`${spec.seed}auto${slot}`); if (c < 6 && (h > 6 || z % 3 === 0)) { const dir = z % 2 ? 1 : -1; const x = Math.round(dir > 0 ? -60 + (c / 6) * 600 : 540 - (c / 6) * 600); car(s, x, 156, ["#a83c3c", "#3c5a8c", "#d8d0bc", "#3a6a58", "#c88a3c"][z % 5]!, "#22202c", z % 5 === 0 ? "furgone" : "auto", on, dir, t); } }
  // il filo rosso fra voi e chi seguite: verde se ci vedete bene, rosso se siete troppo vicino o troppo lontano
  if (!st.end) {
    const c: C = d < TAIL.near ? "#ff4a5a" : d < TAIL.read ? "#4aff9c" : d < spec.lose - 34 ? "#ffd23d" : "#ff4a5a";
    s.self = 255;
    for (let i = Math.max(0, x1 + 8); i < Math.min(TAIL_W, x2 - 7); i += 1) if (Math.floor(i + t / 60) % 6 < 3) s.dot(i, 141, c);
    s.p(x1 + 6, 139, 1, 5, c), s.p(x2 - 7, 139, 1, 5, c);
    s.self = 0;
  }
  falling(s, TAIL_W, v.street.weather, t, on);
  // sopra la testa
  if (st.end === "visto") s.self = 255, s.p(x2 - 1, 80, 4, 9, "#ff4a5a"), s.p(x2 - 1, 91, 4, 3, "#ff4a5a"), s.p(x2, 80, 1, 9, "#ffb0a0"), s.self = 0;
  else if (looks) eye(s, x2, 90, true, "#ff4a5a");
  else if (act) bubble(s, x2, 62, act, d < TAIL.read, st.notes[seg.i] ? "#2f9a5a" : "#1a1622");
  else if (wn) eye(s, x2, 91, false, "#ffb42a");
  else { const b = 86 + (Math.sin(t / 200) > 0 ? 1 : 0); s.self = 255, s.p(x2 - 5, b, 11, 1, "#1a1622"), s.p(x2 - 4, b, 9, 3, "#ff4a5a"), s.p(x2 - 4, b, 9, 1, "#ffa0a0"), s.p(x2 - 3, b + 3, 7, 1, "#ff4a5a"), s.p(x2 - 2, b + 4, 5, 1, "#ff4a5a"), s.p(x2 - 1, b + 5, 3, 1, "#ff4a5a"), s.dot(x2, b + 6, "#ff4a5a"), s.self = 0; }
  if (v.flash && t - v.flash.at < 700) { const z = (t - v.flash.at) / 700; s.self = 255; const c = v.flash.ok ? "#4aff9c" : "#ff6a7a"; const yy = 84 - z * 14; v.flash.ok ? (s.line(x1 - 5, yy + 3, x1 - 2, yy + 6, c, 2), s.line(x1 - 2, yy + 6, x1 + 5, yy - 2, c, 2)) : (s.line(x1 - 4, yy - 2, x1 + 4, yy + 6, c, 2), s.line(x1 + 4, yy - 2, x1 - 4, yy + 6, c, 2)); s.self = 0; }
  // più danno nell'occhio, più si stringe il bordo
  if (st.sus > 45) { const q = (st.sus - 45) / 55; s.fog((x, y) => { const e = Math.min(x, TAIL_W - 1 - x, (y + 6) * 1.6, (TAIL_H + 5 - y) * 1.6); return e < 34 ? (1 - e / 34) * q * (0.5 + Math.sin(t / 140) * 0.12) : 0; }, "#a01c34"); }
  s.flush(g);
}
