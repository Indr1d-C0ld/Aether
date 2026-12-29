// Le stazioni di numeri disegnate: stanza, attrezzi, cascata, mano, carta, schede, buste.
// Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import * as F from "../client/src/numbers-fall.ts";
import * as K from "../client/src/numbers-card.ts";
import * as M from "../client/src/numbers-map.ts";
import * as R from "../client/src/numbers-room.ts";
import { FORMAT_IDS, GEAR_IDS, OWNER_IDS, TOOL_IDS, driftOf } from "../shared/numbers.ts";
import { segnali, stanza } from "./numbers-scene.ts";
import { carta, scheda, towns } from "./numbers-scene2.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.slice(0, 6).join(", ")}`}`); };
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let px: Uint8ClampedArray = new Uint8ClampedArray(4), most = 0;
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const over: string[] = [], flat: string[] = [];
const seen = (name: string, least: number, w: number, h: number) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least || px.length !== w * h * 4) flat.push(`${name}: ${n}`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };

const room = (o: Partial<R.RoomView>, t = 700) => { R.drawRoom(g, stanza(o), t); return seen("stanza", 40, R.NR_W, R.NR_H); };
check("la stanza cambia con l'ora, il tempo, gli attrezzi e i fogli", twins([["notte", room({})], ["giorno", room({ hour: 12 })], ["pioggia", room({ w: "pioggia" })], ["neve", room({ w: "neve" })], ["vuota", room({ gear: [] })], ["pochi fogli", room({ sheets: 1 })], ["nessun caso", room({ cases: 0 })], ["niente posta", room({ mail: false })], ["altra sintonia", room({ khz: 12000 })], ["nessuna voce", room({ on: 0 })]]));
check("ogni attrezzo si vede nella stanza", GEAR_IDS.filter((k) => room({ gear: [] }) === room({ gear: [k] })));
check("la stanza si muove", new Set([0, 400, 900, 1700, 2600].map((t) => room({}, t))).size > 1);
check("quello che si tocca sta dentro la stanza", Object.entries(R.roomSpots).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > R.NR_W || r.y + r.h > R.NR_H).map(([k]) => k));
check("nove attrezzi, comprati e no", twins(GEAR_IDS.flatMap((k) => [0, 1].map((o): [string, number] => { R.drawTool(g, `${k}|${o}`); return [`${k} ${o}`, seen(`attrezzo ${k}`, 5, R.NG_W, R.NG_H)]; }))));
const fall = (o: Partial<F.FallView>, t = 90_000) => { F.drawFall(g, { lo: 3000, hi: 18000, at: 6900, signals: segnali, band: [3000, 7500], noise: 0.2, ...o }, t); return seen("cascata", 12, F.WF_W, F.WF_H); };
check("la cascata: vista, sintonia, segnali, rumore", twins([["tutta", fall({})], ["larga", fall({ lo: 5000, hi: 9000 })], ["stretta", fall({ lo: 6500, hi: 7500 })], ["altrove", fall({ at: 12000 })], ["vuota", fall({ signals: [] })], ["temporale", fall({ noise: 0.9 })], ["dopo", fall({}, 92_000)]]));
const one = (even: boolean) => fall({ lo: 6500, hi: 7500, signals: [{ ...segnali.find((s) => s.net)!, even }] });
check("chi legge numeri si riconosce dai trattini", one(true) !== one(false));
const hand = (o: Partial<F.HandView>) => { F.drawHand(g, { seed: "prova", q: 0.8, hand: driftOf("prova").slice(0, 8), i: 8.4, now: 0, wide: 0, ...o }, 700); return seen("mano", 8, F.HA_W, F.HA_H); };
check("la mano: posto, segnale, passo, cuffie", twins([["ferma", hand({})], ["a destra", hand({ now: 0.8 })], ["debole", hand({ q: 0.25 })], ["più avanti", hand({ i: 14.2 })], ["cuffie", hand({ wide: 0.12 })], ["altra notte", hand({ seed: "altra" })]]));
const map = (o: Partial<M.MapView>) => { M.drawMap(g, carta(o), 700); return seen("carta", 30, M.NM_W, M.NM_H); };
check("la carta: fasce, scelta, spillo, ora", twins([["fasce", map({})], ["senza", map({ fixes: [] })], ["altra scelta", map({ pick: "Lima" })], ["trovata", map({ fixes: [], pick: null, found: towns.find((t) => t.city === "Lima")! })], ["mattina", map({ ms: Date.UTC(2026, 11, 26, 6) })]]));
check("tutte le città stanno sulla carta", towns.filter((t) => { const x = M.mapX(t.lon), y = M.mapY(t.lat); return !(x > 1 && y > 1 && x < M.NM_W - 1 && y < M.NM_H - 1); }).map((t) => t.city));
const card = (i: number, o: Partial<K.CardOf> = {}) => { K.drawNet(g, scheda(i, o)); return seen(`scheda ${i}`, 10, K.NC_W, K.NC_H); };
check("sessanta reti, sessanta cartoline", twins(Array.from({ length: 60 }, (_, i) => [`${i}`, card(i)])));
check("formato, sigla e padrone si vedono sulla cartolina", [...twins(FORMAT_IDS.map((format) => [format, card(3, { format })])), ...twins(TOOL_IDS.map((tool) => [tool, card(3, { tool })])), ...twins(OWNER_IDS.map((owner) => [owner, card(3, { owner })]))]);
check("ventiquattro buste, aperte e chiuse", twins([...K.CASE_IDS.map((k): [string, number] => { K.drawCase(g, `${k}|1`); return [k, seen(`busta ${k}`, 10, K.NA_W, K.NA_H)]; }), ["chiusa", (K.drawCase(g, `${K.CASE_IDS[0]}|0`), sum(px))]]));
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
