// Il furgone: il cortile con i lavori e gli incontri, le strade; e poi la guida (views/VanDrive.tsx), le veglie (VanStake.tsx),
// l'officina e la carrozzeria (VanShop.tsx), la rivista dei tre (VanPress.tsx), il registro (VanBook.tsx).
import { Fragment, useCallback, useEffect, useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { JOB_KIND, MODELS, type FurgoReply, type FurgoView, type RoadView, type StakeEnd } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawYard, YARD_H, YARD_W, yardSpot } from "../van-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { LAND_NAME, liveryOf, RoadMap, type Act, type FgTab, type P } from "./VanBits.tsx";
import { Press } from "./VanPress.tsx";
import { VanLog } from "./VanBook.tsx";
import { DriveGame, DriveOver } from "./VanDrive.tsx";
import { BodyShop, Inside } from "./VanShop.tsx";
import { StakeOver, StakePanel, StakeStart } from "./VanStake.tsx";
import { askedOf, openPerson } from "../doors.ts";
import { ActBtn, Bar, FaceImg, fmtN, hhmm, Live, Says, Until, type Say } from "./Bits.tsx";

const TABS: Record<FgTab, string> = { cortile: "Cortile", strade: "Strade", veglie: "Veglie", interni: "Interni", carrozzeria: "Carrozzeria", rivista: "Rivista", registro: "Registro" };
let lastTab: FgTab = "cortile";
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as FgTab; };

