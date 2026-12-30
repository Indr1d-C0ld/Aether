// Istantanee: il telefono. Davanzale, la macchina fotografica, le richieste, la mostra della settimana, le indagini e i messaggi.
// Le foto della gente nascono in server/photo-gen.ts, le parole stanno in server/photo-text.ts, i conti in shared/photo.ts.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import type { installBlock } from "./block.ts";
import type { installCrowd } from "./crowd.ts";
import type { installShops } from "./shops.ts";
import type { installTravel } from "./travel.ts";
import type { installRadio } from "./radio.ts";
import type { installSite } from "./site.ts";
import { RESIDENTS, TOWNS, hash, localDay, residentById, roll as r01, townByName, type Resident } from "./crowd-gen.ts";
import { ASKS, ASK_OK, BACK_KO, BACK_OK, BACK_SO, CASE_KO, CASE_OK, CLAIMS, CLAIM_WHO, COMPLAINT, COMPLAINT_OPTS, CROWD_ASK, FAKE_ASK, FOUND_OUT, HASH, LATE, MSGS, MY_SAYS, ODD_ASK, PET_ASK, PRAISE, REFUSE_KO, REFUSE_OK, SAYS, SHADY_KO, SHADY_MISS, TAKEN, WARNED, WHERE, WHERE_KO, WHERE_NEAR, WHERE_OK, type Msg } from "./photo-text.ts";
import { likesAt, makePosts, mixed, of, petOf, seenAs, signsOf, streetPic, tablePic, type Post } from "./photo-gen.ts";
import type { Eff } from "./block-text.ts";
import { fmtCr } from "../shared/rules.ts";
import { WEATHER, type How, type Weather } from "../shared/crowd.ts";
import { SHOPS, isOpen, shopsOf, type ShopKind } from "../shared/shops.ts";
import { span } from "../shared/travel.ts";
import {
  CASES, CASE_IDS, COLLARS, FILMS, FILM_IDS, HELP_COST, ITEMS, LEAKS, LEAK_IDS, LIES, LIKES_DAY, LOOKS_MAX, PH, POSTS_DAY, PW, ROLL, SAYS_DAY, SPECIES, TAG_IDS, TELE_COST, THEMES, WARM, blankPhoto, fanRank, judge, meets, partOf,
  type Author, type CamPlace, type CaseKind, type CaseView, type Feed, type FeedView, type FilmId, type ItemId, type LeakId, type Lie, type MsgRow, type Pet, type PhotoBook, type PhotoPulse, type PhotoView, type Pic, type PostRow, type Profile, type Reply, type ReqRow, type ShotRow, type ShowRow, type Tag, type Want,
} from "../shared/photo.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Said = { by: string; text: string; at: number; back?: string };
type Mine = { id: string; by: string; at: number; pic: Pic; tags: Tag[]; stars: number; text: string; hash: string[]; pop: number; gain: number; got: number; won: number; shot: string; says: Post["says"]; closed?: boolean };
type Case = Omit<CaseView, "from" | "cut"> & { pid: string | null; truth: string; shady?: boolean; cut: string[] };
type Look = { left: number; seen: number[]; hit: { item: number; leak: LeakId; how: "avvisa" | "usa" | "lascia" | null; says: string | null } | null; miss: boolean; at: number };
type Letter = Omit<MsgRow, "from" | "opts"> & { pid: string | null; kind: string; ref: string | null };
type Req = { id: string; pid: string; text: string; want: Want; pay: number; done: boolean };
type Me = {
  fans: number; films: FilmId[]; film: FilmId; tele: boolean; roll: ShotRow[]; follows: string[]; likes: Record<string, number>; warm: Record<string, number>; looks: Record<string, Look>; scene: { id: string; at: number; pic: Pic } | null; caps: string[];
  day: { d: number; likes: number; says: number; posts: number; trust: string[]; cases: Case[]; reqs: Req[] }; msgs: Letter[]; msgAt: number; told: string[]; show: { week: number; shot: string; stars: number } | null; last: PhotoView["show"]["last"]; seen: number; seq: number; book: PhotoBook;
};
type State = { me: Record<string, Me>; posts: Mine[]; says: Record<string, Said[]>; fix: Record<string, { item: number; how: "avvisa" | "usa" | "tardi"; at: number }>; seq: number };

const now = () => Date.now();
const H = 3600_000;
const DAY = 24 * H;
const today = () => Math.floor(now() / DAY);
const week = () => Math.floor((now() / DAY + 3) / 7);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const LIFE = 40 * H; // quanto resta una foto in cima al mondo
const PAGE = 10;
const PRIZES: [number, number, number] = [1800, 900, 450];
const PAYS: Record<CaseKind, number> = { dove: 280, vero: 220, chi: 180, intruso: 220, bestia: 160, ritocco: 190 };
const hhmm = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

