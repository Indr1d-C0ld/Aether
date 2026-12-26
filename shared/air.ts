// L'atmosfera: alte e basse pressioni che si spostano sul mondo, con i loro fronti. Da qui escono il tempo di ogni città e la carta.
// È una funzione pura dell'elenco dei centri: il server li genera (server/air-gen.ts), chi guarda la carta ne disegna le isobare.
import type { Weather } from "./crowd.ts";

/** Un centro di pressione: dove sta, quanto è profondo (in hPa, negativo se è bassa), quanto è largo (in gradi). */
export type Cell = { id: string; name: string | null; low: boolean; lon: number; lat: number; d: number; r: number };
export type Place = { city: string; lon: number; lat: number };
export type Air = {
  w: Weather; /** gradi */ t: number; /** 0-1 */ hum: number; /** hPa */ p: number; /** hPa nelle ultime tre ore */ dp: number;
  /** km/h */ wind: number; /** da dove soffia, in gradi: 0 è nord */ dir: number; /** mm all'ora */ rain: number; /** 0-1 */ cloud: number; /** fulmini, 0-1 */ charge: number;
};
export const lonOf = (x: number) => (x / 320) * 360 - 180;
export const xOf = (lon: number) => ((lon + 180) / 360) * 320;
export const yOf = (lat: number) => ((90 - lat) / 180) * 180;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const wrapLon = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const RAD = Math.PI / 180;

