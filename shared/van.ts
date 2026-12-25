// Il furgone: otto modelli con il loro carattere, l'interno a caselle da allestire, la vernice e le insegne, le strade fra le città,
// i lavori, le veglie. In fondo la guida: la stessa simulazione gira sullo schermo e sul server, che riceve solo i tasti.
import type { Face, StreetRow, Weather } from "./crowd.ts";
import { LINES, span, type Land } from "./travel.ts";

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const rngOf = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------ i modelli
export type ModelId = "pagnotta" | "calabrone" | "lumaca" | "sorbetto" | "espresso" | "sirena" | "stambecco" | "silenzio";
/** vmax in km/h; grip e brake intorno a 1; tank in litri (o in tacche, per chi va a corrente); cells: le caselle dentro; hush: quanto passa inosservato, 1 = normale, meno è meglio. */
export type ModelDef = { label: string; since: number; note: string; perk: string; vmax: number; acc: number; grip: number; brake: number; tank: number; thirst: number; cells: number; hush: number; tough: number; cost: number; paint: Paint; pieces: [ModId, ModId]; pattern: PatternId; volt?: boolean };
export const MODELS: Record<ModelId, ModelDef> = {
  pagnotta: { label: "Pagnotta", since: 1968, note: "Lamiera ondulata, fari tondi, trent'anni di consegne all'alba. Nei giorni umidi sa ancora di pane.", perk: "Il profumo mette tutti di buonumore: chi bussa si fida più facilmente.", vmax: 104, acc: 1, grip: 0.96, brake: 0.95, tank: 46, thirst: 1, cells: 8, hush: 0.92, tough: 1, cost: 0, pieces: ["forno", "cesta"], pattern: "ondulato", paint: { body: "crema", trim: "ruggine", pattern: "duetoni", wheels: "tappi" } },
  calabrone: { label: "Calabrone", since: 1974, note: "Tre ruote, un manubrio al posto del volante e un ronzio che si sente da due isolati.", perk: "Si infila dovunque: nelle veglie dà nell'occhio molto meno.", vmax: 82, acc: 1.25, grip: 1.2, brake: 1.1, tank: 20, thirst: 0.55, cells: 5, hush: 0.7, tough: 0.7, cost: 900, pieces: ["cassone", "ventolina"], pattern: "vespa", paint: { body: "sole", trim: "notte", pattern: "vespa", wheels: "ferro" } },
  lumaca: { label: "Lumaca", since: 1971, note: "Il camper di chi doveva fermarsi una settimana. Il tetto si alza, le tendine sono originali.", perk: "Dentro si sta come a casa: nelle veglie la calma è molta di più.", vmax: 92, acc: 0.8, grip: 0.9, brake: 0.85, tank: 58, thirst: 1.1, cells: 11, hush: 1, tough: 0.95, cost: 2200, pieces: ["amaca", "tendalino"], pattern: "margherite", paint: { body: "menta", trim: "crema", pattern: "margherite", wheels: "bianche" } },
  sorbetto: { label: "Sorbetto", since: 1983, note: "Un camioncino dei gelati con il cono gigante sul tetto e una musichetta che nessuno ha mai saputo spegnere.", perk: "La gente si avvicina da sola: per strada si vedono più persone, ma bussano più spesso.", vmax: 96, acc: 0.9, grip: 0.98, brake: 1, tank: 44, thirst: 1, cells: 9, hush: 1.25, tough: 0.95, cost: 2600, pieces: ["carillon", "cono"], pattern: "zucchero", paint: { body: "rosa", trim: "panna", pattern: "zucchero", wheels: "gomma" } },
  espresso: { label: "Espresso 9", since: 1986, note: "Ex posta celere. Il contachilometri ha fatto il giro due volte, e lo dice a tutti.", perk: "Chi spedisce si fida del marchio: i trasporti pagano un quarto in più.", vmax: 138, acc: 1.15, grip: 1.02, brake: 1.05, tank: 52, thirst: 1.05, cells: 10, hush: 0.9, tough: 1, cost: 3400, pieces: ["smistatore", "timbro"], pattern: "bustine", paint: { body: "blu", trim: "sole", pattern: "bustine", wheels: "ferro" } },
  sirena: { label: "Sirena", since: 1989, note: "Un'ambulanza in pensione. Ha cambiato colore, vita e proprietario, ma ai semafori scalpita.", perk: "Il clacson è ancora la sirena: davanti si spostano tutti, anche chi arriva di fronte.", vmax: 148, acc: 1.3, grip: 1.05, brake: 1.15, tank: 60, thirst: 1.35, cells: 10, hush: 1.05, tough: 1.1, cost: 4600, pieces: ["barella", "ossigeno"], pattern: "soccorso", paint: { body: "bianco", trim: "rosso", pattern: "soccorso", wheels: "ferro" } },
  stambecco: { label: "Stambecco", since: 1979, note: "Quattro ruote motrici, una scaletta e un verricello. Le strade le considera un suggerimento.", perk: "Buche, neve e bordo strada non gli fanno quasi niente.", vmax: 112, acc: 1.05, grip: 1.15, brake: 1.05, tank: 74, thirst: 1.4, cells: 9, hush: 1.05, tough: 1.7, cost: 4200, pieces: ["verricello", "tenda"], pattern: "mimetica", paint: { body: "oliva", trim: "sabbia", pattern: "mimetica", wheels: "tassello" } },
  silenzio: { label: "Silenzio", since: 2036, note: "Un prototipo elettrico mai messo in vendita. Quando parte, l'unico rumore è chi si accorge che è partito.", perk: "Non fa rumore e ha corrente da regalare: batterie più grandi e meno attenzione.", vmax: 142, acc: 1.45, grip: 1.1, brake: 1.2, tank: 40, thirst: 0.8, cells: 10, hush: 0.76, tough: 0.9, cost: 6400, pieces: ["specchio", "nucleo"], pattern: "circuito", volt: true, paint: { body: "ghiaccio", trim: "ciano", pattern: "circuito", wheels: "disco" } },
};
export const MODEL_IDS = Object.keys(MODELS) as ModelId[];

