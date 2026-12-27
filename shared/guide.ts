// La guida alla prima missione. Non è un copione: ogni passo si deduce dallo stato vero della partita e da quello che
// c'è sullo schermo. Chi sbaglia, viene tracciato, stacca a metà o ricarica la pagina ritrova sempre il passo giusto.
// Il server ricorda solo a che punto è (Agent.guide); il client mostra il passo e illumina il comando da toccare.
import type { GameState, MissionView } from "./types.ts";

export type GuideStage = "job" | "next" | "hunt" | "hunted" | "off";
/** La caccia di prova dei blu: un'intrusione vera di un abitante, lungo HUNT_PATH. */
export type HuntState = { mission: string; opId: string; culprit: string; at: number };
export type GuideState = { stage: GuideStage; mission: string | null; hunt?: HuntState | null };
/** Una tappa della caccia: dove leggere, quale riga conta e quale indirizzo c'è scritto. */
export type HuntStop = { node: string; line: string; ip: string };
/** `done`: il blu ha già rinforzato lui il nodo (che risulti rinforzato non basta: può averlo fatto un altro). */
export type GuideView = { stage: GuideStage; mission: string | null; done: boolean; trail: HuntStop[] | null };

/** Il trace di chi è alla prima missione corre così: il tempo di leggere. */
export const GUIDE_TRACE = 0.35;
/** I nodi delle due prime missioni. */
export const SCHOOL = { red: "halcyon-uni", blue: "lumen-news" } as const;
/** Due relay pubblici, gratis e sempre sulla mappa, da consigliare per il primo rimbalzo. */
export const FIRST_RELAYS = ["r-sable", "r-kiln"];
/** La caccia di prova: il nodo violato, poi i relay da risalire fino al gateway del colpevole. */
export const HUNT_PATH = ["nord-transit", "r-kiln", "r-sable"];

/** `notes`: gli indirizzi segnati sul taccuino (client/src/notes.ts). */
export type GuideUi = { view: string; route: string[]; selected: string | null; notes?: string[] };
export type GuideAct = { kind: "go"; view: string } | { kind: "select"; node: string } | { kind: "again" } | { kind: "on" } | { kind: "off" };
export type GuideStep = {
  id: string;
  /** a che punto è: quanti dei passi totali sono fatti */
  n: number;
  of: number;
  title: string;
  text: string;
  /** il comando da illuminare (selettore CSS) */
  hot?: string;
  /** un pulsante che porta al posto giusto; non gioca mai al posto del giocatore */
  act?: GuideAct;
  actLabel?: string;
  /** c'è solo da aspettare */
  wait?: boolean;
};

const nav = (view: string) => `.nav [data-view="${view}"]`;
const RED = 9;
const BLUE = 6;
const HUNT = 8;

