// La camera oscura di Davanzale. Una foto arriva come un elenco di quello che c'era; qui si ridisegna la scena con gli stessi
// pennelli delle altre schermate, si taglia l'inquadratura, si passa la pellicola e si copre quello che va coperto. Non serve
// il browser: la stessa funzione gira in Node per le prove.
import { isOpen, shopsOf } from "../../shared/shops.ts";
import { PH, PW, RARE, type FilmId, type Pic, type Tag } from "../../shared/photo.ts";
import type { StreetView } from "../../shared/crowd.ts";
import type { TripView } from "../../shared/travel.ts";
import { Pix, bayer, grain, hash, hex, mix, skyAt, snap, tone, type C } from "./pix.ts";
import { paneOn } from "./pane-art.ts";
import { drawPlace } from "./place-art.ts";
import { drawRoofs, ROOF_W } from "./roof-art.ts";
import { drawShop } from "./shop-art.ts";
import { drawStill } from "./still-art.ts";
import { drawStreet } from "./street-art.ts";
import { marks } from "./street-life.ts";
import { drawTrip } from "./travel-art.ts";

/** Una cosa che si riconosce nella scena: che cos'è, o chi è, o quale oggetto del tavolo. */
export type Blip = { tag?: Tag; who?: string; item?: number; x: number; y: number; w: number; h: number };
export type Scene = { w: number; h: number; px: Uint8ClampedArray; blips: Blip[] };
export type Photo = { px: Uint8ClampedArray; blips: Blip[] };
/** Un ritratto già letto: 64 per 64, quattro byte a punto. */
export type Faces = Map<string, Uint8ClampedArray>;

type G = CanvasRenderingContext2D;
/** Un foglio al posto dello schermo: si tiene l'ultima immagine e basta. */
class Foglio {
  im: { width: number; height: number; data: Uint8ClampedArray } | null = null;
  // nel browser dev'essere un'immagine vera: le scene conservano la loro, e poi la dipingono su uno schermo
  createImageData(w: number, h: number) { return typeof ImageData === "undefined" ? { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) } : new ImageData(w, h); }
  putImageData(im: { width: number; height: number; data: Uint8ClampedArray }) { this.im = im; }
}
const sheet = new Foglio();

const HOME_Y = 96;
export const SIZE: Record<Pic["k"], [number, number]> = { strada: [480, 160], bottega: [320, 132], stanza: [320, 132], finestrino: [480, 228], cielo: [ROOF_W, 160], tavolo: [PW, PH], tessere: [PW, PH] };
/** Le stanze sono più basse di una foto: sopra e sotto si vede il bordo della pellicola. */
export const padOf = (p: Pick<Pic, "k" | "z">) => (p.z === 1 && SIZE[p.k][1] < PH ? (PH - SIZE[p.k][1]) / 2 : 0);

const row = (x: Pic["who"][number]) => ({ id: x.id, name: null, handle: null, trade: "", act: x.act, place: null, trust: 0, face: x.face, story: false });
export function streetOf(p: Pic): StreetView {
  const up = p.up ?? 3;
  return { city: p.city, clock: "", hour: p.h, day: p.day, weather: p.w, people: p.who.map(row), asleep: 5 - up, working: 0, home: 0, all: 5, signs: (p.signs ?? []).map((kind) => ({ nodeId: "", label: "", kind })), shops: shopsOf(p.city).map((kind) => ({ kind, open: isOpen(kind, p.h) })) };
}
function tripOf(p: Pic) {
  const r = p.ride!;
  const leg = r.leg;
  const trip = leg && ({ line: r.line, kind: r.kind, style: r.style, name: "", cls: r.cls, start: 0, end: leg.arr, legs: [leg], mates: [], card: null, next: 0, log: [], sight: null, did: [], off: null, seed: r.seed, pax: [] } as unknown as TripView);
  return { kind: r.kind, style: r.style, cls: r.cls, city: p.city, hour: p.h, at: p.t, weather: p.w, trip, me: 7, pick: null, line: r.line, pane: true };
}

