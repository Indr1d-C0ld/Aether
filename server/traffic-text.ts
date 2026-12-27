// Le parole del cielo: che cosa si dice quando un mezzo si fa riconoscere, quando non torna qualcosa, quando qualcuno chiede aiuto.
import type { FateId, ReadId, ShapeId, VerdictId } from "../shared/traffic.ts";

export const HOOK_OK = ["Preso. Adesso ha un nome, e tu un posto dove scriverlo.", "I messaggi combaciano. È sempre lui.", "Codice, quota, nome: il cielo ha una voce in più.", "Agganciato al volo, che è il modo giusto."];
export const HOOK_PART = ["Qualche pezzo è arrivato, gli altri li ha tenuti il vento.", "Metà nome, metà fruscio. I pezzi presi restano.", "Era lì, poi un camino. Quello che hai preso resta segnato."];
export const HOOK_NO = ["Niente di pulito. La mano era da una parte e l'aereo dall'altra.", "Si accavallavano tutti. Uno alla volta, magari il prossimo."];
export const HOOK_AGAIN = "Di lui sai già tutto quello che dice. Quello che non dice si guarda dalle indagini.";
export const OLD_FRIEND = ["È di nuovo {n}. Quello con un vizio: «{q}»", "Bentornato, {n}.", "{n}, puntuale come la polvere."];
export const LOST = "Nel frattempo è sceso dietro l'orizzonte.";

export const SKY_NONE = ["Nessuno, per ora. Le nuvole, che non dichiarano niente.", "Un piccione, due piccioni, un'antenna. Nessun aereo.", "Il cielo è libero. A quest'ora capita."];
export const NAME_OK = ["Sì. Quelle ali non le ha nessun altro.", "Giusto, e senza guardare lo schermo.", "Lui. La coda non mente.", "Riconosciuto prima che finisse dietro il campanile."];
export const NAME_NO = ["No: guarda dove stanno i motori.", "Simile, ma la coda è un'altra.", "Da quella distanza lo direbbero in molti. Sbagliando."];
export const NAME_LAST = "Era un {m}. La prossima volta lo saprai da lontano.";
export const SHOT_OK = ["Scattata. Si contano i finestrini.", "Dentro l'inquadratura, a fuoco, con un po' di sole sulla fascia.", "Questa si appende."];
export const SHOT_MID = ["C'è, un po' storto. Come certi ricordi.", "Buona, se si tiene lontana dagli occhi."];
export const SHOT_NO = ["Un bel cielo. In un angolo, una coda.", "Mossa. Potrebbe essere un pesce.", "Hai fotografato il davanzale, con molta decisione."];
export const HEARD_FOG = ["Con questa nebbia si va a orecchio. La tromba di legno serve a questo.", "Non si vede. Si sente, però, e ogni motore ha il suo accento."];

