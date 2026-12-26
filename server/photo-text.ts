// Istantanee: le parole. Quello che la gente scrive sotto le foto, i commenti degli amici, le richieste, le indagini, i messaggi.
// Nessun testo dice se una persona è un uomo o una donna, e nessuno spiega come si fa davvero a rubare qualcosa: si racconta
// che cosa succede dopo. {c} la città, {o} il posto, {a} chi c'era, {n} l'animale, {p} chi parla, {s} l'attività.
import type { How, Weather } from "../shared/crowd.ts";
import type { Eff } from "./block-text.ts";
import type { LeakId, MainId, Part, SetId, Want } from "../shared/photo.ts";

/** Che foto nasce da ogni attività: sul tavolo (dove e con che soggetto), o in giro. */
export type Shoot = { on: "tavolo"; set: SetId[]; main: MainId[] } | { on: "strada" | "lavoro" | "bottega" | "finestrino" | "cielo" | "bestia" | "tessere" | "altrove" };
const T = (set: SetId[], main: MainId[]): Shoot => ({ on: "tavolo", set, main });
const W = (on: Exclude<Shoot["on"], "tavolo">): Shoot => ({ on }) as Shoot;
export const SHOOTS: Record<string, Shoot[]> = {
  sveglia: [T(["cucina", "davanzale"], ["colazione", "caffe", "pancake"]), T(["cucina", "comodino"], ["caffe", "colazione"]), W("cielo")],
  riparo: [W("strada"), W("cielo")], neve: [W("strada"), W("cielo")], fresco: [W("strada"), W("bottega")], cappello: [W("strada")],
  strada: [W("strada")], giro: [W("strada")], lavoro: [W("lavoro"), W("lavoro"), T(["scrivania"], ["linea", "caffe", "telefono"])], ronda: [W("lavoro"), T(["scrivania"], ["thermos"])],
  pranzo: [T(["tavolino", "scrivania"], ["panino", "pasta", "sushi", "curry", "tacos", "zuppa", "cuscus", "riso", "ravioli"]), W("bottega")],
  cena: [T(["cucina"], ["pasta", "curry", "zuppa", "cuscus", "riso", "ravioli", "tacos", "torta"])], spesa: [T(["cucina"], ["spesa"]), W("bottega")],
  irc: [T(["scrivania"], ["linea"])], bbs: [T(["scrivania"], ["linea"])], scarica: [T(["scrivania"], ["linea"])], codice: [T(["scrivania"], ["codice"])], ansi: [T(["scrivania"], ["ansi"])], tracker: [T(["scrivania"], ["modulo"])],
  scacchi: [T(["scrivania", "cucina"], ["scacchi"])], saldatore: [T(["banco"], ["saldatore"])], radio: [T(["banco", "comodino"], ["radio"])], legge: [T(["divano", "comodino", "letto"], ["libro"])],
  cucina: [T(["cucina"], ["torta", "pasta", "zuppa", "curry", "pancake"])], piante: [T(["balcone", "davanzale"], ["basilico", "cactus", "orchidea"])], gatto: [W("bestia")], cane: [W("bestia"), W("strada")], tv: [T(["divano"], ["tele"])],
  telefono: [T(["comodino", "divano"], ["telefono"])], carte: [T(["cucina", "tavolino"], ["carte"])], corsa: [T(["balcone", "letto"], ["scarpe"]), W("strada")], palestra: [T(["letto"], ["pesi", "scarpe"])],
  cinema: [W("strada"), W("tessere")], concerto: [T(["divano"], ["vinile"]), W("tessere")], bar: [W("bottega"), W("tessere")], karaoke: [T(["tavolino"], ["microfono"]), W("tessere")], giochi: [W("bottega"), T(["tavolino"], ["gettoni"])],
  foto: [W("strada"), W("cielo"), T(["davanzale"], ["macchina"])], incontro: [W("tessere"), W("bottega")], ritrovo: [W("tessere"), W("bottega")], corso: [T(["scrivania"], ["libro"])], visita: [T(["comodino"], ["medicine"])],
  colloquio: [T(["letto"], ["scarpe"]), W("strada")], questura: [T(["tavolino"], ["caffe"])], colpo: [T(["scrivania"], ["codice"])], viaggio: [W("finestrino")], trasferta: [W("altrove"), T(["letto"], ["valigia"])],
};

