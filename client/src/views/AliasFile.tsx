// Il fascicolo di un'identità, l'armadio, e il foglio bianco da cui ne nasce una nuova.
import { useState } from "react";
import { DOCS, JOBS, JOB_IDS, NEW_COST, OUTFITS, OUTFIT_IDS, TOPICS, TOPIC_IDS, TRICKS, TRICK_IDS, VOLTI, alike, coverMul, borderMul, faceOf, voiceGain, ALIKE, type AliasView, type JobId, type OutfitId, type TopicId, type TrickId } from "../../../shared/alias.ts";
import { MASKS } from "../../../shared/calls.ts";
import { KIND_LABEL, fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { Ico, Look, Meters, WhoBtn, type P } from "./AliasBits.tsx";
import { Left } from "./BenchBits.tsx";
import { ActBtn, FaceImg, ago } from "./Crowd.tsx";

const kindName = (k: string) => (KIND_LABEL[k as keyof typeof KIND_LABEL] ?? k).toLowerCase();
const pct = (n: number) => `${Math.round((1 - n) * 100)}%`;

/** Trucchi o vestiti: quelli che hai si scelgono, gli altri si comprano. */
function Racks({ p, trick, outfit, job, volto, set }: { p: P; trick: TrickId; outfit: OutfitId; job: JobId | null; volto: number; set: (g: { trick?: TrickId; outfit?: OutfitId }) => void }) {
  const { v, act } = p;
  const buy = (id: string) => void act("buy", { id }).then((r) => r && sfx.alias("stoffa"));
  return (
    <>
      <span className="label">Trucco e parrucche</span>
      <div className="dv-rack">{TRICK_IDS.map((id) => { const own = v.tricks.includes(id), t = TRICKS[id]; return (
        <button key={id} className={trick === id ? "on" : own ? "" : "buy"} aria-pressed={own ? trick === id : undefined} disabled={!own && v.credits < t.cost} onClick={() => (own ? (sfx.alias("stoffa"), set({ trick: id })) : buy(id))}>
          <FaceImg face={faceOf(volto, id)} size={64} /><span><b>{t.label}</b><small className="dim">{t.note}</small>{own ? null : <small className="t-amber">{`compra: ${fmtCr(t.cost)}`}</small>}</span>
        </button>); })}</div>
      <span className="label">Vestiti</span>
      <div className="dv-rack">{OUTFIT_IDS.map((id) => { const own = v.outfits.includes(id), t = OUTFITS[id]; return (
        <button key={id} className={outfit === id ? "on" : own ? "" : "buy"} aria-pressed={own ? outfit === id : undefined} disabled={!own && v.credits < t.cost} onClick={() => (own ? (sfx.alias("stoffa"), set({ outfit: id })) : buy(id))}>
          <Ico id={`s:${id}`} k={2} /><span><b>{t.label}</b><small className="dim">{t.note}</small>{job && t.jobs.includes(job) ? <small className="t-green">in tono con il mestiere: ogni sospetto pesa meno</small> : t.jobs.length ? <small className="faint">{t.jobs.map((j) => JOBS[j].label).join(", ")}</small> : null}{own ? null : <small className="t-amber">{`compra: ${fmtCr(t.cost)}`}</small>}</span>
        </button>); })}</div>
    </>
  );
}
const What = ({ job, solid, docs }: { job: JobId; solid: number; docs: number }) => {
  const j = JOBS[job], g = voiceGain(solid);
  return (
    <ul className="dv-what">
      <li><b>Nelle sedi, di giorno</b><span>{`${j.kinds.map(kindName).join(", ")}: ti notano il ${pct(coverMul(solid, docs))} in meno`}</span></li>
      <li><b>Al centralino</b><span>{`${j.masks.map((m) => MASKS[m].label).join(", ")}: +${g.bel} di confidenza, −${g.sus} di sospetto`}</span></li>
      <li><b>Alla frontiera</b><span>{`con questi documenti il rischio scende del ${pct(borderMul(solid, docs))}`}</span></li>
    </ul>
  );
};

export function File(p: P) {
  const { v, act, says, who, pick, create } = p;
  const x = v.list.find((q) => q.id === who) ?? v.list.find((q) => q.burning) ?? v.list.find((q) => q.worn) ?? v.list[0];
  if (!x) return <div className="panel-body list trip-body rf-body">{says}<section className="tb-own service"><b>Il cassetto è vuoto</b><p>Un'identità è un nome, un mestiere, una faccia e una dozzina di cose da raccontare sempre allo stesso modo.</p><span className="rf-row"><button className="btn primary" onClick={create}>Inventa una persona</button></span></section></div>;
  return (
    <div className="panel-body list trip-body rf-body">
      {v.list.length > 1 ? <div className="dv-pick">{v.list.map((q) => <button key={q.id} aria-pressed={q === x} className={q === x ? "on" : ""} onClick={() => (sfx.alias("carta"), pick(q.id))}><FaceImg face={q.face} /><b>{q.name}</b></button>)}</div> : null}
      {says}
      {x.burning ? <Burning x={x} p={p} /> : <Dossier key={x.id} x={x} p={p} />}
    </div>
  );
}
function Burning({ x, p }: { x: AliasView; p: P }) {
  return (
    <section className="tb-own">
      <span className="spread"><b className="t-red">{`${x.name} sta per bruciare`}</b><small className="faint">decidi entro un giorno</small></span>
      <WhoBtn w={x.burning!.who} note={<small className="t-red">ha messo insieme i pezzi</small>} />
      <p>{x.burning!.text}</p>
      <span className="rf-row">{x.burning!.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void p.act("burn", { id: x.id, how: o.id }).then((r) => r && sfx.alias(r.bad ? "brucia" : "porta"))} />)}</span>
    </section>
  );
}
function Dossier({ x, p }: { x: AliasView; p: P }) {
  const { v, act } = p;
  const [rack, setRack] = useState(false);
  const [bye, setBye] = useState(false);
  const off = v.now - Date.now(), j = JOBS[x.job];
  const twins = v.list.filter((q) => q !== x && alike(q.guise, x.guise) >= ALIKE);
  return (
    <>
      <section className="dv-file">
        <div className="dv-head">
          <FaceImg face={x.face} size={128} />
          <span>
            <b className="tb-title">{x.name}</b>
            <small style={{ color: j.color }}><Ico id={`j:${x.job}`} />{j.label}</small>
            <small className="dim">{j.note}</small>
            <Look g={x.guise} />
            <small className="faint">{x.outs === 1 ? "un'uscita" : `${x.outs} uscite`}, {x.known.length === 1 ? "una persona la conosce" : `${x.known.length} persone la conoscono`}</small>
          </span>
        </div>
        <Meters x={x} />
        {twins.length ? <small className="t-amber">{`Somiglia troppo a ${twins.map((t) => t.name).join(" e ")}: chi descrive una descrive anche l'altra. Cambia trucco.`}</small> : null}
        <span className="rf-row">
          {x.worn ? <ActBtn label="Toglila" note="torni con il tuo nome" why={null} onClick={() => void act("wear", { id: null }).then((r) => r && sfx.alias("stoffa"))} /> : <ActBtn label="Indossala" note="vale nelle sedi, al telefono e in viaggio" why={null} onClick={() => void act("wear", { id: x.id }).then((r) => r && sfx.alias("stoffa"))} />}
          <ActBtn label={rack ? "Chiudi l'armadio" : "Apri l'armadio"} note="cambiare trucco costa 5 di solidità" why={null} onClick={() => (sfx.alias("anta"), setRack(!rack))} />
          <ActBtn label={x.habitText} note={x.run > 1 ? `${x.run} giorni di fila` : "l'abitudine di ogni giorno: rende solida l'identità"} why={x.habitDone ? "per oggi è fatta" : null} onClick={() => void act("habit", { id: x.id }).then((r) => r && sfx.alias("rito"))} />
        </span>
      </section>
      {rack ? <section>{<Racks p={p} trick={x.guise.trick} outfit={x.guise.outfit} job={x.job} volto={x.guise.volto} set={(g) => void act("guise", { id: x.id, ...g })} />}</section> : null}
      {x.risks.length ? (
        <section>
          <span className="spread"><span className="label">Fili rossi</span><small className="faint">si conoscono, e hanno sentito storie diverse</small></span>
          <ul className="dv-risks">{x.risks.map((k) => (
            <li key={k.id}>
              <span className="dv-pair"><WhoBtn w={k.a} /><i aria-hidden="true" /><WhoBtn w={k.b} /></span>
              <span><b className="t-red">{k.topic ? <><Ico id={`f:${k.topic}`} />{TOPICS[k.topic]}</> : "La faccia"}</b><small className="dim">{k.text}</small><small className="t-amber">ne parlano fra <Left at={k.due} off={off} /></small></span>
              <span className="rf-row">{k.fix.map((f) => <ActBtn key={f.pid} label={`Parla con ${f.name}`} note={k.topic ? "rimetti a posto la storia: un'uscita" : "una scusa buona: un'uscita"} why={v.steps ? null : "per oggi hai finito le uscite"} onClick={() => void act("fix", { id: x.id, risk: k.id, pid: f.pid }).then((r) => r && sfx.alias("bene"))} />)}</span>
            </li>
          ))}</ul>
        </section>
      ) : null}
      <section>
        <span className="spread"><span className="label">La storia</span><small className="faint">quando sei fuori, il fascicolo resta qui</small></span>
        <dl className="dv-facts">{TOPIC_IDS.map((t) => <div key={t} className={x.facts[t] ? "" : "blank"}><dt><Ico id={`f:${t}`} />{TOPICS[t]}</dt><dd>{x.facts[t] ?? "ancora in bianco"}</dd></div>)}</dl>
      </section>
      <section><span className="label">Dove serve</span><What job={x.job} solid={x.solid} docs={x.docs} /></section>
      <section>
        <span className="label">Documenti</span>
        <ol className="dv-docs">{DOCS.map((d, i) => <li key={i} className={i <= x.docs ? "on" : ""}><Ico id={`d:${i}`} k={2} /><span><b>{d.label}</b><small className="dim">{d.note}</small>{i === x.docs + 1 ? <ActBtn label={`Procurati: ${fmtCr(d.cost)}`} note="+6 di solidità, frontiere più facili" why={v.credits < d.cost ? "non bastano i crediti" : null} onClick={() => void act("docs", { id: x.id }).then((r) => r && sfx.alias("timbro"))} /> : null}</span></li>)}</ol>
      </section>
      {x.known.length ? (
        <section>
          <span className="spread"><span className="label">Chi la conosce</span><small className="faint">che cosa ricorda ognuno</small></span>
          <ul className="dv-known">{x.known.map((k) => <li key={k.who.id}><WhoBtn w={k.who} note={<small className="faint">{ago(v.now - k.at)}</small>} /><span>{k.facts.length ? k.facts.map((f) => <small key={f.topic} className={f.ok ? "dim" : "t-red"}><Ico id={`f:${f.topic}`} />{f.text}</small>) : <small className="faint">solo la faccia, per ora</small>}</span></li>)}</ul>
        </section>
      ) : null}
      <span className="rf-row">{bye ? <><small className="dim">Il nome non torna più, e nemmeno i documenti.</small><button className="btn danger" onClick={() => void act("retire", { id: x.id }).then((r) => r && sfx.alias("porta"))}>{`Saluta ${x.name}`}</button><button className="btn" onClick={() => setBye(false)}>Resta</button></> : <button className="btn small" onClick={() => setBye(true)}>Manda a riposo questa identità</button>}</span>
    </>
  );
}

