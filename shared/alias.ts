// Doppia vita: le regole. Un'identità è un nome, un mestiere, un aspetto, dei documenti e dodici cose da raccontare di sé. Chi la
// incontra se le ricorda, e chi si conosce ne parla: due versioni diverse della stessa storia sono un sospetto. Al terzo sospetto, o
// quasi, l'identità brucia. Parole in server/alias-text.ts, motore in server/alias.ts, disegni in client/src/alias-art.ts.
import type { MaskId } from "./calls.ts";
import type { Face, How } from "./crowd.ts";

export const SLOTS = 3;
export const STEPS = 5; // uscite al giorno
export const INVITES = 3;
export const NEW_COST = 250;
export const BURN = 100;
/** Quanto pesa un confronto finito male, prima che la solidità lo attutisca. */
export const CLASH = 30;
export const FACE_CLASH = 24;
export const HABIT_GAIN = 4;
export const HABIT_MISS = 3;

// ------------------------------------------------------------------ che cosa si racconta di sé
export type TopicId = "origine" | "famiglia" | "animale" | "studi" | "sport" | "musica" | "piatto" | "paura" | "ferie" | "mezzo" | "hobby" | "sogno";
export const TOPICS: Record<TopicId, string> = {
  origine: "Da dove vieni", famiglia: "Famiglia", animale: "Animali in casa", studi: "Primo lavoro", sport: "Sport", musica: "Musica", piatto: "Colazione", paura: "Una paura", ferie: "Vacanze", mezzo: "Come ti muovi", hobby: "La domenica", sogno: "Un sogno nel cassetto",
};
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];
export const OPTS = 5; // risposte possibili per argomento
/** Le cose che si decidono subito; il resto nasce quando qualcuno lo chiede. */
export const START_FACTS = 4;

// ------------------------------------------------------------------ i mestieri di copertura
export type JobId = "fiori" | "ascensori" | "stampa" | "conti" | "piano" | "farmacia" | "lingue" | "scuola" | "case" | "gusto" | "uccelli" | "polizze";
export type JobDef = { label: string; note: string; color: string; /** sedi dove apre le porte */ kinds: string[]; /** voci al telefono che ci stanno bene */ masks: MaskId[] };
export const JOBS: Record<JobId, JobDef> = {
  fiori: { label: "fiorista", note: "Un mazzo in mano, e nessuno chiede il perché.", color: "#ff7ab0", kinds: ["shop", "med"], masks: ["pacco", "ristorante"] },
  ascensori: { label: "manutenzione ascensori", note: "Tutti hanno un ascensore che fa un rumore strano.", color: "#ffb84a", kinds: ["corp", "gov", "util"], masks: ["contatore", "condominio", "linea"] },
  stampa: { label: "giornalista", note: "Le domande sono il mestiere. Le risposte, un extra.", color: "#e8dcb8", kinds: ["news", "gov"], masks: ["giornale", "sondaggio"] },
  conti: { label: "commercialista", note: "La gente cambia discorso prima di te.", color: "#8ab0d8", kinds: ["corp", "bank"], masks: ["personale", "sondaggio"] },
  piano: { label: "pianista da hotel", note: "Si entra dal retro, si esce con gli applausi.", color: "#c8a0ff", kinds: ["shop"], masks: ["coro", "radio"] },
  farmacia: { label: "farmacista", note: "Ascolti i guai di tutti, e i tuoi non li chiede nessuno.", color: "#6affa8", kinds: ["med", "lab"], masks: ["smarriti", "oroscopo"] },
  lingue: { label: "interprete", note: "Capisci tutto due volte.", color: "#6ad8ff", kinds: ["law", "gov", "mil"], masks: ["biblioteca", "sondaggio"] },
  scuola: { label: "docente di geografia", note: "Sai sempre dove sei. Di solito.", color: "#a8d86a", kinds: ["edu", "lab"], masks: ["scuola", "biblioteca"] },
  case: { label: "agente immobiliare", note: "Hai le chiavi di case che non sono tue, ed è normale.", color: "#ff8a5a", kinds: ["shop", "corp", "bank"], masks: ["condominio", "ristorante"] },
  gusto: { label: "critica gastronomica", note: "Un taccuino, una forchetta, e le cucine si aprono.", color: "#ff5a5a", kinds: ["shop", "news"], masks: ["ristorante", "radio"] },
  uccelli: { label: "ornitologia", note: "Il binocolo si spiega da solo.", color: "#5ad8b0", kinds: ["lab", "util", "edu"], masks: ["smarriti", "giornale"] },
  polizze: { label: "assicurazioni", note: "Basta dirlo, e resti a parlare da solo.", color: "#9a9ab8", kinds: ["bank", "med", "law"], masks: ["personale", "contatore"] },
};
export const JOB_IDS = Object.keys(JOBS) as JobId[];

