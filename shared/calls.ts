// Il centralino: telefonate dal vivo con gli abitanti. Chi si finge di essere, che cosa si cerca, come va avanti una chiacchierata,
// la stanza, gli attrezzi, chi ascolta sulla linea. In fondo il turno alle spine: la stessa simulazione gira sullo schermo e sul server.
import type { Face, How } from "./crowd.ts";

// ------------------------------------------------------------------ chi si finge di essere
export type MaskId = "te" | "sbagliato" | "sondaggio" | "pacco" | "condominio" | "smarriti" | "linea" | "radio" | "biblioteca" | "scuola" | "contatore" | "personale" | "giornale" | "oroscopo" | "ristorante" | "coro";
export type MaskDef = {
  label: string; note: string; color: string;
  /** a chi suona naturale: mestieri e passatempi */ trades: string[]; hobbies: string[];
  /** quanto ci si fida al «pronto», e quanto si sospetta */ ice: number; sus: number;
  /** quello per cui è fatta */ good: AimId[];
  /** quanto costa impararla, e chi la insegna gratis */ cost: number; teach: string[];
};
export type AimId = "chiacchiera" | "orari" | "amici" | "voce" | "lavoro" | "segreto" | "mano" | "avviso" | "scusa";
export const MASKS: Record<MaskId, MaskDef> = {
  te: { label: "Con la tua voce", note: "Nessuna maschera. Con chi ti conosce è la strada migliore; con gli altri, la più lunga.", color: "#e8ecff", trades: [], hobbies: [], ice: 20, sus: 6, good: ["chiacchiera", "amici", "avviso", "scusa"], cost: 0, teach: [] },
  sbagliato: { label: "Numero sbagliato", note: "Nessuno sospetta di chi si scusa. Per fermarsi a parlare, però, ci vuole grazia.", color: "#8ad8ff", trades: ["senza", "custode", "camion"], hobbies: ["telefono", "gatto", "piante"], ice: 18, sus: 4, good: ["chiacchiera", "amici"], cost: 0, teach: [] },
  sondaggio: { label: "Un sondaggio", note: "Tre domande soltanto. Diventano sempre di più.", color: "#ffd23d", trades: ["sportello", "contabile", "docente", "consulente"], hobbies: ["tv", "legge", "spesa"], ice: 26, sus: 14, good: ["orari", "voce"], cost: 0, teach: [] },
  pacco: { label: "Consegna di un pacco", note: "Un pacco lo aspettano tutti, anche chi non ha ordinato niente.", color: "#d8a05a", trades: ["corriere", "elettronica", "farmacia", "porto"], hobbies: ["spesa", "saldatore", "giochi"], ice: 32, sus: 16, good: ["orari", "lavoro"], cost: 0, teach: [] },
  condominio: { label: "L'inquilino di sopra", note: "C'è sempre una perdita, un rumore, una riunione.", color: "#c08a6a", trades: ["custode", "elettricista", "estetista", "senza"], hobbies: ["piante", "cucina", "gatto", "cane"], ice: 28, sus: 14, good: ["amici", "chiacchiera", "voce"], cost: 0, teach: [] },
  smarriti: { label: "Oggetti smarriti", note: "Un ombrello, un guanto, una chiave. Qualcosa l'hanno perso tutti.", color: "#a0c86a", trades: ["taxi", "metro", "cargo", "camion"], hobbies: ["foto", "cinema", "concerto", "corsa"], ice: 30, sus: 12, good: ["orari", "amici"], cost: 0, teach: [] },
  linea: { label: "Assistenza della linea", note: "«Le risulta un fruscio?» Il fruscio risulta a tutti.", color: "#4affc8", trades: ["reti", "analista", "elettronica", "centralino"], hobbies: ["irc", "bbs", "scarica", "codice"], ice: 34, sus: 20, good: ["segreto", "lavoro"], cost: 420, teach: ["centralino", "reti"] },
  radio: { label: "Un concorso alla radio", note: "«È in diretta!» Nessuno riaggancia in faccia a un premio.", color: "#ff5a9a", trades: ["bar", "taxi", "estetista", "chef"], hobbies: ["radio", "karaoke", "tv", "concerto"], ice: 36, sus: 18, good: ["chiacchiera", "voce"], cost: 380, teach: ["dj", "musicista"] },
  biblioteca: { label: "La biblioteca", note: "Un libro mai restituito, dal 2021. La colpa apre molte porte.", color: "#b08aff", trades: ["docente", "matricola", "archivista", "tribunale"], hobbies: ["legge", "scacchi", "ansi"], ice: 32, sus: 10, good: ["orari", "amici", "segreto"], cost: 300, teach: ["archivista", "docente"] },
  scuola: { label: "Compagni di banco", note: "«Non ti ricordi?» Quasi nessuno ha il coraggio di dire di no.", color: "#ff9a5a", trades: ["agente", "guardia", "croupier", "pm"], hobbies: ["carte", "bar", "giochi", "scacchi"], ice: 24, sus: 22, good: ["chiacchiera", "mano", "segreto"], cost: 460, teach: ["matricola", "docente"] },
  contatore: { label: "Lettura del contatore", note: "Si parla di numeri, e con i numeri la gente si distrae.", color: "#9ab0c8", trades: ["elettricista", "porto", "custode", "chef"], hobbies: ["cucina", "saldatore", "tracker"], ice: 34, sus: 15, good: ["orari", "lavoro"], cost: 320, teach: ["elettricista"] },
  personale: { label: "L'ufficio del personale", note: "Una pratica in sospeso, un timbro che manca, una voce che sbadiglia.", color: "#6a9aff", trades: ["guardia", "corsia", "contabile", "sportello", "agente"], hobbies: ["telefono", "legge"], ice: 38, sus: 24, good: ["lavoro", "mano"], cost: 640, teach: ["contabile", "consulente"] },
  giornale: { label: "Una rubrica del giornale", note: "«Vorremmo raccontare la sua storia.» Ognuno pensa di averne una.", color: "#e0d0a8", trades: ["fotoreporter", "giornalista", "musicista", "dj", "pm"], hobbies: ["foto", "legge", "cinema", "scacchi"], ice: 30, sus: 18, good: ["voce", "segreto"], cost: 520, teach: ["giornalista", "fotoreporter"] },
  oroscopo: { label: "L'oroscopo personale", note: "Saturno non c'entra mai. Però ascolta.", color: "#d07aff", trades: ["estetista", "croupier", "farmacia", "taxi"], hobbies: ["carte", "tv", "telefono", "piante"], ice: 28, sus: 16, good: ["chiacchiera", "segreto", "mano"], cost: 340, teach: ["estetista", "croupier"] },
  ristorante: { label: "Conferma del tavolo", note: "Un tavolo per due, a nome suo. E allora con chi ci va?", color: "#ff7a4a", trades: ["consulente", "analista", "pm", "corsia"], hobbies: ["cucina", "bar", "cinema"], ice: 32, sus: 13, good: ["amici", "orari"], cost: 300, teach: ["chef", "bar"] },
  coro: { label: "Il coro del quartiere", note: "Manca una voce. Basta una prova, anche adesso, anche piano.", color: "#7ae08a", trades: ["musicista", "corsia", "cargo", "matricola"], hobbies: ["karaoke", "tracker", "concerto", "radio"], ice: 26, sus: 8, good: ["amici", "mano", "chiacchiera"], cost: 260, teach: ["musicista"] },
};
export const MASK_IDS = Object.keys(MASKS) as MaskId[];
export const START_MASKS: MaskId[] = ["te", "sbagliato", "sondaggio", "pacco", "condominio", "smarriti"];

