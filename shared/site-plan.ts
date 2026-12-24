// Sul posto: la pianta di ogni edificio. Dieci schemi disegnati a mano, più lo specchio; le stanze e gli arredi dipendono dal
// mestiere, il resto dal nome del nodo: una sede è sempre uguale a se stessa. Tutto a quadretti, 24 per 15.
import type { DeptId } from "./places.ts";

export const GW = 24;
export const GH = 15;
export const at = (x: number, y: number) => y * GW + x;
export const xOf = (c: number) => c % GW;
export const yOf = (c: number) => Math.floor(c / GW);
export const DIRS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
};
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const shuffled = <T>(l: readonly T[], r: () => number): T[] => {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!]; }
  return o;
};

// ------------------------------------------------------------------ gli schemi
// # muro · , vetrata · + porta · E ingresso · S porta di servizio · R botola del tetto · a atrio · c corridoio · m la sala del
// mestiere · k caveau · o cortile · le altre lettere sono stanze
export const PLANS: string[][] = [
  [ // il corridoio
    "########################", "#bbbbbb#ddddd#mmmmmmmmm#", "#bbbbbb#ddddd#mmmmmmmmm#", "#bbbbbb#ddddd+mmmmmmmmm#", "#bbbbbb#ddddd#mmmmmmmmm#",
    "###+######+#######+#####", "ScccccccccccccccccccccR#", "#cccccccccccccccccccccc#", "####+###,,,+,,,,####+###", "#ffffff#aaaaaaaa#gggggg#",
    "#ffffff#aaaaaaaa#gggggg#", "#ffffff+aaaaaaaa#gggggg#", "#ffffff#aaaaaaaa#gggggg#", "#ffffff#aaaaaaaa#gggggg#", "###########EE###########",
  ],
  [ // l'anello
    "########################", "#bbbbb#dddddddd#eeeeeee#", "#bbbbb#dddddddd#eeeeeee#", "#bbbbb#dddddddd#eeeeeee#", "###+######+#######+#####",
    "Scccccccccccccccccccccc#", "#cc########+########ccR#", "#cc#mmmmmmmmmmmmmmm#ccc#", "#cc+mmmmmmmmmmmmmmm#ccc#", "#cc#mmmmmmmmmmmmmmm#ccc#",
    "#cc#######,,,#######ccc#", "#cc#ggggg#aaaaaaaaa+ccc#", "#cc+ggggg#aaaaaaaaa#ccc#", "#cc#ggggg+aaaaaaaaa#ccc#", "#############EE#########",
  ],
  [ // il capannone
    "########################", "#bbbbb#mmmmmmmmmmmmmmmm#", "#bbbbb#mmmmmmmmmmmmmmmm#", "#bbbbb+mmmmmmmmmmmmmmmm#", "#bbbbb#mmmmmmmmmmmmmmmm#",
    "###+###mmmmmmmmmmmmmmmmS", "#ccccc+mmmmmmmmmmmmmmmm#", "#ccccc#mmmmmmmmmmmmmmmm#", "#+####,,,,+,,,,#####+###", "#dddd#aaaaaaaaa#eeeeeee#",
    "#dddd#aaaaaaaaa#eeeeeee#", "#dddd+aaaaaaaaa+eeeeeee#", "#dddd#aaaaaaaaa#eeeeeee#", "#dddd#aaaaaaaaa#eeeeeeR#", "#########EE#############",
  ],
  [ // le due ali
    "########################", "#bbbbbbb#cc#ddddddddddd#", "#bbbbbbb#cc#ddddddddddd#", "#bbbbbbb+cc#ddddddddddd#", "#bbbbbbb#cc+ddddddddddd#",
    "#########cc#############", "#eeeeeee#cc#mmmmmmmmmmm#", "#eeeeeee+cc,mmmmmmmmmmm#", "#eeeeeee#cc+mmmmmmmmmmm#", "#eeeeeee#cc,mmmmmmmmmmm#",
    "####+####cc#mmmmmmmmmmm#", "ScccccccccR######+######", "#ccccccccc,aaaaaaaaaaaa#", "#ccccccccc+aaaaaaaaaaaa#", "################EE######",
  ],
  [ // il cortile
    "########################", "#bbbbbb#ddddddd#mmmmmmm#", "#bbbbbb#ddddddd#mmmmmmm#", "#bbbbbb+ddddddd+mmmmmmm#", "#bbbbbb#ddddddd#mmmmmmm#",
    "####+####+######mmmmmmm#", "#cccccccccccccc+mmmmmmm#", "#cc,,,+,,,,,,cc#mmmmmmm#", "#cc,oooooooo,cc###+#####", "Scc+oooooooo,cccccccccR#",
    "#cc,oooooooo,cccccccccc#", "#cc,,,,,+,,,,##,,+,,####", "#cc+fffffffff#aaaaaaaaa#", "#cc#fffffffff+aaaaaaaaa#", "################EE######",
  ],
  [ // le stanzette
    "########################", "#bbb#ddd#eee#fff#mmmmmm#", "#bbb#ddd#eee#fff#mmmmmm#", "#bbb#ddd#eee#fff#mmmmmm#", "##+###+###+###+##mmmmmm#",
    "Sccccccccccccccc+mmmmmm#", "#ccccccccccccccc#mmmmmm#", "##+###+###+##ccc###+####", "#ggg#hhh#iii#cccccccccR#", "#ggg#hhh#iii#cccccccccc#",
    "#ggg#hhh#iii#,,,+,,,####", "##+###+###+##aaaaaaaaaa#", "#cccccccccccc+aaaaaaaaa#", "#cccccccccccc#aaaaaaaaa#", "#################EE#####",
  ],
  [ // il caveau
    "########################", "#mmmmmmmm#ccccccccc#bbb#", "#mmmmmmmm#cc#####cc#bbb#", "#mmmmmmmm#cc#kkk#cc+bbb#", "#mmmmmmmm+cc#kkk#cc#bbb#",
    "#mmmmmmmm#cc##+##cc#####", "####+#####ccccccccc#ddd#", "ScccccccccccccccccR+ddd#", "#cccccccccccccccccc#ddd#", "####+###,,,+,,,##+######",
    "#eeeeee#aaaaaaa#fffffff#", "#eeeeee#aaaaaaa#fffffff#", "#eeeeee+aaaaaaa+fffffff#", "#eeeeee#aaaaaaa#fffffff#", "##########EE############",
  ],
  [ // il salone
    "########################", "#ddddd#mmmmmmmmmmmmmmmm#", "#ddddd#mmmmmmmmmmmmmmmm#", "#ddddd+mmmmmmmmmmmmmmmm#", "#ddddd#mmmmmmmmmmmmmmmm#",
    "####+##mmmmmmmmmmmmmmmm#", "#ccccc#mmmmmmmmmmmmmmmm#", "Sccccc+mmmmmmmmmmmmmmmm#", "#ccccc#,,,,+,,,,,##+####", "#cccccccccccccccc#eeeee#",
    "#cccccccccccccccR+eeeee#", "##+#####,,,+,,,###eeeee#", "#bbbbbb#aaaaaaaaa#eeeee#", "#bbbbbb+aaaaaaaaa#eeeee#", "###########EE###########",
  ],
  [ // il teatro
    "########S###############", "#bbbb#cccccccccccc#dddd#", "#bbbb+cccccccccccc+dddd#", "#bbbb#cc########cc#dddd#", "#bbbb#cc#mmmmmm#cc#dddd#",
    "######cc+mmmmmm+cc######", "#eeee#cc#mmmmmm#cc#ffff#", "#eeee+cc#mmmmmm#cc+ffff#", "#eeee#cc#mmmmmm#cc#ffff#", "#eeee#cc##,,+,##cc#ffff#",
    "######cccccccccccR######", "#ggggg##,,,+,,,##hhhhhh#", "#ggggg+aaaaaaaaa+hhhhhh#", "#ggggg#aaaaaaaaa#hhhhhh#", "###########EE###########",
  ],
  [ // il molo
    "########################", "#mmmmmmmmmmmmmmmmmmmmmm#", "#mmmmmmmmmmmmmmmmmmmmmm#", "#mmmmmmmmmmmmmmmmmmmmmm#", "Smmmmmmmmmmmmmmmmmmmmmm#",
    "##+####,,,,,+,,,,####+##", "#cccccccccccccccccccccc#", "#cccccccccccccccccccccR#", "###+#####+######+###+###", "#bbbbb#ddddd#aaaaaa#eee#",
    "#bbbbb#ddddd#aaaaaa#eee#", "#bbbbb+ddddd#aaaaaa#eee#", "#bbbbb#ddddd#aaaaaa+eee#", "#bbbbb#ddddd#aaaaaa#eee#", "###############EE#######",
  ],
];
export const PLAN_NAME = ["un corridoio e stanze ai lati", "un corridoio ad anello", "un capannone", "due ali", "un cortile in mezzo", "tante stanzette", "un caveau al centro", "un salone", "una sala con il giro intorno", "una sala lunga come un molo"];

