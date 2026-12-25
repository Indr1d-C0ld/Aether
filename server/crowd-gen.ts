// Chi abita le città del Reticolo: quattrocento persone generate sempre uguali dallo stesso seme, e la loro giornata.
// La giornata si ricava da chi sono e da che giorno è: non occupa memoria e non va salvata. Quello che cambia (un lavoro
// perso, un trasloco, un arresto, un appuntamento nato da una storia) sta in server/crowd.ts, e qui arriva già pronto.
import { LINES, span } from "../shared/travel.ts";
import { ACTS, GATHERS, TEMPERS, TRADES, tradeById, type Gather, type Slot, type Temper, type Trade, type Weather } from "../shared/crowd.ts";
import { WORLD, WORLD_CITIES, type GenNode } from "./worldgen.ts";
import { PERSONAS } from "./life-text.ts";
import { GHOSTS } from "./content.ts";

export const hash = (s: string) => {
  let q = 2166136261;
  for (let i = 0; i < s.length; i += 1) q = Math.imul(q ^ s.charCodeAt(i), 16777619);
  q ^= q >>> 13;
  q = Math.imul(q, 1540483477);
  return (q ^ (q >>> 15)) >>> 0;
};
export const roll = (s: string) => hash(s) / 4294967296;
const from = <T>(a: readonly T[], s: string): T => a[hash(s) % a.length]!;

