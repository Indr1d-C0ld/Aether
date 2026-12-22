// «Mentre non c'eri»: il riassunto al rientro, e che cosa merita una notifica sul telefono.
// Quasi tutto quello che capita a chi è scollegato gli arriva già per posta: il riassunto la ordina per importanza, la
// confronta con una fotografia scattata all'uscita (conto, calore, territori) e aggiunge le notizie che contano.

/** Sotto quest'assenza non c'è niente da raccontare. */
export const AWAY_MIN = 60 * 60_000;

export type AwayKind = "danger" | "money" | "people" | "quiet";
export type AwayItem = { kind: AwayKind; at: number; from: string; subject: string; mail: string };
export type AwayReport = {
  from: number;
  to: number;
  /** quanto è cambiato; null se all'uscita non c'era una fotografia (il server si era spento di colpo) */
  delta: { credits: number; heat: number; fame: number } | null;
  items: AwayItem[];
  /** lettere oltre quelle elencate */
  more: number;
  turf: { won: string[]; lost: string[] };
  news: { at: number; text: string; you: boolean }[];
};

const DANGER = new Set(["GATEWAY", "GUARDIA DEL RETICOLO", "GUARDIA DI FINANZA", "VIGILANZA DI BORSA", "Un amico", "BACKDOOR", "BOTNET", "LABORATORIO", "BADGE", "BIOMETRIA", "SOC", "Il Mediatore"]);
const MONEY = new Set(["CONTO", "MERCATO NERO", "KEYLOGGER", "HONEYPOT"]);
const QUIET = new Set(["RETICOLO", "WAR DIALER", "DECK", "AMMINISTRAZIONE", "CASELLARIO", "CERT DEL RETICOLO", "Cronaca del Reticolo"]);

/** Che tipo di lettera è, da mittente e oggetto. */
export function awayKind(from: string, subject: string): AwayKind {
  if (/^(Bonifico stornato|Storno forzoso|Insegna sfregiata|Sei in prima pagina)/.test(subject) || / ti cerca$/.test(subject)) return "danger";
  if (/^(Passaggio su|Contro-trace riuscito)/.test(subject) || /^Taglia (eseguita|rimborsata)/.test(subject)) return "money";
  if (/^(Scaduto|Invenduto):/.test(subject)) return "quiet";
  if (DANGER.has(from)) return "danger";
  if (MONEY.has(from)) return "money";
  if (QUIET.has(from) || from === "BROKER" || from === "BACHECA") return "quiet";
  return "people"; // abitanti, crew, sfide, la talpa
}

// ---------------------------------------------------------------- notifiche
export type PushTopic = "danger" | "money" | "people";
export type PushPrefs = Record<PushTopic, boolean>;
export const PUSH_DEFAULT: PushPrefs = { danger: true, people: true, money: false };
/** Tra una notifica e l'altra passa almeno questo tempo; il resto lo racconta il riassunto. */
export const PUSH_GAP: Record<PushTopic, number> = { danger: 10 * 60_000, people: 60 * 60_000, money: 3 * 60 * 60_000 };
export const PUSH_DAY = 6;
/** Di notte (ora di chi gioca) il telefono tace. */
export const PUSH_QUIET = { from: 23, to: 8 };
export type PushView = { key: string; prefs: PushPrefs; devices: number };

type Two = { it: string; en: string };
/**
 * Il testo sta sulla schermata di blocco: dice che è successo qualcosa, non cosa. Niente nomi, indirizzi o password.
 */
export function pushText(from: string, topic: PushTopic): Two {
  if (from === "GATEWAY") return { it: "Qualcuno è entrato nel tuo gateway.", en: "Someone got into your gateway." };
  if (from === "GUARDIA DEL RETICOLO") return { it: "La Guardia del Reticolo ha qualcosa su di te.", en: "The Lattice Guard has something on you." };
  if (from === "SFIDA") return { it: "Un handle ti sfida a duello.", en: "A handle challenges you to a duel." };
  if (from.startsWith("CREW ")) return { it: "C'è un messaggio dalla crew.", en: "There's a message from the crew." };
  if (topic === "danger") return { it: "È successo qualcosa alle tue cose, e non è una buona notizia.", en: "Something happened to your things, and it isn't good news." };
  if (topic === "money") return { it: "Movimenti sul tuo conto.", en: "Activity on your account." };
  return { it: "Qualcuno sul Reticolo ti ha scritto.", en: "Someone on the Lattice wrote to you." };
}
