// Da dove vengono le alte e le basse pressioni: una fila di centri che nascono, crescono, si spostano e muoiono, sempre gli stessi per tutti.
// Nessuno stato: il tempo di ieri e quello di dopodomani si calcolano come quello di adesso. Regole e carta: shared/air.ts.
import { airFrom, lonOf, wrapLon, type Air, type Cell, type Place } from "../shared/air.ts";

const H = 3600_000;
const roll = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15, h = Math.imul(h, 2246822507), h ^= h >>> 13, h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** I nomi delle tempeste, in fila: a chi si affeziona al maltempo piace sapere come si chiama. */
export const NAMES = ["Agata", "Bruno", "Clelia", "Dario", "Elettra", "Fosco", "Gilda", "Ettore", "Ilaria", "Livio", "Mirta", "Nestore", "Olimpia", "Pacifico", "Quinta", "Rocco", "Sibilla", "Tullio", "Urania", "Vasco", "Zelda", "Alarico", "Berenice", "Corrado", "Desdemona", "Egidio", "Fedora", "Gaspare", "Ines", "Leandro", "Morgana", "Nicodemo", "Ofelia", "Pilade", "Rosalba", "Saverio", "Teodora", "Ulisse", "Viola", "Zeno", "Ada", "Aurelio", "Bianca", "Cosimo", "Damiana", "Emilio", "Flora", "Germano", "Ida", "Leone", "Marta", "Norberto", "Pietro", "Romilda", "Teresa", "Ugo", "Zaccaria", "Amelia", "Battista", "Cesira", "Donato", "Edvige", "Fausto", "Ginevra", "Iris", "Lorenzo", "Miranda", "Nives", "Orlando", "Perla", "Renato", "Serena", "Tobia", "Ursula", "Virgilio", "Wanda", "Adelina", "Bernardo", "Celeste", "Dina", "Eugenio", "Filippa", "Guido", "Ivo"];
type Belt = { k: string; n: number; low: boolean; lat: [number, number]; d: [number, number]; r: [number, number]; /** gradi al giorno, verso est */ v: [number, number]; /** ore di vita */ life: [number, number] };
const BELTS: Belt[] = [
  { k: "bn", n: 8, low: true, lat: [38, 62], d: [-16, -44], r: [10, 17], v: [9, 19], life: [96, 168] },
  { k: "bs", n: 6, low: true, lat: [-34, -58], d: [-16, -42], r: [10, 17], v: [10, 21], life: [96, 168] },
  { k: "tn", n: 4, low: true, lat: [8, 25], d: [-9, -46], r: [5, 9], v: [-12, -4], life: [110, 200] },
  { k: "ts", n: 3, low: true, lat: [-9, -22], d: [-9, -40], r: [5, 9], v: [-11, -3], life: [110, 200] },
  { k: "an", n: 7, low: false, lat: [24, 54], d: [9, 27], r: [13, 23], v: [2, 10], life: [130, 250] },
  { k: "as", n: 5, low: false, lat: [-22, -46], d: [9, 25], r: [13, 22], v: [3, 11], life: [130, 250] },
];
const memo = new Map<string, Cell[]>();
/** I centri di pressione in un momento (all'ora). */
export function cellsAt(ms: number): Cell[] {
  const h = Math.floor(ms / H), key = String(h);
  let l = memo.get(key);
  if (l) return l;
  l = [];
  let slot = -1; // ogni corsia di basse ha quattro nomi suoi: due tempeste nello stesso momento non si chiamano mai uguale
  for (const b of BELTS) for (let i = 0; i < b.n; i += 1) {
    if (b.low) slot += 1;
    const span = b.life[0] + roll(`${b.k}${i}:vita`) * (b.life[1] - b.life[0]), z = h / span + roll(`${b.k}${i}:fase`), g = Math.floor(z), u = z - g, id = `${b.k}${i}.${g}`;
    const f = (k: string, [a, c]: [number, number]) => a + roll(`${id}:${k}`) * (c - a);
    // le estati spostano le basse verso i poli
    const age = u * span, power = Math.sin(Math.PI * u) ** 0.7, d = f("d", b.d) * power;
    if (Math.abs(d) < 2.5) continue;
    const lat = f("lat", b.lat) + (u - 0.5) * (b.low ? (b.lat[0] > 0 ? 9 : -9) : 0) + Math.sin(age / 19 + i) * 1.6;
    const peak = f("d", b.d);
    l.push({ id, name: b.low && peak < -30 ? NAMES[slot + 21 * (g % 4)]! : null, low: b.low, lon: wrapLon((i + roll(`${id}:lon`)) * (360 / b.n) + (f("v", b.v) * age) / 24), lat, d: Math.round(d * 10) / 10, r: Math.round(f("r", b.r) * (0.8 + 0.2 * power) * 10) / 10 });
  }
  if (memo.size > 900) memo.clear();
  memo.set(key, l);
  return l;
}
const smooth = (k: string, h: number, step: number) => { const i = Math.floor(h / step), u = h / step - i, e = u * u * (3 - 2 * u); return (roll(`${k}:${i}`) * (1 - e) + roll(`${k}:${i + 1}`) * e) * 2 - 1; };
const airs = new Map<string, Air>();
/** L'aria vera in una città, all'ora. */
export function airAt(at: Place, ms: number): Air {
  const h = Math.floor(ms / H), key = `${at.city}:${h}`;
  let a = airs.get(key);
  if (!a) {
    a = airFrom(cellsAt(h * H), cellsAt((h - 3) * H), at, h * H, { a: smooth(`a:${at.city}`, h, 9), b: smooth(`b:${at.city}`, h, 6), c: smooth(`c:${at.city}`, h, 13) });
    if (airs.size > 40_000) airs.clear();
    airs.set(key, a);
  }
  return a;
}
export const placeOf = (t: { city: string; x: number; lat: number }): Place => ({ city: t.city, lon: lonOf(t.x), lat: t.lat });
/** La carta come la vede chi prevede: più si guarda lontano, più i centri finiscono fuori posto. `skill` va da 0 a 1. */
export function guessCells(run: number, ms: number, skill: number, who = "ufficio"): Cell[] {
  const ahead = Math.max(0, (ms - run) / H);
  if (!ahead) return cellsAt(ms);
  const k = (Math.pow(ahead / 24, 0.85) * (1 - skill * 0.75));
  return cellsAt(ms).map((c) => {
    const e = (q: string) => roll(`${who}:${Math.floor(run / (6 * H))}:${c.id}:${q}`) * 2 - 1;
    return { ...c, lon: wrapLon(c.lon + e("x") * 5.5 * k), lat: c.lat + e("y") * 3 * k, d: Math.round(c.d * (1 + e("d") * 0.22 * k) * 10) / 10 };
  });
}
/** L'indice geomagnetico, da 0 a 9: quando sale, le onde corte gracchiano e a nord si accende l'aurora. */
export function kpAt(ms: number): number {
  const h = ms / H, base = 1.6 + smooth("kp", h, 7) * 1.4 + smooth("kp2", h, 31) * 0.9;
  const d = Math.floor(h / 40), burst = roll(`kpb:${d}`) < 0.24 ? Math.exp(-(((h - d * 40 - 20) / 9) ** 2)) * (3 + roll(`kpf:${d}`) * 4.5) : 0;
  return Math.round(Math.max(0, Math.min(9, base + burst)) * 10) / 10;
}
