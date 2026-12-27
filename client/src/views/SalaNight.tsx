// La notte: il campione, il rotolo da ventiquattr'ore, gli spilli, le mani, il disco. E la catena radio con cui si ascolta.
import { useEffect, useMemo, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { AXES, AXIS_IDS, FOLKS, MODES, PART_IDS, PARTS, SIGNS_OF_NEED, SLOT_IDS, SLOTS, type SlotId } from "../../../shared/sala.ts";
import { sfx } from "../audio.ts";
import { drawHours, drawRoll, drawSign, HR_H, HR_W, RL_H, RL_W, rollAt, SG_H, SG_W } from "../sala-paper.ts";
import { Desk, Dial, Fit, Focus, Hands, Head, None, Part, Sheet, type P, type Q } from "./SalaBits.tsx";
import { Tiny } from "./Travel.tsx";

function Roll({ p, act }: Q) {
  const r = p.roll!, [pins, setPins] = useState<number[]>([]), [sel, setSel] = useState<number | null>(null), m = r.marks.find((x) => x.id === sel) ?? null, by = useMemo(() => [...r.marks].sort((a, b) => a.x - b.x), [r.marks]), id = useMemo(() => JSON.stringify({ marks: r.marks, picked: pins, sel, quiet: r.quiet, done: !r.left }), [r, pins, sel]);
  useEffect(() => { setPins([]), setSel(null); if (r.quiet) sfx.sala("bianco"); }, [r.n, r.quiet]);
  const pin = (k: number) => { if (!r.left) return; if (pins.includes(k)) sfx.sala("togli"), setPins(pins.filter((x) => x !== k)); else if (pins.length < r.left) sfx.sala("spillo", pins.length), setPins([...pins, k]); else sfx.bad(); }, step = (d: 1 | -1) => { const i = by.findIndex((x) => x.id === sel); setSel(by[(i < 0 ? (d > 0 ? 0 : by.length - 1) : i + d + by.length) % by.length]?.id ?? null), sfx.sala("tasto"); };
  const tap = (x: number, y: number) => { const [a, b] = rollAt(x, y), q = r.marks.map((k) => ({ k, d: Math.hypot(k.x - a, (k.y - b) * 1.2) })).sort((c, d) => c.d - d.d)[0]; if (!q || q.d > 20) return setSel(null); if (sel === q.k.id) pin(q.k.id); else setSel(q.k.id), sfx.sala("tasto"); };
  if (r.quiet) return <section className="ls-roll"><Sheet w={RL_W} h={RL_H} paint={drawRoll} id={id} label="Un rotolo senza segni" min={620} /></section>;
  return (
    <section className="ls-roll"><span className="spread"><span className="label">{`Rotolo ${r.n}`}</span><small className="dim">{r.left ? `spilli: ${pins.length} su ${r.left}` : "già letto"}</small></span>
      <Sheet w={RL_W} h={RL_H} paint={drawRoll} id={id} label="Ventiquattr'ore su un metro di carta: da sinistra a destra le ore, dall'alto in basso le frequenze" tap={r.left ? tap : undefined} min={620} />
      {r.left ? <><div className="ls-lens"><span><small className="dim">Il campione</small><Tiny w={SG_W} h={SG_H} k={2} paint={drawSign} id={JSON.stringify([p.sample, 0])} label="Il segno da cercare" /></span><span><small className="dim">{m ? "Sotto la lente" : "Tocca un segno"}</small>{m ? <Tiny w={SG_W} h={SG_H} k={2} paint={drawSign} id={JSON.stringify([m.sign, pins.includes(m.id) ? 1 : 0])} label="Il segno scelto" /> : <i className="ls-blank" />}</span>
        <span className="ls-steps"><button className="btn" aria-label="Segno precedente" onClick={() => step(-1)}>◀</button><button className="btn" aria-label="Segno successivo" onClick={() => step(1)}>▶</button><button className="btn" disabled={!m} onClick={() => m && pin(m.id)}>{m && pins.includes(m.id) ? "Togli lo spillo" : "Metti uno spillo"}</button></span></div>
        <button className="btn primary" disabled={!pins.length} onClick={() => void act("pin", { pid: p.id, ids: pins }).then((x) => x && sfx.sala(x.bad ? "male" : "bene"))}>{!pins.length ? "Scegli almeno un segno" : pins.length < r.left ? `Va bene così, con ${pins.length}` : "Leggi quello che c'è sotto gli spilli"}</button><small className="faint">Un tocco mette il segno sotto la lente, un altro lo segna. Meglio pochi spilli giusti: quelli sbagliati non raccontano niente.</small></> : null}
    </section>
  );
}
export function Night(p0: P) {
  const { v, act, says, pid, go, off, setQuiz } = p0, p = v.practices.find((x) => x.id === pid && !x.sent); if (!p) return <>{says}<None go={go} text="Per ascoltare serve sapere chi cercare: prima si apre una busta." /></>; const q: Q = { ...p0, p }, hours = p.heard.map((h) => h.hour), quiz = p0.quiz?.pid === p.id ? p0.quiz : null;
  const hand = (id: string, robot = false) => void act("hand", { pid: p.id, id, robot }).then((r) => { if (r?.quiz) setQuiz({ ...r.quiz, pid: p.id }), sfx.sala("mano", 6); else if (r) sfx.sala("bene"); });
  return (
    <>
      <Desk {...p0} /><Head p={p} off={off} />{says}<Focus {...p0} />
      {quiz?.kind === "mano" ? <Hands key={`${quiz.name}${quiz.sample.length}`} {...q} /> : quiz ? <Dial key={quiz.bars.join()} {...q} /> : null}
      <div className="ls-two"><section><span className="label">Che cosa si cerca</span><div className="ls-sample"><Tiny w={SG_W} h={SG_H} k={2} paint={drawSign} id={JSON.stringify([p.sample, 0])} label="Il segno da cercare" /><span><b>{MODES[p.mode].label}</b><small className="dim">{MODES[p.mode].note}</small></span></div></section>
        <section><span className="label">Come si sente da qui</span><Fit n={p.fit} />{p.signs.map((s) => <small key={s} className="dim">{s}</small>)}<button className="btn small" onClick={() => go("catena")}>Cambia la catena</button></section></div>
      {p.roll ? <Roll key={p.roll.n} {...q} /> : null}
      {!p.roll?.left ? <button className="btn primary ls-go" onClick={() => void act("roll", { pid: p.id }).then((r) => r && sfx.sala("rotolo"))}>{p.rolls ? "Prendi un altro rotolo (2 tacche)" : "Prendi il rotolo di stanotte (2 tacche)"}</button> : null}
      {p.heard.length ? <section><span className="spread"><span className="label">Quando parlano</span><small className="dim">{p.heard.length === 1 ? "una chiamata sentita" : `${p.heard.length} chiamate sentite`}</small></span><Sheet w={HR_W} h={HR_H} paint={drawHours} id={JSON.stringify(hours)} label="Le ore delle chiamate" max={520} /></section> : null}
      {p.stations.length ? <section><span className="spread"><span className="label">Le stazioni</span><small className="dim">{`${p.stations.filter((s) => s.known).length} riconosciute su ${p.stations.length}`}</small></span><p className="dim">Il nome cambia, il polso no. Confronta la mano con quelle del quartiere.</p>
        <ul className="ls-stations">{p.stations.map((s) => <li key={s.id} className={s.known ? "got" : ""}><span><b>{s.name}</b><small className="dim">{s.who ?? "chissà"}</small>{s.folk ? <small className="t-green">{FOLKS[s.folk].label}</small> : null}</span>{s.known ? null : <span className="rg-pills"><button className="btn small" onClick={() => hand(s.id)}>Confronta la mano</button>{v.robot && s.id !== "s0" && !p.robotic ? <button className="btn small" title="Una volta ogni otto ore il robot scarta due righe" onClick={() => hand(s.id, true)}>Con il robot</button> : null}</span>}</li>)}</ul></section> : null}
      {p.heard.length ? <section className="rg-sheet"><b>I messaggi</b><p className="dim">{p.discs >= p.discAll ? "Quello che c'era da leggere l'hai letto." : p.discs === 0 ? "Il primo dice che cosa vogliono fare." : p.discs === 1 ? "Il secondo dice quando." : "Ne manca uno, l'ultimo. Arriva tardi, e a volte cambia tutto."}</p><small className="faint">{`${p.discs} letti su ${p.discAll}`}</small>{p.discs < p.discAll && !quiz ? <button className="btn" onClick={() => void act("disc", { pid: p.id }).then((r) => { if (r?.quiz) setQuiz({ ...r.quiz, pid: p.id }), sfx.sala("scatto", 3); else if (r) sfx.sala("bene"); })}>Mettilo sul disco (1 tacca)</button> : null}</section> : null}
      {p.stations.length > 1 ? <button className="btn" onClick={() => go("sughero", p.id)}>Porta tutto sul sughero</button> : null}
    </>
  );
}

// ------------------------------------------------------------------ la catena
let lastSlot: SlotId = "antenna";
export function ChainTab({ v, act, says, pid }: P) {
  const [slot, setSlotS] = useState<SlotId>(lastSlot), setSlot = (k: SlotId) => ((lastSlot = k), setSlotS(k), sfx.sala("tasto")), p = v.practices.find((x) => x.id === pid && !x.sent), has = (k: (typeof PART_IDS)[number]) => v.owned.includes(k) || v.lent.includes(k);
  return (
    <>
      {says}
      <section className="ls-chain"><ol>{SLOT_IDS.map((k) => <li key={k}><button className={slot === k ? "on" : ""} aria-pressed={slot === k} onClick={() => setSlot(k)}><Part id={v.chain[k]} own k={1.2} /><small className="dim">{SLOTS[k]}</small><b>{PARTS[v.chain[k]].label}</b></button></li>)}</ol></section>
      <div className="ls-two"><section><span className="label">Che cosa sa fare, montata così</span><dl className="ls-axes">{AXIS_IDS.map((k) => <div key={k}><dt>{AXES[k].label}</dt><dd><progress className="rb-prog" max={1.2} value={v.rack[k]} aria-label={AXES[k].label} /><small className="dim">{AXES[k].what}</small></dd></div>)}</dl></section>
        <section><span className="label">{p ? `Per ${p.city}` : "Per chi ascolti"}</span>{p ? <><Fit n={p.fit} />{p.signs.map((s) => <small key={s} className="dim">{s}</small>)}</> : <p className="dim">Non esiste la catena migliore: esiste quella giusta per la pratica che hai davanti. Quando ne apri una, qui si legge come si sente.</p>}{!p ? <ul className="ls-hints">{AXIS_IDS.map((k) => <li key={k}><small>{SIGNS_OF_NEED[k]}</small><b>{AXES[k].label}</b></li>)}</ul> : null}</section></div>
      <section><span className="spread"><span className="label">{SLOTS[slot]}</span><small className="dim">{`${PART_IDS.filter(has).length} pezzi su ${PART_IDS.length}`}</small></span>
        <ul className="nu-gear ls-parts">{PART_IDS.filter((k) => PARTS[k].slot === slot).map((k) => { const own = has(k), g = PARTS[k], on = v.chain[slot] === k; return <li key={k} className={on ? "got" : ""}><Part id={k} own={own} /><span><b>{g.label}</b><small className="dim">{g.note}</small><small className="ls-mini">{AXIS_IDS.filter((x) => g.r[x]).map((x) => <span key={x} className={(g.r[x] ?? 0) > 0 ? "t-green" : "t-red"}>{AXES[x].label} <i>{"●".repeat(Math.max(1, Math.round(Math.abs(g.r[x]!) * 5)))}</i></span>)}</small>
          {on ? <small className="t-green">montato</small> : own ? <button className="btn small primary" onClick={() => void act("mount", { id: k }).then((r) => r && sfx.sala("pezzo"))}>Mettilo in catena</button> : <button className="btn small" disabled={v.credits < g.cost} onClick={() => void act("buy", { id: k }).then((r) => r && sfx.sala("bene"))}>{fmtCr(g.cost)}</button>}{v.lent.includes(k) && !v.owned.includes(k) ? <small className="faint">viene da un'altra tua stanza</small> : null}</span></li>; })}</ul></section>
    </>
  );
}
