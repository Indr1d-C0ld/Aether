// Che cosa succede in viaggio: chi è a bordo e perché, le cose che capitano, i controlli, i guai di chi ha dati in testa.
// {p} è una persona vera a bordo, {c} la prossima fermata, {z} la meta di chi parla, {w} qualcuno che ci abita.
import type { Resident } from "./crowd-gen.ts";
import type { How } from "../shared/crowd.ts";
import type { Cls, Kind, Land, Style } from "../shared/travel.ts";
import type { Eff } from "./block-text.ts";

/** late: secondi di ritardo; leak: quanti dati si perdono dalla testa; off: ti fanno scendere alla prossima. */
export type TEff = Eff & { late?: number; leak?: number; off?: boolean; souvenir?: boolean };
export type TOpt = { id: string; label: string; cost?: number; eff: TEff; says: string; risk?: number; bad?: TEff; badly?: string };
export type Ctx = { kind: Kind; style: Style; cls: Cls; night: boolean; hour: number; land: Land; sky: string; heat: number; job: { hot: boolean; over: boolean } | null; pax: number };
/** who: serve qualcuno a bordo. */
export type Scene = { id: string; on: Kind[]; w: number; who?: boolean; fit?: (c: Ctx) => boolean; text: string; opts: TOpt[] };

// ------------------------------------------------------------------ perché si viaggia
export type Why = { id: string; w: number; fit: (r: Resident, friend: boolean) => boolean; text: string };
const hob = (...l: string[]) => (r: Resident) => r.hobbies.some((h) => l.includes(h));
const job = (...l: string[]) => (r: Resident) => l.includes(r.trade.id);
export const WHYS: Why[] = [
  { id: "amico", w: 9, fit: (_r, f) => f, text: "Vado a {z} a trovare {w}. Ci scriviamo da anni e non ci siamo mai visti." },
  { id: "sorpresa", w: 5, fit: (_r, f) => f, text: "A {z} c'è {w}, e non sa che arrivo. Forse avrei dovuto avvisare." },
  { id: "riunione", w: 4, fit: job("reti", "consulente", "analista", "contabile", "archivista", "pm"), text: "Tre ore di riunione a {z}, per dire una cosa sola." },
  { id: "servizio", w: 6, fit: job("giornalista", "fotoreporter"), text: "Mi mandano a {z}. Devo tornare con una storia, anche piccola." },
  { id: "concerto", w: 7, fit: job("musicista", "dj"), text: "Stasera suono a {z}. Lo strumento viaggia meglio di me." },
  { id: "consegna", w: 7, fit: job("corriere", "camion", "cargo", "porto"), text: "Porto una cosa a {z}. Che cosa, non me l'hanno detto." },
  { id: "colloquio", w: 8, fit: job("senza"), text: "Ho un colloquio a {z}. Se mi chiedono perché mi interessa, improvviso." },
  { id: "tesi", w: 7, fit: job("matricola", "docente"), text: "A {z} mi aspettano per una tesi. Credono che sia finita." },
  { id: "turno", w: 5, fit: job("corsia", "farmacia", "custode", "guardia", "agente"), text: "Copro un turno a {z}. Nessun altro ha risposto al telefono." },
  { id: "ricambi", w: 5, fit: job("elettronica", "elettricista", "centralino", "metro"), text: "A {z} c'è l'ultimo pezzo di ricambio del mondo. Spero." },
  { id: "cucina", w: 5, fit: job("chef", "bar"), text: "A {z} fanno un piatto che non capisco. Vado a capirlo." },
  { id: "torneo", w: 6, fit: hob("scacchi"), text: "C'è un torneo di scacchi a {z}. Arrivo sempre quarto." },
  { id: "insegne", w: 5, fit: hob("foto"), text: "A {z} smontano un'insegna al neon che ho sempre voluto fotografare." },
  { id: "raduno", w: 5, fit: hob("codice", "ansi", "tracker", "bbs"), text: "Un raduno a {z}. Trenta persone, quaranta computer, nessuna finestra." },
  { id: "gatto", w: 4, fit: hob("gatto", "cane"), text: "A {z} c'è un gatto da ritirare. È una storia lunga, e anche il gatto." },
  { id: "matrimonio", w: 2, fit: () => true, text: "Un matrimonio a {z}. Ho il regalo, mi manca il coraggio." },
  { id: "vacanza", w: 3, fit: () => true, text: "Vacanza a {z}. La prima in sei anni. Ho già controllato la posta due volte." },
  { id: "ritorno", w: 3, fit: (r) => r.age > 35, text: "A {z} ho abitato vent'anni fa. Torno a vedere se c'è ancora la strada." },
  { id: "casa", w: 0, fit: () => true, text: "Torno a casa, a {z}. Una settimana fuori è già troppa." },
  { id: "fuga", w: 2, fit: () => true, text: "{z} era il primo nome sul tabellone. Mi è bastato." },
  { id: "eredita", w: 2, fit: () => true, text: "Ho ereditato una chiave e un indirizzo a {z}. Nessuno sa che cosa apre." },
];

