// Le parole dei tre della rivista. Un omaggio: chi li conosce li riconosce, chi non li conosce trova tre persone con un furgone.
import type { By, CoverId, LoneId } from "../shared/loners.ts";
import type { Card } from "./van-text.ts";

/** Di che cosa parlano, quando si fidano un po'. need: quanta fiducia serve. */
export const TOPICS: Record<LoneId, { id: string; label: string; need: number; say: string }[]> = {
  l01: [
    { id: "nome", label: "Il tuo nome", need: 0, say: "«Sono nato un giorno di novembre in cui tutto il Paese guardava la stessa automobile. Mia madre mi voleva Bertram. Quella sera ha cambiato idea.»" },
    { id: "completo", label: "Il completo", need: 0, say: "«Se vai a dire una cosa incredibile, vacci almeno con la cravatta. È metà della prova.»" },
    { id: "ufficio", label: "Il lavoro di prima", need: 15, say: "«Impiegato pubblico. Decidevo chi poteva parlare in radio. Poi una sconosciuta, a una fiera, mi ha chiesto aiuto. Ho aperto un fascicolo che non dovevo aprire, e da allora non ho più chiuso niente.»" },
    { id: "fiera", label: "La fiera dell'ottantanove", need: 25, say: "«Tre bancarelle vicine: io distribuivo volantini, loro due vendevano televisione rubata e si odiavano. A fine giornata eravamo in cella insieme. Le amicizie serie cominciano così.»" },
    { id: "visite", label: "I due agenti", need: 35, say: "«Venivano spesso in due. Uno credeva a tutto prima ancora che finissimo la frase. L'altra chiedeva le prove, e aveva ragione lei. Ci mancano tutti e due.»" },
    { id: "perche", label: "Perché lo fate", need: 50, say: "«Per il lettore che ci scrive da solo, di notte, e pensa di essere l'unico ad avere capito male. Non è mai l'unico.»" },
  ],
  l02: [
    { id: "statura", label: "La sedia più alta", need: 0, say: "«Non sono basso. È il mondo che è stato montato storto.»" },
    { id: "cucina", label: "Che cosa bolle in pentola", need: 0, say: "«Uova alla mia maniera. Hanno fatto piangere un colonnello, e non per il peperoncino.»" },
    { id: "guanti", label: "I guanti senza dita", need: 15, say: "«Le dita servono all'otturatore. Il resto della mano ha freddo dal settantotto.»" },
    { id: "tango", label: "Il tango", need: 25, say: "Sposta due casse, spegne la radio e ti prende la mano. Per tre minuti è alto due metri. «Una volta, a Miami, mi chiamavano in un altro modo», dice, e non aggiunge altro." },
    { id: "rossa", label: "La fotografia nel portafoglio", need: 35, say: "«È una dottoressa. Capelli rossi, sguardo che ti fa sentire un errore di battitura. Sapeva di me tutto quello che c'era da sapere, e ha riso una volta sola. Mi basta.»" },
    { id: "muro", label: "Il quartiere vuoto", need: 50, say: "«C'è un muro di pietra bianca, lontano, con tre nomi vicini che somigliano ai nostri. Ogni tanto qualcuno ci lascia un fiore. Noi passiamo, controlliamo che siano scritti bene, e ripartiamo.»" },
  ],
  l03: [
    { id: "maglia", label: "La maglietta", need: 0, say: "«È un gruppo che ha suonato una volta sola. Io c'ero. C'ero solo io, a dire il vero.»" },
    { id: "capelli", label: "I capelli", need: 0, say: "«Me li taglio quando pubblicano il codice sorgente del Reticolo. Tutto. Con i commenti.»" },
    { id: "nome", label: "Quel nome lì", need: 15, say: "«Non è per il batterista. Va bene, è per il batterista.»" },
    { id: "fattoria", label: "Da dove vieni", need: 25, say: "«Vacche. Quattrocento vacche, e un modem. Indovina chi rispondeva di più.»" },
    { id: "master", label: "Il torneo del millenovecento e qualcosa", need: 35, say: "«Un'ora e quaranta contro il drago, senza dadi truccati. Gli altri due dicono dodici minuti. Gli altri due erano svenuti.»" },
    { id: "scimmia", label: "La volta della scimmia", need: 50, say: "«Una scimmia ci ha dato un'informazione. Era giusta. Non scriverlo, John dice che abbiamo una reputazione.»" },
  ],
};

