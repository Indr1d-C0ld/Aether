// I cabinati della sala giochi: le regole, e basta. Il disegno sta in client/src/arcade-art.ts.
// Ogni gioco è una macchina che fa sempre la stessa cosa: stesso seme e stessi comandi danno la stessa partita. Il client
// gioca e registra quando cambiano i comandi; il server rigioca la registrazione e il punteggio lo calcola lui.
// Qui dentro solo numeri interi, così il conto torna uguale su qualunque macchina.

export const CAB_W = 160;
export const CAB_H = 144;
/** Passi al secondo. */
export const TPS = 60;
/** Dopo otto minuti la partita finisce comunque. */
export const MAX_T = TPS * 60 * 8;
/** I comandi, sommati: sinistra, destra, su, giù, bottone. */
export const L = 1;
export const R = 2;
export const U = 4;
export const D = 8;
export const A = 16;
/** Quello che è appena successo: serve ai suoni e ai lampi. */
export const EV = { bip: 1, eat: 2, gold: 4, hit: 8, die: 16, level: 32, shot: 64, boom: 128, drop: 256, perfect: 512 } as const;

export type CabId = "coax" | "firewall" | "swarm" | "ringroad" | "nightline" | "antenna";
export type Base = { t: number; r: number; score: number; lives: number; level: number; over: boolean; ev: number; held: number; tap: number };
const base = (seed: number, lives: number): Base => ({ t: 0, r: seed | 0, score: 0, lives, level: 1, over: false, ev: 0, held: 0, tap: 0 });
function rand(s: Base, n: number): number {
  s.r = (s.r + 0x6d2b79f5) | 0;
  let t = Math.imul(s.r ^ (s.r >>> 15), s.r | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % n;
}
/** Un numero fisso per due numeri: le corsie e le curve non dipendono da quando le guardi. */
const fix = (a: number, b: number, n: number) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % n;
};
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
/** Un'onda a triangolo fra -a e a, che si ripete ogni p passi. */
const tri = (t: number, p: number, a: number) => {
  const k = ((t % p) + p) % p;
  const q = Math.floor((k * 4 * a) / p);
  return q < a ? q : q < 3 * a ? 2 * a - q : q - 4 * a;
};

// ------------------------------------------------------------------ COAX: il pacchetto che si allunga nel cavo
export const COAX = { w: 20, h: 16, need: 10 };
export type Coax = Base & { body: number[]; dir: number; turns: number[]; wait: number; grow: number; food: number; gold: number; goldT: number; walls: number[]; ate: number; combo: number; comboT: number; stop: number; dead: boolean };
const CDX = [-1, 1, 0, 0];
const CDY = [0, 0, -1, 1];
function coaxWalls(level: number): number[] {
  const out: number[] = [];
  const k = (level - 1) % 6;
  for (let y = 0; y < COAX.h; y += 1)
    for (let x = 0; x < COAX.w; x += 1) {
      const row = y === 8; // la riga da cui si riparte resta libera
      const hit =
        k === 1 ? (y === 4 || y === 11) && x > 4 && x < 15
        : k === 2 ? ((x === 3 || x === 16) && (y < 6 || y > 10) && y > 1 && y < 14) || ((y === 2 || y === 13) && (x < 7 || x > 12) && x > 2 && x < 17)
        : k === 3 ? (x === 9 || x === 10) && !(y > 5 && y < 11)
        : k === 4 ? x % 4 === 2 && y % 4 === 2
        : k === 5 ? (y === 3 && x < 14) || (y === 12 && x > 5) || (y === 6 && x > 11 && x < 18) || (y === 10 && x > 1 && x < 8)
        : false;
      if (hit && !row) out.push(y * COAX.w + x);
    }
  return out;
}
function coaxStart(s: Coax) {
  s.body = [7, 6, 5, 4].map((x) => 8 * COAX.w + x);
  s.dir = 1;
  s.turns = [];
  s.wait = 12;
  s.grow = 2;
  s.combo = 0;
  s.comboT = 0;
}
function coaxFree(s: Coax): number {
  for (let i = 0; i < 400; i += 1) {
    const c = rand(s, COAX.w * COAX.h);
    if (!s.body.includes(c) && !s.walls.includes(c) && c !== s.food && c !== s.gold) return c;
  }
  return 0;
}
const coax = {
  init(seed: number): Coax {
    const s: Coax = { ...base(seed, 3), body: [], dir: 1, turns: [], wait: 12, grow: 2, food: -1, gold: -1, goldT: 0, walls: [], ate: 0, combo: 0, comboT: 0, stop: 60, dead: false };
    coaxStart(s);
    s.food = coaxFree(s);
    return s;
  },
  step(s: Coax) {
    if (s.stop > 0) {
      s.stop -= 1;
      if (s.stop === 0 && s.dead) {
        s.dead = false;
        if (s.lives <= 0) return void (s.over = true);
        coaxStart(s);
      }
      if (s.dead) return;
    }
    for (const [d, b] of [[0, L], [1, R], [2, U], [3, D]] as const) if (s.tap & b && s.turns.length < 3) s.turns.push(d);
    if (s.stop > 0) return;
    if (s.comboT > 0 && --s.comboT === 0) s.combo = 0;
    if (s.gold >= 0 && --s.goldT <= 0) s.gold = -1;
    if (--s.wait > 0) return;
    s.wait = Math.max(3, 10 - s.level);
    while (s.turns.length) {
      const d = s.turns.shift()!;
      if (d >> 1 !== s.dir >> 1) {
        s.dir = d;
        break;
      }
    }
    const h = s.body[0]!;
    const x = ((h % COAX.w) + CDX[s.dir]! + COAX.w) % COAX.w;
    const y = (Math.floor(h / COAX.w) + CDY[s.dir]! + COAX.h) % COAX.h;
    const c = y * COAX.w + x;
    if (s.grow > 0) s.grow -= 1;
    else s.body.pop();
    if (s.body.includes(c) || s.walls.includes(c)) {
      s.body.unshift(c);
      s.lives -= 1;
      s.dead = true;
      s.stop = 70;
      s.ev |= EV.die;
      return;
    }
    s.body.unshift(c);
    if (c === s.food) {
      s.combo = Math.min(9, s.combo + 1);
      s.comboT = 200;
      s.score += 10 * s.level + 5 * (s.combo - 1);
      s.grow += 3;
      s.ate += 1;
      s.ev |= EV.eat;
      if (s.ate >= COAX.need) {
        s.score += 100 * s.level;
        s.level += 1;
        s.ate = 0;
        s.walls = coaxWalls(s.level);
        s.gold = -1;
        coaxStart(s);
        s.stop = 80;
        s.ev |= EV.level;
      } else if (s.ate % 4 === 0) (s.gold = coaxFree(s)), (s.goldT = 420);
      s.food = coaxFree(s);
    } else if (c === s.gold) {
      s.score += 50 * s.level;
      s.gold = -1;
      s.ev |= EV.gold;
    }
  },
};

