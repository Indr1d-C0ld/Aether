// Il registro, disegnato: la sala con dieci posti alla parete e quattordici strumenti che si muovono con i numeri veri, il nastro delle
// scatole nere con la rotta sul mondo e il monitor che risale, il diapason per tarare, il foglio del bollettino.
import { FINISHES, SLOTS_WALL, type FinishId, type GaugeId, type OpFull, type PieceView } from "../../shared/ledger.ts";
import { t as tr } from "./i18n.ts";
import { weather } from "./court-art.ts";
import { landMask } from "./land-mask.ts";
import { town } from "./onair-art.ts";
import { grain, mix, Pix, skyAt, tone, type C } from "./pix.ts";
import { wordW, write } from "./towns-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const made = new Map<string, Pix>();
const keep = (key: string, f: () => Pix) => { let s = made.get(key); if (!s) { if (made.size > 7) made.clear(); made.set(key, (s = f())); } return s; };
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));

// ------------------------------------------------------------------ cifre grandi, 5 × 7
const D7: Record<string, string[]> = {
  "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."], "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"], "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["#..#.", "#..#.", "#..#.", "#####", "...#.", "...#.", "...#."], "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."], "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."], "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."], "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."], " ": [],
};
const digit = (s: Pix, x: number, y: number, d: string, c: C, y0 = -99, y1 = 999) => (D7[d] ?? []).forEach((r, j) => { if (y + j >= y0 && y + j < y1) [...r].forEach((q, i) => q === "#" && s.dot(x + i, y + j, c)); });
/** Il numero in poche cifre: oltre il limite si contano le migliaia, e si accende la spia. */
function figures(n: number, places: number): { d: string; k: boolean } {
  const k = n >= 10 ** places, v = Math.round(k ? n / 1000 : n);
  return { d: String(Math.min(10 ** places - 1, Math.max(0, v))).padStart(places, " "), k };
}
/** Il nome sulla targhetta: nella lingua di chi gioca, senza accenti, quanto ci sta. */
export function plateOf(label: string, w: number) {
  let q = tr(label).split(/[:,]/)[0]!.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9 .'/%-]/g, "");
  while (wordW(q) > w && q.includes(" ")) q = q.slice(0, q.lastIndexOf(" "));
  q = q.replace(/( (DI|DA|DEL|DELLA|IN|CON|WITH|OF|THE|A|AN|UN|PER|FOR|THAT|NELLA|AT|TO|UNDER))+$/, "");
  while (wordW(q) > w) q = q.slice(0, -1);
  return q.trim();
}

// ------------------------------------------------------------------ le casse
export const GAUGE_PX = 84;
const COL = (f: FinishId): C => FINISHES[f].color;
/** Una cassa con la sua finitura: legno, metallo spazzolato, ottone, smalto. */
function shell(s: Pix, x: number, y: number, w: number, h: number, f: FinishId) {
  const c = COL(f);
  s.p(x + 1, y, w - 2, h, c), s.p(x, y + 1, w, h - 2, c);
  for (let j = 1; j < h - 1; j += 1) for (let i = 1; i < w - 1; i += 1) {
    const X = x + i, Y = y + j;
    let k = 0.1 - (j / h) * 0.26;
    if (f === "noce") k += (Math.sin((Y + Math.sin(X / 9) * 2.4) * 0.9) > 0.72 ? -0.16 : 0) + (grain(X >> 3, Y, 4) - 0.5) * 0.14;
    else if (f === "acciaio") k += (grain(X >> 4, Y, 2) - 0.5) * 0.2;
    else if (f === "ottone") k += Math.sin((i / w) * 7 + 0.6) * 0.13 + (grain(X >> 3, Y, 6) - 0.5) * 0.08;
    else k += (grain(X, Y, 3) > 0.93 ? 0.05 : 0) + (i < w * 0.2 ? 0.03 : 0);
    s.dot(X, Y, tone(c, k));
  }
  s.p(x + 1, y, w - 2, 1, tone(c, 0.42)), s.p(x, y + 1, 1, h - 2, tone(c, 0.22)), s.p(x + w - 1, y + 1, 1, h - 2, tone(c, -0.4)), s.p(x + 1, y + h - 1, w - 2, 1, tone(c, -0.5));
}
const screw = (s: Pix, x: number, y: number, k = 0) => (s.disc(x, y, 1.2, 1.2, "#a8b0bc"), s.dot(x - 1, y - 1, "#f0f4fa"), s.dot(x + (k % 2 ? 1 : 0), y, "#4a5060"), s.dot(x + 1, y + 1, "#4a5060"));
const screws = (s: Pix, x: number, y: number, w: number, h: number) => [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]].forEach(([i, j], k) => screw(s, x + i!, y + j!, k));
/** La targhetta col nome della misura. */
function plate(s: Pix, x: number, y: number, w: number, label: string) {
  const q = plateOf(label, w - 6), n = wordW(q) + 6, X = Math.round(x + (w - n) / 2);
  s.p(X, y, n, 9, "#d8d2b8"), s.p(X, y, n, 1, "#f8f4e0"), s.p(X, y + 8, n, 1, "#8a8268"), s.p(X + n - 1, y, 1, 9, "#a8a084"), write(s, X + 3, y + 2, q, "#2a2620");
}
const well = (s: Pix, x: number, y: number, w: number, h: number, c: C) => (s.p(x - 1, y - 1, w + 2, h + 2, "#0c0a12"), s.p(x, y, w, h, c), s.p(x - 1, y + h + 1, w + 2, 1, "#6a7080"));
/** Il vetro: un riflesso di traverso. */
const glass = (s: Pix, x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j += 1) { const i = Math.round(w * 0.62 - j * 0.7); if (i >= 0 && i < w - 3) s.veil(x + i, y + j, 4, 1, "#ffffff", 0.09); if (i - 7 >= 0 && i - 7 < w) s.veil(x + i - 7, y + j, 2, 1, "#ffffff", 0.06); } };

