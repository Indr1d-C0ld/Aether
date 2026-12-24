// Il cielo di una città visto da un tetto: nuvole, sole o luna, il monumento in fondo, tre file di case, e davanti il tetto su
// cui si sta: antenne, comignoli, cisterne, panni stesi, piccioni. Le tegole o il cemento sono quelli di quella città.
import { sculpt } from "./blob.ts";
import { Pix, bayer, grain, hash, mix, rnd, skyAt, smooth, tone, type C, type Sky } from "./pix.ts";
import type { Hit } from "./street-art.ts";
import { townOf, type Style } from "./towns-art.ts";

export const ROOF_W = 480;
export const ROOF_H = 160;
export type RoofView = { city: string; hour: number; weather: string; seed: number };
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const PITCH: Style[] = ["med", "haus", "gable", "terra", "brick"];
type Bird = { x: number; y: number; z: number };
type Scene = { key: string; s: Pix; sky: Sky; birds: Bird[]; cloth: { x0: number; x1: number; y: number; c: C; w: number; h: number; k: number }[]; blink: [number, number][]; smoke: [number, number][]; lx: number; /** il sole, la luna, o la nuvola più grossa */ sun: [number, number] };
let made: Scene | null = null;

function roofTiles(s: Pix, x0: number, x1: number, y: number, h: number, c: C, slope: number, seed: number) {
  for (let j = 0; j < h; j += 1) for (let x = Math.round(x0 - j * slope); x < x1 + j * slope; x += 1) { const row = Math.floor(j / 4); const u = (x + (row % 2) * 3 + 600) % 6; const z = grain(Math.floor((x + (row % 2) * 3 + 600) / 6), row, seed); s.dot(x, y + j, tone(c, (j % 4 === 3 ? -0.42 : j % 4 === 0 ? 0.16 : 0) + (u === 0 ? -0.24 : u === 2 ? 0.12 : 0) + (z < 0.12 ? -0.2 : z > 0.9 ? 0.14 : 0))); }
  s.p(x0 - 1, y - 2, x1 - x0 + 2, 3, tone(c, 0.18)), s.p(x0 - 1, y + 1, x1 - x0 + 2, 1, tone(c, -0.4));
}
const aerial = (s: Pix, x: number, y: number, k: number, c: C) => {
  if (k === 0) { s.p(x, y - 34, 1, 34, c); for (let i = 0; i < 6; i += 1) s.p(x - 9 + i, y - 32 + i * 3, 18 - i * 2, 1, c), s.p(x - 9 + i, y - 33 + i * 3, 1, 3, c), s.p(x + 8 - i, y - 33 + i * 3, 1, 3, c); }
  else if (k === 1) { s.p(x, y - 40, 1, 40, c), s.p(x - 13, y - 37, 27, 1, c); for (let i = -13; i < 14; i += 4) s.p(x + i, y - 40, 1, 7, c); s.line(x, y - 26, x - 8, y, c), s.line(x, y - 26, x + 8, y, c); }
  else if (k === 2) { s.p(x, y - 12, 2, 12, c), sculpt(s, [{ x: x - 2, y: y - 18, rx: 9, ry: 10, a: -0.5, d: 3, c: "#cfd6e0" }], { line: 0.35 }), s.line(x - 3, y - 18, x - 13, y - 25, "#8a929e"), s.p(x - 14, y - 27, 3, 3, "#5a626e"); }
  else { s.p(x, y - 24, 1, 24, c); for (let i = 0; i < 9; i += 1) s.p(x - 6, y - 23 + i, 1, 1, c), s.p(x + 6, y - 23 + i, 1, 1, c); s.p(x - 6, y - 23, 13, 1, c), s.p(x - 6, y - 15, 13, 1, c); }
};