// ------------------------------------------------------------------ due parole con chi è a bordo
export const CHAT: Record<How, { good: string[]; so: string[]; bad: string[] }> = {
  ascolta: {
    good: ["Ha parlato per quaranta chilometri. Alla fine ha detto: «Non l'avevo mai raccontato a nessuno».", "Hai fatto tre domande in tutto. Erano quelle giuste.", "A metà della storia ha tirato fuori una fotografia."],
    so: ["Ha parlato del tempo, poi del tempo di una volta.", "Una storia lunga, con un finale che si è perso per strada."],
    bad: ["«Perché mi guardi così?» Il resto del discorso non è mai arrivato.", "Il silenzio è durato due gallerie."],
  },
  scherza: {
    good: ["Ha riso così forte che si è girata mezza carrozza.", "Da lì in poi, ogni annuncio dell'altoparlante è stato una battuta vostra.", "Avete dato un nome a tutti quelli seduti in fondo."],
    so: ["Ha sorriso per educazione. È già qualcosa.", "La battuta era buona. Il momento meno."],
    bad: ["Non era una cosa su cui scherzare. L'hai capito un attimo dopo.", "Ha guardato fuori dal finestrino. A lungo."],
  },
  sodo: {
    good: ["Due frasi a testa. Vi siete detti più voi di tutta la carrozza.", "«Finalmente qualcuno che non gira intorno alle cose.»", "Avete parlato di prezzi, orari e uscite di sicurezza. Una bella conversazione."],
    so: ["Risposte precise a domande precise.", "Ha annuito. Hai annuito."],
    bad: ["«Ma ci conosciamo?» No, e adesso è chiaro a tutti e due.", "Troppa fretta. Ha ripreso a leggere la stessa pagina."],
  },
  complimento: {
    good: ["Ha fatto finta di niente per un minuto intero. Poi ha detto grazie.", "Era una cosa vera, detta al momento giusto.", "«Lo sai che non me lo diceva nessuno da anni?»"],
    so: ["Ha ringraziato e ha cambiato discorso.", "Il complimento è rimasto appeso lì, come un cappotto."],
    bad: ["«Che cosa vuoi?» Una domanda legittima.", "Ha spostato la borsa dall'altra parte."],
  },
  racconta: {
    good: ["Hai raccontato una cosa piccola e vera. In cambio ne è arrivata una grande.", "«Anche a me!» E da lì non vi siete più fermati.", "Hai detto quasi tutto. Il quasi l'ha capito da sé."],
    so: ["Ha ascoltato, con un occhio al panorama.", "«Ah», ha detto. Poi: «Ah» di nuovo."],
    bad: ["Dopo il terzo aneddoto ha tirato fuori i tappi per le orecchie.", "Hai parlato solo tu. Se ne sono accorti anche i sedili."],
  },
};
/** Che cosa ti lascia chi si è trovato bene con te, secondo il mestiere. */
export const TRUSTED: Record<string, { text: string; eff: TEff }> = {
  linea: { text: "Prima di salutarti ti spiega come far passare una linea da dove nessuno guarda.", eff: { line: 40 } },
  chiavi: { text: "Ti dice una cosa che al lavoro non dovrebbe dire.", eff: { secret: true } },
  occhio: { text: "«Se fossi in te, per un paio di giorni terrei la testa bassa.» E ti spiega come.", eff: { heat: -4 } },
  stampa: { text: "Conosce chi scrive, e chi scrive adesso conosce te.", eff: { fame: 1, xp: 5 } },
  voce: { text: "Ti presenta mezza carrozza.", eff: { meet: true, xp: 4 } },
  merce: { text: "Ti lascia in mano qualcosa che era di troppo in valigia.", eff: { part: true } },
};
export const TREAT = ["Un caffè del carrello, tiepido. Il gesto però era caldo.", "Hai offerto tu. Ha messo via il portafoglio con sollievo.", "Due bicchieri di carta che si toccano senza rumore.", "Biscotti divisi in parti uguali. Uno è caduto: l'avete diviso lo stesso."];

