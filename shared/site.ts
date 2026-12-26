// Sul posto: come ci si muove in una sede. Il tempo va a scatti: ogni passo tuo è un passo loro. Chi guarda ha un cono, chi
// ascolta un raggio, il buio dimezza tutto. Il server fa muovere il mondo; il client riceve solo quello che si vede e si sente.
import type { DeptId } from "./places.ts";
import type { Face, StreetRow } from "./crowd.ts";
import { DIRS, GH, GW, OBJ, at, buildLevel, isDoor, objDef, rng, xOf, yOf, type Cam, type Level, type Lock, type Obj, type RoomId, type Rule } from "./site-plan.ts";

export type Mode = "colpo" | "collaudo" | "ronda";
export type Way = "main" | "service" | "roof";
export type FoeKind = "guardia" | "cane" | "gente" | "agente" | "ladro" | "collega";
export type FoeSt = "giro" | "sosta" | "cerca" | "insegue" | "dorme" | "lavora" | "telefona" | "fuori" | "lavoro" | "scappa" | "preso" | "via";
export type Foe = { i: number; k: FoeKind; who: string | null; x: number; y: number; a: number; st: FoeSt; r: number; w: number; tx: number; ty: number; sus: number; off: number; from: FoeSt; run: number; goal: number; loot: boolean };
export type Mark = { t: number; c: number; k: "passi" | "porta" | "visto" | "rumore" | "telecamera" | "chiamata" };

// ------------------------------------------------------------------ l'attrezzatura
export type ToolId = "grimaldelli" | "moneta" | "spray" | "corda" | "suole" | "disturbatore" | "torcia" | "bocconcini" | "termos" | "macchina";
export const TOOLS: Record<ToolId, { label: string; cost: number; max: number; what: string }> = {
  grimaldelli: { label: "Attrezzi da serratura", cost: 260, max: 3, what: "Per le porte chiuse a chiave. Ogni livello è un po' più svelto e un po' più zitto." },
  suole: { label: "Suole di gomma", cost: 380, max: 2, what: "I passi non si sentono quasi più, nemmeno di corsa." },
  corda: { label: "Corda e moschettoni", cost: 450, max: 1, what: "Si entra dal tetto. Con il temporale è una pessima idea." },
  macchina: { label: "Macchina fotografica", cost: 320, max: 1, what: "Le carte si fotografano in metà tempo, e valgono di più." },
  torcia: { label: "Lente rossa", cost: 150, max: 1, what: "Una luce che da lontano non si nota: al buio vedi più in là." },
  moneta: { label: "Manciata di monete", cost: 15, max: 9, what: "Una moneta che rotola attira chiunque, per un po'." },
  spray: { label: "Bomboletta", cost: 45, max: 5, what: "Una telecamera che vede tutto bianco non vede niente." },
  disturbatore: { label: "Disturbatore", cost: 190, max: 3, what: "Per venti passi le telecamere vedono neve." },
  bocconcini: { label: "Bocconcini", cost: 25, max: 5, what: "Per i cani di guardia. Dopo, sono i tuoi cani." },
  termos: { label: "Termos di camomilla", cost: 60, max: 3, what: "Accanto alla macchinetta del caffè, qualcuno se ne versa sempre un bicchiere." },
};
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];
export type Dress = "tecnico" | "pulizie" | "guardia" | "camice" | "giacca";
export const DRESSES: Record<Dress, { label: string; cost: number; what: string; rooms: RoomId[] | null }> = {
  tecnico: { label: "Tuta da tecnico", cost: 340, what: "Nessuno ferma chi viene ad aggiustare la rete. Passa in sala macchine, nei corridoi, nel deposito.", rooms: ["rete", "corridoio", "atrio", "deposito", "sala", "guardiola", "cortile", "cucinino"] },
  pulizie: { label: "Divisa delle pulizie", cost: 260, what: "Con un secchio in mano si entra quasi dappertutto. Non in guardiola, non nel caveau.", rooms: ["atrio", "corridoio", "cortile", "archivio", "direzione", "spogliatoio", "uffici", "riunioni", "bagni", "cucinino", "deposito", "sala"] },
  guardia: { label: "Divisa da guardia", cost: 720, what: "Va bene ovunque, finché non incontri un collega vero da vicino.", rooms: null },
  camice: { label: "Camice bianco", cost: 300, what: "In corsia, in farmacia e in laboratorio è un passaporto. Altrove è solo un camice.", rooms: ["atrio", "corridoio", "cortile", "sala", "spogliatoio", "archivio", "cucinino", "deposito"] },
  giacca: { label: "Giacca e cartellina", cost: 520, what: "Di giorno, negli uffici, sei un appuntamento delle undici. Di notte sei un ladro ben vestito.", rooms: ["atrio", "corridoio", "cortile", "uffici", "riunioni", "direzione", "cucinino", "sala"] },
};
export const DRESS_IDS = Object.keys(DRESSES) as Dress[];
const COAT_DEPTS = new Set<DeptId>(["corsia", "ricette", "esperimenti"]);

export type Run = {
  mode: Mode; node: string; name: string; dept: DeptId; tier: number; sec: number; way: Way; at: number; hour: number; day: boolean; open: boolean; wet: boolean;
  t: number; x: number; y: number; a: number; hide: number | null; dress: Dress | null; breath: number; tools: Partial<Record<ToolId, number>>;
  foes: Foe[]; free: number[]; ajar: Record<string, number>; camOff: number; blind: number[]; power: number; warm: Record<string, number>;
  known: string[]; plan: boolean; eyes: boolean; /** il nome che dici all'ingresso, di giorno */ cover?: { name: string; mul: number } | null; badge: boolean; keys: boolean; code: string; codeKnown: boolean; safe: string; tries: Record<string, { v: string; r: string }[]>;
  alert: number; alarm: number | null; caught: number | null; seen: number; marks: Mark[]; path: number[]; spots: number[]; used: number[]; log: { t: number; text: string; tone: "ok" | "no" | "info" }[];
  loot: { k: "trofeo" | "carte" | "contanti" | "impianto" | "commissione"; label: string; val: number }[]; flaws: { id: string; o: number; seen: boolean }[]; notes: string[];
  mate: number | null; end: End | null; ticks: number; prog: Record<string, number>; quest: { o: number; what: string } | null; forced: number; wiped: boolean; flags: string[];
};
export type EndHow = "fuori" | "preso" | "scortato" | "rinuncia" | "fermato" | "sfuggito" | "alba";
export type End = { how: EndHow; text: string; gains: string[]; stars: number };
export const BREATH = 12;
export const MAX_T = 420;
export const RONDA_T = 190;

