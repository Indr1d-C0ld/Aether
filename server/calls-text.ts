// Le parole del centralino: chi risponde e come, che cosa si dice da dietro ogni maschera, le segreterie, le confidenze, chi chiama
// di sua iniziativa, le frasi sentite alle spine. Niente che dica se una persona è un uomo o una donna.
// {q} è un'altra persona, {c} la città.
import type { How } from "../shared/crowd.ts";
import type { AimId, BeatKind, DeskId, EndKind, MaskId, Quality, SceneId, Topic } from "../shared/calls.ts";

export const HELLO: Record<SceneId, string[]> = {
  casa: [
    "«Pronto? Aspetti, abbasso la radio.»",
    "«Sì? Chi è? Se è per la pentola, l'ho già restituita.»",
    "«Pronto. Mi scusi il rumore, è la lavatrice che fa così.»",
    "«Pronto, casa. Cioè, casa mia.»",
  ],
  letto: [
    "«Mmh. Pronto. Che ore sono? No, non me lo dica.»",
    "«Spero che sia una cosa bella, perché stavo sognando.»",
    "«Pronto… è successo qualcosa?»",
  ],
  ufficio: [
    "«Pronto, dica. Sotto voce, che qui sentono.»",
    "«Ufficio. No, il collega è fuori. È sempre fuori.»",
    "«Sì, pronto? Un attimo, che si è bloccata la stampante.»",
  ],
  bancone: [
    "«Pronto, siamo aperti. Più o meno.»",
    "«Dica pure, ma ho gente al bancone.»",
    "«Pronto! Tre e cinquanta. No, non a lei, scusi.»",
  ],
  impianto: [
    "«PRONTO? Parli forte, che qui gira tutto!»",
    "«Pronto, sala macchine. Se cerca il silenzio ha sbagliato posto.»",
    "«Sì! Un secondo, che chiudo una valvola.»",
  ],
  guida: [
    "«Pronto, sto guidando. Ho una mano libera, e mezza testa.»",
    "«Dica! Se cade la linea è la galleria.»",
    "«Pronto? È verde, è verde! Non lei. Dica.»",
  ],
  corsia: [
    "«Pronto, piano. Qui dormono tutti, tranne me.»",
    "«Sì? Ho due minuti, poi suona il campanello del nove.»",
  ],
  bar: [
    "«Pronto? PRONTO? Aspetti, esco un attimo.»",
    "«Chi è? Se deve offrire da bere, è in tempo.»",
  ],
  strada: [
    "«Pronto? Sono per strada, c'è vento.»",
    "«Sì, mi dica, cammino e ascolto.»",
    "«Pronto. Se sente abbaiare non è per lei.»",
  ],
};
export const OPEN: Record<MaskId, string[]> = {
  te: [
    "«Buongiorno, non ci conosciamo ancora bene. Volevo solo sentire una voce.»",
    "«Ciao, chiamo senza un motivo. È il motivo migliore.»",
  ],
  sbagliato: [
    "«Pronto, zia? Ah. Non è la zia, vero?»",
    "«Buongiorno, è la lavanderia? No? Che bella voce, per non essere una lavanderia.»",
  ],
  sondaggio: [
    "«Tre domande soltanto: marmellata, sì o no? È la prima.»",
    "«È per un sondaggio sul silenzio nelle case. Lei fa molto silenzio?»",
  ],
  pacco: [
    "«Ho qui un pacco a suo nome. Fa un rumore strano, tipo maracas.»",
    "«Consegne! Il pacco c'è. L'indirizzo, meno.»",
  ],
  condominio: [
    "«Sono dell'appartamento di sopra. Il soffitto suo, il pavimento mio.»",
    "«È per la perdita. Non so ancora di chi, ma una perdita c'è.»",
  ],
  smarriti: [
    "«Oggetti smarriti: abbiamo un guanto sinistro che sembra proprio il suo.»",
    "«Ha perso un ombrello? Ne abbiamo quattrocento, uno sarà suo.»",
  ],
  linea: [
    "«Assistenza della linea. Lo sente anche lei, questo fruscio? Sembra il mare.»",
    "«Chiamo per il fruscio. Se dice pronto tre volte, di solito si offende e se ne va.»",
  ],
  radio: [
    "«È in diretta! Per un prosciutto: qual è la capitale del mercoledì?»",
    "«Complimenti, è la chiamata numero mille! La novecentonovantanove l'ha presa male.»",
  ],
  biblioteca: [
    "«Biblioteca comunale. Risulta un suo libro in prestito dal 2021. Le è piaciuto, almeno?»",
    "«È per quel volume sulle felci. Lo aspettano altre due persone, con pazienza.»",
  ],
  scuola: [
    "«Non ci credo, sei tu! Terza fila, vicino al termosifone!»",
    "«Ti ricordi la gita al planetario? Chi si è perso, quella volta, ti sta parlando.»",
  ],
  contatore: [
    "«Lettura del contatore. Mi dice un numero? Anche uno che le piace.»",
    "«È per il contatore. Il suo gira al contrario, ed è molto elegante.»",
  ],
  personale: [
    "«Ufficio del personale. Abbiamo la sua pratica, e la pratica ha una macchia di caffè.»",
    "«Le manca un timbro. Non si sa quale. È per questo che manca.»",
  ],
  giornale: [
    "«Teniamo una rubrica: persone normali che non lo sono. Abbiamo pensato a lei.»",
    "«Chiamo dal giornale. No, nessuno è morto. È per una storia bella.»",
  ],
  oroscopo: [
    "«Il suo oroscopo dice: riceverà una telefonata. Visto?»",
    "«Saturno le manda a dire una cosa. L'ha detta a me, perché lei aveva altro da fare, astralmente.»",
  ],
  ristorante: [
    "«Le confermo il tavolo per due. Vicino alla finestra, lontano dal cugino.»",
    "«È per la prenotazione. Il dolce lo teniamo da parte, che finisce sempre.»",
  ],
  coro: [
    "«Siamo il coro del quartiere. Ci manca un la. Ce l'ha, lei, un la?»",
    "«Proviamo il giovedì, in una lavanderia. L'acustica è umida, ma sincera.»",
  ],
};
export const TELL: Record<MaskId, string[]> = {
  te: [
    "«Da me piove, e ho finito il pane. Però il telefono funziona.»",
    "«Ho una stanza piena di spine e nessuna idea di dove vadano.»",
    "«Una volta ho aspettato un tram per due ore. Era una fermata dipinta.»",
  ],
  sbagliato: [
    "«Sbaglio numero da anni. Così ho conosciuto mezza città.»",
    "«La zia ha un numero quasi uguale al suo. Cambia solo la zia.»",
  ],
  sondaggio: [
    "«Finora vince la marmellata. Il burro ha chiesto di ricontare.»",
    "«Mi pagano a risposta. Ieri ho guadagnato un caffè e mezzo.»",
  ],
  pacco: [
    "«Il furgone è fermo in doppia fila, e il pacco ha cominciato a ticchettare. È una sveglia, credo.»",
    "«Ieri ho consegnato un'arpa al sesto piano. A piedi. Suonava a ogni gradino.»",
  ],
  condominio: [
    "«L'ultima riunione è finita all'una. Si parlava dello zerbino.»",
    "«L'ascensore ha un'opinione su tutti. Con me si ferma sempre al tre.»",
  ],
  smarriti: [
    "«Una volta ci hanno portato una tuba. Suonava ancora, da sola, la notte.»",
    "«I guanti arrivano sempre soli. Secondo me litigano.»",
  ],
  linea: [
    "«Certi fili sono così vecchi che ricordano le telefonate. Ogni tanto ne ripetono una.»",
    "«Un fruscio così l'ho sentito solo un'altra volta. Era un gatto.»",
  ],
  radio: [
    "«Il prosciutto è vero, lo sto guardando. Mi guarda anche lui.»",
    "«La settimana scorsa ha vinto un pappagallo. Ha risposto a tutto.»",
  ],
  biblioteca: [
    "«Il libro più in ritardo è del 1978. Ormai ci mandiamo gli auguri.»",
    "«Qualcuno sottolinea tutti i libri di cucina, ma solo dove c'è scritto: aspettare.»",
  ],
  scuola: [
    "«Io facevo finta di avere il libro. Era una scatola di cereali.»",
    "«La prof di scienze chiede ancora di te. E della rana.»",
  ],
  contatore: [
    "«Ne leggo ottanta al giorno. La notte sogno gli zeri.»",
    "«C'è una casa in cui il contatore fa le fusa. Lo leggo per ultimo.»",
  ],
  personale: [
    "«Qui siamo in due, e una è la fotocopiatrice.»",
    "«Il modulo per chiedere il modulo è finito. Lo sto disegnando a mano.»",
  ],
  giornale: [
    "«La settimana scorsa abbiamo raccontato chi accende i lampioni. Hanno scritto in trecento.»",
    "«Mi hanno dato trenta righe. Con lei ne servirebbero quaranta.»",
  ],
  oroscopo: [
    "«Venere è in riunione, ma lascia detto di mettersi il cappotto.»",
    "«Io non ci credevo. Poi le stelle mi hanno trovato parcheggio.»",
  ],
  ristorante: [
    "«Lo chef ha litigato con il soufflé. Per ora vince il soufflé.»",
    "«Il tavolo sei balla un po'. Noi lo chiamiamo musica dal vivo.»",
  ],
  coro: [
    "«I bassi sono tutti fornai. Alle dieci si addormentano, ma in tono.»",
    "«L'anno scorso ci hanno applaudito in otto. Noi eravamo in dodici.»",
  ],
};
export const SAY: Record<Exclude<How, "racconta">, string[]> = {
  ascolta: [
    "«Capisco. Vada avanti, non ho fretta.»",
    "«Mh-mh.»",
    "«E poi?»",
    "«La ascolto. Davvero.»",
    "Non dici niente, ma si sente che ci sei.",
  ],
  scherza: [
    "«Guardi, se ride lei rido anch'io, e poi chi paga la chiamata?»",
    "«È quello che dice sempre il mio gatto, ma con più convinzione.»",
    "«Le faccio uno sconto: metà domande, stesso fastidio.»",
    "«Lo scriverò sulla mia lapide. In piccolo, che costa a lettera.»",
  ],
  sodo: [
    "«Ha ragione, vengo al punto.»",
    "«Trenta secondi e la lascio in pace.»",
    "«In breve: è una cosa semplice, e riguarda proprio lei.»",
    "«Niente giri di parole. Le dico com'è.»",
  ],
  complimento: [
    "«Si sente subito quando una persona sa il fatto suo.»",
    "«Con questa voce potrebbe leggere l'elenco, e starei a sentire.»",
    "«Ce ne vorrebbero dieci, come lei. Magari undici.»",
    "«Di solito, a questo punto, hanno già riagganciato. Lei no: si vede.»",
  ],
};
export const REACT: Record<Quality | "tardi", string[]> = {
  bene: [
    "Si sente una sedia che si accosta.",
    "La voce si ammorbidisce.",
    "Ride piano, dal naso.",
    "Abbassa la radio per sentirti meglio.",
    "«Ecco, così sì.»",
    "«Ma pensa.»",
  ],
  "così": [
    "«Mah. Sì, insomma.»",
    "Un cucchiaino gira in una tazza.",
    "«Se lo dice lei.»",
    "Un attimo di esitazione, poi continua.",
    "«D'accordo, d'accordo.»",
  ],
  male: [
    "Il respiro si ferma un momento.",
    "«Prego?»",
    "Una mano copre la cornetta. Qualcuno, accanto, chiede chi è.",
    "«Questa non l'ho capita. O l'ho capita troppo bene.»",
    "«Mh.»",
  ],
  tardi: [
    "Il silenzio dura un po' troppo. «È ancora lì?»",
    "«Pronto? Pronto? Ah, ecco.»",
  ],
};
export const BEAT: Record<Exclude<BeatKind, "prova">, string[]> = {
  domanda: [
    "«Sì, ma lei di preciso chi è?»",
    "«E come funziona, questa cosa?»",
    "«Mi spieghi bene, che ho capito metà.»",
    "«Aspetti: perché chiama proprio me?»",
    "«E lo fa di mestiere, o le capita?»",
    "«Che cosa dovrei fare io, di preciso?»",
    "«Me lo racconti dall'inizio, che ero in un'altra stanza con la testa.»",
  ],
  dubbio: [
    "«Non mi convince. Lei mi sembra una di quelle telefonate lì.»",
    "«Strano. Di solito mi avvisano prima.»",
    "«E chi me lo dice, che è vero?»",
    "«Il numero non lo riconosco. La voce nemmeno.»",
    "«Sento un rumore, dietro. Sembra una stanza vuota.»",
    "«L'altra volta hanno detto la stessa cosa, e poi era un materasso.»",
    "«Mia madre dice sempre: chi chiama ha bisogno. Lei di che cosa ha bisogno?»",
  ],
  sfogo: [
    "«Guardi, oggi è una di quelle giornate. Non so nemmeno da dove cominciare.»",
    "«Nessuno mi chiede mai come sto. Lei è la prima voce, da stamattina.»",
    "«Ho litigato con {q}. Per una sedia. Una sedia!»",
    "«Sono tre notti che non dormo. Il soffitto lo conosco a memoria.»",
    "«Certe volte mi sembra di parlare a un muro. Poi il muro mi dà ragione.»",
    "«A {c} non cambia mai niente, tranne i prezzi.»",
    "«Aspettavo una lettera. È arrivata, ed era per il vicino.»",
  ],
  battuta: [
    "«Se vende aspirapolvere le dico subito che la polvere, qui, è di famiglia.»",
    "«Ha chiamato nel momento giusto: stavo per lavorare.»",
    "«Il mio avvocato dice di non rispondere. Il mio avvocato è un ficus.»",
    "«Premi uno per me, due per il gatto. Il gatto è più sveglio.»",
    "«Se è la fortuna, le dica che ho cambiato casa.»",
    "«Io non ci sono. Lasci un messaggio, che glielo riferisco.»",
    "«Faccia attenzione, è contagioso: metto allegria.»",
  ],
  fretta: [
    "«Sì, sì. Faccia in fretta, che ho l'acqua sul fuoco.»",
    "«Ho un minuto. Ne sono già passati due.»",
    "«Dica, dica, che mi aspettano.»",
    "«Sta arrivando il tram. O mi convince adesso o salgo.»",
    "«Senta, ho le mani occupate e la cornetta sulla spalla.»",
    "«Al sodo, per favore.»",
  ],
  vanto: [
    "«Modestamente, qui se non ci fossi io si fermerebbe tutto.»",
    "«Lo sa che una volta mi hanno messo sul giornale? Pagina undici, ma c'ero.»",
    "«Il mio ragù l'hanno chiesto da tre palazzi.»",
    "«Ho aggiustato la radio da me. Con un cucchiaio.»",
    "«Non per dire, ma a {c} mi salutano tutti.»",
    "«Vent'anni e mai un ritardo. Uno. Ma era colpa della neve.»",
  ],
  curiosita: [
    "«E lei, di dov'è? Ha un accento che non riconosco.»",
    "«Ma quante persone chiama, in un giorno?»",
    "«E gli altri che cosa hanno risposto?»",
    "«Senta, ma è vero che sentite tutto, voi del telefono?»",
    "«Com'è la stanza da cui chiama? Mi piace immaginarla.»",
    "«Aspetti, questa la voglio sentire tutta.»",
  ],
  silenzio: [
    "…",
    "Si sente solo un orologio.",
    "Un respiro. Poi un altro.",
    "Una finestra che si chiude. Nessuna parola.",
    "Sta pensando. Si sente pensare.",
  ],
  congedo: [
    "«Be', adesso dovrei proprio andare.»",
    "«Allora siamo a posto, no?»",
    "«Mi si fredda la cena. È stato un piacere, quasi.»",
    "«Le auguro una buona giornata, eh.»",
    "«Suonano alla porta. Ci sentiamo?»",
    "«Va bene, va bene. Non la trattengo.»",
  ],
};
export const QUIZ: Record<Topic, string[]> = {
  mestiere: [
    "«Se mi conosce, mi dica: che lavoro faccio?»",
    "«Allora saprà di che cosa mi occupo.»",
  ],
  amico: [
    "«E chi le ha dato il mio numero? Un nome.»",
    "«Mi dica con chi mi si vede in giro, se è così informato, questo ufficio.»",
  ],
  tempo: [
    "«Dice che è qui vicino? Allora che tempo fa, qui?»",
    "«Guardi fuori: che cielo c'è, a {c}?»",
  ],
  passione: [
    "«Chi mi conosce sa come passo le serate. Lei lo sa?»",
    "«Una domanda sola: che cosa faccio, quando non lavoro?»",
  ],
  posto: [
    "«Ah sì? E dove lavoro, di preciso?»",
    "«Mi dica il nome del posto dove timbro. Poi parliamo.»",
  ],
};
export const QUIZSAY: Record<string, string[]> = {
  bene: [
    "«Ah. Allora è vero.»",
    "«Giusto. Mi scusi, sa, di questi tempi.»",
    "«Questo non lo sanno in molti.»",
  ],
  male: [
    "«No. No, per niente.»",
    "«Sbagliato. E adesso mi dica chi è davvero.»",
    "Una pausa lunga. Si sente una penna che prende appunti.",
  ],
};
export const GRIPE: Record<string, string[]> = {
  centralino: [
    "«Tutto il giorno a collegare gli altri. E la sera non mi chiama nessuno.»",
  ],
  reti: [
    "«Se funziona, nessuno sa che esisto. Se cade, sanno anche il mio numero di casa.»",
  ],
  elettricista: [
    "«Mi chiamano solo al buio. Mai una volta per dire: che bella luce.»",
  ],
  consulente: [
    "«Ho scritto quaranta pagine. Hanno letto la copertina.»",
  ],
  analista: [
    "«Ho detto che la porta era aperta. Mi hanno risposto: chiudi la finestra.»",
  ],
  guardia: [
    "«Dodici ore a guardare un corridoio. Il corridoio non guarda mai me.»",
  ],
  custode: [
    "«Venti piani, e l'ascensore lo rompono sempre quando ho la spesa.»",
  ],
  contabile: [
    "«Mancano undici centesimi. Da marzo.»",
  ],
  archivista: [
    "«Hanno chiesto un foglio del 2009. Poi hanno detto: ah no, era il 2010.»",
  ],
  corsia: [
    "«Stanotte ho camminato undici chilometri senza uscire dal piano.»",
  ],
  agente: [
    "«Oggi ho fatto quattro verbali. Tre erano per lo stesso piccione.»",
  ],
  tribunale: [
    "«Ho tradotto per sei ore. Alla fine si erano già messi d'accordo a gesti.»",
  ],
  pm: [
    "«Porto a casa i faldoni. Il più alto lo uso come comodino.»",
  ],
  sportello: [
    "«La fila arriva fino alla porta, e tutti hanno il numero uno.»",
  ],
  giornalista: [
    "«Avevo una notizia bellissima. Era vera, e l'hanno tolta.»",
  ],
  fotoreporter: [
    "«Quattro ore sotto la pioggia, e poi ha tolto il cappello di spalle.»",
  ],
  dj: [
    "«Mi chiedono sempre la stessa canzone. Io ce l'ho, ma dico di no per principio.»",
  ],
  musicista: [
    "«Ho suonato per undici persone. Dieci aspettavano l'autobus.»",
  ],
  bar: [
    "«Tutti mi raccontano i loro guai, e nessuno mi chiede dei miei.»",
  ],
  taxi: [
    "«Oggi tre corse. Una era per me: avevo sbagliato strada.»",
  ],
  croupier: [
    "«Quando perdono guardano me. Come se girassi io la terra.»",
  ],
  docente: [
    "«Ho spiegato per un'ora. La prima domanda è stata: possiamo aprire?»",
  ],
  matricola: [
    "«L'esame è domani, e il libro è ancora nella plastica.»",
  ],
  metro: [
    "«Vedo quattro ore di buio al giorno, e poi le facce di chi non sale.»",
  ],
  estetista: [
    "«So tutto di tutti, e non posso dire niente a nessuno.»",
  ],
  chef: [
    "«Hanno rimandato indietro la zuppa fredda perché era fredda.»",
  ],
  corriere: [
    "«Il citofono era rotto, il cane no.»",
  ],
  porto: [
    "«Da lassù si vede tutto, tranne la fine del turno.»",
  ],
  elettronica: [
    "«Me l'hanno riportato perché non si accendeva. Non aveva la spina.»",
  ],
  farmacia: [
    "«Mi chiedono qualcosa per dormire. Poi restano qui un'ora a parlarne.»",
  ],
  camion: [
    "«Novecento chilometri, e alla fine il magazzino era chiuso per l'inventario.»",
  ],
  cargo: [
    "«Ho visto quattro albe in due giorni. Troppe, anche se belle.»",
  ],
  senza: [
    "«Mi hanno detto: le faremo sapere. So già.»",
  ],
};
export const BOAST: Record<string, string[]> = {
  centralino: [
    "«Riconosco chi chiama da come respira.»",
  ],
  reti: [
    "«Ho rimesso in piedi mezza città con un cavo e una caramella.»",
  ],
  elettricista: [
    "«Se la torre dell'orologio va, è merito di questa mano.»",
  ],
  consulente: [
    "«Mi pagano per dire quello che già sanno, ma io lo dico meglio.»",
  ],
  analista: [
    "«Stanotte ne ho visti passare sei. Cinque li ho salutati per nome.»",
  ],
  guardia: [
    "«Conosco ogni scricchiolio di quel palazzo. Quello nuovo l'ho fatto riparare.»",
  ],
  custode: [
    "«Ho quarantadue chiavi e le distinguo al buio.»",
  ],
  contabile: [
    "«Il mio bilancio lo usano come esempio. Lo hanno anche incorniciato.»",
  ],
  archivista: [
    "«Trovo qualunque foglio in quattro minuti. Tre, se piove.»",
  ],
  corsia: [
    "«Il numero nove ha mangiato. Con me mangiano tutti.»",
  ],
  agente: [
    "«Ho risolto il caso della bicicletta. Quella famosa.»",
  ],
  tribunale: [
    "«So dire «non ricordo» in nove lingue.»",
  ],
  pm: [
    "«La mia ultima requisitoria l'hanno applaudita. Anche l'imputato.»",
  ],
  sportello: [
    "«Ho il timbro più veloce del piano terra.»",
  ],
  giornalista: [
    "«Quella storia dei tombini l'ho tirata fuori io.»",
  ],
  fotoreporter: [
    "«La foto del sindaco con lo starnuto. Ecco: mia.»",
  ],
  dj: [
    "«Sabato ho fatto ballare un notaio.»",
  ],
  musicista: [
    "«Una mia canzone la fischiano al mercato. Non sanno che è mia, ma la fischiano.»",
  ],
  bar: [
    "«So che cosa beve una persona prima che si sieda.»",
  ],
  taxi: [
    "«Dal porto alla collina in nove minuti. Con un pianoforte.»",
  ],
  croupier: [
    "«Mescolo sette mazzi senza guardare. Un giorno ho anche starnutito.»",
  ],
  docente: [
    "«Una mia allieva adesso manda i satelliti. Aveva quattro in fisica, con me.»",
  ],
  matricola: [
    "«Ho dormito in tutte le aule. Consiglio la C.»",
  ],
  metro: [
    "«Mi fermo a dieci centimetri dalla riga. Sempre.»",
  ],
  estetista: [
    "«Da me sono venute tre spose e una testimone in fuga.»",
  ],
  chef: [
    "«Un critico ha pianto. Era la cipolla, ma ha pianto.»",
  ],
  corriere: [
    "«Ho consegnato una torta di quattro piani, in moto, con la grandine.»",
  ],
  porto: [
    "«Poso un container su una moneta. La moneta resta dritta.»",
  ],
  elettronica: [
    "«Ho venduto un televisore a chi era venuto a vendermi il suo.»",
  ],
  farmacia: [
    "«Leggo qualunque ricetta. Anche quelle scritte in ascensore.»",
  ],
  camion: [
    "«Ho parcheggiato un bilico davanti all'opera. In retromarcia. Applausi.»",
  ],
  cargo: [
    "«Ho portato una giraffa a ottomila metri. Si è comportata benissimo.»",
  ],
  senza: [
    "«Ai colloqui, ormai, le domande le faccio io.»",
  ],
};
export const ASK: Record<AimId, string[]> = {
  chiacchiera: [
    "«E oggi, com'è andata?»",
    "«C'è una cosa che non racconta mai a nessuno?»",
    "«E quella volta, poi, com'è finita?»",
  ],
  orari: [
    "«Oggi la troviamo, più tardi?»",
    "«E domani, di solito, a che ora rientra?»",
    "«E la sera, con chi la passa?»",
  ],
  amici: [
    "«C'è qualcuno che dovrei sentire, dalle sue parti?»",
    "«Me lo presenterebbe? Basta una parola sua.»",
    "«E gli altri? Mi sembra una bella compagnia.»",
  ],
  voce: [
    "«Che cosa si dice, in giro?»",
    "«E la parte che non si dice?»",
    "«Mi racconti tutto, dall'inizio. Ho una matita.»",
  ],
  lavoro: [
    "«E lì da voi, a che ora si cambia turno?»",
    "«Dev'essere un labirinto. Lei come si orienta?»",
    "«Se passassi a trovarla, mi farebbero salire?»",
  ],
  segreto: [
    "«Non le è mai capitato di sentire qualcosa per caso?»",
    "«Resta fra noi. Che cos'era?»",
    "«E quella cosa, adesso, dov'è?»",
  ],
  mano: [
    "«Mi servirebbe un piacere. Piccolo.»",
    "«Già che c'è… un altro, un po' meno piccolo.»",
    "«E se le chiedessi quello grosso?»",
  ],
  avviso: [
    "«C'è chi chiama e finge. Volevo solo dirglielo.»",
    "«Nel dubbio, riagganci. Anche con me.»",
    "«Lo dica anche a chi ha accanto. Così fa il giro.»",
  ],
  scusa: [
    "«Quella volta, al telefono, ero io.»",
    "«Non avevo una buona ragione. Ne avevo una, ma non era buona.»",
    "«Possiamo ricominciare da pronto?»",
  ],
};
export const GIVE: Record<AimId, string[]> = {
  chiacchiera: [
    "«Bene, dai. Ho trovato un guanto. Non era mio, ma era caldo.»",
    "«Una volta ho preso un treno solo per vedere dove andava. Poi ci ho passato un mese.»",
    "«Non l'ho mai detto a nessuno: la lettera ce l'ho ancora. Chiusa.»",
  ],
  orari: [
    "«Oggi? Le dico, tanto faccio sempre le stesse cose.»",
    "«Domani è uguale a oggi, ma con il bucato.»",
    "«Le dico chi vedo, che cosa mi piace, tutto. Ha carta e penna?»",
  ],
  amici: [
    "«Provi a sentire {q}. Dica che la mando io.»",
    "«Le metto una buona parola, va bene.»",
    "«Ma sì, venga una sera. Le presento tutti, anche quelli noiosi.»",
  ],
  voce: [
    "«Si dice una cosa, al mercato. Non l'ha sentita da me.»",
    "«L'ho visto io, dalla finestra. Con questi occhi e una tisana.»",
    "«Allora: è cominciato un martedì. Si sieda.»",
  ],
  lavoro: [
    "«Alle sei cambia tutto: facce, turni, caffè.»",
    "«È facile: a sinistra dopo la pianta finta, e poi giù.»",
    "«Dica che è con me. Le lascio il mio cartellino all'ingresso.»",
  ],
  segreto: [
    "«C'è un posto che non è su nessuna guida.»",
    "«L'ho sentito attraverso il muro. I muri, qui, sono di carta.»",
    "«L'ho nascosto io, anni fa. Lo prenda lei, che io non ricordo più perché.»",
  ],
  mano: [
    "«Ma figurati. Offro io.»",
    "«Va bene, ma non lo faccio per tutti.»",
    "«Non so perché, ma di lei mi fido. Fatto.»",
  ],
  avviso: [
    "«Ah. Grazie. Non lo dice mai nessuno.»",
    "«Me lo scrivo vicino al telefono, a caratteri grandi.»",
    "«Lo dico a tutto il palazzo. Ho una scala e tanta voce.»",
  ],
  scusa: [
    "«Lo sapevo. La voce era la stessa. Vada avanti.»",
    "«Mi era dispiaciuto, sa? Però ha richiamato.»",
    "«Pronto. Chi parla?» E si sente che sorride.",
  ],
};
export const END: Record<Exclude<EndKind, "segreteria">, string[]> = {
  pulito: [
    "«Arrivederci. E richiami, se le va.»",
    "Un clic gentile. Nessuno dei due ha avuto fretta.",
    "«Buona serata. Mi ha fatto piacere, sul serio.»",
    "La linea si chiude da sola, come una porta ben oliata.",
  ],
  brusco: [
    "Hai riagganciato a metà frase. Dall'altra parte, qualcuno guarda la cornetta.",
    "Clic. Non era il momento di salutare, e si è sentito.",
    "«Pronto? Pro…» Troppo tardi.",
  ],
  smascherato: [
    "«Io non so chi sia lei, ma non è chi dice.» Clic.",
    "«Ho capito. Adesso lo racconto a tutto il quartiere.» Clic.",
    "«Che peccato. Mi stava anche simpatica, questa telefonata.» Clic.",
  ],
  stanco: [
    "«Basta, ho l'orecchio che scotta.» E riaggancia.",
    "Ha riagganciato. Forse dieci minuti fa.",
  ],
};
export const TIRED: string[] = [
    "«Senta, l'ho già salutata due volte. Buonanotte.»",
  ];
