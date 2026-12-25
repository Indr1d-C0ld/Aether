// Radio pirata: la propria stazione. Generi, programmi, posti da cui trasmettere, attrezzi, notizie e i toni per raccontarle,
// le stazioni rivali, il cerchio della Guardia. In fondo la diretta: la stessa simulazione gira sullo schermo e sul server.
import type { Face } from "./crowd.ts";

// ------------------------------------------------------------------ la musica
export type Genre = "sintetica" | "notturna" | "ballata" | "punk" | "jazz" | "disco" | "orchestra" | "popolare" | "rap" | "industriale";
export const GENRES: Record<Genre, { label: string; color: string; likes: string[]; young: number }> = {
  sintetica: { label: "Sintetica", color: "#4ad8ff", likes: ["codice", "tracker", "irc", "giochi"], young: 0.2 },
  notturna: { label: "Notturna", color: "#8a7aff", likes: ["radio", "legge", "foto", "bbs"], young: 0 },
  ballata: { label: "Ballate", color: "#ff8ac8", likes: ["telefono", "karaoke", "piante", "cucina"], young: -0.1 },
  punk: { label: "Punk", color: "#ff4a5a", likes: ["concerto", "bar", "scarica"], young: 0.35 },
  jazz: { label: "Jazz", color: "#e8b050", likes: ["cinema", "bar", "legge", "carte"], young: -0.2 },
  disco: { label: "Disco music", color: "#ff5ae0", likes: ["karaoke", "palestra", "corsa", "tv"], young: 0.05 },
  orchestra: { label: "Orchestra", color: "#d8d0b8", likes: ["scacchi", "legge", "piante", "gatto"], young: -0.35 },
  popolare: { label: "Popolare", color: "#8ad870", likes: ["cucina", "spesa", "cane", "telefono"], young: -0.25 },
  rap: { label: "Rap", color: "#ffa040", likes: ["giochi", "palestra", "concerto", "irc"], young: 0.35 },
  industriale: { label: "Industriale", color: "#a0a8b8", likes: ["saldatore", "tracker", "codice", "ansi"], young: 0.15 },
};
export const GENRE_IDS = Object.keys(GENRES) as Genre[];

