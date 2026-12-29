// La radio pirata disegnata: gli otto posti con gli attrezzi, le luci, gli ospiti e gli arredi, il banco della diretta, la cartina
// della Guardia, le settanta copertine, i programmi. Niente deve mancare, niente essere uguale a qualcos'altro, tutto in 256 colori.
// Uso: scripts/test-all.sh
import { COVER, LAMP, LIVE_H, LIVE_W, MAP_H, MAP_W, OI, STUDIO_SPOTS, STU_H, STU_W, drawCover, drawLive, drawRing, drawShow, drawStudio } from "../client/src/onair-art.ts";
import { DISCS } from "../server/onair-text.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import { GENRE_IDS, PLACE_IDS, SETUP, SET_KEYS, SHOW_IDS } from "../shared/onair.ts";
import { copertina, diretta, studio } from "./onair-scene.ts";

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
  const c = canvas(STU_W, STU_H);
  const st = (a: string[], t = 900) => { drawStudio(c.g, studio(a), t); return seen(`studio ${a.join()}`, c.px()); };
  check("otto posti, e a ogni ora sono diversi", twins(PLACE_IDS.flatMap((p) => ["3", "12", "19"].map((h) => [`${p} ${h}`, st([p, h, "sereno", "1"])] as [string, number]))));
  check("fuori dalla finestra cambia il tempo", twins(["sereno", "pioggia", "neve", "temporale"].map((w) => [w, st(["tetto", "12", w, "1"])])));
  check("ogni miglioria si vede", twins(["0", "1", "2", "3"].map((k) => [k, st(["soffitta", "21", "sereno", k, "acceso", "parete=uova+insegna=rossa+luce=nuda+compagno=nessuno"])])));
  check("ogni arredo si vede", twins(SET_KEYS.flatMap((s) => Object.keys(SETUP[s].opts).filter((o, i) => i > 0).map((o) => [`${s} ${o}`, st(["soffitta", "21", "sereno", "0", "acceso", `parete=uova+insegna=rossa+luce=nuda+compagno=nessuno+${s}=${o}`])] as [string, number]))));
  check("accesa, spenta, con qualcuno alla porta, con un ospite", twins([["accesa", st(["cantina", "21", "sereno", "1"])], ["spenta", st(["cantina", "21", "sereno", "1", "spento"])], ["bussano", st(["cantina", "21", "sereno", "1", "bussano"])], ["ospite", st(["cantina", "21", "sereno", "1", "acceso", "", "14"])]]));
  check("quando si trasmette qualcosa si muove", twins([0, 450, 900, 1350].map((t) => [`${t}`, st(["soffitta", "21", "sereno", "2"], t)])));
  check("ogni colore di insegna ha la sua luce", Object.keys(SETUP.insegna.opts).filter((k) => !LAMP[k]));
  check("le cose da toccare stanno dentro la stanza", Object.entries(STUDIO_SPOTS).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > STU_W || r.y + r.h > STU_H || r.w < 20 || r.h < 20).map(([k]) => k));
}
{
  const c = canvas(LIVE_W, LIVE_H);
  check("la diretta scorre, e ogni programma ha il suo nastro", twins([...["2", "9", "20", "40"].map((t) => [t, "musica", "jazz"]), ...["quiz", "sport", "fiaba"].map((s) => ["9", s, "jazz"])].map((a) => { const d = diretta(a); drawLive(c.g, d.spec, d.t, d.knob, d.marks, d.fx, LAMP.rossa!); return [a.join(), seen(`diretta ${a.join()}`, c.px(), 20)]; })));
}
{
  const c = canvas(MAP_W, MAP_H);
  check("la cartina: ogni città la sua, e il cerchio si stringe", twins([...TOWNS.slice(0, 12).map((t) => [t.city, 20] as const), ...[45, 65, 85, 100].map((r) => [TOWNS[0]!.city, r] as const)].map(([city, r]) => { drawRing(c.g, city, { x: 5, y: 3 }, r, true, 2, 500); return [`${city} ${r}`, seen(`cartina ${city} ${r}`, c.px(), 20)]; })));
}
{
  const c = canvas(COVER, COVER), s = canvas(OI, OI);
  check(`${DISCS.length} copertine, tutte diverse`, twins(DISCS.map((d, i) => { drawCover(c.g, copertina(i)); return [d.title, seen(`copertina ${d.title}`, c.px(), 4)]; })));
  check("sedici programmi, sedici figure", twins(SHOW_IDS.map((k) => { drawShow(s.g, k); return [k, seen(`programma ${k}`, s.px(), 3)]; })));
  check("dieci musiche hanno dischi", GENRE_IDS.filter((g) => !DISCS.some((d) => d.g === g)));
}
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
