import { memo, useEffect, useRef, useState } from "react";
import type { GameState, OpView } from "../../../shared/types.ts";
import { fmtCr, latticeClock } from "../../../shared/rules.ts";
import { net, type Snapshot } from "../net.ts";
import { useFrame } from "../hooks.ts";
import { sfx } from "../audio.ts";
import { music } from "../music.ts";
import { tuned, tuneTo } from "../tuner.ts";
import { AudioToggles } from "./AudioToggles.tsx";
import { Hush } from "./Hush.tsx";
import { LangToggle } from "./LangToggle.tsx";
import { CinemaLayer, Rolling } from "../cinema.tsx";
import { JailScreen } from "./Dossier.tsx";
import { MapView } from "./MapView.tsx";
import { Connection } from "./Connection.tsx";
import { Board } from "./Board.tsx";
import { Mail } from "./Mail.tsx";
import { Shop } from "./Shop.tsx";
import { Gateway } from "./Gateway.tsx";
import { Ranks } from "./Ranks.tsx";
import { Feed } from "./Feed.tsx";
import { Career } from "./Career.tsx";
import { AdminView } from "./Admin.tsx";
import { Guide, useTabs } from "./Guide.tsx";
import { AwayCard } from "./Away.tsx";
import { HeistLive } from "./Heist.tsx";
import { pushOff } from "../push.ts";
import { IrcView, useIrc } from "./Irc.tsx";
import { BbsView } from "./Bbs.tsx";
import { LabPanel } from "./Lab.tsx";
import { WorldPanel } from "./World.tsx";
import { PeoplePanel } from "./People.tsx";
import { openTravel, PersonHost } from "./Crowd.tsx";
import { TripStrip } from "./Travel.tsx";
import { RadioPanel, RadioStrip } from "./Radio.tsx";
import { SitePanel, SiteStrip } from "./Site.tsx";
import { AgencyPanel } from "./Agency.tsx";
import { OnAirPanel } from "./OnAir.tsx";
import { CallsPanel } from "./Calls.tsx";
import { AliasPanel } from "./Alias.tsx";
import { SkyPanel } from "./Sky.tsx";
import { OrbitPanel } from "./Orbit.tsx";
import { RobotPanel } from "./Robot.tsx";
import { NumbersPanel } from "./Numbers.tsx";
import { SlowPanel } from "./Slow.tsx";
import { SalaPanel } from "./Sala.tsx";
import { TrafficPanel } from "./Traffic.tsx";
import { RecordPanel } from "./Record.tsx";
import { CourtPanel } from "./Court.tsx";
import { VanPanel } from "./Van.tsx";
import { BenchPanel } from "./Bench.tsx";
import { PhonePanel } from "./Phone.tsx";
import { ShopHost } from "./Storefront.tsx";
import { StocksPanel } from "./Stocks.tsx";
import { SocialView } from "./Social.tsx";
import { TodayPanel } from "./Today.tsx";
import { oops, Safe } from "./Safe.tsx";
import { ALWAYS, readPins, TAB_NAMES, usePins } from "../tabs.ts";
import { RAW } from "../i18n.ts";

export type ViewId = "today" | "map" | "conn" | "board" | "mail" | "shop" | "gateway" | "ranks" | "feed" | "career" | "admin" | "irc" | "crew" | "bbs" | "lab" | "world" | "people" | "stocks" | "photo" | "agency" | "bench" | "radio" | "onair" | "calls" | "van" | "court" | "alias" | "record" | "sky" | "orbit" | "robot" | "numbers" | "slow" | "traffic" | "sala" | "site";

export type DeckCtx = {
  state: GameState;
  /** stima del tempo server attuale, interpolata tra due stati */
  serverNow: number;
  route: string[];
  setRoute: (r: string[]) => void;
  go: (v: ViewId) => void;
  selected: string | null;
  setSelected: (id: string | null) => void;
};

/** Avanzamento del trace interpolato localmente fra un aggiornamento e l'altro. */
export function traceNow(op: OpView, elapsedMs: number) {
  const tr = op.trace;
  if (tr.progressMs === null || tr.totalMs === null) return null;
  const p = tr.active ? tr.progressMs + (tr.rate ?? 1) * elapsedMs : tr.progressMs;
  return { progress: Math.min(p, tr.totalMs), total: tr.totalMs, frac: Math.min(1, p / tr.totalMs) };
}