// ------------------------------------------------------------------ l'interno
export type ModId =
  | "periscopio" | "tele" | "monitor" | "scanner" | "bobine" | "parabola" | "batteria" | "pannello" | "branda" | "fornello" | "frigo" | "camera" | "banco" | "parete" | "poltrone" | "tendina" | "costumi" | "piante" | "libreria" | "giradischi" | "stufetta" | "gatto"
  | "forno" | "cesta" | "cassone" | "ventolina" | "amaca" | "tendalino" | "carillon" | "cono" | "smistatore" | "timbro" | "barella" | "ossigeno" | "verricello" | "tenda" | "specchio" | "nucleo";
export type StatId = "occhio" | "orecchio" | "scatto" | "calma" | "corrente" | "conforto" | "attrezzi" | "coperta";
export const STATS: Record<StatId, { label: string; note: string; color: string }> = {
  occhio: { label: "Occhio", note: "riconoscere chi passa", color: "#7ef9ff" }, orecchio: { label: "Orecchio", note: "sentire che cosa si dice", color: "#c07aff" }, scatto: { label: "Scatto", note: "fotografare senza farsi vedere", color: "#ffcc33" }, calma: { label: "Calma", note: "restare fermi a lungo", color: "#7affb0" },
  corrente: { label: "Corrente", note: "tenere accesi gli strumenti", color: "#ffb42a" }, conforto: { label: "Conforto", note: "chi viaggia con te arriva contento", color: "#ff9ac8" }, attrezzi: { label: "Attrezzi", note: "riparare da sé, spendendo meno", color: "#ff8a5c" }, coperta: { label: "Copertura", note: "sembrare quello che non si è", color: "#a0c86a" },
};
export const STAT_IDS = Object.keys(STATS) as StatId[];
export type ModDef = { label: string; note: string; w: 1 | 2; cost: number; eff: Partial<Record<StatId, number>>; only?: ModelId };
const M = (label: string, note: string, w: 1 | 2, cost: number, eff: ModDef["eff"], only?: ModelId): ModDef => ({ label, note, w, cost, eff, ...(only ? { only } : {}) });
export const MODS: Record<ModId, ModDef> = {
  periscopio: M("Periscopio", "Da fuori è una presa d'aria. Da dentro, la strada intera.", 1, 260, { occhio: 2 }),
  tele: M("Teleobiettivo", "Lungo come un braccio, montato su una testa d'ottone.", 1, 320, { scatto: 2 }),
  monitor: M("Parete di schermi", "Sei schermi piccoli, uno sempre in ritardo.", 2, 520, { occhio: 2, scatto: 1, corrente: -1 }),
  scanner: M("Ricevitore", "Gira da solo finché trova qualcuno che parla.", 1, 300, { orecchio: 2 }),
  bobine: M("Registratore a bobine", "Le voci restano, anche quando chi parlava è già a casa.", 1, 240, { orecchio: 1, coperta: 0, calma: 1 }),
  parabola: M("Parabola pieghevole", "Si apre dal tetto come un ombrello. Un ombrello molto curioso.", 1, 420, { orecchio: 3, coperta: -1 }),
  batteria: M("Batteria di scorta", "Pesa come una persona, e consola quasi uguale.", 1, 180, { corrente: 3 }),
  pannello: M("Pannello solare", "Di notte riposa. Di giorno, anche: però carica.", 1, 260, { corrente: 2, attrezzi: 1 }),
  branda: M("Branda", "Si abbassa dalla parete con un cigolio di rito.", 2, 200, { calma: 3, conforto: 1 }),
  fornello: M("Fornello e caffettiera", "Le veglie si misurano in tazze.", 1, 120, { calma: 2 }),
  frigo: M("Frigorifero", "Ronza in la bemolle. Dentro c'è sempre un limone.", 1, 210, { calma: 1, conforto: 2, corrente: -1 }),
  camera: M("Camera oscura", "Una luce rossa, tre vaschette e un filo con le mollette.", 2, 460, { scatto: 3 }),
  banco: M("Banco da lavoro", "Una morsa, una lampada, mille viti in barattoli di marmellata.", 2, 340, { attrezzi: 3 }),
  parete: M("Pannello degli attrezzi", "Ogni chiave ha la sua sagoma disegnata. Ne manca una da sempre.", 1, 150, { attrezzi: 2 }),
  poltrone: M("Due poltrone", "Vengono da un cinema. Una ha ancora il numero.", 2, 280, { conforto: 3 }),
  tendina: M("Tendine", "Chiuse, sembrano dire che non c'è nessuno.", 1, 90, { coperta: 1 }),
  costumi: M("Armadio dei costumi", "Un grembiule, una tuta, un berretto per ogni mestiere.", 1, 330, { coperta: 2 }),
  piante: M("Giardino pensile", "Felci in barattoli di latta. In curva ondeggiano insieme.", 1, 110, { calma: 1, conforto: 1 }),
  libreria: M("Libreria con l'elastico", "L'elastico serve in curva. I gialli stanno in basso.", 1, 130, { calma: 1, conforto: 1 }),
  giradischi: M("Giradischi molleggiato", "Salta solo sulle buche, e sempre sul ritornello.", 1, 240, { conforto: 3, corrente: -1 }),
  stufetta: M("Stufetta", "D'inverno tutti dicono di essere venuti per te.", 1, 140, { calma: 1, conforto: 1 }),
  gatto: M("Cuccia del gatto", "Il gatto è arrivato il giorno dopo. Nessuno l'ha chiamato.", 1, 190, { calma: 2, coperta: 1 }),
  forno: M("Il vecchio forno", "Si accende ancora. Dopo un'ora tutta la via ha fame.", 2, 380, { conforto: 2, coperta: 2 }, "pagnotta"),
  cesta: M("La cesta calda", "Un panino a chi bussa, e il discorso cambia.", 1, 220, { coperta: 2 }, "pagnotta"),
  cassone: M("Cassone ribaltabile", "Doppio fondo compreso, mai dichiarato.", 1, 180, { attrezzi: 1, coperta: 1 }, "calabrone"),
  ventolina: M("Girandola sul manubrio", "Gira, e nessuno guarda chi guida.", 1, 120, { coperta: 1, calma: 1 }, "calabrone"),
  amaca: M("Amaca", "Da parete a parete. Chi ci sale non scende più.", 2, 260, { calma: 4 }, "lumaca"),
  tendalino: M("Tendalino a righe", "Due sedie, un tavolino: da lontano è una vacanza.", 1, 240, { coperta: 2, conforto: 1 }, "lumaca"),
  carillon: M("La musichetta", "Sette note. Dopo la terza arriva qualcuno.", 1, 260, { occhio: 2, conforto: 1 }, "sorbetto"),
  cono: M("Il cono cavo", "Dentro il cono gigante c'è posto per un obiettivo.", 1, 380, { scatto: 3 }, "sorbetto"),
  smistatore: M("Casellario postale", "Sessanta caselle, e ogni pacco sa dove andare.", 1, 260, { attrezzi: 1, conforto: 1, coperta: 1 }, "espresso"),
  timbro: M("Timbro ufficiale", "Un colpo secco, e qualunque foglio diventa serio.", 1, 300, { coperta: 3 }, "espresso"),
  barella: M("Barella", "Comodissima, finché non ci si pensa.", 2, 280, { calma: 3, conforto: 2 }, "sirena"),
  ossigeno: M("Bombola d'aria buona", "Tre respiri e la strada torna larga.", 1, 260, { calma: 3 }, "sirena"),
  verricello: M("Verricello", "Tira fuori dai guai, purché ci sia un albero.", 1, 320, { attrezzi: 3 }, "stambecco"),
  tenda: M("Tenda sul tetto", "Dall'alto si vede tutta la strada, e nessuno guarda in alto.", 1, 360, { occhio: 2, calma: 1 }, "stambecco"),
  specchio: M("Vetri a specchio", "Chi si avvicina si pettina e se ne va.", 1, 480, { coperta: 3 }, "silenzio"),
  nucleo: M("Nucleo di riserva", "Una luce azzurra, calda come un gatto. Il gatto ha dato la sua approvazione.", 1, 520, { corrente: 5 }, "silenzio"),
};
export const MOD_IDS = Object.keys(MODS) as ModId[];
/** Chi sta bene accanto a chi: se due pezzi si toccano, uno dei due rende di più. */
export const PAIRS: { a: ModId; b: ModId; stat: StatId; note: string }[] = [
  { a: "periscopio", b: "monitor", stat: "occhio", note: "quello che si vede in alto finisce sugli schermi" },
  { a: "scanner", b: "bobine", stat: "orecchio", note: "si registra da solo appena qualcuno parla" },
  { a: "tele", b: "camera", stat: "scatto", note: "dallo scatto alla vaschetta in un passo" },
  { a: "pannello", b: "batteria", stat: "corrente", note: "il giorno finisce nella notte" },
  { a: "fornello", b: "branda", stat: "calma", note: "il caffè senza alzarsi" },
  { a: "banco", b: "parete", stat: "attrezzi", note: "la chiave giusta è sempre a portata di mano" },
  { a: "poltrone", b: "giradischi", stat: "conforto", note: "un cinema senza film" },
  { a: "piante", b: "libreria", stat: "calma", note: "un angolo che sembra una casa" },
  { a: "gatto", b: "stufetta", stat: "calma", note: "il gatto non si muove più, e nemmeno tu" },
  { a: "costumi", b: "tendina", stat: "coperta", note: "ci si cambia senza dare spettacolo" },
];
/** null: casella vuota; «=»: la seconda casella di un pezzo largo. */
export type Slot = ModId | "=" | null;
export const freeCells = (l: readonly Slot[]) => l.filter((x) => x === null).length;
export const fits = (l: readonly Slot[], i: number, id: ModId) => Number.isInteger(i) && i >= 0 && i + MODS[id].w <= l.length && l[i] === null && (MODS[id].w === 1 || l[i + 1] === null);
const seqOf = (l: readonly Slot[]) => { const out: { id: ModId; a: number; b: number }[] = []; l.forEach((x, i) => { if (x && x !== "=") out.push({ id: x, a: i, b: i + MODS[x].w - 1 }); }); return out; };
export function pairsIn(l: readonly Slot[]) {
  const s = seqOf(l);
  return PAIRS.filter((p) => s.some((x, i) => { const y = s[i + 1]; return y && y.a === x.b + 1 && ((x.id === p.a && y.id === p.b) || (x.id === p.b && y.id === p.a)); }));
}
export type Stats = Record<StatId, number>;
export function statsOf(l: readonly Slot[], model: ModelId): Stats {
  const s = Object.fromEntries(STAT_IDS.map((k) => [k, 0])) as Stats;
  for (const x of seqOf(l)) for (const [k, n] of Object.entries(MODS[x.id].eff)) s[k as StatId] += n;
  for (const p of pairsIn(l)) s[p.stat] += 1;
  if (model === "lumaca") s.calma += 3;
  if (model === "silenzio") s.corrente += 3;
  return s;
}