// ------------------------------------------------------------------ FIREWALL: il muro da buttare giù
export const WALL = { cols: 10, rows: 8, bw: 16, bh: 6, top: 30, py: 134 };
export type Ball = { x: number; y: number; dx: number; dy: number };
export type Drop = { x: number; y: number; k: "W" | "M" | "S" | "L" };
export type Fire = Base & { px: number; wide: number; slow: number; balls: Ball[]; stuck: number; bricks: number[]; drops: Drop[]; heat: number; idle: number; chain: number; stop: number; flash: { c: number; t: number }[] };
const DIRS = [[-52, -37], [-45, -45], [-34, -54], [-18, -61], [-6, -64], [6, -64], [18, -61], [34, -54], [45, -45], [52, -37]] as const;
function wallOf(level: number): number[] {
  const k = (level - 1) % 8;
  const hard = level > 8 ? 1 : 0;
  return Array.from({ length: WALL.cols * WALL.rows }, (_, i) => {
    const c = i % WALL.cols;
    const r = Math.floor(i / WALL.cols);
    const m = Math.min(c, 9 - c); // simmetrico
    const v =
      k === 0 ? (r < 5 ? 1 : 0)
      : k === 1 ? ((c + r) % 2 === 0 && r < 7 ? 1 : 0)
      : k === 2 ? (r <= m + 2 && r < 7 ? (r === 0 ? 2 : 1) : 0)
      : k === 3 ? (m % 2 === 0 ? (r % 3 === 0 ? 2 : 1) : 0)
      : k === 4 ? (r === 6 && m > 0 && m < 4 ? 9 : r < 5 ? (r === 4 ? 2 : 1) : 0)
      : k === 5 ? (m === 0 || r === 0 || r === 7 ? (r === 7 ? (m === 4 ? 0 : 2) : 1) : m > 1 && r > 1 && r < 6 ? 1 : 0)
      : k === 6 ? (Math.abs(r - 3) + (4 - m) < 5 ? (Math.abs(r - 3) + (4 - m) < 2 ? 3 : 1) : m === 0 && r % 2 ? 9 : 0)
      : r % 2 === 0 ? (m === 2 ? 9 : 2) : 1;
    return v > 0 && v < 3 ? v + hard : v;
  });
}
const paddle = (s: Fire) => (s.wide > 0 ? 18 : 12);
export const fireSpeed = (s: Fire) => Math.min(58, 26 + s.level * 2 + Math.floor(s.heat / 300) * 2) - (s.slow > 0 ? 10 : 0);
function serve(s: Fire) {
  s.balls = [{ x: s.px, y: (WALL.py - 3) * 16, dx: 18, dy: -61 }];
  s.stuck = 150;
  s.heat = 0;
  s.chain = 0;
}
const firewall = {
  init(seed: number): Fire {
    const s: Fire = { ...base(seed, 3), px: 80 * 16, wide: 0, slow: 0, balls: [], stuck: 0, bricks: wallOf(1), drops: [], heat: 0, idle: 0, chain: 0, stop: 40, flash: [] };
    serve(s);
    return s;
  },
  step(s: Fire, m: number) {
    s.flash = s.flash.filter((f) => --f.t > 0);
    if (s.stop > 0 && --s.stop > 0) return;
    const half = paddle(s) * 16;
    if (m & L) s.px -= 44;
    if (m & R) s.px += 44;
    s.px = clamp(s.px, half, CAB_W * 16 - half);
    if (s.wide > 0) s.wide -= 1;
    if (s.slow > 0) s.slow -= 1;
    if (s.stuck > 0) {
      s.stuck -= 1;
      s.balls[0]!.x = s.px;
      if (s.tap & A || s.stuck === 0) (s.stuck = 0), (s.balls[0]!.dx = [-34, -18, 18, 34][rand(s, 4)]!), (s.balls[0]!.dy = -58), (s.ev |= EV.shot);
      return;
    }
    s.heat += 1;
    s.idle += 1;
    const v = fireSpeed(s);
    for (const b of s.balls) {
      b.x += Math.trunc((b.dx * v) / 64);
      if (b.x < 32) (b.x = 64 - b.x), (b.dx = -b.dx), (s.ev |= EV.bip);
      if (b.x > CAB_W * 16 - 32) (b.x = 2 * (CAB_W * 16 - 32) - b.x), (b.dx = -b.dx), (s.ev |= EV.bip);
      if (smash(s, b, true)) b.dx = -b.dx;
      b.y += Math.trunc((b.dy * v) / 64);
      if (b.y < 18 * 16) (b.y = 36 * 16 - b.y), (b.dy = -b.dy), (s.ev |= EV.bip);
      if (smash(s, b, false)) b.dy = -b.dy;
      if (b.dy > 0 && b.y >= (WALL.py - 2) * 16 && b.y < (WALL.py + 4) * 16 && Math.abs(b.x - s.px) <= half + 24) {
        let k = clamp(Math.floor(((b.x - s.px + half) * 10) / (half * 2)), 0, 9);
        // dopo un po' che gira a vuoto cambia strada da sola
        if (s.idle > 420) k = clamp(k + (rand(s, 2) ? 2 : -2), 0, 9);
        [b.dx, b.dy] = DIRS[k]!;
        b.y = (WALL.py - 3) * 16;
        s.chain = 0;
        s.ev |= EV.hit;
      }
    }
    s.balls = s.balls.filter((b) => b.y < CAB_H * 16 + 40);
    for (const d of s.drops) {
      d.y += 11;
      if (d.y > (WALL.py - 4) * 16 && d.y < (WALL.py + 6) * 16 && Math.abs(d.x - s.px) < half + 80) {
        d.y = 9999;
        s.score += 50;
        s.ev |= EV.gold;
        if (d.k === "W") s.wide = 900;
        else if (d.k === "S") s.slow = 700;
        else if (d.k === "L") s.lives = Math.min(5, s.lives + 1);
        else {
          const b = s.balls[0];
          if (b && s.balls.length < 4) s.balls.push({ x: b.x, y: b.y, dx: -b.dx || 18, dy: b.dy }, { x: b.x, y: b.y, dx: b.dx > 0 ? 45 : -45, dy: -45 });
        }
      }
    }
    s.drops = s.drops.filter((d) => d.y < CAB_H * 16);
    if (!s.bricks.some((b) => b > 0 && b < 9)) {
      s.score += 250 * s.level;
      s.level += 1;
      s.bricks = wallOf(s.level);
      s.drops = [];
      s.wide = s.slow = 0;
      s.stop = 70;
      serve(s);
      s.ev |= EV.level;
    } else if (!s.balls.length) {
      s.lives -= 1;
      s.ev |= EV.die;
      s.drops = [];
      s.wide = s.slow = 0;
      if (s.lives <= 0) s.over = true;
      else (s.stop = 50), serve(s);
    }
  },
};
/** Il punto davanti alla palla tocca un mattone? Lo rompe, e dice se c'è stato il rimbalzo. */
function smash(s: Fire, b: Ball, side: boolean): boolean {
  const x = (b.x >> 4) + (side ? sign(b.dx) * 2 : 0);
  const y = (b.y >> 4) + (side ? 0 : sign(b.dy) * 2);
  const r = Math.floor((y - WALL.top) / WALL.bh);
  const c = Math.floor(x / WALL.bw);
  if (r < 0 || r >= WALL.rows || c < 0 || c >= WALL.cols) return false;
  const i = r * WALL.cols + c;
  const h = s.bricks[i]!;
  if (!h) return false;
  s.idle = 0;
  if (h === 9) return (s.ev |= EV.bip), true;
  s.bricks[i] = h - 1;
  s.flash.push({ c: i, t: 10 });
  if (h > 1) return (s.score += 5), (s.ev |= EV.hit), true;
  s.chain += 1;
  s.score += 10 + 2 * (WALL.rows - r) + Math.min(10, s.chain - 1) * 5;
  s.ev |= EV.eat;
  if (rand(s, 100) < 13) s.drops.push({ x: (c * WALL.bw + 8) * 16, y: (WALL.top + r * WALL.bh + 3) * 16, k: rand(s, 12) === 0 ? "L" : (["W", "M", "S"] as const)[rand(s, 3)]! });
  return true;
}

