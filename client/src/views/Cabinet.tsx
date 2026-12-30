// Un cabinato della sala giochi: la dimostrazione, i comandi, la partita, il punteggio contato dal server.
import { useEffect, useRef, useState } from "react";
import { A, CAB_H, CAB_W, D, L, R, Tape, TPS, U, cabById, start, step, type CabId } from "../../../shared/arcade.ts";
import { bot } from "../../../shared/arcade-bots.ts";
import type { CabRow, PlayEnd, ScoreRow } from "../../../shared/shops.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { drawCab, fxStep, newFx } from "../arcade-art.ts";
import { ensureAudio, sfx } from "../audio.ts";
import { net } from "../net.ts";
import { Handle } from "../components/Handle.tsx";
import { RAW } from "../i18n.ts";
import { openPerson } from "../doors.ts";
import { FaceImg } from "./Bits.tsx";

const PLAY_COST = 10;
const KEYMAP: Record<string, number> = { ArrowLeft: L, a: L, A: L, ArrowRight: R, d: R, D: R, ArrowUp: U, w: U, W: U, ArrowDown: D, s: D, S: D, " ": A, Enter: A, z: A, Z: A, x: A, X: A, Control: A };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = () => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 700;
const MEDALS = [["bronzo", "#c8783c"], ["argento", "#c8d0e0"], ["oro", "#ffd23d"]] as const;

/** Quanto ingrandire lo schermo: pixel interi, o mezzi dove lo schermo è fitto. */
function useScale(el: React.RefObject<HTMLDivElement | null>, spare: number) {
  const [k, setK] = useState(2);
  useEffect(() => {
    const fit = () => {
      const w = el.current?.clientWidth ?? 320;
      const h = window.innerHeight - spare;
      const q = window.devicePixelRatio >= 2 ? 2 : 1;
      setK(Math.max(1, Math.min(4, Math.floor(Math.min(w / CAB_W, h / CAB_H) * q) / q)));
    };
    fit();
    const o = new ResizeObserver(fit);
    if (el.current) o.observe(el.current);
    window.addEventListener("resize", fit);
    return () => (o.disconnect(), window.removeEventListener("resize", fit));
  }, [el, spare]);
  return k;
}
const Screen = ({ canvas, k, label }: { canvas: React.RefObject<HTMLCanvasElement | null>; k: number; label: string }) => (
  <div className="cab-screen" style={{ width: CAB_W * k, height: CAB_H * k }}>
    <canvas ref={canvas} width={CAB_W} height={CAB_H} style={{ width: CAB_W * k, height: CAB_H * k }} role="img" aria-label={label} />
  </div>
);

/** La dimostrazione: gioca un automa, una partita dopo l'altra. */
export function useDemo(canvas: React.RefObject<HTMLCanvasElement | null>, id: CabId, on: boolean, fps = 30) {
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !on) return;
    const still = calm();
    let raf = 0;
    let last = 0;
    let n = 1;
    let s = start(id, n);
    let f = newFx();
    let p = bot(id, 0.75, n);
    // si parte già a partita avviata: uno schermo vuoto non invita nessuno
    for (let i = 0; i < 420 && !s.over; i += 1) step(id, s, p(s)), fxStep(id, s, f);
    f.shake = f.flash = 0;
    const loop = (t: number) => {
      if (!still) raf = requestAnimationFrame(loop);
      if (t - last < 1000 / fps - 2) return;
      const q = last ? Math.min(6, Math.round(((t - last) * TPS) / 1000)) : 1;
      last = t;
      for (let i = 0; i < q; i += 1) {
        if (s.over || s.t > 60 * TPS) (n += 1), (s = start(id, n)), (f = newFx()), (p = bot(id, 0.75, n));
        step(id, s, p(s)), fxStep(id, s, f);
      }
      drawCab(g, id, s, f, (s.t * 1000) / TPS, still, true);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [canvas, id, on, fps]);
}

