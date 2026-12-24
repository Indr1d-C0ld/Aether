// I viaggi: la stazione con il tabellone, la carrozza con chi capita accanto, i dati portati in testa, l'album di quello che si è visto.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HOW, WEATHER, type How } from "../../../shared/crowd.ts";
import { NUM_LOCALE, fmtCr } from "../../../shared/rules.ts";
import {
  CLASSES, GRID, IMPLANTS, JOBS_DAY, KEYS, LINES, SHEET, SIGHTS, STYLES, STYLE_NAME, clsFare, sightById,
  type Book, type CardOpt, type Cls, type Dep, type Hint, type Kind, type PaxRow, type Style, type TravelPulse, type TravelView, type TripView,
} from "../../../shared/travel.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import type { Hit } from "../street-art.ts";
import { TH, TW, drawTrip, type SceneView } from "../travel-art.ts";
import { MODEL_H, MODEL_W, drawModel, kindOf } from "../travel-models.ts";
import { IC, drawRIcon } from "../radio-icons.ts";
import { CARD_H, CARD_W, ICON_PX, KEY_PX, drawIcon, drawKey, drawPostcard, drawSightCard } from "../travel-sights.ts";
import { ActBtn, FaceImg, Trust, WhoCard, openPerson, openRadio } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";

export type Say = { text: string; gains: string[]; bad: boolean };
type Act = (cmd: string, more?: Record<string, unknown>) => Promise<unknown>;
const KIND_NAME: Record<Kind, string> = { treno: "Treni", nave: "Navi", aereo: "Aerei" };
const GATE: Record<Kind, string> = { treno: "bin.", nave: "molo", aereo: "uscita" };
const TAG = { viaggio: "A bordo", controllo: "Controllo", fermata: "Alla fermata", corriere: "Nella tua testa" } as const;
const mins = (ms: number) => `${Math.max(1, Math.round(ms / 60_000))} min`;
export const fmtN = (n: number) => Math.round(n).toLocaleString(NUM_LOCALE);
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** Un disegno piccolo e fermo: un'icona, una chiave, una cartolina. */
export function Tiny({ w, h, k, paint, id, label }: { w: number; h: number; k: number; paint: (g: CanvasRenderingContext2D, id: string) => void; id: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => { const g = ref.current?.getContext("2d"); if (g) paint(g, id); }, 0);
    return () => window.clearTimeout(t);
  }, [id, paint]);
  return <canvas ref={ref} width={w} height={h} style={{ width: w * k, height: h * k }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
const Icon = ({ id }: { id: string }) => <Tiny w={ICON_PX} h={ICON_PX} k={2} paint={drawIcon} id={id} />;
const KeyImg = ({ id }: { id: string }) => <Tiny w={KEY_PX} h={KEY_PX} k={3} paint={drawKey} id={id} label={KEYS[id]} />;

/** Un conto alla rovescia che si aggiorna da solo. */
export function Until({ at, off }: { at: number; off: number }) {
  const [, beat] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => beat((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <b className="trip-clock">{mmss(at - Date.now() - off)}</b>;
}

/** La finestra sul viaggio: 480 × 270 punti, raddoppiati. Sul telefono si vede una parte della carrozza, e si trascina. */
function Scene({ view, off, onPick }: { view: SceneView; off: number; onPick: (id: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const live = useRef({ view, off });
  live.current = { view, off };
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => { const d = window.devicePixelRatio || 1; setK(el.clientWidth >= 620 ? 2 : Math.max(1, Math.round(d * 1.35) / d)); };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !k) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 66;
    let first = true;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < (still ? 4000 : rest) && !first) return;
      last = t;
      const a = performance.now();
      hits.current = drawTrip(g, live.current.view, Date.now() + live.current.off);
      if (first) {
        first = false;
        const me = hits.current.find((h) => h.id === "me");
        const el = wrap.current;
        if (me && el) el.scrollLeft = (me.x + me.w / 2) * k - el.clientWidth / 2;
        return; // la prima volta dipinge anche il paesaggio: non dice quanto è veloce il telefono
      }
      rest = Math.max(66, (performance.now() - a) * 2.6);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [k]);
  const find = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * TW;
    const y = ((e.clientY - r.top) / r.height) * TH;
    return hits.current.find((h) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h)?.id ?? null;
  };
  return (
    <div className="trip-scene" ref={wrap}>
      <canvas
        ref={canvas}
        width={TW}
        height={TH}
        style={{ width: TW * (k || 1), height: TH * (k || 1) }}
        role="img"
        aria-label="Il viaggio visto di lato: il paesaggio che scorre e chi c'è a bordo"
        onMouseMove={(e) => (e.currentTarget.style.cursor = find(e) ? "pointer" : "default")}
        onClick={(e) => {
          const h = find(e);
          if (h) onPick(h);
        }}
      />
    </div>
  );
}

export const useWide = () => {
  const [w, setW] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 900px)");
    const on = () => setW(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return w;
};
export function Says({ s }: { s: Say | null }) {
  if (!s || (!s.text && !s.gains.length)) return null;
  return (
    <div className={`who-says ${s.bad ? "t-red" : ""}`} aria-live="polite">
      <span className="cap">{s.text.split("\n").map((x, i) => <Fragment key={i}>{i ? <br /> : null}{x}</Fragment>)}</span>
      {s.gains.length ? <Gains l={s.gains} /> : null}
    </div>
  );
}
export const Gains = ({ l }: { l: string[] }) => (
  <span className="block-gains">
    {l.map((g, i) => (
      <span key={i} className="chip amber">
        {g}
      </span>
    ))}
  </span>
);

export function TravelPanel({ ctx, toStreet }: { ctx: DeckCtx; toStreet: (city: string) => void }) {
  const [v, setV] = useState<TravelView | null>(null);
  const [off, setOff] = useState(0);
  const [says, setSays] = useState<Say | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ dep: string; to: string; cls: Cls } | null>(null);
  const [keys, setKeys] = useState<string[] | null>(null);
  const take = useCallback((t: TravelView) => (setV(t), setOff(t.now - Date.now())), []);
  const load = useCallback(async () => {
    const r = await net.do("travel", { cmd: "view" }, true);
    if (r.ok) take(r.data as TravelView);
  }, [take]);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    const again = () => void load();
    window.addEventListener("aether:crowd", again);
    return () => (window.clearInterval(t), window.removeEventListener("aether:crowd", again));
  }, [load]);
  // si ricarica quando succede qualcosa: una fermata, un controllo, l'arrivo
  const next = v?.trip ? Math.min(v.trip.next, v.trip.card?.until ?? Infinity) : 0;
  useEffect(() => {
    if (!next) return;
    const t = window.setTimeout(() => void load(), Math.max(500, next - Date.now() - off + 350));
    return () => window.clearTimeout(t);
  }, [next, off, load, v]);
  const act: Act = async (cmd, more = {}) => {
    const r = await net.do("travel", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as Say & { says: string; travel: TravelView; key?: string[] };
    d.bad ? sfx.bad() : d.gains.length ? sfx.ok() : sfx.click();
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: d.bad } : null);
    if (d.key) setKeys(d.key);
    take(d.travel);
    return d;
  };
  const trip = v?.trip ?? null;
  const aboard = trip?.line ?? "";
  useEffect(() => setPick(null), [aboard]);
  // in stazione si guarda il mezzo che si sta scegliendo
  const dep = v ? (v.board.find((d) => d.id === plan?.dep) ?? v.board[0] ?? null) : null;
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const base = { city: v.at, hour: v.hour, at: v.now, weather: v.weather, me: v.look, pick };
  const scene: SceneView | null = trip
    ? { ...base, kind: trip.kind, style: trip.style, cls: trip.cls, trip, line: trip.line }
    : dep ? { ...base, kind: dep.kind, style: dep.style, cls: plan?.cls ?? "seconda", trip: null, line: dep.id } : null;
  const now = Date.now() + off;
  const sight = trip?.sight && !trip.sight.seen && now >= trip.sight.at - 1500 && now < trip.sight.until ? trip.sight : null;
  const tap = (id: string) => {
    if (id === "look") return void (sight ? act("look") : null);
    if (id === "me" || !trip) return;
    sfx.click();
    if (id.startsWith("mate:")) { const m = trip.mates.find((x) => `mate:${x.id}` === id); return void (m && !m.hailed ? act("hail", { id: m.id }) : null); }
    setSays(null), setPick((p) => (p === id ? null : id));
  };
  return (
    <div className="panel trip">
      <div className="panel-head">
        {trip ? (
          <span className="trip-title">
            <Icon id={trip.kind} />
            <b>{trip.name}</b>
          </span>
        ) : (
          <span className="trip-title">
            <b>{v.at}</b>
            <span className="faint">{v.at === v.home ? "sei a casa" : `casa è a ${v.home}`}</span>
          </span>
        )}
        <span className="faint trip-when">
          <span className="t-amber">{v.clock}</span> · <span>{WEATHER[v.weather]}</span>
        </span>
      </div>
      {scene ? <Scene key={trip ? `t${trip.start}` : "ferma"} view={scene} off={off} onPick={tap} /> : null}
      <div className="panel-body list trip-body">
        {trip ? (
          <Aboard t={trip} off={off} says={says} act={act} pick={pick} setPick={(p) => (sfx.click(), setSays(null), setPick(p))} sight={Boolean(sight)} cr={ctx.state.me.credits} toRadio={() => openRadio(ctx, "spettro")} />
        ) : (
          <Station v={v} dep={dep} plan={plan} setPlan={(p) => (sfx.click(), setPlan(p))} says={says} act={act} cr={ctx.state.me.credits} toStreet={toStreet} />
        )}
        <Head v={v} act={act} off={off} cr={ctx.state.me.credits} />
        <Album v={v} />
      </div>
      {keys ? <KeyCard keys={keys} onDone={() => (sfx.click(), setKeys(null))} /> : null}
    </div>
  );
}

