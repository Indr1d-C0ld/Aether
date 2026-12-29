// Le immagini a scansione lenta: come sono fatti i formati, chi trasmette, che cosa si vede, come si riceve, si raddrizza e si legge.
// Un'immagine non è un file: è l'elenco di quello che c'era, più le venti strisce con cui è arrivata. Ogni schermo la ridisegna uguale.
// Le stazioni nascono in server/slow-gen.ts. Formati, note e frequenze sono di fantasia.
import type { Weather } from "./crowd.ts";
import { TURNS, at, dayOf, frac, mark, turnOf, TURN, DAY, RULES, type RuleId, type CaseCard } from "./numbers.ts";
import { partOf, type Part, type Pic } from "./photo.ts";
import type { Shape } from "./robot.ts";

export { TURNS, TURN, DAY, at, dayOf, turnOf, frac, mark, RULES };
export type { RuleId, CaseCard };
export const SW = 240;
export const SH = 160;
/** Venti strisce da otto righe. */
export const STEPS = 20;
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));

// ------------------------------------------------------------------ i formati
export type ModeId = "lampo" | "carbone" | "cartolina" | "marinaio" | "brughiera" | "valzer" | "fiume" | "treccia" | "ragnatela" | "vetrata" | "velluto" | "eterno";
/** secs: quanto dura; order: in che ordine viaggiano le tinte; px: larghezza di un punto; tough: quanto regge le evanescenze; weave: riempie a strisce alterne; len: lunghezza della riga, che si riconosce quando si sbaglia formato. */
export type Mode = { label: string; note: string; secs: number; order: "grigio" | "rgb" | "gbr" | "luce"; px: 1 | 2 | 3; tough: number; weave: boolean; len: number; beat: number };
export const MODES: Record<ModeId, Mode> = {
  lampo: { label: "Lampo", note: "Otto secondi, niente colori, e i punti si contano a mano. Arriva quasi sempre.", secs: 12, order: "grigio", px: 3, tough: 0.8, weave: false, len: 200, beat: 9 },
  carbone: { label: "Carboncino", note: "In grigio, ma con calma: sembra disegnato col gesso su una lavagna.", secs: 20, order: "grigio", px: 1, tough: 0.55, weave: false, len: 214, beat: 7 },
  cartolina: { label: "Cartolina", note: "Il più usato: tre tinte, una dopo l'altra, sempre nello stesso ordine.", secs: 26, order: "gbr", px: 1, tough: 0.4, weave: false, len: 240, beat: 5 },
  marinaio: { label: "Marinaio", note: "Come la cartolina, a metà tempo e con metà dei punti.", secs: 18, order: "gbr", px: 2, tough: 0.5, weave: false, len: 226, beat: 8 },
  brughiera: { label: "Brughiera", note: "La battuta cade fra il blu e il rosso, non a fine riga. Chi non lo sa vede doppio.", secs: 28, order: "rgb", px: 1, tough: 0.42, weave: false, len: 252, beat: 4.6 },
  valzer: { label: "Valzer", note: "Tre battute per riga, e la prima è più lunga.", secs: 22, order: "rgb", px: 2, tough: 0.5, weave: false, len: 232, beat: 6 },
  fiume: { label: "Fiume", note: "Prima la luce, poi le tinte in acquerello. Le facce vengono bene, le insegne meno.", secs: 24, order: "luce", px: 1, tough: 0.45, weave: false, len: 246, beat: 5.5 },
  treccia: { label: "Treccia", note: "Le righe pari, poi le dispari. Se ne perdi metà, resta metà dappertutto.", secs: 26, order: "rgb", px: 2, tough: 0.72, weave: true, len: 220, beat: 7.5 },
  ragnatela: { label: "Ragnatela", note: "Intrecciata, in grigio, senza battute di riga. Regge anche i temporali.", secs: 20, order: "grigio", px: 2, tough: 0.9, weave: true, len: 208, beat: 6.6 },
  vetrata: { label: "Vetrata", note: "I colori sono pochi e pieni, come i vetri di una chiesa.", secs: 24, order: "gbr", px: 2, tough: 0.55, weave: false, len: 236, beat: 5.2 },
  velluto: { label: "Velluto", note: "La trasmissione delle grandi occasioni: tutto si vede, se il cielo collabora.", secs: 38, order: "luce", px: 1, tough: 0.22, weave: false, len: 262, beat: 3.4 },
  eterno: { label: "Eterno", note: "Finissimo e lentissimo. Nel frattempo si può preparare il caffè, e berlo.", secs: 48, order: "rgb", px: 1, tough: 0.12, weave: false, len: 270, beat: 2.8 },
};
export const MODE_IDS = Object.keys(MODES) as ModeId[];

