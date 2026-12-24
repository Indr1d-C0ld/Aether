// Sul posto: i testi. Ogni mestiere ha un pezzo forte tutto suo, un'aria sua e qualcosa che lì funziona in un altro modo.
// Testi neutri rispetto al genere; {p} una persona, {o} l'azienda, {c} la città.
import type { DeptId } from "../shared/places.ts";
import type { ObjKind } from "../shared/site-plan.ts";

export type SiteText = { trophy: string; tell: string; val: number; air: string; twist: string };
const T = (trophy: string, tell: string, val: number, air: string, twist: string): SiteText => ({ trophy, tell, val, air, twist });
export const SITE_TEXT: Record<DeptId, SiteText> = {
  casino: T("Il gettone da un milione", "Non è mai stato giocato. Lo tengono sotto vetro perché nessuno saprebbe pagarlo.", 900, "Qui dentro non è mai notte: niente finestre, niente orologi, e un occhio nel soffitto sopra ogni tavolo.", "Le luci non si spengono mai, e le telecamere sono più del solito."),
  hotel: T("La chiave della stanza che non c'è", "Sul portachiavi c'è un numero fra la 13 e la 14.", 520, "I corridoi degli alberghi sono tutti uguali apposta. Dietro ogni porta, qualcuno dorme o fa finta.", "Poche guardie, ma qualcuno è sempre sveglio."),
  bancone: T("Il quaderno dei debiti", "Quarant'anni di «segna, passo domani». Certi nomi oggi stanno al governo.", 460, "Le sedie sono già sui tavoli, il jukebox suona per conto suo.", "Il frigorifero ronza e copre i passi."),
  pegni: T("L'orologio fermo alle 4:12", "Chi l'ha impegnato ha lasciato scritto di non farlo ripartire.", 640, "Trecento orologi, ognuno con la sua ora. Nessuno viene mai a riprendersi il suo.", "C'è un cane. Il pavimento scricchiola."),
  viaggi: T("Il biglietto senza destinazione", "Sola andata, prima classe, nessuna data. Il timbro è vero.", 500, "Le valigie non reclamate stanno in fila come passeggeri.", "La sala resta illuminata tutta la notte."),
  porto: T("Il sigillo del container 41", "Il container non risulta partito, né arrivato, né esistito.", 720, "Odore di gasolio e di mare. Le pile di container cambiano posto ogni giorno, e la pianta con loro.", "Un cane gira libero. Il vento copre i rumori."),
  negozio: T("Il prototipo nella scatola sbagliata", "Dentro una scatola di pantofole c'è una cosa che si accende.", 480, "Scaffali fino al soffitto. Chi ci lavora si perde ancora.", "Una guardia sola, quando c'è."),
  linea: T("Il primo pezzo uscito dalla linea", "Storto, bellissimo, con le firme di chi c'era.", 560, "La linea non si ferma mai del tutto: rallenta, e di notte sembra respirare.", "Il rumore delle macchine copre quasi tutto. C'è il turno di notte."),
  codice: T("Il dischetto della versione 0.1", "Funziona. Nessuno ha mai capito perché.", 780, "Schermi in attesa, tazze sporche, una lavagna con scritto NON CANCELLARE.", "Le luci si accendono da sole dove qualcuno si muove."),
  pratiche: T("Il timbro APPROVATO", "Con questo, e un foglio qualsiasi, si costruiscono ponti.", 610, "Pile di carta alte come persone. Qualcuna sta in piedi solo per abitudine.", "Chi fa la guardia, prima o poi, si addormenta."),
  torre: T("Le cuffie del volo 714", "Dentro si sente ancora, pianissimo, una voce che chiede il permesso di atterrare.", 830, "Tutta la notte qualcuno guarda dei puntini che si muovono, e spera che non si tocchino.", "C'è gente al lavoro anche di notte, e qualche telecamera in più."),
  celle: T("La lima nel libro", "Il libro è un manuale di pazienza. Nessuno ha mai usato la lima.", 590, "Qui la gente vuole uscire. Entrare fa un certo effetto.", "Luci sempre accese, e un cane che non dorme."),
  udienze: T("Il martelletto", "Ha chiuso novemila processi. Nel manico c'è scritto «ho dei dubbi».", 670, "Un'aula vuota ti giudica lo stesso.", "Il parquet scricchiola. Chi fa la guardia ogni tanto chiude gli occhi."),
  centrale: T("La mappa con le puntine", "Una puntina rossa per ogni caso aperto. Una è a casa tua.", 860, "La radio parla da sola. Il caffè è di ieri, come le notizie.", "Sempre illuminata, sempre presidiata, e piena di telecamere: ci vuole una bella faccia tosta."),
  sportello: T("Il numero 000", "Il biglietto di chi è arrivato prima che lo sportello aprisse. Mai chiamato.", 430, "Centoventi sedie e un tabellone fermo sul 47.", "Poca sorveglianza, e quella poca sonnecchia."),
  aule: T("Il registro del 1988", "Quel giorno risultano tutti assenti. Tutti.", 470, "Le scuole di notte sono più grandi.", "Poche guardie, ma ogni passo rimbomba."),
  scaffali: T("Il libro mai restituito", "In prestito dal 1961. Era sempre stato qui, nello scaffale sbagliato.", 540, "Il silenzio qui è un regolamento, non un caso.", "Si sente volare una mosca. E camminare chiunque."),
  corsia: T("La lastra che brilla", "Una radiografia. In mezzo alle costole c'è qualcosa che non dovrebbe avere un numero di serie.", 760, "Luci basse, suole di gomma, un campanello che suona e poi smette.", "Luci accese e personale sveglio: qui passa solo chi sembra del reparto."),
  ricette: T("Il ricettario scritto a mano", "Metà rimedi, metà veleni. Cambia solo il numero di gocce.", 690, "Barattoli con nomi latini e cassetti che chiudono male.", "Hanno messo più telecamere dopo l'ultimo furto."),
  regia: T("La cassetta mai andata in onda", "Sull'etichetta c'è scritto: «Non trasmettere finché sono vivi».", 880, "Un salotto finto, con la notte finta fuori dalla finestra finta.", "Qualcuno monta anche di notte. Il pavimento dello studio fa eco."),
  bozze: T("La prima pagina mai stampata", "La data è di domani.", 740, "Odore d'inchiostro. Le rotative aspettano l'ultima notizia.", "La rotativa copre i rumori, ma in redazione c'è sempre qualcuno."),
  quadro: T("La leva di riserva", "Sul muro c'è il posto per tutte le leve. Questa non c'entra da nessuna parte.", 630, "L'aria vibra. I capelli anche.", "I trasformatori coprono i passi. Poche guardie: chi vorrebbe entrarci?"),
  pompe: T("Il manometro che segna zero", "È sempre andato tutto bene, secondo lui.", 450, "Acqua che corre dietro ogni parete, come se la città respirasse da qui.", "Rumore di fondo, e una guardia che si appisola accanto ai tubi caldi."),
  semafori: T("La lampadina blu", "In nessun incrocio c'è mai stato un semaforo blu. Eppure è consumata.", 510, "Un plastico della città con tutti i semafori accesi. Se tocchi quello giusto, fuori si ferma tutto.", "Le luci si accendono dove c'è movimento."),
  tabulati: T("La cornetta rossa", "Se la porti all'orecchio, dall'altra parte qualcuno riattacca.", 660, "Un milione di fili, e in ognuno qualcuno che dice «pronto».", "I relè scattano a migliaia e coprono i rumori. Le luci seguono chi si muove."),
  cassette: T("La chiave 219", "La cassetta 219 è vuota. La chiave è consumata.", 1100, "Marmo, ottone, e un silenzio che costa.", "Raggi in sala, telecamere in più. Qui ci hanno provato in tanti."),
  borsa: T("La campanella dell'apertura", "Ha suonato ogni mattina tranne una. Quel giorno è successo di tutto.", 980, "Sul pavimento, i biglietti di chi ieri era ricco.", "Telecamere ovunque, e luci che si accendono quando passi."),
  radar: T("Il tracciato dell'oggetto", "Diciassette minuti di puntini. La nota a margine dice: «saluta».", 1200, "Schermi verdi, sedie avvitate al pavimento, nessuno che parli di quello che vede.", "Cani, telecamere e raggi. Se cercavi un posto facile, non è questo."),
  esperimenti: T("La provetta NON APRIRE", "Sotto, a matita: «dico sul serio».", 940, "Qualcosa gorgoglia. Qualcos'altro ha appena smesso di farlo.", "Raggi in laboratorio, ma poche persone in giro."),
  macchine: T("La scheda portafortuna", "Una scheda perforata che non fa niente. Senza, non parte niente.", 800, "File di torri che ronzano. Fa freddo, e c'è una coperta su una sedia.", "Le ventole coprono i passi, le luci seguono chi si muove."),
};

