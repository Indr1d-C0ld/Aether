// Le storie della gente. Ognuna è un piccolo intreccio: chi c'è dentro, cosa succede a ogni passo, dove va se nessuno se
// ne occupa, e cosa può farci un giocatore. Non c'è un calendario: cominciano dallo stato del mondo e delle persone, e
// quando finiscono lasciano il segno (un trasloco, un lavoro perso, una coppia, un'azienda nei guai).
// I testi non dicono mai se una persona è un uomo o una donna: {a} {b} {c} sono i nomi, {o} l'organizzazione, {y} la
// città, {z} un'altra città. Una frase per periodo, così la traduzione le trova una per una.

/** Cosa succede al mondo quando si entra in un passo (server/crowd.ts li mette in pratica). */
export type Fx =
  | "a-parte" // a va a vivere nella città di b
  | "a-via" // a va a vivere in un'altra città
  | "coppia" | "rotti"
  | "licenzia" | "assume"
  | "carcere-a" | "carcere-b"
  | "scandalo" | "sciopero" | "allerta" | "sabota"
  | "concerto" // un concerto vero, stasera, in città
  | "badge" // chi ha seguito la storia riceve un badge per {o}
  | "incontro" // a e b si vedono stasera
  | "visita" | "viaggio-a";
/** Un lavoro vero, preso per la storia: cosa bisogna fare, per i rossi e per i blu. */
export type Job = { red?: { title: string; deed: string; n?: number; label: string }; blue?: { title: string; deed: string; n?: number; label: string }; ok: string; ko: string };
export type Opt = {
  id: string;
  label: string;
  cost?: number;
  side?: "red" | "blue";
  need?: number; // fiducia che serve con chi è al centro della storia
  job?: Job;
  to?: string;
  /** probabilità che vada bene; altrimenti si finisce in `ko` */
  odds?: number;
  ko?: string;
  trust?: number; // con il primo personaggio
  trustB?: number;
  gain?: number; // crediti
  fame?: number;
  ethics?: number;
  heat?: number;
};
export type Step = { text: string; h?: [number, number]; next?: [string, number][]; opts?: Opt[]; fx?: Fx[]; end?: "bene" | "male" | "così" };
export type Tale = {
  id: string;
  title: string;
  w: number;
  cast: 1 | 2 | 3;
  /** dove si pesca chi sta al centro: un mestiere, un amico in linea, una coppia… */
  who?: { a?: string[]; b?: string[]; far?: boolean; pair?: boolean; employed?: boolean };
  org?: string[]; // il tipo di organizzazione, se serve; «lavoro» è quella dove lavora a
  when?: "crisi" | "buio" | "arresto"; // parte solo se nel mondo c'è questa situazione
  start: string;
  steps: Record<string, Step>;
};