/** Le pagine che seguono il trace fotogramma per fotogramma. Le altre si ridisegnano quando cambia qualcosa, o al loro passo. */
const LIVE = new Set<ViewId>(["conn", "map"]);
const PACE_MS: Partial<Record<ViewId, number>> = { career: 60_000, crew: 100 }; // in «crew» ci sono i colpi in squadra
/** La pagina aperta. L'intestazione batte da 2 a 20 volte al secondo: se le pagine la seguissero, quelle grandi bloccherebbero tutto. */
const Page = memo(function Page({ view, ctx, elapsed, frac }: { view: ViewId; ctx: DeckCtx; elapsed: number; frac: number | null }) {
  return (
    <>
      {view === "today" && <TodayPanel ctx={ctx} />}
      {view === "map" && <MapView ctx={ctx} trace={frac} />}
      {view === "conn" && <Connection ctx={ctx} elapsed={elapsed} />}
      {view === "board" && <Board ctx={ctx} />}
      {view === "mail" && <Mail ctx={ctx} />}
      {view === "shop" && <Shop ctx={ctx} />}
      {view === "gateway" && <Gateway ctx={ctx} />}
      {view === "ranks" && <Ranks ctx={ctx} />}
      {view === "feed" && <Feed ctx={ctx} />}
      {view === "career" && <Career ctx={ctx} />}
      {view === "irc" && <IrcView />}
      {view === "bbs" && <BbsView ctx={ctx} />}
      {view === "lab" && <LabPanel ctx={ctx} />}
      {view === "world" && <WorldPanel ctx={ctx} />}
      {view === "people" && <PeoplePanel ctx={ctx} />}
      {view === "radio" && <RadioPanel ctx={ctx} />}
      {view === "site" && <SitePanel ctx={ctx} />}
      {view === "photo" && <PhonePanel ctx={ctx} />}
      {view === "bench" && <BenchPanel ctx={ctx} />}
      {view === "onair" && <OnAirPanel ctx={ctx} />}
      {view === "calls" && <CallsPanel ctx={ctx} />}
      {view === "van" && <VanPanel ctx={ctx} />}
      {view === "court" && <CourtPanel ctx={ctx} />}
      {view === "alias" && <AliasPanel ctx={ctx} />}
      {view === "sky" && <SkyPanel ctx={ctx} />}
      {view === "robot" && <RobotPanel ctx={ctx} />}
      {view === "numbers" && <NumbersPanel ctx={ctx} />}
      {view === "slow" && <SlowPanel ctx={ctx} />}
      {view === "traffic" && <TrafficPanel ctx={ctx} />}
      {view === "sala" && <SalaPanel ctx={ctx} />}
      {view === "orbit" && <OrbitPanel ctx={ctx} />}
      {view === "record" && <RecordPanel ctx={ctx} />}
      {view === "agency" && <AgencyPanel ctx={ctx} />}
      {view === "stocks" && <StocksPanel ctx={ctx} />}
      {view === "crew" && <SocialView ctx={ctx} />}
      {view === "admin" && ctx.state.me.admin && <AdminView ctx={ctx} />}
    </>
  );
});

