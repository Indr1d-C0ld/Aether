// Il robot: i pezzi di cui è fatto, i difetti, il carattere, i posti da esplorare a comandi, il ring della Lega della latta.
// Tutto puro: il server decide, il browser rigioca gli stessi passi per farli vedere.
import type { Face } from "./crowd.ts";

export const rngOf = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

// ------------------------------------------------------------------ quello che sa fare
export type StatId = "passo" | "presa" | "fiuto" | "quiete" | "memoria" | "garbo";
export const STATS: Record<StatId, { label: string; note: string; color: string }> = {
  passo: { label: "Passo", note: "va più lontano con la stessa carica, e sul ring si muove per primo", color: "#5aff9a" },
  presa: { label: "Presa", note: "spinge, tira leve, solleva", color: "#ff8a5a" },
  fiuto: { label: "Fiuto", note: "vede più lontano, e trova pezzi migliori", color: "#5ac8ff" },
  quiete: { label: "Quiete", note: "non lo sentono arrivare", color: "#b08aff" },
  memoria: { label: "Memoria", note: "quanti comandi tiene a mente per volta", color: "#ffd23d" },
  garbo: { label: "Garbo", note: "la gente gli apre la porta", color: "#ff8ad8" },
};
export const STAT_IDS = Object.keys(STATS) as StatId[];
export type Stats = Record<StatId, number>;

// ------------------------------------------------------------------ i pezzi
export type SlotId = "testa" | "corpo" | "gambe" | "braccia" | "occhi" | "voce" | "pila";
export const SLOTS: Record<SlotId, string> = { testa: "Testa", corpo: "Corpo", gambe: "Gambe", braccia: "Braccia", occhi: "Occhi", voce: "Voce", pila: "Pila" };
export const SLOT_IDS = Object.keys(SLOTS) as SlotId[];
export type PartDef = { slot: SlotId; label: string; note: string; /** peso */ w: number; s: Partial<Stats>; /** quanta carica dà (solo le pile) */ juice?: number; dry?: true; jump?: true; cost: number };
const D = (slot: SlotId, label: string, note: string, w: number, s: Partial<Stats>, cost: number, more: Partial<PartDef> = {}): PartDef => ({ slot, label, note, w, s, cost, ...more });
export const PARTS = {
  barattolo: D("testa", "Barattolo del caffè", "Dentro si sente ancora l'odore. Pensa meglio al mattino.", 1, { memoria: 1, garbo: 1 }, 60),
  televisore: D("testa", "Televisorino", "Quattordici canali, nessuno acceso. La faccia però è sua.", 3, { memoria: 2, garbo: 2, quiete: -1 }, 260),
  teiera: D("testa", "Teiera smaltata", "Fischia quando ha un'idea.", 2, { memoria: 2, garbo: 1 }, 180),
  casco: D("testa", "Casco da motociclista", "Ha già preso le sue botte, e se le è tenute.", 2, { memoria: 1, presa: 2 }, 170),
  lampada: D("testa", "Lampada da scrivania", "Si china verso quello che gli interessa.", 1, { memoria: 1, fiuto: 2 }, 190),
  centralina: D("testa", "Centralina dell'ascensore", "Conta i piani anche dove non ce ne sono.", 2, { memoria: 3 }, 380),
  acquario: D("testa", "Boccia da pesci", "Il pesce non c'è. I pensieri si vedono benissimo.", 2, { memoria: 2, garbo: 3, quiete: 1 }, 420),
  registratore: D("testa", "Registratore a cassette", "Ricorda tutto, su due lati.", 2, { memoria: 4, quiete: -1 }, 520),
  latta: D("corpo", "Scatola di biscotti", "Danesi. Il coperchio non chiude, ma lui non lo dice.", 2, { garbo: 1 }, 50),
  tostapane: D("corpo", "Tostapane", "Tiepido anche d'inverno. A volte salta.", 3, { garbo: 1, presa: 1 }, 160),
  cassetta: D("corpo", "Cassetta degli attrezzi", "Tutto quello che serve è già dentro, da qualche parte.", 5, { presa: 3, quiete: -1 }, 240),
  radiosveglia: D("corpo", "Radiosveglia", "Segna le 7:15 dal 1983.", 3, { memoria: 1, fiuto: 1 }, 210),
  estintore: D("corpo", "Vecchio estintore", "Rosso, stagno, sicuro di sé.", 6, { presa: 2 }, 300, { dry: true }),
  valigia: D("corpo", "Valigetta di cartone", "È stata a Trieste e ci tiene a farlo sapere.", 2, { quiete: 2, garbo: 1 }, 220),
  distributore: D("corpo", "Mezzo distributore", "Dà il resto, qualche volta in lire.", 8, { presa: 4, passo: -1 }, 460),
  boa: D("corpo", "Boa di segnalazione", "Galleggia per principio.", 5, { quiete: 1, fiuto: 1, garbo: 1 }, 480, { dry: true }),
  ruote: D("gambe", "Rotelle da carrello", "Una gira per conto suo, come in tutti i carrelli.", 1, { passo: 2, quiete: -1 }, 70),
  molle: D("gambe", "Molle da materasso", "Cammina a frasi brevi.", 1, { passo: 1 }, 190, { jump: true }),
  cingoli: D("gambe", "Cingoli giocattolo", "Lenti, ma non ditelo a loro.", 4, { passo: 1, presa: 3 }, 280),
  pattini: D("gambe", "Pattini a rotelle", "Bianchi, numero 34. Una volta sapevano ballare.", 2, { passo: 4, quiete: -1 }, 340),
  scarpe: D("gambe", "Scarpe da tennis", "Ci ha messo i lacci da solo. Doppio nodo.", 1, { passo: 2, quiete: 2 }, 330),
  treppiede: D("gambe", "Treppiede", "Tre gambe: non cade, medita.", 2, { passo: 1, fiuto: 2, quiete: 1 }, 260),
  ragno: D("gambe", "Zampe da granchio", "Sei. Di fianco è velocissimo, in avanti ci pensa.", 3, { passo: 3, presa: 1 }, 460, { jump: true }),
  binario: D("gambe", "Carrello da trenino", "Va dritto come chi ha avuto un orario.", 3, { passo: 3, memoria: 1 }, 400),
  forchette: D("braccia", "Due forchette", "A tavola è un signore.", 1, { presa: 1, garbo: 1 }, 40),
  pinze: D("braccia", "Pinze da elettricista", "Isolate fino a mille volt, dice lui.", 2, { presa: 3 }, 180),
  guanti: D("braccia", "Guanti da forno", "Prendono piano. Salutano benissimo.", 1, { presa: 1, garbo: 2, quiete: 1 }, 200),
  chele: D("braccia", "Chele da luna park", "Afferrano sempre il peluche sbagliato.", 3, { presa: 3, garbo: 1 }, 260),
  ombrello: D("braccia", "Un ombrello", "Si apre nei momenti giusti, circa.", 1, { garbo: 1, quiete: 1, presa: 1 }, 240, { dry: true }),
  pala: D("braccia", "Paletta da camino", "Sposta. Non chiede.", 4, { presa: 4, garbo: -1 }, 330),
  calamita: D("braccia", "Calamita", "Le viti gli vogliono bene.", 3, { presa: 2, fiuto: 2 }, 390),
  marionetta: D("braccia", "Mani di marionetta", "Gesti da opera, dita da pianista.", 1, { presa: 2, garbo: 3 }, 440),
  bottoni: D("occhi", "Due bottoni", "Spaiati. Uno vede lontano.", 0, { fiuto: 1, garbo: 1 }, 30),
  diapositive: D("occhi", "Lenti da proiettore", "Guarda, e un poco illumina.", 1, { fiuto: 3 }, 220),
  spie: D("occhi", "Spie verdi", "Se diventano rosse, chiedetegli come sta.", 0, { fiuto: 1, memoria: 1 }, 150),
  binocolino: D("occhi", "Binocolo da teatro", "Vede bene la terza fila.", 1, { fiuto: 3, garbo: 1 }, 300),
  occhiali: D("occhi", "Occhiali da lettura", "Tenuti insieme con il nastro. Legge le etichette.", 0, { fiuto: 2, memoria: 1 }, 260),
  fanale: D("occhi", "Fanale di bicicletta", "Uno solo, ma convinto.", 1, { fiuto: 3, quiete: -1, presa: 1 }, 240),
  gatto: D("occhi", "Catarifrangenti", "Di notte sembra un gatto. Di giorno anche.", 0, { fiuto: 2, quiete: 2 }, 360),
  periscopio: D("occhi", "Periscopio", "Guarda dietro l'angolo prima di girarlo.", 2, { fiuto: 5 }, 540),
  campanello: D("voce", "Campanello", "Un trillo per sì, due per no, tre per tutto il resto.", 0, { garbo: 1 }, 40),
  citofono: D("voce", "Citofono", "Risponde «chi è?» anche a chi conosce.", 1, { garbo: 1, memoria: 1 }, 140),
  armonica: D("voce", "Armonica a bocca", "Quando è contento si sente dal pianerottolo.", 0, { garbo: 3 }, 240),
  cicalino: D("voce", "Cicalino", "Dice poco. Lo dice acuto.", 0, { fiuto: 1 }, 90),
  altoparlante: D("voce", "Altoparlante da stadio", "Ha una voce sola, e la usa.", 3, { garbo: 1, presa: 2, quiete: -2 }, 230),
  carillon: D("voce", "Carillon", "Otto note, una storta.", 1, { garbo: 2, quiete: 1 }, 320),
  segreteria: D("voce", "Segreteria telefonica", "Lascia parlare gli altri, poi fa bip.", 1, { memoria: 2, garbo: 1 }, 350),
  silenzio: D("voce", "Cartoncini scritti a mano", "Ne ha nove. Il più usato è «GRAZIE».", 0, { quiete: 3, garbo: 1 }, 380),
  stilo: D("pila", "Otto stilo", "Tenute con l'elastico. L'elastico è nuovo.", 1, {}, 60, { juice: 30 }),
  trattore: D("pila", "Batteria da trattore", "Potrebbe accendere un paese piccolo.", 7, { presa: 1 }, 260, { juice: 54 }),
  dinamo: D("pila", "Dinamo", "Più cammina, più ha voglia di camminare.", 2, { passo: 1 }, 240, { juice: 36 }),
  limoni: D("pila", "Cinque limoni", "Funziona davvero. Profuma anche.", 2, { garbo: 2 }, 150, { juice: 28 }),
  solare: D("pila", "Pannellino solare", "Di notte vive di ricordi.", 1, { quiete: 1 }, 320, { juice: 38 }),
  carica: D("pila", "Chiave a molla", "Bisogna caricarlo la mattina, e dirgli buongiorno.", 2, { garbo: 1, memoria: 1 }, 280, { juice: 34 }),
  furgoncino: D("pila", "Batteria del latte", "Veniva da un furgoncino elettrico che non faceva rumore.", 5, { quiete: 2 }, 420, { juice: 48 }),
  polo: D("pila", "Cella di un satellite", "Non risulta che sia mai scesa. Eppure.", 2, { memoria: 2, fiuto: 1 }, 680, { juice: 56 }),
} satisfies Record<string, PartDef>;
export type PartId = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as PartId[];
export const partOf = (id: PartId): PartDef => PARTS[id];
export const partsIn = (s: SlotId) => PART_IDS.filter((k) => PARTS[k].slot === s);
export const isPart = (x: unknown): x is PartId => typeof x === "string" && Object.hasOwn(PARTS, x);

