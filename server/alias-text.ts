// Le parole di «Doppia vita». Di ogni risposta ci sono tre versioni: come si legge nel fascicolo, come la dici tu, come la racconta chi
// ti ha incontrato. Nessuna frase dice se qualcuno è un uomo o una donna. Le risposte dello stesso argomento si escludono fra loro, e
// nessuna contraddice quelle di un altro argomento: su questo si regge «Due facce» (vedi scripts/smoke-alias.ts).
import type { HabitId, JobId, PlaceId, TopicId } from "../shared/alias.ts";
import type { How } from "../shared/crowd.ts";

/** [nel fascicolo, detto da te, raccontato da altri] */
type O = [string, string, string];
export const FACTS: Record<TopicId, { ask: string[]; opts: O[] }> = {
  origine: { ask: ["Quell'accento… di dove sei?", "Non sei di queste parti, vero?", "Dove hai passato l'infanzia?"], opts: [
    ["un paese di mare", "Da un paese di mare. Dalla finestra si vedeva il faro.", "Viene da un paese di mare: dalla finestra vedeva il faro."],
    ["un paese di montagna", "Da un paese di montagna. A novembre si chiudeva la strada.", "Viene da un paese di montagna, dove a novembre chiudono la strada."],
    ["una fattoria in pianura", "Da una fattoria in pianura. Il vicino più vicino era una mucca.", "È cresciuta in una fattoria, questa persona: il vicinato erano le mucche."],
    ["il ventesimo piano di una metropoli", "Dal ventesimo piano di una metropoli. Il prato l'ho visto a nove anni.", "Viene dal ventesimo piano di una metropoli: il primo prato a nove anni."],
    ["un'isola con un traghetto a settimana", "Da un'isola con un traghetto a settimana. Se lo perdevi, pazienza.", "Viene da un'isola piccolissima, con un traghetto alla settimana."]] },
  famiglia: { ask: ["E la famiglia? Siete in tanti?", "Hai fratelli, sorelle?", "Chi ti aspetta alle feste comandate?"], opts: [
    ["nessun fratello, nessuna sorella", "Niente fratelli, niente sorelle. Vincevo sempre a nascondino.", "Niente fratelli e niente sorelle: mi ha detto che a nascondino vinceva sempre."],
    ["sei fra fratelli e sorelle", "Siamo in sette, contando me. Il bagno era un campo di battaglia.", "In casa erano in sette, fra fratelli e sorelle. Un bagno solo."],
    ["un gemello dall'altra parte del mondo", "Ho un gemello dall'altra parte del mondo. Ci scambiano ancora per telefono.", "Ha un gemello dall'altra parte del mondo, e per telefono li scambiano."],
    ["una sorella maggiore che comanda", "Una sorella maggiore. Comanda lei, anche da lontano.", "Ha soltanto una sorella maggiore, che comanda ancora adesso."],
    ["un fratellino di vent'anni meno", "Un fratello solo, di vent'anni meno. Mi chiama per i compiti.", "Ha un fratello solo, piccolissimo: vent'anni di differenza."]] },
  animale: { ask: ["Quel pelo sulla manica… hai un animale?", "Animali in casa?", "Tipo da cani o tipo da gatti?"], opts: [
    ["un gatto di nome Modem", "Un gatto. Si chiama Modem, perché fa lo stesso rumore.", "A casa ha un gatto che si chiama Modem, e nessun altro animale."],
    ["un bassotto che non ubbidisce", "Un bassotto. Sa sette comandi e ne ignora otto.", "In casa ha un bassotto e basta: non ubbidisce mai."],
    ["una tartaruga più vecchia di te", "Una tartaruga. È più vecchia di me e me lo fa pesare.", "L'unico animale che ha è una tartaruga, più vecchia di chi la nutre."],
    ["un pappagallo indiscreto", "Un pappagallo. Per questo non faccio telefonate importanti a casa.", "Tiene un pappagallo, solo quello: ripete tutto."],
    ["nessuno: allergia a tutto", "Nessuno: allergia. A me fa starnutire anche una fotografia di un coniglio.", "Niente animali: con quell'allergia starnutisce davanti alle fotografie."]] },
  studi: { ask: ["E prima, che cosa facevi?", "Il tuo primo lavoro qual è stato?", "Come hai cominciato a guadagnare?"], opts: [
    ["gelati su un carretto", "Vendevo gelati su un carretto. Li mangiavo, soprattutto.", "Ha cominciato vendendo gelati su un carretto. È stato il primo stipendio."],
    ["strappare biglietti al cinema", "Strappavo i biglietti al cinema. Conosco la fine di tutto.", "Il primo lavoro? Strappava i biglietti al cinema."],
    ["consegnare elenchi telefonici", "Consegnavo elenchi telefonici. Pesano come il rimorso.", "Ha cominciato consegnando elenchi telefonici, porta a porta."],
    ["il coniglio al centro commerciale", "Facevo il coniglio al centro commerciale. Sotto Natale, la renna.", "Il primo stipendio l'ha preso nel costume da coniglio, al centro commerciale."],
    ["raccogliere mele", "Raccoglievo mele. Da allora le guardo con rispetto.", "Il primo lavoro è stato raccogliere mele, un autunno intero."]] },
  sport: { ask: ["Fai sport? Hai l'aria di chi fa sport.", "E per tenerti in forma?", "C'è una partita sola che ti fa alzare dal divano: quale?"], opts: [
    ["nuoto, la sera tardi", "Nuoto, la sera tardi. La piscina è mia e di un signore che canta.", "Di sport ne fa uno solo: nuoto, la sera tardi."],
    ["scherma, da sempre", "Scherma. Da allora non porto più ombrelli: mi conosco.", "L'unico sport è la scherma, da quando andava a scuola."],
    ["bocce, molto sul serio", "Bocce. Molto sul serio. C'è un trofeo.", "Gioca a bocce, solo a bocce, e guai a riderne."],
    ["yoga davanti alla televisione", "Yoga, davanti alla televisione. La televisione è in ottima forma.", "Fa soltanto yoga, davanti alla televisione accesa."],
    ["arrampicata al coperto", "Arrampicata, al coperto. Il panorama è un muro di un altro colore.", "Come sport fa arrampicata al coperto, e nient'altro."]] },
  musica: { ask: ["Che musica ascolti?", "Un disco solo, su un'isola deserta?", "Alla radio, dove ti fermi?"], opts: [
    ["solo valzer", "Valzer. Solo valzer. Anche mentre lavo i piatti.", "Ascolta solo valzer, anche mentre lava i piatti."],
    ["metal norvegese", "Metal norvegese. Mi rilassa, non so spiegarlo.", "In cuffia ha soltanto metal norvegese: dice che rilassa."],
    ["sigle di vecchi telefilm", "Sigle di vecchi telefilm. Le so tutte, purtroppo per chi viaggia con me.", "Ascolta soltanto sigle di vecchi telefilm, e le canta."],
    ["canti di balene", "Canti di balene. Ho le registrazioni originali.", "Niente canzoni: ascolta registrazioni di balene."],
    ["niente: solo il silenzio", "Niente. Il silenzio è un genere sottovalutato.", "Non ascolta musica, mai. Dice che il silenzio basta."]] },
  piatto: { ask: ["Che cosa prendi? Offro io la colazione.", "Al mattino, dolce o salato?", "Come cominci la giornata?"], opts: [
    ["tè e pane tostato", "Tè e pane tostato. Il caffè mi fa parlare troppo.", "A colazione tè e pane tostato, sempre: il caffè non lo tocca."],
    ["tre caffè e basta", "Tre caffè. Il cibo arriva quando arriva.", "A colazione tre caffè di fila, senza mangiare niente."],
    ["la pizza della sera prima", "La pizza della sera prima. Fredda. Non accetto domande.", "Fa colazione con la pizza fredda della sera prima, e con nient'altro."],
    ["porridge, con la bilancia", "Porridge. Quaranta grammi. Ho una bilancia.", "A colazione porridge, quaranta grammi: li pesa."],
    ["niente fino a mezzogiorno", "Niente fino a mezzogiorno. È una questione di principio.", "La colazione la salta: non manda giù niente fino a mezzogiorno."]] },
  paura: { ask: ["Tutti hanno paura di qualcosa. Tu?", "C'è una cosa che non faresti nemmeno per soldi?", "Ti ho visto fare un salto: di che cosa hai paura?"], opts: [
    ["i piccioni", "I piccioni. Guardali bene: stanno organizzando qualcosa.", "Ha paura dei piccioni, e di nient'altro al mondo."],
    ["gli ascensori", "Gli ascensori. Con tutto il rispetto per chi li ripara.", "L'unica cosa che teme sono gli ascensori: sempre le scale."],
    ["i pagliacci", "I pagliacci. Anche quelli simpatici. Soprattutto quelli simpatici.", "Teme una cosa sola: i pagliacci."],
    ["parlare in pubblico", "Parlare in pubblico. Tre persone sono già pubblico.", "Una paura sola: parlare in pubblico. E tre persone sono già troppe."],
    ["il buio", "Il buio. Ho una lucina a forma di luna, e non mi vergogno.", "La sola paura è il buio: dorme con una lucina a forma di luna."]] },
  ferie: { ask: ["E in vacanza dove vai?", "L'estate scorsa che cosa hai fatto?", "Ferie già prenotate?"], opts: [
    ["campeggio, sempre lo stesso", "Campeggio. Sempre lo stesso, piazzola quarantadue.", "In vacanza va sempre nello stesso campeggio, piazzola quarantadue."],
    ["crociere con la terza età", "Crociere. Sono la persona più giovane a bordo da dieci anni.", "Va soltanto in crociera, con gente che ha il doppio dei suoi anni."],
    ["musei di cose inutili", "Giro i musei di cose inutili. Il migliore è quello dei tappi.", "Passa ogni vacanza a visitare musei di cose inutili: tappi, bottoni."],
    ["mai: resti a casa", "Mai. Resto a casa e stacco il campanello.", "In vacanza non ci va mai: stacca il campanello e resta a casa."],
    ["dalla zia, al lago", "Dalla zia, al lago. Ogni anno dice che è l'ultimo.", "Tutte le vacanze le passa al lago, da una zia."]] },
  mezzo: { ask: ["Sei in macchina?", "Come hai fatto ad arrivare fin qui, con questo traffico?", "Vuoi un passaggio, o hai il tuo mezzo?"], opts: [
    ["una bicicletta pieghevole", "In bicicletta. Pieghevole. A volte si piega da sola.", "Si muove solo con una bicicletta pieghevole."],
    ["una vecchia utilitaria verde", "Ho un'utilitaria verde. Vecchia. Risponde se la chiami per nome.", "Gira sempre con un'utilitaria verde, vecchissima."],
    ["un sidecar senza nessuno accanto", "In sidecar. Il posto accanto è libero, se vuoi.", "Va dappertutto in sidecar, con il posto accanto vuoto."],
    ["solo a piedi", "A piedi. Sempre. Le scarpe sono l'unico lusso.", "Va soltanto a piedi: niente ruote, per principio."],
    ["il tram, con l'abbonamento", "In tram. Ho l'abbonamento, e un sedile preferito.", "Prende sempre e solo il tram: ha il suo sedile preferito."]] },
  hobby: { ask: ["E la domenica?", "Un hobby lo avrai pure.", "Che cosa fai quando nessuno ti cerca?"], opts: [
    ["velieri in bottiglia", "Velieri in bottiglia. Il segreto è svuotare prima la bottiglia.", "La domenica costruisce velieri in bottiglia. Soltanto quello."],
    ["funghi, con il manuale", "Vado per funghi. Con il manuale. Il manuale è importante.", "Tutte le domeniche va per funghi, con il manuale in tasca."],
    ["uncinetto estremo", "Uncinetto. Ho coperto il divano, il telefono e metà del corridoio.", "La domenica la passa tutta all'uncinetto: ha coperto perfino il telefono."],
    ["restauro di flipper", "Restauro flipper. Il salotto non esiste più.", "Ogni domenica restaura flipper: il salotto ne è pieno."],
    ["dormire fino a sera", "Dormo. Fino a sera. È un talento, non un vizio.", "La domenica dorme fino a sera, senza eccezioni."]] },
  sogno: { ask: ["Se non facessi questo lavoro?", "Hai un sogno nel cassetto?", "E fra dieci anni, dove ti vedi?"], opts: [
    ["un faro tutto tuo", "Un faro. Tutto mio. Con la posta una volta al mese.", "Ha un sogno solo: andare a vivere in un faro."],
    ["un ristorante con un tavolo", "Un ristorante con un tavolo solo. E poche prenotazioni.", "Il grande sogno è un ristorante con un tavolo solo."],
    ["scrivere un giallo", "Scrivere un giallo. So già chi è stato. Mi manca il resto.", "Il sogno di una vita è scrivere un giallo: per ora sa solo chi è stato."],
    ["un viaggio nello spazio", "Andare nello spazio. Anche solo fino al parcheggio.", "Un sogno solo, da sempre: andare nello spazio."],
    ["vincere una gara di torte", "Vincere una gara di torte. Arrivo sempre in finale.", "Sogna soltanto di vincere una gara di torte. Finora, sempre in finale."]] },
};

