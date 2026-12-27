// Oggi: la stanza di casa, la riga della giornata, le carte di quello che ti aspetta, i propositi, il diario e le abitudini.
// Non decide niente: mostra quello che gli altri sistemi sanno già e porta nel posto giusto.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { closedTabs } from "../../../shared/guide.ts";
import { fmtCr, latticeClock } from "../../../shared/rules.ts";
import { AIMS_MAX, AIM_GAIN, AREAS, AREA_IDS, FULL_GAIN, MOODS, MOOD_IDS, NOTE_MAX, aimById, type AreaId, type Card, type Habits, type MoodId, type Page, type SpotId, type TodayView, type Tone } from "../../../shared/today.ts";
import { sfx } from "../audio.ts";
import { drawHome, HOME_H, HOME_SPOTS, HOME_W, type HomeView } from "../home-art.ts";
import { net } from "../net.ts";
import { ALWAYS, TAB_NAMES, usePins } from "../tabs.ts";
import { drawDayIcon, TI } from "../today-icons.ts";
import { openAgency } from "./Agency.tsx";
import { openOnAir } from "./OnAir.tsx";
import { openCalls } from "./Calls.tsx";
import { openAlias } from "./Alias.tsx";
import { openSky } from "./Sky.tsx";
import { openOrbit } from "./Orbit.tsx";
import { openRobot } from "./Robot.tsx";
import { openNumbers } from "./Numbers.tsx";
import { openSlow } from "./Slow.tsx";
import { openSala } from "./Sala.tsx";
import { openTraffic } from "./Traffic.tsx";
import { openRecord } from "./Record.tsx";
import { openCourt } from "./Court.tsx";
import { openVan } from "./Van.tsx";
import { openBench } from "./Bench.tsx";
import { Left, Live } from "./BenchBits.tsx";
import { FaceImg, goBlock, openPeople, openPerson, openPhoto, openRadio, openSite, openStreet, openTravel } from "./Crowd.tsx";
import type { DeckCtx, ViewId } from "./Deck.tsx";
import { hhmm, Snap } from "./PhoneBits.tsx";
import { fmtN, Tiny } from "./Travel.tsx";

type Tab = "oggi" | "diario" | "abitudini";
const TABS: Record<Tab, string> = { oggi: "Oggi", diario: "Diario", abitudini: "Abitudini" };
const TONES: Record<Tone, [string, string]> = { urgente: ["adesso", "red"], aperto: ["in sospeso", "amber"], invito: ["un invito", "cyan"], gusto: ["fa per te", "green"], diverso: ["mai provato", "violet"] };
const SPOTS: Record<SpotId, string> = { porta: "La porta: il palazzo", telefono: "Il telefono", terminale: "Il terminale: la mappa", radio: "La radio: l'etere", banco: "Il banco da lavoro", sughero: "Il sughero: l'agenzia", valigia: "La valigia: i viaggi", finestra: "La finestra: la città", letto: "Il letto", borsone: "Il borsone: sul posto", giornale: "Il giornale: la cronaca", diario: "Il diario" };
const DAYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const DAY = 86400_000;
const dayOf = (d: number) => latticeClock(d * DAY + DAY / 2).slice(0, 10);
export const DayIcon = ({ id, k = 1, label }: { id: string; k?: number; label?: string }) => <Tiny w={TI} h={TI} k={k} paint={drawDayIcon} id={id} label={label} />;
const spent = (min: number) => (min < 60 ? `${Math.round(min)} min` : `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`);
let lastTab: Tab = "oggi";