// ------------------------------------------------------------------ i difetti di una sede, per chi collauda col permesso
export type Flaw = { id: string; on: ObjKind[]; label: string; right: string; wrong: [string, string] };
const F = (id: string, on: string, label: string, right: string, a: string, b: string): Flaw => ({ id, on: on.split(" ") as ObjKind[], label, right, wrong: [a, b] });
export const SITE_FLAWS: Flaw[] = [
  F("foglietto", "computer scrivania postazioni", "Una parola d'ordine su un foglietto attaccato allo schermo", "Un portachiavi per le parole d'ordine, e niente foglietti", "Scriverla più in piccolo", "Cambiare colore ai foglietti"),
  F("sbloccato", "computer postazioni", "Un computer acceso e sbloccato, senza nessuno davanti", "Blocco automatico dopo pochi minuti", "Spegnere tutto a mezzogiorno", "Voltare lo schermo verso il muro"),
  F("badge", "scrivania tavolo sedie", "Un badge dimenticato su un tavolo", "Annullare subito i badge persi, e farseli segnalare", "Stampare il badge più grande", "Mettere un secondo badge accanto"),
  F("chiave", "pianta quadro estintore", "Una chiave di scorta nascosta dove la cercherebbero tutti", "Un armadietto delle chiavi, chiuso e con il registro", "Nasconderla sotto un altro vaso", "Farne altre tre copie"),
  F("rackaperto", "rack", "L'armadio di rete aperto, con le prese libere accese", "Chiudere l'armadio e spegnere le prese che non servono", "Dipingere l'armadio dello stesso colore del muro", "Mettere un cartello «non toccare»"),
  F("carta", "cestino stampante", "Documenti interi nel cestino", "Distruggere la carta prima di buttarla", "Svuotare il cestino più tardi", "Usare fogli più sottili"),
  F("visitatori", "banco", "Il registro dei visitatori aperto, con nomi e orari", "Un registro che ognuno compila senza leggere gli altri", "Scrivere solo le iniziali di chi entra di mattina", "Tenerlo aperto sulla pagina di ieri"),
  F("cassetto", "schedario", "Uno schedario senza serratura", "Chiudere a chiave le carte riservate, e sapere chi la tiene", "Mettere le carte importanti in fondo", "Togliere le etichette ai cassetti"),
  F("lavagna", "lavagna", "I progetti lasciati scritti sulla lavagna", "Cancellare le lavagne a fine riunione", "Scrivere in corsivo", "Girare la lavagna solo il venerdì"),
  F("grata", "grata", "Una grata dell'aria con le viti lente", "Fissare le grate e controllarle a ogni giro", "Metterci davanti una pianta", "Aprirne un'altra, per compensare"),
  F("telecamera", "monitor", "Un monitor spento da settimane: nessuno se n'è accorto", "Un controllo ogni giorno di quello che dovrebbe registrare", "Spegnerli tutti, così sono uguali", "Attaccarci sopra una foto del corridoio"),
  F("quadro", "contatore", "Il quadro delle luci alla portata di chiunque", "Chiuderlo in un locale a cui accede solo chi serve", "Cambiare i nomi degli interruttori", "Lasciare la luce sempre accesa"),
];
export const flawById = new Map(SITE_FLAWS.map((f) => [f.id, f]));

