// Istantanee: il telefono in tasca. Davanzale, dove la gente appende le foto della sua giornata; la macchina fotografica; le
// indagini che si risolvono guardando bene. Una foto non è un file: è l'elenco di quello che c'era (città, ora, tempo, chi
// passava, che cosa stava sul tavolo), e ogni schermo la sviluppa da sé, sempre uguale.
import type { Face, How, StreetRow, Weather } from "./crowd.ts";
import type { DeptId } from "./places.ts";
import type { ShopKind } from "./shops.ts";
import type { Cls, Kind, LegRow, Style } from "./travel.ts";

export const PW = 240;
export const PH = 160;

// ------------------------------------------------------------------ che cosa c'è in una foto
export type PicKind = "strada" | "bottega" | "stanza" | "finestrino" | "tavolo" | "cielo" | "tessere";
/** Chi si vede: il volto e quello che stava facendo (l'etichetta, come la legge la strada). */
export type Seen = { id: string; face: Face; act: string };
export type SetId = "scrivania" | "cucina" | "comodino" | "banco" | "balcone" | "tavolino" | "divano" | "davanzale" | "letto";
export const SET_NAME: Record<SetId, string> = { scrivania: "una scrivania", cucina: "un tavolo di cucina", comodino: "un comodino", banco: "un banco da lavoro", balcone: "un balcone", tavolino: "il tavolino di un caffè", divano: "un divano", davanzale: "un davanzale", letto: "un letto fatto male" };
export type Pet = { sp: Species; coat: number; name: string; collar: number };
export type Species = "gatto" | "cane" | "pappagallo" | "tartaruga" | "pesce" | "criceto" | "coniglio" | "iguana";
export const SPECIES: Record<Species, { label: string; coats: string[] }> = {
  gatto: { label: "gatto", coats: ["tigrato", "nero", "rosso", "bianco", "a tre colori", "grigio", "siamese"] },
  cane: { label: "cane", coats: ["bassotto", "meticcio a macchie", "corgi", "nero dal petto bianco", "barboncino"] },
  pappagallo: { label: "pappagallo", coats: ["verde", "cenerino", "giallo e blu"] },
  tartaruga: { label: "tartaruga", coats: ["di terra", "d'acqua"] },
  pesce: { label: "pesce", coats: ["rosso", "bianco e rosso", "nero"] },
  criceto: { label: "criceto", coats: ["dorato", "grigio"] },
  coniglio: { label: "coniglio", coats: ["bianco", "marrone", "nero"] },
  iguana: { label: "iguana", coats: ["verde", "azzurra"] },
};
export const COLLARS = ["rosso", "blu", "giallo", "verde", "viola"];
export const petName = (p: { sp: Species; coat: number }) => `${SPECIES[p.sp].label} ${SPECIES[p.sp].coats[p.coat] ?? ""}`;
export const PETS_ALL = Object.values(SPECIES).reduce((n, s) => n + s.coats.length, 0);

export type Pic = {
  k: PicKind; city: string; h: number; day: number; w: Weather;
  /** il millisecondo della scena: fissa chi passa, dove sono le nuvole, quale autobus */
  t: number;
  /** l'angolo dell'inquadratura dentro la scena, e l'obiettivo: 1 normale, 2 da vicino */
  x: number; y: number; z: 1 | 2;
  who: Seen[];
  film?: FilmId; blur?: boolean;
  shop?: ShopKind; dept?: DeptId; lit?: boolean; signs?: string[]; up?: number;
  /** a bordo */
  ride?: { kind: Kind; style: Style; cls: Cls; line: string; leg: LegRow | null; seed: number };
  /** sul tavolo: dove, il soggetto, e le cose intorno */
  set?: SetId; main?: MainId; pet?: Pet; pose?: number; items?: ItemId[]; seed?: number;
};

