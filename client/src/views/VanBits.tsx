// I pezzi in comune del furgone: le figure dei pezzi e dei modelli, le tacche delle qualità, i grafici, la carta delle strade.
import { useEffect, useRef, type ReactNode } from "react";
import { MODELS, MODS, ROADS, STATS, type DriveResult, type FurgoReply, type FurgoView, type ModelId, type ModId, type Paint, type SignId, type Stats, STAT_IDS } from "../../../shared/van.ts";
import type { Land } from "../../../shared/travel.ts";
import { EMPTY } from "../figure.ts";
import { Pix } from "../pix.ts";
import { loadBaseMap, MAP_H, MAP_STYLES, MAP_W } from "../pixel.ts";
import { signLogo, vanSide, type Livery } from "../van-art.ts";
import { CELL, drawPiece, PIECE_H } from "../van-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<FurgoReply | null>;
export type FgTab = "cortile" | "strade" | "veglie" | "interni" | "carrozzeria" | "rivista" | "registro";
export type P = { v: FurgoView; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: FgTab) => void };
export const liveryOf = (v: FurgoView, x: Partial<Livery> = {}): Livery => ({ model: v.van.model, paint: v.van.paint, sign: v.van.sign, dirt: v.van.dirt, stickers: v.stickers, name: v.van.name, ...x });
export const LAND_NAME: Record<Land, string> = { campi: "campi", colline: "colline", alpi: "montagne", taiga: "taiga", steppa: "steppa", deserto: "deserto", savana: "savana", giungla: "giungla", risaie: "risaie", costa: "costa", mare: "mare", isole: "isole", ghiaccio: "ghiaccio", fiume: "fiume" };

const clear = (w: number, h: number) => { const s = new Pix(w, h); s.a.fill(EMPTY); return s; };
/** Riporta un foglietto con il fondo vuoto su una tela. */
function stamp(g: CanvasRenderingContext2D, s: Pix) {
  const img = g.createImageData(s.w, s.h);
  for (let i = 0; i < s.a.length; i += 1) { const c = s.a[i]!; if (c === EMPTY) continue; img.data[i * 4] = c >> 16; img.data[i * 4 + 1] = (c >> 8) & 255; img.data[i * 4 + 2] = c & 255; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}
export const VW = 178, VH = 104;
const paintVan = (g: CanvasRenderingContext2D, id: string) => { const s = clear(VW, VH); const l = JSON.parse(id) as Livery; vanSide(s, 14, VH - 4, l, { on: false, spin: 0, parabola: false, tent: false }); stamp(g, s); };
/** Il furgone di profilo, fermo. */
export const VanImg = ({ l, k = 1 }: { l: Livery; k?: number }) => <Tiny w={VW} h={VH} k={k} paint={paintVan} id={JSON.stringify(l)} label={MODELS[l.model].label} />;
const paintPiece = (g: CanvasRenderingContext2D, id: string) => drawPiece(g, id as ModId, 0);
export const PieceImg = ({ id, k = 1 }: { id: ModId; k?: number }) => <Tiny w={MODS[id].w * CELL} h={PIECE_H} k={k} paint={paintPiece} id={id} />;
const paintSign = (g: CanvasRenderingContext2D, id: string) => { const s = clear(18, 16); signLogo(s, 9, 8, id as SignId, "#f4f0e4"); stamp(g, s); };
export const SignImg = ({ id, k = 2 }: { id: SignId; k?: number }) => <Tiny w={18} h={16} k={k} paint={paintSign} id={id} />;

export function StatBars({ s, was }: { s: Stats; was?: Stats }) {
  return (
    <div className="fg-stats">{STAT_IDS.map((k) => { const n = s[k], d = was ? n - was[k] : 0; return (
      <div key={k} title={STATS[k].note}><span>{STATS[k].label}</span><i aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <b key={i} style={i < n ? { background: STATS[k].color } : undefined} />)}</i><small className={d > 0 ? "t-green" : d < 0 ? "t-red" : "faint"}>{n}</small></div>
    ); })}</div>
  );
}
/** Una linea che racconta un viaggio o una veglia. */
export function Trace({ l, max, tone, label, line, unit }: { l: readonly number[]; max: number; tone: string; label: string; line?: number; unit: string }) {
  const n = Math.max(1, l.length - 1);
  const pts = l.map((y, i) => `${((i / n) * 240).toFixed(1)},${(52 - (Math.min(y, max) / max) * 48).toFixed(1)}`);
  return (
    <svg className={`fg-trace ${tone}`} viewBox="0 0 240 54" preserveAspectRatio="none" role="img" aria-label={`${label}: al massimo ${Math.round(Math.max(0, ...l))} ${unit}`}>
      <path className="fill" d={`M0,53 L${pts.join(" L")} L240,53 Z`} />
      <polyline points={pts.join(" ")} />
      {line ? <line x1="0" x2="240" y1={52 - (line / max) * 48} y2={52 - (line / max) * 48} /> : null}
    </svg>
  );
}
export const SPEED_MAX = 160;
export const SpeedTrace = ({ r }: { r: DriveResult }) => <Trace l={r.trace} max={SPEED_MAX} tone="cyan" label="La velocità" unit="km/h" />;

