// Il centralino, le altre pagine: comporre un numero, gli incarichi, le voci e il quaderno, la stanza, il registro.
import { useMemo, useState } from "react";
import { HOW, TEMPERS } from "../../../shared/crowd.ts";
import { AIMS, AIM_IDS, KIT, KIT_KEYS, MASKS, MASK_IDS, SETUP, SET_KEYS, type AimId, type JobRule, type MaskId, type NumRow } from "../../../shared/calls.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { Pips } from "./AgencyBits.tsx";
import { AimImg, AimTag, END_WORD, MaskImg, MaskTag, mmss, type P } from "./CallsBits.tsx";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { Bar } from "./PhoneBits.tsx";
import { fmtN, Until } from "./Travel.tsx";

export const STATE: Record<NumRow["state"], [string, string]> = { risponde: ["risponderebbe", "t-green"], dorme: ["dorme", "t-violet"], segreteria: ["fuori: segreteria", "t-amber"], muto: ["non può rispondere", "t-red"], "non si sa": ["chissà", "faint"] };
export const RULE: Record<JobRule, string> = { pulito: "riaggancia con grazia", voce: "con la tua voce", corta: "in sei battute", quieta: "senza insospettire", maschera: "con la voce chiesta" };
type Filter = "tutti" | "sveglia" | "nuovi" | "torto";
export type Draft = { pid: string | null; mask: MaskId; aim: AimId };
/** Perché quella voce, con quello scopo e quella persona, non va. */
export function whyNot(p: P, r: NumRow | undefined, d: Draft): string | null {
  const { v } = p;
  if (!r) return "scegli chi chiamare";
  if (r.why) return r.why;
  if (v.coins < 1) return "per oggi hai finito i gettoni";
  if (v.hush > v.now) return "il quadro è spento";
  if (v.tapped && d.mask !== "te") return "c'è chi ascolta: solo con la tua voce";
  if (d.mask === "te" && !AIMS[d.aim].open) return "una cosa così non si chiede con la propria voce";
  if (d.mask !== "te" && (d.aim === "avviso" || d.aim === "scusa")) return "questo si fa solo con la propria voce";
  if (d.aim === "scusa" && !r.burnt) return "non hai niente da farti perdonare";
  return null;
}
export function Dial(p: P & { d: Draft; set: (d: Draft) => void }) {
  const { v, act, says, d, set } = p;
  const [f, setF] = useState<Filter>("tutti");
  const [find, setFind] = useState("");
  const rows = useMemo(() => v.people.filter((r) => (f === "tutti" || (f === "sveglia" ? r.state === "risponde" : f === "nuovi" ? !r.known : r.burnt)) && `${r.name ?? ""} ${r.handle ?? ""} ${r.trade} ${r.city}`.toLowerCase().includes(find.trim().toLowerCase())), [v.people, f, find]);
  const r = v.people.find((x) => x.id === d.pid);
  const why = whyNot(p, r, d);
  const m = v.masks.find((x) => x.id === d.mask)!;
  const burnt = r && m.burnt.includes(r.city);
  const good = MASKS[d.mask].good.includes(d.aim);
  const call = () => void act("dial", { pid: d.pid, mask: d.mask, aim: d.aim }).then((x) => { if (x) sfx.calls(x.view.call ? "compone" : "vuoto"); });
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <div className="ce-dial">
        <section>
          <span className="spread"><span className="label">Chi chiamare</span><small className="faint">{`${rows.length} numeri`}</small></span>
          <span className="rf-row"><input value={find} placeholder="nome, mestiere, città" aria-label="Cerca un numero" onChange={(e) => setFind(e.target.value)} /><select value={f} aria-label="Quali numeri" onChange={(e) => setF(e.target.value as Filter)}><option value="tutti">tutti</option><option value="sveglia">chi risponderebbe</option><option value="nuovi">sconosciuti</option><option value="torto">chi ti ha smascherato</option></select></span>
          <div className="ce-nums">{rows.map((x) => (
            <button key={x.id} className={d.pid === x.id ? "on" : ""} aria-pressed={d.pid === x.id} onClick={() => (sfx.calls("tasto"), set({ ...d, pid: x.id }))}>
              <FaceImg face={x.face} />
              <span><b className={x.name ? "" : "cap"}>{x.name ?? x.trade}</b><small className="dim">{x.name ? `${x.trade}, ${x.city}` : x.city}</small><small className={STATE[x.state][1]}>{`${x.clock}, ${x.act ?? STATE[x.state][0]}`}</small></span>
              <span className="ce-tags">{x.hard ? <span className="chip violet">difficile</span> : null}{x.burnt ? <span className="chip red">offesa</span> : null}{x.known ? <small className="faint">{`fiducia ${x.trust}`}</small> : null}</span>
            </button>
          ))}{rows.length ? null : <p className="dim">Nessun numero così. Domani l'elenco cambia.</p>}</div>
        </section>
        <section className="ce-side">
          {r ? (
            <div className="ce-card">
              <button className="ce-face" title="Apri il dossier" disabled={!r.known} onClick={() => openPerson(r.id)}><FaceImg face={r.face} /></button>
              <span><b>{r.name ?? "Una persona mai sentita"}</b><small className="dim">{`${r.trade}, ${r.city}`}</small><small className={STATE[r.state][1]}>{`là sono le ${r.clock}: ${STATE[r.state][0]}`}</small></span>
              <div>
                {r.temper ? <small className="t-cyan">{`Carattere: ${r.temper}`}</small> : <small className="faint">Il suo carattere non lo conosci ancora</small>}
                {r.facts.length ? <ul className="ce-facts">{r.facts.map((x) => <li key={x}>{x}</li>)}</ul> : null}
                {r.signs.length ? <small className="t-amber">{r.signs.join(". ")}</small> : null}
                {r.calls ? <small className="dim">{r.mask ? `Vi siete già parlati: per questa persona sei «${MASKS[r.mask].label}»` : "Vi siete già parlati"}</small> : null}
              </div>
            </div>
          ) : <p className="dim">Scegli un numero dall'elenco. Di chi conosci sai già qualcosa: è metà della telefonata.</p>}
          <span className="label">Chi sei, stavolta</span>
          <div className="ce-masks">{v.masks.filter((x) => x.have).map((x) => <button key={x.id} className={`${d.mask === x.id ? "on" : ""} ${r && x.burnt.includes(r.city) ? "burnt" : ""}`} aria-pressed={d.mask === x.id} style={{ borderBottomColor: MASKS[x.id].color }} onClick={() => (sfx.calls("tasto"), set({ ...d, mask: x.id, aim: x.id === "te" ? (AIMS[d.aim].open ? d.aim : "chiacchiera") : d.aim === "avviso" || d.aim === "scusa" ? "chiacchiera" : d.aim }))}><MaskImg id={x.id} /><span>{MASKS[x.id].label}</span></button>)}</div>
          <p className="dim">{MASKS[d.mask].note}{burnt ? <b className="t-red">{` A ${r.city} questa voce la conoscono già.`}</b> : null}</p>
          <span className="label">Che cosa cerchi</span>
          <div className="ce-aims">{AIM_IDS.map((a) => { const x = whyNot(p, r, { ...d, aim: a }); const off = d.mask === "te" ? !AIMS[a].open || (a === "scusa" && Boolean(r) && !r!.burnt) : a === "avviso" || a === "scusa"; return <button key={a} className={d.aim === a ? "on" : ""} aria-pressed={d.aim === a} disabled={off} title={off ? (x ?? "") : AIMS[a].note} onClick={() => (sfx.calls("tasto"), set({ ...d, aim: a }))}><AimImg id={a} /><span>{AIMS[a].label}</span>{MASKS[d.mask].good.includes(a) ? <i className="ce-fit" title="questa voce è fatta per questo" /> : null}</button>; })}</div>
          <p className="dim">{AIMS[d.aim].note} <small className="faint">{`${AIMS[d.aim].steps.join(", poi ")}.`}</small></p>
          <p>{good ? <span className="t-green">Questa voce è fatta per questo.</span> : <span className="faint">Con questa voce la domanda suona un po' strana.</span>}</p>
          <span className="rf-row"><button className="btn primary" disabled={Boolean(why)} onClick={call}><span>Componi il numero</span><small>{why ?? (v.coins === 1 ? "è l'ultimo gettone" : `un gettone su ${v.coins}`)}</small></button><button className={`btn small ${v.easy ? "on" : ""}`} aria-pressed={v.easy} onClick={() => void act("easy")}><span>Senza fretta</span><small>{v.easy ? "nessun conto alla rovescia" : "si risponde a tempo"}</small></button></span>
        </section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ gli incarichi
export function Jobs({ v, says, dial }: P) {
  const h = v.hard;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">Gli incarichi di oggi</span><small className="faint">cambiano a mezzanotte</small></span>
        <p className="dim">Qualcuno ti chiede di telefonare al posto suo. Il compenso arriva appena riagganci, se è andata come voleva.</p>
        <div className="ce-jobs">{v.jobs.map((j) => (
          <article key={j.id} className={j.done ? "done" : ""}>
            <div className="ce-from"><button className="ce-face" title={j.client.name} onClick={() => openPerson(j.client.id)}><FaceImg face={j.client.face} /></button><p>{j.text}</p></div>
            <span className="rf-row"><AimTag id={j.aim} /><small className="dim">{`fino a: ${AIMS[j.aim].steps[j.step - 1]}`}</small>{j.rule ? <span className="chip amber">{j.rule === "maschera" && j.mask ? MASKS[j.mask].label : RULE[j.rule]}</span> : null}</span>
            <div className="ce-to"><FaceImg face={j.who.face} /><span><b>{j.who.name}</b><small className="dim">{`${j.who.trade}, ${j.who.city}`}</small></span></div>
            {j.done ? <b className="t-green">Fatto</b> : <button className="btn" onClick={() => dial(j.pid, j.rule === "voce" ? "te" : j.mask, j.aim)}><span>Prepara la telefonata</span><small className="t-amber">{fmtCr(j.cr)}</small></button>}
          </article>
        ))}{v.jobs.length ? null : <p className="dim">Oggi nessuno ha bisogno di una voce. Succede, di rado.</p>}</div>
      </section>
      {h ? (
        <section className="ce-hard">
          <span className="spread"><span className="label">Il numero difficile della settimana</span><small className="faint">cambia fra <Until at={h.until} off={v.now - Date.now()} /></small></span>
          <div className="ce-from"><button className="ce-face" title={h.name} onClick={() => openPerson(h.pid)}><FaceImg face={h.face} size={128} /></button><div><b>{h.name}</b><small className="dim">{`${h.trade}, ${h.city}`}</small><p>{h.text}</p><span className="rf-row"><Pips n={h.got} max={3} tone="violet" label={`Il risultato migliore: ${h.got} su 3`} /><small className="faint">{`${fmtCr(h.cr)} a gradino, uno alla volta`}</small></span>{h.got >= 3 ? <b className="t-green">Un numero difficile, e non per te.</b> : <button className="btn" disabled={h.tried} onClick={() => dial(h.pid)}><span>Prepara la telefonata</span><small>{h.tried ? "per oggi ci hai già provato" : "una volta al giorno"}</small></button>}</div></div>
        </section>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ le voci, e il quaderno
export function Voices({ v, act, says, ctx }: P) {
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">Le voci che sai fare</span><small className="faint">{`${v.masks.filter((m) => m.have).length} su ${MASK_IDS.length}`}</small></span>
        <div className="ce-voices">{v.masks.map((m) => { const d = MASKS[m.id]; const use = v.book.byMask[m.id]; return (
          <article key={m.id} className={m.have ? "" : "miss"} style={{ borderLeftColor: d.color }}>
            <span className="spread"><span className="oa-what"><MaskImg id={m.id} k={2} /><b>{d.label}</b></span>{m.have ? <Pips n={m.level} max={5} tone="cyan" label={`mestiere ${m.level} su 5`} /> : null}</span>
            <p className="dim">{d.note}</p>
            <span className="ce-goods"><small className="faint">Buona per</small>{d.good.map((a) => <span key={a} className="oa-what"><AimImg id={a} /><small>{AIMS[a].label}</small></span>)}</span>
            {use ? <small className="dim">{use[1] ? `${use[0]} telefonate, ${use[1]} andate a monte` : use[0] === 1 ? "una telefonata" : `${use[0]} telefonate`}</small> : null}
            {m.burnt.length ? <small className="t-red">{`Per qualche giorno la riconoscono a: ${m.burnt.join(", ")}`}</small> : null}
            {m.have ? null : <button className="btn small" disabled={!m.teacher && ctx.state.me.credits < d.cost} onClick={() => void act("learn", { id: m.id }).then((r) => r && sfx.calls("bene"))}><span>{m.teacher ? `Fattela insegnare da ${m.teacher}` : "Provala davanti allo specchio"}</span><small className="t-amber">{m.teacher ? "gratis" : fmtCr(d.cost)}</small></button>}
          </article>
        ); })}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Il quaderno delle frasi</span><small className="faint">{`${v.phrases.length} su ${v.phraseMax}`}</small></span>
        <p className="dim">Le cose migliori dette al telefono: confidenze, segreterie, chiamate passate alle spine.</p>
        {v.phrases.length ? <ul className="ce-notes">{[...v.phrases].reverse().map((x) => <li key={x.id} className={x.id.startsWith("s:") ? "spine" : x.id.startsWith("m:") ? "segr" : ""}>{x.text}</li>)}</ul> : <p className="dim">Pagine bianche.</p>}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ la stanza
export function Room({ v, act, says, ctx }: P) {
  const cr = ctx.state.me.credits;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="label">Gli attrezzi</span>
        <div className="oa-kit">{KIT_KEYS.map((k) => { const n = v.kit[k]; const s = KIT[k].steps[n]!; const up = KIT[k].steps[n + 1]; return <article key={k}><span className="spread"><b>{KIT[k].label}</b><Pips n={n + 1} max={4} tone="cyan" label={`grado ${n + 1} su 4`} /></span><span>{s.label}</span><small className="dim">{s.note}</small>{up ? <><small className="faint">{up.note}</small><button className="btn small" disabled={cr < up.cost} onClick={() => void act("kit", { id: k }).then((r) => r && sfx.cash())}><span>{up.label}</span><small className="t-amber">{fmtCr(up.cost)}</small></button></> : <small className="t-green">di meglio non ce n'è</small>}</article>; })}</div>
      </section>
      {SET_KEYS.map((k) => (
        <section key={k}><span className="label">{SETUP[k].label}</span><span className="rf-row">{Object.entries(SETUP[k].opts).map(([id, o]) => { const mine = !o.cost || v.owned.includes(`${k}.${id}`); return <button key={id} className={`btn small ${v.setup[k] === id ? "on" : ""}`} aria-pressed={v.setup[k] === id} disabled={!mine && cr < o.cost} onClick={() => (sfx.calls("tasto"), void act("setup", { k, id }))}><span>{o.label}</span>{mine ? null : <small className="t-amber">{fmtCr(o.cost)}</small>}</button>; })}</span></section>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ il registro
const TEMPER_NAME = Object.fromEntries(TEMPERS.map((t) => [t.id, t.label]));
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
export function Register({ v, says }: P) {
  const b = v.book;
  const [open, setOpen] = useState<number | null>(null);
  const dl = (l: [string, string][]) => <dl className="rf-stats">{l.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>;
  const masks = MASK_IDS.filter((k) => b.byMask[k]).sort((x, y) => b.byMask[y]![0] - b.byMask[x]![0]);
  const aims = AIM_IDS.filter((k) => b.byAim[k]).sort((x, y) => b.byAim[y]! - b.byAim[x]!);
  const tempers = Object.entries(b.byTemper).sort((x, y) => y[1][0] - x[1][0]);
  const hi = Math.max(1, ...b.byHour);
  const said = b.right + b.wrong;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">Le ultime telefonate</span><small className="faint">si aprono: c'è tutto quello che vi siete detti</small></span>
        {b.past.length ? <div className="ce-past">{b.past.map((r) => (
          <article key={r.at} className={r.end}>
            <button aria-expanded={open === r.at} onClick={() => (sfx.click(), setOpen(open === r.at ? null : r.at))}><FaceImg face={r.face} /><span><b>{r.name}</b><small className="dim">{`${r.city}, ${mmss(r.secs)}, ${END_WORD[r.end]}`}</small></span><span className="ce-as"><MaskTag id={r.mask} /><AimTag id={r.aim} /></span><Pips n={r.step} max={3} tone="amber" label={`Ottenuto: ${r.step} su 3`} /></button>
            {open === r.at ? <div className="ce-lines all">{r.lines.map((l, i) => <p key={i} className={`${l.who} ${l.tone ? `q-${l.tone === "così" ? "cosi" : l.tone}` : ""}`}>{l.text}</p>)}</div> : null}
          </article>
        ))}</div> : <p className="dim">La prima telefonata finisce qui, parola per parola.</p>}
      </section>
      <div className="trip-cols">
        <section>
          <span className="label">Le telefonate</span>
          {dl([["Telefonate", fmtN(b.calls)], ["Tempo in linea", mmss(b.secs)], ["La più lunga", mmss(b.longest)], ["Chiuse con grazia", `${fmtN(b.clean)} (${pct(b.clean, b.calls)})`], ["Voci smascherate", `${fmtN(b.caught)} (${pct(b.caught, b.calls)})`], ["Chiuse di colpo", fmtN(b.brusque)], ["Ha chiuso l'altra parte", fmtN(b.tired)], ["Segreterie", fmtN(b.machine)], ["Di fila senza guai", `${b.streak} (il meglio: ${b.bestStreak})`], ["Confidenza più alta", fmtN(b.best)], ["Gradini in tutto", fmtN(b.steps)]])}
          <span className="label">L'orecchio</span>
          {dl([["Risposte giuste", `${fmtN(b.right)} (${pct(b.right, said)})`], ["Risposte sbagliate", fmtN(b.wrong)], ["Silenzi troppo lunghi", fmtN(b.silent)], ["Persone al telefono", fmtN(b.people.length)], ["Città", fmtN(b.cities.length)], ["Frasi nel quaderno", `${v.phrases.length} su ${v.phraseMax}`]])}
          <span className="label">Il quadro</span>
          {dl([["Spie a cui hai risposto", fmtN(b.answered)], ["Incarichi", fmtN(b.jobs)], ["Numeri difficili", fmtN(b.hard)], ["Turni alle spine", fmtN(b.shifts)], ["Il turno migliore", b.shifts ? `${b.shiftBest} su 100` : "—"], ["Chiamate collegate", fmtN(b.plugged)], ["Spine sbagliate", fmtN(b.crossed)], ["Volte sotto ascolto", fmtN(b.taps)], ["Scuse accettate", fmtN(b.sorry)], ["Guadagnato", fmtCr(b.earned)], ["Speso", fmtCr(b.spent)]])}
          <div className="oa-sub"><span className="label">Il diario</span>{b.log.length ? <ul className="ag-log">{b.log.slice(0, 24).map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagine bianche.</p>}</div>
        </section>
        <div className="trip-side">
          <section><span className="label">A che ora chiami</span><div className="oa-bars day">{b.byHour.map((n, h) => <i key={h} style={{ height: `${Math.max(3, (n / hi) * 100)}%` }} title={`${String(h).padStart(2, "0")}: ${n}`} />)}</div><span className="spread faint"><small>00</small><small>06</small><small>12</small><small>18</small><small>23</small></span></section>
          {masks.length ? <section><span className="spread"><span className="label">Le voci</span><small className="faint">quante volte, e quante andate a monte</small></span>{masks.map((k) => <Bar key={k} label={MASKS[k].label} v={b.byMask[k]![0]} max={b.byMask[masks[0]!]![0]} tone={b.byMask[k]![1] ? "amber" : "cyan"} note={`${b.byMask[k]![0]} / ${b.byMask[k]![1]}`} />)}</section> : null}
          {aims.length ? <section><span className="label">Che cosa cercavi</span>{aims.map((k) => <Bar key={k} label={AIMS[k].label} v={b.byAim[k]!} max={b.byAim[aims[0]!]!} tone="violet" note={fmtN(b.byAim[k]!)} />)}</section> : null}
          {tempers.length ? <section><span className="spread"><span className="label">Con che caratteri</span><small className="faint">chiuse con grazia</small></span>{tempers.map(([k, [n, ok]]) => <Bar key={k} label={TEMPER_NAME[k] ?? k} v={ok} max={n} tone="green" note={`${ok} su ${n}`} />)}</section> : null}
        </div>
      </div>
    </div>
  );
}
void HOW;