export const TALES: Tale[] = [
  {
    id: "linea", title: "Innamorarsi in linea", w: 10, cast: 2, who: { far: true }, start: "1",
    steps: {
      "1": { text: "{a} e {b} si scrivono ogni notte da un mese. Non si sono mai visti in faccia.", h: [5, 9], next: [["2", 6], ["zitti", 3]], opts: [
        { id: "coraggio", label: "Fai coraggio a {a}", to: "2", trust: 8 },
        { id: "foto", label: "Cerca chi è davvero {b}", to: "verita", odds: 0.6, ko: "scoperto", trust: 4, trustB: -6 },
      ] },
      "2": { text: "{a} ha comprato un biglietto per {z}. Poi l'ha strappato. Poi l'ha ricomprato.", h: [4, 8], fx: ["viaggio-a"], next: [["parte", 5], ["resta", 4]], opts: [
        { id: "biglietto", label: "Paga il viaggio", cost: 350, to: "parte", trust: 18, trustB: 10 },
        { id: "ferma", label: "Consiglia prudenza", to: "resta", trust: -2 },
      ] },
      verita: { text: "{b} aveva detto due bugie: l'età e il cane. {a} ci ha riso sopra.", h: [3, 6], next: [["parte", 7], ["resta", 3]] },
      scoperto: { text: "{b} ha scoperto che qualcuno faceva domande in giro. Adesso {a} deve spiegare chi e perché.", h: [3, 6], next: [["resta", 7], ["2", 3]] },
      zitti: { text: "La linea fra {a} e {b} tace da due notti. Nessuno vuole scrivere per primo.", h: [4, 8], next: [["fine", 6], ["2", 4]], opts: [
        { id: "postino", label: "Porta tu il messaggio", to: "2", trust: 12, trustB: 12 },
        { id: "finto", label: "Scrivi a {b} fingendoti {a}", to: "2", odds: 0.5, ko: "fine", trust: 3, ethics: -4 },
      ] },
      parte: { text: "{a} vive a {z}, adesso. Sul campanello ci sono due nomi.", fx: ["a-parte", "coppia"], end: "bene" },
      resta: { text: "{a} è ancora a {y}. Si scrivono ancora, ma meno.", end: "così" },
      fine: { text: "{a} ha cancellato il numero. {b} ha cambiato modem.", fx: ["rotti"], end: "male" },
    },
  },
  {
    id: "debito", title: "Il debito", w: 10, cast: 2, org: ["bank"], start: "1",
    steps: {
      "1": { text: "{a} deve dei soldi alle persone sbagliate. Hanno detto entro domani.", h: [5, 9], next: [["2", 7], ["fugge", 3]], opts: [
        { id: "paga", label: "Paga tu", cost: 600, to: "salvo", trust: 30 },
        { id: "conto", label: "Fai sparire il debito dai registri", side: "red", to: "2", trust: 6, job: { red: { title: "Un debito da far sparire", deed: "admin", label: "Diventa admin nella banca" }, ok: "salvo", ko: "2" } },
        { id: "guardia", label: "Segnala gli strozzini", side: "blue", to: "retata", odds: 0.65, ko: "2", trust: 12 },
      ] },
      "2": { text: "Qualcuno ha aspettato {a} sotto casa. Adesso ha un occhio nero e meno tempo.", h: [4, 7], fx: ["visita"], next: [["corriere", 6], ["fugge", 4]], opts: [
        { id: "tratta", label: "Tratta uno sconto", cost: 300, to: "salvo", odds: 0.6, ko: "corriere", trust: 18 },
        { id: "nascondi", label: "Trova un posto dove dormire", cost: 120, to: "fugge", trust: 14 },
      ] },
      corriere: { text: "{a} paga lavorando: porta pacchi di notte, e non chiede cosa c'è dentro.", h: [5, 9], next: [["preso", 4], ["salvo2", 6]], opts: [
        { id: "scambia", label: "Scambia il pacco con uno vuoto", to: "salvo2", odds: 0.55, ko: "preso", trust: 15, side: "red" },
        { id: "avvisa", label: "Avvisa la Guardia", to: "retata", side: "blue", odds: 0.7, ko: "preso", trust: 4 },
      ] },
      retata: { text: "La Guardia ha chiuso il giro degli strozzini. Il quaderno dei debiti è finito agli atti, e nessuno lo rileggerà.", end: "bene" },
      salvo: { text: "Il debito di {a} non esiste più. Stanotte dorme otto ore.", end: "bene" },
      salvo2: { text: "{a} ha saldato tutto, con gli interessi. Dice che certe strade non le farà più.", end: "così" },
      preso: { text: "Hanno fermato {a} con un pacco in mano. Dentro c'erano mille schede telefoniche clonate.", fx: ["carcere-a"], end: "male" },
      fugge: { text: "{a} ha lasciato {y} con una borsa sola. La segreteria è ancora accesa.", fx: ["a-via"], end: "così" },
    },
  },
  {
    id: "fuga", title: "Le carte fotocopiate", w: 9, cast: 2, who: { b: ["giornalista", "fotoreporter", "dj"], employed: true }, org: ["lavoro"], start: "1",
    steps: {
      "1": { text: "{a} ha visto dei documenti di {o} che non doveva vedere. Li ha fotocopiati.", h: [5, 9], next: [["2", 7], ["paura", 3]], opts: [
        { id: "parla", label: "Presenta {a} a {b}", to: "2", trust: 10, trustB: 10 },
        { id: "vendi", label: "Avverti l'azienda, per soldi", to: "tradito", gain: 700, trust: -40, ethics: -8 },
        { id: "calma", label: "Consiglia di lasciar perdere", to: "paura", trust: 2 },
      ] },
      "2": { text: "{b} vuole una prova in più, o il giornale non pubblica. {a} non ha più accesso.", h: [6, 10], fx: ["incontro"], next: [["scartato", 6], ["esce", 3]], opts: [
        { id: "prendi", label: "Prendi tu la prova", side: "red", to: "2", trust: 8, job: { red: { title: "La prova che manca", deed: "t:copy", label: "Copia un file da {o}" }, ok: "esce", ko: "scartato" } },
        { id: "copri", label: "Copri {a} mentre l'azienda cerca", side: "blue", to: "2", trust: 8, job: { blue: { title: "Coprire una fonte", deed: "preside", label: "Presidia {o}" }, ok: "esce", ko: "tradito" } },
      ] },
      esce: { text: "{b} ha pubblicato tutto. Davanti a {o} ci sono i furgoni della televisione.", fx: ["scandalo"], h: [4, 7], next: [["eroe", 6], ["fuori", 4]], opts: [
        { id: "difendi", label: "Paga un avvocato ad {a}", cost: 400, to: "eroe", trust: 25 },
      ] },
      eroe: { text: "Nessuno ha potuto toccare {a}. In ufficio adesso c'è chi si alza in piedi quando passa.", fx: ["badge"], end: "bene" },
      fuori: { text: "{o} ha mandato via {a} «per esubero». La scatola delle sue cose pesava pochissimo.", fx: ["licenzia"], end: "così" },
      scartato: { text: "Il giornale ha tagliato il pezzo. {a} brucia le fotocopie nel lavandino.", end: "male" },
      paura: { text: "{a} ha rimesso le carte al loro posto. Ogni tanto guarda il cassetto.", end: "così" },
      tradito: { text: "Hanno chiamato {a} in direzione. Il badge non apre più.", fx: ["licenzia"], end: "male" },
    },
  },
  {
    id: "scomparso", title: "Nessuna risposta", w: 8, cast: 2, who: { pair: true }, org: ["telco"], start: "1",
    steps: {
      "1": { text: "{b} non risponde da due giorni. {a} ha lasciato undici messaggi.", h: [5, 9], next: [["2", 6], ["torna", 4]], opts: [
        { id: "log", label: "Cerca nelle chiamate", side: "red", to: "2", trust: 10, job: { red: { title: "L'ultima chiamata", deed: "admin", label: "Diventa admin da {o}" }, ok: "trovato", ko: "2" } },
        { id: "chiedi", label: "Chiedi alla compagnia telefonica", side: "blue", to: "trovato", odds: 0.6, ko: "2", trust: 10 },
        { id: "gira", label: "Paga qualcuno che giri per la città", cost: 150, to: "trovato", odds: 0.5, ko: "2", trust: 8 },
      ] },
      "2": { text: "La porta di {b} è chiusa a chiave, dall'interno. Il gatto non c'è.", h: [4, 8], next: [["torna", 4], ["nome", 4], ["cella", 2]], opts: [
        { id: "serratura", label: "Apri la porta", to: "trovato", odds: 0.7, ko: "cella", trust: 8, heat: 4 },
        { id: "aspetta", label: "Resta con {a} ad aspettare", to: "torna", trust: 15 },
      ] },
      trovato: { text: "{b} era in una stanza d'albergo, col gatto e un romanzo da finire. Aveva staccato il telefono apposta.", h: [2, 4], next: [["torna", 1]] },
      torna: { text: "{b} è a casa. {a} ha gridato per dieci minuti e poi ha cucinato per tre.", fx: ["incontro"], end: "bene" },
      nome: { text: "È arrivata una cartolina senza firma, da {z}. {a} riconosce la scrittura, e non dice niente.", fx: [], end: "così" },
      cella: { text: "{b} era in custodia da due giorni, per uno scambio di persona. O quasi.", fx: ["carcere-b"], end: "male" },
    },
  },
  {
    id: "esame", title: "Il trenta", w: 7, cast: 2, who: { a: ["matricola"], b: ["docente"] }, org: ["edu"], start: "1",
    steps: {
      "1": { text: "{a} ha un esame fra poco e non ha aperto il libro. Il libro è ancora nel cellofan.", h: [5, 9], next: [["2", 6], ["passa", 2]], opts: [
        { id: "ripeti", label: "Ripeti il programma con {a}", to: "passa", odds: 0.65, ko: "2", trust: 14 },
        { id: "voto", label: "Aggiusta il voto dal terminale", side: "red", to: "2", trust: 6, job: { red: { title: "Un voto da ritoccare", deed: "admin", label: "Diventa admin da {o}" }, ok: "trenta", ko: "sospeso" } },
        { id: "tracce", label: "Compra le tracce", cost: 180, to: "trenta", odds: 0.6, ko: "sospeso", trust: 8, ethics: -3 },
      ] },
      "2": { text: "{a} ha consegnato in bianco, con un disegno di un drago nell'angolo.", h: [4, 7], next: [["bocciato", 6], ["drago", 4]], opts: [
        { id: "parola", label: "Metti una buona parola con {b}", to: "drago", odds: 0.6, ko: "bocciato", trust: 10, trustB: 3 },
      ] },
      trenta: { text: "{a} ha preso trenta. {b} ha riletto il compito tre volte, e ha scelto di credere ai miracoli.", h: [4, 8], next: [["passa", 6], ["sospeso", 3]] },
      passa: { text: "{a} ha passato l'esame. Stasera offre da bere a chiunque sappia cos'è una derivata.", end: "bene" },
      drago: { text: "{b} ha dato la sufficienza al drago. «La prospettiva è corretta», ha scritto.", end: "bene" },
      bocciato: { text: "{a} ci riprova fra tre mesi. Il libro è uscito dal cellofan.", end: "così" },
      sospeso: { text: "Qualcuno ha confrontato i registri. {a} non può entrare da {o} fino a primavera.", fx: ["licenzia"], end: "male" },
    },
  },
  {
    id: "truffa", title: "Modem miracolosi", w: 7, cast: 2, start: "1",
    steps: {
      "1": { text: "{a} vende modem che vanno al doppio della velocità. Dentro c'è un mattone, e un biglietto di scuse.", h: [5, 9], next: [["2", 7], ["pentito", 2]], opts: [
        { id: "scopri", label: "Racconta tutto in giro", to: "pentito", odds: 0.6, ko: "2", trust: -18, trustB: 15, fame: 4 },
        { id: "soci", label: "Entra in affari", side: "red", to: "2", gain: 450, trust: 12, ethics: -8, heat: 8 },
        { id: "mattone", label: "Compra un modem lo stesso", cost: 90, to: "pentito", odds: 0.4, ko: "2", trust: 10 },
      ] },
      "2": { text: "{b} ha comprato quattro mattoni. Adesso cerca {a}, e ha portato gli amici.", h: [4, 7], next: [["preso", 5], ["scappa", 5]], opts: [
        { id: "pace", label: "Rimborsa {b}", cost: 260, to: "pentito", trust: 12, trustB: 18 },
        { id: "indirizzo", label: "Dai l'indirizzo a {b}", to: "preso", trust: -30, trustB: 14 },
      ] },
      pentito: { text: "{a} ha restituito i soldi. I mattoni li ha tenuti: ci sta costruendo un forno per la pizza.", end: "bene" },
      preso: { text: "{b} e gli amici hanno accompagnato {a} in commissariato, e hanno aspettato la ricevuta.", fx: ["carcere-a"], end: "male" },
      scappa: { text: "{a} ha cambiato città e catalogo. A {z} adesso si vendono antenne invisibili.", fx: ["a-via"], end: "così" },
    },
  },
  {
    id: "band", title: "Tre accordi", w: 9, cast: 3, org: ["news"], start: "1",
    steps: {
      "1": { text: "{a}, {b} e {c} hanno messo su una band. Hanno tre accordi, un nome bruttissimo e nessun posto dove suonare.", h: [5, 9], next: [["2", 7], ["litigio", 3]], opts: [
        { id: "sala", label: "Paga la sala prove", cost: 150, to: "2", trust: 12, trustB: 10 },
        { id: "nome", label: "Suggerisci un nome migliore", to: "2", odds: 0.7, ko: "litigio", trust: 6 },
      ] },
      "2": { text: "La prima serata è decisa. Servono i manifesti, e qualcuno che li legga.", h: [5, 8], next: [["suona", 6], ["vuoto", 4]], opts: [
        { id: "radio", label: "Fai passare il pezzo alla radio", side: "red", to: "2", trust: 8, job: { red: { title: "Tre accordi in onda", deed: "admin", label: "Diventa admin in una redazione" }, ok: "trionfo", ko: "suona" } },
        { id: "attacca", label: "Attacca i manifesti di notte", to: "trionfo", odds: 0.55, ko: "suona", trust: 12, trustB: 8 },
        { id: "luci", label: "Occupati di porte e uscite", side: "blue", to: "trionfo", odds: 0.6, ko: "suona", trust: 12 },
      ] },
      suona: { text: "Stasera {a}, {b} e {c} suonano a {y}. Il batterista è una macchina, e va fuori tempo lo stesso.", fx: ["concerto"], h: [6, 9], next: [["ancora", 6], ["litigio", 3]] },
      trionfo: { text: "Tutta {y} canta quel ritornello. Stasera si suona, e c'è la fila fino all'angolo.", fx: ["concerto"], h: [6, 9], next: [["ancora", 1]] },
      ancora: { text: "La band ha un quarto accordo e una data a {z}. {a} ha comprato un furgone.", end: "bene" },
      vuoto: { text: "Sono venute sei persone, e quattro erano parenti. Hanno suonato come se fossero seimila.", end: "così" },
      litigio: { text: "{b} ha lasciato la band per divergenze musicali. La divergenza è {c}.", fx: ["rotti"], end: "male" },
    },
  },
  {
    id: "sciopero", title: "Braccia incrociate", w: 8, cast: 2, who: { employed: true }, org: ["lavoro"], start: "1",
    steps: {
      "1": { text: "Da {o} hanno tolto la pausa. {a} ha appeso un foglio in bacheca, e sotto ci sono già venti firme.", h: [5, 9], next: [["2", 7], ["niente", 3]], opts: [
        { id: "cassa", label: "Metti soldi nella cassa comune", cost: 250, to: "2", trust: 18 },
        { id: "piani", label: "Scopri i piani della direzione", side: "red", to: "2", trust: 8, job: { red: { title: "Cosa vuole la direzione", deed: "t:copy", label: "Copia un file da {o}" }, ok: "vince", ko: "2" } },
        { id: "spia", label: "Racconta tutto alla direzione", to: "cacciato", gain: 500, trust: -45, ethics: -8 },
      ] },
      "2": { text: "{o} è ferma. Davanti ai cancelli ci sono un fuoco acceso, una chitarra e {a} col megafono.", fx: ["sciopero"], h: [6, 10], next: [["vince", 5], ["cacciato", 4]], opts: [
        { id: "zuppa", label: "Porta zuppa per tutti", cost: 80, to: "vince", odds: 0.6, ko: "cacciato", trust: 14 },
        { id: "ordine", label: "Fai in modo che nessuno si faccia male", side: "blue", to: "vince", odds: 0.7, ko: "cacciato", trust: 14 },
      ] },
      vince: { text: "La pausa è tornata, e dura cinque minuti in più. {a} ha tenuto il megafono.", fx: ["badge"], end: "bene" },
      cacciato: { text: "{o} ha riaperto i cancelli a tutti, tranne che ad {a}.", fx: ["licenzia"], end: "male" },
      niente: { text: "Il foglio è sparito dalla bacheca. {a} ne ha già pronto un altro.", end: "così" },
    },
  },
  {
    id: "faida", title: "Vecchi conti", w: 7, cast: 2, who: { pair: true }, start: "1",
    steps: {
      "1": { text: "{a} ha cambiato il messaggio della segreteria di {b}. Adesso risponde con un verso di papera.", h: [4, 8], next: [["2", 7], ["pari", 3]], opts: [
        { id: "ridi", label: "Aiuta {a} col prossimo scherzo", to: "2", trust: 12, trustB: -10 },
        { id: "avverti", label: "Avverti {b}", to: "2", trust: -8, trustB: 14 },
        { id: "pace", label: "Invita tutti e due a cena", cost: 120, to: "pari", odds: 0.6, ko: "2", trust: 12, trustB: 12 },
      ] },
      "2": { text: "{b} ha ordinato quaranta pizze a nome di {a}. Il fattorino vuole essere pagato.", h: [4, 8], next: [["3", 5], ["pari", 4]], opts: [
        { id: "pizze", label: "Paga le pizze e distribuiscile", cost: 200, to: "pari", trust: 14, trustB: 10, fame: 3 },
        { id: "luce", label: "Suggerisci di staccare la luce a {b}", side: "red", to: "3", trust: 8, trustB: -12, ethics: -3 },
      ] },
      "3": { text: "Non è più uno scherzo: {a} e {b} si sono denunciati a vicenda, lo stesso giorno e allo stesso sportello.", h: [4, 8], next: [["carta", 6], ["pari", 3]], opts: [
        { id: "perdi", label: "Fai perdere le denunce", side: "red", to: "pari", odds: 0.6, ko: "carta", trust: 10, trustB: 10, heat: 5 },
        { id: "media", label: "Fai da paciere", side: "blue", to: "pari", odds: 0.65, ko: "carta", trust: 12, trustB: 12 },
      ] },
      pari: { text: "{a} e {b} hanno riso per la prima volta in tre anni. Si vedono stasera.", fx: ["incontro"], end: "bene" },
      carta: { text: "La causa andrà avanti fino al 2047. Gli avvocati si sono già sposati.", fx: ["rotti"], end: "male" },
    },
  },
  {
    id: "testimone", title: "Ha visto tutto", w: 8, cast: 2, who: { a: ["taxi", "bar", "guardia", "custode", "metro", "chef"], b: ["agente", "pm", "tribunale"] }, start: "1",
    steps: {
      "1": { text: "{a} ha visto qualcuno uscire da un posto dove non doveva essere. Anche quel qualcuno ha visto {a}.", h: [4, 8], next: [["2", 7], ["tace", 3]], opts: [
        { id: "parla", label: "Accompagna {a} da {b}", side: "blue", to: "deposizione", trust: 10, trustB: 14 },
        { id: "taci", label: "Consiglia di non aver visto niente", to: "tace", trust: 4 },
        { id: "compra", label: "Compra il silenzio di {a}", side: "red", cost: 300, to: "tace", trust: 12 },
      ] },
      "2": { text: "Un'auto è ferma da ieri davanti alla casa di {a}. Dentro c'è uno che legge sempre la stessa pagina.", h: [4, 7], next: [["sparisce", 5], ["deposizione", 4]], opts: [
        { id: "nascondi", label: "Porta {a} fuori città", cost: 280, to: "sparisce", trust: 26 },
        { id: "gomme", label: "Buca le gomme all'auto", to: "deposizione", odds: 0.65, ko: "sparisce", trust: 14, heat: 4 },
        { id: "volante", label: "Manda una volante", side: "blue", to: "deposizione", trust: 14, trustB: 6 },
      ] },
      deposizione: { text: "{a} ha detto tutto a {b}, e {b} ha scritto anche le virgole.", h: [4, 7], next: [["giustizia", 6], ["sparisce", 3]] },
      giustizia: { text: "Hanno preso chi dovevano prendere. {a} riprende la vita di sempre, con una serratura in più.", end: "bene" },
      tace: { text: "{a} non ha visto niente. Lo ripete anche quando nessuno lo chiede.", end: "così" },
      sparisce: { text: "{a} vive a {z}, con un altro cognome sulla cassetta della posta.", fx: ["a-via"], end: "così" },
    },
  },
  {
    id: "cura", title: "La cura", w: 8, cast: 2, who: { pair: true }, org: ["med"], start: "1",
    steps: {
      "1": { text: "{a} ha bisogno di un'operazione. L'assicurazione dice che la malattia «non risulta».", h: [6, 10], fx: ["visita"], next: [["2", 7], ["regge", 2]], opts: [
        { id: "paga", label: "Paga l'operazione", cost: 900, to: "guarisce", trust: 40, trustB: 20 },
        { id: "cartella", label: "Fai risultare la malattia", side: "red", to: "2", trust: 10, job: { red: { title: "Una cartella da correggere", deed: "admin", label: "Diventa admin da {o}" }, ok: "guarisce", ko: "2" } },
        { id: "ricorso", label: "Scrivi il ricorso", side: "blue", to: "guarisce", odds: 0.5, ko: "2", trust: 14 },
      ] },
      "2": { text: "{b} ha messo un barattolo in ogni bar di {y}. Sopra c'è una foto di {a} che ride.", h: [6, 10], next: [["guarisce", 5], ["lontano", 5]], opts: [
        { id: "barattolo", label: "Riempi il barattolo", cost: 300, to: "guarisce", odds: 0.75, ko: "lontano", trust: 22, trustB: 12 },
        { id: "vernice", label: "Racconta la storia in canale", to: "guarisce", odds: 0.55, ko: "lontano", trust: 12, fame: 3 },
      ] },
      guarisce: { text: "{a} è fuori dall'ospedale, con una cicatrice nuova e una fame terribile.", fx: ["incontro"], end: "bene" },
      regge: { text: "{a} ha trovato un medico che visita di notte e non fa domande. Per ora basta.", end: "così" },
      lontano: { text: "{a} va a curarsi a {z}, dove costa la metà. {b} ha tenuto le chiavi di casa.", fx: ["a-via"], end: "così" },
    },
  },
  {
    id: "brevetto", title: "Il garage", w: 7, cast: 2, who: { a: ["elettronica", "elettricista", "consulente", "reti", "senza", "matricola"] }, org: ["corp"], start: "1",
    steps: {
      "1": { text: "{a} ha costruito nel garage un modem che non sente i disturbi. Non sa ancora spiegare perché funziona.", h: [5, 9], next: [["2", 8], ["cassetto", 2]], opts: [
        { id: "soldi", label: "Finanzia il prototipo", cost: 400, to: "brevetta", trust: 20 },
        { id: "vendi", label: "Vendi i disegni a {o}", side: "red", to: "copiato", gain: 800, trust: -45, ethics: -10 },
      ] },
      "2": { text: "Un signore molto gentile di {o} ha offerto ad {a} un caffè e un contratto di ottanta pagine.", h: [5, 9], next: [["firma", 5], ["copiato", 4]], opts: [
        { id: "leggi", label: "Leggi il contratto con {a}", to: "brevetta", odds: 0.7, ko: "firma", trust: 14 },
        { id: "spegni", label: "Cancella le copie da {o}", side: "red", to: "2", trust: 8, job: { red: { title: "I disegni non sono vostri", deed: "admin", label: "Diventa admin da {o}" }, ok: "brevetta", ko: "copiato" } },
        { id: "garage", label: "Metti in sicurezza il garage", side: "blue", to: "brevetta", odds: 0.65, ko: "copiato", trust: 14 },
      ] },
      brevetta: { text: "Il brevetto è a nome di {a}. Il primo modem uscito dal garage ha il tuo numero di telefono in memoria.", end: "bene" },
      firma: { text: "{a} ha firmato. Adesso lavora per {o}, in un ufficio senza finestre e con un buon caffè.", fx: ["assume"], end: "così" },
      copiato: { text: "{o} ha presentato un modem che non sente i disturbi. {a} guarda la conferenza stampa in piedi.", end: "male" },
      cassetto: { text: "Il prototipo è in un cassetto, sotto le bollette. Funziona ancora.", end: "così" },
    },
  },
  {
    id: "eredita", title: "Le ultime frequenze", w: 6, cast: 2, start: "1",
    steps: {
      "1": { text: "{a} smonta l'antenna dopo trent'anni di radio. Cerca qualcuno a cui lasciare i quaderni.", h: [6, 10], next: [["2", 7], ["discarica", 3]], opts: [
        { id: "ascolta", label: "Passa la sera ad ascoltare le storie", to: "tuo", trust: 22 },
        { id: "presenta", label: "Presenta {b}", to: "allievo", trust: 12, trustB: 16 },
        { id: "compra", label: "Compra tutto in blocco", cost: 250, to: "tuo", trust: 4 },
      ] },
      "2": { text: "{b} ha bussato da {a} per chiedere un cavo, e ha visto i quaderni.", h: [5, 9], fx: ["incontro"], next: [["allievo", 7], ["discarica", 3]] },
      tuo: { text: "I quaderni di {a} sono tuoi. A pagina duecento c'è un numero cerchiato in rosso.", fx: ["badge"], end: "bene" },
      allievo: { text: "{b} trasmette ogni notte alle due, con il nominativo di {a}. {a} ascolta, e corregge.", end: "bene" },
      discarica: { text: "I quaderni sono finiti in un cassonetto. Una pagina è volata sul terrazzo di qualcuno.", end: "male" },
    },
  },
  {
    id: "gatto", title: "Si cerca Modem", w: 7, cast: 2, start: "1",
    steps: {
      "1": { text: "Il gatto di {a} si chiama Modem, ed è uscito dalla finestra. A {y} ci sono manifesti su ogni palo.", h: [4, 8], next: [["2", 6], ["torna", 4]], opts: [
        { id: "cerca", label: "Cerca il gatto sui tetti", to: "torna", odds: 0.5, ko: "2", trust: 14 },
        { id: "telecamere", label: "Guarda le telecamere della zona", side: "blue", to: "torna", odds: 0.7, ko: "2", trust: 12 },
        { id: "tonno", label: "Lascia una scia di tonno", cost: 40, to: "torna", odds: 0.55, ko: "2", trust: 10 },
      ] },
      "2": { text: "{b} giura di aver visto Modem dormire in una sala server. Al caldo, sopra un armadio.", h: [4, 8], next: [["torna", 6], ["sala", 4]], opts: [
        { id: "prendi", label: "Vai a prenderlo", to: "torna", odds: 0.7, ko: "sala", trust: 16, trustB: 4 },
      ] },
      torna: { text: "Modem è tornato da solo, più grasso di prima. {a} ha tolto i manifesti, tranne uno.", end: "bene" },
      sala: { text: "Modem vive in una sala server, e ha un badge con la foto. {a} va a trovarlo la domenica.", end: "così" },
    },
  },
  {
    id: "spia", title: "Chi parla?", w: 8, cast: 3, start: "1",
    steps: {
      "1": { text: "Qualcuno racconta tutto alla Guardia: è {a}, {b} o {c}. Chi parla passa ogni sera da un caffè vicino alla questura.", h: [9, 14], next: [["dubbio", 1]], opts: [
        { id: "accusa-a", label: "Accusa {a}", to: "giusto", ko: "sbagliato" },
        { id: "accusa-b", label: "Accusa {b}", to: "giusto", ko: "sbagliato" },
        { id: "accusa-c", label: "Accusa {c}", to: "giusto", ko: "sbagliato" },
      ] },
      giusto: { text: "Hai fatto il nome giusto. Chi parlava ha smesso di parlare, e ha lasciato il conto pagato.", fx: [], end: "bene" },
      sbagliato: { text: "Era il nome sbagliato. Una persona innocente non saluta più nessuno, e chi parla continua a parlare.", fx: ["rotti"], end: "male" },
      dubbio: { text: "Non l'ha scoperto nessuno. In città adesso si parla a bassa voce.", end: "così" },
    },
  },
  {
    id: "pirata", title: "Frequenza libera", w: 8, cast: 2, org: ["news"], start: "1",
    steps: {
      "1": { text: "{a} trasmette da una soffitta, su una frequenza che non è di nessuno. {b} ascolta da un'altra soffitta.", h: [5, 9], next: [["2", 7], ["silenzio", 2]], opts: [
        { id: "antenna", label: "Compra un'antenna migliore", cost: 180, to: "2", trust: 16, trustB: 6 },
        { id: "notizia", label: "Passa ad {a} una notizia vera", side: "red", to: "2", trust: 10, job: { red: { title: "Una notizia per la soffitta", deed: "t:copy", label: "Copia un file da {o}" }, ok: "tutti", ko: "2" } },
        { id: "regola", label: "Trova una licenza regolare", side: "blue", to: "licenza", odds: 0.6, ko: "2", trust: 14 },
      ] },
      "2": { text: "Un furgone bianco gira per {y} con un'antenna sul tetto. Cerca la soffitta di {a}.", h: [4, 8], next: [["trovata", 5], ["tutti", 4]], opts: [
        { id: "sposta", label: "Aiuta a spostare il trasmettitore", to: "tutti", odds: 0.65, ko: "trovata", trust: 18, trustB: 8 },
        { id: "eco", label: "Trasmetti un segnale finto altrove", side: "red", to: "tutti", odds: 0.75, ko: "trovata", trust: 16, heat: 6 },
      ] },
      tutti: { text: "Ieri notte mezza {y} era sulla stessa frequenza. {b} ha chiamato in diretta, e non riusciva a parlare.", fx: ["incontro"], end: "bene" },
      licenza: { text: "La soffitta di {a} ha una licenza, un timbro e una frequenza vera. Il furgone bianco passa a salutare.", end: "bene" },
      trovata: { text: "Hanno portato via tutto, anche la lampada. {a} passerà qualche giorno in custodia.", fx: ["carcere-a"], end: "male" },
      silenzio: { text: "La frequenza è tornata al fruscio. {b} la ascolta lo stesso, per sicurezza.", end: "così" },
    },
  },
  {
    id: "murale", title: "Quaranta metri di muro", w: 7, cast: 2, org: ["corp", "bank"], start: "1",
    steps: {
      "1": { text: "Una notte {a} ha dipinto il muro di {o}: quaranta metri di mare, con una cabina telefonica in mezzo.", h: [5, 9], next: [["2", 8], ["pulito", 2]], opts: [
        { id: "vernice", label: "Porta altra vernice", cost: 90, to: "2", trust: 14 },
        { id: "foto", label: "Fallo vedere a tutti", to: "amato", odds: 0.55, ko: "2", trust: 10, fame: 3 },
        { id: "nome", label: "Dai il nome a {o}", to: "multa", gain: 300, trust: -35, ethics: -6 },
      ] },
      "2": { text: "{o} ha chiamato una squadra con le idropulitrici. {b} ha messo una sedia davanti al muro, e non si sposta.", h: [4, 8], next: [["pulito", 5], ["amato", 4]], opts: [
        { id: "sedia", label: "Porta un'altra sedia", to: "amato", odds: 0.65, ko: "pulito", trust: 14, trustB: 16 },
        { id: "vincolo", label: "Fai mettere un vincolo sul muro", side: "blue", to: "amato", odds: 0.75, ko: "pulito", trust: 16 },
        { id: "ordine", label: "Annulla l'ordine di pulizia", side: "red", to: "2", trust: 10, job: { red: { title: "Niente idropulitrici", deed: "admin", label: "Diventa admin da {o}" }, ok: "amato", ko: "pulito" } },
      ] },
      amato: { text: "Il mare è rimasto. La gente aspetta il tram guardandolo, e la cabina adesso ha un telefono vero.", end: "bene" },
      pulito: { text: "Il muro è di nuovo grigio. Quando piove, però, si vede ancora una barca.", end: "così" },
      multa: { text: "{a} deve pagare quaranta metri di vernice bianca. Ha scelto di darla a mano, molto lentamente.", end: "male" },
    },
  },
  {
    id: "bot", title: "Una persona in più", w: 8, cast: 2, who: { far: true }, start: "1",
    steps: {
      "1": { text: "{a} chiacchiera da settimane con un nick che risponde sempre, a qualunque ora. {b} sospetta che non sia una persona.", h: [5, 9], next: [["2", 7], ["amici", 3]], opts: [
        { id: "prova", label: "Fagli una domanda impossibile", to: "2", trust: 6, trustB: 8 },
        { id: "taci", label: "Lascia che {a} sia felice", to: "amici", trust: 10, trustB: -4 },
      ] },
      "2": { text: "Il nick ha risposto in un decimo di secondo, con tre errori di battitura identici a quelli di ieri. {a} non vuole sentirne parlare.", h: [4, 8], next: [["scritto", 5], ["amici", 4]], opts: [
        { id: "segui", label: "Segui la linea fino in fondo", side: "blue", to: "scritto", odds: 0.75, ko: "amici", trust: 8, trustB: 10 },
        { id: "sorgente", label: "Procurati il sorgente", side: "red", to: "scritto", odds: 0.7, ko: "amici", trust: 8, trustB: 10, heat: 4 },
        { id: "parla", label: "Parlane con {a}, piano", to: "scritto", trust: 16 },
      ] },
      scritto: { text: "Il nick era un programma scritto da {b} perché {a} avesse qualcuno con cui parlare di notte. Adesso si telefonano.", fx: ["incontro"], end: "bene" },
      amici: { text: "{a} continua a scrivere al suo nick, ogni notte. L'altra sera è stato il nick a chiedere come andava.", end: "così" },
    },
  },
  {
    id: "trattoria", title: "Sei tavoli", w: 8, cast: 2, who: { a: ["chef", "bar", "senza", "farmacia", "camion"] }, org: ["bank"], start: "1",
    steps: {
      "1": { text: "{a} vuole aprire una trattoria con sei tavoli. {o} vuole garanzie per dodici.", h: [6, 10], next: [["2", 7], ["chiuso", 3]], opts: [
        { id: "tavolo", label: "Compra un tavolo", cost: 280, to: "2", trust: 20 },
        { id: "garanzie", label: "Aggiusta la pratica in banca", side: "red", to: "2", trust: 10, job: { red: { title: "La pratica dei sei tavoli", deed: "admin", label: "Diventa admin nella banca" }, ok: "aperta", ko: "2" } },
        { id: "carte", label: "Metti in ordine le carte", side: "blue", to: "2", trust: 12 },
      ] },
      "2": { text: "Domani si apre. La cucina funziona, l'insegna no, e {b} ha promesso di portare venti persone.", h: [5, 9], next: [["aperta", 6], ["vuota", 3]], opts: [
        { id: "insegna", label: "Ripara l'insegna", to: "aperta", odds: 0.75, ko: "vuota", trust: 14 },
        { id: "critico", label: "Invita chi scrive di cucina", to: "aperta", odds: 0.6, ko: "vuota", trust: 12, fame: 3 },
      ] },
      aperta: { text: "Sei tavoli pieni, e gente seduta sulle scale. {a} ha dato il tuo nome a un piatto.", fx: ["incontro"], end: "bene" },
      vuota: { text: "La prima sera ha mangiato solo {b}, per sei. {a} riprova domani.", end: "così" },
      chiuso: { text: "La banca ha detto di no con una lettera di una riga. I tavoli sono in cantina, coperti da un lenzuolo.", end: "male" },
    },
  },
  {
    id: "sfratto", title: "Interno 9", w: 8, cast: 3, org: ["corp"], start: "1",
    steps: {
      "1": { text: "{o} ha comprato il palazzo dove vivono {a}, {b} e {c}. Vuole farne un parcheggio, entro venerdì.", h: [6, 10], next: [["2", 8], ["fuori", 2]], opts: [
        { id: "avvocato", label: "Paga un avvocato", cost: 420, to: "2", trust: 18, trustB: 14 },
        { id: "atti", label: "Cerca gli atti della vendita", side: "red", to: "2", trust: 12, job: { red: { title: "Com'è stato venduto l'interno 9", deed: "t:copy", label: "Copia un file da {o}" }, ok: "resta", ko: "2" } },
        { id: "tubi", label: "Fai trovare un vizio nel cantiere", side: "blue", to: "resta", odds: 0.55, ko: "2", trust: 14 },
      ] },
      "2": { text: "Hanno staccato l'ascensore. {b} sale le scale con la spesa di tutto il quinto piano.", h: [5, 9], next: [["fuori", 5], ["resta", 5]], opts: [
        { id: "ascensore", label: "Riattacca l'ascensore", to: "resta", odds: 0.5, ko: "fuori", trust: 14, trustB: 16 },
        { id: "giornali", label: "Porta le telecamere sulle scale", to: "resta", odds: 0.65, ko: "fuori", trust: 12, trustB: 10, fame: 4 },
      ] },
      resta: { text: "Il parcheggio si farà altrove. All'interno 9 hanno cenato in trenta, con le porte aperte.", fx: ["incontro"], end: "bene" },
      fuori: { text: "Il palazzo è vuoto. {a} vive a {z}, e ha portato con sé la targhetta del campanello.", fx: ["a-via"], end: "male" },
    },
  },
  {
    id: "record", title: "999.999", w: 7, cast: 2, start: "1",
    steps: {
      "1": { text: "{a} è a mille punti dal record della sala giochi. Il record è di {b}, e ha undici anni.", h: [3, 7], next: [["2", 8], ["gettoni", 2]], opts: [
        { id: "gettoni", label: "Offri i gettoni", cost: 50, to: "2", trust: 14 },
        { id: "tifo", label: "Fai il tifo per {b}", to: "2", trust: -4, trustB: 14 },
        { id: "chip", label: "Tocca il chip della macchina", side: "red", to: "trucco", odds: 0.6, ko: "spenta", trust: 6, ethics: -4 },
      ] },
      "2": { text: "La sala si è fermata a guardare. {a} ha una vita, {b} ha gli occhi chiusi.", h: [2, 5], next: [["battuto", 5], ["gettoni", 5]], opts: [
        { id: "respira", label: "Di' ad {a} di respirare", to: "battuto", odds: 0.6, ko: "gettoni", trust: 14 },
      ] },
      battuto: { text: "Il contatore si è fermato a 999.999, perché non ha altre cifre. {b} ha stretto la mano ad {a}.", end: "bene" },
      gettoni: { text: "Persa l'ultima vita a trenta punti dal record. {a} ha già altri gettoni in tasca.", end: "così" },
      trucco: { text: "Il record è di {a}, ma {b} ha guardato la macchina e poi {a}, e non ha detto niente.", end: "così" },
      spenta: { text: "La macchina ha mostrato una riga di codice e si è spenta per sempre. C'era dentro ogni record.", fx: ["rotti"], end: "male" },
    },
  },
  {
    id: "lettera", title: "Destinatario ignoto", w: 8, cast: 2, who: { a: ["corriere", "sportello", "custode", "taxi", "archivista", "metro"] }, start: "1",
    steps: {
      "1": { text: "{a} ha trovato una lettera caduta dietro un armadio, con un francobollo di trent'anni fa. È per {b}.", h: [5, 9], next: [["2", 6], ["cassetto", 3]], opts: [
        { id: "consegna", label: "Consiglia di consegnarla", to: "2", trust: 8, trustB: 8 },
        { id: "apri", label: "Aprila col vapore", to: "letta", trust: 4, ethics: -3 },
      ] },
      letta: { text: "Dentro ci sono un indirizzo di {z} e una sola riga: «ti aspetto finché c'è luce».", h: [4, 8], next: [["2", 8], ["cassetto", 2]], opts: [
        { id: "porta", label: "Portala a {b}", to: "2", trust: 6, trustB: 14 },
      ] },
      "2": { text: "{b} ha letto la lettera in piedi, due volte. Poi ha chiesto quanto costa un biglietto per {z}.", h: [4, 8], next: [["risposta", 6], ["tardi", 4]], opts: [
        { id: "biglietto", label: "Paga il biglietto", cost: 320, to: "risposta", trust: 10, trustB: 30 },
        { id: "cerca", label: "Cerca chi l'ha scritta", side: "blue", to: "risposta", odds: 0.75, ko: "tardi", trust: 8, trustB: 18 },
      ] },
      risposta: { text: "A quell'indirizzo di {z} c'è ancora una luce accesa. {b} ha mandato una cartolina ad {a}: «grazie dell'armadio».", end: "bene" },
      tardi: { text: "A quell'indirizzo adesso c'è un parcheggio. {b} tiene la lettera nel portafoglio.", end: "così" },
      cassetto: { text: "La lettera è tornata dietro l'armadio. {a} ogni tanto ci pensa.", end: "male" },
    },
  },
  {
    id: "falla", title: "Una porta dimenticata", w: 9, cast: 2, who: { a: ["reti", "analista", "consulente", "matricola", "senza", "elettronica"] }, org: ["corp", "bank", "med", "util"], start: "1",
    steps: {
      "1": { text: "{a} ha trovato una falla nei sistemi di {o}. Non sa se dirlo a loro, a tutti o a nessuno.", h: [4, 8], next: [["2", 6], ["nessuno", 3]], opts: [
        { id: "avvisa", label: "Scrivi a {o} insieme ad {a}", side: "blue", to: "chiusa", odds: 0.65, ko: "2", trust: 16 },
        { id: "chiedi", label: "Fatti dire dov'è la porta", side: "red", to: "entra", trust: -4, ethics: -4 },
        { id: "stampa", label: "Consiglia di parlarne ai giornali", to: "scandalo", odds: 0.5, ko: "2", trust: 8, fame: 3 },
      ] },
      "2": { text: "{o} ha risposto con una lettera di avvocati. {a} l'ha appesa in cucina, accanto alle bollette.", h: [5, 9], next: [["nessuno", 4], ["scandalo", 4]], opts: [
        { id: "difendi", label: "Trova chi difenda {a}", cost: 300, to: "chiusa", odds: 0.7, ko: "nessuno", trust: 22 },
        { id: "sparisci", label: "Cancella le tracce della segnalazione", side: "red", to: "nessuno", trust: 14, heat: 4 },
      ] },
      chiusa: { text: "La falla è chiusa. {o} ha mandato ad {a} una maglietta della misura sbagliata, e un contratto.", fx: ["assume"], end: "bene" },
      entra: { text: "Adesso siete in due a sapere dov'è quella porta. {a} spera che tu non la usi.", fx: ["badge"], end: "così" },
      scandalo: { text: "La falla di {o} è su tutti i giornali, con lo schema a colori. {a} ha smesso di rispondere al telefono.", fx: ["scandalo", "allerta"], end: "così" },
      nessuno: { text: "La porta è ancora aperta. {a} ha cambiato banca, medico e gestore, per sicurezza.", end: "così" },
    },
  },
  {
    id: "numero", title: "Il numero sbagliato", w: 7, cast: 2, org: ["telco"], start: "1",
    steps: {
      "1": { text: "Ogni notte alle tre il telefono di {a} squilla. Dall'altra parte c'è solo un respiro, e poi un fischio.", h: [4, 8], next: [["2", 7], ["staccato", 3]], opts: [
        { id: "fischia", label: "Rispondi al fischio", to: "2", trust: 8 },
        { id: "tabulati", label: "Guarda i tabulati", side: "blue", to: "trovato", odds: 0.7, ko: "2", trust: 14 },
        { id: "centrale", label: "Segui la chiamata in centrale", side: "red", to: "2", trust: 10, job: { red: { title: "Chi chiama alle tre", deed: "admin", label: "Diventa admin da {o}" }, ok: "trovato", ko: "2" } },
      ] },
      "2": { text: "Il fischio è una melodia di sette note. {b} dice di averla già sentita, in un'altra casa.", h: [4, 8], next: [["trovato", 6], ["staccato", 4]] },
      trovato: { text: "Era un vecchio risponditore dimenticato in una cantina, che faceva l'unica cosa che sapeva fare. {a} l'ha adottato.", end: "bene" },
      staccato: { text: "{a} ha cambiato numero. Alle tre di notte adesso squilla quello di {b}.", end: "così" },
    },
  },
  {
    id: "inchiesta", title: "Bozza non firmata", w: 8, cast: 2, who: { a: ["giornalista", "fotoreporter"] }, org: ["corp", "gov", "lab"], start: "1",
    steps: {
      "1": { text: "{a} ha una storia grossa su {o}. In redazione hanno consigliato una rubrica di giardinaggio.", h: [5, 9], next: [["2", 7], ["giardino", 3]], opts: [
        { id: "prove", label: "Trova la prova che manca", side: "red", to: "2", trust: 14, job: { red: { title: "La prova per la prima pagina", deed: "t:copy", label: "Copia un file da {o}" }, ok: "prima", ko: "2" } },
        { id: "scorta", label: "Proteggi la fonte", side: "blue", to: "2", trust: 16 },
        { id: "vendi", label: "Avverti {o}", to: "giardino", gain: 600, trust: -40, ethics: -10 },
      ] },
      "2": { text: "Qualcuno è entrato in casa di {a} e ha portato via solo i quaderni. {b} ne aveva una copia.", h: [4, 8], next: [["prima", 5], ["giardino", 4]], opts: [
        { id: "stampa", label: "Paga una tipografia", cost: 260, to: "prima", odds: 0.8, ko: "giardino", trust: 20, trustB: 10 },
        { id: "rete", label: "Metti tutto in linea stanotte", to: "prima", odds: 0.65, ko: "giardino", trust: 14, heat: 4, fame: 3 },
      ] },
      prima: { text: "La storia su {o} è uscita, con nomi, date e fotografie. Fuori dalla redazione c'è la fila per una copia.", fx: ["scandalo"], end: "bene" },
      giardino: { text: "La rubrica di giardinaggio di {a} è molto letta. Parla sempre di radici che marciscono.", end: "così" },
    },
  },
  {
    id: "nozze", title: "Due firme", w: 8, cast: 3, who: { pair: true }, start: "1",
    steps: {
      "1": { text: "{a} e {b} si sposano fra tre giorni. {c} ha perso gli anelli, e per ora lo sai solo tu.", h: [5, 9], next: [["2", 7], ["rinvio", 2]], opts: [
        { id: "anelli", label: "Compra due anelli", cost: 340, to: "festa", trust: 14, trustB: 14 },
        { id: "ripeti", label: "Ripercorri la giornata di {c}", to: "trovati", odds: 0.65, ko: "2", trust: 8 },
        { id: "dillo", label: "Racconta tutto ad {a}", to: "2", trust: 4 },
      ] },
      "2": { text: "Lo sanno tutti tranne chi si sposa. A {y} cercano due anelli in ogni tombino.", h: [4, 8], next: [["trovati", 6], ["rinvio", 3]], opts: [
        { id: "saldatura", label: "Fai due anelli con del filo di rame", to: "festa", odds: 0.8, ko: "rinvio", trust: 18, trustB: 18 },
      ] },
      trovati: { text: "Gli anelli erano nella tasca della giacca buona. {c} li ha tenuti in mano per tutta la cerimonia.", fx: ["coppia", "incontro"], end: "bene" },
      festa: { text: "{a} e {b} hanno firmato, e metà degli invitati non li conosceva nessuno. Si è ballato fino al primo tram.", fx: ["coppia", "concerto"], end: "bene" },
      rinvio: { text: "Le nozze sono rimandate a data da destinarsi. {a} e {b} vanno d'accordo più di prima.", end: "così" },
    },
  },
  {
    id: "comitato", title: "Il candidato del quarto piano", w: 7, cast: 2, org: ["gov"], start: "1",
    steps: {
      "1": { text: "{a} si presenta alle elezioni di quartiere. Programma: panchine, lampioni e una fontana che funzioni.", h: [6, 10], next: [["2", 8], ["ritiro", 2]], opts: [
        { id: "volantini", label: "Stampa i volantini", cost: 120, to: "2", trust: 14 },
        { id: "dibattito", label: "Prepara il dibattito con {a}", to: "2", trust: 12 },
        { id: "conto", label: "Fatti trovare vicino al conteggio", side: "red", to: "2", trust: 6, ethics: -6, job: { red: { title: "Il registro del quartiere", deed: "admin", label: "Diventa admin da {o}" }, ok: "vince", ko: "scoperto" } },
      ] },
      "2": { text: "Si vota oggi. {b} accompagna al seggio chi non può camminare, un viaggio alla volta.", h: [4, 8], next: [["vince", 5], ["perde", 5]], opts: [
        { id: "auto", label: "Accompagna altra gente", to: "vince", odds: 0.65, ko: "perde", trust: 14, trustB: 12 },
        { id: "seggio", label: "Controlla che nessuno bari", side: "blue", to: "vince", odds: 0.7, ko: "perde", trust: 14 },
      ] },
      vince: { text: "{a} ha vinto per undici voti. La fontana di {y} funziona, e qualcuno ci ha già messo il sapone.", end: "bene" },
      perde: { text: "{a} ha perso per undici voti, e li sta cercando uno per uno per offrire un caffè.", end: "così" },
      ritiro: { text: "{a} si ritira. Le panchine le farà lo stesso, di notte, con le assi del cantiere.", end: "così" },
      scoperto: { text: "Il conteggio aveva più voti che abitanti. {a} giura di non saperne niente, ed è la verità.", fx: ["scandalo"], end: "male" },
    },
  },
  {
    id: "ritorno", title: "Vent'anni dopo", w: 7, cast: 2, start: "1",
    steps: {
      "1": { text: "{a} ha riconosciuto {b} in fila per il pane. A scuola dividevano il banco, e una radio.", h: [4, 8], next: [["2", 6], ["fila", 4]], opts: [
        { id: "saluta", label: "Spingi {a} a salutare", to: "2", trust: 12, trustB: 6 },
        { id: "radio", label: "Ritrova quella radio", cost: 160, to: "radio", trust: 18, trustB: 18 },
      ] },
      "2": { text: "Hanno parlato per due ore sotto la pioggia. C'è una vecchia faccenda di cui nessuno dice niente.", h: [4, 8], next: [["radio", 5], ["fila", 4]], opts: [
        { id: "chiedi", label: "Chiedi tu della vecchia faccenda", to: "radio", odds: 0.6, ko: "fila", trust: 10, trustB: 10 },
      ] },
      radio: { text: "La radio si accende ancora. {a} e {b} la ascoltano il giovedì, sulla stessa panchina.", fx: ["incontro"], end: "bene" },
      fila: { text: "Si salutano, quando capita, da un lato all'altro della strada.", end: "così" },
    },
  },
  {
    id: "turno", title: "Il terzo turno", w: 8, cast: 2, who: { a: ["corsia", "metro", "cargo", "camion", "porto", "guardia"], employed: true }, org: ["lavoro"], start: "1",
    steps: {
      "1": { text: "{a} fa tre turni di fila da {o}, e ieri dormiva in piedi. {b} ha contato le ore: sono trentuno.", h: [5, 9], next: [["2", 7], ["ferie", 3]], opts: [
        { id: "copri", label: "Paga qualcuno che copra un turno", cost: 200, to: "ferie", trust: 22 },
        { id: "turni", label: "Correggi il foglio dei turni", side: "red", to: "2", trust: 12, job: { red: { title: "Il foglio dei turni", deed: "admin", label: "Diventa admin da {o}" }, ok: "ferie", ko: "2" } },
        { id: "ispettore", label: "Chiama l'ispettorato", side: "blue", to: "ferie", odds: 0.65, ko: "2", trust: 14 },
      ] },
      "2": { text: "C'è mancato poco. Nessuno si è fatto male, e da {o} hanno detto che è stata una fatalità.", h: [4, 8], fx: ["allerta"], next: [["ferie", 5], ["licenzia", 4]], opts: [
        { id: "dillo", label: "Racconta com'è andata davvero", to: "ferie", odds: 0.65, ko: "licenzia", trust: 16, fame: 3 },
      ] },
      ferie: { text: "{a} dorme da sedici ore. {b} ha messo un cartello sulla porta, e un altro sul telefono.", end: "bene" },
      licenzia: { text: "Da {o} serviva un colpevole, e {a} dormiva quando è uscito il nome.", fx: ["licenzia"], end: "male" },
    },
  },
  {
    id: "licenziato", title: "La scatola", w: 14, cast: 1, who: { employed: true }, org: ["lavoro"], when: "crisi", start: "1",
    steps: {
      "1": { text: "{o} taglia, e tocca ad {a}. In una scatola ci stanno undici anni, una pianta e una tazza.", fx: ["licenzia"], h: [5, 9], next: [["rancore", 5], ["2", 5]], opts: [
        { id: "posto", label: "Trova un altro posto ad {a}", to: "nuovo", odds: 0.65, ko: "2", trust: 20 },
        { id: "chiavi", label: "Chiedi se ha ancora le chiavi", side: "red", to: "rancore", trust: 6 },
        { id: "colloquio", label: "Scrivi una lettera di referenze", side: "blue", to: "nuovo", odds: 0.75, ko: "2", trust: 16 },
      ] },
      "2": { text: "{a} manda venti lettere al giorno. Ha risposto solo una compagnia di crociere.", h: [6, 10], next: [["nuovo", 6], ["parte", 4]], opts: [
        { id: "affitto", label: "Paga l'affitto di questo mese", cost: 220, to: "nuovo", trust: 22 },
      ] },
      rancore: { text: "{a} ha tenuto una copia delle chiavi di {o}. Chi ha seguito la storia adesso sa dove sono.", fx: ["badge"], h: [5, 8], next: [["nuovo", 6], ["parte", 4]] },
      nuovo: { text: "{a} ha un lavoro nuovo, e la pianta ha una finestra.", fx: ["assume"], end: "bene" },
      parte: { text: "{a} ha preso una nave. Le cartoline arriveranno da {z}.", fx: ["a-via"], end: "così" },
    },
  },
  {
    id: "buio", title: "Senza corrente", w: 22, cast: 2, when: "buio", start: "1",
    steps: {
      "1": { text: "{y} è al buio. {a} ha messo le candele alle finestre, {b} ha un generatore e nessuno a cui prestarlo.", h: [3, 6], fx: ["incontro"], next: [["2", 5], ["alba", 5]], opts: [
        { id: "nafta", label: "Compra il carburante", cost: 130, to: "festa", trust: 14, trustB: 14 },
        { id: "ronda", label: "Fai la ronda con i vicini", side: "blue", to: "festa", trust: 16, trustB: 8 },
        { id: "porte", label: "Approfitta delle porte aperte", side: "red", to: "2", gain: 350, trust: -12, ethics: -6, heat: 6 },
      ] },
      "2": { text: "Il frigorifero di {a} si scioglie, e il palazzo intero cena sulle scale.", h: [3, 6], next: [["alba", 1]] },
      festa: { text: "Una sola lampadina accesa in tutta {y}, e sotto ci sono sessanta persone e un giradischi.", end: "bene" },
      alba: { text: "È tornata la luce. Mezza città ha scoperto come si chiamano i vicini.", end: "così" },
    },
  },
  {
    id: "cella", title: "Fuori su cauzione", w: 16, cast: 2, when: "arresto", start: "1",
    steps: {
      "1": { text: "{a} è in custodia. {b} ha venduto la bicicletta per la cauzione, e non basta.", h: [5, 9], next: [["dentro", 6], ["fuori", 3]], opts: [
        { id: "cauzione", label: "Metti quello che manca", cost: 380, to: "fuori", trust: 35, trustB: 25 },
        { id: "fascicolo", label: "Fai sparire il fascicolo", side: "red", to: "fuori", odds: 0.5, ko: "dentro", trust: 20, heat: 10 },
        { id: "garante", label: "Fai da garante", side: "blue", to: "fuori", odds: 0.7, ko: "dentro", trust: 22, trustB: 10 },
      ] },
      fuori: { text: "{a} è fuori. {b} ha già un'altra bicicletta, e non si sa da dove venga.", end: "bene" },
      dentro: { text: "{a} resta dentro fino a fine pena. {b} porta le arance, e un cruciverba.", end: "così" },
    },
  },
  {
    id: "trasloco", title: "L'offerta", w: 6, cast: 2, who: { employed: true }, org: ["corp", "bank", "lab", "news", "telco"], start: "1",
    steps: {
      "1": { text: "Da {o} hanno offerto un posto ad {a}: il doppio dei soldi, metà del sonno.", h: [5, 9], next: [["va", 5], ["resta", 5]], opts: [
        { id: "vai", label: "Consiglia di accettare", to: "va", trust: 8 },
        { id: "resta", label: "Consiglia di restare", to: "resta", trust: 8 },
        { id: "indaga", label: "Scopri com'è davvero lavorare lì", side: "red", to: "1b", trust: 10, job: { red: { title: "Com'è lavorare lì", deed: "t:copy", label: "Copia un file da {o}" }, ok: "sa", ko: "va" } },
      ] },
      "1b": { text: "{a} aspetta di sapere qualcosa di più su {o} prima di firmare.", h: [5, 9], next: [["va", 1]] },
      sa: { text: "{a} ha letto cosa succede davvero da {o}. Ha chiesto il triplo, e hanno detto di sì.", fx: ["assume", "badge"], end: "bene" },
      va: { text: "{a} ha un badge nuovo e una scrivania con vista su un altro palazzo di {o}.", fx: ["assume"], end: "così" },
      resta: { text: "{a} ha detto di no. {b} ha portato una torta, con sopra scritto «meno male».", end: "bene" },
    },
  },
];
export const taleById = new Map(TALES.map((t) => [t.id, t]));
