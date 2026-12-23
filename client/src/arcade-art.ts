// Come si vedono i sei giochi della sala: 160 × 144 pixel, sessanta immagini al secondo. Il motore (shared/arcade.ts) dice
// dov'è ogni cosa; qui ci sono i fondali, i personaggi, le scie, le scintille e i numeri in alto. Niente di quello che si
// disegna cambia la partita: la registrazione che conta il server non sa nemmeno che esiste.
import {
  CAB_H, CAB_W, COAX, EV, NIGHT, ROAD, SHIP_Y, TPS, WALL, curveAt, hillAt, laneOf, laneX, rowY, slotX,
  type CabId, type CabState, type Coax, type Fire, type Lane, type Night, type Road, type Swarm, type Tower,
} from "../../shared/arcade.ts";
import { bayer, grain, mix, rnd, smooth, tone, type C, type Pix } from "./pix.ts";
import { wordW, write } from "./towns-art.ts";

const W = CAB_W;
const H = CAB_H;
const hex = new Map<string, number>();
/** Veli e aloni si arrotondano: le mezze tinte restano poche e lo schermo sta in 256 colori. */
const STEP = 0xf8f8f8;
const num = (c: C) => { if (typeof c === "number") return c; let n = hex.get(c); if (n === undefined) hex.set(c, (n = parseInt(c.length === 4 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1), 16))); return n; };

/** Lo schermo del cabinato: colori pieni, veli e luci che si sommano. */
class Scr {
  a = new Uint32Array(W * H);
  im: ImageData | null = null;
  ox = 0;
  oy = 0;
  p(x: number, y: number, w: number, h: number, c: C) {
    const n = num(c);
    x = Math.round(x) + this.ox, y = Math.round(y) + this.oy, w = Math.round(w), h = Math.round(h);
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j += 1) this.a.fill(n, j * W + Math.max(0, Math.min(W, x)), j * W + Math.max(0, Math.min(W, x + w)));
  }
  dot(x: number, y: number, c: C) {
    x = Math.round(x) + this.ox, y = Math.round(y) + this.oy;
    if (x >= 0 && y >= 0 && x < W && y < H) this.a[y * W + x] = num(c);
  }
  /** Mescola: k = 0 niente, 1 il colore pieno. */
  veil(x: number, y: number, w: number, h: number, c: C, k: number) {
    const n = num(c);
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    x = Math.round(x) + this.ox, y = Math.round(y) + this.oy;
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j += 1)
      for (let i = Math.max(0, x); i < Math.min(W, x + w); i += 1) {
        const o = j * W + i;
        const v = this.a[o]!;
        this.a[o] = ((((v >> 16) * (1 - k) + r * k) << 16) | ((((v >> 8) & 255) * (1 - k) + g * k) << 8) | ((v & 255) * (1 - k) + b * k)) & STEP;
      }
  }
  /** Un alone, a gradini per restare pixel art. */
  glow(x: number, y: number, r: number, c: C, k: number) {
    const n = num(c);
    x += this.ox, y += this.oy;
    for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(H - 1, y + r); j += 1)
      for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(W - 1, x + r); i += 1) {
        const d = Math.hypot(i - x, j - y) / r;
        if (d >= 1) continue;
        const q = (Math.floor((1 - d) * (1 - d) * 5 + bayer(i, j) * 0.9) / 5) * k;
        if (q <= 0) continue;
        const o = j * W + i;
        const v = this.a[o]!;
        this.a[o] = ((Math.min(255, (v >> 16) + (n >> 16) * q) << 16) | (Math.min(255, ((v >> 8) & 255) + ((n >> 8) & 255) * q) << 8) | Math.min(255, (v & 255) + (n & 255) * q)) & STEP;
      }
  }
  disc(x: number, y: number, r: number, c: C, ry = r) { for (let j = -Math.ceil(ry); j <= ry; j += 1) { const w = Math.floor(r * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.35)) ** 2)) + 0.35); this.p(x - w, y + j, w * 2 + 1, 1, c); } }
  line(x0: number, y0: number, x1: number, y1: number, c: C) { const n = Math.max(1, Math.abs(Math.round(x1 - x0)), Math.abs(Math.round(y1 - y0))); for (let i = 0; i <= n; i += 1) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); }
  /** Uno sfondo sfumato a retino. */
  fade(y0: number, h: number, a: C, b: C, n = 8) { for (let y = y0; y < y0 + h; y += 1) for (let x = 0; x < W; x += 1) this.dot(x, y, mix(a, b, Math.min(1, Math.floor(((y - y0) / h) * n + bayer(x, y)) / n))); }
  /** Una figura scritta a lettere: ogni lettera un colore, il punto è trasparente. */
  art(x: number, y: number, rows: readonly string[], pal: Record<string, C>, flip = false, vflip = false) {
    const h = rows.length;
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i += 1) { const c = pal[r[flip ? r.length - 1 - i : i]!]; if (c !== undefined) this.dot(x + i, y + (vflip ? h - 1 - j : j), c); } });
  }
  text(x: number, y: number, w: string, c: C, edge: C | null = "#05060f") {
    const s = this as unknown as Pix;
    if (edge !== null) for (const [a, b] of [[1, 0], [0, 1], [1, 1]] as const) write(s, x + a, y + b, w, edge);
    write(s, x, y, w, c);
  }
  mid(y: number, w: string, c: C, edge: C | null = "#05060f") { this.text(Math.round((W - wordW(w)) / 2), y, w, c, edge); }
  flush(g: CanvasRenderingContext2D) {
    this.im ??= g.createImageData(W, H);
    const d = this.im.data;
    for (let o = 0, i = 0; o < this.a.length; o += 1, i += 4) { const v = this.a[o]!; (d[i] = v >> 16), (d[i + 1] = (v >> 8) & 255), (d[i + 2] = v & 255), (d[i + 3] = 255); }
    g.putImageData(this.im, 0, 0);
  }
}

type Part = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; c: C; w: number };
type Pop = { x: number; y: number; w: string; c: C; t: number };
/** Le cose che si vedono e non contano: scintille, scie, scosse. */
export type Fx = { parts: Part[]; pops: Pop[]; trail: { x: number; y: number }[][]; shake: number; flash: number; cam: number; last: number; n: number; back: Uint32Array | null; key: string; hits: { x: number; y: number }[] };
export const newFx = (): Fx => ({ parts: [], pops: [], trail: [], shake: 0, flash: 0, cam: 0, last: 0, n: 0, back: null, key: "", hits: [] });
const burst = (f: Fx, x: number, y: number, n: number, cs: C[], v = 1, g = 0.03, life = 26) => {
  for (let i = 0; i < n; i += 1) { f.n += 1; const a = grain(f.n, 1, 5) * Math.PI * 2; const s = (0.25 + grain(f.n, 2, 5) * 0.9) * v; f.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g, t: 0, life: life * (0.6 + grain(f.n, 3, 5) * 0.7), c: cs[f.n % cs.length]!, w: grain(f.n, 4, 5) > 0.72 ? 2 : 1 }); }
  if (f.parts.length > 220) f.parts.splice(0, f.parts.length - 220);
};
const pop = (f: Fx, x: number, y: number, w: string, c: C) => void f.pops.push({ x: Math.max(2, Math.min(W - wordW(w) - 3, x - wordW(w) / 2)), y, w, c, t: 0 });

