// Il cielo sopra: satelliti su orbite vere, l'antenna da puntare, quello che si riceve e le stazioni che leggono numeri.
// Le orbite sono cerchi inclinati che girano come vuole Keplero, con la Terra che ruota sotto: server e browser fanno lo stesso conto,
// quindi un passaggio annunciato alle 21:14 comincia alle 21:14 per tutti. Il gioco sta in server/orbit.ts.
import { wrapLon } from "./air.ts";

const RAD = Math.PI / 180, RE = 6371, MU = 398600.4418, DAY = 86400_000, T0 = Date.UTC(2026, 0, 1);
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));

// ------------------------------------------------------------------ i satelliti
export type SatKind = "meteo" | "occhi" | "radio" | "ponte" | "casa" | "spento" | "ignoto";
export type BandId = "vhf" | "uhf" | "elle";
export const BANDS: Record<BandId, string> = { vhf: "137 MHz", uhf: "435 MHz", elle: "1700 MHz" };
export const KINDS: Record<SatKind, { label: string; one: string; gives: string; color: string }> = {
  meteo: { label: "Occhi sul tempo", one: "Satellite del tempo", gives: "Una fotografia delle nuvole, com'erano in quel momento.", color: "#6ac8f8" },
  occhi: { label: "Occhi sulla gente", one: "Satellite da ricognizione", gives: "Una fotografia a strisce, mescolate. Va ricomposta.", color: "#ff6a5a" },
  radio: { label: "Radioamatori", one: "Satellite dei radioamatori", gives: "Qualcuno che chiama, dall'altra parte della stessa ombra.", color: "#8adf6a" },
  ponte: { label: "Ponti", one: "Ponte telefonico", gives: "Mezza conversazione che non era per te.", color: "#ffb42a" },
  casa: { label: "Una casa", one: "Stazione abitata", gives: "Tre persone, e un oblò.", color: "#fff0c8" },
  spento: { label: "Spenti", one: "Satellite dato per morto", gives: "Un battito debole. Forse si può svegliare.", color: "#a08ac8" },
  ignoto: { label: "Fuori catalogo", one: "Non risulta", gives: "Non risulta.", color: "#ff8ac8" },
};
export type SatId = "nembo" | "cirro" | "monsone" | "brina" | "lince" | "basilisco" | "vedetta" | "falco" | "passero" | "lucciola" | "dado" | "cicala" | "perla" | "corriere" | "filo" | "belvedere" | "tordo" | "vespa" | "quercia" | "giona" | "magellana" | "rondine";
export type Sat = { label: string; kind: SatKind; /** km */ alt: number; /** gradi */ inc: number; /** nodo e fase alla partenza, in gradi */ raan: number; ph: number; band: BandId; year: number; note: string };
export const SATS: Record<SatId, Sat> = {
  nembo: { label: "Nembo 7", kind: "meteo", alt: 824, inc: 98.7, raan: 40, ph: 10, band: "vhf", year: 1994, note: "Fotografa nuvole da quando le nuvole erano in bianco e nero. Il suo tic-tac si riconosce da lontano." },
  cirro: { label: "Cirro 2", kind: "meteo", alt: 856, inc: 98.9, raan: 130, ph: 200, band: "vhf", year: 1998, note: "Gemello di Nembo, con un pannello che si è aperto a metà. Lavora lo stesso." },
  monsone: { label: "Monsone 1", kind: "meteo", alt: 790, inc: 38, raan: 250, ph: 80, band: "vhf", year: 2001, note: "Non sale mai verso i poli. Si è innamorato dell'equatore e non ha cambiato idea." },
  brina: { label: "Brina 4", kind: "meteo", alt: 872, inc: 82.5, raan: 310, ph: 300, band: "elle", year: 2019, note: "Immagini finissime, se hai una parabola che le regge." },
  lince: { label: "Lince 3", kind: "occhi", alt: 486, inc: 97.4, raan: 75, ph: 140, band: "uhf", year: 2031, note: "Legge le targhe, dicono. Chi lo dice poi cambia argomento." },
  basilisco: { label: "Basilisco", kind: "occhi", alt: 534, inc: 63.4, raan: 185, ph: 20, band: "elle", year: 2034, note: "Tre bilanci diversi lo pagano, e nessuno dei tre sa degli altri due." },
  vedetta: { label: "Vedetta 11", kind: "occhi", alt: 618, inc: 97.9, raan: 285, ph: 250, band: "uhf", year: 2029, note: "L'undicesima. Delle prime dieci non parla nessuno." },
  falco: { label: "Falco pescatore", kind: "occhi", alt: 452, inc: 51.8, raan: 5, ph: 320, band: "elle", year: 2036, note: "Ufficialmente conta i pescherecci." },
  passero: { label: "Passero", kind: "radio", alt: 702, inc: 98.1, raan: 210, ph: 60, band: "uhf", year: 2004, note: "Un cubo grande come una scatola di scarpe, costruito in un garage. Funziona ancora." },
  lucciola: { label: "Lucciola", kind: "radio", alt: 786, inc: 64.6, raan: 95, ph: 180, band: "vhf", year: 2011, note: "Lampeggia in codice, per chi la guarda e per chi l'ascolta." },
  dado: { label: "Dado 6", kind: "radio", alt: 548, inc: 45, raan: 340, ph: 110, band: "uhf", year: 2027, note: "Sei facce, sei antenne. Risponde sempre dalla faccia sbagliata." },
  cicala: { label: "Cicala", kind: "radio", alt: 1336, inc: 66, raan: 160, ph: 0, band: "vhf", year: 1992, note: "La batteria è morta anni fa. Canta solo quando prende il sole." },
  perla: { label: "Perla 3", kind: "ponte", alt: 1414, inc: 52, raan: 120, ph: 270, band: "uhf", year: 2016, note: "Porta le telefonate di chi è troppo lontano da tutto." },
  corriere: { label: "Corriere 40", kind: "ponte", alt: 781, inc: 86.4, raan: 20, ph: 90, band: "elle", year: 2022, note: "Quaranta corrieri in fila, uno dietro l'altro. Gli altri trentanove sono cifrati meglio." },
  filo: { label: "Filo d'erba", kind: "ponte", alt: 1190, inc: 58, raan: 265, ph: 330, band: "vhf", year: 2009, note: "Messaggi corti per navi, bestiame e fidanzati." },
  belvedere: { label: "Belvedere", kind: "casa", alt: 418, inc: 51.6, raan: 60, ph: 45, band: "vhf", year: 2025, note: "Quattro stanze, sei oblò, tre persone. Fa il giro del mondo in un'ora e mezza e non arriva mai." },
  tordo: { label: "Tordo", kind: "spento", alt: 962, inc: 74, raan: 230, ph: 210, band: "vhf", year: 1978, note: "Spento con una lettera, nel 1986. La lettera era per qualcun altro." },
  vespa: { label: "Vespa 2", kind: "spento", alt: 1102, inc: 83, raan: 15, ph: 150, band: "uhf", year: 1983, note: "Gira su se stessa come una trottola offesa." },
  quercia: { label: "Quercia", kind: "spento", alt: 894, inc: 66, raan: 145, ph: 340, band: "vhf", year: 1969, note: "La più vecchia che batte ancora. Nessuno le ha detto di smettere." },
  giona: { label: "Giona", kind: "spento", alt: 1478, inc: 50, raan: 300, ph: 30, band: "uhf", year: 1996, note: "Contava le balene. Poi hanno finito i soldi, non le balene." },
  magellana: { label: "Magellana", kind: "spento", alt: 1204, inc: 34, raan: 80, ph: 220, band: "elle", year: 2002, note: "Perse la bussola in una tempesta solare. Da allora trasmette verso il lato sbagliato." },
  rondine: { label: "Rondine", kind: "ignoto", alt: 1131, inc: 57, raan: 200, ph: 285, band: "vhf", year: 1971, note: "Non è in nessun elenco. Eppure qualcuno le corregge la rotta, tutte le notti, da quasi settant'anni." },
};
export const SAT_IDS = Object.keys(SATS) as SatId[];
export const DEAD_IDS = SAT_IDS.filter((k) => SATS[k].kind === "spento");