export const NAME: Record<LoneId, string> = { l01: "John", l02: "Melvin", l03: "Ringo" };

/** Le copertine quando il mondo sta zitto. */
export const CRANKS: { cover: CoverId; by: By; title: string; text: string }[] = [
  { cover: "antenna", by: "l03", title: "Il lampione che trasmette", text: "Si accende tre secondi prima degli altri. Lo abbiamo guardato per undici notti. Alla dodicesima ha salutato." },
  { cover: "gatto", by: "l02", title: "Chi dà da mangiare ai gatti del ministero?", text: "Ventidue gatti, una sola ciotola, nessuna fattura. Abbiamo seguito la ciotola." },
  { cover: "serratura", by: "l03", title: "La chiave che apre tutto è fatta di plastica", text: "Uno stampo, un errore, quarantamila serrature uguali. Chi le ha montate giura che è una coincidenza molto ordinata." },
  { cover: "occhio", by: "l02", title: "Le telecamere finte guardano benissimo", text: "Ne abbiamo smontate sei, di quelle vuote. In due c'era qualcosa dentro." },
  { cover: "citta", by: "l01", title: "Il palazzo senza il tredicesimo piano", text: "L'ascensore salta dal dodici al quattordici. Le bollette no." },
  { cover: "tempesta", by: "l01", title: "Le previsioni del tempo di domani, stampate ieri", text: "Il foglio era ancora caldo e la pioggia non era ancora caduta. Poi è caduta, alla riga giusta." },
  { cover: "furgone", by: "l02", title: "Quattro furgoni bianchi, una sola targa", text: "Li abbiamo fotografati tutti insieme. È stato il momento più imbarazzante della loro carriera." },
  { cover: "volto", by: "l01", title: "L'uomo che compare in tutte le fotografie", text: "Inaugurazioni, funerali, sagre. Sempre in seconda fila. Abbiamo ingrandito il secondo bottone." },
  { cover: "antenna", by: "l03", title: "Il segnale delle tre e zero tre", text: "Dura quanto uno sbadiglio, e viene da un distributore di bibite. La lattina che cade è sempre la stessa." },
  { cover: "citta", by: "l01", title: "La fontana è un modem", text: "Contate gli zampilli. No, davvero: contateli." },
  { cover: "serratura", by: "l02", title: "In affitto da nove anni, abitato da nessuno", text: "Le luci si accendono alle sette e il giornale viene ritirato. La mano ha un guanto." },
  { cover: "gatto", by: "l03", title: "Il gatto con due collari", text: "Uno è della vicina. L'altro ha una porta seriale." },
  { cover: "occhio", by: "l01", title: "Il questionario di gradimento sapeva già le risposte", text: "Lo abbiamo compilato al contrario. Ci hanno ringraziato lo stesso, per nome." },
  { cover: "tempesta", by: "l03", title: "Chi ha spento le stelle sopra la tangenziale?", text: "Quattordici, in fila, per nove minuti. Il comunicato parla di nuvole. Le nuvole non hanno gli angoli." },
];
/** La colonna tecnica di Ringo. */
export const FERRO = [
  ["Il cavo giusto è quello che avevi già buttato", "Tre regole: non buttare i cavi, non prestare i cavi, non spiegare a John perché abbiamo quaranta chili di cavi."],
  ["Password: la classifica del mese", "Al primo posto resta il nome del gatto. Al secondo, il nome del gatto con un punto esclamativo. Cambiate gatto, o almeno password."],
  ["Il registro non dorme", "Se entrate in un posto, qualcosa si ricorda di voi. Un registro pulito è una buona abitudine, come lavarsi i denti e come mentire a vostra madre."],
  ["Elogio del rumore", "Chi ascolta cerca una voce. Dategli un mercato intero, una lavatrice e un disco del mio gruppo."],
  ["Un proxy è un amico che non fa domande", "Cinque amici così sono una serata riuscita. Sei sono un coro, e si sente."],
  ["Perché il mio computer ha un nome e il tuo no", "Se non gli date un nome, si offende. Se si offende, vi cancella la tesi. È successo a un amico. Va bene, è successo a me."],
  ["Recensione: un ventilatore", "Fa aria. Fa un rumore in si bemolle. Tre stelle su quattro, una in meno perché Melvin ci asciuga le stampe."],
  ["Il modem canta, ma che cosa dice?", "Ho trascritto il fischio nota per nota. È quasi una canzone d'amore. Il quasi è la parità."],
];
/** Che cosa ha visto Melvin. {p} nome, {t} mestiere, {c} città, {a} che cosa stava facendo. */
export const FOTO = [
  ["Ritratto con neon", "{c}. Una persona, un marciapiede, una luce che trema. Non chiedo il nome a chi sta bene dove sta."],
  ["L'attimo prima", "{c}, da dietro un'edicola. C'è un istante in cui tutti sembrano innocenti: dura un centoventicinquesimo di secondo."],
  ["Mani", "{c}. Fotografo le mani, ormai. Le facce si sono messe a recitare."],
  ["Colazione", "{c}. Chi lavora di notte mangia con il cappotto addosso. Il cappuccino, però, lo guarda negli occhi."],
  ["Il cane sapeva", "{c}. Su ventiquattro scatti guarda verso di me in ventiquattro. Lo assumerei."],
  ["Vetrina", "{c}. Dentro, tre televisori accesi. Fuori, qualcuno che guarda solo quello spento."],
];
export const LETTERE = [
  ["Avete ragione su tutto", "Avete ragione su tutto, tranne che sulle uova. Un saluto da {c}."],
  ["Disdico", "Disdico l'abbonamento perché mi seguono. Rispedite pure al solito indirizzo."],
  ["Mio cognato", "Mio cognato lavora in quel palazzo e dice che non c'è nessun mistero. Da allora non dorme. Che cosa gli avete fatto?"],
  ["Una domanda per chi ha i capelli lunghi", "Che balsamo usa? È per un'inchiesta."],
  ["Ho contato gli zampilli", "Erano diciannove. Adesso ho paura delle fontane. Bravi."],
  ["Il numero scorso", "Il numero scorso è arrivato già aperto e corretto a matita. Le correzioni erano giuste."],
  ["Da {c}", "Qui non succede mai niente. È dal marzo scorso che non succede niente, tutti i giorni alla stessa ora."],
  ["Complimenti alla carta", "Assorbe bene. Anche le notizie non erano male."],
  ["Mi presento", "Sono la persona che legge la vostra posta prima di voi. Volevo dirvi che siete i miei preferiti."],
  ["Errata corrige", "A pagina quattro avete scritto che non esisto. Vi prego di rettificare."],
];
export const ANNUNCI = [
  "CEDO macchina della verità, poco usata. Funziona. Purtroppo.",
  "CERCO la persona che sull'autobus leggeva questa rivista al contrario. Ho capito il messaggio.",
  "SCAMBIO due segreti piccoli con uno medio.",
  "AFFITTO stanza luminosa. Le telecamere le avete già viste voi.",
  "VENDO parabola. Prende tutto. Non riesco più a dormire.",
  "SMARRITO dossier marrone. Se lo trovate, non leggetelo. Se lo leggete, chiamatemi.",
  "UN OMONE DAL CUORE GRANDE offre la stampa di questo numero. Non sa bene che cosa c'è scritto, ma si fida.",
  "REGALO gattini. Uno risponde al telefono.",
  "CERCASI quarto per una partita con i dadi. Astenersi elfi.",
  "OFFRESI alibi per il fine settimana. Referenze, naturalmente, false.",
];
/** La firma che cambia ogni volta: sono sempre le stesse dieci lettere. */
export const ANAGRAMS = ["Otilie Crol", "Clio Loiter", "Elio Tricol", "Cleo Tirilo", "Tilo Ricole", "Eric Tiollo", "Ilio Corlet"];
export const HIDDEN = "Il Reticolo";
export const ANA_OPTS = ["La Guardia", "Il Reticolo", "Tiratura", "Il furgone"];
export const VOCE = [
  ["Le conviene leggermi due volte", "Chi vi vende la serratura ha già venduto la chiave. Non è una metafora: ho la ricevuta. Continuo la settimana prossima, con un altro nome."],
  ["Una cortesia fra professionisti", "Il dossier che cercate è nel posto in cui l'avete già cercato. Ci è tornato ieri. Non ringraziatemi: mi hanno pagato in due."],
  ["Piccola lezione di eleganza", "Si entra dalla porta, si esce dal discorso, si lascia un biglietto. I tre che stampano questo foglio, di solito, fanno il contrario."],
  ["A chi mi cerca", "Sono la signora con il cappello, il tecnico delle caldaie e la telefonata che avete perso. Oggi, per esempio, ero la fotocopia."],
  ["Domanda con risposta", "Quanto vale un segreto? Meno di quanto costa tenerlo, più di quanto vi offriranno. Vendete il martedì."],
];