// ------------------------------------------------------------------ quello che capita
const T: Kind[] = ["treno"];
const N: Kind[] = ["nave"];
const A: Kind[] = ["aereo"];
const TN: Kind[] = ["treno", "nave"];
const ALL: Kind[] = ["treno", "nave", "aereo"];
export const SCENES: Scene[] = [
  // ---- in treno
  { id: "panino", on: T, w: 3, who: true, text: "Passa il carrello. Il panino ha la stessa età della carrozza.", opts: [
    { id: "due", label: "Comprane due, uno per {p}", cost: 30, eff: { trust: 6 }, says: "Non era buono, ma era in due." },
    { id: "caffe", label: "Solo un caffè", cost: 5, eff: { xp: 5 }, says: "Bollente all'andata, gelido al secondo sorso." },
    { id: "no", label: "Lascialo passare", eff: {}, says: "Il carrello cigola fino in fondo, e torna indietro ancora pieno." },
  ] },
  { id: "spiffero", on: T, w: 2, text: "Il finestrino non si chiude e fuori non è stagione.", opts: [
    { id: "tessera", label: "Incastra una tessera nella guida", eff: { others: 2, xp: 8 }, says: "Silenzio. Tutta la carrozza ti guarda come si guarda chi ha riparato il mondo." },
    { id: "posto", label: "Cambia posto", eff: { meet: true }, says: "Il posto nuovo ha una molla rotta e una compagnia migliore." },
  ] },
  { id: "ticchetta", on: T, w: 3, text: "Sopra la tua testa c'è una valigia senza nome. Ticchetta.", opts: [
    { id: "apri", label: "Aprila", eff: { xp: 15, secret: true }, says: "Una sveglia, e sotto la sveglia un'agenda.", risk: 0.3, bad: { heat: 3 }, badly: "Era una sveglia. E alle tue spalle c'era chi l'aveva persa." },
    { id: "avvisa", label: "Avvisa il capotreno", eff: { fame: 1, xp: 5 }, says: "Era una sveglia. Ti hanno ringraziato lo stesso, ad alta voce." },
    { id: "via", label: "Vai a sederti lontano", eff: { xp: 3 }, says: "Da tre carrozze di distanza non ticchettava più niente." },
  ] },
  { id: "scacchi", on: TN, w: 3, who: true, text: "{p} ha una scacchiera da viaggio con le calamite, e cerca qualcuno.", opts: [
    { id: "vinci", label: "Gioca per vincere", eff: { trust: 4, xp: 15 }, says: "Matto in ventidue mosse, sopra uno scambio.", risk: 0.5, bad: { trust: 7, xp: 5 }, badly: "Hai perso in quindici mosse, e hai fatto contenta una persona." },
    { id: "perdi", label: "Lascia vincere", eff: { trust: 4 }, says: "Se n'è accorto anche l'alfiere. Nessuno ha detto niente." },
    { id: "no", label: "Adesso no", eff: { trust: -1 }, says: "Ha giocato contro il finestrino." },
  ] },
  { id: "spazio", on: ALL, w: 2, text: "Una voce di sei anni ti chiede se il computer serve a parlare con lo spazio.", opts: [
    { id: "si", label: "«Sì, ma risponde poco»", eff: { others: 2, xp: 4 }, says: "Ha salutato lo spazio per tutto il resto del viaggio." },
    { id: "modem", label: "Fai sentire il rumore del modem", eff: { xp: 10 }, says: "«È una lingua?» Sì. «E che cosa dice?» Pronto." },
  ] },
  { id: "galleria", on: T, w: 3, fit: (c) => ["alpi", "colline", "costa", "taiga"].includes(c.land), text: "Galleria. Le luci non si accendono. Nel buio qualcuno ti mette un biglietto in mano.", opts: [
    { id: "leggi", label: "Leggilo alla luce dell'orologio", eff: { secret: true }, says: "Una riga sola, scritta in stampatello." },
    { id: "taschino", label: "Infilalo nella tasca di un altro", eff: { heat: -2 }, says: "Quando torna la luce, qualcun altro ha un'aria preoccupata." },
    { id: "prendi", label: "Afferra il polso", eff: { meet: true, xp: 5 }, says: "«Scusi, cercavo la mia mano.» Poi vi siete presentati." },
  ] },
  { id: "freno", on: T, w: 2, text: "Qualcuno ha tirato il freno d'emergenza. Siete fermi in mezzo a niente.", opts: [
    { id: "scendi", label: "Scendi a vedere", eff: { xp: 10, late: 25 }, says: "Era una maniglia scambiata per un appendiabiti. Fuori, però, si sentivano i grilli." },
    { id: "aiuta", label: "Aiuta a farlo ripartire", eff: { fame: 1, xp: 8 }, says: "Una leva, due imprecazioni, e si va." },
    { id: "resta", label: "Resta al tuo posto", eff: { late: 40 }, says: "Tre annunci diversi hanno dato tre spiegazioni diverse." },
  ] },
  { id: "russa", on: TN, w: 3, fit: (c) => c.night, text: "Nella cuccetta di sopra qualcuno russa in due lingue.", opts: [
    { id: "tappi", label: "Compra dei tappi per le orecchie", cost: 10, eff: { heat: -2 }, says: "Hai dormito davvero, per la prima volta da settimane." },
    { id: "conta", label: "Resta in ascolto e impara qualcosa", eff: { xp: 8 }, says: "Nel sonno ha detto un nome, un numero e «no, il blu»." },
  ] },
  { id: "chitarra", on: TN, w: 3, who: true, text: "{p} ha una chitarra e ancora molta strada davanti.", opts: [
    { id: "canta", label: "Canta anche tu", eff: { others: 3, trust: 3 }, says: "Al ritornello c'era già tutta la carrozza.", risk: 0.35, bad: { others: -1, trust: 2 }, badly: "La tua voce ha trovato una nota che non esisteva. Nessuno l'ha rimessa via." },
    { id: "lenta", label: "Chiedi un pezzo lento", eff: { trust: 5, heat: -1 }, says: "Era quello che suonava per chiudere le serate." },
    { id: "basta", label: "Chiedi silenzio", eff: { trust: -4, xp: 3 }, says: "Silenzio. Il peggiore, quello offeso." },
  ] },
  { id: "cavo", on: T, w: 3, text: "Accanto ai binari corre un cavo telefonico, e tu in borsa hai i morsetti giusti.", opts: [
    { id: "aggancia", label: "Aggancia una derivazione al volo", eff: { line: 60, xp: 5 }, says: "Per un'ora la tua linea passa da qui. Nessuno la cercherà in un campo.", risk: 0.3, bad: { heat: 4 }, badly: "Il cavo era della polizia ferroviaria. Aveva opinioni." },
    { id: "segna", label: "Segna il punto sulla carta", eff: { xp: 10 }, says: "Palo quattrocentododici. Potrebbe servire." },
  ] },
  { id: "mucca", on: T, w: 2, fit: (c) => ["campi", "colline", "steppa", "savana", "risaie", "alpi"].includes(c.land), text: "Una mucca è sui binari e non ha intenzione di spostarsi.", opts: [
    { id: "parla", label: "Scendi a trattare", eff: { xp: 10, others: 2, late: 15 }, says: "Ha accettato le condizioni. Applausi dai finestrini." },
    { id: "panino", label: "Offrile un panino del carrello", cost: 10, eff: { xp: 5 }, says: "Finalmente a qualcuno quel panino è piaciuto." },
    { id: "aspetta", label: "Aspetta", eff: { late: 45 }, says: "Dopo un po' è stata lei a stancarsi." },
  ] },
  { id: "senza-b", on: T, w: 3, who: true, text: "{p} non trova più il biglietto, e chi controlla è a due carrozze da qui.", opts: [
    { id: "paga", label: "Paga tu il biglietto", cost: 45, eff: { trust: 10 }, says: "«Te li ridò.» Poi ha guardato bene chi eri, e ha detto solo grazie." },
    { id: "storia", label: "Inventa una storia per tutti e due", eff: { trust: 8, xp: 8 }, says: "Una storia con un cane, un ombrello e un console. Ha retto.", risk: 0.35, bad: { trust: 4, cr: -60 }, badly: "Al console non ha creduto nessuno. Multa divisa a metà." },
    { id: "fuori", label: "Guarda fuori", eff: { trust: -3 }, says: "Il panorama, all'improvviso, era interessantissimo." },
  ] },
  { id: "tavolo", on: TN, w: 3, who: true, text: "Al ristorante di bordo è rimasto un tavolo solo, e {p} ci sta già.", opts: [
    { id: "offri", label: "Siediti, e offri tu", cost: 60, eff: { trust: 9 }, says: "La minestra ondeggiava, la conversazione no." },
    { id: "dividi", label: "Siediti, e dividete il conto", cost: 30, eff: { trust: 5 }, says: "Metà della cena, metà del conto, una storia intera." },
    { id: "piedi", label: "Mangia in piedi", cost: 10, eff: { xp: 4 }, says: "Un tramezzino contro il finestrino, con vista." },
  ] },
  { id: "frequenza", on: TN, w: 3, text: "Da uno scompartimento arriva una radio sulla frequenza sbagliata: quella della polizia.", opts: [
    { id: "ascolta", label: "Fermati ad ascoltare", eff: { heat: -4 }, says: "Adesso sai dove stasera non conviene passare." },
    { id: "registra", label: "Registra tutto", eff: { secret: true }, says: "Fra un codice e l'altro, un indirizzo.", risk: 0.3, bad: { heat: 3 }, badly: "Il registratore ha fatto clic. Anche la porta, subito dopo." },
  ] },
  { id: "neve", on: T, w: 6, fit: (c) => c.sky === "neve" || c.land === "ghiaccio", text: "Neve sui binari. Si va a passo d'uomo, e l'uomo ha freddo.", opts: [
    { id: "spala", label: "Spala con gli altri", eff: { others: 3, xp: 8 }, says: "Venti minuti di pala e vi conoscete tutti per nome." },
    { id: "te", label: "Tè bollente per tutti", cost: 40, eff: { others: 4, late: 20 }, says: "I vetri si sono appannati. Qualcuno ci ha disegnato una casa." },
    { id: "coperta", label: "Coperta fin sul naso", eff: { heat: -1, late: 30 }, says: "Da sotto la coperta il mondo sembrava risolto." },
  ] },
  { id: "samovar", on: T, w: 6, fit: (c) => c.style === "russo", text: "In fondo alla carrozza c'è il samovar, e accanto al samovar chi comanda davvero sul treno.", opts: [
    { id: "te", label: "Un tè, e due chiacchiere", cost: 5, eff: { heat: -3, xp: 4 }, says: "«Se passa qualcuno a chiedere, io qui non ho visto nessuno.»" },
    { id: "chi", label: "Chiedi chi altro c'è a bordo", eff: { meet: true }, says: "Sa tutto di tutti, scompartimento per scompartimento." },
  ] },
  { id: "difronte", on: T, w: 2, text: "Il treno si ferma accanto a un altro treno. Dal finestrino di fronte qualcuno ti guarda.", opts: [
    { id: "vetro", label: "Scrivi un numero sul vetro", eff: { meet: true, xp: 4 }, says: "Ha avuto il tempo di copiarlo tutto. O quasi." },
    { id: "saluta", label: "Saluta", eff: { xp: 5 }, says: "Ha salutato. Poi uno dei due treni si è mosso, e non si capiva quale." },
    { id: "tendina", label: "Tira la tendina", eff: { heat: -2 }, says: "Meglio non lasciare facce in giro." },
  ] },
  { id: "nastro", on: ALL, w: 2, text: "Sotto il tuo sedile c'è una scatola fissata con il nastro. Non è tua.", opts: [
    { id: "prendi", label: "Staccala", eff: { part: true }, says: "Chi l'ha messa lì la cercherà sotto il sedile sbagliato.", risk: 0.4, bad: { heat: 4 }, badly: "Sotto la scatola c'era un filo, e in fondo al filo qualcuno." },
    { id: "lascia", label: "Lasciala dov'è", eff: { xp: 3 }, says: "Alla fermata dopo si è seduta una persona che continuava a guardare per terra." },
  ] },
  { id: "quadro", on: TN, w: 2, text: "Il quadro elettrico frigge, e le luci vanno e vengono.", opts: [
    { id: "ripara", label: "Rimettilo a posto", eff: { xp: 15, fame: 1 }, says: "Un ponticello, una forcina, e luce.", risk: 0.25, bad: { xp: 5, others: -1 }, badly: "Adesso è buio del tutto. Per fortuna al buio nessuno sa chi è stato." },
    { id: "chiama", label: "Chiama qualcuno", eff: { late: 20, xp: 3 }, says: "È arrivata una persona con una torcia, ha guardato, ha detto «eh»." },
  ] },
  { id: "alba", on: ALL, w: 6, who: true, fit: (c) => c.hour >= 5 && c.hour < 7.5, text: "Fuori il cielo diventa rosa, e a bordo nessuno parla.", opts: [
    { id: "guarda", label: "Guarda e basta", eff: { heat: -2, xp: 3 }, says: "Per dieci minuti non è successo niente. Era quello il bello." },
    { id: "sveglia", label: "Sveglia {p}", eff: { trust: 5 }, says: "«Ma che ore…» Poi ha visto fuori, e non ha finito la frase.", risk: 0.2, bad: { trust: -3 }, badly: "«Spero che stia bruciando qualcosa.» Non bruciava niente." },
  ] },
  // ---- per mare
  { id: "onda", on: N, w: 4, who: true, text: "Il mare si alza. Anche la zuppa.", opts: [
    { id: "ponte", label: "Sali sul ponte e guarda l'orizzonte", eff: { heat: -1, xp: 5 }, says: "L'orizzonte sta fermo. È il suo mestiere." },
    { id: "limone", label: "Porta un limone a {p}", cost: 5, eff: { trust: 7 }, says: "Certe amicizie cominciano con un limone e un secchio." },
    { id: "sdraiati", label: "Sdraiati e respira", eff: { xp: 2 }, says: "Il soffitto si muoveva poco, a confronto del resto." },
  ] },
  { id: "morse", on: N, w: 3, text: "In cabina radio manca qualcuno, e sta arrivando un messaggio in Morse.", opts: [
    { id: "ricevi", label: "Ricevilo tu", eff: { xp: 18, fame: 1 }, says: "Punto, linea, punto. Era un compleanno, da una nave a un'altra.", risk: 0.35, bad: { xp: 6 }, badly: "Hai scritto «cavolo» al posto di «capitano». Il capitano non ha gradito." },
    { id: "gira", label: "Gira la manopola e ascolta altro", eff: { secret: true }, says: "Fra due stazioni di musica, una voce che legge numeri." },
  ] },
  { id: "scialuppa", on: N, w: 3, text: "Sotto il telo di una scialuppa c'è qualcuno che trattiene il fiato.", opts: [
    { id: "cibo", label: "Porta da mangiare, senza dire niente", cost: 15, eff: { meet: true, xp: 5 }, says: "Il piatto è tornato vuoto, con un biglietto sotto." },
    { id: "plancia", label: "Dillo in plancia", eff: { fame: 1, others: -2 }, says: "Hai fatto il tuo dovere. A cena il tavolo era grandissimo." },
    { id: "niente", label: "Non hai visto niente", eff: { heat: -1 }, says: "Il telo si è mosso appena, come per dire grazie." },
  ] },
  { id: "carte", on: TN, w: 3, who: true, text: "Si gioca a carte, e il mazzo ha cinque assi.", opts: [
    { id: "gioca", label: "Gioca lo stesso", cost: 60, eff: { cr: 190 }, says: "Il quinto asso stavolta era tuo.", risk: 0.55, bad: { xp: 8 }, badly: "I cinque assi li aveva tutti la stessa persona." },
    { id: "nota", label: "Fallo notare a {p}, sottovoce", eff: { trust: 6 }, says: "Ha lasciato il tavolo un attimo prima della mano peggiore." },
    { id: "guarda", label: "Guarda come fanno", eff: { xp: 10 }, says: "Il trucco è nel pollice. Adesso lo sai anche tu." },
  ] },
  { id: "sottomarino", on: N, w: 3, fit: (c) => c.land !== "fiume", text: "La nave passa sopra un cavo sottomarino. Lo dice la carta, e lo dice il tuo apparecchio.", opts: [
    { id: "ascolta", label: "Cala una sonda", eff: { line: 60, xp: 8 }, says: "Trentamila telefonate a quattromila metri. La tua linea adesso è una di quelle.", risk: 0.25, bad: { cr: -50 }, badly: "La sonda è rimasta giù. Ha trovato di meglio." },
    { id: "coordinate", label: "Segna le coordinate", eff: { secret: true }, says: "Due numeri con la virgola. C'è chi pagherebbe per la virgola." },
  ] },
  { id: "pantofole", on: N, w: 3, who: true, text: "Hanno dato la tua cabina anche a {p}, che ha già messo le pantofole.", opts: [
    { id: "dividi", label: "Dividete la cabina", eff: { trust: 8 }, says: "Una cuccetta a testa e una regola: chi si sveglia prima porta il caffè." },
    { id: "coperta", label: "Dormi in coperta", eff: { heat: -3 }, says: "Una sdraio, una coperta di lana, e nessuno che sappia dove sei." },
    { id: "protesta", label: "Vai a protestare", eff: { cr: 50, trust: -2 }, says: "Cinquanta crediti di rimborso e una cabina accanto alla caldaia." },
  ] },
  { id: "macchine", on: N, w: 3, text: "Dalla sala macchine arriva un colpo ogni tre secondi. Prima era ogni cinque.", opts: [
    { id: "scendi", label: "Scendi a dare una mano", eff: { xp: 15 }, says: "Grasso fino ai gomiti, e un bullone che adesso porta il tuo nome." },
    { id: "scommetti", label: "Scommetti sull'ora d'arrivo", cost: 30, eff: { cr: 85 }, says: "Hai contato i colpi. Gli altri contavano le stelle.", risk: 0.5, bad: {}, badly: "Ha vinto chi aveva scommesso sul mai." },
  ] },
  { id: "batterista", on: N, w: 3, fit: (c) => c.style === "liner" || c.style === "traghetto", text: "All'orchestra di bordo manca chi sta alla batteria.", opts: [
    { id: "suona", label: "Siediti alla batteria", eff: { others: 4, fame: 1 }, says: "Hai tenuto il tempo per un'ora. Una coppia ha ballato anche nelle pause.", risk: 0.45, bad: { others: -1, xp: 6 }, badly: "Il valzer è finito in cinque quarti. Qualcuno è caduto." },
    { id: "valzer", label: "Chiedi un valzer", eff: { heat: -1, xp: 4 }, says: "Senza batteria era più bello." },
  ] },
  { id: "bottiglia", on: N, w: 3, text: "Una bottiglia con un foglio dentro picchia contro lo scafo.", opts: [
    { id: "pesca", label: "Pescala", eff: { secret: true, xp: 5 }, says: "Scrittura fitta, data di vent'anni fa, un indirizzo che esiste ancora." },
    { id: "rispondi", label: "Leggi, rispondi, ributtala", eff: { xp: 12 }, says: "Hai aggiunto una riga. Fra vent'anni qualcuno ne aggiungerà un'altra." },
  ] },
  { id: "container", on: N, w: 6, fit: (c) => c.style === "cargo", text: "Un container è aperto di una spanna. Dentro c'è luce.", opts: [
    { id: "entra", label: "Infilati dentro", eff: { part: true, xp: 5 }, says: "Banchi di prova, alimentatori, e nessuno di turno.", risk: 0.35, bad: { heat: 4 }, badly: "Dentro c'era una riunione. Ti hanno chiesto di verbalizzare e poi di andartene." },
    { id: "chiudi", label: "Chiudilo bene", eff: { xp: 5, heat: -1 }, says: "Qualcuno, da dentro, ha detto grazie." },
  ] },
  { id: "nebbia", on: N, w: 6, fit: (c) => c.sky === "nebbia", text: "Nebbia. La sirena suona ogni minuto, e qualcosa risponde.", opts: [
    { id: "conta", label: "Conta i secondi fra una e l'altra", eff: { xp: 12 }, says: "Undici, dieci, otto. Poi di nuovo undici. Vi siete evitati." },
    { id: "campana", label: "Vai a suonare la campana", eff: { fame: 1, xp: 4 }, says: "Dalla nebbia è arrivato un altro scampanio. Sembrava una conversazione." },
  ] },
  { id: "stelle", on: N, w: 5, who: true, fit: (c) => c.night && ["sereno", "vento", "afa"].includes(c.sky), text: "Luci spente sul ponte. {p} sa i nomi delle stelle.", opts: [
    { id: "ascolta", label: "Fatteli dire tutti", eff: { trust: 7, xp: 5 }, says: "Quella rossa era un pianeta. Quella che si muoveva, un satellite." },
    { id: "inventa", label: "Inventatene di nuovi", eff: { trust: 6 }, says: "Da stasera c'è una costellazione che si chiama Occupato." },
  ] },
  { id: "amaca", on: N, w: 6, who: true, fit: (c) => c.style === "battello", text: "Le amache sono così vicine che si dorme con il gomito di {p} nella schiena.", opts: [
    { id: "dormi", label: "Dormi lo stesso", eff: { heat: -2, trust: 2 }, says: "Il fiume dondolava tutti nello stesso verso." },
    { id: "scambia", label: "Offri il posto vicino alla ringhiera", eff: { trust: 7 }, says: "Lì arriva l'aria. In cambio è arrivato mezzo ananas." },
  ] },
  { id: "secca", on: N, w: 6, fit: (c) => c.style === "battello", text: "Il battello si è seduto su un banco di sabbia. Tocca spingere.", opts: [
    { id: "spingi", label: "Scendi a spingere", eff: { others: 3, xp: 8, late: 10 }, says: "Acqua alla cintura, quaranta persone, un solo «oh issa»." },
    { id: "aspetta", label: "Aspetta che salga l'acqua", eff: { late: 50, xp: 2 }, says: "L'acqua è salita. Con calma." },
  ] },
  // ---- per aria
  { id: "carrello", on: A, w: 4, who: true, text: "Turbolenza. Il carrello delle bibite parte da solo.", opts: [
    { id: "ferma", label: "Fermalo con un piede", eff: { fame: 1, xp: 5 }, says: "Applauso, e una bibita gratis già ben agitata." },
    { id: "mano", label: "Tieni la mano a {p}", eff: { trust: 7 }, says: "Quando è finita ve ne siete accorti tutti e due. Nessuno ha detto niente." },
    { id: "cintura", label: "Stringi la cintura", eff: { xp: 2 }, says: "Il carrello ha visitato tutte le file, compresa la tua." },
  ] },
  { id: "schienale", on: A, w: 4, text: "Nello schienale davanti c'è un telefono che parla con terra. Costa una follia.", opts: [
    { id: "bbs", label: "Chiama una BBS", cost: 60, eff: { line: 45, xp: 5 }, says: "Il primo collegamento da undicimila metri. La linea sembrava un acquario." },
    { id: "smonta", label: "Smonta il pannello", eff: { part: true }, says: "Quattro viti, e il telefono adesso viaggia in borsa.", risk: 0.4, bad: { heat: 5 }, badly: "Quinta vite, sesta vite, una mano sulla tua spalla." },
    { id: "niente", label: "Lascia stare", eff: {}, says: "Ha squillato lo stesso. Avevano sbagliato aereo." },
  ] },
  { id: "pilotaggio", on: A, w: 3, text: "La porta della cabina di pilotaggio è aperta, e nessuno sembra farci caso.", opts: [
    { id: "affaccia", label: "Affacciati e saluta", eff: { xp: 10 }, says: "Trecento luci, due caffè, e il mondo tutto davanti." },
    { id: "foglio", label: "Leggi le frequenze sul foglio", eff: { secret: true }, says: "Tre numeri, imparati a memoria in un colpo d'occhio.", risk: 0.35, bad: { heat: 4 }, badly: "«Serve qualcosa?» Detto con molta calma, e con la porta che si chiudeva." },
  ] },
  { id: "fusi", on: A, w: 3, who: true, text: "{p} non sa più che giorno è.", opts: [
    { id: "conta", label: "Fate insieme il conto dei fusi", eff: { trust: 5, xp: 5 }, says: "Risultato: è ieri, ma dopo cena." },
    { id: "inventa", label: "Inventa un giorno", eff: { trust: 4 }, says: "Oggi è il ventidue e mezzo. Vi è sembrato giusto a tutti e due." },
  ] },
  { id: "film", on: A, w: 3, who: true, text: "Il film di bordo è doppiato in una lingua che non esiste.", opts: [
    { id: "doppia", label: "Inventate i dialoghi, tu e {p}", eff: { trust: 7 }, says: "Nella vostra versione l'ispettore era innocente e il cane parlava." },
    { id: "guarda", label: "Guardalo fino in fondo", eff: { xp: 6 }, says: "Alla fine una parola l'hai capita. Era «fine»." },
  ] },
  { id: "pasto", on: A, w: 3, who: true, text: "«Pollo o pasta?» La pasta è finita. Anche il pollo.", opts: [
    { id: "cracker", label: "Dividi i cracker con {p}", eff: { trust: 5 }, says: "Tre a testa, e uno di riserva per l'atterraggio." },
    { id: "vassoio", label: "Compra un vassoio della prima", cost: 45, eff: { heat: -1, xp: 8 }, says: "Posate vere. Per mezz'ora ti hanno dato del lei anche i cuscini." },
  ] },
  { id: "posto", on: ["aereo", "treno"], w: 3, who: true, text: "{p} ti chiede se puoi cedere il posto al finestrino.", opts: [
    { id: "cedi", label: "Cedilo", eff: { trust: 7 }, says: "Per il resto del viaggio ti ha raccontato quello che vedeva." },
    { id: "turni", label: "Fate a turno", eff: { trust: 4, xp: 4 }, says: "Mezz'ora a testa, con l'orologio in mano. Giustizia." },
    { id: "tieni", label: "Tienilo", eff: { trust: -2, xp: 2 }, says: "Panorama bellissimo. Silenzio lunghissimo." },
  ] },
  { id: "floppy", on: ["aereo", "treno"], w: 3, who: true, text: "Dal vano bagagli cade una borsa piena di floppy senza etichetta. È di {p}.", opts: [
    { id: "raccogli", label: "Aiuta a raccoglierli", eff: { trust: 6 }, says: "Quarantuno. Ne mancava uno, l'hai trovato tu sotto il sedile." },
    { id: "tieni", label: "Tienine uno", eff: { part: true }, says: "Quaranta e quarantuno si somigliano.", risk: 0.4, bad: { trust: -9 }, badly: "Li ha contati. Due volte. Poi ha guardato te." },
  ] },
  { id: "attesa", on: A, w: 5, fit: (c) => ["nebbia", "temporale", "neve"].includes(c.sky), text: "Tempo brutto all'arrivo: si gira in tondo aspettando il permesso.", opts: [
    { id: "carte", label: "Fai i conti del carburante", eff: { xp: 10, late: 20 }, says: "Basta. Avanza anche per avere paura con calma." },
    { id: "calma", label: "Racconta qualcosa a chi trema", eff: { others: 3, late: 20 }, says: "Alla terza storia, all'atterraggio non pensava più nessuno." },
  ] },
  // ---- dovunque
  { id: "giornale", on: ALL, w: 2, text: "Sul sedile hanno lasciato un giornale. A pagina nove parlano quasi di te.", opts: [
    { id: "ritaglia", label: "Ritaglia l'articolo", eff: { fame: 1, xp: 2 }, says: "Il nome è sbagliato di una lettera. Va bene così." },
    { id: "butta", label: "Fai sparire pagina nove", eff: { heat: -3 }, says: "Chi l'ha trovato dopo di te ha letto solo l'oroscopo." },
    { id: "cruciverba", label: "Fai il cruciverba", eff: { xp: 7 }, says: "Tutto tranne il dodici verticale." },
  ] },
  { id: "cruciverba", on: ALL, w: 3, who: true, text: "{p} è al cruciverba: sette lettere, «entra senza bussare».", opts: [
    { id: "intruso", label: "«Intruso»", eff: { trust: 5, xp: 5 }, says: "Ci stava. Ti ha guardato un secondo di più." },
    { id: "parente", label: "«Parente»", eff: { trust: 5 }, says: "Ha riso, e l'ha scritto a penna." },
  ] },
  { id: "foto", on: ALL, w: 2, text: "Ti chiedono di scattare una foto di gruppo.", opts: [
    { id: "scatta", label: "Scatta", eff: { others: 2, xp: 2 }, says: "«Un'altra, ho chiuso gli occhi.» Undici volte." },
    { id: "sfondo", label: "Scatta, e inquadra bene lo sfondo", eff: { secret: true }, says: "In fondo alla foto c'era una persona che non voleva esserci.", risk: 0.3, bad: { others: -2, heat: 1 }, badly: "Lo sfondo si è alzato ed è venuto a chiedere il rullino." },
  ] },
  { id: "sogno", on: ALL, w: 2, text: "Ti si chiudono gli occhi. Sogni un numero di telefono, preciso.", opts: [
    { id: "scrivi", label: "Scrivilo subito", eff: { secret: true }, says: "L'hai composto. Ha risposto qualcuno." },
    { id: "dormi", label: "Continua a dormire", eff: { heat: -2, xp: 2 }, says: "Nel sogno era occupato." },
  ] },
  { id: "riflesso", on: ALL, w: 3, text: "Due file più in là qualcuno scrive su un portatile uguale al tuo.", opts: [
    { id: "saluta", label: "Vai a presentarti", eff: { meet: true, xp: 5 }, says: "Stesso portatile, stesso tasto rotto. Destino." },
    { id: "vetro", label: "Leggi lo schermo riflesso nel vetro", eff: { secret: true }, says: "Al contrario, ma leggibile.", risk: 0.3, bad: { heat: 2 }, badly: "Anche il tuo schermo si rifletteva, nello stesso vetro." },
  ] },
  { id: "pacemaker", on: ALL, w: 2, who: true, text: "«C'è qualcuno che se ne intende di pacemaker?» {p} ha una mano sul petto e l'altra sul manuale.", opts: [
    { id: "aiuta", label: "«Se ha un menu, sì»", eff: { trust: 12, fame: 1, xp: 12 }, says: "Era l'ora legale. Adesso il cuore segna l'ora giusta.", risk: 0.2, bad: { trust: 5, xp: 4 }, badly: "Per un minuto ha battuto a tempo di samba. Poi si è sistemato da sé." },
    { id: "cerca", label: "Cerca aiuto fra gli altri", eff: { trust: 5, others: 1 }, says: "Tre fisioterapisti e un veterinario. È andata bene con il veterinario." },
  ] },
  { id: "gemelle", on: ALL, w: 2, who: true, text: "La tua valigia e quella di {p} sono identiche.", opts: [
    { id: "etichetta", label: "Mettete un nastro alla tua", eff: { trust: 4, xp: 3 }, says: "Rosso per te, niente per l'altra. Problema risolto per sempre." },
    { id: "scambia", label: "Sbaglia valigia", eff: { part: true }, says: "Dentro, sotto le camicie, un attrezzo che ti mancava.", risk: 0.45, bad: { trust: -8, heat: 1 }, badly: "«Quella è la mia.» Detto prima ancora che tu la toccassi." },
  ] },
  { id: "litigio", on: ALL, w: 2, text: "Due persone litigano per un posto numerato. Il posto è il tuo.", opts: [
    { id: "cedi", label: "Cedilo a tutte e due", eff: { others: 3 }, says: "Si sono sedute strette, senza parlarsi. Poi hanno parlato fino all'arrivo." },
    { id: "numeri", label: "Controlla tutti i biglietti", eff: { xp: 8 }, says: "Una era al posto giusto il giorno sbagliato." },
  ] },
  { id: "batteria", on: ALL, w: 3, who: true, text: "{p} ha il portatile scarico, e tu una batteria di riserva.", opts: [
    { id: "presta", label: "Prestala", eff: { trust: 7 }, says: "Te l'ha ridata carica a metà e con un adesivo nuovo." },
    { id: "affitta", label: "Affittala", eff: { cr: 40, trust: -1 }, says: "Quaranta crediti. Gli affari sono affari, anche a questa velocità." },
  ] },
  { id: "borsa", on: ALL, w: 2, text: "Un gatto dorme nella tua borsa. Alla partenza non c'era.", opts: [
    { id: "lascia", label: "Lascialo dormire", eff: { heat: -2, xp: 4 }, says: "Ha fatto le fusa a tempo con il motore." },
    { id: "padrone", label: "Cerca di chi è", eff: { meet: true }, says: "Era di qualcuno tre posti più in là, che non si era ancora accorto di niente." },
  ] },
  { id: "lettera", on: ALL, w: 3, who: true, text: "{p} scrive una lettera, e non sa come finirla.", opts: [
    { id: "presto", label: "«A presto»", eff: { trust: 5 }, says: "Semplice. L'ha scritto, e ha chiuso la busta." },
    { id: "vieni", label: "«Vieni»", eff: { trust: 9 }, says: "Ha guardato la parola a lungo. Poi l'ha sottolineata.", risk: 0.3, bad: { trust: 2 }, badly: "L'ha scritta, cancellata, riscritta, cancellata. Finirà con «Cordiali saluti»." },
  ] },
  { id: "contrario", on: ALL, w: 5, fit: (c) => c.heat >= 25, text: "Qualcuno ti osserva da dietro un giornale. Lo tiene al contrario.", opts: [
    { id: "posto", label: "Cambia posto due volte", eff: { heat: -4 }, says: "Alla seconda si è alzato anche il giornale, e ha sbagliato carrozza.", risk: 0.3, bad: { heat: 3 }, badly: "Alla terza volta che vi siete incrociati ha salutato." },
    { id: "siediti", label: "Siediti accanto", eff: { xp: 12 }, says: "«Bella giornata.» «Bellissima.» Ha voltato pagina, sempre al contrario." },
    { id: "caffe", label: "Offri un caffè", cost: 10, eff: { heat: -2 }, says: "Il caffè è caduto sugli appunti. Che peccato." },
  ] },
  { id: "compleanno", on: ALL, w: 2, who: true, text: "È il compleanno di {p}, e a bordo non lo sa nessuno.", opts: [
    { id: "coro", label: "Dillo a tutti", eff: { trust: 6, others: 2 }, says: "Un coro stonato in otto lingue. Alla fine ha cantato anche l'altoparlante." },
    { id: "dolce", label: "Un dolce, con un fiammifero acceso", cost: 15, eff: { trust: 9 }, says: "Ha chiuso gli occhi, ha soffiato, e non ha voluto dire che cosa." },
  ] },
  { id: "souvenir", on: ALL, w: 2, text: "Una persona anziana vende oggetti da una valigia aperta. Uno sembra fatto apposta per qualcuno che conosci.", opts: [
    { id: "compra", label: "Compralo", cost: 25, eff: { souvenir: true }, says: "L'ha incartato in una pagina di orario ferroviario." },
    { id: "chiedi", label: "Chiedi da dove vengono", eff: { xp: 8 }, says: "Ogni oggetto, un porto. Ogni porto, un guaio." },
  ] },
];