export function VanPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("van"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<FurgoView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<FgTab>(lastTab);
  const [over, setOver] = useState<{ d: NonNullable<FurgoReply["drive"]>; text: string; gains: string[] } | null>(null);
  const [end, setEnd] = useState<{ e: StakeEnd; text: string } | null>(null);
  const go = useCallback((t: FgTab) => { sfx.click(), (lastTab = t), setSays(null), setTab(t); document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async () => { const r = await net.do("van", { cmd: "view" }, true); if (r.ok) setV((r.data as FurgoReply).view); }, []);
  const pulse = ctx.state.me.van, lone = ctx.state.me.lone;
  useEffect(() => { void load(); }, [load, pulse?.road, pulse?.jobs, pulse?.card]);
  const driving = Boolean(v?.drive);
  useEffect(() => { if (driving) return; const t = window.setInterval(() => void load(), 45_000); return () => window.clearInterval(t); }, [load, driving]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("van", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as FurgoReply;
    setV(x.view);
    if (x.drive) return setOver({ d: x.drive, text: x.says, gains: x.gains }), setSays(null), x;
    if (x.end) return setEnd({ e: x.end, text: x.says }), setSays(null), x;
    setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: x.bad } : null);
    return x;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go };
  const live = v.drive || v.stake || over || end;
  const badge: Partial<Record<FgTab, string | number>> = { cortile: v.card ? "!" : v.jobs.filter((j) => j.state === "presa").length || undefined, veglie: v.stakeWhy ? undefined : v.veglie || undefined, rivista: lone?.here ? "!" : lone?.fresh ? 1 : undefined };
  const state = v.drive ? "al volante" : v.stake ? "in veglia" : v.road ? `in viaggio per ${v.road.to}` : v.here ? `a ${v.city}, con te` : `a ${v.city}, da solo`;
  const wrap = (x: React.ReactNode) => <div className="panel-body list trip-body rf-body">{x}</div>;
  return (
    <div className="panel trip rf ph bn ag oa ce fg">
      <div className="panel-head">
        <span className="trip-title"><b>{v.van.name || "Furgone"}</b><span className="faint">{v.open ? MODELS[v.van.model].label : "chi ha lasciato le chiavi?"}</span></span>
        {v.open ? <span className="trip-when ag-when"><span className={v.road ? "t-amber" : v.here ? "t-green" : "t-violet"}>{state}</span></span> : null}
      </div>
      {v.open && !live ? (
        <div className="trip-tabs rf-tabs" role="tablist" aria-label="Furgone">
          {(Object.keys(TABS) as FgTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{badge[t] ? <span className="chip violet">{badge[t]}</span> : null}</button>)}
        </div>
      ) : null}
      {!v.open ? wrap(<Opening {...p} />)
        : v.drive ? wrap(<DriveGame key={v.drive.spec.seed} v={v} q={v.drive} onEnd={(input) => void act("driveEnd", { input }).then((r) => { if (!r) void load(); })} onQuit={() => void act("driveQuit")} />)
        : over ? wrap(<DriveOver d={over.d} spec={over.d.spec} text={over.text} gains={over.gains} close={() => (setOver(null), go("cortile"))} />)
        : v.stake ? wrap(<StakePanel s={v.stake} v={v} act={act} says={p.says} />)
        : end ? wrap(<StakeOver e={end.e} text={end.text} close={() => (setEnd(null), go("veglie"))} />)
        : tab === "strade" ? <Roads {...p} />
        : tab === "veglie" ? <StakeStart {...p} />
        : tab === "interni" ? <Inside {...p} />
        : tab === "carrozzeria" ? <BodyShop {...p} />
        : tab === "rivista" ? <Press {...p} />
        : tab === "registro" ? <VanLog {...p} />
        : <Yard {...p} />}
    </div>
  );
}
const yardOf = (v: FurgoView) => ({ van: liveryOf(v), city: v.city, hour: v.hour, sky: v.sky, open: v.open, here: v.here, parabola: v.van.slots.includes("parabola"), tent: v.van.slots.includes("tenda"), road: Boolean(v.road) });
function Opening({ v, act, says }: P) {
  return (
    <>
      <Live w={YARD_W} h={YARD_H} label="Un cortile, e un vecchio furgone del pane" draw={(g, t) => drawYard(g, yardOf(v), t)} focus={240} />
      {says}
      <section className="oa-open">
        <p>In cortile c'è un furgone del pane fermo da anni. Sotto il tergicristallo, un biglietto: «Le chiavi sono nel forno. Trattalo bene, sa la strada.»</p>
        <p className="dim">Diventa quello che vuoi: un'officina, una casa, una camera oscura. Si vernicia, si allestisce casella per casella, si guida da una città all'altra. E quando si ferma, con l'insegna giusta, nessuno si chiede che cosa ci faccia lì.</p>
        <button className="btn primary" onClick={() => void act("open").then((r) => r && sfx.van("avvia"))}>Prendi le chiavi</button>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ il cortile
function Yard({ v, act, says, go }: P) {
  const off = v.now - Date.now();
  const spot = yardSpot(v.van.model);
  const d = MODELS[v.van.model];
  const mine = v.jobs.filter((j) => j.state === "presa"), offers = v.jobs.filter((j) => j.state === "offerta");
  const weak = (Object.keys(v.van.wear) as (keyof typeof v.van.wear)[]).some((k) => v.van.wear[k] < 35);
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={YARD_W} h={YARD_H} label={`${v.city}, ${hhmm(v.hour)}: il furgone ${v.road ? "è in viaggio" : "è in cortile"}`} draw={(g, t) => drawYard(g, yardOf(v), t)} focus={240} spots={v.road ? [] : [{ ...spot, id: "van", label: "Apri il portellone: gli interni", onClick: () => go("interni") }]} />
      <span className="spread"><b>{v.city}</b><span className="faint">{`${hhmm(v.hour)}, ${WEATHER[v.sky]}`}</span></span>
      {says}
      {v.card ? (
        <section className="fg-card"><span className="label">Lungo la strada</span><p>{v.card.text}</p><span className="rf-row">{v.card.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void act("card", { id: o.id }).then((r) => r && sfx.van(r.bad ? "urto" : "cartolina"))} />)}</span></section>
      ) : null}
      {v.road ? (
        <section className="fg-card"><span className="spread"><b>{`${v.road.from} → ${v.road.to}`}</b><span>arriva fra <Until at={v.road.until} off={off} /></span></span><p className="dim">{v.road.ferry ? "Il furgone è nella stiva, fra un camion di arance e una giostra smontata." : "Si viaggia piano, con il finestrino abbassato. All'arrivo c'è un avviso."}</p></section>
      ) : v.here ? null : (
        <section className="fg-card"><p>{v.you ? `Tu sei a ${v.you}, il furgone è rimasto a ${v.city}. Puoi raggiungerlo, o farlo venire.` : `Sei in viaggio. Il furgone ti aspetta a ${v.city}.`}</p>{v.you ? <ActBtn label={`Fallo portare a ${v.you}`} note={fmtCr(v.tow)} why={null} onClick={() => void act("tow").then((r) => r && sfx.van("fermo"))} /> : null}</section>
      )}
      <div className="fg-two">
        <section>
          <span className="spread"><span className="label">Come sta</span><small className="faint">{`${fmtN(v.van.km)} km`}</small></span>
          <Bar label="Serbatoio" v={v.van.fuel} max={d.tank} tone={v.van.fuel > d.tank * 0.3 ? "cyan" : "red"} note={`${v.van.fuel} su ${d.tank} l`} />
          <Bar label="Motore" v={v.van.wear.motore} max={100} tone={v.van.wear.motore > 65 ? "green" : v.van.wear.motore > 35 ? "amber" : "red"} note={`${v.van.wear.motore}%`} />
          <Bar label="Gomme" v={v.van.wear.gomme} max={100} tone={v.van.wear.gomme > 65 ? "green" : v.van.wear.gomme > 35 ? "amber" : "red"} note={`${v.van.wear.gomme}%`} />
          <Bar label="Freni" v={v.van.wear.freni} max={100} tone={v.van.wear.freni > 65 ? "green" : v.van.wear.freni > 35 ? "amber" : "red"} note={`${v.van.wear.freni}%`} />
          <span className="rf-row"><button className="btn small" disabled={v.van.fuel >= d.tank || Boolean(v.road)} onClick={() => void act("fuel").then((r) => r && sfx.van("pompa"))}>Fai il pieno</button><button className={`btn small ${weak ? "primary" : ""}`} onClick={() => go("carrozzeria")}>Manutenzione</button><button className="btn small" disabled={Boolean(v.road)} onClick={() => go("strade")}>In strada</button></span>
        </section>
        <section>
          <span className="label">Chi c'è in strada</span>
          <div className="fg-folk">{v.folk.map((r) => <button key={r.id} title={r.name ?? r.trade} onClick={() => openPerson(r.id)}><FaceImg face={r.face} /><small>{r.name ?? r.trade}</small></button>)}{v.folk.length ? null : <p className="dim">Dormono tutti, o quasi.</p>}</div>
          <button className="btn small" disabled={Boolean(v.stakeWhy)} onClick={() => go("veglie")}><span>Fermati a guardare</span><small>{v.stakeWhy ?? (v.veglie === 1 ? "resta una veglia, oggi" : `restano ${v.veglie} veglie, oggi`)}</small></button>
        </section>
      </div>
      {mine.length ? <section><span className="label">A bordo, e in agenda</span><div className="ce-jobs">{mine.map((j) => <Job key={j.id} {...{ v, act, j, off }} />)}</div></section> : null}
      <section><span className="spread"><span className="label">{`Chi cerca un furgone, a ${v.city}`}</span><small className="faint">cambiano a mezzanotte, e di città in città</small></span><div className="ce-jobs">{offers.map((j) => <Job key={j.id} {...{ v, act, j, off }} />)}{offers.length ? null : <p className="dim">Qui per oggi nessun altro ha roba da spostare.</p>}</div></section>
    </div>
  );
}
function Job({ v, act, j, off }: { v: FurgoView; act: Act; j: FurgoView["jobs"][number]; off: number }) {
  const mine = j.state === "presa";
  return (
    <article className={mine ? "mine" : ""}>
      <div className="ce-from"><button className="ce-face" title={j.client.name} onClick={() => openPerson(j.client.id)}><FaceImg face={j.client.face} /></button><div><b>{j.client.name}</b><p>{j.text}</p></div></div>
      <span className="rf-row"><span className="chip violet">{JOB_KIND[j.kind]}</span>{j.to !== j.from ? <span className="chip cyan">{`verso ${j.to}`}</span> : null}{j.cells ? <span className="chip amber">{j.cells === 1 ? "una casella libera" : `${j.cells} caselle libere`}</span> : null}{j.need ? <small className="dim">{j.need}</small> : null}</span>
      {j.target ? <div className="ce-to"><FaceImg face={j.target.face} /><span><b>{j.target.name}</b><small className="dim">{`${j.target.trade}, ${j.target.city}`}</small></span></div> : null}
      <span className="spread"><small className="faint">{mine ? "scade fra " : "vale ancora "}<Until at={j.until} off={off} /></small><b className="t-amber">{fmtCr(j.cr)}</b></span>
      {mine ? <button className="btn small" onClick={() => void act("job", { id: j.id })}>Lascialo a qualcun altro</button> : <button className="btn" disabled={Boolean(j.why) || !v.here} onClick={() => void act("job", { id: j.id }).then((r) => r && sfx.van("monta"))}><span>Ci penso io</span>{j.why || !v.here ? <small>{j.why ?? "il furgone è altrove"}</small> : null}</button>}
    </article>
  );
}

