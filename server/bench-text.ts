// Le parole del banco: chi porta che cosa e perché, i segni che si vedono con la lente, quello che si trova dentro, i mercatini.
// Tutto senza genere: chi scrive può essere chiunque. {m} apparecchio, {d} dati da salvare, {s} colore, {k} modifica.
import type { Eff } from "./block-text.ts";
import type { Fault, JobKind, ModelId, PartKind } from "../shared/bench.ts";

export const ASK: Record<JobKind, string[]> = {
  ripara: [
    "«{m}». Ha smesso di funzionare il giorno in cui ho detto che non si rompeva mai.", "È «{m}». Era in cantina da vent'anni, e adesso mi manca.", "Mi dicono che costa meno ricomprarlo. Non è quello il punto.", "Ho provato a scuoterlo. Poi ho provato a scuoterlo più forte.",
    "Lo so, ha i suoi anni. Anch'io, e mi alzo lo stesso tutte le mattine.", "Funzionava benissimo finché non l'ha «aggiustato» mio cugino.", "È caduto. Da fermo, giuro.", "Domenica viene gente e senza «{m}» la casa è troppo silenziosa.",
    "L'ho aperto, ho visto che cosa c'era dentro e l'ho richiuso con molto rispetto.", "In negozio hanno riso. Tu non ridere.", "Me l'ha lasciato una persona che non c'è più. Vorrei solo riaccenderlo.", "Fa un odore strano. Non cattivo: strano.",
    "Ha funzionato per trent'anni e si è fermato ieri, alle quattro e dieci.", "Ci ho versato sopra del tè. Pochissimo. Una tazza.",
  ],
  dati: [
    "Dentro c'è {d}. Del resto non m'importa: mi basta quello.", "Non serve che torni bello. Serve che mi ridia {d}.", "C'è {d}, e nessuna copia. Lo so, lo so.", "Se riesci a salvare {d}, te ne sarò riconoscente per un pezzo. Se guardi, preferisco non saperlo.",
    "Ho rimandato per anni. Poi ho pensato a {d}, e adesso sono qui, con questo sotto il braccio.", "Mi hanno detto che è tutto perso: {d} compreso. Vorrei sentirlo da qualcun altro.",
  ],
  stima: [
    "Non lo riparare. Dimmi solo che cos'ha, poi ci penso io.", "Voglio imparare. Tu trova il pezzo rotto, io lo cambio.", "Mi hanno chiesto una cifra assurda. Prima di pagare vorrei sapere se è vero.", "Ho scommesso una cena sul guasto. Mi serve qualcuno che non c'entra.",
    "Vale la pena aggiustarlo? Basta che mi indichi il colpevole.", "Per l'assicurazione serve una diagnosi scritta. Una riga, anche brutta.",
  ],
  rifai: [
    "Riparalo, ma lo vorrei di un altro colore: {s}. E con questo: {k}.", "È un regalo. Deve funzionare, essere {s} e avere una cosa in più: {k}.", "Me lo ricordo {s}. Forse non lo è mai stato. Fallo diventare vero, e aggiungi: {k}.", "Devo riconoscerlo fra altri dieci uguali: {s}, per favore. E già che è aperto: {k}.",
    "Per il mio compleanno mi regalo «{m}», {s}, con una modifica: {k}.",
  ],
};
/** Quello che direbbe solo chi ha proprio quell'apparecchio. */
export const ASK_OWN: Record<ModelId, [string, string]> = {
  rondine: ["La portavo in spiaggia. Dentro c'è ancora della sabbia, e va bene così.", "Prendeva una stazione che non esiste più. Vorrei controllare di persona."],
  passeggio: ["Ho ancora la cassetta dentro. È quella che mi avevi registrato tu? No, scusa, era qualcun altro.", "La seconda presa funziona ancora. È la prima volta che mi serve."],
  girasole: ["Mia nonna ci ballava in cucina. Piano, per via del tappeto.", "Ho un disco solo, ma lo voglio sentire bene."],
  polimonda: ["Il suono che cerco era fra la terza e la quarta manopola. Poi si è spento.", "Una sera l'ho lasciato acceso e ha suonato da solo. Riparalo, ma quello lascialo."],
  tamburo: ["Il vicino dice che da quando è rotto dorme benissimo. Motivo in più.", "Abbiamo una serata fra tre giorni e il batterista è lui."],
  cubo: ["Ci guardavamo la partita in nove, su nove pollici. Uno a testa.", "L'antenna è un attaccapanni. L'attaccapanni originale, intendo."],
  occhio: ["C'è dentro il compleanno. Non dico di chi: lo vedrai.", "Volevo filmare la neve. Ha nevicato, e questa no."],
  lampo: ["Ho ancora tre pose. Non ne fanno più: ogni foto deve valere.", "Vorrei fotografare una persona e darle la foto subito, prima che cambi idea."],
  nastroteca: ["C'è una cassetta incastrata dentro. Non è mia, ed è un po' che ci penso.", "Lampeggia le 12:00. Quella è l'unica cosa che non voglio aggiustata."],
  astro: ["Il mio record era 8.420. Nessuno mi crede.", "Con mio fratello non ci parliamo. Però a questo ci giocherebbe."],
  tascabile: ["Ci ho finito un livello dentro una lavatrice. Lunga storia, ma ha a che fare con il guasto.", "È stato sul fondo di uno zaino per tre traslochi."],
  robi: ["Camminava sempre verso la finestra. Mai capito perché.", "Mia figlia dice che ha sonno. Io credo di più alle pile."],
  cabina: ["L'ho presa quando hanno chiuso la sala. Le tre lettere in cima sono le mie. Forse.", "Non ho il mobile, non ho lo schermo, non ho i gettoni. Ma ho lei."],
  libra: ["C'è un romanzo, lì dentro. Diciassette capitoli su diciotto.", "Mi ha insegnato a scrivere «vai a 10». Il resto l'ho capito dopo."],
  valigia: ["La uso ancora per lavoro. Non fare quella faccia.", "Con questo ho fatto cadere un armadio. L'armadio non si è più ripreso."],
  aghi: ["Il condominio ha firmato una petizione. A favore.", "Stampa ancora in tre copie. Ditemi chi altro lo fa."],
  conto: ["Ci ho fatto i conti di tutta la bottega, e tornavano sempre.", "Mi serve per una cosa seria: dividere il conto del ristorante."],
  bigrigio: ["Quando squilla so che è una cosa importante. O mia zia.", "Ci ho fatto la telefonata più lunga della mia vita. Quattro parole."],
  eco: ["C'è una voce, lì dentro, che vorrei risentire una volta.", "Dice che ho undici messaggi. Lo dice da sei anni."],
  bip: ["Il numero che mi cercava sempre era uno solo. Lo ricordo, ma vorrei vederlo scritto.", "Al lavoro dicono che è superato. Però suona, e io arrivo."],
  mattone: ["La gente rideva. Poi è mancata la corrente, e telefonavo solo io.", "Lo tengo in macchina, per sicurezza. Pesa come una sicurezza."],
  mezzanotte: ["Il tasto grande ha la forma del mio pollice.", "Si è fermata sulle 6:41. Da allora arrivo sempre in ritardo di un minuto."],
  ticchio: ["Era del laboratorio dove ha lavorato mia madre. Voglio sentirlo ticchettare piano.", "Lo porto in montagna. I sassi raccontano parecchio."],
  tostino: ["Il pane di stamattina è finito sul lampadario. È ancora lì.", "Tosta una fetta sola, e in casa siamo in due. Capisci il problema."],
};

