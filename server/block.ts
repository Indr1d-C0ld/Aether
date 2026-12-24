// Il palazzo: dove abitano gli abitanti, e dove abiti tu. Ogni città ne ha uno; nel tuo puoi rispondere a chi ti chiede un
// favore, ascoltare attraverso i muri, arredare casa e votare i lavori del condominio (regole in shared/block.ts, testi in
// block-text.ts). I vicini non aspettano nessuno: votano secondo i loro gusti, e il palazzo cambia ogni lunedì anche da solo.
import type { AgentDoc, Game } from "./game.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import { RESIDENTS, TOWNS, residentById, roll, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { ACTS } from "../shared/crowd.ts";
import { fmtCr } from "../shared/rules.ts";
import { giftFor, GIFTS, hash } from "../shared/shops.ts";
import { DEFAULTS, FAVORS_DAY, FLATS, LOOKS, SWAYS, WALLS_DAY, WORKS, WORK_IDS, easeOf, nearFlats, pieceById, restOf, type BallotRow, type BlockFlat, type BlockMe, type BlockView, type FavorRow, type SlotId, type WorkId } from "../shared/block.ts";
import { FAVORS, LIFT, MAT, WALL, WARN, wallKey, type Eff, type Favor } from "./block-text.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Today = { day: number; favors: string[]; walls: string[]; rest: boolean; work: boolean };
type Vote = { week: number; by: Record<string, WorkId>; sway: Record<string, { w: WorkId; by: string }> };
type State = {
  own: Record<string, string[]>;
  use: Record<string, Partial<Record<SlotId, string>>>;
  look: Record<string, number>;
  today: Record<string, Today>;
  seen: Record<string, string[]>; // i palazzi già visti
  vote: Record<string, Vote>; // città → la votazione di questa settimana, se qualcuno ci ha messo mano
  won: Record<string, { week: number; work: WorkId }>;
  loans: { id: string; pid: string; cr: number; at: number; late?: boolean }[];
};

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const weekOf = (day: number) => Math.floor((day + 3) / 7);
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const PEOPLE_MAX = 7; // tre appartamenti restano per chi gioca
const sgn = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);

