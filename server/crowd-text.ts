// Le parole della gente. Niente soggetto e niente genere: il nome sta in un'altra colonna, e le frasi vanno bene per
// chiunque. {p} è il posto, {w} l'altra persona, {t} il tempo che fa. Una frase per volta, così si traducono una per una.

/** Che cosa si vede quando qualcuno comincia a fare una certa cosa. */
export const MOMENTS: Record<string, string[]> = {
  dorme: ["spegne la luce", "stacca il modem e va a letto", "si addormenta col televisore acceso", "punta la sveglia e chiude gli occhi", "abbassa la serranda: per oggi basta così", "promette al gatto che domani andrà a letto presto"],
  sveglia: ["mette su il caffè", "apre la finestra: {t}", "accende la radio e il fornello", "cerca le chiavi da dieci minuti", "legge il giornale di ieri", "trova il latte scaduto", "ha dormito tre ore, e si vede"],
  strada: ["corre dietro all'autobus", "aspetta la metropolitana", "accende la moto al terzo tentativo", "va a piedi: {t}", "resta in coda fra i clacson", "taglia per il mercato", "perde l'ultimo tram"],
  riparo: ["aspetta che spiova sotto una tettoia", "guarda la pioggia da un portone, con altri quattro", "divide l'ombrello con chi non conosce", "corre da una tenda all'altra", "strizza la sciarpa nell'androne", "ha un giornale in testa e nessuna fretta", "guarda un tombino che gorgoglia"],
  neve: ["fa un pupazzo di neve con una scheda madre per cappello", "tira una palla di neve e prende la persona sbagliata", "scivola, si rialza, fa finta di niente", "scrive il suo nome sul cofano innevato di un'auto", "assaggia la neve", "spala il vialetto di chi abita accanto"],
  fresco: ["cerca l'ombra lungo i muri", "sta davanti al frigorifero aperto di un negozio", "mette i polsi sotto la fontana", "si sventola con un manuale", "mangia una granita sulle scale", "prende l'autobus solo per l'aria condizionata"],
  cappello: ["rincorre un cappello per mezza via", "tiene l'ombrello al contrario, e insiste", "perde tre fogli e ne riprende due", "cammina di traverso contro il vento", "salva un vaso dal davanzale", "abbraccia un lampione, per il momento"],
  lavoro: ["comincia il turno a {p}", "timbra a {p}", "accende il terminale a {p}", "trova la scrivania sepolta di carta a {p}", "arriva a {p} con dieci minuti di ritardo", "apre la posta di {p}: sessanta messaggi", "sostituisce un collega a {p}"],
  ronda: ["prende il mazzo di chiavi a {p}", "comincia il giro dei corridoi a {p}", "si siede davanti ai monitor di {p}", "firma il registro della notte a {p}", "controlla le porte di {p}, una per una"],
  giro: ["comincia il giro", "ha già tre clienti in attesa", "controlla gli ordini della giornata", "carica il furgone", "risponde al cercapersone", "attraversa la città da una parte all'altra"],
  pranzo: ["stacca mezz'ora per mangiare", "mangia un panino davanti al terminale", "prende un piatto di noodles all'angolo", "divide il pranzo con un piccione", "scende a fumare e resta a parlare", "mangia in piedi, con un occhio all'orologio"],
  cena: ["si mette a tavola", "scalda gli avanzi di ieri", "apparecchia per due", "ordina una pizza: trenta minuti o è gratis", "mangia davanti al telegiornale", "brucia la cena, di nuovo"],
  spesa: ["fa la spesa | {p}", "discute sul prezzo di un cavo | {p}", "compra pile per una settimana | {p}", "cerca un pezzo di ricambio | {p}"],
  irc: ["si collega a ReticoloNet", "entra in canale e saluta tutti", "torna in linea dopo cena", "accende il modem: nove tentativi, poi la portante", "ha qualcosa da raccontare, e lo racconta in canale"],
  bbs: ["chiama una BBS lontana", "trova occupato e riprova", "legge i messaggi di stanotte su una BBS", "risponde a una discussione di tre settimane fa", "lascia un messaggio a chi verrà dopo"],
  scarica: ["comincia uno scaricamento da sei ore", "prega che nessuno alzi la cornetta", "scarica un disco pieno di caratteri tipografici", "riprende uno scaricamento dal novantadue per cento"],
  codice: ["riapre un programma che non compila", "trova l'errore: mancava una virgola", "riscrive tutto da capo, per la quarta volta", "scrive un generatore di labirinti", "prova un algoritmo su un tovagliolo"],
  saldatore: ["scalda il saldatore", "apre un modem per vedere com'è fatto", "salda un filo e ne stacca due", "costruisce una radio con pezzi di altre tre"],
  radio: ["accende la radio a onde corte", "ascolta una stazione che legge numeri", "parla con una nave", "cerca un segnale che ieri c'era"],
  scacchi: ["muove il cavallo e aspetta la risposta", "studia un finale di torri", "perde una torre, e fa finta di niente", "ricomincia la partita con la macchina"],
  ansi: ["disegna un drago con sedici colori", "rifà il logo di una BBS", "litiga con un carattere fuori posto", "finisce un tramonto fatto di punti"],
  tracker: ["carica un campione di batteria", "cerca il giro di basso giusto", "aggiunge un'eco alla quarta traccia", "manda un pezzo a un concorso"],
  corsa: ["esce a correre: {t}", "fa due giri del parco", "corre per non pensare", "prova a battere il tempo di ieri"],
  palestra: ["va in palestra", "sale sul ring per tre riprese", "solleva pesi guardando le notizie", "nuota venti vasche"],
  cinema: ["entra al cinema a film già cominciato", "va a rivedere un film che sa a memoria", "compra due biglietti", "si addormenta al secondo tempo"],
  bar: ["ordina il solito | {p}", "si siede in fondo al bancone | {p}", "attacca discorso con uno sconosciuto | {p}", "aspetta qualcuno che è in ritardo | {p}", "racconta la stessa storia a persone diverse | {p}"],
  giochi: ["infila un gettone | {p}", "prova a battere il record | {p}", "sfida la prima persona che passa | {p}", "resta con tre vite e un gettone | {p}"],
  concerto: ["va a sentire una band sconosciuta", "entra dalla porta sul retro, col gruppo", "resta sotto il palco fino all'ultimo pezzo"],
  legge: ["finisce un romanzo in una sera", "legge un manuale da ottocento pagine", "sottolinea una frase e chiude il libro", "rilegge la stessa pagina tre volte"],
  cucina: ["mette a bollire una pentola enorme", "prova la ricetta di famiglia", "affetta cipolle ascoltando la radio", "assaggia, aggiunge il sale, assaggia ancora"],
  piante: ["annaffia le piante sul balcone", "parla con un ficus", "sposta i vasi al riparo: {t}", "pianta del basilico in una vecchia tastiera"],
  gatto: ["litiga col gatto per la sedia", "cerca il gatto sotto il letto", "trova il gatto addormentato sul modem", "apre l'ultima scatoletta"],
  tv: ["guarda una replica del 1997", "cambia canale ogni dieci secondi", "guarda le previsioni: {t}", "si addormenta sul divano"],
  cane: ["porta fuori il cane: {t}", "insegue il cane, che insegue un piccione", "si ferma a parlare con chi ha un cane uguale"],
  karaoke: ["canta la stessa canzone di sempre", "sale sul palco e si pente", "fa piangere mezzo locale", "duetta con una persona mai vista"],
  carte: ["si siede al tavolo delle carte | {p}", "bluffa con una coppia di tre | {p}", "vince una mano e perde la serata | {p}", "conta le carte sottovoce | {p}"],
  foto: ["fotografa le insegne al neon | {p}", "aspetta la luce giusta | {p}", "cambia rullino sotto un portone | {p}"],
  telefono: ["telefona a casa, dall'altra parte del mondo", "ascolta le raccomandazioni di famiglia", "dice che va tutto bene"],
  incontro: ["si vede con {w} | {p}", "aspetta {w} | {p}", "ride forte con {w} | {p}", "parla piano con {w} | {p}", "divide il conto con {w} | {p}"],
  corso: ["va al corso serale | {p}", "prende posto in prima fila | {p}", "copia gli appunti di chi ha capito | {p}"],
  visita: ["aspetta il proprio turno | {p}", "fa la fila per una ricetta | {p}"],
  colloquio: ["ha un colloquio | {p}", "ripete a mente le risposte giuste | {p}"],
  ritrovo: ["arriva al ritrovo | {p}", "saluta mezza sala | {p}", "porta qualcosa da mostrare | {p}", "aiuta a montare i tavoli | {p}"],
  colpo: ["abbassa le tapparelle e accende il modem", "stacca il telefono di casa e apre una lista di indirizzi", "ricontrolla la rotta per la terza volta"],
  questura: ["prende un caffè vicino alla questura", "si siede vicino alla questura, con le spalle al muro"],
  viaggio: ["chiude una valigia", "aspetta alla stazione", "guarda la città che si allontana", "dorme in cuccetta", "divide lo scompartimento con sei sconosciuti", "conta le stazioni che mancano"],
  trasferta: ["gira per {p} con una cartina al contrario", "è a {p}, e ha già perso l'ombrello", "compra una cartolina di {p}", "a {p} chiede indicazioni, e riceve tre risposte diverse", "cerca un telefono a {p}"],
};

