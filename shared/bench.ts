// Cose rotte: il banco da riparatore. Ventiquattro apparecchi, ognuno con il suo circuito e i suoi punti deboli; i pezzi, i guasti,
// gli strumenti, e il modo in cui un guasto si fa sentire più a valle. I conti stanno tutti qui; le parole della gente in server/bench-text.ts.

// ------------------------------------------------------------------ i guasti
/** aperto: non passa più niente. corto: tira giù tutta l'alimentazione. stanco: passa poco. ossido e saldatura: va e viene. starato: funziona, ma storto. */
export type Fault = "aperto" | "corto" | "stanco" | "ossido" | "starato" | "saldatura";
export const FAULTS: Record<Fault, { label: string; fix: Fix; note: string }> = {
  aperto: { label: "Interrotto", fix: "cambia", note: "da qui in poi, silenzio" },
  corto: { label: "In corto", fix: "cambia", note: "si prende tutta la corrente e non ne lascia a nessuno" },
  stanco: { label: "Stanco", fix: "cambia", note: "lavora, ma a metà" },
  ossido: { label: "Ossidato", fix: "pulisci", note: "un contatto sporco: va, poi non va, poi va" },
  starato: { label: "Fuori posto", fix: "regola", note: "funziona benissimo, ma nella direzione sbagliata" },
  saldatura: { label: "Saldatura crepata", fix: "risalda", note: "basta un colpo e torna; basta un altro colpo e se ne va" },
};
export const FAULT_IDS = Object.keys(FAULTS) as Fault[];
export type Fix = "cambia" | "pulisci" | "regola" | "risalda";
export const FIXES: Record<Fix, { label: string; min: number; note: string }> = {
  cambia: { label: "Cambia il pezzo", min: 7, note: "ne serve uno nuovo: dal cassetto, o comprato adesso" },
  pulisci: { label: "Pulisci i contatti", min: 4, note: "spray, bastoncino, pazienza" },
  regola: { label: "Regola", min: 5, note: "un quarto di giro per volta" },
  risalda: { label: "Ripassa le saldature", min: 5, note: "una goccia di stagno nuovo" },
};
export const FIX_IDS = Object.keys(FIXES) as Fix[];

// ------------------------------------------------------------------ i pezzi
/** Che cosa esce da un pezzo, e quindi con che cosa si misura. */
export type Sig = "volt" | "onda" | "moto" | "vista";
export type PartKind =
  | "pila" | "spina" | "fusibile" | "interruttore" | "trasfo" | "diodo" | "elettro" | "regolatore" | "transistor" | "resistenza" | "quarzo" | "chip" | "cpu" | "memoria" | "pot" | "tasti" | "connettore"
  | "testina" | "motore" | "cinghia" | "ingranaggio" | "altoparlante" | "schermo" | "tubo" | "lampada" | "rele" | "bobina" | "variabile" | "sensore" | "valvola" | "campana";
type PartDef = { label: string; cost: number; sig: Sig; /** si toglie senza saldatore */ plug?: boolean; f: Partial<Record<Fault, number>>; size: [number, number] };
export const PARTS: Record<PartKind, PartDef> = {
  pila: { label: "vano pile", cost: 8, sig: "volt", plug: true, f: { ossido: 6, stanco: 3 }, size: [74, 36] },
  spina: { label: "alimentatore", cost: 44, sig: "volt", f: { aperto: 3, stanco: 3 }, size: [48, 34] },
  fusibile: { label: "fusibile", cost: 4, sig: "volt", plug: true, f: { aperto: 2 }, size: [36, 14] },
  interruttore: { label: "interruttore", cost: 9, sig: "volt", f: { ossido: 5, aperto: 2 }, size: [28, 24] },
  trasfo: { label: "trasformatore", cost: 40, sig: "volt", f: { aperto: 2 }, size: [54, 46] },
  diodo: { label: "diodo", cost: 5, sig: "volt", f: { corto: 4, aperto: 2 }, size: [28, 12] },
  elettro: { label: "condensatore", cost: 6, sig: "volt", f: { stanco: 6, corto: 3 }, size: [24, 34] },
  regolatore: { label: "regolatore", cost: 14, sig: "volt", f: { aperto: 4, corto: 3 }, size: [26, 32] },
  transistor: { label: "transistor", cost: 8, sig: "onda", f: { aperto: 4, corto: 3, saldatura: 2 }, size: [20, 22] },
  resistenza: { label: "resistenza", cost: 3, sig: "volt", f: { aperto: 4 }, size: [36, 12] },
  quarzo: { label: "quarzo", cost: 12, sig: "onda", f: { aperto: 4, saldatura: 3 }, size: [30, 16] },
  chip: { label: "circuito integrato", cost: 34, sig: "onda", f: { aperto: 3, corto: 2, saldatura: 4 }, size: [54, 26] },
  cpu: { label: "processore", cost: 78, sig: "onda", f: { aperto: 1, saldatura: 5 }, size: [66, 42] },
  memoria: { label: "memoria", cost: 40, sig: "onda", plug: true, f: { ossido: 5, aperto: 3 }, size: [58, 24] },
  pot: { label: "manopola", cost: 12, sig: "onda", f: { ossido: 7, aperto: 1 }, size: [32, 32] },
  tasti: { label: "pulsantiera", cost: 15, sig: "onda", f: { ossido: 6, aperto: 2 }, size: [76, 36] },
  connettore: { label: "connettore", cost: 10, sig: "onda", f: { ossido: 5, saldatura: 5 }, size: [50, 16] },
  testina: { label: "testina", cost: 38, sig: "onda", f: { ossido: 5, starato: 5, aperto: 1 }, size: [34, 30] },
  motore: { label: "motorino", cost: 36, sig: "moto", f: { stanco: 4, aperto: 3 }, size: [44, 44] },
  cinghia: { label: "cinghia", cost: 7, sig: "moto", plug: true, f: { aperto: 5, stanco: 6 }, size: [84, 32] },
  ingranaggio: { label: "ingranaggio", cost: 12, sig: "moto", plug: true, f: { aperto: 4, starato: 4 }, size: [40, 40] },
  altoparlante: { label: "altoparlante", cost: 22, sig: "vista", f: { stanco: 4, aperto: 3 }, size: [72, 72] },
  schermo: { label: "display", cost: 48, sig: "vista", f: { stanco: 3, aperto: 3 }, size: [92, 52] },
  tubo: { label: "cinescopio", cost: 90, sig: "vista", f: { stanco: 3, starato: 5 }, size: [124, 84] },
  lampada: { label: "lampadina", cost: 5, sig: "vista", plug: true, f: { aperto: 5 }, size: [18, 24] },
  rele: { label: "relè", cost: 14, sig: "volt", f: { ossido: 5, aperto: 2 }, size: [36, 28] },
  bobina: { label: "bobina", cost: 10, sig: "onda", f: { aperto: 3, starato: 5 }, size: [30, 30] },
  variabile: { label: "sintonia", cost: 16, sig: "onda", f: { starato: 5, ossido: 4 }, size: [42, 36] },
  sensore: { label: "sensore", cost: 42, sig: "onda", f: { ossido: 4, starato: 4, aperto: 2 }, size: [38, 38] },
  valvola: { label: "valvola", cost: 30, sig: "onda", plug: true, f: { stanco: 6, aperto: 3 }, size: [28, 46] },
  campana: { label: "suoneria", cost: 16, sig: "vista", f: { starato: 4, aperto: 3 }, size: [60, 42] },
};
export const PART_IDS = Object.keys(PARTS) as PartKind[];

// ------------------------------------------------------------------ gli apparecchi
export type Family = "suono" | "immagini" | "giochi" | "calcolo" | "voci" | "casa";
export const FAMILIES: Record<Family, string> = { suono: "Suono", immagini: "Immagini", giochi: "Giochi", calcolo: "Calcolo", voci: "Voci lontane", casa: "Casa" };
export const FAMILY_IDS = Object.keys(FAMILIES) as Family[];
export type Node = { id: string; kind: PartKind; name: string; x: number; y: number; from: string[] };
/** Quello che si vede o si sente da fuori: che cosa dice quando non arriva niente, e quando arriva poco. */
export type Out = { node: string; label: string; none: string; weak: string };
export type Mod = { id: string; label: string; note: string; cost: number };
export type Model = {
  id: string; name: string; maker: string; year: number; fam: Family; val: number; rare: 0 | 1 | 2; hv?: boolean; data?: string;
  what: string; tale: string; likes: string[]; weak: string[]; nodes: Node[]; outs: Out[]; mods: [Mod, Mod]; use: string;
  board: { x: number; y: number; w: number; h: number; c: string; silk: string };
};
export type ModelId = string;

