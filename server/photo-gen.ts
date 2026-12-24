// Istantanee: come nasce una foto. Ognuno fotografa quello che sta facendo davvero: la giornata viene da server/crowd-gen.ts,
// quindi chi è di guardia fotografa un corridoio vuoto, chi è in treno il paesaggio, chi cucina il proprio piatto. Tutto
// dipende solo dalla persona e dal giorno: la stessa foto, per tutti e ogni volta.
import type { Resident, Town } from "./crowd-gen.ts";
import { RESIDENTS, atLocal, hash, residentById, roll, townByName, weatherOf } from "./crowd-gen.ts";
import type { NodeDoc } from "./game.ts";
import { SIGN } from "./crowd.ts";
import { deptOf } from "./place-text.ts";
import { HASH, PET_NAMES, REPLIES, SAYS, SAYS_PART, SAYS_SKY, SHOOTS, SKY_TAG, type Shoot } from "./photo-text.ts";
import { ACTS, type Slot, type Weather } from "../shared/crowd.ts";
import { COLLARS, DISHES, LEAK_IDS, SPECIES, TWIN, partOf, type ItemId, type LeakId, type MainId, type Pet, type Pic, type Seen, type SetId, type Species } from "../shared/photo.ts";
import type { DeptId } from "../shared/places.ts";
import { isOpen, shopsOf, type ShopKind } from "../shared/shops.ts";
import { LINES, SHEET, legMs, nearLand, span, type Land, type Style } from "../shared/travel.ts";

export const of = <T>(a: readonly T[], s: string): T => a[Math.floor(roll(s) * a.length)]!;
export const mixed = <T>(a: readonly T[], s: string): T[] => a.map((x, i) => ({ x, k: roll(`${s}:${i}`) })).sort((p, q) => p.k - q.k).map((p) => p.x);
export type Post = { id: string; pid: string; at: number; act: string; city: string; text: string; tags: string[]; pic: Pic; leak: number; pop: number; says: { pid: string; text: string; at: number }[] };
export type World = {
  agenda: (r: Resident, day: number) => Slot[]; townOf: (r: Resident) => Town; jobOf: (r: Resident) => string | null; node: (id: string) => NodeDoc | undefined; jailed: (r: Resident) => boolean; ties: (id: string) => { id: string; tie: string }[];
};

const DULL: Record<string, number> = { strada: 0.3, giro: 0.35, irc: 0.45, bbs: 0.6, pranzo: 0.8, cena: 0.8, sveglia: 0.7, lavoro: 1.6, bar: 1.6, foto: 2.5, corsa: 1.4, trasferta: 1.6, viaggio: 1.6 };
const HARMLESS: ItemId[] = ["tazza", "penna", "occhiali", "chiavi", "quaderno", "candela", "mela", "dadi", "sveglia", "cuffie", "floppy", "cassetta", "monete", "forbici", "gru", "cacciavite", "calcolatrice", "cornice", "fiore", "fiammiferi", "gomitolo", "orsetto", "conchiglia", "cioccolata"];
const FITS: Partial<Record<SetId, ItemId[]>> = {
  scrivania: ["tazza", "penna", "floppy", "quaderno", "calcolatrice", "cuffie", "gru", "cassetta", "cornice", "occhiali", "cioccolata", "forbici"], cucina: ["tazza", "mela", "candela", "fiammiferi", "fiore", "chiavi", "monete", "cioccolata", "forbici"], comodino: ["sveglia", "occhiali", "candela", "cornice", "orsetto", "tazza", "fiammiferi", "cassetta"],
  banco: ["cacciavite", "forbici", "tazza", "cassetta", "penna", "occhiali", "monete", "floppy", "quaderno"], balcone: ["tazza", "conchiglia", "forbici", "occhiali", "fiore", "gru", "chiavi"], tavolino: ["tazza", "monete", "fiammiferi", "chiavi", "penna", "occhiali", "dadi", "fiore", "quaderno"], divano: ["orsetto", "gomitolo", "cuffie", "cioccolata", "occhiali", "tazza", "cassetta"],
  davanzale: ["conchiglia", "gru", "fiore", "tazza", "candela", "cornice", "chiavi"], letto: ["chiavi", "occhiali", "cuffie", "orsetto", "quaderno", "sveglia", "gomitolo"],
};
/** Chi ha davvero un animale in casa. */
export const keepsPet = (r: Resident) => r.hobbies.includes("gatto") || r.hobbies.includes("cane") || roll(`has:${r.id}`) < 0.4;
export const petOf = (id: string): Pet => {
  const sp = of<Species>(["gatto", "gatto", "gatto", "gatto", "cane", "cane", "cane", "pappagallo", "tartaruga", "pesce", "criceto", "coniglio", "iguana"], `ps:${id}`);
  const r = residentById.get(id);
  const sort: Species = r?.hobbies.includes("gatto") ? "gatto" : r?.hobbies.includes("cane") ? "cane" : sp;
  return { sp: sort, coat: hash(`pc:${id}`) % SPECIES[sort].coats.length, name: of(PET_NAMES, `pn:${id}`), collar: hash(`pk:${id}`) % COLLARS.length };
};
const blankPic = (k: Pic["k"], city: string, h: number, day: number, w: Weather, t: number): Pic => ({ k, city, h, day, w, t, x: 0, y: 0, z: 1, who: [] });
export const signsOf = (city: string) => townByName.get(city)!.nodes.slice(0, 3).map((n) => SIGN[n.kind] ?? "uff");
const seen = (r: Resident, act: string): Seen => ({ id: r.id, face: { id: r.id, sex: r.sex }, act: ACTS[act]?.label ?? act });
export const seenAs = seen;