/** I due fronti di una bassa: il freddo che scende verso l'equatore alle sue spalle, il caldo davanti. Punti [lon, lat]. */
export function frontsOf(c: Cell): { cold: [number, number][]; warm: [number, number][] } | null {
  if (!c.low || Math.abs(c.lat) < 24 || c.d > -9) return null;
  const s = c.lat >= 0 ? 1 : -1, k = c.r, w = 1 / Math.max(0.35, Math.cos(c.lat * RAD));
  return {
    cold: [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => [c.lon + k * w * (0.62 * Math.sin(u * 2.1) - 1.05 * u * u), c.lat - s * k * 1.35 * u]),
    warm: [0, 0.25, 0.5, 0.75, 1].map((u) => [c.lon + k * w * 1.15 * u, c.lat - s * k * (0.1 * u + 0.42 * u * u)]),
  };
}
/** Quanto si è vicini a una linea, in gradi. */
function near(lon: number, lat: number, l: [number, number][]): number {
  const q = Math.cos(lat * RAD);
  let best = 99;
  for (let i = 1; i < l.length; i += 1) {
    const ax = wrapLon(l[i - 1]![0] - lon) * q, ay = l[i - 1]![1] - lat, bx = wrapLon(l[i]![0] - lon) * q, by = l[i]![1] - lat;
    const dx = bx - ax, dy = by - ay, u = clamp(-(ax * dx + ay * dy) / (dx * dx + dy * dy || 1));
    best = Math.min(best, Math.hypot(ax + dx * u, ay + dy * u));
  }
  return best;
}
/** La pressione in un punto. */
export function pressAt(cells: Cell[], lon: number, lat: number): number {
  const q = Math.cos(lat * RAD);
  let p = 1013;
  for (const c of cells) { const dy = c.lat - lat, dx = wrapLon(c.lon - lon) * q, z = (dx * dx + dy * dy) / (2 * c.r * c.r * 0.36); if (z < 9) p += c.d * Math.exp(-z); }
  return p;
}
/** Dove il cielo solleva: 0 niente, 1 il cuore di una perturbazione. */
export function liftAt(cells: Cell[], lon: number, lat: number): { lift: number; cold: number; warm: number } {
  const q = Math.cos(lat * RAD);
  let lift = 0, cold = 0, warm = 0;
  for (const c of cells) {
    const dy = c.lat - lat, dx = wrapLon(c.lon - lon) * q, z = Math.hypot(dx, dy) / c.r;
    if (z > 1.8) continue;
    const g = Math.exp(-z * z * 2.2) * Math.min(1.25, Math.abs(c.d) / 22);
    lift += c.low ? g : -g * 0.8;
    const f = c.low ? frontsOf(c) : null;
    if (f) { const k = Math.min(1.1, -c.d / 20); cold = Math.max(cold, k * Math.exp(-((near(lon, lat, f.cold) / 2.6) ** 2))), warm = Math.max(warm, k * Math.exp(-((near(lon, lat, f.warm) / 3.4) ** 2))); }
  }
  return { lift, cold, warm };
}
/** Città più asciutte o più bagnate della loro latitudine. */
const WET: Record<string, number> = {
  "Il Cairo": -0.5, Riad: -0.55, Dubai: -0.5, Teheran: -0.3, Karachi: -0.35, Lima: -0.35, "Los Angeles": -0.25, Tashkent: -0.2, Denver: -0.12, Santiago: -0.15, Casablanca: -0.15, Dakar: -0.2, Atene: -0.1, Madrid: -0.12, Perth: -0.1, Pechino: -0.12, Luanda: -0.15,
  Londra: 0.08, Dublino: 0.12, Vancouver: 0.12, Amsterdam: 0.07, Manaus: 0.16, Singapore: 0.16, Giacarta: 0.14, Lagos: 0.1, Kinshasa: 0.1, "Bogotá": 0.14, Mumbai: 0.05, Dacca: 0.08, Manila: 0.12, Auckland: 0.08, Caracas: 0.05, "Hong Kong": 0.06,
};
/** Vicino al mare le stagioni si smussano; nel cuore dei continenti mordono. Le città alte sono più fresche. */
const SWING: Record<string, number> = { Mosca: 1.35, Novosibirsk: 1.75, Almaty: 1.45, Tashkent: 1.4, Montréal: 1.4, Chicago: 1.35, Toronto: 1.3, Pechino: 1.5, Seul: 1.4, Denver: 1.2, Kiev: 1.25, Helsinki: 1.1, Teheran: 1.35, Londra: 0.62, Dublino: 0.5, Lisbona: 0.65, Vancouver: 0.65, "Los Angeles": 0.55, Auckland: 0.55, Santiago: 0.8, Lima: 0.8 };
const HIGH: Record<string, number> = { "Città del Messico": -9, "Bogotá": -12, Nairobi: -7, "Addis Abeba": -9, Johannesburg: -4, Denver: -2, Teheran: 1, Lima: -5, Londra: 3, Dublino: 4, Parigi: 2, Amsterdam: 3, Stoccolma: 3, Helsinki: 2, Mosca: 1, Novosibirsk: -2, Riad: 3, Dubai: 4, "Il Cairo": 1, Delhi: 2, Montréal: -3, Pechino: -1, Vancouver: 2, Roma: 2, Lisbona: 1, "New York": -1, Chicago: -3, Toronto: -2 };
/** Il rumore del posto e dell'ora: due numeri fra -1 e 1 che il server conosce e una previsione no. */
export type Noise = { a: number; b: number; c: number };
export const CALM: Noise = { a: 0, b: 0, c: 0 };
/** Il giorno dell'anno, 0-1, con lo zero a metà luglio: l'estate del nord. */
const summer = (ms: number) => Math.cos((((ms / 86400_000 + 173) % 365.25) / 365.25) * 2 * Math.PI);
export const hourAtLon = (lon: number, ms: number) => ((((ms / 3600_000 + lon / 15) % 24) + 24) % 24);