// ------------------------------------------------------------------ gli strumenti: la parte ferma e quella che si muove
type Gz = { still: (s: Pix, x: number, y: number, p: PieceView) => void; move: (s: Pix, x: number, y: number, p: PieceView, v: number, t: number) => void };
const frac = (p: PieceView, v: number) => clamp(v / Math.max(1, p.max));
const dial = (s: Pix, cx: number, cy: number, r: number, a: number) => [Math.round(cx + Math.sin(a) * r), Math.round(cy - Math.cos(a) * r)] as const;
const Z: Record<GaugeId, Gz> = {
  ago: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 8, 80, 64, p.finish), screws(s, x + 2, y + 8, 80, 64), well(s, x + 9, y + 14, 66, 42, "#efe4c2");
      s.fade(x + 9, y + 14, 66, 42, "#f8f0d4", "#dccb9c", 4);
      for (let i = 0; i <= 30; i += 1) { const a = -0.98 + (i / 30) * 1.96, big = i % 5 === 0; for (let r = big ? 32 : 34; r < 38; r += 1) s.dot(...dial(s, x + 42, y + 60, r, a), i > 23 ? "#c02838" : "#3a342a"); }
      for (let i = 0; i < 60; i += 1) { const a = -0.98 + (i / 59) * 1.96; s.dot(...dial(s, x + 42, y + 60, 31, a), i > 46 ? "#d8484a" : "#8a8064"); }
      write(s, x + 42 - Math.round(wordW(short(p.max)) / 2), y + 36, short(p.max), "#5a5038");
      plate(s, x + 9, y + 60, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const a = -0.98 + 1.96 * clamp(frac(p, v) + Math.sin(t / 170) * 0.004 + Math.sin(t / 61) * 0.003, 0, 1.02);
      const [ex, ey] = dial(s, x + 42, y + 60, 34, a), [ox, oy] = dial(s, x + 42, y + 60, 9, a);
      s.line(ox + 1, Math.min(oy + 2, y + 55), ex + 1, ey + 2, "#b8a67c"), s.line(ox, Math.min(oy, y + 55), ex, ey, "#b01828");
      s.disc(x + 42, y + 55, 5, 3, "#2a2a34"), s.p(x + 40, y + 53, 3, 1, "#7a7a8a"), glass(s, x + 9, y + 14, 66, 42);
    },
  },
  lampadine: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 12, 80, 60, p.finish), screws(s, x + 2, y + 12, 80, 60);
      for (let i = 0; i < 14; i += 1) { const X = x + 12 + (i % 7) * 10, Y = y + 23 + Math.floor(i / 7) * 18; s.disc(X, Y, 4, 4, "#14121c"), s.ring(X, Y, 4.2, 4.2, tone(COL(p.finish), -0.35)), s.disc(X, Y, 2.6, 2.6, "#4a3a2a"), s.dot(X, Y + 1, "#8a6a4a"); s.p(X - 1, Y + 6, 3, 1, tone(COL(p.finish), 0.3)); }
      plate(s, x + 9, y + 60, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const top = Math.max(1, ...p.days);
      p.days.slice(-14).forEach((n, i) => {
        const X = x + 12 + (i % 7) * 10, Y = y + 23 + Math.floor(i / 7) * 18, k = n / top;
        if (k <= 0) return;
        const on = clamp(0.35 + k * 0.65 + (i === 13 ? Math.sin(t / 300) * 0.1 : 0));
        s.self = 255, s.disc(X, Y, 2.6, 2.6, mix("#7a3a10", "#ffd878", on)), s.dot(X - 1, Y - 1, "#fff6d8"), s.self = 0;
        for (let q = 0; q < 26; q += 1) { const a = q / 4.14; s.beam(X + Math.cos(a) * 5, Y + Math.sin(a) * 5, "#ffb84a", on * 0.42), s.beam(X + Math.cos(a) * 7, Y + Math.sin(a) * 7, "#ffa02a", on * 0.18); }
      });
    },
  },
  segmenti: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 18, 80, 48, p.finish), screws(s, x + 2, y + 18, 80, 48), well(s, x + 8, y + 25, 68, 22, "#1a060a");
      for (let i = 0; i < 5; i += 1) seven(s, x + 13 + i * 12, y + 28, "8", "#34101a");
      plate(s, x + 9, y + 52, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const { d, k } = figures(v, 5);
      s.self = 255;
      [...d].forEach((c, i) => seven(s, x + 13 + i * 12, y + 28, c, "#ff4a5a"));
      if (k) s.p(x + 72, y + 43, 2, 2, "#ff4a5a");
      s.self = 0;
      for (let i = 0; i < 66; i += 3) s.beam(x + 9 + i, y + 26 + (i % 2) * 19, "#ff3a4a", 0.22);
      s.g(x + 74, y + 21, 3, 2, Math.floor(t / 800) % 2 ? "#ff5a5a" : "#5a1a22"), glass(s, x + 8, y + 25, 68, 22);
    },
  },
  termometro: {
    still(s, x, y, p) {
      shell(s, x + 22, y + 2, 40, 78, p.finish), s.disc(x + 42, y + 6, 2, 2, "#0c0a12"), s.p(x + 28, y + 9, 28, 58, "#f0ead0"), s.p(x + 28, y + 9, 28, 1, "#fffbe8"), s.p(x + 55, y + 9, 1, 58, "#b0a888");
      for (let i = 0; i <= 20; i += 1) s.p(x + (i % 5 ? 47 : 45), y + 13 + Math.round((i * 42) / 20), i % 5 ? 3 : 6, 1, i < 5 ? "#c02838" : "#4a4436");
      s.p(x + 37, y + 11, 6, 46, "#8a9ab0"), s.p(x + 38, y + 11, 4, 46, "#dfeaf2"), s.p(x + 38, y + 11, 1, 46, "#ffffff"), s.ball(x + 40, y + 60, 5, "#d82a3a");
      write(s, x + 30, y + 13, short(p.max).slice(0, 2), "#6a6250"), plate(s, x + 9, y + 69, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const h = Math.round(42 * clamp(frac(p, v) + Math.sin(t / 900) * 0.006));
      s.p(x + 39, y + 55 - h, 2, h + 2, "#e02a3a"), s.p(x + 39, y + 55 - h, 1, h + 2, "#ff6a6a"), s.p(x + 39, y + 54 - h, 2, 1, "#8a1420"), s.dot(x + 38, y + 58, "#ffc0b8");
    },
  },
  contagiri: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 20, 80, 44, p.finish), screws(s, x + 2, y + 20, 80, 44), well(s, x + 7, y + 28, 70, 17, "#14121a");
      s.cyl(x + 80, y + 30, 3, 14, "#a8b0bc"), s.ball(x + 82, y + 28, 2, "#c02838"), plate(s, x + 9, y + 50, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      // l'ultima cifra non sta mai ferma: respira fra un numero e il prossimo
      const { d, k } = figures(v, 6), roll = Math.max(0, Math.sin(t / 700)) ** 6 * 5;
      [...d.replace(/ /g, "0")].forEach((c, i) => {
        const X = x + 8 + i * 11.6, last = i === 5, red = last;
        for (let j = 0; j < 17; j += 1) { const q = 1 - Math.abs(j - 8) / 11; s.p(X, y + 28 + j, 10, 1, tone(red ? "#b02432" : "#e8e4d4", (q - 1) * 0.85)); }
        const off = last ? Math.round(roll) : 0, ink: C = red ? "#fff0e0" : "#1a1820";
        digit(s, X + 3, y + 33 - off, c, ink, y + 28, y + 45), digit(s, X + 3, y + 44 - off, String((+c + 1) % 10), ink, y + 28, y + 45), digit(s, X + 3, y + 22 - off, String((+c + 9) % 10), ink, y + 28, y + 45);
        s.p(X + 10, y + 28, 1, 17, "#0a0810");
      });
      if (k) s.g(x + 73, y + 22, 3, 3, "#ffb42a");
      glass(s, x + 7, y + 28, 70, 17);
    },
  },
  colonna: {
    still(s, x, y, p) {
      shell(s, x + 14, y + 2, 56, 78, p.finish), screws(s, x + 14, y + 2, 56, 78), well(s, x + 22, y + 9, 40, 56, "#0e1014");
      for (let c = 0; c < 4; c += 1) for (let i = 0; i < 14; i += 1) s.p(x + 24 + c * 9, y + 61 - i * 4, 8, 3, i > 11 ? "#3a1218" : i > 8 ? "#38280c" : "#0c2c1c");
      plate(s, x + 9, y + 68, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const f = frac(p, v);
      for (let c = 0; c < 4; c += 1) {
        const k = clamp(f * (c === 1 || c === 2 ? 1 : 0.86) + Math.sin(t / (90 + c * 37) + c * 2) * 0.05 * Math.min(1, f * 5)), n = Math.round(k * 14), top = Math.min(13, Math.round(clamp(f + 0.09 + Math.sin(t / 1300 + c) * 0.04) * 14));
        for (let i = 0; i < 14; i += 1) if (i < n || (i === top && f > 0.02)) s.g(x + 24 + c * 9, y + 61 - i * 4, 8, 3, i > 11 ? "#ff4a4a" : i > 8 ? "#ffc03a" : "#3aff8a"), s.g(x + 24 + c * 9, y + 61 - i * 4, 8, 1, i > 11 ? "#ffa098" : i > 8 ? "#ffe8a0" : "#b8ffd0");
      }
    },
  },
  nastro: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 6, 80, 68, p.finish), screws(s, x + 2, y + 6, 80, 68), well(s, x + 8, y + 12, 68, 46, "#f4f0e0");
      s.tube(x + 8, y + 11, 68, 4, "#6a7080"), s.tube(x + 8, y + 55, 68, 4, "#6a7080"), plate(s, x + 9, y + 62, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const slip = Math.floor(t / 500) % 6;
      for (let i = 0; i < 68; i += 1) { if ((i + slip) % 6 === 0) s.p(x + 8 + i, y + 16, 1, 38, "#cfe0d4"); if ((i + slip) % 6 === 2) s.p(x + 8 + i, y + 16, 2, 1, "#3a3a4a"), s.p(x + 8 + i, y + 53, 2, 1, "#3a3a4a"); }
      for (let j = 20; j < 52; j += 6) s.p(x + 8, y + j, 68, 1, "#cfe0d4");
      const top = Math.max(1, ...p.days), Y = (n: number) => y + 50 - Math.round((n / top) * 30), l = p.days.slice(-14);
      let py = Y(l[0] ?? 0);
      l.forEach((n, i) => { const X = x + 9 + Math.round((i * 58) / 13); if (i) s.line(X - 4.5, py, X, Y(n), "#c0203a"); py = Y(n); });
      const wob = Math.round(Math.sin(t / 140) * 0.7);
      s.line(x + 68, py + wob, x + 76, y + 34, "#3a3a46"), s.p(x + 66, py + wob - 1, 3, 3, "#22222c"), s.dot(x + 66, py + wob, "#ff5a6a"), s.ball(x + 77, y + 34, 2, "#a8b0bc"), glass(s, x + 8, y + 15, 68, 40);
    },
  },
  palette: {
    still(s, x, y, p) {
      shell(s, x + 1, y + 14, 82, 54, p.finish), screws(s, x + 1, y + 14, 82, 54);
      for (let i = 0; i < 5; i += 1) s.p(x + 6 + i * 15, y + 21, 13, 26, "#0c0c12");
      plate(s, x + 9, y + 54, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const { d, k } = figures(v, 5), turn = t % 9000;
      [...d].forEach((c, i) => {
        const X = x + 7 + i * 15, spin = turn < 500 + i * 160 && turn > i * 90, q = spin ? String(Math.floor(t / 70 + i * 3) % 10) : c, half = spin && Math.floor(t / 70) % 2;
        s.p(X, y + 22, 11, 24, "#26262e"), s.p(X, y + 22, 11, 1, "#4a4a58"), s.p(X, y + 45, 11, 1, "#14141a");
        s.p(X, y + 34, 11, 1, "#0a0a10"), big(s, X + 1, y + 27, q, "#fff4c8"), s.veil(X, y + 34, 11, 1, "#0a0a10", 0.45), s.p(X - 1, y + 32, 1, 3, "#8a8a98"), s.p(X + 11, y + 32, 1, 3, "#8a8a98");
        if (half) s.p(X, y + 28, 11, 5, "#4a4a5a"), s.p(X, y + 28, 11, 1, "#7a7a8a");
      });
      if (k) s.g(x + 78, y + 17, 2, 2, "#ffb42a");
    },
  },
  tamburo: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 60, 80, 20, p.finish), s.p(x + 5, y + 8, 74, 52, "#223040"), s.p(x + 5, y + 8, 74, 1, "#c8d8e8"), s.p(x + 4, y + 6, 76, 2, "#c09040"), s.p(x + 4, y + 8, 1, 52, "#e0b868"), s.p(x + 79, y + 8, 1, 52, "#8a6428");
      s.disc(x + 34, y + 57, 26, 3, "#8a6428"), s.cyl(x + 9, y + 14, 50, 42, "#ece2c4", 0.28), s.p(x + 9, y + 13, 50, 1, "#c09040"), s.p(x + 9, y + 56, 50, 1, "#7a5a22"), s.cyl(x + 33, y + 9, 3, 5, "#c09040"), s.cyl(x + 69, y + 20, 3, 38, "#c09040");
      for (let i = 0; i < 4; i += 1) s.tube(x + 65, y + 40 + i * 4, 11, 3, "#d8b060");
      plate(s, x + 9, y + 66, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const top = Math.max(1, ...p.days), l = p.days.slice(-14), turn = (t / 24000) % 1;
      for (let j = 20; j < 56; j += 7) s.veil(x + 9, y + j, 50, 1, "#7a8a9a", 0.35);
      let py: number | null = null;
      for (let i = 0; i < 50; i += 1) {
        // il foglio è arrotolato: ai bordi le ore si stringono
        const a = Math.asin(clamp((i - 24.5) / 25, -1, 1)) / Math.PI + 0.5, q = (a * 0.5 + turn) % 1, u = q * 14, i0 = Math.floor(u) % 14, n = l[i0]! * (1 - (u % 1)) + l[(i0 + 1) % 14]! * (u % 1);
        if (Math.floor(q * 28) !== Math.floor(((a * 0.5 + 0.012 + turn) % 1) * 28)) s.veil(x + 9 + i, y + 15, 1, 40, "#7a8a9a", 0.35);
        const Y = y + 52 - Math.round((n / top) * 32), c: C = i < 5 || i > 44 ? "#5a3a8a" : "#7a2ac8";
        s.p(x + 9 + i, Math.min(Y, py ?? Y), 1, Math.abs((py ?? Y) - Y) + 1, c), (py = Y);
      }
      s.line(x + 58, py ?? y + 40, x + 70, y + 36, "#2a2430"), s.p(x + 57, (py ?? 0) - 1, 2, 2, "#5a1a9a");
      for (let j = 0; j < 50; j += 1) { const i = 60 - Math.round(j * 0.5); s.veil(x + 6 + i, y + 9 + j, 3, 1, "#d8f0ff", 0.12); }
    },
  },
  clessidra: {
    still(s, x, y, p) {
      shell(s, x + 18, y + 4, 48, 8, p.finish), shell(s, x + 18, y + 60, 48, 9, p.finish), s.cyl(x + 21, y + 12, 3, 48, tone(COL(p.finish), 0.1)), s.cyl(x + 60, y + 12, 3, 48, tone(COL(p.finish), 0.1));
      for (let j = 0; j < 48; j += 1) { const w = hour(j); s.p(x + 42 - w - 1, y + 12 + j, w * 2 + 2, 1, "#8ab8d0"), s.p(x + 42 - w, y + 12 + j, w * 2, 1, "#1c2c3c"), s.dot(x + 42 - w, y + 12 + j, "#4a7088"); }
      plate(s, x + 9, y + 72, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const f = frac(p, v), n = Math.round(f * 20), low = Math.round((1 - f) * 20);
      s.self = 180;
      for (let j = 0; j < n; j += 1) { const Y = 1 + j, w = hour(Y) - 1; s.p(x + 42 - w, y + 12 + Y, Math.max(1, w * 2), 1, tone("#4ae0ff", 0.16 - j * 0.02)); }
      for (let j = 0; j < low; j += 1) { const Y = 46 - j, w = hour(Y) - 1; s.p(x + 42 - w, y + 12 + Y, Math.max(1, w * 2), 1, tone("#2a8ab8", -j * 0.012)); }
      s.self = 255;
      if (f < 1) for (let i = 0; i < 7; i += 1) s.p(x + 41 + (i % 2), y + 56 - low - ((t / 22 + i * 7) % Math.max(1, 44 - n - low)), 1, 2, "#a8f4ff");
      s.self = 0;
      for (let j = 4; j < 44; j += 1) { const w = hour(j); if (w > 6) s.veil(x + 42 - w + 3, y + 12 + j, 2, 1, "#ffffff", 0.28); }
    },
  },
  scopio: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 6, 80, 68, p.finish), screws(s, x + 2, y + 6, 80, 68), s.disc(x + 31, y + 35, 25, 24, "#0a0c10"), s.disc(x + 31, y + 35, 23, 22, "#04180c");
      for (let i = -20; i <= 20; i += 5) for (let j = -20; j <= 20; j += 1) if (i * i + j * j < 470) s.dot(x + 31 + i, y + 35 + j, "#0c3a20"), s.dot(x + 31 + j, y + 35 + i, "#0c3a20");
      for (let i = 0; i < 3; i += 1) s.disc(x + 68, y + 20 + i * 14, 5, 5, "#16161e"), s.ball(x + 68, y + 20 + i * 14, 4, i === 2 ? "#a83a3a" : "#5a606c"), s.p(x + 68, y + 16 + i * 14, 1, 3, "#f0f0f0");
      plate(s, x + 9, y + 62, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const top = Math.max(1, ...p.days), l = p.days.slice(-14), beam = (t / 26) % 46;
      let py: number | null = null;
      for (let i = 0; i < 44; i += 1) {
        const u = (i / 43) * 13, i0 = Math.floor(u), k = u % 1, z = k * k * (3 - 2 * k), n = (l[i0] ?? 0) * (1 - z) + (l[Math.min(13, i0 + 1)] ?? 0) * z;
        const X = x + 9 + i, lim = Math.sqrt(Math.max(0, 1 - ((X - x - 31) / 22) ** 2)) * 20, Y = Math.round(y + 35 + Math.max(-lim, Math.min(lim, 13 - (n / top) * 26 + Math.sin(t / 90 + i) * 0.4))), age = (beam - i + 46) % 46;
        s.self = 255, s.p(X, Math.min(Y, py ?? Y), 1, Math.abs((py ?? Y) - Y) + 1, mix("#c8ffd8", "#1c8a4a", clamp(age / 30))), s.self = 0;
        s.beam(X, Y - 1, "#3aff8a", 0.3), s.beam(X, Y + 1, "#3aff8a", 0.3), (py = Y);
      }
      for (let q = 0; q < 14; q += 1) s.veil(x + 16 + q, y + 18 + Math.round(((q - 7) ** 2) / 12) + (q < 7 ? 7 - q : 0), 2, 1, "#ffffff", 0.16);
    },
  },
  nixie: {
    still(s, x, y, p) {
      shell(s, x + 2, y + 50, 80, 28, p.finish), screws(s, x + 2, y + 50, 80, 28);
      for (let i = 0; i < 5; i += 1) { const X = x + 7 + i * 15; s.p(X - 1, y + 46, 13, 6, "#22202a"), s.p(X - 1, y + 46, 13, 1, "#6a6478"), s.p(X, y + 14, 11, 33, "#241c26"), s.p(X + 2, y + 10, 7, 4, "#241c26"), s.p(X + 4, y + 7, 3, 3, "#4a3a44"), s.p(X, y + 14, 1, 32, "#6a5a68"), s.p(X + 10, y + 14, 1, 32, "#3a2c38"); for (let j = 18; j < 44; j += 3) s.p(X + 2, y + j, 7, 1, "#3a2a30"); }
      plate(s, x + 9, y + 60, 66, p.label);
    },
    move(s, x, y, p, v, t) {
      const { d, k } = figures(v, 5);
      [...d].forEach((c, i) => {
        const X = x + 7 + i * 15;
        if (c !== " ") {
          const f = grain(Math.floor(t / 90), i, 5) > 0.97 ? 0.5 : 1;
          s.self = 255;
          (D7[c] ?? []).forEach((r, j) => [...r].forEach((q, n) => { if (q === "#") s.p(X + 1 + n * 2 - (n > 2 ? 1 : 0), y + 21 + j * 3, 1 + Number(n !== 2), 3, f < 1 ? "#a84a1a" : j % 2 ? "#ff8a2a" : "#ffb458"); }));
          s.self = 0;
          for (let j = -3; j < 26; j += 2) for (let n = 0; n < 11; n += 1) s.beam(X + n, y + 20 + j, "#ff7a1a", 0.13 * f);
        }
        s.veil(X + 2, y + 13, 1, 30, "#ffffff", 0.3), s.veil(X + 8, y + 16, 1, 26, "#ffffff", 0.1);
      });
      s.g(x + 5 + Math.floor(t / 600) % 2, y + 54, 2, 2, "#ff8a2a");
      if (k) s.g(x + 78, y + 54, 2, 2, "#ffb42a");
    },
  },
  radar: {
    still(s, x, y, p) {
      shell(s, x + 4, y + 2, 76, 78, p.finish), screws(s, x + 4, y + 2, 76, 78), s.disc(x + 42, y + 36, 32, 31, "#0a0c10"), s.disc(x + 42, y + 36, 30, 29, "#041c1a");
      for (const r of [10, 20, 29]) s.ring(x + 42, y + 36, r, r * 0.97, "#0e4a44");
      for (let i = 0; i < 8; i += 1) { const [a, b] = dial(s, x + 42, y + 36, 29, (i * Math.PI) / 4); s.line(x + 42, y + 36, a, b, "#0c3c38"); }
      plate(s, x + 9, y + 69, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const a = (t / 2600) * Math.PI * 2, pts = p.days.slice(0, 8).map((n, i) => dial(s, x + 42, y + 36, 3 + 26 * clamp(n / Math.max(1, p.max)), (i * Math.PI) / 4));
      for (let k = 0; k < 26; k += 1) { const b = a - k * 0.035; for (let r = 2; r < 29; r += 2) s.beam(x + 42 + Math.sin(b) * r, y + 36 - Math.cos(b) * r, "#2affc8", 0.32 * (1 - k / 26)); }
      s.self = 255;
      pts.forEach(([q, z], i) => { const [e, f] = pts[(i + 1) % pts.length]!; s.line(q, z, e, f, "#4affd0"); });
      pts.forEach(([q, z]) => s.p(q - 1, z - 1, 3, 3, "#e0fff4"));
      s.self = 0;
    },
  },
  pianeti: {
    still(s, x, y, p) {
      shell(s, x + 18, y + 62, 48, 14, p.finish), s.cyl(x + 40, y + 40, 4, 24, "#c09040"), s.p(x + 2, y + 2, 80, 60, "#0c1024");
      for (let i = 0; i < 46; i += 1) s.dot(x + 3 + grain(i, 1, 8) * 78, y + 3 + grain(i, 2, 8) * 58, grain(i, 3, 8) > 0.8 ? "#d8e4ff" : "#3a4670");
      s.p(x + 1, y + 1, 82, 1, tone(COL(p.finish), 0.2)), s.p(x + 1, y + 62, 82, 1, tone(COL(p.finish), -0.2)), s.p(x + 1, y + 1, 1, 62, tone(COL(p.finish), 0.1)), s.p(x + 82, y + 1, 1, 62, tone(COL(p.finish), -0.3));
      for (let r = 9; r <= 37; r += 4.6) s.ring(x + 42, y + 32, r, r * 0.68, "#2a3458");
      s.cyl(x + 40, y + 36, 4, 27, "#c09040"), plate(s, x + 9, y + 66, 66, p.label);
    },
    move(s, x, y, p, _v, t) {
      const l = p.days.slice(-7), top = Math.max(1, ...l), tint: C[] = ["#a8886a", "#d8a05a", "#5a9ad8", "#d86a4a", "#c8b078", "#7ad0c8", "#8a7ae8"];
      const body = l.map((n, i) => { const r = 37 - i * 4.6, a = t / (2600 + (6 - i) * 1500) + i * 1.7; return { X: x + 42 + Math.cos(a) * r, Y: y + 32 + Math.sin(a) * r * 0.68, q: n > 0 ? 1 + Math.round((n / top) * 3) : 0, c: tint[i]!, back: Math.sin(a) < 0 }; });
      const put = (b: (typeof body)[number]) => (b.q ? s.ball(Math.round(b.X), Math.round(b.Y), b.q, b.c) : s.dot(b.X, b.Y, "#8a94b8"));
      body.filter((b) => b.back).forEach(put);
      s.self = 255, s.ball(x + 42, y + 32, 5, "#ffc84a"), s.self = 0;
      for (let q = 0; q < 40; q += 1) { const a = q / 6.37; s.beam(x + 42 + Math.cos(a) * 7, y + 32 + Math.sin(a) * 7, "#ffc84a", 0.35); }
      body.filter((b) => !b.back).forEach(put);
    },
  },
};
const hour = (j: number) => { const d = Math.abs(j - 23.5) / 23.5; return Math.round(1.6 + 14 * Math.min(1, d ** 0.8 * 1.12)); };
const short = (n: number) => (n >= 1e6 ? `${Math.round(n / 1e5) / 10}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : String(Math.round(n)));
/** Una cifra a sette segmenti, 9 × 16. */
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", " ": "" };
function seven(s: Pix, x: number, y: number, d: string, c: C) {
  for (const k of SEG[d] ?? "") {
    if (k === "a") s.p(x + 2, y, 5, 2, c); if (k === "g") s.p(x + 2, y + 7, 5, 2, c); if (k === "d") s.p(x + 2, y + 14, 5, 2, c);
    if (k === "f") s.p(x, y + 1, 2, 6, c); if (k === "b") s.p(x + 7, y + 1, 2, 6, c); if (k === "e") s.p(x, y + 9, 2, 6, c); if (k === "c") s.p(x + 7, y + 9, 2, 6, c);
  }
}
/** Le cifre del tabellone, 9 × 14. */
const big = (s: Pix, x: number, y: number, d: string, c: C) => (D7[d] ?? []).forEach((r, j) => [...r].forEach((q, i) => q === "#" && s.p(x + Math.round(i * 1.8), y + j * 2, 2, 2, c)));

/** Quello che lo strumento dice: se è fuori taratura sbaglia, e un po' balla. */
const says = (p: PieceView, t: number) => (p.drift ? Math.max(0, p.value * (1 + p.drift / 100) + Math.sin(t / 420) * p.max * 0.012) : p.value);
const flag = (s: Pix, x: number, y: number, p: PieceView, t: number) => { if (p.drift) s.p(x + 70, y + 1, 11, 10, "#ffcf3a"), s.p(x + 70, y + 1, 11, 1, "#fff0a8"), s.p(x + 75, y + 3, 2, 4, "#5a2a08"), s.p(x + 75, y + 8, 2, 1, Math.floor(t / 500) % 2 ? "#d8303a" : "#5a2a08"); };
const id = (p: PieceView) => [p.kind, p.finish, plateOf(p.label, 60), p.max];

/** Uno strumento da solo, su un pezzo di parete: per il catalogo, il cassetto e la scheda. */
export function drawGauge(g: G, p: PieceView, t: number) {
  const s = keep(JSON.stringify(["g", ...id(p)]), () => { const q = new Pix(GAUGE_PX, GAUGE_PX); wall(q, 0, 0, GAUGE_PX, GAUGE_PX); Z[p.kind].still(q, 0, 0, p); q.ambient("#ffffff", 0.96, "#e8ecff", 0.86), q.develop(5); return q; });
  s.begin(), Z[p.kind].move(s, 0, 0, p, says(p, t), t), flag(s, 0, 0, p, t), s.flush(g);
}
/** Uno strumento qualsiasi con numeri d'esempio, per la vetrina. */
export const sample = (kind: GaugeId, finish: FinishId, label: string): PieceView => ({ id: kind, kind, src: "punti", span: "oggi", finish, slot: null, tunedAt: 0, value: kind === "nixie" ? 1984 : kind === "contagiri" ? 40961 : 68, max: 100, days: kind === "radar" ? [80, 35, 60, 20, 90, 45, 30, 55] : [20, 34, 28, 50, 44, 71, 66, 30, 12, 45, 60, 82, 74, 95], drift: 0, unit: "", label });

// ------------------------------------------------------------------ la sala
export const SALA_W = 480;
export const SALA_H = 262;
/** I dieci posti: due file da cinque. */
export const slotAt = (i: number) => ({ x: 14 + (i % 5) * 92, y: 12 + Math.floor(i / 5) * 92, w: GAUGE_PX, h: GAUGE_PX });
export const SALA_SPOTS = { nastro: { x: 14, y: 208, w: 92, h: 42 }, blocco: { x: 116, y: 214, w: 66, h: 34 }, cassetto: { x: 196, y: 226, w: 96, h: 32 }, diapason: { x: 302, y: 202, w: 40, h: 44 }, finestrella: { x: 372, y: 198, w: 94, h: 50 } } as const;
export type SalaSpot = keyof typeof SALA_SPOTS;
export type SalaView = { hour: number; sky: string; seed: number; pieces: PieceView[]; ops: number; news: boolean };
/** Lamiera verniciata, a pannelli, con le file di rivetti e i segni di chi c'era prima. */
function wall(s: Pix, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const X = x + i, Y = y + j, u = (X - 10) % 92, v = (Y - 8) % 92; s.dot(X, Y, tone("#525e78", (u === 0 || v === 0 ? -0.36 : u === 1 || v === 1 ? 0.2 : 0) + (grain(X >> 2, Y >> 1, 3) - 0.5) * 0.07 + (grain(X, Y >> 4, 6) > 0.965 ? -0.1 : 0))); }
  for (let j = 14; j < h; j += 92) for (let i = 16; i < w; i += 92) for (const [a, b] of [[0, 0], [80, 0], [0, 80], [80, 80]] as const) if (i + a < w && j + b < h) s.dot(x + i + a, y + j + b, "#98a6bc"), s.dot(x + i + a + 1, y + j + b + 1, "#262e40");
}
function sala(v: SalaView): Pix {
  const s = new Pix(SALA_W, SALA_H);
  wall(s, 0, 0, SALA_W, 200);
  // le sagome dei posti vuoti, con il nastro di carta e la matita
  for (let i = 0; i < SLOTS_WALL; i += 1) {
    if (v.pieces.some((p) => p.slot === i)) continue;
    const { x, y } = slotAt(i);
    for (let q = 0; q < 60; q += 4) s.p(x + 12 + q, y + 14, 2, 1, "#a8b4c8"), s.p(x + 12 + q, y + 66, 2, 1, "#a8b4c8"), s.p(x + 12, y + 14 + q * 0.88, 1, 2, "#a8b4c8"), s.p(x + 72, y + 14 + q * 0.88, 1, 2, "#a8b4c8");
    screw(s, x + 42, y + 26), s.p(x + 34, y + 38, 18, 9, "#e8e0c0"), s.p(x + 34, y + 38, 18, 1, "#fffbe4"), write(s, x + (i > 8 ? 39 : 41), y + 40, String(i + 1), "#4a4030");
  }
  // i cavi: scendono da ogni strumento fino alla canalina
  s.depth = 1;
  for (const p of v.pieces) if (p.slot !== null) { const { x, y } = slotAt(p.slot); const up = p.slot < 5; s.sag(x + 52, y + 50, x + 70 + (up ? 16 : 4), 197, up ? 6 : 3, (["#c83a4a", "#d8a83a", "#3a8ad8", "#4aa86a", "#a86ad8"] as const)[p.slot % 5]!); }
  s.tube(0, 193, SALA_W, 6, "#8a94a0"), s.p(0, 199, SALA_W, 2, "#1c2a26");
  // il banco: legno, i segni delle tazze, una striscia di linoleum
  s.wood(0, 200, SALA_W, 62, "#8a5a38", { step: 12, seed: 9 }), s.p(0, 200, SALA_W, 1, "#c8925c"), s.fade(110, 206, 252, 50, "#3e5a4c", "#2c4438", 4), s.p(110, 206, 252, 1, "#6a8a78"), s.p(110, 255, 252, 1, "#1c2c24");
  s.ring(348, 236, 7, 4, "#5c3a22"), s.ring(352, 240, 7, 4, "#5c3a22");
  // il registratore a bobine: qui finiscono le scatole nere
  s.depth = 214;
  s.box(14, 212, 92, 38, "#3a3e4a", 0.3), s.p(18, 216, 84, 26, "#242832"), s.p(18, 243, 84, 5, "#5a606e");
  for (let i = 0; i < 6; i += 1) s.box(22 + i * 9, 244, 7, 3, i === 2 ? "#c83a3a" : "#c8ccd4", 0.3);
  // il blocco: fogli a quadretti e una matita
  s.p(118, 220, 60, 28, "#1c2a22"), s.p(116, 217, 60, 28, "#f4f0dc"); for (let i = 0; i < 60; i += 4) s.p(116 + i, 219, 1, 26, "#c8dce0"); for (let j = 0; j < 26; j += 4) s.p(116, 219 + j, 60, 1, "#c8dce0"); s.p(116, 216, 60, 3, "#c83a4a");
  for (const [i, h] of [6, 9, 7, 13, 11, 16].entries()) s.p(122 + i * 7, 241 - h, 5, h, i === 5 ? "#d8484a" : "#4a7ab8");
  s.line(166, 226, 180, 214, "#e8b43a", 2), s.dot(165, 227, "#22222a"), s.p(180, 213, 2, 2, "#e87a8a");
  // il cassetto sotto il banco
  s.box(196, 230, 96, 26, "#6a4026", 0.32), s.box(200, 234, 88, 18, "#7a4c2e", 0.2), s.tube(232, 242, 24, 4, "#d8b060"), s.p(212, 236, 14, 6, "#f0e8cc"), s.p(214, 238, 9, 1, "#6a6250");
  // il diapason sulla sua cassetta
  s.box(302, 236, 40, 12, "#9a6a3c", 0.3), s.p(306, 240, 14, 5, "#2a1810"), s.cyl(320, 224, 3, 13, "#b8c0cc"), s.cyl(314, 204, 3, 20, "#c8d0dc"), s.cyl(326, 204, 3, 20, "#c8d0dc"), s.p(314, 222, 15, 3, "#a8b0bc"), s.p(314, 222, 15, 1, "#eef2f8");
  // la finestrella: fuori c'è la città con la sua ora
  s.box(370, 196, 98, 54, "#5a3a26", 0.3), town(s, 374, 200, 90, 46, skyAt(v.hour, v.sky), v.seed), s.p(418, 200, 2, 46, "#5a3a26"), s.p(374, 222, 90, 2, "#5a3a26"), s.p(368, 249, 102, 3, "#7a5236"), s.p(368, 249, 102, 1, "#b88458");
  s.depth = 0;
  for (const p of v.pieces) if (p.slot !== null) { const { x, y } = slotAt(p.slot); Z[p.kind].still(s, x, y, p); }
  // la luce: due lampade basse, e quella che entra
  const day = v.hour >= 7 && v.hour < 19;
  s.ambient(day ? "#f4f6ff" : "#9aa4d8", day ? 0.82 : 0.56, day ? "#fff4e0" : "#8a90c8", day ? 0.78 : 0.5);
  for (const x of [98, 282, 420]) s.lamp(x, 8, 170, "#ffe2b0", day ? 0.32 : 0.66, 1.25);
  s.lamp(60, 230, 80, "#ffd8a0", 0.24), s.shade(0, 0, 10, SALA_H, 0.8, 8), s.shade(470, 0, 10, SALA_H, 0.8, 8);
  s.develop(7);
  return s;
}
export function drawSala(g: G, v: SalaView, t: number) {
  const s = keep(JSON.stringify(["s", Math.floor(v.hour), v.sky, v.seed, v.pieces.filter((p) => p.slot !== null).map((p) => [p.slot, ...id(p)])]), () => sala(v));
  s.begin();
  for (const p of v.pieces) if (p.slot !== null) { const { x, y } = slotAt(p.slot); Z[p.kind].move(s, x, y, p, says(p, t + p.slot * 777), t + p.slot * 777), flag(s, x, y, p, t); }
  // le bobine girano; più scatole nere ci sono, più nastro c'è a destra
  const fill = clamp(v.ops / 90);
  for (const [x, k] of [[38, 1 - fill * 0.6], [80, 0.35 + fill * 0.65]] as const) {
    s.disc(x, 229, 12, 11, "#0e1016"), s.disc(x, 229, 4 + 7 * k, 4 + 6.4 * k, "#6a4026"), s.ring(x, 229, 12, 11, "#a8b0bc");
    for (let i = 0; i < 3; i += 1) { const a = t / 1500 + i * 2.094; s.line(x + Math.cos(a) * 3, 229 + Math.sin(a) * 3, x + Math.cos(a) * 10, 229 + Math.sin(a) * 9, "#c8d0dc"); }
    s.disc(x, 229, 2, 2, "#e8ecf4");
  }
  s.line(50, 236, 57, 240, "#6a4026"), s.line(61, 240, 69, 236, "#6a4026"), s.p(56, 238, 6, 4, "#8a94a4"), s.g(96, 218, 3, 2, Math.floor(t / 900) % 2 ? "#ff3a4a" : "#6a1a24");
  if (v.news) s.p(126, 209, 40, 10, "#fffbe8"), s.p(126, 209, 40, 1, "#ffffff"), s.p(130, 212, 22, 1, "#4a4a5a"), s.p(130, 215, 30, 1, "#8a8a9a"), s.disc(162, 212, 3, 3, "#d8303a"), s.beam(162, 212, "#ff8a8a", 0.5 + Math.sin(t / 300) * 0.4);
  if (v.pieces.some((p) => p.slot !== null && p.drift) && Math.floor(t / 1400) % 3 === 0) for (const d of [0, 1]) s.veil(312 - d * 2, 206 + d * 3, 1, 12, "#ffffff", 0.5), s.veil(331 + d * 2, 206 + d * 3, 1, 12, "#ffffff", 0.5);
  weather(s, [{ x: 374, y: 200, w: 44, h: 46 }, { x: 420, y: 200, w: 44, h: 46 }], v.sky, t);
  s.flush(g);
}

// ------------------------------------------------------------------ il nastro: la rotta sul mondo, il monitor che risale
export const TAPE_W = 480;
export const TAPE_H = 214;
const MH = 176;
/** at: a che secondo della connessione siamo. Il mondo è largo 320: qui sta una volta e mezza. */
export function drawTape(g: G, o: OpFull, at: number, t: number) {
  const s = keep("nastro", () => {
    const q = new Pix(TAPE_W, TAPE_H), m = landMask();
    q.self = 255, q.p(0, 0, TAPE_W, TAPE_H, "#070c18");
    for (let y = 0; y < MH; y += 3) for (let x = 0; x < TAPE_W; x += 3) { const X = Math.floor(x / 1.5), Y = Math.floor(y / 1.5) + 18; if (m[Y * 320 + X]) q.p(x, y, 2, 2, tone("#1c5a5a", (grain(x, y, 4) - 0.5) * 0.5)); else if (grain(x, y, 9) > 0.985) q.dot(x, y, "#16243c"); }
    for (let x = 0; x < TAPE_W; x += 40) q.veil(x, 0, 1, MH, "#2a4a6a", 0.3);
    for (let y = 16; y < MH; y += 40) q.veil(0, y, TAPE_W, 1, "#2a4a6a", 0.3);
    q.p(0, MH, TAPE_W, TAPE_H - MH, "#0c1424"), q.p(0, MH, TAPE_W, 1, "#2a4a6a"), q.self = 0, q.develop(0);
    return q;
  });
  s.begin(), (s.self = 255);
  const P = o.route.map((h) => [Math.round(h.x * 1.5), Math.round(Math.max(4, Math.min(MH - 4, (h.y - 18) * 1.5)))] as const), secs = Math.max(1, o.secs), k = clamp(at / secs);
  const reached = o.trail.reduce((n, [q, pc]) => (q <= at ? pc : n), 0), legs = P.length - 1, over = at >= secs;
  // la posizione lungo la rotta: 0 è casa, 1 il bersaglio
  const along = (f: number): [number, number] => { const u = clamp(f) * legs, i = Math.min(legs - 1, Math.floor(u)), [a, b] = P[i]!, [c, d] = P[Math.min(legs, i + 1)]!, z = u - i; return [a + (c - a) * z, b + (d - b) * z - Math.sin(z * Math.PI) * Math.min(26, Math.abs(c - a) * 0.12)]; };
  const n = Math.max(2, legs * 60), open = clamp(at / Math.min(4, secs * 0.2)), back = 1 - reached / 100;
  for (let i = 0; i <= n; i += 1) { const f = i / n; if (f > open) break; const [x, y] = along(f), hot = reached > 0 && f >= back; s.p(x, y, hot ? 2 : 1, hot ? 2 : 1, hot ? "#ff4a5a" : (i - Math.floor(t / 60)) % 9 === 0 ? "#e8fff8" : "#2ad8c8"); if (hot && i % 5 === 0) s.beam(x, y + 2, "#ff3a4a", 0.5); }
  if (reached > 0 && !over) { const [x, y] = along(back), r = 3 + ((t / 90) % 6); s.ring(x, y, r, r, "#ff8a8a"), s.p(x - 1, y - 1, 3, 3, "#ffffff"); }
  P.forEach(([x, y], i) => {
    if (i / legs > open + 0.001) return;
    const end = i === legs, home = i === 0;
    if (home) s.p(x - 3, y - 1, 7, 5, "#4affa0"), s.p(x - 2, y - 2, 5, 1, "#4affa0"), s.p(x, y - 4, 1, 3, "#b8ffd8"), s.p(x, y + 1, 1, 3, "#0c3a24");
    else if (end) { const r = 5 + Math.sin(t / 260); s.ring(x, y, r, r, "#ffd23a"), s.p(x - 1, y - 1, 3, 3, "#fff4c8"); }
    else s.p(x - 2, y - 2, 5, 5, "#0a1420"), s.p(x - 1, y - 1, 3, 3, "#8ad8ff");
  });
  // il tracciato del monitor, in basso
  const X = (q: number) => 8 + (q / secs) * (TAPE_W - 16), Y = (pc: number) => TAPE_H - 6 - (pc / 100) * 26;
  s.p(8, Y(100), TAPE_W - 16, 1, "#5a2434"), s.p(8, Y(50), TAPE_W - 16, 1, "#1c2c44"), s.p(8, Y(0), TAPE_W - 16, 1, "#2a4a6a");
  let [px, py] = [X(0), Y(0)];
  for (const [q, pc] of o.trail) { const [x, y] = [X(q), Y(pc)], past = q <= at; for (let i = Math.round(px); i <= x; i += 1) { const y1 = py + ((y - py) * (i - px)) / Math.max(1, x - px); s.p(i, y1, 1, 2, past ? (pc > 75 ? "#ff5a6a" : pc > 35 ? "#ffb42a" : "#4affa0") : "#2c3c58"); } (px = x), (py = y); }
  for (const [q] of o.log) s.p(X(q), Y(0) + 1, 1, 4, q <= at ? "#ffffff" : "#3a4c6a");
  s.p(X(k * secs), Y(100) - 3, 1, 38, "#ffffff");
  if (over && o.how === "caught" && Math.floor(t / 400) % 2) for (let i = 0; i < TAPE_W; i += 1) s.beam(i, 1, "#ff2a3a", 1), s.beam(i, MH - 2, "#ff2a3a", 1);
  s.self = 0, s.flush(g);
}

// ------------------------------------------------------------------ la taratura: due suoni, e lo spazio fra loro
export const FORK_W = 320;
export const FORK_H = 96;
/** beats: quanti battimenti al secondo, da 0 a 12; null prima del primo giro. knob: 0-100. */
export function drawFork(g: G, knob: number, beats: number | null, t: number) {
  const s = keep("diapason", () => {
    const q = new Pix(FORK_W, FORK_H);
    q.wood(0, 0, FORK_W, FORK_H, "#5a3a26", { step: 14, seed: 3 }), shell(q, 6, 6, 212, 84, "nero"), screws(q, 6, 6, 212, 84), well(q, 14, 14, 196, 58, "#04140c"), shell(q, 226, 6, 88, 84, "ottone"), screws(q, 226, 6, 88, 84);
    for (let x = 14; x < 210; x += 14) q.p(x, 14, 1, 58, "#0c3420"); for (let y = 14; y < 72; y += 14.5) q.p(14, y, 196, 1, "#0c3420");
    q.disc(270, 48, 31, 31, "#2a2018"); for (let i = 0; i <= 50; i += 1) { const a = -2.36 + (i / 50) * 4.72, [x, y] = dial(q, 270, 48, 35, a); q.dot(x, y, i % 5 ? "#6a4c1c" : "#2a1c0c"); if (i % 5 === 0) { const [u, v] = dial(q, 270, 48, 36, a); q.dot(u, v, "#2a1c0c"); } }
    q.ambient("#fff0dc", 0.95), q.develop(6); return q;
  });
  s.begin();
  s.self = 255;
  let py: number | null = null;
  for (let i = 0; i < 196; i += 1) {
    // due onde sommate: quando sono uguali l'inviluppo non si stringe più
    const env = beats === null ? 0.12 : beats === 0 ? 1 : Math.abs(Math.cos((i / 196) * Math.PI * beats * 0.75 + t / 460)), y = 43 + Math.round(Math.sin(i * 0.74 + t / 60) * 24 * env);
    s.p(14 + i, Math.min(y, py ?? y), 1, Math.abs((py ?? y) - y) + 1, beats === 0 ? "#c8ffd8" : "#3aff8a"), (py = y);
  }
  s.self = 0;
  s.ball(270, 48, 25, "#3a3a48"), s.ring(270, 48, 25, 25, "#7a7a8c");
  for (let i = 0; i < 24; i += 1) { const [x, y] = dial(s, 270, 48, 24, (i / 24) * 6.283 + knob / 21); s.dot(x, y, "#14141c"); }
  const a = -2.36 + (knob / 100) * 4.72, [x0, y0] = dial(s, 270, 48, 9, a), [x1, y1] = dial(s, 270, 48, 21, a);
  s.line(x0, y0, x1, y1, "#fff4d8", 2);
  s.flush(g);
}
