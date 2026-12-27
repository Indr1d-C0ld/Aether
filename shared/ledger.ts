// Il registro (0.54.0): le misure di quello che fai. Il server prende nota di ogni contatore, giorno per giorno e ora per ora, tiene le
// scatole nere delle connessioni e sa da dove vengono i crediti. Qui stanno le regole: che cosa si misura, gli strumenti da appendere,
// i primati, lo stile, le scommesse con sé stessi. Niente di inventato: se un numero c'è, è successo.
import type { AreaId } from "./today.ts";

// ------------------------------------------------------------------ le misure
/** somma: si accumula nel giorno. massimo: resta il valore più alto. ultimo: resta l'ultimo letto. */
export type Agg = "somma" | "massimo" | "ultimo";
export type Metric = { label: string; /** una riga: che cosa conta */ note: string; agg: Agg; unit: "" | "CR" | "min" | "%"; group: "gioco" | "rete" | "conti" | "fuori"; /** contatori che la alimentano */ keys?: string[] };
const M = (label: string, note: string, group: Metric["group"], keys: string | null, agg: Agg = "somma", unit: Metric["unit"] = ""): Metric => ({ label, note, group, agg, unit, ...(keys ? { keys: keys.split(" ") } : {}) });
export const METRICS = {
  punti: M("Attività", "Tutto quello che fai, pesato: una consegna vale più di una chiacchiera", "gioco", null),
  minuti: M("Minuti in linea", "Il tempo passato qui dentro", "gioco", null, "somma", "min"),
  xp: M("Esperienza", "XP guadagnati", "gioco", null),
  fama: M("Fama", "Quanto si parla di te, a fine giornata", "gioco", null, "ultimo"),
  traguardi: M("Traguardi", "Figurine nuove", "gioco", null),
  ops: M("Connessioni", "Volte che hai aperto una linea", "rete", null),
  pulite: M("Uscite senza nome", "Operazioni che nessuno ti attribuisce", "rete", "ghost"),
  tracciato: M("Volte tracciato", "Quando il monitor arriva in fondo", "rete", "traced"),
  rimbalzi: M("Rimbalzi", "Relay attraversati", "rete", "hops"),
  nodi: M("Nodi nuovi da admin", "Sistemi aperti per la prima volta", "rete", "nodes"),
  file: M("File copiati", "Quello che ti porti via", "rete", "t:copy"),
  contratti: M("Contratti consegnati", "Lavori finiti e pagati", "rete", "a:deliver"),
  calore: M("Calore massimo", "Il punto più caldo della giornata", "rete", null, "massimo"),
  entrate: M("Entrate", "Crediti arrivati, da qualunque parte", "conti", null, "somma", "CR"),
  uscite: M("Spese", "Crediti andati, per qualunque motivo", "conti", null, "somma", "CR"),
  saldo: M("Saldo", "Quanto c'è in conto a fine giornata", "conti", null, "ultimo", "CR"),
  gente: M("Persone conosciute", "Facce nuove", "fuori", "cr:met"),
  viaggi: M("Viaggi", "Treni, navi, aerei e strade col furgone", "fuori", "tr:trip fu:road"),
  sedi: M("Sedi visitate", "Entrando dalla porta, o quasi", "fuori", "st:run"),
  foto: M("Fotografie", "Scatti fatti", "fuori", "ph:shot"),
  banco: M("Riparazioni", "Cose che hanno ricominciato a funzionare", "fuori", "bn:done"),
  casi: M("Casi chiusi", "Con un nome in fondo", "fuori", "ag:solve"),
  chiamate: M("Telefonate", "Fatte dal centralino", "fuori", "ce:call"),
  udienze: M("Udienze", "Processi arrivati alla fine", "fuori", "tb:trial"),
  nomi: M("Uscite con un altro nome", "Quando a uscire non eri tu", "fuori", "id:out"),
} satisfies Record<string, Metric>;
export type MetricId = keyof typeof METRICS;
export const METRIC_IDS = Object.keys(METRICS) as MetricId[];
export const metricOf = (id: MetricId): Metric => METRICS[id];
export const GROUPS: Record<Metric["group"], string> = { gioco: "Il gioco", rete: "In rete", conti: "I conti", fuori: "Fuori di casa" };
export type Day = Partial<Record<MetricId, number>>;