// le piante si calcolano una volta e si tengono da parte
const memo = new Map<string, Level>();
export function levelOf(r: Pick<Run, "name" | "dept" | "tier" | "sec">): Level {
  const k = `${r.name}|${r.dept}|${r.tier}|${r.sec}`;
  let l = memo.get(k);
  if (!l) { if (memo.size > 40) memo.delete(memo.keys().next().value!); memo.set(k, (l = buildLevel(r.name, r.dept, r.tier, r.sec))); }
  return l;
}

// ------------------------------------------------------------------ vedere e sentire
export const roomAt = (l: Level, c: number) => l.rooms[l.cells[c]!] ?? null;
const doorAt = (l: Level, c: number) => l.doors.find((d) => d.c === c) ?? null;
/** Una porta chiusa ferma lo sguardo: aperta è solo mentre qualcuno ci passa, o se è rimasta accostata. */
export function opaque(l: Level, r: Run, c: number): boolean {
  if (l.solid[c] === 2) return true;
  if (!isDoor(l.cells[c]!)) return false;
  return !(at(r.x, r.y) === c || r.foes.some((f) => at(f.x, f.y) === c) || (r.ajar[c] ?? -1) >= r.t);
}
/** Linea di vista fra due quadretti. Restituisce 0 niente, 0,5 al riparo di qualcosa di basso, 1 in piena vista. */
export function los(l: Level, r: Run, x0: number, y0: number, x1: number, y1: number): number {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  let cover = 1;
  for (let i = 1; i < n; i += 1) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n);
    const y = Math.round(y0 + ((y1 - y0) * i) / n);
    const c = at(x, y);
    if (opaque(l, r, c)) return 0;
    if (i === n - 1 && l.solid[c] === 1 && l.cells[c] !== ",") cover = 0.45;
  }
  return cover;
}
export function litAt(l: Level, r: Run, c: number): boolean {
  if (r.power > r.t) return false;
  const q = roomAt(l, c);
  if (!q) return false;
  if (r.day || l.rule.includes("lit") || q.type === "guardiola") return true;
  if (l.rule.includes("auto") && (r.warm[q.id] ?? -99) > r.t - 7) return true;
  return false;
}
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Quanto sono visibile per qualcuno, in punti di sospetto per scatto. */
export function exposure(l: Level, r: Run, f: Foe, fast: boolean): number {
  if (r.hide !== null || f.st === "dorme" || f.off > r.t || f.st === "fuori" || f.st === "via") return 0;
  const dx = r.x - f.x;
  const dy = r.y - f.y;
  const d = Math.hypot(dx, dy);
  if (f.k === "cane") return d <= 2.3 && los(l, r, f.x, f.y, r.x, r.y) ? 60 : 0;
  const lit = litAt(l, r, at(r.x, r.y));
  const far = lit ? 7.5 : f.k === "gente" ? 2.5 : 4.5;
  if (d > far) return 0;
  if (d > 1.1 && Math.abs(turn(Math.atan2(dy, dx) - f.a)) > (f.k === "gente" ? 0.75 : 0.9)) return 0;
  const v = los(l, r, f.x, f.y, r.x, r.y);
  if (!v) return 0;
  let e = lit ? (d <= 2 ? 100 : d <= 4 ? 55 : d <= 6 ? 32 : 18) : d <= 1.5 ? 100 : d <= 3 ? 50 : 26;
  e *= v * (fast ? 1.5 : 1);
  if (f.k === "gente") e *= 0.55;
  if (f.st !== "insegue") e *= pass(l, r, f, d);
  return f.sus < 38 ? Math.min(e, 62) : e; // il primo sguardo insospettisce soltanto: c'è sempre un passo per sparire
}
/** Quanto regge quello che hai addosso, nella stanza in cui sei: 1 non serve a niente. Un'identità credibile aiuta sempre. */
export const pass = (l: Level, r: Run, f: Foe | null, d = 9): number => dressed(l, r, f, d) * (r.cover?.mul ?? 1);
function dressed(l: Level, r: Run, f: Foe | null, d: number): number {
  const q = roomAt(l, at(r.x, r.y));
  if (r.open && q && (q.type === "atrio" || q.type === "sala" || q.type === "cortile")) return 0; // di giorno, dove entra il pubblico, sei il pubblico
  if (!r.dress || !q) return 1;
  const def = DRESSES[r.dress];
  if (r.dress === "giacca" && !r.day) return 0.9;
  if (r.dress === "camice" && !COAT_DEPTS.has(r.dept)) return 0.7;
  if (r.dress === "guardia") return f && (f.k === "guardia" || f.k === "agente") && d <= 2.3 ? 0.9 : 0.08;
  if (def.rooms && !def.rooms.includes(q.type)) return 0.75;
  return d <= 1.2 ? 0.22 : 0.08;
}
export const camAngle = (k: Cam, t: number) => k.dir + k.arc * Math.sin(((t + k.ph) / k.per) * Math.PI * 2);
export const CAM_R = 6.2;
export const CAM_W = 0.42;
export function camSees(l: Level, r: Run, k: Cam, i: number, x: number, y: number): boolean {
  if (r.camOff > r.t || r.power > r.t || r.blind.includes(i)) return false;
  const d = Math.hypot(x - k.x, y - k.y);
  return d <= CAM_R && (d < 0.5 || Math.abs(turn(Math.atan2(y - k.y, x - k.x) - camAngle(k, r.t))) < CAM_W) && los(l, r, k.x, k.y, x, y) > 0;
}
export const beamOn = (b: { per: number; on: number }, t: number) => t % b.per < b.on;

