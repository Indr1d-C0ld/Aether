// Il ritratto di ogni mezzo, per il registro dei viaggi: lo stesso disegno della scena, fermo, su uno sfondo pulito,
// ritagliato dove si riconosce meglio.
import { SHEET, type Kind, type Style } from "../../shared/travel.ts";
import { EMPTY } from "./figure.ts";
import { Pix, grain, hash, mix, skyAt, smooth, tone } from "./pix.ts";
import { buildCar } from "./travel-cars.ts";
import { RAIL, TH, TW, cloud, cloudTones } from "./travel-land.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const MODEL_W = 200;
export const MODEL_H = 112;
export const kindOf = (s: Style): Kind => (["traghetto", "liner", "cargo", "battello"].includes(s) ? "nave" : s === "jet" || s === "elica" ? "aereo" : "treno");
/** Da dove si ritaglia, e a che ora: ognuno ha la sua luce. */
const SHOT: Record<Style, [x: number, y: number, hour: number]> = {
  epoca: [92, 140, 18.2], notte: [92, 140, 19.4], veloce: [92, 140, 10], acciaio: [92, 140, 15.5], russo: [30, 140, 8], coloniale: [92, 140, 17.4],
  traghetto: [92, 128, 11], liner: [176, 100, 15], cargo: [92, 120, 14], battello: [30, 128, 9], jet: [92, 146, 12.5], elica: [92, 146, 7.4],
};
export function drawModel(g: G, id: string) {
  const style = id as Style;
  const kind = kindOf(style);
  const [X, Y, hour] = SHOT[style];
  const sky = skyAt(hour, "sereno");
  const z = hash(`mezzo:${style}`) % 977;
  const s = new Pix(TW, TH);
  s.self = 0, s.depth = 0;
  s.a.fill(EMPTY), s.e.fill(0), s.z.fill(0);
  const car = buildCar(s, { kind, style, first: false, sky, weather: "sereno", line: `scheda:${SHEET[style].since}`, hour });
  const mask = new Uint8Array(TW * TH);
  for (let i = 0; i < mask.length; i += 1) mask[i] = s.a[i] === EMPTY ? 0 : 1;
  s.develop();
  const body = s.base;
  s.live = true;
  // lo sfondo: cielo, due nuvole, colline o mare
  const hz = kind === "aereo" ? TH : 160;
  s.fade(0, 0, TW, 90, sky.top, sky.mid, 6), s.fade(0, 90, TW, hz - 90, sky.mid, kind === "aereo" ? sky.mid : sky.low, 6);
  const ramp = cloudTones(sky, "sereno");
  for (let k = 0; k < 6; k += 1) cloud(s, X - 20 + k * 40 + grain(k, z) * 20, Y + 10 + grain(k, z + 1) * 22, 34 + grain(k, z + 2) * 40, 10 + grain(k, z + 3) * 8, ramp, z + k);
  if (kind === "aereo") for (let k = 0; k < 12; k += 1) cloud(s, X - 30 + k * 22, 262 + (k % 3) * 5, 60, 18, ramp, z + 20 + k);
  else for (let x = 0; x < TW; x += 1) { const h = 6 + smooth(x, 1, 46, z) * 16; s.p(x, hz - h, 1, h, mix(sky.far, sky.low, 0.24)); }
  if (kind === "nave") for (let y = hz; y < TH; y += 1) for (let x = X; x < X + MODEL_W; x += 1) { const v = grain((x + y * 3) >> 3, y, z); s.dot(x, y, tone(mix(sky.low, "#1f6288", 0.7), v < 0.08 ? 0.3 : v < 0.4 ? -0.06 : -0.14)); }
  if (kind === "treno") {
    for (let y = hz; y < TH; y += 1) for (let x = X; x < X + MODEL_W; x += 1) s.dot(x, y, tone(sky.near, 0.1 + Math.floor((smooth(x, y * 5, 20, z) - 0.5) * 5) * 0.07));
    s.p(0, RAIL, TW, 2, "#b0a8a4"), s.p(0, RAIL + 2, TW, 1, "#4c4644");
    for (let y = RAIL + 3; y < RAIL + 11; y += 1) for (let x = X; x < X + MODEL_W; x += 1) s.dot(x, y, tone("#7c746c", (grain(x, y, z) - 0.5) * 0.4 - (y - RAIL) * 0.02));
  }
  const { out } = s;
  for (let i = 0; i < out.length; i += 1) if (mask[i]) out[i] = body[i]!;
  for (const q of car.glass) s.veil(q.x, q.y, q.w, q.h, sky.night > 0.4 ? "#2a3050" : "#cfe4f0", 0.14);
  const env = { now: 2600, S: 40, speed: 0, alt: kind === "aereo" ? 1 : 0, jolt: 0, sky, dark: false, next: "Roma", weather: "sereno" };
  for (const f of car.back) f(env);
  for (const f of car.front) f(env);
  s.live = false;
  const c = new Pix(MODEL_W, MODEL_H);
  c.begin();
  for (let y = 0; y < MODEL_H; y += 1) for (let x = 0; x < MODEL_W; x += 1) c.out[y * MODEL_W + x] = out[(y + Y) * TW + x + X]!;
  c.flush(g);
}
