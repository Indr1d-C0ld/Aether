// I quattro momenti in cui si gioca con le mani: la torcia, il pedinamento, l'appostamento, il confronto fra ritratti.
// Il tempo scorre qui; al server vanno solo i tasti premuti e quando, e lui rifà tutto da capo.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROOM_W, TORCH, type SceneView, type StreetSet } from "../../../shared/agency.ts";
import { HZ, STAKE, TAIL, canHide, nearCover, press, stakePlan, tailPlan, tailStart, tick, warned, windowAt, type Input, type Key, type StakeSpec, type TailSpec } from "../../../shared/agency-play.ts";
import { WEATHER, type Face, type Weather } from "../../../shared/crowd.ts";
import { ACT_NAME, drawLens, drawStake, STAKE_H, STAKE_W, winBox, WIN_H, WIN_W, type StakeView } from "../agency-stake.ts";
import { COVER_NAME, coverOf, drawTail, TAIL_H, TAIL_W } from "../agency-tail.ts";
import { drawTorch, TORCH_H } from "../agency-torch.ts";
import { sfx } from "../audio.ts";
import { ClueImg, isTyping, Stage } from "./AgencyBits.tsx";
import { FaceImg } from "./Crowd.tsx";
import { Bar } from "./PhoneBits.tsx";

const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** Un tasto che vale anche dalla tastiera. */
function useKeys(f: (k: string) => boolean) {
  const ref = useRef(f);
  ref.current = f;
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (!isTyping(e) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ref.current(e.key)) e.preventDefault(); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}

// ------------------------------------------------------------------ la torcia
export function TorchGame({ scene, what, art, onSpot, onEnd }: { scene: NonNullable<SceneView>; /** che cosa si cerca, quando si cerca una cosa sola */ what?: string; art?: string; onSpot: (i: number) => Promise<boolean | null>; onEnd: (out: boolean) => void }) {
  const q = useRef({ x: ROOM_W / 2, y: 108, tx: ROOM_W / 2, ty: 108, k: 1, tap: null as { x: number; y: number; ok: boolean; at: number } | null });
  const used = useRef(0);
  const over = useRef(false);
  const busy = useRef(false);
  const [left, setLeft] = useState(scene.secs);
  const got = scene.spots.filter((s) => s.got).length;
  const pick = useCallback(async (reach: number) => {
    if (busy.current || over.current) return;
    const { x, y } = q.current;
    const s = scene.spots.filter((p) => !p.got).map((p) => ({ p, d: Math.hypot(p.x - x, (p.y - 3 - y) * 1.1) })).sort((a, b) => a.d - b.d)[0];
    if (!s || s.d > reach) return sfx.agency("vuoto"), void (q.current.tap = { x, y, ok: false, at: performance.now() });
    busy.current = true;
    const good = await onSpot(s.p.i);
    busy.current = false;
    q.current.tap = { x: s.p.x, y: s.p.y, ok: good === true, at: performance.now() };
    sfx.agency(good ? "trovato" : "vuoto");
  }, [scene, onSpot]);
  useKeys((k) => {
    const c = q.current;
    const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] }[k];
    if (d) return (c.tx = Math.max(6, Math.min(ROOM_W - 6, c.tx + d[0]!))), (c.ty = Math.max(10, Math.min(TORCH_H - 6, c.ty + d[1]!))), true;
    if (k === "Enter" || k === " ") return void pick(TORCH.hit + 5), true;
    return false;
  });
  useEffect(() => { sfx.agency("pila"); }, []);
  return (
    <div className="ag-play">
      <Stage
        w={ROOM_W} h={TORCH_H} label={`Una stanza al buio. Cose trovate: ${got} su ${scene.spots.length}`} className="torch"
        draw={(g, t, dt) => {
          const c = q.current;
          used.current += dt / 1000;
          const r = Math.max(0, scene.secs - used.current);
          if (Math.ceil(r) !== left) setLeft(Math.ceil(r));
          c.k = r / scene.secs;
          c.x += (c.tx - c.x) * 0.34, (c.y += (c.ty - c.y) * 0.34);
          drawTorch(g, scene, c, t);
          if (!r && !over.current) (over.current = true), sfx.agency("pila"), onEnd(true);
        }}
        onMove={(x, y, touch) => { q.current.tx = x, (q.current.ty = touch ? y - 8 : y); }}
        onTap={(x, y, touch) => { q.current.x = q.current.tx = x, (q.current.y = q.current.ty = y), void pick(touch ? TORCH.hit + 7 : TORCH.hit); }}
      />
      <div className="ag-hud">
        <Bar label="Pila" v={left} max={scene.secs} tone={left < 15 ? "red" : "amber"} note={`${left} s`} />
        {what ? <span className="rf-row">{art ? <ClueImg id={art} /> : null}<span>{`Cerchi: ${what}`}</span></span> : <span className="dim">{scene.left !== null ? scene.left === 1 ? "La polvere dice che manca ancora una traccia." : `La polvere dice che mancano ancora ${scene.left} tracce.` : got === 1 ? `Hai guardato una cosa su ${scene.spots.length}. Non tutte contano.` : got ? `Hai guardato ${got} cose su ${scene.spots.length}. Non tutte contano.` : "Non tutto quello che trovi conta."}</span>}
        <span className="rf-row"><button className="btn primary" onClick={() => void pick(TORCH.hit + 7)}>Guarda qui</button><button className="btn" onClick={() => ((over.current = true), onEnd(false))}>Lascia la stanza</button></span>
      </div>
      <small className="faint">Porta la luce in giro e tocca quello che non dovrebbe stare lì. Da tastiera: frecce e Invio.</small>
    </div>
  );
}