export const KNOWN: string[] = [
    "«Un momento. Questa voce l'ho già sentita. Aveva un altro nome.»",
    "«Ah, è di nuovo lei! Mi chiedevo se avrebbe richiamato.»",
  ];
export const MACHINE: string[] = [
    "«Non siamo in casa. O siamo in casa e stiamo ascoltando chi è.»",
    "«Dopo il segnale acustico, respiri. È gratis.»",
    "«Se cerca me, anch'io. Lasci un messaggio.»",
    "«Questa è la segreteria. Io sono la sua segreteria.»",
    "«Lasci detto. Se è una cosa brutta, la dica in fretta.»",
    "«Bip. No, questo ero io. Aspetti quello vero.»",
    "«Richiamo appena trovo gli occhiali e il telefono, in quest'ordine.»",
    "«Il nastro è quasi pieno, quindi sia sintetic…»",
    "«Se sente il pianoforte, è il vicino. Se è stonato, sono io.»",
    "«Siamo al mare. Non dite niente alle piante.»",
    "«Per gli auguri, premete niente. Bastano gli auguri.»",
    "«Parlate piano dopo il segnale: il gatto dorme sulla segreteria.»",
    "«Oggi non rispondo. Domani nemmeno. Giovedì vediamo.»",
    "«Se avete trovato un ombrello verde, è mio. Se è blu, è mio anche quello.»",
    "«Il numero è giusto. Siete voi che siete sbagliati. Scherzo. Bip.»",
    "«Mamma, se sei tu: sì, ho mangiato.»",
    "«Un disco intero, poi una voce: ecco, adesso potete parlare.»",
    "«Lasciate un messaggio lungo. Mi fa compagnia mentre stiro.»",
    "«Se è per i soldi, non abito più qui. Se è per restituirli, sono in cucina.»",
    "«Bip. Bip. Bip. Scusate, ho lasciato aperto il frigorifero.»",
  ];