/** Dopo ogni passo del motore: che cosa si vede di quello che è appena successo. */
export function fxStep(id: CabId, s: CabState, f: Fx) {
  f.parts = f.parts.filter((q) => ((q.x += q.vx), (q.y += q.vy), (q.vy += q.g), (q.t += 1) < q.life));
  f.pops = f.pops.filter((q) => (q.t += 1) < 44);
  if (f.shake > 0) f.shake -= 1;
  if (f.flash > 0) f.flash -= 1;
  const up = s.score - f.last;
  f.last = s.score;
  if (s.ev & EV.die) f.shake = 14;
  if (s.ev & EV.level) f.flash = 16;
  if (id === "coax") {
    const c = s as Coax;
    const h = c.body[0]!;
    const x = (h % COAX.w) * 8 + 4;
    const y = Math.floor(h / COAX.w) * 8 + 20;
    if (c.ev & (EV.eat | EV.gold)) burst(f, x, y, c.ev & EV.gold ? 20 : 10, c.ev & EV.gold ? ["#ffd23d", "#fff4c0", "#ffa030"] : ["#ff6a8a", "#ffc0d0", "#7affc0"], 1.1), pop(f, x, y - 9, `${up}`, c.ev & EV.gold ? "#ffd23d" : "#ffffff");
    if (c.ev & EV.die) burst(f, x, y, 26, ["#7affb0", "#2ad07a", "#ffffff"], 1.5);
  } else if (id === "firewall") {
    const c = s as Fire;
    for (const q of c.flash) if (q.t === 10) { const x = (q.c % WALL.cols) * WALL.bw + 8; const y = Math.floor(q.c / WALL.cols) * WALL.bh + WALL.top + 3; c.bricks[q.c] === 0 ? burst(f, x, y, 9, [BRICK[Math.floor(q.c / WALL.cols) % 8]!, tone(BRICK[Math.floor(q.c / WALL.cols) % 8]!, 0.4), "#ffffff"], 0.9, 0.05) : burst(f, x, y, 3, ["#ffffff", "#c8d0e0"], 0.7); }
    if (c.ev & EV.gold) pop(f, c.px >> 4, WALL.py - 12, "50", "#ffd23d");
    if (c.ev & EV.die) burst(f, c.px >> 4, WALL.py, 30, ["#ff8a3a", "#ffd23d", "#ffffff"], 1.6);
    f.trail = c.stuck || c.stop ? [] : c.balls.map((b, i) => [{ x: b.x >> 4, y: b.y >> 4 }, ...(f.trail[i] ?? [])].slice(0, 9));
  } else if (id === "swarm") {
    const c = s as Swarm;
    for (const b of c.booms) if (b.t === 0) burst(f, b.x >> 4, b.y >> 4, b.big ? 34 : 12, b.big ? ["#ffffff", "#ffd23d", "#ff6a3a", "#ff3a6a"] : ["#ffffff", "#ffd23d", "#ff8ad0", "#7ae0ff"], b.big ? 1.7 : 1.1, 0.01, 30), b.big || (up > 30 && pop(f, b.x >> 4, (b.y >> 4) - 4, `${up}`, "#ffd23d")), b.big && (f.shake = 12);
  } else if (id === "ringroad") {
    const c = s as Road;
    const x = c.x >> 4;
    const y = rowY(c.row) + 6;
    if (c.ev & EV.die) burst(f, x, y, 22, c.row < 4 && c.row > 0 ? ["#c8f0ff", "#5ab0e0", "#ffffff"] : ["#ffffff", "#ffd23d", "#ff5a6a"], 1.2, 0.06);
    if (c.ev & (EV.eat | EV.gold)) for (const i of [0, 1, 2, 3, 4]) if (c.home & (1 << i) && !f.hits.some((q) => q.x === i)) burst(f, slotX(i), ROAD.top + 4, 18, ["#ffd23d", "#5ad0ff", "#ffffff"], 1.1), pop(f, slotX(i), ROAD.top + 14, `${up}`, c.ev & EV.gold ? "#ffd23d" : "#ffffff");
    f.hits = [0, 1, 2, 3, 4].filter((i) => c.home & (1 << i)).map((i) => ({ x: i, y: 0 }));
  } else if (id === "nightline") {
    const c = s as Night;
    if (c.ev & EV.gold) pop(f, 80, 92, "+25", "#ffd23d");
    if (c.ev & EV.die) burst(f, 80, 124, 26, ["#ffb040", "#ffffff", "#ff5a3a"], 1.6, 0.05);
    if (c.boost > 0 && c.t % 2 === 0) burst(f, 80 + (c.t % 4 ? -9 : 9), 137, 2, ["#5ad0ff", "#ffffff", "#ff8a3a"], 0.8, 0.02, 14);
  } else {
    const c = s as Tower;
    const top = c.floors.at(-1)!;
    const want = 112 - Math.min(c.tall, 5) * 8;
    f.cam = f.cam ? f.cam + (want - f.cam) * 0.14 : want;
    if (c.ev & (EV.perfect | EV.drop)) f.cam = want - (c.tall > 5 ? 8 : 0); // il piano nuovo sta sopra, poi la vista lo raggiunge
    if (c.ev & EV.perfect) { for (let i = 0; i < 12; i += 1) burst(f, (top.x >> 4) + ((top.w >> 4) * i) / 11, want + 8, 1, ["#ffffff", "#ffe890", "#7ae0ff"], 1, 0.03); pop(f, (top.x + top.w / 2) >> 4, want - 14, `${up}`, "#ffe890"); }
    if (c.ev & EV.drop) burst(f, (top.x + top.w / 2) >> 4, want + 8, 8, ["#c8c0b0", "#8a8478"], 0.8);
  }
}

const BRICK = ["#ff4a5e", "#ff7a3a", "#ffb02e", "#ffe04a", "#8ae04a", "#3ad08a", "#3ab0ff", "#8a7aff"];
const pad = (n: number, k: number) => String(n).padStart(k, "0");
/** La riga in alto: punti, livello, vite. */
function hud(o: Scr, s: CabState, c: C, icon: (x: number, y: number) => void, lives = true) {
  o.p(0, 0, W, 14, "#07080f"), o.p(0, 13, W, 1, tone(c, -0.45)), o.p(0, 14, W, 1, "#030308");
  o.text(4, 5, pad(s.score, 6), "#ffffff", null), o.p(4, 11, 23, 1, tone(c, -0.2));
  const l = `LV ${s.level}`;
  o.mid(5, l, c, null);
  if (lives) for (let i = 0; i < Math.min(5, s.lives); i += 1) icon(W - 10 - i * 9, 3);
}
/** Il fondale si dipinge una volta per livello e si ricopia. */
const back = (o: Scr, f: Fx, key: string, paint: () => void) => {
  if (f.key !== key || !f.back) { const { ox, oy } = o; (o.ox = 0), (o.oy = 0), paint(), (o.ox = ox), (o.oy = oy), (f.back = o.a.slice()), (f.key = key); } else o.a.set(f.back);
};

// ------------------------------------------------------------------ COAX
const COAX_PAL = [["#0b1a1c", "#12302c", "#1f5a48"], ["#14132a", "#23224a", "#3f3c8a"], ["#1c1220", "#381c38", "#7a2c62"], ["#1a160c", "#352a14", "#7a5a1c"], ["#0c1826", "#123048", "#1f5a8a"], ["#1c100e", "#3a1c18", "#8a3a2a"]] as const;
function coax(o: Scr, s: Coax, f: Fx, t: number) {
  const pal = COAX_PAL[(s.level - 1) % 6]!;
  back(o, f, `coax${s.level}`, () => {
    // una scheda vista da vicino: piste, piazzole, qualche componente
    o.p(0, 0, W, H, pal[0]);
    const q = rnd(s.level * 77);
    for (let y = 16; y < H; y += 1) for (let x = 0; x < W; x += 1) { const z = smooth(x, y, 13, s.level) + grain(x, y, 2) * 0.12; if (z > 0.56) o.dot(x, y, tone(pal[0], 0.05)); if (x % 8 === 0 && y % 8 === 0) o.dot(x, y, tone(pal[1], 0.05)); }
    for (let i = 0; i < 15; i += 1) { let x = Math.floor(q() * 20) * 8 + 4; let y = Math.floor(q() * 16) * 8 + 20; o.disc(x, y, 2, pal[1]), o.dot(x, y, pal[0]); for (let k = 0; k < 4; k += 1) { const d = Math.floor(q() * 4); const n = 8 + Math.floor(q() * 4) * 8; const X = x + [n, -n, 0, 0][d]!; const Y = y + [0, 0, n, -n][d]!; o.line(x, y, X, Y, pal[1]), (x = X), (y = Y); } o.disc(x, y, 2, pal[1]), o.dot(x, y, pal[0]); }
    for (let i = 0; i < 4; i += 1) { const x = Math.floor(q() * 17) * 8 + 2; const y = Math.floor(q() * 13) * 8 + 20; o.p(x, y, 20, 12, tone(pal[0], -0.35)), o.p(x, y, 20, 1, tone(pal[1], 0.1)); for (let k = 0; k < 5; k += 1) o.p(x + 2 + k * 4, y - 2, 1, 2, pal[1]), o.p(x + 2 + k * 4, y + 12, 1, 2, pal[1]); }
    // i muri: connettori avvitati
    for (const c of s.walls) { const x = (c % COAX.w) * 8; const y = Math.floor(c / COAX.w) * 8 + 16; const m = pal[2]; o.p(x, y, 8, 8, tone(m, -0.1)), o.p(x, y, 8, 1, tone(m, 0.45)), o.p(x, y, 1, 8, tone(m, 0.25)), o.p(x, y + 7, 8, 1, tone(m, -0.55)), o.p(x + 7, y, 1, 8, tone(m, -0.45)), o.p(x + 2, y + 2, 4, 4, tone(m, -0.4)), o.p(x + 2, y + 2, 4, 1, tone(m, -0.6)), o.p(x + 3, y + 3, 2, 2, "#e8c860"), o.dot(x + 3, y + 3, "#fff4c0"); }
  });
  const cell = (c: number): [number, number] => [(c % COAX.w) * 8 + 4, Math.floor(c / COAX.w) * 8 + 20];
  // il dato, e quello d'oro
  { const [x, y] = cell(s.food); const b = Math.sin(t / 130) > 0 ? 1 : 0; o.glow(x, y, 11, "#ff5a8a", 0.34 + 0.12 * Math.sin(t / 160)); o.p(x - 3, y - 3 - b, 6, 6, "#c82c5c"), o.p(x - 3, y - 3 - b, 6, 1, "#ff9ab8"), o.p(x - 3, y - 3 - b, 1, 6, "#ff7a9e"), o.p(x + 2, y - 2 - b, 1, 5, "#7a1838"), o.p(x - 1, y - 1 - b, 2, 2, "#ffe0ea"), o.p(x - 2, y + 4, 4, 1, tone(pal[0], -0.5)); }
  if (s.gold >= 0 && (s.goldT > 100 || s.goldT % 14 < 8)) { const [x, y] = cell(s.gold); const w = [3, 2, 1, 0, 1, 2][Math.floor(t / 80) % 6]!; o.glow(x, y, 13, "#ffc030", 0.5), o.p(x - w, y - 3, w * 2 + 1, 7, "#e0a020"), o.p(x - w, y - 3, w * 2 + 1, 1, "#fff0a0"), o.p(x - w, y - 2, 1, 5, "#ffe070"), w > 1 && o.p(x, y - 2, 1, 5, "#a86c10"); }
  // il pacchetto: scorre fra una casella e l'altra, più sottile verso la coda
  const total = Math.max(3, 10 - s.level);
  const k = s.stop || s.dead ? 0 : Math.max(0, Math.min(1, s.wait / total));
  const at = s.body.map((c, i) => { const [x, y] = cell(c); const n = s.body[i + 1]; if (n === undefined || !k) return [x, y] as const; let dx = (n % COAX.w) - (c % COAX.w); let dy = Math.floor(n / COAX.w) - Math.floor(c / COAX.w); if (Math.abs(dx) > 1) dx = -Math.sign(dx); if (Math.abs(dy) > 1) dy = -Math.sign(dy); return [x + dx * 8 * k, y + dy * 8 * k] as const; });
  const hurt = s.dead && Math.floor(t / 90) % 2 === 0;
  const body = hurt ? "#ff5a6a" : "#22c878";
  const link = (i: number, r: number, c: C, ox = 0, oy = 0) => { const a = at[i]!; const b = at[i + 1]; if (b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 12) for (let q = 0; q <= 4; q += 1) { const x = a[0] + ((b[0] - a[0]) * q) / 4; const y = a[1] + ((b[1] - a[1]) * q) / 4; r > 1 ? o.disc(x + ox, y + oy, r, c) : o.dot(x + ox, y + oy, c); } else r > 1 && o.disc(a[0] + ox, a[1] + oy, r, c); };
  const n = at.length;
  const R = (i: number) => (i < n - 3 ? 3 : 2);
  for (let i = n - 1; i >= 0; i -= 1) link(i, R(i) , tone(pal[0], -0.6), 1, 2);
  for (let i = n - 1; i >= 0; i -= 1) link(i, R(i), tone(body, -0.45));
  for (let i = n - 1; i >= 0; i -= 1) link(i, R(i) - 1, tone(body, i % 2 ? 0 : -0.12), 0, 0);
  for (let i = n - 1; i >= 1; i -= 1) { const [x, y] = at[i]!; o.dot(x - 1, y - 1, tone(body, 0.55)), i % 3 === Math.floor(t / 120) % 3 && o.p(x, y, 1, 1, "#e8fff0"); }
  { // la testa, con gli occhi dalla parte giusta
    const [x, y] = at[0]!;
    const [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]][s.dir]! as [number, number];
    o.glow(x, y, 12, body, 0.3), o.disc(x, y, 4, tone(body, -0.45)), o.disc(x, y, 3, tone(body, 0.12)), o.p(x - 2, y - 3, 4, 1, tone(body, 0.6));
    for (const e of [-2, 2]) { const ex = x + dx * 1 + (dy ? e : 0) - (dy ? (e > 0 ? 1 : 0) : 0); const ey = y + dy * 1 + (dx ? e : 0) - (dx ? (e > 0 ? 1 : 0) : 0); o.p(ex, ey, 2, 2, "#ffffff"), o.dot(ex + (dx > 0 ? 1 : 0), ey + (dy > 0 ? 1 : 0), "#0a1420"); }
    if (s.dead) o.text(x - 2, y - 2, "X", "#ffffff");
  }
  // i dati che mancano al prossimo cavo, e la serie
  hud(o, s, "#3aff9a", (x, y) => (o.disc(x + 3, y + 3, 3, "#1a8a52"), o.disc(x + 3, y + 3, 2, "#2ae08a"), o.p(x + 3, y + 2, 1, 1, "#ffffff"), o.p(x + 5, y + 2, 1, 1, "#ffffff")));
  for (let i = 0; i < COAX.need; i += 1) o.p(37 + i * 2, 11, 1, 1, i < s.ate ? "#ff6a8a" : "#3a2430");
  if (s.combo > 1) o.text(108, 5, `X${s.combo}`, s.comboT > 60 || t % 200 < 100 ? "#ffd23d" : "#7a5a1c", null);
}

