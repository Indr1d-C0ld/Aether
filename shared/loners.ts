// «Tiratura Solitaria»: la rivista di tre persone che vivono in un furgone, e tutto quello che ci si può fare insieme.
// La parte viva sta in server/loners.ts, le parole in server/loners-text.ts, la pagina in client/src/views/VanPress.tsx.
import type { Face } from "./crowd.ts";
import type { JobKind, Sense } from "./van.ts";

export const TITLE = "Tiratura Solitaria";
export type LoneId = "l01" | "l02" | "l03";
export const LONE_IDS: LoneId[] = ["l01", "l02", "l03"];
export const isLone = (x: unknown): x is LoneId => typeof x === "string" && (LONE_IDS as string[]).includes(x);
export const COPY_CR = 8;
export const SUB_CR = 60;
export const SUB_N = 10;
export const AD_CR = 30;
/** Quanto durano le tappe del loro furgone. */
export const DAY_ISSUE = 2; // un numero ogni due giorni
export const KEEP = 12; // numeri in archivio

export type By = LoneId | "x" | "lettore";
export type CoverId = "citta" | "volto" | "antenna" | "furgone" | "gatto" | "serratura" | "tempesta" | "occhio";
export type Piece = { by: By; k: "copertina" | "mondo" | "foto" | "ferro" | "voce" | "lettera" | "annuncio" | "inchiesta"; title: string; text: string; city?: string; pid?: string; sign?: string };
export type Issue = { n: number; at: number; cover: CoverId; title: string; seed: number; pieces: Piece[]; anagram: { sign: string; opts: string[]; right: number } | null };
export type IssueView = { n: number; at: number; cover: CoverId; title: string; seed: number; have: boolean; read: boolean; lead: boolean; air: boolean; pieces: Piece[] | null; anagram: { sign: string; opts: string[]; done: boolean } | null };

export type Tale = { id: string; pid: string; city: string; spot: string; at: number };
export type Angle = "coperto" | "nome" | "john";
export const ANGLES: Record<Angle, { label: string; note: string }> = {
  coperto: { label: "Con i volti coperti", note: "la storia esce, la persona no" },
  nome: { label: "Nome e cognome", note: "paga di più, e qualcuno se ne ricorderà" },
  john: { label: "Decida John", note: "la pubblica solo se riguarda tutti" },
};

export type ProofLine = { text: string; where: string };
export type ProofView = { lines: ProofLine[]; out: number[] } | null;
export type Way = "forza" | "astuzia" | "parole";
export const WAYS: Record<Way, string> = { forza: "Di forza", astuzia: "D'astuzia", parole: "A parole" };
export const WAY_IDS = Object.keys(WAYS) as Way[];
export const DEPTH = 7;
export type DunView = { room: number; hp: number; gold: number; foe: string; need: Record<Way, number>; prize: number; last: { die: number; ok: boolean; say: string } | null; boss: boolean } | null;

export type LoneWho = { id: LoneId; name: string; face: Face; trade: string; act: string; place: string | null; trust: number; met: boolean; topics: { id: string; label: string; said: boolean; why: string | null }[] };
export type LoneJob = { id: string; kind: JobKind; who: LoneId; text: string; to: string; cells: number; cr: number; taken: boolean; why: string | null };
export type LoneBook = { read: number; bought: number; sold: number; angles: Record<Angle, number>; proofs: number; proofOk: number; dun: number; deep: number; gold: number; jobs: number; copies: number; topics: number; cities: string[]; met: number; ads: number; earned: number; log: { at: number; text: string; tone: "ok" | "no" | "info" }[] };
export const blankLoneBook = (): LoneBook => ({ read: 0, bought: 0, sold: 0, angles: { coperto: 0, nome: 0, john: 0 }, proofs: 0, proofOk: 0, dun: 0, deep: 0, gold: 0, jobs: 0, copies: 0, topics: 0, cities: [], met: 0, ads: 0, earned: 0, log: [] });
export type LoneView = {
  now: number; next: number; run: number; runs: number[]; sub: number; issues: IssueView[]; tales: (Tale & { name: string; face: Face; spotName: string })[];
  /** dove sono: exact se lo si sa con certezza */
  at: { exact: boolean; city: string | null; road: { from: string; to: string; until: number } | null; text: string; leave: number | null }; here: boolean; hour: number; sky: string; map: Record<string, [number, number]>;
  who: LoneWho[]; jobs: LoneJob[]; proof: ProofView; proofs: number; dun: DunView; dunWhy: string | null; trick: Sense | null; trickWhy: string | null; ad: { city: string; mine: boolean } | null; adWhy: string | null; book: LoneBook; topicsAll: number;
};
export type LoneReply = { says: string; by: LoneId | null; gains: string[]; bad: boolean; view: LoneView };
export type LonePulse = { fresh: boolean; here: boolean } | null;
