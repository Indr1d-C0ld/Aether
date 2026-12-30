// Le indagini: i fascicoli sui mezzi che non tornano, e i fogli su quello che la gente vede di notte.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { CAUSES, CAUSE_IDS, LAMPS, TELLS, TELL_IDS, TESTS, TEST_IDS, type CauseId, type Sight } from "../../../shared/lamps.ts";
import { FATES, FATE_IDS, modelById, READS, VERDICTS, VERDICT_IDS, type Dossier, type Proof, type Pt, type ReadId, type VerdictId } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { CH_H, CH_W, drawProof, drawTrack, drawTwin, offPaper, proofFit, TR_H, TR_W } from "../traffic-chart.ts";
import { drawLampFace, TH_H, TH_W } from "../traffic-sky.ts";
import { num, Pills, useBusy, when, type P } from "./TrafficBits.tsx";
import { openPerson } from "../doors.ts";
import { Live, Tiny, Until } from "./Bits.tsx";
import { glide } from "../hooks.ts";

type Quiz = { id: string; read: ReadId; proof: Proof };
let last: "mezzi" | "luci" = "mezzi";
export function Cases(p: P) {
  const { v, act, says, sel, pick } = p, [quiz, setQuiz] = useState<Quiz | null>(null), light = Boolean(sel && v.sights.some((s) => s.id === sel)), [part, setPart] = useState<"mezzi" | "luci">(light ? "luci" : last), x = v.cases.find((c) => c.id === sel) ?? null, y = v.sights.find((s) => s.id === sel) ?? null, fresh = v.sights.filter((s) => !s.verdict).length;
  const show = (id: string | null) => (pick(id), setQuiz(null), p.hush(), sfx.traffic("foglio"), document.querySelector(".main")?.scrollTo({ top: 0, behavior: glide() }));
  return (
    <>
      <Pills all={[["mezzi", `Fascicoli · ${v.cases.length}`], ["luci", `Luci nel cielo · ${fresh}`]]} on={part} pick={(t) => ((last = t), setPart(t), show(null))} label="Che cosa si indaga" />
      {says}
      {part === "luci" ? (y ? <Light {...p} s={y} back={() => show(null)} /> : <Lights {...p} show={show} />) : x ? <File {...p} x={x} quiz={quiz?.id === x.id ? quiz : null} ask={async (r) => { const q = await act("ask", { id: x.id, read: r }); sfx.traffic("foglio"); setQuiz(q?.quiz ?? null); }} drop={() => setQuiz(null)} back={() => show(null)} /> : <>
        {v.cases.length ? <ul className="nu-cases tf-files">{v.cases.map((c) => <li key={c.id}><button onClick={() => show(c.id)}><Tiny w={TR_W} h={TR_H} k={1.3} paint={drawTrack} id={JSON.stringify(c.trail)} label="La traccia" /><b>{c.kind === "macchia" ? "La macchia" : c.name || c.code || "Senza nome"}</b>{c.verdict ? <small className={c.right === null ? "dim" : c.verdict === c.right ? "t-green" : "t-amber"}>{VERDICTS[c.verdict].label}</small> : <small className="t-amber">manca il timbro</small>}</button></li>)}</ul> : <section className="rg-sheet"><b>Nessun fascicolo sul tavolo</b><p className="dim">Si aprono dallo schermo, su un segnale che racconta una cosa e ne fa un'altra. Quasi sempre è uno strumento rotto. Quasi.</p><button className="btn primary" onClick={() => p.go("schermo")}>Vai allo schermo</button></section>}
        {v.meet ? <section className="rg-sheet"><b>Chi vola dove</b><p className="dim">{v.meet.ready ? `${v.meet.a} e ${v.meet.b} si incontrano a ${v.meet.town}, tre notti di fila. In Borsa non lo sa ancora nessuno.` : `L'aereo di ${v.meet.a} va spesso nello stesso posto, questa settimana. ${v.meet.seen} ${v.meet.seen === 1 ? "indizio" : "indizi"} su tre: servono altri aerei d'affari agganciati fino alla meta.`}</p>{v.meet.used ? <small className="dim">Notizia già usata.</small> : v.meet.ready ? <span className="rg-pills"><button className="btn" onClick={() => void act("deal", { how: "usa" }).then((r) => r && sfx.traffic("timbro"))}>Usala in Borsa</button><button className="btn" onClick={() => void act("deal", { how: "vendi" }).then((r) => r && sfx.traffic("timbro"))}>{`Vendila · ${fmtCr(420)}`}</button></span> : null}</section> : null}</>}
    </>
  );
}
const ASK: Record<ReadId, string> = { giro: "Che forma ha il giro?", registro: "Il foglio e il cielo vanno d'accordo?", gemello: "Lo stesso codice, in due posti. Può essere una macchina sola?", ritardo: "Ogni tetto ha misurato una distanza. Tocca il punto da cui è partito il segnale.", eco: "Nel punto che dichiara, il radar vede qualcosa?", vento: "Chi racconta un vento diverso dagli altri?", macchia: "Tocca il centro della macchia.", disegno: "Che cosa sta disegnando?" };
function File({ v, act, x, quiz, ask, drop, back, off }: P & { x: Dossier; quiz: Quiz | null; ask: (r: ReadId) => Promise<void>; drop: () => void; back: () => void }) {
  const wait = useBusy(x.wait, off), n = Object.keys(x.reads).length, need = Math.min(2, x.can.length), [seal, setSeal] = useState<VerdictId | null>(null);
  return (
    <section className="tf-file">
      <div className="spread"><button className="btn small" onClick={back}>← Tutti i fascicoli</button><small className="dim">{`${x.city}, ${when(x.at)}`}</small></div>
      <div className="tf-top"><Tiny w={TR_W} h={TR_H} k={1.8} paint={drawTrack} id={JSON.stringify(x.trail)} label="La traccia" /><span><b className="nu-name">{x.kind === "macchia" ? "La macchia" : x.name || x.code || "Un'eco senza voce"}</b>{x.code ? <small className="dim">{`codice ${x.code.toUpperCase()}`}</small> : null}{x.verdict ? <b className={x.right === null ? "dim" : x.verdict === x.right ? "t-green" : "t-amber"}>{VERDICTS[x.verdict].label}</b> : <small className="t-amber">{"Da chiudere entro "}<Until at={x.until} off={off} /></small>}</span></div>
      {x.says ? <p className="nu-vice">{x.says}</p> : null}
      {quiz ? <Question key={quiz.read} quiz={quiz} v={v} send={(a) => act("answer", a).then((r) => { if (r) sfx.traffic(r.bad ? "male" : "bene"), drop(); })} drop={drop} /> : <>
        {x.can.length ? <ul className="tf-reads">{x.can.map((r) => { const got = x.reads[r]; return <li key={r} className={got ? "got" : ""}><span><b>{READS[r].label}</b><small className={got ? "" : "dim"}>{got ?? READS[r].note}</small></span>{!got && !x.verdict ? <button className="btn small" disabled={wait} onClick={() => void ask(r)}>Guarda</button> : null}</li>; })}</ul> : null}
        {wait && !x.verdict ? <small className="dim">{"Le carte sono in disordine: fra "}<Until at={x.wait} off={off} /></small> : null}
        {!x.verdict && x.kind === "mezzo" ? <div className="rg-sheet"><b>Il timbro</b>{n < need ? <p className="dim">{`Servono almeno ${need === 1 ? "una lettura" : "due letture"}, prima di decidere.`}</p> : <><ul className="tf-opts">{VERDICT_IDS.map((k) => <li key={k}><button className={seal === k ? "on" : ""} aria-pressed={seal === k} onClick={() => (setSeal(k), sfx.traffic("tasto"))}><b>{VERDICTS[k].label}</b><small className="dim">{VERDICTS[k].note}</small></button></li>)}</ul><button className="btn primary" disabled={!seal} onClick={() => void act("verdict", { id: x.id, v: seal }).then((r) => r && sfx.traffic(r.bad ? "male" : "timbro"))}>Timbra</button><small className="faint">Gridare al falso davanti a un guasto costa fiducia.</small></>}</div> : null}
        {x.verdict && x.verdict === x.right && !x.fate && x.verdict !== "regolare" ? <div className="rg-sheet"><b>E adesso?</b><ul className="tf-opts">{FATE_IDS.map((k) => <li key={k}><button onClick={() => void act("fate", { id: x.id, f: k }).then((r) => r && sfx.traffic("busta"))}><b>{FATES[k].label}</b><small className="dim">{FATES[k].note}</small></button></li>)}</ul></div> : null}
        {x.fate ? <small className="dim">{FATES[x.fate].label}</small> : null}
        <button className="btn small" onClick={() => void act("close", { id: x.id }).then((r) => r && back())}>Butta il fascicolo</button></>}
    </section>
  );
}
function Question({ quiz, v, send, drop }: { quiz: Quiz; v: P["v"]; send: (a: Record<string, unknown>) => void; drop: () => void }) {
  const { proof: q, read } = quiz, [mark, setMark] = useState<Pt | null>(null), [pick, setPick] = useState<string | null>(null), fit = useMemo(() => proofFit(q), [q]), box = useRef<HTMLDivElement>(null), point = q.k === "ritardo" || q.k === "macchia", town = (c: string) => v.towns.find((t) => t.city === c) ?? { city: c, lat: 0, lon: 0 }, busy = useRef(false); useEffect(() => { box.current?.scrollIntoView({ block: "nearest" }); }, []);
  const tap = (e: PointerEvent<HTMLDivElement>) => { if (!point) return; const r = e.currentTarget.getBoundingClientRect(); setMark(offPaper(fit, ((e.clientX - r.left) / r.width) * CH_W, ((e.clientY - r.top) / r.height) * CH_H)), sfx.traffic("spillo"); }, nudge = (x: number, y: number) => setMark((m) => { const o = m ?? offPaper(fit, CH_W / 2, CH_H / 2); return [o[0] + (x * 5) / fit.k, o[1] + (y * 5) / fit.k]; }), go = (a: Record<string, unknown>) => { if (busy.current) return; busy.current = true, send(a); };
  return (
    <div className="tf-quiz" ref={box}><b>{ASK[read]}</b>
      {q.k === "registro" ? <div className="tf-two"><dl className="nu-paper"><dt>Sul registro</dt><dd>{modelById.get(q.paper.model)!.name}</dd><dd>{`costruito nel ${q.paper.year}`}</dd><dd>{`fino a ${num(q.paper.kmh)} km/h, e a ${num(q.paper.top)} m`}</dd><dd>{q.paper.owner}</dd></dl><dl className="nu-paper"><dt>In cielo</dt><dd>{q.saw.model ? modelById.get(q.saw.model)!.name : "la forma non l'ha vista nessuno"}</dd><dd>{`va a ${num(q.saw.kmh)} km/h`}</dd><dd>{`dice di essere a ${num(q.saw.alt)} m`}</dd></dl></div>
        : <div className="tf-paper" onPointerDown={tap}><Live w={CH_W} h={CH_H} label={ASK[read]} draw={(g, t) => (q.k === "gemello" ? drawTwin(g, { ...town(q.a.city), name: q.a.city }, { ...town(q.b.city), name: q.b.city }, t) : drawProof(g, q, { mark, pick }, t))} /></div>}
      {q.k === "gemello" ? <p>{`Sentito a ${q.a.city}. Poi a ${q.b.city}, ${num(q.km)} km più in là, dopo ${q.mins < 90 ? `${q.mins} minuti` : `${Math.floor(q.mins / 60)} ore e ${q.mins % 60} minuti`}.`}</p> : null}
      {q.k === "ritardo" ? <ul className="tf-dist">{q.roofs.map((r, i) => <li key={i}><i style={{ background: ["#c83a2a", "#3a6aa8", "#3a8a5a", "#8a4a9a", "#c8842a", "#2a8a9a"][i % 6] }} /><span>{r.name}</span><b>{`${r.km} km`}</b></li>)}</ul> : null}
      {point ? <span className="rg-pills">{([["←", -1, 0, "a ovest"], ["↑", 0, 1, "a nord"], ["↓", 0, -1, "a sud"], ["→", 1, 0, "a est"]] as const).map(([c, x, y, l]) => <button key={c} className="btn small" aria-label={`Sposta il segno ${l}`} onClick={() => nudge(x, y)}>{c}</button>)}<button className="btn primary" disabled={!mark} onClick={() => mark && go({ x: mark[0], y: mark[1] })}>È partito da qui</button></span>
        : q.k === "vento" ? <><div className="tf-opts2">{q.rows.map((r, i) => <button key={r.bid} className={`btn ${pick === r.bid ? "on" : ""}`} aria-pressed={pick === r.bid} onClick={() => (setPick(r.bid), sfx.traffic("tasto"))}>{`${i + 1} · ${r.name}`}</button>)}<button className={`btn ${pick === "nessuno" ? "on" : ""}`} aria-pressed={pick === "nessuno"} onClick={() => setPick("nessuno")}>Nessuno: è lo stesso per tutti</button></div><button className="btn primary" disabled={!pick} onClick={() => go({ value: pick })}>Rispondi</button></>
        : <div className="tf-opts2">{q.opts.map((o) => <button key={o.id} className="btn" onClick={() => go({ value: o.id })}>{o.label}</button>)}</div>}
      <button className="btn small" onClick={drop}>Lascia per dopo</button></div>
  );
}

// ------------------------------------------------------------------ le luci
function Lights({ v, show }: P & { show: (id: string) => void }) {
  return <>{v.sights.length ? <ul className="sl-sets tf-lights">{v.sights.map((s) => <li key={s.id} className={s.verdict ? "done" : s.open ? "full" : ""}><button onClick={() => show(s.id)}><Tiny w={TH_W} h={TH_H} k={1.6} paint={drawLampFace} id={`${s.form}|${s.id}`} label={LAMPS[s.form].label} /><b>{LAMPS[s.form].label}</b><small className="dim">{`${s.place}, ${when(s.at)}`}</small><small className={s.live ? "t-amber" : "dim"}>{s.live ? "è ancora lassù" : s.verdict === "boh" ? "senza spiegazione" : s.verdict ? CAUSES[s.verdict].label : s.open ? `${Object.keys(s.done).length} prove fatte` : "nessuno ci ha ancora guardato"}</small></button></li>)}</ul> : <section className="rg-sheet"><b>Nessuna segnalazione</b><p className="dim">{`A ${v.sky}, nelle ultime notti, tutti hanno guardato per terra. Quando qualcuno vedrà qualcosa verrà a raccontarlo qui.`}</p></section>}
    <section><span className="label">{`Forme viste con i tuoi occhi, ${v.lamps.length} su 12`}</span><span className="tf-chips">{(Object.keys(LAMPS) as (keyof typeof LAMPS)[]).map((k) => <small key={k} className={v.lamps.includes(k) ? "on" : ""}>{v.lamps.includes(k) ? LAMPS[k].label : "···"}</small>)}</span></section></>;
}
function Light({ v, act, s, back, go }: P & { s: Sight; back: () => void }) {
  const [c, setC] = useState<CauseId | "boh" | null>(null), n = Object.keys(s.done).length;
  return (
    <section className="tf-file"><div className="spread"><button className="btn small" onClick={back}>← Tutte le segnalazioni</button><small className="dim">{when(s.at)}</small></div>
      <div className="tf-top"><Tiny w={TH_W} h={TH_H} k={1.8} paint={drawLampFace} id={`${s.form}|${s.id}`} label={LAMPS[s.form].label} /><span><b className="nu-name">{LAMPS[s.form].label}</b><small className="dim">{s.place}</small><small className="faint">{LAMPS[s.form].note}</small>{s.live ? <button className="btn small" onClick={() => go("finestra", s.id)}>È ancora lassù: corri</button> : null}</span></div>
      <ul className="tf-voices">{s.says.map((q) => <li key={q.pid}><button className="btn small" onClick={() => openPerson(q.pid)}>{q.name}</button><q>{q.text}</q></li>)}</ul>
      {s.text ? <p className="nu-vice">{s.text}</p> : null}
      {!s.open ? <button className="btn primary" onClick={() => void act("sight", { id: s.id }).then((r) => r && sfx.traffic("busta"))}>Apri un foglio</button> : <>
        <span className="spread"><span className="label">Le prove</span>{s.verdict ? null : <small className="t-amber">{s.left === 1 ? "resta tempo per una" : s.left ? `resta tempo per ${s.left}` : "è quasi mattina"}</small>}</span>
        <ul className="tf-reads">{TEST_IDS.filter((t) => !s.verdict || s.done[t]).map((t) => <li key={t} className={s.done[t] ? "got" : ""}><span><b>{TESTS[t].label}</b><small className={s.done[t] ? "" : "dim"}>{s.done[t] ?? TESTS[t].note}</small></span>{!s.done[t] ? <button className="btn small" disabled={!s.left || (t === "eco" && !v.rig.echo)} onClick={() => void act("probe", { id: s.id, t }).then((r) => r && sfx.traffic("foglio"))}>{t === "eco" && !v.rig.echo ? "serve il radar" : "Controlla"}</button> : null}</li>)}</ul>
        {!s.verdict ? <div className="rg-sheet"><b>Che cos'era?</b>{n < 2 ? <p className="dim">Servono almeno due prove. La prima idea è di solito la seconda che si butta.</p> : <><ul className="tf-opts tf-causes">{CAUSE_IDS.map((k) => <li key={k}><button className={c === k ? "on" : ""} aria-pressed={c === k} onClick={() => (setC(k), sfx.traffic("tasto"))}><b>{CAUSES[k].label}</b><small className="dim">{CAUSES[k].note}</small></button></li>)}<li><button className={c === "boh" ? "on" : ""} aria-pressed={c === "boh"} onClick={() => (setC("boh"), sfx.traffic("tasto"))}><b>Non lo so</b><small className="dim">Si può scrivere. Bisogna solo scriverlo per ultimo.</small></button></li></ul><button className="btn primary" disabled={!c} onClick={() => void act("cause", { id: s.id, c }).then((r) => r && sfx.traffic(r.bad ? "male" : "timbro"))}>Scrivilo sul foglio</button></>}</div> : null}
        {s.verdict && !s.tell ? <div className="rg-sheet"><b>A chi lo dici?</b><ul className="tf-opts">{TELL_IDS.map((k) => <li key={k}><button onClick={() => void act("tell", { id: s.id, f: k }).then((r) => r && sfx.traffic("busta"))}><b>{TELLS[k].label}</b><small className="dim">{TELLS[k].note}</small></button></li>)}</ul></div> : null}{s.tell ? <small className="dim">{TELLS[s.tell].label}</small> : null}</>}
    </section>
  );
}
