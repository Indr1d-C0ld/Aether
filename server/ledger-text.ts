// Le parole del registro: le domande di «A occhio», le righe del bollettino, quello che dice chi appende uno strumento alla parete.
// {n} e {m} sono numeri, {d} un giorno della settimana, {h} un'ora. Mai una frase che dica se chi gioca è un uomo o una donna.
import type { MetricId } from "../shared/ledger.ts";

/** Negli ultimi sette giorni… */
export const ASK_WEEK: Partial<Record<MetricId, string>> = {
  minuti: "Quanti minuti hai passato in linea, negli ultimi sette giorni?",
  xp: "Quanta esperienza hai fatto, negli ultimi sette giorni?",
  ops: "Quante connessioni hai aperto, negli ultimi sette giorni?",
  rimbalzi: "Quanti relay hai attraversato, negli ultimi sette giorni?",
  file: "Quanti file hai copiato, negli ultimi sette giorni?",
  contratti: "Quanti contratti hai consegnato, negli ultimi sette giorni?",
  entrate: "Quanti crediti sono entrati, negli ultimi sette giorni?",
  uscite: "Quanti crediti sono usciti, negli ultimi sette giorni?",
  gente: "Quante persone nuove hai conosciuto, negli ultimi sette giorni?",
  foto: "Quante foto hai scattato, negli ultimi sette giorni?",
  chiamate: "Quante telefonate hai fatto, negli ultimi sette giorni?",
  calore: "Fin dove è salito il tuo calore, negli ultimi sette giorni?",
};
/** Da sempre: contatori veri, letti dalla Carriera. */
export const ASK_EVER: [key: string, q: string][] = [
  ["hops", "Quanti relay hai attraversato, da sempre?"],
  ["a:connect", "Quante connessioni hai aperto, da sempre?"],
  ["a:deliver", "Quanti contratti hai consegnato, da sempre?"],
  ["t:copy", "Quanti file hai copiato, da sempre?"],
  ["logs", "Quante righe di log hai cancellato, da sempre?"],
  ["cr:talk", "Quante chiacchierate hai fatto con la gente, da sempre?"],
  ["tr:km", "Quanti chilometri hai fatto in viaggio, da sempre?"],
  ["ph:shot", "Quante foto hai scattato, da sempre?"],
  ["ircmsg", "Quanti messaggi hai scritto in chat, da sempre?"],
  ["sh:deal", "Quante commissioni hai fatto nelle botteghe, da sempre?"],
  ["arc:play", "Quanti gettoni hai speso in sala giochi, da sempre?"],
  ["st:steps", "Quanti passi hai fatto dentro le sedi, da sempre?"],
  ["login", "Quanti accessi al Reticolo hai fatto, da sempre?"],
  ["earned", "Quanti crediti hai guadagnato, da sempre?"],
];
/** Del mondo: si può sempre chiedere. */
export const ASK_WORLD = {
  nodi: "Quanti sistemi ci sono sul Reticolo, contando anche quelli nascosti?",
  banche: "Quante banche ci sono sul Reticolo?",
  relay: "Quanti relay ci sono sul Reticolo?",
  svegli: "Quanti abitanti sono svegli, in questo momento?",
  casa: "Quanti computer di casa sono collegati al Reticolo?",
  handle: "Quanti handle ci sono in classifica?",
  ricchezza: "Quanti crediti ha in conto chi è in cima alla classifica dei ricchi?",
  indice: "A quanto sta l'indice della Borsa?",
  traguardi: "Quante figurine ci sono da raccogliere, nella Carriera?",
  righe: "Quante righe di log ci sono, adesso, in tutti i sistemi?",
} as const;

