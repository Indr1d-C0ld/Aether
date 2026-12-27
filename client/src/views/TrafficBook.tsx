// Il quaderno: ogni macchina incontrata, la lavagna di quelle seguite, le serie, chi cerca un aereo.
import { useEffect, useMemo, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { FAMS, GRADES, JOBS, LIVERIES, PIECES, PIECE_IDS, SETS, modelById, opById, type FamId, type Grade, type PlaneCard, type TrafficReply } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { CH_H, CH_W, drawSketch } from "../traffic-chart.ts";
import { Live } from "./BenchBits.tsx";
import { openPerson } from "./Crowd.tsx";
import { dayOnly, Empty, Face, keyName, num, Pills, Rare, when, type P } from "./TrafficBits.tsx";
import { Until } from "./Travel.tsx";

type Part = "macchine" | "lavagna" | "serie" | "cercano" | "diario";
let last: Part = "macchine";
export function Notebook(p: P) {
  const { v, act, says, sel, pick, off } = p, [part, setPart] = useState<Part>(last), [cards, setCards] = useState<PlaneCard[] | null>(null), [q, setQ] = useState(""), [fam, setFam] = useState<FamId | "">(""), [g, setG] = useState<Grade | 0>(0), [n, setN] = useState(48), [list, setList] = useState<{ pid: string; l: NonNullable<TrafficReply["list"]> } | null>(null);
  const load = async () => { const r = await act("book"); if (r?.view.cards) setCards(r.view.cards); }; useEffect(() => { void load(); }, [v.count]);
  useEffect(() => { if (sel && v.watch.find((w) => w.pid === sel)?.news) void act("read", { pid: sel }); }, [sel]);
  const rows = useMemo(() => { const s = q.trim().toLowerCase(); return (cards ?? []).filter((c) => (!fam || (c.model && modelById.get(c.model)!.fam === fam)) && (!g || c.grade === g) && (!s || [c.name, c.code, c.reg, c.nick, c.model ? modelById.get(c.model)!.name : "", c.op ? opById.get(c.op)!.name : ""].some((x) => x.toLowerCase().includes(s)))).sort((a, b) => Number(b.watch) - Number(a.watch) || b.last - a.last); }, [cards, q, fam, g]), c = cards?.find((x) => x.pid === sel) ?? null, w = v.watch.find((x) => x.pid === sel);
  if (!v.count && part === "macchine") return <>{says}<Empty go={p.go} title="La prima pagina è bianca" text="Ogni macchina agganciata finisce qui, con il suo codice, la sua vernice e quello che le succede negli anni." /></>;
  return (
    <>
      <Pills all={[["macchine", "Macchine"], ["lavagna", "Lavagna"], ["serie", "Serie"], ["cercano", "Chi cerca"], ["diario", "Diario"]]} on={part} pick={(t) => ((last = t), setPart(t), p.hush(), sfx.traffic("foglio"))} label="Le parti del quaderno" />
      {says}
      {part === "macchine" ? <>
        {c ? <section className="rg-sheet tf-open">
          <div className="tf-top"><Face model={c.model} livery={c.livery} seed={c.pid} grade={c.grade} k={1.7} label={c.model ? modelById.get(c.model)!.name : "La forma non si è ancora vista"} /><span><b className="nu-name">{c.nick || c.name || c.code}</b><Rare g={c.grade} /><small className="dim">{[c.name, c.code.toUpperCase(), c.reg].filter(Boolean).join(" · ")}</small>{c.quirk ? <small className="t-amber">{`Un vizio: ${c.quirk}`}</small> : null}{c.gone ? <small className="t-amber">Non vola più.</small> : null}</span></div>
          {c.news ? <p className="nu-vice">{c.news}</p> : null}
          <dl className="nu-known"><div><dt>Modello</dt><dd>{c.model ? modelById.get(c.model)!.name : "da vedere alla finestra"}</dd></div><div><dt>Compagnia</dt><dd>{c.op ? opById.get(c.op)!.name : "···"}</dd></div><div><dt>Vernice</dt><dd>{c.livery ? LIVERIES[c.livery.kind] : "···"}</dd></div><div><dt>Costruito nel</dt><dd>{c.year || "···"}</dd></div><div><dt>Che cosa fa</dt><dd>{c.job ? JOBS[c.job].label : "···"}</dd></div><div><dt>Di casa a</dt><dd>{c.base ?? "···"}</dd></div><div><dt>Incontrato</dt><dd>{c.n === 1 ? "una volta" : `${num(c.n)} volte`}</dd></div><div><dt>La prima</dt><dd>{`${dayOnly(c.at)}, ${c.city}`}</dd></div></dl>
          <span className="tf-chips">{PIECE_IDS.map((k) => <small key={k} className={c.known.includes(k) ? "on" : ""} style={{ borderColor: c.known.includes(k) ? PIECES[k].color : undefined }}>{PIECES[k].label}</small>)}</span>
          {w ? <Life w={w} /> : null}
          <span className="rg-pills"><button className="btn small" onClick={() => void act("watch", { pid: c.pid }).then((r) => r && (sfx.traffic("gesso"), void load()))}>{c.watch ? "Togli dalla lavagna" : "Metti sulla lavagna"}</button>{c.model && ["linea", "regionale"].includes(modelById.get(c.model)!.fam) ? <button className="btn small" onClick={() => void act("list", { pid: c.pid }).then((r) => r?.list && (sfx.traffic("busta"), setList({ pid: c.pid, l: r.list })))}>{`Chiedi chi c'è a bordo · ${fmtCr(40)}`}</button> : null}<button className="btn small" onClick={() => pick(null)}>Chiudi</button></span>
          {list?.pid === c.pid ? <ul className="tf-pax">{list.l.map((x) => <li key={x.role + x.name}><small className="faint">{x.role}</small>{x.pid ? <button className="btn small" onClick={() => openPerson(x.pid!)}>{x.name}</button> : <b>{x.name}</b>}<small className="dim">{x.note}</small></li>)}</ul> : null}
        </section> : null}
        <div className="tf-find"><input type="search" value={q} placeholder="Nome, codice, modello" aria-label="Cerca nel quaderno" onChange={(e) => setQ(e.target.value)} /><select value={fam} aria-label="Famiglia" onChange={(e) => setFam(e.target.value as FamId | "")}><option value="">Tutte le famiglie</option>{(Object.keys(FAMS) as FamId[]).map((f) => <option key={f} value={f}>{FAMS[f].label}</option>)}</select><select value={g} aria-label="Grado" onChange={(e) => setG(Number(e.target.value) as Grade | 0)}><option value={0}>Tutti i gradi</option>{([1, 2, 3, 4, 5, 6] as Grade[]).map((k) => <option key={k} value={k}>{GRADES[k].label}</option>)}</select></div>
        {!cards ? <p className="dim">Un attimo…</p> : rows.length ? <ul className="tf-cards">{rows.slice(0, n).map((x) => <li key={x.pid}><button className={sel === x.pid ? "on" : ""} onClick={() => (sfx.traffic("foglio"), setList(null), p.hush(), pick(sel === x.pid ? null : x.pid), document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" }))}><Face model={x.model} livery={x.livery} seed={x.pid} grade={x.grade} /><b>{x.name || x.code}</b><Rare g={x.grade} /><small className="dim">{x.model ? modelById.get(x.model)!.name : "mai visto"}</small></button></li>)}</ul> : <p className="dim">Nessuna macchina così.</p>}
        {rows.length > n ? <button className="btn" onClick={() => setN(n + 48)}>Altre pagine</button> : null}
      </> : part === "lavagna" ? <Board {...p} open={(id) => (setPart((last = "macchine")), pick(id))} /> : part === "serie" ? <Sets {...p} /> : part === "cercano" ? <section>{v.wants.length ? <ul className="sl-sets">{v.wants.map((x) => <li key={x.id} className={x.done ? "done" : ""}><span className="spread"><button className="btn small" onClick={() => openPerson(x.pid)}>{x.who}</button><b className="t-green">{fmtCr(x.pay)}</b></span><p>{x.text}</p><small className="dim">{x.done ? "Trovato: ti ha già ringraziato." : <>{"Scade fra "}<Until at={x.until} off={off} /></>}</small></li>)}</ul> : <p className="dim">Oggi nessuno cerca niente.</p>}</section>
        : <section>{v.log.length ? <ul className="ob-log">{v.log.map((l, i) => <li key={i}><small className="faint">{when(l.at)}</small> {l.text}</li>)}</ul> : <p className="dim">Il diario comincia quando succede qualcosa.</p>}</section>}
    </>
  );
}
const Life = ({ w }: { w: P["v"]["watch"][number] }) => <div className="tf-life"><b className="t-amber">{w.now}</b><ul>{w.trips.slice(0, 6).map((t, i) => <li key={i}><small className="faint">{when(t.at)}</small><span>{t.from === t.to ? `giro sopra ${t.from}` : `${t.from} → ${t.to}`}</span><small className="dim">{t.live ? "in corso" : JOBS[t.job].label}</small></li>)}</ul>{w.sketch.length ? <><span className="label">I giri degli ultimi tempi, uno sull'altro</span><Live w={CH_W} h={CH_H} label="Le tracce sovrapposte" draw={(g) => drawSketch(g, w.sketch)} /></> : null}</div>;
function Board({ v, open }: P & { open: (id: string) => void }) {
  if (!v.watch.length) return <section className="rg-sheet"><b>La lavagna è pulita</b><p className="dim">Ci si scrivono le macchine da seguire: dove sono, che cosa fanno, chi le ha comprate. Le notizie arrivano qui.</p></section>;
  return <ul className="sl-sets tf-board">{v.watch.map((w) => <li key={w.pid} className={w.news ? "full" : ""}><button onClick={() => open(w.pid)}><Face model={w.model} livery={w.livery} seed={w.pid} k={1.2} /><b>{w.name}</b><small className="dim">{w.now}</small>{w.news ? <small className="t-amber">{w.news}</small> : null}</button></li>)}</ul>;
}
function Sets({ v, act }: P) {
  const [open, setOpen] = useState<string | null>(null), rows = SETS.map((s) => ({ s, n: s.need.filter((k) => v.keys.includes(k)).length, done: v.claimed.includes(s.id) })).sort((a, b) => Number(a.done) - Number(b.done) || b.n / b.s.need.length - a.n / a.s.need.length);
  return <ul className="sl-sets">{rows.map(({ s, n, done }) => <li key={s.id} className={done ? "done" : n === s.need.length ? "full" : ""}><button aria-expanded={open === s.id} onClick={() => (sfx.traffic("foglio"), setOpen(open === s.id ? null : s.id))}><span className="spread"><b>{s.label}</b><small className={n === s.need.length ? "t-green" : "dim"}>{`${n} su ${s.need.length}`}</small></span><progress className="rb-prog" max={s.need.length} value={n} aria-label={s.label} /><small className="dim">{s.note}</small></button>
    {open === s.id ? <ul className="sl-cells">{s.need.map((k) => { const on = v.keys.includes(k); return <li key={k} className={on ? "on" : ""}><span aria-hidden="true">{on ? "✓" : "·"}</span><span>{keyName(k)}</span></li>; })}</ul> : null}
    {done ? <small className="t-green">ritirata</small> : n === s.need.length ? <button className="btn small primary" onClick={() => void act("claim", { id: s.id }).then((r) => r && sfx.traffic("serie"))}>Ritira il premio</button> : null}</li>)}</ul>;
}