// ------------------------------------------------------------------ da dove vengono i crediti
/** Le voci del conto: le attività, più quello che succede da solo. */
export type FlowId = AreaId | "attesa" | "multe" | "premi";
export const FLOW_EXTRA: Record<"attesa" | "multe" | "premi", { label: string; color: string }> = {
  attesa: { label: "Arrivati e partiti da soli", color: "#9aa8c8" },
  premi: { label: "Premi della giornata", color: "#ffe08a" },
  multe: { label: "Multe della Guardia", color: "#ff5a6a" },
};

// ------------------------------------------------------------------ gli strumenti
export type GaugeId = "ago" | "nixie" | "nastro" | "scopio" | "palette" | "termometro" | "colonna" | "segmenti" | "tamburo" | "radar" | "lampadine" | "clessidra" | "contagiri" | "pianeti";
export type Gauge = { label: string; note: string; cost: number; /** legge un numero, o la forma degli ultimi giorni */ reads: "numero" | "giorni" | "stile" };
export const GAUGES: Record<GaugeId, Gauge> = {
  ago: { label: "Indicatore ad ago", note: "trema un po', come tutti", cost: 0, reads: "numero" },
  lampadine: { label: "Quadro a lampadine", note: "quattordici giorni, quattordici lampadine", cost: 0, reads: "giorni" },
  segmenti: { label: "Display a segmenti", note: "viene da una bilancia da banco", cost: 0, reads: "numero" },
  termometro: { label: "Termometro", note: "sale anche se non hai la febbre", cost: 120, reads: "numero" },
  contagiri: { label: "Contatore a rulli", note: "l'ultima cifra non sta mai ferma", cost: 160, reads: "numero" },
  colonna: { label: "Colonna di luci", note: "smontata da un impianto stereo", cost: 180, reads: "numero" },
  nastro: { label: "Registratore a nastro", note: "disegna due settimane con un pennino", cost: 260, reads: "giorni" },
  palette: { label: "Tabellone a palette", note: "arriva da una stazione, e si sente", cost: 320, reads: "numero" },
  tamburo: { label: "Barografo a tamburo", note: "gira piano, scrive viola", cost: 340, reads: "giorni" },
  clessidra: { label: "Clessidra elettrica", note: "la sabbia va al contrario", cost: 380, reads: "numero" },
  scopio: { label: "Oscilloscopio", note: "verde come una volta", cost: 460, reads: "giorni" },
  nixie: { label: "Valvole a cifre", note: "ogni numero è un filo acceso", cost: 520, reads: "numero" },
  radar: { label: "Schermo radar", note: "disegna che cosa ti piace fare", cost: 640, reads: "stile" },
  pianeti: { label: "Planetario da scrivania", note: "sette giorni che girano intorno a oggi", cost: 780, reads: "giorni" },
};
export const GAUGE_IDS = Object.keys(GAUGES) as GaugeId[];
export type FinishId = "nero" | "ottone" | "crema" | "verde" | "rosso" | "noce" | "blu" | "acciaio";
export const FINISHES: Record<FinishId, { label: string; color: string }> = {
  nero: { label: "bachelite nera", color: "#2c2c3a" }, ottone: { label: "ottone", color: "#c09040" }, crema: { label: "smalto crema", color: "#dccfa8" }, verde: { label: "verde ospedale", color: "#5a8a72" },
  rosso: { label: "rosso allarme", color: "#b83a3a" }, noce: { label: "legno di noce", color: "#7a4a2c" }, blu: { label: "blu cobalto", color: "#3a5aa8" }, acciaio: { label: "acciaio spazzolato", color: "#9aa4b4" },
};
export const FINISH_IDS = Object.keys(FINISHES) as FinishId[];
/** Su quanto tempo guarda uno strumento. */
export type SpanId = "oggi" | "settimana" | "mese" | "sempre";
export const SPANS: Record<SpanId, { label: string; days: number }> = { oggi: { label: "oggi", days: 1 }, settimana: { label: "sette giorni", days: 7 }, mese: { label: "trenta giorni", days: 30 }, sempre: { label: "da sempre", days: 0 } };
export const SPAN_IDS = Object.keys(SPANS) as SpanId[];
/** Le letture dal vivo: non hanno un giorno, hanno un adesso. */
export type LiveId = "ora:calore" | "ora:saldo" | "ora:fama" | "ora:fiducia" | "ora:rossi" | "ora:borsa" | "ora:gente";
export const LIVES: Record<LiveId, { label: string; note: string }> = {
  "ora:calore": { label: "Calore, adesso", note: "quanto ti stanno cercando" },
  "ora:saldo": { label: "Conto, adesso", note: "crediti disponibili" },
  "ora:fama": { label: "Fama, adesso", note: "sbiadisce, se non la alimenti" },
  "ora:fiducia": { label: "Fiducia nella Guardia", note: "quella della gente, non la tua" },
  "ora:rossi": { label: "Guerra: quota dei rossi", note: "su cento punti, quanti sono loro" },
  "ora:borsa": { label: "Indice della Borsa", note: "la media dei titoli quotati" },
  "ora:gente": { label: "Abitanti svegli", note: "su trecentosessantacinque" },
};
export const LIVE_IDS = Object.keys(LIVES) as LiveId[];
export type SourceId = MetricId | LiveId;
export const SLOTS_WALL = 10;
export const PIECES_MAX = 30;
/** Dopo quanti giorni uno strumento comincia a sbagliare, e quanto dura una taratura fatta bene. */
export const DRIFT_DAYS = 6;
export const TUNE_TRIES = 6;
/** I battimenti fra il suono di prova e il diapason: più sono fitti, più sei lontano. Non dicono da che parte. */
export const beatsFor = (gap: number) => (gap <= 1 ? 0 : Math.min(12, Math.ceil(gap / 6)));
export type Piece = { id: string; kind: GaugeId; src: SourceId; span: SpanId; finish: FinishId; /** posto sulla parete, o null se è nel cassetto */ slot: number | null; tunedAt: number };
export type PieceView = Piece & { value: number; /** fondo scala */ max: number; days: number[]; /** quanto sbaglia, in centesimi: 0 se è tarato */ drift: number; unit: Metric["unit"]; label: string };

