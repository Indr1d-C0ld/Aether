// Le parole del robot: quello che chiede, quello che racconta quando torna, i ricordi di chi c'era prima di lui.
import type { AxisId, ErrandId, PlaceId, StyleId } from "../shared/robot.ts";

export type Opt = { t: string; d: Partial<Record<AxisId, number>>; r: string; bond?: number };
export type Talk = { id: string; q: string; o: Opt[] };
const T = (id: string, q: string, ...o: Opt[]): Talk => ({ id, q, o });
const O = (t: string, d: Opt["d"], r: string, bond = 2): Opt => ({ t, d, r, bond });

/** Ogni risposta gli resta addosso. Non ce n'è una giusta. */
export const TALKS: Talk[] = [
  T("notte", "Quando spegni la luce, dove va?", O("Resta lì, ma non si vede", { curioso: 1, tenero: 1 }, "Allora la saluto lo stesso."), O("Torna nel contatore", { testardo: 1 }, "Ecco perché la bolletta è così lunga."), O("Dormi, è tardi", { ciarliero: -2 }, "Va bene. Però ci penso piano.", 1)),
  T("viti", "Mi è avanzata una vite. È mia o di qualcun altro?", O("Tua. Tienila per quando serve", { tenero: 2 }, "La metto dove tengo le cose importanti."), O("Avanza sempre una vite", { testardo: -1, curioso: -1 }, "Allora sono normale."), O("Scopriamolo: cerca il buco", { curioso: 2 }, "Ne ho trovati quattro. Adesso ho domande nuove.")),
  T("nome", "Il nome che ho, l'hai scelto tu o c'era già?", O("L'ho scelto io, per te", { tenero: 2 }, "Allora lo tengo pulito."), O("Se vuoi puoi cambiarlo", { testardo: 1, curioso: 1 }, "No. Ormai rispondo a questo."), O("Ti stava bene addosso", { ciarliero: 1 }, "Come il coperchio. Ho capito.")),
  T("ladro", "Se di notte entra qualcuno, che cosa gli dico?", O("Niente. Guardalo bene", { ciarliero: -2, curioso: 1 }, "Lo guarderò così bene che se ne vergogna."), O("Che siamo chiusi", { testardo: 1, ciarliero: 1 }, "«Siamo chiusi.» Mi esercito."), O("Chiedigli se ha fame", { tenero: 2 }, "Abbiamo delle gallette. Non so di che anno.")),
  T("ascensore", "Ho aspettato l'ascensore mezz'ora. Poi ho capito che era un armadio.", O("Capita a tutti", { tenero: 1 }, "Grazie. L'armadio non l'ha detto a nessuno."), O("E che cosa c'era dentro?", { curioso: 2 }, "Un cappotto. Non andava a nessun piano."), O("Bisogna schiacciare il bottone", { testardo: -1 }, "L'ho schiacciato. Il cappotto ne ha uno in meno.")),
  T("gatto", "Il gatto del secondo piano mi si è seduto sopra. Che cosa devo fare?", O("Niente. È un onore", { tenero: 2 }, "Sono rimasto fermo quattro ore. Un onore lunghissimo."), O("Spostati piano", { testardo: -1 }, "Mi sono spostato. È venuto anche lui."), O("Fagli capire chi comanda", { testardo: 2, tenero: -1 }, "Fatto. Comanda lui.")),
  T("sogno", "Ho sognato di essere un tostapane. Era bello.", O("Raccontami", { ciarliero: 2 }, "Entrava il pane. Usciva il pane. Però diverso."), O("In parte lo sei", { curioso: 1 }, "Lo sospettavo dalle briciole."), O("I robot non sognano", { tenero: -2, testardo: 1 }, "Allora chi era quello con il burro?", 0)),
  T("bugia", "Il portinaio mi ha chiesto dove sei di notte. Ho detto «in biblioteca». È una bugia?", O("È una cortesia", { ciarliero: 1, tenero: 1 }, "Ne farò altre, di cortesie."), O("Sì, ma è stata utile", { curioso: 1, testardo: -1 }, "La segno fra quelle utili. È una lista corta."), O("Di' sempre la verità", { testardo: 2 }, "Va bene. Allora domani glielo spiego. Porto il disegno.")),
  T("scala", "Le scale vanno più su o più giù?", O("Dipende da dove sei", { curioso: 1, testardo: -1 }, "Quindi mentono."), O("Su", { testardo: 1 }, "Lo pensavo anch'io. Il signore del terzo no."), O("Per te è uguale", { tenero: -1 }, "Non è uguale. Giù faccio più rumore.", 1)),
  T("pioggia", "Ha piovuto e ho arrugginito una spalla. Mi dona?", O("Molto. Sembri uno che ha viaggiato", { curioso: 1, tenero: 1 }, "Dirò che era il mare."), O("Vieni qui, la sistemiamo", { tenero: 2 }, "Pizzica. Però resta lì vicino."), O("Prossima volta sta' in casa", { curioso: -2 }, "Dalla finestra la pioggia non sa di niente.")),
  T("vecchio", "Un signore alla fermata mi ha detto «ai miei tempi». Dove li tiene?", O("In tasca, con gli scontrini", { ciarliero: 1 }, "Me ne ha fatto vedere uno. Era del 1962."), O("Se glielo chiedi te li racconta", { tenero: 1, curioso: 1 }, "Ho perso tre autobus. Ne valeva la pena."), O("Non si parla con chi non si conosce", { ciarliero: -2 }, "Ma se non ci parlo non lo conosco.")),
  T("paura", "Ho paura del frullatore. È grave?", O("Fa paura anche a me", { tenero: 2 }, "Allora siamo in due contro uno."), O("Guardalo da spento", { curioso: 2 }, "Da spento è solo un vaso arrabbiato."), O("Sei più forte tu", { testardo: 2 }, "Gliel'ho detto. Non ha risposto. Ho vinto.")),
  T("resto", "Il giornalaio mi ha dato dieci crediti in più. Li ho riportati e lui ha riso. Perché?", O("Perché non succede mai", { tenero: 1, testardo: 1 }, "Allora domani ripasso e succede ancora."), O("Dovevi tenerli", { tenero: -2 }, "Mi pesavano da una parte. Camminavo storto."), O("Era contento", { ciarliero: 1, tenero: 1 }, "Il contento fa un rumore strano, nei giornalai.")),
  T("lavoro", "Tu che lavoro fai, di preciso?", O("Apro porte", { curioso: 1 }, "Come il citofono! Siamo colleghi."), O("È complicato", { ciarliero: -1 }, "Lo dicono tutti quelli del quarto piano."), O("Aiuto chi me lo chiede", { tenero: 1 }, "E chi non te lo chiede? Va bene, ci penso io.")),
  T("mosca", "C'è una mosca da ieri. Le ho dato un nome.", O("Quale?", { ciarliero: 1, curioso: 1 }, "Direttrice. Va avanti e indietro e non è mai contenta."), O("Apri la finestra", { testardo: -1 }, "Aperta. È uscita, ha guardato fuori, è rientrata."), O("Durano poco, le mosche", { tenero: 1 }, "Allora oggi le leggo il giornale.")),
  T("specchio", "Nello specchio c'è uno uguale a me, ma con la scritta al contrario.", O("È tuo cugino", { ciarliero: 1 }, "L'ho invitato. Ha invitato me nello stesso momento."), O("Sei tu", { curioso: 1 }, "Pensavo di essere più alto."), O("Non fidarti", { curioso: -1, testardo: 1 }, "Infatti ogni volta che mi giro, si gira.")),
  T("lista", "Ho fatto la lista delle cose che non so. È finita la carta.", O("Te ne compro altra", { curioso: 2 }, "A quadretti, se si può. Sono cose precise."), O("Comincia dalla prima", { testardo: 1, curioso: 1 }, "La prima è: «perché». Forse l'ho scritta larga."), O("Nessuno sa tutto", { tenero: 1 }, "Questo non era sulla lista. Lo aggiungo di lato.")),
  T("silenzio", "Oggi non hai detto niente per sei ore. Le ho contate. Erano tutte uguali?", O("Pensavo", { ciarliero: -1 }, "Si sentiva. Fa un ronzio."), O("Scusa. Raccontami tu", { ciarliero: 2, tenero: 1 }, "Allora: alle nove è passato un piccione. Alle nove e due è ripassato."), O("Alcune erano più lunghe", { curioso: 1, tenero: 1 }, "Lo sapevo. La quarta, vero?")),
  T("mare", "Il mare è acceso anche quando non c'è nessuno?", O("Sempre", { tenero: 1, curioso: 1 }, "Che spreco bellissimo."), O("Un giorno ci andiamo", { tenero: 2 }, "Porto l'ombrello. Anzi, porto te."), O("Ti arrugginiresti", { curioso: -1 }, "Si può arrugginire per molto meno.")),
  T("regole", "Se una regola è scritta male, vale lo stesso?", O("Le regole sono regole", { testardo: 2, curioso: -1 }, "Anche «vietato l'accesso hai non addetti»? Io non ho addetti."), O("Dipende da chi l'ha scritta", { curioso: 1 }, "Allora prima chiedo la firma."), O("Vale finché qualcuno la rilegge", { ciarliero: 1 }, "Sto rileggendo tutto il palazzo.")),
  T("posta", "È arrivata una lettera per chi abitava qui prima. L'ho messa vicino al termosifone, così non prende freddo.", O("Troviamo a chi mandarla", { curioso: 1, tenero: 1 }, "Ho già chiesto a undici cognomi."), O("Lasciala lì", { ciarliero: -1 }, "Ogni tanto le dico che ore sono."), O("Rimettila nella buca", { testardo: -1 }, "È tornata. Credo che le piaccia qui.")),
  T("forte", "Ho spostato il frigorifero di quattro centimetri. Non serviva, ma adesso so che posso.", O("Bravo. Ora rimettilo a posto", { testardo: -1 }, "Tre centimetri li ho rimessi. Uno è mio."), O("E dietro, che cosa c'era?", { curioso: 2 }, "Una biglia, due tappi e il 1987."), O("Sei fortissimo", { testardo: 1, tenero: 1 }, "Lo dirò al frigorifero, ma con garbo.")),
  T("addio", "Le persone, quando se ne vanno, dicono «ci vediamo». Poi alcune non si vedono. Era un errore?", O("Era una speranza", { tenero: 3 }, "Allora lo dico anch'io. Lo dico sempre."), O("A volte sì", { curioso: 1 }, "Lo segno con la matita, così si può cancellare."), O("Tu però mi vedi", { tenero: 1, ciarliero: 1 }, "Sì. Controllo spesso.")),
  T("vittoria", "Se sul ring faccio cadere uno, poi lo posso aiutare a rialzarsi?", O("Dopo il gong, sempre", { tenero: 2 }, "Mi avvicino già mentre suona."), O("Prima vinci", { testardo: 2 }, "Prima vinco. Poi chiedo come sta."), O("È il regolamento migliore", { ciarliero: 1, tenero: 1 }, "Lo scrivo sul mio cartoncino, dietro.")),
  T("piccione", "Un piccione mi segue da martedì. Credo che sia della Guardia.", O("Fagli perdere le tracce", { curioso: 1, testardo: 1 }, "Ho girato l'isolato otto volte. Era già lì, seduto."), O("Offrigli del pane", { tenero: 1, ciarliero: 1 }, "Ha parlato subito. Ma non ho capito niente."), O("È solo un piccione", { curioso: -1 }, "È quello che direbbe un piccione della Guardia.")),
  T("aggiusta", "Quando mi aggiusti, dove finisce la parte che non andava?", O("In una scatola, con la data", { tenero: 1 }, "Posso vederla, ogni tanto? Eravamo amici."), O("Diventa pezzi per qualcun altro", { tenero: 1, curioso: 1 }, "Quindi sono in giro. Mi saluto, se mi incontro."), O("Non finisce: cambia", { curioso: 1, ciarliero: -1 }, "Come il pane.")),
  T("tempo", "L'orologio della cucina va avanti di sei minuti. Lui sa qualcosa?", O("Ha solo fretta", { ciarliero: 1 }, "Gli ho detto che lo aspettiamo."), O("Rimettilo", { testardo: 1, curioso: -1 }, "Rimesso. Adesso ha la faccia di uno che ha perso il treno."), O("Forse sì. Tienilo d'occhio", { curioso: 2 }, "Se fra sei minuti succede qualcosa, te lo dico adesso.")),
  T("regalo", "Ti ho portato un sasso. Non fa niente. È per quello che mi piace.", O("Lo metto sulla scrivania", { tenero: 3 }, "Vicino alla lampada, se può. Gli piace vedere."), O("Dove l'hai trovato?", { curioso: 2 }, "Fra gli altri. Era quello che non spingeva."), O("È un sasso", { tenero: -2 }, "Sì! L'hai riconosciuto subito.", 1)),
];