// ------------------------------------------------------------------ chi trasmette
export type KindId = "radio" | "faro" | "polo" | "nave" | "ripetitore" | "scuola" | "telefoto" | "belvedere" | "osservatorio" | "gatti" | "parati" | "burlone" | "disturbo" | "spedizione" | "macchina" | "ignota";
/** kw: la potenza; place: dove sta, quando non è una città. */
export const KINDS: Record<KindId, { label: string; note: string; kw: number; place: string | null; color: string }> = {
  radio: { label: "Una persona alla radio", note: "Una stanza, una macchina fotografica, e la voglia di farti vedere qualcosa.", kw: 0.9, place: null, color: "#ffb42e" },
  faro: { label: "Il faro che si annoia", note: "Ogni tanto manda quello che vede dalla lanterna. Cioè quasi sempre la stessa cosa.", kw: 1.4, place: null, color: "#ffe08a" },
  polo: { label: "La base al polo", note: "Sei mesi di giorno, sei di notte, e dodici di fagioli.", kw: 3, place: "la base Meridiana, in Antartide", color: "#9ad8ff" },
  nave: { label: "La nave", note: "Non dice dove va. Dice che cosa c'è per cena.", kw: 2, place: "una nave, in mezzo all'oceano", color: "#5ab0ff" },
  ripetitore: { label: "Il ripetitore", note: "Rimanda tutto quello che sente, compreso quello che era meglio non sentire.", kw: 2.4, place: null, color: "#b0b8d0" },
  scuola: { label: "La scuola", note: "Il doposcuola di radio. I disegni li fanno loro, la manopola la gira la maestra.", kw: 0.8, place: null, color: "#ff9ac0" },
  telefoto: { label: "Le telefoto", note: "Un'agenzia di stampa manda le fotografie ai giornali. Il formato è lo stesso di tutti: basta accorgersene.", kw: 5, place: null, color: "#e8e0c8" },
  belvedere: { label: "Il Belvedere", note: "Tre persone, sei oblò e una lattuga. Nei giorni di festa mandano le serie.", kw: 1.6, place: "il Belvedere, sopra le nostre teste", color: "#7ae0ff" },
  osservatorio: { label: "L'osservatorio", note: "Una fotografia a notte, se non è nuvolo. È sempre nuvolo, tranne quando dormono.", kw: 1.2, place: null, color: "#b08aff" },
  gatti: { label: "Chi colleziona gatti", note: "Manda gatti. Vuole gatti. Non accetta cani, ma ne parla con rispetto.", kw: 0.9, place: null, color: "#ff8a5a" },
  parati: { label: "Il tecnico delle prove", note: "Solo monoscopi e campioni di colore. Sostiene che siano la forma d'arte più pura.", kw: 1.8, place: null, color: "#6ae08a" },
  burlone: { label: "Il burlone", note: "Le sue fotografie sono vere. Quasi del tutto.", kw: 1, place: null, color: "#ffd23d" },
  disturbo: { label: "Il disturbatore", note: "Trasmette sopra agli altri. Dice che è un'opera.", kw: 2.2, place: null, color: "#ff5a5a" },
  spedizione: { label: "La spedizione", note: "Un generatore, una tenda, e una pianta che nessuno ha ancora chiamato in nessun modo.", kw: 0.7, place: "una spedizione, lontano da tutto", color: "#8ad05a" },
  macchina: { label: "La macchina dimenticata", note: "Punta la telecamera, scatta, trasmette. Il parcheggio che sorveglia è stato chiuso.", kw: 1.1, place: null, color: "#c0a080" },
  ignota: { label: "Senza nominativo", note: "Nessuna sigla, nessun saluto. Solo l'immagine.", kw: 1.8, place: null, color: "#ff7a8a" },
};
export const KIND_IDS = Object.keys(KINDS) as KindId[];
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export const GRADES: Record<Grade, { label: string; color: string }> = { 1: { label: "consueta", color: "#a8b4cc" }, 2: { label: "frequente", color: "#7ad08a" }, 3: { label: "insolita", color: "#5ac8ff" }, 4: { label: "rara", color: "#c89aff" }, 5: { label: "rarissima", color: "#ffd23d" }, 6: { label: "non classificata", color: "#ff7a8a" } };

// ------------------------------------------------------------------ i difetti: quello che ogni apparecchio ci mette di suo
export const FLAWS = {
  niente: "Nessun difetto. È quasi sospetto.", ronzio: "Due fasce chiare salgono piano: è la corrente di casa.", verde: "Il verde manca, e i prati sono viola.", rosso: "Il rosso è rimasto indietro di due punti.", stanco: "Il tubo è stanco: agli angoli è già sera.", eco: "Tutto ha un gemello pallido, un po' più a destra.",
  capello: "C'è un capello sull'obiettivo, da anni.", dito: "In un angolo c'è un dito.", caffe: "Una tazza è passata di lì, e ha lasciato la firma.", mosca: "Una mosca. Sempre la stessa, o sempre un'altra.", salto: "Una riga ogni dodici salta il suo turno.", tremolio: "Le righe tremano, come lette in autobus.",
  specchio: "È tutto a rovescio, e nessuno gliel'ha mai detto.", lavato: "I neri sono grigi: sembra ieri.", duro: "Solo bianchi e neri convinti, niente mezze misure.", freddo: "Tutto tira al blu.", caldo: "Tutto tira all'arancio.", bruciato: "Una macchia bianca al centro, dove una volta c'è stato il sole.",
  griglia: "Una rete sottile, come una zanzariera.", storto: "La cartolina davanti all'obiettivo è storta.", coda: "In fondo restano tre righe dell'immagine di prima.", polvere: "Polvere, molta, e affezionata.", piega: "Una piega attraversa tutto, da parte a parte.", timbro: "Un timbro illeggibile, sempre nello stesso posto.",
} as const;
export type FlawId = keyof typeof FLAWS;
export const FLAW_IDS = Object.keys(FLAWS) as FlawId[];

