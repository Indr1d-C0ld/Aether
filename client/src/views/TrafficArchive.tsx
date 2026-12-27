// L'archivio: i casi veri, con che cosa si sa e che cosa no, e i conti di chi guarda in su.
import { useRef, useState } from "react";
import { RANKS, REPS, type CaseCard } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { CV_H, CV_W, drawCover } from "../traffic-room.ts";
import { num, when, type P } from "./TrafficBits.tsx";
import { Tiny } from "./Travel.tsx";

const Cover = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={CV_W} h={CV_H} k={k} paint={drawCover} id={`${id}|1`} />;
/** Un caso vero. Quello che si sa, quello che si crede, quello che resta aperto. */
export const CaseSheet = ({ c, fresh = false }: { c: CaseCard; fresh?: boolean }) => <article className="nu-case tf-case"><Cover id={c.id} k={1.6} /><div>{fresh ? <small className="t-amber">Una scheda per l'archivio</small> : null}<b className="nu-name">{c.title}</b><small className="dim">{c.years}</small><dl><dt>Che cosa si sa</dt><dd>{c.known}</dd><dt>Che cosa si crede</dt><dd>{c.thought}</dd><dt>Che cosa resta aperto</dt><dd>{c.never}</dd></dl><a href={c.url} target="_blank" rel="noreferrer noopener">La fonte</a></div></article>;
const ROWS: [string, string][] = [["macchine", "Macchine nel quaderno"], ["pezzi", "Pezzi di messaggio presi"], ["riconosciuti", "Riconosciute alla finestra"], ["fila", "Di fila, senza sbagliare"], ["stormi", "Stormi scambiati per altro"], ["dritti", "Timbri giusti di fila"]];
const TWINE = ["#c83a2a", "#3a6aa8", "#3a8a5a", "#8a4a9a", "#c8842a", "#2a8a9a", "#7a5a3a", "#b04a78", "#4a5a78"];
function Bottom({ v, act }: P) {
  const d = v.drawer!, [open, setOpen] = useState(false), [two, setTwo] = useState<string[]>([]), box = useRef<HTMLElement>(null), tap = (id: string) => (sfx.traffic("foglio"), setTwo((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l.slice(-1), id])));
  if (!open) return <button className="tf-knob" onClick={() => (sfx.traffic("tasto"), setOpen(true))}><i aria-hidden="true" /><span>Il cassetto in fondo</span></button>;
  return <section className="tf-bottom" ref={box}><b>Il cassetto in fondo</b><p className="dim">Non ricordavi che lo scaffale ne avesse uno.</p>
    {d.calling ? <div className="tf-three"><p>Sono le tre passate. Nello schermo non c'è nessuno, e la lancetta si è fermata su casa tua.</p><span className="rg-pills">{([["taci", "Resta in silenzio"], ["nome", "Di' il tuo nome"], ["falso", "Dinne uno falso"], ["conta", "Conta"]] as const).map(([k, l]) => <button key={k} className="btn" onClick={() => void act("reply", { k })}>{l}</button>)}</span></div> : null}
    {d.last ? <div className="tf-three"><p>{d.last.ask}</p><span className="rg-pills">{d.last.o.map(([k, l]) => <button key={k} className="btn" onClick={() => void act("reply", { k })}>{l}</button>)}</span></div> : null}
    <small className="faint">Foglietti con la tua calligrafia. Alcune cose le hai sentite davvero.</small>
    <ul className="tf-slips">{d.slips.map((s) => <li key={s.id} className={two.includes(s.id) ? "on" : ""} style={s.tie ? { borderTopColor: TWINE[s.tie - 1] } : undefined}><button aria-pressed={two.includes(s.id)} onClick={() => tap(s.id)}><small>{when(s.at)}</small><span>{s.text}</span>{s.tie ? <small>legato</small> : null}</button></li>)}{d.notes.map((n) => <li key={`n${n.tie}`} className="note" style={{ borderTopColor: TWINE[n.tie - 1] ?? "#4a4a4a" }}>{n.text ? <span className={n.pen ? "struck" : ""}>{n.text}</span> : null}{n.pen ? <em className="pen">{n.pen}</em> : null}</li>)}</ul>
    <button className="btn" disabled={two.length < 2} onClick={() => void act("tie", { x: two[0], y: two[1] }).then((r) => { sfx.traffic(!r || r.bad ? "perso" : "spillo"), setTwo([]); })}>{two.length < 2 ? "Scegline due" : "Legali con lo spago"}</button></section>;
}
export function Archive(p: P) {
  const { v, says } = p;
  const [open, setOpen] = useState<string | null>(null), c = v.arc.find((x) => x.id === open), next = RANKS[v.rank + 1], nextRep = REPS[v.repRank + 1];
  return (
    <>
      {says}
      <section className="rg-sheet"><b>{RANKS[v.rank]![1]}</b>{next ? <><progress className="rb-prog" max={next[0] - RANKS[v.rank]![0]} value={v.pts - RANKS[v.rank]![0]} aria-label="Verso il grado successivo" /><small className="dim">{`${next[0] - v.pts} punti a «${next[1]}»`}</small></> : <small className="t-green">Oltre non c'è altro, se non il cielo.</small>}<small className="dim">{`Fra gli appassionati: «${REPS[v.repRank]![1]}»`}{nextRep ? ` · ${Math.max(0, nextRep[0] - v.rep)} punti a «${nextRep[1]}»` : ""}</small></section>
      <dl className="rg-tiles small">{ROWS.map(([k, l]) => <div key={k}><dt>{l}</dt><dd>{num(v.book[k] ?? 0)}</dd></div>)}</dl>
      {c ? <CaseSheet c={c} /> : null}
      <section><span className="spread"><span className="label">Casi veri</span><small className="dim">{`${v.arc.length} su ${v.arcAll}`}</small></span><p className="dim">Successi davvero, fuori da qui. Le schede arrivano indagando.</p>
        {v.arc.length ? <ul className="nu-cases">{v.arc.map((x) => <li key={x.id}><button className={open === x.id ? "on" : ""} onClick={() => (sfx.traffic("foglio"), setOpen(open === x.id ? null : x.id))}><Cover id={x.id} /><b>{x.title}</b><small className="dim">{x.years}</small></button></li>)}</ul> : null}</section>
      {v.drawer ? <Bottom {...p} /> : null}
    </>
  );
}
