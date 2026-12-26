// Il meteo: le previsioni su commissione, quella del giorno contro l'Ufficio, e l'almanacco.
import { useState } from "react";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { fmtCr, NUM_LOCALE } from "../../../shared/rules.ts";
import { ASKS, BANDS, CONF, JOBS_MAX, RECS, REC_IDS, WINDS, type ClientRow, type DayRow, type Series } from "../../../shared/sky.ts";
import { sfx } from "../audio.ts";
import { Left } from "./BenchBits.tsx";
import { openPerson } from "./Crowd.tsx";
import { Chart, ME, OTHER } from "./RecordCharts.tsx";
import { deg, num, useAsk, Wx, type P } from "./Sky.tsx";

const SKIES = Object.keys(WEATHER) as Weather[];
const SURE: Record<number, string> = { 5: "di sicuro no", 20: "quasi di sicuro no", 35: "forse no", 50: "non lo so", 65: "forse sì", 80: "quasi di sicuro sì", 95: "di sicuro sì" };
const Skies = ({ on, pick }: { on: Weather | null; pick: (w: Weather) => void }) => <span className="sk-skies">{SKIES.map((w) => <button key={w} className={on === w ? "on" : ""} aria-pressed={on === w} onClick={() => (sfx.sky("tasto"), pick(w))}><Wx w={w} /><small>{WEATHER[w]}</small></button>)}</span>;
const Degrees = ({ t, set }: { t: number; set: (n: number) => void }) => <label className="rg-field in"><span className="label">Gradi</span><input type="range" min={-35} max={48} value={t} onChange={(e) => set(Number(e.target.value))} /><b className="sk-deg">{deg(t)}</b></label>;