// ------------------------------------------------------------------ l'aspetto
export const VOLTI = 12;
export type TrickId = "nudo" | "occhiali" | "biondo" | "corvo" | "rame" | "grigio" | "baffi" | "scuri";
export const TRICKS: Record<TrickId, { label: string; note: string; cost: number }> = {
  nudo: { label: "Al naturale", note: "La tua faccia. Funziona finché non ti conosce nessuno.", cost: 0 },
  occhiali: { label: "Occhiali tondi", note: "Lenti neutre, aria di chi legge le istruzioni.", cost: 120 },
  biondo: { label: "Parrucca bionda", note: "Pettinata bene regge anche il vento.", cost: 260 },
  corvo: { label: "Parrucca nera", note: "Così nera che fa ombra.", cost: 260 },
  rame: { label: "Parrucca rossa e lentiggini", note: "Tutti ricordano i capelli. Nessuno ricorda il resto.", cost: 340 },
  grigio: { label: "Vent'anni di più", note: "Grigio alle tempie, e la gente ti cede il posto.", cost: 380 },
  baffi: { label: "Baffi finti", note: "Un classico. Non starnutire.", cost: 180 },
  scuri: { label: "Occhiali scuri", note: "Dentro casa, di sera: o sei una celebrità, o hai qualcosa da nascondere.", cost: 160 },
};
export const TRICK_IDS = Object.keys(TRICKS) as TrickId[];
export type OutfitId = "solito" | "grigio" | "gessato" | "papillon" | "maglione" | "felpa" | "trench" | "camice" | "tuta" | "grembiule";
export const OUTFITS: Record<OutfitId, { label: string; note: string; cost: number; jobs: JobId[] }> = {
  solito: { label: "Quello che capita", note: "Roba tua, lavata da poco.", cost: 0, jobs: [] },
  grigio: { label: "Completo grigio", note: "Invisibile dalle nove alle cinque.", cost: 220, jobs: ["conti", "polizze", "case"] },
  gessato: { label: "Gessato", note: "Righe sottili, promesse grosse.", cost: 480, jobs: ["conti", "case", "lingue"] },
  papillon: { label: "Papillon", note: "Annodato a mano, dopo undici tentativi.", cost: 320, jobs: ["piano", "gusto"] },
  maglione: { label: "Maglione a rombi", note: "Ispira fiducia, e un po' di tenerezza.", cost: 150, jobs: ["scuola", "uccelli"] },
  felpa: { label: "Felpa", note: "Con il cappuccio, per i giorni in cui va così.", cost: 90, jobs: ["uccelli", "stampa"] },
  trench: { label: "Impermeabile", note: "Colletto alzato anche con il sole.", cost: 360, jobs: ["stampa", "lingue", "polizze"] },
  camice: { label: "Camice bianco", note: "Con la penna nel taschino. Una penna sola.", cost: 200, jobs: ["farmacia", "scuola"] },
  tuta: { label: "Tuta da lavoro", note: "Una macchia di grasso, messa ad arte.", cost: 170, jobs: ["ascensori"] },
  grembiule: { label: "Grembiule", note: "Profuma di eucalipto, o di soffritto.", cost: 130, jobs: ["fiori", "gusto"] },
};
export const OUTFIT_IDS = Object.keys(OUTFITS) as OutfitId[];
export const VOLTO_IDS = Array.from({ length: VOLTI }, (_, i) => `v${String(i + 1).padStart(2, "0")}`);
export const faceId = (volto: number, trick: TrickId) => `${VOLTO_IDS[volto] ?? VOLTO_IDS[0]}${TRICK_IDS.indexOf(trick)}`;
export const VOLTO_SEX = "mfmfmfmfmfmf";
export const faceOf = (volto: number, trick: TrickId): Face => ({ id: faceId(volto, trick), sex: VOLTO_SEX[volto] === "f" ? "f" : "m" });
export type Guise = { volto: number; trick: TrickId; outfit: OutfitId };
/** Da qui in su, chi le descrive descrive la stessa faccia. */
export const ALIKE = 0.6;
/** Quanto due identità si somigliano, da 0 a 1: la faccia sotto è la stessa, il resto si cambia. */
export const alike = (a: Guise, b: Guise) => Math.min(1, (a.volto === b.volto ? 0.3 : 0.05) + (a.trick === b.trick ? 0.45 : 0) + (a.outfit === b.outfit ? 0.25 : 0));

