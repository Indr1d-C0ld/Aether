// La sala d'ascolto: reti di gente che si parla di nascosto, e un rapporto in cui ogni frase dice quanto ne sei sicuro.
// Qui stanno le regole che servono a tutt'e due le parti; chi c'è davvero dietro una rete lo sa solo il server (server/sala-gen.ts).
import { clamp, frac, mark, type CaseCard, type Grade } from "./traffic.ts";
export { clamp, frac, mark, GRADES, type CaseCard, type Grade } from "./traffic.ts";

export const MIN = 60_000, H = 3600_000, DAY = 24 * H;

// ------------------------------------------------------------------ i tratti che si possono sentire
export type HourId = 0 | 1 | 2 | 3;
export const HOURS: Record<HourId, { label: string; what: string; at: [number, number] }> = {
  0: { label: "all'alba", what: "Parlano quasi solo fra le quattro e le otto, quando in strada ci sono i fornai.", at: [4, 8] }, 1: { label: "di giorno", what: "Parlano di giorno, in mezzo al rumore di tutti.", at: [10, 16] },
  2: { label: "di sera", what: "Parlano dopo cena, quando nelle case si accendono i televisori.", at: [18, 23] }, 3: { label: "di notte", what: "Parlano a notte fonda, e a bassa voce.", at: [0, 4] },
};
export type FormId = "stella" | "catena" | "anello" | "doppia" | "coro";
export const FORMS: Record<FormId, { label: string; note: string; what: string }> = {
  stella: { label: "Una stella", note: "Uno chiama, tutti rispondono a lui.", what: "Uno chiama e tutti rispondono: è una stella." }, catena: { label: "Una catena", note: "Ognuno conosce solo chi viene dopo.", what: "Ognuno parla solo con il successivo: è una catena." },
  anello: { label: "Un anello", note: "La parola gira, e torna a chi ha cominciato.", what: "La parola fa il giro e torna indietro: è un anello." }, doppia: { label: "Due stelle", note: "Due gruppi, e un filo solo che li tiene insieme.", what: "Due gruppi e un filo solo in mezzo: sono due stelle." },
  coro: { label: "Un coro", note: "Parlano tutti con tutti, spesso insieme.", what: "Parlano tutti con tutti: è un coro." },
};
export const FORM_IDS = Object.keys(FORMS) as FormId[];
export type FolkId = "strada" | "banco" | "carte" | "turni" | "arte" | "fili";
export const FOLKS: Record<FolkId, { label: string; what: string; trades: string[] }> = {
  strada: { label: "gente di strada", what: "Dietro le mani c'è chi guida, carica e consegna.", trades: ["taxi", "corriere", "camion", "porto", "cargo", "metro"] }, banco: { label: "gente di bottega", what: "Dietro le mani c'è chi sta a un banco e conosce i clienti per nome.", trades: ["bar", "chef", "elettronica", "farmacia", "estetista", "croupier"] },
  carte: { label: "gente di scrivania", what: "Dietro le mani c'è chi firma, archivia e timbra.", trades: ["contabile", "archivista", "sportello", "tribunale", "pm", "docente", "giornalista"] }, turni: { label: "gente che fa i turni", what: "Dietro le mani c'è chi lavora quando gli altri dormono.", trades: ["guardia", "custode", "corsia", "agente", "centralino"] },
  arte: { label: "gente da palco", what: "Dietro le mani c'è chi suona, studia, o aspetta la grande occasione.", trades: ["dj", "musicista", "matricola", "senza", "fotoreporter"] }, fili: { label: "gente di fili", what: "Dietro le mani c'è chi con i cavi ci lavora.", trades: ["reti", "elettricista", "analista", "consulente"] },
};
export const FOLK_IDS = Object.keys(FOLKS) as FolkId[];