/** Tutta la scena com'è in quell'istante, prima di inquadrarla. */
export function shootScene(p: Pic, faces?: Faces): Scene {
  const [w, h] = SIZE[p.k];
  const g = sheet as unknown as G;
  const blips: Blip[] = [];
  const known = new Set(p.who.map((x) => x.id));
  const people = (hits: { id: string; x: number; y: number; w: number; h: number }[], home = false) => { for (const b of hits) if (known.has(b.id)) blips.push({ tag: home && b.y < HOME_Y ? "finestra" : "persona", who: b.id, x: b.x, y: b.y, w: b.w, h: b.h }); };
  if (p.k === "tavolo" || p.k === "tessere") {
    const s = new Pix(w, h);
    if (p.k === "tavolo") { drawStill(s, p).forEach((b) => blips.push({ item: Number(b.id.slice(1)), x: b.x, y: b.y, w: b.w, h: b.h })); if (p.pet?.sp === "gatto" || p.pet?.sp === "cane") blips.push({ tag: p.pet.sp, x: 80, y: 50, w: 80, h: 90 }); s.develop(); } else booth(s, p, faces);
    const px = new Uint8ClampedArray(w * h * 4);
    s.base.forEach((c, i) => { px[i * 4] = c >> 16; px[i * 4 + 1] = (c >> 8) & 255; px[i * 4 + 2] = c & 255; px[i * 4 + 3] = 255; });
    return { w, h, px, blips };
  }
  if (p.k === "strada") people(drawStreet(g, w, streetOf(p), p.t, null), true), blips.push(...(marks as Blip[]).map((m) => ({ ...m })));
  else if (p.k === "bottega") people(drawShop(g, w, { city: p.city, kind: p.shop!, hour: p.h, open: isOpen(p.shop!, p.h), keeper: p.who[0] ? row(p.who[0]) : null, people: p.who.slice(1).map(row), cabs: p.shop === "giochi" ? [] : null }, p.t)), blips.push({ tag: "bottega", x: w / 2 - 24, y: 40, w: 48, h: 48 });
  else if (p.k === "stanza") drawPlace(g, w, { dept: p.dept!, lit: p.lit ?? true, hour: p.h, open: true, crew: p.who.map((x) => x.face) as never, day: [] }, p.t);
  else if (p.k === "cielo") blips.push(...(drawRoofs(g, { city: p.city, hour: p.h, weather: p.w, seed: p.seed ?? 1 }, p.t) as Blip[]).map(({ tag, x, y, w: a, h: b }) => ({ tag, x, y, w: a, h: b }) as Blip));
  else { const hits = drawTrip(g, tripOf(p) as never, p.t); const see = hits.find((x) => x.id === "look"); blips.push({ tag: "paesaggio", ...(see ? { x: see.x, y: see.y, w: see.w, h: see.h } : { x: 210, y: 116, w: 60, h: 36 }) }); }
  return { w, h, px: sheet.im!.data, blips };
}

/** Che cosa c'è nel mirino, e dov'è il soggetto. */
export function readFrame(blips: Blip[], k: Pic["k"], x: number, y: number, z: 1 | 2): { tags: Tag[]; at: [number, number] | null; who: string[]; main: Blip | null } {
  const [w, h] = [PW / z, PH / z];
  const pad = padOf({ k, z });
  const seen = blips.filter((b) => b.tag && (Math.max(0, Math.min(b.x + b.w, x + w) - Math.max(b.x, x)) * Math.max(0, Math.min(b.y + b.h, y + h - pad) - Math.max(b.y, y - pad))) / (b.w * b.h) > 0.55);
  const rank = (b: Blip) => (RARE.includes(b.tag!) ? 0 : b.tag === "persona" ? 1 : ["cielo", "paesaggio", "bottega"].includes(b.tag!) ? 3 : 2);
  // a pari importanza vince chi sta più vicino a uno dei quattro punti forti
  const near = (b: Blip) => Math.min(...[1, 2].flatMap((i) => [1, 2].map((j) => Math.hypot((b.x + b.w / 2 - x) / w - i / 3, (b.y + b.h / 2 - y + pad) / h - j / 3))));
  seen.sort((a, b) => rank(a) - rank(b) || near(a) - near(b));
  const tags = [...new Set(seen.map((b) => b.tag!))];
  const who = [...new Set(seen.flatMap((b) => b.who ?? []))];
  if (who.length > 2) tags.push("gruppo");
  const m = seen[0] ?? null;
  return { tags, who, main: m, at: m && [Math.max(0, Math.min(1, (m.x + m.w / 2 - x) / w)), Math.max(0, Math.min(1, (m.y + m.h / 2 - y + pad) / h))] };
}