// ------------------------------------------------------------------ le cornici
export const FRAMES = {
  nuda: "Senza cornice", riga: "Una riga sottile", banda: "La banda con il nominativo", bianca: "Bordo bianco da fotografia", pellicola: "Pellicola", francobollo: "Francobollo", onde: "Onde", stelle: "Stelle", rombi: "Rombi", fiori: "Fiori agli angoli",
  oblo: "Oblò", finestra: "Una finestra", quaderno: "Foglio di quaderno", nastro: "Quattro pezzi di nastro", giornale: "Ritaglio di giornale", scacchi: "Scacchi", corda: "Corda da nave", circuito: "Piste di rame", neve: "Brina", telaio: "Telaio da diapositiva",
} as const;
export type FrameId = keyof typeof FRAMES;
export const FRAME_IDS = Object.keys(FRAMES) as FrameId[];

// ------------------------------------------------------------------ i soggetti disegnati apposta
export type GroupId = "polo" | "mare" | "scuola" | "stampa" | "orbita" | "stelle" | "erba" | "prova";
export const GROUPS: Record<GroupId, string> = { polo: "Dal polo", mare: "Dalla nave", scuola: "I disegni della scuola", stampa: "Le telefoto", orbita: "Dal Belvedere", stelle: "Dall'osservatorio", erba: "Dalla spedizione", prova: "Monoscopi" };
export const THEMES = {
  aurora: ["polo", "l'aurora sopra le antenne"], pinguini: ["polo", "quattro pinguini in riunione"], baracca: ["polo", "la baracca con la luce accesa"], gatto_neve: ["polo", "il gatto delle nevi, quello con i cingoli"], palo: ["polo", "il palo con tutte le direzioni"], fagioli: ["polo", "la dispensa, e sono tutti fagioli"],
  balena: ["mare", "una coda di balena"], cargo: ["mare", "un'altra nave, carica di scatole"], tramonto_mare: ["mare", "il sole che entra in acqua"], burrasca: ["mare", "un'onda più alta della prua"], delfini: ["mare", "tre delfini"], isola: ["mare", "un'isola che non è sulla carta"],
  casa_dis: ["scuola", "una casa, un sole, e un fumo che sale a molla"], drago_dis: ["scuola", "un drago molto gentile"], famiglia_dis: ["scuola", "la famiglia, in ordine di altezza"], razzo_dis: ["scuola", "un razzo con le tendine"], gatto_dis: ["scuola", "un gatto con cinque zampe"], mare_dis: ["scuola", "il mare, con dentro tutti"],
  stretta: ["stampa", "due persone che si stringono la mano"], gol: ["stampa", "il pallone già dentro"], taglio: ["stampa", "un nastro, un paio di forbici"], podio: ["stampa", "tre gradini e un inno"], treno_st: ["stampa", "il primo treno della linea nuova"], folla: ["stampa", "una piazza piena"],
  oblo_terra: ["orbita", "la Terra dall'oblò"], lattuga: ["orbita", "la lattuga, che ha messo una foglia"], alba_orb: ["orbita", "l'alba, la quarta di oggi"], tazza_orb: ["orbita", "una sfera di caffè che galleggia"], citta_orb: ["orbita", "una città di notte, da sopra"], braccio: ["orbita", "il braccio meccanico che saluta"],
  luna: ["stelle", "la Luna"], saturno: ["stelle", "il pianeta con gli anelli"], cometa: ["stelle", "una cometa"], nebulosa: ["stelle", "una nebulosa che sembra una testa di cavallo"], eclissi: ["stelle", "un'eclissi"], cupola: ["stelle", "la cupola, e le stelle che girano"],
  tenda: ["erba", "la tenda, il generatore, la lanterna"], rana: ["erba", "una rana che non ha paura"], rovine: ["erba", "una scala che scende sotto le radici"], fiore_x: ["erba", "un fiore senza nome"], fiume_x: ["erba", "il fiume, visto dalla canoa"], occhi: ["erba", "due occhi, oltre il fuoco"],
  barre: ["prova", "le barre dei colori"], cerchio: ["prova", "il monoscopio con il cerchio"], scacchiera: ["prova", "la scacchiera delle prove"], sfumata: ["prova", "la scala dei grigi"], uccello: ["prova", "il monoscopio con l'uccello"], attendere: ["prova", "«Attendere, prego»"],
} as const satisfies Record<string, readonly [GroupId, string]>;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const themesOf = (g: GroupId) => THEME_IDS.filter((t) => THEMES[t][0] === g);

