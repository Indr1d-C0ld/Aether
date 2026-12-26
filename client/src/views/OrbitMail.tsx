// Quello che i satelliti hanno raccontato: nuvole da vendere, fotografie da ricomporre, chiamate, mezze telefonate, il Belvedere, telemetrie.
import { useEffect, useState } from "react";
import { CREW, HEAR, KINDS, SCENES, SELL, STRIPS, type Got, type HearId, type SellId } from "../../../shared/orbit.ts";
import { sunAt } from "../../../shared/air.ts";
import { sfx } from "../audio.ts";
import { BEL_H, BEL_W, drawBel } from "../orbit-art.ts";
import { drawMeteo, drawSpy, PIC_H, PIC_W } from "../orbit-pic.ts";
import { under } from "../../../shared/orbit.ts";
import { Live } from "./BenchBits.tsx";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { clockAt, nameIn, Qsl, waiting, type P } from "./Orbit.tsx";
import { Tiny } from "./Travel.tsx";
import { Orders } from "./OrbitNight.tsx";

export function Inbox(p: P) {
  const { v, says, go } = p, l = v.got.filter((g) => g.kind !== "ignoto"), [on, setOn] = useState<string | null>(null), g = l.find((x) => x.id === on) ?? l.find(waiting) ?? l[0] ?? null;
  if (!g) return <>{says}<div className="ob-ready"><p>Il cassetto è vuoto. Si riempie puntando l'antenna, o prenotando una registrazione.</p><button className="btn primary" onClick={() => go("tetto")}>Guarda chi passa</button></div></>;
  return (
    <>
      <ul className="ob-sats ob-got">{l.map((x) => <li key={x.id}><button className={g.id === x.id ? "on" : ""} aria-pressed={g.id === x.id} onClick={() => (sfx.orbit("tasto"), setOn(x.id))}><b>{nameIn(v, x.sat)}{waiting(x) ? <span className="t-amber"> •</span> : null}</b><small className="faint">{`${clockAt(v, x.at)} · ${Math.round(x.q * 100)}%`}</small></button></li>)}</ul>
      <section className="ob-one">
        <span className="spread"><b>{nameIn(v, g.sat)}</b><small className="faint"><span>{KINDS[g.kind].one}</span> · <span>{g.city}</span>{g.auto ? <span> · dal registratore</span> : null}</small></span>
        {g.kind === "meteo" ? <Clouds {...p} g={g} /> : g.kind === "occhi" ? <Spy key={g.id} {...p} g={g} /> : g.kind === "radio" ? <Call {...p} g={g} /> : g.kind === "ponte" ? <Bridge {...p} g={g} /> : g.kind === "casa" ? <House {...p} g={g} /> : <Orders {...p} g={g} />}
        {says}
        {waiting(g) ? null : <button className="btn small" onClick={() => void p.act("drop", { got: g.id }).then((r) => r && (sfx.orbit("striscia"), setOn(null)))}>Butta via la registrazione</button>}
      </section>
    </>
  );
}
type Q = P & { g: Got };
function Clouds({ v, act, g }: Q) {
  return (
    <>
      <span className="ob-photo"><Tiny w={PIC_W} h={PIC_H} k={2} paint={drawMeteo} id={JSON.stringify({ sat: g.sat, at: g.at, lat: g.lat, lon: g.lon, cells: g.cells, lines: g.lines })} label="Le nuvole viste da sopra" /></span>
      <p className="dim">{g.q >= 0.6 ? "Un'immagine pulita: si contano le nuvole una per una." : g.q >= 0.35 ? "Il centro è buono, i bordi sono fruscio." : "Più neve che nuvole, ma qualcosa si vede."}</p>
      {g.sold ? <p className="t-green">All'Ufficio meteorologico ce l'hanno appesa.</p> : <span className="rg-pills"><button className="btn primary" disabled={!v.left.office} onClick={() => void act("office", { got: g.id }).then((r) => r && sfx.orbit("bene"))}>Mandala all'Ufficio meteorologico</button><small className="faint">{v.left.office === 1 ? "ne prendono ancora una, oggi" : `ne prendono ancora ${v.left.office}, oggi`}</small></span>}
    </>
  );
}
function Spy({ v, act, g }: Q) {
  const [order, setOrder] = useState<number[]>(g.order!), [on, setOn] = useState<number | null>(null), s = SCENES[g.scene!], n = g.n ?? null;
  useEffect(() => { setOrder(g.order!); }, [g.built, g.order]);
  const base = { scene: g.scene, seed: g.seed, n: n ?? 0, lines: g.lines };
  const tap = (i: number) => { sfx.orbit("striscia"); if (on === null) return setOn(i); if (on !== i) { const o = [...order]; [o[on], o[i]] = [o[i]!, o[on]!]; setOrder(o); if (o.every((x, k) => x === k)) void act("build", { got: g.id, order: o }).then((r) => r && sfx.orbit(r.bad ? "male" : "bene")); } setOn(null); };
  return (
    <>
      <span className="ob-photo">
        <Tiny w={PIC_W} h={PIC_H} k={2} paint={drawSpy} id={JSON.stringify(g.built ? base : { ...base, order, on })} label={g.built ? s.label : "Una fotografia a strisce mescolate"} />
        {g.built ? null : <span className="ob-strips">{Array.from({ length: STRIPS }, (_, i) => <button key={i} aria-label={`Striscia ${i + 1}`} aria-pressed={on === i} onClick={() => tap(i)} />)}</span>}
      </span>
      {!g.built ? <p className="dim">Arriva a strisce, nell'ordine sbagliato. Toccane due per scambiarle, finché il disegno torna.</p>
        : g.right === null ? <><b>{`${s.label}, vicino a ${g.over}. ${s.ask}`}</b><span className="rg-pills">{g.opts!.map((x) => <button key={x} className="btn" onClick={() => void act("count", { got: g.id, n: x }).then((r) => r && sfx.orbit(r.bad ? "male" : "bene"))}>{x}</button>)}</span></>
          : <><p>{`${s.label}, vicino a ${g.over}. ${s.says}`}</p>{g.went ? <p className="t-green">{`${SELL[g.went].label}: fatto.`}</p> : <ul className="sk-deeds">{(Object.keys(SELL) as SellId[]).map((k) => <li key={k}><button disabled={k !== "tieni" && !v.left.clients} onClick={() => void act("sell", { got: g.id, to: k }).then((r) => r && sfx.orbit("bene"))}><b>{SELL[k].label}</b><span className="dim">{SELL[k].note}</span></button></li>)}</ul>}</>}
    </>
  );
}
function Call({ act, g }: Q) {
  return (
    <>
      <button className="ph-who" onClick={() => openPerson(g.pid!)}><FaceImg face={g.face!} /><span><b>{g.who}</b><small className="dim">{`chiama da ${g.from}`}</small></span></button>
      <p className="ob-quote">{g.says}</p>
      {g.reply ? <p className="dim">{g.reply}</p> : <span className="rg-pills">{g.replies!.map((x, i) => <button key={x} className="btn" onClick={() => void act("reply", { got: g.id, i }).then((r) => r && sfx.orbit("bene"))}>{x}</button>)}</span>}
    </>
  );
}
function Bridge({ act, g }: Q) {
  return (
    <>
      <p className="ob-quote">{g.says}</p>
      {g.took ? <p className="t-green">{`${HEAR[g.took].label}: fatto.`}</p> : <ul className="sk-deeds">{(Object.keys(HEAR) as HearId[]).map((k) => <li key={k}><button onClick={() => void act("hear", { got: g.id, how: k }).then((r) => r && sfx.orbit("bene"))}><b>{HEAR[k].label}</b><span className="dim">{HEAR[k].note}</span></button></li>)}</ul>}
    </>
  );
}
function House({ v, act, g, off }: Q) {
  const c = CREW[g.crew!], fine = v.crew >= 5;
  return (
    <>
      <Live w={BEL_W} h={BEL_H} label="Dentro il Belvedere, davanti all'oblò grande" draw={(d, t) => { const n = Date.now() + off, u = under("belvedere", n); drawBel(d, { lon: u.lon, lat: u.lat, sun: sunAt(u.lat, u.lon, n), who: g.done ? null : g.crew! }, t); }} />
      <span className="spread"><b>{c.name}</b><small className="faint">{c.role}</small></span>
      <p className="ob-quote">{g.says}</p>
      {g.done ? <p className="dim">{g.reply}</p> : <span className="rg-pills">{g.replies!.map((x, i) => <button key={x} className="btn" onClick={() => void act("talk", { got: g.id, i }).then((r) => r && sfx.orbit("bene"))}>{x}</button>)}</span>}
      <small className="faint">{fine ? "Lassù ti riconoscono dalla voce." : "Lassù cominciano a riconoscere la tua voce."}</small>
    </>
  );
}
export { Qsl };