// ------------------------------------------------------------------ che cosa si cerca
/** Ogni cosa si ottiene a gradi: tre domande, una più grossa dell'altra. */
export const AIMS: Record<AimId, { label: string; note: string; color: string; steps: [string, string, string]; /** con la propria voce si può? */ open: boolean }> = {
  chiacchiera: { label: "Due parole", note: "Solo compagnia. Vale più di quanto sembri.", color: "#ffb86a", steps: ["un saluto", "una confidenza", "un segreto da poco"], open: true },
  orari: { label: "La sua giornata", note: "Dove sarà e quando: va dritto nella rubrica.", color: "#6ad8ff", steps: ["la giornata di oggi", "quella di domani, e che carattere ha", "chi frequenta e che cosa ama"], open: false },
  amici: { label: "Chi conosce", note: "Un nome tira l'altro.", color: "#8ae08a", steps: ["un nome", "una presentazione", "tutto il giro"], open: true },
  voce: { label: "Le voci che girano", note: "Notizie per la tua radio, indizi per i tuoi casi, spiccioli da una redazione.", color: "#ffe06a", steps: ["una voce", "una storia vera", "la storia intera"], open: true },
  lavoro: { label: "Dove lavora", note: "Dritte sulla sede: turni, pianta, porte.", color: "#6a9aff", steps: ["i turni", "la pianta e i giri", "un badge per un giorno"], open: false },
  segreto: { label: "Un segreto", note: "Un numero fuori elenco, un colpo in programma, un pezzo nascosto.", color: "#c07aff", steps: ["dove guardare", "un segreto vero", "una cosa lasciata per te"], open: false },
  mano: { label: "Un piacere", note: "Quello che il suo mestiere permette, senza aspettare che si fidi.", color: "#ff7ab0", steps: ["una mancia", "una mano", "una mano grossa"], open: false },
  avviso: { label: "Metti in guardia", note: "Qualcuno, in giro, telefona e finge. Dillo: chi ascolta sulla linea si rilassa.", color: "#4affa0", steps: ["un avvertimento", "un consiglio", "passaparola"], open: true },
  scusa: { label: "Chiedi scusa", note: "Per chi ti ha smascherato. Con la tua voce, e senza fretta.", color: "#d8d8e8", steps: ["non riaggancia", "ti ascolta", "ci mette una pietra sopra"], open: true },
};
export const AIM_IDS = Object.keys(AIMS) as AimId[];
/** Quanta confidenza serve per ogni gradino, e quanto si insospettisce chi se lo sente chiedere. */
export const GATES = [40, 64, 86] as const;
export const ASK_SUS = [6, 13, 22] as const;

