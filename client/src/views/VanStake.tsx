// La veglia: il finestrino, chi passa, quanta attenzione si attira, e il taccuino che si riempie.
import { useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { MODELS, SENSES, SENSE_IDS, SIGNS, SPOTS, TURNS, VEGLIE, type FurgoView, type StakeEnd, type StakeView, type ThingKind } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { drawStakeout, STK_H, STK_W, type StakeHit } from "../van-stake.ts";
import { hexOf } from "../van-art.ts";
import { Pips, Stage } from "./AgencyBits.tsx";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { Bar, hhmm } from "./PhoneBits.tsx";
import { Gains } from "./Travel.tsx";
import { Trace, type Act, type P } from "./VanBits.tsx";

const FIT = [["l'insegna qui stona", "red"], ["l'insegna passa", "amber"], ["l'insegna è perfetta", "green"]] as const;
const KIND: Record<ThingKind, string> = { gente: "Qualcuno", sede: "Una sede", segnale: "Un segnale", pattuglia: "La Guardia", gatto: "Un gatto" };
const day = (now: number) => Math.floor(now / 86_400_000);
export function StakePanel({ s, v, act, says }: { s: StakeView; v: FurgoView; act: Act; says: React.ReactNode }) {
  const [pick, setPick] = useState<string | null>(null);
  const hits = { current: [] as StakeHit[] };
  const cop = s.things.some((t) => t.k === "pattuglia");
  const run = (cmd: string, more: Record<string, unknown>, sound: Parameters<typeof sfx.van>[0]) => void act(cmd, more).then((r) => { if (!r) return; sfx.van(r.end?.how === "bruciato" ? "scoperti" : r.view.stake?.knock ? "bussa" : sound); });
  const tone = s.att > 75 ? "red" : s.att > 45 ? "amber" : "green";
  return (
    <div className="ag-play fg-stake">
      <Stage w={STK_W} h={STK_H} label={`${SPOTS[s.spot].label}, ${s.city}, dal finestrino del furgone`} className="stake" draw={(g, t) => { hits.current = drawStakeout(g, { v: s, sky: v.sky, day: day(v.now), slots: v.van.slots, pick, body: hexOf(v.van.paint.body) }, t); }} onTap={(x, y) => { const h = [...hits.current].reverse().find((q) => x >= q.x - 4 && x <= q.x + q.w + 4 && y >= q.y - 4 && y <= q.y + q.h + 4); if (h) sfx.click(), setPick(h.id), document.getElementById(`fg-t-${h.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }} />
      <span className="spread"><b>{`${SPOTS[s.spot].label}, ${s.city}`}</b><span className="faint"><span>{`${hhmm(s.hour)}, ${WEATHER[v.sky]}`}</span> · <span className={`t-${FIT[s.fit][1]}`}>{FIT[s.fit][0]}</span></span></span>
      <div className="ag-hud">
        <Bar label="Attenzione" v={s.att} max={100} tone={tone} note={`${s.att}%`} />
        <Bar label="Nervi" v={s.nerve} max={s.nerveMax} tone={s.nerve > 2 ? "cyan" : "red"} note={`${s.nerve} su ${s.nerveMax}`} />
        <Bar label="Batteria" v={s.watt} max={s.wattMax} tone={s.watt > 3 ? "amber" : "red"} note={`${s.watt} su ${s.wattMax}`} />
        <Bar label="La veglia" v={s.turn} max={TURNS} tone="violet" note={`${s.turn} su ${TURNS}`} />
      </div>
      {says}
      {s.knock ? (
        <section className="fg-knock" aria-live="assertive">
          {s.knock.who ? <span className="ce-face"><FaceImg face={s.knock.who.face} size={128} /></span> : null}
          <div><b>{s.knock.who ? s.knock.who.name : "Qualcuno bussa al vetro"}</b>{s.knock.who ? <small className="dim">{s.knock.who.trade}</small> : null}<p>{s.knock.text}</p>
            <small className="faint">{s.knock.opts.length ? `Sulla fiancata c'è scritto: ${SIGNS[v.van.sign].label}` : ""}</small>
            <div className="fg-answers">{s.knock.opts.map((o) => <button key={o.id} className="btn" onClick={() => run("knock", { id: o.id }, "tasto")}>{o.label}</button>)}</div>
          </div>
        </section>
      ) : (
        <>
          <div className="fg-things">{s.things.map((t) => (
            <button key={t.id} id={`fg-t-${t.id}`} className={`${t.k} ${pick === t.id ? "on" : ""}`} disabled={Boolean(t.why) || t.k === "pattuglia"} onMouseEnter={() => setPick(t.id)} onFocus={() => setPick(t.id)} onClick={() => run("take", { id: t.id }, t.sense === "scatto" ? "scatto" : t.sense === "orecchio" ? "ascolta" : t.sense === "occhio" ? "guarda" : "tasto")}>
              {t.face ? <FaceImg face={t.face} /> : <i className={`fg-kind ${t.k}`} aria-hidden="true" />}
              <span><b>{t.name || KIND[t.k]}</b>{t.trade && t.trade.toLowerCase() !== t.name.toLowerCase() ? <small className="dim">{t.trade}</small> : null}<span>{t.text}</span></span>
              <span className="fg-odds">{t.sense ? <><b className={t.odds >= 75 ? "t-green" : t.odds >= 45 ? "t-amber" : "t-red"}>{`${SENSES[t.sense].verb} ${t.odds}%`}</b><small className="faint">{t.why ?? (t.ttl <= 1 ? "sta andando via" : `ancora ${t.ttl} quarti d'ora`)}</small></> : <small className="faint">{t.k === "pattuglia" ? "meglio non fissarla" : "una carezza"}</small>}</span>
              {t.pid ? <Have l={t.have} /> : null}
            </button>
          ))}{s.things.length ? null : <p className="dim">Per ora la strada è vuota. Si aspetta.</p>}</div>
          <div className="ag-keys">
            <button className="btn" onClick={() => run("rest", {}, "tasto")}><span>Un caffè</span><small>tornano i nervi</small></button>
            <button className={`btn ${cop ? "primary" : ""}`} onClick={() => run("hide", {}, "buio")}><span>Giù, al buio</span><small>{cop ? "passa la Guardia" : "cala l'attenzione"}</small></button>
            <button className="btn" onClick={() => run("leave", {}, "avvia")}><span>Metti in moto</span><small>porta a casa quello che c'è</small></button>
          </div>
        </>
      )}
      <div className="fg-two">
        <section><span className="label">Il taccuino</span>{s.got.length || s.extra.length ? <Got l={s.got} extra={s.extra} /> : <p className="dim">Ancora bianco. Di ogni persona servono un'occhiata, una frase e uno scatto: con tutti e tre il ritratto è completo.</p>}</section>
        <section><span className="label">L'attenzione della via</span><Trace l={s.trace.length > 1 ? s.trace : [0, s.att]} max={100} tone={tone} label="L'attenzione" unit="%" line={75} /><ul className="ag-log">{[...s.notes].reverse().slice(0, 5).map((n, i) => <li key={i} className={n.tone === "ok" ? "t-green" : n.tone === "no" ? "t-red" : "dim"}>{n.text}</li>)}</ul></section>
      </div>
    </div>
  );
}
const Have = ({ l }: { l: string[] }) => <span className="fg-have" role="img" aria-label={`Raccolto: ${l.length} su 3`}>{SENSE_IDS.map((k) => <i key={k} className={`${k} ${l.includes(k) ? "on" : ""}`} title={SENSES[k].label} />)}</span>;
const Got = ({ l, extra }: { l: StakeView["got"]; extra: string[] }) => <div className="fg-got">{l.map((g) => <button key={g.who.id} onClick={() => openPerson(g.who.id)}><FaceImg face={g.who.face} /><b>{g.who.name}</b><Have l={g.have} /></button>)}{extra.map((x, i) => <span key={i} className="chip cyan">{x}</span>)}</div>;
const HOW: Record<StakeEnd["how"], [string, string]> = { via: ["Via senza rumore", "green"], alba: ["Fino all'alba", "violet"], bruciato: ["Riconosciuti", "red"] };
export function StakeOver({ e, text, close }: { e: StakeEnd; text: string; close: () => void }) {
  return (
    <section className="fg-over">
      <div className={`fg-score t-${HOW[e.how][1]}`}><b>{e.got.filter((g) => g.have.length === 3).length}</b><small>ritratti completi</small></div>
      <div>
        <b className="fg-title">{HOW[e.how][0]}</b><span className="dim">{`${SPOTS[e.spot].label}, ${e.city}`}</span><p>{text}</p>
        {e.gains.length ? <Gains l={e.gains} /> : null}
        <Trace l={e.trace.length > 1 ? e.trace : [0, 0]} max={100} tone={e.how === "bruciato" ? "red" : "green"} label="L'attenzione" unit="%" line={75} />
        <Got l={e.got} extra={[]} />
        <button className="btn primary" autoFocus onClick={close}>Chiudi il taccuino</button>
      </div>
    </section>
  );
}
/** Prima di cominciare: dove si parcheggia. */
export function StakeStart({ v, act, says, go }: P) {
  const watch = v.jobs.filter((j) => j.kind === "veglia" && j.state === "presa");
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">{`Dove fermarsi, a ${v.city}`}</span><span className="rf-row"><small className="faint">veglie di oggi</small><Pips n={v.veglie} max={VEGLIE} tone="violet" label={`Veglie rimaste oggi: ${v.veglie} su ${VEGLIE}`} /></span></span>
        <p className="dim">Si parcheggia, si spegne tutto e si guarda la strada. Di chi passa si raccolgono un'occhiata, una frase, uno scatto. Più si guarda, più la via se ne accorge: decidi tu quando ripartire.</p>
        {v.stakeWhy ? <p className="t-amber">{v.stakeWhy}</p> : null}
        {v.hot > v.now ? <p className="t-red">{`A ${v.city} questo furgone lo conoscono già: per un po' l'attenzione sale prima.`}</p> : null}
        {watch.map((j) => <p key={j.id} className="t-violet">{`${j.client.name} aspetta un ritratto completo di ${j.target?.name ?? "qualcuno"}, a ${j.to}.`}</p>)}
        <div className="fg-spots">{v.spots.map((s) => (
          <article key={s.id} className={`fit${s.fit}`}>
            <b>{SPOTS[s.id].label}</b><p className="dim">{SPOTS[s.id].note}</p>
            <Bar label="Gente" v={s.folk} max={165} tone="cyan" note={s.folk > 130 ? "folla" : s.folk > 85 ? "viavai" : "quiete"} />
            <Bar label="Guardia" v={SPOTS[s.id].law * 100} max={150} tone="red" note={SPOTS[s.id].law > 1.1 ? "spesso" : SPOTS[s.id].law > 0.7 ? "ogni tanto" : "di rado"} />
            <small className={`t-${FIT[s.fit][1]}`}>{FIT[s.fit][0]}</small>
            <button className="btn" disabled={Boolean(v.stakeWhy)} onClick={() => void act("stake", { spot: s.id }).then((r) => r && sfx.van("fermo"))}>Fermati qui</button>
          </article>
        ))}</div>
      </section>
      <section className="fg-two">
        <div><span className="label">L'insegna di adesso</span><p>{SIGNS[v.van.sign].label}</p><p className="dim">{v.van.sign === "niente" ? "Un furgone senza scritte passa quasi ovunque, ma non convince nessuno." : `Convince soprattutto qui: ${SIGNS[v.van.sign].at.map((x) => SPOTS[x].label.toLowerCase()).join(", ")}. Dalle ${SIGNS[v.van.sign].hours[0]} alle ${SIGNS[v.van.sign].hours[1]}.`}</p><button className="btn small" onClick={() => go("carrozzeria")}>Cambia insegna</button></div>
        <div><span className="label">Il furgone</span><p>{MODELS[v.van.model].perk}</p><button className="btn small" onClick={() => go("interni")}>Vedi gli interni</button></div>
      </section>
    </div>
  );
}
