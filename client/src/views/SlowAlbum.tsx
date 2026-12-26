// L'album con le serie e la mostra della settimana, e le persone che rispondono.
import { useState } from "react";
import { SETS, TOPICS, TOPIC_IDS, PAL_LEVELS, GOOD, score, topicOf, type TopicId } from "../../../shared/slow.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { Empty, fromOf, keyName, Marks, TakePic, tell, type P } from "./SlowBits.tsx";
import { Reply } from "./SlowSend.tsx";
import { Left } from "./BenchBits.tsx";

export function Album(p: P) {
  const { v, act, says, go, off } = p, l = v.takes.filter((t) => t.fixed), [f, setF] = useState<TopicId | "tutte" | "filo">("tutte"), [open, setOpen] = useState<string | null>(null), has = new Set(v.keys), topics = TOPIC_IDS.filter((t) => l.some((x) => topicOf(x.shot.s) === t)), shown = l.filter((t) => f === "tutte" || (f === "filo" ? t.keep : topicOf(t.shot.s) === f)), sh = v.show, mine = sh.mine ? v.takes.find((t) => t.id === sh.mine!.take) : null, fit = l.filter((t) => topicOf(t.shot.s) === sh.topic && score(t.lines) >= GOOD);
  const rows = SETS.map((s) => ({ s, n: s.need.filter((k) => has.has(k)).length, done: v.claimed.includes(s.id) })).sort((a, b) => Number(b.n === b.s.need.length && !b.done) - Number(a.n === a.s.need.length && !a.done) || Number(a.done) - Number(b.done) || b.n / b.s.need.length - a.n / a.s.need.length);
  return (
    <>
      {says}
      <section className="rg-sheet sl-show"><span className="spread"><b>{`La mostra della settimana: «${sh.title}»`}</b><small className="dim">{"si chiude fra "}<Left at={sh.until} off={off} /></small></span><p className="dim">{`Un corridoio, dieci cornici, un argomento: ${TOPICS[sh.topic]}. Ognuno porta un'immagine sola.`}</p>
        {mine ? <div className="sl-hung"><TakePic t={mine} k={0.75} /><span><b>{`Per ora sei al posto ${sh.mine!.place}`}</b><small className="dim">{`${sh.mine!.pts} punti. Si decide lunedì.`}</small></span></div> : fit.length ? <button className="btn primary" onClick={() => go("tavolo", fit[0]!.id)}>{fit.length === 1 ? "Hai un'immagine adatta: guardala" : `Hai ${fit.length} immagini adatte: guardale`}</button> : <small className="t-amber">{`Serve un'immagine sull'argomento, con almeno ${GOOD} su cento.`}</small>}
        {sh.last ? <small className="faint">{`La volta scorsa, «${sh.last.title}»: posto ${sh.last.place}.`}</small> : null}</section>
      <section><span className="spread"><span className="label">Le serie</span><small className="dim">{`${v.claimed.length} su ${SETS.length}`}</small></span>
        <ul className="sl-sets">{rows.map(({ s, n, done }) => <li key={s.id} className={done ? "done" : n === s.need.length ? "full" : ""}><button aria-expanded={open === s.id} onClick={() => (sfx.slow("foglio"), setOpen(open === s.id ? null : s.id))}><span className="spread"><b>{s.label}</b><small className={n === s.need.length ? "t-green" : "dim"}>{`${n} su ${s.need.length}`}</small></span><progress className="rb-prog" max={s.need.length} value={n} aria-label={s.label} /><small className="dim">{s.note}</small></button>
          {open === s.id ? <ul className="sl-cells">{s.need.map((k) => <li key={k} className={has.has(k) ? "on" : ""}><span aria-hidden="true">{has.has(k) ? "✓" : "·"}</span>{keyName(k)}</li>)}</ul> : null}
          {done ? <small className="t-green">attestato ritirato</small> : n === s.need.length ? <button className="btn primary" onClick={() => void act("claim", { id: s.id }).then((r) => r && sfx.slow("serie"))}>{`Ritira l'attestato (${fmtCr(260 + s.need.length * 45)})`}</button> : null}</li>)}</ul></section>
      <section><span className="spread"><span className="label">Tutte le immagini</span><small className="dim">{l.length === 1 ? "una" : l.length}</small></span>
        {l.length ? <><span className="rg-pills"><button className={`btn small ${f === "tutte" ? "on" : ""}`} aria-pressed={f === "tutte"} onClick={() => setF("tutte")}>Tutte</button><button className={`btn small ${f === "filo" ? "on" : ""}`} aria-pressed={f === "filo"} onClick={() => setF("filo")}>Appese al filo</button>{topics.map((t) => <button key={t} className={`btn small ${f === t ? "on" : ""}`} aria-pressed={f === t} onClick={() => setF(t)}>{TOPICS[t]}</button>)}</span>
          <ul className="sl-strip">{shown.map((t) => <li key={t.id}><button onClick={() => go("tavolo", t.id)}><TakePic t={t} /><span><b>{fromOf(v, t)}</b><small className="dim">{tell(t)}</small><Marks t={t} /></span></button></li>)}</ul></> : <p className="dim">Le immagini raddrizzate finiscono qui, e riempiono le serie da sole.</p>}</section>
    </>
  );
}

export function Pals({ v, says, go }: P) {
  if (!v.pals.length && !v.echoes.length) return <>{says}<Empty go={go} title="Le caselle sono vuote" text="Chi risponde alle tue immagini finisce qui, con quello che gli piace. Si comincia trasmettendo qualcosa." /></>;
  return (
    <>
      {says}
      <section><span className="spread"><span className="label">Chi ti conosce</span><small className="dim">{v.pals.length === 1 ? "una persona" : `${v.pals.length} persone`}</small></span>
        <ul className="sl-pals">{v.pals.map((q) => { const next = PAL_LEVELS[q.level + 1]; return <li key={q.id}><button className="nu-who" onClick={() => openPerson(q.id)}><FaceImg face={{ id: q.id, sex: q.face as "f" | "m" }} /><span><b>{q.name}</b><small className="dim">{`${q.trade}, ${q.city}`}</small><small className="t-amber">{PAL_LEVELS[q.level]![1]}</small></span></button>{next ? <progress className="rb-prog" max={next[0]} value={q.pts} aria-label="Quanto vi conoscete" /> : null}<q>{q.says}</q><small className="faint">{`Tue: ${q.sent}. Sue: ${q.got}.`}</small>{q.likes.length ? <small className="dim">{`Gli piacciono: ${q.likes.map((t) => TOPICS[t]).join(", ")}.`}</small> : <small className="faint">Che cosa gli piace, ancora non si sa.</small>}</li>; })}</ul></section>
      {v.echoes.length ? <section><span className="label">Le risposte</span><ul className="sl-echoes">{v.echoes.map((e) => <Reply key={e.id} e={e} />)}</ul></section> : null}
    </>
  );
}
