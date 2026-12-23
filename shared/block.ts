// Il palazzo: in ogni città gli abitanti stanno tutti nella stessa casa, dieci appartamenti su cinque piani. Qui ci sono le
// regole che servono anche al client: i lavori votati dal condominio, i mobili, chi confina con chi.

export const FLOORS = 5;
export const FLATS = FLOORS * 2;
/** Gli appartamenti si contano dal basso: 0 e 1 al primo piano, 8 e 9 all'ultimo. I pari stanno a sinistra delle scale. */
export const floorOf = (slot: number) => slot >> 1;
export const nearFlats = (a: number, b: number) => a !== b && ((a >> 1 === b >> 1) || (Math.abs((a >> 1) - (b >> 1)) === 1 && (a & 1) === (b & 1)));

// ------------------------------------------------------------------ i lavori del condominio
export type WorkId = "antenna" | "orto" | "officina" | "libri" | "portone" | "murale" | "festa" | "caldaia";
export type Work = { name: string; what: string; use: string | null; likes: string[] };
export const WORKS: Record<WorkId, Work> = {
  antenna: { name: "Antenna sul tetto", what: "una volta al giorno i tuoi trace corrono più piano per un'ora", use: "Passa la linea dall'antenna", likes: ["irc", "bbs", "radio", "scarica", "tv"] },
  orto: { name: "Orto sul tetto", what: "una volta al giorno raccogli qualcosa da regalare", use: "Raccogli i pomodori", likes: ["piante", "cucina", "corsa", "legge"] },
  officina: { name: "Officina in cantina", what: "una volta al giorno ci monti un pezzo", use: "Monta un pezzo", likes: ["saldatore", "codice", "radio", "giochi"] },
  libri: { name: "Libreria nell'androne", what: "una volta al giorno impari qualcosa", use: "Prendi un manuale", likes: ["legge", "scacchi", "ansi", "codice"] },
  portone: { name: "Portone blindato", what: "una volta al giorno ti fa calare il calore", use: "Chiudi a doppia mandata", likes: ["gatto", "tv", "piante", "carte"] },
  murale: { name: "Murale per le scale", what: "una volta al giorno fa parlare di te", use: "Aggiungi la tua firma", likes: ["ansi", "foto", "concerto", "cinema"] },
  festa: { name: "Terrazza per le feste", what: "una volta al giorno bevi qualcosa con chi è in casa", use: "Sali in terrazza", likes: ["karaoke", "bar", "concerto", "tracker", "carte"] },
  caldaia: { name: "Caldaia nuova", what: "a casa tua si riposa meglio", use: null, likes: ["cucina", "palestra", "gatto", "corsa", "cane"] },
};
export const WORK_IDS = Object.keys(WORKS) as WorkId[];
/** Quanti vicini puoi convincere a cambiare voto, ogni settimana. */
export const SWAYS = 2;