/** Il soggetto di una foto sul tavolo. */
export const MAINS = {
  colazione: "la colazione", caffe: "un caffè", pancake: "una pila di pancake", pasta: "un piatto di pasta", sushi: "un vassoio di sushi", curry: "un curry", tacos: "tre tacos", zuppa: "una scodella di zuppa",
  cuscus: "un piatto di cuscus", riso: "una ciotola di riso", ravioli: "un cestello di ravioli", panino: "un panino alto così", torta: "una fetta di torta", libro: "un libro aperto", vinile: "un giradischi",
  linea: "uno schermo pieno di righe", codice: "del codice sullo schermo", ansi: "un disegno a caratteri", modulo: "un brano a quattro canali", scacchi: "una scacchiera", saldatore: "una scheda sul banco", radio: "una radio a onde corte",
  basilico: "un vaso di basilico", cactus: "un cactus in fiore", orchidea: "un'orchidea", tele: "un televisore acceso", carte: "una mano di carte", scarpe: "un paio di scarpe da corsa", pesi: "due manubri", microfono: "un microfono",
  macchina: "una macchina fotografica", telefono: "un telefono", spesa: "la spesa", gettoni: "un mucchio di gettoni", medicine: "le medicine", valigia: "una valigia aperta", thermos: "un thermos", bestia: "un animale",
} as const;
export type MainId = keyof typeof MAINS;
export const DISHES: MainId[] = ["pasta", "sushi", "curry", "tacos", "zuppa", "cuscus", "riso", "ravioli", "panino", "torta"];

/** Le cose intorno. Il nome è quello che si vede da lontano; la riga si legge solo con la lente. */
export type Item = { label: string; note: string };
export const ITEMS = {
  // queste non dovevano finire in una foto…
  pass: { label: "foglietto giallo", note: "Otto caratteri senza senso, e una freccia che punta allo schermo." },
  tess: { label: "cartellino", note: "Una tessera di lavoro, con la banda e il codice a barre tutti interi." },
  imbarco: { label: "biglietto", note: "Una carta d'imbarco per domani, con il codice bene in vista." },
  carta: { label: "tessera", note: "Sedici cifre in rilievo, un nome, una scadenza." },
  busta: { label: "busta", note: "Via, numero, scala e interno. E sotto: «da venerdì siamo via»." },
  turni: { label: "foglio a caselle", note: "I turni di guardia della settimana: nomi, giri, orari." },
  atto: { label: "fogli stampati", note: "«Riservato», in rosso, e sotto un elenco di cifre." },
  // …e queste, uguali da lontano, sono innocue
  lista: { label: "foglietto giallo", note: "Latte, uova, pile. «Pile» è sottolineato due volte." },
  fiera: { label: "cartellino", note: "Una fiera dell'elettronica di tre anni fa. Ormai è un ricordo." },
  bus: { label: "biglietto", note: "Una corsa semplice, già timbrata." },
  punti: { label: "tessera", note: "Nove timbri su dieci: manca un caffè." },
  lettera: { label: "busta", note: "Solo un nome di battesimo, e un cuore al posto dell'indirizzo." },
  partite: { label: "foglio a caselle", note: "Il calendario delle partite. Una è cerchiata in rosso." },
  ricetta: { label: "fogli stampati", note: "Una ricetta, con una macchia di sugo sul passaggio decisivo." },
  tazza: { label: "tazza", note: "Un alone segna il posto dove stava prima." },
  penna: { label: "penna", note: "Il cappuccio è stato masticato con metodo." },
  occhiali: { label: "occhiali", note: "Una stanghetta è tenuta da un giro di nastro." },
  chiavi: { label: "chiavi", note: "Tre chiavi e un pesce di latta. Nessuna targhetta." },
  quaderno: { label: "quaderno", note: "In copertina c'è scritto «idee». È quasi vuoto." },
  candela: { label: "candela", note: "Consumata a metà, sempre dalla stessa parte." },
  mela: { label: "mela", note: "Un morso solo, e poi un ripensamento." },
  dadi: { label: "dadi", note: "Un sei e un uno. Come sempre." },
  sveglia: { label: "sveglia", note: "Va avanti di sette minuti, e non per sbaglio." },
  cuffie: { label: "cuffie", note: "Si sente ancora qualcosa, pianissimo." },
  floppy: { label: "dischetto", note: "L'etichetta dice «NON CANCELLARE»." },
  cassetta: { label: "cassetta", note: "Lato B, titoli scritti a mano." },
  monete: { label: "monete", note: "Tre paesi diversi, e nessuna basta per il caffè." },
  forbici: { label: "forbici", note: "Hanno tagliato carta, nastro e almeno una frangia." },
  gru: { label: "gru di carta", note: "Piegata con uno scontrino." },
  cacciavite: { label: "cacciavite", note: "Il manico ha più anni di tutto il resto." },
  calcolatrice: { label: "calcolatrice", note: "Il totale è ancora sul display. Non è bello." },
  cornice: { label: "foto in cornice", note: "Due persone al mare, in controluce." },
  fiore: { label: "fiore", note: "In una bottiglia, perché i vasi sono finiti." },
  fiammiferi: { label: "fiammiferi", note: "La scatola di un locale che ha chiuso." },
  gomitolo: { label: "gomitolo", note: "Il filo esce dall'inquadratura." },
  orsetto: { label: "orsetto", note: "Ha un occhio solo, e guarda te." },
  conchiglia: { label: "conchiglia", note: "Dentro si sente il mare, o il frigorifero." },
  cioccolata: { label: "cioccolata", note: "Restano due quadretti. Per educazione." },
} as const satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export type LeakId = "pass" | "tess" | "imbarco" | "carta" | "busta" | "turni" | "atto";
export const LEAK_IDS: LeakId[] = ["pass", "tess", "imbarco", "carta", "busta", "turni", "atto"];
/** Il gemello innocuo di ognuna: stessa forma, altro contenuto. */
export const TWIN: Record<LeakId, ItemId> = { pass: "lista", tess: "fiera", imbarco: "bus", carta: "punti", busta: "lettera", turni: "partite", atto: "ricetta" };
export const LEAKS: Record<LeakId, { what: string; take: string; gain: string }> = {
  pass: { what: "una password su un foglietto", take: "Prova la password", gain: "per 8 ore entri da operatore dove lavora" },
  tess: { what: "una tessera di lavoro", take: "Copia la tessera", gain: "un badge per la sua sede, per 12 ore" },
  imbarco: { what: "una carta d'imbarco", take: "Usa il codice", gain: "un viaggio in treno gratis" },
  carta: { what: "una carta di credito", take: "Segnati i numeri", gain: "crediti, e parecchio calore" },
  busta: { what: "un indirizzo, e quando la casa è vuota", take: "Vendi la notizia", gain: "crediti sporchi" },
  turni: { what: "i turni di guardia", take: "Impara i turni", gain: "sai i turni di quella sede per un giorno" },
  atto: { what: "un foglio riservato", take: "Leggi e rivendi", gain: "crediti, e un segreto" },
};
/** Quante occhiate con la lente si possono dare a una foto prima di dire «è questo». */
export const LOOKS_MAX = 5;