// ------------------------------------------------------------------ i cartelli: le immagini che si compongono
export const GROUNDS = { notte: "Notte", alba: "Alba", mare: "Mare", prato: "Prato", neve: "Neve", mattoni: "Mattoni", scacchi: "Scacchi", raggi: "Raggi", carta: "Carta a quadretti", stelle: "Stelle", pioggia: "Pioggia", neon: "Griglia al neon" } as const;
export type GroundId = keyof typeof GROUNDS;
export const GROUND_IDS = Object.keys(GROUNDS) as GroundId[];
export const FIGURES = {
  gatto: ["Un gatto", "gatti"], gufo: ["Un gufo", "animali"], tazza: ["Una tazza", "cibo"], pizza: ["Una pizza", "cibo"], torta: ["Una torta", "cibo"], antenna: ["Un'antenna", "macchine"], valvola: ["Una valvola", "macchine"], floppy: ["Un dischetto", "macchine"], robot: ["Un robot", "macchine"], furgone: ["Un furgone", "macchine"],
  razzo: ["Un razzo", "spazio"], pianeta: ["Un pianeta", "spazio"], ufo: ["Qualcosa che vola", "strani"], occhio: ["Un occhio", "strani"], chiave: ["Una chiave", "strani"], polpo: ["Un polpo", "mare"], faro: ["Un faro", "mare"], ancora: ["Un'ancora", "mare"], sole: ["Il sole", "cielo"], nuvola: ["Una nuvola", "cielo"], fiore: ["Un fiore", "disegni"], cuore: ["Un cuore", "disegni"], mano: ["Una mano che saluta", "persone"], torre: ["Una torre", "citta"],
} as const satisfies Record<string, readonly [string, string]>;
export type FigureId = keyof typeof FIGURES;
export const FIGURE_IDS = Object.keys(FIGURES) as FigureId[];
/** Le scritte: una lista chiusa, perché arrivano ad altre persone. */
export const LINES = [
  "CIAO", "BUONGIORNO", "BUONANOTTE", "CHI ASCOLTA?", "ARRIVI BENE", "NON SI VEDE NIENTE", "GRAZIE", "AUGURI", "QUI PIOVE", "QUI NEVICA", "QUI SI CUOCE", "TUTTO BENE", "TORNO SUBITO", "CERCO GATTI", "OGGI TORTA", "VENTI LONTANI",
  "PROVA PROVA", "TI HO VISTO", "SCUSA IL RUMORE", "SALUTI DA QUI", "PRIMA VOLTA", "ANCORA IO", "MANDA IL MARE", "CHE ORE SONO LI?", "FATTO IN CASA", "NIENTE DI NUOVO", "BELLA QUELLA!", "UN'ALTRA!", "SPEGNI E DORMI", "A DOMANI",
] as const;
export type Sign = { ground: GroundId; figure: FigureId; line: number; hue: number };

// ------------------------------------------------------------------ che cosa c'è in un'immagine
export type RoomPic = { city: string; hour: number; sky: string; use: Record<string, string>; look: number; day: number; bot: Shape | null };
export type Subject =
  | { k: "foto"; pic: Pic }
  | { k: "tema"; id: ThemeId; hue: number; seed: number }
  | { k: "cartello"; sign: Sign }
  | { k: "stanza"; room: RoomPic }
  | { k: "robot"; shape: Shape; ground: GroundId }
  | { k: "pagina"; groups: string[] };
/** gen: quante volte è già stata ritrasmessa; patch: il pezzo rifatto; under: un'altra figura, in una sola tinta. */
export type Shot = { s: Subject; frame: FrameId; head: string; flaw: FlawId; gen: number; patch: { x: number; y: number; w: number; h: number } | null; under: { t: ThemeId; ch: 0 | 1 | 2 } | null; seed: number };

export type TopicId = "gatti" | "animali" | "cibo" | "citta" | "cielo" | "mare" | "spazio" | "macchine" | "persone" | "disegni" | "strani";
export const TOPICS: Record<TopicId, string> = { gatti: "gatti", animali: "animali", cibo: "cose da mangiare", citta: "città", cielo: "cieli e nuvole", mare: "mare", spazio: "spazio", macchine: "macchine e valvole", persone: "persone", disegni: "disegni", strani: "cose strane" };
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];
const OF_GROUP: Record<GroupId, TopicId> = { polo: "cielo", mare: "mare", scuola: "disegni", stampa: "persone", orbita: "spazio", stelle: "spazio", erba: "animali", prova: "macchine" };
const FOOD = new Set(["colazione", "caffe", "pancake", "pasta", "sushi", "curry", "tacos", "zuppa", "cuscus", "riso", "ravioli", "panino", "torta", "spesa", "thermos"]), GEARS_M = new Set(["linea", "codice", "ansi", "modulo", "saldatore", "radio", "tele", "microfono", "macchina", "telefono", "vinile"]);
export function topicOf(s: Subject): TopicId {
  if (s.k === "tema") return s.id === "pinguini" ? "animali" : s.id === "lattuga" || s.id === "fagioli" ? "cibo" : s.id === "occhi" || s.id === "rovine" ? "strani" : OF_GROUP[THEMES[s.id][0]];
  if (s.k === "cartello") return FIGURES[s.sign.figure][1] as TopicId;
  if (s.k === "stanza") return "persone"; if (s.k === "robot") return "macchine"; if (s.k === "pagina") return "strani";
  const p = s.pic; if (p.pet) return p.pet.sp === "gatto" ? "gatti" : "animali"; if (p.k === "cielo") return "cielo"; if (p.k === "bottega" || p.k === "stanza" || p.k === "tessere") return "persone";
  if (p.k === "tavolo") return FOOD.has(p.main ?? "") ? "cibo" : GEARS_M.has(p.main ?? "") ? "macchine" : "disegni"; return "citta";
}