/** Le domande sul mestiere: la prima risposta è quella buona. */
export const QUIZ: Record<JobId, { q: string; a: [string, string, string] }[]> = {
  fiori: [
    { q: "Le mie ortensie sono diventate blu. Che cos'è successo?", a: ["È la terra: se è acida, cambiano colore.", "Hanno preso freddo ai piedi.", "Capita, dopo una delusione."] },
    { q: "Come faccio durare di più i tulipani?", a: ["Poca acqua, fresca, e un taglio al gambo.", "Un cucchiaio d'olio nel vaso.", "Li metta vicino al termosifone."] },
    { q: "Un mazzo per chiedere scusa?", a: ["Dipende dalla colpa. Comincerei con dei tulipani bianchi.", "Un cactus: è sincero.", "Trentasei crisantemi."] },
    { q: "Quante rose, per un primo appuntamento?", a: ["Una basta. In numero dispari, comunque.", "Dodici chili.", "Nessuna: portano sfortuna alle porte."] }],
  ascensori: [
    { q: "Il nostro si ferma sempre un dito sotto il piano.", a: ["È il livellamento: si regola in mezz'ora.", "Sono le persone che pesano di più al ritorno.", "Alzi il pavimento."] },
    { q: "Ma se si rompe il cavo, si precipita?", a: ["No: i cavi sono più d'uno, e c'è il paracadute che blocca la cabina.", "Basta saltare al momento giusto.", "Solo di lunedì."] },
    { q: "A che cosa serve il peso che scende quando la cabina sale?", a: ["È il contrappeso: il motore fatica di meno.", "A fare compagnia alla cabina.", "È la cabina di riserva."] },
    { q: "Ogni quanto va controllato?", a: ["Con regolarità, e si firma il libretto.", "Quando qualcuno urla.", "Ogni volta che cambia il papa."] }],
  stampa: [
    { q: "Come si comincia un articolo?", a: ["Chi, che cosa, quando, dove, perché. Il più grosso per primo.", "Con il meteo.", "Dalla firma: il resto viene da sé."] },
    { q: "Se una fonte le chiede di restare anonima?", a: ["Il nome non esce. Mai.", "Metto solo il cognome.", "Pubblico la foto, ma piccola."] },
    { q: "Che cos'è un «occhiello»?", a: ["La riga sopra il titolo.", "Il buco dove si infila la penna.", "Il caporedattore quando ti guarda storto."] },
    { q: "Come fa a sapere se una notizia è vera?", a: ["Due fonti che non si conoscono fra loro.", "Se mi piace, è vera.", "La leggo ad alta voce: se suona, va."] }],
  conti: [
    { q: "Posso scaricare il gatto?", a: ["No. A meno che non abbia una partita IVA.", "Sì, in tre rate feline.", "Solo se è bianco: conta come neve."] },
    { q: "Dare e avere, non ho mai capito da che parte stanno.", a: ["Il dare a sinistra, l'avere a destra. E alla fine devono tornare.", "Dipende dalla mano con cui scrivo.", "Uno sopra e uno sotto, come i letti a castello."] },
    { q: "Che cosa vuol dire ammortizzare?", a: ["Dividere una spesa grossa sugli anni in cui serve.", "Mettere un cuscino sotto le bollette.", "Piangere, ma piano."] },
    { q: "Le ricevute quanto devo tenerle?", a: ["Anni. In ordine. Mi ringrazierà.", "Finché si legge l'inchiostro.", "Le mangi: non lasciano traccia."] }],
  piano: [
    { q: "Quanti tasti ha un pianoforte?", a: ["Ottantotto. Di solito ne basta la metà.", "Cento, contando quelli di riserva.", "Dipende da quanto è alto chi suona."] },
    { q: "A che cosa servono i pedali?", a: ["Quello di destra lascia suonare le corde. Il resto è cautela.", "Per frenare in discesa.", "A tenere calde le scarpe."] },
    { q: "Ogni quanto lo accorda?", a: ["Un paio di volte l'anno, e quando lo spostano.", "Quando stona chi canta.", "Mai: si offende."] },
    { q: "Che cosa vuol dire «andante»?", a: ["A passo d'uomo: né lento né svelto.", "Che si suona camminando.", "Che il pezzo costa poco."] }],
  farmacia: [
    { q: "Posso prendere quella pastiglia con il succo di pompelmo?", a: ["Meglio di no: con certi farmaci litiga. Chieda sempre prima.", "Solo se il pompelmo è di stagione.", "Meglio con il gelato."] },
    { q: "Ho finito l'antibiotico a metà, tanto sto bene.", a: ["Si finisce sempre la cura, anche quando si sta meglio.", "Ottimo: l'altra metà la tenga per me.", "Allora lo dia al vicino."] },
    { q: "Dove li tengo, gli sciroppi? In bagno?", a: ["No: caldo e vapore li rovinano. Un posto asciutto.", "In bagno, vicino alla radio.", "Sul davanzale, così prendono aria."] },
    { q: "Il generico è la stessa cosa?", a: ["Stesso principio attivo, scatola più modesta.", "Funziona solo in generale.", "Sì, ma si offende la marca."] }],
  lingue: [
    { q: "Come si fa a tradurre mentre l'altro parla ancora?", a: ["Si resta indietro di mezza frase, e non ci si volta mai.", "Si tira a indovinare il finale.", "Si parla più forte."] },
    { q: "E se uno racconta una barzelletta intraducibile?", a: ["Dico: «Ha fatto una battuta, ridete per favore». Funziona sempre.", "La spiego per venti minuti.", "Fingo un guasto al microfono."] },
    { q: "In cuffia, in solitudine, per ore?", a: ["No, siamo in due: ci si dà il cambio ogni mezz'ora.", "Sì, con il cuscino.", "Basta un registratore e tanta fede."] },
    { q: "Un falso amico, che cos'è?", a: ["Una parola che somiglia alla nostra e vuol dire tutt'altro.", "Un collega.", "Un amico con i baffi finti."] }],
  scuola: [
    { q: "Qual è il fiume più lungo del mondo?", a: ["Il Nilo o il Rio delle Amazzoni: litigano ancora sui metri.", "Quello che passa dietro la scuola.", "L'equatore."] },
    { q: "Perché d'estate fa caldo?", a: ["Per l'inclinazione dell'asse, non per la distanza dal Sole.", "Perché il Sole è in ferie qui.", "Per via dei condizionatori."] },
    { q: "La Groenlandia è davvero così grande?", a: ["No: è la carta che allarga tutto verso i poli.", "Di più, ma la piegano.", "Solo quando nevica."] },
    { q: "Che cos'è un meridiano?", a: ["Una linea da un polo all'altro. Decide che ore sono.", "Uno che abita a sud.", "La linea che taglia la torta in orizzontale."] }],
  case: [
    { q: "«Luminoso» che cosa vuol dire, negli annunci?", a: ["Che ha una finestra. Se ne ha due, scriviamo «luminosissimo».", "Che la lampadina è inclusa.", "Che confina con un faro."] },
    { q: "E «da rivedere»?", a: ["Che il tetto è un'opinione.", "Che bisogna tornarci domani.", "Che l'hanno già visto in tanti."] },
    { q: "Prima di firmare che cosa controllo?", a: ["Visura, ipoteche e vicini. I vicini per ultimi, con calma.", "La vernice della porta.", "Che la penna scriva."] },
    { q: "Il balcone si conta nei metri quadri?", a: ["In parte: una frazione, non tutto.", "Sì, tre volte.", "Solo quando è asciutto."] }],
  gusto: [
    { q: "Come si capisce se un risotto è riuscito?", a: ["All'onda: si inclina il piatto e deve muoversi.", "Se sta in piedi da solo.", "Se il cucchiaio non esce più."] },
    { q: "Che cosa guarda per prima, in un ristorante nuovo?", a: ["Il pane. Chi sbaglia il pane sbaglia tutto.", "Il soffitto.", "Se c'è il mio ritratto alla parete."] },
    { q: "«Umami» che cosa sarebbe?", a: ["Il quinto sapore: brodo, parmigiano, funghi.", "Il nome dello chef.", "Un tipo di tovagliolo."] },
    { q: "La pasta si sciacqua?", a: ["Mai, quando va condita calda. L'amido serve.", "Sempre, con il sapone.", "Solo quella corta, che è più sporca."] }],
  uccelli: [
    { q: "Ho visto un gufo con le orecchie.", a: ["Sono ciuffi di penne, non orecchie: quelle vere sono nascoste.", "Era un gatto.", "Ascoltava la radio."] },
    { q: "Perché le oche volano a V?", a: ["Per stancarsi meno: chi sta dietro sfrutta la scia.", "È la loro iniziale.", "Quella davanti ha la mappa."] },
    { q: "Il cuculo dove fa il nido?", a: ["Non lo fa: usa quello degli altri.", "Dentro gli orologi.", "In affitto, zona stazione."] },
    { q: "Come si distingue una rondine da un rondone?", a: ["Il rondone ha le ali a falce e non si posa quasi mai.", "Il rondone è più grosso di carattere.", "Si chiede il documento."] }],
  polizze: [
    { q: "Che cos'è la franchigia?", a: ["La parte di danno che resta a carico suo.", "Quando glielo dico con franchezza.", "Uno sconto per i francesi."] },
    { q: "Mi è caduto un vaso sul piede altrui. La polizza copre?", a: ["Con la responsabilità civile sì. Mi racconti del vaso.", "Solo se era vuoto.", "Il piede è coperto, il vaso si scusi."] },
    { q: "Perché sul modulo chiedete se fumo?", a: ["Cambia il rischio, quindi cambia il premio.", "Per offrirle una sigaretta.", "È per curiosità della collega."] },
    { q: "«Premio»? E che cosa vinco?", a: ["Niente: il premio è quello che paga lei.", "Un frullatore.", "Dipende dal numero del biglietto."] }],
};

