// Le stazioni di numeri: come sono fatte, quando parlano, su che frequenza, e che strade ci sono per capirle.
// Le reti nascono in server/numbers-gen.ts; qui stanno le regole, che anche la pagina conosce. Le soluzioni restano sul server.
import type { Path } from "./hf.ts";
import { moonAt } from "./air.ts";

export const DAY = 86400_000;
/** Un turno: venti minuti, settantadue al giorno, a partire dalla mezzanotte universale. */
export const TURN = 20 * 60_000;
export const TURNS = 72;
export const dayOf = (ms: number) => Math.floor(ms / DAY);
export const turnOf = (ms: number) => Math.floor((ms % DAY) / TURN);
export const at = (day: number, turn: number) => day * DAY + turn * TURN;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const mark = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; };
export const frac = (s: string) => mark(s) / 4294967296;

// ------------------------------------------------------------------ com'è fatta una trasmissione
export type FormatId = "melodia" | "gruppi" | "doppio" | "conteggio" | "morse" | "ronzio" | "ibrido" | "parole";
/** `strip` è la striscia che si vede sul nastro: m melodia, s sigla, n conteggio, g gruppo, G gruppo ripetuto, r rintocco, z ronzio, d dati, p parola, f fine. */
export const FORMATS: Record<FormatId, { label: string; note: string; strip: string }> = {
  melodia: { label: "La sigla musicale", note: "Una melodia, il numero di chi ascolta, dei rintocchi, poi i gruppi.", strip: "mmssmmssrrggggggggggrrmm" },
  gruppi: { label: "Gruppo per gruppo", note: "Ogni gruppo detto due volte, prima di passare al successivo.", strip: "ssssssgGgGgGgGgGgGgGgGff" },
  doppio: { label: "Tutto da capo", note: "Il messaggio intero, una pausa, e poi un'altra volta uguale.", strip: "sssgggggggg...ggggggggff" },
  conteggio: { label: "Prima il conto", note: "Dice a chi parla e quanti gruppi saranno. In fondo lo ripete, per chi contava.", strip: "snsnsnggggggggggggsnsnff" },
  morse: { label: "Il tasto", note: "Nessuna voce: punti, linee, e una mano che si riconosce.", strip: "s.s.s.g.g.g.g.g.g.g.g.ff" },
  ronzio: { label: "Il ronzio", note: "Un suono fisso, giorno e notte. Ogni tanto smette, e qualcuno dice qualcosa.", strip: "zzzzzzzzzzsppnnzzzzzzzzz" },
  ibrido: { label: "Voce e dati", note: "Cinque cifre a voce, poi una raffica che sembra un modem in un secchio.", strip: "mgdddgdddgdddgdddgdddgff" },
  parole: { label: "Le parole", note: "Niente cifre: nomi, frutti, città, uno dopo l'altro, senza verbi.", strip: "ssspppppp.pppppp.ppppfff" },
};
export const FORMAT_IDS = Object.keys(FORMATS) as FormatId[];
export type VoiceId = "maestra" | "notaio" | "bimba" | "gelo" | "nonna" | "ferro" | "sussurro" | "tenore" | "stanca" | "radio" | "cantilena" | "doppia" | "fretta" | "sonno" | "lontana" | "mano" | "dado" | "coro";
/** hz: l'altezza; speed: cifre al secondo; robot: quanto è una macchina. */
export const VOICES: Record<VoiceId, { label: string; note: string; hz: number; speed: number; robot: number }> = {
  maestra: { label: "La maestra", note: "Scandisce, come se qualcuno stesse scrivendo in brutta.", hz: 205, speed: 1.3, robot: 0 }, notaio: { label: "Il timbro", note: "Ogni cifra è un atto ufficiale.", hz: 112, speed: 1.2, robot: 0 },
  bimba: { label: "La voce piccola", note: "Sembra una voce di bambina. È una macchina, accordata alta.", hz: 330, speed: 1.4, robot: 0.7 }, gelo: { label: "Gelo", note: "Nessuna esitazione. Nemmeno un respiro.", hz: 188, speed: 1.6, robot: 0.5 },
  nonna: { label: "La tombola", note: "Legge i numeri come alla tombola, e quasi li commenta.", hz: 176, speed: 1, robot: 0 }, ferro: { label: "Ferro", note: "Una macchina parlante con un dente rotto.", hz: 96, speed: 1.5, robot: 1 },
  sussurro: { label: "Il sussurro", note: "Qualcuno dorme nella stanza accanto.", hz: 150, speed: 1.2, robot: 0 }, tenore: { label: "Il tenore", note: "Avrebbe voluto cantare.", hz: 140, speed: 1.1, robot: 0 },
  stanca: { label: "Fine turno", note: "Sbadiglia fra un gruppo e l'altro.", hz: 126, speed: 0.95, robot: 0 }, radio: { label: "Dizione perfetta", note: "Una voce da giornale radio, senza giornale.", hz: 132, speed: 1.5, robot: 0 },
  cantilena: { label: "La cantilena", note: "Sale sulla terza cifra, scende sulla quinta. Sempre.", hz: 220, speed: 1.3, robot: 0.2 }, doppia: { label: "In due", note: "Due voci insieme, che non respirano insieme.", hz: 160, speed: 1.2, robot: 0.1 },
  fretta: { label: "Di corsa", note: "Ha lasciato qualcosa sul fuoco.", hz: 198, speed: 2, robot: 0 }, sonno: { label: "La ninna nanna", note: "Così piano che i numeri sembrano contare pecore.", hz: 170, speed: 0.85, robot: 0 },
  lontana: { label: "In fondo al corridoio", note: "Il microfono è in un'altra stanza.", hz: 145, speed: 1.2, robot: 0 }, mano: { label: "La mano", note: "Batte sul tasto, e zoppica sul sette.", hz: 640, speed: 1.6, robot: 0 },
  dado: { label: "Pezzi incollati", note: "Ogni cifra registrata in un giorno diverso.", hz: 152, speed: 1.3, robot: 0.4 }, coro: { label: "Il coro", note: "Forse tre persone, forse un'eco molto educata.", hz: 185, speed: 1.1, robot: 0.1 },
};
export const VOICE_IDS = Object.keys(VOICES) as VoiceId[];
/** La lettera viene prima del numero nella sigla del catalogo, come fanno davvero gli appassionati. */
export type LangId = "inglese" | "tedesco" | "russo" | "polacco" | "ceco" | "spagnolo" | "francese" | "italiano" | "portoghese" | "arabo" | "cinese" | "nessuna";
export const LANGS: Record<LangId, { label: string; letter: string }> = {
  inglese: { label: "inglese", letter: "E" }, tedesco: { label: "tedesco", letter: "G" }, russo: { label: "russo", letter: "S" }, polacco: { label: "polacco", letter: "S" }, ceco: { label: "ceco", letter: "S" }, spagnolo: { label: "spagnolo", letter: "V" }, francese: { label: "francese", letter: "V" },
  italiano: { label: "italiano", letter: "V" }, portoghese: { label: "portoghese", letter: "V" }, arabo: { label: "arabo", letter: "V" }, cinese: { label: "cinese", letter: "V" }, nessuna: { label: "nessuna lingua", letter: "M" },
};
export const LANG_IDS = Object.keys(LANGS) as LangId[];
export type ToolId = "carillon" | "organetto" | "flauto" | "campana" | "chitarra" | "sega" | "telefono" | "cicalino" | "pianola" | "fischio";
/** Con che cosa si apre: lo strumento; le note vengono dal seme della rete. */
export const TOOLS: Record<ToolId, string> = { carillon: "un carillon", organetto: "un organetto", flauto: "un flauto dolce", campana: "tre campane", chitarra: "una chitarra scordata", sega: "una sega musicale", telefono: "i toni di un telefono", cicalino: "un cicalino", pianola: "una pianola", fischio: "qualcuno che fischietta" };
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];

