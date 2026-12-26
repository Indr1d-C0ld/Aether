// Le parole del cielo sopra: foglietti dei numeri, domande della Rondine, l'equipaggio del Belvedere, saluti e mezze telefonate.
import type { CrewId, FaultId, SceneId, StationId } from "../shared/orbit.ts";

/** I ventiquattro foglietti. Letti tutti, raccontano chi tiene su la Rondine. */
export const SHEET: Record<StationId, [string, string, string]> = {
  carillon: [
    "«Turno del lunedì. Correzione: mezzo giro a est. Qui nevica, e il registratore ha freddo quanto me. A te che ascolti dopo: tutto bene, sta su.»",
    "«Mi hanno chiesto perché la ninna nanna. Perché lassù c'è la voce di mia sorella, a sei anni. Ne ha settantaquattro. Non le ho mai detto dov'è finita la registrazione.»",
    "«Le mani non girano più la manovella. Ho insegnato il Carillon a mia nipote: stona sull'ultima nota apposta, così sembro ancora io.»",
  ],
  contabile: [
    "«Turno del martedì. Quota persa: 41 metri. Quota resa: 44. Saldo: più tre. Mi piacciono i conti che si chiudono verso l'alto.»",
    "«L'Istituto ha chiuso nel 1989. Nell'inventario c'era scritto: un satellite, valore zero. Ho corretto il registro a penna. Valore: da stabilire.»",
    "«Se un giorno il saldo va sotto, non è colpa di nessuno. Ma l'ho scritto qui, a lettere piccole: non è mai andato sotto.»",
  ],
  metronomo: [
    "«Mercoledì. Correzione di due secondi. Prima di trasmettere batto il tempo sul tavolo, come facevo a scuola con i ragazzi del coro.»",
    "«Era il coro della scuola elementare. Otto città, due domande a testa. Le abbiamo messe su un nastro e il nastro l'abbiamo messo lassù. Volevamo che qualcuno rispondesse.»",
    "«Il battito che senti non è un orologio. È il mio, registrato la notte del lancio. Era un po' più veloce.»",
  ],
  campane: [
    "«Giovedì. Nebbia in valle. Ho trasmesso lo stesso: la Rondine non sa che cos'è la nebbia, e nessuno glielo vuole spiegare.»",
    "«In sessant'anni non ho mai incontrato gli altri sette. So come respirano prima di leggere uno zero. Basta e avanza per volersi bene.»",
    "«La terza campana è quella del paese di sotto. Il paese non c'è più, la campana sì. La suona il vento, e il vento non salta un giovedì.»",
  ],
  zanzara: [
    "«Venerdì, di corsa. Il ronzio è il frigorifero del bar: trasmetto dal retro. Correzione inviata, caffè sul fuoco, ciao.»",
    "«Ci hanno cercato per anni: pensavano fossimo spie. Uno venne al bar, ordinò un caffè e chiese dei numeri. Gli diedi quelli del lotto. Vinse.»",
    "«Vendono il bar. Ho fatto mettere una riga nel contratto: il frigorifero resta acceso. Il notaio non ha chiesto niente. Ha detto: buonanotte, Rondine.»",
  ],
  marea: [
    "«Sabato. Mare forza sette. Se senti un tonfo è una sedia. Correzione inviata due volte, per sicurezza.»",
    "«Dal faro la vedo passare, quando è limpido. Un puntino. Mia moglie diceva: è l'unica nave che non ha mai chiesto il porto.»",
    "«Il faro adesso va da solo. Io no. Ho lasciato il nastro delle onde a chi viene dopo: se il mare tace, vuol dire che è il nastro.»",
  ],
  orologiaio: [
    "«Domenica. Ho rimesso l'orologio di bordo: perdeva un secondo al mese. Chi ha settant'anni e perde un secondo al mese può insegnare a molti.»",
    "«La batteria doveva durare tre anni. La lampada del pannello doveva durarne uno. Non ho una spiegazione. Riparo orologi: di solito ce l'ho.»",
    "«Ho smontato tutto quello che si può smontare per capire perché continuiamo. L'ultimo pezzo era molto piccolo. L'ho rimesso al suo posto senza guardarlo.»",
  ],
  buonanotte: [
    "«Turno di chi copre i turni. Buonanotte Ada, Bruno, Celeste, Dora, Elio, Fosca, Gino. E buonanotte a me. Sette che leggono, una voce che li saluta.»",
    "«Dei primi otto siamo rimasti in tre. Gli altri sono nastri, nipoti, un frigorifero. La Rondine non ha mai notato la differenza. O è stata gentile.»",
    "«Se hai letto fin qui, hai avuto la pazienza che serve. Passa ancora, tutte le notti. C'è una sedia libera. I numeri li sai già.»",
  ],
};
/** Le voci dei bambini del 1971, sul nastro della Rondine. */
export const MEMORY: string[] = [
  "«Perché il mare non cade?»", "«Lassù è sempre domenica?»", "«Se mi senti, accendi e spegni la luna.»", "«Il buio pesa?»", "«Chi ha messo i nomi alle stelle sapeva anche il mio?»", "«Quando dormite, chi vi guarda?»",
  "«Mio nonno dice che ci andremo in tram. È vero?»", "«Le nuvole, da sopra, sono morbide?»", "«Ti senti in compagnia, se canto?»", "«Dove va la voce quando ho finito di parlare?»", "«Avete anche voi una maestra?»", "«Se torno indietro e tu vai avanti, ci incontriamo?»",
  "«Quanti anni avrò quando mi risponderai?»", "«Il cane può venire?»", "«Da lì si vede casa mia? È quella con la luce accesa.»", "«Ciao. Era tutto qui. Ciao.»",
];
export const SHIFT = ["Leggi cinque numeri nel buio. Lassù qualcosa si sposta di pochi metri, e resta.", "Correzione inviata. Nessuno risponde, e va bene così: vuol dire che ascolta.", "Hai la voce un po' roca, stanotte. La Rondine non si lamenta.", "Cinque gruppi, letti piano. Da qualche parte un frigorifero ronza d'accordo."];
export const SHIFT_END = "Era il tuo primo turno. Alla fine leggi i nomi, come fa Buonanotte, e in fondo c'è un posto vuoto. Ci metti il tuo.";