// ------------------------------------------------------------------ le pellicole
export type FilmId = "colore" | "bn" | "seppia" | "notte" | "diapo" | "neon" | "infra" | "istante";
export type Film = { label: string; what: string; cost: number; good: string };
export const FILMS: Record<FilmId, Film> = {
  colore: { label: "Colore 200", what: "I colori come sono. È quella che c'è già dentro.", cost: 0, good: "va bene sempre" },
  bn: { label: "Bianco e nero 400", what: "Toglie il superfluo e lascia le facce.", cost: 180, good: "meglio con le persone" },
  seppia: { label: "Seppia", what: "Ieri, ma cent'anni fa.", cost: 220, good: "meglio con i monumenti" },
  notte: { label: "Notte 1600", what: "Vede al buio, con una grana che sembra sabbia.", cost: 420, good: "meglio di notte" },
  diapo: { label: "Diapositiva 50", what: "Colori pieni, ombre profonde. Vuole il sole.", cost: 380, good: "meglio col sereno" },
  neon: { label: "Neon incrociato", what: "Sviluppata nel bagno sbagliato, apposta.", cost: 520, good: "meglio con la pioggia di notte" },
  infra: { label: "Infrarosso", what: "Gli alberi diventano neve, il cielo inchiostro.", cost: 640, good: "meglio con alberi e cielo aperto" },
  istante: { label: "Istantanea", what: "Esce subito, un po' sbiadita, e la si sventola.", cost: 260, good: "meglio con gli amici" },
};
export const FILM_IDS = Object.keys(FILMS) as FilmId[];
export const TELE_COST = 900;
export const ROLL = 36;