// ------------------------------------------------------------------ gli arredi
/** T alto: copre la vista · W contro il muro · F piatto: ci si cammina sopra. Il resto è basso: ferma i piedi, non gli occhi. */
type Def = { label: string; w: number; f?: string; use?: Use };
export type Use = "rete" | "carte" | "cassa" | "trofeo" | "monitor" | "divise" | "luce" | "telefono" | "allarme" | "caffe" | "grata" | "nascondi" | "schermo" | "cestino" | "chiavi" | "posto";
const D = (label: string, w = 1, f = "", use?: Use): Def => ({ label, w, f, use });
export const OBJ = {
  // quello che si usa
  rack: D("armadio di rete", 1, "TW", "rete"), schedario: D("schedario", 1, "TW", "carte"), cassaforte: D("cassaforte", 1, "W", "cassa"), teca: D("teca", 1, "", "trofeo"),
  monitor: D("banco dei monitor", 2, "", "monitor"), armadietti: D("armadietti", 2, "TW", "divise"), contatore: D("quadro delle luci", 1, "TW", "luce"), telefono: D("telefono interno", 1, "W", "telefono"),
  sirena: D("allarme antincendio", 1, "W", "allarme"), caffe: D("macchinetta del caffè", 1, "TW", "caffe"), grata: D("grata dell'aria", 1, "WF", "grata"), guardaroba: D("armadio", 1, "TW", "nascondi"),
  computer: D("computer acceso", 1, "", "schermo"), cestino: D("cestino", 1, "", "cestino"), bacheca: D("bacheca delle chiavi", 1, "W", "chiavi"), telone: D("telone", 1, "", "nascondi"),
  // di tutti
  scrivania: D("scrivania", 2), pianta: D("pianta"), sedie: D("sedie", 2), divano: D("divano", 2), tavolo: D("tavolo", 2), libreria: D("libreria", 2, "TW"), scaffale: D("scaffale", 2, "T"), scatole: D("scatole"),
  lavandino: D("lavandini", 2, "W"), bagno: D("cabina", 1, "TW", "nascondi"), secchio: D("secchio e spazzolone"), frigo: D("frigorifero", 1, "TW"), stampante: D("stampante", 1), lavagna: D("lavagna", 2, "W"), quadro: D("quadro", 1, "WF"),
  tappeto: D("tappeto", 3, "F"), estintore: D("estintore", 1, "WF"), banco: D("banco d'ingresso", 3), tornelli: D("tornelli", 1), orologio: D("orologio", 1, "WF"), fontana: D("fontana", 2), aiuola: D("aiuola", 2), panchina: D("panchina", 2),
  // dei mestieri
  roulette: D("roulette", 2), slot: D("slot", 1, "TW"), carte: D("tavolo da gioco", 2), letto: D("letto", 2), valigie: D("valigie", 1), carrello: D("carrello"), spina: D("bancone", 3), sgabelli: D("sgabelli", 2), jukebox: D("jukebox", 1, "TW"),
  vetrina: D("vetrina", 2), orologi: D("orologi a pendolo", 1, "TW"), chitarre: D("strumenti appesi", 2, "W"), globo: D("mappamondo"), partenze: D("tabellone", 3, "W"), container: D("container", 3, "T"), bobina: D("bobina di cavo", 1), muletto: D("muletto", 2, "T"),
  merci: D("scaffale delle merci", 2, "T"), cassa: D("cassa", 1), nastro: D("nastro trasportatore", 3), braccio: D("braccio meccanico", 1, "T"), pressa: D("pressa", 2, "T"), postazioni: D("postazioni", 2), calcetto: D("calciobalilla", 2), timbri: D("tavolo dei timbri", 2),
  pile: D("pile di fascicoli"), console: D("console di volo", 2), vetrata: D("binocolo"), sbarre: D("cella", 2, "TW"), giudice: D("scranno", 3, "T"), panche: D("panche", 3), bilancia: D("bilancia"), mappa: D("tavolo con la mappa", 3), radio: D("ponte radio", 1, "TW"),
  sportello: D("sportello", 2, "T"), numeri: D("distributore di numeri", 1, "T"), banchi: D("banchi", 2), cattedra: D("cattedra", 2), scheletro: D("scheletro", 1, "T"), libri: D("scaffale dei libri", 3, "T"), leggio: D("leggio"), barella: D("letto di corsia", 2), flebo: D("flebo"),
  medicine: D("armadio dei farmaci", 2, "TW"), alambicchi: D("banco del farmacista", 2), mixer: D("mixer", 3), telecamera: D("telecamera da studio", 1), scena: D("poltrone del salotto", 3), rotativa: D("rotativa", 3, "T"), balle: D("balle di carta", 1), luminoso: D("tavolo luminoso", 2),
  trasformatore: D("trasformatore", 2, "T"), leve: D("quadro di manovra", 3, "TW"), isolatori: D("isolatori", 1), pompa: D("pompa", 2, "T"), vasca: D("vasca", 3), valvole: D("valvole", 2, "W"), plastico: D("plastico della città", 3), semaforo: D("semafori", 1, "T"),
  centralino: D("centralino", 3, "TW"), permutatore: D("permutatore", 2, "T"), cassette: D("cassette di sicurezza", 2, "TW"), preziosi: D("tavolo dei preziosi", 2), scambi: D("banco degli scambi", 3), listino: D("listino luminoso", 3, "W"), schermo: D("schermo radar", 2),
  mappamuro: D("mappa a parete", 3, "W"), cappa: D("cappa", 2, "TW"), provette: D("banco delle provette", 2), cavie: D("gabbiette", 1, "T"), reattore: D("camera di prova", 2, "T"), nastri: D("unità a nastro", 1, "TW"), torre: D("torre di calcolo", 1, "T"), freddo: D("condizionatore", 1, "TW"),
} satisfies Record<string, Def>;
export type ObjKind = keyof typeof OBJ;
export const objDef = (k: ObjKind): Def => OBJ[k];
export type Obj = { i: number; k: ObjKind; x: number; y: number; w: number };