/** Da uno a cinque: quanto è buono un esemplare. */
export type Grade = 1 | 2 | 3 | 4 | 5;
export const GRADES: Record<Grade, { label: string; color: string; odds: number }> = { 1: { label: "malconcio", color: "#8a92a8", odds: 0.3 }, 2: { label: "onesto", color: "#c8d0e0", odds: 0.36 }, 3: { label: "ben tenuto", color: "#5aff9a", odds: 0.22 }, 4: { label: "da collezione", color: "#5ac8ff", odds: 0.09 }, 5: { label: "unico", color: "#ffd23d", odds: 0.03 } };
export const COATS = { latta: ["Latta", "#b8c0cc"], ruggine: ["Ruggine", "#b06038"], menta: ["Menta", "#6ac8a0"], crema: ["Crema", "#e8d8a8"], pompieri: ["Rosso pompieri", "#d8483a"], cielo: ["Cielo", "#5a9ae0"], senape: ["Senape", "#d8a83a"], lilla: ["Lilla", "#a88ad8"], bosco: ["Bosco", "#4a8450"], notte: ["Notte", "#3a4470"], pesca: ["Pesca", "#f0a084"], perla: ["Perla", "#e4e8f4"] } as const satisfies Record<string, readonly [string, string]>;
export type CoatId = keyof typeof COATS;
export const COAT_IDS = Object.keys(COATS) as CoatId[];
export const isCoat = (x: unknown): x is CoatId => typeof x === "string" && Object.hasOwn(COATS, x);

// ------------------------------------------------------------------ i difetti
export type QuirkId = "zoppo" | "giravolta" | "singhiozzo" | "timido" | "incantato" | "canterino" | "sonno" | "gazza" | "vertigini" | "cocciuto" | "goloso" | "nostalgico";
/** Ogni difetto costa qualcosa e dà qualcosa: aggiustarlo toglie tutti e due. */
export const QUIRKS: Record<QuirkId, { label: string; note: string; perk: string; s: Partial<Stats>; juice?: number }> = {
  zoppo: { label: "Zoppica", note: "Ogni sei passi avanti, uno lo perde.", perk: "Si è abituato a camminare piano: quiete +2", s: { quiete: 2 } },
  giravolta: { label: "Fa le giravolte", note: "Una volta su quattro, girando a destra, si gira del tutto.", perk: "È sempre in movimento: passo +2", s: { passo: 2 } },
  singhiozzo: { label: "Ha il singhiozzo", note: "Ogni nove mosse, un passo in più che nessuno ha chiesto.", perk: "Avanza sempre un po' di carica: +8", s: {}, juice: 8 },
  timido: { label: "È timido", note: "Se vede qualcuno si ferma e dimentica il resto dei comandi.", perk: "Quando non vuole farsi vedere ci riesce: quiete +3", s: { quiete: 3 } },
  incantato: { label: "Si incanta", note: "Davanti a una cosa nuova si ferma a guardarla.", perk: "Guarda davvero: fiuto +2", s: { fiuto: 2 } },
  canterino: { label: "Canticchia", note: "Ogni undici mosse fischietta, e chi è vicino si volta.", perk: "È intonato: garbo +3", s: { garbo: 3 } },
  sonno: { label: "Si appisola", note: "Un gruppo di comandi su quattro comincia con uno sbadiglio.", perk: "Sogna molto: memoria +1", s: { memoria: 1 } },
  gazza: { label: "Raccoglie tutto", note: "Prende da solo quello che calpesta, e il peso si sente.", perk: "Le mani non le tiene mai ferme: presa +1", s: { presa: 1 } },
  vertigini: { label: "Ha le vertigini", note: "Saltare gli costa il doppio.", perk: "Ben piantato per terra: presa +2", s: { presa: 2 } },
  cocciuto: { label: "È cocciuto", note: "Se sbatte contro un muro ci riprova, e perde una mossa.", perk: "Sul ring è un pregio: presa +2", s: { presa: 2 } },
  goloso: { label: "Consuma troppo", note: "Ogni dodici mosse la carica scende di due.", perk: "È pieno di energia: passo +1, garbo +1", s: { passo: 1, garbo: 1 } },
  nostalgico: { label: "Ha nostalgia", note: "Ogni otto passi si gira a guardare da dove è venuto.", perk: "Si ricorda la strada: memoria +1, garbo +1", s: { memoria: 1, garbo: 1 } },
};
export const QUIRK_IDS = Object.keys(QUIRKS) as QuirkId[];
/** Quanto costa farglielo passare, al banco. */
export const CURE_CR = 220;

