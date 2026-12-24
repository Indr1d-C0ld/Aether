// Un apparecchio aperto sul banco: si guarda, si misura, si ripara, si riaccende, si richiude.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FAULTS, FIXES, FIX_IDS, GEMS, JOBKIND, JOINTS, LEDS, LED_COST, LED_IDS, LEVEL_NAME, PAINT_COST, PARTS, SHELLS, SHELL_IDS, STICKERS, STICKER_IDS, STICK_COST, TOOLS, jointAt, levelOf, modelById, nodeOf, starsFor, toolFor,
  type BenchView, type Fix, type Iron, type JobView, type Joint, type Model, type Reading, type Tool, type UnitView, type Val,
} from "../../../shared/bench.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { BH, BW, liveBoard, paintBoard } from "../bench-board.ts";
import { Pix } from "../pix.ts";
import { Dev, GEM_TONE, Left, Live, Stars, Who, lookOf, type Act, type P } from "./BenchBits.tsx";
import { Bar } from "./PhoneBits.tsx";
import { fmtN } from "./Travel.tsx";

export type Done = { u: UnitView; stars: number; says: string; gains: string[]; bad: boolean };
const toneOf = (r: Reading | undefined) => (!r ? "" : r.old ? "old" : r.short || r.v === 0 ? "red" : r.v === 2 ? (r.rough ? "cyan" : "green") : "amber");
const mult = [0.25, 0.55, 0.8, 1, 1.2];
let lastNode: Record<string, string> = {};

