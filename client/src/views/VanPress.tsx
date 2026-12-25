// «Tiratura Solitaria»: il piazzale dove si stampa, i numeri da leggere, le tre persone che la fanno, e quello che si può fare con loro.
import { useCallback, useEffect, useState } from "react";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import {
  AD_CR, ANGLES, COPY_CR, DEPTH, SUB_CR, SUB_N, TITLE, WAYS, WAY_IDS,
  type Angle, type IssueView, type LoneId, type LoneReply, type LoneView, type Piece,
} from "../../../shared/loners.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { JOB_KIND, SENSES, SENSE_IDS } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { COVER_H, COVER_W, drawCover, drawPress, PRESS_H, PRESS_SPOTS, PRESS_W } from "../van-press.ts";
import { Live } from "./BenchBits.tsx";
import { ActBtn, FaceImg, openPerson } from "./Crowd.tsx";
import { Bar, hhmm } from "./PhoneBits.tsx";
import { fmtN, Gains, Tiny, Until } from "./Travel.tsx";
import type { P } from "./VanBits.tsx";

type Go = (cmd: string, more?: Record<string, unknown>, sound?: Parameters<typeof sfx.van>[0]) => Promise<LoneReply | null>;
type Room = "numeri" | "loro" | "fare" | "conti";
const ROOMS: Record<Room, string> = { numeri: "Le uscite", loro: "Loro tre", fare: "Dai una mano", conti: "I conti" };
let lastRoom: Room = "numeri";
let lastIssue: number | null = null;
const paintCover = (g: CanvasRenderingContext2D, id: string) => { const [n, cover, seed] = id.split(":"); drawCover(g, { n: +n!, cover: cover as IssueView["cover"], seed: +seed! }); };
const Cover = ({ i, k }: { i: IssueView; k: number }) => <Tiny w={COVER_W} h={COVER_H} k={k} paint={paintCover} id={`${i.n}:${i.cover}:${i.seed}`} label={`${TITLE}, numero ${i.n}`} />;

export function Press({ says: _says, act: _act, ...p }: P) {
  const [v, setV] = useState<LoneView | null>(null);
  const [said, setSaid] = useState<{ text: string; gains: string[]; by: LoneId | null; bad: boolean } | null>(null);
  const [room, setRoom] = useState<Room>(lastRoom);
  const lone = p.ctx.state.me.lone;
  const load = useCallback(async () => { const r = await net.do("lone", { cmd: "view" }, true); if (r.ok) setV((r.data as LoneReply).view); }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 30_000); return () => window.clearInterval(t); }, [load, lone?.here, lone?.fresh]);
  const go: Go = useCallback(async (cmd, more = {}, sound) => {
    const r = await net.do("lone", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSaid({ text: r.error ?? "qualcosa non ha funzionato", gains: [], by: null, bad: true }), null;
    const x = r.data as LoneReply;
    setV(x.view);
    if (sound) sfx.van(sound);
    setSaid(x.says || x.gains.length ? { text: x.says, gains: x.gains, by: x.by, bad: x.bad } : null);
    return x;
  }, []);
  if (!v) return <div className="panel-body dim">Un attimo…</div>;
  const off = v.now - Date.now();
  const met = v.who[0]!.met;
  const open = v.here && met;
  const pickRoom = (r: Room) => (sfx.click(), setSaid(null), setRoom((lastRoom = r)));
  const speaker = said?.by ? v.who.find((w) => w.id === said.by) : null;
  return (
    <div className="panel-body list trip-body rf-body lg">
      <Live w={PRESS_W} h={PRESS_H} label={v.at.exact ? "Il furgone della rivista" : "Nebbia, e forse un furgone"} focus={v.at.road ? 240 : 225}
        draw={(g, t) => drawPress(g, { city: v.at.city, hour: v.hour, sky: v.at.exact ? v.sky : "nebbia", who: open, road: Boolean(v.at.road), pick: said?.by ?? null }, t)}
        spots={open ? v.who.map((w) => ({ ...PRESS_SPOTS[w.id], id: w.id, label: w.name, onClick: () => pickRoom("loro") })) : []} />
      <span className="spread"><b>{TITLE}</b><span className="faint">{v.at.exact && v.at.city && !v.at.road ? `${v.at.city}, ${hhmm(v.hour)}, ${WEATHER[v.sky as Weather]}` : "da qualche parte"}</span></span>
      <p className="lg-where"><span className={v.here ? "t-green" : "dim"}>{v.at.text}</span>{v.at.road ? <small className="faint">arrivano fra <Until at={v.at.road.until} off={off} /></small> : null}</p>
      {said ? (
        <div className={`lg-said ${said.bad ? "bad" : ""}`} aria-live="polite">
          {speaker ? <FaceImg face={speaker.face} /> : null}
          <div>{speaker ? <b>{speaker.name}</b> : null}{said.text ? said.text.split("\n").map((x, k) => <p key={k}>{x}</p>) : null}{said.gains.length ? <Gains l={said.gains} /> : null}</div>
        </div>
      ) : null}
      {v.here && !met ? <section className="fg-card"><p>Un vecchio furgone con la faccia tonda, le tende tirate, tre antenne. Da dentro arrivano tre voci che parlano tutte insieme, e il rumore di qualcosa che stampa.</p><button className="btn primary" onClick={() => void go("knock", {}, "bussa")}>Bussa al furgone</button></section> : null}
      <div className="lg-rooms" role="tablist" aria-label={TITLE}>{(Object.keys(ROOMS) as Room[]).map((r) => <button key={r} role="tab" aria-selected={room === r} className={`btn small ${room === r ? "on" : ""}`} onClick={() => pickRoom(r)}><span>{ROOMS[r]}</span>{r === "fare" && (v.tales.length || v.jobs.some((j) => !j.taken)) && open ? <span className="chip violet">!</span> : null}</button>)}</div>
      {room === "numeri" ? <Issues v={v} go={go} off={off} /> : room === "loro" ? <Them v={v} go={go} /> : room === "fare" ? <Help v={v} go={go} /> : <Books v={v} />}
    </div>
  );
}

