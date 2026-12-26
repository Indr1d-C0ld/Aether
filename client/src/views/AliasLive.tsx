// Fuori, con un altro nome addosso: la scena, chi ti parla, le risposte. Poi com'è andata.
import { useEffect, useRef, useState } from "react";
import { JOBS, PLACES, type AliasView2, type EndView, type SceneView } from "../../../shared/alias.ts";
import { OUT_H, OUT_W, drawOut, endScene, outOf, type OutFx } from "../alias-art.ts";
import { sfx } from "../audio.ts";
import { Ico, WhoBtn, type Act } from "./AliasBits.tsx";
import { Live } from "./BenchBits.tsx";
import { Stars3 } from "./CourtBits.tsx";
import { FaceImg } from "./Crowd.tsx";
import { Gains } from "./Travel.tsx";

const KIND = { fatto: "vuole sapere di te", mestiere: "ti chiede del mestiere", doppio: "ti ha riconosciuto", gesto: "aspetta di vedere che fai" } as const;
/** L'esito dell'ultima risposta: la pagina della fine lo ritrova qui. */
export function Outing({ s, v, act }: { s: SceneView; v: AliasView2; act: Act }) {
  const [leave, setLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const fx = useRef<OutFx>(null);
  const x = v.list.find((q) => q.id === s.alias)!;
  const room = outOf(s, v, x.doubt), b = s.beat;
  useEffect(() => { if (b.kind === "doppio") sfx.alias("riconosce"); }, [b.kind, s.i]);
  const say = async (id: string) => {
    if (busy) return;
    setBusy(true);
    const r = await act("answer", { opt: id });
    setBusy(false);
    const n = r?.view.scene;
    if (n) { const t = n.log.at(-1)?.tone ?? "info"; fx.current = { k: t, at: performance.now() }; sfx.alias(t === "ok" ? "bene" : t === "no" ? "male" : "voce"); }
    else if (r?.view.end) sfx.alias(r.view.end.stars > 1 ? "festa" : r.view.end.stars ? "porta" : "brucia");
  };
  const last = s.log.at(-1);
  return (
    <div className="panel-body list trip-body rf-body dv-out">
      <Live w={OUT_W} h={OUT_H} label={`${PLACES[s.place].label}: ${s.name} parla con ${b.who.name}`} draw={(g, t) => drawOut(g, room, t, fx.current)} focus={244} />
      <div className="tb-bar">
        <span><small className="faint">{s.invite ? PLACES[s.place].label : "due passi"}</small><b>{s.title}</b></span>
        <span><small className="faint">stasera sei</small><b style={{ color: JOBS[s.job].color }}>{`${s.name}, ${JOBS[s.job].label}`}</b></span>
        <span><small className="faint">incontri</small><span className="dv-steps" role="img" aria-label={`Incontro ${s.i + 1} di ${s.n}, ${s.good} andati bene`}>{Array.from({ length: s.n }, (_, i) => <i key={i} className={i === s.i ? "now" : i < s.i ? "past" : ""} />)}</span></span>
        <span><small className="faint">sospetto</small><b className={x.doubt >= 50 ? "t-red" : "t-amber"}>{x.doubt}</b></span>
      </div>
      {s.i === 0 && !last ? <p className="dim">{s.text}</p> : null}
      {last ? <p className={`dv-last ${last.tone}`} aria-live="polite">{last.text}</p> : null}
      <section className="dv-talk">
        <WhoBtn w={b.who} big note={<><small className="t-cyan">{b.hint}</small><small className={b.kind === "doppio" ? "t-red" : "faint"}>{KIND[b.kind]}</small></>} />
        <div className="dv-ask">
          <p className={b.kind === "gesto" ? "dv-gesture" : "dv-line"}>{b.text}</p>
          {b.fresh ? <small className="t-amber">Questa non l'avevi preparata: qualunque cosa dici, da oggi è vera.</small> : null}
          <div className="dv-opts">{b.opts.map((o) => <button key={o.id} className="btn" disabled={o.out || busy} onClick={() => void say(o.id)}>{o.text}</button>)}</div>
          {b.kind === "gesto" || b.kind === "doppio" || b.fresh ? null : <span className="rf-row"><button className="btn small" disabled={s.note || v.notes < 1} onClick={() => void act("note").then((r) => r && sfx.alias("carta"))}><span>Sbircia il foglietto</span><small className="faint">{s.note ? "già usato" : v.notes === 1 ? "ne hai uno" : v.notes ? `ne hai ${v.notes}` : "non ne hai"}</small></button></span>}
        </div>
      </section>
      {s.log.length > 1 ? <details className="dv-log"><summary>Quello che si è detto</summary><div className="tb-log">{s.log.map((l, i) => <p key={i} className={l.who ? "" : "dim"}>{l.who ? <b>{l.who}</b> : null}<span>{l.text}</span></p>)}</div></details> : null}
      <span className="rf-row">{leave ? <><small className="dim">Chi scappa a metà lascia un dubbio.</small><button className="btn danger" onClick={() => void act("leave").then((r) => r && sfx.alias("porta"))}>Vai via</button><button className="btn" onClick={() => setLeave(false)}>Resta</button></> : <button className="btn small" onClick={() => setLeave(true)}>Trova una scusa ed esci</button>}</span>
    </div>
  );
}

export function Ending({ e, v, act }: { e: EndView; v: AliasView2; act: Act }) {
  const x = v.list.find((q) => q.name === e.name);
  const fx = useRef<OutFx>({ k: e.stars > 1 ? "ok" : e.stars ? "info" : "no", at: performance.now() });
  const room = endScene(e, v, x?.job ?? "stampa");
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={OUT_W} h={OUT_H} label={PLACES[e.place].label} draw={(g, t) => drawOut(g, room, t, fx.current)} focus={244} />
      <section className={`tb-verdict ${e.stars > 1 ? "won" : e.stars ? "" : "lost"}`}>
        <span className="spread"><b className="tb-title">{e.title}</b><Stars3 n={e.stars} /></span>
        <span className="dv-end"><FaceImg face={e.face} /><span><b>{e.name}</b><small className="dim">{e.good === 1 ? `un incontro su ${e.n} andato bene` : `${e.good} incontri su ${e.n} andati bene`}</small></span></span>
        <p>{e.text}</p>
        {e.gains.length ? <Gains l={e.gains} /> : null}
      </section>
      {e.bad.length ? <section><span className="label">Da ripassare</span><ul className="dv-bad">{e.bad.map((b, i) => <li key={i}>{b}</li>)}</ul><p className="dim">Chi ha sentito la versione sbagliata se la ricorda. Se la racconta a chi sa quella giusta, nasce un filo rosso.</p></section> : null}
      <section><span className="label">Chi hai incontrato</span><div className="dv-people">{e.cast.map((w) => <WhoBtn key={w.id} w={w} />)}</div></section>
      <span className="rf-row"><button className="btn primary" onClick={() => void act("close").then((r) => r && sfx.alias("porta"))}><Ico id={`p:${e.place}`} /><span>Torna a casa</span></button></span>
    </div>
  );
}
