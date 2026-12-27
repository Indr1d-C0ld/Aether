// Chi si parla di nascosto. Le reti nascono dal seme, dalla città e dal giorno, con abitanti veri al tasto: la stessa rete è uguale per chi la ascolta da rosso e per chi la ascolta da blu.
// Nessuno stato: qui c'è la verità, che alla pagina non arriva mai intera. Regole e nomi in shared/sala.ts.
import {
  DAY, FOLKS, H, HOURS, MODES, MODE_IDS, NEVER, NOBODY, NOISES, NOTHING, REASONS, SPOTS, SPOT_KINDS, clamp, frac, mark, noiseById, planById, reasonById,
  type AskId, type AskRow, type FormId, type Grade, type ModeId, type Need, type Noise, type Plan, type Reason, type Spot9, type SpotKind,
} from "../shared/sala.ts";
import { kmApart } from "../shared/hf.ts";
import { RESIDENTS, atLocal, localDay, localTime, residentById, townByName, weekdayOf, type Resident } from "./crowd-gen.ts";
import { CITY_IDS, spotOf } from "./traffic-gen.ts";

export type Win = { id: string; from: number; to: number };
export type Net = {
  id: string; city: string; size: "piccola" | "grande"; born: number; /** fino a quando si può mandare il rapporto, e quando si sa com'è andata */ close: number; reveal: number;
  noise: Noise | null; reason: Reason | null; plan: Plan | null; wins: Win[]; win: number; mode: ModeId; ops: string[]; edges: [number, number][]; boss: number | null; form: FormId | null; spots: Spot9[]; spot: SpotKind;
  need: Need; grade: Grade; /** quanto sono prudenti, da 0 a 1 */ care: number; asks: AskRow[]; hours: number[];
};
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
export const mixed = <X>(l: readonly X[], z: string, id: (x: X) => string = String): X[] => [...l].sort((a, b) => frac(`${z}:${id(a)}`) - frac(`${z}:${id(b)}`));
const WEEK = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
const RARE_W = [10, 6, 3, 1];
const weighted = <T extends { rare: number }>(l: readonly T[], s: string): T => { const all = l.reduce((n, x) => n + RARE_W[x.rare]!, 0); let u = frac(s) * all; for (const x of l) if ((u -= RARE_W[x.rare]!) < 0) return x; return l[0]!; };

/** Gli abitanti più vicini a una città: una rete parla più lontano di quanto si cammini. */
const nearMemo = new Map<string, Resident[]>();
export function around(city: string): Resident[] { let l = nearMemo.get(city); if (!l) { const o = spotOf(city); l = [...RESIDENTS].map((r) => ({ r, d: r.city === city ? 0 : kmApart(o, spotOf(r.city)) })).sort((a, b) => a.d - b.d || (a.r.id < b.r.id ? -1 : 1)).slice(0, 70).map((x) => x.r); nearMemo.set(city, l); } return l; }

/** I fili fra chi chiama e chi risponde. Il primo di ogni coppia è chi chiama. */
export function edgesOf(form: FormId, n: number): { edges: [number, number][]; boss: number | null } {
  const e: [number, number][] = [];
  if (form === "stella") { for (let i = 1; i < n; i += 1) e.push([0, i]); return { edges: e, boss: 0 }; }
  if (form === "catena") { for (let i = 0; i < n - 1; i += 1) e.push([i, i + 1]); return { edges: e, boss: 0 }; }
  if (form === "anello") { for (let i = 0; i < n; i += 1) e.push([i, (i + 1) % n]); return { edges: e, boss: null }; }
  if (form === "doppia") { const h = Math.max(2, Math.floor(n / 2)); for (let i = 1; i < h; i += 1) e.push([0, i]); for (let i = h + 1; i < n; i += 1) e.push([h, i]); e.push([0, h]); return { edges: e, boss: 0 }; }
  for (let i = 0; i < n; i += 1) for (const d of [1, 2]) if (n > 4 || d === 1 || i < 2) e.push([i, (i + d) % n]); return { edges: e, boss: null };
}

