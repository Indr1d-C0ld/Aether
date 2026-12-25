// Il tribunale: le regole che servono anche al client. Un'udienza è fatta di testimoni che dicono delle cose e di un fascicolo di
// atti: chi legge bene trova l'atto che smentisce una frase. Sette giurati, ognuno con il suo carattere, si spostano di conseguenza.
// Chi mente, e quale atto lo dimostra, resta sul server (server/court.ts).
import type { Face } from "./crowd.ts";

// ------------------------------------------------------------------ i toni
export type Tone = "logica" | "cuore" | "ironia" | "regole";
export const TONES: Record<Tone, { label: string; what: string }> = {
  logica: { label: "Ragiona", what: "fatti, orari, uno dopo l'altro" },
  cuore: { label: "Commuovi", what: "le persone prima delle carte" },
  ironia: { label: "Sdrammatizza", what: "una battuta, detta seria" },
  regole: { label: "Cita la legge", what: "l'articolo giusto al momento giusto" },
};
export const TONE_IDS = Object.keys(TONES) as Tone[];
/** Che cosa piace e che cosa indispone, secondo il carattere (shared/crowd.ts). */
export const TASTE: Record<string, { likes: Tone[]; hates: Tone }> = {
  secco: { likes: ["logica"], hates: "cuore" }, ciarla: { likes: ["cuore"], hates: "regole" }, guardingo: { likes: ["regole"], hates: "ironia" }, allegro: { likes: ["ironia"], hates: "regole" },
  fretta: { likes: ["ironia"], hates: "cuore" }, blu: { likes: ["cuore"], hates: "ironia" }, fiero: { likes: ["regole"], hates: "logica" }, curioso: { likes: ["logica"], hates: "regole" },
};
export const toneOn = (temper: string, tone: Tone): -1 | 0 | 1 => (TASTE[temper]?.likes.includes(tone) ? 1 : TASTE[temper]?.hates === tone ? -1 : 0);

// ------------------------------------------------------------------ chi ti difende
export type LawyerId = "a01" | "a02" | "a03" | "a04" | "a05" | "a06" | "a07" | "a08" | "a09";
/** power: quello che fa una volta per udienza. need: udienze vinte per poterlo chiamare. */
export type Lawyer = { name: string; sex: "m" | "f"; tag: string; bio: string; fee: number; need: number; power: string; does: string; calls?: number; plea?: number; appeal?: number; ban?: number };
export const LAWYERS: Record<LawyerId, Lawyer> = {
  a01: { name: "Gemma Sospiri", sex: "f", tag: "d'ufficio", bio: "Undici fascicoli sotto il braccio, e il tuo è l'ottavo. Dorme in treno, mangia in ascensore, non ha mai perso un ombrello.", fee: 0, need: 0, power: "Chiede cinque minuti", does: "recupera un richiamo del giudice" },
  a02: { name: "Ettore Lentini", sex: "m", tag: "guarda le mani", bio: "Faceva l'orologiaio. Dice che chi mente si tocca qualcosa: un bottone, un anello, il nodo della cravatta.", fee: 180, need: 0, power: "Osserva", does: "dice se chi testimonia sta mentendo" },
  a03: { name: "Bianca Tuonidoro", sex: "f", tag: "si sente dal corridoio", bio: "Dieci anni di teatro, poi la toga. I verbalizzanti scrivono «applausi» e poi lo cancellano.", fee: 260, need: 2, power: "Prende la scena", does: "parla alla giuria un'altra volta, e senza irritare nessuno", appeal: 1.4 },
  a04: { name: "Ulrich Codazzi", sex: "m", tag: "tutto a memoria", bio: "Sa a che pagina sta ogni articolo. A casa ha tre copie dello stesso codice: una per leggere, una per sottolineare, una per dormire.", fee: 280, need: 3, power: "Solleva un'eccezione", does: "la prossima contestazione sbagliata non costa niente", calls: 1 },
  a05: { name: "Mina Archivolti", sex: "f", tag: "vive fra le carte", bio: "Ha cominciato in archivio e non ne è mai uscita del tutto. Riconosce un fascicolo dall'odore della colla.", fee: 340, need: 5, power: "Sfoglia il fascicolo", does: "toglie di mezzo metà degli atti che non c'entrano" },
  a06: { name: "Renato Volpicelli", sex: "m", tag: "tratta su tutto", bio: "Il processo migliore, per lui, è quello che non comincia. Ha un accordo in tasca per ogni stagione.", fee: 300, need: 4, power: "Due parole in corridoio", does: "ammorbidisce chi, in giuria, ti vede peggio", plea: 12 },
  a07: { name: "Dalia Rotocalco", sex: "f", tag: "conosce le redazioni", bio: "Arriva in aula con due fotografi e tre titoli già scritti. Se si vince, lo sanno tutti. Se si perde, anche.", fee: 320, need: 6, power: "Fa entrare i giornali", does: "se si vince la fama è doppia, e la giuria sta composta" },
  a08: { name: "Nico Primacausa", sex: "m", tag: "alle prime armi", bio: "Toga in prestito, cravatta della laurea, un quaderno pieno di domande. Impara in fretta: ogni udienza vinta insieme vale doppio.", fee: 60, need: 0, power: "Ha studiato tutta la notte", does: "indica un atto che serve; più vincete insieme, più ne indica" },
  a09: { name: "Olga Severini", sex: "f", tag: "stava dall'altra parte", bio: "Vent'anni di accusa, poi ha cambiato sedia. Conosce ogni trucco perché metà li ha inventati.", fee: 520, need: 10, power: "Anticipa la mossa", does: "dice che cosa pensa ognuno in giuria, e quale frase non torna", ban: 1 },
};
export const LAWYER_IDS = Object.keys(LAWYERS) as LawyerId[];

