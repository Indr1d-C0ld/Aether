// Una foto su un tavolo: dove si è (la scrivania, la cucina, il balcone…), il soggetto in mezzo, quattro o cinque cose intorno,
// e la luce di quell'ora: il sole che entra a riquadri dalla finestra, la pioggia grigia, la lampada accesa.
import { petOn } from "./pets-art.ts";
import { sculpt } from "./blob.ts";
import { bayer, grain, hash, mix, rnd, skyAt, smooth, tone, type C, type Pix } from "./pix.ts";
import { MAIN } from "./still-mains.ts";
import { THINGS, oval } from "./still-things.ts";
import { townOf } from "./towns-art.ts";
import type { Pic, SetId } from "../../shared/photo.ts";
import type { Hit } from "./street-art.ts";

const W = 240;
const H = 160;
type Env = { night: boolean; seed: number; pic: Pic; q: () => number };
/** Il cielo di fuori, visto da una finestra o da un balcone. */
export function outside(s: Pix, x: number, y: number, w: number, h: number, p: Pic, roofs = true) {
  const sky = skyAt(p.h, p.w);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const k = Math.max(0, Math.min(1, j / h + bayer(x + i, y + j) * 0.08)); s.g(x + i, y + j, 1, 1, k < 0.5 ? mix(sky.top, sky.mid, k * 2) : mix(sky.mid, sky.low, (k - 0.5) * 2)); }
  if (sky.night > 0.6 && !sky.grey) for (let i = 0; i < w / 6; i += 1) s.g(x + grain(i, 1, 3) * w, y + grain(i, 2, 3) * h * 0.6, 1, 1, "#e8f0ff");
  if (!roofs) return sky;
  const o = s.self;
  s.self = 235;
  const q = rnd(hash(p.city) + 7);
  const on = sky.night > 0.3;
  // il monumento può essere più largo della finestra: quello che esce si rimette com'era
  const [a0, e0] = [s.a.slice(), s.e.slice()];
  townOf(p.city).far(s, Math.round(x + w * (0.3 + q() * 0.4)), y + h - 6, on ? mix(sky.far, "#c09070", 0.3) : tone(sky.far, -0.14), on);
  for (let j = 0, i = 0; j < s.h; j += 1) for (let X = 0; X < s.w; X += 1, i += 1) if (X < x || X >= x + w || j < y || j >= y + h) (s.a[i] = a0[i]!), (s.e[i] = e0[i]!);
  for (let X = x - 3; X < x + w; ) { const bw = 12 + Math.floor(q() * 16); const bh = 9 + Math.floor(q() * 12); const c = on ? sky.near : mix(sky.near, sky.far, 0.35); s.p(Math.max(x, X), y + h - bh, Math.min(x + w, X + bw) - Math.max(x, X), bh, c); for (let j = 3; j < bh; j += 4) for (let i = 2; i < bw - 2; i += 4) if (X + i > x && X + i < x + w - 2) s.p(X + i, y + h - bh + j, 2, 2, on ? (q() < 0.45 ? "#ffd080" : tone(c, -0.2)) : tone(c, 0.18)); q() < 0.5 && X > x && X + 4 < x + w && s.p(X + 4, y + h - bh - 6, 1, 6, c); X += bw; }
  if (p.w === "pioggia" || p.w === "temporale") for (let i = 0; i < w * 0.5; i += 1) { const [X, Y] = [x + grain(i, 5, 9) * w, y + grain(i, 6, 9) * h]; s.veil(X, Y, 1, 5, "#c8dcf0", 0.4); }
  if (p.w === "neve") for (let i = 0; i < w * 0.6; i += 1) s.p(x + grain(i, 5, 9) * w, y + grain(i, 6, 9) * h, i % 4 ? 1 : 2, i % 4 ? 1 : 2, "#ffffff");
  if (p.w === "nebbia") for (let j = 0; j < h; j += 1) s.veil(x, y + j, w, 1, on ? "#3a4258" : "#c8d0dc", 0.25 + (j / h) * 0.5);
  s.self = o;
  return sky;
}
const books = (s: Pix, x: number, y: number, w: number, q: () => number, h = 20) => { for (let X = x; X < x + w - 4; ) { const bw = 3 + Math.floor(q() * 4); const bh = h - 7 + Math.floor(q() * 7); const c = ["#a83a34", "#2f5a8a", "#d8b04c", "#3a7a5a", "#5a3a6a", "#e0d8c4", "#c8683a", "#28303e"][Math.floor(q() * 8)]!; s.box(X, y - bh, bw, bh, c, 0.24), bw > 4 && s.p(X + 1, y - bh + 4, bw - 2, 1, tone(c, 0.5)), bw > 4 && s.p(X + 1, y - 5, bw - 2, 1, tone(c, 0.4)); X += bw; } };
const picture = (s: Pix, x: number, y: number, w: number, h: number, k: number) => { s.p(x + 2, y + 2, w, h, "#00000a"), s.box(x, y, w, h, ["#2a2420", "#c8a868", "#e8e4dc"][k % 3]!, 0.3), s.p(x + 2, y + 2, w - 4, h - 4, "#f0ece0"); for (let j = 4; j < h - 4; j += 1) for (let i = 4; i < w - 4; i += 1) { const u = (i - 4) / (w - 8); const v = (j - 4) / (h - 8); s.dot(x + i, y + j, k % 4 === 0 ? (v > 0.62 + Math.sin(u * 7) * 0.08 ? "#2f6a5a" : Math.hypot(u - 0.7, v - 0.3) < 0.14 ? "#f8c050" : mix("#e88a5a", "#f8d8a0", v)) : k % 4 === 1 ? ((Math.floor(u * 4) + Math.floor(v * 5)) % 3 === 0 ? "#d8483c" : (Math.floor(u * 5) + Math.floor(v * 3)) % 2 ? "#2a4a8a" : "#f0d060") : k % 4 === 2 ? (Math.hypot(u - 0.5, v - 0.42) < 0.24 ? "#e8b890" : v > 0.66 ? "#3a4a6a" : "#8ab0c0") : (Math.abs(Math.sin(u * 9 + v * 4)) > 0.7 ? "#16303a" : "#58b0a8")); } };
/** Il piano: legno, marmo, stoffa. Si apre un poco verso chi guarda. */
const plank = (s: Pix, y0: number, c: C, seed: number, n = 7) => { for (let y = y0; y < H; y += 1) { const z = 0.72 + ((y - y0) / (H - y0)) * 0.5; for (let x = 0; x < W; x += 1) { const u = (x - W / 2) / z + 400; const k = Math.floor(u / (120 / n)); const edge = Math.abs(u / (120 / n) - k) < 0.04; const v = smooth(u * 1.4, y * 0.3, 5, seed + k) * 0.7 + smooth(u * 4, y * 0.6, 3, seed + k + 9) * 0.3; s.dot(x, y, edge ? tone(c, -0.42) : tone(c, (v - 0.5) * 0.36 + (grain(k, 1, seed) - 0.5) * 0.14)); } } s.p(0, y0, W, 1, tone(c, 0.3)); };