// ------------------------------------------------------------------ le strade
/** Chi cammina apre le porte che può aprire. */
export function canPass(l: Level, r: Run, c: number, foe: boolean): boolean {
  if (l.solid[c]) return false;
  if (!isDoor(l.cells[c]!)) return true;
  const d = doorAt(l, c)!;
  if (d.k !== "porta") return false; // dagli ingressi si esce soltanto, e apposta
  return foe || !d.lock || r.free.includes(c) || (d.lock === "badge" && r.badge) || (d.lock === "chiave" && r.keys) || (d.lock === "codice" && r.codeKnown);
}
export function route(l: Level, r: Run, from: number, to: number, foe: boolean, cost?: (c: number) => number): number[] | null {
  if (from === to) return [];
  const best = new Float64Array(GW * GH).fill(Infinity);
  const prev = new Int16Array(GW * GH).fill(-1);
  best[from] = 0;
  const q: number[] = [from];
  while (q.length) {
    let bi = 0;
    if (cost) for (let i = 1; i < q.length; i += 1) if (best[q[i]!]! < best[q[bi]!]!) bi = i;
    const c = q.splice(bi, 1)[0]!;
    if (c === to) break;
    for (const [dx, dy] of DIRS) {
      const x = xOf(c) + dx;
      const y = yOf(c) + dy;
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      const n = at(x, y);
      if (!canPass(l, r, n, foe)) continue;
      const w = best[c]! + 1 + (cost ? cost(n) : 0);
      if (w < best[n]!) (best[n] = w), (prev[n] = c), q.push(n);
    }
  }
  if (best[to] === Infinity) return null;
  const out: number[] = [];
  for (let c = to; c !== from; c = prev[c]!) out.push(c);
  return out.reverse();
}

// ------------------------------------------------------------------ un rumore
export function noise(l: Level, r: Run, x: number, y: number, rad: number, k: Mark["k"] = "rumore"): boolean {
  let n = rad - (l.rule.includes("loud") ? 2 : 0);
  if (n <= 0) return false;
  const here = l.cells[at(x, y)];
  let heard = false;
  for (const f of r.foes) {
    if (f.st === "insegue" || f.st === "fuori" || f.st === "via" || f.st === "telefona" || f.k === "ladro" || f.k === "collega" || f.off > r.t) continue;
    const reach = (n + (f.k === "cane" ? 2 : 0)) * (l.cells[at(f.x, f.y)] === here ? 1 : 0.62) * (f.st === "dorme" ? 0.45 : 1);
    if (Math.hypot(f.x - x, f.y - y) > reach) continue;
    if (f.k === "gente") { f.a = Math.atan2(y - f.y, x - f.x); f.w = 4; continue; }
    if (f.st !== "cerca") f.from = f.st === "dorme" ? "giro" : f.st;
    (f.st = "cerca"), (f.tx = x), (f.ty = y), (f.w = 0), (heard = true);
  }
  if (k !== "passi") r.marks.push({ t: r.t, c: at(x, y), k });
  return heard;
}