// ------------------------------------------------------------------ le stanze
export type Floor = "moquette" | "piastrelle" | "parquet" | "cemento" | "linoleum" | "griglia" | "marmo" | "erba";
export type RoomDef = { label: string; floor: Floor; tint: string; wall: ObjKind[]; mid: ObjKind[]; must?: ObjKind[] };
export const ROOMS = {
  atrio: { label: "l'atrio", floor: "marmo", tint: "#8a8478", wall: ["quadro", "orologio", "estintore", "telefono", "sirena"], mid: ["banco", "sedie", "pianta", "pianta", "tornelli", "cestino"], must: ["banco"] },
  corridoio: { label: "il corridoio", floor: "linoleum", tint: "#76808a", wall: ["quadro", "estintore", "caffe", "orologio", "sirena", "quadro"], mid: ["pianta", "cestino"], must: ["caffe"] },
  cortile: { label: "il cortile", floor: "erba", tint: "#3e6a44", wall: [], mid: ["fontana", "aiuola", "panchina", "aiuola"], must: [] },
  rete: { label: "la sala macchine", floor: "griglia", tint: "#3c4658", wall: ["rack", "rack", "freddo", "contatore", "nastri"], mid: ["torre", "scatole"], must: ["rack", "contatore"] },
  archivio: { label: "l'archivio", floor: "cemento", tint: "#6e685c", wall: ["schedario", "schedario", "libreria", "schedario", "libreria"], mid: ["pile", "scatole", "tavolo", "scaffale"], must: ["schedario"] },
  direzione: { label: "la direzione", floor: "parquet", tint: "#7a5434", wall: ["cassaforte", "libreria", "quadro", "guardaroba"], mid: ["tappeto", "scrivania", "divano", "pianta", "globo"], must: ["cassaforte", "scrivania"] },
  guardiola: { label: "la guardiola", floor: "linoleum", tint: "#5c6a5e", wall: ["bacheca", "radio", "frigo", "orologio"], mid: ["monitor", "sedie"], must: ["monitor", "bacheca"] },
  spogliatoio: { label: "lo spogliatoio", floor: "piastrelle", tint: "#8aa0a8", wall: ["armadietti", "armadietti", "bagno", "lavandino"], mid: ["panchina", "secchio"], must: ["armadietti"] },
  uffici: { label: "gli uffici", floor: "moquette", tint: "#4a5a78", wall: ["schedario", "lavagna", "libreria", "telefono"], mid: ["scrivania", "computer", "scrivania", "stampante", "cestino", "pianta"], must: ["computer", "cestino"] },
  riunioni: { label: "la sala riunioni", floor: "moquette", tint: "#5a4a6a", wall: ["lavagna", "quadro", "guardaroba"], mid: ["tavolo", "tavolo", "sedie", "pianta"], must: ["tavolo"] },
  bagni: { label: "i bagni", floor: "piastrelle", tint: "#7a9aa4", wall: ["bagno", "bagno", "lavandino", "bagno"], mid: ["secchio"], must: ["bagno"] },
  cucinino: { label: "il cucinino", floor: "piastrelle", tint: "#a08a68", wall: ["frigo", "caffe", "lavandino", "frigo"], mid: ["tavolo", "sedie", "cestino"], must: ["caffe"] },
  deposito: { label: "il deposito", floor: "cemento", tint: "#68645c", wall: ["guardaroba", "scatole", "schedario"], mid: ["scaffale", "scatole", "telone", "scaffale", "scatole", "secchio"], must: ["telone"] },
  caveau: { label: "il caveau", floor: "griglia", tint: "#5a5e6a", wall: ["cassette", "cassette"], mid: ["preziosi"], must: ["preziosi"] },
  sala: { label: "la sala", floor: "moquette", tint: "#5a3a44", wall: [], mid: [], must: [] },
} satisfies Record<string, RoomDef>;
export type RoomId = keyof typeof ROOMS;

