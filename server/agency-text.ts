// Le parole dei casi: chi bussa e che cosa racconta, che tracce restano per terra, come risponde la gente, come va a finire.
// Di chi è coinvolto non si dice mai se è uomo o donna. Regole e conti stanno in server/agency.ts.
import type { ShopKind } from "../shared/shops.ts";
import type { DeptId } from "../shared/places.ts";
import type { Dim, Kind, LeadKind, Mean, Motive } from "../shared/agency.ts";
import type { Eff } from "./block-text.ts";

// ------------------------------------------------------------------ chi bussa
/** room: dove si va con la torcia. proof: quello che si vede dalla finestra giusta. */
export type Premise = { title: string; text: string; room: { k: "bottega"; id: ShopKind } | { k: "stanza"; id: DeptId }; proof: string };
const B = (id: ShopKind) => ({ k: "bottega", id }) as const;
const S = (id: DeptId) => ({ k: "stanza", id }) as const;
const P = (title: string, room: Premise["room"], text: string, proof: string): Premise => ({ title, text, room, proof });
export const PREMISES: Record<Kind, Premise[]> = {
  furto: [
    P("La collana della zia", B("moda"), "È sparita dalla teca fra le nove e la chiusura. Non vale molto, ma la zia ci parlava.", "Apre un cassetto, ne tira fuori una collana e la tiene contro la luce. Poi la rimette via in fretta."),
    P("Quattro rulli su sei", B("video"), "Il film di domenica non si può proiettare: mancano quattro rulli. Chi li ha presi sapeva quali prendere.", "Srotola mezzo metro di pellicola davanti alla lampada e conta i fotogrammi con il dito."),
    P("Il primo disco", B("dischi"), "Il primo disco inciso in città, una copia sola. Nella custodia adesso c'è un disco di polke.", "Mette sul piatto un disco senza etichetta, e abbassa il volume quando qualcuno passa per le scale."),
    P("La cassa del torneo", B("giochi"), "I soldi del torneo erano in una scatola di biscotti. La scatola c'è ancora. Anche i biscotti.", "Fa pile di monete da dieci, e le copre con un tovagliolo quando squilla il telefono."),
  ],
  ricatto: [
    P("Cinque fotografie", B("foto"), "Me ne arriva una alla settimana. Alla sesta vogliono dei soldi. Nelle foto non faccio niente di male, ma non sono dove avevo detto.", "Appende cinque fotografie ad asciugare, e una sesta la guarda a lungo."),
    P("La bobina del lunedì", S("linea"), "Una telefonata di vent'anni fa, registrata. Chi ce l'ha me ne fa sentire dieci secondi ogni lunedì.", "Mette una bobina sul registratore, ascolta dieci secondi e segna un orario su un foglio."),
    P("Il quaderno delle ricette", B("pane"), "Dicono che la mia ricetta più famosa è copiata. È vero. Non deve saperlo nessuno.", "Ha davanti un vecchio quaderno unto, e ne ricopia una pagina ritagliando le parole dai giornali."),
    P("Due nomi", S("pratiche"), "Ho cambiato nome trent'anni fa e nessuno me l'ha mai chiesto. Adesso qualcuno me lo scrive sui vetri dell'auto.", "Ricalca un vecchio documento contro il vetro della finestra, e sorride."),
  ],
  lettere: [
    P("Caro palazzo", B("bucato"), "Lettere senza firma, a tutto il palazzo. A ognuno dicono che cosa si sente dal muro. Ed è tutto vero.", "Ritaglia parole da una rivista e le incolla con una pinzetta, una per una."),
    P("Firmato: nessuno", S("pratiche"), "In ufficio ne arrivano due al giorno. Correggono la grammatica di chi comanda.", "Batte a macchina con un dito solo, strappa il foglio, ricomincia."),
    P("Una stella su cinque", B("cafe"), "Qualcuno ha recensito tutto quello che servo, per un anno, senza mai sedersi a un tavolo.", "Assaggia qualcosa da un cartoccio, chiude gli occhi e scrive mezza pagina."),
    P("Fra le pagine", B("libri"), "Sono infilate nei libri che presto. Chi le legge arrossisce e non torna più.", "Infila un foglietto fra le pagine di un libro, poi ne prende un altro dalla pila."),
  ],
  talpa: [
    P("Un credito in più", S("borsa"), "Ogni volta che facciamo un'offerta, qualcuno ne fa una più alta. Di un credito. Uno.", "Legge dei numeri al telefono, piano, con la mano davanti alla bocca."),
    P("La prima pagina degli altri", S("bozze"), "Le nostre notizie escono il giorno prima. Sul giornale degli altri.", "Piega una bozza in quattro, la nasconde in un giornale e lo lascia sul davanzale."),
    P("Il piatto di domani", B("cafe"), "Qui di fronte sanno che cosa cucinerò domani. Lo sanno prima di me.", "Fa segnali con una lampada verso il palazzo di fronte: tre corti, uno lungo."),
    P("Progetto Airone", S("esperimenti"), "Del progetto sapevamo in sei. Stamattina ne parlavano sull'autobus.", "Ricopia un disegno tecnico su carta da forno e lo arrotola dentro un tubo."),
  ],
  truffa: [
    P("L'enciclopedia del futuro", B("libri"), "Ho pagato ventiquattro volumi. Mi è arrivato l'indice.", "Riempie scatole di giornali vecchi e ci incolla sopra la stessa etichetta, sempre la stessa."),
    P("Complimenti, hai vinto", S("sportello"), "Avevo vinto un'automobile. Bastava pagare il bollo. L'ho pagato quattro volte.", "Prova tre voci diverse davanti allo specchio, con la cornetta in mano."),
    P("L'acqua che ringiovanisce", B("farmacia"), "L'ho bevuta per un mese. È acqua. Però fresca.", "Riempie bottigliette al rubinetto, una dopo l'altra, e ci mette un tappo dorato."),
    P("Il terreno con vista", S("pratiche"), "Ho comprato un terreno con vista. La vista c'è: è quella del terreno accanto.", "Dipinge una collina su una cartolina, poi ci aggiunge una casa."),
  ],
  sabotaggio: [
    P("Il martedì del caffè", B("bar"), "La macchina del caffè si ferma ogni martedì. Il martedì è il giorno buono del bar qui di fronte.", "Fa girare fra le dita una guarnizione, e la mette in un barattolo insieme ad altre otto."),
    P("Undici minuti di verde", S("semafori"), "Tutti i semafori verdi, insieme, per undici minuti. È andata bene solo perché era domenica.", "Su un foglio grande c'è disegnato un incrocio: ci muove sopra tre bottoni come fossero automobili."),
    P("Un quarto di tono", B("dischi"), "Qualcuno ha scordato il pianoforte un tasto al giorno. Al concerto se ne sono accorti tutti.", "Tira fuori da una borsa una chiave da accordatore e la lucida con calma."),
    P("Le rose di dicembre", B("fiori"), "Di notte qualcuno spegne la stufa della serra. Le rose non hanno mai fatto male a nessuno.", "Appoggia sul davanzale un termometro da serra, e scrive la temperatura su un'agenda."),
  ],
  scomparsa: [
    P("È uscita a prendere il pane", B("pane"), "Mia sorella, cinque giorni fa. Il pane me l'ha fatto recapitare. Lei no.", "Apparecchia per due. Dalla cucina spunta una mano che prende il sale."),
    P("La socia", S("negozio"), "Ha svuotato il cassetto, ha annaffiato le piante e ha spento la luce. Non è da lei, spegnere la luce.", "Passa una valigia dalla finestra a una donna che aspetta sulla scala antincendio."),
    P("Non prima di domenica", S("viaggi"), "La nonna ha ottantun anni e un abbonamento ferroviario. Ha lasciato un biglietto: «Non cercatemi prima di domenica.»", "Dietro la tenda due persone ballano un valzer. Una è molto più anziana dell'altra, e conduce."),
    P("Ada", B("fiori"), "La tartaruga del custode. Ha sessant'anni e non è mai andata più in là del cortile.", "Mette una foglia di lattuga sul tappeto. La foglia, piano piano, si muove."),
  ],
  testamento: [
    P("Il cassetto a destra", S("cassette"), "Il testamento era nel cassetto a destra. Adesso nel cassetto a destra c'è l'elenco del telefono.", "Legge un foglio bollato in piedi, vicino alla stufa accesa. Poi lo ripiega."),
    P("La casa sul porto", S("porto"), "La casa andava a chi sapeva suonare la fisarmonica. Il foglio è sparito. La fisarmonica no.", "Muove le dita su una fisarmonica senza farla suonare. Accanto, sulla sedia, un foglio bollato."),
    P("Tre eredi e un pappagallo", S("scaffali"), "Il pappagallo lo sa, dov'è finito il testamento. Ma ripete solo: «Dietro, dietro.»", "Stacca un quadro dal muro, controlla una busta incollata sul retro, lo riattacca storto."),
    P("Due firme uguali", S("pratiche"), "Di testamenti ne sono saltati fuori due, identici, con due nomi diversi. Uno l'hanno scritto la settimana scorsa.", "Prova la stessa firma venti volte, e alla ventunesima annuisce."),
  ],
  ammiratore: [
    P("Fiori di campo", B("fiori"), "Un mazzo ogni venerdì, sempre fresco. Qui intorno, di campi, non ce ne sono.", "Lega un mazzo di fiori di campo con uno spago, lo scioglie, lo lega di nuovo."),
    P("La canzone delle undici", S("regia"), "Ogni sera alle undici qualcuno chiede alla radio la stessa canzone, per me. Il mio nome lo pronuncia benissimo.", "Alle undici in punto accende la radio, si siede per terra e muove le labbra insieme alla canzone."),
    P("Caffè pagato", B("cafe"), "Da un mese il mio caffè è già pagato. Al banco dicono solo: «Buona giornata, da parte di chi sai.» Io non so.", "Conta delle monete, le chiude in una busta e ci scrive sopra una parola sola."),
    P("Disegni sul vetro", B("moda"), "La mattina, quando il vetro si appanna, c'è un disegno. Ieri era la mia faccia, e mi somigliava.", "Disegna un viso su un foglio, guarda verso la strada, corregge gli occhi."),
  ],
  innocente: [
    P("Non ha la patente", S("celle"), "Dicono che al volante del furgone c'era una persona a cui voglio bene. Non ha la patente. Ha paura perfino dell'autobus.", "Su una sedia, con un volante staccato in mano, rifà una curva a occhi chiusi."),
    P("Quattrocento giacche uguali", B("moda"), "In custodia per colpa di una giacca. Di giacche così ne hanno vendute quattrocento.", "Butta una giacca nella stufa un pezzo alla volta, cominciando dai bottoni."),
    P("Era con me", B("bar"), "Quella sera giocavamo a carte. Non mi crede nessuno: dicono che a carte mentono tutti.", "Rovescia un sacchetto sul letto: una decina di orologi. Ne carica uno e lo ascolta."),
    P("Ha confessato troppo", S("udienze"), "Ha confessato. Ha confessato anche l'incendio del 1912 e il furto della luna.", "Rilegge un ritaglio di giornale appeso al muro, e ride con la mano sulla bocca."),
  ],
  fantasma: [
    P("Il pianoforte del quarto piano", B("dischi"), "Suona di notte. Il quarto piano è vuoto da nove anni, e il pianoforte l'hanno venduto.", "Appoggia un altoparlante al muro, gira una manopola e resta in ascolto."),
    P("Undici passi", S("scaffali"), "In soffitta: undici passi, una pausa, undici passi. La soffitta è lunga sei.", "Cammina avanti e indietro con due scarpe infilate su due bastoni."),
    P("La luce delle tre e dieci", S("torre"), "Sulla torre si accende una luce, ogni notte. La corrente, lì, l'hanno tagliata da anni.", "Punta una lampada verso la torre con uno specchio, guarda l'orologio, la spegne."),
    P("Il telefono che ride", S("linea"), "Suona, rispondo, e qualcuno ride. Una bella risata, per carità.", "Ride dentro una cornetta, riattacca, e torna a lavare i piatti."),
  ],
  doppiavita: [
    P("Il corso di tango", B("dischi"), "Il martedì, dice, va a un corso di tango. In due anni non ha imparato un passo.", "Due ombre montano un trenino elettrico. Una si mette il cappello da capostazione."),
    P("Lo spazzolino giallo", S("hotel"), "Ho trovato uno spazzolino in più nella borsa da viaggio. «È il tuo», dice. Il mio è giallo.", "Apre la porta a qualcuno, prende un pacco e riceve un abbraccio lungo."),
    P("Gli straordinari", S("codice"), "Torna tardi, dice che lavora. In ufficio mi hanno chiesto come va la pensione.", "Due persone a un tavolo contano gettoni e ridono piano, come a scuola."),
    P("Un nome nel sonno", B("cafe"), "Nel sonno dice un nome, sempre lo stesso. A colazione parla d'altro.", "Mostra una fotografia a qualcuno che non si vede bene. Restano in silenzio, vicini."),
  ],
};

