// Chi gioca quando non gioca nessuno: le dimostrazioni sullo schermo dei cabinati, le prove automatiche e la misura dei
// punteggi. k va da 0 (alle prime armi) a 1 (una vita in sala giochi): cambia quanto spesso guarda e quanto sbaglia.
import { A, CAB_W, COAX, D, L, NIGHT, R, ROAD, SHIP_Y, U, WALL, curveAt, laneOf, laneX, slotX, towerSpeed, type CabId, type CabState, type Coax, type Fire, type Night, type Road, type Swarm, type Tower } from "./arcade.ts";

type Mem = { q: number; m: number; at: number; off: number };
const rnd = (mem: Mem) => {
  mem.q = (Math.imul(mem.q, 1664525) + 1013904223) >>> 0;
  return mem.q / 4294967296;
};
const DX = [-1, 1, 0, 0];
const DY = [0, 0, -1, 1];
const KEY = [L, R, U, D];

function coax(s: Coax, k: number, mem: Mem): number {
  if (s.stop > 0 || s.wait > 2) return 0;
  const { w, h } = COAX;
  const block = new Set([...s.walls, ...s.body.slice(0, -1)]);
  const go = (c: number, d: number) => (((c % w) + DX[d]! + w) % w) + ((Math.floor(c / w) + DY[d]! + h) % h) * w;
  const goal = s.gold >= 0 && s.goldT > 90 ? s.gold : s.food;
  // la strada più corta fino al dato, e il primo passo per arrivarci
  const from = new Map<number, number>([[s.body[0]!, -1]]);
  const q: number[] = [s.body[0]!];
  let dir = -1;
  if (rnd(mem) < 0.55 + k * 0.45)
    for (let i = 0; i < q.length && dir < 0; i += 1)
      for (let d = 0; d < 4; d += 1) {
        const c = go(q[i]!, d);
        if (block.has(c) || from.has(c)) continue;
        from.set(c, from.get(q[i]!)! < 0 ? d : from.get(q[i]!)!);
        q.push(c);
        if (c === goal) {
          dir = from.get(c)!;
          break;
        }
      }
  const room = (d: number) => {
    const seen = new Set([go(s.body[0]!, d)]);
    if (block.has([...seen][0]!)) return -1;
    const l = [...seen];
    for (let i = 0; i < l.length && l.length < 60; i += 1) for (let e = 0; e < 4; e += 1) { const c = go(l[i]!, e); if (!block.has(c) && !seen.has(c)) seen.add(c), l.push(c); }
    return l.length;
  };
  if (dir < 0 || (k > 0.4 && room(dir) < 12)) dir = [0, 1, 2, 3].filter((d) => d >> 1 !== s.dir >> 1 || d === s.dir).sort((a, b) => room(b) - room(a) + (rnd(mem) - 0.5) * (1 - k) * 40)[0]!;
  if (dir === s.dir || dir >> 1 === s.dir >> 1) return 0;
  return KEY[dir]!;
}
function fire(s: Fire, k: number, mem: Mem): number {
  if (s.stuck > 0) return s.stuck < 110 ? A : 0;
  const b = [...s.balls].filter((x) => x.dy > 0).sort((p, q) => q.y - p.y)[0];
  if (s.t % (14 - Math.floor(k * 11)) === 0) mem.off = (rnd(mem) - 0.5) * (30 - k * 14) * 16;
  let goal = 80 * 16;
  if (b) {
    const left = (WALL.py * 16 - b.y) / Math.max(1, b.dy);
    let x = b.x + b.dx * left;
    const W = CAB_W * 16;
    x = ((x % (2 * W)) + 2 * W) % (2 * W);
    goal = (x > W ? 2 * W - x : x) + mem.off;
    if (b.y < (60 + (1 - k) * 30) * 16) goal = b.x;
  } else if (s.drops[0] && k > 0.3) goal = s.drops[0].x;
  return goal < s.px - 40 ? L : goal > s.px + 40 ? R : 0;
}
function swarm(s: Swarm, k: number, mem: Mem): number {
  const danger = s.theirs.filter((b) => b.y > (SHIP_Y - 34 - k * 14) * 16 && Math.abs(b.x + b.vx * 14 - s.x) < 9 * 16)[0] ?? s.bugs.filter((b) => b.st === 1 && b.y > 92 * 16 && Math.abs(b.x - s.x) < 13 * 16)[0];
  const see = rnd(mem) < 0.35 + k * 0.65;
  if (danger && see) return (danger.x >= s.x ? (s.x > 200 ? L : R) : s.x < (CAB_W - 14) * 16 ? R : L) | A;
  if (s.t % 20 === 0) mem.off = (rnd(mem) - 0.5) * (1 - k) * 40 * 16;
  const e = s.queen ?? [...s.bugs].sort((p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x) - (p.st === 1 ? 300 : 0))[0];
  if (!e) return 0;
  const x = e.x + mem.off;
  return (x < s.x - 40 ? L : x > s.x + 40 ? R : 0) | A;
}
function road(s: Road, k: number, mem: Mem): number {
  if (s.hop > 0 || s.dead || s.stop) return 0;
  if (s.t % (18 - Math.floor(k * 13)) !== 0) return 0;
  /** Fra dt passi, da quel punto, in quella riga si sta bene? */
  const safe = (row: number, x: number, dt: number) => {
    const l = laneOf(s.level, row);
    if (!l) return row === 0 ? [0, 1, 2, 3, 4].some((i) => !(s.home & (1 << i)) && Math.abs(x / 16 - slotX(i)) <= 8) : true;
    for (let i = 0; i < l.n; i += 1) {
      const a = laneX(l, i, s.t + dt);
      const b = a + l.len * 16;
      if (row < 4) {
        if (x > a - 8 && x < b + 8) return true;
      } else if (x + 90 > a && x - 90 < b) return false;
    }
    return row > 4;
  };
  const steady = (row: number, x: number) => safe(row, x, 1) && safe(row, x, 6) && safe(row, x, 12) && (row < 5 || safe(row, x, 20));
  if (rnd(mem) > 0.4 + k * 0.6) return rnd(mem) < 0.5 ? U : 0;
  const here = laneOf(s.level, s.row);
  if (steady(s.row - 1, s.x)) return U;
  if (here && s.row > 4 && !(safe(s.row, s.x, 10) && safe(s.row, s.x, 20))) return safe(s.row + 1, s.x, 8) ? D : s.x > 80 * 16 ? L : R;
  if (s.row <= 1 || s.row === 9 || s.row === 4 || s.row < 4) {
    const i = [0, 1, 2, 3, 4].filter((q) => !(s.home & (1 << q))).sort((p, q) => Math.abs(slotX(p) * 16 - s.x) - Math.abs(slotX(q) * 16 - s.x))[0] ?? 2;
    const x = slotX(i) * 16;
    const d = x < s.x - 100 ? -1 : x > s.x + 100 ? 1 : 0;
    if (d && safe(s.row, s.x + d * 192, 9)) return d < 0 ? L : R;
  }
  return 0;
}
function night(s: Night, k: number, mem: Mem): number {
  if (s.t % (12 - Math.floor(k * 9)) === 0) {
    const ahead = s.cars.filter((c) => !c.past && c.z > s.z && c.z < s.z + 1500 + k * 900);
    const cost = (x: number) => ahead.reduce((n, c) => n + (Math.abs(c.x - x) < 330 ? 3000 - (c.z - s.z) * 0.7 : 0), 0) + Math.abs(x - s.x) * 0.5;
    const l = [...NIGHT.lanes, -270, 270].sort((p, q) => cost(p) - cost(q));
    mem.off = l[rnd(mem) < 0.12 * (1 - k) ? 1 : 0]! + (rnd(mem) - 0.5) * (1 - k) * 260;
  }
  const pull = Math.trunc((curveAt(s.track, s.z + 200) * s.v) / 5600);
  const x = s.x - pull * 6;
  return (x < mem.off - 30 ? R : x > mem.off + 30 ? L : 0) | (s.turbo >= 100 && s.t % 40 === 0 && k > 0.2 ? A : 0);
}
function tower(s: Tower, k: number, mem: Mem): number {
  if (s.fall > 0 || s.stop > 0) return 0;
  const top = s.floors.at(-1)!;
  if (mem.at !== s.tall) (mem.at = s.tall), (mem.off = (rnd(mem) + rnd(mem) + rnd(mem) - 1.5) * (170 - k * 128));
  const d = s.cur.x - top.x - mem.off;
  return Math.abs(d) <= towerSpeed(s) * 0.6 ? A : 0;
}
const BOTS = { coax, firewall: fire, swarm, ringroad: road, nightline: night, antenna: tower } as unknown as Record<CabId, (s: CabState, k: number, mem: Mem) => number>;
/** Un giocatore finto: gli si mostra lo stato, dice quali comandi preme. */
export function bot(id: CabId, k: number, seed = 1) {
  const mem: Mem = { q: seed >>> 0, m: 0, at: -1, off: 0 };
  return (s: CabState) => BOTS[id](s, k, mem);
}