// ------------------------------------------------------------------ la vernice
export type Paint = { body: string; trim: string; pattern: PatternId; wheels: string };
export const COLORS: Record<string, { label: string; hex: string }> = {
  crema: { label: "Crema", hex: "#ecd9ae" }, bianco: { label: "Bianco", hex: "#e6ebf2" }, panna: { label: "Panna", hex: "#fff0dc" }, ghiaccio: { label: "Ghiaccio", hex: "#b8d4e8" }, grigio: { label: "Grigio fumo", hex: "#7e8798" }, notte: { label: "Notte", hex: "#23263c" },
  rosso: { label: "Rosso corsa", hex: "#c83038" }, ruggine: { label: "Ruggine", hex: "#a8542c" }, arancio: { label: "Arancio", hex: "#ec7a2c" }, sole: { label: "Sole", hex: "#f0bc30" }, sabbia: { label: "Sabbia", hex: "#c8a870" }, oliva: { label: "Oliva", hex: "#6a7440" },
  menta: { label: "Menta", hex: "#7ac8a4" }, bosco: { label: "Bosco", hex: "#2c6a4a" }, ciano: { label: "Ciano", hex: "#2cc0d0" }, blu: { label: "Blu posta", hex: "#2c58a8" }, viola: { label: "Viola", hex: "#7a4ab0" }, magenta: { label: "Magenta", hex: "#d83a94" }, rosa: { label: "Rosa confetto", hex: "#f0a0bc" }, cioccolato: { label: "Cioccolato", hex: "#5c3a2c" },
};
export type PatternId = "tinta" | "duetoni" | "striscia" | "fulmine" | "fiamme" | "onde" | "scacchi" | "pois" | "tramonto" | "stelle" | "patchwork" | "ondulato" | "vespa" | "margherite" | "zucchero" | "bustine" | "soccorso" | "mimetica" | "circuito";
export const PATTERNS: Record<PatternId, { label: string; cost: number; only?: ModelId }> = {
  tinta: { label: "Tinta unita", cost: 40 }, duetoni: { label: "Due toni", cost: 60 }, striscia: { label: "Tre strisce", cost: 60 }, fulmine: { label: "Fulmine", cost: 90 }, fiamme: { label: "Fiamme", cost: 120 }, onde: { label: "Onde", cost: 90 }, scacchi: { label: "Scacchi", cost: 90 }, pois: { label: "Pois", cost: 80 }, tramonto: { label: "Tramonto", cost: 140 }, stelle: { label: "Cielo stellato", cost: 140 }, patchwork: { label: "Rattoppi", cost: 70 },
  ondulato: { label: "Lamiera a vista", cost: 80, only: "pagnotta" }, vespa: { label: "Righe da vespa", cost: 80, only: "calabrone" }, margherite: { label: "Margherite", cost: 110, only: "lumaca" }, zucchero: { label: "Codette di zucchero", cost: 110, only: "sorbetto" }, bustine: { label: "Bordo da posta aerea", cost: 90, only: "espresso" }, soccorso: { label: "Fascia di soccorso", cost: 90, only: "sirena" }, mimetica: { label: "Mimetica", cost: 100, only: "stambecco" }, circuito: { label: "Piste luminose", cost: 160, only: "silenzio" },
};
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];
export const WHEELS: Record<string, { label: string; cost: number; grip: number }> = {
  tappi: { label: "Coppe cromate", cost: 60, grip: 1 }, ferro: { label: "Cerchi di ferro", cost: 40, grip: 1 }, bianche: { label: "Fianco bianco", cost: 90, grip: 0.98 }, gomma: { label: "Cerchi colorati", cost: 80, grip: 1 }, tassello: { label: "Tassellate", cost: 220, grip: 1.06 }, disco: { label: "Dischi pieni", cost: 260, grip: 1.04 },
};
export const isPaint = (p: unknown): p is Paint => { const q = p as Paint; return Boolean(q) && typeof q === "object" && [[COLORS, q.body], [COLORS, q.trim], [PATTERNS, q.pattern], [WHEELS, q.wheels]].every(([o, k]) => typeof k === "string" && Object.hasOwn(o as object, k)); };
export const paintCost = (a: Paint, b: Paint) => (a.body !== b.body ? 50 : 0) + (a.trim !== b.trim ? 30 : 0) + (a.pattern !== b.pattern ? PATTERNS[b.pattern].cost : 0) + (a.wheels !== b.wheels ? WHEELS[b.wheels]!.cost : 0);