// ------------------------------------------------------------------ che cosa resta per terra
/** Una traccia dice che segno ha chi è stato, senza dire chi è. */
export const TRACE: Record<Dim, Record<string, string[]>> = {
  mano: { sinistra: ["Il nodo dello spago è stretto al contrario: chi l'ha fatto usa la sinistra.", "La sbavatura sul foglio va dalla parte sbagliata: chi scriveva usa la sinistra."], destra: ["Il fiammifero è stato sfregato da destra: chi l'ha acceso usa la destra.", "Il taglio parte da destra e scende: chi teneva la lama usa la destra."] },
  scarpa: { "37": ["Un'impronta intera nella polvere: è un 37."], "39": ["Un'impronta intera nella polvere: è un 39."], "41": ["Un'impronta intera nella polvere: è un 41."], "43": ["Un'impronta intera nella polvere: è un 43."], "45": ["Un'impronta intera nella polvere: è un 45."] },
  vizio: { filtro: ["Un mozzicone con il filtro, schiacciato con calma."], rollate: ["Una cartina e qualche filo di tabacco sfuso."], gomma: ["Una gomma da masticare sotto il bordo del tavolo, ancora morbida."], menta: ["La stagnola di una mentina, piegata a barchetta."], stecchino: ["Uno stecchino spezzato in due, lasciato in fila."] },
  inchiostro: { blu: ["Una goccia d'inchiostro blu, tonda, sul pavimento."], nero: ["Una goccia d'inchiostro nero, tonda, sul pavimento."], verde: ["Una goccia d'inchiostro verde, tonda, sul pavimento."], viola: ["Una goccia d'inchiostro viola, tonda, sul pavimento."] },
  profumo: { lavanda: ["Un fazzoletto dimenticato, che sa ancora di lavanda."], limone: ["Un fazzoletto dimenticato, che sa ancora di limone."], tabacco: ["Un fazzoletto dimenticato, che sa ancora di tabacco dolce."], sapone: ["Un fazzoletto dimenticato, che sa ancora di sapone."], officina: ["Un fazzoletto dimenticato, che sa ancora di olio da officina."], vaniglia: ["Un fazzoletto dimenticato, che sa ancora di vaniglia."] },
  pelo: { gatto: ["Peli di gatto sulla sedia. Qui, di gatti, non ne entrano."], cane: ["Peli di cane sul tappeto, tanti e corti."], penne: ["Una piuma verde, piccola, dietro la porta."] },
  mezzo: { bici: ["Una molletta da pantaloni, di quelle che usa chi va in bicicletta."], motorino: ["Due gocce di miscela vicino all'ingresso, da motorino."], auto: ["Una ricevuta di parcheggio, con l'ora di quella sera."], tram: ["Un biglietto del tram, timbrato quella sera."] },
  voce: { bassa: ["Dal corridoio hanno sentito una voce bassa che contava."], roca: ["Dal corridoio hanno sentito una voce roca che contava."], squillante: ["Dal corridoio hanno sentito una voce squillante che contava."], naso: ["Dal corridoio hanno sentito una voce che parlava con il naso."] },
  occhiali: { si: ["Chi passava ricorda due lenti che riflettevano il lampione: portava gli occhiali."], no: ["Chi passava ha visto bene gli occhi: niente occhiali."] },
  capelli: { neri: ["Chi passava ricorda dei capelli neri."], chiari: ["Chi passava ricorda dei capelli grigi, o bianchi."], rossi: ["Chi passava ricorda dei capelli rossi."], tinti: ["Chi passava ricorda dei capelli di un colore che non esiste."] },
  vestito: { blu: ["Chi passava ha visto una manica blu."], rosso: ["Chi passava ha visto una manica rossa."], verde: ["Chi passava ha visto una manica verde."], marrone: ["Chi passava ha visto una manica marrone."], viola: ["Chi passava ha visto una manica viola."], giallo: ["Chi passava ha visto una manica gialla."], scuro: ["Chi passava ha visto una manica scura, quasi nera."], chiaro: ["Chi passava ha visto una manica chiara."] },
};
/** Il disegno di ogni traccia sul pavimento. */
export const TRACE_ART: Partial<Record<Dim, string>> = { mano: "nodo", scarpa: "orma", vizio: "cicca", inchiostro: "goccia", profumo: "fazzoletto", pelo: "peli", mezzo: "biglietto" };