/** Il cabinato in piccolo, nella lista della sala. */
export function CabCard({ c, onClick, disabled }: { c: CabRow; onClick: () => void; disabled: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const def = cabById.get(c.id)!;
  useDemo(canvas, c.id, true, 15);
  return (
    <button className="cab-card" style={{ ["--c" as string]: def.c }} onClick={onClick} disabled={disabled}>
      <canvas ref={canvas} width={CAB_W} height={CAB_H} aria-hidden="true" />
      <span className="cab-card-text">
        <b data-raw>{def.name}</b>
        <Medal n={c.medal} />
        <span className="dim">{c.mine ? `questa settimana sei al posto ${c.mine}` : "questa settimana: ancora niente"}</span>
        {c.board[0] ? <span className="faint">{`da battere: ${c.board[0].score}`}</span> : null}
      </span>
    </button>
  );
}
const Medal = ({ n }: { n: number }) =>
  n ? (
    <span className="cab-medal" style={{ color: MEDALS[n - 1]![1] }}>
      <i style={{ background: MEDALS[n - 1]![1] }} />
      {`medaglia di ${MEDALS[n - 1]![0]}`}
    </span>
  ) : (
    <span className="cab-medal faint">nessuna medaglia</span>
  );

/** mine: il tuo posto vero, quando l'elenco è accorciato e la tua riga sta in fondo. */
function Board({ rows, title, mine }: { rows: ScoreRow[]; title: string; mine?: number }) {
  return (
    <div className="cab-board">
      <span className="label">{title}</span>
      <ol>
        {rows.map((r, i) => (
          <li key={`${r.who}${i}`} className={r.me ? "me" : ""}>
            <span className="cab-pos">{(r.me && mine) || i + 1}</span>
            {r.pid ? (
              <button className="linklike" onClick={() => openPerson(r.pid!)}>
                <Handle>{r.who}</Handle>
              </button>
            ) : r.me ? (
              <span>tu</span>
            ) : (
              <span {...RAW}>{r.who}</span>
            )}
            <b>{r.score}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** I comandi a tocco: si può scivolare da una direzione all'altra senza staccare il dito. */
function Pads({ kind, brake, press }: { kind: "cross" | "sides" | "one"; brake: boolean; press: (slot: "dir" | "fire" | "brake", m: number) => void }) {
  const [lit, setLit] = useState(0);
  const set = (slot: "dir" | "fire" | "brake", m: number, all: number) => (press(slot, m), setLit((x) => (x & ~all) | m));
  const dir = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const m = kind === "sides" ? (x < 0 ? L : R) : Math.max(Math.abs(x), Math.abs(y)) < 0.1 ? 0 : Math.abs(x) > Math.abs(y) ? (x < 0 ? L : R) : y < 0 ? U : D;
    set("dir", m, 15);
  };
  const hold = (slot: "fire" | "brake", m: number) => ({
    onPointerDown: (e: React.PointerEvent) => (e.preventDefault(), (e.target as Element).setPointerCapture(e.pointerId), set(slot, m, m)),
    onPointerUp: () => set(slot, 0, m),
    onPointerCancel: () => set(slot, 0, m),
    onLostPointerCapture: () => set(slot, 0, m),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const on = (m: number) => (lit & m ? "on" : "");
  return (
    <div className={`cab-pads ${kind}`}>
      {kind !== "one" ? (
        <div
          className={`cab-dir ${kind}`}
          role="group"
          aria-label="Direzioni"
          onPointerDown={(e) => (e.preventDefault(), e.currentTarget.setPointerCapture(e.pointerId), dir(e))}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && dir(e)}
          onPointerUp={() => set("dir", 0, 15)}
          onPointerCancel={() => set("dir", 0, 15)}
          onLostPointerCapture={() => set("dir", 0, 15)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {kind === "cross" ? <i className={`u ${on(U)}`}>▲</i> : null}
          <i className={`l ${on(L)}`}>◀</i>
          <i className={`r ${on(R)}`}>▶</i>
          {kind === "cross" ? <i className={`d ${on(D)}`}>▼</i> : null}
        </div>
      ) : null}
      {brake ? (
        <button className={`cab-btn brake ${on(D)}`} {...hold("brake", D)}>
          Freno
        </button>
      ) : null}
      {kind !== "cross" ? (
        <button className={`cab-btn fire ${on(A)}`} {...hold("fire", A)} aria-label="Bottone">
          {brake ? "Turbo" : "A"}
        </button>
      ) : null}
    </div>
  );
}

type Run = { id: string; seed: number };
/** La partita vera e propria. Alla fine consegna la registrazione. */
function Game({ cab, run, onEnd, onQuit }: { cab: CabId; run: Run; onEnd: (r: { tape: string; steps: number; score: number }) => void; onQuit: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const def = cabById.get(cab)!;
  const pads = touch();
  const k = useScale(wrap, pads ? 330 : 190);
  const mask = useRef({ key: 0, dir: 0, fire: 0, brake: 0, tap: 0 });
  const [pause, setPause] = useState(false);
  const stop = useRef(false);
  stop.current = pause;
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    const m = mask.current;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "p" || e.key === "P") return e.preventDefault(), e.stopImmediatePropagation(), setPause((x) => !x);
      const b = KEYMAP[e.key];
      if (!b || stop.current) return;
      e.preventDefault();
      if (!e.repeat) (m.key |= b), (m.tap |= b);
    };
    const up = (e: KeyboardEvent) => void (m.key &= ~(KEYMAP[e.key] ?? 0));
    const away = () => (m.key = 0, document.hidden && setPause(true));
    const blur = () => ((m.key = 0), setPause(true));
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", away);
    return () => (window.removeEventListener("keydown", down, true), window.removeEventListener("keyup", up, true), window.removeEventListener("blur", blur), document.removeEventListener("visibilitychange", away));
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    ensureAudio();
    const still = calm();
    const s = start(cab, run.seed);
    const f = newFx();
    const tape = new Tape();
    let raf = 0;
    let last = 0;
    let debt = 0;
    let tail = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(100, t - last) : 0;
      last = t;
      if (stop.current) return;
      debt += (dt * TPS) / 1000;
      while (debt >= 1) {
        debt -= 1;
        if (s.over) {
          // la partita è finita, le scintille ancora no
          s.ev = 0;
          fxStep(cab, s, f);
          if ((tail += 1) === 70) {
            cancelAnimationFrame(raf);
            end.current({ tape: tape.toString(), steps: s.t, score: s.score });
          }
          continue;
        }
        const m = mask.current;
        // un tocco brevissimo, fra un passo e l'altro, conta lo stesso
        const now = m.key | m.dir | m.fire | m.brake | m.tap;
        m.tap = 0;
        tape.put(s.t, now);
        step(cab, s, now);
        fxStep(cab, s, f);
        if (s.ev) sfx.cab(cab, s.ev, s.score);
      }
      drawCab(g, cab, s, f, (s.t * 1000) / TPS + tail * 16, still);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cab, run]);
  return (
    <div className="cab-game" ref={wrap}>
      <div className="cab-stage">
        <Screen canvas={canvas} k={k} label={def.name} />
        {pause ? (
          <div className="cab-pause">
            <b>In pausa</b>
            <button className="btn primary" onClick={() => setPause(false)} autoFocus>
              Riprendi
            </button>
            <button className="btn" onClick={onQuit}>
              Lascia la partita
            </button>
          </div>
        ) : null}
      </div>
      {pads ? <Pads kind={def.pad} brake={cab === "nightline"} press={(slot, m) => ((mask.current[slot] = m), (mask.current.tap |= m))} /> : <p className="faint cab-keys">{def.keys} Esc per la pausa.</p>}
      {pads ? (
        <button className="btn small cab-stop" onClick={() => setPause(true)}>
          Pausa
        </button>
      ) : null}
    </div>
  );
}

/** Tutto quello che succede davanti a un cabinato. */
export function CabPanel({ c, city, credits, trip, onRow, onBack }: { c: CabRow; city: string; credits: number; trip: number; onRow: (r: CabRow) => void; onBack: () => void }) {
  const def = cabById.get(c.id)!;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [end, setEnd] = useState<PlayEnd | null>(null);
  const [wait, setWait] = useState(false);
  const [lost, setLost] = useState<string | null>(null);
  const k = useScale(wrap, 330);
  useDemo(canvas, c.id, !run);
  const play = async () => {
    setWait(true);
    const r = await net.do("shop", { cmd: "play", city, kind: "giochi", cab: c.id });
    setWait(false);
    if (!r.ok) return;
    sfx.coin();
    setEnd(null);
    setLost(null);
    setRun(r.data as Run);
  };
  const done = async (q: { tape: string; steps: number; score: number }) => {
    const id = run!.id;
    setRun(null);
    setWait(true);
    // un messaggio ha un peso massimo: le partite lunghe si mandano a pezzi
    let i = 0;
    let r = { ok: true, error: undefined as string | undefined, data: undefined as unknown };
    for (; q.tape.length - i > 8000 && r.ok; i += 8000) r = (await net.do("shop", { cmd: "tape", id, tape: q.tape.slice(i, i + 8000) }, true)) as typeof r;
    if (r.ok) r = (await net.do("shop", { cmd: "score", id, tape: q.tape.slice(i), steps: q.steps }, true)) as typeof r;
    setWait(false);
    if (!r.ok) return setLost(r.error ?? "la partita non è arrivata");
    const d = r.data as PlayEnd;
    setEnd(d);
    onRow(d.cab);
    d.rank === 1 || d.record ? sfx.ok() : sfx.click();
  };
  if (run) return <Game cab={c.id} run={run} onEnd={(q) => void done(q)} onQuit={() => setRun(null)} />;
  const poor = credits < PLAY_COST + trip;
  return (
    <div className="cab-panel" ref={wrap} style={{ ["--c" as string]: def.c }}>
      <div className="cab-top">
        <Screen canvas={canvas} k={k} label={def.name} />
        <div className="cab-side">
          {end ? (
            <div className="cab-end">
              <span className="label">{end.record ? "Il tuo record" : "Partita finita"}</span>
              <b className="cab-score">{end.score}</b>
              <Medal n={end.medal} />
              <span>{!end.rank ? "Questa volta resti fuori dalla classifica." : end.rank === 1 ? "Primo posto, in questa sala." : `Posto ${end.rank} su ${end.of} in questa sala.`}</span>
              {end.news.map((x) => (
                <span key={x} className="t-amber cap">{x}</span>
              ))}
            </div>
          ) : (
            <>
              <p className="cab-how">{def.how}</p>
              <p className="faint cab-how">{def.keys}</p>
            </>
          )}
          {lost ? <p className="t-red cab-how cap">{lost}</p> : null}
          <button className="btn primary cab-go" onClick={() => void play()} disabled={wait || poor}>
            {wait ? "Un attimo…" : end ? `Ancora una · ${fmtCr(PLAY_COST)}` : `Gioca · ${fmtCr(PLAY_COST + trip)}`}
          </button>
          {poor ? <span className="faint">Ti servono {fmtCr(PLAY_COST + trip)}.</span> : null}
          <button className="btn small" onClick={onBack}>
            Torna in sala
          </button>
        </div>
      </div>
      <div className="cab-pars">
        {MEDALS.map(([n, col], i) => (
          <span key={n} style={{ color: c.medal > i ? col : undefined }} className={c.medal > i ? "" : "faint"}>
            <i style={{ background: col }} /> <span>{n}</span> <b>{def.par[i]}</b>
          </span>
        ))}
        {c.best ? <span>{`il tuo record: ${c.best}`}</span> : null}
      </div>
      <div className="cab-boards">
        <Board rows={c.board} mine={c.mine} title="In questa sala, questa settimana" />
        <Board rows={c.world} title="Di sempre, nel mondo" />
      </div>
    </div>
  );
}
