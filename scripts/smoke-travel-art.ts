// La grafica dei viaggi: ogni linea si disegna in stazione, a metà strada e a ogni ora, ogni mezzo mostra chi c'è a bordo,
// ogni vista dal finestrino compare e si può toccare, cartoline e immagini delle chiavi sono tutte diverse, e tutto sta in 256 colori.
// Uso: scripts/test-all.sh (non le serve il server, ma gira con gli altri)
import { TH, TW, drawTrip } from "../client/src/travel-art.ts";
import { CARD_H, CARD_W, ICON_PX, KEY_ART_IDS, KEY_PX, SIGHT_ART, drawIcon, drawKey, drawPostcard, drawSightCard } from "../client/src/travel-sights.ts";
import { MODEL_H, MODEL_W, drawModel } from "../client/src/travel-models.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import { WEATHER } from "../shared/crowd.ts";
import { HUBS, KEYS, LINES, SIGHTS, STYLES } from "../shared/travel.ts";
import { viaggio } from "./travel-scene.ts";

let bad = 0;
const check = (name: string, ok: boolean, more = "") => {
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && more ? ` · ${more}` : ""}`);
};
let last: Uint8ClampedArray = new Uint8ClampedArray(0);
const g = { createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData(i: { data: Uint8ClampedArray }) { last = i.data; } } as unknown as Parameters<typeof drawTrip>[0];
const colors = () => new Set(new Uint32Array(last.buffer.slice(0))).size;
const print = () => Buffer.from(last.buffer).toString("latin1");
const sky = Object.keys(WEATHER);

const wrong: string[] = [], many: string[] = [], lost: string[] = [];
let n = 0, top = 0;
const scene = (what: string, a: Parameters<typeof viaggio>) => {
  try {
    const { view, now } = viaggio(...a);
    const hits = drawTrip(g, view, now);
    n += 1;
    const c = colors();
    top = Math.max(top, c);
    if (c > 256) many.push(`${what}: ${c}`);
    if (c < 40) wrong.push(`${what}: quasi vuota (${c} colori)`);
    if (last.length !== TW * TH * 4) wrong.push(`${what}: misura`);
    return hits;
  } catch (e) { wrong.push(`${what}: ${String(e)}`); return []; }
};

check("la scena è in sedici noni, e raddoppiata misura 960 × 540", TW * 2 === 960 && TH * 2 === 540);
LINES.forEach((l, i) => {
  const from = l.stops[i % (l.stops.length - 1)]!;
  if (scene(`${l.name} in stazione`, [l.id, from, -1, (i * 5) % 24, sky[i % sky.length]!, null]).length > 3) wrong.push(`${l.name}: gente a bordo prima di partire`);
  const hits = scene(`${l.name} per strada`, [l.id, from, 90 + ((i * 37) % 110), (i * 7 + 3) % 24, sky[(i + 3) % sky.length]!, null]);
  if (!hits.some((h) => h.id === "me")) lost.push(`${l.name}: non ti si vede`);
  if (hits.filter((h) => /^c\d/.test(h.id)).length < 3) lost.push(`${l.name}: passeggeri ${hits.length}`);
});
const hubs = Object.entries(HUBS);
hubs.forEach(([a, to], i) => {
  scene(`aeroporto di ${a}`, [`volo:${to[0]}`, a, -1, (i * 7) % 24, sky[i % sky.length]!, null]);
  for (const s of [3, 80]) scene(`volo da ${a}, ${s} s`, [`volo:${to[i % to.length]}`, a, s, (i * 5 + 2) % 24, sky[(i + 2) % sky.length]!, null]);
});
check(`${n} scene: ${LINES.length} linee e ${hubs.length} aeroporti, a ogni ora e con ogni tempo`, !wrong.length, wrong.slice(0, 5).join(" | "));
check("a bordo ti si vede, e gli altri si toccano", !lost.length, lost.slice(0, 5).join(" | "));

wrong.length = 0;
const missing = SIGHTS.filter((s) => !SIGHT_ART[s.id]).map((s) => s.id);
for (const s of SIGHTS) {
  const kind = s.on[0]!;
  const a: [string, string] = kind === "aereo" ? ["volo:New York", "Londra"] : kind === "nave" ? ["alisei", "Lisbona"] : ["oriente", "Parigi"];
  const hits = scene(s.label, [...a, 150, 14, "sereno", s.id]);
  if (!hits.some((h) => h.id === "look" && h.w > 5 && h.h > 5)) wrong.push(`${s.id} non si tocca`);
}
check(`${SIGHTS.length} viste dal finestrino, e ognuna si tocca`, !missing.length && !wrong.length, [...missing, ...wrong].slice(0, 5).join(" | "));

const small = (what: string, ids: string[], w: number, h: number, draw: (g: never, id: string) => void) => {
  const seen = new Map<string, string>(), off: string[] = [];
  for (const id of ids) {
    try {
      draw(g as never, id);
      const c = colors();
      if (c < 4 || c > 256 || last.length !== w * h * 4) off.push(`${id}: ${c} colori`);
      const k = print();
      if (seen.has(k)) off.push(`${id} uguale a ${seen.get(k)}`);
      seen.set(k, id);
    } catch (e) { off.push(`${id}: ${String(e)}`); }
  }
  check(`${ids.length} ${what}, tutte diverse`, !off.length, off.slice(0, 5).join(" | "));
};
{
  const { articles } = await import("../client/src/i18n.ts");
  const { native } = await import("../client/src/travel-land.ts");
  const say = ["Sei a Il Cairo", "da L'Avana a Il Cairo", "Parti per Il Cairo", "la gente di L'Avana", "Da Il Cairo in su", "Il Cairo · via L'Avana", "sala Il Cairone"].map(articles);
  check("«al Cairo» e «all'Avana», senza toccare il resto", say.join("|") === "Sei al Cairo|dall'Avana al Cairo|Parti per il Cairo|la gente dell'Avana|Dal Cairo in su|Il Cairo · via L'Avana|sala Il Cairone", say.join(" | "));
  check("ogni pianta al suo posto", native("palma", "Toronto") === "salice" && native("palma", "Miami") === "palma" && native("cactus", "Riad") === "ciuffi" && native("cactus", "Houston") === "cactus" && native("yurta", "Almaty") === "yurta" && native("yurta", "Kiev") === "alberi" && native("zebre", "Delhi") === "mucche");
}
small("ritratti dei mezzi", STYLES, MODEL_W, MODEL_H, drawModel as never);
small("cartoline di città", TOWNS.map((t) => t.city), CARD_W, CARD_H, drawPostcard as never);
small("cartoline dal finestrino", SIGHTS.map((s) => s.id), CARD_W, CARD_H, drawSightCard as never);
check("ogni immagine delle chiavi è disegnata", Object.keys(KEYS).every((k) => KEY_ART_IDS.includes(k)) && KEY_ART_IDS.length === Object.keys(KEYS).length);
small("immagini per le chiavi", Object.keys(KEYS), KEY_PX, KEY_PX, drawKey as never);
small("icone di viaggio", ["treno", "nave", "aereo", "mensa", "bagagli", "look", "off", "testa"], ICON_PX, ICON_PX, drawIcon as never);
check(`le scene stanno in 256 colori (la più ricca ne ha ${top})`, !many.length, many.slice(0, 5).join(" | "));
console.log(bad ? `${bad} controlli falliti` : "tutto bene");
process.exit(bad ? 1 : 0);
