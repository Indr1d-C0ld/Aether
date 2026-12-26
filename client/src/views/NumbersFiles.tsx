// Le schede delle reti e il calendario: quattro particolari da riconoscere, poi i giorni, le ore e le frequenze da indovinare.
import { useState } from "react";
import { FORMATS, HOPS, LANGS, RULES, TOOLS, VICES, VOICES, type NetCard, type Sheet } from "../../../shared/numbers.ts";
import { sfx } from "../audio.ts";
import { playTune, sayDigit } from "../numbers-voice.ts";
import { Until } from "./Travel.tsx";
import { about, Choose, dayName, Groups, khz, Nothing, Postcard, Rare, turnAt, utcNow, type P } from "./NumbersBits.tsx";

const STATE = { "in onda": "t-green", "solo vuoti": "t-amber", muta: "faint" } as const;
export function Files(p: P) {
  const { v, says, sel, pick } = p, n = v.nets.find((x) => x.id === sel); if (!n) return <>{says}<Nothing {...p} /></>;
  const l = v.sheets.filter((s) => s.net === n.id);
  return (
    <>
      {says}
      <section className="nu-file rg-sheet"><Postcard n={n} k={2} />
        <div>
          <span className="spread"><b className="nu-name">{n.name}</b><Rare n={n} /></span>
          <small className="dim">{n.name === n.code ? about(n) : `${n.code} · ${about(n)}`}</small>
          <small className={STATE[n.state]}>{n.state === "in onda" ? "in onda" : n.state === "solo vuoti" ? "trasmette soltanto zeri" : "non si sente più"}</small>
          {n.named ? <small className="faint">{`nome dato da ${n.named}`}</small> : null}
          <dl className="nu-known"><div><dt>fogli</dt><dd>{n.sheets}</dd></div><div><dt>giorni</dt><dd>{n.rule ? RULES[n.rule].label : "da capire"}</dd></div><div><dt>frequenze</dt><dd>{n.hop ? HOPS[n.hop] : "da capire"}</dd></div><div><dt>da dove</dt><dd>{n.city ?? "da trovare"}</dd></div></dl>
          <span className="rg-pills"><button className="btn" onClick={() => p.go("calendario", n.id)}>Calendario</button><button className="btn" onClick={() => p.go("carta", n.id)}>Cartina</button><button className="btn" onClick={() => p.go("tavolo", n.id)}>Al tavolo</button></span>
        </div>
      </section>
      {n.ask ? <Quiz key={n.id} {...p} n={n} /> : null}
      {n.canName ? <Baptize key={`n${n.id}`} {...p} n={n} /> : null}
      {n.voice && n.lang && n.tool ? <section className="rg-sheet"><span className="spread"><b>{VOICES[n.voice].label}</b><small className="dim">{LANGS[n.lang].label}</small></span><p className="dim">{VOICES[n.voice].note}</p><span className="rg-pills"><button className="btn small" onClick={() => playTune(n.tool!, n.seed)}>Riascolta la sigla</button><button className="btn small" onClick={() => [0, 1, 2, 3, 4].forEach((i) => window.setTimeout(() => sayDigit((n.seed >> (i * 3)) % 10, n.lang!, n.voice!, 1, 0.42), i * 460))}>Riascolta la voce</button></span></section> : null}
      {n.vices.length ? <section><span className="label">Quello che è scappato al microfono</span><ul className="nu-vices">{n.vices.map((k) => <li key={k}><b>{VICES[k].label}</b><small className="dim">{VICES[k].geo}</small></li>)}</ul></section> : null}
      <section><span className="label">I fogli</span>{l.length ? <ul className="nu-sheets">{l.map((s) => <Paper key={s.id} s={s} />)}</ul> : <p className="faint">I fogli più vecchi sono finiti in cantina. La scheda ricorda tutto quello che conta.</p>}</section>
      <section><span className="label">{v.nets.length === 1 ? "Una rete nel cassetto" : `${v.nets.length} reti nel cassetto`}</span>
        <ul className="nu-wall">{v.nets.map((x) => <li key={x.id}><button className={x.id === n.id ? "on" : ""} aria-pressed={x.id === n.id} onClick={() => (sfx.numbers("foglio"), pick(x.id), p.hush(), document.querySelector(".main")?.scrollTo(0, 0))}><Postcard n={x} /><b>{x.name}</b><Rare n={x} />{x.read ? <small className="t-green">si legge</small> : x.city ? <small className="t-cyan">{x.city}</small> : null}</button></li>)}</ul></section>
    </>
  );
}
export const Paper = ({ s }: { s: Sheet }) => (
  <li className="nu-paper"><span className="spread"><b>{`${dayName(s.day)}, ${turnAt(s.turn)}`}</b><small>{khz(s.khz)}</small></span><small className="nu-sub">{s.auto ? `registrata da ${s.city}` : `copiata da ${s.city}`}</small><Groups s={s} />
    <small className="nu-sub">{s.empty ? "tutti zeri: oggi non avevano niente da dire" : s.holes ? (s.holes === 1 ? "manca una cifra" : `mancano ${s.holes} cifre`) : "senza un buco"}</small>{s.text ? <p className="nu-text">{s.text}</p> : null}</li>
);
/** La scheda: quattro particolari, ognuno fra quattro. */
function Quiz({ n, act, off }: P & { n: NetCard }) {
  const a = n.ask!, [q, setQ] = useState<Record<string, string>>({}), rows = [["tool", "Si apre con", a.tool.map((k) => [k, TOOLS[k]])], ["voice", "Chi legge", a.voice.map((k) => [k, VOICES[k].label])], ["lang", "La lingua", a.lang.map((k) => [k, LANGS[k].label])], ["format", "Come va avanti", a.format.map((k) => [k, FORMATS[k].label])]] as [string, string, [string, string][]][];
  return (
    <section className="rg-sheet nu-quiz"><b>La scheda da compilare</b><p className="dim">Che cosa hai sentito? Se non ricordi, la prossima trasmissione ripete tutto.</p>
      {rows.map(([k, label, l]) => <fieldset key={k}><legend>{label}</legend><span className="rg-pills">{l.map(([id, t]) => <button key={id} className={`btn small ${q[k] === id ? "on" : ""}`} aria-pressed={q[k] === id} title={k === "voice" ? VOICES[id as keyof typeof VOICES].note : k === "format" ? FORMATS[id as keyof typeof FORMATS].note : undefined} onClick={() => (sfx.numbers("tasto"), setQ({ ...q, [k]: id }))}>{t}</button>)}</span></fieldset>)}
      <button className="btn primary" disabled={Object.keys(q).length < 4 || Boolean(n.wait)} onClick={() => void act("file", { net: n.id, ...q }).then((r) => r && sfx.numbers(r.bad ? "male" : "timbro"))}>Timbra la scheda</button>{n.wait ? <small className="t-amber">{"si riprova fra "}<Until at={n.wait} off={off} /></small> : null}
    </section>
  );
}
function Baptize({ n, act }: P & { n: NetCard }) {
  const [t, setT] = useState("");
  return <section className="rg-sheet"><b>Nessuno le ha ancora dato un nome</b><p className="dim">Quello che scrivi finisce nei quaderni di tutti gli ascoltatori, e resta.</p><span className="rg-pills"><input className="ob-name" value={t} maxLength={24} aria-label="Il nome della stazione" placeholder={n.name} onChange={(e) => setT(e.currentTarget.value)} /><button className="btn primary" disabled={t.trim().length < 3} onClick={() => void act("name", { net: n.id, name: t }).then((r) => r && sfx.numbers("timbro"))}>Chiamala così</button></span></section>;
}

