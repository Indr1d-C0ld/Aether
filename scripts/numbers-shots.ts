// Guarda i disegni delle stazioni di numeri in Node: node scripts/numbers-shots.ts <file.png> <che cosa> <scala> <colonne> [voci…]
import { quadri } from "./numbers-scene.ts";
import { sheet, Tela } from "./sky-shots.ts";
const [file, what, k = "2", cols = "4", ...voci] = process.argv.slice(2), one = (w: number, h: number, f: (g: never) => void) => { const t = new Tela(w, h); f(t as never); return t; };
const tt = await quadri(what!, voci, one);
sheet(file!, tt, +cols, +k);
const n = new Set<number>(); for (const t of tt) for (let i = 0; i < t.d.length; i += 3) n.add((t.d[i]! << 16) | (t.d[i + 1]! << 8) | t.d[i + 2]!);
console.log(`${file}: ${tt.length} disegni, ${n.size} colori`);
