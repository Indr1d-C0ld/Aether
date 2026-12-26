// Il registro, le pagine dei numeri: l'andamento, le scatole nere da rivedere, i conti, i primati.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AXES, AXIS_IDS, FLOW_EXTRA, GROUPS, HOW, METRICS, METRIC_IDS, RANGES, RECORDS, RECORD_IDS, STARS_MAX, STEP_LABEL,
  type Day, type Flows, type FlowId, type MetricId, type OpBrief, type OpFull, type RangeId, type RecordDef, type Series,
} from "../../../shared/ledger.ts";
import { fmtCr, NUM_LOCALE } from "../../../shared/rules.ts";
import { AREAS, type AreaId } from "../../../shared/today.ts";
import { sfx } from "../audio.ts";
import { drawTape, TAPE_H, TAPE_W } from "../ledger-art.ts";
import { net } from "../net.ts";
import { drawDayIcon, TI } from "../today-icons.ts";
import { Live } from "./BenchBits.tsx";
import { ago } from "./Crowd.tsx";
import { tz, useAsk, type P } from "./Record.tsx";
import { Bars, Calendar, Chart, Clock, dayText, ME, mmss, OTHER, Radar, unitOf } from "./RecordCharts.tsx";
import { fmtN, Tiny } from "./Travel.tsx";

export const Range = ({ r, set }: { r: RangeId; set: (r: RangeId) => void }) => <div className="rg-pills" role="group" aria-label="Quanto indietro">{(Object.keys(RANGES) as RangeId[]).map((k) => <button key={k} className={`btn small ${r === k ? "on" : ""}`} aria-pressed={r === k} onClick={() => (sfx.ledger("tasto"), set(k))}>{RANGES[k].label}</button>)}</div>;
/** Un anno di giorni non sta in uno schermo: oltre i tre mesi si ragiona a settimane. */
export function byWeek(from: number, values: (number | null)[], how: "somma" | "massimo" | "ultimo") {
  if (values.length <= 120) return { values, x: (i: number) => dayText(from + i) };
  const out: (number | null)[] = [];
  for (let i = values.length % 7; i < values.length; i += 7) { const l = values.slice(i, i + 7).filter((v): v is number => v !== null); out.push(l.length ? (how === "somma" ? Math.round(l.reduce((a, b) => a + b, 0)) : how === "massimo" ? Math.max(...l) : l.at(-1)!) : null); }
  return { values: out, x: (i: number) => dayText(from + (values.length % 7) + i * 7) };
}