export const CONFIDE: Record<string, string[]> = {
  secco: [
    "«A nessuno piace il mio lavoro. A me sì. Fine.»",
    "«Ho una barca. Piccola. Non ci sale nessuno.»",
    "«Sorrido. Ma prima controllo che non ci sia gente.»",
  ],
  ciarla: [
    "«Io parlo tanto perché in casa mia, da piccoli, si parlava a turno e il mio turno non arrivava mai.»",
    "«Al mercato lascio sempre una cosa sul banco, così devo tornare.»",
    "«Quando non c'è nessuno racconto la giornata al frigorifero. Annuisce, quando parte il motore.»",
  ],
  guardingo: [
    "«Ho tre serrature. La terza non chiude, ma non lo sa nessuno. Adesso lo sa lei.»",
    "«Conto i passi per le scale. Se sono dispari, torno indietro.»",
    "«Tengo un diario in codice. Ho perso la chiave nel 2031.»",
  ],
  allegro: [
    "«Rido anche ai funerali. Dentro, eh. Quasi sempre dentro.»",
    "«Ho una giacca con le paillettes. La metto per portare fuori la spazzatura.»",
    "«Una volta ho riso così forte che ha riso anche l'ascensore.»",
  ],
  fretta: [
    "«Corro da quando avevo sei anni. Non ricordo più da che cosa.»",
    "«Una volta ho guardato un fiume. Undici minuti. Il più bel ritardo della mia vita.»",
    "«Ceno in piedi. Così sembra sempre che stia per uscire.»",
  ],
  blu: [
    "«La domenica apparecchio per due. Poi sparecchio, e sto meglio.»",
    "«Tengo accesa la luce del pianerottolo. Non si sa mai chi torna.»",
    "«C'è una canzone che non ascolto. La fischio soltanto.»",
  ],
  fiero: [
    "«La medaglia che ho in salotto l'ho comprata. Ma la corsa l'ho fatta.»",
    "«Nessuno sa che ho paura del telefono. Rispondo lo stesso, tutte le volte.»",
    "«Il discorso l'ho già scritto. Mi manca il premio.»",
  ],
  curioso: [
    "«Leggo le lettere degli altri. Solo quelle nei musei.»",
    "«Ho seguito un gatto per tre isolati. Andava dal dentista.»",
    "«Ho una scatola di domande. Quando ne risolvo una, la seppellisco in giardino.»",
  ],
};
export const DESK: Record<DeskId, string[]> = {
  stazione: [
    "«Il treno delle nove è quello delle otto, o quello delle dieci?»",
    "«Ho dimenticato la suocera al binario quattro.»",
    "«Mi dice se si può salire con un violoncello? E con due?»",
    "«A che ora parte l'ultima coincidenza, per chi non crede nelle coincidenze?»",
    "«Vorrei un biglietto di sola andata, ma con calma.»",
    "«Il tabellone dice: forse. È un ritardo?»",
  ],
  ospedale: [
    "«Mio nonno ha ingoiato un bottone. Il bottone sta bene.»",
    "«A che ora si possono visitare i pazienti impazienti?»",
    "«Ho un dolore qui. No, più a sinistra. Ecco, lì.»",
    "«Mi passa il reparto? Quello con le pantofole.»",
    "«Il dottore ha detto: richiami se migliora. Richiamo.»",
    "«Cerco la stanza nove. Quella che suona sempre il campanello.»",
  ],
  giornale: [
    "«Vorrei smentire il cruciverba di ieri.»",
    "«Ho una notizia. È grossa, ha le ruote e sta in cortile.»",
    "«Avete stampato il mio necrologio. Potreste stampare che era presto?»",
    "«Un annuncio: vendo trombone, o cambio vicini.»",
    "«Mi passa chi scrive i titoli? Voglio fare i complimenti, o causa.»",
    "«La pagina otto era bianca. L'ho trovata molto sincera.»",
  ],
  biblioteca: [
    "«Cerco un libro blu. Di più non ricordo, ma era blu davvero.»",
    "«Avete qualcosa su come restituire i libri in ritardo?»",
    "«Il finale manca. Me lo può leggere lei?»",
    "«Vorrei rinnovare un prestito. Anzi, vorrei rinnovarmi io.»",
    "«Si può parlare a bassa voce anche per telefono?»",
    "«Quel romanzo in cui piove sempre. No, l'altro.»",
  ],
  teatro: [
    "«Due posti in prima fila, ma lontani fra loro.»",
    "«Il fantasma dell'opera è compreso nel biglietto?»",
    "«Ho lasciato la parrucca in camerino. È quella che canta.»",
    "«Quanto dura il terzo atto? Ho il forno acceso.»",
    "«Se applaudo dalla galleria, si sente?»",
    "«Sono la quercia del secondo atto. Stasera ho la febbre.»",
  ],
  porto: [
    "«Aspetto una nave. Grande, grigia, in ritardo.»",
    "«Il mio container canta. È normale?»",
    "«A che molo arrivano le banane? Chiedo per una scimmia.»",
    "«C'è un gabbiano che ha firmato la bolla.»",
    "«Vorrei sapere se la marea è in orario.»",
    "«La mia barca ha il motore, ma non ha più il fondo.»",
  ],
  mercato: [
    "«Quanto fa un chilo di pomodori, se li prendo simpatici?»",
    "«Il pesce di ieri era di ieri?»",
    "«Mi tiene da parte due meloni e un pettegolezzo?»",
    "«Ho comprato un cavolo, e a casa era un cappello.»",
    "«Il banco delle uova litiga ancora con quello delle padelle?»",
    "«Cerco carciofi senza spine, o spine senza carciofi.»",
  ],
  meteo: [
    "«Domani stendo le lenzuola. Voi che dite?»",
    "«Avevate promesso il sole. Io ho invitato gente.»",
    "«Quella nuvola sopra casa mia è fissa o si affitta?»",
    "«Mi fa male il ginocchio: volevo confermarvi la pioggia.»",
    "«Nevica verso l'alto. Vi risulta?»",
    "«Mi serve vento da ovest, sabato, per un aquilone.»",
  ],
  taxi: [
    "«Mi venga a prendere. Dove, glielo dico quando arriva.»",
    "«Siamo in cinque, ma uno è un materasso.»",
    "«Segua quella macchina! No, non la vedo più. Lasci stare.»",
    "«Quanto costa fino in fondo alla via? E fino a metà?»",
    "«Ho tre valigie, un pappagallo e molta fretta.»",
    "«Sono all'angolo. Quale? Quello con me sopra.»",
  ],
  radio: [
    "«Mi mettete quella canzone che fa la la la, poi si ferma?»",
    "«So la risposta del quiz! Qual era la domanda?»",
    "«Vorrei salutare tutti quelli che mi conoscono, tranne Franco.»",
    "«Il disco di prima era graffiato, o era jazz?»",
    "«Abbassate un po' la voce dell'annunciatore: ho il soufflé.»",
    "«Una dedica per chi abita sopra e balla con gli zoccoli.»",
  ],
  idraulico: [
    "«Il lavandino mi parla. Dice glu.»",
    "«Ho la doccia al terzo piano e l'acqua al secondo.»",
    "«Ho chiuso il rubinetto. Mi è rimasto in mano.»",
    "«C'è un pesce nella vasca, e io non ho pesci.»",
    "«Il termosifone fischia. La melodia è anche bella.»",
    "«Quanto ci mette ad arrivare? Io so nuotare per un'ora.»",
  ],
  comune: [
    "«Vorrei denunciare una buca. Le abbiamo dato un nome.»",
    "«Mi serve un certificato che dica che mi serve un certificato.»",
    "«Il lampione davanti a casa si accende quando starnutisco.»",
    "«Posso sposarmi il martedì? Il mercoledì ho judo.»",
    "«Hanno dipinto le strisce pedonali in verticale. Sul muro.»",
    "«A che sportello si restituisce una multa sbagliata? È bellissima, ma non è mia.»",
  ],
};
export const TAP: string[] = [
    "Un clic che non è tuo. Poi un respiro che non è di chi hai chiamato: la Guardia ascolta la tua linea.",
    "Sulla linea c'è un'eco nuova, e l'eco prende appunti. La Guardia è in ascolto.",
  ];