function build(v: RoofView, key: string): Scene {
  const s = new Pix(ROOF_W, ROOF_H);
  const W = ROOF_W;
  const sky = skyAt(v.hour, v.weather);
  const town = townOf(v.city);
  const on = sky.night > 0.3;
  const q = rnd(hash(v.city) + v.seed);
  s.ambient(sky.light, Math.max(0.42, sky.lightK * 0.95));
  // il cielo prende quasi tutto il quadro
  for (let y = 0; y < 128; y += 1) for (let x = 0; x < W; x += 1) { const k = Math.max(0, Math.min(1, (y / 122) ** 0.92 + bayer(x, y) * 0.06)); s.g(x, y, 1, 1, k < 0.5 ? mix(sky.top, sky.mid, k * 2) : mix(sky.mid, sky.low, (k - 0.5) * 2)); }
  const clear = !sky.grey;
  if (sky.night > 0.55 && clear) for (let i = 0; i < 170; i += 1) { const [x, y] = [grain(i, 1, v.seed) * W, grain(i, 2, v.seed) ** 1.3 * 92]; const b = grain(i, 3, 1); s.g(x, y, 1, 1, b > 0.9 ? "#ffffff" : b > 0.5 ? "#a8b4e0" : "#5c6498"); if (b > 0.965) s.g(x - 1, y, 3, 1, "#cfe4ff"), s.g(x, y - 1, 1, 3, "#cfe4ff"); }
  const day = v.hour > 6.2 && v.hour < 18.9;
  const u = day ? (v.hour - 6.2) / 12.7 : ((v.hour + 24 - 18.9) % 24) / 11.3;
  const [sx, sy] = [Math.round(W * (0.1 + u * 0.8)), Math.round(98 - Math.sin(u * Math.PI) * 78)];
  if (clear) {
    const warm = day && (v.hour < 8.4 || v.hour > 16.6);
    for (let r = 46; r > 0; r -= 1) for (let a = 0; a < r * 7; a += 1) { const [x, y] = [sx + Math.cos(a / r) * r, sy + Math.sin(a / r) * r]; if (y > 126 || (Math.round(x) + Math.round(y)) % 2) continue; const i = Math.round(y) * W + Math.round(x); if (x >= 0 && x < W && y >= 0) s.a[i] = mix(s.a[i]!, day ? (warm ? "#ffb46a" : "#fff4d8") : "#6a78b8", (1 - r / 46) * (day ? 0.55 : 0.3)); }
    s.self = 255; if (day) s.disc(sx, sy, 9, 9, warm ? "#ffd890" : "#fff8dc"), s.disc(sx, sy, 7, 7, warm ? "#fff0b8" : "#ffffff"); else { s.ball(sx, sy, 9, "#e4e8f4", 0.14); for (const [dx, dy, r] of [[-3, -2, 2], [3, 2, 2], [-1, 4, 1], [4, -4, 1]] as const) s.disc(sx + dx, sy + dy, r, r, "#b4bcd4"); } s.self = 0;
  }
  // le nuvole: cumuli modellati, con la pancia in ombra
  const nc = v.weather === "sereno" ? 3 : v.weather === "afa" ? 2 : v.weather === "nebbia" ? 0 : 9;
  let sun: [number, number] = clear ? [sx, Math.min(sy, 96)] : [W / 2, 50];
  for (let n = 0; n < nc; n += 1) { const [cx, cy, w] = [q() * W, 18 + q() * (sky.grey ? 58 : 46), 26 + q() * 44]; if (!clear && !n) sun = [Math.round(cx), Math.round(cy)]; const hi = sky.grey ? mix(sky.low, on ? "#2c3450" : "#e8edf4", 0.42) : mix(sky.low, on ? "#5a5280" : "#ffffff", on ? 0.35 : 0.8); const lo = mix(hi, sky.mid, 0.6); for (let x = -w; x <= w; x += 1) { const e = Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); const top = e * (7 + smooth(cx + x, n * 9, 9, n) * 17 + smooth(cx + x, n * 5, 4, n + 7) * 5); const bot = e * 4; for (let j = -Math.round(top); j <= bot; j += 1) { const k = (j + top) / (top + bot + 0.1) + bayer(Math.round(cx + x), Math.round(cy + j)) * 0.22; s.g(cx + x, cy + j, 1, 1, k < 0.3 ? tone(hi, 0.14) : k < 0.62 ? hi : k < 0.84 ? mix(hi, lo, 0.6) : lo); } } }
  // in fondo: la città, il monumento, la foschia
  s.self = 244;
  const far = (y: number, h0: number, h1: number, c: C, sd: number, skip: number) => { const r = rnd(hash(v.city) + sd); for (let x = -5; x < W; ) { const w = 11 + Math.floor(r() * 17); const h = h0 + Math.floor(r() * h1); if (Math.abs(x + w / 2 - lx) > skip) { const cc = tone(c, (r() - 0.5) * 0.12); s.p(x, y - h, w, h + 30, cc), s.p(x, y - h, 1, h + 20, tone(cc, 0.1)), r() < 0.5 && s.p(x + 3, y - h - 4, 4, 4, cc), r() < 0.4 && s.p(x + w - 4, y - h - 9, 1, 9, cc); for (let j = 3; j < h - 2; j += 4) for (let i = 2; i < w - 2; i += 3) { const z = r(); if (on ? z < 0.36 : z < 0.7) s.p(x + i, y - h + j, 1, 2, on ? (z < 0.27 ? "#ffcf80" : "#a8d0f0") : tone(cc, -0.12)); } } x += w; } };
  const lx = Math.round(W * (0.3 + (hash(`${v.city}tetto`) % 100) / 250));
  far(108, 7, 13, mix(sky.far, sky.low, 0.42), 3, 34), town.far(s, lx, 110, on ? mix(sky.far, "#c09070", 0.3) : tone(sky.far, -0.1), on), far(116, 6, 17, mix(sky.far, sky.near, 0.36), 11, 40);
  for (let y = 84; y < 128; y += 1) s.veil(0, y, W, 1, sky.low, (Math.floor(((y - 84) / 44) * 5) / 5) * (v.weather === "nebbia" ? 0.95 : 0.36));
  s.self = 0;
  // la fila di mezzo: tetti con gli abbaini accesi
  const style = town.styles[0]!;
  const pitch = PITCH.includes(style);
  const tile = style === "med" || style === "terra" ? "#b8603c" : style === "haus" ? "#5a6478" : style === "gable" ? "#8a4434" : "#6a5450";
  const smoke: [number, number][] = [];
  const blink: [number, number][] = [];
  // sotto le falde ci sono i muri, con qualche finestra: niente buchi fra una casa e l'altra
  for (let x = 0; x < W; x += 1) { const top = 119 + Math.floor(smooth(x, 3, 22, v.seed) * 5); s.p(x, top, 1, 141 - top, tone(town.walls?.[0] ?? "#8a8078", -0.3 + (Math.floor(x / 23) % 3) * 0.06)); }
  for (let x = 4; x < W; x += 9) if (q() < 0.8) s.g(x, 128, 4, 6, on && q() < 0.45 ? "#ffd080" : tone(sky.mid, -0.4), on ? 255 : 40);
  for (let x = -10; x < W; ) { const w = 40 + Math.floor(q() * 36); const y = 112 + Math.floor(q() * 8); if (pitch) { roofTiles(s, x + 8, x + w - 8, y, 16, tone(tile, (q() - 0.5) * 0.2), 0.5, x); const d = x + w / 2 + (q() - 0.5) * 14; s.box(d - 6, y + 3, 12, 11, "#d8ccb4"), s.g(d - 4, y + 5, 8, 7, on ? "#ffd080" : tone(sky.mid, -0.2), on ? 255 : 60), s.p(d, y + 5, 1, 7, "#5a4a40"), s.p(d - 7, y + 1, 14, 3, tone(tile, -0.2)); const cx = x + 12 + q() * (w - 26); s.bricks(cx, y - 12, 9, 15, "#a85c44", { bw: 4, bh: 2 }), s.p(cx - 1, y - 14, 11, 3, "#8a929e"), s.p(cx + 1, y - 17, 3, 3, "#b8603c"), s.p(cx + 6, y - 17, 3, 3, "#b8603c"), smoke.push([cx + 2, y - 19]); } else { const c = ["#8a909c", "#a89c8a", "#7a8896", "#9a8a8a"][Math.floor(q() * 4)]!; s.box(x, y - 6, w - 2, 40, c, 0.12), s.p(x, y - 8, w - 2, 3, tone(c, 0.2)); for (let i = 5; i < w - 9; i += 10) for (let j = 2; j < 24; j += 9) s.g(x + i, y + j, 6, 6, on && q() < 0.5 ? (q() < 0.7 ? "#ffd080" : "#8ad0f0") : tone(sky.mid, -0.35), on ? 255 : 40); s.box(x + 6, y - 15, 13, 8, "#b8c0c8"), s.p(x + 8, y - 13, 9, 1, "#5a626e"), s.p(x + 8, y - 11, 9, 1, "#5a626e"); if (q() < 0.4) aerial(s, x + w - 12, y - 8, 1, tone(sky.near, -0.2)), blink.push([x + w - 12, y - 49]); } x += w; }
  // il tetto su cui si sta
  const deck = pitch ? tone(tile, 0.06) : style === "sand" ? "#c8a880" : style === "trop" ? "#b0a490" : "#8c929c";
  if (pitch) roofTiles(s, -8, W + 8, 138, 24, deck, 0, 5); else { s.p(0, 134, W, 5, tone(deck, 0.24)), s.p(0, 139, W, 2, tone(deck, -0.5)), s.p(0, 141, W, 20, deck); for (let y = 141; y < ROOF_H; y += 1) for (let x = 0; x < W; x += 1) { const z = smooth(x, y * 2, 13, 4); s.dot(x, y, tone(deck, (Math.floor(z * 5) - 2) * 0.05 + (x % 58 === 0 ? -0.24 : 0) + (grain(x, y, 2) > 0.94 ? 0.14 : 0))); } if (["pioggia", "temporale"].includes(v.weather)) for (let i = 0; i < 5; i += 1) { const px = q() * W; for (let x = -18; x < 19; x += 1) s.p(px + x, 152, 1, Math.max(0, 4 - Math.abs(x) / 5), mix(sky.mid, sky.low, 0.4)); } }
  const ink = on ? "#1a1c2c" : "#3a4050";
  // comignoli, cisterne, antenne: una cosa ogni sessanta punti, in un ordine suo
  const cloth: Scene["cloth"] = [];
  const birds: Bird[] = [];
  const kinds = ["antenna", "comignolo", "antenna", "cisterna", "panni", "scala", "parabola", "piante"];
  for (let i = 0, x = 24; x < W - 20; i += 1) {
    const k = kinds[(i + hash(v.city + v.seed)) % kinds.length]!;
    if (k === "antenna") aerial(s, x, 140, Math.floor(q() * 2), ink), aerial(s, x + 21, 142, 3, ink), birds.push({ x: x + 4, y: 103, z: i });
    else if (k === "parabola") aerial(s, x + 6, 142, 2, "#8a929e"), aerial(s, x + 28, 141, 0, ink);
    else if (k === "comignolo") { s.drop(x + 12, 141, 22, 5, 0.6), s.bricks(x, 112, 24, 30, "#b0654a", { bw: 6, bh: 3, seed: i }), s.p(x + 21, 112, 3, 30, "#6a3a30"), s.box(x - 2, 109, 28, 4, "#a8a498"); for (const d of [2, 14]) s.cyl(x + d, 100, 8, 9, "#b8683c", 0.4), s.p(x + d - 1, 99, 10, 2, "#8a4a2c"); smoke.push([x + 5, 97], [x + 17, 97]), birds.push({ x: x + 24, y: 109, z: i }); }
    else if (k === "cisterna") { s.drop(x + 16, 142, 26, 5, 0.6); for (const d of [1, 27]) s.p(x + d, 122, 3, 20, "#5a4030"); s.line(x + 2, 141, x + 28, 123, "#5a4030", 2); for (let w = 0; w < 32; w += 1) { const e = (w - 15.5) / 15.5; s.p(x + w, 98, 1, 25 + Math.round(Math.sqrt(1 - e * e) * 2), tone("#a87a50", (w % 5 === 0 ? -0.3 : 0) + 0.16 - (e + 0.35) * 0.3)); } for (const y of [102, 110, 118]) s.p(x, y, 32, 1, "#3a3a44"); for (let j = 0; j < 11; j += 1) s.p(x + 15 - j * 1.5, 87 + j, j * 3 + 2, 1, tone("#5a6474", 0.1 - j * 0.02)); birds.push({ x: x + 15, y: 87, z: i }); }
    else if (k === "panni") { for (const d of [0, 66]) s.cyl(x + d, 104, 3, 38, "#7a828e"), s.p(x + d - 5, 105, 13, 2, "#7a828e"); s.sag(x + 1, 107, x + 67, 107, 4, "#e8ecf0"); [["#e8584a", 11, 16], ["#f0f0ec", 14, 19], ["#4a8ac8", 9, 13], ["#f0c850", 12, 17], ["#6ab08a", 8, 11]].forEach(([c, w, h], n) => cloth.push({ x0: x + 5 + n * 12.5, x1: 0, y: 108 + Math.round(Math.sin(((n * 12.5 + 8) / 66) * Math.PI) * 4), c: c as C, w: Math.min(11, w as number), h: h as number, k: n })); x += 30; }
    else if (k === "scala") { s.box(x, 116, 34, 26, tone(deck, 0.12), 0.2), s.box(x - 2, 112, 38, 5, tone(deck, -0.14)), s.p(x + 11, 123, 12, 19, "#5a3a2c"), s.p(x + 11, 123, 12, 1, "#a8785a"), s.dot(x + 20, 133, "#f0d070"), s.g(x + 15, 118, 5, 3, "#ffe0a0"); if (on) s.lamp(x + 17, 122, 34, "#ffc878", 0.7); }
    else { for (let n = 0; n < 3; n += 1) { const px = x + n * 13; s.box(px, 134, 11, 8, "#b8623c", 0.3), sculpt(s, [{ x: px + 5, y: 128, rx: 6.5, ry: 8, c: ["#5aa04a", "#6ab058", "#4a9044"][n]! }], { fur: 0.5 }), s.p(px + 3, 124, 2, 2, ["#f05a5a", "#ffd050", "#f0a0d0"][n]!), s.p(px + 7, 128, 2, 2, ["#f05a5a", "#ffd050", "#f0a0d0"][n]!); } }
    x += 52 + Math.floor(q() * 18);
  }
  if (v.weather === "neve") for (let x = 0; x < W; x += 1) { let up = true; for (let y = 90; y < ROOF_H; y += 1) { const i = y * W + x; const solid = s.e[i]! < 200; if (solid && up) { const h = 1 + Math.floor(smooth(x, y, 6, 2) * 3); for (let j = 0; j < h; j += 1) s.dot(x, y + j, "#eef3fa"); y += 4; } up = !solid; } }
  s.develop();
  return (made = { key, s, sky, birds, cloth, blink, smoke, lx, sun });
}
/** Lo stesso panorama visto da dentro, per le finestre di casa: la parte ferma già finita, e dov'è il monumento. */
export function outlook(v: RoofView): { px: Uint32Array; lx: number } {
  const q = made;
  const { s, lx } = build(v, "finestra");
  made = q;
  return { px: s.base, lx };
}
export function drawRoofs(g: G, v: RoofView, t: number): (Hit & { tag?: string })[] {
  const key = `${v.city}|${Math.floor(v.hour * 4)}|${v.weather}|${v.seed}`;
  const m = made?.key === key ? made : build(v, key);
  const { s, sky } = m;
  const W = ROOF_W;
  const on = sky.night > 0.3;
  s.begin();
  const wind = v.weather === "vento" ? 2.4 : 1;
  m.smoke.forEach(([x, y], i) => { for (let k = 0; k < 6; k += 1) { const z = (t / 80 + k * 8 + i * 5) % 48; s.veil(x + (z / 5) * wind + Math.sin(z / 5 + i) * 2, y - z * 0.6, 2 + z / 11, 2, on ? "#5a6080" : "#eef0f4", 0.34 * (1 - z / 48)); } });
  for (const [x, y] of m.blink) if (Math.sin(t / 420 + x) > 0) s.g(x, y, 1, 2, "#ff4a4a");
  for (const c of m.cloth) for (let j = 0; j < c.h; j += 1) { const o = Math.round(Math.sin(t / 260 + c.k + j * 0.24) * (j / c.h) * 2.4 * wind); for (let i = 0; i < c.w; i += 1) s.dot(c.x0 + i + o, c.y + j, tone(c.c, Math.sin(i * 0.8 + t / 300 + c.k) * 0.14 - (j === c.h - 1 ? 0.3 : 0))); if (!j) s.dot(c.x0 + 1, c.y - 1, "#d8a868"), s.dot(c.x0 + c.w - 2, c.y - 1, "#d8a868"); }
  // i piccioni: qualcuno posato, uno stormo che gira
  const ink = on ? "#20243a" : "#5a6274";
  for (const b of m.birds) for (let i = 0; i < 2 + (b.z % 2); i += 1) { const x = b.x + i * 6 - 6; if (grain(b.z, i, 3) < 0.3) continue; const nod = Math.sin(t / 340 + i * 2 + b.z) > 0.6 ? 1 : 0; s.p(x, b.y - 3, 4, 3, ink), s.p(x - 1, b.y - 2, 1, 1, ink), s.p(x + 3, b.y - 5 + nod, 2, 2, tone(ink, -0.2)), s.dot(x + 5, b.y - 4 + nod, "#e8b060"), s.p(x + 1, b.y - 3, 2, 1, tone(ink, 0.3)); }
  if (sky.night < 0.7 && v.weather !== "temporale") for (let i = 0; i < 13; i += 1) { const a = t / 2600 + i * 0.14; const cx = W * 0.5 + Math.cos(a) * 170 + Math.sin(i * 7) * 9; const cy = 50 + Math.sin(a * 2) * 17 + Math.cos(i * 5) * 7; const up = Math.floor(t / 90 + i) % 3; s.p(cx - 2, cy - (up === 0 ? 1 : 0), 2, 1, ink), s.dot(cx, cy, ink), s.p(cx + 1, cy - (up === 0 ? 1 : 0) + (up === 2 ? 1 : 0), 2, 1, ink); }
  { const k = (t / 1000) % 61; if (k < 32 && !sky.grey) { const x = Math.round((k / 32) * (W + 30) - 15); const y = 22; if (on) Math.sin(t / 170) > 0.1 && s.g(x, y, 1, 1, "#ff5060"), s.g(x + 4, y, 1, 1, "#ffffff"); else { s.g(x, y, 7, 1, "#eef2f8"), s.g(x + 2, y - 1, 2, 3, "#d8dee8"), s.g(x, y - 1, 1, 1, "#e8584a"); for (let i = 0; i < 40; i += 2) s.beam(x - 3 - i, y, "#ffffff", 0.3 * (1 - i / 40)); } } }
  if (v.weather === "pioggia" || v.weather === "temporale") for (let i = 0; i < W * 0.5; i += 1) { const z = hash(`r${i}`); const y = ((z % 400) + t / (3.2 + (z % 3))) % (ROOF_H + 20) - 8; const x = ((z >>> 9) % (W + 60)) - y * 0.22; for (let k = 0; k < 5; k += 1) s.beam(x - k * 0.22, y + k, on ? "#7a98d0" : "#dfeaff", 0.42); }
  const flash = v.weather === "temporale" && t % 9000 < 230;
  if (flash) { const bx = (Math.floor(t / 9000) * 137) % W; let x = bx; for (let y = 0; y < 112; y += 1) (x += (grain(y, bx) - 0.5) * 4), s.g(x, y, 2, 1, "#ffffff"); s.fog(() => 0.16, "#dfe8ff"); }
  if (v.weather === "neve") for (let i = 0; i < W * 0.55; i += 1) { const z = hash(`f${i}`); const y = ((z % 300) + t / (38 + (z % 30))) % (ROOF_H + 4); const x = (((z >>> 8) % W) + Math.sin(t / 900 + i) * 5 + W) % W; s.g(x, y, z % 6 === 0 ? 2 : 1, z % 6 === 0 ? 2 : 1, "#ffffff"); }
  if (v.weather === "nebbia") { const d = t / 130; s.fog((x, y) => smooth(x + d, y * 2, 34, 3) * 0.5 * Math.min(1, y / 70) + 0.1, on ? "#4a5270" : "#c8d0da"); }
  s.flush(g);
  return [{ id: "", tag: "cielo", x: m.sun[0] - 10, y: m.sun[1] - 10, w: 20, h: 20 }, { id: "", tag: "monumento", x: m.lx - 26, y: 56, w: 52, h: 56 }, ...(flash ? [{ id: "", tag: "lampo", x: ((Math.floor(t / 9000) * 137) % W) - 14, y: 0, w: 28, h: 100 }] : [])];
}
