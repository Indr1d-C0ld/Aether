// Il tribunale: il corridoio, la bacheca delle cause, la giuria popolare, il registro. Le cause si preparano in views/CourtCase.tsx e si
// discutono in views/CourtLive.tsx.
import { useCallback, useEffect, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { JUDGES, JUDGE_IDS, LAWYERS, type CaseView, type CourtReply, type CourtView } from "../../../shared/court.ts";
import { sfx } from "../audio.ts";
import { drawHall, HALL_H, HALL_SPOTS, HALL_W, hallSeed, type HallSpot } from "../court-art.ts";
import { net } from "../net.ts";
import { Docs, Grade, Person, type Act, type P, type TbTab } from "./CourtBits.tsx";
import { CasePage } from "./CourtCase.tsx";
import { Hearing, Verdict } from "./CourtLive.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { RAW } from "../i18n.ts";
import { ActBtn, ago, FaceImg, fmtN, hhmm, Left, Live, Says, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";

const TABS: Record<Exclude<TbTab, "causa">, string> = { corridoio: "Corridoio", bacheca: "Bacheca", giuria: "Giuria", registro: "Registro" };
let lastTab: TbTab = "corridoio";
let lastCase: string | null = null;
/** Da un'altra pagina: apre il tribunale sulla scheda giusta, o sulla propria causa. */
const arrive = (tab: string) => { if (tab in TABS || tab === "causa") (lastTab = tab as TbTab), (lastCase = tab === "causa" ? "mio" : null); };

export function CourtPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("court"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<CourtView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<TbTab>(lastTab);
  const [cid, setCid] = useState<string | null>(lastCase);
  const top = () => document.querySelector(".main")?.scrollTo(0, 0);
  const go = useCallback((t: TbTab) => { sfx.click(), (lastTab = t), (lastCase = null), setSays(null), setCid(null), setTab(t), top(); }, []);
  const open = useCallback((id: string | null) => { sfx.court("carta"), (lastCase = id), setSays(null), setCid(id), top(); }, []);
  const load = useCallback(async () => { const r = await net.do("court", { cmd: "view" }, true); if (r.ok) setV((r.data as CourtReply).view); }, []);
  const pulse = ctx.state.me.court;
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(t); }, [load, pulse?.own]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("court", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as CourtReply;
    setV(x.view);
    setSays(x.says || x.gains.length ? { text: x.says, gains: x.view.verdict ? [] : x.gains, bad: x.bad } : null);
    if (x.view.verdict && cmd !== "view") top();
    return x;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go, open };
  const all = [...(v.own ? [v.own] : []), ...v.docket, v.week.c];
  const c = cid === "mio" ? v.own : cid ? all.find((x) => x.id === cid && !x.done) : null;
  const inside = v.hearing || v.verdict;
  return (
    <div className="panel trip rf ph bn ag oa ce tb">
      <div className="panel-head">
        <span className="trip-title"><b>Tribunale</b><span className="faint">{v.hearing ? "in piedi, entra la Corte" : "si prega di tacere, e di dire la verità"}</span></span>
        <span className="trip-when ag-when"><span className={v.hearing ? "t-red" : v.own ? "t-amber" : "faint"}>{v.hearing ? "udienza in corso" : v.own ? "la Corte ti aspetta" : v.city}</span><span className="faint">{hhmm(v.hour)}</span></span>
      </div>
      {!inside && !c ? (
        <div className="trip-tabs rf-tabs" role="tablist" aria-label="Tribunale">
          {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{t === "giuria" && !v.duty.done ? <span className="chip violet">1</span> : null}</button>)}
        </div>
      ) : null}
      {v.verdict ? <Verdict key={v.verdict.id + v.verdict.won} d={v.verdict} act={act} says={p.says} done={() => (setCid(null), (lastCase = null), top())} />
        : v.hearing ? <Hearing h={v.hearing} act={act} says={p.says} />
        : c ? <CasePage key={c.id} {...p} c={c} back={() => (setCid(null), (lastCase = null), setSays(null), top())} />
        : tab === "bacheca" ? <Docket {...p} />
        : tab === "giuria" ? <Duty {...p} />
        : tab === "registro" ? <Register {...p} />
        : <Hall {...p} />}
    </div>
  );
}

function CaseCard({ c, v, open, best }: { c: CaseView; v: CourtView; open: (id: string) => void; best?: number | null }) {
  const off = v.now - Date.now();
  return (
    <article className={`tb-case ${c.done ? "done" : ""}`}>
      <span className="spread"><b>{c.title}</b><Grade n={c.grade} /></span>
      <p>{c.text}</p>
      {c.kind === "mio" ? null : <Person w={c.accused} note={<small className="t-red">{c.crime}</small>} />}
      <span className="spread"><small className="faint">{c.done ? { vinta: "vinta", persa: "persa", accordo: "chiusa con un accordo" }[c.done] : <>{c.city}, resta <Left at={c.until} off={off} /></>}</small>{best != null ? <b className="t-amber">{`${best} punti`}</b> : c.kind === "mio" || c.done ? null : <span className="chip amber">{`fino a ${fmtCr(Math.round(c.pay * 1.15))}`}</span>}</span>
      {c.done ? null : <button className="btn" onClick={() => open(c.id)}>{c.side ? (c.side === "difesa" ? "Prepara la difesa" : "Prepara l'accusa") : "Apri il fascicolo"}</button>}
    </article>
  );
}