/** La strada di una città a una certa ora, con dentro chi si vuole. */
export function streetPic(city: string, h: number, day: number, w: Weather, s: string, who: Seen[]): Pic {
  return { ...blankPic("strada", city, h, day, w, 1000 + (hash(`t:${s}`) % 9_000_000)), x: Math.floor(roll(`x:${s}`) * 240), who, signs: signsOf(city), up: h < 6 ? 1 : h < 8 || h > 23 ? 3 : 4 };
}
/** Un tavolo con un soggetto e quattro o cinque cose intorno; forse una di troppo, o la sua gemella innocua. */
export function tablePic(city: string, h: number, day: number, w: Weather, s: string, set: SetId, main: MainId, leak: LeakId | null): Pic {
  const n = 4 + (hash(`n:${s}`) % 2);
  const items: ItemId[] = mixed(FITS[set] ?? HARMLESS, `it:${s}`).slice(0, n);
  const twins = mixed(LEAK_IDS, `tw:${s}`).map((x) => TWIN[x]);
  // le gemelle innocue compaiono spesso: chi vede un foglietto giallo non sa ancora niente
  if (leak) items[hash(`lk:${s}`) % n] = leak;
  if (roll(`t1:${s}`) < 0.7) { const i = hash(`t1i:${s}`) % n; const q = twins.find((x) => x !== (leak ? TWIN[leak] : null) || roll(`same:${s}`) < 0.5)!; if (items[i] !== leak) items[i] = q; }
  return { ...blankPic("tavolo", city, h, day, w, hash(`t:${s}`) % 100_000), set, main, items, seed: hash(`sd:${s}`) % 9973 };
}
const dist = (a: string, b: string) => span(townByName.get(a)!, townByName.get(b)!);
function ridePic(slot: Slot, city: string, h: number, day: number, w: Weather, s: string): Pic {
  const line = LINES.find((l) => l.name === slot.place && l.stops.includes(city));
  const near = line ? [line.stops.indexOf(city) - 1, line.stops.indexOf(city) + 1].map((i) => line.stops[i]).filter((x): x is string => Boolean(x)) : [];
  const to = near.length ? of(near, `to:${s}`) : of([...townByName.values()].filter((t) => t.city !== city && dist(city, t.city) < 90 && dist(city, t.city) > 6), `to:${s}`).city;
  const i = line ? Math.min(line.stops.indexOf(city), line.stops.indexOf(to)) : -1;
  const kind = line?.kind ?? "aereo";
  const style: Style = line?.style ?? (dist(city, to) < 24 ? "elica" : "jet");
  const lands: Land[] = line ? line.legs[i]! : [nearLand(city), "mare", nearLand(to)];
  const ms = legMs(kind, dist(city, to), SHEET[style].pace);
  const [a, b] = [townByName.get(city)!, townByName.get(to)!];
  const pic = blankPic("finestrino", city, h, day, w, Math.floor(ms * (0.25 + roll(`f:${s}`) * 0.5)));
  return { ...pic, x: 60 + Math.floor(roll(`x:${s}`) * 120), y: 44, who: [], ride: { kind, style, cls: roll(`cl:${s}`) < 0.3 ? "prima" : "seconda", line: line?.id ?? `volo:${to}`, seed: hash(`rs:${s}`) % 9973, leg: { from: city, to, dep: 0, arr: ms, lands: i >= 0 && line!.stops.indexOf(to) < line!.stops.indexOf(city) ? [...lands].reverse() : lands, x0: a.x, x1: b.x, sky: w, sky1: w } } };
}
const SHOP_ACT: Record<string, ShopKind[]> = { pranzo: ["cafe", "pane", "bar"], spesa: ["frutta", "pane", "fiori"], bar: ["bar"], giochi: ["giochi"], incontro: ["cafe", "bar"], ritrovo: ["bar", "cafe"], questura: ["cafe"] };
const SHOP_TRADE: Record<string, ShopKind[]> = { bar: ["bar", "cafe"], chef: ["pane", "cafe"], dj: ["dischi", "bar"], farmacia: ["farmacia"], elettronica: ["tv", "video"], estetista: ["moda", "barbiere"], musicista: ["dischi", "bar"], archivista: ["libri"], docente: ["libri"], fotoreporter: ["foto"] };