/** Alle fermate intermedie si scende un momento. */
export const STOPS: Scene[] = [
  { id: "banchina", on: TN, w: 5, text: "Fermata a {c}. Mezzo minuto di sosta, e una banchina piena di gente.", opts: [
    { id: "chiosco", label: "Corri al chiosco", cost: 25, eff: { souvenir: true }, says: "Hai preso la prima cosa vicino alla cassa. A qualcuno piacerà." },
    { id: "cabina", label: "Telefona da una cabina", cost: 5, eff: { line: 30 }, says: "Uno squillo, un codice, e per mezz'ora la tua linea parte da {c}." },
    { id: "aria", label: "Prendi una boccata d'aria", eff: { heat: -1, xp: 3 }, says: "Sapeva di freni e di caffè." },
  ] },
  { id: "salita", on: TN, w: 4, text: "Fermata a {c}. C'è chi sale con troppe valigie.", opts: [
    { id: "aiuta", label: "Aiuta a caricarle", eff: { meet: true, xp: 4 }, says: "Sei valigie, di cui una piena di sassi. Collezionista." },
    { id: "bacheca", label: "Leggi la bacheca della stazione", eff: { secret: true }, says: "Fra un gatto perso e una stanza in affitto, qualcosa di più utile.", risk: 0.25, bad: { xp: 4 }, badly: "Solo gatti persi. Tantissimi." },
    { id: "posto", label: "Tieni il posto", eff: { xp: 2 }, says: "Una borsa sul sedile, uno sguardo fermo. Funziona sempre." },
  ] },
  { id: "venditori", on: TN, w: 4, who: true, text: "Fermata a {c}. Dal finestrino vendono qualcosa di fritto.", opts: [
    { id: "due", label: "Due porzioni, una per {p}", cost: 15, eff: { trust: 6 }, says: "Nessuno dei due ha capito che cos'era. Era buonissimo." },
    { id: "ricetta", label: "Chiedi la ricetta", eff: { xp: 8 }, says: "La risposta è durata più della sosta. Manca l'ultimo ingrediente." },
  ] },
];

