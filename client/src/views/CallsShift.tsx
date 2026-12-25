// Il turno alle spine: sei spie, dodici destinazioni, sessanta secondi. Si tocca la spia, si legge, si infila il cavo.
// Al server vanno solo i collegamenti, e il voto lo rifà lui.
import { useCallback, useEffect, useRef, useState } from "react";
import { DESKS, DESK_IDS, SLOTS, judgeShift, litOf, shiftWord, type CallsView, type DeskId, type ShiftInput, type ShiftResult, type ShiftSpec } from "../../../shared/calls.ts";
import { sfx } from "../audio.ts";
import { drawShift, SHIFT_H, SHIFT_W, slotAt, type ShiftFx } from "../calls-art.ts";
import { isTyping, Stage } from "./AgencyBits.tsx";
import { DeskImg } from "./CallsBits.tsx";
import { Bar } from "./PhoneBits.tsx";

const KEYS = "qwertyasdfgh";
export function ShiftGame({ s, onEnd, onQuit }: { s: NonNullable<CallsView["shift"]>; onEnd: (i: ShiftInput) => void; onQuit: () => void }) {
  const { spec } = s;
  const [on, setOn] = useState(false);
  const [, bump] = useState(0);
  const q = useRef({ t: 0, input: [] as ShiftInput, marks: spec.calls.map(() => 0 as number), sel: null as number | null, fx: [] as ShiftFx, seen: new Set<number>(), gone: new Set<number>(), ok: 0, run: 0, done: false }).current;
  const box = useRef<HTMLDivElement>(null);
  const pick = useCallback((slot: number) => { if (on && litOf(spec, q.marks, q.t, slot) >= 0) (q.sel = slot), sfx.calls("tasto"), bump((x) => x + 1); }, [on, q, spec]);
  const plug = useCallback((to: DeskId) => {
    if (!on || q.done || q.sel === null || q.input.length >= 78) return;
    const slot = q.sel;
    const i = litOf(spec, q.marks, q.t, slot);
    if (i < 0) return void (q.sel = null);
    q.input.push([q.t, slot, to]);
    const ok = spec.calls[i]!.to === to;
    q.marks[i] = ok ? 2 : 1;
    q.fx = [...q.fx.filter((f) => q.t - f.t < 2.4), { t: q.t, slot, to, ok }];
    if (ok) (q.ok += 1), (q.run += 1), sfx.calls("spina"); else (q.run = 0), sfx.calls("sbagliata");
    // passa da sola alla spia che aspetta da più tempo
    q.sel = spec.calls.map((c, k) => [c, k] as const).filter(([c, k]) => !q.marks[k] && q.t >= c.t && q.t <= c.t + c.wait).sort((a, b) => a[0].t + a[0].wait - (b[0].t + b[0].wait))[0]?.[0].slot ?? null;
    bump((x) => x + 1);
  }, [on, q, spec]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const n = Number(e.key) - 1;
      if (n >= 0 && n < SLOTS) return e.preventDefault(), pick(n);
      const k = KEYS.indexOf(e.key.toLowerCase());
      if (k >= 0) e.preventDefault(), plug(DESK_IDS[k]!);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [pick, plug]);
  useEffect(() => { if (on) box.current?.scrollIntoView({ block: "start" }); }, [on]);
  const lit = Array.from({ length: SLOTS }, (_, i) => litOf(spec, q.marks, q.t, i));
  const cur = q.sel === null ? -1 : lit[q.sel]!;
  return (
    <div ref={box} className={`ag-play ce-shift ${on ? "on" : ""}`}>
      <Stage
        w={SHIFT_W} h={SHIFT_H} label={`Il quadro. Collegate ${q.ok} chiamate`}
        onTap={(x, y) => { for (let i = 0; i < SLOTS; i += 1) { const p = slotAt(i); if (Math.hypot(p.x - x, p.y - y) < 32) return pick(i); } }}
        draw={(g, ms, dt) => {
          if (on && !q.done) {
            const was = q.t;
            q.t += dt / 1000;
            spec.calls.forEach((c, i) => {
              if (c.t <= q.t && !q.seen.has(i)) { q.seen.add(i), sfx.calls(c.hot ? "urgente" : "spia"); if (q.sel === null) q.sel = c.slot; }
              if (c.t + c.wait < q.t && !q.marks[i] && !q.gone.has(i)) { q.gone.add(i), (q.run = 0), sfx.calls("cade"); if (q.sel === c.slot) q.sel = null; }
            });
            if (q.sel === null) { const k = spec.calls.findIndex((c, i) => !q.marks[i] && q.t >= c.t && q.t <= c.t + c.wait); if (k >= 0) q.sel = spec.calls[k]!.slot; }
            if (Math.floor(was * 5) !== Math.floor(q.t * 5)) bump((x) => x + 1);
            if (q.t >= spec.secs) (q.done = true), sfx.calls("fine"), onEnd(q.input);
          }
          drawShift(g, spec, q.t, q.marks, q.sel, q.fx, ms);
        }}
      />
      {on ? (
        <>
          <div className="ce-lamps">{lit.map((i, k) => { const c = i >= 0 ? spec.calls[i]! : null; return <button key={k} className={`${c ? "lit" : ""} ${c?.hot ? "hot" : ""} ${q.sel === k && c ? "on" : ""}`} disabled={!c} aria-pressed={q.sel === k} aria-label={c ? `Spia ${k + 1}, accesa` : `Spia ${k + 1}, spenta`} onPointerDown={(e) => (e.preventDefault(), pick(k))} onClick={(e) => { if (e.detail === 0) pick(k); }}><b>{k + 1}</b>{c ? <i style={{ width: `${Math.max(0, 1 - (q.t - c.t) / c.wait) * 100}%` }} /> : null}</button>; })}</div>
          <p className="ce-said" aria-live="polite">{cur >= 0 ? s.lines[cur] : <span className="faint">Nessuno in linea. Goditelo.</span>}</p>
          <div className="ce-desks">{DESK_IDS.map((d, i) => <button key={d} className="btn" style={{ borderBottomColor: DESKS[d].color }} onPointerDown={(e) => (e.preventDefault(), plug(d))} onClick={(e) => { if (e.detail === 0) plug(d); }}><DeskImg id={d} /><span>{DESKS[d].label}</span><kbd>{KEYS[i]!.toUpperCase()}</kbd></button>)}</div>
          <div className="ag-hud"><Bar label="Tempo" v={spec.secs - q.t} max={spec.secs} tone="amber" note={`${Math.max(0, Math.ceil(spec.secs - q.t))} s`} /><span className="rf-row"><span className="dim">{`Collegate: ${q.ok}`}</span>{q.run > 1 ? <span className="t-green">{`${q.run} di fila`}</span> : null}<button className="btn small" onClick={onQuit}>Lascia il posto</button></span></div>
        </>
      ) : (
        <div className="oa-start">
          <p>{`Un turno di ${spec.secs} secondi al quadro della città: ${spec.calls.length} chiamate da passare a chi di dovere.`}</p>
          <ul className="dim"><li>Quando una spia si accende, leggi che cosa dice chi chiama.</li><li>Infila il cavo nella destinazione giusta. Nessuno dice mai il nome: bisogna capirlo.</li><li>Le spie rosse hanno fretta e valgono di più. Quelle che si spengono sono perse.</li></ul>
          <span className="rf-row"><button className="btn primary" autoFocus onClick={() => (sfx.calls("accende"), setOn(true))}>Siediti al quadro</button><button className="btn" onClick={onQuit}>Non adesso</button></span>
        </div>
      )}
    </div>
  );
}
export function ShiftEnd({ r, s, says, close }: { r: ShiftResult; s: { spec: ShiftSpec; lines: string[] }; says: React.ReactNode; close: () => void }) {
  const bad = s.spec.calls.map((c, i) => [c, i] as const).filter(([, i]) => r.marks[i] !== 2);
  return (
    <div className="oa-end">
      <span className="oa-score"><b className={r.score >= 75 ? "t-green" : r.score >= 45 ? "t-amber" : "t-red"}>{r.score}</b><small className="faint">su 100</small></span>
      <div>
        <b className="t-amber">{shiftWord(r.score)}</b>
        {says}
        <dl className="rf-stats">{([["Collegate", `${r.ok} su ${r.marks.length}`], ["Di fila", String(r.best)], ["Spine sbagliate", String(r.wrong)], ["Perse", String(r.lost)]] as const).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        {bad.length ? <details><summary>Dove volevano andare le altre</summary><ul className="ce-missed">{bad.map(([c, i]) => <li key={i}><DeskImg id={c.to} /><b>{DESKS[c.to].label}</b><span className="dim">{s.lines[i]}</span></li>)}</ul></details> : null}
        <button className="btn primary" autoFocus onClick={close}>Alzati dalla sedia</button>
      </div>
    </div>
  );
}
void judgeShift;