// ------------------------------------------------------------------ nomi, per parte del mondo
type Folk = { m: string; f: string; last: string };
const FOLKS: Record<string, Folk> = {
  anglo: { m: "Jack Owen Toby Marcus Felix Dale Ray Curtis Miles Reggie Wade Hank", f: "Ruby Hazel June Daisy Tess Nora Joan Molly Peggy Iris Dot Faye", last: "Harker Malloy Quinn Brannigan Tate Whitlock Mercer Doyle Pruitt Sloane Garrity Colfax Huxley Marsh Bixby Rourke" },
  latino: { m: "Joaquín Beto Ramiro Chucho Lázaro Efraín Tito Osvaldo Nacho Hernán Fausto Wilmer", f: "Paloma Ximena Rosario Lupe Yolanda Itzel Mirta Consuelo Dolores Marisol Graciela Noemí", last: "Quiroga Santillán Barrios Cienfuegos Montoya Ibarra Peralta Zamora Villalobos Arocha Cárdenas Ochoa Beltrán Urrutia Lugo Pizarro" },
  lusitano: { m: "Tiago Caetano Zeca Duarte Anselmo Vasco Nando Edson", f: "Jandira Fernanda Benedita Iracema Luzia Teresinha Dalva Celeste", last: "Tavares Moreira Falcão Queiroz Nogueira Sampaio Guerreiro Pacheco Valadares Brandão Carvalhal Teles" },
  franco: { m: "Lucien Émile Bastien Rémy Gaspard Thibault Yves Octave", f: "Odette Margaux Solène Colette Agathe Léonie Mireille Sidonie", last: "Lacombe Delorme Beaumont Fauré Marchand Vasseur Garnier Tessier Blanchard Rochefort Lemoine Carpentier" },
  italiano: { m: "Gino Ettore Salvo Furio Remo Olmo Berto Nevio Ciro Loris", f: "Ornella Pia Gemma Nives Tosca Lina Mafalda Silvana Fiamma Ambra", last: "Bertolazzi Scarpa Quaranta Malaspina Zanetti Torrisi Pellegrini Bellomo Fumagalli Sorrentino Gallo Ferrante Brambilla Marchetti" },
  nordico: { m: "Anders Joren Henrik Matthias Klaus Dieter Emil Torsten Rasmus Pekka", f: "Ingrid Greta Maren Saskia Annika Heike Tove Lotte Femke Aino", last: "Holm Vogel Bakker Kessler Lindgren Aalto Brandner Steiner Winter Dekker Rask Hoffmann Sundqvist Niemi" },
  slavo: { m: "Bogdan Oleg Tadeusz Miroslav Yuri Radu Vasil Kazimir Stanislav Petar", f: "Oksana Danuta Ludmila Zoya Raluca Halina Tamara Jadwiga Svetlana Doina", last: "Wrona Lysenko Dragan Sokolov Kaminski Popescu Baran Chernyak Zorin Marek Volkov Ionescu Hrubý Moroz" },
  levante: { m: "Stavros Kemal Yannis Orhan Dimitris Emre Nikos Tarkan", f: "Eleni Aylin Despina Zeynep Kalliope Selin Melina Defne", last: "Pappas Demir Vlahos Aksoy Karras Yildiz Mavros Kaya Stathis Ozturk Galanis Polat" },
  arabo: { m: "Tariq Youssef Farid Karim Nabil Samir Reza Daoud Idris Hamid", f: "Leila Samira Yasmin Nour Shirin Farida Zahra Rania Soraya Dalia", last: "Mansour Rahimi Khalil Benali Saffar Najjar Haddadi Farahani Sabbagh Karimi Aziz Belhaj Shirazi Amrani" },
  indiano: { m: "Arjun Vikram Imran Sanjay Rafiq Devan Farhan Nikhil Omar Kabir", f: "Priya Nasreen Kavita Meera Shabnam Lata Rukhsana Anjali Tahira Devika", last: "Chaudhuri Bhatt Qureshi Iyer Rahman Malhotra Siddiqui Banerjee Mirza Desai Hussain Rao Sarkar Pillai" },
  estasia: { m: "Kenji Haruto Wei Min-jun Takeshi Bao Jun Hiro Sung Daichi", f: "Akiko Mei Soo-ah Naoko Ling Yuna Reiko Xiu Hana-ko Jia", last: "Kuroda Zhang Park Fujimoto Lau Shimizu Kwon Ishikawa Wong Matsuda Seo Huang Nakagawa Tsang" },
  sudest: { m: "Somchai Budi Jomar Anan Rizal Wira Danilo Prasert", f: "Malee Dewi Luningning Siti Ploy Marites Ratna Corazon", last: "Suwannarat Wijaya Santos Tan Hartono Macaraeg Srisai Lim Pradipta Bautista Chaiyasit Salonga" },
  africano: { m: "Chidi Jabari Sipho Baraka Emeka Lwazi Kwabena Tesfaye Mosi Ousmane", f: "Ngozi Wanjiru Thandi Abeni Makena Fatou Selam Nomsa Akosua Lerato", last: "Okonkwo Mwangi Dlamini Asante Ndiaye Bekele Mbeki Otieno Sarr Kabongo Eze Tshabalala Owusu Mutombo" },
  steppa: { m: "Timur Aibek Rustam Daniyar Anton Nurlan", f: "Aigerim Gulnara Vera Dinara Saule Madina", last: "Akhmetov Sultanov Kuznetsov Nurpeisov Rakhimov Orlov Yusupov Tulegenov" },
};
const FOLK_OF: Record<string, string> = {
  "New York": "anglo", "Los Angeles": "anglo", Chicago: "anglo", Toronto: "anglo", "Città del Messico": "latino", Miami: "latino", Vancouver: "anglo", Houston: "anglo", Denver: "anglo", "Montréal": "franco",
  Atlanta: "anglo", "L'Avana": "latino", "Bogotá": "latino", Lima: "latino", "San Paolo": "lusitano", "Buenos Aires": "latino", Santiago: "latino", Caracas: "latino", "Rio de Janeiro": "lusitano", Manaus: "lusitano",
  Londra: "anglo", Parigi: "franco", Berlino: "nordico", Madrid: "latino", Roma: "italiano", Milano: "italiano", Amsterdam: "nordico", Varsavia: "slavo", Stoccolma: "nordico", Atene: "levante", Vienna: "nordico", Kiev: "slavo",
  Mosca: "slavo", Lisbona: "lusitano", Dublino: "anglo", Helsinki: "nordico", Bucarest: "slavo", Istanbul: "levante", "Il Cairo": "arabo", Lagos: "africano", Nairobi: "africano", Johannesburg: "africano", Dakar: "africano",
  Kinshasa: "africano", "Addis Abeba": "africano", Casablanca: "arabo", Accra: "africano", Luanda: "lusitano", Teheran: "arabo", Dubai: "arabo", Riad: "arabo", Mumbai: "indiano", Delhi: "indiano", Karachi: "indiano", Dacca: "indiano",
  Bangkok: "sudest", Singapore: "sudest", Giacarta: "sudest", Manila: "sudest", "Hong Kong": "estasia", Shanghai: "estasia", Pechino: "estasia", Seul: "estasia", Tokyo: "estasia", Osaka: "estasia",
  Novosibirsk: "slavo", Almaty: "steppa", Tashkent: "steppa", Sydney: "anglo", Melbourne: "anglo", Perth: "anglo", Auckland: "anglo", Brisbane: "anglo",
};
const NICK_A = "Neon Ruggine Zero Cobalto Gatto Vapore Nebbia Falena Ghiaia Tuono Volpe Radar Nastro Fusibile Cenere Zinco Lucciola Tarocco Basalto Cicala Polvere Sirena Bobina Grafite Merlo Ortica Pece Quarzo Razzo Sabbia Talpa Uragano Vetro Zolfo Ambra Bullone Calamaro Dinamo Eco Faro Grillo Iride Jolly Kobra Lampo Mina Nottola Ombra Piombo Rana Spillo Turbina Vespa Widget Xeno Yeti Zaffiro Drive Pulse Static Hex Cursor Kilo Mega Sudo Null Phreak Sector Byte Modem Tilt Rebel Glitch Ghost Raven Ember Acid Turbo Pixelina Loop Nomad Omega Sigma Delta Vector Dusk Orbit".split(" ");
const NICK_B = "Nero Lento Muto 2600 303 808 Zen Kid Fox X Prime Blu Nove Notte Club Jr Lab Star Punk Sour Low Dust Bit Rex Sette Drift Lady Doc Sud Nord Wire Moth Wolf Tape Line Dog".split(" ");

