// Il meteo: la terrazza con gli strumenti e il cielo da guardare. Le altre pagine: views/SkyMap.tsx, views/SkyWork.tsx, views/SkyStorm.tsx.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HAZARDS, LEVELS, roseOf } from "../../../shared/air.ts";
import { WEATHER } from "../../../shared/crowd.ts";
import { fmtCr, NUM_LOCALE } from "../../../shared/rules.ts";
import { CLOUDS, CLOUD_IDS, GAS, PROBE_COST, PROBE_H, REMEDIES, REMEDY_IDS, SIGHTS, SIGHT_IDS, sightOf, TOOLS, TOOL_IDS, TROUBLES, ZONES, type CloudId, type SightId, type SkyReply, type SkyView, type ToolId } from "../../../shared/sky.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawTetto, drawWx, TETTO_H, TETTO_W, tettoSpot, WX_H, WX_W } from "../sky-art.ts";
import { CARD_H, CARD_W, cloudCard, DOME_H, DOME_W, drawCard, drawDome, sightCard, type DomeView } from "../sky-dome.ts";
import type { Weather } from "../../../shared/crowd.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Almanac, Forecasts } from "./SkyWork.tsx";
import { Alerts, Hunt } from "./SkyStorm.tsx";
import { Chart } from "./SkyMap.tsx";
import { askedOf, openPerson } from "../doors.ts";
import { hhmm, Left, Live, Says, Tiny, type Say } from "./Bits.tsx";