// ------------------------------------------------------------------ chi c'è dietro
export type OwnerId = "ufficio" | "ambasciata" | "mercanti" | "azienda" | "esuli" | "istituto" | "automa" | "solitudine" | "gioco" | "ignoto";
export const OWNERS: Record<OwnerId, { label: string; note: string; kw: number }> = {
  ufficio: { label: "Un ufficio senza targa", note: "Terzo piano, nessun campanello. Alle cinque si spengono le luci, tranne una.", kw: 60 }, ambasciata: { label: "Una sede all'estero", note: "Troppe antenne, per una casa che dichiara di occuparsi di cultura.", kw: 12 },
  mercanti: { label: "Mercanti di confine", note: "Un peschereccio, un camion, un registro in cui i pesci hanno nomi di persona.", kw: 4 }, azienda: { label: "Una grande azienda", note: "Le consegne vere non passano dalla posta aziendale.", kw: 30 },
  esuli: { label: "Gente andata via", note: "Parlano a chi è rimasto. A volte leggono solo per dire: ci siamo.", kw: 8 }, istituto: { label: "Un istituto di misure", note: "Dicono che provino la ionosfera. La ionosfera non ha mai risposto a voce.", kw: 40 },
  automa: { label: "Una macchina dimenticata", note: "Chi l'ha accesa è in pensione da vent'anni. Nessuno ha lasciato scritto come si spegne.", kw: 20 }, solitudine: { label: "Una persona sola", note: "Una stanza, un trasmettitore fatto in casa, e qualcuno che una volta rispondeva.", kw: 2 },
  gioco: { label: "Un gioco fra amici", note: "Sei radioamatori, una scommessa del 2017, e nessuno vuole essere il primo a smettere.", kw: 3 }, ignoto: { label: "Non si sa", note: "Il fascicolo è aperto.", kw: 25 },
};
export const OWNER_IDS = Object.keys(OWNERS) as OwnerId[];
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export const GRADES: Record<Grade, { label: string; color: string }> = { 1: { label: "di casa", color: "#a8b4cc" }, 2: { label: "frequente", color: "#7ad08a" }, 3: { label: "insolita", color: "#5ac8ff" }, 4: { label: "rara", color: "#c89aff" }, 5: { label: "rarissima", color: "#ffd23d" }, 6: { label: "non classificata", color: "#ff7a8a" } };