// ------------------------------------------------------------------ le ventiquattro ragioni
export type Plan = { id: string; label: string; /** quello che si legge, una volta aperto il messaggio */ msg: string };
export type Reason = { id: string; label: string; note: string; hour: HourId; form: FormId; folk: FolkId; serious: boolean; rare: 0 | 1 | 2 | 3; plans: [Plan, Plan]; /** come va a finire, comunque */ end: string };
const R = (id: string, label: string, note: string, hour: HourId, form: FormId, folk: FolkId, rare: 0 | 1 | 2 | 3, serious: 0 | 1, a: [string, string], b: [string, string], end: string): Reason => ({ id, label, note, hour, form, folk, rare, serious: Boolean(serious), plans: [{ id: `${id}1`, label: a[0], msg: a[1] }, { id: `${id}2`, label: b[0], msg: b[1] }], end });
export const REASONS: Reason[] = [
  R("formaggio", "Contrabbando di formaggio", "Forme intere, senza un timbro. L'odore è la parte difficile.", 0, "catena", "strada", 0, 0, ["Un carico in arrivo", "LE RUOTE GIALLE ARRIVANO SU QUATTRO RUOTE NERE"], ["Un assaggio per i compratori", "PORTARE PANE. NIENTE COLTELLI SEGHETTATI"], "Il quartiere ha odorato di stalla fino a mezzogiorno, e nessuno se n'è lamentato."),
  R("sciopero", "Uno sciopero da tenere segreto", "Se si viene a sapere prima, non è più uno sciopero: è una riunione.", 1, "coro", "turni", 0, 0, ["Incrociare le braccia tutti insieme", "QUANDO SUONA LA SIRENA NESSUNO SI ALZA"], ["Un corteo sotto le finestre", "SCARPE COMODE E FISCHIETTI"], "Per un'ora la città ha scoperto quante persone la tengono accesa."),
  R("scacchi", "Un torneo di scacchi clandestino", "Le puntate sono alte, i silenzi lunghissimi.", 3, "anello", "carte", 1, 0, ["La finale", "IL CAVALLO STANCO CONTRO LA TORRE STORTA"], ["Cambiare la bisca", "PORTATE LE SCACCHIERE DALL'ALTRA PARTE DEL CORTILE"], "Ha vinto chi muoveva più piano. La rivincita è già fissata."),
  R("festa", "Una festa a sorpresa", "La segretezza è assoluta. La torta un po' meno.", 2, "stella", "banco", 0, 0, ["La festa", "LUCI SPENTE, POI TUTTI INSIEME. NON TOSSITE"], ["Portare via il festeggiato per qualche ora", "DITEGLI CHE SI È ROTTA LA CALDAIA"], "Ha finto di non saperne niente, e ha pianto lo stesso."),
  R("file", "Tassisti che si scambiano le file", "Sanno prima di tutti dove pioverà gente.", 1, "coro", "strada", 0, 0, ["Occupare insieme la stazione", "TUTTI AL BINARIO DUE, FARI SPENTI"], ["Lasciare a piedi un quartiere", "OGGI LÀ NON SI SALE. CHE CAMMININO"], "Il tassametro ha detto la sua, e la fila si è sciolta da sé."),
  R("tartufi", "Cercatori di tartufi abusivi", "Il cane è l'unico che conosce il posto, e non parla.", 0, "anello", "banco", 1, 0, ["Una raccolta nel parco pubblico", "PORTARE IL CANE BUONO E LASCIARE A CASA QUELLO CHE ABBAIA"], ["Vendere tutto a un ristorante solo", "PESA TANTO E PUZZA BENE: ENTRA DALLA CUCINA"], "Il parco ha qualche buca in più, il menu del giorno un piatto in più."),
  R("famiglie", "Due famiglie che non si parlano", "Dal 1994, per una recinzione. I nipoti hanno trovato un'altra strada.", 2, "doppia", "banco", 1, 0, ["Una cena per fare la pace", "DUE TAVOLI VICINI, E POI UN TAVOLO SOLO"], ["Un matrimonio di nascosto", "GLI ANELLI LI TIENE IL BARISTA"], "La recinzione è ancora lì. Adesso ha un cancello."),
  R("teatro", "Una compagnia che prova senza permesso", "Il teatro è chiuso da anni. Il sipario no.", 2, "coro", "arte", 0, 0, ["Una prima abusiva", "IL TERZO ATTO SENZA LAMPADARIO"], ["Portare via le quinte", "IL BOSCO DI CARTONE PASSA DALLA PORTA PICCOLA"], "Undici spettatori, dodici applausi: qualcuno ha battuto le mani due volte."),
  R("esami", "Risposte d'esame in vendita", "Il prezzo sale con la paura.", 1, "stella", "arte", 0, 0, ["Dettare le risposte durante la prova", "DUE COLPI DI TOSSE VOGLIONO DIRE B"], ["Copiare le tracce la sera prima", "LA FOTOCOPIATRICE DEL SECONDO PIANO NON FA DOMANDE"], "Hanno preso tutti lo stesso voto. È stato quello a tradirli."),
  R("listini", "Aziende che si accordano sui prezzi", "Concorrenti di giorno, commensali a pranzo.", 1, "doppia", "carte", 2, 1, ["Alzare i listini lo stesso giorno", "TUTTI SU DI DODICI. POI FACCIAMO GLI OFFESI"], ["Dividersi i clienti", "A NOI IL NORD DEL FIUME, A VOI IL RESTO"], "Il giorno dopo i cartellini erano nuovi, e tutti uguali."),
  R("colpo", "Una crew che prepara un colpo", "Parlano poco, con numeri al posto dei nomi.", 3, "stella", "fili", 2, 1, ["Entrare in una sede", "IL SETTE TIENE LA SCALA, IL TRE TIENE IL TEMPO"], ["Staccare la luce a un isolato", "DUE MINUTI DI BUIO BASTANO"], "Qualcuno è uscito da una porta di servizio con una borsa troppo leggera."),
  R("voci", "Voci per muovere la Borsa", "Una notizia falsa pesa quanto una vera, ma costa meno.", 0, "stella", "carte", 2, 1, ["Far girare una fusione inventata", "DIRE «SÌ» A CHI CHIEDE, E «NON POSSO» A CHI INSISTE"], ["Comprare prima dell'annuncio", "PICCOLI PEZZI, MANI DIVERSE, PRIMA DELLA CAMPANELLA"], "Il grafico ha fatto un gradino. Qualcuno ci si è seduto sopra."),
  R("ricambi", "Ricambi caduti da un camion", "Cadono sempre nello stesso punto, e sempre in piedi.", 3, "catena", "strada", 1, 1, ["Uno scarico in un garage", "CLACSON CORTO, SARACINESCA A METÀ"], ["Cambiare le targhe alle casse", "LE ETICHETTE VECCHIE NELLA STUFA"], "Nel garage è rimasta una rondella. È quella giusta."),
  R("gatti", "Chi sfama i gatti del porto", "Quarantuno gatti, nove persone, un regolamento scritto.", 3, "coro", "turni", 0, 0, ["Una grande pesca di avanzi", "LISCHE NO. SI SONO LAMENTATI"], ["Spostare una cucciolata", "CINQUE GRIGI E UNO CHE SOFFIA"], "I gatti hanno mangiato. Non hanno ringraziato."),
  R("medicine", "Medicine portate fuori orario", "La farmacia chiude alle otto. La febbre no.", 3, "catena", "turni", 1, 0, ["Una consegna attraverso la città", "LA SCATOLA BLU, IN FRIGO FINO ALL'ULTIMO"], ["Svuotare un magazzino prima che scada", "SCADONO DOMENICA, SERVONO OGGI"], "Alle quattro del mattino qualcuno ha potuto dormire."),
  R("muri", "Chi dipinge i muri di notte", "Hanno un colore a testa. Il verde litiga sempre.", 3, "anello", "arte", 0, 0, ["Un muro lungo cento metri", "PORTARE LA SCALA E MOLTO CIELO"], ["Coprire un cartellone", "SOTTO LA PUBBLICITÀ C'ERA UNA FINESTRA: RIMETTERLA"], "La mattina il muro aveva un mare. C'è chi si è fermato a guardare le onde."),
  R("orti", "Orti piantati sui tetti altrui", "I proprietari pagano l'acqua senza sapere di avere le zucchine.", 0, "coro", "banco", 0, 0, ["Un raccolto tutti insieme", "SONO MATURI. CESTE MORBIDE"], ["Occupare un tetto nuovo", "LÀ C'È SOLE FINO ALLE SETTE E NESSUNO CHE GUARDA IN SU"], "Sulle scale c'era una fila di terra, e un pomodoro dimenticato."),
  R("lettere", "Lettere d'amore per interposta persona", "Quattro mani per arrivare da un cuore a un altro.", 2, "catena", "carte", 1, 0, ["La prima volta che si vedono", "AVRÀ UN LIBRO ROSSO E MOLTA PAURA"], ["Restituire tutte le lettere", "OTTANTASEI BUSTE, SENZA APRIRLE"], "Il libro rosso è rimasto sulla panchina. Loro no."),
  R("spie", "Radioamatori che giocano alle spie", "Hanno anche il passaporto. È disegnato a mano.", 2, "anello", "fili", 1, 0, ["Uno scambio di valigette", "DENTRO CI SONO PANINI. NON DITELO AL SEI"], ["Smascherare la talpa", "È STATO IL DUE. IL DUE DICE IL QUATTRO"], "La talpa era il tesoriere. Hanno cenato insieme."),
  R("palazzo", "Un palazzo contro il suo amministratore", "L'ascensore è fermo da marzo. La pazienza da aprile.", 2, "coro", "turni", 0, 0, ["Non pagare le spese, tutti insieme", "LA CASSETTA DEL SESTO PIANO RESTA VUOTA"], ["Cambiare la serratura del locale caldaia", "LA CHIAVE NUOVA GIRA AL CONTRARIO"], "L'ascensore è ripartito. Si ferma al piano sbagliato, ma si ferma."),
  R("ricetta", "Una ricetta che passa di cucina in cucina", "Ognuno ne conosce un ingrediente. Nessuno il piatto.", 1, "catena", "banco", 1, 0, ["Cucinarla per la prima volta", "FUOCO BASSO. POI, FINALMENTE, IL SETTIMO"], ["Venderla a una catena di ristoranti", "TOGLIERE LA NOCE MOSCATA PRIMA DI CONSEGNARE"], "Il piatto è uscito dalla cucina coperto. Chi l'ha assaggiato non ha voluto parlarne."),
  R("corse", "Corse di furgoni", "Freni vecchi, motori vecchi, orgoglio nuovo.", 3, "doppia", "strada", 1, 0, ["Una corsa intorno al porto", "TRE GIRI. CHI ROVESCIA LE CASSETTE PAGA"], ["Truccare un motore", "NESSUNO GUARDI SOTTO IL COFANO AZZURRO"], "Ha vinto un furgone dei gelati. La musica era ancora accesa."),
  R("corrente", "Chi si allaccia alla corrente del vicino", "Il vicino ha una serra di orchidee e non ci ha fatto caso.", 1, "doppia", "fili", 1, 0, ["Un cavo attraverso il cortile", "PASSARE SOTTO I PANNI STESI"], ["Attaccare un intero capannone", "IL CONTATORE GIRERÀ ALL'INDIETRO, NON SPAVENTARSI"], "Per una sera due palazzi hanno avuto la stessa luce tremolante."),
  R("quadro", "Chi vuole riportare un quadro al museo", "Prenderlo è stato facile. Restituirlo fa tremare le mani.", 0, "doppia", "arte", 3, 0, ["Rimetterlo al suo posto", "IL CHIODO È ANCORA LÌ. ANCHE LA POLVERE"], ["Lasciarlo davanti alla porta", "INCARTATO BENE: PIOVERÀ"], "Il guardiano l'ha trovato dritto. Prima era sempre stato un po' storto."),
];
export const reasonById = new Map(REASONS.map((r) => [r.id, r]));
export const planById = new Map(REASONS.flatMap((r) => r.plans.map((p) => [p.id, p] as const)));

