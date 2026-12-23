// Quello che le antenne vedono: la strada con le reti che escono dai palazzi, la piazza con gli aggeggi che la gente ha in tasca,
// la mappa della caccia alla volpe, le cartoline QSL, le immagini da ricomporre. Stessi pittori della strada e delle figurine.
import type { StreetRow, Weather } from "../../shared/crowd.ts";
import { FOX_H, FOX_W, PIC_H, type FoxView, type NearRow, type NetRow, type Sec } from "../../shared/radio.ts";
import type { Land, Style, TripView } from "../../shared/travel.ts";
import { dog, person, under, type Kit, type Pose } from "./folk-art.ts";
import { EMPTY } from "./figure.ts";
import { Pix, bayer, grain, hash, mix, rnd, skyAt, smooth, snap, tone, type C, type Sky } from "./pix.ts";
import { PRINT_H, SKIN } from "./radio-art.ts";
import { ICON, icon24 } from "./radio-icons.ts";
import { STREET_H, drawStreet, lotsWidth, type Hit, type LotBox } from "./street-art.ts";
import { townOf, wordW, write } from "./towns-art.ts";
import { TH, TW, drawTrip } from "./travel-art.ts";
import { cloud, cloudTones, signOf } from "./travel-land.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const NET_H = STREET_H;
/** Ogni serratura ha il suo colore: verde se è aperta, rosso se non si apre. */
export const SEC_C: Record<Sec, string> = { aperta: "#4aff8c", wep: "#d8f03a", wpa: "#ffc22a", wpa2: "#ff8a3a", wpa3: "#ff4a62", azienda: "#a878ff" };
export type NetScene = { city: string; aboard: "treno" | "nave" | "aereo" | null; style: Style | null; hour: number; weather: Weather; nets: NetRow[]; line?: string; land?: string; folk?: StreetRow[]; me?: number; span?: number }; // span: quanto se ne vede, sul telefono
export const netWidth = (v: Pick<NetScene, "nets" | "aboard">, w: number) => (v.aboard ? TW : lotsWidth(v.nets.length, w));
/** In strada una striscia, a bordo la scena intera. */
export const netHeight = (aboard: unknown) => (aboard ? TH : NET_H);