// ------------------------------------------------------------------ le scatole nere
/** [secondi dall'inizio, che cosa]. */
export type OpStep = [number, string];
export type Hop = { x: number; y: number; name: string };
export type OpBrief = { id: string; at: number; secs: number; name: string; kind: string; hops: number; how: "clean" | "caught" | "burned"; access: string; peak: number; credits: number; star: boolean; steps: number };
export type OpFull = OpBrief & { route: Hop[]; trail: [number, number][]; log: OpStep[]; night: boolean; pushed: boolean };
export const OPS_KEEP = 90;
export const STARS_MAX = 25;
export const HOW: Record<OpBrief["how"], { label: string; tone: "green" | "red" | "amber" }> = { clean: { label: "fuori", tone: "green" }, caught: { label: "tracciato", tone: "red" }, burned: { label: "linea caduta", tone: "amber" } };
/** Che cosa vale la pena scrivere sulla scatola nera: il resto è rumore. */
export const STEP_LABEL: Record<string, string> = {
  "t:proxy": "Proxy aggirato", "t:firewall": "Firewall aperto", "t:monbypass": "Monitor confuso", "t:breaker": "Password forzata", "t:dict": "Password dal dizionario", "t:decrypt": "File decifrato", "t:copy": "File copiato", "t:delete": "File cancellato", "t:upload": "File caricato", "t:logdel": "Log ripulito", "t:forensics": "Log ricostruito", "t:patch": "Sistema rinforzato", "t:honey": "Trappola posata", "t:bdkit": "Porta sul retro", "t:worm": "Worm lasciato lì",
  "a:login": "Accesso", "a:alter": "Dato cambiato", "a:transfer": "Denaro spostato", "a:searchRecords": "Archivio consultato", "a:siphon": "Conti alleggeriti", "a:sys": "Comando di sistema", "mg:gridlost": "Griglia persa", "mg:rotorlost": "Chiave ruotata", "sur:seen": "Imprevisto", logs: "Riga di log tolta", forged: "Riga di log falsificata", loot: "Bottino trovato", nodes: "Da admin, per la prima volta",
};