export type Resident = {
  id: string;
  name: string;
  handle: string;
  sex: "m" | "f";
  age: number;
  city: string;
  /** da che parte del mondo viene: il nome e il volto */
  folk: string;
  x: number;
  y: number;
  trade: Trade;
  temper: Temper;
  hobbies: string[];
  /** il posto di lavoro all'inizio: un nodo vero della città, se ce n'è uno adatto */
  job: string | null;
  net: number; // quanto gli piace stare in linea, 0-1
  side: "red" | "blue" | "any";
  about: string;
};

/** Una riga di presentazione, scelta fra queste: niente che dica se è un uomo o una donna. */
export const ABOUTS = [
  "Dorme con la radio accesa.", "Colleziona biglietti dell'autobus.", "Ha tre orologi, tutti con l'ora di un'altra città.", "Dice di non avere un modem. Ne ha due.",
  "Conosce ogni scorciatoia del quartiere.", "Saluta i lampioni per nome.", "Non lascia mai un messaggio in segreteria.", "Porta sempre una penna di scorta, e la presta.",
  "Una volta ha vinto alla lotteria, e ha perso il biglietto.", "Scrive lettere e non le spedisce.", "Sa riparare qualunque cosa abbia un interruttore.", "Ricorda i numeri, mai le facce.",
  "Ricorda le facce, mai i nomi.", "Beve solo acqua del rubinetto, per principio.", "Ha paura degli ascensori.", "Cerca un vecchio amico che non risponde più.", "Tiene un diario delle interruzioni di corrente.",
  "Va a letto con le galline, o così racconta.", "Non ha mai visto il mare.", "Ha visto il mare una volta, e ne parla ancora.", "Fischia sempre la stessa canzone.", "Regala piantine di basilico.",
  "Deve dei soldi a mezza città.", "Presta soldi e poi se ne dimentica.", "Sogna di aprire un cinema.", "Sta mettendo da parte i soldi per andarsene.", "È qui da un mese e non conosce nessuno.",
  "È qui da sempre, e conosce chiunque.", "Ha cambiato nome, e lo dice.", "Colleziona tasti di telefoni rotti.", "Cucina sempre per dieci.", "Ha un gemello che nessuno ha mai visto.",
  "Legge i manuali come se fossero romanzi.", "Parla nel sonno, e in tre lingue.", "Ha una cicatrice e sette versioni diverse per spiegarla.", "Non butta mai uno scatolone.", "Perde le chiavi ogni martedì.",
  "Vince sempre a carte, e nessuno sa come.", "Conta i gradini di ogni scala.", "Ha giurato di smettere col caffè. Domani.",
];
export const HOBBIES = Object.keys(ACTS).filter((k) => !["dorme", "sveglia", "strada", "lavoro", "ronda", "giro", "pranzo", "cena", "incontro", "corso", "visita", "colloquio", "ritrovo", "colpo", "questura", "viaggio", "trasferta", "cella"].includes(k));
const NET_HOBBIES = HOBBIES.filter((h) => ACTS[h]!.on);
const LAND_HOBBIES = HOBBIES.filter((h) => !ACTS[h]!.on);

const project = (lon: number, lat: number) => ({ x: Math.round(((lon + 180) / 360) * 320), y: Math.round(((90 - lat) / 180) * 180) });
export type Town = { city: string; x: number; y: number; lat: number; nodes: GenNode[] };
export const TOWNS: Town[] = WORLD_CITIES.map(([city, lon, lat]) => ({ city, lat, ...project(lon, lat), nodes: WORLD.nodes.filter((n) => n.city === city && n.kind !== "home" && n.kind !== "relay" && !n.inner && !(n as { hidden?: boolean }).hidden) }));
export const townByName = new Map(TOWNS.map((t) => [t.city, t]));

/** Quel posto va bene per quel mestiere? */
export const fits = (t: Trade, n: { kind: string; sub: string }) => t.kinds.includes(n.kind) && (!t.subs || t.subs.test(n.sub));