// ------------------------------------------------------------------ dove ci si apposta, e con che insegna
export type SpotId = "piazza" | "mercato" | "stazione" | "porto" | "uffici" | "quartiere" | "locali" | "periferia";
/** folk: quanta gente; law: quante ronde; busy: le ore piene. */
export const SPOTS: Record<SpotId, { label: string; note: string; folk: number; law: number; busy: [number, number] }> = {
  piazza: { label: "La piazza", note: "Ci passano tutti, prima o poi.", folk: 1.2, law: 1.2, busy: [9, 21] },
  mercato: { label: "Il mercato", note: "Rumore, cassette, e mille voci da separare.", folk: 1.3, law: 0.8, busy: [6, 14] },
  stazione: { label: "Davanti alla stazione", note: "Chi parte ha fretta, chi arriva si guarda intorno.", folk: 1.2, law: 1.4, busy: [6, 22] },
  porto: { label: "Il porto e gli scambi", note: "Casse, gru, e gente che parla poco.", folk: 0.8, law: 0.9, busy: [4, 16] },
  uffici: { label: "Sotto gli uffici", note: "Vetri alti, badge al collo, pause contate.", folk: 1, law: 1.3, busy: [8, 19] },
  quartiere: { label: "Una via qualunque", note: "Panni stesi e finestre che sanno tutto.", folk: 0.9, law: 0.6, busy: [7, 22] },
  locali: { label: "La via dei locali", note: "Neon, musica, segreti detti troppo forte.", folk: 1.2, law: 1, busy: [18, 4] },
  periferia: { label: "Il piazzale in fondo", note: "Lampioni radi. Se un furgone sta fermo qui, c'è un motivo.", folk: 0.6, law: 0.5, busy: [20, 5] },
};
export const SPOT_IDS = Object.keys(SPOTS) as SpotId[];
export type SignId = "niente" | "pane" | "pacchi" | "fiori" | "idraulico" | "luce" | "televisori" | "zanzare" | "lavanderia" | "giornali" | "gelati" | "traslochi" | "orchestra" | "acquario" | "lampioni";
export const SIGNS: Record<SignId, { label: string; motto: string; color: string; cost: number; at: SpotId[]; hours: [number, number] }> = {
  niente: { label: "Nessuna insegna", motto: "", color: "#8a94b0", cost: 0, at: [], hours: [0, 24] },
  pane: { label: "Pane dell'alba", motto: "PANE", color: "#f0b860", cost: 0, at: ["mercato", "quartiere", "piazza"], hours: [3, 11] },
  pacchi: { label: "Pacchi Rapidi", motto: "PACCHI", color: "#d08a48", cost: 0, at: ["uffici", "stazione", "quartiere", "porto"], hours: [7, 20] },
  fiori: { label: "Fiori Ofelia", motto: "FIORI", color: "#ff8ab8", cost: 140, at: ["mercato", "piazza", "locali"], hours: [6, 21] },
  idraulico: { label: "Idraulica Goccia", motto: "TUBI", color: "#5ab8e8", cost: 160, at: ["quartiere", "uffici", "periferia"], hours: [6, 23] },
  luce: { label: "Elettricisti Volt", motto: "VOLT", color: "#ffd84a", cost: 160, at: ["uffici", "locali", "quartiere"], hours: [6, 24] },
  televisori: { label: "Assistenza Televisori", motto: "TV", color: "#9a8aff", cost: 180, at: ["quartiere", "piazza"], hours: [9, 22] },
  zanzare: { label: "Zanzare Addio", motto: "ZZZ", color: "#8ae05a", cost: 200, at: ["periferia", "porto", "mercato"], hours: [17, 6] },
  lavanderia: { label: "Lavanderia Bolla", motto: "BOLLA", color: "#a8e0ff", cost: 170, at: ["quartiere", "stazione", "uffici"], hours: [6, 20] },
  giornali: { label: "Distribuzione Giornali", motto: "NEWS", color: "#e8ecff", cost: 190, at: ["stazione", "piazza", "mercato"], hours: [2, 9] },
  gelati: { label: "Gelati Siberia", motto: "GELATI", color: "#7af0d8", cost: 180, at: ["piazza", "porto", "quartiere"], hours: [11, 24] },
  traslochi: { label: "Traslochi Senza Lacrime", motto: "CASA", color: "#ff9a5c", cost: 210, at: ["quartiere", "periferia", "uffici"], hours: [7, 21] },
  orchestra: { label: "Orchestra Cometa", motto: "MUSICA", color: "#ff6ad0", cost: 240, at: ["locali", "piazza", "stazione"], hours: [16, 5] },
  acquario: { label: "Acquari a Domicilio", motto: "PESCI", color: "#4ac8e0", cost: 260, at: ["uffici", "locali", "porto"], hours: [9, 23] },
  lampioni: { label: "Manutenzione Lampioni", motto: "LAMPIONI", color: "#ffc070", cost: 280, at: ["periferia", "piazza", "stazione", "porto"], hours: [18, 7] },
};
export const SIGN_IDS = Object.keys(SIGNS) as SignId[];
export const within = (h: number, [a, b]: readonly [number, number]) => (a <= b ? h >= a && h < b : h >= a || h < b);
/** Quanto torna quell'insegna in quel posto a quell'ora: 0 non torna, 1 può andare, 2 perfetta. */
export const fitOf = (sign: SignId, spot: SpotId, h: number): 0 | 1 | 2 => { if (sign === "niente") return 1; const n = Number(SIGNS[sign].at.includes(spot)) + Number(within(h, SIGNS[sign].hours)); return n as 0 | 1 | 2; };