/** Che cosa si vede con la lente. */
export const SIGN: Record<Fault, Partial<Record<PartKind, string>> & { tutti: string }> = {
  aperto: { tutti: "Una crepa sottile attraversa il pezzo.", cinghia: "La cinghia è in due pezzi.", fusibile: "Il filo dentro il vetro non c'è più.", lampada: "Il filamento è spezzato, e il vetro è fumé.", resistenza: "Le fasce di colore sono diventate tutte marroni.", ingranaggio: "Mancano due denti, vicini.", motore: "Un filo dell'avvolgimento è staccato.", altoparlante: "Il filo della bobina penzola.", tasti: "Sotto un tasto la pista è consumata.", quarzo: "La scatolina è ammaccata." , interruttore: "La linguetta è spezzata.", valvola: "Il vetro ha perso l'argento: è entrata l'aria." },
  corto: { tutti: "Una macchia nera, e un odore che si ricorda.", elettro: "Scoppiato: la carta è uscita dal fondo.", diodo: "Un puntino bruciato, proprio nel mezzo.", regolatore: "Il fianco è diventato blu." },
  stanco: { tutti: "Ha un'aria consumata: i bordi sono scuriti.", elettro: "La testa è gonfia come un panino.", cinghia: "La cinghia è lucida e lenta.", pila: "Le molle sono schiacciate.", altoparlante: "Il cono ha uno strappo.", valvola: "Il bagliore è debole, quasi viola.", motore: "Le spazzole sono finite.", schermo: "Ci sono righe che non si accendono.", tubo: "Il centro dello schermo è bruciato." },
  ossido: { tutti: "Una crosta verde sui contatti.", testina: "La testina è marrone di polvere di nastro.", pot: "La pista della manopola è nera.", sensore: "Un velo di muffa, a ragnatela.", variabile: "Fra le lamelle c'è polvere vecchia.", tasti: "Sotto i tasti ci sono briciole. Tante." },
  starato: { tutti: "La vite di regolazione non è dove dovrebbe.", testina: "La testina è storta di un niente.", ingranaggio: "Un dente avanti rispetto al segno.", tubo: "Il collare di deflessione è ruotato.", bobina: "Il nucleo è avvitato troppo in fondo.", campana: "Il martelletto tocca un campanello solo.", sensore: "È puntato un po' di lato." },
  saldatura: { tutti: "Un anello sottile attorno a un piedino: la saldatura è crepata.", cpu: "Una fila di piedini ha l'anello scuro.", connettore: "Due piedini ballano." },
};
export const LENS_FINE = ["Da queste parti è tutto in ordine, almeno a vederlo.", "Polvere, un capello, nient'altro.", "Belle saldature. Chi l'ha montato ci teneva.", "Niente di rotto, a occhio. L'occhio però non vede tutto."];
export const HOT = ["scalda come una tazza", "è tiepido, più degli altri"];
export const COLD = "Nessuno scalda più del dovuto.";
export const SHOCK = ["TAC. Le dita non le senti più, l'orgoglio sì. Prima si scarica, poi si tocca.", "Una scossa. Piccola, educativa.", "Il condensatore ricordava tutto. Adesso anche tu.", "Hai detto una parola che non sta nei manuali.", "I capelli tornano a posto da soli, fra un po'."];
export const DRAINED = "Aspetti che si scarichi. Adesso si può toccare.";
export const FUSE = ["PUF. Il fusibile è saltato: da qualche parte c'è un corto.", "Un lampo nel vetrino, e poi il buio. C'è ancora un corto.", "Il fusibile ha fatto il suo mestiere. Di nuovo."];
export const LIMIT = "L'alimentatore da banco si ferma da solo: qualcosa è in corto, ma non è saltato niente.";
export const SAG = "Le pile scaldano e la tensione crolla: qualcosa è in corto.";
export const POWER_OK = ["Si accende. Funziona tutto. Per un secondo non respira nessuno.", "Eccolo. Come se non fosse mai successo niente.", "Funziona. Lo riaccendi altre due volte, solo per il gusto."];
export const POWER_KO = ["Si accende, a modo suo.", "Qualcosa si muove, qualcosa no.", "Non ci siamo ancora."];
export const SCREW = ["Avanza una vite. Funziona lo stesso.", "Avanzano due viti e una rondella. Le metti nel barattolo con le altre.", "È avanzata una molla. Non sapevi che ci fossero molle.", "Una vite in più. O ne mancava una prima, o ne manca una adesso.", "Il barattolo delle viti avanzate ringrazia."];
export const CLEAN_NO = "Adesso è pulitissimo. Lo era anche prima.";
export const TUNE_NO = "Un quarto di giro avanti, un quarto indietro. Era già giusto.";
export const RESOLDER_NO = "Le saldature erano buone. Adesso sono buone e nuove.";
export const SWAP_NO = "Il pezzo nuovo lavora esattamente come quello vecchio. Quello vecchio era sano.";
export const FIX_OK: Record<string, string[]> = {
  cambia: ["Pezzo nuovo, al suo posto. Quello vecchio fa una bella fine nel cassetto dei ricordi.", "Fuori uno, dentro l'altro."],
  pulisci: ["La crosta viene via, e sotto c'è il metallo.", "Due passate, e il contatto torna lucido."],
  regola: ["Un quarto di giro. Ancora un pelo. Ecco.", "Torna sul segno, e resta lì."],
  risalda: ["Stagno nuovo, anello sparito.", "Non balla più."],
};