/** Il passo da fare adesso, o null se la guida è chiusa. */
export function guideStep(s: GameState, ui: GuideUi): GuideStep | null {
  const g = s.me.guide;
  if (!g || g.stage === "off") return null;
  const red = s.me.faction === "red";
  if (g.stage === "hunt" || g.stage === "hunted") return huntStep(s, ui, g);
  const of = red ? RED : BLUE;
  if (g.stage === "next")
    return {
      id: "next",
      n: of,
      of,
      title: "Primo lavoro consegnato",
      text: red
        ? "Il giro è sempre questo: contratto, rimbalzo, intrusione, log puliti, consegna. In bacheca ci sono altri lavori: comincia da quelli senza bollini. Con i crediti compri strumenti migliori al Mercato. Le altre schede si aprono man mano che fai esperienza."
        : "Il giro è questo: incarico, collegamento, lavoro, consegna. Adesso il mestiere vero dei blu, la caccia: qualcuno è appena entrato in un sistema, e i log dicono chi è stato.",
      hot: red && ui.view !== "board" ? nav("board") : undefined,
      act: red ? { kind: "off" } : { kind: "on" },
      actLabel: red ? "Ho capito, chiudi la guida" : "Andiamo a caccia",
    };
  const m = s.missions.find((x) => x.id === g.mission);
  if (!m) return { id: "lost", n: 0, of, title: "Il lavoro di prova è scaduto", text: "Capita. Se vuoi, il Reticolo te ne prepara un altro uguale.", act: { kind: "again" }, actLabel: "Dammene un altro" };
  if (!m.mine) {
    if (ui.view !== "board")
      return { id: "board", n: 0, of, title: "C'è un lavoro per te", text: "I contratti stanno in Bacheca. Il primo è facile e nessuno ti mette fretta.", hot: nav("board"), act: { kind: "go", view: "board" }, actLabel: "Apri la Bacheca" };
    return { id: "take", n: 0, of, title: "Accetta il contratto", text: red ? "Devi copiare un file da un'università. Leggi di che si tratta, poi accetta." : "Una redazione teme un'intrusione. Leggi di che si tratta, poi accetta.", hot: `[data-mission="${m.id}"] [data-guide="take"]` };
  }
  return red ? redStep(s, ui, m, of) : blueStep(s, ui, m, of);
}

/** Costruire il rimbalzo e collegarsi: comune alle due fazioni, ma i blu entrano dalla porta. */
function reach(s: GameState, ui: GuideUi, m: MissionView, of: number, hops: number): GuideStep {
  if (ui.view !== "map") return { id: "map", n: 1, of, title: "Scegli la strada", text: "Ci si collega dalla mappa.", hot: nav("map"), act: { kind: "go", view: "map" }, actLabel: "Apri la Mappa" };
  const relays = ui.route.filter((id) => id !== m.nodeId);
  if (relays.length < hops) {
    const next = FIRST_RELAYS.find((id) => !relays.includes(id) && s.nodes.some((n) => n.id === id)) ?? s.nodes.find((n) => n.kind === "relay" && !relays.includes(n.id))?.id;
    const name = s.nodes.find((n) => n.id === next)?.name ?? "";
    const picked = s.nodes.find((n) => n.id === ui.selected && n.kind === "relay" && !relays.includes(n.id));
    if (picked) return { id: "hop", n: 1 + relays.length, of, title: `Passa da ${picked.name}`, text: "Aggiungilo al rimbalzo: il bersaglio vedrà il suo indirizzo, non il tuo.", hot: '[data-guide="hop"]' };
    return {
      id: "relay",
      n: 1 + relays.length,
      of,
      title: relays.length ? "Ancora un relay" : "Nasconditi dietro un relay",
      text: relays.length ? "Ogni passaggio in più è altra strada da risalire per chi ti insegue. Due bastano, per cominciare." : "I relay sono le croci sulla mappa: attraversarli confonde chi ti cerca. Toccane uno, per esempio quello illuminato.",
      hot: `[data-node="${next}"]`,
      act: next ? { kind: "select", node: next } : undefined,
      actLabel: `Seleziona ${name}`,
    };
  }
  const target = s.nodes.find((n) => n.id === m.nodeId);
  if (ui.selected !== m.nodeId)
    return { id: "target", n: 1 + hops, of, title: "Adesso il bersaglio", text: `Il contratto è su ${target?.name ?? m.where}. Selezionalo sulla mappa.`, hot: `[data-node="${m.nodeId}"]`, act: { kind: "select", node: m.nodeId }, actLabel: `Seleziona ${target?.name ?? m.where}` };
  return { id: "connect", n: 1 + hops, of, title: "Collegati", text: hops ? "La strada è pronta. Quando sei dentro si apre la Console." : "Per i clienti si entra dalla porta principale: niente rimbalzo. Quando sei dentro si apre la Console.", hot: '[data-guide="connect"]' };
}

