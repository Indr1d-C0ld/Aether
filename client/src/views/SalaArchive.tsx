// L'archivio della Sala: la ricerca di tutti, il quaderno delle mani, la valigetta con le dodici lezioni, le serie, i casi veri, i conti.
import { useMemo, useState } from "react";
import { FOLKS, LESSON_IDS, LESSONS, RANKS, REPS, SETS, SPOTS, WORDS, type Drill, type SpotKind } from "../../../shared/sala.ts";
import type { CaseCard } from "../../../shared/traffic.ts";
import { salaVol, setSalaVol, sfx } from "../audio.ts";
import { AX_H, AX_W, CK_H, CK_W, DK_H, DK_W, drawAxes, drawBars, drawCork, drawHours, drawJoint, drawMap, drawSign, drawTape, HR_H, HR_W, JM_H, JM_W, MP, SG_H, SG_W, TP_H, TP_W, worldXY } from "../sala-paper.ts";
import { CV_H, CV_W, drawCover, drawLesson, LS_H, LS_W } from "../sala-room.ts";
import { openPerson } from "./Crowd.tsx";
import { keyName, Sheet, TapeRow, type P } from "./SalaBits.tsx";
import { num, when } from "./TrafficBits.tsx";
import { Tiny, Until } from "./Travel.tsx";

