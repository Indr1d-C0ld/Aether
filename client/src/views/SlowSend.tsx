// Trasmettere: scegliere che cosa, comporre un cartello, chiedere se la frequenza è libera, e vedere com'è arrivata dall'altra parte del mondo.
import { useEffect, useMemo, useRef, useState } from "react";
import { HF_HI, HF_LO } from "../../../shared/hf.ts";
import { FIGURES, FIGURE_IDS, GROUNDS, GROUND_IDS, LINES, MEET_DAY, meetNow, MEET_NIGHT, MODES, MODE_IDS, SH, SW, topicOf, TOPICS, type Echo, type ModeId, type Shot, type Sign } from "../../../shared/slow.ts";
import { sfx } from "../audio.ts";
import { plain, useShot } from "../slow-develop.ts";
import { FULL, NONE, paintTake } from "../slow-pic.ts";
import { HUES } from "../slow-signs.ts";
import { Song, singing } from "../slow-sound.ts";
import { khz, kmText, Screen, useBusy, when, type P } from "./SlowBits.tsx";
import { openPerson } from "../doors.ts";
import { Until } from "./Bits.tsx";
import { glide } from "../hooks.ts";

let last: { src: string; sign: Sign; mode: ModeId; at: number } = { src: "cartello", sign: { ground: "notte", figure: "gatto", line: 0, hue: 3 }, mode: "cartolina", at: 0 };
/** Un'altra pagina sceglie che cosa mandare. */
export const aim = (src: string) => { last = { ...last, src }; };
/** Una risposta: la tua immagine com'è arrivata là. */
export const Reply = ({ e }: { e: Echo }) => { const look = useMemo(() => ({ lines: e.lines, mode: e.mode, seed: e.at % 991 }), [e]); return (
  <li className={e.liked ? "liked" : ""}><Screen shot={e.shot} look={look} k={0.75} label={`Come è arrivata a ${e.city}`} /><span><span className="spread">{e.pid ? <button className="btn small" onClick={() => openPerson(e.pid!)}>{e.who}</button> : <b>{e.who}</b>}<small className="faint">{when(e.at)}</small></span><small className="dim">{`${e.city}, ${kmText(e.km)}`}</small><q>{e.says || "L'ha ricevuta, e l'ha tenuta."}</q>{e.liked ? <small className="t-green">♥ è il suo genere</small> : null}{e.player ? <small className="t-cyan">ha un ricevitore acceso, come te</small> : null}</span></li>); };