function redStep(s: GameState, ui: GuideUi, m: MissionView, of: number): GuideStep {
  const op = s.op;
  const got = s.me.storage.some((f) => f.nodeId === m.nodeId && f.fileId === FILE);
  if (!op) return got ? deliver(ui, m, of) : reach(s, ui, m, of, 2);
  if (op.targetId !== m.nodeId) return wrongPlace(ui, of);
  if (ui.view !== "conn") return { id: "conn", n: 4, of, title: "Sei collegato", text: "Il lavoro si fa dalla Console.", hot: nav("conn"), act: { kind: "go", view: "conn" }, actLabel: "Apri la Console" };
  const busy = (t: string) => op.tasks.some((k) => k.tool === t && k.state === "run");
  if (!got) {
    if (!op.bypass.firewall && !busy("firewall")) return { id: "firewall", n: 4, of, title: "Abbatti il firewall", text: "Finché è attivo non si copia niente. Dalla prima mossa il monitor comincia a risalire fino a te: è il trace, in basso. Al primo lavoro va piano.", hot: '[data-guide="tool-firewall"]' };
    if (op.access !== "admin") {
      if (!busy("breaker")) return { id: "breaker", n: 5, of, title: "Forza la password", text: "Il Password Breaker la trova una lettera alla volta. Lavora insieme al resto: non serve aspettare il firewall.", hot: '[data-guide="breaker"]' };
      return { id: "cracking", n: 5, of, title: "Le lettere arrivano da sole", text: "Quando la password è completa sei dentro come admin. Se la indovini prima, puoi scriverla.", wait: true };
    }
    if (!op.bypass.firewall) return { id: "waitfw", n: 5, of, title: "Un momento", text: "Sei dentro. Appena cade il firewall puoi copiare.", wait: true };
    if (busy("copy")) return { id: "copying", n: 6, of, title: "Copia in corso", text: "La velocità dipende dal modem. Guarda il trace: se arriva in fondo, ti hanno preso.", wait: true };
    return { id: "copy", n: 6, of, title: "Prendi il file", text: "È syllabus.dat. Finisce nel tuo archivio.", hot: `[data-file="${FILE}"] [data-guide="copy"]` };
  }
  // le righe che portano al tuo ultimo relay: finché ci sono, chi legge il log risale a te
  if (op.access === "admin" && myLines(s).length) {
    if (busy("logdel")) return { id: "wiping", n: 7, of, title: "Il log si pulisce", text: "Ancora un istante, poi si esce.", wait: true };
    return { id: "logs", n: 7, of, title: "Cancella le tue tracce", text: "Le righe in ambra portano a te. Prima «Seleziona le mie righe», poi il Log Deleter.", hot: '[data-guide="logdel"]:not(:disabled), [data-guide="mylines"]' };
  }
  return { id: "leave", n: 8, of, title: "Stacca, adesso", text: "Hai il file e il log è pulito. Ogni secondo in più è un regalo al trace.", hot: '[data-guide="hangup"]' };
}

function blueStep(s: GameState, ui: GuideUi, m: MissionView, of: number): GuideStep {
  const op = s.op;
  const done = Boolean(s.me.guide?.done);
  if (!op) return done ? deliver(ui, m, of) : reach(s, ui, m, of, 0);
  if (op.targetId !== m.nodeId) return wrongPlace(ui, of);
  if (ui.view !== "conn") return { id: "conn", n: 2, of, title: "Sei collegato", text: "Il lavoro si fa dalla Console.", hot: nav("conn"), act: { kind: "go", view: "conn" }, actLabel: "Apri la Console" };
  if (op.access !== "client" && op.access !== "admin") return { id: "client", n: 2, of, title: "Entra con le credenziali", text: "Il cliente te le ha date con il contratto: niente password da forzare e niente trace.", hot: '[data-guide="client"]' };
  if (op.tasks.some((k) => k.tool === "patch" && k.state === "run")) return { id: "patching", n: 3, of, title: "Patch in corso", text: "Per mezz'ora le difese di questo nodo valgono un livello in più.", wait: true };
  if (!done) return { id: "harden", n: 3, of, title: "Rinforza il nodo", text: "Il Patch Kit chiude i buchi che un rosso userebbe per entrare.", hot: '[data-guide="harden"]' };
  return { id: "leave", n: 4, of, title: "Lavoro finito: stacca", text: "Già che ci sei, guarda il log qui sotto: nelle cacce è lì che si trovano gli indirizzi dei colpevoli.", hot: '[data-guide="hangup"]' };
}