// ------------------------------------------------------------------ le strade
export type Road = { id: string; a: string; b: string; ferry: boolean; name: string; lands: Land[] };
export const ROADS: Road[] = (() => {
  const seen = new Map<string, Road>();
  for (const l of LINES) l.legs.forEach((lands, i) => { const [a, b] = [l.stops[i]!, l.stops[i + 1]!]; const [x, y] = a < b ? [a, b] : [b, a]; const id = `${x}|${y}`; const old = seen.get(id); if (!old || (old.ferry && l.kind === "treno")) seen.set(id, { id, a, b, ferry: l.kind === "nave", name: l.name, lands }); });
  return [...seen.values()];
})();
export const roadsFrom = (city: string) => ROADS.filter((r) => r.a === city || r.b === city).map((r) => ({ road: r, to: r.a === city ? r.b : r.a, lands: r.a === city ? r.lands : [...r.lands].reverse() }));
type XY = { x: number; y: number };
export const kmOf = (a: XY, b: XY) => Math.round(span(a, b) * 125);
/** Litri per un tratto: conta la strada, e quanto beve il motore. */
export const litres = (km: number, m: ModelId) => Math.max(3, Math.round((5 + Math.min(34, km / 130)) * MODELS[m].thirst));
export const FUEL_CR = 2;
export const ferryCr = (km: number) => Math.round((40 + km * 0.03) / 5) * 5;
export const towCr = (km: number) => Math.round((60 + km * 0.05) / 5) * 5;
/** Se guida qualcun altro, o se si va piano: minuti veri. */
export const easyMs = (km: number, ferry: boolean) => Math.round((ferry ? 3 : 2.5) * 60_000 + Math.min(km, 9000) * (ferry ? 55 : 70));
export type PartId = "motore" | "gomme" | "freni";
export const PARTS: Record<PartId, { label: string; note: string; cr: number }> = { motore: { label: "Motore", note: "la velocità", cr: 2.2 }, gomme: { label: "Gomme", note: "la tenuta", cr: 1.6 }, freni: { label: "Freni", note: "le frenate", cr: 1.3 } };
export const PART_IDS = Object.keys(PARTS) as PartId[];
export const fixCr = (p: PartId, left: number, tools: number) => Math.round((100 - left) * PARTS[p].cr * (1 - Math.min(0.6, tools * 0.1)));