/** Come cambia il gioco in una sede. lit luci sempre accese · loud il rumore copre i passi · squeak i passi si sentono di più · dog c'è un cane ·
 *  laser raggi nella sala · auto le luci si accendono da sole · nap la guardia si appisola · cams telecamere in più · staff gente al lavoro anche di notte · quiet meno guardie */
export type Rule = "lit" | "loud" | "squeak" | "dog" | "laser" | "auto" | "nap" | "cams" | "staff" | "quiet";
export type Site = { hall: string; floor: Floor; tint: string; wall: ObjKind[]; mid: ObjKind[]; must: ObjKind[]; rooms: RoomId[]; plans: number[]; rule: Rule[] };
const S = (hall: string, floor: Floor, tint: string, wall: string, mid: string, must: string, rooms: string, plans: number[], rule: string): Site =>
  ({ hall, floor, tint, wall: wall.split(" ").filter(Boolean) as ObjKind[], mid: mid.split(" ").filter(Boolean) as ObjKind[], must: must.split(" ").filter(Boolean) as ObjKind[], rooms: rooms.split(" ") as RoomId[], plans, rule: rule.split(" ").filter(Boolean) as Rule[] });
export const SITES: Record<DeptId, Site> = {
  casino: S("la sala da gioco", "moquette", "#7a2434", "slot slot slot slot slot quadro", "tappeto roulette carte roulette carte sgabelli pianta", "roulette slot", "guardiola direzione rete spogliatoio cucinino archivio bagni", [2, 7, 8, 0], "lit cams staff"),
  hotel: S("le camere", "moquette", "#6a3a3a", "guardaroba quadro lavandino guardaroba quadro", "letto valigie letto carrello letto tappeto sedie", "letto guardaroba", "guardiola direzione deposito rete archivio cucinino bagni", [5, 3, 0], "staff quiet"),
  bancone: S("il locale", "parquet", "#5a3420", "jukebox frigo slot quadro frigo", "spina sgabelli tavolo sedie tavolo sgabelli", "spina jukebox", "cucinino direzione deposito rete bagni guardiola archivio", [7, 2, 3], "loud staff"),
  pegni: S("il banco dei pegni", "parquet", "#4e4030", "orologi chitarre orologi libreria chitarre", "vetrina vetrina teca cassa scatole vetrina", "vetrina orologi", "deposito direzione guardiola rete archivio bagni cucinino", [0, 6, 3], "dog squeak"),
  viaggi: S("la sala partenze", "linoleum", "#3a5a78", "partenze quadro telefono quadro", "banco sedie valigie sedie globo pianta sedie", "partenze valigie", "uffici guardiola rete archivio direzione cucinino bagni", [7, 9, 4], "lit"),
  porto: S("il piazzale coperto", "cemento", "#5a5a52", "radio estintore contatore", "container bobina container muletto scatole container bobina", "container muletto", "guardiola uffici spogliatoio rete deposito archivio direzione", [2, 9, 7], "dog loud"),
  negozio: S("il magazzino", "cemento", "#6a5c48", "guardaroba estintore telefono", "merci merci scatole cassa merci scatole carrello merci", "merci cassa", "uffici deposito guardiola rete direzione archivio bagni", [2, 7, 0], "quiet"),
  linea: S("la linea", "cemento", "#585c60", "contatore valvole estintore", "nastro braccio nastro pressa bobina nastro braccio scatole", "nastro braccio", "spogliatoio uffici guardiola rete deposito archivio direzione", [2, 9, 7], "loud staff"),
  codice: S("lo stanzone dei programmatori", "moquette", "#34506a", "lavagna libreria frigo lavagna", "postazioni postazioni calcetto postazioni computer pianta postazioni", "postazioni calcetto", "rete cucinino riunioni direzione guardiola archivio bagni", [7, 4, 1], "auto quiet"),
  pratiche: S("la stanza delle pratiche", "moquette", "#5a5a44", "schedario libreria schedario orologio", "timbri pile scrivania pile timbri pile stampante", "timbri pile", "archivio direzione guardiola rete riunioni cucinino bagni", [0, 1, 5], "nap"),
  torre: S("la sala di controllo", "moquette", "#2e4258", "mappamuro orologio radio", "console vetrata console sedie console", "console mappamuro", "rete guardiola riunioni spogliatoio direzione archivio cucinino", [8, 6, 3], "staff cams"),
  celle: S("il braccio", "cemento", "#5e625e", "sbarre sbarre sbarre sbarre estintore", "panchina tavolo secchio panchina", "sbarre", "guardiola archivio spogliatoio rete direzione cucinino deposito", [9, 5, 1], "lit dog"),
  udienze: S("l'aula", "parquet", "#6a4426", "quadro orologio libreria quadro", "giudice panche bilancia panche panche scrivania", "giudice panche", "archivio direzione guardiola rete riunioni bagni cucinino", [8, 4, 1], "squeak nap"),
  centrale: S("la sala operativa", "linoleum", "#2c3c5c", "mappamuro radio schermo radio", "mappa postazioni schermo postazioni sedie", "mappa radio", "guardiola spogliatoio rete archivio direzione cucinino riunioni", [1, 8, 7], "lit staff cams"),
  sportello: S("il salone degli sportelli", "marmo", "#7a7a6c", "orologio telefono quadro", "sportello sportello numeri sedie sportello sedie pianta", "sportello numeri", "archivio uffici guardiola rete direzione cucinino bagni", [7, 0, 4], "nap quiet"),
  aule: S("l'aula magna", "linoleum", "#7a6a44", "lavagna libreria scheletro lavagna", "cattedra banchi banchi banchi banchi globo banchi", "banchi lavagna", "archivio rete direzione guardiola deposito cucinino bagni", [4, 5, 0], "quiet squeak"),
  scaffali: S("la sala di lettura", "parquet", "#5c4428", "libreria libreria orologio libreria", "libri leggio libri tavolo libri globo", "libri leggio", "archivio direzione deposito rete guardiola uffici bagni", [1, 7, 4], "squeak quiet"),
  corsia: S("la corsia", "piastrelle", "#6a9a98", "medicine lavandino guardaroba", "barella flebo barella carrello barella flebo barella", "barella medicine", "spogliatoio guardiola archivio rete direzione cucinino bagni", [9, 5, 1], "lit staff"),
  ricette: S("il laboratorio dei farmaci", "piastrelle", "#7aa08a", "medicine frigo medicine lavandino", "alambicchi cassa alambicchi scatole vetrina", "medicine alambicchi", "deposito direzione rete guardiola archivio bagni cucinino", [0, 6, 3], "cams"),
  regia: S("lo studio", "linoleum", "#3a2c4c", "schermo contatore quadro", "scena telecamera mixer telecamera sedie", "scena telecamera mixer", "riunioni spogliatoio rete guardiola archivio direzione cucinino", [8, 7, 2], "staff squeak"),
  bozze: S("la redazione", "linoleum", "#5a5450", "lavagna orologio schedario", "postazioni luminoso rotativa balle postazioni pile", "luminoso rotativa", "archivio direzione riunioni rete guardiola cucinino bagni", [7, 2, 1], "loud staff"),
  quadro: S("la sala di manovra", "cemento", "#585030", "leve orologio leve", "trasformatore isolatori trasformatore isolatori scrivania", "leve trasformatore", "guardiola rete spogliatoio uffici deposito archivio direzione", [2, 9, 0], "loud quiet"),
  pompe: S("la sala pompe", "griglia", "#3c5a60", "valvole valvole contatore", "pompa vasca pompa vasca bobina pompa", "pompa vasca", "guardiola spogliatoio deposito rete uffici archivio direzione", [9, 2, 4], "loud nap"),
  semafori: S("la sala del traffico", "linoleum", "#3c4648", "mappamuro schermo orologio", "plastico postazioni semaforo plastico semaforo sedie", "plastico semaforo", "rete uffici guardiola deposito archivio direzione cucinino", [1, 7, 3], "auto"),
  tabulati: S("la centrale telefonica", "griglia", "#4a4a5e", "centralino centralino estintore", "permutatore permutatore bobina permutatore scrivania permutatore", "centralino permutatore", "rete archivio guardiola uffici deposito direzione cucinino", [0, 9, 5], "loud auto"),
  cassette: S("la filiale", "marmo", "#6a6454", "cassette cassette quadro orologio", "sportello preziosi sedie sportello pianta", "cassette preziosi", "direzione guardiola archivio rete riunioni bagni cucinino", [6, 6, 1], "cams laser"),
  borsa: S("la sala delle grida", "parquet", "#3e4a3a", "listino orologio listino", "scambi postazioni scambi pile scambi cestino", "listino scambi", "direzione rete riunioni guardiola archivio cucinino bagni", [8, 1, 7], "cams auto"),
  radar: S("la sala radar", "griglia", "#26402e", "mappamuro radio schermo", "schermo schermo mappa schermo sedie", "schermo mappamuro", "guardiola rete archivio spogliatoio direzione riunioni deposito", [6, 1, 8], "cams dog laser"),
  esperimenti: S("il laboratorio", "piastrelle", "#8aa0a0", "cappa cappa frigo lavandino", "provette cavie reattore provette provette", "cappa provette reattore", "spogliatoio archivio rete guardiola direzione deposito bagni", [1, 4, 0], "laser quiet"),
  macchine: S("la sala calcolo", "griglia", "#343c50", "nastri nastri freddo nastri rack", "torre torre postazioni torre torre bobina", "nastri torre", "guardiola archivio direzione riunioni deposito cucinino bagni", [0, 1, 7], "loud auto"),
};