export function Work({ v, act, says, u, job, back, done, ctx }: P & { u: UnitView; job: JobView | null; back: () => void; done: (d: Done) => void }) {
  const m = modelById.get(u.model)!;
  const [sel, setSelRaw] = useState<string>(lastNode[u.id] ?? m.nodes[0]!.id);
  const setSel = (id: string) => ((lastNode = { [u.id]: id }), setSelRaw(id));
  const [fx, setFx] = useState<Tool | "ferro" | null>(null);
  const [lit, setLit] = useState(false);
  const [solder, setSolder] = useState<Fix | null>(null);
  const [busy, setBusy] = useState(false);
  const [end, setEnd] = useState(false);
  const heat = useRef<number | null>(null);
  const off = useRef(0);
  useEffect(() => () => window.clearTimeout(off.current), []);
  const n = nodeOf(m, sel) ?? m.nodes[0]!;
  const def = PARTS[n.kind];
  const read = u.reads.find((r) => r.node === n.id);
  const sign = u.signs[n.id];

  // la scheda ferma si dipinge una volta; sopra si muove il resto
  const { mods, shell, sticker, gem, model, id } = u;
  const face = JSON.stringify([id, model, u.signs, u.seen, u.done, mods, shell, sticker, gem, v.setup.tappeto, v.setup.lume]);
  const board = useMemo(() => { const s = new Pix(BW, BH); paintBoard(s, u, v.setup); return s; }, [face]);
  const on = useMemo<Record<string, Val> | null>(() => {
    if (!lit) return null;
    const all = u.outs?.every((o) => o.v === 2);
    if (all) return Object.fromEntries(m.nodes.map((x) => [x.id, 2 as Val]));
    return { ...Object.fromEntries(u.reads.filter((r) => !r.old && !r.short).map((r) => [r.node, r.v])), ...Object.fromEntries((u.outs ?? []).map((o) => [o.node, o.v])) };
  }, [lit, u.outs, u.reads, m]);
  const show = (t: Tool | "ferro" | null, ms = 2600) => { window.clearTimeout(off.current); setFx(t); if (t && ms) off.current = window.setTimeout(() => setFx(null), ms); };
  const run = async (cmd: string, more: Record<string, unknown> = {}) => {
    if (busy) return null;
    setBusy(true);
    const d = await act(cmd, { unit: u.id, ...more });
    setBusy(false);
    if (!d) return null;
    if (d.unit && d.unit.shocks > u.shocks) sfx.bench("scossa"), navigator.vibrate?.(120);
    else if (d.unit?.thing && !u.thing) sfx.bench("trovato");
    return d;
  };
  const look = async () => { show("lente", 3600); sfx.bench("lente"); await run("look", { node: n.id }); };
  const which: Tool = toolFor(def.sig) === "oscillo" && !v.tools.includes("oscillo") ? "tester" : toolFor(def.sig);
  const probe = async () => { show(which); const d = await run("probe", { node: n.id, tool: which }); if (d) sfx.bench("punta"), setLit(true); };
  const power = async () => { const d = await run("power"); if (!d) return; setLit(true), show(null); sfx.bench(!d.bad ? "acceso" : d.unit!.blown > u.blown ? "corto" : "storto"); };
  const heatMap = async () => { if (u.hot && fx !== "termo") return show("termo", 0); if (fx === "termo") return show(null); if (await run("heat")) sfx.bench("lente"), show("termo", 0), setLit(true); };
  const fix = async (f: Fix, hold: number | null = null) => {
    const d = await run("fix", { node: n.id, fix: f, hold });
    setSolder(null), (heat.current = null);
    if (!d) return show(null);
    setLit(false);
    const j = d.unit!.joints.length > u.joints.length ? d.unit!.joints.at(-1) : null;
    show(j ? "ferro" : null, 500);
    if (d.unit!.shocks === u.shocks) sfx.bench(j === "bruciata" ? "bruciata" : j === "perfetta" ? "perfetta" : j ? "stagno" : f === "cambia" ? "pezzo" : "vite");
  };
  const ask = (f: Fix) => ((f === "cambia" && !def.plug) || f === "risalda" ? (sfx.click(), show("ferro", 0), (heat.current = 0), setSolder(f)) : void fix(f));
  const why = (f: Fix) => (f === "risalda" && def.plug ? "è a incastro: niente saldature" : f === "regola" && !def.f.starato ? "non c'è niente da regolare" : f === "pulisci" && !def.f.ossido ? "non ci sono contatti da pulire" : null);
  const have = v.parts[n.kind] ?? 0;
  const spare = Math.ceil(def.cost * (v.gear.includes("cassetti") ? 1 : 1.5));
  const danger = Boolean(m.hv) && !u.safe;
  const ok = u.outs?.every((o) => o.v === 2) ?? false;
  const kids = m.nodes.filter((x) => x.from.includes(n.id));
  const link = (x: string) => { const q = nodeOf(m, x)!; return <button key={x} className={`chip bn-chip ${toneOf(u.reads.find((r) => r.node === x))}`} onClick={() => (sfx.click(), setSolder(null), setSel(x))}>{q.name}</button>; };
  const pickNode = (x: string) => (sfx.click(), setSolder(null), setSel(x), show(null));
  const first = v.book.done < 2 && !u.done.length;
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="spread bn-top">
        <button className="btn small" onClick={() => (sfx.click(), back())}>‹ Indietro</button>
        <span className="bn-name"><b>{m.name}</b> <small className="faint">{`${m.maker}, ${m.year}`}</small> {u.gem ? <span className={`chip ${GEM_TONE[u.gem]}`}>{GEMS[u.gem].label}</span> : null}</span>
        <small className="faint">{LEVEL_NAME[levelOf(v.know[u.model] ?? 0)]}</small>
      </div>
      {first ? (
        <ol className="bn-how">
          <li>Accendilo: si vede che cosa non va.</li>
          <li>Tocca i pezzi e risali la corrente, dall'uscita muta verso le pile.</li>
          <li>Dove la misura smette di essere giusta, lì c'è il guasto. Riparalo e riaccendi.</li>
        </ol>
      ) : null}
      <div className="bn-work">
        <div className="bn-main">
          <Live
            className="bn-board" focus={n.x} w={BW} h={BH} label={`${m.name}, aperto sul banco. Selezionato: ${n.name}`}
            draw={(g, t) => { liveBoard(board, m, { sel: n.id, tool: fx, at: fx === "lente" ? [n.x, n.y] : null, on, hot: u.hot, led: u.led, heat: heat.current }, t); board.flush(g); }}
            spots={m.nodes.map((x) => { const [w, h] = PARTS[x.kind].size; return { id: x.id, x: x.x - w / 2 - 3, y: x.y - h / 2 - 3, w: w + 6, h: h + 6, label: x.name, onClick: () => pickNode(x.id) }; })}
          />
          <div className="bn-global rf-row">
            <button className="btn small primary" disabled={busy || u.fixed} onClick={() => void power()}>Accendi<small>2 min</small></button>
            {m.hv ? <button className={`btn small ${danger ? "danger" : ""}`} disabled={busy || !danger} onClick={async () => { if (await run("drain")) sfx.bench("scarica"); }}>{danger ? "Scarica l'alta tensione" : "Scarico"}{danger ? <small>1 min</small> : null}</button> : null}
            {v.tools.includes("termo") ? <button className={`btn small ${fx === "termo" ? "on" : ""}`} disabled={busy} onClick={() => void heatMap()}>Termocamera{u.hot ? null : <small>{`${TOOLS.termo.min} min`}</small>}</button> : null}
            <button className={`btn small ${end ? "on" : ""}`} onClick={() => (sfx.click(), setEnd(!end))}>Richiudi…</button>
          </div>
          {danger ? <p className="t-red bn-line">Dentro c'è ancora alta tensione. Conviene scaricarla prima di toccare qualcosa.</p> : null}
          {end ? <Close v={v} u={u} m={m} job={job} sel={n.id} run={run} done={done} back={back} ok={ok} /> : null}
          {u.thing ? (
            <div className="ph-lens">
              <p><b>{`Dentro c'era ${u.thing.label}.`}</b> {u.thing.text}</p>
              <span className="ph-opts">{u.thing.opts.map((o) => <button key={o.id} className="btn" disabled={busy} onClick={() => void run("thing", { opt: o.id })}>{o.label}</button>)}</span>
            </div>
          ) : null}
          {says}
          <section className="bn-part" aria-live="polite">
            <span className="spread"><b className="bn-pick">{n.name}</b><small className="faint">{def.label}</small></span>
            {read ? <p className={read.old ? "dim" : `t-${toneOf(read)}`}>{read.says}{read.old ? <small className="faint"> (misurato prima dell'ultima riparazione)</small> : null}</p> : <p className="dim">Non ancora misurato.</p>}
            {sign ? <p className="t-amber">{sign.says} <span className="chip amber">{FAULTS[sign.f].label}</span></p> : u.seen.includes(n.id) ? <p className="faint">Guardato da vicino: a occhio, niente.</p> : null}
            <div className="bn-links">
              {n.from.length ? <span className="ph-tags"><small className="faint">Prende da</small>{n.from.map(link)}</span> : <small className="faint">Da qui parte tutto.</small>}
              {kids.length ? <span className="ph-tags"><small className="faint">Alimenta</small>{kids.map((x) => link(x.id))}</span> : null}
            </div>
            {solder ? <Solder iron={u.iron} heat={heat} busy={busy} go={(h) => void fix(solder, h)} stop={() => (setSolder(null), show(null), (heat.current = null))} /> : (
              <div className="bn-acts">
                <button className="btn" disabled={busy} onClick={() => void look()}><span>Guarda da vicino</span><small>{`${TOOLS.lente.min} min`}</small></button>
                <button className="btn" disabled={busy} onClick={() => void probe()}><span>{which === "tester" ? "Misura col tester" : which === "oscillo" ? "Guarda l'onda" : "Prova a mano"}</span><small>{`${TOOLS[which].min} min`}</small></button>
                {job?.kind === "stima" ? null : FIX_IDS.map((f) => { const w = why(f); return <button key={f} className="btn" disabled={busy || Boolean(w)} title={w ?? FIXES[f].note} onClick={() => ask(f)}><span>{FIXES[f].label}</span><small>{f === "cambia" ? (have ? `ne hai ${have}` : `costa ${fmtCr(spare)}`) : `${FIXES[f].min} min`}</small></button>; })}
              </div>
            )}
            {which === "tester" && def.sig === "onda" ? <small className="faint">Senza oscilloscopio il tester dice solo se un segnale c'è o non c'è.</small> : null}
            {job?.kind === "stima" ? <small className="faint">Qui non si cambia niente: basta indicare il pezzo guasto quando richiudi.</small> : null}
          </section>
        </div>
        <div className="trip-side bn-side">
          {job ? (
            <section>
              {job.week ? <span className="label">La sfida della settimana</span> : <Who c={job.who} note={<small className="faint">{JOBKIND[job.kind].label}</small>} />}
              <p className="ph-text">{job.text}</p>
              <span className="spread">{job.week ? null : <span className="t-amber">{fmtCr(job.pay)}</span>}<small className="faint">ci sono ancora <Left at={job.due} off={ctx.serverNow - Date.now()} /></small></span>
            </section>
          ) : <p className="dim">{m.what}</p>}
          <section>
            <span className="label">Che cosa fa, acceso</span>
            <ul className="ph-notes">{(u.outs ?? []).map((o) => <li key={o.node} className={o.v === 2 ? "t-green" : o.v === 0 ? "t-red" : "t-amber"}><b>{o.label}</b>: <span>{o.says}</span></li>)}</ul>
            {lit ? null : <small className="faint">Com'era l'ultima volta che è stato acceso.</small>}
          </section>
          <section>
            <span className="label">Il lavoro</span>
            <Bar label="Tempo" v={u.min} max={u.par * 1.7} tone={u.min > u.par ? "red" : u.min > u.par * 0.75 ? "amber" : "green"} note={`${u.min} min su ${u.par}`} />
            <span className="ph-tags">
              <span className={`chip ${u.wrong ? "red" : ""}`}>{u.wrong === 1 ? "un pezzo buono cambiato" : `${u.wrong} pezzi buoni cambiati`}</span>
              {u.shocks ? <span className="chip red">{u.shocks === 1 ? "una scossa" : `${u.shocks} scosse`}</span> : null}
              {u.blown ? <span className="chip amber">{u.blown === 1 ? "un fusibile saltato" : `${u.blown} fusibili saltati`}</span> : null}
              {u.joints.map((j, i) => <span key={i} className={`chip ${j === "perfetta" ? "amber" : j === "buona" ? "green" : "red"}`}>{JOINTS[j].label}</span>)}
            </span>
          </section>
          <section>
            <span className="label">Tutti i pezzi</span>
            <ul className="bn-list">
              {m.nodes.map((x) => { const r = u.reads.find((q) => q.node === x.id); return (
                <li key={x.id}><button className={x.id === n.id ? "on" : ""} aria-pressed={x.id === n.id} onClick={() => pickNode(x.id)}><i className={toneOf(r)} aria-hidden="true" /><span>{x.name}</span><small className={u.signs[x.id] ? "t-amber" : "faint"}>{u.signs[x.id] ? FAULTS[u.signs[x.id]!.f].label : r ? r.says : u.seen.includes(x.id) ? "visto" : ""}</small></button></li>
              ); })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Lo stagno: si tiene premuto finché la punta non è calda giusta, poi si stacca. Con calma viene sempre buona, ma ci vuole di più. */
function Solder({ iron, heat, busy, go, stop }: { iron: Iron; heat: { current: number | null }; busy: boolean; go: (hold: number | null) => void; stop: () => void }) {
  const from = useRef(0);
  const sent = useRef(false);
  const bar = useRef<HTMLElement>(null);
  const [hot, setHot] = useState<Joint | null>(null);
  const [held, setHeld] = useState(false);
  const up = () => { if (!from.current || sent.current) return; const h = performance.now() - from.current; from.current = 0; sent.current = true; setHeld(false); go(Math.round(h)); };
  const down = () => { if (from.current || busy || sent.current) return; from.current = performance.now(); setHeld(true); sfx.bench("stagno"); };
  const last = useRef(up);
  last.current = up;
  useEffect(() => {
    let raf = 0;
    let hiss = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const k = from.current ? ((performance.now() - from.current) / iron.ms) * 100 : 0;
      heat.current = k;
      if (bar.current) bar.current.style.width = `${Math.min(100, k)}%`;
      setHot(k ? jointAt(iron, (k / 100) * iron.ms) : null);
      if (k && t - hiss > 460) (hiss = t), sfx.bench("stagno");
      if (k > 118) last.current();
    };
    raf = requestAnimationFrame(loop);
    const lost = () => last.current();
    window.addEventListener("blur", lost);
    return () => (cancelAnimationFrame(raf), window.removeEventListener("blur", lost));
  }, [iron, heat]);
  const mid = (iron.hi - iron.lo) / 2;
  return (
    <div className="bn-solder">
      <div className={`bn-heat ${hot ?? ""}`} role="img" aria-label="Quanto è calda la punta: si stacca nella fascia chiara">
        <span className="band" style={{ left: `${iron.lo}%`, width: `${iron.hi - iron.lo}%` }} />
        <span className="best" style={{ left: `${iron.lo + mid * 0.6}%`, width: `${mid * 0.8}%` }} />
        <b ref={bar} />
      </div>
      <div className="rf-row">
        <button
          className={`btn primary bn-hold ${held ? "on" : ""}`} disabled={busy} autoFocus
          onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), down())} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") e.preventDefault(), e.repeat || down(); }} onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") e.preventDefault(), up(); }}
        >{held ? "Stacca adesso…" : "Tieni premuto e scalda"}</button>
        <button className="btn small" disabled={busy || held} onClick={() => go(null)}>Con calma<small>4 min in più</small></button>
        <button className="btn small" disabled={busy || held} onClick={stop}>Lascia stare</button>
      </div>
      <small className="faint">Si lascia nella fascia chiara. Troppo presto viene fredda, troppo tardi si brucia il pezzo.</small>
    </div>
  );
}

