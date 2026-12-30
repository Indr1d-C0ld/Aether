// Le immagini a scansione lenta: lo studio, il ritrovo e la ricezione riga per riga. Le altre pagine: SlowTable (tavolo di luce), SlowSend (trasmetti), SlowAlbum (album e corrispondenti), SlowBook (archivio).
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { meetNow, GEARS, GEAR_IDS, MODES, SH, STEPS, SW, driftOf, fadeOf, lineAt, linesOf, score, type Play, type Signal, type SlowReply, type SlowView, type Take } from "../../../shared/slow.ts";
import { HF_HI, HF_LO } from "../../../shared/hf.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawFall, WF_H, WF_W } from "../numbers-fall.ts";
import { askShot, useShot } from "../slow-develop.ts";
import { paintTake } from "../slow-pic.ts";
import { drawNote, drawStudio, drawTool, NO_H, NO_W, SG_H, SG_W, SR_H, SR_W, studioSpots, thumbOf, toneRows, type Thumb } from "../slow-room.ts";
import { Song, setSinging, singing } from "../slow-sound.ts";
import type { DeckCtx } from "./Deck.tsx";

import { Book, CaseSheet } from "./SlowBook.tsx";
import { Album, Pals } from "./SlowAlbum.tsx";
import { khz, lookAt, type Act, type P, type SlTab } from "./SlowBits.tsx";
import { Send } from "./SlowSend.tsx";
import { LightTable } from "./SlowTable.tsx";
import { hhmm, Live, Says, Tiny, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<SlTab, string> = { ritrovo: "Ritrovo", tavolo: "Tavolo di luce", trasmetti: "Trasmetti", album: "Album", amici: "Corrispondenti", archivio: "Archivio" };
let lastTab: SlTab = "ritrovo", lastTake: string | null = null;
let dial = { lo: HF_LO, hi: HF_HI, at: 0 };
/** Da un'altra pagina: apre le immagini sulla scheda giusta, e sull'immagine giusta. */
const arrive = (tab: string) => { const [t, id] = tab.split(":"); if (t! in TABS) lastTab = t as SlTab; if (id) lastTake = id; };

export function SlowPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("slow"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<SlowView | null>(null), [says, setSays] = useState<Say | null>(null), [tab, setTab] = useState<SlTab>(lastTab), [sel, setSel] = useState<string | null>(lastTake), [play, setPlay] = useState<Play | null>(null), [got, setGot] = useState<SlowReply["got"]>(null);
  const pick = useCallback((id: string) => setSel((lastTake = id)), []);
  const go = useCallback((t: SlTab, id?: string) => { sfx.slow(t === "tavolo" ? "luce" : "tasto"), (lastTab = t), id && setSel((lastTake = id)), setSays(null), setGot(null), setPlay(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (more: Record<string, unknown> = {}) => { const r = await net.do("slow", { cmd: "view", ...more }, true); if (r.ok) setV((r.data as SlowReply).view); }, []);
  useEffect(() => { void load({ open: true }); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("slow", { cmd, ...more }, true); if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as SlowReply; setV(x.view), setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null), setGot(x.got ?? null); if (x.play) setPlay(x.play); if (x.take) pick(x.take); return x;
  }, [pick]);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]);
  // chi guarda la pagina dove stanno, le ha viste
  const news = Boolean(v && ((tab === "tavolo" && v.takes.some((t) => !t.seen)) || (tab === "amici" && v.echoes.some((e) => e.player)))); useEffect(() => { if (!news) return; const t = window.setTimeout(() => void load({ seen: true }), 2500); return () => window.clearTimeout(t); }, [news, load, tab]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const here = sel && v.takes.some((t) => t.id === sel) ? sel : (v.takes.find((t) => !t.fixed)?.id ?? v.takes[0]?.id ?? null);
  const p: P = { v, act, says: <><Says s={says} />{got ? <CaseSheet c={got} fresh /> : null}</>, go, ctx, off, sel: here, pick, hush: () => (setSays(null), setGot(null)) };
  const todo = v.takes.filter((t) => !t.fixed).length, hot = v.takes.some((t) => t.hot && !t.hot.done), chip: Partial<Record<SlTab, string>> = { tavolo: hot ? "!" : todo ? String(todo) : undefined };
  return (
    <div className="panel trip rf ph bn rg sk ob nu sl">
      <div className="panel-head">
        <span className="trip-title"><b>Immagini a scansione lenta</b><span className="faint">{v.alive === 1 ? "una stazione in onda nel mondo" : `${v.alive} stazioni in onda nel mondo`}</span></span>
        <span className="trip-when sk-now"><span>{v.city}</span><b className="t-amber">{hhmm(v.hour)}</b></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Immagini a scansione lenta">
        {(Object.keys(TABS) as SlTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "ritrovo" ? (play ? <Receive key={play.seed} {...p} play={play} done={() => setPlay(null)} /> : <Meeting {...p} />) : tab === "tavolo" ? <LightTable {...p} /> : tab === "trasmetti" ? <Send {...p} /> : tab === "album" ? <Album {...p} /> : tab === "amici" ? <Pals {...p} /> : <Book {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ il ritrovo
const WHAT: Record<Signal["kind"], string> = { immagine: "un'immagine che passa", voce: "qualcuno che parla", musica: "musica", tasti: "un tasto", disturbo: "un disturbo" };
const zoomed = (at: number, span: number) => { const s = Math.min(HF_HI - HF_LO, Math.max(400, span)), lo = Math.max(HF_LO, Math.min(HF_HI - s, at - s / 2)); return { lo, hi: lo + s, at }; };
/** Le stampe sul filo e sul tavolo: arrivano una alla volta, senza fermare niente. */
function useWall(takes: Take[]): { wall: Thumb[]; screen: Uint8ClampedArray | null } {
  const [got, setGot] = useState<Record<string, Uint8ClampedArray>>({}), l = useMemo(() => { const f = takes.filter((t) => t.fixed); return [...f.filter((t) => t.keep), ...f.filter((t) => !t.keep)].slice(0, 7); }, [takes]), top = takes.find((t) => t.fixed) ?? null, key = [...l, ...(top ? [top] : [])].map((t) => `${t.id}:${score(t.lines)}`).join();
  useEffect(() => { const stop = [...new Set([...l, ...(top ? [top] : [])])].map((t) => askShot(t.shot, (src) => { const px = new Uint8ClampedArray(SW * SH * 4); paintTake(px, src, { lines: t.lines, tint: t.tint, mode: t.mode, seed: 1, ...lookAt(t) }), setGot((o) => ({ ...o, [t.id]: px })); })); return () => stop.forEach((f) => f()); }, [key]);
  return useMemo(() => ({ wall: l.filter((t) => got[t.id]).map((t) => thumbOf(got[t.id]!)), screen: top ? (got[top.id] ?? null) : null }), [got, key]);
}
function Meeting(p: P) {
  const { v, act, says, go, off } = p, [d, setD] = useState(() => (dial.at ? dial : { ...dial, at: meetNow(v.band) })), box = useRef<HTMLDivElement>(null), span = d.hi - d.lo, w = useWall(v.takes);
  const set = (x: typeof dial) => { dial = x, setD(x); }, live = v.signals.filter((s) => s.till > Date.now() + off), near = [...live].sort((a, b) => Math.abs(a.khz - d.at) - Math.abs(b.khz - d.at))[0], on = near && Math.abs(near.khz - d.at) <= Math.max(15, span / 70) ? near : null, step = span > 9000 ? 100 : span > 3000 ? 25 : 5, tot = HF_HI - HF_LO;
  const turn = (k: number) => { const at = Math.max(HF_LO, Math.min(HF_HI, k)); sfx.slow("manopola", (at - HF_LO) / tot), set(at < d.lo || at > d.hi ? zoomed(at, span) : { ...d, at }); };
  const seek = (dir: 1 | -1) => { const l = [...live].sort((a, b) => (a.khz - b.khz) * dir), s = l.find((x) => (x.khz - d.at) * dir > 2) ?? l.find((x) => Math.abs(x.khz - d.at) > 2); if (s) turn(s.khz); else sfx.slow("male"); };
  const touch = (e: PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), raw = d.lo + ((e.clientX - r.left) / r.width) * span, s = [...live].sort((a, b) => Math.abs(a.khz - raw) - Math.abs(b.khz - raw))[0]; turn(s && Math.abs(s.khz - raw) < span / 40 ? s.khz : Math.round(raw / 5) * 5); };
  const spot = (t: SlTab, label: string) => ({ id: t, ...studioSpots[t], label, onClick: () => (t === "ritrovo" ? box.current?.scrollIntoView({ block: "center", behavior: glide() }) : go(t)) }), meets = live.filter((s) => s.meet).length, who = (s: Signal) => (s.kind !== "immagine" ? null : s.by ?? (s.st ? v.stations.find((x) => x.id === s.st)?.call || null : null));
  return (
    <>
      <Live w={SR_W} h={SR_H} focus={235} label={`Lo studio, a ${v.city}`} spots={[spot("ritrovo", "Il monitor"), spot("tavolo", "Il tavolo di luce"), spot("trasmetti", "La telecamera"), spot("album", "Le stampe sul filo"), spot("amici", "Le caselle della posta"), spot("archivio", "I faldoni")]}
        draw={(g, t) => drawStudio(g, { hour: v.hour, w: v.w, city: v.city, gear: v.gear, screen: w.screen, wall: w.wall, tape: Boolean(v.leave), mail: v.echoes.some((e) => e.player), pals: v.pals.length, cases: v.cases.length, todo: v.takes.filter((t) => !t.fixed).length }, t)} />
      {says}
      <section className="nu-radio" ref={box}>
        <div className="nu-fall" onPointerDown={touch}><Live w={WF_W} h={WF_H} label="La cascata: ogni colonna luminosa è una trasmissione" draw={(g, t) => drawFall(g, { ...d, signals: live.map((s) => ({ khz: s.khz, q: s.q, w: s.kind === "immagine" ? 13 : 7, even: s.kind === "immagine", net: s.st ?? s.by, done: s.done, kind: s.kind })), band: v.band, noise: v.w === "temporale" ? 0.9 : v.kp > 5 ? 0.7 : 0.25 }, t)} /></div>
        <div className="nu-dial">
          <button className="btn" aria-label="Trasmissione precedente" onClick={() => seek(-1)}>◀ cerca</button>
          <button className="btn" aria-label={`Meno ${step} kHz`} onClick={() => turn(d.at - step)}>−</button>
          <output aria-live="polite"><b>{khz(d.at)}</b><small className={on ? "t-green" : "faint"}>{on ? who(on) ?? WHAT[on.kind] : "fruscio"}</small></output>
          <button className="btn" aria-label={`Più ${step} kHz`} onClick={() => turn(d.at + step)}>+</button>
          <button className="btn" aria-label="Trasmissione successiva" onClick={() => seek(1)}>cerca ▶</button>
        </div>
        <input type="range" className="nu-range" min={HF_LO} max={HF_HI} step={5} value={d.at} aria-label="La manopola della sintonia" onChange={(e) => { const at = +e.currentTarget.value; set(at < d.lo || at > d.hi ? zoomed(at, span) : { ...d, at }); }} />
        <span className="rg-pills"><small className="faint">Vista</small>{([[tot, "tutta"], [4000, "larga"], [1000, "stretta"]] as const).map(([k, l]) => <button key={k} className={`btn small ${Math.abs(span - k) < 5 ? "on" : ""}`} onClick={() => (sfx.slow("tasto"), set(zoomed(d.at, k)))}>{l}</button>)}{([[13_930, "Il ritrovo di giorno"], [6_930, "Il ritrovo di notte"]] as const).map(([k, l]) => <button key={k} className={`btn small ${d.at === k ? "on" : ""}`} onClick={() => turn(k)}>{l}</button>)}</span>
        {on ? (
          <div className="rg-sheet nu-on"><span><b>{who(on) ?? `Qui c'è ${WHAT[on.kind]}`}</b><small className="dim">{on.kind === "immagine" ? (on.meet ? "Una battuta per riga, sulla frequenza del ritrovo." : "Una battuta per riga, regolare: è un'immagine.") : "Nessuna battuta regolare: qui immagini non ne passano."}</small><small className="faint">{`segnale ${Math.round(on.q * 10)} su 10`}</small></span>
            {on.done && on.kind === "immagine" ? <span className="sl-again"><small className="t-green">già ricevuta</small><button className="btn" onClick={() => void act("tune", { id: on.id })}>Riprendila, per unirle</button></span> : on.done ? <span className="t-green">già ascoltata</span> : <button className="btn primary" onClick={() => (sfx.slow("onda"), void act("tune", { id: on.id }))}>{on.kind === "immagine" ? "Accendi il monitor" : "Fermati e ascolta"}</button>}
            {on.kind === "immagine" ? <small className="faint">{"finisce fra "}<Until at={on.till} off={off} /></small> : null}</div>
        ) : <p className="faint">{meets ? "Al ritrovo c'è qualcuno. Le immagini lasciano una colonna larga, con una battuta regolare." : "Gira la manopola, o tocca una colonna. Le immagini sono quelle larghe, con una battuta regolare."}</p>}
      </section>
      <section className="rg-sheet"><b>Mentre dormi</b>{v.leave ? <p className="dim">{"La bobina gira e il monitor resta acceso. Si ferma fra "}<Until at={v.leave.until} off={off} /></p> : <p className="dim">{`Il monitor resta acceso per otto ore e la bobina prende fino a ${v.rig.tapes} immagini, tra le migliori di passaggio.`}</p>}<button className="btn" disabled={!v.canLeave} onClick={() => void act("leave").then((r) => r && sfx.slow("filtro", 1))}>{v.leave ? "Sta registrando" : v.canLeave ? "Lascia acceso il monitor" : "La bobina si sta riavvolgendo"}</button></section>
      <section><span className="label">Gli attrezzi</span>
        <ul className="nu-gear">{GEAR_IDS.map((k) => { const own = v.gear.includes(k), g = GEARS[k]; return <li key={k} className={own ? "got" : ""}><Tiny w={SG_W} h={SG_H} k={1.4} paint={drawTool} id={`${k}|${own ? 1 : 0}`} /><span><b>{g.label}</b><small className="dim">{g.note}</small>{own ? <small className="t-green">ce l'hai</small> : <button className="btn small" disabled={v.credits < g.cost} onClick={() => void act("buy", { id: k }).then((r) => r && sfx.slow("timbro"))}>{fmtCr(g.cost)}</button>}</span></li>; })}</ul>
      </section>
      <p className="faint">{`A quest'ora, da qui, arriva meglio quello che sta fra ${khz(v.band[0])} e ${khz(v.band[1])}.`}</p>
    </>
  );
}

// ------------------------------------------------------------------ la ricezione
/** Venti strisce da otto righe. Le staffe abbracciano la nota: dove scappa, resta la neve. */
function Receive({ v, act, play, done, go }: P & { play: Play; done: () => void }) {
  const src = useShot(play.shot, true, true), rows = useMemo(() => (src ? toneRows(src) : null), [src]), [slow, setSlow] = useState(false), [tight, setTight] = useState(false), [sound, setSound] = useState(singing()), [i, setI] = useState(-1), screen = useRef<HTMLCanvasElement>(null);
  const now = useRef(0), hand = useRef<number[]>([]), nar = useRef<number[]>([]), pos = useRef(-1.4), held = useRef(0), drag = useRef(false), end = useRef(false), tightNow = useRef(false), song = useRef<Song | null>(null), line = useRef(0), pace = (MODES[play.mode].secs / STEPS) * 1000 * (slow ? 1.9 : 1);
  const d = useMemo(() => driftOf(play.seed), [play]), f = useMemo(() => fadeOf(play.seed), [play]); tightNow.current = tight;
  const squeeze = useCallback(() => setTight((x) => (sfx.slow("filtro", x ? 0 : 1), !x)), []);
  useEffect(() => { if (!sound || !src) return; const s = (song.current = new Song()); s.start(); return () => { s.stop(), (song.current = null); }; }, [sound, src]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "a") held.current = -1; else if (e.key === "ArrowRight" || e.key === "d") held.current = 1; else if (e.key === "f" && !e.repeat) squeeze(); else return; e.preventDefault(); }, up = (e: KeyboardEvent) => { if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) held.current = 0; };
    window.addEventListener("keydown", down), window.addEventListener("keyup", up); return () => { window.removeEventListener("keydown", down), window.removeEventListener("keyup", up); };
  }, [squeeze]);
  useEffect(() => { const g = screen.current?.getContext("2d"); if (g) (g.fillStyle = "#0a0c16"), g.fillRect(0, 0, SW, SH); }, []);
  useEffect(() => {
    if (!src) return; let last = performance.now(); const im = new ImageData(SW, SH); im.data.set(screen.current!.getContext("2d")!.getImageData(0, 0, SW, SH).data);
    const t = window.setInterval(() => {
      const n = performance.now(), dt = Math.min(200, n - last); last = n; if (end.current) return; pos.current += dt / pace; if (held.current) now.current = Math.max(-1.4, Math.min(1.4, now.current + held.current * dt * (slow ? 0.0007 : 0.0012)));
      const k = Math.floor(pos.current); while (hand.current.length <= k && hand.current.length < STEPS) hand.current.push(Math.round(now.current * 1000) / 1000), nar.current.push(tightNow.current ? 1 : 0), setI(hand.current.length - 1);
      // le righe appena arrivate: la striscia in corso usa la mano com'è adesso
      const y = Math.min(SH, Math.floor(pos.current * 8)); if (y > line.current) {
        const pad = <T,>(l: T[], e: T) => Array.from({ length: STEPS }, (_, q) => l[q] ?? e), r = linesOf(play.seed, pad(hand.current, now.current), pad(nar.current, 0), play.q, play.mode, v.rig), g = screen.current?.getContext("2d");
        paintTake(im.data, src, { ...r, narrow: pad(nar.current, 0), mode: play.mode, seed: 5, slant: play.slant, shift: play.shift, upto: y, rows: [line.current, Math.min(SH, y + 1)] });
        // senza intestazione il monitor non sa come rimettere le tinte: mostra solo la luce
        if (!play.sure) for (let o = line.current * SW * 4; o < Math.min(SH, y) * SW * 4; o += 4) { const l = im.data[o]! * 0.3 + im.data[o + 1]! * 0.59 + im.data[o + 2]! * 0.11; (im.data[o] = l * 0.86), (im.data[o + 1] = l), (im.data[o + 2] = l * 0.92); }
        g?.putImageData(im, 0, 0), (line.current = y); const s = Math.min(STEPS - 1, k); if (s >= 0) song.current?.row(src, Math.min(SH - 1, y), play.mode, lineAt(play.q, now.current - d[s]!, f[s]!, play.mode, tightNow.current ? 1 : 0, v.rig), pace / 8000);
      }
      if (pos.current >= STEPS) { end.current = true, song.current?.stop(); void act("take", { hand: hand.current, narrow: nar.current }).then((r) => { sfx.slow(!r || r.bad ? "male" : "bene"), done(); if (r?.take) go("tavolo", r.take); }); }
    }, 40); return () => window.clearInterval(t);
  }, [act, d, done, f, go, pace, play, slow, src, v.rig]);
  const box = useRef<HTMLElement>(null); useEffect(() => { box.current?.scrollIntoView({ block: "start" }); }, []);
  const move = (e: PointerEvent) => { if (!drag.current && e.type !== "pointerdown") return; const r = e.currentTarget.getBoundingClientRect(); now.current = Math.max(-1.4, Math.min(1.4, (((e.clientX - r.left) / r.width) * NO_W - 240) / 126)); }, hold = (n: number) => ({ onPointerDown: () => (held.current = n), onPointerUp: () => (held.current = 0), onPointerLeave: () => (held.current = 0), onPointerCancel: () => (held.current = 0) });
  const so = i < 0 ? 0 : score(linesOf(play.seed, Array.from({ length: STEPS }, (_, k) => hand.current[k] ?? 9), Array.from({ length: STEPS }, (_, k) => nar.current[k] ?? 0), play.q, play.mode, v.rig).lines.slice(0, i + 1));
  return (
    <section className="sl-recv" ref={box}>
      <div className="sl-tube"><canvas ref={screen} width={SW} height={SH} role="img" aria-label="L'immagine che arriva, una riga alla volta" /></div>
      <div className="nu-hand" onPointerDown={(e) => { drag.current = true, e.currentTarget.setPointerCapture(e.pointerId), move(e); }} onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerCancel={() => (drag.current = false)}><Live w={NO_W} h={NO_H} label="La nota scivola: tienila dentro le due staffe" draw={(g, t) => rows && drawNote(g, { seed: play.seed, q: play.q, mode: play.mode, rows, hand: hand.current, pos: pos.current, now: now.current, wide: v.rig.wide, narrow: tightNow.current }, t)} /></div>
      <div className="nu-keys"><button className="btn" aria-label="Più bassa" {...hold(-1)}>◀</button><span className="sl-mid"><b>{!src ? "Il monitor si scalda…" : i < 0 ? "Sta per cominciare…" : `Striscia ${i + 1} di ${STEPS}`}</b><small className="dim">{i < 0 ? "Tieni la nota dentro le due staffe: trascina, usa le frecce o questi due tasti." : `finora ${so} su cento`}</small></span><button className="btn" aria-label="Più alta" {...hold(1)}>▶</button></div>
      <span className="rg-pills"><button className={`btn small ${tight ? "on" : ""}`} aria-pressed={tight} onClick={squeeze}>{tight ? "Filtro stretto" : "Stringi il filtro"}</button><button className={`btn small ${slow ? "on" : ""}`} aria-pressed={slow} onClick={() => setSlow(!slow)}>Con calma</button><button className={`btn small ${sound ? "on" : ""}`} aria-pressed={sound} onClick={() => { setSinging(!sound), setSound(!sound); }}>{sound ? "Il canto si sente" : "Senza il canto"}</button></span>
      <p className="faint">Il filtro stretto toglie un po' di neve, ma i colori sbiadiscono: conviene quando il segnale cala.</p>
      <dl className="nu-heard"><div><dt>il formato</dt><dd>{play.sure ? MODES[play.mode].label : "l'intestazione si è persa: si sceglierà dopo"}</dd></div>{play.call ? <div><dt>chi trasmette</dt><dd>{play.call}</dd></div> : null}<div><dt>segnale</dt><dd>{`${Math.round(play.q * 10)} su 10`}</dd></div></dl>
      <button className="btn sl-stop" onClick={() => (sfx.slow("tasto"), done())}>Lascia perdere</button>
    </section>
  );
}
