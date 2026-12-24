// L'agenzia: indagini lunghe sugli abitanti. Che segni lascia una persona, come può essere andata, perché, quanto costa ogni
// passo, che cosa vede chi gioca. La verità di ogni caso resta sul server (server/agency.ts); le parole in server/agency-text.ts.
import type { Face } from "./crowd.ts";
import type { StakeSpec, TailSpec } from "./agency-play.ts";

// ------------------------------------------------------------------ i segni
/** Ognuno ha i suoi, e non cambiano mai: chi li ha imparati in un caso se li ritrova nel successivo. */
export type Dim = "mano" | "scarpa" | "vizio" | "inchiostro" | "profumo" | "pelo" | "mezzo" | "voce" | "occhiali" | "capelli" | "vestito";
export type StepId = "scena" | "parla" | "pedina" | "vicini" | "carte" | "apposta" | "affronta";
type DimDef = { label: string; /** si vede guardando la faccia */ eye?: boolean; /** lo racconta chi c'era, non il pavimento */ heard?: boolean; by: StepId[]; vals: Record<string, string> };
export const DIMS: Record<Dim, DimDef> = {
  mano: { label: "Mano", by: ["pedina", "parla"], vals: { destra: "usa la destra", sinistra: "usa la sinistra" } },
  scarpa: { label: "Scarpe", by: ["vicini", "pedina"], vals: { "37": "porta il 37", "39": "porta il 39", "41": "porta il 41", "43": "porta il 43", "45": "porta il 45" } },
  vizio: { label: "Vizio", by: ["pedina", "parla"], vals: { filtro: "fuma sigarette col filtro", rollate: "si arrotola le sigarette", gomma: "mastica gomma", menta: "va avanti a mentine", stecchino: "ha sempre uno stecchino in bocca", niente: "non ha vizi, almeno in pubblico" } },
  inchiostro: { label: "Inchiostro", by: ["carte", "parla"], vals: { blu: "scrive in blu", nero: "scrive in nero", verde: "scrive in verde", viola: "scrive in viola" } },
  profumo: { label: "Odore", by: ["parla", "vicini"], vals: { lavanda: "sa di lavanda", limone: "sa di limone", tabacco: "sa di tabacco dolce", sapone: "sa di sapone", officina: "sa di olio da officina", vaniglia: "sa di vaniglia" } },
  pelo: { label: "In casa", by: ["vicini", "pedina"], vals: { gatto: "vive con un gatto", cane: "vive con un cane", penne: "vive con un pappagallo", niente: "in casa non ha bestie con il pelo né con le piume" } },
  mezzo: { label: "In giro", by: ["pedina", "carte"], vals: { bici: "va in bicicletta", motorino: "va in motorino", auto: "va in automobile", tram: "ha l'abbonamento del tram", piedi: "va a piedi, sempre" } },
  voce: { label: "Voce", heard: true, by: ["parla", "vicini"], vals: { bassa: "ha una voce bassa", roca: "ha una voce roca", squillante: "ha una voce squillante", naso: "parla un po' con il naso" } },
  occhiali: { label: "Occhiali", eye: true, heard: true, by: [], vals: { si: "porta gli occhiali", no: "non porta occhiali" } },
  capelli: { label: "Capelli", eye: true, heard: true, by: [], vals: { neri: "ha i capelli neri", chiari: "ha i capelli grigi o bianchi", rossi: "ha i capelli rossi", tinti: "ha i capelli tinti di un colore che non esiste" } },
  vestito: { label: "Vestiti", eye: true, heard: true, by: [], vals: { blu: "veste di blu", rosso: "veste di rosso", verde: "veste di verde", marrone: "veste di marrone", viola: "veste di viola", giallo: "veste di giallo", scuro: "veste di scuro", chiaro: "veste di chiaro" } },
};
export const DIM_IDS = Object.keys(DIMS) as Dim[];
/** I segni che si imparano indagando; gli altri si vedono dal ritratto. */
export const FILE_DIMS = DIM_IDS.filter((d) => !DIMS[d].eye);
export const factText = (d: Dim, v: string) => DIMS[d].vals[v] ?? "";
/** Questi non lasciano tracce: non si sceglie mai una traccia da una cosa che non c'è. */
export const MUTE = new Set(["niente", "piedi"]);

