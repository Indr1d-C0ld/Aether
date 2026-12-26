// L'archivio: il bollettino del Circolo, le buste dei casi veri, i conti e il diario.
import { useState } from "react";
import { RANKS, type CaseCard } from "../../../shared/numbers.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { CASE_IDS, drawCase, NA_H, NA_W } from "../numbers-card.ts";
import { khz, type P } from "./NumbersBits.tsx";
import { Tiny } from "./Travel.tsx";

export const CaseSheet = ({ c, fresh = false }: { c: CaseCard; fresh?: boolean }) => (
  <section className="nu-case"><Tiny w={NA_W} h={NA_H} k={2} paint={drawCase} id={`${c.id}|1`} /><div>{fresh ? <small className="nu-new">una busta nuova, nello schedario</small> : null}<span className="spread"><b>{c.title}</b><small>{c.years}</small></span>
    <dl><dt>Che cosa si sa</dt><dd>{c.known}</dd><dt>Che cosa si crede</dt><dd>{c.thought}</dd><dt>Che cosa resta aperto</dt><dd>{c.never}</dd></dl><a href={c.url} target="_blank" rel="noreferrer noopener">La fonte</a></div></section>
);
export function Archive({ v, says }: P) {
  const [on, setOn] = useState<string | null>(null), c = v.cases.find((x) => x.id === on), next = RANKS[v.rank + 1], b = v.bulletin;
  return (
    <>
      {says}
      <section className="nu-bull"><span className="spread"><b>Il bollettino del Circolo</b><small>{`numero ${(b.week - 2900).toLocaleString(NUM_LOCALE)}`}</small></span>{b.lines.map((l, i) => <p key={i}>{l}</p>)}</section>
      <section className="rg-sheet"><span className="spread"><b>{RANKS[v.rank]![1]}</b><small className="dim">{next ? `${v.pts} punti su ${next[0]}` : v.pts === 1 ? "un punto" : `${v.pts} punti`}</small></span>{next ? <progress className="rb-prog" max={next[0]} value={v.pts} /> : null}
        <dl className="rg-tiles small">{Object.entries(v.book).map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n.toLocaleString(NUM_LOCALE)}</dd></div>)}</dl></section>
      <section><span className="spread"><span className="label">I casi veri</span><small className="dim">{`${v.cases.length} buste su ${v.casesAll}`}</small></span><p className="dim">Qui il gioco si ferma. Queste cose sono successe, e dove non si sa si dice che non si sa.</p>
        {c ? <CaseSheet c={c} /> : null}
        <ul className="nu-cases">{CASE_IDS.map((id) => { const x = v.cases.find((q) => q.id === id); return <li key={id}><button disabled={!x} className={on === id ? "on" : ""} aria-pressed={on === id} onClick={() => (sfx.numbers("foglio"), setOn(on === id ? null : id))}><Tiny w={NA_W} h={NA_H} k={1} paint={drawCase} id={`${id}|${x ? 1 : 0}`} /><small className={x ? "" : "faint"}>{x ? x.title : "busta chiusa"}</small></button></li>; })}</ul></section>
      <section><span className="label">Le otto di Orbite</span><p className="dim">Leggono da prima di tutte le altre. I loro foglietti si copiano da Orbite.</p><ul className="nu-eight">{v.known.map((k) => <li key={k.label} className={k.on ? "on" : ""}><b>{k.label}</b><small className="dim">{khz(k.khz)}</small>{k.on ? <small className="t-green">in onda</small> : null}</li>)}</ul></section>
      {v.log.length ? <section><span className="label">Il quaderno</span><ul className="ob-log">{v.log.map((l, i) => <li key={i}><small className="faint">{new Date(l.at).toLocaleString(NUM_LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small><span>{l.text}</span></li>)}</ul></section> : null}
    </>
  );
}