// ------------------------------------------------------------------ le stazioni
export type StId = string;
export type Station = {
  id: StId; seed: number; call: string; kind: KindId; /** solo per chi non ha nominativo */ odd: "finestra" | "eco" | "pagina" | "muta" | null; grade: Grade; mode: ModeId; born: number; dies: number; city: string | null; lat: number; lon: number; kw: number;
  rule: RuleId; p: number; turns: number[]; khz: number; /** parla al ritrovo */ meet: boolean; frame: FrameId; flaw: FlawId; /** punti di scarto per riga: la firma dell'apparecchio */ slant: number; taste: TopicId; pid: string | null; twin: StId | null;
};
/** Il ritrovo: di giorno in alto, di notte in basso. */
export const MEET_DAY = 13_930, MEET_NIGHT = 6_930;
/** Il ritrovo che conviene adesso: quello più vicino alla fascia che arriva lontano. */
export const meetNow = (band: [number, number]): number => { const off = (k: number) => Math.max(0, band[0] - k, k - band[1]); return off(MEET_DAY) <= off(MEET_NIGHT) ? MEET_DAY : MEET_NIGHT; };
export type Airing = { st: StId; day: number; k: number; turn: number; khz: number };
export const airingsOn = (s: Station, day: number, night: (s: Station, ms: number) => boolean): Airing[] => (at(day, 0) + DAY <= s.born || at(day, 0) >= s.dies || !RULES[s.rule].on(day, s.p) ? [] : s.turns.map((turn, k) => ({ st: s.id, day, k, turn, khz: s.meet ? (night(s, at(day, turn)) ? MEET_NIGHT : MEET_DAY) : s.khz })));

// ------------------------------------------------------------------ ricevere
export type GearId = "filo" | "direttiva" | "quarzo" | "filtro" | "nastro" | "lampada" | "spinta" | "obiettivo";
export type Rig = { gain: number; wide: number; clean: number; /** quanto perdona l'inclinazione */ true_: number; tapes: number; kw: number; lens: number; looks: number };
export const GEARS: Record<GearId, { label: string; note: string; cost: number; rig: Partial<Rig> }> = {
  filo: { label: "Un filo sul tetto", note: "Diciotto metri, un isolatore, e un piccione che lo considera suo.", cost: 180, rig: { gain: 0.08 } },
  direttiva: { label: "Antenna direttiva", note: "Gira piano, cigola, e sente soltanto quello che guarda.", cost: 760, rig: { gain: 0.1, kw: 0.3 } },
  quarzo: { label: "Quarzo termostatato", note: "Batte il tempo in una scatola calda. Raddrizzare diventa quasi facile.", cost: 420, rig: { true_: 0.06 } },
  filtro: { label: "Filtro audio", note: "Toglie il fischio del vicino. Il vicino resta.", cost: 340, rig: { clean: 0.09, wide: 0.05 } },
  nastro: { label: "Registratore notturno", note: "Una bobina lunga come una notte. Prende il doppio delle immagini mentre dormi.", cost: 580, rig: { tapes: 2 } },
  lampada: { label: "Tavolo di luce", note: "Quattro neon sotto un vetro. Le magagne non sanno dove nascondersi.", cost: 480, rig: { looks: 1 } },
  spinta: { label: "Amplificatore", note: "Quando trasmette, le luci del pianerottolo abbassano gli occhi.", cost: 920, rig: { kw: 0.8 } },
  obiettivo: { label: "Obiettivo pulito", note: "Bastava un panno. Costa come un panno molto bravo.", cost: 260, rig: { lens: 1 } },
};
export const GEAR_IDS = Object.keys(GEARS) as GearId[];
export const rigOf = (l: readonly GearId[]): Rig => { const r: Rig = { gain: 0, wide: 0, clean: 0, true_: 0.05, tapes: 2, kw: 0.6, lens: 0, looks: 0 }; for (const g of l) for (const [k, n] of Object.entries(GEARS[g].rig) as [keyof Rig, number][]) r[k] += n; return r; };

/** Dove scivola la nota, striscia per striscia. */
export const driftOf = (seed: string): number[] => { const a = frac(`${seed}:a`) * 6.28, b = frac(`${seed}:b`) * 6.28, u = 0.6 + frac(`${seed}:u`) * 0.5; return Array.from({ length: STEPS }, (_, i) => Math.round((Math.sin(i * 0.38 * u + a) * 0.5 + Math.sin(i * 0.87 + b) * 0.24) * 1000) / 1000); };
export const fadeOf = (seed: string): number[] => { const a = frac(`${seed}:f`) * 6.28, u = 0.4 + frac(`${seed}:v`) * 0.4; return Array.from({ length: STEPS }, (_, i) => 0.5 + 0.5 * Math.sin(i * u + a)); };
export const okHand = (l: unknown): l is number[] => Array.isArray(l) && l.length === STEPS && l.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1.5);
export const okNarrow = (l: unknown): l is number[] => Array.isArray(l) && l.length === STEPS && l.every((n) => n === 0 || n === 1);
export const lineAt = (q: number, off: number, fade: number, mode: ModeId, narrow: number, rig: Rig) => clamp((q + rig.gain) * 1.3 * (1 - 0.8 * Math.min(1, (Math.abs(off) / (0.62 + rig.wide)) ** 2)) - (1 - fade) * Math.max(0, 0.46 - MODES[mode].tough * 0.4 - rig.clean) + (narrow ? 0.12 : 0));
export function linesOf(seed: string, hand: number[], narrow: number[], q: number, mode: ModeId, rig: Rig): { lines: number[]; tint: number[] } {
  const d = driftOf(seed), f = fadeOf(seed), r2 = (n: number) => Math.round(n * 100) / 100;
  return { lines: d.map((x, i) => r2(lineAt(q, hand[i]! - x, f[i]!, mode, narrow[i]!, rig))), tint: d.map((x, i) => r2(clamp(hand[i]! - x, -1, 1))) };
}
export const avg = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Da 0 a 100: quello che si legge sul bordo della cartolina. */
export const score = (l: readonly number[]) => Math.round(avg(l) * 100);
export const GOOD = 45;