// ------------------------------------------------------------------ i numeri
const BY: Record<Piece["by"], string> = { l01: "John", l02: "Melvin", l03: "Ringo", x: "", lettore: "" };
const KIND: Record<Piece["k"], string> = { copertina: "In copertina", inchiesta: "Inchiesta", mondo: "Dal mondo", foto: "Un rullino, uno scatto", ferro: "Ferro e fili", voce: "La colonna di chi non c'è", lettera: "Lettere", annuncio: "Annunci" };
function Issues({ v, go, off }: { v: LoneView; go: Go; off: number }) {
  const [n, setN] = useState<number | null>(lastIssue);
  const i = v.issues.find((x) => x.n === n) ?? null;
  const open = (x: IssueView) => { sfx.van("stampa"); setN((lastIssue = x.n)); if (x.have && !x.read) void go("read", { n: x.n }); };
  if (i?.pieces) return <Reader i={i} v={v} go={go} close={() => (sfx.click(), setN((lastIssue = null)))} />;
  return (
    <>
      <section className="lg-sub">
        <div><b>{v.sub ? `Abbonamento: ${v.sub === 1 ? "ancora un numero" : `ancora ${v.sub} numeri`}` : "Senza abbonamento"}</b><small className="dim">Il prossimo numero esce fra <Until at={v.next} off={off} /></small></div>
        <ActBtn label={v.sub ? "Rinnova" : "Abbonati"} note={`${SUB_N} numeri, ${fmtCr(SUB_CR)}`} why={v.sub > SUB_N ? "l'abbonamento è già lungo" : null} onClick={() => void go("sub", {}, "stampa")} />
        <ActBtn label="Metti un annuncio" note={`vengono da te, ${fmtCr(AD_CR)}`} why={v.adWhy} onClick={() => void go("ad", {}, "alieno")} />
      </section>
      {v.ad ? <p className="lg-ad dim">{v.ad.mine ? `Il tuo annuncio è uscito: stanno venendo a ${v.ad.city}.` : `In ultima pagina qualcuno li aspetta a ${v.ad.city}.`}</p> : null}
      <div className="lg-shelf">{v.issues.map((x) => (
        <article key={x.n} className={x.have ? "have" : ""}>
          <button className="lg-cover" onClick={() => (x.have ? open(x) : void go("buy", { n: x.n }, "stampa"))} aria-label={x.have ? `Leggi il numero ${x.n}` : `Compra il numero ${x.n}`}><Cover i={x} k={1} />{x.have && !x.read ? <span className="chip green">nuovo</span> : null}</button>
          <b>{x.title}</b>
          <button className="btn small" onClick={() => (x.have ? open(x) : void go("buy", { n: x.n }, "stampa"))}>{x.have ? "Leggi" : `Compra, ${fmtCr(COPY_CR)}`}</button>
        </article>
      ))}</div>
    </>
  );
}
const ago = (ms: number) => { const d = Math.floor(ms / 86_400_000); return d < 1 ? "appena uscito" : d === 1 ? "uscito ieri" : `uscito ${d} giorni fa`; };
function Reader({ i, v, go, close }: { i: IssueView; v: LoneView; go: Go; close: () => void }) {
  const l = i.pieces!;
  const big = l.filter((p) => p.k !== "lettera" && p.k !== "annuncio" && p.k !== "voce"), voice = l.find((p) => p.k === "voce");
  const head = l[0]!;
  const face = (p: Piece) => (p.by in BY && BY[p.by] ? v.who.find((w) => w.id === p.by)?.face : null);
  return (
    <div className="lg-paper">
      <span className="spread"><button className="btn small" onClick={close}>Chiudi la rivista</button><span className="faint">{`numero ${i.n}, ${ago(v.now - i.at)}`}</span></span>
      <div className="lg-front">
        <Cover i={i} k={2} />
        <div>
          <h3>{head.title}</h3><p>{head.text}</p>{head.sign ? <small>{`Raccontata da ${head.sign}`}</small> : <small>{`di ${BY[head.by] || "un lettore"}`}</small>}
          <span className="rf-row">
            <ActBtn label="Segui la pista" note={i.lead ? "già seguita" : "un indirizzo fra le righe"} why={i.lead ? "già seguita" : null} onClick={() => void go("lead", { n: i.n }, "guarda")} />
            <ActBtn label="Passala alla tua radio" note={i.air ? "già passata" : "una notizia vera"} why={i.air ? "già passata" : null} onClick={() => void go("air", { n: i.n }, "ascolta")} />
          </span>
        </div>
      </div>
      <div className="lg-cols">{big.slice(1).map((p, k) => { const f = face(p); return (
        <article key={k}><small className="lg-kind">{KIND[p.k]}</small><h4>{p.title}</h4><p>{p.text}</p><small className="lg-by">{f ? <FaceImg face={f} /> : null}<span>{p.sign ? `raccontata da ${p.sign}` : BY[p.by]}</span></small></article>
      ); })}</div>
      {voice ? (
        <article className="lg-voice"><small className="lg-kind">{KIND.voce}</small><h4>{voice.title}</h4><p>{voice.text}</p><b translate="no" data-i18n="off">{voice.sign}</b>
          {i.anagram ? i.anagram.done ? <small>Sotto la firma, a matita: «Il Reticolo».</small> : <div className="lg-ana"><small>La firma cambia a ogni numero, le lettere no. Che cosa nasconde?</small><span className="rf-row">{i.anagram.opts.map((o, k) => <button key={o} translate="no" data-i18n="off" className="btn small" onClick={() => void go("ana", { n: i.n, i: k }, "tasto")}>{o}</button>)}</span></div> : null}
        </article>
      ) : null}
      <div className="lg-back">
        <section><small className="lg-kind">{KIND.lettera}</small>{l.filter((p) => p.k === "lettera").map((p, k) => <article key={k}><h4>{p.title}</h4><p>{p.text}</p>{p.pid ? <button className="lg-sign" onClick={() => openPerson(p.pid!)}>{`${p.sign}, ${p.city}`}</button> : null}</article>)}</section>
        <section><small className="lg-kind">{KIND.annuncio}</small><ul>{l.filter((p) => p.k === "annuncio").map((p, k) => <li key={k}>{p.text}</li>)}</ul></section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ loro tre
function Them({ v, go }: { v: LoneView; go: Go }) {
  return (
    <div className="lg-three">{v.who.map((w) => (
      <article key={w.id}>
        <div className="lg-who"><button className="ce-face" title={w.name} onClick={() => openPerson(w.id)}><FaceImg face={w.face} size={128} /></button><div><b>{w.met ? w.name : "Qualcuno"}</b><small className="dim">{w.trade}</small><small className="t-cyan">{w.place ? `${w.act}, ${w.place}` : w.act}</small></div></div>
        {w.met ? <Bar label="Fiducia" v={Math.max(0, w.trust)} max={100} tone={w.trust >= 50 ? "green" : "cyan"} note={`${w.trust}`} /> : null}
        <div className="lg-topics">{w.topics.map((t) => <button key={t.id} className={`btn small ${t.said ? "said" : ""}`} disabled={Boolean(t.why)} onClick={() => void go("topic", { who: w.id, id: t.id }, "bussa")}><span>{t.label}</span>{t.why ? <small>{t.why}</small> : t.said ? <small>già raccontato</small> : null}</button>)}</div>
      </article>
    ))}</div>
  );
}

// ------------------------------------------------------------------ dare una mano
function Help({ v, go }: { v: LoneView; go: Go }) {
  const [t, setT] = useState<string | null>(null);
  if (!v.here || !v.who[0]!.met) return <section className="fg-card"><p>{v.here ? "Prima bisogna bussare." : "Le consegne, le bozze, il sotterraneo e le lezioni si fanno al loro furgone. Se hai fretta, metti un annuncio: leggono soltanto quello."}</p><span className="label">Le storie che hai da parte</span><Tales v={v} t={t} setT={setT} go={null} /></section>;
  const d = v.dun;
  return (
    <>
      <section><span className="spread"><span className="label">Le tue storie, per il prossimo numero</span><small className="faint">nascono dai ritratti completi delle veglie</small></span><Tales v={v} t={t} setT={setT} go={go} /></section>
      <section><span className="label">Hanno bisogno di un furgone che parte</span>
        <div className="ce-jobs">{v.jobs.map((j) => { const w = v.who.find((x) => x.id === j.who)!; return (
          <article key={j.id} className={j.taken ? "mine" : ""}>
            <div className="ce-from"><span className="ce-face"><FaceImg face={w.face} /></span><div><b>{w.name}</b><p>{j.text}</p></div></div>
            <span className="rf-row"><span className="chip violet">{JOB_KIND[j.kind]}</span><span className="chip cyan">{`verso ${j.to}`}</span>{j.cells ? <span className="chip amber">{`${j.cells} caselle libere`}</span> : null}</span>
            <span className="spread"><small className="faint">{j.taken ? "preso: è nel cortile, con gli altri lavori" : "tre giorni di tempo"}</small><b className="t-amber">{fmtCr(j.cr)}</b></span>
            {j.taken ? null : <ActBtn label="Ci penso io" note={null} why={j.why} onClick={() => void go("job", { id: j.id }, "monta")} />}
          </article>
        ); })}</div>
      </section>
      <div className="fg-two">
        <section className="lg-proof"><span className="spread"><span className="label">Le bozze di John</span><small className="faint">{v.proofs === 1 ? "resta un foglio, oggi" : `restano ${v.proofs} fogli, oggi`}</small></span>
          {v.proof ? <><p className="dim">Una di queste righe è falsa. Cancellala.</p><div className="lg-lines">{v.proof.lines.map((x, k) => <button key={k} disabled={v.proof!.out.includes(k)} onClick={() => void go("proof", { i: k }, "tasto")}><b>{x.text}</b><small>{v.proof!.out.includes(k) ? "Ringo dice che è giusta" : `si controlla così: ${x.where}`}</small></button>)}</div><button className="btn small" disabled={v.proof.out.length > 0} onClick={() => void go("hint", {}, "ascolta")}><span>Chiedi a Ringo</span><small>ne toglie una, e la paga scende</small></button></>
            : <><p className="dim">Quattro notizie, una inventata. Le altre si possono controllare: il mondo è là fuori.</p><button className="btn" disabled={!v.proofs} onClick={() => void go("sheet", {}, "stampa")}>Prendi un foglio</button></>}
        </section>
        <section className="lg-dun"><span className="spread"><span className="label">Il sotterraneo di Ringo</span><small className="faint">{d ? `stanza ${d.room + 1} di ${DEPTH}` : "una partita al giorno"}</small></span>
          {d ? <>
            <div className="lg-depth" aria-hidden="true">{Array.from({ length: DEPTH }, (_, k) => <i key={k} className={k < d.room ? "past" : k === d.room ? "now" : ""} />)}</div>
            <span className="rf-row"><span className="chip red">{d.hp === 1 ? "una vita" : `${d.hp} vite`}</span><span className="chip amber">{`bottino: ${d.gold}`}</span><span className="chip green">{`qui dentro: ${d.prize}`}</span></span>
            {d.last ? <p className={`lg-die ${d.last.ok ? "t-green" : "t-red"}`} key={`${d.room}${d.hp}`}><b className="lg-cube">{d.last.die}</b><span>{d.last.say}</span></p> : null}
            <p className={d.boss ? "t-violet" : ""}>{d.foe}</p>
            <span className="rf-row">{WAY_IDS.map((w) => <button key={w} className="btn" onClick={() => void go("dun", { way: w }, "tasto")}><span>{WAYS[w]}</span><small>{d.need[w] >= 6 ? "serve un 6" : `serve ${d.need[w]} o più`}</small></button>)}</span>
            <button className="btn small" disabled={!d.room} onClick={() => void go("dun", { way: "out" }, "cartolina")}>Basta così: esci con il bottino</button>
          </> : <><p className="dim">Sette stanze, tre vite, un dado. A ogni porta si può tornare indietro: chi cade lascia giù metà del bottino.</p><ActBtn label="Scendi" note="tocca a te aprire la porta" why={v.dunWhy} onClick={() => void go("dun", {}, "alieno")} /></>}
        </section>
      </div>
      <section><span className="label">Una lezione per la prossima veglia</span><p className="dim">{v.trick ? `Alla prossima veglia: ${SENSES[v.trick].label}, due punti in più.` : "Chi passa le notti a guardare le finestre ha sempre qualcosa da insegnare. Se il loro furgone è in città, poi, uno dei tre ti guarda le spalle."}</p>
        <span className="rf-row">{SENSE_IDS.map((k) => <ActBtn key={k} label={SENSES[k].label} note="+2 alla prossima" why={v.trickWhy} onClick={() => void go("trick", { sense: k }, k === "occhio" ? "guarda" : k === "orecchio" ? "ascolta" : "scatto")} />)}</span>
      </section>
    </>
  );
}
function Tales({ v, t, setT, go }: { v: LoneView; t: string | null; setT: (x: string | null) => void; go: Go | null }) {
  if (!v.tales.length) return <p className="dim">Nessuna, per ora. Un ritratto completo durante una veglia diventa una storia.</p>;
  return <div className="lg-tales">{v.tales.map((x) => (
    <article key={x.id} className={t === x.id ? "on" : ""}>
      <button className="lg-tale" disabled={!go} aria-expanded={t === x.id} onClick={() => (sfx.click(), setT(t === x.id ? null : x.id))}><FaceImg face={x.face} /><span><b>{x.name}</b><small className="dim">{`${x.spotName}, ${x.city}`}</small></span></button>
      {go && t === x.id ? <span className="rf-row">{(Object.keys(ANGLES) as Angle[]).map((k) => <button key={k} className="btn" onClick={() => void go("sell", { id: x.id, how: k }, "stampa").then((r) => r && setT(null))}><span>{ANGLES[k].label}</span><small>{ANGLES[k].note}</small></button>)}</span> : null}
    </article>
  ))}</div>;
}

// ------------------------------------------------------------------ i conti
function Books({ v }: { v: LoneView }) {
  const b = v.book, top = Math.max(1, ...v.runs);
  const dl = (l: [string, string][]) => <dl className="rf-stats">{l.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>;
  return (
    <div className="trip-cols">
      <section>
        <span className="label">Tu e la rivista</span>
        {dl([["Numeri letti", fmtN(b.read)], ["Copie comprate sciolte", fmtN(b.bought)], ["Storie pubblicate", fmtN(b.sold)], ["Con i volti coperti", fmtN(b.angles.coperto)], ["Con nome e cognome", fmtN(b.angles.nome)], ["Lasciate decidere a John", fmtN(b.angles.john)], ["Annunci in ultima pagina", fmtN(b.ads)], ["Guadagnato con loro", fmtCr(b.earned)]])}
        <span className="label">Al loro furgone</span>
        {dl([["Consegne fatte", fmtN(b.jobs)], ["Copie portate in giro", fmtN(b.copies)], ["Bozze corrette", `${fmtN(b.proofOk)} su ${fmtN(b.proofs)}`], ["Partite nel sotterraneo", fmtN(b.dun)], ["La stanza più lontana", b.deep ? `${b.deep} di ${DEPTH}` : "—"], ["Bottino portato fuori", fmtCr(b.gold)], ["Confidenze ascoltate", `${b.topics} su ${v.topicsAll}`]])}
      </section>
      <div className="trip-side">
        <section><span className="spread"><span className="label">La tiratura</span><b className="t-amber">{`${fmtN(v.run)} copie`}</b></span>{v.runs.length > 1 ? <div className="oa-bars day">{v.runs.map((n, i) => <i key={i} style={{ height: `${Math.max(4, (n / top) * 100)}%` }} title={fmtN(n)} />)}</div> : null}<p className="dim">Cresce con le consegne, con le storie, e con ogni copia che qualcuno compra davvero.</p></section>
        <section><span className="spread"><span className="label">Dove vi siete visti</span><small className="faint">{b.cities.length}</small></span>{b.cities.length ? <span className="rf-row">{b.cities.map((c) => <span key={c} className="chip cyan">{c}</span>)}</span> : <p className="dim">Da nessuna parte, ufficialmente.</p>}</section>
        {b.log.length ? <section><span className="label">Appunti</span><ul className="ag-log">{b.log.slice(0, 16).map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul></section> : null}
      </div>
    </div>
  );
}