/** Come ti accoglie, secondo il carattere: chi sa leggere capisce come conviene parlargli. */
export const HELLO: Record<string, string[]> = {
  secco: ["«Dimmi.»", "«Sì?»", "«Ho cinque minuti.»", "«Parla.»"],
  ciarla: ["«Non sai cosa mi è successo ieri! Siediti, siediti.»", "«Finalmente qualcuno con cui parlare. Da dove comincio?»", "«Allora, partiamo dall'inizio: era il 2031…»"],
  guardingo: ["«E tu chi saresti?»", "«Chi ti ha dato il mio nome?»", "«Prima di chiedere, dimmi chi sei.»"],
  allegro: ["«Se sei del fisco, io non esisto!»", "«Entra, entra: qui si ride ancora gratis.»", "«Ti manca solo il cappello, e saresti un detective.»"],
  fretta: ["«Cammina con me, sono in ritardo.»", "«Veloce, che il parcheggio scade.»", "«Due minuti. Uno e mezzo.»"],
  blu: ["«Ah. Sei tu. O somigli a qualcuno.»", "«Scusa, guardavo fuori.»", "«Una volta questo posto era pieno di gente.»"],
  fiero: ["«Qui dentro faccio tutto io, si nota?»", "«Vent'anni di mestiere, e mai un errore.»", "«Guarda che lavoro. Guardalo bene.»"],
  curioso: ["«Che modem hai? E da dove chiami? E perché?»", "«Aspetta, fammi indovinare cosa fai di mestiere.»", "«Raccontami una cosa che non so.»"],
};
/** Quello che ti dice se l'hai presa per il verso giusto, così così, o male. */
export const TALK_GOOD = [
  "Parlate per un'ora, e l'ora vola.", "Ti lascia un numero scritto su uno scontrino.", "«Torna quando vuoi.» E lo pensa davvero.", "Ride, e per un momento abbassa la guardia.",
  "Ti racconta una cosa che non racconta a tutti.", "«Sai che ti facevo peggio?»", "Ti offre metà di quello che sta mangiando.", "«Se ti serve qualcosa, chiedi di me.»",
];
export const TALK_SO = ["Due parole di cortesia, e poi il silenzio.", "Annuisce, ma guarda l'orologio.", "«Interessante.» Non sembra convinzione.", "Parlate del tempo.", "«Ci si vede in giro.»", "Risponde a monosillabi, ma risponde."];
export const TALK_BAD = ["«No, guarda, lasciamo stare.»", "Si volta dall'altra parte.", "«Non era una cosa da dire.»", "Chiude la conversazione, e anche la porta.", "«Ho da fare.» Non aveva niente da fare."];
/** Di cosa parla, secondo quello che sta facendo. */
export const TOPIC: Record<string, string[]> = {
  lavoro: ["«Qui la password la sanno anche i muri, ma io non ti ho detto niente.»", "«Il capo oggi è di umore nero.»", "«Hanno cambiato di nuovo il sistema, e di nuovo non funziona.»", "«Conto le ore. Ne mancano sempre quattro.»"],
  ronda: ["«La notte è lunga, e i monitor sono dodici.»", "«Alle tre passa sempre un gatto. Lo segno nel registro.»", "«Se senti un rumore, è il condizionatore. Quasi sempre.»"],
  giro: ["«Questa città, vista da qui, è un'altra cosa.»", "«Oggi ho sentito due storie buone e una vera.»", "«Tutti hanno fretta, e nessuno sa dove andare.»"],
  casa: ["«Stasera non esco: fuori c'è troppa gente.»", "«Il vicino usa il trapano. A quest'ora.»", "«Ho la linea occupata da ieri, e non so da chi.»", "«Sto risparmiando per un modem nuovo.»"],
  fuori: ["«Mi piace stare dove c'è rumore.»", "«Offro io. No, scherzo: offri tu.»", "«Qui conosco tutti, e nessuno per nome.»"],
  rete: ["«Aspetta, sto finendo di scaricare.»", "«In canale stasera sono tutti nervosi.»", "«Ho trovato un numero che risponde e non dice niente.»", "«La linea cade ogni venti minuti. Contali.»"],
  viaggio: ["«Non so quando torno.»", "«Ho una valigia e due indirizzi.»"],
  trasferta: ["«Sono via fino a stasera. Qui le finestre sono tutte più grandi.»", "«Ho sbagliato albergo, ma il caffè è buono.»", "«Domani torno. O dopodomani.»"],
};
/** Perché un privato mette in bacheca un lavoro: una frase in fondo all'incarico. */
export const MOTIVES_RED = [
  "Motivo: un licenziamento arrivato per fax.", "Motivo: una scommessa persa male.", "Motivo: vuole sapere chi hanno preso al colloquio, e perché.", "Motivo: una causa che dura da undici anni.", "Motivo: curiosità, e un po' di rancore.",
  "Motivo: un brevetto che dice di aver scritto per primo.", "Motivo: gli affitti del suo palazzo sono raddoppiati.", "Motivo: una promessa fatta in ospedale.", "Motivo: non lo dice, e paga in anticipo.", "Motivo: vuole una prova da portare a un giornale.",
  "Motivo: un'eredità sparita fra due uffici.", "Motivo: tre bollette sbagliate e la luce staccata, tre volte.", "Motivo: deve dimostrare di avere ragione.", "Motivo: ha un debito con qualcuno che non accetta contanti.", "Motivo: una vecchia amicizia finita in tribunale.",
  "Motivo: vuole l'ultima parola.", "Motivo: ha sentito il suo nome in una riunione.", "Motivo: un'idea rubata, e una migliore già pronta.", "Motivo: un abbonamento in palestra che non si riesce a disdire.", "Motivo: un vicino che lavora lì, e parcheggia sempre male.",
];
export const MOTIVES_BLUE = [
  "Motivo: nell'ultimo mese qualcuno è entrato due volte.", "Motivo: il responsabile dei sistemi è in ferie, e il sostituto ha paura del server.", "Motivo: l'assicurazione vuole vedere un certificato.", "Motivo: c'è un'ispezione, e nessuno sapeva niente.", "Motivo: ci tiene, a quel posto.",
  "Motivo: ha letto un articolo e non dorme più.", "Motivo: un concorrente sa troppe cose.", "Motivo: ha trovato un appunto con una password sotto la tastiera.", "Motivo: sua sorella lavora lì.", "Motivo: vuole dormire tranquillo almeno una notte.",
];
/** Le righe del mercato dei favori: quello che dice mentre ti aiuta. */
export const HAND_SAY: Record<string, string[]> = {
  linea: ["«Per due ore la tua linea passa da un'altra parte. Non chiedere quale.»", "«Ho invertito due cavi. Capita.»"],
  chiavi: ["«Il badge è sotto il terzo vaso. Domani non funziona più.»", "«Ho lasciato la porta sul retro aperta. Fai piano.»"],
  occhio: ["«Quel foglio? Quale foglio.»", "«È caduto nel tritacarte. Un peccato.»"],
  stampa: ["«Il tuo nome è a pagina tre. Scritto giusto.»", "«Ne parlano già tutti. L'ho detto in diretta.»"],
  voce: ["«Io non ti ho detto niente. Ma ascolta.»", "«L'ho sentito ieri sera, e da due persone diverse.»"],
  merce: ["«È caduto da un camion. Piano, così non si è rotto.»", "«Tienilo tu, io non saprei cosa farne.»"],
};
/** Colpi piccoli, di gente qualunque: com'è andata. */
export const JOB_OK = ["entra in {p} e ne esce con un file sotto il cappotto", "passa un'ora dentro {p}, e nessuno se ne accorge", "prende da {p} quello che cercava, e una graffetta", "trova aperta una porta di {p}"];
export const JOB_KO = ["fa scattare l'allarme a {p}", "sbaglia la password di {p} tre volte, e la quarta risponde qualcuno", "lascia il proprio indirizzo nel log di {p}"];
export const JOB_JAIL = ["finisce in custodia per {p}", "apre la porta, e c'è la polizia: era per {p}"];
export const BACK = ["torna in libertà, e giura che non succederà più", "torna a casa: la chiave gira ancora", "ricompare in città come se niente fosse"];