/** La caccia di prova: si legge un log, si segna l'indirizzo d'origine, ci si va, e si ricomincia. */
function huntStep(s: GameState, ui: GuideUi, g: GuideView): GuideStep {
  const of = HUNT;
  if (g.stage === "hunted")
    return {
      id: "hunted",
      n: of,
      of,
      title: "Preso",
      text: "Ogni caccia è così: log, indirizzo, relay, fino al gateway. Quelle vere hanno fretta, perché i relay dimenticano, e i rossi più bravi cancellano le righe: Forensics le ricostruisce. Un sensore su un nodo le copia prima che spariscano.",
      act: { kind: "off" },
      actLabel: "Ho capito, chiudi la guida",
    };
  const m = s.missions.find((x) => x.id === g.mission);
  if (!m) return { id: "lost", n: 0, of, title: "La caccia di prova è scaduta", text: "Capita. Se vuoi, il Reticolo te ne prepara un'altra.", act: { kind: "again" }, actLabel: "Dammene un'altra" };
  if (!m.mine)
    return ui.view !== "board"
      ? { id: "board", n: 0, of, title: "Qualcuno è entrato", text: "La caccia ti aspetta in Bacheca.", hot: nav("board"), act: { kind: "go", view: "board" }, actLabel: "Apri la Bacheca" }
      : { id: "take", n: 0, of, title: "Accetta la caccia", text: "Devi consegnare un indirizzo: quello del gateway da cui è partito il colpevole.", hot: `[data-mission="${m.id}"] [data-guide="take"]` };
  const trail = g.trail ?? [];
  const notes = ui.notes ?? [];
  // a che punto è: quante tappe di fila ha già segnato sul taccuino
  let k = 0;
  while (k < trail.length && notes.includes(trail[k]!.ip)) k += 1;
  const stop = trail[k];
  const op = s.op;
  if (op) {
    const here = trail.findIndex((x) => x.node === op.targetId);
    if (here < 0 || here > k) return wrongPlace(ui, of);
    if (here < k)
      return {
        id: `leave${here}`,
        n: 2 * here + 2,
        of,
        title: stop ? "Indirizzo segnato: stacca" : "Questo non è un relay: è casa sua",
        text: stop ? "Quell'indirizzo è di un relay, e anche lui tiene un log. Si va a leggerlo." : "L'ultimo indirizzo è di un gateway privato: la catena finisce qui. Stacca e consegnalo.",
        hot: ui.view === "conn" ? '[data-guide="hangup"]' : nav("conn"),
      };
    if (ui.view !== "conn") return { id: "conn", n: 2 * k + 1, of, title: "Sei collegato", text: "I log si leggono dalla Console.", hot: nav("conn"), act: { kind: "go", view: "conn" }, actLabel: "Apri la Console" };
    if (k === 0 && op.access !== "client" && op.access !== "admin") return { id: "client", n: 1, of, title: "Entra con le credenziali", text: "Il cliente te le ha date con il contratto: qui sei atteso.", hot: '[data-guide="client"]' };
    const from = s.nodes.find((n) => n.id === op.targetId)?.name ?? "";
    return {
      id: `read${k}`,
      n: 2 * k + 1,
      of,
      title: k ? "Chi è passato di qui?" : "Leggi il log",
      text: k
        ? `Su ${from} passa molta gente. Conta la riga ROUTE che va verso il nodo da cui arrivi, alla stessa ora dell'intrusione: il primo indirizzo è chi c'era prima. Segnalo.`
        : "La riga CONNECT dice da dove è entrato. Tocca «segna» accanto a quella illuminata: l'indirizzo finisce sul tuo taccuino.",
      hot: `[data-log="${stop!.line}"] [data-guide="note"]`,
    };
  }
  if (!stop) return ui.view === "board"
    ? { id: "deliver", n: of - 1, of, title: "Consegna il colpevole", text: "Tocca l'ultimo indirizzo segnato per metterlo nella casella, poi consegna. Di solito, a sbagliarlo, si perde il contratto.", hot: `[data-mission="${m.id}"] [data-guide="deliver"]:not(:disabled), [data-mission="${m.id}"] [data-note="${trail.at(-1)?.ip}"]` }
    : { id: "back", n: of - 1, of, title: "Torna a riscuotere", text: "I contratti si consegnano dalla Bacheca.", hot: nav("board"), act: { kind: "go", view: "board" }, actLabel: "Apri la Bacheca" };
  if (ui.view !== "map") return { id: "map", n: 2 * k, of, title: "Scegli la strada", text: "Ci si collega dalla mappa.", hot: nav("map"), act: { kind: "go", view: "map" }, actLabel: "Apri la Mappa" };
  const target = s.nodes.find((n) => n.id === stop.node);
  if (ui.selected !== stop.node)
    return {
      id: `target${k}`,
      n: 2 * k,
      of,
      title: k ? "Segui l'indirizzo" : "Il sistema violato",
      text: k ? `${target?.ip} è ${target?.name}. Tocca l'indirizzo sul taccuino, sotto la mappa, e te lo mostra.` : `Si comincia da dove è successo: ${target?.name ?? m.where}.`,
      hot: k ? `.notes [data-note="${target?.ip}"]` : `[data-node="${stop.node}"]`,
      act: { kind: "select", node: stop.node },
      actLabel: `Seleziona ${target?.name ?? m.where}`,
    };
  return { id: `connect${k}`, n: 2 * k, of, title: "Collegati", text: k ? "Per leggere il log di un relay non servono permessi." : "Per i clienti si entra dalla porta principale: niente rimbalzo.", hot: '[data-guide="connect"]' };
}

