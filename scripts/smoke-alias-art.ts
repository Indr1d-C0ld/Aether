// «Doppia vita» disegnata: il camerino con le ore, il tempo, lo specchio e l'armadio che si riempie; gli otto posti dove si esce, con
// chi c'è e i momenti forti; le figurine; i novantasei volti. Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { AIC, ALIAS_ICONS, OUT_H, OUT_W, ROOM2_H, ROOM2_W, STANZA_SPOTS, drawAliasIcon, drawOut, drawStanza } from "../client/src/alias-art.ts";
import { VOLTI_LOOKS } from "../client/src/faces-volti.ts";
import { JOB_IDS, OUTFIT_IDS, PLACE_IDS, TRICK_IDS, VOLTO_IDS, faceOf } from "../shared/alias.ts";
import { camera, uscita } from "./alias-scene.ts";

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
  const c = canvas(ROOM2_W, ROOM2_H);
  const st = (a: string[], t = 700) => { drawStanza(c.g, camera(a), t); return seen(`camerino ${a.join()}`, c.px()); };
  const by = (l: string[][]) => twins(l.map((a) => [a.join(), st(a)]));
  check("il camerino cambia con le ore e il tempo", by([["3"], ["8"], ["13"], ["19"], ["13", "pioggia"], ["13", "neve"]]));
  check("l'armadio si riempie", by([["12", "sereno", "1"], ["12", "sereno", "4"], ["12", "sereno", "10"]]));
  check("allo specchio ci sei tu, con ogni trucco", by(TRICK_IDS.map((_, i) => ["12", "sereno", "10", "3", String(i)])));
  check("e con ogni vestito", by(OUTFIT_IDS.map((_, i) => ["12", "sereno", "10", "3", "0", String(i)])));
  check("i fili rossi si vedono sul sughero", by([["12", "sereno", "10", "1", "2", "2", "0"], ["12", "sereno", "10", "1", "2", "2", "2"]]));
  check("qualcosa si muove", new Set([0, 300, 600, 11_000, 11_300, 11_700].map((t) => st(["20"], t))).size >= 3);
  check("le cose da toccare stanno dentro la stanza", Object.entries(STANZA_SPOTS).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > ROOM2_W || r.y + r.h > ROOM2_H || r.w < 20 || r.h < 20).map(([k]) => k));
}
{
  const c = canvas(OUT_W, OUT_H);
  const st = (a: string[], t = 700, over2 = {}) => { const { v, fx } = uscita(a); drawOut(c.g, { ...v, ...over2 }, t, fx); return seen(`${a.join()} ${JSON.stringify(over2)}`, c.px()); };
  check("otto posti, di giorno e di notte", twins(PLACE_IDS.flatMap((k) => ["3", "10", "18"].map((h) => [`${k} ${h}`, st([k, h])] as [string, number]))));
  check("ogni posto con la gente di ogni sera", PLACE_IDS.flatMap((k) => twins([0, 1, 2, 3, 4, 5].map((q) => [`${k} ${q}`, st([k, "15", "sereno", String(q)])] as [string, number]))));
  check("dove c'è una finestra si vede il tempo", twins(["sereno", "pioggia", "neve"].map((w) => [w, st(["bar", "11", w])])));
  check("i momenti forti si vedono", twins(["-", "ok", "no"].map((k) => [k, st(["museo", "15", "sereno", "0", k], 200)])));
  check("cambia chi ti parla", twins([0, 1, 2].map((q) => [`${q}`, st(["sala", "15"], 700, { talk: q })])));
  check("i mestieri si riconoscono da quello che portano", new Set(JOB_IDS.map((j) => st(["bar", "15"], 700, { job: j }))).size >= 6);
}
{
  const c = canvas(AIC, AIC);
  check(`${ALIAS_ICONS.length} figurine, tutte diverse`, twins(ALIAS_ICONS.map((id) => { drawAliasIcon(c.g, id); return [id, seen(`figurina ${id}`, c.px(), 4)] as [string, number]; })));
  const ids = VOLTO_IDS.flatMap((_, i) => TRICK_IDS.map((t) => faceOf(i, t).id)), file = (k: string) => new URL(`../client/public/art/crowd/${k}.png`, import.meta.url);
  check("novantasei volti, e ognuno ha i suoi colori", ids.filter((k) => !existsSync(file(k)) || !Object.hasOwn(VOLTI_LOOKS, k)));
  const h = new Map<string, string>();
  check("nessun volto è uguale a un altro", ids.filter((k) => { const x = createHash("sha1").update(readFileSync(file(k))).digest("hex"); const twin = h.has(x); h.set(x, k); return twin; }));
}
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
