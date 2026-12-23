// Le botteghe delle strade: quali ci sono in ogni città, quando aprono, che cosa ci si fa e che cosa ci si compra.
// L'elenco è lo stesso per il server e per il disegno della strada: la porta che si vede è quella che si apre.
import type { Face, StreetRow } from "./crowd.ts";
import { CABS, type CabId } from "./arcade.ts";

export type ShopKind = "cafe" | "libri" | "pane" | "tv" | "fiori" | "barbiere" | "farmacia" | "bucato" | "frutta" | "giochi" | "dischi" | "moda" | "bar" | "video" | "foto";
export type Opt = { id: string; label: string; sub: string };
export type Deal = { id: string; label: string; sub: string; cost: number; opts?: Opt[] };
export type Gift = { id: string; label: string; cost: number; likes: string[]; trades?: string[] };
export type Shop = {
  kind: ShopKind;
  name: string;
  /** dalle… alle…, ora del posto; oltre le 24 è la notte dopo */
  hours: [number, number];
  blurb: string;
  /** chi ci può lavorare, fra i mestieri della gente */
  trades: string[];
  /** chi ci capita, da quello che sta facendo */
  acts: string[];
  says: string[];
  deals: Deal[];
  gifts: Gift[];
};

/** Un anno di vita di quartiere: quello che ci si fa costa poco, e vale una volta al giorno. */
export const SHOPS: Record<ShopKind, Shop> = {
  cafe: {
    kind: "cafe", name: "Caffè", hours: [6, 24], trades: ["bar", "chef"], acts: ["pranzo", "incontro", "questura", "cinema"],
    blurb: "La macchina soffia, i cucchiaini girano, e al tavolo accanto parlano sempre troppo forte.",
    says: ["Il solito? Ah, non ne hai ancora uno.", "Quel tavolo no: aspetta sempre qualcuno che non arriva.", "Il telefono in fondo funziona, ma si sente tutto.", "Chi beve decaffeinato a quest'ora ha qualcosa da nascondere."],
    deals: [
      { id: "tavolo", label: "Siediti vicino al telefono", sub: "si sente tutto: un segreto, se ce n'è uno in giro", cost: 60 },
      { id: "doppio", label: "Un doppio, lungo", sub: "per dieci minuti la tua CPU corre una volta e mezza", cost: 40 },
    ],
    gifts: [{ id: "miscela", label: "un sacchetto di caffè appena tostato", cost: 45, likes: ["cucina", "codice", "legge"], trades: ["guardia", "taxi", "giornalista"] }],
  },
  bar: {
    kind: "bar", name: "Bar", hours: [11, 27], trades: ["bar", "dj", "musicista"], acts: ["bar", "karaoke", "ritrovo", "carte"],
    blurb: "Un bancone lungo, il jukebox basso, e uno specchio che ha visto passare tutti.",
    says: ["Qui il conto si paga prima, i consigli dopo.", "Ieri sera hanno cantato fino alle tre. Male.", "Se cerchi qualcuno, siediti: prima o poi passa.", "Quello sgabello balla. È anche il più comodo."],
    deals: [{ id: "giro", label: "Offri un giro a chi c'è", sub: "chi ti conosce si fida di più, e chi non ti conosce adesso sì", cost: 150 }],
    gifts: [{ id: "bottiglia", label: "una bottiglia buona", cost: 120, likes: ["bar", "carte", "concerto"], trades: ["porto", "musicista", "croupier"] }],
  },
  libri: {
    kind: "libri", name: "Libreria", hours: [9, 20], trades: ["archivista", "docente", "senza"], acts: ["corso", "colloquio"],
    blurb: "Scale di legno, pile sul pavimento, e un gatto che dorme sulla sezione viaggi.",
    says: ["Se lo leggi in piedi non lo faccio pagare. Se ti siedi, sì.", "I manuali tecnici sono in fondo, vicino all'umidità.", "Quel libro è tornato indietro tre volte. Con tre finali sottolineati diversi.", "Il gatto non è in vendita."],
    deals: [{ id: "manuale", label: "Studia un capitolo in un angolo", sub: "esperienza +45", cost: 50 }],
    gifts: [
      { id: "giallo", label: "un giallo tascabile", cost: 35, likes: ["legge", "carte", "tv"], trades: ["tribunale", "agente", "pm"] },
      { id: "assembly", label: "un manuale di assembly usato", cost: 70, likes: ["codice", "saldatore", "bbs"], trades: ["matricola", "reti"] },
      { id: "aperture", label: "un libro di aperture", cost: 50, likes: ["scacchi"], trades: ["contabile"] },
    ],
  },
  pane: {
    kind: "pane", name: "Panetteria", hours: [5, 19.5], trades: ["chef"], acts: ["spesa", "strada"],
    blurb: "Il forno è acceso da prima dell'alba. L'odore arriva fino alla fermata.",
    says: ["Attenzione, scotta. No, davvero.", "Alle cinque del mattino qui c'è più gente che in questura.", "La crosta deve suonare. Senti?", "Le teglie buone finiscono entro le dieci."],
    deals: [{ id: "colazione", label: "Colazione per chi ha fatto la notte", sub: "la porti a chi conosci in questa città, se non dorme: fiducia +3", cost: 60 }],
    gifts: [
      { id: "torta", label: "una torta di mele", cost: 55, likes: ["cucina", "gatto", "telefono", "tv"], trades: ["corsia", "custode"] },
      { id: "pagnotta", label: "una pagnotta ancora calda", cost: 25, likes: ["cucina", "spesa", "piante"], trades: ["camion", "elettricista"] },
    ],
  },
  tv: {
    kind: "tv", name: "Elettronica", hours: [9.5, 20], trades: ["elettronica", "reti"], acts: ["corso"],
    blurb: "Trenta schermi accesi sullo stesso canale, e uno, in basso, su un altro.",
    says: ["Quello in vetrina è l'ultimo. Lo dico da marzo.", "Il cavo giusto esiste. Trovarlo è un altro mestiere.", "Se fuma, non è in garanzia.", "Quello schermo prende un canale che non c'è."],
    deals: [
      { id: "ricambi", label: "La scatola dei ricambi", sub: "un pezzo a caso, pescato a occhi chiusi: serve posto in archivio", cost: 320 },
      { id: "linea", label: "Prova il modem dimostrativo", sub: "per dieci minuti i tuoi strumenti di linea corrono il triplo", cost: 90 },
    ],
    gifts: [
      { id: "valvola", label: "una valvola d'epoca", cost: 80, likes: ["radio", "saldatore"], trades: ["elettricista", "centralino"] },
      { id: "modem", label: "un modem usato, ma onesto", cost: 110, likes: ["irc", "bbs", "scarica"], trades: ["matricola"] },
    ],
  },
  fiori: {
    kind: "fiori", name: "Fiori", hours: [8, 20], trades: ["senza"], acts: ["visita"],
    blurb: "Secchi d'acqua fredda, forbici, e un biglietto bianco per ogni cosa che non si riesce a dire.",
    says: ["Le rose per scusarsi, le peonie per farsi perdonare davvero.", "Il biglietto si può lasciare in bianco. Lo capiscono lo stesso.", "Le piante grasse sono per chi torna tardi.", "Metà di chi compra non firma."],
    deals: [{ id: "biglietto", label: "Fiori con un biglietto", sub: "arrivano a chi, fra chi conosci, si fida meno di te: fiducia +7", cost: 80 }],
    gifts: [
      { id: "peonie", label: "un mazzo di peonie", cost: 65, likes: ["karaoke", "telefono", "piante"], trades: ["estetista", "tribunale"] },
      { id: "cactus", label: "una pianta grassa", cost: 40, likes: ["piante", "codice", "irc"], trades: ["analista", "archivista"] },
    ],
  },
  barbiere: {
    kind: "barbiere", name: "Barbiere", hours: [9, 20], trades: ["estetista"], acts: ["colloquio"],
    blurb: "Due poltrone, uno specchio di fronte all'altro, e tutta la strada raccontata a bassa voce.",
    says: ["Come al solito, o come se dovessi cambiare paese?", "Io taglio e ascolto. In quest'ordine.", "Qui dentro il telefono non prende. È un servizio.", "Quel segno ti è rimasto dal casco o dalle cuffie?"],
    deals: [
      { id: "taglio", label: "Un taglio nuovo", sub: "la foto segnaletica non ti somiglia più: calore −6", cost: 90 },
      { id: "strada", label: "Fatti raccontare la strada", sub: "esci sapendo il nome di una persona in più", cost: 20 },
    ],
    gifts: [{ id: "colonia", label: "una boccetta di colonia", cost: 60, likes: ["karaoke", "palestra", "bar"], trades: ["dj", "croupier", "consulente"] }],
  },
  farmacia: {
    kind: "farmacia", name: "Farmacia", hours: [8, 22], trades: ["farmacia", "corsia"], acts: ["visita", "spesa"],
    blurb: "Scaffali bianchi, una bilancia che dice la verità, e la croce verde che lampeggia sulla strada.",
    says: ["Quante ore hai dormito? No, in totale, questa settimana.", "Questo si prende a stomaco pieno. E a schermo spento.", "La bilancia è gratis. Il coraggio no.", "Per gli occhi rossi ho il collirio. Per il motivo, niente."],
    deals: [{ id: "occhi", label: "Collirio e pastiglie alla menta", sub: "torni alla tastiera prima: i gadget in ricarica aspettano la metà", cost: 110 }],
    gifts: [{ id: "tisana", label: "una tisana per la gola", cost: 30, likes: ["karaoke", "telefono", "radio"], trades: ["docente", "centralino", "giornalista"] }],
  },
  bucato: {
    kind: "bucato", name: "Lavanderia", hours: [0, 24], trades: ["custode", "senza"], acts: ["pranzo"],
    blurb: "Gli oblò girano tutta la notte. Nessuno chiede mai che cosa stai lavando.",
    says: ["Le monete nella fessura a destra. Quella a sinistra le mangia.", "Alle tre di notte è il posto più tranquillo della città.", "Un calzino su tre non torna. È statistica.", "Chi piega bene la roba dorme meglio."],
    deals: [
      { id: "lava", label: "Un giro a novanta gradi", sub: "i bonifici in attesa si sbloccano un terzo prima", cost: 120 },
      { id: "cesto", label: "Fruga nel cesto degli oggetti smarriti", sub: "spiccioli, o qualcosa da regalare", cost: 0 },
    ],
    gifts: [],
  },
  frutta: {
    kind: "frutta", name: "Alimentari", hours: [7, 22], trades: ["corriere", "camion", "senza"], acts: ["spesa", "strada"],
    blurb: "Cassette fino al soffitto, una bilancia, e i prezzi scritti a pennarello.",
    says: ["Le arance sono di stamattina. Le ho viste arrivare.", "Tocca pure, ma poi compri.", "Il tonno in scatola va via tutto il lunedì. Chiedi ai gatti.", "Se resti qui, prendi una cassetta anche tu."],
    deals: [{ id: "cassette", label: "Dai una mano con le cassette", sub: "mezz'ora di lavoro onesto: ti pagano 90 cr", cost: 0 }],
    gifts: [
      { id: "arance", label: "una cassetta di arance", cost: 30, likes: ["corsa", "palestra", "cucina"], trades: ["porto", "camion", "metro"] },
      { id: "tonno", label: "sei scatolette per il gatto", cost: 25, likes: ["gatto"], trades: [] },
      { id: "osso", label: "un osso enorme", cost: 25, likes: ["cane"], trades: ["guardia"] },
    ],
  },
  giochi: {
    kind: "giochi", name: "Sala giochi", hours: [0, 24], trades: ["matricola", "senza"], acts: ["giochi"],
    blurb: "Moquette consumata, buio colorato, e i nomi di chi vive qui in cima alle classifiche.",
    says: ["Il secondo da destra ha la leva dura. Non è una scusa.", "Il record di lunedì l'ha fatto una persona di ottant'anni. Silenzio, e imparare.", "Il gettone storto non lo accetta. Nemmeno io.", "La classifica si cancella il lunedì. Piangono sempre."],
    deals: [{ id: "pinza", label: "Prova la pinza dei pupazzi", sub: "un pupazzo da regalare, quasi una volta su due", cost: 30 }],
    gifts: [],
  },
  dischi: {
    kind: "dischi", name: "Dischi", hours: [10, 22], trades: ["dj", "musicista"], acts: ["concerto", "ritrovo"],
    blurb: "Espositori da sfogliare con due dita, e una cabina d'ascolto con la porta che non chiude.",
    says: ["Questo lato è un capolavoro. L'altro è un errore.", "Se lo chiedi cantando, te lo trovo prima.", "La cabina due è rotta: si sente anche fuori.", "I vinili si tengono per il bordo. Anche le amicizie."],
    deals: [{ id: "cuffie", label: "Scegli il disco che gira in negozio", sub: "tutti chiedono chi l'ha messo: fama +3", cost: 50 }],
    gifts: [
      { id: "vinile", label: "un vinile fuori catalogo", cost: 95, likes: ["concerto", "karaoke", "tracker"], trades: ["dj", "musicista"] },
      { id: "cassetta", label: "una cassetta da novanta, vergine", cost: 20, likes: ["tracker", "radio", "corsa"], trades: ["corriere", "taxi"] },
    ],
  },
  moda: {
    kind: "moda", name: "Abbigliamento", hours: [10, 20.5], trades: ["estetista", "consulente"], acts: ["incontro"],
    blurb: "Manichini alla moda di un altro inverno, luci buone, e un camerino con due uscite.",
    says: ["Le spalle così larghe tornano ogni dieci anni. Mi preparo.", "Il camerino in fondo dà sul vicolo. Così, per dire.", "Il nero sta bene con tutto, soprattutto di notte.", "Se la giacca ha quattro tasche, qualcuno le userà."],
    deals: [{ id: "giacca", label: "Cambia giacca nel camerino", sub: "cercano ancora quella di prima: per 40 minuti i trace corrono più piano", cost: 170 }],
    gifts: [
      { id: "sciarpa", label: "una sciarpa di lana", cost: 60, likes: ["cane", "corsa", "cinema"], trades: ["guardia", "porto", "cargo"] },
      { id: "camicia", label: "una camicia da sera", cost: 115, likes: ["karaoke", "concerto", "bar"], trades: ["pm", "consulente", "dj"] },
    ],
  },
  video: {
    kind: "video", name: "Videonoleggio", hours: [12, 25], trades: ["elettronica", "matricola"], acts: ["cinema", "strada"],
    blurb: "Pareti di custodie, cartoni a grandezza naturale, e una tenda rossa che nessuno spiega.",
    says: ["Riavvolgere, per favore. Non lo ripeto più.", "Quello è fuori da due anni. So anche chi ce l'ha.", "La custodia è bella, il film no. Succede spesso.", "Il martedì ne prendi due e ne guardi uno."],
    deals: [
      {
        id: "film", label: "Noleggia una cassetta per stasera", sub: "tre in promozione, ne porti via una", cost: 45,
        opts: [
          { id: "azione", label: "Azione", sub: "esci con i riflessi pronti: CPU una volta e mezza per dieci minuti" },
          { id: "spie", label: "Spionaggio", sub: "impari a non farti seguire: trace più lenti per 20 minuti" },
          { id: "comico", label: "Comico", sub: "ti passa l'ansia: calore −4" },
        ],
      },
    ],
    gifts: [{ id: "vhs", label: "una videocassetta introvabile", cost: 70, likes: ["cinema", "tv", "legge"], trades: ["giornalista", "fotoreporter"] }],
  },
  foto: {
    kind: "foto", name: "Fotografo", hours: [9, 20], trades: ["fotoreporter"], acts: ["foto"],
    blurb: "Fondale dipinto, luce rossa sotto la porta, e le foto degli altri appese ad asciugare.",
    says: ["Non sorridere: nei documenti insospettisce.", "La camera oscura è occupata. Lo è sempre.", "Queste non le ha mai ritirate nessuno. Le guardo io.", "La luce migliore è quella che arriva per sbaglio."],
    deals: [{ id: "rullino", label: "Sviluppa un rullino mai ritirato", sub: "sullo sfondo si leggono insegne e numeri: due sistemi nuovi sulla mappa", cost: 70 }],
    gifts: [{ id: "pellicola", label: "un rullino a colori", cost: 40, likes: ["foto", "ansi"], trades: ["fotoreporter", "giornalista"] }],
  },
};
export const SHOP_KINDS = Object.keys(SHOPS) as ShopKind[];
/** I pupazzi della pinza: non si comprano, si vincono. */
export const PLUSH: Gift[] = [
  { id: "polpo", label: "un polpo di peluche con sette braccia", cost: 0, likes: ["giochi", "gatto", "irc"] },
  { id: "robot", label: "un robot di peluche", cost: 0, likes: ["giochi", "codice", "saldatore"] },
  { id: "gufo", label: "un gufo che si illumina al buio", cost: 0, likes: ["giochi", "radio", "legge"] },
  { id: "drago", label: "un drago con un occhio solo", cost: 0, likes: ["giochi", "cinema", "ansi"] },
];
export const LOST: Gift[] = [
  { id: "guanto", label: "un guanto sinistro, elegantissimo", cost: 0, likes: ["concerto", "foto"] },
  { id: "walkman", label: "un mangianastri con dentro una voce", cost: 0, likes: ["tracker", "corsa", "radio"] },
  { id: "berretto", label: "un berretto fatto a maglia", cost: 0, likes: ["cane", "piante", "telefono"] },
];
/** Quelli che arrivano dal palazzo: dall'orto sul tetto, o lasciati sullo zerbino. */
export const HOUSE: Gift[] = [
  { id: "pomodori", label: "un cesto di pomodori del tetto", cost: 0, likes: ["cucina", "piante", "corsa"] },
  { id: "marmellata", label: "un vasetto di marmellata senza etichetta", cost: 0, likes: ["legge", "tv", "carte"] },
  { id: "ritratto", label: "il palazzo disegnato a matita", cost: 0, likes: ["foto", "ansi", "cinema"] },
];
export const GIFTS: Gift[] = [...SHOP_KINDS.flatMap((k) => SHOPS[k].gifts), ...PLUSH, ...LOST, ...HOUSE];
export const giftById = new Map(GIFTS.map((g) => [g.id, g]));