// ------------------------------------------------------------------ come e perché
export type Mean = "chiave" | "finestra" | "dentro" | "scusa" | "modem" | "posta" | "cabina" | "turno" | "distrazione" | "tetto" | "complice";
export const MEANS: Record<Mean, string> = {
  chiave: "con una copia della chiave", finestra: "dalla finestra", dentro: "restando dentro dopo la chiusura", scusa: "con una scusa e una cartellina in mano", modem: "da lontano, con un modem",
  posta: "con una busta portata a mano", cabina: "da una cabina telefonica", turno: "durante il turno, davanti a tutti", distrazione: "mentre tutti guardavano altrove", tetto: "passando dai tetti", complice: "con l'aiuto di qualcuno di casa",
};
export const MEAN_IDS = Object.keys(MEANS) as Mean[];
export type Motive = "soldi" | "gelosia" | "vendetta" | "paura" | "orgoglio" | "amore" | "gioco" | "principio";
export const MOTIVES: Record<Motive, string> = { soldi: "per soldi", gelosia: "per gelosia", vendetta: "per vendetta", paura: "per paura", orgoglio: "per orgoglio", amore: "per amore", gioco: "per gioco", principio: "per principio" };
export const MOTIVE_IDS = Object.keys(MOTIVES) as Motive[];

// ------------------------------------------------------------------ i casi
export type Kind = "furto" | "ricatto" | "lettere" | "talpa" | "truffa" | "sabotaggio" | "scomparsa" | "testamento" | "ammiratore" | "innocente" | "fantasma" | "doppiavita";
export type KindDef = { label: string; who: string; how: string; why: string; means: Mean[]; motives: Motive[]; w: number; /** nessuno ha fatto del male a nessuno */ soft?: boolean };
export const KINDS: Record<Kind, KindDef> = {
  furto: { label: "Furto", who: "Chi è stato?", how: "Com'è entrato?", why: "Perché?", means: ["chiave", "finestra", "dentro", "scusa", "tetto"], motives: ["soldi", "gelosia", "vendetta", "orgoglio", "gioco"], w: 5 },
  ricatto: { label: "Ricatto", who: "Chi c'è dietro?", how: "Come si fa vivo?", why: "Perché?", means: ["posta", "cabina", "modem", "complice", "turno"], motives: ["soldi", "vendetta", "paura", "gelosia", "principio"], w: 4 },
  lettere: { label: "Lettere anonime", who: "Chi le scrive?", how: "Come arrivano?", why: "Perché?", means: ["posta", "turno", "scusa", "complice", "dentro"], motives: ["gelosia", "vendetta", "orgoglio", "gioco", "principio"], w: 4 },
  talpa: { label: "La talpa", who: "Chi parla?", how: "Come escono le notizie?", why: "Perché?", means: ["modem", "turno", "cabina", "posta", "complice"], motives: ["soldi", "paura", "principio", "orgoglio", "amore"], w: 4 },
  truffa: { label: "Truffa", who: "Chi l'ha messa in piedi?", how: "Come ha funzionato?", why: "Perché?", means: ["scusa", "cabina", "modem", "complice", "distrazione"], motives: ["soldi", "gioco", "vendetta", "orgoglio", "paura"], w: 4 },
  sabotaggio: { label: "Sabotaggio", who: "Chi è stato?", how: "Com'è arrivato fin lì?", why: "Perché?", means: ["chiave", "finestra", "dentro", "turno", "modem"], motives: ["vendetta", "gelosia", "principio", "orgoglio", "paura"], w: 4 },
  scomparsa: { label: "Scomparsa", who: "Chi l'ha aiutata a sparire?", how: "Com'è andata via?", why: "Perché l'ha aiutata?", means: ["chiave", "scusa", "cabina", "complice", "tetto"], motives: ["amore", "paura", "soldi", "principio", "vendetta"], w: 3 },
  testamento: { label: "Il testamento", who: "Chi l'ha fatto sparire?", how: "Come ha fatto?", why: "Perché?", means: ["chiave", "dentro", "scusa", "distrazione", "complice"], motives: ["soldi", "gelosia", "amore", "vendetta", "principio"], w: 3 },
  ammiratore: { label: "Chi manda i fiori", who: "Chi li manda?", how: "Come arrivano?", why: "Perché non lo dice?", means: ["posta", "turno", "scusa", "cabina", "distrazione"], motives: ["amore", "paura", "orgoglio", "gioco", "gelosia"], w: 2, soft: true },
  innocente: { label: "Dentro per sbaglio", who: "Chi è stato davvero?", how: "Com'è entrato?", why: "Perché?", means: ["chiave", "finestra", "dentro", "scusa", "tetto"], motives: ["soldi", "vendetta", "paura", "gelosia", "amore"], w: 2 },
  fantasma: { label: "Rumori di notte", who: "Chi fa i rumori?", how: "Come fa?", why: "Perché?", means: ["chiave", "tetto", "dentro", "complice", "modem"], motives: ["gioco", "soldi", "paura", "vendetta", "amore"], w: 2, soft: true },
  doppiavita: { label: "Una doppia vita", who: "Con chi si vede?", how: "Come si danno appuntamento?", why: "Che cosa li lega?", means: ["cabina", "posta", "modem", "scusa", "turno"], motives: ["amore", "soldi", "paura", "gioco", "principio"], w: 3, soft: true },
};
export const KIND_IDS = Object.keys(KINDS) as Kind[];
export const LEVELS = [
  { label: "Lineare", cast: 4, dims: 3, leads: 2, pay: 950, days: 5 },
  { label: "Intricato", cast: 5, dims: 3, leads: 2, pay: 1600, days: 6 },
  { label: "Noir", cast: 6, dims: 4, leads: 3, pay: 2600, days: 7 },
] as const;

