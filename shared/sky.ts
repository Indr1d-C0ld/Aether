// Il tempo che fa: la stazione sul tetto, le nuvole da riconoscere, le previsioni su commissione, la caccia ai temporali, le allerte.
// L'atmosfera sta in shared/air.ts, il gioco in server/sky.ts, le parole in server/sky-text.ts.
import type { Air, Cell, HazardId, Risk } from "./air.ts";
import type { Weather } from "./crowd.ts";

// ------------------------------------------------------------------ la stazione
export type ToolId = "barometro" | "termometro" | "igrometro" | "banderuola" | "anemometro" | "pluviometro" | "eliografo" | "fulmini" | "occhio" | "satellite" | "magnete" | "sismo";
/** q: quanto aggiunge alla bravura di chi prevede, su 100. */
export type Tool = { label: string; note: string; cost: number; q: number };
export const TOOLS: Record<ToolId, Tool> = {
  barometro: { label: "Barometro", note: "Quanto pesa l'aria. Se scende in fretta, arriva qualcosa.", cost: 0, q: 12 },
  termometro: { label: "Capannina col termometro", note: "All'ombra, a due metri, con le persiane bianche: se no mente.", cost: 0, q: 8 },
  igrometro: { label: "Igrometro a capello", note: "Un capello si allunga quando l'aria è umida. Non è tuo.", cost: 90, q: 7 },
  banderuola: { label: "Banderuola", note: "Un gallo di latta che sa da dove soffia prima di te.", cost: 130, q: 8 },
  anemometro: { label: "Anemometro a coppe", note: "Quattro coppe che girano. Quando fischiano, scendi dal tetto.", cost: 190, q: 9 },
  pluviometro: { label: "Pluviometro", note: "Un imbuto e una bilancina che ribalta: ogni scatto, due decimi.", cost: 120, q: 7 },
  eliografo: { label: "Eliofanografo", note: "Una sfera di vetro che brucia una striscia di carta quando c'è il sole.", cost: 260, q: 6 },
  fulmini: { label: "Rivelatore di fulmini", note: "Una spira e un campanello: conta i lampi prima che tu li veda.", cost: 420, q: 10 },
  occhio: { label: "Occhio di pesce", note: "Una telecamera che guarda solo in su, tutta la notte.", cost: 380, q: 9 },
  satellite: { label: "Ricevitore dei satelliti", note: "Due bracci a croce: ogni passaggio, una fotografia delle nuvole viste da sopra.", cost: 760, q: 14 },
  magnete: { label: "Magnetometro", note: "Un ago appeso a un filo. Trema quando il sole ha tossito.", cost: 520, q: 4 },
  sismo: { label: "Microbarografo", note: "Sente i tuoni che nessun orecchio sente.", cost: 640, q: 6 },
};
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];
export type RemedyId = "tiepida" | "pennello" | "cacciavite" | "fusibile" | "pazienza";
export const REMEDIES: Record<RemedyId, string> = { tiepida: "Acqua tiepida", pennello: "Pennello morbido", cacciavite: "Cacciavite", fusibile: "Fusibile nuovo", pazienza: "Lasciare in pace" };
export const REMEDY_IDS = Object.keys(REMEDIES) as RemedyId[];
/** I guai li porta il tempo che ha fatto davvero. */
export type TroubleId = "ghiaccio" | "foglie" | "nido" | "ragnatela" | "polvere" | "storto" | "bruciato" | "sale";
export const TROUBLES: Record<TroubleId, { label: string; says: string; fix: RemedyId; cost: number }> = {
  ghiaccio: { label: "Bloccato dal ghiaccio", says: "Una crosta trasparente tiene fermo tutto.", fix: "tiepida", cost: 0 },
  foglie: { label: "Pieno di foglie", says: "Dentro c'è mezzo platano, e una lumaca offesa.", fix: "pennello", cost: 0 },
  nido: { label: "C'è un nido", says: "Quattro uova azzurre, e qualcuno che ti guarda male dal comignolo.", fix: "pazienza", cost: 0 },
  ragnatela: { label: "Una ragnatela", says: "Un ragno ha deciso che questo era il punto migliore del quartiere.", fix: "pennello", cost: 0 },
  polvere: { label: "Coperto di polvere", says: "Il vento ha portato un velo rossiccio da molto lontano.", fix: "pennello", cost: 0 },
  storto: { label: "Storto", says: "Una raffica l'ha girato: adesso misura il tempo del vicino.", fix: "cacciavite", cost: 0 },
  bruciato: { label: "Fulminato", says: "Un puntino nero e odore di stufa. Il lampo ha fatto le presentazioni.", fix: "fusibile", cost: 35 },
  sale: { label: "Incrostato", says: "Gocce asciugate una sull'altra: i contatti sono bianchi.", fix: "tiepida", cost: 0 },
};
/** Una sonda col pallone: quanto gas mettere. */
export const GAS = [{ label: "Poco gas", note: "sale piano e va lontano", km: [12, 19], far: 1 }, { label: "Gas giusto", note: "una via di mezzo", km: [17, 27], far: 0.65 }, { label: "Tanto gas", note: "sale dritta, e scoppia prima", km: [22, 34], far: 0.35 }] as const;
export const PROBE_COST = 90;
export const PROBE_H = 18;

