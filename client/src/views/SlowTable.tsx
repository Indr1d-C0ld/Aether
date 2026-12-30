// Il tavolo di luce: raddrizzare, scegliere il formato, guardare le tinte e la grana, leggere, decidere.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { FATES, FATE_IDS, FLAWS, GOOD, MODES, READS, READ_IDS, SLANT_MAX, SW, THEMES, palLevel, readsFor, score, topicOf, type ModeId, type Quiz, type ReadId, type Take, type ThemeId } from "../../../shared/slow.ts";
import { sfx } from "../audio.ts";
import { plain } from "../slow-develop.ts";
import { Empty, fromOf, khz, lookAt, Marks, Pills, Screen, TakePic, tell, useBusy, when, type P } from "./SlowBits.tsx";
import { aim } from "./SlowSend.tsx";
import { openPerson } from "../doors.ts";
import { FaceImg, Tiny, Until } from "./Bits.tsx";
import { glide } from "../hooks.ts";

type Lens = "tutto" | "0" | "1" | "2" | "grana";
const LENS: [Lens, string][] = [["tutto", "Intera"], ["0", "Solo il rosso"], ["1", "Solo il verde"], ["2", "Solo il blu"], ["grana", "La grana"]];
/** Come pende un apparecchio: otto righe che dovrebbero essere dritte. */
const lean = (g: CanvasRenderingContext2D, id: string) => { const n = +id; (g.fillStyle = "#0c1224"), g.fillRect(0, 0, 72, 40); for (let y = 2; y < 38; y += 1) for (let i = 0; i < 6; i += 1) { (g.fillStyle = i % 2 ? "#5ac8ff" : "#ffe08a"), g.fillRect(Math.round(10 + i * 10.5 + n * (y - 20) * 1.1), y, 2, 1); } };
const Lean = ({ n }: { n: number }) => <Tiny w={72} h={40} k={1.5} paint={lean} id={String(n)} />;

export function LightTable(p: P) {
  const { v, says, sel, pick, go, hush } = p, t = v.takes.find((x) => x.id === sel), [few, setFew] = useState(true);
  if (!t) return <>{says}<Empty go={go} title="Sul vetro non c'è niente" text="Le immagini che ricevi finiscono qui, quasi sempre storte. Prima bisogna prenderne una." /></>;
  const l = [...v.takes].sort((a, b) => Number(a.fixed) - Number(b.fixed) || b.at - a.at), shown = few ? l.slice(0, 12) : l;
  return (
    <>
      {says}
      {t.fixed ? <Straight key={t.id} {...p} t={t} /> : <Crooked key={t.id} {...p} t={t} />}
      <section><span className="spread"><span className="label">Sul tavolo</span><small className="dim">{l.length === 1 ? "un'immagine" : `${l.length} immagini`}</small></span>
        <ul className="sl-strip">{shown.map((x) => <li key={x.id}><button className={x.id === t.id ? "on" : ""} aria-pressed={x.id === t.id} onClick={() => (sfx.slow("foglio"), hush(), pick(x.id), document.querySelector(".main")?.scrollTo({ top: 0, behavior: glide() }))}><TakePic t={x} /><span><b>{fromOf(v, x)}</b>{x.fixed ? <Marks t={x} /> : <small className="t-amber">da raddrizzare</small>}{x.hot && !x.hot.done ? <small className="t-red">qualcuno la rivuole</small> : null}</span></button></li>)}</ul>
        {l.length > 12 ? <button className="btn small" onClick={() => setFew(!few)}>{few ? "Mostrale tutte" : "Solo le prime"}</button> : null}</section>
    </>
  );
}