// ------------------------------------------------------------------ il calendario
const BACK = 13, FWD = 7;
export function Planner(p: P) {
  const { v, act, says, off, sel } = p, n = v.nets.find((x) => x.id === sel), [at, setAt] = useState<{ day: number; hour: number; t: number } | null>(null), [f, setF] = useState(""); if (!n) return <>{says}<Nothing {...p} /></>;
  const u = utcNow(off), marks = v.marks.filter((m) => m.net === n.id), days = Array.from({ length: BACK + FWD + 1 }, (_, i) => u.day - BACK + i), freqs = [...new Set(marks.map((m) => m.khz))].sort((a, b) => a - b), books = v.books.filter((b) => b.net === n.id), last = [...marks].sort((a, b) => b.day - a.day || b.turn - a.turn).slice(0, 14);
  const cell = (d: number, h: number) => { const l = marks.filter((m) => m.day === d && Math.floor(m.turn / 3) === h), b = books.find((x) => x.day === d && Math.floor(x.turn / 3) === h), past = d < u.day || (d === u.day && h < Math.floor(u.turn / 3)), on = at?.day === d && at.hour === h; return <td key={h} className={`${l.some((m) => m.by === "io") ? "me" : l.length ? "club" : ""} ${b ? "book" : ""} ${on ? "on" : ""}`}>{past ? <span title={l.length ? `${dayName(d)}, ${turnAt(l[0]!.turn)}, ${khz(l[0]!.khz)}` : undefined}>{l.length ? (l.some((m) => m.by === "io") ? "●" : "○") : ""}</span> : <button aria-label={`${dayName(d, true)}, ore ${h}`} onClick={() => (sfx.numbers("tasto"), setAt({ day: d, hour: h, t: at?.t ?? 0 }))}>{b ? "▣" : "·"}</button>}</td>; };
  return (
    <>
      {says}
      <Choose {...p} note={(x) => (x.ruleOpts.length || x.hopOpts.length ? "una regola da scegliere" : null)} />
      <section><span className="spread"><b className="nu-name">{n.name}</b><small className="dim">{n.daysHeard === 1 ? "un giorno segnato" : `${n.daysHeard} giorni segnati`}</small></span>
        <dl className="nu-known"><div><dt>giorni</dt><dd>{n.rule ? RULES[n.rule].label : "da capire"}</dd></div><div><dt>frequenze</dt><dd>{n.hop ? HOPS[n.hop] : "da capire"}</dd></div><div><dt>appuntamenti azzeccati</dt><dd>{n.right}</dd></div></dl>
        <div className="nu-cal" tabIndex={0} role="group" aria-label="Due settimane indietro e una avanti, ora per ora"><table><thead><tr><th scope="col">ora universale</th>{Array.from({ length: 24 }, (_, h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{days.map((d) => <tr key={d} className={d === u.day ? "today" : d > u.day ? "next" : ""}><th scope="row">{dayName(d)}</th>{Array.from({ length: 24 }, (_, h) => cell(d, h))}</tr>)}</tbody></table></div>
        <p className="faint nu-key"><span>● sentita da te</span><span>○ segnata dal Circolo</span><span>▣ registratore pronto</span></p>
      </section>
      <Rule key={`r${n.id}`} {...p} n={n} what="rule" /><Rule key={`h${n.id}`} {...p} n={n} what="hop" />
      {n.filed && !n.rule && !n.ruleOpts.length ? <p className="faint">Con quattro giorni segnati si può provare a dire la regola. Il Circolo ne aggiunge qualcuno ogni giorno.</p> : null}
      {n.format === "ronzio" ? <p className="dim">Questa non ha appuntamenti: ronza sempre, e ogni tanto smette.</p> : (
        <section className="rg-sheet"><span className="spread"><b>Prenota una registrazione</b><small className="dim">{`${v.books.length} su ${v.bookMax}`}</small></span>
          <p className="dim">Scegli una casella nei prossimi giorni, poi il minuto e la frequenza. Se è giusto, il nastro la trova. Tre appuntamenti azzeccati dicono la regola da soli.</p>
          {at ? <><span className="rg-pills"><b>{dayName(at.day, true)}</b>{[0, 1, 2].map((t) => <button key={t} className={`btn small ${at.t === t ? "on" : ""}`} aria-pressed={at.t === t} onClick={() => (sfx.numbers("tasto"), setAt({ ...at, t }))}>{turnAt(at.hour * 3 + t)}</button>)}</span>
            <span className="rg-pills">{freqs.slice(0, 12).map((k) => <button key={k} className={`btn small ${f === String(k) ? "on" : ""}`} onClick={() => (sfx.numbers("tasto"), setF(String(k)))}>{khz(k)}</button>)}<input className="ob-name nu-khz" inputMode="numeric" value={f} maxLength={5} placeholder="kHz" aria-label="La frequenza, in kHz" onChange={(e) => setF(e.currentTarget.value.replace(/\D/g, ""))} /></span>
            <button className="btn primary" disabled={!f || v.books.length >= v.bookMax} onClick={() => void act("book", { net: n.id, day: at.day, turn: at.hour * 3 + at.t, khz: +f }).then((r) => r && (sfx.numbers("nastro"), setAt(null)))}>{`Registra da ${v.ear}`}</button></> : <p className="faint">Nessuna casella scelta.</p>}
          {v.books.length ? <ul className="ob-rows">{v.books.map((b) => <li key={b.id}><span className="ob-when"><b className="t-amber">{turnAt(b.turn)}</b></span><span className="ob-who"><b>{v.nets.find((x) => x.id === b.net)?.name ?? ""}</b><small className="dim">{`${dayName(b.day)} · ${khz(b.khz)} · ${b.city}`}</small></span><button className="btn small" onClick={() => void act("unbook", { id: b.id })}>Togli</button></li>)}</ul> : null}
        </section>)}
      {last.length ? <section><span className="label">Le ultime, con la frequenza</span><table className="nu-last"><tbody>{last.map((m, i) => <tr key={i}><td>{dayName(m.day)}</td><td>{turnAt(m.turn)}</td><td>{khz(m.khz)}</td><td className="faint">{m.by === "io" ? "tu" : "il Circolo"}</td></tr>)}</tbody></table></section> : null}
    </>
  );
}
function Rule({ n, act, what, off }: P & { n: NetCard; what: "rule" | "hop" }) {
  const l = what === "rule" ? n.ruleOpts.map((k) => [k, RULES[k].label] as const) : n.hopOpts.map((k) => [k, HOPS[k]] as const); if (!l.length) return null;
  return <section className="rg-sheet"><b>{what === "rule" ? "In quali giorni trasmette?" : "Come sceglie la frequenza?"}</b><p className="dim">{what === "rule" ? "Guarda le righe piene e quelle vuote: una sola di queste regole le spiega tutte." : "Confronta le frequenze qui sotto con il giorno e con l'ora."}</p><span className="rg-pills">{l.map(([k, t]) => <button key={k} className="btn" disabled={Boolean(n.wait)} onClick={() => void act(what, { net: n.id, pick: k }).then((r) => r && sfx.numbers(r.bad ? "male" : "bene"))}>{t}</button>)}</span>{n.wait ? <small className="t-amber">{"si riprova fra "}<Until at={n.wait} off={off} /></small> : null}</section>;
}
