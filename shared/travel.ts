// I viaggi: le linee che uniscono le città, quanto durano, quanto costano, che cosa si vede dal finestrino, e le regole di chi
// porta dati in testa. Le linee di terra e di mare hanno fermate vere; i voli vanno verso gli scali grandi.
import type { StreetRow, Weather } from "./crowd.ts";

export type Kind = "treno" | "nave" | "aereo";
export const KINDS: Kind[] = ["treno", "nave", "aereo"];
export type Style = "epoca" | "notte" | "veloce" | "acciaio" | "russo" | "coloniale" | "traghetto" | "liner" | "cargo" | "battello" | "jet" | "elica";
export const STYLE_NAME: Record<Style, string> = {
  epoca: "carrozze d'epoca", notte: "treno di notte", veloce: "alta velocità", acciaio: "carrozze d'acciaio", russo: "carrozze con il samovar", coloniale: "carrozze con i ventilatori",
  traghetto: "traghetto", liner: "transatlantico", cargo: "nave da carico", battello: "battello fluviale", jet: "aereo di linea", elica: "aereo a elica",
};
/** Ogni mezzo ha il suo passo, il suo prezzo, e una cosa che gli altri non hanno. pace: quanto dura rispetto agli altri della sua specie. */
export type Sheet = { text: string; perk: string; pace: number; price: number; since: number; kmh: number; seats: number };
export const SHEET: Record<Style, Sheet> = {
  epoca: { text: "Mogano, velluto e una lampada per tavolo. Nelle curve tintinnano i bicchieri, e nessuno alza la voce.", perk: "Fra velluto e paralumi si parla volentieri: ogni chiacchierata riuscita vale 2 punti di fiducia in più.", pace: 1.1, price: 1.2, since: 1926, kmh: 140, seats: 40 },
  notte: { text: "Cuccette, luci viola, corridoi stretti. Il sonno degli altri ha un rumore tutto suo.", perk: "C'è la cuccetta: quando arrivi hai dormito, e il calore scende di 2.", pace: 1.05, price: 1, since: 1964, kmh: 160, seats: 72 },
  veloce: { text: "Bianco, silenzioso, puntuale in modo quasi offensivo. Fuori è tutto una riga.", perk: "Ci mette un terzo di tempo in meno.", pace: 0.68, price: 1.35, since: 1991, kmh: 300, seats: 512 },
  acciaio: { text: "Carrozze lucide come tostapane, con i finestrini che salgono fino al tetto.", perk: "Finestrini enormi: ogni vista dà il doppio dell'esperienza.", pace: 1, price: 1, since: 1949, kmh: 145, seats: 96 },
  russo: { text: "Tende di pizzo, pantofole ovunque, e un samovar che non si spegne dal primo viaggio.", perk: "Il tè del samovar è di tutti: offrire qualcosa non costa niente.", pace: 1.1, price: 0.85, since: 1978, kmh: 120, seats: 54 },
  coloniale: { text: "Ventilatori al soffitto, sedili di vimini, finestrini aperti. Il controllore conosce tutti per nome.", perk: "I bagagli stanno in mezzo alla gente: a frugare si trova quasi sempre qualcosa.", pace: 1.15, price: 0.8, since: 1934, kmh: 90, seats: 88 },
  traghetto: { text: "Neon, moquette e una sala giochi con la spina staccata. Odora di gasolio e di patatine.", perk: "All'imbarco si passa in fretta: i controlli rischiano molto meno di fermarti.", pace: 0.9, price: 0.9, since: 1987, kmh: 41, seats: 1200 },
  liner: { text: "Ottoni, legno lucido, un pianoforte inchiodato al pavimento. Ci si cambia per cena.", perk: "La cena è compresa per tutti, e vale il doppio dell'esperienza.", pace: 1, price: 1.3, since: 1938, kmh: 54, seats: 900 },
  cargo: { text: "Dodici cuccette sopra seimila container. Il cuoco è anche il medico.", perk: "Costa poco, e il biglietto non lo chiede quasi nessuno.", pace: 1.25, price: 0.55, since: 1971, kmh: 30, seats: 12 },
  battello: { text: "Due ponti, amache, galline, e una ruota a pale che batte il tempo.", perk: "Lungo il fiume nessuno ti trova: a ogni tratto il calore scende di 1.", pace: 1.3, price: 0.65, since: 1929, kmh: 18, seats: 140 },
  jet: { text: "Due corridoi, un film per tutti e una coperta che è sempre troppo corta.", perk: "Lassù nessuno può salire a cercarti: chi porta dati che scottano vola tranquillo.", pace: 1, price: 1, since: 1970, kmh: 910, seats: 380 },
  elica: { text: "Quattro motori, oblò tondi, e un pilota che racconta quello che vede.", perk: "Vola basso: dal finestrino si vede una cosa in più.", pace: 1, price: 0.9, since: 1952, kmh: 440, seats: 48 },
};
export const STYLES = Object.keys(SHEET) as Style[];
/** Quello che scorre fuori. */
export type Land = "campi" | "colline" | "alpi" | "taiga" | "steppa" | "deserto" | "savana" | "giungla" | "risaie" | "costa" | "mare" | "isole" | "ghiaccio" | "fiume";
export const LANDS: Land[] = ["campi", "colline", "alpi", "taiga", "steppa", "deserto", "savana", "giungla", "risaie", "costa", "mare", "isole", "ghiaccio", "fiume"];