// ------------------------------------------------------------------ i passi
export const STEPS: Record<StepId, { label: string; h: number; note: string }> = {
  scena: { label: "Sopralluogo", h: 2, note: "torcia in mano: tracce, e qualcosa su come è andata" },
  parla: { label: "Parla", h: 1, note: "dov'era quella sera, la voce, i modi, le voci sugli altri" },
  pedina: { label: "Pedina", h: 2, note: "mano, vizi, mezzi, scarpe quando piove" },
  vicini: { label: "Chiedi in giro", h: 1, note: "scarpe, odori, animali, e chi c'era quella sera" },
  carte: { label: "Leggi le carte", h: 1, note: "firme, targhe, conti, cartellini e tabulati" },
  apposta: { label: "Appostati", h: 3, note: "tutta la sera davanti alla sua finestra, con la macchina fotografica" },
  affronta: { label: "Metti alle strette", h: 1, note: "quando sai che ha mentito" },
};
export const PAPER_COST = 60;
export const HOURS = 10;
export const FOCUS = 6;
export const COFFEE_COST = 60;
export const COFFEE_H = 2;
export const CASES_MAX = 2;
export const ALARM_MAX = 10;
export const SHOTS = 3;
export const ROOM_W = 480;
export const ROOM_H = 132;
/** Quanto si può sbagliare con il dito, e quanto dura la pila della torcia. */
export const TORCH = { r: 30, hit: 11, secs: 70 } as const;

export type LeadKind = "sistema" | "sede" | "etere" | "foto" | "banco";
export const LEADS: Record<LeadKind, { label: string; how: string; pay: number }> = {
  sistema: { label: "Un sistema da aprire", how: "collegati e datti da fare: leggere, copiare, entrare da operatore", pay: 260 },
  sede: { label: "Una sede da visitare", how: "entra di persona ed esci senza farti prendere", pay: 340 },
  etere: { label: "Una voce nell'aria", how: "registra un segnale da quella città", pay: 200 },
  foto: { label: "Una foto che manca", how: "scatta una foto in quella città", pay: 180 },
  banco: { label: "Un apparecchio muto", how: "recupera la memoria al banco delle riparazioni", pay: 300 },
};
export const LEAD_H = 2;