export const THANKS: string[][] = [
  ["Ah. Be', ci hai provato.", "Me lo riporto a casa così. Grazie lo stesso, credo."],
  ["Funziona, più o meno. Va bene.", "Non è proprio come prima, ma si accende."],
  ["Funziona. Che cosa ti devo?", "Bene, grazie. Pensavo peggio."],
  ["Senti che suono! Cioè, che silenzio! Cioè, grazie!", "Come nuovo. Anzi no: come lui.", "Lo dico a tutti, sai?"],
  ["Non ci credo. Ci hanno provato in tre, prima di te.", "L'ho riacceso per strada, davanti a tutti.", "Ho pianto un po'. Poi l'ho riacceso ancora."],
];
export const THANKS_FREE = ["Gratis? Ma dai. Allora ti devo una cena.", "La gente come te dovrebbe avere un'insegna più grande.", "Non so che cosa dire. Di solito parlo tantissimo."];
export const BACK = ["È tornato a non funzionare sulle scale di casa.", "L'ho acceso davanti a tutti. Non si è acceso.", "Ha funzionato per un minuto. Un bel minuto."];
export const LATE = ["Avevi detto tre giorni. Adesso lo riprendo.", "Non fa niente, l'ho dato a un altro banco.", "L'ho ripreso. Rotto era e rotto resta."];
export const GUESS_KO = "Chi te l'ha portato ha cambiato quel pezzo. Non era quello.";
export const GUESS_OK = "Era proprio quello. L'ha cambiato da sé, e ti ha mandato una foto del pollice in su.";
export const PEEK_OK = "Hai guardato. Nessuno se n'è accorto, a parte te.";
export const PEEK_KO = "Hai guardato, e si vede: hai lasciato tutto aperto all'ultima pagina.";
export const PEEK_NO = "Hai restituito tutto senza guardare. L'ultimo accesso segna ancora tre anni fa, e chi l'ha ripreso l'ha notato.";