/** Con chi conviene pubblicare: chi ha un potere sugli altri. */
export const PUBLIC = new Set(["pm", "agente", "tribunale", "analista", "giornalista", "fotoreporter", "sportello", "guardia", "docente", "consulente", "cargo", "archivista"]);
export const STORYTEXT: Record<string, [string, string]> = {
  coperto: ["La notte di qualcuno, a {c}", "{s}, sotto le finestre. Chi racconta chiede di non fare nomi, e noi abbiamo coperto il volto. La storia, invece, si vede benissimo."],
  nome: ["{p}: ecco dove va la sera", "{s}, {c}. Nome, mestiere e orari, uno per uno. In redazione abbiamo litigato fino alle quattro prima di stamparlo."],
  john: ["Una cosa che riguarda tutti", "{c}. Verificata due volte, con due fonti, una delle quali beveva soltanto acqua. {p} ha un mestiere pubblico: il pubblico ha diritto di sapere."],
};
export const SOLDSAY = {
  coperto: ["l02", "«Il viso lo copro io, a mano. Con il pennello piccolo.»"],
  nome: ["l01", "John legge tutto, poi si allenta la cravatta. «La stampiamo. Però stanotte non dormo, e nemmeno tu.»"],
  johnOk: ["l01", "«Ha una carica, decide per gli altri: questa riguarda tutti. Prima pagina.»"],
  johnNo: ["l01", "John ti restituisce i fogli, in ordine. «È soltanto una persona che vive. Tienila tu, e fanne buon uso.»"],
} as const;

