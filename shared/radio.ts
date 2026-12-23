// L'etere: quello che passa nell'aria di una città, e come si ascolta. Le bande e i segnali che si muovono nel tempo, il banco
// con antenne e ricevitori, le reti senza fili, gli aggeggi che si presentano da soli, gli incarichi di chi vuole farsi provare.
// Le stesse formule servono al server, che decide, e al ricevitore disegnato sullo schermo: quello che si vede è quello che c'è.
import type { StreetRow, Weather } from "./crowd.ts";
import { hash, type ShopKind } from "./shops.ts";
import type { Style } from "./travel.ts";

// ------------------------------------------------------------------ bande, voci, filtri
export type Band = "corte" | "vhf" | "uhf" | "alta" | "vicino";
export const BANDS: Record<Band, { label: string; from: number; to: number; dec: number; what: string }> = {
  corte: { label: "Onde corte", from: 3, to: 30, dec: 3, what: "Fanno il giro del mondo, soprattutto di notte." },
  vhf: { label: "VHF", from: 88, to: 174, dec: 2, what: "Radio di quartiere, taxi, torri di controllo, satelliti che passano." },
  uhf: { label: "UHF", from: 400, to: 470, dec: 2, what: "Telecomandi, cancelli, allarmi: tutto quello che ha un pulsante." },
  alta: { label: "Banda alta", from: 860, to: 1600, dec: 1, what: "Aerei, uffici, ponti radio, e il fondo del cielo." },
  vicino: { label: "Campo vicino", from: 0.1, to: 14, dec: 2, what: "Tessere e badge: si sentono solo a un palmo di distanza." },
};
export const BAND_IDS = Object.keys(BANDS) as Band[];
export const mhz = (b: Band, f: number) => (BANDS[b].from + f * (BANDS[b].to - BANDS[b].from)).toFixed(BANDS[b].dec);

export type Demod = "am" | "fm" | "impulsi" | "dati";
export const DEMODS: Record<Demod, { label: string; what: string }> = {
  am: { label: "Voce AM", what: "una riga al centro e due ombre uguali ai lati" },
  fm: { label: "Voce FM", what: "una fascia che si allarga e si stringe" },
  impulsi: { label: "Impulsi", what: "lineette accese e spente, come una tapparella" },
  dati: { label: "Dati", what: "due binari paralleli, fitti fitti" },
};
export const DEMOD_IDS = Object.keys(DEMODS) as Demod[];
export type Filter = 0 | 1 | 2;
export const FILTERS: { label: string; w: number }[] = [{ label: "Stretto", w: 0.03 }, { label: "Medio", w: 0.06 }, { label: "Largo", w: 0.12 }];

/** Come si comporta: fermo, a raffiche, che scivola, che salta, che va e viene. */
export type Motion = "fisso" | "raffiche" | "deriva" | "salti" | "pendolo";
export type SigKind = "voce" | "immagine" | "codice" | "numeri" | "mistero";
export const SIG_KIND: Record<SigKind, string> = { voce: "voce", immagine: "immagine", codice: "codice", numeri: "numeri", mistero: "mistero" };

/** Un segnale nell'aria adesso. Che cos'è, si scopre registrandolo. */
export type Live = { key: string; band: Band; demod: Demod; bw: Filter; motion: Motion; f: number; p: number; seed: number; name: string | null; job?: boolean };
/** Dov'è il segnale in un istante, se è acceso, e quanto è forte (0-1). */
export function sigAt(s: Live, t: number): { f: number; on: boolean; a: number } {
  const z = (s.seed % 997) / 997;
  const q = t / 1000;
  switch (s.motion) {
    case "raffiche": {
      const per = 2.6 + z * 1.6;
      const u = ((q / per + z) % 1 + 1) % 1;
      return { f: s.f, on: u < 0.62, a: s.p };
    }
    case "deriva":
      return { f: s.f + Math.sin((q / (17 + z * 9) + z) * 6.283) * 0.055, on: true, a: s.p };
    case "salti":
      return { f: s.f + ((hash(`${s.seed}:${Math.floor(q / 0.8)}`) % 5) - 2) * 0.02, on: true, a: s.p };
    case "pendolo":
      return { f: s.f, on: true, a: s.p * (0.62 + 0.38 * Math.sin((q / (5 + z * 4) + z) * 6.283)) };
    default:
      return { f: s.f, on: true, a: s.p };
  }
}