// ------------------------------------------------------------------ uno scatto
export type Beat = { stop: string | null };
const say = (r: Run, text: string, tone: "ok" | "no" | "info" = "info") => { r.log = [{ t: r.t, text, tone }, ...r.log].slice(0, 12); };
export const tell = say;
function stepTo(l: Level, r: Run, f: Foe, c: number, cost?: (c: number) => number): boolean {
  const p = route(l, r, at(f.x, f.y), c, true, cost);
  if (!p) return false;
  const n = p[0];
  if (n === undefined) return true;
  const x = xOf(n);
  const y = yOf(n);
  if (x === r.x && y === r.y) { f.a = Math.atan2(y - f.y, x - f.x); return false; }
  if (r.foes.some((q) => q !== f && q.x === x && q.y === y && q.st !== "via" && q.st !== "fuori") && p.length > 1 && f.i % 2 === r.t % 2) return false; // due in un corridoio stretto: si aspetta
  f.a = Math.atan2(y - f.y, x - f.x);
  (f.x = x), (f.y = y);
  return p.length === 1;
}
const phoneOf = (l: Level) => l.objs.find((o) => o.k === "telefono") ?? null;
/** Il quadretto libero da cui si tocca un oggetto. */
export function beside(l: Level, o: { x: number; y: number; w: number }): number[] {
  const out: number[] = [];
  for (let i = 0; i < o.w; i += 1) for (const [dx, dy] of DIRS) { const c = at(o.x + i + dx, o.y + dy); if (!l.solid[c] && !isDoor(l.cells[c] ?? "#")) out.push(c); }
  if (!l.solid[at(o.x, o.y)]) out.unshift(at(o.x, o.y));
  return [...new Set(out)];
}
export const touching = (l: Level, x: number, y: number, o: { x: number; y: number; w: number }) => beside(l, o).includes(at(x, y));
export function raise(l: Level, r: Run, n: number, why: string) {
  if (r.mode === "ronda") return;
  r.alert = Math.min(100, Math.max(0, r.alert + n));
  if (r.alert >= 100 && r.alarm === null) (r.alarm = r.t + 24), say(r, `${why} Allarme: fra poco arrivano da fuori.`.trim(), "no");
  else if (why && n >= 10 && !r.log.slice(0, 2).some((x) => x.text === why && r.t - x.t < 6)) say(r, why, "no");
}
/** Fa passare uno scatto. fast: si è appena corso; quiet: si è rimasti fermi. */
export function tick(l: Level, r: Run, fast = false, still = false): Beat {
  r.t += 1;
  let stop: string | null = null;
  const halt = (why: string) => (stop ??= why);
  const here = roomAt(l, at(r.x, r.y));
  if (here) (r.warm[here.id] = r.t), !r.known.includes(here.id) && r.known.push(here.id);
  if (isDoor(l.cells[at(r.x, r.y)]!)) r.ajar[at(r.x, r.y)] = r.t + 1;
  if (still && r.t % 2 === 0) r.breath = Math.min(BREATH, r.breath + 1);
  else if (!fast && r.t % 4 === 0) r.breath = Math.min(BREATH, r.breath + 1);
  if (r.mode === "ronda") return ronda(l, r, halt), { stop };
  // i raggi
  if (r.hide === null) for (const b of l.beams) if (b.y === r.y && r.x >= b.x0 && r.x <= b.x1 && beamOn(b, r.t) && r.power <= r.t && r.camOff <= r.t) { raise(l, r, 34, "Hai interrotto un raggio."); noise(l, r, r.x, r.y, 9); r.seen += 1; r.spots.push(at(r.x, r.y)); halt("raggio"); }
  // le telecamere
  if (r.hide === null) for (const [i, k] of l.cams.entries()) if (camSees(l, r, k, i, r.x, r.y)) {
    const p = pass(l, r, null);
    if (p < 0.02) continue;
    const was = r.alert;
    raise(l, r, p < 0.3 ? 2 : 13, "La telecamera ti ha preso in pieno.");
    const again = r.marks.some((x) => x.k === "telecamera" && x.t < r.t && r.t - x.t < 5); // ci si ferma quando ti prende, non a ogni passo
    r.marks.push({ t: r.t, c: at(k.x, k.y), k: "telecamera" });
    if (p >= 0.3) { if (!again) halt("telecamera"); if (Math.floor(was / 25) !== Math.floor(r.alert / 25)) { r.spots.push(at(r.x, r.y)); const g = r.foes.filter((f) => f.k === "guardia" && (f.st === "giro" || f.st === "sosta") && f.off <= r.t).sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[0]; if (g) (g.from = g.st), (g.st = "cerca"), (g.tx = r.x), (g.ty = r.y), (g.w = 0); } }
  }
  for (const f of r.foes) {
    if (f.off > r.t) continue;
    // quello che vede
    const e = exposure(l, r, f, fast);
    if (e > 0) {
      const was = f.sus;
      f.sus = Math.min(120, f.sus + e);
      if (f.sus >= 100 && f.st !== "insegue" && f.st !== "telefona") {
        r.seen += 1;
        r.spots.push(at(r.x, r.y));
        r.marks.push({ t: r.t, c: at(f.x, f.y), k: "visto" });
        if (f.k === "gente") (f.st = "telefona"), raise(l, r, 6, ""), halt("telefona"), say(r, "Qualcuno ti ha visto e cerca un telefono.", "no");
        else (f.st = "insegue"), raise(l, r, f.k === "cane" ? 20 : 26, ""), halt("visto"), say(r, f.k === "cane" ? "Il cane abbaia." : "«Ehi, tu!»", "no");
        if (f.k === "cane") noise(l, r, f.x, f.y, 10);
      } else if (f.sus >= 38 && was < 38 && (f.st === "giro" || f.st === "sosta")) (f.from = f.st), (f.st = "cerca"), (f.w = 0), raise(l, r, 5, ""), halt("sospetto");
      if (f.st === "cerca" || f.st === "insegue") (f.tx = r.x), (f.ty = r.y);
      if (e >= 12 && was < 12) halt("sguardo");
    } else f.sus = Math.max(0, f.sus - (f.st === "insegue" ? 3 : 6));
    // quello che fa
    switch (f.st) {
      case "giro": {
        const path = l.routes[f.r % l.routes.length]!;
        if (stepTo(l, r, f, path[f.goal % path.length]!)) (f.st = "sosta"), (f.w = l.rule.includes("nap") && (f.goal * 7 + r.t) % 5 === 0 ? 22 : 3 + (f.goal % 3)), f.w > 15 && (f.st = "dorme");
        break;
      }
      case "sosta":
        f.w -= 1;
        f.a += f.w % 2 ? 1.3 : -0.8;
        if (f.w <= 0) (f.st = "giro"), (f.goal += 1);
        break;
      case "dorme":
        f.w -= 1;
        if (f.w <= 0) (f.st = "giro"), (f.goal += 1);
        break;
      case "cerca":
        if (f.w > 0) { f.w -= 1; f.a += 1.1; if (f.w === 0) (f.st = f.k === "agente" ? "cerca" : f.from === "lavora" ? "lavora" : "giro"), f.k === "agente" && roam(l, r, f); break; }
        if (stepTo(l, r, f, at(f.tx, f.ty)) || !route(l, r, at(f.x, f.y), at(f.tx, f.ty), true)) f.w = f.k === "cane" ? 4 : 6;
        break;
      case "insegue": {
        const sees = r.hide === null && los(l, r, f.x, f.y, r.x, r.y) > 0 && Math.hypot(f.x - r.x, f.y - r.y) < 10;
        if (sees) (f.tx = r.x), (f.ty = r.y), (f.run = 0);
        else f.run += 1;
        if (Math.abs(f.x - r.x) + Math.abs(f.y - r.y) > 1 && (f.k === "cane" || r.t % 4)) stepTo(l, r, f, at(f.tx, f.ty)); // chi insegue ha gli stivali: un passo su quattro lo perde
        if (Math.abs(f.x - r.x) + Math.abs(f.y - r.y) <= 1 && (r.hide === null || f.run < 3)) { if (r.caught === null) (r.caught = f.i), (r.hide = null), halt("preso"); break; }
        if (f.x === f.tx && f.y === f.ty && !sees) (f.st = "cerca"), (f.from = "giro"), (f.w = 7), (f.sus = 45), raise(l, r, 6, "");
        else if (r.t % 4 === 0) raise(l, r, 5, "Ti stanno correndo dietro.");
        break;
      }
      case "lavora":
        f.w -= 1;
        if (f.w > 0) { if (f.w % 5 === 0) f.a += 0.9; break; }
        // ogni tanto ci si alza a prendere un caffè
        { const post = l.posts[(f.r + f.goal) % l.posts.length]!; if (stepTo(l, r, f, post)) (f.w = 16 + ((f.r * 5 + f.goal * 3) % 14)), (f.goal += 1); }
        break;
      case "telefona": {
        const ph = phoneOf(l);
        const to = ph ? beside(l, ph)[0] : undefined;
        if (to === undefined || stepTo(l, r, f, to)) { raise(l, r, 55, "Qualcuno ha chiamato la guardiola."); r.marks.push({ t: r.t, c: at(f.x, f.y), k: "chiamata" }); (f.st = "lavora"), (f.w = 20), (f.sus = 0), (f.off = r.t + 12); halt("chiamata"); }
        break;
      }
      default: break;
    }
  }
  // da fuori arrivano in due, dall'ingresso
  if (r.alarm !== null && r.t >= r.alarm && !r.foes.some((f) => f.k === "agente")) {
    for (let i = 0; i < 2; i += 1) r.foes.push({ i: r.foes.length, k: "agente", who: null, x: xOf(l.entry.main), y: yOf(l.entry.main), a: -Math.PI / 2, st: "cerca", r: i, w: i * 2, tx: r.x, ty: r.y, sus: 0, off: 0, from: "cerca", run: 0, goal: i * 3, loot: false });
    say(r, "Sono arrivati. Entrano dall'ingresso principale.", "no");
    halt("agenti");
  }
  r.marks = r.marks.filter((m) => m.t > r.t - 6).slice(-14);
  return { stop };
}
function roam(l: Level, r: Run, f: Foe) {
  const all = l.routes.flat();
  f.goal += 1;
  const c = all[(f.goal * 5 + f.r * 3) % all.length]!;
  (f.tx = xOf(c)), (f.ty = yOf(c)), (f.st = "cerca"), (f.w = 0);
}

