// La giornata: la pagina con cui si apre il deck. Che cosa ti aspetta, che cosa succede in giro, che cosa ti proponi tu,
// e un diario che si scrive da solo. Niente di inventato: ogni riga viene dallo stato vero degli altri sistemi.
import type { Face } from "./crowd.ts";
import type { Pic } from "./photo.ts";

// ------------------------------------------------------------------ come giochi
export type AreaId = "rete" | "caccia" | "gente" | "casa" | "botteghe" | "viaggi" | "etere" | "sedi" | "foto" | "banco" | "agenzia" | "onda" | "filo" | "ruote" | "toga" | "nomi" | "misure" | "cielo" | "orbite" | "latta" | "numeri" | "righe" | "rotte" | "sala" | "affari" | "virus" | "linea" | "stanze" | "amici";
export type Area = { label: string; /** la scheda che la contiene */ view: string; color: string; /** che cosa conta, e quanto: contatori dell'agente, con «*» in fondo per tutto un prefisso */ by: [string, number][]; /** «chi fa molto questo è…» */ who: string };
export const AREAS: Record<AreaId, Area> = {
  rete: { label: "Intrusioni", view: "map", color: "#39ff88", who: "un'ombra nei sistemi", by: [["t:*", 1], ["mg:*", 1], ["a:connect", 1], ["a:deliver", 3], ["a:transfer", 2], ["a:siphon", 2], ["sys:*", 2]] },
  caccia: { label: "Difesa e caccia", view: "board", color: "#4ad8ff", who: "chi risale le tracce", by: [["a:preside", 2], ["a:counter", 3], ["a:deploySensor", 1], ["t:forensics", 1], ["t:patch", 1], ["t:honey", 2], ["attrib", 4]] },
  gente: { label: "La gente", view: "people", color: "#ffb070", who: "chi conosce tutti", by: [["cr:talk", 1], ["cr:met", 2], ["cr:drink", 2], ["cr:meet", 3], ["cr:story", 4], ["cr:hand", 2], ["cr:intro", 2], ["cit:*", 2]] },
  casa: { label: "Il palazzo", view: "people", color: "#e8c860", who: "chi tiene alla propria casa", by: [["bld:favor", 2], ["bld:rest", 1], ["bld:wall", 1], ["bld:vote", 1], ["bld:own", 2]] },
  botteghe: { label: "Botteghe e sala giochi", view: "people", color: "#ff8ac8", who: "chi ha sempre un gettone in tasca", by: [["sh:deal", 2], ["gift:hit", 2], ["arc:play", 2]] },
  viaggi: { label: "Viaggi", view: "people", color: "#8ac8ff", who: "chi non sta mai fermo", by: [["tr:trip", 4], ["tr:sight", 1], ["tr:talk", 1], ["tr:job", 4], ["tr:scene", 1]] },
  etere: { label: "Etere", view: "radio", color: "#ffd23d", who: "un orecchio nell'aria", by: [["rf:rec", 2], ["rf:sig", 2], ["rf:use", 2], ["rf:net", 2], ["rf:job", 4], ["rf:fox", 3], ["rf:call", 2], ["rf:qsl", 2], ["rf:dev", 1]] },
  sedi: { label: "Sul posto", view: "site", color: "#c890ff", who: "chi preferisce le porte vere", by: [["st:run", 4], ["st:out", 2], ["st:paper", 1], ["st:scout", 1], ["st:trial", 3]] },
  foto: { label: "Fotografia", view: "photo", color: "#ff7a9a", who: "chi guarda e scatta", by: [["ph:shot", 1], ["ph:post", 2], ["ph:say", 1], ["ph:case", 3], ["ph:req", 3], ["ph:spot", 2]] },
  banco: { label: "Riparazioni", view: "bench", color: "#ff9a4a", who: "chi aggiusta le cose", by: [["bn:done", 5], ["bn:sold", 2], ["bn:dump", 1], ["bn:buy", 1], ["bn:mod", 2], ["bn:joint:perfetta", 1]] },
  agenzia: { label: "Indagini", view: "agency", color: "#ff5a6a", who: "chi segue il filo rosso", by: [["ag:solve", 8], ["ag:chore", 3], ["ag:tail", 3], ["ag:stake", 3], ["ag:torch", 2], ["ag:talk", 1], ["ag:lead", 2]] },
  onda: { label: "Radio pirata", view: "onair", color: "#e84a8a", who: "una voce senza licenza", by: [["on:live", 4], ["on:letter", 1], ["on:news", 2], ["on:wish", 3], ["on:guest", 3], ["on:hour", 0.1], ["on:disc", 1], ["on:move", 1]] },
  filo: { label: "Centralino", view: "calls", color: "#ffb86a", who: "una voce al telefono", by: [["ce:call", 2], ["ce:step", 1], ["ce:ring", 1], ["ce:shift", 3], ["ce:job", 3], ["ce:clean", 1], ["ce:sorry", 2]] },
  ruote: { label: "Furgone", view: "van", color: "#f0a868", who: "chi guida di notte", by: [["fu:road", 3], ["fu:drive", 3], ["fu:job", 3], ["fu:stake", 3], ["fu:tale", 1], ["fu:paint", 1], ["fu:fix", 1], ["lg:read", 1], ["lg:topic", 1], ["lg:sold", 3], ["lg:dun", 1]] },
  toga: { label: "Tribunale", view: "court", color: "#c9a0ff", who: "una voce in aula", by: [["tb:trial", 5], ["tb:break", 2], ["tb:duty", 2], ["tb:memo", 2], ["tb:prep", 1], ["tb:served", 3]] },
  nomi: { label: "Identità", view: "alias", color: "#ffd890", who: "qualcun altro, fuori di casa", by: [["id:out", 4], ["id:right", 1], ["id:habit", 2], ["id:doubleok", 3], ["id:fix", 2], ["id:new", 3]] },
  misure: { label: "Registro", view: "record", color: "#8ad8b0", who: "chi tiene il conto", by: [["rg:guess", 1], ["rg:tune", 2], ["rg:duelwin", 4], ["rg:news", 1]] },
  cielo: { label: "Meteo", view: "sky", color: "#6ac8f8", who: "chi guarda prima di uscire", by: [["me:cloud", 1], ["me:sight", 2], ["me:right", 3], ["me:day", 2], ["me:chase", 4], ["me:help", 1], ["me:fix", 1], ["me:launch", 2]] },
  orbite: { label: "Orbite", view: "orbit", color: "#8a9aff", who: "chi saluta i satelliti", by: [["ob:catch", 3], ["ob:auto", 1], ["ob:build", 2], ["ob:reply", 1], ["ob:hear", 1], ["ob:talk", 2], ["ob:worked", 2], ["ob:copy", 2], ["ob:read", 2], ["ob:shift", 2], ["ob:eye", 1]] },
  numeri: { label: "Numeri", view: "numbers", color: "#e8c070", who: "chi ascolta le stazioni di numeri", by: [["nu:sheet", 2], ["nu:tape", 1], ["nu:net", 2], ["nu:file", 2], ["nu:right", 2], ["nu:place", 4], ["nu:read", 5], ["nu:lead", 3], ["nu:tune", 1]] },
  rotte: { label: "Traffico", view: "traffic", color: "#ffb84a", who: "chi guarda passare gli aerei", by: [["tf:hook", 2], ["tf:name", 2], ["tf:good", 2], ["tf:read", 3], ["tf:right", 4], ["tf:sos", 4], ["tf:set", 4], ["tf:roof", 2], ["tf:want", 2], ["tf:try", 1], ["tf:window", 1]] },
  sala: { label: "Sala", view: "sala", color: "#8fd0a8", who: "chi ascolta e scrive rapporti", by: [["ls:report", 4], ["ls:right", 2], ["ls:hand", 2], ["ls:cork", 3], ["ls:disc", 3], ["ls:bear", 1], ["ls:roll", 1], ["ls:bait", 2], ["ls:lesson", 3], ["ls:good", 4], ["ls:jointbear", 3]] },
  righe: { label: "Immagini", view: "slow", color: "#7ad0c0", who: "chi riceve immagini per radio", by: [["ss:take", 2], ["ss:fix", 2], ["ss:tape", 1], ["ss:station", 2], ["ss:read", 3], ["ss:place", 4], ["ss:send", 2], ["ss:echo", 1], ["ss:set", 4], ["ss:fate", 2], ["ss:tune", 1]] },
  latta: { label: "Robot", view: "robot", color: "#f0b890", who: "chi ha un robot in casa", by: [["ro:run", 3], ["ro:bout", 2], ["ro:errand", 2], ["ro:talk", 1], ["ro:fix", 1], ["ro:guard", 2], ["ro:memory", 2], ["ro:wake", 4]] },
  affari: { label: "Affari", view: "stocks", color: "#7af0a0", who: "chi fiuta un prezzo", by: [["stock:trade", 1], ["a:fence", 1], ["a:buyListing", 2], ["intel:sold", 3], ["intel:bought", 2], ["loot", 1]] },
  virus: { label: "Laboratorio", view: "lab", color: "#b4ff5a", who: "chi alleva creature di codice", by: [["mw:build", 4], ["mw:plant", 3], ["mw:seed", 3], ["disinfect", 2], ["av:clean", 2]] },
  linea: { label: "Chat e bacheche", view: "bbs", color: "#ffb000", who: "chi vive in linea", by: [["ircmsg", 1], ["bbs:post", 2], ["bbs:up", 2], ["bbs:down", 1], ["bbs:door", 2], ["a:wardial", 2]] },
  stanze: { label: "Il tuo gateway", view: "gateway", color: "#5ae0d0", who: "chi arreda le proprie trappole", by: [["den:*", 3], ["a:equip", 1], ["a:buyHw", 2], ["a:buyTool", 2]] },
  amici: { label: "Crew e rivali", view: "crew", color: "#d8d0ff", who: "chi non gioca da solo", by: [["heist:*", 5], ["duelwin", 4], ["duellose", 3], ["traded", 2], ["a:crewDonate", 1], ["a:postBounty", 2]] },
};
export const AREA_IDS = Object.keys(AREAS) as AreaId[];

