// La telefonata: chi parla, che cosa dice, come si risponde; e quello che resta quando si riaggancia.
import { useEffect, useMemo, useRef, useState } from "react";
import { HOW, type How } from "../../../shared/crowd.ts";
import { AIMS, BEATS, GATES, MASKS, TOPICS, type CallEnd, type CallView } from "../../../shared/calls.ts";
import { sfx } from "../audio.ts";
import { CALL_H, CALL_W, drawCall } from "../calls-art.ts";
import { isTyping, Pips } from "./AgencyBits.tsx";
import { Live } from "./BenchBits.tsx";
import { AimTag, BeatImg, END_WORD, MaskTag, mmss, type P } from "./CallsBits.tsx";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { Bar } from "./PhoneBits.tsx";
import { Gains } from "./Travel.tsx";

const HOWS = Object.keys(HOW) as How[];
const BAND = ["tranquilla", "qualche dubbio", "sta in guardia", "a un passo dal capire"] as const;
const TONE = ["green", "amber", "amber", "red"] as const;
/** Quanto manca prima che il silenzio si faccia strano. */
function Clock({ secs, left, turn }: { secs: number; left: number; turn: number }) {
  const [t, set] = useState(left);
  useEffect(() => {
    const end = performance.now() + left * 1000;
    set(left);
    const id = window.setInterval(() => set(Math.max(0, (end - performance.now()) / 1000)), 200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);
  return <div className={`ce-clock ${t < 5 ? "low" : ""}`} role="timer" aria-label={`${Math.ceil(t)} secondi per rispondere`}><i style={{ width: `${(t / secs) * 100}%` }} /><small>{t > 0 ? `${Math.ceil(t)} s` : "il silenzio si fa strano"}</small></div>;
}
export function CallPanel({ c, act, says }: { c: CallView } & Pick<P, "act" | "says">) {
  const [busy, setBusy] = useState(false);
  const [talk, setTalk] = useState<"tu" | "loro" | null>("loro");
  const box = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const ready = c.step < 3 && c.bel >= c.gate;
  const look = useMemo(() => ({ ...c, kind: c.beat.kind, talk }), [c, talk]);
  const go = async (cmd: string, more: Record<string, unknown> = {}) => {
    if (busy) return;
    setBusy(true), setTalk("tu");
    if (cmd === "hint") sfx.calls("nastro"); else if (cmd !== "bye") sfx.calls("tasto");
    await act(cmd, more);
    setBusy(false);
  };
  const run = useRef(go);
  run.current = go;
  // ogni turno: chi risponde parla, con la sua voce
  useEffect(() => {
    setTalk("loro");
    sfx.voice(c.seed, c.mood, c.beat.text.length);
    log.current?.scrollTo({ top: log.current.scrollHeight });
    const t = window.setTimeout(() => setTalk(null), Math.min(3600, 600 + c.beat.text.length * 34));
    return () => window.clearTimeout(t);
  }, [c.turn, c.step, c.beat.text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current?.scrollIntoView({ block: "start" }); }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const n = Number(e.key) - 1;
      if (c.beat.exit || !(n >= 0)) return;
      if (c.beat.quiz) { const o = c.beat.quiz.opts[n]; if (o) void run.current("fact", { id: o.id }); return; }
      const h = HOWS[n];
      if (h && !c.beat.cut.includes(h)) void run.current("say", { how: h });
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [c]);
  return (
    <div className="ce-call" ref={box}>
      <Live w={CALL_W} h={CALL_H} label={`Al telefono con ${c.name ?? "una voce"}, ${c.city}`} draw={(g, t) => drawCall(g, look, t)} focus={360} />
      <div className="ce-who">
        <FaceImg face={c.face} />
        <span><b>{c.name ?? "Una voce al telefono"}</b><small className="dim">{`${c.trade}, ${c.city}, sono le ${c.clock}`}</small></span>
        <span className="ce-as"><MaskTag id={c.mask} /><AimTag id={c.aim} /></span>
      </div>
      <div className="ce-meters">
        <Bar label="Confidenza" v={c.bel} max={100} tone="green" note={c.step < 3 ? `${c.bel}, ne servono ${GATES[c.step]}` : "tutto detto"} />
        <Bar label="Sospetto" v={c.sus ?? [8, 38, 64, 90][c.band]!} max={100} tone={TONE[c.band]} note={c.sus !== null ? `${c.sus}, ${BAND[c.band]}` : BAND[c.band]} />
      </div>
      <div className="ce-lines" ref={log}>{c.lines.slice(-7, -1).map((l, i) => <p key={`${c.turn}-${i}`} className={`${l.who} ${l.tone ? `q-${l.tone === "così" ? "cosi" : l.tone}` : ""}`}>{l.text}</p>)}</div>
      <div className={`ce-beat ${c.mood}`} aria-live="polite">
        {c.beat.kind ? <span className="ce-kind"><BeatImg id={c.beat.kind} /><small>{BEATS[c.beat.kind].label}</small></span> : null}
        <p>{c.beat.text}</p>
      </div>
      {c.beat.secs !== null && !c.beat.exit ? <Clock key={`${c.turn}:${c.step}`} secs={c.beat.secs} left={c.beat.left ?? c.beat.secs} turn={c.turn} /> : null}
      {says}
      {c.beat.exit ? null : c.beat.quiz ? (
        <div>
          <span className="label">{`Vuole sapere ${TOPICS[c.beat.quiz.topic]}`}</span>
          <div className="ce-hows">{c.beat.quiz.opts.map((o, i) => <button key={o.id} className={`btn ${o.known ? "know" : ""}`} disabled={busy} onClick={() => void go("fact", { id: o.id })}><span>{o.label}</span><small>{o.known ? "questo lo sai" : `tasto ${i + 1}`}</small></button>)}</div>
        </div>
      ) : (
        <div className="ce-hows">{HOWS.map((h, i) => <button key={h} className={`btn ${c.beat.cut.includes(h) ? "cut" : ""}`} disabled={busy || c.beat.cut.includes(h)} onClick={() => void go("say", { how: h })}><span>{HOW[h]}</span><small>{c.beat.cut.includes(h) ? "il nastro dice di no" : `tasto ${i + 1}`}</small></button>)}</div>
      )}
      <div className="ce-foot">
        {c.step < 3 && !c.beat.exit ? <button className={`btn ${ready ? "primary" : ""}`} disabled={busy || !ready || Boolean(c.beat.quiz)} onClick={() => void go("ask")}><span>{`Chiedi: ${AIMS[c.aim].steps[c.step]}`}</span><small>{ready ? "insospettisce un po'" : "è presto"}</small></button> : null}
        {c.hints > 0 && !c.beat.exit && !c.beat.quiz ? <button className="btn" disabled={busy || c.beat.cut.length >= 3} onClick={() => void go("hint")}><span>Riavvolgi il nastro</span><small>{c.hints === 1 ? "ancora una volta" : `ancora ${c.hints} volte`}</small></button> : null}
        <button className={`btn ${c.beat.exit ? "primary" : "danger"}`} disabled={busy} onClick={() => void go("bye")}><span>{c.beat.exit ? "Saluta e riaggancia" : "Riaggancia adesso"}</span><small>{c.beat.exit ? "in bellezza" : "tieni quello che hai"}</small></button>
        <span className="ce-steps"><Pips n={c.step} max={3} tone="amber" label={`Ottenuto: ${c.step} su 3`} /><small className="faint">{c.got.length ? c.got.join("; ") : "ancora niente"}</small><small className="faint">{`battuta ${c.turn + 1} di ${c.turns}`}</small></span>
      </div>
    </div>
  );
}

export function CallOver({ e, says, close, again }: { e: CallEnd; says: React.ReactNode; close: () => void; again: () => void }) {
  const r = e.row;
  useEffect(() => { sfx.calls(e.kind === "smascherato" ? "scoperto" : e.kind === "brusco" ? "cade" : e.step ? "bene" : "giu"); }, [e]);
  return (
    <div className="ce-over">
      <button className="ce-face" onClick={() => openPerson(r.pid)} title={r.name}><FaceImg face={r.face} size={128} /></button>
      <div>
        <b className={e.kind === "smascherato" ? "t-red" : e.step ? "t-green" : "t-amber"}>{END_WORD[e.kind]}</b>
        <span>{`${r.name}, ${r.city}`}</span>
        <span className="ce-as"><MaskTag id={r.mask} /><AimTag id={r.aim} /></span>
        <span className="rf-row"><Pips n={e.step} max={3} tone="amber" label={`Ottenuto: ${e.step} su 3`} /><small className="dim">{e.step ? AIMS[r.aim].steps.slice(0, e.step).join("; ") : "niente, stavolta"}</small></span>
        {e.gains.length ? <Gains l={e.gains} /> : null}
        {e.phrase ? <p className="ce-phrase">{e.phrase}<small className="faint">va nel quaderno delle frasi</small></p> : null}
        {says}
        <dl className="rf-stats"><div><dt>Durata</dt><dd>{mmss(r.secs)}</dd></div><div><dt>Battute</dt><dd>{r.turns}</dd></div><div><dt>Sospetto alla fine</dt><dd>{r.sus}</dd></div></dl>
        <details><summary>La telefonata, parola per parola</summary><div className="ce-lines all">{r.lines.map((l, i) => <p key={i} className={`${l.who} ${l.tone ? `q-${l.tone === "così" ? "cosi" : l.tone}` : ""}`}>{l.text}</p>)}</div></details>
        <span className="rf-row"><button className="btn primary" autoFocus onClick={close}>Torna al quadro</button><button className="btn" onClick={again}>Un'altra telefonata</button></span>
      </div>
    </div>
  );
}
void MASKS;