function buildPeople(): Resident[] {
  const out: Resident[] = [];
  const taken = new Set<string>([...PERSONAS.map((p) => p.handle.toLowerCase()), ...GHOSTS.map((g) => g.handle.toLowerCase()), "x", "oracolo", "lumen", "xdcc-kestrel"]);
  const names = new Set<string>();
  const bag = TRADES.flatMap((t) => Array.from({ length: t.w }, () => t));
  for (const t of TOWNS) {
    // da quattro a sette per città: di più dove ci sono più sistemi
    const n = 4 + (t.nodes.length >= 6 ? 1 : 0) + (t.nodes.length >= 9 ? 1 : 0) + (hash(`n:${t.city}`) % 2);
    const used = new Set<string>();
    for (let i = 0; i < n; i += 1) {
      const id = `c${String(out.length + 1).padStart(3, "0")}`;
      // il mestiere: uno per città, e se si può uno che in quella città ha un posto dove andare
      let trade = bag[hash(`t:${id}`) % bag.length]!;
      for (let k = 1; k < 24 && (used.has(trade.id) || (trade.kinds.length && !t.nodes.some((x) => fits(trade, x)))); k += 1) trade = bag[hash(`t:${id}:${k}`) % bag.length]!;
      used.add(trade.id);
      const kin = roll(`v:${id}`) < 0.14 ? from(Object.keys(FOLKS), `vv:${id}`) : (FOLK_OF[t.city] ?? "anglo");
      const folk = FOLKS[kin]!;
      const sex = hash(`s:${id}`) % 2 ? "f" : "m";
      let name = "";
      for (let k = 0; !name || names.has(name); k += 1) name = `${from(folk[sex].split(" "), `a:${id}:${k}`)} ${from(folk.last.split(" "), `l:${id}:${k}`)}`;
      names.add(name);
      let handle = "";
      for (let k = 0; !handle || taken.has(handle.toLowerCase()) || handle.length > 16; k += 1) {
        const a = from(NICK_A, `h:${id}:${k}`);
        const b = from(NICK_B, `g:${id}:${k}`);
        const st = hash(`st:${id}:${k}`) % 9;
        const num = 10 + (hash(`nn:${id}:${k}`) % 89);
        handle = st < 2 ? a : st === 2 ? `${a}_${b}` : st === 3 ? `${a}${num}` : st === 4 ? `${a}${b}` : st === 5 ? `${a}-${b}` : st === 6 ? a.toLowerCase().replace(/o/g, "0") : st === 7 ? `${name.split(" ")[0]!.normalize("NFD").replace(/[^A-Za-z]/g, "")}_${num}` : `x${a}x`;
      }
      taken.add(handle.toLowerCase());
      const spots = t.nodes.filter((x) => fits(trade, x));
      const net = Math.min(1, 0.25 + roll(`net:${id}`) * 0.75);
      const hobbies = [from(NET_HOBBIES, `h1:${id}`), from(LAND_HOBBIES, `h2:${id}`), from(HOBBIES, `h3:${id}`), from(LAND_HOBBIES, `h4:${id}`)];
      out.push({
        id, name, handle, sex, age: 19 + Math.floor(roll(`y:${id}`) ** 1.4 * 50), city: t.city, folk: kin, x: t.x, y: t.y, trade,
        temper: from(TEMPERS, `c:${id}`), hobbies: [...new Set(hobbies)], job: spots.length ? from(spots, `j:${id}`).id : null, net,
        side: trade.side ?? (roll(`sd:${id}`) < 0.35 ? "red" : roll(`sd:${id}`) < 0.5 ? "blue" : "any"), about: from(ABOUTS, `ab:${id}`),
      });
    }
  }
  return out;
}
export const RESIDENTS = buildPeople();
export const residentById = new Map(RESIDENTS.map((r) => [r.id, r]));
export const residentByHandle = new Map(RESIDENTS.map((r) => [r.handle.toLowerCase(), r]));

