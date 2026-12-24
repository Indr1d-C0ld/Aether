// Il pedinamento e l'appostamento, un passo alla volta. Gira uguale nel browser e sul server: chi gioca manda solo i tasti
// che ha premuto e quando, e il server rifà la strada da capo per sapere com'è andata.

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------ il pedinamento
/** see: da quanto lontano ti riconosce; lose: da quanto lontano lo perdi; coat e crowd: quanto dai nell'occhio. */
export type TailSpec = { seed: number; see: number; lose: number; coat: number; crowd: number; paper: boolean; soft: boolean; /** che cosa fa mentre lo guardi, in ordine */ does: string[] };
export type Seg = { a: number; b: number; k: "va" | "sta" | "volta" | "fa"; i: number };
export type TailPlan = { segs: Seg[]; at: Uint8Array; x: Float32Array; covers: number[]; len: number; T: number };
export const HZ = 10;
export const TAIL = { secs: 64, gap: 130, walk: 3.2, fast: 6, near: 46, warn: 8, note: 6, full: 100, cover: 15, /** per annotare bisogna vederci bene */ read: 150 } as const;
/** I tasti: fermo, passo, svelto, copriti, esci allo scoperto, annota. */
export type Key = 0 | 1 | 2 | 3 | 4 | 5;
export type Input = [number, Key];

export function tailPlan(s: TailSpec): TailPlan {
  const r = rng(s.seed);
  const T = TAIL.secs * HZ;
  const segs: Seg[] = [];
  let t = 0;
  const add = (k: Seg["k"], secs: number, i = -1) => { const b = Math.min(T, t + Math.round(secs * HZ)); if (b > t) segs.push({ a: t, b, k, i }); t = b; };
  // le cose da vedere cadono una per ogni terzo della strada
  const when = s.does.map((_, i) => Math.round(T * (0.12 + (i + r() * 0.55) * (0.8 / Math.max(1, s.does.length)))));
  let next = 0;
  add("va", 4 + r() * 1.5);
  while (t < T) {
    if (next < when.length && t >= when[next]!) { add("fa", 3, next), (next += 1), add("va", 1.6 + r() * 1.4); continue; }
    const z = r();
    if (z < 0.5) add("volta", 1.5 + r() * 0.9);
    else if (z < 0.72) add("sta", 1.6 + r() * 2);
    add("va", 2.2 + r() * 3.4);
  }
  const at = new Uint8Array(T + 1);
  const x = new Float32Array(T + 1);
  let q = TAIL.gap;
  segs.forEach((g, i) => { for (let k = g.a; k < g.b; k += 1) at[k] = i; });
  at[T] = segs.length - 1;
  for (let k = 0; k <= T; k += 1) (x[k] = q), segs[at[k]!]!.k === "va" && (q += TAIL.walk * (0.94 + 0.12 * Math.sin(k / 23)));
  const len = Math.ceil(q) + 260;
  const covers: number[] = [];
  for (let c = 50 + r() * 40; c < len; c += 74 + r() * 62) covers.push(Math.round(c));
  return { segs, at, x, covers, len, T };
}
export type TailState = { t: number; me: number; mode: 0 | 1 | 2; hid: boolean; sus: number; gone: number; peak: number; notes: boolean[]; busy: number; end: null | "ok" | "visto" | "perso"; miss: number; walked: number };
export const tailStart = (s: TailSpec): TailState => ({ t: 0, me: 0, mode: 0, hid: false, sus: 0, gone: 0, peak: 0, notes: s.does.map(() => false), busy: 0, end: null, miss: 0, walked: 0 });
export const nearCover = (p: TailPlan, x: number) => p.covers.some((c) => Math.abs(c - x) <= TAIL.cover);
export const canHide = (s: TailSpec, p: TailPlan, st: TailState) => s.paper || nearCover(p, st.me);
/** Sta per voltarsi? Lo si capisce un attimo prima. */
export const warned = (p: TailPlan, t: number) => { const n = p.at[Math.min(p.T, t + TAIL.warn)]!; return p.segs[n]!.k === "volta" && p.segs[p.at[t]!]!.k !== "volta"; };
export function press(s: TailSpec, p: TailPlan, st: TailState, k: Key) {
  if (st.end) return;
  if (k <= 2) { if (!st.hid) st.mode = k as 0 | 1 | 2; }
  else if (k === 3) { if (canHide(s, p, st)) (st.hid = true), (st.mode = 0); }
  else if (k === 4) st.hid = false;
  else if (!st.busy) {
    const g = p.segs[p.at[st.t]!]!;
    const d = p.x[st.t]! - st.me;
    st.busy = TAIL.note;
    if (g.k === "fa" && d < TAIL.read && !st.notes[g.i]) st.notes[g.i] = true;
    else (st.miss += 1), (st.sus = Math.min(TAIL.full, st.sus + 3));
  }
}
/** Un decimo di secondo. */
export function tick(s: TailSpec, p: TailPlan, st: TailState) {
  if (st.end) return;
  const g = p.segs[p.at[st.t]!]!;
  if (st.busy) st.busy -= 1;
  const v = st.busy || st.hid ? 0 : st.mode === 1 ? TAIL.walk : st.mode === 2 ? TAIL.fast : 0;
  const tx = p.x[st.t]!;
  const me = Math.min(st.me + v, tx - 14);
  st.walked += me - st.me;
  const moved = me > st.me + 0.5;
  st.me = me;
  const d = tx - me;
  let up = 0;
  if (g.k === "volta" && d < s.see) up += (moved ? 6.4 : 2.5) * (1.15 - (d / s.see) * 0.7) * (st.hid ? (nearCover(p, me) ? 0.05 : 0.3) : 1);
  if (d < TAIL.near) up += (s.soft ? 0.7 : 1.5) * (st.hid ? 0.3 : 1);
  if (st.mode === 2 && moved && d < 100) up += 0.35;
  st.sus = Math.max(0, Math.min(TAIL.full, up ? st.sus + up * s.coat * s.crowd : st.sus - 0.17));
  st.peak = Math.max(st.peak, st.sus);
  st.gone = d > s.lose ? st.gone + 1 : 0;
  st.t += 1;
  if (st.sus >= TAIL.full) st.end = "visto";
  else if (st.gone > 28) st.end = "perso";
  else if (st.t >= p.T) st.end = "ok";
}
export type TailEnd = { end: "ok" | "visto" | "perso"; notes: boolean[]; peak: number; walked: number; t: number };
export function runTail(s: TailSpec, inputs: Input[]): TailEnd {
  const p = tailPlan(s);
  const st = tailStart(s);
  let i = 0;
  while (!st.end) {
    while (i < inputs.length && inputs[i]![0] <= st.t) press(s, p, st, inputs[i]![1]), (i += 1);
    tick(s, p, st);
  }
  return { end: st.end, notes: st.notes, peak: Math.round(st.peak), walked: Math.round(st.walked), t: st.t };
}
/** Chi pedina bene, per le prove: tiene la distanza, si ferma quando l'altro sta per voltarsi, annota quello che vede. `clumsy` ogni tanto si distrae. */
export function tailBot(s: TailSpec, clumsy = 0, seed = 1): Input[] {
  const p = tailPlan(s);
  const st = tailStart(s);
  const r = rng(seed);
  const out: Input[] = [];
  const hit = (k: Key) => (out.push([st.t, k]), press(s, p, st, k));
  let blind = false;
  while (!st.end) {
    const g = p.segs[p.at[st.t]!]!;
    const d = p.x[st.t]! - st.me;
    if (st.t % 10 === 0) blind = r() < clumsy;
    const eyes = !blind && (g.k === "volta" || warned(p, st.t));
    if (g.k === "fa" && !st.notes[g.i] && !st.busy && !blind && d < TAIL.read) hit(5);
    if (eyes) { if (st.mode) hit(0); if (!st.hid && canHide(s, p, st)) hit(3); }
    else {
      if (st.hid) hit(4);
      const want = d > 158 ? 2 : d > 92 && (g.k === "va" || d > 125) ? 1 : 0;
      if (st.mode !== want) hit(want);
    }
    tick(s, p, st);
  }
  return out;
}