/** Com'è andata: ogni indizio va bene per più di un modo. Il caso è chiaro quando ne resta uno solo. */
export type HowClue = { text: string; fits: Mean[]; art: string };
const W = (art: string, text: string, ...fits: Mean[]): HowClue => ({ art, text, fits });
export const HOW_CLUES: HowClue[] = [
  W("serratura", "Porte e finestre: nessuno ha forzato niente.", "chiave", "dentro", "scusa", "modem", "turno", "complice", "posta", "cabina", "distrazione"),
  W("serratura", "C'è un'ombra di cera nel buco della serratura.", "chiave"),
  W("chiave", "La chiave di scorta è tornata al gancio sbagliato.", "chiave", "complice", "turno"),
  W("foglio", "Lo scontrino di un ferramenta: un duplicato, fatto in fretta.", "chiave"),
  W("mani", "La polvere sul davanzale ha il segno di due mani.", "finestra", "tetto"),
  W("vetro", "Un vetro è stato tolto con calma e appoggiato per terra.", "finestra"),
  W("terra", "C'è terra di vaso sul pavimento, proprio sotto la finestra.", "finestra", "tetto"),
  W("tegola", "Un pezzo di tegola, e sotto del fango fresco.", "tetto"),
  W("scala", "Qualcuno ha spostato la scala del cortile.", "tetto", "finestra"),
  W("lampadina", "La lampadina è svitata di mezzo giro: chi c'era si è mosso al buio.", "finestra", "tetto", "dentro", "chiave"),
  W("acqua", "Il cerchio d'acqua di un ombrello, dietro la tenda. Qualcuno è rimasto lì a lungo.", "dentro"),
  W("briciole", "Briciole dietro lo scaffale: qualcuno ha cenato qui, aspettando.", "dentro"),
  W("foglio", "Nel registro delle visite c'è una firma che non si legge.", "scusa", "dentro"),
  W("biglietto", "Il biglietto da visita di una ditta che non esiste.", "scusa"),
  W("tesserino", "Un tesserino scritto a macchina, storto, con una foto ritagliata.", "scusa"),
  W("tazza", "In cucina ci sono due tazze, e una non è di nessuno.", "complice", "scusa"),
  W("cavo", "Il cavo del modem è tiepido: ha lavorato tutta la notte.", "modem"),
  W("nastro", "Un nastro di carta da telescrivente, strappato a metà.", "modem"),
  W("foglio", "Il registro delle chiamate ha un buco di undici minuti.", "modem", "turno", "cabina"),
  W("gettone", "Un gettone del telefono, consumato dalle dita.", "cabina"),
  W("foglio", "Sulla bolletta c'è una chiamata di quaranta secondi, da un numero pubblico.", "cabina", "scusa"),
  W("busta", "L'angolo di una busta, sotto lo zerbino.", "posta"),
  W("busta", "Il francobollo è nuovo, ma il timbro non c'è: l'ha portata qualcuno a mano.", "posta", "complice"),
  W("zerbino", "Lo zerbino è storto, ma nella polvere dell'ingresso non c'è un passo: da fuori non è entrato nessuno.", "posta", "modem", "cabina", "complice", "turno"),
  W("foglio", "Il foglio dei turni ha una riga corretta a penna.", "turno"),
  W("orologio", "L'orologio della sala era avanti di dieci minuti: qualcuno l'ha toccato.", "turno", "dentro", "distrazione"),
  W("lampadina", "La lampada grande è ancora calda: è successo a luci accese, con la gente intorno.", "turno", "distrazione", "scusa"),
  W("biglietto", "Il volantino di uno spettacolo in strada, mai autorizzato, proprio a quell'ora.", "distrazione"),
  W("campanello", "L'allarme è suonato per niente, due volte.", "distrazione", "tetto"),
  W("ciotola", "La ciotola del cane di guardia è piena: chi c'era, il cane lo conosceva.", "complice", "chiave", "turno"),
  W("chiavistello", "La porta di servizio è stata aperta da dentro.", "complice", "dentro"),
  W("foglio", "Un appunto con la pianta delle stanze, disegnata da chi ci vive.", "complice"),
];
/** Perché: ogni indizio va bene per qualche movente. */
export type WhyClue = { text: string; fits: Motive[]; art: string };
const Y = (art: string, text: string, ...fits: Motive[]): WhyClue => ({ art, text, fits });
export const WHY_CLUES: WhyClue[] = [
  Y("monete", "C'erano dei contanti sul tavolo, e non li ha toccati nessuno.", "gelosia", "vendetta", "paura", "orgoglio", "amore", "gioco", "principio"),
  Y("foglio", "Una cifra scritta a matita, cerchiata tre volte.", "soldi", "paura"),
  Y("foto", "Una fotografia strappata. Una sola, e solo a metà.", "gelosia", "amore", "vendetta"),
  Y("foglio", "Un biglietto: «Adesso siamo pari.»", "vendetta"),
  Y("vetro", "Un bicchiere rotto e raccolto male: a chi c'era tremavano le mani.", "paura", "amore"),
  Y("gesso", "Un sorriso disegnato con il gesso, dove prima o poi qualcuno avrebbe guardato.", "gioco", "orgoglio"),
  Y("giornale", "Un ritaglio di giornale su un torto di dieci anni fa.", "vendetta", "principio"),
  Y("foglio", "Un volantino piegato in quattro: «Non tutto si compra.»", "principio"),
  Y("fiore", "Un fiore secco fra due pagine.", "amore", "gelosia"),
  Y("carte", "Un mazzo di carte con un asso in più.", "gioco", "soldi"),
  Y("busta", "Una lettera di scuse mai spedita.", "paura", "amore", "principio"),
  Y("coppa", "Una coppa da secondo posto, buttata nel cestino.", "orgoglio", "gelosia"),
];
export const DECOYS: [string, string][] = [
  ["bottone", "Un bottone. È del tuo impermeabile."], ["foglio", "Una lista della spesa: latte, lampadine, coraggio."], ["monete", "Una moneta fuori corso. Porta fortuna, dicono quelli che non l'hanno trovata."],
  ["tappo", "Un tappo di bottiglia, vecchio di anni."], ["fiore", "Un petalo. In questa stagione."], ["carte", "Un sette di quadri. Il resto del mazzo sta giocando altrove."], ["graffetta", "Una graffetta piegata a forma di cigno."],
  ["gomitolo", "Un gomitolo. Nessun gatto in vista."], ["matita", "Una matita morsicata da un bambino, o da un contabile."], ["guanto", "Un guanto spaiato. Il mondo ne è pieno."], ["biglietto", "Un biglietto del cinema, di un film che nessuno ricorda."],
  ["conchiglia", "Una conchiglia. Se la appoggi all'orecchio senti il frigorifero."], ["dado", "Un dado. È uscito tre."], ["penna", "Una penna che non scrive. Le altre, evidentemente, le hanno prese."],
];

