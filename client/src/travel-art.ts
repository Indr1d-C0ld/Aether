// La scena del viaggio, 480 × 270: il cielo, il paesaggio che scorre, il mezzo visto in sezione con chi c'è a bordo, e quello
// che passa davanti. Il tempo è quello del server: la stessa partenza, vista da due schermi, è allo stesso chilometro.
import type { Face, Weather } from "../../shared/crowd.ts";
import { nearLand, type Kind, type Style, type TripView } from "../../shared/travel.ts";
import { EMPTY } from "./figure.ts";
import { person, under } from "./folk-art.ts";
import { Pix, bayer, grain, hash, mix, skyAt, smooth, snap, tone, type Sky } from "./pix.ts";
import type { Hit } from "./street-art.ts";
import { buildCar, type Car, type Rider } from "./travel-cars.ts";
import { CH, HALL, HZ, RAIL, RATIO, TH, TW, landAt, platformFolk, setBudget, stationsOf, tile, worksAt, type LayerId, type View, type Way } from "./travel-land.ts";
import { SIGHT_ART } from "./travel-sights.ts";
import { townOf } from "./towns-art.ts";

export { TH, TW };
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export type SceneView = {
  kind: Kind; style: Style; cls: "seconda" | "prima" | "senza"; city: string; hour: number; at: number; weather: Weather; trip: TripView | null;
  me: number; pick: string | null; line: string;
  /** solo quello che si vede dal vetro, senza il mezzo: è la vista di chi fotografa */
  pane?: boolean;
};
const SPEED: Record<Kind, number> = { treno: 170, nave: 46, aereo: 260 };
const EASE: Record<Kind, number> = { treno: 9, nave: 12, aereo: 15 };

// ------------------------------------------------------------------ dove siamo
const run = (t: number, T: number, V: number, a: number) => (t <= 0 ? 0 : t >= T ? V * (T - a) : t < a ? (V * t * t) / (2 * a) : t < T - a ? V * (t - a / 2) : V * (T - a) - (V * (T - t) ** 2) / (2 * a));
const smoothstep = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
function wayOf(v: SceneView): Way {
  if (!v.trip) return { seed: hash(v.city) % 9973, tracts: [{ s0: 0, s1: 60_000, lands: [v.kind === "nave" ? "mare" : nearLand(v.city)], from: v.city, to: "@" }] };
  let s0 = 0;
  const tracts = v.trip.legs.map((l) => { const T = (l.arr - l.dep) / 1000; const s1 = s0 + run(T, T, SPEED[v.kind], Math.min(EASE[v.kind], T / 3)); const q = { s0, s1, lands: l.lands, from: l.from, to: l.to }; s0 = s1; return q; });
  return { seed: v.trip.seed, tracts };
}
function whereAt(v: SceneView, w: Way, now: number) {
  if (!v.trip) return { S: 0, speed: 0, alt: 0, leg: 0, f: 0 };
  const { legs } = v.trip;
  let i = legs.findIndex((l) => now < l.arr);
  if (i < 0) i = legs.length - 1;
  const l = legs[i]!;
  const T = (l.arr - l.dep) / 1000;
  const t = (now - l.dep) / 1000;
  const a = Math.min(EASE[v.kind], T / 3);
  const V = SPEED[v.kind];
  const S = w.tracts[i]!.s0 + run(t, T, V, a);
  const speed = t <= 0 || t >= T ? 0 : Math.min(1, t / a, (T - t) / a);
  const alt = v.kind === "aereo" ? Math.min(smoothstep((t - 9) / 20), smoothstep((T - t - 9) / 20)) : 0;
  return { S, speed, alt, leg: i, f: Math.max(0, Math.min(1, t / T)) };
}
/** Che ora è dove si sta passando: viaggiando verso est il sole corre. */
function hourNow(v: SceneView, now: number) {
  const x = (at: number) => {
    const t = v.trip;
    if (!t) return 0;
    const l = t.legs.find((q) => at < q.arr) ?? t.legs.at(-1)!;
    let d = l.x1 - l.x0;
    if (Math.abs(d) > 160) d -= Math.sign(d) * 320;
    return l.x0 + d * Math.max(0, Math.min(1, (at - l.dep) / (l.arr - l.dep)));
  };
  let d = x(now) - x(v.at);
  if (Math.abs(d) > 160) d -= Math.sign(d) * 320;
  return (((v.hour + (d * 24) / 320 + (now - v.at) / 3600_000) % 24) + 24) % 24;
}