/** Le situazioni: chi incontri fa o dice qualcosa, e tu scegli come prenderla. Il carattere decide se funziona. */
export const GESTI: Record<PlaceId, { t: string; o: [How, string][] }[]> = {
  bar: [
    { t: "Rovescia lo zucchero, e poi ti racconta la giornata.", o: [["ascolta", "Resti in silenzio e annuisci al momento giusto."], ["scherza", "«Sette anni di guai o sette cucchiaini?»"], ["sodo", "Passi un tovagliolo e chiedi il conto."]] },
    { t: "Insiste per offrirti da bere.", o: [["complimento", "«Chi sceglie bene il posto sceglie bene anche il bicchiere.»"], ["racconta", "Accetti, e racconti dell'ultima volta che qualcuno ti ha offerto qualcosa."], ["sodo", "«Un'acqua. Poi scappo.»"]] },
    { t: "In televisione c'è una partita, e tutti urlano un nome.", o: [["scherza", "Urli il nome sbagliato, apposta."], ["ascolta", "Chiedi chi gioca, e ti fai spiegare tutto."], ["racconta", "Racconti di una finale vista da un tetto."]] }],
  mercato: [
    { t: "Tratta sul prezzo di un ombrello, e ti chiede un parere.", o: [["sodo", "«Dieci, non un centesimo di più.»"], ["complimento", "«Con quel cappotto sta benissimo.»"], ["scherza", "Apri l'ombrello sopra il venditore."]] },
    { t: "Ti mette in mano un melone: «Senti se è buono».", o: [["ascolta", "Bussi due volte, con aria competente, e aspetti."], ["scherza", "«Dice che è occupato.»"], ["racconta", "Racconti del melone peggiore della tua vita."]] },
    { t: "Ha perso di vista una borsa della spesa.", o: [["sodo", "Parti a cercarla banco per banco."], ["ascolta", "Ti fai dire che cosa c'era dentro, con calma."], ["complimento", "«Chi compra quei carciofi merita di ritrovarli.»"]] }],
  circolo: [
    { t: "Ti invita al tavolo delle carte. Manca il quarto.", o: [["sodo", "Ti siedi e dai le carte."], ["racconta", "Racconti chi ti ha insegnato a giocare."], ["scherza", "«Baro malissimo, vi avverto.»"]] },
    { t: "Mostra la foto della squadra del 1994.", o: [["complimento", "«Quei baffi oggi varrebbero una fortuna.»"], ["ascolta", "Chiedi il nome di tutti, uno per uno."], ["sodo", "«Bella. E adesso, il torneo?»"]] },
    { t: "Vuole il tuo voto per il nuovo tavolo da biliardo.", o: [["ascolta", "Ti fai spiegare le due fazioni."], ["scherza", "Proponi di segare a metà quello vecchio."], ["complimento", "«Con chi se ne intende, voto a occhi chiusi.»"]] }],
  biblioteca: [
    { t: "Sta leggendo il tuo libro preferito. Quello finto, almeno.", o: [["racconta", "Racconti dove eri quando l'hai finito."], ["ascolta", "Chiedi a che punto è, e non sveli niente."], ["sodo", "«Il colpevole è il terzo. Prego.»"]] },
    { t: "Ti chiede di parlare più piano. Non hai ancora parlato.", o: [["scherza", "Ti scusi a gesti, con grande teatro."], ["complimento", "Scrivi su un foglietto: «Ha ragione, e ha una bella penna»."], ["sodo", "Indichi l'orologio e te ne torni al tuo tavolo."]] },
    { t: "Cerca un titolo, e ricorda solo che la copertina era verde.", o: [["ascolta", "Fai domande finché il titolo non viene a galla."], ["scherza", "Porti sette libri verdi e un pistacchio."], ["complimento", "«Ricordarsi il colore è già da intenditori.»"]] }],
  condominio: [
    { t: "Ti ferma sulle scale: qualcuno lascia la bicicletta nell'androne.", o: [["ascolta", "Ascolti tutta la storia, dal 2011."], ["sodo", "Sposti la bicicletta."], ["scherza", "«Finché non la lasciano in ascensore…»"]] },
    { t: "Porta un piatto di biscotti. Uno è chiaramente bruciato.", o: [["complimento", "Scegli quello bruciato e dici che è il migliore."], ["racconta", "Racconti del forno di casa tua, e di cosa gli è successo."], ["sodo", "Ringrazi, prendi il piatto, chiudi la porta."]] },
    { t: "Vuole sapere chi canta alle sette del mattino.", o: [["scherza", "«Quello del nuoto. O una caldaia intonata.»"], ["ascolta", "Ti fai canticchiare il motivo."], ["racconta", "Confessi che anche tu, una volta, in un altro palazzo…"]] }],
  stazione: [
    { t: "Ha perso il treno per un soffio, e si siede accanto a te.", o: [["ascolta", "Offri metà panchina e un orecchio."], ["racconta", "Racconti il treno che hai perso tu."], ["sodo", "«Il prossimo è fra quaranta minuti, binario tre.»"]] },
    { t: "Ti affida la valigia «solo un minuto».", o: [["sodo", "Accetti, e guardi l'orologio."], ["scherza", "«Se fa tic tac, la chiamo.»"], ["complimento", "«Bella valigia. Ha viaggiato più di me.»"]] },
    { t: "Gli altoparlanti annunciano qualcosa che non si capisce.", o: [["scherza", "Traduci a voce alta, inventando tutto."], ["ascolta", "Chiedi dove deve andare, e cercate insieme."], ["complimento", "«Per fortuna c'è chi ha capito almeno il binario.»"]] }],
  sala: [
    { t: "Ti trascina in pista. L'orchestra attacca un tango.", o: [["scherza", "Balli malissimo e con convinzione."], ["complimento", "«Con chi balla così, basta seguire.»"], ["sodo", "Tre passi, un inchino, e ti siedi."]] },
    { t: "Ti chiede da che parte della famiglia sei.", o: [["racconta", "Racconti una zia che ogni famiglia ha."], ["ascolta", "«E lei?» E lasci che faccia tutto l'albero genealogico."], ["scherza", "«Dalla parte del buffet.»"]] },
    { t: "Sta per fare un brindisi e ha perso il foglietto.", o: [["sodo", "Suggerisci due parole: «salute» e «grazie»."], ["ascolta", "Ti fai dire che cosa c'era scritto, e lo ricordate insieme."], ["complimento", "«A braccio verrà meglio: ha la voce giusta.»"]] }],
  museo: [
    { t: "Vuole sapere che cosa vedi, in quel quadro tutto blu.", o: [["racconta", "Racconti un ricordo blu."], ["scherza", "«Un quadro rosso, molto triste.»"], ["ascolta", "Chiedi che cosa ci vede chi te l'ha chiesto."]] },
    { t: "Fotografa la targhetta e non il quadro.", o: [["complimento", "«Finalmente qualcuno che legge.»"], ["scherza", "Ti metti in posa accanto all'estintore."], ["sodo", "Indichi la sala dopo: «Di là è meglio»."]] },
    { t: "Ha toccato una statua, e adesso suona tutto.", o: [["sodo", "Indichi l'uscita con un cenno del capo."], ["ascolta", "Resti lì accanto finché non smette."], ["racconta", "Racconti di quella volta con il vaso."]] }],
};
export const GESTO_OK = ["Un sorriso. Questa se la ricorda.", "Ha funzionato: le spalle si abbassano di un dito.", "Vi date del tu senza accorgervene.", "«Ecco, finalmente qualcuno di normale.»"];
export const GESTO_MEH = ["Passa così, senza lasciare traccia.", "Un cenno educato. Poteva andare meglio, poteva andare peggio.", "Annuisce, e guarda altrove."];
export const GESTO_NO = ["Un silenzio. Lungo.", "Non era il momento. Si vede benissimo.", "Fa un passo indietro, e ti guarda meglio."];