// ------------------------------------------------------------------ FIREWALL
function firewall(o: Scr, s: Fire, f: Fx, t: number) {
  back(o, f, `fire${s.level}`, () => {
    const c = ["#2a0e1c", "#1a1030", "#0e1c34", "#0c2424", "#241a0c", "#2c0e10", "#160e2c", "#1c1c24"][(s.level - 1) % 8]!;
    o.fade(0, H, tone(c, -0.5), tone(c, 0.12), 10);
    // piastre in fondo, e il calore che sale dal basso
    for (let y = 18; y < H; y += 21) for (let x = (Math.floor(y / 21) % 2) * 13 - 13; x < W; x += 26) { o.p(x, y, 25, 1, tone(c, 0.22)), o.p(x, y, 1, 20, tone(c, 0.12)), o.p(x + 25, y, 1, 21, tone(c, -0.5)), o.p(x, y + 20, 26, 1, tone(c, -0.5)), o.dot(x + 2, y + 2, tone(c, 0.4)), o.dot(x + 23, y + 18, tone(c, 0.3)); if (grain(x, y, s.level) > 0.7) for (let i = 0; i < 5; i += 1) o.p(x + 6, y + 5 + i * 2, 13, 1, tone(c, -0.35)); }
    for (let y = 16; y < H; y += 1) for (const x of [0, W - 2]) o.p(x, y, 2, 1, y % 12 < 6 ? "#4a5068" : "#363a50");
    o.p(1, 16, 1, H, "#8a92b0"), o.p(W - 2, 16, 1, H, "#22263a"), o.p(0, 15, W, 2, "#5a6080"), o.p(0, 15, W, 1, "#9aa2c0");
  });
  for (let i = 0; i < 14; i += 1) { const y = H - ((t / (22 + (i % 5) * 7) + i * 31) % 70); const x = (i * 37 + Math.sin(t / 400 + i) * 4) % W; o.veil(x, y, 1, 2, i % 3 ? "#ff7a2a" : "#ffd060", 0.5 * (1 - (H - y) / 70)); }
  // il muro
  s.bricks.forEach((b, i) => {
    if (!b) return;
    const x = (i % WALL.cols) * WALL.bw;
    const r = Math.floor(i / WALL.cols);
    const y = WALL.top + r * WALL.bh;
    const c: C = b === 9 ? "#6a7084" : BRICK[r % 8]!;
    const hit = s.flash.some((q) => q.c === i);
    o.p(x, y, 16, 6, "#0a0812"), o.p(x, y, 15, 5, hit ? "#ffffff" : c), o.p(x, y, 15, 1, tone(c, 0.5)), o.p(x, y, 1, 5, tone(c, 0.3)), o.p(x, y + 4, 15, 1, tone(c, -0.4)), o.p(x + 14, y, 1, 5, tone(c, -0.35));
    if (b === 9) o.dot(x + 2, y + 2, "#c8d0e4"), o.dot(x + 12, y + 2, "#c8d0e4"), o.line(x + 5, y + 3, x + 7, y + 1, "#9aa2b8"), o.line(x + 8, y + 3, x + 10, y + 1, "#9aa2b8");
    else if (b > 1) for (let k = 0; k < b; k += 1) o.p(x + 3 + k * 4, y + 1, 2, 3, tone(c, -0.55)), o.p(x + 3 + k * 4, y + 1, 2, 1, "#ffffff");
    else o.p(x + 3, y + 2, 4, 1, tone(c, 0.28));
    if (b === 9 && Math.floor(t / 90) % 24 === (i * 5) % 24) o.p(x + 4, y + 1, 2, 3, "#ffffff");
  });
  // i premi che scendono
  for (const d of s.drops) { const x = d.x >> 4; const y = d.y >> 4; const c = { W: "#3ab0ff", M: "#ffb02e", S: "#8a7aff", L: "#ff4a7e" }[d.k]; o.glow(x, y, 10, c, 0.4), o.p(x - 6, y - 3, 12, 7, tone(c, -0.35)), o.p(x - 5, y - 4, 10, 9, c), o.p(x - 5, y - 4, 10, 1, tone(c, 0.55)), o.p(x - 5, y + 4, 10, 1, tone(c, -0.45)), o.text(x - 1, y - 2, d.k, "#ffffff", tone(c, -0.6)); }
  // la scia, la palla
  f.trail.forEach((l) => l.forEach((q, i) => i && o.veil(q.x - (i < 4 ? 1 : 0), q.y - (i < 4 ? 1 : 0), i < 4 ? 3 : 1, i < 4 ? 3 : 1, i < 3 ? "#ffe890" : "#ff7a2a", 0.55 * (1 - i / 9))));
  for (const b of s.balls) { const x = b.x >> 4; const y = b.y >> 4; o.glow(x, y, 9, "#ffd060", 0.5), o.p(x - 1, y - 2, 3, 5, "#ffd23d"), o.p(x - 2, y - 1, 5, 3, "#ffd23d"), o.p(x - 1, y - 1, 2, 2, "#ffffff"), o.dot(x + 1, y + 1, "#e08020"); }
  // la barra
  if (!(s.stop > 0 && s.lives <= 0)) { const x = s.px >> 4; const w = s.wide > 0 ? 18 : 12; const y = WALL.py; const e = s.slow > 0 ? "#a89aff" : "#3ae0ff"; o.p(x - w, y + 5, w * 2, 1, "#08060c"), o.p(x - w, y, w * 2, 5, "#8a92b0"), o.p(x - w + 1, y, w * 2 - 2, 1, "#f0f4ff"), o.p(x - w, y + 4, w * 2, 1, "#4a5068"), o.p(x - w + 4, y + 1, w * 2 - 8, 2, "#c83a4a"), o.p(x - w + 4, y + 1, w * 2 - 8, 1, "#ff7a8a"); for (const q of [x - w, x + w - 3]) o.p(q, y, 3, 5, e), o.p(q, y, 3, 1, "#ffffff"); o.glow(x - w + 1, y + 2, 7, e, 0.35), o.glow(x + w - 2, y + 2, 7, e, 0.35); if (s.wide > 0 && s.wide < 150 && t % 160 < 80) o.veil(x - w, y, w * 2, 5, "#ffffff", 0.5); }
  if (s.stuck > 0 && !s.stop) { const x = s.px >> 4; for (let i = 1; i < 6; i += 1) o.p(x, WALL.py - 8 - i * 6 - (Math.floor(t / 90) % 6), 1, 2, i % 2 ? "#ffffff" : "#ffd23d"); }
  hud(o, s, "#ff8a3a", (x, y) => (o.p(x, y + 2, 7, 3, "#c83a4a"), o.p(x, y + 2, 7, 1, "#ff8a9a"), o.p(x, y + 2, 1, 3, "#3ae0ff"), o.p(x + 6, y + 2, 1, 3, "#3ae0ff")));
}

