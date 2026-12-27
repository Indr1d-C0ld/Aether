// Il traffico aereo: ogni mezzo dice di continuo come si chiama e dov'è. Qui le regole: modelli, compagnie, mestieri del volo, ricezione, letture, serie.
// Chi vola davvero lo decide server/traffic-gen.ts dal seme e dall'ora; in questa banda si ascolta soltanto, non si trasmette.
import type { Weather } from "./crowd.ts";
import type { CaseCard } from "./numbers.ts";
import { DAY, at, dayOf, frac, mark } from "./numbers.ts";
export { DAY, at, dayOf, frac, mark };
import type { LampId, Sight } from "./lamps.ts";
export type { CaseCard };
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const r1 = (n: number) => Math.round(n * 10) / 10;

// ------------------------------------------------------------------ i modelli
export type FamId = "linea" | "regionale" | "cargo" | "elica" | "idro" | "affari" | "storico" | "lavoro" | "aliante" | "elicottero" | "dirigibile" | "pallone" | "prototipo" | "drone";
export const FAMS: Record<FamId, { label: string; hum: number; trace: string }> = {
  linea: { label: "Di linea", hum: 0, trace: "due scie dritte, e nessuna fretta" }, regionale: { label: "Regionali", hum: 1, trace: "sale presto e scende subito" }, cargo: { label: "Da carico", hum: 2, trace: "lento, pesante, notturno" },
  elica: { label: "A elica", hum: 3, trace: "un ronzio con dentro un battito" }, idro: { label: "Idrovolanti", hum: 4, trace: "sotto ha due scarpe" }, affari: { label: "D'affari", hum: 5, trace: "piccolo, altissimo, senza scritte" },
  storico: { label: "Storici", hum: 6, trace: "prima si sente, poi si crede" }, lavoro: { label: "Da lavoro", hum: 3, trace: "avanti e indietro, per ore" }, aliante: { label: "Alianti", hum: 7, trace: "ali lunghe, e silenzio" },
  elicottero: { label: "Elicotteri", hum: 8, trace: "sta fermo dove gli altri passano" }, dirigibile: { label: "Dirigibili", hum: 9, trace: "una nuvola con gli orari" }, pallone: { label: "Palloni", hum: 7, trace: "va dove va il vento" },
  prototipo: { label: "Prototipi", hum: 5, trace: "una forma che non è in nessun catalogo" }, drone: { label: "Senza nessuno a bordo", hum: 10, trace: "finestrini non ne ha" },
};
export const FAM_IDS = Object.keys(FAMS) as FamId[];
/** Come si disegna: motori, ali, coda, e i particolari che lo rendono lui. */
export type Eng = "2j" | "4j" | "2t" | "3t" | "1n" | "2p" | "4p" | "6p" | "1u" | "1j" | "0";
export type Wing = "bassa" | "alta" | "doppia" | "delta" | "anatra" | "lunga" | "anello" | "gabbiano" | "rotore" | "tandem" | "niente";
export type Tail = "s" | "t" | "v" | "w" | "h" | "x" | "n";
export type Model = { id: string; name: string; fam: FamId; from: number; to: number; kmh: number; top: number; /** lunghezza e altezza della sagoma, in punti */ len: number; fat: number; eng: Eng; wing: Wing; tail: Tail; more: string; rare: number; note: string };
const M = (id: string, name: string, fam: FamId, from: number, to: number, kmh: number, top: number, len: number, fat: number, eng: Eng, wing: Wing, tail: Tail, more: string, rare: number, note: string): Model => ({ id, name, fam, from, to, kmh, top, len, fat, eng, wing, tail, more, rare, note });
export const MODELS: Model[] = [
  M("airone", "Airone 200", "linea", 2009, 2039, 860, 11900, 66, 8, "2j", "bassa", "s", "", 0, "Il più comune di tutti. Chi ci lavora lo chiama «l'autobus», ma con affetto."),
  M("airone4", "Airone 400", "linea", 2014, 2039, 880, 12400, 80, 8, "2j", "bassa", "s", "lungo", 0, "Un Airone tirato per le due punte. In coda, le curve arrivano dopo."),
  M("maestrale", "Maestrale", "linea", 1994, 2024, 840, 11300, 60, 7, "2t", "bassa", "t", "", 1, "Motori in fondo: davanti si dorme, dietro si urla."),
  M("levante", "Levante L-10", "linea", 1978, 2006, 880, 11600, 74, 10, "3t", "bassa", "s", "", 2, "Tre motori, perché due sembravano pochi e quattro troppi."),
  M("balena", "Balena", "linea", 1971, 2021, 900, 12100, 88, 12, "4j", "bassa", "s", "gobba", 2, "Ha una scala a chiocciola e un secondo piano. Quando atterra, applaudono anche quelli a terra."),
  M("cicogna", "Cicogna X", "linea", 2022, 2039, 900, 12900, 78, 9, "2j", "bassa", "s", "punte", 1, "Ali che si piegano all'insù. In volo sembra sempre contenta."),
  M("duepiani", "Condominio", "linea", 2008, 2030, 890, 12200, 84, 16, "4j", "bassa", "s", "doppio", 3, "Due piani interi. Un giorno a bordo hanno festeggiato due compleanni che non si sono mai incontrati."),
  M("freccia", "Freccia d'Oro", "linea", 1976, 2003, 2050, 17600, 82, 6, "4j", "delta", "s", "becco", 5, "Arrivava prima di essere partita. Ne vola ancora una, per capriccio."),
  M("rondone", "Rondone 70", "regionale", 2002, 2036, 780, 10700, 50, 6, "2j", "bassa", "s", "", 0, "Settanta posti e un solo carrello delle bibite, che non arriva mai in fondo."),
  M("rondoneT", "Rondone 50", "regionale", 1996, 2022, 770, 10700, 46, 5, "2t", "bassa", "t", "", 0, "Bisogna chinarsi per entrare. Si esce che si è più alti."),
  M("tordo", "Tordo", "regionale", 1988, 2038, 510, 7600, 44, 6, "2p", "alta", "t", "", 0, "Ala sopra, eliche davanti ai finestrini: il posto migliore costa meno."),
  M("tordoL", "Tordo Lungo", "regionale", 1999, 2039, 640, 8200, 52, 6, "2p", "alta", "t", "lungo", 1, "Come il Tordo, dopo un'estate a crescere."),
  M("quaglia", "Quaglia", "regionale", 1981, 2012, 480, 7000, 34, 5, "2p", "bassa", "s", "", 1, "Diciannove posti, diciannove finestrini, zero bagni."),
  M("mulo", "Mulo", "cargo", 1969, 2015, 590, 9100, 66, 12, "4p", "alta", "s", "rampa", 1, "Atterra dove gli altri non passerebbero nemmeno a piedi."),
  M("mulattiere", "Mulattiere", "cargo", 2011, 2039, 780, 11000, 72, 12, "4p", "alta", "t", "rampa falci", 2, "Eliche come scimitarre e un ventre da trasloco."),
  M("balenaC", "Balena Cargo", "cargo", 1984, 2039, 900, 12000, 88, 12, "4j", "bassa", "s", "gobba cieco muso", 1, "Il muso si alza come il cofano di un camion. Dentro ci è passato un tram."),
  M("gozzo", "Gozzo", "cargo", 1997, 2034, 750, 10600, 70, 21, "2j", "bassa", "w", "gozzo", 4, "Porta pezzi di altri aerei. Sembra averne ingoiato uno, ed è così."),
  M("notturno", "Notturno F", "cargo", 1992, 2030, 850, 11300, 72, 10, "3t", "bassa", "s", "cieco", 0, "Vola quando dormi, e la mattina dopo hai il pacco."),
  M("gigante", "Gigante 6", "cargo", 1989, 1991, 760, 11000, 100, 15, "4j", "alta", "w", "sei", 6, "Sei motori, trentadue ruote, un esemplare. Quando passa si fermano i cantieri."),
  M("calabrone", "Calabrone", "elica", 1974, 2039, 230, 4100, 26, 5, "1n", "alta", "s", "gambe", 0, "Ci hanno imparato tutti. Porta ancora i segni di ognuno."),
  M("grillo", "Grillo", "elica", 1982, 2039, 280, 5200, 25, 5, "1n", "bassa", "s", "gambe", 0, "Più svelto del Calabrone, meno paziente."),
  M("coppiola", "Coppiola", "elica", 1979, 2031, 390, 6800, 32, 5, "2p", "bassa", "s", "", 1, "Due motori: se uno si ferma, l'altro ti porta sul luogo dell'incidente. È una battuta vecchia quanto lui."),
  M("spintarella", "Spintarella", "elica", 1986, 2018, 340, 5600, 27, 5, "1u", "anatra", "w", "", 3, "Vola al contrario: l'ala piccola davanti, l'elica dietro. Chi lo guida ne parla molto."),
  M("arrampicatore", "Arrampicatore", "elica", 1959, 2039, 260, 7600, 32, 6, "1n", "alta", "s", "gambe naso", 1, "Si ferma in cento metri, anche in salita, anche per sbaglio."),
  M("folaga", "Folaga", "idro", 1968, 2039, 250, 6100, 34, 6, "2p", "alta", "s", "scarponi", 1, "Le sue piste sono tutte bagnate."),
  M("germano", "Germano", "idro", 1949, 2039, 220, 5000, 28, 5, "1n", "alta", "s", "scarponi", 1, "Si guida con le mani e si ormeggia con i piedi."),
  M("pellicano", "Pellicano", "idro", 1994, 2039, 370, 4500, 44, 10, "2p", "alta", "t", "scafo", 2, "Beve dodici secondi di lago e li rovescia su un bosco in fiamme."),
  M("albatro", "Grande Albatro", "idro", 1938, 1951, 290, 5900, 74, 13, "4p", "alta", "s", "scafo oblo", 5, "Cuccette, posate d'argento e una scaletta sul lago. Ne resta uno, e profuma di cera."),
  M("lama", "Lama", "affari", 2004, 2039, 880, 13700, 38, 5, "2t", "bassa", "t", "", 1, "Sei poltrone, nessuna domanda."),
  M("lamaL", "Lama Lunga", "affari", 2012, 2039, 910, 15500, 50, 6, "2t", "bassa", "t", "lungo punte", 2, "Attraversa due oceani senza chiedere permesso a nessuno dei due."),
  M("spillo", "Spillo", "affari", 2008, 2039, 720, 12500, 28, 4, "2t", "bassa", "t", "", 0, "Il più piccolo che possa dire di essere un jet."),
  M("triplo", "Triplo", "affari", 1983, 2030, 870, 14900, 46, 6, "3t", "bassa", "s", "", 3, "Tre motori piccoli. Chi lo compra non ama le statistiche."),
  M("trottola", "Trottola", "affari", 1995, 2039, 500, 9100, 32, 6, "1n", "bassa", "t", "naso", 1, "Un'elica sola, ma con la moquette."),
  M("remora", "Remora", "affari", 1990, 2016, 730, 12400, 34, 6, "2p", "anatra", "t", "spinta", 4, "Tre superfici, due eliche girate all'indietro e un fischio che si riconosce da dentro casa."),
  M("argento", "Argento Tre", "storico", 1936, 1946, 290, 7000, 44, 8, "2p", "bassa", "s", "coda", 3, "Ha fatto la guerra, la posta e i matrimoni. Preferisce i matrimoni."),
  M("costellata", "Costellata", "storico", 1951, 1958, 530, 7600, 64, 7, "4p", "bassa", "h", "delfino", 4, "Tre timoni e la schiena di un delfino. Nessuno ha mai saputo disegnarla dritta."),
  M("ditta", "Ditta & Figli", "storico", 1928, 1936, 160, 3000, 26, 6, "1n", "doppia", "s", "gambe fili", 3, "Due ali, molti fili. Se ne manca uno, dicono, si sente dal suono."),
  M("tregambe", "Tregambe", "storico", 1932, 1939, 210, 5200, 42, 8, "2p", "bassa", "s", "coda ondulato terzo gambe", 4, "Lamiera ondulata, come una tettoia che ha fatto carriera."),
  M("quadro", "Quadrigetto 58", "storico", 1959, 1978, 900, 12000, 72, 7, "4j", "bassa", "s", "spillo fumo", 4, "Lascia quattro righe nere. Una volta era il progresso."),
  M("vampa", "Vampa", "storico", 1953, 1961, 880, 12200, 28, 6, "1j", "gabbiano", "h", "bolla", 5, "Due travi e un uovo in mezzo. Fischia come una pentola e nessuno lo rimprovera."),
  M("contadino", "Contadino", "lavoro", 1972, 2039, 230, 3000, 28, 6, "1n", "bassa", "s", "gambe gobbetta", 1, "Vola più basso degli alberi, e li conosce uno per uno."),
  M("geometra", "Geometra", "lavoro", 1987, 2039, 310, 8200, 32, 6, "2p", "alta", "s", "pancia", 1, "Fotografa tetti. Il tuo l'ha già."),
  M("tarla", "Tarla", "lavoro", 1998, 2039, 480, 9400, 36, 6, "2p", "bassa", "t", "antenne", 2, "Controlla che le radio delle piste dicano la verità."),
  M("nasone", "Nasone", "lavoro", 1976, 2028, 560, 8800, 58, 9, "4p", "bassa", "s", "sonda", 4, "Un palo davanti, per infilarlo nei temporali. Torna sempre con dei dati e qualche ammaccatura."),
  M("traino", "Trainatore", "lavoro", 1966, 2039, 200, 3600, 25, 5, "1n", "bassa", "s", "gambe striscione", 2, "Tira alianti il sabato e pubblicità la domenica."),
  M("vela", "Vela 15", "aliante", 1984, 2039, 110, 4600, 24, 3, "0", "lunga", "t", "", 1, "Quindici metri di ala e una sola ruota, un po' offesa."),
  M("velona", "Velona", "aliante", 2001, 2039, 150, 7800, 28, 3, "0", "lunga", "t", "lunghissima", 3, "Ventisei metri d'ala: per parcheggiarla serve un vicino comprensivo."),
  M("zattera", "Zattera a due", "aliante", 1964, 2010, 85, 3000, 26, 5, "0", "lunga", "s", "", 1, "Due posti, uno dietro l'altro. Davanti chi impara, dietro chi trattiene il respiro."),
  M("libellula", "Libellula", "elicottero", 1975, 2039, 210, 4000, 28, 7, "0", "rotore", "n", "bolla pattini", 0, "Una bolla con un'opinione su ogni quartiere."),
  M("trave", "Trave Rossa", "elicottero", 2003, 2039, 270, 5200, 36, 8, "0", "rotore", "s", "ruote croce", 1, "Quando arriva, qualcuno smette di avere paura."),
  M("perlustratore", "Perlustratore", "elicottero", 2017, 2039, 260, 5000, 34, 7, "0", "rotore", "s", "pattini faro", 1, "Ha un faro, un altoparlante e pochissima ironia."),
  M("bitandem", "Due Tetti", "elicottero", 1968, 2030, 270, 4600, 50, 10, "0", "tandem", "n", "ruote", 3, "Un rotore per punta. Porta i pianoforti in montagna."),
  M("gruone", "Gru del Cielo", "elicottero", 1970, 2012, 200, 3400, 46, 6, "0", "rotore", "s", "ruote ossa", 4, "Metà elicottero e metà niente: il niente è dove si aggancia il carico."),
  M("salsicciotto", "Buonasera", "dirigibile", 2028, 2039, 95, 1800, 82, 21, "2p", "niente", "x", "scritta", 3, "Porta pubblicità di cose che nel frattempo hanno smesso di fare."),
  M("nube", "Nube 2", "dirigibile", 2033, 2039, 130, 2900, 94, 23, "4p", "niente", "x", "tre", 4, "Tre lobi, una cucina, un orario. Arriva sempre: quando, è un altro discorso."),
  M("sigaro", "Vecchio Sigaro", "dirigibile", 1931, 1937, 110, 900, 100, 18, "4p", "niente", "x", "costole", 6, "Nessuno ha mai spiegato bene chi lo tenga in ordine."),
  M("mongolfiera", "Mongolfiera", "pallone", 1983, 2039, 14, 2400, 24, 30, "0", "niente", "n", "cesta", 1, "Non si guida: si accompagna."),
  M("sonda", "Pallone sonda", "pallone", 1990, 2039, 30, 31000, 14, 16, "0", "niente", "n", "filo", 0, "Sale finché scoppia. Fa parte del contratto."),
  M("coriandolo", "Coriandolo", "pallone", 2019, 2039, 60, 13200, 12, 12, "0", "niente", "n", "filo piccolo", 4, "Pesa come una lettera e fa il giro del mondo. L'ha lanciato un doposcuola."),
  M("ala", "Ala Sola", "prototipo", 2035, 2039, 760, 13900, 52, 8, "2t", "delta", "n", "ala", 5, "Tutto ala. Dove siedono le persone non è chiaro neanche a chi l'ha disegnata."),
  M("anello", "Anello", "prototipo", 2036, 2039, 690, 11900, 44, 7, "2t", "anello", "s", "", 5, "L'ala gira intorno e si richiude. L'hanno provato tre volte, sempre con la pioggia."),
  M("muta", "Falena", "prototipo", 2037, 2039, 1150, 18200, 48, 6, "1j", "delta", "v", "nero", 6, "Non è in nessun catalogo. Il catalogo ha una pagina strappata."),
  M("postino", "Postino", "drone", 2030, 2039, 120, 900, 20, 5, "6p", "niente", "n", "pacco", 0, "Consegna, fotografa lo zerbino, se ne va."),
  M("vedetta", "Vedetta", "drone", 2027, 2039, 240, 9800, 36, 5, "1u", "lunga", "v", "gobbetta", 3, "Resta su trenta ore. Nessuno, a bordo, ha bisogno del bagno."),
];
export const modelById = new Map(MODELS.map((m) => [m.id, m]));
export const MODEL_IDS = MODELS.map((m) => m.id);