// ------------------------------------------------------------------ quello che sembra una spia e non lo è
export type Noise = { id: string; label: string; note: string; every: number; end: string };
const N = (id: string, label: string, every: number, note: string, end: string): Noise => ({ id, label, every, note, end });
export const NOISES: Noise[] = [
  N("forno", "Un forno a microonde", 5, "Due minuti e mezzo, tre volte al giorno. La lasagna non ha segreti di Stato.", "Qualcuno ha imparato ad aspettare il suono prima di aprire lo sportello."), N("termostato", "Un termostato", 9, "Scatta ogni volta che ha un dubbio.", "Il termostato è stato cambiato. In casa, adesso, hanno freddo in silenzio."),
  N("insegna", "Un'insegna al neon", 11, "Ronza la A di FARMACIA. Le altre lettere non c'entrano.", "La A è spenta. FARM CIA attira clienti nuovi."), N("televisore", "Un vecchio televisore", 6, "Acceso alla stessa ora da quarant'anni, dalla stessa persona, per compagnia.", "Il televisore ha avuto una sedia d'onore e la spina staccata."),
  N("culla", "Un ascoltabimbi", 8, "Trasmette un respiro piccolissimo. Mezzo quartiere ne conosce il ritmo.", "Il bambino dorme ancora. Adesso lo sente solo chi deve."), N("ascensore", "Un ascensore", 7, "Al quarto piano dice qualcosa. Sempre la stessa.", "Una goccia d'olio, e il quarto piano è tornato un piano qualunque."),
  N("acquario", "La pompa di un acquario", 10, "Dentro vive un pesce che si chiama Ammiraglio.", "L'Ammiraglio ha una pompa nuova e nuota con una certa superiorità."), N("cancello", "Un cancello automatico", 7, "Si apre da solo quando passa il tram. Il tram non lo sa.", "Il cancello obbedisce di nuovo al suo telecomando. Il tram è passato senza salutare."),
  N("cimice", "Un soprammobile che ascolta", 12, "Una civetta di legno, regalo di un cliente. Dentro è cava.", "La civetta è finita in una scatola di latta. Chi l'aveva regalata ha smesso di telefonare."), N("caffe", "Una macchina del caffè", 5, "Ogni espresso è un messaggio lungo, denso, e privo di contenuto.", "La macchina è a posto. Il caffè è rimasto com'era, purtroppo."),
];
export const noiseById = new Map(NOISES.map((n) => [n.id, n]));
export const NOTHING = "niente", NEVER = "mai", NOBODY = "nessuno";