// ------------------------------------------------------------------ chi giudica
export type JudgeId = "g01" | "g02" | "g03" | "g04" | "g05" | "g06" | "g07" | "g08";
export type Judge = { name: string; sex: "m" | "f"; calls: number; loves: Tone; hates: Tone; about: string };
export const JUDGES: Record<JudgeId, Judge> = {
  g01: { name: "Aristide Pendola", sex: "m", calls: 3, loves: "logica", hates: "cuore", about: "Tiene tre orologi sul banco e li fa andare d'accordo. Chi perde tempo se ne accorge subito." },
  g02: { name: "Wanda Silenzi", sex: "f", calls: 3, loves: "regole", hates: "ironia", about: "Parla così piano che tutti smettono di respirare per sentirla. L'ultima risata in aula è di sei anni fa." },
  g03: { name: "Placido Bonaccorsi", sex: "m", calls: 5, loves: "cuore", hates: "regole", about: "Ha nove nipoti e una caramella per chiunque salga a testimoniare. Si addormenta solo nelle cause civili." },
  g04: { name: "Iole Martelletti", sex: "f", calls: 4, loves: "regole", hates: "ironia", about: "Ha consumato quattro martelletti. Il quinto è di quercia, e lo porta a casa la sera." },
  g05: { name: "Oreste Baffi", sex: "m", calls: 4, loves: "ironia", hates: "logica", about: "Scrive le sentenze in versi e poi le ricopia in prosa. I versi li tiene in un cassetto che nessuno apre." },
  g06: { name: "Sibilla Quorum", sex: "f", calls: 4, loves: "logica", hates: "cuore", about: "Conta tutto: le sedie, le pause, le parole. Dice che la verità è quasi sempre un numero dispari." },
  g07: { name: "Tancredi Dell'Orma", sex: "m", calls: 4, loves: "cuore", hates: "logica", about: "Ha fatto il maestro elementare per trent'anni. Riconosce una bugia dal modo in cui si guarda la finestra." },
  g08: { name: "Nives Calamaio", sex: "f", calls: 5, loves: "ironia", hates: "regole", about: "Beve un tè diverso per ogni udienza e disegna i testimoni sul margine del verbale. Somigliano." },
};
export const JUDGE_IDS = Object.keys(JUDGES) as JudgeId[];