// ------------------------------------------------------------------ SWARM
const BUG = [
  [["..a.....a..", "...a...a...", "..bbbbbbb..", ".bbwbbbwbb.", "bbbkbbbkbbb", "bcbbbbbbbcb", "b.bccccc.bb", "...b...b..."], ["..a.....a..", "a..a...a..a", "b.bbbbbbb.b", "bbbwbbbwbbb", "bbbkbbbkbbb", ".cbbbbbbbc.", "..bccccc...", ".b.......b."]],
  [["....bbb....", "..bbbbbbb..", ".bbbbbbbbb.", "bbwkbbbwkbb", "bbbbbbbbbbb", "..cb.c.bc..", ".c..c.c..c.", "c....c....c"], ["....bbb....", "..bbbbbbb..", ".bbbbbbbbb.", "bbkwbbbkwbb", "bbbbbbbbbbb", "..bc.c.cb..", "..c.c.c.c..", "...c...c..."]],
  [["a....b....a", ".a..bbb..a.", "..bbbbbbb..", ".bbwkbwkbb.", "ccbbbbbbbcc", "c.bbccbbb.c", "...b...b...", "..a.....a.."], [".....b.....", "aa..bbb..aa", "..bbbbbbb..", "cbbwkbwkbbc", "ccbbbbbbbcc", "..bbccbbb..", "..b.....b..", ".a.......a."]],
] as const;
const BUGC = [{ a: "#7ac8ff", b: "#2f8ae8", c: "#1c4aa8", w: "#ffffff", k: "#0a0c1c" }, { a: "#ffd23d", b: "#e8a020", c: "#a85a10", w: "#ffffff", k: "#1c0c0a" }, { a: "#ff8ad8", b: "#e03a9a", c: "#8a1c6a", w: "#ffffff", k: "#1c0a1c" }] as const;
const SHIP = ["......w......", "......w......", ".....www.....", ".....wcw.....", "r....wcw....r", "w...wwcww...w", "w..wgwwwgw..w", "wwwggwwwggwww", "wwggdwwwdggww", ".wgd.www.dgw.", ".....ror....."];
const SHIPC = { w: "#e8f0ff", g: "#8a9ac0", d: "#4a5478", c: "#3ad0ff", r: "#ff4a5a", o: "#ffb02e" };
const QUEEN = ["......aa..................aa......", ".......aa................aa.......", "........aa..bbbbbbbbbb..aa........", ".........abbbbbbbbbbbbbba.........", ".......bbbbbbccccccbbbbbbbb.......", ".....bbbbbbccddddddccbbbbbbbb.....", "...bbbwwwbbcddeeeeddcbbwwwbbbbb...", "..bbbwwkkwbcdeeffeedcbwkkwwbbbbb..", ".bbbbwwkkwbcdeeffeedcbwkkwwbbbbbb.", "bbbbbbwwwbbcddeeeeddcbbwwwbbbbbbbb", "bbccbbbbbbbbccddddccbbbbbbbbbbccbb", "bcc.bbbbbbbbbbccccbbbbbbbbbbbb.ccb", "bc...bbccbbccbbbbbbccbbccbbbb...cb", "c.....bc..cb..bbbb..bc..cbb......c", ".......b..b...cbbc...b..b.........", "......c..c.....bb.....c..c........"];
function swarm(o: Scr, s: Swarm, f: Fx, t: number) {
  const hue = [["#0a0820", "#3a1c6a"], ["#06101c", "#1c4a6a"], ["#180812", "#6a1c3c"], ["#0a140c", "#1c5a3a"]][(s.level - 1) % 4]!;
  back(o, f, `swarm${s.level}`, () => {
    o.p(0, 0, W, H, hue[0]!);
    for (let y = 14; y < H; y += 1) for (let x = 0; x < W; x += 1) { const z = smooth(x, y * 1.4, 34, s.level * 3) * 0.7 + smooth(x, y, 11, s.level) * 0.3; const q = Math.floor((z - 0.42) * 7 + bayer(x, y) * 0.9); q > 0 && o.dot(x, y, mix(hue[0]!, hue[1]!, Math.min(0.8, q * 0.26))); }
    // un pianeta diverso ogni volta, mezzo in ombra
    const px = 24 + ((s.level * 47) % 110); const py = 44 + ((s.level * 29) % 40); const r = 11 + (s.level % 3) * 4; const c = ["#8a6ad0", "#c87a4a", "#4aa0a8", "#c84a6a", "#a8a04a"][s.level % 5]!;
    for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (i * i + j * j <= r * r) { const l = (-i * 0.6 - j * 0.7) / r; const q = Math.floor((l + 0.9) * 2.4 + bayer(i + 40, j + 40) * 0.8); o.dot(px + i, py + j, mix(hue[0]!, tone(c, smooth(i + 50, j * 4 + 50, 9, s.level) > 0.5 ? 0.12 : -0.08), Math.max(0.12, Math.min(0.72, q * 0.2)))); }
    if (s.level % 2) for (let a = 0; a < 90; a += 1) { const u = (a / 90) * Math.PI * 2; const x = px + Math.cos(u) * r * 1.7; const y = py + Math.sin(u) * r * 0.32; (Math.sin(u) > 0 || Math.abs(x - px) > r) && o.dot(x, y, mix(hue[0]!, "#e8d8b0", 0.5)); }
  });
  for (let i = 0; i < 46; i += 1) { const v = 1 + (i % 3); const y = 14 + ((i * 53 + (t / 1000) * 14 * v) % (H - 14)); const x = (i * 71 + 13) % W; o.dot(x, y, v === 3 ? "#ffffff" : v === 2 ? "#8a94c8" : "#4a5488"), v === 3 && o.dot(x, y - 1, "#5a6498"); }
  // lo sciame
  const fr = Math.floor(s.t / 18) % 2;
  for (const b of s.bugs) { const x = (b.x >> 4) - 5; const y = (b.y >> 4) - 4; b.st === 1 && o.glow(x + 5, y + 4, 9, BUGC[b.k]!.b, 0.35); o.art(x, y, BUG[b.k]![b.st === 1 ? Math.floor(s.t / 6) % 2 : fr]!, b.hp > 1 ? { ...BUGC[b.k]!, b: "#c8b0ff", c: "#7a5ad0" } : BUGC[b.k]!, false, b.st === 1); }
  if (s.queen) { const q = s.queen; const x = (q.x >> 4) - 17; const y = (q.y >> 4) - 8; const p = Math.sin(t / 130) > 0; const low = q.hp / q.max < 0.35; o.glow(x + 17, y + 8, 26, low ? "#ff3a4a" : "#a83aff", 0.4), o.art(x, y, QUEEN, { a: "#ffd23d", b: low ? "#c83a5a" : "#8a3ad0", c: low ? "#7a1c34" : "#54208a", d: "#ff6a9a", e: "#ffb0c8", f: p ? "#ffffff" : "#ff5a7a", w: "#ffffff", k: "#12081c" }), o.p(40, 17, 80, 3, "#1c0c24"), o.p(41, 18, (78 * q.hp) / q.max, 1, low ? "#ff5a5a" : "#d07aff"); }
  for (const b of s.mine) { const x = b.x >> 4; const y = b.y >> 4; o.p(x, y - 4, 1, 7, "#ffffff"), o.veil(x - 1, y - 3, 3, 6, "#3ad0ff", 0.55); }
  for (const b of s.theirs) { const x = b.x >> 4; const y = b.y >> 4; o.glow(x, y, 6, "#ff5a3a", 0.5), o.p(x - 1, y - 2, 2, 4, Math.floor(s.t / 4) % 2 ? "#ffd23d" : "#ff6a3a"), o.dot(x - 1, y - 1, "#ffffff"); }
  for (const b of s.booms) { const x = b.x >> 4; const y = b.y >> 4; const r = (b.big ? 1.05 : 0.6) * b.t; if (b.t < 5) o.glow(x, y, b.big ? 26 : 13, "#ffe0a0", 0.8); for (let a = 0; a < 16; a += 1) { const u = (a / 16) * Math.PI * 2 + (b.big ? 0.2 : 0); b.t < 18 && o.p(x + Math.cos(u) * r, y + Math.sin(u) * r, b.t < 9 ? 2 : 1, b.t < 9 ? 2 : 1, b.t < 5 ? "#ffffff" : b.t < 11 ? "#ffd23d" : "#e85a2a"); } }
  if (s.gone === 0 && !(s.safe > 0 && s.t % 10 < 4)) { const x = (s.x >> 4) - 6; o.glow(x + 6, SHIP_Y + 6, 9, "#ff8a2a", 0.4), o.p(x + 5, SHIP_Y + 5, 3, 2 + (s.t % 6 < 3 ? 3 : 1), "#ffb02e"), o.p(x + 6, SHIP_Y + 5, 1, 2 + (s.t % 6 < 3 ? 4 : 2), "#fff0c0"), o.art(x, SHIP_Y - 6, SHIP, SHIPC); }
  if (s.stop > 0 && s.gone === 0) s.queen ? s.t % 24 < 15 && o.mid(80, "WARNING", "#ff4a5a") : o.mid(80, `WAVE ${s.level}`, "#ffffff");
  hud(o, s, "#ff6ad0", (x, y) => (o.p(x + 3, y, 1, 7, "#e8f0ff"), o.p(x + 1, y + 4, 5, 2, "#8a9ac0"), o.p(x, y + 3, 1, 4, "#e8f0ff"), o.p(x + 6, y + 3, 1, 4, "#e8f0ff"), o.dot(x + 3, y + 3, "#3ad0ff")));
}

