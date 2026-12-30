// Doppia vita: il camerino, il fascicolo (views/AliasFile.tsx), le uscite, «Due facce», il registro. Fuori di casa: views/AliasLive.tsx.
import { useCallback, useEffect, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { JOBS, NOTE_COST, PLACES, PLACE_IDS, SLOTS, TOPICS, TOPIC_IDS, type AliasReply, type AliasView2, type PlaceId } from "../../../shared/alias.ts";
import { ROOM2_H, ROOM2_W, STANZA_SPOTS, drawStanza, stanzaOf, type StanzaSpot } from "../alias-art.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { Bar, Card, Ico, type Act, type DvTab, type P } from "./AliasBits.tsx";
import { Creation, File } from "./AliasFile.tsx";
import { Ending, Outing } from "./AliasLive.tsx";
import { Grade, Stars3 } from "./CourtBits.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { ActBtn, ago, FaceImg, fmtN, hhmm, Live, Says, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";

const TABS: Record<DvTab, string> = { camerino: "Camerino", fascicolo: "Fascicolo", uscite: "Uscite", facce: "Due facce", registro: "Registro" };
let lastTab: DvTab = "camerino";
/** Da un'altra pagina: apre le identità sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as DvTab; };

export function AliasPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("alias"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<AliasView2 | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<DvTab>(lastTab);
  const [who, setWho] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const top = () => document.querySelector(".main")?.scrollTo(0, 0);
  const go = useCallback((t: DvTab) => { sfx.click(), (lastTab = t), setSays(null), setMaking(false), setTab(t), top(); }, []);
  const load = useCallback(async () => { const r = await net.do("alias", { cmd: "view" }, true); if (r.ok) setV((r.data as AliasReply).view); }, []);
  const pulse = ctx.state.me.alias;
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(t); }, [load, pulse?.burning, pulse?.risk]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("alias", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as AliasReply;
    setV(x.view);
    setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: x.bad } : null);
    if (cmd === "out" || cmd === "invite" || cmd === "new" || (x.view.end && cmd === "answer") || cmd === "close" || cmd === "leave") top();
    return x;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go, who, pick: (id) => (setSays(null), setWho(id)), create: () => (sfx.alias("carta"), setSays(null), setMaking(true), top()) };
  const w = v.list.find((x) => x.worn), hot = v.list.some((x) => x.burning);
  const chip: Partial<Record<DvTab, string>> = { fascicolo: hot ? "!" : v.list.some((x) => x.risks.length) ? String(v.list.reduce((n, x) => n + x.risks.length, 0)) : undefined, uscite: v.list.length && v.steps ? String(v.steps) : undefined, facce: v.double.done ? undefined : "1" };
  return (
    <div className="panel trip rf ph bn ag oa ce tb dv">
      <div className="panel-head">
        <span className="trip-title"><b>Identità</b><span className="faint">{v.scene ? "sorridi, e ricordati come ti chiami" : "un nome, un mestiere, una storia da ripetere uguale"}</span></span>
        <span className="trip-when ag-when"><span className={hot ? "t-red" : w ? "t-green" : "faint"}>{hot ? "un nome sta bruciando" : w ? w.name : "sei tu, e basta"}</span><span className="faint">{hhmm(v.hour)}</span></span>
      </div>
      {v.scene || v.end || making ? null : (
        <div className="trip-tabs rf-tabs" role="tablist" aria-label="Identità">
          {(Object.keys(TABS) as DvTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className={`chip ${t === "fascicolo" ? "red" : "violet"}`}>{chip[t]}</span> : null}</button>)}
        </div>
      )}
      {v.scene ? <Outing key={v.scene.seed} s={v.scene} v={v} act={act} />
        : v.end ? <Ending e={v.end} v={v} act={act} />
        : making ? <Creation p={p} done={(id) => (setMaking(false), id && (setWho(id), setTab((lastTab = "fascicolo"))), top())} />
        : tab === "fascicolo" ? <File {...p} />
        : tab === "uscite" ? <Outings {...p} />
        : tab === "facce" ? <Faces key={v.double.id} {...p} />
        : tab === "registro" ? <Register {...p} />
        : <Room {...p} />}
    </div>
  );
}

// ------------------------------------------------------------------ il camerino
function Room(p: P) {
  const { v, says, go, pick, create } = p;
  const look = stanzaOf(v), w = v.list.find((x) => x.worn);
  const spots: Record<StanzaSpot, [string, () => void]> = {
    specchio: [w ? `Lo specchio: ${w.name}` : "Lo specchio: sei tu", () => (v.list.length ? (w && pick(w.id), go("fascicolo")) : create())], armadio: ["L'armadio dei vestiti", () => (v.list.length ? go("fascicolo") : create())], parrucche: ["Le parrucche", () => (v.list.length ? go("fascicolo") : create())],
    sughero: ["Il sughero: chi conosce chi", () => go("fascicolo")], scrivania: ["La scrivania: inventa qualcuno", () => (v.list.length < SLOTS ? create() : go("registro"))], porta: ["La porta: esci", () => go("uscite")],
  };
  const open = (id: string) => (pick(id), go("fascicolo"));
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={ROOM2_W} h={ROOM2_H} label={w ? `Il camerino. Nello specchio c'è ${w.name}` : "Il camerino"} draw={(g, t) => drawStanza(g, look, t)} focus={236} spots={(Object.keys(STANZA_SPOTS) as StanzaSpot[]).map((k) => ({ ...STANZA_SPOTS[k], id: k, label: spots[k][0], onClick: spots[k][1] }))} />
      {says}
      <section>
        <span className="spread"><span className="label">Le tue identità</span><small className="faint">{`${v.list.length} su ${SLOTS}`}</small></span>
        <div className="dv-cards">
          {v.list.map((x) => <Card key={x.id} x={x} onClick={() => (sfx.alias("carta"), open(x.id))} />)}
          {v.list.length < SLOTS ? <button className="dv-card blank" onClick={create}><b>{v.list.length ? "Un'altra vita" : "Inventa una persona"}</b><small className="dim">{v.book.born ? "servono carta, foto e un po' di fantasia" : "la prima è gratis"}</small></button> : null}
        </div>
      </section>
      <section>
        <span className="label">Come funziona</span>
        <p className="dim">Fuori ti chiedono di te: rispondi come dice il fascicolo, a memoria. Chi ti ascolta ricorda, e chi si conosce ne parla. Due versioni diverse fanno un filo rosso: passa a sistemarlo prima che si vedano. A cento sospetti il nome brucia.</p>
        <p className="dim">Un'identità addosso serve anche altrove: nelle sedi adatte al mestiere passi inosservato, al centralino suoni credibile, alla frontiera hai i documenti pronti.</p>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ le uscite
function Outings(p: P) {
  const { v, act, says, who, pick, create } = p;
  const l = v.list.filter((x) => !x.burning);
  const x = l.find((q) => q.id === who) ?? l.find((q) => q.worn) ?? l[0];
  if (!x) return <div className="panel-body list trip-body rf-body">{says}<p className="dim">Per uscire serve un nome che regga.</p><span className="rf-row"><button className="btn primary" onClick={create}>Inventa una persona</button></span></div>;
  const start = (cmd: string, more: Record<string, unknown>) => void act(cmd, { id: x.id, ...more }).then((r) => r && sfx.alias("porta"));
  const why = v.steps ? null : "per oggi hai finito le uscite";
  return (
    <div className="panel-body list trip-body rf-body">
      <section>
        <span className="spread"><span className="label">Chi esce?</span><small className={v.steps ? "t-amber" : "t-red"}>{v.steps === 1 ? "resta un'uscita, oggi" : `restano ${v.steps} uscite, oggi`}</small></span>
        <div className="dv-pick">{l.map((q) => <button key={q.id} aria-pressed={q === x} className={q === x ? "on" : ""} onClick={() => (sfx.alias("tasto"), pick(q.id))}><FaceImg face={q.face} /><b>{q.name}</b></button>)}</div>
        <span className="rf-row"><small className="dim">{v.notes === 1 ? "Hai un foglietto nella manica." : v.notes ? `Hai ${v.notes} foglietti nella manica.` : "Nessun foglietto nella manica."}</small><button className="btn small" disabled={v.notes >= 3 || v.credits < NOTE_COST} onClick={() => void act("notes").then((r) => r && sfx.alias("carta"))}>{`Scrivine uno: ${fmtCr(NOTE_COST)}`}</button></span>
      </section>
      {says}
      <section>
        <span className="spread"><span className="label">Inviti di oggi</span><small className="faint">pagano meglio, e fanno più domande</small></span>
        <div className="tb-cases">{v.invites.map((q) => { const j = q.job && q.job !== x.job; return (
          <article key={q.id} className={`tb-case ${q.done !== null ? "done" : ""}`}>
            <span className="spread"><b className="dv-place"><Ico id={`p:${q.place}`} k={2} />{q.title}</b><Grade n={q.grade} /></span>
            <p>{q.text}</p>
            <span className="spread"><small className={j ? "t-red" : "faint"}>{q.job ? `aspettano: ${JOBS[q.job].label}` : PLACES[q.place].label}</small>{q.done !== null ? <Stars3 n={q.done} /> : <span className="chip amber">{`fino a ${fmtCr(q.pay)}`}</span>}</span>
            {q.done === null ? <ActBtn label={`Vai come ${x.name}`} note={null} why={j ? "ha un altro mestiere" : why} onClick={() => start("invite", { invite: q.id })} /> : null}
          </article>); })}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Due passi</span><small className="faint">tre incontri, dove vuoi</small></span>
        <div className="dv-places">{PLACE_IDS.map((id) => <button key={id} disabled={Boolean(why)} onClick={() => start("out", { place: id })}><Ico id={`p:${id}`} k={2} /><span><b>{PLACES[id].label}</b><small className="dim">{PLACES[id].note}</small><small className="t-cyan">{`di solito porta ${PLACES[id].gives}`}</small></span></button>)}</div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ due facce
function Faces({ v, act, says }: P) {
  const d = v.double, [l, setL] = useState<number[]>([]);
  const tap = (i: number) => (sfx.alias("tasto"), setL(l.includes(i) ? l.filter((q) => q !== i) : [...l, i].slice(-2)));
  const cls = (i: number) => (d.done ? (d.done.pair.includes(i) ? "right" : d.done.pick.includes(i) ? "wrong" : "dim") : l.includes(i) ? "on" : "");
  return (
    <div className="panel-body list trip-body rf-body">
      <section>
        <span className="spread"><b className="tb-title">{`Chi è ${d.name}?`}</b><small className="faint">{v.book.doubles ? `${v.book.doublesOk} scoperte su ${v.book.doubles}` : "una al giorno"}</small></span>
        <p>Anche altri vivono due volte. Ognuna di queste persone racconta un ricordo: due non possono essere vere insieme. Trovale.</p>
      </section>
      {says}
      <div className="dv-says">{d.says.map((s, i) => <button key={i} className={cls(i)} disabled={Boolean(d.done)} aria-pressed={d.done ? undefined : l.includes(i)} onClick={() => tap(i)}><FaceImg face={s.who.face} /><span><b>{s.who.name}</b><span>{s.text}</span></span></button>)}</div>
      {d.done ? <p className={d.done.right ? "t-green" : "t-amber"}>{`${d.done.right ? "Trovata" : "Era un'altra coppia"}: non tornava questo: ${d.done.topic.toLowerCase()}.`}</p> : <span className="rf-row"><button className="btn primary" disabled={l.length !== 2} onClick={() => void act("double", { pick: l }).then((r) => r && sfx.alias(r.bad ? "male" : "festa"))}>{l.length === 2 ? "Non possono essere vere insieme" : l.length ? "Ancora una" : "Scegli due ricordi"}</button></span>}
      {d.choose ? <section className="tb-own service"><b>{`E adesso, che si fa con ${d.name}?`}</b><span className="rf-row"><ActBtn label="Un biglietto sotto la porta" note="un avviso, fra colleghi: calore −5" why={null} onClick={() => void act("tell", { how: "avvisa" }).then((r) => r && sfx.alias("carta"))} /><ActBtn label="Due righe a chi lo cerca" note="pagano in contanti" why={null} onClick={() => void act("tell", { how: "segnala" }).then((r) => r && sfx.alias("timbro"))} /></span></section> : null}
    </div>
  );
}

// ------------------------------------------------------------------ il registro
function Register({ v }: P) {
  const b = v.book;
  const st: [string, string][] = [["identità create", fmtN(b.born)], ["uscite", fmtN(b.outs)], ["senza una sbavatura", fmtN(b.perfect)], ["risposte giuste", fmtN(b.right)], ["risposte sbagliate", fmtN(b.wrong)], ["storie inventate lì per lì", fmtN(b.improv)], ["domande di mestiere", fmtN(b.quiz)], ["riconoscimenti schivati", fmtN(b.dodge)], ["storie rimesse a posto", fmtN(b.fixed)], ["confronti finiti male", fmtN(b.clashes)], ["nomi bruciati", fmtN(b.burnt)], ["salvati per un soffio", fmtN(b.saved)], ["abitudini rispettate", fmtN(b.habits)], ["giorni di fila, al massimo", fmtN(b.bestRun)], ["doppie vite scoperte", fmtN(b.doublesOk)], ["di fila, al massimo", fmtN(b.bestDouble)], ["guadagnati", fmtCr(b.earned)], ["sedi passate inosservate", fmtN(b.cover)], ["colpe prese da un altro nome", fmtN(b.blame)], ["telefonate credibili", fmtN(b.voice)], ["frontiere attraversate", fmtN(b.border)], ["persone che conoscono un tuo nome", fmtN(v.known)]];
  const places = PLACE_IDS.filter((k) => b.byPlace[k]) as PlaceId[], topics = TOPIC_IDS.filter((k) => b.byTopic[k]);
  return (
    <div className="panel-body list trip-body rf-body">
      <dl className="dv-stats">{st.map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n}</dd></div>)}</dl>
      {places.length ? <section><span className="label">I posti</span><ul className="dv-lines">{places.map((k) => { const [n, ok] = b.byPlace[k]!; return <li key={k}><Ico id={`p:${k}`} /><span>{PLACES[k].label}</span><Bar n={(100 * ok) / n} tone="green" label={`${ok} perfette su ${n}`} /><small className="dim">{`${ok} perfette su ${n}`}</small></li>; })}</ul></section> : null}
      {topics.length ? <section><span className="label">Che cosa ricordi meglio</span><ul className="dv-lines">{topics.map((k) => { const [n, ok] = b.byTopic[k]!; return <li key={k}><Ico id={`f:${k}`} /><span>{TOPICS[k]}</span><Bar n={(100 * ok) / n} tone="cyan" label={`${ok} giuste su ${n}`} /><small className="dim">{`${ok} giuste su ${n}`}</small></li>; })}</ul></section> : null}
      {b.graves.length ? <section><span className="label">Vite precedenti</span><div className="dv-graves">{b.graves.map((g, i) => <article key={i}><FaceImg face={g.face} /><span><b>{g.name}</b><small style={{ color: JOBS[g.job].color }}>{JOBS[g.job].label}</small><small className="dim">{g.days === 1 ? "un giorno" : `${g.days} giorni`}, {g.outs === 1 ? "un'uscita" : `${g.outs} uscite`}</small><small className={g.end === "bruciata" ? "t-red" : "faint"}>{g.end}</small></span></article>)}</div></section> : null}
      {b.log.length ? <section><span className="label">Diario</span><ul className="tb-loglist">{b.log.map((l, i) => <li key={i}><span className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : ""}>{l.text}</span><small className="faint">{ago(v.now - l.at)}</small></li>)}</ul></section> : <p className="dim">Ancora niente da raccontare. È un buon segno, per una vita segreta.</p>}
    </div>
  );
}