/** Un pezzo per riga: «id tipo x,y nome < da, da». */
const N = (s: string): Node[] => s.trim().split("\n").map((l) => {
  const m = l.trim().match(/^(\w+) (\w+) (\d+),(\d+) ([^<]+?)(?: < (.+))?$/);
  if (!m) throw new Error(`riga storta: ${l}`);
  return { id: m[1]!, kind: m[2] as PartKind, x: Number(m[3]), y: Number(m[4]), name: m[5]!, from: m[6] ? m[6].split(/, */) : [] };
});
const B = (x: number, y: number, w: number, h: number, c: string, silk: string) => ({ x, y, w, h, c, silk });
const O = (node: string, label: string, none: string, weak: string): Out => ({ node, label, none, weak });
const M = (id: string, label: string, note: string, cost: number): Mod => ({ id, label, note, cost });

export const MODELS: Model[] = [
  // ---------------- suono
  { id: "rondine", name: "Rondine 6", maker: "Officine Merla", year: 1962, fam: "suono", val: 150, rare: 0,
    what: "Radio a sei transistor, con la custodia di cuoio e un manico che ha visto molte spiagge.",
    tale: "La vendevano con una frase sola: «Pesa meno del tuo pranzo». Era vero, se a pranzo mangiavi parecchio.",
    likes: ["radio", "concerto", "piante"], weak: ["vol", "pile"], use: "Ascolta le stazioni lontane",
    board: B(58, 26, 364, 216, "#a8743c", "MERLA R6"),
    nodes: N(`pile pila 112,216 Vano pile
      int interruttore 214,216 Interruttore generale < pile
      ant bobina 98,60 Bobina d'antenna
      sin variabile 166,62 Sintonia < ant
      mix transistor 232,58 Primo transistor < sin, int
      med bobina 290,60 Media frequenza < mix
      riv diodo 352,54 Diodo rivelatore < med
      vol pot 386,104 Volume < riv
      ser elettro 178,146 Condensatore di serbatoio < int
      fin transistor 256,140 Transistor finali < vol, ser
      alt altoparlante 338,186 Altoparlante < fin`),
    outs: [O("alt", "Suono", "muta come un sasso", "la voce arriva da sotto un cuscino")],
    mods: [M("onde", "Onde lunghissime", "prende anche le navi", 60), M("sera", "Quadrante che si illumina", "una lucina ambra dietro i numeri", 35)] },
  { id: "passeggio", name: "Passeggio WP-2", maker: "Nakamori", year: 1981, fam: "suono", val: 130, rare: 0,
    what: "Lettore di cassette da cintura, con due prese per le cuffie: una per te, una per chi ti cammina accanto.",
    tale: "La seconda presa la chiese un ingegnere innamorato. Nella versione dopo l'avevano già tolta.",
    likes: ["concerto", "corsa"], weak: ["cin", "tes"], use: "Cammina con la musica nelle orecchie",
    board: B(70, 24, 340, 222, "#2f6b4a", "NKM WP-2"),
    nodes: N(`pile pila 118,214 Vano pile
      tas tasti 226,214 Tasti < pile
      reg elettro 304,206 Condensatore < tas
      mot motore 112,142 Motorino < tas
      cin cinghia 190,142 Cinghia < mot
      ing ingranaggio 268,142 Perno di trascinamento < cin
      tes testina 190,78 Testina < ing
      pre chip 262,66 Preamplificatore < tes, reg
      vol pot 336,74 Volume < pre
      fin chip 344,132 Finale cuffie < vol, reg
      cuf connettore 370,196 Presa cuffie < fin`),
    outs: [O("cuf", "Cuffie", "silenzio in tutte e due le orecchie", "la musica c'è, ma è scura e lontana"), O("ing", "Nastro", "la cassetta non gira", "il nastro va piano, e cantano tutti da baritono")],
    mods: [M("bassi", "Bassi più larghi", "il marciapiede vibra un po'", 45), M("buio", "Tasti che si vedono al buio", "vernice verde, tre mani", 25)] },
  { id: "girasole", name: "Girasole 33", maker: "Fratelli Venanzi", year: 1969, fam: "suono", val: 240, rare: 0, hv: true,
    what: "Giradischi a valigetta: il coperchio è l'altoparlante, il manico è di finta tartaruga.",
    tale: "Suonò in settemila cantine. In almeno la metà, qualcuno ci appoggiò sopra un bicchiere.",
    likes: ["concerto", "tv", "cucina"], weak: ["cin", "tes"], use: "Metti un disco e abbassa le luci",
    board: B(40, 22, 400, 226, "#7a5230", "VENANZI 33"),
    nodes: N(`spi spina 78,216 Presa di corrente
      fus fusibile 140,222 Fusibile < spi
      tra trasfo 204,212 Trasformatore < fus
      dio diodo 266,222 Raddrizzatore < tra
      fil elettro 316,208 Condensatore di filtro < dio
      mot motore 84,62 Motore < fus
      cin cinghia 164,60 Cinghia < mot
      pia ingranaggio 242,62 Perno del piatto < cin
      tes testina 306,60 Puntina < pia
      ton pot 362,64 Tono < tes
      val valvola 352,142 Valvola < ton, fil
      usc trasfo 276,140 Trasformatore d'uscita < val
      alt altoparlante 180,140 Altoparlante nel coperchio < usc`),
    outs: [O("alt", "Suono", "il disco gira, la stanza no", "sembra che suonino nell'appartamento accanto"), O("pia", "Piatto", "il piatto resta fermo", "il piatto gira piano, e la cantante invecchia")],
    mods: [M("velluto", "Tappetino di velluto", "viola, ritagliato a mano", 30), M("strobo", "Puntini stroboscopici", "se stanno fermi, gira giusto", 40)] },
  { id: "polimonda", name: "Polimonda", maker: "Laboratorio Sforza", year: 1978, fam: "suono", val: 420, rare: 2,
    what: "Sintetizzatore a due ottave, con le manopole che nessuno ha mai girato tutte.",
    tale: "Ne costruirono novanta, a mano. Ognuno suona un po' diverso, e chi ne ha uno giura che il suo sia quello giusto.",
    likes: ["concerto", "tracker", "saldatore"], weak: ["osc", "man"], use: "Cerca un suono che non esiste ancora",
    board: B(36, 20, 408, 230, "#28405e", "SFORZA PM-2"),
    nodes: N(`spi spina 74,216 Alimentatore
      fus fusibile 136,222 Fusibile < spi
      reg regolatore 184,208 Regolatore < fus
      fil elettro 226,208 Condensatore < reg
      tas tasti 100,144 Tastiera < reg
      osc chip 104,60 Oscillatore < tas, fil
      man pot 170,60 Manopola dell'onda < osc
      flt chip 238,60 Filtro < man, fil
      inv chip 312,60 Inviluppo < tas
      vca transistor 370,62 Amplificatore a transistor < flt, inv
      mem memoria 214,144 Memoria dei suoni < reg
      cpu chip 298,144 Logica dei tasti < mem, tas
      usc connettore 384,146 Presa d\'uscita < vca, cpu
      led lampada 300,210 Spia < fil`),
    outs: [O("usc", "Suono", "premi, e non succede niente", "una nota sola, sottile, un po' stonata"), O("led", "Spia", "la spia è spenta", "la spia è fioca")],
    mods: [M("caos", "Manopola del caos", "non c'è scritto che cosa fa", 90), M("legno", "Fianchi di noce", "pesa un chilo in più, suona uguale", 70)] },
  { id: "tamburo", name: "Tamburo TR-5", maker: "Nakamori", year: 1983, fam: "suono", val: 330, rare: 1,
    what: "Batteria elettronica con sedici tasti colorati e un rullante che sembra uno starnuto.",
    tale: "Nel suo anno non la voleva nessuno: «non sembra una batteria vera». Vent'anni dopo, tutti cercavano proprio quello starnuto.",
    likes: ["tracker", "concerto", "karaoke"], weak: ["pas", "ram"], use: "Programma un ritmo per la giornata",
    board: B(44, 22, 392, 226, "#33363e", "NKM TR-5"),
    nodes: N(`spi spina 82,214 Alimentatore
      reg regolatore 138,206 Regolatore < spi
      fil elettro 180,206 Condensatore < reg
      qua quarzo 92,62 Quarzo < reg
      cpu cpu 168,66 Processore < qua, fil
      pas tasti 266,210 Sedici passi < reg
      ram memoria 250,60 Memoria dei ritmi < reg
      cas transistor 92,136 Grancassa < cpu, pas, ram
      rul transistor 148,136 Rullante < cpu, pas, ram
      pia chip 216,136 Piatti < cpu, pas, ram
      mix chip 302,136 Miscelatore < cas, rul, pia
      vol pot 372,136 Volume < mix
      usc connettore 372,206 Presa d\'uscita < vol
      led schermo 368,68 Fila di luci < cpu`),
    outs: [O("usc", "Suono", "sedici tasti, zero colpi", "il ritmo c'è, ma ha il raffreddore"), O("led", "Luci", "la fila di luci è buia", "le luci corrono, ma pallide")],
    mods: [M("campana", "Campanaccio più forte", "sempre più forte", 55), M("swing", "Un filo in ritardo", "apposta: così sembra vivo", 50)] },
  // ---------------- immagini
  { id: "cubo", name: "Cubo 9", maker: "Telluria", year: 1974, fam: "immagini", val: 260, rare: 0, hv: true,
    what: "Televisore portatile da nove pollici, arancione, con l'antenna che punge.",
    tale: "Pesava otto chili e lo chiamavano portatile. Chi lo comprava aveva una cucina, una partita e braccia forti.",
    likes: ["tv", "cucina", "giochi"], weak: ["tub", "fil"], use: "Guarda la prova tecnica di trasmissione",
    board: B(30, 18, 420, 234, "#9a7a44", "TELLURIA C9"),
    nodes: N(`spi spina 68,222 Presa di corrente
      fus fusibile 126,228 Fusibile < spi
      tra trasfo 186,214 Trasformatore < fus
      dio diodo 244,228 Raddrizzatore < tra
      fil elettro 288,212 Condensatore grande < dio
      ant connettore 72,42 Presa d'antenna
      sin variabile 74,96 Cambio canale < ant, fil
      med chip 142,60 Media frequenza < sin
      vid transistor 206,58 Stadio video < med, fil
      rig trasfo 210,136 Trasformatore di riga < fil
      tub tubo 340,96 Cinescopio < vid, rig
      aud chip 140,130 Audio < med
      alt altoparlante 390,206 Altoparlante < aud, fil`),
    outs: [O("tub", "Immagine", "un puntino bianco, poi buio", "si vede, ma come d'inverno alle cinque"), O("alt", "Suono", "muoiono tutti in silenzio", "le voci gracchiano")],
    mods: [M("fosfori", "Fosfori ambra", "ogni film diventa un tramonto", 80), M("antenna", "Antenna a farfalla", "prende tre canali in più, uno in una lingua ignota", 40)] },
  { id: "occhio", name: "Occhio 8", maker: "Lumen Ottica", year: 1986, fam: "immagini", val: 300, rare: 1, data: "il nastro di una festa",
    what: "Videocamera da spalla: dentro c'è una cassetta, fuori una data che lampeggia sempre.",
    tale: "Metà dei filmati girati con questa inizia con la stessa frase: «Ma è accesa?»",
    likes: ["foto", "tv", "cane"], weak: ["tam", "obi"], use: "Riprendi due minuti di mondo",
    board: B(42, 22, 396, 226, "#26506e", "LUMEN V8"),
    nodes: N(`pac pila 92,214 Pacco batteria
      reg regolatore 160,206 Regolatore < pac
      fil elettro 202,206 Condensatore < reg
      obi sensore 78,62 Lente dell'obiettivo
      ccd sensore 134,62 Occhio elettronico < obi, reg
      cpu cpu 208,66 Processore < ccd, fil
      mir schermo 306,62 Mirino < cpu
      mot motore 86,138 Motorino < reg
      ing ingranaggio 146,140 Caricamento < mot
      tam testina 206,140 Tamburo delle testine < ing, cpu
      nas chip 276,138 Segnale del nastro < tam, fil
      usc connettore 356,138 Uscita video < nas
      mic sensore 398,64 Microfono < reg
      aud chip 356,206 Audio < mic, fil`),
    outs: [O("mir", "Mirino", "nel mirino è notte", "nel mirino c'è nebbia"), O("usc", "Nastro", "schermo blu", "strisce, e sotto le strisce qualcuno che ride"), O("aud", "Audio", "il filmino è muto", "le voci arrivano dal fondo di un tubo")],
    mods: [M("notte", "Visione al buio", "tutto verde, un po' inquietante", 85), M("data", "La data smette di lampeggiare", "ci hanno provato in tanti", 30)] },
  { id: "lampo", name: "Lampo", maker: "Lumen Ottica", year: 1977, fam: "immagini", val: 210, rare: 1, hv: true,
    what: "Macchina fotografica istantanea: scatta, ronza, e ti dà una cartolina ancora bagnata.",
    tale: "Tutti scuotono la foto. Non serve a niente, e il manuale lo dice in grassetto a pagina due.",
    likes: ["foto", "gatto", "spesa"], weak: ["rul", "fla"], use: "Scatta una foto e regalala",
    board: B(66, 26, 348, 218, "#6e5a34", "LUMEN IST"),
    nodes: N(`pac pila 116,210 Batteria nella cartuccia
      scat interruttore 196,214 Pulsante di scatto < pac
      fot sensore 100,62 Esposimetro < pac
      log chip 172,60 Logica < fot, scat
      ott sensore 244,64 Otturatore < log
      car bobina 116,136 Bobina del flash < pac
      ele elettro 168,132 Condensatore del flash < car
      fla lampada 222,132 Flash < ele, log
      mot motore 296,138 Motorino < log
      ing ingranaggio 356,140 Ingranaggi < mot
      rul cinghia 318,212 Rulli < ing
      led lampada 318,62 Spia di carica < ele`),
    outs: [O("ott", "Scatto", "il pulsante non fa click", "la foto esce scura"), O("fla", "Flash", "niente lampo", "un lampo timido"), O("rul", "Foto", "ronza e non esce niente", "la foto esce a metà, spiegazzata"), O("led", "Spia", "non dice mai quando è pronta", "dice «quasi»")],
    mods: [M("doppia", "Doppia esposizione", "due momenti in una cartolina sola", 60), M("bordo", "Cornice nera", "sembra subito una cosa seria", 25)] },
  { id: "nastroteca", name: "Nastroteca VR", maker: "Telluria", year: 1984, fam: "immagini", val: 230, rare: 0, data: "sei ore di televisione registrata",
    what: "Videoregistratore a caricamento dall'alto. L'orologio segna le 12:00, da sempre.",
    tale: "Il manuale dedicava undici pagine all'orologio. Nessuno è mai arrivato alla quinta.",
    likes: ["tv", "cinema", "giochi"], weak: ["cin", "ora"], use: "Registra qualcosa da vedere stanotte",
    board: B(34, 20, 412, 230, "#2f6b4a", "TELLURIA VR"),
    nodes: N(`spi spina 72,218 Alimentatore
      fus fusibile 132,224 Fusibile < spi
      reg regolatore 180,208 Regolatore < fus
      fil elettro 220,208 Condensatore < reg
      mot motore 74,60 Motore < reg
      cin cinghia 150,60 Cinghia < mot
      ing ingranaggio 226,62 Carrello < cin
      tes testina 286,60 Testine < ing
      cpu cpu 88,138 Processore < reg
      tas tasti 176,138 Tasti < reg
      seg chip 262,132 Segnale < tes, fil
      usc connettore 332,132 Uscita video < seg
      ora schermo 382,64 Orologio a cifre < cpu
      tim chip 318,208 Programmatore < cpu, tas`),
    outs: [O("usc", "Immagine", "schermo nero", "l'immagine balla, e la neve cade anche d'estate"), O("ora", "Orologio a cifre", "l'orologio è spento", "le 12:00, ma così deboli che sembrano le 11:00"), O("tim", "Programmazione", "non registra niente", "registra, ma il canale sbagliato")],
    mods: [M("ora", "Orologio che si mette da solo", "nessuno ci crede", 60), M("muto", "Salta la pubblicità", "ogni tanto salta anche il finale", 75)] },
  // ---------------- giochi
  { id: "astro", name: "Astro Duo", maker: "Kobold", year: 1982, fam: "giochi", val: 220, rare: 0,
    what: "Console con le cartucce, due levette e un legno finto che non inganna nessuno.",
    tale: "Il gioco più venduto si chiamava «Quadrato». Eri un quadrato.",
    likes: ["giochi", "bbs", "scacchi"], weak: ["slo", "lev"], use: "Una partita, una sola",
    board: B(44, 20, 392, 230, "#2f6b4a", "KOBOLD AD-1"),
    nodes: N(`spi spina 82,216 Alimentatore
      int interruttore 142,218 Interruttore generale < spi
      reg regolatore 190,208 Regolatore < int
      fil elettro 230,208 Condensatore < reg
      qua quarzo 86,60 Quarzo < reg
      cpu cpu 160,66 Processore < qua, slo, fil
      slo memoria 252,56 Presa delle cartucce < reg
      ram memoria 252,102 Memoria < reg
      gra chip 176,138 Grafica < cpu, ram
      son chip 100,138 Suono < cpu
      lev tasti 380,206 Levette < reg
      ing chip 306,146 Lettura dei comandi < lev, cpu
      usc connettore 382,66 Uscita TV < gra`),
    outs: [O("usc", "Immagine", "lo schermo resta grigio", "i colori sono quelli di un sogno"), O("son", "Suono", "esplosioni silenziose", "le esplosioni sembrano bolle"), O("ing", "Comandi", "la levetta non comanda niente", "si va solo a sinistra")],
    mods: [M("vite", "Interruttore «vite infinite»", "bara, ma con eleganza", 70), M("noce", "Legno vero", "stavolta inganna", 45)] },
  { id: "tascabile", name: "Tascabile Zero", maker: "Kobold", year: 1989, fam: "giochi", val: 180, rare: 0,
    what: "Gioco portatile con lo schermo verde oliva. Al sole si vede benissimo, all'ombra si immagina.",
    tale: "Uno è sopravvissuto a un incendio. Fuori è un sasso nero, dentro suona ancora la musichetta.",
    likes: ["giochi", "spesa", "carte"], weak: ["sch", "pile"], use: "Batti il tuo record in sala d'attesa",
    board: B(116, 14, 248, 242, "#2f6b4a", "KOBOLD TZ"),
    nodes: N(`pile pila 172,232 Vano pile
      int interruttore 250,232 Interruttore generale < pile
      reg elettro 306,222 Condensatore < int
      qua quarzo 332,152 Quarzo < reg
      cpu cpu 238,142 Processore < qua, car, reg
      car memoria 170,42 Presa delle cartucce < int
      ram memoria 162,142 Memoria < reg
      fla connettore 260,102 Nastro dello schermo < cpu, ram
      sch schermo 280,52 Schermo < fla
      tas tasti 168,190 Croce e pulsanti < int
      ing resistenza 248,190 Lettura dei tasti < tas
      vol pot 340,106 Volume < cpu`),
    outs: [O("sch", "Schermo", "uno schermo color oliva, vuoto", "mancano tre righe, sempre quelle dove passa il nemico"), O("ing", "Pulsanti", "la croce non risponde", "salta solo se glielo chiedi due volte"), O("vol", "Musica", "la musichetta non parte", "la musichetta ha le pile scariche nell'anima")],
    mods: [M("luce", "Schermo retroilluminato", "finalmente anche di notte", 75), M("turbo", "Tasto turbo", "per i pollici stanchi", 40)] },
  { id: "robi", name: "Robi", maker: "Giocattoli Pavan", year: 1967, fam: "giochi", val: 190, rare: 1,
    what: "Robot di latta che cammina, lampeggia e sbatte contro i muri con molta convinzione.",
    tale: "Sulla scatola c'era scritto «obbedisce». Non specificava a chi.",
    likes: ["gatto", "saldatore", "giochi"], weak: ["ing", "occ"], use: "Lascialo camminare sul banco",
    board: B(86, 24, 308, 220, "#7d8894", "PAVAN 67"),
    nodes: N(`pile pila 138,214 Vano pile
      int interruttore 222,216 Levetta sulla schiena < pile
      rel rele 284,212 Relè del passo < int
      mot motore 128,136 Motorino < rel
      ing ingranaggio 194,136 Ingranaggi < mot
      gam ingranaggio 256,136 Gambe < ing
      cam ingranaggio 318,136 Camma delle braccia < ing
      occ lampada 146,58 Occhi < int
      lam rele 206,58 Lampeggiatore < int
      pet lampada 262,58 Luce sul petto < lam
      voc altoparlante 340,68 Ronzatore < lam`),
    outs: [O("gam", "Passo", "resta fermo, con dignità", "cammina in cerchio"), O("cam", "Braccia", "le braccia pendono", "saluta con un braccio solo"), O("occ", "Occhi", "occhi spenti", "occhi stanchi"), O("pet", "Petto", "la luce sul petto non lampeggia", "la luce sul petto si vede solo al buio"), O("voc", "Voce", "non dice «bzzt»", "dice «bz»")],
    mods: [M("molla", "Carica a molla di riserva", "cammina anche senza pile, ma offeso", 40), M("frase", "Una seconda parola", "dice «bzzt» e anche «bzzzt»", 55)] },
  { id: "cabina", name: "Scheda da cabinato", maker: "Kobold", year: 1980, fam: "giochi", val: 380, rare: 2,
    what: "La scheda di un gioco da sala, grande come un vassoio. Il mobile l'hanno buttato, lei no.",
    tale: "Nella memoria c'è ancora la classifica dell'ultima estate. In cima, tre lettere che nessuno ha saputo spiegare.",
    likes: ["giochi", "bar", "saldatore"], weak: ["rom", "pet"], use: "Rivedi la classifica dell'ultima estate", data: "la classifica dell'ultima estate",
    board: B(26, 16, 428, 238, "#2a5a3a", "KOBOLD ARCADE"),
    nodes: N(`pet connettore 76,234 Pettine di collegamento
      fus fusibile 148,234 Fusibile < pet
      reg regolatore 206,218 Regolatore < fus
      fil elettro 246,218 Condensatore < reg
      qua quarzo 62,48 Quarzo < reg
      cpu cpu 132,56 Processore < qua, rom, fil
      rom memoria 214,48 Memoria del gioco < reg
      cla memoria 214,92 Memoria della classifica < reg
      spr chip 84,124 Figure < cpu
      sfo chip 160,132 Sfondi < cpu
      mis chip 244,136 Miscelatore video < spr, sfo
      col chip 326,128 Colori < mis
      vid connettore 402,128 Uscita video < col
      son chip 306,56 Suono < cpu
      amp transistor 364,58 Amplificatore < son, fil
      alt connettore 412,60 Uscita audio < amp
      get tasti 352,206 Gettoniera e tasti < reg`),
    outs: [O("vid", "Immagine", "schermo nero", "gli sfondi ci sono, gli eroi no"), O("alt", "Suono", "nessuna fanfara", "la fanfara è una zanzara"), O("get", "Gettoni", "ingoia e non dà credito", "un gettone su tre"), O("cla", "Classifica", "la classifica è vuota", "mancano due lettere al primo posto")],
    mods: [M("libero", "Partita gratis", "la fessura del gettone ringrazia", 90), M("lento", "Metà velocità", "per capire finalmente il livello sei", 60)] },
  // ---------------- calcolo
  { id: "libra", name: "Libra 64", maker: "Aurora", year: 1983, fam: "calcolo", val: 280, rare: 0, data: "un romanzo mai finito",
    what: "Computer di casa con la tastiera marrone. Si accende e chiede educatamente che cosa vuoi fare.",
    tale: "Lo compravano per i compiti. Il contabile dell'Aurora calcolò che i compiti erano lo zero virgola quattro per cento.",
    likes: ["codice", "giochi", "bbs"], weak: ["reg", "tas"], use: "Scrivi dieci righe di programma",
    board: B(30, 18, 420, 234, "#2f6b4a", "AURORA L64"),
    nodes: N(`spi spina 70,222 Alimentatore
      int interruttore 128,226 Interruttore generale < spi
      reg regolatore 176,212 Regolatore < int
      fil elettro 216,212 Condensatore < reg
      qua quarzo 64,46 Quarzo < reg
      cpu cpu 136,54 Processore < qua, rom, fil
      rom memoria 220,46 Memoria fissa < reg
      ram memoria 220,92 Memoria < reg
      vid chip 132,126 Grafica < cpu, ram
      tvu connettore 64,126 Uscita TV < vid
      son chip 302,54 Suono < cpu
      alt connettore 384,50 Uscita audio < son
      tas tasti 368,212 Tastiera < reg
      por chip 300,136 Porte di comando < tas, cpu
      nas connettore 388,136 Presa del registratore < por`),
    outs: [O("tvu", "Immagine", "lo schermo resta nero", "si accende, ma è pieno di punti interrogativi"), O("alt", "Suono", "non fa «bip»", "fa «bp»"), O("nas", "Tasti e nastro", "scrivi, e non esce niente", "la lettera E non c'è più, e il nastro si perde a metà")],
    mods: [M("veloce", "Caricatore veloce", "da undici minuti a due", 70), M("reset", "Pulsante di ripartenza", "evita di staccare la spina ogni volta", 20)] },
  { id: "valigia", name: "Valigia 286", maker: "Pacifica", year: 1987, fam: "calcolo", val: 360, rare: 1, data: "la contabilità di tre anni",
    what: "Computer portatile da undici chili, con lo schermo arancione e la maniglia rinforzata.",
    tale: "La pubblicità mostrava un uomo sorridente che lo portava in aereo. L'attore cambiò mestiere e schiena.",
    likes: ["codice", "irc", "legge"], weak: ["dis", "fil"], use: "Rimetti in ordine le tue carte",
    board: B(28, 18, 424, 234, "#24584e", "PACIFICA 286"),
    nodes: N(`spi spina 68,222 Alimentatore
      fus fusibile 126,228 Fusibile < spi
      reg regolatore 176,212 Regolatore < fus
      fil elettro 216,212 Condensatore < reg
      bat pila 296,222 Pila dell'orologio
      qua quarzo 62,46 Quarzo < reg
      cpu cpu 134,54 Processore < qua, bios, fil
      bios memoria 218,46 Memoria di avvio < bat, reg
      ram memoria 218,92 Memoria < reg
      ctr chip 100,128 Controllo del disco < cpu
      mot motore 178,150 Motore del disco < reg
      dis testina 246,150 Testina del disco < mot, ctr
      vid chip 308,58 Grafica < cpu, ram
      sch schermo 394,64 Schermo al plasma < vid, fil
      tas tasti 384,146 Tastiera < reg`),
    outs: [O("sch", "Schermo", "arancione spento, cioè nero", "le lettere si leggono solo di profilo"), O("dis", "Disco", "il disco non parte", "il disco gratta e legge una parola su due"), O("tas", "Tastiera", "i tasti non scrivono", "scrive tutto due volte")],
    mods: [M("silenzio", "Ventola silenziosa", "adesso si sente solo il disco", 50), M("ambra", "Caratteri più grandi", "si leggono anche dal corridoio", 35)] },
  { id: "aghi", name: "Aghi 24", maker: "Pacifica", year: 1985, fam: "calcolo", val: 170, rare: 0,
    what: "Stampante ad aghi. Quando lavora lo sanno anche al piano di sotto.",
    tale: "Un ufficio la usò per nove anni senza spegnerla mai. Quando si fermò, tre persone chiesero che cosa fosse quel silenzio.",
    likes: ["ansi", "legge", "codice"], weak: ["cin", "tes"], use: "Stampa uno striscione",
    board: B(38, 20, 404, 230, "#8a6a34", "PACIFICA A24"),
    nodes: N(`spi spina 76,218 Presa di corrente
      fus fusibile 136,224 Fusibile < spi
      reg regolatore 186,210 Regolatore < fus
      fil elettro 226,210 Condensatore < reg
      qua quarzo 70,48 Quarzo < reg
      cpu cpu 142,54 Processore < qua, fil, por
      por connettore 74,96 Presa parallela < reg
      pil transistor 210,56 Pilota degli aghi < cpu
      mot motore 90,150 Motore del carrello < cpu
      cin cinghia 170,150 Cinghia < mot
      tes testina 272,60 Testina a 24 aghi < pil, cin
      tra motore 256,148 Motore della carta < cpu
      rul ingranaggio 318,148 Rullo < tra
      tas tasti 372,214 Pulsanti < reg
      spi2 lampada 372,62 Spia «in linea» < cpu, tas`),
    outs: [O("tes", "Stampa", "fogli bianchissimi", "a ogni riga manca il piano di mezzo"), O("rul", "Carta", "la carta non si muove", "la carta sale storta"), O("spi2", "Spia", "non è in linea", "è in linea, ma con riserva")],
    mods: [M("piano", "Modo notturno", "la metà del rumore, il doppio del tempo", 45), M("rosso", "Nastro a due colori", "finalmente gli interessi in rosso", 30)] },
  { id: "conto", name: "Abaco C-12", maker: "Aurora", year: 1976, fam: "calcolo", val: 120, rare: 0,
    what: "Calcolatrice da tavolo con le cifre verdi. Fa le quattro operazioni e un piccolo sospiro.",
    tale: "Capovolto, 1705 diventa «SOLI». L'hanno scoperto contemporaneamente in tutte le scuole del mondo.",
    likes: ["scacchi", "legge", "carte"], weak: ["dis", "tas"], use: "Fai due conti con calma",
    board: B(84, 28, 312, 212, "#7a5e30", "AURORA C12"),
    nodes: N(`spi spina 124,204 Alimentatore
      int interruttore 184,208 Interruttore generale < spi
      ele elettro 230,198 Condensatore < int
      osc bobina 128,68 Oscillatore < ele
      cpu chip 200,68 Chip dei conti < osc, ele, tas
      tas tasti 150,132 Tasti < int
      pil transistor 260,70 Pilota delle cifre < cpu
      alt trasfo 256,138 Elevatore < ele
      dis schermo 336,74 Cifre verdi < pil, alt
      vir lampada 312,196 Spia dell'errore < cpu`),
    outs: [O("dis", "Cifre", "nessuna cifra", "gli 8 sembrano 0"), O("vir", "Errore", "la spia non si accende mai, nemmeno dividendo per zero", "la spia è sempre un po' preoccupata")],
    mods: [M("radice", "Tasto della radice", "era previsto e non collegato", 35), M("rosse", "Cifre rosse", "fa subito bilancio in perdita", 40)] },
  // ---------------- voci lontane
  { id: "bigrigio", name: "Bigrigio", maker: "Società dei Telefoni", year: 1965, fam: "voci", val: 110, rare: 0,
    what: "Telefono a disco, grigio in due toni. Pesa quanto basta per chiudere una discussione.",
    tale: "Non era tuo: te lo prestava la Società. Tecnicamente lo rivorrebbero ancora.",
    likes: ["telefono", "cucina", "legge"], weak: ["dis", "for"], use: "Chiama qualcuno senza un motivo",
    board: B(84, 26, 312, 216, "#6c6456", "S.D.T. 65"),
    nodes: N(`lin connettore 124,214 Attacco alla linea
      for rele 192,210 Forcella < lin
      dis ingranaggio 128,72 Disco dei numeri < for
      con interruttore 184,72 Contatti del disco < dis
      bob trasfo 184,142 Bobina di linea < for
      mic sensore 254,74 Microfono < bob
      ric altoparlante 340,82 Ricevitore < bob
      cam campana 340,166 Campanelli < res
      res resistenza 256,210 Resistenza di linea < lin
      usc connettore 256,142 Cordone < mic, con`),
    outs: [O("ric", "Ascolto", "nessun segnale di libero", "chi chiama sembra sulla luna"), O("usc", "Voce e numeri", "non ti sentono", "ti sentono, e sbagli sempre numero"), O("cam", "Suoneria", "non squilla", "squilla come un cucchiaino")],
    mods: [M("cuculo", "Suona come un cuculo", "la prima volta fa ridere", 35), M("lungo", "Cordone di sei metri", "si arriva fino al frigorifero", 20)] },
  { id: "eco", name: "Eco 2", maker: "Nakamori", year: 1985, fam: "voci", val: 140, rare: 0, data: "undici messaggi non ascoltati",
    what: "Segreteria telefonica a due cassette: una parla lei, l'altra ascolta.",
    tale: "Il messaggio registrato dal precedente proprietario c'è ancora. Ha una voce molto più bella della tua.",
    likes: ["irc", "telefono", "tv"], weak: ["cin", "tes"], use: "Riascolta i messaggi vecchi",
    board: B(54, 22, 372, 226, "#2f6b4a", "NKM ECO-2"),
    nodes: N(`spi spina 92,214 Alimentatore
      reg regolatore 150,206 Regolatore < spi
      fil elettro 192,206 Condensatore < reg
      lin connettore 98,48 Presa del telefono
      squ rele 166,54 Relè di risposta < lin, reg
      cpu chip 236,54 Logica < squ, fil
      mot motore 96,130 Motorino < cpu
      cin cinghia 176,130 Cinghia < mot
      tes testina 252,130 Testina < cin
      amp chip 320,130 Amplificatore < tes, fil
      alt altoparlante 374,206 Altoparlante < amp
      con schermo 366,60 Contatore dei messaggi < cpu
      tas tasti 278,208 Tasti < reg`),
    outs: [O("alt", "Messaggi", "«bip», e poi niente", "sono tutti messaggi di qualcuno sott'acqua"), O("con", "Contatore", "il contatore è spento", "segna 0, ma con un'aria poco sincera"), O("tas", "Tasti", "«ascolta» non ascolta", "«cancella» funziona, purtroppo solo lui")],
    mods: [M("saluto", "Risposta con la musica", "chi chiama resta in linea per ascoltarla", 40), M("filtro", "Riconosce chi insiste", "alla terza volta non risponde", 60)] },
  { id: "bip", name: "Bip", maker: "Telluria", year: 1988, fam: "voci", val: 100, rare: 0, data: "gli ultimi numeri ricevuti",
    what: "Cercapersone da cintura. Fa un rumore solo, e quel rumore vuol dire: trova un telefono.",
    tale: "Lo portavano i medici, gli idraulici e chi voleva sembrare un medico o un idraulico.",
    likes: ["irc", "corsa", "bar"], weak: ["pila", "ant"], use: "Tienilo acceso, non si sa mai",
    board: B(108, 26, 264, 218, "#2f6b4a", "TELLURIA BP"),
    nodes: N(`pila pila 158,214 Pila
      int interruttore 236,214 Interruttore generale < pila
      fil elettro 288,204 Condensatore < int
      ant bobina 142,58 Antenna interna
      ric transistor 192,60 Ricevitore < ant, fil
      qua quarzo 142,130 Quarzo < fil
      dec chip 252,60 Decodificatore < ric, qua
      mem memoria 212,134 Memoria dei numeri < dec
      sch schermo 314,132 Riga di cristalli < mem
      vib motore 340,202 Vibrazione < dec
      bee lampada 330,58 Cicalino < dec`),
    outs: [O("sch", "Numeri", "la riga è vuota", "manca sempre una cifra, mai la stessa"), O("bee", "Bip", "non fa bip", "fa b"), O("vib", "Vibrazione", "non vibra", "vibra come chi ha freddo")],
    mods: [M("sveglia", "Anche sveglia", "tanto suonava comunque alle sei", 25), M("melodia", "Tre note invece di una", "la gente si gira", 30)] },
  { id: "mattone", name: "Mattone GT", maker: "Pacifica", year: 1987, fam: "voci", val: 320, rare: 1, data: "novantanove numeri in rubrica",
    what: "Telefono senza fili, nel senso che il filo non c'è. Il resto c'è tutto, e pesa otto etti.",
    tale: "Trenta minuti di conversazione, dieci ore di ricarica. La gente imparò a dire le cose importanti per prime.",
    likes: ["telefono", "bar", "spesa"], weak: ["bat", "ant"], use: "Fatti vedere mentre telefoni",
    board: B(98, 14, 284, 242, "#24584e", "PACIFICA GT"),
    nodes: N(`bat pila 148,232 Pacco batteria
      reg regolatore 214,222 Regolatore < bat
      fil elettro 256,222 Condensatore < reg
      ant bobina 128,46 Antenna
      ric chip 194,46 Ricevitore < ant, fil
      tra transistor 254,48 Trasmettitore < ant, cpu
      qua quarzo 130,100 Quarzo < reg
      cpu cpu 200,106 Processore < qua, rub, fil
      rub memoria 146,158 Rubrica < reg
      tas tasti 236,168 Tasti di gomma < reg
      led schermo 326,46 Cifre rosse < cpu, tas
      mic sensore 292,104 Microfono < tra
      cor altoparlante 336,166 Ricevitore a orecchio < ric`),
    outs: [O("led", "Cifre", "cifre spente", "si legge il prefisso, il resto si indovina"), O("cor", "Ascolto", "silenzio", "voci dal fondo di un secchio"), O("mic", "Voce", "chi ascolta sente solo il vento", "chi ascolta dice «come?»")],
    mods: [M("batteria", "Batteria doppia", "un'ora intera, e un etto in più", 70), M("custodia", "Clip da cintura", "la cintura avrebbe preferito di no", 20)] },
  // ---------------- casa
  { id: "mezzanotte", name: "Mezzanotte", maker: "Venanzi Casa", year: 1979, fam: "casa", val: 90, rare: 0,
    what: "Radiosveglia con le cifre rosse e un tasto enorme, consumato al centro.",
    tale: "Il tasto grande rimanda di nove minuti. Perché nove? Nella riunione che lo decise dormivano tutti.",
    likes: ["cucina", "tv", "radio"], weak: ["tas", "sch"], use: "Puntala un quarto d'ora prima",
    board: B(66, 26, 348, 218, "#a8743c", "VENANZI M9"),
    nodes: N(`spi spina 104,208 Presa di corrente
      tra trasfo 170,204 Trasformatore < spi
      dio diodo 228,212 Raddrizzatore < tra
      fil elettro 272,200 Condensatore < dio
      oro chip 160,64 Chip dell'orologio < fil, res
      res resistenza 104,60 Riferimento della rete < tra
      tas tasti 136,130 Tasto «ancora un po'» < fil
      sch schermo 248,68 Cifre rosse < oro
      sve rele 210,136 Contatto della sveglia < oro, tas
      sin variabile 332,64 Sintonia
      rad transistor 280,138 Radio < sin, fil
      alt altoparlante 366,170 Altoparlante < rad, sve`),
    outs: [O("sch", "Ora", "non segna l'ora", "le cifre rosse sono rosa"), O("alt", "Sveglia", "non suona, e tu arrivi tardi", "suona, ma chiedendo permesso")],
    mods: [M("dolce", "Risveglio graduale", "comincia piano: ti arrabbi piano", 40), M("dieci", "Dieci minuti invece di nove", "una piccola giustizia", 15)] },
  { id: "ticchio", name: "Ticchio", maker: "Istituto Curiel", year: 1961, fam: "casa", val: 270, rare: 2, hv: true,
    what: "Contatore di radiazioni da campo, giallo, con la lancetta e il suo ticchettio.",
    tale: "Ogni posto del mondo ticchetta un po'. Chi lo accende per la prima volta non ci crede, e lo riaccende in cucina.",
    likes: ["radio", "saldatore", "piante"], weak: ["tub", "pile"], use: "Ascolta quanto è tranquillo il mondo",
    board: B(80, 26, 320, 216, "#a8743c", "CURIEL T1"),
    nodes: N(`pile pila 132,212 Vano pile
      int interruttore 212,214 Interruttore generale < pile
      osc transistor 122,136 Vibratore < int
      ele trasfo 180,138 Elevatore < osc
      dio diodo 240,142 Raddrizzatore < ele
      acc elettro 286,132 Condensatore < dio
      tub valvola 122,68 Tubo sensibile < acc
      for transistor 178,66 Formatore di impulsi < tub, int
      sca pot 234,66 Scala < for
      lan schermo 320,66 Lancetta < sca
      tic altoparlante 346,176 Ticchettio < for`),
    outs: [O("lan", "Lancetta", "la lancetta dorme", "la lancetta trema e non decide"), O("tic", "Ticchettio", "nemmeno un tic", "un tic ogni tanto, come un pensiero")],
    mods: [M("muto", "Interruttore del ticchettio", "per chi si agita", 25), M("lume", "Lancetta fluorescente", "vernice moderna, di quella buona", 35)] },
  { id: "tostino", name: "Tostino Duo", maker: "Venanzi Casa", year: 1971, fam: "casa", val: 80, rare: 0, hv: true,
    what: "Tostapane cromato a due fette, con il termostato che ha un carattere.",
    tale: "Due tacche: «chiaro» e «carbone». Le altre quattro sulla manopola sono decorative.",
    likes: ["cucina", "spesa", "cane"], weak: ["ter", "mol"], use: "Prepara il pane per chi passa",
    board: B(78, 28, 324, 212, "#8f959c", "VENANZI T2"),
    nodes: N(`spi spina 118,208 Presa di corrente
      lev interruttore 184,210 Leva < spi
      ter rele 246,206 Termostato < lev
      man pot 312,206 Manopola della doratura < ter
      re1 resistenza 134,72 Resistenza di sinistra < lev
      re2 resistenza 134,120 Resistenza di destra < lev
      cal bobina 200,96 Calore sulla prima fetta < re1
      cal2 bobina 252,96 Calore sulla seconda fetta < re2
      mag bobina 252,152 Elettrocalamita < ter, man
      mol ingranaggio 322,132 Molla del carrello < mag
      spa lampada 338,64 Spia < lev`),
    outs: [O("cal", "Prima fetta", "esce bianca", "esce tiepida"), O("cal2", "Seconda fetta", "esce bianca", "tostata da un lato solo"), O("mol", "Carrello", "il pane non torna su", "il pane salta sul lampadario"), O("spa", "Spia", "la spia è spenta", "la spia è pallida")],
    mods: [M("faccia", "Stampa una faccina", "sul pane, ogni mattina", 35), M("campanello", "Campanello a fine cottura", "un «din» da grande albergo", 20)] },
];
export const modelById = new Map(MODELS.map((m) => [m.id, m]));
export const nodeOf = (m: Model, id: string) => m.nodes.find((n) => n.id === id);

