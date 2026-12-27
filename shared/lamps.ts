// Le luci: quello che la gente vede in cielo di notte e viene a raccontare. Quasi sempre è qualcosa che ha già un nome, e trovarlo è il gioco.
export type LampId = "punto" | "fila" | "tre" | "sfera" | "disco" | "sigaro" | "triangolo" | "goccia" | "medusa" | "scia" | "nube" | "doppia";
export const LAMPS: Record<LampId, { label: string; note: string }> = {
  punto: { label: "Un punto fermo", note: "Il più fotografato, e il più mosso." }, fila: { label: "Una fila", note: "Come un treno, senza il treno." }, tre: { label: "Tre luci", note: "Il quarto angolo ce lo mette chi guarda." }, sfera: { label: "Una sfera", note: "Tutti concordano sul colore. Ognuno su uno diverso." },
  disco: { label: "Un disco", note: "Somiglia a un coperchio. È la descrizione più comune dal 1947." }, sigaro: { label: "Un sigaro", note: "Senza ali, senza finestrini, senza fretta." }, triangolo: { label: "Un triangolo", note: "Scuro in mezzo: ci passano dietro le stelle." }, goccia: { label: "Una goccia", note: "Rovescia, con la punta in basso." },
  medusa: { label: "Una medusa", note: "Una cupola, e sotto qualcosa che pende." }, scia: { label: "Una scia che si spezza", note: "Tre secondi, e tutti giurano che erano dieci." }, nube: { label: "Una nube col bordo", note: "Troppo liscia per essere una nube, dice chi non ne guarda molte." }, doppia: { label: "Due che si inseguono", note: "Una fa quello che fa l'altra, un attimo dopo." },
};
export const LAMP_IDS = Object.keys(LAMPS) as LampId[];
export type TestId = "moto" | "vento" | "eco" | "stelle" | "radio" | "ritmo" | "foto" | "voci";
export const TESTS: Record<TestId, { label: string; note: string }> = {
  moto: { label: "Come si muove", note: "Contro il bordo di un tetto, non contro il cielo." }, vento: { label: "Il vento di quell'ora", note: "Andava con l'aria, o per conto suo?" }, eco: { label: "Il radar a eco", note: "Lì c'era qualcosa di solido?" }, stelle: { label: "La carta del cielo", note: "Che cosa doveva esserci comunque, in quel punto." },
  radio: { label: "Chi parlava", note: "Aerei e satelliti, a quell'ora, in quella direzione." }, ritmo: { label: "Il ritmo della luce", note: "Fissa, a tempo, o come una candela." }, foto: { label: "Una fotografia", note: "Qualcuno ne ha sempre una. Di solito mossa." }, voci: { label: "Tre testimoni", note: "Da tre strade diverse: indicano lo stesso punto?" },
};
export const TEST_IDS = Object.keys(TESTS) as TestId[];
export type CauseId = "pianeta" | "sonda" | "lanterne" | "aereo" | "satelliti" | "stazione" | "rientro" | "uccelli" | "drone" | "faro" | "riflesso" | "nube" | "elicottero" | "aquilone";
/** Che cosa risponde ogni prova, per ogni causa: moto, vento, eco, stelle, radio, ritmo, foto, voci. */
export const CAUSES: Record<CauseId, { label: string; note: string; sig: string; forms: LampId[] }> = {
  pianeta: { label: "Un pianeta", note: "Basso, brillante, e lontanissimo: tutti lo vedono dalla stessa parte.", sig: "fermo immobile no astro nessuno tremola punto uguale", forms: ["punto", "sfera"] },
  sonda: { label: "Un pallone sonda", note: "Sale piano, va con l'aria, e il radar lo vede.", sig: "lento segue si vuoto nessuno fisso forma diverso", forms: ["sfera", "goccia", "punto"] },
  lanterne: { label: "Lanterne di carta", note: "Una candela sotto la carta. Vanno col vento e tremolano.", sig: "lento segue no vuoto nessuno tremola forma diverso", forms: ["fila", "tre", "goccia"] },
  aereo: { label: "Un aereo che arriva", note: "Con i fari dritti in faccia sembra fermo per minuti.", sig: "fermo contro si vuoto aereo lampeggia punto diverso", forms: ["punto", "tre", "doppia"] },
  satelliti: { label: "Satelliti in fila", note: "Appena lanciati, uno dietro l'altro, senza un rumore.", sig: "dritto contro tanti vuoto orbita fisso punto uguale", forms: ["fila", "doppia"] },
  stazione: { label: "Una stazione in orbita", note: "Sei minuti da un orizzonte all'altro. In una foto lunga ha perfino una forma.", sig: "dritto contro no vuoto orbita fisso forma uguale", forms: ["punto", "sfera"] },
  rientro: { label: "Un rientro", note: "Un pezzo di qualcosa che torna giù, e si consuma.", sig: "dritto contro si vuoto nessuno tremola forma uguale", forms: ["scia", "sigaro"] },
  uccelli: { label: "Uccelli illuminati da sotto", note: "La città li dipinge di arancione, uno per uno.", sig: "lento contro tanti vuoto nessuno tremola forma diverso", forms: ["fila", "triangolo", "medusa"] },
  drone: { label: "Un drone", note: "Scatta, si ferma, riparte. E lampeggia, perché la legge lo chiede.", sig: "scatti contro si vuoto nessuno lampeggia forma diverso", forms: ["tre", "doppia", "triangolo"] },
  faro: { label: "Il faro di una festa", note: "Un cerchio sulle nuvole. Sotto c'è un locale, e una fila per entrare.", sig: "scatti immobile no vuoto nessuno fisso forma diverso", forms: ["disco", "medusa", "sfera"] },
  riflesso: { label: "Un riflesso nel vetro", note: "La lampada della cucina, vista dalla cucina.", sig: "fermo immobile no vuoto nessuno fisso vetro solo", forms: ["disco", "doppia", "sfera"] },
  nube: { label: "Una nube a lente", note: "L'aria fa un'onda sopra la collina, e la nube ci resta in equilibrio.", sig: "fermo immobile no vuoto nessuno fisso forma uguale", forms: ["nube", "disco"] },
  elicottero: { label: "Un elicottero", note: "Fermo contro vento, con il faro acceso. Il rumore arriva dopo.", sig: "fermo contro si vuoto aereo fisso forma diverso", forms: ["tre", "sfera", "triangolo"] },
  aquilone: { label: "Un aquilone con le lucine", note: "Sotto c'è un filo, e in fondo al filo qualcuno che ride.", sig: "fermo segue no vuoto nessuno lampeggia forma diverso", forms: ["triangolo", "sigaro", "doppia"] },
};
export const CAUSE_IDS = Object.keys(CAUSES) as CauseId[];
export type TellId = "calma" | "bollettino" | "giornale" | "guardia" | "niente";
export const TELLS: Record<TellId, { label: string; note: string }> = {
  calma: { label: "Spiegaglielo di persona", note: "Una tazza calda, e nessuno che ride." }, bollettino: { label: "Scrivilo sul bollettino", note: "Gli appassionati apprezzano chi toglie, non solo chi aggiunge." }, giornale: { label: "Vendilo al giornaletto", note: "Pagano bene, purché non ci sia la spiegazione." }, guardia: { label: "Mandalo alla Guardia", note: "Hanno un ufficio apposta. Una scrivania, una lampada." }, niente: { label: "Lascia perdere", note: "Non tutto deve diventare una pratica." },
};
export const TELL_IDS = Object.keys(TELLS) as TellId[];
/** Una segnalazione, com'è arrivata. live: è ancora lassù, si può correre alla finestra. */
export type Sight = { id: string; at: number; until: number; form: LampId; place: string; says: { name: string; pid: string; text: string }[]; open: boolean; live: boolean; done: Partial<Record<TestId, string>>; left: number; verdict: CauseId | "boh" | null; right: boolean | null; text: string; tell: TellId | null };
export const PROBES = 4;
