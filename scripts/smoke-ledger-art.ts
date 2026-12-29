// Il registro disegnato: quattordici strumenti che si muovono e seguono i numeri, la sala a ogni ora, il nastro con la rotta, il
// diapason. Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import { drawFork, drawGauge, drawSala, drawTape, FORK_H, FORK_W, GAUGE_PX, plateOf, SALA_H, SALA_SPOTS, SALA_W, slotAt, TAPE_H, TAPE_W } from "../client/src/ledger-art.ts";
import { landMask } from "../client/src/land-mask.ts";
import { wordW } from "../client/src/towns-art.ts";
import { FINISH_IDS, GAUGE_IDS, LIVES, METRICS, SLOTS_WALL } from "../shared/ledger.ts";
import { nastro, sala, strumento } from "./ledger-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`);
};
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
const canvas = () => { let px: Uint8ClampedArray = new Uint8ClampedArray(4); const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } }; return { g: g as never, px: () => px }; };
const over: string[] = [], flat: string[] = [];
let most = 0;
const seen = (name: string, px: Uint8ClampedArray, least = 25) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(); const out: string[] = []; for (const [k, h] of l) (m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k)); return out; };
const c = canvas();
{
  const st = (k: string, over2 = {}, t = 700, fin = "nero") => { drawGauge(c.g, { ...strumento([k, fin]), ...over2 }, t); return seen(`${k} ${fin} ${JSON.stringify(over2)} ${t}`, c.px()); };
  check("quattordici strumenti, tutti diversi", twins(GAUGE_IDS.map((k) => [k, st(k)])));
  check("e in ogni finitura", GAUGE_IDS.flatMap((k) => twins(FINISH_IDS.map((f) => [`${k} ${f}`, st(k, {}, 700, f)]))));
  check("nessuno sta fermo del tutto", GAUGE_IDS.filter((k) => new Set([700, 1100, 1700, 2600, 5300, 9100].map((t) => st(k, {}, t))).size < 2));
  check("e tutti seguono i numeri", GAUGE_IDS.filter((k) => new Set([[2, 30], [60, 40], [90, 5]].map(([v, d]) => st(k, { value: v, days: Array.from({ length: 14 }, (_, i) => (i % 3 ? d! : v!)) }, 5000))).size < 3));
  check("a zero, in fondo scala e oltre non si rompono", GAUGE_IDS.filter((k) => { try { for (const [value, max] of [[0, 1], [0, 0], [100, 100], [9_999_999, 10], [1e9, 1e9]]) for (const days of [[], [0], Array(14).fill(0), Array(8).fill(1e9)]) st(k, { value, max, days, drift: -18 }); return false; } catch { return true; } }));
  check("il cartellino di chi sbaglia si vede", GAUGE_IDS.filter((k) => st(k, { drift: 0 }) === st(k, { drift: 9 })));
  const names = [...Object.values(METRICS), ...Object.values(LIVES)].map((m) => m.label);
  check("ogni nome sta sulla targhetta", names.filter((n) => wordW(plateOf(n, 60)) > 60 || plateOf(n, 60).length < 3));
}
{
  const st = (a: string[], t = 700) => { drawSala(c.g, sala(a), t); return seen(`sala ${a.join()} ${t}`, c.px(), 60); };
  check("la sala cambia con l'ora, il tempo e la parete", twins([["3"], ["8"], ["13"], ["21"], ["13", "pioggia"], ["13", "neve"], ["13", "sereno", "0"], ["13", "sereno", "4"], ["13", "sereno", "10", "4"]].map((a) => [a.join(), st(a)])));
  check("e si muove", new Set([0, 400, 900, 1700].map((t) => st(["13"], t))).size === 4);
  const boxes = [...Array.from({ length: SLOTS_WALL }, (_, i) => [`posto ${i}`, slotAt(i)] as const), ...Object.entries(SALA_SPOTS)];
  check("tutto quello che si tocca sta dentro", boxes.filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > SALA_W || r.y + r.h > SALA_H).map(([k]) => k));
  check("e niente si copre", boxes.flatMap(([k, p], i) => boxes.slice(i + 1).filter(([, q]) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h).map(([n]) => `${k} con ${n}`)));
}
{
  const st = (a: string[], t = 700) => { const v = nastro(a); drawTape(c.g, v.o, v.at, t); if (c.px().length !== TAPE_W * TAPE_H * 4) flat.push("nastro"); return seen(`nastro ${a.join()}`, c.px(), 12); };
  check("il nastro racconta ogni momento", twins([["4", "clean", "1"], ["4", "clean", "60"], ["4", "clean", "140"], ["4", "clean", "210"], ["7", "clean", "140"], ["1", "caught", "210"]].map((a) => [a.join(), st(a)])));
  const m = landMask();
  let land = 0;
  for (const n of m) land += n;
  check("le terre emerse sono quelle della mappa", land === 18258);
}
{
  const st = (k: number, b: number | null) => { drawFork(c.g, k, b, 700); return seen(`diapason ${k} ${b}`, c.px()); };
  check("il battito si vede", twins([null, 0, 1, 4, 12].map((b) => [`${b}`, st(50, b)])));
  check("la manopola gira", twins([0, 25, 50, 100].map((k) => [`${k}`, st(k, 3)])));
  check("misura giusta", c.px().length === FORK_W * FORK_H * 4 && GAUGE_PX === 84);
}
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
