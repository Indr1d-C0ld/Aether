// Come parla la gente in canale. Ogni riga nasce da una grammatica: pezzi che si combinano, con dentro il tempo che fa,
// l'ora, il lavoro, la città e quello che è appena successo nel mondo. Poi passa per il modo di scrivere di chi parla.
// Le righe di ReticoloNet restano in italiano per tutti, come il resto della rete IRC.
import type { CrowdUser } from "./game.ts";

export type Ctx = { org: string; relay: string; virus: string | null; gossip: { who: string; city: string; text: string; tone: string } | null; other: string };
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;

const G: Record<string, string[]> = {
  tempo: ["dieci minuti", "due ore", "tutta la notte", "un quarto d'ora", "tre giorni", "da stamattina"],
  modem: ["14.4", "28.8", "9600", "2400", "USR", "modem del 2019", "modem col nastro adesivo"],
  cosa: ["un disco di shareware", "l'elenco telefonico di {city}", "un manuale da 300 pagine", "un gioco che non parte", "un font inutile", "un modulo da quattro canali", "la mappa di una metropolitana", "un emulatore", "foto di satelliti", "un disco di clipart"],
  parente: ["mia madre", "mio fratello", "mia zia", "il coinquilino", "mia nonna", "il vicino", "mia sorella"],
  guaio: ["ha alzato la cornetta", "ha staccato la spina per passare l'aspirapolvere", "vuole telefonare", "ha versato il tè sul modem", "ha chiamato il tecnico", "crede che stia studiando"],
  cibo: ["pizza fredda", "noodles", "un panino", "biscotti", "riso di ieri", "caffè", "cioccolata", "patatine e rimpianti"],
  pezzo: ["un alimentatore", "due banchi di ram", "un cavo null modem", "una scheda audio", "un joystick", "una stampante ad aghi", "un disco da 40 mega", "una tastiera senza la W", "un monitor verde", "una ventola"],
  film: ["un film di spie", "un film con un computer che parla", "una replica del '97", "un documentario sulle balene", "un film giapponese senza sottotitoli", "l'ennesimo inseguimento in moto"],
  umore: ["giornata storta", "giornata infinita", "giornata strana", "giornata da dimenticare", "bella giornata, una volta tanto"],
  capo: ["il capo", "la direzione", "quello del terzo piano", "il responsabile", "chi fa i turni"],
  rottura: ["ha cambiato tutte le password", "vuole i rapporti in triplice copia", "ha messo una telecamera sulla macchinetta del caffè", "ha tolto le pause", "mi ha chiesto cos'è un server", "ha stampato internet"],
  verso: ["boh", "mah", "uff", "eh", "oh", "allora", "comunque", "senti", "niente", "ragazzi"],
  tele: ["un numero che fa solo tre squilli", "una segreteria che risponde in russo", "un fax arrabbiato", "un tono a 2600 che non dovrebbe esserci", "un respiro, e poi la portante", "una voce che legge numeri"],
  sogno: ["una casa col giardino", "un modem che non cade", "due settimane al mare", "aprire una sala giochi", "sparire per un mese", "imparare il basso"],
  gioco: ["quel labirinto", "il simulatore di volo", "il livello dell'acqua", "scacchi contro la macchina", "il gioco coi cubetti", "l'avventura testuale col drago"],
  lingua: ["assembler", "pascal", "C", "basic", "perl", "una lingua che ho inventato io"],
};
/** Quello di cui si parla sempre, dovunque. */
const TALK: string[] = [
  "qui a {city} {meteo}. {coda}", "{meteo} da {tempo}, {coda}", "sono le {ora} e sto mangiando {cibo}", "{verso}, {umore}", "{parente} {guaio}. {perso}", "qualcuno di {city} in canale?",
  "ho scaricato {cosa}. {tempo}. {pentito}", "cerco {pezzo}, pago in {cibo}", "stasera {film}, e poi a letto. forse.", "ho sognato {org}. pessimo segno.", "chi mi spiega perché {parente} {guaio} ogni volta che sto al 98%",
  "{gioco}: bloccato da {tempo}, si accettano consigli", "vorrei {sogno}. invece ho {pezzo}.", "sto scrivendo una cosa in {lingua}. non funziona, ma è bellissima", "ho chiamato un numero a caso: {tele}",
  "a {city} hanno chiuso l'ultima cabina della mia via", "{verso}, ma solo io sento {tele}?", "ho {pezzo} che fuma. è normale?", "la linea oggi va a {modem}, quando va", "{pezzo} in regalo a chi passa da {city}",
  "domani giuro che esco. {meteo_neg}", "/me mangia {cibo} davanti al monitor", "/me guarda fuori: {meteo}", "/me ha di nuovo la portante", "/me ha perso la portante e la pazienza", "/me cerca {pezzo} sotto il letto",
  "{other}, ma tu dormi mai?", "{other}: ti ho lasciato un messaggio sulla bbs", "saluti da {city} a chi è sveglio", "ore {ora}, tutto tranquillo. troppo.", "ho contato gli scatti: conviene il piccione viaggiatore",
  "il mio {modem} fa un rumore nuovo", "avete visto {film}? {giudizio}", "ho trovato {pezzo} nel cassonetto. funziona meglio del mio", "{parente} mi ha chiesto se internet chiude a natale", "ho cambiato suoneria alla portante. adesso fa più paura",
];
const EXTRA: Record<string, string[]> = {
  coda: ["restiamo in casa", "perfetto per scaricare", "il cavo in strada farà i capricci", "chi esce è perduto", "ma tanto chi esce", "il gatto è offeso", "le finestre vibrano"],
  perso: ["persi 40 minuti di download", "ricomincio da capo", "addio 97%", "addio portante", "non ho parole", "è la terza volta oggi"],
  pentito: ["ne valeva la pena? no", "ne valeva la pena", "era la versione tedesca", "era corrotto", "il disco è pieno", "e adesso non so aprirlo"],
  giudizio: ["mah", "da vedere due volte", "il computer sbaglia di proposito, dai", "lasciate stare", "ho pianto, ma non ditelo in giro"],
};
/** Il lavoro entra in canale con chi lo fa. */
const JOBS: Record<string, string[]> = {
  bar: ["stasera al bancone uno ha pagato con una scheda telefonica", "chi beve da solo racconta sempre due storie", "ho chiuso il bar alle {ora}, e sono ancora qui"],
  taxi: ["ho portato uno a {org}: non ha detto una parola, e ha lasciato una mancia assurda", "tutta {city} in taxi oggi, {meteo}", "un cliente ha dimenticato {pezzo} sul sedile"],
  guardia: ["turno di notte finito. ho visto due volpi e un direttore", "dodici monitor, zero ladri, un gatto", "alle tre di notte i corridoi parlano"],
  custode: ["mi hanno dato settantadue chiavi e nessuna etichetta", "qualcuno lascia sempre la luce accesa al quarto piano, e il quarto piano è chiuso"],
  centralino: ["oggi 400 telefonate, 390 erano numeri sbagliati", "una signora mi ha chiesto di passarle il 1987", "io le centrali le riconosco dal clic"],
  reti: ["il problema era il cavo. è sempre il cavo", "ho riavviato mezzo palazzo e nessuno se n'è accorto", "chi ha messo un server nello sgabuzzino delle scope?"],
  analista: ["ho trovato la password dell'amministratore su un post-it. era «password»", "tremila righe di log per scoprire che era la stampante"],
  agente: ["oggi solo scartoffie, e una bicicletta ritrovata", "mi leggo i verbali e mi viene da piangere"],
  giornalista: ["il pezzo era pronto, poi hanno chiamato da {org}", "mi hanno tagliato dodici righe, le uniche vere"],
  dj: ["stanotte in pista c'erano sei persone, e ballavano come sessanta", "ho perso un disco introvabile. cioè: adesso è introvabile davvero"],
  musicista: ["abbiamo provato in una lavanderia. acustica perfetta", "mi si è rotta una corda a metà del ritornello"],
  matricola: ["domani ho l'esame e sto qui", "ho dormito a lezione e mi ha svegliato l'applauso", "la mensa oggi ha superato sé stessa. in peggio"],
  docente: ["ho corretto trenta compiti, uno era una ricetta", "mi hanno chiesto a cosa serve studiare. ho cambiato argomento"],
  corriere: ["quattordici consegne, tre cani, una caduta", "un pacco per {org}: ticchettava. era una sveglia"],
  porto: ["oggi un container vuoto pesava due tonnellate. io non ho visto niente", "gru ferma per il vento, si gioca a carte"],
  elettronica: ["ho venduto {pezzo} a uno che voleva un tostapane", "vendo cavi, compro pazienza"],
  corsia: ["turno doppio. ho cenato con un flan alle quattro", "in corsia di notte si parla sottovoce, e si dice la verità"],
  chef: ["sessanta coperti e la cucina a quaranta gradi", "un cliente ha chiesto il sale. ho pianto in cella frigorifera"],
  camion: ["fermo in dogana da {tempo}", "autostrada vuota, radio accesa, {meteo}"],
  senza: ["quarto colloquio della settimana. il quinto è domani", "mi hanno detto «le faremo sapere». lo so già"],
  contabile: ["i conti tornano. è questo che mi preoccupa", "ho trovato un centesimo di troppo, e sono qui dalle otto"],
  metro: ["oggi la linea si è fermata per un piccione", "ultimo treno: tre passeggeri, tutti addormentati"],
};
const LORE: Record<string, string[]> = {
  phreak: ["trovato {tele} a {city}", "chi ha ancora un fischietto buono? il mio è stonato", "la centrale di {city} ha cambiato clic", "ho registrato il tono di {org}: lo metto sulla bbs", "le cabine di {city} accettano ancora le monete vecchie", "con {pezzo} e un po' di pazienza si fa una scatola di qualunque colore", "stanotte {tele}, per {tempo}", "un tecnico mi ha regalato un quaderno di numeri. metà non rispondono, l'altra metà sì"],
  warez: ["qualcuno ha la parte 7 di 12?", "cerco {cosa}, offro {cosa}", "il crack funziona, il gioco no", "{cosa}: caricato. usatelo per il bene", "chi ha messo {virus} dentro il disco 3?", "l'intro è più bella del programma, come sempre", "ratio 1:3, e non piangete", "a {modem} ci metto {tempo}. ne parliamo domani"],
  chat: [],
  main: ["{org} ha messo un altro firewall. contenti loro", "qualcuno ha notizie di {relay}? oggi rimbalza male", "su {relay} si balla", "{org}: chi lavora lì sa che il venerdì non risponde nessuno", "gira {virus}, occhio ai dischetti"],
  red: ["{org} di notte dorme. non dico altro", "{relay} pulito, almeno fino a stasera", "chi è passato da {org} poteva almeno spegnere la luce", "cerco compagnia per {org}, niente eroi", "non usate due volte lo stesso relay. non voglio ripeterlo"],
  blue: ["{org}: tre accessi strani, sto guardando", "chi copre il turno su {org}?", "{relay} è troppo silenzioso", "ho sistemato i log di {org}. qualcuno li aveva pettinati", "se vedete {virus}, scrivetemi subito"],
};
const GOSSIP = ["avete sentito? a {gcity} {gwho} {gtext}", "da {gcity} dicono che {gwho} {gtext}", "{gwho} {gtext}. giuro.", "a {gcity} non si parla d'altro: {gwho} {gtext}"];
const TALES = ["a {gcity} sta succedendo qualcosa: {gtext}", "storia vera, da {gcity}: {gtext}", "me l'hanno raccontata a {gcity}. {gtext}"];