// ------------------------------------------------------------------ chi li fa volare
export type OpKind = "linea" | "cargo" | "piccola" | "club" | "servizio" | "ditta" | "ombra";
/** voce: come si presenta per radio. tinte: fondo, fascia, coda. segno: la figura sulla coda. */
export type Op = { id: string; name: string; call: string; kind: OpKind; fams: FamId[]; c: [string, string, string]; mark: MarkId; band: 0 | 1 | 2 | 3; w: number; note: string };
export type MarkId = "sole" | "onda" | "stella" | "ala" | "luna" | "foglia" | "croce" | "freccia" | "cerchio" | "scacchi" | "monte" | "occhio" | "busta" | "niente";
const F = (s: string) => s.split(" ") as FamId[];
const O = (id: string, name: string, call: string, kind: OpKind, fams: string, c: [string, string, string], mark: MarkId, band: 0 | 1 | 2 | 3, w: number, note: string): Op => ({ id, name, call, kind, fams: F(fams), c, mark, band, w, note });
export const OPS: Op[] = [
  O("meridiana", "Linee Meridiane", "MERIDIANA", "linea", "linea regionale", ["#f4f0e4", "#e07a3a", "#c8402e"], "sole", 1, 10, "Puntuale come il sole: d'inverno arriva tardi."),
  O("boreale", "Boreale", "NORDICA", "linea", "linea regionale", ["#e8f0f8", "#2a5a9a", "#1c3a78"], "stella", 2, 9, "Silenziosa, blu, con le aringhe a colazione."),
  O("pacifica", "Trans Pacifica", "CORALLO", "linea", "linea", ["#f8f4ec", "#1a9a94", "#ff6a5a"], "onda", 1, 9, "Quattordici ore, tre film, due albe."),
  O("andina", "Aerolinee Andine", "CONDOR", "linea", "linea regionale", ["#f4ecd8", "#a83a3a", "#e8b03a"], "monte", 1, 7, "Decolla già in montagna, per comodità."),
  O("sahel", "Air Sahel", "DUNA", "linea", "linea regionale", ["#f8ecd0", "#d8903a", "#2a7a5a"], "luna", 3, 7, "Offre tè alla menta. Rifiutare è possibile, ma nessuno sa come."),
  O("celeste", "Impero Celeste", "GIADA", "linea", "linea", ["#f0f8f4", "#2a8a6a", "#e8c040"], "foglia", 2, 8, "Nove hub, un solo tipo di biscotto."),
  O("monsone", "Monsone", "MONSONE", "linea", "linea regionale", ["#f4f4f8", "#6a3a9a", "#f0903a"], "onda", 3, 8, "Con la pioggia vola meglio. Lo dice la pubblicità."),
  O("atlantica", "Atlantica", "MARINAIO", "linea", "linea", ["#f0f4f8", "#1c4a7a", "#e84a3a"], "ala", 1, 9, "La più vecchia. Ha ancora un cappello per ogni occasione."),
  O("euro", "Continentale", "CORRIERE", "linea", "linea regionale", ["#f8f8f4", "#3a6ac0", "#f0c83a"], "cerchio", 0, 9, "Trentadue lingue a bordo, e in nessuna si capisce l'annuncio."),
  O("fenice", "Fenice", "FENICE", "linea", "linea", ["#fff4e8", "#d83a2a", "#ff9a2a"], "ala", 3, 5, "Fallita quattro volte. Ha una sala trofei per i curatori."),
  O("eco", "Volapoco", "SPICCIOLO", "linea", "linea regionale", ["#ffe040", "#1c2a4a", "#ff4a8a"], "freccia", 3, 9, "Il biglietto costa nove crediti. La cintura è un'opzione."),
  O("lilla", "Lilla", "LILLA", "linea", "linea", ["#d8b8f0", "#8a4ac0", "#f8f0ff"], "stella", 0, 5, "Luci viola, musica bassa, sedili che ti danno ragione."),
  O("isolani", "Isole Unite", "GABBIANO", "piccola", "elica idro regionale", ["#e8f8ff", "#2a9ac8", "#ffd23d"], "onda", 1, 5, "Fa anche la spesa per tre signore di un'isola che non è in orario."),
  O("tundra", "Tundra Express", "RENNA", "piccola", "regionale elica cargo", ["#f0f4f8", "#4a6a7a", "#d8403a"], "monte", 2, 4, "Atterra sul ghiaccio e chiede scusa al ghiaccio."),
  O("valli", "Aerovalli", "CAMPANILE", "piccola", "elica regionale", ["#f4f8e8", "#4a8a3a", "#e8d03a"], "monte", 1, 4, "Dodici posti e un cane che non ha mai pagato."),
  O("soloun", "Compagnia Unica", "UNICO", "piccola", "storico regionale", ["#f8f0dc", "#8a5a3a", "#3a5a4a"], "stella", 1, 1, "Un aereo solo. Quando è in ritardo, è in ritardo tutta la compagnia."),
  O("notte", "Notte Cargo", "CIVETTA", "cargo", "cargo", ["#2a3050", "#5a6aa0", "#ffd23d"], "luna", 1, 8, "Di giorno i suoi aerei tengono gli occhi chiusi."),
  O("tartaruga", "Tartaruga Merci", "TARTARUGA", "cargo", "cargo", ["#e8f0d8", "#5a8a4a", "#3a5a34"], "cerchio", 2, 6, "Lenta. Arriva prima di quelli veloci, e non lo fa pesare."),
  O("pacchi", "Pacchi & Pacchi", "SPAGO", "cargo", "cargo regionale drone", ["#c89a5a", "#8a5a2a", "#f4e8c8"], "busta", 1, 8, "Il secondo Pacchi è il fratello. Non si parlano dal 2031."),
  O("ferro", "Ferro Alato", "INCUDINE", "cargo", "cargo", ["#b8bcc8", "#d8483a", "#3a4050"], "freccia", 0, 4, "Trasporta turbine, statue e, una volta, un ponte."),
  O("postale", "Regia Postale", "FRANCOBOLLO", "cargo", "cargo elica storico", ["#d8403a", "#f4e8c8", "#1c2a4a"], "busta", 1, 5, "Nessuno ricorda di quale regno. Le lettere arrivano lo stesso."),
  O("aeroclub", "Aeroclub", "ALLIEVO", "club", "elica aliante", ["#f8f8f8", "#d8403a", "#2a4a8a"], "ala", 1, 9, "Il bar chiude quando atterra l'ultimo."),
  O("veleggio", "Circolo del Vento", "VELA", "club", "aliante lavoro", ["#ffffff", "#e8403a", "#f4f4f4"], "freccia", 0, 5, "Guardano il cielo e parlano di nuvole come altri di vini."),
  O("vecchieali", "Vecchie Ali", "NONNO", "club", "storico", ["#d8dce4", "#a8302a", "#1c3a2a"], "stella", 1, 4, "Per un'ora di volo, quaranta di chiave inglese."),
  O("ariacalda", "Aria Calda", "BRACIERE", "club", "pallone", ["#ff7a4a", "#ffd23d", "#c83a6a"], "sole", 3, 4, "La colazione è compresa. Il ritorno, di solito, in trattore."),
  O("doposcuola", "Il Doposcuola", "MERENDA", "club", "pallone", ["#f8d8e8", "#6ac0e8", "#ffe060"], "stella", 0, 2, "Otto ragazzini, una professoressa, un pallone sopra l'oceano."),
  O("soccorso", "Soccorso Aereo", "SAMARITANO", "servizio", "elicottero affari", ["#f8f8f4", "#e8402e", "#e8402e"], "croce", 1, 5, "Quando chiama, gli altri fanno spazio senza che nessuno lo chieda."),
  O("guardia", "La Guardia", "SENTINELLA", "servizio", "elicottero drone lavoro", ["#1c2a4a", "#3a6ac0", "#e8ecf4"], "occhio", 1, 5, "Dice sempre chi è. È una forma di minaccia."),
  O("boschi", "Antincendio Boschivo", "GRONDAIA", "servizio", "idro elicottero", ["#ffd23d", "#e8402e", "#e8402e"], "onda", 1, 4, "D'estate non atterra: beve."),
  O("meteo", "Servizio Meteo", "BANDERUOLA", "servizio", "lavoro pallone", ["#e8f0f8", "#4a9ad8", "#2a5a9a"], "cerchio", 1, 4, "Cerca il brutto tempo di proposito."),
  O("tarature", "Ufficio Tarature", "DIAPASON", "servizio", "lavoro", ["#f0e8d8", "#3a8a7a", "#e8803a"], "scacchi", 1, 3, "Vola dritto per lavoro. Fuori servizio, chissà."),
  O("catasto", "Catasto dall'Alto", "MILLIMETRO", "ditta", "lavoro elica", ["#f4f0e0", "#8a7a4a", "#4a6a3a"], "scacchi", 1, 4, "Sa quante piscine ci sono, e quante sono dichiarate."),
  O("agricola", "Agricola Volante", "SPAVENTAPASSERI", "ditta", "lavoro elica", ["#f0d03a", "#2a6a3a", "#2a6a3a"], "foglia", 1, 5, "Conosce i pali della luce per nome."),
  O("striscioni", "Pubblicità Moretti", "TOVAGLIA", "ditta", "lavoro dirigibile", ["#ff9ac0", "#c83a7a", "#fff0f8"], "freccia", 0, 3, "«ANNA TI AMO», quaranta metri. Anna non ha mai risposto."),
  O("affitto", "Ali in Affitto", "TASSAMETRO", "ditta", "affari elicottero elica", ["#f4f4f0", "#2a2a34", "#c8a03a"], "niente", 1, 7, "Fattura al minuto, sorride all'ora."),
  O("poltrone", "Sei Poltrone", "VELLUTO", "ditta", "affari", ["#f8f4f0", "#6a2a3a", "#6a2a3a"], "ala", 1, 5, "Non dice mai chi c'è a bordo. Lo dice l'autista, al bar."),
  O("prove", "Reparto Prove", "CAVIA", "ditta", "prototipo linea affari", ["#e8e8e8", "#ff6a2a", "#ff6a2a"], "scacchi", 3, 2, "Colori vivaci, perché i pezzi si trovino."),
  O("cisterna", "Costruzioni Celesti", "MATTONE", "ditta", "elicottero cargo", ["#e8a03a", "#2a2a34", "#2a2a34"], "freccia", 3, 3, "Montano funivie, campanili e, su richiesta, presepi."),
  O("grigia", "KLR Servizi", "QUARANTA", "ombra", "affari elica lavoro", ["#d8dce0", "#b8bcc4", "#d8dce0"], "niente", 0, 3, "Il sito ha una pagina sola, con una pianta."),
  O("nessuna", "Senza scritte", "", "ombra", "linea affari cargo", ["#f0f0f0", "#c83a3a", "#f0f0f0"], "niente", 1, 2, "Parte ogni mattina, torna ogni sera. In orario non c'è."),
];
export const opById = new Map(OPS.map((o) => [o.id, o]));