/** Quanto due ragioni si somigliano, per chi ascolta da fuori: da 0 a 3 tratti in comune. */
export const alike = (a: Reason, b: Reason) => Number(a.hour === b.hour) + Number(a.form === b.form) + Number(a.folk === b.folk);

function winsOf(city: string, z: string, close: number, big: boolean): { wins: Win[]; reveal: number } {
  const x = townByName.get(city)!.x, out: Win[] = []; const step = big ? 14 * H : 2 * H, first = close + H; let at = first;
  for (let i = 0; i < 4; i += 1) { const day = localDay(x, at), h = Math.ceil(localTime(x, at) / 2) * 2, a = atLocal(x, day, h); out.push({ id: `t${i}`, from: a, to: a + 2 * H }); at = a + step + (big ? Math.round(frac(`${z}:${i}`) * 4) * 2 * H : 0); }
  return { wins: out, reveal: out[3]!.to + 10 * 60_000 };
}
export function winLabel(city: string, w: Win): string { const x = townByName.get(city)!.x, h = Math.round(localTime(x, w.from)) % 24; return `${WEEK[weekdayOf(localDay(x, w.from + 60_000)) === 0 ? 6 : weekdayOf(localDay(x, w.from + 60_000)) - 1]}, fra le ${h} e le ${(h + 2) % 24 || 24}`; }

const memo = new Map<string, Net | null>();
/** Tre posti al giorno per città: due reti piccole, e ogni cinque giorni una grande. */
export function netById(id: string): Net | null {
  if (memo.has(id)) return memo.get(id)!; const [c, d, s] = id.split(":").map(Number), city = CITY_IDS[c ?? -1]; if (!city || !Number.isInteger(d) || !(s === 0 || s === 1 || s === 2)) return null;
  if (memo.size > 4000) memo.clear(); const n = build(id, city, c!, d!, s); memo.set(id, n); return n;
}
function build(id: string, city: string, c: number, d: number, s: number): Net | null {
  const z = `sala:${id}`, big = s === 2; if (big && (d + c) % 5) return null;
  const born = d * DAY + (big ? frac(`${z}:b`) * 12 : s * 11 + frac(`${z}:b`) * 8) * H, close = born + (big ? 60 + frac(`${z}:c`) * 48 : 8 + frac(`${z}:c`) * 5) * H, { wins, reveal } = winsOf(city, z, close, big);
  const noise = !big && frac(`${z}:n`) < 0.32 ? from(NOISES, `${z}:nk`) : null, reason = noise ? null : weighted(REASONS, `${z}:r`), plan = reason ? reason.plans[mark(`${z}:p`) % 2]! : null, mode = weighted(MODE_IDS.map((m) => ({ id: m, rare: MODES[m].rare })), `${z}:m`).id;
  const count = noise ? 1 : big ? 8 + (mark(`${z}:k`) % 6) : 4 + (mark(`${z}:k`) % 4), near = around(city), folk = reason ? mixed(near.filter((r) => REASON_FOLK(reason).includes(r.trade.id)), `${z}:f`, (r) => r.id) : [], rest = mixed(near.filter((r) => !folk.includes(r)).slice(0, 24), `${z}:o`, (r) => r.id);
  const mates = noise ? [] : [...folk.slice(0, Math.ceil(count * 0.7)), ...rest].slice(0, count), ops = mixed(mates, `${z}:x`, (r) => r.id).map((r) => r.id), { edges, boss } = reason ? edgesOf(reason.form, ops.length) : { edges: [], boss: null };
  const kinds = mixed(SPOT_KINDS, `${z}:s`).slice(0, 6), spots: Spot9[] = []; const turn = frac(`${z}:g`) * 6.28; kinds.forEach((k, i) => { const a = turn + (i / 6) * 6.28 + (frac(`${z}:a${i}`) - 0.5) * 0.7, r = 3.2 + frac(`${z}:d${i}`) * 5; spots.push({ id: k, x: Math.round(Math.sin(a) * r * 10) / 10, y: Math.round(Math.cos(a) * r * 10) / 10 }); }); const spot = kinds[mark(`${z}:w`) % 6]!;
  const need: Need = { far: 0.15 + frac(`${z}:n1`) * 0.35, split: 0.1 + frac(`${z}:n2`) * 0.3, band: 0.15 + frac(`${z}:n3`) * 0.3, hush: 0.15 + frac(`${z}:n4`) * 0.3 }, two = mixed(["far", "split", "band", "hush"] as const, `${z}:asse`).slice(0, big ? 2 : 1); for (const k of two) need[k] = 0.65 + frac(`${z}:${k}`) * 0.4; if (mode === "lampo") need.band = Math.max(need.band, 0.8); if (mode === "sotto") need.split = Math.max(need.split, 0.85); if (mode === "satellite") need.far = Math.max(need.far, 0.85); for (const k of ["far", "split", "band", "hush"] as const) need[k] = Math.round(need[k] * 100) / 100;
  const grade = clamp(1 + (reason?.rare ?? 0) + (MODES[mode].rare >= 2 ? MODES[mode].rare - 1 : 0) + (big ? 1 : 0), 1, 6) as Grade, care = noise ? 0 : clamp(0.15 + frac(`${z}:t`) * 0.7 + (reason!.serious ? 0.15 : 0), 0, 1);
  const asks = asksOf(z, city, noise, reason, plan, wins, spots), win = noise ? -1 : mark(`${z}:quando`) % 4;
  const start = frac(`${z}:h`) * 6, band = reason ? HOURS[reason.hour].at : [0, 24], hours = Array.from({ length: 12 }, (_, i) => noise ? (start + noise.every * 0.25 * i) % 24 : frac(`${z}:h${i}`) < 0.84 ? band[0]! + frac(`${z}:i${i}`) * (band[1]! - band[0]!) : frac(`${z}:j${i}`) * 24);
  return { id, city, size: big ? "grande" : "piccola", born, close, reveal, noise, reason, plan, wins, win, mode, ops, edges, boss, form: reason?.form ?? null, spots, spot, need, grade, care, asks, hours };
}

