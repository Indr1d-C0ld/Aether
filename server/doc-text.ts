// Quello che si legge aprendo un file. Ogni documento ha un genere (dal nome del file), qualche riga pescata dalle sue,
// qualche riga del quadro del posto, e a volte un appunto a margine. Lo stesso file cambia di settimana in settimana.
// {p} {q} persone vere · {a} chi amministra il sistema · {o} il posto · {x} un'altra organizzazione · {c} la città ·
// {n} numero · {h} ora · {m} crediti. Niente maschile o femminile riferito alle persone.
import type { Genre } from "./place-text.ts";
import type { NodeKind } from "../shared/types.ts";

export const GENRE_NAME: Record<Genre, string> = { conti: "Contabilità", elenco: "Elenco", lettera: "Corrispondenza", verbale: "Verbale", tecnico: "Nota tecnica", turni: "Turni", scheda: "Scheda riservata", diario: "Diario" };

const BY_NAME: [RegExp, Genre][] = [
  [/diario|quaderno|saggio|appunti_janek/, "diario"], [/lettere|email|posta|\.mbx|\.memo|appunti/, "lettera"], [/turni|presenze|orari|syllabus|menu/, "turni"],
  [/\.xls|cassa|libro|mutui|fondi|stipendi|conti|bilanci|redditi|fatture|premi/, "conti"], [/\.enc|riservat|informatori|fonti|lista_|dossier|segret/, "scheda"],
  [/\.cad|\.cfg|\.log|\.dat$|\.sim|\.key|\.map|\.src|codici|schema|firmware|\.rom|\.vr|\.pkg|\.neuro|note/, "tecnico"], [/\.db|clienti|elenco|registro/, "elenco"], [/./, "verbale"],
];
export const genreOf = (name: string): Genre => BY_NAME.find(([re]) => re.test(name))![1];