// ------------------------------------------------------------------ i mestieri del volo
export type ShapeId = "dritto" | "campo" | "tondo" | "ippodromo" | "righe" | "pista" | "spirale" | "linea" | "otto" | "deriva" | "fermo" | "disegno";
export const SHAPES: Record<ShapeId, string> = { dritto: "tira dritto", campo: "va e torna", tondo: "gira in tondo", ippodromo: "un giro lungo, sempre uguale", righe: "avanti e indietro, come un tosaerba", pista: "atterra, riparte, riatterra", spirale: "sale a chiocciola", linea: "segue qualcosa a terra", otto: "disegna un otto", deriva: "va con il vento", fermo: "sta quasi fermo", disegno: "sta disegnando" };
export type JobId = "linea" | "posta" | "misura" | "taratura" | "prova" | "consegna" | "ultimo" | "tempesta" | "trapianto" | "tournee" | "scuola" | "vuoto" | "turisti" | "sorveglianza" | "campi" | "incendio" | "striscione" | "veleggio" | "cantiere" | "sonda" | "giro" | "affari" | "traffico" | "pacchi" | "raduno" | "ronda";
export type Job = { label: string; note: string; shape: ShapeId; fams: FamId[]; /** ore locali buone */ h: [number, number]; mins: [number, number]; km: number; alt: number; rare: number };
const J = (label: string, note: string, shape: ShapeId, fams: string, h: [number, number], mins: [number, number], km: number, alt: number, rare = 0): Job => ({ label, note, shape, fams: F(fams), h, mins, km, alt, rare });
export const JOBS: Record<JobId, Job> = {
  linea: J("Volo di linea", "Una valigia per uno, e un neonato ogni venti file.", "dritto", "linea regionale cargo storico prototipo", [0, 24], [60, 900], 0, 11000),
  posta: J("Posta notturna", "Sacchi, pacchi e una pianta grassa con il suo biglietto.", "campo", "cargo regionale elica", [21, 30], [35, 80], 260, 6200),
  misura: J("Misura dei campi", "Righe parallele, a distanza precisa. Sotto, qualcuno litiga per un confine.", "righe", "lavoro elica", [8, 17], [70, 160], 34, 2600),
  taratura: J("Taratura delle piste", "Controlla che le radio di terra indichino davvero la terra.", "ippodromo", "lavoro", [9, 16], [60, 120], 46, 1800, 1),
  prova: J("Volo di prova", "È appena uscito dall'officina. A bordo c'è anche chi ha stretto i bulloni.", "otto", "prototipo linea affari regionale", [9, 17], [50, 120], 120, 9000, 2),
  consegna: J("Consegna", "Nuovo di fabbrica. I sedili hanno ancora la plastica.", "campo", "linea regionale affari elicottero", [9, 18], [50, 90], 380, 10800, 2),
  ultimo: J("Ultimo volo", "Un arco d'acqua alla partenza, un deserto all'arrivo.", "campo", "linea cargo storico regionale", [10, 17], [60, 90], 340, 9800, 3),
  tempesta: J("Caccia ai temporali", "Gli altri lo aggirano. Lui ci entra e prende appunti.", "ippodromo", "lavoro", [10, 21], [80, 180], 110, 6000, 2),
  trapianto: J("Trapianto urgente", "Una cassetta blu e quattro persone che non parlano.", "campo", "affari elicottero", [0, 24], [25, 60], 240, 7600, 2),
  tournee: J("Banda in tournée", "Undici musicisti, un contrabbasso con il suo posto e il suo pasto.", "campo", "affari regionale storico", [11, 26], [40, 80], 320, 8800, 1),
  scuola: J("Scuola di volo", "Atterra, riparte, riatterra. A bordo qualcuno suda e qualcuno finge di no.", "pista", "elica aliante", [8, 18], [40, 90], 9, 420),
  vuoto: J("Volo quasi vuoto", "Centottanta posti, quattro passeggeri. Serve a non perdere il turno in pista.", "campo", "linea regionale", [5, 24], [45, 80], 360, 9800, 1),
  turisti: J("Giro turistico", "«Alla vostra destra.» Si inclinano tutti.", "tondo", "elicottero idro storico dirigibile elica", [10, 19], [25, 60], 16, 640),
  sorveglianza: J("Qualcuno guarda", "Stesso centro, stesso raggio, per ore. Chi lo manda non lo dice.", "tondo", "affari elica lavoro drone", [10, 28], [110, 240], 7, 2700, 3),
  campi: J("Lavoro nei campi", "Venti metri d'altezza, ottanta passate. Pranza in volo.", "righe", "lavoro", [5, 11], [40, 90], 9, 120),
  incendio: J("Antincendio", "Lago, bosco, lago, bosco. Il lago è un po' più basso, adesso.", "ippodromo", "idro elicottero", [8, 20], [60, 140], 22, 700, 1),
  striscione: J("Pubblicità", "Quaranta metri di stoffa, lettere rosse, vento contrario.", "linea", "lavoro dirigibile", [11, 19], [50, 110], 26, 380, 1),
  veleggio: J("Volo a vela", "Cerca l'aria che sale. Quando la trova, la tiene.", "spirale", "aliante", [11, 18], [60, 200], 40, 2100),
  cantiere: J("Trasporto sospeso", "Appeso sotto c'è un condizionatore grande come una cucina.", "fermo", "elicottero", [7, 16], [30, 80], 5, 300, 1),
  sonda: J("Sonda", "Sale, misura, scoppia, cade nel giardino di qualcuno.", "deriva", "pallone", [0, 24], [80, 120], 70, 24000),
  giro: J("Il giro del mondo", "È partito settimane fa da un cortile di scuola.", "deriva", "pallone", [0, 24], [200, 600], 380, 13000, 3),
  affari: J("Volo privato", "Due passeggeri, tre telefoni, un silenzio molto costoso.", "campo", "affari elicottero", [7, 23], [25, 70], 300, 11600),
  traffico: J("Radio del traffico", "Racconta gli ingorghi a chi ci sta dentro.", "tondo", "elicottero elica", [7, 20], [40, 80], 14, 480),
  pacchi: J("Consegna a domicilio", "Uno zerbino, una fotografia, uno zerbino.", "campo", "drone", [8, 21], [12, 25], 18, 160),
  raduno: J("Raduno", "Vanno tutti nello stesso prato, a guardarsi i motori.", "campo", "storico elica pallone", [9, 18], [30, 70], 90, 1100, 1),
  ronda: J("Ronda", "Un cerchio largo, il faro spento. Per ora.", "tondo", "elicottero drone", [18, 30], [40, 90], 8, 380),
};
export const JOB_IDS = Object.keys(JOBS) as JobId[];