/** Un esemplare. `from`: da dove viene, `worn`: quanto è consumato (0 nuovo, 100 rotto). */
export type Piece = { id: string; part: PartId; grade: Grade; coat: CoatId; from: string; quirk: QuirkId | null; known: boolean; worn: number };
export type Body = Partial<Record<SlotId, Piece>>;
export const pieceName = (p: Piece) => PARTS[p.part].label;
export const priceOf = (p: Piece) => Math.max(10, Math.round((PARTS[p.part].cost * [0, 0.3, 0.5, 0.8, 1.5, 3][p.grade]! * (1 - p.worn / 200)) / 5) * 5);
export const fixCost = (p: Piece) => Math.round((p.worn * (12 + PARTS[p.part].cost * 0.12) * (0.7 + p.grade * 0.15)) / 100 / 5) * 5;
/** Un pezzo rotto non dà niente finché non si aggiusta. */
export function pieceStats(p: Piece): Partial<Stats> {
  const out: Partial<Stats> = {}, d = PARTS[p.part] as PartDef, k = p.worn >= 100 ? 0 : p.worn >= 60 ? 0.6 : 1;
  for (const id of STAT_IDS) { const b = d.s[id] ?? 0, n = b > 0 ? (b + (p.grade - 2) * 0.5) * k : b, q = p.quirk ? (QUIRKS[p.quirk].s[id] ?? 0) : 0; if (n + q) out[id] = n + q; }
  return out;
}
export type Specs = Stats & { weight: number; juice: number; over: number; slots: number; dry: boolean; jump: boolean; quirks: QuirkId[] };
/** Le gambe portano fino a nove chili, e altri due per ogni punto di presa: il resto si paga in passo. */
export function specsOf(b: Body): Specs {
  const l = SLOT_IDS.map((k) => b[k]).filter((x): x is Piece => Boolean(x)), t: Stats = { passo: 2, presa: 2, fiuto: 2, quiete: 3, memoria: 2, garbo: 2 };
  let weight = 0, juice = 10; const quirks: QuirkId[] = [];
  for (const p of l) { const s = pieceStats(p), d = PARTS[p.part] as PartDef; for (const k of STAT_IDS) t[k] += s[k] ?? 0; weight += d.w; if (d.juice && p.worn < 100) juice += Math.round(d.juice * (0.84 + p.grade * 0.08) * (p.worn >= 60 ? 0.75 : 1)); if (p.quirk) { quirks.push(p.quirk); juice += QUIRKS[p.quirk].juice ?? 0; } }
  const over = Math.max(0, weight - 9 - Math.floor(t.presa * 0.8));
  t.passo -= over * 0.5;
  for (const k of STAT_IDS) t[k] = Math.round(clamp(t[k], 0, 12));
  const good = (f: (d: PartDef) => boolean) => l.some((p) => f(PARTS[p.part]) && p.worn < 100);
  return { ...t, weight, juice: Math.round(juice + t.passo * 2), over, slots: clamp(3 + Math.floor(t.memoria / 2), 3, 8), dry: good((d) => Boolean(d.dry)), jump: good((d) => Boolean(d.jump)), quirks };
}
export const complete = (b: Body) => SLOT_IDS.every((k) => b[k]);

// ------------------------------------------------------------------ il carattere
export type AxisId = "curioso" | "ciarliero" | "testardo" | "tenero";
/** Quattro corde, da −10 a +10. */
export const AXES: Record<AxisId, { less: string; more: string }> = { curioso: { less: "prudente", more: "curioso" }, ciarliero: { less: "di poche parole", more: "chiacchierone" }, testardo: { less: "accomodante", more: "testardo" }, tenero: { less: "spigoloso", more: "tenero" } };
export const AXIS_IDS = Object.keys(AXES) as AxisId[];
export type Temper = Record<AxisId, number>;
const TYPES: Record<string, string> = {
  "++++": "un capitano in vestaglia", "+++-": "un avvocato delle cause perse", "++-+": "un cugino in gita", "++--": "un inviato speciale", "+-++": "un gatto con le mani", "+-+-": "un cercatore d'oro", "+--+": "un bambino alla finestra", "+---": "un ladro gentiluomo",
  "-+++": "una zia con un piano", "-++-": "un sindacalista", "-+-+": "un portinaio d'altri tempi", "-+--": "un critico teatrale", "--++": "un cane da guardia che legge", "--+-": "un vecchio marinaio", "---+": "una coperta con le ruote", "----": "un orologiaio",
};
/** Che tipo è, in due parole: finché non sbilancia, si sta ancora facendo. */
export const typeOf = (t: Temper) => (AXIS_IDS.every((k) => Math.abs(t[k]) < 3) ? "ancora nuovo di zecca" : TYPES[AXIS_IDS.map((k) => (t[k] >= 0 ? "+" : "-")).join("")]!);
export const TYPE_NAMES = Object.values(TYPES);
/** Quanto vi conoscete. */
export const BONDS = [[0, "Vi state studiando"], [10, "Vi salutate"], [25, "Vi capite"], [45, "Vi fidate"], [70, "Siete in due"], [100, "Di famiglia"]] as const;
export const bondOf = (n: number) => BONDS.reduce((q, [k], i) => (n >= k ? i : q), 0);
export const TALKS_DAY = 3;