// ------------------------------------------------------------------ i primati
export type RecordId = "veloce" | "lunga" | "rotta" | "brivido" | "attrezzi" | "colpo" | "saldo" | "giorno" | "incasso" | "consegne" | "connessioni" | "seduta" | "varia" | "striscia" | "pulita" | "settimana";
export type RecordDef = { label: string; note: string; fmt: "secondi" | "numero" | "crediti" | "percento" | "minuti" | "giorni"; low?: boolean };
export const RECORDS: Record<RecordId, RecordDef> = {
  veloce: { label: "La più svelta", note: "dentro da admin e fuori, senza farsi prendere", fmt: "secondi", low: true },
  lunga: { label: "La più lunga", note: "una connessione tenuta aperta", fmt: "secondi" },
  rotta: { label: "Il giro più largo", note: "relay in una sola rotta", fmt: "numero" },
  brivido: { label: "Per un soffio", note: "quanto era vicino il monitor quando hai staccato", fmt: "percento" },
  attrezzi: { label: "La più laboriosa", note: "cose fatte in una sola connessione", fmt: "numero" },
  colpo: { label: "Il colpo migliore", note: "crediti arrivati tutti insieme", fmt: "crediti" },
  saldo: { label: "Mai così ricchi", note: "il saldo più alto", fmt: "crediti" },
  giorno: { label: "La giornata più piena", note: "attività in un giorno", fmt: "numero" },
  incasso: { label: "L'incasso migliore", note: "entrate in un giorno", fmt: "crediti" },
  consegne: { label: "Puntualità", note: "contratti consegnati in un giorno", fmt: "numero" },
  connessioni: { label: "Sempre in linea", note: "connessioni in un giorno", fmt: "numero" },
  seduta: { label: "La seduta più lunga", note: "senza alzarsi", fmt: "minuti" },
  varia: { label: "Un po' di tutto", note: "attività diverse in un giorno", fmt: "numero" },
  striscia: { label: "Presenza", note: "giorni di fila qui dentro", fmt: "giorni" },
  pulita: { label: "Mani pulite", note: "connessioni di fila senza farsi prendere", fmt: "numero" },
  settimana: { label: "La settimana più piena", note: "attività in sette giorni", fmt: "numero" },
};
export const RECORD_IDS = Object.keys(RECORDS) as RecordId[];
export type Best = { v: number; at: number; /** quello di prima */ was: number | null; n: number };
export const beats = (id: RecordId, v: number, old: number | undefined) => v > 0 && (old === undefined || (RECORDS[id].low ? v < old : v > old));

