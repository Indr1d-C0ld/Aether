// L'udienza: la scena, chi testimonia e le sue quattro frasi, il fascicolo, la giuria, l'arringa. Poi la sentenza.
import { useEffect, useRef, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { JUDGES, LAWYERS, PRESS, TONES, TONE_IDS, type CourtReply, type HearingView, type Tone, type VerdictView } from "../../../shared/court.ts";
import { sfx } from "../audio.ts";
import { AULA_H, AULA_SPOTS, AULA_W, aulaOf, drawAula, type AulaFx, type AulaSpot, type AulaView } from "../court-art.ts";
import { Pips } from "./AgencyBits.tsx";
import { Live } from "./BenchBits.tsx";
import { Docs, Ico, Jury, Person, Stars3, toneNote, votesWord, type Act } from "./CourtBits.tsx";
import { ActBtn, FaceImg } from "./Crowd.tsx";
import { Gains } from "./Travel.tsx";

/** L'ultima aula vista: la sentenza si legge nella stessa stanza. */
let lastRoom: AulaView | null = null;
export function Hearing({ h, act, says }: { h: HearingView; act: Act; says: React.ReactNode }) {
  const [claim, setClaim] = useState<number | null>(null);
  const [doc, setDoc] = useState<string | null>(null);
  const [leave, setLeave] = useState(false);
  const fx = useRef<AulaFx>(null);
  const room = aulaOf(h);
  lastRoom = room;
  const s = h.stand;
  useEffect(() => { setClaim(null), setDoc(null); }, [s?.n, h.closing]);
  const boom = (k: NonNullable<AulaFx>["k"], tone?: Tone) => (fx.current = { k, at: performance.now(), ...(tone ? { tone } : {}) });
  const down = (id: string) => () => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "smooth" });
  const spots: Record<AulaSpot, [string, () => void]> = { testimone: ["Chi testimonia", down("tb-stand")], giudice: ["Chi giudica", down("tb-log")], giuria: ["La giuria", down("tb-jury")], fascicolo: ["Il fascicolo", down("tb-docs")] };
  const after = (r: CourtReply | null) => r?.view.hearing ?? null;
  const object = async () => {
    if (claim === null || !doc) return;
    const was = h.broken;
    const n = after(await act("object", { i: claim, doc }));
    if (!n) return;
    if (n.broken > was) boom("rotto"), sfx.court("colpo"); else boom("sbagliato"), sfx.court("sbaglio");
    setDoc(null);
    document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
  };
  const speak = async (cmd: "appeal" | "closing", tone: Tone) => { const r = await act(cmd, { tone }); if (r?.view.hearing) boom("tono", tone), sfx.court("voce"); else if (r?.view.verdict) sfx.court(r.view.verdict.won ? "vinta" : "persa"); };
  const c = s && claim !== null ? s.claims[claim] : null;
  const vague = Boolean(c && !c.pressed && s!.claims[claim!]!.text === c.text && !c.broken);
  const picked = doc ? h.docs.find((d) => d.id === doc) : null;
  return (
    <div className="panel-body list trip-body rf-body tb-live">
      <Live w={AULA_W} h={AULA_H} label={`Udienza a ${h.city}. ${votesWord(h.votes)}`} draw={(g, t) => drawAula(g, room, t, fx.current)} focus={s ? 120 : 330} spots={(Object.keys(AULA_SPOTS) as AulaSpot[]).map((k) => ({ ...AULA_SPOTS[k], id: k, label: spots[k][0], onClick: spots[k][1] }))} />
      <div className="tb-bar">
        <span><small className="faint">{h.side === "difesa" ? "per la difesa" : "per l'accusa"}</small><b>{h.title}</b></span>
        <span><small className="faint">pazienza del giudice</small><Pips n={h.calls} max={h.callsMax} tone={h.calls < 2 ? "red" : "amber"} label={`Richiami rimasti: ${h.calls} su ${h.callsMax}`} /></span>
        <span><small className="faint">domande insistenti</small><Pips n={h.press} max={PRESS} tone="cyan" label={`Puoi insistere ancora ${h.press} volte`} /></span>
        <span><small className="faint">giuria</small><b className={h.votes >= 4 ? "t-green" : "t-amber"}>{votesWord(h.votes)}</b></span>
      </div>
      {s && !s.done && !h.closing ? null : says}
      <section id="tb-log" className="tb-log" aria-live="polite">{h.says.slice(-3).map((x, i) => <p key={`${h.says.length}-${i}`} className={x.who ? "" : "dim"}>{x.who ? <b>{x.who}</b> : null}<span>{x.text}</span></p>)}</section>
      {h.closing ? (
        <section>
          <span className="label">L'arringa</span>
          <p className="dim">Tre frasi, e poi decide la giuria. Ripetere lo stesso tono stanca; al centro pesano le testimonianze che hai fatto crollare.</p>
          <Closing h={h} onPick={(t) => void speak("closing", t)} />
        </section>
      ) : s ? (
        <>
          <section id="tb-stand">
            <span className="spread"><span className="label">{`Testimonianza ${s.n} di ${s.of}`}</span>{s.read ? <span className={`chip ${s.read === "mente" ? "red" : "green"}`}>{s.read === "mente" ? "sta mentendo" : "dice la verità"}</span> : null}</span>
            <div className="tb-stand">
              <Person w={s.who} big />
              <div className="tb-claims">
                {s.claims.map((x, i) => (
                  <button key={i} disabled={Boolean(s.done)} aria-pressed={claim === i} className={`${claim === i ? "on" : ""} ${x.broken ? "broken" : ""} ${x.nervous ? "nervous" : ""}`} onClick={() => (sfx.court("tasto"), setClaim(claim === i ? null : i))}>
                    <span>{`«${x.text}»`}</span>
                    {x.pressed ? <small className={x.nervous ? "t-amber" : "dim"}>{x.pressed}</small> : null}
                    {x.broken ? <small className="t-red">{x.broken}</small> : null}
                  </button>
                ))}
              </div>
            </div>
          </section>
          {s.done ? (
            <section className="tb-next"><p>{s.done === "crollato" ? "La testimonianza è crollata." : "Chi testimoniava torna a sedere."}</p><button className="btn primary" onClick={() => void act("next").then((r) => r && sfx.court(r.view.hearing?.closing ? "martello" : "passi"))}>{s.n < s.of ? "Avanti chi segue" : "Passa all'arringa"}</button></section>
          ) : (
            <>
              <div className={`tb-act ${claim === null ? "" : "hold"}`}>
                {says}
                <p>{claim === null ? "Scegli una frase, poi l'atto che la smentisce. Se torna tutto, nessuna domanda." : picked ? `Contro la frase ${claim + 1}: ${picked.title}.` : `Frase ${claim + 1}. Quale atto la smentisce?`}</p>
                <span className="rf-row">
                  <button className="btn primary" disabled={claim === null || !doc || h.calls < 1} onClick={() => void object()}><span>Contesta</span>{h.calls < 1 ? <small>il giudice non ammette altro</small> : h.shield ? <small>uno sbaglio non costa niente</small> : null}</button>
                  <button className="btn" disabled={claim === null || !vague || h.press < 1} onClick={() => void act("press", { i: claim }).then((r) => r && sfx.court("brusio"))}><span>Insisti</span><small>{h.press === 1 ? "ne resta una" : `ne restano ${h.press}`}</small></button>
                  <button className="btn" onClick={() => void act("pass").then((r) => r && (r.bad ? boom("sbagliato") : null, sfx.court(r.bad ? "brusio" : "passi")))}><span>Nessuna domanda</span><small>se dice la verità, è la mossa giusta</small></button>
                </span>
              </div>
              <section id="tb-docs"><span className="spread"><span className="label">Il fascicolo</span><small className="faint">non tutti gli atti c'entrano con chi parla adesso</small></span><Docs l={h.docs} sel={doc} onPick={(id) => (sfx.court("carta"), setDoc(doc === id ? null : id))} /></section>
              <section>
                <span className="label">Parla alla giuria</span>
                <Tones h={h} off={s.appealed ? "la giuria ti ha già ascoltato" : null} onPick={(t) => void speak("appeal", t)} />
              </section>
            </>
          )}
        </>
      ) : null}
      <section id="tb-jury"><span className="spread"><span className="label">La giuria</span><small className="faint">{`giudice ${JUDGES[h.judge].name}`}</small></span><Jury l={h.jury} live /></section>
      <section className="tb-side">
        <div className="tb-official"><FaceImg face={{ id: h.lawyer, sex: LAWYERS[h.lawyer].sex }} /><span><b>{LAWYERS[h.lawyer].name}</b><small className="dim">{LAWYERS[h.lawyer].does}</small><ActBtn label={LAWYERS[h.lawyer].power} note="una volta per udienza" why={!h.power ? "già fatto" : h.closing ? "tocca all'arringa" : null} onClick={() => void act("power").then((r) => r && sfx.court("carta"))} /></span></div>
        <span className="rf-row">{leave ? <><small className="dim">Chi se ne va perde la causa.</small><button className="btn danger" onClick={() => void act("quit").then((r) => r && sfx.court("persa"))}>Esci dall'aula</button><button className="btn" onClick={() => setLeave(false)}>Resta</button></> : <button className="btn small" onClick={() => setLeave(true)}>Abbandona l'udienza</button>}</span>
      </section>
    </div>
  );
}
function Tones({ h, off, onPick }: { h: HearingView; off: string | null; onPick: (t: Tone) => void }) {
  return <div className="tb-tones">{TONE_IDS.map((t) => <button key={t} disabled={Boolean(off)} onClick={() => onPick(t)}><Ico id={`t:${t}`} k={2} /><span><b>{TONES[t].label}</b><small className="dim">{TONES[t].what}</small><small className="t-cyan">{off ?? toneNote(h.jury, t)}</small></span></button>)}</div>;
}
function Closing({ h, onPick }: { h: HearingView; onPick: (t: Tone) => void }) {
  const step = Math.min(2, h.spoken);
  return (
    <>
      <small className="faint">{["Per cominciare", "Il punto", "Per finire"][step]}</small>
      <div className="tb-tones wide">{TONE_IDS.map((t) => <button key={t} onClick={() => onPick(t)}><Ico id={`t:${t}`} k={2} /><span><b>{h.closing![step]![t]}</b><small className="dim">{TONES[t].label}</small><small className="t-cyan">{toneNote(h.jury, t)}</small></span></button>)}</div>
    </>
  );
}

