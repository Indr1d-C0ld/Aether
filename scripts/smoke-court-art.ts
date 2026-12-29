// Il tribunale disegnato: quattro aule, le ore, il tempo, chi giudica, chi testimonia, la giuria che cambia umore, i momenti forti; il
// corridoio; le figurine di atti, toni, mosse e abiti; i volti di toghe e giudici. Tutto diverso, tutto in 256 colori.
// Uso: scripts/test-all.sh
import { existsSync } from "node:fs";
import { AULA_H, AULA_SPOTS, AULA_W, COURT_ICONS, HALL_H, HALL_SPOTS, HALL_W, IC, drawAula, drawCourtIcon, drawHall } from "../client/src/court-art.ts";
import { COURT_LOOKS } from "../client/src/faces-court.ts";
import { JUDGE_IDS, LAWYER_IDS, SUIT_IDS } from "../shared/court.ts";
import { corridoio, udienza } from "./court-scene.ts";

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

{
  const c = canvas(AULA_W, AULA_H);
  const st = (a: string[], t = 700, over2 = {}) => { const { v, fx } = udienza(a); drawAula(c.g, { ...v, ...over2 }, t, fx); return seen(`aula ${a.join()} ${JSON.stringify(over2)}`, c.px()); };
  check("quattro aule, di giorno e di notte", twins(["0", "1", "2", "3"].flatMap((k) => ["3", "10", "18"].map((h) => [`${k} ${h}`, st([k, h])] as [string, number]))));
  check("dalle finestre si vede il tempo", twins(["sereno", "pioggia", "neve"].map((w) => [w, st(["1", "11", w])])));
  check("la giuria cambia faccia", twins(["-2", "-1", "0", "1", "2"].map((m) => [m, st(["0", "10", "sereno", m])])));
  check("ogni giudice è un altro", twins(JUDGE_IDS.map((k) => [k, st(["2"], 700, { judge: k })])));
  check("ogni toga è un'altra", twins(LAWYER_IDS.map((k) => [k, st(["2"], 700, { lawyer: k })])));
  check("ogni abito si vede", twins(SUIT_IDS.map((k) => [k, st(["2"], 700, { suit: k })])));
  check("i momenti forti si vedono", twins(["-", "rotto", "sbagliato", "tono", "vinta", "persa"].map((k) => [k, st(["0", "10", "sereno", "misto", k], 420)])));
  check("qualcosa si muove", twins([0, 500, 1000, 1500].map((t) => [`${t}`, st(["0"], t)])));
  check("le cose da toccare stanno dentro l'aula", Object.entries(AULA_SPOTS).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > AULA_W || r.y + r.h > AULA_H || r.w < 20 || r.h < 20).map(([k]) => k));
}
{
  const c = canvas(HALL_W, HALL_H);
  const st = (a: string[], t = 700) => { drawHall(c.g, corridoio(a), t); return seen(`corridoio ${a.join()}`, c.px()); };
  check("il corridoio cambia con le ore e il tempo", twins([["3"], ["8"], ["13"], ["19"], ["13", "pioggia"], ["13", "neve"]].map((a) => [a.join(), st(a)])));
  check("la tua causa, l'aula occupata, la giuria: ognuna ha la sua luce", twins([["10", "sereno", "0", "0"], ["10", "sereno", "1", "0"], ["10", "sereno", "2", "0"], ["10", "sereno", "0", "1"]].map((a) => [a.join(), st(a)])));
  check("le cose da toccare stanno dentro il corridoio", Object.entries(HALL_SPOTS).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > HALL_W || r.y + r.h > HALL_H || r.w < 20 || r.h < 20).map(([k]) => k));
}
{
  const c = canvas(IC, IC);
  check(`${COURT_ICONS.length} figurine, tutte diverse`, twins(COURT_ICONS.map((id) => { drawCourtIcon(c.g, id); return [id, seen(`figurina ${id}`, c.px(), 4)] as [string, number]; })));
  check("diciassette volti con la toga", [...LAWYER_IDS, ...JUDGE_IDS].filter((k) => !existsSync(new URL(`../client/public/art/crowd/${k}.png`, import.meta.url)) || !Object.hasOwn(COURT_LOOKS, k)));
}
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