let world: Promise<HTMLCanvasElement> | null = null;
/** La carta delle strade: quelle fatte, quelle che partono da qui, le città con l'adesivo. */
export function RoadMap({ v, pick, onPick }: { v: FurgoView; pick: string | null; onPick: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cx, cy] = v.map[v.city] ?? [MAP_W / 2, MAP_H / 2];
  const dry = v.roads.filter((r) => !r.ferry);
  const near = (dry.length ? dry : v.roads).map((r) => v.map[r.to]!).filter(Boolean);
  const reach = Math.max(18, ...near.map(([x, y]) => Math.max(Math.min(Math.abs(x - cx), MAP_W - Math.abs(x - cx)) * 0.62, Math.abs(y - cy) * 1.35))) + 10;
  const k = Math.min(9, 88 / reach);
  const at = ([x, y]: readonly [number, number]): [number, number] => { let dx = x - cx; if (dx > MAP_W / 2) dx -= MAP_W; if (dx < -MAP_W / 2) dx += MAP_W; return [240 + dx * k, 90 + (y - cy) * k]; };
  useEffect(() => {
    let live = true;
    const paint = (base: CanvasImageSource | null) => {
      const g = ref.current?.getContext("2d");
      if (!g || !live) return;
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#070b16"; g.fillRect(0, 0, 480, 180);
      if (base) for (const o of [-MAP_W, 0, MAP_W]) g.drawImage(base, Math.round(240 + (o - cx) * k), Math.round(90 - cy * k), Math.round(MAP_W * k), Math.round(MAP_H * k));
      g.fillStyle = "rgba(7,11,22,0.35)"; g.fillRect(0, 0, 480, 180);
      const dots = (a: [number, number], b: [number, number], c: string, step: number, w: number) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); g.fillStyle = c; for (let i = 0; i <= d; i += step) g.fillRect(Math.round(a[0] + ((b[0] - a[0]) * i) / Math.max(1, d)), Math.round(a[1] + ((b[1] - a[1]) * i) / Math.max(1, d)), w, w); };
      for (const r of ROADS) { const a = v.map[r.a], b = v.map[r.b]; if (!a || !b) continue; const p = at(a), q = at(b); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 700) continue; const mine = r.a === v.city || r.b === v.city; const done = v.book.roads.includes(r.id); dots(p, q, r.id === pick ? "#ffffff" : done ? "#ffb42a" : mine ? (r.ferry ? "#4ab8e8" : "#7ef9ff") : "#3a4a6c", r.ferry ? 5 : mine || done ? 1 : 3, r.id === pick ? 2 : 1); }
      for (const [c, xy] of Object.entries(v.map)) { const [x, y] = at(xy).map(Math.round) as [number, number]; if (x < 0 || y < 0 || x > 480 || y > 180) continue; const s = v.stickers.includes(c); g.fillStyle = "#05070e"; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = c === v.city ? "#ff3fd0" : s ? "#ffb42a" : "#8a9ac0"; g.fillRect(x - 1, y - 1, 3, 3); }
    };
    paint(null);
    void (world ??= loadBaseMap(MAP_STYLES[0]!.id)).then(paint).catch(() => undefined);
    return () => { live = false; };
  });
  return (
    <div className="fg-map">
      <canvas ref={ref} width={480} height={180} role="img" aria-label={`La carta delle strade intorno a ${v.city}`} />
      <span className="here" style={{ left: "50%", top: "50%" }}>{v.city}</span>
      {v.roads.map((r) => { const [x, y] = at(v.map[r.to]!); return <button key={r.id} className={pick === r.id ? "on" : ""} aria-pressed={pick === r.id} style={{ left: `${(Math.max(26, Math.min(454, x)) / 480) * 100}%`, top: `${(Math.max(8, Math.min(172, y)) / 180) * 100}%` }} onClick={() => onPick(r.id)}>{r.to}</button>; })}
    </div>
  );
}
export const secs = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
export const paintSame = (a: Paint, b: Paint) => a.body === b.body && a.trim === b.trim && a.pattern === b.pattern && a.wheels === b.wheels;
export const modelName = (m: ModelId) => MODELS[m].label;