const Cover = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={CV_W} h={CV_H} k={k} paint={drawCover} id={id} />;
export const CaseSheet = ({ c, fresh = false }: { c: CaseCard; fresh?: boolean }) => <article className="nu-case tf-case"><Cover id={c.id} k={1.6} /><div>{fresh ? <small className="t-amber">Una scheda per l'archivio</small> : null}<b className="nu-name">{c.title}</b><small className="dim">{c.years}</small><dl><dt>Che cosa si sa</dt><dd>{c.known}</dd><dt>Che cosa si crede</dt><dd>{c.thought}</dd><dt>Che cosa resta aperto</dt><dd>{c.never}</dd></dl><a href={c.url} target="_blank" rel="noreferrer noopener">La fonte</a></div></article>;

function Common({ v, act, off }: P) {
  const j = v.joint, [sel, setSel] = useState<string | null>(j.mine.guess), id = useMemo(() => JSON.stringify({ lines: j.lines, opts: j.opts, sel, answer: j.answer }), [j, sel]);
  const tap = (x: number, y: number) => { const q = j.opts.map((o) => { const [a, b] = worldXY(o.lat, o.lon); return { o, d: Math.hypot(a - x, b - y) }; }).sort((a, b) => a.d - b.d)[0]; if (q && q.d < 16) setSel(q.o.city), sfx.sala("tasto"); };
  return <section><span className="spread"><span className="label">La ricerca di tutti</span><small className="t-amber"><Until at={j.until} off={off} /></small></span><p>{j.what}</p><p className="dim">{`Una riga sola non dice niente. Con ${j.need} righe, tirate da città diverse, di solito si vede dove si incontrano. Ognuno ne aggiunge una dalla città in cui si trova.`}</p>
    <Sheet w={JM_W} h={JM_H} paint={drawJoint} id={id} label="La carta del mondo, con le righe di chi ascolta" tap={tap} min={520} /><progress className="rb-prog" max={j.need} value={Math.min(j.need, j.hands)} aria-label="Righe sulla carta" /><small className="dim">{j.hands === 1 ? "una riga sulla carta" : `${j.hands} righe sulla carta`}</small>
    {j.answer ? <div className="rg-sheet"><b>{`Era a ${j.answer}`}</b><p className="dim">{j.story}</p><small className={j.got ? "t-green" : "dim"}>{j.got ? "L'avevi detto." : j.mine.guess ? `Avevi scritto ${j.mine.guess}.` : "Stavolta non avevi scritto niente."}</small></div>
      : <><span className="rg-pills" role="group" aria-label="Da dove viene">{j.opts.map((o) => <button key={o.city} className={`btn small ${sel === o.city ? "on" : ""}`} aria-pressed={sel === o.city} onClick={() => (setSel(o.city), sfx.sala("tasto"))}>{o.city}</button>)}</span>
        <span className="rg-pills"><button className="btn primary" disabled={j.mine.bear} onClick={() => void act("jointbear").then((r) => r && sfx.sala("ago"))}>{j.mine.bear ? "La tua riga è sulla carta" : "Aggiungi la tua riga"}</button><button className="btn" disabled={!sel || sel === j.mine.guess} onClick={() => void act("jointguess", { city: sel }).then((r) => r && sfx.sala("scrivi"))}>{j.mine.guess && sel === j.mine.guess ? `Hai scritto ${sel}` : sel ? `Scrivi ${sel} sul foglietto` : "Scegli una città"}</button></span></>}
    <ul className="tf-chips">{j.lines.map((l) => <small key={`${l.city}${l.who}`} className={l.you ? "on" : ""}>{`${l.city}, ${l.who}`}</small>)}</ul></section>;
}
/** La figura di una lezione. */
function Fig({ d }: { d: Drill }) {
  const f = d.fig; if (f.kind === "segni") return <div className="ls-figs"><Tiny w={SG_W} h={SG_H} k={2} paint={drawSign} id={JSON.stringify([f.sample, 1])} label="Il campione" /><span>{f.opts.map((o, i) => <figure key={i}><Tiny w={SG_W} h={SG_H} k={1.6} paint={drawSign} id={JSON.stringify([o, 0])} /><figcaption>{d.opts[i]?.label}</figcaption></figure>)}</span></div>;
  if (f.kind === "mani") return <div className="ls-tapes"><Sheet w={TP_W} h={TP_H} paint={drawTape} id={JSON.stringify([f.sample, 1])} label="La riga da riconoscere" />{f.opts.map((o, i) => <span key={i}><small>{d.opts[i]?.label}</small><TapeRow t={o} label={d.opts[i]?.label ?? ""} /></span>)}</div>;
  if (f.kind === "rete") return <Sheet w={CK_W} h={CK_H} paint={drawCork} id={JSON.stringify({ st: Array.from({ length: f.n }, (_, i) => ({ id: `n${i}`, name: String.fromCharCode(65 + i), known: false })), heard: f.edges.map(([a, b]) => ({ a: `n${a}`, b: `n${b}` })), form: null, boss: null, sel: null })} label="Una rete" max={560} />;
  if (f.kind === "ore") return <Sheet w={HR_W} h={HR_H} paint={drawHours} id={JSON.stringify(f.marks)} label="Le ore delle chiamate" max={560} />;
  if (f.kind === "carta") return <><Sheet w={MP} h={MP} paint={drawMap} id={JSON.stringify({ spots: f.spots, bears: f.bears, sel: null, posts: f.bears.map((b, i) => ({ id: `b${i}`, x: b.x, y: b.y, done: true })), seed: "scuola" })} label="Tre direzioni e cinque posti" max={420} /><small className="dim">{f.spots.map((s) => SPOTS[s.id as SpotKind]).join(" · ")}</small></>;
  if (f.kind === "disco") return <Sheet w={DK_W} h={DK_H} paint={drawBars} id={JSON.stringify([f.bars, 0])} label="Quante volte torna ogni segno" max={520} />;
  if (f.kind === "assi") return <Sheet w={AX_W} h={AX_H} paint={drawAxes} id={JSON.stringify([f.need, null])} label="Di che cosa ha bisogno la rete" max={420} />;
  if (f.kind === "conti") return <ul className="ls-curve">{f.rows.map(([k, a, b]) => <li key={k}><span>{k}</span><small className="dim">{`${a} su ${b}`}</small></li>)}</ul>;
  return <p className="ls-quote">{f.text}</p>;
}
function Case12({ v, act, drill, endDrill }: P) {
  return <section><span className="spread"><span className="label">La valigetta</span><small className="dim">{`${v.lessons.length} su ${LESSON_IDS.length}`}</small></span><p className="dim">Dodici lezioni in una valigetta di latta. Ognuna ha tre domande, e non costa attenzione.</p>
    {drill ? <div className="tf-quiz"><span className="spread"><b>{LESSONS[drill.lesson].label}</b><small className="dim">{`${drill.n + 1} di ${drill.of}`}</small></span><p className="dim">{LESSONS[drill.lesson].text}</p><Fig d={drill} /><p className="tf-ask">{drill.q}</p><ul className="tf-opts">{drill.opts.map((o) => <li key={o.id}><button onClick={() => void act("reply", { value: o.id }).then((r) => r && sfx.sala(r.bad ? "male" : "bene"))}><b>{o.label}</b></button></li>)}</ul><button className="btn small" onClick={endDrill}>Chiudi la valigetta</button></div> : null}
    <ul className="nu-cases">{LESSON_IDS.map((l) => { const done = v.lessons.includes(l); return <li key={l}><button className={drill?.lesson === l ? "on" : ""} onClick={() => void act("drill", { id: l }).then((r) => r && sfx.sala("busta"))}><Tiny w={LS_W} h={LS_H} k={2} paint={drawLesson} id={`${l}|${done ? 1 : 0}`} /><b>{LESSONS[l].label}</b><small className={done ? "t-green" : "dim"}>{done ? "imparata" : "da fare"}</small></button></li>; })}</ul></section>;
}
function Hands({ v }: P) {
  const [all, setAll] = useState(false), l = all ? v.hands : v.hands.slice(0, 8); return <section><span className="spread"><span className="label">Il quaderno delle mani</span><small className="dim">{v.hands.length}</small></span>{v.hands.length ? <><p className="dim">Tutte battono lo stesso testo. Chi le conosce bene riconosce una persona prima del nome.</p><ul className="ls-book">{l.map((h) => <li key={h.pid || "bianca"} className={h.pid ? "" : "bare"}><span><b>{h.name ?? h.trade}</b><small className="dim">{h.pid ? `${h.name ? `${h.trade}, ` : ""}${h.city}` : ""}</small>{h.folk ? <small className="t-green">{FOLKS[h.folk].label}</small> : null}</span><TapeRow t={h.tape} label="La sua riga" />{h.pid ? <small className="faint">{h.n === 1 ? "sentita una volta" : `sentita ${h.n} volte`}{h.name ? <button className="linky" onClick={() => openPerson(h.pid)}>chi è</button> : null}</small> : null}</li>)}</ul>{v.hands.length > 8 ? <button className="btn small" onClick={() => setAll(!all)}>{all ? "Mostrane meno" : "Mostrale tutte"}</button> : null}</> : <p className="dim">È vuoto. Ogni mano riconosciuta resta qui, anche quando chi la muove cambia nome.</p>}</section>;
}
function Sets({ v, act }: P) {
  const [open, setOpen] = useState<string | null>(null), rows = SETS.map((s) => ({ s, n: s.need.filter((k) => v.keys.includes(k)).length, done: v.claimed.includes(s.id) })).sort((a, b) => Number(a.done) - Number(b.done) || b.n / b.s.need.length - a.n / a.s.need.length);
  return <section><span className="spread"><span className="label">Le serie</span><small className="dim">{`${v.claimed.length} su ${SETS.length}`}</small></span><ul className="sl-sets">{rows.map(({ s, n, done }) => <li key={s.id} className={done ? "done" : n === s.need.length ? "full" : ""}><button aria-expanded={open === s.id} onClick={() => (sfx.sala("busta"), setOpen(open === s.id ? null : s.id))}><span className="spread"><b>{s.label}</b><small className={n === s.need.length ? "t-green" : "dim"}>{`${n} su ${s.need.length}`}</small></span><progress className="rb-prog" max={s.need.length} value={n} aria-label={s.label} /><small className="dim">{s.note}</small></button>
    {open === s.id ? <ul className="sl-cells">{s.need.map((k) => { const on = v.keys.includes(k); return <li key={k} className={on ? "on" : ""}><span aria-hidden="true">{on ? "✓" : "·"}</span><span>{keyName(k)}</span></li>; })}</ul> : null}
    {done ? <small className="t-green">ritirata</small> : n === s.need.length ? <button className="btn small primary" onClick={() => void act("claim", { id: s.id }).then((r) => r && sfx.sala("serie"))}>Ritira il premio</button> : null}</li>)}</ul></section>;
}
function Self({ v, act, sel }: P) {
  const s = v.self!, [open, setOpen] = useState(sel === "io"); return !open ? <button className="ls-letter ls-anon" onClick={() => (setOpen(true), sfx.sala("busta"), s.fresh && void act("seen", { id: "io" }))}><b>Una busta senza francobollo</b><small>{when(s.at)}</small></button>
    : <article className="ls-self"><header><b>Rapporto</b><small>{when(s.at)}</small></header><ol>{s.lines.map((l, i) => <li key={i}><span>{l.text}</span><small>{WORDS[l.word].label}</small></li>)}</ol><p>{s.note}</p><button className="btn small" onClick={() => { setOpen(false); if (s.fresh) void act("seen", { id: "io" }); }}>Rimettila nella busta</button></article>;
}
const ROWS: [string, string][] = [["chiuse", "Pratiche chiuse"], ["grandi", "Pratiche grandi"], ["spilli", "Spilli giusti"], ["apparecchi", "Apparecchi scoperti"], ["boh", "Volte che hai scritto «non lo so»"], ["fila", "Di fila, con quattro stelle"]];
export function Archive(p: P) {
  const { v, says } = p, [open, setOpen] = useState<string | null>(null), [vol, setVol] = useState(salaVol()), c = v.arc.find((x) => x.id === open), next = RANKS[v.rank + 1], nr = REPS[v.repRank + 1];
  return (
    <>
      {says}{v.self ? <Self {...p} /> : null}
      <section className="rg-sheet"><b>{RANKS[v.rank]![1]}</b>{next ? <><progress className="rb-prog" max={next[0] - RANKS[v.rank]![0]} value={v.pts - RANKS[v.rank]![0]} aria-label="Verso il grado successivo" /><small className="dim">{`${next[0] - v.pts} punti a «${next[1]}»`}</small></> : <small className="t-green">Più in alto c'è solo il gatto.</small>}<small className="dim">{`La tua firma: «${REPS[v.repRank]![1]}»`}{nr ? ` · ${Math.max(0, nr[0] - v.rep)} punti a «${nr[1]}»` : ""}</small></section>
      <Common {...p} /><Case12 {...p} /><Hands {...p} /><Sets {...p} />
      {c ? <CaseSheet c={c} /> : null}
      <section><span className="spread"><span className="label">Casi veri</span><small className="dim">{`${v.arc.length} su ${v.arcAll}`}</small></span><p className="dim">Successi davvero, fuori da qui. Le schede arrivano lavorando.</p>{v.arc.length ? <ul className="nu-cases">{v.arc.map((x) => <li key={x.id}><button className={open === x.id ? "on" : ""} onClick={() => (sfx.sala("busta"), setOpen(open === x.id ? null : x.id))}><Cover id={x.id} /><b>{x.title}</b><small className="dim">{x.years}</small></button></li>)}</ul> : null}</section>
      <section><span className="label">I conti</span><dl className="rg-tiles small">{ROWS.map(([k, l]) => <div key={k}><dt>{l}</dt><dd>{num(v.book[k] ?? 0)}</dd></div>)}</dl></section>
      {v.log.length ? <section><span className="label">Il registro della Sala</span><ul className="ls-log">{v.log.slice(0, 14).map((l, i) => <li key={i}><small className="faint">{when(l.at)}</small><span>{l.text}</span></li>)}</ul></section> : null}
      <label className="tf-vol"><small className="dim">Volume della Sala</small><input type="range" min={0} max={100} value={Math.round(vol * 100)} onChange={(e) => { const n = Number(e.target.value) / 100; setSalaVol(n), setVol(n); }} onPointerUp={() => sfx.sala("mano", 5)} /></label>
    </>
  );
}