export const READ_YES: Record<ReadId, string> = {
  giro: "La traccia dice: {x}.", registro: "{x}", gemello: "{x}", ritardo: "{x}", eco: "{x}", vento: "{x}", macchia: "{x}", disegno: "{x}",
};
export const READ_NO: Record<ReadId, string> = {
  giro: "Rimessa sulla carta, la forma è un'altra.", registro: "Il foglio e il cielo non dicono così. Rileggili tutti e due.", gemello: "Rifai il conto: chilometri, e il tempo per farli.", ritardo: "Lì i cerchi non si toccano. Dev'esserci un punto in cui passano tutti.",
  eco: "Guarda meglio il punto dichiarato, e poi intorno.", vento: "Quella freccia va con le altre. Ce n'è una che litiga, o nessuna.", macchia: "Lì stanno ancora bene. Il centro è dove tutti si perdono.", disegno: "Aspetta la prossima curva, o immagina meglio la prima metà.",
};
export const FOUND = {
  gone: "Il registro dice che quella macchina è stata smontata nel {y}. Le viti, almeno, non volano.", fits: "Carta e cielo vanno d'accordo: quella macchina può fare quello che sta facendo.", model: "Sul foglio c'è un {m}, da {k} km/h. Quello lassù va a {j} e ha altre abitudini. Non può essere lo stesso.", owner: "Tutto in ordine, e tutto intestato a una società con una casella postale, una pianta e nessun dipendente.", high: "La quota dichiarata è oltre quello che quella macchina può fare. O ha un segreto, o ha un altimetro rotto. Di solito è l'altimetro.",
  two: "A quella distanza servirebbero {k} km/h. Sono due: uno ha il suo nome, l'altro lo ha preso.", one: "Il tempo per arrivare c'è, e ne avanza. È la stessa macchina.", there: "I cerchi si incrociano dove dice di essere. Su questo, almeno, è sincero.", away: "Il segnale parte da {k} chilometri più in là. Dove dice di essere non c'è nessuna voce.",
  echoYes: "C'è un'eco, al suo posto. Là in aria c'è del metallo.", echoNo: "Niente. Il radar guarda quel punto e vede aria.", echoOff: "Un'eco c'è, ma spostata di {k} chilometri. Il metallo è vero, l'orologio di bordo meno.", windNo: "Tutti raccontano lo stesso vento, lui compreso.", windYes: "Lassù soffia per tutti nello stesso verso, tranne che per lui. O è rotto lo strumento, o il vento se lo è inventato.",
  spot: "Al centro della macchia, a terra, c'è {p}.", doodle: "{d}. Mancava ancora un pezzo, e l'hai visto prima di tutti.", stroke: "Un pezzo di qualcosa. Da solo non vuol dire niente.", lost: "Proprio adesso uno dei tetti ha perso il segnale. I cerchi rimasti si toccano in due punti.", ever: "Demolita nel 1971. C'è la firma, c'è il timbro, c'è la fotografia del rottame.",
};
export const JAM_AT = ["un camion con troppe antenne, fermo davanti a {o}", "un cantiere che ha affittato «un dispositivo di privacy»", "la villa di qualcuno che non vuole visite dall'alto", "un vecchio ripetitore che canta fuori tono", "un convoglio con le tendine abbassate, diretto a {o}"];

export const VERDICT_YES: Record<VerdictId, string[]> = {
  regolare: ["Tutto in ordine. Scriverlo sembra poco, ma qualcuno deve pur guardare.", "Niente da segnalare, e lo dici con cognizione di causa."], guasto: ["Un guasto. In officina ringraziano, con una scatola di biscotti.", "Era lo strumento. Quasi sempre è lo strumento."],
  falso: ["Lì non c'è nessuno, e non c'è mai stato. Una voce che gira da sola.", "Un aereo fatto di sole parole. Il primo della settimana, dice chi se ne intende."], copia: ["Aveva addosso il nome di un altro. Adesso si sa.", "Due macchine, un nome. Quello vero era a colazione altrove."], muto: ["Ha spento e ha tirato dritto. L'eco però è rimasta sul foglio.", "Chi smette di dire il proprio nome, di solito, sta arrivando."], spia: ["In regola, gentile, pagato da nessuno. E guarda sempre lo stesso quartiere.", "Ore di cerchi sopra gli stessi tetti. Non cercava parcheggio."],
};
export const VERDICT_NO = { shout: "Era solo un aereo stanco. Al bollettino hanno riso, ma non tutti di cuore.", miss: "Qualcosa non tornava, e l'hai lasciato andare. Qualcun altro l'ha scritto per primo.", other: "Il problema c'era, ma non quello. Correzione a pagina sei." };
export const VERDICT_BLANK = "Il fascicolo va in archivio così com'è. Il bollettino lo pubblica senza commento.";
export const FATE_SAYS: Record<FateId, string> = { tieni: "Nel cassetto. Fuori, il cielo continua a dire nomi.", vendi: "La busta cambia tasca in un parcheggio. Nessuno guarda in su.", pubblica: "Esce sul bollettino. A metà pomeriggio lo ha già letto chi non doveva.", avvisa: "Due righe, senza firma. La risposta arriva la sera: «Grazie. Offriamo noi».", guardia: "Lo prendono, lo timbrano, dicono che lo sapevano. Però ti salutano per nome." };