// ------------------------------------------------------------------ i vizi: quello che scappa a chi trasmette
export type ViceId = "rete50" | "rete60" | "campanile" | "gabbiani" | "treno" | "tosse" | "tazza" | "vicina" | "gallo" | "pioggia" | "orologio" | "frigo" | "sedia" | "accento" | "tasto" | "nastro" | "risata" | "porta" | "generatore" | "cane" | "sirena" | "zanzare" | "canto" | "silenzio";
/** `geo` dice che cosa ne ricava chi cerca il luogo. */
export const VICES: Record<ViceId, { label: string; geo: string }> = {
  rete50: { label: "Sotto la voce ronza la corrente, a 50 hertz.", geo: "Non viene dal Nord America." }, rete60: { label: "Sotto la voce ronza la corrente, a 60 hertz.", geo: "Viene dalle Americhe, o da pochi posti dell'Asia." },
  campanile: { label: "In fondo, una campana batte le ore.", geo: "L'ora della campana dice in che fuso si trova." }, gabbiani: { label: "Un gabbiano, a metà del terzo gruppo.", geo: "C'è il mare, vicino." }, treno: { label: "Passa un treno, sempre allo stesso gruppo.", geo: "Vicino a una ferrovia, e a un orario rispettato." },
  tosse: { label: "Un colpo di tosse, poi delle scuse a bassa voce.", geo: "Non è una registrazione." }, tazza: { label: "Una tazza che si posa sul tavolo.", geo: "Non è una registrazione." }, vicina: { label: "Sotto, per un attimo, la radio di Stato di un altro Paese.", geo: "Condivide il trasmettitore con qualcuno di ufficiale." },
  gallo: { label: "Canta un gallo.", geo: "Lì è mattina presto." }, pioggia: { label: "Piove forte su una tettoia.", geo: "Dove trasmettono, adesso piove." }, orologio: { label: "Un orologio, avanti di quattro secondi.", geo: "L'errore è sempre uguale: è la stessa stanza." },
  frigo: { label: "Parte un frigorifero.", geo: "Non è una base militare. O è una base con un frigorifero." }, sedia: { label: "Una sedia cigola prima dell'ultimo gruppo.", geo: "Chi legge ha fretta di alzarsi." }, accento: { label: "La lingua è giusta, l'accento no.", geo: "Chi legge non è nato dove dice la lingua." },
  tasto: { label: "Il tasto del registratore, prima e dopo.", geo: "È un nastro: chi legge potrebbe essere ovunque." }, nastro: { label: "Il nastro è allungato: le ultime cifre scendono di mezzo tono.", geo: "Lo usano da anni, senza cambiarlo." }, risata: { label: "Qualcuno ride, e un altro fa «sssh».", geo: "Sono almeno in due." }, porta: { label: "Una porta si apre. Pausa. Si richiude.", geo: "Un corridoio lungo, pavimento duro." },
  generatore: { label: "Un generatore perde un colpo ogni nove.", geo: "Lontano dalla rete elettrica." }, cane: { label: "Un cane abbaia a ogni sette.", geo: "Il cane conosce il sette." }, sirena: { label: "Una sirena di nave, lunga.", geo: "C'è un porto." }, zanzare: { label: "Zanzare. Molte.", geo: "Clima caldo, finestre aperte." },
  canto: { label: "Nella stanza accanto cantano un compleanno.", geo: "È un posto dove si lavora in tanti." }, silenzio: { label: "Fra un gruppo e l'altro non c'è nemmeno il fruscio.", geo: "Nessuno sa come si faccia." },
};
export const VICE_IDS = Object.keys(VICES) as ViceId[];