// ------------------------------------------------------------------ che cosa si riconosce in una foto
export type Tag = "monumento" | "tram" | "autobus" | "taxi" | "bici" | "gatto" | "cane" | "musica" | "piccioni" | "carretto" | "pallone" | "skate" | "pittura" | "scopa" | "carrozzina" | "ombrelli" | "lampo" | "persona" | "gruppo" | "finestra" | "bottega" | "paesaggio" | "cielo";
export const TAGS: Record<Tag, string> = {
  monumento: "il monumento", tram: "un tram", autobus: "un autobus", taxi: "un taxi", bici: "qualcuno in bici", gatto: "un gatto", cane: "un cane", musica: "chi suona per strada", piccioni: "i piccioni", carretto: "il carretto",
  pallone: "una partita a pallone", skate: "chi va sullo skate", pittura: "chi dipinge", scopa: "chi spazza", carrozzina: "una carrozzina", ombrelli: "gli ombrelli", lampo: "un lampo", persona: "una persona", gruppo: "tre persone insieme",
  finestra: "qualcuno alla finestra", bottega: "l'interno di una bottega", paesaggio: "il paesaggio che corre", cielo: "il cielo sopra i tetti",
};
export const TAG_IDS = Object.keys(TAGS) as Tag[];
/** Quelle che capitano di rado, e valgono di più. */
export const RARE: Tag[] = ["lampo", "gatto", "musica", "pallone", "skate", "pittura", "carrozzina", "tram", "finestra"];

export type Part = "alba" | "giorno" | "tramonto" | "notte";
export const PARTS: Record<Part, string> = { alba: "all'alba", giorno: "di giorno", tramonto: "al tramonto", notte: "di notte" };
export const partOf = (h: number): Part => (h >= 5 && h < 8 ? "alba" : h >= 8 && h < 17 ? "giorno" : h >= 17 && h < 20 ? "tramonto" : "notte");

export type Note = { id: string; label: string; plus: number };
const RAW: Record<Weather, number> = { sereno: 0, nuvole: 0, vento: 0, afa: 0, pioggia: 1, nebbia: 1, neve: 1, temporale: 1 };
/** Quanto vale uno scatto, e perché. `at` è il centro del soggetto dentro l'inquadratura, da 0 a 1. */
export function judge(p: Pic, tags: Tag[], at: [number, number] | null, again: number): { stars: number; notes: Note[] } {
  const n: Note[] = [];
  const add = (id: string, label: string, plus: number) => n.push({ id, label, plus });
  const part = partOf(p.h);
  const film = p.film ?? "colore";
  const wet = p.w === "pioggia" || p.w === "temporale";
  if (p.k !== "bottega" && (part === "alba" || part === "tramonto") && !wet && p.w !== "nebbia") add("ora", "la luce giusta", 1);
  else if (part === "notte" && wet && p.k === "strada") add("riflessi", "le insegne nelle pozzanghere", 1);
  if (p.k === "strada" && RAW[p.w]) add("tempo", "un tempo da fotografia", 1);
  const rare = tags.filter((t) => RARE.includes(t));
  if (rare.length) add("momento", `il momento giusto: ${TAGS[rare[0]!]}`, rare.length > 1 ? 2 : 1);
  else if (tags.some((t) => t !== "bottega" && t !== "cielo" && t !== "paesaggio")) add("soggetto", "un soggetto chiaro", 1);
  if (tags.includes("gruppo")) add("folla", "tre persone, tre storie", 1);
  if (at) {
    const d = Math.min(...[1 / 3, 2 / 3].flatMap((x) => [1 / 3, 2 / 3].map((y) => Math.hypot((at[0] - x) * 1.5, at[1] - y))));
    if (d < 0.14) add("terzi", "composta bene", 1);
    else if (Math.abs(at[0] - 0.5) < 0.05 && tags.includes("monumento")) add("centro", "dritta al centro, e ci sta", 1);
    if (Math.min(at[0], 1 - at[0]) < 0.07) add("tagliato", "il soggetto scappa dal bordo", -1);
  } else add("vuota", "manca un soggetto", -1);
  if (p.z === 2 && at) add("vicino", "da vicino", 1);
  const fit = film === "bn" ? tags.some((t) => t === "persona" || t === "gruppo") : film === "seppia" ? tags.includes("monumento") : film === "notte" ? part === "notte" : film === "diapo" ? p.w === "sereno" && part !== "notte" : film === "neon" ? wet && part === "notte" : film === "infra" ? part === "giorno" && !wet && p.k === "strada" : film === "istante" ? tags.includes("persona") : false;
  if (fit) add("pellicola", "la pellicola adatta", 1);
  else if (film === "diapo" && part === "notte") add("buio", "troppo buio per questa pellicola", -1);
  if (again) add("bis", "l'hai già fatta quasi uguale", -Math.min(2, again));
  const sum = n.reduce((a, x) => a + x.plus, 0);
  return { stars: Math.max(1, Math.min(5, 1 + sum)), notes: n };
}