/** Scambi di battute fra due o tre persone. A, B e C sono chi parla. */
const DIALOGS: string[][] = [
  ["A:qualcuno ha {pezzo}?", "B:io ne ho due", "A:quanto?", "B:un favore. grosso.", "A:allora tengo quello rotto"],
  ["A:{parente} {guaio}", "B:di nuovo?", "A:di nuovo", "B:compra una seconda linea", "A:compra una seconda famiglia, costa meno"],
  ["A:sono al 97% di {cosa}", "B:non dirlo", "A:98", "B:NON DIRLO", "A:…{perso}"],
  ["A:che si fa stasera?", "B:{film}", "A:l'ho visto", "B:l'abbiamo visto tutti. si riguarda"],
  ["A:a {city} {meteo}", "B:qui da me {altro}", "C:qui non lo so, non apro la finestra da martedì"],
  ["A:{gioco}, sono ancora lì", "B:hai provato la leva a sinistra?", "A:quale leva", "B:ecco"],
  ["A:ho finito il programma in {lingua}", "B:cosa fa?", "A:conta fino a dieci", "B:e poi?", "A:e poi si blocca al sette"],
  ["A:stanotte ho sentito {tele}", "B:che ora era?", "A:le tre", "B:anch'io. alle tre.", "C:smettetela"],
  ["A:{other}, mi devi ancora {pezzo}", "B:te l'ho dato", "A:quello era rotto", "B:infatti, te l'ho dato"],
  ["A:ho un colloquio domani", "B:vestito?", "A:sì, pensavo di andarci così", "B:intendevo giacca", "A:ah"],
  ["A:{capo} {rottura}", "B:da noi uguale", "C:da noi peggio: ascolta quando gli parli"],
  ["A:ma {org} ha davvero cambiato sistema?", "B:ha cambiato il colore dello schermo", "A:quindi sì"],
  ["A:sapete che ore sono da me? le {ora}", "B:e che ci fai qui", "A:la stessa cosa che fai tu", "B:touché"],
  ["A:vendo {pezzo}, usato una volta", "B:e perché lo vendi?", "A:perché l'ho usato una volta"],
  ["A:chi conosce una bbs dalle parti di {city}?", "B:ce n'era una, il sysop si è sposato", "A:condoglianze", "B:alla bbs"],
  ["A:mi hanno staccato la luce", "B:e come scrivi?", "A:dal vicino", "B:e lui?", "A:dorme. credo."],
  ["A:il mio gatto ha imparato a chiudere la connessione", "B:il mio a rispondere al telefono", "C:il mio modera un canale"],
  ["A:/me ha dormito tre ore", "B:/me due", "C:/me non capisce la domanda"],
  ["A:ho trovato {pezzo} per strada", "B:lascialo lì", "A:troppo tardi", "B:fuma?", "A:un po'"],
  ["A:come si dice «grazie» in {lingua}?", "B:non si dice. si commenta."],
  ["A:ci siamo mai visti dal vivo, noi?", "B:una volta, al mercatino di {city}", "A:eri quello col cappello?", "B:ero il cappello"],
  ["A:{org} mi ha chiamato", "B:per il lavoro?", "A:per dirmi di smettere di chiamare"],
  ["A:sto cercando di uscire", "B:da cosa", "A:dall'editor"],
  ["A:domani smetto col caffè", "B:l'hai detto ieri", "A:ieri non era domani"],
  ["A:quanto fa di scatti una chiamata a {city}?", "B:dipende: hai un rene di scorta?"],
  ["A:ho {tempo} libere e nessuna idea", "B:ordina i dischetti", "A:per nome o per colore?", "B:per rimpianto"],
  ["A:secondo voi ci ascoltano?", "B:spero di sì, ho detto una cosa intelligente prima", "C:quando?"],
  ["A:qualcuno ha visto {other}?", "B:è qui, ma fa finta di niente", "A:come sempre"],
];
const METEO: Record<string, string[]> = {
  sereno: ["c'è un cielo assurdo", "si vedono le stelle", "neanche una nuvola"], nuvole: ["è tutto grigio", "cielo di piombo", "nuvole basse come il mio umore"], pioggia: ["piove", "viene giù che è un piacere", "piove da ieri"],
  temporale: ["temporale", "tuoni da far tremare i vetri", "lampi, e io col modem acceso"], nebbia: ["non si vede niente, nebbia", "nebbia che si taglia"], neve: ["nevica", "è tutto bianco", "neve fino alle ginocchia"], vento: ["tira un vento che porta via le antenne", "vento forte"], afa: ["si muore di caldo", "caldo appiccicoso, i dissipatori piangono"],
};
const SAID: string[] = []; // le ultime cose dette: non si ripetono

