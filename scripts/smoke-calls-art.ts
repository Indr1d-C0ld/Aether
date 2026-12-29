// Il centralino disegnato: la stanza con le ore, il tempo, gli attrezzi e gli arredi; i nove posti dove squilla un telefono, i volti,
// gli umori, le voci; il quadro del turno; le figurine. Niente deve mancare, niente essere uguale a qualcos'altro, tutto in 256 colori.
// Uso: scripts/test-all.sh
import { CALL_H, CALL_W, GLOW, IC, ICONS, ROOM_H, ROOM_SPOTS, ROOM_W, SHIFT_H, SHIFT_W, drawCall, drawCallIcon, drawRoom, drawShift, holeAt, slotAt } from "../client/src/calls-art.ts";
import { AIM_IDS, BEAT_IDS, DESK_IDS, MASK_IDS, SETUP, SET_KEYS, SLOTS, type SceneId } from "../shared/calls.ts";
import { centralino, telefonata, turno } from "./calls-scene.ts";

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
const PLACES: SceneId[] = ["casa", "letto", "ufficio", "bancone", "impianto", "guida", "corsia", "bar", "strada"];

{
  const c = canvas(ROOM_W, ROOM_H);
  const st = (a: string[], t = 900) => { drawRoom(c.g, centralino(a), t); return seen(`stanza ${a.join()}`, c.px()); };
  const base = SET_KEYS.map((s) => `${s}=${Object.keys(SETUP[s].opts)[0]}`).join("+");
  check("la stanza cambia con le ore", twins(["3", "8", "13", "19", "23"].map((h) => [h, st([h, "sereno", "1"])])));
  check("fuori dalla finestra cambia il tempo", twins(["sereno", "pioggia", "neve", "temporale"].map((w) => [w, st(["13", w, "1"])])));
  check("ogni miglioria si vede", twins(["0", "1", "2", "3"].map((k) => [k, st(["21", "sereno", k, "acceso", "2", base])])));
  check("ogni arredo si vede", twins(SET_KEYS.flatMap((s) => Object.keys(SETUP[s].opts).map((o, i) => [`${s} ${o}`, i ? st(["21", "sereno", "0", "acceso", "2", `${base}+${s}=${o}`]) : -SET_KEYS.indexOf(s)] as [string, number]))));
  check("acceso, in chiamata, sotto ascolto, spento, al buio", twins(["acceso", "chiamata", "ascolto", "spento", "buio"].map((k) => [k, st(["21", "sereno", "1", k])])));
  check("le spie accese si contano", twins(["0", "1", "2", "3", "4"].map((k) => [k, st(["21", "sereno", "1", "acceso", k])])));
  check("qualcosa si muove", twins([0, 450, 900, 1350].map((t) => [`${t}`, st(["21", "sereno", "2", "chiamata"], t)])));
  check("ogni luce ha il suo colore", Object.keys(SETUP.luce.opts).filter((k) => !GLOW[k]));
  check("le cose da toccare stanno dentro la stanza", Object.entries(ROOM_SPOTS).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > ROOM_W || r.y + r.h > ROOM_H || r.w < 20 || r.h < 20).map(([k]) => k));
}
{
  const c = canvas(CALL_W, CALL_H);
  const st = (a: string[], t = 700) => { drawCall(c.g, telefonata(a), t); return seen(`telefonata ${a.join()}`, c.px()); };
  check("nove posti, di giorno e di notte", twins(PLACES.flatMap((p) => ["2", "14"].map((h) => [`${p} ${h}`, st([p, h])] as [string, number]))));
  check("ogni volto è di qualcuno", twins(Array.from({ length: 16 }, (_, i) => [`${i}`, st(["casa", "19", "sereno", "pacco", "sereno", "sfogo", String(i * 13)])])));
  check("l'umore si legge", twins(["sereno", "curioso", "teso", "brusco"].map((m) => [m, st(["ufficio", "11", "sereno", "pacco", m])])));
  check("quello che c'è sotto si vede", twins([...BEAT_IDS, "-"].map((k) => [k, st(["bar", "18", "sereno", "pacco", "sereno", k])])));
  check("ogni voce ha la sua figura", twins(MASK_IDS.map((k) => [k, st(["casa", "19", "sereno", k])])));
}
{
  const c = canvas(SHIFT_W, SHIFT_H);
  check("il turno scorre", twins(["3", "13", "21", "40", "52"].map((t) => { const s = turno([t, "5"]); drawShift(c.g, s.spec, s.t, s.marks, s.sel, s.fx, 500); return [t, seen(`turno ${t}`, c.px(), 20)]; })));
  check("spie e prese stanno sul quadro", Array.from({ length: SLOTS }, (_, i) => slotAt(i)).every((p) => p.x > 10 && p.x < SHIFT_W - 10 && p.y > 8) && DESK_IDS.every((_, i) => { const p = holeAt(i); return p.x > 8 && p.x < SHIFT_W - 8 && p.y < SHIFT_H - 8; }));
}
{
  const c = canvas(IC, IC);
  check(`${ICONS.length} figurine, diverse in ogni famiglia`, ["m", "a", "b", "d"].flatMap((f) => twins(ICONS.filter((id) => id.startsWith(`${f}:`)).map((id) => { drawCallIcon(c.g, id); return [id, seen(`figurina ${id}`, c.px(), 2)]; }))));
  check("ogni voce, motivo, umore e destinazione ha la sua", [...MASK_IDS.map((k) => `m:${k}`), ...AIM_IDS.map((k) => `a:${k}`), ...BEAT_IDS.map((k) => `b:${k}`), ...DESK_IDS.map((k) => `d:${k}`)].filter((k) => !ICONS.includes(k)));
}
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