/** Dove stanno le cose da salvare, negli apparecchi che ne hanno. */
export const DATA_NODE: Record<ModelId, string> = { occhio: "tam", nastroteca: "tes", cabina: "cla", libra: "ram", valigia: "dis", eco: "tes", bip: "mem", mattone: "rub" };

// ------------------------------------------------------------------ che cosa arriva dove
/** 0 niente, 1 poco, 1.25 storto, 1.5 va e viene, 2 bene. */
export type Val = 0 | 1 | 1.25 | 1.5 | 2;
const SELF: Record<Fault, Val> = { aperto: 0, corto: 0, stanco: 1, starato: 1.25, saldatura: 1.5, ossido: 1.5 };
export type Faults = Record<string, Fault>;
/** Quanto esce da ogni pezzo. Un corto spegne tutto quello che vive della stessa alimentazione. */
export function solve(m: Model, f: Faults): Record<string, Val> {
  const out: Record<string, Val> = {};
  const short = Object.values(f).includes("corto");
  const fed = (id: string): boolean => { const n = nodeOf(m, id)!; return n.from.length === 0 ? PARTS[n.kind].sig === "volt" || n.kind === "connettore" : n.from.some(fed); };
  const val = (id: string, way: string[] = []): Val => {
    if (out[id] !== undefined) return out[id]!;
    if (way.includes(id)) return 2;
    const n = nodeOf(m, id)!;
    let v = f[id] ? SELF[f[id]!] : 2;
    for (const p of n.from) v = Math.min(v, val(p, [...way, id])) as Val;
    if (short && fed(id)) v = 0;
    return (out[id] = v);
  };
  for (const n of m.nodes) val(n.id);
  return out;
}
export type OutState = { node: string; label: string; v: Val; says: string };
export const OFF: Record<number, string> = { 1.25: "funziona, ma storto", 1.5: "va, poi non va, poi va" };
export const outsOf = (m: Model, f: Faults): OutState[] => { const v = solve(m, f); return m.outs.map((o) => ({ node: o.node, label: o.label, v: v[o.node]!, says: v[o.node] === 2 ? "a posto" : v[o.node] === 0 ? o.none : v[o.node] === 1 ? o.weak : OFF[v[o.node]!]! })); };
/** Chi sta sulla stessa linea di un pezzo: chi lo alimenta, e chi mangia allo stesso tavolo. */
export const lineOf = (m: Model, id: string) => { const n = nodeOf(m, id)!; return [id, ...n.from, ...m.nodes.filter((x) => x.id !== id && x.from.some((p) => n.from.includes(p))).map((x) => x.id)]; };