export const SAYS: Record<string, string[]> = {
  sveglia: ["Prima il caffè, poi le opinioni.", "Oggi mi alzo col piede giusto. L'altro dorme ancora.", "Colazione da gran signori, in piedi, in tre minuti.", "La luce delle sette è gratis, e nessuno la guarda.", "Buongiorno a chi non ha dormito.", "La sveglia ha perso, ma di poco.", "Il primo sorso non conta. Il secondo salva.", "Fuori è ancora ieri.", "Oggi ho un piano. Si chiama caffè.", "Silenzio, biscotti, e le notizie degli altri."],
  riparo: ["Sotto la stessa tettoia siamo in sei, e nessuno ha un ombrello.", "La pioggia ha appena vinto. Aspetto la rivincita.", "Una pozzanghera con dentro mezza città.", "Le grondaie oggi hanno molto da dire."],
  neve: ["Ha nevicato, e la città ha abbassato la voce.", "Il pupazzo assomiglia al mio capo. Non è un caso.", "Le mie impronte vanno in cerchio.", "Un guanto solo, sul muretto. Tornate a prenderlo."],
  fresco: ["L'unica ombra della via, e ha la fila.", "Ho parlato con un frigorifero. Mi ha capito.", "L'asfalto oggi si potrebbe servire al cucchiaio.", "La fontana è il posto migliore del quartiere, fino alle sette."],
  cappello: ["Era il mio cappello. Adesso è di {c}.", "Il vento ha riordinato la piazza a modo suo.", "Tre ombrelli rovesciati in venti metri: un nuovo primato.", "Anche i piccioni oggi vanno a piedi."],
  strada: ["Sempre la stessa strada, mai la stessa faccia.", "Cinque minuti di ritardo, e una foto in più.", "Chi cammina guardando per terra si perde tutto questo.", "{c}, adesso.", "Mi fermo sempre qui. Non so perché.", "Qualcuno ha dimenticato una bici. O la bici ha dimenticato qualcuno.", "Il semaforo è rosso, e io ne approfitto.", "Tutti di fretta, tranne l'ombra.", "Tre insegne, due spente, una bugiarda.", "Ho seguito un profumo di pane, e il resto è rimasto indietro.", "Ogni finestra accesa è una telefonata.", "Il marciapiede oggi sembra più largo.", "{c} non si mette mai in posa. Per questo viene bene.", "A quest'angolo ho cambiato idea almeno sei volte.", "C'è chi colleziona francobolli. Io colleziono angoli."],
  giro: ["Il mio ufficio ha il soffitto alto come il cielo.", "Terzo giro di oggi. {c} non finisce mai.", "Il traffico, visto da chi ci vive.", "A quest'ora la città è di chi lavora.", "Conosco ogni buca per nome.", "Consegna fatta, fotografia rubata.", "Il navigatore dice destra. Il navigatore non è di qui.", "Mezza città mi ha già visto, oggi.", "Il motore è acceso, io quasi.", "Fra una corsa e l'altra, questo."],
  lavoro: ["Ufficio con vista su un altro ufficio.", "Non ditelo a nessuno, ma a me il mio posto piace.", "Oggi {o} mi sembra più grande del solito.", "Qui dentro succede tutto. O così ci dicono.", "La macchina del caffè è a destra. La speranza, in fondo.", "Riunione spostata. Applausi.", "Il cassetto in basso non lo apre nessuno, e un motivo c'è.", "Fine turno fra quattro ore. Le conto con affetto."],
  ronda: ["Di notte i corridoi respirano.", "Giro delle tre. Tutto tranquillo, purtroppo.", "Ho contato le porte: sono sempre le stesse.", "Turno lungo, thermos pieno."],
  pranzo: ["Mezz'ora tutta mia.", "Si mangia prima con gli occhi, poi con la fretta.", "Il segreto è arrivare prima della fila.", "Chi salta il pranzo mente anche su altro.", "Un credito in meno e sarebbe perfetto.", "Oggi offro io. A me.", "Il tavolo vicino alla finestra era libero. Segno del destino.", "Mangiato in undici minuti: record personale.", "Il conto sul tovagliolo torna sempre.", "Chi l'ha ordinato per secondo ha avuto ragione."],
  cena: ["Cucinato per uno, mangiato per tre.", "La ricetta è di famiglia. L'errore è mio.", "Dopo una giornata così, un piatto così.", "A tavola non si parla di lavoro. Si parla di chi parla di lavoro.", "Ha detto «un assaggio». È finito tutto.", "Il sale lo aggiunge chi non si fida.", "Luci basse, volume basso, porzione alta.", "La pentola buona esce solo il mercoledì.", "Domani si mangia lo stesso, ed è una bella notizia."],
  spesa: ["Dovevo prendere il latte. Ho preso tutto tranne il latte.", "Il carrello racconta chi sei. Il mio mente.", "Al mercato mi chiamano per nome. È grave?"],
  irc: ["Ancora cinque minuti in linea. Lo dicevo anche ieri.", "Persone che non ho mai visto e conosco benissimo.", "Il canale è vuoto, e io sono qui a salutarlo.", "Tre canali aperti, e parlano tutti di me. O del tempo.", "«Torno subito», ha scritto. Era martedì.", "Qui la gente ride scrivendo due punti e una parentesi.", "La cena si fredda, la discussione no."],
  bbs: ["Otto tentativi per prendere la linea. Ne valeva la pena.", "La bolletta arriverà. Oggi no.", "Il sysop è sveglio, quindi sono al sicuro.", "Un messaggio nuovo, dall'altra parte del mondo.", "La casella dice «zero nuovi». Io ricontrollo.", "Il fischio del modem è la mia ninna nanna.", "Tre minuti rimasti, e ho appena cominciato."],
  scarica: ["Mancano solo undici ore.", "Se qualcuno alza la cornetta, questa casa finisce in prima pagina.", "Novantanove per cento da mezz'ora.", "Il file si chiama «definitivo3». Ho paura.", "Se va via la corrente, vado via anch'io."],
  codice: ["Funziona. Non toccatelo.", "Tre ore per una parentesi.", "Il commento dice «provvisorio». È di undici anni fa.", "Domani non capirò più niente di questa roba."],
  ansi: ["Ottanta colonne sono più che sufficienti.", "Sedici colori, e ne uso cinque.", "Un'ora per il titolo. Il resto si vedrà.", "Il logo è finito. Il gruppo, invece, si è sciolto ieri.", "Un carattere alla volta, come i mattoni."],
  tracker: ["Quattro canali bastano, se il basso è quello giusto.", "Questo giro non mi esce dalla testa. Adesso nemmeno dalla vostra.", "Notte, cuffie, ritornello."],
  scacchi: ["Tocca all'altro muovere. Da ieri.", "Ho sacrificato la torre. Non apposta.", "Una partita per modem dura quanto un'amicizia.", "Mi ha offerto la patta. Non mi fido.", "Tre mosse avanti, dico. Una, vedo."],
  saldatore: ["Se fa fumo, stava lavorando.", "Il saldatore è caldo, io anche.", "Riparo cose che nessuno ha rotto."],
  radio: ["Stanotte si sente un porto dall'altra parte del mondo.", "Sulle onde corte c'è sempre qualcuno che conta.", "Il fruscio, se lo ascolti, dice qualcosa."],
  legge: ["Ancora un capitolo. È il quarto «ancora uno».", "Mi sto affezionando a chi muore a pagina duecento.", "Il segnalibro è uno scontrino. La storia è migliore."],
  cucina: ["Il forno decide, io propongo.", "Non è bruciato, è deciso.", "Ho seguito la ricetta fino a metà. Poi ho avuto fede.", "Chi passa di qui assaggia."],
  piante: ["Le parlo tutti i giorni. Oggi mi ha risposto con una foglia.", "Sul mio balcone c'è un clima tutto suo.", "Mi avevano detto che era impossibile da far morire. Vedremo.", "Una foglia nuova. Avviso i parenti.", "Annaffiata con l'acqua della pasta. Fredda, tranquilli."],
  gatto: ["{n} ha deciso che oggi non si lavora.", "Quella era la mia sedia. Era.", "{n} mi giudica dalle sette di stamattina.", "Trattative in corso con {n}. Sto perdendo."],
  cane: ["{n} conosce tutti nel quartiere. Io conosco {n}.", "Tre giri dell'isolato, e {n} ne vuole un quarto.", "Chi porta fuori chi, con {n}, non si è mai capito."],
  bestia: ["{n} oggi è in posa. Capita una volta all'anno.", "Vi presento {n}. Comanda qui.", "{n} non ha niente da dichiarare.", "Dorme venti ore al giorno, e ha ragione.", "{n} ha sentito aprire il frigorifero da tre stanze di distanza.", "Ho detto a {n} di non muoversi. Ha detto di no.", "{n} dorme dove c'è il sole, e il sole si sposta."],
  tv: ["Repliche. Lo sapevo già, e piango lo stesso.", "Stasera niente. Anzi: tutto, su quarantuno canali.", "Chi ha il telecomando ha il potere.", "Il meteo mente con una cravatta bellissima.", "Ho visto solo la fine, e ho capito tutto."],
  telefono: ["Un'ora al telefono con casa. Ha parlato sempre la stessa persona.", "«Mangi?» Sì, mangio.", "Le telefonate della domenica hanno un odore."],
  carte: ["Ho una mano terribile, e una faccia bellissima.", "Si gioca per i fagioli. Volano sedie.", "Non si guarda la carta prima dell'ultima."],
  corsa: ["Cinque chilometri. Tre li ho corsi.", "Le scarpe hanno più voglia di me.", "Corro piano, così vedo meglio."],
  palestra: ["Domani non riuscirò ad alzare la cornetta.", "Il più pesante non è quello che sembra.", "Mi alleno contro le scale di casa."],
  cinema: ["Titoli di coda fino in fondo, per rispetto.", "Il film era così così. I popcorn, epici.", "Ultima fila, ultimo spettacolo."],
  concerto: ["Mi fischiano le orecchie. È il suono giusto.", "Il bis è durato più del concerto.", "Ho perso la voce e trovato {a}."],
  bar: ["Una sola. Poi si vede.", "Il solito posto, le solite storie, meno male.", "Al bancone si aggiusta il mondo, un sottobicchiere alla volta."],
  karaoke: ["Chiedo scusa a chi abita di sopra.", "Il pubblico era in piedi. Se ne stava andando.", "Nota giusta, canzone sbagliata."],
  giochi: ["Un gettone solo, ho detto due ore fa.", "Il record è lì. Mi guarda.", "Ci ho lasciato mezzo stipendio in monetine."],
  foto: ["Ho aspettato venti minuti che si accendesse. Eccola.", "La luce giusta dura quanto un respiro.", "Una foto al giorno. Questa è quella di oggi."],
  incontro: ["Con {a}. Avevamo detto dieci minuti.", "{a} dice che non viene bene in foto. Ha torto.", "Due caffè, tre ore, e {a}.", "Un tavolo per due, e il telefono in tasca. Quasi sempre.", "Chi è arrivato prima ha scelto il posto. Male.", "Ci siamo detti tutto, tranne quello che dovevamo dirci."],
  ritrovo: ["Eravamo una folla. Nella macchinetta ci si stava in due.", "Serata di quelle che poi si raccontano.", "C'era anche {a}, e si vede."],
  corso: ["Alla mia età si impara ancora. A qualunque età, credo.", "Lezione due: ho già dimenticato la uno.", "Appunti presi benissimo, capiti dopo."],
  visita: ["Niente di grave. Ma guardate quante scatole.", "Tre al giorno, dopo i pasti. E riposo, dicono.", "Il medico dice di stare senza schermi. Vi saluto da qui."],
  colloquio: ["Scarpe buone. Oggi si decide qualcosa.", "Mi hanno chiesto dove mi vedo fra cinque anni. A pranzo, spero.", "Le faremo sapere, dicono. Intanto lo faccio sapere io a voi."],
  questura: ["Caffè doppio, tavolo vicino alla porta.", "Qui si sente di tutto. Io non ho sentito niente."],
  colpo: ["Notte tranquilla. Nessuna domanda, grazie.", "Sto solo imparando.", "Se domani leggete qualcosa sui giornali, io dormivo."],
  viaggio: ["Dal finestrino il mondo sembra facile.", "Posto vicino al vetro, come da piccoli.", "Ancora due fermate, o forse duecento.", "Chi viaggia di corsa arriva e basta."],
  trasferta: ["Qui a {c} hanno un altro cielo.", "Trasferta. La valigia è quella di sempre, io un po' meno.", "Non è casa mia, ma oggi il cuore fa finta di niente.", "Prima volta a {c}. Ho già perso una mappa."],
  cielo: ["Oggi il cielo ha fatto tutto da solo.", "Dal tetto {c} sembra un modellino.", "Le antenne contano le nuvole. Io conto le antenne.", "Sopra i tetti non c'è traffico.", "Un piccione mi ha guardato come se il tetto fosse suo.", "Il cielo è l'unico vicino che non fa rumore.", "Quassù arriva solo il profumo delle cucine.", "Ho contato sette camini e un'idea."],
};
/** Per strada, il cielo dice la sua. */
export const SAYS_SKY: Partial<Record<Weather, string[]>> = {
  pioggia: ["Piove, e le insegne si guardano allo specchio.", "Ombrello dimenticato: foto guadagnata.", "La pioggia lava tutto, tranne i vetri."], neve: ["Nessuno aveva ancora camminato di qui.", "Con la neve {c} abbassa la voce.", "Le macchine sembrano dolci appena sfornati."], nebbia: ["Da qualche parte lì in mezzo c'è casa mia.", "Oggi {c} è solo un'ipotesi.", "I lampioni galleggiano."],
  temporale: ["Contavo i secondi fra il lampo e il tuono. Pochi.", "Si è spenta mezza via. L'altra mezza guardava."], vento: ["Il vento mi ha portato via il cappello e l'idea.", "Panni, foglie, giornali: oggi vola tutto."], afa: ["L'asfalto è morbido, e io pure.", "All'ombra ci si sta in fila."],
};
export const SAYS_PART: Record<Part, string[]> = {
  alba: ["A quest'ora {c} appartiene a chi non ha dormito, e a chi ha dormito troppo.", "Prima dei bar, prima dei tram."], giorno: ["Mezzogiorno di fuoco, versione marciapiede.", "La luce del giorno non fa sconti a nessuno.", "Le ombre sono corte, le chiacchiere lunghe.", "Pausa pranzo del marciapiede.", "Un giorno qualunque, cioè quasi tutti.", "Chi ha tempo si siede. Chi non ne ha, fotografa."], tramonto: ["Dieci minuti così, e poi si accendono i lampioni.", "Ho aspettato che il sole facesse il suo numero."], notte: ["Le luci accese sono sempre le stesse. Mi fanno compagnia.", "{c} di notte parla piano."],
};
export const HASH: Record<string, string[]> = {
  sveglia: ["#buongiorno", "#primocaffè"], riparo: ["#sottolapioggia", "#perstrada"], neve: ["#nevica", "#perstrada"], fresco: ["#chefrescoqui", "#perstrada"], cappello: ["#cheventaccio", "#perstrada"], strada: ["#perstrada"], giro: ["#lavoroingiro", "#perstrada"], lavoro: ["#inufficio"], ronda: ["#turnodinotte"], pranzo: ["#mezzora", "#ditavola"], cena: ["#ditavola"], spesa: ["#almercato"], irc: ["#inlinea"], bbs: ["#inlinea"], scarica: ["#undiciore"],
  codice: ["#funzionanontoccare"], ansi: ["#ottantacolonne"], tracker: ["#quattrocanali"], scacchi: ["#scaccomatto"], saldatore: ["#fumobuono"], radio: ["#ondecorte"], legge: ["#ancorauncapitolo"], cucina: ["#fattoincasa"], piante: ["#pollicequasiverde"], gatto: ["#padronidicasa", "#zampe"], cane: ["#zampe"], bestia: ["#zampe"],
  tv: ["#repliche"], telefono: ["#domenica"], carte: ["#mazzodacinquantadue"], corsa: ["#dicorsa"], palestra: ["#domanimale"], cinema: ["#titolidicoda"], concerto: ["#ilbis"], bar: ["#unasola"], karaoke: ["#chiedoscusa"], giochi: ["#ungettone"], foto: ["#lalucegiusta"], incontro: ["#fototessera"], ritrovo: ["#fototessera", "#cieravamotutti"],
  corso: ["#siimpara"], visita: ["#riposo"], colloquio: ["#scarpebuone"], questura: ["#caffèdoppio"], colpo: ["#nottetranquilla"], viaggio: ["#dalfinestrino"], trasferta: ["#altrove"], cielo: ["#sopraitetti"],
};
export const SKY_TAG: Partial<Record<Weather, string>> = { neve: "#nevica", pioggia: "#piove", temporale: "#chelampi", nebbia: "#nonsivedeniente", afa: "#siscoppia", vento: "#cappellichevolano" };