/** L'aria in un punto, in un momento. `before` sono i centri di tre ore prima: danno la tendenza. */
export function airFrom(cells: Cell[], before: Cell[], at: Place, ms: number, n: Noise = CALM): Air {
  const { lon, lat, city } = at, abs = Math.abs(lat), h = hourAtLon(lon, ms), sea = summer(ms) * (lat >= 0 ? 1 : -1);
  const p = pressAt(cells, lon, lat), dp = p - pressAt(before, lon, lat);
  const e = 1.5, q = Math.max(0.3, Math.cos(lat * RAD));
  const gx = (pressAt(cells, lon + e / q, lat) - pressAt(cells, lon - e / q, lat)) / (2 * e), gy = (pressAt(cells, lon, lat + e) - pressAt(cells, lon, lat - e)) / (2 * e);
  const wind = Math.round(clamp(5 + Math.hypot(gx, gy) * 16 + (n.c + 0.2) * 7, 0, 165));
  // il vento gira intorno alle basse in senso antiorario a nord, orario a sud, e un poco ci cade dentro
  const s = lat >= 0 ? 1 : -1, vx = -gy * s - gx * 0.35, vy = gx * s - gy * 0.35;
  const dir = Math.round((((Math.atan2(-vx, -vy) / RAD) % 360) + 360) % 360);
  const { lift, cold, warm } = liftAt(cells, lon, lat);
  const tropic = clamp((26 - abs) / 14);
  const noon = Math.cos(((h - 15) / 24) * 2 * Math.PI);
  // nei tropici la pioggia è del pomeriggio, e segue il sole da un emisfero all'altro
  const wet = 0.2 + lift * 0.62 + Math.max(cold, warm * 0.8) * 0.55 + n.a * 0.27 + (WET[city] ?? 0) + tropic * (0.06 + 0.12 * sea + 0.14 * noon * (0.5 + n.b * 0.5));
  const cloud = Math.round(clamp(wet * 1.05 + 0.1 + n.b * 0.12) * 100) / 100;
  const swing = abs * 0.215 * (SWING[city] ?? 1);
  const t0 = 27.5 - 0.4 * Math.max(0, abs - 12) + (HIGH[city] ?? 0) + sea * swing + (lift > 0 ? 0 : Math.max(-1, lift) * -1.5 * sea);
  // davanti a una bassa l'aria sale dai tropici, dietro scende dai poli
  let push = 0;
  for (const c of cells) if (c.low) { const dy = c.lat - lat, dx = wrapLon(c.lon - lon) * q, z = Math.hypot(dx, dy) / c.r; if (z < 1.8) push += (dx > 0 ? -1 : 1) * Math.min(1, Math.abs(dx) / (c.r * 0.5)) * Math.exp(-z * z * 1.1) * Math.min(1, -c.d / 24); }
  // chi sta a est del centro (il centro è a ovest, dx < 0) è nel settore caldo
  const t = Math.round((t0 + noon * (5.2 - cloud * 3.2 + (WET[city] ?? 0) * -4) + push * abs * 0.13 + n.c * 1.8 - wet * 1.2) * 10) / 10;
  const hum = Math.round(clamp(0.46 + wet * 0.42 + (WET[city] ?? 0) * 0.5 + tropic * 0.12 - noon * 0.13 + n.b * 0.08, 0.06, 1) * 100) / 100;
  const charge = Math.round(clamp((wet - 0.52) * 1.5 + cold * 0.55 + (t - 17) * 0.018 + noon * 0.14 + n.b * 0.28 - (t < 5 ? 0.9 : 0)) * 100) / 100;
  const drops = clamp((wet - 0.58) / 0.55);
  const rain = wet > 0.58 ? Math.round((0.3 + drops * drops * 15 + (charge > 0.5 ? charge * 10 : 0)) * 10) / 10 : 0;
  const cool = t < 13 && t > -9 && wind < 13 && hum > 0.46 && (h < 10 || h > 20 || n.b > 0.55) && n.b > -0.05;
  const w: Weather = rain ? (t < 1.2 ? "neve" : charge > 0.52 ? "temporale" : "pioggia") : wind > 38 ? "vento" : cool ? "nebbia" : t > 29.5 && hum > 0.5 ? "afa" : cloud > 0.35 ? "nuvole" : "sereno";
  return { w, t, hum, p: Math.round(p * 10) / 10, dp: Math.round(dp * 10) / 10, wind, dir, rain, cloud: w === "nebbia" ? Math.max(0.7, cloud) : cloud, charge: rain && t >= 1.2 ? charge : 0 };
}
/** Quando il cielo è di una storia, i numeri gli vanno dietro. */
export function bend(a: Air, w: Weather): Air {
  if (a.w === w) return a;
  const wet = w === "pioggia" || w === "temporale" || w === "neve";
  return {
    ...a, w, rain: wet ? Math.max(a.rain, w === "temporale" ? 14 : 3) : 0, charge: w === "temporale" ? Math.max(0.7, a.charge) : 0, cloud: wet || w === "nebbia" ? 0.95 : w === "nuvole" ? 0.7 : w === "sereno" || w === "afa" ? 0.1 : a.cloud,
    t: w === "neve" ? Math.min(a.t, 0) : w === "afa" ? Math.max(a.t, 32) : w === "pioggia" || w === "temporale" ? Math.max(a.t, 4) : a.t, wind: w === "vento" ? Math.max(a.wind, 48) : w === "nebbia" ? Math.min(a.wind, 6) : a.wind, hum: wet || w === "nebbia" || w === "afa" ? Math.max(0.8, a.hum) : a.hum,
  };
}

