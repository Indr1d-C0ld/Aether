// La carta dei rilevamenti: ogni orecchio disegna una fascia larga quanto il suo dubbio; dove le fasce si incontrano, qualcuno legge numeri.
import type { Fix } from "../../shared/numbers.ts";
import { ahead } from "../../shared/hf.ts";
import { sunOver } from "../../shared/orbit.ts";
import { bayer, mix, Pix, smooth, tone, type C } from "./pix.ts";
import { isLand, lamps, soil, type G } from "./orbit-art.ts";

export const NM_W = 480;
export const NM_H = 240;
const LAT0 = 78, LAT1 = -60;
export const mapX = (lon: number) => ((lon + 180) / 360) * NM_W;
export const mapY = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * NM_H;
export type MapView = { ms: number; fixes: Fix[]; towns: { city: string; lat: number; lon: number }[]; pick: string | null; found: { lat: number; lon: number } | null; pins: { lat: number; lon: number }[]; ear: string };
/** Un colore e una trama per ogni orecchio: si distinguono anche senza i colori. */
export const BAND: C[] = ["#ffd23d", "#5ac8ff", "#ff7ab8", "#7af0a0", "#ff9a5a", "#c8a0ff", "#ffffff"];
let land: { key: string; s: Pix } | null = null;
function bake(ms: number): Pix {
  const s = new Pix(NM_W, NM_H); s.self = 255;
  for (let y = 0; y < NM_H; y += 1) for (let x = 0; x < NM_W; x += 1) {
    const lon = (x / NM_W) * 360 - 180, lat = LAT0 - (y / NM_H) * (LAT0 - LAT1), el = sunOver(lat, lon, ms), q = Math.max(0, Math.min(1, (el + 7) / 14 + (bayer(x, y) - 0.5) * 0.16)), c = isLand(lon, lat) ? mix("#4a5a58", soil(lon, lat), 0.45) : mix("#122038", "#1c3458", smooth(x, y, 14, 6)), dark = mix(c, "#070b1e", 0.62), L = q < 0.4 ? lamps(lon, lat) : 0;
    s.dot(x, y, L > 0.72 && (x * 7 + y * 5) % 3 === 0 ? "#d8a860" : mix(dark, tone(c, 0.1), Math.round(q * 6) / 6));
    if (x % 40 === 0 || y % 40 === 0) (x + y) % 2 && s.dot(x, y, "#2a3c60");
  }
  s.develop(0); return s;
}
/** Quante fasce coprono un punto: serve anche a dire a parole dove guardare. */
export function drawMap(g: G, v: MapView, t: number) {
  const key = String(Math.floor(v.ms / 1200_000)), s = land?.key === key ? land.s : (land = { key, s: bake(v.ms) }).s; s.begin(), (s.self = 255);
  // le fasce: cerchi massimi, disegnati a passi; ognuna con la sua trama
  v.fixes.forEach((f, i) => {
    const c = BAND[i % BAND.length]!; for (const side of [-1, 0, 1]) for (let km = 120, last: [number, number] | null = null; km < 19000; km += 110) { const p = ahead(f, f.deg + side * f.wide, km), x = mapX(p.lon), y = mapY(p.lat); if (y < 0 || y >= NM_H) { last = null; continue; } if (last && Math.abs(last[0] - x) < 60 && (side || Math.floor(km / 110) % 6 < 3)) s.line(last[0], last[1], x, y, side ? c : tone(c, -0.3), 1); last = [x, y]; }
    for (let km = 200; km < 19000; km += 150) for (let k = -0.86; k < 0.9; k += 0.22) { const p = ahead(f, f.deg + k * f.wide, km), x = Math.round(mapX(p.lon)), y = Math.round(mapY(p.lat)); if (y >= 0 && y < NM_H && ((x + y * (1 + (i % 3))) % 4 === i % 4)) s.veil(x, y, 1, 1, c, 0.5); }
  });
  for (const q of v.towns) { const x = mapX(q.lon), y = mapY(q.lat), on = q.city === v.pick; s.p(x - 1, y - 1, 3, 3, "#0a1020"), s.dot(x, y, "#e8ecf8"); if (on) { const r = 5 + Math.sin(t / 230) * 1.5; s.ring(x, y, r, r, "#ffffff"), s.ring(x, y, r + 1, r + 1, "#0a1020"); } }
  v.fixes.forEach((f, i) => { const x = mapX(f.lon), y = mapY(f.lat), c = BAND[i % BAND.length]!; s.p(x - 3, y - 3, 7, 7, "#0a1020"), s.p(x - 2, y - 2, 5, 5, c), s.p(x - 1, y - 1, 3, 3, "#0a1020"), s.dot(x, y, c); });
  for (const q of v.pins) { const x = mapX(q.lon), y = mapY(q.lat); s.p(x, y - 6, 1, 6, "#c8ccd8"), s.disc(x, y - 7, 2, 2, "#a83a4a"), s.dot(x - 1, y - 8, "#ffc0c0"); }
  if (v.found) { const x = mapX(v.found.lon), y = mapY(v.found.lat), r = (t / 50) % 26; s.ring(x, y, r, r, "#ff5a4a"), s.p(x, y - 9, 1, 9, "#ffffff"), s.disc(x, y - 11, 3, 3, "#e0302a"), s.dot(x - 1, y - 12, "#ffd0c8"); }
  s.self = 0, s.flush(g);
}