export function installPhoto(game: Game, crowd: ReturnType<typeof installCrowd>, shops: ReturnType<typeof installShops>, block: ReturnType<typeof installBlock>, travel: ReturnType<typeof installTravel>, radio: ReturnType<typeof installRadio>, site: ReturnType<typeof installSite>) {
  const people = crowd.api;
  const state: State = { me: {}, posts: [], says: {}, fix: {}, seq: 0, ...(game.store.get<Partial<State>>("photo", "state") ?? {}) };
  let dirty = false;
  const dev = () => process.env.AETHER_DEV === "1";
  const luck = new Map<string, number>();
  const chance = (a: AgentDoc) => { const z = luck.get(a.id); luck.delete(a.id); return z ?? Math.random(); };
  const gen = makePosts({ agenda: people.agenda, townOf: people.townOf, jobOf: people.jobOf, node: (id) => game.nodes.get(id), jailed: people.jailed, ties: (id) => people.tiesNow(id) });
  const blankDay = (): Me["day"] => ({ d: 0, likes: 0, says: 0, posts: 0, trust: [], cases: [], reqs: [] });
  const blank = (): Me => ({ fans: 3, films: ["colore"], film: "colore", tele: false, roll: [], follows: [], likes: {}, warm: {}, looks: {}, scene: null, caps: [], day: blankDay(), msgs: [], msgAt: 0, told: [], show: null, last: null, seen: now(), seq: 0, book: blankPhoto() });
  const meOf = (a: AgentDoc): Me => (state.me[a.id] ??= blank());
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.touch("agent", a.id);
    game.dirty.add(a.id);
  };
  const stat = (a: AgentDoc, k: string, n = 1) => { if (n) game.bump(a, `ph:${k}`, n); };
  const line = (m: Me, text: string, tone: "ok" | "no" | "info" = "info") => { m.book.log = [{ at: now(), text, tone }, ...m.book.log].slice(0, 16); };
  /** Le conseguenze passano tutte di qui; quello che si guadagna finisce nel registro. */
  function apply(a: AgentDoc, m: Me, r: Resident | null, e: Eff & { ethics?: number; war?: number }): string[] {
    const { ethics, war, ...rest } = e;
    const c0 = a.credits;
    const out = block.apply(a, r ?? RESIDENTS[0]!, r ? rest : { ...rest, trust: undefined, loan: undefined }, r ? people.townOf(r).city : (travel.cityNow(a) ?? shops.home(a).city));
    if (a.credits > c0) (m.book.earned += a.credits - c0), game.bump(a, "earned", a.credits - c0);
    if (ethics) (a.ethics = clamp(a.ethics + ethics, -100, 100)), out.push(`etica ${ethics > 0 ? "+" : "−"}${Math.abs(ethics)}`);
    if (war) game.meta.war[a.faction] += war;
    return out;
  }
  const first = (l: string[], x: string) => (l.includes(x) ? false : (l.push(x), true));

  // ---------------------------------------------------------------- chi firma
  const author = (a: AgentDoc, r: Resident): Author => ({ id: r.id, handle: r.handle, name: people.met(a, r.id) ? r.name : null, trade: people.tradeOf(r).label, city: people.townOf(r).city, face: { id: r.id, sex: r.sex }, trust: people.trust(a, r.id) });
  const agentAuthor = (a: AgentDoc, id: string, city: string): Author => ({ id, handle: game.agents.get(id)?.handle ?? "?", name: null, trade: "", city, face: null, trust: 0, agent: true, ...(id === a.id ? { mine: true } : {}) });

  // ---------------------------------------------------------------- le foto di tutti, adesso
  let wall: { at: number; list: Post[] } = { at: 0, list: [] };
  function posts(): Post[] {
    if (now() - wall.at < 45_000) return wall.list;
    const list: Post[] = [];
    for (const r of RESIDENTS) {
      const d = localDay(people.townOf(r).x, now());
      for (const day of [d - 1, d]) for (const p of gen.postsOf(r, day)) if (p.at <= now() && p.at > now() - LIFE) list.push(p);
    }
    list.sort((x, y) => y.at - x.at);
    return (wall = { at: now(), list }).list;
  }
  // le foto di ieri e di oggi sono il conto più lungo di tutti: si preparano persona per persona
  for (const r of RESIDENTS) game.warm.push(() => { const d = localDay(people.townOf(r).x, now()); gen.postsOf(r, d - 1), gen.postsOf(r, d); });
  const byId = (id: string): Post | null => {
    const [pid, day, i] = id.split(".");
    const r = residentById.get(pid ?? "");
    if (!r || !/^\d+$/.test(day ?? "") || Math.abs(Number(day) - today()) > 32) return null;
    const p = gen.postsOf(r, Number(day))[Number(i)];
    return p && p.at <= now() ? p : null;
  };
  const player = (id: string) => state.posts.find((x) => x.id === id) ?? null;
  const count = (id: string) => Object.values(state.me).reduce((n, m) => n + (m.likes[id] ? 1 : 0), 0);
  const howsFor = (a: AgentDoc, r: Resident, id: string): How[] => {
    const good = r.temper.best[0]!;
    const rest = mixed((["ascolta", "scherza", "sodo", "complimento", "racconta"] as How[]).filter((h) => h !== good && (h === r.temper.bad || !r.temper.best.includes(h))), `hw:${id}:${a.id}`);
    return mixed([good, ...rest.slice(0, 2)], `hx:${id}:${a.id}`);
  };
  const hasLens = (p: Pic) => p.k === "tavolo" && (p.items?.length ?? 0) > 0 && p.main !== "bestia";
  function row(a: AgentDoc, m: Me, p: Post): PostRow {
    const r = residentById.get(p.pid)!;
    const own = state.says[p.id] ?? [];
    const look = m.looks[p.id];
    const fix = state.fix[p.id];
    const says = [...p.says.filter((x) => x.at <= now()).map((x) => ({ who: author(a, residentById.get(x.pid)!), text: x.text, at: x.at })), ...own.flatMap((x) => [{ who: agentAuthor(a, x.by, ""), text: x.text, at: x.at }, ...(x.back ? [{ who: author(a, r), text: x.back, at: x.at + 1000 }] : [])])];
    return {
      id: p.id, at: p.at, who: author(a, r), city: p.city, text: p.text, tags: p.tags, pic: p.pic, likes: likesAt(p.pop, now() - p.at) + count(p.id), liked: Boolean(m.likes[p.id]), follow: m.follows.includes(p.pid), says: says.sort((x, y) => x.at - y.at),
      hows: howsFor(a, r, p.id), said: own.some((x) => x.by === a.id), warm: people.met(a, r.id) ? WARM : Math.min(WARM - 1, m.warm[r.id] ?? 0),
      spot: hasLens(p.pic) ? { left: look?.left ?? LOOKS_MAX, seen: look?.seen ?? [], hit: look?.hit ?? null, miss: look?.miss ?? false } : null, covered: fix && fix.how !== "usa" ? fix.item : null,
    };
  }
  function mineRow(a: AgentDoc, m: Me, p: Mine): PostRow {
    const own = state.says[p.id] ?? [];
    const says = [...p.says.filter((x) => x.at <= now()).map((x) => ({ who: author(a, residentById.get(x.pid)!), text: x.text, at: x.at })), ...own.map((x) => ({ who: agentAuthor(a, x.by, ""), text: x.text, at: x.at }))];
    return { id: p.id, at: p.at, who: agentAuthor(a, p.by, p.pic.city), city: p.pic.city, text: p.text, tags: p.hash, pic: p.pic, likes: likesAt(p.pop, now() - p.at) + count(p.id), liked: Boolean(m.likes[p.id]), follow: m.follows.includes(p.by), says: says.sort((x, y) => x.at - y.at), hows: p.by === a.id ? [] : ["complimento", "scherza", "sodo"], said: own.some((x) => x.by === a.id), warm: WARM, spot: null, covered: null };
  }
  function feed(a: AgentDoc, m: Me, how: Feed, from: number): FeedView {
    const city = travel.cityNow(a) ?? travel.where(a).city;
    const all = posts().filter((p) => (how === "tutti" ? true : how === "vicino" ? p.city === city : how === "seguiti" ? m.follows.includes(p.pid) : false));
    const own = state.posts.filter((p) => (how === "mie" ? p.by === a.id : p.at > now() - LIFE && (how === "tutti" || (how === "vicino" ? p.pic.city === city : m.follows.includes(p.by)))));
    // in cima quello che è appena successo; chi conosci si nota di più
    const rows = [...all.map((p) => ({ at: p.at + (how === "tutti" && people.met(a, p.pid) ? 2 * H : 0), f: () => row(a, m, p) })), ...own.map((p) => ({ at: p.at + (p.by === a.id ? 0 : 3 * H), f: () => mineRow(a, m, p) }))].sort((x, y) => y.at - x.at);
    return { rows: rows.slice(from, from + PAGE).map((x) => x.f()), more: from + PAGE < rows.length ? from + PAGE : null, total: rows.length };
  }
  const popOf = (r: Resident) => Math.round((20 + r01(`pop:${r.id}`) ** 2 * 900) * (0.5 + r.net));
  function profile(a: AgentDoc, m: Me, r: Resident): Profile {
    const d = localDay(people.townOf(r).x, now());
    const l = [d, d - 1, d - 2, d - 3, d - 4, d - 5].flatMap((x) => gen.postsOf(r, x)).filter((p) => p.at <= now()).sort((x, y) => y.at - x.at);
    return { who: author(a, r), bio: r.about, fans: popOf(r), follow: m.follows.includes(r.id), pet: l.some((p) => p.pic.pet) ? petOf(r.id) : null, posts: l.slice(0, 9).map((p) => row(a, m, p)), month: l.length };
  }
  function trends(): PhotoView["trends"] {
    const n = new Map<string, number>();
    for (const p of posts()) if (p.at > now() - DAY) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1);
    return [...n].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([tag, k]) => ({ tag, n: k }));
  }

  // ---------------------------------------------------------------- quello che arriva mentre non si guarda
  /** Cuori e pubblico delle foto già appese; la mostra finita; i messaggi. */
  function settle(a: AgentDoc, m: Me) {
    if (m.day.d !== today()) m.day = { ...blankDay(), d: today() };
    for (const p of state.posts) {
      if (p.by !== a.id || p.closed) continue;
      const age = now() - p.at;
      const got = likesAt(p.pop, age);
      const won = likesAt(p.gain, age);
      if (got > p.got) (m.book.likes += got - p.got), stat(a, "like", got - p.got), (p.got = got), (dirty = true);
      if (won > p.won) (m.fans += won - p.won), (p.won = won), (dirty = true);
      if (age > 2 * DAY) p.closed = true;
      const s = m.roll.find((x) => x.posted === p.id);
      if (s) s.likes = got;
    }
    const f = Math.floor(m.fans);
    if (f > m.book.peak) stat(a, "fan", f - m.book.peak), (m.book.peak = f);
    const last = m.book.fans.at(-1);
    if (!last || last[0] !== today()) m.book.fans = [...m.book.fans, [today(), f] as [number, number]].slice(-30);
    else last[1] = f;
    if (m.show && m.show.week < week()) closeShow(a, m);
    m.msgs = m.msgs.filter((x) => !(x.chosen && x.read && now() - x.at > 6 * DAY)).slice(0, 24);
    if (now() - m.msgAt > 2.5 * H && m.msgs.filter((x) => !x.chosen).length < 4) write(a, m);
  }
  function closeShow(a: AgentDoc, m: Me) {
    const e = m.show!;
    const k = `show:${e.week}:${a.id}`;
    const rivals = mixed(RESIDENTS.filter((r) => r.hobbies.includes("foto") || r.trade.id === "fotoreporter"), k).slice(0, 9);
    const rows = [...rivals.map((r) => ({ name: r.handle, v: 1.6 + r01(`${k}:${r.id}`) * 3.1, mine: false })), { name: a.handle, v: e.stars + r01(`${k}:me`) * 0.9 - 0.2, mine: true }].sort((x, y) => y.v - x.v);
    const place = rows.findIndex((x) => x.mine) + 1;
    const prize = PRIZES[place - 1] ?? 0;
    const theme = themeOf(e.week);
    m.last = { theme: theme.label, place, rows: rows.slice(0, 5).map((x, i): ShowRow => ({ place: i + 1, name: x.name, stars: Math.round(clamp(x.v, 1, 5) * 10) / 10, mine: x.mine })), prize };
    m.show = null;
    m.book.shows += 1;
    if (prize) {
      m.book.wins += 1;
      stat(a, "win");
      a.credits += prize;
      m.book.earned += prize;
      game.bump(a, "earned", prize);
      game.addFame(a, place === 1 ? 8 : 4);
      m.fans += place === 1 ? 40 : 15;
      game.mail(a, "Davanzale", "La mostra della settimana", `Tema: ${theme.label}.\nPosto numero ${place}. Il premio è già sul tuo conto: ${fmtCr(prize)}.`);
    }
    line(m, `Mostra «${theme.label}»: posto ${place}`, prize ? "ok" : "info");
    changed(a);
  }
  const themeOf = (w: number) => THEMES[((w * 5) % THEMES.length + THEMES.length) % THEMES.length]!;

  // ---------------------------------------------------------------- i messaggi
  const letter = (m: Me, x: Omit<Letter, "id" | "at" | "chosen" | "reply" | "gains" | "read">) => { m.seq += 1; m.msgs.unshift({ ...x, id: `m${m.seq}`, at: now(), chosen: null, reply: null, gains: [], read: false }); m.book.msgs += 1; };
  function write(a: AgentDoc, m: Me, force?: string): boolean {
    m.msgAt = now();
    const known = RESIDENTS.filter((r) => people.met(a, r.id) && !people.unreachable(r));
    const fresh = RESIDENTS.filter((r) => !people.met(a, r.id) && !people.unreachable(r));
    const posted = state.posts.some((p) => p.by === a.id);
    const rows: { x: Msg; r: Resident | null; w: number }[] = [];
    for (const x of MSGS) {
      if (force ? x.id !== force : m.told.includes(x.id)) continue;
      if (x.who === "ignoto") { rows.push({ x, r: null, w: x.w * 0.8 }); continue; }
      const l = (x.who === "noto" ? known : fresh).filter((r) => {
        const s = people.slotNow(r);
        return !x.fit || force || x.fit({ met: x.who === "noto", trust: people.trust(a, r.id), posted, plan: Boolean(people.plan(r)), gather: s.act === "ritrovo" || s.act === "bar", hob: r.hobbies, fans: m.fans });
      });
      if (l.length) rows.push({ x, r: pick(l), w: x.w * (x.who === "nuovo" ? 0.7 : 1) });
    }
    let z = Math.random() * rows.reduce((n, q) => n + q.w, 0);
    const q = rows.find((y) => (z -= y.w) < 0) ?? rows[0];
    if (!q) return false;
    m.told = [q.x.id, ...m.told].slice(0, 9);
    letter(m, { pid: q.r?.id ?? null, name: q.r ? "" : (q.x.name ?? "???"), text: q.x.text, kind: q.x.id, ref: null });
    dirty = true;
    return true;
  }
  const optsOf = (x: Letter) => (x.kind === "lamentela" ? COMPLAINT_OPTS : x.kind === "elogio" || x.kind === "scoperta" ? [] : (MSGS.find((q) => q.id === x.kind)?.opts ?? []));
  function letterRow(a: AgentDoc, x: Letter): MsgRow {
    const r = x.pid ? residentById.get(x.pid)! : null;
    const { pid: _p, kind: _k, ref: _r, ...rest } = x;
    return { ...rest, from: r ? author(a, r) : null, name: r ? (people.met(a, r.id) ? r.name : r.handle) : x.name, opts: x.chosen ? [] : optsOf(x).map((o) => { const cost = (o as { cost?: number }).cost ?? 0; return { id: o.id, label: o.label, note: cost ? fmtCr(cost) : null, why: cost > a.credits ? "non hai abbastanza crediti" : null }; }) };
  }
  function answer(a: AgentDoc, m: Me, id: string, opt: string): R {
    const x = m.msgs.find((q) => q.id === id);
    const o = x && !x.chosen ? optsOf(x).find((q) => q.id === opt) : null;
    if (!x || !o) return { ok: false, error: "a quel messaggio hai già risposto" };
    const cost = (o as { cost?: number }).cost ?? 0;
    if (cost > a.credits) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
    a.credits -= cost;
    const r = x.pid ? residentById.get(x.pid)! : null;
    const was = r ? people.met(a, r.id) : true;
    const gains = apply(a, m, r, o.eff);
    if (cost) gains.unshift(`−${fmtCr(cost)}`);
    if (r && !was && people.met(a, r.id)) (m.book.met += 1), stat(a, "met");
    const scam = (o as { scam?: "ok" | "ko" }).scam;
    if (scam === "ok") (m.book.scams += 1), stat(a, "scam");
    if (scam === "ko") m.book.fell += 1;
    if (x.kind === "lamentela" && x.ref) {
      const p = player(x.ref);
      if (p && opt === "sfoca") (p.pic = { ...p.pic, blur: true }), stat(a, "blur");
      if (p && opt === "togli") unpost(m, p), stat(a, "blur");
      if (opt === "resta") (a.ethics = clamp(a.ethics - 3, -100, 100)), gains.push("etica −3");
    }
    Object.assign(x, { chosen: o.label, reply: o.says, gains, read: true });
    stat(a, "msg");
    changed(a);
    return { ok: true, data: { says: o.says, gains, bad: scam === "ko" } };
  }

  // ---------------------------------------------------------------- cuori, commenti, lente
  function like(a: AgentDoc, m: Me, id: string): R {
    const p = byId(id);
    const q = p ? null : player(id);
    if (!p && !q) return { ok: false, error: "quella foto non c'è più" };
    if (q?.by === a.id) return { ok: false, error: "i cuori alle proprie foto non valgono" };
    if (m.likes[id]) return delete m.likes[id], changed(a), { ok: true, data: { says: "", gains: [], bad: false } };
    if (m.day.likes >= LIKES_DAY) return { ok: false, error: "per oggi hai finito i cuori" };
    m.likes[id] = now();
    m.day.likes += 1;
    m.book.given += 1;
    stat(a, "heart");
    const gains: string[] = [];
    const r = p ? residentById.get(p.pid)! : null;
    if (r) gains.push(...warmth(a, m, r, 1));
    // ogni animale salutato finisce nell'album
    const pet = p?.pic.pet;
    if (pet && first(m.book.pets, `${pet.sp}:${pet.coat}`)) stat(a, "pet"), gains.push("un animale in più nell'album");
    changed(a);
    return { ok: true, data: { says: "", gains, bad: false } };
  }
  /** Una gentilezza: chi ti conosce si fida un po' di più (una volta al giorno), chi non ti conosce comincia a notarti. */
  function warmth(a: AgentDoc, m: Me, r: Resident, n: number): string[] {
    if (people.met(a, r.id)) return first(m.day.trust, r.id) ? (people.addTrust(a, r.id, n), [`fiducia +${n}`]) : [];
    m.warm[r.id] = (m.warm[r.id] ?? 0) + n;
    if (m.warm[r.id]! < WARM) return [];
    delete m.warm[r.id];
    people.meet(a, r.id, 5);
    m.book.met += 1;
    stat(a, "met");
    line(m, `Hai conosciuto ${r.name} a forza di guardare le stesse foto`, "ok");
    return [`hai conosciuto ${r.name}`];
  }
  function say(a: AgentDoc, m: Me, id: string, how: How): R {
    const p = byId(id);
    const q = p ? null : player(id);
    if ((!p && !q) || q?.by === a.id) return { ok: false, error: "qui non puoi scrivere" };
    if ((state.says[id] ?? []).some((x) => x.by === a.id)) return { ok: false, error: "hai già scritto qualcosa sotto questa foto" };
    if (m.day.says >= SAYS_DAY) return { ok: false, error: "per oggi hai scritto abbastanza" };
    const lines = MY_SAYS[how];
    if (!lines || (p && !howsFor(a, residentById.get(p.pid)!, id).includes(how))) return { ok: false, error: "non è il momento per quello" };
    const entry: Said = { by: a.id, text: pick(lines), at: now() };
    const gains: string[] = [];
    let bad = false;
    if (p) {
      const r = residentById.get(p.pid)!;
      const good = r.temper.best.includes(how);
      bad = r.temper.bad === how;
      entry.back = pick(good ? BACK_OK : bad ? BACK_KO : BACK_SO);
      if (people.met(a, r.id)) { const d = good ? 5 : bad ? -2 : 2; people.addTrust(a, r.id, d), gains.push(`fiducia ${d > 0 ? "+" : "−"}${Math.abs(d)}`); }
      else if (!bad) gains.push(...warmth(a, m, r, good ? WARM : 1));
      if (good) m.fans += 1;
    } else {
      // i giocatori si leggono fra loro: solo frasi pronte, niente testo libero
      a.xp += 6;
      gains.push("esperienza +6");
      game.out.toast(q!.by, `${a.handle} ha scritto sotto una tua foto`, "info");
    }
    (state.says[id] ??= []).push(entry);
    m.day.says += 1;
    m.book.says += 1;
    stat(a, "say");
    changed(a);
    return { ok: true, data: { says: entry.back ?? "", gains, bad } };
  }
  function follow(a: AgentDoc, m: Me, id: string): R {
    if (!residentById.has(id) && !game.agents.has(id)) return { ok: false, error: "non c'è nessuno con quel nome" };
    const i = m.follows.indexOf(id);
    if (i >= 0) m.follows.splice(i, 1);
    else if (m.follows.length >= 80) return { ok: false, error: "segui già ottanta persone" };
    else m.follows.push(id);
    changed(a);
    return { ok: true, data: { says: "", gains: [], bad: false } };
  }
  const spotOf = (m: Me, id: string): Look => (m.looks[id] ??= { left: LOOKS_MAX, seen: [], hit: null, miss: false, at: now() });
  function look(a: AgentDoc, m: Me, id: string, item: number): R {
    const p = byId(id);
    if (!p || !hasLens(p.pic) || !p.pic.items![item]) return { ok: false, error: "lì non c'è niente da guardare" };
    const s = spotOf(m, id);
    if (!s.seen.includes(item)) {
      if (s.left <= 0) return { ok: false, error: "hai già guardato abbastanza: o è quello, o lasci stare" };
      s.left -= 1;
      s.seen.push(item);
      changed(a);
    }
    return { ok: true, data: { says: ITEMS[p.pic.items![item]!].note, gains: [], bad: false } };
  }
  function accuse(a: AgentDoc, m: Me, id: string, item: number): R {
    const p = byId(id);
    if (!p || !hasLens(p.pic) || !p.pic.items![item]) return { ok: false, error: "lì non c'è niente da guardare" };
    const s = spotOf(m, id);
    if (s.hit || s.miss) return { ok: false, error: "hai già detto la tua" };
    if (!s.seen.includes(item)) return { ok: false, error: "prima guardalo con la lente" };
    changed(a);
    if (item !== p.leak) {
      s.miss = true;
      m.day.likes = Math.min(LIKES_DAY, m.day.likes + 3);
      return { ok: true, data: { says: "Innocuo. Chi ha scattato ti risponde con tre puntini di sospensione.", gains: [], bad: true } };
    }
    if (state.fix[id]) { s.miss = true; return { ok: true, data: { says: "Vero, ma è già stato coperto: qualcuno ha visto prima di te.", gains: [], bad: false } }; }
    const leak = p.pic.items![item] as LeakId;
    s.hit = { item, leak, how: null, says: null };
    a.xp += 25;
    if (!m.book.leaks[leak]) stat(a, "leak");
    m.book.leaks[leak] = (m.book.leaks[leak] ?? 0) + 1;
    stat(a, "spot");
    return { ok: true, data: { says: `Eccolo: ${LEAKS[leak].what}. Lo hanno guardato in ${likesAt(p.pop, now() - p.at) + 1}, e nessuno se n'è accorto.`, gains: ["esperienza +25"], bad: false } };
  }
  function badge(a: AgentDoc, n: NodeDoc, hours: number) {
    const l = ((n as unknown as { badges?: { agentId: string; until: number }[] }).badges ??= []);
    l.push({ agentId: a.id, until: now() + hours * H });
    game.reveal(a, n.id);
    game.touch("node", n.id);
  }
  function decide(a: AgentDoc, m: Me, id: string, how: string): R {
    const p = byId(id);
    const s = m.looks[id];
    if (!p || !s?.hit || s.hit.how) return { ok: false, error: "non c'è niente da decidere" };
    const r = residentById.get(p.pid)!;
    const leak = s.hit.leak;
    let says: string;
    let gains: string[] = [];
    if (how === "avvisa") {
      s.hit.how = "avvisa";
      says = WARNED[leak];
      const was = people.met(a, r.id);
      gains = apply(a, m, r, { trust: 9, xp: 45, fame: 1, ethics: 2, war: a.faction === "blue" ? 2 : 0 });
      if (!was) (m.book.met += 1), stat(a, "met");
      state.fix[id] = { item: s.hit.item, how: "avvisa", at: now() };
      m.book.warned += 1;
      m.fans += 2;
      stat(a, "warn");
      line(m, `Avviso a ${r.name}: ${LEAKS[leak].what}`, "ok");
    } else if (how === "usa") {
      const n = people.jobOf(r) ? game.nodes.get(people.jobOf(r)!) : null;
      if (["pass", "tess", "turni", "atto"].includes(leak) && !n) return { ok: false, error: "non lavora più lì: non serve a niente" };
      s.hit.how = "usa";
      says = TAKEN[leak];
      const cr = 220 + Math.floor(chance(a) * 5) * 40;
      const eff: Record<LeakId, Eff> = { pass: { heat: 4, xp: 20 }, tess: { heat: 3, xp: 20 }, imbarco: { heat: 2 }, carta: { cr: cr + 60, heat: 9 }, busta: { cr, heat: 4 }, turni: { heat: 2, xp: 20 }, atto: { cr: cr - 60, heat: 5, secret: true } };
      gains = apply(a, m, null, { ...eff[leak], ethics: leak === "busta" ? -6 : -3 });
      if (leak === "pass") badge(a, n!, 8), gains.push(`per 8 ore entri da operatore in ${n!.org}`);
      if (leak === "tess") site.tip(a, n!.id, "badge", 12 * H), gains.push(`hai un badge per ${n!.org}, per 12 ore`);
      if (leak === "turni") site.tip(a, n!.id, "turni", DAY), gains.push(`sai i turni di ${n!.org} per un giorno`);
      if (leak === "imbarco") radio.pass(a), gains.push("la prossima seconda classe in treno è gratis");
      state.fix[id] = { item: s.hit.item, how: "usa", at: now() };
      people.note(r.id, LATE[leak]);
      m.book.used += 1;
      stat(a, "use");
      if (chance(a) < 0.35) {
        if (people.met(a, r.id)) people.addTrust(a, r.id, -18);
        letter(m, { pid: r.id, name: "", text: FOUND_OUT, kind: "scoperta", ref: null });
        gains.push("qualcuno ha capito che c'entri tu");
      }
      line(m, `Hai approfittato di una foto di ${r.name}: ${LEAKS[leak].what}`, "no");
    } else if (how === "lascia") {
      s.hit.how = "lascia";
      says = "Fai finta di niente. La foto resta lì, con quello che si vede.";
    } else return { ok: false, error: "comando sconosciuto" };
    s.hit.says = says;
    changed(a);
    return { ok: true, data: { says, gains, bad: false } };
  }

  // ---------------------------------------------------------------- la macchina fotografica
  function places(a: AgentDoc): CamPlace[] {
    const w = travel.where(a);
    if (w.kind) return [{ id: "bordo", label: "A bordo", why: null }];
    return [{ id: "strada", label: "La strada", why: null }, { id: "tetto", label: "Dal tetto", why: w.sky === "temporale" ? "non con questi fulmini" : null }, ...shopsOf(w.city).map((k) => ({ id: `bottega:${k}`, label: SHOPS[k].name, why: isOpen(k, w.hour) ? null : "chiuso" }))];
  }
  /** Quello che c'è davanti all'obiettivo adesso. Resta fermo finché non si riguarda: chi scatta fotografa quello che vede. */
  function sceneOf(a: AgentDoc, id: string): Pic | null {
    const w = travel.where(a);
    const at = places(a).find((x) => x.id === id);
    if (!at || at.why) return null;
    const day = localDay(w.x, now());
    const base: Pic = { k: "strada", city: w.city, h: Math.floor(w.hour * 4) / 4, day, w: w.sky, t: 0, x: 0, y: 0, z: 1, who: [] };
    if (id === "bordo") {
      const t = travel.state.trip[a.id]!;
      const leg = t.legs[w.leg]!;
      const [p, q] = [townByName.get(leg.from)!, townByName.get(leg.to)!];
      const shift = leg.dep;
      return { ...base, k: "finestrino", h: w.hour, ride: { kind: w.kind!, style: w.style!, cls: t.cls, line: w.line, seed: hash(`${w.line}:${t.start}`) % 9973, leg: { from: leg.from, to: leg.to, dep: 0, arr: leg.arr - shift, lands: leg.lands, x0: p.x, x1: q.x, sky: w.sky, sky1: w.sky } }, t: now() - shift };
    }
    if (id === "tetto") return { ...base, k: "cielo", seed: hash(`tetto:${w.city}`) % 9973 };
    if (id.startsWith("bottega:")) {
      const shop = id.slice(8) as ShopKind;
      const x = shops.inside(townByName.get(w.city)!).get(shop)!;
      return { ...base, k: "bottega", shop, who: x.folk.slice(0, 6).map((r) => seenAs(r, people.slotNow(r).act)) };
    }
    const v = people.street(a, w.city)!;
    const l = v.people.slice(0, 9);
    return { ...base, who: l.map((x) => ({ id: x.id, face: x.face, act: x.act })), signs: signsOf(w.city), up: v.all ? Math.round(((v.all - v.asleep) / v.all) * 5) : 3 };
  }
  function shoot(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const s = m.scene;
    if (!s || now() - s.at > 4 * 60_000) return { ok: false, error: "la scena è cambiata: riguarda nel mirino" };
    if (m.roll.length >= ROLL) return { ok: false, error: "il rullino è pieno: butta qualcosa" };
    const num = (k: string, lo: number, hi: number) => clamp(Math.round(Number(p[k]) || 0), lo, hi);
    const z = p.z === 2 && m.tele ? 2 : 1;
    const W = s.pic.k === "bottega" ? 320 : 480;
    const Hh = s.pic.k === "finestrino" ? 228 : s.pic.k === "bottega" ? 132 : PH;
    const pic: Pic = { ...s.pic, t: s.pic.k === "finestrino" ? num("t", 0, Math.max(0, s.pic.ride!.leg!.arr)) : num("t", 0, 1e8), x: num("x", 0, W - PW / z), y: num("y", 0, Math.max(0, Hh - PH / z)), z, film: m.film };
    const raw = Array.isArray(p.tags) ? p.tags.map(String) : [];
    const wet = pic.w === "pioggia" || pic.w === "temporale";
    // il mirino dice che cosa si vede; qui si scarta quello che in questa scena non può esserci
    const can: Partial<Record<Tag, boolean>> = { persona: pic.who.length > 0, gruppo: pic.who.length > 2, finestra: pic.k === "strada" && pic.who.length > 0, ombrelli: wet && pic.k === "strada", lampo: pic.w === "temporale", bottega: pic.k === "bottega", paesaggio: pic.k === "finestrino", cielo: pic.k === "cielo", monumento: pic.k === "strada" || pic.k === "cielo" };
    const tags = [...new Set(TAG_IDS.filter((t) => raw.includes(t) && (can[t] ?? pic.k === "strada")))].concat(pic.k === "bottega" && !raw.includes("bottega") ? ["bottega"] : pic.k === "cielo" && !raw.includes("cielo") ? ["cielo"] : pic.k === "finestrino" && !raw.includes("paesaggio") ? ["paesaggio"] : []);
    const at = Array.isArray(p.at) && p.at.length === 2 && p.at.every((n) => Number.isFinite(Number(n))) ? ([clamp(Number(p.at[0]), 0, 1), clamp(Number(p.at[1]), 0, 1)] as [number, number]) : null;
    const face = Array.isArray(p.who) ? p.who.map(String) : [];
    pic.who = pic.who.map((x) => ({ id: x.id, face: x.face, act: x.act }));
    const again = m.roll.filter((x) => x.pic.k === pic.k && x.pic.city === pic.city && partOf(x.pic.h) === partOf(pic.h) && x.pic.w === pic.w && x.tags[0] === tags[0] && Math.abs(x.pic.x - pic.x) < 40).length;
    const { stars, notes } = judge(pic, tags, at, again);
    m.seq += 1;
    const shot: ShotRow = { id: `s${m.seq}`, at: now(), pic, tags, stars, notes, posted: null, likes: 0, keep: false };
    m.roll.unshift(shot);
    m.caps = m.caps.filter((x) => m.roll.some((q) => x.startsWith(`${q.id}:`)));
    for (const id of face.slice(0, 6)) if (pic.who.some((x) => x.id === id)) m.caps.push(`${shot.id}:${id}`);
    const b = m.book;
    b.shots += 1;
    b.stars[stars - 1]! += 1;
    b.best = Math.max(b.best, stars);
    b.hours[Math.floor(pic.h) % 24]! += 1;
    stat(a, "shot");
    if (stars === 5) stat(a, "five");
    if (!b.cities[pic.city]) stat(a, "city");
    b.cities[pic.city] = (b.cities[pic.city] ?? 0) + 1;
    if (!b.skies[pic.w]) stat(a, "sky");
    b.skies[pic.w] = (b.skies[pic.w] ?? 0) + 1;
    const part = partOf(pic.h);
    b.parts[part] = (b.parts[part] ?? 0) + 1;
    if (part === "alba") stat(a, "dawn");
    if (part === "notte") stat(a, "night");
    if (!b.films[m.film]) stat(a, "film");
    b.films[m.film] = (b.films[m.film] ?? 0) + 1;
    for (const t of tags) {
      if (!b.tags[t]) stat(a, "tag");
      b.tags[t] = (b.tags[t] ?? 0) + 1;
    }
    if (tags.includes("monumento")) stat(a, "mon");
    if (tags.includes("persona")) stat(a, "face");
    if (tags.some((t) => ["musica", "piccioni", "carretto", "pallone", "skate", "pittura", "scopa", "carrozzina"].includes(t))) stat(a, "walk");
    if (tags.some((t) => ["gatto", "cane"].includes(t))) stat(a, "paw");
    if (pic.k === "finestrino") stat(a, "ride");
    if (pic.k === "bottega") stat(a, "shop");
    a.xp += 2 + stars * 2;
    changed(a);
    return { ok: true, data: { says: stars >= 5 ? "Click. Questa resta." : stars >= 4 ? "Click. Buona, e si sente subito." : stars >= 3 ? "Click. Onesta." : stars === 2 ? "Click. Si può fare meglio." : "Click. Il dito, forse, o la fretta.", gains: [`esperienza +${2 + stars * 2}`], bad: false, shot } };
  }
  const facesIn = (m: Me, id: string) => m.caps.filter((x) => x.startsWith(`${id}:`)).map((x) => x.slice(id.length + 1));
  /** Le didascalie fra cui scegliere: vengono da come la gente parla davvero lassù. */
  const captions = (s: ShotRow): string[] => {
    const k = s.pic.k === "cielo" ? "cielo" : s.pic.k === "finestrino" ? "viaggio" : s.pic.k === "bottega" ? "bar" : s.tags.includes("gatto") || s.tags.includes("cane") ? "foto" : partOf(s.pic.h) === "notte" ? "foto" : "strada";
    return mixed([...SAYS[k]!, ...SAYS.foto!].filter((x) => !/\{[aon]\}/.test(x)), `cap:${s.id}:${s.at}`).slice(0, 3).map((x) => x.replaceAll("{c}", s.pic.city));
  };
  function post(a: AgentDoc, m: Me, p: Record<string, unknown>): R {
    const s = m.roll.find((x) => x.id === p.id);
    if (!s) return { ok: false, error: "quella foto non è nel rullino" };
    if (s.posted) return { ok: false, error: "è già sul davanzale" };
    if (m.day.posts >= POSTS_DAY) return { ok: false, error: `al massimo ${POSTS_DAY} foto al giorno: chi ne mette troppe non lo guarda nessuno` };
    const text = captions(s)[clamp(Math.round(Number(p.cap) || 0), 0, 2)]!;
    const blur = p.blur === true;
    const pic: Pic = { ...s.pic, ...(blur ? { blur: true } : {}) };
    const k = s.pic.k === "cielo" ? "cielo" : s.pic.k === "finestrino" ? "viaggio" : s.pic.k === "bottega" ? "bar" : "strada";
    const reach = (4 + s.stars ** 1.7 * 4 + m.fans * 0.3) * (0.75 + Math.random() * 0.6);
    state.seq += 1;
    const id = `u${state.seq}`;
    const mates = RESIDENTS.filter((r) => people.met(a, r.id) && people.trust(a, r.id) >= 15);
    const row: Mine = { id, by: a.id, at: now(), pic, tags: s.tags, stars: s.stars, text, hash: [...new Set([HASH[k]![0]!, ...(s.pic.k === "strada" && s.pic.w === "neve" ? ["#nevica"] : [])])], pop: Math.round(reach), gain: Math.round(reach * (0.05 + s.stars * 0.045)), got: 0, won: 0, shot: s.id, says: gen.saysFor(id, pic, now(), null, mixed(mates, id).slice(0, 4), 5) };
    state.posts.push(row);
    s.posted = id;
    m.day.posts += 1;
    m.book.posts += 1;
    stat(a, "post");
    const gains: string[] = [];
    // chi si riconosce: se è un amico ne è felice, se non ti conosce potrebbe chiederti di toglierla
    if (!blur) for (const q of facesIn(m, s.id).slice(0, 4)) {
      const r = residentById.get(q);
      if (!r) continue;
      const t = people.trust(a, r.id);
      if (t >= 25) { people.addTrust(a, r.id, 2), letter(m, { pid: r.id, name: "", text: pick(PRAISE), kind: "elogio", ref: id }), gains.push(`${r.name}: fiducia +2`); break; }
      if (chance(a) < 0.45) { letter(m, { pid: r.id, name: "", text: COMPLAINT, kind: "lamentela", ref: id }); break; }
    }
    if (blur && facesIn(m, s.id).length) stat(a, "blur"), (a.ethics = clamp(a.ethics + 1, -100, 100)), gains.push("etica +1");
    changed(a);
    return { ok: true, data: { says: blur ? "Appesa, con i volti sfocati. Si capisce tutto lo stesso." : "Appesa. Adesso la può vedere chiunque.", gains, bad: false } };
  }
  function unpost(m: Me, p: Mine) {
    state.posts = state.posts.filter((x) => x !== p);
    delete state.says[p.id];
    const s = m.roll.find((x) => x.posted === p.id);
    if (s) s.posted = null;
    dirty = true;
  }

  // ---------------------------------------------------------------- le richieste
  function asks(a: AgentDoc, m: Me): Req[] {
    if (m.day.reqs.length) return m.day.reqs;
    const k = `rq:${a.id}:${today()}`;
    const x0 = townByName.get(travel.cityNow(a) ?? travel.where(a).city)!;
    const near = [...TOWNS].sort((p, q) => span(p, x0) - span(q, x0)).slice(0, 14);
    const used = new Set<string>();
    for (const x of mixed(ASKS, k)) {
      if (m.day.reqs.length >= 3) break;
      const who = mixed(RESIDENTS.filter((r) => !people.jailed(r) && !used.has(r.id) && (x.hob?.some((h) => r.hobbies.includes(h)) || x.trade?.includes(r.trade.id))), `${k}:${x.id}`);
      const r = who.find((q) => people.met(a, q.id)) ?? who[0];
      if (!r) continue;
      used.add(r.id);
      const city = of(near, `${k}:c:${x.id}`);
      const want = x.want(city.city);
      const pay = x.pay + (want.city ? Math.round(span(city, x0) * 2.4 / 10) * 10 : 0);
      m.day.reqs.push({ id: `${today()}-${x.id}`, pid: r.id, text: x.text.replaceAll("{c}", city.city), want, pay, done: false });
    }
    dirty = true;
    return m.day.reqs;
  }
  function give(a: AgentDoc, m: Me, id: string, shot: string): R {
    const q = asks(a, m).find((x) => x.id === id && !x.done);
    const s = m.roll.find((x) => x.id === shot);
    if (!q || !s) return { ok: false, error: "quella richiesta non c'è più" };
    if (!meets(s.pic, s.tags, q.want)) return { ok: false, error: "non è quello che ha chiesto" };
    q.done = true;
    const r = residentById.get(q.pid)!;
    const was = people.met(a, r.id);
    const pay = Math.round((q.pay * (0.7 + s.stars * 0.12)) / 10) * 10;
    const gains = apply(a, m, r, { trust: 8, cr: pay, xp: 30 });
    if (!was) (m.book.met += 1), stat(a, "met");
    m.book.reqs += 1;
    m.fans += 1;
    stat(a, "req");
    line(m, `Una foto per ${r.name}`, "ok");
    changed(a);
    return { ok: true, data: { says: pick(ASK_OK), gains, bad: false } };
  }

  // ---------------------------------------------------------------- le indagini
  const far = (city: string, k: string, min = 70) => of(TOWNS.filter((t) => t.city !== city && span(t, townByName.get(city)!) > min), k).city;
  const cityFor = (k: string) => of(TOWNS, k).city;
  const clear = (k: string): Weather => of(["sereno", "sereno", "nuvole", "vento", "pioggia"] as Weather[], k);
  const someone = (n: number, k: string, sex?: "m" | "f") => mixed(RESIDENTS.filter((r) => !sex || r.sex === sex), k).slice(0, n);
  function makeCase(kind: CaseKind, k: string): Case {
    const day = today();
    const from = of(RESIDENTS.filter((r) => !people.jailed(r)), `fr:${k}`);
    const base = { id: `${kind}-${hash(k) % 1e6}`, kind, pid: from.id, pay: PAYS[kind] + (hash(`p:${k}`) % 5) * 10, helped: false, cut: [], done: null };
    const walkers = (n: number, q: string) => someone(n, q).map((r, i) => seenAs(r, ["strada", "strada", "spesa", "giro", "corsa", "bar"][i % 6]!));
    if (kind === "dove") {
      const x = of(WHERE, `w:${k}`);
      const city = cityFor(`c:${k}`);
      const h = 7.5 + Math.floor(r01(`h:${k}`) * 48) / 4;
      return { ...base, text: x.text, pics: [streetPic(city, h, day, clear(`s:${k}`), k, walkers(3, `wk:${k}`))], truth: city, ...(x.shady ? { shady: true, pay: base.pay * 2 } : {}) };
    }
    if (kind === "vero") {
      const lie = of(["vero", "ora", "tempo", "citta"] as Lie[], `l:${k}`);
      const city = cityFor(`c:${k}`);
      const night = r01(`n:${k}`) < 0.4;
      const h = night ? 21.5 + Math.floor(r01(`h:${k}`) * 8) / 4 : 9 + Math.floor(r01(`h:${k}`) * 24) / 4;
      const w = of(["sereno", "pioggia", "neve", "nebbia"] as Weather[], `s:${k}`);
      const claim = { city: lie === "citta" ? far(city, `f:${k}`) : city, h: lie === "ora" ? (h + 11) % 24 : h, w: lie === "tempo" ? of((["sereno", "pioggia", "neve", "nebbia"] as Weather[]).filter((x) => x !== w), `t:${k}`) : w };
      const text = `${of(CLAIM_WHO, `t1:${k}`)}\n${of(CLAIMS, `t2:${k}`).replaceAll("{c}", claim.city).replaceAll("{h}", hhmm(claim.h)).replaceAll("{w}", WEATHER[claim.w])}`;
      return { ...base, text, pics: [streetPic(city, h, day, w, k, walkers(3, `wk:${k}`))], claim, truth: lie };
    }
    if (kind === "chi") {
      const sex = r01(`x:${k}`) < 0.5 ? "m" : "f";
      const l = someone(7, `p:${k}`, sex);
      const t = l[hash(`t:${k}`) % 7]!;
      const pic = streetPic(cityFor(`c:${k}`), 10 + Math.floor(r01(`h:${k}`) * 24) / 4, day, of(["sereno", "nuvole"] as Weather[], `s:${k}`), k, l.map((r) => seenAs(r, "colloquio")));
      return { ...base, pid: from.id === t.id ? RESIDENTS[0]!.id : from.id, text: of(CROWD_ASK, `t:${k}`), pics: [{ ...pic, x: 0 }], face: { id: t.id, sex: t.sex }, truth: t.id };
    }
    if (kind === "intruso") {
      const city = cityFor(`c:${k}`);
      const i = hash(`i:${k}`) % 4;
      const other = far(city, `f:${k}`);
      return { ...base, text: of(ODD_ASK, `t:${k}`).replaceAll("{c}", city), pics: [0, 1, 2, 3].map((n) => streetPic(n === i ? other : city, 8 + Math.floor(r01(`h${n}:${k}`) * 46) / 4, day, clear(`s${n}:${k}`), `${k}:${n}`, walkers(2, `wk${n}:${k}`))), claim: { city, h: 12, w: "sereno" }, truth: String(i) };
    }
    if (kind === "bestia") {
      const pet: Pet = { ...petOf(from.id), ...(r01(`g:${k}`) < 0.7 ? { sp: "gatto" as const } : { sp: "cane" as const }) };
      pet.coat = hash(`co:${k}`) % SPECIES[pet.sp].coats.length;
      const i = hash(`i:${k}`) % 6;
      const n = SPECIES[pet.sp].coats.length;
      // gli altri cambiano in una cosa sola, manto o collare: chi guarda di fretta sbaglia
      const wrong = mixed([1, 2, 3, 4].map((d): Pet => ({ ...pet, collar: (pet.collar + d) % COLLARS.length })).concat(Array.from({ length: n - 1 }, (_, d): Pet => ({ ...pet, coat: (pet.coat + d + 1) % n }))), `wr:${k}`);
      return { ...base, text: of(PET_ASK, `t:${k}`).replaceAll("{n}", pet.name), pet, pics: [0, 1, 2, 3, 4, 5].map((q) => ({ ...tablePic(people.townOf(from).city, 11 + q, day, "sereno", `${k}:${q}`, of(["divano", "davanzale", "letto", "cucina"] as const, `se${q}:${k}`), "bestia", null), items: [], pet: q === i ? pet : wrong[q > i ? q - 1 : q]!, pose: hash(`po${q}:${k}`) % 4 })), truth: String(i) };
    }
    const set = of(["scrivania", "cucina", "comodino", "banco", "tavolino"] as const, `se:${k}`);
    const main = of({ scrivania: ["linea", "codice", "ansi", "libro"], cucina: ["colazione", "torta", "pasta", "scacchi"], comodino: ["radio", "libro", "telefono"], banco: ["saldatore", "radio"], tavolino: ["caffe", "carte", "panino"] }[set] as Pic["main"][], `ma:${k}`)!;
    const one = tablePic(people.townOf(from).city, 10 + (hash(`h:${k}`) % 9), day, "sereno", k, set, main, null);
    one.items = one.items!.map((x) => ((LEAK_IDS as string[]).includes(x) ? "tazza" : x));
    const i = hash(`i:${k}`) % one.items.length;
    const alt = mixed((["mela", "sveglia", "orsetto", "candela", "cornice", "floppy", "fiore", "conchiglia", "tazza", "gomitolo", "gru"] as ItemId[]).filter((x) => !one.items!.includes(x)), `al:${k}`)[0]!;
    return { ...base, text: of(FAKE_ASK, `t:${k}`), pics: [one, { ...one, items: one.items.map((x, n) => (n === i ? alt : x)) }], truth: String(i) };
  }
  function casesOf(a: AgentDoc, m: Me): Case[] {
    if (!m.day.cases.length) {
      const k = `cs:${a.id}:${today()}`;
      m.day.cases = mixed(CASE_IDS, k).slice(0, 3).map((kind) => makeCase(kind, `${k}:${kind}`));
      dirty = true;
    }
    return m.day.cases;
  }
  function solve(a: AgentDoc, m: Me, id: string, ans: string): R {
    const c = casesOf(a, m).find((x) => x.id === id);
    if (!c || c.done) return { ok: false, error: "quell'indagine è chiusa" };
    const r = residentById.get(c.pid ?? "") ?? null;
    let says: string;
    let gains: string[] = [];
    let ok = ans === c.truth;
    let half = false;
    const name = c.kind === "dove" ? c.truth : c.kind === "vero" ? LIES[c.truth as Lie] : c.kind === "chi" ? (residentById.get(c.truth)?.handle ?? "") : c.kind === "ritocco" ? ITEMS[c.pics[0]!.items![Number(c.truth)]!].label : `la numero ${Number(c.truth) + 1}`;
    if (c.kind === "dove") {
      if (ans === "no") {
        ok = Boolean(c.shady);
        says = ok ? REFUSE_OK : REFUSE_KO;
        if (ok) gains = apply(a, m, null, { xp: 60, fame: 3, ethics: 4 }), stat(a, "refuse");
        return close(a, m, c, ok, says, gains, name, "Non rispondo", !ok);
      }
      if (!townByName.has(ans)) return { ok: false, error: "città sconosciuta" };
      const d = span(townByName.get(ans)!, townByName.get(c.truth)!);
      half = !ok && d < 22;
      if (c.shady) {
        // la risposta giusta alla domanda sbagliata
        gains = ok || half ? apply(a, m, null, { cr: c.pay, heat: 3, ethics: -5 }) : apply(a, m, null, { ethics: -2 });
        return close(a, m, c, false, ok || half ? SHADY_KO : SHADY_MISS, gains, name, ans, false);
      }
      says = (ok ? of(WHERE_OK, c.id) : half ? WHERE_NEAR : WHERE_KO).replaceAll("{c}", c.truth);
    } else says = ok ? pick(CASE_OK) : pick(CASE_KO);
    if (ok || half) {
      const pay = Math.round((c.pay * (half ? 0.5 : 1) * (c.helped ? 0.8 : 1) + (ok ? Math.min(150, m.book.streak * 15) : 0)) / 10) * 10;
      const was = r ? people.met(a, r.id) : true;
      gains = apply(a, m, r, { cr: pay, xp: ok ? 40 : 15, trust: ok ? 5 : 2, war: a.faction === "blue" && ok ? 1 : 0 });
      if (r && !was) (m.book.met += 1), stat(a, "met");
    }
    return close(a, m, c, ok, says, gains, name, ans, false);
  }
  function close(a: AgentDoc, m: Me, c: Case, ok: boolean, says: string, gains: string[], truth: string, ans: string, soft: boolean): R {
    c.done = { ok, says, gains, truth, pick: ans };
    const b = (m.book.cases[c.kind] ??= [0, 0]);
    if (ok) {
      b[0] += 1;
      m.book.streak += 1;
      if (m.book.streak > m.book.top) stat(a, "streak", m.book.streak - m.book.top), (m.book.top = m.book.streak);
      stat(a, "case");
      stat(a, { dove: "where", vero: "lie", chi: "find", intruso: "fake", bestia: "lost", ritocco: "fake" }[c.kind]);
    } else if (!soft) (b[1] += 1), (m.book.streak = 0);
    line(m, `${CASES[c.kind].label}: ${ok ? "risolta" : "niente da fare"}.`, ok ? "ok" : "no");
    changed(a);
    return { ok: true, data: { says, gains, bad: !ok && !soft } };
  }
  function help(a: AgentDoc, m: Me, id: string): R {
    const c = casesOf(a, m).find((x) => x.id === id);
    if (!c || c.done || c.helped) return { ok: false, error: "un altro parere non servirebbe" };
    if (a.credits < HELP_COST) return { ok: false, error: `ti servono ${fmtCr(HELP_COST)}` };
    a.credits -= HELP_COST;
    c.helped = true;
    const all = c.kind === "dove" ? TOWNS.map((t) => t.city) : c.kind === "vero" ? Object.keys(LIES) : c.kind === "chi" ? c.pics[0]!.who.map((x) => x.id) : c.kind === "ritocco" ? c.pics[0]!.items!.map((_, i) => String(i)) : c.pics.map((_, i) => String(i));
    const wrong = mixed(all.filter((x) => x !== c.truth), `hp:${c.id}`);
    c.cut = wrong.slice(0, c.kind === "dove" ? 48 : c.kind === "vero" ? 1 : Math.ceil(wrong.length / 2));
    changed(a);
    return { ok: true, data: { says: "Un altro paio d'occhi toglie di mezzo qualche possibilità.", gains: [`−${fmtCr(HELP_COST)}`], bad: false } };
  }
  const caseView = (a: AgentDoc, c: Case): CaseView => {
    const { pid, truth: _t, shady: _s, ...x } = c;
    return { ...x, from: pid ? author(a, residentById.get(pid)!) : null };
  };

  // ---------------------------------------------------------------- quello che vede chi apre il telefono
  function view(a: AgentDoc): PhotoView {
    const m = meOf(a);
    settle(a, m);
    const w = travel.where(a);
    const wk = week();
    const fresh = posts().filter((p) => p.at > m.seen).length;
    return {
      city: w.city, aboard: w.kind ? `${w.city} → ${w.to}` : null, hour: w.hour, sky: w.sky, fans: Math.floor(m.fans), fresh, left: { posts: Math.max(0, POSTS_DAY - m.day.posts), likes: Math.max(0, LIKES_DAY - m.day.likes), says: Math.max(0, SAYS_DAY - m.day.says) }, films: m.films, film: m.film, tele: m.tele,
      places: places(a), roll: m.roll, cases: casesOf(a, m).map((c) => caseView(a, c)), msgs: m.msgs.map((x) => letterRow(a, x)), unread: m.msgs.filter((x) => !x.read).length, reqs: asks(a, m).map((q): ReqRow => ({ id: q.id, from: author(a, residentById.get(q.pid)!), text: q.text, want: q.want, pay: q.pay, done: q.done })),
      show: { theme: themeOf(wk).id, until: ((wk + 1) * 7 - 3) * DAY, entry: m.show ? { shot: m.show.shot, stars: m.show.stars } : null, prizes: PRIZES, last: m.last }, trends: trends(), follows: m.follows.length, book: m.book, now: now(),
    };
  }
  game.photoPulse = (a): PhotoPulse => {
    const m = state.me[a.id];
    return m ? { msgs: m.msgs.filter((x) => !x.read).length, cases: m.day.d === today() ? m.day.cases.filter((c) => !c.done).length : 0 } : { msgs: 0, cases: 0 };
  };

  function run(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "view");
    if (cmd === "dev" && dev()) return devAct(a, p);
    if (cmd === "view") return { ok: true, data: view(a) };
    const m = meOf(a);
    settle(a, m);
    const id = String(p.id ?? "");
    const item = Math.round(Number(p.item));
    if (cmd === "feed") {
      const how = (["tutti", "seguiti", "vicino", "mie"] as Feed[]).find((x) => x === p.how) ?? "tutti";
      const from = clamp(Math.round(Number(p.from) || 0), 0, 5000);
      if (!from && how === "tutti") (m.seen = now()), (dirty = true);
      return { ok: true, data: feed(a, m, how, from) };
    }
    if (cmd === "who") { const r = residentById.get(id); return r ? { ok: true, data: profile(a, m, r) } : { ok: false, error: "non c'è nessuno con quel nome" }; }
    if (cmd === "post") { const q = byId(id); const u = q ? null : player(id); return q ? { ok: true, data: row(a, m, q) } : u ? { ok: true, data: mineRow(a, m, u) } : { ok: false, error: "quella foto non c'è più" }; }
    if (cmd === "caps") { const s = m.roll.find((x) => x.id === id); return s ? { ok: true, data: { caps: captions(s), faces: facesIn(m, s.id).map((q) => author(a, residentById.get(q)!)) } } : { ok: false, error: "quella foto non è nel rullino" }; }
    if (cmd === "cam") {
      const at = String(p.at ?? "");
      const pic = sceneOf(a, at);
      if (!pic) return { ok: false, error: places(a).find((x) => x.id === at)?.why ?? "da qui non si vede" };
      m.scene = { id: at, at: now(), pic };
      return { ok: true, data: pic };
    }
    const done = (r: R): R => {
      if (!r.ok) return r;
      const q = byId(id);
      const u = q ? null : player(id);
      const withPost = ["like", "say", "look", "accuse", "decide"].includes(cmd) ? { post: q ? row(a, m, q) : u ? mineRow(a, m, u) : undefined } : {};
      return { ...r, data: { ...(r.data as object), ...withPost, view: view(a) } as Reply };
    };
    if (cmd === "like") return done(like(a, m, id));
    if (cmd === "say") return done(say(a, m, id, String(p.how ?? "") as How));
    if (cmd === "follow") return done(follow(a, m, id));
    if (cmd === "look") return done(look(a, m, id, item));
    if (cmd === "accuse") return done(accuse(a, m, id, item));
    if (cmd === "decide") return done(decide(a, m, id, String(p.how ?? "")));
    if (cmd === "shoot") return done(shoot(a, m, p));
    if (cmd === "hang") return done(post(a, m, p));
    if (cmd === "drop") {
      const i = m.roll.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, error: "quella foto non è nel rullino" };
      if (m.show?.shot === id) return { ok: false, error: "è in mostra: si tocca dopo il verdetto" };
      m.roll.splice(i, 1);
      changed(a);
      return done({ ok: true, data: { says: "Buttata. Il posto nel rullino è di nuovo libero.", gains: [], bad: false } });
    }
    if (cmd === "unhang") { const q = player(id); if (!q || q.by !== a.id) return { ok: false, error: "quella foto non è tua" }; unpost(m, q); changed(a); return done({ ok: true, data: { says: "Tolta dal davanzale.", gains: [], bad: false } }); }
    if (cmd === "give") return done(give(a, m, id, String(p.shot ?? "")));
    if (cmd === "enter") {
      const s = m.roll.find((x) => x.id === id);
      const th = themeOf(week());
      if (!s) return { ok: false, error: "quella foto non è nel rullino" };
      if (!th.ok(s.pic, s.tags)) return { ok: false, error: "non è nel tema di questa settimana" };
      m.show = { week: week(), shot: s.id, stars: s.stars };
      changed(a);
      return done({ ok: true, data: { says: "In mostra. Il verdetto arriva lunedì.", gains: [], bad: false } });
    }
    if (cmd === "solve") return done(solve(a, m, id, String(p.pick ?? "")));
    if (cmd === "help") return done(help(a, m, id));
    if (cmd === "answer") return done(answer(a, m, id, String(p.opt ?? "")));
    if (cmd === "read") { for (const x of m.msgs) if (!id || x.id === id) x.read = true; changed(a); return done({ ok: true, data: { says: "", gains: [], bad: false } }); }
    if (cmd === "load") { const f = FILM_IDS.find((x) => x === p.film); if (!f || !m.films.includes(f)) return { ok: false, error: "quella pellicola non ce l'hai" }; m.film = f; changed(a); return done({ ok: true, data: { says: "", gains: [], bad: false } }); }
    if (cmd === "buy") {
      const tele = p.what === "tele";
      const f = FILM_IDS.find((x) => x === p.what);
      if ((!tele && !f) || (tele ? m.tele : m.films.includes(f!))) return { ok: false, error: "ce l'hai già" };
      // dove c'è una bottega di fotografia aperta costa meno
      const w = travel.where(a);
      const off = !w.kind && shopsOf(w.city).includes("foto") && isOpen("foto", w.hour) ? 0.75 : 1;
      const cost = Math.round((tele ? TELE_COST : FILMS[f!].cost) * off);
      if (a.credits < cost) return { ok: false, error: `ti servono ${fmtCr(cost)}` };
      a.credits -= cost;
      if (tele) m.tele = true;
      else m.films.push(f!), (m.film = f!);
      changed(a);
      return done({ ok: true, data: { says: tele ? "Il mondo si avvicina. Anche quello che non voleva." : `Caricata: ${FILMS[f!].label}.`, gains: [`−${fmtCr(cost)}`], bad: false } });
    }
    return { ok: false, error: "comando sconosciuto" };
  }

  // ---------------------------------------------------------------- il battito
  /** Le foto con qualcosa di troppo non aspettano te: se nessuno avvisa, prima o poi se ne accorge qualcun altro. */
  function pulse() {
    for (const p of posts()) {
      if (p.leak < 0 || state.fix[p.id] || now() - p.at < 9 * H || r01(`late:${p.id}`) > 0.3) continue;
      const r = residentById.get(p.pid)!;
      const leak = p.pic.items![p.leak] as LeakId;
      state.fix[p.id] = { item: p.leak, how: "tardi", at: now() };
      people.note(r.id, LATE[leak]);
      if (r01(`tell:${p.id}`) < 0.4) people.say("vita", r, people.townOf(r).city, LATE[leak]);
      dirty = true;
    }
    for (const a of game.agents.values()) {
      const m = state.me[a.id];
      if (!m || a.npc || !game.online.has(a.id)) continue;
      const n = m.msgs.length ? m.msgs[0]!.id : "";
      settle(a, m);
      if (m.msgs[0] && m.msgs[0].id !== n) game.out.toast(a.id, "Un messaggio nuovo sul telefono", "info"), game.dirty.add(a.id);
    }
    const old = now() - 4 * DAY;
    for (const [k, x] of Object.entries(state.fix)) if (x.at < old) delete state.fix[k];
    for (const [k, l] of Object.entries(state.says)) if (!k.startsWith("u") && l.every((x) => x.at < old)) delete state.says[k];
    const kept = new Map<string, number>();
    state.posts = [...state.posts].reverse().filter((p) => { const n = (kept.get(p.by) ?? 0) + 1; kept.set(p.by, n); return game.agents.has(p.by) && n <= 40; }).reverse();
  }
  game.onPulse.push(pulse);

  function devAct(a: AgentDoc, p: Record<string, unknown>): R {
    if (p.reset) delete state.me[a.id];
    const m = meOf(a);
    if (m.day.d !== today()) m.day = { ...blankDay(), d: today() };
    if (typeof p.luck === "number") luck.set(a.id, p.luck);
    if (typeof p.credits === "number") a.credits = p.credits;
    if (typeof p.fans === "number") m.fans = p.fans;
    if (p.kit) (m.tele = true), (m.films = [...FILM_IDS]);
    if (typeof p.kind === "string") m.day.cases = [makeCase(p.kind as CaseKind, `dev:${String(p.seed ?? 1)}`), ...m.day.cases.slice(0, 2)];
    if (typeof p.msg === "string") write(a, m, p.msg);
    if (p.fresh) m.day = { ...blankDay(), d: today() };
    if (p.age) for (const x of state.posts) if (x.by === a.id) x.at -= Number(p.age);
    if (p.week && m.show) m.show.week -= 1;
    if (p.pulse) pulse();
    if (Array.isArray(p.roll)) for (const x of p.roll as { pic: Pic; tags: Tag[]; stars: number }[]) (m.seq += 1), m.roll.unshift({ id: `s${m.seq}`, at: now(), pic: x.pic, tags: x.tags, stars: x.stars, notes: [], posted: null, likes: 0, keep: false });
    if (typeof p.scene === "string") m.scene = { id: "dev", at: now(), pic: JSON.parse(p.scene) as Pic };
    if (typeof p.book === "string") Object.assign(m.book, JSON.parse(p.book));
    changed(a);
    const leaks = posts().filter((x) => x.leak >= 0 && !state.fix[x.id]).map((x) => ({ id: x.id, item: x.leak, leak: x.pic.items![x.leak], pid: x.pid }));
    return { ok: true, data: { truth: m.day.cases.map((c) => ({ id: c.id, kind: c.kind, truth: c.truth, shady: Boolean(c.shady) })), leaks, posts: posts().length, book: m.book, temper: typeof p.temper === "string" ? residentById.get(p.temper)?.temper : null } };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "photo" ? run(a, p) : (prevAct?.(a, name, p) ?? null));

  return {
    save() {
      if (!dirty) return;
      for (const [id, m] of Object.entries(state.me)) {
        if (!game.agents.has(id)) { delete state.me[id]; continue; }
        const old = now() - 4 * DAY;
        for (const k of Object.keys(m.likes)) if (m.likes[k]! < old && !k.startsWith("u")) delete m.likes[k];
        for (const k of Object.keys(m.looks)) if (m.looks[k]!.at < old) delete m.looks[k];
      }
      game.store.put("photo", "state", state);
      dirty = false;
    },
    /** Per le prove e le figure. */
    state, view, posts, gen, makeCase, profile,
  };
}
