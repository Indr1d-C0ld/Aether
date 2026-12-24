// Le indagini: ogni giorno tre richieste da risolvere guardando bene. Si sceglie, si conferma, e poi si scopre com'era.
import { useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { CASES, COLLARS, HELP_COST, ITEMS, LIES, petName, type CaseView, type Lie } from "../../../shared/photo.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { KNOWN_TOWNS } from "../towns-art.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import { Ava, Snap, hhmm, type P } from "./PhoneBits.tsx";
import { Gains } from "./Travel.tsx";

const TOWNS = [...KNOWN_TOWNS].sort((a, b) => a.localeCompare(b, "it"));
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function CasesTab({ v, act, says }: P) {
  const [open, setOpen] = useState(() => v.cases.find((c) => !c.done)?.id ?? v.cases[0]?.id ?? "");
  const c = v.cases.find((x) => x.id === open) ?? v.cases[0];
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="ph-cases" role="tablist" aria-label="Le indagini di oggi">
        {v.cases.map((x) => <button key={x.id} role="tab" aria-selected={x.id === c?.id} className={`btn ${x.id === c?.id ? "on" : ""}`} onClick={() => (sfx.click(), setOpen(x.id))}>{CASES[x.kind].label}<small className={x.done ? (x.done.ok ? "t-green" : "t-red") : "t-amber"}>{x.done ? (x.done.ok ? "risolta" : "chiusa") : fmtCr(x.pay)}</small></button>)}
      </div>
      {c?.done ? null : says}
      {c ? <Case key={c.id} c={c} act={act} /> : <p className="dim">Per oggi nessuno ha bisogno di occhi.</p>}
      <small className="faint">Domani ne arrivano altre tre. Ogni indagine risolta di fila vale un po' di più.</small>
    </div>
  );
}

function Case({ c, act }: { c: CaseView } & Pick<P, "act">) {
  const [pick, setPick] = useState("");
  const [find, setFind] = useState("");
  const done = c.done;
  const choose = (k: string) => (sfx.photo("lente"), setPick(k === pick ? "" : k));
  const send = async (k: string) => { const d = await act("solve", { id: c.id, pick: k }); if (d) d.bad ? sfx.bad() : sfx.photo("trovato"); };
  const cut = (k: string) => c.cut.includes(k);
  const tone = (k: string): "on" | "off" | undefined => (pick === k ? "on" : cut(k) ? "off" : undefined);
  const btn = (k: string, label: string) => <button key={k} className={`btn small ${pick === k ? "on" : ""}`} disabled={cut(k)} aria-pressed={pick === k} onClick={() => choose(k)}>{label}</button>;
  const pet = c.pet;
  return (
    <section className="ph-case">
      <p className="dim rf-note">{CASES[c.kind].what}</p>
      <div className="ph-letter open">
        {c.from ? <button className="face-btn" aria-label="La scheda di chi chiede" onClick={() => (sfx.click(), openPerson(c.from!.id))}><Ava who={c.from} /></button> : <span className="ph-ava" aria-hidden="true">?</span>}
        <div>
          <b>{c.from ? c.from.name ?? c.from.handle : "Mittente sconosciuto"}</b>
          <p className="ph-in">{c.text.split("\n").map((x, i) => <span key={i}>{x} </span>)}</p>
          {c.claim && c.kind === "vero" ? <span className="ph-tags"><span className="chip">{c.claim.city}</span><span className="chip">{hhmm(c.claim.h)}</span><span className="chip">{WEATHER[c.claim.w]}</span></span> : null}
          {pet ? <span className="ph-tags"><span className="chip">{petName(pet)}</span><span className="chip">{`collare ${COLLARS[pet.collar]}`}</span></span> : null}
        </div>
      </div>
      {c.kind === "dove" || c.kind === "vero" ? <Snap pic={c.pics[0]!} label="La foto da guardare" className="ph-big" /> : null}
      {c.kind === "chi" ? (
        <div className="ph-line">
          {c.face ? <FaceImg face={c.face} size={128} /> : null}
          <div className="ph-pano">
            {[0, 240].map((x) => <Snap key={x} pic={{ ...c.pics[0]!, x }} label="La folla" spots={(bl) => bl.filter((b) => b.who && b.x + b.w / 2 >= 0 && b.x + b.w / 2 < 240).map((b) => ({ key: b.who!, at: b, label: "Una persona", tone: tone(b.who!), onClick: done || cut(b.who!) ? undefined : () => choose(b.who!) }))} />)}
          </div>
        </div>
      ) : null}
      {c.kind === "intruso" || c.kind === "bestia" ? (
        <div className={`ph-grid ${c.kind === "bestia" ? "six" : ""}`}>
          {c.pics.map((p, i) => <div key={i} className={`ph-pick ${pick === String(i) ? "on" : ""} ${cut(String(i)) ? "cut" : ""} ${done && done.pick === String(i) ? (done.ok ? "good" : "bad") : ""}`}><Snap pic={p} label={`La numero ${i + 1}`} onClick={done || cut(String(i)) ? undefined : () => choose(String(i))} /><small className="faint">{i + 1}</small></div>)}
        </div>
      ) : null}
      {c.kind === "ritocco" ? (
        <div className="ph-grid">
          <figure><Snap pic={c.pics[0]!} label="Com'era" /><figcaption className="faint">Com'era</figcaption></figure>
          <figure><Snap pic={c.pics[1]!} label="Com'è adesso" spots={(bl) => bl.filter((b) => b.item !== undefined).map((b) => ({ key: `i${b.item}`, at: b, label: ITEMS[c.pics[1]!.items![b.item!]!].label, tone: tone(String(b.item)), onClick: done || cut(String(b.item)) ? undefined : () => choose(String(b.item)) }))} /><figcaption className="faint">Com'è adesso</figcaption></figure>
        </div>
      ) : null}
      {done ? (
        <div className={`sito-over ${done.ok ? "good" : "bad"}`}>
          <p>{done.says}</p>
          <small className="faint">Era: <b className="t-amber">{done.truth}</b></small>
          {done.gains.length ? <Gains l={done.gains} /> : null}
        </div>
      ) : (
        <>
          {c.kind === "vero" ? <div className="rf-row" role="group" aria-label="La tua risposta">{(Object.keys(LIES) as Lie[]).map((k) => btn(k, LIES[k]))}</div> : null}
          {c.kind === "dove" ? (
            <div className="ph-towns">
              <input className="input" type="search" value={find} placeholder="Cerca una città" aria-label="Cerca una città" onChange={(e) => setFind(e.target.value)} />
              <div className="rf-row">{TOWNS.filter((t) => plain(t).includes(plain(find.trim())) && (!cut(t) || find)).map((t) => btn(t, t))}</div>
            </div>
          ) : null}
          <span className="rf-row">
            <button className="btn primary" disabled={!pick} onClick={() => void send(pick)}>{pick ? "Confermo" : "Scegli, poi conferma"}</button>
            {c.kind === "dove" ? <button className="btn" onClick={() => void send("no")}>Non rispondo<small>se la domanda non ti piace</small></button> : null}
            {c.helped ? <small className="faint">Hai già sentito un altro parere.</small> : <button className="btn" onClick={async () => { if (await act("help", { id: c.id })) sfx.click(), setPick(""); }}>Un altro parere<small>{`${fmtCr(HELP_COST)}, e il compenso scende`}</small></button>}
          </span>
        </>
      )}
    </section>
  );
}
