// La gente. Oltre ai trenta della scena e ai cento dell'anagrafe, il Reticolo è pieno di sconosciuti: in ogni città c'è chi
// apre un bar, chi guida un taxi, chi fa la guardia di notte. Ognuno ha un'agenda che si svolge all'ora vera della sua
// città, degli amici, un carattere, e ogni tanto una storia in cui si può mettere le mani.

import type { ShopDoor } from "./shops.ts";

/** Cosa sa fare per te una persona, quando si fida. */
export type Hand = "linea" | "chiavi" | "occhio" | "stampa" | "voce" | "merce";
export const HAND: Record<Hand, { label: string; what: string }> = {
  linea: { label: "Fai rallentare i trace", what: "per due ore i trace contro di te corrono più piano" },
  chiavi: { label: "Chiedi una porta aperta", what: "un badge da operatore, per un giorno, dove lavora" },
  occhio: { label: "Fai sparire un foglio", what: "il tuo calore scende" },
  stampa: { label: "Fai girare il tuo nome", what: "la tua fama sale, e in città lo leggono tutti" },
  voce: { label: "Chiedi un segreto", what: "un numero fuori elenco, o un colpo che qualcuno prepara" },
  merce: { label: "Chiedi un pezzo raro", what: "un oggetto per il tuo archivio" },
};