// ------------------------------------------------------------------ i controlli
/** Le scelte e i rischi li calcola il server: qui ci sono le parole. */
export const CHECKS = {
  biglietti: { text: ["«Biglietti, prego.» La voce è in fondo alla carrozza, e tu il biglietto non ce l'hai.", "Una pinza che scatta, una fila dopo l'altra. Fra poco tocca a te, e il biglietto non esiste."] },
  frontiera: { text: ["Frontiera. Salgono in due, con un elenco e nessuna fretta.", "Controllo documenti. Stanno guardando le facce una per una.", "Dogana. Un cane fiuta i bagagli, e a un certo punto fiuta te."] },
  caccia: { text: ["Due persone con gli stessi occhiali scuri camminano piano lungo la carrozza. Cercano qualcuno con la testa pesante.", "Uno scanner a forma di torcia passa sulle nuche dei passeggeri. La tua è piena di roba d'altri."] },
};
export const CHECK_SAYS: Record<string, { ok: string[]; ko: string[] }> = {
  documenti: { ok: ["Ha guardato la foto, te, la foto. «Buon viaggio.»", "Un timbro. Il rumore più bello del mondo."], ko: ["Ha guardato la foto, te, l'elenco. L'elenco ha vinto.", "«Un attimo solo.» Non è stato un attimo solo."] },
  alias: { ok: ["Nome, data di nascita, mestiere: tutto di fila, senza respirare. È quasi una poesia.", "«Buon viaggio», e il nome finto ha un timbro vero in più."], ko: ["«La firma, prego.» E la mano ha scritto quella vera.", "Ti hanno chiesto il segno zodiacale. Non l'avevi mai deciso."] },
  falsi: { ok: ["Per dieci minuti ti chiami in un altro modo. Ti stava anche bene.", "Il timbro falso è venuto meglio di quello vero."], ko: ["Il nome sul passaporto era scritto in due modi diversi.", "La foto si è scollata sul più bello."] },
  bagagli: { ok: ["Fra una custodia di contrabbasso e una bicicletta c'era posto per te.", "Hanno aperto la valigia accanto."], ko: ["Hai starnutito. Polvere di vent'anni.", "La custodia del contrabbasso aveva un contrabbasso dentro."] },
  mancia: { ok: ["Il passaporto è tornato più leggero e nessuno ha contato.", "«Tutto in ordine», ha detto alla sua tasca."], ko: ["«E questa che cos'è?» L'unica persona onesta del turno.", "L'ha presa, l'ha contata, e poi ha chiamato gli altri."] },
  amico: { ok: ["{p} ha detto che viaggiate insieme da stamattina. Con molti particolari.", "«È con me.» Tre parole, dette da {p} senza alzare gli occhi dal libro."], ko: ["{p} ci ha provato. Avete dato due risposte diverse alla stessa domanda.", "{p} arrossisce quando mente. Se ne sono accorti tutti."] },
  bagno: { ok: ["Hai contato fino a trecento, seguendo le crepe del soffitto.", "Ha bussato, ha aspettato, ha proseguito."], ko: ["La serratura segnava «occupato» da troppo tempo.", "Il bagno era fuori servizio. C'era anche scritto."] },
  dormi: { ok: ["Nessuno sveglia chi dorme con la bocca aperta.", "Hai russato appena. Un tocco da maestro."], ko: ["«Dorme con gli occhi strizzati?» No, evidentemente.", "Ti è squillato l'orologio."] },
  carrozza: { ok: ["Loro da una porta, tu dall'altra. Tre volte.", "Hai cambiato giacca, carrozza e andatura."], ko: ["Alla terza carrozza il treno è finito.", "La porta fra le carrozze si apriva solo dall'altra parte."] },
  paga: { ok: ["Prezzo pieno, più il disturbo. Adesso il posto è tuo davvero."], ko: [""] },
};