export const LINES: Record<Genre, string[]> = {
  conti: [
    "Entrate del giorno: {m}. Uscite: non chiedere.", "Voce «varie»: {m}. È la voce più lunga dell'anno.", "{p}: anticipo di {m}, da restituire quando si può.", "Fattura {n} a {x}: pagata due volte. Non l'hanno detto loro, non lo diciamo noi.",
    "Totale: non torna di {m}. Rifatto tre volte.", "Premio di fine anno a {p}: {m}. Motivo: «lo sa».", "Consulenza di {x}: {m} per una pagina e mezza.", "{q}: rimborso taxi alle {h}, tragitto di duecento metri.",
    "Accantonati {m} per una causa che non è ancora cominciata.", "Cancelleria: {n} scatole di graffette. Qualcuno ne fa collezione.", "Donazione anonima di {m}. Anonima per chi legge, non per chi scrive.", "Riga {n} cancellata, e riscritta con un'altra penna.",
  ],
  elenco: [
    "{p}, {c}. Aggiornato ieri.", "{q}: indirizzo cambiato, il vecchio non risponde.", "{p}: segnato con un asterisco. In fondo alla pagina l'asterisco non c'è.", "Voce {n}: duplicata. Una delle due è vera.",
    "{q}: da richiamare dopo le {h}.", "{p}: «amicizia di {q}». Trattare bene.", "Voce {n}: vuota, ma occupa spazio.", "{x}: tutto un reparto in elenco, compreso il pesce rosso.",
    "{p}: ha chiesto di non comparire in questo elenco.", "Totale: {n}. A mano, sotto: «meno, se contiamo quelli veri».", "{q}: non viene da mesi. Nessuno ha chiesto perché.", "Voce {n}: nome illeggibile, firma bellissima.",
  ],
  lettera: [
    "Ti scrivo da {c} perché per telefono non si può.", "Ho visto {p} alle {h}. Fa finta di niente, quindi sa.", "Se te lo chiedono, quella sera eravamo a cena. Tutti e due. Pesce.", "{q} dice che esagero. {q} dice sempre così, prima.",
    "Da {x} hanno chiamato di nuovo. Hanno chiesto di te per nome.", "Qui piove, e la gente guarda meno in alto. È un buon momento.", "Grazie per i {m}. Li ho messi dove sai.", "Non rispondere a questa casella. L'altra la legge {p}.",
    "Mi manca parlarti senza pensare a chi ascolta.", "Ho sognato che il modem rispondeva prima che chiamassi.", "PS: brucia tutto. PPS: la ricetta no, quella tienila.", "Se {p} viene a cercarmi: ho capito, e non ce l'ho con nessuno.",
  ],
  verbale: [
    "Presenti: {p}, {q}, {a}. Assente senza motivo: il motivo.", "Alle {h} {p} chiede di mettere a verbale che non è d'accordo. Messo a verbale.", "Punto {n}: rinviato alla prossima riunione, come nella precedente.", "Si decide di non decidere, all'unanimità.",
    "{q} chiede chi ha autorizzato la spesa di {m}. Segue un silenzio di quattro minuti.", "Il punto {n} viene letto a porte chiuse. Le porte non si chiudono: chiamata la manutenzione.", "Si prende atto della lettera di {x}. Si decide di non averla ricevuta.", "{p} propone un brindisi. Approvato, senza discussione.",
    "Alle {h} si spegne la luce. La riunione continua lo stesso, ed è la parte più sincera.", "La parola «incidente» viene sostituita da «episodio» in tutto il documento.", "{a} segnala per la terza volta il problema della password. Si ride.", "La seduta è tolta. {q} resta in sala.",
  ],
  tecnico: [
    "Porta {n}: aperta «solo per la prova». La prova era nel 2036.", "Alle {h} il carico sale e nessuno sa perché. {p} ha una teoria e non vuole dirla.", "Il guasto si presenta solo quando qualcuno guarda.", "Sostituito il pezzo {n} con uno uguale ma diverso.",
    "Se si accende la spia ambra, chiamare {p}. Se si accende quella rossa, è già tardi.", "Collegamento diretto con {x}: attivo, non documentato, «temporaneo».", "Parametro {n}: non modificare. (Modificato. Non cambia niente.)", "{q} ha risolto riavviando. Tre volte.",
    "Manca il manuale. C'è un disegno di {p}, ed è meglio del manuale.", "Tolleranza ammessa: {n} per mille. Tolleranza vera: dipende dal turno.", "Il sistema risponde anche quando è spento. Non indagare di venerdì.", "Copia di riserva: sì. Mai provata: anche.",
  ],
  turni: [
    "{p}: mattina. {q}: notte. Si salutano sulla scala.", "Cambio delle {h} scoperto: c'è una sedia con una giacca sopra.", "{p} chiede di scambiare la domenica con {q}. In cambio: una torta.", "Settimana {n}: tre malati, due veri.",
    "{q}: ritardo di {n} minuti, motivo «sogni».", "Alle {h} qualcuno deve restare. Qualcuno è {p}, di solito.", "Chi finisce il caffè lo rifà. Questa regola ha causato {n} litigi.", "{p}: ferie approvate, valigia già in ufficio.",
    "Il turno di notte chiede una lampada. È la nona richiesta.", "{a}: reperibile sempre, raggiungibile mai.", "{q} copre {p}. {p} non sa di essere al coperto.", "Sabato si chiude prima, se nessuno lo dice a {x}.",
  ],
  scheda: [
    "Soggetto: {p}. Abitudini: regolari. Troppo.", "Contatti noti: {q}, e una persona che chiama solo alle {h}.", "Ultimo avvistamento: {c}, sotto la pioggia, senza ombrello.", "Nota: ha riconosciuto chi l'osservava. Ha offerto un caffè.",
    "Movimenti di denaro: {m} al mese, da {x}. Causale: «amicizia».", "Punto debole: {q}. Non usare, se non serve.", "Grado di fiducia della fonte: {n} su cento.", "La foto allegata è di un'altra persona. Lasciarla: è utile.",
    "Riga cancellata. Riga cancellata. {p}. Riga cancellata.", "Non avvicinare prima delle {h}: dorme il cane.", "Sa più di quello che dice, e dice più di quello che dovrebbe.", "Questo foglio non esiste. Restituirlo dopo la lettura.",
  ],
  diario: [
    "Oggi ho visto {p} e non ho detto niente. Come ieri.", "Alle {h} ero ancora in piedi. Il modem fa compagnia.", "{q} mi ha chiesto se sto bene. Ho risposto con un'altra domanda.", "Ho contato i soldi: {m}. Poi li ho ricontati, per farli diventare di più.",
    "Ho cominciato a scrivere le password qui. Poi ho strappato la pagina. Poi l'ho riattaccata.", "Quando piove, {c} sembra un posto dove potrei restare.", "Lavoro da {o} da troppo tempo: ieri ho salutato la fotocopiatrice.", "{p} ride come se nessuno dovesse mai pagare il conto.",
    "Ho sognato una stanza piena di telefoni che squillavano. Rispondevo sempre io.", "Se qualcuno sta leggendo: ciao. Metti in ordine quando esci.", "Domani smetto. L'ho scritto anche a pagina {n}.", "Mia madre ha chiamato alle {h}. Ha detto che ho la voce di chi non dorme.",
  ],
};