export type Shift = "ufficio" | "negozio" | "turni" | "notte" | "libero";
export type Trade = { id: string; label: string; kinds: string[]; shift: Shift; hand: Hand; w: number; side?: "red" | "blue"; subs?: RegExp; spot?: string };
/** I mestieri. Le etichette vanno bene per chiunque: niente maschile o femminile. subs: in che negozio o impianto ha senso; spot: dove lavora se in città non c'è un sistema adatto. */
export const TRADES: Trade[] = [
  { id: "centralino", label: "centralinista", kinds: ["telco"], shift: "turni", hand: "linea", w: 5, spot: "un centralino di provincia" },
  { id: "reti", label: "specialista di reti", kinds: ["telco", "corp", "lab"], shift: "ufficio", hand: "linea", w: 5 },
  { id: "elettricista", label: "elettricista", kinds: ["util"], shift: "negozio", hand: "linea", w: 3, spot: "una cabina elettrica" },
  { id: "consulente", label: "consulente", kinds: [], shift: "libero", hand: "linea", w: 3 },
  { id: "analista", label: "analista di sicurezza", kinds: ["corp", "bank", "gov"], shift: "ufficio", hand: "linea", w: 4, side: "blue" },
  { id: "guardia", label: "guardia giurata", kinds: ["corp", "bank", "lab", "mil", "edu", "gov"], shift: "notte", hand: "chiavi", w: 8, spot: "un parcheggio multipiano" },
  { id: "custode", label: "custode", kinds: ["edu", "gov", "med", "news"], shift: "turni", hand: "chiavi", w: 6, spot: "un condominio di venti piani" },
  { id: "contabile", label: "contabile", kinds: ["corp", "bank"], shift: "ufficio", hand: "chiavi", w: 5, spot: "uno studio senza targa" },
  { id: "archivista", label: "archivista", kinds: ["gov", "corp", "edu"], shift: "ufficio", hand: "chiavi", w: 4 },
  { id: "corsia", label: "assistente in corsia", kinds: ["med"], shift: "turni", hand: "chiavi", w: 4, spot: "un ambulatorio di quartiere" },
  { id: "agente", label: "agente di polizia", kinds: ["law"], shift: "turni", hand: "occhio", w: 5, side: "blue", spot: "un commissariato" },
  { id: "tribunale", label: "interprete in tribunale", kinds: ["law"], shift: "ufficio", hand: "occhio", w: 3 },
  { id: "pm", label: "pubblico ministero", kinds: ["law", "gov"], shift: "ufficio", hand: "occhio", w: 2, side: "blue" },
  { id: "sportello", label: "impiego allo sportello", kinds: ["gov"], shift: "ufficio", hand: "occhio", w: 4, spot: "un ufficio che chiude alle dodici" },
  { id: "giornalista", label: "giornalista", kinds: ["news"], shift: "ufficio", hand: "stampa", w: 5, spot: "una redazione di tre persone" },
  { id: "fotoreporter", label: "fotoreporter", kinds: ["news"], shift: "libero", hand: "stampa", w: 3 },
  { id: "dj", label: "DJ", kinds: ["shop", "news"], shift: "notte", hand: "stampa", w: 4, subs: /locale|dischi|radio|televisione/, spot: "un locale senza insegna" },
  { id: "musicista", label: "musicista", kinds: [], shift: "notte", hand: "stampa", w: 4, side: "red" },
  { id: "bar", label: "barista", kinds: ["shop"], shift: "notte", hand: "voce", w: 7, subs: /bar|locale|hotel|albergo|caf/, spot: "un bar di periferia" },
  { id: "taxi", label: "tassista", kinds: [], shift: "turni", hand: "voce", w: 7 },
  { id: "croupier", label: "croupier", kinds: ["shop"], shift: "notte", hand: "voce", w: 2, subs: /casin/, spot: "una bisca nel retro di un barbiere" },
  { id: "docente", label: "docente", kinds: ["edu"], shift: "ufficio", hand: "voce", w: 4, spot: "una scuola serale" },
  { id: "matricola", label: "matricola", kinds: ["edu"], shift: "ufficio", hand: "voce", w: 7, side: "red", spot: "una facoltà occupata" },
  { id: "metro", label: "macchinista della metropolitana", kinds: ["util"], shift: "turni", hand: "voce", w: 3, subs: /metropolitana|traffico/, spot: "una linea della metropolitana" },
  { id: "estetista", label: "estetista", kinds: [], shift: "negozio", hand: "voce", w: 3 },
  { id: "chef", label: "chef", kinds: ["shop"], shift: "notte", hand: "voce", w: 4, subs: /pizzeria|noodle|hotel|locale|bar/, spot: "una cucina senza finestre" },
  { id: "corriere", label: "corriere in moto", kinds: [], shift: "negozio", hand: "merce", w: 6 },
  { id: "porto", label: "gruista al porto", kinds: ["util"], shift: "turni", hand: "merce", w: 3, subs: /porto/, spot: "un molo di carico" },
  { id: "elettronica", label: "commerciante d'elettronica", kinds: ["shop"], shift: "negozio", hand: "merce", w: 6, subs: /computer|hardware|dischi|magazzino|giochi|video|pegni/, spot: "una bancarella di cavi" },
  { id: "farmacia", label: "farmacista", kinds: ["med"], shift: "negozio", hand: "merce", w: 3, subs: /farmacia|clinica|ospedale/, spot: "una farmacia di turno" },
  { id: "camion", label: "camionista", kinds: [], shift: "turni", hand: "merce", w: 4 },
  { id: "cargo", label: "pilota di cargo", kinds: ["util"], shift: "libero", hand: "merce", w: 2, subs: /aeroporto|aereo/, spot: "una pista di provincia" },
  { id: "senza", label: "in cerca di lavoro", kinds: [], shift: "libero", hand: "merce", w: 6, side: "red" },
];
export const tradeById = new Map(TRADES.map((t) => [t.id, t]));