// ------------------------------------------------------------------ i programmi
export type ShowId = "musica" | "sveglia" | "notiziario" | "inchiesta" | "telefonate" | "ospite" | "romanzo" | "fiaba" | "cucina" | "sport" | "oroscopo" | "corso" | "annunci" | "notturno" | "quiz" | "silenzi";
export type ShowDef = { label: string; note: string; color: string; /** quanto conta la musica, da 0 a 1 */ mus: number; /** le ore in cui rende */ best: [number, number]; likes: string[]; trades: string[]; /** vuole la voce, e quindi il microfono */ mic: boolean };
export const SHOWS: Record<ShowId, ShowDef> = {
  musica: { label: "Musica e basta", note: "Un disco dopo l'altro. Non stanca nessuno, non sorprende nessuno.", color: "#4ad8ff", mus: 1, best: [8, 24], likes: ["concerto", "tracker", "karaoke"], trades: ["dj", "musicista", "bar"], mic: false },
  sveglia: { label: "La sveglia", note: "L'ora esatta, il tempo che fa, e un buon motivo per alzarsi.", color: "#ffd23d", mus: 0.45, best: [6, 9], likes: ["corsa", "cane", "cucina"], trades: ["taxi", "metro", "corriere", "camion", "sportello"], mic: true },
  notiziario: { label: "Notiziario", note: "Manda in onda le notizie preparate in redazione.", color: "#ff6a5a", mus: 0.05, best: [7, 21], likes: ["legge", "telefono", "tv"], trades: ["giornalista", "docente", "agente", "taxi"], mic: true },
  inchiesta: { label: "Inchiesta", note: "Una notizia sola, raccontata fino in fondo. Pesa il doppio.", color: "#c83a4a", mus: 0.05, best: [19, 24], likes: ["legge", "codice", "bbs"], trades: ["giornalista", "pm", "tribunale", "analista", "archivista"], mic: true },
  telefonate: { label: "Telefoni aperti", note: "Chi chiama parla. Il resto è fortuna.", color: "#4affa0", mus: 0.15, best: [17, 23], likes: ["telefono", "irc", "bar"], trades: ["centralino", "estetista", "bar", "taxi", "senza"], mic: true },
  ospite: { label: "Un ospite in studio", note: "Rende quando qualcuno ha accettato l'invito.", color: "#ffa040", mus: 0.15, best: [18, 23], likes: ["cinema", "concerto", "legge"], trades: ["giornalista", "fotoreporter", "musicista", "consulente"], mic: true },
  romanzo: { label: "Il romanzo a puntate", note: "Ogni giorno un pezzo in più. Chi comincia vuole sapere come finisce.", color: "#b08aff", mus: 0.1, best: [14, 22], likes: ["legge", "cinema", "piante", "tv"], trades: ["custode", "estetista", "corsia", "archivista"], mic: true },
  fiaba: { label: "La fiaba della sera", note: "Dieci minuti, a voce bassa. La ascoltano anche i grandi.", color: "#ff9ad8", mus: 0.15, best: [20, 22], likes: ["gatto", "cucina", "telefono"], trades: ["docente", "corsia", "chef"], mic: true },
  cucina: { label: "Che cosa c'è in frigo", note: "Ricette per chi ha tre ingredienti e nessuna voglia.", color: "#8ad870", mus: 0.2, best: [11, 20], likes: ["cucina", "spesa", "piante"], trades: ["chef", "bar", "farmacia", "contabile"], mic: true },
  sport: { label: "Novanta minuti", note: "Partite di quartiere, raccontate come finali.", color: "#5ad0a0", mus: 0.1, best: [15, 22], likes: ["corsa", "palestra", "bar", "carte"], trades: ["porto", "guardia", "elettricista", "camion"], mic: true },
  oroscopo: { label: "Le stelle dicono", note: "Dodici segni, zero responsabilità.", color: "#d070ff", mus: 0.25, best: [7, 11], likes: ["telefono", "carte", "karaoke", "spesa"], trades: ["estetista", "sportello", "croupier", "senza"], mic: true },
  corso: { label: "Lezione di qualcosa", note: "Scacchi, stagno, lingue morte. Ogni sera una cosa in più.", color: "#6aa8ff", mus: 0.05, best: [17, 21], likes: ["scacchi", "saldatore", "codice", "radio"], trades: ["matricola", "reti", "elettronica", "elettricista", "docente"], mic: true },
  annunci: { label: "Vendo, cerco, regalo", note: "Chi ha una lavatrice di troppo e chi ne cerca una.", color: "#e8c860", mus: 0.2, best: [9, 18], likes: ["spesa", "saldatore", "foto"], trades: ["elettronica", "corriere", "porto", "senza"], mic: true },
  notturno: { label: "Lettere di notte", note: "Lettere vere, lette piano, per chi non dorme.", color: "#7a6aff", mus: 0.45, best: [23, 5], likes: ["radio", "bbs", "legge", "foto"], trades: ["guardia", "taxi", "corsia", "camion", "metro", "cargo"], mic: true },
  quiz: { label: "Il quiz da niente", note: "Si vince un barattolo di marmellata. La gente ci tiene moltissimo.", color: "#ff5ae0", mus: 0.2, best: [12, 20], likes: ["giochi", "scacchi", "tv", "carte"], trades: ["matricola", "contabile", "sportello", "croupier"], mic: true },
  silenzi: { label: "I suoni della città", note: "Un microfono fuori dalla finestra. E basta.", color: "#9ab8c8", mus: 0, best: [0, 7], likes: ["foto", "radio", "gatto", "piante"], trades: ["cargo", "fotoreporter", "custode", "guardia"], mic: false },
};
export const SHOW_IDS = Object.keys(SHOWS) as ShowId[];
export type Cell = { s: ShowId; g: Genre } | null;
export type DayKind = "feriale" | "festivo";
export const DAYS: Record<DayKind, string> = { feriale: "Dal lunedì al venerdì", festivo: "Sabato e domenica" };
export const between = (h: number, [a, b]: [number, number]) => (a < b ? h >= a && h < b : h >= a || h < b);
/** Lo stesso programma troppe volte in un giorno annoia. */
export const TIRED_AT = 4;
export const MASTERY = [1, 4, 10, 25, 60] as const;
export const masteryOf = (n: number) => MASTERY.filter((x) => n >= x).length;

