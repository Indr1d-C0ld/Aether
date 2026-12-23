// Quello che i vicini chiedono sul pianerottolo, e quello che si sente attraverso i muri. Parla chi chiede: niente che dica
// se è un uomo o una donna, né di chi chiede né di chi risponde.
import type { Resident } from "./crowd-gen.ts";
import type { How } from "../shared/crowd.ts";

/** Che cosa succede quando si sceglie. trust: con chi chiede; others: con gli altri che sono in casa. */
export type Eff = { trust?: number; others?: number; cr?: number; heat?: number; xp?: number; fame?: number; line?: number; secret?: boolean; gift?: string[]; meet?: boolean; loan?: number; part?: boolean };
export type Opt = { id: string; label: string; cost?: number; how?: How; eff: Eff; says: string; risk?: number; bad?: Eff; badly?: string };
/** at: "casa" se per farlo deve essere in casa e in piedi. */
export type Favor = { id: string; at: "casa" | "sempre"; w: number; fit: (r: Resident, plan: boolean) => boolean; text: string; opts: Opt[] };
const hob = (...l: string[]) => (r: Resident) => r.hobbies.some((h) => l.includes(h));

export const FAVORS: Favor[] = [
  { id: "piante", at: "sempre", w: 3, fit: hob("piante"), text: "Oggi sto via tutto il giorno e le piante hanno sete. La chiave è sotto il vaso.", opts: [
    { id: "acqua", label: "Annaffia le piante", eff: { trust: 5 }, says: "Le piante ringraziano. Io anche." },
    { id: "giro", label: "Annaffia, e dai un'occhiata in giro", eff: { trust: 3, secret: true }, says: "Le piante stanno benissimo. Tu sai una cosa in più.", risk: 0.35, bad: { trust: -8 }, badly: "Un cassetto era aperto. Il mio, quello che non si apre mai." },
  ] },
  { id: "cane", at: "casa", w: 3, fit: hob("cane"), text: "Ho la schiena a pezzi. Lo porti giù due minuti, il cane?", opts: [
    { id: "parco", label: "Portalo al parco", eff: { trust: 5, meet: true }, says: "Due minuti sono diventati quaranta, e al parco adesso ti salutano." },
    { id: "paga", label: "Va bene, ma a pagamento", eff: { trust: 1, cr: 60 }, says: "Sessanta crediti per un giro dell'isolato. Il cane non ha commentato." },
  ] },
  { id: "gatto", at: "casa", w: 3, fit: hob("gatto"), text: "Il gatto è uscito dalla finestra. Se lo vedi sul cornicione, non guardarlo negli occhi.", opts: [
    { id: "tonno", label: "Attiralo con una scatoletta", cost: 20, eff: { trust: 6 }, says: "È rientrato per il tonno, non per affetto. Va bene lo stesso." },
    { id: "sporgiti", label: "Vai a prenderlo sul cornicione", eff: { trust: 9, xp: 10 }, says: "Mezzo quartiere guardava. Il gatto no.", risk: 0.35, bad: { trust: 4 }, badly: "È a casa. Tu hai graffi fino al gomito." },
  ] },
  { id: "pacco", at: "sempre", w: 3, fit: () => true, text: "Arriva un pacco per me e non ci sono. Lo tieni tu fino a stasera?", opts: [
    { id: "tieni", label: "Tieni il pacco", eff: { trust: 4 }, says: "Ritirato, consegnato, neanche un'ammaccatura." },
    { id: "leggi", label: "Tienilo, e leggi bene il mittente", eff: { trust: 2, secret: true }, says: "Il mittente era più interessante del pacco.", risk: 0.3, bad: { trust: -7 }, badly: "Il nastro era stato rimesso storto. Da fuori si vedeva benissimo." },
  ] },
  { id: "linea", at: "casa", w: 3, fit: (r) => r.net > 0.5, text: "La linea cade ogni tre minuti. Dev'essere il doppino, giù in cantina.", opts: [
    { id: "giunta", label: "Rifai la giunta", eff: { trust: 6, xp: 10 }, says: "Quaranta minuti senza cadere. Record del palazzo." },
    { id: "deriva", label: "Rifalla, e tieniti una derivazione", eff: { trust: 4, line: 60 }, says: "Una linea, due case. Nessuno ha chiesto niente.", risk: 0.3, bad: { trust: -9, heat: 2 }, badly: "Perché nel mio armadietto c'è un filo che va a casa tua?" },
  ] },
  { id: "prove", at: "casa", w: 3, fit: (r) => hob("tracker", "karaoke", "concerto")(r) || ["dj", "musicista"].includes(r.trade.id), text: "Stasera provo fino a tardi. È un problema?", opts: [
    { id: "pure", label: "Fai pure", eff: { trust: 5, others: -1 }, says: "Alle tre c'era ancora il basso. Il resto del palazzo sa chi ha detto di sì." },
    { id: "undici", label: "Fino alle undici", eff: { trust: 1, others: 2 }, says: "Alle undici in punto, silenzio. Dalle scale è arrivato un applauso." },
    { id: "vengo", label: "Vieni a sentire le prove", eff: { trust: 4, xp: 8 }, says: "La terza canzone non era male. Le prime due sì." },
  ] },
  { id: "caffe", at: "casa", w: 2, fit: () => true, text: "Ho finito il caffè e manca una settimana alla paga.", opts: [
    { id: "meta", label: "Dai mezzo barattolo", cost: 15, eff: { trust: 4 }, says: "Il barattolo è tornato indietro pieno di zucchero. Si fa quel che si può." },
    { id: "insieme", label: "Preparane due tazze", cost: 5, eff: { trust: 2, xp: 6 }, says: "Mezz'ora di chiacchiere sul pianerottolo, con le tazze appoggiate alla ringhiera." },
  ] },
  { id: "chiavi", at: "sempre", w: 2, fit: () => true, text: "Ho chiuso le chiavi dentro. Di nuovo.", opts: [
    { id: "tessera", label: "Apri con una tessera", eff: { trust: 6, xp: 10 }, says: "Quattro secondi. Adesso tutti sanno che sai farlo in quattro secondi.", risk: 0.3, bad: { trust: 2, cr: -60 }, badly: "La tessera si è spezzata nella serratura. Il fabbro l'avete pagato a metà." },
    { id: "fabbro", label: "Chiama il fabbro e paga tu", cost: 140, eff: { trust: 9 }, says: "È venuto in venti minuti e ha detto «ancora voi»." },
  ] },
  { id: "divano", at: "casa", w: 2, fit: () => true, text: "Devo portare su un divano. L'ascensore dice di no.", opts: [
    { id: "scale", label: "Prendi un'estremità", eff: { trust: 5, xp: 6 }, says: "Tre piani, due soste, una parola che non si ripete." },
    { id: "tariffa", label: "Chiedi una tariffa", eff: { trust: 1, cr: 90 }, says: "Novanta crediti e un divano incastrato per un'ora sul secondo pianerottolo." },
  ] },
  { id: "prestito", at: "casa", w: 2, fit: (r) => r.trade.id === "senza" || r.age < 30, text: "Mi pesa chiederlo: mi presti 200 crediti fino a quando mi pagano?", opts: [
    { id: "presta", label: "Presta 200 crediti", cost: 200, eff: { trust: 7, loan: 230 }, says: "Ha scritto la cifra su un foglietto e te l'ha dato. Con la firma." },
    { id: "regala", label: "Lascia perdere il debito", cost: 200, eff: { trust: 13 }, says: "Non ha detto niente per un po'. Poi ha detto grazie." },
    { id: "no", label: "Adesso non puoi", eff: { trust: -1 }, says: "Capisco. Fa' conto che non abbia chiesto." },
  ] },
  { id: "te", at: "casa", w: 9, fit: (r) => r.age >= 62, text: "Ho messo su il tè per due. Una delle due sedie è sempre vuota.", opts: [
    { id: "siediti", label: "Siediti", eff: { trust: 7, xp: 8 }, says: "Il tè era tiepido e la storia lunghissima. Bella, però." },
    { id: "quartiere", label: "Fatti raccontare chi abita qui intorno", eff: { trust: 4, meet: true }, says: "Di ogni finestra della strada sa il nome, i debiti e il segno zodiacale." },
  ] },
  { id: "porta", at: "casa", w: 2, fit: () => true, text: "C'è una porta che sbatte alle due di notte. Tutte le notti. Io non dormo più.", opts: [
    { id: "parla", label: "Vai a dirlo a chi la sbatte", eff: { trust: 6, others: -2 }, says: "Da stanotte non sbatte più. In compenso qualcuno non ti saluta." },
    { id: "feltro", label: "Metti un feltro, di nascosto", cost: 10, eff: { trust: 4, others: 1 }, says: "Dieci crediti di feltro, e pace per tutti. Nessuno saprà mai chi è stato." },
  ] },
  { id: "ascensore", at: "casa", w: 3, fit: () => true, text: "Siamo fermi fra il secondo e il terzo. Quanto ci vorrà, secondo te?", opts: [
    { id: "a", label: "Chiedi com'è andata la giornata", how: "ascolta", eff: {}, says: "" },
    { id: "b", label: "Di' che almeno la musica è buona", how: "scherza", eff: {}, says: "" },
    { id: "c", label: "Racconta di quella volta a Singapore", how: "racconta", eff: {}, says: "" },
  ] },
  { id: "divise", at: "sempre", w: 5, fit: (r) => r.side === "red", text: "Ci sono due persone in divisa nell'androne, e fanno il mio nome.", opts: [
    { id: "copri", label: "Di' che qui non abita", eff: { trust: 9, heat: 3 }, says: "Hanno annotato il tuo nome, con calma. Poi sono andate via." },
    { id: "citofono", label: "Suona tutti i citofoni insieme", eff: { trust: 7, xp: 8 }, says: "Nella confusione sono usciti tutti, anche chi doveva uscire.", risk: 0.4, bad: { trust: 4, heat: 5 }, badly: "Ha funzionato. Però sul citofono hanno trovato le tue impronte." },
    { id: "indica", label: "Di' a che piano sta", eff: { trust: -15, heat: -5 }, says: "Terzo piano, a sinistra. Le scale non sono mai state così silenziose." },
  ] },
  { id: "riscatto", at: "casa", w: 2, fit: (r) => r.net < 0.6, text: "Il computer mi ha chiesto un riscatto. Con gli errori di grammatica, per giunta.", opts: [
    { id: "pulisci", label: "Ripulisci il computer", eff: { trust: 6, xp: 12 }, says: "C'era anche una ricetta che credeva persa. Doppia festa." },
    { id: "copia", label: "Ripuliscilo, e studia il virus", eff: { trust: 4, xp: 24, heat: 1 }, says: "Scritto male ma con un'idea. Adesso l'idea è tua." },
  ] },
  { id: "cena", at: "casa", w: 3, fit: hob("cucina"), text: "Ho cucinato per otto e siamo in due. La porta è aperta.", opts: [
    { id: "vino", label: "Porta una bottiglia", cost: 60, eff: { trust: 8 }, says: "Alla fine eravate in sette. La pentola è finita, la bottiglia anche." },
    { id: "nuda", label: "Vai a mani vuote", eff: { trust: 4 }, says: "Hai lavato i piatti. Vale quasi quanto una bottiglia." },
  ] },
  { id: "foto", at: "casa", w: 3, fit: hob("foto"), text: "Mi serve qualcuno alla finestra, di spalle, con la luce accesa. Ci metti la faccia? Cioè, la schiena.", opts: [
    { id: "posa", label: "Mettiti in posa", eff: { trust: 4, fame: 1 }, says: "La foto è finita su una rivista. Non ti riconosce nessuno, ma tu lo sai." },
    { id: "stampa", label: "Solo se ti regala una stampa", eff: { trust: 2, gift: ["ritratto"] }, says: "La stampa non è venuta. In cambio hai avuto un disegno." },
  ] },
  { id: "palo", at: "sempre", w: 60, fit: (_r, plan) => plan, text: "Stanotte ho una cosa da fare. Se vedi un'auto ferma qui sotto, bussa due volte sul muro.", opts: [
    { id: "resta", label: "Resta alla finestra", eff: { trust: 6, cr: 220, heat: 3 }, says: "Nessuna auto. La mattina dopo c'era una busta sotto la porta." },
    { id: "niente", label: "Non vuoi saperne niente", eff: { trust: -1 }, says: "Giusto. Non ti ho detto niente." },
  ] },
  { id: "scacchi", at: "casa", w: 3, fit: hob("scacchi", "carte"), text: "Mi manca una persona per la partita. Contro il modem non c'è gusto.", opts: [
    { id: "serio", label: "Gioca sul serio", eff: { trust: 3, xp: 16 }, says: "Patta. Rivincita domani, ha detto, come se fosse una minaccia." },
    { id: "perdi", label: "Lascia vincere", eff: { trust: 6 }, says: "Se n'è accorto anche il gatto. Però ha fatto piacere." },
  ] },
  { id: "ronzio", at: "casa", w: 3, fit: hob("saldatore", "radio"), text: "C'è un condensatore che fischia. Lo senti anche tu o sono io?", opts: [
    { id: "cambia", label: "Cambia il condensatore", cost: 25, eff: { trust: 6, xp: 6 }, says: "Silenzio perfetto. Adesso si sente il frigorifero." },
    { id: "scambio", label: "Scambiatevi qualche pezzo", cost: 80, eff: { trust: 3, part: true }, says: "Un cassetto di pezzi contro un altro cassetto di pezzi. Hai vinto tu." },
  ] },
  { id: "corsa", at: "sempre", w: 3, fit: hob("corsa", "palestra"), text: "Domattina alle sei si corre. Se bussi tu, giuro che mi alzo.", opts: [
    { id: "bussa", label: "Bussa alle sei", eff: { trust: 6, heat: -2 }, says: "Otto chilometri. Al quarto hai smesso di guardarti alle spalle." },
    { id: "finta", label: "Bussa alle sei, e torna a letto", eff: { trust: 2 }, says: "Ha corso per due. Lo racconterà per settimane." },
  ] },
];
/** Le due cose che un vicino fa da sé, se ti vuole abbastanza bene. */
export const WARN: Favor = { id: "avviso", at: "sempre", w: 0, fit: () => true, text: "C'è un'auto ferma davanti al portone da un'ora, con due persone dentro. Cercano te?", opts: [
  { id: "cantina", label: "Esci dalla cantina", eff: { heat: -6 }, says: "Dalla cantina si esce nel cortile, dal cortile nel mercato. L'auto è ancora lì che aspetta." },
  { id: "copertura", label: "Chiedi di coprirti", eff: { heat: -10, trust: -4 }, says: "Ha detto che hai traslocato in marzo. Con i dettagli." },
] };
export const MAT: Favor = { id: "zerbino", at: "sempre", w: 0, fit: () => true, text: "Ti ho lasciato una cosa sullo zerbino. Niente di che.", opts: [
  { id: "prendi", label: "Prendila", eff: { gift: ["marmellata", "pomodori", "ritratto"], trust: 1 }, says: "Era sullo zerbino, dentro un sacchetto del pane." },
] };
export const LIFT = { good: "Quando si sono riaperte le porte nessuno aveva fretta di uscire.", so: "Diciannove minuti. Alla fine vi chiamavate per nome.", bad: "Diciannove minuti, diciotto dei quali in silenzio." };