// ------------------------------------------------------------------ i documenti
export const DOCS: { label: string; note: string; cost: number }[] = [
  { label: "Un biglietto da visita", note: "Cartoncino, due righe, un numero che squilla a vuoto.", cost: 0 },
  { label: "Una tessera della biblioteca", note: "Con la foto. Nessuno mente a una biblioteca.", cost: 400 },
  { label: "Bollette e un abbonamento", note: "Chi paga la luce esiste.", cost: 1200 },
  { label: "Una vita intera", note: "Pagelle, cartoline, una multa del 2019. Ci credi quasi anche tu.", cost: 3200 },
];

// ------------------------------------------------------------------ le abitudini: una al giorno, per ogni identità
export type HabitId = "giornale" | "caffe" | "piccioni" | "coro" | "lotto" | "cane" | "nuoto" | "scacchi" | "lavanderia" | "libri" | "balcone" | "messaggio";
export const HABIT_IDS: HabitId[] = ["giornale", "caffe", "piccioni", "coro", "lotto", "cane", "nuoto", "scacchi", "lavanderia", "libri", "balcone", "messaggio"];

// ------------------------------------------------------------------ dove si va
export type PlaceId = "bar" | "mercato" | "circolo" | "biblioteca" | "condominio" | "stazione" | "sala" | "museo";
export type Gift = "fiducia" | "voci" | "crediti" | "calma" | "xp" | "prove" | "solido" | "nomi";
export const PLACES: Record<PlaceId, { label: string; note: string; gift: Gift; gives: string }> = {
  bar: { label: "Il bar all'angolo", note: "Il banco è lungo, la memoria di chi serve pure.", gift: "voci", gives: "una voce di quelle buone" },
  mercato: { label: "Il mercato", note: "Tutti gridano. È il posto migliore per parlare piano.", gift: "crediti", gives: "qualche affare" },
  circolo: { label: "Il circolo", note: "Tre tavoli da carte e un verbale del 1987 ancora aperto.", gift: "fiducia", gives: "la simpatia di chi incontri" },
  biblioteca: { label: "La biblioteca", note: "Si parla sottovoce, quindi ascoltano tutti.", gift: "xp", gives: "esperienza" },
  condominio: { label: "La scala B", note: "Il vicinato: il servizio segreto più antico del mondo.", gift: "solido", gives: "un'identità più solida" },
  stazione: { label: "La stazione", note: "Nessuno si aspetta di rivederti. Fino a domani.", gift: "calma", gives: "un po' di calore in meno" },
  sala: { label: "La sala delle feste", note: "Tovaglie bianche, parenti lontanissimi.", gift: "nomi", gives: "qualche conoscenza in più" },
  museo: { label: "Il museo", note: "Davanti a un quadro si può tacere a lungo.", gift: "prove", gives: "un sospetto in meno" },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

// ------------------------------------------------------------------ gli effetti fuori da qui
/** Quanto si nota in una sede chi ha addosso l'identità giusta. */
export const coverMul = (solid: number, docs: number) => Math.max(0.35, 0.86 - solid * 0.0035 - docs * 0.05);
/** Il rischio alla frontiera, mostrando i documenti dell'identità. */
export const borderMul = (solid: number, docs: number) => Math.max(0.15, 0.95 - solid * 0.004 - docs * 0.13);
/** Quanta confidenza in più, e quanto sospetto in meno, al telefono. */
export const voiceGain = (solid: number) => ({ bel: 4 + Math.round(solid / 14), sus: 3 + Math.round(solid / 25) });
/** Quanto un sospetto si sente, con un'identità solida. */
export const soften = (n: number, solid: number, docs: number) => Math.max(4, Math.round(n * (1 - solid * 0.004 - docs * 0.06)));
export const solidWord = (n: number) => (n >= 85 ? "ci crede anche tua madre" : n >= 60 ? "solida" : n >= 35 ? "credibile" : n >= 15 ? "fresca di stampa" : "di cartone");
export const doubtWord = (n: number) => (n >= 75 ? "ne parlano tutti" : n >= 50 ? "qualcuno indaga" : n >= 25 ? "qualche occhiata" : n > 0 ? "un dubbio" : "nessun sospetto");

// ------------------------------------------------------------------ quello che si vede
export type Who = { id: string; name: string; face: Face; trade: string };
export type Fact = { topic: TopicId; text: string } | null;
export type Risk = { id: string; kind: "storia" | "volto"; a: Who; b: Who; topic: TopicId | null; text: string; due: number; fix: { pid: string; name: string }[] };
export type Recall = { who: Who; at: number; facts: { topic: TopicId; text: string; ok: boolean }[] };
export type AliasView = {
  id: string; name: string; job: JobId; face: Face; guise: Guise; outfits: OutfitId[]; docs: number; solid: number; doubt: number; born: number; worn: boolean; facts: Record<TopicId, string | null>;
  habit: HabitId; habitText: string; habitDone: boolean; run: number; outs: number; risks: Risk[]; known: Recall[]; burning: Burn | null; next: { cost: number; label: string } | null;
};
export type Burn = { who: Who; text: string; opts: { id: BurnId; label: string; note: string; why: string | null }[] };
export type BurnId = "sparisci" | "confessa" | "gemello";
export type InviteView = { id: string; place: PlaceId; title: string; text: string; grade: number; pay: number; job: JobId | null; done: null | number };
export type BeatKind = "fatto" | "mestiere" | "doppio" | "gesto";
export type BeatView = { kind: BeatKind; who: Who; hint: string; text: string; opts: { id: string; text: string; out: boolean }[]; fresh: boolean };
export type SceneView = { alias: string; name: string; face: Face; guise: Guise; job: JobId; place: PlaceId; invite: string | null; title: string; text: string; i: number; n: number; good: number; bad: number; note: boolean; beat: BeatView; cast: Who[]; log: { who: string; text: string; tone: "ok" | "no" | "info" }[]; seed: number };
export type EndView = { title: string; stars: number; text: string; gains: string[]; good: number; n: number; place: PlaceId; name: string; face: Face; guise: Guise; cast: Who[]; seed: number; bad: string[] };
export type DoubleView = { id: string; name: string; face: Face; says: { who: Who; text: string }[]; done: null | { right: boolean; pair: [number, number]; pick: [number, number]; topic: string } ; choose: boolean };
export type Grave = { name: string; job: JobId; face: Face; days: number; outs: number; end: string; at: number };
export type AliasBook = {
  born: number; outs: number; perfect: number; right: number; wrong: number; improv: number; quiz: number; dodge: number; fixed: number; clashes: number; burnt: number; saved: number; habits: number; bestRun: number; doubles: number; doublesOk: number; doubleRun: number; bestDouble: number;
  earned: number; cover: number; blame: number; border: number; voice: number; byPlace: Partial<Record<PlaceId, [number, number]>>; byTopic: Partial<Record<TopicId, [number, number]>>; events: string[]; graves: Grave[]; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankAlias = (): AliasBook => ({ born: 0, outs: 0, perfect: 0, right: 0, wrong: 0, improv: 0, quiz: 0, dodge: 0, fixed: 0, clashes: 0, burnt: 0, saved: 0, habits: 0, bestRun: 0, doubles: 0, doublesOk: 0, doubleRun: 0, bestDouble: 0, earned: 0, cover: 0, blame: 0, border: 0, voice: 0, byPlace: {}, byTopic: {}, events: [], graves: [], log: [] });
export type AliasView2 = {
  now: number; city: string; hour: number; sky: string; steps: number; max: number; credits: number; volto: number; list: AliasView[]; worn: string | null; tricks: TrickId[]; outfits: OutfitId[];
  invites: InviteView[]; double: DoubleView; scene: SceneView | null; end: EndView | null; draft: Draft; book: AliasBook; known: number; notes: number;
};
/** Il foglio bianco: nomi e storie fra cui scegliere, prima di pagare. */
export type Draft = { names: string[]; facts: { topic: TopicId; opts: string[] }[]; habits: { id: HabitId; text: string }[] };
export type AliasReply = { says: string; gains: string[]; bad: boolean; view: AliasView2 };
export type AliasPulse = { live: boolean; burning: boolean; risk: boolean; habit: boolean } | null;
export const NOTE_COST = 60; // un foglietto nella manica
export const starsFor = (good: number, n: number) => (good >= n ? 3 : good >= n - 1 ? 2 : good * 2 >= n ? 1 : 0);
