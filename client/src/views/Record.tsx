// Il registro: la sala con gli strumenti alla parete, la taratura, il catalogo. Le altre pagine: views/RecordPages.tsx, views/RecordWorld.tsx.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import {
  FINISHES, FINISH_IDS, GAUGES, GAUGE_IDS, GROUPS, LIVES, LIVE_IDS, METRICS, METRIC_IDS, PIECES_MAX, SLOTS_WALL, SPANS, SPAN_IDS, TUNE_TRIES,
  type FinishId, type GaugeId, type LedgerReply, type LedgerView, type MetricId, type PieceView, type SourceId,
} from "../../../shared/ledger.ts";
import { drawFork, drawGauge, drawSala, FORK_H, FORK_W, GAUGE_PX, SALA_H, SALA_SPOTS, SALA_W, sample, slotAt, type SalaSpot } from "../ledger-art.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import type { DeckCtx } from "./Deck.tsx";
import { unitOf } from "./RecordCharts.tsx";
import { Boxes, Money, Records, Trend } from "./RecordPages.tsx";
import { Bets, Sheets, TheWorld } from "./RecordWorld.tsx";
import { fmtN, hhmm, Live, Says, Tiny, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";

export type RgTab = "sala" | "andamento" | "scatole" | "conti" | "primati" | "sfide" | "bollettino" | "mondo";
const TABS: Record<RgTab, string> = { sala: "Sala strumenti", andamento: "Andamento", scatole: "Scatole nere", conti: "Conti", primati: "Primati", sfide: "Contro di me", bollettino: "Bollettino", mondo: "Il Reticolo" };
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<LedgerReply | null>;
export type P = { v: LedgerView; act: Act; says: ReactNode; go: (t: RgTab) => void; ctx: DeckCtx };
let lastTab: RgTab = "sala";
/** Da un'altra pagina: apre il registro sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as RgTab; };
export const tz = () => -new Date().getTimezoneOffset();
/** Una lettura che non è la vista: serie, conti, confronti. */
export function useAsk<T>(cmd: string, more: Record<string, unknown>, deps: unknown[]): T | null {
  const [d, setD] = useState<T | null>(null);
  useEffect(() => { let on = true; void net.do("ledger", { cmd, tz: tz(), ...more }, true).then((r) => { if (on && r.ok) setD(r.data as T); }); return () => { on = false; }; }, deps);
  return d;
}

export function RecordPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("record"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<LedgerView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<RgTab>(lastTab);
  const go = useCallback((t: RgTab) => { sfx.ledger("tasto"), (lastTab = t), setSays(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (open = false) => { const r = await net.do("ledger", { cmd: "view", tz: tz(), open }, true); if (r.ok) setV((r.data as LedgerReply).view); }, []);
  const pulse = ctx.state.me.ledger;
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("ledger", { cmd, tz: tz(), ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as LedgerReply;
    if (!x?.view) return null;
    setV(x.view), setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null);
    return x;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, go, ctx };
  const chip: Partial<Record<RgTab, string>> = { sala: pulse?.drift ? "!" : undefined, sfide: v.duels.some((d) => d.done === "vinta") ? "!" : v.guesses.some((g) => !g.done) ? String(v.guesses.filter((g) => !g.done).length) : undefined, bollettino: v.bulletins.some((b) => !b.read) ? "1" : undefined };
  return (
    <div className="panel trip rf ph bn rg">
      <div className="panel-head">
        <span className="trip-title"><b>Registro</b><span className="faint">quello che fai lascia un segno sul nastro</span></span>
        <span className="trip-when"><span className={v.streak > 1 ? "t-green" : "faint"}>{v.streak > 1 ? `${v.streak} giorni di fila` : "si comincia da un giorno"}</span>{" · "}<span className="faint">{hhmm(v.hour)}</span></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Registro">
        {(Object.keys(TABS) as RgTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "sala" ? <Room {...p} /> : tab === "andamento" ? <Trend {...p} /> : tab === "scatole" ? <Boxes {...p} /> : tab === "conti" ? <Money {...p} /> : tab === "primati" ? <Records {...p} /> : tab === "sfide" ? <Bets {...p} /> : tab === "bollettino" ? <Sheets {...p} /> : <TheWorld {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ la sala
const still = (p: PieceView) => JSON.stringify(p);
export const Gauge = ({ p, k = 1 }: { p: PieceView; k?: number }) => <Tiny w={GAUGE_PX} h={GAUGE_PX} k={k} paint={(g, id) => drawGauge(g, JSON.parse(id) as PieceView, 7300)} id={still(p)} />;
function Room({ v, act, says, go }: P) {
  const [on, setOn] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [shop, setShop] = useState(false);
  const p = v.pieces.find((x) => x.id === on) ?? null, box = v.pieces.filter((x) => x.slot === null), off = v.pieces.filter((x) => x.slot !== null && x.drift);
  const pick = (id: string | null, s: number | null = null) => (sfx.ledger("tasto"), setOn(id), setSlot(s));
  const spots: Record<SalaSpot, [string, () => void]> = {
    nastro: ["Il registratore: le scatole nere", () => go("scatole")], blocco: ["Il blocco: il bollettino della settimana", () => go("bollettino")], cassetto: [box.length ? `Il cassetto: ${box.length}` : "Il cassetto è vuoto", () => (box[0] ? pick(box[0].id) : setShop(true))],
    diapason: ["Il diapason: serve a tarare", () => off[0] && pick(off[0].id)], finestrella: ["La finestra: il Reticolo", () => go("mondo")],
  };
  const m = v.today, tiles: [string, string, number | null][] = [["attività oggi", fmtN(m.punti ?? 0), null], ["in linea oggi", unitOf(m.minuti ?? 0, "min"), null], ["attività in sette giorni", fmtN(v.week.punti ?? 0), diff(v.week.punti, v.before.punti)], ["entrate in sette giorni", fmtCr(v.week.entrate ?? 0), diff(v.week.entrate, v.before.entrate)], ["connessioni in sette giorni", fmtN(v.week.ops ?? 0), diff(v.week.ops, v.before.ops)]];
  return (
    <>
      <Live w={SALA_W} h={SALA_H} focus={p?.slot !== null && p ? slotAt(p.slot!).x + 42 : undefined} label="La sala degli strumenti: ogni quadrante segna un numero vero" draw={(g, t) => drawSala(g, { hour: v.hour, sky: v.sky, seed: v.city.length * 7 + v.city.charCodeAt(0), pieces: v.pieces, ops: v.ops.length, news: v.bulletins.some((b) => !b.read) }, t)}
        spots={[...Array.from({ length: SLOTS_WALL }, (_, i) => { const q = v.pieces.find((x) => x.slot === i); return { id: `p${i}`, ...slotAt(i), tone: q && q.id === on ? "on" : i === slot ? "on" : "", label: q ? `${GAUGES[q.kind].label}: ${q.label}, ${GAUGES[q.kind].reads === "stile" ? v.style.title : unitOf(q.value, q.unit)}` : `Il posto numero ${i + 1} è libero`, onClick: () => (q ? pick(q.id) : (pick(null, i), setShop(true))) }; }), ...(Object.keys(SALA_SPOTS) as SalaSpot[]).map((id) => ({ id, ...SALA_SPOTS[id], label: spots[id][0], onClick: spots[id][1] }))]} />
      {says}
      <dl className="rg-tiles">{tiles.map(([l, n, d]) => <div key={l}><dt>{l}</dt><dd>{n}</dd>{d === null ? null : <span className={d >= 0 ? "t-green" : "t-red"}>{d >= 0 ? `▲ ${d}%` : `▼ ${-d}%`}</span>}</div>)}</dl>
      {(p || v.tuning) && <Seen key={v.tuning ? `t${v.tuning.id}` : p!.id} />}
      {v.tuning ? <Tuning v={v} act={act} /> : p ? <Sheet key={p.id} p={p} v={v} act={act} close={() => pick(null)} /> : <p className="dim">{off.length ? "Uno strumento col cartellino giallo sbaglia i conti: toccalo, e taralo a orecchio." : "Tocca uno strumento per scegliere che cosa misura, di che colore è e dove sta."}</p>}
      {box.length ? <section><span className="spread"><span className="label">Nel cassetto</span><small className="faint">{`${v.pieces.length} strumenti su ${PIECES_MAX}`}</small></span><div className="rg-box">{box.map((q) => <button key={q.id} className={q.id === on ? "on" : ""} onClick={() => pick(q.id)}><Gauge p={q} /><b>{GAUGES[q.kind].label}</b><small className="dim">{q.label}</small></button>)}</div></section> : null}
      <section>
        <span className="spread"><span className="label">Il catalogo</span><button className="btn small" aria-expanded={shop} onClick={() => (sfx.ledger("tasto"), setShop(!shop))}>{shop ? "Chiudi il catalogo" : `${GAUGE_IDS.length} strumenti da comprare`}</button></span>
        {shop ? <Shop v={v} buy={async (kind, finish) => { const r = await act("buy", { kind, finish }); if (r) { sfx.ledger("vite"); const n = r.view.pieces.at(-1)!; if (slot !== null && !r.view.pieces.some((x) => x.slot === slot)) await act("hang", { id: n.id, slot }); setOn(n.id), setSlot(null); } }} /> : null}
      </section>
    </>
  );
}
const diff = (a = 0, b = 0) => (b > 0 ? Math.round((100 * (a - b)) / b) : null);

/** Porta in vista la scheda appena aperta: dal telefono sta sotto la parete. */
function Seen() {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const y = el.current?.getBoundingClientRect().top ?? 0;
    if (y > window.innerHeight * 0.6) el.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);
  return <span ref={el} aria-hidden="true" />;
}

function Shop({ v, buy }: { v: LedgerView; buy: (k: GaugeId, f: FinishId) => void }) {
  const [f, setF] = useState<FinishId>("nero");
  return (
    <>
      <Finishes on={f} pick={setF} />
      <div className="rg-shop">
        {GAUGE_IDS.map((k) => { const g = GAUGES[k], have = v.pieces.filter((x) => x.kind === k).length, cost = g.cost || (have ? 60 : 0); return (
          <article key={k}>
            <Gauge p={sample(k, f, g.label)} />
            <span><b>{g.label}</b><small className="dim">{g.note}</small>{have ? <small className="t-green">{have === 1 ? "ne hai uno" : `ne hai ${have}`}</small> : null}<button className="btn small" disabled={v.credits < cost || v.pieces.length >= PIECES_MAX} onClick={() => buy(k, f)}>{cost ? fmtCr(cost) : "Gratis"}</button></span>
          </article>
        ); })}
      </div>
    </>
  );
}
const Finishes = ({ on, pick }: { on: FinishId; pick: (f: FinishId) => void }) => <div className="rg-paint" role="group" aria-label="Finitura">{FINISH_IDS.map((f) => <button key={f} className={on === f ? "on" : ""} aria-pressed={on === f} aria-label={FINISHES[f].label} title={FINISHES[f].label} style={{ background: FINISHES[f].color }} onClick={() => (sfx.ledger("tasto"), pick(f))} />)}<small className="dim">{FINISHES[on].label}</small></div>;

/** Uno strumento: che cosa legge, su quanto tempo, di che colore, dove sta. */
function Sheet({ p, v, act, close }: { p: PieceView; v: LedgerView; act: Act; close: () => void }) {
  const g = GAUGES[p.kind], live = p.src in LIVES, set = (more: Record<string, unknown>) => (sfx.ledger("palette"), void act("set", { id: p.id, ...more }));
  const [sure, setSure] = useState(false);
  return (
    <section className="rg-sheet">
      <span className="spread"><span className="label">{g.label}</span><button className="btn small ghost" onClick={close}>Lascia stare</button></span>
      <div className="rg-one">
        <Live w={GAUGE_PX} h={GAUGE_PX} label={g.label} draw={(q, t) => drawGauge(q, p, t)} />
        <div>
          <span className="rg-now"><b>{g.reads === "stile" ? v.style.title : unitOf(p.value, p.unit)}</b><span className="dim">{g.reads === "stile" ? "il tuo stile" : live ? LIVES[p.src as keyof typeof LIVES].note : METRICS[p.src as MetricId].note}</span></span>
          {g.reads === "stile" ? null : <label className="rg-field"><span className="faint">Che cosa misura</span><select value={p.src} onChange={(e) => set({ src: e.target.value as SourceId })}>{(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((k) => <optgroup key={k} label={GROUPS[k]}>{METRIC_IDS.filter((m) => METRICS[m].group === k).map((m) => <option key={m} value={m}>{METRICS[m].label}</option>)}</optgroup>)}<optgroup label="Adesso">{LIVE_IDS.map((m) => <option key={m} value={m}>{LIVES[m].label}</option>)}</optgroup></select></label>}
          {live || g.reads === "giorni" ? null : <div className="rg-pills" role="group" aria-label="Su quanto tempo">{SPAN_IDS.map((s) => <button key={s} className={`btn small ${p.span === s ? "on" : ""}`} aria-pressed={p.span === s} onClick={() => set({ span: s })}>{SPANS[s].label}</button>)}</div>}
          <Finishes on={p.finish} pick={(f) => set({ finish: f })} />
          <div className="rg-pills" role="group" aria-label="Dove sta">
            {Array.from({ length: SLOTS_WALL }, (_, i) => { const q = v.pieces.find((x) => x.slot === i && x !== p); return <button key={i} className={`btn small ${p.slot === i ? "on" : ""}`} title={q ? `Scambia con: ${GAUGES[q.kind].label}` : "Posto libero"} onClick={() => (sfx.ledger("vite"), void act("hang", { id: p.id, slot: i }))}>{q ? `${i + 1} ⇄` : i + 1}</button>; })}
            <button className={`btn small ${p.slot === null ? "on" : ""}`} onClick={() => (sfx.ledger("nastro"), void act("hang", { id: p.id, slot: null }))}>Cassetto</button>
          </div>
          <div className="rg-pills">
            {p.drift ? <button className="btn" onClick={() => (sfx.ledger("vite"), void act("tune", { id: p.id }))}>Tara a orecchio</button> : <small className="t-green">Dice la verità.</small>}
            {sure ? <><button className="btn small danger" onClick={() => void act("scrap", { id: p.id }).then((r) => r && close())}>Sì, smontalo</button><button className="btn small ghost" onClick={() => setSure(false)}>No, resta</button></> : <button className="btn small ghost" onClick={() => setSure(true)}>{g.cost ? `Smonta: tornano ${fmtCr(Math.floor(g.cost * 0.4))}` : "Smonta"}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Due suoni quasi uguali battono: più il battito è lento, più ci sei. */
function Tuning({ v, act }: { v: LedgerView; act: Act }) {
  const q = v.tuning!, [at, setAt] = useState(q.tries.at(-1)?.at ?? 50), last = q.tries.at(-1), p = v.pieces.find((x) => x.id === q.id);
  const beats = last && last.at === at ? last.beats : null;
  const hint = useMemo(() => (!last ? "Gira la manopola, poi ascolta. Quando i due suoni sono uguali, il battito sparisce." : last.beats <= 2 ? "Il battito è lentissimo: ci sei quasi." : last.beats <= 5 ? "Il battito si conta: sei vicino." : last.beats <= 9 ? "Il battito è fitto: non ci siamo." : "Troppo fitto per contarlo: sei lontano."), [last]);
  const listen = async () => { const r = await act("turn", { at }); if (!r) return; if (!r.view.tuning) return sfx.ledger(r.bad ? "male" : "bene"); sfx.beat(r.view.tuning.tries.at(-1)!.beats); };
  return (
    <section className="rg-sheet">
      <span className="spread"><span className="label">{`Taratura: ${p ? GAUGES[p.kind].label : ""}`}</span><small className="faint">{`giro ${q.tries.length + 1} di ${TUNE_TRIES}`}</small></span>
      <Live w={FORK_W} h={FORK_H} className="rg-fork" label="Il diapason e lo strumento, sommati" draw={(g, t) => drawFork(g, at, beats, t)} />
      <div className="rg-knob"><button className="btn small" aria-label="Un poco indietro" onClick={() => (sfx.ledger("tasto"), setAt(Math.max(0, at - 1)))}>−</button><input type="range" min={0} max={100} value={at} aria-label="La vite di taratura" onChange={(e) => setAt(Number(e.target.value))} /><button className="btn small" aria-label="Un poco avanti" onClick={() => (sfx.ledger("tasto"), setAt(Math.min(100, at + 1)))}>+</button><b>{at}</b><button className="btn" onClick={() => void listen()}>Ascolta</button></div>
      <p className="dim">{hint}</p>
      {q.tries.length ? <ol className="rg-tries">{q.tries.map((t, i) => <li key={i}><button className="btn small ghost" onClick={() => setAt(t.at)}><span>{`a ${t.at}`}</span><span className="rg-dots" aria-hidden>{Array.from({ length: 12 }, (_, k) => <i key={k} className={k < t.beats ? "on" : ""} />)}</span><span>{t.beats === 1 ? "un battito" : `${t.beats} battiti`}</span></button></li>)}</ol> : null}
    </section>
  );
}