// ------------------------------------------------------------------ carattere delle macchine
export const LIVERIES = { solita: "la livrea di sempre", retro: "i colori di una volta", nuda: "metallo nudo", stinta: "vernice stinta", festa: "una livrea celebrativa", mista: "metà dipinta di un'altra compagnia", bianca: "tutta bianca" } as const;
export type LiveryId = keyof typeof LIVERIES;
export const LIVERY_IDS = Object.keys(LIVERIES) as LiveryId[];
export const QUIRKS = [
  "Una luce d'ala che lampeggia fuori tempo.", "Il carrello di destra rientra sempre per secondo.", "Un portellone che fischia in la minore.", "La seconda toilette è chiusa dal 2034.", "Tira un po' a sinistra, come certi carrelli della spesa.", "Il finestrino 14F ha una riga a forma di sorriso.",
  "L'altoparlante di bordo gracchia solo sulle buone notizie.", "Ha una toppa rossa che nessuno ha mai ridipinto.", "Il motore di sinistra si avvia al terzo tentativo, sempre.", "Una targhetta interna dice «NON TOCCARE», e non si sa che cosa.", "In cabina c'è un adesivo di un campeggio.", "La moquette viene da un altro aereo, più felice.",
  "Vibra a ottomila metri esatti, poi smette.", "Il sedile di chi guida è stato vinto a una lotteria.", "Un nido, sotto l'ala, tenuto lì per scaramanzia.", "Le prese d'aria odorano di cannella.", "La porta davanti si chiude solo se le si parla.", "Il numero di coda ha una cifra di un altro carattere.",
] as const;
export const NICKS = "La Signora|Ginevra|Il Notaio|Caffettiera|Zia Berta|Il Barone|Pentola|Mezzanotte|Il Cugino|Saponetta|Ofelia|Trabiccolo|Il Professore|Lisca|Bambina|Colonnello|Tostapane|Fiammifero|La Vedova|Pasquale|Moscardino|Damigiana|Il Vescovo|Stella Storta|Cenerentola|Bradipo|Margherita|Scarpone|Piuma|Il Sospetto|Nebbiolo|Ragioniera|Tamburo|Uvetta|Il Lungo|Ciabatta|Sette Vite|Tornasole|Bigodino|Gelsomina".split("|");
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export const GRADES: Record<Grade, { label: string; color: string }> = { 1: { label: "di casa", color: "#a8b4cc" }, 2: { label: "non sempre", color: "#7ad0a0" }, 3: { label: "insolito", color: "#6ab8f0" }, 4: { label: "raro", color: "#c08af8" }, 5: { label: "rarissimo", color: "#ffb84a" }, 6: { label: "quasi una leggenda", color: "#ff7a9a" } };