export function Send(p: P) {
  const { v, act, says, off } = p, hot = useBusy(v.now + v.rest, off), [o, setO] = useState(() => (last.at ? last : { ...last, at: meetNow(p.v.band) + 10 })), [air, setAir] = useState(false), [got, setGot] = useState<Echo[] | null>(null), busy = useRef(false);
  const set = (x: Partial<typeof last>) => { last = { ...o, ...x }, setO(last); }, src = v.srcs.find((s) => s.id === o.src), shot: Shot = useMemo(() => (src ? { ...plain(src.s), frame: "banda", head: v.call } : { ...plain({ k: "cartello", sign: o.sign }), frame: "banda", head: v.call }), [src, o.sign, v.call]), free = v.asked && v.asked.khz === o.at && v.asked.until > v.now ? v.asked.free : null, topic = topicOf(shot.s), g = o.sign, sign = (x: Partial<Sign>) => (sfx.slow("foglio"), set({ sign: { ...g, ...x }, src: "cartello" }));
  const fire = async () => { if (busy.current) return; busy.current = true, setGot(null), setAir(true); sfx.slow("camera"); };
  const land = async () => { setAir(false); const r = await act("send", { src: src ? o.src : "cartello", mode: o.mode, khz: o.at, sign: g }); busy.current = false; if (r) sfx.slow(r.bad ? "male" : r.echoes?.length ? "onda" : "tasto"), setGot(r.echoes ?? []); };
  return (
    <>
      {says}
      {got?.length ? <section><span className="label">Chi ha risposto</span><ul className="sl-echoes">{got.map((e) => <Reply key={e.id} e={e} />)}</ul></section> : null}
      <section className="sl-work">
        <div className={`sl-glass ${air ? "air" : ""}`}>{air ? <OnAir shot={shot} mode={o.mode} done={() => void land()} /> : <Screen shot={shot} first label="Quello che stai per trasmettere" />}</div>
        <div className="sl-tools">
          <b>Che cosa mandi</b>
          <span className="rg-pills"><button className={`btn small ${src ? "" : "on"}`} aria-pressed={!src} onClick={() => (sfx.slow("tasto"), set({ src: "cartello" }))}>Un cartello</button>{src ? <button className="btn small on" aria-pressed="true">{src.label}</button> : null}</span>
          {src ? null : (<>
            <div className="sl-field"><small className="dim">Lo sfondo</small><span className="rg-pills">{GROUND_IDS.map((k) => <button key={k} className={`btn small ${g.ground === k ? "on" : ""}`} aria-pressed={g.ground === k} onClick={() => sign({ ground: k })}>{GROUNDS[k]}</button>)}</span></div>
            <div className="sl-field"><small className="dim">I colori</small><span className="rg-pills">{HUES.map((h, i) => <button key={h[3]} className={`btn small sl-hue ${g.hue === i ? "on" : ""}`} aria-pressed={g.hue === i} onClick={() => sign({ hue: i })}><i style={{ background: String(h[0]) }} aria-hidden="true" />{h[3]}</button>)}</span></div>
            <label className="sl-field"><small className="dim">La figura</small><select className="ob-name" value={g.figure} onChange={(e) => sign({ figure: e.currentTarget.value as Sign["figure"] })}>{FIGURE_IDS.map((k) => <option key={k} value={k}>{FIGURES[k][0]}</option>)}</select></label>
            <label className="sl-field"><small className="dim">La scritta</small><select className="ob-name" value={g.line} onChange={(e) => sign({ line: +e.currentTarget.value })}>{LINES.map((t, i) => <option key={t} value={i}>{t}</option>)}</select></label>
          </>)}
          <small className="faint">{`Parla di: ${TOPICS[topic]}. C'è a chi piace.`}</small>
        </div>
      </section>
      <section className="rg-sheet sl-form">
        <div className="sl-field"><b>Il formato</b><span className="rg-pills">{MODE_IDS.map((k) => <button key={k} className={`btn small ${o.mode === k ? "on" : ""}`} aria-pressed={o.mode === k} onClick={() => (sfx.slow("tasto"), set({ mode: k }))}>{MODES[k].label}</button>)}</span><small className="faint">{MODES[o.mode].note}</small></div>
        <div className="sl-field"><b>La frequenza</b><span className="rg-pills">{([[MEET_DAY + 10, "Accanto al ritrovo, di giorno"], [MEET_NIGHT + 10, "Accanto al ritrovo, di notte"]] as const).map(([k, l]) => <button key={k} className={`btn small ${o.at === k ? "on" : ""}`} onClick={() => (sfx.slow("manopola", 0.5), set({ at: k }))}>{l}</button>)}</span>
          <div className="nu-dial sl-dial"><button className="btn" aria-label="Meno 5 kHz" onClick={() => set({ at: Math.max(HF_LO, o.at - 5) })}>−</button><output aria-live="polite"><b>{khz(o.at)}</b><small className={free === null ? "faint" : free ? "t-green" : "t-red"}>{free === null ? "non hai ancora chiesto" : free ? "è libera" : "c'è qualcuno"}</small></output><button className="btn" aria-label="Più 5 kHz" onClick={() => set({ at: Math.min(HF_HI, o.at + 5) })}>+</button></div>
          <input type="range" className="nu-range" min={HF_LO} max={HF_HI} step={5} value={o.at} aria-label="La frequenza su cui trasmettere" onChange={(e) => set({ at: +e.currentTarget.value })} />
          <small className="faint">{`A quest'ora, da qui, si va lontano fra ${khz(v.band[0])} e ${khz(v.band[1])}.`}</small></div>
        <span className="rg-pills"><button className="btn" disabled={air} onClick={() => void act("listen", { khz: o.at }).then((r) => r && sfx.slow(r.bad ? "male" : "onda"))}>«È libera?»</button><button className="btn primary" disabled={air || hot || v.sent >= v.sentMax} onClick={() => void fire()}>{air ? "In onda…" : "Trasmetti"}</button><small className="dim">{v.sent >= v.sentMax ? "Per oggi l'antenna è calda: domani." : hot ? <>{"l'antenna si raffredda, ancora "}<Until at={v.now + v.rest} off={off} /></> : `oggi ${v.sent} su ${v.sentMax}`}</small></span>
        <small className="faint">Prima si chiede, poi si trasmette: chi copre gli altri resta senza risposta. Il segnale viaggia, chi c'è guarda, e a volte manda qualcosa in cambio.</small>
      </section>
      <section><span className="spread"><span className="label">Le tue immagini</span><small className="dim">{v.srcs.length ? `${v.srcs.length} da scegliere` : "ancora nessuna"}</small></span>
        {v.srcs.length ? <ul className="sl-strip">{v.srcs.map((s) => <li key={s.id}><button className={o.src === s.id ? "on" : ""} aria-pressed={o.src === s.id} onClick={() => (sfx.slow("foglio"), set({ src: s.id }), document.querySelector(".main")?.scrollTo({ top: 0, behavior: glide() }))}><Screen shot={plain(s.s)} k={0.5} /><span><b>{s.label}</b><small className="dim">{TOPICS[topicOf(s.s)]}</small></span></button></li>)}</ul> : <p className="dim">Le foto fatte con il telefono, la tua stanza, il robot, le immagini ricevute: quando ci sono, compaiono qui.</p>}</section>
      {v.echoes.length && !got?.length ? <section><span className="label">Le ultime risposte</span><ul className="sl-echoes">{v.echoes.slice(0, 4).map((e) => <Reply key={e.id} e={e} />)}</ul></section> : null}
    </>
  );
}
/** La telecamera la legge una riga alla volta: qualche secondo, con il suo canto. */
function OnAir({ shot, mode, done }: { shot: Shot; mode: ModeId; done: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), src = useShot(shot, true, true), end = useRef(done); end.current = done;
  useEffect(() => {
    if (!src) return; const g = ref.current!.getContext("2d")!, im = g.createImageData(SW, SH), song = singing() ? new Song() : null; song?.start(); let y = 0; const secs = 6 + MODES[mode].secs / 12, t0 = performance.now();
    const t = window.setInterval(() => { const n = Math.min(SH, Math.floor(((performance.now() - t0) / 1000 / secs) * SH)); if (n <= y) return; paintTake(im.data, src, { lines: FULL, tint: NONE, mode, seed: 1, upto: n, rows: [y, n + 1] }), g.putImageData(im, 0, 0), (y = n), song?.row(src, Math.min(SH - 1, y), mode, 1, secs / SH); if (y >= SH) window.clearInterval(t), song?.stop(), end.current(); }, 40);
    return () => (window.clearInterval(t), song?.stop());
  }, [src]);
  return <canvas ref={ref} width={SW} height={SH} className="sl-pic" role="img" aria-label="L'immagine va in onda, una riga alla volta" />;
}