// ------------------------------------------------------------------ i posti da esplorare
export const MW = 13;
export const MH = 9;
export type PlaceId = "condotti" | "cantina" | "fabbrica" | "discarica" | "museo" | "metro" | "serra" | "archivio" | "nave" | "magazzini";
export type PlaceDef = { label: string; note: string; /** 0 facile, 2 difficile */ hard: 0 | 1 | 2; tile: Partial<Record<Tile, number>>; ronde: number; lucide: number; loot: [number, number]; guard: string };
export type Tile = "muro" | "suolo" | "acqua" | "buco" | "scossa" | "nastro" | "porta" | "leva" | "presa";
export const PLACES: Record<PlaceId, PlaceDef> = {
  cantina: { label: "La cantina del palazzo", note: "Biciclette, vino, un presepe del 1974. Buio, ma di famiglia.", hard: 0, tile: { acqua: 4, presa: 1 }, ronde: 0, lucide: 0, loot: [3, 4], guard: "" },
  condotti: { label: "I condotti dell'aria", note: "Stretti, sonori, pieni di correnti. Sotto, qualcuno lavora.", hard: 1, tile: { nastro: 7, buco: 3, presa: 1 }, ronde: 1, lucide: 0, loot: [3, 5], guard: "il manutentore" },
  discarica: { label: "Il campo dei rottami", note: "Un frigorifero, una giostra, trecento tastiere. E un signore che passa con la torcia.", hard: 0, tile: { buco: 3, acqua: 3 }, ronde: 1, lucide: 0, loot: [4, 6], guard: "il signore con la torcia" },
  fabbrica: { label: "La fabbrica di giocattoli chiusa", note: "I nastri si accendono ancora da soli. Nessuno ha detto loro che è finita.", hard: 1, tile: { nastro: 10, scossa: 4, leva: 1, presa: 1 }, ronde: 0, lucide: 2, loot: [4, 6], guard: "" },
  museo: { label: "Il museo della tecnica, di notte", note: "I tuoi antenati, dietro un cordone. Il custode fa il giro ogni quarto d'ora.", hard: 2, tile: { scossa: 5, leva: 1 }, ronde: 2, lucide: 1, loot: [3, 5], guard: "il custode" },
  metro: { label: "La stazione mai aperta", note: "Tutto finito, tranne i treni. I tabelloni aspettano ancora.", hard: 1, tile: { buco: 6, scossa: 4, presa: 2 }, ronde: 1, lucide: 0, loot: [4, 5], guard: "la guardia giurata" },
  serra: { label: "La serra comunale", note: "Umida, calda, educata. Gli irrigatori hanno i loro orari.", hard: 0, tile: { acqua: 9, presa: 1 }, ronde: 1, lucide: 0, loot: [3, 5], guard: "chi innaffia" },
  archivio: { label: "L'archivio allagato", note: "Tre piani di pratiche, uno di acqua. Qualcuno lucida ancora i pavimenti.", hard: 2, tile: { acqua: 10, scossa: 3, leva: 1, presa: 1 }, ronde: 1, lucide: 1, loot: [4, 6], guard: "l'archivista" },
  nave: { label: "Il traghetto in disarmo", note: "Fermo dal 2004, ma dondola lo stesso.", hard: 2, tile: { acqua: 6, buco: 4, nastro: 4, leva: 1, presa: 1 }, ronde: 1, lucide: 0, loot: [4, 6], guard: "il guardiano del molo" },
  magazzini: { label: "I grandi magazzini vuoti", note: "Quattro piani di scaffali. L'ascensore, a volte, si apre da solo.", hard: 2, tile: { nastro: 6, scossa: 4, leva: 1, presa: 1 }, ronde: 1, lucide: 2, loot: [4, 6], guard: "la vigilanza" },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export type Dir = 0 | 1 | 2 | 3;
export const cell = (x: number, y: number) => y * MW + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH;
export type LootKind = "pezzo" | "cimelio" | "biglietto" | "memoria";
export type Loot = { c: number; kind: LootKind; /** un numero che il server trasforma in una cosa */ k: number };
export type Foe = { kind: "ronda" | "lucida"; x: number; y: number; d: Dir; /** voltato verso un rumore, fino a quando */ busy: number };
export type Plan = { place: PlaceId; seed: number; tiles: Tile[]; dirs: Record<number, Dir>; start: number; loot: Loot[]; foes: Foe[]; /** la cosa per cui si è venuti */ goal: number };

/** Un posto dal suo seme: corridoi con molti giri, poi gli intoppi, mai sulla strada che serve per uscire. */
export function planOf(place: PlaceId, seed: number): Plan {
  for (let n = 0; ; n += 1) { const p = draft(place, seed + n * 7919); if (p) return { ...p, seed }; }
}
function draft(place: PlaceId, seed: number): Plan | null {
  const P = PLACES[place], r = rngOf(seed), T: Tile[] = Array<Tile>(MW * MH).fill("muro"), dirs: Record<number, Dir> = {};
  const pick = <X>(l: X[]) => l[Math.floor(r() * l.length)]!;
  // un labirinto sulle caselle dispari, poi si buttano giù dei muri
  const seen = new Set<number>([cell(1, 1)]), stack: [number, number][] = [[1, 1]]; T[cell(1, 1)] = "suolo";
  while (stack.length) { const [x, y] = stack.at(-1)!, l = ([0, 1, 2, 3] as Dir[]).filter((d) => inside(x + DX[d] * 2, y + DY[d] * 2) && !seen.has(cell(x + DX[d] * 2, y + DY[d] * 2))); if (!l.length) { stack.pop(); continue; } const d = pick(l), nx = x + DX[d] * 2, ny = y + DY[d] * 2; T[cell(x + DX[d], y + DY[d])] = "suolo", (T[cell(nx, ny)] = "suolo"), seen.add(cell(nx, ny)), stack.push([nx, ny]); }
  for (let y = 1; y < MH - 1; y += 1) for (let x = 1; x < MW - 1; x += 1) if (T[cell(x, y)] === "muro" && (x % 2 !== y % 2 ? r() < 0.4 : x % 2 === 0 && y % 2 === 0 && r() < 0.16)) T[cell(x, y)] = "suolo";
  const rooms = place === "nave" || place === "magazzini" || place === "museo" ? 2 : 1;
  for (let i = 0; i < rooms; i += 1) { const x0 = 1 + Math.floor(r() * (MW - 5)), y0 = 1 + Math.floor(r() * (MH - 4)); for (let y = y0; y < y0 + 2 && y < MH - 1; y += 1) for (let x = x0; x < x0 + 3 && x < MW - 1; x += 1) T[cell(x, y)] = "suolo"; }
  const start = cell(1, pick([1, 3, 5, 7]));
  const free = () => T.map((t, i) => (t === "suolo" && i !== start ? i : -1)).filter((i) => i >= 0);
  const far = dist(T, start), l0 = free().filter((c) => far[c]! >= 0);
  if (l0.length < 34) return null;
  const goals = l0.filter((c) => far[c]! >= 9 + P.hard && far[c]! <= 13 + P.hard);
  if (!goals.length) return null;
  const goal = pick(goals), way = new Set(pathOf(T, start, goal, far)), used = new Set<number>([start, goal]);
  const spare = (ok: (c: number) => boolean = () => true) => { const l = l0.filter((c) => !used.has(c) && !way.has(c) && Math.abs(c % MW - (start % MW)) + Math.abs(Math.floor(c / MW) - Math.floor(start / MW)) > 1 && ok(c)); return l.length ? pick(l) : -1; };
  // una leva apre una porta che chiude un giro in più: mai la strada buona
  if (P.tile.leva) { const c = spare((q) => { const x = q % MW, y = Math.floor(q / MW); return (T[cell(x - 1, y)] === "muro" && T[cell(x + 1, y)] === "muro") || (T[cell(x, y - 1)] === "muro" && T[cell(x, y + 1)] === "muro"); }), k = spare((q) => q !== c); if (c >= 0 && k >= 0) (T[c] = "porta"), (T[k] = "leva"), used.add(c), used.add(k); }
  for (const t of ["acqua", "buco", "scossa", "nastro", "presa"] as const) for (let i = 0; i < (P.tile[t] ?? 0); i += 1) { const c = spare(); if (c < 0) break; T[c] = t, used.add(c); if (t === "nastro") { const x = c % MW, y = Math.floor(c / MW), l = ([0, 1, 2, 3] as Dir[]).filter((d) => T[cell(x + DX[d], y + DY[d])] !== "muro"); dirs[c] = l.length ? pick(l) : 0; } }
  const loot: Loot[] = [{ c: goal, kind: "pezzo", k: Math.floor(r() * 1e6) }], n = P.loot[0] + Math.floor(r() * (P.loot[1] - P.loot[0] + 1));
  for (let i = 1; i < n; i += 1) { const l = l0.filter((c) => !used.has(c) && far[c]! >= 3 && (T[c] === "suolo" || T[c] === "acqua")); if (!l.length) break; const c = pick(l), z = r(); used.add(c), loot.push({ c, kind: z < 0.3 ? "pezzo" : z < 0.72 ? "cimelio" : z < 0.9 ? "biglietto" : "memoria", k: Math.floor(r() * 1e6) }); }
  const foes: Foe[] = [];
  for (let i = 0; i < P.ronde + P.lucide; i += 1) { const l = l0.filter((c) => T[c] === "suolo" && far[c]! >= 6 && !foes.some((f) => cell(f.x, f.y) === c)); if (!l.length) break; const c = pick(l), x = c % MW, y = Math.floor(c / MW), ds = ([0, 1, 2, 3] as Dir[]).filter((d) => walk(T, x + DX[d], y + DY[d])); if (ds.length) foes.push({ kind: i < P.ronde ? "ronda" : "lucida", x, y, d: pick(ds), busy: 0 }); }
  return { place, seed, tiles: T, dirs, start, loot, foes, goal };
}
const walk = (T: Tile[], x: number, y: number) => inside(x, y) && !["muro", "buco", "porta", "leva"].includes(T[cell(x, y)]!);
/** I passi da un punto a tutti gli altri, senza salti né nuotate. */
export function dist(T: Tile[], from: number): number[] {
  const out = Array<number>(T.length).fill(-1), q = [from]; out[from] = 0;
  for (let i = 0; i < q.length; i += 1) { const c = q[i]!, x = c % MW, y = Math.floor(c / MW); for (const d of [0, 1, 2, 3] as const) { const nx = x + DX[d], ny = y + DY[d], k = cell(nx, ny); if (walk(T, nx, ny) && out[k] === -1) out[k] = out[c]! + 1, q.push(k); } }
  return out;
}
function pathOf(T: Tile[], a: number, b: number, far: number[]): number[] {
  const out = [b]; let c = b;
  while (c !== a) { const x = c % MW, y = Math.floor(c / MW), d = ([0, 1, 2, 3] as const).find((q) => walk(T, x + DX[q], y + DY[q]) && far[cell(x + DX[q], y + DY[q])] === far[c]! - 1); if (d === undefined) break; c = cell(x + DX[d], y + DY[d]), out.push(c); }
  return out;
}

// ------------------------------------------------------------------ i comandi
export type Cmd = "avanti" | "indietro" | "sinistra" | "destra" | "salta" | "prendi" | "ascolta" | "fischia";
export const CMDS: Record<Cmd, { label: string; sign: string; cost: number; note: string }> = {
  avanti: { label: "Dritto", sign: "▲", cost: 1, note: "un passo dove guarda" },
  sinistra: { label: "Sinistra", sign: "◀", cost: 0, note: "si gira, resta dov'è" },
  destra: { label: "Destra", sign: "▶", cost: 0, note: "si gira, resta dov'è" },
  indietro: { label: "Indietro", sign: "▼", cost: 1, note: "un passo senza voltarsi" },
  prendi: { label: "Prendi", sign: "✋", cost: 0, note: "raccoglie, tira la leva davanti, si attacca alla presa" },
  salta: { label: "Salta", sign: "⤴", cost: 2, note: "due caselle in avanti: servono gambe adatte" },
  ascolta: { label: "Ascolta", sign: "◎", cost: 1, note: "scopre tutto intorno, anche dietro i muri" },
  fischia: { label: "Fischia", sign: "♪", cost: 1, note: "chi fa la ronda si volta da quella parte" },
};
export const CMD_IDS = Object.keys(CMDS) as Cmd[];
export type Ev = "muro" | "acqua" | "caduta" | "scossa" | "urto" | "visto" | "preso" | "leva" | "carica" | "salto" | "niente" | "difetto" | "sentito" | "fischio" | "fuori" | "spento" | "cacciato" | "rotto" | "nastro" | "timido" | "incantato";
/** Una mossa già fatta: dov'era il robot, dov'erano gli altri, che cosa è successo. */
export type Frame = { x: number; y: number; d: Dir; e: number; foes: Foe[]; ev: Ev[]; cmd: Cmd | null };
export type RunEnd = "fuori" | "spento" | "cacciato" | "rotto" | "richiamato";
export type Run = { plan: Plan; x: number; y: number; d: Dir; e: number; e0: number; /** ammaccature, fino a 100 */ hurt: number; alarm: number; t: number; seen: number[]; got: number[]; open: boolean; plugs: number[]; foes: Foe[]; n: Partial<Record<QuirkId | "avanti" | "gruppi" | "destra" | "passi", number>>; known: QuirkId[]; end: RunEnd | null; batches: number; cmds: number; met: boolean };
export const ALARM_MAX = 3;
export const newRun = (plan: Plan, s: Specs): Run => { const x = plan.start % MW, y = Math.floor(plan.start / MW), r: Run = { plan, x, y, d: 1, e: s.juice, e0: s.juice, hurt: 0, alarm: 0, t: 0, seen: [], got: [], open: false, plugs: [], foes: plan.foes.map((f) => ({ ...f })), n: {}, known: [], end: null, batches: 0, cmds: 0, met: false }; look(r, s); return r; };
export const tileAt = (r: Pick<Run, "plan" | "open">, x: number, y: number): Tile => { const t = inside(x, y) ? r.plan.tiles[cell(x, y)]! : "muro"; return t === "porta" && r.open ? "suolo" : t; };
/** La scossa va e viene: tre mosse sì, tre no, ognuna con il suo tempo. */
export const live = (c: number, t: number) => (t + c * 2) % 6 < 3;
export const eyesOf = (s: Specs) => 2 + Math.floor(s.fiuto / 3);
/** Da quanto lontano lo vede chi fa la ronda. */
export const spotOf = (s: Specs) => Math.max(1, 4 - Math.floor(s.quiete / 3));
const clearLine = (r: Run, x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let i = 1; i < n; i += 1) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); if ((x !== x1 || y !== y1) && ["muro", "porta"].includes(tileAt(r, x, y))) return false; } return true; };
export const sees = (r: Run, s: Specs, x: number, y: number) => { const k = eyesOf(s), dx = x - r.x, dy = y - r.y, ahead = dx * DX[r.d] + dy * DY[r.d]; return Math.hypot(dx, dy) <= (ahead >= 0 ? k + 0.5 : 1.5) && clearLine(r, r.x, r.y, x, y); };
function look(r: Run, s: Specs, all = 0): number { let fresh = 0; const set = new Set(r.seen); for (let y = 0; y < MH; y += 1) for (let x = 0; x < MW; x += 1) if (!set.has(cell(x, y)) && (all ? Math.hypot(x - r.x, y - r.y) <= all : sees(r, s, x, y))) { set.add(cell(x, y)); if (r.plan.loot.some((l) => l.c === cell(x, y))) fresh += 1; } r.seen = [...set]; return fresh; }
const tick = (r: Run, k: keyof Run["n"]) => (r.n[k] = (r.n[k] ?? 0) + 1);