// ------------------------------------------------------------------ la chiacchierata
/** Che cosa c'è sotto quello che dice: si capisce dalle parole. */
export type BeatKind = "domanda" | "dubbio" | "sfogo" | "battuta" | "fretta" | "vanto" | "curiosita" | "prova" | "silenzio" | "congedo";
export const BEATS: Record<BeatKind, { label: string; best: How[]; bad: How[]; w: number }> = {
  domanda: { label: "vuole una spiegazione", best: ["racconta"], bad: ["scherza"], w: 1.1 },
  dubbio: { label: "non ci crede del tutto", best: ["sodo"], bad: ["complimento"], w: 0.9 },
  sfogo: { label: "ha bisogno di dirlo a qualcuno", best: ["ascolta"], bad: ["sodo"], w: 1.2 },
  battuta: { label: "scherza", best: ["scherza"], bad: ["sodo"], w: 1 },
  fretta: { label: "ha altro da fare", best: ["sodo"], bad: ["racconta"], w: 0.9 },
  vanto: { label: "ci tiene che si sappia", best: ["complimento"], bad: ["scherza"], w: 1 },
  curiosita: { label: "vuole saperne di più", best: ["racconta"], bad: ["ascolta"], w: 0.9 },
  prova: { label: "ti mette alla prova", best: [], bad: ["scherza", "complimento"], w: 0.8 },
  silenzio: { label: "tace", best: ["ascolta"], bad: ["complimento", "sodo"], w: 0.6 },
  congedo: { label: "sta per salutare", best: [], bad: [], w: 0 },
};
export const BEAT_IDS = Object.keys(BEATS) as BeatKind[];
/** Le domande a cui risponde solo chi conosce davvero una persona. */
export type Topic = "mestiere" | "amico" | "tempo" | "passione" | "posto";
export const TOPICS: Record<Topic, string> = { mestiere: "che mestiere fa", amico: "chi frequenta", tempo: "che tempo fa da quelle parti", passione: "come passa il tempo libero", posto: "dove lavora" };
export const TOPIC_IDS = Object.keys(TOPICS) as Topic[];
export type Quality = "bene" | "così" | "male";
/** Come viene accolta una risposta: conta quello che ha appena detto, poi il suo carattere. */
export function judge(k: BeatKind, how: How, temper: { best: How[]; bad: How }): { q: Quality; bel: number; sus: number } {
  const b = BEATS[k];
  const q: Quality = b.best.includes(how) ? "bene" : b.bad.includes(how) ? "male" : "così";
  let bel = q === "bene" ? 9 : q === "male" ? -9 : 1;
  let sus = q === "bene" ? -2 : q === "male" ? 17 : 8;
  if (temper.best.includes(how)) (bel += 4), (sus -= 3);
  if (temper.bad === how) (bel -= 5), (sus += 6);
  return { q, bel, sus };
}
export const TURNS_MAX = 14;
export const SECS = 16; // il tempo per rispondere, prima che il silenzio si faccia strano
export const COINS = 8; // telefonate al giorno
export const BURN_D = 3; // per quanti giorni una città si ricorda di una voce smascherata

