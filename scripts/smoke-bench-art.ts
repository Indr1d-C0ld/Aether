// Il banco disegnato: i 24 apparecchi con ogni vernice, spia, adesivo ed edizione, tutti i pezzi con tutti i loro guasti, le 24
// schede, il laboratorio, la piazza, la gente in fila e ogni oggetto che si compra. Tutto sta in 256 colori. Uso: scripts/test-all.sh
import { readFileSync, readdirSync } from "node:fs";
import { BH, BW, liveBoard, paintBoard } from "../client/src/bench-board.ts";
import { DH, DW, drawGadget, type Look } from "../client/src/bench-devices.ts";
import { drawPart } from "../client/src/bench-parts.ts";
import { HUB_H, HUB_W, ICON_H, ICON_W, PIAZZA_H, QUEUE_H, drawHub, drawItem, drawPiazza, drawQueue, hubSpots, queueSpots, stallSpots } from "../client/src/bench-room.ts";
import { Pix } from "../client/src/pix.ts";
import { GEAR_IDS, GEM_IDS, LED_IDS, MODELS, PARTS, PART_IDS, SETUP, SET_KEYS, SHELL_IDS, STICKER_IDS, TOOL_IDS, type Fault } from "../shared/bench.ts";
import { acceso, banco, fila, piazza, unita } from "./bench-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 4).join(" | ")}`}`);
};
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n += 1; return n; };
/** I colori di una scena in punti da guardare: la parte ferma, quella viva o la materia senza luce. */
const rgba = (c: Uint32Array) => { const o = new Uint8ClampedArray(c.length * 4); for (let i = 0; i < c.length; i += 1) (o[i * 4] = c[i]! >> 16), (o[i * 4 + 1] = (c[i]! >> 8) & 255), (o[i * 4 + 2] = c[i]! & 255), (o[i * 4 + 3] = 255); return o; };
/** Una tela finta che tiene l'ultimo quadro. */
const canvas = (w: number, h: number) => {
  let px: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4);
  const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } };
  return { g: g as never, px: () => px };
};
const over: string[] = [];
const flat: string[] = [];
let most = 0;
const seen = (name: string, px: Uint8ClampedArray, least = 8) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); return sum(px); };