// ------------------------------------------------------------------ RINGROAD
/** I mezzi visti dall'alto, lunghi quanto dice la corsia. */
function truck(o: Scr, x: number, y: number, l: Lane, i: number, level: number, row: number) {
  const L = l.len;
  const z = Math.floor(grain(i, row, level) * 997);
  const c = ["#e84a4a", "#3a8ae8", "#f0f0e8", "#3ac08a", "#e87ac0", "#7a5ad8", "#e88a2a"][z % 7]!;
  const p = (a: number, b: number, w: number, h: number, q: C) => o.p(l.dir > 0 ? x + a : x + L - a - w, y + b, w, h, q);
  o.veil(x + 1, y + 9, L, 2, "#000000", 0.4);
  for (const a of l.kind === 3 ? [2, 7, L - 7] : [2, L - 6]) p(a, 0, 4, 1, "#0c0c12"), p(a, 9, 4, 1, "#0c0c12");
  if (l.kind === 3) { // un tir col rimorchio
    p(0, 1, L - 9, 8, "#d8dce8"), p(0, 1, L - 9, 1, "#ffffff"), p(0, 8, L - 9, 1, "#8a92a8"), p(2, 3, L - 13, 4, c), p(2, 3, L - 13, 1, tone(c, 0.35)); for (let k = 5; k < L - 12; k += 5) p(k, 1, 1, 8, "#b8bed0");
    p(L - 8, 1, 8, 8, c), p(L - 8, 1, 8, 1, tone(c, 0.35)), p(L - 8, 8, 8, 1, tone(c, -0.35)), p(L - 5, 2, 2, 6, "#22344e"), p(L - 5, 2, 1, 6, "#7ab0d8");
  } else if (l.kind === 2) p(0, 1, L, 8, c), p(0, 1, L, 1, tone(c, 0.35)), p(0, 8, L, 1, tone(c, -0.4)), p(2, 3, L - 9, 4, tone(c, 0.16)), p(L - 6, 2, 2, 6, "#22344e"), p(L - 6, 2, 1, 6, "#7ab0d8"), p(1, 4, 1, 2, tone(c, -0.4));
  else { const q = l.kind === 1 ? "#ffd23d" : c; p(0, 2, L, 6, q), p(1, 1, L - 3, 8, q), p(1, 1, L - 3, 1, tone(q, 0.4)), p(1, 8, L - 3, 1, tone(q, -0.4)), p(5, 2, 7, 6, "#22344e"), p(6, 2, 5, 6, tone(q, 0.12)), p(11, 3, 1, 4, "#7ab0d8"), l.kind === 1 && (p(7, 3, 3, 4, "#ffffff"), p(8, 3, 1, 4, "#22202c")); }
  p(L - 1, 2, 1, 2, "#fff8c8"), p(L - 1, 6, 1, 2, "#fff8c8"), p(0, 2, 1, 2, "#ff3a4a"), p(0, 6, 1, 2, "#ff3a4a");
  for (let k = 0; k < 9; k += 1) for (let j = -1; j <= 1; j += 1) o.veil(l.dir > 0 ? x + L + k : x - 1 - k, y + 4 + j * (1 + (k >> 2)), 1, 2, "#fff4c0", 0.2 * (1 - k / 9));
}
/** Le chiatte del canale: container, tronchi, un barcone di fiori. */
function barge(o: Scr, x: number, y: number, l: Lane, i: number, row: number, t: number) {
  const L = l.len;
  const k = l.kind;
  const b = Math.sin(t / 500 + i * 2 + row) > 0 ? 1 : 0;
  o.veil(x - 2, y + 9, L + 4, 2, "#ffffff", 0.22), o.veil(l.dir > 0 ? x - 6 : x + L, y + 4 + b, 6, 1, "#ffffff", 0.35);
  if (k === 0) { o.p(x + 1, y + 1, L - 2, 9, "#5a2c20"), o.p(x, y + 2, L, 7, "#7a3a28"), o.p(x, y + 2, L, 1, "#b86444"), o.p(x + 2, y + 3, L - 4, 5, "#8a6444"); for (let q = 0; q * 10 < L - 12; q += 1) { const c = ["#e87a2a", "#3a8ac8", "#4aa85a", "#c8404c"][(q + i + row) % 4]!; o.p(x + 3 + q * 10, y + 2, 9, 7, tone(c, -0.1)), o.p(x + 3 + q * 10, y + 2, 9, 1, tone(c, 0.35)), [2, 4, 6].forEach((d) => o.p(x + 3 + q * 10 + d, y + 3, 1, 5, tone(c, -0.3))); } }
  else if (k === 1) for (let j = 0; j < 4; j += 1) { const c = j % 2 ? "#a86c3c" : "#8a5430"; const d = (j * 3 + i) % 4; o.p(x + d / 2, y + 1 + j * 2, L - d, 2, c), o.p(x + d / 2, y + 1 + j * 2, L - d, 1, tone(c, 0.3)), o.p(x + L - d, y + 1 + j * 2, 1, 2, "#e8c890"), j === 3 && (o.p(x + 6, y + 1, 1, 8, "#d8c8a0"), o.p(x + L - 8, y + 1, 1, 8, "#d8c8a0")); }
  else { o.p(x + 2, y + 1, L - 4, 9, "#2a4a6a"), o.p(x, y + 3, L, 5, "#2a4a6a"), o.p(x + 2, y + 1, L - 4, 1, "#7aa8d0"), o.p(x + 3, y + 3, L - 6, 5, "#d8c8a0"), o.p(x + 3, y + 3, L - 6, 1, "#f0e4c0"); for (let q = 0; q < (L - 8) / 3; q += 1) o.p(x + 4 + q * 3, y + 4 + (q % 2) * 2, 2, 2, ["#ff6a8a", "#ffd23d", "#ffffff", "#c07aff"][(q + i) % 4]!); }
}
const COURIER: Record<number, readonly string[]> = {
  2: ["..hhhhh..", ".hhhhhhh.", ".hhhhhhh.", ".hffffhh.", "..jjjjj..", ".jjbbbjj.", "s.jbbbj.s", "..jbbbj..", "..kk.kk..", "..oo.oo.."],
  3: ["..hhhhh..", ".hhhhhhh.", ".hsssssh.", "..ekske..", "..sssss..", ".jjfffjj.", "s.jfffj.s", "..jjjjj..", "..kk.kk..", "..oo.oo.."],
  1: ["..hhhhh..", ".hhhhhhh.", ".hhhssss.", ".hhssek..", "..hssss..", "..jjjjj..", ".bjjjsff.", ".bjjjjff.", "..kk.kk..", "..oo..oo."],
};
function ringroad(o: Scr, s: Road, f: Fx, t: number) {
  back(o, f, `road${s.level}`, () => {
    const q = rnd(s.level * 31);
    o.p(0, 0, W, H, "#1c2028");
    // le cabine, sotto un muro di mattoni
    for (let y = 14; y < 36; y += 3) for (let x = -((y / 3) % 2) * 4; x < W; x += 8) { const c = tone("#7a3c38", (Math.floor(q() * 5) - 2) * 0.05); o.p(x, y, 7, 2, c), o.p(x, y, 7, 1, tone(c, 0.18)); }
    // il canale: la sponda di pietra e l'acqua scura
    o.fade(36, 37, "#123a5a", "#1c5a7a", 5);
    o.p(0, 34, W, 2, "#a8a090"), o.p(0, 36, W, 1, "#4a4640"), o.p(0, 70, W, 1, "#4a4640"), o.p(0, 71, W, 1, "#c0b8a4");
    // lo spartitraffico con le siepi
    o.p(0, 72, W, 12, "#8a8c94"), o.p(0, 72, W, 1, "#c0c2c8"), o.p(0, 82, W, 2, "#5a5c66");
    for (let x = 0; x < W; x += 1) for (let y = 74; y < 80; y += 1) { const z = smooth(x, y, 5, s.level) + grain(x, y, 4) * 0.3; if (x % 40 > 6 && x % 40 < 36) o.dot(x, y, z > 0.86 ? "#7ad05a" : z > 0.6 ? "#3a8a3c" : "#256030"); }
    for (let x = 10; x < W; x += 13) x % 40 > 6 && x % 40 < 34 && o.p(x, 75 + (x % 3), 1, 1, ["#ff6a8a", "#ffd23d", "#ffffff"][x % 3]!);
    // la tangenziale
    for (let y = 84; y < 132; y += 1) for (let x = 0; x < W; x += 1) { const z = grain(x, y, 3); o.dot(x, y, tone("#3a3e4a", z < 0.08 ? -0.2 : z > 0.93 ? 0.14 : Math.round((smooth(x, y * 2, 14, 2) - 0.5) * 5) * 0.03)); }
    o.p(0, 84, W, 1, "#e8e8e0"), o.p(0, 131, W, 1, "#e8e8e0"); for (let y = 96; y < 131; y += 12) for (let x = 4; x < W; x += 18) o.p(x, y, 9, 1, y === 108 ? "#ffd23d" : "#b8bac4");
    // il marciapiede, a lastre
    o.p(0, 132, W, 12, "#8a8c96"), o.p(0, 132, W, 1, "#d0d2d8"), o.p(0, 133, W, 1, "#5a5c66"); for (let x = 0; x < W; x += 12) o.p(x, 134, 1, 10, "#6a6c78"); o.p(0, 139, W, 1, "#6a6c78");
  });
  // l'acqua che si muove
  for (let y = 38; y < 70; y += 3) for (let i = 0; i < 9; i += 1) { const l = laneOf(s.level, 1 + Math.floor((y - 36) / 12))!; const x = (((i * 19 + y * 7 + (l.dir * l.v * s.t) / 22) % (W + 12)) + W + 12) % (W + 12) - 8; o.p(x, y, 4 + (i % 3) * 2, 1, i % 4 ? "#2f7a9a" : "#5ab0c8"); }
  // le cabine: quella che squilla trema e si illumina
  for (let i = 0; i < ROAD.slots; i += 1) {
    const ring = s.ring === i && !(s.home & (1 << i));
    const x = slotX(i) - 9 + (ring && t % 900 < 420 ? (Math.floor(t / 45) % 2 ? 1 : -1) : 0);
    const y = 17;
    if (ring) o.glow(x + 9, y + 9, 18, "#ffd23d", 0.42);
    o.p(x, y, 18, 19, "#8a1c28"), o.p(x + 1, y, 16, 18, "#d83a44"), o.p(x + 1, y, 16, 1, "#ff8a8a"), o.p(x + 2, y + 1, 14, 3, "#fff4dc"), o.p(x + 5, y + 2, 8, 1, "#8a1c28"), o.p(x + 3, y + 5, 12, 13, s.home & (1 << i) ? "#ffe8a0" : "#1c3048");
    if (s.home & (1 << i)) o.art(x + 5, y + 6, COURIER[3]!, KID);
    else o.p(x + 6, y + 6, 6, 8, "#2a2c38"), o.p(x + 7, y + 7, 1, 5, "#c8ccd8"), o.p(x + 9, y + 7, 2, 2, "#5aff9a"), o.p(x + 9, y + 10, 2, 2, "#8a8e9c"), o.p(x + 3, y + 5, 1, 13, "#4a7090");
    if (ring && t % 900 < 420) o.p(x - 3, y + 2, 1, 4, "#ffd23d"), o.p(x + 20, y + 2, 1, 4, "#ffd23d"), o.p(x - 5, y + 1, 1, 6, "#ffa030"), o.p(x + 22, y + 1, 1, 6, "#ffa030");
  }
  for (const row of [1, 2, 3, 5, 6, 7, 8]) { const l = laneOf(s.level, row)!; for (let i = 0; i < l.n; i += 1) { const x = Math.round(laneX(l, i, s.t) / 16); if (x > W || x + l.len < 0) continue; row < 4 ? barge(o, x, rowY(row) + 1, l, i, row, t) : truck(o, x, rowY(row) + 1, l, i, s.level, row); } }
  // chi porta il floppy: a ogni salto si stacca da terra
  if (!s.dead) {
    const h = Math.round(Math.sin((s.hop / 8) * Math.PI) * 4);
    const x = (s.x >> 4) - 4;
    const y = rowY(s.row) + 1 - Math.round((s.hy * s.hop * ROAD.rh) / 8);
    o.veil(x + 1, y + 9, 7, 2, "#000000", 0.4), o.art(x, y - h, COURIER[s.face === 0 ? 1 : s.face]!, KID, s.face === 0);
    // il floppy, tenuto in alto
    o.p(x + 1, y - h - 6, 7, 6, "#2a4ab8"), o.p(x + 1, y - h - 6, 7, 1, "#7a9aff"), o.p(x + 3, y - h - 6, 3, 2, "#d8dce8"), o.p(x + 2, y - h - 3, 5, 3, "#f0f4ff"), o.p(x + 3, y - h - 2, 3, 1, "#c83a4a");
  } else if (s.dead > 30 && s.lives >= 0) { const x = s.x >> 4; const y = rowY(s.row); s.row > 0 && s.row < 4 ? (o.disc(x, y + 6, 6 - (s.dead - 30) / 8, "#c8f0ff", 2), o.disc(x, y + 6, 4 - (s.dead - 30) / 10, "#1c5a7a", 1)) : (o.p(x - 5, y + 5, 7, 6, "#2a4ab8"), o.p(x - 3, y + 5, 3, 2, "#d8dce8"), o.text(x + 2, y - 2, "X", "#ff5a6a")); }
  hud(o, s, "#ffd23d", (x, y) => (o.p(x, y, 7, 7, "#2a4ab8"), o.p(x + 2, y, 3, 2, "#d8dce8"), o.p(x + 1, y + 4, 5, 3, "#f0f4ff")));
  const k = s.clock / ROAD.time;
  o.p(37, 11, 48, 2, "#2a1c10"), o.p(37, 11, 48 * k, 2, k < 0.25 ? (t % 240 < 120 ? "#ff3a4a" : "#ffb0b0") : k < 0.5 ? "#ffb02e" : "#5ae08a");
}
const KID = { h: "#e8b030", f: "#c88a1c", j: "#e84a5a", b: "#3a4a8a", s: "#e8b890", k: "#2a3050", o: "#f0f0f0", e: "#ffffff" };