// ------------------------------------------------------------------ il banco
export type Ant = "stilo" | "filo" | "discone" | "direttiva" | "parabola" | "spira";
export const ANTS: Record<Ant, { label: string; cost: number; what: string; k: Record<Band, number> }> = {
  stilo: { label: "Stilo", cost: 0, what: "Prende tutto, e tutto male.", k: { corte: 0.72, vhf: 0.8, uhf: 0.8, alta: 0.7, vicino: 0.66 } },
  filo: { label: "Filo lungo", cost: 180, what: "Venti metri di rame fuori dalla finestra: le onde corte ringraziano.", k: { corte: 1.12, vhf: 0.5, uhf: 0.4, alta: 0.3, vicino: 0.4 } },
  spira: { label: "Spira", cost: 150, what: "Un anello da appoggiare vicino alle cose. Tessere, badge, e poco altro.", k: { corte: 0.78, vhf: 0.35, uhf: 0.35, alta: 0.3, vicino: 1.14 } },
  discone: { label: "Discone", cost: 340, what: "Sembra un ombrello rotto. Copre quasi tutto, senza preferenze.", k: { corte: 0.6, vhf: 1, uhf: 1, alta: 0.86, vicino: 0.4 } },
  direttiva: { label: "Direttiva", cost: 480, what: "Guarda da una parte sola, ma vede lontano. Serve per la caccia alla volpe.", k: { corte: 0.4, vhf: 1.06, uhf: 1.16, alta: 0.94, vicino: 0.3 } },
  parabola: { label: "Parabola", cost: 900, what: "Per quello che arriva da sopra le nuvole.", k: { corte: 0.3, vhf: 0.6, uhf: 0.74, alta: 1.2, vicino: 0.3 } },
};
export const ANT_IDS = Object.keys(ANTS) as Ant[];
export const RXS = [
  { label: "Radiolina modificata", k: 0.8, cost: 0, what: "Dentro c'è più nastro isolante che radio." },
  { label: "Chiavetta per computer", k: 0.92, cost: 420, what: "Nata per la televisione, sente molto di più." },
  { label: "Ricevitore da banco", k: 1.01, cost: 1500, what: "Pesa undici chili. Undici chili di calma." },
  { label: "Analizzatore da laboratorio", k: 1.12, cost: 5200, what: "Ha ancora l'etichetta dell'inventario di qualcuno." },
];
export const BATS = [{ label: "Pila", cap: 60, cost: 0 }, { label: "Pacco batterie", cap: 100, cost: 300 }, { label: "Batteria da zaino", cap: 180, cost: 1100 }];
export const CARDS = [{ label: "Scheda di serie", nets: 5, tries: 4, cost: 0 }, { label: "Scheda con antenna", nets: 7, tries: 5, cost: 350 }, { label: "Doppia scheda", nets: 9, tries: 6, cost: 1600 }];
export const DONGLES = [{ label: "Adattatore da edicola", near: 4, slack: 0, cost: 0 }, { label: "Adattatore a lunga portata", near: 6, slack: 1, cost: 250 }, { label: "Adattatore da ricerca", near: 8, slack: 2, cost: 900 }];
export const BLANK_COST = 40;
export const BLANK_MAX = 9;
export const REFILL_MS = 3 * 3600_000; // da vuota a piena
/** I colori della cascata e quelli della radio: si cambiano quando si vuole. */
export const SKINS: Record<string, string> = { fosforo: "Fosforo", ambra: "Ambra", ghiaccio: "Ghiaccio", magma: "Magma", viola: "Viola", carta: "Carta termica" };
export const BODIES: Record<string, string> = { grafite: "Grafite", crema: "Crema", rosso: "Rosso", bosco: "Verde bosco", cielo: "Azzurro", legno: "Legno" };

