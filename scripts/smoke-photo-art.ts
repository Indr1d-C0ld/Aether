// Le foto del telefono: tutta una giornata del mondo sviluppata, ogni soggetto da tavolo, ogni oggetto, ogni animale con il suo
// manto, le otto pellicole, tutti i finestrini, il mirino e la folla in cui cercare una persona. Tutto sta in 256 colori.
// Uso: scripts/test-all.sh
import { CAM_H, CAM_W, FILM_H, FILM_W, drawCam, drawFilmBox, seen } from "../client/src/cam-art.ts";
import { developPhoto, readFrame, shootScene, type Photo } from "../client/src/photo-art.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";
import { seenAs, streetPic, tablePic } from "../server/photo-gen.ts";
import { DEPTS } from "../server/place-text.ts";
import { hash } from "../client/src/pix.ts";
import { COLLARS, FILM_IDS, ITEMS, LEAK_IDS, MAINS, PH, PW, SET_NAME, SPECIES, TAG_IDS, TWIN, type ItemId, type MainId, type Pic, type SetId, type Species, type Tag } from "../shared/photo.ts";
import { LINES, SHEET, STYLE_NAME, legMs, type Style } from "../shared/travel.ts";
import { dayOf, facesOf } from "./photo-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 4).join(" | ")}`}`);
};
const tooMany: string[] = [];
const flat: string[] = [];
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let most = 0;
const dev = (name: string, p: Pic, o: Parameters<typeof developPhoto>[1] = {}): Photo => {
  const f = developPhoto(p, { faces: facesOf(p), ...o });
  const n = count(f.px);
  most = Math.max(most, n);
  if (n > 256) tooMany.push(`${name}: ${n}`);
  if (n < 6 || f.px.length !== PW * PH * 4) flat.push(`${name}: ${n} colori`);
  return f;
};