// ------------------------------------------------------------------ l'andamento
let chosen: MetricId[] = ["punti", "ops", "entrate"], span: RangeId = "g30";
export function Trend({ v, says }: P) {
  const [ids, setIds] = useState(chosen), [r, setR] = useState(span), [at, setAt] = useState<number | null>(null), [busy, setBusy] = useState(false);
  const s = useAsk<Series>("series", { ids, range: r }, [ids.join(), r, v.now]), year = useAsk<Series>("series", { ids: ["punti"], range: "g365" }, [v.day]);
  const flip = (m: MetricId) => { sfx.ledger("tasto"); const l = ids.includes(m) ? ids.filter((x) => x !== m) : [...ids, m].slice(-4); if (l.length) setIds((chosen = l)); };
  const areas = useMemo(() => { const o = new Map<AreaId, number>(); for (const d of s?.areas ?? []) for (const [k, n] of Object.entries(d) as [AreaId, number][]) o.set(k, (o.get(k) ?? 0) + n); return [...o].sort((a, b) => b[1] - a[1]); }, [s]);
  const save = async () => {
    setBusy(true);
    const q = await net.do("ledger", { cmd: "export", tz: tz() }, true);
    setBusy(false);
    if (!q.ok) return sfx.bad();
    const { ids: cols, rows } = q.data as { ids: MetricId[]; rows: { d: number; m: Day }[] };
    const cell = (x: string | number) => (typeof x === "number" ? String(x) : `"${x.replace(/"/g, '""')}"`), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`\ufeff${[["data", ...cols], ...rows.map((x) => [new Date(x.d * 86400_000).toISOString().slice(0, 10), ...cols.map((c) => x.m[c] ?? 0)])].map((l) => l.map(cell).join(",")).join("\r\n")}\r\n`], { type: "text/csv" }));
    a.download = "aether-registro.csv", a.click(), sfx.ledger("stampa"), window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return (
    <>
      {says}
      <div className="spread rg-bar-top"><Range r={r} set={(k) => setR((span = k))} /><button className="btn small" disabled={busy} onClick={() => void save()}>Scarica tutto (CSV)</button></div>
      <details className="rg-choose"><summary>{`Misure scelte: ${ids.length} di 4`}</summary>{(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => <div key={g} className="rg-pills" role="group" aria-label={GROUPS[g]}><small className="faint">{GROUPS[g]}</small>{METRIC_IDS.filter((m) => METRICS[m].group === g).map((m) => <button key={m} className={`btn small ${ids.includes(m) ? "on" : ""}`} aria-pressed={ids.includes(m)} title={METRICS[m].note} onClick={() => flip(m)}>{METRICS[m].label}</button>)}</div>)}</details>
      {s ? ids.filter((m) => s.rows[m]).map((m) => { const q = METRICS[m], w = byWeek(s.from, s.rows[m]!, q.agg); return <Chart key={m} title={q.label} note={s.days > 120 ? "settimana per settimana" : undefined} lines={[{ id: m, label: q.label, color: ME, values: w.values }]} x={w.x} unit={q.unit} bars={q.agg === "somma"} at={at} onAt={setAt} h={ids.length > 2 ? 128 : 170} />; }) : <p className="dim">Un attimo…</p>}
      {year ? <Calendar from={year.from} values={year.rows.punti ?? []} label="Un anno di attività" /> : null}
      <div className="rg-two">
        {s ? <Clock hours={s.hours} label="A che ora giochi" /> : null}
        <figure className="rg-fig"><figcaption><b>Dove va il tempo</b><span className="dim">{RANGES[r].label}</span></figcaption>{areas.length ? <Bars rows={areas.slice(0, 10).map(([k, n]) => ({ id: k, label: AREAS[k].label, n, icon: <Tiny w={TI} h={TI} k={1} paint={drawDayIcon} id={k} />, hint: AREAS[k].who }))} /> : <p className="dim">Ancora niente, in questo periodo.</p>}</figure>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ le scatole nere
const SORTS = { nuove: "Le ultime", lunghe: "Le più lunghe", brividi: "Per un soffio", ricche: "Le più ricche" } as const;
export function Boxes({ v, act, says }: P) {
  const [on, setOn] = useState<string | null>(v.ops[0]?.id ?? null), [sort, setSort] = useState<keyof typeof SORTS>("nuove"), [only, setOnly] = useState<"tutte" | "stelle" | "prese">("tutte"), [n, setN] = useState(20);
  const l = v.ops.filter((o) => (only === "stelle" ? o.star : only === "prese" ? o.how === "caught" : true)).sort((a, b) => (sort === "lunghe" ? b.secs - a.secs : sort === "brividi" ? b.peak - a.peak : sort === "ricche" ? b.credits - a.credits : b.at - a.at));
  if (!v.ops.length) return <>{says}<p className="dim">Nessuna scatola nera, per ora. Apri una connessione, fai quello che devi fare e stacca: la trovi qui, con la rotta e il monitor che sale.</p></>;
  return (
    <>
      {on ? <Tape key={on} id={on} act={act} star={v.ops.find((o) => o.id === on)?.star ?? false} /> : null}
      {says}
      <div className="rg-pills" role="group" aria-label="Quali">{([["tutte", "Tutte"], ["stelle", "Da parte"], ["prese", "Tracciate"]] as const).map(([k, t]) => <button key={k} className={`btn small ${only === k ? "on" : ""}`} aria-pressed={only === k} onClick={() => setOnly(k)}>{t}</button>)}<label className="rg-field in"><span className="faint">Ordine</span><select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>{Object.entries(SORTS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label><small className="faint">{`${fmtN(v.opsTotal)} registrate, ${v.ops.length} sul nastro, ${v.ops.filter((o) => o.star).length} da parte su ${STARS_MAX}`}</small></div>
      <ul className="rg-ops">{l.slice(0, n).map((o) => <li key={o.id}><button className={o.id === on ? "on" : ""} onClick={() => (sfx.ledger("nastro"), setOn(o.id), document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" }))}><OpRow o={o} now={v.now} /></button></li>)}</ul>
      {!l.length ? <p className="dim">Nessuna, con questo filtro.</p> : null}
      {l.length > n ? <button className="btn" onClick={() => setN(n + 30)}>Mostrane altre</button> : null}
    </>
  );
}
const when = (at: number, now: number) => (now - at < 86400_000 ? ago(now - at) : new Date(at).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short" }));
const OpRow = ({ o, now }: { o: OpBrief; now: number }) => <><span className="rg-op-name"><b>{o.star ? "★ " : ""}{o.name}</b><small className="faint">{when(o.at, now)}</small></span><span className={`chip ${HOW[o.how].tone}`}>{HOW[o.how].label}</span><span className="rg-op-n"><span>{mmss(o.secs)}</span><small className="faint">durata</small></span><span className="rg-op-n"><span>{o.hops}</span><small className="faint">rimbalzi</small></span><span className="rg-op-n"><span>{`${o.peak}%`}</span><small className="faint">monitor</small></span><span className="rg-op-n"><span className={o.credits < 0 ? "t-red" : o.credits > 0 ? "t-green" : ""}>{o.credits ? fmtCr(o.credits) : "—"}</span><small className="faint">crediti</small></span></>;
const ACCESS: Record<string, string> = { none: "senza entrare", guest: "da ospite", user: "da utente", operator: "da operatore", admin: "da admin" };

function Tape({ id, act, star }: { id: string; act: P["act"]; star: boolean }) {
  const o = useAsk<OpFull>("op", { id }, [id]);
  const [play, setPlay] = useState(false), [at, setAt] = useState(0), [quick, setQuick] = useState(1), told = useRef(false), pos = useRef(0);
  // una connessione intera in una dozzina di secondi, qualunque sia la sua durata
  const pace = o ? Math.max(1, o.secs / 12) * quick : 1;
  useEffect(() => { if (o) (pos.current = o.secs), setAt(o.secs); }, [o]);
  useEffect(() => {
    if (!play || !o) return;
    let raf = 0, last = performance.now(), shown = 0;
    const loop = (t: number) => {
      const was = pos.current;
      pos.current = Math.min(o.secs, was + ((t - last) / 1000) * pace), last = t;
      if (o.log.some(([s]) => s > was && s <= pos.current)) sfx.ledger("tasto");
      const pk = (s: number) => o.trail.findLast(([q]) => q <= s)?.[1] ?? 0;
      if (Math.floor(pk(pos.current) / 25) > Math.floor(pk(was) / 25)) sfx.ledger("allarme");
      if (t - shown > 90 || pos.current >= o.secs) (shown = t), setAt(pos.current);
      if (pos.current >= o.secs) return setPlay(false), sfx.ledger(o.how === "caught" ? "male" : "fine");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [play, o, pace]);
  if (!o) return <p className="dim">Il nastro si sta riavvolgendo…</p>;
  const go = () => { if (play) return setPlay(false); if (pos.current >= o.secs) pos.current = 0; if (!told.current) (told.current = true), void act("play", { id }); sfx.ledger("nastro"), setPlay(true); };
  const near = o.trail.findLast(([s]) => s <= at)?.[1] ?? 0;
  return (
    <section className="rg-tape">
      <span className="spread"><span className="label">{o.name}</span><span className="rg-pills"><span className={`chip ${HOW[o.how].tone}`}>{HOW[o.how].label}</span>{o.night ? <span className="chip violet">di notte</span> : null}{o.pushed ? <span className="chip amber">linea forzata</span> : null}</span></span>
      <Live w={TAPE_W} h={TAPE_H} label={`La rotta verso ${o.name}, e il monitor che risale`} draw={(g, t) => drawTape(g, o, pos.current, t)} />
      <div className="rg-knob"><button className="btn" onClick={go}>{play ? "Ferma" : at >= o.secs ? "Rivedi" : "Riprendi"}</button><input type="range" min={0} max={o.secs} step={1} value={Math.round(at)} aria-label="Il punto del nastro" onChange={(e) => (setPlay(false), (pos.current = Number(e.target.value)), setAt(pos.current))} /><b>{mmss(at)}</b><button className="btn small" title="La velocità del nastro" onClick={() => setQuick(quick === 1 ? 2 : quick === 2 ? 0.5 : 1)}>{quick === 0.5 ? "½×" : `${quick}×`}</button><button className={`btn small ${star ? "on" : ""}`} aria-pressed={star} onClick={() => (sfx.ledger("tasto"), void act("star", { id }))}>{star ? "★ Da parte" : "☆ Tieni da parte"}</button></div>
      <dl className="rg-tiles small"><div><dt>monitor</dt><dd className={near > 75 ? "t-red" : near > 35 ? "t-amber" : ""}>{`${near}%`}</dd></div><div><dt>picco</dt><dd>{`${o.peak}%`}</dd></div><div><dt>durata</dt><dd>{mmss(o.secs)}</dd></div><div><dt>rimbalzi</dt><dd>{o.hops}</dd></div><div><dt>accesso</dt><dd>{ACCESS[o.access] ?? o.access}</dd></div><div><dt>crediti</dt><dd>{o.credits ? fmtCr(o.credits) : "—"}</dd></div></dl>
      <div className="rg-two">
        <div><span className="label">Che cosa è successo</span>{o.log.length ? <ol className="rg-log">{o.log.map(([s, k], i) => <li key={i} className={s <= at ? "" : "later"}><button onClick={() => (setPlay(false), (pos.current = s), setAt(s))}><b>{mmss(s)}</b><span>{STEP_LABEL[k] ?? k}</span></button></li>)}</ol> : <p className="dim">Solo un'occhiata: niente toccato, niente preso.</p>}</div>
        <div><span className="label">La rotta</span><ol className="rg-route">{o.route.map((h, i) => <li key={i} className={i === o.route.length - 1 ? "t-amber" : i ? "" : "t-green"}>{h.name}</li>)}</ol></div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ i conti
const flowName = (k: FlowId) => (k in FLOW_EXTRA ? FLOW_EXTRA[k as keyof typeof FLOW_EXTRA].label : AREAS[k as AreaId].label);
export function Money({ v, says }: P) {
  const [r, setR] = useState(span), [at, setAt] = useState<number | null>(null), f = useAsk<Flows>("flows", { range: r }, [r, v.now]);
  if (!f) return <p className="dim">Un attimo…</p>;
  const inn = f.by.reduce((n, x) => n + x.in, 0), out = f.by.reduce((n, x) => n + x.out, 0);
  const A = byWeek(f.from, f.rows.map((x) => x.in), "somma"), B = byWeek(f.from, f.rows.map((x) => x.out), "somma"), S = byWeek(f.from, f.saldo, "ultimo");
  const rows = (k: "in" | "out") => f.by.filter((x) => x[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, 10).map((x) => ({ id: x.id, label: flowName(x.id), n: x[k], icon: x.id in AREAS ? <Tiny w={TI} h={TI} k={1} paint={drawDayIcon} id={x.id} /> : <i className="rg-noicon" /> }));
  return (
    <>
      {says}
      <Range r={r} set={(k) => setR((span = k))} />
      <dl className="rg-tiles"><div><dt>entrati</dt><dd>{fmtCr(inn)}</dd></div><div><dt>usciti</dt><dd>{fmtCr(out)}</dd></div><div><dt>differenza</dt><dd className={inn >= out ? "t-green" : "t-red"}>{`${inn >= out ? "+" : "−"}${fmtCr(Math.abs(inn - out))}`}</dd></div><div><dt>in conto adesso</dt><dd>{fmtCr(v.credits)}</dd></div></dl>
      <Chart title="Il saldo" lines={[{ id: "s", label: "Saldo", color: ME, values: S.values }]} x={S.x} unit="CR" at={at} onAt={setAt} />
      <Chart title="Entrate" lines={[{ id: "i", label: "Entrate", color: ME, values: A.values }]} x={A.x} unit="CR" bars at={at} onAt={setAt} h={120} />
      <Chart title="Spese" lines={[{ id: "o", label: "Spese", color: OTHER, values: B.values }]} x={B.x} unit="CR" bars at={at} onAt={setAt} h={120} />
      <div className="rg-two">
        <figure className="rg-fig"><figcaption><b>Da dove arrivano</b></figcaption>{inn ? <Bars rows={rows("in")} unit="CR" /> : <p className="dim">Ancora niente, in questo periodo.</p>}</figure>
        <figure className="rg-fig"><figcaption><b>Dove vanno</b></figcaption>{out ? <Bars rows={rows("out")} unit="CR" color={OTHER} /> : <p className="dim">Ancora niente, in questo periodo.</p>}</figure>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ i primati e lo stile
export const recText = (d: RecordDef, n: number) => (d.fmt === "secondi" ? mmss(n) : d.fmt === "crediti" ? fmtCr(n) : d.fmt === "percento" ? `${n}%` : d.fmt === "minuti" ? unitOf(n, "min") : d.fmt === "giorni" ? (n === 1 ? "un giorno" : `${n} giorni`) : fmtN(n));
export function Records({ v, says }: P) {
  const s = v.style, day = (t: number) => new Date(t).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      {says}
      <section className="rg-style">
        <Radar rows={AXIS_IDS.map((k) => ({ id: k, label: AXES[k].label, ever: s.axes[k], now: v.styleNow.axes[k] }))} />
        <div>
          <span className="faint">Il tuo stile</span><b className="rg-big">{s.title}</b>
          <span className="rg-legend"><span><i style={{ background: ME }} /><span>da sempre</span></span><span><i style={{ background: OTHER }} /><span>negli ultimi ventotto giorni</span></span></span>
          <p className="dim">{!v.styleNow.first ? "Nell'ultimo mese il foglio è rimasto bianco." : v.styleNow.title === s.title ? "Nell'ultimo mese non hai cambiato abitudini." : `Nell'ultimo mese, però: ${v.styleNow.title}.`}</p>
          <details className="rg-table"><summary>I numeri</summary><div><table><thead><tr><th>Direzione</th><th>da sempre</th><th>ultimo mese</th></tr></thead><tbody>{AXIS_IDS.map((k) => <tr key={k}><td title={AXES[k].areas.map((a) => AREAS[a].label).join(", ")}>{AXES[k].label}</td><td>{`${s.axes[k]}%`}</td><td>{`${v.styleNow.axes[k]}%`}</td></tr>)}</tbody></table></div></details>
        </div>
      </section>
      <section>
        <span className="spread"><span className="label">I primati</span><small className="faint">{`${RECORD_IDS.filter((k) => v.best[k]).length} su ${RECORD_IDS.length}`}</small></span>
        <div className="rg-recs">{RECORD_IDS.map((k) => { const d = RECORDS[k], b = v.best[k]; return <article key={k} className={b ? "" : "none"}><span className="faint">{d.label}</span><b className="rg-big">{b ? recText(d, b.v) : "—"}</b><small className="dim">{d.note}</small>{b ? <small className="faint">{b.was === null ? day(b.at) : `${day(b.at)} · prima ${recText(d, b.was)}`}</small> : null}</article>; })}</div>
      </section>
      {v.bestLog.length ? <section><span className="label">Gli ultimi battuti</span><ol className="rg-fallen">{v.bestLog.slice(0, 12).map((x, i) => <li key={i}><span className="faint">{day(x.at)}</span><b>{RECORDS[x.id].label}</b><span>{x.was === null ? recText(RECORDS[x.id], x.v) : `${recText(RECORDS[x.id], x.was)} → ${recText(RECORDS[x.id], x.v)}`}</span></li>)}</ol></section> : null}
    </>
  );
}