export function Verdict({ d, act, says, done }: { d: VerdictView; act: Act; says: React.ReactNode; done: () => void }) {
  const fx = useRef<AulaFx>({ k: d.won ? "vinta" : "persa", at: performance.now() });
  const room = lastRoom ? { ...lastRoom, witness: null, closing: true } : null;
  const pick = (cmd: string, more: Record<string, unknown>) => void act(cmd, more).then((r) => { if (r) sfx.court(cmd === "close" ? "tasto" : "timbro"), done(); });
  return (
    <div className="panel-body list trip-body rf-body">
      {room ? <Live w={AULA_W} h={AULA_H} label={d.won ? "L'aula applaude" : "L'aula si svuota"} draw={(g, t) => drawAula(g, room, t, fx.current)} focus={240} /> : null}
      <section className={`tb-verdict ${d.won ? "won" : "lost"}`}>
        <span className="spread"><b className="tb-title">{d.won ? "Causa vinta" : "Causa persa"}</b><Stars3 n={d.stars} /></span>
        <p>{`${d.title}: ${d.votes === 1 ? "un voto" : `${d.votes} voti`} su 7 dalla tua parte, ${d.score} punti su 100.`}</p>
        <p className="dim">{d.press}</p>
        {d.gains.length ? <Gains l={d.gains} /> : null}
      </section>
      {says}
      {d.pick ? (
        <section className="tb-start">
          <span className="label">E adesso?</span>
          <span className="rf-row">
            {d.canAppeal !== null ? <ActBtn label="Ricorri in appello" note={`${fmtCr(d.canAppeal)}, altra giuria, si può una volta sola`} why={null} onClick={() => pick("appealCase", {})} /> : null}
            <ActBtn label="Lavori utili" note="tre cose da fare in cinque giorni, e torna una parte del sequestro" why={null} onClick={() => pick("pick", { id: "servizio" })} />
            <ActBtn label="Paga la multa" note="e non ci si pensa più" why={null} onClick={() => pick("pick", { id: "multa" })} />
          </span>
        </section>
      ) : null}
      {d.truth ? <section><span className="label">Com'era andata davvero</span><p>{d.truth}</p></section> : null}
      <section>
        <span className="label">Il voto</span>
        <div className="tb-jury">{d.jury.map((j) => <span key={j.who.id} className={j.yes ? "m4" : "m0"}><FaceImg face={j.who.face} /><b>{j.who.name}</b><small className="dim">{j.temper}</small><small className={j.yes ? "t-green" : "t-red"}>{j.yes ? "a favore" : "contro"}</small></span>)}</div>
      </section>
      <section>
        <span className="label">Che cosa non tornava</span>
        <ul className="tb-recap">{d.recap.map((r, i) => <li key={i}><b>{r.who}</b><span className={r.hit ? "t-green" : "t-red"}>{r.hit ? "capito" : "sfuggito"}</span>{r.claim ? <span className="dim">{`«${r.claim}»`}</span> : null}<span>{r.doc ? `${r.doc}: ${r.why}` : r.why}</span></li>)}</ul>
      </section>
      {d.pick ? null : <button className="btn primary tb-close" onClick={() => pick("close", {})}>Esci dall'aula</button>}
    </div>
  );
}
