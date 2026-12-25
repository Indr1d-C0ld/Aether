// Le parole del furgone: che cosa si vede da una veglia, chi bussa e che cosa rispondergli, i lavori, gli incontri lungo la strada.
// {o} una sede, {p} una persona, {q} un'altra, {c} una città. Niente che dica se una persona è un uomo o una donna.
import type { JobKind, Sense, SignId } from "../shared/van.ts";

export const SEE: Record<Sense, string[]> = {
  occhio: [
    "Attraversa senza guardare, con un sacchetto più pesante di quanto vorrebbe far credere.",
    "Si ferma davanti a una vetrina spenta e si sistema il colletto.",
    "Aspetta qualcuno: guarda l'ora ogni dieci secondi.",
    "Infila una busta in una cassetta che non è la sua.",
    "Parla con un piccione. Il piccione sembra d'accordo.",
    "Passa per la terza volta dallo stesso angolo.",
    "Conta le finestre accese, muovendo le labbra.",
    "Raccoglie un guanto e lo posa in alto, dove si vede.",
  ],
  orecchio: [
    "Parla da una cabina, piano, con la mano davanti alla bocca.",
    "Racconta tutto a qualcuno che annuisce soltanto.",
    "Detta un indirizzo a voce troppo alta.",
    "Discute a bassa voce, ma con le mani urla.",
    "Ripete una frase fra sé, come prima di un esame.",
    "Ride al telefono, poi di colpo non ride più.",
    "Saluta tre volte e non se ne va.",
    "Canticchia, e fra una strofa e l'altra dice un nome.",
  ],
  scatto: [
    "Si gira proprio sotto il lampione.",
    "Tiene in mano una fotografia vecchia, e la guarda in controluce.",
    "Stringe la mano a qualcuno che subito sparisce.",
    "Alza la testa: per un attimo il volto è tutto in luce.",
    "Apre una valigetta sul cofano di un'auto.",
    "Aspetta che spiova, sotto una tenda a righe.",
    "Legge un biglietto e lo mangia.",
    "Si guarda in uno specchietto che inquadra anche te.",
  ],
};
export const SEDE: Record<Sense, string[]> = {
  occhio: [
    "{o}: davanti al portone cambia la guardia.",
    "{o}: escono tutti insieme, tranne due finestre.",
    "{o}: qualcuno fuma sempre alla stessa porta di servizio.",
  ],
  orecchio: [
    "{o}: chi fa le pulizie si lamenta degli orari.",
    "{o}: due colleghi parlano del turno di notte.",
    "{o}: dal citofono esce una voce che detta istruzioni.",
  ],
  scatto: [
    "{o}: le luci accese disegnano la pianta del palazzo.",
    "{o}: un fattorino studia la mappa dei piani appesa all'ingresso.",
    "{o}: una tapparella è rimasta su.",
  ],
};
export const SEGNALE: string[] = [
  "Un segnale breve, sempre uguale, ogni nove secondi.",
  "Una voce legge numeri, con molta calma.",
  "Due taxi litigano su chi è arrivato prima.",
  "Una macchina parla con un'altra macchina. Nessuna delle due saluta.",
  "Musica, poi un silenzio troppo preciso, poi musica.",
  "Qualcuno prova un microfono e non si accorge che è acceso.",
];
export const PATTUGLIA: string[] = [
  "Una pattuglia gira l'angolo, a passo d'uomo.",
  "Due agenti fermano le auto in sosta, una per una.",
  "Una torcia entra ed esce dai finestrini, più vicina ogni volta.",
  "Un'auto della Guardia si ferma, abbassa il vetro, riparte pianissimo.",
];
export const GATTO: string[] = [
  "Un gatto si siede sul cofano e guarda dentro.",
  "Un gatto attraversa la strada come se fosse sua.",
  "Un gatto grande segue un gatto piccolo, con discrezione. Un collega.",
  "Un gatto ha scelto la tua ruota anteriore. È un complimento.",
];
export const GOOD: Record<Sense, string[]> = {
  occhio: [
    "Visto tutto, senza battere ciglio.",
    "Il volto, il passo, le scarpe: basta così.",
    "Una riga nel quaderno, scritta al buio e quasi diritta.",
  ],
  orecchio: [
    "Le parole arrivano intere, una dopo l'altra.",
    "Fra un tram e l'altro si sente tutto.",
    "Le bobine girano. Hai anche il sospiro finale.",
  ],
  scatto: [
    "Clic. Quello giusto.",
    "A fuoco, in luce, e nessuno si è voltato.",
    "Uno scatto solo. Ne bastava uno.",
  ],
};
export const MISS: string[] = [
  "È passato un autobus, proprio adesso.",
  "Il vetro si è appannato sul più bello.",
  "Un cane abbaia per tutto il tempo che serviva.",
  "Hai preso l'ombra. Un'ombra bellissima, ma un'ombra.",
  "Il quaderno è caduto sotto il sedile, con la penna.",
];
export const REST: string[] = [
  "Il caffè è finito, il termos no.",
  "Chiudi gli occhi per un minuto esatto. Lo sai contare.",
  "Una caramella trovata nel cruscotto. Sa di menta e di 2031.",
  "La strada respira. Anche tu.",
  "Dai un nome a ogni lampione. Quello laggiù è Ugo.",
  "Ti stiri senza far cigolare niente. È un'arte.",
];
export const HIDE: string[] = [
  "Giù, sotto il finestrino, a contare i passi degli altri.",
  "Il furgone è vuoto. Il furgone è vuotissimo.",
  "Una coperta, il buio, e il cuore che fa più rumore di tutti.",
  "Ti pieghi in quattro come una carta stradale. Riaprirsi sarà peggio.",
];
export const DODGE: string[] = [
  "Le luci scivolano sul tetto e vanno via.",
  "Una mano prova la maniglia. È chiusa. I passi si allontanano.",
  "«Qui non c'è nessuno.» Hanno ragione, da un certo punto di vista.",
];
export const SEEN: string[] = [
  "La torcia ti trova. Resta su di te un secondo di troppo.",
  "«Tutto a posto?» «Tutto a posto.» Si segnano la targa.",
  "Rallentano, guardano, ripartono. Poi rallentano di nuovo.",
];
export const LOW: string[] = [
  "Gli occhi si chiudono da soli.",
  "Le gambe non sanno più di essere gambe.",
  "Ti accorgi di aver guardato per dieci minuti un cartello.",
];
export const LEAVE: string[] = [
  "Metti in moto come chi ha finito il giro di consegne.",
  "Via, prima che la strada faccia domande.",
  "Freccia, retromarcia, ciao. Nessuno alza la testa.",
];
export const DAWN: string[] = [
  "Si spengono i lampioni. Hai visto un'intera notte passare in fila indiana.",
  "Le ore sono finite prima della strada. È stata una bella veglia.",
];
export const BURN: string[] = [
  "Qualcuno indica il furgone, poi lo indicano in quattro. Si parte.",
  "«È lì da stamattina!» La voce arriva dal terzo piano. Accendi e vai.",
  "Una folla piccola, ma molto curiosa. Lasci la piazza con dignità e in seconda.",
];
export const KNOCKOK: string[] = [
  "Un cenno, un sorriso, e i passi si allontanano.",
  "«Ah, ecco.» Il mondo torna in ordine.",
  "Ci ha creduto. Quasi ci hai creduto anche tu.",
];
export const KNOCKKO: string[] = [
  "Un silenzio. Poi: «Va bene», detto come si dice «non va bene».",
  "Guarda l'insegna, guarda te, guarda l'insegna.",
  "Se ne va camminando all'indietro.",
];
export const DRIVESAY: string[] = [
  "Parcheggi in un colpo solo, e nessuno che guardasse.",
  "Arrivo pulito: nel vano non si è spostata nemmeno una tazzina.",
  "Qualche ammaccatura in più, e una storia da raccontare.",
  "Il motore tossisce, ma il cartello dice che la città è questa.",
];
export const BROKESAY: string[] = [
  "Fumo bianco, poi silenzio. Un trattore ti riporta da dove venivi, senza fare domande.",
  "Il furgone ha deciso che bastava così. Si torna indietro al traino.",
];
export const EASYSAY: string[] = [
  "Tutta la strada a finestrino aperto, senza superare nessuno.",
  "Tre soste, due caffè, un tramonto.",
];
export const FERRYSAY: string[] = [
  "Il portellone si abbassa, le catene cantano, e sotto le ruote c'è un'altra terra.",
];
export const WASH: string[] = [
  "Secchio, spugna, canzone. L'acqua va via marrone e il colore torna.",
];
export const JOBDONE: Record<JobKind, string[]> = {
  passaggio: [
    "{p} scende, si stira e dice che è stato un bel viaggio.",
  ],
  trasporto: [
    "{p} conta le casse due volte. Tornano.",
  ],
  fragile: [
    "{p} apre, trattiene il fiato, sorride. È intero.",
  ],
  veglia: [
    "{p} sfoglia il quaderno in silenzio. Era quello che serviva.",
  ],
};
export const JOBKO: string[] = [
  "{p} apre la cassa. Dentro qualcosa tintinna, e prima non tintinnava.",
  "{p} scende senza salutare, un po' verde.",
];
export const JOBTEXT: Record<JobKind, string[]> = {
  passaggio: [
    "«Devo essere a {c}, e i treni mi mettono tristezza. C'è un posto?»",
    "«Vado a trovare mia zia a {c}. Porto i panini.»",
    "«A {c} c'è un concerto. Ho due biglietti e nessun modo di arrivarci.»",
    "«Un colloquio a {c}. Guidi piano, che mi si stropiccia la giacca.»",
    "«Voglio vedere {c} una volta sola, e arrivarci lentamente.»",
  ],
  trasporto: [
    "«Quattro casse di dischi per {c}. Pesano come ricordi.»",
    "«Mia sorella si sposta a {c}. Io ho promesso il divano.»",
    "«Dodici sedie per un teatro di {c}. Stasera sono in scena.»",
    "«Un flipper per {c}. Se si accende da solo, è normale.»",
    "«Lampade, tante, tutte per {c}. Funzionano quasi tutte.»",
  ],
  fragile: [
    "«Un acquario per {c}. Con chi ci abita.»",
    "«Una torta di sei piani per {c}. Il sesto è un'idea mia.»",
    "«Un pendolo antico per {c}. Non deve smettere di battere.»",
    "«Vetri soffiati per {c}. Il più sottile si chiama Guglielmo.»",
    "«Un castello di carte per {c}. Sì, già montato.»",
  ],
  veglia: [
    "«Vorrei sapere come sta {q}. Da lontano, senza disturbare: vista, voce e una fotografia.»",
    "«Con {q} non parlo da due anni. Mi basta sapere che ride ancora.»",
    "«{q} dice sempre che va tutto bene. Tu guarda, ascolta, e portami uno scatto.»",
    "«Sto facendo un ritratto a sorpresa di {q}. Mi serve com'è quando non posa.»",
  ],
};
/** Chi bussa, secondo l'insegna: la domanda, la risposta che torna, due che non tornano. */
export const KNOCK: Record<SignId, [string, string, string, string][]> = {
  niente: [
    ["«Scusi, è suo il furgone? È lì da un'ora.»", "«Aspetto il carro attrezzi: non parte più.»", "«Quale furgone?»", "«Un'ora? A me sembrano otto.»"],
    ["«Che cosa vende?»", "«Niente: aspetto chi sta traslocando al terzo piano.»", "«Dipende da che cosa compra.»", "«Silenzio, soprattutto.»"],
  ],
  pane: [
    ["«Avete ancora filoni?»", "«Finiti alle sei. Domani gliene tengo uno da parte.»", "«Filoni di che genere, scusi?»", "«Li sto stampando.»"],
    ["«Ma il pane di ieri era più buono!»", "«Era il lievito nuovo. Lo diremo a chi impasta.»", "«Ieri non c'ero, e nemmeno oggi.»", "«Il pane di ieri è una prova riservata.»"],
  ],
  pacchi: [
    ["«C'è qualcosa per l'interno sette?»", "«Il sette è nel giro del pomeriggio. Passi dopo le tre.»", "«Che cosa aspetta, di preciso?»", "«Il sette non risulta. Mai.»"],
    ["«Aspetto un pacco da due settimane!»", "«Allora è al deposito: con la ricevuta lo ritrovano in un minuto.»", "«Anch'io.»", "«Due settimane fa ero un'altra persona.»"],
  ],
  fiori: [
    ["«Quanto vengono le peonie?»", "«Fuori stagione, purtroppo. A maggio gliele porto io.»", "«Quelle gialle o quelle con le ruote?»", "«Le peonie sono occupate.»"],
    ["«Mi si è seccata la felce. Che faccio?»", "«Mezz'ora a bagno, poi lontano dal termosifone.»", "«La lasci parlare.»", "«Provi a spegnerla e riaccenderla.»"],
  ],
  idraulico: [
    ["«Da me gocciola il rubinetto. Può salire?»", "«Finito qui, volentieri. Intanto chiuda la valvola sotto il lavello.»", "«Gocciola verso l'alto o verso il basso?»", "«Lo ascolti: magari vuole dire qualcosa.»"],
    ["«È lei che ha chiuso l'acqua?»", "«Dieci minuti e torna. Poi la faccia correre finché è limpida.»", "«L'acqua si è chiusa da sola.»", "«Quale acqua?»"],
  ],
  luce: [
    ["«Salta sempre la corrente. Ci pensa lei?»", "«Controlliamo la linea della via: stasera dovrebbe reggere.»", "«La corrente salta perché è felice.»", "«Io la corrente non l'ho mai vista.»"],
    ["«Quel lampione lampeggia da un mese!»", "«Segnalato: domani cambiamo il portalampada.»", "«Sta trasmettendo.»", "«Un mese non è niente, per un lampione.»"],
  ],
  televisori: [
    ["«Il mio fa solo righe. È grave?»", "«Di solito è l'antenna. La giri di un quarto e aspetti.»", "«Che righe sono? Belle?»", "«Lo guardi di lato.»"],
    ["«Riparate anche i vecchi a valvole?»", "«Sono i migliori: basta avere i pezzi, e li abbiamo.»", "«Le valvole sono estinte.»", "«Solo se trasmettono il telegiornale di allora.»"],
  ],
  zanzare: [
    ["«Spruzzate anche il cortile?»", "«Stanotte tocca a voi. Tenete chiuse le finestre fino alle sette.»", "«Le zanzare sono informate.»", "«Io vengo per conto delle zanzare.»"],
    ["«Fa male al mio gatto?»", "«No, ma per sicurezza lo tenga in casa stanotte.»", "«Dipende dal carattere.»", "«Il suo gatto lavora con noi.»"],
  ],
  lavanderia: [
    ["«Avete la mia giacca grigia?»", "«Con lo scontrino gliela trovo subito, giù in negozio.»", "«Grigia prima o grigia dopo?»", "«Le giacche escono quando vogliono.»"],
    ["«Il sugo va via?»", "«Se non l'ha strofinato, sì. Acqua fredda, mai calda.»", "«Va via, ma poi torna.»", "«Noi laviamo solo il pulito.»"],
  ],
  giornali: [
    ["«C'è già l'edizione della sera?»", "«Esce alle cinque. All'edicola gliene tengono una copia.»", "«La sera l'abbiamo tolta.»", "«Che cosa vorrebbe leggere?»"],
    ["«Ieri mancava il cruciverba.»", "«Un errore di stampa: oggi ce ne sono due.»", "«Era in bianco per i più bravi.»", "«Sette verticale: furgone.»"],
  ],
  gelati: [
    ["«Un pistacchio, per favore!»", "«Il freddo riparte fra un'ora: adesso sarebbe una zuppa.»", "«Il pistacchio è un punto di vista.»", "«Gelati? Dove?»"],
    ["«Perché non suona la musichetta?»", "«In questa via si può solo dopo le quattro.»", "«La sente solo chi è pronto.»", "«Quale musichetta?»"],
  ],
  traslochi: [
    ["«Chi se ne va?»", "«Nessuno del palazzo: consegniamo un armadio e aspettiamo le chiavi.»", "«Prima o poi, tutti.»", "«Non posso dirlo. Lei?»"],
    ["«Il pianoforte passa per le scale?»", "«Si misura prima il pianerottolo: se non gira, si va dalla finestra.»", "«Se è timido, sì.»", "«Basta suonarlo più piccolo.»"],
  ],
  orchestra: [
    ["«Suonate stasera?»", "«Alle dieci, se arriva chi ha il contrabbasso.»", "«Stiamo già suonando.»", "«Suonare cosa?»"],
    ["«Mia figlia studia il violino. Consigli?»", "«Dieci minuti al giorno, tutti i giorni, e mai quando piange.»", "«Un altro strumento.»", "«Il violino studia lei.»"],
  ],
  acquario: [
    ["«Il mio pesce nuota storto.»", "«Un giorno senza mangiare, e l'acqua un po' più calda.»", "«Forse è storto l'acquario.»", "«Rispetti le sue scelte.»"],
    ["«Che cosa c'è lì dentro?»", "«Otto pesci pagliaccio per un ufficio. Dormono: parli piano.»", "«Acqua. Quasi tutta.»", "«Uno squalo, ma in ferie.»"],
  ],
  lampioni: [
    ["«Quando riaccendete la via?»", "«Appena finiamo i pali dispari. Un'oretta.»", "«La via è accesa: è lei che la vede spenta.»", "«Al buio si dorme meglio.»"],
    ["«Ma non li avevate già cambiati?»", "«Quelli bianchi, sì. Questi sono quelli caldi.»", "«I lampioni cambiano da soli.»", "«Ci siamo affezionati.»"],
  ],
};