// ------------------------------------------------------------------ le nuvole e quello che capita in cielo
export type CloudId = "limpido" | "cirri" | "pecorelle" | "velo" | "altocumuli" | "altostrati" | "nembostrati" | "stratocumuli" | "strati" | "cumuli" | "torri" | "incudine" | "lenticolari" | "mammelle" | "scie" | "rotore";
export const CLOUDS: Record<CloudId, { label: string; note: string; h: "alta" | "media" | "bassa" | "tutta" }> = {
  limpido: { label: "Niente nuvole", note: "Si chiama sereno. Capita.", h: "tutta" },
  cirri: { label: "Cirri", note: "Ghiaccio pettinato dal vento, a dieci chilometri.", h: "alta" },
  pecorelle: { label: "Cirrocumuli", note: "Le pecorelle. Il proverbio dice catinelle, ma esagera.", h: "alta" },
  velo: { label: "Cirrostrati", note: "Un velo sottile: il sole ci mette intorno un anello.", h: "alta" },
  altocumuli: { label: "Altocumuli", note: "Batuffoli in fila, grandi come un pollice a braccio teso.", h: "media" },
  altostrati: { label: "Altostrati", note: "Il sole come dietro a un vetro smerigliato.", h: "media" },
  nembostrati: { label: "Nembostrati", note: "Grigio senza forma: piove piano, e a lungo.", h: "media" },
  stratocumuli: { label: "Stratocumuli", note: "Rotoli grigi con le crepe di luce.", h: "bassa" },
  strati: { label: "Strati", note: "Nebbia che non ha trovato il pavimento.", h: "bassa" },
  cumuli: { label: "Cumuli", note: "Cavolfiori col fondo piatto: il cielo dei disegni.", h: "bassa" },
  torri: { label: "Cumuli congesti", note: "Crescono in altezza: fra un'ora se ne riparla.", h: "bassa" },
  incudine: { label: "Cumulonembi", note: "Una torre con la testa piatta. Rientra.", h: "tutta" },
  lenticolari: { label: "Lenticolari", note: "Piatti volanti fermi nel vento. Li segnalano come tali.", h: "media" },
  mammelle: { label: "Mammatus", note: "Sacche che pendono sotto l'incudine: il temporale se ne va.", h: "media" },
  scie: { label: "Scie di condensazione", note: "Vapore dietro agli aerei. Solo vapore, dice la torre.", h: "alta" },
  rotore: { label: "Nube a mensola", note: "Un rullo scuro davanti alla pioggia: si sente già il fresco.", h: "bassa" },
};
export const CLOUD_IDS = Object.keys(CLOUDS) as CloudId[];
/** Quello che serve per sapere che cosa può capitare in cielo. */
export type SkyCtx = { a: Air; past: Air; next: Air; h: number; lat: number; sun: number; moon: number; kp: number; sea: number; summer: number };
type SightDef = { label: string; note: string; /** 1 capita, 4 si racconta ai nipoti */ rare: 1 | 2 | 3 | 4; p: number; /** occupa tutto il cielo: non c'è da cercarlo */ wide?: boolean; /** sta solo nei riquadri bassi */ low?: boolean; ok: (c: SkyCtx) => boolean };
const wet = (a: Air) => a.w === "pioggia" || a.w === "temporale";
const night = (c: SkyCtx) => c.sun < -8;
const clear = (a: Air) => a.w === "sereno" || (a.w === "vento" && a.cloud < 0.35) || (a.w === "afa" && a.cloud < 0.4);
export const SIGHTS = {
  arcobaleno: { label: "Arcobaleno", note: "Sole alle spalle, pioggia davanti.", rare: 1, p: 0.5, wide: true, ok: (c) => (wet(c.a) || wet(c.past)) && c.sun > 2 && c.sun < 42 && c.a.cloud < 0.95 },
  doppio: { label: "Arcobaleno doppio", note: "Il secondo ha i colori al contrario.", rare: 3, p: 0.16, wide: true, ok: (c) => (wet(c.a) || wet(c.past)) && c.sun > 2 && c.sun < 34 },
  lunare: { label: "Arcobaleno di luna", note: "Bianco, perché di notte gli occhi non bastano.", rare: 4, p: 0.4, wide: true, ok: (c) => night(c) && wet(c.a) && Math.abs(c.moon - 0.5) < 0.12 },
  alone: { label: "Alone di ventidue gradi", note: "Cristalli di ghiaccio a sei lati, tutti d'accordo.", rare: 1, p: 0.4, ok: (c) => c.sun > 12 && c.a.cloud > 0.25 && c.a.cloud < 0.62 && !c.a.rain },
  pareli: { label: "Pareli", note: "Tre soli in fila. Quello vero è in mezzo.", rare: 2, p: 0.3, ok: (c) => c.sun > 3 && c.sun < 28 && c.a.t < 9 && c.a.cloud < 0.62 && !c.a.rain },
  colonna: { label: "Colonna di luce", note: "Il sole appena tramontato si è dimenticato una riga.", rare: 2, p: 0.35, low: true, ok: (c) => c.sun > -4 && c.sun < 3 && c.a.t < 4 && !c.a.rain },
  raggioverde: { label: "Raggio verde", note: "Un secondo, sull'ultimo filo di sole.", rare: 4, p: 0.16, low: true, ok: (c) => c.sun > -1.5 && c.sun < 2.5 && clear(c.a) && c.a.hum < 0.6 },
  crepuscolari: { label: "Raggi crepuscolari", note: "Il sole passa fra le crepe come un riflettore.", rare: 1, p: 0.45, wide: true, ok: (c) => c.sun > 4 && c.sun < 32 && c.a.cloud > 0.38 && c.a.cloud < 0.8 },
  tramonto: { label: "Tramonto di fuoco", note: "Le nuvole alte prendono la luce da sotto.", rare: 1, p: 0.5, wide: true, ok: (c) => c.sun > -5 && c.sun < 3 && c.h > 12 && c.a.cloud > 0.15 && c.a.cloud < 0.6 },
  albarosa: { label: "Cintura di Venere", note: "Una fascia rosa sopra l'ombra della Terra.", rare: 2, p: 0.45, wide: true, ok: (c) => c.sun > -6 && c.sun < 0 && clear(c.a) },
  aurora: { label: "Aurora", note: "Il sole ha tossito due giorni fa, e il cielo se n'è accorto.", rare: 3, p: 0.9, wide: true, ok: (c) => night(c) && c.a.cloud < 0.6 && Math.abs(c.lat) > 66 - c.kp * 3.6 },
  nottilucenti: { label: "Nubi nottilucenti", note: "A ottanta chilometri è ancora giorno.", rare: 3, p: 0.4, wide: true, ok: (c) => c.sun < -5 && c.sun > -17 && Math.abs(c.lat) > 47 && c.summer * c.sea > 0.6 && c.a.cloud < 0.5 },
  stellecadenti: { label: "Stella cadente", note: "Un granello di sabbia con una fretta terribile.", rare: 1, p: 0.3, ok: (c) => night(c) && clear(c.a) },
  bolide: { label: "Bolide", note: "Ha illuminato la strada. Il cane del terzo piano non si è più ripreso.", rare: 4, p: 0.03, ok: (c) => night(c) && c.a.cloud < 0.6 },
  zodiacale: { label: "Luce zodiacale", note: "Polvere fra i pianeti, prima dell'alba.", rare: 3, p: 0.22, low: true, ok: (c) => c.sun < -14 && c.sun > -24 && clear(c.a) && (c.moon < 0.1 || c.moon > 0.9) },
  cenerina: { label: "Luce cinerea", note: "La parte buia della luna, accesa dalla Terra.", rare: 2, p: 0.4, ok: (c) => c.sun < -4 && c.a.cloud < 0.4 && ((c.moon > 0.05 && c.moon < 0.17 && c.h > 15) || (c.moon > 0.83 && c.moon < 0.95 && c.h < 9)) },
  corona: { label: "Corona lunare", note: "Anelli stretti e colorati intorno alla luna.", rare: 2, p: 0.35, ok: (c) => night(c) && c.moon > 0.3 && c.moon < 0.7 && c.a.cloud > 0.2 && c.a.cloud < 0.6 },
  fulmine: { label: "Fulmine ramificato", note: "Fotografato con gli occhi: resta lì un minuto.", rare: 1, p: 0.65, ok: (c) => c.a.w === "temporale" },
  globulare: { label: "Fulmine globulare", note: "Una palla di luce che passa senza chiedere permesso. Nessuno ti crederà.", rare: 4, p: 0.05, low: true, ok: (c) => c.a.w === "temporale" && c.a.charge > 0.8 },
  santelmo: { label: "Fuoco di Sant'Elmo", note: "Una fiammella viola sulla punta dell'antenna. Scendi dal tetto.", rare: 3, p: 0.2, low: true, ok: (c) => c.a.charge > 0.7 },
  spettri: { label: "Spettri rossi", note: "Lampi al contrario, sopra il temporale degli altri.", rare: 4, p: 0.14, ok: (c) => night(c) && !c.a.rain && (c.next.w === "temporale" || c.past.w === "temporale") },
  tromba: { label: "Tuba", note: "Un dito di nuvola che ci ha pensato, e poi no.", rare: 3, p: 0.14, ok: (c) => c.a.charge > 0.66 && c.a.wind > 28 },
  virga: { label: "Virga", note: "Pioggia che evapora prima di arrivare. Ha cambiato idea.", rare: 2, p: 0.3, ok: (c) => !c.a.rain && c.a.cloud > 0.45 && c.a.hum < 0.62 && c.a.t > 6 },
  iride: { label: "Nuvola iridescente", note: "Madreperla, e solo per chi guarda vicino al sole.", rare: 2, p: 0.2, ok: (c) => c.sun > 10 && c.a.cloud > 0.2 && c.a.cloud < 0.55 && !c.a.rain },
  arconebbia: { label: "Arco di nebbia", note: "Un arcobaleno che ha finito i colori.", rare: 3, p: 0.4, wide: true, ok: (c) => c.a.w === "nebbia" && c.sun > 3 },
  spettro: { label: "Spettro di Brocken", note: "La tua ombra, enorme, con l'aureola. Montarsi la testa è comprensibile.", rare: 3, p: 0.22, low: true, ok: (c) => c.a.w === "nebbia" && c.sun > 2 && c.sun < 25 },
  polverediamante: { label: "Polvere di diamante", note: "Aria così fredda che luccica.", rare: 3, p: 0.5, wide: true, ok: (c) => c.a.t < -11 && !c.a.rain && c.sun > 0 },
  galaverna: { label: "Galaverna", note: "Ogni filo, ogni rete, ogni antenna: di zucchero.", rare: 2, p: 0.55, wide: true, ok: (c) => c.a.w === "nebbia" && c.a.t < 0 },
  fiocco: { label: "Fiocco perfetto", note: "Sulla manica del cappotto, sei punte, per quattro secondi.", rare: 2, p: 0.4, low: true, ok: (c) => c.a.w === "neve" && c.a.t < -2 },
  tuononeve: { label: "Neve col tuono", note: "Un lampo bianco dentro il bianco. Il silenzio dopo è diverso.", rare: 4, p: 0.12, ok: (c) => c.a.w === "neve" && c.a.rain > 6 },
  grandine: { label: "Chicco di grandine", note: "Tagliato a metà ha gli anelli, come gli alberi.", rare: 2, p: 0.35, low: true, ok: (c) => c.a.w === "temporale" && c.a.charge > 0.72 },
  miraggio: { label: "Miraggio", note: "In fondo alla strada c'è un lago. Non c'è.", rare: 2, p: 0.4, low: true, ok: (c) => c.a.t > 32 && c.sun > 25 },
  morgana: { label: "Fata Morgana", note: "Una nave che naviga nel cielo, a testa in giù.", rare: 4, p: 0.08, low: true, ok: (c) => clear(c.a) && c.sun > 5 && c.a.wind < 12 && c.a.p > 1020 },
  diavolo: { label: "Mulinello di polvere", note: "Gira due cartacce e un cappello, poi si annoia.", rare: 2, p: 0.25, low: true, ok: (c) => c.a.t > 24 && c.a.hum < 0.45 && c.sun > 25 },
} satisfies Record<string, SightDef>;
export type SightId = keyof typeof SIGHTS;
export const SIGHT_IDS = Object.keys(SIGHTS) as SightId[];
export const sightOf = (id: SightId): SightDef => SIGHTS[id];
/** Il cielo è diviso in sei riquadri: tre in alto, tre in basso. */
export const ZONES = 6;
export type Look = { key: string; city: string; hour: number; sun: number; moon: number; sky: Weather; cloud: CloudId | null; opts: CloudId[]; right: boolean | null; sight: SightId | null; spot: number; seen: boolean; seed: number; kp: number; lat: number; wind: number };