// ------------------------------------------------------------------ il calendario
export type RuleId = "ogni" | "feriali" | "festivi" | "lumeve" | "magisa" | "coppia" | "pari" | "dispari" | "alterni" | "terzo" | "quinto" | "settimane" | "finale" | "luna";
/** day: giorni dal 1970; p: un numero da 0 a 9 che ogni rete ha di suo. */
export const RULES: Record<RuleId, { label: string; on: (day: number, p: number) => boolean }> = (() => {
  const wd = (d: number) => (d + 4) % 7, date = (d: number) => new Date(d * DAY).getUTCDate();
  return {
    ogni: { label: "Tutti i giorni", on: () => true }, feriali: { label: "Dal lunedì al venerdì", on: (d) => wd(d) > 0 && wd(d) < 6 }, festivi: { label: "Sabato e domenica", on: (d) => wd(d) === 0 || wd(d) === 6 },
    lumeve: { label: "Lunedì, mercoledì, venerdì", on: (d) => [1, 3, 5].includes(wd(d)) }, magisa: { label: "Martedì, giovedì, sabato", on: (d) => [2, 4, 6].includes(wd(d)) }, coppia: { label: "Due giorni a settimana, sempre gli stessi", on: (d, p) => wd(d) === p % 7 || wd(d) === (p + 3) % 7 },
    pari: { label: "Nelle date pari", on: (d) => date(d) % 2 === 0 }, dispari: { label: "Nelle date dispari", on: (d) => date(d) % 2 === 1 }, alterni: { label: "Un giorno sì e uno no", on: (d, p) => (d + p) % 2 === 0 }, terzo: { label: "Ogni tre giorni", on: (d, p) => (d + p) % 3 === 0 }, quinto: { label: "Due giorni di fila ogni cinque", on: (d, p) => (d + p) % 5 < 2 },
    settimane: { label: "A settimane alterne", on: (d, p) => (Math.floor((d + 3) / 7) + p) % 2 === 0 }, finale: { label: "Quando la data finisce con certe cifre", on: (d, p) => { const e = date(d) % 10; return e === p % 10 || e === (p + 3) % 10 || e === (p + 6) % 10; } }, luna: { label: "Con la luna crescente", on: (d) => moonAt(d * DAY + DAY / 2) < 0.5 },
  };
})();
export const RULE_IDS = Object.keys(RULES) as RuleId[];
export type HopId = "fissa" | "gradini" | "mese" | "settimana" | "turno" | "notte" | "sigla" | "salto" | "eco";
export const HOPS: Record<HopId, string> = { fissa: "Sempre la stessa frequenza", gradini: "Ogni giorno un gradino più su, poi da capo", mese: "Cambia con il mese", settimana: "Ogni giorno della settimana ha la sua", turno: "Ogni appuntamento della giornata ha la sua", notte: "Bassa di notte, alta di giorno", sigla: "La dice il numero di riconoscimento", salto: "Salta di due gradini a ogni appuntamento", eco: "La dice il messaggio di prima" };
export const HOP_IDS = Object.keys(HOPS) as HopId[];