// ------------------------------------------------------------------ dove sono
type El = { a: number; n: number; dr: number; i: number };
const els = new Map<SatId, El>();
const elOf = (id: SatId): El => { let e = els.get(id); if (!e) { const s = SATS[id], a = RE + s.alt, i = s.inc * RAD; els.set(id, (e = { a, i, n: Math.sqrt(MU / a ** 3), dr: -2.06474e14 * a ** -3.5 * Math.cos(i) })); } return e; };
/** Quanto dura un giro, in minuti. */
export const periodOf = (id: SatId) => (Math.PI * 2) / elOf(id).n / 60;
const sidereal = (ms: number) => 280.46061837 + 360.98564736629 * (ms / DAY - 10957.5);
/** Il punto della Terra che ha sotto, e il numero del giro. */
export function under(id: SatId, ms: number): { lat: number; lon: number; rev: number } {
  const s = SATS[id], e = elOf(id), t = (ms - T0) / 1000, turn = s.ph * RAD + e.n * t, u = turn % (Math.PI * 2);
  return { lat: Math.asin(Math.sin(e.i) * Math.sin(u)) / RAD, lon: wrapLon(s.raan + (e.dr * t) / 86400 + Math.atan2(Math.cos(e.i) * Math.sin(u), Math.cos(u)) / RAD - (sidereal(ms) % 360)), rev: Math.floor(turn / (Math.PI * 2)) };
}
export type Site = { city: string; lat: number; lon: number };
/** Dove guardare: azimut da nord, altezza sull'orizzonte, distanza in km. */
export function lookAt(id: SatId, at: Site, ms: number): { az: number; el: number; km: number } {
  const p = under(id, ms), a = elOf(id).a, f1 = at.lat * RAD, f2 = p.lat * RAD, dl = (p.lon - at.lon) * RAD;
  const c = clamp(Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl), -1, 1), km = Math.sqrt(a * a + RE * RE - 2 * a * RE * c);
  return { az: (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / RAD + 360) % 360, el: Math.asin(clamp((a * c - RE) / km, -1, 1)) / RAD, km };
}
/** L'altezza del sole in un punto. */
export function sunOver(lat: number, lon: number, ms: number): number {
  const d = (ms - Date.UTC(2026, 2, 20, 12)) / DAY, dec = 23.44 * Math.sin((d / 365.24) * Math.PI * 2) * RAD, h = ((((ms / 3600_000) % 24) - 12) * 15 + lon) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(h)) / RAD;
}
/** Il sole lo illumina ancora: lassù tramonta più tardi. */
export const litAt = (id: SatId, ms: number) => { const p = under(id, ms); return sunOver(p.lat, p.lon, ms) > -Math.acos(RE / elOf(id).a) / RAD; };