// ------------------------------------------------------------------ Davanzale
export const LIKES_DAY = 40;
export const SAYS_DAY = 8;
export const POSTS_DAY = 3;
export const WARM = 3; // quante gentilezze prima di conoscersi
export const FANS: [number, string][] = [[0, "quattro gatti alla finestra"], [15, "qualcuno guarda"], [60, "un piccolo seguito"], [200, "un nome che gira"], [600, "una finestra sul mondo"], [1500, "il davanzale più alto"]];
export const fanRank = (n: number) => FANS.findLast(([k]) => n >= k)![1];
export type Author = { id: string; handle: string; name: string | null; trade: string; city: string; face: Face | null; trust: number; mine?: boolean; agent?: boolean };
export type SayRow = { who: Author; text: string; at: number };
export type Spot = { left: number; seen: number[]; hit: { item: number; leak: LeakId; how: "avvisa" | "usa" | "lascia" | null; says: string | null } | null; miss: boolean };
export type PostRow = {
  id: string; at: number; who: Author; city: string; text: string; tags: string[]; pic: Pic; likes: number; liked: boolean; follow: boolean; says: SayRow[]; hows: How[]; said: boolean; warm: number;
  /** la lente: c'è solo sulle foto con degli oggetti */
  spot: Spot | null;
  /** chi l'ha pubblicata ha coperto qualcosa, dopo un avviso */
  covered: number | null;
};
export type Feed = "tutti" | "seguiti" | "vicino" | "mie";
export const FEEDS: Record<Feed, string> = { tutti: "Tutto il mondo", seguiti: "Chi segui", vicino: "La tua città", mie: "Le tue" };
export type FeedView = { rows: PostRow[]; more: number | null; total: number };
export type Profile = { who: Author; bio: string; fans: number; follow: boolean; pet: Pet | null; posts: PostRow[]; month: number };

// ------------------------------------------------------------------ le richieste e la mostra
export type Want = { tag?: Tag; city?: string; part?: Part; sky?: Weather; film?: FilmId };
export type ReqRow = { id: string; from: Author; text: string; want: Want; pay: number; done: boolean };
export function meets(p: Pic, tags: Tag[], w: Want): boolean {
  return (!w.tag || tags.includes(w.tag)) && (!w.city || p.city === w.city) && (!w.part || partOf(p.h) === w.part) && (!w.sky || p.w === w.sky) && (!w.film || (p.film ?? "colore") === w.film);
}
export type Theme = { id: string; label: string; ok: (p: Pic, t: Tag[]) => boolean };
export const THEMES: Theme[] = [
  { id: "acqua", label: "Piove, governo ladro", ok: (p) => p.w === "pioggia" || p.w === "temporale" },
  { id: "notte", label: "Dopo mezzanotte", ok: (p) => p.h < 5 || p.h >= 23 },
  { id: "zampe", label: "Quattro zampe", ok: (_p, t) => t.includes("gatto") || t.includes("cane") },
  { id: "ruote", label: "Roba che si muove", ok: (_p, t) => t.some((x) => ["tram", "autobus", "taxi", "bici", "skate"].includes(x)) },
  { id: "pietra", label: "Sta lì da sempre", ok: (_p, t) => t.includes("monumento") },
  { id: "facce", label: "Facce", ok: (_p, t) => t.includes("persona") },
  { id: "banco", label: "Dietro il banco", ok: (p) => p.k === "bottega" },
  { id: "vetro", label: "Dal finestrino", ok: (p) => p.k === "finestrino" },
  { id: "alto", label: "Sopra i tetti", ok: (p) => p.k === "cielo" },
  { id: "luce", label: "L'ora d'oro", ok: (p) => ["alba", "tramonto"].includes(partOf(p.h)) },
  { id: "strada", label: "Mestieri di marciapiede", ok: (_p, t) => t.some((x) => ["musica", "carretto", "pittura", "scopa"].includes(x)) },
  { id: "bianco", label: "Non si vede niente", ok: (p) => p.w === "neve" || p.w === "nebbia" },
];
export type ShowRow = { place: number; name: string; stars: number; mine: boolean };
export type ShowView = { theme: string; until: number; entry: { shot: string; stars: number } | null; prizes: [number, number, number]; last: { theme: string; place: number | null; rows: ShowRow[]; prize: number } | null };