// ------------------------------------------------------------------ le domande dei clienti
export type AskKind = "pioggia" | "neve" | "tuoni" | "nebbia" | "vento" | "gelo" | "caldo" | "gradi" | "cielo";
/** Sì o no, con quanta sicurezza; oppure un numero; oppure un cielo. */
export const ASKS: Record<AskKind, { label: string; how: "sicurezza" | "gradi" | "cielo"; /** vero se succede in una delle ore richieste */ yes?: (a: Air) => boolean }> = {
  pioggia: { label: "Pioverà?", how: "sicurezza", yes: (a) => a.rain > 0 && a.w !== "neve" },
  neve: { label: "Nevicherà?", how: "sicurezza", yes: (a) => a.w === "neve" },
  tuoni: { label: "Farà temporale?", how: "sicurezza", yes: (a) => a.w === "temporale" },
  nebbia: { label: "Ci sarà nebbia?", how: "sicurezza", yes: (a) => a.w === "nebbia" },
  vento: { label: "Il vento passerà i 30 all'ora?", how: "sicurezza", yes: (a) => a.wind > 30 },
  gelo: { label: "Si andrà sotto zero?", how: "sicurezza", yes: (a) => a.t < 0 },
  caldo: { label: "Si passeranno i 28 gradi?", how: "sicurezza", yes: (a) => a.t > 28 },
  gradi: { label: "Quanti gradi?", how: "gradi" },
  cielo: { label: "Che cielo ci sarà?", how: "cielo" },
};
export const CONF = [5, 20, 35, 50, 65, 80, 95] as const;
/** Da 0 a 1: quanto ha reso una risposta a sì o no. A metà strada si prende poco, a sbagliare sicuri niente. */
export const confScore = (p: number, yes: boolean) => { const b = (p / 100 - (yes ? 1 : 0)) ** 2; return Math.round(Math.max(0, 1 - b * 2.6) * 100) / 100; };
export const degScore = (said: number, was: number) => { const e = Math.abs(said - was); return e <= 1 ? 1 : e <= 2 ? 0.85 : e <= 3.5 ? 0.55 : e <= 5 ? 0.25 : 0; };
const KIN: Partial<Record<Weather, Weather[]>> = { sereno: ["nuvole", "afa", "vento"], nuvole: ["sereno", "pioggia", "nebbia", "vento"], pioggia: ["temporale", "nuvole", "neve"], temporale: ["pioggia"], neve: ["pioggia", "nuvole"], nebbia: ["nuvole"], vento: ["sereno", "nuvole"], afa: ["sereno"] };
export const skyScore = (said: Weather, was: Weather) => (said === was ? 1 : KIN[was]?.includes(said) ? 0.45 : 0);
export const WINDS = ["calma", "brezza", "teso", "forte"] as const;
export const windBand = (k: number) => (k < 12 ? 0 : k < 26 ? 1 : k < 44 ? 2 : 3);
export type Guess = { w: Weather; t: number; wind: number };
/** La previsione del giorno, su cento: cinquanta il cielo, trenta i gradi, venti il vento. */
export const dayScore = (g: Guess, a: Air) => Math.round(skyScore(g.w, a.w) * 50 + degScore(g.t, a.t) * 30 + Math.max(0, 1 - Math.abs(g.wind - windBand(a.wind)) * 0.6) * 20);
export type ClientRow = { id: string; who: string; pid: string; person: string; sex: "m" | "f"; city: string; ask: AskKind; text: string; at: number; hours: number; local: string; pay: number; until: number };
export type JobState = { ans: string; done: null | { right: boolean; score: number; pay: number; was: string; says: string } };
export const JOBS_MAX = 6;