// ------------------------------------------------------------------ la guida
export const HZ = 20;
export const TRACK = 1500;
export const DRIVE_MAX = 125 * HZ;
/** I tasti, in un numero solo: 1 sinistra, 2 destra, 4 freno, 8 clacson. */
export type DriveInput = [number, number][];
export type ObjKind = "auto" | "camion" | "contro" | "buca" | "pozza" | "animale" | "cantiere" | "cartolina";
export type Obj = { s: number; x: number; k: ObjKind; v: number; z: number };
export type DriveSpec = { seed: number; lands: Land[]; hour: number; sky: Weather; vmax: number; acc: number; grip: number; brake: number; tough: number; siren: boolean; hard: number; /** davanti va il furgone della rivista */ lone?: boolean };
export type Zone = { a: number; b: number; lim: number };
export type Track = { objs: Obj[]; curves: { a: number; b: number; c: number }[]; zones: Zone[] };
const LANES = [-0.62, 0, 0.62];
export function trackOf(q: DriveSpec): Track {
  const r = rngOf(q.seed);
  const curves: Track["curves"] = [];
  for (let s = 60; s < TRACK; ) { const len = 70 + r() * 130; const c = r() < 0.28 ? 0 : (r() < 0.5 ? -1 : 1) * (0.25 + r() * (0.45 + q.hard * 0.3)); curves.push({ a: s, b: s + len, c }); s += len + r() * 40; }
  const objs: Obj[] = [];
  const put = (s: number, x: number, k: ObjKind, v = 0) => objs.push({ s, x, k, v, z: Math.floor(r() * 1e6) });
  // chi va nella stessa direzione: la corsia di mezzo e quella di destra. Partono avanti, e li si raggiunge
  for (let s = 90; s < TRACK * 0.72; s += 74 - q.hard * 16 + r() * 52) { const big = r() < 0.3; put(s, LANES[1 + Math.floor(r() * 2)]!, big ? "camion" : "auto", (big ? 46 : 58 + r() * 12) / 3.6); }
  // chi arriva di fronte
  for (let s = 260; s < TRACK * 2.6; s += 150 - q.hard * 40 + r() * 130) put(s, LANES[0]!, "contro", -(54 + r() * 26) / 3.6);
  for (let s = 130; s < TRACK - 40; s += 82 - q.hard * 18 + r() * 90) { const z = r(); const wet = q.sky === "pioggia" || q.sky === "temporale" || q.sky === "neve"; put(s, LANES[Math.floor(r() * 3)]! + (r() - 0.5) * 0.12, z < 0.4 ? "buca" : z < (wet ? 0.75 : 0.5) ? "pozza" : z < 0.8 ? "cantiere" : "animale"); }
  for (let i = 0; i < 4; i += 1) put(180 + i * 330 + r() * 180, LANES[Math.floor(r() * 3)]!, "cartolina");
  const zones: Zone[] = [];
  const z0 = 320 + r() * 260; zones.push({ a: z0, b: z0 + 130, lim: 70 });
  if (r() < 0.6) { const z1 = 900 + r() * 300; zones.push({ a: z1, b: z1 + 130, lim: r() < 0.5 ? 50 : 70 }); }
  return { objs, curves, zones };
}
export const curveAt = (k: Track, s: number) => { for (const c of k.curves) if (s >= c.a && s < c.b) return c.c * Math.sin(((s - c.a) / (c.b - c.a)) * Math.PI); return 0; };
export type DriveState = { t: number; s: number; v: number; x: number; key: number; whole: number; hits: number; near: number; cards: number; fines: number; peak: number; off: number; horn: number; /** 0 ancora davanti, 1 passato, 2 urtato, 3 preso, 4 spostato dal clacson */ done: Uint8Array; moved: Int32Array; zone: number[]; litres: number; shake: number; slide: number; end: null | "ok" | "tardi" | "rotto"; hornN: number };
export const driveStart = (k: Track): DriveState => ({ t: 0, s: 0, v: 0, x: 0.62, key: 0, whole: 100, hits: 0, near: 0, cards: 0, fines: 0, peak: 0, off: 0, horn: 0, done: new Uint8Array(k.objs.length), moved: new Int32Array(k.objs.length).fill(-1), zone: k.zones.map(() => 0), litres: 0, shake: 0, slide: 0, end: null, hornN: 0 });
/** Dov'è una cosa sulla strada in questo momento. */
export function objAt(k: Track, st: DriveState, i: number): { s: number; x: number } {
  const o = k.objs[i]!;
  const s = o.s + (o.v * st.t) / HZ;
  const m = st.moved[i]!;
  if (o.k === "animale") return { s, x: m >= 0 ? o.x + (o.x > 0 ? 1 : -1) * Math.min(1.6, (st.t - m) * 0.05) : o.x + Math.sin((st.t + (o.z % 97)) / 34) * 0.3 };
  return { s, x: m >= 0 ? o.x + (o.k === "contro" ? -1 : 1) * Math.min(o.k === "contro" ? 0.6 : 1.12 - o.x, (st.t - m) * 0.03) : o.x };
}
const WIDE: Record<ObjKind, number> = { auto: 0.38, camion: 0.44, contro: 0.38, buca: 0.26, pozza: 0.32, animale: 0.3, cantiere: 0.32, cartolina: 0.4 };
const HURT: Record<ObjKind, number> = { auto: 15, camion: 20, contro: 24, buca: 6, pozza: 0, animale: 10, cantiere: 8, cartolina: 0 };
export const gripOf = (q: DriveSpec) => q.grip * (q.sky === "neve" ? 0.76 : q.sky === "pioggia" || q.sky === "temporale" ? 0.87 : 1);
/** Un ventesimo di secondo. */
export function driveTick(q: DriveSpec, k: Track, st: DriveState, key: number) {
  if (st.end) return;
  const horn = Boolean(key & 8) && !(st.key & 8) && st.horn === 0;
  st.key = key;
  const g = gripOf(q) * (st.slide ? 0.45 : 1);
  const out = Math.abs(st.x) > 1.02;
  const top = q.vmax * (out ? 0.52 + 0.12 * (q.tough - 1) : 1);
  if (key & 4) st.v = Math.max(0, st.v - 4.4 * q.brake * (st.slide ? 0.5 : 1));
  else if (st.v < top) st.v = Math.min(top, st.v + (1.55 * q.acc * (1 - st.v / (q.vmax * 1.12)) + 0.05));
  else st.v = Math.max(top, st.v - (out ? 3 : 0.8));
  const f = st.v / 100;
  const steer = (key & 2 ? 1 : 0) - (key & 1 ? 1 : 0);
  st.x += steer * 0.058 * g * Math.min(1, 0.25 + f) - curveAt(k, st.s) * f * f * 0.034 / Math.max(0.4, g);
  if (out) (st.off += 1), (st.whole -= (0.1 + f * 0.16) / q.tough), (st.shake = 3);
  st.x = clamp(st.x, -1.5, 1.5);
  const s0 = st.s;
  st.s += st.v / 3.6 / HZ;
  st.litres += (0.4 + f * f) / HZ;
  st.peak = Math.max(st.peak, st.v);
  if (st.slide) st.slide -= 1;
  if (st.shake) st.shake -= 1;
  if (st.horn) st.horn -= 1;
  if (horn) {
    (st.horn = q.siren ? 50 : 80), (st.hornN += 1);
    const far = q.siren ? 150 : 85;
    k.objs.forEach((o, i) => { if (st.done[i] || st.moved[i]! >= 0) return; const d = objAt(k, st, i).s - st.s; if (d > 0 && d < far && (o.k === "animale" || ((o.k === "auto" || o.k === "camion" || (q.siren && o.k === "contro")) && Math.abs(o.x - st.x) < 0.5) || (q.siren && o.k !== "buca" && o.v !== 0))) st.moved[i] = st.t; });
  }
  k.zones.forEach((z, i) => { if (!st.zone[i] && st.s >= z.a && st.s < z.b && st.v > z.lim + 12) (st.zone[i] = 1), (st.fines += 1); });
  for (let i = 0; i < k.objs.length; i += 1) {
    if (st.done[i]) continue;
    const o = k.objs[i]!;
    const p = objAt(k, st, i);
    const was = p.s - o.v / HZ - s0;
    const d = p.s - st.s;
    if (d > 3 || was < -6) { if (was < -6) st.done[i] = 1; continue; }
    const dx = Math.abs(p.x - st.x);
    const w = WIDE[o.k];
    if (dx < w) {
      if (o.k === "cartolina") { st.done[i] = 3; st.cards += 1; continue; }
      st.done[i] = 2;
      if (o.k === "pozza") { st.slide = 16; st.shake = 2; continue; }
      st.hits += 1;
      const rel = Math.max(0.25, Math.min(1.5, (o.k === "contro" ? st.v + 60 : o.v ? Math.max(8, st.v - o.v * 3.6) * 1.6 : st.v) / 90));
      st.whole -= (HURT[o.k] * rel) / q.tough;
      st.shake = 10;
      if (o.k !== "buca") st.v *= o.k === "contro" ? 0.3 : 0.5; else st.v *= 0.9;
    } else if (d <= 0) {
      st.done[i] = 1;
      if (dx < w + 0.16 && st.v > 60 && (o.k === "auto" || o.k === "camion" || o.k === "contro")) st.near += 1;
    }
  }
  st.t += 1;
  st.whole = Math.max(0, st.whole);
  if (st.whole <= 0) st.end = "rotto";
  else if (st.s >= TRACK) st.end = "ok";
  else if (st.t >= DRIVE_MAX) st.end = "tardi";
}
export type DriveResult = { end: "ok" | "tardi" | "rotto"; secs: number; whole: number; hits: number; near: number; cards: number; fines: number; peak: number; avg: number; horn: number; off: number; score: number; /** la velocità, sessanta campioni */ trace: number[] };
export const isDriveInput = (x: unknown): x is DriveInput => Array.isArray(x) && x.length <= 3000 && x.every((e, i) => Array.isArray(e) && e.length === 2 && Number.isInteger(e[0]) && Number.isInteger(e[1]) && e[0] >= 0 && e[0] <= DRIVE_MAX && e[1] >= 0 && e[1] < 16 && (i === 0 || (x as DriveInput)[i - 1]![0] <= e[0]));
export function resultOf(q: DriveSpec, st: DriveState, speeds: readonly number[]): DriveResult {
  const secs = st.t / HZ;
  const ideal = (TRACK / (q.vmax * 0.8)) * 3.6;
  const score = clamp(Math.round(st.whole * 0.7 + clamp(30 - Math.max(0, secs - ideal) * 0.8, 0, 30) + st.cards * 2 + Math.min(6, st.near) - st.fines * 8), 0, 100);
  const n = Math.max(1, speeds.length);
  return { end: st.end ?? "tardi", secs: Math.round(secs * 10) / 10, whole: Math.round(st.whole), hits: st.hits, near: st.near, cards: st.cards, fines: st.fines, peak: Math.round(st.peak), avg: Math.round((TRACK / Math.max(1, secs)) * 3.6 * Math.min(1, st.s / TRACK)), horn: st.hornN, off: Math.round((st.off / HZ) * 10) / 10, score: st.end === "ok" ? score : Math.min(30, score), trace: Array.from({ length: 60 }, (_, i) => Math.round(speeds[Math.min(n - 1, Math.floor((i / 60) * n))] ?? 0)) };
}
export function runDrive(q: DriveSpec, input: DriveInput): DriveResult {
  const k = trackOf(q);
  const st = driveStart(k);
  const sp: number[] = [];
  let i = 0;
  let key = 0;
  while (!st.end) { while (i < input.length && input[i]![0] <= st.t) (key = input[i]![1]), (i += 1); driveTick(q, k, st, key), sp.push(st.v); }
  return resultOf(q, st, sp);
}
/** Chi guida bene, per le prove; `clumsy` ogni tanto guarda il panorama. */
export function driveBot(q: DriveSpec, clumsy = 0, seed = 1): DriveInput {
  const k = trackOf(q);
  const st = driveStart(k);
  const r = rngOf(seed);
  const out: DriveInput = [];
  let last = 0;
  let blind = 0;
  while (!st.end) {
    if (blind) blind -= 1; else if (st.t % HZ === 0 && r() < clumsy) blind = 24 + Math.floor(r() * 20);
    let key = last;
    if (!blind && st.t % 2 === 0) {
      const cost = [0, 0, 0];
      let beep = false;
      k.objs.forEach((o, i) => {
        if (st.done[i]) return;
        const p = objAt(k, st, i);
        const d = p.s - st.s;
        const rel = Math.max(4, st.v / 3.6 - o.v);
        const eta = d / rel;
        if (d < -1 || eta > 3.2) return;
        LANES.forEach((x, l) => { const near = Math.abs(p.x - x) < WIDE[o.k] + 0.1; if (near) cost[l]! += o.k === "cartolina" ? -4 : (HURT[o.k] + 5) * (3.4 - eta); });
        if ((o.k === "animale" || o.k === "auto" || o.k === "camion") && Math.abs(p.x - st.x) < 0.5 && eta < 2) beep = true;
      });
      cost[0]! += 4;
      LANES.forEach((x, l) => { cost[l]! += Math.abs(x - st.x) * 5; });
      const l = cost.indexOf(Math.min(...cost));
      const want = LANES[l]! + curveAt(k, st.s + 6) * 0.12;
      const z = k.zones.find((z) => st.s > z.a - 45 && st.s < z.b);
      key = (st.x < want - 0.06 ? 2 : st.x > want + 0.06 ? 1 : 0) | ((z && st.v > z.lim + 4) || cost[l]! > 40 ? 4 : 0) | (beep && !st.horn ? 8 : 0);
    }
    if (key !== last) out.push([st.t, key]), (last = key);
    driveTick(q, k, st, key);
  }
  return out;
}