// ------------------------------------------------------------------ dodici modi di trasmettere
/** Il segno che lasciano sul rotolo: largo, alto, inclinato, spezzato in quanti pezzi, con o senza coda. */
export type Sign = { w: number; h: number; slope: number; cuts: number; tail: number };
export type ModeId = "tasto" | "lampo" | "citofono" | "cercapersone" | "mascherata" | "sotto" | "fischi" | "telescrivente" | "segreteria" | "toni" | "satellite" | "senzafilo";
export const MODES: Record<ModeId, { label: string; note: string; rare: 0 | 1 | 2 | 3; sign: Sign }> = {
  tasto: { label: "Tasto a mano", note: "Punti, linee, e l'umore di chi batte.", rare: 0, sign: { w: 1, h: 7, slope: 0, cuts: 5, tail: 0 } }, lampo: { label: "Lampo", note: "Mezzo secondo, e dentro c'è una lettera intera.", rare: 2, sign: { w: 7, h: 1, slope: 0, cuts: 1, tail: 0 } },
  citofono: { label: "Citofono modificato", note: "Doveva aprire un portone. Ha fatto carriera.", rare: 0, sign: { w: 5, h: 4, slope: 0, cuts: 2, tail: 0 } }, cercapersone: { label: "Cerca-persone", note: "Solo numeri. Chi li riceve sa quale telefono chiamare.", rare: 0, sign: { w: 4, h: 2, slope: 0, cuts: 1, tail: 3 } },
  mascherata: { label: "Voce mascherata", note: "Una persona che parla da dentro una vasca di gelatina.", rare: 1, sign: { w: 6, h: 6, slope: 0, cuts: 1, tail: 0 } }, sotto: { label: "Voce sotto la musica", note: "Sotto il valzer di una stazione vera ce n'è un'altra, sottile.", rare: 3, sign: { w: 9, h: 3, slope: 0, cuts: 1, tail: -3 } },
  fischi: { label: "Fischi", note: "Qualcuno ha imparato dai pastori.", rare: 2, sign: { w: 2, h: 7, slope: 1, cuts: 1, tail: 0 } }, telescrivente: { label: "Telescrivente", note: "Due note che si rincorrono, e da qualche parte un nastro di carta.", rare: 1, sign: { w: 4, h: 7, slope: 0, cuts: 3, tail: 0 } },
  segreteria: { label: "Segreteria telefonica via radio", note: "Lasciano messaggi a una casella che non è di nessuno.", rare: 1, sign: { w: 3, h: 5, slope: 0, cuts: 1, tail: 4 } }, toni: { label: "Toni di tastiera", note: "Una canzoncina. Ogni nota è un gettone.", rare: 1, sign: { w: 3, h: 6, slope: -1, cuts: 4, tail: 0 } },
  satellite: { label: "Rimbalzo su un satellite", note: "Usano un satellite che non è loro, quando passa. Nessuno a bordo si è ancora lamentato.", rare: 3, sign: { w: 2, h: 8, slope: -1, cuts: 1, tail: 2 } }, senzafilo: { label: "Telefono senza filo", note: "La base è in cucina. La conversazione è in tutto il palazzo.", rare: 0, sign: { w: 7, h: 4, slope: 1, cuts: 1, tail: 0 } },
};
export const MODE_IDS = Object.keys(MODES) as ModeId[];

// ------------------------------------------------------------------ da dove
export type SpotKind = "sottotetto" | "officina" | "retrobottega" | "barca" | "cabina" | "serbatoio" | "scuola" | "cantina" | "serra" | "roulotte" | "garage" | "campanile";
export const SPOTS: Record<SpotKind, string> = { sottotetto: "Un sottotetto", officina: "Un'officina", retrobottega: "Un retrobottega", barca: "Una barca ormeggiata", cabina: "Una cabina elettrica", serbatoio: "Un serbatoio dell'acqua", scuola: "Una scuola chiusa", cantina: "Una cantina", serra: "Una serra", roulotte: "Una roulotte", garage: "Un garage", campanile: "Un campanile" };
export const SPOT_KINDS = Object.keys(SPOTS) as SpotKind[];
export type Spot9 = { id: SpotKind; x: number; y: number };
/** Una direzione presa da un punto: è giusta entro `wide` gradi, da una parte o dall'altra. */
export type Bear = { x: number; y: number; deg: number; wide: number; from: string };
export const degTo = (x0: number, y0: number, x1: number, y1: number) => ((Math.atan2(x1 - x0, y1 - y0) * 180) / Math.PI + 360) % 360;
export const turnGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
export const inside = (b: Bear, s: { x: number; y: number }) => turnGap(b.deg, degTo(b.x, b.y, s.x, s.y)) <= b.wide;