// ------------------------------------------------------------------ l'appostamento
/** Dodici finestre, tre piani per quattro. Una sola è quella giusta, e lo dice l'indirizzo. */
export type StakeSpec = { seed: number; win: number; shots: number; /** le cose che contano, in ordine: che cosa si vede */ key: string[] };
export type StakeEvent = { a: number; b: number; w: number; k: string; /** l'indice fra le cose che contano, o -1 */ i: number };
export const STAKE = { secs: 58, cols: 4, rows: 3 } as const;
/** Quello che fa chiunque, la sera, senza sapere che lo guardano. */
export const IDLE = ["legge", "telefona", "balla", "annaffia", "cucina", "stira", "tv", "chitarra", "ginnastica", "guarda"] as const;
export function stakePlan(s: StakeSpec): StakeEvent[] {
  const r = rng(s.seed);
  const out: StakeEvent[] = [];
  const T = STAKE.secs;
  // alla finestra giusta: cose qualunque, e in mezzo quelle che contano
  const n = s.key.length;
  const slots = 6;
  const good = new Set<number>();
  while (good.size < n) good.add(1 + Math.floor(r() * (slots - 1)));
  let i = 0;
  for (let k = 0; k < slots; k += 1) {
    const a = 3 + (k * (T - 7)) / slots + r() * 2.2;
    const hot = good.has(k);
    out.push({ a, b: a + (hot ? 3.4 : 3.6 + r() * 1.6), w: s.win, k: hot ? s.key[i]! : IDLE[Math.floor(r() * IDLE.length)]!, i: hot ? i : -1 });
    if (hot) i += 1;
  }
  for (let w = 0; w < STAKE.cols * STAKE.rows; w += 1) {
    if (w === s.win || r() < 0.2) continue;
    for (let t = r() * 9; t < T - 4; t += 7 + r() * 10) out.push({ a: t, b: t + 4 + r() * 3, w, k: r() < 0.16 ? s.key[Math.floor(r() * n)] ?? "legge" : IDLE[Math.floor(r() * IDLE.length)]!, i: -1 });
  }
  return out.sort((p, q) => p.a - q.a);
}
export const windowAt = (w: number) => ({ col: w % STAKE.cols, row: Math.floor(w / STAKE.cols) });
/** Ogni scatto: il secondo e la finestra. Torna quali cose importanti sono finite in una foto. */
export function judgeStake(s: StakeSpec, shots: [number, number][]): boolean[] {
  const plan = stakePlan(s).filter((e) => e.i >= 0);
  const got = s.key.map(() => false);
  for (const [t, w] of shots.slice(0, s.shots)) for (const e of plan) if (e.w === w && t >= e.a - 0.15 && t <= e.b + 0.35) got[e.i] = true;
  return got;
}