// ------------------------------------------------------------------ la notte di guardia
/** Che cosa vede una guardia: tutto dove c'è luce, il cono della torcia dove non ce n'è. */
export function guardSees(l: Level, r: Run, x0: number, y0: number, a: number, x: number, y: number): boolean {
  const d = Math.hypot(x - x0, y - y0);
  const lit = litAt(l, r, at(x, y));
  if (d > (lit ? 8 : 5.5)) return false;
  if (d > 1.6 && Math.abs(turn(Math.atan2(y - y0, x - x0) - a)) > (lit ? 1.25 : 0.7)) return false;
  return los(l, r, x0, y0, x, y) > 0;
}
export const exits = (l: Level) => [l.entry.main, l.entry.service, l.entry.roof];
/** Chi è di turno con te: va dove lo mandi, poi riprende il giro per conto suo. */
function round(l: Level, r: Run, mate: Foe | undefined, busy: boolean) {
  if (!mate || mate.off > r.t) return;
  if (mate.w > 0) { (mate.w -= 1), (mate.a += 1); return; }
  if (!stepTo(l, r, mate, at(mate.tx, mate.ty))) return;
  const path = l.routes.at(-1)!;
  mate.goal += 1;
  const c = path[mate.goal % path.length]!;
  (mate.tx = xOf(c)), (mate.ty = yOf(c)), (mate.w = busy ? 5 : 3);
}
function ronda(l: Level, r: Run, halt: (why: string) => void) {
  const thief = r.foes.find((f) => f.k === "ladro")!;
  const mate = r.foes.find((f) => f.k === "collega");
  if (thief.st === "fuori") {
    // non è ancora entrato: poi una porta, da qualche parte
    if (r.t < thief.off) return void round(l, r, mate, false);
    thief.st = "lavoro";
    r.marks.push({ t: r.t, c: at(thief.x, thief.y), k: "porta" });
    say(r, "Una corrente d'aria. Qualcuno ha aperto qualcosa.", "no");
  }
  const mine = guardSees(l, r, r.x, r.y, r.a, thief.x, thief.y);
  const his = mate && mate.off <= r.t && guardSees(l, r, mate.x, mate.y, mate.a, thief.x, thief.y);
  if (thief.st !== "preso" && thief.st !== "via") {
    if (mine && thief.st !== "scappa") halt("visto"), (r.seen += 1), r.marks.push({ t: r.t, c: at(thief.x, thief.y), k: "visto" }), say(r, "Eccolo! Una sagoma, e poi solo passi.", "ok");
    if ((mine || his) && thief.st !== "scappa") {
      // le prime volte corre a nascondersi lontano, poi ne ha abbastanza e cerca l'uscita
      (thief.st = "scappa"), (thief.run = 13), (thief.w = 0), (thief.sus += 1);
      const eyes = mate ? [r, mate] : [r];
      const cells = [...l.cells.keys()].filter((c) => roomAt(l, c) && !l.solid[c]);
      const score = (c: number) => Math.min(...eyes.map((e) => Math.hypot(e.x - xOf(c), e.y - yOf(c)))) - Math.hypot(thief.x - xOf(c), thief.y - yOf(c)) * 0.45 + ((c * 7 + r.t) % 5) * 0.3;
      thief.tx = -1;
      if (thief.sus < 3 && !thief.loot) { const c = cells.sort((p, q) => score(q) - score(p))[0]!; (thief.tx = xOf(c)), (thief.ty = yOf(c)); }
    }
    if (his) r.marks.push({ t: r.t, c: at(thief.x, thief.y), k: "chiamata" });
    if (Math.abs(thief.x - r.x) + Math.abs(thief.y - r.y) <= 1 && mine) return void ((thief.st = "preso"), (r.caught = thief.i), halt("preso"));
    if (mate && Math.abs(thief.x - mate.x) + Math.abs(thief.y - mate.y) <= 1 && his) return void ((thief.st = "preso"), (r.caught = thief.i), halt("preso"));
    const danger = (c: number) => { const d = Math.hypot(xOf(c) - r.x, yOf(c) - r.y); const m = mate ? Math.hypot(xOf(c) - mate.x, yOf(c) - mate.y) : 99; const k = Math.min(d, m); return (k < 7 ? (7 - k) * 1.6 : 0) + (doorAt(l, c)?.lock && !r.free.includes(c) ? 4 : 0); };
    const move = (to: number) => {
      const p = route(l, r, at(thief.x, thief.y), to, true, danger);
      const n = p?.[0];
      if (n === undefined) return true;
      const d = doorAt(l, n);
      if (d?.lock && !r.free.includes(n)) {
        thief.w += 1;
        if (thief.w === 1) noise(l, r, xOf(n), yOf(n), 4), r.marks.push({ t: r.t, c: n, k: "rumore" });
        if (thief.w < (r.used.includes(1000 + n) ? 9 : 4)) return false;
        (thief.w = 0), r.free.push(n);
      }
      if (xOf(n) === r.x && yOf(n) === r.y) return false;
      (thief.a = Math.atan2(yOf(n) - thief.y, xOf(n) - thief.x)), (thief.x = xOf(n)), (thief.y = yOf(n));
      if (d) (r.ajar[n] = r.t + 9), r.marks.push({ t: r.t, c: n, k: "porta" });
      return p!.length === 1;
    };
    if (thief.st === "scappa") {
      // corre finché ha fiato, poi si nasconde e ricomincia
      const out = exits(l).map((c) => ({ c, n: route(l, r, at(thief.x, thief.y), c, true, danger)?.length ?? 99 })).sort((a, b) => a.n - b.n)[0]!.c;
      const hide = thief.tx >= 0 ? at(thief.tx, thief.ty) : null;
      const to = hide ?? out;
      const gone = move(to) || (thief.run > 0 && r.t % 2 === 0 && move(to));
      thief.run -= 1;
      r.marks.push({ t: r.t, c: at(thief.x, thief.y), k: "passi" });
      if (hide === null && gone && at(thief.x, thief.y) === out) (thief.st = "via"), halt("via");
      else if ((thief.run <= 0 || (hide !== null && gone)) && !mine && !his) (thief.st = "lavoro"), (thief.off = r.t + 6);
    } else if (thief.off <= r.t && (r.t + thief.r) % 5 !== 0) {
      const goal = l.objs[thief.goal]!;
      if (!thief.loot) {
        if (touching(l, thief.x, thief.y, goal)) { thief.w += 1; if (thief.w % 3 === 1) r.marks.push({ t: r.t, c: at(goal.x, goal.y), k: "rumore" }); if (thief.w >= 9) (thief.loot = true), (thief.w = 0), say(r, "Da qualche parte si è chiuso un cassetto.", "no"); }
        else { const b = beside(l, goal).map((c) => ({ c, n: route(l, r, at(thief.x, thief.y), c, true, danger)?.length ?? 99 })).sort((p, q) => p.n - q.n)[0]; if (b) move(b.c); }
      } else { const out = exits(l)[thief.r % 3]!; if (move(out) && at(thief.x, thief.y) === out) (thief.st = "via"), halt("via"); }
      if (r.t % 7 === thief.r % 7 && r.marks.at(-1)?.t !== r.t && Math.hypot(thief.x - r.x, thief.y - r.y) < 6.5) r.marks.push({ t: r.t, c: at(thief.x, thief.y), k: "passi" });
    }
    for (const [i, k] of l.cams.entries()) if (camSees(l, r, k, i, thief.x, thief.y) && r.t % 2 === 0) r.marks.push({ t: r.t, c: at(k.x, k.y), k: "telecamera" }), say(r, `Dai monitor: qualcosa si muove, ${roomAt(l, at(k.x, k.y))?.label ?? "in corridoio"}.`);
  }
  if (his) (mate!.tx = thief.x), (mate!.ty = thief.y), (mate!.w = 0);
  round(l, r, mate, true);
  if (r.t >= RONDA_T && r.caught === null && thief.st !== "via") halt("alba");
  r.marks = r.marks.filter((m) => m.t > r.t - 9).slice(-20);
}