// ------------------------------------------------------------------ lo stile
export type AxisId = "ombra" | "scudo" | "voce" | "strada" | "mani" | "occhio" | "etere" | "carte";
export const AXES: Record<AxisId, { label: string; areas: AreaId[]; /** il nome di chi fa soprattutto questo */ noun: string; /** come lo fa chi fa anche questo */ tail: string }> = {
  ombra: { label: "Ombra", areas: ["rete"], noun: "Ombra", tail: "che non lascia log" },
  scudo: { label: "Scudo", areas: ["caccia"], noun: "Sentinella", tail: "con la porta sbarrata" },
  voce: { label: "Voce", areas: ["gente", "filo", "linea", "amici", "nomi"], noun: "Voce", tail: "di molte parole" },
  strada: { label: "Strada", areas: ["viaggi", "ruote", "sedi"], noun: "Bussola", tail: "con la valigia pronta" },
  mani: { label: "Mani", areas: ["banco", "stanze", "virus", "latta"], noun: "Chiave inglese", tail: "dal cacciavite facile" },
  occhio: { label: "Occhio", areas: ["foto", "agenzia", "cielo"], noun: "Lente", tail: "che guarda due volte" },
  etere: { label: "Etere", areas: ["etere", "onda", "orbite", "numeri", "righe", "rotte", "sala"], noun: "Antenna", tail: "in ascolto" },
  carte: { label: "Carte", areas: ["affari", "toga", "casa", "botteghe"], noun: "Penna", tail: "con le ricevute in ordine" },
};
export const AXIS_IDS = Object.keys(AXES) as AxisId[];
export type Style = { axes: Record<AxisId, number>; /** quota del totale, 0-100 */ first: AxisId | null; second: AxisId | null; title: string };
/** Da quanto hai fatto in ogni attività, che tipo di giocatore sei. */
export function styleOf(a: Partial<Record<AreaId, number>>): Style {
  const raw = Object.fromEntries(AXIS_IDS.map((k) => [k, AXES[k].areas.reduce((n, x) => n + (a[x] ?? 0), 0)])) as Record<AxisId, number>;
  const sum = AXIS_IDS.reduce((n, k) => n + raw[k], 0);
  const axes = Object.fromEntries(AXIS_IDS.map((k) => [k, sum ? Math.round((100 * raw[k]) / sum) : 0])) as Record<AxisId, number>;
  const l = AXIS_IDS.filter((k) => raw[k] > 0).sort((x, y) => raw[y] - raw[x]);
  const first = l[0] ?? null, second = l[1] ?? null;
  const even = l.length >= 6 && axes[first!] < 28;
  return { axes, first, second, title: !first ? "Foglio bianco" : even ? "Coltellino svizzero" : !second || axes[second] < 6 ? `${AXES[first].noun}, e basta` : `${AXES[first].noun} ${AXES[second].tail}` };
}

// ------------------------------------------------------------------ contro di me
export const DUEL_DAYS = 7;
export const DUELS_MAX = 3;
export type DuelLevel = 0 | 1 | 2;
export const DUEL_LEVELS: { label: string; mul: number; pay: number; fame: number }[] = [{ label: "un passo avanti", mul: 1.1, pay: 60, fame: 1 }, { label: "con la rincorsa", mul: 1.5, pay: 180, fame: 2 }, { label: "contro ogni buon senso", mul: 2.2, pay: 420, fame: 5 }];
/** Su che cosa si può scommettere, e il minimo per chi parte da zero. */
export const DUEL_ON: Partial<Record<MetricId, number>> = { punti: 60, ops: 8, pulite: 4, rimbalzi: 25, file: 8, contratti: 3, entrate: 900, gente: 4, viaggi: 2, sedi: 2, foto: 5, banco: 2, chiamate: 4, casi: 1, nomi: 3 };
export const DUEL_IDS = Object.keys(DUEL_ON) as MetricId[];
/** L'obiettivo: la tua settimana media, spinta un po' più in là. */
export const duelGoal = (id: MetricId, average: number, level: DuelLevel) => { const n = Math.max(DUEL_ON[id] ?? 1, average) * DUEL_LEVELS[level]!.mul; return n >= 200 ? Math.ceil(n / 10) * 10 : Math.ceil(n); };
export type DuelView = { id: string; m: MetricId; level: DuelLevel; goal: number; have: number; until: number; pay: number; done: "vinta" | "persa" | null };

