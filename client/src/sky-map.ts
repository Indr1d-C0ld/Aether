// Il tempo sulla mappa del Reticolo: nuvole viste da sopra, fronti, lampi e allerte, sopra a qualsiasi veste della carta.
import { useEffect, useState } from "react";
import { airFrom, frontsOf, lonOf, wrapLon, xOf, yOf } from "../../shared/air.ts";
import type { MapSky } from "../../shared/sky.ts";
import { net } from "./net.ts";
import { bayer, smooth } from "./pix.ts";

let kept: { at: number; d: MapSky } | null = null;
/** Il tempo di tutte le città: si chiede una volta ogni cinque minuti, e basta per tutte le pagine. */
export function useMapSky(on = true): MapSky | null {
  const [d, setD] = useState<MapSky | null>(kept?.d ?? null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const load = () => { if (kept && Date.now() - kept.at < 280_000) return setD(kept.d); void net.do("sky", { cmd: "map" }, true).then((r) => { if (r.ok) (kept = { at: Date.now(), d: r.data as MapSky }), live && setD(kept.d); }); };
    load();
    const t = window.setInterval(load, 300_000);
    return () => { (live = false), window.clearInterval(t); };
  }, [on]);
  return d;
}
let layer: { d: MapSky; c: HTMLCanvasElement } | null = null;
function clouds(d: MapSky): HTMLCanvasElement {
  if (layer?.d === d) return layer.c;
  const c = document.createElement("canvas"), W = 320, H = 180, FW = 65, FH = 37;
  (c.width = W), (c.height = H);
  const g = c.getContext("2d")!, im = g.createImageData(W, H), now = Date.now(), f = Array.from({ length: FW * FH }, (_, o) => airFrom(d.cells, d.cells, { city: "", lon: lonOf((o % FW) * 5), lat: 90 - Math.floor(o / FW) * 5 }, now));
  const at = (k: "cloud" | "rain", x: number, y: number) => { const X = x / 5, Y = y / 5, i = Math.min(FW - 2, Math.floor(X)), j = Math.min(FH - 2, Math.floor(Y)), u = X - i, v = Y - j, o = j * FW + i; return (f[o]![k] * (1 - u) + f[o + 1]![k] * u) * (1 - v) + (f[o + FW]![k] * (1 - u) + f[o + FW + 1]![k] * u) * v; };
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const k = at("cloud", x, y) + (smooth(x, y * 1.4, 8, 12) - 0.5) * 0.5 + (smooth(x, y, 3, 13) - 0.5) * 0.24, a = Math.floor(Math.max(0, Math.min(1, (k - 0.42) * 2 + (bayer(x, y) - 0.5) * 0.3)) * 4) / 4, r = at("rain", x, y), o = (y * W + x) * 4;
    im.data.set(r > 1.6 && bayer(x, y) < Math.min(0.8, r / 9) ? [90, 180, 255] : [226, 236, 252], o), (im.data[o + 3] = a * 128);
  }
  // i fronti
  for (const cell of d.cells) { const q = frontsOf(cell); if (!q) continue; for (const [l, col] of [[q.cold, [74, 154, 255]], [q.warm, [255, 90, 90]]] as const) for (let i = 1; i < l.length; i += 1) { const x0 = xOf(l[i - 1]![0]), y0 = yOf(l[i - 1]![1]), dx = (wrapLon(l[i]![0] - l[i - 1]![0]) / 360) * W, dy = yOf(l[i]![1]) - y0, n = Math.ceil(Math.hypot(dx, dy)); for (let k = 0; k < n; k += 1) { const x = ((Math.round(x0 + (dx * k) / n) % W) + W) % W, y = Math.round(y0 + (dy * k) / n); if (y >= 0 && y < H) im.data.set([...col, 235], (y * W + x) * 4); } } }
  g.putImageData(im, 0, 0);
  layer = { d, c };
  return c;
}
const TONE = ["", "#f0cc4a", "#ff9a3a", "#ff4a4a"];
export function drawMapSky(g: CanvasRenderingContext2D, d: MapSky, view: { x: number; y: number; w: number; h: number }, t: number) {
  const W = g.canvas.width, H = g.canvas.height, kx = W / view.w, ky = H / view.h;
  g.imageSmoothingEnabled = false;
  g.drawImage(clouds(d), view.x, view.y, view.w, view.h, 0, 0, W, H);
  d.towns.forEach((c, i) => {
    const x = Math.round((c.x - view.x) * kx), y = Math.round((c.y - view.y) * ky);
    if (x < -8 || y < -8 || x > W + 8 || y > H + 8) return;
    if (c.w === "temporale" && (Math.floor(t / 90) + i * 7) % 19 === 0) (g.fillStyle = "#fff8b0"), g.fillRect(x + 3, y - 9, 1, 4), g.fillRect(x + 2, y - 5, 3, 1), g.fillRect(x + 2, y - 4, 1, 4);
    if (c.level >= 1) { const r = 3 + (c.level > 1 ? Math.floor(t / 150 + i) % 5 : 0); g.strokeStyle = TONE[c.level]!, g.lineWidth = 1, g.strokeRect(x - r + 0.5, y - r + 0.5, r * 2, r * 2); }
  });
}
