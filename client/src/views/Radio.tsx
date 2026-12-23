// L'etere: il ricevitore, le reti senza fili, gli aggeggi vicini, il banco, gli incarichi, il diario di stazione.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import {
  ANTS, ANT_IDS, BANDS, BAND_IDS, BATS, BLANK_COST, BLANK_MAX, BODIES, CARDS, DEMODS, DEMOD_IDS, DONGLES, DOSSIER_AT, FILTERS, HOPS, JOBS_DAY, NET_ACTS, PICS, PIC_IDS, REC_MS, REC_N, ROW_MAX, ROW_MIN, RULES, RXS, SECS, SKINS,
  heard, mhz, repName, sigAt, wordOf,
  type ActOpt, type Ant, type Band, type Demod, type DevRow, type Filter, type JobRow, type Knobs, type NearRow, type NetRow, type Puzzle, type RadioPulse, type RadioSay, type RadioView,
} from "../../../shared/radio.ts";
import { PIC_ART } from "../../../shared/radio-pics.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { MAP_H, MAP_W, NEAR_H, NEAR_W, QSL_H, QSL_W, RASTER_H, RASTER_W, SEC_C, cellAt, drawBits, drawFox, drawNear, drawNets, drawQsl, drawRaster, nearAt, netHeight, netWidth } from "../radio-air.ts";
import { DW, PRINT_H, PRINT_W, RH, RW, RX_SCREEN, SKIN, drawPrint, drawRx } from "../radio-art.ts";
import { IC, drawRIcon } from "../radio-icons.ts";
import type { Hit } from "../street-art.ts";
import { FaceImg, WhoCard, openPerson, openTravel, radioWanted } from "./Crowd.tsx";
import { openShop } from "./Storefront.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Gains, Says, Tiny, Until, fmtN, useWide, type Say } from "./Travel.tsx";

type Act = (cmd: string, more?: Record<string, unknown>) => Promise<(RadioSay & { puzzle?: Puzzle; wrong?: boolean }) | null>;
type Tab = "spettro" | "reti" | "vicino" | "banco" | "incarichi" | "diario";
const TABS: Record<Tab, string> = { spettro: "Ricevitore", reti: "Wi-Fi", vicino: "Bluetooth", banco: "Banco", incarichi: "Incarichi", diario: "Diario" };
const RIcon = ({ id, k = 2 }: { id: string; k?: number }) => <Tiny w={IC} h={IC} k={k} paint={drawRIcon} id={id} />;
const Print = ({ v, s }: { v: RadioView; s: { demod: Demod; bw: Filter; motion: string; seed: number } }) => <Tiny w={PRINT_W} h={PRINT_H} k={1.5} paint={drawPrint} id={`${v.gear.skin}|${s.demod}|${s.bw}|${s.motion}|${s.seed}`} />;
const paintBits = (g: CanvasRenderingContext2D, id: string) => { const [pic, skin] = id.split("|") as [string, string]; drawBits(g, PIC_ART[pic]!, skin); };
const Pic = ({ id, skin, label }: { id: string; skin: string; label?: string }) => <Tiny w={28} h={24} k={2} paint={paintBits} id={`${id}|${skin}`} label={label} />;

// la scheda e le manopole restano dove le si è lasciate
let lastTab: Tab = "spettro";
let lastKnobs: Knobs = { band: "vhf", f: 0.5, filter: 1, demod: "fm", gain: 0.5 };

/** Una scena in pixel art: si ridisegna da sola, si tocca, si trascina. */
export function Stage({ h, width, need, draw, label, onHit, onDrag, focus, fixed }: {
  h: number; width: (cols: number) => number; need: number; draw: (g: CanvasRenderingContext2D, W: number, t: number) => Hit[]; label: string;
  onHit?: (id: string, x: number, y: number) => void; onDrag?: (id: string, x: number, y: number, first: boolean) => void; focus?: number; fixed?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const paint = useRef(draw);
  paint.current = draw;
  const drag = useRef<string | null>(null);
  const [box, setBox] = useState<{ k: number; cols: number }>({ k: 0, cols: 0 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => { const d = window.devicePixelRatio || 1; const k = Math.max(1, Math.min(2, Math.floor((el.clientWidth * d) / need) / d)); setBox({ k, cols: Math.floor(el.clientWidth / k) }); };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, [need]);
  const W = width(box.cols || need);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.k) return;
    const el = wrap.current;
    if (el && !fixed) el.scrollLeft = (focus ?? W / 2) * box.k - el.clientWidth / 2;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 60;
    let n = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (n && t - last < (still ? 1000 : rest)) return;
      last = t;
      const a = performance.now();
      hits.current = paint.current(g, W, Date.now() % 1e8);
      if (n) rest = Math.max(60, Math.min(400, (performance.now() - a) * 2.6));
      n += 1;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [box.k, W, focus, fixed]);
  const at = (e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * h]; };
  const find = (x: number, y: number) => hits.current.findLast((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)?.id ?? null;
  const k = box.k || 1;
  return (
    <div className={`trip-scene rf-stage ${fixed ? "fixed" : ""}`} ref={wrap}>
      <canvas
        ref={canvas}
        width={W}
        height={h}
        style={{ width: W * k, height: h * k, touchAction: onDrag ? "pan-y" : undefined }}
        role="img"
        aria-label={label}
        onPointerDown={(e) => {
          if (!onDrag) return;
          const [x, y] = at(e);
          const id = find(x, y);
          if (!id) return;
          drag.current = id;
          e.currentTarget.setPointerCapture(e.pointerId);
          onDrag(id, x, y, true);
        }}
        onPointerMove={(e) => {
          const [x, y] = at(e);
          if (drag.current && onDrag) return onDrag(drag.current, x, y, false);
          e.currentTarget.style.cursor = find(x, y) ? "pointer" : "default";
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onClick={(e) => {
          const [x, y] = at(e);
          const id = find(x, y);
          if (id) onHit?.(id, x, y);
        }}
      />
    </div>
  );
}
/** Un pulsante con quello che costa e quello che si rischia. */
function Choice({ o, onClick }: { o: ActOpt; onClick: () => void }) {
  return (
    <button className="btn" disabled={Boolean(o.why)} onClick={onClick}>
      <span>{o.label}</span>
      {o.why ? <small className="faint">{o.why}</small> : o.cost || o.risk ? (
        <small>
          {o.cost ? <span className="t-amber">{fmtCr(o.cost)}</span> : null}
          {o.cost && o.risk ? " · " : null}
          {o.risk ? <span className="t-red">{`rischio ${o.risk}%`}</span> : null}
        </small>
      ) : null}
    </button>
  );
}
const Choices = ({ l, onPick }: { l: ActOpt[]; onPick: (id: string) => void }) => <div className="who-acts rf-acts">{l.map((o) => <Choice key={o.id} o={o} onClick={() => onPick(o.id)} />)}</div>;
function Meter({ label, v, max, tone, note }: { label: string; v: number; max: number; tone: string; note?: string }) {
  return (
    <div className="rf-meter">
      <span>{label}</span>
      <i aria-hidden="true">
        <b className={tone} style={{ width: `${Math.max(0, Math.min(100, (v / max) * 100))}%` }} />
      </i>
      <small className="faint">{note ?? `${fmtN(v)} / ${fmtN(max)}`}</small>
    </div>
  );
}
const Bars = ({ n }: { n: number }) => <span className="rf-bars" aria-label={`segnale ${n} su 4`}>{[1, 2, 3, 4].map((i) => <i key={i} className={i <= n ? "on" : ""} style={{ height: 2 + i * 3 }} />)}</span>;
const gradeTone = (q: number) => (q >= 90 ? "t-green" : q >= 60 ? "t-cyan" : q >= 25 ? "t-amber" : "t-red");

export function RadioPanel({ ctx }: { ctx: DeckCtx }) {
  const [v, setV] = useState<RadioView | null>(null);
  const [off, setOff] = useState(0);
  const [says, setSays] = useState<(Say & { title?: string; q?: number }) | null>(null);
  const [tab, setTabRaw] = useState<Tab>(() => (lastTab = (radioWanted() as Tab | null) ?? lastTab));
  const [knobs, setKnobs] = useState<Knobs>(lastKnobs);
  lastKnobs = knobs;
  const setTab = (t: Tab) => (sfx.click(), (lastTab = t), setSays(null), setTabRaw(t));
  const take = useCallback((r: RadioView) => (setV(r), setOff(r.now - Date.now())), []);
  const load = useCallback(async () => {
    const r = await net.do("radio", { cmd: "view" }, true);
    if (r.ok) take(r.data as RadioView);
  }, [take]);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    const again = () => void load();
    window.addEventListener("aether:crowd", again);
    return () => (window.clearInterval(t), window.removeEventListener("aether:crowd", again));
  }, [load]);
  // un'altra schermata chiede una scheda precisa
  useEffect(() => {
    const on = (e: Event) => setTabRaw((lastTab = (e as CustomEvent<Tab>).detail));
    window.addEventListener("aether:radio", on);
    return () => window.removeEventListener("aether:radio", on);
  }, []);
  // l'aria cambia a orari fissi; il furgone se ne va; il momento di abbinarsi passa
  const next = v ? Math.min(v.until, v.van?.until ?? Infinity) : 0;
  useEffect(() => {
    if (!next) return;
    const t = window.setTimeout(() => void load(), Math.min(2 ** 30, Math.max(500, next - Date.now() - off + 400)));
    return () => window.clearTimeout(t);
  }, [next, off, load]);
  // si parte, si arriva: cambia tutto quello che si sente
  const aboard = ctx.state.me.travel?.to ?? "";
  useEffect(() => void load(), [aboard, load]);
  const act: Act = async (cmd, more = {}) => {
    const r = await net.do("radio", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as RadioSay & { radio: RadioView; puzzle?: Puzzle; wrong?: boolean };
    d.bad ? sfx.bad() : d.gains.length ? sfx.ok() : sfx.click();
    setSays(d.says || d.gains.length || d.title ? { text: d.says, gains: d.gains, bad: d.bad, title: d.title, q: d.q } : null);
    take(d.radio);
    return d;
  };
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const badge: Partial<Record<Tab, string | number>> = { banco: v.tapes.filter((t) => !t.done && (t.kind === "immagine" || t.clone)).length || undefined, incarichi: v.job ? v.job.tasks.filter((t) => !t.done).length || "!" : v.fox && !v.fox.over ? "!" : undefined };
  const said = says ? <Said s={says} /> : null;
  const p = { v, off, act, says: said, ctx };
  return (
    <div className="panel trip rf">
      <div className="panel-head">
        <span className="trip-title">
          <b>{v.at}</b>
          <span className="faint">{v.call ? `nominativo ${v.call}` : "senza licenza: si ascolta e basta"}</span>
        </span>
        <span className="faint trip-when">
          <span className="t-amber">{v.clock}</span> · <span>{WEATHER[v.weather]}</span>
        </span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="L'etere">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
            <span>{TABS[t]}</span>
            {badge[t] ? <span className="chip violet">{badge[t]}</span> : null}
          </button>
        ))}
      </div>
      {tab === "spettro" ? <Spectrum {...p} knobs={knobs} setKnobs={setKnobs} setSays={setSays} /> : null}
      {tab === "reti" ? <Nets {...p} clear={() => setSays(null)} /> : null}
      {tab === "vicino" ? <Near {...p} clear={() => setSays(null)} /> : null}
      {tab === "banco" ? <Bench {...p} /> : null}
      {tab === "incarichi" ? <Jobs {...p} go={setTab} /> : null}
      {tab === "diario" ? <Log {...p} /> : null}
    </div>
  );
}
type P = { v: RadioView; off: number; act: Act; says: ReactNode; ctx: DeckCtx };