// ------------------------------------------------------------------ le allerte
export type HazardId = "pioggia" | "temporali" | "vento" | "neve" | "gelo" | "caldo" | "nebbia";
export const HAZARDS: Record<HazardId, { label: string; steps: [number, number, number]; read: (a: Air) => number }> = {
  pioggia: { label: "pioggia forte", steps: [6, 14, 22], read: (a) => (a.w === "pioggia" || a.w === "temporale" ? a.rain : 0) },
  temporali: { label: "temporali", steps: [0.62, 0.96, 2], read: (a) => a.charge },
  vento: { label: "vento forte", steps: [42, 62, 78], read: (a) => a.wind },
  neve: { label: "neve", steps: [1, 7, 13.5], read: (a) => (a.w === "neve" ? a.rain : 0) },
  gelo: { label: "gelo", steps: [-8, -17, -26], read: (a) => a.t },
  caldo: { label: "caldo estremo", steps: [35, 39, 43], read: (a) => a.t },
  nebbia: { label: "nebbia fitta", steps: [0.86, 2, 3], read: (a) => (a.w === "nebbia" ? a.hum : 0) },
};
export const HAZARD_IDS = Object.keys(HAZARDS) as HazardId[];
export const LEVELS = ["nessuna allerta", "allerta gialla", "allerta arancione", "allerta rossa"] as const;
export type Risk = { kind: HazardId; level: 0 | 1 | 2 | 3 };
/** L'allerta di un'aria: il pericolo più alto, e quanto. */
export function riskOf(a: Air): Risk {
  let best: Risk = { kind: "pioggia", level: 0 };
  for (const k of HAZARD_IDS) {
    const h = HAZARDS[k], v = h.read(a), down = h.steps[0] < 0;
    const l = h.steps.filter((s) => (down ? v <= s : v >= s)).length as Risk["level"];
    if (l > best.level) best = { kind: k, level: l };
  }
  return best;
}
/** Quanto si va più piano con questo tempo: 1 è un giorno qualunque. */
export function dragOf(a: Air, by: "treno" | "nave" | "aereo" | "strada"): number {
  const l = riskOf(a).level * 0.05, wet = a.w === "pioggia" || a.w === "temporale";
  const k = by === "aereo" ? (a.w === "nebbia" ? 0.22 : a.w === "temporale" ? 0.2 : a.w === "neve" ? 0.18 : a.w === "vento" ? 0.08 : 0)
    : by === "nave" ? (a.w === "vento" ? 0.2 : a.w === "temporale" ? 0.18 : a.w === "nebbia" ? 0.12 : 0)
    : by === "treno" ? (a.w === "neve" ? 0.16 : a.w === "temporale" ? 0.06 : a.w === "afa" ? 0.04 : 0)
    : a.w === "neve" ? 0.24 : a.w === "nebbia" ? 0.14 : wet ? 0.1 : a.w === "vento" ? 0.05 : 0;
  return Math.round((1 + k + (k ? l : 0)) * 100) / 100;
}
const ROSE = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
export const roseOf = (dir: number) => ROSE[Math.round(dir / 45) % 8]!;
/** Quanto si percepisce: col vento il freddo morde, con l'umido il caldo pesa. */
export const feelsLike = (a: Air) => Math.round(a.t < 10 ? a.t - Math.min(9, a.wind * 0.09) : a.t > 25 ? a.t + Math.max(0, a.hum - 0.4) * 11 : a.t);

// ------------------------------------------------------------------ sole e luna
/** L'altezza del sole sull'orizzonte, in gradi. */
export function sunAt(lat: number, lon: number, ms: number): number {
  const decl = 23.4 * summer(ms) * RAD, a = ((hourAtLon(lon, ms) - 12) / 12) * Math.PI, l = lat * RAD;
  return Math.asin(Math.sin(l) * Math.sin(decl) + Math.cos(l) * Math.cos(decl) * Math.cos(a)) / RAD;
}
/** La fase della luna: 0 nuova, 0,5 piena. */
export const moonAt = (ms: number) => ((((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400_000 / 29.530588) % 1) + 1) % 1;