// ------------------------------------------------------------------ il cielo
type Dome = { key: string; rows: Uint32Array; h: number; sun: { x: number; y: number; moon: boolean } | null };
let dome: Dome | null = null;
const DOME_H = 360;
export const sunAt = (h: number) => {
  if (h > 5.6 && h < 18.9) { const k = (h - 5.6) / 13.3; return { x: 40 + k * 400, y: 118 - Math.sin(k * 3.1416) * 92, moon: false }; }
  const k = ((h + 24 - 19) % 24) / 10.4;
  return k <= 1 ? { x: 50 + k * 380, y: 104 - Math.sin(k * 3.1416) * 74, moon: true } : null;
};
function skyDome(sky: Sky, hour: number, weather: string): Dome {
  const key = `${Math.round(hour * 12)}|${weather}`;
  if (dome?.key === key) return dome;
  const rows = new Uint32Array(TW * DOME_H);
  const sun = sunAt(hour);
  const clear = !sky.grey || weather === "nuvole";
  const warm = mix(sky.low, "#fff4d0", 0.6);
  for (let y = 0; y < DOME_H; y += 1)
    for (let x = 0; x < TW; x += 1) {
      const k = Math.min(1, y / HZ);
      const d = bayer(x, y) / 11;
      const kk = Math.max(0, Math.min(1, Math.floor((k + d) * 11) / 11));
      let c = kk < 0.55 ? mix(sky.top, sky.mid, kk / 0.55) : mix(sky.mid, sky.low, (kk - 0.55) / 0.45);
      if (sun && clear) {
        const r = Math.hypot(x - sun.x, (y - sun.y) * 1.1);
        const R = sun.moon ? 6 : 8;
        if (r <= R) {
          const crater = sun.moon && (Math.hypot(x - sun.x - 2, y - sun.y + 1) < 1.8 || Math.hypot(x - sun.x + 2, y - sun.y - 2.4) < 1.3);
          c = sun.moon ? (crater ? 0xb8c0d8 : 0xf0f2fa) : r > R - 1.4 ? 0xffe9a8 : 0xfffbe8;
        } else if (r < (sun.moon ? 34 : 58)) {
          // l'alone è luce che si somma al cielo: non lo ingrigisce
          const q = Math.max(0, Math.floor(((1 - r / (sun.moon ? 34 : 58)) ** 1.6 + d * 0.8) * 7) / 7) * (sun.moon ? 0.3 : 0.6);
          const g = sun.moon ? 0x8a9ad8 : warm;
          const m = (b: number) => Math.min(255, ((c >> b) & 255) + ((g >> b) & 255) * q * (1 - ((c >> b) & 255) / 330));
          c = (m(16) << 16) | (m(8) << 8) | m(0);
        }
      }
      rows[y * TW + x] = snap(c >> 16, (c >> 8) & 255, c & 255);
    }
  return (dome = { key, rows, h: DOME_H, sun: clear ? sun : null });
}

