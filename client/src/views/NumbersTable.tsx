// Il tavolo: i fogli messi vicini, le sette strade per capirli, gli appuntamenti che ne escono, e che cosa farne.
import { useEffect, useState } from "react";
import { FATES, FATE_IDS, OWNERS, SLIDE, WAYS, WAY_IDS, lessDigit, overlap, type NetCard, type Puzzle, type WayId } from "../../../shared/numbers.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { FaceImg } from "./Crowd.tsx";
import { Choose, dayName, Nothing, type P } from "./NumbersBits.tsx";
import { Paper } from "./NumbersFiles.tsx";
import { Until } from "./Travel.tsx";

export function Table(p: P) {
  const { v, says, sel } = p, n = v.nets.find((x) => x.id === sel); if (!n) return <>{says}<Nothing {...p} /></>;
  return (
    <>
      {says}
      {v.leads.length ? <Leads {...p} /> : null}
      <Choose {...p} note={(x) => (x.read ? (x.fate ? FATES[x.fate].label : "si legge: tocca a te") : x.sheets >= 3 ? "da capire" : null)} />
      {n.read ? <Read key={n.id} {...p} n={n} /> : n.sheets < 3 ? <section className="rg-sheet"><b>{n.name}</b><p className="dim">Servono almeno tre fogli per vedere che mano c'è dietro.</p><p className="t-amber">{n.sheets === 1 ? "Ne hai uno." : `Ne hai ${n.sheets}.`}</p></section> : <Work key={n.id} {...p} n={n} />}
    </>
  );
}
// ------------------------------------------------------------------ capire
function Work(p: P & { n: NetCard }) {
  const { n, act, v, off } = p, [z, setZ] = useState<Puzzle | null>(null), way = z?.way ?? null, open = (w: WayId) => { sfx.numbers("foglio"); void act("table", { net: n.id, way: w }).then((r) => r?.puzzle && setZ(r.puzzle)); };
  const go = (ans: unknown) => void act("solve", { net: n.id, ans }).then((r) => r && sfx.numbers(r.bad ? "male" : "chiave"));
  return (
    <>
      <section className="rg-sheet"><b>{n.name}</b><p className="dim">Un codice usato bene non si rompe. Ma chi lo usa è una persona, e le persone hanno fretta, sonno, abitudini.</p>{n.signs.map((s) => <p key={s} className="nu-vice">{s}</p>)}</section>
      <section><span className="label">Quale strada?</span><ul className="nu-ways">{WAY_IDS.map((w) => <li key={w}><button className={way === w ? "on" : ""} aria-pressed={way === w} onClick={() => open(w)}><b>{WAYS[w].label}</b><small className="dim">{WAYS[w].note}</small></button></li>)}</ul></section>
      {z ? <section className="nu-desk"><Play key={z.way} z={z} go={go} wait={Boolean(n.wait)} />{z.way === "blocco" && !z.page ? <div className="nu-pad"><p>La pagina non c'è. A volte salta fuori da una radio aperta sul banco, da una sede, da un posto dove è passato il robot, da una veglia nel furgone. Oppure c'è chi la vende.</p><button className="btn" disabled={v.credits < 900} onClick={() => void act("pad", { net: n.id }).then((r) => r && (sfx.numbers("foglio"), open("blocco")))}>{`Chiedi in giro, ${fmtCr(900)}`}</button></div> : null}{n.wait ? <small className="nu-wait">{"si riprova fra "}<Until at={n.wait} off={off} /></small> : null}</section> : null}
    </>
  );
}
function Play({ z, go, wait }: { z: Puzzle; go: (a: unknown) => void; wait: boolean }) {
  const ok = (a: unknown, dis = false, label = "Provo così") => <button className="btn primary" disabled={wait || dis} onClick={() => go(a)}>{label}</button>;
  switch (z.way) {
    case "riuso": return <Slide z={z} ok={ok} />;
    case "pigro": return <Count z={z} ok={ok} />;
    case "blocco": return z.page ? <Subtract z={z} ok={ok} /> : <p className="nu-row">{z.groups.join("  ")}</p>;
    case "traffico": return <Traffic z={z} ok={ok} />;
    case "libro": return <Books z={z} ok={ok} />;
    case "data": return <Dates z={z} ok={ok} />;
    case "scambio": return <Columns z={z} ok={ok} />;
  }
}
type Ok = (a: unknown, dis?: boolean, label?: string) => React.ReactNode;
type Of<W extends WayId> = { z: Extract<Puzzle, { way: W }>; ok: Ok };
function Slide({ z, ok }: Of<"riuso">) {
  const [o, setO] = useState(0), d = overlap(z.a, z.b, o), loud = d.filter((x) => x >= 4 && x <= 6).length;
  return <><p>Fai scorrere il secondo foglio sotto il primo. Dove la pagina è la stessa, le differenze si calmano: niente 4, niente 5, niente 6.</p><div className="nu-strip"><p>{[...z.a].map((c, i) => <span key={i} className={i >= o && i < o + z.b.length ? "" : "off"}>{c}</span>)}</p><p>{Array.from({ length: o }, (_, i) => <span key={`v${i}`} />)}{[...z.b].map((c, i) => <span key={i}>{c}</span>)}</p><p className="diff">{Array.from({ length: o }, (_, i) => <span key={`v${i}`} />)}{d.map((x, i) => <span key={i} className={x >= 4 && x <= 6 ? "hot" : ""}>{x}</span>)}</p></div>
    <input type="range" className="nu-range" min={0} max={SLIDE} value={o} aria-label="Di quanto è spostato il secondo foglio" onChange={(e) => (sfx.numbers("matita"), setO(+e.currentTarget.value))} /><span className="spread"><small>{`spostato di ${o}`}</small><small>{loud === 1 ? "una cifra stona" : `${loud} cifre stonano`}</small></span>{ok(o)}</>;
}
function Count({ z, ok }: Of<"pigro">) {
  const [k, setK] = useState<number | null>(null), all = z.rows.join(""), twins = [...all].filter((c, i) => i && c === all[i - 1]).length;
  return <><p>Duecento cifre scritte a mano. Tocca una cifra per vederla su tutto il foglio, e cerca quella che chi scrive preferisce.</p><div className="nu-grid" aria-hidden="true">{z.rows.map((r, i) => <p key={i}>{[...r].map((c, j) => <span key={j} className={k !== null && c === String(k) ? "hot" : ""}>{c}</span>)}</p>)}</div>
    <span className="rg-pills">{Array.from({ length: 10 }, (_, d) => <button key={d} className={`btn small ${k === d ? "on" : ""}`} aria-pressed={k === d} onClick={() => (sfx.numbers("matita"), setK(d))}>{d}</button>)}{k !== null ? <small>{`${all.split(String(k)).length - 1} volte`}</small> : null}</span><small>{twins === 0 ? "cifre doppie vicine: nessuna" : `cifre doppie vicine: ${twins}`}</small>{ok(k, k === null, "È questa la preferita")}</>;
}
function Subtract({ z, ok }: Of<"blocco">) {
  const n = z.groups.join(""), page = z.page!.replaceAll(" ", ""), [l, setL] = useState(""), at = l.length, put = (d: string) => { sfx.numbers("matita"), setL((x) => (x.length < 20 ? x + d : x)); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) put(e.key); else if (e.key === "Backspace") setL((x) => x.slice(0, -1)); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);
  const row = (s: string, c = "") => <p className={c}>{Array.from({ length: 20 }, (_, i) => <span key={i} className={i === at ? "hot" : ""}>{s[i] ?? "·"}</span>)}</p>;
  return <><p>Messaggio meno pagina, cifra per cifra, senza riporto: 3 meno 8 fa 5, perché si conta all'indietro passando dallo zero.</p><div className="nu-strip wide">{row(n)}{row(page)}{row(l, "diff")}</div><span className="nu-pad10">{Array.from({ length: 10 }, (_, d) => <button key={d} className="btn" disabled={at >= 20} onClick={() => put(String(d))}>{d}</button>)}</span><span className="rg-pills"><button className="btn small" disabled={!at} onClick={() => setL(l.slice(0, -1))}>Cancella</button>{at >= 5 ? <small>{[...l].filter((c, i) => Number(c) !== lessDigit(n[i]!, page[i]!)).length ? "C'è un inciampo, da qualche parte." : "Fin qui torna."}</small> : null}</span>{ok(l, at < 20)}</>;
}
function Traffic({ z, ok }: Of<"traffico">) {
  const [k, setK] = useState<number | null>(null), top = Math.max(...z.bars);
  return <><p>Quattordici giorni di messaggi contati, senza leggerne uno. Quale di questi fatti succede sempre il giorno dopo i picchi?</p><div className="nu-bars" role="img" aria-label={`Messaggi al giorno: ${z.bars.join(", ")}`}>{z.bars.map((b, i) => <span key={i} className={k !== null && z.events[k]!.days.includes(i) ? "hit" : ""}><i style={{ height: `${(b / top) * 100}%` }} /><small>{i + 1}</small></span>)}</div>
    <ul className="nu-opts">{z.events.map((e, i) => <li key={e.label}><button className={`btn ${k === i ? "on" : ""}`} aria-pressed={k === i} onClick={() => (sfx.numbers("matita"), setK(i))}><b>{e.label}</b><small>{`giorni ${e.days.map((d) => d + 1).join(", ")}`}</small></button></li>)}</ul>{ok(k, k === null)}</>;
}
function Books({ z, ok }: Of<"libro">) {
  const [k, setK] = useState<number | null>(null);
  return <><p>Ogni gruppo è pagina, riga, parola: tre cifre, poi una, poi una. In quale di questi libri ci stanno tutti?</p><p className="nu-row">{z.groups.map((g, i) => <span key={i}><b>{g.slice(0, 3)}</b>{` ${g[3]} ${g[4]}`}</span>)}</p><ul className="nu-opts">{z.books.map((b, i) => <li key={b.label}><button className={`btn ${k === i ? "on" : ""}`} aria-pressed={k === i} onClick={() => (sfx.numbers("foglio"), setK(i))}><b>{b.label}</b><small>{`${b.pages} pagine, ${b.lines} righe, ${b.words} parole per riga`}</small></button></li>)}</ul>{ok(k, k === null, "È questo il libro")}</>;
}
function Dates({ z, ok }: Of<"data">) {
  const [k, setK] = useState<string | null>(null), day = (s: string) => Math.floor(Date.parse(`${s}T00:00:00Z`) / 86400_000);
  return <><p>Lo stesso saluto, in tre giorni diversi. Ogni volta è spostato in avanti di qualche cifra: quante, lo dice la data.</p><table className="nu-last"><tbody>{z.rows.map((r) => <tr key={r.date}><td>{dayName(day(r.date), true)}</td><td>{r.plain}</td><td aria-hidden="true">→</td><td><b>{r.sent}</b></td></tr>)}</tbody></table><ul className="nu-opts">{z.opts.map((o) => <li key={o.id}><button className={`btn ${k === o.id ? "on" : ""}`} aria-pressed={k === o.id} onClick={() => (sfx.numbers("matita"), setK(o.id))}><b>{o.label}</b></button></li>)}</ul><small>Oltre il 9 si ricomincia da zero: conta solo l'ultima cifra dello spostamento.</small>{ok(k, !k)}</>;
}
function Columns({ z, ok }: Of<"scambio">) {
  const [o, setO] = useState(z.cols.map((_, i) => i)), [k, setK] = useState<number | null>(null), tap = (i: number) => { sfx.numbers("foglio"); if (k === null) setK(i); else { const l = [...o]; [l[k], l[i]] = [l[i]!, l[k]!]; setO(l), setK(null); } };
  return <><p>Le lettere sono giuste, le colonne no. Tocca due colonne per scambiarle, finché a righe non si leggono tre nomi di città, attaccati.</p><div className="nu-cols">{o.map((c, i) => <button key={c} className={k === i ? "on" : ""} aria-label={`Colonna ${i + 1}: ${z.cols[c]}`} onClick={() => tap(i)}>{[...z.cols[c]!].map((x, j) => <span key={j}>{x}</span>)}</button>)}</div><p className="nu-row">{[0, 1, 2, 3].map((r) => o.map((c) => z.cols[c]![r]).join("")).join("")}</p>{ok(o)}</>;
}
// ------------------------------------------------------------------ quello che si legge, e che cosa farne
function Read(p: P & { n: NetCard }) {
  const { n, act, v, ctx } = p, [sure, setSure] = useState<string | null>(null), l = v.sheets.filter((s) => s.net === n.id && s.text), r = n.listener;
  return (
    <>
      <section className="rg-sheet"><span className="spread"><b>{n.owner ? OWNERS[n.owner].label : ""}</b><small className="faint">{n.name}</small></span><p className="dim">{n.owner ? OWNERS[n.owner].note : ""}</p>
        {r ? <button className="nu-who" onClick={() => ctx.go("people")}><FaceImg face={{ id: r.id, sex: r.face as "f" | "m" }} /><span><b>{r.name}</b><small className="dim">{`${r.trade}, ${r.city}`}</small><small className="faint">è chi ascolta, dall'altra parte</small></span></button> : null}</section>
      {n.fate ? <section className="rg-sheet"><b>{FATES[n.fate].label}</b><p className="dim">{FATES[n.fate].note}</p></section> : (
        <section><span className="label">E adesso?</span><ul className="nu-ways">{FATE_IDS.map((f) => <li key={f}><button className={sure === f ? "on" : ""} aria-pressed={sure === f} onClick={() => (sfx.numbers("tasto"), setSure(sure === f ? null : f))}><b>{FATES[f].label}</b><small className="dim">{FATES[f].note}</small></button>{sure === f ? <button className="btn primary" onClick={() => void act("fate", { net: n.id, pick: f }).then((x) => x && sfx.numbers("timbro"))}>Sì. Non si torna indietro</button> : null}</li>)}</ul></section>)}
      <section><span className="label">I messaggi</span>{l.length ? <ul className="nu-sheets">{l.map((s) => <Paper key={s.id} s={s} />)}</ul> : <p className="faint">I prossimi fogli di questa rete si leggeranno da soli.</p>}</section>
    </>
  );
}
function Leads({ v, act, off }: P) {
  return (
    <section><span className="label">Da verificare di persona</span><ul className="nu-leads">{v.leads.map((l) => { const here = v.ears[0]?.city === l.city && !v.aboard; return <li key={l.id} className="rg-sheet"><span className="spread"><b>{l.kind === "incontro" ? "Un incontro" : "Una consegna"}</b><small className="t-cyan">{l.city}</small></span><p className="nu-text">{l.text}</p>
      {l.sent ? <small className="dim">{"ci sta andando qualcuno del Circolo: risposta fra "}<Until at={l.sent} off={off} /></small> : <span className="rg-pills"><button className="btn primary" disabled={!here} onClick={() => void act("go", { id: l.id }).then((r) => r && sfx.numbers("trovato"))}>{here ? "Vai a vedere" : `Bisogna essere a ${l.city}`}</button>{l.kind === "consegna" ? <button className="btn" disabled={v.credits < 60} onClick={() => void act("send", { id: l.id }).then((r) => r && sfx.numbers("tasto"))}>{`Manda qualcuno, ${fmtCr(60)}`}</button> : null}<small className="faint">{"vale ancora per "}<Until at={l.until} off={off} /></small></span>}</li>; })}</ul></section>
  );
}