// ------------------------------------------------------------------ casa tua
export type SlotId = "muri" | "luce" | "letto" | "tavolo" | "salotto" | "parete" | "angolo" | "compagnia";
export const SLOTS: Record<SlotId, string> = { muri: "Muri", luce: "Luce", letto: "Letto", tavolo: "Tavolo", salotto: "Salotto", parete: "Parete", angolo: "Angolo", compagnia: "Compagnia" };
export const SLOT_IDS = Object.keys(SLOTS) as SlotId[];
/** ease: quanto rende comoda la casa. Il primo di ogni riga c'era già quando sei arrivato. */
export type Piece = { id: string; slot: SlotId; label: string; cost: number; ease: number };
const row = (slot: SlotId, l: [string, string, number, number][]): Piece[] => l.map(([id, label, cost, ease]) => ({ id, slot, label, cost, ease }));
export const PIECES: Piece[] = [
  ...row("muri", [["crepe", "Intonaco con le crepe", 0, 0], ["verde", "Carta da parati verde", 150, 1], ["notte", "Blu notte", 220, 1], ["rosa", "Rosa antico", 220, 1], ["mattoni", "Mattoni a vista", 480, 2], ["legno", "Doghe di legno", 750, 3]]),
  ...row("luce", [["nuda", "Lampadina nuda", 0, 0], ["paralume", "Paralume di carta", 120, 1], ["neon", "Neon rosa", 380, 1], ["cristallo", "Lampadario di cristallo", 1600, 3]]),
  ...row("letto", [["materasso", "Materasso per terra", 0, 0], ["singolo", "Letto singolo", 250, 2], ["ottone", "Letto grande d'ottone", 950, 4], ["capsula", "Capsula con le tendine", 2600, 5]]),
  ...row("tavolo", [["campeggio", "Tavolino da campeggio", 0, 0], ["terminale", "Scrivania con terminale", 420, 1], ["banco", "Banco da elettronica", 1150, 2], ["regia", "Postazione a tre schermi", 3400, 3]]),
  ...row("salotto", [["scatole", "Scatoloni mai aperti", 0, 0], ["poltrona", "Poltrona di velluto", 320, 2], ["amaca", "Amaca", 260, 1], ["divano", "Divano a due posti", 850, 3], ["cabinato", "Cabinato tutto tuo", 2900, 3]]),
  ...row("parete", [["chiodo", "Un chiodo", 0, 0], ["poster", "Poster di un film", 80, 1], ["mappa", "Planisfero con le spille", 260, 1], ["vinili", "Mensola di vinili", 440, 2], ["insegna", "Insegna al neon", 1250, 2]]),
  ...row("angolo", [["vuoto", "Niente", 0, 0], ["ficus", "Ficus", 90, 1], ["lava", "Lampada di lava", 190, 1], ["acquario", "Acquario", 780, 2], ["bibite", "Distributore di bibite", 1900, 3]]),
  ...row("compagnia", [["nessuno", "Nessuno", 0, 0], ["canarino", "Canarino", 120, 1], ["gatto", "Gatto del cortile", 200, 3], ["cane", "Cane del canile", 260, 3], ["robot", "Robot aspirapolvere", 1700, 2]]),
];
export const pieceById = new Map(PIECES.map((p) => [p.id, p]));
export const DEFAULTS = Object.fromEntries(SLOT_IDS.map((s) => [s, PIECES.find((p) => p.slot === s)!.id])) as Record<SlotId, string>;
export const easeOf = (use: Record<string, string>) => SLOT_IDS.reduce((n, s) => n + (pieceById.get(use[s] ?? "")?.ease ?? 0), 0);
export const EASE_MAX = SLOT_IDS.reduce((n, s) => n + Math.max(...PIECES.filter((p) => p.slot === s).map((p) => p.ease)), 0);
/** Quanti volti ha lo specchio. */
export const LOOKS = 48;

/** Quanto fa calare il calore una dormita, e quanta esperienza porta. */
export const restOf = (ease: number, boiler: boolean) => ({ heat: 2 + Math.floor(ease / 6) + (boiler ? 3 : 0), xp: 5 + ease });
export const FAVORS_DAY = 5;
export const WALLS_DAY = 3;

// ------------------------------------------------------------------ quello che vede il client
import type { StreetRow, Weather } from "./crowd.ts";
export type FavorOpt = { id: string; label: string; cost: number; why: string | null };
export type FavorRow = { id: string; text: string; opts: FavorOpt[]; why: string | null };
export type BlockFlat = {
  slot: number;
  kind: "gente" | "tu" | "altri" | "vuoto";
  who: StreetRow | null;
  handle: string | null; // un altro giocatore
  act: string; // che cosa fa adesso (le chiavi di ACTS), o "" se la casa è vuota
  home: boolean;
  hob: string[]; // le passioni, che si vedono dai mobili
  trade: string;
  old: boolean;
  look: number;
  use: Record<string, string> | null;
  wall: boolean; // confina con te
  heard: boolean; // oggi hai già ascoltato
  favor: FavorRow | null;
  vote: WorkId | null;
};
export type BallotRow = { id: WorkId; votes: number; mine: boolean };
export type BlockMe = {
  slot: number;
  own: string[];
  use: Record<SlotId, string>;
  ease: number;
  look: number;
  rest: string | null; // perché non puoi riposare, se non puoi
  work: string | null; // perché non puoi usare il lavoro del condominio
  favors: number;
  walls: number;
  sways: number;
};
export type BlockView = { city: string; clock: string; hour: number; day: number; weather: Weather; mine: boolean; work: WorkId; flats: BlockFlat[]; ballot: BallotRow[]; until: number; me: BlockMe | null };