export type Gear = { rx: number; ant: Ant; ants: Ant[]; bat: number; card: number; dongle: number; skin: string; body: string };
/** I rumori del cielo: il temporale gratta le onde corte, la pioggia mangia la banda alta. */
export const airNoise = (b: Band, w: Weather, night: boolean) => 1 - (b === "corte" ? (w === "temporale" ? 0.22 : night ? 0 : 0.1) : b === "alta" && (w === "pioggia" || w === "temporale" || w === "neve") ? 0.1 : 0);

export type Knobs = { band: Band; f: number; filter: Filter; demod: Demod; gain: number };
/** Il guadagno giusto: basso per chi grida, alto per chi sussurra. */
export const bestGain = (p: number) => 0.95 - p * 0.75;
/** Quanto si sente un segnale in un istante con queste manopole, da 0 a 1. */
export function heard(s: Live, k: Knobs, t: number): number {
  if (s.band !== k.band) return 0;
  const x = sigAt(s, t);
  if (!x.on) return 0;
  const half = FILTERS[k.filter]!.w / 2;
  const d = Math.abs(k.f - x.f);
  return d <= half ? 1 : Math.max(0, 1 - (d - half) / 0.022);
}
const FIT = [1, 0.74, 0.5];
/** Quanto le manopole ferme vanno bene per quel segnale. */
export const settings = (s: Live, k: Knobs) => (k.demod === s.demod ? 1 : 0.3) * FIT[Math.abs(k.filter - s.bw)]! * (1 - Math.min(0.75, Math.max(0, Math.abs(k.gain - bestGain(s.p)) - 0.08) * 1.7));
export const REC_MS = 5000;
export const REC_N = 10;
/** La qualità di una registrazione: dove stava la manopola a ogni mezzo secondo. null se il segnale non c'era quasi mai. */
export function quality(s: Live, k: Knobs, track: number[], start: number, gear: Pick<Gear, "rx" | "ant">, air: number): number | null {
  let on = 0;
  let sum = 0;
  for (let i = 0; i < REC_N; i += 1) {
    const t = start + (i * REC_MS) / REC_N;
    if (!sigAt(s, t).on) continue;
    on += 1;
    sum += heard(s, { ...k, f: track[i] ?? k.f }, t);
  }
  if (on < 3) return null;
  return Math.max(0, Math.min(100, Math.round((sum / on) * settings(s, k) * RXS[gear.rx]!.k * (0.35 + 0.65 * Math.min(1.12, ANTS[gear.ant].k[s.band])) * air * 104)));
}
export const grade = (q: number) => (q >= 80 ? "pulita" : q >= 50 ? "leggibile" : q >= 25 ? "disturbata" : "solo fruscio");
export const FLOOR = 25;

// ------------------------------------------------------------------ le registrazioni e i cloni
export type Tape = { id: string; sig: string; label: string; kind: SigKind; q: number; city: string; at: number; n: number; done: boolean; clone: string | null; need: number; text: string };
export type CloneRow = { id: string; what: string; label: string; sub: string; city: string; uses: number; until: number; why: string | null; text: string; opts: ActOpt[] };
/** Le immagini da ricomporre: la riga giusta è larga fra MIN e MAX punti. */
export const PIC_W = 24;
export const PIC_H = 20;
export const ROW_MIN = 26;
export const ROW_MAX = 48;
export const PICS: Record<string, string> = {
  nuvola: "una nuvola", nave: "una nave", aereo: "un aereo", gatto: "un gatto", teschio: "un teschio", razzo: "un razzo", casa: "una casa", chiave: "una chiave",
  pesce: "un pesce", antenna: "un'antenna", cuore: "un cuore", albero: "un albero", ombrello: "un ombrello", corona: "una corona", fantasma: "un fantasma", tazza: "una tazza",
};
export const PIC_IDS = Object.keys(PICS);
export type Puzzle = { tape: string; bits: string; rows: number; opts: string[]; tries: number };