// ------------------------------------------------------------------ gli attrezzi
export type KitKey = "cuffia" | "nastro" | "rumori" | "linea";
export type Kit = Record<KitKey, number>;
export const KIT: Record<KitKey, { label: string; steps: { label: string; note: string; cost: number }[] }> = {
  cuffia: { label: "La cuffia", steps: [
    { label: "Una cornetta di bachelite", note: "Il sospetto si sente appena.", cost: 0 },
    { label: "Cuffia da centralinista", note: "Il sospetto si legge sulla lancetta. Un secondo in più per rispondere.", cost: 280 },
    { label: "Cuffia chiusa, da studio", note: "Senti il respiro: tre secondi in più per rispondere.", cost: 760 },
    { label: "Cuffia da sala d'ascolto", note: "Capisci che cosa c'è sotto le parole. Quattro secondi in più.", cost: 1900 },
  ] },
  nastro: { label: "Il registratore", steps: [
    { label: "Memoria e buona volontà", note: "Niente nastro.", cost: 0 },
    { label: "Un mangianastri", note: "Una volta per telefonata riascolti: la risposta peggiore si cancella.", cost: 240 },
    { label: "Registratore a due bobine", note: "Riascolti due volte per telefonata.", cost: 680 },
    { label: "Banco a quattro piste", note: "Riascolti tre volte per telefonata.", cost: 1700 },
  ] },
  rumori: { label: "I rumori di fondo", steps: [
    { label: "Il frigorifero", note: "Quello che c'è, c'è.", cost: 0 },
    { label: "Un nastro di ufficio", note: "Macchine da scrivere, una porta: le maschere partono un po' più credibili.", cost: 260 },
    { label: "Tre nastri di città", note: "Stazione, corridoio, pioggia. Le maschere partono credibili.", cost: 720 },
    { label: "La valigia dei rumori", note: "Ogni maschera ha il suo mondo intorno.", cost: 1800 },
  ] },
  linea: { label: "Il giro della linea", steps: [
    { label: "Dritta al palazzo", note: "La Guardia ascolta volentieri.", cost: 0 },
    { label: "Un ponte in cantina", note: "Chi ascolta sulla linea ci mette un quinto in più.", cost: 340 },
    { label: "Due città di rimbalzo", note: "Chi ascolta ci mette quasi il doppio.", cost: 900 },
    { label: "Un numero che non esiste", note: "Chi ascolta non sa nemmeno dove ascoltare.", cost: 2200 },
  ] },
};
export const KIT_KEYS = Object.keys(KIT) as KitKey[];
export const extraSecs = (n: number) => [0, 1, 3, 4][n] ?? 0;
export const LINE_CUT = [1, 0.8, 0.58, 0.38];