// ------------------------------------------------------------------ che cosa dice la gente
/** Quello che si sa di una persona, e che potrebbe essere un motivo. */
export const MOTIVE_OF: Record<Motive, string[]> = {
  soldi: ["Ha tre rate in ritardo e un prestito che scade.", "Ha impegnato l'orologio due volte in un mese.", "Al bar il suo conto è lungo una pagina.", "Ha chiesto un anticipo, poi un altro anticipo sull'anticipo."],
  gelosia: ["Una persona a cui teneva adesso esce con qualcun altro.", "Non sopporta che gli altri abbiano fortuna, e lo dice.", "Conta i regali che ricevono gli altri.", "Ha smesso di salutare chi ha preso il suo posto."],
  vendetta: ["Ha perso il lavoro per una parola di troppo, non sua.", "Tiene un elenco di torti, con le date.", "Aspetta delle scuse da undici anni.", "Una volta ha detto: «Ci metterò il tempo che serve.»"],
  paura: ["Qualcuno sa una cosa che non dovrebbe sapere, e gliela ricorda.", "Da un mese cambia strada ogni sera.", "Ha messo tre serrature nuove in una settimana.", "Quando squilla il telefono, diventa di un altro colore."],
  orgoglio: ["Non ha mai digerito un secondo posto.", "Dice a tutti che saprebbe fare meglio. Qualunque cosa.", "Ha incorniciato una lettera che dice: «hai ragione». A metà.", "Se sbaglia, non è successo."],
  amore: ["Per una certa persona farebbe qualunque cosa, e quella persona non lo sa.", "Compra sempre due biglietti, e uno resta in tasca.", "Scrive lunghe lettere e le tiene in una scatola.", "Arrossisce sempre allo stesso nome."],
  gioco: ["Scommette su tutto: sul tempo, sui tram, su quanto resti in silenzio.", "Da quando ha smesso con le carte cerca un altro modo di divertirsi.", "Dice che una città senza scherzi è una caserma.", "Ha un quaderno di burle, numerate."],
  principio: ["Restituisce le monete trovate per terra. E pretende che lo facciano tutti.", "Ha litigato con mezza città per una panchina tolta.", "Dice che certe cose non si vendono, e poi fa l'elenco.", "Scrive ai giornali ogni settimana, firmandosi."],
};
export type Cat = "lavoro" | "rete" | "casa" | "fuori" | "sonno";
export const ALIBI: Record<Cat, string[]> = {
  lavoro: ["«Ero al lavoro. C'è il cartellino.»", "«Lavoravo, come ogni sera. Chiedi pure.»", "«Al lavoro. Qualcuno deve pur farlo.»"],
  rete: ["«In linea, tutta la sera. La bolletta te lo dirà.»", "«Chiacchieravo via modem. Fino a tardi.»", "«Davanti a uno schermo. Verde.»"],
  casa: ["«A casa. Non ho sentito niente, non ho visto niente.»", "«In casa, con un minestrone.»", "«A casa mia. È reato?»"],
  fuori: ["«Fuori, in mezzo alla gente. Mi avranno visto in venti.»", "«Al solito posto, con i soliti.»", "«In giro. C'era un sacco di gente.»"],
  sonno: ["«Dormivo. Capita, la sera.»", "«A letto presto, con il mal di testa.»", "«A quell'ora sognavo. Vuoi sapere che cosa?»"],
};
export const CHECK_OK: Record<Cat, string[]> = {
  lavoro: ["Il cartellino dice la stessa cosa: entrata e uscita, timbrate.", "Chi fa le pulizie ricorda la luce accesa in quell'ufficio, e una radio bassa.", "Sul registro del turno la firma c'è, a inizio e a fine serata."],
  rete: ["I tabulati hanno una chiamata sola, lunga tutta la sera.", "La bacheca ha i messaggi di quella sera, uno ogni dieci minuti.", "Chi gestisce il BBS conferma: era in linea, e litigava."],
  casa: ["Dal piano di sotto hanno sentito passi e stoviglie, tutta la sera.", "Sul ballatoio c'era odore di cipolla fino alle dieci: qualcuno cucinava.", "Il palazzo di fronte ha visto la televisione accesa, e una testa davanti."],
  fuori: ["In tre si ricordano quella faccia, e il conto lasciato da pagare.", "C'è una foto di gruppo, con l'ora stampata in un angolo.", "Al bar hanno ancora l'ombrello, dimenticato proprio quella sera."],
  sonno: ["Luce spenta alle dieci. E dal muro si sentiva russare.", "La sveglia è suonata alle sei. L'hanno sentita tutti, tranne chi dormiva.", "Il cane del piano di sopra non ha abbaiato: nessuno è passato dalle scale."],
};
export const CHECK_NO: Record<Cat, string[]> = {
  lavoro: ["Il cartellino di quella sera è vuoto.", "Il cartellino è timbrato, ma la giacca non era all'attaccapanni.", "Quel turno l'ha coperto un'altra persona, che aspetta ancora un grazie."],
  rete: ["Quella sera la linea era muta.", "La centrale aveva staccato il quartiere fino a mezzanotte: nessuno era in linea.", "L'ultimo messaggio è delle sette. Dopo, più niente."],
  casa: ["Hanno suonato due volte per il gas: non ha aperto nessuno.", "Le finestre sono rimaste buie, e la posta sullo zerbino.", "Il telefono di casa ha squillato a vuoto fino alle undici."],
  fuori: ["Lì si ricordano tutti di tutti. Di quella faccia, quella sera, no.", "Il posto era chiuso per inventario.", "Il tavolo era prenotato, ed è rimasto vuoto."],
  sonno: ["La luce è rimasta accesa fino alle due, e la porta ha sbattuto.", "Un vicino insonne ha visto quella faccia sulle scale, con le scarpe in mano.", "L'ascensore si è fermato a quel piano dopo l'una."],
};
export const TALK_OPEN = ["Versa da bere anche a te, e comincia a parlare.", "Ti guarda un momento, poi decide che vai bene.", "«Nessuno me l'aveva ancora chiesto così.»", "Parla a lungo, e ogni tanto dimentica che stai prendendo appunti."];
export const TALK_SO = ["Risponde a quello che chiedi, e a niente di più.", "Guarda l'orologio due volte.", "«È tutto?»", "Ti risponde dalla porta, senza aprirla del tutto."];
export const TALK_SHUT = ["«Queste cose le chiede la polizia. Tu non sei la polizia.»", "Chiude la porta con molta educazione.", "«Ho lasciato qualcosa sul fuoco.» Non si sente odore di niente.", "Sorride e non dice una parola. Per dieci minuti."];
export const TREMBLE = "Riascoltando il nastro, su quella risposta la voce trema.";
export const TREMBLE_NO = "Riascoltando il nastro, la voce non cambia mai.";
export const LOYAL = ["«Di quella persona da me non saprai niente.»", "«Ci vogliamo bene. Cambia domanda.»"];
export const NEIGH = ["In portineria sanno tutto, e lo raccontano in ordine alfabetico.", "Al terzo piano ti offrono un caffè e la storia del palazzo.", "Chi stende i panni vede più di chi guarda dalla finestra.", "Il fornaio conosce le abitudini di tutti: dal pane."];
export const PAPERS = ["Due ore di faldoni in un'ora sola. Hai le dita grigie.", "Allo sportello ti danno il fascicolo sbagliato, e dentro c'è quello giusto.", "La luce al neon ronza. Le carte no.", "Una firma, un timbro, un numero di targa. La vita, vista da un archivio."];
/** Chi ha mentito per una ragione che non c'entra. */
export const SECRETS = [
  "«Va bene. Ero a lezione di ballo. Se lo dici in giro, nego tutto.»", "«Faccio un turno di notte in una fabbrica di bambole. A casa non lo sanno.»", "«Ero da un dentista abusivo. Costa la metà.»", "«Ero alla partita. Nella curva degli altri.»",
  "«Stavo cantando in un coro. Con la divisa. Adesso lo sai.»", "«Scrivo oroscopi sotto un altro nome. Quella sera ero in ritardo con la Bilancia.»", "«Ero su un tetto a guardare le stelle. Non era il mio tetto.»", "«Curo un gatto che il padrone di casa non vuole.»",
  "«Ero in ospedale, a trovare una persona con cui non parlo più.»", "«Imparavo a nuotare. Alla mia età.»", "«Giocavo a scacchi contro me, in cucina. E ho perso.»", "«Portavo da mangiare a chi dorme alla stazione. Non mi piace dirlo.»",
];
export const PRESSED = ["Ti risponde con calma, troppa. Ma ha guardato due volte la finestra.", "«Non dico altro.» Trema solo una mano, e finisce subito in tasca.", "Si siede. Si alza. Si risiede. «Non puoi provarlo.»", "Ride un secondo di troppo."];
export const ALARMED = ["Qualcuno ha chiesto di te al bar.", "Sotto il tergicristallo c'è un foglio bianco. Bianco e basta.", "Il telefono suona, e dall'altra parte respirano.", "La finestra che ti interessa adesso ha le tende nuove."];
export const RUNNING = "Chi cerchi ha fatto le valigie: resta un giorno, poi sarà troppo tardi.";
export const NOTHING = ["Per terra c'è polvere, e nella polvere niente.", "Un'ombra. Era la tua.", "Sembrava qualcosa. Era il pavimento.", "Niente. Ma il cuore ha fatto un salto lo stesso."];
export const TAIL_SAY = { ok: ["Fino al portone, a distanza giusta, e nessuno si volta."], visto: ["Si ferma, si gira e ti guarda dritto. «Hai perso qualcosa?»", "Ti aspetta dietro l'angolo. «Bella serata per camminare, vero?»"], perso: ["Un tram, tre ombrelli, e davanti a te non c'è più nessuno.", "Giri l'angolo. La strada è vuota, e fischietta."] };
export const TAIL_OK = ["Fino in fondo, a distanza giusta, senza farti notare.", "Quattro isolati, due portoni, un giornale. Nessuno si è voltato per te.", "Hai camminato come cammina chiunque. È la cosa più difficile."];
export const STAKE_SAY = { ok: ["Il termos è vuoto, i piedi sono gelati, e nella macchina c'è la foto giusta."], no: ["Una sera intera, e solo gente che vive. È una bella cosa, ma non serve.", "Hai fotografato la finestra sbagliata, o il momento sbagliato."] };
export const QUIET = ["Legge, mangia, spegne la luce. Una sera come le altre.", "Ha passato la serata a cercare gli occhiali che aveva in testa.", "Ha riparato una sedia. Bene, tra l'altro."];
export const UNRELATED = ["Il filo li unisce, ma non dicono niente l'uno dell'altro.", "Da vicino, non c'entrano.", "Due cose vere, e nessun legame."];
export const RIGHT_YES = ["Combacia.", "Vanno d'accordo, e non è un caso.", "Un pezzo che entra al suo posto."];
export const RIGHT_NO = ["Non può essere: si contraddicono.", "Una delle due esclude l'altra.", "Qui il filo si spezza, e va bene così."];
export const WRONG = ["No. A guardarli bene dicono il contrario.", "Hai tirato il filo dalla parte sbagliata.", "Ti sembrava. Rileggili."];

