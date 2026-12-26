// Quadri di prova per orbit-shots.ts e smoke-orbit-art.ts.
import { cellsAt } from "../server/air-gen.ts";
import { GEAR_IDS, linesOf, passesOf, SAT_IDS, SCENE_IDS, STATION_IDS, trackOf, under, type SceneId, type StationId } from "../shared/orbit.ts";
import type { DomeView } from "../client/src/sky-dome.ts";
import * as P from "../client/src/orbit-pic.ts";
import * as D from "../client/src/orbit-dome.ts";
import type { Tela } from "./sky-shots.ts";
export const T0 = Date.UTC(2026, 11, 26, 17, 40);
export const ROMA = { city: "Roma", lat: 41.9, lon: 12.5 };
export const LINES = Array.from({ length: 48 }, (_, i) => Math.min(1, 0.25 + Math.sin((i / 47) * Math.PI) * 1.1));
export const nuvole = (h: number, sat: "nembo" | "brina" = "nembo") => { const at = T0 + h * 3600_000, u = under(sat, at); return JSON.stringify({ sat, at, lat: u.lat, lon: u.lon, cells: cellsAt(at), lines: LINES }); };
export const spia = (scene: SceneId, n = 6, seed = 5, order?: number[]) => JSON.stringify({ scene, seed, n, lines: LINES.map((x) => Math.max(x, 0.7)), order });
export function cupola(i: number): D.CupolaView { const p = passesOf("nembo", ROMA, T0, T0 + 86400_000).sort((a, b) => b.max - a.max)[0]!, track = trackOf(p, ROMA), q = track[Math.max(0, Math.min(47, Math.floor(i)))]!; return { sat: "nembo", track, i, aim: [q.x + 0.08, q.y - 0.05], f: q.f, width: 28, got: linesOf(track, track.map((x, n) => [x.x + (n % 14 > 9 ? 0.3 : 0), x.y, x.f]), "croce", [], 0.15).slice(0, Math.max(0, Math.floor(i))), now: 0.7, city: "Roma", seed: 5 }; }
export async function altre(what: string, voci: string[], one: (w: number, h: number, f: (g: never) => void) => Tela): Promise<Tela[]> {
  if (what === "mondo") return [one(P.WM_W, P.WM_H, (g) => P.drawMondo(g, { ms: T0, site: ROMA, sats: SAT_IDS, pick: (voci[0] ?? "belvedere") as "belvedere" }, 900))];
  if (what === "nuvole") return voci.map((v) => one(P.PIC_W, P.PIC_H, (g) => P.drawMeteo(g, nuvole(+v, +v % 2 ? "brina" : "nembo"))));
  if (what === "spia") return (voci.length ? (voci as SceneId[]) : SCENE_IDS).map((k) => one(P.PIC_W, P.PIC_H, (g) => P.drawSpy(g, spia(k))));
  const dome = (h = 21, sun = -20, sky = "sereno"): DomeView => ({ city: "Roma", hour: h, sun, moon: 0.2, sky: sky as "sereno", cloud: "limpido", sight: null, spot: 0, seed: 5, wind: 8 });
  if (what === "attrezzi") return GEAR_IDS.map((k, i) => one(D.GI_W, D.GI_H, (g) => D.drawGear(g, `${k}|${i % 5 === 4 ? 0 : 1}`)));
  if (what === "stazioni") return STATION_IDS.map((k, i) => one(D.ST_W, D.ST_H, (g) => D.drawStation(g, `${k}|${i === 7 && voci[0] ? 0 : 1}`)));
  if (what === "tetto") return voci.map((v) => { const [h, sun, n, sky] = v.split(","); return one(D.TT_W, D.TT_H, (g) => D.drawTettoOrb(g, { dome: dome(+h!, +sun!, sky), gear: GEAR_IDS.slice(0, +n!), live: { sat: "belvedere", az: 230, el: 50, eye: +sun! < -6 } }, 1200)); });
  if (what === "occhio") return [one(D.TT_W, D.TT_H, (g) => D.drawOcchio(g, { dome: dome(), pass: voci[0] ?? "belvedere:1:Roma", found: true }, 4000))];
  if (what === "numeri") return voci.map((v) => { const [k, h] = v.split(","); return one(D.NU_W, D.NU_H, (g) => D.drawNumeri(g, { station: k as StationId, on: true, copied: 3, hour: +(h ?? 23) }, 1200)); });
  return [one(D.CU_W, D.CU_H, (g) => D.drawCupola(g, cupola(+(voci[0] ?? 28)), 1200))];
}