// ------------------------------------------------------------------ il ricevitore
export type PieceId = "codice" | "nome" | "quota" | "rotta" | "meta";
export const PIECES: Record<PieceId, { label: string; note: string; color: string }> = {
  codice: { label: "Codice", note: "sei segni che non cambiano mai", color: "#ffb84a" }, nome: { label: "Nome", note: "come si presenta oggi", color: "#7ad0a0" }, quota: { label: "Quota", note: "quanto è in alto, dice", color: "#6ab8f0" }, rotta: { label: "Rotta", note: "dove punta, e quanto corre", color: "#c08af8" }, meta: { label: "Meta", note: "dove vuole arrivare", color: "#ff8a9a" },
};
export const PIECE_IDS = Object.keys(PIECES) as PieceId[];
export type GearId = "stelo" | "cavita" | "direttiva" | "orologio" | "eco" | "binocolo" | "tele" | "nastro" | "lavagna" | "tromba";
export type Rig = { gain: number; wide: number; split: number; up: number; clock: number; echo: number; eye: number; lens: number; tape: number; watch: number; ear: number };
export const GEARS: Record<GearId, { label: string; note: string; cost: number; rig: Partial<Rig> }> = {
  stelo: { label: "Antenna a stelo", note: "Un metro più in alto del camino. Il camino non l'ha presa bene.", cost: 220, rig: { gain: 0.08, up: 0.35 } },
  cavita: { label: "Filtro a cavità", note: "Una scatola di ottone vuota, tagliata al decimo. Lascia passare solo gli aerei.", cost: 360, rig: { split: 0.05, gain: 0.04 } },
  direttiva: { label: "Antenna direttiva", note: "Guarda da una parte sola, ma ci guarda sul serio.", cost: 640, rig: { gain: 0.1, wide: 0.08 } },
  orologio: { label: "Orologio al rubidio", note: "Sbaglia di un secondo ogni diecimila anni. Per i cerchi sulla carta basta.", cost: 780, rig: { clock: 1 } },
  eco: { label: "Radar a eco", note: "Viene da un peschereccio. Non chiede il nome a nessuno: tira un sasso e aspetta.", cost: 980, rig: { echo: 1 } },
  binocolo: { label: "Binocolo 10×50", note: "Pesa come un gatto. Vede le viti.", cost: 240, rig: { eye: 1 } },
  tele: { label: "Teleobiettivo", note: "Più lungo del braccio che lo regge.", cost: 560, rig: { lens: 1 } },
  nastro: { label: "Registratore di notte", note: "Prende nota dei passaggi mentre dormi, con una calligrafia terribile.", cost: 480, rig: { tape: 2 } },
  lavagna: { label: "Lavagna dei seguiti", note: "Gesso, quattro righe in più, e uno straccio che ha visto passare di tutto.", cost: 300, rig: { watch: 4 } },
  tromba: { label: "Tromba d'ascolto", note: "Un imbuto di legno puntato al cielo. Con la nebbia è l'unica che vede.", cost: 340, rig: { ear: 1 } },
};
export const GEAR_IDS = Object.keys(GEARS) as GearId[];
export const rigOf = (l: readonly GearId[]): Rig => { const r: Rig = { gain: 0, wide: 0, split: 0, up: 0, clock: 0, echo: 0, eye: 0, lens: 0, tape: 2, watch: 4, ear: 0 }; for (const g of l) for (const [k, n] of Object.entries(GEARS[g].rig) as [keyof Rig, number][]) r[k] += n; return r; };
/** L'orizzonte: per geometria, un aereo a undicimila metri si sente fino a circa quattrocento chilometri. */
export const horizon = (alt: number, mast = 25) => 4.12 * (Math.sqrt(Math.max(0, alt)) + Math.sqrt(mast));
export const RANGE = 420;
/** Quanti gradi di cielo mangiano i palazzi e i monti, in quella direzione. Ogni posto ha i suoi. */
export const maskAt = (key: string, deg: number): number => { const a = (deg * Math.PI) / 180, p = (k: string) => frac(`${key}:${k}`) * 6.283; return Math.max(0, 0.95 + Math.sin(a + p("a")) * 1.05 + Math.sin(a * 2 + p("b")) * 0.75 + Math.sin(a * 5 + p("c")) * 0.5); };
/** Da 0 a 1: quanto bene si sente. Zero se la curva della Terra o un palazzo sono in mezzo. */
export function hearAt(key: string, km: number, deg: number, alt: number, rig: Pick<Rig, "gain" | "up">): number {
  if (km > horizon(alt, 25 + rig.up * 30)) return 0; const rise = (Math.atan2(alt / 1000 - (km * km) / 17_000, Math.max(0.5, km)) * 180) / Math.PI, over = rise - maskAt(key, deg) * (1 - rig.up); if (over < -0.25) return 0;
  return Math.round(clamp(1.08 - (km / RANGE) * 0.95 + Math.min(0, over) * 1.4 + rig.gain) * 100) / 100;
}