// ------------------------------------------------------------------ NIGHTLINE
type Look = { sky: [C, C, C]; far: C; near: C; road: [C, C]; land: [C, C]; edge: [C, C] };
const LOOK: Look[] = [
  { sky: ["#0a0a2a", "#3a1c5a", "#c84a7a"], far: "#241440", near: "#160c2c", road: ["#34364a", "#3c3e54"], land: ["#1a2438", "#1f2c42"], edge: ["#ffffff", "#e83a5a"] },
  { sky: ["#04101c", "#0c3a5a", "#3a9aa8"], far: "#0c2a40", near: "#081c2c", road: ["#2e3444", "#363e50"], land: ["#10302c", "#143a34"], edge: ["#ffffff", "#3ac0c8"] },
  { sky: ["#0c0614", "#4a1424", "#f07a3a"], far: "#34101c", near: "#200a14", road: ["#383440", "#423c4a"], land: ["#34241c", "#3c2a20"], edge: ["#ffe0a0", "#e8602a"] },
  { sky: ["#02040c", "#0c1430", "#2a3a7a"], far: "#101a38", near: "#0a1024", road: ["#2c3040", "#343848"], land: ["#1c2430", "#222c3a"], edge: ["#ffffff", "#5a7aff"] },
];
function night(o: Scr, s: Night, f: Fx, t: number) {
  const L = LOOK[(s.level - 1) % 4]!;
  const HZ = 62 - hillAt(s.track, s.z);
  const cur = curveAt(s.track, s.z);
  // il cielo e la luna si dipingono una volta; la città scorre con le curve
  back(o, f, `night${s.level % 4}`, () => { o.fade(0, 46, L.sky[0], L.sky[1], 9), o.fade(46, 40, L.sky[1], L.sky[2], 8), o.p(0, 86, W, H - 86, L.land[0]); for (let i = 0; i < 60; i += 1) { const x = (i * 67) % W; const y = 15 + ((i * 41) % 34); o.dot(x, y, i % 5 ? mix(L.sky[0], "#ffffff", 0.35) : "#ffffff"); } for (let j = -9; j <= 9; j += 1) for (let i = -9; i <= 9; i += 1) { const d = Math.hypot(i, j); d < 8.6 && o.dot(122 + i, 32 + j, smooth(i + 20, j + 20, 4, 3) > 0.62 ? "#d8c8a0" : "#fff4d0"); } });
  f.cam += (cur * s.v) / 90000;
  for (const [k, c, lo, hi, w0] of [[0.5, L.far, 9, 24, 9], [1, L.near, 4, 14, 13]] as const) {
    const off = f.cam * k * 40;
    for (let i = Math.floor(off / w0) - 1; i * w0 - off < W + w0; i += 1) { const z = grain(i, k * 10, 7); const h = Math.round(lo + z * (hi - lo)); const x = Math.round(i * w0 - off); o.p(x, HZ - h, w0 - 1, h + 3, c); for (let y = HZ - h + 2; y < HZ - 1; y += 3) for (let q = 1; q < w0 - 2; q += 2) if (grain(i * 9 + q, y - HZ, 3) < 0.34) o.dot(x + q, y, grain(i + q, y - HZ, 5) < 0.7 ? "#ffc860" : "#8ad0ff"); if (z > 0.8) o.p(x + (w0 >> 1), HZ - h - 4, 1, 4, c), Math.floor(t / 500) % 2 && o.dot(x + (w0 >> 1), HZ - h - 5, "#ff3a4a"); }
  }
  // la strada, riga per riga: più è lontana, più la curva la sposta
  const rows: { y: number; x: number; w: number; z: number }[] = [];
  const at = (y: number) => { const u = (y - HZ) / (H - HZ); const z = 130 / Math.max(0.018, u) - 118; return { u, z }; };
  let bend = 0;
  const xs = new Float32Array(H + 1);
  for (let y = H; y > HZ; y -= 1) { const { u, z } = at(y); const c = curveAt(s.track, s.z + z); bend += (c / 100) * (1 - u) * 0.16 * (1 + (1 - u) * 5); xs[y] = 80 + bend - (s.x / 1000) * 66 * u * 1.1; }
  for (let y = HZ + 1; y < H; y += 1) {
    const { u, z } = at(y);
    const w = 66 * u * 1.1;
    const x = xs[y]!;
    const st = Math.floor((s.z + z) / 220) % 2;
    o.p(0, y, W, 1, L.land[st]!), o.p(x - w * 1.09, y, w * 2.18, 1, L.edge[st]!), o.p(x - w, y, w * 2, 1, L.road[st]!);
    if (u > 0.05 && st) for (const q of [-1, 1]) o.p(x + (q * w) / 3 - u, y, Math.max(1, u * 3), 1, "#e8e8f0");
    if (u > 0.3) o.veil(x - w * 0.5, y, Math.round(w), 1, "#fff0c0", 0.1 * Math.sin(Math.min(1, (u - 0.3) * 1.6) * Math.PI));
    rows.push({ y, x, w, z });
  }
  const place = (z: number) => { const u = 130 / (z + 118); const y = HZ + u * (H - HZ); const yy = Math.max(HZ + 1, Math.min(H, Math.round(y))); return { u, y, x: xs[yy]!, w: 66 * u * 1.1 }; };
  // ai bordi e in mezzo al traffico, dal fondo verso di noi
  type T = { z: number; f: () => void };
  const list: T[] = [];
  for (let i = Math.floor(s.z / 420); i < (s.z + NIGHT.far) / 420; i += 1) {
    const z = i * 420 - s.z;
    if (z < -60) continue;
    for (const side of [-1, 1]) {
      const kind = Math.floor(grain(i, side + 3, s.level) * 7);
      list.push({ z, f: () => {
        const q = place(z);
        const x = q.x + side * q.w * 1.42;
        const k = q.u;
        const y = q.y;
        if (y > H + 70 * k) return;
        if (i % 2 === 0) { // i lampioni piegati sulla strada, con il loro cerchio di luce
          o.p(x, y - 62 * k, Math.max(1, 2 * k), 62 * k, "#5a6078"), o.p(side > 0 ? x - 16 * k : x, y - 62 * k, 17 * k, Math.max(1, 1.6 * k), "#7a8098"), o.p(x - side * 17 * k - 2 * k, y - 61 * k, Math.max(1, 6 * k), Math.max(1, 2 * k), "#fff4c8"), k > 0.12 && o.glow(x - side * 15 * k, y - 60 * k, 13 * k + 2, "#ffd890", 0.7);
        } else if (kind < 3) { const c = ["#1c4a34", "#245a3a", "#183c34"][kind]!; o.p(x + side * 6 * k, y - 10 * k, Math.max(1, 3 * k), 10 * k, "#4a3024"), o.disc(x + side * 7 * k, y - 22 * k, 10 * k, tone(c, -0.2), 13 * k), o.disc(x + side * 7 * k - 2 * k, y - 25 * k, 7 * k, tone(c, 0.12), 9 * k); }
        else if (kind < 5) { const c = ["#ff4a8a", "#3ae0ff", "#ffb02e", "#7aff8a"][(i + (side > 0 ? 1 : 0)) % 4]!; o.p(x + side * 4 * k, y - 16 * k, Math.max(1, 2 * k), 16 * k, "#3a3e50"), o.p(x + side * 22 * k, y - 16 * k, Math.max(1, 2 * k), 16 * k, "#3a3e50"); const bx = side > 0 ? x : x - 28 * k; o.p(bx, y - 36 * k, 28 * k, 20 * k, c), o.p(bx + 1.4 * k, y - 34.6 * k, 25.2 * k, 17.2 * k, "#0c0c1c"), o.p(bx + 4 * k, y - 31 * k, 14 * k, Math.max(1, 3 * k), c), o.p(bx + 4 * k, y - 25 * k, 19 * k, Math.max(1, 2 * k), "#ffffff"), o.disc(bx + 22 * k, y - 29 * k, 2.4 * k, "#ffd23d"), k > 0.15 && o.glow(bx + 14 * k, y - 26 * k, 20 * k, c, 0.3); }
        else o.p(x, y - 7 * k, Math.max(1, 2 * k), 7 * k, "#e8e8f0"), o.p(x, y - 6 * k, Math.max(1, 2 * k), Math.max(1, 2 * k), side > 0 ? "#ff3a4a" : "#ffb02e");
      } });
    }
  }
  { const z = s.gate - s.z; if (z < NIGHT.far && z > -40) list.push({ z, f: () => { const q = place(z); const w = q.w * 1.2; const k = q.u; for (const d of [-1, 1]) o.p(q.x + d * w - 2 * k, q.y - 54 * k, Math.max(1, 5 * k), 54 * k, "#8a92b0"); for (let i = 0; i < 12; i += 1) o.p(q.x - w + (i * w) / 6, q.y - 58 * k, w / 6 + 1, 14 * k, i % 2 ? "#ffd23d" : "#22202c"); if (k > 0.35) o.text(q.x - 14, q.y - 54 * k, `LV ${s.level + 1}`, "#ffffff"); } }); }
  for (const c of s.cars) { const z = c.z - s.z; if (z > NIGHT.far || z < -80) continue; list.push({ z, f: () => { const q = place(z); rear(o, q.x + (c.x / 1000) * q.w, q.y, q.u * 0.92, CARS[c.k % 5]!, 0, false, t); } }); }
  let me = false;
  list.sort((a, b) => b.z - a.z).forEach((q) => { if (!me && q.z < 0) (me = true), mine(); q.f(); });
  if (!me) mine();
  function mine() {
    const spin = s.crash > 35 ? Math.sin(s.crash / 3) * 5 : 0;
    const y = 139 - (s.v > 300 && s.t % 8 < 4 ? 1 : 0);
    for (let k = 0; k < 40; k += 1) for (const d of [-1, 1]) o.veil(80 + d * (8 + k * 0.35) - k * 0.2, y - 16 - k, Math.round(k * 0.4) + 2, 1, "#fff0b0", 0.12 * (1 - k / 40));
    rear(o, 80 + spin, y, 1, { c: "#e8344a", c2: "#ffffff" }, s.lean, s.boost > 0, t);
  }
  if (s.boost > 0) for (let i = 0; i < 16; i += 1) { const a = grain(i, Math.floor(t / 50), 3) * Math.PI * 2; const r = 40 + grain(i, Math.floor(t / 50), 4) * 50; o.line(80 + Math.cos(a) * r, 80 + Math.sin(a) * r * 0.8, 80 + Math.cos(a) * (r + 14), 80 + Math.sin(a) * (r + 14) * 0.8, i % 2 ? "#5ad0ff" : "#ffffff"); }
  hud(o, s, "#5ad0ff", () => {}, false);
  const sec = Math.ceil(s.time / TPS);
  o.text(W - 14 - (sec > 9 ? 0 : -2), 5, pad(sec, 2), sec < 8 && t % 300 < 150 ? "#ff3a4a" : "#ffd23d", null), o.disc(W - 21, 7, 3, "#8a92b0"), o.disc(W - 21, 7, 2, "#f0f4ff"), o.line(W - 21, 7, W - 21, 6, "#22202c"), o.dot(W - 20, 7, "#22202c");
  // il tachimetro e il turbo
  o.text(4, 18, `${Math.round((s.v / 640) * 220)}`, "#ffffff"), o.p(4, 26, 40, 4, "#0c0c1c"), o.p(5, 27, (38 * s.turbo) / 100, 2, s.turbo >= 100 ? (t % 200 < 100 ? "#ffffff" : "#5ad0ff") : "#2a6ac8"), s.turbo >= 100 && !s.boost && t % 700 < 460 && o.text(48, 25, "TURBO", "#5ad0ff");
  const toGate = 1 - (s.gate - s.z) / NIGHT.check;
  o.p(W - 44, 19, 40, 2, "#0c0c1c"), o.p(W - 44, 19, 40 * Math.max(0, toGate), 2, "#ffd23d"), o.p(W - 45 + 40 * Math.max(0, toGate), 17, 3, 5, "#ffffff");
}
const CARS = [{ c: "#3a8ae8", c2: "#d8e8ff" }, { c: "#e8b02e", c2: "#22202c" }, { c: "#d8dce8", c2: "#8a92a8" }, { c: "#4aa85a", c2: "#c8f0c8" }, { c: "#8a5ad0", c2: "#e0c8ff" }];
/** Un'auto da dietro, grande quanto è vicina. */
function rear(o: Scr, x: number, y: number, k: number, car: { c: C; c2: C }, lean: number, turbo: boolean, t: number) {
  const p = (a: number, b: number, w: number, h: number, c: C) => o.p(x + a * k, y + b * k, Math.max(1, w * k), Math.max(1, h * k), c);
  const { c, c2 } = car;
  const l = lean * 2;
  o.veil(x - 18 * k, y - 2 * k, Math.round(36 * k), Math.max(1, Math.round(3 * k)), "#000000", 0.5);
  p(-16, -7, 6, 8, "#0c0c14"), p(10, -7, 6, 8, "#0c0c14"), k > 0.5 && (p(-15, -5 + (Math.floor(t / 40) % 3), 4, 1, "#3a3e4c"), p(11, -5 + (Math.floor(t / 40) % 3), 4, 1, "#3a3e4c"));
  p(-11 + l, -19, 22, 7, tone(c, -0.12)), p(-9 + l, -20, 18, 1, tone(c, 0.3)), p(-9 + l, -18, 18, 5, "#16203a"), p(-9 + l, -18, 18, 1, "#5a7aa8"), k > 0.4 && (p(-6 + l, -17, 4, 4, "#0a0e1c"), p(2 + l, -17, 4, 4, "#0a0e1c"));
  p(-16 + l / 2, -13, 32, 9, c), p(-16 + l / 2, -13, 32, 1, tone(c, 0.45)), p(-15 + l / 2, -12, 30, 1, tone(c, 0.18)), p(-16 + l / 2, -5, 32, 2, tone(c, -0.5));
  p(-15 + l / 2, -11, 7, 4, "#8a1020"), p(8 + l / 2, -11, 7, 4, "#8a1020"), p(-14 + l / 2, -10, 5, 2, "#ff3a4a"), p(9 + l / 2, -10, 5, 2, "#ff3a4a"), k > 0.4 && (p(-14 + l / 2, -10, 2, 1, "#ffb0b0"), p(9 + l / 2, -10, 2, 1, "#ffb0b0"));
  p(-7 + l / 2, -10, 14, 4, tone(c, -0.3)), p(-4 + l / 2, -9, 8, 3, "#f0f0e0"), k > 0.6 && p(-2 + l / 2, -8, 4, 1, "#22202c"), p(-17 + l / 2, -16, 34, 2, tone(c2, -0.05)), p(-17 + l / 2, -16, 34, 1, tone(c2, 0.3)), p(-9, -4, 4, 2, "#8a92a8"), p(5, -4, 4, 2, "#8a92a8");
  k > 0.2 && (o.glow(x - 11 * k, y - 9 * k, 8 * k + 2, "#ff2a3a", 0.4), o.glow(x + 12 * k, y - 9 * k, 8 * k + 2, "#ff2a3a", 0.4));
  if (turbo) for (const d of [-7, 7]) p(d - 2, -3, 4, 5 + (Math.floor(t / 40) % 3) * 2, "#3ab0ff"), p(d - 1, -3, 2, 3 + (Math.floor(t / 40) % 2) * 2, "#ffffff");
}

