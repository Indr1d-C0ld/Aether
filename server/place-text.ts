// Le trenta stanze dei mestieri: che cosa c'è scritto sul quadro in un giorno normale (n), le stranezze innocenti (s),
// quello che non torna davvero e perché (o), i fatti che possono succedere (f), i file che ci si trovano, le leve.
// {p} e {q} sono persone vere della città, {o} il posto, {x} un'altra organizzazione, {n} un numero, {h} un'ora, {m} crediti.
// I testi vanno bene per chiunque: niente maschile o femminile riferito a {p}.
import type { DeptId, LeverPick } from "../shared/places.ts";
import type { Faction } from "../shared/types.ts";

export type Genre = "conti" | "elenco" | "lettera" | "verbale" | "tecnico" | "turni" | "scheda" | "diario";
type Lever = [id: string, side: Faction | null, need: number, cdMin: number, pick: LeverPick, cost: number, name: string, desc: string];
export type Dept = {
  id: DeptId;
  name: string;
  blurb: string;
  n: string[];
  s: string[];
  o: [line: string, why: string][];
  f: [text: string, watch: number][];
  files: [name: string, size: number, enc: number, value: number, preview: string, genre: Genre][];
  l: Lever[];
};

export const DEPTS: Dept[] = [
  {
    id: "casino", name: "La sala da gioco", blurb: "Moquette, fumo e telecamere sopra ogni tavolo. Il banco vince sempre, di solito.",
    n: ["{p}: roulette, tavolo {n}. Perde piano, con metodo.", "{p}: blackjack fino alle {h}. In pari.", "{p}: video poker, gettoni da uno. Sempre la stessa macchina.", "{p}: baccarà, tavolo {n}. Ha lasciato {m}.", "{p}: al bar, guarda gli altri giocare."],
    s: ["{p}: punta solo sul diciassette. Perde da un anno e saluta tutti.", "{p}: porta un cactus al tavolo. Dice che porta bene."],
    o: [["{p}: blackjack, tavolo {n}. Vince solo quando distribuisce {q}.", "chi distribuisce le carte e chi vince si dividono il piatto"], ["{p}: cambia {m} in gettoni, non gioca, li ricambia in contanti.", "i gettoni servono a ripulire i contanti di qualcun altro"], ["{p}: slot {n}. Tre jackpot in una settimana, alla stessa ora.", "qualcuno ha riscritto la memoria di quella slot"]],
    f: [["una vincita enorme al tavolo sei: tutti intorno, compresa la sicurezza", 1.25], ["salta la luce in sala, e per mezz'ora nessuno guarda i monitor", 1.35], ["arriva l'ispettore del gioco, e di colpo sono tutti sull'attenti", 0.85]],
    files: [["lista_nera.dat", 2, 2, 5, "Le facce che non devono entrare. Una è cerchiata due volte.", "scheda"], ["tavolo_sei.xls", 1, 1, 3, "Vincite e perdite del tavolo sei, minuto per minuto.", "conti"], ["cortesia_clienti.txt", 1, 0, 2, "A chi si offre la suite, e a chi si offre un taxi.", "elenco"]],
    l: [["trucca", "red", 2, 90, "scelta", 0, "Trucca la ruota", "Scegli un colore: per un giro la pallina ti ascolta, quasi sempre."], ["debito", null, 2, 240, "chi", 0, "Cancella un debito di gioco", "Una riga in meno sul registro, e qualcuno dorme di nuovo."]],
  },
  {
    id: "hotel", name: "Il registro degli ospiti", blurb: "Chi dorme qui, con che nome, e chi ha chiesto di non essere disturbato.",
    n: ["{p}: stanza {n}, due notti. Colazione in camera.", "{p}: stanza {n}. Sveglia alle {h}.", "{p}: stanza {n}, paga la ditta.", "{p}: stanza {n}. Ha chiesto un cuscino in più.", "{p}: stanza {n}, una notte sola, valigia piccola."],
    s: ["{p}: stanza {n}. Ha fatto togliere tutti gli specchi, per via di un film.", "{p}: vuole sempre la {n}, anche se perde il rubinetto."],
    o: [["{p}: stanza {n}, pagata per un anno. Letto mai disfatto.", "quella stanza è un deposito, non una stanza"], ["{p}: stanza {n}. Firma diversa a ogni arrivo.", "il documento è di un'altra persona"], ["{p}: stanza {n}. Quaranta telefonate in una notte, tutte di un secondo.", "da quella stanza qualcuno sta chiamando a tappeto tutti i numeri della città"]],
    f: [["l'allarme antincendio porta tutti in strada in accappatoio", 1.3], ["una troupe occupa la hall per girare una scena, e nessuno passa dal banco", 1.2], ["una delegazione al terzo piano, con la sua scorta", 0.85]],
    files: [["registro_ospiti.db", 3, 1, 4, "Nomi, stanze, orari. Alcuni nomi si ripetono con facce diverse.", "elenco"], ["oggetti_smarriti.txt", 1, 0, 1, "Ombrelli, dentiere, una valigetta che nessuno reclama.", "elenco"], ["non_disturbare.doc", 1, 2, 5, "Gli ospiti di cui la direzione preferisce non sapere niente.", "scheda"]],
    l: [["stanza", "red", 1, 480, null, 80, "Prendi una stanza a nome d'altri", "Una notte in cui nessuno sa dove sei: il calore scende."], ["bottiglia", null, 1, 180, "chi", 40, "Fai mandare su una bottiglia", "«Con i complimenti della casa.» Un modo di farsi conoscere."]],
  },
  {
    id: "bancone", name: "Il bancone", blurb: "Gli ordini, i conti aperti, e le facce di sempre.",
    n: ["{p}: il solito, conto aperto da martedì.", "{p}: tavolo {n}, ha chiesto se c'è il telefono.", "{p}: consegna alle {h}, citofono rotto.", "{p}: tavolo in fondo, spalle al muro.", "{p}: paga anche per {q}."],
    s: ["{p}: ordina una pizza senza niente. Nemmeno il pomodoro.", "{p}: viene a leggere lo stesso libro da due inverni."],
    o: [["{p}: ordina per otto, poi beve un caffè e basta.", "in quell'appartamento ci sono sette persone che non esistono per nessuno"], ["{p}: lascia sempre una busta sotto il piattino. {q} la prende.", "le buste sotto il piattino sono la paga di una talpa"], ["{p}: consegne ogni notte alle {h}, a un magazzino vuoto.", "quel magazzino non è vuoto: ci lavora una sala macchine clandestina"]],
    f: [["trenta persone per un compleanno, e in cucina ne sono rimaste due", 1.2], ["una rissa fra i tavoli: la cassa resta incustodita", 1.3], ["due agenti in borghese prendono un caffè che dura tutto il turno", 0.85]],
    files: [["comande.log", 1, 0, 1, "Chi ha mangiato cosa, e a che ora di notte.", "elenco"], ["conti_aperti.txt", 1, 0, 2, "Chi paga a fine mese, e chi non ha detto di quale mese.", "conti"], ["consegne_notturne.db", 2, 1, 3, "Indirizzi, citofoni, e chi viene ad aprire.", "elenco"]],
    l: [["trenta", "red", 1, 120, "dove", 60, "Manda trenta pizze", "A un sistema dei dintorni: per mezz'ora lì guarderanno tutti la porta."], ["giro", null, 1, 240, null, 120, "Offri un giro a tutti", "Chi è fuori in città a quest'ora si ricorda chi ha pagato."]],
  },
  {
    id: "pegni", name: "Il retro", blurb: "Quello che la gente ha lasciato qui dicendo che sarebbe tornata.",
    n: ["{p}: un orologio, {m}. Scade fra {n} giorni.", "{p}: una chitarra. Passa ogni settimana a vederla.", "{p}: anello, {m}.", "{p}: un modem da 14.400, quasi nuovo.", "{p}: ha riscattato la macchina fotografica."],
    s: ["{p}: ha impegnato una dentiera d'oro. Non è sua.", "{p}: vuole impegnare un'ora di tempo. Ne parla seriamente."],
    o: [["{p}: lo stesso anello, impegnato in quattro città la stessa mattina.", "gli anelli sono copie, e le ricevute servono a chiedere prestiti"], ["{p}: porta solo badge aziendali. Ne ha già lasciati {n}.", "quei badge aprono ancora le porte da cui vengono"], ["{p}: compra ogni telefono usato e non ne rivende nessuno.", "in quei telefoni ci sono ancora le rubriche dei vecchi proprietari"]],
    f: [["un lotto intero sparisce dal retro, e il personale controlla gli scaffali uno per uno", 1.25], ["un'asta improvvisata sul marciapiede svuota il negozio", 1.2], ["la polizia porta un elenco di refurtiva da confrontare", 0.85]],
    files: [["polizze_scadute.db", 2, 1, 3, "Oggetti che non torneranno a casa.", "elenco"], ["provenienza_dubbia.doc", 2, 2, 5, "Tre colonne: cosa, da chi, meglio non chiedere.", "scheda"], ["stime.xls", 1, 0, 2, "Quanto vale, quanto diciamo che vale.", "conti"]],
    l: [["riscatta", null, 1, 240, "chi", 150, "Restituisci un pegno", "Paghi tu, e a qualcuno torna a casa una cosa che contava."], ["retro", null, 2, 300, null, 500, "Guarda nel retro", "Un pezzo che non è mai stato in vetrina."]],
  },
  {
    id: "viaggi", name: "Le partenze", blurb: "Il tabellone gira le sue lettere: chi parte, chi arriva, chi ha perso la coincidenza.",
    n: ["{p}: volo delle {h}, posto {n} finestrino.", "{p}: in lista d'attesa, con {q}.", "{p}: andata e ritorno in giornata.", "{p}: bagaglio in eccesso, {m} di differenza.", "{p}: coincidenza persa, dorme in aeroporto."],
    s: ["{p}: prende un volo al mese solo per il panino di bordo.", "{p}: viaggia con un violoncello che ha un biglietto suo."],
    o: [["{p}: solo andata, contanti, nessun bagaglio.", "chi parte così non sta partendo: sta sparendo"], ["{p}: risulta a bordo di due voli alla stessa ora.", "due persone viaggiano con lo stesso passaporto"], ["{p}: scalo di {n} minuti, e il bagaglio cambia etichetta.", "la valigia non segue il passeggero: è il passeggero che segue la valigia"]],
    f: [["nebbia sulla pista: tutti in fila allo sportello, e nessuno nella sala macchine", 1.2], ["un bagaglio abbandonato fa evacuare il terminal", 1.35], ["passa una delegazione con il suo cordone di sicurezza", 0.8]],
    files: [["lista_passeggeri.db", 3, 1, 4, "Nomi, posti, pasti speciali. Un posto è pagato e sempre vuoto.", "elenco"], ["ritardi.log", 1, 0, 1, "I motivi dei ritardi. Quelli veri sono in fondo.", "tecnico"], ["miglia_dirigenti.xls", 2, 1, 3, "Chi vola dove, e con i soldi di chi.", "conti"]],
    l: [["biglietto", null, 2, 360, "chi", 200, "Regala un biglietto", "Domani qualcuno parte per un posto che ha sempre voluto vedere."], ["ritarda", "red", 3, 360, null, 0, "Ritarda tutte le partenze", "Il tabellone impazzisce. In città se ne parla, e qualcuno farà il tuo nome."], ["passaporti", "blue", 2, 360, null, 0, "Controlla i passaporti", "Una notte di controlli: chi preparava qualcosa in città troverà la porta chiusa."]],
  },
  {
    id: "porto", name: "Le banchine", blurb: "Container, bolle di carico, e gru che lavorano anche di notte.",
    n: ["Container {n}: ricambi, firma {p}.", "Container {n}: frutta, consegna alle {h}.", "{p}: camion in coda, motore acceso.", "Container {n}: elettrodomestici per {x}.", "{p}: turno alla gru, vento forte."],
    s: ["Container {n}: undicimila papere di gomma, destinatario {p}.", "{p}: ha dato un nome a ogni gru e le saluta."],
    o: [["Container {n}: vuoto, ma pesa quattro tonnellate. Firma {p}.", "un container vuoto non pesa: dentro c'è qualcosa che non è dichiarato"], ["Container {n}: fermo da un anno. {p} paga la sosta ogni mese.", "in quel container ci vive qualcuno"], ["{p}: firma l'uscita delle {h}. A quell'ora il cancello è chiuso.", "qualcuno apre il cancello di notte con la firma di un'altra persona"]],
    f: [["una gru si blocca con il carico sospeso, e tutti guardano in alto", 1.3], ["sciopero dei camion: il piazzale è un parcheggio", 1.2], ["la dogana apre i container a campione", 0.85]],
    files: [["bolle_di_carico.db", 3, 1, 4, "Pesi, sigilli, destinazioni. Un peso non torna.", "elenco"], ["container_dimenticati.txt", 1, 0, 3, "Scatole che nessuno viene a prendere.", "elenco"], ["tariffe_ufficiose.xls", 1, 2, 5, "Quanto costa non far aprire una scatola.", "conti"]],
    l: [["devia", "red", 2, 480, null, 0, "Devia un container", "Un'etichetta cambiata, e una scatola arriva a te."], ["pesa", "blue", 2, 240, null, 0, "Rifai la pesa", "Riscontri i pesi uno per uno: la dogana paga, e il posto è più tranquillo."]],
  },
  {
    id: "negozio", name: "Il magazzino", blurb: "Scaffali, resi, tessere, e un cassetto che non si apre davanti ai clienti.",
    n: ["{p}: ha ritirato l'ordine numero {n}.", "{p}: reso, scontrino perso.", "{p}: tessera nuova, primo sconto.", "{p}: in ritardo di {n} giorni sulla restituzione.", "{p}: ha chiesto quando arriva la novità."],
    s: ["{p}: noleggia lo stesso film ogni venerdì. Finisce sempre male.", "{p}: compra solo le confezioni ammaccate, per compassione."],
    o: [["{p}: quaranta cassette vergini a settimana, mai un reso.", "quelle cassette tornano in giro piene di programmi copiati"], ["{p}: tessera usata in tre negozi alla stessa ora.", "la tessera è stata clonata, e con lei l'indirizzo di casa"], ["{p}: compra {n} timer da cucina identici.", "nessuno cucina così tanto: i timer servono ad altro"]],
    f: [["arriva la novità dell'anno: la fila gira intorno all'isolato", 1.25], ["l'inventario blocca tutti in magazzino fino a tardi", 1.2], ["la catena manda un cliente misterioso, e il personale sorride troppo", 0.9]],
    files: [["novita_in_arrivo.txt", 1, 0, 2, "Cosa uscirà, e quando lo diranno.", "elenco"], ["sotto_il_banco.xls", 1, 1, 4, "La merce che si chiede sottovoce.", "conti"], ["tessere_soci.db", 2, 0, 2, "Gusti, more e indirizzi.", "elenco"]],
    l: [["more", null, 1, 180, "chi", 0, "Cancella le more", "Un ritardo dimenticato. Piccola cosa, ma chi se ne accorge sorride."], ["sottobanco", null, 1, 240, null, 300, "Compra sottobanco", "Un pezzo che non ha scontrino."]],
  },
  {
    id: "linea", name: "La linea di produzione", blurb: "Bracci, nastri, e un contapezzi che non si ferma mai.",
    n: ["{p}: turno alla pressa, {n} pezzi.", "Lotto {n}: collaudo firmato da {p}.", "{p}: manutenzione dalle {h}.", "Lotto {n}: scarto nella norma.", "{p}: formazione su macchine nuove."],
    s: ["{p}: parla con il braccio numero {n}. Il braccio rende più degli altri.", "Lotto {n}: per errore è venuto rosa. Venduto tutto."],
    o: [["Lotto {n}: collaudato da {p} in quattro secondi.", "quel lotto non l'ha collaudato nessuno, ed è già sul mercato"], ["Lotto {n}: scarti distrutti due volte. Firma {p}.", "gli scarti distrutti la seconda volta sono stati venduti la prima"], ["{p}: straordinari ogni notte, su una linea spenta.", "di notte la linea non è spenta: lavora per qualcun altro"]],
    f: [["un braccio robotico si mette a salutare, e si ferma tutto", 1.3], ["la mensa ha servito il pesce di ieri: turni dimezzati", 1.25], ["visita del consiglio di amministrazione, corridoi tirati a lucido", 0.8]],
    files: [["difetti_noti.doc", 2, 2, 5, "Noti a noi. Non a chi compra.", "verbale"], ["prototipo_scartato.cad", 4, 1, 4, "Funzionava. È per questo che l'hanno scartato.", "tecnico"], ["scarti.xls", 1, 0, 2, "Quello che si butta, e quello che si dice di buttare.", "conti"]],
    l: [["rallenta", "red", 2, 240, null, 0, "Rallenta la linea", "Un parametro fuori posto: la produzione cala, e in Borsa se ne accorgono."], ["pezzo", "red", 3, 480, null, 0, "Fai uscire un pezzo di troppo", "Il contapezzi dice cento, le scatole sono centouno. Quella in più è tua."], ["regime", "blue", 2, 240, null, 0, "Riporta la linea a regime", "Ritari le macchine: pagano bene, e il titolo respira."]],
  },
  {
    id: "codice", name: "Il deposito del codice", blurb: "Milioni di righe, tre commenti, e uno dice «non toccare».",
    n: ["{p}: {n} righe aggiunte, {n} tolte.", "{p}: corregge l'errore di {q}.", "{p}: compila dalle {h}.", "{p}: ha scritto un commento. Uno.", "{p}: revisione della versione {n}."],
    s: ["{p}: tutti i nomi delle variabili sono formaggi.", "{p}: ha scritto una funzione che augura buon compleanno a {q}."],
    o: [["{p}: una riga alle {h}, senza descrizione, in una parte che non è sua.", "quella riga apre una porta di servizio nel programma"], ["{p}: ha licenziato il controllo degli errori. Tutto passa.", "i controlli sono spenti apposta, per far passare una cosa sola"], ["{p}: scrive codice da due città nello stesso minuto.", "qualcuno usa le sue credenziali da un'altra parte del mondo"]],
    f: [["la versione nuova non parte, e tutti fissano lo stesso schermo", 1.3], ["gara di programmazione in ufficio: vince chi non dorme", 1.15], ["revisione di sicurezza con consulenti esterni", 0.8]],
    files: [["cose_da_non_toccare.txt", 1, 0, 3, "Funziona. Nessuno sa perché.", "tecnico"], ["ramo_segreto.src", 3, 2, 6, "La versione che non è ancora uscita, e forse non uscirà.", "tecnico"], ["errori_aperti.db", 2, 0, 2, "Quattromila segnalazioni, tutte urgenti.", "elenco"]],
    l: [["ramo", "red", 2, 360, null, 0, "Copia il ramo di sviluppo", "Dentro c'è sempre un errore che nessuno ha ancora chiuso: diventa un exploit."], ["riga", "red", 3, 720, "dove", 0, "Infila una riga di codice", "Chi usa questo programma ti aprirà la porta: un badge per un giorno, dove vuoi tu."], ["rileggi", "blue", 2, 240, null, 0, "Rileggi le ultime modifiche", "Una sera di pazienza e un errore in meno: il fornitore ringrazia."]],
  },
  {
    id: "pratiche", name: "Le pratiche", blurb: "Fascicoli impilati fino al soffitto. Quello che cerchi è sempre sotto.",
    n: ["{p}: pratica {n}, in attesa di firma.", "{p}: rimborso di {m}, approvato.", "{p}: chiede notizie da {n} settimane.", "{p} contro {q}: rinviata.", "{p}: manca un documento. Manca sempre."],
    s: ["{p}: assicura un cactus per {m}.", "{p}: ha fatto causa al proprio cane. Ha perso."],
    o: [["{p}: terzo incendio in tre anni, sempre il giorno dopo il rinnovo.", "gli incendi li ordina chi incassa la polizza"], ["{p}: beneficiario di {n} polizze intestate a sconosciuti.", "quelle persone non sanno di essere assicurate, né per quanto"], ["{p}: rimborso di {m} per un'auto demolita prima dell'incidente.", "l'incidente è stato scritto a tavolino"]],
    f: [["crolla uno scaffale: ventimila fogli sul pavimento", 1.25], ["il socio anziano festeggia la pensione, un'altra volta", 1.2], ["ispezione dell'ordine, tutti alla scrivania", 0.85]],
    files: [["clausole_piccole.pdf", 2, 0, 3, "Corpo quattro, grigio su grigio.", "verbale"], ["fascicolo_riservato.doc", 3, 3, 7, "Sulla copertina c'è scritto solo un numero.", "scheda"], ["parcelle.xls", 1, 1, 3, "Quanto costa un'ora di silenzio.", "conti"]],
    l: [["liquida", null, 2, 240, "chi", 0, "Liquida una pratica dimenticata", "Era in fondo al mucchio da mesi. Domani qualcuno riceve quello che aspetta."], ["riservato", "red", 3, 480, null, 0, "Copia il fascicolo senza nome", "Il ricettatore paga bene i fascicoli che hanno solo un numero."]],
  },
  {
    id: "torre", name: "La torre", blurb: "Ottanta piani, sei ascensori, e un badge diverso per ogni corridoio.",
    n: ["{p}: piano {n}, riunione alle {h}.", "{p}: badge smagnetizzato, accompagna {q}.", "{p}: ufficio spostato al piano {n}.", "{p}: posto auto {n}, contestato.", "{p}: cena di lavoro, nota spese di {m}."],
    s: ["{p}: sale a piedi ottanta piani ogni mattina. Arriva per pranzo.", "{p}: annaffia una pianta finta da sei anni."],
    o: [["{p}: badge usato al piano {n}, che non esiste.", "fra due piani ce n'è un terzo, e non è sulla pianta"], ["{p}: assente da un anno. Stipendio regolare.", "lo stipendio va a qualcuno che non ha mai lavorato qui"], ["{p}: riunione ogni giorno alle {h}, sala vuota, telefono acceso.", "da quella sala vuota qualcuno ascolta il piano di sotto"]],
    f: [["gli ascensori si fermano tutti insieme al quarantesimo piano", 1.35], ["festa aziendale con karaoke obbligatorio", 1.25], ["il consiglio è riunito in seduta segreta, e lo sanno tutti", 0.85]],
    files: [["pianta_dei_piani.cad", 3, 1, 4, "Il tredicesimo piano è disegnato a matita.", "tecnico"], ["note_spese_dirigenza.xls", 2, 1, 4, "Cene, regali, un acquario.", "conti"], ["promozioni_in_vista.doc", 1, 2, 4, "Chi sale, chi scende, chi non lo sa ancora.", "verbale"]],
    l: [["ascensori", "red", 2, 180, null, 0, "Ferma gli ascensori", "Venti minuti di gente chiusa fra un piano e l'altro. La sorveglianza ha altro a cui pensare."], ["ufficio", null, 2, 240, "chi", 0, "Assegna un ufficio con la finestra", "Una riga nella pianta dei posti, e una giornata che cambia."], ["badge", "blue", 2, 240, null, 0, "Rifai i badge di un piano", "Un lavoro noioso, pagato bene, che toglie di mezzo un po' di copie."]],
  },
  {
    id: "celle", name: "Le celle", blurb: "Chi è dentro, da quando, e chi viene a trovare chi.",
    n: ["Cella {n}: {p} riceve una visita alle {h}.", "Cella {n}: {p} lavora in biblioteca.", "{p}: turno di guardia, ala est.", "Cella {n}: trasferimento rimandato.", "{p}: colloquio con l'avvocato."],
    s: ["Cella {n}: {p} alleva un topo di nome Presidente.", "Cella {n}: {p} ha chiesto in prestito un manuale di fuga. Per ridere, dice."],
    o: [["Cella {n}: {p} ha tre visite al giorno, sempre di {q}.", "le visite portano istruzioni, e qualcuno fuori le esegue"], ["Cella {n}: {p} non risulta uscire da mesi. Il letto è freddo.", "la persona in quella cella è un'altra, pagata per starci"], ["Cella {n}: la telecamera di {p} mostra sempre la stessa ora.", "la telecamera guarda una registrazione"]],
    f: [["manca un cucchiaio in mensa: conta generale, due volte", 0.85], ["una partita in cortile finisce ai rigori, guardie comprese", 1.25], ["salta la serratura elettrica dell'ala est, e corrono tutti lì", 1.35]],
    files: [["registro_visite.db", 2, 1, 3, "Chi viene, chi non viene più.", "elenco"], ["buona_condotta.doc", 1, 1, 3, "Chi esce prima, e per merito di chi.", "verbale"], ["pianta_ala_est.cad", 3, 2, 6, "Condotti, porte, e una freccia a matita.", "tecnico"]],
    l: [["libera", "red", 3, 480, "cella", 0, "Anticipa una scarcerazione", "Una data corretta a mano. Qualcuno dorme a casa, stanotte."], ["pacco", null, 1, 240, "cella", 100, "Fai entrare un pacco", "Biscotti, un libro, un maglione. Niente lime."], ["ronde", "blue", 2, 300, null, 0, "Raddoppia le ronde in città", "Stanotte, chi preparava un colpo da queste parti troverà compagnia."]],
  },
  {
    id: "udienze", name: "Il ruolo delle udienze", blurb: "Aule, orari, rinvii. Soprattutto rinvii.",
    n: ["{p}: testimone, aula {n}, ore {h}.", "{p} contro {q}: terzo rinvio.", "{p}: multa ridotta a {m}.", "{p}: giuria popolare, posto {n}.", "{p}: deposita una memoria di {n} pagine."],
    s: ["{p}: si difende senza avvocato e perde anche i ricorsi degli altri.", "{p}: assiste a tutte le udienze. Porta i panini."],
    o: [["{p}: in giuria tre volte nello stesso mese. Sempre assoluzioni.", "quella giuria l'ha scelta chi doveva essere giudicato"], ["{p}: testimone oculare di fatti successi in due città alla stessa ora.", "è una testimonianza a noleggio"], ["{p}: fascicolo archiviato il giorno prima del reato.", "qualcuno sapeva già come sarebbe finita"]],
    f: [["un processo famoso: giornalisti ovunque, e la sicurezza al portone", 1.2], ["il giudice si è chiuso fuori dall'aula", 1.15], ["sentenza attesa in mattinata: agenti in ogni corridoio", 0.8]],
    files: [["sentenze_in_bozza.doc", 2, 2, 5, "Già scritte. Il processo è domani.", "verbale"], ["testimoni_protetti.enc", 2, 3, 8, "Nomi nuovi, città nuove.", "scheda"], ["rinvii.xls", 1, 0, 1, "Una colonna di date, tutte sbarrate.", "elenco"]],
    l: [["rinvia", "red", 2, 720, null, 0, "Fai slittare la tua udienza", "Un numero di ruolo in fondo al mucchio: il calore scende."], ["anticipa", "blue", 2, 360, null, 0, "Metti in ordine il ruolo", "Le cause giuste tornano in cima. Ti pagano, e il tuo nome gira."]],
  },
  {
    id: "centrale", name: "La centrale operativa", blurb: "Una mappa della città con le luci delle pattuglie, e una radio che non tace.",
    n: ["{p}: segnala un rumore in cantina, ore {h}.", "Pattuglia {n}: in pausa, tavola calda.", "{p}: denuncia smarrimento, un ombrello.", "Pattuglia {n}: controllo documenti, {p}.", "{p}: chiede di {q}, non risponde da ieri."],
    s: ["{p}: chiama ogni notte per dire che va tutto bene.", "Pattuglia {n}: inseguimento di un tacchino. Il tacchino ha vinto."],
    o: [["Pattuglia {n}: ferma ogni notte davanti alla stessa villa. Autista {p}.", "quella pattuglia fa la guardia a qualcuno che non ne avrebbe diritto"], ["{p}: tre denunce ritirate, sempre il giorno dopo la visita di {q}.", "qualcuno passa a convincere chi denuncia"], ["{p}: la chiamata delle {h} è stata cancellata dal nastro.", "in quella chiamata c'era il nome di un collega"]],
    f: [["falso allarme in centro: tutte le volanti dall'altra parte della città", 1.35], ["cambio della guardia, e il caffè è finito", 1.15], ["conferenza stampa del capo, divise stirate", 0.85]],
    files: [["chiamate_di_stanotte.log", 1, 0, 2, "Gatti, rumori, e una voce che riattacca.", "elenco"], ["posti_di_blocco.map", 2, 2, 5, "Dove saranno domani.", "tecnico"], ["casi_freddi.db", 3, 2, 5, "Vecchi di vent'anni. Uno è stato aperto ieri.", "scheda"]],
    l: [["altrove", "red", 2, 240, null, 0, "Manda le volanti dall'altra parte", "Una chiamata finta in periferia: per un'ora in questa città i trace vanno più piano."], ["scheda", "red", 3, 720, null, 0, "Perdi una segnalazione", "Il foglio con la tua descrizione scivola dietro lo schedario: il calore scende parecchio."], ["pattuglia", "blue", 2, 300, null, 0, "Disponi le pattuglie", "Stanotte la città è presidiata: i colpi in programma qui andranno male."]],
  },
  {
    id: "sportello", name: "Lo sportello", blurb: "Prendere il numero. Aspettare. Il numero è scaduto.",
    n: ["Numero {n}: {p}, certificato di residenza.", "Numero {n}: {p}, manca la marca da bollo.", "{p}: pratica ferma da {n} settimane.", "Numero {n}: {p}, torna domani.", "{p}: cambio d'indirizzo, documenti in ordine."],
    s: ["{p}: chiede da anni di cambiare nome in «Capitano».", "Numero {n}: {p} viene solo per l'aria condizionata."],
    o: [["{p}: dichiara un reddito di zero e tre case con vista.", "le case sono intestate a un prestanome, e i soldi no"], ["{p}: vota, paga le tasse e rinnova la patente. Per l'anagrafe non c'è più dal 2031.", "qualcuno usa la vita di una persona che non c'è più"], ["{p}: stesso timbro, stessa firma, {n} permessi in un minuto.", "quel timbro lavora da solo, e a pagamento"]],
    f: [["il distributore dei numeri li stampa tutti uguali", 1.25], ["giorno di scadenze: la fila esce dal portone", 1.2], ["arriva un ispettore del ministero con la sua valigetta", 0.8]],
    files: [["domande_respinte.db", 2, 0, 2, "Motivo: «vedi motivo precedente».", "elenco"], ["timbri_riservati.doc", 1, 2, 4, "Tre timbri che non si possono usare. Usatissimi.", "verbale"], ["condoni.xls", 2, 1, 4, "Chi ha costruito dove non si poteva.", "conti"]],
    l: [["timbra", null, 1, 180, "chi", 0, "Timbra una pratica ferma", "Tre settimane di attesa, un colpo di timbro."], ["multe", "red", 3, 720, null, 0, "Cancella le multe di una giornata", "Domani in città si brinda, e tutti si chiedono a chi."], ["ordine", "blue", 2, 240, null, 0, "Rimetti in fila l'archivio", "Trovi tre doppioni e un falso: l'ufficio paga le ore."]],
  },
  {
    id: "aule", name: "Il registro", blurb: "Voti, assenze e giustificazioni con la stessa calligrafia.",
    n: ["{p}: orale alle {h}, preparazione discreta.", "{p}: assente, giustifica {q}.", "{p}: aula {n}, lezione spostata.", "{p}: tesi consegnata alla terza proroga.", "{p}: borsa di studio, {m}."],
    s: ["{p}: iscrizione numero {n}. È qui dal secolo scorso.", "{p}: ha risposto a tutto in rima. Promozione."],
    o: [["{p}: trenta e lode in un esame che non si tiene più.", "quel voto è stato comprato"], ["{p}: tesi identica a quella di {q}, errori compresi.", "le tesi le scrive un ufficio che le vende a peso"], ["{p}: presente a lezione ogni giorno. La foto è di un'altra persona.", "a lezione ci va qualcuno al posto suo"]],
    f: [["occupazione dell'aula magna, con chitarre", 1.3], ["esami in corso, silenzio e corridoi vuoti", 1.1], ["il rettorato ha cambiato tutte le password, e le ha appese in bacheca", 1.35]],
    files: [["voti_da_correggere.xls", 1, 1, 3, "Alcuni verso l'alto.", "elenco"], ["tesi_copiate.doc", 2, 1, 3, "Tutte dalla stessa. Anche quella era copiata.", "verbale"], ["chiavi_dei_laboratori.txt", 1, 1, 4, "Aula, piano, e dove sta la chiave di scorta.", "tecnico"]],
    l: [["voto", "red", 2, 240, "chi", 0, "Cambia un voto", "Una F diventa una B. Lo hai visto fare in un film."], ["lezione", null, 1, 720, null, 0, "Segui la lezione registrata", "Due ore di un corso serale: esci sapendo qualcosa in più."], ["appello", "blue", 2, 240, null, 0, "Controlla il registro", "Le presenze tornano con le facce, e l'ateneo salda il conto."]],
  },
  {
    id: "scaffali", name: "I prestiti", blurb: "Schede ingiallite, silenzio, e qualcuno che legge sempre la stessa pagina.",
    n: ["{p}: un romanzo, da restituire fra {n} giorni.", "{p}: manuale di elettronica, prorogato.", "{p}: sala lettura, posto {n}.", "{p}: prenota quello che legge {q}.", "{p}: tre gialli e una guida di viaggio."],
    s: ["{p}: segna gli errori di stampa a matita. Ne ha trovati {n}.", "{p}: legge ad alta voce alle piante dell'atrio."],
    o: [["{p}: prende sempre lo stesso libro, dopo {q}. Pagina {n} sottolineata.", "si scrivono così: una lettera per volta, sottolineata"], ["{p}: consulta le piante della città, solo i sotterranei.", "sta cercando un punto preciso sotto una banca"], ["{p}: libri mai aperti, ma pesano meno di quando sono usciti.", "le pagine centrali non ci sono più: era un nascondiglio"]],
    f: [["una perdita d'acqua nel deposito: tutti a spostare scatole", 1.3], ["lettura di poesie nell'atrio, durata imprevedibile", 1.2], ["inventario dei fondi antichi, con guanti e lampade", 0.9]],
    files: [["libri_mai_tornati.db", 1, 0, 2, "Alcuni in ritardo di quarant'anni.", "elenco"], ["fondo_chiuso.doc", 2, 2, 5, "Titoli che non si possono chiedere.", "scheda"], ["schede_lettori.db", 2, 1, 3, "Dimmi cosa leggi.", "elenco"]],
    l: [["proroga", null, 1, 120, "chi", 0, "Allunga un prestito", "Mancavano trenta pagine alla fine. Adesso c'è tempo."], ["chiuso", null, 2, 360, null, 0, "Cerca nello scaffale chiuso", "Vecchi elenchi del telefono, vecchie mappe: indirizzi che non conoscevi."]],
  },
  {
    id: "corsia", name: "Gli appuntamenti", blurb: "Letti, turni, cartelle ai piedi del letto, e un cercapersone che suona.",
    n: ["{p}: controllo alle {h}, ambulatorio {n}.", "{p}: letto {n}, in miglioramento.", "{p}: accompagna {q} alla visita.", "{p}: esami del sangue, digiuno.", "{p}: dimissioni previste per domani."],
    s: ["{p}: singhiozzo da {n} giorni. Reparto in visita.", "{p}: chiede il gesso anche se non serve, per le firme."],
    o: [["{p}: ricovero in due ospedali. Stesso intervento, stesso giorno.", "un intervento non c'è mai stato, ma l'hanno pagato tutti e due"], ["{p}: innesto numero {n}. Il fabbricante ha chiuso prima di produrlo.", "quell'innesto viene da un'altra persona"], ["{p}: cartella vuota, stanza singola, conto saldato da {x}.", "in quella stanza non si cura nessuno: si nasconde qualcuno"]],
    f: [["suonano tutti i cercapersone insieme, e nessuno sa perché", 1.35], ["un parto al quarto piano, e un reparto intero in corridoio", 1.2], ["ispezione sanitaria, camici nuovi", 0.85]],
    files: [["lista_d_attesa.db", 2, 0, 2, "Chi aspetta, e chi non aspetta.", "elenco"], ["innesti_ritirati.doc", 3, 2, 6, "Modelli da togliere subito. Ne hanno tolti la metà.", "verbale"], ["turni_di_guardia.xls", 1, 0, 1, "Chi non dorme, questa settimana.", "turni"]],
    l: [["visita", null, 2, 240, "chi", 0, "Anticipa una visita", "Da primavera a domani mattina. In agenda c'è già."], ["cercapersone", "red", 1, 180, null, 0, "Fai suonare i cercapersone", "Venti minuti in cui corrono tutti, e nessuno guarda gli schermi."], ["cartelle", "blue", 2, 240, null, 0, "Rimetti in ordine le cartelle", "Un'allergia segnata al posto giusto. L'ospedale paga, e ne va fiero."]],
  },
  {
    id: "ricette", name: "Le ricette", blurb: "Cassetti alti fino al soffitto, e una calligrafia che solo qui sanno leggere.",
    n: ["{p}: sciroppo per la tosse, ricetta regolare.", "{p}: gocce per dormire, terza confezione.", "{p}: ritira anche per {q}.", "{p}: vitamine, paga {m}.", "{p}: cerotti, turno delle {h}."],
    s: ["{p}: compra caramelle balsamiche a chili. Le regala ai piccioni.", "{p}: chiede ogni giorno qualcosa contro il lunedì."],
    o: [["{p}: la stessa ricetta in {n} farmacie, stesso giorno.", "quelle scatole si rivendono sciolte dietro la stazione"], ["{p}: ricetta firmata da chi ha chiuso lo studio anni fa.", "il blocco delle ricette è stato rubato, e scrive ancora"], ["{p}: solo solventi, mai una medicina.", "in quella cucina non si cucina"]],
    f: [["finito il caffè sintetico in tutta la città: fila e proteste", 1.2], ["un frigorifero si guasta, e si salva quel che si può", 1.25], ["i gas anestetici escono dalla cella sbagliata: tutti fuori", 1.35]],
    files: [["scorte.xls", 1, 0, 2, "Quello che c'è, quello che manca, quello che manca e non si dice.", "conti"], ["ricette_sospette.db", 2, 1, 4, "Tutte con la stessa penna.", "scheda"], ["turni_notturni.txt", 1, 0, 1, "Suonare e aspettare.", "turni"]],
    l: [["ricetta", null, 1, 180, "chi", 60, "Paga una ricetta", "Era cara, e la fila la conosce tutta la strada."], ["scorta", null, 2, 360, null, 90, "Prendi qualcosa per restare in piedi", "Caffè da laboratorio: per mezz'ora la tua CPU lavora come te, troppo."]],
  },
  {
    id: "regia", name: "La regia", blurb: "Venti schermi, una luce rossa, e tre secondi di ritardo sulla diretta.",
    n: ["{p}: in scaletta alle {h}, intervista.", "{p}: chiama in trasmissione, linea {n}.", "{p}: dedica una canzone a {q}.", "{p}: previsioni del tempo, giacca nuova.", "{p}: monta il servizio della sera."],
    s: ["{p}: chiede sempre la stessa canzone, poi piange e ringrazia.", "{p}: ha annunciato la fine del mondo per le {h}. Era il titolo di un film."],
    o: [["{p}: spot da un secondo, fra due programmi. Lo paga {x}.", "quello spot non si vede: si sente dopo, quando compri"], ["{p}: telefona da casa in diretta. La linea parte da questo palazzo.", "il pubblico in linea è finto, e ha un copione"], ["{p}: legge ogni notte una lista di numeri alle {h}.", "quei numeri sono ordini per qualcuno che ascolta"]],
    f: [["va in onda per sbaglio la prova generale, bestemmie comprese", 1.3], ["diretta fiume: la regia non stacca gli occhi dagli schermi", 1.2], ["visita dello sponsor, tutti sorridono", 0.85]],
    files: [["scaletta.txt", 1, 0, 1, "Minuto per minuto, più un buco di quaranta secondi.", "elenco"], ["fuori_onda.wav", 4, 1, 5, "Quello che si dice quando la luce rossa è spenta.", "verbale"], ["ascolti_veri.xls", 1, 2, 4, "Non quelli che danno agli sponsor.", "conti"]],
    l: [["interrompi", "red", 3, 1440, "scelta", 0, "Interrompi la trasmissione", "Quaranta secondi tutti tuoi, su tutti gli schermi della città. Scegli che cosa dire."], ["dedica", null, 1, 180, "chi", 0, "Dedica una canzone", "La senti anche tu, dalla finestra di qualcuno."], ["segnale", "blue", 2, 300, null, 0, "Proteggi il segnale", "Una firma sulla portante: per un po' nessuno si infila."]],
  },
  {
    id: "bozze", name: "La prima pagina", blurb: "Titoli da scegliere, caffè freddo, e una rotativa che parte fra poco.",
    n: ["{p}: pezzo di {n} righe, in consegna.", "{p}: smentita di {q}, pagina interna.", "{p}: verifica la notizia delle {h}.", "{p}: necrologio, corretto due volte.", "{p}: oroscopo, scritto a caso."],
    s: ["{p}: manda una lettera al giorno contro i cruciverba.", "{p}: ha scritto una recensione entusiasta di una panchina."],
    o: [["{p}: articolo pronto su un incendio. L'incendio non c'è ancora.", "chi l'ha scritto sapeva già l'indirizzo"], ["{p}: ogni elogio di {x} vale {m}, voce «consulenza».", "gli articoli su quell'azienda li paga l'azienda"], ["{p}: fonte anonima di sei inchieste. È anche chi le firma.", "la fonte non esiste: le notizie sono inventate"]],
    f: [["una notizia enorme, e nessuno trova la foto", 1.25], ["la rotativa si inceppa: tutti giù in tipografia", 1.3], ["l'editore passa a salutare. Non passa mai.", 0.85]],
    files: [["pezzi_non_pubblicati.doc", 2, 1, 5, "Belli. Troppo.", "verbale"], ["fonti.enc", 1, 3, 7, "Nomi, numeri, e cosa temono.", "scheda"], ["lettere_al_direttore.txt", 1, 0, 1, "Quasi tutte sulle panchine.", "lettera"]],
    l: [["titolo", null, 3, 480, "scelta", 0, "Cambia un titolo", "Una parola diversa in prima pagina: la reputazione di qualcuno sale, o scende."], ["trafiletto", null, 2, 720, null, 0, "Fai uscire un trafiletto su di te", "Dieci righe, nessun nome. Chi deve capire capisce."]],
  },
  {
    id: "quadro", name: "Il quadro elettrico", blurb: "Interruttori grandi come porte, e una mappa della città fatta di lampadine.",
    n: ["Quartiere {n}: carico regolare, turno di {p}.", "{p}: allaccio nuovo, piano {n}.", "Quartiere {n}: guasto riparato alle {h}.", "{p}: bolletta contestata, {m}.", "{p}: lettura del contatore, tutto in ordine."],
    s: ["{p}: tiene accese le luci di Natale dal 2034.", "Quartiere {n}: il calo delle {h} è quando finisce la telenovela."],
    o: [["{p}: monolocale, consuma come un ospedale.", "in quel monolocale c'è una sala macchine"], ["Quartiere {n}: contatore fermo, finestre accese. Firma {p}.", "un intero palazzo è attaccato al cavo di qualcun altro"], ["{p}: chiede la pianta dei cavi sotto {x}.", "qualcuno sta preparando un blackout su misura"]],
    f: [["un picco improvviso: tutte le mani sulle leve", 1.3], ["un gatto nella cabina numero nove, trattative in corso", 1.2], ["prova generale d'emergenza, con le tute", 0.8]],
    files: [["mappa_dei_carichi.dat", 3, 1, 4, "Chi consuma, dove, e quando dorme.", "tecnico"], ["distacchi_programmati.txt", 1, 0, 3, "I quartieri che restano al buio per primi. Sempre gli stessi.", "elenco"], ["incidente_minore.doc", 2, 3, 6, "La parola «minore» è stata aggiunta dopo.", "verbale"]],
    l: [["buio", "red", 3, 360, null, 0, "Togli la luce al quartiere", "Mezz'ora di buio in città: i sistemi guardano molto meno, e dalle finestre si vede."], ["bolletta", null, 1, 240, "chi", 0, "Correggi una bolletta", "Uno zero di troppo, tolto."], ["carico", "blue", 2, 300, null, 0, "Bilancia i carichi", "Una sera a girare manopole: la città non se ne accorge, ed è questo il bello."]],
  },
  {
    id: "pompe", name: "Le pompe", blurb: "Acqua, pressione, valvole. E, da qualche anno, anche il cielo.",
    n: ["Valvola {n}: pressione regolare, firma {p}.", "{p}: perdita in cantina, squadra alle {h}.", "Zona {n}: lavaggio dei filtri.", "{p}: contatore nuovo.", "Zona {n}: analisi nella norma."],
    s: ["{p}: chiede se si può avere acqua frizzante dal rubinetto.", "Zona {n}: anatra nel serbatoio. Anatra promossa a mascotte."],
    o: [["Zona {n}: analisi copiate da quelle del mese scorso. Firma {p}.", "l'acqua di quella zona non la controlla più nessuno"], ["{p}: piscina olimpionica, bolletta da {m}.", "quell'acqua non riempie una piscina: raffredda qualcosa"], ["Valvola {n}: aperta ogni notte alle {h} da {p}.", "da quella valvola passa qualcuno, non qualcosa"]],
    f: [["si rompe una tubatura: stivali per tutti", 1.3], ["l'acqua esce viola, innocua, inspiegata", 1.2], ["campionamento straordinario, con tecnici ovunque", 0.85]],
    files: [["analisi_acqua.xls", 1, 1, 3, "Tutto nella norma. La norma è cambiata a marzo.", "tecnico"], ["gallerie.map", 3, 1, 5, "Sotto la città ce n'è un'altra.", "tecnico"], ["proteste.txt", 1, 0, 1, "Sa di ferro. Sa di cloro. Sa di qualcosa.", "lettera"]],
    l: [["cielo", null, 3, 1440, "scelta", 0, "Cambia il tempo", "Il generatore di nuvole è qui sotto. Per un giorno, sulla città, il cielo che vuoi tu."], ["allaga", "red", 2, 240, "dove", 0, "Allaga una strada", "Davanti a un sistema dei dintorni: per mezz'ora saranno tutti fuori con le scope."], ["filtri", "blue", 2, 300, null, 0, "Rifai le analisi", "Quelle vere, stavolta. La città paga, e beve meglio."]],
  },
  {
    id: "semafori", name: "I semafori", blurb: "Una parete di incroci in miniatura. Chi sta qui decide chi arriva in tempo.",
    n: ["Incrocio {n}: verde di quaranta secondi.", "{p}: taxi fermo in doppia fila, ore {h}.", "Incrocio {n}: lampeggiante, squadra di {p}.", "{p}: multa, corsia riservata.", "Linea {n}: ritardo di quattro minuti."],
    s: ["{p}: chiede un semaforo solo per le oche.", "Incrocio {n}: qualcuno ha messo un cappello al semaforo. Sta bene."],
    o: [["Incrocio {n}: diventa verde solo per la targa di {p}.", "qualcuno ha comprato tutti i verdi della città"], ["Incrocio {n}: telecamera girata verso una finestra. L'ha girata {p}.", "la telecamera del traffico sorveglia una persona"], ["{p}: percorre ogni notte lo stesso anello, senza fermarsi mai.", "quel furgone è un'antenna: intercetta le case intorno"]],
    f: [["tutti i semafori verdi insieme: suoni, insulti, telefonate", 1.35], ["corteo in centro, percorso deviato", 1.2], ["passa un convoglio scortato, ogni incrocio sotto controllo", 0.8]],
    files: [["onda_verde.cfg", 1, 1, 3, "Il percorso che va sempre liscio.", "tecnico"], ["telecamere_incroci.db", 2, 1, 4, "Angolo, altezza, e cosa si vede dietro le tende.", "elenco"], ["multe_annullate.xls", 1, 1, 4, "Sempre le stesse targhe.", "conti"]],
    l: [["ingorgo", "red", 2, 180, "dove", 0, "Crea un ingorgo", "Davanti a un sistema dei dintorni: chi doveva arrivare arriverà tardi."], ["ondaverde", "red", 2, 360, null, 0, "Onda verde fino a casa", "Per un'ora i trace contro di te trovano tutti i rossi."], ["soccorsi", "blue", 2, 240, null, 0, "Libera la strada ai soccorsi", "Tre minuti guadagnati. Qualcuno, stasera, ti deve la vita e non lo sa."]],
  },
  {
    id: "tabulati", name: "I tabulati", blurb: "Chi ha chiamato chi, a che ora, per quanto. Non cosa si sono detti. Quasi mai.",
    n: ["{p}: chiama {q}, {n} minuti.", "{p}: segreteria piena.", "{p}: interurbana alle {h}, {m}.", "{p}: numero cambiato, secondo quest'anno.", "{p}: chiama l'ora esatta."],
    s: ["{p}: chiama casa sua e si lascia messaggi gentili.", "{p}: {n} minuti di silenzio con {q}, ogni domenica. Si vogliono bene."],
    o: [["{p}: chiama {q}, poi {x}, poi di nuovo {q}. Ogni volta prima di un furto.", "è il centralino di una banda"], ["{p}: la linea risulta staccata, e fa {n} chiamate a notte.", "qualcuno si è attaccato alla sua linea"], ["{p}: ogni telefonata dura un secondo in più di quanto parla.", "c'è una terza persona in ascolto"]],
    f: [["cade una centrale di quartiere: tutti giù nei pozzetti", 1.3], ["chiamano tutti insieme per votare un concorso alla televisione", 1.2], ["la magistratura chiede i tabulati, di persona", 0.85]],
    files: [["numeri_riservati.db", 2, 2, 6, "Chi non vuole essere in elenco. Ecco l'elenco.", "elenco"], ["intercettazioni_autorizzate.doc", 2, 2, 5, "Sei autorizzate. Le linee sono quaranta.", "scheda"], ["reclami_linea.txt", 1, 0, 1, "«Sento delle voci.» È un telefono.", "lettera"]],
    l: [["ascolta", null, 2, 240, "chi", 0, "Guarda chi chiama", "Un nome porta a un altro: conosci qualcuno di nuovo, e sai già come presentarti."], ["dirotta", "red", 2, 360, null, 0, "Dirotta una linea", "La tua passa da tre città in più: per un'ora i trace corrono più piano."], ["rintraccia", "blue", 2, 360, null, 0, "Rintraccia le chiamate strane", "Chi telefona prima dei colpi, di solito, i colpi li fa: vieni a sapere di uno."]],
  },
  {
    id: "cassette", name: "Le cassette di sicurezza", blurb: "Due chiavi, una stanza senza finestre, e segreti in ordine numerico.",
    n: ["Cassetta {n}: {p}, apertura alle {h}.", "{p}: versamento di {m}.", "{p}: fido richiesto, in valutazione.", "Cassetta {n}: canone pagato da {p}.", "{p}: libretto smarrito, duplicato."],
    s: ["Cassetta {n}: {p} ci tiene un panino. Lo cambia ogni settimana.", "{p}: versa ogni giorno una moneta sola, e chiede la ricevuta."],
    o: [["Cassetta {n}: aperta da {p} alle {h}, a banca chiusa.", "qualcuno ha la terza chiave"], ["{p}: conto aperto ieri, già {m}, domani chiuso.", "su quel conto i soldi non si fermano: passano"], ["{p}: garante di {n} prestiti. Reddito: zero.", "quei prestiti non li restituirà nessuno, e in banca lo sanno"]],
    f: [["la porta del caveau si è chiusa con dentro il vicedirettore", 1.35], ["giorno di paga: sportelli pieni fino a sera", 1.2], ["arrivano i revisori con le loro calcolatrici", 0.8]],
    files: [["clienti_speciali.enc", 2, 3, 7, "Solo iniziali e cifre lunghe.", "scheda"], ["fidi_negati.xls", 1, 1, 3, "Accanto a ogni no, il motivo. Accanto a qualcuno, il motivo vero.", "conti"], ["seconda_chiave.txt", 1, 2, 5, "Chi la tiene, e dove la dimentica.", "tecnico"]],
    l: [["cassetta", "red", 3, 720, "scelta", 0, "Apri una cassetta", "Ne puoi aprire una sola prima che se ne accorgano. Scegli il numero."], ["fido", null, 2, 240, "chi", 0, "Concedi un fido", "Un sì al posto di un no. C'è chi ci apre un negozio."], ["riscontro", "blue", 2, 240, null, 0, "Fai il riscontro delle chiavi", "Ogni chiave al suo gancio: la direzione paga, e respira."]],
  },
  {
    id: "borsa", name: "Il tabellone", blurb: "Numeri verdi, numeri rossi, e gente che urla in un telefono.",
    n: ["{p}: compra {n} titoli di {x}.", "{p}: vende tutto alle {h}.", "{p}: perde {m} e offre da bere.", "{p}: ordine annullato, dito scivolato.", "{p}: segue i consigli di {q}."],
    s: ["{p}: sceglie i titoli lanciando una freccetta. È in attivo.", "{p}: vende solo quando piove."],
    o: [["{p}: compra {x} ogni volta il giorno prima della notizia.", "le notizie le riceve prima dei giornali, e da dentro"], ["{p} e {q}: si vendono lo stesso titolo avanti e indietro, {n} volte.", "quegli scambi sono finti, servono a far salire il prezzo"], ["{p}: ordine eseguito prima di essere inviato.", "un programma legge gli ordini degli altri e li anticipa"]],
    f: [["il tabellone si blocca su un numero assurdo", 1.3], ["crollo improvviso: nessuno guarda altro", 1.25], ["la vigilanza in sala, taccuino aperto", 0.8]],
    files: [["ordini_sospetti.db", 2, 2, 6, "Troppo fortunati.", "scheda"], ["voci_di_corridoio.txt", 1, 0, 3, "Metà false. Quale metà, costa extra.", "lettera"], ["chiusure.xls", 1, 0, 1, "Un anno di numeri in fondo alla pagina.", "conti"]],
    l: [["prezzo", "red", 3, 480, "scelta", 0, "Fai lampeggiare un prezzo sbagliato", "Trenta secondi di numeri inventati: qualcuno ci crede, e il prezzo si muove davvero."], ["vigila", "blue", 2, 300, null, 0, "Fermati a guardare gli scambi", "Un pomeriggio di attenzione, e una segnalazione ben pagata."]],
  },
  {
    id: "radar", name: "Lo schermo", blurb: "Un cerchio verde, una linea che gira, e il desiderio che non appaia niente.",
    n: ["Eco {n}: volo di linea, identificato.", "{p}: turno allo schermo fino alle {h}.", "Eco {n}: stormo di oche.", "{p}: prova del telefono rosso.", "Settore {n}: nessun contatto."],
    s: ["{p}: gioca a tris con il calcolatore. Pareggiano sempre.", "Eco {n}: slitta trainata da renne. Annotazione del 24 dicembre, firma {p}."],
    o: [["Eco {n}: cancellata a mano da {p}.", "qualcosa è passato davvero, e qualcuno non vuole che si sappia"], ["Settore {n}: spento ogni notte alle {h} per manutenzione. Firma {p}.", "in quei minuti, da quel settore, entra un aereo"], ["{p}: codice di lancio provato {n} volte. In orario di riposo.", "non era una prova"]],
    f: [["un'eco enorme sullo schermo: era la luna", 1.35], ["il calcolatore chiede se qualcuno vuole giocare", 1.25], ["esercitazione vera, facce vere", 0.75]],
    files: [["falsi_allarmi.doc", 2, 2, 5, "Sono troppi. Uno non era falso.", "verbale"], ["codici_di_ieri.txt", 1, 3, 6, "Scaduti. Tranne uno.", "tecnico"], ["menu_bunker.xls", 1, 0, 1, "Fagioli, fino al 2061.", "turni"]],
    l: [["eco", "red", 3, 1440, null, 0, "Fai comparire un'eco", "Un puntino che non esiste: per venti minuti tutta la regione guarda il cielo."], ["verifica", "blue", 2, 300, null, 0, "Verifica un'eco", "Un controllo in più, e una notte tranquilla per tutti."]],
  },
  {
    id: "esperimenti", name: "Gli esperimenti", blurb: "Vetri, fumo, e un cartello: «Giorni dall'ultimo incidente». Il numero è basso.",
    n: ["Prova {n}: in corso, segue {p}.", "{p}: coltura alle {h}, non aprire il frigorifero.", "Prova {n}: esito incerto.", "{p}: chiede altri {m} di fondi.", "{p}: turno al microscopio."],
    s: ["Prova {n}: il fungo ha cominciato a rispondere. {p} gli dà del lei.", "{p}: pranza sempre con la stessa cavia. Si guardano."],
    o: [["Prova {n}: riuscita. Registrata come fallita da {p}.", "la scoperta è già in vendita altrove"], ["Prova {n}: volontari firmati tutti con la stessa grafia. Segue {p}.", "quei volontari non hanno mai firmato niente"], ["Prova {n}: chiusa da un anno. {p} ci va ogni notte.", "l'esperimento continua, e nessuno l'ha autorizzato"]],
    f: [["qualcosa è scappato da una gabbia, e non dicono cosa", 1.35], ["fumo colorato al terzo piano: tutti a guardare", 1.25], ["commissione etica in visita, porte chiuse a chiave", 0.8]],
    files: [["quaderno_di_laboratorio.doc", 2, 1, 5, "L'ultima pagina è scritta in fretta.", "diario"], ["campioni.db", 2, 2, 5, "Uno risulta in prestito. A chi, non c'è scritto.", "elenco"], ["effetti_collaterali.txt", 1, 1, 4, "Elenco parziale, edizione ampliata.", "scheda"]],
    l: [["campione", "red", 3, 480, null, 0, "Porta via un campione", "In una scatola del pranzo. Qualche volta è un pezzo raro, qualche volta suona l'allarme."], ["parametro", null, 2, 360, null, 0, "Cambia un parametro", "Una virgola spostata. Può essere una scoperta, può essere un'evacuazione."], ["sospendi", "blue", 2, 300, null, 0, "Sospendi una prova pericolosa", "Una firma che nessuno voleva mettere. Il laboratorio, dopo, ringrazia."]],
  },
  {
    id: "macchine", name: "La sala macchine", blurb: "Armadi neri, aria gelata, e un'etichetta scritta a mano: «Non spegnere MAI».",
    n: ["Armadio {n}: temperatura regolare.", "{p}: sostituisce un disco alle {h}.", "Armadio {n}: copia notturna completata.", "{p}: accesso registrato, badge di {q}.", "Armadio {n}: ventola rumorosa."],
    s: ["Armadio {n}: ha un nome, Ermenegilda. L'ha scelto {p}.", "{p}: ci tiene in fresco le bibite."],
    o: [["Armadio {n}: non risulta comprato da nessuno. Lo accende {p}.", "quell'armadio è di qualcun altro, e copia tutto quello che passa"], ["Armadio {n}: ventiquattr'ore di lavoro, nessun programma in elenco. Turno di {p}.", "la macchina lavora di nascosto per qualcuno di fuori"], ["{p}: entra alle {h}. Il badge risulta restituito l'anno scorso.", "un badge morto apre ancora questa porta"]],
    f: [["il condizionatore si ferma, e aprono tutte le porte", 1.35], ["un cavo staccato per sbaglio, e trenta candidati a rimetterlo", 1.25], ["trasloco di un armadio, con testimoni", 0.9]],
    files: [["etichette_cavi.txt", 1, 0, 2, "Il cavo rosso. L'altro rosso.", "tecnico"], ["accessi_sala.log", 1, 1, 4, "Badge, orari, e un nome che non lavora più qui.", "elenco"], ["copia_di_riserva.bak", 5, 2, 6, "La copia della copia. Nessuno ha mai provato a ripristinarla.", "tecnico"]],
    l: [["cavo", "red", 1, 120, "scelta", 0, "Stacca un cavo", "Tre cavi rossi. Uno è quello del monitor. Scegli bene."], ["copia", "blue", 2, 300, null, 0, "Prova la copia di riserva", "Funzionava davvero. Sono sorpresi, e ti pagano."]],
  },
];
export const deptById = new Map(DEPTS.map((d) => [d.id, d]));