export type SetKey = "telefono" | "parete" | "luce" | "compagno";
export const SETUP: Record<SetKey, { label: string; opts: Record<string, { label: string; cost: number }> }> = {
  telefono: { label: "Il telefono", opts: { nero: { label: "Nero, a disco", cost: 0 }, rosso: { label: "Rosso, da emergenze", cost: 180 }, crema: { label: "Color crema, con la rubrica", cost: 220 }, trasparente: { label: "Trasparente, con le luci", cost: 420 }, ottone: { label: "Ottone e avorio", cost: 780 } } },
  parete: { label: "La parete", opts: { mappa: { label: "La mappa delle linee", cost: 0 }, piastrelle: { label: "Piastrelle verdi", cost: 160 }, orologi: { label: "Sei orologi, sei città", cost: 360 }, rubriche: { label: "Un muro di elenchi", cost: 300 }, murale: { label: "Un murale di cornette", cost: 540 } } },
  luce: { label: "La luce", opts: { neon: { label: "Un neon che ronza", cost: 0 }, verde: { label: "La lampada verde", cost: 150 }, spie: { label: "Solo le spie accese", cost: 240 }, carta: { label: "Lanterne di carta", cost: 260 }, insegna: { label: "L'insegna di una cabina", cost: 480 } } },
  compagno: { label: "La compagnia", opts: { nessuno: { label: "Il ronzio della linea", cost: 0 }, gatto: { label: "Un gatto sulle spine", cost: 200 }, felce: { label: "Una felce felice", cost: 120 }, pesce: { label: "Un pesce nella boccia", cost: 190 }, pappagallo: { label: "Un pappagallo che dice pronto", cost: 640 } } },
};
export const SET_KEYS = Object.keys(SETUP) as SetKey[];

// ------------------------------------------------------------------ la linea controllata
export const TAP_COOL = 1.6; // quanto si allontana chi ascolta, ogni ora
export const TAP_CAUGHT = 24;
export const TAP_HARD = 3; // telefonata tirata, ma finita bene