export const FACT_OK = ["Annuisce: è quello che si aspettava.", "«Ah, ecco. Mi pareva.»", "Se lo segna in testa, accanto al tuo nome.", "«Giusto, me l'avevano detto.»"];
export const FACT_NEW = ["Non ci avevi mai pensato, ed è uscita benissimo. Adesso è vera.", "Inventata lì per lì. Da oggi fa parte di te.", "Suona bene. Ti tocca ricordartela.", "Nemmeno una pausa. Segnalo nel fascicolo."];
export const FACT_NO = ["Ti guarda. Ti riguarda. Non dice niente.", "«Strano. Avrei detto altro.»", "Lo hai detto con sicurezza. Peccato che sia la vita di qualcun altro.", "Un attimo di troppo, e la risposta sbagliata."];
export const QUIZ_OK = ["«Si sente, chi ne sa.»", "Prende appunti. Davvero.", "«Finalmente qualcuno che me lo spiega.»"];
export const QUIZ_NO = ["«Ma… è sicuro?» E intanto fa un passo indietro.", "Ride. Poi capisce che dicevi sul serio.", "Chi passa si volta a guardare."];

/** Qualcuno ti ha già visto, ma con un altro nome. {n} è il nome che ricorda. */
export const DOUBLE_ASK = ["«Scusi… ma lei non è {n}?»", "«{n}! Che ci fai qui?» E poi un dubbio.", "«Ci conosciamo. Lei somiglia moltissimo a {n}.»"];
export const DOUBLE_OPTS: { id: "sbaglio" | "parente" | "verita"; text: string }[] = [
  { id: "sbaglio", text: "«Mi scambia con qualcun altro.» E lo dici con un sorriso." },
  { id: "parente", text: "«Siamo parenti! Ce lo dicono sempre, ai matrimoni.»" },
  { id: "verita", text: "Abbassi la voce: «Sì, sono io. Ti spiego dopo.»" },
];
export const DOUBLE_SAY: Record<"sbaglio" | "parente" | "verita", { ok: string; no: string }> = {
  sbaglio: { ok: "«Ah, mi perdoni. Ha una faccia comune.» Quasi ti offendi.", no: "«No no. Io le facce non le sbaglio.»" },
  parente: { ok: "«Ecco! Lo dicevo, io. Mi saluti {n}.» Ti toccherà salutarti.", no: "«Strano: {n} dice di non avere parenti.»" },
  verita: { ok: "Una strizzata d'occhio. «Non ho visto niente.» È una persona amica.", no: "«Quindi ha due nomi.» Lo dice a voce un po' troppo alta." },
};

