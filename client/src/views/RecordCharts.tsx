// I grafici del registro: un asse per grafico, mirino e fumetto, tabella dei numeri per chi preferisce leggerli. Colori provati per chi
// distingue male i colori: ME, il confronto, il terzo.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { t as tr } from "../i18n.ts";
import { fmtN } from "./Travel.tsx";

export const ME = "#1fa8c9", OTHER = "#d98a1f", THIRD = "#d14fb8";
/** Dal vuoto al pieno: una tinta sola, sempre più chiara. */
export const HEAT = ["#151d33", "#12394a", "#14586c", "#178097", "#1fa8c9", "#8ae6f5"];
const DAY = 86400_000;
export const dayText = (d: number, long = false) => new Date(d * DAY).toLocaleDateString(NUM_LOCALE, { timeZone: "UTC", day: "numeric", month: "short", ...(long ? { weekday: "short" } : {}) });
export const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n) % 60).padStart(2, "0")}`;
export const compact = (n: number) => (Math.abs(n) >= 1000 ? new Intl.NumberFormat(NUM_LOCALE, { notation: "compact", maximumFractionDigits: 1 }).format(n) : fmtN(n));
export const unitOf = (n: number, unit: string) => (unit === "CR" ? `${fmtN(n)} CR` : unit === "min" ? `${fmtN(n)} min` : unit === "%" ? `${fmtN(n)}%` : fmtN(n));

/** La larghezza vera del riquadro: così il testo non si stira. */
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new ResizeObserver(() => setW(Math.max(220, Math.floor(el.clientWidth))));
    o.observe(el);
    setW(Math.max(220, Math.floor(el.clientWidth)));
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}
/** Tacche tonde: poche, e la più alta sta sopra al massimo. */
export function ticksOf(max: number, min = 0): number[] {
  const span = Math.max(1, max - min), p = 10 ** Math.floor(Math.log10(span / 3)), step = Math.max(1, [1, 2, 5, 10].map((k) => k * p).find((k) => span / k <= 4) ?? p * 10), from = Math.floor(min / step) * step;
  const l: number[] = [];
  for (let v = from; v < max + step; v += step) l.push(Math.round(v * 100) / 100);
  return l;
}
export type Line = { id: string; label: string; color: string; values: (number | null)[]; dash?: boolean };
const L = 46, Rt = 10, T = 10, B = 20;

/** Una o più linee con lo stesso asse. `x` dà il nome di ogni punto; `at` è il mirino, condiviso fra grafici vicini. */
export function Chart({ title, lines, x, h = 150, unit = "", bars = false, at, onAt, zero = true, last = true, table = true, note }: { title: string; lines: Line[]; x: (i: number) => string; h?: number; unit?: string; bars?: boolean; at?: number | null; onAt?: (i: number | null) => void; zero?: boolean; last?: boolean; table?: boolean; note?: ReactNode }) {
  const [ref, w] = useWidth();
  const [own, setOwn] = useState<number | null>(null);
  const i = at === undefined ? own : at, setI = onAt ?? setOwn;
  const n = lines[0]?.values.length ?? 0, all = lines.flatMap((l) => l.values.filter((v): v is number => v !== null));
  if (!all.length) return <figure className="rg-fig"><figcaption><b>{title}</b></figcaption><p className="dim">Non c'è ancora niente da disegnare: torna domani.</p></figure>;
  const lo = zero ? Math.min(0, ...all) : Math.min(...all), ticks = ticksOf(Math.max(...all, lo + 1), lo), top = ticks.at(-1)!, low = ticks[0]!;
  const step = (w - L - Rt) / Math.max(1, bars ? n : n - 1);
  const X = (k: number) => Math.round(L + (bars ? (k + 0.5) * step : k * step)), Y = (v: number) => Math.round(T + (h - T - B) * (1 - (v - low) / (top - low || 1)));
  const path = (l: Line) => { let d = "", pen = false; l.values.forEach((v, k) => { if (v === null) return void (pen = false); d += `${pen ? "L" : "M"}${X(k)} ${Y(v)}`; pen = true; }); return d; };
  const move = (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), k = Math.floor((e.clientX - r.left - L) / step + (bars ? 0 : 0.5)); setI(Math.max(0, Math.min(n - 1, k))); };
  const key = (e: KeyboardEvent) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) e.preventDefault(), setI(Math.max(0, Math.min(n - 1, (i ?? n - 1) + d))); };
  const names = Math.max(2, Math.min(6, Math.floor(w / 110))), bw = Math.max(1, Math.min(24, Math.floor(step) - 2)), sum = lines.length === 1 ? lines[0]!.values : null;
  const lastOf = (l: Line) => l.values.findLastIndex((v) => v !== null);
  return (
    <figure className="rg-fig">
      <figcaption><b>{title}</b>{note ? <span className="dim">{note}</span> : null}{lines.length > 1 ? <span className="rg-legend">{lines.map((l) => <span key={l.id}><i style={{ background: l.color }} /><span>{l.label}</span></span>)}</span> : null}</figcaption>
      <div className="rg-plot" ref={ref}>
        <svg width={w} height={h} role="img" aria-label={title} tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setI(null)} onKeyDown={key} onBlur={() => setI(null)}>
          {ticks.map((v) => <g key={v}><line x1={L} x2={w - Rt} y1={Y(v)} y2={Y(v)} className={v === 0 ? "rg-base" : "rg-grid"} /><text x={L - 6} y={Y(v) + 4} textAnchor="end">{top - low < 200 && top >= 1000 ? fmtN(v) : compact(v)}</text></g>)}
          {Array.from({ length: names }, (_, k) => Math.round((k * (n - 1)) / (names - 1))).filter((k, q, l) => l.indexOf(k) === q).map((k, q, l) => <text key={k} x={bars && q === l.length - 1 ? Math.min(X(k) + 21, w - 1) : X(k)} y={h - 5} textAnchor={bars ? (q === l.length - 1 ? "end" : "middle") : q === 0 ? "start" : q === l.length - 1 ? "end" : "middle"}>{x(k)}</text>)}
          {i !== null && i < n ? <line x1={X(i)} x2={X(i)} y1={T} y2={h - B} className="rg-hair" /> : null}
          {bars && sum ? sum.map((v, k) => (v ? <rect key={k} x={X(k) - bw / 2} y={Y(Math.max(v, 0))} width={bw} height={Math.max(1, Math.abs(Y(v) - Y(0)))} rx={Math.min(3, bw / 3)} fill={lines[0]!.color} opacity={i === null || i === k ? 1 : 0.6} /> : null)) : lines.map((l) => <path key={l.id} d={path(l)} fill="none" stroke={l.color} strokeWidth={2} strokeLinejoin="round" strokeDasharray={l.dash ? "5 4" : undefined} />)}
          {!bars && lines.map((l) => { const k = i ?? (last ? lastOf(l) : -1), v = l.values[k]; return v === null || v === undefined ? null : <circle key={l.id} cx={X(k)} cy={Y(v)} r={4} fill={l.color} stroke="#0d1222" strokeWidth={2} />; })}
        </svg>
        {i !== null && i < n ? <div className={`rg-tip ${X(i) > w * 0.6 ? "left" : ""}`} style={{ left: X(i) }} role="status"><b>{x(i)}</b>{lines.map((l) => <span key={l.id}><i style={{ background: l.color }} />{lines.length > 1 ? <span>{l.label}</span> : null}<b>{l.values[i] === null || l.values[i] === undefined ? "—" : unitOf(l.values[i]!, unit)}</b></span>)}</div> : null}
      </div>
      {table ? <details className="rg-table"><summary>I numeri</summary><div><table><thead><tr><th>Quando</th>{lines.map((l) => <th key={l.id}>{l.label}</th>)}</tr></thead><tbody>{Array.from({ length: Math.min(n, 60) }, (_, k) => n - 1 - k).map((k) => <tr key={k}><td>{x(k)}</td>{lines.map((l) => <td key={l.id}>{l.values[k] === null || l.values[k] === undefined ? "—" : unitOf(l.values[k]!, unit)}</td>)}</tr>)}</tbody></table></div></details> : null}
    </figure>
  );
}

/** Barre coricate, dalla più lunga: un colore solo, perché i nomi ci sono già. */
export function Bars({ rows, unit = "", color = ME }: { rows: { id: string; label: string; n: number; icon?: ReactNode; hint?: string }[]; unit?: string; color?: string }) {
  const top = Math.max(1, ...rows.map((r) => r.n));
  return <ul className="rg-bars">{rows.map((r) => <li key={r.id} title={r.hint}>{r.icon ?? null}<span className="rg-bar-name">{r.label}</span><span className="rg-bar"><i style={{ width: `${Math.max(1, (100 * r.n) / top)}%`, background: color }} /></span><b>{unitOf(r.n, unit)}</b></li>)}</ul>;
}

/** Il calendario: una casella al giorno, una colonna alla settimana. */
export function Calendar({ from, values, label }: { from: number; values: (number | null)[]; label: string }) {
  const [ref, w] = useWidth();
  const [pick, setPick] = useState<number | null>(null);
  const s = 13, weeks = Math.min(53, Math.max(8, Math.floor((w - 26) / s))), to = from + values.length - 1, dow = (d: number) => (((d + 3) % 7) + 7) % 7;
  const first = to - dow(to) - (weeks - 1) * 7, live = values.filter((v): v is number => (v ?? 0) > 0).sort((a, b) => a - b), q = (p: number) => live[Math.floor((live.length - 1) * p)] ?? 1;
  const cut = [q(0.2), q(0.45), q(0.7), q(0.92)], tone = (v: number) => HEAT[v <= 0 ? 0 : 1 + cut.filter((c) => v > c).length]!;
  const days = Array.from({ length: to - first + 1 }, (_, k) => first + k), val = (d: number) => values[d - from] ?? null;
  return (
    <figure className="rg-fig">
      <figcaption><b>{label}</b><span className="dim">{pick === null ? "una casella al giorno" : val(pick) === null ? `${dayText(pick, true)}: prima del registro` : `${dayText(pick, true)}: ${fmtN(val(pick)!)}`}</span></figcaption>
      <div className="rg-plot" ref={ref}>
        <svg width={w} height={7 * s + 20} role="img" aria-label={label} onPointerLeave={() => setPick(null)}>
          {["lun", "mer", "ven"].map((d, k) => <text key={d} x={0} y={14 + k * 2 * s + s - 3}>{d}</text>)}
          {days.map((d) => { const v = val(d), c = Math.floor((d - first) / 7); return <rect key={d} x={26 + c * s} y={14 + dow(d) * s} width={s - 2} height={s - 2} rx={2} fill={v === null ? "transparent" : tone(v)} stroke={pick === d ? "#ffffff" : v === null ? "#1f2c4d" : "none"} onPointerEnter={() => setPick(d)} onPointerDown={() => setPick(d)} />; })}
          {days.filter((d) => dow(d) === 0 && new Date(d * DAY).getUTCDate() <= 7).map((d) => <text key={d} data-i18n="off" x={26 + Math.floor((d - first) / 7) * s} y={9}>{new Date(d * DAY).toLocaleDateString(NUM_LOCALE, { timeZone: "UTC", month: "short" })}</text>)}
        </svg>
      </div>
      <span className="rg-scale"><span>poco</span>{HEAT.map((c) => <i key={c} style={{ background: c }} />)}<span>tanto</span></span>
    </figure>
  );
}
const DOW = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
/** Le ore della settimana: sette righe, ventiquattro colonne. */
export function Clock({ hours, label }: { hours: number[][]; label: string }) {
  const [ref, w] = useWidth();
  const [pick, setPick] = useState<[number, number] | null>(null);
  const top = Math.max(1, ...hours.flat()), s = Math.max(9, Math.min(26, Math.floor((w - 30) / 24))), hh = Math.min(20, s);
  const tone = (v: number) => HEAT[v <= 0 ? 0 : Math.min(5, 1 + Math.floor((v / top) * 4.99))]!;
  let peak: [number, number] = [0, 0];
  hours.forEach((r, d) => r.forEach((v, h) => { if (v > hours[peak[0]]![peak[1]]!) peak = [d, h]; }));
  const p = pick ?? (hours[peak[0]]![peak[1]]! > 0 ? peak : null);
  return (
    <figure className="rg-fig">
      <figcaption><b>{label}</b><span className="dim">{p ? `${tr(DOW[p[0]]!)} ${p[1]}:00–${p[1] + 1}:00 · ${fmtN(hours[p[0]]![p[1]]!)}` : "ancora niente"}</span></figcaption>
      <div className="rg-plot" ref={ref}>
        <svg width={w} height={7 * hh + 18} role="img" aria-label={label} onPointerLeave={() => setPick(null)}>
          {hours.map((r, d) => <g key={d}><text x={0} y={d * hh + hh / 2 + 4}>{DOW[d]}</text>{r.map((v, h) => <rect key={h} x={30 + h * s} y={d * hh} width={s - 2} height={hh - 2} rx={2} fill={tone(v)} stroke={p && p[0] === d && p[1] === h ? "#ffffff" : "none"} onPointerEnter={() => setPick([d, h])} onPointerDown={() => setPick([d, h])} />)}</g>)}
          {[0, 6, 12, 18, 23].map((h) => <text key={h} x={30 + h * s + s / 2} y={7 * hh + 13} textAnchor="middle">{h}</text>)}
        </svg>
      </div>
    </figure>
  );
}
/** Lo stile: otto direzioni, di solito e nell'ultimo mese. */
export function Radar({ rows }: { rows: { id: string; label: string; ever: number; now: number }[] }) {
  const W = 300, H = 236, cx = W / 2, cy = 116, R = 78, top = Math.max(10, ...rows.flatMap((r) => [r.ever, r.now])), at = (i: number, v: number) => { const a = (i / rows.length) * Math.PI * 2; return [cx + Math.sin(a) * R * (v / top), cy - Math.cos(a) * R * (v / top)] as const; };
  const poly = (k: "ever" | "now") => rows.map((r, i) => at(i, r[k]).map((n) => n.toFixed(1)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rg-radar" role="img" aria-label="Il tuo stile in otto direzioni">
      {[0.34, 0.67, 1].map((k) => <polygon key={k} points={rows.map((_, i) => at(i, top * k).join(",")).join(" ")} className="rg-grid" fill="none" />)}
      {rows.map((r, i) => { const [x, y] = at(i, top), [tx, ty] = at(i, top * 1.2); return <g key={r.id}><line x1={cx} y1={cy} x2={x} y2={y} className="rg-grid" /><text x={tx} y={ty + 4} textAnchor={Math.abs(tx - cx) < 8 ? "middle" : tx > cx ? "start" : "end"}>{r.label}</text></g>; })}
      <polygon points={poly("ever")} fill={ME} fillOpacity={0.16} stroke={ME} strokeWidth={2} /><polygon points={poly("now")} fill="none" stroke={OTHER} strokeWidth={2} strokeDasharray="5 4" />
      {rows.map((r, i) => { const [x, y] = at(i, r.ever); return <circle key={r.id} cx={x} cy={y} r={3.5} fill={ME} stroke="#0d1222" strokeWidth={1.5}><title>{`${r.label}: ${r.ever}%`}</title></circle>; })}
    </svg>
  );
}