/** Quello che scrivono sotto. «*» va bene per tutte. */
export const REPLIES: Record<string, string[]> = {
  "*": ["Bella. Me la rubo con gli occhi.", "Ma quando torni a farti vedere?", "Questa la stampo.", "Io qui ci passavo ogni giorno.", "Sempre in giro, eh?", "Ti devo una telefonata.", "Hai l'occhio, non c'è niente da fare.", "Oggi ne avevo bisogno.", "Meglio di come me la ricordavo.", "Non dico niente, ma ho visto tutto.", "Quanto mi manca un posto così.", "Domani tocca a me."],
  tavolo: ["Hai le mani d'oro. E la tovaglia macchiata.", "Quel tavolo ha visto cose.", "Metti in ordine, prima di fotografare!", "Quella tazza è mia. Lo sai."],
  cibo: ["Arrivo. Dieci minuti.", "Ne è rimasto?", "Manca il sale, si vede da qui.", "Mia madre lo farebbe diverso. Peggio, ma diverso.", "Ho fame e sono le tre di notte. Grazie tante."],
  schermo: ["Spegni quella roba e vai a dormire.", "Riga dodici. Guarda bene.", "Quel monitor fa male agli occhi solo a guardarlo.", "Bello. Ma c'è un errore."],
  bestia: ["Chi comanda è chiarissimo.", "Un bacio sul naso da parte mia.", "Ha lo sguardo di chi sa.", "Lo voglio. Subito.", "Quella è la mia espressione del lunedì."],
  strada: ["Ma non chiude mai quel posto?", "La mia vecchia fermata!", "Ecco dove avevo lasciato l'ombrello.", "Guarda che luce.", "Si vede casa mia, quasi."],
  cielo: ["Qui invece piove.", "Sembra finto.", "Una nuvola a forma di debito.", "Da voi il cielo è più grande."],
  bottega: ["Salutami chi sta al banco.", "Il terzo sgabello balla, vero?", "Ci vediamo lì."],
  stanza: ["Lavori, ogni tanto?", "Ti ho visto dalla finestra di fronte.", "Quel posto mette freddo.", "Il capo ha già messo il cuore?"],
  finestrino: ["Buon viaggio. Porta qualcosa.", "Quella collina la conosco.", "Il posto vicino al vetro spettava a me."],
  tessere: ["Che facce.", "Questa va sul frigorifero.", "Tre pose, nessuna seria.", "E io non ho ricevuto l'invito."],
};
/** Come rispondono a chi commenta, secondo com'è andata. */
export const BACK_OK = ["«Ecco, qualcuno che guarda davvero.»", "«Mi hai fatto ridere, e oggi non era facile.»", "«Grazie. Le altre le tengo per quando passi.»", "«Vedi? Allora non lo faccio per niente.»"];
export const BACK_SO = ["«Grazie.»", "«Eh, già.»", "«Un cuore, e via.»"];
export const BACK_KO = ["«Mah.»", "«Non era quello il punto.»", "«Va bene. Ciao.»"];
export const MY_SAYS: Record<How, string[]> = {
  ascolta: ["Racconta: che cosa c'era fuori dall'inquadratura?", "Com'è andata, poi?"], scherza: ["Questa la metto all'asta.", "Bella. La prossima volta togli il dito."], sodo: ["Bella luce. Dove, di preciso?", "Buona. Tienila."],
  complimento: ["Hai un occhio che non si impara.", "Nessuno le fa così."], racconta: ["Mi ricorda una finestra di quando ero via.", "Anch'io, stamattina, lo stesso silenzio."],
};