/** Quello che passa dal muro, secondo che cosa sta facendo chi c'è di là. */
export const WALL: Record<string, string[]> = {
  dorme: ["Russa. Con una certa costanza.", "Parla nel sonno: numeri, soprattutto.", "Silenzio, e una sveglia che ticchetta."],
  via: ["Nessuno in casa. Un frigorifero che ronza.", "Silenzio. Il telefono squilla sei volte, poi smette.", "Non c'è nessuno: si sente solo il rubinetto."],
  linea: ["Il fischio di un modem, poi una tastiera che non si ferma più.", "Tasti, tasti, una risata, tasti.", "Una sedia che cigola e un disco rigido che lavora."],
  suoni: ["Lo stesso giro di basso, per la quarantesima volta.", "Onde corte: una voce che legge numeri in una lingua lontana.", "Quattro note, una pausa, e di nuovo le stesse quattro."],
  tavola: ["Piatti, e la radio bassa.", "Qualcosa che frigge, e qualcuno che ci parla.", "Una forchetta sola."],
  tele: ["La televisione, e qualcuno che risponde al presentatore.", "Risate registrate. Poi una vera.", "Un film che finisce male, a giudicare dai violini."],
  voce: ["«No. No. Ti ho detto di no. Va bene, sì.»", "Una telefonata lunga: ogni tanto un sospiro.", "Parla piano. Quando qualcuno parla piano, si ascolta meglio."],
  quiete: ["Pagine che girano.", "Passi avanti e indietro, senza scarpe.", "Un gatto che protesta e qualcuno che si scusa.", "Forbici, acqua, un vaso spostato."],
  ombra: ["Una cerniera, una torcia che scatta, e la porta che si chiude pianissimo.", "«Fra dieci minuti», dice. A nessuno, o a qualcuno."],
};
export const wallKey = (act: string, home: boolean) =>
  act === "dorme" ? "dorme" : !home ? "via" : act === "colpo" ? "ombra" : ["irc", "bbs", "scarica", "codice", "ansi", "scacchi"].includes(act) ? "linea" : ["tracker", "radio"].includes(act) ? "suoni" : ["cena", "sveglia", "cucina"].includes(act) ? "tavola" : act === "tv" ? "tele" : act === "telefono" ? "voce" : "quiete";