/** Porta dove dice la carta, fino alla sotto-scheda giusta. */
function visit(ctx: DeckCtx, go: Card["go"], home: string) {
  sfx.click();
  const { view, tab, at } = go;
  if (view === "people") return tab === "palazzo" ? goBlock(ctx, at ?? home) : tab === "viaggi" ? openTravel(ctx) : tab === "storie" ? openPeople(ctx, "stories") : tab === "ritrovi" ? openPeople(ctx, "gather") : at ? openStreet(ctx, at) : ctx.go("people");
  if (view === "radio") return tab ? openRadio(ctx, tab) : ctx.go("radio");
  if (view === "site") return tab ? openSite(ctx, tab) : ctx.go("site");
  if (view === "photo") return tab ? openPhoto(ctx, tab) : ctx.go("photo");
  if (view === "agency") return openAgency(ctx, tab ?? "");
  if (view === "onair") return openOnAir(ctx, tab ?? "");
  if (view === "calls") return openCalls(ctx, tab ?? "");
  if (view === "van") return openVan(ctx, tab ?? "");
  if (view === "court") return openCourt(ctx, tab ?? "");
  if (view === "alias") return openAlias(ctx, tab ?? "");
  if (view === "robot") return openRobot(ctx, tab ?? "");
  if (view === "numbers") return openNumbers(ctx, tab ?? "");
  if (view === "slow") return openSlow(ctx, tab ?? "");
  if (view === "traffic") return openTraffic(ctx, tab ?? "");
  if (view === "sala") return openSala(ctx, tab ?? "");
  if (view === "orbit") return openOrbit(ctx, tab ?? "");
  if (view === "sky") return openSky(ctx, tab ?? "");
  if (view === "record") return openRecord(ctx, tab ?? "");
  if (view === "bench") return openBench(ctx, tab ?? "");
  ctx.go(view as ViewId);
}