/** Quanto vale un gruppo di contatori: per i propositi e per le abitudini. */
export function tally(c: Record<string, number>, by: readonly [string, number][]): number {
  let n = 0;
  for (const [k, w] of by) {
    if (!k.endsWith("*")) n += (c[k] ?? 0) * w;
    else for (const x of Object.keys(c)) if (x.startsWith(k.slice(0, -1))) n += c[x]! * w;
  }
  return n;
}

// ------------------------------------------------------------------ i propositi
/** size: 1 si fa in cinque minuti, 2 vuole un quarto d'ora, 3 è l'impegno della serata. */
export type Aim = { id: string; area: AreaId; label: string; n: number; keys: string[]; size: 1 | 2 | 3; xp?: number; side?: "red" | "blue" };
const A = (area: AreaId, l: [id: string, label: string, n: number, keys: string, size: 1 | 2 | 3, side?: "red" | "blue", xp?: number][]): Aim[] => l.map(([id, label, n, keys, size, side, xp]) => ({ id, area, label, n, keys: keys.split(" "), size, ...(side ? { side } : {}), ...(xp ? { xp } : {}) }));
export const AIMS: Aim[] = [
  ...A("rete", [
    ["consegna", "Consegna un contratto", 1, "a:deliver", 2], ["consegne", "Consegna tre contratti", 3, "a:deliver", 3], ["pulito", "Pulisci cinque righe di log", 5, "logs", 1, "red"], ["mano", "Apri un firewall dalla griglia delle regole", 1, "mg:grid", 1, "red"], ["rotori", "Vinci sui rotori di una cifratura", 1, "mg:rotor", 2, "red", 300],
    ["toni", "Componi una sequenza di toni", 1, "mg:tone", 1, "red", 300], ["copie", "Porta via quattro file", 4, "t:copy", 2, "red"], ["spettro", "Esci da un sistema senza farti notare", 1, "ghost", 2, "red"], ["conti", "Sposta del denaro che non è tuo", 1, "a:transfer a:siphon", 2, "red", 300],
  ]),
  ...A("caccia", [
    ["presidio", "Presidia un nodo", 1, "a:preside", 1, "blue"], ["sensori", "Posa tre sensori", 3, "a:deploySensor", 1, "blue"], ["perizia", "Ricostruisci due log cancellati", 2, "t:forensics", 2, "blue"], ["toppe", "Rinforza tre sistemi", 3, "t:patch", 1, "blue"], ["nome", "Dai un nome a un'intrusione", 1, "attrib", 3, "blue"], ["miele", "Prepara un'esca", 1, "t:honey", 1, "blue", 300],
  ]),
  ...A("gente", [
    ["parole", "Scambia due parole con tre persone", 3, "cr:talk", 1], ["volto", "Conosci qualcuno di nuovo", 1, "cr:met", 1], ["bevuta", "Offri da bere a qualcuno", 1, "cr:drink", 1], ["ritrovo", "Vai a un ritrovo", 1, "cr:meet", 1], ["storia", "Decidi come va avanti la storia di qualcuno", 1, "cr:story", 2], ["presenta", "Fatti presentare a un amico di un amico", 1, "cr:intro", 2],
  ]),
  ...A("casa", [["favore", "Fai un favore a chi abita nel palazzo", 1, "bld:favor", 1], ["favori", "Fai tre favori ai vicini", 3, "bld:favor", 2], ["dorme", "Vai a dormire come si deve", 1, "bld:rest", 1], ["mobile", "Porta a casa un mobile nuovo", 1, "bld:own", 2], ["muro", "Appoggia l'orecchio al muro", 1, "bld:wall", 1]]),
  ...A("botteghe", [["compera", "Compra qualcosa in una bottega", 1, "sh:deal", 1], ["regalo", "Indovina un regalo", 1, "gift:hit", 2], ["gettoni", "Gioca tre gettoni in sala giochi", 3, "arc:play", 1], ["primato", "Batti il primato di un abitante a un cabinato", 1, "arc:beat", 3]]),
  ...A("viaggi", [["treno", "Parti per una città qualsiasi", 1, "tr:trip", 2], ["vetta", "Guarda fuori: vedi due cose che valgono il biglietto", 2, "tr:sight", 2], ["compagno", "Parla con chi viaggia vicino a te", 1, "tr:talk", 1], ["consegna-v", "Consegna qualcosa in un'altra città", 1, "tr:job", 3]]),
  ...A("etere", [["nastro", "Registra due segnali", 2, "rf:rec", 1], ["segnale", "Riconosci un segnale mai sentito", 1, "rf:sig", 2], ["volpe", "Trova la trasmittente nascosta", 1, "rf:fox", 2], ["risposta", "Chiama e fatti rispondere", 1, "rf:call", 1], ["rete-w", "Entra in una rete senza fili", 1, "rf:net", 2], ["incarico-r", "Porta a termine un incarico nell'etere", 1, "rf:job", 3]]),
  ...A("sedi", [["dentro", "Entra in una sede", 1, "st:run", 2, undefined, 300], ["fuori", "Esci da una sede con quello che cercavi", 1, "st:out", 3, undefined, 300], ["sopralluogo", "Fai un sopralluogo", 1, "st:scout", 1, undefined, 300], ["carte", "Leggi tre documenti lasciati in giro", 3, "st:paper", 2, undefined, 300]]),
  ...A("foto", [["scatti", "Scatta tre fotografie", 3, "ph:shot", 1], ["appendi", "Appendi una foto su Davanzale", 1, "ph:post", 1], ["indagine", "Risolvi un'indagine fra le foto", 1, "ph:case", 2], ["richiesta", "Porta a qualcuno la foto che cercava", 1, "ph:req", 2], ["parole-f", "Scrivi sotto le foto di due persone", 2, "ph:say", 1]]),
  ...A("banco", [["ripara", "Riporta in vita un apparecchio", 1, "bn:done", 2], ["ripara3", "Finisci tre riparazioni", 3, "bn:done", 3], ["salda", "Fai una saldatura perfetta", 1, "bn:joint:perfetta", 1], ["discarica", "Fruga in discarica", 1, "bn:dump", 1], ["vendi", "Vendi un apparecchio rimesso a nuovo", 1, "bn:sold", 2]]),
  ...A("agenzia", [["caso", "Chiudi un caso", 1, "ag:solve", 3], ["piccolo", "Finisci un lavoretto da pochi soldi", 1, "ag:chore", 1], ["segui", "Segui qualcuno per tutta la strada", 1, "ag:tail", 1], ["finestra", "Fai un appostamento", 1, "ag:stake", 1], ["domande", "Fai due domande scomode", 2, "ag:talk", 1]]),
  ...A("onda", [["diretta", "Conduci una diretta", 1, "on:live", 1, undefined, 300], ["bella-puntata", "Conduci una diretta da almeno 75 punti", 1, "on:good", 2, undefined, 300], ["posta-r", "Rispondi a due lettere degli ascoltatori", 2, "on:letter", 1, undefined, 300], ["notizia", "Manda in onda due notizie", 2, "on:news", 2, undefined, 300], ["promessa", "Mantieni una promessa fatta in diretta", 1, "on:wish", 2, undefined, 300], ["disco-n", "Aggiungi un disco allo scaffale", 1, "on:disc", 1, undefined, 300], ["ore-onda", "Resta in onda per sei ore", 6, "on:hour", 3, undefined, 300]]),
  ...A("filo", [["telefonata", "Fai due telefonate", 2, "ce:call", 1, undefined, 300], ["con-grazia", "Riaggancia con grazia due volte", 2, "ce:clean", 1, undefined, 300], ["gradini", "Ottieni tre cose al telefono", 3, "ce:step", 2, undefined, 300], ["fino-in-fondo", "Fatti dire tutto, in una telefonata sola", 1, "ce:top", 3, undefined, 300], ["spie", "Rispondi a due spie", 2, "ce:ring", 1, undefined, 300], ["turno", "Fai un turno alle spine da almeno 75 punti", 1, "ce:shift75", 2, undefined, 300], ["incarico-t", "Porta a termine un incarico al telefono", 1, "ce:job", 2, undefined, 300], ["in-guardia", "Metti in guardia qualcuno", 1, "ce:warn", 1, undefined, 300]]),
  ...A("toga", [["udienza", "Porta a termine un'udienza", 1, "tb:trial", 2, undefined, 400], ["verdetto", "Vinci una causa", 1, "tb:win", 2, undefined, 400], ["contraddizione", "Smaschera due testimonianze", 2, "tb:break", 2, undefined, 400], ["giurato", "Vota nella giuria popolare", 1, "tb:duty", 1, undefined, 400], ["studio", "Prepara una causa con tre mosse", 3, "tb:prep", 1, undefined, 400]]),
  ...A("misure", [["occhio", "Rispondi a occhio alle tre domande del giorno", 3, "rg:guess", 1, undefined, 350], ["scommessa", "Fai una scommessa contro di te", 1, "rg:duel", 1, undefined, 350], ["rivedi", "Rivedi una connessione sul nastro", 1, "rg:play", 1, undefined, 350], ["vicino", "Vai vicino al numero giusto due volte", 2, "rg:near", 2, undefined, 350], ["parete", "Appendi o sposta uno strumento", 1, "rg:hang", 1, undefined, 350]]),
  ...A("cielo", [["naso", "Riconosci due nuvole", 2, "me:cloud", 1, undefined, 350], ["fenomeno", "Trova qualcosa di raro in cielo", 1, "me:sight", 2, undefined, 350], ["domani", "Fai la previsione per domani", 1, "me:bet", 1, undefined, 350], ["domanda-m", "Rispondi a due clienti", 2, "me:answer", 1, undefined, 350], ["caccia-t", "Insegui un temporale", 1, "me:chase", 2, undefined, 350], ["allerta-m", "Dai una mano durante un'allerta", 2, "me:help", 2, undefined, 350], ["proverbio", "Metti alla prova un proverbio", 1, "me:saying", 1, undefined, 350]]),
  ...A("orbite", [["passaggio", "Segui un satellite da orizzonte a orizzonte", 1, "ob:catch", 1, undefined, 400], ["limpido-o", "Ricevi un passaggio pulito", 1, "ob:clean", 2, undefined, 400], ["strisce", "Ricomponi una fotografia dall'alto", 1, "ob:build", 2, undefined, 400], ["saluto-o", "Rispondi a qualcuno attraverso un satellite", 1, "ob:reply", 2, undefined, 400], ["cinque-cifre", "Copia un foglietto di numeri", 1, "ob:copy", 1, undefined, 400], ["prenota", "Prenota due registrazioni", 2, "ob:book", 1, undefined, 400]]),
  ...A("numeri", [["foglio-n", "Copia due trasmissioni di numeri", 2, "nu:sheet", 1, undefined, 300], ["pulito-n", "Copia cinquanta cifre senza un buco", 1, "nu:clean", 2, undefined, 300], ["scheda-n", "Compila la scheda di una stazione di numeri", 1, "nu:file", 1, undefined, 300], ["lontano-n", "Ascolta i numeri con l'orecchio di un'altra città", 1, "nu:far", 1, undefined, 300], ["nastro-n", "Azzecca una registrazione prenotata", 1, "nu:right", 2, undefined, 300], ["fascia-n", "Prendi tre rilevamenti di una stazione", 3, "nu:fix", 1, undefined, 300]]),
  ...A("sala", [["rotolo-s", "Leggi due rotoli in Sala", 2, "ls:roll", 1, undefined, 300], ["spilli-s", "Metti otto spilli al posto giusto", 8, "ls:pin", 1, undefined, 320], ["mano-s", "Riconosci due mani sul tasto", 2, "ls:hand", 1, undefined, 320], ["ago-s", "Prendi tre direzioni", 3, "ls:bear", 1, undefined, 300], ["disco-s", "Apri due messaggi con il disco", 2, "ls:disc", 2, undefined, 420], ["rapporto-s", "Manda un rapporto", 1, "ls:report", 2, undefined, 460], ["lezione-s", "Rispondi a tre domande della valigetta", 3, "ls:drill", 1, undefined, 240]]),
  ...A("rotte", [["sentito-s", "Aggancia tre mezzi che non conoscevi", 3, "tf:plane", 1, undefined, 300], ["finestra-s", "Riconosci due mezzi dalla finestra", 2, "tf:name", 1, undefined, 300], ["scatto-s", "Fai una buona fotografia a un aereo", 1, "tf:good", 1, undefined, 260], ["lettura-s", "Fai due letture giuste su un mezzo", 2, "tf:read", 2, undefined, 420], ["verdetto-s", "Chiudi un fascicolo con il verdetto giusto", 1, "tf:right", 2, undefined, 420], ["cerco-s", "Accontenta chi cerca un aereo", 1, "tf:want", 2, undefined, 360]]),
  ...A("righe", [["riga-s", "Ricevi due immagini per radio", 2, "ss:take", 1, undefined, 300], ["dritta-s", "Raddrizza due immagini sul tavolo di luce", 2, "ss:fix", 1, undefined, 300], ["pulita-s", "Raddrizza un'immagine quasi senza neve", 1, "ss:clean", 2, undefined, 300], ["manda-s", "Trasmetti un'immagine a chi c'è", 1, "ss:send", 1, undefined, 300], ["risposta-s", "Ricevi due risposte alle tue immagini", 2, "ss:echo", 2, undefined, 300], ["occhio-s", "Leggi bene un'immagine in due modi", 2, "ss:read", 2, undefined, 300], ["chiedi-s", "Chiedi se la frequenza è libera, e poi trasmetti", 1, "ss:polite", 1, undefined, 300]]),
  ...A("latta", [["chiacchiera-r", "Rispondi a due domande del robot", 2, "ro:talk", 1, undefined, 300], ["uscita-r", "Manda il robot a fare qualcosa", 1, "ro:errand", 1, undefined, 300], ["giro-r", "Riporta fuori il robot da un posto", 1, "ro:out", 2, undefined, 300], ["bottino-r", "Fagli trovare la cosa per cui era andato", 1, "ro:goal", 2, undefined, 300], ["ring-r", "Vinci un incontro nella Lega della latta", 1, "ro:win", 2, undefined, 300], ["olio-r", "Aggiusta due pezzi del robot", 2, "ro:fix", 1, undefined, 300]]),
  ...A("nomi", [["uscita", "Esci due volte con un altro nome", 2, "id:out", 2, undefined, 450], ["memoria", "Dai quattro risposte giuste su di te", 4, "id:right", 2, undefined, 450], ["perfetta", "Una serata senza una sbavatura", 1, "id:perfect", 3, undefined, 450], ["rito", "Rispetta l'abitudine di un'identità", 1, "id:habit", 1, undefined, 450], ["facce", "Smaschera la doppia vita del giorno", 1, "id:doubleok", 1, undefined, 450]]),
  ...A("ruote", [["strada", "Porta il furgone in un'altra città", 1, "fu:road", 1, undefined, 400], ["volante", "Guida tu fino in fondo", 1, "fu:drive", 2, undefined, 400], ["liscia", "Un viaggio senza neanche un graffio", 1, "fu:clean", 3, undefined, 400], ["carico", "Finisci un lavoro con il furgone", 1, "fu:job", 2, undefined, 400], ["veglia", "Fai una veglia dal finestrino", 1, "fu:stake", 1, undefined, 400], ["ritratto", "Completa un ritratto durante una veglia", 1, "fu:full", 2, undefined, 400], ["incontro", "Un incontro lungo la strada", 1, "fu:tale", 1, undefined, 400], ["lavaggio", "Lava il furgone", 1, "fu:wash", 1, undefined, 400], ["rivista", "Leggi un numero di «Tiratura Solitaria»", 1, "lg:read", 1, undefined, 400], ["bozze", "Trova la riga falsa nelle bozze di John", 1, "lg:proofok", 2, undefined, 400], ["sotterraneo", "Scendi nel sotterraneo di Ringo", 1, "lg:dun", 1, undefined, 400]]),
  ...A("affari", [["azioni", "Compra o vendi in Borsa", 1, "stock:trade", 1, undefined, 300], ["ricetta", "Vendi due cose al ricettatore", 2, "a:fence", 1], ["asta", "Compra qualcosa da un altro venditore", 1, "a:buyListing", 1], ["informa", "Vendi un'informazione", 1, "intel:sold", 2, undefined, 300]]),
  ...A("virus", [["monta", "Monta qualcosa in laboratorio", 1, "mw:build", 2, "red", 600], ["semina", "Lascia un programma dove non dovrebbe stare", 1, "mw:plant", 2, "red", 600], ["cura", "Ripulisci un sistema infetto", 1, "disinfect", 2, "blue", 600]]),
  ...A("linea", [["chat", "Scrivi cinque righe in chat", 5, "ircmsg", 1, undefined, 300], ["bacheca", "Lascia un messaggio su una bacheca", 1, "bbs:post", 1, undefined, 300], ["porta", "Gioca a una porta di un BBS", 1, "bbs:door", 1, undefined, 300], ["scarica", "Scarica un file da un BBS", 1, "bbs:down", 1, undefined, 300]]),
  ...A("stanze", [["attrezzo", "Migliora uno strumento", 1, "a:buyTool", 1], ["ferro", "Migliora l'hardware", 1, "a:buyHw", 1]]),
  ...A("amici", [["colpo", "Partecipa a un colpo in squadra", 1, "heist:won heist:team", 3, undefined, 600], ["taglia", "Metti una taglia", 1, "a:postBounty", 1, undefined, 600]]),
];
export const aimById = new Map(AIMS.map((x) => [x.id, x]));
export const AIMS_MAX = 3;
/** Che cosa porta un proposito mantenuto, e la giornata piena. */
export const AIM_GAIN: Record<1 | 2 | 3, { cr: number; xp: number }> = { 1: { cr: 60, xp: 10 }, 2: { cr: 140, xp: 20 }, 3: { cr: 320, xp: 40 } };
export const FULL_GAIN = { cr: 250, xp: 40 };