// ------------------------------------------------------------------ gli strumenti
export type Tool = "lente" | "tester" | "mano" | "oscillo" | "termo";
export const TOOLS: Record<Tool, { label: string; min: number; cost: number; note: string; sig: Sig[] }> = {
  lente: { label: "Lente", min: 2, cost: 0, note: "guarda da vicino un pezzo e quelli attorno: crepe, croste, bruciature", sig: [] },
  tester: { label: "Tester", min: 3, cost: 0, note: "dice se la corrente arriva, e quanta", sig: ["volt"] },
  mano: { label: "Mano e orecchio", min: 2, cost: 0, note: "per le cose che girano, si accendono o suonano", sig: ["moto", "vista"] },
  oscillo: { label: "Oscilloscopio", min: 3, cost: 480, note: "disegna i segnali che il tester non vede", sig: ["onda"] },
  termo: { label: "Termocamera", min: 4, cost: 620, note: "fa vedere chi scalda troppo: i corti non hanno più segreti", sig: [] },
};
export const TOOL_IDS = Object.keys(TOOLS) as Tool[];
/** Le cose che rendono il lavoro più facile: si comprano una volta. */
export type Gear = "stazione" | "limite" | "cassetti" | "ultra" | "braccio" | "lampada";
export const GEAR: Record<Gear, { label: string; cost: number; note: string }> = {
  limite: { label: "Alimentatore da banco", cost: 350, note: "con un corto si ferma da solo: i fusibili non saltano più" },
  stazione: { label: "Stazione saldante", cost: 540, note: "la finestra buona è larga il doppio" },
  braccio: { label: "Terza mano", cost: 160, note: "cambiare un pezzo costa due minuti di meno" },
  ultra: { label: "Vaschetta a ultrasuoni", cost: 420, note: "pulire e regolare costa la metà del tempo" },
  cassetti: { label: "Cassettiera da sessanta", cost: 240, note: "ci stanno più ricambi, e quelli comprati al volo costano il giusto" },
  lampada: { label: "Lampada con la lente", cost: 280, note: "la lente vede più lontano" },
};
export const GEAR_IDS = Object.keys(GEAR) as Gear[];
/** Quello che si misura con uno strumento, detto a parole. */
export const READ: Record<Exclude<Sig, never>, Record<number, string>> = {
  volt: { 0: "zero volt", 1: "metà di quello che serve", 1.25: "la tensione c'è, ma balla", 1.5: "c'è, sparisce, torna", 2: "tensione giusta" },
  onda: { 0: "una riga piatta", 1: "un'onda bassa bassa", 1.25: "un'onda storta", 1.5: "l'onda va e viene", 2: "un'onda pulita" },
  moto: { 0: "non si muove", 1: "gira a fatica", 1.25: "gira, ma fuori centro", 1.5: "gira a scatti", 2: "gira liscio" },
  vista: { 0: "niente", 1: "appena appena", 1.25: "funziona, ma storto", 1.5: "va e viene", 2: "funziona" },
};
export const toolFor = (s: Sig): Tool => (s === "volt" ? "tester" : s === "onda" ? "oscillo" : "mano");
export const LENS_R = 74;
export const LENS_R2 = 112;