// ------------------------------------------------------------------ quello che non doveva vedersi
export const WARNED: Record<LeakId, string> = {
  pass: "«Oddio, il foglietto. Coperto. E cambio anche la password. Grazie davvero.»", tess: "«La tessera! Tolta. Se la vedevano in ufficio, addio.»", imbarco: "«Il codice, certo. Che testa. Ti devo un viaggio.»", carta: "«Ho già chiamato la banca. Mi hai salvato lo stipendio.»",
  busta: "«Non ci avevo pensato. Chissà chi guarda queste foto. Grazie.»", turni: "«Tolto subito. Il capo mi avrebbe messo a contare le scope.»", atto: "«Quella foto non è mai esistita. Neanche questo messaggio. Grazie.»",
};
export const TAKEN: Record<LeakId, string> = {
  pass: "Funziona al primo colpo. Dall'altra parte nessuno se n'è accorto, per ora.", tess: "Una copia vale l'originale, finché qualcuno non conta le entrate.", imbarco: "Il codice passa. Al controllo, domani, qualcuno avrà una brutta sorpresa.", carta: "Tre acquisti piccoli, che nessuno guarda. Poi la carta smette di rispondere.",
  busta: "Hai venduto un indirizzo e una data. Chi li ha comprati non ha fatto domande, e nemmeno tu.", turni: "Adesso sai chi gira, e quando. Quella sede ha un segreto di meno.", atto: "Letto in piedi, venduto in dieci minuti. La firma in fondo la conoscevi.",
};
export const FOUND_OUT = "Più tardi arriva un messaggio: «So che hai visto la mia foto. E so che cos'hai fatto dopo.»";
/** Se nessuno avvisa, qualcun altro se ne accorge: finisce fra le cose capitate a quella persona. */
export const LATE: Record<LeakId, string> = {
  pass: "ha trovato la posta aperta da qualcun altro: la password era in una foto", tess: "ha dovuto rifare la tessera: qualcuno era entrato con una copia", imbarco: "ha perso il volo: qualcuno aveva già usato il suo biglietto", carta: "ha la carta bloccata, e tre acquisti che non riconosce",
  busta: "ha trovato la porta di casa socchiusa: tutti sapevano che non c'era nessuno", turni: "ha passato una brutta mattina: i turni di guardia erano finiti in rete", atto: "ha perso mezza giornata a spiegare perché un foglio riservato fosse in una foto",
};