export const NOTES = [
  "A matita, sul bordo: «chiedere a {p}, ma con calma».", "Una macchia di caffè copre proprio la cifra che servirebbe.", "Post-it: «{a} lo sa?» Sotto, un'altra mano: «no».", "In fondo alla pagina qualcuno ha disegnato un gatto. Bene, tra l'altro.",
  "Il file è stato aperto {n} volte questa settimana. Chiunque sia, non dorme.", "Timbro: COPIA. Sotto il timbro: «l'originale è peggio».", "L'ultima modifica è delle {h}, e a quell'ora non c'era nessuno.", "Qualcuno ha corretto la grammatica e lasciato gli errori.",
  "Una frase è sottolineata tre volte: «non per telefono».", "C'è un numero di telefono, manca l'ultima cifra.", "Nella proprietà «autore» c'è scritto «non io».", "Tra le righe, in bianco su bianco: «se leggi questo, siamo in due».",
  "Allegato mancante: «foto_{n}». Meglio così, forse.", "La pagina due è uguale alla pagina uno, ma ha un tono diverso.", "Una nota per {p}: «grazie, davvero».", "In un angolo: una lista della spesa. Latte, pile, passaporto.",
];

/** La giornata di un sistema. need: quando può capitare; w: quanto guardano (più alto, trace più lento); speed: strumenti;
 *  lv: entri già con quel livello; proxy/firewall: abbassati. h: dalle … alle, ora del posto. */