export function Deck({ snap }: { snap: Snapshot }) {
  const state = snap.state!;
  const me = state.me;
  // si apre su Oggi; chi ha la prima missione da fare comincia dalla mappa, con la guida
  const [view, setView] = useState<ViewId>(() => (me.guide && me.guide.stage !== "off" ? "map" : readPins(me.id).start));
  const [pins] = usePins(me.id);
  const [wide, setWide] = useState(false); // con «solo le mie», le altre si aprono a richiesta
  const [route, setRoute] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState(false); // sul telefono: rango, ora e comandi stanno in un menu
  const op = state.op;
  const t = useFrame(true, op ? 20 : state.heist.room?.phase === "play" ? 8 : 2);
  const elapsed = t - snap.receivedAt;
  const serverNow = state.serverNow + elapsed;

  // al collegamento si passa alla console; allo stacco si torna alla mappa
  const hadOp = useRef(Boolean(op));
  useEffect(() => {
    if (op && !hadOp.current) {
      setView("conn");
      sfx.connect();
    }
    if (!op && hadOp.current) {
      sfx.hangup();
      setView((v) => (v === "conn" ? "map" : v));
      setRoute([]);
    }
    hadOp.current = Boolean(op);
  }, [op]);

  const trace = op ? traceNow(op, elapsed) : null;

  // colonna sonora: deck calmo, inseguimento quando un monitor ti sta risalendo
  const traced = Boolean(op?.trace.active);
  useEffect(() => {
    music.setMood(traced ? "trace" : "deck");
  }, [traced]);
  // chi ascolta la propria stazione sente cambiare la musica con il palinsesto, anche da un'altra pagina
  const air = state.me.onair;
  useEffect(() => { if (tuned()?.id === state.me.id) tuneTo(tuned(), air?.on ? air.g : null); }, [air?.on, air?.g, state.me.id]);
  useEffect(() => {
    music.setIntensity(trace ? trace.frac : op?.trace.active ? 0.5 : 0);
  }, [trace, op?.trace.active]);

  // fine dei task: un trillo, o lo scroscio di dati per le copie
  const seenTasks = useRef(new Map<string, string>());
  useEffect(() => {
    for (const k of op?.tasks ?? []) {
      const before = seenTasks.current.get(k.id);
      if (before === "run" && k.state === "done") (k.tool === "copy" ? sfx.copy : sfx.taskDone)();
      if (before === "run" && k.state === "fail") sfx.bad();
      seenTasks.current.set(k.id, k.state);
    }
  }, [op?.tasks]);

  const lastAlarm = useRef(0);
  useEffect(() => {
    if (!trace || trace.frac < 0.8) return;
    const gap = trace.frac > 0.92 ? 400 : 900;
    if (t - lastAlarm.current > gap) {
      lastAlarm.current = t;
      sfx.alarm();
    }
  }, [t, trace]);

  // sul telefono la barra delle schede scorre: quella aperta si porta in vista
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>(".nav");
    const b = bar?.querySelector<HTMLElement>(".on");
    if (bar && b && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - bar.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [view]);

  // quello che si rompe fuori dalle pagine (un timer, una promessa) si racconta lo stesso
  const at = useRef<string>(view);
  at.current = view;
  useEffect(() => {
    const err = (e: ErrorEvent) => e.error && oops(at.current, e.error);
    const rej = (e: PromiseRejectionEvent) => e.reason instanceof Error && oops(at.current, e.reason);
    window.addEventListener("error", err);
    window.addEventListener("unhandledrejection", rej);
    return () => (window.removeEventListener("error", err), window.removeEventListener("unhandledrejection", rej));
  }, []);

  const irc = useIrc();
  const ctx: DeckCtx = { state, serverNow, route, setRoute, go: setView, selected, setSelected };
  const tabs = useTabs(ctx, view);
  // il contesto delle pagine: nuovo quando cambia qualcosa di loro, o è passato il loro intervallo
  const held = useRef<{ view: ViewId; at: number; ctx: DeckCtx } | null>(null);
  const h = held.current;
  const fresh = h && h.view === view && h.ctx.state === state && h.ctx.route === route && h.ctx.selected === selected && !LIVE.has(view) && Math.abs(serverNow - h.at) < (PACE_MS[view] ?? 480);
  if (!fresh) held.current = { view, at: serverNow, ctx };
  const live = LIVE.has(view);
  const page = <Page view={view} ctx={held.current!.ctx} elapsed={live ? elapsed : 0} frac={live ? (trace?.frac ?? null) : null} />;
  const unread = state.mail.filter((m) => m.unread).length;
  const mine = state.missions.filter((m) => m.mine).length;

  const nav: { id: ViewId; badge?: string | number; alert?: boolean }[] = [
    { id: "today" },
    { id: "map" },
    { id: "conn", badge: op ? "LIVE" : undefined, alert: Boolean(trace && trace.frac > 0.75) },
    { id: "board", badge: mine || undefined, alert: state.heist.room?.phase === "play" },
    { id: "mail", badge: unread || undefined },
    { id: "shop" },
    { id: "gateway", badge: state.den.tapes.filter((x) => !x.seen).length || undefined },
    { id: "ranks" },
    { id: "irc", badge: irc.unread ? (irc.unread > 99 ? "99+" : irc.unread) : undefined, alert: irc.hl },
    { id: "bbs" },
    { id: "lab" },
    { id: "world" },
    { id: "people" },
    { id: "radio", badge: me.radio?.van ? "!" : me.radio?.job ? 1 : undefined, alert: Boolean(me.radio?.van) },
    { id: "site", badge: me.site?.run ? "!" : me.site ? me.site.loose + Number(Boolean(me.site.job)) || undefined : undefined, alert: Boolean(me.site?.run) },
    { id: "photo", badge: (me.photo?.msgs ?? 0) + (me.photo?.cases ?? 0) || undefined },
    { id: "bench", badge: me.bench?.jobs || undefined },
    { id: "onair", badge: me.onair?.raid ? "!" : me.onair?.mail || undefined, alert: Boolean(me.onair?.raid) },
    { id: "calls", badge: me.calls?.tapped ? "!" : me.calls?.rings || undefined, alert: Boolean(me.calls?.tapped) },
    { id: "van", badge: me.van?.card ? "!" : me.van?.jobs || undefined, alert: Boolean(me.van?.card) },
    { id: "agency", badge: me.agency?.end ? "!" : me.agency?.cases || undefined, alert: Boolean(me.agency?.end) },
    { id: "court", badge: me.court?.live || me.court?.own ? "!" : undefined, alert: Boolean(me.court?.live || me.court?.own) },
    { id: "alias", badge: me.alias?.burning ? "!" : me.alias?.live || me.alias?.risk || me.alias?.habit ? "•" : undefined, alert: Boolean(me.alias?.burning) },
    { id: "sky", badge: me.sky?.bad ? "•" : undefined, alert: (me.sky?.here.level ?? 0) >= 3 },
    { id: "orbit", badge: me.orbit?.over ? "!" : me.orbit?.inbox || (me.orbit?.rondine ? "•" : undefined), alert: me.orbit?.over === "belvedere" || me.orbit?.over === "rondine" },
    { id: "robot", badge: me.robot?.back ? "!" : me.robot?.run || me.robot?.talk ? "•" : undefined, alert: Boolean(me.robot?.back) },
    { id: "numbers", badge: me.numbers?.book ? "!" : me.numbers?.lead ? "•" : undefined, alert: Boolean(me.numbers?.book) },
    { id: "traffic", badge: me.traffic?.guard || me.traffic?.sos ? "!" : me.traffic?.news ? "•" : undefined, alert: Boolean(me.traffic?.guard || me.traffic?.sos) },
    { id: "sala", badge: me.sala?.news ? String(me.sala.news) : me.sala?.mail ? "•" : undefined },
    { id: "slow", badge: me.slow?.hot ? "!" : me.slow?.tape || me.slow?.echo ? "•" : undefined, alert: Boolean(me.slow?.hot) },
    { id: "record", badge: me.ledger?.won || (me.ledger?.news ? "•" : undefined) },
    { id: "stocks" },
    { id: "crew", badge: state.duels.length + state.trades.filter((x) => x.incoming).length || undefined, alert: state.duels.some((d) => d.incoming || d.state === "live") },
    { id: "career" },
    { id: "feed", badge: state.intrusions.length ? "!" : undefined, alert: state.intrusions.length > 0 },
    ...(me.admin ? [{ id: "admin" as ViewId, badge: "★" }] : []),
  ];
  // chi comincia con la guida trova poche schede, e le altre man mano; una che chiama (o quella aperta) si vede sempre
  const open = nav.filter((n) => !tabs.closed.includes(n.id) || n.alert || view === n.id);
  const mineOnly = pins.on && !wide;
  const shown = mineOnly ? open.filter((n) => ALWAYS.includes(n.id) || pins.ids.includes(n.id) || n.alert || view === n.id || (n.id === "conn" && op)) : open;

  return (
    <div className={`deck faction-${me.faction}`}>
      <header className={`topbar ${menu ? "open" : ""}`}>
        <div className="brand t-fac">AETHER</div>
        <div className="stat top-extra">
          <span>{me.faction === "red" ? "Cellula rossa" : "Cellula blu"}</span>
          <b className="t-fac" {...RAW}>{me.handle}</b>
        </div>
        <div className="stat top-extra">
          <span title={`Fama: ${me.fameTitle}`}>Rango</span>
          <b>
            <span className="faint" title="Livello">{me.level}</span> {me.rank}
            {me.crew ? <span className="t-fac"> [{me.crew}]</span> : null}
            {me.warrant ? <span className={me.warrant >= 2 ? "t-red" : "t-amber"} title={`Fedina: ${["", "attenzionato", "ricercato", "mandato federale"][me.warrant]}`}> {"!".repeat(me.warrant)}</span> : null}
          </b>
        </div>
        <div className="stat">
          <span>Crediti</span>
          <b className="t-amber">
            <Rolling value={me.credits} format={fmtCr} />
          </b>
        </div>
        <div className="stat top-heat">
          <span>Calore {me.heat}</span>
          <div className="meter seg" style={{ marginTop: 6, color: me.heat > 70 ? "var(--red)" : me.heat > 40 ? "var(--amber)" : "var(--green)" }}>
            <i style={{ width: `${me.heat}%` }} />
          </div>
        </div>
        <div className={`stat top-clock ${snap.status === "online" ? "top-extra" : "t-red"}`}>
          <span>{snap.status === "online" ? "carrier ok" : "carrier perso"}</span>
          <b className="dim">{latticeClock(serverNow)}</b>
        </div>
        <button className="btn small top-menu" aria-expanded={menu} aria-label={menu ? "Chiudi il menu" : "Apri il menu"} onClick={() => setMenu(!menu)}>
          {menu ? "×" : "≡"}
        </button>
        <div className="top-tools top-extra">
          <LangToggle />
          <AudioToggles />
          <button className="btn small" onClick={() => void pushOff(true).finally(() => net.logout())}>
            Esci
          </button>
        </div>
      </header>

      <nav className="nav">
        {shown.map((n) => (
          <button
            key={n.id}
            data-view={n.id}
            className={view === n.id ? "on" : ""}
            onClick={() => {
              sfx.click();
              setMenu(false);
              setView(n.id);
            }}
          >
            {TAB_NAMES[n.id]}
            {n.badge !== undefined ? <span className={`badge ${n.alert ? "alert" : ""}`}>{n.badge}</span> : tabs.fresh(n.id) ? <span className="badge new">nuova</span> : null}
          </button>
        ))}
        {tabs.closed.length ? (
          <button className="nav-all" onClick={tabs.openAll} title="Le schede si aprono da sole man mano che fai esperienza">
            Mostra tutte
          </button>
        ) : null}
        {pins.on && (wide || open.length > shown.length) ? (
          <button className="nav-all" onClick={() => (sfx.click(), setWide(!wide))}>
            {wide ? "Solo le mie" : `Altre ${open.length - shown.length}`}
          </button>
        ) : null}
      </nav>

      <main className="main">
        {/* dentro un colpo c'è solo il colpo: i giri durano venti secondi */}
        {state.heist.room && state.heist.room.phase !== "lobby" ? (
          <HeistLive ctx={ctx} />
        ) : (
          <>
            <Guide ctx={ctx} view={view} />
            {op || view === "mail" ? null : <AwayCard ctx={ctx} />}
            {me.travel && view !== "people" ? <TripStrip trip={me.travel} serverNow={serverNow} onOpen={() => openTravel(ctx)} /> : null}
            {me.radio?.van && view !== "radio" ? <RadioStrip radio={me.radio} serverNow={serverNow} onOpen={() => setView("radio")} /> : null}
            {me.site?.run && view !== "site" ? <SiteStrip onOpen={() => setView("site")} /> : null}
            {tabs.hint ? <p className="tab-hint">{tabs.hint}</p> : null}
            {state.notice ? <div className={`notice ${state.notice.tone}`}>{state.notice.text}</div> : null}
            {me.jailUntil > serverNow ? <JailScreen ctx={ctx} /> : null}
            {state.intrusions.length && view !== "feed" ? <IntrusionAlert ctx={ctx} /> : null}
            <Hush air={me.air} view={view} busy={Boolean(op)} />
            <Safe view={view} home={() => setView("today")}>
              {page}
            </Safe>
          </>
        )}
      </main>

      {/* la scheda di una persona si apre da ogni schermata: mappa, strada, storie */}
      <ShopHost ctx={ctx} />
      <PersonHost ctx={ctx} />
      <CinemaLayer state={state} traceFrac={trace?.frac ?? null} serverNow={serverNow} />

      <footer className="bottombar">
        {op ? <TraceBar op={op} trace={trace} /> : <IdleBar state={state} />}
        {op && op.tasks.length ? (
          <div className="tasks">
            {op.tasks.map((k) => {
              const p = k.state === "run" ? Math.min(1, k.progress + k.rate * (elapsed / 1000)) : k.progress;
              return (
                <div key={k.id} className={`task ${k.state}`}>
                  <div className="spread">
                    <span>{k.label}</span>
                    <span className={k.state === "fail" ? "t-red" : k.state === "done" ? "t-green" : "dim"}>
                      {k.state === "run" ? `${Math.round(p * 100)}%` : k.state === "done" ? "ok" : "errore"}
                    </span>
                  </div>
                  <div className="meter">
                    <i style={{ width: `${p * 100}%`, background: k.state === "fail" ? "var(--red)" : undefined }} />
                  </div>
                  {k.note ? <div className="faint">{k.note}</div> : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </footer>
    </div>
  );
}

function TraceBar({ op, trace }: { op: OpView; trace: ReturnType<typeof traceNow> }) {
  if (!op.trace.active) {
    return (
      <div className="tracebar">
        <span className="label">Trace</span>
        <span className="dim">{op.access === "client" ? "credenziali cliente: nessun trace" : "nessun monitor attivo su questo nodo"}</span>
        <span />
      </div>
    );
  }
  if (!trace) {
    return (
      <div className="tracebar hot">
        <span className="label t-red">Trace</span>
        <span className="t-red blink">TRACE IN CORSO · installa un Trace Tracker per vederne l'avanzamento</span>
        <span />
      </div>
    );
  }
  const left = Math.max(0, (trace.total - trace.progress) / ((op.trace.rate ?? 1) * 1000));
  return (
    <div className={`tracebar ${trace.frac > 0.75 ? "hot" : ""}`}>
      <span className="label t-red">Trace</span>
      <div className="meter">
        <i style={{ width: `${trace.frac * 100}%` }} />
      </div>
      <span className="px" style={{ fontSize: 22, minWidth: 140, textAlign: "right" }}>
        {Math.round(trace.frac * 100)}%{op.trace.hopTimes ? ` · ${left.toFixed(1)}s` : ""}
      </span>
    </div>
  );
}

function IdleBar({ state }: { state: GameState }) {
  const total = state.war.red + state.war.blue || 1;
  return (
    <div className="tracebar idle">
      <span className="label">Guerra</span>
      <div className="meter" style={{ height: 10 }}>
        <i style={{ width: `${(state.war.red / total) * 100}%`, background: "var(--magenta)", boxShadow: "none" }} />
        <i style={{ left: `${(state.war.red / total) * 100}%`, right: 0, width: "auto", background: "var(--cyan)", boxShadow: "none" }} />
      </div>
      <span className="dim" style={{ fontSize: 13 }}>
        <span className="t-mag">{state.war.red}</span> · <span className="t-cyan">{state.war.blue}</span>
      </span>
    </div>
  );
}

function IntrusionAlert({ ctx }: { ctx: DeckCtx }) {
  const intr = ctx.state.intrusions[0]!;
  const node = ctx.state.nodes.find((n) => n.id === intr.nodeId);
  return (
    <div className="alarm spread">
      <div>
        <div className="px t-red" style={{ fontSize: 24 }}>
          {intr.own ? "INTRUSIONE NEL TUO GATEWAY" : `INTRUSIONE IN CORSO · ${node?.org}`}
        </div>
        <div className="dim">
          {intr.own
            ? "Qualcuno è dentro il tuo terminale. Il contro-trace accelera il tuo monitor per 20 secondi: se lo prende, ti restituiscono il maltolto."
            : "Un rosso è dentro il nodo che presidi. Il contro-trace accelera il monitor per 20 secondi."}
        </div>
      </div>
      <button className="btn danger" disabled={intr.boosted} onClick={() => void net.do("counter", { opId: intr.opId })}>
        {intr.boosted ? "Contro-trace attivo" : "Lancia contro-trace"}
      </button>
    </div>
  );
}