/** I tre della rivista (server/loners.ts): non stanno fra i trecentosessantacinque e non hanno una città, vivono nel loro furgone. */
export const LONERS: Resident[] = (() => {
  const t = (id: string, label: string): Trade => ({ ...tradeById.get(id)!, label, kinds: [], shift: "libero", spot: undefined });
  const temper = (id: string) => TEMPERS.find((x) => x.id === id)!;
  const home = TOWNS.find((x) => x.city === "New York")!;
  const base = { sex: "m" as const, folk: "anglo", city: home.city, x: home.x, y: home.y, job: null, net: 0.95 };
  return [
    { ...base, id: "l01", name: "John", handle: "Carta_Carbone", age: 46, trade: t("giornalista", "giornalista in giacca e cravatta"), temper: temper("guardingo"), hobbies: ["legge", "scacchi", "radio"], side: "blue", about: "ha lasciato un impiego sicuro per tre stanze di carta: dice che dormiva peggio prima" },
    { ...base, id: "l02", name: "Melvin", handle: "Grandangolo", age: 63, trade: t("fotoreporter", "fotoreporter con il gilet pieno di tasche"), temper: temper("ciarla"), hobbies: ["foto", "cucina", "saldatore"], side: "any", about: "vede tutto, arriva alla spalla di tutti, e balla il tango meglio di chiunque in questa città" },
    { ...base, id: "l03", name: "Ringo", handle: "Signore_dei_Bit", age: 39, trade: t("reti", "specialista di reti con la maglietta di un gruppo"), temper: temper("allegro"), hobbies: ["codice", "giochi", "irc"], side: "red", about: "entra dovunque ci sia un cavo, tranne che in palestra" },
  ];
})();
export const isLoner = (id: string) => id === "l01" || id === "l02" || id === "l03";
for (const r of LONERS) residentById.set(r.id, r), residentByHandle.set(r.handle.toLowerCase(), r);
/** La loro giornata: si dorme a turno, si litiga a pranzo, si stampa di notte. */
export function lonerDay(r: Resident, day: number): Slot[] {
  const z = (n: number, tag: string) => hash(`${r.id}:${day}:${tag}`) % n;
  const L: Record<string, [number, string, (string | null)?][]> = {
    l01: [[0, "impagina il prossimo numero", "nel furgone"], [1.5, "dorme"], [7, "stira la camicia", "nel furgone"], [7.5, "sveglia"], [8, "aspetta una fonte che non arriva", "su una panchina"], [10.5, ["scrive l'editoriale", "corregge le bozze", "risponde ai lettori, uno per uno"][z(3, "a")]!, "nel furgone"], [13, "discute di chi doveva fare la spesa", "nel furgone"], [14, ["legge", "è allo sportello di un archivio", "telefona a un numero che non risponde"][z(3, "b")]!], [17, "strada"], [19, "cena"], [20, "rilegge tutto una terza volta", "nel furgone"], [22, "stampa"]],
    l02: [[0, "tiene d'occhio un parcheggio", "dal furgone"], [2.5, "dorme"], [8.5, "cucina", "nel furgone"], [9.5, "foto", "dietro una siepe"], [12, "spesa"], [13, "discute di chi doveva fare la spesa", "nel furgone"], [14, "sviluppa un rullino", "nel furgone"], [16.5, ["saldatore", "monta un obiettivo troppo grande", "cerca il tappo dell'obiettivo"][z(3, "a")]!], [18.5, "cucina"], [19, "cena"], [20.5, z(2, "t") ? "balla il tango" : "foto", z(2, "t") ? "in una sala con il parquet" : "sotto un'insegna"], [23, "tiene d'occhio un parcheggio", "dal furgone"]],
    l03: [[0, "irc"], [4, "dorme"], [11.5, "sveglia"], [12.5, "irc"], [13, "discute di chi doveva fare la spesa", "nel furgone"], [14, "codice"], [17, ["giochi", "accorda una chitarra senza tre corde", "smonta un modem per vedere se è cambiato"][z(3, "a")]!], [19, "cena"], [20, "guida quattro amici in un sotterraneo, con i dadi", "nel furgone"], [22, "irc"]],
  };
  const l = L[r.id]!;
  return l.map(([from, act, place], i) => ({ from, to: l[i + 1]?.[0] ?? 24, act: act === "stampa" ? "stampa in ciclostile" : act, place: act === "stampa" ? "nel furgone" : (place ?? null) }));
}

// ------------------------------------------------------------------ amici, nemici, amori
export type Tie = "amicizia" | "in linea" | "famiglia" | "coppia" | "vecchi conti";
export const TIE: Record<Tie, string> = { amicizia: "si vedono spesso", "in linea": "si scrivono", famiglia: "parenti", coppia: "stanno insieme", "vecchi conti": "non si parlano" };
const TIES = new Map<string, { id: string; tie: Tie }[]>();
{
  const link = (a: string, b: string, tie: Tie) => {
    if (a === b || TIES.get(a)?.some((x) => x.id === b)) return;
    (TIES.get(a) ?? TIES.set(a, []).get(a)!).push({ id: b, tie });
    (TIES.get(b) ?? TIES.set(b, []).get(b)!).push({ id: a, tie });
  };
  for (const t of TOWNS) {
    const here = RESIDENTS.filter((r) => r.city === t.city);
    here.forEach((r, i) => link(r.id, here[(i + 1) % here.length]!.id, "amicizia"));
    if (here.length > 3) {
      const [a, b] = [here[hash(`cp:${t.city}`) % here.length]!, here[(hash(`cp:${t.city}`) + 2) % here.length]!];
      link(a.id, b.id, from(["coppia", "famiglia", "vecchi conti", "coppia"] as Tie[], `ct:${t.city}`));
    }
  }
  for (const [a, b] of [["l01", "l02"], ["l02", "l03"], ["l01", "l03"]] as const) link(a, b, "amicizia");
  for (const r of RESIDENTS) if (r.net > 0.45) link(r.id, from(RESIDENTS.filter((x) => x.city !== r.city && x.net > 0.45), `ln:${r.id}`).id, "in linea");
}
export const tiesOf = (id: string) => TIES.get(id) ?? [];

// ------------------------------------------------------------------ il tempo che fa
/** Il tempo di una città in un giorno e una parte del giorno: dipende da dove sta e dalla stagione. */
export function weatherOf(t: { city: string; lat: number }, day: number, hour: number): Weather {
  const r = roll(`w:${t.city}:${day}:${Math.floor(hour / 6)}`);
  const month = new Date(day * 86400_000).getUTCMonth();
  const winter = t.lat >= 0 ? month <= 1 || month === 11 : month >= 5 && month <= 7;
  const abs = Math.abs(t.lat);
  if (winter && abs > 40 && r < 0.3) return "neve";
  if (abs < 24 && r < 0.22) return "afa";
  if (r < 0.42) return "sereno";
  if (r < 0.6) return "nuvole";
  if (r < 0.75) return "pioggia";
  if (r < 0.82) return "temporale";
  if (r < 0.91) return abs > 35 ? "nebbia" : "sereno";
  return "vento";
}

