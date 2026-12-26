// Da dove vengono le immagini: quarantasei corsie, e in ognuna una stazione nasce, trasmette per qualche settimana e poi smette.
// Nessuno stato: chiunque, in qualunque momento, trova le stesse stazioni e le stesse immagini. Regole: shared/slow.ts.
import {
  FLAW_IDS, FRAME_IDS, GROUND_IDS, FIGURE_IDS, KINDS, LINES, MODE_IDS, TOPIC_IDS, airingsOn, at, clamp, dayOf, frac, mark, themesOf, DAY, TURNS,
  type Airing, type FlawId, type FrameId, type Grade, type KindId, type ModeId, type RuleId, type Shot, type StId, type Station, type Subject, type ThemeId, type TopicId,
} from "../shared/slow.ts";
import { hourAtLon, lonOf } from "../shared/air.ts";
import { sunOver } from "../shared/orbit.ts";
import { DISHES, SPECIES, type Pet, type Pic, type SetId, type MainId, type Species } from "../shared/photo.ts";
import { shopsOf } from "../shared/shops.ts";
import { airAt, placeOf } from "./air-gen.ts";
import { RESIDENTS, TOWNS, localDay, residentById, townByName, type Resident, type Town } from "./crowd-gen.ts";
import { petOf, seenAs, streetPic, tablePic } from "./photo-gen.ts";
import { netsAt } from "./numbers-gen.ts";

/** Chi occupa ogni corsia: i radioamatori sono i più, gli altri hanno pochi posti e li tengono. */
const PLAN: KindId[] = [...Array<KindId>(17).fill("radio"), "faro", "faro", "polo", "nave", "nave", "ripetitore", "ripetitore", "ripetitore", "scuola", "scuola", "telefoto", "telefoto", "belvedere", "osservatorio", "osservatorio", "gatti", "gatti", "parati", "burlone", "burlone", "disturbo", "spedizione", "macchina", "macchina", "ignota", "ignota", "ignota", "ignota", "ignota"];
export const LANES = PLAN.length;
/** Le prime tre corsie senza nominativo hanno un compito; le altre no. */
const ODD0 = LANES - 5;
const ODDS = ["finestra", "eco", "pagina", "muta", "muta"] as const;
const from = <T>(l: readonly T[], s: string): T => l[mark(s) % l.length]!;
const WORDS = "LUCCIOLA|TRAMOGGIA|BRICIOLA|SEMAFORO|CIPOLLA|MERIGGIO|TOMBOLA|GRONDAIA|ZUCCHERO|PAPAVERO|LANTERNA|CALAMITA|TARTUFO|CERNIERA|GINEPRO|MOLLETTA|NOCCIOLA|PERISCOPIO|RUGIADA|SCALOGNO|TEGAMINO|USIGNOLO|VENTOLA|BUSSOLA|CARRUBA|DAMIGIANA|FRITTATA|GIRASOLE|LAMPONE|MANOPOLA|OROLOGIO|PANTOFOLA|QUADERNO|RAMOLACCIO|STOPPINO|TRIFOGLIO|VALIGIA|ZANZARA|ALBICOCCA|BARATTOLO|CANDELA|DOMINO|FALENA|GOMITOLO|LIBELLULA|MERLUZZO|ORTICA|PENTOLA|RISAIA|SPILLO".split("|");
const RULE_MIX: RuleId[] = ["ogni", "ogni", "ogni", "feriali", "festivi", "lumeve", "magisa", "alterni", "alterni", "pari", "dispari", "terzo", "quinto", "luna"];
const EASY: ModeId[] = ["cartolina", "cartolina", "marinaio", "brughiera", "fiume", "valzer", "lampo", "treccia"], HARD: ModeId[] = ["velluto", "eterno", "ragnatela", "vetrata", "carbone"];
const MODE_FOR: Partial<Record<KindId, ModeId[]>> = { polo: ["treccia", "ragnatela"], nave: ["marinaio"], telefoto: ["carbone"], belvedere: ["velluto"], osservatorio: ["eterno"], parati: MODE_IDS, spedizione: ["ragnatela", "lampo"], macchina: ["lampo"], ignota: HARD };
const FRAME_FOR: Partial<Record<KindId, FrameId[]>> = { telefoto: ["giornale", "nuda"], belvedere: ["oblo", "stelle"], nave: ["corda", "onde"], scuola: ["quaderno", "nastro"], osservatorio: ["telaio", "stelle"], parati: ["scacchi", "riga"], macchina: ["nuda", "circuito"], polo: ["neve", "banda"], ignota: ["nuda"] };
const SPOT: Partial<Record<KindId, [number, number][]>> = { polo: [[-74, 122], [-70, -9]], nave: [[12, -38], [-18, 78], [31, -152], [-41, 21]], belvedere: [[24, 60], [-10, -100]], spedizione: [[-6, -66], [3, 113], [2, 22]] };
const SEA = new Set(["Lisbona", "Dublino", "Dakar", "Casablanca", "Sydney", "Perth", "Auckland", "Vancouver", "Miami", "L'Avana", "Rio de Janeiro", "Accra", "Mumbai", "Osaka", "Stoccolma", "Helsinki"]);