// ------------------------------------------------------------------ le reti senza fili
export type Sec = "aperta" | "wep" | "wpa" | "wpa2" | "wpa3" | "azienda";
export const SECS: Record<Sec, { label: string; what: string; tone: string }> = {
  aperta: { label: "aperta", what: "Nessuna chiave. Chi passa, entra.", tone: "red" },
  wep: { label: "WEP", what: "Una serratura del 1997: basta ascoltarla abbastanza.", tone: "red" },
  wpa: { label: "WPA", what: "Regge, se la parola è buona. Di solito non lo è.", tone: "amber" },
  wpa2: { label: "WPA2", what: "Solida: resta da indovinare la parola.", tone: "amber" },
  wpa3: { label: "WPA3", what: "Ascoltarla non serve. Restano le persone.", tone: "green" },
  azienda: { label: "aziendale", what: "Ogni persona ha la sua chiave. Qualcuna è più debole delle altre.", tone: "cyan" },
};
export type NetAct = "entra" | "chiedi" | "fabbrica" | "ascolta" | "stretta" | "caccia" | "gemella";
export const NET_ACTS: Record<NetAct, { label: string; what: string; bat: number; expo: number }> = {
  entra: { label: "Collegati", what: "non c'è nessuna porta da aprire", bat: 1, expo: 0 },
  chiedi: { label: "Chiedi la parola", what: "a volte basta chiedere", bat: 0, expo: 0 },
  fabbrica: { label: "Prova la chiave di fabbrica", what: "c'è chi non l'ha mai cambiata", bat: 4, expo: 3 },
  ascolta: { label: "Ascolta finché cede", what: "solo ricezione: non se ne accorge nessuno", bat: 12, expo: 0 },
  stretta: { label: "Aspetta che qualcuno si colleghi", what: "solo ricezione, ma ci vuole fortuna", bat: 6, expo: 0 },
  caccia: { label: "Fai cadere chi è collegato", what: "tornano subito, e intanto ascolti", bat: 9, expo: 14 },
  gemella: { label: "Accendi una rete gemella", what: "stesso nome, segnale più forte: qualcuno ci casca", bat: 14, expo: 20 },
};
/** Le tre parti di una parola d'ordine, messe insieme. */
export const wordOf = (root: string, add: string, style: number) => {
  const w = style === 1 ? root[0]!.toUpperCase() + root.slice(1) : style === 2 ? root.toUpperCase() : style === 3 ? root.replace(/[aeio]/g, (c) => ({ a: "4", e: "3", i: "1", o: "0" })[c]!) : root;
  return w + add;
};
export type Dict = { len: number; roots: string[]; adds: string[]; styles: string[]; tries: number; past: { r: number; a: number; s: number; ok: [boolean, boolean, boolean] }[]; clue: string | null };
export type DevRow = { id: string; kind: string; label: string; flaw: string | null; text: string; opts: ActOpt[]; done: boolean };
export type ActOpt = { id: string; label: string; cost: number; why: string | null; risk: number };
export type NetRow = {
  key: string; ssid: string; sec: Sec; ch: number; bars: number; clients: number; kind: "bottega" | "casa" | "ufficio" | "pubblica" | "bordo"; shop: ShopKind | null; open: boolean; sign: string | null; owner: string | null; who: StreetRow | null;
  inside: boolean; hs: boolean; heard: number; dict: Dict | null; devs: DevRow[]; acts: { id: NetAct; why: string | null }[]; bridge: boolean; told: boolean; job: boolean;
};

// ------------------------------------------------------------------ gli aggeggi vicini
export const HOPS = 8;
export type NearRow = { key: string; kind: string; label: string; name: string; who: StreetRow | null; dist: number; a: number; paired: boolean; shut: boolean; text: string; flaw: string | null; opts: ActOpt[]; done: boolean; job: boolean };
export type Hop = { key: string; seq: number[]; until: number };

// ------------------------------------------------------------------ la caccia alla volpe
export const FOX_W = 12;
export const FOX_H = 7;
export type Fix = { x: number; y: number; deg: number; err: number };
export type FoxView = { id: string; text: string; left: number; fixes: Fix[]; over: { x: number; y: number; gx: number; gy: number; d: number } | null; choice: { text: string; opts: ActOpt[] } | null };
/** La direzione da un quadratino all'altro, in gradi: 0 è nord, 90 è est. */
export const bearing = (x0: number, y0: number, x1: number, y1: number) => ((Math.atan2(x1 - x0, y0 - y1) * 180) / Math.PI + 360) % 360;

