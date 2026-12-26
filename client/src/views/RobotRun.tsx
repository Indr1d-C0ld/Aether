// Esplorare: si scrive una fila di comandi, si preme via, e si guarda che cosa ne fa lui.
import { useEffect, useRef, useState } from "react";
import { ALARM_MAX, CMDS, CMD_IDS, complete, PLACES, RUNS_DAY, shapeOf, spotOf, type Cmd, type Ev, type Frame, type PlaceId, type RobReply, type RobView, type RunSeen } from "../../../shared/robot.ts";
import { sfx } from "../audio.ts";
import { CA_H, CA_W, drawMap, drawPlace, MAP_H, MAP_W, type MapView } from "../robot-places.ts";
import { PieceCard, type P } from "./RobotBits.tsx";
import { Tiny } from "./Travel.tsx";

const HARD = ["tranquillo", "così così", "difficile"], TONE = ["t-green", "t-amber", "t-red"];
const EV: Partial<Record<Ev, string>> = { muro: "Un muro. Lo ha trovato con la testa.", acqua: "L'acqua gli entra nelle giunture.", caduta: "Un buco. Ne esce con un'ammaccatura.", scossa: "Una scossa: per un attimo ricorda tutto.", urto: "Si sono scontrati.", visto: "Lo hanno visto!", preso: "Preso.", leva: "La leva scende: da qualche parte si apre una porta.", carica: "Attaccato alla presa: un po' di carica.", salto: "Un salto.", niente: "Non è successo niente.", difetto: "Ha fatto di testa sua.", sentito: "Resta fermo ad ascoltare.", fischio: "Fischia. Qualcuno si volta.", nastro: "Il nastro se lo porta via.", timido: "C'è qualcuno: si è dimenticato il resto.", incantato: "Si è incantato a guardare." };
const NOISE: Partial<Record<Ev, Parameters<typeof sfx.robot>[0]>> = { muro: "muro", acqua: "acqua", caduta: "muro", scossa: "zap", urto: "muro", visto: "visto", preso: "preso", leva: "leva", carica: "leva", salto: "salto", fischio: "fischio" };
const END: Record<string, string> = { fuori: "È uscito con le sue gambe", spento: "Si è spento prima dell'uscita", cacciato: "Lo hanno accompagnato fuori", rotto: "È andato in pezzi", richiamato: "È tornato a mani vuote" };
let fast = false;

export function Explore(p: P) {
  const { v, act, says, go } = p, [end, setEnd] = useState<RobReply | null>(null), [hold, setHold] = useState<RunSeen | null>(null), run = v.run ?? hold;
  if (end) return <Ended r={end} close={() => (setEnd(null), setHold(null))} />;
  if (run) return <Drive key={`${run.place}${run.start}`} {...p} run={run} over={(r, last) => (setHold(last), setEnd(r))} keep={setHold} />;
  const ready = v.open && complete(v.body) && !v.out && !v.ring && !v.aboard;
  return (
    <>
      {says}
      <p className="dim">{`Posti di ${v.city} dove tu non passi. Lui sì. Entra, trova qualcosa, e torna alla casella verde da cui è entrato.`}</p>
      <dl className="rg-tiles"><div><dt>uscite di oggi</dt><dd>{`${v.runs} su ${RUNS_DAY}`}</dd></div><div><dt>batteria</dt><dd>{`${v.charge}%`}</dd></div><div><dt>comandi per volta</dt><dd>{v.specs.slots}</dd></div></dl>
      {!v.open ? <p className="t-amber">Prima va montato e acceso. <button className="btn small" onClick={() => go("banco")}>Al banco</button></p> : v.out ? <p className="t-amber">Adesso è fuori per conto suo.</p> : v.ring ? <p className="t-amber">È sul ring: una cosa per volta.</p> : v.aboard ? <p className="t-amber">In viaggio non può scendere.</p> : v.charge < 24 ? <p className="t-amber">È scarico: dagli il tempo di riprendersi.</p> : null}
      <ul className="rb-places">{v.places.map(({ id, done }) => <li key={id} className={done ? "past" : ""}><Tiny w={CA_W} h={CA_H} k={2} paint={drawPlace} id={`${id}|${done ? 1 : 0}`} /><div><b>{PLACES[id].label}</b><small className={TONE[PLACES[id].hard]}>{HARD[PLACES[id].hard]}</small><p className="dim">{PLACES[id].note}</p><button className="btn primary" disabled={!ready || done || !v.runs || v.charge < 24} onClick={() => void act("go", { place: id }).then((r) => r && sfx.robot("via"))}>{done ? "Oggi c'è già stato" : "Mandalo dentro"}</button></div></li>)}</ul>
      <p className="faint">I posti cambiano ogni giorno, e ogni città ha i suoi.</p>
    </>
  );
}
function Ended({ r, close }: { r: RobReply; close: () => void }) {
  return (
    <section className="rg-sheet rb-back" aria-live="polite"><b className={r.end === "fuori" ? "t-green" : "t-amber"}>{END[r.end!]}</b><p>{r.says}</p>
      {r.gains.length ? <ul className="rb-gains">{r.gains.map((g, i) => <li key={i} className="chip">{g}</li>)}</ul> : null}
      {r.note ? <blockquote className="rb-line">{r.note}</blockquote> : null}
      {r.piece ? <PieceCard p={r.piece} /> : null}
      <button className="btn primary ob-big" onClick={close}>Bravo lo stesso</button></section>
  );
}
type Play = { frames: Frame[]; t0: number; from: { x: number; y: number; d: MapView["d"]; foes: MapView["foes"] }; old: RunSeen; heard: number };
const mapOf = (v: RobView, r: RunSeen): MapView => ({ place: r.place as PlaceId, tiles: r.tiles, dirs: r.dirs, start: r.start, loot: r.loot, seen: r.seen, open: r.open, plugs: r.plugs, turn: r.t, shape: shapeOf(v.body, "sereno"), x: r.x, y: r.y, d: r.d, foes: r.foes, ev: [], step: 0, spot: spotOf(v.specs) });

