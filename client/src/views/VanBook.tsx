// Il registro del furgone: viaggi e veglie uno per uno con le loro curve, le strade, i paesaggi, i modelli, i conti.
import { useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import type { Land } from "../../../shared/travel.ts";
import { JOB_KIND, MODELS, ROADS, SENSES, SENSE_IDS, SPOTS, type JobKind, type ModelId, type SpotId } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { Bar } from "./PhoneBits.tsx";
import { fmtN } from "./Travel.tsx";
import { LAND_NAME, RoadMap, secs, SpeedTrace, Trace, type P } from "./VanBits.tsx";
import { driveRows } from "./VanDrive.tsx";

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const HOW = { guida: "al volante", calma: "con calma", traghetto: "in traghetto" } as const;
const ENDS = { via: "via senza rumore", alba: "fino all'alba", bruciato: "riconosciuti" } as const;
export function VanLog({ v, says }: P) {
  const b = v.book;
  const [trip, setTrip] = useState<number | null>(null);
  const [st, setSt] = useState<number | null>(null);
  const dl = (l: [string, string][]) => <dl className="rf-stats">{l.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>;
  const top = <K extends string>(q: Partial<Record<K, number>>) => (Object.entries(q) as [K, number][]).sort((x, y) => y[1] - x[1]);
  const bars = <K extends string>(q: Partial<Record<K, number>>, name: (k: K) => string, tone: string, note: (n: number) => string = fmtN) => { const l = top(q); return l.map(([k, n]) => <Bar key={k} label={name(k)} v={n} max={l[0]![1]} tone={tone} note={note(n)} />); };
  const last = b.trips.filter((t) => t.r).slice(0, 12).reverse();
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">I viaggi</span><small className="faint">si aprono: c'è la scatola nera</small></span>
        {b.trips.length ? <div className="ce-past">{b.trips.map((t) => (
          <article key={t.at}>
            <button aria-expanded={trip === t.at} disabled={!t.r} onClick={() => (sfx.click(), setTrip(trip === t.at ? null : t.at))}><b className={`fg-mark ${t.r ? (t.r.score >= 85 ? "t-green" : t.r.score >= 40 ? "t-amber" : "t-red") : "faint"}`}>{t.r ? t.r.score : "·"}</b><span><b>{`${t.from} → ${t.to}`}</b><small className="dim">{`${MODELS[t.model].label}, ${fmtN(t.km)} km, ${HOW[t.how]}`}</small></span>{t.r ? <span className="fg-spark"><SpeedTrace r={t.r} /></span> : null}</button>
            {trip === t.at && t.r ? <div className="fg-black"><SpeedTrace r={t.r} />{dl(driveRows(t.r))}</div> : null}
          </article>
        ))}</div> : <p className="dim">Il primo viaggio finisce qui, chilometro per chilometro.</p>}
      </section>
      <section>
        <span className="spread"><span className="label">Le veglie</span><small className="faint">la curva è l'attenzione della via</small></span>
        {b.stakes.length ? <div className="ce-past">{b.stakes.map((t) => (
          <article key={t.at} className={t.how === "bruciato" ? "smascherato" : ""}>
            <button aria-expanded={st === t.at} onClick={() => (sfx.click(), setSt(st === t.at ? null : t.at))}><b className={`fg-mark ${t.full ? "t-green" : "faint"}`}>{t.full}</b><span><b>{`${SPOTS[t.spot].label}, ${t.city}`}</b><small className="dim">{`${secs(t.turns * 15)} ore, ${t.seen === 1 ? "una persona" : `${t.seen} persone`}, ${ENDS[t.how]}`}</small></span><span className="fg-spark"><Trace l={t.trace.length > 1 ? t.trace : [0, 0]} max={100} tone={t.how === "bruciato" ? "red" : "green"} label="L'attenzione" unit="%" line={75} /></span></button>
            {st === t.at ? <div className="fg-black"><Trace l={t.trace.length > 1 ? t.trace : [0, 0]} max={100} tone={t.how === "bruciato" ? "red" : "green"} label="L'attenzione" unit="%" line={75} />{dl([["Attenzione più alta", `${Math.max(0, ...t.trace)}%`], ["Attenzione media", `${Math.round(t.trace.reduce((x, y) => x + y, 0) / Math.max(1, t.trace.length))}%`], ["Ritratti completi", fmtN(t.full)], ["Persone viste", fmtN(t.seen)]])}</div> : null}
          </article>
        ))}</div> : <p className="dim">Nessuna notte in bianco, per ora.</p>}
      </section>
      <div className="trip-cols">
        <section>
          <span className="label">La strada</span>
          {dl([["Chilometri", fmtN(b.km)], ["Viaggi al volante", fmtN(b.drives)], ["Viaggi con calma", fmtN(b.easy)], ["Traghetti", fmtN(b.ferries)], ["Tempo alla guida", secs(b.secs)], ["Il viaggio migliore", b.best ? `${b.best} su 100` : "—"], ["Senza un graffio", `${fmtN(b.clean)} (${pct(b.clean, b.drives)})`], ["Punta", b.peak ? `${b.peak} km/h` : "—"], ["Urti", fmtN(b.hits)], ["Sfiorati", fmtN(b.near)], ["Cartoline al volo", fmtN(b.cards)], ["Clacson", fmtN(b.horn)], ["Multe", fmtN(b.fines)], ["Rimasti a piedi", fmtN(b.broke)], ["Litri bruciati", fmtN(Math.round(b.litres))], ["Incontri per strada", fmtN(b.cards2)]])}
          <span className="label">Le notti ferme</span>
          {dl([["Veglie", fmtN(b.veglie)], ["Ore passate a guardare", secs(b.turns * 15)], ["Ritratti completi", fmtN(b.full)], ["Persone diverse", fmtN(b.people.length)], ["Hanno bussato", fmtN(b.knocks)], ["Ci hanno creduto", `${fmtN(b.fooled)} (${pct(b.fooled, b.knocks)})`], ["Guardia schivata", fmtN(b.dodged)], ["Riconosciuti", `${fmtN(b.burnt)} (${pct(b.burnt, b.veglie)})`]])}
          <span className="label">L'officina</span>
          {dl([["Lavaggi", fmtN(b.washes)], ["Verniciature", fmtN(b.paints)], ["Carri attrezzi", fmtN(b.tows)], ["Guadagnato", fmtCr(b.earned)], ["Speso", fmtCr(b.spent)]])}
          <div className="oa-sub"><span className="label">Il diario di bordo</span>{b.log.length ? <ul className="ag-log">{b.log.slice(0, 24).map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagine bianche.</p>}</div>
        </section>
        <div className="trip-side">
          <section><span className="spread"><span className="label">Le strade fatte</span><small className="faint">{`${b.roads.length} su ${ROADS.length}`}</small></span><RoadMap v={v} pick={null} onPick={() => undefined} /></section>
          {last.length > 1 ? <section><span className="label">Gli ultimi punteggi</span><div className="oa-bars day">{last.map((t) => <i key={t.at} style={{ height: `${Math.max(3, t.r!.score)}%` }} title={`${t.from} → ${t.to}: ${t.r!.score}`} />)}</div></section> : null}
          {top(b.lands).length ? <section><span className="label">I paesaggi attraversati</span>{bars<Land>(b.lands, (k) => LAND_NAME[k], "green")}</section> : null}
          {top(b.byModel).length ? <section><span className="label">Chilometri per furgone</span>{bars<ModelId>(b.byModel, (k) => MODELS[k].label, "cyan", (n) => `${fmtN(n)} km`)}</section> : null}
          {b.veglie ? <section><span className="label">Che cosa hai raccolto</span>{SENSE_IDS.map((k) => <Bar key={k} label={SENSES[k].label} v={b.signs[k]} max={Math.max(1, ...SENSE_IDS.map((x) => b.signs[x]))} tone="violet" note={fmtN(b.signs[k])} />)}</section> : null}
          {top(b.spots).length ? <section><span className="label">Dove hai parcheggiato</span>{bars<SpotId>(b.spots, (k) => SPOTS[k].label, "amber")}</section> : null}
          {top(b.jobs).length ? <section><span className="label">I lavori</span>{bars<JobKind>(b.jobs, (k) => JOB_KIND[k], "green")}</section> : null}
        </div>
      </div>
    </div>
  );
}