function expand(t: string, u: CrowdUser, c: Ctx): string | null {
  let s = t;
  for (let i = 0; i < 6 && s.includes("{"); i += 1) {
    let bad = false;
    s = s.replace(/\{(\w+)\}/g, (_, k: string) => {
      switch (k) {
        case "city": return u.city;
        case "ora": return u.clock;
        case "org": return c.org;
        case "relay": return c.relay;
        case "virus": if (!c.virus) bad = true; return c.virus ?? "";
        case "other": return c.other;
        case "meteo": return pick(METEO[u.weather] ?? METEO.nuvole!);
        case "altro": return pick(pick(Object.values(METEO)));
        case "meteo_neg": return u.weather === "sereno" ? "è un peccato, con questo cielo" : pick(METEO[u.weather] ?? METEO.nuvole!);
        case "gwho": return c.gossip?.who ?? "";
        case "gcity": return c.gossip?.city ?? "";
        case "gtext": return c.gossip?.text ?? "";
        default: return pick(G[k] ?? EXTRA[k] ?? [k]);
      }
    });
    if (bad) return null;
  }
  return s;
}
/** Una coda attaccata a una frase che può finire con o senza punto; dopo una domanda non ci sta. */
const tail = (s: string, x: string) => (/\?$/.test(s) ? s : /[.!…)]$/.test(s) ? `${s} ${x}` : `${s}, ${x}`);
/** Il modo di scrivere di ognuno. */
function voice(s: string, u: CrowdUser): string {
  if (s.startsWith("/me")) return s;
  const r = Math.random();
  switch (u.temper) {
    case "secco": return s.split(". ")[0]!.replace(/\.$/, "");
    case "ciarla": return r < 0.35 ? `${pick(["allora sentite", "vi racconto", "non ci crederete", "aspettate aspettate"])}: ${s}` : s;
    case "guardingo": return r < 0.25 ? pick([`${s} (e chi legge legga)`, tail(s, "ma non ho detto niente"), `${s} (log spenti, vero?)`]) : s;
    case "allegro": return r < 0.5 ? `${s} ${pick([":)", ":D", "lol", "ahah", ";)", "=)"])}` : s;
    case "fretta": return s.replace(/\bperché\b/g, "xké").replace(/\bnon\b/g, "nn").replace(/\bcomunque\b/g, "cmq").replace(/\bche\b/g, "ke").replace(/\bper\b/g, "x");
    case "blu": return r < 0.4 ? `${s.replace(/[.!?]$/, "")}…` : s;
    case "fiero": return r < 0.3 ? tail(s, pick(["e lo dico io.", "come sempre.", "fidatevi."])) : s;
    case "curioso": return r < 0.3 ? tail(s, pick(["e da voi?", "a voi succede?", "qualcuno sa perché?"])) : s;
    default: return s;
  }
}
const fresh = (s: string) => {
  if (SAID.includes(s)) return false;
  SAID.push(s);
  if (SAID.length > 400) SAID.shift();
  return true;
};
/** Una riga di una persona, in un canale. */
export function chatLine(u: CrowdUser, lore: string, c: Ctx): string {
  for (let i = 0; i < 12; i += 1) {
    const r = Math.random();
    const special = LORE[lore] ?? LORE.main!;
    const pool = c.gossip && r < 0.12 ? (c.gossip.tone === "storia" ? TALES : GOSSIP) : r < 0.24 && JOBS[u.trade] ? JOBS[u.trade]! : r < 0.55 && special.length ? special : TALK;
    const s = expand(pick(pool), u, c);
    if (!s) continue;
    const v = voice(s, u);
    if (fresh(v)) return v;
  }
  return "…";
}
/** Uno scambio di battute: chi, cosa, e dopo quanto (in ms). */
export function dialog(us: CrowdUser[], c: Ctx): { nick: string; text: string; wait: number }[] {
  const pool = DIALOGS.filter((d) => (us.length >= 3 || !d.some((l) => l.startsWith("C:"))));
  for (let i = 0; i < 8; i += 1) {
    const d = pick(pool);
    const out: { nick: string; text: string; wait: number }[] = [];
    let wait = 0;
    for (const l of d) {
      const u = us["ABC".indexOf(l[0]!)]!;
      const s = expand(l.slice(2), u, { ...c, other: us[l[0] === "A" ? 1 : 0]!.handle });
      if (s === null) break;
      out.push({ nick: u.handle, text: s, wait });
      wait += 2500 + Math.random() * 5500 + s.length * 45;
    }
    if (out.length === d.length && fresh(out.map((x) => x.text).join("|"))) return out;
  }
  return [];
}
/** Quando gli scrivi in privato, o lo chiami per nome. */
export function answer(u: CrowdUser, text: string, trust: number, first: boolean, c: Ctx): string {
  const t = text.toLowerCase();
  const say = (l: string[]) => voice(expand(pick(l), u, c) ?? "…", u);
  if (/\b(ciao|salve|hey|ehi|hi|hello|buongiorno|buonasera)\b/.test(t)) return say(first ? ["ciao. ci conosciamo?", "ehi. nick nuovo, eh?", "ciao! da dove chiami?"] : ["rieccoti", "ciao! qui {meteo}", "ehi, ti aspettavo", "ciao. sto mangiando {cibo}, dimmi"]);
  if (/lavor|mestiere|job|work/.test(t)) return u.job ? say([`lavoro da ${u.job}. non farmi dire altro`, `${u.job}, da troppo tempo`]) : say(["lavoro quando capita", "in giro per {city}, più che altro"]);
  if (/dove|where|citt/.test(t)) return say(["{city}. qui sono le {ora}", "chiamo da {city}, e tu?", "{city}, {meteo}"]);
  if (/password|segret|colpo|hack|entrare/.test(t)) return say(trust >= 30 ? ["qui no. cercami di persona, a {city}", "ne parliamo a voce, che è meglio"] : ["e tu chi saresti?", "non so di cosa parli", "sbagliato persona", "bel tentativo"]);
  if (/grazie|thanks/.test(t)) return say(["figurati", "di niente", "la prossima la offri tu", "ricordatelo"]);
  if (/\?$/.test(t)) return say(["boh, bella domanda", "chiedi a {other}, io so solo di {pezzo}", "secondo me sì. o no.", "dipende", "fammi finire {cibo} e ti dico", "ne so quanto te", "l'ho letto da qualche parte, ma non ricordo dove"]);
  return say(["ah sì?", "raccontami", "anche qui, uguale", "aspetta, ho {parente} al telefono", "ahah", "vero. {coda}", "ti capisco", "mi hai fatto venire in mente {gioco}", "{verso}…", "torno fra {tempo}"]);
}