// ------------------------------------------------------------------ la caccia al temporale
export const CH_W = 13;
export const CH_H = 9;
export const CH_TURNS = 14;
export const FILM = 3;
export const PROBES = 2;
export type ChCell = "campo" | "strada" | "ponte" | "paese" | "bosco";
export type Chase = {
  seed: number; map: ChCell[]; me: [number, number]; /** il cuore del temporale */ core: [number, number]; v: [number, number]; track: [number, number][]; turn: number; stage: number; dents: number;
  film: number; probes: number; put: { x: number; y: number; hit: number }[]; shots: { pts: number; d: number }[]; over: null | "tempo" | "via" | "fermo"; last: string; hail: boolean;
};
const rng = (seed: number, k: number) => { let h = Math.imul(seed ^ (k * 374761393), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const cellAt = (c: Pick<Chase, "map">, x: number, y: number): ChCell | null => (x < 0 || y < 0 || x >= CH_W || y >= CH_H ? null : c.map[y * CH_W + x]!);
export function newChase(seed: number): Chase {
  let k = 0;
  const r = () => rng(seed, (k += 1));
  const map: ChCell[] = Array.from({ length: CH_W * CH_H }, () => (r() < 0.13 ? "bosco" : "campo"));
  const rows = [1 + Math.floor(r() * 2), 5 + Math.floor(r() * 3)], cols = [2 + Math.floor(r() * 3), 8 + Math.floor(r() * 3)];
  for (const y0 of rows) { let y = y0; for (let x = 0; x < CH_W; x += 1) { map[y * CH_W + x] = "strada"; if (r() < 0.2 && x > 1 && x < CH_W - 2) { const q = Math.max(0, Math.min(CH_H - 1, y + (r() < 0.5 ? 1 : -1))); map[q * CH_W + x] = "strada", (y = q); } } }
  for (const x of cols) for (let y = 0; y < CH_H; y += 1) map[y * CH_W + x] = "strada";
  const roads = map.flatMap((c, i) => (c === "strada" ? [i] : []));
  for (let i = 0; i < 3; i += 1) map[roads[Math.floor(r() * roads.length)]!] = i ? "ponte" : "paese";
  const east = r() < 0.72, x0 = east ? 0.5 : CH_W - 1.5, y0 = 1.5 + r() * (CH_H - 3), v: [number, number] = [(east ? 1 : -1) * (0.62 + r() * 0.35), (r() - 0.5) * 0.55];
  // si parte su una strada, lontani e davanti
  const far = roads.filter((i) => { const d = Math.hypot((i % CH_W) - x0, Math.floor(i / CH_W) - y0); return d > 5 && d < 8.5; }), s = (far.length ? far : roads)[Math.floor(r() * (far.length || roads.length))]!;
  return { seed, map, me: [s % CH_W, Math.floor(s / CH_W)], core: [x0, y0], v, track: [[x0, y0]], turn: 0, stage: 0.35, dents: 0, film: FILM, probes: PROBES, put: [], shots: [], over: null, last: "", hail: false };
}
const COST: Record<ChCell, number> = { strada: 1, ponte: 1, paese: 1, campo: 2, bosco: 9 };
/** Dove si arriva in un turno: tre passi di strada, uno e mezzo di campo. */
export function reach(c: Chase): Map<number, number> {
  const out = new Map<number, number>([[c.me[1] * CH_W + c.me[0], 0]]), q: [number, number, number][] = [[c.me[0], c.me[1], 0]];
  while (q.length) {
    const [x, y, d] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const t = cellAt(c, x + dx, y + dy);
      if (!t) continue;
      const n = d + COST[t], i = (y + dy) * CH_W + x + dx;
      if (n > 3 || (out.get(i) ?? 99) <= n) continue;
      out.set(i, n), q.push([x + dx, y + dy, n]);
    }
  }
  return out;
}
export const coreDist = (c: Chase) => Math.hypot(c.me[0] - c.core[0], c.me[1] - c.core[1]);
/** Quanto verrebbe la foto da qui, da 0 a 20: né sotto né troppo lontani, col temporale maturo e la luce alle spalle. */
export function shotOf(c: Chase): number {
  const d = coreDist(c), far = d < 1.2 ? 0.25 : d < 2 ? 0.7 : d < 3.4 ? 1 : d < 5 ? 0.6 : d < 7 ? 0.3 : 0.1;
  const behind = Math.sign(c.v[0]) * (c.core[0] - c.me[0]) > 0 ? 1 : 0.72;
  return Math.round(20 * far * behind * Math.min(1, 0.35 + c.stage * 0.75) * (cellAt(c, ...c.me) === "bosco" ? 0.4 : 1));
}
export type ChAct = { k: "vai"; x: number; y: number } | { k: "foto" } | { k: "sonda" } | { k: "aspetta" } | { k: "via" };
/** Un turno: prima tu, poi il temporale. Rende null se la mossa non si può fare. */
export function chaseStep(c0: Chase, a: ChAct): Chase | null {
  if (c0.over) return null;
  const c: Chase = { ...c0, put: c0.put.map((p) => ({ ...p })), shots: [...c0.shots], track: [...c0.track], last: "", hail: false };
  if (a.k === "via") return { ...c, over: "via", last: "via" };
  if (a.k === "vai") { if (!Number.isInteger(a.x) || !Number.isInteger(a.y) || !cellAt(c, a.x, a.y) || !reach(c).has(a.y * CH_W + a.x)) return null; c.me = [a.x, a.y], (c.last = "vai"); }
  else if (a.k === "foto") { if (!c.film) return null; c.film -= 1, c.shots.push({ pts: shotOf(c), d: Math.round(coreDist(c) * 10) / 10 }), (c.last = "foto"); }
  else if (a.k === "sonda") { if (!c.probes || c.put.some((p) => p.x === c.me[0] && p.y === c.me[1])) return null; c.probes -= 1, c.put.push({ x: c.me[0], y: c.me[1], hit: 0 }), (c.last = "sonda"); }
  else c.last = "aspetta";
  c.turn += 1;
  const r = (k: number) => rng(c.seed, 1000 + c.turn * 7 + k), u = c.turn / CH_TURNS;
  c.v = [Math.sign(c.v[0]) * Math.max(0.35, Math.min(1.25, Math.abs(c.v[0]) + (r(1) - 0.5) * 0.3)), Math.max(-0.75, Math.min(0.75, c.v[1] + (r(2) - 0.5) * 0.42 + (c.core[1] < 1.4 ? 0.22 : c.core[1] > CH_H - 2.4 ? -0.22 : 0)))];
  c.core = [Math.round((c.core[0] + c.v[0]) * 100) / 100, Math.round(Math.max(0, Math.min(CH_H - 1, c.core[1] + c.v[1])) * 100) / 100];
  c.track.push(c.core), (c.stage = Math.round(Math.max(0.1, Math.min(1, Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.95)) * (0.8 + r(3) * 0.35))) * 100) / 100);
  for (const p of c.put) if (Math.hypot(p.x - c.core[0], p.y - c.core[1]) < 1.15) p.hit = Math.max(p.hit, c.stage);
  const d = coreDist(c), safe = cellAt(c, ...c.me) === "ponte" || cellAt(c, ...c.me) === "paese";
  if (d < 1.05) c.dents += safe ? 1 : 2; else if (d < 2.1 && r(4) < 0.6 && !safe) (c.dents += 1), (c.hail = true);
  if (c.dents >= 4) c.over = "fermo"; else if (c.turn >= CH_TURNS || c.core[0] < -1.5 || c.core[0] > CH_W + 0.5) c.over = "tempo";
  return c;
}
/** Il voto di una caccia: le sonde nel cuore, le foto, la carrozzeria. */
export function chaseScore(c: Chase): { pts: number; sonde: number; foto: number; intera: number } {
  const sonde = Math.round(Math.min(45, c.put.reduce((n, p) => n + (p.hit ? 14 + p.hit * 13 : 0), 0))), foto = Math.round(Math.min(40, c.shots.reduce((n, s) => n + s.pts, 0) * 0.8)), did = c.put.some((p) => p.hit) || c.shots.some((s) => s.pts > 5);
  const intera = did && c.over !== "fermo" ? Math.max(0, 15 - c.dents * 6) : 0;
  return { pts: Math.min(100, sonde + foto + intera), sonde, foto, intera };
}
export const DENTS = 4;
/** Chi gioca nelle prove: guarda dove passerà, ci mette la sonda, si sposta, fotografa. */
export function chaseBot(c: Chase): ChAct {
  const at = (n: number) => [c.core[0] + c.v[0] * n, c.core[1] + c.v[1] * n] as const, l = [...reach(c)].map(([i, n]) => ({ x: i % CH_W, y: Math.floor(i / CH_W), n }));
  const danger = (x: number, y: number) => Math.min(...[1, 2].map((n) => Math.hypot(x - at(n)[0], y - at(n)[1])));
  if (danger(...c.me) < 2.1) { const b = l.sort((p, q) => danger(q.x, q.y) - danger(p.x, p.y))[0]!; return { k: "vai", x: b.x, y: b.y }; }
  const ahead = [3, 4, 5].map((n) => Math.hypot(c.me[0] - at(n)[0], c.me[1] - at(n)[1]));
  if (c.probes && Math.min(...ahead) < 0.95 && !c.put.some((p) => Math.hypot(p.x - c.me[0], p.y - c.me[1]) < 1)) return { k: "sonda" };
  if (c.film && shotOf(c) >= (c.turn > 9 ? 8 : 13)) return { k: "foto" };
  const goal = (x: number, y: number) => (c.probes ? Math.min(...[4, 5, 6].map((n) => Math.hypot(x - at(n)[0], y - at(n)[1]))) : Math.abs(Math.hypot(x - at(1)[0], y - at(1)[1]) - 2.8)) + (danger(x, y) < 2.1 ? 9 : 0);
  const b = l.sort((p, q) => goal(p.x, p.y) - goal(q.x, q.y))[0]!;
  return b.n ? { k: "vai", x: b.x, y: b.y } : { k: "aspetta" };
}
export type StormRow = { id: string; city: string; name: string | null; w: Weather; wind: number; charge: number; cost: number; km: number; tape: boolean; /** nastro già visto: si rivede, ma non paga */ seen?: boolean };