/** legs: per ogni tratto fra due fermate, i paesaggi che si attraversano, nell'ordine dell'andata. */
export type Line = { id: string; kind: "treno" | "nave"; style: Style; name: string; stops: string[]; legs: Land[][] };
const L = (id: string, kind: Line["kind"], style: Style, name: string, stops: string, ...legs: string[]): Line => ({ id, kind, style, name, stops: stops.split(" · "), legs: legs.map((x) => x.split(" ") as Land[]) });
export const LINES: Line[] = [
  L("sud", "treno", "notte", "Sud Express", "Londra · Parigi · Madrid · Lisbona", "campi costa campi", "campi colline costa alpi", "deserto colline campi"),
  L("oriente", "treno", "epoca", "Espresso d'Oriente", "Parigi · Vienna · Bucarest · Istanbul", "campi colline alpi", "campi taiga alpi", "campi colline costa"),
  L("palatino", "treno", "notte", "Palatino", "Parigi · Milano · Roma", "campi alpi", "campi colline costa"),
  L("nord", "treno", "veloce", "Nord Express", "Parigi · Amsterdam · Berlino · Stoccolma", "campi", "campi taiga", "costa taiga"),
  L("brennero", "treno", "notte", "Notturno del Brennero", "Roma · Vienna · Berlino", "colline alpi", "colline taiga campi"),
  L("estovest", "treno", "russo", "Est-Ovest", "Amsterdam · Berlino · Varsavia · Mosca", "campi", "taiga campi", "campi taiga"),
  L("egeo", "treno", "coloniale", "Freccia dell'Egeo", "Atene · Istanbul · Bucarest · Kiev · Mosca", "costa colline", "colline campi", "colline steppa", "campi taiga"),
  L("tolstoj", "treno", "russo", "Tolstoj", "Helsinki · Mosca", "taiga ghiaccio taiga"),
  L("transiberiana", "treno", "russo", "Transiberiana", "Mosca · Novosibirsk · Pechino", "taiga alpi taiga", "taiga ghiaccio steppa deserto alpi"),
  L("turksib", "treno", "russo", "Turksib", "Novosibirsk · Almaty · Tashkent", "steppa", "alpi steppa"),
  L("seta", "treno", "coloniale", "Via della Seta", "Istanbul · Teheran · Tashkent · Almaty · Pechino", "colline alpi", "deserto", "steppa alpi", "steppa deserto alpi"),
  L("tauro", "treno", "epoca", "Espresso del Tauro", "Istanbul · Il Cairo", "colline alpi costa deserto"),
  L("dune", "treno", "acciaio", "Espresso delle dune", "Il Cairo · Riad · Dubai", "deserto costa deserto", "deserto costa"),
  L("indo", "treno", "coloniale", "Posta dell'Indo", "Teheran · Karachi · Delhi", "deserto alpi deserto", "deserto risaie"),
  L("frontiera", "treno", "coloniale", "Posta di frontiera", "Mumbai · Delhi · Dacca", "colline savana", "risaie fiume risaie"),
  L("tigre", "treno", "epoca", "Tigre d'oro", "Dacca · Bangkok · Singapore", "risaie giungla alpi risaie", "giungla costa giungla"),
  L("drago", "treno", "veloce", "Drago di ferro", "Bangkok · Hong Kong · Shanghai · Pechino", "risaie giungla alpi costa", "risaie colline", "risaie campi"),
  L("proiettile", "treno", "veloce", "Proiettile", "Osaka · Tokyo", "risaie alpi costa"),
  L("laghi", "treno", "acciaio", "Riva dei laghi", "New York · Toronto · Chicago", "colline costa", "campi costa"),
  L("adirondack", "treno", "acciaio", "Adirondack", "New York · Montréal", "colline taiga"),
  L("canadese", "treno", "acciaio", "Il Canadese", "Montréal · Toronto · Vancouver", "campi taiga", "taiga steppa alpi"),
  L("zefiro", "treno", "acciaio", "Zefiro", "Chicago · Denver · Los Angeles", "campi steppa", "alpi deserto"),
  L("cometa", "treno", "notte", "Cometa d'argento", "New York · Atlanta · Miami", "campi colline", "campi costa"),
  L("tramonto", "treno", "notte", "Tramonto", "Miami · Houston · Los Angeles", "costa giungla", "steppa deserto"),
  L("costa", "treno", "acciaio", "Luce di costa", "Los Angeles · Vancouver", "costa colline taiga"),
  L("azteca", "treno", "coloniale", "Aquila azteca", "Houston · Città del Messico", "steppa deserto alpi"),
  L("argento", "treno", "epoca", "Treno d'argento", "Buenos Aires · San Paolo · Rio de Janeiro", "steppa colline", "giungla costa"),
  L("transandino", "treno", "coloniale", "Transandino", "Buenos Aires · Santiago", "steppa deserto alpi"),
  L("ande", "treno", "coloniale", "Espresso delle Ande", "Caracas · Bogotá · Lima", "giungla alpi", "alpi giungla deserto"),
  L("capo", "treno", "epoca", "Dal Cairo al Capo", "Il Cairo · Addis Abeba · Nairobi · Johannesburg", "deserto fiume alpi", "savana", "savana colline savana"),
  L("benguela", "treno", "coloniale", "Benguela", "Johannesburg · Luanda · Kinshasa", "savana deserto savana", "savana giungla"),
  L("sahel", "treno", "coloniale", "Vento del Sahel", "Casablanca · Dakar · Accra · Lagos", "costa deserto", "savana", "giungla costa"),
  L("pacifico", "treno", "acciaio", "Indiano-Pacifico", "Sydney · Perth", "colline deserto"),
  L("australe", "treno", "notte", "Aurora australe", "Brisbane · Sydney · Melbourne", "costa colline", "campi colline"),
  L("irlanda", "nave", "traghetto", "Traghetto d'Irlanda", "Dublino · Londra", "costa mare costa"),
  L("baltico", "nave", "traghetto", "Stella del Baltico", "Stoccolma · Helsinki", "isole ghiaccio isole"),
  L("levante", "nave", "traghetto", "Levante", "Roma · Atene · Il Cairo", "mare isole", "isole mare"),
  L("ercole", "nave", "traghetto", "Colonne d'Ercole", "Roma · Casablanca · Lisbona", "mare isole mare costa", "costa mare"),
  L("atlantico", "nave", "liner", "Regina d'Atlantico", "Londra · New York", "costa mare ghiaccio mare"),
  L("alisei", "nave", "liner", "Rotta degli alisei", "Lisbona · Dakar · Rio de Janeiro", "mare isole mare", "mare isole mare"),
  L("caraibi", "nave", "cargo", "Zucchero e rum", "Miami · L'Avana · Caracas", "costa mare", "isole mare"),
  L("casiquiare", "nave", "battello", "Battello del Casiquiare", "Caracas · Manaus", "costa fiume fiume"),
  L("humboldt", "nave", "cargo", "Corrente di Humboldt", "Los Angeles · Lima · Santiago", "costa mare isole mare", "costa mare"),
  L("guinea", "nave", "cargo", "Golfo di Guinea", "Lagos · Kinshasa · Luanda", "mare fiume", "fiume costa"),
  L("perle", "nave", "cargo", "Via delle perle", "Dubai · Karachi · Mumbai", "isole mare", "mare costa"),
  L("monsone", "nave", "liner", "Monsone", "Nairobi · Mumbai · Singapore", "costa mare", "mare isole"),
  L("stretto", "nave", "cargo", "Vento dello Stretto", "Singapore · Giacarta · Perth", "isole", "isole mare"),
  L("giada", "nave", "traghetto", "Mare di giada", "Singapore · Manila · Hong Kong", "isole mare isole", "mare isole"),
  L("giallo", "nave", "traghetto", "Mar Giallo", "Shanghai · Seul · Osaka", "mare isole", "isole mare isole"),
  L("ventitre", "nave", "liner", "Regina del Pacifico", "Tokyo · Los Angeles", "costa mare mare mare"),
  L("tasman", "nave", "liner", "Stella di Tasman", "Sydney · Auckland", "costa mare isole"),
];
export const lineById = new Map(LINES.map((l) => [l.id, l]));

