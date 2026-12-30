// La Lega della latta: la classifica della settimana e il ring, tre mosse per volta, scelte alla cieca.
import { useEffect, useRef, useState } from "react";
import { BOUTS_DAY, complete, HAND, MOVES, MOVE_IDS, ROUNDS, shapeOf, STYLES, type Blow, type Bout, type Move, type Rival, type RobReply, type RingSeen } from "../../../shared/robot.ts";
import { sfx } from "../audio.ts";
import { drawMove, MO_H, MO_W } from "../robot-moves.ts";
import { drawRing, RI_H, RI_W, type RingView } from "../robot-ring.ts";
import { Bars, Bust, PieceCard, type P } from "./RobotBits.tsx";
import { FaceImg, Tiny, Until } from "./Bits.tsx";
import { glide } from "../hooks.ts";

const SAY: Record<string, string> = { studio: "Si studiano.", spinto: "Una spinta, e un'asse di meno.", travolto: "Travolto dalla rincorsa!", vuoto: "Spinge il vuoto, e barcolla.", agganciato: "Agganciato: perde l'equilibrio.", sfondata: "La parata non basta: sfondata.", parata: "Parata piena.", muso: "Muso contro muso, nessuno cede.", forza: "Spingono tutti e due: vince chi è più forte.", braccio: "Braccio contro braccio." };
const HOW = { ring: "fuori dalla pedana", terra: "a terra", punti: "ai punti" };
const seedOf = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
const Mv = ({ m, k = 1 }: { m: Move; k?: number }) => <Tiny w={MO_W} h={MO_H} k={k} paint={drawMove} id={m} />;