/** Si richiude: a che prezzo, se si è guardato dentro, quale pezzo era. */
function Close({ v, u, m, job, sel, run, done, back, ok }: { v: BenchView; u: UnitView; m: Model; job: JobView | null; sel: string; run: (cmd: string, more?: Record<string, unknown>) => ReturnType<Act>; done: (d: Done) => void; back: () => void; ok: boolean }) {
  const [price, setPrice] = useState<"pieno" | "pezzi" | "regalo">("pieno");
  const [peek, setPeek] = useState(false);
  const [sure, setSure] = useState(false);
  const stars = starsFor({ min: u.min, par: u.par, wrong: u.wrong, shocks: u.shocks, blown: u.blown, joints: u.joints, ok: true });
  const pay = (k: number) => Math.round(((job?.pay ?? 0) * mult[stars - 1]! * k) / 5) * 5;
  const go = async () => {
    const d = await run("close", { price, peek: job?.kind === "dati" && peek, ...(job?.kind === "stima" ? { guess: sel } : {}) });
    if (!d?.closed) return;
    sfx.bench("chiuso");
    window.setTimeout(() => (d.bad ? sfx.bad() : sfx.cash()), 620);
    done({ u: d.unit ?? u, stars: d.closed.stars, says: d.says, gains: d.gains, bad: d.bad });
  };
  const w = job?.wish;
  const mod = w ? m.mods.find((x) => x.id === w.mod)! : null;
  return (
    <section className="bn-close">
      <span className="spread"><span className="label">{job ? "Si richiude e si consegna" : "Si richiude"}</span><span><small className="faint">se è tutto a posto</small> <Stars n={stars} /></span></span>
      {job?.kind === "stima" ? (
        <>
          <p>Il pezzo guasto è: <b className="t-amber">{nodeOf(m, sel)!.name}</b></p>
          <small className="faint">Se non è lui, tocca quello giusto sulla scheda.</small>
        </>
      ) : ok ? null : <p className="t-amber">{job?.kind === "dati" ? "Basta che si legga la memoria. Il resto può restare com'è." : "L'ultima volta che è stato acceso, non andava tutto."}</p>}
      {w && mod ? (
        <span className="ph-tags">
          <small className="faint">Lo vuole così:</small>
          {u.shell === w.shell ? <span className="chip green">{`color ${SHELLS[w.shell]!.label}`}</span> : <button className="btn small" onClick={() => void run("paint", { shell: w.shell })}>{`Vernicia: ${SHELLS[w.shell]!.label}`}<small>{fmtCr(PAINT_COST)}</small></button>}
          {u.mods.includes(w.mod) ? <span className="chip green">{mod.label}</span> : <button className="btn small" onClick={() => void run("mod", { id: w.mod })}>{`Monta: ${mod.label}`}<small>{fmtCr(mod.cost)}</small></button>}
        </span>
      ) : null}
      {job && !job.week ? (
        <div className="ph-opts" role="group" aria-label="A che prezzo">
          {([["pieno", "Prezzo pieno", fmtCr(pay(1))], ["pezzi", "Solo i pezzi", fmtCr(pay(0.35))], ["regalo", "Un regalo", "si fida di più"]] as const).map(([k, l, x]) => <button key={k} className={`btn ${price === k ? "on" : ""}`} aria-pressed={price === k} onClick={() => (sfx.click(), setPrice(k))}><span>{l}</span><small>{x}</small></button>)}
        </div>
      ) : null}
      {job?.kind === "dati" ? <label className="bn-peek"><input type="checkbox" checked={peek} onChange={(e) => setPeek(e.target.checked)} /><span>Prima di richiudere, dai un'occhiata a quello che c'è dentro. È roba privata, e potrebbe accorgersene.</span></label> : null}
      <span className="rf-row">
        <button className="btn primary" onClick={() => void go()}>{job ? "Richiudi e consegna" : "Richiudi e metti in mensola"}</button>
        {job ? <button className={`btn small ${sure ? "danger" : ""}`} onClick={async () => { if (!sure) return sfx.click(), setSure(true); if (await run("drop", { id: job.id })) back(); }}>{sure ? "Sì, com'era" : "Restituiscilo com'era"}</button> : null}
      </span>
      {v.gear.length ? null : <small className="faint">Con gli attrezzi giusti si fa prima: guarda nella scheda «Attrezzi».</small>}
    </section>
  );
}