// ------------------------------------------------------------------ le veglie
export const TURNS = 14; // quarti d'ora
export const VEGLIE = 3; // al giorno
export type Sense = "occhio" | "orecchio" | "scatto";
export const SENSES: Record<Sense, { label: string; verb: string; watt: number; noise: number }> = { occhio: { label: "La vista", verb: "Guarda", watt: 1, noise: 6 }, orecchio: { label: "La voce", verb: "Ascolta", watt: 2, noise: 5 }, scatto: { label: "Lo scatto", verb: "Fotografa", watt: 1, noise: 10 } };
export const SENSE_IDS = Object.keys(SENSES) as Sense[];
export type ThingKind = "gente" | "sede" | "segnale" | "pattuglia" | "gatto";
export const nerveMax = (s: Stats) => 7 + Math.max(0, s.calma);
export const wattMax = (s: Stats, m: ModelId) => Math.max(6, 13 + s.corrente * 2 + (m === "silenzio" ? 4 : 0));
/** Quanto si dà nell'occhio: l'insegna giusta, il modello, tende e costumi. */
export const showOf = (m: ModelId, s: Stats, fit: 0 | 1 | 2, dirt: number) => MODELS[m].hush * (fit === 2 ? 0.66 : fit === 1 ? 1 : 1.42) * Math.max(0.6, 1 - s.coperta * 0.06) * (1 + Math.max(0, dirt - 60) / 200);
export const oddsOf = (skill: number, diff: number) => clamp(0.76 + (skill - diff) * 0.13, 0.15, 1);