// ------------------------------------------------------------------ da dove si trasmette
export type PlaceId = "soffitta" | "cantina" | "tetto" | "cisterna" | "fabbrica" | "barca" | "campanile" | "roulotte";
export const PLACES: Record<PlaceId, { label: string; note: string; cost: number; reach: number; risk: number }> = {
  soffitta: { label: "Una soffitta", note: "Bassa, calda d'estate, e nessuno sale mai.", cost: 0, reach: 1, risk: 1 },
  cantina: { label: "Una cantina", note: "Il segnale esce a fatica. La Guardia, però, entra a fatica.", cost: 150, reach: 0.72, risk: 0.55 },
  roulotte: { label: "Una roulotte", note: "Ferma dietro un campo da calcio. Andarsene costa poco.", cost: 220, reach: 0.9, risk: 0.8 },
  fabbrica: { label: "Una fabbrica chiusa", note: "Tanto ferro intorno: confonde chi cerca.", cost: 300, reach: 1, risk: 0.75 },
  barca: { label: "Una barca all'ormeggio", note: "Solo nelle città di mare. L'acqua porta lontano la voce.", cost: 480, reach: 1.18, risk: 0.85 },
  tetto: { label: "Un tetto in centro", note: "Si sente dappertutto. Si vede, anche, dappertutto.", cost: 260, reach: 1.25, risk: 1.5 },
  campanile: { label: "Un vecchio campanile", note: "In alto, in pietra, con le campane che ogni tanto vanno in onda.", cost: 420, reach: 1.32, risk: 1.2 },
  cisterna: { label: "Una torre dell'acqua", note: "Il punto più alto del quartiere. Trenta metri di scala.", cost: 520, reach: 1.45, risk: 1.4 },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const POWERS = [
  { label: "Spenta", what: "Nessuno sente niente.", r: 0, ring: 0, cr: 0 },
  { label: "Un filo di voce", what: "Copre la città e i dintorni.", r: 24, ring: 0.9, cr: 1 },
  { label: "Voce piena", what: "Arriva alle città vicine.", r: 44, ring: 2, cr: 4 },
  { label: "A tutta forza", what: "Si sente in mezzo continente.", r: 80, ring: 3.6, cr: 12 },
] as const;
/** Sotto questa soglia di cerchio la stazione torna in onda da sola, dopo un silenzio prudente. */
export const PRUDENCE = [0, 45, 65, 85] as const;
export const CALM = 25;
export const RING_COOL = 3.2;
export const DECOY = { cost: 240, ring: 30, wait: 12 };
export const LOOKOUT = { ring: 15, trust: 20 };
export const RELAY_COST = 600;
export const RELAY_MAX = 4;
export const SHORT_COST = 2200;

// ------------------------------------------------------------------ gli attrezzi e l'arredo
export type KitKey = "mic" | "mixer" | "piatti" | "antenna";
export const KIT: Record<KitKey, { label: string; steps: { label: string; note: string; cost: number }[] }> = {
  mic: { label: "Microfono", steps: [{ label: "Cornetta smontata", note: "Tutti sembrano chiamare da una cabina.", cost: 0 }, { label: "Dinamico da palco", note: "Ha sentito più birra che parole.", cost: 260 }, { label: "A nastro, del 1951", note: "Ogni voce diventa una voce di notte.", cost: 900 }, { label: "Valvolare da studio", note: "Si sente chi sorride.", cost: 2600 }] },
  mixer: { label: "Banco di regia", steps: [{ label: "Due manopole e un interruttore", note: "La lancetta fa quello che vuole.", cost: 0 }, { label: "Quattro canali", note: "Il verde è un po' più largo.", cost: 320 }, { label: "Otto canali, tutti buoni", note: "Le chiusure perdonano mezzo battito.", cost: 1100 }, { label: "Banco di una radio fallita", note: "C'è ancora scritto a matita chi va in onda.", cost: 3000 }] },
  piatti: { label: "Giradischi", steps: [{ label: "Valigetta portatile", note: "Gira un po' più svelta del dovuto.", cost: 0 }, { label: "Un piatto serio", note: "La puntina è nuova.", cost: 240 }, { label: "Due piatti", note: "Fra un disco e l'altro, più niente silenzio.", cost: 850 }, { label: "Due piatti e un registratore a bobine", note: "Le ore registrate suonano come vere.", cost: 2400 }] },
  antenna: { label: "Antenna", steps: [{ label: "Filo steso", note: "Funziona finché non ci si posa un piccione.", cost: 0 }, { label: "Dipolo su un palo", note: "Il palo era di un'insegna.", cost: 300 }, { label: "Traliccio corto", note: "Si monta in due, si smonta di corsa.", cost: 1200 }, { label: "Traliccio con tiranti", note: "Nei giorni di vento canta.", cost: 3200 }] },
};
export const KIT_KEYS = Object.keys(KIT) as KitKey[];
export type Kit = Record<KitKey, number>;
export type SetKey = "parete" | "insegna" | "luce" | "compagno";
export const SETUP: Record<SetKey, { label: string; opts: Record<string, { label: string; cost: number }> }> = {
  parete: { label: "Le pareti", opts: { uova: { label: "Cartoni delle uova", cost: 0 }, manifesti: { label: "Manifesti di concerti", cost: 120 }, sughero: { label: "Pannelli di sughero", cost: 180 }, velluto: { label: "Tende di velluto", cost: 320 }, graffiti: { label: "Graffiti", cost: 240 } } },
  insegna: { label: "La luce «in onda»", opts: { rossa: { label: "Rossa", cost: 0 }, verde: { label: "Verde", cost: 60 }, azzurra: { label: "Azzurra", cost: 60 }, ambra: { label: "Ambra", cost: 60 }, viola: { label: "Viola", cost: 90 } } },
  luce: { label: "La lampada", opts: { nuda: { label: "Lampadina nuda", cost: 0 }, scrivania: { label: "Da scrivania", cost: 70 }, lucine: { label: "Filo di lucine", cost: 110 }, sfera: { label: "Sfera a specchi", cost: 380 } } },
  compagno: { label: "Chi fa compagnia", opts: { nessuno: { label: "Nessuno", cost: 0 }, gatto: { label: "Un gatto sul mixer", cost: 180 }, pianta: { label: "Una pianta in un secchio", cost: 90 }, pappagallo: { label: "Un pappagallo che ripete", cost: 420 }, robot: { label: "Un robot di latta", cost: 350 } } },
};
export const SET_KEYS = Object.keys(SETUP) as SetKey[];
export const NAMES = ["Radio Lumaca", "Onda Storta", "Radio Tetto", "Frequenza Zero", "Radio Valvola", "La Voce Bassa", "Radio Pianerottolo", "Antenna Matta", "Radio Falena", "Ultimo Piano"];
export const MOTTOS = ["La radio che non dovrebbe esserci", "Finché regge la valvola", "Trasmettiamo da qui, più o meno", "Buonanotte a chi non dorme", "Si sente meglio al buio", "Notizie vere, voci basse", "Se ci sentite, siete dei nostri", "Nessuna pubblicità. Quasi"];
export const NAME_MAX = 20;
export const NAME_OK = /^[\p{L}\p{N} .'!?&-]{2,20}$/u;
export const freqOk = (f: number) => Number.isInteger(f) && f >= 880 && f <= 1079;
export const fmtFreq = (f: number) => (f / 10).toFixed(1);

// ------------------------------------------------------------------ la redazione
export type NewsKind = "mondo" | "gente" | "scoop" | "voce" | "caso";
export const NEWS_KIND: Record<NewsKind, { label: string; note: string; tone: string }> = {
  mondo: { label: "Dalla Cronaca", note: "È successo, e lo sanno già in tanti.", tone: "cyan" },
  gente: { label: "Dal quartiere", note: "Riguarda una persona vera.", tone: "amber" },
  scoop: { label: "Dal tuo archivio", note: "Un documento rubato: mandarlo in onda lo consuma.", tone: "red" },
  voce: { label: "Una voce", note: "Potrebbe non essere vera. Si può controllare.", tone: "violet" },
  caso: { label: "Un caso chiuso", note: "Dalla tua agenzia: il finale lo conosci tu.", tone: "green" },
};
export type Angle = "dritta" | "prudente" | "gonfiata" | "coperta";
export const ANGLES: Record<Angle, { label: string; note: string }> = {
  dritta: { label: "Com'è", note: "nomi e fatti" },
  prudente: { label: "Con prudenza", note: "senza nomi: colpisce meno, non offende nessuno" },
  gonfiata: { label: "Gonfiata", note: "colpisce forte, e può tornare indietro" },
  coperta: { label: "Fonte coperta", note: "colpisce, e non porta a te" },
};
export const ANGLE_IDS = Object.keys(ANGLES) as Angle[];
export const EDITION_MAX = 3;
export const CHECK_COST = 60;
export type NewsRow = { key: string; kind: NewsKind; text: string; about: string | null; checked: boolean | null };
export type EditionRow = { key: string; kind: NewsKind; text: string; angle: Angle; aired: boolean; out: string | null };

// ------------------------------------------------------------------ dischi, rivali, posta
export type Disc = { id: string; g: Genre; title: string; by: string; year: number; rare: 0 | 1 | 2 };
export const RARE = ["comune", "raro", "introvabile"] as const;
export type RivalAct = "saluta" | "punge" | "scambia" | "gemella";
export const RIVAL_ACTS: Record<RivalAct, { label: string; note: string; need: number }> = {
  saluta: { label: "Mandale un saluto", note: "in diretta, col nome giusto", need: -100 },
  punge: { label: "Punzecchiala", note: "chi ascolta si diverte, loro meno", need: -100 },
  scambia: { label: "Proponi uno scambio di dischi", note: "arriva un disco dei loro gusti", need: 25 },
  gemella: { label: "Gemellaggio", note: "ripetono il tuo segnale nella loro zona", need: 60 },
};
export const VOICE = 3;
export const PRIZES = [700, 400, 220];
export const BOX_MAX = 2400;

export type Opt = { id: string; label: string; note: string | null; why: string | null };
export type LetterView = { id: string; from: string; who: Face | null; pid: string | null; trade: string; text: string; opts: Opt[]; done: string | null };
export type Listener = { id: string; name: string | null; handle: string; trade: string; city: string; face: Face; love: number; now: boolean; act: string };
export type HourRow = { at: number; h: number; s: ShowId | null; g: Genre | null; n: number; crowd: number; live: number | null; q: number };
export type Raid = { until: number; text: string; opts: Opt[] };
export type StationRow = { id: string; name: string; freq: number; mine: boolean; player: boolean; color: string; motto: string; city: string; s: ShowId | null; g: Genre | null; line: string; week: number; last: number; rel: number | null; here: boolean; acts: { id: RivalAct; why: string | null }[]; twin: boolean };
export type Book = {
  hours: number; crowdHours: number; earned: number; spent: number; lives: number; liveBest: number; perfect: number; cues: number; missed: number; cuts: number; green: number; silence: number; letters: number; wishes: number; guests: string[]; discs: number; aired: number;
  scoops: number; hoax: number; checked: number; raids: number; escaped: number; moves: number; decoys: number; prudent: number; peak: number; peakAt: number; peakShow: ShowId | null; peakCity: string; cities: string[]; shows: Partial<Record<ShowId, number>>; genres: Partial<Record<Genre, number>>; byHour: number[]; byShow: Partial<Record<ShowId, number>>;
  byCity: Record<string, number>; nights: number; prizes: number; duels: number; top: number; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankBook = (): Book => ({
  hours: 0, crowdHours: 0, earned: 0, spent: 0, lives: 0, liveBest: 0, perfect: 0, cues: 0, missed: 0, cuts: 0, green: 0, silence: 0, letters: 0, wishes: 0, guests: [], discs: 0, aired: 0, scoops: 0, hoax: 0, checked: 0, raids: 0, escaped: 0, moves: 0, decoys: 0, prudent: 0,
  peak: 0, peakAt: 0, peakShow: null, peakCity: "", cities: [], shows: {}, genres: {}, byHour: Array.from({ length: 24 }, () => 0), byShow: {}, byCity: {}, nights: 0, prizes: 0, duels: 0, top: 0, log: [],
});
export type OnAirView = {
  now: number; open: boolean; name: string; motto: string; freq: number; city: string; clock: string; hour: number; day: DayKind; sky: string; night: boolean; port: boolean; here: string | null;
  place: PlaceId; power: number; prudence: number; quiet: boolean; ring: number; ringUp: number; fix: { x: number; y: number }; kit: Kit; short: boolean; relays: string[]; relayWhy: string | null; setup: Record<SetKey, string>; owned: string[]; sigla: { g: Genre; seed: number };
  grid: Record<DayKind, Cell[]>; onNow: Cell; line: string | null; listeners: Listener[]; fans: number; reach: number; crowd: number; hours: HourRow[]; box: number;
  mastery: Partial<Record<ShowId, number>>; live: { spec: LiveSpec } | null; voice: number; voiceMax: number; liveWhy: string | null;
  news: NewsRow[]; edition: EditionRow[]; letters: LetterView[]; wishes: { who: string; what: string; until: number }[]; guest: { name: string; topic: string } | null; guests: { id: string; name: string; trade: string; face: Face; trust: number; why: string | null }[];
  discs: string[]; stall: { id: string; cost: number; sold: boolean }[]; decoyAt: number; lookout: { name: string | null; why: string | null }; raid: Raid | null; stations: StationRow[]; week: { until: number; last: { place: number; cr: number } | null }; book: Book; white: boolean;
};
export type OnAirReply = { says: string; gains: string[]; bad: boolean; view: OnAirView; result?: LiveResult };
/** Il polso per il deck: in onda, un raid in corso, lettere da leggere. */
export type OnAirPulse = { on: boolean; g: Genre | null; raid: number | null; mail: number; name: string } | null;

// ------------------------------------------------------------------ la diretta
export type CueKind = "disco" | "voce" | "linea" | "sigla";
export const CUES: Record<CueKind, { label: string; key: string; color: string; note: string }> = {
  disco: { label: "Il disco", key: "1", color: "#4ad8ff", note: "sfuma e parti con il prossimo" },
  voce: { label: "Microfono", key: "2", color: "#ff5a6a", note: "tocca a te" },
  linea: { label: "Telefono", key: "3", color: "#4affa0", note: "metti in linea, o togli" },
  sigla: { label: "La sigla", key: "4", color: "#ffd23d", note: "quindici note tue" },
};
export const CUE_IDS = Object.keys(CUES) as CueKind[];
/** late: si vede soltanto all'ultimo, come una telefonata che prende una brutta piega. */
export type Cue = { t: number; k: CueKind; text: number; late?: boolean };
export type LiveSpec = { seed: number; secs: number; s: ShowId; g: Genre; cues: Cue[]; /** larghezza del verde, da una parte e dall'altra */ green: number; /** quanto perdonano i tasti */ slack: number };
export type LiveInput = { hits: [t: number, k: CueKind][]; knob: [t: number, v: number][] };
export type LiveResult = { score: number; marks: (0 | 1 | 2)[]; green: number; streak: number; perfect: number; stray: number };
export const LIVE_SECS = 48;
export const LATE_MS = 1500;
const PERFECT = 0.28;
const GOOD = 0.75;
const mulberry = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** La scaletta di una diretta: i tasti da premere e quando. Ogni programma ha il suo passo. */
export function liveSpec(seed: number, s: ShowId, g: Genre, kit: Kit): LiveSpec {
  const r = mulberry(seed);
  const show = SHOWS[s];
  const w: [CueKind, number][] = [["disco", 1 + show.mus * 5], ["voce", show.mic ? 3.4 - show.mus * 1.6 : 0.7], ["linea", s === "telefonate" || s === "quiz" ? 4 : s === "annunci" || s === "sport" ? 2.4 : 0.8], ["sigla", 1]];
  const sum = w.reduce((n, x) => n + x[1], 0);
  const draw = (): CueKind => { let x = r() * sum; for (const [k, n] of w) if ((x -= n) < 0) return k; return "disco"; };
  const cues: Cue[] = [{ t: 3, k: "sigla", text: Math.floor(r() * 4) }];
  let t = 3;
  while (t < LIVE_SECS - 6) {
    t += 1.9 + r() * (1.7 + show.mus);
    if (t > LIVE_SECS - 4) break;
    const k = draw();
    cues.push({ t: Math.round(t * 20) / 20, k, text: Math.floor(r() * 4) });
    // una telefonata su tre prende una brutta piega, e va tolta in fretta
    if (k === "linea" && r() < 0.42 && t < LIVE_SECS - 9) (t += 2.8 + r() * 1.6), cues.push({ t: Math.round(t * 20) / 20, k: "linea", text: Math.floor(r() * 4), late: true });
  }
  cues.push({ t: LIVE_SECS - 2, k: "sigla", text: Math.floor(r() * 4) });
  return { seed, secs: LIVE_SECS, s, g, cues, green: 0.13 + kit.mixer * 0.018 + (kit.mic === 3 ? 0.01 : 0), slack: 1 + (kit.mixer >= 2 ? 0.18 : 0) + kit.piatti * 0.06 };
}
/** Dove sta la lancetta: quello che entra nel banco cambia da solo, la manopola lo rimette a posto. */
export function needle(spec: Pick<LiveSpec, "seed">, t: number, knob: number): number {
  const z = (spec.seed % 991) / 991;
  const drift = Math.sin(t * (0.31 + z * 0.12) + z * 6.3) * 0.2 + Math.sin(t * (0.83 + z * 0.2) + z * 17) * 0.09 + Math.sin(t * 2.3 + z * 29) * 0.03;
  return Math.max(0, Math.min(1, 0.5 + drift + knob));
}
export const isLiveInput = (x: unknown): x is LiveInput => {
  const i = x as LiveInput;
  const num = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  return Boolean(i) && Array.isArray(i.hits) && Array.isArray(i.knob) && i.hits.length <= 200 && i.knob.length <= 1200 && i.hits.every((h) => Array.isArray(h) && num(h[0]) && CUE_IDS.includes(h[1])) && i.knob.every((k) => Array.isArray(k) && num(k[0]) && num(k[1]));
};
/** Il voto a un tasto premuto adesso: quale battuta prende, e quanto bene. */
export function hitOf(spec: LiveSpec, marks: readonly number[], t: number, k: CueKind): { i: number; m: 1 | 2 } | null {
  let best = -1;
  let bd = 99;
  spec.cues.forEach((c, i) => {
    if (marks[i] || c.k !== k) return;
    // quelle improvvise si vedono solo dal loro istante in poi: il conto parte da lì
    const d = c.late ? (t < c.t ? 99 : (t - c.t) / 2) : Math.abs(t - c.t);
    if (d < bd) (bd = d), (best = i);
  });
  if (best < 0 || bd > GOOD * spec.slack) return null;
  return { i: best, m: bd <= PERFECT * spec.slack || (spec.cues[best]!.late && bd <= 0.42) ? 2 : 1 };
}
export function judgeLive(spec: LiveSpec, input: LiveInput): LiveResult {
  const marks: (0 | 1 | 2)[] = spec.cues.map(() => 0);
  let stray = 0;
  for (const [t, k] of [...input.hits].sort((a, b) => a[0] - b[0])) {
    if (t < 0 || t > spec.secs + 1) continue;
    const h = hitOf(spec, marks, t, k);
    if (h) marks[h.i] = h.m;
    else stray += 1;
  }
  const knob = [...input.knob].sort((a, b) => a[0] - b[0]);
  let v = 0;
  let j = 0;
  let ok = 0;
  const n = spec.secs * 10;
  for (let i = 0; i < n; i += 1) {
    const t = i / 10;
    while (j < knob.length && knob[j]![0] <= t) v = Math.max(-0.5, Math.min(0.5, knob[j]![1])), (j += 1);
    if (Math.abs(needle(spec, t, v) - 0.5) <= spec.green) ok += 1;
  }
  const green = ok / n;
  let run = 0;
  let streak = 0;
  for (const m of marks) (run = m ? run + 1 : 0), (streak = Math.max(streak, run));
  const perfect = marks.filter((m) => m === 2).length;
  const cue = marks.reduce<number>((x, m) => x + (m === 2 ? 1 : m === 1 ? 0.7 : 0), 0) / marks.length;
  const score = Math.max(0, Math.min(100, Math.round(cue * 58 + green * 32 + (streak / marks.length) * 10 - Math.min(18, stray * 2))));
  return { score, marks, green: Math.round(green * 100) / 100, streak, perfect, stray };
}
/** Una mano che sa quello che fa, più o meno precisa: per le prove, e per capire quanto è difficile. */
export function liveBot(spec: LiveSpec, slip = 0, seed = 1): LiveInput {
  const r = mulberry(seed);
  const hits: LiveInput["hits"] = spec.cues.filter(() => r() >= slip * 0.35).map((c) => [Math.max(0, c.t + (c.late ? 0.35 + slip * r() : (r() - 0.5) * slip * 1.6)), c.k]);
  const knob: LiveInput["knob"] = [];
  let v = 0;
  for (let t = 0; t < spec.secs; t += 0.1) { const x = needle(spec, t, v) - 0.5; if (Math.abs(x) > spec.green * (0.4 + slip)) (v = Math.max(-0.5, Math.min(0.5, v - x * (0.7 - slip * 0.4)))), knob.push([t, v]); }
  return { hits, knob };
}
/** Che cosa succede in quella battuta: «guaio» è la telefonata da togliere in fretta. */
// ------------------------------------------------------------------ la diretta: che cosa succede a ogni tasto
export const CUE_TEXT: Record<"disco" | "voce" | "linea" | "guaio" | "sigla", string[]> = {
  disco: ["il disco sta finendo", "la prossima è già sul piatto", "ultimo ritornello", "sfuma, adesso"],
  voce: ["tocca a te", "due parole, dal cuore", "l'ora esatta", "presenta la prossima"],
  linea: ["c'è qualcuno in linea", "squilla il telefono", "una voce nuova", "chiamano dal porto"],
  guaio: ["sta dicendo un cognome!", "ha cominciato a cantare", "sta litigando con la zia", "vende enciclopedie!"],
  sigla: ["la sigla", "stacchetto", "le quindici note", "marchio della casa"],
};
export const liveWord = (n: number) => (n >= 92 ? "Memorabile" : n >= 75 ? "Bella puntata" : n >= 55 ? "Si è fatta ascoltare" : n >= 35 ? "Un po' storta" : "Meglio il disco");