export type SkTab = "tetto" | "carta" | "previsioni" | "cielo" | "caccia" | "allerte" | "almanacco";
const TABS: Record<SkTab, string> = { tetto: "Terrazza", carta: "Carta del tempo", previsioni: "Previsioni", cielo: "Guarda su", caccia: "Temporali", allerte: "Allerte", almanacco: "Almanacco" };
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<SkyReply | null>;
export type P = { v: SkyView; act: Act; says: ReactNode; go: (t: SkTab) => void; ctx: DeckCtx };
let lastTab: SkTab = "tetto";
/** Da un'altra pagina: apre il meteo sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as SkTab; };
/** Una lettura che non è la vista: fotogrammi, tabelloni, serie. */
export function useAsk<T>(cmd: string, more: Record<string, unknown>, deps: unknown[]): T | null {
  const [d, setD] = useState<T | null>(null);
  useEffect(() => { let on = true; void net.do("sky", { cmd, ...more }, true).then((r) => { if (on && r.ok) setD(r.data as T); }); return () => { on = false; }; }, deps);
  return d;
}
export const Wx = ({ w, night = false, k = 1 }: { w: Weather; night?: boolean; k?: number }) => <Tiny w={WX_W} h={WX_H} k={k} id={`${w}|${night ? 1 : 0}`} paint={paintWx} label={WEATHER[w]} />;
const paintWx = (g: CanvasRenderingContext2D, id: string) => { const [w, n] = id.split("|"); drawWx(g, w as Weather, n === "1"); };
/** Il server scrive i decimali all'italiana: per chi gioca in inglese, il punto. */
export const num = (s: string) => (NUM_LOCALE.startsWith("en") ? s.replace(/(\d),(\d)/g, "$1.$2") : s);
export const LV = ["", "giallo", "arancio", "rosso"];
export const Level = ({ n }: { n: number }) => (n ? <span className={`sk-lv ${LV[n]}`}>{LEVELS[n]}</span> : null);
export const deg = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n))}°`;

export function SkyPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("sky"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<SkyView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<SkTab>(lastTab);
  const go = useCallback((t: SkTab) => { sfx.sky("tasto"), (lastTab = t), setSays(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async (open = false) => { const r = await net.do("sky", { cmd: "view", open }, true); if (r.ok) setV((r.data as SkyReply).view); }, []);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 45_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("sky", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as SkyReply;
    if (!x?.view) return null;
    setV(x.view), setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains.map(num), bad: Boolean(x.bad) } : null);
    return x;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, go, ctx }, bad = v.tools.filter((t) => t.bad).length;
  const chip: Partial<Record<SkTab, string>> = { tetto: v.probe && !v.probe.up ? "!" : bad ? String(bad) : undefined, previsioni: v.offers.length ? String(v.offers.length) : undefined, caccia: v.chase && !v.chase.over ? "!" : undefined, allerte: v.alerts.length ? String(v.alerts.length) : undefined };
  return (
    <div className="panel trip rf ph bn rg sk">
      <div className="panel-head">
        <span className="trip-title"><b>Meteo</b><span className="faint">il tempo che fa, e quello che farà</span></span>
        <span className="trip-when sk-now"><Wx w={v.air.w} night={v.sun < -3} /><span>{v.city}</span><b>{deg(v.air.t)}</b><Level n={v.risk.level} /><span className="faint">{hhmm(v.hour)}</span></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Meteo">
        {(Object.keys(TABS) as SkTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "tetto" ? <Roof {...p} /> : tab === "carta" ? <Chart {...p} /> : tab === "previsioni" ? <Forecasts {...p} /> : tab === "cielo" ? <Up {...p} /> : tab === "caccia" ? <Hunt {...p} /> : tab === "allerte" ? <Alerts {...p} /> : <Almanac {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ la terrazza
function Roof({ v, act, says }: P) {
  const [on, setOn] = useState<ToolId | null>(v.tools.find((t) => t.bad)?.id ?? null);
  const [shop, setShop] = useState(false);
  const mine = new Set(v.tools.map((t) => t.id)), x = v.tools.find((t) => t.id === on) ?? null, r = v.roof, off = v.now - Date.now(), bad = v.tools.filter((t) => t.bad), p = v.probe;
  const pick = (id: ToolId) => (sfx.sky("tasto"), setOn(id));
  return (
    <>
      <Live w={TETTO_W} h={TETTO_H} label={`La terrazza di casa a ${r.city}, con il tempo che fa adesso`} draw={(g, t) => drawTetto(g, { city: r.city, hour: r.hour, sun: r.sun, moon: v.moon, air: r.air, seed: r.city.length * 13 + r.city.charCodeAt(0), tools: v.tools, probe: Boolean(p?.up), kp: v.kp }, t)}
        spots={TOOL_IDS.map((id) => { const q = v.tools.find((t) => t.id === id); return { id, ...tettoSpot(id), tone: on === id ? "on" : q?.bad ? "bad" : "", label: q ? `${TOOLS[id].label}: ${q.bad ? TROUBLES[q.bad].label : num(q.reads)}` : `${TOOLS[id].label}: manca`, onClick: () => pick(id) }; })} />
      {says}
      <dl className="rg-tiles">
        <div><dt>{`a ${r.city} adesso`}</dt><dd>{WEATHER[r.air.w]}</dd></div>
        <div><dt>la tua bravura</dt><dd>{`${v.skill}%`}</dd><small className="faint">{`l'Ufficio meteorologico: ${v.desk}%`}</small></div>
        <div><dt>strumenti</dt><dd>{`${v.tools.length} su ${TOOL_IDS.length}`}</dd>{bad.length ? <small className="t-red">{bad.length === 1 ? "uno non risponde" : `${bad.length} non rispondono`}</small> : <small className="faint">tutti in ordine</small>}</div>
      </dl>
      {on && !mine.has(on) ? (
        <section className="rg-sheet"><span className="spread"><b>{TOOLS[on].label}</b><span className="t-amber">{fmtCr(TOOLS[on].cost)}</span></span><p className="dim">{TOOLS[on].note}</p><span className="rg-pills"><button className="btn primary" disabled={v.credits < TOOLS[on].cost} onClick={() => void act("buy", { id: on }).then((q) => q && sfx.sky("vite"))}>Compra e monta</button><small className="faint">{`+${Math.round(TOOLS[on].q * 0.8)}% di bravura`}</small></span></section>
      ) : x ? (
        <section className="rg-sheet">
          <span className="spread"><b>{TOOLS[x.id].label}</b><b className={x.bad ? "t-red" : "t-cyan"}>{x.bad ? TROUBLES[x.bad].label : num(x.reads)}</b></span>
          <p className="dim">{x.bad ? TROUBLES[x.bad].says : TOOLS[x.id].note}</p>
          {x.bad ? <><span className="label">Che cosa ci vuole?</span><span className="rg-pills">{REMEDY_IDS.map((h) => <button key={h} className="btn" onClick={() => void act("fix", { id: x.id, how: h }).then((q) => q && sfx.sky(q.bad ? "male" : "bene"))}>{REMEDIES[h]}</button>)}</span></> : <span className="faint">{num(x.sub)}</span>}
        </section>
      ) : <p className="dim">Tocca uno strumento per leggerlo, o un cerchio vuoto per vedere che cosa ci starebbe bene.</p>}
      <section>
        <span className="label">Il pallone sonda</span>
        {p?.up ? <p className="spread"><span>{`Sta salendo. Scoppierà a ${p.km.toLocaleString(NUM_LOCALE)} chilometri, e poi scenderà dove dice il vento.`}</span><Left at={p.at} off={off} /></p>
          : p ? <p className="spread sk-found"><span>{`${p.who} l'ha trovata a ${p.city}: è salita fino a ${p.km.toLocaleString(NUM_LOCALE)} chilometri.`}</span><span className="rg-pills"><button className="btn small" onClick={() => p.pid && openPerson(p.pid)}>Chi è?</button><button className="btn small primary" onClick={() => void act("recover").then((q) => q && sfx.sky("bene"))}>{p.city === v.city ? "Vai a riprenderla" : "Falla spedire"}</button></span></p>
            : <><p className="dim">{`Porta su gli strumenti e per ${PROBE_H} ore le previsioni migliorano. Poi cade, e qualcuno la trova. Costa ${fmtCr(PROBE_COST)}.`}</p><span className="rg-pills">{GAS.map((g, i) => <button key={g.label} className="btn" disabled={v.credits < PROBE_COST} title={g.note} onClick={() => void act("launch", { gas: i }).then((q) => q && sfx.sky("lancio"))}>{g.label}</button>)}</span></>}
        {v.freshUntil > v.now ? <p className="spread t-green"><span>Dati freschi dall'alto: previsioni più precise</span><Left at={v.freshUntil} off={off} /></p> : null}
      </section>
      <section>
        <span className="spread"><span className="label">I prossimi tre giorni, secondo te</span><small className="faint">{v.city}</small></span>
        <ol className="sk-strip">{v.forecast.map((f) => <li key={f.h}><small className="faint">{f.h ? `+${f.h} h` : "adesso"}</small><Wx w={f.w} night={isNight(v.hour + f.h)} /><b>{deg(f.t)}</b><small className="dim">{`${f.wind} km/h`}</small></li>)}</ol>
      </section>
      <section>
        <span className="spread"><span className="label">Il catalogo</span><button className="btn small" aria-expanded={shop} onClick={() => (sfx.sky("tasto"), setShop(!shop))}>{shop ? "Chiudi il catalogo" : mine.size === TOOL_IDS.length ? "Tutti gli strumenti" : `Ne mancano ${TOOL_IDS.length - mine.size}`}</button></span>
        {shop ? <ul className="sk-cat">{TOOL_IDS.map((id) => <li key={id}><button onClick={() => pick(id)}><b>{TOOLS[id].label}</b><small className="dim">{TOOLS[id].note}</small><span className={mine.has(id) ? "t-green" : "t-amber"}>{mine.has(id) ? "montato" : fmtCr(TOOLS[id].cost)}</span></button></li>)}</ul> : null}
      </section>
    </>
  );
}
export const isNight = (h: number) => { const q = ((h % 24) + 24) % 24; return q < 6 || q >= 19; };

