// La grafica: ogni traguardo e ogni impresa hanno la loro icona nei fogli, l'avviso la porta con sé, le figurine per strada
// sono diverse una dall'altra, le strade si disegnano in ogni città, a ogni ora e con ogni tempo, e così le botteghe, i cabinati e i palazzi.
// Uso: scripts/test-all.sh
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import WebSocket from "ws";
import { ACH_AT, ACH_ROWS, FEAT_AT } from "../client/src/ach-data.ts";
import { lookOf } from "../client/src/faces.ts";
import { paint, type Dress, type Pose } from "../client/src/figure.ts";
import { drawCab, fxStep, newFx } from "../client/src/arcade-art.ts";
import { SHOP_H, drawShop } from "../client/src/shop-art.ts";
import { BLOCK_H, drawBlock } from "../client/src/block-art.ts";
import { DEFAULTS, FLATS, PIECES, WORK_IDS, WORKS } from "../shared/block.ts";
import { palazzo } from "./block-scene.ts";
import { drawStreet, streetWidth } from "../client/src/street-art.ts";
import { CABS, CAB_H, CAB_W, start, step } from "../shared/arcade.ts";
import { bot } from "../shared/arcade-bots.ts";
import { SHOPS, SHOP_KINDS, cabsOf, isOpen, shopsOf } from "../shared/shops.ts";
import { hash } from "../client/src/pix.ts";
import { ONE } from "../shared/achievements-one.ts";
import { TRACKS, achDesc, achId } from "../shared/achievements.ts";
import { WEATHER, type StreetView } from "../shared/crowd.ts";
import { FEATS } from "../shared/depth.ts";
import type { ServerMsg } from "../shared/types.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7077";
let bad = 0;
const check = (name: string, ok: boolean, more = "") => {
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !more ? "" : ` · ${more}`}`);
};

// ---------------------------------------------------------------- le icone
/** Un PNG a tavolozza o a colori pieni, quanto basta a guardarci dentro. */
function png(file: URL) {
  const b = readFileSync(file);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25]!, depth = b[24]!;
  const parts: Buffer[] = [];
  for (let o = 8; o < b.length; ) { const n = b.readUInt32BE(o); if (b.toString("latin1", o + 4, o + 8) === "IDAT") parts.push(b.subarray(o + 8, o + 8 + n)); o += n + 12; }
  const bpp = depth === 8 ? { 2: 3, 3: 1, 6: 4 }[type]! : 0;
  const raw = inflateSync(Buffer.concat(parts));
  const line = w * bpp;
  const d = Buffer.alloc(line * h);
  for (let y = 0; y < h; y += 1) {
    const f = raw[y * (line + 1)]!;
    for (let x = 0; x < line; x += 1) {
      const a = x >= bpp ? d[y * line + x - bpp]! : 0, u = y ? d[(y - 1) * line + x]! : 0, c = x >= bpp && y ? d[(y - 1) * line + x - bpp]! : 0;
      const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
      d[y * line + x] = raw[y * (line + 1) + 1 + x]! + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]!;
    }
  }
  return { w, h, bpp, d, cell: (cx: number, cy: number) => { const o: Buffer[] = []; for (let y = 0; y < 48; y += 1) o.push(d.subarray((cy * 48 + y) * line + cx * 48 * bpp, (cy * 48 + y) * line + (cx + 1) * 48 * bpp)); return Buffer.concat(o); } };
}
const dir = new URL("../client/public/art/ach/", import.meta.url);
const sheets = new Map(Object.entries(ACH_ROWS).map(([k, rows]) => [k, { rows, file: new URL(`${k}.png`, dir) }] as const));
check("i fogli delle icone ci sono tutti", [...sheets.values()].every((s) => existsSync(s.file)));
const pics = new Map([...sheets].map(([k, s]) => [k, png(s.file)] as const));
check("quattro colonne da 48 punti e le righe dichiarate", [...pics].every(([k, p]) => p.w === 192 && p.h === ACH_ROWS[k]! * 48));
const noTrack = TRACKS.filter((t) => !ACH_AT[t.key] || ACH_AT[t.key]![0] !== t.cat).map((t) => t.key);
check(`ogni serie ha la sua riga (${TRACKS.length})`, !noTrack.length, noTrack.join());
check("nessuna riga orfana", Object.keys(ACH_AT).length === TRACKS.length);
const noFeat = FEATS.filter((f) => FEAT_AT[f.id] === undefined).map((f) => f.id);
const uno = TRACKS.filter((t) => t.goals.includes(1)).map((t) => t.key);
const inglese = JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")).exact as Record<string, string>;
const storti = [...uno.filter((k) => !ONE[k] || !inglese[ONE[k]!]), ...Object.keys(ONE).filter((k) => !uno.includes(k)), ...TRACKS.filter((t) => t.goals.some((_, i) => /\{n\}|\b1 /.test(achDesc(t, i)))).map((t) => t.key)];
check(`obiettivi da 1 al singolare, in due lingue (${uno.length})`, !storti.length, storti.slice(0, 5).join());
check(`ogni impresa ha la sua icona (${FEATS.length})`, !noFeat.length && Object.keys(FEAT_AT).length === FEATS.length, noFeat.join());
{
  const seen = new Map<string, string>();
  const twins: string[] = [], empty: string[] = [];
  const look = (id: string, c: Buffer) => { const k = c.toString("latin1"); if (seen.has(k)) twins.push(`${id}=${seen.get(k)}`); seen.set(k, id); if (new Set(c).size < 6) empty.push(id); };
  for (const t of TRACKS) for (let i = 0; i < 4; i += 1) look(achId(t.key, i), pics.get(ACH_AT[t.key]![0])!.cell(i, ACH_AT[t.key]![1]));
  for (const f of FEATS) look(f.id, pics.get("imprese")!.cell(FEAT_AT[f.id]! % 4, Math.floor(FEAT_AT[f.id]! / 4)));
  check(`${seen.size} icone, tutte diverse`, !twins.length && seen.size === TRACKS.length * 4 + FEATS.length, twins.slice(0, 5).join());
  check("nessuna icona vuota", !empty.length, empty.slice(0, 5).join());
}

// ---------------------------------------------------------------- le figurine
{
  const dress = (id: string, girl: boolean): Dress => { const l = lookOf({ id, sex: girl ? "f" : "m" }); return { ...l, skin: l.skin as Dress["skin"], hair: l.hair as Dress["hair"], cloth: l.cloth as Dress["cloth"], girl }; };
  const seen = new Set(RESIDENTS.map((r) => Buffer.from(paint(dress(r.id, r.sex === "f"), "stand", 0, {}).buffer).toString("latin1")));
  check(`${seen.size} figurine diverse su ${RESIDENTS.length}`, seen.size === RESIDENTS.length);
  const poses: Pose[] = ["walk", "stand", "phone", "read", "cup", "sit", "type", "run", "camera", "chair", "talk", "carry", "guitar", "push", "ride", "sweep", "brush"];
  check("ogni posa si disegna, e nessuna esce dal foglietto", poses.every((p) => [0, 1, 2, 3, 4, 5, 6, 7].every((f) => { const a = paint(dress("c004", true), p, f, {}); let n = 0; for (const c of a) if (c !== 0xff000000) n += 1; return n > 180 && n < 700; })));
}

// ---------------------------------------------------------------- le strade
{
  const g = { createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} } as unknown as Parameters<typeof drawStreet>[0];
  const cities = [...new Set(RESIDENTS.map((r) => r.city))];
  const skies = ["sereno", "nuvole", "pioggia", "temporale", "neve", "nebbia", "vento", "afa"];
  const errs: string[] = [];
  const doors: string[] = [];
  let n = 0;
  cities.forEach((city, i) => {
    const hour = (hash(city) % 48) / 2;
    const weather = skies[i % skies.length]!;
    const v = { city, clock: "", hour, weather, asleep: 1, working: 1, home: 1, all: 4, signs: [], people: [], shops: shopsOf(city).map((kind) => ({ kind, open: isOpen(kind, hour) })) } as unknown as StreetView;
    try { const w = streetWidth(v, 0); for (const t of [1000, 33000]) drawStreet(g, 240, v, t, null), (n += 1); const h = drawStreet(g, w, v, 19000, null); n += 1; if (shopsOf(city).some((k) => !h.some((q) => q.id === `shop:${k}` && q.x + q.w > 0 && q.x < w))) doors.push(city); } catch (e) { errs.push(`${city} ${hour} ${weather}: ${String(e)}`); }
  });
  check(`${cities.length} città disegnate, ${n} immagini`, !errs.length, errs.slice(0, 3).join(" | "));
  check("in ogni strada le otto botteghe hanno una porta che si può toccare", !doors.length, doors.slice(0, 5).join());
}

// ---------------------------------------------------------------- le botteghe e i cabinati
{
  let last: Uint8ClampedArray | null = null;
  const g = { createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: (im: { data: Uint8ClampedArray }) => void (last = im.data) } as unknown as Parameters<typeof drawShop>[0];
  const colors = () => { const s = new Set<number>(); for (let i = 0; i < last!.length; i += 4) s.add((last![i]! << 16) | (last![i + 1]! << 8) | last![i + 2]!); return s.size; };
  const errs: string[] = [], many: string[] = [], hits: string[] = [];
  const folk = RESIDENTS.slice(0, 5).map((r) => ({ id: r.id, name: r.name, sex: r.sex, act: "cammina", face: r }));
  for (const kind of SHOP_KINDS) for (const open of [true, false]) for (const w of [180, 440]) {
    try {
      const v = { city: "Roma", kind, hour: open ? 15 : 3, open, keeper: null, people: open ? folk : [], cabs: kind === "giochi" ? cabsOf("Roma").map((id) => ({ id })) : null } as unknown as Parameters<typeof drawShop>[2];
      const h = drawShop(g, w, v, 5000, null);
      if (colors() > 256) many.push(`${kind} ${w}: ${colors()}`);
      if (open && kind === "giochi" && h.filter((q) => q.id.startsWith("cab:")).length !== 4) hits.push(`${w}`);
      if (last!.length !== w * SHOP_H * 4) errs.push(`${kind}: misura`);
    } catch (e) { errs.push(`${kind} ${w}: ${String(e)}`); }
  }
  check(`${SHOP_KINDS.length} botteghe, aperte e chiuse, su due larghezze`, !errs.length && SHOP_KINDS.every((k) => SHOPS[k]), errs.slice(0, 3).join(" | "));
  check("in sala si toccano quattro cabinati", !hits.length, hits.join());
  const bugs: string[] = [];
  for (const c of CABS) {
    try {
      const s = start(c.id, 5), f = newFx(), p = bot(c.id, 0.8, 5);
      let blank = 0;
      for (let i = 0; i < 4000 && !s.over; i += 1) { step(c.id, s, p(s)), fxStep(c.id, s, f); if (i % 200 === 0) { drawCab(g, c.id, s, f, i * 17); const n = colors(); if (n > 256) many.push(`${c.id} ${i}: ${n}`); if (n < 12) blank += 1; } }
      drawCab(g, c.id, s, f, 9999, true, true);
      if (blank || last!.length !== CAB_W * CAB_H * 4) bugs.push(c.id);
    } catch (e) { bugs.push(`${c.id}: ${String(e)}`); }
  }
  check(`${CABS.length} cabinati, dalla prima all'ultima immagine`, !bugs.length, bugs.join(" | "));
  check("botteghe e cabinati stanno in 256 colori", !many.length, many.slice(0, 6).join(" | "));

  // i palazzi: uno per città, ogni lavoro a ore e con tempi diversi, ogni mobile
  many.length = 0;
  const wrong: string[] = [];
  const block = (what: string, w: number, v: ReturnType<typeof palazzo>) => {
    try {
      const h = drawBlock(g as unknown as Parameters<typeof drawBlock>[0], w, v, 5000, null);
      const n = colors();
      if (n > 256) many.push(`${what}: ${n}`);
      if (last!.length !== w * BLOCK_H * 4) wrong.push(`${what}: misura`);
      for (let i = 0; i < FLATS; i += 1) if (!h.some((q) => q.id === `f${i}` && q.w > 20 && q.x >= 0 && q.x + q.w <= w)) wrong.push(`${what}: l'appartamento ${i} non si tocca`);
      if (!h.some((q) => q.id === "work")) wrong.push(`${what}: il lavoro non si tocca`);
    } catch (e) { wrong.push(`${what}: ${String(e)}`); }
    return hash(Buffer.from(last!.buffer).toString("latin1"));
  };
  const sky = Object.keys(WEATHER);
  const towns = [...new Set(RESIDENTS.map((r) => r.city))];
  towns.forEach((c, i) => block(c, i % 2 ? 170 : 330, palazzo(c, (i * 5) % 24, sky[i % sky.length]!, WORK_IDS[i % WORK_IDS.length]!, 0)));
  const seen = new Map<number, string>();
  for (const w of WORK_IDS) for (const [i, h] of [3, 9, 14, 21].entries()) {
    const n = block(`${WORKS[w].name} alle ${h}`, 330, palazzo("Roma", h, sky[(i + WORK_IDS.indexOf(w)) % sky.length]!, w, 0));
    if (i === 3) seen.has(n) ? wrong.push(`${w} uguale a ${seen.get(n)}`) : seen.set(n, w);
  }
  check(`${towns.length} palazzi, con ${WORK_IDS.length} lavori, a ogni ora e con ogni tempo`, towns.length === 73 && !wrong.length, wrong.slice(0, 4).join(" | "));
  wrong.length = 0;
  const home = (id: string, slot: string) => { const v = palazzo("Roma", 20, "sereno", "caldaia", 0); v.flats.find((f) => f.kind === "tu")!.use = { ...DEFAULTS, [slot]: id }; return block(id, 330, v); };
  for (const slot of Object.keys(DEFAULTS)) { const all = PIECES.filter((p) => p.slot === slot).map((p) => home(p.id, slot)); if (new Set(all).size !== all.length) wrong.push(`due mobili uguali: ${slot}`); }
  check(`${PIECES.length} mobili, e ognuno si vede`, !wrong.length, wrong.slice(0, 4).join(" | "));
  check("i palazzi stanno in 256 colori", !many.length, many.slice(0, 6).join(" | "));
}

// ---------------------------------------------------------------- l'avviso con l'icona
const badges: string[] = [];
await new Promise<void>((done) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const end = setTimeout(() => (ws.close(), done()), 8000);
  ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `Icona_${Math.random().toString(36).slice(2, 6)}`, pass: "segreto123", faction: "red" })));
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw)) as ServerMsg;
    if (m.t === "auth_ok") ws.send(JSON.stringify({ t: "do", id: 1, a: "devGrant", p: { xp: 12000, credits: 500, fame: 300 } })), ws.send(JSON.stringify({ t: "do", id: 2, a: "bbs", p: { cmd: "call", bbs: "sottosuolo" } }));
    if (m.t === "toast" && m.badge) badges.push(m.badge);
    if (badges.length) clearTimeout(end), setTimeout(() => (ws.close(), done()), 300);
  });
});
check("l'avviso di un traguardo dice quale icona mostrare", badges.length > 0 && badges.every((b) => (b.includes("#") ? ACH_AT[b.split("#")[0]!] : FEAT_AT[b] !== undefined)), badges.join());

console.log(bad ? `\n${bad} controlli falliti` : "\ntutto a posto");
process.exit(bad ? 1 : 0);