export const TAPSAY: Record<string, string[]> = {
  cambia: [
    "Sfili tutte le spine e le rimetti altrove. Chi ascoltava, adesso, ascolta una lavanderia.",
  ],
  taci: [
    "Copri il quadro con un lenzuolo. Per qualche ora, qui, non c'è mai stato nessuno.",
  ],
  recita: [
    "Reciti per un'ora la telefonata più noiosa del mondo: la ricetta del brodo. Dall'altra parte qualcuno sbadiglia, e stacca.",
  ],
  recitano: [
    "La ricetta del brodo era convincente. Il gatto che miagolava dentro il brodo, meno.",
  ],
  amico: [
    "«La tua linea? È un errore di numerazione. Capita. Una volta sola.»",
  ],
  tardi: [
    "La Guardia ha riempito tre quaderni. Il tuo nome non c'è, ma il quartiere sì.",
  ],
};
export const SHIFTSAY: Record<string, string[]> = {
  top: [
    "A fine turno il quadro è spento e silenzioso, come una città che ha detto tutto.",
  ],
  good: [
    "Hai le dita che sanno di ottone. È andata bene.",
  ],
  mid: [
    "Qualcuno ha chiesto un taxi e ha parlato con un bibliotecario. Si sono trovati simpatici.",
  ],
  bad: [
    "Dal porto chiamano per dire che il pesce non ha bisogno di un idraulico.",
  ],
};
export const JOBTEXT: Partial<Record<AimId, string[]>> = {
  chiacchiera: [
    "«{q} non esce da giorni. Ci farebbe lei due parole? Basta una voce.»",
    "«Per il compleanno di {q} vorrei una telefonata bella. Io al telefono balbetto.»",
  ],
  orari: [
    "«Voglio fare una sorpresa a {q}, ma non so mai quando torna a casa.»",
    "«Ho un ombrello di {q} da tre mesi. Quando posso trovare qualcuno in casa?»",
  ],
  amici: [
    "«Cerco una quarta persona per le carte. {q} conosce mezzo mondo.»",
    "«{q} ha un'amicizia che ripara orologi, credo. Mi serve un nome.»",
  ],
  voce: [
    "«Al mercato dicono una cosa, e {q} la sa meglio di tutti.»",
    "«Ho mezza storia. L'altra metà ce l'ha {q}, e non lo sa.»",
  ],
  segreto: [
    "«{q} nasconde un regalo, o un guaio. Vorrei sapere quale dei due.»",
    "«C'è una cosa che {q} non mi dice da un anno. A una voce nuova, forse sì.»",
  ],
  mano: [
    "«{q} potrebbe farmi un favore, ma abbiamo litigato per una sedia.»",
    "«Mi serve un piacere da {q}. Se lo chiedo io costa il doppio.»",
  ],
  avviso: [
    "«Avvisi {q}, per favore: risponde a tutti, e si fida di tutti.»",
    "«Qualcuno ha chiamato {q} fingendo di essere me. Io non chiamo mai.»",
  ],
};
export const JOBDONE: string[] = [
    "«Lo sapevo che bastava una telefonata.»",
    "«Grazie. Le ho lasciato qualcosa sotto lo zerbino.»",
    "«Che voce ha usato? No, non me lo dica.»",
  ];
