// Il rapporto: quattro domande, una parola che dice quanto se ne è sicuri, una prova. E com'è andata a finire.
import { useEffect, useMemo, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { ADVICE_IDS, ADVICES, ASK_IDS, ASKS, BOH, SEND_IDS, SENDS, WORD_IDS, WORDS, worthOf, type AdviceId, type AskId, type Claim, type Practice, type SendId, type WordId } from "../../../shared/sala.ts";
import { sfx } from "../audio.ts";
import { CU_H, CU_W, drawCurve } from "../sala-paper.ts";
import { Desk, Focus, Head, None, optName, Rare, Sheet, signed, Stars, type P } from "./SalaBits.tsx";
import { Proofs } from "./SalaCork.tsx";
import { Gains, Until } from "./Travel.tsx";

type Draft = { claims: Record<AskId, Claim>; advice: AdviceId | null; to: SendId };
const drafts: Record<string, Draft> = {}, blank = (): Draft => ({ claims: { chi: null, dove: null, cosa: null, quando: null }, advice: null, to: "cliente" });
const pts = (n: number) => (Math.abs(n) === 1 ? `${signed(n)} punto` : `${signed(n)} punti`);
function Write({ p, act, v, go, pid, setPid, off }: P & { p: Practice }) {
  const [d, setD] = useState<Draft>(() => drafts[p.id] ?? blank()), [open, setOpen] = useState<AskId | null>("chi"), put = (x: Partial<Draft>) => setD((o) => (drafts[p.id] = { ...o, ...x })), claim = (k: AskId, c: Claim) => put({ claims: { ...d.claims, [k]: c } }), n = ASK_IDS.filter((k) => d.claims[k]).length; void pid;
  return (
    <>
      <section><span className="label">Il foglio nella macchina</span><p className="dim">Per ogni cosa: che cosa pensi, e quanto ne sei sicuro. Chi dice «quasi certo» e sbaglia paga caro. «Non lo so» vale poco, ma non è mai sbagliato.</p>
        <div className="ls-form">{ASK_IDS.map((k) => { const c = d.claims[k], ask = p.asks.find((x) => x.id === k)!, on = open === k, pf = p.proofs.filter((x) => x.ask === k), w = (x: number) => Math.round(x * ASKS[k].weight); return (
          <article key={k} className={on ? "on" : ""}><button className="ls-ask" aria-expanded={on} onClick={() => (setOpen(on ? null : k), sfx.sala("tasto"))}><b>{ASKS[k].label}</b><span>{c ? <><span className="ls-said">{optName(p, k, c.opt)}</span><small className="t-amber">{WORDS[c.word].label}</small></> : <span className="dim">non lo so</span>}</span></button>
            {on ? <div className="ls-inside"><ul className="tf-opts"><li><button className={c ? "" : "on"} aria-pressed={!c} onClick={() => (claim(k, null), sfx.sala("togli"))}><b>Non lo so</b><small className="dim">{pts(w(BOH))}, comunque vada</small></button></li>{ask.opts.map((o) => <li key={o.id}><button className={c?.opt === o.id ? "on" : ""} aria-pressed={c?.opt === o.id} onClick={() => (claim(k, { opt: o.id, word: c?.word ?? "probabile", proof: c?.proof ?? pf.find((x) => x.strong)?.id ?? pf[0]?.id ?? null }), sfx.sala("scatto", 4))}><b>{o.label}</b>{o.note ? <small className="dim">{o.note}</small> : null}</button></li>)}</ul>
              {c ? <><span className="label">Quanto ne sei sicuro</span><div className="ls-words" role="group" aria-label="Quanto ne sei sicuro">{WORD_IDS.map((x) => <button key={x} className={`btn small ${c.word === x ? "on" : ""}`} aria-pressed={c.word === x} onClick={() => (claim(k, { ...c, word: x }), sfx.sala("scatto", WORD_IDS.indexOf(x)))}>{WORDS[x].label}<small>{`${Math.round(WORDS[x].p * 100)}%`}</small></button>)}</div>
                <p className="ls-worth"><span className="t-green">{`se è vero: ${pts(w(worthOf(c.word, true)))}`}</span><span className="t-red">{`se è falso: ${pts(w(worthOf(c.word, false)))}`}</span></p>
                <span className="label">La prova che alleghi</span><ul className="tf-opts ls-pf"><li><button className={c.proof ? "" : "on"} aria-pressed={!c.proof} onClick={() => claim(k, { ...c, proof: null })}><b>Nessuna</b><small className="dim">Ti pagano un po' meno.</small></button></li>{pf.map((x) => <li key={x.id}><button className={c.proof === x.id ? "on" : ""} aria-pressed={c.proof === x.id} onClick={() => (claim(k, { ...c, proof: x.id }), sfx.sala("spillo", 1))}><span>{x.text}</span>{x.odd ? <small className="t-red">{x.odd}</small> : x.strong ? <small className="t-green">pesa molto</small> : null}</button></li>)}</ul></> : null}</div> : null}
          </article>); })}</div></section>
      <section><span className="label">Che cosa ne facciamo</span><ul className="tf-opts">{ADVICE_IDS.map((x) => <li key={x}><button className={d.advice === x ? "on" : ""} aria-pressed={d.advice === x} onClick={() => (put({ advice: x }), sfx.sala("scatto", 6))}><b>{ADVICES[x].label}</b><small className="dim">{ADVICES[x].note}</small></button></li>)}</ul></section>
      <section><span className="label">A chi va</span><ul className="tf-opts">{SEND_IDS.map((x) => <li key={x}><button className={d.to === x ? "on" : ""} aria-pressed={d.to === x} onClick={() => (put({ to: x }), sfx.sala("scatto", 8))}><b>{SENDS[x].label}</b><small className="dim">{SENDS[x].note}</small></button></li>)}</ul></section>
      <section className="rg-sheet"><b>{n === 0 ? "Quattro volte «non lo so»" : n === 4 ? "Quattro risposte su quattro" : n === 1 ? "Una risposta, e tre «non lo so»" : `${n} risposte, il resto «non lo so»`}</b><small className="dim">{`Se il lavoro è fatto bene, la paga è di ${fmtCr(p.pay)}. Com'è andata si saprà fra `}<Until at={p.due} off={off} /></small><button className="btn primary" disabled={!d.advice || !p.rolls} onClick={() => void act("send", { pid: p.id, to: d.to, advice: d.advice, claims: d.claims }).then((r) => { if (!r) return; sfx.sala("scrivi"), delete drafts[p.id]; const nx = v.practices.find((x) => x.id !== p.id && !x.sent); setPid(nx?.id ?? null); })}>{!p.rolls ? "Prima serve almeno un rotolo" : d.advice ? "Firma e spedisci" : "Scegli che cosa ne facciamo"}</button></section>
      <Mates act={act} p={p} v={v} /><section><span className="label">Le prove raccolte</span>{p.proofs.length ? <Proofs p={p} /> : <p className="dim">Non ce ne sono ancora. Si può scrivere lo stesso, ma è tirare a indovinare.</p>}<button className="btn small" onClick={() => go("sughero", p.id)}>Torna al sughero</button></section>
    </>
  );
}
function Mates({ v, p, act }: Pick<P, "v" | "act"> & { p: Practice }) {
  return <section><span className="label">Chiedi a chi è di turno</span><ul className="ls-mates">{v.mates.map((m) => { const g = p.mates[m.pid]; return <li key={m.pid}><span><b>{m.name}</b><small className="dim">{m.note}</small><small className={m.n ? "t-amber" : "faint"}>{m.n ? `con te ha avuto ragione ${m.right} volte su ${m.n}` : "non sai ancora quanto fidarti"}</small></span>
    {g ? <q>{`${ASKS[g.ask].label}: ${g.opts.map((o) => optName(p, g.ask, o)).join(" o ")}, ${WORDS[g.word].label}.`}</q> : <button className="btn small" onClick={() => void act("mate", { pid: p.id, id: m.pid }).then((r) => r && sfx.sala("voce", m.name.length))}>Chiedi una stima (1 tacca)</button>}</li>; })}</ul></section>;
}
export function Result({ p, act, open }: { p: Practice; act: P["act"]; open: boolean }) {
  const r = p.result!; useEffect(() => { if (open && p.fresh) sfx.sala("esito", r.stars), void act("seen", { id: p.id }); }, [open, p.fresh, p.id, act, r.stars]);
  return <article className="ls-result"><header><span><b className="nu-name">{p.city}</b><Rare g={p.grade} /></span><Stars n={r.stars} /></header><p className="ls-end">{r.says}{"\n"}{r.end}</p>
    <ul className="ls-lines">{r.lines.map((l) => <li key={l.ask} className={l.right === null ? "" : l.right ? "yes" : "no"}><b>{ASKS[l.ask].label}</b><span><span>{l.claim ? <>{optName(p, l.ask, l.claim.opt)}<small className="ls-dimk">{`, ${WORDS[l.claim.word].label}`}</small></> : "non lo so"}</span>{l.right ? null : <small>{`Era: ${optName(p, l.ask, l.truth)}`}</small>}</span><small className="ls-pt">{signed(Math.round(l.worth * ASKS[l.ask].weight))}</small></li>)}</ul>{r.gains.length ? <Gains l={r.gains} /> : null}</article>;
}
export function Curve({ v }: { v: P["v"] }) {
  const id = useMemo(() => JSON.stringify(v.curve.map((c) => ({ p: WORDS[c.word].p, n: c.n, right: c.right })).sort((a, b) => a.p - b.p)), [v.curve]), used = v.curve.filter((c) => c.n); return <section><span className="label">La tua curva</span><p className="dim">Quando dici «probabile», succede davvero sette volte su dieci? I punti sulla diagonale sono parole che valgono quello che dicono. Sotto la linea: ti fidi troppo. Sopra: troppo poco.</p>
    <div className="ls-two"><Sheet w={CU_W} h={CU_H} paint={drawCurve} id={id} label="La curva delle parole usate" max={520} />{used.length ? <ul className="ls-curve">{used.map((c) => <li key={c.word}><span>{WORDS[c.word as WordId].label}</span><small className="dim">{`${c.right} su ${c.n}`}</small><small className="faint">{`dovrebbero essere ${Math.round(WORDS[c.word].p * c.n)}`}</small></li>)}</ul> : <p className="dim">È ancora vuota. Si riempie con i rapporti.</p>}</div></section>;
}
export function Report(p0: P) {
  const { v, says, pid, act, off, sel } = p0, p = v.practices.find((x) => x.id === pid && !x.sent), sent = v.practices.filter((x) => x.sent), [open, setOpen] = useState<string | null>(() => (sel && v.past.some((x) => x.id === sel) ? sel : (v.past.find((x) => x.fresh)?.id ?? null))), r = v.past.find((x) => x.id === open);
  return (
    <>
      {says}{r ? <Result key={r.id} p={r} act={act} open /> : null}
      {p ? <><Desk {...p0} /><Head p={p} off={off} /><Focus {...p0} /><Write key={p.id} {...p0} p={p} /></> : <None go={p0.go} text="Nessun rapporto da scrivere, per ora." />}
      {sent.length ? <section><span className="label">Spediti</span><ul className="ls-posts">{sent.map((x) => <li key={x.id}><span><b>{x.city}</b><small className="dim">{SENDS[x.sent!.to].label}</small></span><small className="t-amber">{"si saprà fra "}<Until at={x.due} off={off} /></small></li>)}</ul></section> : null}
      {v.past.length ? <section><span className="label">Com'è andata</span><ul className="ls-past">{v.past.map((x) => <li key={x.id}><button className={open === x.id ? "on" : ""} onClick={() => { setOpen(open === x.id ? null : x.id), sfx.sala("busta"), document.querySelector(".main")?.scrollTo(0, 0); }}><b>{x.city}</b><Stars n={x.result!.stars} /><small className="dim">{x.fresh ? "appena arrivato" : `per ${x.from}`}</small></button></li>)}</ul></section> : null}
      <Curve v={v} />
    </>
  );
}