// ------------------------------------------------------------------ la catena radio
export type SlotId = "antenna" | "cavo" | "ampli" | "filtro" | "ricevitore" | "nastro";
export const SLOTS: Record<SlotId, string> = { antenna: "Antenna", cavo: "Cavo", ampli: "Amplificatore", filtro: "Filtro", ricevitore: "Ricevitore", nastro: "Magnetofono" };
export const SLOT_IDS = Object.keys(SLOTS) as SlotId[];
/** Quanto sente lontano, quanto separa i vicini, quanta banda copre, quanto è silenziosa. */
export type Rack = { far: number; split: number; band: number; hush: number };
export const AXES: Record<keyof Rack, { label: string; what: string }> = { far: { label: "Lontano", what: "sente chi parla piano o da lontano" }, split: { label: "Separa", what: "non si fa coprire da chi urla lì vicino" }, band: { label: "Largo", what: "segue chi salta da una frequenza all'altra" }, hush: { label: "Silenzio", what: "aggiunge poco fruscio suo" } };
export const AXIS_IDS = Object.keys(AXES) as (keyof Rack)[];
export type PartId = "stilo" | "filolungo" | "direttiva" | "discone" | "spira" | "cavetto" | "cavone" | "guida" | "nessuno" | "scatolina" | "mostro" | "aperto" | "cavita" | "cristallo" | "pettine" | "radiolina" | "chiavetta" | "banco" | "doppio" | "cassette" | "bobine" | "rotolo";
export type Part = { slot: SlotId; label: string; note: string; cost: number; r: Partial<Rack>; /** chi ha già quell'attrezzo in un'altra stanza lo usa anche qui */ lent?: string };
const P = (slot: SlotId, label: string, cost: number, r: Partial<Rack>, note: string, lent?: string): Part => ({ slot, label, note, cost, r, ...(lent ? { lent } : {}) });
export const PARTS: Record<PartId, Part> = {
  stilo: P("antenna", "Stilo", 0, { far: 0.2, band: 0.3, split: 0.1 }, "Un'asta e molta buona volontà."), filolungo: P("antenna", "Filo lungo", 180, { far: 0.55, band: 0.1, hush: -0.15 }, "Venti metri di rame. Prende la radio e i temporali.", "etere:filo"),
  direttiva: P("antenna", "Direttiva", 420, { far: 0.6, split: 0.35, band: -0.15 }, "Guarda da una parte sola. Il resto del mondo può aspettare.", "etere:direttiva"), discone: P("antenna", "Discone", 320, { far: 0.15, band: 0.6 }, "Un ombrello rotto che sente quasi tutto.", "etere:discone"), spira: P("antenna", "Spira girevole", 260, { far: 0.1, split: 0.6, hush: 0.15 }, "Un anello che si volta dall'altra parte quando qualcuno urla.", "etere:spira"),
  cavetto: P("cavo", "Cavetto da televisore", 0, { hush: 0.1 }, "Era dietro il divano. Anche le briciole."), cavone: P("cavo", "Cavo grosso", 140, { far: 0.15, hush: 0.2 }, "Si piega solo se glielo si chiede con calma."), guida: P("cavo", "Cavo schermato due volte", 360, { hush: 0.4, split: 0.05 }, "Due calze di rame: non sente niente nemmeno lui."),
  nessuno: P("ampli", "Nessun amplificatore", 0, { hush: 0.3 }, "Quello che arriva, arriva."), scatolina: P("ampli", "Scatolina sotto l'antenna", 280, { far: 0.35, hush: 0.1, split: -0.1 }, "Alza la voce a chi sussurra. Un po' anche a chi grida.", "orbite:preampli"), mostro: P("ampli", "Amplificatore da stadio", 480, { far: 0.65, hush: -0.2, split: -0.3 }, "Sente una formica. E tutti i vicini della formica."),
  aperto: P("filtro", "Niente filtro", 0, { band: 0.3 }, "Entrano tutti. Anche chi non è stato invitato."), cavita: P("filtro", "Filtro a cavità", 340, { split: 0.4, hush: 0.1, band: -0.1 }, "Tubi di rame, lucidi come una caffettiera.", "traffico:cavita"), cristallo: P("filtro", "Filtro a cristallo", 420, { split: 0.65, band: -0.35 }, "Una fessura sottilissima. Quello che ci passa è pulito."), pettine: P("filtro", "Filtro a pettine", 520, { split: 0.3, band: 0.3 }, "Toglie i disturbi regolari e lascia le persone."),
  radiolina: P("ricevitore", "Radiolina modificata", 0, { far: 0.1, band: 0.2, split: 0.1 }, "Dentro c'è più nastro isolante che radio."), chiavetta: P("ricevitore", "Chiavetta per computer", 300, { band: 0.6, split: -0.05, hush: 0.05 }, "Vede tutta la banda insieme, con gli occhi un po' socchiusi.", "etere:rx1"), banco: P("ricevitore", "Ricevitore da banco", 900, { far: 0.3, split: 0.35, hush: 0.3 }, "Undici chili di calma.", "etere:rx2"), doppio: P("ricevitore", "Ricevitore a due teste", 1200, { far: 0.2, split: 0.2, band: 0.45, hush: 0.15 }, "Una testa cerca, l'altra ascolta. Ogni tanto litigano."),
  cassette: P("nastro", "Registratore a cassette", 0, { band: 0.1 }, "Lato A: la notte. Lato B: ancora la notte."), bobine: P("nastro", "Registratore a bobine", 320, { hush: 0.3, band: 0.1 }, "Gira piano, e non dimentica.", "orbite:registratore"), rotolo: P("nastro", "Registratore a otto tracce", 640, { band: 0.4, hush: 0.1 }, "Otto notti in una."),
};
export const PART_IDS = Object.keys(PARTS) as PartId[];
export type Chain = Record<SlotId, PartId>;
export const FIRST: Chain = { antenna: "stilo", cavo: "cavetto", ampli: "nessuno", filtro: "aperto", ricevitore: "radiolina", nastro: "cassette" };
export function rackOf(c: Chain): Rack { const o: Rack = { far: 0, split: 0, band: 0, hush: 0 }; for (const s of SLOT_IDS) for (const k of AXIS_IDS) o[k] += PARTS[c[s]].r[k] ?? 0; for (const k of AXIS_IDS) o[k] = Math.round(clamp(o[k], 0, 1.2) * 100) / 100; return o; }
/** Che cosa chiede una rete: da 0 a 1 su ogni asse. */
export type Need = Rack;
export const fitOf = (r: Rack, n: Need): number => { let miss = 0; for (const k of AXIS_IDS) miss += Math.max(0, n[k] - r[k]); return Math.round(clamp(1 - miss * 0.62, 0.12, 1) * 100) / 100; };
export const SIGNS_OF_NEED: Record<keyof Rack, string> = { far: "Si sente appena: parla piano, o sta lontano.", split: "Ha accanto una stazione che urla.", band: "Cambia frequenza ogni pochi secondi.", hush: "Sta sul filo del fruscio: basta poco per perderla." };

// ------------------------------------------------------------------ il rotolo della notte
export const ROLL_W = 440, ROLL_H = 150, PICKS = 6;
/** Un segno sul rotolo: x è l'ora (da mezzanotte a mezzanotte), y la frequenza. */
export type Mark = { id: number; x: number; y: number; sign: Sign; ink: number };
export type Heard = { id: string; /** nome di oggi di chi chiama e di chi risponde; niente risposta se nessuno risponde */ a: string; b: string | null; hour: number };