// ------------------------------------------------------------------ le allerte: che cosa si può fare
export type Deed = { id: string; label: string; kinds: HazardId[]; pts: number; cost: number; p: number; side?: "red" | "blue"; /** non aiuta: approfitta */ greedy?: boolean; /** serve essere lì */ here?: boolean };
const ALL: HazardId[] = ["pioggia", "temporali", "vento", "neve", "gelo", "caldo", "nebbia"];
const D = (id: string, label: string, kinds: HazardId[], pts: number, cost: number, p: number, more: Partial<Deed> = {}): Deed => ({ id, label, kinds, pts, cost, p, ...more });
export const DEEDS: Deed[] = [
  D("avvisa", "Fai girare l'avviso sulle bacheche", ALL, 1, 0, 0.95), D("telefona", "Telefona a chi vive da solo", ALL, 2, 0, 0.85), D("dati", "Manda alla protezione civile i dati della tua stazione", ALL, 2, 0, 0.8), D("mappa", "Disegna la mappa delle strade chiuse", ["pioggia", "neve", "vento", "nebbia"], 2, 0, 0.8),
  D("sacchi", "Riempi sacchetti di sabbia", ["pioggia"], 3, 0, 0.8, { here: true }), D("tombini", "Libera i tombini della via", ["pioggia", "temporali"], 2, 0, 0.85, { here: true }), D("pompe", "Noleggia una pompa per le cantine", ["pioggia"], 4, 180, 0.9), D("argine", "Passa la notte sull'argine, con una torcia", ["pioggia"], 4, 0, 0.65, { here: true }),
  D("spina", "Convinci il condominio a staccare le spine", ["temporali"], 2, 0, 0.8), D("scaricatore", "Regala scaricatori di linea", ["temporali"], 3, 120, 0.9), D("tetto", "Metti in sicurezza le antenne sul tetto", ["temporali", "vento"], 3, 0, 0.7, { here: true }), D("gru", "Chiama il cantiere: la gru va lasciata girare", ["vento"], 3, 0, 0.75),
  D("vasi", "Fai ritirare i vasi dai balconi", ["vento"], 2, 0, 0.9), D("teloni", "Compra corde per il mercato", ["vento", "temporali"], 3, 90, 0.9), D("spala", "Spala la neve davanti all'ospedale", ["neve"], 3, 0, 0.85, { here: true }), D("salesuola", "Sacchi di sale per le scale", ["neve", "gelo"], 3, 80, 0.95),
  D("spartineve", "Guida lo spartineve della parrocchia", ["neve"], 4, 0, 0.6, { here: true }), D("coperte", "Porta coperte alla stazione", ["gelo", "neve"], 3, 110, 0.95), D("tubi", "Insegna a fasciare i tubi dell'acqua", ["gelo"], 2, 0, 0.85), D("stufa", "Aggiusta la stufa del vicino", ["gelo"], 3, 0, 0.7, { here: true }),
  D("acqua", "Distribuisci acqua fresca", ["caldo"], 3, 60, 0.95), D("ventilatori", "Presta i ventilatori del laboratorio", ["caldo"], 3, 0, 0.8), D("biblioteca", "Fai tenere aperta la biblioteca, che è fresca", ["caldo"], 3, 0, 0.7), D("condizionatori", "Rimodula a distanza i condizionatori della rete elettrica", ["caldo"], 4, 0, 0.6),
  D("campana", "Fai suonare la campana del porto", ["nebbia"], 3, 0, 0.8), D("lampeggianti", "Metti lampeggianti sulla statale", ["nebbia"], 4, 100, 0.9), D("cuscinetto", "Tieni su i ripetitori con la batteria del furgone", ["temporali", "vento", "neve"], 4, 0, 0.7, { here: true }), D("bilancia", "Sposta il carico della rete lontano dalla città", ALL, 4, 0, 0.65, { side: "blue" }),
  D("generatore", "Rimetti in moto un gruppo elettrogeno da remoto", ALL, 4, 0, 0.65, { side: "red" }), D("ombrelli", "Vendi ombrelli a prezzo d'amico (tuo)", ["pioggia", "temporali"], 0, 40, 0.85, { greedy: true }), D("scommetti", "Scommetti su quando va via la luce", ["temporali", "vento", "neve", "caldo"], 0, 60, 0.5, { greedy: true }), D("buio", "Copia i turni di guardia mentre tutti guardano fuori", ALL, 0, 0, 0.6, { greedy: true, side: "red" }),
  D("video", "Vendi alla tivù le riprese dal tetto", ["temporali", "vento", "neve", "pioggia"], 0, 0, 0.8, { greedy: true }),
];
export const deedById = new Map(DEEDS.map((d) => [d.id, d]));
export const HANDS = 4;
export const goalOf = (level: number) => (level >= 3 ? 14 : 8);
export type AlertRow = { id: string; city: string; kind: HazardId; level: Risk["level"]; name: string | null; from: number; help: number; goal: number; mine: number; deeds: (Pick<Deed, "id" | "label" | "pts" | "cost" | "greedy"> & { why: string | null })[]; folk: number };
export type PastAlert = { city: string; kind: HazardId; level: Risk["level"]; at: number; ok: boolean; mine: number };