/** Quante commissioni al giorno in tutto, quanti regali si portano in borsa, quanti se ne danno al giorno. */
export const DEALS_DAY = 8;
export const BAG_MAX = 4;
export const GIFTS_DAY = 5;
export const GIFT_TRUST = { love: 10, ok: 4, meh: 1 } as const;
export type GiftHit = keyof typeof GIFT_TRUST;
export const giftFor = (g: Gift, hobbies: string[], trade: string): GiftHit => (hobbies.some((h) => g.likes.includes(h)) ? "love" : g.trades?.includes(trade) ? "ok" : hash(`${g.id}:${hobbies.join()}`) % 3 ? "ok" : "meh");

export const hash = (s: string) => {
  let q = 2166136261;
  for (let i = 0; i < s.length; i += 1) q = Math.imul(q ^ s.charCodeAt(i), 16777619);
  q = Math.imul(q ^ (q >>> 13), 1540483477);
  return (q ^ (q >>> 15)) >>> 0;
};
function shuffled<T>(l: readonly T[], seed: string): T[] {
  return l.map((x, i) => [hash(`${seed}:${i}`), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
/** Le botteghe di una città: un bar e una sala giochi ci sono dappertutto, le altre sei cambiano. */
export function shopsOf(city: string): ShopKind[] {
  const rest = shuffled(SHOP_KINDS.filter((k) => k !== "bar" && k !== "giochi"), `b:${city}`).slice(0, 6);
  return shuffled<ShopKind>(["bar", "giochi", ...rest], `o:${city}`);
}
/** I cabinati di una sala: quattro su sei, diversi da città a città. */
export const cabsOf = (city: string): CabId[] => shuffled(CABS.map((c) => c.id), `c:${city}`).slice(0, 4);
export const isOpen = (k: ShopKind, h: number) => {
  const [a, b] = SHOPS[k].hours;
  return (h >= a && h < b) || h + 24 < b;
};

// ------------------------------------------------------------------ quello che il server racconta
export type ShopDoor = { kind: ShopKind; open: boolean };
export type DealRow = Deal & { why: string | null };
export type GiftRow = { id: string; label: string; cost: number; why: string | null };
/** Una riga di classifica: un abitante, un giocatore, o tu. */
export type ScoreRow = { who: string; pid: string | null; face: Face | null; me: boolean; score: number };
export type CabRow = { id: CabId; board: ScoreRow[]; mine: number; best: number; medal: number; world: ScoreRow[] };
/** Com'è andata una partita, contata dal server. */
export type PlayEnd = { score: number; medal: number; best: number; record: boolean; rank: number; of: number; beaten: number; news: string[]; cab: CabRow };
export type ShopView = {
  city: string;
  kind: ShopKind;
  clock: string;
  hour: number;
  open: boolean;
  keeper: StreetRow | null;
  says: string;
  people: StreetRow[];
  deals: DealRow[];
  gifts: GiftRow[];
  bag: { id: string; label: string }[];
  left: number;
  /** il biglietto per arrivarci: 0 = casa tua, o già pagato oggi */
  trip: number;
  cabs: CabRow[] | null;
};