// ------------------------------------------------------------------ le tessere: due amici, quattro scatti, una tenda
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const STAR = ["0001000", "0001000", "1111111", "0111110", "0110110", "1100011"];
function booth(s: Pix, p: Pic, faces?: Faces) {
  const z = hash(`${p.seed}${p.who[0]?.id}`);
  s.ambient("#ffffff", 1);
  // sotto, il legno di un tavolo o il sughero di una bacheca
  const cork = z % 2 === 0;
  for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) { const g = cork ? grain(x, y, 3) : grain(Math.floor(x / 9), y, 4) * 0.6 + grain(x, y, 5) * 0.4; s.dot(x, y, tone(cork ? "#b88a58" : "#6a4632", (Math.floor(g * 5) - 2) * 0.07 + (!cork && y % 40 === 0 ? -0.4 : 0))); }
  s.veil(5, 7, 234, 152, "#1a1018", 0.5), s.p(3, 3, 234, 153, "#f4f0e6"), s.p(3, 155, 234, 1, "#c8c0b0"), s.p(236, 3, 1, 153, "#c8c0b0");
  const drape = (["#b83a48", "#2f6a8c", "#d8a83c", "#5a4a94"] as C[])[(z >>> 3) % 4]!;
  const [fa, fb] = [p.who[0], p.who[1]].map((x) => (x && faces?.get(x.id)) ?? null);
  const poses: [[number, number, boolean, number], [number, number, boolean, number]][] = [[[2, 6, false, 0], [40, 6, true, 1]], [[-9, 2, false, 1], [46, 9, false, 0]], [[4, 12, true, 0], [42, 3, true, 1]], [[-4, 5, true, 0], [44, 5, false, 1]]];
  for (let n = 0; n < 4; n += 1) {
    const [X, Y] = [8 + (n % 2) * 115, 8 + Math.floor(n / 2) * 74];
    const [W, H] = [109, 69];
    // la tenda, a pieghe
    for (let x = 0; x < W; x += 1) { const f = Math.sin(x * 0.42 + n) * 0.5 + Math.sin(x * 0.17 + n * 2) * 0.5; for (let y = 0; y < H; y += 1) s.dot(X + x, Y + y, tone(drape, Math.round((f * 0.24 - (y / H) * 0.18 + (bayer(x, y) - 0.5) * 0.08) * 12) / 12)); }
    const order = poses[(n + z) % 4]!.map((q, i) => ({ q, f: i ? fb : fa })).sort((a, b) => a.q[3] - b.q[3]);
    for (const { q: [dx, dy, flip], f } of order) paste(s, f ?? null, X, Y, W, H, dx, dy, flip);
    s.veil(X, Y, W, 1, "#0a0a14", 0.4), s.veil(X, Y, 1, H, "#0a0a14", 0.4);
    const deco = (z >>> (n * 3 + 5)) % 5;
    const art = deco === 0 ? HEART : deco === 1 ? STAR : null;
    if (art) for (const [ax, ay] of [[W - 14, 5], [6, 9]] as const) art.forEach((r, j) => [...r].forEach((c, i) => c === "1" && (s.p(X + ax + i + 1, Y + ay + j + 1, 1, 1, "#3a1424"), s.p(X + ax + i, Y + ay + j, 1, 1, deco ? "#ffd84a" : "#ff5a7a"))));
  }
  s.develop();
  if (cork) for (const [x, c] of [[120, "#e8484a"]] as const) s.ball(x, 7, 4, c), s.dot(x - 2, 5, "#ffffff");
  s.develop();
}
/** Un ritratto senza il suo fondo: si toglie il colore dell'angolo, partendo dai bordi. */
const cuts = new WeakMap<Uint8ClampedArray, Uint8Array>();
function paste(s: Pix, f: Uint8ClampedArray | null, X: number, Y: number, W: number, H: number, dx: number, dy: number, flip: boolean) {
  if (!f) { for (let j = 14; j < 64; j += 1) for (let i = 0; i < 64; i += 1) { const head = Math.hypot((i - 32) / 13, (j - 29) / 15) < 1 || (j > 44 && Math.abs(i - 32) < 10 + (j - 44) * 1.4); const [x, y] = [dx + i, dy + j]; if (head && x >= 0 && x < W && y < H) s.dot(X + x, Y + y, "#2a2438"); } return; }
  let a = cuts.get(f);
  if (!a) {
    a = new Uint8Array(4096).fill(1);
    const bg = [f[0]!, f[1]!, f[2]!];
    const like = (i: number) => Math.abs(f[i * 4]! - bg[0]!) + Math.abs(f[i * 4 + 1]! - bg[1]!) + Math.abs(f[i * 4 + 2]! - bg[2]!) < 22;
    const st: number[] = [];
    for (let i = 0; i < 64; i += 1) st.push(i, i * 64, i * 64 + 63);
    while (st.length) { const i = st.pop()!; if (!a[i] || !like(i)) continue; a[i] = 0; const x = i % 64; if (x) st.push(i - 1); if (x < 63) st.push(i + 1); if (i > 63) st.push(i - 64); if (i < 4032) st.push(i + 64); }
    cuts.set(f, a);
  }
  for (let j = 0; j < H - dy; j += 1) for (let i = 0; i < 64; i += 1) {
    const [x, y] = [dx + i, dy + j];
    if (x < 0 || x >= W || y < 0 || y >= H) continue;
    const k = Math.min(63, j) * 64 + (flip ? 63 - i : i); // il busto continua sotto il bordo
    if (a[k]) s.dot(X + x, Y + y, (f[k * 4]! << 16) | (f[k * 4 + 1]! << 8) | f[k * 4 + 2]!);
    else if (i > 1 && j > 1 && a[(Math.min(63, j) - 2) * 64 + (flip ? Math.min(63, 65 - i) : i - 2)]) s.veil(X + x, Y + y, 1, 1, "#140c1c", 0.34);
  }
}