// ------------------------------------------------------------------ le richieste di foto
export type Ask = { id: string; hob?: string[]; trade?: string[]; text: string; want: (c: string) => Want; pay: number };
export const ASKS: Ask[] = [
  { id: "mon", trade: ["docente", "archivista", "giornalista"], text: "Mi serve il monumento di {c}, quello che si vede in fondo. Com'è adesso, non com'era sui libri.", want: (city) => ({ city, tag: "monumento" }), pay: 420 },
  { id: "pioggia", hob: ["legge", "radio", "foto"], text: "Colleziono ombrelli. Fotografati, non veri. Me ne trovi?", want: () => ({ tag: "ombrelli" }), pay: 300 },
  { id: "alba", hob: ["corsa", "foto", "piante"], text: "Non riesco mai a svegliarmi in tempo. Mi fotografi un'alba? Una qualunque.", want: () => ({ part: "alba" }), pay: 320 },
  { id: "tram", hob: ["legge", "saldatore"], text: "Da bambino volevo guidare un tram. Mi basta vederne uno passare.", want: () => ({ tag: "tram" }), pay: 460 },
  { id: "taxi", trade: ["taxi", "camion", "corriere"], text: "Un taxi di {c}. Voglio vedere di che colore li fanno laggiù.", want: (city) => ({ city, tag: "taxi" }), pay: 380 },
  { id: "gatto", hob: ["gatto"], text: "I gatti di strada hanno un'altra dignità. Mandamene uno. In foto, si capisce.", want: () => ({ tag: "gatto" }), pay: 340 },
  { id: "musica", hob: ["concerto", "karaoke", "tracker"], trade: ["musicista", "dj"], text: "Cerco chi suona per strada. Non per il suono: per le mani.", want: () => ({ tag: "musica" }), pay: 380 },
  { id: "casa", hob: ["telefono", "viaggio"], text: "Sono di {c}, e non torno da anni. Mi basta una strada. Qualunque strada.", want: (city) => ({ city }), pay: 360 },
  { id: "neve", hob: ["tv", "legge", "scacchi"], text: "Qui non nevica mai. Mi fai vedere com'è?", want: () => ({ sky: "neve" }), pay: 420 },
  { id: "nebbia", hob: ["foto", "irc"], text: "Voglio una foto dove non si vede niente. Ma niente per bene.", want: () => ({ sky: "nebbia" }), pay: 400 },
  { id: "notte", hob: ["bar", "giochi", "bbs"], text: "Una notte in bianco e nero, come nei film dove piove dentro.", want: () => ({ part: "notte", film: "bn" }), pay: 440 },
  { id: "tetti", hob: ["radio", "piante"], text: "Mi fotografi il cielo di {c}? Da sopra i tetti, se ci arrivi.", want: (city) => ({ city, tag: "cielo" }), pay: 380 },
  { id: "banco", hob: ["cucina", "spesa", "bar"], text: "Sto aprendo un negozio e non so come metterlo. Fotografami l'interno di uno che funziona.", want: () => ({ tag: "bottega" }), pay: 300 },
  { id: "folla", trade: ["giornalista", "fotoreporter"], text: "Mi manca una foto per la pagina della città: tre persone, e che non si siano messe in posa.", want: () => ({ tag: "gruppo" }), pay: 360 },
  { id: "treno", hob: ["legge", "telefono", "foto"], text: "Il paesaggio dal finestrino. Quello che uno guarda senza guardare.", want: () => ({ tag: "paesaggio" }), pay: 340 },
  { id: "pittura", hob: ["ansi", "foto"], text: "Se trovi qualcuno che dipinge per strada, non disturbare. Ma scatta.", want: () => ({ tag: "pittura" }), pay: 420 },
  { id: "sera", hob: ["cinema", "tv", "cane"], text: "Il tramonto di {c} l'ho visto solo in cartolina. Le cartoline mentono.", want: (city) => ({ city, part: "tramonto" }), pay: 460 },
  { id: "piccioni", hob: ["scacchi", "carte"], text: "Studio i piccioni. Non ridere. Ne servono tanti, e fermi.", want: () => ({ tag: "piccioni" }), pay: 320 },
];
export const ASK_OK = ["«È proprio quella. La vedevo così, con gli occhi chiusi.»", "«Perfetta. L'ho già appesa.»", "«Non credevo che qualcuno l'avrebbe fatto davvero.»"];