/** Storta, spostata, forse con il formato sbagliato. */
function Crooked({ v, act, t }: P & { t: Take }) {
  const [mode, setMode] = useState<ModeId>(t.opts[0]!), [slant, setSlant] = useState(0), [shift, setShift] = useState(0), drag = useRef<{ x: number; s: number } | null>(null), look = useMemo(() => lookAt(t, { mode, slant, shift }), [t, mode, slant, shift]), wrap = (n: number) => ((Math.round(n) % SW) + SW) % SW, tilt = (n: number) => setSlant(Math.max(-SLANT_MAX, Math.min(SLANT_MAX, Math.round(n * 100) / 100)));
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId), (drag.current = { x: e.clientX, s: shift }); }, move = (e: PointerEvent) => { const q = drag.current; if (q) setShift(wrap(q.s - ((e.clientX - q.x) / e.currentTarget.getBoundingClientRect().width) * SW)); };
  return (
    <section className="sl-work">
      <div className="sl-glass drag" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}><Screen shot={t.shot} look={look} first label="L'immagine sul tavolo di luce" /><i className="sl-plumb" aria-hidden="true" /></div>
      <div className="sl-tools">
        <b>Raddrizzala</b><p className="dim">Il filo a piombo aiuta: le linee dritte devono tornare dritte, e il bordo tornare al bordo.</p>
        {t.opts.length > 1 ? <fieldset className="sl-field"><legend>Il formato: l'intestazione non si è sentita</legend><span className="rg-pills">{t.opts.map((m) => <button key={m} className={`btn small ${mode === m ? "on" : ""}`} aria-pressed={mode === m} onClick={() => (sfx.slow("tasto"), setMode(m))}>{MODES[m].label}</button>)}</span><small className="faint">{MODES[mode].note}</small></fieldset> : <small className="dim">{`Formato: ${MODES[mode].label}. ${MODES[mode].note}`}</small>}
        <label className="sl-slide"><span className="spread"><span>Inclinazione</span><output>{slant.toFixed(2)}</output></span><span><button className="btn" aria-label="Inclina a sinistra" onClick={() => tilt(slant - 0.02)}>−</button><input type="range" min={-SLANT_MAX} max={SLANT_MAX} step={0.01} value={slant} onChange={(e) => tilt(+e.currentTarget.value)} /><button className="btn" aria-label="Inclina a destra" onClick={() => tilt(slant + 0.02)}>+</button></span></label>
        <label className="sl-slide"><span className="spread"><span>Spostamento</span><output>{shift}</output></span><span><button className="btn" aria-label="Sposta a destra" onClick={() => setShift(wrap(shift - 2))}>−</button><input type="range" min={0} max={SW - 1} step={1} value={shift} onChange={(e) => setShift(+e.currentTarget.value)} /><button className="btn" aria-label="Sposta a sinistra" onClick={() => setShift(wrap(shift + 2))}>+</button></span><small className="faint">Si può anche trascinare l'immagine.</small></label>
        <span className="rg-pills"><button className="btn primary" onClick={() => void act("fix", { id: t.id, mode, slant, shift }).then((r) => r && sfx.slow(r.bad ? "male" : "dritta"))}>È dritta</button><button className="btn" onClick={() => void act("bin", { id: t.id }).then((r) => r && sfx.slow("foglio"))}>Buttala</button></span>
        <small className="faint">{`${fromOf(v, t)} · ${khz(t.khz)} · ${when(t.at)}`}</small>
      </div>
    </section>
  );
}