// ------------------------------------------------------------------ le pellicole
const GRAY = ["#07080c", "#14161c", "#22252d", "#33373f", "#464b54", "#5b616a", "#737982", "#8c929a", "#a6acb2", "#bfc4c8", "#d6dadc", "#ebeeed", "#fbfcf8"].map(hex);
const SEPIA = ["#140a06", "#26150c", "#3a2214", "#51321e", "#6a452a", "#845a38", "#9e7249", "#b68b5f", "#cba679", "#ddc096", "#ebd7b4", "#f6eace"].map(hex);
const INFRA = ["#0a0612", "#1c0c20", "#341428", "#54202e", "#7c3034", "#a4463e", "#c8685a", "#e29084", "#f2b8ac", "#fbdcd4", "#fff6f0"].map(hex);
const lum = (r: number, g: number, b: number) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
const curve = (v: number, k: number) => { const q = Math.max(0, Math.min(1, v)); return q + (q * q * (3 - 2 * q) - q) * k; };
const ramp = (R: number[], v: number, x: number, y: number) => R[Math.max(0, Math.min(R.length - 1, Math.floor(v * (R.length - 1) + bayer(x, y))))]!;
type Bath = (r: number, g: number, b: number, x: number, y: number) => number;
const BATHS: Record<FilmId, Bath> = {
  colore: (r, g, b, x, y) => { const e = edge(x, y, 0.16); return snap(r * (1 - e), g * (1 - e), b * (1 - e * 0.8)); },
  bn: (r, g, b, x, y) => ramp(GRAY, curve(lum(r, g, b) * 1.06 - 0.02, 1.1) + (grain(x, y, 9) - 0.5) * 0.07 - edge(x, y, 0.2), x, y),
  seppia: (r, g, b, x, y) => ramp(SEPIA, curve(lum(r, g, b), 0.6) * 0.92 + 0.07 + (grain(x, y, 9) - 0.5) * 0.06 + edge(x, y, 0.5) * 0.5, x, y),
  notte: (r, g, b, x, y) => { const l = lum(r, g, b); const up = 1 + (1 - l) ** 3 * 1.5; const n = (grain(x, y, 11) - 0.5) * 34 * (1 - l * 0.7); return snap(clamp(r * up * 0.96 + n + 6), clamp(g * up * 1.03 + n + 10), clamp(b * up + n + 16)); },
  diapo: (r, g, b, x, y) => { const l = lum(r, g, b) * 255; const e = 1 - edge(x, y, 0.34); const f = (c: number) => clamp(curve((l + (c - l) * 1.42) / 255, 0.75) * 255 * e); return snap(f(r), f(g), f(b)); },
  neon: (r, g, b, x, y) => { const l = lum(r, g, b); const e = 1 - edge(x, y, 0.3); return snap(clamp((curve(r / 255, 1.5) * 262 + (1 - l) * 12) * e), clamp((curve(g / 255, 0.9) * 236 + (1 - l) * 6) * e), clamp((56 + curve(b / 255, -0.6) * 190 + (1 - l) * 26) * e)); },
  infra: (r, g, b, x, y) => { const leaf = Math.max(0, g - Math.max(r * 0.9, b)) / 90; const sky = Math.max(0, b - Math.max(r, g * 0.86)) / 80; return ramp(INFRA, curve(lum(r, g, b) + Math.min(0.62, leaf) - Math.min(0.42, sky * 0.7), 0.7) + (grain(x, y, 9) - 0.5) * 0.05, x, y); },
  istante: (r, g, b) => snap(clamp(34 + r * 0.86), clamp(30 + g * 0.82), clamp(44 + b * 0.68)),
};
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
/** Quanto si scurisce verso gli angoli, a gradini. */
const edge = (x: number, y: number, k: number) => { const d = Math.hypot((x - PW / 2) / (PW / 2), (y - PH / 2) / (PH / 2)) - 0.86; return d <= 0 ? 0 : (Math.max(0, Math.floor(d * 6 + bayer(x, y))) / 6) * k * 1.6; };