// ------------------------------------------------------------------ il pedinamento
type TailMsg = { text: string; tone: string };
export function TailGame({ spec, street, face, name, trench, onEnd }: { spec: TailSpec; street: StreetSet; face: Face; name: string; trench: boolean; onEnd: (inputs: Input[]) => void }) {
  const plan = useMemo(() => tailPlan(spec), [spec]);
  const [on, setOn] = useState(false);
  const [, bump] = useState(0);
  const g0 = useRef({ st: tailStart(spec), prev: { me: 0 }, acc: 0, keys: [] as Input[], said: "", flash: null as { ok: boolean; at: number } | null, done: 0, step: 0 });
  const q = g0.current;
  const hit = useCallback((k: Key) => {
    if (!on || q.st.end) return;
    const n = q.st.notes.filter(Boolean).length;
    if (k === 3 && !canHide(spec, plan, q.st)) return sfx.agency("vuoto");
    if (k <= 2 && q.st.hid) { q.keys.push([q.st.t, 4]); press(spec, plan, q.st, 4); }
    if (k === 5 && q.st.busy) return;
    q.keys.push([q.st.t, k]);
    press(spec, plan, q.st, k);
    if (k === 5) { const ok = q.st.notes.filter(Boolean).length > n; q.flash = { ok, at: performance.now() }; sfx.agency(ok ? "nota" : "vuoto"); }
    if (k === 3 || k === 4) sfx.agency("copri");
    bump((x) => x + 1);
  }, [on, plan, q, spec]);
  useKeys((k) => {
    const st = q.st;
    if (k === "ArrowRight") return hit(Math.min(2, st.mode + 1) as Key), true;
    if (k === "ArrowLeft") return hit(Math.max(0, st.mode - 1) as Key), true;
    if (k === "ArrowDown") return hit(st.hid ? 4 : 3), true;
    if (k === " " || k === "Enter") return on ? (hit(5), true) : false;
    return false;
  });
  const { st } = q;
  const seg = plan.segs[plan.at[Math.min(plan.T, st.t)]!]!;
  const d = Math.round(plan.x[Math.min(plan.T, st.t)]! - st.me);
  const near = nearCover(plan, st.me);
  const cover = near ? COVER_NAME[coverOf(spec.seed, plan.covers.findIndex((c) => Math.abs(c - st.me) <= TAIL.cover))] : null;
  const msg: TailMsg = st.end === "visto" ? { text: "Ha capito chi sei.", tone: "red" } : st.end === "perso" ? { text: "Dietro l'angolo non c'è più nessuno.", tone: "red" } : st.end ? { text: "Una porta si chiude. Nessun sospetto.", tone: "green" }
    : seg.k === "volta" ? { text: st.hid ? "Si volta, e non ti vede." : "Si volta! Fermo, o al riparo.", tone: st.hid ? "green" : "red" } : warned(plan, st.t) ? { text: "Rallenta: sta per voltarsi.", tone: "amber" }
    : seg.k === "fa" ? (st.notes[seg.i] ? { text: "Annotato.", tone: "green" } : d < TAIL.read ? { text: "Sta facendo qualcosa: annota!", tone: "cyan" } : { text: "Sta facendo qualcosa, ma da qui non si vede: avvicinati.", tone: "amber" })
    : st.gone > 0 ? { text: "Stai perdendo contatto: allunga il passo.", tone: "red" } : d < TAIL.near ? { text: "Troppo vicino: sente i tuoi passi.", tone: "red" } : d > spec.lose - 34 ? { text: "Troppo lontano.", tone: "amber" } : { text: seg.k === "sta" ? "Una sosta." : "Cammina.", tone: "dim" };
  const last = useRef("");
  const cue = seg.k === "volta" ? "volta" : warned(plan, st.t) ? "bada" : seg.k === "fa" && !st.notes[seg.i] ? "gesto" : "";
  useEffect(() => { if (on && !st.end && cue && cue !== last.current) sfx.agency(cue as "volta"); last.current = cue; }, [cue, on, st.end]);
  return (
    <div className="ag-play">
      <Stage
        w={TAIL_W} h={TAIL_H} label={`Per strada, dietro a ${name}`} className="tail"
        draw={(g, t, dt) => {
          if (on && !st.end) {
            q.acc += dt;
            while (q.acc >= 1000 / HZ && !st.end) {
              q.acc -= 1000 / HZ;
              q.prev.me = st.me;
              tick(spec, plan, st);
              if (st.mode && !st.hid && (q.step += st.mode === 2 ? 2 : 1) >= 5) (q.step = 0), sfx.agency(st.mode === 2 ? "svelto" : "passo");
            }
            bump((x) => x + 1);
            if (st.end) (q.done = t), sfx.agency(st.end === "ok" ? "arrivo" : st.end);
          }
          drawTail(g, { street, spec, plan, st, frac: Math.min(1, q.acc / (1000 / HZ)), prev: q.prev, face, trench, flash: q.flash }, t);
          if (q.done && t - q.done > 1500) (q.done = 0), onEnd(q.keys);
        }}
      >
        {on ? null : (
          <div className="ag-brief">
            <b>{`${street.city}, ${WEATHER[street.weather as Weather]}`}</b>
            <p>Resta dietro senza farti notare. Quando si volta, fermo o al riparo. Quando fa qualcosa, annota.</p>
            <button className="btn primary" autoFocus onClick={() => (sfx.agency("passo"), setOn(true))}>Comincia</button>
          </div>
        )}
      </Stage>
      <p className={`ag-msg t-${msg.tone}`} aria-live="polite">{on ? msg.text : `Segui ${name}.`}</p>
      <div className="ag-hud">
        <Bar label="Sospetto" v={Math.round(st.sus)} max={TAIL.full} tone={st.sus > 66 ? "red" : st.sus > 33 ? "amber" : "green"} note={`${Math.round(st.sus)}%`} />
        <Bar label="Distanza" v={Math.min(d, spec.lose)} max={spec.lose} tone={d < TAIL.near || d > spec.lose - 34 ? "red" : d < TAIL.read ? "green" : "amber"} note={`${Math.round(d / 8)} m`} />
        <Bar label="Strada" v={Math.round((st.t / plan.T) * 100)} max={100} tone="cyan" note={clockOf((plan.T - st.t) / HZ)} />
      </div>
      <div className="ag-keys">
        <span className="ag-seg" role="group" aria-label="Il passo">
          {([["Fermo", 0], ["Passo", 1], ["Svelto", 2]] as const).map(([l, k]) => <button key={k} className={`btn ${st.mode === k && !st.hid ? "on" : ""}`} aria-pressed={st.mode === k && !st.hid} disabled={!on || Boolean(st.end)} onClick={() => hit(k)}>{l}</button>)}
        </span>
        <button className={`btn ${st.hid ? "on" : ""}`} aria-pressed={st.hid} disabled={!on || Boolean(st.end) || (!st.hid && !canHide(spec, plan, st))} onClick={() => hit(st.hid ? 4 : 3)}><span>{st.hid ? "Allo scoperto" : "Al riparo"}</span><small>{cover ?? (spec.paper ? "dietro il giornale" : "nessun riparo qui")}</small></button>
        <button className="btn primary" disabled={!on || Boolean(st.end)} onClick={() => hit(5)}><span>Annota</span><small>{`${st.notes.filter(Boolean).length} su ${st.notes.length}`}</small></button>
        <button className="btn" disabled={!on || Boolean(st.end)} onClick={() => onEnd(q.keys)}>Lascia perdere</button>
      </div>
      <small className="faint">Da tastiera: destra e sinistra per il passo, giù per il riparo, spazio per annotare.</small>
    </div>
  );
}

