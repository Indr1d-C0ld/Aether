// Le botteghe: chi c'è dentro, che cosa ci si fa, i regali da portare a chi conosci, e la sala giochi con le sue classifiche
// (regole e testi in shared/shops.ts, giochi in shared/arcade.ts). Le partite si giocano nel client, ma il punteggio lo
// decide il server rigiocando la registrazione. Gli abitanti giocano anche loro: ogni settimana si ricomincia da capo.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import { RESIDENTS, TOWNS, atLocal, localDay, roll, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { ACTS, travelCost, type Face } from "../shared/crowd.ts";
import { fmtCr } from "../shared/rules.ts";
import { CABS, TAPE_MAX, TPS, cabById, medalOf, replay, type CabId } from "../shared/arcade.ts";
import { BAG_MAX, DEALS_DAY, GIFTS_DAY, GIFT_TRUST, LOST, PLUSH, SHOPS, cabsOf, giftById, giftFor, hash, isOpen, shopsOf, type CabRow, type DealRow, type Gift, type GiftHit, type PlayEnd, type ScoreRow, type ShopKind, type ShopView } from "../shared/shops.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Today = { day: number; done: string[]; gave: number; trips: string[]; plays: number };
type State = {
  today: Record<string, Today>;
  bag: Record<string, string[]>;
  gave: Record<string, Record<string, number>>; // a chi, e quando
  kinds: Record<string, ShopKind[]>;
  best: Record<string, Partial<Record<CabId, number>>>;
  week: number;
  rows: Record<string, { id: string; score: number }[]>; // città:gioco → i punteggi dei giocatori, questa settimana
  tops: Record<string, string[]>; // dove hai già preso il premio del primo posto, questa settimana
  beat: Record<string, string[]>; // chi hai già superato, questa settimana
  above: Record<string, string[]>; // agente|città:gioco → chi ti stava davanti l'ultima volta
  told: Record<string, number>; // l'ultimo «ti ho battuto»
  world: Partial<Record<CabId, string>>; // chi ha già festeggiato il record di sempre
};
type Session = { id: string; cab: CabId; city: string; seed: number; at: number; tape: string };

const now = () => Date.now();
const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
/** La settimana comincia il lunedì. */
const weekOf = (day: number) => Math.floor((day + 3) / 7);
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const PLAY_COST = 10;
const TOP_PRIZE = 250;
const TOP_FULL = 3; // i primi posti pagati per intero, ogni settimana
const XP_PLAYS = 5; // le partite del giorno che danno esperienza
const MEDAL_XP = [0, 20, 50, 120];
const BOARD = 8;
const THANKS: Record<GiftHit, string[]> = {
  love: ["Come facevi a saperlo? Non lo dico mai a nessuno.", "Lo cercavo da mesi. Da mesi!", "Questo lo tengo. Questo lo tengo davvero.", "Nessuno mi regala mai la cosa giusta. Fino a oggi."],
  ok: ["Che pensiero. Grazie.", "Mi serviva, più o meno. Grazie.", "Non dovevi. Però fa piacere.", "Lo metto subito dove si vede."],
  meh: ["Ah. Grazie. Troverò dove metterlo.", "È… particolare.", "Conosco qualcuno a cui piacerà.", "Il pensiero c'è. Il resto anche, più o meno."],
};

