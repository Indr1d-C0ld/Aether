// Disegna strade e stanze in Node, senza browser, e scrive un PNG ingrandito: serve a guardarle tutte e a fare le figure del README.
//   node scripts/scenes.ts rooms  <file.png> <larghezza> <scala> <colonne> "mestiere[,ora[,luci[,aperta[,ms[,fatto]]]]]" …
//   node scripts/scenes.ts street <file.png> <larghezza> <scala> <colonne> "città,ora[,meteo[,insegne[,ms]]]" …
//   node scripts/scenes.ts shops  <file.png> <larghezza> <scala> <colonne> "bottega[,ora[,città[,aperta[,ms]]]]" …
//   node scripts/scenes.ts blocks <file.png> <larghezza> <scala> <colonne> "città[,ora[,meteo[,lavoro[,ms[,mobili a caso]]]]]" …
//   node scripts/scenes.ts cabs   <file.png> 160 <scala> <colonne> "gioco[,passo a cui fermarsi[,bravura da 0 a 1[,seme]]]" …
//   node scripts/scenes.ts folk   <file.png> <larghezza> <scala> <colonne> "posa[,da quale abitante[,camice o altro[,cappello]]]" …
//   node scripts/scenes.ts travel <file.png> 480 <scala> <colonne> "linea o volo:città,da[,secondi dalla partenza[,ora[,meteo[,vista]]]]" …
//   node scripts/scenes.ts cards  <file.png> 120 <scala> <colonne> "città o vista" …  ·  keys: le immagini delle chiavi, larghe 24  ·  models: i ritratti dei mezzi, larghi 200
//   node scripts/scenes.ts rx     <file.png> 480 <scala> <colonne> "città,ora,meteo,mezzo,scocca,colori,ricevitore,antenna,banda,registra" …
//   e per l'etere: nets "città,ora,meteo,mezzo,stile,quante" · near 480 "città,ora,meteo,mezzo,quanti,seme" · fox 480 "città,ora,rilevamenti" · qsl 96 "città" · ricons 24 "d:stampante"
//   e per le sedi: site 480 "mestiere,notte|giorno|ronda,scatti,tutto|poco,quale,stanza,stato della guardia,extra" · blue 240 (uguale) · props 64 "roulette" (o "tutti,da,quanti") · minis 480 "posa,divisa,da quale" · sicons 24 "t:casino" (o "tutti") · shelf 236 "casino,hotel,…"
//   e per il telefono: photos 240 "strada|bottega|finestrino|tavolo|cielo|tessere,quale[,pellicola[,2 da vicino]]" o "tavolo:sushi,cucina[,pellicola[,2[,ora[,quale]]]]" o "bestia:gatto,2,collare"
//   e per il banco: board 480 "apparecchio[,pezzo=guasto+pezzo=guasto[,lente|tester|oscillo|termo|ferro[,pezzo scelto[,tappetino[,colore]]]]]"
//     · cam 480 "strada,quale[,pellicola[,2[,x[,y]]]]" · films 40 "colore"
//     · bench 480 "ora,pieno|nudo[,arredo=scelta+arredo=scelta]" · piazza 480 "città,ora[,meteo[,feriale]]" · queue 480 "ora[,meteo]" · items 72 "tool:oscillo" "amico:gatto" "part:chip"
//     · gadgets 96 "apparecchio[,spento[,colore[,adesivo[,edizione[,modificato]]]]]"
//   e per l'agenzia: tail 480 "città,ora,meteo[,decimo di secondo[,seme[,impermeabile]]]" · stake 480 "città,meteo[,seme[,finestra[,secondo]]]" o "atti,da quale" · lens 64 "da quale atto,…,ms"
//     · torch 480 "bottega|stanza,quale[,x[,y[,seme[,trovati]]]]" · office 480 "ora,meteo,pieno|nudo|vuoto,casi[,arredo=scelta+…]" · clues 30 "chiave" "mano:destra" "gear:torcia"
//   e per la radio pirata: studio 480 "posto,ora,meteo,attrezzi 0-3,acceso|spento|bussano[,arredo=scelta+…[,ospite]]" · live 480 "secondo,programma,genere[,seme]"
//     · ring 240 "città,cerchio[,x[,y]]" · covers 36 "numero" · shows 24 "programma"
//   e per il registro: sala 480 "ora,meteo,quanti[,da quale[,deriva]]" · gauge 84 "tipo[,finitura[,deriva]]" · tape 480 "salti,clean|caught,secondo" · fork 320 "manopola[,battimenti]"
// Stampa per ognuna i ms della prima immagine, quelli delle successive e quanti colori usa.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { RESIDENTS } from "../server/crowd-gen.ts";
import { ACTS } from "../shared/crowd.ts";
import { drawPlace, PLACE_H } from "../client/src/place-art.ts";
import { drawShop } from "../client/src/shop-art.ts";
import { BLOCK_H, drawBlock } from "../client/src/block-art.ts";
import type { WorkId } from "../shared/block.ts";
import { palazzo } from "./block-scene.ts";
import { drawCab, fxStep, newFx } from "../client/src/arcade-art.ts";
import { start, step, type CabId } from "../shared/arcade.ts";
import { bot } from "../shared/arcade-bots.ts";
import { cabsOf, isOpen, shopsOf, type ShopKind } from "../shared/shops.ts";
import { person, type Kit, type Pose } from "../client/src/folk-art.ts";
import { Pix } from "../client/src/pix.ts";
import { drawTrip, TH } from "../client/src/travel-art.ts";
import { SIGHT_ART, drawKey, drawPostcard, drawSightCard } from "../client/src/travel-sights.ts";
import { drawModel } from "../client/src/travel-models.ts";
import { viaggio } from "./travel-scene.ts";
import { drawRx } from "../client/src/radio-art.ts";
import { COVER, LIVE_H, MAP_H as RING_H, OI, STU_H, drawCover, drawLive, drawRing, drawShow, drawStudio } from "../client/src/onair-art.ts";
import { copertina, diretta, studio } from "./onair-scene.ts";
import { CALL_H, ICONS, ROOM_H, SHIFT_H, drawCall, drawCallIcon, drawRoom, drawShift } from "../client/src/calls-art.ts";
import { centralino, telefonata, turno } from "./calls-scene.ts";
import { AULA_H, COURT_ICONS, HALL_H, drawAula, drawCourtIcon, drawHall } from "../client/src/court-art.ts";
import { corridoio, udienza } from "./court-scene.ts";
import { AIC, ALIAS_ICONS, OUT_H, ROOM2_H, drawAliasIcon, drawOut, drawStanza } from "../client/src/alias-art.ts";
import { camera, uscita } from "./alias-scene.ts";
import { drawFork, drawGauge, drawSala, drawTape, FORK_H, GAUGE_PX, SALA_H, TAPE_H } from "../client/src/ledger-art.ts";
import { nastro, sala as registro, strumento } from "./ledger-scene.ts";
import { drawYard, YARD_H } from "../client/src/van-art.ts";
import { drawVanRoom, ROOM_H as VAN_H } from "../client/src/van-room.ts";
import { drawRoad, ROAD_H } from "../client/src/van-road.ts";
import { drawStakeout, STK_H } from "../client/src/van-stake.ts";
import { COVER_H, drawCover as drawMag, drawPress, PRESS_H } from "../client/src/van-press.ts";
import { copertina as numero, cortile, guida, interno, piazzale, veglia } from "./van-scene.ts";
import { MAP_H, NEAR_H, NET_H, QSL_H, drawFox, drawNear, drawNets, drawQsl } from "../client/src/radio-air.ts";
import { IC, drawRIcon } from "../client/src/radio-icons.ts";
import { ricevitore, reti, vicini, volpe } from "./radio-scene.ts";
import { drawStreet, STREET_H } from "../client/src/street-art.ts";
import { BLUE_H, drawBlue, drawProp, drawSite, SITE_H } from "../client/src/site-art.ts";
import { drawShelf, drawSIcon, SHELF_H, SITE_ICON } from "../client/src/site-icons.ts";
import { mini, type MiniPose, type Uniform } from "../client/src/site-figure.ts";
import { OBJ, type ObjKind } from "../shared/site-plan.ts";
import { developPhoto } from "../client/src/photo-art.ts";
import { CAM_H, drawCam, drawFilmBox, FILM_H } from "../client/src/cam-art.ts";
import type { FilmId, MainId, Pic, SetId, Species } from "../shared/photo.ts";
import { tablePic } from "../server/photo-gen.ts";
import { dayOf, facesOf } from "./photo-scene.ts";
import { BH, BW, liveBoard, paintBoard, type BoardLive } from "../client/src/bench-board.ts";
import { modelById, nodeOf } from "../shared/bench.ts";
import { acceso, guasti, unita } from "./bench-scene.ts";
import { DH, drawGadget } from "../client/src/bench-devices.ts";
import type { Gem } from "../shared/bench.ts";
import { drawHub, drawItem, drawPiazza, drawQueue, HUB_H, ICON_H, PIAZZA_H, QUEUE_H } from "../client/src/bench-room.ts";
import { banco, fila, piazza } from "./bench-scene.ts";
import { drawTail, TAIL_H } from "../client/src/agency-tail.ts";
import { drawLens, drawStake, STAKE_H, WIN_H } from "../client/src/agency-stake.ts";
import { drawTorch, TORCH_H } from "../client/src/agency-torch.ts";
import { drawOffice, OFF_H } from "../client/src/agency-office.ts";
import { drawHome, HOME_H } from "../client/src/home-art.ts";
import { casa } from "./home-scene.ts";
import { drawDayIcon, TI } from "../client/src/today-icons.ts";
import { atti, buio, finestre, pedina, ufficio } from "./agency-scene.ts";
import { CH, CLUE_ART, drawClue } from "../client/src/agency-icons.ts";

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(f: string, w: number, h: number, rgb: Uint8Array) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const ch = (t: string, d: Uint8Array) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); o.write(t, 4); Buffer.from(d).copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", ih), ch("IDAT", deflateSync(raw, { level: 4 })), ch("IEND", Buffer.alloc(0))]));
}
class Tela {
  w: number; h: number; d: Uint8Array; f = [0, 0, 0, 1]; globalAlpha = 1; #s = "";
  constructor(w: number, h: number) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 3); }
  set fillStyle(s: string) { this.#s = s; if (s[0] === "#") { const n = s.length < 6 ? [...s.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5, 7].filter((i) => i < s.length).map((i) => parseInt(s.slice(i, i + 2), 16)); this.f = [n[0]!, n[1]!, n[2]!, n[3] === undefined ? 1 : n[3]! / 255]; } else { const m = s.match(/[\d.]+/g)!.map(Number); this.f = [m[0]!, m[1]!, m[2]!, m[3] ?? 1]; } }
  get fillStyle() { return this.#s; }
  fillRect(x: number, y: number, w: number, h: number) { const a = Math.max(0, Math.min(1, this.f[3]! * this.globalAlpha)); for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(this.w, Math.round(x + w)); i++) for (let c = 0; c < 3; c++) { const o = (j * this.w + i) * 3 + c; this.d[o] = this.d[o]! * (1 - a) + this.f[c]! * a; } }
  createImageData(w: number, h: number) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(im: { width: number; height: number; data: Uint8ClampedArray }, x0: number, y0: number) { for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) { const o = ((y + y0) * this.w + x + x0) * 3; const i = (y * im.width + x) * 4; this.d[o] = im.data[i]!; this.d[o + 1] = im.data[i + 1]!; this.d[o + 2] = im.data[i + 2]!; } }
}
/** Impila più tele una sotto l'altra (o in griglia) e ingrandisce. */
function foglio(f: string, tt: Tela[], cols: number, k: number) {
  const cw = Math.max(...tt.map((t) => t.w)) + 2, chh = Math.max(...tt.map((t) => t.h)) + 2, rows = Math.ceil(tt.length / cols);
  const W = cw * cols * k, H = chh * rows * k, o = new Uint8Array(W * H * 3).fill(40);
  tt.forEach((t, i) => { const X = (i % cols) * cw * k, Y = Math.floor(i / cols) * chh * k; for (let y = 0; y < t.h * k; y++) for (let x = 0; x < t.w * k; x++) { const s = (Math.floor(y / k) * t.w + Math.floor(x / k)) * 3, q = ((Y + y) * W + X + x) * 3; o[q] = t.d[s]!; o[q + 1] = t.d[s + 1]!; o[q + 2] = t.d[s + 2]!; } });
  png(f, W, H, o);
}
const colori = (tt: Tela[]) => { const s = new Set<number>(); for (const t of tt) for (let i = 0; i < t.d.length; i += 3) s.add((t.d[i]! << 16) | (t.d[i + 1]! << 8) | t.d[i + 2]!); return s.size; };
const KINDS = ["neg", "ban", "uff", "pol", "osp", "tv", "uni", "gov", "tel", "imp", "lab", "mil", "mer"];
function strada(city: string, hour: number, weather: string, seed = 1, n = 6, signs = 3): any {
  const out = Object.keys(ACTS);
  return { city, shops: shopsOf(city).map((kind: ShopKind) => ({ kind, open: isOpen(kind, hour) })), clock: "", hour, weather, asleep: hour < 6 ? 4 : 1, working: 1, home: 2, all: n + 2, signs: Array.from({ length: signs }, (_, i) => ({ nodeId: String(i), label: "", kind: KINDS[(i * 3 + seed) % 13] })),
    people: Array.from({ length: n }, (_, i) => { const r = RESIDENTS[(seed * 37 + i * 11) % 365]!; return { id: r.id, name: null, handle: null, trade: "", act: ACTS[out[(seed * 5 + i * 7) % out.length]!]!.label, place: null, trust: i % 3 ? 0 : 10, face: { id: r.id, sex: r.sex }, story: i === 2 }; }) };
}
const volti = (seed: number, n: number) => Array.from({ length: n }, (_, i) => { const r = RESIDENTS[(seed * 41 + i * 17) % 365]!; return { id: r.id, sex: r.sex }; });