/** Che posto è: dal tipo di sistema e da quello che ci si fa. */
const WHERE: [DeptId, string | null, RegExp][] = [
  ["macchine", null, /rete interna/],
  ["casino", "shop", /casin/], ["hotel", "shop", /hotel|albergo/], ["bancone", "shop", /pizzeria|noodle|\bbar\b|locale|karaoke/], ["pegni", null, /pegni|aste/],
  ["viaggi", null, /viaggi|aeroporto|aereo/], ["porto", null, /porto|logistica|import-export/], ["negozio", "shop", /./],
  ["quadro", null, /elettrica|nucleare|diga|energia|arricchimento/], ["pompe", null, /acquedotto|clima/], ["semafori", "util", /./],
  ["codice", null, /software|intelligenza artificiale|intrattenimento|freelance|ricordi/], ["pratiche", "corp", /assicurazioni|legale|sicurezza/],
  ["linea", "corp", /robotica|cibernetica|nanotec|microchip|armamenti|aerospazio|minerari|replicanti|bioingegneria|alimentare|orbital|biotecnologie/], ["torre", "corp", /./],
  ["celle", "law", /carcere/], ["udienze", "law", /tribunale/], ["centrale", "law", /./], ["sportello", "gov", /./], ["scaffali", "edu", /biblioteca/], ["aule", "edu", /./],
  ["ricette", "med", /farmacia/], ["corsia", "med", /./], ["regia", "news", /televisione|radio/], ["bozze", "news", /./], ["tabulati", "telco", /./],
  ["borsa", "bank", /borsa/], ["cassette", "bank", /./], ["radar", "mil", /./], ["esperimenti", "lab", /./],
];
export function deptOf(n: { kind: string; sub?: string | null }): Dept | null {
  const sub = (n.sub ?? "").toLowerCase();
  const hit = WHERE.find(([, kind, re]) => (!kind || kind === n.kind) && (re.source === "." || re.test(sub)));
  return hit && n.kind !== "home" && n.kind !== "relay" ? deptById.get(hit[0])! : null;
}