// ------------------------------------------------------------------ la giornata
const DAY = 86400_000;
const offset = (x: number) => (((x / 320) * 360 - 180) / 15) * 3600_000;
/** Il giorno locale e l'ora locale (con i decimali) in una città. */
export const localDay = (x: number, at: number) => Math.floor((at + offset(x)) / DAY);
export const localTime = (x: number, at: number) => ((((at + offset(x)) % DAY) + DAY) % DAY) / 3600_000;
/** Il momento vero in cui in quella città, quel giorno, sono le `h`. */
export const atLocal = (x: number, day: number, h: number) => day * DAY - offset(x) + h * 3600_000;
export const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7; // 1 gennaio 1970: giovedì

/** Quello che una storia o un'imprevisto mettono in agenda. */
export type Extra = { day: number; from: number; to: number; act: string; place?: string | null; nodeId?: string | null; with?: string | null };
/** La vita di adesso di una persona: dove sta e che lavoro fa, dopo tutto quello che le è successo. */
export type Life = { city: string; trade: Trade; job: string | null; extras: Extra[] };

const PLACES: Record<string, string[]> = {
  bar: ["al bar sotto casa", "al chiosco della stazione", "in un locale senza insegna", "al bar dei tassisti"],
  fuori: ["al parco", "sul lungofiume", "in centro", "vicino alla stazione", "al mercato coperto"],
  casa: ["a casa"],
};
/** Un posto della città adatto a quello che si fa: un nodo vero se c'è, se no un angolo qualunque. */
function placeFor(town: Town, act: string, key: string): { place: string; nodeId: string | null } {
  const shops = town.nodes.filter((n) => n.kind === "shop");
  const sub = (re: RegExp) => shops.filter((n) => re.test(n.sub));
  const want = act === "bar" || act === "incontro" || act === "carte" || act === "karaoke" ? sub(/bar|locale|hotel|casin|pizzeria|caf/) : act === "giochi" ? sub(/giochi|LAN/) : act === "spesa" ? sub(/magazzino|negozio|video/) : act === "visita" ? town.nodes.filter((n) => n.kind === "med") : act === "corso" ? town.nodes.filter((n) => n.kind === "edu") : [];
  if (want.length && roll(`pl:${key}`) < 0.75) {
    const n = from(want, `pn:${key}`);
    return { place: n.org, nodeId: n.id };
  }
  return { place: from(act === "bar" || act === "incontro" || act === "carte" || act === "karaoke" ? PLACES.bar! : PLACES.fuori!, `pp:${key}`), nodeId: null };
}