// ------------------------------------------------------------------ quello che vede il client
/** Gli oggetti della stanza: quando una carta li riguarda, si accendono. */
export type SpotId = "porta" | "telefono" | "terminale" | "radio" | "banco" | "sughero" | "valigia" | "finestra" | "letto" | "borsone" | "giornale" | "diario";
export type Tone = "urgente" | "aperto" | "invito" | "gusto" | "diverso";
export type Card = {
  id: string;
  area: AreaId;
  tone: Tone;
  spot: SpotId;
  title: string;
  /** chi parla o di che posto si tratta: sta per conto suo, così la frase resta intera (e trova il suo inglese) */
  from?: string;
  text: string;
  /** dove porta: la scheda, la sotto-scheda, e forse una città o un posto */
  go: { view: string; tab?: string; at?: string };
  act: string;
  until: number | null;
  pay: number | null;
  who: { id: string; name: string; face: Face } | null;
};
/** Un appuntamento sulla riga della giornata, in ore locali di casa tua. */
export type Slot = { id: string; from: number; to: number | null; title: string; sub: string; k: "ritrovo" | "scadenza" | "arrivo" | "sistema" | "luce" | "tuo"; go: Card["go"] | null };
export type AimRow = { id: string; have: number; done: boolean };
export type News = { at: number | null; from?: string; text: string; k: "mondo" | "gente" | "posto" | "tempo"; go: Card["go"] | null };
/** Un giorno del diario. */
export type Page = {
  d: number;
  city: string;
  sky: string;
  title: string;
  lines: string[];
  /** quanto si è fatto, zona per zona */
  by: Partial<Record<AreaId, number>>;
  cr: number;
  xp: number;
  min: number;
  aims: AimRow[];
  full: boolean;
  pic: Pic | null;
  mood: MoodId | null;
  note: string;
  marks: { at: number; text: string; k: "traguardo" | "grado" | "arresto" | "arrivo" | "storia" }[];
};
export type MoodId = "sole" | "luna" | "pioggia" | "fulmine" | "fuoco" | "tazza" | "cuore" | "teschio";
export const MOODS: Record<MoodId, string> = { sole: "Una bella giornata", luna: "Fino a tardi", pioggia: "Di malumore", fulmine: "Nervi tesi", fuoco: "Niente mi ferma", tazza: "Tranquilla", cuore: "In buona compagnia", teschio: "Da dimenticare" };
export const MOOD_IDS = Object.keys(MOODS) as MoodId[];
export const NOTE_MAX = 280;
export const PAGES_MAX = 120;
export type Habits = {
  /** quanta parte del tuo tempo va in ogni cosa, da 0 a 1 (le ultime due settimane contano di più) */
  share: Partial<Record<AreaId, number>>;
  who: string;
  /** minuti di gioco per ora del giorno (di casa tua) e per giorno della settimana */
  hours: number[];
  week: number[];
  days: number;
  min: number;
  full: number;
  kept: number;
  best: { d: number; n: number } | null;
  /** le cose mai provate */
  never: AreaId[];
};
export type TodayView = {
  d: number;
  city: string;
  hour: number;
  clock: string;
  sky: string;
  abroad: string | null;
  hello: string;
  cards: Card[];
  slots: Slot[];
  news: News[];
  aims: AimRow[];
  offer: string[];
  swapped: boolean;
  full: boolean;
  home: { use: Record<string, string>; look: number; asleep: boolean };
  /** oggetti accesi nella stanza, anche quando la loro carta non è fra le prime */
  lit: SpotId[];
  pages: number;
  until: number;
};