export const MARK_SAY = {
  spaccato: ["Esatto, o quasi. Il pennino si è fermato a guardare.", "Come se avessi letto il nastro al contrario.", "Preciso. Lo strumento chiede se vuoi il suo posto."],
  vicino: ["Vicino: l'ago ha fatto sì con la testa.", "Quasi. Un filo in più, o in meno.", "Buon occhio. Il righello è d'accordo."],
  insomma: ["Diciamo che la direzione era quella.", "Il numero c'era, ma abitava più in là.", "Insomma. Però detto con sicurezza."],
  lontano: ["Era un altro numero, forse di un'altra persona.", "Il pennino è uscito dal foglio.", "Lontano. Capita, quando si vive senza contare."],
} as const;

export const DAYS = ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"];

/** Le righe del bollettino. La prima dice com'è andata rispetto a prima, le altre che cosa si nota. */
export const NEWS = {
  first: ["La prima settimana sul nastro: {n} punti di attività. Da adesso c'è qualcosa con cui confrontarsi.", "Si comincia da qui: {n} punti di attività in sette giorni. Il pennino ha preso le misure."],
  up: ["Attività a quota {n}: {m} in più della settimana prima.", "Il pennino è salito: {n} punti, {m} più della settimana prima."],
  down: ["Attività a quota {n}: {m} in meno della settimana prima. Riposarsi si può.", "Settimana più quieta: {n} punti, {m} meno della precedente."],
  flat: ["Attività a quota {n}, come la settimana prima. Una riga quasi dritta."],
  back: ["Di nuovo qui: {n} punti, dopo una settimana di nastro bianco."],
  peak: ["Il giorno più pieno è stato {d}: {n} punti da solo.", "Quasi tutto è successo di {d}: {n} punti."],
  hour: ["L'ora in cui succede di più: le {h}.", "Se ti cercano, sanno quando: intorno alle {h}."],
  gain: ["In conto sono rimasti {n} CR in più.", "Fra entrate e spese, {n} CR di guadagno."],
  loss: ["Sono usciti {n} CR più di quanti ne siano entrati.", "Il conto è più leggero di {n} CR."],
  clean: ["{n} connessioni, e nessuna finita male.", "Nessuno ti ha tracciato, in {n} connessioni."],
  caught: ["Il monitor è arrivato in fondo {n} volte.", "{n} volte tracciato: il nastro lo segna in rosso."],
  people: ["{n} facce nuove in rubrica.", "Hai conosciuto {n} persone."],
  roads: ["{n} partenze: la valigia non si è disfatta."],
  hands: ["{n} cose rotte hanno ripreso a funzionare."],
  best: ["{n} primati caduti.", "{n} primati battuti, tutti tuoi: quindi hai anche perso {n} volte."],
  time: ["In linea per {n} minuti: abbastanza per cuocere {m} uova sode.", "{n} minuti in linea, cioè {m} caffè lasciati raffreddare.", "{n} minuti in linea: un treno sarebbe già a {m} stazioni da qui."],
  many: ["Hai fatto cose di {n} generi diversi. Il registro ha dovuto cambiare penna."],
  hot: ["Il calore è arrivato a {n}: lo strumento scottava."],
} as const;

/** Quando si compra uno strumento. */
export const BUY_SAY = ["Arriva in una scatola di cartone, con la paglia dentro e un foglio in tre lingue.", "Lo consegna qualcuno che ne ha uno uguale a casa, e lo invidia lo stesso.", "Odora di soffitta e di olio per macchine da cucire.", "Dentro c'è ancora l'etichetta di chi l'aveva prima: «non toccare»."];
export const HANG_SAY = ["Due viti, un colpo di livella, ed è come se ci fosse sempre stato.", "La parete tiene. Lo strumento anche.", "Appeso. Un po' storto, ma è la parete."];
export const TUNE_OK = ["I due suoni diventano uno solo. Tarato.", "Silenzio fra le note: adesso dice la verità.", "Il battimento si ferma. L'ago tira un sospiro."];
export const TUNE_NO = ["Il diapason ha smesso di vibrare, e la vite è tornata dov'era.", "Troppi giri: la molla è saltata al punto di partenza."];
export const WIN_SAY = ["Hai battuto una persona che conosci bene.", "L'altra metà di te chiede la rivincita.", "Vittoria in casa, e anche fuori casa: eri da entrambe le parti."];