/** Un gruppo di comandi, dal primo all'ultimo: cambia `r` e restituisce le mosse, una per una. */
export function runBatch(r: Run, cmds: Cmd[], s: Specs): Frame[] {
  const out: Frame[] = [], has = (q: QuirkId) => s.quirks.includes(q), learn = (q: QuirkId) => { if (!r.known.includes(q)) r.known.push(q); };
  const list = cmds.slice(0, s.slots); tick(r, "gruppi"), (r.batches += 1);
  if (has("sonno") && r.n.gruppi! % 4 === 0) (list[0] = "ascolta"), learn("sonno");
  for (const cmd of list) {
    if (r.end) break;
    const ev: Ev[] = []; r.t += 1, (r.cmds += 1);
    const spend = (n: number) => { r.e = Math.max(0, r.e - n); };
    /** Un passo in una direzione, con quello che si trova. */
    const step = (d: Dir, far = 1) => {
      const x = r.x + DX[d] * far, y = r.y + DY[d] * far, t = tileAt(r, x, y);
      if (t === "muro" || t === "porta" || t === "leva") { ev.push("muro"); if (has("cocciuto")) (r.t += 1), learn("cocciuto"), ev.push("difetto"); return false; }
      if (r.foes.some((f) => f.x === x && f.y === y)) { ev.push("urto"), (r.hurt += 6); return false; }
      if (t === "buco") { ev.push("caduta"), (r.hurt += 14), spend(2); return false; }
      r.x = x, (r.y = y);
      if (t === "acqua" && !s.dry) ev.push("acqua"), (r.hurt += 7);
      if (has("gazza")) grab(true);
      return true;
    };
    const grab = (own = false) => {
      const l = r.plan.loot.findIndex((q, i) => q.c === cell(r.x, r.y) && !r.got.includes(i));
      if (l >= 0) { r.got.push(l), ev.push("preso"); if (own) learn("gazza"), ev.push("difetto"), spend(1); return true; }
      if (own) return false;
      const ax = r.x + DX[r.d], ay = r.y + DY[r.d], t = tileAt(r, ax, ay), h = tileAt(r, r.x, r.y);
      if (t === "leva" && !r.open) return (r.open = true), ev.push("leva"), true;
      if (h === "presa" && !r.plugs.includes(cell(r.x, r.y))) return r.plugs.push(cell(r.x, r.y)), (r.e = Math.min(r.e0, r.e + 16)), ev.push("carica"), true;
      return ev.push("niente"), false;
    };
    spend(cmd === "salta" && has("vertigini") ? 4 : CMDS[cmd].cost);
    if (cmd === "salta" && has("vertigini")) learn("vertigini");
    if (cmd === "avanti") {
      if (has("zoppo") && tick(r, "zoppo") % 6 === 0) learn("zoppo"), ev.push("difetto"); else step(r.d);
      if (has("nostalgico") && tick(r, "nostalgico") % 8 === 0) (r.d = ((r.d + 2) % 4) as Dir), learn("nostalgico"), ev.push("difetto");
    } else if (cmd === "indietro") step(((r.d + 2) % 4) as Dir);
    else if (cmd === "sinistra") r.d = ((r.d + 3) % 4) as Dir;
    else if (cmd === "destra") { const twist = has("giravolta") && tick(r, "destra") % 4 === 0; if (twist) learn("giravolta"), ev.push("difetto"); r.d = ((r.d + (twist ? 2 : 1)) % 4) as Dir; }
    else if (cmd === "salta") { const mid = tileAt(r, r.x + DX[r.d], r.y + DY[r.d]); if (!s.jump) ev.push("niente"); else if (["muro", "porta", "leva"].includes(mid)) ev.push("muro"); else if (step(r.d, 2)) ev.push("salto"); }
    else if (cmd === "prendi") grab();
    else if (cmd === "ascolta") look(r, s, 4.5), ev.push("sentito");
    else hush(r, 5, ev);
    if (has("singhiozzo") && tick(r, "singhiozzo") % 9 === 0) learn("singhiozzo"), ev.push("difetto"), step(r.d);
    if (has("canterino") && tick(r, "canterino") % 11 === 0) learn("canterino"), ev.push("difetto"), hush(r, 4, ev);
    if (has("goloso") && tick(r, "goloso") % 12 === 0) learn("goloso"), spend(2);
    const here = tileAt(r, r.x, r.y);
    if (here === "nastro") { const d = r.plan.dirs[cell(r.x, r.y)] ?? 0, x = r.x + DX[d], y = r.y + DY[d]; if (walk(r.plan.tiles, x, y) && !r.foes.some((f) => f.x === x && f.y === y)) (r.x = x), (r.y = y), ev.push("nastro"); }
    if (here === "scossa" && live(cell(r.x, r.y), r.t)) ev.push("scossa"), (r.hurt += 12);
    move(r, s, ev);
    const met = r.foes.some((f) => f.kind === "ronda" && sees(r, s, f.x, f.y)), fresh = look(r, s);
    r.hurt = Math.min(100, r.hurt);
    if (r.hurt >= 100) (r.end = "rotto"), ev.push("rotto");
    else if (r.alarm >= ALARM_MAX) (r.end = "cacciato"), ev.push("cacciato");
    else if (cell(r.x, r.y) === r.plan.start && r.got.length) (r.end = "fuori"), ev.push("fuori");
    else if (r.e <= 0) (r.end = "spento"), ev.push("spento");
    // chi è timido, o si incanta, dimentica quello che stava facendo
    const stop = has("timido") && met && !r.met ? "timido" : has("incantato") && fresh > 0 ? "incantato" : null;
    r.met = met;
    if (stop && !r.end) ev.push(stop), learn(stop);
    out.push({ x: r.x, y: r.y, d: r.d, e: r.e, foes: r.foes.map((f) => ({ ...f })), ev, cmd });
    if (stop) break;
  }
  return out;
}
/** Un fischio: chi è di ronda lì vicino si volta, e per un poco guarda da quella parte. */
function hush(r: Run, far: number, ev: Ev[]) { ev.push("fischio"); for (const f of r.foes) if (f.kind === "ronda" && Math.hypot(f.x - r.x, f.y - r.y) <= far + 1) (f.d = (Math.abs(r.x - f.x) > Math.abs(r.y - f.y) ? (r.x > f.x ? 1 : 3) : r.y > f.y ? 2 : 0) as Dir), (f.busy = r.t + 4); }
function move(r: Run, s: Specs, ev: Ev[]) {
  for (const [i, f] of r.foes.entries()) {
    const z = rngOf(r.plan.seed * 31 + r.t * 131 + i * 7)();
    // la ronda cammina una mossa sì e una no; la lucidatrice sempre, dritta, finché non trova un muro
    if (f.busy > r.t || (f.kind === "ronda" && r.t % 2)) { /* fermo */ } else {
      const ok = (d: Dir) => walk(r.plan.tiles, f.x + DX[d], f.y + DY[d]) && !r.foes.some((o) => o !== f && o.x === f.x + DX[d] && o.y === f.y + DY[d]);
      const side = ([1, 3] as const).map((k) => ((f.d + k) % 4) as Dir).filter(ok);
      if (!ok(f.d)) f.d = side.length ? side[Math.floor(z * side.length)]! : (((f.d + 2) % 4) as Dir); else if (f.kind === "ronda" && side.length && z < 0.22) f.d = side[Math.floor(z * 100) % side.length]!;
      if (ok(f.d)) { const x = f.x + DX[f.d], y = f.y + DY[f.d]; if (x === r.x && y === r.y) { ev.push("urto"), (r.hurt += f.kind === "lucida" ? 10 : 4); if (f.kind === "ronda") (r.alarm += 1), ev.push("visto"); f.d = ((f.d + 2) % 4) as Dir; } else (f.x = x), (f.y = y); }
    }
    if (f.kind === "ronda") { const dx = r.x - f.x, dy = r.y - f.y, ahead = dx * DX[f.d] + dy * DY[f.d], side = Math.abs(dx * DY[f.d]) + Math.abs(dy * DX[f.d]); if (ahead > 0 && side <= ahead * 0.5 && ahead <= spotOf(s) && clearLine(r, f.x, f.y, r.x, r.y) && f.busy <= r.t) (r.alarm += 1), ev.push("visto"), (f.busy = r.t + 5); }
  }
}
export const isCmds = (x: unknown): x is Cmd[] => Array.isArray(x) && x.length > 0 && x.length <= 8 && x.every((c) => typeof c === "string" && Object.hasOwn(CMDS, c));
/** Chi gioca da solo per misurare: va verso la cosa conosciuta più vicina, poi torna a casa. */
export function botCmds(r: Run, s: Specs): Cmd[] {
  const T = r.plan.tiles.map((t, i) => (t === "porta" && r.open ? "suolo" : t === "acqua" && !s.dry ? "buco" : t === "scossa" || t === "nastro" ? "buco" : t)), me = cell(r.x, r.y), from = dist(T, me), home = from[r.plan.start]!, left = r.plan.loot.map((l, i) => ({ l, i })).filter((q) => !r.got.includes(q.i) && from[q.l.c]! >= 0).sort((a, b) => from[a.l.c]! - from[b.l.c]!)[0];
  if (left?.l.c === me) return ["prendi"];
  const back = r.got.length > 0 && (!left || r.e < (from[left.l.c]! + dist(T, left.l.c)[r.plan.start]!) * 1.15 + 3 || r.hurt > 60), goal = back || !left ? r.plan.start : left.l.c;
  if (from[goal]! < 0 || (home === 0 && goal === r.plan.start)) return ["ascolta"];
  const way = pathOf(T, me, goal, from).reverse().slice(1), out: Cmd[] = []; let d: number = r.d, c = me;
  for (const n of way) { const w = n - c === 1 ? 1 : n - c === -1 ? 3 : n > c ? 2 : 0, k = (w - d + 4) % 4; if (k === 1) out.push("destra"); else if (k === 3) out.push("sinistra"); else if (k === 2) out.push("destra", "destra"); out.push("avanti"), (d = w), (c = n); if (out.length >= s.slots) break; }
  return out.slice(0, s.slots);
}