// ------------------------------------------------------------------ muoversi
export type Frame = { x: number; y: number; a: number; foes: SeenFoe[]; via?: [number, number] }; // via: di corsa si fanno due quadretti, e questo è quello in mezzo
export type SeenFoe = { i: number; k: FoeKind; x: number; y: number; a: number; st: FoeSt; sus: number; vague: boolean };
/** Chi si vede da dove sei, e chi si sente soltanto. */
export function seenFoes(l: Level, r: Run): SeenFoe[] {
  const out: SeenFoe[] = [];
  for (const f of r.foes) {
    if (f.st === "via" || f.st === "fuori") continue;
    const d = Math.hypot(f.x - r.x, f.y - r.y);
    const show = { i: f.i, k: f.k, x: f.x, y: f.y, a: f.a, st: f.st, sus: Math.round(f.sus), vague: false };
    if (r.mode === "ronda") { if (f.k === "collega" || f.st === "preso" || guardSees(l, r, r.x, r.y, r.a, f.x, f.y)) out.push(show); continue; }
    if (r.eyes || (d < 11 && los(l, r, r.x, r.y, f.x, f.y) > 0)) out.push(show);
    else if (d < 6 - (l.rule.includes("loud") ? 2.5 : 0) && f.st !== "lavora" && f.st !== "dorme") out.push({ ...show, vague: true, a: 0, sus: 0 });
  }
  return out;
}
const snapF = (l: Level, r: Run): Frame => ({ x: r.x, y: r.y, a: r.a, foes: seenFoes(l, r) });
/** Cammina (o corre) fino a un quadretto, fermandosi se cambia qualcosa. */
export function walk(l: Level, r: Run, to: number, fast: boolean): { frames: Frame[]; stop: string | null } | null {
  // si gira intorno a chi si vede; chi si è appena sbilanciato non sbarra la strada
  const block = r.foes.filter((f) => f.st !== "via" && f.st !== "fuori" && f.off <= r.t);
  const p = route(l, r, at(r.x, r.y), to, false, (c) => (block.some((f) => at(f.x, f.y) === c) ? 60 : block.some((f) => f.k !== "gente" && Math.abs(f.x - xOf(c)) + Math.abs(f.y - yOf(c)) === 1) ? 2 : 0));
  if (!p?.length) return null;
  r.hide = null;
  const frames: Frame[] = [];
  const before = new Set(seenFoes(l, r).filter((f) => !f.vague).map((f) => f.i));
  let stop: string | null = null;
  const soft = r.tools.suole ?? 0;
  for (let i = 0; i < p.length && !stop; ) {
    const n = fast && r.breath > 0 ? 2 : 1;
    const from = i;
    for (let k = 0; k < n && i < p.length; k += 1, i += 1) {
      const c = p[i]!;
      if (r.foes.some((f) => at(f.x, f.y) === c && f.st !== "via" && f.st !== "fuori" && f.off <= r.t)) { stop = "occupato"; break; }
      const b = l.beams.find((q) => q.y === yOf(c) && xOf(c) >= q.x0 && xOf(c) <= q.x1 && r.y !== q.y);
      if (b && beamOn(b, r.t + 1) && r.power <= r.t && r.camOff <= r.t && frames.length) { stop = "raggio davanti"; break; }
      r.a = Math.atan2(yOf(c) - r.y, xOf(c) - r.x);
      (r.x = xOf(c)), (r.y = yOf(c));
      r.path.push(c);
    }
    if (stop && !frames.length && at(r.x, r.y) !== p[0]) return null;
    if (stop) break;
    if (n === 2) r.breath -= 1;
    const hot = n === 2;
    const loud = (hot ? 5 - soft : 1.4 - soft * 0.7) + (l.rule.includes("squeak") ? 1.2 : 0);
    if (r.mode !== "ronda" && loud > 0.6) noise(l, r, r.x, r.y, loud, "passi");
    stop = tick(l, r, hot).stop;
    frames.push({ ...snapF(l, r), ...(i - from > 1 ? { via: [xOf(p[from]!), yOf(p[from]!)] as [number, number] } : {}) });
    if (!stop && seenFoes(l, r).some((f) => !f.vague && !before.has(f.i))) stop = "qualcuno";
    if (frames.length >= 30) break;
  }
  return { frames, stop };
}
/** Fa passare del tempo restando fermi: per aspettare, per lavorare a qualcosa. */
export function linger(l: Level, r: Run, n: number, quiet = false): { frames: Frame[]; stop: string | null; done: boolean } {
  const frames: Frame[] = [];
  for (let i = 0; i < n; i += 1) {
    const { stop } = tick(l, r, false, true);
    frames.push(snapF(l, r));
    if (stop && !(quiet && stop === "qualcuno") && i < n - 1) return { frames, stop, done: false };
    if (stop) return { frames, stop, done: true };
  }
  return { frames, stop: null, done: true };
}

