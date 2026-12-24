// Un caso aperto: il racconto di chi ha chiamato, il pannello, le persone con i passi possibili, le piste, il rapporto da firmare.
import { useEffect, useRef, useState } from "react";
import { ALARM_MAX, KINDS, LEADS, LEAD_H, MEANS, MOTIVES, PAPER_COST, STEPS, type AgencyReply, type CaseView, type Clue, type EndView, type Mean, type Motive, type StepId, type Suspect } from "../../../shared/agency.ts";
import { HOW, type How } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { artOf, ClueImg, FactChip, KindChip, StarRow, WhoIs, type P } from "./AgencyBits.tsx";
import { Cork } from "./AgencyBoard.tsx";
import { StakeGame, TailGame, TorchGame } from "./AgencyPlay.tsx";
import { Left } from "./BenchBits.tsx";
import { FaceImg } from "./Crowd.tsx";
import { Bar } from "./PhoneBits.tsx";

type Sub = "pannello" | "persone" | "piste" | "rapporto";
const SUBS: Record<Sub, string> = { pannello: "Pannello", persone: "Persone", piste: "Piste", rapporto: "Rapporto" };
let lastSub: Sub = "pannello";
/** Quello che si è appena scoperto: un cartoncino per ogni indizio nuovo. */
export function Fresh({ l, cast }: { l: Clue[]; cast: Suspect[] }) {
  const of = (id: string | null) => { const s = cast.find((x) => x.id === id); return s ? s.name ?? s.handle : null; };
  if (!l.length) return null;
  return <div className="ag-fresh" aria-live="polite">{l.map((c) => <div key={c.id} className={`ag-card ${c.k}`}><ClueImg id={artOf(c)} k={2} /><span><small className="ag-k">{of(c.pid) ? <span>{of(c.pid)}</span> : null}<span>{c.src}</span></small><span>{c.text}</span></span></div>)}</div>;
}
export function CaseTab({ c, v, act, says, ctx, back }: P & { c: CaseView; back: () => void }) {
  const [sub, setSubRaw] = useState<Sub>(lastSub);
  const [fresh, setFresh] = useState<Clue[]>([]);
  const [scene, setScene] = useState(Boolean(c.scene));
  const setSub = (s: Sub) => (sfx.click(), (lastSub = s), setFresh([]), setSubRaw(s));
  const off = ctx.serverNow - Date.now();
  const run = async (cmd: string, more: Record<string, unknown> = {}): Promise<AgencyReply | null> => {
    const r = await act(cmd, { case: c.id, ...more });
    if (r) setFresh(r.clues ?? []), r.clues?.length && sfx.agency("trovato");
    return r;
  };
  const top = useRef<HTMLDivElement>(null);
  const live = c.tail ? "tail" : c.stake ? "stake" : scene && c.scene ? "scene" : null;
  useEffect(() => { if (live) top.current?.scrollIntoView({ block: "start" }); }, [live]);
  const who = (pid: string) => c.suspects.find((s) => s.id === pid)!;
  return (
    <div ref={top} className="panel-body list trip-body rf-body ag-case">
      <div className="ag-head">
        <button className="btn small" onClick={back}>Tutti i casi</button>
        <span className="ag-title"><b>{c.title}</b><KindChip k={c.kind} level={c.level} /></span>
        <span className="rf-row"><span className="faint">{c.cold ? "caso freddo" : c.city}</span>{c.cold ? null : <span className="t-amber">{fmtCr(c.pay)}</span>}<span className="faint">chiude fra</span> <Left at={c.due} off={off} /></span>
      </div>
      {live === "tail" ? <TailGame key={c.tail!.spec.seed} spec={c.tail!.spec} street={c.tail!.street} face={who(c.tail!.pid).face} name={who(c.tail!.pid).name ?? who(c.tail!.pid).handle} trench={v.gear.includes("trench")} onEnd={(inputs) => void run("tailEnd", { inputs })} />
        : live === "stake" ? <StakeGame key={c.stake!.spec.seed} spec={c.stake!.spec} street={c.stake!.street} face={who(c.stake!.pid).face} name={who(c.stake!.pid).name ?? who(c.stake!.pid).handle} onEnd={(shots) => void run("stakeEnd", { shots })} />
        : live === "scene" ? <><TorchGame scene={c.scene!} onSpot={async (i) => { const r = await run("spot", { i }); return r ? !r.bad : null; }} onEnd={() => (setScene(false), void run("leave"))} />{says}<Fresh l={fresh} cast={c.suspects} /></>
        : (
          <>
            <div className="ag-story">
              <WhoIs p={c.client} big />
              <div><p>{c.text}</p><p className="ag-ask-big">{KINDS[c.kind].who}</p><small className="faint">{`Tutto è successo ${c.when}.`}</small>{c.news ? <p className="t-cyan">{c.news.text}</p> : null}{c.ran ? <p className="t-red">Una delle persone del caso ha lasciato la città.</p> : null}</div>
              {c.cold ? null : <Bar label="Allarme" v={c.alarm} max={ALARM_MAX} tone={c.alarm > 6 ? "red" : c.alarm > 3 ? "amber" : "green"} note={c.alarm > 6 ? "sanno che indaghi" : c.alarm > 3 ? "se ne parla" : "nessuno sospetta"} />}
            </div>
            <div className="rf-row ag-subs" role="tablist" aria-label="Il caso">
              {(Object.keys(SUBS) as Sub[]).filter((s) => !c.cold || s === "pannello" || s === "rapporto").map((s) => <button key={s} role="tab" aria-selected={sub === s} className={`btn small ${sub === s ? "on" : ""}`} onClick={() => setSub(s)}><span>{SUBS[s]}</span>{s === "piste" && c.leads.some((l) => !l.done) ? <span className="chip violet">{c.leads.filter((l) => !l.done).length}</span> : s === "rapporto" && c.ripe ? <span className="chip green">!</span> : null}</button>)}
              {c.cold ? null : <button className="btn small primary" disabled={Boolean(c.sceneWhy)} title={c.sceneWhy ?? undefined} onClick={() => void run("scena").then((r) => r && setScene(true))}><span>{c.seen ? "Torna sul posto" : "Vai sul posto"}</span><small>{c.sceneWhy ?? `${c.sceneH} h`}</small></button>}
            </div>
            {says}
            <Fresh l={fresh} cast={c.suspects} />
            {sub === "pannello" || (c.cold && sub !== "rapporto") ? <Cork c={c} act={act} focus={v.focus} focusMax={v.focusMax} />
              : sub === "persone" ? <People c={c} run={run} credits={ctx.state.me.credits} />
              : sub === "piste" ? <Leads c={c} run={run} ctx={ctx} hours={v.hours} />
              : <Report c={c} run={run} />}
            {c.next ? <small className="faint">Le storie vanno avanti anche da sole: se il caso è ancora aperto, il prossimo sviluppo arriva fra <Left at={c.next} off={off} /></small> : null}
            <Drop c={c} run={run} back={back} />
          </>
        )}
    </div>
  );
}
type Run = (cmd: string, more?: Record<string, unknown>) => Promise<AgencyReply | null>;
function Drop({ c, run, back }: { c: CaseView; run: Run; back: () => void }) {
  const [sure, setSure] = useState(false);
  return <span className="rf-row ag-drop">{sure ? <><span className="dim">{c.cold ? "Il fascicolo torna nello scaffale." : "Chi ha chiamato ci resterà male, e quello che hai trovato va perso."}</span><button className="btn small danger" onClick={() => void run("drop").then((r) => r && back())}>Restituisci il caso</button><button className="btn small" onClick={() => setSure(false)}>Tienilo</button></> : <button className="ph-link" onClick={() => setSure(true)}>Restituisci il caso</button>}</span>;
}

