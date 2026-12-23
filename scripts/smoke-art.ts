// La grafica: ogni traguardo e ogni impresa hanno la loro icona nei fogli, l'avviso la porta con sé, le figurine per strada
// sono diverse una dall'altra e le strade si disegnano in ogni città, a ogni ora e con ogni tempo.
// Uso: scripts/test-all.sh
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import WebSocket from "ws";
import { ACH_AT, ACH_ROWS, FEAT_AT } from "../client/src/ach-data.ts";
import { lookOf } from "../client/src/faces.ts";
import { paint, type Dress, type Pose } from "../client/src/figure.ts";
import { drawStreet } from "../client/src/street-art.ts";
import { hash } from "../client/src/pix.ts";
import { ONE } from "../shared/achievements-one.ts";
import { TRACKS, achDesc, achId } from "../shared/achievements.ts";
import type { StreetView } from "../shared/crowd.ts";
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
  let n = 0;
  cities.forEach((city, i) => {
    const hour = (hash(city) % 48) / 2;
    const weather = skies[i % skies.length]!;
    const v = { city, clock: "", hour, weather, asleep: 1, working: 1, home: 1, all: 4, signs: [], people: [] } as unknown as StreetView;
    try { for (const t of [1000, 19000, 33000]) drawStreet(g, 240, v, t, null), (n += 1); } catch (e) { errs.push(`${city} ${hour} ${weather}: ${String(e)}`); }
  });
  check(`${cities.length} città disegnate, ${n} immagini`, !errs.length, errs.slice(0, 3).join(" | "));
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