// ------------------------------------------------------------------ gli indizi
/** traccia: di chi è stato, senza nome. fatto: di una persona. alibi: quello che dice. verifica: quello che risulta. */
export type ClueKind = "traccia" | "fatto" | "alibi" | "verifica" | "come" | "perche" | "movente" | "prova" | "nota";
export type Clue = { id: string; k: ClueKind; pid: string | null; dim: Dim | null; val: string | null; text: string; src: string; at: number; /** il disegno, quando non lo dice il tipo */ art?: string };
export const CLUE_LABEL: Record<ClueKind, string> = { traccia: "Traccia", fatto: "Segno", alibi: "Dice", verifica: "Risulta", come: "Come", perche: "Perché", movente: "Movente", prova: "Prova", nota: "Nota" };
export type Rel = "si" | "no";
export type Mark = "si" | "no";
/** Le colonne del taccuino: i segni del caso, dov'era quella sera, il movente. */
export type Col = Dim | "ora" | "movente";
export type Thread = { a: string; b: string; rel: Rel; at: number };

// ------------------------------------------------------------------ l'ufficio
export type Gear = "trench" | "giornale" | "gomma" | "binocolo" | "tele" | "termos" | "torcia" | "registratore" | "rubrica" | "polvere";
export const GEAR: Record<Gear, { label: string; cost: number; note: string }> = {
  trench: { label: "Impermeabile grigio", cost: 320, note: "quando ti guardano, vedono un impermeabile come tanti" },
  giornale: { label: "Giornale con due buchi", cost: 180, note: "ci si nasconde dappertutto, un po' meno bene che in un portone" },
  gomma: { label: "Scarpe con la suola di gomma", cost: 240, note: "si può stare più vicino senza farsi sentire" },
  binocolo: { label: "Binocolo da teatro", cost: 280, note: "chi pedini lo perdi di vista più tardi" },
  tele: { label: "Teleobiettivo", cost: 420, note: "uno scatto in più a ogni appostamento" },
  termos: { label: "Termos", cost: 160, note: "un'ora di lavoro in più al giorno" },
  torcia: { label: "Torcia da minatore", cost: 260, note: "un cerchio di luce più largo, e una pila che dura di più" },
  registratore: { label: "Registratore da taschino", cost: 380, note: "a riascoltarlo si capisce quando una voce trema" },
  rubrica: { label: "Rubrica di pelle", cost: 340, note: "chi sa le cose ti fa metà prezzo" },
  polvere: { label: "Polvere d'alluminio", cost: 300, note: "al sopralluogo ti dice quante tracce mancano" },
};
export const GEAR_IDS = Object.keys(GEAR) as Gear[];
export type SetKey = "insegna" | "lampada" | "tende" | "muro" | "sedia" | "amico";
export const SETUP: Record<SetKey, { label: string; opts: Record<string, { label: string; cost: number }> }> = {
  insegna: { label: "Insegna alla finestra", opts: { rossa: { label: "al neon rosso", cost: 0 }, verde: { label: "al neon verde", cost: 180 }, azzurra: { label: "al neon azzurro", cost: 180 }, ambra: { label: "al neon ambra", cost: 180 }, spenta: { label: "spenta: chi deve sapere, sa", cost: 0 } } },
  lampada: { label: "Lampada", opts: { verde: { label: "da banchiere, verde", cost: 0 }, molla: { label: "a molla, rossa", cost: 90 }, carta: { label: "di carta di riso", cost: 110 }, ottone: { label: "d'ottone, con la catenella", cost: 160 }, lava: { label: "di quelle con le bolle", cost: 240 } } },
  tende: { label: "Finestra", opts: { veneziane: { label: "veneziane", cost: 0 }, storte: { label: "veneziane, una lama storta", cost: 0 }, velluto: { label: "tende di velluto", cost: 200 }, lino: { label: "tende di lino", cost: 120 }, nuda: { label: "niente: si vede la città", cost: 60 } } },
  muro: { label: "Pareti", opts: { intonaco: { label: "intonaco stanco", cost: 0 }, righe: { label: "carta a righe", cost: 140 }, legno: { label: "pannelli di legno", cost: 260 }, mattoni: { label: "mattoni a vista", cost: 220 }, blu: { label: "blu notte", cost: 160 } } },
  sedia: { label: "Sedia dei clienti", opts: { legno: { label: "di legno, scomoda apposta", cost: 0 }, pelle: { label: "di pelle, con le borchie", cost: 280 }, cinema: { label: "di un vecchio cinema", cost: 180 }, vimini: { label: "di vimini", cost: 120 }, barbiere: { label: "da barbiere", cost: 340 } } },
  amico: { label: "In compagnia", opts: { nessuno: { label: "nessuno", cost: 0 }, gatto: { label: "un gatto che non aiuta", cost: 120 }, cane: { label: "un segugio in pensione", cost: 160 }, ficus: { label: "un ficus, l'unico che ascolta", cost: 70 }, pesce: { label: "un pesce rosso", cost: 60 }, corvo: { label: "un corvo che sa tre parole", cost: 300 } } },
};
export const SET_KEYS = Object.keys(SETUP) as SetKey[];
export const NAMES = ["Agenzia Lampione", "Il Filo Rosso", "Occhi Aperti", "Nebbia & Soci", "Terzo Piano, Interno 9", "La Lente", "Domande a Chiunque", "Studio Mezzanotte", "Portone Verde", "Orme", "L'Ombrello Nero", "Due Tazze"];
export const RANKS: [number, string][] = [[0, "Targa ancora da avvitare"], [2, "Chi ha bussato torna"], [6, "Un nome che gira nei bar"], [14, "La questura vi saluta per prima"], [28, "Nessuno mente volentieri qui"], [50, "Il telefono suona da lontano"], [90, "Una leggenda con le tende abbassate"]];
export const rankOf = (n: number) => [...RANKS].reverse().find(([k]) => n >= k)![1];