/** Quello che succede a chi ha troppa roba in testa. */
export const HEAD: Scene[] = [
  { id: "naso", on: ALL, w: 5, fit: (c) => Boolean(c.job?.over), text: "Ti sanguina il naso. L'impianto è pieno oltre il limite, e si sente.", opts: [
    { id: "ghiaccio", label: "Ghiaccio sulla nuca", cost: 10, eff: { leak: 3 }, says: "Il freddo tiene ferma la roba. Quasi tutta." },
    { id: "pastiglia", label: "Una pastiglia senza etichetta", cost: 40, eff: {}, says: "Un sapore di rame, e poi il silenzio. Non si è perso niente.", risk: 0.3, bad: { leak: 16 }, badly: "Per tre minuti hai saputo a memoria un elenco del telefono. Al posto di qualcos'altro." },
    { id: "respira", label: "Respira e conta", eff: { leak: 8 }, says: "Quando hai finito di contare mancavano dei numeri." },
  ] },
  { id: "lingua", on: ALL, w: 3, fit: (c) => Boolean(c.job), text: "Per un attimo sai parlare una lingua che non hai mai studiato. Viene da quello che porti.", opts: [
    { id: "parla", label: "Dilla ad alta voce", eff: { others: 2, leak: 6, xp: 5 }, says: "Qualcuno in fondo ha risposto. A quanto pare era una barzelletta." },
    { id: "ingoia", label: "Mandala giù", eff: { xp: 4 }, says: "Sul palato è rimasto un accento." },
  ] },
  { id: "ricordo", on: ALL, w: 3, fit: (c) => Boolean(c.job), text: "Cerchi il ricordo di un compleanno, e al suo posto trovi una cartella con la password.", opts: [
    { id: "chiudi", label: "Richiudi la cartella", eff: { xp: 6 }, says: "Il compleanno era dietro. C'era la torta, mancavano le facce." },
    { id: "sbircia", label: "Prova ad aprirla", eff: { secret: true, leak: 5 }, says: "Solo la prima riga. Bastava.", risk: 0.35, bad: { leak: 14 }, badly: "La cartella si è difesa. Mal di testa, e un buco dove prima c'era un file." },
  ] },
  { id: "delfino", on: ["nave"], w: 4, fit: (c) => Boolean(c.job), text: "Un delfino nuota accanto alla nave e ti fissa. Sembra sapere esattamente che cosa porti.", opts: [
    { id: "ascolta", label: "Appoggia la fronte alla ringhiera", eff: { leak: -15, xp: 10 }, says: "Tre fischi. Quello che si era spostato è tornato al suo posto." },
    { id: "saluta", label: "Salutalo", eff: { xp: 6, heat: -1 }, says: "Ha fatto un giro su sé stesso, come per dire: so mantenere un segreto." },
  ] },
];

