// Il filo rosso disegnato: ogni indizio e ogni segno ha il suo disegno, il pedinamento, le finestre, la torcia e l'ufficio con tutti gli
// arredi. Si guarda che niente manchi, che niente sia uguale a qualcos'altro e che tutto stia in 256 colori. Uso: scripts/test-all.sh
import { CH, CLUE_ART, CW, cut, drawClue, drawGear, has } from "../client/src/agency-icons.ts";
import { OFF_H, OFF_W, OFFICE_SPOTS, drawOffice } from "../client/src/agency-office.ts";
import { ACTS, ACT_NAME, STAKE_H, STAKE_W, WIN_H, WIN_W, drawLens, drawStake, winBox } from "../client/src/agency-stake.ts";
import { COVER_NAME, TAIL_H, TAIL_W, coverOf, drawTail } from "../client/src/agency-tail.ts";
import { TORCH_H, drawTorch } from "../client/src/agency-torch.ts";
import { CHORE_THINGS, DECOYS, HOW_CLUES, PREMISES, TRACE_ART, WHY_CLUES } from "../server/agency-text.ts";
import { traits } from "../server/agency-gen.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";
import { DIMS, FILE_DIMS, GEAR_IDS, SETUP, SET_KEYS } from "../shared/agency.ts";
import { IDLE } from "../shared/agency-play.ts";
import { readFileSync } from "node:fs";
import { atti, buio, finestre, pedina, quando, ufficio } from "./agency-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`);
};
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n += 1; return n; };
/** Una tela finta che tiene l'ultimo quadro. */
const canvas = (w: number, h: number) => {
  let px: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4);
  const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } };
  return { g: g as never, px: () => px };
};
const over: string[] = [];
const flat: string[] = [];
let most = 0;
const seen = (name: string, px: Uint8ClampedArray, least = 40) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); return sum(px); };

