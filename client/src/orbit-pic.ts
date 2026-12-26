// Quello che arriva dai satelliti, disegnato: la carta con le tracce a terra, le nuvole fotografate da sopra con le perturbazioni vere,
// e dodici luoghi visti a piombo, a strisce, con qualcosa da contare.
import { t as tr } from "./i18n.ts";
import { liftAt, pressAt, wrapLon, xOf, yOf } from "../../shared/air.ts";
import { KINDS, reachOf, SATS, STRIPS, sunOver, under, type Got, type SatId, type SceneId, type Site } from "../../shared/orbit.ts";
import { cl, lamps, RAD, sat, soil, TAU, veins, type G } from "./orbit-art.ts";
import { bayer, grain, hash, mix, Pix, rnd, smooth, tone, type C } from "./pix.ts";
import { wordW, write } from "./towns-art.ts";

// ------------------------------------------------------------------ la carta
export const WM_W = 480;
export const WM_H = 240;
const mx = (lon: number) => (xOf(lon) / 320) * WM_W, my = (lat: number) => (yOf(lat) / 180) * WM_H;
let bare: Uint32Array | null = null, lit: { key: number; s: Pix } | null = null;
function ground(ms: number): Pix {
  const key = Math.floor(ms / 240_000);
  if (lit?.key === key) return lit.s;
  if (!bare) { bare = new Uint32Array(WM_W * WM_H); const q = new Pix(WM_W, WM_H); for (let y = 0; y < WM_H; y += 1) for (let x = 0; x < WM_W; x += 1) q.dot(x, y, soil((x / WM_W) * 360 - 180, 90 - ((y + 0.5) / WM_H) * 180)); bare.set(q.a); }
  const s = new Pix(WM_W, WM_H); s.self = 255;
  for (let y = 0; y < WM_H; y += 1) for (let x = 0; x < WM_W; x += 1) { const lon = (x / WM_W) * 360 - 180, lat = 90 - ((y + 0.5) / WM_H) * 180, k = cl((sunOver(lat, lon, ms) + 9) / 15 + (bayer(x, y) - 0.5) * 0.12), c = bare[y * WM_W + x]!, l = k < 0.35 ? lamps(lon, lat) : 0; s.dot(x, y, l > 0.2 && grain(x, y, 8) > 0.4 ? mix("#ffb050", "#fff0b0", l) : mix(mix(c, "#060c22", 0.76), c, Math.floor(k * 6) / 6)); }
  for (let lon = -150; lon <= 150; lon += 30) for (let y = 0; y < WM_H; y += 3) s.veil(mx(lon), y, 1, 1, "#a8c8f0", 0.2);
  for (let lat = -60; lat <= 60; lat += 30) for (let x = 0; x < WM_W; x += 3) s.veil(x, my(lat), 1, 1, "#a8c8f0", lat ? 0.2 : 0.45);
  s.develop(0), (lit = { key, s });
  return s;
}
export type MondoView = { ms: number; site: Site; sats: SatId[]; pick: SatId | null };
/** Dove sta ogni satellite sulla carta: serve anche per toccarlo. */
export const spotOf = (id: SatId, ms: number) => { const p = under(id, ms); return { x: mx(p.lon), y: my(p.lat) }; };
export function drawMondo(g: G, v: MondoView, t: number) {
  const s = ground(v.ms); s.begin(), (s.self = 255);
  if (v.pick) {
    const col = KINDS[SATS[v.pick].kind].color, p = under(v.pick, v.ms), r = reachOf(v.pick) * RAD;
    // un giro passato, sfumato, e due futuri
    for (let m = -92; m <= 184; m += 0.5) { const q = under(v.pick, v.ms + m * 60_000), x = mx(q.lon), y = my(q.lat); if (m < 0 ? Math.floor(m) % 2 : true) s.veil(x, y, m > 0 ? 2 : 1, m > 0 ? 2 : 1, m < 0 ? "#8a94b8" : col, m < 0 ? 0.5 : 0.95 - m / 260); if (m > 0 && m % 15 === 0) s.disc(x, y, 1, 1, "#ffffff"); }
    // fin dove lo si vede
    for (let i = 0; i < 260; i += 1) { const a = (i / 260) * TAU, f = p.lat * RAD, la = Math.asin(cl(Math.sin(f) * Math.cos(r) + Math.cos(f) * Math.sin(r) * Math.cos(a), -1, 1)), lo = p.lon + Math.atan2(Math.sin(a) * Math.sin(r) * Math.cos(f), Math.cos(r) - Math.sin(f) * Math.sin(la)) / RAD; if (i % 4 !== (Math.floor(t / 200) & 3)) s.dot(mx(wrapLon(lo)), my(la / RAD), "#ffffff"); }
  }
  const X = mx(v.site.lon), Y = my(v.site.lat), rr = 4 + ((t / 160) % 6); s.ring(X, Y, rr, rr, "#4affc8"), s.p(X - 1, Y - 1, 3, 3, "#ffffff"), s.dot(X, Y, "#0c3a30");
  for (const id of v.sats) {
    const { x, y } = spotOf(id, v.ms), c = KINDS[SATS[id].kind].color, on = id === v.pick;
    s.p(x - 3, y, 7, 1, on ? "#ffffff" : "#a8b8e0"), s.p(x - 4, y - 1, 3, 3, tone(c, -0.35)), s.p(x + 2, y - 1, 3, 3, tone(c, -0.35)), s.p(x - 1, y - 1, 3, 3, c), s.dot(x, y, "#ffffff");
    if (on) { const w = tr(SATS[id].label).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f']/g, ""), n = wordW(w) + 6, lx = cl(Math.round(x - n / 2), 1, WM_W - n - 1), ly = y > 22 ? Math.round(y) - 15 : Math.round(y) + 8; s.p(lx, ly, n, 9, "#0a1024"), s.p(lx, ly + 8, n, 1, c), write(s, lx + 3, ly + 2, w, "#ffffff"); }
  }
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ le nuvole, da sopra
export const PIC_W = 240;
export const PIC_H = 160;
/** La riga di fotografia y arriva dal passaggio: più fruscio, meno immagine. */
const hiss = (lines: number[], y: number, h: number) => { const f = (y / h) * lines.length - 0.5, i = Math.floor(f), u = f - i, a = lines[cl(i, 0, lines.length - 1)] ?? 0, b = lines[cl(i + 1, 0, lines.length - 1)] ?? a; return a * (1 - u) + b * u; };
const snowed = (s: Pix, x: number, y: number, c: C, k: number, seed: number) => { const z = grain(x, y, seed); if (z > 0.18 + k * 0.92) s.dot(x, y, mix("#0c0f16", "#d8dce4", grain(x, y, seed + 1))); else s.dot(x, y, k < 0.55 ? mix(c, "#5a6070", (0.55 - k) * 0.9) : c); };
export function drawMeteo(g: G, id: string) { const q = JSON.parse(id) as Pick<Got, "lat" | "lon" | "cells" | "lines" | "at" | "sat">; meteo(g, q); }
function meteo(g: G, q: Pick<Got, "lat" | "lon" | "cells" | "lines" | "at" | "sat">) {
  const s = new Pix(PIC_W, PIC_H), cells = q.cells ?? [], lat0 = q.lat ?? 0, lon0 = q.lon ?? 0, fine = q.sat === "brina", seed = hash(`${q.at}`) % 900; s.self = 255;
  const W = PIC_W - 14, GW = 41, GH = 28, up = new Float32Array(GW * GH), cos = Math.max(0.3, Math.cos(lat0 * RAD)), at = (x: number, y: number): [number, number] => [wrapLon(lon0 + ((x - W / 2) / W) * 44 / cos), cl(lat0 - ((y - PIC_H / 2) / PIC_H) * 30, -89, 89)];
  for (let j = 0; j < GH; j += 1) for (let i = 0; i < GW; i += 1) { const [lon, lat] = at((i / (GW - 1)) * W, (j / (GH - 1)) * PIC_H); up[j * GW + i] = liftAt(cells, lon, lat).lift * 0.9 + (1012 - pressAt(cells, lon, lat)) / 60; }
  const lift = (x: number, y: number) => { const X = cl((x / W) * (GW - 1), 0, GW - 1.01), Y = cl((y / PIC_H) * (GH - 1), 0, GH - 1.01), i = Math.floor(X), j = Math.floor(Y), u = X - i, w = Y - j, o = j * GW + i; return (up[o]! * (1 - u) + up[o + 1]! * u) * (1 - w) + (up[o + GW]! * (1 - u) + up[o + GW + 1]! * u) * w; };
  for (let y = 0; y < PIC_H; y += 1) {
    const k = hiss(q.lines, y, PIC_H), slip = k < 0.5 ? Math.round((grain(y >> 1, 3, seed) - 0.5) * (0.5 - k) * 26) : 0;
    for (let x0 = 0; x0 < W; x0 += 1) {
      const x = x0 + slip, [lon, lat] = at(x, y), l = lift(x, y);
      // vicino a una bassa le nuvole si arrotolano intorno al centro
      let wx = lon * 5 * cos, wy = lat * 5, arm = 0;
      for (const c of cells) if (c.low) { const dx = wrapLon(lon - c.lon) * cos, dy = lat - c.lat, r = Math.hypot(dx, dy) / c.r; if (r < 1.7) { const p = cl(1.7 - r) * cl(-c.d / 24), a = Math.atan2(dy, dx) + (c.lat >= 0 ? 1 : -1) * 2.2 * Math.log(r + 0.12); arm = Math.max(arm, p * (0.5 + 0.5 * Math.cos(a * 2)) + (r < 0.16 && c.d < -30 ? -0.8 : 0)); wx += Math.cos(a) * p * 22, (wy += Math.sin(a) * p * 22); } }
      const v = l * 0.75 + arm * 0.72 + (smooth(wx + 900, wy + 900, 15, 12) - 0.44) * 1.1 + (smooth(wx + 900, wy + 900, 5, 13) - 0.5) * 0.55 + (smooth(x, y, 2.2, seed) - 0.5) * 0.24, cloud = cl(v * 1.7), sh = cl(v * 1.7 - cl((l * 0.75 + arm * 0.72 + (smooth(wx + 903, wy + 896, 15, 12) - 0.44) * 1.1 + (smooth(wx + 903, wy + 896, 5, 13) - 0.5) * 0.55) * 1.7), -0.4, 0.4);
      let c: C = soil(lon + (smooth(x, y, 6, 21) - 0.5) * 2.6 + (smooth(x, y, 2.4, 23) - 0.5), lat + (smooth(x, y, 6, 22) - 0.5) * 2.2); if (cloud > 0.05) c = mix(c, tone(cloud > 0.75 ? "#f6faff" : "#d4deea", sh * 0.9 - 0.04), Math.floor(cl(cloud + (bayer(x, y) - 0.5) * 0.2) * 6) / 6);
      if (!fine) { const n = typeof c === "number" ? c : 0, m = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; c = mix("#0a0e14", "#f0f6f4", Math.floor(cl(m * 1.06) * 14) / 14); }
      snowed(s, x0, y, c, k, seed);
    }
    // a lato, la telemetria a tacche, come nelle immagini vere
    for (let x = W; x < PIC_W; x += 1) snowed(s, x, y, x < W + 3 ? (y >> 1) % 2 ? "#ffffff" : "#0a0e14" : mix("#0a0e14", "#ffffff", ((y >> 3) % 8) / 7), k, seed);
  }
  for (const c of cells) if (c.low && c.name) { const x = W / 2 + (wrapLon(c.lon - lon0) * cos / 44) * W, y = PIC_H / 2 - ((c.lat - lat0) / 30) * PIC_H, n = c.name.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), w = wordW(n) + 6; if (x > w / 2 && x < W - w / 2 && y > 8 && y < PIC_H - 14) s.p(x - w / 2, y + 5, w, 9, "#0a0e14"), write(s, Math.round(x - w / 2) + 3, Math.round(y) + 7, n, "#ffd23d"); }
  s.develop(0), s.begin(), s.flush(g);
}

// ------------------------------------------------------------------ i luoghi, a piombo
type Put = (x: number, y: number, i: number) => void;
/** Ombre lunghe verso destra in basso: dall'alto è l'ombra che dice quanto una cosa è alta. */
const shade = (s: Pix, x: number, y: number, w: number, h: number, l = 3) => { for (let i = 1; i <= l; i += 1) s.veil(x + i, y + i, w, h, "#0c1018", 0.3); };
const spread = (r: () => number, n: number, spots: [number, number][]) => spots.map((p) => [r(), p] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const row = (n: number, x: number, y: number, dx: number, dy: number): [number, number][] => Array.from({ length: n }, (_, i) => [x + dx * i, y + dy * i]);
const earth = (s: Pix, a: C, b: C, seed: number, size = 18, k = 0.1) => { for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) { const n = smooth(x, y, size, seed) * 0.7 + smooth(x, y, 5, seed + 1) * 0.3; s.dot(x, y, tone(mix(a, b, Math.floor(cl(n * 1.5 - 0.25 + (bayer(x, y) - 0.5) * 0.14) * 7) / 7), (grain(x, y, seed) - 0.5) * k)); } };
const tree = (s: Pix, x: number, y: number, r: number, c: C = "#2e5a38") => { s.disc(x + 1, y + 1, r, r, "#142018"), s.disc(x, y, r, r, c), s.disc(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.5, tone(c, 0.26)); };
const lorry = (s: Pix, x: number, y: number, c: C, cab: C = "#e8ecf4") => { shade(s, x, y, 13, 5, 2), s.box(x, y, 9, 5, c, 0.3), s.box(x + 10, y, 3, 5, cab, 0.2); };
const DRAW: Record<SceneId, (s: Pix, n: number, r: () => number, seed: number) => void> = {
  porto(s, n, r, seed) {
    earth(s, "#143a58", "#1e5474", seed, 24, 0.05); for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) if (smooth(x * 2, y * 5, 6, 3) > 0.74) s.veil(x, y, 1, 1, "#6aa0b8", 0.2);
    s.p(0, 0, PIC_W, 26, "#8a8578"); for (let i = 0; i < 38; i += 1) { const x = 4 + (i % 19) * 12.4, y = 4 + Math.floor(i / 19) * 10; if (r() > 0.18) shade(s, x, y, 10, 5, 2), s.box(x, y, 10, 5, ["#b8503a", "#3a6a98", "#c89a3a", "#4a8a5a", "#a8acb4"][Math.floor(r() * 5)]!, 0.3); }
    for (const x of [22, 96, 170]) shade(s, x, 24, 26, 112, 4), s.box(x, 24, 26, 112, "#a09a8a", 0.2), s.p(x + 11, 26, 1, 108, "#6a6458"), s.p(x + 15, 26, 1, 108, "#6a6458"); for (const x of [22, 96, 170]) for (const y of [44, 88]) s.p(x - 7, y, 40, 3, "#d8a83a"), s.p(x - 7, y + 3, 40, 1, "#6a4a1a"), s.box(x + 9, y - 3, 8, 9, "#e8c050", 0.3);
    const ship: Put = (x, y, i) => { const c = ["#a83a34", "#2e5a8a", "#3a3e4c", "#5a7a4a"][i % 4]!; shade(s, x, y + 4, 14, 40, 3); for (let j = 0; j < 46; j += 1) { const w = j < 9 ? 2 + j * 0.62 : 7; s.p(x + 7 - w, y + j, w * 2, 1, c), s.p(x + 7 - w + 1, y + j, w * 2 - 2, 1, tone(c, 0.24)); } for (let j = 0; j < 5; j += 1) for (let q = 0; q < 2; q += 1) s.box(x + 2 + q * 5, y + 10 + j * 5, 5, 4, ["#d8d4c8", "#c86a4a", "#5a8ab8", "#c8a84a"][(j * 3 + q + i) % 4]!, 0.26); s.box(x + 2, y + 37, 10, 6, "#f0f4f8", 0.3), s.p(x + 4, y + 39, 6, 1, "#1c2838"); };
    for (const [i, [x, y]] of spread(r, n, [...row(2, 6, 30, 0, 52), ...row(2, 50, 34, 0, 52), ...row(2, 80, 30, 0, 52), ...row(2, 124, 34, 0, 52), ...row(2, 154, 30, 0, 52), ...row(2, 198, 34, 0, 52)]).entries()) ship(x, y, i);
  },
  aeroporto(s, n, r, seed) {
    earth(s, "#5a6a40", "#8a8654", seed, 20); s.p(0, 18, PIC_W, 24, "#5c6068"), s.p(0, 29, PIC_W, 1, "#d8dce0"); for (let x = 0; x < PIC_W; x += 16) s.p(x, 29, 8, 1, "#5c6068"); for (let i = 0; i < 6; i += 1) s.p(8, 20 + i * 4, 12, 2, "#e8ecf0"); for (let i = 0; i < 30; i += 1) s.veil(30 + r() * 180, 22 + r() * 15, 14, 1, "#1c2028", 0.4);
    s.p(108, 42, 14, 24, "#6a6e76"), s.p(14, 62, 214, 88, "#8c8f94"); for (let x = 14; x < 228; x += 24) s.p(x, 62, 1, 88, "#74777e"); for (let y = 62; y < 150; y += 22) s.p(14, y, 214, 1, "#74777e"); s.p(14, 105, 214, 1, "#d8c04a"); s.box(178, 128, 46, 20, "#6a7484", 0.3), shade(s, 224, 130, 4, 20, 4);
    const jet: Put = (x, y, i) => { const c = i % 3 === 2 ? "#5a6a58" : "#e8ecf2"; for (let q = 1; q < 4; q += 1) s.veil(x + 8 + q, y + 3 + q, 5, 26, "#0c1018", 0.3), s.veil(x + q, y + 14 + q, 22, 4, "#0c1018", 0.3); for (let q = 0; q < 11; q += 1) s.p(x + 10 - q, y + 11 + q * 0.7, 1, 5, tone(c, -0.08)), s.p(x + 11 + q, y + 11 + q * 0.7, 1, 5, tone(c, -0.24)); s.p(x + 9, y + 1, 4, 28, c), s.p(x + 10, y, 2, 30, c), s.p(x + 12, y + 2, 1, 26, tone(c, -0.3)), s.p(x + 10, y + 3, 2, 1, "#2a3a50"), s.p(x + 5, y + 25, 12, 3, tone(c, -0.1)), s.p(x + 4, y + 16, 2, 4, "#5a6070"), s.p(x + 16, y + 16, 2, 4, "#5a6070"), s.p(x + 10, y + 24, 2, 5, i % 2 ? "#c84a3a" : "#3a6ab8"); };
    for (const [i, [x, y]] of spread(r, n, [...row(7, 20, 67, 29, 0), ...row(5, 20, 111, 29, 0)]).entries()) jet(x, y, i);
  },
  deserto(s, n, r, seed) {
    for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) { const w = Math.sin((x * 0.6 + y * 1.5 + smooth(x, y, 34, seed) * 60) / 7.5) * 0.5 + 0.5; s.dot(x, y, tone(mix("#b88a50", "#e0b878", Math.floor(cl(w + (bayer(x, y) - 0.5) * 0.3) * 5) / 5), (grain(x, y, 2) - 0.5) * 0.08)); }
    for (let q = 0; q < 260; q += 1) { const y = 150 - q * 0.42 + Math.sin(q / 27) * 7; s.veil(q, y, 1, 2, "#7a5430", 0.6), s.veil(q, y + 5, 1, 2, "#7a5430", 0.6); }
    for (const [x, y] of [[206, 24], [214, 32], [198, 34], [209, 40]] as const) tree(s, x, y, 4, "#4a7a3a"); s.disc(190, 26, 5, 3, "#2a6a78"), s.disc(189, 25, 3, 1, "#6ab8c0");
    const tent: Put = (x, y, i) => { shade(s, x, y, 16, 13, 4); s.p(x, y, 16, 13, i % 3 ? "#e8e0c8" : "#a8b08a"); for (let q = 0; q < 7; q += 1) s.p(x + q, y + q, 16 - q * 2, 1, tone(i % 3 ? "#e8e0c8" : "#a8b08a", 0.22)), s.p(x + q, y + 12 - q, 16 - q * 2, 1, tone(i % 3 ? "#e8e0c8" : "#a8b08a", -0.26)); s.p(x + 6, y + 6, 5, 1, "#5a4630"), s.p(x + 7, y + 12, 3, 2, "#3a2a1c"); };
    for (const [i, [x, y]] of spread(r, n, [...row(4, 22, 20, 40, 6), ...row(5, 30, 56, 38, 5), ...row(4, 20, 94, 42, 4)]).entries()) tent(x, y, i);
    lorry(s, 150, 122, "#a8905a", "#c8b07a"), s.box(96, 122, 7, 7, "#6a7484", 0.3), s.line(104, 129, 114, 139, "#1c1410");
  },
  antenne(s, n, r, seed) {
    earth(s, "#4a6240", "#7a8250", seed, 26); s.p(0, 74, PIC_W, 9, "#9a9484"), s.p(112, 0, 9, PIC_H, "#9a9484"); s.box(98, 64, 36, 28, "#c4c0b4", 0.26), shade(s, 134, 66, 2, 28, 4), s.p(103, 69, 26, 3, "#7a8a9a"), s.p(103, 82, 12, 6, "#8a4a3a"); for (let i = 0; i < 26; i += 1) tree(s, r() * PIC_W, 148 + r() * 10, 4);
    const spots: [number, number][] = [...row(4, 22, 24, 27, 0), ...row(4, 144, 24, 27, 0), ...row(3, 34, 54, 27, 0), ...row(3, 148, 54, 27, 0), ...row(3, 26, 112, 28, 0), ...row(4, 142, 112, 27, 0)], on = spread(r, n, spots);
    // le altre sono coperte dal telo: si vedono, ma non guardano
    for (const [x, y] of spots) if (!on.includes(spots.find((q) => q[0] === x && q[1] === y)!)) { if (r() > 0.45) continue; shade(s, x - 8, y - 4, 16, 9, 2), s.disc(x, y, 9, 4, "#6a7858"), s.p(x - 8, y - 1, 17, 1, "#4a5640"); }
    for (const [x, y] of on) { for (let i = 1; i < 6; i += 1) s.veil(x - 9 + i, y - 3 + i, 20, 14, "#0c1018", 0.13); s.disc(x, y, 11, 11, "#9aa4b0"), s.disc(x - 1, y - 1, 10, 10, "#f0f4f8"), s.ring(x - 1, y - 1, 7, 7, "#c8d0da"), s.ring(x - 1, y - 1, 4, 4, "#b0bac8"), s.line(x - 7, y - 5, x + 1, y + 1, "#5a6474"), s.line(x + 5, y - 7, x + 1, y + 1, "#5a6474"), s.line(x - 3, y + 8, x + 1, y + 1, "#5a6474"), s.disc(x + 1, y + 1, 1, 1, "#c83a2a"); }
  },
  campi(s, n, r, seed) {
    earth(s, "#a88a5a", "#c8aa78", seed, 14); const spots: [number, number][] = [...row(5, 25, 28, 47, 0), ...row(5, 25, 80, 47, 0), ...row(5, 25, 132, 47, 0)], on = spread(r, n, spots); for (const x of [1, 48, 95, 142, 189, 236]) s.p(x, 0, 2, PIC_H, "#8a7048"); for (const y of [2, 54, 106, 157]) s.p(0, y, PIC_W, 2, "#8a7048");
    for (const [x, y] of spots) { const live = on.some((q) => q[0] === x && q[1] === y), c: C = live ? (on[0]![0] === x && on[0]![1] === y ? "#4aa83a" : ["#3a7a34", "#5a8a3a", "#4a7a48"][Math.floor(r() * 3)]!) : "#b89a68", a = r() * TAU; for (let j = -21; j <= 21; j += 1) for (let i = -21; i <= 21; i += 1) { const q = Math.hypot(i, j); if (q <= 21) s.dot(x + i, y + j, tone(c, (Math.floor(q) % 3 === 0 ? -0.1 : 0.05) + (smooth(x + i, y + j, 7, 3) - 0.5) * (live ? 0.3 : 0.16) - (q > 20 ? 0.24 : 0))); } if (live) s.line(x, y, x + Math.cos(a) * 20, y + Math.sin(a) * 20, "#e8f0f4"), s.disc(x, y, 1, 1, "#ffffff"); }
    s.box(224, 4, 11, 9, "#a84a34", 0.3);
  },
  ghiaccio(s, n, r, seed) {
    earth(s, "#c0d4e4", "#eef6fc", seed, 22, 0.05); for (let q = 0; q < 6; q += 1) { let x = r() * PIC_W, y = 0; while (y < PIC_H) { s.dot(x, y, "#8ab0cc"), s.dot(x + 1, y, "#ffffff"), (x += (r() - 0.5) * 3.4), (y += 1); } } for (let y = 0; y < PIC_H; y += 1) { const w = 20 + smooth(3, y, 14, seed) * 22; for (let x = 0; x < w; x += 1) if (x < w - 5 || bayer(x, y) > 0.4) s.dot(x, y, tone("#5a6a60", (grain(x, y, 4) - 0.5) * 0.3)); } for (let i = 0; i < 40; i += 1) { const y = r() * PIC_H; tree(s, r() * 22, y, 3 + r() * 2, "#2a4a40"); }
    const hut: Put = (x, y, i) => { const c = ["#b8402e", "#2e6a9a", "#c89a34", "#4a7a4a", "#7a5a44"][i % 5]!; shade(s, x, y, 11, 11, 4), s.p(x, y, 11, 11, tone(c, -0.2)), s.p(x, y, 5, 11, tone(c, 0.2)), s.p(x + 5, y, 1, 11, "#f4faff"), s.p(x + 8, y + 2, 2, 2, "#1c1c24"), s.disc(x - 7, y + 8, 3, 2, "#16405a"), s.dot(x - 8, y + 7, "#5aa0c0"); if (!i) s.line(x + 5, y + 5, x + 24, y + 22, "#1c2430"); };
    for (const [i, [x, y]] of spread(r, n, [...row(4, 66, 16, 44, 7), ...row(4, 60, 52, 45, 5), ...row(4, 70, 88, 42, 6), ...row(4, 58, 126, 46, 2)]).entries()) hut(x, y, i); for (let q = 0; q < 200; q += 1) s.veil(30 + q, 42 + Math.sin(q / 30) * 5, 1, 1, "#7a94a8", 0.7), s.veil(30 + q, 45 + Math.sin(q / 30) * 5, 1, 1, "#7a94a8", 0.7);
  },
  miniera(s, n, r, seed) {
    for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) { const d = Math.hypot((x - 120) / 1.34, y - 82) + (smooth(x, y, 26, seed) - 0.5) * 16, k = Math.floor(d / 13), f = d / 13 - k, sun = (x - 120) * 0.5 + (y - 82); s.dot(x, y, k > 7 ? tone("#8a7a58", (smooth(x, y, 6, 2) - 0.5) * 0.4) : k === 0 ? (smooth(x, y, 9, 2) > 0.4 ? "#2a6a68" : "#1c5058") : tone(mix("#a86a44", "#d8a878", k / 8), (f < 0.26 ? (sun > 0 ? 0.24 : -0.42) : 0) + (grain(x, y, 3) - 0.5) * 0.14 + (smooth(x, y, 5, 8) - 0.5) * 0.2)); }
    const truck: Put = (x, y, i) => { shade(s, x, y, 13, 8, 3), s.box(x, y, 13, 8, "#e8b02a", 0.3), s.p(x + 1, y + 1, 8, 6, i % 2 ? "#6a4a34" : "#c8902a"), s.p(x + 10, y + 1, 2, 6, "#2a3444"); for (const q of [1, 9]) s.p(x + q, y - 1, 3, 1, "#14161c"), s.p(x + q, y + 8, 3, 1, "#14161c"); };
    const l: [number, number][] = Array.from({ length: 14 }, (_, i) => { const a = i * 0.449, q = i % 2 ? 58 : 36; return [Math.round(113 + Math.cos(a) * q * 1.34), Math.round(78 + Math.sin(a) * q)]; }); for (const [i, [x, y]] of spread(r, n, l).entries()) truck(x, y, i); s.box(6, 8, 24, 13, "#a8acb4", 0.3), s.box(208, 134, 26, 15, "#8a4a3a", 0.3);
  },
  autostrada(s, n, r, seed) {
    earth(s, "#3e6a3c", "#7a9450", seed, 16); const road = (f: (q: number) => [number, number], w: number) => { for (let q = 0; q <= 1; q += 0.0011) { const [x, y] = f(q); s.disc(x, y, w, w, "#6a6e78"); } for (let q = 0; q <= 1; q += 0.0011) { const [x, y] = f(q); if (Math.floor(q * 60) % 2) s.dot(x, y, "#e8e4d0"); } };
    road((q) => [120 + Math.cos(q * TAU) * 44, 80 + Math.sin(q * TAU) * 40], 5), road((q) => [q * 240, 80], 13), road((q) => [120, q * 160], 10); s.p(0, 79, 240, 2, "#c8c4b0"); for (const y of [73, 87]) for (let x = 0; x < 240; x += 9) s.p(x, y, 4, 1, "#e8e4d0"); for (let i = 0; i < 34; i += 1) { const x = r() * 240, y = r() * 160; if (Math.abs(y - 80) > 22 && Math.abs(x - 120) > 18 && Math.abs(Math.hypot((x - 120) / 1.1, y - 80) - 40) > 11) tree(s, x, y, 3 + r() * 3); }
    for (let i = 0; i < 16; i += 1) { const x = 10 + i * 14.5, up = i % 2; if (r() > 0.35) s.p(x, up ? 62 + r() * 1 - 0 : 96, 0, 0, "#000000"); } for (const [x, y, c] of [[118, 10, "#c83a3a"], [124, 34, "#3a5a9a"], [113, 128, "#e8c03a"], [124, 146, "#2a2e3a"], [78, 58, "#5a8a5a"], [160, 104, "#a83a5a"]] as const) shade(s, x, y, 4, 7, 1), s.box(x, y, 4, 7, c, 0.3), s.p(x + 1, y + 2, 2, 1, "#1c2430");
    for (const [x, y] of spread(r, n, [...row(8, 6, 69, 29, 0), ...row(7, 20, 84, 31, 0)])) lorry(s, x, y, "#f4f6fa", "#ffffff"); for (const [x, y] of [[104, 60], [118, 110]] as const) shade(s, x, y, 5, 10, 1), s.box(x, y, 5, 10, "#8a5a3a", 0.3);
  },
  diga(s, n, r, seed) {
    earth(s, "#3e5a3a", "#6a7a4c", seed, 18); for (let y = 0; y < 72; y += 1) for (let x = 0; x < PIC_W; x += 1) { const e = 10 + smooth(1, y, 15, seed) * 22, f = PIC_W - 8 - smooth(9, y, 15, seed) * 22; if (x > e && x < f) s.dot(x, y, tone(x < e + 3 || x > f - 3 ? "#a89a70" : mix("#12405a", "#1e6078", smooth(x, y * 2, 16, 4)), (smooth(x * 2, y * 5, 5, 2) - 0.5) * 0.14)); }
    for (let y = 92; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) { const c = 120 + Math.sin(y / 23) * 12, w = 92 - (y - 92) * 0.92; if (Math.abs(x - c) < w) s.dot(x, y, tone("#8a8468", (smooth(x, y, 6, 6) - 0.5) * 0.4)); if (Math.abs(x - c) < Math.max(16, w * 0.62 - (y - 92) * 0.3)) s.dot(x, y, tone("#1c5468", (smooth(x, y, 5, 5) - 0.5) * 0.3)); }
    s.p(6, 70, 228, 20, "#b8b4a8"), s.p(6, 70, 228, 2, "#e4e0d4"), s.p(6, 77, 228, 5, "#6a6e74"); for (let x = 8; x < 232; x += 8) s.p(x, 79, 4, 1, "#e8e4c8"); s.p(6, 88, 228, 3, "#6e6a60"); for (let i = 1; i < 6; i += 1) s.veil(6, 90 + i, 228, 1, "#0c1018", 0.5 - i * 0.08);
    const all = row(12, 20, 0, 17.2, 0), on = spread(r, n, all); for (const [x] of all) { const open = on.some((q) => q[0] === x); s.box(x, 84, 11, 6, open ? "#2a3a44" : "#7a5a3a", 0.3); if (open) for (let j = 0; j < 38; j += 1) for (let i = -2 - j * 0.12; i < 13 + j * 0.12; i += 1) if (grain(x + i, 91 + j, 5) > j / 44) s.dot(x + i, 91 + j, grain(i, j, 3) > 0.42 ? "#ffffff" : "#b8dcea"); }
    s.box(208, 96, 24, 16, "#a8acb4", 0.3);
  },
  atollo(s, n, r, seed) {
    for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) { const d = Math.hypot((x - 116) / 1.42, y - 82) + (smooth(x, y, 24, seed) - 0.5) * 18, c: C = d < 45 ? mix("#3ac0b8", "#6ae0cc", smooth(x, y, 12, 2)) : d < 50 ? "#f0dca8" : d < 60 ? mix("#2e7a3c", "#4a9a48", smooth(x, y, 5, 3)) : d < 65 ? "#f4e4b8" : d < 74 ? "#4ac8c4" : d < 82 ? "#2a94ac" : mix("#0c3a68", "#14507c", smooth(x, y * 2, 14, 5)); s.dot(x, y, tone(c, (grain(x, y, 2) - 0.5) * 0.07)); if (d > 74 && d < 76 && grain(x, y, 9) > 0.4) s.dot(x, y, "#ffffff"); }
    for (let i = 0; i < 40; i += 1) { const a = r() * TAU, q = 53 + r() * 4; tree(s, 116 + Math.cos(a) * q * 1.42, 82 + Math.sin(a) * q, 3, "#3a8a3a"); }
    s.p(62, 81, 108, 2, "#8a6a44"), s.p(115, 46, 2, 72, "#8a6a44"); const villa: Put = (x, y, i) => { const k = i ? 6 : 8; shade(s, x - k, y - k + 1, k * 2, k * 2 - 2, 3), s.p(x - k, y - k + 1, k * 2, k * 2 - 2, "#8a5a34"); for (let q = 0; q < k; q += 1) s.p(x - k + q, y - k + 1 + q, 1, (k - q) * 2 - 2, "#d8a868"), s.p(x + k - 1 - q, y - k + 1 + q, 1, (k - q) * 2 - 2, "#a8743e"); s.dot(x, y, "#fff0c8"); if (i % 3 === 1) s.p(x + k, y - 2, 3, 4, "#5ad8f0"); };
    for (const [i, [x, y]] of spread(r, n, [...row(4, 70, 71, 30, 0), ...row(4, 70, 93, 30, 0), [106, 56], [126, 56], [106, 109], [126, 109]]).entries()) villa(x, y, i); s.p(22, 130, 4, 11, "#ffffff"), s.veil(23, 141, 2, 16, "#ffffff", 0.5);
  },
  scalo(s, n, r, seed) {
    earth(s, "#6a6458", "#8c8474", seed, 9, 0.24); const ys = row(12, 0, 8, 0, 12.4).map((q) => q[1]); for (const y of ys) { for (let x = 0; x < PIC_W; x += 4) s.p(x, y - 1, 2, 9, "#5a4838"); s.p(0, y + 1, PIC_W, 1, "#c8ccd4"), s.p(0, y + 5, PIC_W, 1, "#c8ccd4"); } for (let q = 0; q < 46; q += 1) s.dot(q * 2, 8 + q * 3, "#c8ccd4"), s.dot(q * 2 + 1, 9 + q * 3, "#c8ccd4");
    for (const [i, y] of spread(r, n, ys.map((y) => [0, y] as [number, number])).map((q) => q[1]).entries()) { const x0 = 10 + r() * 60, c = 5 + Math.floor(r() * 3), k = ["#b84a34", "#3a5a8a", "#4a7a4a", "#8a6a3a"][i % 4]!; shade(s, x0, y, 17, 8, 2), s.box(x0, y - 0, 17, 7, i ? "#e8a82a" : "#d8402e", 0.3), s.p(x0 + 2, y + 1, 3, 5, "#1c2838"), s.p(x0 + 8, y + 3, 6, 1, "#6a3a1a"); for (let q = 0; q < c; q += 1) { const x = x0 + 19 + q * 19; if (x > PIC_W) break; shade(s, x, y, 17, 7, 2), s.box(x, y, 17, 7, q % 3 === 1 ? "#5a5e68" : k, 0.24); if (q % 3 === 1) s.p(x + 2, y + 2, 13, 3, "#2a2420"); else for (let z = 3; z < 17; z += 4) s.p(x + z, y + 1, 1, 5, tone(k, -0.3)); } if (!i) for (let q = 0; q < 12; q += 1) s.veil(x0 - q * 2, y - q, 5, 4, "#f0f4f8", 0.5 - q * 0.035); }
  },
  raffineria(s, n, r, seed) {
    earth(s, "#7a7668", "#a09a88", seed, 14); for (const y of [54, 104]) s.p(0, y, PIC_W, 6, "#5e6068"); s.p(166, 0, 6, PIC_H, "#5e6068"); const spots: [number, number][] = [...row(4, 24, 27, 39, 0), ...row(4, 24, 82, 39, 0), ...row(4, 24, 134, 39, 0)], full = spread(r, n, spots);
    for (const [x, y] of spots) { const on = full.some((q) => q[0] === x && q[1] === y); for (let i = 1; i < 9; i += 1) s.veil(x - 12 + i, y - 8 + i, 25, 18, "#0c1018", 0.1); s.disc(x, y, 16, 16, "#c8c4b8"), s.disc(x, y, 15, 15, "#f0ece0"); if (on) s.disc(x, y, 13, 13, "#dcd8cc"), s.ring(x, y, 9, 9, "#b8b4a8"), s.ring(x, y, 4, 4, "#b8b4a8"); else { s.disc(x, y, 13, 13, "#6a665c"); for (let j = -12; j <= 12; j += 1) for (let i = -12; i <= 12; i += 1) if (i * i + j * j < 160) s.dot(x + i, y + j, (i - 7) ** 2 + (j - 7) ** 2 < 150 ? "#a8a498" : "#25242a"); } s.p(x + 14, y - 2, 3, 5, "#c83a2a"); }
    for (let i = 0; i < 9; i += 1) { const y = 6 + i * 17; s.p(178, y, 56, 2, "#c8a04a"), s.p(178, y + 3, 56, 1, "#8a8e98"); } for (const [x, y, q] of [[190, 26, 7], [216, 30, 5], [196, 66, 6], [222, 78, 8], [192, 122, 8], [218, 132, 5]] as const) shade(s, x - q, y - q, q * 2, q * 2, 5), s.disc(x, y, q, q, "#8a92a0"), s.disc(x - 1, y - 1, q - 2, q - 2, "#d0d6e0"), s.disc(x, y, 1, 1, "#2a2e38"); s.disc(228, 12, 3, 3, "#ff9a2a"), s.disc(228, 12, 1, 1, "#fff0b0"); for (let q = 0; q < 26; q += 1) s.veil(228 - q * 2, 12 + q * 0.8, 6, 5, "#3a3834", 0.4 - q * 0.014);
  },
};
export type SpyPic = { scene: SceneId; seed: number; n: number };
const kept = new Map<string, Pix>();
/** Il luogo intero, senza fruscio. */
function place(v: SpyPic): Pix { const key = `${v.scene}|${v.seed}|${v.n}`; let s = kept.get(key); if (!s) { s = new Pix(PIC_W, PIC_H), (s.self = 255), DRAW[v.scene](s, v.n, rnd(v.seed + 7), v.seed); if (kept.size > 30) kept.clear(); kept.set(key, s); } return s; }
/** La fotografia dall'alto; se `order` c'è, le strisce stanno in quell'ordine. */
export function drawSpy(g: G, id: string) {
  const v = JSON.parse(id) as SpyPic & { order?: number[]; lines: number[]; on?: number | null }, p = place(v), s = new Pix(PIC_W, PIC_H), w = PIC_W / STRIPS; s.self = 255;
  for (let y = 0; y < PIC_H; y += 1) { const k = Math.min(1, 0.45 + hiss(v.lines, y, PIC_H) * 0.75); for (let x = 0; x < PIC_W; x += 1) { const i = Math.floor(x / w), q = v.order ? v.order[i]! : i, X = q * w + (x - i * w); snowed(s, x, y, tone(mix(p.a[y * PIC_W + X]!, "#4a6a5a", 0.12), -0.02), k, v.seed); } }
  if (v.order) for (let i = 0; i < STRIPS; i += 1) { if (i) s.p(i * w, 0, 1, PIC_H, "#0a0e14"); if (v.on === i) s.p(i * w, 0, w, 2, "#ffd23d"), s.p(i * w, PIC_H - 2, w, 2, "#ffd23d"), s.p(i * w, 0, 2, PIC_H, "#ffd23d"), s.p(i * w + w - 2, 0, 2, PIC_H, "#ffd23d"); }
  else { for (const [x, y, a, b] of [[4, 4, 1, 1], [PIC_W - 5, 4, -1, 1], [4, PIC_H - 5, 1, -1], [PIC_W - 5, PIC_H - 5, -1, -1]] as const) for (let i = 0; i < 9; i += 1) s.dot(x + i * a, y, "#ffffff"), s.dot(x, y + i * b, "#ffffff"); }
  s.develop(0), s.begin(), s.flush(g);
}
export const satIcon = (g: G, id: string) => { const s = new Pix(48, 34); s.self = 255, s.p(0, 0, 48, 34, "#0c1120"), sat(s, id as SatId, 24, 17, 0.27), s.develop(0), s.begin(), s.flush(g); };