const SETS: Record<SetId, (s: Pix, e: Env) => void> = {
  scrivania: (s, { seed, q }) => {
    const c = ["#4a6a7a", "#7a5a6a", "#5a6a54", "#8a7a5a"][seed % 4]!; s.plaster(0, 0, W, 70, c, 0.08, seed);
    s.p(0, 30, W, 4, "#6a4428"), s.p(0, 30, W, 1, "#a87850"), s.p(0, 34, W, 2, "#2a1810"), s.veil(0, 36, W, 5, "#0a0810", 0.3); books(s, 2, 30, 62, q), books(s, 176, 30, 62, q); for (const x of [30, 208]) s.p(x, 34, 3, 8, "#4a2e1a");
    s.box(72, 20, 14, 10, "#c86a3c"), sculpt(s, [{ x: 79, y: 14, rx: 11, ry: 9, c: "#4f9a4a" }, { x: 70, y: 20, rx: 6, ry: 5, c: "#3f8a40" }], { fur: 0.4 }); picture(s, 150, 6, 22, 24, seed);
    [[12, 42, "#f0e8a0"], [40, 40, "#a8d8e8"], [196, 42, "#f0b0b8"], [218, 44, "#f0e8a0"]].forEach(([x, y, k], i) => { s.p((x as number) + 1, (y as number) + 1, 17, 17, "#0c0c14"), s.p(x as number, y as number, 17, 17, k as C), s.p((x as number) + 7, y as number, 3, 2, "#d8302c"); for (let j = 5; j < 14; j += 3) s.p((x as number) + 2, (y as number) + j, 6 + ((i * 5 + j) % 7), 1, "#4a4a58"); });
    plank(s, 68, ["#9a6840", "#7a4a30", "#b88a5a"][seed % 3]!, seed);
  },
  cucina: (s, { seed, q }) => {
    const a = ["#e8e4d8", "#d8e8e4", "#f0dcc0"][seed % 3]!; s.tiles(0, 0, W, 72, a, { s: 13, seed, alt: seed % 2 ? tone(a, -0.08) : undefined, gap: tone(a, -0.3) }); for (let i = 0; i < W; i += 14) s.p(i, 42, 13, 13, ["#3a6a9a", "#c8683a", "#3a7a5a"][seed % 3]!), s.p(i + 4, 46, 5, 5, "#f8f0e0"), s.p(i + 6, 44, 1, 9, "#f8f0e0"), s.p(i + 2, 48, 9, 1, "#f8f0e0");
    s.p(0, 25, 92, 4, "#8a5a34"), s.p(0, 25, 92, 1, "#d8a070"), s.veil(0, 29, 92, 4, "#0a0810", 0.35); ["#c8483a", "#e8c050", "#5a8a4a", "#e8d8b0", "#8a5030"].forEach((k, i) => { const x = 4 + i * 17; s.cyl(x, 8, 12, 17, k, 0.3), s.p(x, 5, 12, 4, "#c0c8d4"), s.p(x, 5, 12, 1, "#ffffff"), s.p(x + 2, 13, 8, 6, "#f8f4e8"); });
    s.p(140, 10, 96, 3, "#8a929e"), s.p(140, 10, 96, 1, "#e8ecf2"); [["#8a929e", 9], ["#3a3e4a", 12], ["#c87a4a", 8], ["#8a929e", 6]].forEach(([k, r], i) => { const x = 152 + i * 24; s.p(x, 13, 1, 6, "#5a626e"), s.p(x - 1, 19, 3, 12, k as C), s.disc(x, 34 + (r as number) / 2, r as number, r as number, k as C), s.disc(x - 1, 33 + (r as number) / 2, (r as number) - 3, (r as number) - 3, tone(k as C, 0.18)); });
    // la tovaglia
    const t = ["#c8302c", "#2f5a9a", "#3a7a4a", "#d8a02c"][Math.floor(q() * 4)]!; for (let y = 68; y < H; y += 1) { const z = 0.72 + ((y - 68) / 92) * 0.5; const v = Math.floor(((y - 68) / z) / 6); for (let x = 0; x < W; x += 1) { const u = Math.floor(((x - 120) / z + 600) / 9); const n = (u % 2) + (v % 2); s.dot(x, y, tone(n === 2 ? t : n === 1 ? mix(t, "#f8f4ec", 0.52) : "#f8f4ec", (smooth(x, y, 15, seed) - 0.5) * 0.14 + ((x + y) % 2 ? -0.02 : 0.01))); } } s.p(0, 68, W, 1, "#ffffff"), s.p(0, 67, W, 1, "#4a3020");
  },
  comodino: (s, { seed, night }) => {
    const c = ["#6a4a5a", "#3f5a6a", "#7a6a4a", "#4a5a4a"][seed % 4]!; s.p(0, 0, W, 90, c); for (let y = 0; y < 88; y += 1) for (let x = 0; x < W; x += 1) { const u = x % 22; const v = (y + (Math.floor(x / 22) % 2) * 13) % 26; const d = Math.hypot(u - 11, v - 13); if (d < 5 && (d < 2 || Math.sin(Math.atan2(v - 13, u - 11) * 5) > 0)) s.dot(x, y, tone(c, 0.26)); else if (u === 0) s.dot(x, y, tone(c, 0.12)); else if (Math.abs(u - 11) < 1 && v > 17) s.dot(x, y, tone(c, 0.18)); }
    sculpt(s, [{ x: 4, y: 84, rx: 44, ry: 34, d: 24, c: "#dfe4ee" }, { x: -6, y: 60, rx: 36, ry: 22, d: 20, c: "#f0f2f8" }], { line: 0.3 }), picture(s, 96, 10, 34, 28, seed + 1);
    s.p(200, 10, 3, 66, "#c8a050"), s.p(200, 10, 1, 66, "#f8e0a0"); for (let j = 0; j < 30; j += 1) { const w = 15 + j * 0.55; for (let i = -w; i <= w; i += 1) s.g(201 + i, 8 + j, 1, 1, tone("#f8dca0", (Math.round(i) % 5 === 0 ? -0.12 : 0) - Math.abs(i / w) * 0.2), night ? 255 : 90); } s.p(186, 7, 31, 1, "#fff4d0"), s.p(170, 37, 63, 1, "#c89a50"); if (night) s.lamp(201, 40, 130, "#ffd890", 0.9, 0.8); s.disc(201, 76, 13, 4, "#8a6a34"), s.disc(201, 75, 12, 3, "#c8a050");
    plank(s, 74, ["#7a4a2c", "#4a2e22", "#a87a4c"][seed % 3]!, seed + 3, 4);
  },
  banco: (s, { seed, q }) => {
    s.p(0, 0, W, 66, "#c09a68"); for (let y = 3; y < 66; y += 6) for (let x = 3; x < W; x += 6) s.p(x, y, 2, 2, "#5a4028"), s.dot(x, y + 1, "#e8cca0"); s.p(0, 64, W, 3, "#3a2818");
    const metal = "#a8b2c0"; [[10, "#c8302c"], [26, "#2f62b8"], [42, "#e0a02c"], [58, "#2a8a5a"]].forEach(([x, k], i) => { s.p((x as number) + 1, 8, 2, 20 + i * 3, metal), s.p((x as number) + 1, 8, 1, 20 + i * 3, "#f0f4f8"), s.p(x as number, 27 + i * 3, 5, 16, k as C), s.p(x as number, 27 + i * 3, 1, 16, tone(k as C, 0.4)), s.p((x as number) + 4, 28 + i * 3, 1, 15, tone(k as C, -0.4)); });
    s.p(84, 12, 26, 8, "#8a929e"), s.p(84, 12, 26, 2, "#e0e6ee"), s.p(94, 20, 6, 34, "#a8703c"), s.p(94, 20, 2, 34, "#d8a468"); s.line(130, 10, 146, 52, metal, 3), s.line(146, 10, 130, 52, metal, 3), s.p(134, 30, 8, 5, "#5a626e"), s.line(130, 34, 126, 56, "#c8302c", 4), s.line(144, 34, 150, 56, "#c8302c", 4); for (let k = 0; k < 3; k += 1) { const x = 172 + k * 22; s.ring(x, 24, 9, 9, ["#e8c040", "#3a8ad8", "#d8403c"][k]!), s.ring(x, 24, 8, 8, ["#e8c040", "#3a8ad8", "#d8403c"][k]!), s.ring(x, 24, 7, 7, tone(["#e8c040", "#3a8ad8", "#d8403c"][k]!, -0.35)), s.p(x, 12, 1, 4, "#3a2818"); }
    s.box(166, 42, 72, 22, "#5a6a7a"); for (let j = 0; j < 2; j += 1) for (let i = 0; i < 6; i += 1) s.box(168 + i * 12, 44 + j * 10, 10, 8, ["#c85a3a", "#3a7a9a", "#d8b04c", "#5a8a5a"][Math.floor(q() * 4)]!), s.p(171 + i * 12, 48 + j * 10, 4, 2, "#f0ead8");
    plank(s, 66, "#8a6a4a", seed, 5); for (let i = 0; i < 40; i += 1) { const [x, y] = [q() * W, 72 + q() * 86]; s.line(x, y, x + (q() - 0.5) * 22, y + (q() - 0.5) * 5, tone("#8a6a4a", q() < 0.5 ? -0.35 : 0.25)); }
    for (let y = 82; y < 154; y += 1) { const o = (y - 118) * -0.22; const w = 78 + (y - 82) * 0.2; for (let x = Math.round(120 - w + o); x < 120 + w + o; x += 1) { const u = Math.round(x - 120 - o); s.dot(x, y, y > 151 ? "#143a30" : u % 13 === 0 || (y - 82) % 9 === 0 ? "#4aa088" : "#1f6654"); } }
  },
  balcone: (s, { pic, seed, q }) => {
    outside(s, 0, 0, W, 84, pic); const r = "#2c3440"; for (let x = 6; x < W; x += 13) s.p(x, 44, 2, 42, r), s.p(x, 44, 1, 42, tone(r, 0.3)), s.ring(x + 7, 62, 4, 6, r), s.ring(x + 7, 62, 3, 5, r); s.p(0, 40, W, 5, r), s.p(0, 40, W, 1, tone(r, 0.5)), s.p(0, 78, W, 3, r);
    for (const x of [-2, 196]) { for (let k = 0; k < 34; k += 1) { const [px, py] = [x + q() * 46, 30 + q() * 16]; s.p(px, py, 3, 2, ["#4a9a40", "#6ab850", "#2f7a34"][k % 3]!), k % 4 === 0 && s.p(px, py - 2, 3, 3, ["#f05a7a", "#ffd04a", "#f8f4f8"][Math.floor(q() * 3)]!); } s.box(x, 44, 46, 13, "#c0683a", 0.3); for (let k = 0; k < 9; k += 1) s.p(x + 4 + k * 5, 56, 2, 4 + q() * 12, "#4a9a40"); }
    s.tiles(0, 84, W, H - 84, "#c88a5a", { s: 17, t: 11, seed, alt: "#e8d0a8", gap: "#8a5a3c" }); s.p(0, 84, W, 2, "#f0dcc0"), s.p(0, 86, W, 2, "#7a4a30");
  },
  tavolino: (s, { pic, night, seed, q }) => {
    // il locale, sfocato: macchie di luce
    s.p(0, 0, W, 90, night ? "#3a2430" : "#8a6a54"); for (let y = 0; y < 90; y += 1) for (let x = 0; x < W; x += 1) s.dot(x, y, tone(night ? "#4a2c34" : "#9a7a60", (smooth(x, y, 26, seed) - 0.5) * 0.5)); outside(s, 24, 4, 86, 56, pic), s.box(20, 0, 5, 64, "#4a2c1c"), s.box(64, 0, 5, 62, "#4a2c1c"), s.box(109, 0, 5, 64, "#4a2c1c"), s.p(18, 60, 98, 5, "#6a4028"), s.p(18, 60, 98, 1, "#b87a50");
    for (let i = 0; i < 17; i += 1) { const [cx, cy, r] = [124 + q() * 116, 6 + q() * 44, 3 + q() * 6]; const c = ["#ffd080", "#ff9a5a", "#ffe8b0", "#8ad0e8"][Math.floor(q() * 4)]!; oval(s, cx, cy, r, r, (u, v) => (Math.hypot(u, v) > 0.8 ? tone(c, 0.2) : (Math.round(cx + u * r) + Math.round(cy + v * r)) % 2 ? c : null)); } for (const x of [138, 196]) s.p(x, 48, 26, 5, "#3a2018"), s.p(x + 2, 26, 3, 24, "#3a2018"), s.p(x + 21, 26, 3, 24, "#3a2018"), s.p(x + 2, 24, 22, 7, "#5a3424"); s.p(0, 66, W, 24, "#2c1c1c"), s.veil(0, 66, W, 6, "#000000", 0.3);
    oval(s, 120, 122, 134, 58, () => "#3a2c28"), oval(s, 120, 118, 132, 56, (u, v, x, y) => { const r = Math.hypot(u, v); if (r > 0.985) return "#d8a850"; if (r > 0.965) return "#8a6428"; const m = Math.abs(smooth(x, y, 21, seed) - 0.5) + Math.abs(smooth(x, y, 8, seed + 4) - 0.5) * 0.4; return m < 0.035 ? "#8a929e" : m < 0.08 ? "#c0c6cc" : tone("#eeece6", (smooth(x, y, 30, 2) - 0.5) * 0.12); });
  },
  divano: (s, { seed, q }) => {
    const c = ["#8a3a3a", "#3a6a72", "#6a6a3a", "#c8803c"][seed % 4]!; s.plaster(0, 0, W, 22, "#a89a88", 0.06, seed); picture(s, 12, -8, 40, 26, seed), picture(s, 168, -10, 46, 28, seed + 2); const weave = (x: number, y: number): C => tone(c, ((x + y) % 2 ? 0.03 : -0.03) + (y % 4 === 0 ? -0.04 : 0));
    s.p(0, 20, W, 80, tone(c, -0.5)); sculpt(s, [{ x: 40, y: 58, rx: 84, ry: 46, d: 30, c: weave }, { x: 200, y: 58, rx: 84, ry: 46, d: 30, c: weave }], { soft: 0.6, line: 0.4 }); for (const x of [40, 200]) for (const d of [-26, 26]) s.disc(x + d, 48, 1, 1, tone(c, -0.45)), s.dot(x + d - 1, 47, tone(c, 0.35));
    const k = ["#e8c050", "#e8e0d0", "#58a0c0"][seed % 3]!; sculpt(s, [{ x: 30, y: 62, rx: 27, ry: 23, a: 0.3, c: (x, y) => ((x - y + 300) % 12 < 3 ? tone(k, -0.4) : k) }, { x: 212, y: 60, rx: 26, ry: 24, a: -0.24, c: (x, y) => (Math.hypot((x % 11) - 5, (y % 11) - 5) < 2.6 ? "#d8503c" : "#f0e8d8") }], { soft: 0.6 });
    // il plaid
    const p = ["#d8604a", "#4a7a5a", "#5a5a9a"][Math.floor(q() * 3)]!; for (let y = 80; y < H; y += 1) for (let x = 0; x < W; x += 1) { const wv = smooth(x, y * 1.6, 25, seed) * 1.4 + smooth(x, y, 9, seed + 2) * 0.35; const u = (x + y * 0.3) % 30; const v = (y * 1.3 - x * 0.1 + 60) % 24; s.dot(x, y, tone(u < 4 || v < 3 ? "#f0e4c8" : u > 14 && u < 16 ? "#2a2c3a" : v > 12 && v < 14 ? "#2a2c3a" : p, (wv - 0.85) * 0.34 + ((x + y) % 2 ? 0.03 : -0.03))); } for (let x = 0; x < W; x += 1) s.p(x, 78 + Math.round(smooth(x, 2, 13, seed) * 4), 1, 3, tone(p, 0.24));
  },
  davanzale: (s, { pic, seed }) => {
    outside(s, 22, 0, 196, 84, pic); const f = "#e8e6e0"; if (pic.w === "pioggia" || pic.w === "temporale") for (let i = 0; i < 90; i += 1) { const [x, y] = [24 + grain(i, 1, 4) * 190, grain(i, 2, 4) * 80]; s.g(x, y, 2, 2, "#dceaf8"), s.g(x, y + 2, 1, 2 + grain(i, 3, 4) * 9, "#9ab4cc"); }
    for (const x of [18, 117, 216]) s.box(x, 0, 7, 86, f, 0.2); s.box(18, 32, 204, 5, f, 0.2), s.box(18, 80, 204, 7, f, 0.2), s.box(112, 40, 5, 9, "#d8b04c", 0.4);
    const c = ["#d8785a", "#6a9ab0", "#e8d8b8", "#8a5a8a"][seed % 4]!; for (const [x0, sg] of [[0, 1], [W - 1, -1]] as const) for (let y = 0; y < 92; y += 1) { const w = 34 - Math.sin(Math.min(1, y / 60) * 1.6) * 15 + (y > 60 ? (y - 60) * 0.2 : 0); for (let i = 0; i < w; i += 1) s.dot(x0 + sg * i, y, y > 58 && y < 63 ? "#e8c860" : tone(c, Math.sin(i * 0.62 + y * 0.012) * 0.24 + (((i + y) % 9 === 0) ? 0.14 : 0))); }
    for (let y = 87; y < H; y += 1) for (let x = 0; x < W; x += 1) s.dot(x, y, tone("#e4e0d6", (smooth(x, y * 3, 19, seed) - 0.5) * 0.12 + (grain(x, y, 3) > 0.985 ? -0.25 : 0))); s.p(0, 87, W, 1, "#ffffff"), s.p(0, 88, W, 2, "#b8b4a8");
  },
  letto: (s, { seed }) => {
    const c = ["#dfe6f0", "#f0e4d8", "#c8d8e8"][seed % 3]!; s.wood(0, 0, W, 26, "#6a4028", { step: 24, vert: true, seed }), s.p(0, 24, W, 3, "#2a1810"), s.p(0, 0, W, 2, "#a87850"); s.p(0, 26, W, H, c);
    sculpt(s, [{ x: 66, y: 44, rx: 64, ry: 27, d: 24, c: "#fbfbfa" }, { x: 176, y: 42, rx: 62, ry: 26, d: 24, c: "#f4f4f8" }], { line: 0.2, soft: 0.8 }); for (const [x, y] of [[52, 40], [84, 46], [170, 38], [196, 46]] as const) for (let k = 0; k < 18; k += 1) s.p(x - 9 + k, y + Math.sin(k / 3) * 2, 2, 1, "#c8ccd8");
    const st = ["#7a9ac8", "#d88a6a", "#6aa88a"][seed % 3]!; for (let y = 62; y < H; y += 1) for (let x = 0; x < W; x += 1) { const g = smooth(x + y * 0.8, y * 1.2, 21, seed) + smooth(x - y * 0.6, y, 9, seed + 5) * 0.32; const dx = smooth(x + y * 0.8 + 3, y * 1.2 + 3, 21, seed) + smooth(x - y * 0.6 + 2, y + 2, 9, seed + 5) * 0.32 - g; const b = (x * 0.94 + y * 0.34 + g * 13) % 21; s.dot(x, y, tone(b < 5 ? st : b > 9 && b < 11 ? tone(st, 0.3) : c, Math.max(-0.34, Math.min(0.2, dx * 1.7)) - 0.02)); } for (let x = 0; x < W; x += 1) { const y = 62 + Math.round(smooth(x, 1, 19, seed) * 8); s.p(x, y - 5, 1, 6, "#ffffff"), s.p(x, y + 1, 1, 2, tone(c, -0.3)); }
  },
};
/** I posti delle cose intorno: dietro a sinistra e a destra, poi davanti. La cosa e l'ombra stanno sempre dentro il quadro. */
const SEATS: [number, number][] = [[31, 111], [209, 111], [33, 150], [207, 151], [84, 156], [157, 157]];