// ------------------------------------------------------------------ cominciare
export function newRun(o: Pick<Run, "mode" | "node" | "name" | "dept" | "tier" | "sec" | "way" | "at" | "hour" | "day" | "open" | "wet" | "dress" | "tools" | "badge" | "eyes" | "plan" | "codeKnown">, who: { guards: (string | null)[]; staff: (string | null)[]; thief?: string | null }): Run {
  const l = levelOf(o);
  const q = rng(((o.at / 1000) | 0) ^ o.node.length);
  const c = o.mode === "ronda" ? l.routes[0]![0]! : l.entry[o.way];
  const digits = [..."0123456789"].sort(() => q() - 0.5).slice(0, 4).join("");
  const r: Run = {
    ...o, t: 0, x: xOf(c), y: yOf(c), a: o.way === "main" ? -Math.PI / 2 : 0, hide: null, breath: BREATH, foes: [], free: [], ajar: {}, camOff: 0, blind: [], power: 0, warm: {}, known: [], keys: o.mode === "ronda",
    code: digits, safe: [q(), q(), q()].map((n) => Math.floor(n * 10)).join(""), tries: {}, alert: 0, alarm: null, caught: null, seen: 0, marks: [], path: [c], spots: [], used: [], log: [], loot: [], flaws: [], notes: [], mate: null, end: null, ticks: 0, prog: {}, quest: null, forced: 0, wiped: false, flags: [],
  };
  const foe = (k: FoeKind, w: string | null, cell: number, st: FoeSt, n: number): Foe => ({ i: r.foes.length, k, who: w, x: xOf(cell), y: yOf(cell), a: Math.PI / 2, st, r: n, w: 3, tx: 0, ty: 0, sus: 0, off: 0, from: "giro", run: 0, goal: 0, loot: false });
  if (o.mode === "ronda") {
    const ways: Way[] = ["service", "roof", "main"];
    const goals = l.objs.filter((z) => ["teca", "schedario", "rack", "cassaforte"].includes(z.k));
    // entra da dove non sei, e vuole qualcosa che sta lontano da lì
    const far = (z: { x: number; y: number }, e: number) => Math.hypot(z.x - xOf(e), z.y - yOf(e));
    const doorsBy = ways.map((w) => l.entry[w]).sort((p, z) => far(r, z) - far(r, p));
    const from = doorsBy[q() < 0.65 ? 0 : 1]!;
    const thief = foe("ladro", who.thief ?? null, from, "fuori", Math.floor(q() * 9));
    const want = [...goals].sort((p, z) => far(z, from) - far(p, from)).slice(0, 4);
    (thief.goal = want[Math.floor(q() * want.length)]!.i), (thief.off = 12 + Math.floor(q() * 14)), (thief.w = 0);
    r.foes.push(thief);
    const m = foe("collega", who.guards[0] ?? null, l.routes.at(-1)!.at(-1)!, "giro", 1);
    (m.tx = m.x), (m.ty = m.y), (m.w = 5);
    r.foes.push(m);
    (r.badge = true), (r.codeKnown = true), (r.known = Object.keys(l.rooms)), (r.plan = true);
    return r;
  }
  l.routes.forEach((path, i) => {
    // chi entra non se li trova addosso: il giro comincia dal punto più lontano
    const far = path.map((z, k) => ({ k, d: Math.hypot(xOf(z) - r.x, yOf(z) - r.y) })).sort((a, b) => b.d - a.d)[0]!;
    if (o.day && i > 0) return;
    const f = foe("guardia", who.guards[i] ?? null, path[far.k]!, "sosta", i);
    f.goal = far.k;
    r.foes.push(f);
  });
  if (l.rule.includes("dog") && !o.day) { const f = foe("cane", null, l.routes.at(-1)![0]!, "giro", l.routes.length - 1); f.goal = 1; r.foes.push(f); }
  const n = o.day ? Math.min(7, 4 + Math.floor(o.tier / 2)) : l.rule.includes("staff") ? 2 : 0;
  for (let i = 0; i < Math.min(n, l.posts.length); i += 1) { const f = foe("gente", who.staff[i] ?? null, l.posts[i]!, "lavora", i); (f.w = 10 + ((i * 7) % 15)), (f.a = q() * 6.28); if (Math.hypot(f.x - r.x, f.y - r.y) > 4) r.foes.push(f), (f.i = r.foes.length - 1); }
  r.foes.forEach((f, i) => (f.i = i));
  tick0(l, r);
  return r;
}
function tick0(l: Level, r: Run) {
  const q = roomAt(l, at(r.x, r.y));
  if (q) r.known.push(q.id);
}