const FILE = "syllabus";
const deliver = (ui: GuideUi, m: MissionView, of: number): GuideStep =>
  ui.view === "board"
    ? { id: "deliver", n: of - 1, of, title: "Consegna", text: "Il cliente controlla e paga subito.", hot: `[data-mission="${m.id}"] [data-guide="deliver"]` }
    : { id: "back", n: of - 1, of, title: "Torna a riscuotere", text: "I contratti si consegnano dalla Bacheca.", hot: nav("board"), act: { kind: "go", view: "board" }, actLabel: "Apri la Bacheca" };
const wrongPlace = (ui: GuideUi, of: number): GuideStep => ({
  id: "elsewhere",
  n: 1,
  of,
  title: "Questo non è il posto giusto",
  text: "Guardati pure intorno. Quando vuoi tornare al contratto, stacca e collegati al bersaglio.",
  hot: ui.view === "conn" ? '[data-guide="hangup"]' : nav("conn"),
});

/** Le righe leggibili di questa sessione con l'indirizzo da cui il bersaglio ti vede arrivare. */
export function myLines(s: GameState): string[] {
  const op = s.op;
  if (!op?.logs) return [];
  const hop = op.chain.at(-2);
  const ip = (hop ? s.nodes.find((n) => n.id === hop)?.ip : null) ?? s.me.gatewayIp;
  return op.logs.filter((l) => !l.gap && l.at >= op.connectedAt && l.text.includes(ip)).map((l) => l.id);
}