export const MIN_EL = 6;
export type Pass = { id: string; sat: SatId; aos: number; los: number; tca: number; max: number; az0: number; az1: number; /** si vede a occhio nudo, nuvole permettendo */ eye: boolean };
/** I passaggi sopra un posto. Si va a passi di un minuto, e l'inizio e la fine si affinano al secondo. */
export function passesOf(id: SatId, at: Site, from: number, to: number): Pass[] {
  const out: Pass[] = [], step = 60_000, up = (ms: number) => lookAt(id, at, ms).el > MIN_EL;
  const edge = (a: number, b: number) => { const v = up(a); while (b - a > 1000) { const m = (a + b) / 2; if (up(m) === v) a = m; else b = m; } return Math.round(b); };
  let t = from, was = up(from);
  if (was) { while (up(t - step)) t -= step; was = false, (t -= step); }
  for (; t < to; t += step) {
    const now = up(t + step);
    if (now && !was) {
      const aos = edge(t, t + step);
      let e = t + step; while (up(e)) e += step;
      const los = edge(e - step, e);
      let tca = aos, max = 0; for (let q = aos; q <= los; q += 5000) { const x = lookAt(id, at, q).el; if (x > max) (max = x), (tca = q); }
      if (max >= 10) out.push({ id: `${id}:${under(id, tca).rev}:${at.city}`, sat: id, aos, los, tca, max: Math.round(max), az0: Math.round(lookAt(id, at, aos).az), az1: Math.round(lookAt(id, at, los).az), eye: sunOver(at.lat, at.lon, tca) < -7 && litAt(id, tca) && max > 20 });
      t = e - step; was = true; continue;
    }
    was = now;
  }
  return out;
}