// ------------------------------------------------------------------ SWARM: lo sciame
/** st: 0 in formazione, 1 in picchiata, 2 che rientra. */
export type Bug = { k: number; hx: number; hy: number; st: number; x: number; y: number; vx: number; hp: number };
export type Shot = { x: number; y: number; vx: number; vy: number };
export type Swarm = Base & { x: number; cool: number; safe: number; gone: number; bugs: Bug[]; mine: Shot[]; theirs: Shot[]; queen: { x: number; y: number; hp: number; max: number; t: number } | null; age: number; stop: number; booms: { x: number; y: number; t: number; big: boolean }[]; hurt: boolean };
export const SHIP_Y = 133;
function wave(s: Swarm) {
  const w = s.level;
  s.age = 0;
  s.hurt = false;
  s.stop = 70;
  s.theirs = [];
  s.bugs = [];
  s.queen = null;
  if (w % 4 === 0) s.queen = { x: 80 * 16, y: 40 * 16, hp: 18 + w * 3, max: 18 + w * 3, t: 0 };
  const shape = s.queen ? 9 : (w - 1) % 5;
  for (let r = 0; r < 4; r += 1)
    for (let c = 0; c < 8; c += 1) {
      const m = Math.min(c, 7 - c);
      const on = shape === 0 ? true : shape === 1 ? (c + r) % 2 === 0 || r === 0 : shape === 2 ? m >= r - 0 || r === 0 : shape === 3 ? m <= 3 - r || r === 3 : shape === 4 ? m !== 1 : r === 3 && m > 0;
      if (!on) continue;
      const k = r === 0 ? 2 : r === 1 ? 1 : 0;
      s.bugs.push({ k, hx: (c * 16 + 24) * 16, hy: (r * 12 + 28) * 16, st: 0, x: 0, y: 0, vx: 0, hp: k === 2 && w > 4 ? 2 : 1 });
    }
}
const swarm = {
  init(seed: number): Swarm {
    const s: Swarm = { ...base(seed, 3), x: 80 * 16, cool: 0, safe: 0, gone: 0, bugs: [], mine: [], theirs: [], queen: null, age: 0, stop: 0, booms: [], hurt: false };
    wave(s);
    return s;
  },
  step(s: Swarm, m: number) {
    s.booms = s.booms.filter((b) => ++b.t < 22);
    if (s.gone > 0) {
      if (--s.gone === 0) {
        if (s.lives <= 0) return void (s.over = true);
        s.x = 80 * 16;
        s.safe = 130;
        s.theirs = [];
      }
    } else {
      if (m & L) s.x -= 34;
      if (m & R) s.x += 34;
      s.x = clamp(s.x, 9 * 16, (CAB_W - 9) * 16);
      if (s.safe > 0) s.safe -= 1;
      if (s.cool > 0) s.cool -= 1;
      if (m & A && !s.cool && s.mine.length < 3) s.mine.push({ x: s.x, y: (SHIP_Y - 7) * 16, vx: 0, vy: -66 }), (s.cool = 11), (s.ev |= EV.shot);
    }
    const w = s.level;
    s.age += 1;
    const sway = tri(s.age, 360, 14 * 16);
    const sink = Math.min(26 * 16, Math.floor((s.age * (4 + w)) / 26));
    if (s.stop > 0) s.stop -= 1;
    else if (s.gone === 0) {
      const every = Math.max(34, 170 - w * 14);
      if (s.age % every === 0) {
        const ready = s.bugs.filter((b) => b.st === 0);
        if (ready.length && s.bugs.filter((b) => b.st === 1).length < 1 + Math.floor(w / 2)) {
          const b = ready[rand(s, ready.length)]!;
          b.st = 1;
          b.vx = b.x < 80 * 16 ? -14 : 14;
          s.ev |= EV.drop;
        }
      }
      if (s.age % Math.max(38, 150 - w * 11) === 7 && s.bugs.length) {
        const b = s.bugs[rand(s, s.bugs.length)]!;
        if (b.y < 100 * 16) s.theirs.push({ x: b.x, y: b.y + 64, vx: 0, vy: 17 + Math.min(16, w * 2) });
      }
    }
    for (const b of s.bugs) {
      const hx = b.hx + sway;
      const hy = b.hy + sink;
      if (b.st === 0) (b.x = hx), (b.y = hy);
      else if (b.st === 1) {
        b.vx = clamp(b.vx + sign(s.x - b.x), -26 - w, 26 + w);
        b.x += b.vx;
        b.y += 15 + Math.min(14, w * 2);
        if (b.y % 512 < 20 && b.y > 60 * 16 && b.y < 108 * 16) s.theirs.push({ x: b.x, y: b.y + 60, vx: sign(s.x - b.x) * 5, vy: 24 + Math.min(12, w) });
        if (b.y > (CAB_H + 8) * 16) (b.st = 2), (b.y = 10 * 16), (b.x = hx);
      } else {
        b.x = hx;
        b.y += 14;
        if (b.y >= hy) b.st = 0;
      }
    }
    const q = s.queen;
    if (q) {
      q.t += 1;
      q.x = 80 * 16 + tri(q.t, 420, 52 * 16);
      q.y = 40 * 16 + tri(q.t, 260, 9 * 16);
      if (s.stop === 0 && s.gone === 0 && q.t % Math.max(46, 100 - w * 4) === 0) for (const vx of [-12, 0, 12]) s.theirs.push({ x: q.x, y: q.y + 160, vx, vy: 24 + Math.min(12, w) });
    }
    for (const b of s.mine) {
      b.y += b.vy;
      const hit = s.bugs.find((e) => Math.abs(e.x - b.x) < 6 * 16 && Math.abs(e.y - b.y) < 6 * 16);
      if (hit) {
        b.y = -999;
        if (--hit.hp > 0) s.ev |= EV.hit;
        else {
          s.score += [20, 40, 80][hit.k]! * (hit.st === 1 ? 2 : 1);
          s.booms.push({ x: hit.x, y: hit.y, t: 0, big: false });
          s.ev |= EV.boom;
        }
      } else if (q && q.hp > 0 && Math.abs(q.x - b.x) < 17 * 16 && Math.abs(q.y - b.y) < 9 * 16) {
        b.y = -999;
        q.hp -= 1;
        s.score += 10;
        s.ev |= EV.hit;
        if (q.hp <= 0) {
          s.score += 1000;
          s.booms.push({ x: q.x - 160, y: q.y, t: 0, big: true }, { x: q.x + 160, y: q.y + 40, t: 4, big: true });
          s.queen = null;
          s.ev |= EV.boom | EV.gold;
        }
      }
    }
    s.bugs = s.bugs.filter((b) => b.hp > 0);
    s.mine = s.mine.filter((b) => b.y > 14 * 16);
    for (const b of s.theirs) (b.x += b.vx), (b.y += b.vy);
    if (s.gone === 0 && s.safe === 0) {
      const near = (o: { x: number; y: number }, r: number) => Math.abs(o.x - s.x) < r * 16 && Math.abs(o.y - SHIP_Y * 16) < r * 16;
      const shot = s.theirs.find((b) => near(b, 4));
      const bug = s.bugs.find((b) => near(b, 8));
      if (shot || bug) {
        if (bug) bug.hp = 0;
        if (shot) shot.y = 9999;
        s.lives -= 1;
        s.gone = 80;
        s.hurt = true;
        s.booms.push({ x: s.x, y: SHIP_Y * 16, t: 0, big: true });
        s.ev |= EV.die;
        s.bugs = s.bugs.filter((b) => b.hp > 0);
      }
    }
    s.theirs = s.theirs.filter((b) => b.y < CAB_H * 16);
    if (!s.bugs.length && !s.queen && s.gone === 0) {
      s.score += 150 * w + (s.hurt ? 0 : 200);
      s.level += 1;
      s.ev |= EV.level;
      wave(s);
    }
  },
};

