// Il robot: casa sua, il banco dove si monta (RobotBench), i posti da esplorare (RobotRun), la Lega della latta (RobotRing), ricordi e album (RobotBook).
import { useCallback, useEffect, useMemo, useState } from "react";
import { AXES, AXIS_IDS, BONDS, bondOf, complete, ERRANDS, ERRAND_IDS, MOODS, oddsOf, shapeOf, STATS, type ErrandId, type RobReply, type RobView } from "../../../shared/robot.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawHome, homeSpots, RH_H, RH_W } from "../robot-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Bust, PieceCard, type Act, type P, type RbTab } from "./RobotBits.tsx";
import { Bench } from "./RobotBench.tsx";
import { Album, Memories } from "./RobotBook.tsx";
import { League } from "./RobotRing.tsx";
import { Explore } from "./RobotRun.tsx";
import { hhmm, Live, Says, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";

const TABS: Record<RbTab, string> = { casa: "A casa", banco: "Al banco", esplora: "Esplora", lega: "La Lega", ricordi: "Ricordi", album: "Album" };
let lastTab: RbTab = "casa";
/** Da un'altra pagina: apre il robot sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as RbTab; };

export function RobotPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("robot"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<RobView | null>(null), [says, setSays] = useState<Say | null>(null), [tab, setTab] = useState<RbTab>(lastTab);
  const go = useCallback((t: RbTab) => { sfx.robot("tasto"), (lastTab = t), setSays(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (open = false) => { const r = await net.do("robot", { cmd: "view", open }, true); if (r.ok) setV((r.data as RobReply).view); }, []);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 45_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("robot", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as RobReply;
    setV(x.view), setSays(!x.frames && !x.blows && (x.says || x.gains.length) ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null);
    return x;
  }, []);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, go, ctx, off };
  const chip: Partial<Record<RbTab, string>> = { casa: v.report || (v.talk && v.open) ? "!" : undefined, banco: !v.open ? "!" : undefined, esplora: v.run ? "•" : undefined, lega: v.ring && !v.ring.bout.end ? "•" : undefined, ricordi: v.tale === "pronto" ? "!" : undefined };
  return (
    <div className="panel trip rf ph bn rg sk ob rb">
      <div className="panel-head">
        <span className="trip-title"><b>{v.open ? v.name : "Il robot"}</b><span className="faint">{v.open ? v.type : "ancora da finire"}</span></span>
        <span className="trip-when sk-now"><span>{v.city}</span><b className="t-amber">{hhmm(v.hour)}</b></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Robot">
        {(Object.keys(TABS) as RbTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "casa" ? <Home {...p} /> : tab === "banco" ? <Bench {...p} /> : tab === "esplora" ? <Explore {...p} /> : tab === "lega" ? <League {...p} /> : tab === "ricordi" ? <Memories {...p} /> : <Album {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ a casa
function Home(p: P) {
  const { v, act, says, go, off } = p, shape = shapeOf(v.body, v.mood), full = complete(v.body);
  const spots = [
    { id: "bot", ...homeSpots.bot, label: v.open ? v.name : "Il robot, spento", onClick: () => (sfx.robot(v.open && !v.out ? "voce" : "tasto", v.bond), v.open ? undefined : go("banco")) },
    { id: "banco", ...homeSpots.bench, label: "Al banco", onClick: () => go("banco") }, { id: "mensola", ...homeSpots.shelf, label: "La mensola dei cimeli", onClick: () => go("album") },
    { id: "ricordi", ...homeSpots.mems, label: "Le fotografie dei ricordi", onClick: () => go("ricordi") }, { id: "biglietti", ...homeSpots.notes, label: "La cassetta dei biglietti", onClick: () => go("ricordi") },
  ];
  return (
    <>
      <Live w={RH_W} h={RH_H} focus={230} label={v.open ? "La stanza con il robot, il banco e la mensola" : "La stanza con il banco e un robot spento"} spots={spots}
        draw={(g, t) => drawHome(g, { shape, name: v.name, hour: v.hour, w: v.w, relics: v.relics, notes: v.notes.length, mems: v.mems.length, bag: v.bag.length, out: Boolean(v.out), awake: v.open, charge: v.charge, hat: v.tale === "fatto" }, t)} />
      {says}
      {!v.open ? (
        <section className="rg-sheet"><b>C'è un robot da finire</b><p className="dim">Sotto il banco c'era una scatola: un barattolo, due forchette, delle rotelle, qualche filo. Montato tutto insieme sta in piedi. Poi gli serve un nome.</p><button className="btn primary ob-big" onClick={() => go("banco")}>{full ? "Dagli un nome e accendilo" : "Vai al banco"}</button></section>
      ) : (
        <>
          <dl className="rg-tiles">
            <div><dt>umore</dt><dd>{MOODS[v.mood]}</dd></div>
            <div><dt>batteria</dt><dd>{`${v.charge}%`}</dd>{v.full ? <small className="faint">{"piena fra "}<Until at={v.full} off={off} /></small> : null}</div>
            <div><dt>fra voi</dt><dd>{BONDS[bondOf(v.bond)]![1]}</dd></div>
          </dl>
          {v.report ? <Back {...p} /> : null}
          {v.out ? <Away {...p} /> : <Talk {...p} />}
          {v.run ? <button className="btn primary ob-big" onClick={() => go("esplora")}>È in giro, e aspetta un comando</button> : v.ring ? <button className="btn primary ob-big" onClick={() => go("lega")}>È sul ring</button> : v.out ? null : <Send {...p} />}
          <Nature v={v} />
        </>
      )}
    </>
  );
}
function Talk({ v, act }: P) {
  const [reply, setReply] = useState<string | null>(null), t = v.talk;
  if (reply) return <section className="rg-sheet rb-talk"><Bust s={shapeOf(v.body, v.mood)} /><div><b>{v.name}</b><p className="rb-said">{reply}</p><button className="btn" onClick={() => setReply(null)}>{t ? "Aveva un'altra domanda" : "Va bene"}</button></div></section>;
  if (!t) return <section className="rg-sheet rb-talk"><Bust s={shapeOf(v.body, v.mood)} /><div><b>{v.name}</b><p className="dim">Per oggi ha finito le domande. Sta pensando alle risposte.</p></div></section>;
  return (
    <section className="rg-sheet rb-talk">
      <Bust s={shapeOf(v.body, v.mood)} />
      <div><b>{v.name}</b><p className="rb-said">{t.says}</p>
        <div className="rb-opts">{t.opts.map((o, i) => <button key={o} className="btn" onClick={() => void act("talk", { opt: i }).then((r) => { if (r) sfx.robot("voce", i), setReply(r.says); })}>{o}</button>)}</div>
        <small className="faint">Quello che gli rispondi gli resta addosso.</small></div>
    </section>
  );
}
function Away({ v, act, off }: P) {
  const o = v.out!, [sure, setSure] = useState(false);
  return (
    <section className="rg-sheet"><span className="spread"><b>{ERRANDS[o.kind].label}</b><span>{"torna fra "}<Until at={o.until} off={off} /></span></span><p className="dim">{ERRANDS[o.kind].note}</p>
      <progress className="rb-prog" max={o.until - o.from} value={Math.max(0, Date.now() + off - o.from)} />
      {sure ? <span className="rg-pills"><button className="btn danger" onClick={() => void act("call")}>Sì, torna a casa</button><button className="btn" onClick={() => setSure(false)}>No, lascialo fare</button></span> : <button className="btn" onClick={() => setSure(true)}>Richiamalo a mani vuote</button>}
    </section>
  );
}
function Back({ v, act }: P) {
  const r = v.report!;
  return (
    <section className="rg-sheet rb-back"><span className="spread"><b>È tornato</b><small className={r.ok ? "t-green" : "t-amber"}>{r.ok ? "è andata bene" : "non è andata come sperava"}</small></span>
      {r.lines.map((l) => <p key={l}>{l}</p>)}
      <ul className="rb-gains">{r.gains.map((g, i) => <li key={i} className="chip">{g}</li>)}</ul>
      {r.piece ? <PieceCard p={r.piece} /> : null}
      <button className="btn primary" onClick={() => (sfx.robot("tasto"), void act("read"))}>Bentornato</button>
    </section>
  );
}
function Send({ v, act }: P) {
  const [pick, setPick] = useState<ErrandId>("cassonetti"), e = ERRANDS[pick], ok = complete(v.body) && v.charge >= 20;
  return (
    <section>
      <span className="label">Mandalo a fare qualcosa</span>
      <ul className="rb-err">{ERRAND_IDS.map((k) => <li key={k}><button className={`btn ${pick === k ? "on" : ""}`} aria-pressed={pick === k} onClick={() => (sfx.robot("tasto"), setPick(k))}>{ERRANDS[k].label}</button></li>)}</ul>
      <div className="rg-sheet"><p>{e.note}</p><small className="dim"><span>{"Conta: "}</span><b style={{ color: STATS[e.stat].color }}>{STATS[e.stat].label}</b><span>{` · va bene ${Math.round(oddsOf(v.specs, pick, v.bond) * 100)} volte su 100`}</span></small>
        <span className="rg-pills">{e.hours.map((h) => <button key={h} className="btn primary" disabled={!ok} onClick={() => void act("send", { kind: pick, hours: h }).then((r) => r && sfx.robot("via"))}>{h === 1 ? "Un'ora" : `${h} ore`}</button>)}</span>
        {ok ? null : <small className="t-amber">{complete(v.body) ? "È scarico: dagli il tempo di riprendersi." : "Gli manca un pezzo."}</small>}</div>
    </section>
  );
}
/** Le quattro corde del carattere. */
function Nature({ v }: { v: RobView }) {
  return (
    <section>
      <span className="label">Il carattere</span>
      <div className="rb-axes">{AXIS_IDS.map((k) => <div key={k}><small className={v.temper[k] < 0 ? "" : "faint"}>{AXES[k].less}</small><span className="rb-axis" role="img" aria-label={v.temper[k] < 0 ? AXES[k].less : AXES[k].more}><i style={{ left: `${((v.temper[k] + 10) / 20) * 100}%` }} /></span><small className={v.temper[k] > 0 ? "" : "faint"}>{AXES[k].more}</small></div>)}</div>
      {v.diary[0] ? <blockquote className="rb-line">{v.diary[0].text}</blockquote> : null}
    </section>
  );
}