export const SHAPE_WHY: Record<ShapeId, string> = { dritto: "va da un posto a un altro, senza ripensamenti", campo: "parte, arriva, e più tardi torna", tondo: "gira intorno a qualcosa, sempre alla stessa distanza", ippodromo: "un ovale lungo, ripetuto: aspetta, misura o beve", righe: "righe parallele. Fotografa, semina o conta", pista: "atterra e riparte: qualcuno sta imparando", spirale: "sale dove l'aria sale", linea: "segue una strada, un fiume o una spiaggia piena di gente", otto: "un otto, il modo più comodo di provare le due virate", deriva: "va dove va il vento", fermo: "resta lì. Ha qualcosa appeso sotto", disegno: "nessun mestiere fa curve così. Sta disegnando" };

export const BIRDS = ["Storni, a migliaia. Il radar li vede come un'idea che cambia forma.", "Gru, in viaggio. Non hanno codice, ma arrivano puntuali.", "Oche, in formazione. Danno il cambio alla prima, senza votare.", "Rondoni. Dormono in volo, il che spiega la rotta."];
export const ECHO_NAMED = "Quell'eco ha una voce: è {n}.", ECHO_ANON = "Quell'eco ha una voce, ma non l'hai ancora agganciata.", ECHO_EMPTY = "Un graffio sul vetro, o quasi.", ECHO_MUTE = "Quell'eco non dice niente. C'è, vola, e tace.";
export const CARS = ["Dichiara di volare a zero metri, a venti all'ora. È un furgone con il lampeggiante.", "«SEGUIMI», dice la scritta. Seguirlo porta al parcheggio 14.", "Uno spazzaneve. In luglio. Lo portano a fare un giro perché non si offenda."];
export const KIND_ONE = "Non risponde. Resta accanto finché serve.", EVE = "Arriva dal polo e non rallenta. Lo strumento non trova niente da correggere.";
export const EMPTY_SKY = "Oggi lassù non c'è quasi nessuno. Gli appassionati guardano lo schermo vuoto lo stesso.";

export const NIGHT_GO = "Il registratore resta acceso. La penna si muove da sola ogni volta che passa qualcuno.";
export const NIGHT_OK = ["Il rotolo di carta è arrivato al pavimento. Alcuni nomi si leggono bene.", "Ha scritto tutta la notte, con la grafia di un sismografo."], NIGHT_NO = "Il rotolo è bianco, a parte una macchia di caffè. Il caffè non era tuo.";
export const ROOF_ON = ["Una staffa, un cavo, una stretta di mano. Il cielo si allarga da quella parte.", "«Basta che non faccia rumore», dice {h}. Non ne fa."], ROOF_FAR = ["Dall'altra parte c'è {h}, con un cacciavite. Adesso hai un orecchio a {c}.", "{h} manda una fotografia storta dell'antenna e del gatto. Da {c} si sente."];
export const GUARD_COMES = "SENTINELLA è decollata, e punta verso casa tua.", GUARD_HID = "Tende tirate, spie coperte, la radio a parlare di calcio. Lassù girano venti minuti e se ne vanno.", GUARD_SEEN = "SENTINELLA è rimasta sopra i tuoi tetti. Qualcuno ha preso appunti.", SUPPORT = "SENTINELLA in arrivo. Per due ore, in città, i colpi vanno storti a chi li tenta.";
export const WANT_SAY = { sentire: ["{w}: «Cerco {x}. Mi basta sapere che esiste ancora: il codice, e sono a posto.»", "{w}: «Qualcuno ha sentito {x}? Mi manca da anni.»"], vedere: ["{w}: «{x}. Dal vero, con gli occhi. Poi me lo racconti.»", "{w}: «Ho scommesso che nessuno riconosce {x} dalla finestra. Fammi perdere.»"], foto: ["{w}: «Una fotografia di {x}, a fuoco. La cornice ce l'ho già.»", "{w}: «{x}, di profilo. È per un compleanno.»"] };
export const LIST_SAY = ["La lista d'imbarco è un foglio, e i fogli girano.", "Nomi, posti, un'allergia alle noci."];
export const MEET_USED = { usa: "Quando la notizia esce, tu l'avevi già in tasca da una settimana.", vendi: "Lo compra qualcuno che sorride poco e paga subito." };
export const MEET_CLUES = ["Il jet era a noleggio per {a}.", "Stesso campo, un'altra sera: a bordo c'era chi firma per {b}.", "Terza notte. {a} e {b}, tutti e due a {t}, dove non c'è niente da vedere. Appunto."];
export const NEWS_CHANGE = ["Ha cambiato padrone: adesso vola per {o}.", "È uscita dall'officina con {l}."], NEWS_GONE = "Non vola più. L'ultimo viaggio l'ha fatto verso un deserto con molto parcheggio.";
export const SEAT_NOTE = { empty: "Posto riservato. Non si è presentato nessuno.", taken: "A bordo. Ha salutato con un cenno." };
export const CREW = ["al comando", "accanto a chi comanda", "in cabina, con il carrello"], PAX = ["finestrino, dorme", "corridoio, guarda l'orologio", "posto in mezzo, coraggio", "legge sempre la stessa pagina", "ha un violoncello, con il suo biglietto", "parla con chi non vorrebbe", "tiene in mano un regalo", "ha paura, ma lo dice ridendo"];
export const RUNES = "Messi uno sopra l'altro, i giri fanno una carta: un colle, un sentiero, una croce.";

