// Le orbite disegnate: cartoline, spazio, Belvedere, Rondine, fotografie, carta, tetto, cupola, stazioni, attrezzi.
// Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import * as A from "../client/src/orbit-art.ts";
import * as D from "../client/src/orbit-dome.ts";
import * as P from "../client/src/orbit-pic.ts";
import { DEAD_IDS, GEAR_IDS, SAT_IDS, SCENE_IDS, STATION_IDS } from "../shared/orbit.ts";
import { cupola, nuvole, ROMA, spia, T0 } from "./orbit-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`); };
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let px: Uint8ClampedArray = new Uint8ClampedArray(4);
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const over: string[] = [], flat: string[] = [];
let most = 0;
const seen = (name: string, least: number, size?: number) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); if (size && px.length !== size * 4) flat.push(`${name}: misura`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };


check("ventidue cartoline, vuote e piene, tutte diverse", twins(SAT_IDS.flatMap((k) => [0, 1].map((h): [string, number] => { A.drawQsl(g, `${k}|${h}|90`); return [`${k} ${h}`, seen(`cartolina ${k}`, h ? 24 : 4, A.QSL_W * A.QSL_H)]; }))));
check("ogni satellite, da vicino", twins(SAT_IDS.map((sat) => { A.drawSpace(g, { sat, sick: 0, lon: 10 }, 700); return [sat, seen(`spazio ${sat}`, 40, A.SPACE_W * A.SPACE_H)]; })));
check("chi è malato si vede", twins(DEAD_IDS.flatMap((sat) => [0, 3].map((sick): [string, number] => { A.drawSpace(g, { sat, sick, lon: 10 }, 700); return [`${sat} ${sick}`, sum(px)]; }))));
check("il Belvedere: di giorno, di notte, e chi parla", twins(([[40, null], [-40, null], [40, "sol"], [40, "tome"], [40, "priya"]] as const).map(([sun, who]) => { A.drawBel(g, { lon: 12, lat: 40, sun, who }, 700); return [`${sun} ${who}`, seen("belvedere", 50, A.BEL_W * A.BEL_H)]; })));
check("la Rondine cambia con chi la tiene su", twins(([[false, 0], [true, 0], [true, 16]] as const).map(([mine, memories]) => { A.drawRondine(g, { lon: 12, lat: 40, mine, memories }, 700); return [`${mine} ${memories}`, seen("rondine", 40, A.RON_W * A.RON_H)]; })));
check("dodici posti dall'alto, tutti diversi", twins(SCENE_IDS.map((k) => { P.drawSpy(g, spia(k)); return [k, seen(`posto ${k}`, 12, P.PIC_W * P.PIC_H)]; })));
check("quello che si conta si vede", twins([3, 4, 5, 6, 7, 8].flatMap((n) => SCENE_IDS.map((k): [string, number] => { P.drawSpy(g, spia(k, n)); return [`${k} ${n}`, sum(px)]; }))));
check("le strisce mescolate sono un altro disegno", twins([undefined, [1, 0, 2, 3, 4, 5, 6, 7], [7, 6, 5, 4, 3, 2, 1, 0]].map((o, i) => { P.drawSpy(g, spia("porto", 5, 5, o)); return [`${i}`, sum(px)]; })));
check("le nuvole cambiano con l'ora", twins([0, 1, 2, 5, 9].map((h) => { P.drawMeteo(g, nuvole(h)); return [`${h}`, seen(`nuvole ${h}`, 8, P.PIC_W * P.PIC_H)]; })));
check("la carta, con chi si sceglie", twins(SAT_IDS.map((pick) => { P.drawMondo(g, { ms: T0, site: ROMA, sats: SAT_IDS, pick }, 700); return [pick, seen("carta", 40, P.WM_W * P.WM_H)]; })));
check("chi si tocca sulla carta sta dentro", SAT_IDS.filter((k) => { const q = P.spotOf(k, T0); return q.x < 0 || q.y < 0 || q.x > P.WM_W || q.y > P.WM_H; }));
{
  const dome = (hour: number, sun: number, sky: string) => ({ city: "Roma", hour, sun, moon: 0.2, sky, cloud: "limpido", sight: null, spot: 0, seed: 5, wind: 8 }) as Parameters<typeof D.drawTettoOrb>[1]["dome"];
  const roof = (h: number, sun: number, sky: string, n: number, live = false, t = 700) => { D.drawTettoOrb(g, { dome: dome(h, sun, sky), gear: GEAR_IDS.slice(0, n), live: live ? { sat: "belvedere", az: 200, el: 40, eye: false } : null }, t); return seen(`tetto ${h} ${sky} ${n}`, 40, D.TT_W * D.TT_H); };
  check("il tetto cambia con l'ora, col tempo e con gli attrezzi", twins([...([[21, -30], [13, 40], [18, -3]] as const).flatMap(([h, sun]) => ["sereno", "pioggia", "neve"].map((w): [string, number] => [`${h} ${w}`, roof(h, sun, w, 10)])), ...[1, 2, 4, 7].map((n): [string, number] => [`${n}`, roof(21, -30, "sereno", n)]), ["passa", roof(21, -30, "sereno", 10, true)]]));
  check("quello che si tocca sul tetto sta dentro", GEAR_IDS.filter((k) => { const r = D.gearSpot(k); return r.x < 0 || r.y < 0 || r.x + r.w > D.TT_W + 2 || r.y + r.h > D.TT_H + 2; }));
  check("la cupola va avanti", twins([-1, 0, 10, 30, 47.5].map((i) => { D.drawCupola(g, cupola(i), 700); return [`${i}`, seen(`cupola ${i}`, 40, D.CU_W * D.CU_H)]; })));
  check("le tre luci si muovono", new Set([0, 2000, 5000].map((t) => { D.drawOcchio(g, { dome: dome(21, -30, "sereno"), pass: "belvedere:1:Roma", found: false }, t); return seen("occhio", 20, D.TT_W * D.TT_H); })).size === 3);
}
check("dieci attrezzi, comprati e no", twins(GEAR_IDS.flatMap((k) => [0, 1].map((h): [string, number] => { D.drawGear(g, `${k}|${h}`); return [`${k} ${h}`, seen(`attrezzo ${k}`, 8, D.GI_W * D.GI_H)]; }))));
check("otto stazioni, otto oggetti", twins([...STATION_IDS.map((k): [string, number] => { D.drawStation(g, `${k}|1`); return [k, seen(`stazione ${k}`, 10, D.ST_W * D.ST_H)]; }), ["vuota", (D.drawStation(g, "marea|0"), sum(px))]]));
check("il tavolo di notte e di giorno, con chi legge", twins([...STATION_IDS.map((k): [string, number] => { D.drawNumeri(g, { station: k, on: true, copied: 2, hour: 23 }, 700); return [k, seen(`tavolo ${k}`, 40, D.NU_W * D.NU_H)]; }), ["giorno", (D.drawNumeri(g, { station: null, on: false, copied: 0, hour: 12 }, 700), sum(px))]]));
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