// ------------------------------------------------------------------ l'attrezzatura
export type GearId = "dipolo" | "croce" | "yagi" | "elica" | "padella" | "rotore" | "preampli" | "filtro" | "registratore" | "binocolo";
export type Gear = { label: string; note: string; cost: number; ant?: { bands: BandId[]; gain: number; /** gradi */ width: number } };
export const GEARS: Record<GearId, Gear> = {
  dipolo: { label: "Dipolo a V", note: "Due bacchette e un tappo di sughero. Sente la banda bassa, e perdona chi punta male.", cost: 0, ant: { bands: ["vhf"], gain: 0.66, width: 46 } },
  croce: { label: "Antenna a croce", note: "Quattro bracci: il segnale non svanisce più quando il satellite si gira.", cost: 240, ant: { bands: ["vhf"], gain: 0.84, width: 40 } },
  yagi: { label: "Yagi a mano", note: "Fatta con un metro da sarto. Apre la banda dei 435, e va tenuta dritta.", cost: 380, ant: { bands: ["vhf", "uhf"], gain: 0.86, width: 28 } },
  elica: { label: "Antenna a elica", note: "Una molla di rame grande come un braccio. Sui 435 non perde una sillaba.", cost: 620, ant: { bands: ["uhf"], gain: 0.98, width: 25 } },
  padella: { label: "Parabola", note: "Era di una pizzeria. Apre la banda dei 1700: immagini finissime, mira da orologiaio.", cost: 1150, ant: { bands: ["uhf", "elle"], gain: 1, width: 17 } },
  rotore: { label: "Rotore", note: "Gira l'antenna da solo: le registrazioni prenotate seguono il satellite per tutto il cielo.", cost: 900 },
  preampli: { label: "Preamplificatore", note: "Una scatolina sotto l'antenna. Quasi metà del fruscio resta fuori.", cost: 420 },
  filtro: { label: "Filtro a cavità", note: "Tubi di rame lucidi come una caffettiera. La frequenza si può tenere con meno precisione.", cost: 340 },
  registratore: { label: "Registratore a bobine", note: "Due prenotazioni in più, e il rumore del nastro che fa compagnia.", cost: 260 },
  binocolo: { label: "Binocolo", note: "Per chi vuole vederli, oltre che sentirli. Un puntino solo, ma il tuo.", cost: 150 },
};
export const GEAR_IDS = Object.keys(GEARS) as GearId[];
/** L'antenna migliore che si ha per una banda. */
export const antFor = (gear: readonly GearId[], band: BandId): GearId | null => gear.filter((g) => GEARS[g].ant?.bands.includes(band)).sort((a, b) => GEARS[b].ant!.gain - GEARS[a].ant!.gain)[0] ?? null;
export const bookMax = (gear: readonly GearId[]) => 2 + (gear.includes("registratore") ? 2 : 0) + (gear.includes("rotore") ? 2 : 0);

