// Il pennello di strade e stanze. Una tela di numeri, non di rettangoli: ogni punto ha il colore della sua materia e
// quanta luce gli arriva; alla fine tutto passa da una sola palette di 256 colori, come nelle avventure grafiche di una
// volta. La parte ferma si dipinge una volta e si conserva; a ogni immagine si ridipinge solo quello che si muove.

const H = (s: string) => {
  const n = parseInt(s.slice(1), 16);
  return s.length === 4 ? (((n >> 8) & 15) * 17 * 65536) | (((n >> 4) & 15) * 17 * 256) | ((n & 15) * 17) : n;
};
const memo = new Map<string, number>();
/** "#rrggbb" in numero, una volta sola. */
export const hex = (s: string) => {
  let n = memo.get(s);
  if (n === undefined) memo.set(s, (n = H(s)));
  return n;
};
export type C = string | number;
const num = (c: C) => (typeof c === "number" ? c : hex(c));

export const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  return h >>> 0;
};
/** Un numero fisso fra 0 e 1 per ogni punto: la grana dei muri non balla da un'immagine all'altra. */
export const grain = (x: number, y: number, k = 0) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
/** Un colore più chiaro o più scuro: le ombre vanno verso il blu, le luci verso il giallo, come fa la pixel art. */
export function tone(c: C, k: number): number {
  const n = num(c);
  let r = n >> 16;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (k < 0) {
    const f = 1 + k;
    r *= f * (1 + k * 0.12);
    g *= f;
    b = b * f + -k * 10;
  } else {
    r += (255 - r) * k;
    g += (250 - g) * k;
    b += (225 - b) * k * 0.86;
  }
  return (clamp(r) << 16) | (clamp(g) << 8) | clamp(b);
}
export function mix(a: C, b: C, k: number): number {
  const x = num(a);
  const y = num(b);
  const m = (s: number) => clamp(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}

// ------------------------------------------------------------------ la palette
/** Le 256 tinte: ventiquattro rampe di dieci toni, più dodici notti, il nero, il bianco e due luci. [tinta all'ombra, tinta alla luce, croma all'ombra, croma alla luce, chiaro massimo] in OKLCH. */
const RAMPS: [number, number, number, number, number][] = [
  [285, 260, 0.02, 0.008, 0.97], [280, 80, 0.014, 0.012, 0.95], [55, 85, 0.02, 0.035, 0.94], [272, 250, 0.045, 0.03, 0.9],
  [270, 235, 0.075, 0.06, 0.88], [265, 225, 0.13, 0.09, 0.9], [262, 245, 0.17, 0.12, 0.84], [240, 200, 0.06, 0.12, 0.95],
  [205, 180, 0.05, 0.1, 0.93], [180, 155, 0.05, 0.14, 0.94], [160, 130, 0.05, 0.15, 0.92], [150, 112, 0.035, 0.08, 0.9],
  [110, 100, 0.035, 0.12, 0.93], [70, 98, 0.055, 0.16, 0.96], [40, 75, 0.065, 0.14, 0.92], [42, 68, 0.045, 0.075, 0.88],
  [30, 60, 0.03, 0.045, 0.86], [20, 50, 0.075, 0.115, 0.86], [15, 30, 0.13, 0.185, 0.82], [5, 12, 0.11, 0.15, 0.88],
  [345, 350, 0.13, 0.2, 0.87], [325, 325, 0.13, 0.2, 0.86], [300, 310, 0.12, 0.15, 0.87], [290, 295, 0.07, 0.09, 0.88],
];
type Lab = [number, number, number];
const lin = Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
function lab(n: number): Lab {
  const r = lin[n >> 16]!;
  const g = lin[(n >> 8) & 255]!;
  const b = lin[n & 255]!;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLch(L: number, c: number, h: number): number {
  const a = Math.cos((h * Math.PI) / 180) * c;
  const b = Math.sin((h * Math.PI) / 180) * c;
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const enc = (v: number) => clamp(Math.round((v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * v ** (1 / 2.4) - 0.055) * 255));
  return (enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) << 16) | (enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) << 8) | enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}