/** Il carattere decide come conviene prendere una persona: best funziona, bad rovina tutto, il resto così così. */
export type How = "ascolta" | "scherza" | "sodo" | "complimento" | "racconta";
export const HOW: Record<How, string> = { ascolta: "Ascolta", scherza: "Scherza", sodo: "Vai al sodo", complimento: "Fai un complimento", racconta: "Racconta di te" };
export type Temper = { id: string; label: string; best: How[]; bad: How };
export const TEMPERS: Temper[] = [
  { id: "secco", label: "di poche parole", best: ["sodo"], bad: "racconta" },
  { id: "ciarla", label: "parla volentieri", best: ["ascolta"], bad: "sodo" },
  { id: "guardingo", label: "si fida poco", best: ["racconta"], bad: "complimento" },
  { id: "allegro", label: "ride di tutto", best: ["scherza"], bad: "ascolta" },
  { id: "fretta", label: "sempre di corsa", best: ["sodo", "scherza"], bad: "racconta" },
  { id: "blu", label: "con la malinconia addosso", best: ["ascolta", "racconta"], bad: "scherza" },
  { id: "fiero", label: "con un orgoglio da vendere", best: ["complimento"], bad: "scherza" },
  { id: "curioso", label: "vuole sapere tutto", best: ["racconta", "ascolta"], bad: "sodo" },
];

/** Cosa sta facendo: l'etichetta, se è in linea, e dove si trova. */
export type Act = { label: string; on?: boolean; at: "casa" | "lavoro" | "fuori" };
export const ACTS: Record<string, Act> = {
  dorme: { label: "dorme", at: "casa" },
  sveglia: { label: "fa colazione", at: "casa" },
  strada: { label: "è per strada", at: "fuori" },
  lavoro: { label: "è al lavoro", at: "lavoro" },
  ronda: { label: "è di guardia", at: "lavoro" },
  giro: { label: "lavora in giro per la città", at: "fuori" },
  pranzo: { label: "è in pausa", at: "fuori" },
  cena: { label: "è a tavola", at: "casa" },
  spesa: { label: "fa la spesa", at: "fuori" },
  irc: { label: "è in linea su ReticoloNet", on: true, at: "casa" },
  bbs: { label: "è in linea con una BBS", on: true, at: "casa" },
  scarica: { label: "scarica qualcosa di enorme", on: true, at: "casa" },
  codice: { label: "scrive codice", on: true, at: "casa" },
  saldatore: { label: "ha il saldatore in mano", at: "casa" },
  radio: { label: "ascolta le onde corte", at: "casa" },
  scacchi: { label: "gioca a scacchi per modem", on: true, at: "casa" },
  ansi: { label: "disegna in ANSI", on: true, at: "casa" },
  tracker: { label: "compone un modulo a quattro canali", at: "casa" },
  corsa: { label: "corre al parco", at: "fuori" },
  palestra: { label: "è in palestra", at: "fuori" },
  cinema: { label: "è al cinema", at: "fuori" },
  bar: { label: "è al bar", at: "fuori" },
  giochi: { label: "è in sala giochi", at: "fuori" },
  concerto: { label: "è a un concerto", at: "fuori" },
  legge: { label: "legge un libro", at: "casa" },
  cucina: { label: "cucina", at: "casa" },
  piante: { label: "cura le piante sul balcone", at: "casa" },
  gatto: { label: "litiga col gatto", at: "casa" },
  tv: { label: "guarda la televisione", at: "casa" },
  cane: { label: "porta fuori il cane", at: "fuori" },
  karaoke: { label: "canta al karaoke", at: "fuori" },
  carte: { label: "gioca a carte", at: "fuori" },
  foto: { label: "fotografa insegne al neon", at: "fuori" },
  telefono: { label: "è al telefono con la famiglia", at: "casa" },
  incontro: { label: "è con qualcuno", at: "fuori" },
  corso: { label: "segue un corso serale", at: "fuori" },
  visita: { label: "è dal medico", at: "fuori" },
  colloquio: { label: "è a un colloquio", at: "fuori" },
  ritrovo: { label: "è a un ritrovo", at: "fuori" },
  colpo: { label: "sta combinando qualcosa", on: true, at: "casa" },
  questura: { label: "è in un caffè vicino alla questura", at: "fuori" },
  viaggio: { label: "è in viaggio", at: "fuori" },
  trasferta: { label: "è in trasferta", at: "fuori" },
  cella: { label: "è in custodia", at: "fuori" },
  // quello che decide il tempo (server/crowd.ts, slotNow)
  riparo: { label: "aspetta che spiova", at: "fuori" },
  neve: { label: "gioca con la neve", at: "fuori" },
  fresco: { label: "cerca un po' di fresco", at: "fuori" },
  cappello: { label: "rincorre un cappello", at: "fuori" },
};