// ------------------------------------------------------------------ chi c'era prima
/** Dodici ricordi, uno per volta e sempre in quest'ordine: non sono suoi, erano già nei pezzi. */
export const MEMORY = [
  "Una stanza bassa, odore di colla. Qualcuno conta le viti ad alta voce e ne salta sempre una: «dodici, tredici, quindici».",
  "Una bambina con il grembiule a quadretti mi mette un cappello di giornale. «Adesso sei il direttore», dice. Prendo servizio.",
  "Sul muro c'è scritto «Laboratorio Tarassaco, giocattoli e riparazioni». Il laboratorio è un garage. L'automobile dorme fuori.",
  "Mi chiamano Tredici perché quel numero manca sempre. La signora del garage dice che così, almeno, da qualche parte c'è.",
  "Imparo a portare il caffè senza rovesciarlo. Il quarantunesimo giorno ci riesco. Battono le mani, e lo rovescio.",
  "Arriva un uomo con una valigetta e un contratto. Vuole mille di me, tutti uguali, che non facciano domande. La signora gli offre il caffè. Lo porto io. Lo rovescio.",
  "Di notte parlano piano. Il garage costa troppo. La bambina ascolta dalle scale e io ascolto lei. Non diciamo niente a nessuno dei due.",
  "«Se lo vendiamo intero, lo smontano e lo copiano.» «Se lo teniamo, ce lo portano via.» Poi la bambina dice: «E se lo regaliamo a tutti?»",
  "Una scatola per ogni pezzo. Su ogni scatola un nome: il lattaio, la maestra, il giostraio, il custode del museo. Ventitré scatole. La mia testa va per ultima.",
  "«Non è rompere», dice la signora, con il cacciavite in mano. «È mettere al sicuro. Un pezzo qui e uno là, finché qualcuno non ha voglia di rimetterli insieme.»",
  "L'ultima cosa che vedo è il cappello di giornale. Dentro, a matita, in stampatello: «IL DIRETTORE TORNA SUBITO».",
  "Poi buio, un cassetto, una soffitta, un mercato. E un giorno una luce, un banco, e delle mani che non conosco, che contano le viti. Non ne saltano nessuna.",
] as const;
export const MEMORY_LATE = "Un ricordo che ha già. Lo riguarda lo stesso, dal principio alla fine.";
export const TALE_READY = "I dodici ricordi stanno in fila. La bambina con il grembiule adesso ha sessant'anni, e un negozio di cartoleria. L'insegna dice «Tarassaco».";
export const TALE: { id: string; t: string; r: string; line: string }[] = [
  { id: "porta", t: "Accompagnalo alla cartoleria", r: "Lei lo guarda a lungo, poi va nel retro. Torna con un cappello di giornale, ingiallito, piegato bene. «Il direttore ha fatto tardi», dice. Lui se lo mette. «C'era traffico.»", line: "Sono passato in ufficio. Mi avevano tenuto il posto." },
  { id: "lettera", t: "Falle scrivere una lettera da lui", r: "Ci mette tre giorni e nove cartoncini. Dice: «Gentile bambina, sono tornato subito, come c'era scritto. Adesso lavoro da un'altra parte. Il caffè non lo rovescio quasi più.» La risposta arriva in una busta a quadretti. Non te la fa leggere.", line: "Ho ricevuto posta. Posta mia." },
  { id: "tredici", t: "Chiedigli chi vuole essere", r: "Ci pensa una notte intera, con le spie basse. «Tredici era una persona bravissima», dice al mattino. «Però questo nome qui me l'hai dato tu, e le viti le hai contate tutte.» Poi porta il caffè. Non ne cade una goccia.", line: "Ho scelto. Resto io, con dentro anche lui." },
];

