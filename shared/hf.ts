// Le onde corte: chi si sente, da dove, a che ora. Un conto solo, senza stato: server e pagina ottengono lo stesso risultato.
// Di giorno lo strato alto rimanda indietro le frequenze alte e quello basso mangia le basse; di notte il contrario. Troppo vicino, si salta.
import { sunOver } from "./orbit.ts";

export type Spot = { lat: number; lon: number };
const RAD = Math.PI / 180, RE = 6371;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const HF_LO = 3000;
export const HF_HI = 18000;
export function kmApart(a: Spot, b: Spot): number {
  const u = Math.sin(((b.lat - a.lat) * RAD) / 2), v = Math.sin(((b.lon - a.lon) * RAD) / 2);
  return 2 * RE * Math.asin(Math.sqrt(clamp(u * u + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * v * v)));
}
/** La direzione, in gradi da nord, da cui arriva `b` a chi sta in `a`. */
export function bearingTo(a: Spot, b: Spot): number {
  const dl = (b.lon - a.lon) * RAD, f1 = a.lat * RAD, f2 = b.lat * RAD;
  return (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / RAD + 360) % 360;
}
/** Il punto che si raggiunge partendo da `a` in una direzione, dopo tanti chilometri. */
export function ahead(a: Spot, deg: number, km: number): Spot {
  const d = km / RE, f = a.lat * RAD, t = deg * RAD, lat = Math.asin(clamp(Math.sin(f) * Math.cos(d) + Math.cos(f) * Math.sin(d) * Math.cos(t), -1, 1));
  const lon = a.lon + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(f), Math.cos(d) - Math.sin(f) * Math.sin(lat)) / RAD;
  return { lat: lat / RAD, lon: ((((lon + 180) % 360) + 360) % 360) - 180 };
}
export const gapDeg = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
/** La frequenza più alta che torna giù se sale dritta, in kHz: segue il sole con un po' di ritardo. */
export function critAt(p: Spot, ms: number, kp: number): number {
  const el = Math.max(sunOver(p.lat, p.lon, ms), sunOver(p.lat, p.lon, ms - 5400_000) - 4), day = Math.sqrt(clamp((Math.sin(el * RAD) + 0.16) / 1.16));
  return (3300 + 6200 * day * (1 - Math.abs(p.lat) / 170)) * (1 - Math.max(0, kp - 4) * 0.05 * clamp((Math.abs(p.lat) - 25) / 35));
}
export type Path = { km: number; hops: number; /** la più alta che arriva, kHz */ top: number; /** quanto mangia lo strato basso, a 10 MHz */ eat: number; /** il tragitto corre lungo il crepuscolo */ dusk: boolean };
export function pathOf(tx: Spot, rx: Spot, ms: number, kp: number): Path {
  const km = kmApart(tx, rx), hops = Math.max(1, Math.ceil(km / 3600)), l = km / hops, slant = Math.min(3.4, Math.sqrt(1 + (l / 620) ** 2)), dir = bearingTo(tx, rx);
  let top = Infinity, eat = 0, edge = 0;
  for (let i = 0; i < hops; i += 1) { const p = ahead(tx, dir, l * (i + 0.5)), el = sunOver(p.lat, p.lon, ms); top = Math.min(top, critAt(p, ms, kp) * slant); eat += Math.max(0, Math.sin(el * RAD)) * 0.2; if (Math.abs(el) < 8) edge += 1; }
  return { km, hops, top, eat, dusk: edge / hops >= 0.5 };
}
/** Quanto arriva, da 0 a 1. `kw` è la potenza di chi trasmette. */
export function strengthAt(khz: number, kw: number, tx: Spot, rx: Spot, ms: number, kp: number, q: Path = pathOf(tx, rx, ms, kp)): number {
  if (q.km < 140) return clamp(1 - q.km / 500);
  const over = khz / q.top, roof = over <= 0.92 ? 1 : clamp(1 - (over - 0.92) / 0.16);
  const n = 0.62 + Math.log10(Math.max(1, kw)) * 0.19 - q.eat * (10_000 / khz) ** 1.6 - (q.hops - 1) * 0.075 - Math.max(0, kp - 3.5) * 0.045 + (q.dusk ? 0.12 : 0);
  return Math.round(clamp(n * roof) * 1000) / 1000;
}
/** Dove conviene cercare a quest'ora: una fascia, detta a parole a chi comincia. */
export const goodBand = (rx: Spot, ms: number, kp: number): [number, number] => { const c = critAt(rx, ms, kp), el = sunOver(rx.lat, rx.lon, ms); return el > 5 ? [Math.round((c * 1.0) / 500) * 500, Math.min(HF_HI, Math.round((c * 2.2) / 500) * 500)] : [HF_LO, Math.round((c * 2.3) / 500) * 500]; };
