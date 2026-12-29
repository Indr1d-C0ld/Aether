// Le scene dell'etere: il ricevitore in ogni scocca, colore e antenna, la via delle reti e la piazza in tutte le città e su
// tutti i mezzi, la mappa della caccia, le cartoline, le icone. Tutto si disegna, si tocca e sta in 256 colori.
// Uso: scripts/test-all.sh
import { ANT_IDS, BANDS, BAND_IDS, BATS, BODIES, CARDS, DEMOD_IDS, DONGLES, FOX_H, FOX_W, PIC_IDS, RXS, SKINS } from "../shared/radio.ts";
import { PIC_ART } from "../shared/radio-pics.ts";
import { STYLE_NAME } from "../shared/travel.ts";
import { MAP_H, MAP_W, NEAR_H, NEAR_W, NET_H, QSL_H, QSL_W, RASTER_H, RASTER_W, cellAt, drawBits, drawFox, drawNear, drawNets, drawQsl, drawRaster, netHeight, netWidth } from "../client/src/radio-air.ts";
import { PRINT_H, PRINT_W, RH, RW, drawPrint, drawRx } from "../client/src/radio-art.ts";
import { ICON, drawRIcon } from "../client/src/radio-icons.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import { CLONES, DEVICES, POCKETS, SIGNALS } from "../server/radio-text.ts";
import { reti, ricevitore, vicini, volpe } from "./radio-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 4).join(" | ")}`}`);
};
type G = Parameters<typeof drawRx>[0];
/** Una tela che ricorda l'ultima immagine. */
function tela() {
  let d: Uint8ClampedArray = new Uint8ClampedArray(0);
  let w = 0;
  const g = { createImageData: (W: number, H: number) => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }), putImageData: (im: { data: Uint8ClampedArray; width: number }) => { d = im.data; w = im.width; } } as unknown as G;
  const seen = () => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s; };
  return { g, colors: () => seen().size, sum: () => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; }, size: () => `${w}×${w ? d.length / 4 / w : 0}` };
}
const c = tela();
const SKY = ["sereno", "nuvole", "pioggia", "temporale", "neve", "nebbia", "vento", "afa"];
const tooMany: string[] = [];
/** Disegna, conta i colori, e racconta che cosa è andato storto. */
const tries = (l: string[], name: string, f: () => string | void) => {
  try { const r = f(); if (r) l.push(`${name}: ${r}`); const n = c.colors(); if (n > 256) tooMany.push(`${name}: ${n}`); if (n < 3) l.push(`${name}: ${n} colori`); } catch (e) { l.push(`${name}: ${(e as Error).message}`); }
};
const same = (l: string[], want: string[]) => (new Set(l).size === want.length && want.every((x) => l.includes(x)) ? undefined : `si toccano ${[...new Set(l)].join(" ")}`);