export const PALETTE: number[] = [0x05060b, 0xffffff, 0xfff0c8, 0xcfe4ff];
for (const [h0, h1, c0, c1, top] of RAMPS)
  for (let i = 0; i < 10; i += 1) {
    const k = i / 9;
    let dh = h1 - h0;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    const L = 0.175 + (top - 0.175) * k;
    // la croma sale fino ai mezzi toni, poi scende: le luci forti sbiancano
    const c = (c0 + (c1 - c0) * k) * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.72)));
    PALETTE.push(fromLch(L, c, h0 + dh * k));
  }
// le notti: toni scuri più fitti, dove l'occhio li distingue
for (const [h, c] of [[275, 0.045], [290, 0.06], [255, 0.035]] as const) for (const L of [0.14, 0.205, 0.245, 0.3]) PALETTE.push(fromLch(L, c, h));
const PLAB = PALETTE.map(lab);
const LUT = new Int32Array(262144).fill(-1);
/** Il colore della palette più vicino. Il conto si fa una volta sola per ogni gradazione incontrata. */
export function snap(r: number, g: number, b: number): number {
  // una luce oltre il bianco resta bianca, invece di diventare un punto nero
  if (r > 255) r = 255;
  if (g > 255) g = 255;
  if (b > 255) b = 255;
  const k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  const v = LUT[k]!;
  if (v >= 0) return v;
  const up = (c: number) => Math.round(((c >> 2) * 255) / 63);
  const q = lab((up(r) << 16) | (up(g) << 8) | up(b));
  let best = 0;
  let bd = 9;
  for (let i = 0; i < PLAB.length; i += 1) {
    const p = PLAB[i]!;
    const d = (p[0] - q[0]) ** 2 * 1.3 + ((p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) * 2;
    if (d < bd) (bd = d), (best = i);
  }
  return (LUT[k] = PALETTE[best]!);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v - 7.5) / 16);
export const bayer = (x: number, y: number) => BAYER[((y & 3) << 2) | (x & 3)]!;

