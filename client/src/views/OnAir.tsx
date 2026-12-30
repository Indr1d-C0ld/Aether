// La radio pirata: lo studio, chi ascolta, la diretta; e poi il palinsesto, la redazione, la posta, i dischi, il segnale,
// le altre stazioni, il registro (views/OnAirDesk.tsx e views/OnAirAir.tsx).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ACTS, WEATHER, type Weather } from "../../../shared/crowd.ts";
import { GENRES, GENRE_IDS, KIT, KIT_KEYS, MOTTOS, NAME_MAX, NAME_OK, PLACES, SETUP, SET_KEYS, SHOWS, SHOW_IDS, fmtFreq, freqOk, type Cell, type Disc, type Genre, type LiveInput, type LiveResult, type LiveSpec, type OnAirReply, type OnAirView, type ShowId } from "../../../shared/onair.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { music } from "../music.ts";
import { net } from "../net.ts";
import { drawStudio, STUDIO_SPOTS, STU_H, STU_W, studioOf, type StudioSpot } from "../onair-art.ts";
import { onTune, tuned, tuneTo } from "../tuner.ts";
import { Pips } from "./AgencyBits.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Signal, Stations, Register } from "./OnAirAir.tsx";
import { Dot, h2, ShowImg, What, type Act, type OaTab, type P } from "./OnAirBits.tsx";
import { Discs, Grid, Mail, News } from "./OnAirDesk.tsx";
import { LiveEnd, LiveGame } from "./OnAirLive.tsx";
import { askedOf, openPerson } from "../doors.ts";
import { ActBtn, FaceImg, fmtN, hhmm, Live, Says, Until, type Say } from "./Bits.tsx";
import { glide } from "../hooks.ts";