// ------------------------------------------------------------------ seguire un passaggio
/** Un passaggio si gioca in tante righe: per ognuna conta dove punta l'antenna e dove sta la manopola. */
export const LINES = 48;
export type Sample = [x: number, y: number, f: number];
/** Il cielo visto da sdraiati: lo zenit al centro, l'orizzonte a 1, il nord in alto. */
export const domeXY = (az: number, el: number): [number, number] => { const r = (90 - el) / 90; return [r * Math.sin(az * RAD), -r * Math.cos(az * RAD)]; };
export type Track = { x: number; y: number; el: number; /** lo scivolo della frequenza, da 1 ad arrivare a −1 quando se ne va */ f: number }[];
export function trackOf(p: Pick<Pass, "sat" | "aos" | "los">, at: Site): Track {
  const ms = Array.from({ length: LINES }, (_, i) => p.aos + ((p.los - p.aos) * (i + 0.5)) / LINES), v = ms.map((t) => (lookAt(p.sat, at, t - 500).km - lookAt(p.sat, at, t + 500).km)), top = Math.max(...v.map(Math.abs), 0.1);
  return ms.map((t, i) => { const l = lookAt(p.sat, at, t), [x, y] = domeXY(l.az, l.el); return { x, y, el: l.el, f: v[i]! / top }; });
}
export const TUNE_W = 0.3;
/** Quanto arriva, da 0 a 1, in un momento del passaggio. */
export function signalAt(q: Track[number], s: Sample, ant: GearId, gear: readonly GearId[]): number {
  const a = GEARS[ant].ant!, off = Math.hypot(q.x - s[0], q.y - s[1]) * 90, w = TUNE_W * (gear.includes("filtro") ? 1.6 : 1);
  return a.gain * (0.62 + 0.38 * Math.sin(q.el * RAD)) * Math.exp(-((off / a.width) ** 2)) * Math.exp(-(((q.f - s[2]) / w) ** 2));
}
/** Le righe ricevute: 1 è pulita, 0 è neve. */
export const linesOf = (track: Track, l: Sample[], ant: GearId, gear: readonly GearId[], noise: number): number[] => track.map((q, i) => Math.round(clamp(signalAt(q, l[i] ?? [0, 0, 0], ant, gear) * 1.3 - noise * (gear.includes("preampli") ? 0.6 : 1)) * 100) / 100);
export const quality = (l: number[]) => Math.round((100 * l.reduce((n, x) => n + x, 0)) / Math.max(1, l.length)) / 100;
/** Che cosa fa l'antenna quando non c'è nessuno: con il rotore insegue, senza guarda il punto più alto e sente i dintorni. */
export const autoAim = (track: Track, gear: readonly GearId[]): Sample[] => { const m = track.reduce((a, b) => (b.el > a.el ? b : a)); return track.map((q, i) => { const p = track[Math.max(0, i - 2)]!; return gear.includes("rotore") ? [p.x, p.y, p.f] : [m.x + (p.x - m.x) * 0.55, m.y + (p.y - m.y) * 0.55, q.f * 0.9]; }); };
export const okSamples = (l: unknown): l is Sample[] => Array.isArray(l) && l.length === LINES && l.every((s) => Array.isArray(s) && s.length === 3 && s.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1.5));

// ------------------------------------------------------------------ a occhio nudo
const mark = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 15)) >>> 0; };
export type Glint = { kind: "satellite" | "aereo" | "stella"; x0: number; y0: number; x1: number; y1: number };
/** Tre luci nel cielo di un passaggio: una sola è quella giusta. */
export function glintsOf(pass: string): Glint[] {
  const h = mark(pass), at = h % 3, z = (k: number) => (mark(`${pass}:${k}`) % 1000) / 1000;
  return [0, 1, 2].map((i) => { const kind = i === at ? "satellite" : (i + h) % 2 === 0 || i === (at + 1) % 3 ? "aereo" : "stella", y = 0.12 + i * 0.2 + z(i) * 0.1, x = 0.06 + z(i + 3) * 0.2, back = z(i + 6) > 0.5; return kind === "stella" ? { kind, x0: 0.25 + z(i + 9) * 0.5, y0: y, x1: 0.25 + z(i + 9) * 0.5, y1: y } : { kind, x0: back ? 1 - x : x, y0: y, x1: back ? 0.1 + z(i + 12) * 0.2 : 0.9 - z(i + 12) * 0.2, y1: y + (z(i + 15) - 0.5) * 0.12 }; });
}