// ------------------------------------------------------------------ le strade
let lastRoad: string | null = null;
const mins = (ms: number) => { const m = Math.max(1, Math.round(ms / 60_000)); return m === 1 ? "un minuto" : `${m} minuti`; };
function Roads(p: P) {
  const { v, act, says } = p;
  const [id, setId] = useState<string | null>(lastRoad);
  const r: RoadView | undefined = v.roads.find((x) => x.id === id) ?? v.roads[0];
  const pick = (x: string) => (sfx.van("tasto"), setId((lastRoad = x)));
  const jobs = r ? v.jobs.filter((j) => j.state === "presa" && j.to === r.to) : [];
  return (
    <div className="panel-body list trip-body rf-body">
      <RoadMap v={v} pick={r?.id ?? null} onPick={pick} />
      <span className="rf-row fg-legend"><small className="k-here">da qui</small><small className="k-done">già fatte</small><small className="k-sea">traghetti</small></span>
      {says}
      {v.road ? <p className="t-amber">{`Il furgone è in viaggio per ${v.road.to}.`}</p> : null}
      {r ? (
        <section className="fg-road">
          <span className="spread"><b className="fg-title">{`${v.city} → ${r.to}`}</b><span className="rf-row">{r.done ? <span className="chip amber">già fatta</span> : <span className="chip green">strada nuova</span>}{r.sticker ? null : <span className="chip violet">un adesivo in più</span>}</span></span>
          <p className="dim"><b>{r.name}</b>{r.lands.map((l) => LAND_NAME[l]).filter((x, i, l) => l.indexOf(x) === i).map((x) => <Fragment key={x}> · <span>{x}</span></Fragment>)}</p>
          <dl className="rf-stats"><div><dt>Distanza</dt><dd>{`${fmtN(r.km)} km`}</dd></div><div><dt>Là adesso</dt><dd>{`${hhmm(r.hour)}, ${WEATHER[r.sky]}`}</dd></div>{r.ferry ? <div><dt>Biglietto</dt><dd>{fmtCr(r.cr)}</dd></div> : <div><dt>Carburante</dt><dd>{`${r.litres} l su ${v.van.fuel}`}</dd></div>}{jobs.length ? <div><dt>A bordo per laggiù</dt><dd>{fmtN(jobs.length)}</dd></div> : null}</dl>
          <span className="rf-row">
            {r.ferry ? null : <ActBtn label="Guida tu" note="un paio di minuti al volante" why={r.why} onClick={() => void act("drive", { id: r.id })} />}
            <ActBtn label={r.ferry ? "Imbarca il furgone" : "Vai con calma"} note={mins(r.easy)} why={r.why} onClick={() => void act("easy", { id: r.id }).then((x) => x && sfx.van("avvia"))} />
          </span>
        </section>
      ) : <p className="dim">Da qui non parte nessuna strada.</p>}
      <section><span className="spread"><span className="label">{`Tutte le strade da ${v.city}`}</span><small className="faint">{v.roads.length}</small></span>
        <div className="fg-roads">{v.roads.map((x) => <button key={x.id} className={r?.id === x.id ? "on" : ""} aria-pressed={r?.id === x.id} onClick={() => pick(x.id)}><b>{x.to}</b><small className="dim">{x.ferry ? `traghetto, ${fmtCr(x.cr)}` : `${fmtN(x.km)} km, ${x.litres} l`}</small><small className={x.done ? "t-amber" : "t-green"}>{x.done ? "già fatta" : "nuova"}</small></button>)}</div>
      </section>
    </div>
  );
}