// ------------------------------------------------------------------ le indagini
export type CaseKind = "dove" | "vero" | "chi" | "intruso" | "bestia" | "ritocco";
export const CASES: Record<CaseKind, { label: string; what: string }> = {
  dove: { label: "Dov'è stata scattata?", what: "Guarda alberi, insegne, mezzi e da che parte si guida. Poi scegli la città." },
  vero: { label: "Dice la verità?", what: "Confronta la foto con quello che racconta chi l'ha mandata." },
  chi: { label: "Chi è, nella folla?", what: "Hai un ritratto. Trova la stessa persona nella foto, e toccala." },
  intruso: { label: "Una foto di troppo", what: "Quattro foto, tutte della stessa città. O quasi." },
  bestia: { label: "Un animale smarrito", what: "Manto, collare, muso: riconoscilo fra quelli che gli somigliano." },
  ritocco: { label: "Prima e dopo", what: "Qualcuno ha ritoccato la seconda. Tocca quello che è cambiato." },
};
export const CASE_IDS = Object.keys(CASES) as CaseKind[];
export type Lie = "vero" | "ora" | "tempo" | "citta";
export const LIES: Record<Lie, string> = { vero: "Torna tutto", ora: "L'ora non torna", tempo: "Il tempo non torna", citta: "La città non torna" };
export type CaseView = {
  id: string; kind: CaseKind; from: Author | null; text: string; pics: Pic[]; face?: Face; pet?: Pet; claim?: { city: string; h: number; w: Weather }; pay: number; helped: boolean; cut: string[];
  done: { ok: boolean; says: string; gains: string[]; truth: string; pick: string } | null;
};
export const HELP_COST = 60;

// ------------------------------------------------------------------ i messaggi
export type MsgOpt = { id: string; label: string; note: string | null; why: string | null };
export type MsgRow = { id: string; at: number; from: Author | null; name: string; text: string; opts: MsgOpt[]; chosen: string | null; reply: string | null; gains: string[]; read: boolean };

// ------------------------------------------------------------------ il registro
export type ShotRow = { id: string; at: number; pic: Pic; tags: Tag[]; stars: number; notes: Note[]; posted: string | null; likes: number; keep: boolean };
export type PhotoBook = {
  shots: number; posts: number; likes: number; given: number; says: number; best: number; stars: [number, number, number, number, number]; hours: number[]; cities: Record<string, number>; skies: Partial<Record<Weather, number>>; parts: Partial<Record<Part, number>>;
  films: Partial<Record<FilmId, number>>; tags: Partial<Record<Tag, number>>; pets: string[]; cases: Partial<Record<CaseKind, [number, number]>>; streak: number; top: number; warned: number; used: number; leaks: Partial<Record<LeakId, number>>;
  reqs: number; shows: number; wins: number; msgs: number; scams: number; fell: number; met: number; earned: number; fans: [day: number, n: number][]; peak: number; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankPhoto = (): PhotoBook => ({
  shots: 0, posts: 0, likes: 0, given: 0, says: 0, best: 0, stars: [0, 0, 0, 0, 0], hours: Array.from({ length: 24 }, () => 0), cities: {}, skies: {}, parts: {}, films: {}, tags: {}, pets: [], cases: {}, streak: 0, top: 0, warned: 0, used: 0, leaks: {},
  reqs: 0, shows: 0, wins: 0, msgs: 0, scams: 0, fell: 0, met: 0, earned: 0, fans: [], peak: 0, log: [],
});

export type CamPlace = { id: string; label: string; why: string | null };
export type PhotoView = {
  city: string; aboard: string | null; hour: number; sky: Weather; fans: number; fresh: number; left: { posts: number; likes: number; says: number }; films: FilmId[]; film: FilmId; tele: boolean;
  places: CamPlace[]; roll: ShotRow[]; cases: CaseView[]; msgs: MsgRow[]; unread: number; reqs: ReqRow[]; show: ShowView; trends: { tag: string; n: number }[]; follows: number; book: PhotoBook; now: number;
};
/** Sulla scheda, senza aprirla: messaggi da leggere e indagini di oggi ancora aperte. */
export type PhotoPulse = { msgs: number; cases: number };
export type Reply = { says: string; gains: string[]; bad: boolean; view: PhotoView; post?: PostRow; shot?: ShotRow };
export type FeedRow = StreetRow;