// ---------------------------------------------------------------- una giornata
const day = [20600, 20601].flatMap(dayOf);
// senza un server nessuno è assunto da nessuna parte: le stanze di lavoro si aggiungono qui, un reparto alla volta
Object.values(DEPTS).forEach((d, i) => day.push({ text: "", act: "lavoro", pic: { k: "stanza", city: "Roma", h: (i * 3.7) % 24, day: 20600, w: "sereno", t: 1000 + i * 977, x: (i * 13) % 80, y: 0, z: 1, who: [0, 1, 2].map((n) => seenAs(RESIDENTS[i * 5 + n]!, "lavoro")), dept: d.id, lit: i % 4 > 0 } as Pic }));
{
  const kinds = new Set(day.map((x) => x.pic.k));
  check(`due giornate: ${day.length} foto, di sette generi`, kinds.size === 7);
  const some = day.filter((_, i) => i % 3 === 0);
  const sums = new Set(some.map((x, i) => sum(dev(`${x.pic.k} ${i}`, x.pic).px)));
  check(`nessuna uguale a un'altra (${sums.size} su ${some.length})`, sums.size >= some.length - 1);
  const again: string[] = [];
  for (const x of some.filter((_, i) => i % 9 === 0)) if (sum(developPhoto(x.pic, { faces: facesOf(x.pic) }).px) !== sum(developPhoto(x.pic, { faces: facesOf(x.pic) }).px)) again.push(x.pic.k);
  check("una foto resta la stessa ogni volta che si guarda", again);
}
// ---------------------------------------------------------------- le pellicole
{
  const poor: string[] = [], alike: string[] = [];
  for (const k of ["strada", "bottega", "stanza", "finestrino", "tavolo", "cielo", "tessere"] as const) {
    const p = day.find((x) => x.pic.k === k)!.pic;
    const s = new Set(FILM_IDS.map((film) => sum(dev(`${k} ${film}`, { ...p, film }).px)));
    if (s.size !== FILM_IDS.length) alike.push(`${k}: ${s.size}`);
    if (k !== "tavolo" && k !== "tessere") { const z = dev(`${k} da vicino`, { ...p, z: 2, x: p.x + 60, y: 60 }); if (count(z.px) < 8) poor.push(k); }
  }
  check("otto pellicole, otto stampe diverse per ogni genere", alike);
  check("da vicino si vede ancora qualcosa", poor);
}
// ---------------------------------------------------------------- i volti nelle tessere
{
  // la stampa a colori non aggiunge punti neri dove nella scena c'era un colore chiaro
  const ink: string[] = [];
  for (const { pic } of day.filter((x) => x.pic.k === "tessere")) {
    const sc = shootScene(pic, facesOf(pic)), f = developPhoto({ ...pic, film: "colore" }, { scene: sc });
    let n = 0;
    for (let i = 0; i < f.px.length; i += 4) if (sc.px[i]! + sc.px[i + 1]! + sc.px[i + 2]! > 330 && f.px[i]! + f.px[i + 1]! + f.px[i + 2]! < 90) n += 1;
    if (n) ink.push(`${pic.who.map((w) => w.id).join("+")}: ${n}`);
  }
  check("nessun punto nero sui volti delle tessere", ink);
}
// ---------------------------------------------------------------- i tavoli
const table = (set: SetId, main: MainId, x: Partial<Pic> = {}): Pic => ({ ...tablePic("Roma", 13, 20600, "sereno", `${set}:${main}`, set, main, null), ...x });
{
  const sets = Object.keys(SET_NAME) as SetId[], mains = (Object.keys(MAINS) as MainId[]).filter((m) => m !== "bestia"), items = Object.keys(ITEMS) as ItemId[];
  const s1 = new Set(sets.map((s) => sum(dev(s, table(s, "caffe")).px)));
  check(`${sets.length} tavoli diversi, di giorno e di notte`, s1.size === sets.length && sets.every((s) => sum(developPhoto(table(s, "caffe", { h: 23 })).px) !== sum(developPhoto(table(s, "caffe")).px)));
  const s2 = new Set(mains.map((m) => sum(dev(m, table("scrivania", m, { items: [] })).px)));
  check(`${mains.length} soggetti, ognuno disegnato a modo suo`, s2.size === mains.length);
  const lost: string[] = [], small: string[] = [], same: string[] = [], hidden: string[] = [];
  for (const it of items) for (const at of [0, 1, 2]) {
    const l: ItemId[] = ["tazza", "penna", "mela"]; l[at] = it;
    const p = table("cucina", "caffe", { items: l });
    const f = dev(`${it} ${at}`, p);
    const b = f.blips.find((q) => q.item === at);
    if (!b) { lost.push(`${it} ${at}`); continue; }
    if (b.w < 14 || b.h < 10 || b.x < -4 || b.y < -4 || b.x + b.w > PW + 4 || b.y + b.h > PH + 4) small.push(`${it} ${at}: ${b.x},${b.y} ${b.w}×${b.h}`);
    // l'adesivo di chi è stato avvisato copre proprio quello
    const c = developPhoto(p, { covered: at });
    let [n, out] = [0, 0];
    for (let y = 0; y < PH; y += 1) for (let x = 0; x < PW; x += 1) { const i = (y * PW + x) * 4; if (c.px[i] !== f.px[i] || c.px[i + 1] !== f.px[i + 1] || c.px[i + 2] !== f.px[i + 2]) { n += 1; if (x < b.x - 12 || x > b.x + b.w + 12 || y < b.y - 12 || y > b.y + b.h + 12) out += 1; } }
    if (n < 60 || out) hidden.push(`${it} ${at}: ${n} punti, ${out} fuori`);
  }
  for (const l of LEAK_IDS) { const f = (i: ItemId) => sum(developPhoto(table("cucina", "caffe", { items: [i, "penna", "mela"] })).px); if (f(l) === f(TWIN[l])) same.push(l); }
  check(`${items.length} oggetti, sempre sul tavolo e da toccare`, lost);
  check("abbastanza grandi per un dito, e dentro la foto", small);
  check("chi copre un oggetto copre solo quello", hidden);
  check("ogni cosa pericolosa si distingue dalla sua gemella innocua", same);
}
// ---------------------------------------------------------------- le bestie
{
  const s = new Set<number>(), twins: string[] = [];
  let n = 0;
  for (const sp of Object.keys(SPECIES) as Species[]) SPECIES[sp].coats.forEach((_, coat) => {
    const p = (collar: number, pose = 0) => table("divano", "bestia", { items: [], pet: { sp, coat, name: "Pixel", collar }, pose });
    n += 1, s.add(sum(dev(`${sp} ${coat}`, p(0)).px));
    if ((sp === "gatto" || sp === "cane") && new Set(COLLARS.map((_, c) => sum(developPhoto(p(c)).px))).size !== COLLARS.length) twins.push(`${sp} ${coat}`);
  });
  check(`${n} animali, tutti diversi`, s.size === n);
  check("il collare di gatti e cani si vede sempre", twins);
}
// ---------------------------------------------------------------- i finestrini
{
  const styles = Object.keys(STYLE_NAME) as Style[];
  const s = new Set(styles.map((style, i) => {
    const l = LINES.find((x) => x.style === style);
    const [a, b] = l ? [l.stops[0]!, l.stops[1]!] : ["Roma", "Parigi"];
    const kind = l?.kind ?? "aereo";
    const ms = legMs(kind, 30, SHEET[style].pace);
    const base = day.find((x) => x.pic.k === "finestrino")!.pic;
    return sum(dev(style, { ...base, city: a, h: [18.2, 23, 11, 7][i % 4]!, w: (["sereno", "pioggia", "neve"] as const)[i % 3]!, t: ms * 0.5, ride: { ...base.ride!, kind, style, line: l?.id ?? `volo:${b}`, leg: { ...base.ride!.leg!, from: a, to: b, dep: 0, arr: ms } } }).px);
  }));
  check(`${styles.length} finestrini, uno per ogni mezzo`, s.size === styles.length);
}
// ---------------------------------------------------------------- la folla
{
  const lost: string[] = [], veil: string[] = [], near: string[] = [];
  const towns = [...new Set(RESIDENTS.map((r) => r.city))];
  for (let k = 0; k < 40; k += 1) {
    const who = Array.from({ length: 7 }, (_, i) => RESIDENTS[(k * 53 + i * 29) % RESIDENTS.length]!).map((r) => seenAs(r, "colloquio"));
    const p = { ...streetPic(towns[(k * 7) % towns.length]!, 9 + (k % 9), 20600, k % 2 ? "sereno" : "nuvole", `folla${k}`, who), x: 0 } as Pic;
    const f = dev(`folla ${k}`, p);
    // il gioco mostra le due metà della strada, una accanto all'altra
    const all = [f.blips, developPhoto({ ...p, x: 240 }).blips.map((b) => ({ ...b, x: b.x + 240 }))].flat();
    const seats = [...new Set(who.map((w) => w.id))].map((id) => { const b = all.find((q) => q.who === id); if (!b) lost.push(`${p.city} ${id}`); return b ? b.x + b.w / 2 : -99; }).sort((a, b) => a - b);
    seats.slice(1).forEach((x, i) => { if (seats[i]! > 0 && x - seats[i]! < 13) near.push(`${p.city}: ${Math.round(x - seats[i]!)}`); });
    if (k % 8 === 0) { const g = developPhoto({ ...p, blur: true }); if (sum(g.px) === sum(f.px)) veil.push(p.city); }
  }
  check("quando si cerca una persona, i sette sono tutti nella foto", lost);
  check("e nessuno è nascosto dietro un altro", near);
  check("sfocare i volti si vede", veil);
}
// ---------------------------------------------------------------- il mirino
{
  let d: Uint8ClampedArray = new Uint8ClampedArray(0);
  const g = { createImageData: (W: number, H: number) => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }), putImageData: (im: { data: Uint8ClampedArray }) => { d = im.data; } } as unknown as Parameters<typeof drawCam>[0];
  const over: string[] = [], size: string[] = [], away: string[] = [];
  const tags = new Set<Tag>();
  const pool = day.filter((x) => x.pic.k !== "tavolo" && x.pic.k !== "tessere" && x.pic.k !== "stanza");
  pool.filter((_, i) => i % Math.ceil(pool.length / 40) === 0).forEach(({ pic }, i) => {
    const film = FILM_IDS[i % 8]!, z = (i % 3 ? 1 : 2) as 1 | 2;
    drawCam(g, { pic, x: Math.min(pic.x, 200), y: pic.y, z, film, left: 36 - (i % 36), best: i % 6, snap: 0 }, pic.t);
    if (d.length !== CAM_W * CAM_H * 4) size.push(pic.k);
    const n = count(d);
    if (n > 256) over.push(`${pic.k} ${film}: ${n}`);
    // quello che il mirino dice è quello che poi resta nella foto
    const a = readFrame(seen.blips, pic.k, pic.x, pic.y, 1), b = readFrame(shootScene(pic).blips, pic.k, pic.x, pic.y, 1);
    if (a.tags.join() !== b.tags.join()) away.push(`${pic.k}: ${a.tags.join()} / ${b.tags.join()}`);
    if (a.at && (a.at[0] < 0 || a.at[0] > 1 || a.at[1] < 0 || a.at[1] > 1)) away.push(`${pic.k} ${a.at.join()}`);
  });
  for (const { pic } of day) if (pic.k === "strada" || pic.k === "cielo") for (const t of readFrame(shootScene(pic).blips, pic.k, 0, 0, 1).tags.concat(readFrame(shootScene(pic).blips, pic.k, 240, 0, 1).tags)) tags.add(t);
  check(`la macchina fotografica, ${CAM_W} × ${CAM_H}`, size);
  check("la macchina sta in 256 colori con ogni pellicola", over);
  check("quello che c'è nel mirino è quello che c'è nella foto", away);
  // strade viste a ore e con tempi diversi, finché ogni cosa da fotografare è passata almeno una volta
  const towns = [...new Set(RESIDENTS.map((r) => r.city))];
  for (let k = 0; k < 1200 && tags.size < TAG_IDS.length - 2; k += 1) {
    const p = streetPic(towns[k % towns.length]!, (k * 5.3) % 24, 20600 + (k % 5), (["sereno", "pioggia", "temporale", "nuvole"] as const)[k % 4]!, `giro${k}`, [0, 1, 2, 3].map((i) => seenAs(RESIDENTS[(k * 31 + i * 7) % RESIDENTS.length]!, ["strada", "casa", "spesa", "cena"][i]!)));
    const sc = shootScene({ ...p, up: 4 });
    for (const x of [0, 120, 240]) for (const t of readFrame(sc.blips, "strada", x, 0, 1).tags) tags.add(t);
  }
  const never = TAG_IDS.filter((t) => !tags.has(t) && !["bottega", "paesaggio"].includes(t));
  check(`prima o poi passa tutto quello che si può fotografare (${tags.size})`, never);
  const boxes = new Set([...FILM_IDS, "tele"].map((id) => { drawFilmBox(g, id); if (d.length !== FILM_W * FILM_H * 4) size.push(id); return sum(d) ^ hash(id) * 0; }));
  check("nove scatole nella borsa", boxes.size === FILM_IDS.length + 1);
}
check("nessuna foto vuota", flat);
check(`ogni foto sta in 256 colori (al massimo ${most})`, tooMany);
console.log(bad ? `\n${bad} cose da sistemare` : "\ntutto bene");
process.exit(bad ? 1 : 0);