// ------------------------------------------------------------------ il ring
export type Move = "spinta" | "parata" | "finta" | "aggancio" | "carica" | "respiro";
export const MOVES: Record<Move, { label: string; note: string; beats: string }> = {
  spinta: { label: "Spinta", note: "Lo manda indietro.", beats: "passa sull'aggancio, si ferma sulla parata, cade nella finta" },
  aggancio: { label: "Aggancio", note: "Lo afferra e lo sbilancia.", beats: "passa sulla parata e sulla finta, perde contro la spinta" },
  parata: { label: "Parata", note: "Si pianta e incassa.", beats: "ferma la spinta, cede all'aggancio" },
  finta: { label: "Finta", note: "Si sposta all'ultimo.", beats: "fa cadere chi spinge, non incanta chi aggancia" },
  carica: { label: "Rincorsa", note: "La prossima spinta vale doppio.", beats: "ma intanto è scoperto" },
  respiro: { label: "Respiro", note: "Ritrova un po' di equilibrio.", beats: "ma intanto è scoperto" },
};
export const MOVE_IDS = Object.keys(MOVES) as Move[];
export const RING = 9;
export const ROUNDS = 7;
export const HAND = 3;
export type Side = { pos: number; bal: number; max: number; wind: boolean };
export type Blow = { a: Move; b: Move; /** chi ha avuto la meglio */ win: "a" | "b" | null; A: Side; B: Side; say: string };
export type Bout = { a: Side; b: Side; round: number; end: "a" | "b" | "pari" | null; how: "ring" | "terra" | "punti" | null; log: Blow[] };
export type Fighter = Pick<Specs, "passo" | "presa" | "weight" | "quiete" | "memoria">;
const side = (f: Fighter, pos: number): Side => { const max = 8 + Math.min(5, Math.floor(f.weight / 4)); return { pos, bal: max, max, wind: false }; };
export const newBout = (a: Fighter, b: Fighter): Bout => ({ a: side(a, 3), b: side(b, 5), round: 0, end: null, how: null, log: [] });
const power = (f: Fighter, s: Side) => f.presa + f.weight / 4 + (s.wind ? 5 : 0);
/** Una mossa contro una mossa. Il robot «a» guarda a destra, «b» a sinistra. */
export function blow(q: Bout, ma: Move, mb: Move, fa: Fighter, fb: Fighter): Blow {
  const { a, b } = q; let win: Blow["win"] = null, say = "studio";
  const shove = (to: "a" | "b", n: number) => { const s = to === "a" ? a : b, o = to === "a" ? b : a, dir = to === "a" ? -1 : 1; s.pos += dir * n, (o.pos += dir * Math.max(0, n - (Math.abs(s.pos - o.pos) > 2 ? 0 : 1))); };
  const hit = (to: "a" | "b", n: number) => { const s = to === "a" ? a : b; s.bal = Math.max(0, s.bal - n); };
  const duel = (x: Move, y: Move, me: "a" | "b") => {
    const him = me === "a" ? "b" : "a", F = me === "a" ? fa : fb, H = me === "a" ? fb : fa, S = me === "a" ? a : b, O = me === "a" ? b : a, big = power(F, S) - H.weight / 5 - H.presa / 3;
    if (x === "spinta" && (y === "aggancio" || y === "carica" || y === "respiro")) return shove(him, S.wind || big > 5 ? 2 : 1), hit(him, 2), (win = me), (say = S.wind ? "travolto" : "spinto"), true;
    if (x === "finta" && y === "spinta") return hit(him, O.wind ? 5 : 3), (win = me), (say = "vuoto"), true;
    if (x === "aggancio" && (y === "parata" || y === "finta" || y === "carica" || y === "respiro")) return hit(him, 2 + (F.presa > H.presa ? 1 : 0)), y === "parata" ? shove(him, 1) : undefined, (win = me), (say = "agganciato"), true;
    if (x === "parata" && y === "spinta") { if (O.wind) return shove(me, 1), hit(me, 1), (win = him), (say = "sfondata"), true; return hit(him, 2), (win = me), (say = "parata"), true; }
    return false;
  };
  if (ma === "spinta" && mb === "spinta") { const d = power(fa, a) - power(fb, b) + (fa.passo - fb.passo) * 0.3; if (Math.abs(d) < 0.6) say = "muso"; else { win = d > 0 ? "a" : "b"; shove(win === "a" ? "b" : "a", 1), hit(win === "a" ? "b" : "a", 1), (say = "forza"); } }
  else if (ma === "aggancio" && mb === "aggancio") { const d = fa.presa - fb.presa; if (d) (win = d > 0 ? "a" : "b"), hit(win === "a" ? "b" : "a", 1), (say = "braccio"); else say = "muso"; }
  else if (!duel(ma, mb, "a")) duel(mb, ma, "b");
  for (const [s, m] of [[a, ma], [b, mb]] as const) { if (m === "respiro") s.bal = Math.min(s.max, s.bal + 2); s.wind = m === "carica" ? true : m === "spinta" ? false : s.wind; }
  const r: Blow = { a: ma, b: mb, win, A: { ...a }, B: { ...b }, say }; q.log.push(r);
  const out = (s: Side) => s.pos < 0 || s.pos >= RING;
  if (out(a) || out(b)) (q.end = out(a) && out(b) ? "pari" : out(a) ? "b" : "a"), (q.how = "ring");
  else if (!a.bal || !b.bal) (q.end = !a.bal && !b.bal ? "pari" : !a.bal ? "b" : "a"), (q.how = "terra");
  return r;
}
export function round(q: Bout, ha: Move[], hb: Move[], fa: Fighter, fb: Fighter): Blow[] {
  const out: Blow[] = []; q.round += 1;
  for (let i = 0; i < HAND && !q.end; i += 1) out.push(blow(q, ha[i]!, hb[i]!, fa, fb));
  if (!q.end && q.round >= ROUNDS) { const d = q.a.bal / q.a.max - q.b.bal / q.b.max + (q.a.pos + q.b.pos - (RING - 1)) * 0.12; (q.end = Math.abs(d) < 0.05 ? "pari" : d > 0 ? "a" : "b"), (q.how = "punti"); }
  return out;
}
export const isHand = (x: unknown): x is Move[] => Array.isArray(x) && x.length === HAND && x.every((m) => typeof m === "string" && Object.hasOwn(MOVES, m));
export type StyleId = "ariete" | "muro" | "ballerino" | "granchio" | "teatrante" | "geometra" | "nervoso" | "specchio";
/** Come combatte: chi guarda bene lo capisce, e si regola. */
export const STYLES: Record<StyleId, { label: string; note: string; w: Partial<Record<Move, number>> }> = {
  ariete: { label: "L'ariete", note: "Rincorsa, spinta. Rincorsa, spinta.", w: { spinta: 5, carica: 3, aggancio: 1 } },
  muro: { label: "Il muro", note: "Aspetta che ti stanchi tu.", w: { parata: 5, respiro: 1, spinta: 2, aggancio: 1 } },
  ballerino: { label: "Il ballerino", note: "Non è mai dove lo cerchi.", w: { finta: 5, spinta: 2, respiro: 1 } },
  granchio: { label: "Il granchio", note: "Se ti prende non ti lascia.", w: { aggancio: 5, parata: 2, spinta: 1 } },
  teatrante: { label: "Il teatrante", note: "Comincia ogni ripresa con un gesto grandioso.", w: { carica: 2, finta: 3, aggancio: 2, spinta: 2 } },
  geometra: { label: "Il geometra", note: "Ripete sempre la stessa figura. Quasi sempre.", w: { spinta: 1, parata: 1, finta: 1, aggancio: 1 } },
  nervoso: { label: "Il nervoso", note: "Se ha perso l'ultimo scambio, spinge.", w: { spinta: 3, finta: 2, aggancio: 2, parata: 1 } },
  specchio: { label: "Lo specchio", note: "Rifà quello che hai fatto tu.", w: { spinta: 1, parata: 1, aggancio: 1, finta: 1 } },
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];
/** La mano dell'avversario, decisa prima di vedere la tua. */
export function handOf(st: StyleId, q: Bout, seed: number, me: "a" | "b" = "b"): Move[] {
  const r = rngOf(seed * 97 + q.round * 13 + 5), w = STYLES[st].w, sum = Object.values(w).reduce((n, x) => n + x, 0), S = q[me], any = (): Move => { let z = r() * sum; for (const [k, n] of Object.entries(w) as [Move, number][]) if ((z -= n) <= 0) return k; return "spinta"; }, out = Array.from({ length: HAND }, any), last = q.log.slice(-HAND).map((b) => (me === "b" ? b.a : b.b)), lost = q.log.at(-1)?.win === (me === "b" ? "a" : "b");
  if (st === "geometra") { const f = rngOf(seed)(), sets: Move[][] = [["parata", "aggancio", "spinta"], ["finta", "spinta", "aggancio"], ["aggancio", "finta", "parata"], ["carica", "spinta", "finta"]], k = sets[Math.floor(f * sets.length)]!; for (let i = 0; i < HAND; i += 1) if (r() < 0.86) out[i] = k[i]!; }
  if (st === "specchio" && last.length === HAND) for (let i = 0; i < HAND; i += 1) if (r() < 0.8) out[i] = last[i]!;
  if (st === "nervoso" && lost) out[0] = "spinta";
  if (st === "teatrante" && r() < 0.75) out[0] = "carica", (out[1] = r() < 0.6 ? "spinta" : "finta");
  if (st === "ariete" && out[0] === "carica") out[1] = "spinta";
  if (S.bal <= 3 && r() < 0.5) out[Math.floor(r() * HAND)] = "respiro";
  return out;
}
/** Quante mosse dell'avversario si intuiscono, guardandolo bene. */
export const readsOf = (s: Specs) => (s.fiuto >= 9 ? 2 : s.fiuto >= 4 ? 1 : 0);