// ---------------------------------------------------------------- le città
{
  const nets: string[] = [], near: string[] = [], fox: string[] = [], rx: string[] = [];
  const cards = new Set<number>();
  TOWNS.forEach((t, i) => {
    const hour = (i * 5) % 24, sky = SKY[i % SKY.length]!, n = 5 + (i % 5);
    const v = reti([t.city, String(hour), sky, "", "", String(n)]);
    for (const w of [0, 740]) tries(nets, t.city, () => { const W = netWidth(v, w); const h = drawNets(c.g, W, v, 9000 + i, "r1"); return h.some((q) => q.x < 0 || q.x + q.w > W) ? "un palazzo esce dal foglio" : same(h.map((q) => q.id), v.nets.map((q) => q.key)); });
    const p = vicini([t.city, String(hour), sky, "", "8", String(i)]);
    tries(near, t.city, () => same(drawNear(c.g, p, 9000 + i * 300, "v0").map((q) => q.id), p.rows.map((q) => q.key)));
    tries(fox, t.city, () => void drawFox(c.g, t.city, hour, volpe(i % 4), 9000, [i % FOX_W, i % FOX_H], i % 2 ? "punta" : "cerca"));
    tries(rx, t.city, () => void drawRx(c.g, ricevitore([t.city, String(hour), sky]), 1_800_000_000_000, 9000));
    drawQsl(c.g, t.city), cards.add(c.sum());
  });
  check(`la via delle reti in ${TOWNS.length} città: ogni palazzo si tocca`, nets);
  check("la piazza in ogni città: ogni aggeggio si tocca", near);
  check("la mappa della caccia in ogni città", fox);
  check("la finestra del ricevitore in ogni città", rx);
  check("una cartolina diversa per ogni città", cards.size === TOWNS.length);
}
// ---------------------------------------------------------------- a bordo
{
  const l: string[] = [];
  const kindOf = (s: string) => (["jet", "elica"].includes(s) ? "aereo" : ["traghetto", "liner", "cargo", "battello"].includes(s) ? "nave" : "treno");
  for (const s of Object.keys(STYLE_NAME)) tries(l, s, () => { const v = reti(["Roma", "15", "sereno", kindOf(s), s, "4"]); return same(drawNets(c.g, netWidth(v, 480), v, 9000, null).map((q) => q.id), v.nets.map((q) => q.key)); });
  for (const k of ["treno", "nave", "aereo"]) for (const sky of SKY) {
    tries(l, `${k} ${sky}`, () => void drawNear(c.g, vicini(["Roma", "20", sky, k, "6", "4"]), 9000, null));
    tries(l, `radio ${k} ${sky}`, () => void drawRx(c.g, ricevitore(["Roma", "11", sky, k]), 1_800_000_000_000, 9000));
  }
  check(`a bordo di ${Object.keys(STYLE_NAME).length} mezzi, con ogni tempo`, l);
}
// ---------------------------------------------------------------- il ricevitore
{
  const l: string[] = [];
  const looks = new Set<number>();
  const want = ["screen", "knob", "gain", "rec", "filter:0", "filter:1", "filter:2", ...DEMOD_IDS.map((x) => `demod:${x}`), ...BAND_IDS.map((x) => `band:${x}`)];
  let n = 0;
  for (const body of Object.keys(BODIES)) for (const skin of Object.keys(SKINS)) {
    const ant = ANT_IDS[n % ANT_IDS.length]!, band = BAND_IDS[n % BAND_IDS.length]!;
    n += 1;
    tries(l, `${body}/${skin}`, () => { const h = drawRx(c.g, ricevitore(["Roma", String(n % 24), SKY[n % 8]!, "", body, skin, String(n % RXS.length), ant, band, n % 3 ? "" : "0.5"]), 1_800_000_000_000, 9000).map((q) => q.id); looks.add(c.sum()); return want.every((x) => h.includes(x)) ? undefined : `mancano ${want.filter((x) => !h.includes(x)).join(" ")}`; });
  }
  check(`${n} ricevitori diversi, con tutti i comandi`, l.length ? l : looks.size === n);
  check(`grande ${RW} × ${RH}`, (drawRx(c.g, ricevitore([]), 1_800_000_000_000, 1), c.size() === `${RW}×${RH}` && RW === 480 && RH === 270));
  const prints = new Set<number>();
  for (const s of SIGNALS) drawPrint(c.g, `fosforo|${s.demod}|${s.bw}|${s.motion}|7`), prints.add(c.sum());
  check(`le impronte si distinguono (${prints.size}), ${PRINT_W} × ${PRINT_H}`, prints.size >= 12 && c.size() === `${PRINT_W}×${PRINT_H}`);
}
// ---------------------------------------------------------------- icone, figure, caselle
{
  const want = [...DEVICES.map((d) => `d:${d.id}`), ...POCKETS.map((d) => `p:${d.id}`), ...CLONES.map((d) => `c:${d.id}`), "c:vuota", ...ANT_IDS.map((a) => `a:${a}`), ...RXS.map((_, i) => `r:${i}`), ...BATS.map((_, i) => `b:${i}`), ...CARDS.map((_, i) => `k:${i}`), ...DONGLES.map((_, i) => `n:${i}`)];
  const l = want.filter((x) => !ICON[x]).map((x) => `manca ${x}`);
  const all = new Set<number>();
  for (const x of want) if (ICON[x]) drawRIcon(c.g, x), all.add(c.sum());
  check(`${want.length} icone, tutte diverse`, l.length ? l : all.size === want.length);
  const pics = new Set<number>();
  for (const p of PIC_IDS) for (const s of Object.keys(SKINS)) drawBits(c.g, PIC_ART[p]!, s), pics.add(c.sum());
  check("le sedici immagini, in tutti i colori", pics.size === PIC_IDS.length * Object.keys(SKINS).length);
  const cells = new Set<string>();
  for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) { const q = cellAt(x, y); if (q) cells.add(q.join()); }
  check("ogni quadrato della mappa si tocca", cells.size === FOX_W * FOX_H);
  drawRaster(c.g, "0110".repeat(200), 30, "fosforo", 1);
  check("misure dichiarate", c.size() === `${RASTER_W}×${RASTER_H}` && NEAR_W === 480 && NEAR_H > 200 && NET_H === 160 && netHeight("treno") === 270 && QSL_W === 120 && QSL_H === 80 && Object.keys(BANDS).length === 5);
}
check("tutto sta in 256 colori", tooMany);
console.log(bad ? `\n${bad} controlli falliti` : "\ntutto a posto");
process.exit(bad ? 1 : 0);