export const LEAD_TEXT: Record<LeadKind, string[]> = {
  sistema: ["Le registrazioni di quei giorni stanno in un sistema.", "Qualcuno ha archiviato tutto, e l'archivio è in linea."],
  sede: ["Una copia delle carte è chiusa in un ufficio.", "Quello che cerchi non è mai stato messo in linea: è in un cassetto."],
  etere: ["A quell'ora qualcuno parlava via radio, e lo fa ancora.", "Una frequenza, scarabocchiata su un pacchetto di fiammiferi."],
  foto: ["Per capire le distanze serve una foto di quella strada.", "Dalla strada si vede qualcosa che dalla pianta non si capisce."],
  banco: ["C'è una segreteria che nessuno ha più ascoltato: è rotta.", "L'apparecchio era acceso, quella sera. Adesso è muto."],
};
export const LEAD_DONE: Record<LeadKind, string> = { sistema: "Dal sistema che hai aperto", sede: "Dalla sede in cui sei entrato di persona", etere: "Dalla registrazione", foto: "Dalla foto della strada", banco: "Dalla memoria recuperata al banco" };
/** Un caso non sta fermo: ogni mattina, finché è aperto, può succedere qualcosa. */
export const NEWS: Record<Kind, string[]> = {
  furto: ["Stanotte qualcuno ha provato a rivendere quello che manca, e poi ci ha ripensato.", "Al mercato hanno visto l'oggetto. Per dieci minuti.", "Chi ha rubato è tornato sul posto. Non ha preso niente: ha guardato."],
  ricatto: ["È arrivata la busta nuova. Questa volta la cifra è scritta in lettere.", "Il telefono ha squillato alle tre. Nessuno, e poi una risata breve.", "Qualcuno ha lasciato una fotografia sotto il tergicristallo."],
  lettere: ["Ne sono arrivate altre due. Una è per te.", "La lettera di oggi ha un errore, il primo.", "Nel palazzo adesso si guardano tutti di traverso."],
  talpa: ["Un'altra notizia è uscita. Questa la sapevano in tre.", "Hanno messo in giro una notizia falsa: è uscita anche quella.", "In ufficio hanno cambiato le serrature, e qualcuno non se n'è lamentato abbastanza."],
  truffa: ["Ha chiamato un'altra persona: è successo anche a lei.", "Sul giornale c'è un annuncio nuovo, scritto dalla stessa mano.", "La ditta ha cambiato nome. L'indirizzo no."],
  sabotaggio: ["È successo di nuovo. Un po' più vicino, questa volta.", "Hanno trovato un pezzo smontato con cura, come da chi sa farlo.", "Qualcuno ha riparato un guasto prima che se ne accorgessero. Strano."],
  scomparsa: ["È arrivata una cartolina. Il francobollo è di qui.", "Qualcuno ha ritirato la posta al posto suo.", "Il telefono ha squillato due volte e ha smesso. Era il loro vecchio segnale."],
  testamento: ["L'avvocato ha trovato una seconda busta. Vuota.", "Una vicina ha visto accendersi la luce nello studio. Lì non ci va nessuno.", "Il pappagallo, stamattina, ha detto una parola nuova."],
  ammiratore: ["Stamattina i fiori erano due mazzi.", "Il biglietto di oggi ha una parola cancellata.", "Qualcuno è rimasto a lungo davanti al portone, e poi è scappato."],
  innocente: ["In questura hanno ritrovato un verbale. Una pagina non torna.", "Un testimone ha cambiato idea su un dettaglio.", "Dalla cella è arrivato un biglietto: «Non ho fretta, ma quasi.»"],
  fantasma: ["Stanotte i rumori sono durati un minuto in più.", "Hanno messo della farina sul pavimento. Al mattino c'era un'orma.", "Il fantasma ha preso una richiesta: ha rifatto la stessa canzone."],
  doppiavita: ["Anche ieri notte la porta si è aperta tardi. Con un fischiettio.", "In una tasca c'era uno scontrino per due.", "Ha comprato una valigia piccola. Dice che era in offerta."],
};
export const LEAD_PAID = ["Una busta passa di mano, e un'altra torna indietro.", "Chi sa le cose non dice come le sa. Dice quanto costano."];