// ------------------------------------------------------------------ quello che vede chi gioca
export type Opt = { id: string; label: string; note: string | null; why: string | null };
export type Line = { who: "tu" | "loro" | "nota"; text: string; tone?: Quality };
export type SceneId = "casa" | "letto" | "ufficio" | "bancone" | "impianto" | "guida" | "corsia" | "bar" | "strada";
export type Mood = "sereno" | "curioso" | "teso" | "brusco";
export type CallView = {
  pid: string; name: string | null; trade: string; city: string; clock: string; hour: number; sky: string; face: Face; scene: SceneId; seed: number; mask: MaskId; aim: AimId;
  bel: number; /** il sospetto: un numero solo con la cuffia giusta */ sus: number | null; band: 0 | 1 | 2 | 3; mood: Mood; turn: number; turns: number; step: number; gate: number;
  beat: { kind: BeatKind | null; text: string; secs: number | null; left: number | null; exit: boolean; quiz: { topic: Topic; opts: { id: string; label: string; known: boolean }[] } | null; cut: How[] };
  lines: Line[]; hints: number; got: string[]; easy: boolean;
};
/** Quello che si sa di qualcuno prima di comporre il numero. */
export type NumRow = {
  id: string; name: string | null; handle: string | null; trade: string; city: string; clock: string; face: Face; trust: number; known: boolean; temper: string | null; state: "risponde" | "dorme" | "segreteria" | "muto" | "non si sa"; act: string | null;
  why: string | null; fam: number; mask: MaskId | null; burnt: boolean; hard: boolean; calls: number; facts: string[]; signs: string[];
};
export type RingView = { id: string; pid: string | null; from: string; trade: string; city: string; face: Face | null; text: string; opts: Opt[]; back: boolean };
export type JobRule = "pulito" | "voce" | "corta" | "quieta" | "maschera";
export type JobView = { id: string; client: { id: string; name: string; face: Face }; pid: string; who: { name: string; trade: string; city: string; face: Face }; aim: AimId; step: number; rule: JobRule | null; mask: MaskId | null; text: string; cr: number; done: boolean };
export type HardView = { pid: string; name: string; trade: string; city: string; face: Face; got: number; tried: boolean; until: number; cr: number; text: string };
export type CallRow = { at: number; pid: string; name: string; face: Face; city: string; mask: MaskId; aim: AimId; step: number; end: EndKind; secs: number; turns: number; sus: number; lines: Line[] };
export type EndKind = "pulito" | "brusco" | "smascherato" | "stanco" | "segreteria";
export type Book = {
  calls: number; secs: number; clean: number; caught: number; brusque: number; tired: number; machine: number; right: number; wrong: number; silent: number; best: number; steps: number; longest: number; streak: number; bestStreak: number; answered: number; jobs: number; hard: number; shifts: number; shiftBest: number; plugged: number; crossed: number;
  earned: number; spent: number; taps: number; sorry: number; byMask: Partial<Record<MaskId, [calls: number, caught: number]>>; byAim: Partial<Record<AimId, number>>; byTemper: Record<string, [calls: number, clean: number]>; byHour: number[]; cities: string[]; people: string[]; phrases: string[]; past: CallRow[]; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankBook = (): Book => ({
  calls: 0, secs: 0, clean: 0, caught: 0, brusque: 0, tired: 0, machine: 0, right: 0, wrong: 0, silent: 0, best: 0, steps: 0, longest: 0, streak: 0, bestStreak: 0, answered: 0, jobs: 0, hard: 0, shifts: 0, shiftBest: 0, plugged: 0, crossed: 0, earned: 0, spent: 0, taps: 0, sorry: 0,
  byMask: {}, byAim: {}, byTemper: {}, byHour: Array.from({ length: 24 }, () => 0), cities: [], people: [], phrases: [], past: [], log: [],
});
export type CallsView = {
  now: number; open: boolean; hour: number; sky: string; city: string; coins: number; coinsMax: number; easy: boolean; kit: Kit; setup: Record<SetKey, string>; owned: string[];
  masks: { id: MaskId; have: boolean; level: number; teacher: string | null; burnt: string[] }[]; call: CallView | null; tap: number; tapped: { until: number; text: string; opts: Opt[] } | null; hush: number;
  rings: RingView[]; jobs: JobView[]; hard: HardView | null; people: NumRow[]; shift: { spec: ShiftSpec; /** quello che dice ogni chiamata, in ordine */ lines: string[] } | null; shifts: number; shiftWhy: string | null; phrases: { id: string; text: string }[]; phraseMax: number; book: Book;
};
export type CallEnd = { kind: EndKind; row: CallRow; step: number; gains: string[]; phrase: string | null };
export type CallsReply = { says: string; gains: string[]; bad: boolean; view: CallsView; end?: CallEnd; shift?: ShiftResult };
/** Il polso per il deck: quante spie accese, e se c'è chi ascolta. */
export type CallsPulse = { rings: number; tapped: boolean; live: boolean } | null;
export const masteryOf = (n: number) => [2, 6, 14, 28, 50].filter((x) => n >= x).length;
export const SHIFTS = 2;

// ------------------------------------------------------------------ il turno alle spine
export type DeskId = "stazione" | "ospedale" | "giornale" | "biblioteca" | "teatro" | "porto" | "mercato" | "meteo" | "taxi" | "radio" | "idraulico" | "comune";
export const DESKS: Record<DeskId, { label: string; color: string }> = {
  stazione: { label: "Stazione", color: "#4ad8ff" }, ospedale: { label: "Ospedale", color: "#ff5a6a" }, giornale: { label: "Giornale", color: "#e0d0a8" }, biblioteca: { label: "Biblioteca", color: "#b08aff" },
  teatro: { label: "Teatro", color: "#ff5ac8" }, porto: { label: "Porto", color: "#4a8aff" }, mercato: { label: "Mercato", color: "#8ae06a" }, meteo: { label: "Meteo", color: "#a8c8e8" },
  taxi: { label: "Taxi", color: "#ffd23d" }, radio: { label: "Radio", color: "#ff8a4a" }, idraulico: { label: "Idraulico", color: "#4affc8" }, comune: { label: "Municipio", color: "#c0c8d8" },
};
export const DESK_IDS = Object.keys(DESKS) as DeskId[];
export const SLOTS = 6; // le spie sul quadro
export const DESK_LINES = 6; // quante frasi per ogni destinazione (server/calls-text.ts e client)
export type Ringing = { t: number; /** la spia che si accende */ slot: number; to: DeskId; line: number; /** quanto aspetta, in secondi */ wait: number; /** ha fretta: vale di più */ hot: boolean };
export type ShiftSpec = { seed: number; secs: number; calls: Ringing[] };
export type ShiftInput = [t: number, slot: number, to: DeskId][];
export type ShiftResult = { score: number; ok: number; wrong: number; lost: number; best: number; marks: (0 | 1 | 2)[] };
export const SHIFT_SECS = 60;
const seeded = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function shiftSpec(seed: number, cuffia = 0): ShiftSpec {
  const r = seeded(seed);
  const calls: Ringing[] = [];
  const busy = Array.from({ length: SLOTS }, () => 0);
  let last: DeskId | null = null;
  for (let t = 1.2; t < SHIFT_SECS - 7; ) {
    const free = busy.map((b, i) => [b, i] as const).filter(([b]) => b <= t).map(([, i]) => i);
    if (free.length) {
      const slot = free[Math.floor(r() * free.length)]!;
      const l = DESK_IDS.filter((d) => d !== last);
      const to: DeskId = l[Math.floor(r() * l.length)]!;
      const hot = r() < 0.18;
      const wait = Math.round(((hot ? 7 : 11) + cuffia * 0.8 + r() * 2) * 10) / 10;
      calls.push({ t: Math.round(t * 10) / 10, slot, to, line: Math.floor(r() * DESK_LINES), wait, hot });
      busy[slot] = t + wait + 0.6;
      last = to;
    }
    t += 4.2 - (t / SHIFT_SECS) * 1.5 + r() * 1.2; // più va avanti, più suona
  }
  return { seed, secs: SHIFT_SECS, calls };
}
/** La chiamata accesa su una spia in un certo momento, se non è già stata presa. */
export const litOf = (s: ShiftSpec, marks: readonly number[], t: number, slot: number) => s.calls.findIndex((c, i) => c.slot === slot && !marks[i] && t >= c.t && t <= c.t + c.wait);
export function judgeShift(s: ShiftSpec, input: ShiftInput): ShiftResult {
  const marks = s.calls.map(() => 0 as 0 | 1 | 2);
  let run = 0, best = 0, pts = 0, max = 0;
  for (const c of s.calls) max += c.hot ? 1.5 : 1;
  for (const [t, slot, to] of input) {
    const i = litOf(s, marks, t, slot);
    if (i < 0) continue;
    const c = s.calls[i]!;
    if (c.to === to) { marks[i] = 2; run += 1; best = Math.max(best, run); pts += (c.hot ? 1.5 : 1) * (1 - 0.3 * Math.max(0, (t - c.t) / c.wait - 0.35)); }
    else (marks[i] = 1), (run = 0), (pts -= 0.35);
  }
  const ok = marks.filter((m) => m === 2).length, wrong = marks.filter((m) => m === 1).length;
  return { score: Math.max(0, Math.min(100, Math.round((pts / max) * 100 + Math.min(5, best * 0.4)))), ok, wrong, lost: marks.length - ok - wrong, best, marks };
}
export const isShiftInput = (x: unknown): x is ShiftInput => Array.isArray(x) && x.length <= 80 && x.every((q, i) => Array.isArray(q) && q.length === 3 && typeof q[0] === "number" && Number.isFinite(q[0]) && q[0] >= 0 && q[0] <= SHIFT_SECS + 1 && (!i || q[0] >= (x[i - 1] as [number])[0]) && Number.isInteger(q[1]) && q[1] >= 0 && q[1] < SLOTS && typeof q[2] === "string" && Object.hasOwn(DESKS, q[2]));
/** Una mano che lavora alle spine: skill da 0 (lenta e distratta) a 1. */
export function shiftBot(s: ShiftSpec, skill = 1, seed = 1): ShiftInput {
  const r = seeded(seed * 131 + s.seed);
  let free = 0;
  const out: ShiftInput = [];
  for (const c of s.calls) {
    const t = Math.max(free, c.t) + 1.2 + (1 - skill) * 3.4 * r() + r() * 0.8;
    free = t + 0.3;
    if (t > SHIFT_SECS) break;
    out.push([t, c.slot, r() < 0.02 + (1 - skill) * 0.3 ? DESK_IDS[Math.floor(r() * DESK_IDS.length)]! : c.to]);
  }
  return out;
}
/** Quello che si dice alla fine di un turno. */
export const shiftWord = (n: number) => (n >= 92 ? "Neanche un filo fuori posto" : n >= 75 ? "Un turno coi fiocchi" : n >= 50 ? "La città ha parlato, più o meno con chi voleva" : n >= 25 ? "Mezza città ha parlato con l'altra mezza, a caso" : "Una serata di «ha sbagliato numero»");