// ------------------------------------------------------------------ RINGROAD: attraversare la tangenziale
/** Righe alte dodici pixel, dall'alto: 0 le cabine, 1-3 il canale, 4 lo spartitraffico, 5-8 le corsie, 9 il marciapiede. */
export const ROAD = { rows: 10, rh: 12, top: 24, slots: 5, time: 1800 };
export type Lane = { dir: number; v: number; len: number; gap: number; n: number; kind: number };
export type Road = Base & { row: number; x: number; hop: number; hx: number; hy: number; face: number; home: number; ring: number; clock: number; best: number; stop: number; dead: number };
/** Una corsia, secondo il livello: verso, passo (1/16 di pixel), lunghezza dei mezzi, distanza fra uno e l'altro. */
export function laneOf(level: number, row: number): Lane | null {
  if (row < 1 || row > 8 || row === 4) return null;
  const f = Math.min(10, level - 1);
  const z = fix(level, row, 1000);
  const dir = (row + (level % 2)) % 2 ? 1 : -1;
  if (row < 4) {
    const len = [52, 44, 36][(row + (z % 3)) % 3]! - Math.min(12, f * 2);
    const gap = len + 30 + (z % 14) + f;
    return { dir, v: 7 + row * 2 + (z % 4) + f, len, gap, n: Math.ceil((CAB_W + len + gap) / gap), kind: (row + z) % 3 };
  }
  const kind = row === 5 ? 3 : (z + row) % 3; // 0 auto, 1 taxi, 2 furgone, 3 tir
  const len = [18, 18, 22, 34][kind]!;
  const gap = len + 58 + (z % 26) - Math.min(28, f * 4);
  return { dir, v: (row === 7 ? 17 : 9 + (z % 5)) + f * 2, len, gap, n: Math.ceil((CAB_W + len + gap) / gap), kind };
}
/** Dove sta il mezzo i-esimo della corsia al passo t (sedicesimi di pixel, bordo sinistro). */
export function laneX(l: Lane, i: number, t: number): number {
  const span = l.n * l.gap * 16;
  const o = (((i * l.gap * 16 + l.dir * l.v * t) % span) + span) % span;
  return o - l.len * 16;
}
export const rowY = (row: number) => ROAD.top + row * ROAD.rh;
export const slotX = (i: number) => 16 + 32 * i;
function roadStart(s: Road) {
  s.row = 9;
  s.x = 80 * 16;
  s.hop = 0;
  s.hx = s.hy = 0;
  s.face = 2;
  s.clock = ROAD.time;
  s.best = 9;
}
const ringroad = {
  init(seed: number): Road {
    const s: Road = { ...base(seed, 4), row: 9, x: 80 * 16, hop: 0, hx: 0, hy: 0, face: 2, home: 0, ring: 2, clock: ROAD.time, best: 9, stop: 30, dead: 0 };
    s.ring = rand(s, ROAD.slots);
    return s;
  },
  step(s: Road, m: number) {
    void m;
    if (s.dead > 0) {
      if (--s.dead === 0) {
        if (s.lives <= 0) return void (s.over = true);
        roadStart(s);
      }
      return;
    }
    if (s.stop > 0 && --s.stop > 0) return;
    const die = () => {
      s.lives -= 1;
      s.dead = 60;
      s.ev |= EV.die;
    };
    if (--s.clock <= 0) return die();
    if (s.hop > 0) {
      s.hop -= 1;
      s.x += s.hx * 24;
    } else {
      const dir = s.tap & U ? 2 : s.tap & D ? 3 : s.tap & L ? 0 : s.tap & R ? 1 : s.held & U ? 2 : -1;
      if (dir >= 0 && !(dir === 3 && s.row === 9)) {
        s.face = dir;
        s.hop = 8;
        s.hx = dir === 0 ? -1 : dir === 1 ? 1 : 0;
        s.hy = dir === 2 ? -1 : dir === 3 ? 1 : 0;
        s.row += s.hy;
        s.ev |= EV.bip;
        if (s.row < s.best) (s.best = s.row), (s.score += 10);
      }
    }
    const l = laneOf(s.level, s.row);
    if (s.row > 0 && s.row < 4 && l) {
      if (s.hop < 4) {
        let on = false;
        for (let i = 0; i < l.n; i += 1) {
          const x = laneX(l, i, s.t);
          if (s.x > x - 32 && s.x < x + l.len * 16 + 32) on = true;
        }
        if (!on) return die();
        s.x += l.dir * l.v;
      }
      if (s.x < 24 || s.x > CAB_W * 16 - 24) return die();
    }
    // sulla strada si urta dove si è disegnati: a metà del salto si passa da una corsia all'altra
    const at = s.hop > 4 ? s.row - s.hy : s.row;
    const road = at > 3 ? laneOf(s.level, at) : null;
    if (road) {
      for (let i = 0; i < road.n; i += 1) {
        const x = laneX(road, i, s.t);
        if (s.x + 56 > x && s.x - 56 < x + road.len * 16) return die();
      }
    }
    s.x = clamp(s.x, 6 * 16, (CAB_W - 6) * 16);
    if (s.row === 0 && s.hop < 3) {
      const i = Math.floor((s.x >> 4) / 32);
      if (Math.abs((s.x >> 4) - slotX(i)) > 10 || s.home & (1 << i)) return die();
      s.home |= 1 << i;
      s.score += 50 + Math.floor(s.clock / 60) * 5 + (s.ring === i ? 200 : 0);
      s.ev |= s.ring === i ? EV.gold : EV.eat;
      if (s.home === 31) {
        s.score += 400 * s.level;
        s.level += 1;
        s.home = 0;
        s.stop = 60;
        s.ev |= EV.level;
        if (s.level % 3 === 0) s.lives = Math.min(5, s.lives + 1);
      }
      const free = [0, 1, 2, 3, 4].filter((k) => !(s.home & (1 << k)));
      s.ring = free[rand(s, free.length)]!;
      roadStart(s);
    }
  },
};