export const HABITS: Record<HabitId, { text: string; done: string[] }> = {
  giornale: { text: "Il giornale, sempre dalla stessa edicola", done: ["«Il solito?» Sì, il solito.", "Oggi il resto te lo dà in monete da venti. Vi conoscete, ormai."] },
  caffe: { text: "Un caffè al banco, alle otto e dieci", done: ["La tazzina arriva prima che tu parli.", "Hai un posto. Qualcuno ci si era seduto, e si è alzato."] },
  piccioni: { text: "Le briciole ai piccioni della piazza", done: ["Ti riconoscono. È lusinghiero, e un po' inquietante.", "Uno zoppica. Gli hai dato un nome."] },
  coro: { text: "Le prove del coro di quartiere", done: ["Muovi le labbra. Finora non se n'è accorto nessuno.", "Terza fila, a sinistra: ormai è il tuo posto."] },
  lotto: { text: "Gli stessi tre numeri alla lotteria", done: ["Non escono. Se uscissero, saresti nei guai.", "«Sempre quelli?» Sempre quelli."] },
  cane: { text: "Una passeggiata con un cane in prestito", done: ["Tutti salutano il cane. Poi, per educazione, anche te.", "Ha scelto lui la strada. Tu hai scelto il nome."] },
  nuoto: { text: "Quattro vasche alla piscina comunale", done: ["Armadietto trentuno. La chiave ha il tuo nome. Quello finto.", "Oggi cinque. Non dirlo a nessuno."] },
  scacchi: { text: "Una mossa di scacchi al parco", done: ["Una mossa al giorno, la partita dura da un mese.", "Hai perso un cavallo. Il pensionato ha guadagnato un amico."] },
  lavanderia: { text: "La lavatrice a gettoni, il numero quattro", done: ["Mezz'ora di oblò. La vita vera è questa.", "Un calzino in più del previsto. Lo tieni."] },
  libri: { text: "Un libro preso in prestito, e riportato", done: ["Un timbro sulla scheda. Esisti, è scritto lì.", "Ti hanno tenuto da parte quello nuovo."] },
  balcone: { text: "Una pianta da annaffiare sul balcone", done: ["Il vicino di fronte ha alzato la mano. Hai alzato la mano.", "Una foglia nuova. Ti è quasi scesa una lacrima. Non era nel fascicolo."] },
  messaggio: { text: "Una telefonata a una zia che non esiste", done: ["«Sì, zia. Mangio, zia.» In cabina hanno sorriso tutti.", "Oggi la zia ha raffreddore. Hai dovuto promettere una sciarpa."] },
};