// ------------------------------------------------------------------ la mano di chi batte
/** Una riga di punti e linee: durate alternate, segno e pausa, in unità di mezzo punto. */
export type Tape = number[];
export type Hand = { dash: number; gap: number; swing: number; trip: number; rush: number };
/** La mano di una persona: sempre quella, qualunque nome usi. */
export function handOf(id: string): Hand { const f = (k: string) => frac(`mano:${id}:${k}`); return { dash: 2.3 + f("linea") * 2.4, gap: 0.8 + f("pausa") * 1.5, swing: f("slancio"), trip: Math.floor(f("inciampo") * 5), rush: f("fretta") * 0.5 - 0.25 }; }
const LETTERS = ["01", "1000", "1010", "0", "110", "00", "101", "0100", "11", "10", "0110", "010", "000", "1", "001"];
/** Lo stesso testo per tutti: cambia solo chi lo batte. `q` è quanto bene si sente, `z` quale volta. */
export function tapeOf(h: Hand, text: string, z: string, q = 1): Tape {
  const out: Tape = []; let n = 0; for (let i = 0; i < 6; i += 1) { const l = LETTERS[mark(`${text}:${i}`) % LETTERS.length]!; for (let j = 0; j < l.length; j += 1) { const w = (frac(`${z}:${n}`) - 0.5) * (0.24 + (1 - q) * 0.5), hot = 1 + h.rush * (i / 5); let on = l[j] === "1" ? h.dash : 1; if (j === 0) on *= 1 + h.swing * 0.55; let off = j === l.length - 1 ? h.gap * 2.6 : h.gap; if (j === l.length - 1 && i === h.trip) off *= 1.9; out.push(Math.round(Math.max(0.5, on * hot + w) * 10) / 10, Math.round(Math.max(0.4, off * hot + w * 0.8) * 10) / 10); n += 1; } } return out;
}
export const handGap = (a: Hand, b: Hand) => Math.abs(a.dash - b.dash) / 2.4 + Math.abs(a.gap - b.gap) / 1.5 + Math.abs(a.swing - b.swing) * 0.8 + (a.trip === b.trip ? 0 : 0.7) + Math.abs(a.rush - b.rush);

// ------------------------------------------------------------------ il disco
export const DISC = 12;
/** Quanto è comune ogni segno, in una lingua qualunque: due picchi alti, una valle, un dente. */
export const COMMON = [92, 34, 48, 30, 78, 18, 26, 12, 66, 40, 22, 8];
export const turned = (l: readonly number[], k: number) => l.map((_, i) => l[(i + k + DISC * 4) % DISC]!);

// ------------------------------------------------------------------ il rapporto
export type AskId = "chi" | "dove" | "cosa" | "quando";
export const ASKS: Record<AskId, { label: string; weight: number }> = { chi: { label: "Chi sono", weight: 1.3 }, dove: { label: "Da dove parlano", weight: 1.1 }, cosa: { label: "Che cosa preparano", weight: 1 }, quando: { label: "Quando", weight: 0.9 } };
export const ASK_IDS = Object.keys(ASKS) as AskId[];
export type WordId = "certo" | "molto" | "probabile" | "pari" | "poco" | "pochissimo" | "escluso";
export const WORDS: Record<WordId, { label: string; p: number }> = { certo: { label: "quasi certo", p: 0.95 }, molto: { label: "molto probabile", p: 0.85 }, probabile: { label: "probabile", p: 0.7 }, pari: { label: "alla pari", p: 0.5 }, poco: { label: "improbabile", p: 0.3 }, pochissimo: { label: "molto improbabile", p: 0.15 }, escluso: { label: "quasi escluso", p: 0.05 } };
export const WORD_IDS = Object.keys(WORDS) as WordId[];
/** Quanto vale una frase, da −261 a 99: il massimo si ottiene solo dicendo la probabilità che si pensa davvero. Escludere informa poco, e vale un quinto. */
export function worthOf(w: WordId, right: boolean): number { const p = WORDS[w].p, v = Math.round(400 * (0.25 - ((right ? 1 : 0) - p) ** 2)); return p < 0.5 && v > 0 ? Math.round(v / 5) : v; }
export const BOH = 6;
export type AdviceId = "ferma" | "avvisa" | "lascia" | "guarda" | "conosci";
export const ADVICES: Record<AdviceId, { label: string; note: string }> = { ferma: { label: "Fermateli", note: "Qualcuno busserà a una porta. Speriamo quella giusta." }, avvisa: { label: "Avvisate loro", note: "Che sappiano di essere stati sentiti." }, lascia: { label: "Lasciateli fare", note: "Non tutto quello che è nascosto è sbagliato." }, guarda: { label: "Tenete d'occhio", note: "Ancora un po'. Costa carta, e basta." }, conosci: { label: "Vado a conoscerli", note: "Ci si presenta alla porta con una bottiglia." } };
export const ADVICE_IDS = Object.keys(ADVICES) as AdviceId[];
export type SendId = "cliente" | "altrove" | "cassetto";
export const SENDS: Record<SendId, { label: string; note: string }> = { cliente: { label: "A chi l'ha chiesto", note: "Come d'accordo." }, altrove: { label: "A chi paga di più", note: "La metà in più. Si viene a sapere, di solito." }, cassetto: { label: "Nel cassetto", note: "Nessuno lo leggerà. Vale solo per la tua curva." } };
export const SEND_IDS = Object.keys(SENDS) as SendId[];
export type Claim = { opt: string; word: WordId; proof: string | null } | null;
export type Scored = { ask: AskId; claim: Claim; right: boolean | null; truth: string; worth: number };

// ------------------------------------------------------------------ prove, esche, contromosse
/** Una prova raccolta: di che domanda parla, e quanto pesa. `odd` è un particolare che stona. */
export type Proof = { id: string; ask: AskId; text: string; strong: boolean; odd?: string };
export type BaitId = "neve" | "circo" | "sconto" | "gatto" | "ponte" | "papa" | "multa" | "zia";
export const BAITS: Record<BaitId, string> = { neve: "Domani nevica, ma solo sul molo", circo: "È scappato uno struzzo dal circo", sconto: "Il mercato regala le arance dopo le sei", gatto: "Hanno eletto un gatto al consiglio di zona", ponte: "Il ponte vecchio viene ridipinto di rosa", papa: "Cercano comparse che sappiano russare", multa: "Da lunedì si paga la multa anche a piedi", zia: "È tornata la zia di qualcuno, e fa domande" };
export const BAIT_IDS = Object.keys(BAITS) as BaitId[];
export type DodgeId = "nomi" | "silenzio" | "finta";
export const DODGES: Record<DodgeId, { label: string; at: number }> = { nomi: { label: "Hanno cambiato tutti i nomi", at: 35 }, silenzio: { label: "Parlano la metà di prima", at: 60 }, finta: { label: "Fanno sentire quello che vogliono", at: 85 } };
export const DODGE_IDS = Object.keys(DODGES) as DodgeId[];

