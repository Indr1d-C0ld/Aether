// La diretta: quarantotto secondi dietro il banco. I tasti si prendono sulla linea, la manopola tiene la lancetta nel verde.
// Qui si vede e si suona soltanto: al server vanno i tasti e i giri di manopola, e il voto lo rifà lui.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CUES, CUE_IDS, CUE_TEXT, GENRES, LATE_MS, SHOWS, hitOf, liveWord, needle, type CueKind, type LiveInput, type LiveResult, type LiveSpec, type OnAirView } from "../../../shared/onair.ts";
import { sfx } from "../audio.ts";
import { music } from "../music.ts";
import { drawLive, drawStudio, LAMP, LIVE_H, LIVE_W, STU_H, STU_W, studioOf, type LiveFx } from "../onair-art.ts";
import { isTyping, Stage } from "./AgencyBits.tsx";
import { Bar } from "./PhoneBits.tsx";

const HOLD = 0.42; // quanto gira la manopola in un secondo, da tastiera
export function LiveGame({ spec, v, onEnd, onQuit }: { spec: LiveSpec; v: OnAirView; onEnd: (i: LiveInput) => void; onQuit: () => void }) {
  const [on, setOn] = useState(false);
  const [, bump] = useState(0);
  const q = useRef({ t: 0, knob: 0, last: -1, hits: [] as LiveInput["hits"], turns: [] as LiveInput["knob"], marks: spec.cues.map(() => 0 as 0 | 1 | 2), fx: [] as LiveFx, seen: new Set<number>(), ok: 0, all: 0, run: 0, done: false, dir: 0 }).current;
  const box = useRef<HTMLDivElement>(null);
  const look = useMemo(() => ({ ...studioOf(v), on: true, genre: spec.g }), [v, spec.g]);
  const lamp = LAMP[v.setup.insegna] ?? "#ff3a4a";
  const turn = useCallback((k: number) => {
    q.knob = Math.max(-0.5, Math.min(0.5, k));
    // il server accetta milleduecento giri: uno ogni venti millesimi basta e avanza
    if (q.t - q.last >= 0.05 && q.turns.length < 1100) (q.last = q.t), q.turns.push([q.t, q.knob]);
  }, [q]);
  const hit = useCallback((k: CueKind) => {
    if (!on || q.done || q.hits.length >= 190) return;
    q.hits.push([q.t, k]);
    const h = hitOf(spec, q.marks, q.t, k);
    if (h) (q.marks[h.i] = h.m), (q.run += 1); else q.run = 0;
    q.fx = [...q.fx.filter((f) => q.t - f.t < 0.5), { t: q.t, k, m: h?.m ?? 0 }];
    if (h) { if (k === "sigla") music.jingle(v.sigla.g, v.sigla.seed); else sfx.onair(k); if (h.m === 2) sfx.onair("pieno"); } else sfx.onair("manca");
    bump((x) => x + 1);
  }, [on, q, spec, v.sigla]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = CUE_IDS.find((c) => CUES[c].key === e.key);
      if (k) return e.preventDefault(), void (e.repeat || hit(k));
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault(), (q.dir = e.key === "ArrowLeft" ? -1 : 1);
    };
    const up = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") q.dir = 0; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => (window.removeEventListener("keydown", down), window.removeEventListener("keyup", up));
  }, [hit, q]);
  // sul telefono, a microfono acceso, nastro e tasti devono stare insieme nello schermo
  useEffect(() => { if (on) box.current?.scrollIntoView({ block: "start" }); }, [on]);
  useEffect(() => { if (!on) return; music.tune(spec.g); return () => music.tune(null); }, [on, spec.g]);
  const next = spec.cues.find((c, i) => !q.marks[i] && (c.late ? q.t >= c.t && q.t - c.t < LATE_MS / 1000 : c.t > q.t - 0.6 && c.t < q.t + 4));
  const text = next ? CUE_TEXT[next.late ? "guaio" : next.k][next.text]! : null;
  return (
    <div ref={box} className={on ? "ag-play oa-play on" : "ag-play oa-play"}>
      <div className="oa-crop"><Stage w={STU_W} h={STU_H} label="Lo studio, in diretta" draw={(g, t) => drawStudio(g, look, t)} /></div>
      <Stage
        w={LIVE_W} h={LIVE_H} label={`La scaletta. Prese ${q.marks.filter(Boolean).length} battute su ${spec.cues.length}`} className="oa-tape"
        draw={(g, _t, dt) => {
          if (on && !q.done) {
            const was = q.t;
            q.t += dt / 1000;
            if (q.dir) turn(q.knob + (q.dir * HOLD * dt) / 1000);
            q.all += dt;
            if (Math.abs(needle(spec, q.t, q.knob) - 0.5) <= spec.green) q.ok += dt;
            spec.cues.forEach((c, i) => { if (c.late && c.t <= q.t && !q.seen.has(i)) q.seen.add(i), sfx.onair("guaio"); });
            if (Math.floor(was * 4) !== Math.floor(q.t * 4)) bump((x) => x + 1);
            if (q.t >= spec.secs) (q.done = true), q.turns.push([Math.max(q.last, 0) + 0.001, q.knob]), sfx.onair("fine"), onEnd({ hits: q.hits, knob: q.turns });
          }
          drawLive(g, spec, q.t, q.knob, q.marks, q.fx, lamp);
        }}
      />
      {on ? (
        <>
          <label className="oa-knob"><span className="faint">Volume</span><input type="range" min={-0.5} max={0.5} step={0.005} value={q.knob} aria-label="La manopola del volume" onChange={(e) => (turn(Number(e.target.value)), bump((x) => x + 1))} /></label>
          <div className="oa-keys">{CUE_IDS.map((k) => <button key={k} className={`btn ${next?.k === k ? "on" : ""}`} style={{ borderBottomColor: CUES[k].color }} onPointerDown={(e) => (e.preventDefault(), hit(k))} onClick={(e) => { if (e.detail === 0) hit(k); }}><b>{CUES[k].label}</b><small>{`tasto ${CUES[k].key}`}</small></button>)}</div>
          <p className={next?.late ? "t-red oa-cue" : "oa-cue"} aria-live="polite">{text ?? "Respira. La prossima arriva fra poco."}</p>
          <div className="ag-hud"><Bar label="Nel verde" v={q.ok} max={Math.max(1, q.all)} tone="green" note={`${Math.round((q.ok / Math.max(1, q.all)) * 100)}%`} /><span className="rf-row"><span className="dim">{q.run > 1 ? `${q.run} di fila` : ""}</span><button className="btn small" onClick={onQuit}>Metti un disco lungo</button></span></div>
        </>
      ) : (
        <div className="oa-start">
          <p>{`${SHOWS[spec.s].label}, ${GENRES[spec.g].label}: ${spec.secs} secondi, ${spec.cues.length} battute.`}</p>
          <ul className="dim"><li>Quando una casella arriva sulla linea, premi il suo tasto.</li><li>Quella che lampeggia in rosso è una telefonata finita male: togli la linea subito.</li><li>La lancetta scappa da sola: con la manopola, o con le frecce, tienila nel verde.</li></ul>
          <span className="rf-row"><button className="btn primary" autoFocus onClick={() => (sfx.onair("onda"), setOn(true))}>Accendi il microfono</button><button className="btn" onClick={onQuit}>Non adesso</button></span>
        </div>
      )}
    </div>
  );
}

export function LiveEnd({ r, spec, says, close }: { r: LiveResult; spec: LiveSpec; says: React.ReactNode; close: () => void }) {
  const n = r.marks.filter(Boolean).length;
  return (
    <div className="oa-end">
      <span className="oa-score"><b className={r.score >= 75 ? "t-green" : r.score >= 45 ? "t-amber" : "t-red"}>{r.score}</b><small className="faint">su 100</small></span>
      <div>
        <b className="t-amber">{liveWord(r.score)}</b>
        {says}
        <dl className="rf-stats">{([["Battute prese", `${n} su ${spec.cues.length}`], ["In pieno", String(r.perfect)], ["Di fila", String(r.streak)], ["Nel verde", `${Math.round(r.green * 100)}%`], ["Tasti a vuoto", String(r.stray)]] as const).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        <button className="btn primary" autoFocus onClick={close}>Spegni il microfono</button>
      </div>
    </div>
  );
}