// ------------------------------------------------------------------ il tavolo di luce
export const SLANT_MAX = 1;
/** Una riga letta con un formato sbagliato: di quanti punti scivola ogni riga. */
export const skewOf = (is: ModeId, guess: ModeId) => (is === guess ? 0 : (MODES[is].len - MODES[guess].len) * 0.55 || 7);
/** L'ordine in cui il formato scelto rimette le tinte. */
export const SWAP: Record<Mode["order"], [number, number, number]> = { rgb: [0, 1, 2], gbr: [1, 2, 0], luce: [0, 2, 1], grigio: [0, 0, 0] };

// ------------------------------------------------------------------ leggere
export type ReadId = "luce" | "tempo" | "strada" | "firma" | "copie" | "ritocco" | "fondo";
export const READS: Record<ReadId, { label: string; note: string }> = {
  luce: { label: "La luce", note: "Che momento della giornata è, là dentro? L'orologio universale fa il resto." },
  tempo: { label: "Il tempo", note: "Che cosa fa il cielo? In quel momento era così solo in certi posti." },
  strada: { label: "La strada", note: "Alberi, taxi, insegne: a quale di queste città somiglia?" },
  firma: { label: "L'inclinazione", note: "Ogni apparecchio sbaglia a modo suo. Due errori uguali, una mano sola." },
  copie: { label: "I passaggi", note: "Ogni copia di una copia perde qualcosa. Quante mani, prima della tua?" },
  ritocco: { label: "La grana", note: "Se un pezzo ha un fruscio diverso dal resto, qualcuno l'ha rifatto. Toccalo." },
  fondo: { label: "Le tinte", note: "Una sola delle tre può portare un'altra figura, sotto." },
};
export const READ_IDS = Object.keys(READS) as ReadId[];
/** Quali strade ha senso tentare su un'immagine: una patata non dice che ore sono. */
export const readsFor = (s: Shot, known: number): ReadId[] => { const p = s.s.k === "foto" ? s.s.pic : null, out = p && (p.k === "strada" || p.k === "cielo"); return READ_IDS.filter((r) => (r === "luce" || r === "tempo" ? out : r === "strada" ? out : r === "firma" ? known >= 3 : true)); };
export const SKIES: Weather[] = ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve", "vento", "afa"];
/** Quello che si distingue in una fotografia: il vento e l'afa hanno la faccia del sereno. */
export const lookOf = (w: Weather): Weather => (w === "vento" || w === "afa" ? "sereno" : w);

// ------------------------------------------------------------------ quello che si decide
export type FateId = "tieni" | "rendi" | "pubblica" | "guardia" | "ritocca";
export const FATES: Record<FateId, { label: string; note: string }> = {
  tieni: { label: "Tienila", note: "Nel cassetto, con la data. Chi la rivuole continuerà a chiedersi se ce l'hai tu." },
  rendi: { label: "Rendila", note: "Una busta, nessuna domanda. Le persone se ne ricordano." },
  pubblica: { label: "Pubblicala", note: "I giornali pagano. Domani la vedranno tutti, anche chi non doveva." },
  guardia: { label: "Portala alla Guardia", note: "Un modulo, un timbro, meno calore addosso a te e un po' di più a qualcun altro." },
  ritocca: { label: "Rimandala, cambiata", note: "Stesso nominativo, stessa inclinazione, un particolare in meno. Scotta." },
};
export const FATE_IDS = Object.keys(FATES) as FateId[];