// ------------------------------------------------------------------ l'attenzione
export const FOCUS = 12, FOCUS_MS = 20 * MIN, COFFEE = 4, COFFEE_MS = 6 * H, OPEN_MAX = 3;
export const COST = { roll: 2, hand: 1, bear: 1, disc: 1, bait: 2, ask: 1 } as const;
export const BAIT_MS = 30 * MIN;

// ------------------------------------------------------------------ la valigetta
export type LessonId = "rotolo" | "mano" | "forma" | "ora" | "forno" | "direzione" | "disco" | "catena" | "esca" | "dubbio" | "colleghi" | "rapporto";
export const LESSONS: Record<LessonId, { label: string; text: string }> = {
  rotolo: { label: "Leggere il rotolo", text: "Ogni modo di trasmettere lascia un segno della stessa forma. Non conta quanto è scuro: contano larghezza, altezza e pendenza." }, mano: { label: "Riconoscere una mano", text: "Il nome cambia ogni giorno, il polso no. Guarda quanto sono lunghe le linee, e dove la mano inciampa." },
  forma: { label: "La forma di una rete", text: "Tira un filo fra chi chiama e chi risponde, poi allontanati di un passo. La forma dice chi comanda." }, ora: { label: "Che ore sono, per loro", text: "Chi parla all'alba ha una vita diversa da chi parla a mezzanotte. L'ora è la prima cosa che una rete confessa." },
  forno: { label: "Il forno c'è sempre", text: "Le macchine sono puntuali, le persone no. Se gli intervalli sono tutti uguali, prima di chiamare qualcuno guarda in cucina." }, direzione: { label: "Due righe non bastano", text: "Una direzione è uno spicchio, non una riga. Il posto sta dove tutti gli spicchi sono d'accordo." },
  disco: { label: "Girare il disco", text: "In ogni lingua certi segni tornano più spesso. Se il messaggio è spostato, si spostano anche i picchi: basta rimetterli a posto." }, catena: { label: "Montare la catena", text: "Non esiste la radio migliore. Esiste quella giusta per chi stai ascoltando." },
  esca: { label: "Una bugia innocua", text: "Fai girare una notizia inutile e ascolta dove ricompare. Il silenzio, però, non è una risposta." }, dubbio: { label: "Quanto vale «probabile»", text: "Se dici «probabile» dieci volte, sette devono avverarsi. Se si avverano tutte, eri troppo prudente." },
  colleghi: { label: "Pesare un collega", text: "C'è chi è sempre sicuro e chi non lo è mai. Non ascoltare il tono: guarda quante volte ha avuto ragione." }, rapporto: { label: "Scrivere «non lo so»", text: "Vale più di un'invenzione e meno di una risposta. È anche la frase più difficile da scrivere." },
};
export const LESSON_IDS = Object.keys(LESSONS) as LessonId[];
/** Una domanda della valigetta: una figura e tre o quattro risposte. */
export type Figure = { kind: "segni"; sample: Sign; opts: Sign[] } | { kind: "mani"; sample: Tape; opts: Tape[] } | { kind: "rete"; n: number; edges: [number, number][] } | { kind: "ore"; marks: number[] } | { kind: "carta"; bears: Bear[]; spots: Spot9[] } | { kind: "disco"; bars: number[] } | { kind: "assi"; need: Need } | { kind: "conti"; rows: [string, number, number][] } | { kind: "frase"; text: string };
export type Drill = { lesson: LessonId; n: number; of: number; q: string; fig: Figure; opts: { id: string; label: string }[] };