// ------------------------------------------------------------------ in stazione
function Station({ v, dep, plan, setPlan, says, act, cr, toStreet }: { v: TravelView; dep: Dep | null; plan: { dep: string; to: string; cls: Cls } | null; setPlan: (p: { dep: string; to: string; cls: Cls }) => void; says: Say | null; act: Act; cr: number; toStreet: (c: string) => void }) {
  const cls = plan?.cls === "senza" && dep?.kind === "aereo" ? "seconda" : (plan?.cls ?? "seconda"); // su un aereo senza biglietto non si sale
  const stop = dep ? (dep.stops.find((s) => s.city === plan?.to) ?? dep.stops[0]!) : null;
  const cost = stop ? clsFare(cls, stop.cost) : 0;
  const came = v.came;
  const wide = useWide();
  const ticket = dep && stop ? (
    <section className="trip-ticket">
      <div className="spread">
        <b>{dep.name}</b>
        <span className="faint">{STYLE_NAME[dep.style]}</span>
      </div>
      <div className="trip-stops">
        <span className="trip-from">{v.at}</span>
        {dep.stops.map((s) => (
          <button key={s.city} className={`trip-stop ${s.city === stop.city ? "on" : ""} ${v.album.cities.includes(s.city) ? "" : "new"}`} onClick={() => setPlan({ dep: dep.id, to: s.city, cls })}>
            <b>{s.city}</b>
            <small>
              <span>{mins(s.ms)}</span> · <span className="t-amber">{fmtCr(s.cost)}</span>
            </small>
            {v.desk.job?.to === s.city ? <span className="chip red">consegna</span> : null}
          </button>
        ))}
      </div>
      <div className="trip-cls">
        {(Object.keys(CLASSES) as Cls[]).map((c) => (
          <button key={c} className={`btn ${cls === c ? "on" : ""}`} disabled={c === "senza" && dep.kind === "aereo"} onClick={() => setPlan({ dep: dep.id, to: stop.city, cls: c })}>
            <span>{CLASSES[c].label}</span>
            <small className="t-amber">{c === "senza" ? (dep.kind === "aereo" ? "qui no" : "gratis") : fmtCr(clsFare(c, stop.cost))}</small>
          </button>
        ))}
      </div>
      <p className="dim" style={{ margin: 0 }}>
        <span>{CLASSES[cls].what}</span>
      </p>
      <p className="trip-perk">
        <span>{SHEET[dep.style].perk}</span>
      </p>
      <button className="btn primary trip-go" disabled={cr < cost} onClick={() => void act("go", { dep: dep.id, to: stop.city, cls })}>
        <span>{`Parti per ${stop.city}`}</span>
        <small>{cr < cost ? `ti servono ${fmtCr(cost)}` : `${mins(stop.ms)} · ${cost ? fmtCr(cost) : "gratis"}`}</small>
      </button>
      <small className="faint">Durante il viaggio puoi fare tutto il resto: il Reticolo prende anche a bordo.</small>
    </section>
  ) : null;
  return (
    <>
      <Says s={says} />
      {came?.city === v.at && !says ? (
        <div className="who-says trip-came">
          <b>{`Sei a ${came.city}`}</b>
          {came.text ? <span className="cap">{came.text}</span> : null}
          {came.fresh ? <span className="t-cyan">Prima volta qui: una cartolina in più nell'album.</span> : null}
          {came.gains.length ? <Gains l={came.gains} /> : null}
        </div>
      ) : null}
      <div className="trip-cols">
        <div className="trip-side">
          <section>
            <span className="label">Partenze</span>
            <div className="flap" aria-label="Partenze">
              {(["treno", "nave", "aereo"] as Kind[]).filter((k) => v.board.some((d) => d.kind === k)).map((k) => (
                <div key={k} className="flap-part">
                  <div className="flap-kind">
                    <Icon id={k} />
                    <span>{KIND_NAME[k]}</span>
                  </div>
                  {v.board.filter((d) => d.kind === k).map((d) => (
                    <Fragment key={d.id}>
                      <button aria-pressed={dep?.id === d.id} className={`flap-row ${dep?.id === d.id ? "on" : ""}`} onClick={() => setPlan({ dep: d.id, to: d.stops.at(-1)!.city, cls })}>
                        <b>{d.stops.at(-1)!.city}</b>
                        <span className="flap-gate">
                          <span>{GATE[d.kind]}</span> <span>{d.gate}</span>
                        </span>
                        <small>
                          <span>{d.name}</span>
                          {d.stops.length > 1 ? <span>{`via ${d.stops.slice(0, -1).map((s) => s.city).join(", ")}`}</span> : null}
                        </small>
                      </button>
                      {!wide && dep?.id === d.id ? <div className="flap-open">{ticket}</div> : null}
                    </Fragment>
                  ))}
                </div>
              ))}
            </div>
          </section>
          <Planner v={v} setPlan={(d, to) => setPlan({ dep: d, to, cls })} />
          <section>
            <span className="label">In città</span>
            <button className="btn block-door" onClick={() => toStreet(v.at)}>
              <span>{`Fai due passi a ${v.at}`}</span>
              <small className="faint">{v.at === v.home ? "le botteghe sotto casa, e chi ci passa" : "da qui nelle botteghe della città ci entri a piedi"}</small>
            </button>
          </section>
        </div>
        <div className="trip-side">
          {wide ? ticket : null}
          {v.pals.length ? (
            <section>
              <span className="label">In viaggio adesso</span>
              <div className="block-list">
                {v.pals.slice(0, wide ? 8 : 4).map((p) => (
                  <WhoCard key={p.id} p={p} onClick={() => openPerson(p.id)} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
/** Come arrivare lontano: la strada più veloce e la meno cara, con i cambi. */
function Planner({ v, setPlan }: { v: TravelView; setPlan: (dep: string, to: string) => void }) {
  const [to, setTo] = useState("");
  const [way, setWay] = useState<{ fast: Hint | null; cheap: Hint | null } | null>(null);
  useEffect(() => {
    if (!to || to === v.at) return setWay(null);
    let on = true;
    void net.do("travel", { cmd: "route", to }, true).then((r) => on && setWay(r.ok ? (r.data as { fast: Hint | null; cheap: Hint | null }) : null));
    return () => void (on = false);
  }, [to, v.at]);
  const all = useMemo(() => [...new Set(LINES.flatMap((l) => l.stops))].sort((a, b) => a.localeCompare(b)), []);
  const quick = [v.desk.job?.to, v.home].filter((c, i, l): c is string => Boolean(c) && c !== v.at && l.indexOf(c) === i);
  const same = way?.fast && way.cheap && way.fast.legs.map((l) => l.dep).join() === way.cheap.legs.map((l) => l.dep).join();
  return (
    <section>
      <span className="label">Come ci arrivo</span>
      <div className="trip-plan">
        <select value={to} onChange={(e) => setTo(e.target.value)} aria-label="Dove vuoi arrivare">
          <option value="">Scegli una città…</option>
          {all.filter((c) => c !== v.at).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {quick.map((c) => (
          <button key={c} className={`btn small ${to === c ? "on" : ""}`} onClick={() => setTo(c)}>
            {c === v.home ? "Casa" : c}
          </button>
        ))}
      </div>
      {way ? (
        <div className="trip-ways">
          {([["la più veloce", way.fast], ...(same ? [] : [["la meno cara", way.cheap]])] as [string, Hint | null][]).map(([n, h]) => h ? (
            <button key={n} className="trip-way" onClick={() => setPlan(h.legs[0]!.dep, h.legs[0]!.to)}>
              <span className="spread">
                <span className="cap">{same ? "la più veloce, e la meno cara" : n}</span>
                <span>
                  <span>{mins(h.ms)}</span> · <span className="t-amber">{fmtCr(h.cost)}</span>
                </span>
              </span>
              {h.legs.map((l, i) => (
                <small key={i}>
                  <Icon id={l.kind} />
                  <span>{l.name}</span> <span className="faint">{`fino a ${l.to}`}</span>
                </small>
              ))}
            </button>
          ) : null)}
        </div>
      ) : null}
    </section>
  );
}

// ------------------------------------------------------------------ a bordo
function Aboard({ t, off, says, act, pick, setPick, sight, cr, toRadio }: { t: TripView; off: number; says: Say | null; act: Act; pick: string | null; setPick: (p: string | null) => void; sight: boolean; cr: number; toRadio: () => void }) {
  const wide = useWide();
  const [, beat] = useState(0);
  useEffect(() => {
    const i = window.setInterval(() => beat((n) => n + 1), 1000);
    return () => window.clearInterval(i);
  }, []);
  const now = Date.now() + off;
  const all = t.end - t.start;
  const f = Math.max(0, Math.min(1, (now - t.start) / all));
  const leg = t.legs.find((l) => now < l.arr) ?? t.legs.at(-1)!;
  const still = now < leg.dep && now >= t.start;
  const x = t.pax.find((p) => p.who.id === pick) ?? null;
  const by = t.card?.pid ? t.pax.find((p) => p.who.id === t.card!.pid) : null;
  const pax = x ? <Pax p={x} act={act} cr={cr} says={says} /> : null;
  const roam = (what: "mensa" | "bagagli", label: string, note: string) => (
    <button className={`btn trip-do ${pick === what ? "on" : ""}`} disabled={t.did.includes(what)} onClick={() => void act("roam", { what })}>
      <Icon id={what} />
      <span>
        <span>{label}</span>
        <small className="faint">{t.did.includes(what) ? "già fatto" : note}</small>
      </span>
    </button>
  );
  return (
    <>
      <div className="trip-line">
        <div className="trip-rail" aria-hidden="true">
          <i style={{ width: `${f * 100}%` }} />
          {[t.legs[0]!.from, ...t.legs.map((l) => l.to)].map((c, i) => {
            const at = i ? (t.legs[i - 1]!.arr - t.start) / all : 0;
            return <u key={i} className={at <= f ? "done" : ""} style={{ left: `${at * 100}%` }} />;
          })}
          <s style={{ left: `${f * 100}%` }} />
        </div>
        <div className="spread">
          <span>
            <span className="faint">{still ? "fermi a" : "prossima"}</span> <b>{still ? leg.from : leg.to}</b> <Until at={still ? leg.dep : leg.arr} off={off} />
          </span>
          {t.legs.length > 1 && leg.to !== t.legs.at(-1)!.to ? (
            <span>
              <span className="faint">arrivo a</span> <b>{t.legs.at(-1)!.to}</b> <Until at={t.end} off={off} />
            </span>
          ) : (
            <span className="faint">{STYLE_NAME[t.style]}</span>
          )}
        </div>
      </div>
      {x ? null : <Says s={says} />}
      {t.card && t.card.until > now ? (
        <section className={`trip-card ${t.card.tag === "controllo" ? "alert" : ""}`}>
          <div className="spread">
            <span className="label">{TAG[t.card.tag]}</span>
            <span className="faint">
              <span>decidi entro</span> <Until at={t.card.until} off={off} />
            </span>
          </div>
          <div className={by ? "block-who" : ""}>
            {by ? <FaceImg face={by.who.face} /> : null}
            <p className="cap">{t.card.text}</p>
          </div>
          <div className="who-acts">
            {t.card.opts.map((o) => (
              <Opt key={o.id} o={o} onClick={() => void act("card", { opt: o.id })} />
            ))}
          </div>
        </section>
      ) : null}
      {sight && t.sight ? (
        <button className="btn primary trip-look" onClick={() => void act("look")}>
          <span>Guarda fuori</span>
          <small>
            <span>c'è qualcosa, là:</span> <Until at={t.sight.until} off={off} />
          </small>
        </button>
      ) : null}
      {x && wide ? (
        <section className="block-card">
          <div className="spread">
            <b>{x.who.name ?? x.who.handle ?? "Mai visto prima"}</b>
            <button className="btn small" onClick={() => setPick(null)} aria-label="Chiudi">
              ×
            </button>
          </div>
          {pax}
        </section>
      ) : null}
      <section>
        <span className="label">Intanto</span>
        <div className="trip-dos">
          {roam("mensa", t.kind === "aereo" ? "Chiedi un caffè" : t.kind === "nave" ? "Vai al bar di bordo" : "Vai alla carrozza ristorante", t.cls === "prima" ? "compreso nel biglietto" : fmtCr(35))}
          {roam("bagagli", t.kind === "aereo" ? "Dai un'occhiata in stiva" : "Gira fra i bagagli", "chissà che cosa viaggia da solo")}
          <button className="btn trip-do" onClick={() => (sfx.click(), toRadio())}>
            <Tiny w={IC} h={IC} k={1.5} paint={drawRIcon} id="a:stilo" />
            <span>
              <span>Accendi la radio</span>
              <small className="faint">qui si sentono cose che a terra non arrivano</small>
            </span>
          </button>
          {t.off && t.off !== t.legs.at(-1)!.to ? (
            <button className="btn trip-do" onClick={() => void act("off")}>
              <Icon id="off" />
              <span>
                <span>{`Scendi a ${t.off}`}</span>
                <small className="faint">il biglietto non si rimborsa</small>
              </span>
            </button>
          ) : null}
          {t.mates.map((m) => (
            <button key={m.id} className="btn trip-do" disabled={m.hailed} onClick={() => void act("hail", { id: m.id })}>
              <Icon id="look" />
              <span>
                <span>{`Saluta ${m.handle}`}</span>
                <small className="faint">{m.hailed ? "vi siete già salutati" : "un'altra persona vera, a bordo con te"}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <span className="label">Chi c'è a bordo</span>
        <div className="block-list">
          {t.pax.filter((p) => p.on).map((p) => (
            <button key={p.who.id} className={`block-row ${pick === p.who.id ? "on" : ""}`} onClick={() => setPick(pick === p.who.id ? null : p.who.id)}>
              <FaceImg face={p.who.face} />
              <span>
                <b>{p.who.name ?? p.who.handle ?? "Mai visto prima"}</b>
                <small className="dim">{p.who.trade}</small>
                <small className="faint">{`scende a ${p.to}`}</small>
              </span>
            </button>
          ))}
        </div>
        {t.pax.some((p) => p.on) ? null : <p className="dim">La carrozza è tutta per te. Capita, a quest'ora.</p>}
      </section>
      {t.log.length ? (
        <section>
          <span className="label">Diario di bordo</span>
          <div className="trip-log">
            {[...t.log].reverse().slice(0, 8).map((l) => (
              <div key={l.at}>
                <span className="cap">{l.text}</span>
                {l.gains.length ? <Gains l={l.gains} /> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {x && !wide ? createPortal(
        <div className="who-back" onClick={(e) => e.target === e.currentTarget && setPick(null)}>
          <div className="panel who-sheet block-sheet" role="dialog" aria-label={x.who.name ?? "Chi viaggia con te"}>
            <div className="panel-head">
              <span className="label">{x.who.name ?? x.who.handle ?? "Mai visto prima"}</span>
              <button className="btn small" onClick={() => setPick(null)} aria-label="Chiudi">
                ×
              </button>
            </div>
            <div className="panel-body list">{pax}</div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
function Opt({ o, onClick }: { o: CardOpt; onClick: () => void }) {
  return (
    <button className="btn" disabled={Boolean(o.why)} onClick={onClick}>
      <span>{o.label}</span>
      {o.why ? <small className="faint">{o.why}</small> : o.cost || o.risk ? (
        <small>
          {o.cost ? <span className="t-amber">{fmtCr(o.cost)}</span> : null}
          {o.cost && o.risk ? " · " : null}
          {o.risk ? <span className={o.risk >= 40 ? "t-red" : "faint"}>{`rischio ${o.risk}%`}</span> : null}
        </small>
      ) : null}
    </button>
  );
}
/** Chi hai accanto: perché viaggia, e come attaccare discorso. */
function Pax({ p, act, cr, says }: { p: PaxRow; act: Act; cr: number; says: Say | null }) {
  return (
    <>
      <div className="block-who">
        <FaceImg face={p.who.face} />
        <div>
          <div className="dim" style={{ fontSize: 14 }}>
            <span>{p.who.trade}</span>
          </div>
          <div className="faint" style={{ fontSize: 13 }}>
            <span>{`da ${p.from} a ${p.to}`}</span>
          </div>
          <Trust v={p.who.trust} />
        </div>
      </div>
      <Says s={says} />
      {p.why ? <p className="trip-why cap">{p.why}</p> : null}
      <div className="who-acts">
        {p.talked ? null : p.hows.map((h) => <ActBtn key={h} label={HOW[h as How]} note={null} why={null} onClick={() => void act("talk", { pid: p.who.id, how: h })} />)}
        <ActBtn label="Offri qualcosa" note={p.treated ? null : fmtCr(20)} why={p.treated ? "hai già offerto tu" : cr < 20 ? `ti servono ${fmtCr(20)}` : null} onClick={() => void act("treat", { pid: p.who.id })} />
        <ActBtn label="Chi è" note="la sua scheda" why={null} onClick={() => openPerson(p.who.id)} />
      </div>
    </>
  );
}

// ------------------------------------------------------------------ quello che porti in testa
function Head({ v, act, off, cr }: { v: TravelView; act: Act; off: number; cr: number }) {
  const { desk } = v;
  const j = desk.job;
  const [sel, setSel] = useState<string[]>([]);
  const [sure, setSure] = useState(false);
  useEffect(() => (setSel([]), setSure(false)), [j?.to, j?.tries, j?.grid?.length]);
  const up = IMPLANTS[desk.level + 1];
  const flip = (k: string) => (sfx.click(), setSel((l) => (l.includes(k) ? l.filter((x) => x !== k) : l.length < 3 ? [...l, k] : l)));
  if (v.trip && !j) return null;
  return (
    <section>
      <div className="spread">
        <span className="label">Dati in testa</span>
        <span className="faint" style={{ fontSize: 13 }}>
          <span>{`ti stanno ${desk.cap} giga`}</span>
          {v.trip || j ? null : <> · <span>{`oggi puoi prenderne ancora ${desk.left} su ${JOBS_DAY}`}</span></>}
        </span>
      </div>
      {j ? (
        <div className={`trip-job ${j.hot ? "hot" : ""}`}>
          <Icon id="testa" />
          <div>
            <b className="cap">{j.what}</b>
            <div className="dim">
              <span>{`${j.size} giga`}</span> · <span>{`da ${j.from} a ${j.to}`}</span> · <span className="t-amber">{fmtCr(j.pay)}</span>
            </div>
            <div className="trip-whole">
              <span className="org-bar"><i style={{ width: `${j.whole}%`, background: j.whole > 69 ? "var(--green)" : j.whole > 39 ? "var(--amber)" : "var(--red)" }} /></span>
              <span className="faint">{`intatti al ${j.whole}%`}</span>
            </div>
            <div className="faint">
              {j.late ? <span className="t-red">In ritardo: pagano la metà, finché pagano.</span> : <><span>da consegnare entro</span> <Until at={j.until} off={off} /></>}
            </div>
            {j.over ? <div className="t-red">Più di quanto ti ci sta: ogni tanto qualcosa trabocca.</div> : null}
          </div>
        </div>
      ) : (
        <div className="trip-offers">
          {desk.offers.map((o) => (
            <div key={o.id} className={`trip-offer ${o.hot ? "hot" : ""}`}>
              <FaceImg face={o.from.face} />
              <div>
                <b className="cap">{o.what}</b>
                <div className="dim">
                  <span>{`per ${o.to}`}</span> · <span className={o.over ? "t-red" : ""}>{`${o.size} giga`}</span> · <span>{`entro ${o.hours} h`}</span>
                </div>
                <div className="faint">
                  <span>{o.from.name ?? o.from.handle ?? o.from.trade}</span>
                  {o.hot ? <> · <span className="t-red">scottano: ai controlli li cercano</span></> : null}
                </div>
              </div>
              <button className="btn" disabled={Boolean(o.why)} onClick={() => void act("take", { id: o.id })}>
                <span>{fmtCr(o.pay)}</span>
                <small className="faint">{o.why ?? "carica"}</small>
              </button>
            </div>
          ))}
        </div>
      )}
      {j?.grid ? (
        <div className="trip-pad">
          <p style={{ margin: 0 }}>Sei nel posto giusto. Quali erano le tre immagini della chiave?</p>
          <div className="trip-grid">
            {j.grid.slice(0, GRID).map((k) => (
              <button key={k} className={`trip-key ${sel.includes(k) ? "on" : ""}`} aria-pressed={sel.includes(k)} onClick={() => flip(k)}>
                <KeyImg id={k} />
                <small>{KEYS[k]}</small>
              </button>
            ))}
          </div>
          <button className="btn primary" disabled={sel.length !== 3} onClick={() => void act("deliver", { keys: sel })}>
            <span>Scarica i dati</span>
            <small>{j.tries ? `${3 - j.tries} tentativi rimasti` : `${sel.length} immagini su 3`}</small>
          </button>
        </div>
      ) : null}
      <div className="trip-foot">
        {j ? (
          <button className={`btn small ${sure ? "danger" : ""}`} onClick={() => (sure ? void act("drop") : setSure(true))}>
            {sure ? "Sì, cancella tutto" : "Cancella i dati"}
          </button>
        ) : null}
        {up && !v.trip ? (
          <button className="btn small" disabled={cr < up.cost} onClick={() => void act("implant")}>
            <span>{up.name}</span> <span className="faint">{`${up.cap} giga`}</span> <span className="t-amber">{fmtCr(up.cost)}</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
/** Le tre immagini, mostrate una volta sola. */
function KeyCard({ keys, onDone }: { keys: string[]; onDone: () => void }) {
  return createPortal(
    <div className="who-back">
      <div className="panel who-sheet" role="dialog" aria-label="La chiave">
        <div className="panel-head">
          <span className="label">La chiave</span>
        </div>
        <div className="panel-body list trip-keys">
          <p style={{ margin: 0 }}>Tre immagini chiudono i dati nella tua testa. Guardale bene: non te le mostrerà più nessuno, nemmeno noi.</p>
          <div className="trip-grid">
            {keys.map((k) => (
              <div key={k} className="trip-key">
                <KeyImg id={k} />
                <small>{KEYS[k]}</small>
              </div>
            ))}
          </div>
          <button className="btn primary" onClick={onDone}>
            Le ricordo
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------------------ l'album e il registro
type Tab = "citta" | "viste" | "mezzi" | "linee" | "conti";
const long = (ms: number) => { const m = Math.round(ms / 60_000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function Album({ v }: { v: TravelView }) {
  const [tab, setTab] = useState<Tab>("citta");
  const { cities, sights, lines } = v.album;
  const all = useMemo(() => new Set(LINES.flatMap((l) => l.stops)).size, []);
  const mine = STYLES.filter((s) => v.book.by[s]);
  const seen = tab === "citta" ? [...cities].reverse() : [...sights].reverse();
  const total = tab === "citta" ? all : SIGHTS.length;
  const tabs: [Tab, string, string][] = [
    ["citta", "Città", `${cities.length}/${all}`], ["viste", "Dal finestrino", `${sights.length}/${SIGHTS.length}`], ["mezzi", "Mezzi", `${mine.length}/${STYLES.length}`], ["linee", "Linee", `${lines.length}/${LINES.length}`], ["conti", "Libro di bordo", String(v.book.trips)],
  ];
  return (
    <section>
      <div className="spread">
        <span className="label">Album</span>
        <div className="trip-tabs">
          {tabs.map(([id, n, c]) => (
            <button key={id} className={`btn small ${tab === id ? "on" : ""}`} onClick={() => (sfx.click(), setTab(id))}>
              <span>{n}</span> <span className="faint">{c}</span>
            </button>
          ))}
        </div>
      </div>
      {tab === "conti" ? (
        <Ledger b={v.book} />
      ) : tab === "mezzi" ? (
        <div className="trip-models">
          {mine.map((s) => (
            <Model key={s} s={s} n={v.book.by[s]!} />
          ))}
          {mine.length < STYLES.length ? <p className="faint">Ogni mezzo ha il suo carattere. La scheda si apre dopo il primo viaggio.</p> : null}
        </div>
      ) : tab === "linee" ? (
        <div className="trip-lines">
          {LINES.map((l) => (
            <span key={l.id} className={`chip ${lines.includes(l.id) ? "amber" : "faint"}`}>
              {lines.includes(l.id) ? l.name : "· · ·"}
            </span>
          ))}
        </div>
      ) : (
        <div className="trip-album">
          {seen.map((c) => (
            <figure key={c} title={tab === "viste" ? sightById.get(c)?.text : undefined}>
              <Tiny w={CARD_W} h={CARD_H} k={1} paint={tab === "citta" ? drawPostcard : drawSightCard} id={c} />
              <figcaption>{tab === "citta" ? c : sightById.get(c)?.label}</figcaption>
            </figure>
          ))}
          {Array.from({ length: Math.min(6, Math.max(0, total - seen.length)) }, (_, i) => (
            <figure key={`x${i}`} className="empty" aria-hidden="true">
              <i />
              <figcaption>· · ·</figcaption>
            </figure>
          ))}
        </div>
      )}
      {tab === "viste" ? <small className="faint">Ci sono cose che si vedono solo passando. Quando ne compare una, toccala prima che sparisca.</small> : null}
    </section>
  );
}
/** La scheda di un mezzo: il ritratto, che cosa ha di suo, e quanta strada ci hai fatto. */
function Model({ s, n }: { s: Style; n: [number, number] }) {
  const d = SHEET[s];
  return (
    <article className="trip-model">
      <Tiny w={MODEL_W} h={MODEL_H} k={1} paint={drawModel} id={s} />
      <div>
        <b className="cap">{STYLE_NAME[s]}</b>
        <span className="dim">{d.text}</span>
        <span className="t-amber">{d.perk}</span>
        <small className="faint">
          <span>{`in servizio dal ${d.since}`}</span> · <span>{`${d.kmh} km/h`}</span> · <span>{`${d.seats} posti`}</span>
        </small>
        <small>
          <span>{n[0] === 1 ? "un viaggio" : `${n[0]} viaggi`}</span> · <span className="t-cyan">{`${fmtN(n[1])} km`}</span>
        </small>
      </div>
    </article>
  );
}
/** I conti di chi viaggia: distanze, tempo, soldi, controlli, e gli ultimi viaggi uno per uno. */
function Ledger({ b }: { b: Book }) {
  const checks = b.ok + b.ko;
  const top = STYLES.filter((s) => b.by[s]).sort((p, q) => b.by[q]![1] - b.by[p]![1]);
  const max = Math.max(1, ...top.map((s) => b.by[s]![1]));
  const cells: [string, string, string?][] = [
    ["Viaggi fatti", fmtN(b.trips)], ["Chilometri", fmtN(b.km)], ["Giri del mondo", (b.km / 40_000).toLocaleString(NUM_LOCALE, { maximumFractionDigits: 1 })], ["Tempo a bordo", long(b.ms)],
    ["Ritardi", long(b.late)], ["Biglietti", fmtCr(b.spent)], ["Multe", fmtCr(b.fines), b.fines ? "t-red" : ""], ["Controlli superati", checks ? `${b.ok} su ${checks}` : "0"],
    ["Carichi consegnati a mano", fmtN(b.loads)], ["Carichi perduti", fmtN(b.lost), b.lost ? "t-red" : ""], ["Guadagnati da corriere", fmtCr(b.earned), "t-amber"], ["Media per viaggio", b.trips ? `${fmtN(Math.round(b.km / b.trips))} km` : "0"],
  ];
  if (!b.trips) return <p className="faint">Il libro si riempie da solo: distanze, tempi, spese, controlli. Manca solo il primo viaggio.</p>;
  return (
    <div className="trip-ledger">
      <div className="trip-cells">
        {cells.map(([k, x, c]) => (
          <div key={k}>
            <small className="faint">{k}</small>
            <b className={c}>{x}</b>
          </div>
        ))}
      </div>
      <div className="trip-bars">
        <span className="label">Chilometri per mezzo</span>
        {top.map((s) => (
          <div key={s}>
            <span className="cap">{STYLE_NAME[s]}</span>
            <i>
              <i style={{ width: `${Math.max(2, (b.by[s]![1] / max) * 100)}%` }} />
            </i>
            <small>{fmtN(b.by[s]![1])}</small>
          </div>
        ))}
      </div>
      <div className="trip-rows">
        <span className="label">Ultimi viaggi</span>
        {b.last.map((r) => (
          <div key={r.at}>
            <Icon id={kindOf(r.style)} />
            <span>
              <b>{r.from}</b> → <b>{r.to}</b>
            </span>
            <small className="faint">
              <span>{r.name}</span> · <span>{CLASSES[r.cls].label}</span>
            </small>
            <small>
              <span>{`${fmtN(r.km)} km`}</span> · <span>{mins(r.ms)}</span> · <span className="t-amber">{r.cost ? fmtCr(r.cost) : "gratis"}</span>
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ mentre si fa altro
/** Una riga sopra le altre schermate, finché si è in viaggio. */
export function TripStrip({ trip, serverNow, onOpen }: { trip: NonNullable<TravelPulse>; serverNow: number; onOpen: () => void }) {
  return (
    <button className={`trip-strip ${trip.card ? "alert" : ""}`} onClick={() => (sfx.click(), onOpen())}>
      <Icon id={trip.kind} />
      <span>{trip.card ? "A bordo qualcuno aspetta una risposta" : `In viaggio verso ${trip.to}`}</span>
      <b className="trip-clock">{mmss(trip.end - serverNow)}</b>
    </button>
  );
}