export function installBlock(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>) {
  const people = crowd.api;
  const blank = (): State => ({ own: {}, use: {}, look: {}, today: {}, seen: {}, vote: {}, won: {}, loans: [] });
  const state: State = { ...blank(), ...(game.store.get<Partial<State>>("block", "state") ?? {}) };
  let dirty = false;
  let ahead = 0; // nelle prove: di quante settimane si è saltato avanti
  const forced = new Map<string, string>(); // nelle prove: chi chiede che cosa
  const week = () => weekOf(today()) + ahead;
  const dev = () => process.env.AETHER_DEV === "1";
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  function dayOf(a: AgentDoc): Today {
    const t = state.today[a.id];
    return t && t.day === today() ? t : (state.today[a.id] = { day: today(), favors: [], walls: [], rest: false, work: false });
  }

  // ---------------------------------------------------------------- chi abita dove
  const orderOf = (city: string) => Array.from({ length: FLATS }, (_, i) => i).sort((p, q) => hash(`fl:${city}:${p}`) - hash(`fl:${city}:${q}`));
  const tenants = (city: string) => RESIDENTS.filter((r) => people.townOf(r).city === city).sort((p, q) => hash(`tn:${p.id}`) - hash(`tn:${q.id}`)).slice(0, PEOPLE_MAX);
  /** Gli appartamenti liberi vanno a chi gioca in quella città; chi guarda trova sempre il suo. */
  function rooms(city: string, a: AgentDoc | null) {
    const order = orderOf(city);
    const folk = tenants(city);
    // chi gioca abita accanto a qualcuno: prima gli appartamenti con più vicini di muro
    const taken = order.slice(0, folk.length);
    const beside = (s: number) => taken.filter((x) => nearFlats(s, x)).length;
    const free = order.slice(folk.length).sort((p, q) => beside(q) - beside(p));
    const mine = a && shops.home(a).city === city;
    const l = [...game.agents.values()].filter((x) => !x.npc && shops.home(x).city === city).map((x) => x.id).sort();
    if (a && mine && !l.slice(0, free.length).includes(a.id)) l.splice(free.length - 1, 0, a.id);
    return { folk: folk.map((r, i) => ({ r, slot: order[i]! })), players: l.slice(0, free.length).map((id, i) => ({ id, slot: free[i]! })) };
  }

  // ---------------------------------------------------------------- il voto del condominio
  const ballotOf = (city: string, w: number) => [...WORK_IDS].sort((p, q) => hash(`bl:${city}:${w}:${p}`) - hash(`bl:${city}:${w}:${q}`)).slice(0, 3);
  const taste = (r: Resident, w: WorkId, wk: number) => roll(`vt:${r.id}:${w}`) * 0.6 + WORKS[w].likes.filter((x) => r.hobbies.includes(x)).length * 0.5 + roll(`vw:${r.id}:${w}:${wk}`) * 0.25;
  const wish = (r: Resident, city: string, wk: number) => ballotOf(city, wk).sort((p, q) => taste(r, q, wk) - taste(r, p, wk))[0]!;
  const voteOf = (city: string, wk: number) => (state.vote[city]?.week === wk ? state.vote[city]! : null);
  function tally(city: string, wk: number) {
    const v = voteOf(city, wk);
    const n = new Map<WorkId, number>(ballotOf(city, wk).map((w) => [w, 0]));
    const add = (w: WorkId, k: number) => n.has(w) && n.set(w, n.get(w)! + k);
    for (const r of tenants(city)) add(v?.sway[r.id]?.w ?? wish(r, city, wk), 1);
    for (const w of Object.values(v?.by ?? {})) add(w, 1.01); // a pari voti decide chi gioca
    return [...n].sort((p, q) => q[1] - p[1] || hash(`tb:${city}:${wk}:${p[0]}`) - hash(`tb:${city}:${wk}:${q[0]}`));
  }
  const workOf = (city: string, wk: number): WorkId => (state.won[city]?.week === wk ? state.won[city]!.work : tally(city, wk - 1)[0]![0]);
  /** Lunedì: si contano i voti, si fanno i lavori, e chi ha votato lo viene a sapere. */
  function count() {
    for (const [city, v] of Object.entries(state.vote)) {
      if (v.week >= week()) continue;
      const res = tally(city, v.week);
      const [work, n] = res[0]!;
      state.won[city] = { week: v.week + 1, work };
      for (const [id, w] of Object.entries(v.by)) {
        const a = game.agents.get(id);
        if (!a) continue;
        if (w === work) game.bump(a, "bld:vote");
        game.mail(a, "Avviso di condominio", `Lavori: ${WORKS[work].name}`, `Si è votato, e ha vinto con ${Math.round(n)} voti su ${Math.round(res.reduce((s, x) => s + x[1], 0))}.\nDa oggi ${WORKS[work].what}.`);
      }
      delete state.vote[city];
      people.say("posto", null, city, `il condominio ha votato: ${WORKS[work].name}`, "Il palazzo");
      dirty = true;
    }
  }
  /** I prestiti: quasi tutti tornano, qualcuno in ritardo. */
  function loans() {
    for (const l of [...state.loans]) {
      if (l.at > now()) continue;
      const a = game.agents.get(l.id);
      const r = residentById.get(l.pid);
      if (a && r && !l.late && roll(`ln:${l.pid}:${l.at}`) < 0.25) {
        (l.late = true), (l.at = now() + 2 * DAY);
        game.mail(a, r.name, "Quei soldi", "Mi serve ancora un paio di giorni. Il foglietto con la cifra è attaccato al frigorifero, giuro.");
      } else {
        state.loans.splice(state.loans.indexOf(l), 1);
        if (a && r) (a.credits += l.cr), game.mail(a, r.name, "Quei soldi", `Eccoli: ${fmtCr(l.cr)}. C'è dentro anche il disturbo.`), people.addTrust(a, r.id, 2), game.touch("agent", a.id), game.dirty.add(a.id);
      }
      dirty = true;
    }
  }
  game.onPulse.push(count, loans);

  // ---------------------------------------------------------------- che cosa chiede chi abita vicino
  const act = (r: Resident) => people.slotNow(r).act;
  const atHome = (r: Resident) => !people.jailed(r) && ACTS[act(r)]?.at === "casa";
  function asks(a: AgentDoc, r: Resident, folk: Resident[]): Favor | null {
    const d = dayOf(a);
    if (d.favors.includes(r.id) || people.jailed(r)) return null;
    const f = forced.get(r.id);
    if (f) return [...FAVORS, WARN, MAT].find((x) => x.id === f) ?? null;
    const t = people.trust(a, r.id);
    if (t <= -10) return null; // chi ti evita non ti chiede niente
    const best = [...folk].sort((p, q) => people.trust(a, q.id) - people.trust(a, p.id) || (p.id < q.id ? -1 : 1))[0];
    if (a.heat >= 35 && t >= 15 && best?.id === r.id) return WARN;
    const k = `${a.id}:${r.id}:${d.day}`;
    if (t >= 40 && roll(`mt:${k}`) < 0.3) return MAT;
    if (roll(`fv:${k}`) >= 0.55) return null;
    const plan = t >= 10 && Boolean(people.plan(r));
    const l = FAVORS.filter((x) => x.fit(r, plan));
    let z = roll(`fw:${k}`) * l.reduce((n, x) => n + x.w, 0);
    return l.find((x) => (z -= x.w) < 0) ?? l[0]!;
  }
  function favorRow(a: AgentDoc, r: Resident, folk: Resident[]): FavorRow | null {
    const f = asks(a, r, folk);
    if (!f) return null;
    const s = act(r);
    const why = dayOf(a).favors.length >= FAVORS_DAY ? `per oggi basta favori: al massimo ${FAVORS_DAY} al giorno` : f.at === "casa" && !atHome(r) ? "adesso non è in casa" : f.at === "casa" && s === "dorme" ? "dorme: non è il momento" : null;
    return { id: f.id, text: f.text, why, opts: f.opts.map((o) => ({ id: o.id, label: o.label, cost: o.cost ?? 0, why: a.credits < (o.cost ?? 0) ? `ti servono ${fmtCr(o.cost!)}` : null })) };
  }
  /** Applica le conseguenze e le racconta, una riga per cosa. */
  function apply(a: AgentDoc, r: Resident, e: Eff, city: string): string[] {
    const out: string[] = [];
    if (e.trust) {
      const t0 = people.trust(a, r.id);
      if (people.met(a, r.id)) people.addTrust(a, r.id, e.trust);
      else {
        // anche la prima impressione può essere cattiva
        people.meet(a, r.id, Math.max(1, e.trust));
        if (e.trust < 0) people.addTrust(a, r.id, e.trust);
      }
      const d = people.trust(a, r.id) - t0;
      if (d) out.push(`fiducia ${sgn(d)}`);
      // chi si fida già del tutto non può fidarsi di più: il favore si ricambia insegnandoti qualcosa
      if (e.trust > 0 && t0 >= 100) out.push("si fida già del tutto di te"), (e = { ...e, xp: (e.xp ?? 0) + e.trust });
    }
    if (e.others) {
      const l = tenants(city).filter((x) => x.id !== r.id && people.met(a, x.id) && atHome(x));
      for (const x of l) people.addTrust(a, x.id, e.others);
      if (l.length) out.push(`con chi è in casa: fiducia ${sgn(e.others)}`);
    }
    if (e.cr) {
      const d = Math.max(e.cr, -a.credits);
      a.credits += d;
      if (d) out.push(d > 0 ? `+${fmtCr(d)}` : `−${fmtCr(-d)}`);
    }
    if (e.heat) {
      const h = a.heat;
      game.addHeat(a, e.heat, "");
      const d = Math.round(a.heat - h);
      if (d) out.push(`calore ${sgn(d)}`);
    }
    if (e.xp) (a.xp += e.xp), out.push(`esperienza +${e.xp}`);
    if (e.fame) game.addFame(a, e.fame), out.push(`fama +${e.fame}`);
    if (e.line) people.line(a, e.line * 60_000), out.push(`i tuoi trace corrono più piano per ${e.line} minuti`);
    if (e.part) out.push(people.gift(a, 0));
    if (e.meet) {
      const l = RESIDENTS.filter((x) => people.townOf(x).city === city && !people.met(a, x.id) && !people.jailed(x));
      const x = l.length ? pick(l) : null;
      if (x) people.meet(a, x.id, 4), out.push(`hai conosciuto ${x.name}`);
    }
    if (e.gift) {
      const g = shops.pocket(a, pick(e.gift));
      out.push(g ?? "la borsa dei regali è piena: è rimasto lì");
    }
    if (e.secret) out.push(people.secret(a));
    if (e.loan) state.loans.push({ id: a.id, pid: r.id, cr: e.loan, at: now() + (2 + Math.floor(Math.random() * 3)) * DAY });
    return out;
  }
  function help(a: AgentDoc, t: Town, r: Resident, folk: Resident[], id: string): R {
    const row = favorRow(a, r, folk);
    const f = asks(a, r, folk);
    if (!row || !f) return { ok: false, error: "non ti ha chiesto niente" };
    if (row.why) return { ok: false, error: row.why };
    const o = f.opts.find((x) => x.id === id);
    const w = row.opts.find((x) => x.id === id);
    if (!o || !w) return { ok: false, error: "scegli che cosa fare" };
    if (w.why) return { ok: false, error: w.why };
    a.credits -= o.cost ?? 0;
    dayOf(a).favors.push(r.id);
    forced.delete(r.id);
    let eff = o.eff;
    let says = o.says;
    if (o.how) {
      const k = r.temper.best.includes(o.how) ? "good" : r.temper.bad === o.how ? "bad" : "so";
      (eff = { trust: { good: 8, so: 3, bad: -4 }[k] }), (says = LIFT[k]);
    } else if (o.risk && Math.random() < o.risk) (eff = o.bad!), (says = o.badly!);
    const gains = apply(a, r, eff, t.city);
    game.bump(a, "bld:favor");
    changed(a);
    return { ok: true, data: { says, gains } };
  }

  // ---------------------------------------------------------------- attraverso il muro
  function listen(a: AgentDoc, r: Resident): R {
    const d = dayOf(a);
    if (d.walls.includes(r.id)) return { ok: false, error: "oggi hai già ascoltato: domani si sentirà altro" };
    if (d.walls.length >= WALLS_DAY) return { ok: false, error: `per oggi basta: al massimo ${WALLS_DAY} volte al giorno` };
    d.walls.push(r.id);
    const s = people.slotNow(r).act;
    const k = wallKey(s, atHome(r));
    const gains: string[] = [];
    if (!["dorme", "via"].includes(k)) {
      const g = GIFTS.filter((x) => x.cost > 0 && giftFor(x, r.hobbies, people.tradeOf(r).id) === "love");
      if (["voce", "linea", "ombra"].includes(k) && Math.random() < 0.45) gains.push(people.secret(a));
      else if (g.length) gains.push(`adesso sai che cosa regalare: ${g[hash(`${a.id}:${r.id}`) % g.length]!.label}`);
      a.xp += 3;
      gains.push("esperienza +3");
    }
    game.bump(a, "bld:wall");
    changed(a);
    return { ok: true, data: { says: pick(WALL[k]!), gains } };
  }

  // ---------------------------------------------------------------- casa tua
  const useOf = (id: string) => ({ ...DEFAULTS, ...(state.use[id] ?? {}) }) as Record<SlotId, string>;
  const lookOf = (id: string) => state.look[id] ?? hash(`lk:${id}`) % LOOKS;
  function rest(a: AgentDoc, city: string): R {
    if (dayOf(a).rest) return { ok: false, error: "hai già dormito: riprova domani" };
    dayOf(a).rest = true;
    const g = restOf(easeOf(useOf(a.id)), workOf(city, week()) === "caldaia");
    const h = a.heat;
    game.addHeat(a, -g.heat, "");
    a.xp += g.xp;
    const d = Math.round(h - a.heat);
    game.bump(a, "bld:rest");
    changed(a);
    return { ok: true, data: { says: pick(["Otto ore. Forse nove. Nessuno ha bussato.", "Hai dormito senza sognare log.", "Il palazzo ha fatto i suoi rumori, e tu non ne hai sentito uno."]), gains: [...(d ? [`calore −${d}`] : []), `esperienza +${g.xp}`] } };
  }
  function works(a: AgentDoc, city: string): R {
    const w = workOf(city, week());
    if (!WORKS[w].use) return { ok: false, error: "questa funziona da sola" };
    if (dayOf(a).work) return { ok: false, error: "già fatto: torna domani" };
    const folk = tenants(city);
    const party = folk.filter((r) => atHome(r) && act(r) !== "dorme");
    if (w === "festa" && !party.length) return { ok: false, error: "adesso in casa non c'è nessuno in piedi" };
    if (w === "orto" && (shops.state.bag[a.id]?.length ?? 0) >= 4) return { ok: false, error: "la borsa dei regali è piena" };
    dayOf(a).work = true;
    const e: Partial<Record<WorkId, Eff>> = { antenna: { line: 60 }, orto: { gift: ["pomodori"] }, officina: { part: true }, libri: { xp: 25 }, portone: { heat: -4 }, murale: { fame: 1, xp: 5 } };
    const says: Record<WorkId, string> = {
      antenna: "Un cavo giù per la tromba delle scale, e la tua linea esce da un'altra parte.", orto: "Pomodori storti, buonissimi, con vista sulle antenne.", officina: "Odore di stagno, una morsa, e un pezzo che prima non c'era.",
      libri: "Manuali con le note a margine di chi abitava qui prima di te.", portone: "Quattro mandate. Il rumore, da solo, mette tranquillità.", murale: "Un segno piccolo, in basso a destra. Chi deve capire capisce.",
      festa: "Sedie spaiate, una cassa che gracchia, le luci della città sotto.", caldaia: "",
    };
    let gains: string[] = [];
    if (w === "festa") {
      for (const r of party) people.met(a, r.id) ? people.addTrust(a, r.id, 2) : people.meet(a, r.id, 3);
      gains = [`in terrazza eravate in ${party.length + 1}: ora vi conoscete meglio`];
    } else gains = apply(a, folk[0]!, e[w]!, city);
    changed(a);
    return { ok: true, data: { says: says[w], gains } };
  }

  // ---------------------------------------------------------------- quello che si vede
  function view(a: AgentDoc, t: Town): BlockView {
    const mine = shops.home(a).city === t.city;
    const { folk, players } = rooms(t.city, a);
    const my = players.find((p) => mine && p.id === a.id)?.slot ?? -1;
    const wk = week();
    const v = voteOf(t.city, wk);
    const all = folk.map((x) => x.r);
    const empty = (slot: number): BlockFlat => ({ slot, kind: "vuoto", who: null, handle: null, act: "", home: false, hob: [], trade: "", old: false, look: 0, use: null, wall: false, heard: false, favor: null, vote: null });
    const flats = Array.from({ length: FLATS }, (_, slot): BlockFlat => {
      const f = folk.find((x) => x.slot === slot);
      if (f) {
        const { r } = f;
        const wall = my >= 0 && nearFlats(my, slot);
        return {
          ...empty(slot), kind: "gente", who: people.row(a, r), act: act(r), home: atHome(r), hob: r.net > 0.25 && !r.hobbies.some((h) => ACTS[h]?.on) ? [...r.hobbies, "irc"] : r.hobbies, trade: people.tradeOf(r).id, old: r.age >= 62, look: hash(r.id) % 997,
          wall, heard: wall && dayOf(a).walls.includes(r.id), favor: mine ? favorRow(a, r, all) : null, vote: mine ? (v?.sway[r.id]?.w ?? wish(r, t.city, wk)) : null,
        };
      }
      const p = players.find((x) => x.slot === slot);
      const g = p && game.agents.get(p.id);
      if (!g) return empty(slot);
      const on = g.id === a.id || game.online.has(g.id);
      return { ...empty(slot), kind: g.id === a.id ? "tu" : "altri", handle: g.handle, act: on ? "irc" : "dorme", home: true, look: lookOf(g.id), use: useOf(g.id) };
    });
    const ballot: BallotRow[] = mine ? tally(t.city, wk).map(([id, n]) => ({ id, votes: Math.round(n), mine: v?.by[a.id] === id })) : [];
    const d = dayOf(a);
    const work = workOf(t.city, wk);
    const me: BlockMe | null = my < 0 ? null : {
      slot: my, own: state.own[a.id] ?? [], use: useOf(a.id), ease: easeOf(useOf(a.id)), look: lookOf(a.id), rest: d.rest ? "hai già dormito: riprova domani" : null, work: d.work ? "già fatto: torna domani" : null,
      favors: Math.max(0, FAVORS_DAY - d.favors.length), walls: Math.max(0, WALLS_DAY - d.walls.length), sways: SWAYS - Object.values(v?.sway ?? {}).filter((x) => x.by === a.id).length,
    };
    return { city: t.city, clock: people.clock(t), hour: people.hourAt(t.x), day: today(), weather: people.skyNow(t), mine, work, flats, ballot, until: ((weekOf(today()) + 1) * 7 - 3) * DAY, me };
  }
  /** La fiducia che serve perché qualcuno cambi voto: dipende da quanto ci tiene. */
  const needOf = (r: Resident, city: string, w: WorkId, wk: number) => Math.max(10, Math.min(60, 10 + Math.round((taste(r, wish(r, city, wk), wk) - taste(r, w, wk)) * 40)));
  function sway(a: AgentDoc, city: string, r: Resident, w: WorkId): R {
    const wk = week();
    const v = voteOf(city, wk);
    if (!ballotOf(city, wk).includes(w)) return { ok: false, error: "questo lavoro non è in votazione" };
    if ((v?.sway[r.id]?.w ?? wish(r, city, wk)) === w) return { ok: false, error: "vota già così" };
    if (v?.sway[r.id]) return { ok: false, error: "ha già cambiato idea una volta: basta così" };
    if (Object.values(v?.sway ?? {}).filter((x) => x.by === a.id).length >= SWAYS) return { ok: false, error: `per questa settimana basta: puoi far cambiare idea a ${SWAYS} persone` };
    if (!atHome(r)) return { ok: false, error: "adesso non è in casa" };
    if (act(r) === "dorme") return { ok: false, error: "dorme: non è il momento" };
    const need = needOf(r, city, w, wk);
    if (people.trust(a, r.id) < need) return { ok: false, error: `ci tiene: ti serve fiducia ${need}, ne hai ${Math.max(0, people.trust(a, r.id))}` };
    (state.vote[city] = v ?? { week: wk, by: {}, sway: {} }).sway[r.id] = { w, by: a.id };
    people.addTrust(a, r.id, -2);
    changed(a);
    return { ok: true, data: { says: pick(["E va bene. Ma la prossima volta voti come dico io.", "Se ci tieni così tanto, voto con te.", "Hai vinto per stanchezza. La mia."]), gains: ["fiducia −2"] } };
  }

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    const home = shops.home(a);
    if (cmd === "view") {
      const t = p.city === undefined || p.city === null ? home : townByName.get(String(p.city));
      if (!t) return { ok: false, error: "quella città non esiste" };
      const seen = (state.seen[a.id] ??= []);
      if (!seen.includes(t.city)) seen.push(t.city), game.bump(a, "bld:seen"), (dirty = true);
      return { ok: true, data: view(a, t) };
    }
    const done = (r: R): R => (r.ok ? { ...r, data: { ...(r.data as object), block: view(a, home) } } : r);
    if (cmd === "rest") return done(rest(a, home.city));
    if (cmd === "work") return done(works(a, home.city));
    if (cmd === "look") {
      const n = Math.floor(Number(p.n));
      if (!(n >= 0 && n < LOOKS)) return { ok: false, error: "lo specchio non arriva fin lì" };
      state.look[a.id] = n;
      changed(a);
      return done({ ok: true, data: { says: "", gains: [] } });
    }
    if (cmd === "buy" || cmd === "use") {
      const g = pieceById.get(String(p.id ?? ""));
      if (!g) return { ok: false, error: "questo mobile non esiste" };
      const own = (state.own[a.id] ??= []);
      const have = g.cost === 0 || own.includes(g.id);
      if (cmd === "use" && !have) return { ok: false, error: "questo non ce l'hai" };
      if (cmd === "buy") {
        if (have) return { ok: false, error: "questo ce l'hai già" };
        if (a.credits < g.cost) return { ok: false, error: `ti servono ${fmtCr(g.cost)}` };
        a.credits -= g.cost;
        own.push(g.id);
        game.bump(a, "bld:own");
      }
      (state.use[a.id] ??= {})[g.slot] = g.id;
      changed(a);
      return done({ ok: true, data: { says: "", gains: [] } });
    }
    if (cmd === "vote") {
      const w = String(p.work ?? "") as WorkId;
      const wk = week();
      if (!ballotOf(home.city, wk).includes(w)) return { ok: false, error: "questo lavoro non è in votazione" };
      (state.vote[home.city] = voteOf(home.city, wk) ?? { week: wk, by: {}, sway: {} }).by[a.id] = w;
      changed(a);
      return done({ ok: true, data: { says: "", gains: [] } });
    }
    const { folk, players } = rooms(home.city, a);
    const f = folk.find((x) => x.r.id === String(p.pid ?? ""));
    if (!f) return { ok: false, error: "nel tuo palazzo non abita" };
    const all = folk.map((x) => x.r);
    if (cmd === "help") return done(help(a, home, f.r, all, String(p.opt ?? "")));
    if (cmd === "wall") return nearFlats(f.slot, players.find((x) => x.id === a.id)?.slot ?? -9) ? done(listen(a, f.r)) : { ok: false, error: "da casa tua non si sente: non confina" };
    if (cmd === "sway") return done(sway(a, home.city, f.r, String(p.work ?? "") as WorkId));
    return { ok: false, error: "comando sconosciuto" };
  }
  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (p.reset) for (const m of [state.own, state.use, state.today, state.look, state.seen]) delete (m as Record<string, unknown>)[a.id];
    if (p.again) delete state.today[a.id];
    if (typeof p.heat === "number" && Number.isFinite(p.heat)) a.heat = Math.max(0, Math.min(100, p.heat));
    if (typeof p.ask === "string" && typeof p.pid === "string") forced.set(p.pid, p.ask);
    if (typeof p.won === "string" && WORK_IDS.includes(p.won as WorkId)) state.won[shops.home(a).city] = { week: week(), work: p.won as WorkId };
    if (p.monday) (ahead += 1), count();
    if (p.due) state.loans.forEach((l) => l.id === a.id && (l.at = 0)), loans();
    changed(a);
    const city = shops.home(a).city;
    return { ok: true, data: { home: city, loans: state.loans.filter((l) => l.id === a.id), need: typeof p.need === "string" ? tenants(city).map((r) => ({ id: r.id, need: needOf(r, city, p.need as WorkId, week()) })) : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "block" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      dirty = false;
      for (const m of [state.own, state.use, state.look, state.today, state.seen]) for (const id of Object.keys(m)) if (!game.agents.has(id)) delete (m as Record<string, unknown>)[id];
      state.loans = state.loans.filter((l) => game.agents.has(l.id));
      game.store.put("block", "state", state);
    },
    /** Per le prove. */
    state, tenants, workOf, tally, week, rooms, towns: TOWNS,
    /** Le conseguenze di una scelta, raccontate una riga per cosa (le usano anche i viaggi). */
    apply, lookOf, useOf,
  };
}
