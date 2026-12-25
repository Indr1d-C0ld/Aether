// Una causa prima dell'udienza: da che parte stare, che cosa si sa, le mosse di preparazione, chi ti affianca, come ti vesti.
import { useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { LAWYERS, PREP, PREP_IDS, SUITS, SUIT_IDS, type CaseView, type LawyerId, type PrepId } from "../../../shared/court.ts";
import { sfx } from "../audio.ts";
import { Pips } from "./AgencyBits.tsx";
import { Left } from "./BenchBits.tsx";
import { Grade, Ico, Judge, Jury, Lawyer, Person, temperName, type P } from "./CourtBits.tsx";
import { ActBtn, FaceImg } from "./Crowd.tsx";

let lastLawyer: LawyerId = "a01";
export function CasePage({ v, act, says, ctx, c, back }: P & { c: CaseView; back: () => void }) {
  const [lawyer, setLawyer] = useState<LawyerId>(v.lawyers.find((l) => l.id === lastLawyer)?.ok ? lastLawyer : "a01");
  const [pick, setPick] = useState<"scambio" | "amico" | null>(null);
  const cr = ctx.state.me.credits;
  const off = v.now - Date.now();
  const own = v.own?.id === c.id ? v.own : null;
  const L = LAWYERS[lawyer];
  const why = (id: PrepId) => {
    const d = PREP[id];
    const max = d.max + (id === "scambio" && v.book.won >= LAWYERS.a09.need ? 1 : 0);
    return c.prep[id] >= max ? "già fatto" : c.moves < 1 ? "non c'è più tempo" : cr < d.cost ? `servono ${fmtCr(d.cost)}` : id === "amico" && !c.friends.length ? "nessuno si fida abbastanza di te" : id === "sgambetto" && c.kind === "celebre" ? "troppi occhi su questa causa" : null;
  };
  const doPrep = (id: PrepId, more: Record<string, unknown> = {}) => void act("prep", { id: c.id, do: id, ...more }).then((r) => { if (r) sfx.court(r.bad ? "sbaglio" : id === "sonno" ? "tasto" : "carta"), setPick(null); });
  const suitCare = (l: string[]) => l.map(temperName).join(", ");
  return (
    <div className="panel-body list trip-body rf-body">
      <span className="rf-row"><button className="btn small" onClick={() => (sfx.click(), back())}>Torna in corridoio</button></span>
      <section>
        <span className="spread"><b className="tb-title">{c.title}</b><span className="rf-row"><Grade n={c.grade} />{c.kind === "mio" ? <span className="chip red">la tua causa</span> : <span className="chip amber">{`fino a ${fmtCr(Math.round(c.pay * 1.15))}`}</span>}<small className="faint">resta <Left at={c.until} off={off} /></small></span></span>
        <p>{c.text}</p>
        {c.kind === "mio" ? null : <Person w={c.accused} note={<small className="t-red">{`accusa: ${c.crime}`}</small>} />}
        {c.charges.length ? <ul className="tb-charges">{c.charges.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
      </section>
      {says}
      {own ? (
        <section className="tb-two">
          <div>
            <span className="label">Che cosa c'è in gioco</span>
            <ul className="tb-charges">{own.seized.credits ? <li>{fmtCr(own.seized.credits)}</li> : null}{own.seized.files ? <li>{own.seized.files === 1 ? "un file" : `${own.seized.files} file`}</li> : null}{own.seized.chip ? <li>{`il chip «${own.seized.chip}»`}</li> : null}{own.seized.hw.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="dim">Con l'assoluzione torna tutto. Chi non si presenta perde il sequestro, e basta: peggio di così non va.</p>
          </div>
          {own.plea ? (
            <div>
              <span className="label">L'accusa propone un accordo</span>
              <p>{`Niente processo, e ti restituiscono il ${Math.round(own.plea.back * 100)}% dei crediti e dei file.`}</p>
              <span className="rf-row">
                <button className="btn" onClick={() => void act("plea", { do: "firma" }).then((r) => { if (r) sfx.court("firma"), back(); })}>Firma</button>
                <ActBtn label="Chiedi di più" note={`riesce ${Math.round(own.plea.odds * 100)} volte su 100, se no scende`} why={own.plea.tries < 1 ? "è l'ultima offerta" : null} onClick={() => void act("plea", { do: "alza" }).then((r) => r && sfx.court(r.bad ? "martello" : "firma"))} />
              </span>
            </div>
          ) : null}
        </section>
      ) : null}
      {!c.side ? (
        <section>
          <span className="label">Da che parte stai?</span>
          <p className="dim">Con la difesa si smontano i testimoni dell'accusa, con l'accusa quelli della difesa. Come sono andate davvero le cose, si sa solo dopo.</p>
          <span className="rf-row tb-sides">
            <ActBtn label="Difendi" note={`${c.accused.name} te ne sarà riconoscente`} why={null} onClick={() => void act("take", { id: c.id, side: "difesa" }).then((r) => r && sfx.court("timbro"))} />
            <ActBtn label="Accusa" note="parli per la città" why={null} onClick={() => void act("take", { id: c.id, side: "accusa" }).then((r) => r && sfx.court("timbro"))} />
          </span>
        </section>
      ) : (
        <>
          <section>
            <span className="spread"><span className="label">{c.side === "difesa" ? "Prepara la difesa" : "Prepara l'accusa"}</span><span className="rf-row"><small className="faint">mosse</small><Pips n={c.moves} max={c.movesMax} tone="amber" label={`Mosse rimaste: ${c.moves} su ${c.movesMax}`} /></span></span>
            <div className="tb-prep">
              {PREP_IDS.map((id) => { const w = why(id), d = PREP[id]; return (
                <button key={id} disabled={Boolean(w)} className={pick === id ? "on" : ""} onClick={() => (id === "scambio" || id === "amico" ? (sfx.court("tasto"), setPick(pick === id ? null : id)) : doPrep(id))}>
                  <Ico id={`p:${id}`} k={2} /><span><b>{d.label}</b><small className="dim">{d.what}</small><small className={w ? "faint" : "t-amber"}>{w ?? (d.cost ? fmtCr(d.cost) : "gratis")}</small></span>
                </button>
              ); })}
            </div>
            {pick === "amico" ? <div className="tb-friends"><small className="dim">Chi vuoi chiamare?</small>{c.friends.map((f) => <button key={f.id} onClick={() => doPrep("amico", { pid: f.id })}><FaceImg face={f.face} /><b>{f.name}</b></button>)}</div> : null}
            {pick === "scambio" ? <p className="t-amber">Tocca chi vuoi mandare a casa.</p> : null}
          </section>
          <section>
            <span className="spread"><span className="label">La giuria</span><small className="faint">sette persone della città: ne servono quattro</small></span>
            <Jury l={c.jury} {...(pick === "scambio" ? { pick: (i: number) => doPrep("scambio", { i }) } : {})} />
          </section>
          {c.roster ? (
            <section>
              <span className="label">Chi salirà a testimoniare</span>
              <div className="tb-roster">{c.roster.map((r) => <Person key={r.who.id} w={r.who} note={<small className="t-cyan">{`si parlerà di: ${r.about.join(", ")}`}</small>} />)}</div>
            </section>
          ) : null}
          <Judge id={c.judge} />
          <section>
            <span className="label">Chi ti affianca</span>
            <div className="tb-lawyers">
              {v.lawyers.map(({ id, ok, wins }) => { const l = LAWYERS[id]; return (
                <button key={id} className={lawyer === id ? "on" : ""} disabled={!ok} aria-pressed={lawyer === id} onClick={() => (sfx.court("tasto"), setLawyer((lastLawyer = id)))}>
                  <Lawyer id={id} wins={wins} note={<small className={ok ? "t-amber" : "faint"}>{ok ? (l.fee ? fmtCr(l.fee) : "gratis") : `dopo ${l.need} vittorie`}</small>} />
                </button>
              ); })}
            </div>
            <div className="tb-bio"><p>{L.bio}</p><p><b className="t-cyan">{L.power}</b>: <span>{L.does}</span></p></div>
          </section>
          <section>
            <span className="label">Come ti presenti</span>
            <div className="tb-suits">
              {SUIT_IDS.map((id) => { const s = SUITS[id], mine = v.suits.includes(id); return (
                <button key={id} className={v.suit === id ? "on" : ""} aria-pressed={v.suit === id} disabled={!mine && cr < s.cost} onClick={() => void act("suit", { id }).then((r) => r && sfx.court("tasto"))}>
                  <Ico id={`s:${id}`} k={2} /><span><b>{s.label}</b><small className="dim">{s.note}</small>{mine ? null : <small className="t-amber">{fmtCr(s.cost)}</small>}</span>
                </button>
              ); })}
            </div>
            {SUITS[v.suit].likes.length ? <p className="dim">{`Piace a: ${suitCare(SUITS[v.suit].likes)}. Indispone: ${suitCare(SUITS[v.suit].hates)}.`}</p> : null}
          </section>
          <section className="tb-start">
            <button className="btn primary" disabled={Boolean(v.hearing) || cr < L.fee} onClick={() => void act("start", { id: c.id, lawyer }).then((r) => r && sfx.court("porta"))}><span>Entra in aula</span><small>{v.hearing ? "un'altra udienza è già cominciata" : cr < L.fee ? `per ${L.name} servono ${fmtCr(L.fee)}` : `con ${L.name}${L.fee ? `, ${fmtCr(L.fee)}` : ""}`}</small></button>
          </section>
        </>
      )}
    </div>
  );
}