function Straight({ v, act, t, go, off }: P & { t: Take }) {
  const [lens, setLens] = useState<Lens>("tutto"), [quiz, setQuiz] = useState<Quiz | null>(null), [under, setUnder] = useState<ThemeId | null>(null), [sure, setSure] = useState(false), n = score(t.lines), s = v.stations.find((x) => x.id === t.st), roads = readsFor(t.shot, t.st ? v.stations.length : 0), left = roads.filter((r) => !t.reads[r]), waiting = useBusy(t.wait, off), free = v.pals.some((q) => palLevel(q.pts) >= 2);
  const look = useMemo(() => ({ ...lookAt(t), only: lens === "tutto" ? null : lens === "grana" ? ("grana" as const) : (+lens as 0 | 1 | 2), patch: t.shot.patch }), [t, lens]), topic = topicOf(t.shot.s), show = v.show, fits = !show.mine && topic === show.topic && n >= GOOD;
  useEffect(() => setSure(false), [t]);
  const ask = (r: ReadId) => void act("read", { id: t.id, read: r }).then((x) => { if (!x?.quiz) return; sfx.slow("foglio"), setQuiz(x.quiz); setLens(r === "ritocco" ? "grana" : r === "fondo" ? "0" : "tutto"); });
  const reply = (more: Record<string, unknown>) => { if (quiz) void act("answer", { id: t.id, read: quiz.read, ...more }).then((x) => { if (!x) return; sfx.slow(x.bad ? "male" : "bene"), setQuiz(null), setLens("tutto"); if (x.under) setUnder(x.under); }); };
  return (
    <>
      <section className="sl-work">
        <div className={`sl-glass ${quiz?.tap ? "tap" : ""}`}><Screen shot={t.shot} look={look} first label={tell(t)} onTap={quiz?.tap ? (x, y) => reply({ x, y }) : undefined} /></div>
        <div className="sl-tools">
          <span className="spread"><b>{fromOf(v, t)}</b><Marks t={t} /></span><p className="sl-tell">{tell(t)}</p>
          {s ? <small className="dim">{FLAWS[s.flaw]}</small> : null}
          <Pills all={LENS} on={lens} label="Come guardarla" pick={(l) => (sfx.slow("luce"), setLens(l))} />
          <small className="faint">{`${MODES[t.mode].label} · ${khz(t.khz)} · ${when(t.at)} · da ${t.city}`}</small>
          {n < GOOD ? <small className="t-amber">{`Per le serie e per la mostra ci vuole almeno ${GOOD}.`}</small> : null}
          <span className="rg-pills"><button className={`btn ${t.keep ? "on" : ""}`} aria-pressed={t.keep} onClick={() => void act("keep", { id: t.id }).then((r) => r && sfx.slow("puntina"))}>{t.keep ? "Togli dal filo" : "Appendila al filo"}</button>
            {!t.asked && !t.pal && (t.st || t.by) && n < 92 ? <button className="btn" onClick={() => void act("ask", { id: t.id }).then((r) => r && sfx.slow("busta"))}>{free ? "Chiedi una copia" : `Chiedi una copia (${fmtCr(60)})`}</button> : null}
            {fits ? <button className="btn" onClick={() => void act("show", { id: t.id }).then((r) => r && sfx.slow("timbro"))}>{`Portala alla mostra «${show.title}»`}</button> : null}
            <button className="btn" onClick={() => (aim(`r:${t.id}`), go("trasmetti"))}>Rimandala in onda</button>
            <button className="btn" onClick={() => (sure ? void act("bin", { id: t.id }).then((r) => r && sfx.slow("foglio")) : setSure(true))}>{sure ? "Sì, nel cestino" : "Buttala"}</button></span>
          {s ? <button className="btn small sl-stop" onClick={() => go("archivio")}>{s.cands && !s.city ? `Da dove trasmette? Restano ${s.cands} città` : "La sua cartolina"}</button> : null}
        </div>
      </section>
      {t.hot ? <Wanted v={v} t={t} act={act} off={off} /> : null}
      {under ? <section className="rg-sheet sl-under"><b>Sotto, in una tinta sola</b><Screen shot={plain({ k: "tema", id: under, hue: 1, seed: 3 })} first label={THEMES[under][1]} /><p className="dim">{`C'era anche ${THEMES[under][1]}.`}</p></section> : null}
      {quiz ? <section className="rg-sheet"><b>{READS[quiz.read].label}</b><p className="dim">{READS[quiz.read].note}</p>
        {quiz.read === "firma" ? <div className="sl-mine"><Lean n={t.slant} /><small>Questa</small></div> : null}
        {quiz.read === "fondo" ? <p className="dim">Guarda le tre tinte una alla volta, con i tasti sotto l'immagine.</p> : null}
        <div className="nu-ears nu-opts">{quiz.opts.map((o) => <button key={o.id} className="btn" onClick={() => reply({ pick: o.id })}>{o.pic ? <Screen shot={plain({ k: "foto", pic: o.pic })} k={0.6} /> : null}{o.slant !== undefined ? <Lean n={o.slant} /> : null}<b>{o.label}</b></button>)}</div>
        <button className="btn small" onClick={() => (setQuiz(null), setLens("tutto"))}>Ci penso ancora</button></section>
        : roads.length ? <section><span className="spread"><span className="label">Leggerla</span><small className="dim">{left.length ? `${roads.length - left.length} su ${roads.length}` : "letta tutta"}</small></span>{waiting ? <p className="t-amber">{"Gli occhi riposano ancora "}<Until at={t.wait} off={off} /></p> : null}
          <ul className="nu-ways sl-ways">{READ_IDS.filter((r) => roads.includes(r)).map((r) => <li key={r}><button disabled={Boolean(t.reads[r]) || waiting || n < 25} onClick={() => ask(r)}><b>{READS[r].label}</b><small className="dim">{READS[r].note}</small>{t.reads[r] ? <small className="t-green">letta</small> : null}</button></li>)}</ul></section> : null}
    </>
  );
}

function Wanted({ v, t, act, off }: Pick<P, "v" | "act" | "off"> & { t: Take }) {
  const h = t.hot!, pal = v.pals.find((q) => q.id === h.pid);
  if (h.done) return <section className="rg-sheet"><b>{FATES[h.done].label}</b><p className="dim">{`${h.name}: la faccenda è chiusa.`}</p></section>;
  return (
    <section className="rg-sheet sl-hot"><b className="t-red">Qualcuno la rivuole</b><button className="nu-who" onClick={() => openPerson(h.pid)}>{pal ? <FaceImg face={{ id: h.pid, sex: pal.face as "f" | "m" }} /> : null}<span><b>{h.name}</b><small className="dim">{h.why}</small></span></button><small className="faint">{"decide il tempo fra "}<Until at={h.until} off={off} /></small>
      <ul className="nu-ways sl-ways">{FATE_IDS.map((f) => <li key={f}><button onClick={() => void act("fate", { id: t.id, pick: f }).then((r) => r && sfx.slow("timbro"))}><b>{FATES[f].label}</b><small className="dim">{FATES[f].note}</small></button></li>)}</ul></section>
  );
}