/** I lavori che danno loro. {c} dove. */
export const LONEJOBS: { kind: "trasporto" | "fragile" | "passaggio"; who: LoneId; cells: number; cr: number; text: string }[] = [
  { kind: "trasporto", who: "l01", cells: 2, cr: 120, text: "Quattro pacchi freschi di stampa per un'edicola di {c}. L'edicolante fa finta di non conoscerci: è un complimento." },
  { kind: "trasporto", who: "l03", cells: 3, cr: 150, text: "Un armadio di modem per un lettore di {c}. Uno è acceso. Non chiedere quale." },
  { kind: "trasporto", who: "l01", cells: 4, cr: 185, text: "La carta per i prossimi tre numeri sta a {c}, pagata e profumata. Serve qualcuno con un furgone che parte al primo colpo. Il nostro no." },
  { kind: "fragile", who: "l02", cells: 2, cr: 165, text: "Obiettivi, bagni e un ingranditore, fino a {c}. Se senti tintinnare, non dirmelo mai." },
  { kind: "fragile", who: "l03", cells: 2, cr: 175, text: "Un disco rigido di trenta chili, per un'amica di {c}. Ha più anni di te, e soffre le buche." },
  { kind: "passaggio", who: "l02", cells: 0, cr: 130, text: "Melvin deve arrivare a {c} per una sala da ballo. Dirà che è un appostamento." },
  { kind: "passaggio", who: "l03", cells: 0, cr: 125, text: "Ringo ha un torneo a {c}. Porta i dadi, il mantello e una borsa frigo." },
  { kind: "passaggio", who: "l01", cells: 0, cr: 140, text: "Una fonte vuole vedere John a {c}, da solo, senza il furgone. Dice che il furgone si riconosce." },
];
export const JOBSAY: Record<LoneId, string> = { l01: "«Se ti fermano, sono opuscoli.»", l02: "«Guida piano. Anzi, guida come se dietro ci fossi io.»", l03: "«Se lampeggia è normale. Se smette, corri.»" };
export const JOBEND = "La consegna è arrivata: a bordo del loro furgone qualcuno ha detto il tuo nome con la bocca piena.";