/** Gli scali grandi: da ogni città si vola verso i due più vicini, e fra scali vicini. */
export const HUBS: Record<string, string[]> = {
  "New York": ["Londra", "Los Angeles", "Miami", "Dakar"], "Los Angeles": ["New York", "Tokyo", "Miami", "Sydney"], Miami: ["New York", "San Paolo", "Los Angeles"], "San Paolo": ["Miami", "Dakar", "Johannesburg"],
  Londra: ["New York", "Mosca", "Dubai", "Dakar"], Mosca: ["Londra", "Pechino", "Dubai"], Dakar: ["Londra", "New York", "San Paolo", "Johannesburg"], Johannesburg: ["Dakar", "Dubai", "San Paolo", "Sydney"],
  Dubai: ["Londra", "Mosca", "Johannesburg", "Singapore"], Pechino: ["Mosca", "Tokyo", "Singapore"], Tokyo: ["Los Angeles", "Pechino", "Singapore", "Sydney"], Singapore: ["Dubai", "Pechino", "Tokyo", "Sydney"], Sydney: ["Singapore", "Tokyo", "Los Angeles", "Johannesburg"],
};
/** Dove si trova ogni scalo, visto dall'alto: serve a chi guarda giù. */
export const NEAR_LAND: Record<string, Land> = {
  "Il Cairo": "deserto", Dubai: "deserto", Riad: "deserto", Teheran: "deserto", Karachi: "deserto", Lima: "deserto", Casablanca: "deserto", Denver: "alpi", Santiago: "alpi", "Bogotá": "alpi", Almaty: "alpi", Tashkent: "steppa", Novosibirsk: "taiga", Mosca: "taiga", Helsinki: "taiga",
  Stoccolma: "taiga", "Montréal": "taiga", Vancouver: "taiga", Manaus: "giungla", Kinshasa: "giungla", Lagos: "giungla", Accra: "giungla", Singapore: "giungla", Giacarta: "giungla", Manila: "giungla", Caracas: "giungla", Nairobi: "savana", Johannesburg: "savana", "Addis Abeba": "savana",
  Dakar: "savana", Luanda: "savana", Perth: "savana", Bangkok: "risaie", Dacca: "risaie", Shanghai: "risaie", Osaka: "risaie", Tokyo: "risaie", Seul: "risaie", "Hong Kong": "costa", Miami: "costa", "Los Angeles": "costa", Sydney: "costa", "Rio de Janeiro": "costa", "L'Avana": "costa",
  Lisbona: "costa", Atene: "costa", Mumbai: "costa", Auckland: "colline", Istanbul: "colline", Roma: "colline", "Città del Messico": "alpi", Houston: "steppa", "Buenos Aires": "steppa", Kiev: "steppa",
};
export const nearLand = (city: string): Land => NEAR_LAND[city] ?? "campi";