// ------------------------------------------------------------------ guarda su
const ZONE = ["in alto a sinistra", "in alto al centro", "in alto a destra", "in basso a sinistra", "in basso al centro", "in basso a destra"];
function Up({ v, act, says }: P) {
  const l = v.look, sight = l?.sight ? sightOf(l.sight) : null, H0 = DOME_H - 40;
  const dome: DomeView = l ? { city: l.city, hour: l.hour, sun: l.sun, moon: l.moon, sky: l.sky, cloud: l.cloud ?? "limpido", sight: l.sight, spot: l.spot, seed: l.seed, wind: l.wind } : { city: v.city, hour: v.hour, sun: v.sun, moon: v.moon, sky: v.air.w, cloud: "limpido", sight: null, spot: 0, seed: 5, wind: v.air.wind };
  const nC = CLOUD_IDS.filter((k) => v.clouds[k]).length, nS = SIGHT_IDS.filter((k) => v.sights[k]).length;
  const next = 60 - Math.floor((v.now / 60_000) % 60);
  return (
    <>
      {l ? <Live plain w={DOME_W} h={DOME_H} label={`Il cielo sopra ${l.city}`} draw={(g, t) => drawDome(g, dome, t)}
        spots={l.seen ? [] : Array.from({ length: ZONES }, (_, i) => ({ id: `z${i}`, x: (i % 3) * 160 + 3, y: Math.floor(i / 3) * (H0 / 2) + 3, w: 154, h: H0 / 2 - 6, label: `Guarda ${ZONE[i]}`, onClick: () => void act("spot", { zone: i }).then((q) => q && sfx.sky(q.bad ? "male" : "scoperta")) }))} /> : (
        <div className="sk-shut"><Wx w={v.air.w} night={v.sun < -3} k={3} /><p>{`Sopra ${v.city} c'è un cielo che dura un'ora. Poi cambia.`}</p><button className="btn primary" disabled={!v.looks} onClick={() => void act("look").then((q) => q && sfx.sky("vento"))}>{v.looks ? "Guarda su" : "Basta, per oggi"}</button></div>)}
      {says}
      {l && l.right === null ? <section><span className="label">Che nuvola è?</span><span className="rg-pills sk-four">{l.opts.map((c) => <button key={c} className="btn" onClick={() => void act("name", { id: c }).then((q) => q && sfx.sky(q.bad ? "male" : "bene"))}>{CLOUDS[c].label}</button>)}</span></section>
        : l ? <p className="dim">{`${CLOUDS[l.cloud!].label}. ${CLOUDS[l.cloud!].note}`}</p> : null}
      {l ? <p className={l.seen ? "t-green" : "dim"}>{l.seen && sight ? `${sight.label}: è nel tuo album.` : l.sight ? "E poi c'è qualcos'altro. Tocca il punto del cielo dove lo vedi." : "Se ti sembra di vedere altro, tocca il cielo."}</p> : null}
      {l ? <p className="faint">{`Il cielo cambia fra ${next} minuti · ancora ${v.looks} per oggi`}</p> : null}
      <section>
        <span className="spread"><span className="label">L'album delle nuvole</span><small className="faint">{`${nC} su ${CLOUD_IDS.length}`}</small></span>
        <div className="sk-album">{CLOUD_IDS.map((k) => <Card key={k} v={cloudCard(k)} id={`n${k}`} got={Boolean(v.clouds[k])} label={CLOUDS[k].label} note={CLOUDS[k].note} sub={v.clouds[k] ? `${v.clouds[k]} volte` : "ancora senza nome"} one={v.clouds[k] === 1} />)}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Quello che capita in cielo</span><small className="faint">{`${nS} su ${SIGHT_IDS.length}`}</small></span>
        <div className="sk-album">{SIGHT_IDS.map((k) => { const q = v.sights[k], s = SIGHTS[k]; return <Card key={k} v={sightCard(k)} id={`f${k}`} got={Boolean(q)} label={s.label} note={s.note} sub={q ? q.city : "★".repeat(s.rare)} rare={s.rare} />; })}</div>
      </section>
    </>
  );
}
// le figurine si dipingono una per volta, quando arrivano sullo schermo, e poi restano pronte
const ready = new Map<string, ImageData>(), queue: (() => void)[] = [];
let busy = false;
const pump = () => { const f = queue.shift(); if (!f) return void (busy = false); busy = true; f(); window.setTimeout(pump, 8); };
function Card({ v, id, got, label, note, sub, one = false, rare = 0 }: { v: DomeView; id: string; got: boolean; label: string; note: string; sub: string; one?: boolean; rare?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), key = useMemo(() => JSON.stringify(v), [v]);
  useEffect(() => {
    const c = ref.current, g = c?.getContext("2d");
    if (!c || !g || !got) return;
    const eye = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; eye.disconnect(); const im = ready.get(id); if (im) return g.putImageData(im, 0, 0); queue.push(() => { drawCard(g, JSON.parse(key) as DomeView), ready.set(id, g.getImageData(0, 0, CARD_W, CARD_H)); }); if (!busy) pump(); }, { rootMargin: "120px" });
    eye.observe(c);
    return () => eye.disconnect();
  }, [id, got, key]);
  return <article className={`${got ? "got" : "no"} r${rare}`} title={got ? note : undefined}><canvas ref={ref} width={CARD_W} height={CARD_H} role="img" aria-label={got ? label : "Figurina mancante"} /><b>{got ? label : "?"}</b><small className="faint">{one ? "una volta" : sub}</small></article>;
}
export type { CloudId, SightId };
export const airLine = (v: SkyView) => `${roseOf(v.air.dir)}, ${v.air.wind} km/h · ${Math.round(v.air.hum * 100)}% · ${Math.round(v.air.p)} hPa`;
export const hazard = (k: keyof typeof HAZARDS) => HAZARDS[k].label;