export function makePosts(wd: World) {
  const cache = new Map<string, Post[]>();
  const slotAt = (r: Resident, day: number, h: number) => { const l = wd.agenda(r, day); return l.find((s) => h >= s.from && h < s.to) ?? l.at(-1)!; };
  const cast = (city: string, day: number, h: number, not: string, n: number, s: string): Seen[] =>
    mixed(RESIDENTS.filter((x) => x.id !== not && wd.townOf(x).city === city), `ca:${s}`).map((x) => ({ x, q: slotAt(x, day, h) })).filter(({ q }) => ACTS[q.act]?.at === "fuori" && !["viaggio", "trasferta", "cella"].includes(q.act)).slice(0, n).map(({ x, q }) => seen(x, q.act));
  function picFor(r: Resident, slot: Slot, day: number, h: number, w: Weather, s: string): { pic: Pic; act: string; friend: Resident | null } | null {
    const city = wd.townOf(r).city;
    const job = wd.jobOf(r);
    const node = job ? wd.node(job) : undefined;
    const table = (x: Extract<Shoot, { on: "tavolo" }>, act = slot.act) => {
      const leaks: LeakId[] = node ? ["pass", "tess", "atto", "carta", "busta", "imbarco", ...(slot.act === "ronda" || /guardia|custode/.test(r.trade.id) ? (["turni", "turni", "turni"] as const) : [])] : ["carta", "busta", "imbarco"];
      const leak = roll(`le:${s}`) < 0.17 ? of(leaks, `lw:${s}`) : null;
      return { pic: tablePic(city, h, day, w, s, of(x.set, `se:${s}`), of(x.main, `ma:${s}`), leak), act, friend: null };
    };
    const keeps = keepsPet(r);
    // chi ha un animale in casa finisce per fotografare quello, qualunque cosa stesse facendo
    const how: Shoot = keeps && ACTS[slot.act]?.at === "casa" && roll(`zz:${s}`) < 0.2 ? { on: "bestia" } : of(SHOOTS[slot.act] ?? SHOOTS.strada!, `ho:${s}`);
    if (how.on === "tavolo") return table(how);
    if (how.on === "strada") return { pic: streetPic(city, h, day, w, s, cast(city, day, h, r.id, 4, s)), act: slot.act, friend: null };
    if (how.on === "altrove") return townByName.has(slot.place ?? "") ? { pic: streetPic(slot.place!, h, day, weatherOf(townByName.get(slot.place!)!, day, h), s, cast(slot.place!, day, h, r.id, 3, s)), act: slot.act, friend: null } : null;
    if (how.on === "finestrino") return { pic: ridePic(slot, city, h, day, w, s), act: slot.act, friend: null };
    if (how.on === "cielo") return { pic: { ...blankPic("cielo", city, h, day, w, hash(`t:${s}`) % 100_000), x: Math.floor(roll(`x:${s}`) * 240), seed: hash(`sd:${s}`) % 9973 }, act: "cielo", friend: null };
    if (how.on === "bestia") {
      const pet = petOf(r.id);
      return { pic: { ...tablePic(city, h, day, w, s, of<SetId>(["divano", "davanzale", "letto", "cucina"], `se:${s}`), "bestia", null), pet, pose: hash(`po:${s}`) % 4 }, act: slot.act === "gatto" && pet.sp === "gatto" ? "gatto" : slot.act === "cane" && pet.sp === "cane" ? "cane" : "bestia", friend: null };
    }
    if (how.on === "tessere") {
      const f = (slot.with ? RESIDENTS.find((x) => x.name === slot.with) : null) ?? residentById.get(of(wd.ties(r.id).filter((x) => x.tie !== "vecchi conti").concat({ id: "", tie: "" }), `fr:${s}`).id) ?? null;
      const o = f ?? of(RESIDENTS.filter((x) => x.id !== r.id && wd.townOf(x).city === city), `fo:${s}`);
      return { pic: { ...blankPic("tessere", city, h, day, w, 0), who: [seen(r, slot.act), seen(o, slot.act)], seed: hash(`sd:${s}`) % 9973 }, act: slot.act, friend: o };
    }
    // al lavoro, o in una bottega: la stanza è quella vera
    if (how.on === "lavoro") {
      const d = node && deptOf(node);
      if (d) return { pic: { ...blankPic("stanza", city, h, day, w, hash(`t:${s}`) % 1_000_000), dept: d.id as DeptId, lit: slot.act !== "ronda" && h >= 6.5 && h < 21, who: RESIDENTS.filter((x) => x.id !== r.id && wd.jobOf(x) === job).slice(0, 3).map((x) => seen(x, "lavoro")) }, act: slot.act, friend: null };
    }
    const kinds = (how.on === "lavoro" ? SHOP_TRADE[r.trade.id] : SHOP_ACT[slot.act]) ?? [];
    const k = kinds.find((x) => shopsOf(city).includes(x) && isOpen(x, h));
    if (!k) return how.on === "lavoro" ? { pic: streetPic(city, h, day, w, s, cast(city, day, h, r.id, 4, s)), act: "giro", friend: null } : table({ on: "tavolo", set: ["tavolino"], main: ["caffe", "panino"] }, slot.act);
    return { pic: { ...blankPic("bottega", city, h, day, w, hash(`t:${s}`) % 1_000_000), shop: k, who: cast(city, day, h, r.id, 3, s) }, act: slot.act, friend: null };
  }
  const topic = (p: Pic): string[] => {
    const l = p.k === "tavolo" ? (p.main === "bestia" ? "bestia" : DISHES.includes(p.main!) || ["colazione", "pancake", "caffe"].includes(p.main!) ? "cibo" : ["linea", "codice", "ansi", "modulo"].includes(p.main!) ? "schermo" : "tavolo") : p.k;
    return REPLIES[l] ?? REPLIES["*"]!;
  };
  /** Chi scrive qualcosa sotto: gli amici, e chi ha la stessa passione. Solo se a quell'ora è in piedi. */
  function saysFor(id: string, pic: Pic, at: number, about: Resident | null, base: Resident[], most: number): Post["says"] {
    const pool = [...new Set([...base, ...mixed(RESIDENTS.filter((x) => x !== about && (!about || x.hobbies.some((h) => about.hobbies.includes(h)))), `sp:${id}`).slice(0, 3)])];
    const used = new Set<string>();
    const out: Post["says"] = [];
    for (const [i, x] of pool.entries()) {
      if (out.length >= most || roll(`sy:${id}:${i}`) > 0.5) continue;
      const when = at + (3 + roll(`sw:${id}:${i}`) ** 1.6 * 300) * 60_000;
      const t = wd.townOf(x);
      const loc = when - atLocal(t.x, 0, 0);
      const d = Math.floor(loc / 86400_000);
      if (slotAt(x, d, (loc - d * 86400_000) / 3600_000).act === "dorme") continue;
      const text = of(roll(`sg:${id}:${i}`) < 0.62 ? topic(pic) : REPLIES["*"]!, `st:${id}:${i}`);
      if (used.has(text)) continue;
      used.add(text);
      out.push({ pid: x.id, text, at: when });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  /** Le foto di una persona in un giorno. Una volta fatte restano quelle, qualunque cosa le succeda dopo. */
  function postsOf(r: Resident, day: number): Post[] {
    const key = `${r.id}.${day}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const out: Post[] = [];
    if (!wd.jailed(r)) {
      const slots = wd.agenda(r, day).filter((s) => s.act !== "dorme" && s.act !== "cella" && SHOOTS[s.act]);
      const love = 0.35 + r.net * 0.75 + (r.hobbies.includes("foto") ? 0.7 : 0) + (r.trade.id === "fotoreporter" ? 1 : 0);
      const n = Math.min(3, Math.floor(love + roll(`np:${key}`) * 0.95));
      // le cose di tutti i giorni si fotografano meno: altrimenti sarebbero tutte strade
      const chosen = slots.map((x, i) => ({ x, k: roll(`sl:${key}:${i}`) ** (1 / (DULL[x.act] ?? 1)) })).sort((p, q) => q.k - p.k).slice(0, n).map((q) => q.x).sort((a, b) => a.from - b.from);
      const town = wd.townOf(r);
      chosen.forEach((slot, i) => {
        const id = `${key}.${i}`;
        const h = Math.floor((slot.from + (slot.to - slot.from) * (0.15 + roll(`h:${id}`) * 0.7)) * 12) / 12;
        const where = slot.act === "trasferta" && townByName.has(slot.place ?? "") ? townByName.get(slot.place!)! : town;
        const w = weatherOf(where, day, h);
        const made = picFor(r, slot, day, h, w, id);
        if (!made) return;
        const { pic, act, friend } = made;
        const at = atLocal(town.x, day, h);
        const node = wd.jobOf(r) ? wd.node(wd.jobOf(r)!) : undefined;
        const base = SAYS[pic.k === "cielo" ? "cielo" : act] ?? SAYS.strada!;
        const lines = pic.k !== "strada" || act === "trasferta" || roll(`sk:${id}`) > 0.4 ? base : [...(SAYS_SKY[w] ?? []), ...SAYS_PART[partOf(h)]];
        // senza un amico nella foto si tolgono le frasi che lo nominano; se non ne resta nessuna, va bene una frase da strada
        const fit = friend ? lines : lines.filter((l) => !l.includes("{a}"));
        const text = of(fit.length ? fit : SAYS.strada!, `tx:${id}`).replaceAll("{c}", pic.city).replaceAll("{o}", node?.org ?? "il posto").replaceAll("{a}", friend?.name ?? "").replaceAll("{n}", (pic.pet ?? petOf(r.id)).name);
        const tags = [...new Set([of(HASH[pic.k === "cielo" ? "cielo" : act] ?? HASH.strada!, `ha:${id}`), ...(pic.k === "strada" || pic.k === "cielo" ? [SKY_TAG[w]] : [])].filter((x): x is string => Boolean(x)))];
        const pals = wd.ties(r.id).filter((x) => x.tie !== "vecchi conti").map((x) => residentById.get(x.id)!).filter((x) => x && x !== friend);
        out.push({ id, pid: r.id, at, act, city: pic.city, text, tags, pic, leak: (pic.items ?? []).findIndex((x) => (LEAK_IDS as string[]).includes(x)), pop: Math.round((6 + roll(`pop:${r.id}`) ** 2 * 150) * (0.6 + roll(`q:${id}`) * 0.9) * (pic.main === "bestia" ? 1.7 : pic.k === "tessere" ? 1.3 : 1)), says: saysFor(id, pic, at, r, pals, 4) });
      });
    }
    cache.set(key, out);
    if (cache.size > 3200) for (const k of cache.keys()) { if (cache.size <= 2200) break; cache.delete(k); }
    return out;
  }
  return { postsOf, saysFor, cast, slotAt };
}
/** Quanti cuori ha preso finora: tanti all'inizio, poi sempre meno. */
export const likesAt = (pop: number, age: number) => (age <= 0 ? 0 : Math.floor(pop * (1 - Math.exp(-age / (4.5 * 3600_000)))));