// ------------------------------------------------------------------ come va a finire
/** client e other: gli effetti su chi ha chiesto il caso e su chi è stato scoperto. pay: quanta parte del compenso resta. */
export type Fate = { id: string; label: string; note: string; pay: number; client: Eff & { ethics?: number }; other: Eff; jail?: number; says: string[]; mark: string };
const F = (id: string, label: string, note: string, pay: number, client: Fate["client"], other: Eff, mark: string, says: string[], jail?: number): Fate => ({ id, label, note, pay, client, other, mark, says, ...(jail ? { jail } : {}) });
const HARD: Fate[] = [
  F("consegna", "Racconta tutto a chi ti ha chiamato", "compenso intero", 1, { trust: 12, fame: 3 }, { trust: -14 }, "in città si sa che cosa ha fatto", ["Ascolta fino in fondo senza interrompere. Poi apre il portafoglio.", "«Lo sapevo. No, non è vero: non lo sapevo.»"]),
  F("denuncia", "Porta il fascicolo in questura", "compenso intero, e qualcuno finisce dentro", 1, { trust: 6, fame: 4, heat: -8, ethics: 4 }, { trust: -30 }, "in custodia: un'agenzia ha portato le carte in questura", ["In questura leggono il fascicolo e per un momento non trovano niente da ridire.", "«Potremmo assumerti», dice qualcuno. Nessuno ride."], 30),
  F("patto", "Fai riparare il torto, senza fare nomi", "un po' meno soldi, due persone in debito", 0.8, { trust: 9, ethics: 9 }, { trust: 12 }, "ha rimesso a posto una cosa, e non dice quale", ["Il giorno dopo tutto è tornato al suo posto, con un biglietto di scuse senza firma.", "Ci vogliono due caffè e un lungo silenzio. Poi dice: «Va bene. Domani.»"]),
  F("ricatta", "Tieni il fascicolo, e fallo pagare", "molti soldi, e non è una bella cosa", 1.9, { ethics: -14, heat: 8 }, { trust: -30 }, "paga qualcuno perché stia zitto", ["Paga. Non dice una parola, ma se ne ricorderà.", "La busta è pesante. Anche la strada di casa."]),
  F("taci", "Di' che non hai trovato niente", "quasi niente soldi, e un debito grande", 0.15, { trust: -6 }, { trust: 26, secret: true }, "deve un favore a qualcuno che ha saputo tacere", ["Chi ti ha chiamato ci resta male. Qualcun altro, da oggi, ti deve la vita com'era.", "Bruci gli appunti nel posacenere. Fanno una bella fiamma."]),
];
export const FATES: Record<Kind, Fate[]> = {
  furto: HARD, ricatto: HARD, lettere: HARD, talpa: HARD, truffa: HARD, sabotaggio: HARD, testamento: HARD, innocente: [HARD[1]!, HARD[2]!, HARD[3]!, HARD[4]!],
  scomparsa: [
    F("consegna", "Di' dove si trova", "compenso intero", 1, { trust: 12, fame: 2 }, { trust: -12 }, "nascondeva qualcuno, e adesso si sa", ["Parte la sera stessa, con una torta sul sedile di dietro.", "«Sta bene? Sta bene. Allora il resto me lo dice lei.»"]),
    F("patto", "Convincila a telefonare", "un po' meno soldi, e un telefono che squilla", 0.85, { trust: 14, ethics: 8 }, { trust: 14 }, "ha tenuto un segreto, e poi l'ha lasciato andare", ["Il telefono squilla alle nove. Parlano fino alle undici.", "La prima telefonata dura quattro secondi. La seconda, tutta la notte."]),
    F("bene", "Di' solo che sta bene", "metà compenso: chi se n'è andata aveva le sue ragioni", 0.5, { trust: 3, ethics: 6 }, { trust: 20 }, "sa dov'è una persona, e non lo dirà", ["«Sta bene», dici. È tutto quello che dici, ed è vero.", "Non insiste. Si vede che ci aveva pensato."]),
    F("taci", "Di' che non hai trovato niente", "quasi niente soldi", 0.15, { trust: -6 }, { trust: 26, secret: true }, "deve un favore a qualcuno che ha saputo tacere", ["Certe porte è meglio che restino chiuse. Paghi tu i francobolli.", "La domenica dopo arriva una cartolina. Senza firma, per te."]),
  ],
  ammiratore: [
    F("consegna", "Fai il nome", "compenso intero", 1, { trust: 10 }, { trust: -4 }, "ha smesso di mandare fiori: adesso li porta", ["Diventa di tutti i colori. Poi chiede: «Davvero?»", "«Ma ci salutiamo tutte le mattine!» Appunto."]),
    F("caffe", "Organizza un caffè, e non dire altro", "un po' meno soldi, e un tavolo per due", 0.8, { trust: 14, ethics: 6 }, { trust: 16 }, "ha un appuntamento, e tre camicie sul letto", ["Arrivano tutti e due in anticipo. Tu guardi dalla vetrina, poi te ne vai.", "Il caffè si raffredda. Nessuno dei due se ne accorge."]),
    F("mistero", "Lascia il mistero dov'è", "metà compenso", 0.5, { trust: 6, ethics: 3 }, { trust: 20 }, "continua a mandare fiori, e a non dirlo", ["«Allora continueranno ad arrivare?» «Credo di sì.» Sorride.", "Certe cose durano finché non hanno un nome."]),
  ],
  fantasma: [
    F("consegna", "Fai il nome", "compenso intero", 1, { trust: 11, fame: 2 }, { trust: -10 }, "di notte non fa più rumore", ["La notte dopo c'è silenzio. Un silenzio un po' triste.", "«Un fantasma mi costava meno», dice, e paga."]),
    F("patto", "Convinci chi fa i rumori a smettere", "un po' meno soldi, e nessuno che litiga", 0.85, { trust: 8, ethics: 6 }, { trust: 12 }, "ha promesso di far dormire i vicini", ["Promette di smettere. Dopo un ultimo concerto, che è bellissimo.", "Si stringono la mano sul pianerottolo, senza sapere bene perché."]),
    F("fantasma", "Passa dalla parte del fantasma", "niente soldi, ma ti diverti", 0, { trust: -2 }, { trust: 26, xp: 60, fame: 2 }, "ha trovato qualcuno con cui fare rumore", ["Quella notte i fantasmi sono due, e uno sei tu.", "Tieni il ritmo con un secchio. Al terzo piano qualcuno applaude."]),
  ],
  doppiavita: [
    F("consegna", "Racconta quello che hai visto", "compenso intero", 1, { trust: 9 }, { trust: -8 }, "qualcuno ha raccontato le sue serate", ["Resta in silenzio. Poi ride, e tu non capisci se è un buon segno.", "«Tutto qui? Tutto qui.» Sono le due parole più lunghe della giornata."]),
    F("patto", "Convinci chi mente a dirlo di persona", "un po' meno soldi, e una cena lunga", 0.85, { trust: 13, ethics: 8 }, { trust: 10 }, "ha convinto qualcuno a dire la verità", ["Parlano fino a tardi. Dalla strada si vede la luce della cucina.", "Il martedì dopo ci vanno in tre."]),
    F("foto", "Brucia le foto e di' che va tutto bene", "metà compenso", 0.5, { trust: 5, ethics: 2 }, { trust: 18, secret: true }, "ha un segreto, e chi lo sa non parla", ["Le foto bruciano dal bordo. Resta per ultimo un sorriso.", "«Va tutto bene», dici. Da un certo punto di vista è vero."]),
    F("ricatta", "Vendi le foto a chi c'è dentro", "molti soldi, e non è una bella cosa", 1.8, { ethics: -12, heat: 6 }, { trust: -28 }, "ha comprato delle fotografie, e le ha strappate", ["Le compra tutte, anche quelle mosse.", "Conta i soldi due volte. Tu una: hai fretta di uscire."]),
  ],
};
export const SOLVED: Record<Kind, string> = {
  furto: "Un'agenzia ha ritrovato quello che mancava.", ricatto: "Le buste hanno smesso di arrivare.", lettere: "Le lettere anonime hanno una firma.", talpa: "Le notizie hanno smesso di uscire dalla porta sbagliata.", truffa: "Qualcuno ha smontato una truffa pezzo per pezzo.",
  sabotaggio: "I guasti del martedì sono finiti.", scomparsa: "Una persona che mancava sta bene.", testamento: "Un foglio bollato è tornato nel suo cassetto.", ammiratore: "Qualcuno sa chi manda i fiori.", innocente: "Una cella si è aperta: dentro c'era la persona sbagliata.",
  fantasma: "Al piano di sopra i rumori hanno un nome.", doppiavita: "Un segreto a giorni fissi non è più un segreto.",
};
export const BLUNDER = ["Hai fatto il nome sbagliato, e l'hai fatto ad alta voce.", "La persona che hai accusato ti guarda come si guarda la pioggia.", "Il fascicolo era bello. Era la conclusione, a essere di un altro caso."];
export const FATES_WRONG: Fate[] = [
  F("scusa", "Chiedi scusa di persona", "ti costa una cena, e un po' di orgoglio", 0, { trust: 4, ethics: 4 }, { trust: 14 }, "ha ricevuto delle scuse, con il dolce", ["«Capita», dice. Non è vero, ma lo dice.", "A metà cena ridete tutti e due. Il conto è tuo."]),
  F("zitto", "Lascia che passi", "non costa niente, per adesso", 0, {}, { trust: -4 }, "aspetta ancora delle scuse", ["Passa. Ma ogni tanto, al bar, qualcuno abbassa la voce.", "Metti il fascicolo in fondo all'armadio, girato."]),
];
export const SORRY_COST = 90;
export const BLUNDER_NOTE = "un'agenzia ha fatto il suo nome per sbaglio";
export const TOO_LATE = ["Chi ti aveva chiamato ha smesso di aspettare.", "Il caso è finito in un cassetto, e il cassetto in cantina."];
export const FLED = "Chi cercavi ha preso l'ultimo treno.";
export const JAIL_WHY = "in attesa che qualcuno trovi chi è stato davvero";