// ------------------------------------------------------------------ una rete
export type NetId = string;
export type Net = {
  id: NetId; seed: number; code: string; born: number; dies: number; format: FormatId; voice: VoiceId; lang: LangId; tool: ToolId; owner: OwnerId; grade: Grade;
  rule: RuleId; p: number; turns: number[]; hop: HopId; freqs: number[]; /** quanto più in là è la ripetizione, in kHz */ twin: number; call: string; key: KeyId; vices: ViceId[]; nulls: number; city: string; lat: number; lon: number; kw: number;
};
/** Dove trasmette, quel giorno, a quell'appuntamento (k: il numero dell'appuntamento). */
export function khzOf(n: Net, day: number, k: number, rep: 0 | 1): number {
  const l = n.freqs, m = new Date(day * DAY).getUTCMonth(), h = ((n.turns[k]! / 3 + n.lon / 15) % 24 + 24) % 24;
  const i = { fissa: 0, gradini: day % l.length, mese: m % l.length, settimana: ((day + 4) % 7) % l.length, turno: k % l.length, notte: h > 6 && h < 19 ? l.length - 1 - (k % 2) : k % 2, sigla: Number(n.call[(day + 4) % 7 % n.call.length]) % l.length, salto: (day * n.turns.length + k) * 2 % l.length, eco: mark(`${n.id}:${day}:${k - 1}:eco`) % l.length }[n.hop];
  return l[i]! + rep * n.twin;
}
export type Airing = { net: NetId; day: number; k: number; rep: 0 | 1; turn: number; khz: number };
/** Le trasmissioni di un giorno; i turni dopo la mezzanotte appartengono al giorno in cui cadono. */
export function airingsOn(n: Net, day: number): Airing[] {
  if (n.format === "ronzio") return Array.from({ length: TURNS }, (_, turn) => ({ net: n.id, day, k: 0, rep: 0 as const, turn, khz: n.freqs[0]! }));
  if (at(day, 0) < n.born || at(day, 0) >= n.dies || !RULES[n.rule].on(day, n.p)) return [];
  return n.turns.flatMap((turn, k) => ([0, 1] as const).map((rep) => ({ net: n.id, day, k, rep, turn: turn + rep, khz: khzOf(n, day, k, rep) }))).filter((x) => x.turn < TURNS);
}
export const airingNow = (n: Net, ms: number): Airing | null => airingsOn(n, dayOf(ms)).find((x) => x.turn === turnOf(ms)) ?? null;

