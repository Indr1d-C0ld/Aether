// Il robot disegnato: pezzi, vernici, ritratti, casa, cimeli, ricordi, posti, piante, ring, mosse.
// Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import * as A from "../client/src/robot-art.ts";
import * as M from "../client/src/robot-moves.ts";
import * as P from "../client/src/robot-places.ts";
import * as K from "../client/src/robot-ring.ts";
import * as H from "../client/src/robot-room.ts";
import { COAT_IDS, MEMS, MOVE_IDS, PART_IDS, PLACE_IDS, RELICS, type Mood } from "../shared/robot.ts";
import { forma } from "./robot-scene.ts";
import { mappa } from "./robot-scene2.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`); };
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let px: Uint8ClampedArray = new Uint8ClampedArray(4);
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const over: string[] = [], flat: string[] = [];
let most = 0;
const seen = (name: string, least: number, size: number) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); if (px.length !== size * 4) flat.push(`${name}: misura`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };

const piece = (id: string) => { A.drawPiece(g, id); return seen(`pezzo ${id}`, 6, A.PI_W * A.PI_H); };
check(`${PART_IDS.length} pezzi, tutti diversi`, twins(PART_IDS.map((k) => [k, piece(`${k}|latta|3`)])));
check("dodici vernici si vedono", twins(COAT_IDS.map((c) => [c, piece(`tostapane|${c}|3`)])));
check("chi è malconcio e chi è unico si riconosce", twins([1, 2, 3, 4, 5].map((n) => [`${n}`, piece(`tostapane|latta|${n}`)])));
const home = (o: Partial<H.HomeView>, t = 700) => { H.drawHome(g, { shape: forma(3), name: "Tredici", hour: 19, w: "sereno", relics: [0, 4, 9], notes: 2, mems: 3, bag: 4, out: false, awake: true, charge: 80, hat: false, ...o }, t); return seen("casa", 50, H.RH_W * H.RH_H); };
check("la casa cambia con l'ora, il tempo e chi c'è", twins([["sera", home({})], ["mezzogiorno", home({ hour: 12 })], ["notte", home({ hour: 2 })], ["pioggia", home({ w: "pioggia" })], ["neve", home({ w: "neve" })], ["fuori", home({ out: true })], ["spento", home({ awake: false })], ["cappello", home({ hat: true })], ["mensola", home({ relics: RELICS.map((_, i) => i) })], ["ricordi", home({ mems: 12 })]]));
check("lo stato d'animo si vede", twins((["sereno", "contento", "stanco", "ammaccato"] as Mood[]).map((m) => [m, home({ shape: forma(3, m) })])));
check("trenta robot, trenta facce", twins(Array.from({ length: 30 }, (_, i) => [`${i}`, home({ shape: forma(i) })])));
check("quello che si tocca in casa sta dentro", Object.entries(H.homeSpots).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > H.RH_W || r.y + r.h > H.RH_H).map(([k]) => k));
check("quaranta cimeli, trovati e no", twins([...RELICS.map((_, i): [string, number] => { H.drawRelic(g, `${i}|1`); return [`${i}`, seen(`cimelio ${i}`, 5, H.RE_W * H.RE_H)]; }), ["manca", (H.drawRelic(g, "0|0"), sum(px))]]));
check("dodici ricordi, dodici fotografie", twins([...Array.from({ length: MEMS }, (_, i): [string, number] => { H.drawMem(g, H.memKey(i, true)); return [`${i}`, seen(`ricordo ${i}`, 12, H.ME_W * H.ME_H)]; }), ["manca", (H.drawMem(g, H.memKey(0, false)), sum(px))]]));
check("dieci posti, visti e da vedere", twins(PLACE_IDS.flatMap((k) => [0, 1].map((d): [string, number] => { P.drawPlace(g, `${k}|${d}`); return [`${k} ${d}`, seen(`posto ${k}`, 12, P.CA_W * P.CA_H)]; }))));
check("dieci piante, e si scoprono camminando", twins(PLACE_IDS.flatMap((k) => ([[1, false], [0, true]] as const).map(([n, all]): [string, number] => { P.drawMap(g, mappa(k, 5, n, all), 700); return [`${k} ${all}`, seen(`pianta ${k}`, 10, P.MAP_W * P.MAP_H)]; }))));
const ring = (o: Partial<K.RingView>, t = 700) => { K.drawRing(g, { a: forma(2), b: forma(7), pa: 3, pb: 5, la: 0, lb: 0, armsA: 0, armsB: 0, hit: null, down: null, out: null, cheer: 0, seed: 5, ...o } as K.RingView, t); return seen("ring", 50, K.RI_W * K.RI_H); };
check("il ring: fermi, un colpo, a terra, fuori", twins([["fermi", ring({})], ["colpo", ring({ hit: "b", la: 0.8 })], ["a terra", ring({ down: "b" })], ["fuori", ring({ out: "b", pb: 9 })], ["avanti", ring({ pa: 5, pb: 7 })]]));
check("il pubblico si muove", new Set([0, 400, 900, 1700].map((t) => ring({}, t))).size > 1);
check("sei mosse, sei figure", twins(MOVE_IDS.map((k) => { M.drawMove(g, k); return [k, seen(`mossa ${k}`, 8, M.MO_W * M.MO_H)]; })));
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