// ------------------------------------------------------------------ una sede
export type Lock = null | "chiave" | "badge" | "codice";
/** C'è almeno una porta con il tastierino? Dove non c'è, un codice non serve a niente. */
export const hasPad = (l: { doors: Door[] }) => l.doors.some((d) => d.lock === "codice");
export type Door = { c: number; lock: Lock; k: "porta" | "ingresso" | "servizio" };
export type Cam = { x: number; y: number; dir: number; arc: number; per: number; ph: number };
export type Beam = { x0: number; y: number; x1: number; per: number; on: number };
export type Room = { id: string; type: RoomId; label: string; floor: Floor; tint: string; cells: number[] };
export type Level = {
  plan: number; flip: boolean; cells: string[]; // una lettera per quadretto
  rooms: Record<string, Room>; objs: Obj[]; doors: Door[]; cams: Cam[]; beams: Beam[];
  routes: number[][]; // i giri delle guardie: quadretti da toccare
  posts: number[]; // dove sta chi lavora
  entry: { main: number; service: number; roof: number };
  rule: Rule[]; tier: number;
  solid: Uint8Array; // 1 fermo, 2 fermo e copre la vista
};
export const isWall = (ch: string) => ch === "#";
export const isDoor = (ch: string) => ch === "+" || ch === "E" || ch === "S";
export const isFloor = (ch: string) => ch >= "a" && ch <= "z";