// ------------------------------------------------------------------ parlare con chi si incontra
/** need: chi può dirlo · risk: quanto spesso va storto. */
export type Talk = { id: string; label: string; to: "gente" | "guardia" | "cane" | "tutti"; dress?: string; risk: number; says: string; bad: string; eff: "tranquilli" | "distratti" | "badge" | "codice" | "giri" | "amici" };
export const TALKS: Talk[] = [
  { id: "saluto", label: "Saluta come se ti aspettassero", to: "gente", risk: 0.25, says: "«Ah, sì. Buon lavoro.» Non sa chi sei, ma non lo ammetterebbe mai.", bad: "«Scusi, lei chi è?» La mano va verso il telefono.", eff: "tranquilli" },
  { id: "guasto", label: "«Mi hanno chiamato per il guasto»", to: "tutti", dress: "tecnico", risk: 0.1, says: "«Finalmente! È da martedì.» Ti indica anche la strada.", bad: "«Quale guasto?» Domanda giusta, momento sbagliato.", eff: "distratti" },
  { id: "pavimento", label: "«Attenzione, è bagnato»", to: "tutti", dress: "pulizie", risk: 0.08, says: "Fa il giro largo, in punta di piedi, e si scusa pure.", bad: "«Le pulizie passano il giovedì.»", eff: "distratti" },
  { id: "collega", label: "«Ti do il cambio dieci minuti»", to: "guardia", dress: "guardia", risk: 0.3, says: "«Sei un angelo.» Sparisce verso la macchinetta.", bad: "«Il mio cambio si chiama {p}, e non sei tu.»", eff: "distratti" },
  { id: "reparto", label: "«La cercano di là, è urgente»", to: "gente", dress: "camice", risk: 0.12, says: "Parte quasi di corsa. In certi mestieri «di là» basta.", bad: "«Di là dove?» E tu non lo sai.", eff: "distratti" },
  { id: "riunione", label: "«Ho una riunione alle undici»", to: "gente", dress: "giacca", risk: 0.12, says: "«In fondo a destra. Le porto un caffè?»", bad: "«Oggi non ci sono riunioni.»", eff: "tranquilli" },
  { id: "badge", label: "Urta per sbaglio, e scusati molto", to: "tutti", risk: 0.42, says: "Mille scuse, due sorrisi, un badge in tasca tua.", bad: "Se ne accorge. Lo tiene legato a un cordino.", eff: "badge" },
  { id: "codice", label: "«Mi ricorda il codice? Ho un vuoto»", to: "gente", risk: 0.4, says: "Te lo dice. Poi aggiunge che non dovrebbe.", bad: "«Se non se lo ricorda, non lo deve sapere.»", eff: "codice" },
  { id: "chiacchiera", label: "Chiedi com'è il turno di notte", to: "guardia", risk: 0.5, says: "Non glielo chiedeva nessuno da anni. Racconta tutto, giri compresi.", bad: "«E lei che ci fa qui, di notte?»", eff: "giri" },
  { id: "amicizia", label: "Chiedi di chiudere un occhio", to: "tutti", risk: 0, says: "«Io stanotte non ho visto passare anima viva.» E si gira dall'altra parte.", bad: "", eff: "amici" },
];