const NODES = new Map(WORLD.nodes.map((n) => [n.id, n]));
const Q = 96;
/** Quanto spesso si parte, secondo il mestiere. */
const ROAD: Record<string, number> = { cargo: 0.32, camion: 0.2, consulente: 0.2, fotoreporter: 0.2, giornalista: 0.16, musicista: 0.16, dj: 0.12, corriere: 0.1, senza: 0.09 };
/** Qualcuno, quel giorno, prende un treno: all'andata la mattina, al ritorno la sera. Si va da chi si conosce, o dove porta la linea. */
export function outingOf(r: Resident, day: number): { to: string; line: string; go: number; back: number; friend: string | null } | null {
  const k = `${r.id}:${day}`;
  const pals = tiesOf(r.id).map((x) => residentById.get(x.id)!).filter((x) => x && x.city !== r.city && span(townByName.get(x.city)!, townByName.get(r.city)!) < 70);
  const wd = weekdayOf(day);
  const p = ROAD[r.trade.id] ?? (pals.length && (wd === 0 || wd === 6) ? 0.12 : 0.025);
  if (roll(`tr:${k}`) >= p) return null;
  const mine = LINES.filter((l) => l.stops.includes(r.city));
  const pal = pals.length && roll(`tf:${k}`) < 0.6 ? pals[hash(`tp:${k}`) % pals.length]! : null;
  const l = (pal && mine.find((x) => x.stops.includes(pal.city))) || mine[hash(`tl:${k}`) % mine.length]!;
  const others = l.stops.filter((c) => c !== r.city);
  const to = pal && !l.stops.includes(pal.city) ? pal.city : pal ? pal.city : others[hash(`tc:${k}`) % others.length]!;
  const go = 6 + Math.floor(roll(`tg:${k}`) * 14) / 4;
  return { to, line: l.stops.includes(to) ? l.name : "un volo di linea", go, back: 14.5 + Math.floor(roll(`tb:${k}`) * 20) / 4, friend: pal?.id ?? null };
}
/** La giornata intera di una persona, a quarti d'ora, poi raccolta in blocchi. */
export function agendaOf(r: Resident, day: number, life: Life): Slot[] {
  const town = townByName.get(life.city) ?? TOWNS[0]!;
  const tr = life.trade;
  const k = `${r.id}:${day}`;
  const wd = weekdayOf(day);
  const cells: { act: string; place: string | null; nodeId: string | null; with: string | null }[] = Array.from({ length: Q }, () => ({ act: "dorme", place: null, nodeId: null, with: null }));
  const put = (a: number, b: number, act: string, place: string | null = null, nodeId: string | null = null, w: string | null = null) => {
    for (let i = Math.max(0, Math.round(a * 4)); i < Math.min(Q, Math.round(b * 4)); i += 1) cells[i] = { act, place, nodeId, with: w };
  };
  const j = (tag: string, span: number) => (roll(`${tag}:${k}`) - 0.5) * span;
  const job = life.job ? (NODES.get(life.job) ?? null) : null;
  const desk = job?.org ?? tr.spot ?? null;
  const workAct = !desk ? "giro" : tr.id === "guardia" || tr.id === "custode" ? "ronda" : "lavoro";
  const work = (a: number, b: number) => {
    const act = workAct;
    put(a - 0.5, a, "strada");
    put(a, b, act, desk, job?.id ?? null);
    if (b - a >= 6) put(a + (b - a) / 2 - 0.25, a + (b - a) / 2 + 0.5, "pranzo");
    put(b, b + 0.5, "strada");
  };
  /** Il tempo libero: due o tre cose fra quelle che gli piacciono. */
  const free = (a: number, b: number, tag: string) => {
    let h = a;
    for (let i = 0; h < b - 0.4 && i < 8; i += 1) {
      const len = Math.min(b - h, 0.75 + roll(`fl:${tag}:${i}:${k}`) * 1.75);
      const z = roll(`fz:${tag}:${i}:${k}`);
      const h1 = z < r.net * 0.45 ? from(["irc", "irc", "bbs", ...r.hobbies.filter((x) => ACTS[x]!.on)], `fo:${tag}:${i}:${k}`) : z < 0.85 ? from(r.hobbies, `fh:${tag}:${i}:${k}`) : from(HOBBIES, `fx:${tag}:${i}:${k}`);
      const p = ACTS[h1]!.at === "fuori" && !["cinema", "concerto", "palestra", "cane", "corsa"].includes(h1) ? placeFor(town, h1, `${tag}:${i}:${k}`) : null;
      put(h, h + len, h1, p?.place ?? null, p?.nodeId ?? null);
      h += len;
    }
  };

  const shift = tr.shift;
  // i turni girano ogni settimana: mattina, pomeriggio, notte
  const turn = shift === "turni" ? (Math.floor((day + 3) / 7) + hash(r.id)) % 3 : shift === "notte" ? 2 : -1;
  const works = shift === "ufficio" ? wd >= 1 && wd <= 5 : shift === "negozio" ? wd !== 0 : shift === "libero" ? tr.id !== "senza" && roll(`lw:${k}`) < 0.5 : (day + hash(`off:${r.id}`)) % 6 < 5 - (shift === "notte" ? 1 : 0);
  const sick = roll(`sick:${r.id}:${Math.floor(day / 3)}`) < 0.03;
  const go = works && !sick;
  if (turn === 2) {
    // chi vive di notte: il turno scavalca la mezzanotte, quindi la mattina presto è ancora «ieri»
    const wake = 13.5 + j("w", 2);
    const start = tr.id === "guardia" ? 21 + j("st", 1.5) : 18.5 + j("st", 2);
    const prev = (day - 1 + hash(`off:${r.id}`)) % 6 < 4;
    const end = tr.id === "guardia" ? 6 : 3 + j("en", 1.5);
    if (prev && !sick) work(0.5, end), put(0, 0.5, workAct, desk, job?.id ?? null);
    else free(0, 2.5, "n");
    put(wake, wake + 0.75, "sveglia");
    free(wake + 0.75, go ? start - 0.5 : 24, "p");
    if (go) {
      work(start, 24.25);
      put(20 + j("ce", 0.5), 20.75, go && start < 20 ? "pranzo" : "cena");
    }
  } else {
    const [a, b] = turn === 0 ? [6, 14] : turn === 1 ? [14, 22] : shift === "negozio" ? [9 + j("a", 0.8), 19 + j("b", 1)] : shift === "libero" ? [11 + j("a", 2), 16 + j("b", 2)] : [8.5 + j("a", 1), 17.5 + j("b", 1.2)];
    const wake = go ? a - 1.5 + j("w", 0.6) : 9 + j("w", 2.5);
    const bed = turn === 0 ? 22 + j("bed", 1.5) : 23.5 + j("bed", 2.5) + (r.net > 0.75 ? 1 : 0);
    // chi ha fatto tardi ieri sera è ancora in linea dopo mezzanotte
    if (bed > 24 || r.net > 0.8) free(0, Math.max(0.5, Math.min(2.5, bed - 23)), "n");
    put(wake, go && turn !== 1 ? a - 0.5 : wake + 0.75, "sveglia");
    if (go) {
      if (turn === 1) free(wake + 0.75, a - 0.5, "m");
      work(a, b);
      free(b + 0.5, Math.min(24, bed), "s");
    } else if (sick) {
      put(wake + 0.75, 11, "legge");
      const p = placeFor(town, "visita", k);
      put(11, 12.5, "visita", p.place, p.nodeId);
      put(12.5, 24, "tv");
      put(21.5, 24, "dorme");
    } else free(wake + 0.75, Math.min(24, bed), "s");
    if (bed > 20.5 && turn !== 1) put(20 + j("ce", 0.8), 20.75 + j("ce", 0.8), "cena");
    if (!go && !sick) put(13, 13.75, "cena");
    // un corso serale, o la telefonata della domenica
    if (go && turn !== 1 && (wd === 2 || wd === 4) && roll(`co:${r.id}`) < 0.12) {
      const p = placeFor(town, "corso", r.id);
      put(18.5, 20, "corso", p.place, p.nodeId);
    }
    if (wd === 0 && bed > 19) put(18, 18.5, "telefono");
  }
  if (tr.id === "senza" && roll(`cq:${k}`) < 0.2 && town.nodes.length) {
    const n = from(town.nodes, `cn:${k}`);
    put(10, 11, "colloquio", n.org, n.id);
  }
  // i ritrovi della città: ci va chi ha la passione giusta e non è di turno
  for (const g of gathersIn(town, day)) {
    if (!r.hobbies.some((h) => g.g.hobby.includes(h)) && roll(`gx:${k}:${g.g.id}`) > 0.35) continue;
    const mid = cells[Math.min(Q - 1, Math.round((g.g.from + 0.5) * 4))]!;
    if (["lavoro", "ronda", "giro", "dorme"].includes(mid.act)) continue;
    put(g.g.from, g.g.from + g.g.hours, "ritrovo", g.place, g.nodeId);
  }
  // gli appuntamenti nati da quello che succede contano più di tutto il resto
  for (const e of life.extras) if (e.day === day) put(e.from, e.to, e.act, e.place ?? null, e.nodeId ?? null, e.with ?? null);
  const out: Slot[] = [];
  cells.forEach((c, i) => {
    const last = out.at(-1);
    if (last && last.act === c.act && last.place === c.place && (last.with ?? null) === c.with) last.to = (i + 1) / 4;
    else out.push({ from: i / 4, to: (i + 1) / 4, act: c.act, place: c.place, nodeId: c.nodeId, with: c.with });
  });
  return out;
}