// ------------------------------------------------------------------ la tela
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export class Pix {
  readonly w: number;
  readonly h: number;
  /** il colore della materia */
  a: Uint32Array;
  /** quanto brilla da sé: 0 vive della luce che riceve, 255 è una lampada, un cielo, uno schermo */
  e: Uint8Array;
  /** la luce che arriva, 1 = giorno pieno */
  lr: Float32Array;
  lg: Float32Array;
  lb: Float32Array;
  /** a che riga poggia a terra l'oggetto che sta in quel punto: chi è più indietro ci finisce dietro */
  z: Uint8Array;
  depth = 0;
  /** la parte ferma, già finita */
  base: Uint32Array;
  /** quello che si vede */
  out: Uint32Array;
  /** 0 mentre si dipinge la parte ferma; 1 quando si dipinge quello che si muove */
  live = false;
  self = 0;
  /** in movimento, si disegna solo dietro a chi poggia più vicino di così: 255 = davanti a tutto */
  near = 255;
  private img: ImageData | null = null;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.a = new Uint32Array(n);
    this.e = new Uint8Array(n);
    this.z = new Uint8Array(n);
    this.lr = new Float32Array(n);
    this.lg = new Float32Array(n);
    this.lb = new Float32Array(n);
    this.base = new Uint32Array(n);
    this.out = new Uint32Array(n);
  }
  // -------- segni elementari
  dot = (x: number, y: number, c: C) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.put(y * this.w + x, num(c));
  };
  private put(i: number, c: number) {
    if (this.live) {
      if (this.z[i]! > this.near) return;
      if (this.self) this.out[i] = snap(c >> 16, (c >> 8) & 255, c & 255);
      else this.out[i] = snap(clamp((c >> 16) * this.lr[i]!), clamp(((c >> 8) & 255) * this.lg[i]!), clamp((c & 255) * this.lb[i]!));
    } else {
      this.a[i] = c;
      this.e[i] = this.self;
      this.z[i] = this.depth;
    }
  }
  p = (x: number, y: number, w: number, h: number, c: C) => {
    x = Math.round(x);
    y = Math.round(y);
    const x1 = Math.min(this.w, x + Math.round(w));
    const y1 = Math.min(this.h, y + Math.round(h));
    const n = num(c);
    for (let j = Math.max(0, y); j < y1; j += 1) for (let i = Math.max(0, x); i < x1; i += 1) this.put(j * this.w + i, n);
  };
  /** Come p, ma acceso di suo. */
  g = (x: number, y: number, w: number, h: number, c: C, k = 255) => {
    const o = this.self;
    this.self = k;
    this.p(x, y, w, h, c);
    this.self = o;
  };
  /** Velo trasparente: ombre, vetri, nebbia, fumo. */
  veil = (x: number, y: number, w: number, h: number, c: C, k: number) => {
    x = Math.round(x);
    y = Math.round(y);
    const x1 = Math.min(this.w, x + Math.round(w));
    const y1 = Math.min(this.h, y + Math.round(h));
    const n = num(c);
    const buf = this.live ? this.out : this.a;
    for (let j = Math.max(0, y); j < y1; j += 1)
      for (let i = Math.max(0, x); i < x1; i += 1) {
        const o = j * this.w + i;
        const q = buf[o]!;
        const kk = Math.max(0, Math.min(1, k + (this.live ? BAYER[((j & 3) << 2) | (i & 3)]! * 0.08 : 0)));
        const r = (q >> 16) + ((n >> 16) - (q >> 16)) * kk;
        const g = ((q >> 8) & 255) + (((n >> 8) & 255) - ((q >> 8) & 255)) * kk;
        const b = (q & 255) + ((n & 255) - (q & 255)) * kk;
        buf[o] = this.live ? snap(clamp(r), clamp(g), clamp(b)) : (clamp(r) << 16) | (clamp(g) << 8) | clamp(b);
      }
  };
  line = (x0: number, y0: number, x1: number, y1: number, c: C, w = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i += 1) this.p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w, c);
  };
  /** Un filo che pende. */
  sag = (x0: number, y0: number, x1: number, y1: number, d: number, c: C) => {
    let py = y0;
    for (let x = x0; x <= x1; x += 1) {
      const k = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * d);
      this.p(x, Math.min(y, py), 1, Math.max(1, Math.abs(y - py)), c);
      py = y;
    }
  };
  disc = (cx: number, cy: number, rx: number, ry: number, c: C) => {
    for (let y = -Math.floor(ry); y <= ry; y += 1) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.3))) + 0.35);
      this.p(cx - w, cy + y, w * 2 + 1, 1, c);
    }
  };
  ring = (cx: number, cy: number, rx: number, ry: number, c: C) => {
    const n = Math.ceil((rx + ry) * 4);
    for (let i = 0; i < n; i += 1) this.dot(cx + Math.cos((i / n) * 6.2832) * rx, cy + Math.sin((i / n) * 6.2832) * ry, c);
  };
  /** Un disegno a lettere: ogni riga una stringa, ogni lettera un colore; il punto è trasparente. */
  art = (x: number, y: number, rows: string[], key: Record<string, C>, flip = false) => {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i += 1) {
        const c = key[row[i]!];
        if (c !== undefined) this.dot(x + (flip ? row.length - 1 - i : i), y + j, c);
      }
    });
  };
  // -------- volumi
  /** Una scatola con il lato in luce a sinistra e in alto, l'ombra a destra e sotto. */
  box = (x: number, y: number, w: number, h: number, c: C, d = 0.22) => {
    this.p(x, y, w, h, c);
    this.p(x, y, w, 1, tone(c, d));
    this.p(x, y + 1, 1, h - 1, tone(c, d * 0.5));
    this.p(x + w - 1, y + 1, 1, h - 1, tone(c, -d * 1.3));
    this.p(x + 1, y + h - 1, w - 1, 1, tone(c, -d * 1.6));
  };
  /** Un cilindro verticale (pali, tubi, bottiglie, colonne): sfuma da sinistra a destra. */
  cyl = (x: number, y: number, w: number, h: number, c: C, d = 0.35) => {
    for (let i = 0; i < w; i += 1) {
      const k = (i + 0.5) / w;
      const v = k < 0.3 ? d * (k / 0.3) * 0.9 : d * 0.9 - (k - 0.3) * d * 2.8;
      this.p(x + i, y, 1, h, tone(c, w < 3 ? (i ? -d : d * 0.4) : v));
    }
  };
  /** Un cilindro disteso. */
  tube = (x: number, y: number, w: number, h: number, c: C, d = 0.35) => {
    for (let i = 0; i < h; i += 1) {
      const k = (i + 0.5) / h;
      this.p(x, y + i, w, 1, tone(c, h < 3 ? (i ? -d : d * 0.4) : k < 0.3 ? d * (k / 0.3) * 0.9 : d * 0.9 - (k - 0.3) * d * 2.8));
    }
  };
  ball = (cx: number, cy: number, r: number, c: C, d = 0.4) => {
    for (let y = -r; y <= r; y += 1)
      for (let x = -r; x <= r; x += 1) {
        if (x * x + y * y > r * r + r * 0.6) continue;
        this.dot(cx + x, cy + y, tone(c, d * 0.7 - (Math.hypot(x + r * 0.4, y + r * 0.45) / (r * 1.5)) * d * 2));
      }
  };
  /** Sfumatura verticale a retino. */
  fade = (x: number, y: number, w: number, h: number, a: C, b: C, steps = 5) => {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < h; j += 1)
      for (let i = 0; i < w; i += 1) {
        const k = Math.max(0, Math.min(steps, Math.floor((j / h) * steps + BAYER[(((y + j) & 3) << 2) | ((x + i) & 3)]! + 0.5)));
        this.dot(x + i, y + j, mix(a, b, k / steps));
      }
  };
  // -------- materie
  /** Mattoni w×h con la calce, qualcuno più chiaro e qualcuno più scuro. */
  bricks = (x: number, y: number, w: number, h: number, c: C, o: { bw?: number; bh?: number; gap?: C; vary?: number; seed?: number } = {}) => {
    const { bw = 6, bh = 3, vary = 0.16, seed = 0 } = o;
    const gap = o.gap ?? tone(c, -0.32);
    this.p(x, y, w, h, gap);
    for (let r = 0; r * (bh + 1) < h; r += 1)
      for (let k = -1; k * (bw + 1) < w + bw; k += 1) {
        const bx = k * (bw + 1) + (r % 2 ? (bw + 1) >> 1 : 0);
        const x0 = Math.max(0, bx);
        const x1 = Math.min(w, bx + bw);
        if (x1 <= x0) continue;
        const z = grain(k + x, r + y, seed);
        const v = z < 0.16 ? -vary : z > 0.86 ? vary * 0.8 : (z - 0.5) * vary * 0.5;
        const hh = Math.min(bh, h - r * (bh + 1));
        this.p(x + x0, y + r * (bh + 1), x1 - x0, hh, tone(c, v));
        if (bh > 2 && hh === bh && z > 0.3) this.p(x + x0, y + r * (bh + 1), x1 - x0, 1, tone(c, v + 0.07));
      }
  };
  /** Intonaco: tinta unita, con macchie morbide, colature e qualche crepa. */
  plaster = (x: number, y: number, w: number, h: number, c: C, k = 0.07, seed = 0) => {
    for (let j = 0; j < h; j += 1)
      for (let i = 0; i < w; i += 1) {
        const X = x + i;
        const Y = y + j;
        const n = smooth(X, Y, 11, seed) * 0.65 + smooth(X, Y, 4, seed + 3) * 0.35;
        const v = Math.floor((n - 0.5) * 5 + BAYER[((Y & 3) << 2) | (X & 3)]! * 0.5);
        this.dot(X, Y, v ? tone(c, v * k) : c);
      }
  };
  /** Assi di legno: verticali o orizzontali, con venature e nodi. */
  wood = (x: number, y: number, w: number, h: number, c: C, o: { step?: number; vert?: boolean; seed?: number } = {}) => {
    const { step = 7, vert = false, seed = 0 } = o;
    for (let j = 0; j < h; j += 1)
      for (let i = 0; i < w; i += 1) {
        const u = vert ? i : j;
        const v = vert ? j : i;
        const k = Math.floor(u / step);
        const z = grain(k, 5, seed + x);
        const vein = smooth(v, u * 5, 9, seed + k) > 0.62 && u % 2 === 0;
        this.dot(x + i, y + j, u % step === step - 1 ? tone(c, -0.38) : tone(c, (z - 0.5) * 0.2 + (vein ? -0.13 : 0) + (u % step === 0 ? 0.1 : 0)));
      }
  };
  tiles = (x: number, y: number, w: number, h: number, c: C, o: { s?: number; t?: number; gap?: C; alt?: C; seed?: number; shine?: boolean } = {}) => {
    const { s = 6, t = s, alt, seed = 0, shine = true } = o;
    const gap = o.gap ?? tone(c, -0.25);
    for (let j = 0; j < h; j += 1)
      for (let i = 0; i < w; i += 1) {
        const u = i % (s + 1);
        const v = j % (t + 1);
        const kx = Math.floor(i / (s + 1));
        const ky = Math.floor(j / (t + 1));
        const z = grain(kx, ky, seed + 9);
        const col = alt !== undefined && (kx + ky) % 2 ? alt : c;
        this.dot(x + i, y + j, u === s || v === t ? gap : tone(col, (z < 0.1 ? -0.1 : z > 0.92 ? 0.08 : 0) + (shine && (v === 0 || u === 0) ? 0.1 : 0)));
      }
  };
  // -------- luci (solo sulla parte ferma)
  ambient = (c: C, k = 1, c1: C = c, k1 = k) => {
    const n = num(c);
    const m = num(c1);
    for (let y = 0; y < this.h; y += 1) {
      const q = y / this.h;
      const f = (s: number) => ((((n >> s) & 255) * k * (1 - q) + ((m >> s) & 255) * k1 * q) / 255);
      const r = f(16);
      const g = f(8);
      const b = f(0);
      const o = y * this.w;
      this.lr.fill(r, o, o + this.w);
      this.lg.fill(g, o, o + this.w);
      this.lb.fill(b, o, o + this.w);
    }
  };
  /** Una luce tonda, o schiacciata; sq la allarga in verticale. */
  lamp = (cx: number, cy: number, r: number, c: C, k = 1, sq = 1) => {
    const n = num(c);
    const R = ((n >> 16) / 255) * k;
    const G2 = (((n >> 8) & 255) / 255) * k;
    const B = ((n & 255) / 255) * k;
    const ry = r * sq;
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(this.h, cy + ry); y += 1)
      for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(this.w, cx + r); x += 1) {
        const d = Math.sqrt(((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2);
        if (d >= 1) continue;
        const f = (1 - d) * (1 - d) * (1 + d * 0.6);
        const o = y * this.w + x;
        this.lr[o]! += R * f;
        this.lg[o]! += G2 * f;
        this.lb[o]! += B * f;
      }
  };
  /** Il cono di un lampione o di una lampada appesa: da y0 in giù, largo w0 in alto e w1 in basso. */
  cone = (cx: number, y0: number, y1: number, w0: number, w1: number, c: C, k = 1) => {
    const n = num(c);
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.h, y1); y += 1) {
      const q = (y - y0) / Math.max(1, y1 - y0);
      const w = w0 + (w1 - w0) * q;
      for (let x = Math.max(0, Math.floor(cx - w)); x < Math.min(this.w, cx + w); x += 1) {
        const d = Math.abs(x - cx) / w;
        const f = (d < 0.72 ? 1 : (1 - d) / 0.28) * k * (1 - q * 0.45);
        const o = y * this.w + x;
        this.lr[o]! += ((n >> 16) / 255) * f;
        this.lg[o]! += (((n >> 8) & 255) / 255) * f;
        this.lb[o]! += ((n & 255) / 255) * f;
      }
    }
  };
  /** Moltiplica la luce in un riquadro: ombre portate, angoli bui, macchie di sole (k > 1). */
  shade = (x: number, y: number, w: number, h: number, k: number, soft = 0) => {
    for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, y + h); j += 1)
      for (let i = Math.max(0, Math.round(x)); i < Math.min(this.w, x + w); i += 1) {
        const f = soft ? 1 + (k - 1) * Math.min(1, Math.min(i - x + 1, x + w - i, j - y + 1, y + h - j) / soft) : k;
        const o = j * this.w + i;
        this.lr[o]! *= f;
        this.lg[o]! *= f;
        this.lb[o]! *= f;
      }
  };
  /** Ombra a terra, morbida. */
  drop = (cx: number, cy: number, rx: number, ry: number, k = 0.55) => {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, cy + ry); y += 1)
      for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(this.w - 1, cx + rx); x += 1) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d > 1) continue;
        const f = 1 - (1 - k) * (1 - d);
        const o = y * this.w + x;
        this.lr[o]! *= f;
        this.lg[o]! *= f;
        this.lb[o]! *= f;
      }
  };
  /** Fonde materia e luce nella palette: la parte ferma è finita. */
  develop(dither = 9) {
    const { w, h, a, e, lr, lg, lb, base } = this;
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        const c = a[i]!;
        const s = e[i]! / 255;
        const d = BAYER[((y & 3) << 2) | (x & 3)]! * dither * (1 - s);
        const f = (v: number, l: number) => {
          let z = v * (s + (1 - s) * l);
          if (z > 235) z = 235 + (z - 235) * 0.25; // le luci forti si schiacciano invece di bruciare
          return clamp(z + d);
        };
        base[i] = snap(f(c >> 16, lr[i]!), f((c >> 8) & 255, lg[i]!), f(c & 255, lb[i]!));
      }
  }
  /** Comincia un'immagine: rimette la parte ferma e passa al movimento. */
  begin() {
    this.out.set(this.base);
    this.live = true;
    this.self = 0;
    this.near = 255;
  }
  /** Quanta luce c'è in un punto, 0-1 e oltre. */
  lightAt(x: number, y: number) {
    const i = Math.max(0, Math.min(this.h - 1, Math.round(y))) * this.w + Math.max(0, Math.min(this.w - 1, Math.round(x)));
    return (this.lr[i]! + this.lg[i]! + this.lb[i]!) / 3;
  }
  /** Una luce che si muove (fari, lampi, torce): schiarisce quello che è già disegnato. */
  beam = (x: number, y: number, c: C, k: number) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || k <= 0) return;
    const i = y * this.w + x;
    const q = this.out[i]!;
    const n = num(c);
    const z = k + BAYER[((y & 3) << 2) | (x & 3)]! * k * 0.5;
    this.out[i] = snap(clamp((q >> 16) + (n >> 16) * z), clamp(((q >> 8) & 255) + ((n >> 8) & 255) * z), clamp((q & 255) + (n & 255) * z));
  };
  /** Uno sbuffo di fumo tondo, più fitto in mezzo, solo a retino: si vede attraverso. */
  fogDisc = (cx: number, cy: number, r: number, c: C, k: number) => {
    const n = num(c);
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(this.h - 1, cy + r); y += 1)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(this.w - 1, cx + r); x += 1) {
        const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
        if (d > 1) continue;
        const f = Math.min(0.9, k * (1.25 - d) + BAYER[((y & 3) << 2) | (x & 3)]! * 0.12);
        if (f <= 0.04) continue;
        const i = y * this.w + x;
        const q = this.out[i]!;
        const m = n + (Math.floor(y - cy) < -r * 0.25 ? 0 : -0x0c0c0a);
        this.out[i] = snap(clamp((q >> 16) + (((m >> 16) & 255) - (q >> 16)) * f), clamp(((q >> 8) & 255) + (((m >> 8) & 255) - ((q >> 8) & 255)) * f), clamp((q & 255) + ((m & 255) - (q & 255)) * f));
      }
  };
  /** La torcia: dentro l'ovale si rivede la materia com'è, con la luce sua. */
  reveal(cx: number, cy: number, rx: number, ry: number, c: C, k: number) {
    const n = num(c);
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(this.h, cy + ry); y += 1)
      for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(this.w, cx + rx); x += 1) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d >= 1) continue;
        const i = y * this.w + x;
        const f = Math.min(1, (1 - d) * 2.2 + BAYER[((y & 3) << 2) | (x & 3)]! * 0.5) * k;
        if (f <= 0) continue;
        const a = this.a[i]!;
        const q = this.out[i]!;
        this.out[i] = snap(clamp((q >> 16) + ((a >> 16) * (n >> 16) * f) / 255), clamp(((q >> 8) & 255) + (((a >> 8) & 255) * ((n >> 8) & 255) * f) / 255), clamp((q & 255) + ((a & 255) * (n & 255) * f) / 255));
      }
  }
  /** Riflette quello che sta sopra la riga y0 nelle righe sotto: pozzanghere, pavimenti lucidi. mask dice quanto, punto per punto; wob sposta la riga. */
  mirror(y0: number, y1: number, mask: Float32Array, wob: (y: number) => number = () => 0, sq = 1) {
    const { w, out } = this;
    for (let y = y0; y < Math.min(this.h, y1); y += 1) {
      const sy = Math.round(y0 - 1 - (y - y0) * sq);
      if (sy < 0) break;
      const d = wob(y);
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        const f = mask[i]!;
        if (f <= 0.02) continue;
        const s = out[sy * w + Math.max(0, Math.min(w - 1, x + d))]!;
        const q = out[i]!;
        const a = 1 - f * 0.55;
        out[i] = snap(clamp((q >> 16) * a + (s >> 16) * f), clamp(((q >> 8) & 255) * a + ((s >> 8) & 255) * f), clamp((q & 255) * a + (s & 255) * f));
      }
    }
  }
  /** Un velo su tutta l'immagine, più o meno fitto punto per punto. */
  fog(k: (x: number, y: number) => number, c: C) {
    const n = num(c);
    const R = n >> 16;
    const G2 = (n >> 8) & 255;
    const B = n & 255;
    for (let y = 0, i = 0; y < this.h; y += 1)
      for (let x = 0; x < this.w; x += 1, i += 1) {
        const f = k(x, y) + BAYER[((y & 3) << 2) | (x & 3)]! * 0.07;
        if (f <= 0.05) continue;
        const q = this.out[i]!;
        this.out[i] = snap((q >> 16) + (R - (q >> 16)) * f, ((q >> 8) & 255) + (G2 - ((q >> 8) & 255)) * f, (q & 255) + (B - (q & 255)) * f);
      }
  }
  /** Porta l'immagine sullo schermo. */
  flush(g: G) {
    const im = (this.img ??= g.createImageData(this.w, this.h));
    const d = im.data;
    const o = this.out;
    for (let i = 0, j = 0; i < o.length; i += 1, j += 4) {
      const c = o[i]!;
      d[j] = c >> 16;
      d[j + 1] = (c >> 8) & 255;
      d[j + 2] = c & 255;
      d[j + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
}
/** Rumore morbido 0-1, a macchie larghe s. */
export function smooth(x: number, y: number, s: number, k = 0) {
  const u = x / s;
  const v = y / s;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const f = u - i;
  const g = v - j;
  const a = f * f * (3 - 2 * f);
  const b = g * g * (3 - 2 * g);
  return (grain(i, j, k) * (1 - a) + grain(i + 1, j, k) * a) * (1 - b) + (grain(i, j + 1, k) * (1 - a) + grain(i + 1, j + 1, k) * a) * b;
}

// ------------------------------------------------------------------ il cielo
export type Sky = { top: number; mid: number; low: number; far: number; near: number; night: number; light: number; lightK: number; grey: boolean };
const SKIES: [number, string, string, string, string, string, number, string, number][] = [
  // ora, alto, mezzo, basso, sagome lontane, sagome vicine, notte, luce, forza
  [0, "#080a1c", "#10143a", "#2c2258", "#1c2048", "#12162e", 1, "#8a94d8", 0.6],
  [4.6, "#0a0c22", "#181848", "#3a2a66", "#20224c", "#141632", 1, "#8c98d8", 0.62],
  [6, "#2a2a66", "#7a4a86", "#ee8a6c", "#4e3a6c", "#2a2348", 0.6, "#d8b0b8", 0.76],
  [7.4, "#4a78b8", "#9ab4d0", "#ffd2a0", "#8494b8", "#4e5a84", 0.1, "#ffe4c4", 0.94],
  [9, "#3c78c0", "#70a8dc", "#bfe0f0", "#88aace", "#56749e", 0, "#fff8ea", 1.04],
  [13, "#3a78c4", "#70acdf", "#c4e6f4", "#8cb0d4", "#5a7aa6", 0, "#fffaf0", 1.08],
  [16.4, "#3a6cb4", "#7ea6cc", "#ffdca8", "#8c9cc0", "#56648e", 0, "#ffeccc", 1.02],
  [18, "#34306e", "#a04a80", "#ff9458", "#5c3c70", "#30244c", 0.45, "#ffc4a4", 0.88],
  [19.4, "#161644", "#4a2a68", "#d85c62", "#34285a", "#1c1838", 0.8, "#b49ac8", 0.68],
  [21, "#0a0c26", "#1a1a46", "#422c60", "#22224e", "#141634", 1, "#8e96d8", 0.62],
  [24, "#080a1c", "#10143a", "#2c2258", "#1c2048", "#12162e", 1, "#8a94d8", 0.6],
];
/** Il cielo per ora del giorno, che passa piano da un colore all'altro; con le nuvole si spegne verso il grigio. */
export function skyAt(h: number, w: string): Sky {
  let i = 0;
  while (i < SKIES.length - 2 && SKIES[i + 1]![0] <= h) i += 1;
  const a = SKIES[i]!;
  const b = SKIES[i + 1]!;
  const k = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  const night = a[6] + (b[6] - a[6]) * k;
  const grey = ["pioggia", "temporale", "nebbia", "neve", "nuvole"].includes(w);
  const G1 = mix(w === "neve" || w === "nebbia" ? "#aab4c4" : w === "temporale" ? "#4e5870" : "#76849c", "#141828", Math.min(1, night * 1.05));
  const f = grey ? (w === "nuvole" ? 0.55 : 0.78) : w === "afa" ? 0.25 : 0;
  const c = (n: 1 | 2 | 3 | 4 | 5, d = 0) => {
    const v = mix(a[n], b[n], k);
    return f ? mix(v, w === "afa" ? mix("#e8c890", "#2a2038", night) : tone(G1, d), f) : v;
  };
  return { top: c(1, -0.12), mid: c(2), low: c(3, 0.14), far: c(4, -0.1), near: c(5, -0.34), night, light: grey ? mix(mix(a[7], b[7], k), "#c4d0e4", 0.5) : mix(a[7], b[7], k), lightK: (a[8] + (b[8] - a[8]) * k) * (grey ? (w === "nuvole" ? 0.94 : 0.9) : 1), grey };
}