const REASON_FOLK = (r: Reason) => FOLKS[r.folk].trades;

function asksOf(z: string, city: string, noise: Noise | null, reason: Reason | null, plan: Plan | null, wins: Win[], spots: Spot9[]): AskRow[] {
  // cinque ragioni e un apparecchio di casa, sempre: dalla lista non si capisce niente
  const base = reason ?? weighted(REASONS, `${z}:finta`), close = mixed(REASONS.filter((r) => r !== base), `${z}:chi`, (r) => r.id).sort((a, b) => alike(b, base) - alike(a, base)), kin = [...close.slice(0, 2), ...mixed(close.slice(2), `${z}:chi2`, (r) => r.id).slice(0, 2)], five = [base, ...kin], nn = noise ?? from(NOISES, `${z}:rumore`);
  const chi = mixed([...five.map((r) => ({ id: r.id, label: r.label, note: r.note })), { id: nn.id, label: nn.label, note: nn.note }], `${z}:o1`, (o) => o.id), plans = mixed([base, ...kin.slice(1, 3)].flatMap((r) => r.plans), `${z}:o2`, (o) => o.id); void plan;
  return [
    { id: "chi", opts: chi }, { id: "dove", opts: spots.map((s) => ({ id: s.id, label: SPOTS[s.id] })) },
    { id: "cosa", opts: [...plans.map((p) => ({ id: p.id, label: p.label })), { id: NOTHING, label: "Niente", note: "Non c'è nessuno che prepara qualcosa." }] },
    { id: "quando", opts: [...wins.map((w) => ({ id: w.id, label: winLabel(city, w) })), { id: NEVER, label: "Mai", note: "Non succederà, o non è mai dovuto succedere." }] },
  ];
}
/** La risposta giusta a ogni domanda. `off` è quando si sono tirati indietro, `slip` quando hanno rimandato: lo decide chi li ha disturbati, e un po' il caso. */
export function truthOf(n: Net, fate: Fate): Record<AskId, string> { return { chi: n.noise?.id ?? n.reason!.id, dove: n.spot, cosa: n.noise ? NOTHING : (fate.swap ? n.reason!.plans.find((p) => p !== n.plan)! : n.plan!).id, quando: n.noise || fate.off ? NEVER : `t${fate.win}` }; }
export type Fate = { off: boolean; win: number; /** hanno cambiato idea: fanno l'altra cosa */ swap: boolean };
/** Il caso c'è sempre: una rete su otto rinuncia, una su otto rimanda. Chi sa di essere ascoltato lo fa più spesso. */
export function fateOf(n: Net, aware: number): Fate { const u = frac(`sala:${n.id}:sorte`), off = 0.08 + (aware / 100) * 0.3, slip = off + 0.09 + (aware / 100) * 0.18; const swap = !n.noise && frac(`sala:${n.id}:idea`) < 0.09 + (aware / 100) * 0.12; if (n.noise) return { off: true, win: -1, swap }; return u < off ? { off: true, win: n.win, swap } : { off: false, swap, win: u < slip ? (n.win + 1 + (mark(`sala:${n.id}:poi`) % 3)) % 4 : n.win }; }
export const labelOf = (n: Net, ask: AskId, id: string): string => { if (id === NOBODY) return "Nessuno"; const o = n.asks.find((x) => x.id === ask)?.opts.find((x) => x.id === id); return o?.label ?? reasonById.get(id)?.label ?? noiseById.get(id)?.label ?? planById.get(id)?.label ?? id; };