function Said({ s }: { s: Say & { title?: string; q?: number } }) {
  if (!s.title) return <Says s={s} />;
  return (
    <div className={`who-says ${s.bad ? "t-red" : ""}`} aria-live="polite">
      <span className="spread">
        <b className="cap">{s.title}</b>
        {s.q !== undefined ? <span className={gradeTone(s.q)}>{`pulito al ${Math.round(s.q)}%`}</span> : null}
      </span>
      {s.text ? <span className="cap">{s.text}</span> : null}
      {s.gains.length ? <Gains l={s.gains} /> : null}
    </div>
  );
}
/** La batteria, quanto ci si fa notare, l'aria che c'è: sempre in vista. */
function Meters({ v, band }: { v: RadioView; band?: Band }) {
  return (
    <div className="rf-meters">
      <Meter label="Batteria" v={v.charge} max={v.cap} tone={v.charge < v.cap * 0.25 ? "red" : "green"} />
      <Meter label="Ti notano" v={v.expo} max={100} tone={v.expo >= 50 ? "red" : "amber"} note={v.expo >= 50 ? "qualcuno potrebbe venire a cercarti" : v.expo ? `${v.expo} su 100` : "per niente"} />
      {band ? <Meter label="L'aria" v={v.air[band]} max={1.05} tone="cyan" note={v.air[band] >= 1 ? "limpida" : v.air[band] >= 0.88 ? "un po' di fruscio" : "disturbata"} /> : null}
    </div>
  );
}
/** Qualcuno gira qui intorno con un'antenna. */
function Van({ v, off, act }: P) {
  if (!v.van) return null;
  return (
    <div className="who-says rf-van" role="alert">
      <span className="spread">
        <b className="t-amber">Qualcuno sta cercando la tua antenna</b>
        <Until at={v.van.until} off={off} />
      </span>
      <span className="cap">{v.van.text}</span>
      <Choices l={v.van.opts} onPick={(o) => void act("van", { opt: o })} />
    </div>
  );
}