// ------------------------------------------------------------------ pratiche veloci
export type ChoreKind = "segui" | "finestra" | "torcia" | "volto";
export const CHORES: Record<ChoreKind, { label: string; note: string; h: number; pay: number }> = {
  segui: { label: "Dove va", note: "un pedinamento, e basta", h: 2, pay: 190 },
  finestra: { label: "Chi c'è alla finestra", note: "un appostamento", h: 3, pay: 230 },
  torcia: { label: "Al buio", note: "una stanza, una torcia, una cosa da ritrovare", h: 1, pay: 130 },
  volto: { label: "Chi è dei cinque", note: "una descrizione e cinque ritratti", h: 0, pay: 90 },
};
export const CHORES_DAY = 3;
export const PRIZES: [number, number, number] = [1300, 700, 400];

// ------------------------------------------------------------------ quello che vede chi gioca
export type Person = { id: string; name: string | null; handle: string; trade: string; city: string; face: Face; trust: number };
export type Fact = { dim: Dim; val: string };
export type Suspect = Person & {
  /** che cosa sta facendo, e perché certi passi adesso non si possono fare */
  act: string; why: Partial<Record<StepId, string>>; h: Partial<Record<StepId, number>>; wait: boolean;
  tie: string | null; note: string | null; lied: boolean; facts: Fact[]; talked: boolean; asked: string[];
};
export type Spot = { i: number; x: number; y: number; k: string; got: boolean };
export type SceneView = { seed: number; room: { k: "bottega" | "stanza"; id: string }; spots: Spot[]; secs: number; r: number; left: number | null } | null;
export type LeadView = { id: string; kind: LeadKind; text: string; where: string; nodeId: string | null; pay: number; done: boolean; wait: boolean };
export type CaseView = {
  id: string; kind: Kind; title: string; text: string; city: string; here: boolean; level: number; client: Person; at: number; due: number; pay: number; when: string; alarm: number;
  suspects: Suspect[]; clues: Clue[]; threads: Thread[]; marks: Record<string, Partial<Record<Col, Mark>>>; cols: Col[]; leads: LeadView[]; seen: boolean; crossed: string[]; ran: boolean; /** l'ultima cosa che è successa, e quando ci si aspetta la prossima */ news: { text: string; n: number } | null; next: number | null;
  scene: SceneView; sceneWhy: string | null; sceneH: number; focus: number; tail: { pid: string; spec: TailSpec; street: StreetSet } | null; stake: { pid: string; spec: StakeSpec; street: StreetSet } | null; cold: boolean; ripe: string | null;
};
export type StreetSet = { city: string; hour: number; day: number; weather: string };
export type OfferView = { id: string; kind: Kind; title: string; text: string; city: string; level: number; days: number; pay: number; client: Person; far: boolean };
export type ChoreView = { id: string; kind: ChoreKind; text: string; done: "bene" | "male" | null; pay: number; why: string | null; client: Person; live: ChoreLive | null };
export type ChoreLive =
  | { k: "segui"; pid: string; spec: TailSpec; street: StreetSet; face: Face }
  | { k: "finestra"; pid: string; spec: StakeSpec; street: StreetSet; face: Face }
  | { k: "torcia"; scene: NonNullable<SceneView>; what: string }
  | { k: "volto"; traits: string[]; faces: { id: string; face: Face }[] };