// ------------------------------------------------------------------ quando ti prendono
export type Grab = { id: string; label: string; sub: string; says: string; bad: string };
export const GRABS: Record<string, Grab> = {
  arrenditi: { id: "arrenditi", label: "Alza le mani", sub: "perdi quello che hai preso", says: "Ti accompagnano fuori, e ti prendono le impronte con molta calma.", bad: "" },
  scappa: { id: "scappa", label: "Divincolati e corri", sub: "serve fiato", says: "Una manica strappata, e sei già dietro l'angolo.", bad: "Tre passi. Il quarto non è tuo." },
  mancia: { id: "mancia", label: "Metti mano al portafoglio", sub: "c'è chi arrotonda", says: "Conta due volte, poi guarda l'orologio. «Cinque minuti.»", bad: "«Anche corruzione, adesso.» Prende nota." },
  amico: { id: "amico", label: "«Sono io»", sub: "se si fida abbastanza", says: "Ti guarda, guarda il corridoio, ti lascia il braccio. «Ne parliamo domani.»", bad: "" },
  scusa: { id: "scusa", label: "Inventa qualcosa, in fretta", sub: "quello che hai addosso aiuta", says: "È una storia talmente lunga che alla fine ti accompagna alla porta giusta.", bad: "La storia aveva un buco. Ci sei finito dentro." },
  permesso: { id: "permesso", label: "Mostra il permesso", sub: "la prova finisce qui", says: "Legge la lettera due volte, poi ti stringe la mano. «Allora funziono.»", bad: "" },
};
GRABS.scusa!.bad = "La storia aveva un buco, grande come una porta.";