// ------------------------------------------------------------------ come ti presenti
export type SuitId = "solito" | "grigio" | "felpa" | "papillon" | "cappotto" | "maglione" | "spilla" | "gessato";
export const SUITS: Record<SuitId, { label: string; note: string; cost: number; likes: string[]; hates: string[] }> = {
  solito: { label: "Quello che hai addosso", note: "non dice niente a nessuno", cost: 0, likes: [], hates: [] },
  grigio: { label: "Completo grigio", note: "in ordine, come una pratica", cost: 180, likes: ["guardingo", "fiero"], hates: ["allegro"] },
  felpa: { label: "Felpa con cappuccio", note: "sei tu e basta", cost: 60, likes: ["allegro", "curioso"], hates: ["fiero"] },
  papillon: { label: "Papillon a pois", note: "qualcuno sorride prima che tu apra bocca", cost: 140, likes: ["allegro", "ciarla"], hates: ["secco"] },
  cappotto: { label: "Cappotto lungo", note: "entra prima di te", cost: 260, likes: ["secco", "fretta"], hates: ["ciarla"] },
  maglione: { label: "Maglione fatto a mano", note: "si vede che qualcuno ti vuole bene", cost: 120, likes: ["blu", "ciarla"], hates: ["fretta"] },
  spilla: { label: "Giacca con la spilla", note: "la spilla è di una causa persa, e la porti lo stesso", cost: 220, likes: ["blu", "curioso"], hates: ["guardingo"] },
  gessato: { label: "Gessato", note: "costa più della cauzione", cost: 480, likes: ["fiero", "secco"], hates: ["blu"] },
};
export const SUIT_IDS = Object.keys(SUITS) as SuitId[];

// ------------------------------------------------------------------ preparare la causa
export type PrepId = "elenco" | "perito" | "giurati" | "amico" | "sonno" | "scambio" | "sgambetto";
export const PREP: Record<PrepId, { label: string; what: string; cost: number; max: number }> = {
  elenco: { label: "Fatti dare l'elenco dei testimoni", what: "sai chi parlerà, e di che cosa", cost: 40, max: 1 },
  perito: { label: "Paga una perizia", what: "un atto che serve davvero resta segnato", cost: 90, max: 2 },
  giurati: { label: "Chiedi in giro della giuria", what: "conosci il carattere di tutti e sette", cost: 60, max: 1 },
  amico: { label: "Chiama chi ti conosce", what: "una persona che si fida di te parla bene di te", cost: 0, max: 2 },
  sonno: { label: "Dormici sopra", what: "in aula hai un richiamo in più da spendere", cost: 0, max: 1 },
  scambio: { label: "Ricusa un posto in giuria", what: "una sedia cambia persona", cost: 30, max: 2 },
  sgambetto: { label: "Fai sparire un testimone", what: "funziona poco più di una volta su due, e se si scopre è peggio", cost: 200, max: 1 },
};
export const PREP_IDS = Object.keys(PREP) as PrepId[];
/** Quante mosse prima dell'udienza. */
export const MOVES = { mio: 5, ruolo: 3, celebre: 3 };

// ------------------------------------------------------------------ i numeri
export const SEATS = 7;
export const TO_WIN = 4;
export const DOCKET = 3; // cause a ruolo ogni giorno
export const OWN_DAYS = 7; // poi si decide senza di te
export const PRESS = 6; // quante volte si può incalzare, in tutta l'udienza
export const LEAN = { right: 20, wrong: -12, missed: -13, clean: 5, onHonest: -16, like: 8, dislike: -9, flat: 2, closeLike: 6, closeDislike: -6, closeFlat: 2, judgeLoves: 3, judgeHates: -4, proof: 3, friend: 5, suit: 6 };
/** Quanta parte del sequestro torna, secondo com'è finita. */
export const BACK = { assolto: 1, accordo: 0.5, condanna: 0, servizio: 0.4 };
export const SERVICE_DAYS = 5;

export type Side = "difesa" | "accusa";
export type CaseKind = "mio" | "ruolo" | "celebre";
export type DocKind = "orario" | "meteo" | "pianta" | "tabulato" | "perizia" | "ricevuta" | "foto" | "cartella" | "registro" | "verbale" | "giornale" | "lettera";
export const DOC_KINDS: DocKind[] = ["orario", "meteo", "pianta", "tabulato", "perizia", "ricevuta", "foto", "cartella", "registro", "verbale", "giornale", "lettera"];