// ------------------------------------------------------------------ quello che si riceve
export type SceneId = "porto" | "aeroporto" | "deserto" | "antenne" | "campi" | "ghiaccio" | "miniera" | "autostrada" | "diga" | "atollo" | "scalo" | "raffineria";
/** Fotografie dall'alto: in ognuna c'è qualcosa da contare. */
export const SCENES: Record<SceneId, { label: string; ask: string; says: string }> = {
  porto: { label: "Un porto", ask: "Quante navi sono ormeggiate?", says: "Una ha spento il nome a poppa." },
  aeroporto: { label: "Una pista", ask: "Quanti aerei sono fermi sul piazzale?", says: "Per una pista chiusa da dodici anni, sono tanti." },
  deserto: { label: "Un campo nel deserto", ask: "Quante tende ci sono?", says: "Sulla carta, lì, c'è soltanto sabbia." },
  antenne: { label: "Un campo di parabole", ask: "Quante parabole guardano in su?", says: "Guardano tutte lo stesso punto. Non è un bel punto." },
  campi: { label: "Campi rotondi", ask: "Quanti cerchi sono coltivati?", says: "Uno è più verde degli altri, e beve per tutti." },
  ghiaccio: { label: "Un lago ghiacciato", ask: "Quante baracche ci sono sul ghiaccio?", says: "Pescatori. Uno pesca con un'antenna di tre metri." },
  miniera: { label: "Una cava a gradoni", ask: "Quanti camion ci sono?", says: "Salgono pieni e scendono pieni." },
  autostrada: { label: "Uno svincolo", ask: "Quanti autocarri bianchi ci sono?", says: "Stessa distanza, stessa velocità, nessuna targa." },
  diga: { label: "Una diga", ask: "Quante paratoie sono aperte?", says: "A valle non l'hanno detto a nessuno." },
  atollo: { label: "Un atollo", ask: "Quante ville ci sono sull'acqua?", says: "La più grande non ha finestre." },
  scalo: { label: "Uno scalo merci", ask: "Quanti treni sono fermi?", says: "Uno ha la motrice accesa da tre giorni: si vede dal tetto asciutto." },
  raffineria: { label: "Una raffineria", ask: "Quanti serbatoi sono pieni?", says: "Il tetto galleggia, e l'ombra dice quanto è alto. In borsa pagherebbero per saperlo." },
};
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];
export const STRIPS = 8;
export type SellId = "cliente" | "giornale" | "avvisa" | "tieni";
export const SELL: Record<SellId, { label: string; note: string }> = {
  cliente: { label: "Vendila a chi chiede", note: "Paga bene e non dice perché. La coscienza un po' ci rimette." },
  giornale: { label: "Mandala ai giornali", note: "Meno soldi, più fama, e domani qualcuno dovrà spiegare." },
  avvisa: { label: "Avvisa chi ci abita", note: "Niente soldi. Ma là sotto ti ringraziano." },
  tieni: { label: "Tienila per te", note: "Finisce nell'album. Certe cose è meglio averle e basta." },
};
export type HearId = "vendi" | "restituisci" | "copri";
export const HEAR: Record<HearId, { label: string; note: string }> = {
  vendi: { label: "Vendi la chiacchiera", note: "C'è sempre qualcuno a cui interessa. Alla coscienza, meno." },
  restituisci: { label: "Fai arrivare il messaggio", note: "Era caduto a metà. Lo rimetti insieme e lo mandi a destinazione." },
  copri: { label: "Nasconditi nel ponte", note: "Per mezz'ora le tue connessioni passano di lì: chi ti risale ci mette di più." },
};
export const COVER_MIN = 30;
export const COVER_K = 0.88;
/** I guai di un satellite spento, e il comando che li risolve. */
export type FaultId = "batteria" | "giro" | "gelo" | "orologio" | "memoria" | "antenna";
export type CmdId = "carica" | "frena" | "scalda" | "sincronizza" | "svuota" | "gira";
export const FAULTS: Record<FaultId, { label: string; sign: string; cmd: CmdId }> = {
  batteria: { label: "Batteria sfinita", sign: "Tensione sotto i 10 volt: spegni tutto e lascia che prenda il sole.", cmd: "carica" },
  giro: { label: "Gira troppo", sign: "Più di 6 giri al minuto: i magneti lo frenano, un'orbita per volta.", cmd: "frena" },
  gelo: { label: "Congelato", sign: "Sotto i −30 gradi il trasmettitore balbetta: accendi le stufette.", cmd: "scalda" },
  orologio: { label: "Ha perso l'ora", sign: "Se l'orologio sbaglia di oltre un'ora, parla quando nessuno ascolta.", cmd: "sincronizza" },
  memoria: { label: "Memoria piena", sign: "Oltre il 95% non scrive più niente, nemmeno i comandi.", cmd: "svuota" },
  antenna: { label: "Guarda altrove", sign: "Segnale sotto il 20%: l'antenna punta alle stelle invece che a noi.", cmd: "gira" },
};
export const FAULT_IDS = Object.keys(FAULTS) as FaultId[];
export const CMDS: Record<CmdId, string> = { carica: "Tutto spento, pannelli al sole", frena: "Accendi i magneti", scalda: "Accendi le stufette", sincronizza: "Rimetti l'orologio", svuota: "Svuota la memoria", gira: "Volta l'antenna verso terra" };
export const CMD_IDS = Object.keys(CMDS) as CmdId[];
export type Telemetry = { volt: number; spin: number; temp: number; /** minuti */ clock: number; mem: number; sig: number };
/** La telemetria che ci si aspetta con questi guai: ogni valore fuori posto ne racconta uno. */
export function telemetry(faults: FaultId[], z: (k: string) => number): Telemetry {
  const on = (k: FaultId) => faults.includes(k);
  return { volt: Math.round((on("batteria") ? 7 + z("v") * 2.6 : 12.4 + z("v") * 2.4) * 10) / 10, spin: Math.round((on("giro") ? 7 + z("s") * 20 : 0.2 + z("s") * 3) * 10) / 10, temp: Math.round(on("gelo") ? -34 - z("t") * 30 : -12 + z("t") * 30), clock: Math.round(on("orologio") ? 80 + z("c") * 9000 : z("c") * 30), mem: Math.round(on("memoria") ? 96 + z("m") * 4 : 20 + z("m") * 55), sig: Math.round(on("antenna") ? 4 + z("g") * 14 : 42 + z("g") * 50) };
}
/** Quali letture sono fuori posto. */
export const wrongOf = (t: Telemetry): FaultId[] => FAULT_IDS.filter((k) => (k === "batteria" ? t.volt < 10 : k === "giro" ? t.spin > 6 : k === "gelo" ? t.temp < -30 : k === "orologio" ? t.clock > 60 : k === "memoria" ? t.mem > 95 : t.sig < 20));