// ------------------------------------------------------------------ chi ti chiede qualcosa
export type Ask = { id: string; text: string; what: string; pay: number; trust: number; eth: number };
/** Le commissioni: {p} è chi la chiede. Quello che si cerca è negli schedari o nella cassaforte, e non fa male a nessuno. */
export const ASKS: Ask[] = [
  { id: "diario", text: "«Quando mi hanno mandato via, è rimasto lì il mio quaderno. Dentro c'è solo roba mia.»", what: "Un quaderno a quadretti", pay: 420, trust: 14, eth: 2 },
  { id: "foto", text: "«Hanno una mia fotografia, nel fascicolo sbagliato. Vorrei che non ce l'avessero.»", what: "Una fotografia nel fascicolo sbagliato", pay: 480, trust: 14, eth: 2 },
  { id: "contratto", text: "«Ho firmato una cosa senza leggere la pagina quattro. Mi serve la pagina quattro.»", what: "La pagina quattro", pay: 560, trust: 12, eth: 1 },
  { id: "cassetta", text: "«C'è una registrazione. Sono io che canto. Ti prego.»", what: "Una cassetta senza etichetta", pay: 360, trust: 16, eth: 1 },
  { id: "progetto", text: "«L'idea era mia. Sul progetto c'è un altro nome, ma le macchie di caffè sono le mie.»", what: "Un progetto con le macchie di caffè", pay: 680, trust: 14, eth: 3 },
  { id: "ricevuta", text: "«Dicono che non ho pagato. La ricevuta è nel loro archivio, in bella copia.»", what: "Una ricevuta in bella copia", pay: 440, trust: 14, eth: 3 },
  { id: "lettera", text: "«Una lettera che non doveva partire. È arrivata lì. Non l'hanno ancora aperta.»", what: "Una lettera ancora chiusa", pay: 520, trust: 14, eth: 1 },
  { id: "medaglia", text: "«Era di casa mia, l'hanno presa in pegno e poi l'hanno persa. Non l'hanno persa.»", what: "Una medaglia incisa", pay: 600, trust: 18, eth: 3 },
  { id: "elenco", text: "«Tengono un elenco di chi protesta. Vorrei che cominciasse dalla lettera Z.»", what: "Un elenco di nomi", pay: 760, trust: 14, eth: 4 },
  { id: "gatto", text: "«Il libretto del gatto. Sì, del gatto. Non fare domande.»", what: "Il libretto sanitario di un gatto", pay: 300, trust: 20, eth: 2 },
];
export const askById = new Map(ASKS.map((x) => [x.id, x]));
/** Chi vuole farsi provare: aziende con il permesso scritto. */
export const TRIALS = [
  "«Spendiamo un patrimonio in serrature. Ci dica se era un patrimonio ben speso.»", "«Entri. Se riesce, ci spiega come. Se non riesce, ci spiega perché.»", "«La sicurezza dice che è tutto a posto. Lo dice da quindici anni.»",
  "«Abbiamo cambiato guardie. Vorremmo sapere se abbiamo fatto bene.»", "«Il permesso è firmato. Le guardie non lo sanno, ed è questo il bello.»", "«Se trova la finestra dei bagni aperta, è colpa mia, lo scriva pure.»",
];
/** Le notti di guardia, per chi sta dall'altra parte. */
export const WATCHES = [
  "«Una soffiata: stanotte qualcuno prova a entrare. Non sappiamo da dove.»", "«Terzo furto nella via in un mese. Stanotte vorremmo una persona in più.»", "«L'allarme ha suonato due volte e non c'era nessuno. O così sembrava.»",
  "«Chi fa il turno di notte ha la febbre. Ti lasciamo la torcia e le chiavi.»", "«C'è una visita importante domani. Niente sorprese, per favore.»",
];

