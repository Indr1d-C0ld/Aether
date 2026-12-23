// Dentro i sistemi. Un casinò non è un ospedale: ogni posto ha la stanza del suo mestiere, con il quadro di quello che ci
// succede oggi (persone vere, ore vere), qualcosa che non torna da scovare, e leve che muovono cose diverse. I file si
// aprono e si leggono. E ogni giorno qualche sistema ha una giornata storta, o fin troppo buona: conviene guardare quale.
import type { Faction } from "./types.ts";
import type { Face } from "./crowd.ts";

export type DeptId =
  | "casino" | "hotel" | "bancone" | "pegni" | "viaggi" | "porto" | "negozio" | "linea" | "codice" | "pratiche"
  | "torre" | "celle" | "udienze" | "centrale" | "sportello" | "aule" | "scaffali" | "corsia" | "ricette" | "regia"
  | "bozze" | "quadro" | "pompe" | "semafori" | "tabulati" | "cassette" | "borsa" | "radar" | "esperimenti" | "macchine";
export const DEPT_COUNT = 30;

/** Su chi o su cosa si muove una leva: una persona del posto, chi è in custodia, un altro sistema, o una scelta secca. */
export type LeverPick = "chi" | "cella" | "dove" | "scelta" | null;
export type LeverOpt = { id: string; label: string; sub: string };
export type LeverView = { id: string; name: string; desc: string; need: number; cost: number; blocked: string | null; pick: LeverPick; opts: LeverOpt[] };
export type BoardRow = { i: number; text: string; pid: string | null };
/** Il quadro di oggi: una riga non torna. open: si può ancora indicare; found: l'hai trovata e devi decidere che farne. */
export type OddView = { state: "open" | "found" | "missed" | "done"; row: number | null; why: string | null; prize: number };
/** Com'è la giornata di un sistema: una situazione prevista (mood) o un fatto appena successo (fact). */
export type DayView = { id: string; label: string; text: string; good: boolean; from: number; to: number; now: boolean; until: number };
export type PlaceView = {
  dept: DeptId;
  name: string;
  blurb: string;
  need: number; // livello che serve per guardare il quadro
  open: boolean;
  lit: boolean; // c'è gente, adesso
  hour: number;
  rows: BoardRow[];
  odd: OddView | null;
  levers: LeverView[];
  day: DayView[];
  crew: Face[]; // chi si vede nella scena
};
export type DocFind = { label: string; done: boolean };
export type DocView = { title: string; kind: string; date: string; lines: string[]; note: string | null; find: DocFind | null };
/** I sistemi che oggi non sono come al solito, fra quelli che conosci. */
export type DayRow = { nodeId: string; org: string; city: string; day: DayView };

export const ODD_NEED = 1;
/** Che cosa fare di quello che hai scoperto: due strade per fazione. */
export const ODD_WAYS: Record<Faction, { id: "vendi" | "taci" | "segnala"; label: string; what: string }[]> = {
  red: [
    { id: "vendi", label: "Vendi la storia", what: "crediti subito, e un po' di calore" },
    { id: "taci", label: "Tieni il segreto", what: "quella persona ti deve un favore grosso" },
  ],
  blue: [
    { id: "segnala", label: "Segnala", what: "crediti e fama, e il sistema è più tranquillo" },
    { id: "taci", label: "Chiudi un occhio", what: "quella persona ti deve un favore grosso" },
  ],
};
export const ODD_TRUST = 24;
export const oddPrize = (tier: number) => 260 + tier * 190;
/** Un sistema su tre, circa, ha una giornata particolare. */
export const MOOD_CHANCE = 0.34;