// ------------------------------------------------------------------ l'acqua
const NN = 128;
const NOISE = (() => {
  const o = new Float32Array(NN * NN);
  for (const [cell, amp, k] of [[16, 0.55, 1], [8, 0.3, 2], [4, 0.15, 3]] as const)
    for (let y = 0; y < NN; y += 1)
      for (let x = 0; x < NN; x += 1) {
        const n = NN / cell;
        const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
        const f = (x / cell - i) ** 2 * (3 - 2 * (x / cell - i));
        const g = (y / cell - j) ** 2 * (3 - 2 * (y / cell - j));
        const q = (a: number, b: number) => grain(a % n, b % n, k + 90);
        o[y * NN + x]! += amp * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g);
      }
  return o;
})();
/** Le onde da y0 a y1: fitte e lente all'orizzonte, larghe e veloci sotto la prua. */
function sea(out: Uint32Array, y0: number, y1: number, S: number, t: number, sky: Sky, sun: Dome["sun"], calm = 1, deep = "#123e64") {
  const night = sky.night;
  const dk = mix(deep, "#070d24", night * 0.72);
  for (let y = y0; y < y1; y += 1) {
    const d = (y - HZ) / (TH - HZ);
    const base = mix(mix(sky.low, "#3a86ac", 0.55 - night * 0.2), dk, Math.min(1, 0.2 + d * 0.95));
    const ramp = [tone(base, -0.26), tone(base, -0.12), base, mix(base, sky.low, 0.24), mix(base, sky.low, 0.5), mix(base, "#ffffff", night > 0.5 ? 0.4 : 0.72)].map((c) => snap(c >> 16, (c >> 8) & 255, c & 255));
    const glow = sun ? mix(sky.low, sun.moon ? "#dfe6ff" : "#fff0b8", 0.7) : 0;
    const gl = sun ? snap(glow >> 16, (glow >> 8) & 255, glow & 255) : 0;
    const sc = 1 / (0.35 + d * 1.5);
    const r = 0.02 + d * d * 0.9 + d * 0.1;
    const X0 = (S * r) * sc;
    const v = Math.floor(y * sc * 2.6 + t / 900) & 127;
    const v2 = Math.floor(y * sc * 2 - t / 1300 + 60) & 127;
    for (let x = 0; x < TW; x += 1) {
      const a = NOISE[v * NN + (Math.floor(x * sc + X0 + t / 260) & 127)]!;
      const b = NOISE[v2 * NN + (Math.floor(x * sc * 0.7 + X0 * 0.7 - t / 420) & 127)]!;
      const z = (a + b - 1) * 2.1 * calm + 0.46 + bayer(x, y) * 0.1;
      const l = z < 0.16 ? 0 : z < 0.38 ? 1 : z < 0.62 ? 2 : z < 0.8 ? 3 : z < 0.985 ? 4 : 5;
      out[y * TW + x] = sun && l >= 3 && Math.abs(x - sun.x) < 7 + d * 34 + z * 8 ? gl : ramp[l]!;
    }
  }
}

// ------------------------------------------------------------------ la scena
let pix: Pix | null = null;
let last: { seed: number; S: number; h: number } | null = null;
let car: { key: string; car: Car; mask: Uint8Array } | null = null;
/** Il volto di chi gioca non è di nessun abitante: viene dall'aspetto scelto allo specchio. */
const meSeed = (look: number) => 2000 + look * 7;

function lay(s: Pix, id: LayerId, S: number, v: View, dy = 0, from = 0, to = TH) {
  const off = Math.round(S * RATIO[id]) - TW / 2;
  const { out } = s;
  const [k0, k1] = [Math.floor(off / CH), Math.floor((off + TW - 1) / CH)];
  for (let k = k0; k <= k1; k += 1) {
    const q = tile(id, k, v);
    if (!q) continue;
    const X = k * CH - off;
    const [a, b] = [Math.max(0, -X), Math.min(CH, TW - X)];
    for (let y = Math.max(0, from - q.y0 - dy); y < q.h; y += 1) {
      const Y = y + q.y0 + dy;
      if (Y >= to) break;
      if (Y < 0) continue;
      for (let x = a, i = y * CH + a, o = Y * TW + X + a; x < b; x += 1, i += 1, o += 1) if (q.a[i] !== EMPTY) out[o] = q.a[i]!;
    }
  }
  return k1 + 1;
}