// ------------------------------------------------------------------ copiare: la mano sulla sintonia
export const READ = 10;
/** Dieci gruppi, letti due volte. */
export const STEPS = READ * 2;
/** Quanto si sposta il segnale a ogni gruppo, da −1 a 1. */
export const driftOf = (seed: string): number[] => { const a = frac(`${seed}:a`) * 6.28, b = frac(`${seed}:b`) * 6.28, u = 0.5 + frac(`${seed}:u`) * 0.5; return Array.from({ length: STEPS }, (_, i) => Math.round((Math.sin(i * 0.42 * u + a) * 0.52 + Math.sin(i * 0.93 + b) * 0.26) * 1000) / 1000); };
/** Il segnale sale e scende da sé. */
export const fadeOf = (seed: string): number[] => { const a = frac(`${seed}:f`) * 6.28; return Array.from({ length: STEPS }, (_, i) => 0.5 + 0.5 * Math.sin(i * 0.61 + a)); };
export type Rig = { /** 0-1, si aggiunge al segnale */ gain: number; /** quanto perdona la mano */ wide: number; /** gradi di errore in meno, da 0 a 1 */ sharp: number; books: number; /** disturbi tolti */ clean: number };
export const okTune = (l: unknown): l is number[] => Array.isArray(l) && l.length === STEPS && l.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1.5);
export const clearAt = (q: number, off: number, fade: number, rig: Rig) => clamp((q + rig.gain) * 1.25 * (1 - (Math.abs(off) / (0.42 + rig.wide)) ** 2) - (1 - fade) * (0.26 - rig.clean));
/** Il foglio come resta: un puntino dove una cifra si è persa tutt'e due le volte. */
export function copyOut(groups: string[], seed: string, hand: number[], q: number, rig: Rig): string[] {
  const d = driftOf(seed), f = fadeOf(seed);
  return groups.map((g, i) => [...g].map((c, j) => ([i, i + READ].some((s) => clearAt(q, hand[s]! - d[s]!, f[s]!, rig) > 0.16 + frac(`${seed}:${s}:${j}`) * 0.5) ? c : "·")).join(""));
}
export const holesIn = (l: string[]) => l.join("").split("·").length - 1;

// ------------------------------------------------------------------ le strade per capire
export type KeyId = "riuso" | "pigro" | "blocco" | "traffico" | "libro" | "data" | "scambio" | "muto";
export type WayId = Exclude<KeyId, "muto">;
/** `sign` è quello che si nota su due o tre fogli messi vicini. */
export const WAYS: Record<WayId, { label: string; note: string; sign: string }> = {
  riuso: { label: "Sovrapporre due fogli", note: "Se la stessa pagina di codice è servita due volte, un foglio sopra l'altro la cancella.", sign: "Due fogli di giorni diversi cominciano con lo stesso gruppo." },
  pigro: { label: "Contare le cifre", note: "Chi inventa numeri a caso, a mano, non ci riesce: evita le doppie e ha le sue preferite.", sign: "In duecento cifre non ce ne sono mai due uguali di fila." },
  blocco: { label: "Usare il blocco trovato", note: "Con la pagina giusta è una sottrazione. Senza, non c'è niente da fare: questo codice è fatto bene.", sign: "Le cifre sono sparse alla perfezione. Qui serve la pagina, e la pagina è da qualche parte." },
  traffico: { label: "Guardare il traffico", note: "Non si legge niente: si conta quanto parlano, e che cosa succede il giorno dopo.", sign: "I messaggi non si ripetono mai, ma la lunghezza sì: certi giorni parlano il triplo." },
  libro: { label: "Cercare il libro", note: "Pagina, riga, parola. Manca solo di sapere quale libro tengono in mano.", sign: "Ogni terzo numero è piccolo. Il primo non supera mai un certo limite." },
  data: { label: "Provare la data", note: "Il codice cambia ogni giorno, ma secondo il calendario.", sign: "Lo stesso messaggio, in due date diverse, è spostato di qualche cifra." },
  scambio: { label: "Rimettere in ordine le colonne", note: "Le lettere sono quelle giuste. È l'ordine che no.", sign: "Le lettere più comuni sono proprio quelle comuni: è solo tutto fuori posto." },
};
export const WAY_IDS = Object.keys(WAYS) as WayId[];
export type Puzzle =
  | { way: "riuso"; a: string; b: string }
  | { way: "pigro"; rows: string[] }
  | { way: "blocco"; groups: string[]; page: string | null }
  | { way: "traffico"; bars: number[]; events: { label: string; days: number[] }[] }
  | { way: "libro"; groups: string[]; books: { label: string; pages: number; lines: number; words: number }[] }
  | { way: "data"; rows: { date: string; plain: string; sent: string }[]; opts: { id: string; label: string }[] }
  | { way: "scambio"; cols: string[] };