/** Gli inviti. need: il mestiere che ci si aspetta da te. */
export type EventDef = { id: string; place: PlaceId; title: string; text: string; need?: JobId };
export const EVENTS: EventDef[] = [
  { id: "nozze", place: "sala", title: "Il matrimonio di qualcuno", text: "Ognuna delle due famiglie pensa che tu venga dall'altra. Il segnaposto ha già il tuo nome." },
  { id: "rimpatriata", place: "sala", title: "Vent'anni dopo la maturità", text: "Una rimpatriata di classe. Non era la tua classe, ma nella foto c'è un posto sfocato." },
  { id: "riunione", place: "condominio", title: "Assemblea straordinaria", text: "All'ordine del giorno: la caldaia, i piccioni, e «chi abita davvero all'interno sette»." },
  { id: "asta", place: "museo", title: "Un'asta di beneficenza", text: "Basta non alzare la mano. Nemmeno per salutare." },
  { id: "bambini", place: "biblioteca", title: "Letture ad alta voce", text: "Dodici bambini, un cuscino, un drago. Fanno più domande della polizia." },
  { id: "tappo", place: "bar", title: "La serata a quiz", text: "La squadra ha bisogno di un quarto. Vogliono anche sapere tutto di te, fra una domanda e l'altra." },
  { id: "bancarella", place: "mercato", title: "Un banco da tenere per un'ora", text: "«Torno subito.» La fila è già di sei persone." },
  { id: "delegazione", place: "stazione", title: "Il cartello con un nome", text: "Aspetti una delegazione. Il nome sul cartello, stavolta, è quello che porti tu.", need: "lingue" },
  { id: "torneo", place: "circolo", title: "Il torneo di briscola", text: "Eliminazione diretta. Si perde ai punti o alle chiacchiere." },
  { id: "gara", place: "circolo", title: "La giuria delle torte", text: "Undici torte, un coltello, e chi le ha fatte ti guarda masticare.", need: "gusto" },
  { id: "ascensore", place: "condominio", title: "Due ore fra il terzo e il quarto", text: "L'ascensore si è fermato, e dentro c'è chi non smette di parlare. Tu, in teoria, sai che cosa fare.", need: "ascensori" },
  { id: "balletto", place: "sala", title: "Il pianoforte della sala grande", text: "Qualcuno ha detto che suoni. Il coperchio è già alzato.", need: "piano" },
  { id: "falco", place: "museo", title: "Il falco nell'atrio", text: "È entrato da un lucernario, e sembra a suo agio. Cercano una persona competente.", need: "uccelli" },
  { id: "visita", place: "condominio", title: "Visita all'appartamento", text: "Trilocale, luminoso, da rivedere. La fila dei visitatori arriva al portone.", need: "case" },
  { id: "sfilata", place: "mercato", title: "Fiori per una signora importante", text: "Trecento peonie, un furgone in doppia fila, e tutti che chiedono a te.", need: "fiori" },
  { id: "conferenza", place: "biblioteca", title: "Conferenza: il mondo in piano", text: "Le sedie sono occupate, il proiettore no. A parlare dovresti essere tu.", need: "scuola" },
  { id: "bilancio", place: "circolo", title: "Il bilancio del circolo", text: "Mancano quattro crediti e mezzo dal 1998. Hanno fatto il tuo nome.", need: "conti" },
  { id: "banchetto", place: "stazione", title: "Il banchetto della prevenzione", text: "Misuri la pressione e rispondi alle domande. Le domande, soprattutto.", need: "farmacia" },
  { id: "sinistro", place: "bar", title: "Il vetro del bar", text: "Un pallone, una vetrina, quattro versioni. Vogliono sapere chi paga.", need: "polizze" },
  { id: "inaugura", place: "museo", title: "L'inaugurazione", text: "Un'opera nuova coperta da un telo, un buffet scoperto. Ti hanno chiesto due righe.", need: "stampa" },
  { id: "trasloco", place: "condominio", title: "Una mano per il trasloco", text: "Sei piani, un pianoforte giocattolo, e il vicinato affacciato a ogni pianerottolo." },
  { id: "ritardo", place: "stazione", title: "Quattro ore di ritardo", text: "Il treno non parte. Sulla panchina, dopo un'ora, ci si racconta tutto." },
  { id: "funerale", place: "sala", title: "Il rinfresco dopo la cerimonia", text: "Nessuno ricorda bene come conoscevi la persona scomparsa. Nemmeno tu, a dire il vero." },
  { id: "premio", place: "bar", title: "Cliente dell'anno", text: "Hai vinto un premio per la costanza. C'è una targa, e c'è da fare un discorso." },
];
export const eventById = new Map(EVENTS.map((e) => [e.id, e]));
export const WALK: Record<PlaceId, string> = {
  bar: "Due chiacchiere al banco. Il giornale di ieri è ancora buono.", mercato: "Un giro fra i banchi, con una borsa di tela e nessuna fretta.", circolo: "Una partita, un amaro, le stesse storie di martedì.", biblioteca: "Un tavolo vicino alla finestra, e qualcuno che legge oltre la tua spalla.",
  condominio: "Le scale, il cortile, la posta degli altri.", stazione: "Un caffè al binario uno. Tutti hanno qualcuno da aspettare.", sala: "Ballo del pomeriggio, ingresso libero, scarpe comode.", museo: "La domenica è gratis. Oggi no, ma conosci qualcuno all'ingresso.",
};