export function installShops(game: Game, crowd: ReturnType<typeof installCrowd>) {
  const people = crowd.api;
  const blank = (): State => ({ today: {}, bag: {}, gave: {}, kinds: {}, best: {}, week: weekOf(today()), rows: {}, tops: {}, beat: {}, above: {}, told: {}, world: {} });
  const state: State = { ...blank(), ...(game.store.get<Partial<State>>("shops", "state") ?? {}) };
  let dirty = false;
  const plays = new Map<string, Session>();
  let seq = 0;
  const dev = () => process.env.AETHER_DEV === "1";
  let strict = process.env.AETHER_FAST !== "1"; // nelle prove le partite le gioca un automa, molto più in fretta
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  function dayOf(a: AgentDoc): Today {
    const t = state.today[a.id];
    if (t && t.day === today()) return t;
    return (state.today[a.id] = { day: today(), done: [], gave: 0, trips: [], plays: 0 });
  }
  function rollWeek() {
    const w = weekOf(today());
    if (state.week === w) return;
    Object.assign(state, { week: w, rows: {}, tops: {}, beat: {}, above: {} });
    dirty = true;
  }

  // ---------------------------------------------------------------- il viaggio
  function home(a: AgentDoc): Town {
    const t = townByName.get(game.homeCity(a));
    if (t) return t;
    const x = game.homeX(a);
    return [...TOWNS].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]!;
  }
  /** Il biglietto per una città: si paga una volta al giorno, e a casa propria mai. */
  function trip(a: AgentDoc, t: Town): number {
    const h = home(a);
    const at = townByName.get(game.here?.(a) ?? "");
    if (h.city === t.city || at?.city === t.city || dayOf(a).trips.includes(t.city)) return 0;
    return travelCost(Math.min(Math.hypot(t.x - h.x, t.y - h.y), at ? Math.hypot(t.x - at.x, t.y - at.y) : Infinity));
  }
  function pay(a: AgentDoc, t: Town, cost: number) {
    const d = dayOf(a);
    a.credits -= cost + trip(a, t);
    if (!d.trips.includes(t.city) && home(a).city !== t.city) d.trips.push(t.city);
  }

  // ---------------------------------------------------------------- chi c'è dentro
  /** Chi si trova in ciascuna bottega della città: chi ci lavora e chi ci è capitato. Ognuno sta in un posto solo. */
  function inside(t: Town): Map<ShopKind, { keeper: Resident | null; folk: Resident[] }> {
    const h = people.hourAt(t.x);
    const shops = shopsOf(t.city);
    const open = shops.filter((k) => isOpen(k, h));
    const out = new Map(shops.map((k) => [k, { keeper: null as Resident | null, folk: [] as Resident[] }]));
    // chi è in trasferta qui entra come chi è per strada; chi è via, no
    const here = RESIDENTS.map((r) => ({ r, s: people.slotNow(r) })).filter(({ r, s }) => (s.act === "trasferta" ? s.place === t.city : people.townOf(r).city === t.city && !people.jailed(r))).map((x) => (x.s.act === "trasferta" ? { r: x.r, s: { ...x.s, act: "strada" } } : x));
    const used = new Set<string>();
    for (const k of open) {
      const x = here.find(({ r, s }) => !used.has(r.id) && ["lavoro", "giro", "ronda"].includes(s.act) && !s.nodeId && SHOPS[k].trades.includes(people.tradeOf(r).id));
      if (x) (out.get(k)!.keeper = x.r), used.add(x.r.id);
    }
    for (const { r, s } of here) {
      if (used.has(r.id)) continue;
      const fit = open.filter((k) => SHOPS[k].acts.includes(s.act));
      if (!fit.length || (["strada", "incontro"].includes(s.act) && hash(`${r.id}:${Math.floor(h)}`) % 3 === 0)) continue;
      out.get(fit[hash(`${r.id}:${Math.floor(h * 2)}`) % fit.length]!)!.folk.push(r);
    }
    return out;
  }
  const known = (a: AgentDoc, t: Town) => RESIDENTS.filter((r) => people.townOf(r).city === t.city && people.met(a, r.id) && !people.jailed(r) && people.slotNow(r).act !== "dorme");
  const strangers = (a: AgentDoc, t: Town) => RESIDENTS.filter((r) => people.townOf(r).city === t.city && !people.met(a, r.id) && !people.jailed(r));
  /** Chi, fra chi conosci, si fida meno di te. */
  const coldest = (a: AgentDoc) => RESIDENTS.filter((r) => people.met(a, r.id) && !people.jailed(r) && people.trust(a, r.id) < 60).sort((p, q) => people.trust(a, p.id) - people.trust(a, q.id))[0] ?? null;
  const ownGadgets = (a: AgentDoc) => Object.entries(a.cooldowns ?? {}).filter(([k, at]) => !k.includes(":") && at > now());
  const stuckMoney = (a: AgentDoc) => a.pending.filter((p) => p.clearAt > now());

  // ---------------------------------------------------------------- le commissioni
  function dealWhy(a: AgentDoc, t: Town, k: ShopKind, id: string, cost: number, folk: Resident[]): string | null {
    const d = dayOf(a);
    if (d.done.includes(`${k}.${id}`)) return "già fatto: torna domani";
    if (d.done.length >= DEALS_DAY) return `per oggi basta commissioni: al massimo ${DEALS_DAY} al giorno`;
    const all = cost + trip(a, t);
    if (a.credits < all) return `ti servono ${fmtCr(all)}`;
    switch (`${k}.${id}`) {
      case "bar.giro": return folk.length ? null : "adesso c'è solo gente di passaggio";
      case "pane.colazione": return known(a, t).length ? null : "qui non conosci nessuno che sia in piedi";
      case "tv.ricambi": return a.storage.reduce((s, x) => s + x.size, 0) + 1 <= game.storageMax(a) ? null : "il tuo archivio è pieno";
      case "fiori.biglietto": return coldest(a) ? null : "non c'è nessuno a cui servano dei fiori";
      case "barbiere.taglio": return a.heat > 0 ? null : "nessuno ti sta cercando";
      case "barbiere.strada": return strangers(a, t).length ? null : "in questa città conosci già tutti";
      case "farmacia.occhi": return ownGadgets(a).length ? null : "non hai gadget in ricarica";
      case "bucato.lava": return stuckMoney(a).length ? null : "non hai bonifici in attesa";
      case "bucato.cesto": case "giochi.pinza": return (state.bag[a.id]?.length ?? 0) < BAG_MAX ? null : "la borsa dei regali è piena";
      default: return null;
    }
  }
  const buff = (a: AgentDoc, k: "cpu" | "modem", ms: number) => ((a.buffs ??= {})[k] = Math.max(a.buffs[k] ?? 0, now() + ms));
  const names = (l: Resident[]) => l.map((r) => r.name).join(", ");
  /** Fa la commissione e racconta com'è andata. */
  function run(a: AgentDoc, t: Town, k: ShopKind, id: string, opt: string, folk: Resident[]): string {
    switch (`${k}.${id}`) {
      case "cafe.tavolo": return people.secret(a);
      case "cafe.doppio": return buff(a, "cpu", 10 * MIN), "ti tremano un po' le mani, ma scrivi alla velocità della luce";
      case "bar.giro": {
        const old = folk.filter((r) => people.met(a, r.id));
        const fresh = folk.filter((r) => !people.met(a, r.id)).slice(0, 3);
        for (const r of old) people.addTrust(a, r.id, 3);
        for (const r of fresh) people.meet(a, r.id, 6);
        return fresh.length ? `alla tua salute. Adesso conosci anche ${names(fresh)}` : `alla tua salute: ${names(old)}`;
      }
      case "libri.manuale": return (a.xp += 45), "una frase, a metà capitolo, spiega tre anni di errori: esperienza +45";
      case "pane.colazione": {
        const l = known(a, t).slice(0, 4);
        for (const r of l) people.addTrust(a, r.id, 3);
        return `ancora calda. Ringraziano ${names(l)}`;
      }
      case "tv.ricambi": return people.gift(a, 2);
      case "tv.linea": return buff(a, "modem", 10 * MIN), "portante pulita: per dieci minuti la linea vola";
      case "fiori.biglietto": {
        const r = coldest(a)!;
        people.addTrust(a, r.id, 7);
        people.note(r.id, "ha ricevuto dei fiori senza firma, e ha capito lo stesso");
        return `li ha ricevuti ${r.name}. Il biglietto era in bianco, e ha funzionato`;
      }
      case "barbiere.taglio": {
        const d = Math.min(6, a.heat);
        game.addHeat(a, -d, "");
        return `ti guardi allo specchio e ci metti un attimo: calore −${d}`;
      }
      case "barbiere.strada": {
        const r = pick(strangers(a, t));
        people.meet(a, r.id, 6);
        return `ti presentano ${r.name}, ${people.tradeOf(r).label}`;
      }
      case "farmacia.occhi": {
        const l = ownGadgets(a);
        for (const [g, at] of l) a.cooldowns![g] = now() + (at - now()) / 2;
        return `gli occhi bruciano meno: ${l.length === 1 ? "un gadget torna pronto" : `${l.length} gadget tornano pronti`} nella metà del tempo`;
      }
      case "bucato.lava": {
        const l = stuckMoney(a);
        for (const p of l) p.clearAt -= (p.clearAt - now()) / 3;
        return `puliti, piegati e quasi pronti: ${fmtCr(l.reduce((n, p) => n + p.amount, 0))} si sbloccano prima`;
      }
      case "bucato.cesto": {
        if (Math.random() < 0.5) return take(a, pick(LOST));
        const cr = 20 + Math.floor(Math.random() * 8) * 10;
        a.credits += cr;
        return `in fondo a una tasca c'erano ${fmtCr(cr)}`;
      }
      case "frutta.cassette": return (a.credits += 90), `ti fanno male le spalle, ma in tasca ci sono ${fmtCr(90)} in più`;
      case "giochi.pinza": return Math.random() < 0.45 ? take(a, pick(PLUSH)) : pick(["la pinza l'aveva preso, poi ci ha ripensato", "è caduto a un centimetro dallo scivolo", "la pinza si chiude sul vuoto, con grande eleganza"]);
      case "dischi.cuffie": return game.addFame(a, 3), "tutti chiedono chi l'ha messo su: fama +3";
      case "moda.giacca": return people.line(a, 40 * MIN), "esci dalla porta sul vicolo: per 40 minuti i trace contro di te corrono più piano";
      case "video.film":
        if (opt === "azione") return buff(a, "cpu", 10 * MIN), "tre inseguimenti e un'esplosione: per dieci minuti la tua CPU corre una volta e mezza";
        if (opt === "spie") return people.line(a, 20 * MIN), "adesso sai come si semina qualcuno: per 20 minuti i trace corrono più piano";
        { const d = Math.min(4, a.heat); game.addHeat(a, -d, ""); return d ? `hai riso fino alle lacrime: calore −${d}` : "hai riso fino alle lacrime, e nessuno ti cerca"; }
      case "foto.rullino": {
        const n = people.near(a, t, 2);
        if (n) return n === 1 ? "su un'insegna, sfocato, si legge un numero: un sistema nuovo sulla mappa" : `sullo sfondo si leggono due numeri: ${n} sistemi nuovi sulla mappa`;
        a.xp += 20;
        return "posti che conosci già, ma visti da un'altra parte: esperienza +20";
      }
      default: return "";
    }
  }
  function take(a: AgentDoc, g: Gift): string {
    (state.bag[a.id] ??= []).push(g.id);
    return `in borsa hai ${g.label}`;
  }
  function visited(a: AgentDoc, k: ShopKind) {
    const l = (state.kinds[a.id] ??= []);
    if (l.includes(k)) return;
    l.push(k);
    game.bump(a, "sh:kinds");
  }
  function giftWhy(a: AgentDoc, t: Town, g: Gift): string | null {
    if ((state.bag[a.id]?.length ?? 0) >= BAG_MAX) return `in borsa ne stanno ${BAG_MAX}: prima regala qualcosa`;
    const all = g.cost + trip(a, t);
    return a.credits < all ? `ti servono ${fmtCr(all)}` : null;
  }

  // ---------------------------------------------------------------- i regali
  function giveWhy(a: AgentDoc, r: Resident): string | null {
    if (!people.met(a, r.id)) return "prima parlaci";
    const no = people.unreachable(r);
    if (no) return no;
    if ((state.gave[a.id]?.[r.id] ?? 0) > now() - 20 * H) return "un regalo al giorno basta";
    if (dayOf(a).gave >= GIFTS_DAY) return `per oggi basta regali: al massimo ${GIFTS_DAY} al giorno`;
    return null;
  }
  const sure = (a: AgentDoc, r: Resident) => people.trust(a, r.id) >= 15; // sai cosa le piace solo se la conosci un po'
  function bagView(a: AgentDoc, r: Resident) {
    return { why: giveWhy(a, r), bag: (state.bag[a.id] ?? []).map((id, i) => ({ i, id, label: giftById.get(id)?.label ?? id, hit: sure(a, r) && giftById.has(id) ? giftFor(giftById.get(id)!, r.hobbies, people.tradeOf(r).id) : null })) };
  }
  function give(a: AgentDoc, r: Resident, i: number): R {
    const bag = state.bag[a.id] ?? [];
    const g = giftById.get(bag[i] ?? "");
    if (!g) return { ok: false, error: "in borsa non ce l'hai" };
    const no = giveWhy(a, r);
    if (no) return { ok: false, error: no };
    bag.splice(i, 1);
    (state.gave[a.id] ??= {})[r.id] = now();
    dayOf(a).gave += 1;
    const hit = giftFor(g, r.hobbies, people.tradeOf(r).id);
    const before = people.trust(a, r.id);
    people.addTrust(a, r.id, GIFT_TRUST[hit]);
    let extra: string | null = null;
    if (hit === "love") {
      game.bump(a, "gift:hit");
      people.note(r.id, "tiene in bella vista un regalo");
      if (before >= 30 && Math.random() < 0.35) extra = people.secret(a);
    }
    changed(a);
    return { ok: true, note: `${r.name}: fiducia +${people.trust(a, r.id) - before}`, data: { says: pick(THANKS[hit]), hit, extra, ...bagView(a, r) } };
  }

  // ---------------------------------------------------------------- la sala giochi
  /** Da una bravura fra 0 e 1 al punteggio: le soglie delle medaglie fanno da metro. */
  function scoreOf(cab: CabId, q: number): number {
    const [b, s, g] = cabById.get(cab)!.par;
    const pts: [number, number][] = [[0, b * 0.2], [0.35, b], [0.7, s], [0.95, g], [1.1, g * 1.35]];
    const i = Math.max(1, pts.findIndex(([x]) => x >= q));
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    return Math.max(5, Math.round((y0 + ((y1 - y0) * (Math.min(1.1, q) - x0)) / (x1 - x0)) / 5) * 5);
  }
  const fan = (r: Resident) => r.hobbies.includes("giochi");
  const skill = (r: Resident, cab: CabId) => (fan(r) ? 0.42 + 0.56 * roll(`sk:${r.id}:${cab}`) : 0.08 + 0.52 * roll(`sk:${r.id}:${cab}`));
  const regulars = new Map<string, Resident[]>();
  /** Chi frequenta la sala: chi vive in città, più gli appassionati dei dintorni. Almeno cinque hanno sempre un punteggio, anche di lunedì. */
  function frequent(t: Town): Resident[] {
    let l = regulars.get(t.city);
    if (!l) {
      const near = RESIDENTS.filter((r) => fan(r) && r.city !== t.city).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y) || hash(p.id) - hash(q.id));
      const own = RESIDENTS.filter((r) => r.city === t.city);
      regulars.set(t.city, (l = [...own, ...near.slice(0, Math.max(5 - own.filter(fan).length, 8 - own.length))]));
    }
    return l;
  }
  /** Il meglio che un abitante ha fatto da lunedì fino a questo momento, se ha giocato. */
  function weekBest(r: Resident, t: Town, cab: CabId): number {
    const d1 = localDay(t.x, now());
    const d0 = weekOf(d1) * 7 - 3;
    const s = skill(r, cab);
    let best = fan(r) ? scoreOf(cab, s * 0.62) : 0; // la notte della riapertura c'erano già
    for (let d = d0; d <= d1; d += 1) {
      const k = `${r.id}:${cab}:${d}`;
      if (roll(`pl:${k}`) > (fan(r) ? 0.7 : 0.22) || atLocal(t.x, d, 11 + roll(`ph:${k}`) * 12.5) > now()) continue;
      best = Math.max(best, scoreOf(cab, s * (0.66 + 0.4 * roll(`pq:${k}`))));
    }
    return best;
  }
  const row = (a: AgentDoc, r: Resident, score: number): ScoreRow => ({ who: people.met(a, r.id) ? r.name : r.handle, pid: r.id, face: { id: r.id, sex: r.sex } as Face, me: false, score });
  function boardOf(a: AgentDoc, t: Town, cab: CabId): ScoreRow[] {
    rollWeek();
    const mine = state.rows[`${t.city}:${cab}`] ?? [];
    const l: ScoreRow[] = frequent(t).map((r) => row(a, r, weekBest(r, t, cab))).filter((x) => x.score > 0);
    for (const p of mine) if (game.agents.has(p.id)) l.push({ who: game.agents.get(p.id)!.handle, pid: null, face: null, me: p.id === a.id, score: p.score });
    return l.sort((p, q) => q.score - p.score || Number(q.me) - Number(p.me));
  }
  const legendsOf = new Map<CabId, Resident[]>();
  /** Il record di sempre: cinque nomi che nessuno ha mai visto perdere, e chi li ha superati. */
  function world(a: AgentDoc, cab: CabId): ScoreRow[] {
    let l = legendsOf.get(cab);
    if (!l) legendsOf.set(cab, (l = RESIDENTS.filter(fan).sort((p, q) => hash(`leg:${cab}:${p.id}`) - hash(`leg:${cab}:${q.id}`)).slice(0, 5)));
    const g = cabById.get(cab)!.par[2];
    const out = l.map((r, i) => row(a, r, Math.round((g * [1.75, 1.55, 1.38, 1.24, 1.12][i]! + (hash(`lg:${cab}:${i}`) % 40)) / 5) * 5));
    for (const [id, b] of Object.entries(state.best)) if (b[cab] && game.agents.has(id)) out.push({ who: game.agents.get(id)!.handle, pid: null, face: null, me: id === a.id, score: b[cab]! });
    return out.sort((p, q) => q.score - p.score || Number(q.me) - Number(p.me)).slice(0, 5);
  }
  const trim = (l: ScoreRow[]) => {
    const i = l.findIndex((x) => x.me);
    return i < BOARD ? l.slice(0, BOARD) : [...l.slice(0, BOARD - 1), l[i]!];
  };
  function cabRow(a: AgentDoc, t: Town, cab: CabId): CabRow {
    const l = boardOf(a, t, cab);
    const best = state.best[a.id]?.[cab] ?? 0;
    return { id: cab, board: trim(l), mine: l.findIndex((x) => x.me) + 1, best, medal: medalOf(cab, best), world: world(a, cab) };
  }
  function play(a: AgentDoc, t: Town, cab: CabId): R {
    const all = PLAY_COST + trip(a, t);
    if (a.credits < all) return { ok: false, error: `ti servono ${fmtCr(all)}` };
    pay(a, t, PLAY_COST);
    visited(a, "giochi");
    dayOf(a).plays += 1;
    game.bump(a, "arc:play");
    const s: Session = { id: `p${(seq += 1)}-${Math.random().toString(36).slice(2, 8)}`, cab, city: t.city, seed: Math.floor(Math.random() * 2 ** 31), at: now(), tape: "" };
    plays.set(a.id, s);
    changed(a);
    return { ok: true, data: { id: s.id, seed: s.seed, cab } };
  }
  function finish(a: AgentDoc, s: Session, steps: number): R {
    plays.delete(a.id);
    // una partita non può durare meno del tempo che ci è voluto a giocarla
    if ((steps / TPS) * 1000 > now() - s.at + 3000 && strict) return { ok: false, error: "questa partita non torna: il punteggio non vale" };
    const end = replay(s.cab, s.seed, s.tape, steps);
    if (!end) return { ok: false, error: "questa partita non torna: il punteggio non vale" };
    const t = townByName.get(s.city)!;
    const key = `${s.city}:${s.cab}`;
    const name = cabById.get(s.cab)!.name;
    const score = end.score;
    rollWeek();
    const rows = (state.rows[key] ??= []);
    const mine = rows.find((x) => x.id === a.id);
    const was = mine?.score ?? 0;
    const news: string[] = [];
    if (score > was) mine ? (mine.score = score) : rows.push({ id: a.id, score });
    // la medaglia si prende una volta sola
    const best = (state.best[a.id] ??= {});
    const medal = medalOf(s.cab, score);
    const had = medalOf(s.cab, best[s.cab] ?? 0);
    const record = score > (best[s.cab] ?? 0);
    if (record) best[s.cab] = score;
    let xp = dayOf(a).plays <= XP_PLAYS ? 4 + medal * 6 : 0;
    if (medal > had) {
      game.bump(a, "arc:medals", medal - had);
      for (let i = had + 1; i <= medal; i += 1) xp += MEDAL_XP[i]!;
      news.push(["", "medaglia di bronzo", "medaglia d'argento", "medaglia d'oro"][medal]!);
    }
    a.xp += xp;
    if (xp) news.push(`esperienza +${xp}`);
    // chi hai superato
    const board = boardOf(a, t, s.cab);
    const done = (state.beat[a.id] ??= []);
    const beaten = board.filter((x) => x.pid && x.score < score && x.score >= was && !done.includes(`${x.pid}:${s.cab}`));
    for (const x of beaten) done.push(`${x.pid}:${s.cab}`);
    if (beaten.length) game.bump(a, "arc:beat", beaten.length);
    // chi è in sala in questo momento ti ha visto giocare
    const watch = inside(t).get("giochi")?.folk ?? [];
    for (const r of watch.filter((q) => beaten.some((x) => x.pid === q.id)).slice(0, 2)) {
      people.meet(a, r.id, 5);
      news.push(`${r.name} era lì a guardare`);
    }
    const rank = board.findIndex((x) => x.me) + 1;
    const tops = (state.tops[a.id] ??= []);
    if (rank === 1 && score > was && !tops.includes(key)) {
      const full = tops.length < TOP_FULL;
      const prize = full ? TOP_PRIZE : 40;
      tops.push(key);
      a.credits += prize;
      game.addFame(a, full ? 4 : 1);
      game.bump(a, "arc:top");
      news.push(`primo posto: ${fmtCr(prize)}`);
      people.say("posto", null, s.city, `in sala giochi c'è un nome nuovo in cima a ${name}: ${a.handle}`, "Sala giochi");
    }
    const all = world(a, s.cab);
    if (record && all[0]?.me && state.world[s.cab] !== a.id) {
      state.world[s.cab] = a.id;
      game.addFame(a, 12);
      news.push("record di sempre: fama +12");
      game.feed(`${a.handle} ha battuto il record di sempre di ${name}: ${score.toLocaleString("it-IT")} punti.`, "sys");
    }
    state.above[`${a.id}|${key}`] = board.slice(0, Math.max(0, rank - 1)).flatMap((x) => (x.pid ? [x.pid] : []));
    changed(a);
    const out: PlayEnd = { score, medal, best: best[s.cab]!, record, rank, of: board.length, beaten: beaten.length, news, cab: cabRow(a, t, s.cab) };
    return { ok: true, data: out };
  }
  /** Ogni tanto chi avevi superato ti ripassa davanti, e te lo fa sapere. */
  function rivals() {
    rollWeek();
    for (const [k, was] of Object.entries(state.above)) {
      const [id, key] = k.split("|") as [string, string];
      const a = game.agents.get(id);
      if (!a || now() - (state.told[id] ?? 0) < 20 * H) continue;
      const i = key.lastIndexOf(":");
      const t = townByName.get(key.slice(0, i));
      const cab = key.slice(i + 1) as CabId;
      const mine = state.rows[key]?.find((x) => x.id === id)?.score;
      if (!t || mine === undefined || !cabById.has(cab)) continue;
      const r = frequent(t).find((x) => !was.includes(x.id) && weekBest(x, t, cab) > mine);
      if (!r) continue;
      state.above[k] = [...was, r.id];
      state.told[id] = now();
      dirty = true;
      const pts = weekBest(r, t, cab).toLocaleString("it-IT");
      game.mail(a, people.met(a, r.id) ? r.name : r.handle, `${cabById.get(cab)!.name}: ti ho battuto`, `Sala giochi di ${t.city}. ${pts} punti: il tuo nome adesso è sotto il mio.\nIl gettone ce l'ho messo io, la rivincita mettila tu.`);
    }
  }
  game.onPulse.push(rivals);

  // ---------------------------------------------------------------- quello che si vede
  function view(a: AgentDoc, t: Town, k: ShopKind): ShopView {
    const h = people.hourAt(t.x);
    const open = isOpen(k, h);
    const { keeper, folk } = inside(t).get(k)!;
    const shop = SHOPS[k];
    const deals: DealRow[] = shop.deals.map((d) => ({ ...d, why: open ? dealWhy(a, t, k, d.id, d.cost, folk) : "è chiuso" }));
    return {
      city: t.city, kind: k, clock: people.clock(t), hour: h, open,
      keeper: keeper ? people.row(a, keeper) : null, says: shop.says[hash(`${t.city}:${k}:${Math.floor(now() / (2 * H))}`) % shop.says.length]!,
      people: folk.map((r) => people.row(a, r)), deals,
      gifts: shop.gifts.map((g) => ({ id: g.id, label: g.label, cost: g.cost, why: open ? giftWhy(a, t, g) : "è chiuso" })),
      bag: (state.bag[a.id] ?? []).map((id) => ({ id, label: giftById.get(id)?.label ?? id })),
      left: Math.max(0, DEALS_DAY - dayOf(a).done.length), trip: trip(a, t),
      cabs: k === "giochi" ? cabsOf(t.city).map((c) => cabRow(a, t, c)) : null,
    };
  }
  function act(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    if (cmd === "bag" || cmd === "give") {
      const r = RESIDENTS.find((x) => x.id === String(p.pid ?? ""));
      if (!r) return { ok: false, error: "non c'è nessuno con quel nome" };
      return cmd === "bag" ? { ok: true, data: bagView(a, r) } : give(a, r, Math.floor(Number(p.i ?? -1)));
    }
    if (cmd === "tape" || cmd === "score") {
      const s = plays.get(a.id);
      if (!s || s.id !== String(p.id ?? "")) return { ok: false, error: "la partita non c'è più: il punteggio non vale" };
      const part = String(p.tape ?? "");
      if (s.tape.length + part.length > TAPE_MAX) return plays.delete(a.id), { ok: false, error: "questa partita non torna: il punteggio non vale" };
      s.tape += part;
      return cmd === "tape" ? { ok: true } : finish(a, s, Math.floor(Number(p.steps ?? 0)));
    }
    const t = townByName.get(String(p.city ?? ""));
    const k = String(p.kind ?? "") as ShopKind;
    if (!t || !shopsOf(t.city).includes(k)) return { ok: false, error: "qui non c'è nessun negozio così" };
    if (cmd === "view") return { ok: true, data: view(a, t, k) };
    if (!isOpen(k, people.hourAt(t.x))) return { ok: false, error: "è chiuso" };
    if (cmd === "play") {
      const cab = String(p.cab ?? "") as CabId;
      return k === "giochi" && cabsOf(t.city).includes(cab) ? play(a, t, cab) : { ok: false, error: "quel gioco qui non c'è" };
    }
    if (cmd === "deal") {
      const d = SHOPS[k].deals.find((x) => x.id === String(p.id ?? ""));
      if (!d) return { ok: false, error: "qui non si fa" };
      const opt = String(p.opt ?? "");
      if (d.opts && !d.opts.some((o) => o.id === opt)) return { ok: false, error: "scegli quale" };
      const { folk } = inside(t).get(k)!;
      const why = dealWhy(a, t, k, d.id, d.cost, folk);
      if (why) return { ok: false, error: why };
      pay(a, t, d.cost);
      dayOf(a).done.push(`${k}.${d.id}`);
      visited(a, k);
      game.bump(a, "sh:deal");
      const note = run(a, t, k, d.id, opt, folk);
      changed(a);
      return { ok: true, note, data: { shop: view(a, t, k) } };
    }
    if (cmd === "buy") {
      const g = SHOPS[k].gifts.find((x) => x.id === String(p.id ?? ""));
      if (!g) return { ok: false, error: "qui non si vende" };
      const why = giftWhy(a, t, g);
      if (why) return { ok: false, error: why };
      pay(a, t, g.cost);
      visited(a, k);
      const note = take(a, g);
      changed(a);
      return { ok: true, note, data: { shop: view(a, t, k) } };
    }
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (p.reset) for (const m of [state.today, state.bag, state.gave, state.kinds, state.best, state.tops, state.beat]) delete (m as Record<string, unknown>)[a.id];
    if (p.reset) for (const l of Object.values(state.rows)) l.splice(0, l.length, ...l.filter((x) => x.id !== a.id));
    if (Array.isArray(p.bag)) state.bag[a.id] = p.bag.map(String);
    if (typeof p.heat === "number") a.heat = p.heat;
    if (typeof p.strict === "boolean") strict = p.strict;
    if (p.forget) for (const k of Object.keys(state.above)) if (k.startsWith(`${a.id}|`)) state.above[k] = [];
    if (p.pulse) (state.told[a.id] = 0), rivals();
    if (typeof p.who === "string") return { ok: true, data: RESIDENTS.filter((r) => r.hobbies.some((x) => giftById.get(p.who as string)?.likes.includes(x))).map((r) => ({ id: r.id, name: r.name })) };
    changed(a);
    return { ok: true, data: { state, trades: Object.keys(ACTS).length, cabs: CABS.map((c) => c.id) } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "shop" ? act(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const m of [state.today, state.bag, state.gave, state.kinds, state.best, state.tops, state.beat, state.told]) for (const id of Object.keys(m)) if (!game.agents.has(id)) delete (m as Record<string, unknown>)[id];
      for (const l of Object.values(state.gave)) for (const [k, at] of Object.entries(l)) if (at < now() - 2 * DAY) delete l[k];
      game.store.put("shops", "state", state);
    },
    /** Per le prove. */
    state, inside, weekBest, frequent, scoreOf, home,
    /** Mette un regalo in borsa, se c'è posto (lo usa il palazzo). */
    pocket(a: AgentDoc, id: string): string | null {
      const g = giftById.get(id);
      return g && (state.bag[a.id]?.length ?? 0) < BAG_MAX ? ((dirty = true), take(a, g)) : null;
    },
  };
}