// ------------------------------------------------------------------ agganciare
export const STEPS = 14;
/** Quanti pezzi puliti servono per riempire una casella. */
export const NEED = 2;
export const driftOf = (seed: string): number[] => { const a = frac(`${seed}:a`) * 6.28, b = frac(`${seed}:b`) * 6.28, u = 0.7 + frac(`${seed}:u`) * 0.5; return Array.from({ length: STEPS }, (_, i) => Math.round((Math.sin(i * 0.42 * u + a) * 0.56 + Math.sin(i * 0.93 + b) * 0.2) * 1000) / 1000); };
/** I messaggi che arrivano a ogni battuta: uno, due o tre insieme. Ogni pezzo passa quattro o cinque volte. */
export function pulsesOf(seed: string): PieceId[][] {
  const key = PIECE_IDS.flatMap((p) => [p, p, p, p, p]).map((p, i) => ({ p, k: frac(`${seed}:m${i}`) })).sort((a, b) => a.k - b.k).map((x) => x.p), out: PieceId[][] = Array.from({ length: STEPS }, () => []);
  for (const [i, p] of key.entries()) { let j = i % STEPS; for (let n = 0; n < STEPS && (out[j]!.includes(p) || out[j]!.length > 2); n += 1) j = (j + 1) % STEPS; if (!out[j]!.includes(p)) out[j]!.push(p); }
  return out;
}
export const okHand = (l: unknown): l is number[] => Array.isArray(l) && l.length === STEPS && l.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1.5);
export const okPicks = (l: unknown): l is number[] => Array.isArray(l) && l.length === STEPS && l.every((n) => Number.isInteger(n) && n >= -1 && n < PIECE_IDS.length);
export const beatAt = (q: number, off: number, many: number, rig: Rig) => clamp((q + rig.gain) * 1.35 * (1 - 0.85 * Math.min(1, (Math.abs(off) / (0.6 + rig.wide)) ** 2)) - (many - 1) * Math.max(0, 0.13 - rig.split));
export function catchOf(seed: string, hand: number[], picks: number[], q: number, rig: Rig): { got: Record<PieceId, number>; beats: number[] } {
  const d = driftOf(seed), pu = pulsesOf(seed), got = Object.fromEntries(PIECE_IDS.map((p) => [p, 0])) as Record<PieceId, number>;
  const beats = d.map((x, i) => { const p = picks[i]! < 0 ? null : PIECE_IDS[picks[i]!]!; if (!p || !pu[i]!.includes(p)) return 0; const k = beatAt(q, hand[i]! - x, pu[i]!.length, rig); if (k > 0.34) got[p] += k > 0.86 ? 2 : 1; return Math.round(k * 100) / 100; });
  return { got, beats };
}
export const fullOf = (got: Record<PieceId, number>): PieceId[] => PIECE_IDS.filter((p) => got[p] >= NEED);