export type Talk = { crew: CrewId; says: string; opts: [string, string, number][] };
/** Il Belvedere ha poca linea: una battuta, una risposta, e sono già dietro l'orizzonte. */
export const TALKS: Talk[] = [
  { crew: "sol", says: "«Qui Belvedere. Sotto di noi c'è una città tutta accesa. È la tua?»", opts: [["«Quella che lampeggia sono io.»", "«Ti vedo! O vedo un semaforo. Ti saluto lo stesso.»", 2], ["«Sì, e consuma parecchio.»", "«Da qui sembra che ne valga la pena.»", 1], ["«Chi parla?»", "«Il condominio più alto del mondo.»", 0]] },
  { crew: "sol", says: "«Oggi cucino io. In busta c'è scritto pasta. Il resto è fede.»", opts: [["«Sale prima o dopo il lancio?»", "«Sale mai: galleggia. Però grazie per averci creduto.»", 2], ["«Qui c'è una pizzeria aperta.»", "«Questa è crudeltà. Dimmi almeno che gusto.»", 1], ["«Buon appetito.»", "«Anche a te. Mangia seduto, tu che puoi.»", 1]] },
  { crew: "sol", says: "«Sedici albe al giorno. Alla quarta smetti di fare le foto. Alla nona ricominci.»", opts: [["«E alla sedicesima?»", "«Alla sedicesima chiami un'antenna qualunque per raccontarlo.»", 2], ["«Qui una, e in ritardo.»", "«Tienila stretta. È più lunga delle nostre.»", 2], ["«Mandane una.»", "«Arriva fra novanta minuti, come tutte.»", 1]] },
  { crew: "sol", says: "«Domanda da comandante: se una cosa funziona ma fa un rumore nuovo, tu che fai?»", opts: [["«Le do un nome.»", "«Allora il depuratore da oggi si chiama Osvaldo.»", 2], ["«La smonto.»", "«Parli come Tomé. Poi avanza sempre una vite.»", 1], ["«Alzo la radio.»", "«Scritto a verbale. Metodo terrestre.»", 1]] },
  { crew: "sol", says: "«Ho passato mezz'ora a cercare gli occhiali. Erano sul soffitto. Qui il soffitto è un'opinione.»", opts: [["«Da me finiscono in frigorifero.»", "«Allora non è la gravità. È la specie.»", 2], ["«Legali con uno spago.»", "«Ho legato lo spago. Adesso cerco lo spago.»", 1], ["«Capita.»", "«Capita sedici volte al giorno.»", 0]] },
  { crew: "tome", says: "«Mi si è staccato un cacciavite. È in orbita vicino al mio ginocchio da stamattina. Ci siamo affezionati.»", opts: [["«Allora è il tuo satellite.»", "«Lo metto a catalogo. Periodo: tre minuti. Inclinazione: affettuosa.»", 2], ["«Una calamita?»", "«L'ho presa. Adesso ho una calamita e un cacciavite che si vogliono bene.»", 1], ["«Attento agli occhi.»", "«Sagge parole, terrestre.»", 1]] },
  { crew: "tome", says: "«Dimmi che rumore fa la pioggia lì. Qui abbiamo solo ventole.»", opts: [["Metti l'antenna vicino al vetro", "Dall'altra parte, per dieci secondi, non parla più nessuno.", 2], ["«Come una ventola, ma più indecisa.»", "«Perfetto. Dico alla ventola di pensarci su.»", 2], ["«Oggi non piove.»", "«Allora tienimi da parte la prossima.»", 1]] },
  { crew: "tome", says: "«Tre pompe rotte, due riparate. La terza dice che è depressa.»", opts: [["«Hai provato ad ascoltarla?»", "«Era un tubo piegato. Ma prima ho ascoltato, giuro.»", 2], ["«Dalle un colpo.»", "«Tecnica approvata da quattro agenzie spaziali.»", 1], ["«Cambiala.»", "«Con che cosa? Qui il ferramenta è a quattrocento chilometri. In giù.»", 1]] },
  { crew: "tome", says: "«C'è un foglio attaccato vicino all'oblò, pieno di numeri. Era qui prima di noi. Ne sai qualcosa?»", opts: [["«Tienilo da parte per me.»", "«Te lo leggo quando ripassiamo. Non lo tocca nessuno da vent'anni.»", 2], ["«Forse è la lista della spesa.»", "«Allora qualcuno ha comprato 41.417 uova.»", 1], ["«Meglio non toccarlo.»", "«È quello che c'è scritto in cima, a matita.»", 2]] },
  { crew: "tome", says: "«Ho perso a scacchi contro il centro di controllo. Ci abbiamo messo quattro mesi. Una mossa a orbita, quando se ne ricordavano.»", opts: [["«Rivincita: e4.»", "«…Scritto! Ti rispondo al prossimo giro. Non barare.»", 2], ["«Io avrei pareggiato.»", "«Da laggiù pareggiano tutti.»", 1], ["«Quattro mesi?»", "«L'arrocco l'hanno fatto approvare.»", 1]] },
  { crew: "priya", says: "«È nata una lattuga. Undici centimetri. L'abbiamo chiamata Lattuga, per non affezionarci.»", opts: [["«E ti sei affezionata.»", "«Le leggo il giornale di bordo la sera.»", 2], ["«Con un filo d'olio.»", "«Tu e Sol non vi dovete mai incontrare.»", 1], ["«Congratulazioni ai genitori.»", "«Siamo tre, e tutti molto stanchi.»", 2]] },
  { crew: "priya", says: "«Da qui i confini non si vedono. Però si vede benissimo dove finisce la luce.»", opts: [["«Qualcuno deve pur stare di là.»", "«Me lo segno. Accanto alla lattuga.»", 2], ["«E io da che parte sto?»", "«Proprio sul bordo. È il posto con la vista migliore.»", 2], ["«Bella frase.»", "«La tenevo da parte da martedì.»", 1]] },
  { crew: "priya", says: "«Stanotte abbiamo incrociato qualcosa che non è nei registri. Piccolo, vecchio, educato. Ha lampeggiato.»", opts: [["«Hai risposto?»", "«Con la torcia. Tre volte. Non dirlo al centro di controllo.»", 2], ["«Un detrito?»", "«I detriti non lampeggiano due volte e poi aspettano.»", 1], ["«Dove?»", "«Più in alto di noi. Molto più in alto di quanto dovrebbe essere ancora.»", 2]] },
  { crew: "priya", says: "«Che odore c'è, da te, in questo momento? Qui tutto sa di metallo e di Tomé.»", opts: [["«Caffè, e pioggia sull'asfalto.»", "«Ripeti piano. Lo sto scrivendo.»", 2], ["«Stagno e polvere.»", "«Quasi come qui! Ma la tua polvere cade.»", 2], ["«Niente di speciale.»", "«È esattamente quello che mi manca.»", 1]] },
];
/** Un saluto che rimbalza su un cubo di alluminio, e che cosa si può rispondere. */
export const CALLS: { says: string; opts: [string, string][] }[] = [
  { says: "«Chiamo chiunque sia sotto questo coso. Ho undici minuti e un'antenna fatta con le grucce.»", opts: [["«Ti sento. Belle grucce.»", "Ride, e la risata arriva a pezzi."], ["Manda un saluto in codice", "Risponde in codice, molto più in fretta di te."]] },
  { says: "«Qui è notte fonda. Lì si vede il sole? Descrivimelo, ho tempo fino all'orizzonte.»", opts: [["Descrivi la tua finestra", "Alla fine dice soltanto: grazie, adesso dormo."], ["«Anche qui è buio. Siamo in due.»", "«Allora il buio è più corto.»"]] },
  { says: "«Faccio collezione di città. Me ne mancano sessanta. Tu dove sei?»", opts: [["Di' la tua città", "La ripete lettera per lettera, e si sente la matita."], ["«Indovina.»", "Sbaglia tre volte, sempre più a sud."]] },
  { says: "«Ho imparato a memoria una poesia e non so a chi dirla. Hai un minuto?»", opts: [["Ascolta fino in fondo", "L'ultimo verso si perde nel fruscio. Forse è meglio così."], ["Rispondi con una tua", "Silenzio. Poi: «Questa me la scrivo.»"]] },
  { says: "«Prova, prova. Se qualcuno mi sente, il mio gatto ha acceso il trasmettitore.»", opts: [["«Passamelo.»", "Segue un miagolio, sorprendentemente pulito."], ["«Dagli una licenza.»", "«Ne ha già una. La mia.»"]] },
  { says: "«Domani mi operano. Niente di grave. Volevo solo parlare con uno sconosciuto.»", opts: [["Resta in linea fino alla fine", "Parlate di orti e di treni. Quando sparisce, è più leggera anche la tua sedia."], ["«Fra due giorni ripassa. Ti aspetto qui.»", "«Allora ho un impegno. Bene.»"]] },
  { says: "«Il satellite ha una voce nuova da ieri. Più bassa. Secondo te invecchiano?»", opts: [["«È la batteria.»", "«Anche da noi, quasi sempre.»"], ["«Sì, come tutti.»", "«Allora la prossima volta gli do del lei.»"]] },
  { says: "«Cerco pezzi per una radio del 1961. In cambio offro marmellata.»", opts: [["Offri un condensatore", "L'accordo si fa in quaranta secondi. Di albicocche."], ["«Di che cos'è?»", "«Non si sa. È nel barattolo da prima della radio.»"]] },
  { says: "«Sono su un peschereccio. Il cielo è l'unica cosa che non si muove.»", opts: [["«Buona pesca.»", "«Qui si dice in un altro modo, ma accetto.»"], ["Chiedi del mare", "Il racconto va su e giù, come la voce."]] },
  { says: "«Mia nonna parlava con mio nonno così, su un altro satellite. Volevo sentire se c'era ancora l'eco.»", opts: [["«C'è ancora.»", "Dall'altra parte qualcuno spegne la radio con molta delicatezza."], ["«Raccontami di loro.»", "Undici minuti bastano appena per il matrimonio."]] },
];
/** Mezze telefonate, cadute da un ponte. */
export const SNIPPETS: string[] = [
  "«…dille che la chiave è sotto il terzo vaso, non il secondo. Il secondo morde.»", "«…il carico arriva giovedì, ma sulla bolla c'è scritto mercoledì, e mercoledì non c'è nessuno.»", "«…non è un addio, è un arrivederci con la valigia grande.»", "«…tremila capre. No: tremila. Sì, vive.»",
  "«…se il dottore chiama, io non sono mai salito su quella nave.»", "«…ho visto il conto. C'è uno zero in più. L'ho lasciato dov'era.»", "«…sposami. Pronto? È caduta la linea? Pronto?»", "«…la riunione è finita male. Hanno applaudito.»",
  "«…di' al bambino che la luna che vede lui è la stessa. Ho controllato.»", "«…il pezzo di ricambio costa più della macchina. La macchina costa più di noi.»", "«…chiudono la miniera lunedì. Compra domenica.»", "«…buon compleanno. No, non sono in ritardo: sono a est.»",
];
export const HEAR_OK = { vendi: "Una voce ringrazia, conta le banconote al telefono e riattacca.", restituisci: "Rimetti insieme le due metà e le spedisci. Qualcuno, lontano, risponde: «Pronto? Ah, eccoti.»", copri: "Per mezz'ora sei una telefonata fra le altre." } as const;
export const SPY_OK: Record<SceneId, string> = {
  porto: "La mattina dopo in porto c'è una nave in meno.", aeroporto: "Qualcuno fa spegnere le luci di una pista che non esiste.", deserto: "Le tende cambiano colore. Troppo tardi.", antenne: "Le parabole si girano tutte insieme, come girasoli colpevoli.", campi: "Al consiglio comunale si parla d'acqua fino a notte.", ghiaccio: "La baracca con l'antenna alta trasloca di cento metri.",
  miniera: "I camion, da domani, viaggiano coperti.", autostrada: "Tre autocarri prendono l'uscita sbagliata, molto in fretta.", diga: "Giù in valle spostano le macchine dal fiume.", atollo: "La villa più grande si scopre una finestra.", scalo: "Il treno acceso parte. Nessuno l'aveva in orario.", raffineria: "In borsa qualcuno si alza in piedi.",
};
export const COUNT_OK = ["Contati due volte, e tornano.", "Giusto. Nemmeno uno di più.", "Il righello conferma."], COUNT_NO = ["Ne risultano {n}. Il fruscio inganna.", "Erano {n}. Uno era un'ombra, o forse il contrario."];
export const PASS_OK = ["Preso. La voce sale, resta un po', se ne va.", "Il nastro è pieno. Le mani, un po' stanche.", "Dall'orizzonte all'orizzonte, senza perderlo di vista."], PASS_MEH = ["Metà fruscio, metà satellite. Si riconosce lo stesso.", "A tratti c'era. A tratti c'eri tu, che lo cercavi."], PASS_NO = ["Neve. Una gran bella registrazione di neve.", "Il satellite è passato. Tu guardavi altrove."];
export const FIX_SAY: Record<FaultId, string> = { batteria: "La tensione risale, un decimo alla volta.", giro: "Rallenta. Adesso si riesce quasi a leggergli il nome sul fianco.", gelo: "Meno trenta, meno ventotto. Smette di balbettare.", orologio: "Sono le ore che sono, anche per lui.", memoria: "Butta via vent'anni di niente e ricomincia a scrivere.", antenna: "Si gira. Da come suona, sembra stupito di trovare qualcuno." };
export const FIX_WRONG = ["Riceve, esegue, e non cambia niente. Si aggiunge un errore al registro.", "Il comando arriva. La risposta è una pernacchia di dati."];
export const WAKE = "Un colpo di tosse, poi un segnale pulito, come se si fosse solo appisolato. È di nuovo vivo, e aspetta un nome.";
export const EYE_OK = ["Un puntino che non trema, che non lampeggia, che non fa rumore. Eccolo.", "Attraversa il cielo in silenzio e sparisce nell'ombra della Terra, tutto d'un colpo."], EYE_NO = ["Quello lampeggiava di rosso: era un aereo. Qualcuno, lassù, sta mangiando noccioline.", "Era una stella. Ferma, puntuale, e un po' offesa."];
/** Per strada, quando il Belvedere passa sopra i tetti. */
export const LOOKUPS = ["ha visto passare il Belvedere: un punto bianco, senza rumore. Ha salutato con la mano.", "indica il cielo a uno sconosciuto. «È la stazione. Ci sono tre persone, lì dentro.»", "si è fermato il traffico di un marciapiede intero: tutti a guardare su, per quattro minuti.", "conta fino a duecento mentre il Belvedere attraversa il cielo. Poi torna a casa."];
export const COPY_OK = "Il foglietto è copiato. Senza la pagina giusta sono solo numeri.", COPY_NO = "Troppi buchi: con questi numeri non si va da nessuna parte. Fra due ore li ripete.";
export const PAGE_SAY = "Una pagina di cifrario. In alto, un nome:";
export const TITLES = { found: "Dodici foglietti in fila, e fra una riga e l'altra c'è un'orbita. Provi a cercarla dove non dovrebbe esserci niente. C'è." };
