// Le stazioni di numeri: la stanza d'ascolto, la cascata e la copia. Le altre pagine: NumbersFiles (schede e calendario), NumbersMap (carta), NumbersTable (tavolo), NumbersBook (archivio).
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { FORMATS, GEARS, GEAR_IDS, LANGS, READ, STEPS, TOOLS, VICES, VOICES, clearAt, copyOut, driftOf, fadeOf, type NumReply, type NumView, type Signal } from "../../../shared/numbers.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawFall, drawHand, HA_H, HA_W, WF_H, WF_W } from "../numbers-fall.ts";
import { drawRoom, drawTool, NG_H, NG_W, NR_H, NR_W, roomSpots } from "../numbers-room.ts";
import { playTune, sayDigit } from "../numbers-voice.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Groups, khz, turnAt, utcNow, type Act, type NuTab, type P } from "./NumbersBits.tsx";
import { Archive, CaseSheet } from "./NumbersBook.tsx";
import { Files, Planner } from "./NumbersFiles.tsx";
import { Bearings } from "./NumbersMap.tsx";
import { Table } from "./NumbersTable.tsx";
import { hhmm, Live, Says, Tiny, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<NuTab, string> = { ascolto: "Ascolto", schede: "Schede", calendario: "Calendario", carta: "Cartina", tavolo: "Al tavolo", archivio: "Archivio" };
let lastTab: NuTab = "ascolto", lastNet: string | null = null;
let dial = { lo: 3000, hi: 18000, at: 6800 };
/** Da un'altra pagina: apre le stazioni sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as NuTab; };
type Tune = NonNullable<NumReply["tune"]>;

export function NumbersPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("numbers"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<NumView | null>(null), [says, setSays] = useState<Say | null>(null), [tab, setTab] = useState<NuTab>(lastTab), [sel, setSel] = useState<string | null>(lastNet), [play, setPlay] = useState<Tune | null>(null), [got, setGot] = useState<NumReply["got"]>(null);
  const pick = useCallback((id: string) => setSel((lastNet = id)), []);
  const go = useCallback((t: NuTab, n?: string) => { sfx.numbers("tasto"), (lastTab = t), n && setSel((lastNet = n)), setSays(null), setGot(null), setPlay(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (open = false) => { const r = await net.do("numbers", { cmd: "view", open }, true); if (r.ok) setV((r.data as NumReply).view); }, []);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("numbers", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as NumReply; setV(x.view), setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null), setGot(x.got ?? null); if (x.tune) setPlay(x.tune);
    return x;
  }, []);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const here = sel && v.nets.some((n) => n.id === sel) ? sel : (v.nets[0]?.id ?? null);
  const p: P = { v, act, says: <><Says s={says} />{got ? <CaseSheet c={got} fresh /> : null}</>, go, ctx, off, sel: here, pick, hush: () => (setSays(null), setGot(null)) };
  const todo = v.nets.filter((n) => n.ask && !n.wait).length, tape = v.sheets.some((s) => s.auto && !s.seen), put = v.nets.filter((n) => !n.city && n.fixes.length >= 3).length, table = v.leads.filter((l) => !l.sent).length;
  const chip: Partial<Record<NuTab, string>> = { schede: todo ? String(todo) : tape ? "!" : undefined, calendario: v.nets.some((n) => n.ruleOpts.length || n.hopOpts.length) ? "!" : undefined, carta: put ? String(put) : undefined, tavolo: table ? String(table) : undefined };
  return (
    <div className="panel trip rf ph bn rg sk ob nu">
      <div className="panel-head">
        <span className="trip-title"><b>Stazioni di numeri</b><span className="faint">{v.alive === 1 ? "una rete in onda nel mondo" : `${v.alive} reti in onda nel mondo`}</span></span>
        <span className="trip-when sk-now"><span>{v.city}</span><b className="t-amber">{hhmm(v.hour)}</b></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Stazioni di numeri">
        {(Object.keys(TABS) as NuTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "ascolto" ? (play ? <Copy key={play.seed} {...p} play={play} done={() => setPlay(null)} /> : <Listen {...p} />) : tab === "schede" ? <Files {...p} /> : tab === "calendario" ? <Planner {...p} /> : tab === "carta" ? <Bearings {...p} /> : tab === "tavolo" ? <Table {...p} /> : <Archive {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ la radio
const KINDS: Record<Signal["kind"], string> = { voce: "qualcuno che parla", musica: "musica", tasti: "un tasto", ronzio: "un ronzio", disturbo: "un disturbo", dati: "dati" };
const zoomed = (at: number, span: number) => { const s = Math.min(15000, Math.max(400, span)), lo = Math.max(3000, Math.min(18000 - s, at - s / 2)); return { lo, hi: lo + s, at }; };
function Listen(p: P) {
  const { v, act, says, go, off } = p, [d, setD] = useState(dial), box = useRef<HTMLDivElement>(null), span = d.hi - d.lo;
  const set = (x: typeof dial) => { dial = x, setD(x); };
  const live = v.signals.filter((s) => s.till > Date.now() + off), near = [...live].sort((a, b) => Math.abs(a.khz - d.at) - Math.abs(b.khz - d.at))[0], on = near && Math.abs(near.khz - d.at) <= Math.max(15, span / 70) ? near : null, step = span > 9000 ? 100 : span > 3000 ? 25 : 5;
  const turn = (k: number) => { const at = Math.max(3000, Math.min(18000, k)); sfx.numbers("manopola", (at - 3000) / 15000), set(at < d.lo || at > d.hi ? zoomed(at, span) : { ...d, at }); };
  const seek = (dir: 1 | -1) => { const l = [...live].sort((a, b) => (a.khz - b.khz) * dir), s = l.find((x) => (x.khz - d.at) * dir > 2) ?? l.find((x) => Math.abs(x.khz - d.at) > 2); if (s) turn(s.khz); else sfx.numbers("male"); };
  const touch = (e: PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); const raw = d.lo + ((e.clientX - r.left) / r.width) * span, s = [...live].sort((a, b) => Math.abs(a.khz - raw) - Math.abs(b.khz - raw))[0]; turn(s && Math.abs(s.khz - raw) < span / 40 ? s.khz : Math.round(raw / 5) * 5); };
  const u = utcNow(off), pins = v.nets.filter((n) => n.lat !== null).map((n) => ({ x: (n.lon! + 180) / 360, y: (82 - n.lat!) / 140 }));
  const spot = (t: NuTab, label: string) => ({ id: t, ...roomSpots[t], label, onClick: () => (t === "ascolto" ? box.current?.scrollIntoView({ block: "center", behavior: glide() }) : go(t)) });
  const ear = v.ears.find((e) => e.city === v.ear), known = v.known.filter((k) => k.on);
  return (
    <>
      <Live w={NR_W} h={NR_H} focus={250} label={`La stanza d'ascolto, a ${v.city}`} spots={[spot("ascolto", "Il ricevitore"), spot("schede", "Il sughero con le schede"), spot("calendario", "Il calendario"), spot("carta", "La carta del mondo"), spot("tavolo", "I fogli sul tavolo"), spot("archivio", "Lo schedario")]}
        draw={(g, t) => drawRoom(g, { hour: v.hour, w: v.w, city: v.city, gear: v.gear, khz: d.at, on: on ? 1 : 0, tapes: v.books.length, sheets: v.sheets.length, pins, marks: Math.min(35, v.marks.length), cases: v.cases.length, mail: v.sheets.some((s) => s.auto && !s.seen) }, t)} />
      {says}
      <section className="nu-radio" ref={box}>
        <div className="nu-fall" onPointerDown={touch}><Live w={WF_W} h={WF_H} label="La cascata: ogni colonna luminosa è una stazione" draw={(g, t) => drawFall(g, { ...d, signals: live, band: v.band, noise: v.w === "temporale" ? 0.9 : v.kp > 5 ? 0.7 : 0.25 }, t)} /></div>
        <div className="nu-dial">
          <button className="btn" aria-label="Stazione precedente" onClick={() => seek(-1)}>◀ cerca</button>
          <button className="btn" aria-label={`Meno ${step} kHz`} onClick={() => turn(d.at - step)}>−</button>
          <output aria-live="polite"><b>{khz(d.at)}</b><small className={on ? "t-green" : "faint"}>{on ? (on.net ? v.nets.find((n) => n.id === on.net)?.name : KINDS[on.kind]) : "fruscio"}</small></output>
          <button className="btn" aria-label={`Più ${step} kHz`} onClick={() => turn(d.at + step)}>+</button>
          <button className="btn" aria-label="Stazione successiva" onClick={() => seek(1)}>cerca ▶</button>
        </div>
        <input type="range" className="nu-range" min={3000} max={18000} step={5} value={d.at} aria-label="La manopola della sintonia" onChange={(e) => { const at = +e.currentTarget.value; set(at < d.lo || at > d.hi ? zoomed(at, span) : { ...d, at }); }} />
        <span className="rg-pills"><small className="faint">Vista</small>{([[15000, "tutta"], [4000, "larga"], [1000, "stretta"]] as const).map(([k, l]) => <button key={k} className={`btn small ${Math.abs(span - k) < 5 ? "on" : ""}`} onClick={() => (sfx.numbers("tasto"), set(zoomed(d.at, k)))}>{l}</button>)}<small className="faint">{`A quest'ora, da qui, conviene cercare fra ${khz(v.band[0])} e ${khz(v.band[1])}.`}</small></span>
        {on ? (
          <div className="rg-sheet nu-on"><span><b>{on.net ? v.nets.find((n) => n.id === on.net)?.name : `Qui c'è ${KINDS[on.kind]}`}</b><small className="dim">{on.even ? "Il passo è regolare, come di chi legge." : "Il passo è libero, come di chi parla."}</small><small className="faint">{`segnale ${Math.round(on.q * 10)} su 10`}</small></span>
            {on.done ? <span className="t-green">{on.net || on.even ? "già copiata" : "già ascoltata: niente numeri"}</span> : <button className="btn primary" onClick={() => (sfx.numbers("foglio"), void act("tune", { id: on.id }))}>Fermati e ascolta</button>}
            {on.even ? <small className="faint">{"finisce fra "}<Until at={on.till} off={off} /></small> : null}</div>
        ) : <p className="faint">Gira la manopola, o tocca una riga luminosa. Chi legge numeri lascia trattini tutti uguali.</p>}
      </section>
      <section><span className="label">Da dove ascolti</span>
        <ul className="nu-ears">{v.ears.map((e) => <li key={e.city}><button className={`btn ${e.city === v.ear ? "on" : ""}`} disabled={!e.own && v.credits < e.cost} aria-pressed={e.city === v.ear} onClick={() => void act("ear", { city: e.city }).then((r) => r && sfx.numbers("nastro"))}><b>{e.city}</b><small className="dim">{e.who || "casa tua"}</small><small className={e.sun > 4 ? "t-amber" : "t-cyan"}>{e.sun > 4 ? "è giorno" : e.sun > -10 ? "è il crepuscolo" : "è notte"}</small>{e.own ? null : <small className="t-amber">{fmtCr(e.cost)}</small>}</button></li>)}</ul>
        <p className="faint">{ear?.who ? `${ear.who} tiene acceso il ricevitore per il Circolo. Da un'altra città si sentono altre voci, e ogni foglio copiato è un rilevamento da un punto diverso.` : "Con la stanza buia e la finestra aperta si sente più lontano. Da un'altra città si sentono altre voci."}</p>
      </section>
      <section><span className="label">Gli attrezzi</span>
        <ul className="nu-gear">{GEAR_IDS.map((k) => { const own = v.gear.includes(k), g = GEARS[k]; return <li key={k} className={own ? "got" : ""}><Tiny w={NG_W} h={NG_H} k={1.4} paint={drawTool} id={`${k}|${own ? 1 : 0}`} /><span><b>{g.label}</b><small className="dim">{g.note}</small>{own ? <small className="t-green">ce l'hai</small> : <button className="btn small" disabled={v.credits < g.cost} onClick={() => void act("buy", { id: k }).then((r) => r && sfx.numbers("timbro"))}>{fmtCr(g.cost)}</button>}</span></li>; })}</ul>
      </section>
      <p className="faint">{`Ora universale: ${turnAt(u.turn)}. È quella che usano tutti gli ascoltatori, così un appuntamento vale ovunque.`}</p>
      {known.length ? <p className="faint">{`In questo momento legge anche ${known.map((k) => `${k.label} (${khz(k.khz)})`).join(", ")}: si copia da Orbite, dove stanno i suoi foglietti.`}</p> : null}
    </>
  );
}

// ------------------------------------------------------------------ la copia
/** Venti passi: dieci gruppi, letti due volte. La mano tiene il segnale al centro; dove scappa, le cifre si perdono. */
function Copy({ v, act, play, done }: P & { play: Tune; done: () => void }) {
  const [slow, setSlow] = useState(false), [i, setI] = useState(-1), now = useRef(0), hand = useRef<number[]>([]), pos = useRef(-1.6), held = useRef(0), drag = useRef(false), end = useRef(false);
  const d = useMemo(() => driftOf(play.seed), [play]), f = useMemo(() => fadeOf(play.seed), [play]), pace = slow ? 2600 : 1500;
  useEffect(() => { playTune(play.tool, play.seedNet); }, [play]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "a") held.current = -1; else if (e.key === "ArrowRight" || e.key === "d") held.current = 1; else return; e.preventDefault(); }, up = (e: KeyboardEvent) => { if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) held.current = 0; };
    window.addEventListener("keydown", down), window.addEventListener("keyup", up); return () => { window.removeEventListener("keydown", down), window.removeEventListener("keyup", up); };
  }, []);
  useEffect(() => {
    let last = performance.now(), digit = -1; const t = window.setInterval(() => {
      const n = performance.now(), dt = Math.min(200, n - last); last = n; if (end.current) return; pos.current += dt / pace; if (held.current) now.current = Math.max(-1.4, Math.min(1.4, now.current + held.current * dt * (slow ? 0.0006 : 0.001)));
      const k = Math.floor(pos.current); while (hand.current.length <= k && hand.current.length < STEPS) hand.current.push(Math.round(now.current * 1000) / 1000), setI(hand.current.length - 1);
      const q = Math.floor(pos.current * 5); if (q !== digit && q >= 0 && q < STEPS * 5) { digit = q; const s = Math.floor(q / 5), c = clearAt(play.q, now.current - d[s]!, f[s]!, v.rig); sayDigit(Number(play.groups[s % READ]![q % 5]), play.lang, play.voice, Math.min(1, c * 1.3), pace / 5000); if (c < 0.45) sfx.numbers("fruscio", 1 - c); }
      if (pos.current >= STEPS) { end.current = true; void act("copy", { hand: hand.current }).then((r) => { sfx.numbers(r?.bad ? "male" : "matita"), done(); }); }
    }, 40); return () => window.clearInterval(t);
  }, [act, d, done, f, pace, play, slow, v.rig]);
  const move = (e: PointerEvent) => { if (!drag.current && e.type !== "pointerdown") return; const r = e.currentTarget.getBoundingClientRect(); now.current = Math.max(-1.4, Math.min(1.4, (((e.clientX - r.left) / r.width) * HA_W - 240) / 132)); };
  // quello che c'è sul foglio fin qui: lo stesso conto del server
  const seen = i < 0 ? [] : copyOut(play.groups, play.seed, Array.from({ length: STEPS }, (_, k) => (k <= i ? hand.current[k]! : 9)), play.q, v.rig), step = Math.max(0, i);
  return (
    <>
      <div className="nu-hand" onPointerDown={(e) => { drag.current = true, e.currentTarget.setPointerCapture(e.pointerId), move(e); }} onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerCancel={() => (drag.current = false)}><Live w={HA_W} h={HA_H} label="Il segnale scivola: tieni la mano sotto la riga luminosa" draw={(g, t) => drawHand(g, { seed: play.seed, q: play.q, hand: hand.current, i: pos.current, now: now.current, wide: v.rig.wide }, t)} /></div>
      <section className="nu-copy">
        <span className="spread"><b>{i < 0 ? "Comincia con…" : i < READ ? `Gruppo ${step + 1} di ${READ}` : `Seconda lettura, gruppo ${step - READ + 1} di ${READ}`}</b><button className={`btn small ${slow ? "on" : ""}`} aria-pressed={slow} onClick={() => setSlow(!slow)}>Con calma</button></span>
        <div className="nu-sheet">{Array.from({ length: READ }, (_, k) => <span key={k} className={i >= 0 && k === step % READ ? "on" : ""}>{seen[k] && (k <= i || i >= READ) ? seen[k] : "     "}</span>)}</div>
        <div className="nu-keys"><button className="btn" aria-label="Più bassa" onPointerDown={() => (held.current = -1)} onPointerUp={() => (held.current = 0)} onPointerLeave={() => (held.current = 0)} onPointerCancel={() => (held.current = 0)}>◀</button><small className="dim">Trascina, usa le frecce o questi due tasti. La seconda lettura riempie i buchi della prima.</small><button className="btn" aria-label="Più alta" onPointerDown={() => (held.current = 1)} onPointerUp={() => (held.current = 0)} onPointerLeave={() => (held.current = 0)} onPointerCancel={() => (held.current = 0)}>▶</button></div>
        <dl className="nu-heard">
          <div><dt>si apre con</dt><dd>{TOOLS[play.tool]}</dd></div><div><dt>la voce</dt><dd>{VOICES[play.voice].note}</dd></div><div><dt>la lingua</dt><dd>{LANGS[play.lang].label}</dd></div><div><dt>come va avanti</dt><dd>{FORMATS[play.format].note}</dd></div>
        </dl>
        <p className="faint">Annota questi quattro particolari: serviranno per la scheda.</p>
        {i > READ + 2 && play.vice ? <p className="nu-vice">{VICES[play.vice].label}</p> : null}
        <button className="btn" onClick={() => (sfx.numbers("tasto"), done())}>Lascia perdere</button>
      </section>
    </>
  );
}
export { Groups };