export const CLASH_SAY = [
  "{a} e {b} si sono visti. Si è parlato di {n}: due racconti, due vite diverse.",
  "Una frase buttata lì: {a} e {b} hanno confrontato quello che sanno di {n}. Non torna.",
  "{a} ha detto una cosa, {b} ne ha detta un'altra. In mezzo ci sei tu, con il nome di {n}.",
];
export const FACE_SAY = ["{a} conosce {n}. {b} conosce {m}. Hanno descritto la stessa faccia.", "«Aspetta: gli stessi occhi, la stessa giacca?» {a} e {b} hanno messo insieme {n} e {m}."];
export const CLASH_OK = ["{a} e {b} hanno parlato di {n}. Le storie combaciano: due conferme sono quasi una prova.", "Il nome di {n} è venuto fuori fra {a} e {b}. Hanno detto le stesse cose, e poi hanno cambiato argomento."];
export const FIX_SAY = ["«Ma no, ti avevo detto un'altra cosa. Avrai capito male.» E piano piano se ne convince.", "Ne riparlate, come per caso. Alla terza volta la versione giusta è quella che ricorda.", "Un caffè, una risata, e quel dettaglio torna al suo posto."];

export const BURN_SAY = ["{w} ti aspetta sotto casa, con le braccia conserte. «{n} non esiste. Vero?»", "{w} ha messo in fila le storie, una accanto all'altra. Poi ha chiamato il numero sul biglietto. Ha risposto una pizzeria.", "Una mano sulla spalla: è {w}. «Facciamo che mi dici come ti chiami davvero.»"];
export const BURN_END: Record<"sparisci" | "confessa" | "gemello", { ok: string; no: string }> = {
  sparisci: { ok: "Una valigia, una porta che si chiude piano. Di quel nome resta una pianta sul balcone, che ora annaffia il vicino.", no: "" },
  confessa: { ok: "Racconti tutto, o quasi. {w} ascolta fino in fondo, poi dice: «Domani a chi me lo chiede, tu sei {n}».", no: "Racconti tutto. {w} ascolta fino in fondo, poi telefona alla Guardia. Con molta educazione." },
  gemello: { ok: "«Ah, quella persona? Siamo gemelli. Una lunga storia.» Contro ogni logica, {w} chiede scusa.", no: "«Gemelli.» {w} ripete la parola, assaporandola. Poi scoppia a ridere, e non è una bella risata." },
};
export const ENDS = { 3: ["Se qualcuno chiede di te, metà quartiere è pronta a giurare.", "Impeccabile. Per un attimo ci hai creduto anche tu."], 2: ["È andata bene. Un dettaglio traballa, ma lo sai solo tu.", "Quasi perfetto: la gente, di solito, non fa caso al quasi."], 1: ["Ne esci senza danni, con qualche crepa.", "Hai sudato. Si è visto."], 0: ["Meglio cambiare strada, per qualche giorno.", "Un disastro educato. Nessuno ha detto niente, e questo è il problema."] } as Record<number, string[]>;
export const DOUBLE_WIN = ["Le due storie non stanno insieme. Hai trovato il punto dove la vita finta si scuce.", "Eccola, la cucitura. Un lavoro pulito, il tuo."];
export const DOUBLE_LOSE = ["Quelle due potevano essere vere insieme. La cucitura era altrove."];
export const FIRST = ["Andrea", "Alex", "Noa", "Robin", "Sasha", "Kim", "Ariel", "Morgan", "Micha", "Jules", "Charlie", "Nico", "Sam", "Dominique", "Eden", "Remi", "Jamie", "Yael", "Toni", "Camille", "Rio", "Sky", "Lou", "Ale"];
export const LAST = ["Verdi", "Fontana", "Lindqvist", "Moreau", "Sandoval", "Petrov", "Okafor", "Castelli", "Haas", "Tanaka", "Marchetti", "Quinn", "Belmonte", "Novak", "Fiore", "Winter", "Ferro", "Almeida", "Rossetti", "Vance", "Pellegrini", "Duarte", "Grimaldi", "Holm", "Serra", "Bianchi", "Kowalski", "Mancini", "Silva", "Conte"];