// ------------------------------------------------------------------ le combinazioni
/** Tastierino: quattro tasti consumati, l'ordine lo si trova provando. ● al suo posto, · no. */
export const judgeCode = (code: string, v: string) => [...code].map((c, i) => (v[i] === c ? "●" : "○")).join("");
/** Cassaforte: tre ghiere. Per ognuna si sente se il numero giusto è più in su, più in giù, o è quello. */
export const judgeSafe = (safe: string, v: string) => [...safe].map((c, i) => (v[i] === c ? "●" : v[i]! < c ? "▲" : "▼")).join("");

// ------------------------------------------------------------------ quello che arriva al client
export type SiteOpt = { id: string; label: string; sub: string; why: string | null; risk: number };
export type ActRow = { k: "obj" | "door" | "foe" | "cam" | "exit"; ref: number; label: string; opts: SiteOpt[]; pad: { kind: "tastiera" | "ghiere"; hint: string; tries: { v: string; r: string }[] } | null };
export type RunView = {
  mode: Mode; org: string; dept: DeptId; tier: number; hour: number; day: boolean; t: number; max: number; x: number; y: number; a: number; hide: boolean; dress: Dress | null; breath: number; tools: Partial<Record<ToolId, number>>;
  map: string; rooms: { id: string; type: RoomId; label: string; lit: boolean; floor: string; tint: string }[]; objs: (Obj & { used: boolean; flaw: boolean })[]; doors: { c: number; lock: Lock; free: boolean; k: string }[]; cams: { x: number; y: number; a: number; off: boolean }[]; beams: { x0: number; x1: number; y: number; on: boolean }[];
  foes: (SeenFoe & { who: Face | null; name: string | null })[]; marks: Mark[]; alert: number; alarm: number | null; here: string; cover: string | null; safe: number; // safe: quanto regge il travestimento, 0-100
  caught: { title: string; text: string; opts: SiteOpt[] } | null; log: Run["log"]; loot: Run["loot"]; goals: { id: string; label: string; done: boolean }[]; notes: string[]; keys: boolean; badge: boolean; codeKnown: boolean; eyes: boolean; exit: string | null; flaws: { id: string; label: string }[]; end: End | null; path: number[]; spots: number[]; plan: boolean; acts: ActRow[]; par: number; quest: string | null; questAt: number | null; outs: { c: number; k: Way }[]; wet: boolean;
};
/** Quello che si conosce: le stanze viste, più quelle che si vedono adesso. */
export function peek(l: Level, r: Run) {
  for (const c of l.cells.keys()) {
    const q = roomAt(l, c);
    if (!q || r.known.includes(q.id) || Math.hypot(xOf(c) - r.x, yOf(c) - r.y) > 7) continue;
    if (los(l, r, r.x, r.y, xOf(c), yOf(c)) > 0) r.known.push(q.id);
  }
}
export const useOf = (k: Obj["k"]) => objDef(k).use ?? null;
export const objName = (k: Obj["k"]) => OBJ[k].label;

// ------------------------------------------------------------------ la schermata
export type WayRow = { id: Way; label: string; sub: string; why: string | null };
export type PlaceRow = {
  id: string; org: string; dept: DeptId; tier: number; day: boolean; open: boolean; hours: string; vig: number; guards: number; rule: Rule[]; ways: WayRow[]; tips: Tip[]; scouts: { id: string; label: string; sub: string; why: string | null }[];
  why: string | null; been: number; best: number; got: boolean; badge: boolean; job: "commissione" | "collaudo" | null; plan: { name: string; dept: DeptId; tier: number; sec: number } | null; shape: string; hall: string; trophy: string; twist: string; air: string;
};
export type Tip = "pianta" | "giri" | "codice" | "turni" | "badge";
export type SiteJob = { id: string; kind: "commissione" | "collaudo" | "ronda"; node: string; org: string; dept: DeptId; city: string; who: StreetRow | null; text: string; what: string; pay: number; hours: number; until: number | null; why: string | null };
export type RunLog = { at: number; name: string; org: string; city: string; dept: DeptId; tier: number; sec: number; mode: Mode; how: EndHow; t: number; stars: number; seen: number; path: number[]; spots: number[]; loot: string[] };
export type SiteBook = { runs: number; out: number; caught: number; ghost: number; clean: number; fast: number; steps: number; ticks: number; doors: number; codes: number; safes: number; papers: number; racks: number; cams: number; hides: number; vents: number; talks: number; coins: number; naps: number; dogs: number; cuts: number; fires: number; flees: number; asks: number; trials: number; flaws: number; watches: number; thieves: number; freed: number; earned: number; best: number; cities: string[]; ways: Record<Way, number>; how: Partial<Record<EndHow, number>>; places: Record<string, { n: number; best: number; caught: number; stars: number }>; log: RunLog[] };
export const blankSite = (): SiteBook => ({ runs: 0, out: 0, caught: 0, ghost: 0, clean: 0, fast: 0, steps: 0, ticks: 0, doors: 0, codes: 0, safes: 0, papers: 0, racks: 0, cams: 0, hides: 0, vents: 0, talks: 0, coins: 0, naps: 0, dogs: 0, cuts: 0, fires: 0, flees: 0, asks: 0, trials: 0, flaws: 0, watches: 0, thieves: 0, freed: 0, earned: 0, best: 0, cities: [], ways: { main: 0, service: 0, roof: 0 }, how: {}, places: {}, log: [] });
export type TrophyRow = { dept: DeptId; label: string; tell: string; org: string; city: string; at: number };
export type SiteView = {
  city: string; aboard: boolean; night: boolean; hour: number; sky: string; places: PlaceRow[]; run: RunView | null; look: number;
  bag: { tools: Partial<Record<ToolId, number>>; dress: Dress[]; wear: Dress | null }; left: number; jobs: SiteJob[]; job: SiteJob | null; rep: number;
  report: { org: string; pay: number; qs: { id: string; title: string; opts: string[] }[] } | null; loose: (TrophyRow & { id: string; val: number })[]; shelf: TrophyRow[]; judge: { who: StreetRow | null; org: string } | null; book: SiteBook;
};
export type SitePulse = { run: boolean; job: number | null; loose: number } | null;
export const RUNS_DAY = 6;
export const CARRY = 3;
/** I passi entro cui un'uscita vale come veloce. */
export const parOf = (tier: number) => 90 + tier * 15;