export function TodayPanel({ ctx }: { ctx: DeckCtx }) {
  const [v, setV] = useState<TodayView | null>(null);
  const [tab, setTabRaw] = useState<Tab>(lastTab);
  const [err, setErr] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const setTab = useCallback((t: Tab) => (sfx.click(), (lastTab = t), setErr(null), setTabRaw(t)), []);
  const act = useCallback(async (cmd: string, more: Record<string, unknown> = {}) => {
    const r = await net.do("today", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setErr(r.error ?? "qualcosa non ha funzionato"), null;
    setErr(null);
    return r.data;
  }, []);
  const load = useCallback(async () => {
    const r = await net.do("today", { cmd: "view" }, true);
    if (r.ok) setV(r.data as TodayView);
  }, []);
  const where = ctx.state.me.travel?.to ?? "";
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(t);
  }, [load, where]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  return (
    <div ref={top} className="panel trip rf ph bn td">
      <div className="panel-head">
        <span className="trip-title"><b>{dayOf(v.d)}</b><span className="faint">{v.city}</span></span>
        <span className="trip-when"><span className="t-amber">{hhmm(v.hour)}</span> <span className="faint">{WEATHER[v.sky as Weather]}</span></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Oggi">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
            <span>{TABS[t]}</span>
            {t === "diario" && v.pages ? <span className="chip violet">{v.pages}</span> : null}
          </button>
        ))}
      </div>
      <div className="panel-body list trip-body rf-body">
        {tab === "oggi" ? <Now v={v} ctx={ctx} err={err} act={async (c, m) => { const d = await act(c, m); if (d) setV(d as TodayView); return Boolean(d); }} diary={() => setTab("diario")} />
          : tab === "diario" ? <Diary err={err} act={act} />
          : <HabitsTab ctx={ctx} act={act} home={v.city} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ oggi
type Act = (cmd: string, more?: Record<string, unknown>) => Promise<boolean>;
function Now({ v, ctx, act, err, diary }: { v: TodayView; ctx: DeckCtx; act: Act; err: string | null; diary: () => void }) {
  const cards = useRef<HTMLElement>(null);
  const [mark, setMark] = useState<string | null>(null);
  const [far, setFar] = useState<string | null>(null);
  const off = ctx.serverNow - Date.now();
  const closed = closedTabs(ctx.state);
  const look: HomeView = { city: v.city, hour: v.hour, sky: v.sky, use: v.home.use, look: v.home.look, asleep: v.home.asleep, away: Boolean(v.abroad), lit: v.lit, day: v.d };
  const dflt: Record<SpotId, Card["go"]> = {
    porta: { view: "people", tab: "palazzo", at: v.city }, letto: { view: "people", tab: "palazzo", at: v.city }, finestra: { view: "people", at: v.city }, telefono: { view: "photo" }, terminale: { view: "map" }, radio: { view: "radio" }, banco: { view: "bench" }, sughero: { view: "agency" },
    valigia: { view: "people", tab: "viaggi" }, borsone: { view: "site" }, giornale: { view: "world" }, diario: { view: "today" },
  };
  const touch = (id: SpotId) => {
    void net.do("today", { cmd: "touch", id }, true);
    if (id === "diario") return diary();
    const c = v.cards.find((x) => x.spot === id);
    if (c && mark !== c.id) {
      sfx.click(), setMark(c.id), setFar(null);
      return cards.current?.querySelector(`[data-card="${c.id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    const go = c?.go ?? dflt[id];
    if (closed.includes(go.view)) return sfx.click(), setFar(`${TAB_NAMES[go.view as ViewId]}: si apre più avanti, facendo esperienza.`);
    visit(ctx, go, v.city);
  };
  return (
    <>
      <Live
        w={HOME_W} h={HOME_H} label={v.abroad ? `La tua stanza a ${v.city}, vuota` : `La tua stanza a ${v.city}`} draw={(g, t) => drawHome(g, look, t)} focus={250} className="td-home"
        spots={(Object.keys(HOME_SPOTS) as SpotId[]).reverse().map((k) => ({ ...HOME_SPOTS[k], id: k, label: SPOTS[k], tone: v.lit.includes(k) ? "on" as const : undefined, onClick: () => touch(k) }))}
      />
      <p className="td-hello">{v.hello}</p>
      {far ? <p className="dim td-far">{far}</p> : null}
      <DayLine v={v} go={(g) => visit(ctx, g, v.city)} />
      <section ref={cards}>
        <span className="spread"><span className="label">Che cosa ti aspetta</span><small className="faint">scelto da come giochi</small></span>
        {v.cards.length ? (
          <div className="td-cards">
            {v.cards.map((c) => (
              <article key={c.id} data-card={c.id} className={`td-card ${c.tone} ${mark === c.id ? "on" : ""}`}>
                <div className="td-pic">{c.who ? <button className="td-face" aria-label={c.who.name} onClick={() => openPerson(c.who!.id)}><FaceImg face={c.who.face} /></button> : <DayIcon id={`area:${c.area}`} k={2} />}</div>
                <div className="td-txt">
                  <span className="rf-row"><span className={`chip ${TONES[c.tone][1]}`}>{TONES[c.tone][0]}</span>{c.until ? <small className="faint td-left"><Left at={c.until} off={off} /></small> : null}</span>
                  <b>{c.title}</b>
                  <p className="dim td-say">{c.from ? <><b>{c.from}</b>{" · "}</> : null}<span>{c.text}</span></p>
                  <div className="td-foot">
                    <button className="btn small" onClick={() => visit(ctx, c.go, v.city)}>{c.act}</button>
                    {c.pay ? <span className="t-amber">{fmtCr(c.pay)}</span> : null}
                    {c.who ? <small className="faint">{c.who.name}</small> : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="dim">Niente bussa alla porta. È una giornata tutta tua.</p>}
      </section>
      <Aims v={v} act={act} err={err} />
      {v.news.length ? (
        <section>
          <span className="label">Intanto, nel mondo</span>
          <ul className="td-news">
            {v.news.map((n, i) => (
              <li key={i} className={n.k}>
                <small className="faint">{n.k === "mondo" ? "cronaca" : n.k === "gente" ? "gente" : n.k === "posto" ? "un posto" : "il tempo"}</small>
                {n.go && !closed.includes(n.go.view) ? <button className="td-link" onClick={() => visit(ctx, n.go!, v.city)}>{n.from ? <><b>{n.from}</b>{" · "}</> : null}<span>{n.text}</span></button> : <span>{n.text}</span>}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
/** La giornata su una riga: la luce delle ore, gli appuntamenti, e dove siamo arrivati. */
function DayLine({ v, go }: { v: TodayView; go: (g: Card["go"]) => void }) {
  const next = v.slots.filter((s) => (s.to ?? s.from) >= v.hour).slice(0, 6);
  const pc = (h: number) => `${((Math.max(0, Math.min(24, h)) / 24) * 100).toFixed(2)}%`;
  // chi si sovrappone scende di una riga
  const rows: number[] = [];
  const lay = v.slots.map((s) => { const a = Math.max(0, s.from); const b = Math.max(a + 0.7, s.to ?? 0); let r = rows.findIndex((x) => x <= a); if (r < 0) r = rows.length < 3 ? rows.length : 2; rows[r] = b; return { s, a, b: Math.min(24, b), r }; });
  return (
    <section>
      <span className="label">La giornata</span>
      <div className="td-line" role="img" aria-label={`Sono le ${hhmm(v.hour)}. Appuntamenti: ${v.slots.length}`}>
        <div className="td-sky" />
        {[0, 6, 12, 18].map((h) => <span key={h} className="td-h faint" style={{ left: pc(h) }}>{h}</span>)}
        {lay.map(({ s, a, b, r }) => <span key={s.id} className={`td-slot ${s.k} ${(s.to ?? s.from) < v.hour ? "past" : ""}`} style={{ left: pc(a), width: s.to === null ? undefined : pc(b - a), top: 22 + r * 9 }} title={s.title} />)}
        <i className="td-now" style={{ left: pc(v.hour) }} />
      </div>
      {next.length ? (
        <ul className="td-next">
          {next.map((s) => (
            <li key={s.id} className={s.k}>
              <b className={s.from <= v.hour && s.to !== null ? "t-green" : "t-amber"}>{s.from <= v.hour && s.to !== null ? "adesso" : hhmm(s.from)}</b>
              {s.go ? <button className="td-link" onClick={() => go(s.go!)}>{s.title}</button> : <span>{s.title}</span>}
              <small className="faint">{s.sub}</small>
            </li>
          ))}
        </ul>
      ) : <p className="dim">Fino a mezzanotte non hai appuntamenti.</p>}
    </section>
  );
}
function Aims({ v, act, err }: { v: TodayView; act: Act; err: string | null }) {
  const pick = (id: string) => void act("aim", { id }).then((ok) => ok && sfx.click());
  const left = v.offer.filter((id) => !v.aims.some((a) => a.id === id));
  const room = AIMS_MAX - v.aims.length;
  return (
    <section>
      <span className="spread"><span className="label">I propositi di oggi</span><small className="faint">{v.full ? "giornata piena" : `tutti e tre: ${fmtCr(FULL_GAIN.cr)} e ${FULL_GAIN.xp} XP in più`}</small></span>
      {err ? <p className="t-red">{err}</p> : null}
      <div className="td-aims">
        {v.aims.map((a) => {
          const x = aimById.get(a.id)!;
          return (
            <div key={a.id} className={`td-aim mine ${a.done ? "done" : ""}`}>
              <DayIcon id={`area:${x.area}`} />
              <span><b>{x.label}</b><span className="meter"><i style={{ width: `${(a.have / x.n) * 100}%` }} /></span></span>
              {a.done ? <span className="t-green">fatto</span> : <><span className="dim">{`${a.have}/${x.n}`}</span><button className="btn small ghost" aria-label={`Togli: ${x.label}`} onClick={() => pick(a.id)}>×</button></>}
            </div>
          );
        })}
      </div>
      {room > 0 && left.length ? (
        <>
          <small className="dim">{room === AIMS_MAX ? "Scegline fino a tre. Nessuno ti obbliga: se resta lì, domani se ne parla d'altro." : room === 1 ? "C'è posto per un altro." : "C'è posto per altri due."}</small>
          <div className="td-offers">
            {left.map((id) => {
              const x = aimById.get(id)!;
              return (
                <button key={id} className="td-offer" onClick={() => pick(id)}>
                  <DayIcon id={`area:${x.area}`} />
                  <span>{x.label}</span>
                  <small className="t-amber">{`${fmtCr(AIM_GAIN[x.size].cr)}, ${AIM_GAIN[x.size].xp} XP`}</small>
                </button>
              );
            })}
          </div>
          {v.swapped ? null : <button className="btn small ghost td-swap" onClick={() => void act("swap").then((ok) => ok && sfx.click())}>Altre idee (una volta al giorno)</button>}
        </>
      ) : null}
    </section>
  );
}

// ------------------------------------------------------------------ il diario
type Ask = (cmd: string, more?: Record<string, unknown>) => Promise<unknown>;
const topOf = (p: Page) => (Object.entries(p.by) as [AreaId, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
function Diary({ act, err }: { act: Ask; err: string | null }) {
  const [pages, setPages] = useState<Page[] | null>(null);
  const [at, setAt] = useState(0);
  const load = useCallback(async () => { const d = await act("diary"); if (d) setPages(d as Page[]); }, [act]);
  useEffect(() => void load(), [load]);
  if (!pages) return <p className="dim">Un attimo…</p>;
  const p = pages[Math.min(at, pages.length - 1)]!;
  const turn = (n: number) => (sfx.click(), setAt(Math.max(0, Math.min(pages.length - 1, n))));
  return (
    <>
      <section>
        <span className="spread"><span className="label">Le pagine</span><small className="faint">{pages.length === 1 ? "la prima: si riempie da sola" : `${pages.length} giorni`}</small></span>
        <div className="td-days">
          {pages.map((x, i) => { const a = topOf(x); return <button key={x.d} className={i === at ? "on" : ""} style={{ background: a ? AREAS[a].color : undefined }} aria-label={dayOf(x.d)} title={x.title} onClick={() => turn(i)}>{x.full ? "★" : ""}</button>; }).reverse()}
        </div>
      </section>
      <PageView key={p.d} p={p} today={at === 0} act={act} err={err} saved={load} />
      <div className="spread">
        <button className="btn small" disabled={at >= pages.length - 1} onClick={() => turn(at + 1)}>Il giorno prima</button>
        <button className="btn small" disabled={at === 0} onClick={() => turn(at - 1)}>Il giorno dopo</button>
      </div>
    </>
  );
}
function PageView({ p, today, act, err, saved }: { p: Page; today: boolean; act: Ask; err: string | null; saved: () => Promise<void> }) {
  const [text, setText] = useState(p.note);
  const by = (Object.entries(p.by) as [AreaId, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <article className="td-page">
      <div className="td-left-col">
        {p.pic ? <Snap pic={p.pic} label={`${p.city}, ${WEATHER[p.sky as Weather]}`} /> : null}
        <small className="faint">{`${p.city}, ${WEATHER[p.sky as Weather]}`}</small>
        <div className="td-by">{by.slice(0, 8).map(([k, n]) => <span key={k} title={AREAS[k].label}><DayIcon id={`area:${k}`} label={AREAS[k].label} /><small>{fmtN(n)}</small></span>)}</div>
      </div>
      <div className="td-write">
        <span className="spread"><small className="faint">{today ? "oggi, finora" : dayOf(p.d)}</small>{p.mood && !today ? <DayIcon id={`umore:${p.mood}`} label={MOODS[p.mood]} /> : null}</span>
        <h3>{p.title}</h3>
        {p.lines.map((l, i) => <p key={i}>{l}</p>)}
        {p.marks.length ? <div className="rf-row td-marks">{p.marks.map((m, i) => <span key={i} className={`chip ${m.k === "traguardo" ? "amber" : m.k === "arresto" ? "red" : m.k === "grado" ? "green" : "cyan"}`}>{m.k === "arrivo" ? `Arrivo a ${m.text}` : m.text}</span>)}</div> : null}
        <dl className="td-facts">
          <div><dt>Al deck</dt><dd>{spent(p.min)}</dd></div>
          <div><dt>Crediti</dt><dd className={p.cr < 0 ? "t-red" : "t-amber"}>{`${p.cr > 0 ? "+" : ""}${fmtCr(p.cr)}`}</dd></div>
          <div><dt>Esperienza</dt><dd className="t-green">{`+${fmtN(p.xp)} XP`}</dd></div>
          {p.aims.length ? <div><dt>Propositi</dt><dd>{`${p.aims.filter((a) => a.done).length} su ${p.aims.length}`}</dd></div> : null}
        </dl>
        {today ? (
          <div className="td-moods" role="group" aria-label="Com'è andata">
            {MOOD_IDS.map((m) => <button key={m} className={p.mood === m ? "on" : ""} aria-pressed={p.mood === m} aria-label={MOODS[m]} title={MOODS[m]} onClick={() => void act("mood", { id: p.mood === m ? null : m }).then((ok) => ok && (sfx.click(), saved()))}><DayIcon id={`umore:${m}`} /></button>)}
            {p.mood ? <small className="dim">{MOODS[p.mood as MoodId]}</small> : <small className="faint">Com'è andata?</small>}
          </div>
        ) : null}
        <label className="td-note">
          <small className="faint">Una nota a mano</small>
          <textarea maxLength={NOTE_MAX} rows={3} value={text} placeholder="Quello che le altre righe non dicono." onChange={(e) => setText(e.target.value)} />
        </label>
        {err ? <p className="t-red">{err}</p> : null}
        {text !== p.note ? <button className="btn small" onClick={() => void act("note", { d: p.d, text }).then(() => (sfx.click(), saved()))}>Scrivi sul diario</button> : null}
      </div>
    </article>
  );
}

// ------------------------------------------------------------------ le abitudini, e le schede da tenere
function HabitsTab({ ctx, act, home }: { ctx: DeckCtx; act: Ask; home: string }) {
  const [h, setH] = useState<Habits | null>(null);
  useEffect(() => void act("habits").then((d) => d && setH(d as Habits)), [act]);
  const [pins, setPins] = usePins(ctx.state.me.id);
  const top = useMemo(() => (h ? (Object.entries(h.share) as [AreaId, number][]).sort((a, b) => b[1] - a[1]) : []), [h]);
  if (!h) return <p className="dim">Un attimo…</p>;
  const closed = closedTabs(ctx.state);
  const mh = Math.max(1, ...h.hours);
  const mw = Math.max(1, ...h.week);
  const flip = (id: ViewId) => (sfx.click(), setPins({ ids: pins.ids.includes(id) ? pins.ids.filter((x) => x !== id) : [...pins.ids, id] }));
  // le schede dei tuoi interessi, più le due che servono a tutti
  const suggest = () => (sfx.click(), setPins({ on: true, ids: [...new Set<ViewId>(["board", "mail", ...top.filter(([, n]) => n > 0.03).slice(0, 5).map(([k]) => AREAS[k].view as ViewId)])].filter((x) => !ALWAYS.includes(x)) }));
  return (
    <>
      <section>
        <span className="label">Chi sei, a guardarti da fuori</span>
        <p className="td-hello">{`Sei ${h.who}.`}</p>
        {top.length ? (
          <ul className="td-share">
            {top.slice(0, 8).map(([k, n]) => (
              <li key={k}><DayIcon id={`area:${k}`} /><span>{AREAS[k].label}</span><span className="meter"><i style={{ width: `${(n / top[0]![1]) * 100}%`, background: AREAS[k].color }} /></span><b>{`${Math.round(n * 100)}%`}</b></li>
            ))}
          </ul>
        ) : <p className="dim">Ancora niente: le abitudini si vedono dopo.</p>}
        <small className="faint">Le ultime due settimane contano più di tutto il resto.</small>
      </section>
      <section>
        <span className="label">Quando ti siedi al deck</span>
        <div className="td-hist" role="img" aria-label="Minuti per ora del giorno">{h.hours.map((n, i) => <span key={i} title={`${i}:00, ${spent(n)}`}><i style={{ height: `${(n / mh) * 100}%` }} />{i % 6 === 0 ? <small className="faint">{i}</small> : null}</span>)}</div>
        <div className="td-hist week" role="img" aria-label="Minuti per giorno della settimana">{DAYS.map((d, i) => { const n = h.week[i] ?? 0; return <span key={d} title={spent(n)}><i style={{ height: `${(n / mw) * 100}%` }} /><small className="faint">{d}</small></span>; })}</div>
        <dl className="td-facts">
          <div><dt>Pagine di diario</dt><dd>{fmtN(h.days)}</dd></div>
          <div><dt>Tempo al deck</dt><dd>{spent(h.min)}</dd></div>
          <div><dt>Propositi mantenuti</dt><dd className="t-green">{fmtN(h.kept)}</dd></div>
          <div><dt>Giornate piene</dt><dd className="t-amber">{fmtN(h.full)}</dd></div>
          {h.best ? <div><dt>Il giorno più intenso</dt><dd>{dayOf(h.best.d)}</dd></div> : null}
        </dl>
      </section>
      {h.never.length ? (
        <section>
          <span className="spread"><span className="label">Non l'hai ancora provato</span><small className="faint">{`${AREA_IDS.length - h.never.length} su ${AREA_IDS.length}`}</small></span>
          <div className="td-offers">{h.never.map((k) => { const shut = closed.includes(AREAS[k].view); return <button key={k} className="td-offer" disabled={shut} onClick={() => visit(ctx, { view: AREAS[k].view }, home)}><DayIcon id={`area:${k}`} /><span>{AREAS[k].label}</span>{shut ? <small className="faint">più avanti</small> : null}</button>; })}</div>
        </section>
      ) : null}
      <section>
        <span className="label">Le tue schede</span>
        <p className="dim">Di schede ce ne sono tante. Puoi tenere solo le tue: le altre restano a un tocco, e quelle che chiamano si vedono sempre. Vale per questo dispositivo.</p>
        <div className="rf-row">
          <button className={`btn small ${pins.on ? "" : "on"}`} aria-pressed={!pins.on} onClick={() => (sfx.click(), setPins({ on: false }))}>Tutte</button>
          <button className={`btn small ${pins.on ? "on" : ""}`} aria-pressed={pins.on} onClick={() => (sfx.click(), setPins({ on: true }))}>Solo le mie</button>
          <button className="btn small" disabled={!top.length} onClick={suggest}>Scegli tu, da come gioco</button>
        </div>
        {pins.on ? <div className="td-pins">{(Object.keys(TAB_NAMES) as ViewId[]).filter((x) => !ALWAYS.includes(x) && !closed.includes(x)).map((x) => <button key={x} className={`btn small ${pins.ids.includes(x) ? "on" : ""}`} aria-pressed={pins.ids.includes(x)} onClick={() => flip(x)}>{TAB_NAMES[x]}</button>)}</div> : null}
        <div className="rf-row"><span className="dim">Quando torni si apre</span>{(["today", "map"] as const).map((x) => <button key={x} className={`btn small ${pins.start === x ? "on" : ""}`} aria-pressed={pins.start === x} onClick={() => (sfx.click(), setPins({ start: x }))}>{TAB_NAMES[x]}</button>)}</div>
      </section>
    </>
  );
}