// ------------------------------------------------------------------ lo spettro
function Spectrum(p: P & { knobs: Knobs; setKnobs: (f: (k: Knobs) => Knobs) => void; setSays: (s: Say | null) => void }) {
  const { v, off, act, says, knobs, setKnobs, setSays } = p;
  const wide = useWide();
  const live = useRef({ v, knobs, off });
  live.current = { v, knobs, off };
  const [rec, setRec] = useState<{ start: number } | null>(null);
  const [level, setLevel] = useState(0);
  const turn = useRef({ x: 0, f: 0 });
  const set = (k: Partial<Knobs>) => setKnobs((q) => ({ ...q, ...k }));
  const tune = (f: number) => (sfx.dial(), set({ f: Math.max(0, Math.min(1, f)) }));
  const now = () => Date.now() + live.current.off;
  /** Il segnale su cui sta la manopola, e quanto bene. */
  const best = (t: number) => {
    let l = { k: 0, seed: 1 };
    for (const s of live.current.v.signals) { const h = heard(s, live.current.knobs, t) * sigAt(s, t).a; if (h > l.k) l = { k: h, seed: s.seed }; }
    return l;
  };
  // si registra per cinque secondi: ogni mezzo secondo conta dove sta la manopola
  useEffect(() => {
    if (!rec) return;
    const track: number[] = [];
    const tick = () => {
      const { knobs: k } = live.current;
      if (track.length < REC_N) {
        track.push(k.f);
        const b = best(now());
        setLevel(b.k);
        sfx.radio(k.demod, b.k * (k.gain > 0.05 ? 1 : 0), b.seed + track.length);
        return;
      }
      window.clearInterval(t);
      const { band, f, filter, demod, gain } = k;
      void act("rec", { band, f, filter, demod, gain, track, start: rec.start }).then(() => setRec(null));
    };
    tick();
    const t = window.setInterval(tick, REC_MS / REC_N);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec]);
  const go = () => { if (rec) return; sfx.click(), setSays(null), setRec({ start: now() }); };
  const press = (id: string) => {
    const [a, b] = id.split(":") as [string, string?];
    if (a === "rec") return go();
    if (rec) return;
    if (a === "filter") sfx.click(), set({ filter: Number(b) as Filter });
    if (a === "demod") sfx.click(), set({ demod: b as Demod });
    if (a === "band") sfx.click(), set({ band: b as Band });
  };
  const here = v.signals.filter((s) => s.band === knobs.band).sort((a, b) => a.f - b.f);
  const b = BANDS[knobs.band];
  const controls = (
    <section className="rf-panel">
      <div className="rf-row" role="group" aria-label="Banda">
        {BAND_IDS.map((x) => (
          <button key={x} className={`btn small ${knobs.band === x ? "on" : ""}`} disabled={Boolean(rec)} onClick={() => press(`band:${x}`)}>
            <span>{BANDS[x].label}</span>
          </button>
        ))}
      </div>
      <p className="dim rf-note">
        <span>{b.what}</span>
      </p>
      <label className="rf-slide">
        <span>Sintonia</span>
        <button className="btn small" aria-label="Un filo più in basso" onClick={() => tune(knobs.f - 0.004)}>−</button>
        <input type="range" min={0} max={1000} value={Math.round(knobs.f * 1000)} onChange={(e) => tune(Number(e.target.value) / 1000)} aria-label="Sintonia" />
        <button className="btn small" aria-label="Un filo più in alto" onClick={() => tune(knobs.f + 0.004)}>+</button>
        <b className="rf-mhz">
          {mhz(knobs.band, knobs.f)} <small className="faint">MHz</small>
        </b>
      </label>
      <label className="rf-slide">
        <span>Guadagno</span>
        <input type="range" min={0} max={100} value={Math.round(knobs.gain * 100)} disabled={Boolean(rec)} onChange={(e) => (sfx.dial(), set({ gain: Number(e.target.value) / 100 }))} aria-label="Guadagno" />
        <small className="faint">{knobs.gain < 0.35 ? "poco: per chi grida" : knobs.gain > 0.65 ? "tanto: per chi sussurra" : "a metà strada"}</small>
      </label>
      <div className="rf-row" role="group" aria-label="Larghezza del filtro">
        <span className="rf-lab">Filtro</span>
        {FILTERS.map((x, i) => (
          <button key={x.label} className={`btn small ${knobs.filter === i ? "on" : ""}`} disabled={Boolean(rec)} onClick={() => press(`filter:${i}`)}>
            <span>{x.label}</span>
          </button>
        ))}
      </div>
      <div className="rf-row" role="group" aria-label="Che cosa si cerca">
        <span className="rf-lab">Modo</span>
        {DEMOD_IDS.map((x) => (
          <button key={x} className={`btn small ${knobs.demod === x ? "on" : ""}`} disabled={Boolean(rec)} onClick={() => press(`demod:${x}`)}>
            <span>{DEMODS[x].label}</span>
          </button>
        ))}
      </div>
      <p className="dim rf-note">
        <span>Sulla cascata si riconosce così:</span> <b>{DEMODS[knobs.demod].what}</b>
      </p>
      <button className={`btn primary rf-rec ${rec ? "live" : ""}`} disabled={Boolean(rec) || v.charge < 3} onClick={go}>
        <span>{rec ? "Sto registrando: segui il segnale" : v.charge < 3 ? "La batteria è a terra" : "Registra cinque secondi"}</span>
        <small>{rec ? (level > 0.7 ? "ci sei sopra" : level > 0.2 ? "ci sei quasi" : "qui non c'è niente") : "se il segnale si sposta, spostati con lui"}</small>
      </button>
    </section>
  );
  const list = (
    <section>
      <span className="spread">
        <span className="label">{`Nell'aria: ${b.label}`}</span>
        <small className="faint">
          <span>cambia fra</span> <Until at={v.until} off={off} />
        </small>
      </span>
      <div className="rf-list">
        {here.length ? here.map((s) => {
          const q = v.heard[s.key];
          return (
            <button key={s.key} className={`rf-sig ${Math.abs(s.f - knobs.f) < 0.04 ? "on" : ""}`} disabled={Boolean(rec)} onClick={() => tune(sigAt(s, now()).f)}>
              <Print v={v} s={s} />
              <span className="rf-grow">
                <b className={s.name ? "cap" : "faint"}>{s.name ?? "segnale mai identificato"}</b>
                <small className="faint">
                  <span>{mhz(s.band, s.f)}</span> <span>MHz</span>
                </small>
              </span>
              {s.job ? <span className="chip violet">incarico</span> : null}
              {q !== undefined ? <span className={gradeTone(q)}>{`${Math.round(q)}%`}</span> : null}
            </button>
          );
        }) : <p className="dim">In questa banda, adesso, non trasmette nessuno.</p>}
      </div>
      <small className="faint">{`Ne hai già riconosciuti ${Object.keys(v.seen).length} su ${v.sigs}.`}</small>
    </section>
  );
  return (
    <>
      <Stage
        h={RH}
        need={276}
        width={() => RW}
        fixed
        label="Il ricevitore: la cascata dei segnali, le manopole, la finestra sulla città"
        draw={(g, _w, t) => { const l = live.current; const n = Date.now() + l.off; return drawRx(g, { city: l.v.city, aboard: l.v.aboard, land: l.v.land, hour: l.v.hour, weather: l.v.weather, signals: l.v.signals, knobs: l.knobs, body: l.v.gear.body, skin: l.v.gear.skin, rx: l.v.gear.rx, ant: l.v.gear.ant, charge: l.v.charge, cap: l.v.cap, rec: rec ? Math.min(1, (n - rec.start) / REC_MS) : null, qsl: l.v.qsl.length, tapes: l.v.tapes.length, clones: l.v.clones.length, van: Boolean(l.v.van), score: 0 }, n, t); }}
        onHit={(id) => press(id)}
        onDrag={(id, x, _y, first) => {
          if (id === "screen") return tune((x - RX_SCREEN.x) / DW);
          if (id !== "knob" && id !== "gain") return;
          if (first) turn.current = { x, f: id === "knob" ? knobs.f : knobs.gain };
          else if (id === "knob") tune(turn.current.f + (x - turn.current.x) / 360);
          else if (!rec) sfx.dial(), set({ gain: Math.max(0, Math.min(1, turn.current.f + (x - turn.current.x) / 90)) });
        }}
      />
      <div className="panel-body list trip-body rf-body">
        <Van {...p} />
        {rec ? null : says}
        <div className="trip-cols">
          <div className="trip-side">
            {controls}
            {wide ? null : list}
          </div>
          <div className="trip-side">
            <Meters v={v} band={knobs.band} />
            {wide ? list : null}
          </div>
        </div>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ le reti
function Nets(p: P & { clear: () => void }) {
  const { v, act, says, clear } = p;
  const [pick, setPick] = useState<string | null>(null);
  const wide = useWide();
  const n = v.nets.find((x) => x.key === pick) ?? null;
  const live = useRef({ v, pick });
  live.current = { v, pick };
  const span = useRef(480);
  const choose = (id: string) => (sfx.click(), clear(), setPick((q) => (q === id ? null : id)));
  const detail = n ? <Net key={n.key} n={n} v={v} act={act} says={says} /> : null;
  return (
    <>
      <Stage
        h={netHeight(v.aboard)}
        need={v.aboard ? 480 : 300}
        fixed={Boolean(v.aboard)}
        width={(c) => ((span.current = c), netWidth(v, c))}
        label="Quello che si vede con gli occhi di un'antenna: ogni palazzo ha la sua rete"
        draw={(g, W, t) => { const l = live.current; return drawNets(g, W, { city: l.v.city, aboard: l.v.aboard, style: l.v.style, hour: l.v.hour, weather: l.v.weather, nets: l.v.nets, line: l.v.line, land: l.v.land, folk: l.v.nearby.flatMap((x) => (x.who ? [x.who] : [])), me: l.v.look, span: span.current }, t, l.pick); }}
        onHit={choose}
      />
      <div className="panel-body list trip-body rf-body">
        <Van {...p} />
        {n ? null : says}
        <div className="trip-cols">
          <div className="trip-side">
            <section>
              <span className="label">{v.aboard ? "Le reti a bordo" : "Le reti qui intorno"}</span>
              <div className="rf-list">
                {v.nets.map((x, i) => (
                  <div key={x.key} className="rf-fold">
                    <button aria-pressed={x.key === pick} className={`rf-sig wrap ${x.key === pick ? "on" : ""}`} onClick={() => choose(x.key)}>
                      <span className="rf-num">{i + 1}</span>
                      <span className="rf-grow">
                        <b translate="no" data-i18n="off">{x.ssid}</b>
                        <small className="faint">{x.owner ?? (x.kind === "pubblica" ? "del comune" : "di bordo")}</small>
                      </span>
                      {x.job ? <span className="chip violet">incarico</span> : null}
                      {x.inside ? <span className="chip cyan">sei dentro</span> : null}
                      <span className="chip rf-sec" style={{ color: SEC_C[x.sec], borderColor: SEC_C[x.sec] }}>{SECS[x.sec].label}</span>
                      <Bars n={x.bars} />
                    </button>
                    {!wide && x.key === pick ? detail : null}
                  </div>
                ))}
              </div>
            </section>
          </div>
          <div className="trip-side">
            {wide ? detail ?? <p className="dim rf-empty">Scegli una rete, dalla strada o dall'elenco. Il colore dice quanto è chiusa: verde aperta, rosso quasi impossibile.</p> : null}
            <Meters v={v} />
            <Dossier {...p} />
            {v.bridges.length ? (
              <section>
                <span className="label">I tuoi ponti</span>
                {v.bridges.map((b) => (
                  <div key={b.ssid + b.city} className="spread">
                    <span>
                      <b translate="no" data-i18n="off">{b.ssid}</b> <span className="faint">{b.city}</span>
                    </span>
                    <Until at={b.until} off={p.off} />
                  </div>
                ))}
                <small className="faint">Ogni ponte rallenta del 4% chi segue le tue tracce.</small>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
function Net({ n, v, act, says }: { n: NetRow; v: RadioView; act: Act; says: ReactNode }) {
  return (
    <section className="trip-ticket rf-net">
      <div className="spread">
        <b translate="no" data-i18n="off">{n.ssid}</b>
        <span className="faint">
          <span>{`canale ${n.ch}`}</span> · <span>{n.clients === 1 ? "una persona collegata" : n.clients ? `${n.clients} persone collegate` : "nessuno collegato"}</span>
        </span>
      </div>
      <p className="rf-note">
        <b style={{ color: SEC_C[n.sec] }}>{SECS[n.sec].label}</b> <span className="dim">{SECS[n.sec].what}</span>
      </p>
      {n.who ? <WhoCard p={n.who} onClick={() => openPerson(n.who!.id)} /> : null}
      {n.shop && !v.aboard ? (
        <button className="btn small rf-go" onClick={() => (sfx.click(), openShop(v.city, n.shop!))}>
          Entra in bottega
        </button>
      ) : null}
      {says}
      {n.dict ? <Word key={`${n.key}:${n.dict.tries}`} n={n} act={act} /> : null}
      {n.acts.length ? (
        <div className="who-acts rf-acts">
          {n.acts.map((x) => (
            <button key={x.id} className="btn" disabled={Boolean(x.why) || v.charge < NET_ACTS[x.id].bat} onClick={() => void act("net", { key: n.key, act: x.id })}>
              <span>{NET_ACTS[x.id].label}</span>
              <small className="faint">{x.why ?? NET_ACTS[x.id].what}</small>
              <small>
                {NET_ACTS[x.id].bat ? <span className="t-green">{`batteria −${NET_ACTS[x.id].bat}`}</span> : <span className="faint">non consuma</span>}
                {NET_ACTS[x.id].expo ? <> · <span className="t-red">si nota</span></> : null}
              </small>
            </button>
          ))}
        </div>
      ) : null}
      {n.heard && !n.inside && n.sec === "wep" ? <Meter label="Ascoltati" v={n.heard} max={100} tone="cyan" note={`${Math.round(n.heard)}%`} /> : null}
      {n.inside ? (
        <>
          <span className="label">Che cosa c'è dentro</span>
          {n.devs.length ? n.devs.map((d) => <Dev key={d.id} d={d} onPick={(o) => void act("device", { key: n.key, dev: d.id, opt: o })} />) : <p className="dim">Solo telefoni, e nessuno che ascolti.</p>}
          {n.job ? <small className="faint">Quello che trovi qui finisce nel rapporto.</small> : (
            <div className="who-acts rf-acts">
              <button className="btn" disabled={n.told} onClick={() => void act("tell", { key: n.key })}>
                <span>Avvisa chi la usa</span>
                <small className="faint">{n.told ? "lo sanno già" : "come sei entrato, e come si chiude"}</small>
              </button>
              {v.aboard ? null : (
                <button className="btn" disabled={n.bridge} onClick={() => void act("bridge", { key: n.key })}>
                  <span>Lascia un ponte</span>
                  <small className="faint">{n.bridge ? "c'è già" : "per un giorno, tracce più lente"}</small>
                </button>
              )}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
const Dev = ({ d, onPick }: { d: DevRow; onPick: (o: string) => void }) => (
  <div className={`rf-dev ${d.done ? "done" : ""}`}>
    <RIcon id={`d:${d.kind}`} />
    <div className="rf-grow">
      <span className="spread">
        <b>{d.label}</b>
        {d.flaw ? <span className="chip red">{d.flaw}</span> : null}
      </span>
      <small className="dim">{d.text}</small>
      {d.done ? <small className="faint">ci hai già messo le mani</small> : <Choices l={d.opts} onPick={onPick} />}
    </div>
  </div>
);
/** La parola d'ordine, a pezzi: una radice, una coda, il modo di scriverla. */
function Word({ n, act }: { n: NetRow; act: Act }) {
  const d = n.dict!;
  const last = d.past.at(-1);
  const [r, setR] = useState(last?.ok[0] ? last.r : -1);
  const [a, setA] = useState(last?.ok[1] ? last.a : -1);
  const [s, setS] = useState(last?.ok[2] ? last.s : -1);
  const no = (k: 0 | 1 | 2, i: number) => d.past.some((x) => [x.r, x.a, x.s][k] === i && !x.ok[k]);
  const yes = (k: 0 | 1 | 2, i: number) => d.past.some((x) => [x.r, x.a, x.s][k] === i && x.ok[k]);
  const row = (k: 0 | 1 | 2, name: string, l: string[], v: number, set: (i: number) => void, raw: boolean) => (
    <div className="rf-row">
      <span className="rf-lab">{name}</span>
      {l.map((x, i) => (
        <button key={i} className={`btn small ${v === i ? "on" : ""} ${yes(k, i) ? "yes" : no(k, i) ? "no" : ""}`} disabled={no(k, i)} onClick={() => (sfx.key(), set(i))}>
          {raw ? <span translate="no" data-i18n="off">{x || "—"}</span> : <span>{x}</span>}
        </button>
      ))}
    </div>
  );
  const ready = r >= 0 && a >= 0 && s >= 0;
  return (
    <div className="rf-word">
      <span className="spread">
        <span className="label">La parola d'ordine</span>
        <span className={d.tries <= 1 ? "t-red" : "faint"}>{d.tries === 1 ? "ultimo tentativo" : `${d.tries} tentativi`}</span>
      </span>
      {d.clue ? <p className="rf-note t-cyan"><span>{d.clue}</span></p> : null}
      {row(0, "Parola", d.roots, r, setR, true)}
      {row(1, "Coda", d.adds, a, setA, true)}
      {row(2, "Scritta", d.styles, s, setS, false)}
      <div className="spread">
        <code className="rf-try" translate="no" data-i18n="off">{ready ? wordOf(d.roots[r]!, d.adds[a]!, s) : "•".repeat(d.len)}</code>
        <button className="btn primary" disabled={!ready} onClick={() => void act("word", { key: n.key, r, a, s })}>
          Prova
        </button>
      </div>
    </div>
  );
}
/** Il giro dell'isolato, e la mappa radio della città che si riempie. */
function Dossier({ v, act }: P) {
  const { pts, why } = v.dossier;
  return (
    <section>
      <span className="label">{`L'etere di ${v.city}`}</span>
      <Meter label="Dossier" v={pts} max={DOSSIER_AT} tone="violet" note={pts >= DOSSIER_AT ? "completo" : `${pts} su ${DOSSIER_AT}`} />
      <div className="who-acts rf-acts">
        <button className="btn" disabled={Boolean(v.scanWhy) || v.charge < 5} onClick={() => void act("scan")}>
          <span>{v.aboard ? "Ascolta le reti che passano" : "Fai il giro dell'isolato"}</span>
          <small className="faint">{v.scanWhy ?? "si conta, si segna, non si tocca niente"}</small>
        </button>
      </div>
      {pts >= DOSSIER_AT ? (
        why ? <small className="faint">{why}</small> : (
          <div className="who-acts rf-acts">
            <button className="btn" onClick={() => void act("dossier", { what: "vendi" })}>
              <span>Vendilo</span>
              <small className="faint">chi compra non dice perché</small>
            </button>
            <button className="btn" onClick={() => void act("dossier", { what: "stampa" })}>
              <span>Dallo a un giornale</span>
              <small className="faint">domani ne parla tutta la città</small>
            </button>
            <button className="btn" onClick={() => void act("dossier", { what: "citta" })}>
              <span>Portalo in municipio</span>
              <small className="faint">qualcuno chiuderà le porte aperte</small>
            </button>
          </div>
        )
      ) : <small className="faint">Registrare segnali, entrare nelle reti e girare con lo zaino acceso riempie la mappa radio della città.</small>}
    </section>
  );
}

// ------------------------------------------------------------------ gli aggeggi vicini
const HOP_C = ["#ff4a62", "#ff9a3a", "#ffe03a", "#5af05a", "#3ae0d8", "#4a90ff", "#a86aff", "#ff5ad0"];
function Near(p: P & { clear: () => void }) {
  const { v, act, says, clear } = p;
  const [pick, setPick] = useState<string | null>(null);
  const wide = useWide();
  const x = v.nearby.find((q) => q.key === pick) ?? null;
  const live = useRef({ v, pick });
  live.current = { v, pick };
  const choose = (id: string) => { if (v.hop) return; sfx.click(), clear(), setPick((q) => (q === id ? null : id)); };
  useEffect(() => { if (v.hop) setPick(v.hop.key); }, [v.hop]);
  const detail = x ? (
    <section className="trip-ticket rf-net">
      <div className="rf-dev">
        <RIcon id={`p:${x.kind}`} />
        <div className="rf-grow">
          <span className="spread">
            <b>{x.label}</b>
            {x.flaw ? <span className="chip red">{x.flaw}</span> : null}
          </span>
          <small className="faint">
            <span translate="no" data-i18n="off">{x.name}</span> · <span>{`a ${x.dist} metri`}</span>
          </small>
        </div>
      </div>
      {x.who && x.who.name ? <WhoCard p={x.who} onClick={() => openPerson(x.who!.id)} /> : x.who ? (
        <div className="rf-dev">
          <FaceImg face={x.who.face} />
          <small className="faint">qualcuno che non conosci</small>
        </div>
      ) : x.job ? null : <small className="faint">Di qualcuno che passa. Fra poco non ci sarà più.</small>}
      {says}
      {v.hop?.key === x.key ? <HopGame seq={v.hop.seq} until={v.hop.until} off={p.off} onDone={(seq) => void act("hop", { seq })} /> : x.paired ? (
        <>
          <p className="rf-note"><span>{x.text}</span></p>
          {x.done ? <small className="faint">ci hai già messo le mani</small> : <Choices l={x.opts} onPick={(o) => void act("pocket", { key: x.key, opt: o })} />}
        </>
      ) : (
        <button className="btn primary" disabled={x.shut || v.charge < 3} onClick={() => void act("pair", { key: x.key })}>
          <span>Abbinati</span>
          <small>{x.shut ? "si è insospettito: riprova più tardi" : "salta di canale: guarda la sequenza, poi ripetila"}</small>
        </button>
      )}
    </section>
  ) : null;
  return (
    <>
      <Stage
        h={NEAR_H}
        need={276}
        width={() => NEAR_W}
        focus={x ? nearAt(x)[0] : NEAR_W / 2}
        label={v.aboard ? "Chi viaggia con te, e gli aggeggi che ha addosso" : "La piazza: chi c'è, e gli aggeggi che ha in tasca"}
        draw={(g, _w, t) => { const l = live.current; return drawNear(g, { city: l.v.city, aboard: l.v.aboard, hour: l.v.hour, weather: l.v.weather, rows: l.v.nearby, me: l.v.look }, t, l.pick); }}
        onHit={choose}
      />
      <div className="panel-body list trip-body rf-body">
        <Van {...p} />
        {x ? null : says}
        <div className="trip-cols">
          <div className="trip-side">
            <section>
              <span className="label">A portata di mano</span>
              <div className="rf-list">
                {v.nearby.length ? v.nearby.map((q) => (
                  <div key={q.key} className="rf-fold">
                    <button aria-pressed={q.key === pick} disabled={Boolean(v.hop) && v.hop!.key !== q.key} className={`rf-sig ${q.key === pick ? "on" : ""}`} onClick={() => choose(q.key)}>
                      <RIcon id={`p:${q.kind}`} k={1.5} />
                      <span className="rf-grow">
                        <b translate="no" data-i18n="off">{q.name}</b>
                        <small className="faint">
                          <span>{q.label}</span> · <span>{`a ${q.dist} metri`}</span>
                        </small>
                      </span>
                      {q.job ? <span className="chip violet">incarico</span> : null}
                      {q.paired ? <span className="chip cyan">abbinato</span> : q.shut ? <span className="chip red">chiuso</span> : null}
                    </button>
                    {!wide && q.key === pick ? detail : null}
                  </div>
                )) : <p className="dim">In giro non c'è nessuno, o tengono tutto spento.</p>}
              </div>
            </section>
          </div>
          <div className="trip-side">
            {wide ? detail ?? <p className="dim rf-empty">Tocca un fumetto, o scegli dall'elenco. Chi conosci lo riconosci; gli altri sono solo facce, e nomi che si sono dati i loro aggeggi.</p> : null}
            <Meters v={v} />
          </div>
        </div>
      </div>
    </>
  );
}
/** Otto canali, una sequenza da rifare: si guarda, si ascolta, si ripete. */
function HopGame({ seq, until, off, onDone }: { seq: number[]; until: number; off: number; onDone: (s: number[]) => void }) {
  const [lit, setLit] = useState(-1);
  const [mine, setMine] = useState<number[] | null>(null);
  const sent = useRef(false);
  const play = useCallback(() => {
    setMine(null);
    const all: number[] = [];
    seq.forEach((c, i) => {
      all.push(window.setTimeout(() => (setLit(c), sfx.hop(c)), 500 + i * 560));
      all.push(window.setTimeout(() => setLit(-1), 500 + i * 560 + 380));
    });
    all.push(window.setTimeout(() => setMine([]), 500 + seq.length * 560));
    return () => all.forEach((t) => window.clearTimeout(t));
  }, [seq]);
  useEffect(() => play(), [play]);
  const tap = (i: number) => {
    if (!mine || sent.current) return;
    sfx.hop(i), setLit(i), window.setTimeout(() => setLit(-1), 160);
    const l = [...mine, i];
    setMine(l);
    if (l.length === seq.length) (sent.current = true), window.setTimeout(() => onDone(l), 260);
  };
  return (
    <div className="rf-hop">
      <span className="spread">
        <b>{mine ? "Tocca a te" : "Guarda i canali"}</b>
        <Until at={until} off={off} />
      </span>
      <div className="rf-pads">
        {Array.from({ length: HOPS }, (_, i) => (
          <button key={i} aria-label={`canale ${i + 1}`} disabled={!mine} className={lit === i ? "lit" : ""} style={{ ["--c" as string]: HOP_C[i] }} onClick={() => tap(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      <span className="rf-steps" aria-hidden="true">{seq.map((_, i) => <i key={i} className={mine && i < mine.length ? "on" : ""} />)}</span>
    </div>
  );
}

// ------------------------------------------------------------------ il banco
function Bench(p: P) {
  const { v, act, says } = p;
  return (
    <div className="panel-body list trip-body rf-body">
      <Van {...p} />
      {says}
      <div className="trip-cols">
        <div className="trip-side">
          {v.puzzle ? <Raster key={v.puzzle.tape} z={v.puzzle} skin={v.gear.skin} act={act} /> : null}
          <section>
            <span className="label">I nastri</span>
            {v.tapes.length ? v.tapes.map((t) => (
              <div key={t.id} className={`rf-tape ${t.done ? "done" : ""}`}>
                <span className="spread">
                  <b className="cap">{t.label}</b>
                  <span className={gradeTone(t.q)}>{`${Math.round(t.q)}%`}</span>
                </span>
                <small className="faint">{t.city}</small>
                {t.text ? <small className="dim">{t.text}</small> : null}
                {t.kind === "immagine" && !t.done && v.puzzle?.tape !== t.id ? (
                  <button className="btn small" onClick={() => void act("decode", { tape: t.id })}>
                    Metti sul banco
                  </button>
                ) : null}
                {t.clone && !t.done ? (
                  <button className="btn small" disabled={v.blanks < 1 || t.n < t.need} onClick={() => void act("clone", { id: t.id })}>
                    <span>Fanne una copia</span>
                    <small className="faint">{t.n < t.need ? `sentito ${t.n} volte su ${t.need}: il codice cambia ogni volta` : v.blanks < 1 ? "ti serve un supporto vuoto" : "consuma un supporto vuoto"}</small>
                  </button>
                ) : null}
              </div>
            )) : <p className="dim">Nessun nastro. Le registrazioni riuscite finiscono qui.</p>}
          </section>
          <Rig {...p} />
        </div>
        <div className="trip-side">
          <section>
            <span className="spread">
              <span className="label">Le copie</span>
              <small className="faint">{v.blanks === 1 ? "un supporto vuoto" : v.blanks ? `${v.blanks} supporti vuoti` : "nessun supporto vuoto"}</small>
            </span>
            {v.clones.length ? v.clones.map((c) => (
              <div key={c.id} className="rf-dev">
                <RIcon id={`c:${c.what}`} />
                <div className="rf-grow">
                  <span className="spread">
                    <b>{c.label}</b>
                    <Until at={c.until} off={p.off} />
                  </span>
                  <small className="faint">
                    <span>{c.sub}</span> · <span>{c.city}</span> · <span>{c.uses === 1 ? "un uso" : `${c.uses} usi`}</span>
                  </small>
                  <small className="dim">{c.text}</small>
                  {c.why ? <small className="t-amber">{c.why}</small> : <Choices l={c.opts} onPick={(o) => void act("use", { id: c.id, opt: o })} />}
                  <button className="btn small rf-drop" onClick={() => void act("drop", { id: c.id })}>
                    Butta via
                  </button>
                </div>
              </div>
            )) : <p className="dim">Telecomandi, tessere, badge: quello che trasmette un codice si può copiare, con una registrazione abbastanza pulita e un supporto vuoto.</p>}
          </section>
          <Kit {...p} />
        </div>
      </div>
    </div>
  );
}
/** L'immagine arrivata a righe: si cerca la larghezza giusta, poi si dice che cos'è. */
function Raster({ z, skin, act }: { z: Puzzle; skin: string; act: Act }) {
  const [w, setW] = useState(ROW_MIN);
  const [pic, setPic] = useState<string | null>(null);
  const live = useRef({ w });
  live.current = { w };
  const set = (n: number) => (sfx.dial(), setW(Math.max(ROW_MIN, Math.min(ROW_MAX, n))));
  return (
    <section className="trip-ticket">
      <span className="spread">
        <b>Un'immagine, a pezzi</b>
        <span className={z.tries <= 1 ? "t-red" : "faint"}>{z.tries === 1 ? "ultimo tentativo" : `${z.tries} tentativi`}</span>
      </span>
      <small className="dim">I puntini sono arrivati in fila, senza dire dove si va a capo. Trova la larghezza giusta, e le righe si allineano.</small>
      <Stage h={RASTER_H} need={RASTER_W} width={() => RASTER_W} fixed label="L'immagine da mettere in riga" draw={(g, _w, t) => (drawRaster(g, z.bits, live.current.w, skin, t), [])} />
      <label className="rf-slide">
        <span>Larghezza</span>
        <button className="btn small" aria-label="Più stretta" onClick={() => set(w - 1)}>−</button>
        <input type="range" min={ROW_MIN} max={ROW_MAX} value={w} onChange={(e) => set(Number(e.target.value))} aria-label="Larghezza della riga" />
        <button className="btn small" aria-label="Più larga" onClick={() => set(w + 1)}>+</button>
        <b className="rf-mhz">{w}</b>
      </label>
      <div className="rf-picks">
        {z.opts.map((o) => (
          <button key={o} className={`btn ${pic === o ? "on" : ""}`} onClick={() => (sfx.click(), setPic(o))}>
            <Pic id={o} skin={skin} />
            <small>{PICS[o]}</small>
          </button>
        ))}
      </div>
      <button className="btn primary" disabled={!pic} onClick={() => void act("decode", { tape: z.tape, width: w, pic })}>
        <span>{pic ? `È ${PICS[pic]}` : "Che cos'è?"}</span>
        <small>{pic ? `con le righe larghe ${w}` : "scegli una delle quattro figure"}</small>
      </button>
    </section>
  );
}
/** Le antenne, una per ogni banda che si vuole sentire bene, e l'aspetto della stazione. */
function Rig({ v, act, ctx }: P) {
  const cr = ctx.state.me.credits;
  const g = v.gear;
  const price = (n: number) => Math.round(n * (v.disc ? 0.85 : 1));
  return (
    <section>
      <span className="label">Le antenne</span>
      <div className="rf-ants">
        {ANT_IDS.map((a: Ant) => {
          const own = g.ants.includes(a);
          const on = g.ant === a;
          const best = [...BAND_IDS].sort((x, y) => ANTS[a].k[y] - ANTS[a].k[x])[0]!;
          return (
            <button key={a} className={`btn rf-ant ${on ? "on" : ""}`} disabled={!own && cr < price(ANTS[a].cost)} onClick={() => void act(own ? "set" : "buy", own ? { ant: a } : { what: "ant", id: a })}>
              <RIcon id={`a:${a}`} k={1.5} />
              <span className="rf-grow">
                <b>{ANTS[a].label}</b>
                <small className="faint">{ANTS[a].what}</small>
                <small>
                  {on ? <span className="t-green">montata</span> : own ? <span>montala</span> : <span className="t-amber">{fmtCr(price(ANTS[a].cost))}</span>} · <span>{`dà il meglio in: ${BANDS[best].label}`}</span>
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <button className="btn" disabled={v.blanks >= BLANK_MAX || cr < price(BLANK_COST)} onClick={() => void act("buy", { what: "blank" })}>
        <span>Compra un supporto vuoto</span>
        <small className="t-amber">{v.blanks >= BLANK_MAX ? "ne hai già abbastanza" : fmtCr(price(BLANK_COST))}</small>
      </button>
      <span className="label">I colori</span>
      <div className="rf-row" role="group" aria-label="I colori della cascata">
        {Object.entries(SKINS).map(([id, n]) => (
          <button key={id} className={`btn small rf-skin ${g.skin === id ? "on" : ""}`} onClick={() => void act("set", { skin: id })}>
            <i aria-hidden="true" style={{ background: `linear-gradient(90deg, ${[0, 3, 6, 9, 11].map((q) => `#${SKIN[id]![q]!.toString(16).padStart(6, "0")}`).join(", ")})` }} />
            <span>{n}</span>
          </button>
        ))}
      </div>
      <div className="rf-row" role="group" aria-label="La scocca della radio">
        {Object.entries(BODIES).map(([id, n]) => (
          <button key={id} className={`btn small ${g.body === id ? "on" : ""}`} onClick={() => void act("set", { body: id })}>
            <span>{n}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
/** Gli strumenti: ogni pezzo cambia quello che si riesce a sentire. */
function Kit({ v, act, ctx }: P) {
  const cr = ctx.state.me.credits;
  const g = v.gear;
  const price = (n: number) => Math.round(n * (v.disc ? 0.85 : 1));
  const row = (what: string, name: string, icon: string, l: { label: string; cost: number; what?: string }[], cur: number, sub: (i: number) => ReactNode) => {
    const next = l[cur + 1];
    return (
      <div className="rf-dev">
        <RIcon id={`${icon}:${cur}`} />
        <div className="rf-grow">
          <span className="spread">
            <b>{l[cur]!.label}</b>
            <small className="faint">{name}</small>
          </span>
          <small className="dim">{sub(cur)}</small>
          {next ? (
            <button className="btn small rf-up" disabled={cr < price(next.cost)} onClick={() => void act("buy", { what, id: String(cur + 1) })}>
              <span>{`Passa a: ${next.label}`}</span>
              <small>
                <span className="t-amber">{fmtCr(price(next.cost))}</span> · <span>{sub(cur + 1)}</span>
              </small>
            </button>
          ) : <small className="t-green">di meglio non se ne trova</small>}
        </div>
      </div>
    );
  };
  return (
    <section>
      <span className="spread">
        <span className="label">Gli strumenti</span>
        {v.disc ? <button className="btn small" onClick={() => (sfx.click(), openShop(v.city, "tv"))}>C'è un negozio di elettronica: −15%</button> : null}
      </span>
      {row("rx", "ricevitore", "r", RXS, g.rx, (i) => <span>{RXS[i]!.what}</span>)}
      {row("bat", "energia", "b", BATS, g.bat, (i) => <span>{`capienza ${BATS[i]!.cap}`}</span>)}
      {row("card", "per le reti", "k", CARDS, g.card, (i) => <span>{`vede ${CARDS[i]!.nets} reti, ${CARDS[i]!.tries} tentativi`}</span>)}
      {row("dongle", "per gli aggeggi vicini", "n", DONGLES, g.dongle, (i) => <span>{DONGLES[i]!.slack ? DONGLES[i]!.slack === 1 ? `ne vede ${DONGLES[i]!.near}, perdona un errore` : `ne vede ${DONGLES[i]!.near}, perdona ${DONGLES[i]!.slack} errori` : `ne vede ${DONGLES[i]!.near}`}</span>)}
    </section>
  );
}

// ------------------------------------------------------------------ gli incarichi
function Jobs(p: P & { go: (t: Tab) => void }) {
  const { v, act, says, ctx } = p;
  return (
    <div className="panel-body list trip-body rf-body">
      <Van {...p} />
      {says}
      <div className="trip-cols">
        <div className="trip-side">
          {v.job ? <Job j={v.job} {...p} /> : null}
          <section>
            <span className="spread">
              <span className="label">{v.job ? "Altri incarichi" : "Chi ti vuole assumere"}</span>
              <small className="faint">{repName(v.rep)}</small>
            </span>
            <Meter label="Reputazione" v={v.rep} max={100} tone="green" note={`${v.rep} su 100`} />
            {v.offers.length ? v.offers.map((j) => (
              <div key={j.id} className="rf-tape">
                <JobHead j={j} />
                <button className="btn small" disabled={Boolean(j.why)} onClick={() => void act("job", { id: j.id })}>
                  <span>Accetta</span>
                  <small>
                    {j.why ? <span className="faint">{j.why}</span> : <><span className="t-amber">{fmtCr(j.pay)}</span> · <span>{`hai ${j.hours} ore`}</span></>}
                  </small>
                </button>
              </div>
            )) : <p className="dim">{v.aboard ? "Gli incarichi si prendono in città, a voce e con un foglio firmato." : `Per oggi qui basta: al massimo ${JOBS_DAY} al giorno. Domani, o in un'altra città.`}</p>}
          </section>
        </div>
        <div className="trip-side">
          <Fox {...p} />
          <Numbers v={v} act={act} ctx={ctx} />
          <Licence {...p} />
        </div>
      </div>
    </div>
  );
}
const JobHead = ({ j }: { j: JobRow }) => (
  <>
    <div className="rf-dev">
      {j.who ? <FaceImg face={j.who.face} /> : <RIcon id="d:archivio" k={1.5} />}
      <div className="rf-grow">
        <b className="cap">{j.client}</b>
        <small className="dim">{j.what}</small>
      </div>
    </div>
    <ul className="rf-tasks">
      {j.tasks.map((t, i) => (
        <li key={i} className={t.done ? "done" : ""}>
          <span>{t.text}</span>
        </li>
      ))}
    </ul>
    <small className={j.broken ? "t-red" : "t-amber"}>
      <span>{j.broken ? "Patto infranto:" : "Il patto:"}</span> <span>{RULES[j.rule]}</span>
    </small>
  </>
);
function Job({ j, v, act, off }: P & { j: JobRow }) {
  const [ans, setAns] = useState<Record<string, number>>({});
  const [sure, setSure] = useState(false);
  const done = j.tasks.filter((t) => t.done).length;
  const here = v.city === j.city && !v.aboard;
  return (
    <section className="trip-ticket">
      <span className="spread">
        <span className="label">Il tuo incarico</span>
        <span>
          <span className="t-amber">{fmtCr(j.pay)}</span> · {j.until ? <Until at={j.until} off={off} /> : null}
        </span>
      </span>
      <JobHead j={j} />
      {here ? null : <small className="t-amber">{`Il lavoro è a ${j.city}.`}</small>}
      {v.quiz && done ? (
        <>
          <span className="label">Il rapporto</span>
          <small className="dim">{done < j.tasks.length ? "Puoi consegnarlo anche così, ma vale meno. Per ogni difetto trovato, scegli il rimedio." : "Per ogni difetto trovato, scegli il rimedio."}</small>
          {v.quiz.map((q) => (
            <div key={q.id} className="rf-quiz">
              <b>{q.title}</b>
              {q.opts.map((o, i) => (
                <button key={i} className={`btn small ${ans[q.id] === i ? "on" : ""}`} onClick={() => (sfx.click(), setAns((a) => ({ ...a, [q.id]: i })))}>
                  <span>{o}</span>
                </button>
              ))}
            </div>
          ))}
          <button className="btn primary" disabled={!here || v.quiz.some((q) => ans[q.id] === undefined)} onClick={() => void act("report", { ans })}>
            Consegna il rapporto
          </button>
        </>
      ) : null}
      <button className="btn small rf-drop" onClick={() => (sure ? void act("quit") : (sfx.click(), setSure(true)))}>
        {sure ? "Sicuro? Chi ti ha assunto se ne ricorderà" : "Rinuncia all'incarico"}
      </button>
    </section>
  );
}
/** La caccia alla volpe: si prende la direzione da più punti, poi si dice dov'è. */
function Fox({ v, act }: P) {
  const f = v.fox;
  const [cur, setCur] = useState<[number, number] | null>(null);
  const [mode, setMode] = useState<"punta" | "cerca">("punta");
  const live = useRef({ v, cur, mode });
  live.current = { v, cur, mode };
  const name = cur ? `${"ABCDEFGHIJKL"[cur[0]]}${cur[1] + 1}` : "";
  const m = f && f.left <= 0 ? "cerca" : mode;
  return (
    <section className="trip-ticket">
      <span className="spread">
        <b>La caccia alla volpe</b>
        {f && !f.over ? <span className="faint">{f.left === 1 ? "ancora un rilevamento" : f.left > 0 ? `ancora ${f.left} rilevamenti` : "rilevamenti finiti: ora indovina"}</span> : null}
      </span>
      {f ? <small className="dim">{f.text}</small> : <small className="dim">Qualcosa trasmette, da qualche parte in città. Da ogni punto l'antenna dice solo la direzione: dove le direzioni si incrociano, lì sta la volpe.</small>}
      {f ? (
        <Stage
          h={MAP_H}
          need={330}
          width={() => MAP_W}
          label="La città dall'alto, divisa in quadrati, con le direzioni già prese"
          draw={(g, _w, t) => { const l = live.current; return drawFox(g, l.v.city, l.v.hour, l.v.fox, t, l.cur, l.mode); }}
          onHit={(_id, x, y) => { const c = cellAt(x, y); if (c && f && !f.over) sfx.click(), setCur(c); }}
        />
      ) : null}
      {f && !f.over ? (
        <>
          <div className="rf-row" role="group" aria-label="Che cosa fare nel quadrato">
            <button className={`btn small ${m === "punta" ? "on" : ""}`} disabled={f.left <= 0} onClick={() => (sfx.click(), setMode("punta"))}>
              Prendi la direzione
            </button>
            <button className={`btn small ${m === "cerca" ? "on" : ""}`} onClick={() => (sfx.click(), setMode("cerca"))}>
              Di' dov'è
            </button>
          </div>
          <button className="btn primary" disabled={!cur} onClick={() => cur && void act("fox", { what: m, x: cur[0], y: cur[1] })}>
            <span>{!cur ? "Tocca un quadrato della mappa" : m === "punta" ? `Ascolta da ${name}` : `È in ${name}`}</span>
            <small>{m === "punta" ? "da lontano l'errore è più largo" : "si può dire una volta sola"}</small>
          </button>
        </>
      ) : null}
      {f?.over ? <b className={f.over.d === 0 ? "t-green" : "t-amber"}>{f.over.d === 0 ? "Presa, proprio lì." : f.over.d === 1 ? "Mancata di un isolato." : `Mancata di ${f.over.d} isolati.`}</b> : null}
      {f?.choice ? (
        <>
          <p className="rf-note"><span>{f.choice.text}</span></p>
          <Choices l={f.choice.opts} onPick={(o) => void act("fox", { what: "scelta", opt: o })} />
        </>
      ) : null}
      {!f || (f.over && !f.choice) ? (
        <button className="btn" disabled={Boolean(v.foxWhy)} onClick={() => (setCur(null), setMode("punta"), void act("fox", { what: "via" }))}>
          <span>Comincia la caccia</span>
          <small className="faint">{v.foxWhy ?? "una al giorno, in ogni città"}</small>
        </button>
      ) : null}
    </section>
  );
}
/** La stazione dei numeri: cinque gruppi, uno per ascolto, poi un viaggio. */
function Numbers({ v, act, ctx }: { v: RadioView; act: Act; ctx: DeckCtx }) {
  const n = v.numbers;
  const got = n.got.filter(Boolean).length;
  return (
    <section>
      <span className="label">La stazione dei numeri</span>
      <div className="rf-groups" aria-label={`${got} gruppi su ${n.got.length}`}>
        {n.got.map((g, i) => (
          <code key={i} className={g ? "on" : ""} translate="no" data-i18n="off">{g ?? "·····"}</code>
        ))}
      </div>
      <small className="dim">{n.done ? "Per questa settimana il mistero è risolto. Lunedì la voce ricomincia." : n.city ? `Messi in fila, i gruppi dicono una città: ${n.city}.` : "Una voce legge cifre sulle onde corte, di notte e di giorno. Ogni settimana, cinque gruppi: servono tutti."}</small>
      {n.city && !n.done ? n.here ? (
        <button className="btn primary" onClick={() => void act("numbers")}>
          Vai a vedere
        </button>
      ) : (
        <button className="btn" onClick={() => openTravel(ctx)}>
          Guarda come arrivarci
        </button>
      ) : null}
    </section>
  );
}
/** La licenza da operatore, e le chiamate a chiunque risponda. */
function Licence({ v, act }: P) {
  const [ans, setAns] = useState<number[]>([]);
  const ex = v.exam;
  return (
    <section>
      <span className="label">{v.call ? "Il tuo nominativo" : "La licenza"}</span>
      {v.call ? (
        <>
          <b className="rf-call" translate="no" data-i18n="off">{v.call}</b>
          <button className="btn" disabled={Boolean(v.cqWhy) || v.charge < 6} onClick={() => void act("cq")}>
            <span>Chiama chiunque ascolti</span>
            <small className="faint">{v.cqWhy ?? "onde corte: di notte si arriva più lontano"}</small>
          </button>
          <small className="faint">{!v.qsl.length ? "Ancora nessuna cartolina di conferma." : v.qsl.length === 1 ? "Una cartolina di conferma nel diario." : `${v.qsl.length} cartoline di conferma nel diario.`}</small>
        </>
      ) : ex ? (
        <>
          <small className="dim">Cinque domande. Ne bastano quattro giuste.</small>
          {ex.map((q, i) => (
            <div key={i} className="rf-quiz">
              <b>{q.q}</b>
              {q.opts.map((o, j) => (
                <button key={j} className={`btn small ${ans[i] === j ? "on" : ""}`} onClick={() => { sfx.click(); const l = [...ans]; l[i] = j; setAns(l); }}>
                  <span>{o}</span>
                </button>
              ))}
            </div>
          ))}
          <button className="btn primary" disabled={ex.some((_, i) => ans[i] === undefined)} onClick={() => void act("exam", { ans }).then(() => setAns([]))}>
            Consegna il foglio
          </button>
        </>
      ) : (
        <>
          <small className="dim">Per ascoltare non serve niente. Per rispondere serve un nominativo, e per averlo c'è un esame.</small>
          <button className="btn" disabled={Boolean(v.examWhy)} onClick={() => void act("exam")}>
            <span>Dai l'esame</span>
            <small className="faint">{v.examWhy ?? "gratis: si può riprovare"}</small>
          </button>
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ il diario di stazione
function Log({ v, says }: P) {
  const b = v.book;
  const seen = Object.entries(v.seen).sort(([, p], [, q]) => BAND_IDS.indexOf(p.band) - BAND_IDS.indexOf(q.band) || p.label.localeCompare(q.label));
  const [open, setOpen] = useState<string | null>(null);
  const stats: [string, string][] = [
    ["Registrazioni", fmtN(b.rec)], ["Pulite almeno all'80%", fmtN(b.clean)], ["La più pulita", `${Math.round(b.best)}%`], ["Tempo in ascolto", `${fmtN(b.ms / 60_000)} min`],
    ["Immagini ricomposte", fmtN(b.pics)], ["Copie fatte", fmtN(b.clones)], ["Copie usate", fmtN(b.used)], ["Reti aperte", fmtN(b.nets)], ["Parole d'ordine trovate", fmtN(b.words)], ["Apparecchi toccati", fmtN(b.dev)],
    ["Aggeggi abbinati", fmtN(b.pair)], ["Persone avvisate", fmtN(b.told)], ["Reti contate in giro", fmtN(b.drive)], ["Incarichi consegnati", fmtN(b.jobs)], ["Rapporti perfetti", fmtN(b.perfect)], ["Compensi", fmtCr(b.paid)],
    ["Volpi prese", fmtN(b.fox)], ["Rilevamenti minimi", b.foxBest < 99 ? fmtN(b.foxBest) : "—"], ["Collegamenti via radio", fmtN(b.qso)], ["Il più lontano", b.far ? b.farCity : "—"], ["Dossier consegnati", fmtN(b.sold)], ["Volte che ti hanno cercato", fmtN(b.van)], ["Volte che ti hanno trovato", fmtN(b.caught)], ["Batteria consumata", fmtN(b.bat)],
  ];
  const top = Math.max(1, ...BAND_IDS.map((x) => b.bands[x] ?? 0));
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <div className="trip-cols">
        <div className="trip-side">
          <section>
            <span className="label">I numeri della stazione</span>
            <dl className="rf-stats">
              {stats.map(([k, x]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{x}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <span className="label">Dove ascolti di più</span>
            {BAND_IDS.map((x) => <Meter key={x} label={BANDS[x].label} v={b.bands[x] ?? 0} max={top} tone="cyan" note={fmtN(b.bands[x] ?? 0)} />)}
          </section>
          <section>
            <span className="label">Ultime annotazioni</span>
            {b.log.length ? b.log.map((l, i) => (
              <div key={i} className="spread rf-line">
                <span className={l.tone === "ok" ? "" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</span>
                <small className="faint">{l.city}</small>
              </div>
            )) : <p className="dim">Pagina bianca. Accendi, e ascolta.</p>}
          </section>
        </div>
        <div className="trip-side">
          <section>
            <span className="spread">
              <span className="label">I segnali riconosciuti</span>
              <small className="faint">{`${seen.length} su ${v.sigs}`}</small>
            </span>
            {seen.length ? BAND_IDS.filter((x) => seen.some(([, s]) => s.band === x)).map((x) => (
              <div key={x} className="rf-shelf">
                <small className="faint">{BANDS[x].label}</small>
                {seen.filter(([, s]) => s.band === x).map(([id, s]) => (
                  <button key={id} className={`btn small rf-known ${open === id ? "on" : ""}`} onClick={() => (sfx.click(), setOpen(open === id ? null : id))}>
                    <span className="spread">
                      <span className="cap">{s.label}</span>
                      <span className={gradeTone(s.best)}>{`${Math.round(s.best)}%`}</span>
                    </span>
                    {open === id ? (
                      <small className="dim">
                        <span>{s.hint}</span> <span className="faint">{s.n === 1 ? "sentito una volta" : `sentito ${s.n} volte`}</span>
                      </small>
                    ) : null}
                  </button>
                ))}
              </div>
            )) : <p className="dim">Ancora nessuno. Il primo si trova quasi sempre in VHF.</p>}
          </section>
          <section>
            <span className="spread">
              <span className="label">Le immagini dal cielo</span>
              <small className="faint">{`${v.pics.length} su ${PIC_IDS.length}`}</small>
            </span>
            <div className="rf-album">
              {PIC_IDS.map((x) => v.pics.includes(x) ? <Pic key={x} id={x} skin={v.gear.skin} label={PICS[x]} /> : <span key={x} className="rf-hole" aria-label="ancora da trovare">?</span>)}
            </div>
          </section>
          <section>
            <span className="spread">
              <span className="label">Le cartoline di conferma</span>
              <small className="faint">{`${v.qsl.length}`}</small>
            </span>
            {v.qsl.length ? <div className="rf-qsl">{[...v.qsl].reverse().map((c) => <Tiny key={c} w={QSL_W} h={QSL_H} k={1} paint={drawQsl} id={c} label={c} />)}</div> : <p className="dim">Arrivano da chi ti risponde, una per città. Prima serve la licenza.</p>}
          </section>
          {Object.keys(v.dossiers).length ? (
            <section>
              <span className="label">I dossier aperti</span>
              {Object.entries(v.dossiers).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([c, n]) => <Meter key={c} label={c} v={n} max={DOSSIER_AT} tone="violet" note={`${n} su ${DOSSIER_AT}`} />)}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
/** Dalle altre schermate: qualcuno cerca la tua antenna, o un incarico sta per scadere. */
export function RadioStrip({ radio, serverNow, onOpen }: { radio: NonNullable<RadioPulse>; serverNow: number; onOpen: () => void }) {
  const off = serverNow - Date.now();
  if (!radio.van || radio.van < serverNow) return null;
  return (
    <button className="trip-strip rf-strip" onClick={() => (sfx.click(), (lastTab = "spettro"), onOpen())}>
      <span className="t-amber">Qualcuno sta cercando la tua antenna</span>
      <Until at={radio.van} off={off} />
    </button>
  );
}
export type { NearRow };
