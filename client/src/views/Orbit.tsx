// Le orbite: il tetto con le antenne, la cupola dove si tiene puntato un satellite, la carta con chi sta girando.
// Le altre pagine: views/OrbitMail.tsx (quello che si riceve), views/OrbitNight.tsx (numeri, spenti, la Rondine, album).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { antFor, BANDS, domeXY, GEARS, GEAR_IDS, glintsOf, KINDS, LINES, linesOf, lookAt, passesOf, periodOf, quality, SATS, shown, signalAt, STATIONS, trackOf, under, type GearId, type Got, type OrbReply, type OrbView, type Pass, type PassRow, type Sample, type SatId } from "../../../shared/orbit.ts";
import { fmtCr, NUM_LOCALE } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { CU, CU_H, CU_W, drawCupola, drawGear, drawOcchio, drawTettoOrb, gearSpot, GI_H, GI_W, TT_H, TT_W } from "../orbit-dome.ts";
import { drawMondo, satIcon, spotOf, WM_H, WM_W } from "../orbit-pic.ts";
import { drawQsl, QSL_H, QSL_W } from "../orbit-art.ts";
import { CLOUDY } from "../sky-art.ts";
import type { DomeView } from "../sky-dome.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Inbox } from "./OrbitMail.tsx";
import { Album, Dead, Nest, Numbers } from "./OrbitNight.tsx";
import { hhmm, Live, Says, Tiny, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";

export type ObTab = "tetto" | "cupola" | "mondo" | "ricevuti" | "numeri" | "spenti" | "rondine" | "album";
const TABS: Record<ObTab, string> = { tetto: "Il tetto", cupola: "Punta l'antenna", mondo: "Chi sta girando", ricevuti: "Ricevuti", numeri: "Numeri", spenti: "Spenti", rondine: "La Rondine", album: "Album" };
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<OrbReply | null>;
export type P = { v: OrbView; act: Act; says: ReactNode; go: (t: ObTab) => void; ctx: DeckCtx; off: number };
let lastTab: ObTab = "tetto";
/** Da un'altra pagina: apre le orbite sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as ObTab; };
/** Il nome di un satellite: quello che gli ha dato chi l'ha svegliato, se c'è. */
export const nameIn = (v: OrbView, id: SatId) => v.dead.find((d) => d.sat === id)?.adopted?.name ?? SATS[id].label;
export const clockAt = (v: OrbView, ms: number) => hhmm((((v.hour + (ms - v.now) / 3600_000) % 24) + 24) % 24);
export const waiting = (g: Got) => (g.kind === "meteo" ? !g.sold : g.kind === "occhi" ? !g.went : g.kind === "radio" ? !g.reply : g.kind === "ponte" ? !g.took : g.kind === "casa" ? !g.done : g.kind === "spento" ? !g.sent : false);
export const Sat = ({ id, k = 1 }: { id: SatId; k?: number }) => <Tiny w={48} h={34} k={k} paint={satIcon} id={id} />;
export const Qsl = ({ v, id, k = 1 }: { v: OrbView; id: SatId; k?: number }) => { const h = v.heard[id]; return <Tiny w={QSL_W} h={QSL_H} k={k} paint={drawQsl} id={`${id}|${h ? 1 : 0}|${Math.round((h?.best ?? 0) * 100)}`} label={h ? nameIn(v, id) : "Cartolina vuota"} />; };
const ROSE = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
const rose = (az: number) => ROSE[Math.round(az / 45) % 8]!;
export const domeOf = (v: OrbView): DomeView => ({ city: v.site.city, hour: v.hour, sun: v.sun, moon: v.moon, sky: v.w, cloud: v.w === "sereno" && v.cloud > 0.3 ? "cirri" : CLOUDY[v.w], sight: null, spot: 0, seed: v.site.city.length * 13, wind: 8 });

export function OrbitPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("orbit"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<OrbView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<ObTab>(lastTab);
  const go = useCallback((t: ObTab) => { sfx.orbit("tasto"), (lastTab = t), setSays(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (open = false) => { const r = await net.do("orbit", { cmd: "view", open }, true); if (r.ok) setV((r.data as OrbReply).view); }, []);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("orbit", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as OrbReply;
    if (!x?.view) return x;
    setV(x.view), setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null);
    return x;
  }, []);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const now = Date.now() + off, live = v.passes.find((p) => p.aos <= now && p.los > now && !p.done && !p.why), p: P = { v, act, says: <Says s={says} />, go, ctx, off }, wait = v.got.filter(waiting).length, st = v.stations.find((s) => s.on && !s.heard && s.step < 3);
  const chip: Partial<Record<ObTab, string>> = { cupola: live ? "!" : undefined, ricevuti: wait ? String(wait) : undefined, numeri: st ? "•" : undefined, rondine: v.rondine && !v.rondine.today ? "!" : undefined };
  const tabs = (Object.keys(TABS) as ObTab[]).filter((t) => t !== "rondine" || v.rondine), cur = tabs.includes(tab) ? tab : "tetto";
  return (
    <div className="panel trip rf ph bn rg sk ob">
      <div className="panel-head">
        <span className="trip-title"><b>Orbite</b><span className="faint">quello che passa sopra di te</span></span>
        <span className="trip-when sk-now"><span>{v.site.city}</span><span className="faint">{WEATHER[v.w]}</span><b className="t-amber">{hhmm(v.hour)}</b></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Orbite">
        {tabs.map((t) => <button key={t} role="tab" aria-selected={cur === t} className={`btn small ${cur === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {cur === "tetto" ? <Roof {...p} /> : cur === "cupola" ? <Aim {...p} /> : cur === "mondo" ? <World {...p} /> : cur === "ricevuti" ? <Inbox {...p} /> : cur === "numeri" ? <Numbers {...p} /> : cur === "spenti" ? <Dead {...p} /> : cur === "rondine" ? <Nest {...p} /> : <Album {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ il tetto
/** Una riga dell'orario: quando, chi, quanto alto, e che cosa se ne può fare. */
function Row({ v, act, go, off, p }: P & { p: PassRow }) {
  const now = Date.now() + off, on = p.aos <= now && p.los > now, s = SATS[p.sat], full = v.gear && v.bookMax <= v.passes.filter((x) => x.booked).length;
  return (
    <li className={on ? "on" : p.done ? "past" : ""}>
      <Sat id={p.sat} />
      <span className="ob-when"><b className={on ? "t-green" : "t-amber"}>{on ? "adesso" : clockAt(v, p.aos)}</b><small className="faint">{`${Math.max(1, Math.round((p.los - p.aos) / 60_000))} min`}</small></span>
      <span className="ob-who"><b>{nameIn(v, p.sat)}</b><small className="dim">{`${KINDS[s.kind].one} · fino a ${p.max}° · da ${rose(p.az0)} a ${rose(p.az1)}`}</small>{p.eye ? <small className="t-cyan">Si vede a occhio nudo, se il cielo è pulito</small> : null}{p.why ? <small className="t-red">{p.why}</small> : null}</span>
      <span className="rg-pills">
        {p.done ? <small className="faint">{p.done === "auto" ? "registrato" : p.done === "si" ? "ricevuto" : "solo fruscio"}</small>
          : p.why ? null
            : on ? <button className="btn small primary" onClick={() => go("cupola")}>Punta l'antenna</button>
              : <button className={`btn small ${p.booked ? "on" : ""}`} disabled={!p.booked && full} onClick={() => void act("book", { id: p.id }).then((r) => r && sfx.orbit("tasto"))}>{p.booked ? "Prenotato" : "Prenota"}</button>}
      </span>
    </li>
  );
}
function Roof(p: P) {
  const { v, act, says, go, off } = p, [pick, setPick] = useState<GearId | null>(null), [all, setAll] = useState(false), now = Date.now() + off;
  const live = v.passes.find((x) => x.aos <= now && x.los > now) ?? null, mine = new Set(v.gear), ahead = v.passes.filter((x) => x.los > now), l = all ? ahead : ahead.filter((x) => !x.why).slice(0, 7), booked = v.passes.filter((x) => x.booked).length;
  const st = v.stations.find((s) => s.on && !s.heard && s.step < 3), wait = v.got.filter(waiting).length;
  return (
    <>
      <Live w={TT_W} h={TT_H} label={`Il tetto di ${v.site.city}, con le tue antenne e il cielo di adesso`} draw={(g, t) => { const n = Date.now() + off, q = live ? lookAt(live.sat, v.site, n) : null; drawTettoOrb(g, { dome: domeOf(v), gear: v.gear, live: live && q && q.el > 0 ? { sat: live.sat, az: q.az, el: q.el, eye: live.eye && v.cloud < 0.6 } : null }, t); }}
        spots={GEAR_IDS.map((id) => ({ id, ...gearSpot(id), tone: pick === id ? "on" : "", label: mine.has(id) ? GEARS[id].label : `${GEARS[id].label}: manca`, onClick: () => (sfx.orbit("tasto"), setPick(id)) }))} />
      {says}
      <dl className="rg-tiles">
        <div><dt>{live ? "sopra di te" : "il prossimo"}</dt><dd>{live ? nameIn(v, live.sat) : v.next ? nameIn(v, v.next.sat) : "nessuno"}</dd>{live ? <small className="t-green">adesso</small> : v.next ? <small className="faint"><Until at={v.next.aos} off={off} /></small> : null}</div>
        <div><dt>il fruscio</dt><dd>{v.noise < 0.16 ? "basso" : v.noise < 0.25 ? "medio" : "alto"}</dd><small className="faint">{v.kp >= 4.5 ? "il sole è agitato" : v.w === "temporale" ? "ci sono fulmini in giro" : "aria tranquilla"}</small></div>
        <div><dt>registratore</dt><dd>{`${booked} su ${v.bookMax}`}</dd><small className="faint">prenotazioni</small></div>
      </dl>
      {pick ? <section className="rg-sheet ob-gear"><Tiny w={GI_W} h={GI_H} k={1.5} paint={drawGear} id={`${pick}|${mine.has(pick) ? 1 : 0}`} /><span><span className="spread"><b>{GEARS[pick].label}</b><span className={mine.has(pick) ? "t-green" : "t-amber"}>{mine.has(pick) ? "montato" : fmtCr(GEARS[pick].cost)}</span></span><p className="dim">{GEARS[pick].note}</p>{GEARS[pick].ant ? <small className="faint">{`Sente: ${GEARS[pick].ant!.bands.map((b) => BANDS[b]).join(", ")}`}</small> : null}{mine.has(pick) ? null : <button className="btn primary" disabled={v.credits < GEARS[pick].cost} onClick={() => void act("buy", { id: pick }).then((r) => r && sfx.orbit("vite"))}>Compra e monta</button>}</span></section> : <p className="dim">Tocca un'antenna per sapere che cosa sente, o un segno di gesso per vedere che cosa ci starebbe bene.</p>}
      {live && !live.done && !live.why ? <button className="btn primary ob-big" onClick={() => go("cupola")}>{`${nameIn(v, live.sat)} è sopra di te: punta l'antenna`}</button> : null}
      {st || wait ? <span className="rg-pills">{wait ? <button className="btn" onClick={() => go("ricevuti")}>{wait === 1 ? "Una registrazione da ascoltare" : `${wait} registrazioni da ascoltare`}</button> : null}{st ? <button className="btn" onClick={() => go("numeri")}>{`${STATIONS[st.id].label} sta leggendo numeri`}</button> : null}</span> : null}
      <section>
        <span className="spread"><span className="label">{`L'orario dei passaggi, visto da ${v.site.city}`}</span><button className="btn small" aria-pressed={all} onClick={() => (sfx.orbit("tasto"), setAll(!all))}>{all ? "Solo quelli che senti" : "Tutti"}</button></span>
        {v.aboard ? <p className="t-amber">Sei in viaggio: le antenne sono in valigia. Si riprende quando arrivi.</p> : <ol className="ob-rows">{l.map((x) => <Row key={x.id} {...p} p={x} />)}</ol>}
        <p className="faint">Ogni città ha i suoi passaggi. Viaggiando se ne sentono altri.</p>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ la cupola
const RUN_MS = 32_000;
function Aim({ v, act, says, go, off }: P) {
  const now = Date.now() + off, live = v.passes.find((p) => p.aos <= now && p.los > now && !p.done && !p.why), eye = v.passes.find((p) => p.eye && p.aos <= now && p.los > now && !p.seen);
  const [game, setGame] = useState<PassRow | null>(null), [last, setLast] = useState<Got | null>(null), [drill, setDrill] = useState<Pass | null>(null), [tried, setTried] = useState<number | null>(null);
  // un passaggio d'archivio per esercitarsi quando sopra non c'è nessuno: il più bello delle ultime ore, senza premi
  const rehearse = () => { const l = passesOf("nembo", v.site, now - 30 * 3600_000, now - 3600_000).sort((x, y) => y.max - x.max); if (l[0]) sfx.orbit("sorge"), setTried(null), setDrill(l[0]); };
  if (drill) return <Track v={v} p={drill} done={(s) => { const k = quality(linesOf(trackOf(drill, v.site), s, antFor(v.gear, SATS[drill.sat].band)!, v.gear, v.noise)); setDrill(null), setTried(k), sfx.orbit(k < 0.12 ? "neve" : "bene"); }} />;
  if (game) return <Track v={v} p={game} done={(s) => { setGame(null); void act("catch", { id: game.id, s }).then((r) => { sfx.orbit(r?.got ? "preso" : "neve"), setLast(r?.got ?? null); }); }} />;
  return (
    <>
      {says}
      {last ? <section className="rg-sheet ob-gear"><Qsl v={v} id={last.sat} k={1.5} /><span><b>{nameIn(v, last.sat)}</b><p className="dim">{KINDS[last.kind].gives}</p><button className="btn primary" onClick={() => go(last.kind === "spento" ? "spenti" : last.kind === "ignoto" ? "rondine" : "ricevuti")}>Guarda che cosa è arrivato</button></span></section> : null}
      {live ? <div className="ob-ready"><Qsl v={v} id={live.sat} k={2} /><b>{nameIn(v, live.sat)}</b><p className="dim">{SATS[live.sat].note}</p><p>{`Resta sopra l'orizzonte ancora `}<Until at={live.los} off={off} /></p><button className="btn primary ob-big" onClick={() => (sfx.orbit("sorge"), setLast(null), setGame(live))}>Prendi l'antenna</button></div>
        : <div className="ob-ready"><p>{v.aboard ? "In viaggio non c'è un tetto dove puntare l'antenna." : "Adesso non passa nessuno che tu possa sentire."}</p>{v.next && !v.aboard ? <><Qsl v={v} id={v.next.sat} k={2} /><p>{`Il prossimo è ${nameIn(v, v.next.sat)}, fra `}<Until at={v.next.aos} off={off} /></p><button className={`btn ${v.next.booked ? "on" : "primary"}`} onClick={() => void act("book", { id: v.next!.id }).then((r) => r && sfx.orbit("tasto"))}>{v.next.booked ? "Prenotato" : "Prenota la registrazione"}</button></> : null}</div>}
      {!live && !v.aboard ? <section className="rg-sheet ob-drill"><span className="label">Un nastro per esercitarsi</span><p className="dim">Un passaggio dei giorni scorsi, dall'archivio. Non si guadagna niente, ma la mano impara.</p>{tried === null ? null : <p className={tried < 0.12 ? "t-red" : "t-green"}>{tried < 0.12 ? "Solo fruscio. Capita a tutti, la prima volta." : `Dal vivo sarebbe stato il ${Math.round(tried * 100)}%.`}</p>}<button className="btn" onClick={rehearse}>{tried === null ? "Prova con l'archivio" : "Riprova"}</button></section> : null}
      <section><span className="label">Come si fa</span><p className="dim">Il puntino si muove sulla cupola: tienilo nel cerchio dell'antenna, trascinando. Intanto la sua voce scivola verso il basso, come una sirena che si allontana: tieni l'ago rosso sulla riga chiara con la manopola. Mezzo minuto, orizzonte per orizzonte.</p></section>
      {eye ? <Eye v={v} p={eye} act={act} /> : null}
    </>
  );
}
/** Il minigioco: mirare e sintonizzare insieme. Il punteggio lo fa il server con gli stessi conti. */
function Track({ v, p, done }: { v: OrbView; p: Pass; done: (s: Sample[]) => void }) {
  const ant = antFor(v.gear, SATS[p.sat].band)!, track = useMemo(() => trackOf(p, v.site), [p, v.site]);
  const st = useRef({ aim: [track[0]!.x, track[0]!.y] as [number, number], f: track[0]!.f, t0: 0, s: [] as Sample[], got: [] as number[], now: 0, end: false }), ref = useRef<HTMLCanvasElement>(null), knob = useRef<HTMLInputElement>(null), fin = useRef(done), keys = useRef(new Set<string>());
  fin.current = done;
  const [n, setN] = useState(0);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0, drawn = -1e9, lastT = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const q = st.current, dt = Math.min(100, t - (lastT || t)); lastT = t;
      if (q.end) return;
      if (!q.t0) q.t0 = t + 2200;
      const step = (dt / 1000) * 0.5, k = keys.current;
      if (k.size) { q.aim = [Math.max(-1, Math.min(1, q.aim[0] + ((k.has("ArrowRight") ? 1 : 0) - (k.has("ArrowLeft") ? 1 : 0)) * step)), Math.max(-1, Math.min(1, q.aim[1] + ((k.has("ArrowDown") ? 1 : 0) - (k.has("ArrowUp") ? 1 : 0)) * step))]; const d = ((k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0)) * step * 1.4; if (d) { q.f = Math.max(-1.1, Math.min(1.1, q.f + d)); if (knob.current) knob.current.value = String(q.f); } }
      const i = ((t - q.t0) / RUN_MS) * LINES;
      while (q.s.length < Math.min(LINES, Math.floor(i))) {
        const m: Sample = [q.aim[0], q.aim[1], q.f], x = track[q.s.length]!;
        q.now = signalAt(x, m, ant, v.gear), q.s.push(m), q.got.push(Math.max(0, Math.min(1, q.now * 1.3 - v.noise * (v.gear.includes("preampli") ? 0.6 : 1))));
        if (q.s.length % 2) sfx.orbit("bip", Math.min(1, q.now));
        if (q.s.length % 4 === 0) setN(q.s.length);
      }
      if (q.s.length >= LINES) { q.end = true; fin.current(q.s.map((x) => x.map((z) => Math.round(z * 1000) / 1000) as Sample)); return; }
      if (t - drawn < 45) return;
      drawn = t, drawCupola(g, { sat: p.sat, track, i: Math.max(-1, i), aim: q.aim, f: q.f, width: GEARS[ant].ant!.width, got: q.got, now: q.now, city: v.site.city, seed: 5 }, t);
    };
    raf = requestAnimationFrame(loop);
    const dn = (e: KeyboardEvent) => { if (/^(Arrow|[ad]$)/.test(e.key) && !(e.target instanceof HTMLInputElement)) keys.current.add(e.key), e.preventDefault(); }, up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", dn), window.addEventListener("keyup", up);
    return () => { cancelAnimationFrame(raf), window.removeEventListener("keydown", dn), window.removeEventListener("keyup", up); };
  }, [track, ant, p, v.gear, v.noise, v.site.city]);
  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => { if (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons) return; const r = e.currentTarget.getBoundingClientRect(), x = (((e.clientX - r.left) / r.width) * CU_W - CU.x) / CU.r, y = (((e.clientY - r.top) / r.height) * CU_H - CU.y) / CU.r, d = Math.hypot(x, y); if (d < 1.25) { const k = Math.min(1, 1 / Math.max(d, 0.001)); st.current.aim = [x * k, y * k]; } };
  return (
    <>
      <span className="spread"><b>{nameIn(v, p.sat)}</b><span className="faint">{n ? `${Math.round((n / LINES) * 100)}%` : "sta sorgendo…"}</span></span>
      <canvas ref={ref} className="ob-cupola" width={CU_W} height={CU_H} role="img" aria-label="La cupola del cielo con il fascio dell'antenna, e la radio che riceve" onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* il puntatore è già andato via */ } aim(e); }} onPointerMove={aim} />
      <label className="ob-knob"><span className="label">La manopola</span><input ref={knob} type="range" min={-1.1} max={1.1} step={0.01} defaultValue={track[0]!.f} onInput={(e) => { st.current.f = Number(e.currentTarget.value); }} /></label>
      <p className="faint">Con la tastiera: le frecce muovono l'antenna, A e D la manopola.</p>
    </>
  );
}
const WHICH = ["La luce in alto", "La luce in mezzo", "La luce in basso"];
function Eye({ v, p, act }: { v: OrbView; p: PassRow; act: Act }) {
  const cloudy = v.cloud > 0.6;
  return (
    <section>
      <span className="label">A occhio nudo</span>
      {cloudy ? <p className="dim">Passerebbe proprio adesso, luminoso. Ma ci sono le nuvole davanti.</p> : <>
        <p className="dim">{`${nameIn(v, p.sat)} si vede anche senza radio. Tre luci: una sola non trema, non lampeggia e non sta ferma.`}</p>
        <Live plain w={TT_W} h={TT_H} label="Tre luci nel cielo della sera" draw={(g, t) => drawOcchio(g, { dome: domeOf(v), pass: p.id, found: false }, t)} spots={glintsOf(p.id).map((_, i) => ({ id: `l${i}`, x: 4, y: 24 + i * 47, w: TT_W - 8, h: 44, label: WHICH[i]!, onClick: () => void act("eye", { id: p.id, pick: i }).then((r) => r && sfx.orbit(r.bad ? "male" : "bene")) }))} />
        <span className="rg-pills">{WHICH.map((w, i) => <button key={w} className="btn" onClick={() => void act("eye", { id: p.id, pick: i }).then((r) => r && sfx.orbit(r.bad ? "male" : "bene"))}>{w}</button>)}</span></>}
    </section>
  );
}

// ------------------------------------------------------------------ chi sta girando
function World({ v, off, says }: P) {
  const l = shown(Boolean(v.rondine)), [pick, setPick] = useState<SatId>(v.next?.sat ?? "belvedere"), [, tick] = useState(0);
  useEffect(() => { const t = window.setInterval(() => tick((n) => n + 1), 5000); return () => window.clearInterval(t); }, []);
  const now = Date.now() + off, s = SATS[pick], u = under(pick, now), h = v.heard[pick], nxt = v.passes.find((p) => p.sat === pick && p.aos > now);
  return (
    <>
      <Live w={WM_W} h={WM_H} focus={spotOf(pick, now).x} label="La carta del mondo, con i satelliti dove sono adesso" draw={(g, t) => drawMondo(g, { ms: Date.now() + off, site: v.site, sats: l, pick }, t)} spots={l.map((id) => { const q = spotOf(id, now); return { id, x: Math.max(0, Math.min(WM_W - 18, q.x - 9)), y: Math.max(0, Math.min(WM_H - 14, q.y - 7)), w: 18, h: 14, label: nameIn(v, id), onClick: () => (sfx.orbit("tasto"), setPick(id)) }; })} className="ob-world" />
      {says}
      <section className="rg-sheet ob-gear"><Qsl v={v} id={pick} k={1.5} /><span><span className="spread"><b>{nameIn(v, pick)}</b><small style={{ color: KINDS[s.kind].color }}>{KINDS[s.kind].one}</small></span><p className="dim">{s.note}</p>
        <dl className="ob-facts"><div><dt>quota</dt><dd>{`${s.alt.toLocaleString(NUM_LOCALE)} km`}</dd></div><div><dt>un giro</dt><dd>{`${Math.round(periodOf(pick))} minuti`}</dd></div><div><dt>in cielo dal</dt><dd>{s.year}</dd></div><div><dt>voce</dt><dd>{BANDS[s.band]}</dd></div><div><dt>adesso è sopra</dt><dd>{`${Math.abs(Math.round(u.lat))}° ${u.lat >= 0 ? "nord" : "sud"}, ${Math.abs(Math.round(u.lon))}° ${u.lon >= 0 ? "est" : "ovest"}`}</dd></div><div><dt>sopra di te</dt><dd>{nxt ? clockAt(v, nxt.aos) : "non a breve"}</dd></div></dl>
        <small className="faint">{h ? (h.n === 1 ? "L'hai ricevuto una volta" : `L'hai ricevuto ${h.n} volte`) : "Non l'hai ancora ricevuto"}</small></span></section>
      <ul className="ob-sats">{l.map((id) => <li key={id}><button className={pick === id ? "on" : ""} aria-pressed={pick === id} onClick={() => (sfx.orbit("tasto"), setPick(id))}><Sat id={id} /><span>{nameIn(v, id)}</span></button></li>)}</ul>
    </>
  );
}
export { domeXY };