// ------------------------------------------------------------------ l'almanacco
export const BANDS = ["quasi mai", "una volta su tre", "due volte su tre", "quasi sempre"] as const;
export const bandOf = (pc: number) => (pc < 20 ? 0 : pc < 50 ? 1 : pc < 78 ? 2 : 3);
export type Saying = { d: number; id: string; text: string; asks: string; said: number | null; was: number | null; pc: number | null; n: number | null };
export type RecId = "caldo" | "freddo" | "vento" | "pioggia" | "bassa" | "alta";
export const RECS: Record<RecId, { label: string; unit: string; up: boolean }> = { caldo: { label: "Il più caldo", unit: "°", up: true }, freddo: { label: "Il più freddo", unit: "°", up: false }, vento: { label: "La raffica più forte", unit: "km/h", up: true }, pioggia: { label: "Lo scroscio più forte", unit: "mm/h", up: true }, bassa: { label: "La pressione più bassa", unit: "hPa", up: false }, alta: { label: "La pressione più alta", unit: "hPa", up: true } };
export const REC_IDS = Object.keys(RECS) as RecId[];
export type Series = { city: string; from: number; step: number; rows: Pick<Air, "w" | "t" | "p" | "rain" | "wind">[] };

// ------------------------------------------------------------------ quello che si vede
export type ToolView = { id: ToolId; reads: string; sub: string; bad: TroubleId | null };
export type DayRow = { city: string; at: number; local: string; mine: Guess | null; desk: Guess; done: null | { was: Guess; mine: number; desk: number } };
export type SkyView = {
  now: number; city: string; hour: number; air: Air; feels: number; risk: Risk; sun: number; moon: number; kp: number; lat: number; roof: { city: string; hour: number; air: Air; sun: number }; credits: number; open: boolean;
  tools: ToolView[]; skill: number; desk: number; probe: null | { up: boolean; at: number; km: number; city: string; who: string | null; pid: string | null; back: boolean }; freshUntil: number;
  look: Look | null; looks: number; clouds: Partial<Record<CloudId, number>>; sights: Partial<Record<SightId, { n: number; at: number; city: string }>>;
  offers: ClientRow[]; jobs: (ClientRow & JobState)[]; rep: number; days: DayRow[]; streak: number;
  storms: StormRow[]; chase: Chase | null; chaseFrom: StormRow | null; chasesLeft: number; best: number;
  alerts: AlertRow[]; past: PastAlert[]; hands: number; forecast: { h: number; w: Weather; t: number; rain: number; wind: number }[];
  saying: Saying; records: Partial<Record<RecId, { v: number; city: string; at: number }>>; log: { at: number; city: string; mine: number; desk: number }[]; book: Record<string, number>;
};
export type SkyReply = { says: string; gains: string[]; bad: boolean; view: SkyView };
/** Un'immagine della carta: i centri previsti e il tempo di ogni città. */
export type Frame = { h: number; cells: Cell[]; towns: [city: string, w: Weather, t: number, wind: number, dir: number, rain: number, level: number][]; kp: number };
export type SkyPulse = { alerts: number; done: number; bad: number; here: { w: Weather; t: number; level: number } } | null;
/** Per la mappa del Reticolo: il tempo su ogni città, e i fronti. */
export type MapSky = { cells: Cell[]; towns: { city: string; x: number; y: number; w: Weather; t: number; level: number }[]; kp: number };