// ------------------------------------------------------------------ NIGHTLINE: la statale di notte
/** Distanze in passi di strada, spostamenti laterali da -1000 a 1000 (il bordo è a ±820). */
export const NIGHT = { seg: 1600, check: 30000, far: 5200, lanes: [-540, 0, 540], top: 640 };
export type Car = { z: number; x: number; v: number; k: number; past: boolean };
export type Night = Base & { x: number; v: number; z: number; time: number; cars: Car[]; next: number; turbo: number; boost: number; crash: number; passed: number; near: number; gate: number; track: number; lean: number; note: number };
/** Quanto curva la strada in quel punto: -100…100, con entrata e uscita dolci. */
export function curveAt(track: number, z: number): number {
  const i = Math.floor(z / NIGHT.seg);
  const f = z - i * NIGHT.seg;
  const c = (k: number) => (k < 2 ? 0 : [0, 0, 34, -34, 62, -62, 90, -90, 18, -18][fix(track, k, 10)]!);
  return Math.trunc((c(i) * (NIGHT.seg - f) + c(i + 1) * f) / NIGHT.seg);
}
/** I dossi: quanto sale o scende la linea dell'orizzonte. */
export const hillAt = (track: number, z: number) => tri(z + fix(track, 7, 9000), 26000, 9);
const nightline = {
  init(seed: number): Night {
    const s: Night = { ...base(seed, 1), x: 0, v: 0, z: 0, time: 36 * TPS, cars: [], next: 3400, turbo: 0, boost: 0, crash: 0, passed: 0, near: 0, gate: NIGHT.check, track: 0, lean: 0, note: 0 };
    s.track = rand(s, 1 << 20);
    return s;
  },
  step(s: Night, m: number) {
    if (s.note > 0) s.note -= 1;
    if (--s.time <= 0) return void (s.over = true);
    const off = Math.abs(s.x) > 820;
    // sedicesimi di passo per tick
    const top = off ? 220 : s.boost > 0 ? NIGHT.top + 220 : NIGHT.top;
    if (s.crash > 0) s.crash -= 1;
    if (m & D) s.v -= 14;
    else if (s.v < top) s.v += s.boost > 0 ? 12 : 4;
    if (s.v > top) s.v -= off ? 16 : 6;
    s.v = Math.max(40, s.v);
    if (s.boost > 0) s.boost -= 1;
    if (s.tap & A && s.turbo >= 100 && !s.boost) (s.turbo = 0), (s.boost = 170), (s.ev |= EV.shot);
    const c = curveAt(s.track, s.z);
    const steer = (m & R ? 1 : 0) - (m & L ? 1 : 0);
    s.lean = steer;
    s.x += steer * (10 + Math.floor(s.v / 42)) - Math.trunc((c * s.v) / 5600);
    s.x = clamp(s.x, -1150, 1150);
    const was = s.z;
    s.z += s.v >> 4;
    s.score += (Math.floor(s.z / 200) - Math.floor(was / 200)) * 2;
    // il traffico entra dal fondo
    while (s.next < s.z + NIGHT.far) {
      const lanes = [0, 1, 2];
      const n = s.level > 2 && rand(s, 10) < 3 + Math.min(4, s.level) ? 2 : 1;
      for (let i = 0; i < n; i += 1) {
        const k = lanes.splice(rand(s, lanes.length), 1)[0]!;
        s.cars.push({ z: s.next + i * 160, x: NIGHT.lanes[k]! + rand(s, 90) - 45, v: 150 + rand(s, 110), k: rand(s, 5), past: false });
      }
      s.next += Math.max(900, 2300 - s.level * 130) + rand(s, 700);
    }
    for (const o of s.cars) {
      o.z += o.v >> 4;
      if (o.past) continue;
      const dz = o.z - s.z;
      const dx = Math.abs(o.x - s.x);
      if (dz < 130 && dz > -90 && dx < 290 && s.crash === 0) {
        s.v = Math.min(s.v, 70);
        s.crash = 70;
        s.boost = 0;
        s.turbo = Math.max(0, s.turbo - 30);
        s.x += s.x > o.x ? 170 : -170;
        o.past = true;
        s.ev |= EV.die;
      } else if (dz <= -90) {
        o.past = true;
        s.passed += 1;
        s.score += 10;
        if (dx < 430 && s.crash === 0) {
          s.near += 1;
          s.note = 50;
          s.score += 25;
          s.turbo = Math.min(100, s.turbo + 25);
          s.ev |= EV.gold;
        } else (s.turbo = Math.min(100, s.turbo + 6)), (s.ev |= EV.bip);
      }
    }
    s.cars = s.cars.filter((o) => o.z > s.z - 700 && o.z < s.z + 9000);
    if (s.z >= s.gate) {
      s.gate += NIGHT.check;
      s.score += 300 * s.level;
      s.level += 1;
      s.time = Math.min(60 * TPS, s.time + Math.max(7, 16 - s.level) * TPS);
      s.ev |= EV.level;
    }
  },
};