export function Forecasts({ v, act, says, go }: P) {
  const open = v.jobs.filter((j) => !j.done), done = v.jobs.filter((j) => j.done), off = v.now - Date.now(), next = v.days.filter((d) => !d.mine), bets = v.days.filter((d) => d.mine);
  return (
    <>
      {says}
      <dl className="rg-tiles">
        <div><dt>reputazione</dt><dd>{`${v.rep} su 100`}</dd><small className="faint">chi si fida paga di più</small></div>
        <div><dt>di fila giuste</dt><dd>{v.streak}</dd></div>
        <div><dt>la tua bravura</dt><dd>{`${v.skill}%`}</dd><small className="faint">la carta mostra che cosa prevedi</small></div>
      </dl>
      <section>
        <span className="spread"><span className="label">Domani a mezzogiorno</span><small className="faint">tu contro l'Ufficio</small></span>
        {next.length ? <div className="sk-asks">{next.map((d) => <Tomorrow key={d.city} d={d} send={(g) => act("day", { city: d.city, ...g }).then((r) => r && sfx.sky("bene"))} map={() => go("carta")} />)}</div> : <p className="dim">Le previsioni per domani le hai già date tutte.</p>}
        {bets.length ? <ul className="sk-bets">{bets.map((d) => <li key={`${d.city}${d.at}`} className={d.done ? (d.done.mine > d.done.desk ? "ok" : "ko") : ""}><b>{d.city}</b><small className="faint">{d.local}</small><span className="sk-now"><Wx w={d.mine!.w} />{`${deg(d.mine!.t)}, ${WINDS[d.mine!.wind]}`}</span>{d.done ? <><span className="sk-now dim"><small>è andata così</small><Wx w={d.done.was.w} />{deg(d.done.was.t)}</span><span className="sk-vs"><b className="t-cyan">{`tu ${d.done.mine}`}</b><span className="t-amber">{`Ufficio ${d.done.desk}`}</span></span></> : <Left at={d.at} off={off} />}</li>)}</ul> : null}
      </section>
      <section>
        <span className="spread"><span className="label">Chi vuole sapere che tempo farà</span><small className="faint">{`in sospeso ${open.length} su ${JOBS_MAX}`}</small></span>
        {v.offers.length ? <div className="sk-asks">{v.offers.map((o) => <Ask key={o.id} o={o} full={open.length >= JOBS_MAX} send={(x) => act("answer", { id: o.id, v: x }).then((r) => r && sfx.sky("tasto"))} map={() => go("carta")} />)}</div> : <p className="dim">Nessuna richiesta, adesso. Ne arrivano di nuove ogni sei ore.</p>}
      </section>
      {open.length ? <section><span className="label">Risposte in sospeso</span><ul className="sk-bets">{open.map((j) => <li key={j.id}><b>{j.who}</b><small className="faint">{`${j.city}, ${j.local}`}</small><span>{j.ans}</span><Left at={j.at + j.hours * 3600_000} off={off} /></li>)}</ul></section> : null}
      {done.length ? <section><span className="label">Com'è andata</span><ul className="sk-bets">{done.map((j) => <li key={j.id} className={j.done!.right ? "ok" : "ko"}><b>{j.who}</b><small className="faint">{`${j.city}, ${j.local}`}</small><span>{`${j.ans} · era ${num(j.done!.was)}`}</span><span className={j.done!.pay ? "t-green" : "t-red"}>{j.done!.pay ? `+${fmtCr(j.done!.pay)}` : "niente"}</span><q>{j.done!.says}</q></li>)}</ul></section> : null}
    </>
  );
}
function Tomorrow({ d, send, map }: { d: DayRow; send: (g: { w: Weather; t: number; wind: number }) => unknown; map: () => void }) {
  const [w, setW] = useState<Weather | null>(null), [t, setT] = useState(d.desk.t), [k, setK] = useState<number | null>(null), [open, setOpen] = useState(false);
  return (
    <article className="rg-sheet">
      <span className="spread"><b>{d.city}</b><span className="sk-now dim"><small>l'Ufficio dice</small><Wx w={d.desk.w} />{`${deg(d.desk.t)}, ${WINDS[d.desk.wind]}`}</span></span>
      {open ? <>
        <Skies on={w} pick={setW} /><Degrees t={t} set={setT} />
        <span className="rg-pills"><small className="faint">Vento</small>{WINDS.map((x, i) => <button key={x} className={`btn small ${k === i ? "on" : ""}`} aria-pressed={k === i} onClick={() => (sfx.sky("tasto"), setK(i))}>{x}</button>)}</span>
        <span className="rg-pills"><button className="btn primary" disabled={w === null || k === null} onClick={() => send({ w: w!, t, wind: k! })}>Questa è la mia previsione</button><button className="btn small" onClick={map}>Guarda la carta</button></span>
      </> : <button className="btn" onClick={() => (sfx.sky("tasto"), setOpen(true))}>Fai la tua previsione</button>}
    </article>
  );
}
function Ask({ o, full, send, map }: { o: ClientRow; full: boolean; send: (x: number | Weather) => unknown; map: () => void }) {
  const a = ASKS[o.ask], [t, setT] = useState(12), [open, setOpen] = useState(false);
  return (
    <article className="rg-sheet">
      <span className="spread"><b>{o.who}</b><span className="t-amber">{`paga fino a ${fmtCr(o.pay)}`}</span></span>
      <button className="sk-who" onClick={() => openPerson(o.pid)}>{`${o.person}, ${o.city}`}</button>
      <p>{o.text}</p>
      <span className="spread"><b className="t-cyan">{a.label}</b><small className="faint">{`${o.city}, ${o.local}${o.hours > 1 ? `, per ${o.hours} ore` : ""}`}</small></span>
      {!open ? <span className="rg-pills"><button className="btn" disabled={full} onClick={() => (sfx.sky("tasto"), setOpen(true))}>Rispondi</button><button className="btn small" onClick={map}>Guarda la carta</button></span>
        : a.how === "sicurezza" ? <span className="sk-conf">{CONF.map((c) => <button key={c} className="btn small" title={SURE[c]} onClick={() => send(c)}><b>{`${c}%`}</b><small>{SURE[c]}</small></button>)}</span>
          : a.how === "gradi" ? <><Degrees t={t} set={setT} /><button className="btn primary" onClick={() => send(t)}>{`Saranno ${deg(t)}`}</button></> : <Skies on={null} pick={send} />}
    </article>
  );
}

// ------------------------------------------------------------------ l'almanacco
export function Almanac({ v, act, says }: P) {
  const [city, setCity] = useState(v.city), [days, setDays] = useState<7 | 30>(7), [at, setAt] = useState<number | null>(null), s = useAsk<Series>("series", { city, days }, [city, days]), y = v.saying;
  const when = (i: number) => new Date(s!.from + i * s!.step * 3600_000).toLocaleString(NUM_LOCALE, { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }), log = v.log, avg = (k: "mine" | "desk") => Math.round(log.reduce((n, x) => n + x[k], 0) / Math.max(1, log.length));
  const cities = [...new Set([v.city, v.roof.city, ...Object.values(v.records).map((r) => r!.city)])];
  return (
    <>
      <section>
        <span className="label">Il proverbio di oggi</span>
        <blockquote className="sk-say">{y.text}</blockquote>
        <p>{y.asks}</p>
        {y.said === null ? <span className="rg-pills">{BANDS.map((b, i) => <button key={b} className="btn" onClick={() => void act("saying", { band: i }).then((r) => r && sfx.sky(r.bad ? "male" : "bene"))}>{b}</button>)}</span>
          : <p className={y.said === y.was ? "t-green" : "dim"}>{`A ${v.roof.city}, negli ultimi sei mesi: ${y.pc}% delle volte, su ${y.n}. Avevi detto ${BANDS[y.said]}.`}</p>}
      </section>
      {says}
      <section>
        <span className="spread sk-pick"><span className="label">Il pennino</span><span className="rg-pills"><select aria-label="Città" value={city} onChange={(e) => setCity(e.target.value)}>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select>{([7, 30] as const).map((d) => <button key={d} className={`btn small ${days === d ? "on" : ""}`} onClick={() => (sfx.sky("tasto"), setDays(d))}>{`${d} giorni`}</button>)}</span></span>
        {s ? <>
          <Chart title="Temperatura" note="gradi" lines={[{ id: "t", label: "Temperatura", color: ME, values: s.rows.map((r) => Math.round(r.t)) }]} x={when} at={at} onAt={setAt} zero={false} />
          <Chart title="Pressione" note="hPa" lines={[{ id: "p", label: "Pressione", color: ME, values: s.rows.map((r) => Math.round(r.p)) }]} x={when} at={at} onAt={setAt} zero={false} />
          <Chart title="Pioggia" note="millimetri all'ora" bars lines={[{ id: "r", label: "Pioggia", color: ME, values: s.rows.map((r) => r.rain) }]} x={when} at={at} onAt={setAt} />
        </> : <p className="dim">Un attimo…</p>}
      </section>
      <section>
        <span className="label">I primati del pianeta</span>
        <div className="rg-tiles">{REC_IDS.map((k) => { const r = v.records[k]; return <div key={k}><small className="dim">{RECS[k].label}</small><b className="rg-big">{r ? `${r.v.toLocaleString(NUM_LOCALE, { maximumFractionDigits: 1 })} ${RECS[k].unit}` : "in attesa"}</b>{r ? <small className="faint">{`${r.city}, ${new Date(r.at).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short" })}`}</small> : null}</div>; })}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Tu e l'Ufficio</span>{log.length ? <small className="faint">{`in media ${avg("mine")} contro ${avg("desk")}`}</small> : null}</span>
        {log.length > 1 ? <Chart title="Punti di ogni previsione, su cento" lines={[{ id: "io", label: "Tu", color: ME, values: log.map((x) => x.mine) }, { id: "uff", label: "L'Ufficio", color: OTHER, values: log.map((x) => x.desk), dash: true }]} x={(i) => `${log[i]!.city}, ${new Date(log[i]!.at).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short" })}`} /> : <p className="dim">Dopo le prime previsioni qui si vede chi dei due ci prende di più.</p>}
      </section>
      <dl className="rg-tiles small">{([["previsioni vendute", "job"], ["giuste", "right"], ["giorni previsti", "day"], ["volte meglio dell'Ufficio", "beat"], ["temporali inseguiti", "chase"], ["palloni lanciati", "launch"], ["riparazioni", "fix"]] as const).map(([l, k]) => <div key={k}><dt>{l}</dt><dd>{v.book[k] ?? 0}</dd></div>)}</dl>
    </>
  );
}