// ------------------------------------------------------------------ il corridoio
function Hall({ v, act, says, go, open }: P) {
  const off = v.now - Date.now();
  const [at, setAt] = useState<string | null>(null);
  const look = { hour: v.hour, sky: v.sky, own: Boolean(v.own), live: false, duty: !v.duty.done, people: v.docket.filter((c) => !c.done && c.accused.id).map((c) => c.accused.face), seed: hallSeed(v.city, v.week.n) };
  const first = v.own ?? v.docket.find((c) => !c.done) ?? null;
  const spots: Record<HallSpot, [string, () => void]> = {
    aula: [v.own ? "La porta dell'aula: la tua causa" : "La porta dell'aula", () => (first ? open(first.id) : go("bacheca"))], bacheca: ["La bacheca: le cause di oggi", () => go("bacheca")], panca: ["La panca: chi aspetta", () => go("bacheca")],
    attaccapanni: ["L'attaccapanni: chi ti può affiancare", () => (sfx.court("tasto"), setAt(at === "toghe" ? null : "toghe"))], giurati: ["La stanza della giuria", () => go("giuria")], sportello: ["La cancelleria: il registro", () => go("registro")],
  };
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={HALL_W} h={HALL_H} label={`Il corridoio del tribunale di ${v.city}`} draw={(g, t) => drawHall(g, look, t)} focus={240} spots={(Object.keys(HALL_SPOTS) as HallSpot[]).map((k) => ({ ...HALL_SPOTS[k], id: k, label: spots[k][0], onClick: spots[k][1] }))} />
      {says}
      {at === "toghe" ? <section><span className="label">Le toghe</span><div className="tb-lawyers read">{v.lawyers.map(({ id, ok, wins }) => { const l = LAWYERS[id]; return <article key={id} className={ok ? "" : "dim"}><FaceImg face={{ id, sex: l.sex }} /><span><b>{l.name}</b><small className="dim">{l.bio}</small><small className="t-cyan">{`${l.power}: ${l.does}`}</small><small className={ok ? "t-amber" : "faint"}>{ok ? (wins ? (wins === 1 ? "una vittoria insieme" : `${wins} vittorie insieme`) : l.fee ? fmtCr(l.fee) : "gratis") : `dopo ${l.need} vittorie`}</small></span></article>; })}</div></section> : null}
      {v.own ? <section className="tb-own"><span className="spread"><b className="t-red">La Corte ti aspetta</b><small className="faint">resta <Left at={v.own.until} off={off} /></small></span><p>{v.own.text}</p><span className="rf-row"><button className="btn primary" onClick={() => open(v.own!.id)}>Prepara la tua causa</button></span></section> : null}
      {v.service ? <section className="tb-own service"><span className="spread"><b className="t-amber">Lavori utili</b><small className="faint">resta <Left at={v.service.until} off={off} /></small></span><ul className="tb-service">{v.service.items.map((x) => <li key={x.label} className={x.have >= x.n ? "t-green" : ""}><span>{x.label}</span><b>{`${x.have}/${x.n}`}</b></li>)}</ul><p className="dim">{`Alla fine torna il ${Math.round(v.service.back * 100)}% dei crediti e dei file.`}</p></section> : null}
      <section>
        <span className="spread"><span className="label">A ruolo, oggi</span><small className="faint">tre cause al giorno, da una parte o dall'altra</small></span>
        <div className="tb-cases">{v.docket.map((c) => <CaseCard key={c.id} c={c} v={v} open={open} />)}</div>
      </section>
      <section className="tb-how">
        <span className="label">Come funziona</span>
        <p className="dim">Chi testimonia dice quattro cose. Nel fascicolo ci sono gli atti: orari, ricevute, bollettini. Se una frase non va d'accordo con un atto, contesta. Se tutto torna, lascia andare: attaccare chi è sincero fa arrabbiare la giuria. Tre tonalità giuste valgono meno di una bugia scoperta, ma aiutano.</p>
      </section>
      {v.rivals.length ? (
        <section>
          <span className="spread"><span className="label">Altri hacker sotto processo</span><small className="faint">chi gioca blu può scrivere all'accusa</small></span>
          <ul className="tb-rivals">{v.rivals.map((r) => <li key={r.id}><span><b {...RAW}>{r.handle}</b><small className="dim">{r.charges === 1 ? "un capo d'accusa" : `${r.charges} capi d'accusa`}</small></span><ActBtn label="Deposita una memoria" note="in aula ci sarà un testimone in più" why={r.why} onClick={() => void act("memo", { id: r.id }).then((x) => x && sfx.court("timbro"))} /></li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ la bacheca
function Docket({ v, open, says }: P) {
  const off = v.now - Date.now();
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">La causa celebre</span><small className="faint">la stessa per tutti, cambia fra <Left at={v.week.until} off={off} /></small></span>
        <div className="tb-celebre">
          <CaseCard c={v.week.c} v={v} open={open} best={v.week.best} />
          <ol className="tb-board">{v.week.board.map((b, i) => <li key={`${b.name}${i}`} className={b.you ? "t-amber" : ""}><span>{`${i + 1}. ${b.name}`}</span><b>{b.score}</b></li>)}</ol>
        </div>
      </section>
      <section><span className="label">Le cause di oggi</span><div className="tb-cases">{v.docket.map((c) => <CaseCard key={c.id} c={c} v={v} open={open} />)}</div></section>
    </div>
  );
}

// ------------------------------------------------------------------ la giuria popolare
function Duty({ v, act, says }: P) {
  const d = v.duty;
  const vote = (yes: boolean) => void act("duty", { yes }).then((r) => r && sfx.court(r.bad ? "persa" : "vinta"));
  return (
    <div className="panel-body list trip-body rf-body">
      <section>
        <span className="spread"><b className="tb-title">{d.title}</b><small className="faint">{v.book.duty ? `${v.book.dutyRight} giuste su ${v.book.duty}` : "la prima volta in giuria"}</small></span>
        <p>{d.text}</p>
        <Person w={d.who} note={<small className="t-red">sul banco degli imputati</small>} />
      </section>
      {says}
      <section><span className="label">L'accusa sostiene</span><ol className="tb-said">{d.claims.map((x, i) => <li key={i}>{`«${x}»`}</li>)}</ol></section>
      <section><span className="label">Agli atti</span><Docs l={d.docs} /></section>
      {d.done ? <section className={`tb-verdict ${d.done.right ? "won" : "lost"}`}><b>{d.done.right ? "Hai votato bene" : "Hai votato male"}</b><p>{d.done.why}</p><p className="dim">Domani c'è un'altra causa, e un'altra sedia.</p></section> : (
        <section className="tb-start"><span className="label">Il tuo voto</span><p className="dim">Una frase sola fuori posto basta a far cadere le accuse. Non tutti gli atti c'entrano.</p><span className="rf-row"><ActBtn label="Le accuse reggono" note="ogni frase torna" why={null} onClick={() => vote(true)} /><ActBtn label="Le accuse non reggono" note="qualcosa non torna" why={null} onClick={() => vote(false)} /></span></section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ il registro
function Register({ v }: P) {
  const b = v.book;
  const pc = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");
  const rows: [string, string][] = [
    ["Udienze", fmtN(b.trials)], ["Vinte", `${fmtN(b.won)} (${pc(b.won, b.trials)})`], ["Vittorie di fila", `${b.streak}, al massimo ${b.bestStreak}`], ["All'unanimità", fmtN(b.unanimous)], ["Per la difesa", fmtN(b.def)], ["Per l'accusa", fmtN(b.acc)],
    ["Testimonianze crollate", fmtN(b.broken)], ["Contestazioni sbagliate", fmtN(b.wrong)], ["Accordi firmati", fmtN(b.pleas)], ["Lavori utili finiti", fmtN(b.served)], ["Voti in giuria", fmtN(b.duty)], ["Voti giusti", pc(b.dutyRight, b.duty)],
    ["Onorari", fmtCr(b.earned)], ["Crediti riavuti dal sequestro", fmtCr(b.back)], ["Contraddizioni diverse", `${b.topics.length} su ${v.topicMax}`], ["Storie diverse", `${b.curious.length} su ${v.curiousMax}`],
  ];
  return (
    <div className="panel-body list trip-body rf-body">
      <section><span className="label">I numeri</span><dl className="rf-stats">{rows.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></section>
      <section>
        <span className="label">Chi giudica</span>
        <div className="tb-judges">{JUDGE_IDS.map((id) => { const j = JUDGES[id], [n, w] = b.judges[id] ?? [0, 0]; return <article key={id} className={n ? "" : "new"}><FaceImg face={{ id, sex: j.sex }} /><span><b>{j.name}</b><small className="dim">{n ? j.about : "Non vi siete mai visti in aula."}</small><small className={n ? "t-amber" : "faint"}>{n ? `${w} vinte su ${n}` : "—"}</small></span></article>; })}</div>
      </section>
      <section>
        <span className="label">Le ultime sentenze</span>
        {b.log.length ? <ul className="tb-loglist">{b.log.map((x, i) => <li key={i}><small className="faint">{ago(v.now - x.at)}</small><span>{x.title}</span><b className={x.tone === "ok" ? "t-green" : x.tone === "no" ? "t-red" : "t-cyan"}>{x.tone === "ok" ? `vinta, ${x.votes} su 7` : x.tone === "no" ? "persa" : "accordo"}</b></li>)}</ul> : <p className="dim">Ancora nessuna. La cancelleria ha il tuo nome su una cartellina vuota.</p>}
      </section>
    </div>
  );
}