export function drawTrip(g: G, v: SceneView, now: number): Hit[] {
  const s = (pix ??= new Pix(TW, TH));
  const w = wayOf(v);
  const p = whereAt(v, w, now);
  const hour = hourNow(v, now);
  const l = v.trip?.legs[p.leg];
  const weather = l ? (p.f < 0.5 ? l.sky : l.sky1) : v.weather;
  const sky = skyAt(hour, weather);
  const river = v.kind === "nave" && ["fiume", "giungla", "risaie", "campi", "colline"].includes(landAt(w, p.S));
  const view: View = { way: w, sky, weather, hour, kind: v.kind, river, wire: v.style === "epoca" || v.style === "coloniale" || v.style === "russo" ? "fili" : "catenaria" };
  const stop = stationsOf(w).filter((q) => q.city !== "@").sort((a, b) => Math.abs(a.S - p.S) - Math.abs(b.S - p.S))[0]!;
  const near = p.S - stop.S; // quanti pixel dalla stazione più vicina
  const hits: Hit[] = [];

  // ---- il mezzo si dipinge quando cambia qualcosa
  const ck = `${v.style}|${v.cls}|${Math.round(hour * 3)}|${weather}|${v.line}`;
  const fresh = !last || last.seed !== w.seed || Math.abs(last.S - p.S) > 900 || Math.abs(last.h - hour) > 1;
  last = { seed: w.seed, S: p.S, h: hour };
  if (!v.pane && car?.key !== ck) {
    s.live = false;
    s.self = 0;
    s.depth = 0;
    s.a.fill(EMPTY), s.e.fill(0), s.z.fill(0);
    const c = buildCar(s, { kind: v.kind, style: v.style, first: v.cls === "prima", sky, weather, line: v.line, hour });
    const mask = new Uint8Array(TW * TH);
    for (let i = 0; i < mask.length; i += 1) mask[i] = s.a[i] === EMPTY ? 0 : 1;
    s.develop();
    car = { key: ck, car: c, mask };
  }
  // ---- fuori
  setBudget(fresh ? 40 : 1);
  s.live = true;
  s.self = 0;
  const { out } = s;
  const D = skyDome(sky, hour, weather);
  const lift = Math.round(p.alt * 168);
  for (let y = 0; y < TH; y += 1) { const r = Math.max(0, Math.min(D.h - 1, Math.round(y + lift * 0.13))) * TW; out.set(D.rows.subarray(r, r + TW), y * TW); }
  if (sky.night > 0.35 && !sky.grey) for (let k = 0; k < 150; k += 1) { const x = Math.floor(grain(k, 1, 77) * TW); const y = Math.floor(grain(k, 2, 77) ** 1.4 * (HZ - 14 - lift * 0.13)); const z = grain(k, 3, 77); if (Math.sin(now / (700 + z * 900) + k) > -0.7 && z < sky.night) (s.self = 255), s.dot(x, y, z > 0.86 ? "#ffffff" : z > 0.6 ? "#c8d4ff" : "#7a86c0"), z > 0.93 && (s.dot(x + 1, y, "#8a96d0"), s.dot(x - 1, y, "#8a96d0"), s.dot(x, y + 1, "#8a96d0"), s.dot(x, y - 1, "#8a96d0")); }
  s.self = 0;
  const drift = p.S + now / 90;
  lay(s, "nubi", drift % 1e7, view, -Math.round(lift * 0.16), 0, TH);
  const sight = v.trip?.sight;
  const see = sight && now >= sight.at && now < sight.until ? SIGHT_ART[sight.id] : null;
  const sx = see ? Math.round(TW + see.w / 2 - ((now - sight!.at) / (sight!.until - sight!.at)) * (TW + see.w)) : 0;
  const showSight = (at: string) => {
    if (!see || see.at !== at) return;
    const { y } = see;
    see.draw(s, sx, y, now, sky);
    hits.push({ id: "look", x: Math.max(0, sx - see.w / 2 - 4), y: Math.max(0, y - see.h - 4), w: see.w + 8, h: see.h + 8 });
  };
  showSight("cielo");
  const prof = () => {
    // il profilo della città, che cresce all'orizzonte
    const x = Math.round((stop.S - p.S) * 0.034) + TW / 2;
    if (x < -120 || x > TW + 120) return;
    const c = mix(sky.far, sky.low, 0.26);
    s.self = 255;
    townOf(stop.city).far(s, x, HZ + 4 + lift, sky.night > 0.3 ? mix(c, "#c09070", 0.14) : c, sky.night > 0.3);
    s.self = 0;
  };
  if (v.kind === "treno") {
    lay(s, "far", p.S, view), showSight("lontano"), prof(), sea(out, HZ, RAIL, p.S * 0.12, now, sky, D.sun, 0.8), lay(s, "mid", p.S, view), showSight("mezzo"), showSight("vicino"), lay(s, "near", p.S, view);
    lay(s, "strada", p.S, view, 0, 0, RAIL - 1);
    lay(s, "strada", p.S, view, 0, RAIL - 1, TH);
  } else if (v.kind === "nave") {
    lay(s, "far", p.S, view), showSight("lontano"), prof();
    if (river) lay(s, "mid", p.S, view), showSight("mezzo"), lay(s, "near", p.S, view, 0, 0, 174), sea(out, 174, TH, p.S, now, sky, D.sun, 0.7, "#2c5a50"), showSight("vicino"), showSight("mare");
    else sea(out, HZ, TH, p.S, now, sky, D.sun, weather === "temporale" || weather === "vento" ? 1.3 : 1), lay(s, "mid", p.S, view), showSight("mezzo"), showSight("mare"), showSight("vicino");
    lay(s, "porto", p.S, view);
  } else {
    if (lift < 160) lay(s, "far", p.S, view, lift), prof(), lay(s, "mid", p.S, view, Math.round(lift * 1.15)), lay(s, "near", p.S, view, Math.round(lift * 1.3)), lay(s, "scalo", p.S, view, Math.round(lift * 1.3));
    if (lift > 30) below(s, view, p.S, lift, now);
    if (lift < 130) lay(s, "pista", p.S, view, lift * 2);
    showSight("lontano"), showSight("mezzo"), showSight("vicino"), showSight("mare");
  }
  const dark = v.kind === "treno" && tunnel(s, w, p.S, now);
  storm(s, weather, now, p.speed, dark ? null : sky);

  if (v.pane) { s.live = false; s.flush(g); return hits; }

  // ---- il mezzo
  const { car: C, mask } = car!;
  const jolt = v.kind === "treno" ? (p.speed > 0.2 && Math.sin(p.S / 61) > 0.93 ? 1 : 0) : v.kind === "nave" ? Math.round(Math.sin(now / 1900) * 1.2) : p.alt > 0.2 ? Math.round(Math.sin(now / 2600) * 1.6) : 0;
  const { base } = s;
  for (let y = 0; y < TH; y += 1) { const Y = y + jolt; if (Y < 0 || Y >= TH) continue; for (let x = 0, i = y * TW, o = Y * TW; x < TW; x += 1, i += 1, o += 1) if (mask[i]) out[o] = base[i]!; }
  for (const q of C.glass) s.veil(q.x, q.y + jolt, q.w, q.h, sky.night > 0.4 ? "#2a3050" : "#cfe4f0", sky.night > 0.4 ? 0.22 : 0.1);
  const env = { now, S: p.S, speed: p.speed, alt: p.alt, jolt, sky, dark: Boolean(dark), next: l?.to ?? v.city, weather };
  for (const f of C.back) f(env);
  crew(s, v, C, env, hits);
  for (const f of C.front) f(env);

  // ---- davanti a tutto
  if (v.kind === "treno") {
    lay(s, "strada", p.S, view, 0, RAIL + 7, TH);
    if (Math.abs(near) < HALL + 260) folk(s, stop.city, hour, near, now, p.speed);
  } else if (v.kind === "nave") {
    bow(s, p.S, now, p.speed, sky, river);
    lay(s, "molo", p.S, view);
    if (Math.abs(near) < HALL + 260) folk(s, stop.city, hour, near, now, p.speed, 10);
  } else if (p.alt > 0.5) lay(s, "sopra", p.S, view, Math.round((1 - p.alt) * 160));
  wet(s, weather, now, p.speed, C, dark ? null : sky);
  if (v.trip) {
    // i due vani in fondo: la mensa e i bagagli
    hits.push({ id: "mensa", x: 0, y: 172, w: 34, h: 44 }, { id: "bagagli", x: 446, y: 172, w: 34, h: 44 });
    if (v.kind === "aereo") hits.push({ id: "bagagli", x: 54, y: 224, w: 122, h: 14 });
    for (const [id, x] of [["mensa", 17], ["bagagli", 463]] as const) if (v.pick === id) mark(s, x, 182, now);
  }
  s.live = false;
  s.flush(g);
  // un tratto in più, per quando servirà
  s.live = false;
  return hits;
}