// ------------------------------------------------------------------ lo stagno
/** La punta scalda da 0 a 100 in `ms`; si stacca quando è fra lo e hi. */
export type Iron = { ms: number; lo: number; hi: number };
export type Joint = "fredda" | "buona" | "perfetta" | "bruciata";
export const JOINTS: Record<Joint, { label: string; says: string }> = {
  fredda: { label: "Fredda", says: "Lo stagno si è fermato a metà strada: una saldatura grigia e opaca. Potrebbe tenere. Potrebbe." },
  buona: { label: "Buona", says: "Un cono piccolo e lucido. Tiene." },
  perfetta: { label: "Perfetta", says: "Lo stagno si è steso da solo, come se sapesse dove andare. Perfetta." },
  bruciata: { label: "Bruciata", says: "Un filo di fumo, e il pezzo nuovo non è più nuovo. Ne serve un altro." },
};
export const JOINT_IDS = Object.keys(JOINTS) as Joint[];
export function jointAt(i: Iron, hold: number): Joint {
  const k = (hold / i.ms) * 100;
  if (k < i.lo) return "fredda";
  if (k > i.hi) return "bruciata";
  const c = (i.lo + i.hi) / 2;
  return Math.abs(k - c) <= (i.hi - i.lo) / 5 ? "perfetta" : "buona";
}