// ---------------------------------------------------------------- le schede si aprono man mano
/** Da quanta esperienza si apre ciascuna scheda, per chi ha cominciato con la guida. Quelle che mancano ci sono da subito. */
export const TAB_XP: Record<string, number> = {
  shop: 100,
  gateway: 100,
  career: 100,
  ranks: 100,
  feed: 100,
  world: 300,
  irc: 300,
  bbs: 300,
  bench: 400,
  agency: 450,
  onair: 500,
  calls: 480,
  van: 550,
  court: 600,
  alias: 450,
  record: 350,
  sky: 380,
  orbit: 420,
  robot: 320,
  numbers: 440,
  slow: 460,
  traffic: 480,
  sala: 520,
  photo: 500,
  crew: 600,
  people: 600,
  radio: 700,
  site: 800,
  lab: 1000,
  stocks: 1000,
};
/** A cosa serve una scheda, in una riga: si legge la prima volta che la si apre. */
export const TAB_HINT: Record<string, string> = {
  today: "La tua stanza e la tua giornata: gli oggetti con la spilla gialla hanno qualcosa per te, e le carte qui sotto ti portano nel posto giusto. Quando non sai che cosa fare, si comincia da qui.",
  shop: "Qui i crediti diventano strumenti e hardware. Il primo acquisto sensato: un Proxy Bypass per i rossi, un Forensics migliore per i blu. Più avanti, mercato nero, informazioni e taglie.",
  gateway: "Il tuo terminale. Ha un indirizzo e un log: se qualcuno ci entra, lo vedi qui.",
  career: "Traguardi, specializzazioni e statistiche. Quello che fai spesso ti riesce sempre meglio.",
  ranks: "Chi conta sul Reticolo, giocatori e abitanti.",
  feed: "Quello che succede adesso, e le novità del gioco.",
  world: "Le notizie del mondo. Niente di inventato: ogni riga è una cosa che qualcuno ha fatto davvero.",
  irc: "La chat del Reticolo. Ci trovi altri handle, voci di corridoio e qualche bot. Scrivi «!aiuto».",
  bbs: "Bacheche che si chiamano col modem, un tanto al giorno. Chi scrive e carica file sale di livello.",
  crew: "Una crew divide cassa, canale e territori. Qui stanno anche duelli e scambi.",
  people: "Dietro ogni sistema c'è qualcuno con dei debiti e un segreto. E forse qualcuno che ce l'ha con te.",
  lab: "Virus, trojan e antivirus si montano qui. Prima di installare qualcosa preso in giro, scansionalo.",
  bench: "Un banco, un cacciavite, e gente che porta cose rotte. Si accendono, si misurano, si riparano: i soldi sono pochi ma puliti, e chi le riporta a casa si ricorda di te.",
  agency: "Qualcuno bussa e racconta che cosa è successo. Tu segui le persone per strada, ti apposti, cerchi al buio, e appendi tutto al sughero con il filo rosso. Alla fine firmi un nome, e decidi che cosa farne.",
  calls: "Un vecchio quadro telefonico, acceso. Scegli un numero, scegli chi sei stavolta, e parla: chi risponde ha la sua giornata, il suo carattere e una buona memoria. Ogni tanto la spia che si accende è la tua.",
  van: "Un vecchio furgone del pane, e le chiavi nel forno. Si allestisce, si vernicia e si guida da una città all'altra; quando si ferma, dal finestrino si vede come vive la gente. In giro c'è anche il furgone di una rivista: quello, se lo incontri, bussa.",
  onair: "Una stazione tua, senza licenza. Prepari il palinsesto, scegli dischi e notizie, e la gente si sintonizza quando la sua giornata glielo permette. La Guardia, intanto, cerca da dove viene.",
  sky: "Il meteo. Alte e basse pressioni girano davvero intorno al mondo, e il tempo che fanno pesa su viaggi, radio, strade e sistemi. Dal tetto si misura, si riconoscono le nuvole, si vendono previsioni, si inseguono temporali. E quando arriva un'allerta, si dà una mano.",
  orbit: "Il cielo sopra. Ventuno satelliti girano davvero, a orari veri: quando uno passa sopra la tua città, tieni l'antenna puntata e ricevi quello che racconta. Fotografie, voci, telefonate cadute a metà. E sulle onde corte, a turno, qualcuno legge dei numeri.",
  robot: "Il robot. Si costruisce al banco con quello che gli altri hanno buttato, e ogni pezzo ha un pregio e forse un difetto. Fa la guardia, esplora posti dove tu non passi, combatte nella Lega della latta. E fa domande: le tue risposte gli restano addosso.",
  numbers: "Le stazioni di numeri. Di notte, sulle onde corte, qualcuno legge cifre a gruppi di cinque. Si cercano sulla cascata, si copiano tenendo ferma la mano, e poi si prova a capire: in quali giorni, su quali frequenze, da quale città, per chi. Alle prime basta un quaderno. Alle altre, chissà.",
  slow: "Le immagini a scansione lenta. C'è chi trasmette fotografie con un fischio, una riga alla volta. Si ricevono tenendo la nota fra due staffe, si raddrizzano sul tavolo di luce, si leggono: che ore erano, che tempo faceva, in quale città. E si risponde, con un cartello o con una foto.",
  sala: "La Sala d'ascolto. Arriva una busta: qualcuno, da qualche parte, si parla di nascosto. Si legge il rotolo della notte, si riconoscono le mani, si tirano i fili sul sughero, si incrociano le direzioni. Poi si scrive un rapporto, e accanto a ogni frase quanto se ne è sicuri. Dopo qualche ora il mondo dice com'è andata.",
  traffic: "Il traffico. Ogni aereo dice il proprio nome a tutti, di continuo, e da una soffitta con un'antenna si sente. Si aggancia chi è lontano, si riconosce chi passa alla finestra, si segue una macchina per anni. E quando una cosa non torna, si apre un fascicolo: quasi sempre è un guasto.",
  record: "Il registro. Quello che fai lascia un segno sul nastro: giorni, ore, crediti, ogni connessione dall'inizio alla fine. Compra gli strumenti, appendili, scegli che cosa devono misurare. E ogni tanto scommetti contro di te.",
  alias: "Le identità. Un nome, un mestiere, una faccia e una storia da raccontare sempre uguale: la prima è gratis. Fuori ti chiedono di te, e chi ti ascolta ricorda. Se due persone confrontano due versioni diverse, il nome comincia a bruciare. Addosso, serve anche nelle sedi, al centralino e alla frontiera.",
  court: "Il tribunale. Chi testimonia dice quattro cose, e nel fascicolo c'è un atto che ne smentisce una: basta trovarlo. Ogni giorno ci sono tre cause da prendere, e un posto in giuria. Se la Guardia ti arresta, è qui che ti riprendi quello che ha portato via.",
  photo: "Il telefono in tasca. Davanzale è dove la gente appende le foto della sua giornata, senza guardare che cosa c'è sul tavolo. E c'è una macchina fotografica anche per te.",
  radio: "Tutto quello che non ha un filo parla nell'aria: radio, telecomandi, reti, auricolari. Si ascolta gratis.",
  site: "Le sedi vere, con le porte e le guardie. Di giorno si entra con una scusa, di notte in silenzio. Il tempo passa solo quando ti muovi.",
  stocks: "La Borsa delle organizzazioni: i colpi muovono i prezzi. E le attività di copertura.",
};
/** Le schede ancora chiuse per questo giocatore. Chi non ha avuto la guida le vede tutte. */
export function closedTabs(s: Pick<GameState, "me">): string[] {
  return s.me.guide ? Object.keys(TAB_XP).filter((t) => s.me.xp < TAB_XP[t]! && !(t === "court" && s.me.court?.own)) : [];
}