// ------------------------------------------------------------------ gli incarichi
export type TaskKind = "rete" | "mappa" | "codice" | "vicino" | "cimice";
export type RuleId = "caccia" | "gemella" | "vicini";
export const RULES: Record<RuleId, string> = { caccia: "Non far cadere chi sta lavorando.", gemella: "Niente reti gemelle: i clienti non devono accorgersi di niente.", vicini: "Le reti degli altri non si toccano." };
export type JobRow = { id: string; city: string; client: string; who: StreetRow | null; what: string; tasks: { kind: TaskKind; text: string; done: boolean }[]; rule: RuleId; broken: boolean; pay: number; hours: number; until: number | null; why: string | null };
export type Quiz = { id: string; title: string; opts: string[] };
export const JOBS_DAY = 3;
export const REP = [{ at: 0, label: "nessuno ti conosce" }, { at: 15, label: "ti provano" }, { at: 40, label: "ti consigliano" }, { at: 70, label: "ti cercano" }, { at: 100, label: "ti aspettano" }];
export const repName = (n: number) => [...REP].reverse().find((r) => n >= r.at)!.label;

// ------------------------------------------------------------------ quello che resta
export type RadioBook = {
  rec: number; clean: number; best: number; ms: number; pics: number; clones: number; used: number; nets: number; words: number; dev: number; pair: number; jobs: number; paid: number; perfect: number; told: number; fox: number; foxBest: number;
  qso: number; far: number; farCity: string; drive: number; van: number; caught: number; sold: number; bat: number; bands: Partial<Record<Band, number>>; log: { at: number; city: string; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankRadio = (): RadioBook => ({ rec: 0, clean: 0, best: 0, ms: 0, pics: 0, clones: 0, used: 0, nets: 0, words: 0, dev: 0, pair: 0, jobs: 0, paid: 0, perfect: 0, told: 0, fox: 0, foxBest: 99, qso: 0, far: 0, farCity: "", drive: 0, van: 0, caught: 0, sold: 0, bat: 0, bands: {}, log: [] });
export const DOSSIER_AT = 60;
export const BRIDGES = 3;
export const NUMBERS = 5;

export type VanRow = { id: string; text: string; until: number; opts: ActOpt[] };
export type RadioView = {
  now: number; city: string; at: string; aboard: "treno" | "nave" | "aereo" | null; style: Style | null; line: string; hour: number; clock: string; weather: Weather; land: string; air: Record<Band, number>;
  gear: Gear; blanks: number; charge: number; cap: number; expo: number; signals: Live[]; until: number;
  heard: Record<string, number>; tapes: Tape[]; clones: CloneRow[]; puzzle: Puzzle | null; pics: string[]; seen: Record<string, { n: number; best: number; at: number; label: string; hint: string; band: Band; kind: SigKind }>; sigs: number;
  nets: NetRow[]; nearby: NearRow[]; hop: Hop | null; bridges: { ssid: string; city: string; until: number }[];
  fox: FoxView | null; foxWhy: string | null; job: JobRow | null; offers: JobRow[]; rep: number; quiz: Quiz[] | null;
  call: string | null; exam: { q: string; opts: string[] }[] | null; examWhy: string | null; qsl: string[]; cqWhy: string | null;
  numbers: { got: (string | null)[]; city: string | null; done: boolean; here: boolean };
  look: number; // l'aspetto di chi gioca, scelto allo specchio
  dossier: { pts: number; why: string | null }; dossiers: Record<string, number>; van: VanRow | null; book: RadioBook; scanWhy: string | null; disc: boolean; pass: boolean;
};
/** Quello che si dice dopo un gesto. */
export type RadioSay = { says: string; gains: string[]; bad: boolean; q?: number; title?: string };
export type RadioPulse = { van: number | null; job: number | null; city: string | null } | null; // city: dove si è adesso, null a bordo