// ------------------------------------------------------------------ che cosa non torna
export type ReadId = "giro" | "registro" | "gemello" | "ritardo" | "eco" | "vento" | "macchia" | "disegno";
export const READS: Record<ReadId, { label: string; note: string }> = {
  giro: { label: "Il giro", note: "La forma della traccia dice il mestiere." }, registro: { label: "Il registro", note: "Quello che c'è scritto, contro quello che fa." }, gemello: { label: "Il gemello", note: "Qualcun altro ha sentito lo stesso codice. Può essere la stessa macchina?" }, ritardo: { label: "Il ritardo", note: "Ogni tetto disegna un cerchio. Dove si incrociano, è partito il segnale." },
  eco: { label: "L'eco", note: "Il radar vede le forme, non i nomi. Lì c'è qualcosa?" }, vento: { label: "Il vento", note: "Lassù l'aria è la stessa per tutti. Chi ne racconta un'altra?" }, macchia: { label: "La macchia", note: "Quando tutti perdono precisione insieme, al centro c'è qualcosa." }, disegno: { label: "Il disegno", note: "Certe tracce sono figure. Che cosa verrà fuori?" },
};
export const READ_IDS = Object.keys(READS) as ReadId[];
/** Il verdetto su un mezzo: di solito è un guasto. */
export type VerdictId = "regolare" | "guasto" | "falso" | "copia" | "muto" | "spia";
export const VERDICTS: Record<VerdictId, { label: string; note: string }> = {
  regolare: { label: "Tutto regolare", note: "Fa quello che dice. Capita quasi sempre." }, guasto: { label: "È un guasto", note: "C'è, vola, e uno strumento racconta male." }, falso: { label: "Non esiste", note: "Una voce senza aereo intorno." }, copia: { label: "Usa un nome altrui", note: "L'aereo c'è, ma non è quello." }, muto: { label: "Ha smesso di parlare", note: "Un'eco senza voce. Qualcuno ha spento." }, spia: { label: "Guarda qualcosa", note: "È tutto in regola, tranne il motivo." },
};
export const VERDICT_IDS = Object.keys(VERDICTS) as VerdictId[];
export type FateId = "tieni" | "vendi" | "pubblica" | "avvisa" | "guardia";
export const FATES: Record<FateId, { label: string; note: string }> = {
  tieni: { label: "Tienilo per te", note: "Un fascicolo in più nel cassetto. Il cassetto non parla." }, vendi: { label: "Vendilo", note: "C'è chi paga per sapere, e di più per essere l'unico." }, pubblica: { label: "Pubblicalo", note: "Il bollettino degli appassionati lo leggono anche i giornali." }, avvisa: { label: "Avvisa chi vola", note: "Due righe, senza firma. Le persone in cabina hanno una memoria lunga." }, guardia: { label: "Portalo alla Guardia", note: "Meno calore addosso. Loro, ufficialmente, lo sapevano già." },
};
export const FATE_IDS = Object.keys(FATES) as FateId[];
/** Le figure che qualcuno disegna in cielo: spezzate, in un quadrato da 0 a 100. */
export const DOODLES: Record<string, { label: string; p: [number, number][] }> = {
  cuore: { label: "Un cuore", p: [[50, 92], [18, 60], [6, 36], [14, 14], [32, 10], [50, 30], [68, 10], [86, 14], [94, 36], [82, 60], [50, 92]] }, stella: { label: "Una stella", p: [[50, 4], [62, 38], [98, 38], [69, 59], [80, 94], [50, 72], [20, 94], [31, 59], [2, 38], [38, 38], [50, 4]] }, casa: { label: "Una casa", p: [[10, 92], [10, 46], [50, 10], [90, 46], [90, 92], [60, 92], [60, 62], [42, 62], [42, 92], [10, 92]] }, pesce: { label: "Un pesce", p: [[96, 24], [70, 48], [44, 24], [16, 30], [4, 50], [16, 70], [44, 76], [70, 52], [96, 76], [88, 50], [96, 24]] },
  corona: { label: "Una corona", p: [[8, 84], [4, 26], [28, 54], [50, 12], [72, 54], [96, 26], [92, 84], [8, 84]] }, domanda: { label: "Un punto interrogativo", p: [[24, 30], [30, 12], [52, 6], [74, 16], [76, 36], [56, 50], [50, 70], [50, 78], [54, 90], [46, 90], [50, 78]] }, freccia: { label: "Una freccia", p: [[4, 58], [60, 58], [60, 82], [96, 50], [60, 18], [60, 42], [4, 42], [4, 58]] }, gatto: { label: "Un gatto", p: [[16, 92], [10, 40], [14, 8], [34, 28], [66, 28], [86, 8], [90, 40], [84, 92], [62, 74], [50, 82], [38, 74], [16, 92]] },
  albero: { label: "Un albero", p: [[44, 96], [44, 76], [10, 76], [34, 50], [20, 50], [40, 26], [30, 26], [50, 4], [70, 26], [60, 26], [80, 50], [66, 50], [90, 76], [56, 76], [56, 96], [44, 96]] }, nota: { label: "Una nota", p: [[34, 78], [34, 10], [84, 4], [84, 66], [76, 80], [60, 80], [58, 66], [72, 60], [84, 66], [84, 24], [34, 30], [34, 78], [24, 92], [10, 90], [10, 76], [22, 70], [34, 78]] }, fulmine: { label: "Un fulmine", p: [[60, 4], [18, 56], [46, 56], [32, 96], [84, 38], [54, 38], [60, 4]] }, ancora: { label: "Un'ancora", p: [[50, 26], [42, 14], [50, 6], [58, 14], [50, 26], [50, 90], [22, 80], [8, 54], [20, 62], [22, 80], [50, 90], [78, 80], [80, 62], [92, 54], [78, 80], [50, 90], [50, 40], [30, 40], [70, 40], [50, 40]] },
  tazza: { label: "Una tazza", p: [[14, 24], [22, 88], [66, 88], [74, 24], [14, 24], [74, 24], [72, 36], [94, 38], [92, 64], [69, 68]] }, aereo: { label: "Un aereo", p: [[50, 4], [56, 34], [96, 60], [96, 68], [56, 56], [54, 80], [68, 92], [50, 88], [32, 92], [46, 80], [44, 56], [4, 68], [4, 60], [44, 34], [50, 4]] },
};
export const DOODLE_IDS = Object.keys(DOODLES);

// ------------------------------------------------------------------ dove sta tutto
export type Pt = [number, number]; /** chilometri a est e a nord dell'antenna */
export type Field = { id: number; name: string; x: number; y: number; run: number; lights: boolean };
/** Quello che un mezzo mostra di sé. bid vale solo per oggi: chi è davvero lo si scopre agganciandolo. */
export type Blip = {
  bid: string; x: number; y: number; alt: number; kmh: number; hdg: number; climb: -1 | 0 | 1; q: number; trail: Pt[]; prec: number;
  /** dopo l'aggancio, o se l'avevi già incontrato */ pid: string | null; known: PieceId[]; name: string; code: string; model: string | null; grade: Grade | null; to: string; watch: boolean; sos: boolean; fast: string | null; /** un mezzo di pista che dichiara di volare */ car: boolean; /** ha smesso di parlare: questo è l'ultimo punto detto */ silent: boolean; caseId: string | null;
};
export type EchoDot = { x: number; y: number; s: number };
export type Livery = { c: [string, string, string]; mark: MarkId; band: 0 | 1 | 2 | 3; kind: LiveryId; old: number };
export type PlaneCard = {
  pid: string; at: number; last: number; n: number; known: PieceId[]; code: string; name: string; reg: string; model: string | null; seen: boolean; op: string | null; grade: Grade; year: number; nick: string; quirk: string | null; livery: Livery | null; city: string; cities: string[]; job: JobId | null; best: number; watch: boolean; base: string | null; gone: boolean; news: string | null;
};
export type Photo = { id: string; pid: string; at: number; city: string; hour: number; w: Weather; model: string; livery: Livery; score: number; off: number; gear: number; keep: boolean; /** una luce, invece di un aereo */ lamp?: LampId; back?: boolean };
/** Un passaggio alla finestra: la pagina lo disegna, la forma si riconosce, il nome lo mette chi guarda. */
export type Pass = { bid: string; model: string; livery: Livery; ltr: boolean; high: number; night: boolean; hum: number; secs: number; known: boolean; opts: string[]; fog: boolean; lamp?: LampId; back?: boolean };
export type Proof =
  | { k: "giro"; trail: Pt[]; opts: { id: string; label: string }[] }
  | { k: "registro"; paper: { model: string; kmh: number; top: number; year: number; owner: string }; saw: { model: string | null; kmh: number; alt: number }; opts: { id: string; label: string }[] }
  | { k: "gemello"; a: { city: string; min: number }; b: { city: string; min: number }; km: number; mins: number; kmh: number; opts: { id: string; label: string }[] }
  | { k: "ritardo"; at: Pt; roofs: { name: string; x: number; y: number; km: number }[]; soft: number }
  | { k: "eco"; at: Pt; dots: EchoDot[]; opts: { id: string; label: string }[] }
  | { k: "vento"; rows: { bid: string; name: string; dir: number; kmh: number }[] }
  | { k: "macchia"; rows: { x: number; y: number; prec: number }[] }
  | { k: "disegno"; line: Pt[]; opts: { id: string; label: string }[] };
export type Dossier = { id: string; kind: "mezzo" | "macchia"; pid: string; name: string; code: string; at: number; city: string; until: number; reads: Partial<Record<ReadId, string>>; can: ReadId[]; wait: number; tries: number; verdict: VerdictId | null; right: VerdictId | null; says: string; fate: FateId | null; open: boolean; trail: Pt[] };

// ------------------------------------------------------------------ le emergenze: si finisce sempre a terra, sani e salvi
export type SosStep = { q: string; opts: { id: string; label: string; notes: string[] }[] };
export type Sos = { id: string; bid: string; name: string; model: string | null; souls: number; why: string; until: number; step: number; steps: number; now: SosStep | null; good: number; done: boolean };

