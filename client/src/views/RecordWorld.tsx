// Il registro: le scommesse con sé, le domande a occhio, il bollettino della settimana, il Reticolo e gli altri.
import { useState } from "react";
import { DUEL_IDS, DUEL_LEVELS, DUEL_ON, DUELS_MAX, duelGoal, MARKS, METRICS, METRIC_IDS, type Bulletin, type DuelLevel, type GuessView, type LedgerView, type MetricId, type Versus, type WorldView } from "../../../shared/ledger.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { useAsk, type P } from "./Record.tsx";
import { Chart, dayText, ME, OTHER, THIRD, unitOf } from "./RecordCharts.tsx";
import { Left } from "./BenchBits.tsx";
import { fmtN } from "./Travel.tsx";
import { RAW } from "../i18n.ts";

// ------------------------------------------------------------------ contro di me
export function Bets({ v, act, says }: P) {
  const [m, setM] = useState<MetricId>("punti"), off = v.now - Date.now();
  const busy = v.duels.filter((d) => d.done !== "persa").length >= DUELS_MAX, taken = v.duels.some((d) => d.m === m && d.until > v.now) || v.paused.includes(m), av = v.averages[m] ?? 0;
  return (
    <>
      {says}
      <section>
        <span className="spread"><span className="label">A occhio</span><small className="faint">{v.guessRun.n ? `${v.guessRun.n === 1 ? "una risposta" : `${v.guessRun.n} risposte`}, precisione ${Math.round((100 * v.guessRun.sum) / (3 * v.guessRun.n))}%` : "tre domande al giorno"}</small></span>
        <div className="rg-guess">{v.guesses.map((g, i) => <Guess key={`${v.day}:${i}`} g={g} say={(n) => act("guess", { i, n }).then((r) => { const k = r?.view.guesses[i]?.done?.mark; if (k) sfx.ledger(k === "spaccato" ? "vinta" : k === "lontano" ? "male" : "bene"); })} />)}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Le scommesse aperte</span><small className="faint">{`vinte ${v.duelsWon} · perse ${v.duelsLost}`}</small></span>
        {v.duels.length ? <ul className="rg-duels">{v.duels.map((d) => { const k = Math.min(100, (100 * d.have) / d.goal); return (
          <li key={d.id} className={d.done ?? ""}>
            <span className="spread"><b>{METRICS[d.m].label}</b><span className="faint">{DUEL_LEVELS[d.level]!.label}</span></span>
            <span className="rg-bar" role="img" aria-label={`${Math.round(k)}%`}><i style={{ width: `${Math.max(1, k)}%`, background: d.done === "persa" ? "#6a7390" : ME }} /></span>
            <span className="spread"><span>{`${unitOf(d.have, METRICS[d.m].unit)} su ${unitOf(d.goal, METRICS[d.m].unit)}`}</span>{d.done === "vinta" ? <button className="btn small primary" onClick={() => void act("claim", { id: d.id }).then((r) => r && sfx.ledger("vinta"))}>{`Riscuoti ${fmtCr(d.pay)}`}</button> : d.done === "persa" ? <span className="dim">persa, per stavolta</span> : <span className="dim"><span>restano</span> <Left at={d.until} off={off} /></span>}</span>
          </li>
        ); })}</ul> : <p className="dim">Nessuna. Scegli una misura: l'avversario è la tua settimana media, e ti conosce bene.</p>}
      </section>
      <section>
        <span className="label">Una scommessa nuova</span>
        <div className="rg-pills" role="group" aria-label="Su che cosa">{DUEL_IDS.map((k) => <button key={k} className={`btn small ${m === k ? "on" : ""}`} aria-pressed={m === k} onClick={() => (sfx.ledger("tasto"), setM(k))}>{METRICS[k].label}</button>)}</div>
        <p className="dim">{av > (DUEL_ON[m] ?? 0) ? `La tua settimana media: ${unitOf(av, METRICS[m].unit)}.` : "Non c'è ancora abbastanza passato: si parte da un minimo."}</p>
        <div className="rg-levels">{([0, 1, 2] as DuelLevel[]).map((l) => <button key={l} className="btn" disabled={busy || taken} onClick={() => void act("duel", { m, level: l }).then((r) => r && sfx.ledger("vite"))}><b>{`${unitOf(duelGoal(m, av, l), METRICS[m].unit)} in sette giorni`}</b><small>{`${DUEL_LEVELS[l]!.label}: ${fmtCr(DUEL_LEVELS[l]!.pay)} e ${DUEL_LEVELS[l]!.fame} fama`}</small></button>)}</div>
        {taken ? <p className="faint">Su questa misura la settimana è già impegnata.</p> : busy ? <p className="faint">Tre scommesse alla volta bastano.</p> : null}
      </section>
    </>
  );
}
function Guess({ g, say }: { g: GuessView; say: (n: number) => Promise<void> }) {
  const [n, setN] = useState(Math.round(g.max / 2)), d = g.done, pc = (x: number) => `${Math.min(100, (100 * x) / g.max)}%`;
  return (
    <article className={d ? "done" : ""}>
      <b>{g.q}</b>
      {d ? <><span className="rg-rule"><i className="said" style={{ left: pc(d.said) }} title="La tua risposta" /><i className="was" style={{ left: pc(d.was) }} title="Il numero vero" /></span><span className="spread"><span className={`chip ${MARKS[d.mark].tone}`}>{MARKS[d.mark].label}</span><span><span className="dim">era</span> <b>{unitOf(d.was, g.unit)}</b>{d.said === d.was ? null : <span className="faint">{`, hai detto ${unitOf(d.said, g.unit)}`}</span>}</span></span></>
        : <><b className="rg-big">{unitOf(n, g.unit)}</b><input type="range" min={0} max={g.max} step={1} value={n} aria-label={g.q} onChange={(e) => setN(Number(e.target.value))} /><span className="spread"><small className="faint">{`da 0 a ${fmtN(g.max)}`}</small><button className="btn small" onClick={() => void say(n)}>Dico questo</button></span></>}
    </article>
  );
}

// ------------------------------------------------------------------ il bollettino
export function Sheets({ v, act, says }: P) {
  const [w, setW] = useState<number | null>(null), b = v.bulletins.find((x) => x.w === w) ?? null;
  const open = (x: Bulletin) => { sfx.ledger("stampa"), setW(x.w); if (!x.read) void act("read", { w: x.w }); };
  if (!v.bulletins.length) return <>{says}<p className="dim">Il primo bollettino esce lunedì: una pagina sulla tua settimana, scritta da chi legge i pennini. Intanto si raccolgono i numeri.</p><Paper b={draft(v)} live /></>;
  return (
    <>
      {says}
      <div className="rg-pills" role="group" aria-label="Le settimane"><button className={`btn small ${b ? "" : "on"}`} onClick={() => (sfx.ledger("tasto"), setW(null))}>Questa settimana</button>{v.bulletins.map((x) => <button key={x.w} className={`btn small ${w === x.w ? "on" : ""}`} onClick={() => open(x)}>{`${dayText(x.from)} – ${dayText(x.from + 6)}`}{x.read ? null : <span className="chip violet">nuovo</span>}</button>)}</div>
      <Paper b={b ?? draft(v)} live={!b} />
    </>
  );
}
/** La settimana in corso: numeri veri, parole in bozza. */
const draft = (v: LedgerView): Bulletin => ({ w: 0, from: v.day - 6, m: v.week, p: Object.keys(v.before).length ? v.before : null, title: v.styleNow.title, days: [], lines: [], read: true });
const ROWS: MetricId[] = ["punti", "minuti", "xp", "ops", "contratti", "file", "calore", "entrate", "uscite", "gente", "viaggi", "banco"];
const DOW = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
function Paper({ b, live }: { b: Bulletin; live: boolean }) {
  const top = Math.max(1, ...b.days), rows = [...ROWS, ...METRIC_IDS.filter((m) => !ROWS.includes(m) && m !== "fama" && m !== "saldo")].filter((m) => b.m[m] || b.p?.[m]);
  return (
    <article className="rg-paper">
      <header><span>Il bollettino</span><span>{live ? "ultimi sette giorni, in bozza" : `${dayText(b.from)} – ${dayText(b.from + 6)}`}</span></header>
      <h3>{b.title}</h3>
      {b.days.length ? <div className="rg-week" role="img" aria-label="L'attività giorno per giorno">{b.days.map((n, i) => <span key={i}><b>{n || ""}</b><i style={{ height: `${Math.round((70 * n) / top)}px` }} /><small>{DOW[i]}</small></span>)}</div> : null}
      {b.lines.map((l, i) => <p key={i}>{l}</p>)}
      {rows.length ? <table><thead><tr><th>Misura</th><th>Settimana</th><th>La settimana prima</th></tr></thead><tbody>{rows.map((m) => <tr key={m}><td>{METRICS[m].label}</td><td>{unitOf(b.m[m] ?? 0, METRICS[m].unit)}</td><td>{b.p ? unitOf(b.p[m] ?? 0, METRICS[m].unit) : "—"}</td></tr>)}</tbody></table> : <p>Per adesso, carta bianca.</p>}
    </article>
  );
}

// ------------------------------------------------------------------ il Reticolo e gli altri
const PLACES: Record<Versus["places"][number]["id"], [string, string]> = { xp: ["Esperienza", ""], crediti: ["Crediti", "CR"], fama: ["Fama", ""], ombra: ["Punti d'ombra", ""] };
export function TheWorld({ v, says }: P) {
  const [foe, setFoe] = useState<string | null>(null), [at, setAt] = useState<number | null>(null);
  const w = useAsk<WorldView>("world", {}, [v.now]), s = useAsk<Versus>("versus", { id: foe }, [foe, v.now]);
  const d = w?.days ?? [], x = (i: number) => dayText(d[i]!.d), share = d.map((q) => (q.red + q.blue ? Math.round((100 * q.red) / (q.red + q.blue)) : null)), rival = s?.rivals.find((q) => q.id === foe), n = w?.now;
  return (
    <>
      {says}
      <section>
        <span className="label">Tu e gli altri</span>
        {s ? <>
          <div className="rg-places">{s.places.map((p) => <article key={p.id}><span className="faint">{PLACES[p.id][0]}</span><b className="rg-big">{`${p.pos}°`}</b><small className="dim">{`su ${p.of}`}</small><span>{unitOf(p.mine, PLACES[p.id][1])}</span><small className="faint">{`a metà classifica: ${unitOf(p.median, PLACES[p.id][1])}`}</small></article>)}</div>
          <label className="rg-field"><span className="faint">Contro chi</span><select value={foe ?? ""} onChange={(e) => (sfx.ledger("tasto"), setFoe(e.target.value || null))}><option value="">Solo la media</option>{s.rivals.map((r) => <option key={r.id} value={r.id} {...RAW}>{r.handle}</option>)}</select></label>
          {s.race ? <Chart title="Esperienza guadagnata in trenta giorni" lines={[{ id: "me", label: "Tu", color: ME, values: s.race.me }, ...(rival ? [{ id: "foe", label: rival.handle, color: OTHER, values: s.race.them }] : []), { id: "mid", label: "Metà classifica", color: THIRD, values: s.race.mid, dash: true }]} x={(i) => dayText(s.race!.from + i)} h={180} /> : null}
        </> : <p className="dim">Un attimo…</p>}
      </section>
      {w && n ? (
        <section>
          <span className="label">Il Reticolo, giorno per giorno</span>
          <dl className="rg-tiles"><div><dt>connessioni di tutti, oggi</dt><dd>{fmtN(n.ops)}</dd></div><div><dt>fiducia nella Guardia</dt><dd>{`${n.trust}%`}</dd></div><div><dt>indice della Borsa</dt><dd>{fmtN(n.index)}</dd></div><div><dt>in cella, al massimo</dt><dd>{fmtN(n.jail)}</dd></div></dl>
          {d.length > 1 ? <>
            <Chart title="Guerra: quota dei rossi" lines={[{ id: "r", label: "Rossi", color: THIRD, values: share }]} x={x} unit="%" at={at} onAt={setAt} h={120} zero={false} />
            <Chart title="Fiducia nella Guardia" lines={[{ id: "t", label: "Fiducia", color: ME, values: d.map((q) => q.trust) }]} x={x} unit="%" at={at} onAt={setAt} h={120} />
            <Chart title="Indice della Borsa" note="cento è il prezzo di partenza" lines={[{ id: "i", label: "Indice", color: ME, values: d.map((q) => q.index) }]} x={x} at={at} onAt={setAt} h={120} zero={false} />
            <Chart title="Connessioni di tutti" lines={[{ id: "o", label: "Connessioni", color: ME, values: d.map((q) => q.ops) }]} x={x} bars at={at} onAt={setAt} h={120} />
          </> : <Chart title="Fiducia nella Guardia, ora per ora" lines={[{ id: "t", label: "Fiducia", color: ME, values: w.hours.map((q) => q.trust) }]} x={(i) => `${new Date(w.hours[i]!.h * 3600_000).getHours()}:00`} unit="%" />}
        </section>
      ) : null}
    </>
  );
}