/** Sotto le ali: la terra a chiazze nella foschia e il mare di nuvole. */
function below(s: Pix, v: View, S: number, lift: number, now: number) {
  const { sky } = v;
  const land = landAt(v.way, S);
  const c = { mare: "#2a6a94", isole: "#2f7898", costa: "#3a7ea0", deserto: "#d0a068", ghiaccio: "#d8e4f0", savana: "#b89a50", steppa: "#a89c54", giungla: "#357044", taiga: "#41624c" }[land as string] ?? "#6f9450";
  const y0 = Math.round(HZ - lift * 0.13);
  const k0 = Math.min(1, (lift - 30) / 90);
  for (let y = y0; y < TH; y += 1) {
    const d = (y - y0) / (TH - y0);
    const sc = 1 / (0.3 + d * 1.1);
    const X = S * (0.02 + d * 0.12) * sc;
    for (let x = 0; x < TW; x += 1) {
      const z = NOISE[(Math.floor(y * sc * 3) & 127) * NN + (Math.floor(x * sc * 0.8 + X) & 127)]! + bayer(x, y) * 0.05;
      const q = mix(tone(c, z > 0.6 ? 0.14 : z < 0.4 ? -0.16 : 0), sky.low, Math.max(0.24, 0.9 - d * 0.8));
      if (k0 < 1 && bayer(x, y) + 0.5 > k0) continue;
      const m = sky.night > 0.4 ? mix(q, "#0a1028", sky.night * 0.66) : q;
      s.out[y * TW + x] = snap(m >> 16, (m >> 8) & 255, m & 255);
    }
  }
  void now;
  lay(s, "sotto", S, v, Math.round((168 - lift) * 0.8) - 44);
}
/** La galleria: buio, lampade che passano, l'imbocco di pietra. */
function tunnel(s: Pix, w: Way, S: number, now: number) {
  let any = false;
  for (let x = 0; x < TW; x += 1) {
    const X = S + x - TW / 2;
    if (worksAt(w, X) !== "galleria") continue;
    any = true;
    const edge = worksAt(w, X - 14) !== "galleria" || worksAt(w, X + 14) !== "galleria";
    const m = ((X % 130) + 130) % 130;
    for (let y = 40; y < RAIL; y += 1) {
      const o = y * TW + x;
      if (edge) { const c = tone("#8a8078", (Math.floor(X / 5 + (Math.floor(y / 6) % 2) * 2.5) % 4 ? 0 : -0.2) + (y % 6 === 0 ? -0.3 : 0)); if (y > 84) s.out[o] = snap(c >> 16, (c >> 8) & 255, c & 255); }
      else if (y > 78) { const d = Math.hypot(m - 65, (y - 146) * 1.1); const c = mix(tone("#1c1820", (grain(Math.floor(X / 3), y >> 1, 4) - 0.5) * 0.3), "#ffb860", Math.max(0, 0.5 - d / 90)); s.out[o] = d < 3 ? 0xfff0c8 : snap(c >> 16, (c >> 8) & 255, c & 255); }
    }
  }
  void now;
  return any;
}
/** Pioggia, neve e lampi dietro al mezzo. */
function storm(s: Pix, w: string, t: number, speed: number, sky: Sky | null) {
  if (!sky) return;
  if (w === "temporale" && t % 7400 < 150) for (let y = 0; y < HZ + 20; y += 1) for (let x = (y * 3) & 1; x < TW; x += 2) s.beam(x, y, "#c8d8ff", 0.5);
  if (w === "temporale" && t % 7400 < 260) { let x = 90 + (Math.floor(t / 7400) * 137) % 300; s.self = 255; for (let y = 24; y < HZ - 10; y += 1) (x += Math.round((grain(y, Math.floor(t / 7400)) - 0.5) * 3)), s.p(x, y, y % 5 ? 1 : 2, 1, "#f4f8ff"); s.self = 0; }
  drops(s, w, t, speed, 210, (x, y) => y < RAIL && x >= 0);
}
function drops(s: Pix, w: string, t: number, speed: number, n: number, ok: (x: number, y: number) => boolean) {
  if (w === "pioggia" || w === "temporale") {
    const sl = 0.16 + speed * 0.9;
    for (let k = 0; k < n; k += 1) { const y = (t / 2.3 + grain(k, 1) * TH * 5) % (TH + 10); const x = (((grain(k, 2) * TW - y * sl + t * speed * 0.1) % TW) + TW) % TW; for (let j = 0; j < 5; j += 1) if (ok(x - j * sl, y + j)) s.veil(x - j * sl, y + j, 1, 1, "#cfe0f4", 0.4); }
  } else if (w === "neve") {
    s.self = 255;
    for (let k = 0; k < n; k += 1) { const y = (t / (30 + (k % 4) * 8) + grain(k, 1) * TH) % TH; const x = (((grain(k, 2) * TW + Math.sin(t / 900 + k) * 4 - t * speed * 0.16 * (0.5 + (k % 3) * 0.3)) % TW) + TW) % TW; if (ok(x, y)) s.p(x, y, k % 5 ? 1 : 2, k % 5 ? 1 : 2, k % 3 ? "#ffffff" : "#c8d4ec"); }
    s.self = 0;
  }
}
function wet(s: Pix, w: string, t: number, speed: number, C: Car, sky: Sky | null) {
  if (!sky) return;
  drops(s, w, t + 5000, speed, 90, (x, y) => !C.inside(x, y));
  if (w === "nebbia") s.fog((x, y) => (C.inside(x, y) ? 0 : 0.16 + smooth(x + t / 90, y, 60, 4) * 0.3), mix(sky.low, "#c8d0dc", 0.5));
}
/** La schiuma lungo lo scafo e l'acqua che lo bagna. */
function bow(s: Pix, S: number, t: number, speed: number, sky: Sky, river: boolean) {
  s.self = 255;
  const foam = mix(sky.low, "#ffffff", sky.night > 0.5 ? 0.3 : 0.75);
  const c = mix(river ? "#2c5a50" : "#143f66", "#070d24", sky.night * 0.7);
  for (let x = 0; x < TW; x += 1) {
    const h = Math.round(Math.sin((x + S) / 17) * 1.6 + Math.sin((x - t / 60) / 9) * 1.2);
    for (let y = 240 + h; y < 247; y += 1) s.dot(x, y, y === 240 + h ? foam : mix(c, sky.low, 0.2 + ((y - 240) % 3) * 0.05));
    if (speed > 0.1 && grain(Math.floor((x + S) / 2), Math.floor(t / 160)) < 0.3 * speed) s.dot(x, 238 + h - Math.floor(grain(x, 5) * 3), foam);
  }
  s.self = 0;
}
/** Chi aspetta, chi saluta, chi corre: la gente sulla banchina. */
function folk(s: Pix, city: string, hour: number, near: number, now: number, speed: number, dy = 0) {
  const n = hour > 6 && hour < 23 ? 15 : 5;
  const all = platformFolk(city, hour, n).map((q, i) => {
    const w = q.walk ? ((now / 1000) * 15 + i * 200) % (HALL * 1.8) : 0;
    return { ...q, X: Math.round((q.walk ? (q.dir > 0 ? -HALL * 0.9 + w : HALL * 0.9 - w) : q.x) - near + TW / 2), i };
  });
  for (const q of all.sort((a, b) => a.y - b.y)) {
    if (q.X < -20 || q.X > TW + 20) continue;
    under(s, q.X, q.y + dy > TH - 2 ? TH - 2 : q.y + dy, 7, 0.4);
    person(s, q.X, Math.min(TH - 2, q.y + dy), null, { pose: q.walk ? "walk" : q.pose, frame: Math.floor(now / 125) + q.i * 3, dir: q.dir, seed: q.seed, kit: q.bag ? { bag: q.bag } : {}, depth: 255 });
  }
  void speed;
}
/** Passeggeri, compagni di viaggio e tu, ai posti. */
function crew(s: Pix, v: SceneView, C: Car, env: { now: number; jolt: number; dark: boolean }, hits: Hit[]) {
  const t = v.trip;
  const { now, jolt } = env;
  const taken = new Set<number>();
  const put = (seat: number, who: { face: Face } | null, seed: number, id: string | null, o: Partial<Rider> = {}) => {
    const q = C.seats[seat];
    if (!q || taken.has(seat)) return;
    taken.add(seat);
    const y = q.y + jolt;
    const nod = Math.sin(now / 1700 + seat * 2) > 0.8 ? 1 : 0;
    person(s, q.x, y + (o.sleep ? nod : 0), who, { pose: q.pose ?? (o.busy ? "type" : "chair"), frame: Math.floor(now / 420) + seat, dir: q.dir, seed, depth: q.z });
    if (q.after) q.after(jolt);
    if (id) {
      hits.push({ id, x: q.x - 9, y: y - 27, w: 18, h: 29 });
      if (v.pick === id) mark(s, q.x, y - 31, now);
    }
    if (o.sleep) { s.self = 255; for (let k = 0; k < 3; k += 1) { const u = ((now / 900 + k * 0.8) % 2.4) / 2.4; s.art(Math.round(q.x + 6 * q.dir + u * 6), Math.round(y - 27 - u * 12), ["zzz", "..z", ".z.", "zzz"].map((r) => (u < 0.4 ? r.slice(0, 2) : r)), { z: "#c8d4ff" }); } s.self = 0; }
    else if (o.talk) { const b = Math.sin(now / 420) > 0 ? 1 : 0; s.self = 255; s.p(q.x - 4 + q.dir * 7, y - 37 - b, 10, 7, "#f4f4ec"), s.p(q.x - 3 + q.dir * 7, y - 38 - b, 8, 1, "#f4f4ec"), s.dot(q.x + q.dir * 4, y - 30 - b, "#f4f4ec"); for (let k = 0; k < 3; k += 1) s.p(q.x - 2 + q.dir * 7 + k * 2, y - 34 - b, 1, 1, "#2a2c3c"); s.self = 0; }
  };
  const mine = C.mine;
  if (!t) { put(mine, null, meSeed(v.me), "me"); return; }
  const free = C.seats.map((_, i) => i).filter((i) => i !== mine && C.seats[i]!.car === 1);
  const side = (c: number) => C.seats.map((_, i) => i).filter((i) => C.seats[i]!.car === c);
  put(mine, null, meSeed(v.me), "me");
  let a = 0;
  const wings: Record<number, number> = { 0: 0, 2: 0 };
  for (const q of t.pax) {
    const seat = q.car === 1 ? free[a++] : side(q.car)[wings[q.car]!++];
    if (!q.on || seat === undefined) continue;
    const night = env.dark ? false : hash(q.who.id + t.seed) % 3 === 0;
    put(seat, { face: q.who.face }, 0, q.who.id, { talk: v.pick === q.who.id, sleep: night && sleepy(v, now), busy: hash(q.who.id) % 3 === 1 });
  }
  for (const m of t.mates) { const seat = free[a++]; if (seat !== undefined) put(seat, null, meSeed(m.look), `mate:${m.id}`); }
  // un controllo: chi controlla è in piedi accanto a te
  if (t.card?.tag === "controllo") {
    const q = C.seats[mine]!;
    const n = t.card.id === "caccia" ? 2 : 1;
    for (let i = 0; i < n; i += 1) person(s, C.stand.x + i * 15, C.stand.y + jolt, null, { pose: Math.sin(now / 700 + i) > 0 ? "talk" : "stand", frame: Math.floor(now / 300), dir: q.x > C.stand.x ? 1 : -1, seed: 700 + i * 31, kit: t.card.id === "caccia" ? { coat: "giacca" } : { coat: "divisa", hat: "guard" }, depth: 200 });
  } else if (Math.floor(now / 26_000) % 3 === 0) {
    // ogni tanto qualcuno attraversa il corridoio
    const u = (now % 26_000) / 26_000;
    const back = Math.floor(now / 78_000) % 2;
    person(s, C.walk[0] + (back ? 1 - u : u) * (C.walk[1] - C.walk[0]), C.stand.y - 2 + jolt, null, { pose: "walk", frame: Math.floor(now / 135), dir: back ? -1 : 1, seed: 40 + (Math.floor(now / 78_000) % 60), depth: 1 });
  }
}
const sleepy = (v: SceneView, now: number) => { const h = hourNow(v, now); return h < 6 || h > 22.5; };
function mark(s: Pix, x: number, y: number, t: number) {
  const b = Math.sin(t / 220) > 0 ? 1 : 0;
  s.self = 255;
  s.p(x - 3, y - 4 - b, 7, 2, "#5af4ff"), s.p(x - 2, y - 2 - b, 5, 1, "#5af4ff"), s.p(x - 1, y - 1 - b, 3, 1, "#2a9ab8"), s.dot(x, y - b, "#2a9ab8");
  s.self = 0;
}
