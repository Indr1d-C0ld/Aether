// Il magazzino degli arredi: pareti, pavimenti in prospettiva, finestre con il cielo dell'ora vera, lampade che fanno luce
// davvero, schermi, mobili. Ogni stanza dei mestieri si monta con questi pezzi, più quelli che ha solo lei.
import type { Kit, Pose } from "./folk-art.ts";
import { grain, mix, rnd, skyAt, smooth, tone, type C, type Pix } from "./pix.ts";
import { wordW, write } from "./towns-art.ts";

export const PLACE_H = 132;
/** La riga dove la parete incontra il pavimento. */
export const F = 88;
export const LEDS = ["#39ff88", "#2ef2ff", "#ffb000", "#ff3355", "#ff2bd6"];
export const BOOKS = ["#8c2f3a", "#2f4a7c", "#2f6a50", "#b07a34", "#5a4a80", "#8a6a4a", "#a8a090", "#3a3a52", "#a04a2c"];
export type Live = (t: number) => void;
/** Un posto dove stare: chi lavora qui prende i primi, gli altri restano a chi passa. up = quanto è alto lo sgabello. */
export type Spot = { x: number; y: number; pose: Pose; dir: number; kit?: Kit; up?: number };
export type ScreenKind = "text" | "graph" | "bars" | "wave" | "map" | "noise" | "face" | "table" | "code" | "net";
export const blink = (t: number, i: number, ms = 600) => Math.sin(t / ms + i * 2.4) > 0;