// ---------------------------------------------------------------- gli apparecchi
{
  const c = canvas(DW, DH);
  const dev = (id: string, look: Look = {}) => { drawGadget(c.g, id, look); return c.px().slice(); };
  const base = MODELS.map((m) => seen(m.id, dev(m.id), 16));
  check("ventiquattro apparecchi, ventiquattro sagome", new Set(base).size === 24);
  const same: string[] = [];
  for (const m of MODELS) {
    const p0 = dev(m.id);
    const shells = new Set(SHELL_IDS.map((shell) => seen(`${m.id} ${shell}`, dev(m.id, { shell }))));
    if (shells.size !== SHELL_IDS.length) same.push(`${m.id}: ${shells.size} vernici`);
    if (new Set(STICKER_IDS.map((sticker) => seen(`${m.id} ${sticker}`, dev(m.id, { sticker })))).size !== STICKER_IDS.length) same.push(`${m.id}: adesivi`);
    if (new Set(GEM_IDS.map((gem) => seen(`${m.id} ${gem}`, dev(m.id, { gem })))).size !== GEM_IDS.length || GEM_IDS.some((gem) => diff(p0, dev(m.id, { gem })) < 6)) same.push(`${m.id}: edizioni rare`);
    if (!diff(p0, dev(m.id, { on: true, t: 900 }))) same.push(`${m.id}: acceso è come spento`);
  }
  check(`${SHELL_IDS.length} vernici, ${STICKER_IDS.length} adesivi, tre edizioni rare e acceso: si vede tutto su ognuno`, same);
  check("le spie hanno colori diversi", new Set(LED_IDS.map((led) => sum(dev("rondine", { on: true, led })))).size > 1);
}
// ---------------------------------------------------------------- i pezzi
{
  const same: string[] = [];
  let n = 0, eras = 0;
  const draw = (k: (typeof PART_IDS)[number], f: Fault | null, old: 0 | 1 | 2, fresh = false) => { const s = new Pix(96, 96); drawPart(s, k, 48, 48, { seed: 11, old, f, fresh }); return rgba(s.a); };
  for (const k of PART_IDS) {
    const good = draw(k, null, 1);
    if (count(good) < 5) flat.push(k);
    for (const f of Object.keys(PARTS[k].f) as Fault[]) {
      n += 1;
      const d = diff(good, draw(k, f, 1));
      if (d < 4) same.push(`${k} ${f}: ${d} punti`);
    }
    if (new Set(([0, 1, 2] as const).map((o) => sum(draw(k, null, o)))).size > 1) eras += 1;
  }
  check(`${PART_IDS.length} tipi di pezzo, ${n} guasti che si riconoscono a occhio`, same);
  check(`${eras} pezzi cambiano faccia da un decennio all'altro`, eras >= 6);
}
// ---------------------------------------------------------------- le schede
{
  const all = new Set<number>();
  const still: string[] = [];
  const out: string[] = [];
  for (const m of MODELS) {
    const s = new Pix(BW, BH);
    paintBoard(s, unita(m.id), { tappeto: "verde", lume: "braccio" });
    const clean = rgba(s.base);
    all.add(seen(`scheda ${m.id}`, clean, 40));
    const w = m.nodes.find((n) => n.id === m.weak[0]) ?? m.nodes[0]!;
    const f = (Object.keys(PARTS[w.kind].f) as Fault[])[0]!;
    const q = new Pix(BW, BH);
    paintBoard(q, unita(m.id, { [w.id]: f }), { tappeto: "verde", lume: "braccio" });
    if (diff(clean, rgba(q.base)) < 4) still.push(`${m.id}: guasto invisibile`);
    liveBoard(s, m, { sel: null, tool: null, at: null, on: acceso(unita(m.id), {}), hot: null, led: "ambra", heat: null }, 1200);
    const live = rgba(s.out);
    seen(`scheda accesa ${m.id}`, live, 40);
    if (diff(live, clean) < 20) still.push(`${m.id}: accesa è ferma`);
    for (const n of m.nodes) if (n.x < 30 || n.x > BW - 30 || n.y < 24 || n.y > BH - 14) out.push(`${m.id}/${n.id}`);
    for (const a of m.nodes) for (const b of m.nodes) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 34) out.push(`${m.id}: ${a.id} sopra ${b.id}`);
  }
  check("ventiquattro schede diverse", all.size === 24);
  check("un guasto si vede sulla scheda, e la corrente si muove", still);
  check("ogni pezzo sta dentro la scheda, e nessuno copre un altro", out);
  const mats = Object.keys(SETUP.tappeto.opts).map((tappeto) => { const s = new Pix(BW, BH); paintBoard(s, unita("bip"), { tappeto }); return seen(`tappeto ${tappeto}`, rgba(s.base), 40); });
  check("ogni tappetino cambia il banco", new Set(mats).size === mats.length);
}
// ---------------------------------------------------------------- il laboratorio, la piazza, la fila
{
  const c = canvas(HUB_W, HUB_H);
  const hub = (a: string[], t = 0) => { drawHub(c.g, banco(a), t); return seen(`banco ${a}`, c.px(), 60); };
  const looks = SET_KEYS.flatMap((k) => Object.keys(SETUP[k].opts).map((o) => [k, o] as const));
  const by = new Map<string, Set<number>>();
  for (const [k, o] of looks) (by.get(k) ?? by.set(k, new Set()).get(k)!).add(hub(["20", "pieno", `${k}=${o}`]));
  check(`${looks.length} arredi, e ognuno si vede sul banco`, SET_KEYS.filter((k) => by.get(k)!.size !== Object.keys(SETUP[k].opts).length));
  check("di giorno, di sera e senza niente il laboratorio cambia", new Set([hub(["9"]), hub(["20"]), hub(["2"]), hub(["20", "nudo"])]).size === 4);
  check("è vivo: fra un momento e l'altro qualcosa si muove", new Set([0, 700, 1900, 4100].map((t) => hub(["20"], t))).size > 1);
}
{
  const c = canvas(480, PIAZZA_H);
  const pz = ["sereno", "pioggia", "neve", "nebbia"].flatMap((w) => ["9", "18", "23"].map((h) => { const v = piazza(["Roma", h, w]); drawPiazza(c.g, v as never, v.rows[1]!.id, 500); return seen(`piazza ${h} ${w}`, c.px(), 60); }));
  check("la piazza cambia con l'ora e con il tempo", new Set(pz).size === pz.length);
  const v = piazza(["Lima", "12", "sereno"]);
  drawPiazza(c.g, v as never, null, 0);
  const a = c.px().slice();
  drawPiazza(c.g, { ...v, rows: v.rows.map((r) => ({ ...r, sold: true })) } as never, null, 0);
  check("quello che è venduto sparisce dalle bancarelle", diff(a, c.px()) > 300);
  const inside = (l: { x: number; y: number; w: number; h: number }[], h: number) => l.every((s) => s.x >= 0 && s.x + s.w <= 480 && s.y >= 0 && s.y + s.h <= h && s.w >= 24 && s.h >= 24);
  const ids = (n: number) => Array.from({ length: n }, (_, i) => String(i));
  check("quello che si tocca sta tutto dentro la scena, ed è abbastanza grande", [1, 2, 3, 4, 5].every((n) => inside(hubSpots(ids(n)), HUB_H) && inside(queueSpots(ids(n)), QUEUE_H)) && [3, 8].every((n) => inside(stallSpots(ids(n)), PIAZZA_H)));
}
{
  const c = canvas(480, QUEUE_H);
  const q = [["9"], ["21"], ["14", "pioggia"], ["14", "sereno", "0"], ["14", "sereno", "2"]].map((a) => { const v = fila(a); drawQueue(c.g, v as never, v.rows[0]?.id ?? null, 300); return seen(`fila ${a}`, c.px(), 40); });
  check("in fila c'è chi c'è: vuota, in due, in cinque, di notte e con la pioggia", new Set(q).size === q.length);
}
// ---------------------------------------------------------------- tutto quello che si compra
{
  const c = canvas(ICON_W, ICON_H);
  const keys = [...[...TOOL_IDS, ...GEAR_IDS].map((x) => `tool:${x}`), ...SET_KEYS.flatMap((k) => Object.keys(SETUP[k].opts).map((o) => `${k}:${o}`)), ...PART_IDS.map((x) => `part:${x}`)];
  const s = new Map(keys.map((k) => { drawItem(c.g, k); return [k, seen(k, c.px(), k.endsWith(":nessuno") ? 1 : 8)] as const; }));
  check(`${keys.length} oggetti, ognuno con il suo disegno`, new Set(s.values()).size === keys.length);
}
check(`ogni scena sta in 256 colori (al massimo ${most})`, over);
check("nessuna scena vuota", flat);
// ---------------------------------------------------------------- il codice delle schermate
{
  // scrollIntoView e simili oggi restituiscono una promessa: un effetto che la restituisce rompe la schermata quando si chiude
  const dir = new URL("../client/src/views/", import.meta.url);
  const l = readdirSync(dir).filter((f) => f.endsWith(".tsx")).flatMap((f) => readFileSync(new URL(f, dir), "utf8").split("\n").map((r, i) => [f, i + 1, r] as const)).filter(([, , r]) => /use(?:Layout)?Effect\(\(\) => (?!void |\()[^{(]*\.(?:scroll\w*|focus|play|animate)\(/.test(r)).map(([f, i]) => `${f}:${i}`);
  check("nessun effetto restituisce lo scorrimento della pagina", l);
}
console.log(bad ? `\n${bad} prove fallite` : "\nIl banco è disegnato per intero");
process.exit(bad ? 1 : 0);