export type CEff = { cr?: number; xp?: number; fame?: number; heat?: number; ethics?: number; near?: number; gift?: number; meet?: number; dirt?: number; fuel?: number; /** fiducia con i tre della rivista */ lone?: number };
export type COpt = { id: string; label: string; say: string; eff: CEff & { /** quanto è facile che riesca */ odds?: number; ko?: string; bad?: CEff } };
export type Card = { id: string; text: string; opts: COpt[] };
/** Gli incontri lungo la strada. */
export const CARDS: Card[] = [
  {"id": "autostop", "text": "Un cartello di cartone: «Dovunque, purché lontano». Sotto, un paio di scarpe nuove.", "opts": [{"id": "sali", "label": "Fai salire", "say": "Parla per tutta la strada, poi lascia sul sedile un indirizzo e un grazie.", "eff": {"near": 2, "xp": 8, "ethics": 1}}, {"id": "panino", "label": "Lascia un panino e una cartina", "say": "La cartina la guarda al contrario. Il panino, no.", "eff": {"cr": -10, "xp": 6, "ethics": 1}}]},
  {"id": "autogrill", "text": "Un'area di sosta aperta da sempre. La caffettiera ha più chilometri del furgone.", "opts": [{"id": "menu", "label": "Il menù del viaggio", "say": "Zuppa, torta, e il camion accanto che racconta dove sono i posti di blocco.", "eff": {"cr": -20, "heat": -6}}, {"id": "carte", "label": "Una mano a carte con chi guida di notte", "say": "Vinci tu, e nessuno se la prende.", "eff": {"odds": 0.55, "cr": 70, "ko": "Perdi, e tutti ti offrono da bere.", "bad": {"cr": -30, "xp": 6}}}]},
  {"id": "cane", "text": "Un cane segue il furgone da tre chilometri. Quando rallenti, rallenta.", "opts": [{"id": "medaglia", "label": "Leggi la medaglietta e riportalo a casa", "say": "A casa c'è una tavolata intera che piange e ride. Non ti lasciano andare senza dolce.", "eff": {"xp": 14, "ethics": 2, "cr": 40}}, {"id": "corsa", "label": "Fai una corsa con lui", "say": "Vince il cane. Non c'era dubbio.", "eff": {"xp": 8}}]},
  {"id": "gomma", "text": "Un'auto ferma con una gomma a terra e un manuale aperto alla pagina sbagliata.", "opts": [{"id": "aiuta", "label": "Dai una mano con il cric", "say": "Dieci minuti, mani nere, e una stretta di mano nera pure quella.", "eff": {"xp": 10, "ethics": 2, "cr": 30}}, {"id": "segnala", "label": "Metti il triangolo e chiama qualcuno", "say": "Arriva un carro attrezzi che ti deve un favore, a quanto pare.", "eff": {"xp": 6, "fame": 1}}]},
  {"id": "bancarella", "text": "Una bancarella in mezzo al niente: miele, cassette, e una radio che prende solo il passato.", "opts": [{"id": "miele", "label": "Compra il miele", "say": "Il vasetto dice «annata buona». Aveva ragione.", "eff": {"cr": -15, "heat": -4, "xp": 4}}, {"id": "scatola", "label": "Prendi la scatola chiusa", "say": "Dentro c'è qualcosa che a qualcuno servirà.", "eff": {"cr": -40, "gift": 1}}]},
  {"id": "posto", "text": "Luci gialle, coni, una paletta che si alza. Un posto di blocco, piccolo ma convinto.", "opts": [{"id": "documenti", "label": "Documenti e sorriso", "say": "Guardano la foto, guardano te, guardano il gatto finto sul cruscotto. Buon viaggio.", "eff": {"odds": 0.7, "xp": 8, "ko": "Il bollo è scaduto ieri. Letteralmente ieri.", "bad": {"cr": -60, "heat": 2}}}, {"id": "sterrato", "label": "Gira nello sterrato prima dei coni", "say": "Dieci minuti di polvere e un panorama che sulla statale non c'è.", "eff": {"dirt": 25, "xp": 10}}]},
  {"id": "circo", "text": "Un circo sta smontando il tendone. Manca un furgone, e sono tutti molto espressivi.", "opts": [{"id": "carica", "label": "Carica i costumi fino al bivio", "say": "Per tre giorni troverai paillettes dovunque.", "eff": {"cr": 90, "dirt": 10, "xp": 6}}, {"id": "prova", "label": "Prova il numero dei piatti", "say": "Cinque piatti su sei. Applaude anche la foca.", "eff": {"odds": 0.5, "fame": 4, "ko": "Sei piatti su sei, per terra.", "bad": {"cr": -25, "xp": 8}}}]},
  {"id": "nebbia", "text": "Nebbia fitta. In mezzo, una luce verde che si accende e si spegne con educazione.", "opts": [{"id": "segui", "label": "Segui la luce", "say": "Porta a un vecchio ripetitore, ancora vivo, dimenticato da tutte le mappe.", "eff": {"near": 3, "xp": 8}}, {"id": "aspetta", "label": "Fermati e aspetta che passi", "say": "Un'ora di silenzio bianco. Riparti con le spalle più basse.", "eff": {"heat": -7}}]},
  {"id": "nozze", "text": "Un corteo di auto con le lattine dietro. Lo sposo è nella macchina sbagliata.", "opts": [{"id": "porta", "label": "Portalo tu, in fretta", "say": "Arriva mentre dicono «se nessuno ha niente in contrario».", "eff": {"cr": 80, "fame": 2, "xp": 8}}, {"id": "lattine", "label": "Lega due lattine anche al furgone", "say": "Non eri nell'invito, ma nelle foto ci sei.", "eff": {"fame": 2, "xp": 4}}]},
  {"id": "stazione", "text": "Una stazione di servizio con l'orologio fermo e la radio accesa. Alla cassa, una tazza ancora calda.", "opts": [{"id": "pieno", "label": "Fai il pieno e lascia i soldi", "say": "Sullo scontrino, già stampato, c'è scritto «a presto».", "eff": {"cr": -15, "fuel": 18}}, {"id": "ascolta", "label": "Resta ad ascoltare la radio", "say": "Fra una canzone e l'altra, qualcuno legge coordinate.", "eff": {"near": 2}}]},
  {"id": "pecore", "text": "Quattrocento pecore attraversano. Nessuna ha fretta, e hanno la precedenza.", "opts": [{"id": "conta", "label": "Contale", "say": "Ti svegli un'ora dopo, molto meglio di prima.", "eff": {"heat": -5, "xp": 3}}, {"id": "pastore", "label": "Chiedi una scorciatoia a chi le guida", "say": "«Di là. Ma di qua è più bello.» Aveva ragione su tutte e due.", "eff": {"xp": 10, "near": 1}}]},
  {"id": "giostra", "text": "Un luna park chiuso. La ruota gira ancora, pianissimo, senza corrente.", "opts": [{"id": "sali", "label": "Sali sulla ruota", "say": "Da lassù si vedono tutte le luci della valle. Ne conti tre che non dovrebbero esserci.", "eff": {"near": 3}}, {"id": "tiro", "label": "Il tiro a segno funziona ancora", "say": "Vinci un peluche orrendo. Lo adori.", "eff": {"odds": 0.6, "gift": 1, "ko": "Il bersaglio si abbassa un attimo prima. Ogni volta.", "bad": {"xp": 5}}}]},
  {"id": "camion", "text": "Un camion ha perso metà del carico: arance, dovunque, che rotolano in discesa.", "opts": [{"id": "raccogli", "label": "Aiuta a raccoglierle", "say": "Due ore e quattro cassette dopo, il furgone profuma d'inverno buono.", "eff": {"xp": 8, "ethics": 1, "cr": 45}}, {"id": "slalom", "label": "Passa in mezzo senza schiacciarne una", "say": "Nemmeno una. Dal guardrail parte un applauso.", "eff": {"odds": 0.5, "fame": 3, "xp": 8, "ko": "Spremuta. Parecchia.", "bad": {"dirt": 35, "xp": 4}}}]},
  {"id": "guardia", "text": "Un'auto della Guardia ferma, cofano aperto, molta dignità.", "opts": [{"id": "cavi", "label": "Offri i cavi della batteria", "say": "«Non l'abbiamo mai vista.» «Nemmeno io voi.»", "eff": {"heat": -12}}, {"id": "saluta", "label": "Suona il clacson e saluta", "say": "Rispondono al saluto. Poi ci ripensano.", "eff": {"heat": 3, "fame": 3}}]},
  {"id": "pioggia", "text": "Sotto un ponte si sono fermati in sei ad aspettare che spiova. Qualcuno ha una chitarra.", "opts": [{"id": "canta", "label": "Canta anche tu", "say": "Nessuno conosce le parole. Tutti conoscono il ritornello.", "eff": {"heat": -3, "xp": 8}}, {"id": "caffe", "label": "Apri il portellone e offri il caffè", "say": "Sei tazze, sei storie. Una riguarda qualcuno che conosci.", "eff": {"meet": 1, "cr": -8, "xp": 4}}]},
  {"id": "museo", "text": "Un cartello scritto a mano: «Museo delle cose perse in viaggio». Ingresso a offerta.", "opts": [{"id": "entra", "label": "Visita il museo", "say": "Settecento guanti, tutti sinistri. In fondo, una cosa tua.", "eff": {"cr": -10, "gift": 1}}, {"id": "dona", "label": "Regala qualcosa alla collezione", "say": "Mettono il tuo nome su un cartellino. È scritto quasi giusto.", "eff": {"fame": 3, "xp": 6}}]},
  {"id": "antenna", "text": "In cima al passo c'è un traliccio che ronza. Sotto, un quaderno in una scatola di latta.", "opts": [{"id": "leggi", "label": "Leggi le firme", "say": "Quarant'anni di passaggi. Uno ha lasciato un indirizzo che esiste ancora.", "eff": {"near": 2, "xp": 6}}, {"id": "firma", "label": "Firma anche tu", "say": "Metti la data, il nome, e un consiglio sul caffè della valle.", "eff": {"xp": 10, "fame": 1}}]},
  {"id": "gara", "text": "Al semaforo si affianca un furgone identico al tuo. Chi guida fa rombare il motore.", "opts": [{"id": "corri", "label": "Accetta la sfida", "say": "Vinci di mezzo faro. Ti cede la sua medaglia di latta.", "eff": {"odds": 0.5, "fame": 4, "cr": 50, "ko": "Perdi di mezzo faro. Era un gran faro.", "bad": {"xp": 8}}}, {"id": "foto", "label": "Proponi una foto insieme", "say": "Due furgoni gemelli, due sorrisi storti. Una bella foto.", "eff": {"xp": 8, "fame": 1}}]},
  {"id": "mongolfiera", "text": "Una mongolfiera si è posata sulla corsia di destra. A bordo offrono il tè.", "opts": [{"id": "te", "label": "Prendi il tè", "say": "Ti raccontano che cosa si vede da lassù, tetto per tetto.", "eff": {"near": 3}}, {"id": "traina", "label": "Trainala fino al prato", "say": "La gente dai campanili saluta. Tu saluti i campanili.", "eff": {"cr": 70, "xp": 6}}]},
  {"id": "libro", "text": "Un baule pieno di libri con un biglietto: «Prendine uno, lasciane uno».", "opts": [{"id": "scambia", "label": "Fai lo scambio", "say": "Fra le pagine c'è un appunto che vale più del libro.", "eff": {"xp": 12}}, {"id": "dedica", "label": "Leggi solo le dediche", "say": "«A chi mi ha aspettato». Ti fermi un po' più del previsto.", "eff": {"heat": -4, "xp": 5}}]},
  {"id": "film", "text": "Una troupe gira una scena d'inseguimento. Il furgone di scena si è rifiutato di partire.", "opts": [{"id": "stunt", "label": "Guida tu, per una scena", "say": "«Buona la prima!» Nel film durerai quattro secondi.", "eff": {"cr": 110, "fame": 3, "dirt": 20}}, {"id": "pausa", "label": "Fermati al catering", "say": "Mangi accanto a un robot che si lamenta del copione.", "eff": {"heat": -3, "xp": 5}}]},
  {"id": "ponte", "text": "Un ponte vecchio con un cartello: «Uno alla volta, e con rispetto».", "opts": [{"id": "piano", "label": "Passa piano, a finestrino aperto", "say": "Sotto, l'acqua racconta qualcosa. Il ponte scricchiola, ma approva.", "eff": {"xp": 10, "heat": -2}}, {"id": "moneta", "label": "Lancia una moneta e un desiderio", "say": "La moneta ci mette tantissimo a cadere. Buon segno.", "eff": {"cr": -1, "xp": 12}}]},
];
export const cardById = new Map(CARDS.map((c) => [c.id, c]));