// ------------------------------------------------------------------ le informazioni prima di entrare
export type Tip = "pianta" | "giri" | "codice" | "turni" | "badge";
export const TIPS: Record<Tip, { label: string; got: string }> = {
  pianta: { label: "la pianta", got: "Adesso conosci la pianta: stanze, porte, arredi." },
  giri: { label: "i giri", got: "Adesso sai chi gira e dove: li vedi muoversi anche attraverso i muri." },
  codice: { label: "il codice", got: "Adesso hai il codice del tastierino. Finché non lo cambiano." },
  turni: { label: "i turni", got: "Adesso sai quando c'è meno gente: una guardia in meno, la prossima volta." },
  badge: { label: "un badge", got: "Adesso hai un badge che apre le porte di servizio. Vale per una visita." },
};
export const SCOUTS: Record<string, { label: string; sub: string; says: Partial<Record<Tip, string>> }> = {
  strada: { label: "Appostati dall'altra parte della strada", sub: "una volta al giorno", says: { pianta: "Un'ora a contare finestre. Poi disegni la pianta su un tovagliolo, e torna tutto.", giri: "La torcia passa al secondo piano ogni sette minuti. Alla terza volta la sai a memoria.", turni: "Alle undici due guardie escono insieme e ne torna una. Con le pizze." } },
  chi: { label: "Chiedi a chi ci lavora", sub: "serve qualcuno che si fidi", says: { pianta: "{p} te la disegna sul retro di uno scontrino, frecce comprese.", giri: "{p} conosce i giri meglio di chi li fa.", codice: "{p} te lo dice a voce bassa. «Quattro cifre. Le cambiano quando se ne ricordano.»", turni: "{p} ti dice quale sera conviene. «E io non ti ho detto niente.»", badge: "{p} ne aveva due. Adesso ne ha uno." } },
  rete: { label: "Guarda nei loro sistemi", sub: "se ci sei già entrato dal Reticolo", says: { pianta: "Nei file dell'ufficio tecnico c'è la planimetria. Anche quella delle uscite di emergenza.", giri: "L'orario delle ronde è in un foglio condiviso. Condiviso con tutti.", codice: "Il codice della porta è in una mail intitolata «NON INOLTRARE». Inoltrata undici volte.", turni: "Dal foglio presenze: stasera uno è in ferie e nessuno lo sostituisce." } },
};

