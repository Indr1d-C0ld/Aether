// Il furgone disegnato: modelli, vernici, insegne, il cortile, l'interno con tutti i pezzi, la strada, la veglia; il furgone della rivista,
// i tre, le copertine. Niente deve mancare, niente essere uguale a qualcos'altro, tutto in 256 colori. Uso: scripts/test-all.sh
import type { Land } from "../shared/travel.ts";
import * as V from "../shared/van.ts";
import { PAT, YARD_H, YARD_W, drawYard, yardSpot } from "../client/src/van-art.ts";
import { CELL, PIECE, PIECE_H, ROOM_H, ROOM_W, drawPiece, drawVanRoom } from "../client/src/van-room.ts";
import { ROAD_H, ROAD_W, drawRoad } from "../client/src/van-road.ts";
import { STK_H, STK_W, drawStakeout } from "../client/src/van-stake.ts";
import { COVER_H, COVER_W, PRESS_H, PRESS_SPOTS, PRESS_W, drawCover, drawPress } from "../client/src/van-press.ts";
import { copertina, cortile, guida, interno, piazzale, veglia } from "./van-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`);
};
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
/** Una tela finta che tiene l'ultimo quadro. */
const canvas = (w: number, h: number) => {
  let px: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4);
  const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } };
  return { g: g as never, px: () => px };
};
const over: string[] = [], flat: string[] = [];
let most = 0;
const seen = (name: string, px: Uint8ClampedArray, least = 40) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(); const out: string[] = []; for (const [k, h] of l) (m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k)); return out; };
const WEATHER = ["sereno", "pioggia", "neve", "temporale"];
const LANDS: Land[] = ["campi", "colline", "alpi", "taiga", "steppa", "deserto", "savana", "giungla", "risaie", "costa", "mare", "isole", "ghiaccio", "fiume"];
{
  const c = canvas(YARD_W, YARD_H);
  const st = (a: string[], t = 900) => { drawYard(c.g, cortile(a), t); return seen(`cortile ${a.join()}`, c.px()); };
  check("otto modelli, otto sagome, di giorno e di notte", twins(V.MODEL_IDS.flatMap((m) => ["11", "23"].map((h) => [`${m} ${h}`, st([m, h])] as [string, number]))));
  check("ogni motivo ha il suo disegno, e si vede", [...V.PATTERN_IDS.filter((k) => !PAT[k]), ...twins(V.PATTERN_IDS.map((k) => [k, st([V.PATTERNS[k].only ?? "espresso", "11", "sereno", "Roma", "niente", k, "rosso", "crema"])]))]);
  check("ogni colore si vede", twins(Object.keys(V.COLORS).map((k) => [k, st(["pagnotta", "11", "sereno", "Roma", "niente", "tinta", k])])));
  check("ogni cerchio si vede", twins(Object.keys(V.WHEELS).map((k) => [k, st(["pagnotta", "11", "sereno", "Roma", "niente", "", "", "", k])])));
  check("ogni insegna si legge", twins(V.SIGN_IDS.map((k) => [k, st(["pagnotta", "11", "sereno", "Roma", k])])));
  check("lo sporco, il tempo, il telo, il viaggio", twins([["0"], ["95"], ["0", "telo"], ["0", "via"], ["0", "parabola"]].map((x) => [x.join(), st(["stambecco", "11", "sereno", "Roma", "niente", "", "", "", "", ...x])])).concat(twins(WEATHER.map((w) => [w, st(["pagnotta", "21", w])]))));
  check("il furgone da toccare sta nel cortile", V.MODEL_IDS.filter((m) => { const r = yardSpot(m); return r.x < 0 || r.x + r.w > YARD_W || r.y < 0; }));
}
{
  const c = canvas(ROOM_W, ROOM_H);
  const st = (a: string[], t = 700) => { drawVanRoom(c.g, interno(a), t); return seen(`interno ${a.join()}`, c.px()); };
  check("otto interni", twins(V.MODEL_IDS.map((m) => [m, st([m])])));
  check("ogni pezzo si vede al suo posto", [...V.MOD_IDS.filter((k) => !PIECE[k]), ...twins(V.MOD_IDS.map((k) => [k, st([V.MODS[k].only ?? "espresso", "20", "sereno", "Roma", k])]))]);
  const p = canvas(CELL * 2, PIECE_H);
  check("e ha la sua figurina", twins(V.MOD_IDS.map((k) => { drawPiece(p.g, k, 0); return [k, seen(`pezzo ${k}`, p.px(), 6)]; })));
}
{
  const c = canvas(ROAD_W, ROAD_H);
  const st = (a: string[], t = 500, lone = false) => { const q = guida(a); if (lone) q.spec.lone = true; drawRoad(c.g, q, t); return seen(`strada ${a.join()}`, c.px()); };
  check("ogni paesaggio è un altro posto", twins(LANDS.map((l) => [l, st([l, "12"])])));
  check("le ore e il tempo si vedono dalla strada", twins([...["6", "12", "19", "23"].map((h) => [h, st(["campi", h])] as [string, number]), ...WEATHER.slice(1).map((w) => [w, st(["campi", "12", w])] as [string, number])]));
  check("da dietro ogni modello è diverso", twins(V.MODEL_IDS.map((m) => [m, st(["costa", "12", "sereno", m, "2"])])));
  check("la strada scorre", twins(["1", "5", "12", "25"].map((s) => [s, st(["campi", "12", "sereno", "pagnotta", s])])));
  check("davanti può esserci il loro furgone", twins(["6", "10", "14", "18", "22"].flatMap((s) => [st(["campi", "12", "sereno", "pagnotta", s]), st(["campi", "12", "sereno", "pagnotta", s], 500, true)]).map((h, i) => [`${i}`, h] as [string, number])).length < 5);
}
{
  const c = canvas(STK_W, STK_H);
  const st = (a: string[], t = 600) => { const hits = drawStakeout(c.g, veglia(a), t); return { h: seen(`veglia ${a.join()}`, c.px()), hits }; };
  check("dal finestrino ogni città è un'altra", twins(["Roma", "Tokyo", "Oslo", "Il Cairo", "Lima", "Mumbai", "New York", "Nairobi"].map((x) => [x, st([x]).h])));
  check("chi bussa, la ronda, il gatto, il furgone di fronte", twins(["niente", "bussa", "ronda", "gatto", "rivista"].map((x) => [x, st(["Roma", "21", "sereno", "", "20", x]).h])));
  check("quello che si può toccare sta dentro il vetro", st(["Roma"]).hits.filter((h) => h.x < 0 || h.y < 0 || h.x + h.w > STK_W || h.y + h.h > STK_H).map((h) => J(h)));
}
{
  const c = canvas(PRESS_W, PRESS_H);
  const st = (a: string[], t = 600) => { drawPress(c.g, piazzale(a), t); return seen(`piazzale ${a.join()}`, c.px()); };
  check("il loro furgone: aperto, chiuso, per strada", twins(["noi", "chiuso", "strada"].map((k) => [k, st(["Roma", "21", "sereno", k])])));
  check("le ore e il tempo del piazzale", twins([...["8", "13", "19", "23"].map((h) => [h, st(["Roma", h])] as [string, number]), ...WEATHER.slice(1).map((w) => [w, st(["Roma", "14", w])] as [string, number])]));
  check("ognuno dei tre si può indicare", twins(["", "l01", "l02", "l03"].map((k) => [k, st(["Roma", "21", "sereno", "noi", k])])).concat(Object.entries(PRESS_SPOTS).filter(([, r]) => r.x < 0 || r.x + r.w > PRESS_W || r.y + r.h > PRESS_H).map(([k]) => k)));
  const v = canvas(COVER_W, COVER_H);
  const COVERS = ["citta", "volto", "antenna", "furgone", "gatto", "serratura", "tempesta", "occhio"];
  check("otto copertine, e mai due numeri uguali", twins(COVERS.flatMap((k) => [["206", "12345678"], ["207", "987654"]].map(([n, s]) => { drawCover(v.g, copertina([k, n!, s!])); return [`${k} ${n}`, seen(`copertina ${k} ${n}`, v.px(), 5)] as [string, number]; }))));
}
function J(x: unknown) { return JSON.stringify(x); }
check(`mai più di 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} prove fallite` : "\ntutto bene");
process.exit(bad ? 1 : 0);