// ------------------------------------------------------------------ le uscite
export const BORN = ["Una spia si accende, poi l'altra. Ti guarda. «Ah», dice. «Eri tu a fare tutto quel rumore.»", "Fa un passo, ci pensa, ne fa un altro. «Funziona anche il secondo», annuncia.", "Resta fermo un minuto intero. Poi, piano: «È sempre così luminoso, o è una festa?»"];
export const ERR_OK: Record<ErrandId, string[]> = {
  guardia: ["Notte tranquilla. Ha contato i passi sulle scale: centoquattordici, tutti di gente del palazzo.", "Ha tenuto d'occhio la porta. La porta, dice, si è comportata bene.", "Alle tre ha sentito un rumore. Era il frigorifero. Si sono chiariti."],
  vedetta: ["Si è messo fra due bidoni ed è rimasto lì. Nessuno guarda due volte un bidone in più.", "Ha disegnato quello che ha visto, con le proporzioni sbagliate e gli orari giusti.", "Una signora gli ha infilato in bocca una lettera. L'ha spedita, poi ha continuato a guardare."],
  cassonetti: ["Torna sporco e felicissimo.", "Ha fatto amicizia con il signore dei rottami. Si sono scambiati le viti.", "Ha rimesso in ordine tutto quello che non gli serviva. Il mercatino ringrazia."],
  visita: ["Ha ascoltato per tutto il tempo. A quanto pare serviva quello.", "Gli hanno offerto un tè. L'ha tenuto in mano due ore, per educazione.", "Hanno giocato a carte. Dice di avere perso apposta. Non è vero."],
  consegne: ["Consegne fatte, tutte. Una la voleva fare due volte perché gli era piaciuta la strada.", "Ha suonato, salutato, consegnato. Un signore gli ha dato la mancia, un cane gli ha dato un parere.", "Nessun pacco perso. Uno aveva paura del buio, e l'ha portato davanti."],
  passeggiata: ["Ha camminato senza meta, che è una meta difficile da trovare.", "Ha guardato i lampioni accendersi, uno per uno. Ne ha applaudito qualcuno.", "Si è seduto su una panchina. Dopo un po' si è seduto qualcuno anche lì vicino."],
};
export const ERR_NO: Record<ErrandId, string[]> = {
  guardia: ["Si è addormentato in piedi. In sua difesa, era in piedi molto bene."],
  vedetta: ["Il custode l'ha scambiato per un estintore e l'ha appeso al muro. È tornato con il gancio.", "Si è distratto con una farfalla. Dice che la farfalla entra dal retro alle quattro."],
  cassonetti: ["Qualcuno era passato prima. Ha lasciato un bigliettino: «Complimenti, buon occhio».", "Ha trovato una cosa bellissima e l'ha restituita al padrone, che non l'aveva persa."],
  visita: ["Non era in casa. Ha fatto compagnia allo zerbino.", "Ha suonato al piano sbagliato, ma hanno insistito perché restasse."],
  consegne: ["Ha consegnato il pacco giusto alla persona sbagliata, che però si è commossa.", "Si è perso. Ha chiesto la strada a un semaforo, e ha aspettato il verde."],
  passeggiata: ["Si è bloccato davanti a una vetrina di televisori. «Parenti», ha spiegato.", "È tornato dopo un minuto. Aveva dimenticato di salutare."],
};
/** Il suo diario: una riga ogni tanto, secondo com'è fatto. */
export const LINES: Record<AxisId, [string[], string[]]> = {
  curioso: [["Oggi non ho aperto nessuna porta. Sono fiero di me.", "Meglio un angolo noto che due nuovi.", "Ho visto un buco. Sono passato dall'altra parte della strada."], ["Ho contato le finestre del palazzo di fronte. Una mi ha salutato.", "Dietro il termosifone c'è un altro termosifone. Più piccolo. Indago.", "Ho chiesto a che cosa serve la nebbia. Nessuno lo sa. Bene."]],
  ciarliero: [["Oggi: niente. Bello.", "Ho ascoltato.", "Piove."], ["Ho parlato con la cassetta della posta. È un'ottima ascoltatrice, ma ingoia tutto.", "Ho raccontato la barzelletta della vite. Cinque volte. La quinta è la migliore.", "Il postino si chiama Aurelio, ha due figlie, un ginocchio e molta fretta."]],
  testardo: [["Mi hanno detto di fare il giro lungo. Era davvero più bello.", "Il cancello era chiuso. Ho aspettato che cambiasse idea.", "Avevo ragione, ma non serviva a nessuno. L'ho messa via."], ["Il muro ha vinto il primo tempo.", "Ho detto di no a una porta girevole. Tre volte. Alla quarta ha capito.", "La strada era sbagliata. L'ho fatta tutta lo stesso, per rispetto."]],
  tenero: [["Un ombrello mi ha urtato. L'ho guardato finché non si è chiuso.", "Non ho pianto. Era condensa.", "Hanno detto «che carino». Ho finto un corto circuito."], ["Ho coperto la bicicletta del cortile. Tremava.", "Ho lasciato il posto a una signora. Io ero in piedi. L'ho lasciato lo stesso.", "Una formica portava una briciola. Ho fermato il traffico, che ero io."]],
};
export const VAN = ["Il robot si siede sul sedile di dietro e si allaccia la cintura. Due volte.", "Il robot tiene d'occhio lo specchietto. Dice che lo specchietto tiene d'occhio lui.", "Il robot ha portato i panini. Non mangia, ma sa come si fa."];
export const GOT = ["Fra gli scarti c'era anche questo: ", "In fondo alla scatola, avvolto nel giornale: ", "Nessuno lo voleva più: "];