/** Quello che si trova dentro: ognuno chiede una decisione. */
export type Thing = { id: string; label: string; text: string; opts: { id: string; label: string; eff: Eff & { ethics?: number }; says: string; /** ridà qualcosa a chi l'ha perso */ back?: boolean; own?: boolean }[] };
export const THINGS: Thing[] = [
  { id: "biglietto", label: "un biglietto piegato in otto", text: "Dietro la scheda c'è un biglietto: «Se lo leggi, vuol dire che non l'ho buttato».", opts: [
    { id: "rimetti", label: "Rimettilo dov'era", eff: { ethics: 2, xp: 10 }, says: "Chi l'ha scritto non lo saprà. Tu sì.", back: true }, { id: "racconta", label: "Dillo a chi te l'ha portato", eff: { trust: 5 }, says: "Silenzio, poi: «Allora ce l'avevo sempre avuto in casa».", back: true } ] },
  { id: "soldi", label: "delle banconote arrotolate", text: "Un rotolino di banconote, tenuto da un elastico secco. Duecento crediti, forse di un'altra epoca.", opts: [
    { id: "rendi", label: "Rendile", eff: { trust: 8, ethics: 2 }, says: "«Ecco dov'erano!» Trent'anni di sospetti sul cognato, finiti in un secondo.", back: true }, { id: "tieni", label: "Tienile", eff: { cr: 200, ethics: -3 }, says: "Nessuno te le chiederà mai. Nemmeno tu, spero." , own: true } ] },
  { id: "cimice", label: "una microspia", text: "Questo non l'ha messo la fabbrica: è piccolo, nero, e aveva una sua pila. Qualcuno ascoltava.", opts: [
    { id: "avvisa", label: "Avvisa chi te l'ha portato", eff: { trust: 9, ethics: 2 }, says: "Ha rimesso tutto in borsa guardandosi attorno. Poi, dalla porta, un abbraccio.", back: true }, { id: "segui", label: "Scopri dove trasmetteva", eff: { secret: true, xp: 15 }, says: "Il segnale andava lontano. Qualcosa l'hai capito." }, { id: "cassetto", label: "Nel cassetto dei ricambi", eff: { part: true, ethics: -2 }, says: "Un pezzo così non si butta.", own: true } ] },
  { id: "foto", label: "una foto piccola", text: "Una fototessera, scivolata fra le schede. Ride qualcuno che non conosci.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 6 }, says: "L'ha guardata per un po'. Poi ha chiesto se avevi un bicchiere d'acqua.", back: true }, { id: "muro", label: "Attaccala al muro del banco", eff: { xp: 12 }, says: "Adesso ride da lì.", own: true } ] },
  { id: "chiave", label: "una chiave", text: "Una chiave minuscola, attaccata con il nastro. Apre qualcosa, da qualche parte.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 6 }, says: "«La cassetta della posta! Undici anni!»", back: true }, { id: "tieni", label: "Mettila via: non si sa mai", eff: { secret: true, ethics: -1 }, says: "Poi ti è tornato in mente dove avevi visto una serratura così.", own: true } ] },
  { id: "disco", label: "un dischetto senza etichetta", text: "Un dischetto infilato dove non dovrebbe stare un dischetto.", opts: [
    { id: "rendi", label: "Rendilo senza guardare", eff: { trust: 5, ethics: 2 }, says: "«Ah. Quello. Grazie di non avermi chiesto niente.»", back: true }, { id: "leggi", label: "Dai un'occhiata", eff: { secret: true, ethics: -2 }, says: "Non era una ricetta.", own: true } ] },
  { id: "moneta", label: "una moneta fuori corso", text: "Una moneta che non si usa più, con il buco in mezzo.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 3 }, says: "«La mia portafortuna. Ecco perché da allora è andato tutto così.»", back: true }, { id: "vaso", label: "Nel barattolo delle viti", eff: { xp: 8 }, says: "Porta fortuna alle viti.", own: true } ] },
  { id: "formica", label: "un formicaio", text: "Non è un guasto, è una città. Entrano da una fessura ed escono dall'altra, in ordine.", opts: [
    { id: "sposta", label: "Trasloca tutti in un vaso", eff: { ethics: 2, xp: 14 }, says: "Ci hai messo un'ora. L'ultima è uscita con calma." }, { id: "soffia", label: "Un soffio e via", eff: { xp: 4 }, says: "Se ne sono andate offese." } ] },
  { id: "lettera", label: "una lettera mai spedita", text: "Una busta chiusa, con il francobollo. L'indirizzo si legge ancora.", opts: [
    { id: "imbuca", label: "Imbucala", eff: { ethics: 1, meet: true }, says: "Dopo due giorni qualcuno ha scritto per chiedere chi sei.", back: true }, { id: "rendi", label: "Rendila a chi l'ha scritta", eff: { trust: 7 }, says: "L'ha stretta forte, e non l'ha aperta.", back: true } ] },
  { id: "nastro", label: "una cassetta con scritto «NO»", text: "Una cassetta. Sull'etichetta, a penna: «NO».", opts: [
    { id: "no", label: "No vuol dire no: rendila", eff: { trust: 6, ethics: 2 }, says: "«Hai fatto bene.» Non ha aggiunto altro.", back: true }, { id: "ascolta", label: "Ascoltala", eff: { xp: 18, ethics: -1 }, says: "Quaranta minuti di qualcuno che impara il flauto. Avevano ragione.", own: true } ] },
  { id: "figurina", label: "una figurina", text: "Una figurina di un portiere con i baffi, conservata benissimo.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 4 }, says: "«Mi mancava solo lui. Mi manca dal quarantotto.»", back: true }, { id: "scambia", label: "Vendila a chi colleziona", eff: { cr: 90, ethics: -1 }, says: "Novanta crediti per un paio di baffi.", own: true } ] },
  { id: "firma", label: "delle firme", text: "Dentro il coperchio hanno firmato in undici: tutto il reparto di montaggio, l'ultimo giorno di lavoro.", opts: [
    { id: "firma", label: "Aggiungi la tua", eff: { xp: 15 }, says: "Dodici." }, { id: "lascia", label: "Fai una foto e lascia tutto com'è", eff: { fame: 3 }, says: "La foto ha fatto il giro del Reticolo. In tre hanno scritto: «Eravamo noi»." } ] },
  { id: "dente", label: "un dente da latte", text: "Un dentino, avvolto in un pezzetto di carta velina con una data.", opts: [
    { id: "rendi", label: "Rendilo", eff: { trust: 6 }, says: "«Il topolino l'aveva nascosto qui. Adesso ha trent'anni e fa il notaio.»", back: true }, { id: "rimetti", label: "Rimettilo dov'era", eff: { ethics: 2, xp: 8 }, says: "Certe cose stanno bene dove qualcuno le ha messe.", back: true } ] },
  { id: "ricetta", label: "una ricetta macchiata di sugo", text: "Un foglietto unto: dosi precise, e in fondo «il segreto è l'acciuga, non dirlo a nessuno».", opts: [
    { id: "rendi", label: "Rendila, e non dirlo a nessuno", eff: { trust: 7, ethics: 1 }, says: "«La cercavamo da due Natali. Vieni a cena.»", back: true }, { id: "cucina", label: "Provala stasera", eff: { xp: 14 }, says: "Era davvero l'acciuga.", own: true } ] },
  { id: "biglietti", label: "due biglietti del cinema", text: "Due biglietti strappati a metà, stessa sera, posti vicini. Ultima fila.", opts: [
    { id: "rendi", label: "Rendili", eff: { trust: 7 }, says: "«Il film non me lo ricordo proprio.» Però sorrideva.", back: true }, { id: "bacheca", label: "Mettili sotto il vetro del banco", eff: { xp: 10 }, says: "Ogni tanto qualcuno li guarda e sospira.", own: true } ] },
  { id: "topo", label: "un nido di carta", text: "Qualcuno ha fatto a striscioline il manuale di istruzioni e ci ha messo su casa. Due occhietti ti guardano.", opts: [
    { id: "scatola", label: "Una scatola, un buco e del formaggio", eff: { ethics: 3, xp: 12 }, says: "Ha portato via il manuale una striscia alla volta. Adesso abita dietro la cassettiera." }, { id: "parco", label: "Al parco, prima che apra il bar", eff: { xp: 10, meet: true }, says: "Al parco hai conosciuto qualcuno che stava facendo la stessa cosa." } ] },
  { id: "lista", label: "una lista della spesa", text: "«Latte, pile, coraggio.» La terza voce è sottolineata due volte.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 5 }, says: "«Il latte l'ho preso. Le pile pure.» Una pausa. «Il resto anche, alla fine.»", back: true }, { id: "pile", label: "Rendila, con due pile nuove", eff: { trust: 9, cr: -10 }, says: "Due voci su tre, da parte tua.", back: true } ] },
  { id: "scontrino", label: "uno scontrino di garanzia", text: "La garanzia è scaduta da un pezzo. Però sul retro c'è un numero di telefono, e un cuore al posto dello zero.", opts: [
    { id: "rendi", label: "Rendilo dalla parte del cuore", eff: { trust: 6 }, says: "Ha composto il numero lì, in piedi, davanti al banco. Era libero.", back: true }, { id: "chiama", label: "Chiama tu", eff: { meet: true, xp: 8 }, says: "Ha risposto una voce gentile. Non era chi pensavi, ma avete parlato un'ora.", own: true } ] },
  { id: "dado", label: "un dado truccato", text: "Un dado che pesa un po' troppo da una parte. L'hai lanciato nove volte: nove sei.", opts: [
    { id: "rendi", label: "Rendilo, senza commentare", eff: { trust: 4 }, says: "«Mio zio diceva che era fortuna.»", back: true }, { id: "butta", label: "Limalo finché torna onesto", eff: { ethics: 3, xp: 10 }, says: "Adesso fa anche uno. Soprattutto uno.", own: true }, { id: "gioca", label: "Una partita sola, al bar", eff: { cr: 140, ethics: -4 }, says: "Centoquaranta crediti, e un bar in cui è meglio non tornare per un po'.", own: true } ] },
  { id: "mappa", label: "una mappa disegnata a mano", text: "Un parco, una quercia, dodici passi verso la fontana, una croce. La scrittura è di chi ha otto anni.", opts: [
    { id: "rendi", label: "Rendila", eff: { trust: 8 }, says: "Il giorno dopo hai trovato sul banco una biglia di vetro e un «grazie».", back: true }, { id: "scava", label: "Dodici passi verso la fontana", eff: { xp: 20, ethics: -1 }, says: "Una scatola di biscotti con dentro tre soldatini e un giuramento. Hai rimesso tutto sotto.", own: true } ] },
  { id: "etichetta", label: "un'etichetta dell'inventario", text: "«Proprietà dell'istituto. Non asportare.» L'istituto ha chiuso da vent'anni.", opts: [
    { id: "chiedi", label: "Chiedi con garbo da dove arriva", eff: { trust: 3, xp: 12 }, says: "«Ci ho lavorato ventisei anni. Il giorno che hanno chiuso me la sono portata via sotto il cappotto.»" }, { id: "archivio", label: "Mandala a chi raccoglie quelle storie", eff: { fame: 3 }, says: "Adesso ha una scheda tutta sua, in un archivio che nessuno visita e che esiste lo stesso." } ] },
  { id: "anello", label: "un anello", text: "Un anello semplice, incastrato sotto il trasformatore. All'interno, due iniziali e un anno.", opts: [
    { id: "rendi", label: "Rendilo", eff: { trust: 12, ethics: 3 }, says: "Nessuno ha detto niente per un minuto intero. Poi: «Avevo giurato che l'aveva preso il lavandino».", back: true }, { id: "vendi", label: "Al banco dei pegni", eff: { cr: 420, ethics: -8 }, says: "Quattrocentoventi crediti. Quella sera il saldatore ti è sembrato più pesante.", own: true } ] },
  { id: "schema", label: "lo schema originale, corretto a matita", text: "Qualcuno, in fabbrica, aveva capito che cosa non andava, e l'ha scritto a margine. Nessuno gli ha dato retta.", opts: [
    { id: "copia", label: "Copialo per chi ripara", eff: { fame: 4, xp: 10 }, says: "In una settimana l'hanno scaricato in duecento. In fondo hai lasciato la firma di chi l'aveva corretto." }, { id: "studia", label: "Studialo stanotte", eff: { xp: 24 }, says: "Adesso capisci perché quella resistenza scotta.", own: true } ] },
  { id: "caramella", label: "una caramella", text: "Una caramella alla menta, fusa con il telaio. Tiene insieme due pezzi meglio della vite che manca.", opts: [
    { id: "vite", label: "Togli la caramella, metti una vite", eff: { xp: 12 }, says: "Regge anche così. Con meno poesia." }, { id: "lascia", label: "Lasciala: è una riparazione anche quella", eff: { ethics: 1, xp: 8 }, says: "Chi la troverà dopo di te riderà da solo in una stanza." } ] },
  { id: "autista", label: "il tesserino di un autobus", text: "Un tesserino di servizio: la linea 9, un nome quasi cancellato, trent'anni di turni di notte.", opts: [
    { id: "rendi", label: "Rendilo", eff: { trust: 7 }, says: "«La radio la teneva accanto al volante. Conosceva tutte le canzoni e nessun passeggero.»", back: true }, { id: "deposito", label: "Portalo al deposito della linea 9", eff: { meet: true, ethics: 2 }, says: "L'hanno appeso vicino alla macchinetta del caffè, e ti hanno offerto il caffè.", back: true } ] },
  { id: "diario", label: "una lunga nota a margine", text: "Sul cartone del fondo qualcuno ha scritto tutte le riparazioni dal primo giorno, con data, pezzo e umore.", opts: [
    { id: "continua", label: "Aggiungi la tua riga", eff: { xp: 16, ethics: 1 }, says: "Data di oggi, il pezzo, e poi: «sereno, con un po' di vento»." }, { id: "leggi", label: "Leggila a chi te l'ha portato", eff: { trust: 8 }, says: "«L'umore del sette marzo me lo ricordo ancora.»", back: true } ] },
];

/** A che cosa serve, tenerne uno funzionante sulla mensola. */
export const USE: Record<ModelId, { eff: Eff; says: string[] }> = {
  rondine: { eff: { secret: true }, says: ["Fra due stazioni, una voce legge dei numeri. Li scrivi."] },
  passeggio: { eff: { heat: -4 }, says: ["Tre canzoni, un giro lungo, nessuno che ti guardi due volte."] },
  girasole: { eff: { heat: -3, xp: 8 }, says: ["Il fruscio, poi la prima nota. Le spalle scendono di due centimetri."] },
  polimonda: { eff: { fame: 5 }, says: ["Il suono l'hai trovato, e qualcuno al piano di sotto ha applaudito."] },
  tamburo: { eff: { xp: 28 }, says: ["Con il ritmo giusto le dita vanno da sole."] },
  cubo: { eff: { xp: 22 }, says: ["Le barre colorate, il fischio. Pensi meglio che davanti a un film."] },
  occhio: { eff: { fame: 4 }, says: ["Due minuti di pioggia sul vetro. Piacciono più di quanto dovrebbero."] },
  lampo: { eff: { others: 3 }, says: ["Una foto a chi passava per le scale. L'hanno appesa tutti."] },
  nastroteca: { eff: { heat: -4 }, says: ["Un film già visto, fino in fondo. Serata tranquilla."] },
  astro: { eff: { xp: 25 }, says: ["Una partita sola. Quattro."] },
  tascabile: { eff: { xp: 20 }, says: ["Record battuto di undici punti."] },
  robi: { eff: { fame: 3, xp: 8 }, says: ["È arrivato fino al bordo, si è fermato e ha salutato."] },
  cabina: { eff: { fame: 6 }, says: ["Sotto le tre lettere adesso ci sono le tue."] },
  libra: { eff: { xp: 32 }, says: ["Dieci righe, un errore, dieci righe. Funziona alla terza."] },
  valigia: { eff: { cr: 120 }, says: ["Nei conti vecchi c'era un rimborso che nessuno aveva chiesto."] },
  aghi: { eff: { fame: 4 }, says: ["Uno striscione di sei metri: «QUI SI AGGIUSTA». Lo leggono dal tram."] },
  conto: { eff: { cr: 80 }, says: ["Due conti fatti bene: ti dovevano ottanta crediti."] },
  bigrigio: { eff: { meet: true }, says: ["Hai sbagliato numero. È stata una bella conversazione."] },
  eco: { eff: { secret: true }, says: ["Messaggio sette. Non era per te, ed è proprio per questo che è interessante."] },
  bip: { eff: { line: 20 }, says: ["Un bip al momento giusto: esci dal bar prima che entrino loro."] },
  mattone: { eff: { fame: 4, others: 1 }, says: ["Ti sei fatto vedere mentre telefoni. Dall'altra parte non c'era nessuno."] },
  mezzanotte: { eff: { heat: -3 }, says: ["Nove minuti in più. I migliori della giornata."] },
  ticchio: { eff: { xp: 24 }, says: ["Tic. Tic. Silenzio. Tic. Il mondo è in ordine."] },
  tostino: { eff: { others: 4 }, says: ["L'odore di pane ha portato mezzo palazzo sul pianerottolo."] },
};

export const CLUE = ["«Funziona, funziona. Quasi.»", "«Venduto come visto. E visto da lontano.»", "«Il mio amico dice che è solo il fusibile.»", "«L'ho provato: si è acceso qualcosa, forse in casa dei vicini.»", "«Era di una persona precisissima. Tranne che con le tazze.»", "«Dentro è nuovo. Fuori è fuori.»", "«Te lo incarto, così non lo guardi.»", "«Se lo aggiusti, non tornare a dirmelo.»", "«Manca una vite. Ne ho altre.»", "«Costa poco perché mi è simpatico.»"];
export const CLUE_GEM = ["«Questo è strano, non ne ho mai visti così.»", "«Ha un numero scritto a mano. Sarà un difetto.»"];
export const HAGGLE = {
  ok: ["«E va bene, tanto me lo riporto a casa da mesi.»", "«Mi stai derubando. Affare fatto.»", "«A quel prezzo, però, te lo porti via adesso.»"],
  no: ["«No.»", "«Guarda che ti ho sentito. No.»", "«Per quella cifra ti vendo la scatola.»"],
};
export const DUMP_UNIT = ["Sotto un materasso c'era qualcosa di interessante.", "Lo stavano per schiacciare. L'hai chiesto con gentilezza.", "Qualcuno l'ha lasciato in ordine, con il cavo arrotolato. Sembrava un messaggio."];
export const DUMP_PARTS = ["Niente di intero, ma i pezzi sono buoni.", "Un sacchetto di ricambi, smontati con pazienza da qualcosa di irriconoscibile.", "Hai smontato una lavatrice e una specie di organo. Qualcosa si salva."];
export const SEEK = ["Cerco «{m}», che funzioni. Pago bene, e subito.", "Ne avevo uno, da giovane. Se capita «{m}» sul tuo banco, scrivimi.", "Per una vetrina mi serve «{m}». Acceso.", "Devo farmi perdonare, e so che «{m}» aiuterebbe.", "Colleziono solo cose che hanno già vissuto. «{m}», per esempio.", "Mi serve «{m}» per una scena. Poi lo tengo, credo."];
export const SOLD = ["L'ha provato, l'ha riprovato, e l'ha portato via sotto la giacca.", "Venduto. Ha chiesto se ne avevi altri.", "«Non lo userò mai», ha detto, e intanto sorrideva."];
export const WEEK_TITLE = ["Il paziente impossibile", "Tre guasti in uno", "Quello che hanno già aperto in quattro", "Il ritorno", "Si era fermato da solo", "Una brutta caduta", "Lasciato sotto la pioggia", "Riparato dal cugino", "Il fulmine in cortile", "Dieci anni in garage", "Caffè sulla scheda", "Il gatto ci dormiva sopra"];
export const NOTE_OK = ["ha riavuto indietro una cosa che dava per persa", "ha riacceso una cosa vecchia, e adesso non la spegne più"];