export const SOS_WHY = [
  { why: "Fumo in cabina. Poco, ma viene dal forno.", ask: "«Qui dietro hanno visto il fumo. Che cosa gli dico?»" }, { why: "Un motore ha smesso di fare il suo mestiere.", ask: "«Hanno sentito il silenzio da una parte. Che cosa gli dico?»" }, { why: "Gli strumenti si sono spenti tutti insieme.", ask: "«Al buio, con una torcia. Che cosa gli dico?»" }, { why: "Un passeggero sta male e serve una terra qualunque.", ask: "«La persona accanto non smette di piangere. Che cosa le dico?»" },
  { why: "Il carburante è meno di quanto dice il foglio.", ask: "«Se ne stanno accorgendo. Che cosa gli dico?»" }, { why: "Il carrello di sinistra non scende.", ask: "«Mi chiedono se è normale girare così a lungo. Che cosa dico?»" }, { why: "Ghiaccio sulle ali, più in fretta del previsto.", ask: "«Trema tutto. Che cosa gli dico?»" }, { why: "La radio di bordo sente solo te.", ask: "«Sei l'unica voce che arriva. Che cosa dico, qui dietro?»" },
];
export const SOS_WORDS = { good: ["La verità, piano: c'è un problema, c'è una pista, ci si va insieme.", "«Fra dodici minuti siamo a terra. Allacciate, e tenete la mano a chi sta accanto.»", "Quello che sai, e quello che stanno per sentire: un colpo, un rumore, poi fermi."], bad: ["Che va tutto benissimo.", "Niente. Metti un po' di musica.", "I numeri esatti, con le percentuali.", "Che di solito, in questi casi, non si sa.", "Di spostarsi tutti sul lato destro.", "Di scrivere un bigliettino."] };
export const SOS_STEP_OK = ["Ricevuto. La voce, lassù, si è fatta più lenta.", "«Va bene. Va bene così.»"], SOS_STEP_NO = ["Una pausa lunga. «Non credo che vada bene. Ci arrangiamo.»", "«…no. Un momento.» Poi, più tardi: «Fatto in un altro modo.»"];
export const SOS_END = ["A terra. Hanno fatto quasi tutto da soli, ma non erano soli. {n} persone, tutte in piedi sull'erba.", "A terra, un po' lunghi. Le ruote sono da cambiare, le {n} persone no.", "A terra, in fondo alla pista giusta. {n} persone scendono da una scaletta e una bacia l'asfalto.", "A terra come su un cuscino. {n} persone applaudono, e chi guidava chiede chi fossi."];
