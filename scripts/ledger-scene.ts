// Quello che serve a guardare il registro in Node: strumenti, sale e nastri d'esempio.
import { GAUGE_IDS, FINISH_IDS, type GaugeId, type OpFull, type PieceView } from "../shared/ledger.ts";
import { sample, type SalaView } from "../client/src/ledger-art.ts";
const LABELS = ["Punti attività", "Minuti in linea", "Contratti consegnati", "Calore", "File copiati", "Entrate", "Esperienza", "Rimbalzi", "Connessioni", "Saldo", "Foto scattate", "Fama", "Stile", "Il Reticolo adesso"];
/** "tipo[,finitura[,deriva]]" */
export const strumento = (a: string[]): PieceView => { const i = Math.max(0, GAUGE_IDS.indexOf(a[0] as GaugeId)); return { ...sample(GAUGE_IDS[i]!, (a[1] as never) || FINISH_IDS[i % FINISH_IDS.length]!, LABELS[i]!), drift: +(a[2] ?? 0) }; };
/** "ora,meteo,quanti[,da quale[,deriva]]" */
export function sala(a: string[]): SalaView {
  const n = +(a[2] ?? 10), from = +(a[3] ?? 0);
  return { hour: +(a[0] ?? 12), sky: a[1] || "sereno", seed: 5 + from, ops: 40, news: n > 3, pieces: Array.from({ length: n }, (_, i) => { const k = (from + i) % GAUGE_IDS.length; return { ...strumento([GAUGE_IDS[k]!, FINISH_IDS[(i * 3 + from) % FINISH_IDS.length]!, a[4] && i === 2 ? a[4] : "0"]), id: `s${i}`, slot: i }; }) };
}
/** "salti,esito,secondo" */
export function nastro(a: string[]): { o: OpFull; at: number } {
  const pts = [[172, 62], [90, 60], [285, 70], [118, 118], [180, 100], [255, 62], [300, 140], [60, 75], [160, 50]], n = +(a[0] ?? 4), secs = 210, how = (a[1] || "clean") as OpFull["how"];
  const trail = Array.from({ length: 40 }, (_, i) => [Math.round((i * secs) / 39), i < 9 ? 0 : Math.min(100, Math.round(((i - 9) / 30) ** 1.3 * (how === "caught" ? 100 : 84)))] as [number, number]);
  return { at: +(a[2] ?? 140), o: { id: "x", at: Date.now(), secs, name: "Banca Lumen", kind: "bank", hops: n, how, access: "admin", peak: 84, credits: 420, star: false, steps: 5, route: pts.slice(0, n + 1).map(([x, y], i) => ({ x: x!, y: y!, name: i ? `Nodo ${i}` : "il tuo gateway" })), trail, log: [[12, "a:connect"], [40, "t:copy"], [90, "logs"], [150, "t:copy"], [200, "logs"]], night: true, pushed: true } };
}