export function League(p: P) {
  const { v, act, says, go, off } = p, [pick, setPick] = useState<string | null>(null), r = v.league.find((x) => x.id === pick);
  if (v.ring) return <Ring {...p} ring={v.ring} />;
  if (!v.open) return <><p className="dim">Il sabato, in una palestra, gente per bene mette sul ring tostapani con le braccia. Per iscriversi serve un robot acceso.</p><button className="btn primary" onClick={() => go("banco")}>Al banco</button></>;
  const can = complete(v.body) && !v.out && !v.run && v.bouts > 0 && v.charge >= 14, rows = [...v.league.map((x) => ({ id: x.id, name: x.name, owner: x.owner, pts: x.pts, x: x as Rival | null })), { id: "io", name: v.name, owner: v.handle, pts: v.pts, x: null }].sort((a, b) => b.pts - a.pts || (a.id === "io" ? -1 : 1));
  return (
    <>
      {says}
      <dl className="rg-tiles"><div><dt>posizione</dt><dd>{`${v.rank}ª`}</dd><small className="faint">{v.pts === 1 ? "un punto" : `${v.pts} punti`}</small></div><div><dt>incontri di oggi</dt><dd>{`${v.bouts} su ${BOUTS_DAY}`}</dd></div><div><dt>la settimana finisce fra</dt><dd><Until at={v.week.until} off={off} /></dd>{v.week.last ? <small className="faint">{`la scorsa: ${v.week.last}ª`}</small> : null}</div></dl>
      {r ? <section className="rg-sheet rb-rival"><Bust s={shapeOf(r.body, "sereno")} k={1.5} label={r.name} /><div><span className="spread"><b>{r.name}</b>{r.beaten ? <small className="t-green">già battuto</small> : null}</span><span className="rb-owner">{r.face ? <FaceImg face={r.face} /> : null}<small className="dim">{r.real ? `il robot di ${r.owner}` : `${r.owner}, ${r.city}`}</small></span><p><b className="t-cyan">{STYLES[r.style].label}</b> <span className="dim">{STYLES[r.style].note}</span></p><Bars s={r.specs} was={undefined} /><button className="btn primary ob-big" disabled={!can} onClick={() => void act("fight", { id: r.id }).then((x) => x && (sfx.robot("gong"), document.querySelector(".main")?.scrollTo(0, 0)))}>Sul ring</button>{can ? null : <small className="t-amber">{v.out || v.run ? "Adesso è fuori." : !v.bouts ? "Per oggi il ring è chiuso." : !complete(v.body) ? "Gli manca un pezzo." : "È scarico: dagli il tempo di riprendersi."}</small>}</div></section> : <p className="dim">Tre punti a chi batti per la prima volta, uno alle rivincite. Tocca un avversario per guardarlo bene.</p>}
      <ol className="rb-league">{rows.map((x, i) => <li key={x.id} className={x.id === "io" ? "me" : ""}><button disabled={!x.x} aria-pressed={pick === x.id} className={pick === x.id ? "on" : ""} onClick={() => (sfx.robot("tasto"), setPick(x.id), document.querySelector(".main")?.scrollTo({ top: 0, behavior: glide() }))}><b className={i < 3 ? "t-amber" : "faint"}>{i + 1}</b><Bust s={x.x ? shapeOf(x.x.body, "sereno") : shapeOf(v.body, v.mood)} k={0.5} /><span><b>{x.name}</b><small className="dim">{x.owner}</small></span>{x.x?.real ? <small className="chip violet">vero</small> : null}{x.x?.beaten ? <small className="t-green">battuto</small> : null}<b>{x.pts}</b></button></li>)}</ol>
    </>
  );
}
type Play = { blows: Blow[]; t0: number; from: Bout; heard: number };
const PHASE = 1150;
function Ring({ v, act, says, ring, ctx: _c }: P & { ring: RingSeen }) {
  const [hand, setHand] = useState<Move[]>([]), [busy, setBusy] = useState(false), [now, setNow] = useState<{ i: number; blows: Blow[] } | null>(null), [end, setEnd] = useState<RobReply | null>(null), [quit, setQuit] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null), play = useRef<Play | null>(null), still = useRef<Bout>(ring.bout), done = useRef<(() => void) | null>(null), a = useRef(shapeOf(v.body, "sereno")), b = shapeOf(ring.rival.body, "sereno"), bb = useRef(b);
  a.current = shapeOf(v.body, "sereno"), bb.current = b;
  if (!busy) still.current = ring.bout;
  const seed = seedOf(ring.rival.id + ring.rival.name);
  useEffect(() => {
    const g = ref.current?.getContext("2d"); if (!g) return; let raf = 0, last = -1e9, rest = 50;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop); if (document.hidden || t - last < (play.current ? 33 : rest)) return; last = t; const z0 = performance.now(), q = play.current, B = still.current, over = !q && B.end;
      const w: RingView = { a: a.current, b: bb.current, pa: Math.max(-1, Math.min(9, B.a.pos)), pb: Math.max(-1, Math.min(9, B.b.pos)), la: 0, lb: 0, armsA: 0, armsB: 0, hit: null, down: over && B.how === "terra" ? (B.end === "a" ? "b" : B.end === "b" ? "a" : null) : null, out: over && B.how === "ring" ? (B.end === "a" ? "b" : B.end === "b" ? "a" : null) : null, cheer: over ? 0.9 : 0.12, seed };
      if (q) {
        if (!q.t0) q.t0 = t + 500; const z = (t - q.t0) / PHASE, i = Math.max(0, Math.min(q.blows.length - 1, Math.floor(z))), k = Math.max(0, Math.min(1, z - i)), f = q.blows[i]!, pr = i ? q.blows[i - 1]! : { A: q.from.a, B: q.from.b };
        if (z >= 0 && q.heard < i) q.heard = i, setNow({ i, blows: q.blows });
        const hitAt = 0.42, w1 = k < hitAt ? k / hitAt : Math.max(0, 1 - (k - hitAt) / 0.3), after = Math.max(0, Math.min(1, (k - hitAt) / 0.3));
        if (k >= hitAt && q.heard === i) q.heard = i + 0.5, sfx.robot(f.win ? (f.say === "vuoto" ? "vuoto" : "colpo") : "muro", i);
        const lean = (m: Move, won: boolean) => (m === "spinta" ? 1 : m === "aggancio" ? 0.7 : m === "finta" ? -0.6 : m === "carica" ? -0.9 : m === "parata" ? -0.2 : -0.3) * w1 + (won ? 0 : 0), arms = (m: Move) => (m === "parata" ? 1 : m === "aggancio" || m === "spinta" ? 0.75 : m === "respiro" ? 0.2 : 0.35) * w1;
        Object.assign(w, { pa: pr.A.pos + (f.A.pos - pr.A.pos) * after, pb: pr.B.pos + (f.B.pos - pr.B.pos) * after, la: lean(f.a, f.win === "a") - (f.win === "b" ? after * (1 - after) * 3 : 0), lb: lean(f.b, f.win === "b") - (f.win === "a" ? after * (1 - after) * 3 : 0), armsA: arms(f.a), armsB: arms(f.b), hit: k > hitAt && k < hitAt + 0.2 && f.say !== "studio" ? (f.win === "a" ? "b" : f.win === "b" ? "a" : "tutti") : null, cheer: 0.25 + (f.win ? after * 0.7 : 0) });
        w.pa = Math.max(-1, Math.min(9, w.pa)), w.pb = Math.max(-1, Math.min(9, w.pb));
        if (z >= q.blows.length) (play.current = null), done.current?.();
      }
      drawRing(g, w, t); rest = Math.max(50, Math.min(400, (performance.now() - z0) * 2.4));
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [seed]);
  const send = async () => {
    if (busy || hand.length < HAND) return; const from = structuredClone(ring.bout); setBusy(true), (still.current = from); const r = await act("hand", { hand });
    if (!r?.blows?.length) return setBusy(false);
    done.current = () => { still.current = r.view.ring?.bout ?? from, setBusy(false), setNow(null), setHand([]); if (r.end) sfx.robot("gong"), window.setTimeout(() => sfx.robot(r.end === "a" ? "vinto" : "perso"), 500), setEnd(r); };
    play.current = { blows: r.blows, t0: 0, from, heard: -1 };
  };
  const B = busy ? still.current : ring.bout, S = now ? { a: now.blows[now.i]!.A, b: now.blows[now.i]!.B } : B, fin = !busy && ring.bout.end;
  const Bal = ({ s, n }: { s: Bout["a"]; n: string }) => <div className="rb-bal"><span><b>{n}</b>{s.wind ? <small className="t-amber">in rincorsa</small> : null}</span><span className="rb-bar" role="img" aria-label={`Equilibrio ${s.bal} su ${s.max}`}>{Array.from({ length: s.max }, (_, i) => <i key={i} style={i < s.bal ? { background: s.bal <= 3 ? "#ff5a4a" : s.bal <= 6 ? "#ffd23d" : "#5aff9a" } : undefined} />)}</span></div>;
  return (
    <>
      <span className="spread"><span>{ring.rival.real ? `Contro il robot di ${ring.rival.owner}` : `Contro il robot di ${ring.rival.owner}, ${ring.rival.city}`}</span><small className="faint">{`ripresa ${Math.min(ROUNDS, B.round + (busy || fin ? (fin ? 0 : 1) : 1))} di ${ROUNDS}`}</small></span>
      <div className="rb-ring"><canvas ref={ref} width={RI_W} height={RI_H} role="img" aria-label="La pedana con i due robot" /></div>
      <div className="rb-bals"><Bal s={S.a} n={v.name} /><Bal s={S.b} n={ring.rival.name} /></div>
      {fin ? (
        <section className="rg-sheet rb-back" aria-live="polite"><b className={ring.bout.end === "a" ? "t-green" : ring.bout.end === "b" ? "t-red" : "t-amber"}>{ring.bout.end === "a" ? "Vinto" : ring.bout.end === "b" ? "Perso" : "Pari"}</b><small className="dim">{HOW[ring.bout.how ?? "punti"]}</small>{end ? <><p>{end.says}</p><ul className="rb-gains">{end.gains.map((g, i) => <li key={i} className="chip">{g}</li>)}</ul>{end.piece ? <PieceCard p={end.piece} /> : null}</> : null}<button className="btn primary ob-big" onClick={() => void act("leave")}>Giù dal ring</button></section>
      ) : now ? (
        <div className="rb-clash" aria-live="polite"><span><Mv m={now.blows[now.i]!.a} k={2} /><small>{MOVES[now.blows[now.i]!.a].label}</small></span><p>{SAY[now.blows[now.i]!.say]}</p><span><Mv m={now.blows[now.i]!.b} k={2} /><small>{MOVES[now.blows[now.i]!.b].label}</small></span></div>
      ) : (
        <>
          {says}
          <div className="rb-hands"><div><small className="faint">le tue tre mosse</small><ol>{Array.from({ length: HAND }, (_, i) => <li key={i}>{hand[i] ? <button disabled={busy} aria-label={`Togli ${MOVES[hand[i]!].label}`} onClick={() => setHand(hand.filter((_, j) => j !== i))}><Mv m={hand[i]!} /></button> : <span aria-hidden="true">{i + 1}</span>}</li>)}</ol></div><div><small className="faint">le sue, per quel che si capisce</small><ol>{ring.tells.map((m, i) => <li key={i}>{m ? <Mv m={m} /> : <span aria-label="non si capisce">?</span>}</li>)}</ol></div></div>
          <ul className="rb-moves">{MOVE_IDS.map((m) => <li key={m}><button disabled={busy || hand.length >= HAND} onClick={() => (sfx.robot("tasto"), setHand([...hand, m]))}><Mv m={m} /><span><b>{MOVES[m].label}</b><small className="dim">{MOVES[m].note}</small><small className="faint">{MOVES[m].beats}</small></span></button></li>)}</ul>
          <button className="btn primary ob-big" disabled={busy || hand.length < HAND} onClick={() => void send()}>{busy ? "Eccoli" : "Gong!"}</button>
          <p className="dim"><b className="t-cyan">{STYLES[ring.rival.style].label}</b> <span>{STYLES[ring.rival.style].note}</span></p>
          {ring.bout.log.length ? <ol className="rb-past" aria-label="Le mosse già viste">{ring.bout.log.slice(-9).map((x, i) => <li key={i} className={x.win === "a" ? "w" : x.win === "b" ? "l" : ""}><Mv m={x.a} k={0.5} /><Mv m={x.b} k={0.5} /></li>)}</ol> : null}
          {quit ? <span className="rg-pills"><button className="btn danger" onClick={() => void act("leave")}>Sì, getta la spugna</button><button className="btn" onClick={() => setQuit(false)}>No</button></span> : <button className="btn small" disabled={busy} onClick={() => setQuit(true)}>Getta la spugna</button>}
        </>
      )}
    </>
  );
}