// ------------------------------------------------------------------ dallo scatto alla stampa
const TINY: Record<string, string[]> = { 0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "011", "001", "111"], 4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"], 6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"], 8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "111"], A: ["010", "101", "111", "101", "101"], ">": ["100", "110", "111", "110", "100"] };
export type Opts = { covered?: number | null; faces?: Faces; scene?: Scene };
/** La foto finita: 240 per 160, con quello che ci si può riconoscere dentro. */
export function developPhoto(p: Pic, o: Opts = {}): Photo {
  const sc = o.scene ?? shootScene(p, o.faces);
  const { z } = p;
  const pad = padOf(p);
  const [cw, ch] = [PW / z, PH / z];
  const x0 = Math.max(0, Math.min(sc.w - cw, p.x));
  const y0 = Math.max(0, Math.min(Math.max(0, sc.h - ch), p.y));
  const at = (x: number, y: number) => { const i = (Math.max(0, Math.min(sc.h - 1, y + y0)) * sc.w + Math.max(0, Math.min(sc.w - 1, x + x0))) * 4; return (sc.px[i]! << 16) | (sc.px[i + 1]! << 8) | sc.px[i + 2]!; };
  const raw = new Int32Array(PW * PH).fill(-1);
  if (z === 1) { for (let y = 0; y < Math.min(PH, sc.h); y += 1) for (let x = 0; x < PW; x += 1) raw[(y + pad) * PW + x] = at(x, y); }
  else for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) {
    // da vicino i punti raddoppiano, e gli spigoli si smussano invece di diventare scale
    const [c, u, r, d, l] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)];
    const i = y * 2 * PW + x * 2;
    raw[i] = l === u && l !== d && u !== r ? u : c;
    raw[i + 1] = u === r && u !== l && r !== d ? r : c;
    raw[i + PW] = d === l && d !== r && l !== u ? l : c;
    raw[i + PW + 1] = r === d && r !== u && d !== l ? r : c;
  }
  if (p.k === "finestrino" && z === 1) paneOn(raw, p.ride!.kind, p.ride!.style, skyAt(p.h, p.w).night, p.ride!.seed);
  const blips = sc.blips.map((b) => ({ ...b, x: (b.x - x0) * z, y: (b.y - y0) * z + pad, w: b.w * z, h: b.h * z })).filter((b) => b.x + b.w > 4 && b.y + b.h > 4 && b.x < PW - 4 && b.y < PH - 4);
  if (p.blur) for (const b of blips) if (b.who) veilFace(raw, b, z);
  if (o.covered !== null && o.covered !== undefined) { const b = blips.find((q) => q.item === o.covered); if (b) sticker(raw, b, o.covered); }
  const film = p.film ?? "colore";
  const bath = BATHS[film];
  const px = new Uint8ClampedArray(PW * PH * 4);
  const put = (x: number, y: number, c: number) => { const i = (y * PW + x) * 4; px[i] = c >> 16; px[i + 1] = (c >> 8) & 255; px[i + 2] = c & 255; px[i + 3] = 255; };
  for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) { const c = raw[y * PW + x]!; put(x, y, c < 0 ? 0x0c0a10 : bath(c >> 16, (c >> 8) & 255, c & 255, x, y)); }
  if (pad) rebate(put, pad, hash(`${p.city}${p.t}`) % 36);
  if (film === "istante") paper(put, p.t);
  if (film === "diapo") for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1]] as const) for (const a of [x, PW - 1 - x]) for (const b of [y, PH - 1 - y]) put(a, b, 0x05060b);
  return { px, blips };
}
/** Un volto coperto: si vede che c'era qualcuno, non chi. */
function veilFace(raw: Int32Array, b: Blip, z: number) {
  const q = 3 * z;
  const [cx, x1] = [b.x + b.w / 2, 6 * z];
  const top = b.tag === "finestra" ? b.y + 2 * z : b.y;
  for (let y = Math.round(top); y < top + 12 * z; y += q) for (let x = Math.round(cx - x1); x < cx + x1; x += q) {
    let [r, g, bl, n] = [0, 0, 0, 0];
    for (let j = 0; j < q; j += 1) for (let i = 0; i < q; i += 1) { const [X, Y] = [x + i, y + j]; const c = X >= 0 && X < PW && Y >= 0 && Y < PH ? raw[Y * PW + X]! : -1; if (c >= 0) (r += c >> 16), (g += (c >> 8) & 255), (bl += c & 255), (n += 1); }
    if (!n) continue;
    const c = snap(r / n, g / n, bl / n);
    for (let j = 0; j < q; j += 1) for (let i = 0; i < q; i += 1) { const [X, Y] = [x + i, y + j]; if (X >= 0 && X < PW && Y >= 0 && Y < PH && raw[Y * PW + X]! >= 0) raw[Y * PW + X] = c; }
  }
}
/** Dopo un avviso: un adesivo tondo sopra la cosa che non doveva esserci. */
function sticker(raw: Int32Array, b: Blip, seed: number) {
  const [cx, cy] = [Math.round(b.x + b.w / 2), Math.round(b.y + b.h / 2)];
  const r = Math.min(24, Math.max(11, Math.round(Math.max(b.w, b.h) / 2) + 1));
  const c = (["#ffd84a", "#ff8ab0", "#7ad0f0", "#9ae08a"] as C[])[seed % 4]!;
  const dot = (x: number, y: number, k: number) => { const [X, Y] = [cx + x, cy + y]; if (X >= 0 && X < PW && Y >= 0 && Y < PH) raw[Y * PW + X] = k; };
  for (let y = -r - 1; y <= r + 2; y += 1) for (let x = -r - 1; x <= r + 2; x += 1) {
    const d = Math.hypot(x, y);
    if (d > r + 0.4) { if (Math.hypot(x - 1, y - 2) < r + 0.4) { const [X, Y] = [cx + x, cy + y]; if (X >= 0 && X < PW && Y >= 0 && Y < PH && raw[Y * PW + X]! >= 0) raw[Y * PW + X] = mix(raw[Y * PW + X]!, "#101018", 0.4); } continue; }
    dot(x, y, d > r - 1.4 ? hex("#ffffff") : tone(c, x + y < -r * 0.7 ? 0.3 : x + y > r * 0.8 ? -0.16 : 0));
  }
  // una faccina, che non guasta
  const e = Math.max(2, Math.round(r / 3));
  for (const s of [-1, 1]) for (let j = 0; j < 3; j += 1) for (let i = 0; i < 2; i += 1) dot(s * e + i - (s < 0 ? 1 : 0), -e + j, 0x2a2030);
  for (let i = -e; i <= e; i += 1) { const y = Math.round(e * 0.9 - (Math.abs(i) / e) ** 2 * e * 0.55); dot(i, y, 0x2a2030), dot(i, y + 1, 0x2a2030); }
}
/** Il bordo della pellicola: i fori, il numero del fotogramma. */
function rebate(put: (x: number, y: number, c: number) => void, pad: number, n: number) {
  const base = [0x14100e, 0x1c1612];
  for (let x = 0; x < PW; x += 1) for (let y = 0; y < pad; y += 1) put(x, y, base[(x + y) % 2]!), put(x, PH - 1 - y, base[(x + y) % 2]!);
  for (let x = 5; x < PW; x += 15) for (const y of [2, PH - 7]) for (let i = 0; i < 7; i += 1) for (let j = 0; j < 5; j += 1) if (!((i === 0 || i === 6) && (j === 0 || j === 4))) put(x + i, y + j, j === 0 ? 0x4a443e : 0xe8e0cc);
  const say = (s: string, x: number, y: number) => [...s].forEach((c, i) => TINY[c]?.forEach((q, j) => [...q].forEach((b, k) => b === "1" && put(x + i * 4 + k, y + j, 0xe8a23c))));
  for (let i = 0; i < 3; i += 1) say(`>${n + (i >> 1)}${i % 2 ? "A" : ""}`, 24 + i * 86, 8);
}
/** L'istantanea ha il suo cartoncino bianco, più alto sotto. */
function paper(put: (x: number, y: number, c: number) => void, seed: number) {
  for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) {
    const out = x < 9 || x >= PW - 9 || y < 9 || y >= PH - 22;
    if (!out) continue;
    const inner = (x === 8 || x === PW - 9) && y > 7 && y < PH - 22 ? 1 : (y === 8 || y === PH - 22) && x > 7 && x < PW - 8 ? 1 : 0;
    const g = grain(x, y, seed % 97);
    put(x, y, inner ? 0xb8b0a4 : x === 0 || y === 0 ? 0xffffff : x === PW - 1 || y === PH - 1 ? 0xb0a898 : g > 0.92 ? 0xe4dece : g < 0.06 ? 0xfffdf4 : 0xf2ede0);
  }
}