const TABS: Record<OaTab, string> = { studio: "Studio", palinsesto: "Palinsesto", redazione: "Redazione", posta: "Posta", dischi: "Dischi", segnale: "Segnale", stazioni: "Stazioni", registro: "Diario di bordo" };
let lastTab: OaTab = "studio";
let discList: Disc[] = [];
/** Da un'altra pagina: apre la radio sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) (lastTab = tab as OaTab); };
export const useTuned = () => { const [, set] = useState(0); useEffect(() => { const off = onTune(() => set((x) => x + 1)); return off; }, []); return tuned(); };

export function OnAirPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("onair"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<OnAirView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [discs, setDiscs] = useState<Disc[]>(discList);
  const [tab, setTabRaw] = useState<OaTab>(lastTab);
  const [end, setEnd] = useState<{ r: LiveResult; spec: LiveSpec } | null>(null);
  const go = useCallback((t: OaTab) => (sfx.click(), (lastTab = t), setSays(null), setTabRaw(t)), []);
  const load = useCallback(async () => {
    const r = await net.do("onair", { cmd: "view" }, true);
    if (r.ok) setV(r.data as OnAirView);
  }, []);
  useEffect(() => {
    void load();
    if (!discList.length) void net.do("onair", { cmd: "discs" }, true).then((r) => { if (r.ok) setDiscs((discList = r.data as Disc[])); });
    const t = window.setInterval(() => void load(), 45_000);
    return () => window.clearInterval(t);
  }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("onair", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as OnAirReply;
    setV(d.view);
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: Boolean(d.bad) } : null);
    return d;
  }, []);
  // la stazione che si ascolta cambia programma con l'ora
  const mine = v?.stations.find((s) => s.id === tuned()?.id);
  useEffect(() => { if (v && tuned() && !end && !v.live) tuneTo(tuned(), mine?.g ?? null); }, [v, mine, end]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go, discs };
  const badge: Partial<Record<OaTab, number>> = { posta: v.letters.filter((l) => !l.done).length || undefined, redazione: v.edition.filter((e) => !e.aired).length || undefined };
  const state = v.raid ? "La Guardia è alla porta" : !v.power ? "spenta" : v.quiet ? "in silenzio, per prudenza" : v.onNow ? "in onda" : "accesa, senza programma";
  return (
    <div className="panel trip rf ph bn ag oa">
      <div className="panel-head">
        <span className="trip-title"><b>{v.open ? v.name : "In onda"}</b><span className="faint">{v.open ? v.motto : "una radio tua"}</span></span>
        {v.open ? <span className="trip-when ag-when"><span className={v.onNow ? "t-red" : "faint"}>{state}</span><span className="t-amber">{fmtFreq(v.freq)}</span><span className="faint">{hhmm(v.hour)}</span></span> : null}
      </div>
      {v.open ? (
        <div className="trip-tabs rf-tabs" role="tablist" aria-label="Radio pirata">
          {(Object.keys(TABS) as OaTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{badge[t] ? <span className="chip violet">{badge[t]}</span> : null}</button>)}
        </div>
      ) : null}
      {!v.open ? <Opening {...p} />
        : end ? <div className="panel-body list trip-body rf-body"><LiveEnd r={end.r} spec={end.spec} says={p.says} close={() => (sfx.click(), setSays(null), setEnd(null))} /></div>
        : v.live ? <div className="panel-body list trip-body rf-body"><LiveGame key={v.live.spec.seed} spec={v.live.spec} v={v} onEnd={(input: LiveInput) => { const spec = v.live!.spec; void act("liveEnd", { input }).then((r) => { if (r?.result) setEnd({ r: r.result, spec }); else void load(); }); }} onQuit={() => void act("liveQuit")} /></div>
        : tab === "studio" ? <Studio {...p} />
        : tab === "palinsesto" ? <Grid {...p} />
        : tab === "redazione" ? <News {...p} />
        : tab === "posta" ? <Mail {...p} />
        : tab === "dischi" ? <Discs {...p} />
        : tab === "segnale" ? <Signal {...p} />
        : tab === "stazioni" ? <Stations {...p} />
        : <Register {...p} />}
    </div>
  );
}

// ------------------------------------------------------------------ il primo giorno
function Opening(p: P) {
  const { v, act, says } = p;
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={STU_W} h={STU_H} label="Una soffitta con un banco, un microfono e un filo che sale sul tetto" draw={(g, t) => drawStudio(g, studioOf(v), t)} focus={240} />
      {says}
      <section className="oa-open">
        <p>Finora hai ascoltato. In questa soffitta c'è un trasmettitore che scalda, un microfono fatto con una cornetta, e un filo che esce dall'abbaino.</p>
        <p className="dim">Scegli che cosa mandare in onda, ora per ora. Gli abitanti si sintonizzano quando la loro giornata glielo permette, e secondo i loro gusti. La Guardia ascolta anche lei, e cerca da dove viene.</p>
        <Sign {...p} />
        <button className="btn primary" onClick={() => void act("open").then((r) => r && (sfx.onair("onda"), window.setTimeout(() => music.jingle(r.view.sigla.g, r.view.sigla.seed), 700)))}>Vai in onda</button>
      </section>
    </div>
  );
}
/** Come si chiama, dove si trova sulla manopola, e che sigla ha. */
function Sign({ v, act }: P) {
  const [name, setName] = useState(v.name);
  const [f, setF] = useState(v.freq);
  const ok = NAME_OK.test(name.trim());
  return (
    <div className="oa-sign">
      <label><span className="label">Il nome</span><span className="rf-row"><input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} /><button className="btn small" disabled={!ok || name.trim() === v.name} onClick={() => void act("sign", { name }).then((r) => r && sfx.onair("tasto"))}>Salva</button></span></label>
      <label><span className="label">La frequenza</span><span className="rf-row oa-freq"><input type="range" min={880} max={1079} value={f} aria-valuetext={fmtFreq(f)} onChange={(e) => setF(Number(e.target.value))} /><b className="t-amber">{fmtFreq(f)}</b><button className="btn small" disabled={!freqOk(f) || f === v.freq} onClick={() => void act("sign", { freq: f }).then((r) => r && sfx.onair("onda"))}>Salva</button></span></label>
      <label><span className="label">Il motto</span><select value={v.motto} onChange={(e) => (sfx.onair("tasto"), void act("sign", { motto: e.target.value }))}>{MOTTOS.map((m) => <option key={m}>{m}</option>)}</select></label>
      <div><span className="label">La sigla</span><span className="rf-row"><select value={v.sigla.g} aria-label="Il genere della sigla" onChange={(e) => { const g = e.target.value as Genre; void act("sign", { sigla: { ...v.sigla, g } }), music.jingle(g, v.sigla.seed); }}>{GENRE_IDS.map((g) => <option key={g} value={g}>{GENRES[g].label}</option>)}</select><button className="btn small" onClick={() => music.jingle(v.sigla.g, v.sigla.seed)}>Senti</button><button className="btn small" onClick={() => { const seed = Math.floor(Math.random() * 1000); void act("sign", { sigla: { ...v.sigla, seed } }), music.jingle(v.sigla.g, seed); }}>Un'altra melodia</button></span></div>
    </div>
  );
}