function Drive({ v, act, says, run, over, keep }: P & { run: RunSeen; over: (r: RobReply, last: RunSeen) => void; keep: (r: RunSeen | null) => void }) {
  const [list, setList] = useState<Cmd[]>([]), [busy, setBusy] = useState(false), [step, setStep] = useState(-1), [log, setLog] = useState<Ev[]>([]), [quick, setQuick] = useState(fast), [sure, setSure] = useState(false), [bill, setBill] = useState<{ e: number } | null>(null);
  const ref = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), play = useRef<Play | null>(null), now = useRef(mapOf(v, run)), done = useRef<(() => void) | null>(null);
  if (!play.current) now.current = mapOf(v, run);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const g = ref.current?.getContext("2d"); if (!g) return;
    let raf = 0, last = -1e9, rest = 50;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || t - last < (play.current ? 33 : reduce ? 700 : rest)) return;
      last = t; const a = performance.now(), q = play.current; let m = now.current;
      if (q) {
        if (!q.t0) q.t0 = t;
        const ms = fast ? 190 : 430, z = (t - q.t0) / ms, i = Math.min(q.frames.length - 1, Math.floor(z)), k = Math.min(1, z - i), f = q.frames[i]!, b = i ? q.frames[i - 1]! : q.from, ease = Math.min(1, k * 1.35);
        if (q.heard < i) { q.heard = i, setStep(i), setBill({ e: f.e }); const l = f.ev.filter((e) => EV[e]); if (l.length) setLog((o) => [...l.reverse(), ...o].slice(0, 4)); if (f.cmd === "sinistra" || f.cmd === "destra") sfx.robot("gira"); else if (b.x !== f.x || b.y !== f.y) sfx.robot("passo", i); for (const e of l) if (NOISE[e]) sfx.robot(NOISE[e]!); }
        const past = q.frames.slice(0, i + 1), lever = q.old.open || past.some((x) => x.ev.includes("leva")), taken = new Set(past.filter((x) => x.ev.includes("preso")).map((x) => x.y * 13 + x.x));
        const same = b.foes.length === f.foes.length && f.foes.every((x, j) => x.kind === b.foes[j]!.kind && Math.abs(x.x - b.foes[j]!.x) + Math.abs(x.y - b.foes[j]!.y) <= 1), jump = Math.abs(f.x - b.x) + Math.abs(f.y - b.y) > 2;
        m = { ...m, open: lever, turn: q.old.t + i + 1, x: jump ? f.x : b.x + (f.x - b.x) * ease, y: jump ? f.y : b.y + (f.y - b.y) * ease, d: f.d, ev: f.ev, step: b.x !== f.x || b.y !== f.y ? ease : 0, foes: same ? f.foes.map((x, j) => ({ ...x, x: b.foes[j]!.x + (x.x - b.foes[j]!.x) * ease, y: b.foes[j]!.y + (x.y - b.foes[j]!.y) * ease })) : f.foes, loot: m.loot.map((l) => ({ ...l, got: q.old.loot.some((o) => o.c === l.c && o.got) || taken.has(l.c) })) };
        if (z >= q.frames.length + 0.6) { play.current = null, done.current?.(); }
      }
      drawMap(g, m, t);
      const el = box.current; if (el && el.scrollWidth > el.clientWidth + 4) { const to = ((m.x + 0.5) / 13) * el.scrollWidth - el.clientWidth / 2; el.scrollLeft += (to - el.scrollLeft) * 0.2; }
      rest = Math.max(50, Math.min(400, (performance.now() - a) * 2.4));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);
  const add = (c: Cmd) => { if (busy || list.length >= run.slots) return; sfx.robot("tasto"), setList([...list, c]); };
  const start = async () => {
    if (busy || !list.length) return;
    setBusy(true), setStep(-1), setLog([]), keep(run);
    const old = run, r = await act("cmds", { list });
    if (!r?.frames?.length) return setBusy(false), keep(null);
    if (r.view.run) now.current = mapOf(r.view, r.view.run);
    done.current = () => { setBusy(false), setStep(-1), setBill(null), setList([]); if (r.end) sfx.robot(r.end === "fuori" ? "vinto" : "perso"), over(r, old); else keep(null); };
    play.current = { frames: r.frames, t0: 0, from: { x: old.x, y: old.y, d: old.d, foes: old.foes }, old, heard: -1 };
  };
  const go = useRef(start), put = useRef(add); go.current = start, put.current = add;
  useEffect(() => {
    const K: Record<string, Cmd> = { ArrowUp: "avanti", ArrowDown: "indietro", ArrowLeft: "sinistra", ArrowRight: "destra", p: "prendi", s: "salta", a: "ascolta", f: "fischia" };
    const dn = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (el.closest?.("input,textarea,select,[role=dialog]") || e.ctrlKey || e.metaKey || e.altKey) return; if (K[e.key]) e.preventDefault(), put.current(K[e.key]!); else if (e.key === "Backspace") e.preventDefault(), setList((l) => l.slice(0, -1)); else if (e.key === "Enter" && !el.closest?.("button")) void go.current(); };
    window.addEventListener("keydown", dn); return () => window.removeEventListener("keydown", dn);
  }, []);
  const e = bill?.e ?? run.e;
  return (
    <>
      <span className="spread"><b>{PLACES[run.place].label}</b><button className="btn small" aria-pressed={quick} onClick={() => ((fast = !quick), setQuick(!quick))}>{quick ? "Veloce" : "Con calma"}</button></span>
      <p className="dim">{run.job}</p>
      <div ref={box} className="rb-map"><canvas ref={ref} width={MAP_W} height={MAP_H} role="img" aria-label="La pianta del posto, con il robot e quello che ha visto finora" /></div>
      <dl className="rg-tiles rb-gauge"><div><dt>batteria</dt><dd className={e <= 8 ? "t-red" : e <= 16 ? "t-amber" : ""}>{`${e} su ${run.e0}`}</dd></div><div><dt>ammaccature</dt><dd className={run.hurt > 60 ? "t-red" : ""}>{`${run.hurt}%`}</dd></div><div><dt>lo hanno visto</dt><dd className={run.alarm ? "t-amber" : ""}>{`${run.alarm} su ${ALARM_MAX}`}</dd></div><div><dt>in tasca</dt><dd>{run.got.length}</dd></div></dl>
      <p className="rb-log" aria-live="polite">{log.length ? log.map((x, i) => <span key={i}>{EV[x]}</span>) : <span className="faint">{list.length ? "Quando la fila è pronta, premi Vai." : "Metti in fila i comandi: li eseguirà tutti, uno dopo l'altro."}</span>}</p>
      {says}
      <ol className="rb-queue" aria-label="La fila dei comandi">{Array.from({ length: run.slots }, (_, i) => { const c = list[i]; return <li key={i} className={i === step ? "on" : ""}>{c ? <button disabled={busy} aria-label={`Togli ${CMDS[c].label}`} onClick={() => (sfx.robot("tasto"), setList(list.filter((_, j) => j !== i)))}>{CMDS[c].sign}</button> : <span aria-hidden="true">·</span>}</li>; })}</ol>
      <div className="rb-pad">
        <div className="rb-cross">{(["sinistra", "avanti", "destra", "indietro"] as Cmd[]).map((c) => <button key={c} className={`btn k-${c}`} disabled={busy || list.length >= run.slots} title={CMDS[c].note} onClick={() => add(c)}><b aria-hidden="true">{CMDS[c].sign}</b><span>{CMDS[c].label}</span></button>)}</div>
        <div className="rb-more">{CMD_IDS.filter((c) => !["sinistra", "avanti", "destra", "indietro"].includes(c)).map((c) => <button key={c} className="btn" disabled={busy || list.length >= run.slots || (c === "salta" && !v.specs.jump)} title={CMDS[c].note} onClick={() => add(c)}><b aria-hidden="true">{CMDS[c].sign}</b><span>{CMDS[c].label}</span></button>)}</div>
        <div className="rb-go"><button className="btn primary" disabled={busy || !list.length} onClick={() => void start()}>Vai</button><button className="btn" disabled={busy || !list.length} onClick={() => setList([])}>Svuota</button></div>
      </div>
      <details className="rb-help"><summary>Che cosa sa fare</summary><dl>{CMD_IDS.map((c) => <div key={c}><dt>{CMDS[c].label}</dt><dd className="dim">{CMDS[c].note}</dd></div>)}</dl><p className="dim">Per uscire bisogna tornare sulla casella verde con qualcosa in tasca. Se si scarica, metà resta lì. Le griglie danno la scossa a intervalli: tre mosse sì, tre no.</p><p className="faint">Con la tastiera: frecce, P prende, S salta, A ascolta, F fischia, Invio parte.</p></details>
      {sure ? <span className="rg-pills"><span className="dim">Torna, ma lascia lì quello che ha trovato.</span><button className="btn danger" disabled={busy} onClick={() => void act("recall").then((r) => r && over(r, run))}>Sì, richiamalo</button><button className="btn" onClick={() => setSure(false)}>No</button></span> : <button className="btn small" disabled={busy} onClick={() => setSure(true)}>Richiamalo</button>}
    </>
  );
}