export const SLIDE = 8;
/** La differenza fra due cifre, senza riporto. */
export const lessDigit = (a: string, b: string) => (Number(a) - Number(b) + 10) % 10;
/** Con i fogli allineati bene, le differenze di 4, 5 e 6 spariscono. */
export const overlap = (a: string, b: string, off: number): number[] => Array.from({ length: a.length - SLIDE }, (_, i) => lessDigit(a[i + off]!, b[i]!));

// ------------------------------------------------------------------ quello che si decide alla fine
export type FateId = "vendi" | "consegna" | "avverti" | "rispondi" | "tieni";
export const FATES: Record<FateId, { label: string; note: string }> = {
  vendi: { label: "Vendi quello che sai", note: "C'è chi paga bene. La rete cambierà frequenze, e chi ascoltava non saprà dove cercarla." },
  consegna: { label: "Porta tutto alla Guardia", note: "Meno calore per te. Dall'altra parte resteranno i messaggi vuoti, poi neanche quelli." },
  avverti: { label: "Avverti chi ascolta", note: "Una busta sotto la porta: «vi sentono». Qualcuno se ne ricorderà." },
  rispondi: { label: "Rispondi al loro posto", note: "Stessa voce, stesso orario, numeri tuoi. La prossima consegna arriva da te. Scotta." },
  tieni: { label: "Tieni il segreto", note: "Lo sai, e basta. Continueranno a leggere, e tu ad ascoltare." },
};
export const FATE_IDS = Object.keys(FATES) as FateId[];

// ------------------------------------------------------------------ gli attrezzi e il circolo
export type GearId = "filo" | "telaio" | "preselettore" | "cuffie" | "nastri" | "orologio" | "bussola" | "terra" | "lampada";
export const GEARS: Record<GearId, { label: string; note: string; cost: number; rig: Partial<Rig> }> = {
  filo: { label: "Venti metri di filo", note: "Dalla finestra al palo della luce. Il palo non lo sa.", cost: 160, rig: { gain: 0.07 } }, telaio: { label: "Antenna a telaio", note: "Si gira finché il segnale sparisce: la direzione è quella.", cost: 380, rig: { sharp: 0.3, gain: 0.03 } },
  preselettore: { label: "Preselettore", note: "Lascia entrare una stazione sola, per educazione.", cost: 520, rig: { clean: 0.08, gain: 0.03 } }, cuffie: { label: "Cuffie da marconista", note: "Pesano, stringono, e si sente la sedia di chi trasmette.", cost: 240, rig: { wide: 0.09 } },
  nastri: { label: "Registratore a due piste", note: "Una pista per la trasmissione, una per i dubbi.", cost: 640, rig: { books: 2 } }, orologio: { label: "Orologio campione", note: "Sbaglia di un secondo ogni trecento anni. Per allora si vedrà.", cost: 460, rig: { sharp: 0.2, books: 1 } },
  bussola: { label: "Goniometro", note: "Viene da una nave. Punta ancora un po' verso il mare.", cost: 900, rig: { sharp: 0.3 } }, terra: { label: "Una presa di terra vera", note: "Un paletto, un cavo grosso, e metà del ronzio se ne va.", cost: 120, rig: { clean: 0.05 } },
  lampada: { label: "Lampada verde", note: "Non serve a sentire meglio. Però si sente meglio.", cost: 60, rig: { wide: 0.03 } },
};
export const GEAR_IDS = Object.keys(GEARS) as GearId[];
export const rigOf = (l: readonly GearId[]): Rig => { const r: Rig = { gain: 0, wide: 0, sharp: 0, books: 2, clean: 0 }; for (const g of l) for (const [k, n] of Object.entries(GEARS[g].rig) as [keyof Rig, number][]) r[k] += n; return r; };
/** Chi presta l'orecchio, in giro per il mondo: si paga una volta la cena, e poi si ascolta da casa loro. */
export const EARS: { city: string; cost: number }[] = [{ city: "Lisbona", cost: 0 }, { city: "Nairobi", cost: 0 }, { city: "Tokyo", cost: 180 }, { city: "Buenos Aires", cost: 220 }, { city: "Vancouver", cost: 260 }, { city: "Mumbai", cost: 300 }, { city: "Sydney", cost: 340 }, { city: "Stoccolma", cost: 380 }, { city: "Il Cairo", cost: 420 }, { city: "L'Avana", cost: 480 }];
export const RANKS: [number, string][] = [[0, "Orecchio nuovo"], [12, "Chi prende appunti"], [40, "Socio del Circolo"], [100, "Turno di notte"], [220, "Memoria del Circolo"], [420, "Orecchio assoluto"]];
export const rankOf = (pts: number) => RANKS.reduce((n, [p], i) => (pts >= p ? i : n), 0);