/** Il lucchetto: chiuso, o con l'arco alzato. */
function padlock(s: Pix, x: number, y: number, c: C, open: boolean) {
  s.g(x, y + 4, 7, 5, c), s.g(x, y + 4, 7, 1, tone(c, 0.35)), s.g(x + 3, y + 6, 1, 2, "#101420");
  if (open) s.g(x + 4, y, 1, 4, c), s.g(x + 5, y - 1, 2, 1, c), s.g(x + 7, y, 1, 2, c);
  else s.g(x + 1, y + 1, 1, 3, c), s.g(x + 2, y, 3, 1, c), s.g(x + 5, y + 1, 1, 3, c);
}
/** Una rete vista da chi la ascolta: gli archi che si allargano, il cartellino, chi è collegato. */
function emit(s: Pix, n: NetRow, i: number, cx: number, cy: number, t: number, on: boolean, clients: [number, number][]) {
  const c = n.inside ? "#5af0ff" : SEC_C[n.sec];
  const o = s.self;
  s.self = 255;
  const R = 12 + n.bars * 8 + (on ? 8 : 0);
  for (let k = 0; k < 3; k += 1) {
    const z = (t / 1500 + k / 3 + i * 0.17) % 1;
    const r = 5 + z * R;
    const f = (1 - z) * (on ? 1.7 : 1.3);
    for (let a = -2.72; a < -0.42; a += 0.7 / r) { const x = Math.round(cx + Math.cos(a) * r); const y = Math.round(cy + Math.sin(a) * r); if (bayer(x, y) + 0.5 < f) s.dot(x, y, tone(c, on ? 0.2 : 0)), on && s.dot(x, y + 1, tone(c, -0.15)); }
  }
  // chi è collegato: puntini che salgono
  clients.forEach(([x, y], k) => { for (let q = 0; q < 3; q += 1) { const z = (t / 1300 + q / 3 + k * 0.29) % 1; s.dot(x + (cx - x) * z, y + (cy - y) * z, tone(c, 0.3)); } s.g(x - 1, y - 1, 3, 2, "#e8f4ff"), s.g(x - 1, y + 1, 3, 1, "#5a6478"); });
  // l'antenna
  s.g(cx - 3, cy + 1, 7, 3, "#20242e"), s.g(cx - 2, cy + 2, 1, 1, c), s.g(cx, cy + 2, 1, 1, Math.sin(t / 130 + i) > 0 ? c : "#3a4050"), s.g(cx, cy - 4, 1, 5, "#c8d0dc"), s.g(cx, cy - 5, 1, 1, c);
  if (n.bridge) s.g(cx + 6, cy - 1, 6, 5, "#c83aa8"), s.g(cx + 8, cy - 5, 1, 4, "#e8a8dc"), Math.sin(t / 200) > 0 && s.g(cx + 8, cy - 6, 1, 1, "#ffffff");
  s.self = o;
}
function plate(s: Pix, n: NetRow, i: number, cx: number, y: number, on: boolean) {
  const c = n.inside ? "#5af0ff" : SEC_C[n.sec];
  const o = s.self;
  s.self = 255;
  const w = 34;
  const x = Math.round(cx - w / 2);
  s.g(x - 1, y - 1, w + 2, 15, on ? "#ffd23d" : tone(c, -0.35)), s.g(x, y, w, 13, "#0c101c");
  write(s, x + 3, y + 4, `${i + 1}`, "#ffffff"), padlock(s, x + 10, y + 2, c, n.inside || n.sec === "aperta");
  for (let k = 0; k < 4; k += 1) s.g(x + 21 + k * 3, y + 9 - k * 2, 2, 2 + k * 2, k < n.bars ? c : "#2a3040");
  if (n.job) s.g(x + w - 2, y - 3, 5, 5, "#ff3fd0"), s.g(x + w, y - 2, 1, 2, "#ffffff"), s.g(x + w, y + 1, 1, 1, "#ffffff");
  s.self = o;
}
/** Il mondo come lo vede un'antenna: spento, blu, con i palazzi appena leggibili. */
function dim(s: Pix, night: number, hot: LotBox | null) {
  const k = night > 0.5 ? 0.74 : 0.5;
  for (let y = 0, i = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1, i += 1) {
    const q = s.out[i]!;
    const lit = hot && x >= hot.x && x < hot.x + hot.w && y >= hot.top - 6 && y < 128;
    const m = lit ? Math.min(1, k + 0.34) : k;
    const l = ((q >> 16) * 0.3 + ((q >> 8) & 255) * 0.59 + (q & 255) * 0.11) * (lit ? 0.1 : 0.34);
    const u = lit ? 0.9 : 0.66;
    s.out[i] = snap(Math.min(255, ((q >> 16) * u + l) * m), Math.min(255, (((q >> 8) & 255) * u + l * 1.05) * m + 3), Math.min(255, ((q & 255) * u + l * 1.3) * m + 12));
  }
}
export function drawNets(g: G, W: number, v: NetScene, t: number, pick: string | null): Hit[] {
  const hits: Hit[] = [];
  if (!v.aboard) {
    const lots = v.nets.map((n) => ({ key: n.key, shop: n.shop, sign: n.shop ? null : n.sign, open: n.open }));
    const view = { city: v.city, clock: "", hour: v.hour, weather: v.weather, asleep: v.hour < 6 ? 4 : 1, working: 1, home: 2, all: 5, people: [], signs: [], shops: v.nets.filter((n) => n.shop).map((n) => ({ kind: n.shop!, open: n.open })), lots };
    drawStreet(g, W, view as Parameters<typeof drawStreet>[2], t, null, null, (s, boxes, sky) => {
      dim(s, sky.night, boxes.find((b) => b.key === pick) ?? null);
      boxes.forEach((b, i) => {
        const n = v.nets[i];
        if (!n) return;
        const cx = b.x + (b.w >> 1);
        const at: [number, number][] = Array.from({ length: Math.min(3, n.clients) }, (_, k) => [b.x + 10 + ((hash(`${n.key}${k}`) % (b.w - 20)) | 0), 106 + ((k * 5) % 11)]);
        emit(s, n, i, cx, Math.max(44, b.top - 5), t, n.key === pick, at);
      });
      boxes.forEach((b, i) => { const n = v.nets[i]; if (n) plate(s, n, i, b.x + (b.w >> 1), Math.max(50, b.top + 2), n.key === pick), hits.push({ id: n.key, x: b.x, y: 10, w: b.w, h: 118 }); });
    });
    return hits;
  }
  // a bordo: il mezzo in corsa, visto di taglio, con quello che ne esce
  const { s, hits: seats } = onboard(v, t);
  const people = seats.filter((h) => h.w === 18 && h.id !== "me").sort((a, b) => a.x - b.x);
  const low = people.length ? Math.min(...people.map((h) => h.y)) : 170;
  const crew = v.nets.filter((n) => n.kind === "bordo");
  const taken: number[] = [];
  const span = Math.max(300, Math.min(TW, v.span ?? TW));
  const x0 = (TW - span) / 2 + 22;
  const free = (x: number) => x >= x0 && x <= TW - x0 && taken.every((q) => Math.abs(q - x) > 40);
  v.nets.forEach((n, i) => {
    const c = crew.indexOf(n);
    let cx: number;
    let y: number;
    if (c >= 0) (cx = Math.round((TW - span) / 2 + (span * (c + 0.5)) / crew.length)), (y = Math.max(46, low - 62));
    else {
      const h = people.find((q) => free(q.x + 9));
      cx = h ? h.x + 9 : (Array.from({ length: 11 }, (_, k) => x0 + 4 + k * 41).find(free) ?? 60 + i * 40);
      y = h ? Math.max(low - 14, h.y - 20) : low - 14;
      taken.push(cx);
    }
    cx = Math.round(Math.max(x0, Math.min(TW - x0, cx)));
    emit(s, n, i, cx, y, t, n.key === pick, Array.from({ length: Math.min(3, n.clients) }, (_, k) => [cx - 14 + k * 14, y + (c >= 0 ? 34 : 26)] as [number, number]));
    plate(s, n, i, cx, y + 6, n.key === pick);
    hits.push({ id: n.key, x: cx - 20, y: y - 30, w: 40, h: 54 });
  });
  s.flush(g);
  return hits;
}
let board: { key: string; at: number; s: Pix } | null = null;
/** Il viaggio come lo disegna la scheda dei viaggi, spento e azzurro: il paesaggio corre, i passeggeri restano al loro posto. */
function onboard(v: NetScene, t: number): { s: Pix; hits: Hit[] } {
  const kind = v.aboard!;
  const style = v.style ?? (kind === "treno" ? "acciaio" : kind === "nave" ? "traghetto" : "jet");
  const key = `${kind}|${style}|${v.city}|${v.line ?? ""}`;
  if (board?.key !== key) board = { key, at: t - 60_000, s: board?.s ?? new Pix(TW, TH) };
  const { s, at } = board;
  const leg = { from: v.city, to: "@", dep: at, arr: at + 7_200_000, lands: [(v.land ?? "campi") as Land], x0: 0, x1: 0, sky: v.weather, sky1: v.weather };
  const pax = (v.folk ?? []).map((who) => ({ who, from: "", to: "", on: true, talked: false, treated: false, hows: [], why: null, car: 1 }));
  const trip: TripView = { line: v.line ?? "", kind, style, name: "", cls: "seconda", start: at, end: leg.arr, legs: [leg], pax, mates: [], card: null, next: 0, log: [], sight: null, did: [], off: null, seed: hash(key) % 9973 };
  let px: Uint8ClampedArray = new Uint8ClampedArray(0);
  const trap = { createImageData: (w: number, h: number) => (typeof ImageData === "function" ? new ImageData(w, h) : { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: (im: { data: Uint8ClampedArray }) => { px = im.data; } } as unknown as G; // la stessa tela serve poi alla scheda dei viaggi: dev'essere un'immagine vera
  const hits = drawTrip(trap, { kind, style, cls: "seconda", city: v.city, hour: v.hour, at: t, weather: v.weather, trip, me: v.me ?? 1, pick: null, line: v.line ?? "" }, t);
  s.live = true, s.self = 255;
  for (let i = 0, k = 0; i < s.out.length; i += 1, k += 4) s.out[i] = (px[k]! << 16) | (px[k + 1]! << 8) | px[k + 2]!;
  dim(s, 0.3, null);
  return { s, hits };
}

// ------------------------------------------------------------------ la piazza
export const NEAR_W = 480;
export const NEAR_H = 208;
export type NearScene = { city: string; aboard: "treno" | "nave" | "aereo" | null; hour: number; weather: Weather; rows: NearRow[]; me: number };
type Square = { key: string; s: Pix; sky: Sky };
let square: Square | null = null;
const CX = 240;
const CY = 186;
function ground(v: NearScene, key: string): Square {
  const s = new Pix(NEAR_W, NEAR_H);
  const sky = skyAt(v.hour, v.weather);
  const z = hash(`piazza:${v.city}`);
  const q = rnd(z);
  s.self = 255;
  if (!v.aboard) {
    s.fade(0, 0, NEAR_W, 34, sky.top, sky.mid, 5), s.fade(0, 34, NEAR_W, 30, sky.mid, sky.low, 5);
    if (sky.night > 0.5 && !sky.grey) for (let i = 0; i < 60; i += 1) s.dot(q() * NEAR_W, q() * 40, mix(sky.top, "#e8f0ff", 0.3 + q() * 0.6));
    const ramp = cloudTones(sky, v.weather);
    if (sky.night < 0.6) for (let k = 0; k < 6; k += 1) cloud(s, q() * NEAR_W, 14 + q() * 20, 34 + q() * 50, 8 + q() * 8, ramp, k + z);
    townOf(v.city).far(s, 90 + (z % 300), 62, tone(sky.far, 0.03), sky.night > 0.4);
    // le case intorno, con le finestre
    const wall = ["#c8a888", "#b8b0a0", "#a87868", "#90a0a8", "#d0b890", "#a89888"];
    s.self = 0;
    for (let x = 0; x < NEAR_W; x += 1) { const h = 9 + Math.round(smooth(x, 5, 7, z) * 5); for (let j = 0; j < h; j += 1) s.dot(x, 71 - j, v.weather === "neve" && j > h - 3 ? "#e8f0f8" : tone("#3f7a46", (grain(x, j, 9) - 0.5) * 0.34 + (j / h - 0.6) * 0.4)); }
    for (let x = -8; x < NEAR_W; ) {
      const w = 26 + Math.floor(q() * 26);
      const h = 20 + Math.floor(q() * 20);
      if (Math.abs(x + w / 2 - (90 + (z % 300))) > 40) {
        const c = wall[Math.floor(q() * 6)]!;
        s.p(x, 72 - h, w, h, c), s.p(x, 72 - h, 1, h, tone(c, 0.2)), s.p(x + w - 1, 72 - h, 1, h, tone(c, -0.35)), s.p(x - 1, 70 - h, w + 2, 3, tone(c, -0.25)), s.p(x - 1, 69 - h, w + 2, 1, tone(c, 0.25));
        for (let j = 0; j < Math.floor((h - 8) / 9); j += 1) for (let i = 0; i < Math.floor((w - 5) / 8); i += 1) { const on = sky.night > 0.35 && q() < 0.55; s.p(x + 4 + i * 8, 76 - h + j * 9, 5, 6, tone(c, 0.24)); s.g(x + 5 + i * 8, 77 - h + j * 9, 3, 4, on ? "#ffd27a" : "#3a4a64", on ? 255 : 0); }
        s.p(x + 3, 64, w - 6, 8, tone(c, -0.3)), s.g(x + 5, 65, w - 10, 6, sky.night > 0.35 ? "#ffcf80" : "#4a5e78", sky.night > 0.35 ? 230 : 0);
        if (q() < 0.5) for (let i = 0; i < w - 6; i += 1) s.p(x + 3 + i, 62, 1, 3, (i >> 2) % 2 ? "#e8e0d0" : ["#b83c48", "#3c7a5c", "#3c5a9c"][z % 3]!);
      }
      x += w + (q() < 0.2 ? 6 : 1);
    }
    // il selciato, ad archi
    const base = ["#8c8a92", "#a09484", "#8a929c"][z % 3]!;
    for (let y = 72; y < NEAR_H; y += 1) for (let x = 0; x < NEAR_W; x += 1) {
      const d = Math.hypot(x - CX, (y - CY) * 1.9);
      const r = Math.floor(d / 7);
      const a = Math.floor((Math.atan2((y - CY) * 1.9, x - CX) * (r + 2) * 7) / 9 + (r % 2) * 0.5);
      const edge = d % 7 < 1.1;
      s.dot(x, y, tone(base, (edge ? -0.24 : (grain(a, r, 4) - 0.5) * 0.18) + (y - 72) * 0.0012 + (r % 6 === 0 ? 0.1 : 0)));
    }
    s.p(0, 72, NEAR_W, 1, tone(base, -0.5)), s.p(0, 73, NEAR_W, 2, tone(base, 0.16));
    // aiuole, panchine, una fontana, i lampioni
    const fx = z % 2 ? 96 : 384;
    s.disc(fx, 100, 27, 9, tone(base, 0.24)), s.disc(fx, 99, 24, 7, "#3a7a98"), s.disc(fx, 98, 5, 2, tone(base, 0.3)), s.box(fx - 2, 82, 5, 16, tone(base, 0.3)), s.disc(fx, 82, 9, 3, tone(base, 0.34)), s.disc(fx, 81, 7, 2, "#5aa8c0");
    for (const x of [24, 456, fx < 240 ? 350 : 130]) { s.disc(x, 92, 13, 4, tone(base, 0.2)), s.disc(x, 91, 11, 3, "#4a3a2c"), s.cyl(x - 1, 74, 3, 17, "#6a4a34"); for (let i = 0; i < 90; i += 1) { const a = q() * 6.28; const r = q() ** 0.6; s.p(x + Math.cos(a) * r * 14, 64 + Math.sin(a) * r * 13, 3, 2, tone(v.weather === "neve" ? "#c8d8e4" : "#4a8a4c", 0.24 - Math.sin(a) * r * 0.3 - q() * 0.24)); } }
    for (const x of [60, 200, 280, 420]) s.p(x, 52, 2, 36, "#2a2e3a"), s.p(x - 2, 86, 6, 3, "#2a2e3a"), s.g(x - 2, 46, 6, 6, sky.night > 0.35 ? "#ffe8b0" : "#c8ccd0", sky.night > 0.35 ? 255 : 0), s.p(x - 3, 45, 8, 1, "#2a2e3a");
    for (const [x, y] of [[170, 86], [310, 86]] as const) s.p(x - 12, y - 6, 24, 2, "#9a6a40"), s.p(x - 12, y - 3, 24, 2, "#8a5a34"), s.p(x - 10, y - 1, 2, 4, "#2a2e3a"), s.p(x + 8, y - 1, 2, 4, "#2a2e3a");
    if (sky.night > 0.35) for (const x of [60, 200, 280, 420]) s.lamp(x, 92, 74, "#ffd890", 0.75, 0.6);
  } else {
    // a bordo: la parete, i finestrini, il corridoio lungo
    s.self = 0;
    const w = v.aboard === "treno" ? "#8a5a3c" : v.aboard === "nave" ? "#d8d4c4" : "#c8ccd4";
    if (v.aboard === "treno") s.wood(0, 0, NEAR_W, 74, w, { step: 16, vert: true, seed: 5 });
    else s.plaster(0, 0, NEAR_W, 74, w, 0.05, 7);
    s.box(0, 66, NEAR_W, 8, tone(w, -0.25));
    for (let x = 18; x < NEAR_W; x += 58) {
      if (v.aboard === "nave") s.disc(x + 18, 32, 17, 17, "#a8783c"), s.disc(x + 18, 32, 14, 14, "#22303c");
      else s.box(x, 14, 38, 40, v.aboard === "aereo" ? "#e8ecf0" : "#c8a070"), s.p(x + 3, 17, 32, 34, "#22303c");
    }
    for (let y = 74; y < NEAR_H; y += 1) for (let x = 0; x < NEAR_W; x += 1) {
      const m = v.aboard === "nave" ? tone("#a87c50", (Math.floor((x + (y - 74) * (x - CX) * 0.002) / 12) % 2 ? 0.06 : -0.06) + (grain(x >> 3, y, 3) - 0.5) * 0.08) : tone(v.aboard === "treno" ? "#7a3a3c" : "#4a5a7c", ((x + y) % 12 === 0 || (x - y + 480) % 12 === 0 ? 0.16 : 0) + (grain(x, y, 2) - 0.5) * 0.1);
      s.dot(x, y, m);
    }
    for (let i = 0; i < 8; i += 1) s.g(12 + i * 60, 3, 30, 3, "#fff0c8", 255);
    for (let i = 0; i < 8; i += 1) s.lamp(27 + i * 60, 10, 80, "#ffe8b8", 0.4);
  }
  s.ambient(sky.light, v.aboard ? 0.8 : sky.lightK * 0.96, sky.light, v.aboard ? 0.72 : sky.lightK * 0.84);
  s.lamp(CX, CY - 6, 60, "#7ae0ff", 0.24 + sky.night * 0.3, 0.6);
  s.develop(7);
  return { key, s, sky };
}
export const nearAt = (r: Pick<NearRow, "a" | "dist">): [number, number] => {
  const th = Math.PI * (0.06 + 0.88 * r.a);
  const d = 0.24 + (r.dist / 30) * 0.76;
  return [Math.round(CX - Math.cos(th) * d * 216), Math.round(CY - 12 - Math.sin(th) * d * 84)];
};
const POSE: Record<string, [Pose, Kit?]> = { auricolari: ["stand", { phones: true }], orologio: ["stand"], tastiera: ["sit"], tracciatore: ["stand", { bag: "#a8483c" }], bilancia: ["carry"], monopattino: ["stand"], cassa: ["guitar"], auto: ["phone"], peluche: ["carry"], collare: ["stand"], lampada: ["read"], macchinafoto: ["camera"], sigaretta: ["cup"], console: ["phone"] };
export function drawNear(g: G, v: NearScene, t: number, pick: string | null): Hit[] {
  const key = `${v.city}|${v.aboard}|${Math.floor(v.hour * 3)}|${v.weather}`;
  if (square?.key !== key) square = ground(v, key);
  const { s, sky } = square;
  s.begin();
  const o = s.self;
  if (v.aboard) for (let x = 18; x < NEAR_W; x += 58) for (let y = 17; y < 51; y += 1) for (let i = 3; i < 35; i += 1) {
    if (v.aboard === "nave" && (i - 18) ** 2 + (y - 32) ** 2 > 196) continue;
    const u = x + i + t * (v.aboard === "treno" ? 0.05 : 0.01);
    const h = v.aboard === "aereo" ? 6 + smooth(u, 3, 22, 4) * 12 : v.aboard === "nave" ? 14 : 10 + smooth(u, 3, 26, 4) * 14;
    s.dot(x + i, y, y > 51 - h ? (v.aboard === "nave" ? mix(sky.low, "#1c5a80", 0.6 + grain(Math.floor(u) >> 2, y, 3) * 0.3) : v.aboard === "aereo" ? mix(sky.low, "#ffffff", sky.night > 0.5 ? 0.14 : 0.6) : sky.near) : mix(sky.mid, sky.low, (y - 17) / 34));
  }
  else {
    // l'acqua della fontana, qualche passante sul fondo
    const fx = hash(`piazza:${v.city}`) % 2 ? 96 : 384;
    for (let i = 0; i < 16; i += 1) { const z = (t / 700 + i / 16) % 1; const d = i % 2 ? 1 : -1; s.dot(fx + d * (2 + z * 13), 76 - Math.sin(z * 3.14) * 9 + z * 20, "#d8f4ff"); }
    for (let i = 0; i < 5; i += 1) { const z = hash(`p${i}${v.city}`); const dir = z % 2 ? 1 : -1; const sp = 7 + (z % 6); const x = (((z % 500) + (dir * t * sp) / 1000) % 520 + 520) % 520 - 20; under(s, x, 84 + (i % 3)), person(s, x, 84 + (i % 3), null, { pose: "walk", frame: Math.floor((t * sp) / 1550), dir, seed: z % 37, dim: 0.12 }); }
  }
  // i cerchi della distanza, e l'onda che va
  s.self = 255;
  const el = (r: number, f: (x: number, y: number, a: number) => void) => { for (let a = 0.02; a < Math.PI - 0.02; a += 1 / (r + 8)) f(CX - Math.cos(a) * r, CY - 12 - Math.sin(a) * r * 0.389, a); };
  for (const r of [0.33, 0.66, 1]) el((0.24 + r * 0.76) * 216, (x, y, a) => Math.floor(a * 40) % 2 && s.veil(x, y, 2, 1, "#8af0ff", 0.4));
  const wave = (t / 2600) % 1;
  el(20 + wave * 210, (x, y) => (s.veil(x, y, 2, 1, "#c8fbff", 0.8 * (1 - wave)), s.veil(x, y + 1, 2, 1, "#5ad8ff", 0.4 * (1 - wave))));
  s.self = o;
  const hits: Hit[] = [];
  const at = v.rows.map((r) => ({ r, p: nearAt(r) })).sort((a, b) => a.p[1] - b.p[1]);
  // due nello stesso punto si scostano
  for (let k = 0; k < 4; k += 1) for (let i = 0; i < at.length; i += 1) for (let j = 0; j < i; j += 1) { const [p, q] = [at[i]!.p, at[j]!.p]; const d = p[0] - q[0]; if (Math.abs(d) < 31 && Math.abs(p[1] - q[1]) < 34) { const n = (32 - Math.abs(d)) / 2; const e = d < 0 ? -1 : 1; p[0] = Math.max(18, Math.min(NEAR_W - 18, Math.round(p[0] + e * n))), (q[0] = Math.max(18, Math.min(NEAR_W - 18, Math.round(q[0] - e * n)))); } }
  for (const { r, p: [x, y] } of at) {
    const z = hash(r.key);
    const dir = x < CX ? 1 : -1;
    const [pose, kit = {}] = POSE[r.kind] ?? ["stand"];
    under(s, x, y);
    if (r.job) s.box(x - 9, y - 11, 18, 11, "#8a6a44", 0.2), s.p(x - 9, y - 6, 18, 1, "#5a4028"), icon24(s, x - 12, y - 32, r.kind);
    else {
      if (pose === "sit") s.p(x - 10, y - 8, 20, 2, "#8a5a34"), s.p(x - 8, y - 6, 2, 6, "#2a2e3a"), s.p(x + 6, y - 6, 2, 6, "#2a2e3a");
      person(s, x, y, r.who, { pose, frame: Math.floor(t / 320) + (z % 4), dir, seed: z % 60, kit });
      if (r.kind === "collare") dog(s, x + dir * 10, y + 1, Math.floor(t / 400) % 2, dir, ["#b07a48", "#4a3c38", "#d8c8a8"][z % 3]!);
      if (r.kind === "monopattino") s.p(x + dir * 8, y - 18, 1, 16, "#c8d0dc"), s.p(x + dir * 8 - 3, y - 18, 7, 1, "#2a2e3a"), s.p(x + (dir > 0 ? -6 : -8), y - 3, 15, 2, "#4ac080"), s.disc(x - 6, y - 1, 2, 2, "#1a1c24"), s.disc(x + 8, y - 1, 2, 2, "#1a1c24");
    }
    hits.push({ id: r.key, x: x - 15, y: y - 60, w: 30, h: 62 });
  }
  // i fumetti degli aggeggi, sopra a tutti
  s.self = 255;
  for (const { r, p: [x, y] } of at) {
    if (r.job) continue;
    const d = Math.hypot(x - CX, (y - CY + 12) / 0.389) / 230;
    const ping = Math.abs(wave - d) < 0.07;
    const on = r.key === pick;
    const by = y - 62 + (Math.sin(t / 420 + x) > 0.4 ? 1 : 0);
    const c = on ? "#ffd23d" : r.paired ? "#5af0ff" : r.shut ? "#5a6072" : ping ? "#ffffff" : "#6a9ae8";
    s.g(x - 13, by, 27, 26, c), s.g(x - 14, by + 1, 29, 24, c), s.g(x - 13, by + 1, 27, 24, r.shut ? "#1c1e28" : "#141c34"), s.g(x - 2, by + 26, 5, 1, c), s.g(x - 1, by + 27, 3, 1, c), s.g(x, by + 28, 1, 1, c);
    icon24(s, x - 11, by + 1, r.kind);
    if (r.shut) for (let i = 0; i < 22; i += 1) s.dot(x - 10 + i, by + 2 + i, "#ff4a62");
    if (r.paired) s.g(x + 9, by - 2, 7, 7, "#0c101c"), s.g(x + 10, by - 1, 5, 5, "#5af0ff"), s.line(x + 11, by + 1, x + 12, by + 2, "#0c101c"), s.line(x + 12, by + 2, x + 14, by, "#0c101c");
  }
  s.self = o;
  // chi ascolta, col portatile sulle ginocchia
  under(s, CX, CY + 12, 12, 0.5);
  s.p(CX - 13, CY + 2, 26, 2, "#9a6a40"), s.p(CX - 13, CY + 4, 26, 1, "#6a4428"), s.p(CX - 11, CY + 5, 2, 8, "#2a2e3a"), s.p(CX + 9, CY + 5, 2, 8, "#2a2e3a");
  person(s, CX, CY + 12, null, { pose: "type", frame: Math.floor(t / 260), dir: 1, seed: 2000 + v.me * 7, kit: { phones: true } });
  if (v.weather === "pioggia" || v.weather === "temporale") { if (!v.aboard) for (let i = 0; i < 90; i += 1) { const z = hash(`r${i}`); const y = ((z % 300) + t / 3.4) % (NEAR_H + 20) - 10; const x = ((z >>> 9) % (NEAR_W + 40)) - y * 0.2; s.line(x, y, x - 1, y + 5, "#9ab0c8"); } }
  if (v.weather === "neve" && !v.aboard) for (let i = 0; i < 120; i += 1) { const z = hash(`n${i}`); s.dot((((z >>> 8) % NEAR_W) + Math.sin(t / 900 + i) * 5 + NEAR_W) % NEAR_W, ((z % 300) + t / (38 + (z % 30))) % NEAR_H, "#f4f8ff"); }
  s.flush(g);
  return hits;
}

// ------------------------------------------------------------------ la caccia: la città dall'alto
export const MAP_W = 480;
export const MAP_H = 270;
export const CELL = 36;
const MX = 24;
const MY = 9;
export const cellAt = (x: number, y: number): [number, number] | null => { const i = Math.floor((x - MX) / CELL); const j = Math.floor((y - MY) / CELL); return i >= 0 && j >= 0 && i < FOX_W && j < FOX_H ? [i, j] : null; };
let plan: { key: string; s: Pix } | null = null;
function streets(city: string, hour: number): Pix {
  const s = new Pix(MAP_W, MAP_H);
  const z = hash(`pianta:${city}`);
  const q = rnd(z);
  const sky = skyAt(hour, "sereno");
  const night = sky.night;
  s.p(0, 0, MAP_W, MAP_H, "#5a606c");
  for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) grain(x, y, 5) < 0.1 && s.dot(x, y, "#525864");
  const river = (y: number) => 60 + (z % 360) + Math.sin(y / 38 + z) * 26 + Math.sin(y / 90) * 20;
  const roofs = ["#a85a44", "#8a4c40", "#b88058", "#8a8c94", "#6a7484", "#a8a294", "#c0a880", "#7a8a80"];
  for (let j = -1; j <= FOX_H; j += 1) for (let i = -1; i <= FOX_W; i += 1) {
    const X = MX + i * CELL + 4;
    const Y = MY + j * CELL + 4;
    const S = CELL - 8;
    const wet = Math.abs(river(Y + S / 2) - (X + S / 2)) < 30;
    s.p(X - 1, Y - 1, S + 2, S + 2, "#9ca0a4");
    if (wet) continue;
    const k = q();
    if (k < 0.13) { s.p(X, Y, S, S, "#5a8a48"); for (let n = 0; n < 9; n += 1) { const a = X + 4 + q() * (S - 8); const b = Y + 4 + q() * (S - 8); s.disc(a + 1, b + 2, 4, 4, "#2c4a2c"), s.disc(a, b, 4, 4, "#3c7a3c"), s.disc(a - 1, b - 1, 2, 2, "#68a854"); } s.line(X, Y + S / 2, X + S - 1, Y + S / 3, "#c8b88c", 2); }
    else if (k < 0.18) { s.p(X, Y, S, S, "#b0a898"); for (let n = 0; n < S; n += 4) s.p(X + n, Y, 1, S, "#a09888"), s.p(X, Y + n, S, 1, "#a09888"); s.disc(X + S / 2, Y + S / 2, 6, 6, "#8a8478"), s.disc(X + S / 2, Y + S / 2, 4, 4, "#4a90a8"), s.disc(X + S / 2, Y + S / 2, 1, 1, "#e0f4ff"); }
    else {
      const parts: [number, number, number, number][] = k < 0.4 ? [[0, 0, S, S]] : k < 0.65 ? [[0, 0, S / 2 - 1, S], [S / 2 + 1, 0, S / 2 - 1, S]] : k < 0.85 ? [[0, 0, S, S / 2 - 1], [0, S / 2 + 1, S / 2 - 1, S / 2 - 1], [S / 2 + 1, S / 2 + 1, S / 2 - 1, S / 2 - 1]] : [[0, 0, S / 2 - 1, S / 2 - 1], [S / 2 + 1, 0, S / 2 - 1, S / 2 - 1], [0, S / 2 + 1, S / 2 - 1, S / 2 - 1], [S / 2 + 1, S / 2 + 1, S / 2 - 1, S / 2 - 1]];
      for (const [a, b, w, h] of parts) {
        const c = roofs[Math.floor(q() * 8)]!;
        const x = X + a;
        const y = Y + b;
        const up = 2 + Math.floor(q() * 4);
        s.p(x + 2, y + 2, w, h, "#2c303a"), s.p(x, y, w, h, tone(c, -0.4)), s.p(x, y - up + 2, w, h, c), s.p(x, y - up + 2, w, 1, tone(c, 0.3)), s.p(x, y - up + 2, 1, h, tone(c, 0.16)), s.p(x + w - 1, y - up + 2, 1, h, tone(c, -0.25));
        const g2 = Math.floor(q() * 5);
        if (g2 === 0) for (let n = 2; n < h - 2; n += 2) s.p(x + 1, y - up + 2 + n, w - 2, 1, tone(c, n < h / 2 ? 0.1 : -0.14));
        if (g2 === 1) s.box(x + w / 2 - 3, y - up + h / 2, 6, 5, "#a8acb4"), s.p(x + w / 2 - 2, y - up + h / 2 + 1, 2, 2, "#4a505c");
        if (g2 === 2 && w > 14) s.p(x + 3, y - up + 5, w - 6, h - 6, tone(c, -0.45)), s.p(x + 4, y - up + 6, w - 8, h - 8, "#7a9a68");
        if (g2 === 3) s.disc(x + w / 2, y - up + h / 2, 3, 3, "#7a5a3c"), s.disc(x + w / 2 - 1, y - up + h / 2 - 1, 2, 2, "#b08a5c");
        if (g2 === 4) for (let n = 0; n < 2; n += 1) s.p(x + 3 + n * 5, y - up + 5, 3, 3, "#d8ecf4");
        if (night > 0.4) for (let n = 0; n < w; n += 3) q() < 0.4 && s.g(x + n, y + h - 1, 1, 1, "#ffd27a", 255);
      }
    }
  }
  for (let y = 0; y < MAP_H; y += 1) { const r = river(y); for (let x = Math.round(r - 25); x < r + 25; x += 1) { const e = Math.abs(x - r); s.dot(x, y, e > 22 ? "#a8a498" : e > 21 ? "#5a5a5c" : tone("#2f6a8c", (smooth(x, y * 2, 9, 3) - 0.5) * 0.3 - (e > 18 ? 0.14 : 0))); } }
  for (let j = 1; j < FOX_H; j += 2) { const Y = MY + j * CELL; const r = river(Y); s.p(r - 27, Y - 4, 54, 9, "#8a8c94"), s.p(r - 27, Y - 4, 54, 1, "#c8ccd0"), s.p(r - 27, Y + 4, 54, 1, "#4a4c54"), s.p(r - 27, Y, 54, 1, "#c8c4b0"); }
  for (let i = 0; i <= FOX_W; i += 1) for (let y = 2; y < MAP_H; y += 8) { const X = MX + i * CELL; Math.abs(river(y) - X) > 28 && s.p(X, y, 1, 3, "#a8a894"); }
  s.ambient(sky.light, 0.36 + sky.lightK * 0.5);
  if (night > 0.4) for (let j = 0; j <= FOX_H; j += 1) for (let i = 0; i <= FOX_W; i += 1) s.lamp(MX + i * CELL, MY + j * CELL, 26, "#ffcf88", 0.7);
  s.develop(6);
  return s;
}
const CONES = ["#ff5ad0", "#5ae8ff", "#ffd23d", "#7aff8a", "#ff8a4a", "#b89aff"];
const cones = new Map<string, Uint8Array>();
/** Il cono di un rilevamento, punto per punto: 1 dentro, 2 sul bordo. Si calcola una volta sola. */
function cone(px: number, py: number, deg: number, err: number): Uint8Array {
  const k = `${px},${py},${deg},${err}`;
  let m = cones.get(k);
  if (m) return m;
  if (cones.size > 12) cones.clear();
  m = new Uint8Array(MAP_W * MAP_H);
  for (let y = 0, i = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1, i += 1) {
    const dx = x - px;
    const dy = py - y;
    const d = Math.hypot(dx, dy);
    if (d < 9) continue;
    const off = Math.abs((((Math.atan2(dx, dy) * 180) / Math.PI - deg + 540) % 360) - 180);
    if (off <= err) m[i] = 1;
    else if ((off - err) * d < 50 && bayer(x, y) > 0) m[i] = 2;
  }
  cones.set(k, m);
  return m;
}
export function drawFox(g: G, city: string, hour: number, f: FoxView | null, t: number, cursor: [number, number] | null, busy: string): Hit[] {
  const key = `${city}|${Math.floor(hour * 2)}`;
  if (plan?.key !== key) plan = { key, s: streets(city, hour) };
  const { s } = plan;
  s.begin();
  const mid = (i: number, j: number): [number, number] => [MX + i * CELL + CELL / 2, MY + j * CELL + CELL / 2];
  // le macchine
  for (let i = 0; i < 16; i += 1) { const z = hash(`m${i}${city}`); const h = i % 2; const lane = h ? MY + (1 + (z % (FOX_H - 1))) * CELL : MX + (1 + (z % (FOX_W - 1))) * CELL; const L = h ? MAP_W : MAP_H; const d = z % 4 < 2 ? 1 : -1; const u = ((((z >>> 4) % L) + (d * t) / (34 + (z % 30))) % L + L) % L; h ? s.p(u, lane + d * 2 - 1, 4, 2, ["#e8c040", "#c84848", "#e8ecf4", "#4a78b8"][z % 4]!) : s.p(lane - d * 2, u, 2, 4, ["#e8c040", "#c84848", "#e8ecf4", "#4a78b8"][z % 4]!); }
  const o = s.self;
  if (!f) { for (let i = 0; i < s.out.length; i += 1) { const c = s.out[i]!; s.out[i] = ((c >> 17) & 0x7f) << 16 | (((c >> 9) & 0x7f) << 8) | (((c & 255) >> 1) + 14); } }
  else {
    // ogni rilevamento è un cono: dove si incrociano, lì
    for (const [n, x] of f.fixes.entries()) {
      const c = CONES[n % 6]!;
      const m = cone(...mid(x.x, x.y), x.deg, x.err);
      for (let i = 0; i < m.length; i += 1) if (m[i] === 1) s.beam(i % MAP_W, (i / MAP_W) | 0, c, 0.26); else if (m[i] === 2) s.dot(i % MAP_W, (i / MAP_W) | 0, c);
    }
    s.self = 255;
    for (const [n, x] of f.fixes.entries()) { const [px, py] = mid(x.x, x.y); const c = CONES[n % 6]!; s.disc(px, py, 8, 8, "#0c101c"), s.ring(px, py, 8, 8, c), s.line(px, py + 4, px, py - 2, "#e8ecf4"), s.p(px - 4, py - 3, 9, 1, "#e8ecf4"), s.p(px - 2, py, 5, 1, "#e8ecf4"), s.dot(px, py - 4, c); }
    if (f.over) {
      const [gx, gy] = mid(f.over.gx, f.over.gy);
      const [px, py] = mid(f.over.x, f.over.y);
      for (let r = 1; r < 4; r += 1) s.ring(px, py, ((t / 40 + r * 10) % 34) + 4, ((t / 40 + r * 10) % 34) + 4, "#ff4a62");
      s.line(gx, gy, px, py, "#ffffff"), s.disc(gx, gy, 5, 5, "#0c101c"), s.disc(gx, gy, 3, 3, "#ffffff");
      // la volpe, col muso
      s.g(px - 7, py - 6, 15, 12, "#0c101c"), s.g(px - 5, py - 4, 11, 6, "#e87a30"), s.g(px - 6, py - 7, 3, 4, "#e87a30"), s.g(px + 4, py - 7, 3, 4, "#e87a30"), s.g(px - 3, py + 1, 7, 3, "#f8f0e0"), s.g(px, py + 3, 1, 2, "#1a1210"), s.g(px - 3, py - 2, 2, 2, "#1a1210"), s.g(px + 2, py - 2, 2, 2, "#1a1210");
    } else if (cursor) {
      const [i, j] = cursor;
      const X = MX + i * CELL;
      const Y = MY + j * CELL;
      const c = busy === "cerca" ? "#ff4a62" : "#ffffff";
      const k = Math.sin(t / 200) > 0 ? 1 : 0;
      for (const [a, b, w, h] of [[0, 0, 9, 2], [0, 0, 2, 9], [CELL - 9, 0, 9, 2], [CELL - 2, 0, 2, 9], [0, CELL - 2, 9, 2], [0, CELL - 9, 2, 9], [CELL - 9, CELL - 2, 9, 2], [CELL - 2, CELL - 9, 2, 9]] as const) s.g(X + a + (a ? -k : k), Y + b + (b ? -k : k), w, h, c);
    }
    s.self = o;
  }
  // la cornice della carta, con le lettere e i numeri
  s.self = 255;
  for (const [x, y, w, h] of [[0, 0, MAP_W, MY], [0, MAP_H - MY, MAP_W, MY], [0, 0, MX, MAP_H], [MAP_W - MX, 0, MX, MAP_H]] as const) s.p(x, y, w, h, "#e4d8b8");
  s.p(MX - 1, MY - 1, FOX_W * CELL + 2, 1, "#5a4a34"), s.p(MX - 1, MY + FOX_H * CELL, FOX_W * CELL + 2, 1, "#5a4a34"), s.p(MX - 1, MY - 1, 1, FOX_H * CELL + 2, "#5a4a34"), s.p(MX + FOX_W * CELL, MY - 1, 1, FOX_H * CELL + 2, "#5a4a34");
  for (let i = 0; i < FOX_W; i += 1) write(s, MX + i * CELL + 17, 2, "ABCDEFGHIJKL"[i]!, "#8a3a2c"), write(s, MX + i * CELL + 17, MAP_H - 7, "ABCDEFGHIJKL"[i]!, "#8a3a2c");
  for (let j = 0; j < FOX_H; j += 1) write(s, 11, MY + j * CELL + 15, `${j + 1}`, "#8a3a2c"), write(s, MAP_W - 14, MY + j * CELL + 15, `${j + 1}`, "#8a3a2c");
  s.self = o;
  s.flush(g);
  return [{ id: "map", x: MX, y: MY, w: FOX_W * CELL, h: FOX_H * CELL }];
}

// ------------------------------------------------------------------ l'immagine da ricomporre
export const RASTER_W = 200;
export const RASTER_H = 108;
/** I puntini in fila, mandati a capo ogni `w`: se la misura è giusta, si vede. */
export function drawRaster(g: G, bits: string, w: number, skin: string, t: number) {
  const s = new Pix(RASTER_W, RASTER_H);
  const c = SKIN[skin] ?? SKIN.fosforo!;
  s.live = true, s.self = 255;
  s.p(0, 0, RASTER_W, RASTER_H, "#1a1c24"), s.p(4, 4, RASTER_W - 8, RASTER_H - 8, c[0]!);
  const cw = 4;
  const x0 = Math.floor((RASTER_W - w * cw) / 2);
  const beam = Math.floor((t / 26) % (PIC_H + 6));
  for (let i = 0; i < bits.length; i += 1) {
    const y = Math.floor(i / w);
    if (y >= PIC_H) break;
    const X = x0 + (i % w) * cw;
    const Y = 14 + y * 4;
    if (X < 4 || X > RASTER_W - 8) continue;
    const on = bits[i] === "1";
    if (on) s.p(X, Y, 4, 3, c[y === beam ? 11 : 8]!), s.p(X, Y + 3, 4, 1, c[5]!);
    else if (y === beam) s.p(X, Y, 4, 3, c[2]!);
  }
  for (let y = 5; y < RASTER_H - 5; y += 2) s.veil(4, y, RASTER_W - 8, 1, "#000000", 0.12);
  s.p(x0 - 1, 9, 1, RASTER_H - 18, c[4]!), s.p(x0 + w * cw, 9, 1, RASTER_H - 18, c[4]!);
  for (const [x, y] of [[4, 4], [RASTER_W - 5, 4], [4, RASTER_H - 5], [RASTER_W - 5, RASTER_H - 5]] as const) s.p(x, y, 1, 1, "#1a1c24");
  s.flush(g);
}
/** Un disegnino a un colore, per l'album e per le risposte. */
export function drawBits(g: G, art: string[], skin: string) {
  const c = SKIN[skin] ?? SKIN.fosforo!;
  const s = new Pix(28, 24);
  s.live = true, s.self = 255;
  s.p(0, 0, 28, 24, c[0]!);
  art.forEach((r, y) => [...r].forEach((q, x) => (q === "#" ? s.dot(x + 2, y + 2, c[y % 2 ? 9 : 8]!) : s.dot(x + 2, y + 2, c[1]!))));
  s.flush(g);
}

// ------------------------------------------------------------------ le cartoline QSL
export const QSL_W = 120;
export const QSL_H = 80;
export function drawQsl(g: G, city: string) {
  const s = new Pix(QSL_W, QSL_H);
  s.live = true, s.self = 255;
  const z = hash(`qsl:${city}`);
  const [a, b, c] = ([["#1c4a7c", "#6ab0d8", "#f0d060"], ["#7c2c3c", "#e89858", "#f8ecc8"], ["#1c5a4a", "#8ac890", "#f8e8a0"], ["#3a2c6c", "#c878b8", "#ffe0b0"], ["#2c3440", "#90a4b8", "#ff8a4a"], ["#6a4a1c", "#e8c070", "#f8f4e0"], ["#0c3c5c", "#f09870", "#ffe8c0"]] as const)[z % 7]!;
  const B = 62;
  s.p(0, 0, QSL_W, QSL_H, "#f0e8d4"), s.fade(3, 3, QSL_W - 6, B - 3, a, b, 5);
  const kind = (z >>> 4) % 4;
  if (kind === 0) for (let i = 0; i < 14; i += 1) { const d = (i / 14) * Math.PI; for (let r = 10; r < 90; r += 1) { const x = Math.round(30 + Math.cos(d) * r); const y = Math.round(B - Math.sin(d) * r); x > 2 && x < QSL_W - 3 && y > 2 && y < B && (x + y) % 2 && s.dot(x, y, mix(b, c, 0.5)); } }
  if (kind === 1) s.disc(24 + (z % 60), 24, 11, 11, c), s.disc(24 + (z % 60), 24, 8, 8, tone(c, 0.12));
  if (kind === 2) for (let i = 0; i < 40; i += 1) s.dot(4 + ((z >>> 3) * (i + 1) * 7) % 112, 4 + ((z >>> 5) * (i + 3) * 5) % 34, i % 5 ? mix(a, c, 0.6) : c);
  if (kind === 3) for (let i = 0; i < 4; i += 1) { const x = 10 + i * 27; const y = 12 + ((z >>> i) % 16); s.p(x, y, 16, 2, mix(b, "#ffffff", 0.5)), s.p(x + 4, y - 2, 9, 2, mix(b, "#ffffff", 0.6)), s.p(x - 4, y + 2, 24, 1, mix(b, "#ffffff", 0.35)); }
  townOf(city).far(s, 48 + ((z >>> 7) % 12), B, mix(a, "#0a1020", 0.35), true);
  for (let x = 3; x < QSL_W - 3; x += 1) { const h = 2 + Math.round(smooth(x, 3, 11, z) * 5); s.p(x, B - h, 1, h, mix(a, "#0a1020", 0.6)); }
  s.p(0, 0, QSL_W, 3, "#f0e8d4"), s.p(0, 0, 3, QSL_H, "#f0e8d4"), s.p(QSL_W - 3, 0, 3, QSL_H, "#f0e8d4");
  // l'antenna che trasmette
  const X = 100;
  s.line(X - 8, B, X, 30, "#e8ecf4"), s.line(X + 8, B, X, 30, "#e8ecf4"); for (let i = 0; i < 5; i += 1) s.line(X - 7 + i * 1.3, B - 5 - i * 5, X + 7 - i * 1.3, B - 5 - i * 5, "#c8ccd8"); s.p(X, 23, 1, 8, "#ffffff"), s.dot(X, 22, c);
  for (const r of [6, 9, 12]) for (let k = -0.8; k <= 0.8; k += 0.1) s.dot(X + Math.cos(k) * r, 23 + Math.sin(k) * r, c), s.dot(X - Math.cos(k) * r, 23 + Math.sin(k) * r, c);
  // la fascia col nominativo
  s.p(0, B, QSL_W, QSL_H - B, "#f0e8d4"), s.p(3, B, QSL_W - 6, 1, c);
  const call = `${"AEIKLNOPSUVXYZ"[z % 14]}${(z >>> 5) % 10}${String.fromCharCode(65 + ((z >>> 9) % 26))}${String.fromCharCode(65 + ((z >>> 14) % 26))}`;
  const name = signOf(city).slice(0, 18);
  write(s, 5, 65, call, "#b83c48"), write(s, Math.max(26, QSL_W - 6 - wordW(name)), 65, name, "#3a3440");
  write(s, 5, 73, "73", tone(a, -0.1)), s.p(18, 74, 52, 1, "#b8ac90"), s.p(18, 77, 36, 1, "#b8ac90"), s.p(QSL_W - 19, 71, 13, 7, tone(b, -0.1)), s.p(QSL_W - 18, 72, 11, 5, c), s.p(QSL_W - 15, 73, 5, 3, a);
  s.flush(g);
}
void EMPTY, void PRINT_H, void ICON;
