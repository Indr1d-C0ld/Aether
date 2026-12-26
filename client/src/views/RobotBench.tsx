// Il banco: sette posti da riempire, la scatola dei pezzi, l'olio, le vernici, e il nome.
import { useState } from "react";
import { COATS, COAT_IDS, complete, CURE_CR, fixCost, GRADES, PARTS, priceOf, shapeOf, SLOTS, SLOT_IDS, specsOf, type SlotId } from "../../../shared/robot.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { Bars, Bust, Load, Part, PieceCard, type P } from "./RobotBits.tsx";

export function Bench({ v, act, says }: P) {
  const [slot, setSlot] = useState<SlotId>(() => SLOT_IDS.find((k) => !v.body[k]) ?? "testa"), [pick, setPick] = useState<string | null>(null), [name, setName] = useState(v.name), [ren, setRen] = useState(false), [sell, setSell] = useState(false);
  const on = v.body[slot], bag = v.bag.filter((p) => PARTS[p.part].slot === slot).sort((a, b) => b.grade - a.grade || a.worn - b.worn), cur = bag.find((p) => p.id === pick) ?? on ?? bag[0], mounted = Boolean(cur && on?.id === cur.id), full = complete(v.body);
  const next = cur && !mounted ? { ...specsOf({ ...v.body, [slot]: cur }), quirks: [] } : null, busy = Boolean(v.out || v.run || v.ring), worn = SLOT_IDS.map((k) => v.body[k]).filter((p) => p && p.worn > 0), all = worn.reduce((n, p) => n + Math.max(5, fixCost(p!)), 0);
  const choose = (k: SlotId) => { sfx.robot("tasto"), setSlot(k), setPick(null), setSell(false); };
  const mount = async (id: string) => { const r = await act("mount", { id }); if (!r) return; sfx.robot("vite"), setPick(null); if (!v.open) { const e = SLOT_IDS.find((k) => !r.view.body[k]); if (e) setSlot(e); } };
  return (
    <>
      {says}
      <div className="rb-bench">
        <div className="rb-frame"><Bust s={shapeOf(v.body, v.mood)} k={2} label={v.open ? v.name : "Il robot, com'è adesso"} />
          {v.open ? (ren ? <form className="rb-name" onSubmit={(e) => { e.preventDefault(); void act("name", { name }).then((r) => r && setRen(false)); }}><input value={name} maxLength={14} aria-label="Il nome" onChange={(e) => setName(e.target.value)} /><button className="btn small primary">Va bene</button></form> : <span className="spread"><b>{v.name}</b><button className="btn small" onClick={() => setRen(true)}>Cambia nome</button></span>)
            : full ? <form className="rb-name" onSubmit={(e) => { e.preventDefault(); void act("wake", { name }).then((r) => r && sfx.robot("sveglio")); }}><label><span className="label">Come si chiama?</span><input value={name} maxLength={14} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label><button className="btn primary ob-big" disabled={name.trim().length < 2}>Accendilo</button></form>
              : <p className="dim">{`Mancano ${SLOT_IDS.filter((k) => !v.body[k]).length} pezzi su 7`}</p>}
        </div>
        <ul className="rb-slots" aria-label="I sette posti">{SLOT_IDS.map((k) => { const p = v.body[k]; return <li key={k}><button className={slot === k ? "on" : ""} aria-pressed={slot === k} onClick={() => choose(k)}>{p ? <Part p={p} /> : <span className="rb-hole" aria-hidden="true">+</span>}<span><small className="faint">{SLOTS[k]}</small><b>{p ? PARTS[p.part].label : "vuoto"}</b>{p?.worn && p.worn >= 30 ? <small className={p.worn >= 60 ? "t-red" : "t-amber"}>{p.worn >= 100 ? "rotto" : "da aggiustare"}</small> : null}</span></button></li>; })}</ul>
      </div>
      <Bars s={next ?? v.specs} was={next ? v.specs : undefined} />
      <Load s={next ?? v.specs} />
      {all ? <button className="btn" disabled={v.credits < all} onClick={() => void act("fix", { id: "tutti" }).then((r) => r && sfx.robot("olio"))}>{`Una passata a tutto · ${fmtCr(all)}`}</button> : null}
      <section>
        <span className="label">{`Nella scatola: ${SLOTS[slot].toLowerCase()}`}</span>
        {bag.length ? <ul className="rb-bag">{bag.map((p) => <li key={p.id}><button className={cur?.id === p.id ? "on" : ""} aria-pressed={cur?.id === p.id} onClick={() => (sfx.robot("tasto"), setSell(false), setPick(p.id))}><Part p={p} /><span>{PARTS[p.part].label}</span><small style={{ color: GRADES[p.grade].color }}>{GRADES[p.grade].label}</small></button></li>)}</ul> : <p className="dim">Qui non c'è altro. I pezzi si trovano esplorando, dai cassonetti, al banco delle riparazioni e alla Lega.</p>}
      </section>
      {cur ? (
        <PieceCard p={cur}>
          {cur.from ? <small className="faint"><span>{"viene da: "}</span><span>{cur.from}</span></small> : null}
          <span className="rg-pills">
            {mounted ? <small className="t-green">montato</small> : <button className="btn primary" disabled={busy} onClick={() => void mount(cur.id)}>Monta</button>}
            {cur.worn > 0 ? <button className="btn" disabled={v.credits < Math.max(5, fixCost(cur))} onClick={() => void act("fix", { id: cur.id }).then((r) => r && sfx.robot("olio"))}>{`Aggiusta · ${fmtCr(Math.max(5, fixCost(cur)))}`}</button> : null}
            {cur.quirk && cur.known ? <button className="btn" disabled={v.credits < CURE_CR} onClick={() => void act("cure", { id: cur.id }).then((r) => r && sfx.robot("vite"))}>{`Togligli il difetto · ${fmtCr(CURE_CR)}`}</button> : null}
            {mounted ? null : sell ? <><button className="btn danger" onClick={() => (setSell(false), void act("sell", { id: cur.id }))}>{`Sì, vendi · ${fmtCr(priceOf(cur))}`}</button><button className="btn" onClick={() => setSell(false)}>No</button></> : <button className="btn" onClick={() => setSell(true)}>{`Vendi · ${fmtCr(priceOf(cur))}`}</button>}
          </span>
          <span className="rb-coats" role="group" aria-label="Le vernici">{COAT_IDS.filter((c) => v.coats.includes(c)).map((c) => <button key={c} className={cur.coat === c ? "on" : ""} style={{ background: COATS[c][1] }} aria-label={COATS[c][0]} title={COATS[c][0]} disabled={cur.coat === c || v.credits < 20} onClick={() => void act("paint", { id: cur.id, coat: c }).then((r) => r && sfx.robot("olio"))} />)}</span>
          <small className="faint">{`Una mano di vernice: ${fmtCr(20)}. Ne hai trovate ${v.coats.length} su ${COAT_IDS.length}.`}</small>
        </PieceCard>
      ) : null}
      {busy ? <p className="t-amber">Adesso è occupato: i pezzi si cambiano quando torna.</p> : null}
    </>
  );
}