// ------------------------------------------------------------------ le serie
export type SetRow = { id: string; label: string; note: string; need: string[] };
const S = (id: string, label: string, note: string, need: string[]): SetRow => ({ id, label, note, need });
const by = (f: (r: Reason) => boolean) => REASONS.filter(f).map((r) => `r:${r.id}`);
export const SETS: SetRow[] = [
  S("strada", "Quattro ruote e un segreto", "Le ragioni della gente di strada.", by((r) => r.folk === "strada")), S("banco", "Sotto il banco", "Le ragioni di chi sta in bottega.", by((r) => r.folk === "banco")), S("carte", "In carta semplice", "Le ragioni di chi sta alla scrivania.", by((r) => r.folk === "carte")),
  S("turni", "Mentre gli altri dormono", "Le ragioni di chi fa i turni.", by((r) => r.folk === "turni")), S("arte", "Dietro le quinte", "Le ragioni della gente da palco.", by((r) => r.folk === "arte")), S("fili", "Fili scoperti", "Le ragioni della gente di fili.", by((r) => r.folk === "fili")),
  S("alba", "Prima dei fornai", "Chi parla all'alba.", by((r) => r.hour === 0)), S("giorno", "In piena luce", "Chi parla di giorno.", by((r) => r.hour === 1)), S("sera", "Dopo cena", "Chi parla di sera.", by((r) => r.hour === 2)), S("notte", "Ore piccole", "Chi parla di notte.", by((r) => r.hour === 3)),
  S("seri", "Faccende serie", "Quelle in cui qualcuno ci guadagna davvero.", by((r) => r.serious)), S("rari", "Una volta ogni tanto", "Le ragioni che capitano di rado.", by((r) => r.rare >= 2)),
  S("cucina", "Colpa della cucina", "Forno, caffè e televisore.", ["n:forno", "n:caffe", "n:televisore"]), S("condominio", "Riunione di condominio", "Ascensore, cancello, termostato, insegna.", ["n:ascensore", "n:cancello", "n:termostato", "n:insegna"]), S("respiri", "Cose che respirano", "Una culla, un acquario, una civetta.", ["n:culla", "n:acquario", "n:cimice"]),
  S("forme", "Cinque forme", "Una rete per ogni disegno.", FORM_IDS.map((f) => `f:${f}`)), S("mani6", "Sei mestieri, sei polsi", "Una mano riconosciuta per ogni specie di gente.", FOLK_IDS.map((f) => `k:${f}`)),
  S("modi1", "Voci di casa", "I modi più comuni di trasmettere.", ["m:tasto", "m:citofono", "m:cercapersone", "m:senzafilo"]), S("modi2", "Ferri del mestiere", "Quattro modi per chi ha pazienza.", ["m:mascherata", "m:telescrivente", "m:segreteria", "m:toni"]), S("modi3", "Quasi invisibili", "I modi che quasi nessuno ha sentito.", ["m:lampo", "m:fischi", "m:sotto", "m:satellite"]),
  S("posti1", "Fra le case", "Sei posti con il riscaldamento.", ["p:sottotetto", "p:officina", "p:retrobottega", "p:scuola", "p:cantina", "p:garage"]), S("posti2", "Fuori posto", "Sei posti senza numero civico.", ["p:barca", "p:cabina", "p:serbatoio", "p:serra", "p:roulotte", "p:campanile"]),
  S("parole", "Sette gradini", "Ogni parola del dubbio, usata almeno una volta a ragione.", WORD_IDS.map((w) => `w:${w}`)), S("consigli", "Che cosa ne facciamo", "Cinque consigli, tutti dati.", ADVICE_IDS.map((a) => `a:${a}`)), S("mosse", "Se ne sono accorti", "Tre contromosse, viste tutte.", DODGE_IDS.map((d) => `d:${d}`)),
  S("gradi", "Tutta la scala della rarità", "Dalla rete solita a quella quasi impossibile.", [1, 2, 3, 4, 5, 6].map((g) => `g:${g}`)), S("lezioni", "La valigetta", "Dodici lezioni, finite.", LESSON_IDS.map((l) => `l:${l}`)), S("domande", "Quattro domande", "Ognuna, con la risposta giusta.", ASK_IDS.map((a) => `q:${a}`)),
  S("esche", "Bugie bianche", "Otto notizie inutili, tutte in giro.", BAIT_IDS.map((b) => `b:${b}`)), S("misure", "Piccole e grandi", "Una rete di quattro, una di dieci, un forno.", ["s:4", "s:10", "s:1"]),
];
export const RANKS: [number, string][] = [[0, "In prova"], [15, "Turno di notte"], [60, "Matita veloce"], [160, "Orecchio di casa"], [360, "Chi tiene il sughero"], [800, "La Casella chiede a te"]];
export const rankOf = (n: number) => RANKS.reduce((a, [p], i) => (n >= p ? i : a), 0);
export const REPS: [number, string][] = [[0, "Una firma qualunque"], [40, "Lo leggono"], [140, "Lo rileggono"], [320, "Lo citano"], [650, "Non serve la firma"]];
export const repOf = (n: number) => REPS.reduce((a, [p], i) => (n >= p ? i : a), 0);

// ------------------------------------------------------------------ fra server e pagina
export type AskRow = { id: AskId; opts: { id: string; label: string; note?: string }[] };
export type Station = { id: string; name: string; /** mestiere e, se ci si arriva, il nome */ known: boolean; who: string | null; pid: string | null; folk: FolkId | null };
export type Letter = { id: string; city: string; size: "piccola" | "grande"; from: string; text: string; pay: number; until: number; sample: Sign; mode: ModeId; grade: Grade; signs: string[]; fit: number; mine: boolean };
export type Practice = {
  id: string; city: string; size: "piccola" | "grande"; from: string; text: string; pay: number; opened: number; until: number; mode: ModeId; sample: Sign; grade: Grade; signs: string[]; fit: number;
  heard: Heard[]; stations: Station[]; rolls: number; roll: { n: number; marks: Mark[]; left: number; quiet: boolean } | null; cork: { form: FormId; boss: string | null } | null; robotic: boolean;
  spots: Spot9[]; bears: Bear[]; posts: { id: string; label: string; note: string; x: number; y: number; wide: number; done: boolean; cost: number }[]; discs: number; discAll: number; asks: AskRow[]; proofs: Proof[]; baits: { id: string; bait: BaitId; ask: AskId; opt: string; at: number; done: boolean | null }[]; aware: number; dodges: DodgeId[];
  mates: Record<string, { ask: AskId; opts: string[]; word: WordId }>; sent: { at: number; to: SendId; advice: AdviceId; claims: Record<AskId, Claim> } | null; due: number; result: { lines: Scored[]; total: number; stars: number; says: string; end: string; gains: string[] } | null; /** non ancora letta */ fresh: boolean;
};
export type Mate = { pid: string; name: string; trade: string; note: string; say: string; right: number; n: number };
export type HandRow = { pid: string; name: string | null; trade: string; folk: FolkId | null; tape: Tape; n: number; at: number; city: string };
export type Joint = { week: number; until: number; what: string; lines: { city: string; lat: number; lon: number; deg: number; wide: number; who: string; you: boolean }[]; opts: { city: string; lat: number; lon: number }[]; mine: { bear: boolean; guess: string | null }; hands: number; need: number; answer: string | null; got: boolean; story: string | null };
export type SelfDossier = { at: number; lines: { text: string; word: WordId }[]; note: string; fresh?: boolean };
export type SalaView = {
  now: number; open: boolean; home: string; hour: number; w: string; credits: number; side: "red" | "blue"; focus: number; focusAt: number; coffee: number; chain: Chain; owned: PartId[]; lent: PartId[]; rack: Rack; letters: Letter[]; practices: Practice[]; past: Practice[]; mates: Mate[]; hands: HandRow[]; joint: Joint; self: SelfDossier | null; robot: boolean; /** una sedia tirata indietro, una tazza che fuma */ warm: boolean; why: Record<string, string>;
  curve: { word: WordId; n: number; right: number }[]; lessons: LessonId[]; keys: string[]; claimed: string[]; arc: CaseCard[]; arcAll: number; pts: number; rank: number; rep: number; repRank: number; book: Record<string, number>; log: { at: number; text: string }[]; roofs: number;
};
export type SalaReply = { view: SalaView; says: string; gains: string[]; bad?: boolean; practice?: string; quiz?: { kind: "mano"; name: string; sample: Tape; opts: Tape[] } | { kind: "disco"; bars: number[][] }; drill?: Drill | null; got?: CaseCard | null };
export type SalaPulse = { mail: boolean; news: number } | null;