function gradeOf(kind: KindId, flaw: FlawId, mode: ModeId, rule: RuleId, twin: boolean): Grade {
  let q = { radio: 0, faro: 1, polo: 3, nave: 2, ripetitore: 0, scuola: 1, telefoto: 2, belvedere: 3, osservatorio: 2, gatti: 1, parati: 1, burlone: 2, disturbo: 2, spedizione: 4, macchina: 3, ignota: 5 }[kind];
  if (HARD.includes(mode)) q += 1; if (["luna", "quinto", "terzo"].includes(rule)) q += 1; if (flaw === "niente" || flaw === "specchio") q += 1; if (twin) q += 1;
  return clamp(1 + Math.floor(q * 0.8), 1, 5) as Grade;
}
function make(lane: number, g: number, born: number, dies: number): Station {
  const id = `q${lane}.${g}`, kind = PLAN[lane]!, odd = lane >= ODD0 ? ODDS[lane - ODD0]! : null, r = (k: string) => frac(`${id}:${k}`);
  const who: Resident | null = ["radio", "gatti", "burlone", "scuola"].includes(kind) ? from(RESIDENTS.filter((x) => !x.id.startsWith("l0")), `${id}:chi`) : null, far = SPOT[kind];
  const town: Town | null = far || odd === "eco" || odd === "finestra" ? null : who ? townByName.get(who.city)! : kind === "faro" ? from(TOWNS.filter((t) => SEA.has(t.city)), `${id}:luogo`) : from(TOWNS, `${id}:luogo`);
  const [lat, lon] = town ? [town.lat, lonOf(town.x)] : far ? from(far, `${id}:mare`) : [r("lat") * 100 - 45, r("lon") * 360 - 180];
  const rule = kind === "faro" || kind === "macchina" || odd ? "ogni" as const : from(RULE_MIX, `${id}:regola`), many = rule === "ogni" ? 9 : ["festivi", "terzo", "luna"].includes(rule) ? 15 : 12, turns: number[] = [];
  for (let i = 0; turns.length < many && i < 80; i += 1) { const t = mark(`${id}:turno:${i}`) % TURNS; if (turns.every((x) => Math.abs(x - t) > 1)) turns.push(t); }
  const mode = from(MODE_FOR[kind] ?? (r("lusso") < 0.16 ? HARD : EASY), `${id}:formato`), frame = from(FRAME_FOR[kind] ?? FRAME_IDS.filter((f) => !["finestra", "oblo", "giornale"].includes(f)), `${id}:cornice`);
  let flaw = from(FLAW_IDS, `${id}:difetto`); if (kind === "macchina") flaw = from(["stanco", "bruciato", "mosca", "polvere"] as const, `${id}:difetto`); if (kind === "telefoto") flaw = from(["duro", "piega", "timbro", "griglia"] as const, `${id}:difetto`); if (odd === "finestra") flaw = "niente";
  // il burlone e chi non ha nominativo, qualche volta, sono la seconda stazione di qualcuno che conosci già
  const pair = (kind === "burlone" || odd === "muta" || kind === "disturbo") && r("doppio") < 0.6 ? laneAt(mark(`${id}:gemella`) % 17, born + DAY) : null, sign = r("verso") < 0.5 ? -1 : 1;
  return { id, seed: mark(id), call: odd ? "" : `${from(WORDS, `${id}:nome`)} ${10 + (mark(`${id}:numero`) % 89)}`, kind, odd, grade: odd === "muta" ? 6 : odd ? 5 : gradeOf(kind, flaw, mode, rule, Boolean(pair)), mode, born, dies, city: town?.city ?? null, lat, lon, kw: KINDS[kind].kw * (0.8 + r("kw") * 0.5), rule, p: mark(`${id}:p`) % 10, turns: turns.sort((a, b) => a - b), khz: Math.round((4200 + r("khz") * 12_600) / 5) * 5, meet: !odd && !["telefoto", "macchina"].includes(kind) && r("ritrovo") < 0.62, frame, flaw, slant: pair ? pair.slant : Math.round(sign * (0.14 + r("storta") * 0.72) * 1000) / 1000, taste: kind === "gatti" ? "gatti" : from(TOPIC_IDS, `${id}:gusto`), pid: who?.id ?? null, twin: pair?.id ?? null };
}
const memo = new Map<string, Station>();
const lifeOf = (lane: number) => { const span = lane >= ODD0 && lane < ODD0 + 3 ? 90 : Math.round(24 + frac(`slow:${lane}`) * 60); return { span, shift: Math.floor(frac(`slow:fase:${lane}`) * span) }; };
export function laneAt(lane: number, ms: number): Station {
  const { span, shift } = lifeOf(lane), g = Math.floor((dayOf(ms) + shift) / span), id = `q${lane}.${g}`; let s = memo.get(id);
  if (!s) { const born = (g * span - shift) * DAY; s = make(lane, g, born, born + span * DAY); if (memo.size > 4000) memo.clear(); memo.set(id, s); }
  return s;
}
export const stationsAt = (ms: number): Station[] => Array.from({ length: LANES }, (_, i) => laneAt(i, ms));
export function stationById(id: string): Station | null { const q = /^q(\d{1,2})\.(\d{1,6})$/.exec(id); if (!q) return null; const lane = Number(q[1]), g = Number(q[2]); if (lane >= LANES) return null; const { span, shift } = lifeOf(lane); return laneAt(lane, (g * span - shift) * DAY + 1000); }
const night = (s: Station, ms: number) => sunOver(s.lat, s.lon, ms) < 3;
const days = new Map<number, Airing[]>();
export function dayAirings(day: number): Airing[] { let l = days.get(day); if (!l) { l = stationsAt(day * DAY + DAY / 2).flatMap((s) => airingsOn(s, day, night)); if (days.size > 40) days.clear(); days.set(day, l); } return l; }