// ------------------------------------------------------------------ le serie
export type SetRow = { id: string; label: string; note: string; need: readonly string[] };
const th = (g: GroupId) => themesOf(g).map((t) => `t:${t}`);
const c8 = (s: string) => s.split("|").map((c) => `c:${c}`);
export const SETS: SetRow[] = [
  { id: "polo", label: "Sei mesi di notte", note: "Tutto quello che si vede dalla base Meridiana.", need: th("polo") }, { id: "mare", label: "Giornale di bordo", note: "Sei immagini dalla nave che non dice dove va.", need: th("mare") }, { id: "scuola", label: "Appesi al frigorifero", note: "I sei disegni del doposcuola.", need: th("scuola") }, { id: "stampa", label: "Prima pagina", note: "Sei telefoto, prima che le vedano i giornali.", need: th("stampa") },
  { id: "orbita", label: "Sei oblò", note: "La serie del Belvedere, con l'attestato firmato a matita.", need: th("orbita") }, { id: "stelle", label: "Era sereno", note: "Sei notti fortunate all'osservatorio.", need: th("stelle") }, { id: "erba", label: "Oltre l'ultima strada", note: "Il quaderno della spedizione.", need: th("erba") }, { id: "prova", label: "Prove tecniche", note: "I sei monoscopi. Il tecnico si commuoverà.", need: th("prova") },
  { id: "gatti", label: "Tutti i gatti del mondo", note: "Un gatto per mantello, ed è una scusa.", need: [0, 1, 2, 3, 4, 5, 6].map((n) => `gatto:${n}`) }, { id: "arca", label: "L'arca", note: "Una bestia per specie.", need: ["gatto", "cane", "pappagallo", "tartaruga", "pesce", "criceto", "coniglio", "iguana"].map((x) => `pet:${x}`) }, { id: "cani", label: "Cani, e due pappagalli", note: "Loro non chiedono altro.", need: ["cane:0", "cane:1", "cane:2", "cane:3", "cane:4", "pappagallo:0", "pappagallo:1"] },
  { id: "cieli", label: "Sei cieli", note: "Lo stesso cielo, di sei umori.", need: ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve"].map((x) => `cielo:${x}`) }, { id: "strade", label: "Marciapiedi", note: "Una strada per ogni tempo che fa.", need: ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve"].map((x) => `strada:${x}`) }, { id: "ore", label: "Ventiquattr'ore", note: "Tetti e strade, dall'alba alla notte.", need: ["alba", "giorno", "tramonto", "notte"].flatMap((x) => [`cielo:${x}`, `strada:${x}`]) },
  { id: "modi", label: "Dodici modi di dirlo", note: "Un'immagine per ogni formato.", need: MODE_IDS.map((x) => `m:${x}`) }, { id: "mittenti", label: "La rubrica", note: "Dodici specie di stazioni.", need: ["radio", "faro", "polo", "nave", "ripetitore", "scuola", "telefoto", "belvedere", "osservatorio", "gatti", "parati", "macchina"].map((x) => `da:${x}`) }, { id: "gusti", label: "Un po' di tutto", note: "Dieci argomenti diversi.", need: ["gatti", "animali", "cibo", "citta", "cielo", "mare", "spazio", "macchine", "persone", "disegni"].map((x) => `su:${x}`) },
  { id: "europa", label: "Cartoline d'Europa", note: "Otto città, viste da chi ci abita.", need: c8("Londra|Parigi|Berlino|Madrid|Roma|Atene|Stoccolma|Lisbona") }, { id: "americhe", label: "Cartoline dalle Americhe", note: "Da nord a sud, senza aereo.", need: c8("New York|Chicago|Vancouver|Città del Messico|L'Avana|Lima|Rio de Janeiro|Buenos Aires") }, { id: "asia", label: "Cartoline dall'Asia", note: "Dove è già domani.", need: c8("Istanbul|Mumbai|Bangkok|Singapore|Hong Kong|Seul|Tokyo|Almaty") }, { id: "africa", label: "Cartoline dall'Africa", note: "Otto finestre aperte.", need: c8("Il Cairo|Lagos|Nairobi|Dakar|Casablanca|Accra|Luanda|Addis Abeba") },
  { id: "botteghe", label: "Saracinesche", note: "Otto botteghe, da dentro.", need: ["cafe", "libri", "pane", "fiori", "giochi", "dischi", "bar", "foto"].map((x) => `b:${x}`) }, { id: "piatti", label: "Pranzo per radio", note: "Otto piatti che non si possono assaggiare.", need: ["pasta", "sushi", "curry", "tacos", "zuppa", "riso", "ravioli", "torta"].map((x) => `o:${x}`) }, { id: "oggetti", label: "Sul banco", note: "Otto passatempi, in ordine sparso.", need: ["libro", "vinile", "codice", "scacchi", "saldatore", "radio", "cactus", "tele"].map((x) => `o:${x}`) }, { id: "piani", label: "Superfici", note: "Otto posti dove si appoggiano le cose.", need: ["scrivania", "cucina", "comodino", "banco", "balcone", "tavolino", "divano", "davanzale"].map((x) => `su-un:${x}`) },
  { id: "copie", label: "Copia di copia", note: "Una per ogni passaggio, più una rifatta e una con il doppio fondo.", need: ["gen:0", "gen:1", "gen:2", "gen:3", "patch", "under"] }, { id: "rarita", label: "Tutta la scala", note: "Dalla stazione di casa a quella senza nome.", need: ["g:1", "g:2", "g:3", "g:4", "g:5", "g:6"] }, { id: "cornici", label: "Corniciaio", note: "Dodici modi di finire un'immagine.", need: ["riga", "banda", "bianca", "pellicola", "francobollo", "onde", "stelle", "rombi", "fiori", "nastro", "scacchi", "telaio"].map((x) => `f:${x}`) },
  { id: "letture", label: "Occhio", note: "Un'immagine letta in ognuno dei sette modi.", need: READ_IDS.map((x) => `r:${x}`) }, { id: "zone", label: "Mi vedete?", note: "Una risposta da ogni angolo del mondo.", need: ["eu", "na", "sa", "af", "as", "oc"].map((x) => `z:${x}`) },
];
export const ZONES: Record<string, string> = { eu: "Europa", na: "Nord America", sa: "Sud America", af: "Africa", as: "Asia", oc: "Oceania" };
export const zoneOf = (lat: number, lon: number): string => (lon < -30 ? (lat > 12 ? "na" : "sa") : lon > 110 && lat < -10 ? "oc" : lon < 60 && lat > 35.5 && lon < 45 ? "eu" : lon < 42 && lat <= 35.5 && !(lon > 34 && lat > 12) ? "af" : "as");
/** Tutte le caselle che un'immagine può riempire. */
export function keysOf(x: { shot: Shot; mode: ModeId; kind: KindId | null; grade: Grade | null }): string[] {
  const { s } = x.shot, out = [`m:${x.mode}`, `su:${topicOf(s)}`, `gen:${Math.min(3, x.shot.gen)}`, `f:${x.shot.frame}`]; if (x.kind) out.push(`da:${x.kind}`); if (x.grade) out.push(`g:${x.grade}`);
  if (s.k === "tema") out.push(`t:${s.id}`);
  if (s.k === "foto") {
    const p = s.pic; if (p.k !== "tavolo") out.push(`c:${p.city}`); if (p.k === "cielo" || p.k === "strada") out.push(`${p.k}:${lookOf(p.w)}`, `${p.k}:${partOf(p.h)}`);
    if (p.shop) out.push(`b:${p.shop}`); if (p.main) out.push(`o:${p.main}`); if (p.set) out.push(`su-un:${p.set}`); if (p.pet) out.push(`pet:${p.pet.sp}`, `${p.pet.sp}:${p.pet.coat}`);
  }
  return out;
}

