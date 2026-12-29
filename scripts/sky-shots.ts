// Guarda i disegni del meteo in Node: node scripts/sky-shots.ts <file.png> <che cosa> <scala> <colonne> "voce" …
// che cosa: nuvole | fenomeni | cielo "nuvola,ora,sole,tempo,fenomeno,riquadro,città" | (gli altri in sky-art.ts)
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { CLOUD_IDS, SIGHT_IDS, type CloudId, type SightId } from "../shared/sky.ts";
import { CARD_H, CARD_W, cloudCard, DOME_H, DOME_W, drawCard, drawDome, sightCard, type DomeView } from "../client/src/sky-dome.ts";
export class Tela {
  w: number; h: number; d: Uint8Array;
  constructor(w: number, h: number) { (this.w = w), (this.h = h), (this.d = new Uint8Array(w * h * 3)); }
  createImageData(w: number | ImageData, h = 0) { const a = typeof w === "number" ? w : w.width, b = typeof w === "number" ? h : w.height; return { width: a, height: b, data: new Uint8ClampedArray(a * b * 4) } as ImageData; }
  putImageData(im: ImageData, x0: number, y0: number) { for (let y = 0; y < im.height; y += 1) for (let x = 0; x < im.width; x += 1) { const o = ((y + y0) * this.w + x + x0) * 3, i = (y * im.width + x) * 4; if (im.data[i + 3]) (this.d[o] = im.data[i]!), (this.d[o + 1] = im.data[i + 1]!), (this.d[o + 2] = im.data[i + 2]!); } }
}
const crc = (b: Uint8Array) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
export function sheet(f: string, tt: Tela[], cols: number, k: number) {
  const cw = tt[0]!.w + 2, ch = tt[0]!.h + 2, W = cw * cols * k, H = ch * Math.ceil(tt.length / cols) * k, raw = Buffer.alloc((W * 3 + 1) * H, 30);
  for (let y = 0; y < H; y += 1) raw[y * (W * 3 + 1)] = 0;
  tt.forEach((t, i) => { const X = (i % cols) * cw * k, Y = Math.floor(i / cols) * ch * k; for (let y = 0; y < t.h * k; y += 1) for (let x = 0; x < t.w * k; x += 1) { const s = (Math.floor(y / k) * t.w + Math.floor(x / k)) * 3, q = (Y + y) * (W * 3 + 1) + 1 + (X + x) * 3; raw[q] = t.d[s]!, raw[q + 1] = t.d[s + 1]!, raw[q + 2] = t.d[s + 2]!; } });
  const part = (n: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(n), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length), c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }, h = Buffer.alloc(13);
  h.writeUInt32BE(W, 0), h.writeUInt32BE(H, 4), h.set([8, 2, 0, 0, 0], 8);
  writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", h), part("IDAT", deflateSync(raw)), part("IEND", Buffer.alloc(0))]));
}
export const cielo = (a: string[]): DomeView => ({ cloud: (a[0] || "cumuli") as CloudId, hour: +(a[1] || 13), sun: +(a[2] || 45), sky: (a[3] || "sereno") as "sereno", sight: (a[4] || null) as SightId | null, spot: +(a[5] || 1), city: a[6] || "Roma", moon: +(a[7] || 0.4), seed: +(a[8] || 77), wind: 12 });
if (process.argv[1]?.endsWith("sky-shots.ts")) {
  const [file, what, k = "2", cols = "4", ...voci] = process.argv.slice(2), one = (w: number, h: number, f: (g: Tela) => void) => { const t = new Tela(w, h); f(t); return t; };
  const tt = what === "nuvole" ? CLOUD_IDS.map((c) => one(CARD_W, CARD_H, (g) => drawCard(g, cloudCard(c)))) : what === "fenomeni" ? SIGHT_IDS.map((c) => one(CARD_W, CARD_H, (g) => drawCard(g, sightCard(c)))) : what === "cielo" ? voci.map((v) => one(DOME_W, DOME_H, (g) => drawDome(g, cielo(v.split(",")), +(v.split(",")[9] || 900))))
    : await (await import("./sky-scene.ts")).altre(what!, voci, one);
  sheet(file!, tt, +cols, +k);
  const n = new Set<number>(); for (const t of tt) for (let i = 0; i < t.d.length; i += 3) n.add((t.d[i]! << 16) | (t.d[i + 1]! << 8) | t.d[i + 2]!);
  console.log(`${file}: ${tt.length} disegni, ${n.size} colori`);
}