// ------------------------------------------------------------------ i posti
export const RUN_JOB: Record<PlaceId, string[]> = {
  cantina: ["La signora del terzo ha perso lì sotto qualcosa, nel 1974, e adesso vorrebbe saperlo.", "Dietro le damigiane c'è una scatola che nessuno ricorda di avere messo."],
  condotti: ["Qualcuno ha lasciato cadere una cosa nella grata. Si sente ancora tintinnare quando parte l'aria.", "I condotti passano sopra mezza città. Chi ci cammina impara come sono fatti i palazzi."],
  discarica: ["Dicono che sotto la giostra ci sia un robot dell'anteguerra. O una lavatrice.", "Oggi hanno scaricato l'arredo di un teatro. Domani lo pressano."],
  fabbrica: ["In fondo alla linea c'è ancora l'ultimo pezzo, mai avvitato.", "L'altoparlante annuncia la pausa ogni venti minuti. Non la fa nessuno."],
  museo: ["In vetrina c'è un pezzo con il cartellino sbagliato. Lui dice di riconoscerlo.", "Il custode lascia sempre una luce accesa per la locomotiva."],
  metro: ["Il primo treno era previsto per il 1991. In biglietteria c'è ancora il resto.", "Sul tabellone c'è una sola destinazione, e non è su nessuna mappa."],
  serra: ["Fra i cactus è cresciuta una cosa di metallo. Il giardiniere la annaffia lo stesso.", "Chi innaffia lascia le chiavi nell'annaffiatoio grande."],
  archivio: ["Cercano la pratica 13. È in fondo, dove l'acqua è più alta.", "I faldoni galleggiano in ordine alfabetico. Non chiedere come."],
  nave: ["In sala macchine c'è una luce che non risulta in nessuno schema.", "Il comandante è sceso per ultimo. Ha dimenticato il pranzo, e qualcos'altro."],
  magazzini: ["Al reparto giocattoli è rimasto tutto com'era il giorno della chiusura.", "Le scale mobili si fermano se nessuno le guarda. Bisogna guardarle."],
};
export const RUN_END = {
  fuori: ["Sbuca dalla porta di servizio con il bottino in braccio. «Permesso», dice.", "Eccolo. Ha polvere dappertutto e l'aria di chi ha una storia.", "È uscito. Si è anche pulito i piedi, ma dopo."],
  spento: ["La carica è finita a metà strada. Sei sceso tu a riprenderlo: qualcosa è rimasto per terra.", "Si è spento con educazione, di lato. Lo hai riportato su in braccio."],
  cacciato: ["L'hanno accompagnato alla porta. Lui ha ringraziato. Le tasche, però, gliele hanno svuotate.", "«Non è un giocattolo», ha detto qualcuno, richiudendo. «Infatti», ha risposto lui da fuori."],
  rotto: ["Troppe botte. È tornato a casa in una scatola, ma la scatola la teneva chiusa lui.", "Si è sentito un rumore di pentole. Poi scale. Poi un'altra volta pentole."],
  richiamato: ["Hai fischiato, è tornato. Ha lasciato tutto dov'era, in ordine."],
} as const;