// ------------------------------------------------------------------ i ritrovi
export type GatherAt = { id: string; g: Gather; town: Town; day: number; place: string; nodeId: string | null };
const gatherCache = new Map<string, GatherAt[]>();
/** I ritrovi di una città in un giorno: il primo venerdì del mese le cabine telefoniche si riempiono dappertutto. */
export function gathersIn(town: Town, day: number): GatherAt[] {
  const key = `${town.city}:${day}`;
  const hit = gatherCache.get(key);
  if (hit) return hit;
  if (gatherCache.size > 600) gatherCache.clear();
  const wd = weekdayOf(day);
  const first = new Date(day * DAY).getUTCDate() <= 7;
  const out: GatherAt[] = [];
  const today = GATHERS.filter((g) => g.days.includes(wd));
  // una ventina di ritrovi al giorno in tutto il mondo; il primo venerdì del mese, metà delle città è alle cabine
  const p = 22 / (TOWNS.length * today.length);
  // ogni città parte da un punto diverso della lista: così nessun tipo passa sempre davanti agli altri
  const off = hash(`go:${key}`) % Math.max(1, today.length);
  for (let i = 0; i < today.length && out.length < 2; i += 1) {
    const g = today[(i + off) % today.length]!;
    if (roll(`ga:${g.id}:${key}`) >= (g.id === "cabine" && first ? 0.5 : p)) continue;
    const spot = g.at ? null : from([null, ...town.nodes.filter((n) => n.kind === "shop" || n.kind === "edu")], `gp:${g.id}:${key}`);
    out.push({ id: `${g.id}:${town.city}:${day}`, g, town, day, place: spot?.org ?? from(g.at ?? ["in un magazzino", "in un ex cinema", "in un'aula vuota"], `gs:${g.id}:${key}`), nodeId: spot?.id ?? null });
  }
  gatherCache.set(key, out);
  return out;
}

/** I nick degli abitanti sono loro: nessuno si può iscrivere col nome di un altro. */
export const isResidentHandle = (h: string) => residentByHandle.has(h.toLowerCase());