export type Mood = {
  id: string; label: string; text: string; w: number; good: boolean; h: [number, number]; kinds?: NodeKind[];
  need?: "sciopero" | "tagli" | "paura" | "morale" | "crisi" | "pioggia" | "neve" | "afa" | "lunedi" | "venerdi" | "festivo" | "compleanno" | "nuovo";
  speed?: number; lv?: 1 | 2; proxy?: boolean; firewall?: boolean;
};
const OFFICE: NodeKind[] = ["corp", "bank", "gov", "lab", "edu", "news", "telco", "util"];
export const MOODS: Mood[] = [
  { id: "sciopero", label: "Sciopero", text: "davanti c'è il picchetto, dentro non c'è nessuno", w: 1.35, good: true, h: [7, 20], need: "sciopero" },
  { id: "compleanno", label: "Compleanno di {p}", text: "c'è una torta in sala riunioni, e tutti intorno alla torta", w: 1.3, good: true, h: [15, 18], need: "compleanno" },
  { id: "nuovo", label: "Primo giorno di {p}", text: "chi è appena arrivato apre tutto quello che riceve: entri già da impiegato", w: 1.1, good: true, h: [8, 18], lv: 1, need: "nuovo" },
  { id: "tagli", label: "Turno di notte tagliato", text: "di notte resta acceso solo il distributore di bibite", w: 1.25, good: true, h: [20, 24], need: "tagli" },
  { id: "nervi", label: "Nervi scoperti", text: "dopo gli ultimi colpi controllano anche le penne", w: 0.82, good: false, h: [0, 24], need: "paura" },
  { id: "umore", label: "Umore a terra", text: "nessuno alza la testa dalla scrivania, nemmeno se suona", w: 1.18, good: true, h: [8, 20], need: "morale" },
  { id: "scatoloni", label: "Scatoloni in corridoio", text: "i conti vanno male, e c'è già chi porta via la pianta: il proxy è staccato", w: 1.1, good: true, h: [8, 20], proxy: true, need: "crisi" },
  { id: "allagato", label: "Piove dentro", text: "secchi in sala server, e i cavi stanno all'asciutto: strumenti più lenti, ma guardano il soffitto", w: 1.25, good: true, h: [0, 24], speed: 0.85, need: "pioggia" },
  { id: "neve", label: "Bloccati dalla neve", text: "metà del personale è rimasta a casa", w: 1.25, good: true, h: [6, 20], need: "neve" },
  { id: "afa", label: "Condizionatore rotto", text: "la porta della sala macchine è tenuta aperta con una sedia: il firewall è spento per non scaldare", w: 1.1, good: true, h: [10, 21], firewall: true, need: "afa" },
  { id: "lunedi", label: "Lunedì", text: "è lunedì, e si vede", w: 1.12, good: true, h: [8, 12], need: "lunedi" },
  { id: "venerdi", label: "Venerdì pomeriggio", text: "con la testa sono già tutti altrove", w: 1.2, good: true, h: [14, 19], need: "venerdi" },
  { id: "ispezione", label: "Ispezione", text: "ci sono gli ispettori, e tutti fanno quello che dice il manuale", w: 0.8, good: false, h: [9, 18] },
  { id: "password", label: "Cambio delle password", text: "la password dell'operatore nuova è su un foglio appeso in corridoio: entri già da operatore", w: 1, good: true, h: [8, 18], lv: 2, kinds: OFFICE },
  { id: "aggiornamento", label: "Aggiornamento in corso", text: "stanno cambiando la versione, e il firewall è giù finché non finiscono", w: 1, good: true, h: [18, 24], firewall: true },
  { id: "copia", label: "Copia di riserva", text: "la copia notturna satura la linea: strumenti più lenti, ma in mezzo a quel traffico non ti nota nessuno", w: 1.3, good: true, h: [0, 6], speed: 0.75 },
  { id: "linea", label: "Linea nuova", text: "hanno appena posato una fibra larga come un'autostrada: strumenti più veloci", w: 1, good: true, h: [0, 24], speed: 1.35 },
  { id: "imbianchini", label: "Lavori in corso", text: "gli imbianchini hanno coperto tutto con un telo, telecamere comprese", w: 1.2, good: true, h: [8, 17] },
  { id: "esercitazione", label: "Esercitazione", text: "prova generale di emergenza: chi ti nota crede che faccia parte della prova", w: 1.15, good: true, h: [10, 13] },
  { id: "consulenti", label: "Consulenti in casa", text: "hanno pagato qualcuno per farsi dire dove sono deboli, e quel qualcuno è bravo", w: 0.78, good: false, h: [9, 19], kinds: OFFICE },
  { id: "gita", label: "Gita aziendale", text: "sono tutti su un pullman, e cantano", w: 1.4, good: true, h: [8, 20], kinds: ["corp", "lab", "telco", "news", "util"] },
  { id: "premio", label: "Premio in arrivo", text: "oggi si decide chi è la persona del mese: tutti vigilissimi", w: 0.88, good: false, h: [8, 18] },
  { id: "partita", label: "La partita", text: "c'è la finale, e la radio è accesa in ogni stanza", w: 1.25, good: true, h: [19, 23] },
  { id: "topi", label: "Topi nei cavi", text: "qualcosa rosicchia il doppino: strumenti più lenti", w: 1, good: false, h: [0, 24], speed: 0.8 },
  { id: "inventario", label: "Inventario", text: "contano tutto, due volte: qualcuno resta fino a tardi", w: 0.9, good: false, h: [18, 24], kinds: ["shop", "med", "edu", "bank"] },
  { id: "visita", label: "Visita guidata", text: "una scolaresca in sala macchine: ogni pulsante è già stato premuto", w: 1.22, good: true, h: [9, 13], kinds: ["lab", "util", "news", "mil", "gov", "edu"] },
];