/** È tornato a casa: le stelle, che cosa ha detto, che cosa ci si guadagna. */
export function DoneCard({ d, go }: { d: Done; go: () => void }) {
  return (
    <div className="bn-done">
      <Dev m={d.u.model} look={lookOf(d.u, !d.bad)} k={2} />
      <div>
        <Stars n={d.stars} />
        <p className="ph-text">{d.says}</p>
        <span className="block-gains">{d.gains.map((g, i) => <span key={i} className="chip amber">{g}</span>)}</span>
        <small className="faint">{`${fmtN(d.u.min)} minuti di lavoro`}</small>
        <button className="btn primary" autoFocus onClick={go}>Bene</button>
      </div>
    </div>
  );
}

/** Colore, spia, adesivo, modifiche: per le cose proprie. */
export function Custom({ u, act }: { u: UnitView; act: Act }) {
  const m = modelById.get(u.model)!;
  const [look, setLook] = useState({ shell: u.shell, led: u.led, sticker: u.sticker });
  const cost = (look.shell !== u.shell ? PAINT_COST : 0) + (look.led !== u.led ? LED_COST : 0) + (look.sticker !== u.sticker ? STICK_COST : 0);
  const set = (x: Partial<typeof look>) => (sfx.click(), setLook({ ...look, ...x }));
  return (
    <div className="bn-custom">
      <Dev m={u.model} look={{ ...lookOf(u), ...look }} k={2} />
      <div>
        <span className="label">Colore</span>
        <span className="bn-swatch" role="group" aria-label="Colore">{SHELL_IDS.map((k) => <button key={k} className={look.shell === k ? "on" : ""} aria-pressed={look.shell === k} aria-label={SHELLS[k]!.label} title={SHELLS[k]!.label} style={{ background: SHELLS[k]!.c || "repeating-linear-gradient(45deg,var(--line-hi) 0 4px,transparent 4px 8px)" }} onClick={() => set({ shell: k })} />)}</span>
        <span className="label">Spia</span>
        <span className="bn-swatch" role="group" aria-label="Spia">{LED_IDS.map((k) => <button key={k} className={look.led === k ? "on" : ""} aria-pressed={look.led === k} aria-label={LEDS[k]!.label} title={LEDS[k]!.label} style={{ background: LEDS[k]!.c }} onClick={() => set({ led: k })} />)}</span>
        <label className="bn-sel"><span className="label">Adesivo</span><select value={look.sticker} onChange={(e) => set({ sticker: e.target.value })}>{STICKER_IDS.map((k) => <option key={k} value={k}>{STICKERS[k]}</option>)}</select></label>
        <button className="btn" disabled={!cost} onClick={async () => { if (await act("paint", { unit: u.id, ...look })) sfx.ok(); }}>{cost ? `Fallo così · ${fmtCr(cost)}` : "È già così"}</button>
        <span className="label">Modifiche</span>
        {m.mods.map((x) => <button key={x.id} className={`sito-item ${u.mods.includes(x.id) ? "on have" : ""}`} disabled={u.mods.includes(x.id)} onClick={async () => { if (await act("mod", { unit: u.id, id: x.id })) sfx.bench("pezzo"); }}><span className="rf-grow"><b>{x.label}</b><small className="dim">{x.note}</small></span><small className="t-amber">{u.mods.includes(x.id) ? "montata" : fmtCr(x.cost)}</small></button>)}
      </div>
    </div>
  );
}