/** Che cosa si porta in testa. {o} è un'organizzazione. */
export const CARGO: { what: string; hot: boolean }[] = [
  { what: "le ricette di una trattoria che ha chiuso", hot: false }, { what: "un romanzo di novecento pagine, senza finale", hot: false }, { what: "le registrazioni di un coro di balene", hot: false },
  { what: "l'archivio fotografico di una famiglia", hot: false }, { what: "la mappa di tutte le cabine telefoniche ancora vive", hot: false }, { what: "vent'anni di partite a scacchi per corrispondenza", hot: false },
  { what: "il progetto di un sintetizzatore a valvole", hot: false }, { what: "una colonna sonora mai pubblicata", hot: false }, { what: "le lettere d'amore di due persone ancora vive", hot: false }, { what: "il catasto di un quartiere demolito", hot: false },
  { what: "la cura per una malattia che costa troppo curare", hot: true }, { what: "il registro contabile vero, non quello pubblicato", hot: true }, { what: "i nomi di chi ha firmato", hot: true }, { what: "le chiavi di un satellite dismesso", hot: true },
  { what: "un'intelligenza artificiale piccola e spaventata", hot: true }, { what: "le telefonate di un ministero", hot: true }, { what: "la prova che un incidente non è stato un incidente", hot: true }, { what: "il prototipo di qualcosa che ufficialmente non esiste", hot: true },
];
/** Il ristorante di bordo, e i bagagli degli altri. */
export const MEAL = ["Un piatto fondo, una candela elettrica, la bottiglia che cammina da sola sul tavolo.", "La minestra arriva in curva, e non se ne versa una goccia. Applausi.", "Il menu ha dodici pagine e due piatti."];
export const HOLD = {
  good: ["Fra una gabbia di galline e un pianoforte, qualcosa che non serviva più a nessuno.", "Un baule senza etichetta, con il lucchetto aperto."],
  none: ["Valigie, sci, una canoa. Niente per te, stavolta.", "Un cane di guardia, legato con uno spago. Avete fatto amicizia, e basta."],
  bad: ["Una torcia in faccia. «Cerca il bagno?» Il bagno era dall'altra parte.", "Hai fatto cadere un trombone. Impossibile spiegarlo."],
};
export const WELCOME = ["{p} ti aspettava al binario, con un cartello scritto male apposta.", "In fondo alla banchina c'è {p}, che finge di essere lì per caso.", "{p} ha portato due caffè. Uno è ancora caldo."];
