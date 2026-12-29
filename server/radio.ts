// L'etere: si ascolta, si registra, si ricompone, si copia. Le reti senza fili dei negozi, delle case e degli uffici, gli aggeggi
// in tasca a chi passa, gli incarichi di chi vuole farsi provare, la caccia a un trasmettitore nascosto. Tutto dipende da dove si
// è di persona, dall'ora e dal cielo. Regole in shared/radio.ts, testi in radio-text.ts. Ascoltare non lascia tracce; trasmettere sì.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import type { installBlock } from "./block.ts";
import { kpAt } from "./air-gen.ts";
import { SIGN, type installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import { RESIDENTS, TOWNS, residentById, townByName, type Resident } from "./crowd-gen.ts";
import { fmtCr } from "../shared/rules.ts";
import { ORG_KINDS } from "../shared/zones.ts";
import { SHOPS, isOpen, shopsOf, type ShopKind } from "../shared/shops.ts";
import { HUBS, LINES, span } from "../shared/travel.ts";
import {
  ANTS, ANT_IDS, BANDS, BAND_IDS, BATS, BLANK_COST, BLANK_MAX, BODIES, BRIDGES, CARDS, DEMODS, DONGLES, DOSSIER_AT, FILTERS, FLOOR, FOX_H, FOX_W, HOPS, JOBS_DAY, NET_ACTS, NUMBERS, PICS, PIC_H, PIC_IDS, PIC_W,
  REC_MS, REC_N, REFILL_MS, ROW_MAX, ROW_MIN, RXS, SKINS, airNoise, bearing, bestGain, blankRadio, grade, heard, quality, settings, sigAt,
  type ActOpt, type Ant, type Band, type Demod, type DevRow, type Dict, type Filter, type Fix, type Gear, type Hop, type JobRow, type Knobs, type Live, type NearRow, type NetAct, type NetRow, type Quiz, type RadioBook, type RadioView, type RuleId, type Sec, type Tape, type TaskKind,
} from "../shared/radio.ts";
import {
  ADDS, CLONES, DEVICES, DOSSIER, EXAM, FLAWS, FOXES, JOB_SIGS, JOB_TEXT, NUMBERS_TEXT, POCKETS, QSO, QSO_NONE, REPORT_SAYS, ROOTS, ROOT_ANY, ROOT_SHOP, SIGNALS, SSID_ANY, SSID_BORDO, SSID_HOME, SSID_PUB, SSID_SHOP, STYLES, TASK_TEXT, VANS, VENDORS,
  cloneById, devById, foxById, pocketById, vanById, type RCtx, type REff, type ROpt, type SigDef,
} from "./radio-text.ts";
import { PIC_ART } from "../shared/radio-pics.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Clone = { id: string; what: string; city: string; node: string | null; uses: number; until: number };
type RTape = Tape & { node?: string | null };
type NetSt = { at: number; inside: boolean; hs: boolean; pr: number; ask: number; fab: boolean; dict: Omit<Dict, "len" | "clue"> | null; done: string[]; told: boolean; how: string | null };
type Fox = { id: string; city: string; x: number; y: number; fixes: Fix[]; over: { x: number; y: number; d: number } | null; won: boolean; done: boolean };
type Job = JobRow & { ref: string | null; flaws: string[]; ids: { pocket: string } };
type Me = {
  gear: Gear; blanks: number; charge: { v: number; at: number }; expo: { v: number; at: number }; tapes: RTape[]; clones: Clone[]; seen: Record<string, { n: number; best: number; at: number }>; pics: string[];
  got: { slot: string; keys: Record<string, { q: number; eff: boolean }> }; puzzle: { tape: string; pic: string; w: number; opts: string[]; tries: number } | null;
  nets: Record<string, NetSt>; near: Record<string, { at: number; paired: boolean; shut: number; done: boolean }>; hop: Hop | null; bridges: { key: string; ssid: string; city: string; until: number }[];
  fox: Fox | null; foxDay: Record<string, number>; job: Job | null; jobsDay: { day: number; ids: string[] }; rep: number;
  call: string | null; exam: { ids: number[] } | null; examAt: number; qsl: string[]; cqAt: number; numbers: { week: number; got: boolean[]; done: boolean }; dossier: Record<string, number>; sent: Record<string, number>;
  van: { id: string; until: number } | null; book: RadioBook; pass: boolean; scan: string; recAt: number;
};
type State = { me: Record<string, Me> };
type Where = ReturnType<ReturnType<typeof installTravel>["where"]>;
type Heard = { live: Live; def: SigDef; who: Resident | null; org: NodeDoc | null };
type Net = { key: string; ssid: string; sec: Sec; ch: number; bars: number; clients: number; kind: NetRow["kind"]; owner: Resident | null; shop: ShopKind | null; org: NodeDoc | null; factory: boolean; root: string; add: string; style: number; devs: string[]; job: boolean; likes: string | null };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const SLOT = 12 * 60_000;
const today = () => Math.floor(now() / DAY);
const week = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
/** Un numero fra 0 e 1 che dipende solo dalla scritta: la stessa città, alla stessa ora, ha gli stessi segnali per tutti. */
function r01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const of = <T>(a: readonly T[], s: string): T => a[Math.floor(r01(s) * a.length)]!;
const shuffled = <T>(a: readonly T[], s: string): T[] => a.map((x, i) => ({ x, k: r01(`${s}:${i}`) })).sort((p, q) => p.k - q.k).map((p) => p.x);
/** I primi n, scelti a caso ma in proporzione al peso. */
const drawn = <T extends { w: number; id: string }>(a: readonly T[], n: number, s: string): T[] => a.map((x) => ({ x, k: r01(`${s}:${x.id}`) ** (1 / Math.max(0.1, x.w)) })).sort((p, q) => q.k - p.k).slice(0, n).map((p) => p.x);
const COUNT: Record<Band, number> = { corte: 5, vhf: 5, uhf: 5, alta: 4, vicino: 4 };
const PORTS = new Set(LINES.filter((l) => l.kind === "nave").flatMap((l) => l.stops));
const FIRST = (r: Resident) => r.name.split(" ")[0]!;

export function installRadio(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>, travel: ReturnType<typeof installTravel>) {
  const people = crowd.api;
  const state: State = { me: {}, ...(game.store.get<Partial<State>>("radio", "state") ?? {}) };
  let dirty = false;
  const luck = new Map<string, number>(); // nelle prove: il prossimo tiro di qualcuno
  const roll = (a: AgentDoc) => { const z = luck.get(a.id); luck.delete(a.id); return z ?? Math.random(); };
  const dev = () => process.env.AETHER_DEV === "1";
  const blank = (): Me => ({
    gear: { rx: 0, ant: "stilo", ants: ["stilo"], bat: 0, card: 0, dongle: 0, skin: "fosforo", body: "grafite" }, blanks: 2, charge: { v: BATS[0]!.cap, at: now() }, expo: { v: 0, at: now() }, tapes: [], clones: [], seen: {}, pics: [],
    got: { slot: "", keys: {} }, puzzle: null, nets: {}, near: {}, hop: null, bridges: [], fox: null, foxDay: {}, job: null, jobsDay: { day: 0, ids: [] }, rep: 0, call: null, exam: null, examAt: 0, qsl: [], cqAt: 0,
    numbers: { week: 0, got: [], done: false }, dossier: {}, sent: {}, van: null, book: blankRadio(), pass: false, scan: "", recAt: 0,
  });
  const meOf = (a: AgentDoc): Me => (state.me[a.id] ??= blank());
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  const nightAt = (h: number) => h < 6 || h >= 20;
  const slot = () => Math.floor(now() / SLOT);

  // ---------------------------------------------------------------- la batteria e quanto ti si nota
  const capOf = (m: Me) => BATS[m.gear.bat]!.cap;
  const chargeOf = (m: Me) => Math.min(capOf(m), (m.charge.v || 0) + ((now() - m.charge.at) / REFILL_MS) * capOf(m));
  const expoOf = (m: Me) => Math.max(0, m.expo.v - ((now() - m.expo.at) / H) * 10);
  const flat = { ok: false, error: "la batteria è scarica: si ricarica da sola, un po' alla volta" } as const;
  function drain(m: Me, n: number): boolean {
    const v = chargeOf(m);
    if (!(v >= n)) return false;
    m.charge = { v: v - n, at: now() };
    m.book.bat += n;
    return true;
  }
  /** Trasmettere si nota; più si è notati, più è facile che qualcuno venga a cercare. */
  function notice(a: AgentDoc, m: Me, n: number): string[] {
    if (!n) return [];
    const v = clamp(expoOf(m) + n, 0, 100);
    const d = Math.round(v - expoOf(m));
    m.expo = { v, at: now() };
    if (n > 0 && !m.van && v >= 50 && roll(a) < (v - 40) / 110) {
      m.van = { id: pick(VANS).id, until: now() + 4 * 60_000 };
      m.book.van += 1;
      game.out.toast(a.id, "Qualcuno sta cercando la tua antenna", "warn");
    }
    return d ? [d > 0 ? `ti fai notare: +${d}` : `ti notano meno: −${-d}`] : [];
  }
  const line = (m: Me, city: string, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), city, text, tone }, ...m.book.log].slice(0, 14); };
  const dossier = (m: Me, city: string, n: number) => { m.dossier[city] = Math.min(DOSSIER_AT, (m.dossier[city] ?? 0) + n); };

  // ---------------------------------------------------------------- dove siamo e che cosa c'è nell'aria
  const orgsOf = (city: string) => townByName.get(city)!.nodes.map((n) => game.nodes.get(n.id)).filter((n): n is NodeDoc => Boolean(n && ORG_KINDS.includes(n.kind) && !n.hidden && !n.inner));
  function ctxOf(m: Me, w: Where): RCtx {
    return { city: w.city, aboard: w.kind, hour: w.hour, night: nightAt(w.hour), sky: w.sky, port: PORTS.has(w.city), hub: Boolean(HUBS[w.city]), shops: w.kind ? [] : shopsOf(w.city), orgs: w.kind ? 0 : orgsOf(w.city).length, parabola: m.gear.ants.includes("parabola") };
  }
  function airOf(a: AgentDoc, w: Where): Record<Band, number> {
    // un'antenna nuova sul tetto del palazzo si sente anche da qui
    const roof = !w.kind && shops.home(a).city === w.city && block.workOf(w.city, block.week()) === "antenna" ? 1.05 : 1;
    // quando il sole tossisce le onde corte gracchiano; con l'alta pressione la banda alta arriva più lontano
    const kp = kpAt(now()), calm = people.airNow(townByName.get(w.city)!).p > 1024;
    const storm = (b: Band) => (game.clockForce ? 1 : b === "corte" ? (kp >= 6 ? 0.8 : kp >= 4.5 ? 0.9 : 1) : b === "alta" && calm ? 1.04 : 1);
    return Object.fromEntries(BAND_IDS.map((b) => [b, airNoise(b, w.sky, nightAt(w.hour)) * roof * storm(b)])) as Record<Band, number>;
  }
  const label = (d: SigDef, org: NodeDoc | null) => d.label.replaceAll("{o}", org?.org ?? "un ufficio");
  /** Chi trasmette senza permesso, e fin dove si sente: la riempie server/onair.ts. */
  const air: { stations: (city: string) => { id: string; name: string; freq: number; p: number }[] } = { stations: () => [] };
  function signals(m: Me, w: Where): Heard[] {
    const c = ctxOf(m, w);
    const s = slot();
    const orgs = w.kind ? [] : orgsOf(w.city);
    const out: Heard[] = [];
    for (const band of BAND_IDS) {
      const all = SIGNALS.filter((d) => d.band === band && d.id !== "numeri" && (!d.fit || d.fit(c)) && (!d.org || orgs.length) && (!d.who || w.folk.some(d.who)));
      const chosen = drawn(all, COUNT[band] - (band === "corte" ? 1 : 0), `sig:${w.key}:${s}`);
      if (band === "corte") chosen.push(SIGNALS.find((d) => d.id === "numeri")!);
      let dial = 0;
      // le radio pirata: la più forte e, a turno, una delle altre
      if (band === "vhf" && !w.kind) {
        const l = air.stations(w.city);
        const st = s % 2 && l.length > 1 ? l[1 + Math.floor(r01(`rp:${w.city}:${s}`) * (l.length - 1))]! : l[0];
        if (st) chosen.push({ ...SIGNALS.find((d) => d.id === "stazione")!, label: st.name }), (dial = Math.max(0.03, (st.freq / 10 - BANDS.vhf.from) / (BANDS.vhf.to - BANDS.vhf.from)));
      }
      const j = m.job;
      if (j && !w.kind && j.city === w.city) for (const k of ["codice", "cimice"] as const) if (JOB_SIGS[k].band === band && j.tasks.some((t) => t.kind === k && !t.done)) chosen.push(JOB_SIGS[k]);
      const rows = chosen.map((d) => ({ d, f: d.id === "stazione" ? dial : 0.07 + r01(`f:${w.city}:${d.id}`) * 0.86 })).sort((p, q) => p.f - q.f);
      const gap = Math.min(0.15, 0.84 / Math.max(1, rows.length - 1));
      rows.forEach((x, i) => { if (i) x.f = Math.max(x.f, rows[i - 1]!.f + gap); });
      for (let i = rows.length - 1, top = 0.94; i >= 0; i -= 1, top -= gap) rows[i]!.f = Math.min(rows[i]!.f, top);
      for (const { d, f } of rows) {
        const key = `${d.id}@${w.key}@${s}`;
        const who = d.who ? of(w.folk.filter(d.who), `who:${key}`) : null;
        const org = d.org ? of(orgs, `org:${key}`) : null;
        const p = clamp(0.32 + r01(`p:${key}`) * 0.6 + (band === "corte" && c.night ? 0.08 : 0), 0.2, 1);
        const job = d === JOB_SIGS.codice || d === JOB_SIGS.cimice;
        out.push({ def: d, who, org, live: { key, band, demod: d.demod, bw: d.bw, motion: d.motion, f, p, seed: Math.floor(r01(`seed:${key}`) * 1e6), name: m.seen[d.id] || job ? label(d, org) : null, ...(job ? { job: true } : {}) } });
      }
    }
    return out;
  }
  const fill = (text: string, w: Where, who: Resident | null, org: NodeDoc | null) => text.replace(/(^|[.!?]»? |«)\{p\}/g, (_, b: string) => b + (who?.name ?? "Qualcuno")).replaceAll("{p}", who?.name ?? "qualcuno").replaceAll("{o}", org?.org ?? "un ufficio").replaceAll("{c}", w.city);

  // ---------------------------------------------------------------- le conseguenze
  function badge(a: AgentDoc, n: NodeDoc, hours: number) {
    const l = ((n as unknown as { badges?: { agentId: string; until: number }[] }).badges ??= []);
    l.push({ agentId: a.id, until: now() + hours * H });
    game.reveal(a, n.id);
    game.touch("node", n.id);
  }
  function apply(a: AgentDoc, m: Me, w: Where, r: Resident | null, e: REff, org: NodeDoc | null = null): string[] {
    const { others, meet, expo, nodes, badge: hours, pass, blank: n, ethics, war, late: _l, leak: _k, off: _o, souvenir: _s, ...rest } = e;
    const out = block.apply(a, r ?? RESIDENTS[0]!, r ? rest : { ...rest, trust: undefined, secret: undefined, xp: (rest.xp ?? 0) + (rest.secret ? 12 : 0) + (rest.trust ? 4 : 0) }, w.city);
    if (others) {
      const l = w.folk.filter((x) => x !== r && people.met(a, x.id)).slice(0, 6);
      for (const x of l) people.addTrust(a, x.id, others);
      if (l.length) out.push(`con chi conosci qui: fiducia ${others > 0 ? "+" : "−"}${Math.abs(others)}`);
    }
    if (meet) {
      const l = w.folk.filter((x) => !people.met(a, x.id));
      const x = l.length ? pick(l) : null;
      if (x) people.meet(a, x.id, 4), out.push(`hai conosciuto ${x.name}`);
    }
    if (nodes) {
      const k = people.near(a, townByName.get(w.city)!, nodes);
      if (k) out.push(k === 1 ? "un sistema nuovo sulla mappa" : `${k} sistemi nuovi sulla mappa`);
      else (a.xp += 6), out.push("esperienza +6");
    }
    if (hours && org) badge(a, org, hours), out.push(`per ${hours} ore entri da operatore in ${org.org}`);
    if (pass) (m.pass = true), out.push("la prossima seconda classe in treno è gratis");
    if (n) (m.blanks = Math.min(BLANK_MAX, m.blanks + n)), out.push(`supporti vuoti +${n}`);
    if (ethics) (a.ethics = clamp(a.ethics + ethics, -100, 100)), out.push(`etica ${ethics > 0 ? "+" : "−"}${Math.abs(ethics)}`);
    if (war) game.meta.war[a.faction] += war;
    if (expo) out.push(...notice(a, m, expo));
    return out;
  }
  const optRow = (a: AgentDoc, o: ROpt): ActOpt => ({ id: o.id, label: o.label, cost: o.cost ?? 0, risk: Math.round((o.risk ?? 0) * 100), why: (o.cost ?? 0) > a.credits ? "non hai abbastanza crediti" : null });
  /** Una scelta: costa, può andare male, ha conseguenze. */
  function choose(a: AgentDoc, m: Me, w: Where, o: ROpt, r: Resident | null, org: NodeDoc | null): { says: string; gains: string[]; bad: boolean } {
    if (o.cost) a.credits -= o.cost;
    const bad = Boolean(o.risk && roll(a) < o.risk);
    const gains = apply(a, m, w, r, bad ? (o.bad ?? {}) : o.eff, org);
    if (o.cost) gains.unshift(`−${fmtCr(o.cost)}`);
    return { says: fill(bad ? (o.badly ?? "Non è andata.") : o.says, w, r, org), gains, bad };
  }

  // ---------------------------------------------------------------- registrare
  function advice(k: Knobs, hs: Heard[], track: number[], start: number): string {
    let best: Heard | null = null;
    let top = 0;
    let tail = 0;
    for (const h of hs) {
      let v = 0;
      let on = 0;
      for (let i = 0; i < REC_N; i += 1) {
        const t = start + (i * REC_MS) / REC_N;
        if (!sigAt(h.live, t).on) continue;
        on += 1;
        v += heard(h.live, { ...k, f: track[i]! }, t);
      }
      v = on ? v / on : 0;
      if (v > top) (top = v), (best = h), (tail = on);
    }
    if (!best || top < 0.12) return "Lì non c'è niente: solo il respiro della banda. Cerca una traccia nella cascata.";
    const s = best.live;
    if (tail < 3) return "Era quasi sempre in silenzio: aspetta che ricominci, poi registra.";
    if (k.demod !== s.demod) return `Qualcosa c'era, ma il demodulatore non è quello giusto. Guarda la forma: ${DEMODS[s.demod].what}.`;
    if (top < 0.72) return s.motion === "deriva" || s.motion === "salti" ? "Ti è scappato: si muove, e la manopola deve muoversi con lui." : "Eri a un passo: centra meglio la traccia.";
    if (k.filter !== s.bw) return k.filter < s.bw ? "Il filtro è troppo stretto: taglia i bordi." : "Il filtro è troppo largo: entra anche il rumore dei vicini.";
    if (Math.abs(k.gain - bestGain(s.p)) > 0.2) return k.gain > bestGain(s.p) ? "Il guadagno è troppo alto: il ricevitore satura." : "Il guadagno è troppo basso: si sente appena.";
    return "Di meglio, con questa antenna e questo cielo, non si può.";
  }
  function rec(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const band = String(p.band ?? "") as Band;
    const demod = String(p.demod ?? "") as Demod;
    if (!Object.hasOwn(BANDS, band) || !Object.hasOwn(DEMODS, demod)) return { ok: false, error: "scegli banda e demodulatore" };
    const raw = Array.isArray(p.track) ? p.track.slice(0, REC_N).map(Number) : [];
    if (raw.length < REC_N || raw.some((x) => !Number.isFinite(x))) return { ok: false, error: "la registrazione si è interrotta" };
    const track = raw.map((x) => clamp(x, 0, 1));
    const start = Number(p.start);
    const age = now() - start;
    if (!Number.isFinite(start) || (!dev() && (age < REC_MS - 900 || age > 25_000))) return { ok: false, error: "la registrazione si è interrotta" };
    if (!dev() && start < m.recAt + REC_MS - 600) return { ok: false, error: "una registrazione alla volta" };
    if (!drain(m, 3)) return flat;
    m.recAt = start;
    m.book.rec += 1;
    m.book.ms += REC_MS;
    const k: Knobs = { band, f: track[0]!, filter: clamp(Math.round(Number(p.filter) || 0), 0, 2) as Filter, demod, gain: clamp(Number(p.gain) || 0, 0, 1) };
    const air = airOf(a, w)[band];
    const hs = signals(m, w).filter((h) => h.live.band === band);
    let hit: Heard | null = null;
    let q = 0;
    for (const h of hs) {
      const v = quality(h.live, k, track, start, m.gear, air) ?? 0;
      if (v > q) (q = v), (hit = h);
    }
    changed(a);
    const hint = q < 80 ? advice(k, hs, track, start) : null;
    if (!hit || q < FLOOR) return { ok: true, data: { says: hint ?? "Solo fruscio.", gains: [], bad: true, q, title: "solo fruscio" } };
    return { ok: true, data: catchIt(a, m, w, hit, q, hint) };
  }
  function catchIt(a: AgentDoc, m: Me, w: Where, h: Heard, q: number, hint: string | null) {
    const { def, who, org, live } = h;
    const sl = `${w.key}@${slot()}`;
    if (m.got.slot !== sl) m.got = { slot: sl, keys: {} };
    const was = m.got.keys[live.key];
    const name = label(def, org);
    const gains: string[] = [];
    const seen = m.seen[def.id];
    const job = def === JOB_SIGS.codice || def === JOB_SIGS.cimice;
    if (!seen && !job) {
      gains.push("segnale nuovo nel diario");
      game.bump(a, "rf:sig");
      if (def.kind === "mistero") game.bump(a, "rf:mist");
      a.xp += 10;
      line(m, w.city, `Mai sentito prima: ${name}`, "ok");
    }
    if (!job) m.seen[def.id] = { n: (seen?.n ?? 0) + 1, best: Math.max(seen?.best ?? 0, q), at: now() };
    const t = pick(def.says);
    const says = fill(t, w, who, org);
    const tape = (extra: Partial<RTape>): RTape => {
      const x: RTape = { id: `t${now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, sig: def.id, label: name, kind: def.kind, q, city: w.city, at: now(), n: 1, done: false, clone: null, need: 1, text: says, node: org?.id ?? null, ...extra };
      m.tapes = [x, ...m.tapes].slice(0, 24);
      return x;
    };
    const again = Boolean(was?.eff);
    if (q < 50) {
      // si capisce che cosa c'è, non che cosa dice
      m.got.keys[live.key] = { q: Math.max(was?.q ?? 0, q), eff: again };
      return { says: hint ?? "Disturbata: si capisce che c'è qualcuno, non che cosa dice.", gains, bad: false, q, title: name };
    }
    if (!was || was.q < 50) {
      game.bump(a, "rf:rec");
      m.book.bands[live.band] = (m.book.bands[live.band] ?? 0) + 1;
    }
    if (q >= 80 && (was?.q ?? 0) < 80) (m.book.clean += 1), game.bump(a, "rf:clean");
    m.book.best = Math.max(m.book.best, q);
    m.got.keys[live.key] = { q: Math.max(was?.q ?? 0, q), eff: true };
    // i telecomandi che cambiano codice: servono due registrazioni di fila
    if (def.kind === "codice") {
      const old = m.tapes.find((x) => x.sig === def.id && x.city === w.city && !x.done && x.clone && x.n < x.need);
      if (old) {
        old.n += 1;
        old.q = Math.max(old.q, q);
        gains.push("due codici di fila: adesso si capisce la regola");
        return { says, gains, bad: false, q, title: name };
      }
      if (again) return { says: "Lo stesso codice di prima: ce l'hai già sul banco.", gains, bad: false, q, title: name };
      if (job) {
        doneTask(m, "codice", "tessera");
        tape({ done: true });
        gains.push("un punto dell'incarico è fatto");
      } else {
        tape({ clone: def.clone ?? null, need: def.roll ? 2 : 1 });
        gains.push(def.roll ? "codice a rotazione: ne serve un'altra registrazione" : "si può copiare, al banco");
        dossier(m, w.city, 5);
      }
      if (def.eff) gains.push(...apply(a, m, w, who, def.eff, org));
      return { says, gains, bad: false, q, title: name };
    }
    if (again) return { says: "L'hai già registrata: fra un po' dirà qualcos'altro.", gains, bad: false, q, title: name };
    if (def.kind === "immagine") {
      tape({});
      gains.push("un'immagine da ricomporre, al banco");
      dossier(m, w.city, 5);
      return { says: "Righe, righe, righe. C'è un'immagine, là dentro: va ricomposta al banco.", gains, bad: false, q, title: name };
    }
    if (def.kind === "numeri") gains.push(...numbers(a, m, w));
    if (job) doneTask(m, "cimice", "cimice"), gains.push("un punto dell'incarico è fatto");
    if (def.eff) gains.push(...apply(a, m, w, who, def.eff, org));
    if (!job) dossier(m, w.city, 6);
    tape({ done: true, text: says });
    return { says, gains, bad: false, q, title: name };
  }

  // ---------------------------------------------------------------- la stazione dei numeri
  /** Cinque gruppi alla settimana. Quale si sente dipende dalla città e dal giorno: chi viaggia finisce prima. */
  const pieceAt = (city: string) => (Math.floor(r01(`num:${city}`) * NUMBERS) + today()) % NUMBERS;
  const groupOf = (wk: number, i: number) => String(10_000 + Math.floor(r01(`grp:${wk}:${i}`) * 89_999));
  const spotOf = (wk: number) => of(TOWNS, `spot:${wk}`).city;
  function numOf(m: Me) {
    if (m.numbers.week !== week()) m.numbers = { week: week(), got: Array.from({ length: NUMBERS }, () => false), done: false };
    return m.numbers;
  }
  function numbers(a: AgentDoc, m: Me, w: Where): string[] {
    const n = numOf(m);
    const i = pieceAt(w.city);
    if (n.got[i]) return ["questo gruppo ce l'hai già"];
    n.got[i] = true;
    const out = [`gruppo ${i + 1} di ${NUMBERS}: ${groupOf(n.week, i)}`];
    if (n.got.every(Boolean)) {
      out.push(`il messaggio è completo: ${spotOf(n.week)}`);
      game.mail(a, "FRUSCIO", "Il messaggio è completo", NUMBERS_TEXT.whole.replace("{c}", spotOf(n.week)));
    }
    return out;
  }
  function dig(a: AgentDoc, m: Me, w: Where): R {
    const n = numOf(m);
    if (n.done) return { ok: false, error: "per questa settimana hai già trovato tutto" };
    if (!n.got.every(Boolean)) return { ok: false, error: "il messaggio non è completo" };
    if (w.kind || w.city !== spotOf(n.week)) return { ok: false, error: `il posto è a ${spotOf(n.week)}` };
    n.done = true;
    game.bump(a, "rf:num");
    a.credits += 700;
    const gains = [`+${fmtCr(700)}`, people.gift(a, 2), ...apply(a, m, w, null, { xp: 80, fame: 5, blank: 3 })];
    line(m, w.city, "Trovato quello che indicavano i numeri", "ok");
    game.feed(`Qualcuno a ${w.city} ha seguito i numeri fino in fondo.`, "sys");
    return { ok: true, data: { says: pick(NUMBERS_TEXT.place), gains, bad: false, title: "La scatola dei numeri" } };
  }

  // ---------------------------------------------------------------- il banco: immagini e copie
  function decode(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const t = m.tapes.find((x) => x.id === String(p.tape ?? ""));
    if (!t || t.kind !== "immagine" || t.done) return { ok: false, error: "su quel nastro non c'è niente da ricomporre" };
    if (p.width === undefined) {
      const pics = PIC_IDS.filter((x) => !m.pics.includes(x));
      const pic = of(pics.length ? pics : PIC_IDS, `pic:${t.id}`);
      if (m.puzzle?.tape !== t.id) m.puzzle = { tape: t.id, pic, w: ROW_MIN + Math.floor(r01(`w:${t.id}`) * (ROW_MAX - ROW_MIN + 1)), opts: shuffled([pic, ...shuffled(PIC_IDS.filter((x) => x !== pic), `po:${t.id}`).slice(0, 3)], `os:${t.id}`), tries: 3 };
      changed(a);
      return { ok: true, data: { says: "", gains: [], bad: false, puzzle: puzzleOf(m, t) } };
    }
    const z = m.puzzle;
    if (!z || z.tape !== t.id) return { ok: false, error: "prima metti il nastro sul banco" };
    changed(a);
    if (Number(p.width) === z.w && String(p.pic) === z.pic) {
      const fresh = !m.pics.includes(z.pic);
      if (fresh) m.pics.push(z.pic);
      m.puzzle = null;
      t.done = true;
      t.text = `Ricomposta: ${PICS[z.pic]!}.`;
      m.book.pics += 1;
      game.bump(a, "rf:pic");
      const def = SIGNALS.find((d) => d.id === t.sig);
      const gains = [...(fresh ? ["immagine nuova nell'album"] : []), ...apply(a, m, w, null, def?.eff ?? { xp: 20 })];
      dossier(m, t.city, 6);
      return { ok: true, data: { says: def?.says[0] ?? "L'immagine è a fuoco.", gains, bad: false, title: `Ricomposta: ${PICS[z.pic]!}` } };
    }
    z.tries -= 1;
    if (z.tries > 0) return { ok: true, data: { says: Number(p.width) !== z.w ? "Le righe non sono allineate: la figura pende da una parte." : "Le righe sono dritte, ma quella figura è un'altra cosa.", gains: [], bad: true, puzzle: puzzleOf(m, t) } };
    m.puzzle = null;
    t.done = true;
    t.text = "Rovinata: a forza di provare, il nastro si è consumato.";
    return { ok: true, data: { says: "A forza di provare il nastro si è consumato. Ne passerà un'altra.", gains: [], bad: true } };
  }
  /** La fila di punti, tutti di seguito: a capo ogni w, e la figura sta in piedi. */
  function puzzleOf(m: Me, t: Tape) {
    const z = m.puzzle!;
    const art = PIC_ART[z.pic]!;
    const noise = t.q >= 80 ? 0.015 : t.q >= 65 ? 0.05 : 0.09;
    const x0 = Math.floor((z.w - PIC_W) / 2);
    let bits = "";
    for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < z.w; x += 1) {
      const on = x >= x0 && x < x0 + PIC_W && art[y]![x - x0] === "#";
      bits += on !== r01(`n:${t.id}:${x}:${y}`) < noise ? "1" : "0";
    }
    return { tape: t.id, bits, rows: PIC_H, opts: z.opts, tries: z.tries };
  }
  function clone(a: AgentDoc, m: Me, w: Where, id: string): R {
    const t = m.tapes.find((x) => x.id === id);
    const d = t?.clone ? cloneById.get(t.clone) : null;
    if (!t || !d || t.done) return { ok: false, error: "quel nastro non si può copiare" };
    if (t.n < t.need) return { ok: false, error: "il codice cambia ogni volta: serve un'altra registrazione, nella stessa città" };
    if (m.blanks < 1) return { ok: false, error: "non hai supporti vuoti" };
    if (m.clones.filter((c) => c.until > now()).length >= 8) return { ok: false, error: "hai già otto copie: usane qualcuna" };
    m.blanks -= 1;
    t.done = true;
    m.clones.push({ id: `c${t.id}`, what: d.id, city: t.city, node: t.node ?? null, uses: d.uses, until: now() + d.hours * H });
    m.book.clones += 1;
    game.bump(a, "rf:clone");
    changed(a);
    line(m, w.city, `Copia pronta: ${t.label}`, "ok");
    return { ok: true, data: { says: "Una lucina verde, un bip. Le due copie sono identiche: meglio non confonderle.", gains: ["supporti vuoti −1"], bad: false } };
  }
  function use(a: AgentDoc, m: Me, w: Where, id: string, opt: string): R {
    const c = m.clones.find((x) => x.id === id);
    const d = c && cloneById.get(c.what);
    if (!c || !d || c.until <= now()) return { ok: false, error: "quella copia non vale più" };
    const why = cloneWhy(c, w);
    if (why) return { ok: false, error: why };
    const o = d.opts.find((x) => x.id === opt);
    if (!o) return { ok: false, error: "scegli che cosa fare" };
    if ((o.cost ?? 0) > a.credits) return { ok: false, error: "non hai abbastanza crediti" };
    c.uses -= 1;
    if (c.uses <= 0) m.clones = m.clones.filter((x) => x !== c);
    m.book.used += 1;
    const org = c.node ? (game.nodes.get(c.node) ?? null) : null;
    const res = choose(a, m, w, o, null, org);
    if (res.bad) m.book.caught += 1;
    else game.bump(a, "rf:use");
    changed(a);
    line(m, w.city, `Usata una copia: ${d.label.replaceAll("{o}", org?.org ?? "un ufficio")}`, res.bad ? "no" : "ok");
    return { ok: true, data: res };
  }
  const cloneWhy = (c: Clone, w: Where) => (w.kind ? "non a bordo" : c.what !== "mezzi" && c.city !== w.city ? `funziona solo a ${c.city}` : null);
  game.freeRide = (a, take) => {
    const m = state.me[a.id];
    if (!m?.pass) return false;
    if (take) (m.pass = false), (dirty = true);
    return true;
  };

  // ---------------------------------------------------------------- le reti senza fili
  const NET_MEM = 3 * DAY;
  const HEXES = "0123456789ABCDEF";
  const tail = (s: string) => Array.from({ length: 4 }, (_, i) => HEXES[Math.floor(r01(`${s}:${i}`) * 16)]).join("");
  const secFor = (k: string, table: [Sec, number][]): Sec => { let z = r01(`sec:${k}`) * table.reduce((n, x) => n + x[1], 0); return table.find((x) => (z -= x[1]) < 0)?.[0] ?? "wpa2"; };
  function netOf(key: string, o: Partial<Net> & Pick<Net, "kind" | "ssid" | "sec">): Net {
    const wk = week();
    const bars = 1 + Math.floor(r01(`bars:${key}:${Math.floor(now() / (6 * H))}`) * 4.99);
    const like = o.owner ? of(o.owner.hobbies, `like:${key}`) : null;
    const mine = like && ROOTS[like] ? ROOTS[like]! : null;
    const root = o.shop && r01(`rs:${key}`) < 0.6 ? ROOT_SHOP[o.shop] : mine && r01(`rm:${key}`) < 0.75 ? of(mine, `r:${key}:${wk}`) : of(ROOT_ANY, `r:${key}:${wk}`);
    const table = DEVICES.filter((d) => d.on.includes(o.kind));
    const n = o.kind === "ufficio" ? 4 + Math.floor(r01(`dn:${key}`) * 3) : 3 + Math.floor(r01(`dn:${key}`) * 3);
    return { key, ch: of([1, 6, 11, 3, 9, 36, 44], `ch:${key}`), bars, clients: 1 + Math.floor(r01(`cl:${key}:${Math.floor(now() / H)}`) * (o.kind === "casa" ? 4 : 9)), owner: null, shop: null, org: null, factory: false, root, add: of(ADDS, `a:${key}:${wk}`), style: Math.floor(r01(`s:${key}:${wk}`) * 4), devs: drawn(table, Math.min(n, table.length), `dev:${key}`).map((d) => d.id), job: false, likes: root === ROOT_SHOP[o.shop!] ? null : mine?.includes(root) ? like : null, ...o };
  }
  const named = (k: string, own: string, factory: boolean) => (factory ? `${of(VENDORS, `v:${k}`)}-${tail(k)}` : own);
  function nets(m: Me, w: Where): Net[] {
    const max = CARDS[m.gear.card]!.nets;
    if (w.kind) {
      const on = SSID_BORDO[w.kind].map((s, i) => netOf(`bordo:${w.kind}:${w.key.split(":").slice(0, 2).join(":")}:${i}`, { kind: "bordo", ssid: s, sec: (["aperta", "wpa", "wpa2"] as const)[i]! }));
      const hot = shuffled(w.folk, `hot:${w.key}`).slice(0, 3).map((r) => casa(r));
      return [...on, ...hot].slice(0, max);
    }
    const t = townByName.get(w.city)!;
    const s6 = Math.floor(now() / (6 * H));
    const inside = shops.inside(t);
    const shopNets = shuffled(shopsOf(w.city), `ns:${w.city}:${s6}`).map((k) => {
      const key = `${w.city}:shop:${k}`;
      const sec = secFor(key, [["aperta", 20], ["wep", 14], ["wpa", 25], ["wpa2", 36], ["wpa3", 5]]);
      const factory = (sec === "wpa" || sec === "wpa2") && r01(`fab:${key}`) < 0.3;
      return netOf(key, { kind: "bottega", shop: k, ssid: named(key, SSID_SHOP[k], factory), sec, factory, owner: inside.get(k)?.keeper ?? null });
    });
    const homes = shuffled(RESIDENTS.filter((r) => people.townOf(r).city === w.city), `nh:${w.city}:${s6}`).map((r) => casa(r));
    const orgNets = shuffled(orgsOf(w.city), `no:${w.city}:${s6}`).map((n) => netOf(`${w.city}:org:${n.id}`, { kind: "ufficio", ssid: `${n.org.split(" ").find((x) => x.length > 3) ?? n.org}_Personale`.replaceAll("'", ""), sec: "azienda", org: n }));
    const pub = shuffled(SSID_PUB, `np:${w.city}:${s6}`).map((s) => netOf(`${w.city}:pub:${s}`, { kind: "pubblica", ssid: s, sec: "aperta" }));
    const out: Net[] = [];
    if (m.job && m.job.city === w.city) out.push(jobNet(m.job));
    const from = [shopNets, homes, orgNets, pub, shopNets, homes, shopNets, homes, orgNets, homes, shopNets, homes];
    for (const l of from) { const x = l.shift(); if (x && out.length < max) out.push(x); }
    return out;
  }
  function casa(r: Resident): Net {
    const key = `casa:${r.id}`;
    const sec = secFor(key, [["aperta", 6], ["wep", 10], ["wpa", 24], ["wpa2", 50], ["wpa3", 10]]);
    const factory = (sec === "wpa" || sec === "wpa2") && r01(`fab:${key}`) < 0.28;
    const like = r.hobbies.filter((h) => SSID_HOME[h]);
    const own = like.length && r01(`own:${key}`) < 0.7 ? of(SSID_HOME[of(like, `lk:${key}`)]!, `sh:${key}`) : of(SSID_ANY, `sa:${key}`);
    return netOf(key, { kind: "casa", ssid: named(key, own, factory), sec, factory, owner: r });
  }
  function jobNet(j: Job): Net {
    const key = `job:${j.id}`;
    const shop = j.ref?.startsWith("shop:") ? (j.ref.slice(5) as ShopKind) : null;
    const who = j.ref && residentById.get(j.ref) ? residentById.get(j.ref)! : null;
    const org = j.ref ? (game.nodes.get(j.ref) ?? null) : null;
    const kind = shop ? "bottega" : org ? "ufficio" : "casa";
    const sec = kind === "ufficio" ? "azienda" : secFor(key, [["aperta", 12], ["wep", 22], ["wpa", 33], ["wpa2", 33]]);
    const factory = (sec === "wpa" || sec === "wpa2") && r01(`fab:${key}`) < 0.3;
    const base = shop ? SSID_SHOP[shop] : org ? "Uffici" : of(SSID_ANY, key);
    return netOf(key, { kind, shop, org, owner: who, sec, factory, ssid: named(key, `${base}_2`, factory), bars: 4, clients: 3 + Math.floor(r01(`jc:${key}`) * 5), job: true });
  }
  const netSt = (m: Me, key: string): NetSt => {
    const s = m.nets[key];
    // dopo tre giorni qualcuno ha cambiato la parola d'ordine
    if (s && s.at > now() - NET_MEM) return s;
    return (m.nets[key] = { at: now(), inside: false, hs: false, pr: 0, ask: 0, fab: false, dict: null, done: [], told: false, how: null });
  };
  const peekNet = (m: Me, key: string): NetSt | null => { const s = m.nets[key]; return s && s.at > now() - NET_MEM ? s : null; };
  const CRACK: Sec[] = ["wpa", "wpa2", "azienda"];
  function netWhy(a: AgentDoc, m: Me, n: Net, s: NetSt | null, act: NetAct): string | null | undefined {
    // undefined: questa strada qui non esiste proprio
    if (s?.inside) return undefined;
    if (n.sec === "aperta") return act === "entra" ? null : undefined;
    if (act === "entra") return undefined;
    if (act === "chiedi") {
      if (n.kind === "ufficio" || n.kind === "bordo" || n.kind === "pubblica") return undefined;
      if (n.job) return "è un incarico: devi trovarla da te";
      if (!n.owner) return n.shop ? "la bottega è chiusa" : "non c'è nessuno a cui chiedere";
      if (!people.met(a, n.owner.id)) return "non vi conoscete";
      return s?.ask === today() ? "per oggi hai già chiesto" : null;
    }
    if (act === "fabbrica") return n.sec === "wpa" || n.sec === "wpa2" ? (s?.fab ? "già provata: non è quella" : null) : undefined;
    if (act === "ascolta") return n.sec === "wep" ? null : undefined;
    if (act === "gemella") return n.sec === "wep" ? undefined : null;
    if (!CRACK.includes(n.sec)) return undefined;
    return s?.hs ? "la stretta di mano ce l'hai già" : null;
  }
  const breaks = (m: Me, r: RuleId) => { if (m.job && m.job.rule === r && !m.job.broken) m.job.broken = true; };
  function enter(a: AgentDoc, m: Me, w: Where, n: Net, s: NetSt, how: string): string[] {
    s.inside = true;
    s.dict = null;
    s.how = how;
    m.book.nets += 1;
    game.bump(a, "rf:net");
    dossier(m, w.city, 8);
    line(m, w.city, `Dentro la rete «${n.ssid}»`, "ok");
    const out: string[] = [];
    if (n.job) doneTask(m, "rete", how), out.push("un punto dell'incarico è fatto");
    a.xp += 12;
    out.push("esperienza +12");
    if (n.org && !n.job) {
      badge(a, n.org, 12);
      out.push(`per 12 ore entri da operatore in ${n.org.org}`);
    }
    return out;
  }
  function netAct(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const n = nets(m, w).find((x) => x.key === String(p.key ?? ""));
    if (!n) return { ok: false, error: "quella rete non si sente più" };
    const act = String(p.act ?? "") as NetAct;
    if (!Object.hasOwn(NET_ACTS, act)) return { ok: false, error: "comando sconosciuto" };
    const s = netSt(m, n.key);
    const why = netWhy(a, m, n, s, act);
    if (why !== null) return { ok: false, error: why ?? "con questa rete non serve" };
    const c = NET_ACTS[act];
    if (!drain(m, c.bat)) return flat;
    s.at = now();
    if (!n.job) breaks(m, "vicini");
    if (act === "caccia") breaks(m, "caccia");
    if (act === "gemella") breaks(m, "gemella");
    changed(a);
    const gains = notice(a, m, c.expo);
    const say = (says: string, bad = false, title?: string): R => ({ ok: true, data: { says, gains, bad, title } });
    if (act === "entra") return gains.push(...enter(a, m, w, n, s, "aperta")), say("Nessuna chiave, nessuna domanda. Dentro ci sei tu e chiunque altro.", false, "Dentro");
    if (act === "chiedi") {
      s.ask = today();
      const r = n.owner!;
      if (roll(a) < 0.2 + people.trust(a, r.id) / 110) {
        people.addTrust(a, r.id, 1);
        gains.push(...enter(a, m, w, n, s, "parola"));
        return say(`${r.name} te la scrive su un tovagliolo. A volte la serratura più forte è chiedere per favore.`, false, "Dentro");
      }
      return say(`${r.name} ci pensa un attimo. «Magari quando ci conosciamo meglio.»`, true);
    }
    if (act === "fabbrica") {
      s.fab = true;
      if (n.factory) return gains.push(...enter(a, m, w, n, s, "fabbrica")), say("È quella stampata sull'etichetta. Nessuno l'ha mai girata, quell'etichetta.", false, "Dentro");
      return say("L'hanno cambiata. Per una volta, qualcuno ha letto il manuale.", true);
    }
    if (act === "ascolta") {
      s.pr = Math.min(100, s.pr + 34 + n.clients * 5 + Math.round(roll(a) * 18));
      if (s.pr >= 100) return gains.push(...enter(a, m, w, n, s, "wep")), say("Il mucchio di pacchetti è abbastanza alto. La chiave esce da sola, come un dente da latte.", false, "Dentro");
      return say(`Hai raccolto il ${s.pr}% di quello che serve. Nessuno se n'è accorto: stai solo ascoltando.`);
    }
    if (act === "stretta") {
      if (roll(a) < 0.35 + n.clients * 0.07) return (s.hs = true), openDict(m, n, s), say("Qualcuno si è collegato, e tu eri lì. Hai la stretta di mano: adesso si può provare a indovinare la parola.", false, "Presa");
      return say("Nessuno si è collegato. Hai imparato però quante volte al minuto sbadiglia un router.", true);
    }
    if (act === "caccia") {
      if (roll(a) < 0.88) return (s.hs = true), openDict(m, n, s), say("Cadono tutti insieme, brontolano, e si ricollegano. Una stretta di mano, servita calda.", false, "Presa");
      return say("Hanno chiuso il computer e sono usciti a prendere un gelato. Non era previsto.", true);
    }
    // la rete gemella
    a.ethics = clamp(a.ethics - 2, -100, 100);
    gains.push("etica −2");
    if (roll(a) < (n.sec === "wpa3" ? 0.6 : 0.72)) return gains.push(...enter(a, m, w, n, s, "gemella")), say("Stesso nome, segnale più forte. Dopo due minuti qualcuno ti scrive la parola d'ordine da sé, credendo di parlare con il muro.", false, "Dentro");
    game.addHeat(a, 5, "una rete gemella che non ha ingannato nessuno");
    m.book.caught += 1;
    return say("Chi lavora lì ha controllato il certificato, ha alzato la testa, e ha guardato proprio dalla tua parte.", true);
  }
  function openDict(m: Me, n: Net, s: NetSt) {
    const like = n.likes ? ROOTS[n.likes]! : n.shop && n.root === ROOT_SHOP[n.shop] ? [] : [];
    const k = `d:${n.key}:${now()}`;
    const roots = [...new Set([n.root, ...like, ...shuffled(ROOT_ANY, k)])].slice(0, 6);
    const adds = [n.add, ...shuffled(ADDS.filter((x) => x !== n.add), `${k}a`).slice(0, 4)];
    s.dict = { roots: shuffled(roots, `${k}r`), adds: shuffled(adds, `${k}b`), styles: STYLES, tries: CARDS[m.gear.card]!.tries, past: [] };
  }
  /** Quello che si sa di chi ha scelto la parola. */
  function clueOf(a: AgentDoc, n: Net): string | null {
    if (n.shop && n.root === ROOT_SHOP[n.shop]) return "Di solito ha a che fare con quello che c'è sul bancone.";
    if (n.likes && n.owner && people.met(a, n.owner.id)) return CLUES[n.likes] ?? null;
    if (n.likes) return "Parla di una passione. Conoscere chi abita lì aiuterebbe.";
    return "Una parola qualunque: la prima venuta in mente.";
  }
  function word(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const n = nets(m, w).find((x) => x.key === String(p.key ?? ""));
    const s = n && peekNet(m, n.key);
    if (!n || !s?.dict || s.inside) return { ok: false, error: "prima serve una stretta di mano" };
    const d = s.dict;
    const [r, ad, st] = [Number(p.r), Number(p.a), Number(p.s)];
    if (!d.roots[r] || !d.adds[ad] || !d.styles[st]) return { ok: false, error: "scegli le tre parti" };
    if (!drain(m, 1)) return flat;
    const ok: [boolean, boolean, boolean] = [d.roots[r] === n.root, d.adds[ad] === n.add, st === n.style];
    d.past.push({ r, a: ad, s: st, ok });
    d.tries -= 1;
    changed(a);
    if (ok.every(Boolean)) {
      m.book.words += 1;
      game.bump(a, "rf:word");
      return { ok: true, data: { says: "È lei. Dette ad alta voce, le parole d'ordine sembrano sempre un po' stupide.", gains: enter(a, m, w, n, s, "parola"), bad: false, title: "Dentro" } };
    }
    if (d.tries <= 0) {
      s.dict = null;
      s.hs = false;
      return { ok: true, data: { says: "Tentativi finiti: quella stretta di mano non vale più. Serve un'altra.", gains: [], bad: true } };
    }
    const k = ok.filter(Boolean).length;
    return { ok: true, data: { says: k === 2 ? "Due parti su tre: ci sei quasi." : k === 1 ? "Una parte è giusta." : "Neanche una parte. Adesso però sai che cosa non è.", gains: [], bad: k === 0 } };
  }
  function device(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const n = nets(m, w).find((x) => x.key === String(p.key ?? ""));
    const s = n && peekNet(m, n.key);
    const id = String(p.dev ?? "");
    const d = devById.get(id);
    if (!n || !s?.inside || !d || !n.devs.includes(id)) return { ok: false, error: "quell'apparecchio non risponde" };
    if (s.done.includes(id)) return { ok: false, error: "per adesso lascialo in pace" };
    const o = d.opts.find((x) => x.id === String(p.opt ?? ""));
    if (!o) return { ok: false, error: "scegli che cosa fare" };
    if ((o.cost ?? 0) > a.credits) return { ok: false, error: "non hai abbastanza crediti" };
    if (!drain(m, 2)) return flat;
    s.done.push(id);
    s.at = now();
    m.book.dev += 1;
    if (!n.job) breaks(m, "vicini");
    const res = choose(a, m, w, o, n.owner, n.org);
    if (res.bad) m.book.caught += 1;
    else game.bump(a, "rf:dev");
    if (n.job && m.job) {
      if (!m.job.flaws.includes(d.flaw)) m.job.flaws.push(d.flaw);
      if (s.done.length >= 2) doneTask(m, "mappa", d.flaw), s.done.length === 2 && res.gains.push("un punto dell'incarico è fatto");
    }
    dossier(m, w.city, 3);
    changed(a);
    return { ok: true, data: { ...res, title: d.label } };
  }
  /** Raccontare i difetti a chi ci abita: è il contrario di sfruttarli. */
  function tell(a: AgentDoc, m: Me, w: Where, key: string): R {
    const n = nets(m, w).find((x) => x.key === key);
    const s = n && peekNet(m, n.key);
    if (!n || !s?.inside) return { ok: false, error: "prima devi esserci stato" };
    if (n.job) return { ok: false, error: "quelli vanno nel rapporto" };
    if (s.told) return { ok: false, error: "lo sanno già" };
    s.told = true;
    m.book.told += 1;
    game.bump(a, "rf:told");
    const flaw = FLAWS[s.how ?? "parola"] ?? FLAWS.parola!;
    const gains = apply(a, m, w, n.owner, { ethics: 2, xp: 15, trust: 6, cr: n.kind === "ufficio" ? 220 : n.kind === "bottega" ? 70 : 0, ...(a.faction === "blue" ? { war: 1 } : {}) });
    changed(a);
    line(m, w.city, `Avvisati i proprietari di «${n.ssid}»`, "ok");
    return { ok: true, data: { says: `«${flaw.title}» E poi il rimedio: ${flaw.right[0]!.toLowerCase()}${flaw.right.slice(1)}. Ti ringraziano due volte.`, gains, bad: false, title: "Avvisati" } };
  }
  function bridge(a: AgentDoc, m: Me, w: Where, key: string): R {
    const n = nets(m, w).find((x) => x.key === key);
    const s = n && peekNet(m, n.key);
    if (!n || !s?.inside) return { ok: false, error: "prima devi essere dentro" };
    if (n.job || w.kind) return { ok: false, error: "qui non si può lasciare niente" };
    const l = (m.bridges = m.bridges.filter((b) => b.until > now()));
    if (l.some((b) => b.key === key)) return { ok: false, error: "il ponte c'è già" };
    if (l.length >= BRIDGES) return { ok: false, error: `al massimo ${BRIDGES} ponti alla volta` };
    if (!drain(m, 10)) return flat;
    l.push({ key, ssid: n.ssid, city: w.city, until: now() + DAY });
    breaks(m, "vicini");
    changed(a);
    return { ok: true, data: { says: "Una scatoletta grande come un pacchetto di sigarette, dietro un vaso. Per un giorno, chi segue le tue tracce farà un giro in più.", gains: ["per 24 ore i trace corrono più piano: −4%", ...notice(a, m, 5)], bad: false, title: "Ponte acceso" } };
  }
  const prevTrace = game.turfTrace;
  game.turfTrace = (op, a) => (prevTrace?.(op, a) ?? 1) * (1 - 0.04 * (state.me[a.id]?.bridges.filter((b) => b.until > now()).length ?? 0));

  // ---------------------------------------------------------------- gli aggeggi vicini
  type Near = { key: string; pocket: string; who: Resident | null; name: string; dist: number; a: number; job: boolean };
  function nearby(m: Me, w: Where): Near[] {
    const sl = `${w.key}:${slot()}`;
    const out: Near[] = [];
    const j = m.job;
    if (j && !w.kind && j.city === w.city && j.tasks.some((t) => t.kind === "vicino" && !t.done)) out.push({ key: `job:${j.id}`, pocket: j.ids.pocket, who: j.ref ? (residentById.get(j.ref) ?? null) : null, name: "PROVA-01", dist: 3, a: 0.3, job: true });
    const awake = w.folk.filter((r) => people.slotNow(r).act !== "dorme" || w.kind);
    for (const r of shuffled(awake, `near:${sl}`).slice(0, DONGLES[m.gear.dongle]!.near)) {
      const mine = POCKETS.filter((d) => !d.likes.length || d.likes.some((h) => r.hobbies.includes(h)));
      const d = drawn(mine.map((x) => ({ ...x, w: x.w * (x.likes.length ? 2.2 : 0.5) })), 1, `pk:${r.id}:${today()}`)[0]!;
      const key = `${r.id}:${d.id}`;
      const base = of(d.names, `nm:${key}`).replaceAll("{p}", FIRST(r));
      const twin = out.filter((x) => x.name === base || x.name.startsWith(`${base} (`)).length;
      out.push({ key, pocket: d.id, who: r, name: twin ? `${base} (${twin + 1})` : base, dist: 2 + Math.floor(r01(`dist:${key}:${sl}`) * 28), a: r01(`ang:${key}:${sl}`), job: false });
    }
    // e chi passa: gente che non abita qui, o che nessuno conosce. Di giorno di più, col maltempo di meno
    const day = w.kind ? 3 : w.hour >= 7 && w.hour < 23 ? 5 : 2;
    const pass = Math.max(1, day - (w.sky === "sereno" || w.sky === "nuvole" || w.kind ? 0 : 1) - Math.floor(r01(`folla:${sl}`) * 2));
    const free = shuffled(POCKETS.filter((d) => d.names.some((x) => !x.includes("{p}")) && !out.some((x) => x.pocket === d.id)), `pass:${sl}`);
    for (let i = 0; i < pass && out.filter((x) => !x.job).length < DONGLES[m.gear.dongle]!.near && free[i]; i += 1) {
      const d = free[i]!;
      const key = `pass:${sl}:${d.id}`;
      let n = 0;
      const name = of(d.names.filter((x) => !x.includes("{p}")), `nm:${key}`).replace(/\d/g, () => String(Math.floor(r01(`${key}:${(n += 1)}`) * 10)));
      out.push({ key, pocket: d.id, who: null, name, dist: 3 + Math.floor(r01(`dist:${key}`) * 27), a: r01(`ang:${key}`), job: false });
    }
    return out;
  }
  const nearSt = (m: Me, key: string) => { const s = m.near[key]; return s && s.at > now() - DAY ? s : (m.near[key] = { at: now(), paired: false, shut: 0, done: false }); };
  const peekNear = (m: Me, key: string) => { const s = m.near[key]; return s && s.at > now() - DAY ? s : null; };
  function pair(a: AgentDoc, m: Me, w: Where, key: string): R {
    const x = nearby(m, w).find((q) => q.key === key);
    if (!x) return { ok: false, error: "è uscito dal raggio" };
    const s = nearSt(m, key);
    if (s.paired) return { ok: false, error: "siete già abbinati" };
    if (s.shut > now()) return { ok: false, error: "si è insospettito: riprova più tardi" };
    if (!drain(m, 3)) return flat;
    const n = 4 + Math.min(3, Math.floor(m.book.pair / 8));
    const seq: number[] = [];
    while (seq.length < n) { const h = Math.floor(Math.random() * HOPS); if (h !== seq.at(-1)) seq.push(h); }
    m.hop = { key, seq, until: now() + 60_000 };
    changed(a);
    return { ok: true, data: { says: "", gains: [], bad: false } };
  }
  function hop(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const h = m.hop;
    m.hop = null;
    if (!h || h.until < now()) return { ok: false, error: "il momento è passato: ricomincia" };
    const x = nearby(m, w).find((q) => q.key === h.key);
    if (!x) return { ok: false, error: "è uscito dal raggio" };
    const l = Array.isArray(p.seq) ? p.seq.map(Number) : [];
    const wrong = h.seq.filter((v, i) => l[i] !== v).length;
    const s = nearSt(m, h.key);
    s.at = now();
    changed(a);
    if (wrong > DONGLES[m.gear.dongle]!.slack) {
      s.shut = now() + 10 * 60_000;
      return { ok: true, data: { says: "Hai perso il passo. L'aggeggio si chiude a riccio e per un po' non ti risponde.", gains: notice(a, m, 4), bad: true } };
    }
    s.paired = true;
    m.book.pair += 1;
    game.bump(a, "rf:pair");
    dossier(m, w.city, 5);
    const gains = ["esperienza +8"];
    a.xp += 8;
    if (x.job && m.job) {
      doneTask(m, "vicino", pocketById.get(x.pocket)!.flaw);
      s.done = true;
      gains.push("un punto dell'incarico è fatto");
    }
    return { ok: true, data: { says: "Salti insieme a lui, passo per passo, come in un ballo di paese. Abbinati.", gains, bad: false, title: "Abbinati" } };
  }
  function pocketAct(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const x = nearby(m, w).find((q) => q.key === String(p.key ?? ""));
    const s = x && peekNear(m, x.key);
    if (!x || !s?.paired) return { ok: false, error: "prima dovete abbinarvi" };
    if (s.done) return { ok: false, error: "per oggi basta così" };
    const o = pocketById.get(x.pocket)!.opts.find((q) => q.id === String(p.opt ?? ""));
    if (!o) return { ok: false, error: "scegli che cosa fare" };
    if ((o.cost ?? 0) > a.credits) return { ok: false, error: "non hai abbastanza crediti" };
    s.done = true;
    m.book.dev += 1;
    const res = choose(a, m, w, o, x.who, null);
    if (!res.bad) game.bump(a, "rf:dev");
    if (o.id === "avvisa") game.bump(a, "rf:told"), (m.book.told += 1);
    dossier(m, w.city, 3);
    changed(a);
    return { ok: true, data: { ...res, title: pocketById.get(x.pocket)!.label } };
  }

  // ---------------------------------------------------------------- la caccia alla volpe
  const foxWhy = (m: Me, w: Where) => (w.kind ? "a bordo si muove tutto: la caccia si fa a piedi" : m.foxDay[w.city] === today() ? "per oggi, qui, niente da cercare" : null);
  const fixes = (m: Me) => (m.gear.ants.includes("direttiva") ? 5 : 4);
  function fox(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const what = String(p.what ?? "");
    if (what === "via") {
      const why = foxWhy(m, w);
      if (why) return { ok: false, error: why };
      if (m.fox && !m.fox.done && m.fox.city === w.city) return { ok: false, error: "la caccia è già cominciata" };
      const d = of(FOXES, `fox:${w.city}:${today()}`);
      m.fox = { id: d.id, city: w.city, x: Math.floor(Math.random() * FOX_W), y: Math.floor(Math.random() * FOX_H), fixes: [], over: null, won: false, done: false };
      m.foxDay[w.city] = today();
      changed(a);
      return { ok: true, data: { says: "", gains: [], bad: false } };
    }
    const f = m.fox;
    if (!f || f.done) return { ok: false, error: "non stai cercando niente" };
    if (w.kind || f.city !== w.city) return { ok: false, error: `la caccia è a ${f.city}` };
    if (what === "scelta") {
      if (!f.won) return { ok: false, error: "prima va trovata" };
      const o = foxById.get(f.id)!.opts.find((q) => q.id === String(p.opt ?? ""));
      if (!o) return { ok: false, error: "scegli che cosa fare" };
      f.done = true;
      const res = choose(a, m, w, o, null, null);
      changed(a);
      return { ok: true, data: { ...res, title: "Trovata" } };
    }
    if (f.over) return { ok: false, error: "la caccia è finita" };
    const x = Math.round(Number(p.x));
    const y = Math.round(Number(p.y));
    if (!(x >= 0 && x < FOX_W && y >= 0 && y < FOX_H)) return { ok: false, error: "fuori dalla mappa" };
    if (what === "punta") {
      if (f.fixes.length >= fixes(m)) return { ok: false, error: "rilevamenti finiti: adesso devi scegliere dove cercare" };
      if (f.fixes.some((q) => q.x === x && q.y === y)) return { ok: false, error: "da lì hai già ascoltato" };
      if (!drain(m, 4)) return flat;
      const err = m.gear.ants.includes("direttiva") ? 5 : 13;
      const deg = x === f.x && y === f.y ? -1 : (bearing(x, y, f.x, f.y) + (Math.random() * 2 - 1) * err + 360) % 360;
      f.fixes.push({ x, y, deg: Math.round(deg), err });
      changed(a);
      return { ok: true, data: { says: deg < 0 ? "Qui l'ago impazzisce: è a un passo." : "", gains: [], bad: false } };
    }
    if (what !== "cerca") return { ok: false, error: "comando sconosciuto" };
    if (!f.fixes.length) return { ok: false, error: "prima fai almeno un rilevamento" };
    const d = Math.max(Math.abs(x - f.x), Math.abs(y - f.y));
    f.over = { x, y, d };
    f.won = d <= 1;
    changed(a);
    if (!f.won) {
      f.done = true;
      return { ok: true, data: { says: `Un portone, un gatto, nessuna antenna. Era a ${d} isolati da lì.`, gains: ["esperienza +8"], bad: true } };
    }
    m.book.fox += 1;
    m.book.foxBest = Math.min(m.book.foxBest, f.fixes.length);
    game.bump(a, "rf:fox");
    a.xp += 25;
    line(m, w.city, "Trovato un trasmettitore nascosto", "ok");
    people.say("posto", null, w.city, `${a.handle} ha trovato un trasmettitore nascosto a ${w.city}.`, a.handle);
    return { ok: true, data: { says: foxById.get(f.id)!.found, gains: ["esperienza +25"], bad: false, title: d ? "Trovata, a un isolato" : "Trovata, al primo colpo" } };
  }

  // ---------------------------------------------------------------- gli incarichi
  const doneTask = (m: Me, k: TaskKind, flaw: string) => {
    const j = m.job;
    const t = j?.tasks.find((x) => x.kind === k && !x.done);
    if (!j || !t) return;
    t.done = true;
    if (!j.flaws.includes(flaw)) j.flaws.push(flaw);
  };
  function offer(a: AgentDoc, m: Me, city: string, i: number): Job | null {
    const id = `${city}:${today()}:${i}`;
    const k = r01(`jk:${id}`);
    const list = shopsOf(city);
    const orgs = orgsOf(city);
    const homes = RESIDENTS.filter((r) => people.townOf(r).city === city && !people.jailed(r));
    const kind = k < 0.4 && list.length ? "bottega" : k < 0.72 && orgs.length ? "ufficio" : "casa";
    const shop = kind === "bottega" ? of(list, `js:${id}`) : null;
    const org = kind === "ufficio" ? of(orgs, `jo:${id}`) : null;
    const who = kind === "casa" ? (homes.length ? of(homes, `jh:${id}`) : null) : null;
    if (kind === "casa" && !who) return null;
    const kinds: TaskKind[] = ["rete", "mappa"];
    if (kind === "ufficio" && r01(`t1:${id}`) < 0.6) kinds.push("codice");
    if (kind === "casa" && r01(`t2:${id}`) < 0.6) kinds.push("vicino");
    if (kinds.length < 3 && r01(`t3:${id}`) < 0.45) kinds.push("cimice");
    const pay = Math.round((120 + kinds.length * 85 + (kind === "ufficio" ? 110 : 0) + r01(`jp:${id}`) * 60) / 10) * 10;
    const j: Job = {
      id, city, client: shop ? SHOPS[shop].name : org ? org.org : who!.name, who: who ? people.row(a, who) : null, what: of(JOB_TEXT[kind], `jt:${id}`).replaceAll("{o}", org?.org ?? ""), tasks: [], rule: of(["caccia", "gemella", "vicini"] as const, `jr:${id}`), broken: false,
      pay: Math.round((pay * (1 + Math.min(100, m.rep) / 130) * (a.faction === "blue" ? 1.15 : 1)) / 10) * 10, hours: 24 + Math.floor(r01(`jq:${id}`) * 3) * 12, until: null, why: null, ref: shop ? `shop:${shop}` : (org?.id ?? who?.id ?? null), flaws: [], ids: { pocket: of(POCKETS.filter((x) => x.id !== "tracciatore"), `jd:${id}`).id },
    };
    j.tasks = kinds.map((t) => ({ kind: t, text: TASK_TEXT[t].replace("{n}", jobNet(j).ssid), done: false }));
    return j;
  }
  function offers(a: AgentDoc, m: Me, w: Where): Job[] {
    if (w.kind) return [];
    const gone = m.jobsDay.day === today() ? m.jobsDay.ids : [];
    const out: Job[] = [];
    for (let i = 0; i < JOBS_DAY; i += 1) {
      const j = offer(a, m, w.city, i);
      if (j && !gone.includes(j.id) && m.job?.id !== j.id) out.push(j);
    }
    return out;
  }
  function expired(a: AgentDoc, m: Me) {
    const j = m.job;
    if (!j || j.until! > now()) return;
    m.job = null;
    m.rep = Math.max(0, m.rep - 3);
    game.out.toast(a.id, "Un incarico radio è scaduto senza rapporto", "warn");
    changed(a);
  }
  function takeJob(a: AgentDoc, m: Me, w: Where, id: string): R {
    if (m.job) return { ok: false, error: "un incarico alla volta" };
    const j = offers(a, m, w).find((x) => x.id === id);
    if (!j) return { ok: false, error: "quell'incarico non c'è più" };
    if (m.jobsDay.day !== today()) m.jobsDay = { day: today(), ids: [] };
    m.jobsDay.ids.push(j.id);
    m.job = { ...j, until: now() + j.hours * H };
    changed(a);
    return { ok: true, data: { says: "Ti firmano un foglio: fino alla scadenza hai il permesso di provare. Tienilo in tasca, cambia tutto.", gains: [], bad: false, title: j.client } };
  }
  function quizOf(j: Job): Quiz[] {
    return [...new Set(j.flaws)].filter((f) => FLAWS[f]).slice(0, 4).map((f) => ({ id: f, title: FLAWS[f]!.title, opts: shuffled([FLAWS[f]!.right, ...FLAWS[f]!.wrong], `q:${j.id}:${f}`) }));
  }
  function report(a: AgentDoc, m: Me, w: Where, p: Record<string, unknown>): R {
    const j = m.job;
    if (!j) return { ok: false, error: "non hai un incarico" };
    if (w.kind || w.city !== j.city) return { ok: false, error: `il rapporto si consegna a ${j.city}` };
    const qs = quizOf(j);
    const done = j.tasks.filter((t) => t.done).length;
    if (!done) return { ok: false, error: "un rapporto vuoto non lo legge nessuno" };
    const ans = (p.ans ?? {}) as Record<string, unknown>;
    if (qs.some((q) => typeof ans[q.id] !== "number")) return { ok: false, error: "scegli un rimedio per ogni difetto" };
    const right = qs.filter((q) => q.opts[Number(ans[q.id])] === FLAWS[q.id]!.right).length;
    const all = done === j.tasks.length;
    const score = (done / j.tasks.length) * (qs.length ? 0.35 + 0.65 * (right / qs.length) : 0.5);
    const pay = Math.round((j.pay * score * (j.broken ? 0.6 : 1)) / 5) * 5;
    const full = all && right === qs.length && !j.broken;
    a.credits += pay;
    a.xp += 20 + done * 12;
    const rep = j.broken ? -4 : full ? 10 : score > 0.6 ? 6 : 2;
    const r0 = m.rep;
    m.rep = clamp(m.rep + rep, 0, 100);
    m.book.jobs += 1;
    m.book.paid += pay;
    if (full) m.book.perfect += 1, game.bump(a, "rf:perfect");
    game.bump(a, "rf:job");
    if (a.faction === "blue") game.meta.war.blue += 1;
    const who = j.ref ? (residentById.get(j.ref) ?? null) : null;
    const gains = [`+${fmtCr(pay)}`, `esperienza +${20 + done * 12}`, ...(m.rep !== r0 ? [`reputazione ${m.rep > r0 ? "+" : "−"}${Math.abs(m.rep - r0)}`] : []), ...(j.broken ? ["una regola non l'hai rispettata: −40%"] : []), ...apply(a, m, w, who, { ethics: 1, ...(who ? { trust: full ? 8 : 3 } : {}), ...(full ? { fame: 2 } : {}) })];
    m.job = null;
    delete m.nets[`job:${j.id}`];
    delete m.near[`job:${j.id}`];
    changed(a);
    line(m, w.city, `Rapporto consegnato: ${j.client}`, "ok");
    return { ok: true, data: { says: pick(right === qs.length && all ? REPORT_SAYS.full : right ? REPORT_SAYS.part : REPORT_SAYS.none), gains, bad: !right, title: qs.length ? `Rimedi giusti: ${right} su ${qs.length}` : "Rapporto consegnato", wrong: qs.filter((q) => q.opts[Number(ans[q.id])] !== FLAWS[q.id]!.right).map((q) => ({ title: q.title, right: FLAWS[q.id]!.right })) } };
  }

  // ---------------------------------------------------------------- la licenza e i collegamenti
  const examOf = (m: Me) => m.exam?.ids.map((i) => ({ q: EXAM[i]!.q, opts: shuffled([EXAM[i]!.ok, ...EXAM[i]!.no], `ex:${i}:${m.examAt}`) })) ?? null;
  const examWhy = (m: Me) => (m.call ? "la licenza ce l'hai già" : !m.exam && m.examAt > now() - 5 * 60_000 ? "la commissione torna fra qualche minuto" : null);
  function exam(a: AgentDoc, m: Me, w: Where, ans: unknown): R {
    if (!m.exam) {
      const why = examWhy(m);
      if (why) return { ok: false, error: why };
      m.examAt = now();
      m.exam = { ids: shuffled(EXAM.map((_, i) => i), `${a.id}:${now()}`).slice(0, 5) };
      changed(a);
      return { ok: true, data: { says: "", gains: [], bad: false } };
    }
    const l = Array.isArray(ans) ? ans.map(Number) : [];
    const qs = examOf(m)!;
    if (l.length < qs.length) return { ok: false, error: "rispondi a tutte le domande" };
    const right = qs.filter((q, i) => q.opts[l[i]!] === EXAM[m.exam!.ids[i]!]!.ok).length;
    m.exam = null;
    m.examAt = now();
    changed(a);
    if (right < 4) return { ok: true, data: { says: "La commissione sospira, chiude la cartellina e ti augura buona fortuna per la prossima volta.", gains: [], bad: true, title: `Risposte giuste: ${right} su 5` } };
    const letters = a.handle.toUpperCase().normalize("NFD").replace(/[^A-Z]/g, "").padEnd(3, "XYZ");
    m.call = `AE${1 + Math.floor(r01(`call:${a.id}`) * 9)}${letters.slice(0, 3)}`;
    a.xp += 40;
    game.mail(a, "ISPETTORATO", "La tua licenza di radioamatore", `Da oggi il tuo nominativo è ${m.call}. Usalo quando trasmetti, saluta sempre alla fine, e non disturbare chi ascolta.`);
    line(m, w.city, `Licenza presa: ${m.call}`, "ok");
    return { ok: true, data: { says: `Timbro, firma, stretta di mano. Da oggi in radio ti chiami ${m.call}.`, gains: ["esperienza +40"], bad: false, title: `Risposte giuste: ${right} su 5` } };
  }
  const cqWhy = (m: Me) => (!m.call ? "per trasmettere serve la licenza" : m.cqAt > now() - 90_000 ? "lascia respirare la frequenza: riprova fra un minuto" : null);
  function cq(a: AgentDoc, m: Me, w: Where): R {
    const why = cqWhy(m);
    if (why) return { ok: false, error: why };
    if (!drain(m, 6)) return flat;
    m.cqAt = now();
    const gains = notice(a, m, 3);
    const k = Math.min(1.12, ANTS[m.gear.ant].k.corte) * airOf(a, w).corte;
    changed(a);
    if (roll(a) > 0.42 * k + (nightAt(w.hour) ? 0.25 : 0.08) + m.gear.rx * 0.05) return { ok: true, data: { says: pick(QSO_NONE), gains, bad: true, title: "Nessuna risposta" } };
    const here = townByName.get(w.city)!;
    const left = TOWNS.filter((t) => t.city !== w.city && !m.qsl.includes(t.city));
    // la notte arriva più lontano; una città nuova risponde più volentieri
    const l = (left.length && Math.random() < 0.8 ? left : TOWNS.filter((t) => t.city !== w.city)).map((t) => ({ t, k: Math.random() * (nightAt(w.hour) ? 1 : 80 / (40 + span(here, t))) })).sort((p, q) => q.k - p.k);
    const t = l[0]!.t;
    const folk = RESIDENTS.filter((r) => people.townOf(r).city === t.city);
    const r = folk.find((x) => x.hobbies.includes("radio") || x.hobbies.includes("saldatore")) ?? (folk.length ? pick(folk) : pick(RESIDENTS));
    const fresh = !m.qsl.includes(t.city);
    if (fresh) m.qsl.push(t.city), game.bump(a, "rf:qsl");
    const far = Math.round(span(here, t) * 111);
    m.book.qso += 1;
    game.bump(a, "rf:call");
    if (far > m.book.far) (m.book.far = far), (m.book.farCity = t.city);
    if (people.met(a, r.id)) people.addTrust(a, r.id, 2);
    else people.meet(a, r.id, 3);
    a.xp += fresh ? 18 : 6;
    gains.unshift(...(fresh ? [`cartolina QSL da ${t.city}`] : []), `esperienza +${fresh ? 18 : 6}`, `distanza: ${far.toLocaleString("it-IT")} km`);
    line(m, w.city, `Collegamento con ${t.city}`, "ok");
    return { ok: true, data: { says: pick(QSO).replaceAll("{c}", t.city).replaceAll("{p}", r.name), gains, bad: false, title: `${t.city} risponde` } };
  }

  // ---------------------------------------------------------------- raccogliere e consegnare
  const scanWhy = (m: Me, w: Where) => (m.scan === `${w.key}@${w.kind ? "" : slot()}` ? (w.kind ? "per questo tratto hai già ascoltato" : "l'aria è la stessa di poco fa") : null);
  function scan(a: AgentDoc, m: Me, w: Where): R {
    const why = scanWhy(m, w);
    if (why) return { ok: false, error: why };
    if (!drain(m, 5)) return flat;
    m.scan = `${w.key}@${w.kind ? "" : slot()}`;
    const n = w.kind === "aereo" ? 2 + Math.floor(Math.random() * 4) : 6 + Math.floor(Math.random() * (w.kind ? 22 : 12)) + m.gear.card * 4;
    m.book.drive += n;
    game.bump(a, "rf:drive", n);
    dossier(m, w.city, w.kind ? 3 : 6);
    if (w.to && w.to !== w.city) dossier(m, w.to, 3);
    const open = Math.floor(n * (0.08 + Math.random() * 0.14));
    a.xp += 5;
    changed(a);
    return { ok: true, data: { says: w.kind ? "Il paesaggio scorre, e le reti con lui: ogni finestra accesa ha un nome." : "Un giro dell'isolato con lo zaino acceso. Ogni portone ha qualcosa da dire.", gains: [`reti contate: ${n}`, `senza chiave: ${open}`, "esperienza +5"], bad: false, title: "Rilevamento" } };
  }
  const dossierWhy = (m: Me, w: Where) => (w.kind ? "si consegna da fermi" : m.sent[w.city] === week() ? "per questa settimana, su questa città, hai già detto tutto" : (m.dossier[w.city] ?? 0) < DOSSIER_AT ? "mancano ancora dei pezzi" : null);
  function send(a: AgentDoc, m: Me, w: Where, what: string): R {
    const why = dossierWhy(m, w);
    if (why) return { ok: false, error: why };
    if (!Object.hasOwn(DOSSIER, what)) return { ok: false, error: "a chi lo dai?" };
    const e: Record<string, REff> = { vendi: { cr: 420, ethics: -3, heat: 3, xp: 20 }, stampa: { fame: 5, ethics: 1, xp: 40, cr: 80 }, citta: { ethics: 3, heat: -5, cr: 160, xp: 30, war: a.faction === "blue" ? 2 : 0 } };
    m.dossier[w.city] = 0;
    m.sent[w.city] = week();
    m.book.sold += 1;
    game.bump(a, "rf:dossier");
    const gains = apply(a, m, w, null, e[what]!);
    if (what === "stampa") game.feed(`Un giornale di ${w.city} pubblica quello che si sente nell'aria della città. Firmato: ${a.handle}.`, "sys");
    changed(a);
    line(m, w.city, `Consegnato il dossier dell'etere di ${w.city}`, "ok");
    return { ok: true, data: { says: DOSSIER[what as keyof typeof DOSSIER].says, gains, bad: false, title: `L'etere di ${w.city}` } };
  }

  // ---------------------------------------------------------------- il negozio e le manopole
  const discount = (w: Where) => !w.kind && shopsOf(w.city).includes("tv") && isOpen("tv", w.hour);
  function buy(a: AgentDoc, m: Me, w: Where, what: string, id: string): R {
    const g = m.gear;
    const cut = discount(w) ? 0.85 : 1;
    const ladder = { rx: RXS, bat: BATS, card: CARDS, dongle: DONGLES } as const;
    let cost = 0;
    let name = "";
    let give: () => void;
    if (what === "blank") {
      if (m.blanks >= BLANK_MAX) return { ok: false, error: "la scatola dei supporti è piena" };
      (cost = BLANK_COST), (name = "Supporto vuoto"), (give = () => (m.blanks += 1));
    } else if (what === "ant") {
      if (!ANT_IDS.includes(id as Ant)) return { ok: false, error: "quell'antenna non esiste" };
      if (g.ants.includes(id as Ant)) return { ok: false, error: "ce l'hai già" };
      (cost = ANTS[id as Ant].cost), (name = ANTS[id as Ant].label), (give = () => (g.ants.push(id as Ant), (g.ant = id as Ant)));
    } else if (what === "rx" || what === "bat" || what === "card" || what === "dongle") {
      const x = ladder[what][g[what] + 1];
      if (!x) return { ok: false, error: "meglio di così non si trova" };
      (cost = x.cost), (name = x.label), (give = () => (what === "bat" && (m.charge = { v: x && "cap" in x ? x.cap : 0, at: now() }), (g[what] += 1)));
    } else return { ok: false, error: "comando sconosciuto" };
    cost = Math.round(cost * cut);
    if (a.credits < cost) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
    a.credits -= cost;
    give();
    if (what !== "blank") game.bump(a, "rf:kit"), line(m, w.city, `Sul banco: ${name}`, "ok");
    changed(a);
    return { ok: true, data: { says: "", gains: [`${name}: −${fmtCr(cost)}`], bad: false } };
  }
  function van(a: AgentDoc, m: Me, w: Where, opt: string): R {
    const v = m.van && vanById.get(m.van.id);
    if (!m.van || !v) return { ok: false, error: "non c'è nessuno" };
    const o = v.opts.find((x) => x.id === opt);
    if (!o) return { ok: false, error: "scegli che cosa fare" };
    if ((o.cost ?? 0) > a.credits) return { ok: false, error: "non hai abbastanza crediti" };
    m.van = null;
    const res = choose(a, m, w, o, null, null);
    if (res.bad) m.book.caught += 1;
    else game.bump(a, "rf:van");
    changed(a);
    return { ok: true, data: res };
  }
  /** Chi non risponde al furgone se la cava con poco: potrebbe non essere nemmeno in casa. */
  function settle(a: AgentDoc, m: Me) {
    expired(a, m);
    if (m.van && m.van.until <= now()) {
      m.van = null;
      m.expo = { v: Math.max(0, expoOf(m) - 20), at: now() };
      changed(a);
    }
    if (m.hop && m.hop.until < now()) m.hop = null;
    const n = m.clones.length;
    m.clones = m.clones.filter((c) => c.until > now());
    m.bridges = m.bridges.filter((b) => b.until > now());
    if (n !== m.clones.length) dirty = true;
  }

  // ---------------------------------------------------------------- la vista
  function view(a: AgentDoc): RadioView {
    const m = meOf(a);
    const w = travel.where(a);
    settle(a, m);
    const t = townByName.get(w.city)!;
    const sl = `${w.key}@${slot()}`;
    const num = numOf(m);
    const whole = num.got.every(Boolean);
    const netRows = nets(m, w).map((n): NetRow => {
      const s = peekNet(m, n.key);
      const met = n.owner && people.met(a, n.owner.id);
      return {
        key: n.key, ssid: n.ssid, sec: n.sec, ch: n.ch, bars: n.bars, clients: n.clients, kind: n.kind, shop: n.shop, open: n.shop ? isOpen(n.shop, w.hour) : true, sign: n.org ? (SIGN[n.org.kind] ?? "uff") : n.kind === "pubblica" ? "pub" : null, job: n.job, owner: n.shop ? SHOPS[n.shop].name : n.org ? n.org.org : n.kind === "casa" ? (met ? n.owner!.name : w.kind ? "qualcuno che viaggia con te" : "qualcuno che abita qui") : null, who: n.owner && (met || n.shop) ? people.row(a, n.owner) : null,
        inside: Boolean(s?.inside), hs: Boolean(s?.hs), heard: s?.pr ?? 0, dict: s?.dict && !s.inside ? { ...s.dict, len: n.root.length + n.add.length, clue: clueOf(a, n) } : null, told: Boolean(s?.told), bridge: m.bridges.some((b) => b.key === n.key),
        devs: s?.inside ? n.devs.map((id): DevRow => { const d = devById.get(id)!; const done = s.done.includes(id); return { id, kind: id, label: d.label, flaw: FLAWS[d.flaw]?.title ?? null, text: d.text, done, opts: done ? [] : d.opts.map((o) => optRow(a, o)) }; }) : [],
        acts: (Object.keys(NET_ACTS) as NetAct[]).map((id) => ({ id, why: netWhy(a, m, n, s, id) })).filter((x): x is { id: NetAct; why: string | null } => x.why !== undefined),
      };
    });
    const nearRows = nearby(m, w).map((x): NearRow => {
      const s = peekNear(m, x.key);
      const d = pocketById.get(x.pocket)!;
      const paired = Boolean(s?.paired);
      return { key: x.key, kind: d.id, label: d.label, name: x.name, who: x.who ? people.row(a, x.who) : null, dist: x.dist, a: x.a, paired, shut: (s?.shut ?? 0) > now(), text: paired ? fill(d.text, w, x.who, null) : "", flaw: paired ? (FLAWS[d.flaw]?.title ?? null) : null, done: Boolean(s?.done), job: x.job, opts: paired && !s?.done ? d.opts.map((o) => ({ ...optRow(a, o), label: fill(o.label, w, x.who, null) })) : [] };
    });
    const f = m.fox && m.fox.city === w.city && !w.kind ? m.fox : null;
    const fd = f && foxById.get(f.id)!;
    const strip = ({ ref: _r, flaws: _f, ids: _i, ...j }: Job, why: string | null): JobRow => ({ ...j, why });
    const z = m.puzzle && m.tapes.find((x) => x.id === m.puzzle!.tape && !x.done);
    return {
      now: now(), city: w.city, at: w.to ? `${w.city} → ${w.to}` : w.city, aboard: w.kind, style: w.style, line: w.line, hour: w.hour, clock: people.clock(t), weather: w.sky, land: w.land, air: airOf(a, w), gear: { ...m.gear, ants: [...m.gear.ants] }, blanks: m.blanks, charge: Math.floor(chargeOf(m)), cap: capOf(m), expo: Math.round(expoOf(m)),
      signals: signals(m, w).map((h) => h.live), until: (slot() + 1) * SLOT, heard: m.got.slot === sl ? Object.fromEntries(Object.entries(m.got.keys).map(([k, v]) => [k, v.q])) : {},
      tapes: m.tapes.map(({ node: _n, ...x }) => x),
      clones: m.clones.map((c) => { const d = cloneById.get(c.what)!; const org = c.node ? (game.nodes.get(c.node)?.org ?? "un ufficio") : "un ufficio"; return { id: c.id, what: c.what, label: d.label.replaceAll("{o}", org), sub: d.sub, city: c.city, uses: c.uses, until: c.until, why: cloneWhy(c, w), text: d.text.replaceAll("{o}", org), opts: d.opts.map((o) => optRow(a, o)) }; }),
      puzzle: z ? puzzleOf(m, z) : null, pics: m.pics,
      seen: Object.fromEntries(SIGNALS.filter((d) => m.seen[d.id]).map((d) => [d.id, { ...m.seen[d.id]!, label: d.label.replaceAll("{o}", "un ufficio"), hint: d.hint, band: d.band, kind: d.kind }])), sigs: SIGNALS.length,
      nets: netRows, nearby: nearRows, hop: m.hop, bridges: m.bridges.map(({ key: _k, ...b }) => b),
      fox: f && fd && !(f.done && !f.over) ? { id: f.id, text: fd.text, left: fixes(m) - f.fixes.length, fixes: f.fixes, over: f.over ? { x: f.x, y: f.y, gx: f.over.x, gy: f.over.y, d: f.over.d } : null, choice: f.won && !f.done ? { text: fd.found, opts: fd.opts.map((o) => optRow(a, o)) } : null } : null, foxWhy: foxWhy(m, w),
      job: m.job ? strip(m.job, w.kind || w.city !== m.job.city ? `il lavoro è a ${m.job.city}` : null) : null, offers: offers(a, m, w).map((j) => strip(j, m.job ? "un incarico alla volta" : null)), rep: m.rep, quiz: m.job && m.job.tasks.some((x) => x.done) ? quizOf(m.job) : null,
      call: m.call, exam: examOf(m), examWhy: examWhy(m), qsl: m.qsl, cqWhy: cqWhy(m),
      look: block.lookOf(a.id), numbers: { got: num.got.map((g, i) => (g ? groupOf(num.week, i) : null)), city: whole ? spotOf(num.week) : null, done: num.done, here: whole && !num.done && !w.kind && spotOf(num.week) === w.city },
      dossier: { pts: m.dossier[w.city] ?? 0, why: dossierWhy(m, w) }, dossiers: Object.fromEntries(Object.entries(m.dossier).filter(([, v]) => v > 0)), van: m.van ? { id: m.van.id, text: vanById.get(m.van.id)!.text, until: m.van.until, opts: vanById.get(m.van.id)!.opts.map((o) => optRow(a, o)) } : null, book: m.book, scanWhy: scanWhy(m, w), disc: discount(w), pass: m.pass,
    };
  }
  game.radioPulse = (a) => {
    const m = state.me[a.id];
    const v = m?.van && m.van.until > now() ? m.van.until : null;
    const j = m?.job && m.job.until! > now() ? m.job.until : null;
    return { van: v, job: j, city: travel.cityNow(a) };
  };

  // ---------------------------------------------------------------- i comandi
  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    if (cmd === "view") return { ok: true, data: view(a) };
    const m = meOf(a);
    settle(a, m);
    const w = travel.where(a);
    const id = String(p.id ?? "");
    const done = (r: R): R => (r.ok ? { ...r, data: { says: "", gains: [], bad: false, ...(r.data as object), radio: view(a) } } : r);
    switch (cmd) {
      case "rec": return done(rec(a, m, w, p));
      case "decode": return done(decode(a, m, w, p));
      case "clone": return done(clone(a, m, w, id));
      case "use": return done(use(a, m, w, id, String(p.opt ?? "")));
      case "drop":
        m.tapes = m.tapes.filter((t) => t.id !== id);
        if (m.puzzle?.tape === id) m.puzzle = null;
        changed(a);
        return done({ ok: true });
      case "net": return done(netAct(a, m, w, p));
      case "word": return done(word(a, m, w, p));
      case "device": return done(device(a, m, w, p));
      case "tell": return done(tell(a, m, w, String(p.key ?? "")));
      case "bridge": return done(bridge(a, m, w, String(p.key ?? "")));
      case "pair": return done(pair(a, m, w, String(p.key ?? "")));
      case "hop": return done(hop(a, m, w, p));
      case "pocket": return done(pocketAct(a, m, w, p));
      case "fox": return done(fox(a, m, w, p));
      case "job": return done(takeJob(a, m, w, id));
      case "quit":
        if (!m.job) return { ok: false, error: "non hai un incarico" };
        m.job = null;
        m.rep = Math.max(0, m.rep - 2);
        changed(a);
        return done({ ok: true });
      case "report": return done(report(a, m, w, p));
      case "exam": return done(exam(a, m, w, p.ans));
      case "cq": return done(cq(a, m, w));
      case "numbers": return done(dig(a, m, w));
      case "scan": return done(scan(a, m, w));
      case "dossier": return done(send(a, m, w, String(p.what ?? "")));
      case "buy": return done(buy(a, m, w, String(p.what ?? ""), id));
      case "van": return done(van(a, m, w, String(p.opt ?? "")));
      case "set": {
        if (typeof p.ant === "string" && m.gear.ants.includes(p.ant as Ant)) m.gear.ant = p.ant as Ant;
        if (typeof p.skin === "string" && Object.hasOwn(SKINS, p.skin)) m.gear.skin = p.skin;
        if (typeof p.body === "string" && Object.hasOwn(BODIES, p.body)) m.gear.body = p.body;
        changed(a);
        return done({ ok: true });
      }
      default: return { ok: false, error: "comando sconosciuto" };
    }
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = meOf(a);
    const w = travel.where(a);
    if (typeof p.luck === "number") luck.set(a.id, p.luck);
    if (typeof p.credits === "number" && Number.isFinite(p.credits)) a.credits = p.credits;
    if (typeof p.expo === "number") m.expo = { v: clamp(p.expo, 0, 100), at: now() };
    if (typeof p.charge === "number") m.charge = { v: p.charge, at: now() };
    if (p.gear && typeof p.gear === "object") Object.assign(m.gear, p.gear);
    if (typeof p.blanks === "number") m.blanks = p.blanks;
    if (typeof p.van === "string") m.van = { id: p.van, until: now() + 4 * 60_000 };
    if (p.fresh) (m.foxDay = {}), (m.fox = null), (m.jobsDay = { day: 0, ids: [] }), (m.got = { slot: "", keys: {} }), (m.sent = {}), (m.cqAt = 0), (m.examAt = 0), (m.scan = "");
    if (p.numbers) numOf(m).got = numOf(m).got.map(() => true);
    if (typeof p.dossier === "number") m.dossier[w.city] = p.dossier;
    if (typeof p.call === "string") m.call = p.call;
    if (p.book && typeof p.book === "object") Object.assign(m.book, p.book);
    if (Array.isArray(p.pics)) m.pics = p.pics.map(String).filter((x) => PIC_IDS.includes(x));
    if (Array.isArray(p.qsl)) m.qsl = p.qsl.map(String).filter((x) => townByName.has(x));
    if (typeof p.rep === "number") m.rep = clamp(p.rep, 0, 100);
    if (p.late && m.job) m.job.until = now() - 1;
    if (typeof p.inside === "string") Object.assign(netSt(m, p.inside), { inside: true, done: [], told: false, how: "parola", at: now() });
    if (typeof p.hs === "string") { const n = nets(m, w).find((x) => x.key === p.hs); if (n) { const st = netSt(m, n.key); (st.hs = true), openDict(m, n, st); } }
    if (typeof p.paired === "string") Object.assign(nearSt(m, p.paired), { paired: true, done: false, shut: 0, at: now() });
    // una registrazione pulita di un segnale a scelta, con le manopole giuste
    let got: unknown = null;
    if (typeof p.sig === "string") {
      const def = SIGNALS.find((d) => d.id === p.sig) ?? (p.sig === "provino" ? JOB_SIGS.codice : p.sig === "cimice" ? JOB_SIGS.cimice : null);
      if (def) {
        const orgs = orgsOf(w.city);
        const h: Heard = { def, who: def.who ? (w.folk.find(def.who) ?? RESIDENTS[0]!) : null, org: def.org ? (orgs[0] ?? null) : null, live: { key: `${def.id}@prova@${now()}:${Math.random()}`, band: def.band, demod: def.demod, bw: def.bw, motion: def.motion, f: 0.5, p: 0.6, seed: 1, name: null } };
        got = catchIt(a, m, w, h, typeof p.q === "number" ? Math.min(100, p.q) : 90, null);
      }
    }
    changed(a);
    return { ok: true, data: { me: m, got, nets: nets(m, w), spot: spotOf(week()), quiz: m.job ? quizOf(m.job).map((q) => q.opts.indexOf(FLAWS[q.id]!.right)) : null, exam: m.exam ? examOf(m)!.map((q, i) => q.opts.indexOf(EXAM[m.exam!.ids[i]!]!.ok)) : null, puzzle: m.puzzle, counters: Object.fromEntries(Object.entries(a.counters).filter(([k]) => k.startsWith("rf:"))) } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "radio" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      for (const [id, m] of Object.entries(state.me)) {
        if (!game.agents.has(id)) { delete state.me[id]; continue; }
        // le reti e gli aggeggi dimenticati
        for (const [k, s] of Object.entries(m.nets)) if (s.at < now() - NET_MEM) delete m.nets[k];
        for (const [k, s] of Object.entries(m.near)) if (s.at < now() - DAY) delete m.near[k];
      }
      game.store.put("radio", "state", state);
      dirty = false;
    },
    /** Per le prove. */
    state, view, air, signals, nets, nearby, clones: CLONES,
    /** Un viaggio in treno già pagato (da chi, meglio non chiederlo). */
    pass(a: AgentDoc) {
      meOf(a).pass = true;
      dirty = true;
    },
  };
}
/** Che cosa si sa di chi ha scelto la parola, secondo la passione. */
export const CLUES: Record<string, string> = {
  gatto: "In casa comanda un gatto.", cane: "Alla porta c'è un guinzaglio.", codice: "Sulla scrivania, tre tastiere.", radio: "Sul tetto c'è un'antenna di troppo.", cucina: "Dalla finestra esce profumo di soffritto.", piante: "Il balcone è una giungla.", tv: "La sera la finestra è azzurra.", scacchi: "Una partita a metà, sul tavolino.",
  legge: "I libri arrivano fino alle scale.", irc: "Alle tre di notte scrive ancora.", bbs: "Una linea del telefono soltanto per il modem.", saldatore: "Un filo di fumo, e odore di stagno.", tracker: "Il basso si sente dal pianerottolo.", ansi: "Disegna con i quadratini.", foto: "Una lampadina rossa in bagno.", concerto: "Le orecchie fischiano ancora da sabato.",
  carte: "Un mazzo consumato, in tasca.", corsa: "Scarpe da corsa ad asciugare.", palestra: "Un bilanciere usato come attaccapanni.", giochi: "In tasca, solo gettoni.", bar: "Al bancone ha il suo sgabello.", karaoke: "Canta sotto la doccia, forte.", telefono: "Sempre al telefono, sempre con la stessa persona.", cinema: "Biglietti del cinema come segnalibro.", spesa: "Conserva tutti gli scontrini.",
};