// ------------------------------------------------------------------ ANTENNA
function antenna(o: Scr, s: Tower, f: Fx, t: number) {
  const cam = f.cam || 112;
  const base = 112 - Math.min(s.tall, 5) * 8;
  const alt = s.tall + (base - cam) / 8;
  // il cielo cambia salendo: la città al tramonto, le nuvole, l'aria sottile, le stelle
  const S: [C, C][] = [["#3a4a9a", "#ff9a6a"], ["#2a5ac0", "#9ad0f0"], ["#142a7a", "#5a8ae0"], ["#0a0c34", "#2a2c7a"], ["#04040f", "#0c0c2a"]];
  const k = Math.min(3.99, alt / 14);
  const i0 = Math.floor(k);
  const step = Math.floor((k - i0) * 8) / 8;
  back(o, f, `ant${i0}:${step}`, () => o.fade(0, H, mix(S[i0]![0], S[i0 + 1]![0], step), mix(S[i0]![1], S[i0 + 1]![1], step), 12));
  if (alt > 24) for (let i = 0; i < 50; i += 1) { const y = ((i * 37 + alt * 2) % 130) + 14; Math.sin(t / 300 + i) > -0.6 && o.dot((i * 61) % W, y, i % 6 ? mix("#2a2c7a", "#ffffff", Math.min(0.7, (alt - 24) / 24)) : "#ffffff"); }
  const down = (d: number) => alt * 8 * d; // quanto è sceso il fondale
  if (alt < 34) { // il sole, i palazzi, le nuvole
    o.disc(126, 44 + down(0.3), 9, "#ffe8a0"), o.glow(126, 44 + down(0.3), 24, "#ffb060", 0.4);
    for (const [q, c, lo, hi, w0] of [[0.35, "#6a4a8a", 22, 52, 11], [0.6, "#40305e", 10, 34, 14]] as const) for (let i = 0; i * w0 < W + w0; i += 1) { const h = Math.round(lo + grain(i, q * 100, 3) * (hi - lo)); const y = 130 - h + down(q); if (y > H) continue; o.p(i * w0 - 4, y, w0 - 1, 160, c), o.p(i * w0 - 4, y, w0 - 1, 1, tone(c, 0.2)); for (let j = y + 3; j < H; j += 4) for (let u = 2; u < w0 - 3; u += 3) grain(i * 7 + u, j - Math.round(y), 5) < 0.45 && o.p(i * w0 - 4 + u, j, 1, 2, "#ffd080"); }
  }
  for (let i = 0; i < 9; i += 1) { const h0 = 6 + i * 5; const y = 60 - (h0 - alt) * 9; if (y < -10 || y > H + 10) continue; const x = ((i * 53 + (t / 1000) * (3 + (i % 3) * 2)) % (W + 50)) - 40; const c = mix("#ffffff", S[Math.min(4, i0 + 1)]![1], 0.3); if (h0 < 38) { o.disc(x + 8, y, 6, c, 4), o.disc(x + 17, y - 3, 8, tone(c, 0.1), 6), o.disc(x + 28, y, 7, c, 4), o.p(x + 2, y + 2, 33, 3, tone(c, -0.1)), o.p(x + 5, y + 4, 27, 1, tone(c, -0.22)); } else { o.p(x + 6, y, 9, 5, "#c8d0e0"), o.p(x + 6, y, 9, 1, "#ffffff"), o.p(x - 4, y + 1, 9, 3, "#2a5ac0"), o.p(x + 16, y + 1, 9, 3, "#2a5ac0"), [0, 3, 6].forEach((d) => (o.p(x - 4 + d, y + 1, 1, 3, "#7ab0ff"), o.p(x + 16 + d, y + 1, 1, 3, "#7ab0ff"))), o.p(x + 10, y - 4, 1, 4, "#c8d0e0"), Math.floor(t / 400) % 2 && o.dot(x + 10, y - 5, "#ff3a4a"); } }
  // il terreno
  { const g = cam + 8 * (s.tall + 1); if (g < H) { o.p(0, g, W, H - g, "#2c2438"), o.p(0, g, W, 2, "#5a4a6a"); for (let x = 3; x < W; x += 22) o.p(x, g + 6, 10, 1, "#e8d080"); o.p(20, g - 9, 1, 9, "#4a3c58"), o.disc(20, g - 13, 5, "#2c5a4a"), o.p(144, g - 7, 1, 7, "#4a3c58"), o.disc(144, g - 11, 4, "#34684c"); } }
  const floor = (x: number, w: number, y: number, n: number, bright = false) => {
    if (y > H || w < 1) return;
    const c = HUES[Math.floor(n / 3) % HUES.length]!;
    o.p(x, y, w, 8, bright ? "#ffffff" : c), o.p(x, y, w, 1, tone(c, 0.5)), o.p(x, y + 7, w, 1, tone(c, -0.5)), o.p(x, y, 1, 8, tone(c, 0.28)), o.p(x + w - 1, y, 1, 8, tone(c, -0.35)), o.p(x + w - 3, y + 1, 2, 6, tone(c, -0.15));
    for (let i = 2; i < w - 4; i += 5) { const on = grain(n, i, 7) > 0.3; o.p(x + i, y + 2, 3, 4, on ? "#ffe8a0" : "#1c2440"), on ? (o.p(x + i, y + 2, 3, 1, "#ffffff"), grain(n, i, 9) > 0.8 && o.p(x + i + 1, y + 4, 1, 2, "#5a3a2a")) : o.p(x + i, y + 2, 1, 1, "#5a7ab0"); }
    n % 5 === 4 && o.p(x - 1, y, w + 2, 1, "#f0ece0");
  };
  const n = s.floors.length;
  s.floors.forEach((q, i) => floor(Math.round(q.x / 16), Math.round(q.w / 16), Math.round(cam) + (n - 1 - i) * 8, s.tall - (n - 1 - i), f.flash > 8 && i > n - 4));
  for (const c of s.cut) floor((c.x >> 4) + c.side * c.t * 0.5, c.w >> 4, cam + (s.tall - c.y - 1) * 8 + c.t * c.t * 0.07, c.y + 1);
  if (!s.over) { // la gru: il cavo, il gancio, il piano che dondola
    const x = s.cur.x >> 4;
    const w = s.cur.w >> 4;
    const y = Math.round(cam) - 20 + (s.fall ? (5 - s.fall) * 3 : 0);
    const m = x + (w >> 1);
    o.p(0, 15, W, 3, "#e8a820"), o.p(0, 15, W, 1, "#ffe080"); for (let i = (Math.floor(x / 4) % 8) - 8; i < W; i += 8) o.p(i, 16, 3, 2, "#22202c");
    o.p(m - 5, 17, 11, 4, "#5a6078"), o.p(m - 5, 17, 11, 1, "#a8b0c8"), !s.fall && (o.line(m, 21, m, y - 5, "#c8ccd8"), o.line(m, y - 5, x + 2, y, "#8a92a8"), o.line(m, y - 5, x + w - 3, y, "#8a92a8"), o.p(m - 1, y - 6, 3, 2, "#ffd23d")), floor(x, w, y, s.tall + 1);
    const q = s.floors.at(-1)!;
    if (s.tall < 3) for (const e of [q.x >> 4, (q.x + q.w) >> 4]) for (let j = y + 9; j < cam; j += 3) o.dot(e, j, "#ffffff");
  }
  // in cima, la luce di segnalazione e l'altezza
  hud(o, s, "#ffb02e", () => {}, false);
  o.text(W - 6 - wordW(`${s.tall}`), 5, `${s.tall}`, "#ffffff", null), o.p(W - 24, 4, 5, 7, "#ffb02e"), o.p(W - 23, 5, 1, 1, "#22202c"), o.p(W - 21, 5, 1, 1, "#22202c"), o.p(W - 23, 7, 1, 1, "#22202c"), o.p(W - 21, 7, 1, 1, "#22202c"), o.p(W - 22, 9, 1, 2, "#22202c");
  if (s.streak > 1) for (let i = 0; i < 5; i += 1) o.p(66 + i * 6, 22, 4, 2, i < s.streak % 5 || s.streak % 5 === 0 ? "#ffe890" : "#2a2c4a");
}
const HUES = ["#c84a5a", "#d87a3a", "#c8a03a", "#5a9a5a", "#3a8aa8", "#5a6ac8", "#8a5ab8", "#b84a8a"];