export type Weather = "sereno" | "nuvole" | "pioggia" | "temporale" | "nebbia" | "neve" | "vento" | "afa";
export const WEATHER: Record<Weather, string> = {
  sereno: "cielo sereno", nuvole: "nuvole basse", pioggia: "piove", temporale: "temporale", nebbia: "nebbia", neve: "nevica", vento: "tira vento", afa: "caldo umido",
};

/** I ritrovi: quando si fanno (giorno della settimana, ore), e cosa ne ricavi se passi. */
/** Quello che si porta a casa da un ritrovo. */
export type Give = "pezzo" | "raro" | "segreto" | "fama" | "xp" | "nodi" | "calore" | "poker" | "tavola" | "gente";
export type Gather = { id: string; label: string; days: number[]; from: number; hours: number; hobby: string[]; give: Give; gain: string; at: string[] | null };
const G = (id: string, label: string, days: number[], from: number, hours: number, hobby: string[], give: Give, gain: string, at: string[] | null = null): Gather => ({ id, label, days, from, hours, hobby, give, gain, at });
/** I ritrovi: ogni giorno della settimana ne ha di diversi (0 = domenica). Senza un posto suo, si sta dove capita. */
export const GATHERS: Gather[] = [
  G("mercatino", "Mercatino dell'elettronica", [6], 9, 5, ["saldatore", "radio", "spesa"], "pezzo", "un pezzo a poco prezzo", ["in piazza", "sotto i portici"]),
  G("cabine", "Ritrovo alle cabine telefoniche", [5], 17, 3, ["bbs", "irc", "scarica"], "segreto", "un numero che non è sugli elenchi", ["alla stazione", "in piazza"]),
  G("demo", "Demo party", [6], 20, 4, ["codice", "tracker", "ansi"], "fama", "fama"),
  G("lan", "Nottata in rete locale", [5, 6], 19, 5, ["giochi", "scarica", "codice"], "xp", "esperienza"),
  G("raduno", "Raduno di radioamatori", [0], 10, 4, ["radio", "saldatore"], "nodi", "qualche nodo nuovo", ["su una collina", "sul tetto di un garage"]),
  G("scacchi", "Torneo di scacchi", [3], 19, 3, ["scacchi", "legge"], "xp", "esperienza"),
  G("concerto", "Concerto in un magazzino", [4, 5, 6], 21, 3, ["concerto", "karaoke", "tracker"], "gente", "nuove conoscenze", ["in un magazzino"]),
  G("cineforum", "Cineforum", [2], 20, 3, ["cinema", "legge", "foto"], "calore", "due ore senza pensare: il calore scende", ["in un ex cinema", "in un'aula vuota"]),
  G("asta", "Asta di rottami", [4], 15, 3, ["saldatore", "spesa", "foto"], "raro", "un pezzo raro, se paghi", ["in un deposito", "al porto"]),
  G("conferenza", "Conferenza sulla sicurezza", [2, 3], 9, 4, ["codice", "legge"], "xp", "esperienza", ["in un albergo", "in un'aula magna"]),
  G("assemblea", "Assemblea di quartiere", [1], 18, 2, ["piante", "cane", "telefono"], "segreto", "le voci della città", ["in un cortile", "in una palestra"]),
  G("sysop", "Cena dei sysop", [6, 0], 20, 3, ["bbs", "irc", "cucina"], "tavola", "la fiducia di chi conta", ["in una trattoria"]),
  G("partita", "Partita al campetto", [0, 3], 15, 2, ["corsa", "palestra", "cane"], "gente", "nuove conoscenze", ["al campetto"]),
  G("poker", "Tavolo di poker nel retro", [1, 4], 22, 3, ["carte", "bar"], "poker", "soldi, o niente", ["nel retro di un bar"]),
  G("saldature", "Serata di saldature", [1, 3], 19, 3, ["saldatore", "radio"], "pezzo", "un pezzo a poco prezzo", ["in uno scantinato", "in un'officina"]),
  G("lettura", "Lettura di fantascienza", [2, 0], 18, 2, ["legge", "scacchi"], "calore", "due ore senza pensare: il calore scende", ["in libreria", "in biblioteca"]),
  G("karaoke", "Gara di karaoke", [2, 4], 21, 3, ["karaoke", "bar"], "fama", "fama", ["nel retro di un bar"]),
  G("maratona", "Maratona di programmazione", [5, 6], 18, 6, ["codice", "irc"], "xp", "esperienza", ["in un'aula vuota", "in un magazzino"]),
  G("baratto", "Scambio di floppy", [1, 4], 17, 2, ["scarica", "bbs", "giochi"], "segreto", "un numero che non è sugli elenchi", ["alla stazione", "davanti a una scuola"]),
  G("stelle", "Notte delle stelle", [2, 5], 22, 3, ["foto", "radio"], "calore", "un po' di buio vero: il calore scende", ["su una collina", "sul tetto di un garage"]),
  G("cucina", "Cena in cortile", [0, 3], 19, 3, ["cucina", "piante"], "gente", "nuove conoscenze", ["in un cortile"]),
  G("robot", "Battaglia di robot fatti in casa", [6], 16, 3, ["saldatore", "giochi"], "raro", "un pezzo raro, se paghi", ["in un deposito", "in una palestra"]),
  G("cablaggio", "Giro notturno delle centraline", [1, 3], 23, 1, ["radio", "bbs"], "nodi", "qualche nodo nuovo", ["in un sottopasso"]),
  G("sala", "Torneo in sala giochi", [2, 5], 17, 3, ["giochi"], "fama", "fama", ["in sala giochi"]),
  G("fanzine", "Chiusura della fanzine", [4], 18, 4, ["ansi", "legge", "foto"], "segreto", "le voci della città", ["in uno scantinato", "in tipografia"]),
  G("corsa", "Corsa all'alba", [1, 5], 6, 1, ["corsa", "cane"], "calore", "aria fresca: il calore scende", ["sul lungofiume", "al parco"]),
  G("cimeli", "Mostra di computer d'epoca", [0, 4], 11, 5, ["saldatore", "legge", "giochi"], "xp", "esperienza", ["in un museo", "in una palestra"]),
  G("dama", "Dama e chiacchiere al parco", [2, 3], 10, 3, ["scacchi", "piante"], "gente", "nuove conoscenze", ["al parco"]),
];
/** A quante persone ci si affeziona, e quanto costa andare a un ritrovo lontano da casa. */
export const GATHER_MAX_DAY = 3;
export const travelCost = (dist: number) => (dist < 4 ? 0 : Math.round((40 + dist * 2.5) / 10) * 10);