export function makeKit(s: Pix, W: number, lit: boolean, hour: number) {
  const { p, g, dot, line, disc, ring, veil, box, cyl, tube, ball } = s;
  const H = PLACE_H;
  const m = W >> 1;
  const sky = skyAt(hour, "sereno");
  const night = sky.night > 0.45;
  const live: Live[] = [];
  const over: Live[] = [];
  const spots: Spot[] = [];
  const wings: Spot[] = []; // i posti ai lati vengono dopo quelli in mezzo
  let wing = false;
  let shine: { k: number; a: Uint32Array } | null = null;
  /** Tutto quello che si dipinge dentro f poggia a terra alla riga y. */
  const at = (y: number, f: () => void) => {
    const o = s.depth;
    s.depth = Math.max(0, Math.min(255, Math.round(y)));
    f();
    s.depth = o;
  };
  /** Ripete un mobile ai due lati, dal centro verso l'esterno, fin dove arriva la parete. */
  const sides = (from: number, step: number, f: (x: number, i: number, right: boolean) => void) => {
    wing = true;
    for (let i = 0; i * step + from < m + 6; i += 1) f(m + from + i * step, i * 2, true), f(m - from - (i + 1) * step, i * 2 + 1, false);
    wing = false;
  };
  const text = (x: number, y: number, w: string, c: C, k = 1) => (k === 1 ? write(s, x, y, w, c) : write({ dot: (i: number, j: number, q: C) => p(x + i * k, y + j * k, k, k, q) } as unknown as Pix, 0, 0, w, c));
  const lamp = (x: number, y: number, r: number, c: C, k = 1, sq = 1) => lit && s.lamp(x, y, r, c, k, sq);

  // ---------------------------------------------------------------- luce
  /** La luce di fondo: di giorno quella della stanza, dopo l'orario un blu che lascia vedere appena. */
  const amb = (c: C, k: number, c1: C = c, k1 = k) => {
    const up = (v: number) => Math.max(v, Math.min(0.95, v * 1.25 + 0.17));
    if (lit) s.ambient(c, up(k), c1, up(k1));
    else s.ambient(mix("#8c9cf0", sky.light, night ? 0.1 : 0.55), night ? 0.54 : 0.6, "#94a4f0", night ? 0.46 : 0.52);
  };
  /** Luce appesa: "cup" smalto, "tube" neon, "globe" boccia, "spot" faretto, "cage" da officina. */
  const hang = (x: number, y: number, kind: "cup" | "tube" | "globe" | "spot" | "cage" = "cup", c: C = "#ffdfa8", k = 1, body: C = "#2f4a52") => {
    const on = lit ? 255 : 0;
    if (kind === "tube") {
      const w = 34;
      p(x - 12, 3, 1, y - 3, "#1c2030"), p(x + 12, 3, 1, y - 3, "#1c2030"), box(x - w / 2, y, w, 3, "#c8ccd8"), g(x - w / 2 + 1, y + 3, w - 2, 2, lit ? "#ffffff" : "#6a7088", on), p(x - w / 2, y + 3, 1, 2, "#8a90a0"), p(x + w / 2 - 1, y + 3, 1, 2, "#8a90a0");
      if (lit) s.lamp(x, y + 6, 62, c, 0.55 * k, 0.9), s.cone(x, y + 5, H, 17, 50, c, 0.18 * k), s.lamp(x, y + 2, 26, c, 0.5 * k, 0.5);
      return;
    }
    p(x, 3, 1, y - 3, "#14161f");
    if (kind === "cup") {
      p(x - 1, y - 2, 3, 2, "#c0a060");
      for (let i = 0; i < 4; i += 1) p(x - 3 - i, y + i, 7 + i * 2, 1, tone(body, 0.12 - i * 0.06)), dot(x - 2 - i, y + i, tone(body, 0.35)), dot(x + 3 + i, y + i, tone(body, -0.3));
      g(x - 5, y + 4, 11, 1, lit ? "#fff6d8" : "#4a5068", on), g(x - 2, y + 5, 5, 1, lit ? "#ffffff" : "#3a4058", on);
    } else if (kind === "globe") disc(x, y + 4, 5, 5, "#000"), (s.self = on), ball(x, y + 4, 5, lit ? "#ffeec0" : "#6a7088", 0.25), (s.self = 0), p(x - 1, y - 2, 3, 2, "#c0a060");
    else if (kind === "spot") p(x - 2, y, 5, 5, "#22242e"), p(x - 2, y, 1, 5, "#4a4e5e"), g(x - 2, y + 5, 5, 1, lit ? "#ffffff" : "#3a4058", on);
    else p(x - 3, y, 7, 2, "#6a6e7c"), g(x - 2, y + 2, 5, 5, lit ? "#fff0c0" : "#5a6078", on), [x - 3, x, x + 3].forEach((q) => p(q, y + 2, 1, 5, "#2a2c38")), p(x - 3, y + 7, 7, 1, "#2a2c38");
    if (lit) s.lamp(x, y + 7, 46, c, 0.75 * k), s.cone(x, y + 6, H, kind === "spot" ? 3 : 7, kind === "spot" ? 20 : 36, c, 0.22 * k), kind === "globe" && s.lamp(x, y + 4, 30, c, 0.5 * k);
  };
  /** Applique: luce verso l'alto e verso il basso. */
  const sconce = (x: number, y: number, c: C = "#ffcf90", k = 1) => {
    p(x - 2, y, 5, 3, "#c0a060"), p(x - 1, y + 3, 3, 2, "#8a6a34"), g(x - 3, y - 4, 7, 4, lit ? "#ffedc4" : "#5a5a70", lit ? 255 : 0), g(x - 2, y - 5, 5, 1, lit ? "#fff8e4" : "#5a5a70", lit ? 255 : 0);
    lamp(x, y - 4, 30, c, 0.8 * k, 1.25);
  };

  // ---------------------------------------------------------------- pareti
  const cornice = (c: C, h = 5) => {
    p(0, 0, W, h, c), p(0, 0, W, 2, tone(c, -0.45)), p(0, 2, W, 1, tone(c, 0.2)), p(0, h - 1, W, 1, tone(c, -0.35));
    for (let x = m % 6; x < W; x += 6) h > 4 && p(x, 3, 2, 1, tone(c, -0.25));
  };
  const skirt = (c: C, h = 5) => (p(0, F - h, W, h, c), p(0, F - h, W, 1, tone(c, 0.28)), p(0, F - h + 1, W, 1, tone(c, -0.18)), p(0, F - 1, W, 1, tone(c, -0.5)));
  /** Zoccolatura di pannelli di legno, alta h. */
  const wains = (c: C, h = 30, step = 24) => {
    const y = F - h;
    s.wood(0, y, W, h, c, { step: 4, vert: true, seed: 3 });
    p(0, y - 2, W, 3, tone(c, 0.12)), p(0, y - 2, W, 1, tone(c, 0.35)), p(0, y + 1, W, 1, tone(c, -0.45));
    for (let x = (m % step) - step; x < W; x += step) {
      p(x + 3, y + 5, step - 6, h - 14, tone(c, -0.12)), p(x + 3, y + 5, step - 6, 1, tone(c, -0.42)), p(x + 3, y + 5, 1, h - 14, tone(c, -0.42)), p(x + 3, y + h - 10, step - 6, 1, tone(c, 0.25)), p(x + step - 4, y + 5, 1, h - 14, tone(c, 0.2));
      s.fade(x + 6, y + 8, step - 12, h - 20, tone(c, 0.12), tone(c, -0.04), 3);
    }
    skirt(tone(c, -0.12), 6);
  };
  /** Carta da parati a rampicanti stilizzati. */
  const paper = (c: C, c2: C = tone(c, 0.12), h = F) => {
    s.plaster(0, 0, W, h, c, 0.03, 4);
    const M = ["....#....", "...#.#...", "..#.#.#..", ".##...##.", "#..#.#..#", ".##...##.", "..#.#.#..", "...#.#...", "....#....", "....#....", "..#.#.#..", "...###..."];
    for (let y = 6, r = 0; y < h; y += 15, r += 1) for (let x = (m % 18) - 18 + (r % 2) * 9; x < W; x += 18) M.forEach((row, j) => [...row].forEach((q, i) => q === "#" && y + j < h && dot(x + i, y + j, j > 8 ? tone(c2, -0.08) : c2)));
  };
  const plaster = (c: C, h = F, k = 0.05) => s.plaster(0, 0, W, h, c, k, 7);
  const bricks = (c: C, h = F) => (s.bricks(0, 0, W, h, c, { bw: 9, bh: 4, vary: 0.15, seed: 5 }), Array.from({ length: Math.ceil(W / 60) }, (_, i) => veil((i * 71 + 20) % W, 14 + ((i * 37) % 40), 20, 9, tone(c, -0.4), 0.16)));
  const tiles = (c: C, y0: number, y1: number, sz = 7, alt?: C) => s.tiles(0, y0, W, y1 - y0, c, { s: sz, ...(alt === undefined ? {} : { alt }), seed: 2 });
  /** Lamiere rivettate. */
  const plates = (c: C, pw = 40, ph = 28) => {
    s.plaster(0, 0, W, F, c, 0.035, 9);
    for (let y = 4, r = 0; y < F; y += ph, r += 1)
      for (let x = (m % pw) - pw + (r % 2) * (pw >> 1); x < W; x += pw) {
        p(x, y, pw, 1, tone(c, -0.4)), p(x, y + 1, pw, 1, tone(c, 0.16)), p(x, y, 1, ph, tone(c, -0.4)), p(x + 1, y + 1, 1, ph - 1, tone(c, 0.1));
        for (const [a, b] of [[4, 4], [pw - 4, 4], [4, ph - 4], [pw - 4, ph - 4]] as const) dot(x + a, y + b, tone(c, 0.3)), dot(x + a + 1, y + b + 1, tone(c, -0.4));
      }
  };
  /** Cemento a lastre, con fori e colature. */
  const concrete = (c: C, pw = 46) => {
    s.plaster(0, 0, W, F, c, 0.055, 11);
    for (let x = (m % pw) - pw; x < W; x += pw) p(x, 0, 1, F, tone(c, -0.3)), p(x + 1, 0, 1, F, tone(c, 0.1)), [[8, 14], [pw - 8, 14], [8, 60], [pw - 8, 60]].forEach(([a, b]) => p(x + a!, b!, 2, 2, tone(c, -0.35)));
    p(0, 38, W, 1, tone(c, -0.26)), p(0, 39, W, 1, tone(c, 0.08));
    for (let i = 0; i < W / 26; i += 1) { const x = (i * 53 + 11) % W; const h = 8 + ((i * 7) % 20); for (let j = 0; j < h; j += 1) veil(x + (j > h / 2 ? 0 : 0), 39 + j, 2, 1, tone(c, -0.5), 0.2 * (1 - j / h)); }
  };

  // ---------------------------------------------------------------- pavimenti, in prospettiva
  const ground = (f: (u: number, v: number, x: number, y: number, q: number) => C) => {
    for (let y = F; y < H; y += 1) {
      const q = y - F + 30;
      for (let x = 0; x < W; x += 1) dot(x, y, f((x - m) / q, 456 / q, x, y, q));
    }
  };
  const floor = (kind: "check" | "wood" | "carpet" | "steel" | "concrete" | "marble" | "lino", c: C, c2: C = tone(c, -0.25), c3: C = tone(c, 0.2), gloss = 0) => {
    const U = 0.33;
    const fr = (v: number) => v - Math.floor(v);
    if (kind === "check" || kind === "marble")
      ground((u, v, x, y, q) => {
        const a = Math.floor(u / U + 0.5);
        const b = Math.floor(v);
        const col = (a + b) & 1 ? c : c2;
        if (fr(u / U + 0.5) * U * q < 0.9 || 1 - fr(v) < q * q * 0.00012 * 1.6) return tone(col, -0.22);
        const vein = kind === "marble" && Math.abs(smooth(u * 60, v * 14, 7, 3 + ((a * 3 + b) & 3)) - 0.5) < 0.045;
        return tone(col, vein ? 0.14 : (grain(a, b, 5) - 0.5) * 0.08);
      });
    else if (kind === "wood")
      ground((u, v, x, y, q) => {
        const a = Math.floor(u / 0.17);
        if (fr(u / 0.17) * 0.17 * q < 0.8) return tone(c, -0.4);
        const jv = v * 0.42 + grain(a, 3) * 9;
        if (fr(jv) < 0.045 * (30 / q) * 2) return tone(c, -0.36);
        const z = grain(a, Math.floor(jv), 6);
        return tone(mix(c, c2, z * 0.55), (smooth(u * 90, v * 3, 2.6, a & 7) > 0.66 ? -0.12 : 0) + (z > 0.85 ? 0.08 : 0));
      });
    else if (kind === "carpet")
      ground((u, v, x, y) => {
        const a = Math.abs(fr(u / 0.42) - 0.5);
        const b = Math.abs(fr(v / 1.6) - 0.5);
        const d = a + b;
        const n = grain(x, y, 8) < 0.3 ? -0.07 : 0;
        return tone(d < 0.1 ? c3 : d < 0.17 ? c : d < 0.24 ? c2 : a > 0.46 || b > 0.44 ? tone(c, -0.14) : c, n);
      });
    else if (kind === "steel")
      ground((u, v, x, y, q) => {
        const a = fr(u / 1.1 + 0.5) * 1.1 * q;
        const b = fr(v / 2.6);
        if (a < 1 || b < 0.05) return tone(c, -0.45);
        if (a < 2) return tone(c, 0.16);
        const i = Math.floor(u * 34);
        const j = Math.floor(v * 1.7);
        return tone(c, (i + j * 2) % 4 === 0 && fr(v * 1.7) > 0.35 ? 0.16 : (i + j * 2) % 4 === 1 && fr(v * 1.7) > 0.35 ? -0.16 : (smooth(x, y * 2, 16, 2) - 0.5) * 0.16);
      });
    else if (kind === "lino") ground((u, v, x, y) => (grain(x, y, 4) < 0.1 ? c2 : grain(x, y, 5) > 0.93 ? c3 : tone(c, (smooth(x, y * 2.2, 22, 6) - 0.5) * 0.1)));
    else ground((u, v, x, y) => tone(c, Math.floor((smooth(x, y * 2.4, 18, 3) * 0.6 + smooth(x, y * 2.4, 5, 8) * 0.4 - 0.5) * 6) * 0.055 + (grain(x, y, 3) < 0.05 ? -0.16 : 0) - (Math.abs(fr(u / 1.4) - 0.5) > 0.492 || Math.abs(fr(v / 4) - 0.5) > 0.488 ? 0.22 : 0)));
    if (gloss) shine = { k: gloss, a: s.a.slice() };
  };
  /** Un tappeto rettangolare visto di scorcio, con il bordo e le frange. */
  const rug = (cx: number, y0: number, y1: number, w: number, c: C, c2: C) => {
    for (let y = y0; y < y1; y += 1) {
      const k = (y - F + 30) / 60;
      const hw = Math.round((w / 2) * k);
      const e = y === y0 || y === y1 - 1;
      for (let x = -hw; x <= hw; x += 1) {
        const u = x / k;
        const b = Math.abs(x) > hw - 3 * k || y < y0 + 2 || y > y1 - 4;
        const d = Math.abs((((u + 400) % 16) - 8) / 8) + Math.abs(((y - y0) % 8) - 4) / 4;
        dot(cx + x, y, tone(e || Math.abs(x) === hw ? tone(c2, -0.2) : b ? c2 : d < 0.5 ? c2 : c, grain(cx + x, y, 2) < 0.25 ? -0.08 : 0));
      }
      if (y % 2) dot(cx - hw - 1, y, "#d8c8a0"), dot(cx + hw + 1, y, "#d8c8a0");
    }
  };

  // ---------------------------------------------------------------- finestre
  const q0 = Math.max(-1.2, Math.min(1.2, (12.5 - hour) * 0.28));
  /** Il sole (o la luna) che entra e si posa sul pavimento. */
  const sunOn = (x: number, w: number, k = 1) => {
    const f = (night ? (lit ? 0.1 : 0.55) : lit ? 0.42 : 0.7) * k;
    const c = night ? 0x90a8f0 : sky.light;
    for (let y = F; y < H; y += 1) {
      const d = y - F;
      const x0 = x + d * q0;
      for (let i = 0; i < w; i += 1) {
        if (Math.abs(i - w / 2) < 1 || d === 18) continue;
        const X = Math.round(x0 + i);
        if (X < 0 || X >= W) continue;
        const o = y * W + X;
        const e = f * (1 - d / 60) * Math.min(1, Math.min(i + 1, w - i) / 3);
        s.lr[o]! += ((c >> 16) / 255) * e, (s.lg[o]! += (((c >> 8) & 255) / 255) * e), (s.lb[o]! += ((c & 255) / 255) * e);
      }
    }
  };
  /** Il cielo dietro a un vetro, con la città in fondo. seed la rende diversa da finestra a finestra. */
  const outside = (x: number, y: number, w: number, h: number, seed = 1, city = true) => {
    s.self = 255;
    s.fade(x, y, w, Math.ceil(h * 0.6), sky.top, sky.mid, 6), s.fade(x, y + Math.ceil(h * 0.6) - 1, w, Math.floor(h * 0.4) + 1, sky.mid, sky.low, 6);
    const q = rnd(seed * 77 + 5);
    if (night) for (let i = 0; i < (w * h) / 70; i += 1) dot(x + q() * w, y + q() * h * 0.6, q() < 0.3 ? "#ffffff" : "#7a88c0");
    else for (let i = 0; i < 1 + w / 40; i += 1) { const cx = x + q() * w; const cy = y + 3 + q() * h * 0.3; for (let j = 0; j < 3; j += 1) { const cw = 12 - j * 3; const a = Math.max(x, cx - cw / 2 + j); p(a, cy - j, Math.min(x + w, cx + cw / 2 + j) - a, 1, mix(sky.mid, "#ffffff", 0.7)); } }
    if (city)
      for (const [c, lo, hi, z] of [[sky.far, 0.24, 0.55, 0.3], [sky.near, 0.1, 0.36, 0.42]] as const)
        for (let k = 0; k < w; ) {
          const bw = Math.min(w - k, 5 + Math.floor(q() * 8));
          const bh = Math.round(h * (lo + q() * (hi - lo)));
          p(x + k, y + h - bh, bw, bh, c), p(x + k, y + h - bh, 1, bh, tone(c, 0.1));
          if (bw > 6 && q() < 0.3) p(x + k + (bw >> 1), y + h - bh - 3, 1, 3, c);
          for (let yy = y + h - bh + 2; yy < y + h - 1; yy += 3) for (let xx = x + k + 2; xx < x + k + bw - 1; xx += 2) q() < z && dot(xx, yy, night ? (q() < 0.8 ? "#ffd080" : "#a8d8ff") : tone(c, 0.16));
          k += bw;
        }
    s.self = 0;
  };
  const win = (x: number, y: number, w: number, h: number, o: { c?: C; cols?: number; rows?: number; arch?: boolean; curtain?: C; blinds?: boolean; sill?: boolean; city?: boolean; seed?: number; sun?: number } = {}) => {
    const { c = "#6a4a34", cols = 2, rows = 2, sill = true, seed = Math.abs(x) + 1 } = o;
    p(x - 3, y - 3, w + 6, h + 6, tone(c, -0.35)), p(x - 2, y - 2, w + 4, h + 4, c), p(x - 2, y - 2, w + 4, 1, tone(c, 0.25)), p(x - 2, y - 2, 1, h + 4, tone(c, 0.12));
    outside(x, y, w, h, seed, o.city !== false);
    if (o.arch) for (let i = 0; i < w; i += 1) { const d = (i + 0.5 - w / 2) / (w / 2); const cut = Math.round((1 - Math.sqrt(1 - d * d)) * w * 0.5); if (cut > 0) p(x + i, y, 1, cut, c), dot(x + i, y + cut - 1, tone(c, -0.35)); }
    for (let i = 1; i < cols; i += 1) p(x + Math.round((w * i) / cols), y, 1, h, tone(c, 0.05)), p(x + Math.round((w * i) / cols) + 1, y, 1, h, tone(c, -0.4));
    for (let i = 1; i < rows; i += 1) p(x, y + Math.round((h * i) / rows), w, 1, tone(c, 0.12)), p(x, y + Math.round((h * i) / rows) + 1, w, 1, tone(c, -0.4));
    s.self = 255;
    for (let k = 0; k < 2; k += 1) for (let j = 0; j < h * 0.5; j += 1) { const X = x + 3 + k * 5 + Math.round(h * 0.25 - j * 0.5); X > x && X < x + w - 1 && veil(X, y + 2 + j, 2, 1, "#ffffff", 0.14); }
    s.self = 0;
    if (o.blinds) for (let j = 0; j < h * 0.62; j += 3) p(x, y + j, w, 2, "#c8c4b4"), p(x, y + j + 1, w, 1, "#9a9684");
    if (o.curtain !== undefined) { const u = o.curtain; const cw = Math.max(4, Math.round(w * 0.24)); for (const [X, f] of [[x - 5, 1], [x + w + 5 - cw, -1]] as const) for (let i = 0; i < cw; i += 1) p(X + i, y - 4, 1, h + 9 + (i % 3 === 0 ? 1 : 0), tone(u, [0.16, 0, -0.22, -0.05][(f > 0 ? i : cw - i) % 4]!)); p(x - 8, y - 6, w + 16, 2, "#c0a060"), p(x - 8, y - 6, w + 16, 1, "#f0d890"); }
    if (sill) p(x - 5, y + h + 2, w + 10, 3, tone(c, 0.1)), p(x - 5, y + h + 2, w + 10, 1, tone(c, 0.35)), p(x - 4, y + h + 5, w + 8, 1, tone(c, -0.5));
    const k = night ? (lit ? 0.12 : 0.5) : lit ? 0.4 : 0.62;
    s.lamp(x + w / 2, y + h / 2, Math.max(w, h) * 0.95 + 10, night ? "#90a8f0" : sky.light, k * (o.sun ?? 1));
    if (y + h < F && o.sun !== 0) sunOn(x, w, o.sun ?? 1);
  };

  // ---------------------------------------------------------------- schermi
  /** Che cosa passa su uno schermo: si ridisegna a ogni immagine. */
  const scr = (kind: ScreenKind, x: number, y: number, w: number, h: number, c: C, seed: number, t: number) => {
    const bg = tone(c, -0.86);
    g(x, y, w, h, bg);
    for (let j = 0; j < h; j += 2) g(x, y + j, w, 1, tone(c, -0.8));
    const T = Math.floor(t / 420) + seed * 7;
    const dim = tone(c, -0.35);
    if (kind === "text" || kind === "code" || kind === "table") {
      const n = Math.floor((h - 1) / 2);
      for (let i = 0; i < n; i += 1) {
        const z = grain(i + (kind === "table" ? 0 : Math.floor(T / 2)), seed, 3);
        const ind = kind === "code" ? Math.floor(grain(i + Math.floor(T / 2), seed, 9) * 4) * 2 : 0;
        if (kind === "table") for (let k = 0; k * 6 < w - 5; k += 1) g(x + 1 + k * 6, y + 1 + i * 2, 2 + Math.floor(grain(i, k, seed + (T >> 3)) * 3), 1, k === 0 ? c : grain(i, k, T >> 1) < 0.08 ? "#ffffff" : dim);
        else z > 0.14 && g(x + 1 + ind, y + 1 + i * 2, Math.max(1, Math.min(w - 2 - ind, Math.floor(2 + z * (w - 4 - ind)))), 1, kind === "code" ? [c, "#7ce4ff", "#ffb84a", dim, "#ff8ad0"][Math.floor(z * 37) % 5]! : i === n - 1 ? c : z > 0.8 ? tone(c, 0.4) : dim);
      }
      if (blink(t, seed, 260)) g(x + 1, y + 1 + (n - 1) * 2, 2, 1, tone(c, 0.6));
    } else if (kind === "graph") {
      let py = -1;
      for (let i = 0; i < w - 1; i += 1) { const v = smooth(i + T, seed * 9, 6, seed) * 0.6 + smooth(i + T, seed, 2.3, 4) * 0.4; const yy = Math.round(y + h - 2 - v * (h - 3)); g(x + i, yy + 1, 1, y + h - yy - 1, tone(c, -0.65)), g(x + i, py < 0 ? yy : Math.min(yy, py), 1, py < 0 ? 1 : Math.max(1, Math.abs(yy - py)), c), (py = yy); }
    } else if (kind === "bars") for (let i = 0; i * 3 < w - 2; i += 1) { const v = 0.2 + 0.8 * Math.abs(Math.sin(t / 380 + i * 1.7 + seed)) * grain(i, T >> 2, 3); const bh = Math.max(1, Math.round(v * (h - 2))); g(x + 1 + i * 3, y + h - 1 - bh, 2, bh, bh > h * 0.7 ? "#ff5a6a" : bh > h * 0.5 ? "#ffd060" : c); }
    else if (kind === "wave") for (let i = 0, py = 0; i < w; i += 1) { const z = (i + Math.floor(t / 55) + seed * 5) % 22; const d = z === 9 ? -h * 0.4 : z === 10 ? h * 0.22 : z === 8 ? 1 : z === 14 ? -1 : 0; const yy = Math.round(y + h / 2 + d); const a = i ? Math.min(yy, py) : yy; g(x + i, a, 1, i ? Math.max(1, Math.abs(yy - py)) : 1, i % w > w - 4 ? "#ffffff" : c), (py = yy); }
    else if (kind === "map") { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) smooth((x % 40) + i, j * 1.5, 5, seed) > 0.54 && g(x + i, y + j, 1, 1, (i + j) % 2 ? dim : tone(c, -0.5)); for (let i = 0; i < 3; i += 1) blink(t, i + seed, 300) && g(x + 2 + ((i * 13 + seed * 5) % (w - 4)), y + 2 + ((i * 7 + seed) % Math.max(1, h - 4)), 1, 1, "#ffffff"); }
    else if (kind === "noise") for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const z = grain(i, j, Math.floor(t / 66) + seed); z > 0.45 && g(x + i, y + j, 1, 1, z > 0.8 ? "#d8e0f0" : "#5a6480"); }
    else if (kind === "net") { const P = Array.from({ length: 5 }, (_, i) => [x + 2 + ((i * 17 + seed * 5) % (w - 4)), y + 1 + ((i * 11 + seed * 3) % (h - 2))] as const); for (let i = 1; i < 5; i += 1) { const a = P[i]!; const b = P[(i * 2) % i]!; s.self = 255; line(a[0], a[1], b[0], b[1], dim); s.self = 0; } P.forEach((a, i) => g(a[0], a[1], 1, 1, blink(t, i + seed, 340) ? "#ffffff" : c)); }
    else { // un volto al telegiornale
      g(x, y, w, h, "#24406e"), g(x, y + Math.round(h * 0.7), w, 1, "#6aa0e0");
      const cx = x + (w >> 1);
      const u = Math.max(1, Math.floor(h / 9));
      g(cx - 2 * u, y + u, 4 * u, 2 * u, "#3a241c"), g(cx - 2 * u + (u > 1 ? 1 : 0), y + 2 * u, 4 * u - (u > 1 ? 2 : 0), 4 * u, "#e0a878"), g(cx - 3 * u, y + 6 * u, 6 * u, h - 6 * u, seed % 2 ? "#7a2438" : "#d8dce8"), g(cx - (u >> 1), y + 5 * u - (blink(t, seed, 130) ? 0 : 0), blink(t, seed, 130) ? u + 1 : u, 1, "#7a2430"), g(x, y + h - 2, w, 1, "#ff3355");
    }
    g(x + 1, y, 2, 1, tone(c, -0.1));
  };
  /** Un terminale a tubo: la base poggia su yb. Dopo l'orario ne resta acceso qualcuno. */
  const crt = (x: number, yb: number, c: C, o: { w?: number; h?: number; kind?: ScreenKind; seed?: number; body?: C } = {}) => {
    const { w = 16, h = 13, kind = "text", seed = Math.abs(Math.round(x)) % 13, body = "#b4b0a4" } = o;
    const y = yb - h - 2;
    box(x, y, w, h, body, 0.24), p(x + w - 2, y + 2, 1, h - 3, tone(body, -0.2)), p(x + 2, y + h - 2, 4, 1, tone(body, -0.35)), p(x + 3, yb - 2, w - 6, 2, tone(body, -0.42)), p(x + 2, yb - 1, w - 4, 1, tone(body, -0.12));
    p(x + 1, y + 1, w - 3, h - 4, "#0c0e16"), p(x + 1, y + 1, 1, 1, body), p(x + w - 3, y + 1, 1, 1, body);
    const on = lit || seed % 4 === 0;
    if (on) s.lamp(x + w / 2, y + h / 2 + 4, 24, c, lit ? 0.34 : 0.55), live.push((t) => (scr(kind, x + 2, y + 2, w - 5, h - 6, c, seed, t), g(x + w - 4, y + h - 2, 1, 1, blink(t, seed) ? "#39ff88" : "#1a5a34")));
    else p(x + 2, y + 2, w - 5, h - 6, "#161a26"), p(x + 3, y + 3, 2, 1, "#3a4258");
  };
  /** Uno schermo piatto a parete, con la cornice. */
  const panel = (x: number, y: number, w: number, h: number, kind: ScreenKind, c: C, o: { seed?: number; body?: C; glow?: number } = {}) => {
    const { seed = 3, body = "#22263a", glow = 0.6 } = o;
    p(x - 2, y - 2, w + 4, h + 4, tone(body, -0.5)), box(x - 1, y - 1, w + 2, h + 2, body, 0.3), p(x, y, w, h, "#0a0c14");
    if (lit || seed % 4 === 0) s.lamp(x + w / 2, y + h / 2, Math.max(w, h) * 0.8 + 14, c, glow), live.push((t) => scr(kind, x, y, w, h, c, seed, t));
  };
  /** Insegna al neon, con il tubo che ogni tanto trema. */
  const neon = (x: number, y: number, w: string, c: C, k = 1) => {
    if (!lit) return text(x, y, w, tone(c, -0.7), k);
    s.lamp(x + (wordW(w) * k) / 2, y + 3 * k, (wordW(w) * k) / 2 + 20, c, 0.75, 0.7);
    live.push((t) => { const on = Math.sin(t / 900 + x) > -0.97 || t % 3 < 1; s.self = 255; if (on) for (const [a, b] of [[1, 0], [0, 1]] as const) text(x + a, y + b, w, tone(c, -0.62), k); text(x, y, w, on ? tone(c, 0.35) : tone(c, -0.6), k); s.self = 0; });
  };
  /** Cifre rosse a segmenti, sul loro fondo nero. */
  const digits = (x: number, y: number, n: (t: number) => string, c: C, k = 1) => live.push((t) => { s.self = 255; text(x, y, n(t), c, k); s.self = 0; });

  // ---------------------------------------------------------------- roba appesa
  const clock = (x: number, y: number, off = 0, c: C = "#c8ccd8", r = 5) => {
    disc(x, y, r + 1, r + 1, tone(c, -0.4)), disc(x, y, r, r, "#f0f0e8"), s.ring(x, y, r, r, c);
    const h = hour + off;
    for (const a of [0, 3, 6, 9]) dot(x + Math.round(Math.cos(a * 0.5236) * (r - 1)), y + Math.round(Math.sin(a * 0.5236) * (r - 1)), "#8a8e9c");
    const A = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const B = (h % 1) * Math.PI * 2 - Math.PI / 2;
    line(x, y, x + Math.round(Math.cos(A) * (r - 2.4)), y + Math.round(Math.sin(A) * (r - 2.4)), "#15121c"), line(x, y, x + Math.round(Math.cos(B) * (r - 1)), y + Math.round(Math.sin(B) * (r - 1)), "#3a3e4e");
    live.push((t) => { const a = (Math.floor(t / 1000) % 60) * 0.10472 - Math.PI / 2; dot(x + Math.round(Math.cos(a) * (r - 1)), y + Math.round(Math.sin(a) * (r - 1)), "#ff3355"); });
  };
  /** Un quadro in cornice: paesaggio, mare, ritratto o macchie di colore. */
  const frame = (x: number, y: number, w: number, h: number, seed: number, c: C = "#b08a40") => {
    p(x + 2, y + h, w - 1, 1, "#1a1620"), box(x, y, w, h, c, 0.35), p(x + 1, y + 1, w - 2, h - 2, tone(c, -0.45));
    const X = x + 2;
    const Y = y + 2;
    const iw = w - 4;
    const ih = h - 4;
    if (seed % 4 === 0) { s.fade(X, Y, iw, ih, "#8ab4c8", "#e8d8a8", 4); for (let i = 0; i < iw; i += 1) { const a = Math.round(ih * (0.42 + 0.2 * Math.sin(i / 3 + seed))); p(X + i, Y + a, 1, ih - a, "#4a7a5c"); const b = Math.round(ih * (0.68 + 0.12 * Math.sin(i / 2.2 + seed * 2))); p(X + i, Y + b, 1, ih - b, "#2c5540"); } dot(X + iw - 3, Y + 2, "#fff0c0"); }
    else if (seed % 4 === 1) { s.fade(X, Y, iw, Math.ceil(ih * 0.6), "#e8a878", "#f4dcb0", 3), s.fade(X, Y + Math.ceil(ih * 0.6), iw, Math.floor(ih * 0.4), "#4a7aa0", "#28486c", 3); p(X + (iw >> 1) - 2, Y + Math.ceil(ih * 0.6), 5, 1, "#3a241c"), p(X + (iw >> 1), Y + Math.ceil(ih * 0.6) - 4, 1, 4, "#f4f0e4"); }
    else if (seed % 4 === 2) { p(X, Y, iw, ih, "#3a2c34"); const cx = X + (iw >> 1); disc(cx, Y + Math.round(ih * 0.4), 2, 3, "#d8a888"), p(cx - 2, Y + Math.round(ih * 0.4) - 3, 5, 2, "#4a342a"), p(cx - 3, Y + Math.round(ih * 0.4) + 3, 7, ih - Math.round(ih * 0.4) - 3, "#5a2438"), dot(cx - 1, Y + Math.round(ih * 0.4), "#15121c"), dot(cx + 1, Y + Math.round(ih * 0.4), "#15121c"); }
    else { p(X, Y, iw, ih, "#e4dcc8"); const q = rnd(seed * 9 + 1); for (let i = 0; i < 5; i += 1) p(X + q() * (iw - 3), Y + q() * (ih - 3), 2 + q() * 4, 1 + q() * 4, ["#c8402c", "#2c5a8c", "#e0b030", "#22202c", "#4a8a6a"][i]!); }
  };
  /** Un foglio alla parete: poster, avviso, tabella. */
  const poster = (x: number, y: number, w: number, h: number, c: C, seed = 0) => {
    p(x + 1, y + 1, w, h, "#15121c"), p(x, y, w, h, c), p(x, y, w, 1, tone(c, 0.2));
    if (seed % 3 === 0) for (let j = 3; j < h - 2; j += 2) p(x + 2, y + j, Math.max(2, (w - 4) * (0.5 + 0.5 * grain(j, seed))), 1, tone(c, -0.5));
    else if (seed % 3 === 1) disc(x + (w >> 1), y + Math.round(h * 0.4), Math.max(2, (w >> 1) - 3), Math.max(2, (w >> 1) - 3), tone(c, -0.45)), p(x + 2, y + h - 4, w - 4, 1, tone(c, -0.6)), p(x + 3, y + h - 2, w - 6, 1, tone(c, -0.4));
    else p(x + 2, y + 2, w - 4, Math.round(h * 0.5), tone(c, -0.4)), p(x + 3, y + 3, w - 7, 1, tone(c, 0.3)), [0, 1, 2].forEach((k) => p(x + 2, y + Math.round(h * 0.5) + 4 + k * 2, w - 5 - k * 2, 1, tone(c, -0.5)));
  };
  /** Bacheca di sughero con i foglietti. */
  const cork = (x: number, y: number, w: number, h: number, seed = 1) => {
    box(x, y, w, h, "#7a5a3a", 0.25), s.plaster(x + 2, y + 2, w - 4, h - 4, "#b8895a", 0.08, seed);
    const q = rnd(seed * 31);
    for (let i = 0; i < (w * h) / 95; i += 1) { const nw = 5 + Math.floor(q() * 4); const nh = 5 + Math.floor(q() * 4); const nx = x + 3 + q() * (w - 6 - nw); const ny = y + 3 + q() * (h - 6 - nh); const c = ["#f0ece0", "#f4e070", "#f0b0b8", "#b0dce8", "#f0ece0"][i % 5]!; p(nx + 1, ny + 1, nw, nh, "#6a4a2c"), p(nx, ny, nw, nh, c), p(nx + 1, ny + 2, nw - 2, 1, tone(c, -0.45)), p(nx + 1, ny + 4, nw - 3, 1, tone(c, -0.45)), dot(nx + (nw >> 1), ny, "#d83a3a"); }
  };
  const board = (x: number, y: number, w: number, h: number, c: C = "#eef0f4") => (p(x, y + h, w, 2, "#15121c"), box(x - 1, y - 1, w + 2, h + 2, "#8a90a0", 0.3), p(x, y, w, h, c), p(x + 2, y + h, w * 0.4, 1, "#c8ccd8"));
  /** Condotti, tubi e canaline lungo il soffitto. */
  const pipe = (y: number, h: number, c: C, step = 44) => { tube(0, y, W, h, c); for (let x = (m % step) - step + (y % 20); x < W; x += step) tube(x, y - 1, 4, h + 2, tone(c, -0.18)), p(x, y - 1, 1, h + 2, tone(c, 0.2)), h > 3 && p(x + 1, 3, 2, Math.max(0, y - 4), tone(c, -0.5)); };
  const cctv = (x: number, y: number) => { p(x, y - 3, 2, 3, "#5a6078"), live.push((t) => { const d = Math.sin(t / 2400 + x) > 0 ? 1 : -1; p(x - 3 + d, y, 8, 4, "#c8ccd8"), p(x - 3 + d, y, 8, 1, "#eef0f8"), p(x - 3 + d, y + 3, 8, 1, "#6a7088"), p(d > 0 ? x + 6 : x - 4, y + 1, 1, 2, "#15121c"), blink(t, x, 420) && g(x + (d > 0 ? 3 : 0), y + 1, 1, 1, "#ff3355"); }); };
  const vent = (x: number, y: number, w = 16, h = 8, c: C = "#8a90a0") => { box(x, y, w, h, c, 0.2); for (let j = 2; j < h - 1; j += 2) p(x + 2, y + j, w - 4, 1, tone(c, -0.6)); };
  const exit = (x: number, y: number) => { s.lamp(x + 9, y + 4, 20, "#39ff88", lit ? 0.2 : 0.6), g(x, y, 19, 9, "#0c7a44"), g(x, y, 19, 1, "#4ad890"), (s.self = 255), text(x + 2, y + 2, "EXIT", "#e8fff0"), (s.self = 0), p(x + 9, y - 2, 1, 2, "#5a6078"); };

  // ---------------------------------------------------------------- mobili: y è dove toccano terra
  const shadow = (x: number, y: number, w: number, k = 0.5) => s.drop(x + w / 2, y, w / 2 + 4, 4, k);
  const desk = (x: number, y: number, w: number, o: { c?: C; kind?: "wood" | "steel" | "legs"; h?: number } = {}) => at(y, () => {
    const { c = "#8a5a3a", kind = "wood", h = 13 } = o;
    shadow(x, y, w);
    const T = y - h;
    if (kind === "legs") p(x + 2, T + 3, 2, h - 3, tone(c, -0.4)), p(x + w - 4, T + 3, 2, h - 3, tone(c, -0.45)), p(x + 2, T + 3, w - 4, 2, tone(c, -0.45));
    else {
      p(x + 1, T + 3, w - 2, h - 3, tone(c, -0.52));
      const bw = Math.min(13, Math.floor(w / 3));
      for (const X of [x + 1, x + w - 1 - bw]) { box(X, T + 3, bw, h - 3, tone(c, -0.14), 0.16); for (let j = 0; j < 2; j += 1) box(X + 1, T + 4 + j * 4, bw - 2, 4, tone(c, -0.02), 0.14), p(X + (bw >> 1) - 1, T + 6 + j * 4, 3, 1, kind === "steel" ? "#d8dce8" : "#e0b850"); }
    }
    p(x, T, w, 3, c), p(x, T, w, 1, tone(c, 0.32)), p(x, T + 1, w, 1, tone(c, 0.1)), p(x, T + 2, w, 1, tone(c, -0.3));
    if (kind === "wood") for (let i = 4; i < w - 4; i += 9) p(x + i, T, 4, 1, tone(c, 0.22));
  });
  /** Un bancone con i pannelli davanti. */
  const counter = (x: number, y: number, w: number, o: { c?: C; top?: C; h?: number; kind?: "wood" | "steel" | "tile" | "glass" } = {}) => at(y, () => {
    const { c = "#6a3e2a", top = tone(c, 0.3), h = 18, kind = "wood" } = o;
    const T = y - h;
    shadow(x, y, w, 0.42);
    if (kind === "wood") {
      s.wood(x, T + 3, w, h - 3, c, { step: 4, vert: true, seed: 6 });
      const n = Math.max(1, Math.round(w / 18));
      for (let i = 0; i < n; i += 1) { const a = x + Math.round((i * w) / n) + 2; const b = Math.round(w / n) - 4; p(a, T + 6, b, h - 11, tone(c, -0.16)), p(a, T + 6, b, 1, tone(c, -0.5)), p(a, T + 6, 1, h - 11, tone(c, -0.45)), p(a, y - 5, b, 1, tone(c, 0.26)), p(a + b - 1, T + 6, 1, h - 11, tone(c, 0.18)); }
      p(x, y - 3, w, 3, tone(c, -0.42));
    } else if (kind === "tile") s.tiles(x, T + 3, w, h - 3, c, { s: 5 }), p(x, y - 2, w, 2, tone(c, -0.5));
    else if (kind === "steel") { p(x, T + 3, w, h - 3, c); for (let i = 0; i < w; i += 16) box(x + i, T + 3, Math.min(16, w - i), h - 5, c, 0.2); p(x, y - 2, w, 2, tone(c, -0.5)); }
    else {
      p(x, T + 3, w, h - 3, "#141c2c"), p(x, y - 5, w, 5, c), p(x, y - 5, w, 1, tone(c, 0.3)), p(x, T + 8, w, 1, "#4a6078");
      s.fade(x + 1, T + 3, w - 2, 5, "#3a5068", "#1c2a3c", 3), p(x, T + 3, 1, h - 8, "#8ab0c8"), p(x + w - 1, T + 3, 1, h - 8, "#3a5068");
    }
    p(x - 2, T, w + 4, 3, top), p(x - 2, T, w + 4, 1, tone(top, 0.35)), p(x - 2, T + 2, w + 4, 1, tone(top, -0.4)), p(x, T + 3, w, 1, tone(c, -0.6));
  });
  const table = (x: number, y: number, w: number, c: C = "#8a5a3a", h = 12) => at(y, () => { shadow(x, y, w, 0.55); p(x + (w >> 1) - 1, y - h + 2, 3, h - 3, tone(c, -0.4)), p(x + (w >> 1) - 5, y - 2, 11, 2, tone(c, -0.5)), p(x, y - h, w, 2, c), p(x, y - h, w, 1, tone(c, 0.35)), p(x + 1, y - h + 2, w - 2, 1, tone(c, -0.5)); });
  /** Sedia di fianco: chi siede guarda da dir. */
  const chair = (x: number, y: number, dir = 1, c: C = "#7a4a30", soft: C = c) => at(y - 1, () => {
    const X = (i: number, w: number) => x + (dir > 0 ? i : -i - w + 1);
    s.drop(x, y, 7, 2, 0.6);
    p(X(-5, 2), y - 17, 2, 17, c), p(X(-5, 1), y - 17, 1, 11, tone(c, 0.25)), p(X(-4, 2), y - 15, 2, 8, soft), p(X(-4, 9), y - 6, 9, 2, soft), p(X(-4, 9), y - 6, 9, 1, tone(soft, 0.25)), p(X(-4, 9), y - 4, 9, 1, tone(c, -0.4)), p(X(3, 1), y - 3, 1, 3, tone(c, -0.2));
  });
  /** Sedia da ufficio con le rotelle. */
  const swivel = (x: number, y: number, dir = 1, c: C = "#2c3448") => at(y - 1, () => {
    const X = (i: number, w: number) => x + (dir > 0 ? i : -i - w + 1);
    s.drop(x, y, 7, 2, 0.6);
    p(X(-6, 3), y - 18, 3, 10, c), p(X(-6, 1), y - 18, 1, 10, tone(c, 0.25)), p(X(-5, 3), y - 8, 3, 2, tone(c, -0.4)), p(X(-5, 10), y - 7, 10, 2, c), p(X(-5, 10), y - 7, 10, 1, tone(c, 0.25)), p(X(-1, 1), y - 5, 1, 3, "#8a90a0"), p(X(-5, 9), y - 2, 9, 1, "#5a6078"), [-5, -1, 3].forEach((i) => p(X(i, 1), y - 1, 1, 1, "#15121c"));
  });
  const stool = (x: number, y: number, c: C = "#b02c3c", h = 13) => at(y - 1, () => { s.drop(x, y, 6, 2, 0.6); p(x - 4, y - h, 9, 3, c), p(x - 4, y - h, 9, 1, tone(c, 0.35)), p(x - 4, y - h + 2, 9, 1, tone(c, -0.4)), p(x, y - h + 3, 1, h - 4, "#c8ccd8"), p(x + 1, y - h + 3, 1, h - 4, "#6a7088"), p(x - 3, y - 5, 7, 1, "#8a90a0"), p(x - 4, y - 1, 9, 1, "#5a6078"); });
  const sofa = (x: number, y: number, w: number, c: C) => at(y - 2, () => { shadow(x, y, w); box(x, y - 16, w, 13, tone(c, -0.12), 0.2), box(x - 2, y - 11, 5, 9, c, 0.25), box(x + w - 3, y - 11, 5, 9, c, 0.25); const n = Math.max(1, Math.round((w - 6) / 16)); for (let i = 0; i < n; i += 1) { const a = x + 3 + Math.round((i * (w - 6)) / n); const b = Math.round((w - 6) / n) - 1; box(a, y - 15, b, 7, c, 0.18), box(a, y - 8, b, 4, tone(c, 0.08), 0.22); } p(x, y - 3, w, 2, tone(c, -0.45)), p(x + 1, y - 1, 2, 1, "#3a2418"), p(x + w - 3, y - 1, 2, 1, "#3a2418"); });
  /** Fila di sedute da sala d'attesa. */
  const seats = (x: number, y: number, n: number, c: C) => at(y - 1, () => { shadow(x, y, n * 12); for (let i = 0; i < n; i += 1) box(x + i * 12, y - 16, 10, 8, c, 0.25), box(x + i * 12, y - 7, 10, 3, tone(c, 0.06), 0.25), p(x + i * 12 + 2, y - 13, 6, 1, tone(c, 0.18)); p(x - 1, y - 4, n * 12, 2, "#8a90a0"), p(x - 1, y - 3, n * 12, 1, "#4a5068"); for (let i = 0; i <= n; i += 2) p(x + i * 12 - 1, y - 3, 2, 3, "#5a6078"); });
  /** Scaffale: libri, faldoni, scatole, bottiglie, merce. */
  const bookcase = (x: number, y: number, w: number, h: number, o: { kind?: "books" | "binders" | "boxes" | "bottles" | "goods" | "papers"; c?: C; colors?: C[]; row?: number; metal?: boolean } = {}) => at(y, () => {
    const { kind = "books", c = "#5a3a28", colors = BOOKS, metal = false } = o;
    const row = o.row ?? (kind === "boxes" ? 13 : kind === "binders" ? 13 : 11);
    const q = rnd(x * 13 + w * 7 + 3);
    shadow(x, y, w);
    s.shade(x + w, y - h, 3, h, 0.72);
    p(x, y - h, w, h, tone(c, -0.62));
    for (let yy = y - h + 2; yy + row <= y + 1; yy += row) {
      const b = yy + row - 2; // la riga dell'asse
      let i = x + 2;
      while (i < x + w - 3) {
        const col = colors[Math.floor(q() * colors.length)]!;
        const z = q();
        if (kind === "books") {
          if (z < 0.07) { i += 2; continue; }
          if (z < 0.13 && i < x + w - 9) { for (let k = 0; k < 2 + (z > 0.1 ? 1 : 0); k += 1) p(i, b - 2 - k * 2, 7, 2, colors[Math.floor(q() * colors.length)]!), p(i, b - 2 - k * 2, 7, 1, tone(colors[k]!, 0.2)); i += 8; continue; }
          const bw = Math.min(x + w - 2 - i, 1 + Math.floor(q() * 3));
          const bh = row - 5 + Math.floor(q() * 3);
          p(i, b - bh, bw, bh, col), bw > 1 && (p(i, b - bh, 1, bh, tone(col, 0.18)), p(i + bw - 1, b - bh, 1, bh, tone(col, -0.3))), z > 0.6 && p(i, b - bh + 2, bw, 1, "#d8b860");
          i += bw;
        } else if (kind === "binders") {
          const bw = Math.min(5, x + w - 2 - i);
          if (z < 0.06 || bw < 4) { i += 4; continue; }
          p(i, b - row + 3, bw, row - 3, col), p(i, b - row + 3, 1, row - 3, tone(col, 0.2)), p(i + bw - 1, b - row + 3, 1, row - 3, tone(col, -0.35)), p(i + 1, b - row + 5, bw - 2, 3, "#e8e4d8"), p(i + 1, b - row + 6, bw - 2, 1, "#8a8678"), dot(i + (bw >> 1), b - 2, "#15121c"), (i += bw);
        } else if (kind === "boxes") {
          const bw = Math.min(x + w - 2 - i, 8 + Math.floor(q() * 7));
          if (bw < 6) break;
          const bh = row - 5 + Math.floor(q() * 3);
          const k = tone("#b8894e", (z - 0.5) * 0.24);
          box(i, b - bh, bw, bh, k, 0.2), p(i + (bw >> 1) - 1, b - bh, 2, 3, "#e0cc9c"), p(i + 2, b - 4, 4, 2, "#f0ece0"), (i += bw + (z > 0.8 ? 2 : 0));
        } else if (kind === "bottles") {
          const bh = 5 + Math.floor(q() * 3);
          p(i, b - bh, 3, bh, col), p(i, b - bh, 1, bh, tone(col, 0.45)), p(i + 2, b - bh, 1, bh, tone(col, -0.35)), p(i + 1, b - bh - 2, 1, 2, tone(col, 0.1)), p(i, b - 3, 3, 2, "#e8e0c8"), (i += 4);
        } else if (kind === "papers") {
          const bw = Math.min(x + w - 2 - i, 9);
          if (bw < 6) break;
          const n = 2 + Math.floor(q() * (row - 4));
          for (let k = 0; k < n; k += 1) p(i + (grain(i, k) < 0.3 ? 1 : 0), b - 1 - k, bw - 1, 1, k % 3 === 2 ? tone(col, -0.05) : k % 2 ? "#d8ccaa" : "#efe6cc"), grain(i, k, 4) < 0.2 && dot(i + bw - 1, b - 1 - k, "#c83a3a");
          i += bw + 1;
        } else {
          const bw = Math.min(x + w - 2 - i, 4 + Math.floor(q() * 5));
          if (bw < 3) break;
          const bh = 4 + Math.floor(q() * (row - 6));
          box(i, b - bh, bw, bh, col, 0.25), bw > 4 && bh > 5 && (p(i + 1, b - bh + 2, bw - 2, 2, tone(col, 0.55)), dot(i + 2, b - 2, "#ffffff")), (i += bw + (z > 0.7 ? 1 : 0));
        }
      }
      p(x + 1, yy, w - 2, 1, tone(c, -0.72)), p(x, b, w, 2, c), p(x, b, w, 1, tone(c, 0.28)), p(x, b + 1, w, 1, tone(c, -0.3));
    }
    if (metal) for (const X of [x, x + w - 2]) p(X, y - h - 1, 2, h + 1, c), p(X, y - h - 1, 1, h + 1, tone(c, 0.3)), Array.from({ length: Math.floor(h / 4) }, (_, k) => dot(X + 1, y - h + 2 + k * 4, tone(c, -0.55)));
    else p(x, y - h, 2, h, c), p(x, y - h, 1, h, tone(c, 0.25)), p(x + w - 2, y - h, 2, h, tone(c, -0.2)), p(x - 1, y - h - 2, w + 2, 3, tone(c, 0.1)), p(x - 1, y - h - 2, w + 2, 1, tone(c, 0.36)), p(x, y - 2, w, 2, tone(c, -0.3));
  });
  /** Schedario di metallo, a cassetti. */
  const cabinet = (x: number, y: number, o: { w?: number; h?: number; c?: C; rows?: number; open?: number } = {}) => at(y, () => {
    const { w = 16, h = 40, c = "#7a8478", rows = Math.round(h / 10), open = -1 } = o;
    shadow(x, y, w), s.shade(x + w, y - h, 2, h, 0.75), box(x, y - h, w, h, c, 0.25);
    const dh = Math.floor((h - 2) / rows);
    for (let i = 0; i < rows; i += 1) { const Y = y - h + 1 + i * dh; const d = i === open ? 3 : 0; if (d) p(x, Y + dh, w, 3, "#15121c"), p(x + 1, Y - 2, w - 2, 3, "#efe6cc"), p(x + 3, Y - 3, 3, 1, "#e0b850"); box(x + 1 - (d ? 1 : 0), Y + (d ? 1 : 0), w - 2 + (d ? 2 : 0), dh - 1 + (d ? 1 : 0), tone(c, d ? 0.12 : 0), 0.2), p(x + (w >> 1) - 3, Y + 2 + d / 3, 6, 2, "#f0ece0"), p(x + (w >> 1) - 2, Y + 5 + d / 3, 4, 1, "#d8dce8"), p(x + (w >> 1) - 2, Y + 6 + d / 3, 4, 1, tone(c, -0.55)); }
  });
  /** Un armadio di macchine, con le spie che lampeggiano ognuna per conto suo. */
  const rack = (x: number, y: number, h = 58, o: { w?: number; c?: C; seed?: number } = {}) => at(y, () => {
    const { w = 20, c = "#1c2234", seed = Math.abs(x) } = o;
    shadow(x, y, w), box(x, y - h, w, h, c, 0.24), p(x + 1, y - h + 1, w - 2, h - 4, "#0a0d16");
    const n = Math.floor((h - 7) / 5);
    for (let i = 0; i < n; i += 1) {
      const Y = y - h + 2 + i * 5;
      const z = grain(seed, i, 6);
      box(x + 2, Y, w - 4, 4, z < 0.2 ? "#2a3350" : z < 0.6 ? "#20283e" : "#262c40", 0.18);
      if (z < 0.22) for (let k = 0; k < (w - 8) / 2; k += 1) p(x + 4 + k * 2, Y + 1, 1, 2, "#0a0d16");
      else if (z > 0.86) p(x + 4, Y + 1, w - 8, 1, "#0a0d16"), p(x + 4, Y + 2, w - 8, 1, "#4a5474");
      else p(x + w - 7, Y + 2, 3, 1, "#5a6484");
    }
    live.push((t) => { for (let i = 0; i < n; i += 1) { const z = grain(seed, i, 6); if (z >= 0.22 && z <= 0.86) for (let k = 0; k < 4; k += 1) { const on = blink(t, seed + i * 3 + k, 130 + ((seed + i) % 5) * 80); (lit || on) && g(x + 4 + k * 2, y - h + 4 + i * 5, 1, 1, on ? LEDS[(seed + i + (k > 2 ? 1 : 0)) % 3]! : "#1a3a30"); } } });
    s.lamp(x + w / 2, y - h / 2, 26, "#4aa0ff", lit ? 0.12 : 0.3, 1.3);
  });
  const locker = (x: number, y: number, n: number, c: C = "#5a7488", h = 44) => at(y, () => { shadow(x, y, n * 11); for (let i = 0; i < n; i += 1) box(x + i * 11, y - h, 11, h, tone(c, (grain(i, x) - 0.5) * 0.12), 0.25), [4, 6, 8].forEach((k) => p(x + i * 11 + 3, y - h + k, 5, 1, tone(c, -0.5))), p(x + i * 11 + 8, y - (h >> 1), 1, 3, "#d8dce8"), p(x + i * 11 + 3, y - h + 11, 4, 2, "#f0ece0"); });
  const plant = (x: number, y: number, kind: 0 | 1 | 2 = 0, k = 1) => at(y, () => {
    s.drop(x, y, 8, 3, 0.55);
    const pot = ["#b0583a", "#d8d4c8", "#3a4a6a"][kind]!;
    for (let j = 0; j < 9; j += 1) p(x - 5 + (j >> 2), y - 9 + j, 11 - (j >> 2) * 2, 1, tone(pot, j < 2 ? 0.12 : -0.04)), dot(x - 5 + (j >> 2), y - 9 + j, tone(pot, 0.3)), p(x + 4 - (j >> 2), y - 9 + j, 2, 1, tone(pot, -0.3));
    p(x - 5, y - 7, 11, 1, tone(pot, -0.35)), p(x - 4, y - 10, 9, 1, "#3a241c");
    const G = ["#2c7a48", "#3f9a58", "#1f5a3a", "#6ac070"];
    if (kind === 1) for (let i = 0; i < 9; i += 1) { const a = -2.75 + i * 0.29; const L = (17 + (i % 3) * 5) * k; for (let r = 0; r < L; r += 1) { const u = r / L; dot(x + Math.cos(a) * r * 0.85, y - 10 + Math.sin(a) * r * (1.25 - u * 0.55) + u * u * 7, G[i % 3]!), dot(x + Math.cos(a) * r * 0.85, y - 9 + Math.sin(a) * r * (1.25 - u * 0.55) + u * u * 7, tone(G[i % 3]!, -0.25)); r > 4 && r % 2 === 0 && p(x + Math.cos(a) * r * 0.85 - 1, y - 10 + Math.sin(a) * r * (1.25 - u * 0.55) + u * u * 7 - 1, 3, 3, G[(i + (r >> 2)) % 3]!); } }
    else if (kind === 2) { p(x, y - 30 * k, 2, 20 * k, "#5a3e2a"); for (let i = 0; i < 26 * k; i += 1) { const a = grain(i, x, 1) * 6.28; const r = grain(i, x, 2) * 9; const X = x + Math.cos(a) * r; const Y = y - 32 * k + Math.sin(a) * r * 0.9; p(X - 1, Y, 4, 2, G[i % 3]!), p(X, Y - 1, 2, 1, G[3]!); } }
    else for (const [a, b, h] of [[0, 0, 17], [-3, 1, 12], [3, 1, 13], [-5, 3, 8], [6, 3, 8]] as const) { const T = y - 10 - h * k + b; p(x + a, T, 1, h * k - b, G[2]!); for (let j = 0; j < h * k - 3; j += 3) p(x + a - 2 + (j % 2), T + j, 3, 2, G[(j + 9 + a) % 2]!), p(x + a + 1, T + j + 1, 2, 2, G[1]!), dot(x + a - 1, T + j, G[3]!); }
  });
  const bin = (x: number, y: number, c: C = "#5a6078") => at(y, () => { s.drop(x + 4, y, 6, 2, 0.6); cyl(x, y - 10, 8, 10, c), p(x, y - 10, 8, 1, tone(c, 0.35)), p(x + 1, y - 12, 3, 2, "#f0ece0"), p(x + 4, y - 11, 3, 1, "#d8d0b8"); for (let j = 3; j < 9; j += 2) p(x, y - 10 + j, 8, 1, tone(c, -0.25)); });
  const crate = (x: number, y: number, w: number, h: number, c: C = "#b8894e", mark = 0) => at(y, () => { shadow(x, y, w, 0.6), box(x, y - h, w, h, c, 0.22), p(x + (w >> 1) - 1, y - h, 3, Math.min(4, h), "#e0cc9c"), p(x, y - h + 1, w, 1, tone(c, 0.12)), h > 8 && (p(x + 2, y - 5, 5, 3, "#f0ece0"), p(x + 3, y - 4, 3, 1, "#6a6458")), mark && (p(x + w - 6, y - 6, 1, 3, "#8a3a2a"), p(x + w - 4, y - 6, 1, 3, "#8a3a2a"), p(x + w - 7, y - 6, 1, 1, "#8a3a2a"), p(x + w - 3, y - 6, 1, 1, "#8a3a2a")); });
  const door = (x: number, y: number, c: C, o: { w?: number; h?: number; glass?: boolean; num?: string; frame?: C } = {}) => at(y, () => {
    const { w = 22, h = 42, glass = false, frame: fr = tone(c, -0.2) } = o;
    p(x - 3, y - h - 3, w + 6, h + 3, fr), p(x - 3, y - h - 3, w + 6, 1, tone(fr, 0.35)), p(x - 3, y - h - 3, 1, h + 3, tone(fr, 0.2)), p(x - 1, y - h - 1, w + 2, h + 1, "#0c0a12"), box(x, y - h, w, h, c, 0.2);
    if (glass) p(x + 4, y - h + 5, w - 8, 15, "#14202c"), s.fade(x + 5, y - h + 6, w - 10, 13, "#8ab0c0", "#4a6a7c", 3), p(x + 6, y - h + 7, 1, 8, "#d0e4ec");
    else for (const [a, b] of [[4, 15], [22, h - 28]] as const) p(x + 4, y - h + a, w - 8, b, tone(c, -0.12)), p(x + 4, y - h + a, w - 8, 1, tone(c, -0.45)), p(x + 4, y - h + a, 1, b, tone(c, -0.4)), p(x + 4, y - h + a + b - 1, w - 8, 1, tone(c, 0.25));
    p(x + w - 5, y - 21, 2, 3, "#f0d070"), p(x + w - 5, y - 20, 1, 1, "#ffffff");
    if (o.num) p(x + (w >> 1) - 6, y - h + 8, 13, 7, "#d8b860"), text(x + (w >> 1) - wordW(o.num) / 2, y - h + 9, o.num, "#2a1c14");
  });
  const lampFloor = (x: number, y: number, c: C = "#ffd8a0") => at(y, () => { s.drop(x, y, 6, 2, 0.6); p(x - 4, y - 1, 9, 1, "#8a6a34"), p(x, y - 32, 1, 31, "#c0a060"); for (let j = 0; j < 9; j += 1) g(x - 4 - (j >> 1), y - 40 + j, 9 + (j >> 1) * 2, 1, lit ? mix("#fff2cc", c, j / 9) : "#5a5668", lit ? 230 : 0); lamp(x, y - 34, 40, c, 0.85), lamp(x, y - 8, 20, c, 0.3, 0.6); });
  // ---------------------------------------------------------------- roba da tavolo: yb è il piano
  const bankers = (x: number, yb: number, c: C = "#1f8a52") => { p(x - 2, yb - 1, 6, 1, "#c0a060"), p(x, yb - 8, 1, 7, "#d8b860"), p(x - 4, yb - 11, 10, 3, c), p(x - 4, yb - 11, 10, 1, tone(c, 0.4)), p(x - 3, yb - 12, 8, 1, tone(c, 0.15)), g(x - 3, yb - 8, 8, 1, lit ? "#fff4c8" : "#4a5068", lit ? 255 : 0); if (lit) s.lamp(x + 1, yb - 2, 24, "#ffe0a0", 0.95, 0.6), s.lamp(x + 1, yb - 10, 14, "#60e0a0", 0.35); };
  const phone = (x: number, yb: number, c: C = "#c83a3a") => (p(x, yb - 3, 8, 3, c), p(x + 1, yb - 4, 6, 1, tone(c, -0.1)), p(x - 1, yb - 6, 10, 2, tone(c, 0.12)), p(x - 1, yb - 6, 2, 3, c), p(x + 7, yb - 6, 2, 3, c), p(x + 3, yb - 3, 2, 2, "#f0ece0"));
  const mug = (x: number, yb: number, c: C = "#f0ece0", steam = false) => { p(x, yb - 4, 4, 4, c), p(x, yb - 4, 1, 4, tone(c, 0.2)), p(x + 3, yb - 4, 1, 4, tone(c, -0.25)), p(x, yb - 4, 4, 1, "#4a2c1c"), p(x + 4, yb - 3, 1, 2, c); if (steam && lit) smoke(x + 1, yb - 5, "#d8dcec", 12, 0.3); };
  const papers = (x: number, yb: number, n = 3, w = 9) => { for (let i = 0; i < n; i += 1) p(x + (grain(x, i) * 2.6 | 0), yb - 1 - i, w, 1, i % 2 ? "#cfc8b4" : "#f0ece0"); };
  const folders = (x: number, yb: number, n: number, seed = 1) => { for (let i = 0; i < n; i += 1) { const d = Math.round(Math.sin(i * 0.7 + seed) * 1.4); const c = ["#d8b878", "#c8a05c", "#e4d0a0", "#b8605a", "#7a94b0"][Math.floor(grain(i, seed) * 5)]!; p(x + d, yb - 2 - i * 2, 13, 2, c), p(x + d, yb - 2 - i * 2, 13, 1, tone(c, 0.22)), p(x + d + 12, yb - 2 - i * 2, 1, 2, "#f4efe0"), grain(i, seed, 3) < 0.4 && p(x + d + 3, yb - 3 - i * 2, 4, 1, c); } };
  const keys = (x: number, yb: number, w = 12) => (p(x, yb - 2, w, 2, "#d0ccc0"), p(x, yb - 2, w, 1, "#eceade"), Array.from({ length: Math.floor(w / 2) }, (_, i) => dot(x + i * 2, yb - 1, "#8a8678")));
  /** Fumo e vapore, che sale e si perde. */
  const smoke = (x: number, y: number, c: C, h = 20, k = 0.35, front = false) => (front ? over : live).push((t) => { for (let i = 0; i < 5; i += 1) { const z = ((t / 70 + i * (h / 5) + x * 3) % h) / h; veil(x + Math.round(Math.sin(z * 5 + i + x) * (1 + z * 3)), y - z * h, 1 + Math.round(z * 3), 2, c, k * (1 - z)); } });
  const dust = (x: number, y: number, w: number, h: number, n = 12) => lit && over.push((t) => { for (let i = 0; i < n; i += 1) { const X = x + ((((i * 47.3 + t / (260 + i * 31)) % w) + w) % w); const Y = y + ((i * 23.7 + Math.sin(t / 2100 + i) * 4 + t / 900) % h); s.beam(X, Y, "#ffe8b8", 0.32 + 0.2 * Math.sin(t / 700 + i)); } });

  // ---------------------------------------------------------------- persone
  const spot = (x: number, y: number, pose: Pose, dir = 1, kit: Kit = {}, up = 0) => void (wing ? wings : spots).push({ x, y, pose, dir, kit, up });

  /** Angoli più bui, riflessi sul pavimento lucido: poi la parte ferma è finita. */
  const finish = () => {
    spots.push(...wings);
    s.shade(0, 0, W, 9, 0.72, 9), s.shade(0, F - 5, W, 5, 0.86), s.shade(0, F, W, 5, 0.66, 0), s.shade(0, F + 5, W, 4, 0.86);
    s.develop(5);
    if (!shine) return;
    const q: { k: number; a: Uint32Array } = shine;
    const mask = new Float32Array(W * H);
    for (let y = F; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = y * W + x; if (s.a[i] === q.a[i] && s.z[i] === 0) mask[i] = q.k * (1 - ((y - F) / (H - F)) * 0.55) * (0.8 + 0.2 * smooth(x, y, 9, 2)); }
    s.out.set(s.base), s.mirror(F, H, mask, () => 0, 1.25), s.base.set(s.out);
  };
  return { s, W, H, m, F, lit, hour, night, sky, live, over, spots, at, sides, text, wordW, lamp, amb, hang, sconce, cornice, skirt, wains, paper, plaster, bricks, tiles, plates, concrete, floor, rug, win, outside, sunOn, scr, crt, panel, neon, digits, clock, frame, poster, cork, board, pipe, cctv, vent, exit, shadow, desk, counter, table, chair, swivel, stool, sofa, seats, bookcase, cabinet, rack, locker, plant, bin, crate, door, lampFloor, bankers, phone, mug, papers, folders, keys, smoke, dust, spot, finish, p, g, dot, line, disc, ring, veil, box, cyl, tube, ball };
}
export type RoomKit = ReturnType<typeof makeKit>;