// ------------------------------------------------------------------ che cosa farne dopo
export const FATES = {
  vendi: { label: "Vendi", sub: "al ricettatore, senza domande" },
  tieni: { label: "Tieni", sub: "va nella tua bacheca" },
  restituisci: { label: "Restituisci", sub: "in una busta, senza mittente" },
} as const;
export type Fate = keyof typeof FATES;
export const NEWS = {
  furto: ["{o}, {c}: la teca è vuota. «Non manca niente di importante», dicono, e lo ripetono.", "{c}: qualcuno è entrato da {o} e se n'è andato con un ricordo.", "{o}: inventario a sorpresa, a {c}, dopo una notte strana."],
  allarme: ["{c}: allarme di notte da {o}. Trovate soltanto delle impronte sul tappeto.", "{o}: raddoppiano le guardie nella sede di {c}."],
  preso: ["{c}: una persona fermata nella sede di {o}. «Cercavo il bagno.»", "{o}, {c}: chi fa la guardia ha fatto la guardia."],
  ronda: ["{c}: tentato furto da {o}, sventato da chi era di turno.", "{o}, {c}: la notte più movimentata dell'anno è finita bene."],
};
export const RONDA_SAYS = {
  preso: "Ha il fiatone, tu pure. Per un momento nessuno dei due sa che cosa si dice in questi casi.",
  via: "Una porta che sbatte, e poi la strada. Era più veloce, o conosceva meglio la pianta.",
  alba: "Fa giorno. Se c'era qualcuno, ha avuto più paura di te.",
};
export const JUDGE = {
  consegna: { label: "Chiama una volante", sub: "è il tuo mestiere" },
  ascolta: { label: "Prima fai una domanda", sub: "chi l'ha mandato?" },
  lascia: { label: "Apri la porta di servizio", sub: "e guarda da un'altra parte" },
} as const;
/** Quello che si legge nei computer lasciati accesi. */
export const MAILS = [
  "«Oggetto: chi ha mangiato il mio yogurt. Priorità: altissima.»", "«Riunione per decidere la data della riunione.»", "Una partita a solitario, lasciata a metà. Bastava spostare il sette.", "Una lettera di dimissioni, salvata come «bozza 41».",
  "«Il condizionatore resta a 21 gradi. Firmato: chi ha il telecomando.»", "Un foglio di calcolo con i compleanni di tutti. Uno è segnato in rosso.", "Una ricerca lasciata aperta: «come si fa finta di lavorare».", "«Per favore non date da mangiare al piccione del terzo piano.»",
  "Una poesia. Non male. Il file si chiama «bilancio».", "«Gentile collega, il corridoio non è un parcheggio per biciclette.»", "Un messaggio mai inviato, senza destinatario: «torno tardi, non aspettarmi».", "Il salvaschermo chiede una parola d'ordine. È scritta sotto la tastiera.",
  "Una mappa di un'isola, con le distanze a remi.", "«Se leggi questo, sei al mio posto. Spegni la luce quando esci.»", "Quarantuno finestre aperte, tutte sulla stessa ricetta.", "«Chi trova la mia penna verde la riporti. È una questione di principio.»",
  "Un documento di trecento pagine. Dalla quarta in poi è sempre la stessa pagina.", "«Il fantasma dell'archivio non esiste. Smettete di lasciargli i biscotti.»",
];
/** Quello che si trova nei cestini. */
export const TRASH = [
  "Una lista della spesa, e sul retro un numero di telefono senza nome.", "Tre biglietti della lotteria. Uno era quasi giusto.", "Una fotografia strappata in quattro. Manca il quarto pezzo.", "Bicchieri di carta, impilati con un'ostinazione da architetti.",
  "Un disegno di chi dirige, con le corna. Somiglia molto.", "Una calcolatrice che dice sempre 7.", "Un paio di occhiali, interi. Chissà.", "Un biglietto: «ti aspetto all'uscita». La data è di sei anni fa.", "Mezzo panino, avvolto nella pagina degli annunci.",
  "Un cactus. Vivo. Lo rimetti sulla scrivania.", "La brutta copia di una bella lettera.", "Un regalo ancora incartato.", "Un manuale d'istruzioni di qualcosa che qui non c'è.", "Quattro orologi da polso, tutti fermi alla stessa ora.", "Un aeroplanino fatto con un avviso importante.", "Un gettone del telefono.",
];
/** L'aria che tira, detta da chi fa la guardia quando non sa di essere ascoltato. */
export const MUTTERS = ["«…e poi mi dice: allora vieni tu, a fare la notte.»", "«Se vinco alla lotteria, questa torcia la butto in mare.»", "«Un'altra volta la porta. L'avevo chiusa. L'avevo chiusa?»", "Canticchia qualcosa, sempre le stesse quattro note.", "«Pronto? No, mamma, sono al lavoro.»", "«Topi. Sono sempre i topi.»", "Conta i passi sottovoce, e a duecento ricomincia.", "«Chi ha spento… ah, no.»"];
