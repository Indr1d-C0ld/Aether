// Il meteo: la caccia ai temporali e le allerte delle città.
import { useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { cellAt, CH_TURNS, CH_W, chaseScore, coreDist, DENTS, FILM, HANDS, PROBES, reach, shotOf } from "../../../shared/sky.ts";
import { sfx } from "../audio.ts";
import { CACCIA_H, CACCIA_W, CX, CY, drawCaccia, VISTA } from "../sky-art.ts";
import { Live } from "./BenchBits.tsx";
import { hazard, Level, Wx, type P } from "./Sky.tsx";
import { useWide } from "./Travel.tsx";

export function Hunt({ v, act, says }: P) {
  const c = v.chase, f = v.chaseFrom, on = Boolean(c && !c.over), [seen, setSeen] = useState(false);
  if (c && f && (on || !seen)) return <Field v={v} act={act} says={says} c={c} f={f} done={() => setSeen(true)} />;
  return (
    <>
      {says}
      <p className="dim">Un temporale si insegue da lontano, su strada, tenendolo davanti. Due sonde da lasciare dove passerà, tre foto, quattordici turni. Non passarci sotto.</p>
      <dl className="rg-tiles"><div><dt>cacce rimaste oggi</dt><dd>{v.chasesLeft}</dd></div><div><dt>la caccia migliore</dt><dd>{v.best ? `${v.best} su 100` : "ancora nessuna"}</dd></div></dl>
      <section>
        <span className="label">Dove sta succedendo</span>
        <ul className="sk-storms">{v.storms.map((s) => <li key={s.id}>
          <Wx w={s.w} /><span><b>{s.tape ? `Nastro d'archivio: ${s.city}` : s.city}</b><small className="dim">{s.tape ? (s.seen ? "Già visto. Si può rivedere per allenarsi, senza paga: fra un paio d'ore ne arriva un altro." : "Un temporale di anni fa, registrato bene. Si rivive gratis, rende meno.") : `${WEATHER[s.w]}, raffiche a ${s.wind} km/h, ${s.km} km da qui`}</small>{s.name ? <small className="t-red">{`Fa parte della tempesta ${s.name}`}</small> : null}</span>
          <button className="btn primary" disabled={(!s.tape && !v.chasesLeft) || v.credits < s.cost} onClick={() => { setSeen(false); void act("chase", { id: s.id }).then((r) => r && sfx.sky(s.tape ? "tasto" : "motore")); }}>{s.cost ? `Parti, ${fmtCr(s.cost)}` : s.tape ? (s.seen ? "Rivedi il nastro" : "Guarda il nastro") : "Parti"}</button>
        </li>)}</ul>
        {v.storms.length === 1 ? <p className="faint">Nessun temporale a portata di gomme. Il cielo cambia: ripassa fra qualche ora.</p> : null}
      </section>
    </>
  );
}
function Field({ v, act, says, c, f, done }: Pick<P, "v" | "act" | "says"> & { c: NonNullable<P["v"]["chase"]>; f: NonNullable<P["v"]["chaseFrom"]>; done: () => void }) {
  const wide = useWide(), d = coreDist(c), here = cellAt(c, ...c.me), s = chaseScore(c), pts = shotOf(c), safe = here === "ponte" || here === "paese", on = !c.over;
  const step = (p: Record<string, unknown>) => act("step", p).then((r) => { if (!r) return; const n = r.view.chase!; sfx.sky(n.over === "fermo" ? "male" : n.over ? "bene" : n.hail || n.dents > c.dents ? "grandine" : p.k === "foto" ? "scatto" : p.k === "sonda" ? "sonda" : p.k === "vai" ? "motore" : "tuono"); });
  const spots = on ? [...reach(c).keys()].filter((i) => i !== c.me[1] * CH_W + c.me[0]).map((i) => { const x = i % CH_W, y = Math.floor(i / CH_W); return { id: `c${i}`, x: x * CX, y: VISTA + y * CY, w: CX, h: CY, tone: "sk-go", label: `Vai alla casella ${x + 1}, ${y + 1}`, onClick: () => void step({ k: "vai", x, y }) }; }) : [];
  return (
    <>
      <span className="spread"><b>{f.tape ? `Archivio: ${f.city}` : f.city}</b><span className="faint">{on ? `turno ${c.turn + 1} di ${CH_TURNS}` : "caccia finita"}</span></span>
      <Live w={CACCIA_W} h={CACCIA_H} focus={wide ? undefined : c.me[0] * CX + CX / 2} label="Il campo della caccia, con il temporale che avanza" draw={(g, t) => drawCaccia(g, { c, hour: f.tape ? 16 : v.hour, city: f.city, tape: f.tape, over: null }, t)} spots={spots} className="sk-field" />
      {says}
      {on ? <>
        <span className="rg-pills sk-moves">
          <button className="btn primary" disabled={!c.film} onClick={() => void step({ k: "foto" })}>{`Fotografa: ${pts} su 20`}</button>
          <button className="btn" disabled={!c.probes || c.put.some((p) => p.x === c.me[0] && p.y === c.me[1])} onClick={() => void step({ k: "sonda" })}>Lascia una sonda</button>
          <button className="btn" onClick={() => void step({ k: "aspetta" })}>Aspetta</button>
          <button className="btn danger" onClick={() => void step({ k: "via" })}>Torna a casa</button>
        </span>
        <p className={d < 2.1 && !safe ? "t-red" : "dim"}>{d < 1.05 ? "Ci sei sotto. Non è una metafora." : d < 2.1 ? (safe ? "È vicinissimo, ma qui c'è un tetto." : "Troppo vicino: se resti qui, grandina.") : d < 3.5 ? "La distanza giusta per una foto." : d < 5.5 ? "Si vede bene, da qui." : "Ancora lontano."}</p>
        <p className="faint">{`Foto ${c.film} su ${FILM} · sonde ${c.probes} su ${PROBES} · ammaccature ${c.dents} su ${DENTS}. I cerchi arancioni dicono dove andrà, se non cambia idea.`}</p>
      </> : <section>
        <dl className="rg-tiles"><div><dt>in tutto</dt><dd>{`${s.pts} su 100`}</dd></div><div><dt>sonde</dt><dd>{`${s.sonde} su 45`}</dd></div><div><dt>foto</dt><dd>{`${s.foto} su 40`}</dd></div><div><dt>carrozzeria</dt><dd>{`${s.intera} su 15`}</dd></div></dl>
        <button className="btn primary" onClick={() => (sfx.sky("tasto"), done())}>Scegli un altro temporale</button>
      </section>}
    </>
  );
}

export function Alerts({ v, act, says }: P) {
  return (
    <>
      {says}
      <p className="dim">{`Quando il tempo fa sul serio, una città ha bisogno di mani. Le tue, oggi: ${v.hands} su ${HANDS}. Se nessuno si muove e l'allerta è rossa, va via la luce.`}</p>
      {v.alerts.length ? v.alerts.map((a) => { const k = Math.min(100, (100 * a.help) / a.goal), ok = a.help >= a.goal; return (
        <article key={a.id} className={`rg-sheet sk-alert l${a.level}`}>
          <span className="spread"><b>{a.city}</b><Level n={a.level} /></span>
          <span className="spread"><span>{`Per ${hazard(a.kind)}${a.name ? `: è ${a.name}` : ""}`}</span><small className="faint">{a.folk ? `gli abitanti ci mettono ${a.folk}` : "per ora sono soli"}</small></span>
          <span className="rg-bar" role="img" aria-label={`Aiuto raccolto: ${a.help} su ${a.goal}`}><i style={{ width: `${Math.max(1, k)}%`, background: ok ? "#4affa0" : "#1fa8c9" }} /></span>
          <span className="spread"><span className={ok ? "t-green" : ""}>{ok ? "La città è pronta" : `${a.help} su ${a.goal}`}</span>{a.mine ? <span className="t-cyan">{`il tuo aiuto: ${a.mine}`}</span> : null}</span>
          <ul className="sk-deeds">{a.deeds.map((d) => <li key={d.id} className={d.greedy ? "greedy" : ""}><button disabled={Boolean(d.why)} onClick={() => void act("deed", { id: a.id, deed: d.id }).then((r) => r && sfx.sky(r.bad ? "male" : d.greedy ? "tasto" : "bene"))}><span>{d.label}</span><small className={d.greedy ? "t-amber" : "t-green"}>{d.greedy ? "ci guadagni tu" : `+${d.pts}`}</small>{d.cost ? <small className="dim">{fmtCr(d.cost)}</small> : null}{d.why ? <small className="faint">{d.why}</small> : null}</button></li>)}</ul>
        </article>); }) : <p className="sk-calm">Nessuna allerta in tutto il mondo. Goditela.</p>}
      {v.past.length ? <section><span className="label">Dove hai dato una mano</span><ul className="sk-bets">{v.past.map((p) => <li key={`${p.city}${p.at}`} className={p.ok ? "ok" : "ko"}><b>{p.city}</b><small className="faint">{`per ${hazard(p.kind)}`}</small><span>{p.ok ? "ha retto" : "non è bastato"}</span><span className="t-cyan">{`il tuo aiuto: ${p.mine}`}</span></li>)}</ul></section> : null}
    </>
  );
}