// ------------------------------------------------------------------ tempi e prezzi
type XY = { x: number; y: number };
/** La strada più corta fra due punti della carta, che a est ricomincia da ovest. */
export const span = (a: XY, b: XY) => { const dx = Math.abs(a.x - b.x); return Math.hypot(Math.min(dx, 320 - dx), a.y - b.y); };
export const HALT = 30_000;
/** Quanto dura un tratto, in millisecondi veri: qualche minuto, e intanto si può fare altro. */
export const legMs = (k: Kind, d: number, pace = 1) => Math.round((k === "treno" ? 2.2 + d * 0.075 : k === "nave" ? 2.6 + d * 0.055 : 2.4 + d * 0.022) * pace * 60_000);
export const fare = (k: Kind, d: number, price = 1) => Math.max(10, Math.round(((k === "treno" ? 15 + d * 1.6 : k === "nave" ? 12 + d * 1.2 : 90 + d * 2.2) * price) / 5) * 5);
export type Cls = "seconda" | "prima" | "senza";
export const CLASSES: Record<Cls, { label: string; what: string }> = {
  seconda: { label: "Seconda", what: "Un posto a sedere, e chi capita accanto." },
  prima: { label: "Prima", what: "Controlli distratti, sedili larghi, caffè compreso." },
  senza: { label: "Senza biglietto", what: "Gratis, finché non passa chi controlla." },
};
export const clsFare = (c: Cls, n: number) => (c === "senza" ? 0 : c === "prima" ? Math.round((n * 2.4) / 5) * 5 : n);