// ------------------------------------------------------------------ ANTENNA: la torre che sale
export const TOWER = { fh: 8, base: 60, y: 112 };
export type Floor = { x: number; w: number };
export type Tower = Base & { floors: Floor[]; tall: number; cur: Floor; dir: number; fall: number; streak: number; stop: number; cut: { x: number; w: number; y: number; t: number; side: number }[] };
export const towerSpeed = (s: Tower) => Math.min(46, 15 + Math.floor((s.tall * 5) / 8));
function nextFloor(s: Tower) {
  const w = s.floors.at(-1)!.w;
  s.dir = s.tall % 2 ? -1 : 1;
  s.cur = { x: s.dir > 0 ? -w + 128 : CAB_W * 16 - 128, w };
}
const antenna = {
  init(seed: number): Tower {
    const w = TOWER.base * 16;
    const s: Tower = { ...base(seed, 1), floors: [{ x: 80 * 16 - w / 2, w }], tall: 0, cur: { x: 0, w }, dir: 1, fall: 0, streak: 0, stop: 30, cut: [] };
    nextFloor(s);
    return s;
  },
  step(s: Tower) {
    s.cut = s.cut.filter((c) => ++c.t < 60);
    if (s.stop > 0 && --s.stop > 0) return;
    if (s.fall > 0) {
      if (--s.fall > 0) return;
      const top = s.floors.at(-1)!;
      const d = s.cur.x - top.x;
      const over = s.cur.w - Math.abs(d);
      if (over <= 16) {
        s.cut.push({ x: s.cur.x, w: s.cur.w, y: s.tall, t: 0, side: sign(d) });
        s.lives = 0;
        s.over = true;
        s.ev |= EV.die;
        return;
      }
      s.tall += 1;
      if (Math.abs(d) <= 30) {
        s.streak += 1;
        s.score += 15 + Math.min(10, s.streak) * 10;
        // cinque piani perfetti di fila e la torre si allarga
        const grow = s.streak % 5 === 0 ? Math.min(6 * 16, TOWER.base * 16 - top.w) : 0;
        s.floors.push({ x: top.x - (grow >> 1), w: top.w + grow });
        s.ev |= EV.perfect;
      } else {
        s.streak = 0;
        s.score += 10;
        s.cut.push({ x: d > 0 ? top.x + top.w : s.cur.x, w: Math.abs(d), y: s.tall - 1, t: 0, side: sign(d) });
        s.floors.push({ x: Math.max(s.cur.x, top.x), w: over });
        s.ev |= EV.drop;
      }
      if (s.tall % 10 === 0) (s.level += 1), (s.score += 100 * (s.level - 1)), (s.ev |= EV.level);
      if (s.floors.length > 16) s.floors.shift();
      return nextFloor(s);
    }
    s.cur.x += s.dir * towerSpeed(s);
    if (s.dir > 0 ? s.cur.x > CAB_W * 16 - (s.cur.w >> 2) : s.cur.x < -((s.cur.w * 3) >> 2)) s.dir = -s.dir;
    if (s.tap & (A | D)) (s.fall = 5), (s.ev |= EV.shot);
  },
};