// ------------------------------------------------------------------ le persone
const ASK: How[] = ["ascolta", "scherza", "sodo", "complimento", "racconta"];
function People({ c, run, credits }: { c: CaseView; run: Run; credits: number }) {
  const [sel, setSel] = useState<string>(c.suspects.find((s) => !c.crossed.includes(s.id))?.id ?? c.suspects[0]!.id);
  const s = c.suspects.find((x) => x.id === sel) ?? c.suspects[0]!;
  return (
    <div className="ag-people">
      <div className="ag-names" role="group" aria-label="Le persone del caso">{c.suspects.map((x) => <button key={x.id} className={`${x.id === s.id ? "on" : ""} ${c.crossed.includes(x.id) ? "out" : ""}`} aria-pressed={x.id === s.id} onClick={() => (sfx.click(), setSel(x.id))}><FaceImg face={x.face} /><span>{x.name ?? x.handle}</span></button>)}</div>
      <Sheet key={s.id} s={s} c={c} run={run} credits={credits} />
    </div>
  );
}
function Sheet({ s, c, run, credits }: { s: Suspect; c: CaseView; run: Run; credits: number }) {
  const [talk, setTalk] = useState(false);
  const step = (k: StepId, more: Record<string, unknown> = {}) => (k === "carte" ? sfx.agency("nota") : sfx.click(), setTalk(false), void run("step", { pid: s.id, step: k, ...more }));
  const list = (["parla", "pedina", "vicini", "carte", "apposta", "affronta"] as StepId[]).filter((k) => k !== "affronta" || s.lied);
  return (
    <div className="ag-sheet">
      <WhoIs p={s} big note={<><small className="t-cyan">{`Adesso: ${s.act}`}</small>{s.tie ? <small className="dim">{s.tie}</small> : null}</>} />
      {s.note ? <p className="dim">{s.note}</p> : null}
      <div className="ag-facts">{s.facts.length ? s.facts.map((f) => <FactChip key={f.dim} f={f} />) : <small className="faint">Di questa persona non sai ancora niente che non si veda dal ritratto.</small>}</div>
      <div className="ag-steps">
        {list.map((k) => {
          const no = s.why[k] ?? (k === "carte" && credits < PAPER_COST ? `servono ${fmtCr(PAPER_COST)}` : undefined);
          return <button key={k} className={`ag-step ${talk && k === "parla" ? "on" : ""}`} disabled={Boolean(no)} aria-expanded={k === "parla" ? talk : undefined} onClick={() => (k === "parla" ? (sfx.click(), setTalk(!talk)) : step(k))}><b>{STEPS[k].label}</b><small className="dim">{STEPS[k].note}</small><small className={no ? "t-amber" : "t-green"}>{no ?? (k === "carte" ? `${s.h[k] ?? STEPS[k].h} h · ${fmtCr(PAPER_COST)}` : `${s.h[k] ?? STEPS[k].h} h`)}</small></button>;
        })}
      </div>
      {talk ? <div className="ag-ask"><span className="label">Come cominci?</span><span className="rf-row">{ASK.map((h) => <button key={h} className="btn small" disabled={s.asked.includes(h)} onClick={() => step("parla", { how: h })}>{HOW[h]}</button>)}</span></div> : null}
      {c.crossed.includes(s.id) ? <small className="faint">Sul taccuino c'è una riga sul suo nome.</small> : null}
    </div>
  );
}

// ------------------------------------------------------------------ le piste
function Leads({ c, run, ctx, hours }: { c: CaseView; run: Run; ctx: P["ctx"]; hours: number }) {
  if (!c.leads.length) return <p className="dim">In questo caso non ci sono piste fuori dal quartiere.</p>;
  return (
    <div className="ag-leads">
      {c.leads.map((l) => {
        const L = LEADS[l.kind];
        const known = l.nodeId && ctx.state.nodes.some((n) => n.id === l.nodeId);
        return (
          <article key={l.id} className={l.done ? "done" : ""}>
            <b>{L.label}</b>
            <p>{l.text}</p>
            <small className="dim">{l.where ? `${l.where}: ${L.how}.` : `${L.how}.`}</small>
            {l.done ? <span className="t-green">Chiusa.</span> : (
              <span className="rf-row">
                {known ? <button className="btn small primary" onClick={() => (ctx.setSelected(l.nodeId), ctx.go("map"))}>Mostra sulla mappa</button> : null}
                {l.kind === "banco" ? (l.wait ? <button className="btn small" onClick={() => ctx.go("bench")}>È sul banco: vai</button> : <button className="btn small primary" onClick={() => void run("lead", { id: l.id, how: "banco" })}>Portalo al banco</button>) : null}
                {l.kind === "foto" ? <button className="btn small primary" onClick={() => ctx.go("photo")}>Prendi il telefono</button> : l.kind === "etere" ? <button className="btn small primary" onClick={() => ctx.go("radio")}>Accendi la radio</button> : l.kind === "sede" ? <button className="btn small primary" onClick={() => ctx.go("site")}>Vai alle sedi</button> : null}
                <button className="btn small" disabled={hours < LEAD_H || ctx.state.me.credits < l.pay} onClick={() => void run("lead", { id: l.id })}><span>Paga chi sa</span><small>{`${LEAD_H} h · ${fmtCr(l.pay)}`}</small></button>
              </span>
            )}
          </article>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ il rapporto
function Report({ c, run }: { c: CaseView; run: Run }) {
  const K = KINDS[c.kind];
  const [who, setWho] = useState<string | null>(null);
  const [how, setHow] = useState<Mean | null>(null);
  const [why, setWhy] = useState<Motive | null>(null);
  const [sure, setSure] = useState(false);
  const say = who ? c.suspects.find((s) => s.id === who)! : null;
  const hows = c.clues.filter((x) => x.k === "come");
  const whys = c.clues.filter((x) => x.k === "perche" || (x.k === "movente" && x.pid === who));
  return (
    <div className="ag-report">
      <fieldset><legend className="label">{K.who}</legend><div className="ag-names">{c.suspects.map((s) => <button key={s.id} className={`${who === s.id ? "on" : ""} ${c.crossed.includes(s.id) ? "out" : ""}`} aria-pressed={who === s.id} onClick={() => (sfx.click(), setWho(s.id), setSure(false))}><FaceImg face={s.face} /><span>{s.name ?? s.handle}</span></button>)}</div></fieldset>
      <fieldset><legend className="label">{K.how}</legend><span className="rf-row">{K.means.map((m) => <button key={m} className={`btn small ${how === m ? "on" : ""}`} aria-pressed={how === m} onClick={() => (sfx.click(), setHow(m), setSure(false))}><span className="cap">{MEANS[m]}</span></button>)}</span>{hows.length ? <ul>{hows.map((x) => <li key={x.id}>{x.text}</li>)}</ul> : <small className="faint">Su come è andata non hai ancora trovato niente.</small>}</fieldset>
      <fieldset><legend className="label">{K.why}</legend><span className="rf-row">{K.motives.map((m) => <button key={m} className={`btn small ${why === m ? "on" : ""}`} aria-pressed={why === m} onClick={() => (sfx.click(), setWhy(m), setSure(false))}><span className="cap">{MOTIVES[m]}</span></button>)}</span>{whys.length ? <ul>{whys.map((x) => <li key={x.id}>{x.text}</li>)}</ul> : <small className="faint">Sul perché non hai ancora trovato niente.</small>}</fieldset>
      {say && how && why ? <p className="ag-verdict"><b>{say.name ?? say.handle}</b>, <span>{MEANS[how]}</span>, <span>{MOTIVES[why]}</span>.</p> : null}
      <span className="rf-row">
        {sure ? <><span className="t-amber">{c.cold ? "Il fascicolo si firma una volta sola." : "Dopo la firma non si torna indietro."}</span><button className="btn danger" onClick={() => void run("report", { who, how, why }).then((r) => r && sfx.agency("timbro"))}>Firma il rapporto</button><button className="btn" onClick={() => setSure(false)}>Aspetta</button></>
          : <button className="btn primary" disabled={!who || !how || !why} onClick={() => (sfx.agency("nota"), setSure(true))}>Scrivi il rapporto</button>}
        {c.ripe ? <small className="t-green">Sul taccuino resta un nome solo.</small> : null}
      </span>
    </div>
  );
}

// ------------------------------------------------------------------ com'è finita
export function EndCard({ e, act }: { e: EndView; act: P["act"] }) {
  const K = KINDS[e.kind];
  return (
    <div className={`ag-end ${e.ok ? "ok" : "ko"}`}>
      <div className="ag-stamp" aria-hidden="true">{e.ok ? "RISOLTO" : "SBAGLIATO"}</div>
      <span className="ag-title"><b>{e.title}</b><StarRow n={e.stars} /></span>
      <div className="ag-story"><WhoIs p={e.who} big /><div>
        <p>{e.story}</p>
        <dl><dt>{K.who}</dt><dd>{e.who.name ?? e.who.handle}{e.said.id !== e.who.id ? <small className="t-red">{` (avevi scritto ${e.said.name ?? e.said.handle})`}</small> : null}</dd><dt>{K.how}</dt><dd><span className="cap">{MEANS[e.how]}</span>{e.how !== e.saidHow ? <small className="t-red">{` (avevi scritto ${MEANS[e.saidHow]})`}</small> : null}</dd><dt>{K.why}</dt><dd><span className="cap">{MOTIVES[e.why]}</span>{e.why !== e.saidWhy ? <small className="t-red">{` (avevi scritto ${MOTIVES[e.saidWhy]})`}</small> : null}</dd></dl>
        {e.cold ? <p className="t-amber">{`Punteggio del fascicolo: ${e.cold.score} su 100.`}</p> : e.pay ? <p className="t-amber">{`Compenso: ${fmtCr(e.pay)}.`}</p> : null}
      </div></div>
      {e.fates.length ? <><span className="label">E adesso?</span><div className="ag-fates">{e.fates.map((f) => <button key={f.id} className="ag-step" onClick={() => void act("fate", { id: f.id }).then((r) => r && sfx.agency("chiuso"))}><b>{f.label}</b><small className="dim">{f.note}</small></button>)}</div></> : <span className="rf-row"><button className="btn primary" onClick={() => void act("fate", { id: "" })}>Riponi il fascicolo</button></span>}
    </div>
  );
}
