// L'etere di prova, per disegnarlo senza server: segnali presi dal catalogo, reti, aggeggi, la caccia.
import { POCKETS, SIGNALS } from "../server/radio-text.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";
import type { Weather } from "../shared/crowd.ts";
import { bestGain, type Ant, type Band, type Demod, type Live } from "../shared/radio.ts";
import type { FoxView, NearRow, NetRow, Sec } from "../shared/radio.ts";
import type { ShopKind } from "../shared/shops.ts";
import type { Style } from "../shared/travel.ts";
import type { NearScene, NetScene } from "../client/src/radio-air.ts";
import type { RxView } from "../client/src/radio-art.ts";

/** "città,ora,meteo,mezzo,scocca,colori,ricevitore,antenna,banda,registra" */
export function ricevitore(a: string[]): RxView {
  const [city = "Roma", h = "21", weather = "sereno", aboard = "", body = "grafite", skin = "fosforo", rx = "2", ant = "discone", band = "vhf", rec = ""] = a;
  const l = SIGNALS.filter((s) => s.band === band).filter((_, i) => i % 2 === 0).slice(0, 5);
  const signals: Live[] = l.map((s, i) => ({ key: s.id, band: s.band, demod: s.demod, bw: s.bw, motion: s.motion, f: 0.1 + (i * 0.82) / Math.max(1, l.length - 1), p: 0.45 + ((i * 37) % 50) / 100, seed: 1000 + i * 77, name: null }));
  const s = signals[1] ?? signals[0]!;
  return {
    city: city || "Roma", aboard: (aboard || null) as RxView["aboard"], land: "campi", hour: +h, weather: (weather || "sereno") as Weather, signals, body, skin, rx: +rx, ant: ant as Ant,
    knobs: { band: band as Band, f: s.f, filter: s.bw, demod: s.demod as Demod, gain: bestGain(s.p) }, charge: 44, cap: 60, rec: rec ? +rec : null, qsl: 17, tapes: 4, clones: 3, van: rec === "0.99", score: 0,
  };
}

const SHOP: (ShopKind | null)[] = ["cafe", null, null, null, "bar", null, "libri", null, "tv"];
const SIGN = [null, null, "ban", "pub", null, null, null, "lab", null];
const SEC: Sec[] = ["wpa2", "wpa", "azienda", "aperta", "wep", "wpa3", "aperta", "azienda", "wpa"];
/** "città,ora,meteo,mezzo,stile,quante" */
export function reti(a: string[]): NetScene {
  const [city = "Roma", h = "21", weather = "sereno", aboard = "", style = "", n = "7"] = a;
  const nets = Array.from({ length: +n }, (_, i): NetRow => ({ key: `r${i}`, ssid: "", sec: SEC[i]!, ch: 1 + ((i * 5) % 11), bars: 1 + ((i * 3) % 4), clients: (i * 2) % 5, kind: SHOP[i] ? "bottega" : SIGN[i] === "pub" ? "pubblica" : SIGN[i] ? "ufficio" : "casa", shop: SHOP[i]!, open: true, sign: SIGN[i]!, owner: null, who: null, inside: i === 4, hs: false, heard: 0, dict: null, devs: [], acts: [], bridge: i === 4, told: false, job: i === 1 }));
  if (aboard) nets.forEach((q, i) => (q.kind = i < 3 ? "bordo" : "casa"));
  const folk = Array.from({ length: aboard ? 5 : 0 }, (_, i) => { const r = RESIDENTS[(i * 31 + +h) % RESIDENTS.length]!; return { id: r.id, name: null, handle: null, trade: "", act: "", place: null, trust: 0, face: { id: r.id, sex: r.sex }, story: false }; }) as unknown as NetScene["folk"];
  return { city, aboard: (aboard || null) as NetScene["aboard"], style: (style || null) as Style | null, hour: +h, weather: weather as Weather, nets, folk, land: aboard === "nave" ? "mare" : "colline", line: "prova" };
}
/** "città,ora,meteo,mezzo,quanti,seme" */
export function vicini(a: string[]): NearScene {
  const [city = "Roma", h = "18", weather = "sereno", aboard = "", n = "8", seed = "3"] = a;
  const rows = Array.from({ length: +n }, (_, i): NearRow => { const r = RESIDENTS[(+seed * 41 + i * 17) % RESIDENTS.length]!; return { key: `v${i}`, kind: POCKETS[(+seed + i * 3) % POCKETS.length]!.id, label: "", name: "", who: { id: r.id, face: { id: r.id, sex: r.sex } } as NearRow["who"], dist: 2 + ((i * 11 + +seed) % 28), a: ((i * 0.381 + +seed * 0.13) % 1), paired: i === 2, shut: i === 4, text: "", flaw: null, opts: [], done: false, job: false }; });
  return { city, aboard: (aboard || null) as NearScene["aboard"], hour: +h, weather: weather as Weather, rows, me: 3 };
}
export const volpe = (n: number): FoxView => ({ id: "pirata", text: "", left: 6 - n, choice: null, fixes: [{ x: 2, y: 5, deg: 62, err: 7 }, { x: 9, y: 5, deg: 334, err: 5 }, { x: 5, y: 1, deg: 108, err: 6 }].slice(0, n), over: n > 2 ? { x: 8, y: 2, gx: 7, gy: 3, d: 1 } : null });