export const HARDTEXT: string[] = [
    "«Non risponde a nessuno, e quando risponde fa le domande.» Chi ci riesce, questa settimana, ha un premio.",
    "Un numero che i centralinisti si passano sottovoce. Riaggancia a tutti, di solito alla seconda frase.",
  ];

// ------------------------------------------------------------------ chi chiama
export type REff = { trust?: number; cr?: number; tap?: number; fame?: number; xp?: number; heat?: number; ethics?: number; /** si conosce anche {q} */ meet?: number; gift?: number; near?: number; news?: number; mask?: MaskId };
export type ROpt = { id: string; label: string; say: string; eff: REff & { /** quanto è facile che riesca */ odds?: number; ko?: string; bad?: REff } };
/** who: any, friend, null (non si sa chi è), trade:… o hobby:… */
export type Ring = { id: string; who: string; text: string; opts: ROpt[] };
export const RINGS: Ring[] = [
  { id: "notte", who: "any", text: "«Non ho sonno, e ho fatto un numero a caso. È uscito il suo. Ha cinque minuti?»", opts: [
    {"id": "resta", "label": "Resta in linea", "say": "Parlate di lampioni e di minestre. Alla fine qualcuno sbadiglia, e non sei tu.", "eff": {"trust": 6, "xp": 8}},
    {"id": "fiaba", "label": "Racconta una storia", "say": "«E il lampione?» «Il lampione imparò.» Dall'altra parte, un respiro lento.", "eff": {"trust": 8, "heat": -3}},
    {"id": "no", "label": "Consiglia la camomilla", "say": "«Già fatto. Ma grazie.»", "eff": {"trust": 1}},
  ] },
  { id: "guardia", who: "null", text: "«Buonasera, Guardia. Un controllo di routine: questo numero risulta spento da nove anni.»", opts: [
    {"id": "spento", "label": "«Infatti è spento»", "say": "Una pausa. «Ah. Allora a posto.» E segnano una crocetta.", "eff": {"tap": -12, "xp": 10, "odds": 0.65, "ko": "«E allora con chi sto parlando?» Ottima domanda.", "bad": {"tap": 14}}},
    {"id": "pizza", "label": "«Pizzeria, dica»", "say": "Ordinano quattro margherite. Adesso bisogna mandarle, ma nessuno fa più domande.", "eff": {"cr": -60, "tap": -20}},
    {"id": "clic", "label": "Riaggancia", "say": "Non hanno sentito niente. Di solito, chi non ha niente da dire lo dice.", "eff": {"tap": 6}},
  ] },
  { id: "bambino", who: "null", text: "«Pronto, Babbo Natale? Sono in anticipo o in ritardo?»", opts: [
    {"id": "si", "label": "«In orario perfetto»", "say": "L'elenco dura undici minuti. Al settimo c'è un sottomarino.", "eff": {"xp": 15, "ethics": 2, "heat": -3}},
    {"id": "elfo", "label": "«Le passo un elfo»", "say": "La voce da elfo ti viene benissimo. È la cosa che ti preoccupa.", "eff": {"xp": 12, "fame": 1}},
  ] },
  { id: "pizza", who: "any", text: "«Due capricciose e una birra, via dei Fili quattro. Fra quanto?»", opts: [
    {"id": "ordina", "label": "Prendi l'ordine e giralo", "say": "La pizzeria ringrazia, il cliente anche. Resta una fetta anche per te.", "eff": {"cr": 70, "trust": 3}},
    {"id": "sbagliato", "label": "«Ha sbagliato numero, ma buona scelta»", "say": "«Lo so. Qui vicino fanno solo zuppa.»", "eff": {"trust": 3, "xp": 5}},
  ] },
  { id: "amore", who: "any", text: "«Volevo chiamare {q}, ma ho perso il coraggio a metà del numero. E ho trovato lei.»", opts: [
    {"id": "prova", "label": "Fai la prova generale", "say": "La quarta volta suona quasi naturale. «Adesso chiamo. No. Sì.»", "eff": {"trust": 9, "meet": 1}},
    {"id": "collega", "label": "Collega le due linee", "say": "«Pronto?» «Pronto?» Silenzio. Poi ridono insieme, e tu sfili la cuffia.", "eff": {"trust": 14, "meet": 1, "odds": 0.6, "ko": "«Pronto?» «Pronto?» «Ah. Ho sbagliato.» Non aveva sbagliato.", "bad": {"trust": -3, "meet": 1}}},
    {"id": "lettera", "label": "Consiglia una lettera", "say": "«Una lettera. Con la carta? Con la carta.»", "eff": {"trust": 5}},
  ] },
  { id: "fuga", who: "trade:elettricista,metro,porto,custode", text: "«Qui c'è un guasto e in ufficio non risponde nessuno. Lei è un centralino, no?»", opts: [
    {"id": "trova", "label": "Trova chi è di turno", "say": "Sei telefonate in quattro minuti, e la settima è quella giusta.", "eff": {"trust": 8, "cr": 90, "xp": 10}},
    {"id": "calma", "label": "Resta in linea finché torna la luce", "say": "Vi raccontate i film al buio, senza vederli.", "eff": {"trust": 7, "heat": -2}},
  ] },
  { id: "giornalista", who: "trade:giornalista,fotoreporter", text: "«Mi dicono che da lì si sente tutto. Compro una frase. Una sola, ma bella.»", opts: [
    {"id": "vendi", "label": "Vendi una frase sentita al turno", "say": "«Il pesce di ieri era di ieri.» In prima pagina, tra virgolette.", "eff": {"cr": 140, "fame": 1, "tap": 5}},
    {"id": "regala", "label": "Regalane una tua", "say": "«Questa è meglio. Di chi è?» «Di nessuno.» «Allora la firmo io.»", "eff": {"trust": 7, "fame": 2}},
    {"id": "niente", "label": "«Qui si sente solo il mare»", "say": "«Anche questa non è male.»", "eff": {"trust": 3, "ethics": 1}},
  ] },
  { id: "nonna", who: "friend", text: "«Ti ho fatto la minestra. È sul davanzale. Che davanzale non lo so, ho seguito la voce.»", opts: [
    {"id": "grazie", "label": "Ringrazia come si deve", "say": "La trovi due finestre più in là. È ancora calda.", "eff": {"trust": 7, "heat": -4}},
    {"id": "ricetta", "label": "Chiedi la ricetta", "say": "«Un pizzico. No, un pizzico mio.»", "eff": {"trust": 9}},
  ] },
  { id: "quiz", who: "null", text: "«Complimenti! Ha vinto una crociera. Mi servono solo tre numeri e un segreto.»", opts: [
    {"id": "gioca", "label": "Dai i numeri del lotto", "say": "Quattro, sette, novanta. «E il segreto?» «Soffro il mare.» Riaggancia, con stima.", "eff": {"xp": 14}},
    {"id": "fai", "label": "Fingi meglio", "say": "Alla fine la crociera la prenota l'altro.", "eff": {"cr": 110, "tap": 4, "odds": 0.7, "ko": "Vi vendete a vicenda la stessa crociera per venti minuti. Pari.", "bad": {"xp": 6}}},
    {"id": "avvisa", "label": "Avvisa il quartiere", "say": "Fai il giro delle linee. Per oggi, in crociera non ci va nessuno.", "eff": {"ethics": 3, "tap": -10, "fame": 1}},
  ] },
  { id: "gatto", who: "hobby:gatto", text: "«Il gatto è seduto sul telefono da due ore. Ha chiamato lei?»", opts: [
    {"id": "parla", "label": "Parla col gatto", "say": "Fusa in linea. La Guardia, se ascoltava, ha smesso.", "eff": {"tap": -15, "trust": 4}},
    {"id": "si", "label": "«Sì, e ha detto cose interessanti»", "say": "«Lo sapevo. Che cosa vuole?» «Il tonno buono.»", "eff": {"trust": 6, "xp": 6}},
  ] },
  { id: "eredita", who: "null", text: "«Studio notarile. Un prozio che lei non ha mai avuto le lascia una scatola.»", opts: [
    {"id": "prendi", "label": "«Che gran famiglia»", "say": "Nella scatola c'è un'altra scatola. In quella, qualcosa di utile.", "eff": {"gift": 1}},
    {"id": "vero", "label": "«Non è il mio prozio»", "say": "«Lei è la prima persona onesta oggi.» Ti lasciano la mancia del prozio.", "eff": {"ethics": 3, "cr": 120}},
  ] },
  { id: "dolore", who: "any", text: "«Non serve che dica niente. Mi serve solo che ci sia qualcuno.»", opts: [
    {"id": "resta", "label": "Resta, in silenzio", "say": "Quaranta minuti. Poi: «Grazie. Ho fatto il caffè.»", "eff": {"trust": 12, "ethics": 1}},
    {"id": "amico", "label": "Chiama una persona cara", "say": "«{q} arriva. Sta già cercando le scarpe.»", "eff": {"trust": 9, "meet": 1, "ethics": 2}},
  ] },
  { id: "radio", who: "hobby:radio", text: "«Sulle onde corte ho sentito la sua voce che dava i numeri. Era lei?»", opts: [
    {"id": "si", "label": "«Dipende dai numeri»", "say": "Te li legge. Uno è il numero di un posto che non è sugli elenchi.", "eff": {"near": 2, "trust": 4}},
    {"id": "no", "label": "«Io a quell'ora dormo»", "say": "«Allora le presti di meno, la voce.»", "eff": {"trust": 3, "tap": -4}},
  ] },
  { id: "scacchi", who: "hobby:scacchi", text: "«Alfiere in c quattro. Tocca a lei. Ah, non è lei? Be', tocca comunque a lei.»", opts: [
    {"id": "gioca", "label": "Muovi il cavallo", "say": "«Interessante. Orribile, ma interessante.» Vi risentite domani.", "eff": {"trust": 7, "xp": 8}},
    {"id": "matto", "label": "Azzarda un sacrificio", "say": "Un silenzio lungo. «Mi arrendo. A chi?»", "eff": {"trust": 11, "xp": 14, "odds": 0.4, "ko": "«Era la regina.» «Lo so.» «Lo sa?» Non lo sapevi.", "bad": {"trust": 4}}},
  ] },
  { id: "lavoro", who: "trade:senza", text: "«Ho un colloquio fra un'ora. Mi fa la domanda difficile? Così la sbaglio adesso.»", opts: [
    {"id": "dura", "label": "Fai la domanda difficile", "say": "«Il mio difetto? Rispondo al telefono agli sconosciuti.» Perfetto.", "eff": {"trust": 10, "xp": 6}},
    {"id": "raccomanda", "label": "Fai una telefonata per aiutare", "say": "«Pronto, qui il centralino. Vi mando una persona in gamba.» Era vero.", "eff": {"trust": 13, "ethics": 1, "cr": -40}},
  ] },
  { id: "fantasma", who: "null", text: "Nessuno. Solo un valzer, lontano, e qualcuno che gira le pagine di un libro.", opts: [
    {"id": "ascolta", "label": "Ascolta fino alla fine", "say": "Finito il valzer, una voce dice: «Grazie. Di solito riagganciano.» La linea è scollegata dal 1961.", "eff": {"xp": 18, "heat": -5}},
    {"id": "parla", "label": "«C'è qualcuno?»", "say": "Il libro si chiude. Il valzer no.", "eff": {"xp": 8, "tap": -6}},
  ] },
  { id: "taxi", who: "trade:taxi,camion,corriere", text: "«Non trovo più la strada in una città che conosco. Mi dice che cosa vede da lì?»", opts: [
    {"id": "guida", "label": "Guida a voce", "say": "«A destra della luce verde.» «Ci sono.» «Ora fermati: è bello qui.»", "eff": {"trust": 8, "cr": 60}},
    {"id": "mare", "label": "«Vai dritto finché c'è il mare»", "say": "Ti richiama un'ora dopo: «C'era davvero.»", "eff": {"trust": 10, "odds": 0.55, "ko": "Dopo due ore ti richiama da un parcheggio. Il mare era dall'altra parte.", "bad": {"trust": -2}}},
  ] },
  { id: "collega", who: "trade:centralino,reti", text: "«Anche tu alle spine? Lo sento da come respiri fra una linea e l'altra.»", opts: [
    {"id": "scambia", "label": "Scambiate trucchi", "say": "Un'ora di cose che non si imparano in nessun corso.", "eff": {"trust": 8, "mask": "linea", "xp": 8}},
    {"id": "silenzio", "label": "«Si è fatto tardi, collega»", "say": "Restate tutti e due in linea senza dire niente, a sentire la città.", "eff": {"trust": 9, "tap": -8}},
  ] },
  { id: "storia", who: "any", text: "«Le devo dire una cosa che ho visto. Poi riaggancio, e lei non sa chi sono.»", opts: [
    {"id": "scrivi", "label": "Prendi nota", "say": "Parla quattro minuti senza respirare. La redazione ci farà una pagina.", "eff": {"news": 1}},
    {"id": "calma", "label": "«Prima, si sieda»", "say": "La storia, da seduti, è più corta. Ma è più vera.", "eff": {"news": 1, "trust": 6}},
  ] },
  { id: "compleanno", who: "friend", text: "«Oggi compio gli anni. Non lo dico per gli auguri. Be', un po' sì.»", opts: [
    {"id": "canta", "label": "Canta", "say": "Stoni la terza strofa. È la parte che racconterà a tutti.", "eff": {"trust": 12}},
    {"id": "giro", "label": "Fai cantare tutto il quadro", "say": "Undici linee aperte insieme, undici tonalità diverse. Indimenticabile, in ogni senso.", "eff": {"trust": 18, "fame": 2, "tap": 8}},
  ] },
  { id: "multa", who: "trade:agente,sportello,pm,tribunale", text: "«Risulta una multa a nome del centralino. Divieto di sosta. Avete un centralino mobile?»", opts: [
    {"id": "paga", "label": "Paga, è una bella storia", "say": "La ricevuta la incornici.", "eff": {"cr": -50, "trust": 6, "tap": -10}},
    {"id": "ridi", "label": "«Era parcheggiato benissimo»", "say": "«Anche questo è vero.» E la multa finisce sotto un vaso.", "eff": {"trust": 8, "tap": -4, "odds": 0.6, "ko": "«Allora ammette che era vostro.» Ah.", "bad": {"cr": -90, "trust": 1}}},
  ] },
  { id: "orologio", who: "null", text: "«Al terzo rintocco saranno le… mi scusi, si è fermato l'orologio. Che ore fa, lei?»", opts: [
    {"id": "giusta", "label": "Di' l'ora giusta", "say": "Per un minuto, tutta la città regola gli orologi su di te.", "eff": {"xp": 12, "fame": 1}},
    {"id": "presto", "label": "Di' cinque minuti di meno", "say": "Domani mezza città farà tardi, e non saprà perché. Ha dormito meglio, però.", "eff": {"heat": -4, "tap": 5, "xp": 8}},
  ] },
  { id: "coro", who: "hobby:karaoke,concerto,tracker", text: "«Ci manca una voce per stasera. Si canta per telefono, in vivavoce, in una lavanderia.»", opts: [
    {"id": "canta", "label": "Canta la parte bassa", "say": "L'applauso arriva con il rumore della centrifuga.", "eff": {"trust": 7, "mask": "coro", "fame": 1}},
    {"id": "ascolta", "label": "Resta ad ascoltare", "say": "Non è un gran coro. È il migliore che hai sentito al telefono.", "eff": {"trust": 6, "heat": -3}},
  ] },
];
export const ringById = new Map(RINGS.map((r) => [r.id, r]));