// ---------------------------------------------------------------- gli indizi e gli attrezzi
{
  const need = new Set<string>(["alibi", "verifica", "movente", "prova", "foglio", ...Object.values(TRACE_ART), ...HOW_CLUES.map((x) => x.art), ...WHY_CLUES.map((x) => x.art), ...DECOYS.map((x) => x[0]), ...CHORE_THINGS.map((x) => x[0])]);
  for (const r of RESIDENTS) for (const d of FILE_DIMS) { const v = traits(r)[d]; if (v !== "?") need.add(`${d}:${v}`); }
  for (const g of GEAR_IDS) need.add(`gear:${g}`);
  check(`${need.size} disegni che servono, e ci sono tutti`, [...need].filter((x) => !has(x)));
  const c = canvas(CW + 2, CH + 2);
  const by = new Map<number, string>();
  const same: string[] = [], out: string[] = [];
  for (const id of Object.keys(CLUE_ART)) {
    drawClue(c.g, id);
    const h = seen(`indizio ${id}`, c.px(), 2);
    if (by.has(h)) same.push(`${id} = ${by.get(h)}`);
    by.set(h, id);
    // il bordo scuro intorno serve a staccarlo dal sughero: se il disegno arriva al limite, viene tagliato
    if (cut(id).length !== (CW + 2) * (CH + 2)) out.push(id);
  }
  check(`${by.size} indizi, tutti diversi`, same);
  check("ognuno sta nel suo foglietto", out);
  check("ogni attrezzo ha la sua figura", new Set(GEAR_IDS.map((g) => { drawGear(c.g, g); return sum(c.px()); })).size === GEAR_IDS.length);
}
// ---------------------------------------------------------------- per strada
{
  const c = canvas(TAIL_W, TAIL_H);
  const tail = (a: string[], more: object = {}, t = 900) => { drawTail(c.g, { ...pedina(a), frac: 0.4, ...more }, t); return seen(`strada ${a}`, c.px()); };
  const sky = ["sereno", "pioggia", "neve", "nebbia", "temporale"].flatMap((w) => ["9", "18", "23"].map((h) => tail(["Roma", h, w])));
  check("la stessa strada cambia con l'ora e con il tempo", new Set(sky).size === sky.length);
  check("ogni città ha le sue strade", new Set(["Roma", "Stoccolma", "Lima", "Nairobi", "Madrid", "Tokyo"].map((x) => tail([x, "18", "sereno"]))).size === 6);
  check("mentre si cammina la strada scorre", new Set(["20", "120", "260", "420"].map((at) => tail(["Roma", "18", "sereno", at]))).size === 4);
  const v = pedina(["Roma", "12", "sereno", String(quando(7, "fa"))]);
  const w = pedina(["Roma", "12", "sereno", String(quando(7, "volta"))]);
  drawTail(c.g, { ...v, frac: 0 }, 0);
  const a = c.px().slice();
  drawTail(c.g, { ...w, frac: 0 }, 0);
  check("chi si volta si riconosce", diff(a, c.px()) > 200);
  drawTail(c.g, { ...v, frac: 0, st: { ...v.st, hid: true } }, 0);
  check("chi si nasconde si vede nascosto", diff(a, c.px()) > 60);
  drawTail(c.g, { ...v, frac: 0, trench: !v.trench }, 0);
  check("l'impermeabile si vede addosso", diff(a, c.px()) > 60);
  const kinds = new Set(Array.from({ length: 40 }, (_, s) => Array.from({ length: 5 }, (_, i) => coverOf(s, i))).flat());
  check(`${kinds.size} ripari diversi lungo la strada, tutti con un nome`, kinds.size === Object.keys(COVER_NAME).length);
}
// ---------------------------------------------------------------- le finestre
{
  const c = canvas(STAKE_W, STAKE_H), l = canvas(WIN_W, WIN_H);
  const src = readFileSync(new URL("../server/agency.ts", import.meta.url), "utf8");
  const hot = [...new Set([...src.slice(src.indexOf("const HOT:"), src.indexOf("const COLD_HOT")).matchAll(/"([a-z]+)"/g), ...src.match(/const COLD_HOT = .*/)![0].matchAll(/"([a-z]+)"/g)].map((m) => m[1]!))];
  check(`${hot.length} cose che contano e ${IDLE.length} che non contano: ognuna ha la sua scena e il suo nome`, [...hot, ...IDLE].filter((k) => !ACTS[k] || !ACT_NAME[k]));
  const same: string[] = [], still: string[] = [];
  const by = new Map<number, string>();
  const keys = Object.keys(ACTS);
  for (let i = 0; i < keys.length; i += 12) {
    const q = atti(i);
    for (let w = 0; w < 12 && i + w < keys.length; w += 1) {
      // ogni atto nella stessa finestra, con la stessa persona: così si vede solo quello che fa
      const v = { ...q.v, seed: 5, face: atti(0).v.face, events: [{ a: 0, b: 999, w: 5, k: keys[i + w]!, i: -1 }] };
      drawLens(l.g, v, 5, 10, 400, -1e9);
      const h = seen(`atto ${keys[i + w]}`, l.px(), 10);
      if (by.has(h)) same.push(`${keys[i + w]} = ${by.get(h)}`);
      by.set(h, keys[i + w]!);
      const a = l.px().slice();
      if (![900, 1700, 2600, 4100].some((t) => { drawLens(l.g, v, 5, 10 + t / 1000, t, -1e9); return diff(a, l.px()) > 0; })) still.push(keys[i + w]!);
    }
  }
  check(`${by.size} gesti dietro ai vetri, tutti diversi`, same);
  check("nessuno sta immobile come una fotografia", still);
  const st = ["sereno", "pioggia", "neve", "nebbia"].flatMap((w) => ["Roma", "Lima", "Stoccolma"].map((x) => { const q = finestre([x, w, "5", "5"]); drawStake(c.g, q.v, { sec: 24, pick: 5, snap: -1e9 }, 800); return seen(`finestre ${x} ${w}`, c.px()); }));
  check("il palazzo di fronte cambia con la città e con il tempo", new Set(st).size === st.length);
  const box = Array.from({ length: 12 }, (_, w) => winBox(w));
  check("dodici finestre dentro la scena, e nessuna copre un'altra", box.every((b, i) => b.x >= 0 && b.x + b.w <= STAKE_W && b.y >= 0 && b.y + b.h <= STAKE_H && box.every((o, j) => i === j || b.x + b.w <= o.x || o.x + o.w <= b.x || b.y + b.h <= o.y || o.y + o.h <= b.y)));
}
// ---------------------------------------------------------------- la torcia
{
  const c = canvas(480, TORCH_H);
  const torch = (a: string[]) => { const z = buio(a); drawTorch(c.g, z.v, z.q, 300); return seen(`torcia ${a}`, c.px(), 16); };
  const rooms = [...new Map(Object.values(PREMISES).flat().map((p) => [`${p.room.k},${p.room.id}`, p.room])).values()];
  check(`${rooms.length} stanze al buio, tutte diverse`, new Set(rooms.map((r) => torch([r.k, r.id]))).size === rooms.length);
  check("la luce segue la mano", new Set([["60", "60"], ["240", "100"], ["420", "120"]].map(([x, y]) => torch(["bottega", "libri", x!, y!]))).size === 3);
  const z = buio(["bottega", "libri", "124", "110"]);
  drawTorch(c.g, z.v, z.q, 300);
  const a = c.px().slice();
  const lit = (px: Uint8ClampedArray, x: number, y: number) => { let s = 0; for (let j = -6; j <= 6; j += 1) for (let i = -6; i <= 6; i += 1) { const o = ((y + j) * 480 + x + i) * 4; s += px[o]! + px[o + 1]! + px[o + 2]!; } return s; };
  check("dove non c'è luce non si vede niente", lit(a, 124, 100) > lit(a, 420, 100) * 2.5);
  drawTorch(c.g, { ...z.v, spots: [] }, z.q, 300);
  check("nel cerchio di luce le cose si vedono", diff(a, c.px()) > 40);
  drawTorch(c.g, z.v, { ...z.q, k: 0.04 }, 300);
  check("quando la pila finisce la luce cala", diff(a, c.px()) > 200);
}
// ---------------------------------------------------------------- l'ufficio
{
  const c = canvas(OFF_W, OFF_H);
  const off = (a: string[], t = 0) => { drawOffice(c.g, ufficio(a), t); return seen(`ufficio ${a}`, c.px(), 60); };
  const looks = SET_KEYS.flatMap((k) => Object.keys(SETUP[k].opts).map((o) => [k, o] as const));
  const by = new Map<string, Set<number>>();
  for (const [k, o] of looks) (by.get(k) ?? by.set(k, new Set()).get(k)!).add(off(["21", "pioggia", "pieno", "2", `${k}=${o}`]));
  check(`${looks.length} arredi, e ognuno si vede nell'ufficio`, SET_KEYS.filter((k) => by.get(k)!.size !== Object.keys(SETUP[k].opts).length));
  const base = ufficio(["21", "pioggia", "nudo", "0"]);
  drawOffice(c.g, base, 0);
  const bare = c.px().slice();
  check("ogni attrezzo comprato compare al suo posto", GEAR_IDS.filter((g) => { drawOffice(c.g, { ...base, gear: [g] }, 0); return diff(bare, c.px()) < 8; }));
  check("di giorno, di notte, con la pioggia e con la neve cambia", new Set([off(["10", "sereno"]), off(["23", "sereno"]), off(["10", "pioggia"]), off(["10", "neve"])]).size === 4);
  check("con i casi aperti il sughero si riempie", new Set(["0", "1", "2"].map((n) => off(["21", "pioggia", "pieno", n]))).size === 3);
  check("chi aspetta alla porta si vede, e quando non c'è nessuno la sedia è vuota", off(["21", "pioggia", "vuoto"]) !== off(["21", "pioggia", "nudo"]));
  check("è vivo: fra un momento e l'altro qualcosa si muove", new Set([0, 700, 1900, 4100].map((t) => off(["21"], t))).size > 1);
  const box = Object.values(OFFICE_SPOTS);
  check("quello che si tocca sta dentro la scena, ed è abbastanza grande", box.every((s) => s.x >= 0 && s.x + s.w <= OFF_W && s.y >= 0 && s.y + s.h <= OFF_H && s.w >= 24 && s.h >= 24));
  check("ogni segno ha un nome", FILE_DIMS.filter((d) => !DIMS[d].label));
}
check(`tutto sta in 256 colori (il quadro più ricco ne ha ${most})`, over);
check("nessun disegno vuoto", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