// ------------------------------------------------------------------ l'elenco
export type CabState = Coax | Fire | Swarm | Road | Night | Tower;
type Engine = { init: (seed: number) => CabState; step: (s: never, m: number) => void };
const ENGINES: Record<CabId, Engine> = { coax, firewall, swarm, ringroad, nightline, antenna };
/** par = punteggi da bronzo, argento e oro; how = le regole in due righe; pad = i comandi che servono sul telefono. */
export type CabDef = { id: CabId; name: string; how: string; keys: string; pad: "cross" | "sides" | "one"; fire: boolean; par: [number, number, number]; c: string };
export const CABS: CabDef[] = [
  { id: "coax", name: "COAX", how: "Un pacchetto corre nel cavo e si allunga a ogni dato che raccoglie. Dai bordi si rientra dalla parte opposta; contro i muri e contro la tua coda no.", keys: "Frecce per girare. Più dati di fila, più punti.", pad: "cross", fire: false, par: [500, 2000, 6000], c: "#39ff88" },
  { id: "firewall", name: "FIREWALL", how: "Rompi il muro a pallate, senza farla cadere. Dove la palla tocca la barra decide dove va.", keys: "Sinistra e destra, bottone per lanciare. W allarga, M moltiplica, S rallenta, L è una vita.", pad: "sides", fire: true, par: [1000, 4000, 9000], c: "#ff6a3d" },
  { id: "swarm", name: "SWARM", how: "Uno sciame di errori scende dallo schermo. In picchiata valgono il doppio; ogni quattro ondate arriva la regina.", keys: "Sinistra e destra, bottone per sparare (anche tenuto premuto).", pad: "sides", fire: true, par: [1500, 5000, 12000], c: "#c06aff" },
  { id: "ringroad", name: "RINGROAD", how: "Porta il floppy dall'altra parte: prima la tangenziale, poi il canale saltando sulle chiatte. Le cabine sono cinque; quella che squilla vale di più.", keys: "Frecce per saltare. Il tempo corre.", pad: "cross", fire: false, par: [500, 1800, 4500], c: "#ffd23d" },
  { id: "nightline", name: "NIGHTLINE", how: "La statale di notte, prima che scada il tempo. Sfiora le auto che superi: carica il turbo. Ogni casello regala secondi.", keys: "Sinistra e destra per sterzare, giù per frenare, bottone per il turbo.", pad: "sides", fire: true, par: [2000, 6000, 11000], c: "#2ef2ff" },
  { id: "antenna", name: "ANTENNA", how: "Un piano sopra l'altro, più in alto che si può. Quello che sporge cade; cinque piani perfetti di fila allargano la torre.", keys: "Un bottone solo: al momento giusto.", pad: "one", fire: true, par: [400, 1200, 3000], c: "#ff3fd0" },
];
export const cabById = new Map(CABS.map((c) => [c.id, c]));
export const medalOf = (id: CabId, score: number) => cabById.get(id)!.par.filter((p) => score >= p).length;