// ------------------------------------------------------------------ le richieste, le serie, i gradi
export const zoneOf = (lat: number, lon: number): string => (lon < -30 ? (lat > 12 ? "na" : "sa") : lon > 110 && lat < -10 ? "oc" : lon < 60 && lat > 35.5 && lon < 45 ? "eu" : lon < 42 && lat <= 35.5 && !(lon > 34 && lat > 12) ? "af" : "as");
export type WantKind = "sentire" | "vedere" | "foto";
export type Want = { id: string; who: string; pid: string; kind: WantKind; fam: FamId | null; model: string | null; op: string | null; text: string; pay: number; until: number; done: boolean };
export type SetRow = { id: string; label: string; note: string; need: readonly string[] };
const of = (fam: FamId) => MODELS.filter((m) => m.fam === fam).map((m) => `m:${m.id}`), ops = (s: string) => s.split(" ").map((o) => `o:${o}`), S = (id: string, label: string, note: string, need: string[]): SetRow => ({ id, label, note, need });
export const SETS: SetRow[] = [
  S("linea", "Orario di linea", "Gli otto che portano la gente.", of("linea")), S("regionale", "Mezz'ora e siamo giù", "I cinque che non fanno in tempo a servire il caffè.", of("regionale")), S("cargo", "Pancia piena", "I sei che lavorano di notte.", of("cargo")), S("elica", "Chi ha un'elica", "I cinque dell'aeroclub.", of("elica")), S("idro", "Piste bagnate", "I quattro che partono dall'acqua.", of("idro")), S("affari", "Senza scritte", "I sei che non dicono dove vanno.", of("affari")),
  S("storico", "Odore d'olio", "I sei che dovrebbero stare in un museo.", of("storico")), S("lavoro", "Giorni feriali", "I cinque che il cielo lo usano per lavoro.", of("lavoro")), S("aliante", "Senza motore", "I tre che vanno a nuvole.", of("aliante")), S("elicottero", "Pale", "I cinque che sanno stare fermi.", of("elicottero")), S("lievi", "Più leggeri dell'aria", "Palloni e dirigibili, tutti e sei.", [...of("dirigibile"), ...of("pallone")]), S("strani", "Pagina strappata", "Tre prototipi e due che volano da soli.", [...of("prototipo"), ...of("drone")]),
  S("bandiere", "Bandiere", "Otto grandi compagnie.", ops("meridiana boreale pacifica andina sahel celeste monsone atlantica")), S("bizzarre", "Code che non si dimenticano", "Quattro compagnie con un carattere.", ops("fenice eco lilla soloun")), S("merci", "Bolla di consegna", "Cinque che portano cose.", ops("notte tartaruga pacchi ferro postale")), S("circoli", "Il bar dell'aeroporto", "Cinque circoli, cinque litigi sul tempo.", ops("aeroclub veleggio vecchieali ariacalda doposcuola")), S("servizio", "In servizio", "Quelli a cui si fa spazio.", ops("soccorso guardia boschi meteo tarature")), S("ombre", "Nessuna insegna", "Due che preferirebbero non essere in elenco.", ops("grigia nessuna")),
  S("vernici", "Vernici", "Sette modi di essere dipinti.", LIVERY_IDS.map((l) => `l:${l}`)), S("anta", "Più vecchi di noi", "Uno per ogni decennio che ha ancora le ali.", ["d:1930", "d:1950", "d:1970", "d:1980", "d:1990", "d:2000", "d:2010", "d:2020", "d:2030"]), S("mestieri", "Che lavoro fai?", "Dodici ragioni per stare in aria.", ["posta", "misura", "scuola", "turisti", "veleggio", "campi", "traffico", "sonda", "affari", "incendio", "linea", "pacchi"].map((j) => `j:${j}`)), S("rari", "Mestieri rari", "Otto voli che non passano due volte.", ["prova", "consegna", "ultimo", "tempesta", "trapianto", "tournee", "sorveglianza", "giro"].map((j) => `j:${j}`)),
  S("gradi", "Tutta la scala", "Dal solito al quasi impossibile.", [1, 2, 3, 4, 5, 6].map((g) => `g:${g}`)), S("ore", "Ventiquattr'ore di cielo", "Un passaggio in ogni fetta del giorno.", [0, 1, 2, 3, 4, 5].map((h) => `h:${h}`)), S("tempi", "Con qualunque tempo", "Una fotografia per ogni cielo.", ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve"].map((w) => `w:${w}`)), S("album", "Rullino", "Una bella fotografia per otto famiglie.", ["linea", "regionale", "cargo", "elica", "elicottero", "affari", "storico", "lavoro"].map((f) => `f:${f}`)),
  S("letture", "Otto domande", "Ognuna, almeno una volta, con la risposta giusta.", READ_IDS.map((r) => `r:${r}`)), S("verdetti", "Il timbro", "Sei verdetti, tutti giusti.", VERDICT_IDS.map((v) => `v:${v}`)), S("figure", "Scritto nel cielo", "Sei figure riconosciute prima della fine.", ["cuore", "stella", "gatto", "casa", "freccia", "albero"].map((d) => `dis:${d}`)), S("mondo", "Cieli d'altri", "Ascoltato da ogni angolo del mondo.", ["eu", "na", "sa", "af", "as", "oc"].map((z) => `z:${z}`)),
];
export const RANKS: [number, string][] = [[0, "Naso all'insù"], [20, "Chi conta le code"], [70, "Occhio di gabbiano"], [180, "Orecchio di torre"], [420, "Memoria di hangar"], [900, "Lo sa prima la torre o lo sai tu"]];
export const rankOf = (n: number) => RANKS.reduce((a, [p], i) => (n >= p ? i : a), 0);
/** Quanto si fidano gli appassionati. Si perde gridando al falso. */
export const REPS: [number, string][] = [[0, "Chi è?"], [10, "Uno di noi"], [30, "Da ascoltare"], [70, "Da consultare"], [140, "Da citare"]];
export const repOf = (n: number) => REPS.reduce((a, [p], i) => (n >= p ? i : a), 0);
export const ROOF_COST = { vicino: 160, lontano: 480 };
export const NEAR_MAX = 6, FAR_MAX = 5;

// ------------------------------------------------------------------ fra server e pagina
export type RoofRow = { id: string; kind: "vicino" | "lontano"; label: string; km: number; host: string; cost: number; own: boolean; /** dove sta, visto da casa; per i lontani zero */ x: number; y: number };
export type Trip = { at: number; from: string; to: string; job: JobId; live: boolean };
export type WatchRow = { pid: string; name: string; model: string | null; livery: Livery | null; now: string; trips: Trip[]; news: string | null; sketch: Pt[][] };
export type Meet = { week: number; a: string; b: string; town: string; seen: number; ready: boolean; used: boolean };
export type TrafficView = {
  now: number; sky: string; home: string; skies: string[]; hour: number; w: Weather; wind: [number, number]; aboard: boolean; credits: number; heat: number; side: "red" | "blue"; gear: GearId[]; rig: Rig; mask: number[]; fields: Field[]; blips: Blip[]; echoes: EchoDot[]; empty: boolean; jam: boolean;
  guard: { bid: string; from: number; until: number; hid: boolean } | null; support: number; lend: boolean; lent: number; hidden: number; cover: number; total: number; week: number; cards: PlaneCard[] | null; count: number; photos: Photo[]; cases: Dossier[]; watch: WatchRow[]; roofs: RoofRow[]; wants: Want[]; sos: Sos | null; meet: Meet | null; keys: string[]; claimed: string[]; arc: CaseCard[]; arcAll: number; towns: { city: string; lat: number; lon: number }[]; sights: Sight[]; lamps: LampId[]; drawer: Drawer | null;
  pts: number; rank: number; rep: number; repRank: number; night: { until: number; ready: boolean } | null; book: Record<string, number>; log: { at: number; text: string }[];
};
export type Drawer = { slips: { id: string; at: number; text: string; tie: number }[]; notes: { tie: number; text: string; pen: string | null }[]; calling: boolean; last: { ask: string; o: [string, string][] } | null };
export type Hook = { seed: string; bid: string; q: number; name: string; had: PieceId[] };
export type TrafficReply = { view: TrafficView; says: string; gains: string[]; bad?: boolean; hook?: Hook; pass?: Pass; photo?: Photo; quiz?: { id: string; read: ReadId; proof: Proof }; dossier?: string; list?: { name: string; role: string; note: string; pid: string | null }[]; got?: CaseCard | null; pid?: string };
export type TrafficPulse = { guard: boolean; sos: boolean; news: boolean } | null;