// ------------------------------------------------------------------ pratiche veloci
export const CHORE_TEXT = {
  segui: ["Dice che va in palestra. In un anno non ha perso un etto. Dove va?", "Esce sempre alla stessa ora con un sacchetto. Voglio sapere solo dove lo porta.", "Mi deve dei soldi e dice di non averne. Guarda dove li spende.", "Prende la strada lunga, tutti i giorni. Ci sarà un motivo."],
  finestra: ["C'è una luce che si accende e si spegne. Tre volte. Guarda chi è.", "Qualcuno, da quella finestra, mi saluta. Vorrei sapere chi, prima di rispondere.", "Sento cantare. Vorrei fare i complimenti alla persona giusta.", "Dicono che lì non abita nessuno. E allora chi innaffia i gerani?"],
  torcia: ["Ho perso una cosa, qui dentro, e domattina aprono. Aiutami a ritrovarla.", "È caduto per terra e la luce non funziona. Io non mi chino più.", "L'avevo in mano. Poi è saltata la corrente."],
  volto: ["Mi ha restituito il portafoglio ed è andata via, quella persona. Vorrei dire grazie.", "Ci siamo parlati per un'ora in treno. Non ho chiesto il nome.", "Ha lasciato l'ombrello da me. Lo riconosci, da come te lo descrivo?"],
} as const;
export const CHORE_THINGS: [string, string][] = [["chiave", "una chiave"], ["bottone", "un bottone di madreperla"], ["gettone", "un gettone portafortuna"], ["dado", "un dado d'osso"], ["foto", "una fotografia piccola"], ["fiore", "un fiore di stoffa"], ["penna", "una penna"], ["conchiglia", "una conchiglia"]];
export const CHORE_OK = ["«Era tutto qui? Grazie.» Paga subito, e in contanti.", "Un lavoro piccolo, fatto bene.", "Annota qualcosa, annuisce, paga."];
export const CHORE_KO = ["Ti offre un caffè lo stesso. È peggio.", "«Pazienza.» È una parola che pesa.", "Ringrazia del disturbo. Il disturbo è stato tuo."];