// ------------------------------------------------------------------ che cosa mostrano
const TABLE: SetId[] = ["scrivania", "cucina", "comodino", "banco", "balcone", "tavolino", "divano", "davanzale"];
const TECH: MainId[] = ["codice", "saldatore", "radio", "tele", "vinile", "microfono", "macchina", "linea", "ansi"], IDLE: MainId[] = ["libro", "scacchi", "cactus", "orchidea", "basilico", "carte", "vinile", "tele"];
const skyThen = (t: Town, ms: number) => airAt(placeOf(t), ms).w;
export const hourOf = (t: Town, ms: number) => Math.floor(hourAtLon(lonOf(t.x), ms) * 4) / 4;
const NEAR = (t: Town, z: string, n: number) => RESIDENTS.filter((r) => r.city === t.city).sort((a, b) => frac(`${z}:${a.id}`) - frac(`${z}:${b.id}`)).slice(0, n);
const petFrom = (z: string, cats: boolean): Pet => { const sp = cats ? "gatto" as const : from(["cane", "cane", "cane", "pappagallo", "tartaruga", "pesce", "criceto", "coniglio", "iguana"] as Species[], `${z}:sp`); return { ...petOf(z), sp, coat: mark(`${z}:mantello`) % SPECIES[sp].coats.length }; };
const tema = (id: ThemeId, z: string): Subject => ({ k: "tema", id, hue: mark(`${z}:tinta`) % 6, seed: mark(`${z}:seme`) % 9973 });
const foto = (pic: Pic): Subject => ({ k: "foto", pic });
export const signFrom = (z: string, figure = from(FIGURE_IDS, `${z}:figura`)): Subject => ({ k: "cartello", sign: { ground: from(GROUND_IDS, `${z}:fondo`), figure, line: mark(`${z}:riga`) % LINES.length, hue: mark(`${z}:tinta`) % 6 } });
/** Un'immagine su un certo argomento, scattata adesso in una certa città da chi ci abita. */
export function subjectOn(topic: TopicId, town: Town, ms: number, z: string, who: Resident | null): Subject {
  const h = hourOf(town, ms), day = localDay(town.x, ms), w = skyThen(town, ms), set = from(TABLE, `${z}:piano`), table = (main: MainId, s = set) => tablePic(town.city, h, day, w, z, s, main, frac(`${z}:scordato`) < 0.07 ? from(["pass", "tess", "imbarco", "busta", "turni", "atto"] as const, `${z}:che`) : null);
  if (topic === "gatti" || topic === "animali") return foto({ ...table("bestia", from(["divano", "davanzale", "letto", "scrivania", "balcone"] as SetId[], `${z}:cuccia`)), pet: petFrom(z, topic === "gatti"), pose: mark(`${z}:posa`) % 3 });
  if (topic === "cibo") return foto(table(from(DISHES, `${z}:piatto`), from(["cucina", "tavolino", "balcone"] as SetId[], `${z}:piano`)));
  if (topic === "macchine") return foto(table(from(TECH, `${z}:cosa`), from(["scrivania", "banco"] as SetId[], `${z}:piano`)));
  if (topic === "cielo") return foto({ ...streetPic(town.city, h, day, w, z, []), k: "cielo", x: mark(`${z}:x`) % 240, seed: mark(`tetto:${town.city}`) % 9973 });
  if (topic === "persone") { const l = shopsOf(town.city), shop = from(l, `${z}:bottega`); return foto({ ...streetPic(town.city, h, day, w, z, []), k: "bottega", shop, x: 40, y: 0, who: NEAR(town, z, 3).map((r) => seenAs(r, "bar")) }); }
  if (topic === "citta") return foto(streetPic(town.city, h, day, w, z, (who && frac(`${z}:c'è`) < 0.6 ? [who, ...NEAR(town, z, 2)] : NEAR(town, z, 3)).filter((r, i, l) => l.findIndex((q) => q.id === r.id) === i).map((r) => seenAs(r, "strada"))));
  if (topic === "disegni") return frac(`${z}:foglio`) < 0.5 ? tema(from(themesOf("scuola"), z), z) : foto(table(from(IDLE, `${z}:cosa`)));
  if (topic === "mare") return tema(from(["tramonto_mare", "delfini", "isola", "balena"] as ThemeId[], z), z); if (topic === "spazio") return tema(from(["luna", "saturno", "cometa", "eclissi"] as ThemeId[], z), z);
  return signFrom(z);
}
/** Il pezzo rifatto: abbastanza grande da trovarlo, mai sul bordo. */
const patchFor = (z: string) => { const w = 40 + (mark(`${z}:pw`) % 34), h = 32 + (mark(`${z}:ph`) % 24); return { x: 24 + (mark(`${z}:px`) % (192 - w)), y: 22 + (mark(`${z}:py`) % (116 - h)), w, h }; };
export const pageNet = (day: number) => { const l = netsAt(day * DAY).filter((n) => n.key === "blocco"); return l.length ? l[Math.floor(day / 3) % l.length]! : null; };
/** L'immagine di una stazione a un appuntamento. `deep` evita che un ripetitore ripeta sé stesso. */
export function shotOf(s: Station, day: number, k: number, deep = 0): Shot {
  const z = `${s.id}:${day}:${k}`, ms = at(day, s.turns[k] ?? 0) + 5 * 60_000, r = (x: string) => frac(`${z}:${x}`), town = s.city ? townByName.get(s.city)! : null, who = s.pid ? residentById.get(s.pid) ?? null : null;
  const out = (subj: Subject, more: Partial<Shot> = {}): Shot => ({ s: subj, frame: r("altra") < 0.12 && !s.odd ? from(["nuda", "riga", "bianca", "banda", "pellicola", "rombi", "fiori"] as const, `${z}:c`) : s.frame, head: s.call, flaw: s.flaw, gen: 0, patch: r("rifatto") < (s.kind === "burlone" ? 0.75 : 0.03) ? patchFor(z) : null, under: r("sotto") < (s.odd === "muta" ? 0.45 : s.kind === "burlone" ? 0.18 : 0.05) ? { t: from(["gatto_neve", "drago_dis", "saturno", "tenda", "cerchio", "pinguini", "cometa", "occhi", "balena", "casa_dis"] as ThemeId[], `${z}:u`), ch: (mark(`${z}:ch`) % 3) as 0 | 1 | 2 } : null, seed: mark(z) % 99_991, ...more });
  const step = (n: number) => (day * s.turns.length + k) % n;
  // chi manda sempre le stesse cose, ogni tanto gira la macchina verso la finestra: è l'unico modo di capire dov'è
  if (town && ["scuola", "telefoto", "osservatorio", "gatti"].includes(s.kind) && r("finestra") < 0.2) return out(subjectOn(s.kind === "osservatorio" ? "cielo" : "citta", town, ms, z, null));
  switch (s.kind) {
    case "polo": case "nave": case "scuola": case "telefoto": case "belvedere": case "osservatorio": case "spedizione": {
      const l = themesOf(({ polo: "polo", nave: "mare", scuola: "scuola", telefoto: "stampa", belvedere: "orbita", osservatorio: "stelle", spedizione: "erba" } as const)[s.kind]); return out(tema(l[(step(l.length) + s.seed) % l.length]!, z));
    }
    case "parati": { const l = themesOf("prova"); return out(tema(l[step(l.length)]!, z)); }
    case "gatti": return out(subjectOn("gatti", town!, ms, z, who));
    case "faro": return out(r("che") < 0.75 ? subjectOn("cielo", town!, ms, z, null) : subjectOn("mare", town!, ms, z, null));
    case "macchina": return out(subjectOn("citta", town!, ms, z, null), { frame: "nuda" });
    case "ripetitore": {
      if (deep < 3) { const l = dayAirings(day).filter((x) => x.turn < (s.turns[k] ?? 0) && x.st !== s.id && !stationById(x.st)?.odd), x = l.length ? from(l.slice(-8), `${z}:sentita`) : null; if (x) { const q = shotOf(stationById(x.st)!, x.day, x.k, deep + 1); return { ...q, gen: Math.min(3, q.gen + 1 + (r("ancora") < 0.3 ? 1 : r("ancora") < 0.45 ? 2 : 0)) }; } }
      return out(tema("attendere", z), { gen: 1 });
    }
    case "disturbo": return out(r("che") < 0.5 ? signFrom(z) : tema(from(themesOf("prova"), z), z), { flaw: from(["eco", "tremolio", "salto", "coda"] as const, z) });
    case "ignota": {
      if (s.odd === "finestra") { const t = from(TOWNS, `${s.id}:${day}:${Math.floor(k / 2)}:dove`), base = subjectOn("cielo", t, ms, z, null); if (base.k === "foto") base.pic = { ...base.pic, w: skyThen(t, ms + 3 * DAY) }; return out(base, { frame: "finestra", patch: null, under: null }); }
      if (s.odd === "pagina") { const n = pageNet(day), i = mark(`${z}:pezzo`) % 3; return out({ k: "pagina", groups: Array.from({ length: 12 }, (_, j) => String(mark(`${n?.id ?? "x"}:${i}:${j}`) % 100_000).padStart(5, "0")) }, { frame: "nuda", patch: null, under: null }); }
      if (s.odd === "eco") return out(tema("attendere", z), { patch: null, under: null });
      return out(subjectOn(from(["strani", "citta", "cielo", "persone"] as TopicId[], `${z}:che`), town!, ms, z, null));
    }
  }
  return out(subjectOn(r("gusto") < 0.6 ? s.taste : from(TOPIC_IDS, `${z}:altro`), town!, ms, z, who));
}
/** Quale pezzo di pagina, e di quale rete. */
export const pieceOf = (s: Station, day: number, k: number) => ({ net: pageNet(day)?.id ?? null, i: mark(`${s.id}:${day}:${k}:pezzo`) % 3 });
export { FIGURE_IDS as FIGS, type StId };