// ------------------------------------------------------------------ quello che vede il client
export type Opt = { id: string; label: string; note: string | null; why: string | null };
export type Who = { id: string; name: string; trade: string; city: string; face: Face };
export type JobKind = "passaggio" | "trasporto" | "fragile" | "veglia";
export const JOB_KIND: Record<JobKind, string> = { passaggio: "Un passaggio", trasporto: "Un trasporto", fragile: "Roba delicata", veglia: "Una veglia" };
export type JobView = { id: string; kind: JobKind; client: Who; text: string; from: string; to: string; cells: number; need: string; cr: number; until: number; state: "offerta" | "presa"; aboard: boolean; why: string | null; target: Who | null };
export type ThingView = { id: string; k: ThingKind; sense: Sense | null; pid: string | null; name: string; trade: string; face: Face | null; text: string; ttl: number; diff: number; odds: number; have: Sense[]; why: string | null };
export type KnockView = { who: Who | null; text: string; opts: { id: string; label: string }[] };
export type StakeNote = { turn: number; text: string; tone: "ok" | "no" | "info" };
export type StakeView = {
  spot: SpotId; city: string; turn: number; hour: number; att: number; nerve: number; nerveMax: number; watt: number; wattMax: number; fit: 0 | 1 | 2; show: number; things: ThingView[]; knock: KnockView | null; notes: StakeNote[]; low: boolean;
  folk: StreetRow[]; got: { who: Who; have: Sense[] }[]; extra: string[]; trace: number[]; seed: number; /** di fronte c'è il furgone della rivista */ lone: boolean;
};
export type StakeEnd = { how: "via" | "alba" | "bruciato"; spot: SpotId; city: string; turns: number; got: { who: Who; have: Sense[] }[]; gains: string[]; trace: number[] };
export type RoadCard = { id: string; text: string; opts: Opt[] };
export type VanView = { model: ModelId; paint: Paint; sign: SignId; slots: Slot[]; wear: Record<PartId, number>; fuel: number; dirt: number; km: number; stats: Stats; fix: Record<PartId, number>; name: string };
export type RoadView = { id: string; to: string; ferry: boolean; name: string; lands: Land[]; km: number; litres: number; cr: number; easy: number; sky: Weather; hour: number; done: boolean; sticker: boolean; why: string | null };
export type TripRow = { at: number; from: string; to: string; model: ModelId; km: number; how: "guida" | "calma" | "traghetto"; r: DriveResult | null; lim: number };
export type StakeRow = { at: number; city: string; spot: SpotId; turns: number; full: number; seen: number; how: StakeEnd["how"]; trace: number[] };
export type VanBook = {
  km: number; drives: number; easy: number; ferries: number; secs: number; hits: number; near: number; cards: number; fines: number; peak: number; best: number; clean: number; horn: number; litres: number; broke: number; washes: number; paints: number; earned: number; spent: number; tows: number;
  roads: string[]; lands: Partial<Record<Land, number>>; byModel: Partial<Record<ModelId, number>>; veglie: number; burnt: number; full: number; signs: Record<Sense, number>; knocks: number; fooled: number; turns: number; people: string[]; spots: Partial<Record<SpotId, number>>; dodged: number; jobs: Partial<Record<JobKind, number>>; cards2: number; trips: TripRow[]; stakes: StakeRow[]; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankVanBook = (): VanBook => ({ km: 0, drives: 0, easy: 0, ferries: 0, secs: 0, hits: 0, near: 0, cards: 0, fines: 0, peak: 0, best: 0, clean: 0, horn: 0, litres: 0, broke: 0, washes: 0, paints: 0, earned: 0, spent: 0, tows: 0, roads: [], lands: {}, byModel: {}, veglie: 0, burnt: 0, full: 0, signs: { occhio: 0, orecchio: 0, scatto: 0 }, knocks: 0, fooled: 0, turns: 0, people: [], spots: {}, dodged: 0, jobs: {}, cards2: 0, trips: [], stakes: [], log: [] });
export type FurgoView = {
  now: number; open: boolean; van: VanView; garage: { model: ModelId; have: boolean }[]; bag: ModId[]; signs: SignId[]; city: string; here: boolean; you: string | null; hour: number; sky: Weather; tow: number; hot: number;
  road: { from: string; to: string; ferry: boolean; at: number; until: number } | null; drive: { spec: DriveSpec; from: string; to: string; km: number } | null; stake: StakeView | null; card: RoadCard | null;
  roads: RoadView[]; jobs: JobView[]; spots: { id: SpotId; fit: 0 | 1 | 2; folk: number }[]; veglie: number; stakeWhy: string | null; stickers: string[]; /** il furgone della rivista è in questa città */ lone: boolean; folk: StreetRow[]; book: VanBook; /** dove stanno le città, per la carta */ map: Record<string, [number, number]>;
};
export type FurgoReply = { says: string; gains: string[]; bad: boolean; view: FurgoView; drive?: { r: DriveResult; from: string; to: string; spec: DriveSpec }; end?: StakeEnd };
export type VanPulse = { jobs: number; road: number | null; live: boolean; card: boolean } | null;