// ------------------------------------------------------------------
const DRAW = { coax, firewall, swarm, ringroad, nightline: night, antenna } as unknown as Record<CabId, (o: Scr, s: CabState, f: Fx, t: number) => void>;
const scr = new Scr();
/** Disegna un'immagine della partita. t: millisecondi, solo per quello che si muove da sé. */
export function drawCab(g: CanvasRenderingContext2D, id: CabId, s: CabState, f: Fx, t: number, calm = false, demo = false) {
  const o = scr;
  o.ox = f.shake && !calm ? (f.shake % 4 < 2 ? 1 : -1) * Math.ceil(f.shake / 7) : 0, (o.oy = 0);
  DRAW[id](o, s, f, t);
  for (const q of f.parts) o.p(q.x, q.y, q.w, q.w, q.t > q.life * 0.65 ? tone(q.c, -0.4) : q.c);
  o.ox = 0;
  for (const q of f.pops) o.text(q.x, q.y - q.t * 0.3, q.w, q.t > 34 ? tone(q.c, -0.4) : q.c);
  if (f.flash > 0 && !calm) o.veil(0, 14, W, H - 14, "#ffffff", Math.min(0.5, f.flash / 28));
  if (demo) { // la dimostrazione: si capisce che aspetta un gettone
    o.veil(0, 96, W, 13, "#05060f", 0.55);
    if (t % 1400 < 900) o.mid(100, "INSERT COIN", "#ffd23d");
  }
  o.flush(g);
}