export const TRUST = { agenda: 20, intro: 25, hand: 30, plans: 35, friend: 60 } as const;
export const trustName = (t: number) => (t >= 80 ? "di famiglia" : t >= 60 ? "amicizia vera" : t >= 30 ? "buona" : t >= 15 ? "ci si conosce" : t > 0 ? "di vista" : t < -10 ? "ti evita" : "nessuna");
export const TALK_H = 4;
export const DRINK_COST = 60;
export const DRINK_TRUST = 6;
export const HAND_TRUST = 15; // la fiducia che si spende per un piacere
export const HAND_H = 24;
export const LINE_TRACE = 0.85;
export const LINE_H = 2;
export const KNOW_MAX = 150;
export const HELP_COST = 200;

// ------------------------------------------------------------------ quello che vede il client
export type Slot = { from: number; to: number; act: string; place: string | null; nodeId?: string | null; with?: string | null };
/** Il volto di un abitante: il ritratto e i colori della figurina stanno sotto il suo id. */
export type Face = { id: string; sex: "m" | "f" };
/** Uno per strada: finché non ci parli, di lui sai solo il mestiere. */
export type StreetRow = { id: string; name: string | null; handle: string | null; trade: string; act: string; place: string | null; trust: number; face: Face; story: boolean };
export type CityRow = { city: string; x: number; y: number; up: number; on: number; all: number };
export type Moment = { id: string; at: number; pid: string | null; who: string; sub: string; text: string; tone: "vita" | "rete" | "colpo" | "storia" | "ritrovo" | "posto"; known: boolean };
export type GatherRow = { id: string; kind: string; label: string; gain: string; city: string; place: string; from: number; to: number; live: boolean; people: number; cost: number; gone: boolean; mine: boolean };
export type StoryOpt = { id: string; label: string; note: string | null; why: string | null };
export type StoryRow = {
  id: string;
  title: string;
  city: string;
  cast: { id: string; name: string; trade: string; trust: number; face: Face }[];
  hist: { at: number; text: string }[];
  until: number | null; // quando si muove da sola
  opts: StoryOpt[];
  job: { title: string; until: number } | null; // il lavoro che hai preso per questa storia
  chosen: string | null;
  end: "bene" | "male" | "così" | null;
};
export type CrowdNow = {
  at: number;
  up: number;
  on: number;
  all: number;
  out: number; // per strada
  jobs: number; // colpi in corso
  met: number; // quanti ne conosci
  cities: CityRow[];
  calls: { x1: number; y1: number; x2: number; y2: number }[];
  moments: Moment[];
  gathers: GatherRow[];
  stories: StoryRow[];
  past: { title: string; city: string; text: string; at: number; end: string }[];
  home: string;
  friends: StreetRow[];
  line: number; // fino a quando i tuoi trace corrono più piano
};
/** Il polso della gente, per la mappa: solo numeri e telefonate. */
export type CrowdPulse = Pick<CrowdNow, "at" | "up" | "on" | "all" | "out" | "jobs" | "cities" | "calls">;
export type Sign = { nodeId: string; label: string; kind: string };
export type StreetView = { city: string; clock: string; hour: number; day?: number; weather: Weather; people: StreetRow[]; /** il furgone della rivista è qui sotto */ lone?: boolean; asleep: number; working: number; home: number; signs: Sign[]; all: number; shops: ShopDoor[] };
export type PlanRow = { pid: string; who: string; org: string; nodeId: string; at: number; helped: boolean; told: boolean };
export type PersonView = {
  id: string;
  name: string;
  handle: string | null;
  age: number;
  trade: string;
  city: string;
  clock: string;
  face: Face;
  trust: number;
  met: boolean;
  temper: string | null; // il carattere, quando l'hai capito
  act: string;
  place: string | null;
  with: string | null;
  /** quello che un'indagine ha insegnato: che mano usa, che scarpe porta… */
  signs?: string[];
  works: { nodeId: string | null; name: string } | null;
  say: string;
  talk: { how: How[]; why: string | null; until: number | null };
  drink: string | null; // perché non si può, o null
  hand: { kind: Hand; why: string | null; until: number | null };
  intro: string | null;
  agenda: Slot[] | null;
  hour: number;
  friends: { id: string; name: string; tie: string; known: boolean }[];
  likes: string[];
  about: string;
  plan: PlanRow | null;
  story: string | null;
  notes: string[]; // ultime cose che gli sono successe
};
export type NodeCrowd = { here: StreetRow[]; guard: { name: string | null; on: boolean; why: string } | null };