/** Una foto del telefono da una descrizione: la numero tot di un genere, oppure un tavolo o un animale a scelta. */
let album: Pic[] | null = null;
function foto([k = "strada", n = "0", film = "", z = "", h = "13", q = "0"]: string[]): Pic {
  const [kind, name] = k.split(":");
  if (kind === "bestia") return { ...tablePic("Roma", 13, 20600, "sereno", `${name}${n}${h}`, (z || "divano") as SetId, "bestia", null), items: [], pose: +q, pet: { sp: name as Species, coat: +n, name: "Pixel", collar: +film } };
  if (name) return { ...tablePic("Roma", +h, 20600, "sereno", `${name}${q}`, n as SetId, name as MainId, null), film: (film || "colore") as FilmId, z: z === "2" ? 2 : 1 };
  album ??= Array.from({ length: 6 }, (_, i) => dayOf(20600 + i)).flat().map((x) => x.pic);
  return { ...album.filter((p) => p.k === kind)[+n]!, film: (film || "colore") as FilmId, z: z === "2" ? 2 : 1 };
}

const [what, file, w, k, cols, ...voci] = process.argv.slice(2);
const list = what === "aicons" && voci[0] === "tutti" ? ALIAS_ICONS : what === "gicons" && voci[0] === "tutti" ? COURT_ICONS : what === "cicons" && voci[0] === "tutti" ? ICONS : what === "clues" && voci[0] === "tutti" ? Object.keys(CLUE_ART) : what === "props" && voci[0]?.startsWith("tutti") ? Object.keys(OBJ).slice(+(voci[0].split(",")[1] ?? 0), +(voci[0].split(",")[1] ?? 0) + +(voci[0].split(",")[2] ?? 100)) : what === "sicons" && voci[0] === "tutti" ? Object.keys(SITE_ICON) : voci;
const sedi = what === "site" || what === "blue" ? (await import("./site-scene.ts")).sede : null;
if (!file || !list.length) throw new Error("uso: node scripts/scenes.ts rooms|street|shops|cabs|folk <file.png> <larghezza> <scala> <colonne> \"…\" …");
const W = +w!;
const tt = list.map((d, i) => {
  const a = d.split(",");
  const t = new Tela(W, what === "clues" ? CH + 2 : what === "stanza" ? ROOM2_H : what === "uscita" ? OUT_H : what === "sala" ? SALA_H : what === "gauge" ? GAUGE_PX : what === "tape" ? TAPE_H : what === "fork" ? FORK_H : what === "aicons" ? AIC : what === "aula" ? AULA_H : what === "hall" ? HALL_H : what === "gicons" ? 24 : what === "studio" ? STU_H : what === "board" ? ROOM_H : what === "yard" ? YARD_H : what === "press" ? PRESS_H : what === "cover" ? COVER_H : what === "veglia" ? STK_H : what === "road" ? ROAD_H : what === "vanroom" ? VAN_H : what === "call" ? CALL_H : what === "plugs" ? SHIFT_H : what === "cicons" ? 24 : what === "live" ? LIVE_H : what === "ring" ? RING_H : what === "covers" ? COVER : what === "shows" ? OI : what === "tail" ? TAIL_H : what === "office" ? OFF_H : what === "home" ? HOME_H : what === "giorno" ? TI : what === "torch" ? TORCH_H : what === "stake" ? STAKE_H : what === "lens" ? WIN_H : what === "photos" ? 160 : what === "cam" ? CAM_H : what === "films" ? FILM_H : what === "rooms" || what === "shops" ? PLACE_H : what === "cabs" ? 144 : what === "folk" ? 48 : what === "travel" || what === "rx" ? TH : what === "nets" ? (a[3] ? TH : NET_H) : what === "near" ? NEAR_H : what === "fox" ? MAP_H : what === "qsl" ? QSL_H : what === "ricons" ? IC : what === "site" ? SITE_H : what === "blue" ? BLUE_H : what === "props" ? 48 : what === "minis" ? 34 : what === "sicons" ? 24 : what === "shelf" ? SHELF_H : what === "cards" ? 82 : what === "models" ? 112 : what === "keys" ? 24 : what === "blocks" ? BLOCK_H : what === "board" ? BH : what === "gadgets" ? DH + 6 : what === "bench" ? HUB_H : what === "piazza" ? PIAZZA_H : what === "queue" ? QUEUE_H : what === "items" ? ICON_H : STREET_H);
  const g = t as unknown as CanvasRenderingContext2D;
  let draw: (ms: number) => void;
  if (what === "rooms") {
    const [dept, h = "14", lit = "1", open = "1", , fatto] = a;
    const v = { dept, lit: lit === "1", open: open === "1", hour: +h, crew: volti(i + 1, 3), day: fatto ? [{ id: "fatto", now: true }] : [] } as unknown as Parameters<typeof drawPlace>[2];
    draw = (ms) => drawPlace(g, W, v, ms);
  } else if (what === "shops") {
    const [kind, h = "14", city = "Austin", open = "1"] = a;
    const row = (x: { id: string; sex: string }) => ({ id: x.id, face: x });
    const [keeper, ...people] = volti(i + 3, 4).map(row);
    const v = { city, kind, hour: +h, open: open === "1", keeper, people, cabs: kind === "giochi" ? cabsOf(city).map((id) => ({ id })) : null } as unknown as Parameters<typeof drawShop>[2];
    draw = (ms) => void drawShop(g, W, v, ms);
  } else if (what === "blocks") {
    const [city, h = "20", meteo = "sereno", work = "caldaia", , mob = "0"] = a;
    const v = palazzo(city!, +h, meteo, work as WorkId, +mob);
    draw = (ms) => void drawBlock(g, W, v, ms);
  } else if (what === "cabs") {
    const [id, end = "1200", k = "0.9", seed = "7"] = a as [CabId, string?, string?, string?];
    const s = start(id, +seed), f = newFx(), p = bot(id, +k, +seed);
    while (s.t < +end && !s.over) step(id, s, p(s)), fxStep(id, s, f);
    draw = () => drawCab(g, id, s, f, (s.t * 1000) / 60);
  } else if (what === "travel") {
    const v = viaggio(a[0]!, a[1]!, +(a[2] ?? 60), +(a[3] ?? 12), a[4] || "sereno", a[5] || null);
    draw = (ms) => void drawTrip(g, v.view, v.now + ms);
  } else if (what === "rx") {
    const v = ricevitore(a);
    draw = (ms) => void drawRx(g, v, 1_800_000_000_000 + ms, 1_000_000 + ms);
  } else if (what === "site") {
    const z = sedi!(a);
    draw = (ms) => void drawSite(g, z.v, { ...z.q, t: 900_000 + ms });
  } else if (what === "blue") {
    const z = sedi!(a);
    draw = (ms) => void drawBlue(g, z.l, z.v.path, z.v.spots, ms, { cams: true, stars: 2 });
  } else if (what === "photos") {
    const p = foto(a), f = developPhoto(p, { faces: facesOf(p) });
    draw = () => t.putImageData({ width: 240, height: 160, data: f.px }, 0, 0);
  } else if (what === "cam") {
    const p = foto(a);
    draw = () => drawCam(g, { pic: p, x: +(a[4] ?? Math.min(p.x, 200)), y: +(a[5] ?? p.y), z: p.z, film: p.film!, left: 24 - i, best: 3, snap: 0 }, p.t);
  } else if (what === "films") draw = () => drawFilmBox(g, d);
  else if (what === "bench") { const v = banco(a); draw = (ms) => drawHub(g, v, ms); }
  else if (what === "piazza") { const v = piazza(a); draw = (ms) => drawPiazza(g, v, v.rows[1]!.id, ms); }
  else if (what === "queue") { const v = fila(a); draw = (ms) => drawQueue(g, v, v.rows[1]?.id ?? null, ms); }
  else if (what === "items") draw = () => drawItem(g, d);
  else if (what === "tail") { const v = pedina(a); draw = (ms) => drawTail(g, { ...v, frac: (ms % 100) / 100 }, ms); }
  else if (what === "stake") { const q = a[0]!.startsWith("atti") ? atti(+(a[1] ?? 0)) : finestre(a); draw = (ms) => drawStake(g, q.v, { sec: +(a[4] ?? 24), pick: q.pick, snap: -1e9 }, ms); }
  else if (what === "lens") { const q = atti(+a[0]!); draw = (ms) => drawLens(g, q.v, 0, 5, ms, -1e9); }
  else if (what === "torch") { const z = buio(a); draw = (ms) => drawTorch(g, z.v, z.q, ms); }
  else if (what === "office") { const v = ufficio(a); draw = (ms) => drawOffice(g, v, ms); }
  else if (what === "board") { const v = centralino(a); draw = (ms) => drawRoom(g, v, ms); }
  else if (what === "sala") { const v = registro(a); draw = (ms) => drawSala(g, v, ms); }
  else if (what === "gauge") { const v = strumento(a); draw = (ms) => drawGauge(g, v, ms); }
  else if (what === "tape") { const v = nastro(a); draw = (ms) => drawTape(g, v.o, v.at, ms); }
  else if (what === "fork") draw = (ms) => drawFork(g, +(a[0] ?? 50), a[1] === "" || a[1] === undefined ? null : +a[1], ms);
  else if (what === "uscita") { const z = uscita(a); draw = (ms) => drawOut(g, z.v, ms, z.fx && { ...z.fx, at: ms - 400 }); }
  else if (what === "stanza") { const v = camera(a); draw = (ms) => drawStanza(g, v, ms); }
  else if (what === "aicons") draw = () => drawAliasIcon(g, d);
  else if (what === "aula") { const z = udienza(a); draw = (ms) => drawAula(g, z.v, ms, z.fx && { ...z.fx, at: ms - (z.fx.k === "sbagliato" ? 90 : 640) }); }
  else if (what === "hall") { const v = corridoio(a); draw = (ms) => drawHall(g, v, ms); }
  else if (what === "gicons") draw = () => drawCourtIcon(g, d);
  else if (what === "yard") { const v = cortile(a); draw = (ms) => drawYard(g, v, ms); }
  else if (what === "vanroom") { const v = interno(a); draw = (ms) => drawVanRoom(g, v, ms, a[6] ? +a[6] : null); }
  else if (what === "road") { const v = guida(a); draw = (ms) => drawRoad(g, v, ms); }
  else if (what === "press") { const v = piazzale(a); draw = (ms) => drawPress(g, v, ms); }
  else if (what === "cover") { const v = numero(a); draw = () => drawMag(g, v); }
  else if (what === "veglia") { const v = veglia(a); draw = (ms) => drawStakeout(g, v, ms); }
  else if (what === "call") { const v = telefonata(a); draw = (ms) => drawCall(g, v, ms); }
  else if (what === "plugs") { const v = turno(a); draw = (ms) => drawShift(g, v.spec, v.t, v.marks, v.sel, v.fx, ms); }
  else if (what === "cicons") draw = () => drawCallIcon(g, d);
  else if (what === "studio") { const v = studio(a); draw = (ms) => drawStudio(g, v, ms); }
  else if (what === "live") { const v = diretta(a); draw = () => drawLive(g, v.spec, v.t, v.knob, v.marks, v.fx, "#ff3a4a"); }
  else if (what === "ring") draw = (ms) => drawRing(g, a[0]!, { x: +(a[2] ?? 5), y: +(a[3] ?? 3) }, +(a[1] ?? 30), true, 2, ms);
  else if (what === "covers") draw = () => drawCover(g, copertina(+d));
  else if (what === "shows") draw = () => drawShow(g, d);
  else if (what === "giorno") draw = () => drawDayIcon(g, d);
  else if (what === "home") { const v = casa(a); draw = (ms) => drawHome(g, v, ms); }
  else if (what === "clues") draw = () => drawClue(g, d);
  else if (what === "gadgets") draw = (ms) => drawGadget(g, a[0]!, { on: a[1] !== "spento", shell: a[2] || "origine", sticker: a[3] || "nessuno", gem: (a[4] || null) as Gem | null, mods: a[5] ? ["x"] : [], t: ms });
  else if (what === "board") {
    const [model, st = "", tool = "", sel = "", tap = "verde"] = a;
    const f = guasti(st), u = unita(model!, f, a[5] ? { shell: a[5], mods: modelById.get(model!)!.mods.slice(0, 1).map((x) => x.id) } : {}), n = sel ? nodeOf(modelById.get(model!)!, sel) : null;
    draw = (ms) => { const s = new Pix(BW, BH); paintBoard(s, u, { tappeto: tap }); liveBoard(s, modelById.get(model!)!, { sel: sel || null, tool: (tool || null) as BoardLive["tool"], at: n ? [n.x, n.y] : null, on: tool === "ferro" ? null : acceso(u, f), hot: Object.keys(f).filter((k) => f[k] === "corto"), led: "ambra", heat: tool === "ferro" ? 60 : null }, ms); s.flush(g); };
  } else if (what === "props") draw = (ms) => drawProp(g, d as ObjKind, W, 48, ms, i + 3);
  else if (what === "sicons") draw = () => drawSIcon(g, d);
  else if (what === "shelf") draw = (ms) => void drawShelf(g, a, a[0]!, ms);
  else if (what === "minis") {
    const [pose = "stand", suit = "", from = "0"] = a;
    draw = (ms) => {
      const s = new Pix(W, 34);
      s.p(0, 0, W, 34, "#7a7466"), s.lr.fill(0.9), s.lg.fill(0.9), s.lb.fill(0.9), s.out.set(s.a);
      for (let q = 0; q * 18 + 12 < W; q += 1) { const p = RESIDENTS[+from + (q >> 2)]!; mini(s, 12 + q * 18, 29, 255, { who: { id: p.id, sex: p.sex }, a: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][q % 4]!, pose: pose as MiniPose, frame: pose === "walk" || pose === "run" ? q >> 2 : 0, suit: (suit || null) as Uniform }); }
      const im = t.createImageData(W, 34);
      for (let o = 0; o < s.out.length; o += 1) { const c = s.out[o]!; im.data.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, 255], o * 4); }
      t.putImageData(im, 0, 0);
      void ms;
    };
  } else if (what === "nets") {
    const v = reti(a);
    draw = (ms) => void drawNets(g, W, v, 900_000 + ms, "r2");
  } else if (what === "near") {
    const v = vicini(a);
    draw = (ms) => void drawNear(g, v, 900_000 + ms, "v1");
  } else if (what === "fox") draw = (ms) => void drawFox(g, a[0]!, +(a[1] ?? 12), a[2] === "0" ? null : volpe(+(a[2] ?? 2)), 900_000 + ms, [7, 2], "punta");
  else if (what === "qsl") draw = () => drawQsl(g, d);
  else if (what === "ricons") draw = () => drawRIcon(g, d);
  else if (what === "cards") draw = () => (SIGHT_ART[d] ? drawSightCard(g, d) : drawPostcard(g, d));
  else if (what === "keys") draw = () => drawKey(g, d);
  else if (what === "models") draw = () => drawModel(g, d);
  else if (what === "folk") {
    const [pose, from = "0", coat, hat] = a;
    draw = (ms) => {
      const s = new Pix(W, 48);
      s.p(0, 0, W, 48, "#4a5a7c"), s.p(0, 44, W, 4, "#39445c");
      s.lr.fill(1), s.lg.fill(1), s.lb.fill(1);
      s.out.set(s.a);
      for (let q = 0; q * 26 + 14 < W; q += 1) { const r = RESIDENTS[+from + q]; person(s, 14 + q * 26, 45, r ? { face: { id: r.id, sex: r.sex } } : null, { pose: pose as Pose, frame: Math.floor(ms / 130) + q, dir: 1, seed: q, kit: { coat: (coat || null) as Kit["coat"], hat: (hat || null) as Kit["hat"], umbrella: coat === "ombrello" ? "#c8325a" : null } }); }
      const im = t.createImageData(W, 48);
      for (let o = 0; o < s.out.length; o += 1) { const c = s.out[o]!; im.data.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, 255], o * 4); }
      t.putImageData(im, 0, 0);
    };
  } else {
    const v = { ...strada(a[0]!, +(a[1] ?? 12), a[2] || "sereno", i + 1, 6, +(a[3] ?? 2)), day: +(a[5] ?? 0) };
    draw = (ms) => drawStreet(g, W, v, ms, null, a[6] ? `shop:${a[6]}` : null);
  }
  const end = ["sala", "gauge", "tape", "fork", "stanza", "uscita", "aicons", "aula", "hall", "gicons", "travel", "rx", "nets", "near", "fox", "site", "blue", "board", "gadgets", "bench", "piazza", "queue", "items", "tail", "stake", "lens", "torch", "office", "studio", "live", "ring", "covers", "shows", "call", "plugs", "cicons", "yard", "press", "cover", "veglia", "road", "vanroom"].includes(what!) ? 7300 : +(a[4] ?? 7300);
  const t0 = performance.now();
  draw(end - 800);
  const t1 = performance.now();
  for (let q = 1; q <= 12; q += 1) draw(end - 800 + Math.round((q * 800) / 12));
  console.log(a[0], "prima", (t1 - t0).toFixed(0), "poi", ((performance.now() - t1) / 12).toFixed(1), "colori", colori([t]));
  return t;
});
foglio(file, tt, +cols!, +k!);