// ------------------------------------------------------------------ lo studio
function Studio(p: P) {
  const { v, act, says, ctx, go } = p;
  const on = useTuned();
  const self = ctx.state.me.id;
  const guest = useMemo(() => (v.guest ? v.guests.find((g) => g.name === v.guest!.name)?.face ?? null : null), [v]);
  const look = studioOf(v, guest);
  const [pick, setPick] = useState<NonNullable<Cell>>((v.onNow && v.onNow.s !== "silenzi" ? v.onNow : null) ?? { s: "musica", g: v.sigla.g });
  const deck = useRef<HTMLElement>(null);
  const listen = () => { const off = on?.id === self; sfx.onair(off ? "spenta" : "onda"); tuneTo(off ? null : { id: self, name: v.name }, v.onNow?.g ?? null); };
  const spots: Record<StudioSpot, [string, () => void]> = {
    microfono: ["Il microfono: la diretta", () => deck.current?.scrollIntoView({ block: "start", behavior: glide() })], piatti: ["I piatti: ascolta la tua stazione", listen], palinsesto: ["La lavagna: il palinsesto", () => go("palinsesto")], lettere: ["Il sacco della posta", () => go("posta")],
    trasmettitore: ["Il trasmettitore: potenza e Guardia", () => go("segnale")], finestra: ["La finestra: le altre stazioni", () => go("stazioni")], dischi: ["Lo scaffale dei dischi", () => go("dischi")], ospite: ["La sedia degli ospiti", () => go("posta")],
  };
  const now = v.listeners.filter((l) => l.now);
  const off = v.now - Date.now();
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={STU_W} h={STU_H} label={`Lo studio: ${PLACES[v.place].label}. In ascolto: ${now.length}`} draw={(g, t) => drawStudio(g, look, t)} focus={240} spots={(Object.keys(STUDIO_SPOTS) as StudioSpot[]).map((k) => ({ ...STUDIO_SPOTS[k], id: k, label: spots[k][0], onClick: spots[k][1] }))} />
      {v.raid ? (
        <section className="oa-raid">
          <span className="spread"><b className="t-red">La Guardia è alla porta</b><small className="faint">si decide entro <Until at={v.raid.until} off={off} /></small></span>
          <p>{v.raid.text}</p>
          <span className="rf-row">{v.raid.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void act("raid", { id: o.id }).then((r) => r && sfx.onair(r.bad ? "spenta" : "furgone"))} />)}</span>
        </section>
      ) : null}
      <div className="spread ph-bar oa-now">
        <span>{v.onNow ? <><What {...v.onNow} /><span className="dim">{v.line}</span></> : <span className="dim">{v.raid ? "Il trasmettitore è spento, e tu trattieni il fiato." : v.quiet ? "Silenzio prudente: si torna in onda da soli, quando il cerchio si allarga." : v.power ? "A quest'ora il palinsesto è vuoto: va in onda solo il fruscio." : "La stazione è spenta."}</span>}</span>
        <span className="rf-row">
          <button className={`btn small ${on?.id === self ? "on" : ""}`} aria-pressed={on?.id === self} disabled={!v.onNow && on?.id !== self} onClick={listen}>{on?.id === self ? "Smetti di ascoltare" : "Ascolta"}</button>
          <button className="btn small" disabled={v.box < 1} onClick={() => void act("box").then((r) => r && sfx.onair("monete"))}><span>Svuota il barattolo</span><small>{fmtCr(v.box)}</small></button>
        </span>
      </div>
      {says}
      {v.white ? <p className="t-violet oa-white">È sabato sera: nessuno dorme. Stanotte la voce non si stanca, e chi ascolta si affeziona il doppio.</p> : null}
      <section ref={deck}>
        <span className="spread"><span className="label">In diretta</span><span className="rf-row"><small className="faint">{v.white ? "voce senza limiti, stanotte" : v.voice === 1 ? "resta una diretta, oggi" : `restano ${v.voice} dirette, oggi`}</small><Pips n={v.voice} max={v.voiceMax} tone="amber" label={v.voice === 1 ? "Resta una diretta, oggi" : `Restano ${v.voice} dirette, oggi`} /></span></span>
        <p className="dim">Una diretta ben condotta vale più di qualunque ora registrata: chi ascolta torna, e il barattolo si riempie.</p>
        <Picker pick={pick} set={setPick} skip={["silenzi"]} mastery={v.mastery} />
        <span className="rf-row"><button className="btn primary" disabled={Boolean(v.liveWhy)} onClick={() => void act("live", pick)}><span>Vai in diretta</span>{v.liveWhy ? <small>{v.liveWhy}</small> : <small>{`${SHOWS[pick.s].label}, ${GENRES[pick.g].label}`}</small>}</button></span>
      </section>
      <section>
        <span className="spread"><span className="label">Chi ti ascolta</span><small className="faint">{`${now.length} adesso, con ${fmtN(v.crowd)} orecchie intorno. Affezionati: ${v.fans}. Il segnale arriva a ${v.reach} persone.`}</small></span>
        {v.listeners.length ? <div className="oa-ears">{v.listeners.map((l) => <button key={l.id} className={l.now ? "now" : ""} disabled={!l.name} title={`${l.name ?? l.handle}, ${l.trade}, ${l.city}: ${ACTS[l.act]?.label ?? ""}`} onClick={() => openPerson(l.id)}><FaceImg face={l.face} /><span><b>{l.name ?? l.handle}</b><small className="dim">{l.city}</small><small className={l.now ? "t-green" : "faint"}>{l.now ? "in ascolto" : ACTS[l.act]?.label ?? ""}</small><i className="oa-love" role="img" aria-label={`Affetto ${l.love} su 100`}><b className={l.love >= 60 ? "fan" : ""} style={{ width: `${l.love}%` }} /></i></span></button>)}</div>
          : <p className="dim">Ancora nessuno. Il primo ascoltatore arriva quando meno te lo aspetti.</p>}
      </section>
      <section>
        <span className="spread"><span className="label">Gli attrezzi</span><small className="faint">{`${WEATHER[v.sky as Weather]}, fuori`}</small></span>
        <div className="oa-kit">{KIT_KEYS.map((k) => { const n = v.kit[k]; const s = KIT[k].steps[n]!; const up = KIT[k].steps[n + 1]; return <article key={k}><span className="spread"><b>{KIT[k].label}</b><Pips n={n + 1} max={4} tone="cyan" label={`grado ${n + 1} su 4`} /></span><span>{s.label}</span><small className="dim">{s.note}</small>{up ? <button className="btn small" disabled={ctx.state.me.credits < up.cost} onClick={() => void act("kit", { id: k }).then((r) => r && sfx.cash())}><span>{up.label}</span><small className="t-amber">{fmtCr(up.cost)}</small></button> : <small className="t-green">di meglio non ce n'è</small>}</article>; })}</div>
      </section>
      {SET_KEYS.map((k) => (
        <section key={k}><span className="label">{SETUP[k].label}</span><span className="rf-row">{Object.entries(SETUP[k].opts).map(([id, o]) => { const mine = !o.cost || v.owned.includes(`${k}.${id}`); return <button key={id} className={`btn small ${v.setup[k] === id ? "on" : ""}`} aria-pressed={v.setup[k] === id} disabled={!mine && ctx.state.me.credits < o.cost} onClick={() => (sfx.onair("tasto"), void act("setup", { k, id }))}><span>{o.label}</span>{mine ? null : <small className="t-amber">{fmtCr(o.cost)}</small>}</button>; })}</span></section>
      ))}
      <section><Sign key={`${v.name}${v.freq}`} {...p} /></section>
    </div>
  );
}
/** Un programma e una musica: serve per la diretta e per il palinsesto. */
export function Picker({ pick, set, skip = [], mastery }: { pick: Cell; set: (c: NonNullable<Cell>) => void; skip?: ShowId[]; mastery: OnAirView["mastery"] }) {
  const s = pick?.s ?? "musica";
  const g = pick?.g ?? "sintetica";
  const d = SHOWS[s];
  return (
    <div className="oa-pick">
      <div className="oa-shows" role="group" aria-label="Il programma">{SHOW_IDS.filter((k) => !skip.includes(k)).map((k) => <button key={k} className={pick && k === s ? "on" : ""} aria-pressed={Boolean(pick && k === s)} onClick={() => (sfx.onair("tasto"), set({ s: k, g }))}><ShowImg id={k} /><span>{SHOWS[k].label}</span></button>)}</div>
      <div className="oa-genres" role="group" aria-label="La musica">{GENRE_IDS.map((k) => <button key={k} className={pick && k === g ? "on" : ""} aria-pressed={Boolean(pick && k === g)} disabled={d.mus === 0} onClick={() => (sfx.onair("tasto"), set({ s, g: k }))}><Dot g={k} />{GENRES[k].label}</button>)}</div>
      {pick ? <p className="dim oa-note"><span>{d.note}</span> <small className="faint">{`Ore buone: ${h2(d.best[0])}–${h2(d.best[1])}`}</small> <Pips n={mastery[s] ?? 0} max={5} tone="cyan" label={`mestiere ${mastery[s] ?? 0} su 5`} /></p> : null}
    </div>
  );
}
