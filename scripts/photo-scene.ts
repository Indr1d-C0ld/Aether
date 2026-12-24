// Le foto vere di un giorno su Davanzale, e i ritratti letti dai file: per disegnarle in Node, senza server.
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import type { Faces } from "../client/src/photo-art.ts";
import { agendaOf, RESIDENTS, tiesOf, townByName } from "../server/crowd-gen.ts";
import { makePosts } from "../server/photo-gen.ts";
import type { Pic } from "../shared/photo.ts";
import { hash } from "../client/src/pix.ts";
import { LINES } from "../shared/travel.ts";

/** Come in gioco, ogni tanto qualcuno è in viaggio: qui uno su nove, su una linea che passa dalla sua città. */
const away = (r: (typeof RESIDENTS)[number], day: number) => {
  const z = hash(`${r.id}${day}`);
  const l = LINES.filter((x) => x.stops.includes(r.city))[z % 3];
  if (z % 9 || !l) return [];
  const to = l.stops.find((c) => c !== r.city)!;
  return [{ day, from: 9, to: 14, act: "viaggio", place: l.name }, { day, from: 14, to: 22, act: "trasferta", place: to }];
};
const world = () => makePosts({ agenda: (r, d) => agendaOf(r, d, { city: r.city, trade: r.trade, job: r.job, extras: away(r, d) }), townOf: (r) => townByName.get(r.city)!, jobOf: () => null, node: () => undefined, jailed: () => false, ties: (id) => tiesOf(id) as never });
/** Tutte le foto appese in un giorno. */
export const dayOf = (day: number): { pic: Pic; text: string; act: string }[] => { const g = world(); return RESIDENTS.flatMap((r) => g.postsOf(r, day)); };

/** Legge un ritratto: PNG 64 per 64 con la tavolozza, un byte a punto o meno. */
export function face(id: string): Uint8ClampedArray {
  const b = readFileSync(new URL(`../client/public/art/crowd/${id}.png`, import.meta.url));
  let [p, w, h, bits, kind] = [8, 0, 0, 8, 3];
  let pal = Buffer.alloc(0);
  const parts: Buffer[] = [];
  while (p < b.length) { const n = b.readUInt32BE(p); const t = b.toString("latin1", p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + n); if (t === "IHDR") [w, h, bits, kind] = [d.readUInt32BE(0), d.readUInt32BE(4), d[8]!, d[9]!]; else if (t === "PLTE") pal = Buffer.from(d); else if (t === "IDAT") parts.push(Buffer.from(d)); p += 12 + n; }
  if (kind !== 3 || w !== 64 || h !== 64) throw new Error(`${id}: ritratto di un altro formato`);
  const raw = inflateSync(Buffer.concat(parts));
  const line = Math.ceil((w * bits) / 8);
  const out = new Uint8ClampedArray(w * h * 4);
  let prev = new Uint8Array(line);
  for (let y = 0; y < h; y += 1) {
    const f = raw[y * (line + 1)]!;
    const cur = new Uint8Array(raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1)));
    for (let i = 0; i < line; i += 1) { const [a, u, c] = [i ? cur[i - 1]! : 0, prev[i]!, i ? prev[i - 1]! : 0]; const e = a + u - c; const [da, du, dc] = [Math.abs(e - a), Math.abs(e - u), Math.abs(e - c)]; cur[i] = (cur[i]! + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (da <= du && da <= dc ? a : du <= dc ? u : c) : 0)) & 255; }
    for (let x = 0; x < w; x += 1) { const k = (cur[(x * bits) >> 3]! >> (8 - bits - ((x * bits) & 7))) & ((1 << bits) - 1); out.set([pal[k * 3]!, pal[k * 3 + 1]!, pal[k * 3 + 2]!, 255], (y * w + x) * 4); }
    prev = cur;
  }
  return out;
}
export const facesOf = (p: Pic): Faces => new Map(p.k === "tessere" ? p.who.map((x) => [x.id, face(x.id)]) : []);