// ------------------------------------------------------------------ colori, adesivi, edizioni
export const SHELLS: Record<string, { label: string; c: string }> = {
  origine: { label: "com'è uscito di fabbrica", c: "" }, avorio: { label: "avorio", c: "#e6dcc0" }, carbone: { label: "carbone", c: "#33363e" }, ciliegia: { label: "ciliegia", c: "#b8283c" }, mandarino: { label: "mandarino", c: "#e8792a" },
  limone: { label: "limone", c: "#e8c838" }, menta: { label: "menta", c: "#7ac8a0" }, bosco: { label: "bosco", c: "#2f6b4a" }, cielo: { label: "cielo", c: "#6aa8d8" }, notte: { label: "blu notte", c: "#2a3c7a" }, glicine: { label: "glicine", c: "#9a7ac8" }, rosa: { label: "rosa antico", c: "#d88a98" },
};
export const SHELL_IDS = Object.keys(SHELLS);
export const LEDS: Record<string, { label: string; c: string }> = { ambra: { label: "ambra", c: "#ffb030" }, verde: { label: "verde", c: "#4aff8a" }, rosso: { label: "rosso", c: "#ff4a4a" }, blu: { label: "blu elettrico", c: "#5a9aff" }, viola: { label: "viola", c: "#c07aff" }, bianco: { label: "bianco", c: "#f4f6ff" } };
export const LED_IDS = Object.keys(LEDS);
export const STICKERS: Record<string, string> = {
  nessuno: "niente", stella: "una stella", cuore: "un cuore", fulmine: "un fulmine", teschio: "un teschio gentile", gatto: "un gatto", fungo: "un fungo", razzo: "un razzo", occhio: "un occhio", fiore: "un fiore", onda: "un'onda", dado: "un dado", luna: "una luna", pesce: "un pesce", freccia: "«alto»", mano: "«fatto a mano»",
};
export const STICKER_IDS = Object.keys(STICKERS);
export const PAINT_COST = 40;
export const LED_COST = 15;
export const STICK_COST = 5;
/** Le edizioni: capitano di rado, e valgono molto di più. */
export type Gem = "prova" | "oro" | "errore";
export const GEMS: Record<Gem, { label: string; note: string; x: number }> = {
  prova: { label: "esemplare di prova", note: "matricola 003, scritta a mano", x: 2.2 },
  oro: { label: "edizione dorata", note: "ne regalarono dodici, a una fiera", x: 2.8 },
  errore: { label: "errore di fabbrica", note: "il marchio è stampato a rovescio", x: 1.8 },
};
export const GEM_IDS = Object.keys(GEMS) as Gem[];