// ------------------------------------------------------------------ le uscite lunghe
export type ErrandId = "guardia" | "vedetta" | "cassonetti" | "visita" | "consegne" | "passeggiata";
export type ErrandDef = { label: string; note: string; stat: StatId; hours: readonly number[]; cr: number; piece: number; tempers: Partial<Temper>; wear: number };
export const ERRANDS: Record<ErrandId, ErrandDef> = {
  guardia: { label: "Fare la guardia", note: "Resta in casa, davanti al gateway. Se qualcuno prova a entrare, si ricorda chi è.", stat: "fiuto", hours: [2, 8, 16], cr: 0, piece: 0, tempers: { testardo: 1 }, wear: 1 },
  vedetta: { label: "Stare di vedetta", note: "Si mette davanti a una sede e guarda. Torna con una dritta su come si entra.", stat: "quiete", hours: [1, 4], cr: 0, piece: 0.05, tempers: { ciarliero: -1 }, wear: 2 },
  cassonetti: { label: "Cercare pezzi", note: "Mercatini, cassonetti, cantine aperte. Qualcosa porta sempre a casa.", stat: "presa", hours: [1, 4, 8], cr: 10, piece: 0.55, tempers: { curioso: 1 }, wear: 4 },
  visita: { label: "Andare a trovare qualcuno", note: "Fa compagnia a qualcuno della città. Al ritorno ne sai di più anche tu.", stat: "garbo", hours: [1, 3], cr: 0, piece: 0.08, tempers: { tenero: 1 }, wear: 1 },
  consegne: { label: "Fare consegne", note: "Pacchetti piccoli, mance piccole. Le fa sul serio.", stat: "passo", hours: [1, 4, 8], cr: 55, piece: 0.06, tempers: { testardo: -1 }, wear: 4 },
  passeggiata: { label: "Andare a spasso", note: "Senza motivo. È quella da cui torna con più cose da dire.", stat: "memoria", hours: [1, 3], cr: 0, piece: 0.12, tempers: { ciarliero: 1 }, wear: 2 },
};
export const ERRAND_IDS = Object.keys(ERRANDS) as ErrandId[];
/** Quante possibilità ha che vada bene: conta la dote giusta, e che non sia mezzo rotto. */
export const oddsOf = (s: Specs, e: ErrandId, bond: number) => clamp(0.42 + s[ERRANDS[e].stat] * 0.055 + bond * 0.0015 - s.over * 0.03, 0.25, 0.96);