// ------------------------------------------------------------------ fra server e pagina
export type Sheet = { id: string; net: NetId; at: number; khz: number; day: number; turn: number; city: string; q: number; call: string; groups: string[]; holes: number; empty: boolean; auto: boolean; seen: boolean; text: string | null; vice: ViceId | null };
export type Fix = { city: string; lat: number; lon: number; deg: number; /** mezza apertura della fascia */ wide: number; n: number };
export type Lead = { id: string; net: NetId; kind: "consegna" | "incontro"; city: string; until: number; text: string; pid: string | null; /** ci sta andando qualcuno del Circolo */ sent: number };
export type NetCard = {
  id: NetId; code: string; name: string; named: string | null; canName: boolean; filed: boolean; format: FormatId | null; voice: VoiceId | null; lang: LangId | null; tool: ToolId | null; grade: Grade | null; seed: number; /** le domande della scheda, quando manca ancora */ ask: { format: FormatId[]; voice: VoiceId[]; lang: LangId[]; tool: ToolId[] } | null; sheets: number; vices: ViceId[]; fixes: Fix[]; right: number;
  /** quando la regola è capita */ rule: RuleId | null; hop: HopId | null; ruleOpts: RuleId[]; hopOpts: HopId[]; daysHeard: number; owner: OwnerId | null; city: string | null; lat: number | null; lon: number | null; wait: number; signs: string[]; way: WayId | null; read: boolean; listener: { id: string; name: string; city: string; trade: string; face: string } | null; fate: FateId | null; state: "in onda" | "solo vuoti" | "muta"; last: number;
};
export type Signal = { /** un nome che non dice di chi è */ id: string; khz: number; q: number; kind: "voce" | "musica" | "tasti" | "ronzio" | "disturbo" | "dati"; /** cadenza regolare: l'unico indizio */ even: boolean; w: number; till: number; net: NetId | null; done: boolean };
export type Mark = { net: NetId; day: number; turn: number; khz: number; by: "io" | "circolo" };
export type Book = { id: string; net: NetId; day: number; turn: number; khz: number; city: string };
export type CaseCard = { id: string; title: string; years: string; known: string; thought: string; never: string; url: string };
export type NumView = {
  now: number; city: string; hour: number; aboard: boolean; sun: number; kp: number; w: import("./crowd.ts").Weather; credits: number; handle: string; ear: string; ears: { city: string; who: string; own: boolean; cost: number; sun: number }[]; band: [number, number];
  gear: GearId[]; rig: Rig; signals: Signal[]; nets: NetCard[]; sheets: Sheet[]; marks: Mark[]; books: Book[]; bookMax: number; leads: Lead[]; cases: CaseCard[]; casesAll: number; pts: number; rank: number; pads: NetId[]; book: Record<string, number>;
  bulletin: { week: number; lines: string[] }; alive: number; towns: { city: string; lat: number; lon: number }[]; log: { at: number; text: string }[]; known: { label: string; khz: number; on: boolean; step: number }[];
};
export type NumReply = { view: NumView; says: string; gains: string[]; bad?: boolean; tune?: { sig: string; seed: string; groups: string[]; q: number; call: string; format: FormatId; voice: VoiceId; lang: LangId; tool: ToolId; seedNet: number; vice: ViceId | null }; sheet?: Sheet; puzzle?: Puzzle; got?: CaseCard | null };
export type NumPulse = { book: boolean; lead: boolean; on: number } | null;
export type { Path };