// ------------------------------------------------------------------ il corriere
export const JOBS_DAY = 3;
/** Quanti giga stanno in testa, e quanto costa farcene stare di più. */
export const IMPLANTS = [{ cap: 80, cost: 0, name: "Impianto di serie" }, { cap: 160, cost: 1200, name: "Raddoppiatore" }, { cap: 320, cost: 4200, name: "Impianto da ambasciata" }] as const;
export const OVER = 2; // fin dove si può forzare un impianto
export const payOf = (d: number, size: number, hot: boolean) => Math.round(((110 + d * 2.6 + size * 0.9) * (hot ? 1.5 : 1)) / 10) * 10;
/** Le immagini della chiave: tre, viste una volta sola quando ti caricano i dati. */
export const KEYS: Record<string, string> = {
  luna: "La luna", squalo: "Uno squalo", gatto: "Un gatto nero", pagoda: "Una pagoda", delfino: "Un delfino", piramide: "Una piramide", occhio: "Un occhio", rosa: "Una rosa", teschio: "Un teschio", ombrello: "Un ombrello", cabina: "Una cabina telefonica", robot: "Un robot",
  faro: "Un faro", satellite: "Un satellite", mano: "Una mano aperta", ciliegie: "Due ciliegie", chiave: "Una chiave", orologio: "Un orologio", maschera: "Una maschera", farfalla: "Una farfalla", floppy: "Un floppy", carro: "Un carro armato", nota: "Una nota", fulmine: "Un fulmine",
};
export const KEY_IDS = Object.keys(KEYS);
export const GRID = 9;