// ------------------------------------------------------------------ le stazioni dei numeri
export type StationId = "carillon" | "contabile" | "metronomo" | "campane" | "zanzara" | "marea" | "orologiaio" | "buonanotte";
export type Station = { label: string; khz: number; sounds: string; opens: string; /** da dove viene la pagina che la decifra */ from: string };
export const STATIONS: Record<StationId, Station> = {
  carillon: { label: "Il Carillon", khz: 4625, sounds: "Otto note di una ninna nanna, stonate sull'ultima. Poi i numeri.", opens: "Una voce che sorride mentre conta.", from: "Dietro una fotografia ricomposta, dove qualcuno aveva scritto a matita." },
  contabile: { label: "La Contabile", khz: 5473, sounds: "Un campanello da negozio. Poi numeri letti come una fattura.", opens: "Si ferma a ogni cinque, e fa il segno di spunta.", from: "Nella memoria di un satellite spento, fra due errori." },
  metronomo: { label: "Il Metronomo", khz: 6840, sounds: "Sessanta battiti al minuto, da prima che tu nascessi.", opens: "Mai un battito in ritardo. Mai uno.", from: "Dal Belvedere: la tengono attaccata vicino all'oblò." },
  campane: { label: "Tre Campane", khz: 7887, sounds: "Tre rintocchi, il terzo più lontano.", opens: "Dietro la voce si sente una porta che dà su una valle.", from: "L'ha letta ad alta voce un radioamatore, credendo fosse una ricetta." },
  zanzara: { label: "La Zanzara", khz: 8464, sounds: "Un ronzio che va e viene. Dentro, a cercarla bene, una voce.", opens: "Parla in fretta, come chi ha lasciato il gas acceso.", from: "In mezzo a una telefonata che passava da un ponte." },
  marea: { label: "La Marea", khz: 10378, sounds: "Onde. Forse il mare, forse il nastro.", opens: "Ogni tanto un gabbiano sbaglia un numero.", from: "In una fotografia delle nuvole quasi perfetta, al margine del foglio." },
  orologiaio: { label: "L'Orologiaio", khz: 12120, sounds: "Un ticchettio, poi un altro, poi due che non vanno d'accordo.", opens: "Legge i numeri e poi l'ora. L'ora è sempre giusta.", from: "Viaggiando: è la stessa pagina, strappata in tre città." },
  buonanotte: { label: "Buonanotte", khz: 14732, sounds: "Silenzio. Poi qualcuno accende una lampada.", opens: "Prima dei numeri dice buonanotte a otto persone. Per nome.", from: "Guardando su: tre satelliti riconosciuti a occhio nudo, e la pagina era il cielo." },
};
export const STATION_IDS = Object.keys(STATIONS) as StationId[];
export const SHOW_MIN = 14;
const BLOCK = 120 * 60_000;
/** Ogni stazione va in onda per quattordici minuti, ogni due ore. Sono in fila: quasi sempre ce n'è una. */
export const airing = (id: StationId, ms: number): { from: number; to: number; on: boolean } => { const k = STATION_IDS.indexOf(id) * 15 * 60_000, b = Math.floor((ms - k) / BLOCK) * BLOCK + k, on = ms < b + SHOW_MIN * 60_000, from = on ? b : b + BLOCK; return { from, to: from + SHOW_MIN * 60_000, on }; };
export const GROUPS = 5;
/** Quanti foglietti ha ogni stazione. */
export const SHEETS = 3;
/** Da quanti foglietti letti si capisce dove cercare. */
export const SECRET_AT = 12;
/** Cifra per cifra, senza riporto: 3 meno 8 fa 5. */
export const lessKey = (g: string, key: string) => [...g].map((c, i) => String((Number(c) - Number(key[i]) + 10) % 10)).join("");
export const MEMORIES = 16;