/** Come si chiude una faccenda, detto in due parole per il registro. */
export const FATE_LABEL: Record<string, string> = {
  consegna: "Il nome, detto", denuncia: "In questura", patto: "Un accordo", ricatta: "Pagato per tacere", taci: "Silenzio", bene: "«Sta bene»", caffe: "Un caffè in due", mistero: "Un mistero lasciato dov'è", fantasma: "Dalla parte del fantasma", foto: "Foto bruciate", scusa: "Scuse, di persona", zitto: "Nessuna scusa",
};
export type FateView = { id: string; label: string; note: string };
/** Il caso appena chiuso, con quello che c'è da decidere. */
export type EndView = { id: string; kind: Kind; title: string; ok: boolean; stars: number; who: Person; said: Person; how: Mean; why: Motive; saidHow: Mean; saidWhy: Motive; proof: boolean; pay: number; fates: FateView[]; story: string; cold: { score: number } | null };
export type PastRow = { id: string; kind: Kind; title: string; city: string; stars: number; ok: boolean; at: number; days: number; who: string; how: Mean; why: Motive; fate: string | null };
export type FileRow = Person & { facts: Fact[]; region: string; age: number };
export type RedView = { n: number; need: number; frags: { text: string; dim: Dim | null; val: string | null }[]; found: number; tries: number; wait: number };
export type WeekView = { n: number; done: number | null; board: { name: string; score: number; me: boolean }[]; last: { place: number; cr: number } | null; until: number };
export type Book = {
  took: number; solved: number; wrong: number; late: number; five: number; stars: number; kinds: Partial<Record<Kind, number>>; fates: Record<string, number>; cities: string[]; earned: number; spent: number; hours: number;
  tails: number; seen: number; lost: number; px: number; clean: number; notes: number; stakes: number; shots: number; good: number; scenes: number; traces: number; talks: number; opened: number; shut: number; papers: number; neigh: number;
  threads: number; wrongs: number; lies: number; alibis: number; leads: number; colds: number; best: number | null; chores: number; freed: number; streak: number; peak: number; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankBook = (): Book => ({
  took: 0, solved: 0, wrong: 0, late: 0, five: 0, stars: 0, kinds: {}, fates: {}, cities: [], earned: 0, spent: 0, hours: 0, tails: 0, seen: 0, lost: 0, px: 0, clean: 0, notes: 0, stakes: 0, shots: 0, good: 0, scenes: 0, traces: 0, talks: 0, opened: 0, shut: 0,
  papers: 0, neigh: 0, threads: 0, wrongs: 0, lies: 0, alibis: 0, leads: 0, colds: 0, best: null, chores: 0, freed: 0, streak: 0, peak: 0, log: [],
});
export type AgencyView = {
  sign: string; rank: string; setup: Record<SetKey, string>; owned: string[]; gear: Gear[]; hours: number; hoursMax: number; focus: number; focusMax: number; coffee: boolean; city: string | null; aboard: boolean; night: boolean; sky: string; townHour: number;
  offers: OfferView[]; cases: CaseView[]; chores: ChoreView[]; week: WeekView; end: EndView | null; past: PastRow[]; file: number; red: RedView; book: Book; rivals: { name: string; stars: number; me: boolean }[];
};
export type AgencyPulse = { cases: number; end: boolean };
export type AgencyReply = { view: AgencyView; says: string; gains: string[]; bad?: boolean; clues?: Clue[]; mark?: { pid: string; col: Col; m: Mark } | null; tail?: { end: "ok" | "visto" | "perso"; notes: boolean[]; peak: number }; shots?: boolean[] };