/** Il sotterraneo di Ringo: stanze, e che cosa è facile (il numero è il minimo da fare con un dado da sei). */
export const FOES: { text: string; need: [number, number, number]; ok: string; ko: string }[] = [
  { text: "Uno scheletro con il cartellino da stagista vi chiede il permesso scritto.", need: [3, 4, 2], ok: "Firma lui al posto vostro. Con il femore.", ko: "Il permesso era quello dell'anno scorso." },
  { text: "Una porta di ferro respira.", need: [4, 2, 5], ok: "Bastava tirare.", ko: "Vi respira addosso. Aglio." },
  { text: "Tre goblin giocano a carte e barano tutti e tre.", need: [2, 3, 4], ok: "Vi lasciano il piatto e le sedie.", ko: "Vi hanno barato anche il turno." },
  { text: "Un fossato pieno di stampanti.", need: [5, 2, 4], ok: "Attraversate saltando di vassoio in vassoio.", ko: "Carta inceppata. Dentro di voi." },
  { text: "Una sfinge chiede la password, e vi dà un aiuto: è il nome del gatto.", need: [5, 3, 2], ok: "«Micio.» «Prego.»", ko: "Aveva cambiato gatto." },
  { text: "Un minotauro si è perso e non vuole ammetterlo.", need: [4, 3, 2], ok: "Gli disegnate una piantina. Piange.", ko: "Vi segue, e adesso vi siete persi in cinque." },
  { text: "Un forziere con gli occhiali fa finta di essere un forziere.", need: [2, 4, 5], ok: "Sotto gli occhiali: monete.", ko: "Mordeva." },
  { text: "Un fantasma aggiorna il vostro sistema senza chiedere.", need: [5, 2, 3], ok: "Riavviate prima voi.", ko: "Ventisei minuti rimanenti. Poi ventisette." },
  { text: "Una pozzanghera vi guarda male.", need: [3, 2, 4], ok: "Era solo sensibile.", ko: "Era profonda. In tutti i sensi." },
  { text: "Il ponte è crollato, ma il pedaggio funziona.", need: [2, 3, 5], ok: "Di là c'è un secondo casello, abbandonato e pieno.", ko: "Avete pagato, e siete caduti." },
];
export const BOSS = { text: "Il drago. Dorme su una montagna di riviste invendute, e russa in ciclostile.", ok: "Il drago si arrende, si abbona e vi lascia il tesoro. Ringo si alza in piedi. Non lo fa mai.", ko: "Il drago sbadiglia. Bastava quello." };
export const DUNSAY = { die: "Ringo chiude il quaderno con una dolcezza che non gli conoscevi. «Metà del bottino resta ai goblin. Domani si riparte.»", out: "«Saggio», dice Ringo, e lo scrive nel quaderno come se fosse un insulto.", win: "«Scrivilo tu, John: nessuno ci crederà.»" };

/** Che cosa insegna Melvin, per la prossima veglia. */
export const TRICKSAY = { occhio: "Melvin ti presta un obiettivo e un cuscino. «Il cuscino è la parte importante.»", orecchio: "Ringo ti regola una cuffia che ha solo l'orecchio sinistro. «Il destro è mio.»", scatto: "«Respira quando respira chi guardi», dice Melvin. Poi ti presta il treppiede piccolo. Quello suo." } as const;