// ------------------------------------------------------------------ quello che viaggia fra server e pagina
export type Got = {
  id: string; sat: SatId; kind: SatKind; at: number; city: string; q: number; lines: number[]; auto: boolean;
  /** meteo: che cosa aveva sotto, e le perturbazioni di quel momento */ sold?: boolean; lat?: number; lon?: number; cells?: import("./air.ts").Cell[];
  /** occhi */ scene?: SceneId; seed?: number; n?: number; order?: number[]; built?: boolean; opts?: number[]; right?: boolean | null; went?: SellId | null; over?: string;
  /** radio */ pid?: string; who?: string; face?: import("./crowd.ts").Face; from?: string; says?: string; replies?: string[]; reply?: string;
  /** ponte */ took?: HearId | null;
  /** casa */ crew?: CrewId; done?: boolean;
  /** spento */ tel?: Telemetry; sent?: CmdId | null; worked?: boolean;
  /** ignoto */ memory?: number;
};
export type CrewId = "sol" | "tome" | "priya";
export const CREW: Record<CrewId, { name: string; role: string }> = { sol: { name: "Sol Aldana", role: "al comando, e ai fornelli" }, tome: { name: "Tomé Vaz", role: "ripara quello che gli altri due toccano" }, priya: { name: "Priya Nair", role: "coltiva lattuga e pazienza" } };
export type Adopted = { by: string; name: string; at: number; /** quando l'hanno sentito l'ultima volta */ heard: number; n: number };
export type PassRow = Pass & { booked: boolean; done: "si" | "no" | "auto" | null; /** perché non si può */ why: string | null; seen: boolean };
export type Sheet = { id: string; station: StationId; step: number; at: number; groups: string[]; /** quanti gruppi copiati bene */ good: number; text: string | null };
export type OrbView = {
  now: number; site: Site; hour: number; sun: number; moon: number; w: import("./crowd.ts").Weather; cloud: number; kp: number; noise: number; credits: number; handle: string; aboard: boolean;
  gear: GearId[]; bookMax: number; passes: PassRow[]; next: PassRow | null;
  got: Got[]; heard: Partial<Record<SatId, { n: number; best: number; at: number }>>; left: { office: number; clients: number };
  crew: number; cover: number;
  stations: { id: StationId; from: number; to: number; on: boolean; step: number; heard: boolean; page: string | null }[]; sheets: Sheet[]; read: number;
  dead: { sat: SatId; faults: number | null; tel: Telemetry | null; at: number; adopted: Adopted | null; mine: boolean }[];
  rondine: null | { alt: number; keepers: number; mine: number; today: boolean; memories: number[]; done: boolean };
  scenes: Partial<Record<SceneId, number>>; eyes: number; book: Record<string, number>; log: { at: number; text: string }[];
};
export type OrbReply = { says: string; gains: string[]; bad: boolean; view: OrbView; got?: Got };
export type OrbPulse = { over: SatId | null; next: number; inbox: number; station: StationId | null; rondine: boolean };
/** Tutti i satelliti che si possono mostrare sulla carta: la Rondine solo a chi l'ha trovata. */
export const shown = (rondine: boolean) => SAT_IDS.filter((k) => k !== "rondine" || rondine);
/** Fin dove si vede da lassù, in gradi d'arco. */
export const reachOf = (id: SatId) => Math.acos(RE / elOf(id).a) / RAD;