// ------------------------------------------------------------------ le indagini
/** Chi chiede dov'è una foto. `shady`: non vuole saperlo per un buon motivo, e dalle parole si capisce. */
export const WHERE: { text: string; shady?: boolean }[] = [
  { text: "L'ho trovata in un libro usato, senza una riga dietro. Vorrei solo sapere che città è." }, { text: "Mio nonno l'ha scattata da giovane, e non diceva mai dove. Mi aiuti?" }, { text: "Devo impaginare un articolo e chi ha fatto la foto non risponde. Che città è?" },
  { text: "Ho sognato questa strada, poi l'ho trovata in rete. Dove si trova?" }, { text: "Qualcuno la usa per vendere una casa «in centro». Il centro di che cosa?" }, { text: "È la copertina di un disco. Sul disco non c'è scritto niente." }, { text: "Un quiz in ufficio. In palio c'è il posto vicino alla finestra." },
  { text: "Ha cambiato numero e casa, e non vuole dirmi dove. Tu guarda la foto e dimmi la città. Il resto lo faccio io.", shady: true }, { text: "Non serve che tu sappia perché. Mi serve sapere dove vive adesso. Paga doppia.", shady: true }, { text: "Mi deve delle spiegazioni, e se chiedo in giro sparisce di nuovo. Che città è?", shady: true },
];
export const WHERE_OK = ["È {c}. Ne eri quasi certo dalle insegne, il resto l'ha detto la luce.", "{c}, senza dubbio. Gli alberi non mentono."];
export const WHERE_NEAR = "Era {c}. Ci sei andato vicino: la risposta serve lo stesso, e viene pagata a metà.";
export const WHERE_KO = "Era {c}. Da qui, tutto un altro mondo.";
export const REFUSE_OK = "Non rispondi, e avvisi chi è nella foto. Dopo un'ora arriva una riga sola: «Grazie. Davvero.»";
export const REFUSE_KO = "Non te la senti di rispondere. Dall'altra parte c'era solo curiosità: pazienza, chiederanno ad altri.";
export const SHADY_KO = "Hai risposto. Solo dopo rileggi il messaggio, e capisci che cosa hai appena detto, e a chi.";
export const SHADY_MISS = "Hai indicato la città sbagliata. Poi rileggi il messaggio, e per una volta l'errore ti fa piacere.";
export const CLAIMS = ["«Ero a {c}, verso le {h}, e {w}. Lo giuro.»", "«Foto fresca: {c}, ore {h}, {w}.»", "«Io non c'entro niente: alle {h} ero a {c}, e {w}. Ecco la prova.»"];
export const CLAIM_WHO = ["Chi me l'ha mandata deve convincermi. A me qualcosa stona, ma non so che cosa.", "È un alibi. Prima di crederci, vorrei un altro paio d'occhi.", "Ha chiesto un rimborso per il viaggio. La foto è tutto quello che ha allegato."];
export const CROWD_ASK = ["Ci siamo conosciuti in treno, e ho solo questo ritratto. Dicono che sia in questa foto. Chi è?", "Devo restituire un ombrello. Ho il ritratto, ho la strada. Mi manca la persona giusta.", "Chi è nella foto non sa di avere vinto. Io ho solo una faccia. Trovala."];
export const ODD_ASK = ["Dice di vivere a {c} da sempre, e queste sono le sue foto. Una però non torna.", "Quattro foto di {c} per un annuncio. Tre sono vere.", "Un profilo nato ieri, tutto {c}. Quasi tutto."];
export const PET_ASK = ["{n} manca da casa da due giorni. Il quartiere manda foto, e si somigliano tutti. Mi dici qual è?", "Mi manca {n}. Queste me le hanno mandate i vicini: ce n'è una giusta.", "Offro una torta a chi riconosce {n}. Guarda bene il collare."];
export const FAKE_ASK = ["La seconda è quella che hanno dato all'assicurazione. Che cosa hanno cambiato?", "Stessa foto, due giornali. Uno dei due l'ha ritoccata.", "Prima e dopo una visita. Chi è venuto giura di non avere toccato niente."];
export const CASE_OK = ["Occhio buono. Il conto è già saldato.", "Era proprio quella. Hai guardato dove gli altri passano oltre.", "Giusto. Adesso si vede benissimo, vero?"];
export const CASE_KO = ["No. Adesso che lo sai, si vede benissimo.", "Non era quella. Capita: la fretta guarda al posto degli occhi.", "Sbagliato, ma la prossima volta quel dettaglio lo cercherai per primo."];