// ------------------------------------------------------------------ il foglio bianco
const STEP = ["Il nome", "Il mestiere", "La faccia", "La storia", "L'abitudine"];
export function Creation({ p, done }: { p: P; done: (id: string | null) => void }) {
  const { v, act, says } = p, d = v.draft;
  const [i, setI] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [job, setJob] = useState<JobId | null>(null);
  const [trick, setTrick] = useState<TrickId>("nudo");
  const [outfit, setOutfit] = useState<OutfitId>("solito");
  const [facts, setFacts] = useState<Partial<Record<TopicId, number>>>({});
  const [habit, setHabit] = useState<string | null>(null);
  const cost = v.book.born ? NEW_COST : 0;
  const ok = [Boolean(name && d.names.includes(name)), Boolean(job), true, d.facts.every((f) => facts[f.topic] !== undefined), Boolean(habit && d.habits.some((h) => h.id === habit))];
  const top = () => document.querySelector(".main")?.scrollTo(0, 0);
  const step = (n: number) => (sfx.alias("carta"), setI(n), top());
  const make = async () => { const r = await act("new", { name, job, trick, outfit, habit, facts }); if (r) sfx.alias("timbro"), done(r.view.worn); };
  const twin = v.list.find((q) => alike(q.guise, { volto: v.volto, trick, outfit }) >= ALIKE);
  return (
    <div className="panel-body list trip-body rf-body dv-new">
      <div className="dv-head">
        <FaceImg face={faceOf(v.volto, trick)} size={128} />
        <span><b className="tb-title">{name ?? "Ancora senza nome"}</b><small style={{ color: job ? JOBS[job].color : undefined }}>{job ? <><Ico id={`j:${job}`} />{JOBS[job].label}</> : "senza mestiere"}</small><Look g={{ volto: v.volto, trick, outfit }} /><small className={v.credits < cost ? "t-red" : "t-amber"}>{cost ? `carta, foto e timbri: ${fmtCr(cost)}` : "la prima è gratis"}</small></span>
      </div>
      <div className="dv-stepper" role="tablist" aria-label="I passi">{STEP.map((s, n) => <button key={s} role="tab" aria-selected={n === i} className={`btn small ${n === i ? "on" : ""}`} onClick={() => step(n)}>{ok[n] && n !== 2 ? "✓ " : ""}{s}</button>)}</div>
      {says}
      {i === 0 ? <section><span className="spread"><span className="label">Come ti chiami?</span><button className="btn small" onClick={() => (setName(null), setFacts({}), setHabit(null), void act("reroll").then((r) => r && sfx.alias("carta")))}>Altri nomi, altre storie</button></span><div className="dv-names">{d.names.map((n) => <button key={n} className={`btn ${name === n ? "on" : ""}`} aria-pressed={name === n} onClick={() => (sfx.alias("tasto"), setName(n))}>{n}</button>)}</div></section> : null}
      {i === 1 ? <section><span className="label">Che mestiere fai?</span><div className="dv-jobs">{JOB_IDS.map((id) => { const j = JOBS[id]; return <button key={id} className={job === id ? "on" : ""} aria-pressed={job === id} onClick={() => (sfx.alias("tasto"), setJob(id))}><Ico id={`j:${id}`} k={2} /><span><b style={{ color: j.color }}>{j.label}</b><small className="dim">{j.note}</small><small className="t-cyan">{`sedi: ${j.kinds.map(kindName).join(", ")}`}</small><small className="faint">{`al telefono: ${j.masks.map((m) => MASKS[m].label).join(", ")}`}</small></span></button>; })}</div></section> : null}
      {i === 2 ? (
        <section>
          {v.list.length ? <p className="dim">La faccia sotto il trucco resta la tua: cambiala abbastanza, o due identità si somiglieranno.</p> : <><span className="spread"><span className="label">La faccia sotto il trucco</span><small className="faint">si sceglie ora: resta la stessa per tutte le identità</small></span><div className="dv-volti">{Array.from({ length: VOLTI }, (_, n) => <button key={n} className={v.volto === n ? "on" : ""} aria-pressed={v.volto === n} aria-label={`Faccia ${n + 1}`} onClick={() => void act("volto", { n }).then((r) => r && sfx.alias("tasto"))}><FaceImg face={faceOf(n, "nudo")} /></button>)}</div></>}
          {twin ? <p className="t-amber">{`Così somigli troppo a ${twin.name}: chi si conosce ne parlerà.`}</p> : null}
          <Racks p={p} trick={trick} outfit={outfit} job={job} volto={v.volto} set={(g) => (g.trick && setTrick(g.trick), g.outfit && setOutfit(g.outfit))} />
        </section>
      ) : null}
      {i === 3 ? <section><p className="dim">Quattro cose da decidere subito. Le altre otto nasceranno quando qualcuno le chiede, e da quel momento saranno vere.</p>{d.facts.map((f) => <div key={f.topic} className="dv-choice"><b><Ico id={`f:${f.topic}`} />{TOPICS[f.topic]}</b><div>{f.opts.map((o, n) => <button key={o} className={`btn small ${facts[f.topic] === n ? "on" : ""}`} aria-pressed={facts[f.topic] === n} onClick={() => (sfx.alias("tasto"), setFacts({ ...facts, [f.topic]: n }))}>{o}</button>)}</div></div>)}</section> : null}
      {i === 4 ? <section><p className="dim">Una cosa da fare ogni giorno, sempre uguale. È così che la gente comincia a dire «ah, sì, quella persona».</p><div className="dv-names">{d.habits.map((h) => <button key={h.id} className={`btn ${habit === h.id ? "on" : ""}`} aria-pressed={habit === h.id} onClick={() => (sfx.alias("tasto"), setHabit(h.id))}>{h.text}</button>)}</div></section> : null}
      <span className="rf-row">
        {i ? <button className="btn" onClick={() => step(i - 1)}>Indietro</button> : <button className="btn" onClick={() => done(null)}>Lascia stare</button>}
        {i < 4 ? <button className="btn primary" disabled={!ok[i]} onClick={() => step(i + 1)}>Avanti</button> : <button className="btn primary" disabled={ok.includes(false) || v.credits < cost} onClick={() => void make()}><span>Fai nascere questa persona</span>{ok.includes(false) ? <small>{`manca: ${STEP.filter((_, n) => !ok[n]).join(", ").toLowerCase()}`}</small> : null}</button>}
      </span>
    </div>
  );
}