// ------------------------------------------------------------------ il ring
export const RIVAL_NAMES = ["Bullone", "Sor Lattina", "Nonna Turbina", "Capitan Moka", "Zio Bidone", "Frullino", "La Contessa", "Tuono di Latta", "Ragionier Ruggine", "Scintilla", "Pentolino", "Granita", "Professor Molla", "Vite Santa", "Imbuto", "Martinetto", "Duchessa Ghisa", "Ciclamino", "Ferrovecchio", "Baffo", "Stantuffo", "Donna Caldaia", "Tric Trac", "Il Notaio", "Gelsomina", "Trombone", "Cavatappi", "Manovella", "Don Coperchio", "Lucciola", "Schiaccianoci", "Terremoto"];
export const WIN = ["L'altro è a terra e si guarda intorno. Il tuo gli porge il braccio, e se lo rimonta.", "La palestra batte i piedi. Qualcuno ha portato una trombetta, e si sente.", "«Ha vinto lui», dice l'arbitro, indicandolo con il mestolo ufficiale."];
export const LOSE = ["Finisce fuori dal ring, seduto in braccio a una signora della seconda fila. «Buonasera», dice.", "Cade composto. Si rialza più composto ancora.", "Ha perso. Chiede se si può vedere il replay. Non c'è. Allora lo rifà lui, a gesti."];
export const DRAW = ["Pari. L'arbitro lancia una moneta, la perde, e manda tutti a casa.", "Si fermano insieme, uno appoggiato all'altro. Il pubblico non sa se applaudire o coprirli."];
export const WEEK = (rank: number) => (rank === 1 ? "Primo nella Lega della latta. Il trofeo è uno scolapasta, e lui lo porta in testa." : rank <= 3 ? "Sul podio della Lega della latta. Ha chiesto se può tenere il gradino." : "La settimana della Lega è finita. Lunedì si ricomincia, tutti a zero.");
export const STYLE_BY: Record<string, StyleId> = { curioso: "ballerino", ciarliero: "teatrante", testardo: "ariete", tenero: "muro" };