/** Le reti di una città a cui si può ancora scrivere un rapporto. */
export function netsIn(city: string, ms: number): Net[] { const c = CITY_IDS.indexOf(city), d = Math.floor(ms / DAY), out: Net[] = []; for (let k = d - 5; k <= d; k += 1) for (const s of [0, 1, 2]) { if (s < 2 && k < d - 1) continue; const n = netById(`${c}:${k}:${s}`); if (n && n.born <= ms && n.close > ms) out.push(n); } return out; }

// ------------------------------------------------------------------ i nomi di oggi
const CALLS = "Airone Ancora Baffo Bussola Candela Cardo Cicala Comò Dado Ditale Fagiano Falco Foca Forchetta Gazza Gessetto Ghiro Lampone Lanterna Limone Lontra Manico Merlo Mollica Nespola Nibbio Ortica Paglia Perno Pettine Pinolo Ramo Rana Ruggine Sasso Scarpa Semola Spillo Stufa Tasca Tegola Tenaglia Timbro Topo Trave Tuorlo Vaso Vespa Zaino Zucca".split(" ");
/** Il nome che una stazione usa: cambia quando si accorgono di qualcosa. */
/** I nomi di una rete: un solo mescolamento, a fette, così quando li cambiano i nuovi non ripetono i vecchi. L'ultimo è del centralino. */
export const callOf = (n: Net, op: number, ver: number): string => { const all = mixed(CALLS, `${n.id}:nomi`), room = CALLS.length - 1; return op === 40 ? all[room]! : all[(op + ver * SLICE) % room]!; };
const SLICE = 20;
export const callId = (n: Net, op: number, ver: number): string => `s${mark(`${n.id}:cartoncino:${ver}:${op}`).toString(36)}`;
export const opOf = (n: Net, id: string, vers = 3): { op: number; ver: number } | null => { for (let v = 0; v < vers; v += 1) for (let i = 0; i < n.ops.length; i += 1) if (callId(n, i, v) === id) return { op: i, ver: v }; return null; };
export const person = (n: Net, op: number): Resident => residentById.get(n.ops[op]!)!;