// ------------------------------------------------------------------ il banco
export type SetKey = "tappeto" | "lume" | "tazza" | "muro" | "insegna" | "amico";
export const SETUP: Record<SetKey, { label: string; opts: Record<string, { label: string; cost: number }> }> = {
  tappeto: { label: "Tappetino", opts: { verde: { label: "verde da taglio", cost: 0 }, blu: { label: "blu antistatico", cost: 60 }, sughero: { label: "sughero", cost: 45 }, nero: { label: "nero con i centimetri", cost: 70 }, rosa: { label: "rosa, senza motivo", cost: 80 }, giornale: { label: "un giornale vecchio", cost: 5 } } },
  lume: { label: "Lampada", opts: { braccio: { label: "a braccio, rossa", cost: 0 }, verde: { label: "da banchiere", cost: 110 }, nuda: { label: "una lampadina e un filo", cost: 15 }, tubo: { label: "tubo al neon", cost: 90 } } },
  tazza: { label: "Tazza", opts: { bianca: { label: "bianca, scheggiata", cost: 0 }, robot: { label: "con il robot", cost: 25 }, smalto: { label: "di smalto", cost: 30 }, the: { label: "teiera piccola", cost: 45 }, bibita: { label: "lattina e cannuccia", cost: 8 } } },
  muro: { label: "Al muro", opts: { pannello: { label: "pannello degli attrezzi", cost: 0 }, schema: { label: "uno schema gigante", cost: 55 }, calendario: { label: "calendario fermo a marzo", cost: 20 }, orologi: { label: "tre orologi, tre ore", cost: 95 }, foto: { label: "foto di cose riparate", cost: 40 } } },
  insegna: { label: "Insegna del banco", opts: { cartone: { label: "di cartone", cost: 0 }, legno: { label: "di legno inciso", cost: 85 }, neon: { label: "al neon", cost: 260 }, smalto: { label: "di smalto blu", cost: 140 } } },
  amico: { label: "Compagnia", opts: { nessuno: { label: "nessuno", cost: 0 }, gatto: { label: "un gatto che dorme", cost: 120 }, pianta: { label: "una pianta che resiste", cost: 35 }, radio: { label: "una radiolina accesa", cost: 65 }, papera: { label: "una papera di gomma", cost: 18 } } },
};
export const SET_KEYS = Object.keys(SETUP) as SetKey[];
export const NAMES = ["Il cacciavite gentile", "Cose rotte", "Stagno e pazienza", "Pronto soccorso valvole", "Da capo", "Il terzo tentativo", "Funziona ancora", "Vite avanzata", "La seconda vita", "Clinica dei transistor", "Officina di notte", "Si aggiusta tutto (quasi)", "Mani d'oro", "Fusibile e figli", "Il banco in fondo", "Chi rompe torna"];