const C = (id: string, text: string, opts: Card["opts"]): Card => ({ id, text, opts });
/** Gli incontri con il loro furgone, all'arrivo in una città dove ci sono. */
export const LONECARDS: Card[] = [
  C("lone-panne", "Un vecchio furgone con la faccia tonda è fermo sul ciglio, e fuma. Tre persone leggono lo stesso manuale: una in cravatta, una da sotto, una al contrario.", [
    { id: "cric", label: "Dai una mano al motore", say: "Era un tappo. Era sempre il tappo. Il più basso dei tre ti stringe la mano con un guanto senza dita. «Se ti serve qualcuno che non esiste, siamo noi.»", eff: { xp: 14, ethics: 2, lone: 10 } },
    { id: "traino", label: "Trainali fino in città", say: "Nello specchietto li vedi litigare per tutto il tragitto, senza audio. Sul parabrezza ti lasciano una rivista.", eff: { xp: 10, lone: 12, dirt: 8 } },
    { id: "saluta", label: "Rallenta e saluta", say: "Quello con i capelli lunghi prende la tua targa. Per gli auguri, dice.", eff: { xp: 4, lone: 3 } },
  ]),
  C("lone-sosta", "Nel posteggio accanto c'è il loro furgone. La porta scorre di un palmo: dentro, tre facce azzurre di schermo. «È dei nostri?» «Ha il furgone.» «Allora è dei nostri.»", [
    { id: "caffe", label: "Porta quattro caffè", say: "John lo beve in piedi, Melvin lo corregge, Ringo ci mette un ghiacciolo. Parlano tutti insieme, e per una volta sullo stesso argomento.", eff: { cr: -12, lone: 8, heat: -4, near: 1 } },
    { id: "scambio", label: "Scambia due notizie", say: "Le tue le sapevano già. Le loro non le sapeva nessuno, per ottimi motivi.", eff: { near: 2, xp: 10, lone: 4 } },
    { id: "passo", label: "Tira dritto", say: "La porta si richiude. «Bravo», dice qualcuno. «Io non mi sarei fidato.»", eff: { heat: -2 } },
  ]),
  C("lone-fuga", "Il loro furgone ti sorpassa in salita, che è già una notizia. Dietro, a distanza educata, due automobili nere senza polvere.", [
    { id: "mezzo", label: "Mettiti in mezzo e guida piano", say: "Molto piano. Una delle due auto suona. Dal finestrino davanti a te esce un pollice, con il guanto.", eff: { odds: 0.75, xp: 18, lone: 12, heat: 2, ko: "Le due auto passano lo stesso. Il pollice, però, te lo sei meritato.", bad: { lone: 6, heat: 5 } } },
    { id: "luci", label: "Lampeggia per avvisarli", say: "Prendono una strada che sulla carta è un fiume. Le due auto si fermano a guardare la carta.", eff: { xp: 10, lone: 7 } },
    { id: "niente", label: "Non hai visto niente", say: "Succede tutto nel tuo specchietto, e finisce bene. Il giorno dopo lo leggi in prima pagina.", eff: { xp: 3 } },
  ]),
  C("lone-notte", "Un falò dietro l'area di servizio, tre sedie e una quarta vuota. «È per chi arriva», dice quello con la cravatta. «Arriva sempre qualcuno.»", [
    { id: "siedi", label: "Siediti", say: "Melvin cucina, Ringo suona due corde, John guarda il cielo come si guarda un documento. Nessuno dice niente d'importante, e te lo ricorderai per anni.", eff: { heat: -10, lone: 9, xp: 8 } },
    { id: "storia", label: "Racconta la tua storia", say: "Alla fine John chiude il taccuino senza avere scritto una riga. «Questa non si pubblica. Questa si tiene.»", eff: { lone: 12, ethics: 2, xp: 10 } },
    { id: "legna", label: "Porta la legna", say: "Era un pancale numerato. Domani qualcuno lo cercherà.", eff: { lone: 5, gift: 1 } },
  ]),
];
export const STAKESAY = ["Dall'altra parte della strada c'è un altro furgone, con la faccia tonda. Dentro, qualcuno alza una tazza verso di te.", "Tre colpi di fari dal furgone di fronte. È una lingua che non esiste, eppure si capisce: ti guardano le spalle."];
export const OPENSAY = "Nel cassetto del cruscotto, sotto le mappe, c'è una rivista ciclostilata. Sulla copertina qualcuno ha scritto a penna: «per chi avrà le chiavi».";
export const ADTEXT = "A CHI HA IL FURGONE CON LA FACCIA TONDA: ci vediamo a {c}. Porto io il caffè.";
export const WRONGPROOF = "«Quella era vera», dice John, e lo dice con dispiacere. «L'ho controllata tre volte.»";
export const RIGHTPROOF = ["John la cancella con un tratto solo, dritto come una riga di binario. «Una bugia in meno.»", "«Lo sapevo», dicono Melvin e Ringo insieme. Non lo sapevano.", "John ti passa la matita rossa. È un onore, e pesa."];