export function drawStill(s: Pix, p: Pic): Hit[] {
  const night = p.h < 6.6 || p.h >= 19.2;
  const seed = p.seed ?? 1;
  const e: Env = { night, seed, pic: p, q: rnd(seed * 31 + 7) };
  const sky = skyAt(p.h, p.w);
  const open = p.set === "balcone";
  // la luce si posa prima: le cose che brillano aggiungono la loro
  if (open) s.ambient(sky.light, Math.max(0.5, sky.lightK));
  else if (night) s.ambient("#8a90c0", 0.54, "#b0a0b8", 0.62);
  else s.ambient(mix("#dfe8fa", sky.light, 0.5), sky.grey ? 0.84 : 0.8);
  if (night) s.lamp(p.set === "comodino" ? 186 : 104, open ? 10 : 40, 215, "#ffcf94", open ? 0.55 : 0.82, 0.92);
  else if (!open) s.lamp(8, 16, 290, sky.light, sky.grey ? 0.2 : 0.34);
  SETS[p.set ?? "scrivania"](s, e);
  // il sole entra a riquadri, di sbieco, sul piano e sul muro
  if (!night && !sky.grey && !open) { const o = 40 + (p.h - 12) * 9; for (let y = 60; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = x - o - (y - 60) * 0.75; const pane = u % 44; if (u > 0 && u < 130 && pane > 4 && !(y > 104 && y < 109)) { const i = y * W + x; const k = Math.min(1, (pane - 4) / 3, (44 - pane) / 3); (s.lr[i]! += 0.26 * k), (s.lg[i]! += 0.22 * k), (s.lb[i]! += 0.12 * k); } } }
  const hits: Hit[] = [];
  const items = (p.items ?? []).slice(0, 6);
  const at = items.map((id, i) => ({ id, i, x: SEATS[i]![0] + ((hash(`${seed}:${i}`) % 9) - 4), y: SEATS[i]![1] + ((hash(`${seed}.${i}`) % 5) - 2) }));
  const put = (l: typeof at) => { for (const o of l) { THINGS[o.id](s, o.x, o.y, seed + o.i), hits.push({ id: `i${o.i}`, x: o.x - 21, y: o.y - 25, w: 42, h: 30 }); } };
  put(at.filter((o) => o.y < 135));
  if (p.main === "bestia" && p.pet) petOn(s, 120, 142, p.pet, p.pose ?? 0, seed);
  else MAIN[p.main ?? "caffe"](s, 120, 134, seed);
  put(at.filter((o) => o.y >= 135));
  return hits;
}