// ------------------------------------------------------------------ che cosa si vede dal finestrino
export type Sight = { id: string; label: string; on: Kind[]; lands: Land[] | null; night?: boolean; sky?: Weather[]; w: number; text: string };
const V = (id: string, label: string, on: string, lands: string, w: number, text: string, o: { night?: boolean; sky?: Weather[] } = {}): Sight => ({ id, label, on: on.split(" ") as Kind[], lands: lands === "*" ? null : (lands.split(" ") as Land[]), w, text, ...o });
export const SIGHTS: Sight[] = [
  V("mongolfiere", "Tre mongolfiere", "treno", "campi colline steppa savana deserto", 3, "Nessuno a bordo saluta. Sono troppo in alto, o troppo felici.", { night: false, sky: ["sereno", "nuvole"] }),
  V("castello", "Un castello", "treno", "colline alpi", 4, "Una torre sola con la luce accesa."),
  V("viadotto", "Un viadotto in pietra", "treno", "colline alpi campi", 3, "Un altro treno lo attraversa, piccolissimo."),
  V("mulini", "Mulini a vento", "treno", "campi", 4, "Girano tutti alla stessa velocità, tranne uno."),
  V("cervo", "Un cervo", "treno", "taiga alpi", 4, "Guarda passare il treno come si guarda la televisione."),
  V("lupi", "Un branco di lupi", "treno", "taiga ghiaccio steppa", 2, "Corrono accanto ai binari, e per un po' vincono loro.", { night: true }),
  V("renne", "Le renne", "treno nave", "ghiaccio taiga", 3, "Attraversano senza guardare. Hanno la precedenza."),
  V("cavalli", "Cavalli liberi", "treno", "steppa campi", 4, "Il vento, con le zampe."),
  V("cammelli", "Una carovana", "treno", "deserto", 4, "Undici cammelli e una radio a pile."),
  V("miraggio", "Un miraggio", "treno", "deserto", 2, "Una città che sulle carte non c'è. Poi non c'è più nemmeno fuori.", { night: false, sky: ["sereno", "afa", "vento"] }),
  V("giraffe", "Le giraffe", "treno", "savana", 4, "Tre colli sopra le acacie, fermi come gru."),
  V("elefanti", "Gli elefanti", "treno nave", "savana giungla fiume", 3, "Il più piccolo tiene la coda di quello davanti."),
  V("fenicotteri", "Mille fenicotteri", "treno nave", "savana costa fiume", 3, "Si alzano tutti insieme: per un attimo il cielo è rosa.", { night: false }),
  V("tempio", "Un tempio nella giungla", "treno nave", "giungla risaie fiume", 3, "Gli alberi se lo stanno riprendendo un gradino alla volta."),
  V("bufali", "I bufali nella risaia", "treno", "risaie", 4, "Fermi nell'acqua, con un airone sulla schiena."),
  V("lanterne", "Le lanterne", "treno nave", "risaie fiume costa", 2, "Centinaia di luci che salgono piano. Ognuna è un nome.", { night: true, sky: ["sereno", "nuvole", "afa"] }),
  V("vulcano", "Un vulcano", "treno nave", "isole alpi costa giungla", 2, "Fuma. Ha l'aria di chi ha appena finito di dire qualcosa."),
  V("antenne", "Le grandi antenne", "treno", "deserto steppa campi colline", 3, "Dodici paraboloidi girati dalla stessa parte, in ascolto."),
  V("merci", "Un merci senza fine", "treno", "*", 3, "Centoquattro vagoni. Li hanno contati tutti."),
  V("faro", "Un faro", "treno nave", "costa isole ghiaccio", 4, "Un giro di luce, e per un secondo si vede tutto."),
  V("balena", "Una balena", "nave", "mare ghiaccio isole", 3, "Prima lo sbuffo, poi la coda, poi niente per venti minuti."),
  V("delfini", "I delfini", "nave", "mare costa isole", 4, "Uno di loro ti ha guardato. Nessuno a bordo ti crede.", { night: false }),
  V("volanti", "Pesci volanti", "nave", "mare isole", 3, "Escono dall'acqua, ci ripensano, rientrano."),
  V("iceberg", "Un iceberg", "nave", "ghiaccio", 4, "Azzurro dentro, come se qualcuno avesse lasciato la luce accesa."),
  V("relitto", "Un relitto", "nave", "costa isole mare", 2, "Il nome sulla prua si legge ancora a metà."),
  V("giunca", "Una giunca", "nave", "isole costa fiume mare", 3, "Vele rosse, nessun motore, un'antenna."),
  V("oche", "Uno stormo", "treno aereo nave", "*", 4, "Una freccia perfetta, con una che resta sempre indietro.", { night: false }),
  V("aurora", "L'aurora", "treno nave aereo", "ghiaccio taiga mare campi alpi steppa", 2, "Nessuno parla. Tutti con il naso in su.", { night: true, sky: ["sereno", "nuvole", "vento"] }),
  V("cadente", "Una stella cadente", "treno nave aereo", "*", 3, "Hai espresso un desiderio. Riguarda la banda.", { night: true, sky: ["sereno", "vento"] }),
  V("fulmini", "Un temporale lontano", "treno nave aereo", "*", 3, "Lampi senza rumore, dietro a tutto il resto.", { sky: ["temporale", "pioggia", "nuvole", "afa"] }),
  V("arcobaleno", "Un arcobaleno", "treno nave aereo", "*", 3, "Comincia da qualche parte e finisce dove non ci si ferma.", { night: false, sky: ["pioggia", "temporale", "nuvole"] }),
  V("dirigibile", "Un dirigibile", "treno nave aereo", "*", 2, "Lento, enorme, con una pubblicità di dieci anni fa."),
  V("jumbo", "Un altro aereo", "aereo", "*", 4, "Vi incrociate per tre secondi: duecento finestrini, duecento facce."),
  V("satellite", "Un satellite che cade", "treno nave aereo", "*", 1, "Una riga arancione che si spezza in cinque. Qualcuno, da qualche parte, ha perso la linea.", { night: true }),
  V("cime", "Le cime sopra le nuvole", "aereo", "*", 3, "Isole di neve in un mare bianco."),
  V("ombra", "L'ombra dell'aereo", "aereo", "*", 3, "Corre sulle nuvole dentro un cerchio colorato.", { night: false, sky: ["sereno", "nuvole", "vento"] }),
];
export const sightById = new Map(SIGHTS.map((s) => [s.id, s]));
export const SIGHT_MS = 26_000;
/** Un momento della giornata va bene per quella vista? */
export const sightFits = (s: Sight, k: Kind, land: Land, night: boolean, sky: Weather) => s.on.includes(k) && (!s.lands || k === "aereo" || s.lands.includes(land)) && (s.night === undefined || s.night === night) && (!s.sky || s.sky.includes(sky));

