// Modellare con le palline: animali, pane, cuscini, frutta. Ogni pezzo è un ellissoide che sporge verso chi guarda; dove due
// pezzi si toccano la superficie passa dall'uno all'altro senza cucitura, e la luce arriva sempre dall'alto a sinistra.
import { bayer, grain, smooth, tone, type C, type Pix } from "./pix.ts";

/** Il colore di un punto: fisso, o calcolato (il manto di un gatto, la crosta di un pane). */
export type Skin = C | ((x: number, y: number, up: number) => C);
/** Centro, raggi, rotazione (in giri di radiante), quanto sta avanti, quanto sporge. */
export type Blob = { x: number; y: number; rx: number; ry: number; a?: number; z?: number; d?: number; c: Skin; cut?: (x: number, y: number) => boolean };
type Opt = { /** contrasto */ k?: number; /** quanto è scuro il contorno */ line?: number; /** pelo o grana */ fur?: number; /** quanto si fondono i pezzi vicini */ soft?: number };

export function sculpt(s: Pix, parts: Blob[], o: Opt = {}) {
  const { k = 1, line = 0.5, fur = 0, soft = 2.4 } = o;
  let [x0, y0, x1, y1] = [999, 999, -999, -999];
  const q = parts.map((b) => {
    const r = Math.max(b.rx, b.ry) + 1;
    (x0 = Math.min(x0, Math.floor(b.x - r))), (y0 = Math.min(y0, Math.floor(b.y - r))), (x1 = Math.max(x1, Math.ceil(b.x + r))), (y1 = Math.max(y1, Math.ceil(b.y + r)));
    return { ...b, co: Math.cos(b.a ?? 0), si: Math.sin(b.a ?? 0), z: b.z ?? 0, d: b.d ?? Math.min(b.rx, b.ry) };
  });
  (x0 = Math.max(0, x0 - 1)), (y0 = Math.max(0, y0 - 1)), (x1 = Math.min(s.w - 1, x1 + 1)), (y1 = Math.min(s.h - 1, y1 + 1));
  const W = x1 - x0 + 1;
  const H = y1 - y0 + 1;
  if (W <= 0 || H <= 0) return;
  const top = new Float32Array(W * H).fill(-999);
  const who = new Int16Array(W * H).fill(-1);
  const lit = new Float32Array(W * H);
  const hs = new Float32Array(q.length);
  const ns: [number, number, number][] = q.map(() => [0, 0, 0]);
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1) {
      const i = (y - y0) * W + x - x0;
      let best = -999;
      let bi = -1;
      for (let n = 0; n < q.length; n += 1) {
        const b = q[n]!;
        const dx = x - b.x;
        const dy = y - b.y;
        const u = (dx * b.co + dy * b.si) / b.rx;
        const v = (-dx * b.si + dy * b.co) / b.ry;
        const r = u * u + v * v;
        if (r >= 1 || b.cut?.(x, y)) { hs[n] = -999; continue; }
        const f = Math.sqrt(1 - r);
        const h = b.z + f * b.d;
        hs[n] = h;
        const nu = u / b.rx;
        const nv = v / b.ry;
        ns[n] = [nu * b.co - nv * b.si, nu * b.si + nv * b.co, f / Math.max(1, b.d)];
        if (h > best) (best = h), (bi = n);
      }
      if (bi < 0) continue;
      let [a, b, c, w] = [0, 0, 0, 0];
      for (let n = 0; n < q.length; n += 1) {
        const h = hs[n]!;
        if (h < best - soft * 3) continue;
        const e = Math.exp((h - best) / soft);
        const m = ns[n]!;
        const l = Math.hypot(m[0], m[1], m[2]) || 1;
        (a += (m[0] / l) * e), (b += (m[1] / l) * e), (c += (m[2] / l) * e), (w += e);
      }
      top[i] = best;
      who[i] = bi;
      lit[i] = (-0.46 * a - 0.66 * b + 0.6 * c) / w;
    }
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      const n = who[i]!;
      if (n < 0) continue;
      const X = x + x0;
      const Y = y + y0;
      const c = q[n]!.c;
      // l'ombra che un pezzo più in fuori lascia su quello accanto, e il bordo
      const near = Math.max(x ? top[i - 1]! : -999, y ? top[i - W]! : -999);
      const drop = near > top[i]! + 5 ? 0.16 : 0;
      const out = (dx: number, dy: number) => x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H || who[i + dy * W + dx]! < 0;
      const low = out(1, 0) || out(0, 1);
      const hi = out(-1, 0) || out(0, -1);
      const wool = fur ? (smooth(X + Y * 0.4, Y * 0.55, 2.2, 3) - 0.5) * fur + (grain(X, Y, 11) - 0.5) * fur * 0.5 : 0;
      let v = (lit[i]! - 0.42) * 0.62 * k + wool - drop;
      v = Math.round(v * 9 + bayer(X, Y) * 0.5) / 9;
      if (low) v -= line * 0.8;
      else if (hi) v -= line * 0.34;
      s.dot(X, Y, tone(typeof c === "function" ? c(X, Y, lit[i]!) : c, Math.max(-0.82, Math.min(0.55, v))));
    }
}