export const start = (id: CabId, seed: number): CabState => ENGINES[id].init(seed);
/** Un passo. m = i comandi premuti in questo istante. */
export function step(id: CabId, s: CabState, m: number) {
  if (s.over) return;
  m &= 31;
  s.t += 1;
  s.ev = 0;
  s.tap = m & ~s.held;
  s.held = m;
  ENGINES[id].step(s as never, m);
  if (s.t >= MAX_T) s.over = true;
}

// ------------------------------------------------------------------ la registrazione
// Una partita è l'elenco dei cambi di comando: quanti passi sono passati (in base 36) e i comandi nuovi (una lettera).
const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ@$%&+=";
export const TAPE_MAX = 60_000;
export class Tape {
  private last = 0;
  private mask = 0;
  private out: string[] = [];
  put(t: number, m: number) {
    if (m === this.mask) return;
    this.out.push((t - this.last).toString(36) + KEYS[m]!);
    this.last = t;
    this.mask = m;
  }
  toString() {
    return this.out.join("");
  }
}
/** Rigioca una registrazione. Torna null se è scritta male. steps = quanti passi è durata. */
export function replay(id: CabId, seed: number, tape: string, steps: number): CabState | null {
  if (tape.length > TAPE_MAX || !Number.isInteger(steps) || steps < 1 || steps > MAX_T) return null;
  const s = start(id, seed);
  const re = /([0-9a-z]{1,4})([A-Z@$%&+=])/y;
  let at = 0;
  let mask = 0;
  let next = -1;
  let then = 0;
  const read = () => {
    if (re.lastIndex >= tape.length) return void (next = -1);
    const m = re.exec(tape);
    if (!m) return void (next = -2);
    at += parseInt(m[1]!, 36);
    next = at;
    then = KEYS.indexOf(m[2]!);
  };
  read();
  for (let t = 0; t < steps && !s.over; t += 1) {
    while (next === t) (mask = then), read();
    if (next === -2) return null;
    step(id, s, mask);
  }
  return next === -2 ? null : s;
}