// ------------------------------------------------------------------ chi manda i casi
export const RED_FOUND = "In fondo al fascicolo c'è un filo rosso, e un biglietto senza firma.";
export const RED_TEXT = { region: "Il timbro sulla busta non è sbiadito del tutto.", shift: "Le ore in cui scrive dicono quando lavora.", hobby: "Sul retro, un appunto che parla di come passa le serate.", age: "La calligrafia è di chi ha imparato a scrivere in un certo decennio." };
export const RED_OK = ["«Ce ne hai messo, di tempo.» Sul tavolo ci sono due tazze: la seconda era per te. I casi li sceglieva così: uno per ogni cosa che in città non andava.", "Apre la porta prima che tu bussi. «Volevo vedere se qualcuno, prima o poi, avrebbe fatto le domande giuste.»"];
export const RED_KO = ["Ti guarda senza capire. Sul tavolo ha un filo di lana, ma è un maglione.", "«Io? Io non scrivo neanche la lista della spesa.»"];
export const RED_NEXT = "Il giorno dopo, sotto la porta, c'è un altro biglietto. La calligrafia è nuova.";

/** Quando resta qualche ora, si può imparare una cosa in più su una persona dello schedario. */
export const STUDY = ["Un'ora al bar di fronte, con un giornale vecchio. Una cosa in più da scrivere.", "La vedi passare due volte. Alla seconda guardi meglio.", "Chiedi in giro, con l'aria di chi cerca un appartamento."];
export const STUDY_NONE = "Di questa persona sai già tutto quello che si può sapere da fuori.";
export const COFFEE = ["Nero, senza zucchero, in piedi. La giornata si allunga.", "Il secondo caffè lo offre il barista: «Hai la faccia di chi non ha finito.»"];
export const TAKEN = ["Apri un fascicolo nuovo, e tiri fuori lo spago rosso.", "Scrivi il nome sulla linguetta. Il resto è vuoto, per ora.", "Lascia sul tavolo una busta, e una fotografia che non guarda."];
export const DROPPED = "Restituisci la busta. «Non è il mio genere di caso.» Lo sapete tutti e due che non è vero.";
export const LINES_DONE = "Qui non c'è altro da trovare.";

export const RIVALS = ["Bassotto & Figli", "Agenzia Diaframma", "Ispettrice Quercia", "Tre Civette", "Il Monocolo", "Passo Felpato", "Vermeer Indagini", "Studio Zeta"];