// ------------------------------------------------------------------ a occhio
export const GUESSES = 3;
export type GuessView = { q: string; unit: Metric["unit"]; /** fondo della scala */ max: number; done: { said: number; was: number; mark: GuessMark; pay: number } | null };
export type GuessMark = "spaccato" | "vicino" | "insomma" | "lontano";
export const MARKS: Record<GuessMark, { label: string; pay: number; tone: "green" | "cyan" | "amber" | "red" }> = { spaccato: { label: "Spaccato", pay: 60, tone: "green" }, vicino: { label: "Quasi", pay: 25, tone: "cyan" }, insomma: { label: "Insomma", pay: 8, tone: "amber" }, lontano: { label: "Un'altra partita", pay: 0, tone: "red" } };
export function markOf(said: number, was: number, max: number): GuessMark {
  const d = Math.abs(said - was), rel = d / Math.max(1, was), scale = d / Math.max(1, max);
  return rel <= 0.05 || scale <= 0.01 ? "spaccato" : rel <= 0.18 || scale <= 0.04 ? "vicino" : rel <= 0.45 || scale <= 0.12 ? "insomma" : "lontano";
}

// ------------------------------------------------------------------ il bollettino della settimana
export type Bulletin = { w: number; from: number; m: Day; p: Day | null; title: string; days: number[]; lines: string[]; read: boolean };
export const weekOf = (d: number) => Math.floor((d + 3) / 7); // le settimane cominciano di lunedì
export const weekStart = (w: number) => w * 7 - 3;

// ------------------------------------------------------------------ gli intervalli dei grafici
export const RANGES = { g7: { label: "7 giorni", days: 7 }, g30: { label: "30 giorni", days: 30 }, g90: { label: "3 mesi", days: 90 }, g365: { label: "Un anno", days: 365 } } as const;
export type RangeId = keyof typeof RANGES;

// ------------------------------------------------------------------ quello che vede il client
export type WorldDay = { d: number; red: number; blue: number; trust: number; index: number; ops: number; jail: number };
export type LedgerView = {
  now: number; day: number; since: number; hour: number; sky: string; city: string; credits: number; heat: number;
  today: Day; todayAreas: Partial<Record<AreaId, number>>; week: Day; before: Day;
  pieces: PieceView[]; best: Partial<Record<RecordId, Best>>; bestLog: { id: RecordId; v: number; was: number | null; at: number }[];
  style: Style; styleNow: Style; streak: number; duels: DuelView[]; averages: Partial<Record<MetricId, number>>; paused: MetricId[]; guesses: GuessView[]; guessRun: { sum: number; n: number; perfect: number };
  bulletins: Bulletin[]; ops: OpBrief[]; opsTotal: number; tuned: number; tuning: { id: string; tries: { at: number; beats: number }[] } | null;
  duelsWon: number; duelsLost: number;
};
export type LedgerPulse = { news: boolean; won: number; drift: number } | null;
export type LedgerReply = { says: string; gains: string[]; bad?: boolean; view: LedgerView };
/** Le righe di un grafico: dal giorno `from`, una per giorno; null dove il registro non c'era ancora. */
export type Series = { from: number; days: number; rows: Partial<Record<MetricId, (number | null)[]>>; hours: number[][]; areas: Partial<Record<AreaId, number>>[] };
export type Flows = { from: number; days: number; rows: { d: number; in: number; out: number }[]; by: { id: FlowId; in: number; out: number }[]; saldo: (number | null)[] };
export type Rival = { id: string; handle: string; faction: "red" | "blue"; npc: boolean };
export type Versus = { rivals: Rival[]; places: { id: "xp" | "crediti" | "fama" | "ombra"; mine: number; pos: number; of: number; median: number; top: number }[]; race: { id: string | null; from: number; me: (number | null)[]; them: (number | null)[]; mid: (number | null)[] } | null };
export type WorldView = { days: WorldDay[]; hours: { h: number; red: number; blue: number; trust: number; index: number }[]; now: WorldDay };