// ------------------------------------------------------------------ gradi, mostra
export const RANKS: [number, string][] = [[0, "Schermo nuovo"], [15, "Chi aspetta le righe"], [50, "Mano sulla nota"], [130, "Camera oscura"], [300, "Memoria visiva"], [600, "Occhio lungo"]];
export const rankOf = (n: number) => RANKS.reduce((a, [p], i) => (n >= p ? i : a), 0);
export const SHOWS: { topic: TopicId; title: string }[] = [
  { topic: "gatti", title: "Baffi" }, { topic: "cielo", title: "Quello che passa sopra" }, { topic: "citta", title: "Angoli di strada" }, { topic: "cibo", title: "Apparecchiato" }, { topic: "macchine", title: "Cose con le viti" }, { topic: "spazio", title: "Più in alto del tetto" }, { topic: "persone", title: "Gente" }, { topic: "mare", title: "Sale" }, { topic: "disegni", title: "Senza stare nei bordi" }, { topic: "animali", title: "Bestiario" },
];

// ------------------------------------------------------------------ fra server e pagina
export type Hot = { pid: string; name: string; why: string; until: number; done: FateId | null };
/** `mode` è quello vero: serve per disegnare l'errore quando se ne sceglie un altro. `sure`: l'intestazione si è sentita. */
export type Take = {
  id: string; key: string; shot: Shot; st: StId | null; by: string | null; pal: string | null; at: number; khz: number; city: string; mode: ModeId; sure: boolean; opts: ModeId[]; lines: number[]; tint: number[]; narrow: number[]; slant: number; shift: number;
  fixed: boolean; seen: boolean; auto: boolean; keep: boolean; reads: Partial<Record<ReadId, string>>; wait: number; asked: boolean; hot: Hot | null; about: string;
  /** già raddrizzata una volta, poi buttata e ripresa: non insegna niente di nuovo */ again?: boolean;
};
export type Quiz = { read: ReadId; opts: { id: string; label: string; pic?: Pic; slant?: number }[]; tap?: boolean };
export type StCard = { id: StId; call: string; seed: number; kind: KindId; grade: Grade; mode: ModeId; flaw: FlawId; takes: number; best: number; slant: number | null; cands: number | null; candList: string[]; place: string | null; city: string | null; lat: number | null; lon: number | null; wait: number; rule: RuleId | null; turns: number[]; khz: number; pid: string | null; twin: string | null; last: number; state: "in onda" | "in silenzio" };
export type PalCard = { id: string; name: string; face: string; city: string; trade: string; pts: number; level: number; sent: number; got: number; likes: TopicId[]; last: number; says: string };
export const PAL_LEVELS: [number, string][] = [[0, "un nominativo"], [3, "si ricorda di te"], [8, "ti aspetta"], [16, "di famiglia"], [30, "da una vita"]];
export const palLevel = (n: number) => PAL_LEVELS.reduce((a, [p], i) => (n >= p ? i : a), 0);
export type Echo = { id: string; at: number; who: string; pid: string | null; city: string; km: number; q: number; lines: number[]; mode: ModeId; says: string; shot: Shot; liked: boolean; player: boolean };
export type Signal = { id: string; khz: number; q: number; kind: "immagine" | "voce" | "musica" | "tasti" | "disturbo"; till: number; st: StId | null; by: string | null; done: boolean; meet: boolean; mode: ModeId | null };
export type Src = { id: string; label: string; s: Subject };
export type SlowView = {
  now: number; city: string; hour: number; w: Weather; kp: number; aboard: boolean; credits: number; handle: string; call: string; band: [number, number]; gear: GearId[]; rig: Rig; signals: Signal[]; takes: Take[]; stations: StCard[]; pals: PalCard[]; echoes: Echo[]; srcs: Src[];
  asked: { khz: number; free: boolean; until: number } | null; sent: number; sentMax: number; rest: number; leave: { from: number; until: number; got: number } | null; canLeave: boolean;
  keys: string[]; claimed: string[]; show: { week: number; title: string; topic: TopicId; until: number; mine: { take: string; pts: number; place: number } | null; last: { place: number; title: string } | null }; cases: CaseCard[]; casesAll: number; pts: number; rank: number; book: Record<string, number>; log: { at: number; text: string }[]; alive: number; towns: { city: string; lat: number; lon: number }[];
};
export type Play = { sig: string; seed: string; q: number; shot: Shot; mode: ModeId; sure: boolean; late: number; slant: number; shift: number; call: string };
export type SlowReply = { view: SlowView; says: string; gains: string[]; bad?: boolean; play?: Play; take?: string; quiz?: Quiz; echoes?: Echo[]; under?: ThemeId; got?: CaseCard | null };
export type SlowPulse = { tape: boolean; hot: boolean; echo: boolean } | null;
export type { Part };