// ------------------------------------------------------------------ la lega
export const LEAGUE = 11;
export const BOUTS_DAY = 4;
export const RUNS_DAY = 4;
export const MEMS = 12;
export type Rival = { id: string; name: string; owner: string; face: Face | null; city: string; style: StyleId; body: Body; specs: Specs; pts: number; /** è di un altro giocatore */ real: boolean; beaten: boolean };
export type Shape = { body: Partial<Record<SlotId, [PartId, CoatId, Grade]>>; mood: Mood };
export type Mood = "sereno" | "contento" | "stanco" | "ammaccato" | "assorto" | "via";
export const MOODS: Record<Mood, string> = { sereno: "tranquillo", contento: "contento", stanco: "stanco", ammaccato: "ammaccato", assorto: "assorto", via: "fuori" };
export const shapeOf = (b: Body, mood: Mood): Shape => ({ body: Object.fromEntries(SLOT_IDS.filter((k) => b[k]).map((k) => [k, [b[k]!.part, b[k]!.coat, b[k]!.grade]])) as Shape["body"], mood });

// ------------------------------------------------------------------ quello che riporta
/** I cimeli: non servono a niente, e li tiene in fila sulla mensola. */
export const RELICS = [
  "Un fischietto da capostazione", "Una biglia con dentro un'onda", "La chiave di un pianoforte", "Un soldatino senza fucile", "Mezza cartolina da Ostenda", "Un ditale d'argento", "Il tappo di una bottiglia di gazzosa", "Una torre degli scacchi", "Un orecchino spaiato", "Un biglietto del tram, mai timbrato",
  "Una moneta con il buco", "La targhetta «Direzione»", "Un pennino", "Una lampadina blu", "Il numero 7 di una porta", "Un guscio di lumaca", "Un gettone da autoscontro", "Una musicassetta senza titolo", "Il manico di una tazza", "Una stella di latta",
  "Un metro da sarta che finisce a 87", "La figurina di un portiere", "Un campanellino da gatto", "Un'armonica con tre note", "Un cucchiaino della nave", "Una bussola che segna ovest", "Un bottone da ammiraglio", "Il fiocco di una scatola di cioccolatini", "Un dado con due sei", "Una foto di gruppo, tutti di spalle",
  "Una rotella di liquirizia, pietrificata", "Il coperchio di un carillon", "Una medaglia per il secondo posto", "Un segnalibro con su scritto «qui»", "Una trottola che non cade subito", "Il becco di un'anatra di gomma", "Una lente rossa", "Un sasso che sembra un sasso", "La spilla di un club che non esiste", "Una clessidra ferma a metà",
] as const;
/** I biglietti trovati in giro, scritti da qualcuno per qualcun altro. */
export const NOTES = [
  "«Torno alle cinque. Se leggi questo alle sei, aspettami lo stesso.»", "«Non aprire. Se hai già aperto, richiudi piano.»", "«Latte, pile, coraggio.»", "«Il terzo gradino scricchiola. Usalo per avvertirmi.»", "«Ti ho lasciato l'ombrello. Il temporale lo trovi da te.»", "«A chi trova il guanto: ho l'altro.»",
  "«La combinazione è il compleanno di Rosa. Chi è Rosa?»", "«Promemoria: smettere di scrivere promemoria.»", "«Il pesce sta bene, ha cambiato colore, non fare domande.»", "«Spegnere tutto, tranne quella piccola in fondo.»", "«Avevi ragione tu. Lo scrivo qui perché qui non ci viene nessuno.»", "«Se senti cantare, è il tubo. Se il tubo smette, corri.»",
  "«Signor direttore, mi dimetto da domani. Domani: ci ho ripensato.»", "«Qui sotto fa caldo d'inverno. Non ditelo agli altri.»", "«Ho contato i passi: 212. Al ritorno 209. Tre me li hanno rubati.»", "«Per il turno di notte: la caffettiera è viva, trattala bene.»", "«Scala C. Ultimo piano. Suona due volte e poi canta.»", "«Questo muro era una porta. Era anche una bella porta.»",
  "«Se vedi la bambina con il cappello di carta, dille che qui è tutto pronto.»", "«Vietato l'accesso. Entrare piano.»",
] as const;

// ------------------------------------------------------------------ quello che si vede
export type RobTalk = { id: string; says: string; opts: string[] };
export type Outing = { kind: ErrandId; from: number; until: number; to: string | null; hours: number };
export type RunSeen = Omit<Run, "plan" | "foes" | "n"> & { place: PlaceId; seed: number; start: number; tiles: (Tile | null)[]; dirs: Record<number, Dir>; loot: { c: number; kind: LootKind; got: boolean }[]; foes: Foe[]; slots: number; job: string };
export type RingSeen = { bout: Bout; rival: Rival; tells: (Move | null)[]; friendly: boolean };
export type RobView = {
  now: number; credits: number; handle: string; city: string; hour: number; w: string; aboard: boolean;
  open: boolean; name: string; born: number; body: Body; specs: Specs; bag: Piece[]; coats: CoatId[]; temper: Temper; type: string; bond: number; mood: Mood; charge: number; full: number;
  talk: RobTalk | null; talks: number; places: { id: PlaceId; seed: number; done: boolean }[]; runs: number; run: RunSeen | null; bouts: number; ring: RingSeen | null; league: Rival[]; pts: number; rank: number; week: { until: number; last: number | null };
  out: Outing | null; report: Report | null; mems: number[]; memText: string[]; tale: "cerca" | "pronto" | "fatto"; diary: { at: number; text: string }[]; notes: string[]; relics: number[]; seen: PartId[]; quirks: QuirkId[]; book: Record<string, number>; friends: { name: string; owner: string; shape: Shape; type: string; bond: number }[];
};
export type Report = { kind: ErrandId; ok: boolean; lines: string[]; gains: string[]; piece: Piece | null; at: number };
/** I tre modi di chiudere la storia di Tredici. */
export const TALE_WAYS = [["porta", "Accompagnalo alla cartoleria"], ["lettera", "Falle scrivere una lettera da lui"], ["tredici", "Chiedigli chi vuole essere"]] as const;
export type RobReply = { /** un biglietto o un ricordo portato a casa */ note?: string; says: string; gains: string[]; bad?: boolean; view: RobView; frames?: Frame[]; blows?: Blow[]; piece?: Piece | null; end?: string };
export type RobPulse = { open: boolean; back: boolean; talk: boolean; run: boolean; name: string } | null;