// ------------------------------------------------------------------ l'appostamento
const FLOOR = ["terzo piano", "secondo piano", "primo piano"];
const NTH = ["prima finestra da sinistra", "seconda finestra da sinistra", "seconda finestra da destra", "prima finestra da destra"];
export const windowName = (w: number) => { const { col, row } = windowAt(w); return `${FLOOR[row]}, ${NTH[col]}`; };
type Shot = { w: number; at: number; k: string | null; img: ImageData };
export function StakeGame({ spec, street, face, name, onEnd }: { spec: StakeSpec; street: StreetSet; face: Face; name: string; onEnd: (shots: [number, number][]) => void }) {
  const events = useMemo(() => stakePlan(spec), [spec]);
  const view: StakeView = useMemo(() => ({ street, seed: spec.seed, win: spec.win, face, events }), [street, spec, face, events]);
  const [on, setOn] = useState(false);
  const [pick, setPick] = useState(0);
  const [sec, setSec] = useState(0);
  const [shots, setShots] = useState<Shot[]>([]);
  const q = useRef({ s: 0, snap: -1e9, done: false });
  const eye = useRef<HTMLCanvasElement>(null);
  const finish = useCallback((l: Shot[]) => { if (q.current.done) return; q.current.done = true; window.setTimeout(() => onEnd(l.map((x) => [Math.round(x.at * 10) / 10, x.w])), 1100); }, [onEnd]);
  const shoot = () => {
    const g = eye.current?.getContext("2d");
    if (!on || q.current.done || shots.length >= spec.shots || !g) return;
    const at = q.current.s;
    q.current.snap = performance.now();
    sfx.agency("scatto");
    const ev = events.find((e) => e.w === pick && at >= e.a && at <= e.b);
    const l = [...shots, { w: pick, at, k: ev?.k ?? null, img: g.getImageData(0, 0, WIN_W, WIN_H) }];
    setShots(l);
    if (l.length >= spec.shots) finish(l);
  };
  useKeys((k) => {
    const { col, row } = windowAt(pick);
    const to = (c: number, r: number) => (setPick(((r + STAKE.rows) % STAKE.rows) * STAKE.cols + ((c + STAKE.cols) % STAKE.cols)), true);
    if (k === "ArrowLeft") return to(col - 1, row);
    if (k === "ArrowRight") return to(col + 1, row);
    if (k === "ArrowUp") return to(col, row - 1);
    if (k === "ArrowDown") return to(col, row + 1);
    if (k === " " || k === "Enter") return on ? (shoot(), true) : false;
    return false;
  });
  return (
    <div className="ag-play">
      <Stage
        w={STAKE_W} h={STAKE_H} label={`Un palazzo di notte. ${name} abita qui: ${windowName(spec.win)}`} className="stake"
        draw={(g, t, dt) => {
          const c = q.current;
          if (on && !c.done) {
            c.s += dt / 1000;
            if (Math.floor(c.s) !== sec) setSec(Math.floor(c.s));
            if (c.s >= STAKE.secs) finish(shots);
          }
          drawStake(g, view, { sec: c.s, pick, snap: c.snap }, t);
          const e = eye.current?.getContext("2d");
          if (e) drawLens(e, view, pick, c.s, t, c.snap);
        }}
      >
        {Array.from({ length: STAKE.cols * STAKE.rows }, (_, w) => { const b = winBox(w); return <button key={w} className={`ph-spot ${pick === w ? "on" : ""}`} aria-pressed={pick === w} aria-label={windowName(w)} title={windowName(w)} style={{ left: `${(b.x / STAKE_W) * 100}%`, top: `${(b.y / STAKE_H) * 100}%`, width: `${(b.w / STAKE_W) * 100}%`, height: `${(b.h / STAKE_H) * 100}%` }} onClick={() => (sfx.agency("tic"), setPick(w))} />; })}
        {on ? null : (
          <div className="ag-brief">
            <b>{`${name}: ${windowName(spec.win)}`}</b>
            <p>{`Hai ${spec.shots} scatti e una sera. Fotografa solo quello che nessuno farebbe davanti a tutti.`}</p>
            <button className="btn primary" autoFocus onClick={() => (sfx.agency("pila"), setOn(true))}>Spegni i fari</button>
          </div>
        )}
      </Stage>
      <div className="ag-stake">
        <div className="ag-lens"><canvas ref={eye} width={WIN_W} height={WIN_H} role="img" aria-label={`Nell'obiettivo: ${windowName(pick)}`} /></div>
        <div className="ag-side">
          <b className="cap">{windowName(pick)}</b>
          <span className="dim">{`${name}: ${windowName(spec.win)}`}</span>
          <Bar label="La sera" v={Math.max(0, STAKE.secs - sec)} max={STAKE.secs} tone="cyan" note={clockOf(Math.max(0, STAKE.secs - sec))} />
          <span className="rf-row"><button className="btn primary" disabled={!on || q.current.done || shots.length >= spec.shots} onClick={shoot}><span>Scatta</span><small>{spec.shots - shots.length === 1 ? "ne resta uno" : `ne restano ${spec.shots - shots.length}`}</small></button><button className="btn" disabled={!on || q.current.done} onClick={() => finish(shots)}>Metti in moto</button></span>
        </div>
        <div className="ag-shots">{shots.map((s, i) => <Snap key={i} s={s} />)}</div>
      </div>
      <small className="faint">Tocca una finestra per guardarci dentro. Da tastiera: frecce e spazio.</small>
    </div>
  );
}
function Snap({ s }: { s: Shot }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => void ref.current?.getContext("2d")?.putImageData(s.img, 0, 0), [s]);
  return <figure><canvas ref={ref} width={WIN_W} height={WIN_H} aria-hidden="true" /><figcaption><small>{s.k ? ACT_NAME[s.k] : "nessuno"}</small></figcaption></figure>;
}

// ------------------------------------------------------------------ i cinque ritratti
export function LineUp({ traits, faces, onPick }: { traits: string[]; faces: { id: string; face: Face }[]; onPick: (id: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <div className="ag-play">
      <div className="ag-traits"><span className="label">Descrizione</span>{traits.map((t) => <span key={t} className="chip amber">{t}</span>)}</div>
      <div className="ag-faces">{faces.map((f, i) => <button key={f.id} className={sel === f.id ? "on" : ""} aria-pressed={sel === f.id} aria-label={`Ritratto ${i + 1}`} onClick={() => (sfx.click(), setSel(f.id))}><FaceImg face={f.face} size={128} /><b>{i + 1}</b></button>)}</div>
      <span className="rf-row"><button className="btn primary" disabled={!sel} onClick={() => sel && onPick(sel)}>È questa persona</button></span>
    </div>
  );
}