// ------------------------------------------------------------------ conti
export const JOBS_MAX = 4;
export const JOBS_DAY = 5;
export const SHELF_MAX = 48;
export const DRAWER = 40;
export const DRAWER_BIG = 160;
export const USES_DAY = 2;
export const HAGGLE_DAY = 3;
export const DUMP_DAY = 1;
export const DUE_DAYS = 3;
export const LEVELS = [0, 1, 6, 15, 30, 55];
export const LEVEL_NAME = ["mai aperto", "aperto una volta", "un po' lo conosci", "lo conosci bene", "a occhi chiusi", "lo hai quasi progettato"];
export const levelOf = (xp: number) => LEVELS.filter((l) => xp >= l).length - 1;
/** Il tempo che ci metterebbe una persona brava, senza fretta: è il metro per le stelle. */
export const parOf = (m: Model, faults: number, scale = 1) => Math.round((16 + m.nodes.length * 0.9 + faults * 15) * scale);
export type Tally = { min: number; par: number; wrong: number; shocks: number; blown: number; joints: Joint[]; ok: boolean };
export function starsFor(t: Tally): number {
  if (!t.ok) return 1;
  let s = 5;
  if (t.min > t.par) s -= 1;
  if (t.min > t.par * 1.7) s -= 1;
  s -= Math.min(2, t.wrong);
  if (t.shocks) s -= 1;
  if (t.blown > 1) s -= 1;
  if (t.joints.filter((j) => j === "fredda" || j === "bruciata").length > 1) s -= 1;
  return Math.max(1, s);
}
export const rankOf = (n: number) => (n >= 400 ? "mani d'oro" : n >= 180 ? "ci mandano da altre città" : n >= 80 ? "banco serio" : n >= 30 ? "mano ferma" : n >= 8 ? "cacciavite proprio" : "chi comincia");
export const valueOf = (m: Model, u: { gem: Gem | null; mods: string[]; shell: string }, stars: number) => Math.round((m.val * (0.7 + stars * 0.1) * (u.gem ? GEMS[u.gem].x : 1) + u.mods.reduce((s, id) => s + (m.mods.find((x) => x.id === id)?.cost ?? 0) * 0.9, 0)) / 5) * 5;

// ------------------------------------------------------------------ quello che vede chi gioca
export type JobKind = "ripara" | "dati" | "stima" | "rifai";
export const JOBKIND: Record<JobKind, { label: string; note: string }> = {
  ripara: { label: "Da riparare", note: "deve tornare a funzionare tutto" },
  dati: { label: "Da recuperare", note: "conta quello che c'è dentro: basta che la memoria torni a parlare" },
  stima: { label: "Da stimare", note: "vuole solo sapere che cos'ha: si indica il pezzo, senza cambiarlo" },
  rifai: { label: "Da rifare", note: "riparato e anche come lo vuole chi lo porta" },
};
/** Un punto misurato: con che cosa, che cosa ha detto. */
export type Reading = { node: string; tool: Tool; v: Val; says: string; short?: boolean; /** letto con lo strumento sbagliato: c'è o non c'è */ rough?: boolean; /** misurato prima dell'ultima riparazione */ old?: boolean };
export type UnitView = {
  id: string; model: ModelId; min: number; par: number; outs: OutState[] | null; reads: Reading[]; seen: string[]; signs: Record<string, { says: string; f: Fault }>; hot: string[] | null; done: { node: string; fix: Fix; joint: Joint | null }[];
  wrong: number; shocks: number; blown: number; joints: Joint[]; safe: boolean; tested: boolean; iron: Iron; shell: string; led: string; sticker: string; mods: string[]; gem: Gem | null; stars: number; fixed: boolean; from: string; at: number; cost: number;
  thing: { label: string; text: string; opts: { id: string; label: string }[] } | null; used: boolean; value: number;
};
export type Client = { id: string; name: string | null; handle: string; city: string; trade: string; face: { id: string; sex: "m" | "f" }; trust: number };
export type JobView = { id: string; kind: JobKind; text: string; who: Client; pay: number; due: number; unit: UnitView; wish: { shell: string; mod: string } | null; week?: boolean };
export type OfferView = { id: string; kind: JobKind; text: string; who: Client; pay: number; model: ModelId; symptom: string; wish: { shell: string; mod: string } | null };
export type StallRow = { id: string; model: ModelId; price: number; clue: string; gem: Gem | null; shell: string; sold: boolean; haggled: boolean };
export type SeekRow = { id: string; who: Client; model: ModelId; text: string; pay: number; have: boolean };
export type WeekRow = { who: string; face: { id: string; sex: "m" | "f" } | null; me: boolean; min: number };
export type WeekView = { model: ModelId; title: string; faults: number; mine: number | null; busy: boolean; rows: WeekRow[]; ends: number; last: { place: number; of: number; prize: number } | null };
export type BenchBook = {
  done: number; stars: [number, number, number, number, number]; models: Record<ModelId, number>; faults: Partial<Record<Fault, number>>; parts: Partial<Record<PartKind, number>>; min: number; fast: Record<ModelId, number>; wrong: number; shocks: number; blown: number; screws: number;
  joints: Record<Joint, number>; earned: number; spent: number; free: number; kinds: Partial<Record<JobKind, number>>; back: number; bought: number; dumped: number; sold: number; uses: number; mods: number; paint: number; kept: number; peeked: number; found: number; weeks: number; wins: number; met: number; hours: number[]; tools: Partial<Record<Tool, number>>;
  week: [week: number, n: number][]; log: { at: number; text: string; tone: "ok" | "no" | "info" }[];
};
export const blankBench = (): BenchBook => ({
  done: 0, stars: [0, 0, 0, 0, 0], models: {}, faults: {}, parts: {}, min: 0, fast: {}, wrong: 0, shocks: 0, blown: 0, screws: 0, joints: { fredda: 0, buona: 0, perfetta: 0, bruciata: 0 }, earned: 0, spent: 0, free: 0, kinds: {}, back: 0, bought: 0, dumped: 0, sold: 0,
  uses: 0, mods: 0, paint: 0, kept: 0, peeked: 0, found: 0, weeks: 0, wins: 0, met: 0, hours: Array.from({ length: 24 }, () => 0), tools: {}, week: [], log: [],
});
export type BenchView = {
  city: string; /** che ora e che tempo fa in piazza, e che ora è al banco */ hour: number; w: string; home: number; sign: string; setup: Record<SetKey, string>; owned: string[]; tools: Tool[]; gear: Gear[]; parts: Partial<Record<PartKind, number>>; room: number;
  jobs: JobView[]; offers: OfferView[]; takenToday: number; stalls: StallRow[]; market: string | null; dump: { left: number }; seeks: SeekRow[]; shelf: UnitView[]; usesLeft: number; soldToday: number; friends: Client[]; week: WeekView; know: Record<ModelId, number>; book: BenchBook; rank: string; now: number;
};
/** Sulla scheda, senza aprirla: lavori sul banco e gente in attesa. */
export type BenchPulse = { jobs: number; offers: number };
export type BenchReply = { says: string; gains: string[]; bad: boolean; view: BenchView; unit?: UnitView; closed?: { stars: number; model: ModelId } };