// ------------------------------------------------------------------ i messaggi
export type MsgCtx = { met: boolean; trust: number; posted: boolean; plan: boolean; gather: boolean; hob: string[]; fans: number };
export type Msg = { id: string; w: number; who: "noto" | "nuovo" | "ignoto"; fit?: (c: MsgCtx) => boolean; name?: string; text: string; opts: { id: string; label: string; cost?: number; eff: Eff; says: string; scam?: "ok" | "ko" }[] };
export const MSGS: Msg[] = [
  { id: "ciao", w: 3, who: "noto", text: "Stavo guardando le tue foto. Mi è venuta voglia di uscire. Tu come stai?", opts: [
    { id: "bene", label: "«Bene. Esci, che c'è luce.»", eff: { trust: 3 }, says: "«Vado. Ti mando una foto.»" }, { id: "cosi", label: "«Così così. Racconta tu.»", eff: { trust: 4, xp: 8 }, says: "Segue un messaggio lunghissimo. Alla fine state meglio tutti e due." }, { id: "dopo", label: "«Ti scrivo dopo.»", eff: {}, says: "«Come vuoi.»" }] },
  { id: "consiglio", w: 3, who: "noto", text: "Ho due foto e non so quale appendere: quella mossa, o quella perfetta?", opts: [
    { id: "mossa", label: "«Quella mossa.»", eff: { trust: 4 }, says: "«Lo sapevo. Quella perfetta non dice niente.»" }, { id: "perfetta", label: "«Quella perfetta.»", eff: { trust: 2 }, says: "«Prudente. Va bene.»" }, { id: "due", label: "«Nessuna delle due.»", eff: { trust: -2, xp: 6 }, says: "«Ahi. Però hai ragione.»" }] },
  { id: "prestito", w: 2, who: "noto", fit: (c) => c.trust >= 25, text: "Mi vergogno a chiederlo. Mi mancano cento crediti per l'affitto. Li riavresti entro la settimana.", opts: [
    { id: "si", label: "Presta 100 CR", cost: 100, eff: { trust: 9, loan: 130 }, says: "«Non lo dimentico.»" }, { id: "meta", label: "Regala 40 CR, e non se ne parla più", cost: 40, eff: { trust: 5 }, says: "«Sei una brava persona, e una pessima banca.»" }, { id: "no", label: "«Non posso.»", eff: { trust: -1 }, says: "«Capisco. Era solo per provare.»" }] },
  { id: "piano", w: 2, who: "noto", fit: (c) => c.trust >= 30, text: "Ho sentito una cosa che non dovevo sentire. La vuoi sapere, o preferisci dormire?", opts: [
    { id: "dimmi", label: "«Dimmi.»", eff: { secret: true, heat: 1 }, says: "Arriva in tre messaggi, e si cancellano da soli." }, { id: "dormo", label: "«Preferisco dormire.»", eff: { trust: 2, heat: -2 }, says: "«Buon per te.»" }] },
  { id: "gelosia", w: 1, who: "noto", fit: (c) => c.trust >= 20 && c.posted, text: "Metti il cuore a tutti, e a me mai. Lo noto, sai?", opts: [
    { id: "scusa", label: "«Hai ragione. Rimedio.»", eff: { trust: 5 }, says: "«Ecco. Bastava poco.»" }, { id: "ride", label: "«Li conti?»", eff: { trust: -2, xp: 4 }, says: "«Certo che li conto.»" }] },
  { id: "vicini", w: 2, who: "noto", text: "Il gatto di sotto è sul mio balcone da stamattina. Che si fa in questi casi?", opts: [
    { id: "tonno", label: "«Tonno, e pazienza.»", eff: { trust: 3 }, says: "«Adesso sono tre.»" }, { id: "foto", label: "«Fotografalo.»", eff: { trust: 4 }, says: "«Fatto. È venuto meglio di me.»" }, { id: "suona", label: "«Suona al vicino.»", eff: { trust: 2, xp: 5 }, says: "«Ha detto che non è suo. È suo.»" }] },
  { id: "nostalgia", w: 2, who: "noto", text: "Ho ritrovato una scatola di foto vecchie. In una ci sei quasi tu: stessa faccia, trent'anni prima.", opts: [
    { id: "manda", label: "«Mandamela.»", eff: { trust: 4, xp: 6 }, says: "È sfocata. Eppure ha ragione." }, { id: "tieni", label: "«Tienila tu.»", eff: { trust: 3 }, says: "«La metto in cornice.»" }] },
  { id: "invito", w: 3, who: "noto", fit: (c) => c.gather, text: "Stasera ci si vede, qui da noi. Porta la macchina fotografica, che le facce le mettiamo noi.", opts: [
    { id: "vengo", label: "«Se riesco, passo.»", eff: { trust: 3 }, says: "«Il posto te lo tengo.»" }, { id: "racconta", label: "«Fammi sapere com'è andata.»", eff: { trust: 2 }, says: "Alle due di notte arrivano nove foto, tutte mosse." }] },
  { id: "allerta", w: 2, who: "noto", fit: (c) => c.trust >= 30 && c.plan, text: "Stanotte qualcuno vicino a me combina qualcosa. Se ti chiedono, tu non sai niente. Ma sta' in guardia.", opts: [
    { id: "grazie", label: "«Grazie dell'avviso.»", eff: { line: 20, trust: 1 }, says: "«Figurati. Cancella tutto.»" }, { id: "chi", label: "«Chi?»", eff: { secret: true }, says: "«Non l'hai letto da me.»" }] },
  { id: "sogno", w: 2, who: "noto", text: "Ho sognato noi due su un tram, e tu non avevi il biglietto. Tutto bene?", opts: [
    { id: "bene", label: "«Tutto bene. Il biglietto ce l'ho.»", eff: { trust: 3 }, says: "«Meno male. Nel sogno scappavi.»" }, { id: "com", label: "«E come finiva?»", eff: { trust: 4 }, says: "«Al capolinea c'era il mare.»" }] },
  { id: "segreto", w: 2, who: "noto", fit: (c) => c.trust >= 40, text: "Se ti mando una foto, prometti di non chiedere dove l'ho fatta?", opts: [
    { id: "si", label: "«Prometto.»", eff: { trust: 7 }, says: "È una porta. Aperta. Non chiedi." }, { id: "no", label: "«No: se è un guaio, lo voglio sapere.»", eff: { trust: 3, line: 12 }, says: "«Forse hai ragione tu. La cancello.»" }] },
  { id: "compleanno", w: 1, who: "noto", text: "Domani è il compleanno di una persona che conosciamo tutti e due. Io non ho un'idea. Tu?", opts: [
    { id: "foto", label: "«Una foto stampata. Di quelle vere.»", eff: { trust: 5 }, says: "«Con la cornice storta. Perfetto.»" }, { id: "torta", label: "«Una torta. Funziona sempre.»", eff: { trust: 3 }, says: "«La fai tu, vero?»" }, { id: "soldi", label: "Metti 30 CR per il regalo", cost: 30, eff: { trust: 6 }, says: "«Sul biglietto scrivo anche il tuo nome.»" }] },
  { id: "rumore", w: 2, who: "noto", text: "Sotto casa c'è un furgone da due giorni. Stesso posto, motore spento. Sono io che vedo cose?", opts: [
    { id: "targa", label: "«Fotografa la targa. Da lontano.»", eff: { trust: 4, xp: 8 }, says: "La mattina dopo il furgone non c'è più. Resta la foto." }, { id: "nulla", label: "«Sarà un trasloco.»", eff: { trust: 1 }, says: "«Con le tendine?»" }, { id: "conto", label: "«Controllo io.»", eff: { trust: 5, heat: 2, line: 15 }, says: "Era per qualcun altro. Ma adesso sanno che qualcuno guarda." }] },
  { id: "scusa", w: 1, who: "noto", fit: (c) => c.trust < 10, text: "L'altra volta non ho risposto bene. Capita. Ricominciamo?", opts: [
    { id: "si", label: "«Ricominciamo.»", eff: { trust: 9 }, says: "«Ciao. Piacere. Bella foto, quella di ieri.»" }, { id: "no", label: "«Vediamo.»", eff: { trust: 2 }, says: "«Me lo merito.»" }] },
  { id: "chiave", w: 1, who: "noto", fit: (c) => c.trust >= 45, text: "Parto per qualche giorno. Le piante, il gatto, la posta: ti fidi se ti dico che mi fido?", opts: [
    { id: "si", label: "«Mi fido. Lascia tutto a me.»", eff: { trust: 8, xp: 12 }, says: "Al ritorno le piante sono vive, e il gatto non ha fretta di cambiare casa." }, { id: "no", label: "«Con le piante sono un pericolo.»", eff: { trust: 1 }, says: "«Almeno lo ammetti.»" }] },
  { id: "stampa", w: 2, who: "nuovo", fit: (c) => c.posted, text: "Non ci conosciamo. Ho stampato una tua foto e l'ho appesa in cucina. Volevo che lo sapessi.", opts: [
    { id: "grazie", label: "«Mi hai cambiato la giornata.»", eff: { trust: 8 }, says: "«Anche tu la mia, un martedì.»" }, { id: "quale", label: "«Quale?»", eff: { trust: 6, xp: 6 }, says: "«Quella che stavi per buttare. Si capisce.»" }, { id: "paga", label: "«Sono dieci crediti.»", eff: { trust: 1, cr: 10 }, says: "Arrivano dieci crediti, e una faccina." }] },
  { id: "foto", w: 2, who: "nuovo", fit: (c) => c.fans >= 15, text: "Mi insegni? Le mie vengono tutte storte.", opts: [
    { id: "terzi", label: "«Non mettere tutto al centro.»", eff: { trust: 6, xp: 10 }, says: "«Provo.» Il giorno dopo le sue foto sono storte in un modo più interessante." }, { id: "storte", label: "«Storte vanno benissimo.»", eff: { trust: 7 }, says: "«È la prima volta che me lo dicono.»" }, { id: "no", label: "«Non ho tempo.»", eff: { trust: -1 }, says: "«Scusa il disturbo.»" }] },
  { id: "timido", w: 2, who: "nuovo", text: "Abito vicino a dove sei adesso. Eri lì con la macchina fotografica, e non sapevo come dirlo di persona: belle.", opts: [
    { id: "caffe", label: "«Un caffè, un giorno?»", eff: { trust: 7 }, says: "«Volentieri. Un giorno.»" }, { id: "grazie", label: "«Grazie, di cuore.»", eff: { trust: 5 }, says: "Un cuore, e poi silenzio. Di quelli buoni." }] },
  { id: "lavoro", w: 2, who: "nuovo", fit: (c) => c.fans >= 60, text: "Vendo cornici. Se in una tua foto se ne intravede una, il disturbo lo pago.", opts: [
    { id: "si", label: "«Va bene, ma lo scrivo che è pubblicità.»", eff: { cr: 180, trust: 3 }, says: "«Onesto. Mi piace.»" }, { id: "zitto", label: "«Va bene, e non lo dico a nessuno.»", eff: { cr: 320, trust: 1, heat: 2 }, says: "Pagano bene. Qualcuno, sotto, chiede da dove viene quella cornice." }, { id: "no", label: "«Le mie foto non vendono cornici.»", eff: { fame: 2, xp: 8 }, says: "«Peccato. Cioè: complimenti.»" }] },
  // le trappole: chi scrive non è chi dice di essere
  { id: "premio", w: 3, who: "ignoto", name: "Ufficio Premi", text: "CONGRATULAZIONI! La tua foto ha vinto 50.000 CR. Per ricevere il premio rispondi con la chiave del tuo gateway entro 10 minuti.", opts: [
    { id: "rispondi", label: "Rispondi con la chiave", eff: { cr: -260, heat: 3 }, says: "Il premio non arriva. Arriva qualcun altro, e ha la tua chiave.", scam: "ko" }, { id: "segnala", label: "Segnala: è una truffa", eff: { xp: 16, fame: 1 }, says: "Nessun ufficio chiede una chiave. La casella sparisce prima di sera.", scam: "ok" }, { id: "ignora", label: "Cancella", eff: {}, says: "Via." }] },
  { id: "amico", w: 2, who: "ignoto", name: "un vecchio amico", text: "Ciao!! Sono io, ho cambiato numero. Sono fuori e mi hanno rubato tutto. Mi mandi 200 CR? Poi ti spiego.", opts: [
    { id: "manda", label: "Manda i soldi", cost: 200, eff: {}, says: "Il numero non esiste più. L'amico, quello vero, è a casa e sta benissimo.", scam: "ko" }, { id: "domanda", label: "«Come si chiamava il nostro canale?»", eff: { xp: 18 }, says: "Silenzio. Poi la conversazione si cancella da sola. Una domanda sola, e basta.", scam: "ok" }, { id: "ignora", label: "Cancella", eff: {}, says: "Cestino. Senza rimpianti." }] },
  { id: "davanz", w: 2, who: "ignoto", name: "Davanzale · Sicurezza", text: "Il tuo profilo sarà CHIUSO oggi. Conferma la tua identità da questo collegamento, oppure perderai tutte le tue foto.", opts: [
    { id: "apri", label: "Apri il collegamento", eff: { heat: 4, cr: -120 }, says: "La pagina è identica a quella vera, tranne una lettera. Te ne accorgi dopo.", scam: "ko" }, { id: "segnala", label: "Segnala: la fretta è finta", eff: { xp: 16, fame: 1 }, says: "Chi ha fretta al posto tuo di solito vuole qualcosa. Segnalato.", scam: "ok" }, { id: "ignora", label: "Cancella", eff: {}, says: "Sparito, come se non fosse mai arrivato." }] },
  { id: "video", w: 2, who: "ignoto", name: "???", text: "ahah ma sei tu in questa foto??? apri subito", opts: [
    { id: "apri", label: "Apri l'allegato", eff: { heat: 3, cr: -90 }, says: "Non eri tu. Non era nemmeno una foto.", scam: "ko" }, { id: "segnala", label: "Segnala, e avvisa chi l'ha mandato senza saperlo", eff: { xp: 18, fame: 1 }, says: "Partiva da un profilo rubato. Adesso qualcuno lo sa, e ringrazia.", scam: "ok" }, { id: "ignora", label: "Cancella", eff: {}, says: "Un messaggio in meno." }] },
  { id: "agenzia", w: 1, who: "ignoto", name: "Agenzia Volti Nuovi", text: "Cerchiamo talenti! Contratto pronto: basta un anticipo di 150 CR per le spese di segreteria.", opts: [
    { id: "paga", label: "Paga l'anticipo", cost: 150, eff: {}, says: "La segreteria non esiste. Le spese, purtroppo, sì.", scam: "ko" }, { id: "segnala", label: "«Chi assume non chiede soldi.»", eff: { xp: 16, fame: 1 }, says: "Riattaccano. Il numero finisce in un elenco, e l'elenco è pubblico.", scam: "ok" }, { id: "ignora", label: "Cancella", eff: {}, says: "Cancellato prima ancora di finire di leggere." }] },
];
/** Chi si ritrova in una tua foto senza averlo chiesto. */
export const COMPLAINT = "Quella in basso, nella tua ultima foto, è la mia faccia. Nessuno me l'ha chiesto. La togli?";
export const COMPLAINT_OPTS = [
  { id: "sfoca", label: "Sfoca i volti, e chiedi scusa", eff: { trust: 6 } as Eff, says: "«Così va bene. Grazie di averlo fatto subito.»" },
  { id: "togli", label: "Togli la foto", eff: { trust: 8 } as Eff, says: "«Non serviva tanto. Però grazie.»" },
  { id: "resta", label: "«Eri per strada.»", eff: { trust: -10, heat: 2 } as Eff, says: "«Ho capito che tipo di persona sei.»" },
];
export const PRAISE = ["Ma nella foto ci sono io! Sto bene? Dimmi che sto bene.", "Mi hai preso di profilo. È il mio lato migliore. Grazie."];
export const PET_NAMES = "Biscotto Modem Pixel Fusibile Nebbia Ragù Tango Bit Ottone Zenzero Lunedì Baud Mirtillo Sonar Tappo Pece Cannella Kappa Virgola Polpetta Fiocco Ruggine Tasto Cicoria Bemolle Pistacchio Radar Gommapiuma Sesamo Turbo Nespola Ciabatta Orzo Zero Pannocchia Lampo Tisana Bullone Prugna Eco".split(" ");