// ------------------------------------------------------------------ quello che si vede
export type Who = { id: string; name: string; face: Face; trade?: string };
export type JurorView = { who: Who; /** null: non sai com'è fatta */ temper: string | null; /** -2 contro … 2 a favore: si legge in faccia */ mood: -2 | -1 | 0 | 1 | 2; lean: number | null; known: boolean };
export type DocView = { id: string; kind: DocKind; title: string; text: string; star: boolean; out: boolean };
export type ClaimView = { text: string; pressed: string | null; nervous: boolean; broken: string | null };
export type StandView = { n: number; of: number; who: Who; claims: ClaimView[]; done: null | "crollato" | "congedato"; read: null | "mente" | "sincero"; appealed: boolean };
export type HearingView = {
  id: string; kind: CaseKind; title: string; city: string; side: Side; accused: Who; judge: JudgeId; lawyer: LawyerId; suit: SuitId; seed: number; hour: number; sky: string;
  calls: number; callsMax: number; press: number; jury: JurorView[]; votes: number; docs: DocView[]; stand: StandView | null; power: boolean; shield: boolean; broken: number;
  /** l'arringa: tre momenti, quattro toni */ closing: Record<Tone, string>[] | null; /** quante frasi dell'arringa sono già dette */ spoken: number; says: { who: string; text: string }[];
};
export type CaseView = {
  id: string; kind: CaseKind; /** null: non l'hai ancora presa */ side: Side | null; title: string; text: string; city: string; accused: Who; crime: string; charges: string[]; until: number; grade: number; pay: number; judge: JudgeId;
  moves: number; movesMax: number; prep: Record<PrepId, number>; roster: { who: Who; about: string[] }[] | null; jury: JurorView[]; friends: Who[]; fakes: boolean; appeal: boolean; done: null | "vinta" | "persa" | "accordo";
};
export type SeizeView = { credits: number; files: number; chip: string | null; hw: string[] };
export type PleaView = { back: number; tries: number; odds: number };
export type ServiceView = { until: number; items: { label: string; n: number; have: number }[]; back: number };
export type DutyView = { id: string; title: string; text: string; who: Who; claims: string[]; docs: DocView[]; done: null | { said: boolean; right: boolean; why: string } };
export type WeekView = { n: number; until: number; c: CaseView; tried: boolean; best: number | null; board: { name: string; score: number; you: boolean }[] };
export type RivalView = { id: string; handle: string; charges: number; until: number; mine: boolean; why: string | null };
export type VerdictView = {
  id: string; kind: CaseKind; side: Side; title: string; accused: Who; won: boolean; votes: number; score: number; stars: number; jury: { who: Who; yes: boolean; temper: string }[]; gains: string[]; truth: string | null;
  /** che cosa non tornava, testimone per testimone */ recap: { who: string; claim: string | null; doc: string | null; why: string; hit: boolean }[]; canAppeal: number | null; pick: boolean; press: string;
};
export type CourtLog = { at: number; title: string; side: Side; won: boolean; votes: number; tone: "ok" | "no" | "info" };
export type CourtBook = { trials: number; won: number; streak: number; bestStreak: number; unanimous: number; def: number; acc: number; broken: number; wrong: number; pleas: number; served: number; duty: number; dutyRight: number; dutyRun: number; earned: number; back: number; judges: Record<string, [number, number]>; lawyers: Record<string, [number, number]>; topics: string[]; curious: string[]; log: CourtLog[] };
export const blankCourt = (): CourtBook => ({ trials: 0, won: 0, streak: 0, bestStreak: 0, unanimous: 0, def: 0, acc: 0, broken: 0, wrong: 0, pleas: 0, served: 0, duty: 0, dutyRight: 0, dutyRun: 0, earned: 0, back: 0, judges: {}, lawyers: {}, topics: [], curious: [], log: [] });
export type CourtView = {
  now: number; city: string; hour: number; sky: string; own: (CaseView & { seized: SeizeView; plea: PleaView | null }) | null; docket: CaseView[]; duty: DutyView; week: WeekView; rivals: RivalView[];
  hearing: HearingView | null; verdict: VerdictView | null; service: ServiceView | null; suit: SuitId; suits: SuitId[]; lawyers: { id: LawyerId; ok: boolean; wins: number }[]; topicMax: number; curiousMax: number; book: CourtBook;
};
/** Nell'intestazione: una causa tua che aspetta, un'udienza a metà, quante cose nuove. */
export type CourtPulse = { own: boolean; live: boolean; duty: boolean } | null;
export type CourtReply = { says: string; gains: string[]; bad: boolean; view: CourtView };

/** Quanto vale una vittoria: da una a tre stelle. */
export const starsOf = (won: boolean, votes: number, wrong: number) => (!won ? 0 : votes >= SEATS && !wrong ? 3 : votes >= 6 ? 2 : 1);
export const moodOf = (lean: number): JurorView["mood"] => (lean <= -26 ? -2 : lean < -6 ? -1 : lean <= 6 ? 0 : lean < 26 ? 1 : 2);
export const MOOD_WORD = ["non ti crede", "scuote la testa", "ci sta pensando", "ti segue", "è dalla tua parte"] as const;