// ------------------------------------------------------------------ quello che vede il client
export type DepStop = { city: string; ms: number; cost: number };
export type Dep = { id: string; kind: Kind; style: Style; name: string; stops: DepStop[]; gate: number };
export type PaxRow = { who: StreetRow; from: string; to: string; on: boolean; talked: boolean; treated: boolean; hows: string[]; why: string | null; car: number };
export type MateRow = { id: string; handle: string; look: number; hailed: boolean };
export type CardOpt = { id: string; label: string; cost: number; risk: number | null; why: string | null };
export type CardRow = { id: string; tag: "viaggio" | "controllo" | "fermata" | "corriere"; text: string; pid: string | null; until: number; opts: CardOpt[] };
export type LegRow = { from: string; to: string; dep: number; arr: number; lands: Land[]; x0: number; x1: number; sky: Weather; sky1: Weather };
export type LogRow = { at: number; text: string; gains: string[] };
export type TripView = {
  line: string; kind: Kind; style: Style; name: string; cls: Cls; start: number; end: number; legs: LegRow[]; pax: PaxRow[]; mates: MateRow[]; card: CardRow | null; next: number; log: LogRow[];
  sight: { id: string; at: number; until: number; seen: boolean; fresh: boolean } | null; did: string[]; off: string | null; seed: number;
};
export type Offer = { id: string; to: string; what: string; from: StreetRow; size: number; hot: boolean; pay: number; hours: number; over: boolean; why: string | null };
export type JobView = { to: string; from: string; what: string; size: number; hot: boolean; pay: number; until: number; whole: number; over: boolean; tries: number; grid: string[] | null; late: boolean };
export type Desk = { offers: Offer[]; job: JobView | null; cap: number; level: number; left: number };
export type Hint = { to: string; legs: { dep: string; name: string; kind: Kind; from: string; to: string }[]; ms: number; cost: number };
/** Com'è finito l'ultimo viaggio. */
export type Came = { city: string; from: string; name: string; kind: Kind; at: number; text: string | null; gains: string[]; fresh: boolean };
/** Il registro: tutto quello che hai fatto in viaggio, tenuto in ordine. */
export type BookRow = { at: number; from: string; to: string; name: string; style: Style; cls: Cls; km: number; ms: number; cost: number };
export type Book = {
  trips: number; km: number; ms: number; late: number; spent: number; fines: number; ok: number; ko: number; loads: number; lost: number; earned: number;
  by: Partial<Record<Style, [trips: number, km: number]>>; last: BookRow[];
};
export const blankBook = (): Book => ({ trips: 0, km: 0, ms: 0, late: 0, spent: 0, fines: 0, ok: 0, ko: 0, loads: 0, lost: 0, earned: 0, by: {}, last: [] });
export type TravelView = {
  now: number; at: string; home: string; came: Came | null; hour: number; clock: string; weather: Weather; trip: TripView | null; board: Dep[]; desk: Desk; album: { cities: string[]; sights: string[]; lines: string[] }; pals: StreetRow[];
  look: number; // l'aspetto di chi gioca, scelto allo specchio
  book: Book;
};
/** Quello che serve alla barra in alto mentre si fa altro. */
export type TravelPulse = { to: string; end: number; kind: Kind; card: boolean } | null;
