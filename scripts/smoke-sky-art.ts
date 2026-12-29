// Il meteo disegnato: sedici nuvole, trentaquattro fenomeni, la terrazza con i suoi guasti, la carta in cinque vesti, la caccia.
// Tutto diverso, tutto in 256 colori. Uso: scripts/test-all.sh
import * as A from "../client/src/sky-art.ts";
import * as D from "../client/src/sky-dome.ts";
import { WEATHER, type Weather } from "../shared/crowd.ts";
import { chaseBot, chaseStep, CLOUD_IDS, newChase, SIGHT_IDS, TOOL_IDS, TROUBLES } from "../shared/sky.ts";
import { caccia, carta, tetto } from "./sky-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 6).join(" | ")}`}`); };
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let px: Uint8ClampedArray = new Uint8ClampedArray(4);
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const over: string[] = [], flat: string[] = [];
let most = 0;
const seen = (name: string, least: number, size?: number) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least) flat.push(`${name}: ${n}`); if (size && px.length !== size * 4) flat.push(`${name}: misura`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };
const skies = Object.keys(WEATHER) as Weather[];

check("sedici figurine di nuvole, tutte diverse", twins(CLOUD_IDS.map((k) => { D.drawCard(g, D.cloudCard(k)); return [k, seen(`nuvola ${k}`, 5, D.CARD_W * D.CARD_H)]; })));
check("trentaquattro figurine di fenomeni, tutte diverse", twins(SIGHT_IDS.map((k) => { D.drawCard(g, D.sightCard(k)); return [k, seen(`fenomeno ${k}`, 8, D.CARD_W * D.CARD_H)]; })));
{
  const v = { ...D.cloudCard("cumuli"), card: undefined, city: "Roma" } as D.DomeView;
  const st = (o: Partial<D.DomeView>, t = 700) => { D.drawDome(g, { ...v, ...o }, t); return seen(`cielo ${JSON.stringify(o)}`, 12, D.DOME_W * D.DOME_H); };
  check("il cielo cambia con l'ora e col tempo", twins([[6.5, 3], [12, 50], [19, -3], [1, -40]].flatMap(([hour, sun]) => (["sereno", "pioggia", "neve"] as const).map((sky): [string, number] => [`${hour} ${sky}`, st({ hour, sun, sky })]))));
  check("le nuvole si riconoscono anche in grande", twins(CLOUD_IDS.map((cloud) => [cloud, st({ cloud })])));
  // il fenomeno sta nella zona che il server gli ha dato: senza di lui il quadro cambia lì più che altrove
  const lost: string[] = [];
  for (const k of SIGHT_IDS) { const c = D.sightCard(k), q = { ...c, card: undefined, city: "Roma" } as D.DomeView; const T = k === "tuononeve" ? 60 : 700; D.drawDome(g, { ...q, spot: 4 }, T); const w = px.slice(); D.drawDome(g, { ...q, spot: 4, sight: null }, T); let n = 0; for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i]! - w[i]!) + Math.abs(px[i + 1]! - w[i + 1]!) + Math.abs(px[i + 2]! - w[i + 2]!) > 24) n += 1; if (n < 12) lost.push(`${k}: ${n}`); }
  check("ogni fenomeno si vede", lost);
}
{
  const st = (a: string[], t = 700) => { A.drawTetto(g, tetto(a), t); return seen(`terrazza ${a.join()}`, 40, A.TETTO_W * A.TETTO_H); };
  check("la terrazza cambia con il tempo", twins(skies.map((w) => [w, st(["13", "40", w])])));
  check("e con gli strumenti", twins([0, 1, 4, 8, 12].map((n) => [`${n}`, st(["13", "40", "sereno", `${n}`])])));
  check("ogni guaio si vede", twins([["", st(["13", "40", "sereno", "12"])], ...Object.keys(TROUBLES).map((k): [string, number] => [k, st(["13", "40", "sereno", "12", k])])]));
  check("e si muove", new Set([0, 400, 900, 1700].map((t) => st(["13", "40", "vento"], t))).size > 2);
  const spots = TOOL_IDS.map((k) => [k, A.tettoSpot(k)] as const);
  check("tutto quello che si tocca sta dentro", spots.filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > A.TETTO_W || r.y + r.h > A.TETTO_H).map(([k]) => k));
}
{
  const st = (a: string[]) => { A.drawCarta(g, carta(a), 700); return seen(`carta ${a.join()}`, 20, A.CARTA_W * A.CARTA_H); };
  check("la carta: cinque vesti, tre momenti", twins(Object.keys(A.LAYERS).flatMap((k) => ["-24", "0", "72"].map((h): [string, number] => [`${k} ${h}`, st([k, h])]))));
}
{
  const st = (a: string[]) => { A.drawCaccia(g, caccia(a), 700); return seen(`caccia ${a.join()}`, 40, A.CACCIA_W * A.CACCIA_H); };
  check("ogni caccia ha i suoi campi", twins(["1", "2", "7", "30"].flatMap((s) => ["0", "5"].map((n): [string, number] => [`${s} ${n}`, st([s, n, "16"])]))));
  let c = newChase(3), stuck = 0;
  while (!c.over && stuck < 40) (c = chaseStep(c, chaseBot(c))!), (stuck += 1);
  check("una caccia finisce sempre", Boolean(c.over));
}
check("sedici icone del tempo", twins([false, true].flatMap((n) => skies.map((w): [string, number] => { A.drawWx(g, w, n); return [`${w} ${n}`, seen(`icona ${w}`, 2, A.WX_W * A.WX_H)]; }))).filter((x) => !/pioggia|temporale|nebbia|neve|vento/.test(x)));
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