export const PLACE_ROOM: Record<string, RoomId> = { a: "atrio", c: "corridoio", o: "cortile", k: "caveau" };
/** Costruisce la sede di un nodo. Lo stesso nome dà sempre la stessa sede. */
export function buildLevel(name: string, dept: DeptId, tier: number, sec = 0): Level {
  const site = SITES[dept];
  const r = rng(hash(`site:${name}`));
  const plan = site.plans[Math.floor(r() * site.plans.length)]!;
  const flip = r() < 0.5;
  const rows = PLANS[plan]!.map((q) => (flip ? [...q].reverse().join("") : q));
  const cells = rows.join("").split("").map((ch, c) => (ch === "R" ? (isFloor(rows.join("")[c - 1]!) ? rows.join("")[c - 1]! : rows.join("")[c + 1]!) : ch));
  const roof = rows.join("").indexOf("R");
  const rooms: Record<string, Room> = {};
  const bag = new Map<string, number[]>();
  cells.forEach((ch, c) => { if (isFloor(ch)) bag.set(ch, [...(bag.get(ch) ?? []), c]); });
  const spare = shuffled([...bag.keys()].filter((l) => !(l in PLACE_ROOM) && l !== "m"), r).sort((p, q) => bag.get(q)!.length - bag.get(p)!.length);
  // la guardiola sta meglio in una stanza piccola, il resto prende quello che c'è, nell'ordine del mestiere
  const kinds = site.rooms.slice(0, spare.length);
  if (kinds.includes("guardiola")) kinds.push(...kinds.splice(kinds.indexOf("guardiola"), 1));
  for (const [l, cs] of bag) {
    const type: RoomId = l === "m" ? "sala" : PLACE_ROOM[l] ?? kinds[spare.indexOf(l)] ?? "deposito";
    const def = ROOMS[type];
    rooms[l] = { id: l, type, label: l === "m" ? site.hall : def.label, floor: l === "m" ? site.floor : def.floor, tint: l === "m" ? site.tint : def.tint, cells: cs };
  }
  const doors: Door[] = [];
  const near = (c: number) => DIRS.map(([dx, dy]) => cells[at(xOf(c) + dx, yOf(c) + dy)] ?? "#").filter(isFloor);
  const LOCKED: Partial<Record<RoomId, Lock[]>> = { rete: tier > 2 ? ["badge", "codice"] : ["badge", "chiave"], archivio: ["chiave", null, tier > 2 ? "codice" : "badge"], direzione: ["chiave", "codice"], caveau: ["codice"], guardiola: [null], deposito: ["chiave", null], sala: [null, "badge", null] };
  cells.forEach((ch, c) => {
    if (ch === "E") doors.push({ c, lock: "chiave", k: "ingresso" });
    else if (ch === "S") doors.push({ c, lock: tier > 1 ? "badge" : "chiave", k: "servizio" });
    else if (ch === "+") {
      const ts = near(c).map((l) => rooms[l]!.type);
      const t = ts.find((q) => LOCKED[q] && q !== "sala") ?? ts.find((q) => LOCKED[q]);
      const l = t ? LOCKED[t]![Math.floor(r() * LOCKED[t]!.length)]! : null;
      doors.push({ c, lock: l && (tier > 1 || t !== "sala") ? l : null, k: "porta" });
    }
  });
  // ogni stanza ha almeno una porta che si apre senza codice, se non è il caveau
  const solid = new Uint8Array(GW * GH);
  cells.forEach((ch, c) => { if (ch === "#") solid[c] = 2; else if (ch === ",") solid[c] = 1; });
  const objs: Obj[] = [];
  const front = new Set<number>(); // davanti alle porte non si mette niente
  cells.forEach((ch, c) => { if (isDoor(ch) || c === roof) for (const [dx, dy] of [[0, 0], ...DIRS]) front.add(at(xOf(c) + dx!, yOf(c) + dy!)); });
  /** Da un quadretto libero si arriva a tutti gli altri? */
  const seen = new Uint16Array(GW * GH);
  const stack = new Int16Array(GW * GH);
  let turn = 0;
  const whole = () => {
    let free = 0;
    let from = -1;
    for (let c = 0; c < GW * GH; c += 1) if (!solid[c]) (free += 1), (from = c);
    turn += 1;
    let top = 0;
    let n = 0;
    const go = (d: number) => { if (!solid[d] && seen[d] !== turn) (seen[d] = turn), (stack[top++] = d); };
    go(from);
    while (top) {
      const c = stack[--top]!;
      const x = c % GW;
      n += 1;
      if (x > 0) go(c - 1);
      if (x < GW - 1) go(c + 1);
      if (c >= GW) go(c - GW);
      if (c < GW * (GH - 1)) go(c + GW);
    }
    return n === free;
  };
  const taken = new Set<number>();
  /** Accanto a ogni arredo già messo resta un quadretto libero: quello che si vede si deve poter toccare. */
  const handy = (o: { x: number; y: number; w: number }) => { for (let i = 0; i < o.w; i += 1) for (const [dx, dy] of [[0, 0], ...DIRS]) { const c = at(o.x + i + dx!, o.y + dy!); if (!solid[c] && !isDoor(cells[c] ?? "#")) return true; } return false; };
  function place(k: ObjKind, room: Room): boolean {
    const d = objDef(k);
    const wall = d.f?.includes("W");
    const flat = d.f?.includes("F");
    const spots = shuffled(room.cells, r).filter((c) => {
      const x = xOf(c);
      const y = yOf(c);
      for (let i = 0; i < d.w; i += 1) { const q = at(x + i, y); if (x + i >= GW || cells[q] !== room.id || taken.has(q) || (!(flat && !wall) && front.has(q)) || (wall && cells[at(x + i, y - 1)] !== "#")) return false; }
      if (!wall && !flat && yOf(c) > 0 && cells[at(x, y - 1)] === "#" && room.cells.length > 12) return false; // il muro resta agli arredi da muro
      return true;
    });
    for (const c of spots.slice(0, 14)) {
      const x = xOf(c);
      const y = yOf(c);
      const mine = Array.from({ length: d.w }, (_, i) => at(x + i, y));
      if (!flat) { for (const q of mine) solid[q] = d.f?.includes("T") ? 2 : 1; if (!whole() || !handy({ x, y, w: d.w }) || !objs.every(handy)) { for (const q of mine) solid[q] = 0; continue; } }
      if (!flat || wall) for (const q of mine) taken.add(q);
      objs.push({ i: objs.length, k, x, y, w: d.w });
      return true;
    }
    return false;
  }
  const recipe = (room: Room) => (room.type === "sala" ? { wall: site.wall, mid: site.mid, must: site.must } : ROOMS[room.type]) as { wall: ObjKind[]; mid: ObjKind[]; must: ObjKind[] };
  for (const room of Object.values(rooms)) for (const k of recipe(room).must) place(k, room);
  // quello che serve a giocare c'è sempre: se manca la stanza giusta, finisce in un'altra
  const need: [ObjKind, RoomId[]][] = [["rack", ["rete", "deposito", "uffici", "guardiola"]], ["schedario", ["archivio", "uffici", "direzione"]], ["cassaforte", ["direzione", "uffici", "archivio"]], ["monitor", ["guardiola", "uffici"]], ["bacheca", ["guardiola", "uffici"]],
    ["armadietti", ["spogliatoio", "deposito", "guardiola", "cucinino"]], ["contatore", ["rete", "deposito", "guardiola"]], ["telefono", ["atrio", "uffici"]], ["sirena", ["corridoio", "atrio"]], ["cestino", ["uffici", "corridoio", "atrio"]], ["computer", ["uffici", "direzione", "riunioni", "guardiola"]], ["guardaroba", ["direzione", "riunioni", "deposito"]]];
  const all = Object.values(rooms);
  for (const [k, where] of need) {
    if (objs.some((o) => o.k === k)) continue;
    const order = [...where.flatMap((t) => all.filter((q) => q.type === t)), ...shuffled(all.filter((q) => q.type !== "cortile" && q.type !== "caveau"), r)];
    order.some((q) => place(k, q));
  }
  // il pezzo forte sta nel caveau, se c'è, altrimenti nella sala o in direzione
  const [strong] = [all.find((q) => q.type === "caveau"), r() < 0.4 ? all.find((q) => q.type === "direzione") : undefined, all.find((q) => q.type === "sala")].filter(Boolean) as Room[];
  if (!objs.some((o) => o.k === "teca")) place("teca", strong!) || all.some((q) => place("teca", q));
  // due o tre grate, in stanze diverse
  for (const q of shuffled(all.filter((z) => !["cortile", "caveau", "atrio"].includes(z.type)), r).slice(0, 4)) if (objs.filter((o) => o.k === "grata").length < 3) place("grata", q);
  for (const room of Object.values(rooms)) {
    const def = recipe(room);
    const size = room.cells.length;
    const have = (k: ObjKind) => objs.filter((o) => o.k === k && cells[at(o.x, o.y)] === room.id).length;
    const want = (l: readonly ObjKind[], k: ObjKind) => l.filter((q) => q === k).length;
    let left = Math.round(size * (room.type === "corridoio" ? 0.12 : room.type === "atrio" ? 0.2 : 0.34));
    for (const k of [...def.wall, ...def.mid] as ObjKind[]) if (left > 0 && have(k) < Math.max(1, want(def.wall, k) + want(def.mid, k)) && place(k, room)) left -= objDef(k).w;
    // le sale grandi si riempiono, con quello che è loro
    for (let i = 0; room.type === "sala" && left > 0 && i < 24; i += 1) { const l = [...site.mid, ...site.wall]; const k = l[Math.floor(r() * l.length)]!; if (k !== "tappeto" && place(k, room)) left -= objDef(k).w; }
  }
  // le guardie girano fra le stanze: ognuna ha il suo giro, e ci passa dal corridoio
  const open = (room: Room) => room.cells.filter((c) => !solid[c] && !front.has(c));
  const spot = (room: Room) => { const l = open(room); const mx = room.cells.reduce((n, c) => n + xOf(c), 0) / room.cells.length; const my = room.cells.reduce((n, c) => n + yOf(c), 0) / room.cells.length; return l.sort((p, q) => Math.hypot(xOf(p) - mx, yOf(p) - my) - Math.hypot(xOf(q) - mx, yOf(q) - my))[Math.floor(r() * Math.min(5, l.length))] ?? room.cells[0]!; };
  const tour = shuffled(all.filter((q) => !["caveau", "bagni"].includes(q.type)), r);
  const routes: number[][] = [];
  const n = Math.max(1, Math.min(4, 1 + Math.floor((tier + sec) / 2) - (site.rule.includes("quiet") ? 1 : 0) + (plan === 5 || plan === 1 ? 1 : 0)));
  for (let i = 0; i < n; i += 1) {
    const mine = [...tour.filter((_, j) => j % n === i), ...(i === 0 ? all.filter((q) => q.type === "atrio") : [all.find((q) => q.type === "corridoio") ?? all[0]!])];
    const l = [...new Set(mine)].map(spot);
    if (l.length < 2) l.push(spot(rooms.c ?? all[0]!));
    routes.push(l);
  }
  // le telecamere stanno negli angoli alti e guardano verso il basso
  const cams: Cam[] = [];
  const eyes = shuffled(all.filter((q) => ["atrio", "corridoio", "sala", "rete"].includes(q.type)), r);
  const many = Math.min(6, Math.floor((tier + 1) / 2) + (site.rule.includes("cams") ? 2 : 0) + (sec > 1 ? 1 : 0));
  for (let i = 0; i < many; i += 1) {
    const q = eyes[i % eyes.length]!;
    const tops = q.cells.filter((c) => cells[c - GW] === "#" && cells[c - GW - 0] !== "+" && !cams.some((k) => Math.abs(k.x - xOf(c)) < 5 && k.y === yOf(c)));
    const c = tops[Math.floor(r() * tops.length)];
    if (c === undefined) continue;
    cams.push({ x: xOf(c), y: yOf(c), dir: Math.PI / 2 + (xOf(c) < 7 ? -0.35 : xOf(c) > 16 ? 0.35 : 0), arc: 0.75, per: 14 + Math.floor(r() * 8), ph: Math.floor(r() * 20) });
  }
  const beams: Beam[] = [];
  if (site.rule.includes("laser")) {
    const q = rooms.k ?? rooms.m!;
    const ys = [...new Set(q.cells.map(yOf))].sort((x, y) => x - y);
    for (const y of q === rooms.k ? ys.slice(-1) : ys.filter((_, i) => i % 3 === 1)) {
      const xs = q.cells.filter((c) => yOf(c) === y).map(xOf);
      beams.push({ x0: Math.min(...xs), y, x1: Math.max(...xs), per: 9 + Math.floor(r() * 4), on: 5 + Math.floor(r() * 2) });
    }
  }
  const posts = shuffled(all.filter((q) => ["sala", "uffici", "guardiola", "rete", "cucinino", "archivio"].includes(q.type)), r).map(spot);
  const inside = (ch: string) => { const c = cells.indexOf(ch); const l = DIRS.map(([dx, dy]) => [xOf(c) + dx, yOf(c) + dy] as const).filter(([x, y]) => x >= 0 && y >= 0 && x < GW && y < GH && isFloor(cells[at(x, y)]!)); return at(l[0]![0], l[0]![1]); };
  return { plan, flip, cells, rooms, objs, doors, cams, beams, routes, posts, entry: { main: inside("E"), service: inside("S"), roof }, rule: site.rule, tier, solid };
}
