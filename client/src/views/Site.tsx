// Sul posto: i palazzi veri. Fuori si guarda e si prepara; dentro si cammina al buio, un passo alla volta.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NUM_LOCALE, fmtCr } from "../../../shared/rules.ts";
import { GH, GW, OBJ, at, buildLevel, xOf, yOf, type Level, type Rule } from "../../../shared/site-plan.ts";
import {
  BREATH, CARRY, DRESSES, DRESS_IDS, TOOLS, TOOL_IDS,
  type ActRow, type Dress, type EndHow, type Frame, type PlaceRow, type RunLog, type RunView, type SiteBook, type SiteJob, type SiteOpt, type SiteView, type Tip, type ToolId, type Way,
} from "../../../shared/site.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { BLUE_H, BLUE_W, SITE_H, SITE_W, cellAt, drawBlank, drawBlue, drawSite, footX, type Pos } from "../site-art.ts";
import { SHELF_H, SHELF_W, SIC, drawSIcon, drawShelf } from "../site-icons.ts";
import { FaceImg, WhoCard, openPerson, openTravel, siteWanted } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Stage } from "./Radio.tsx";
import { Gains, Says, Tiny, Until, fmtN, useWide, type Say } from "./Travel.tsx";

type Reply = { says: string; gains: string[]; bad: boolean; frames?: Frame[]; stop?: string | null; site: SiteView };
type Act = (cmd: string, more?: Record<string, unknown>) => Promise<Reply | null>;
type Tab = "palazzi" | "incarichi" | "armadio" | "bacheca" | "registro";
const TABS: Record<Tab, string> = { palazzi: "Palazzi", incarichi: "Incarichi", armadio: "Armadio", bacheca: "Trofei", registro: "Registro" };
const TIP: Record<Tip, string> = { pianta: "conosci la pianta", giri: "vedi chi gira", codice: "hai il codice", turni: "sai i turni", badge: "hai un badge" };
const RULE: Record<Rule, string> = {
  lit: "luci sempre accese", loud: "rumore che copre i passi", squeak: "pavimento che scricchiola", dog: "un cane", laser: "raggi", auto: "luci che si accendono da sole", nap: "guardia che si appisola", cams: "più telecamere", staff: "gente anche di notte", quiet: "poca sorveglianza",
};
const HARD: Rule[] = ["lit", "squeak", "dog", "laser", "auto", "cams", "staff"];
const HOW: Record<EndHow, string> = { fuori: "Fuori, sulle tue gambe", preso: "In custodia", scortato: "Accompagnamento alla porta", rinuncia: "Lasciato a metà", fermato: "Lettera mostrata, prova finita", sfuggito: "Nessuna presa", alba: "Turno finito al mattino" };
const HOW_TONE: Record<EndHow, string> = { fuori: "t-green", preso: "t-red", scortato: "t-amber", rinuncia: "t-amber", fermato: "t-amber", sfuggito: "t-red", alba: "t-green" };
const WAY: Record<Way, string> = { main: "Dall'ingresso", service: "Dalla porta di servizio", roof: "Dal tetto" };
const KIND: Record<SiteJob["kind"], string> = { commissione: "Commissione privata", collaudo: "Collaudo autorizzato", ronda: "Notte di guardia" };
/** Perché ci si è fermati prima di arrivare: si legge sotto la scena. */
const STOP: Record<string, string> = {
  telecamera: "Una telecamera ti guarda.", sospetto: "Qualcuno ha drizzato le orecchie.", sguardo: "Qualcuno guarda dalla tua parte.", qualcuno: "C'è qualcuno.", occupato: "C'è qualcuno in mezzo.", "raggio davanti": "Un raggio, proprio davanti a te.", raggio: "Hai interrotto un raggio.",
  visto: "Ti hanno visto!", telefona: "Qualcuno ti ha visto, e cerca un telefono.", chiamata: "Il telefono squilla in guardiola.", agenti: "Fuori si fermano delle macchine.",
};
const SIcon = ({ id, k = 2 }: { id: string; k?: number }) => <Tiny w={SIC} h={SIC} k={k} paint={drawSIcon} id={id} />;
const levels = new Map<string, Level>();
/** La stessa pianta del server, ricostruita qui: basta il nome della sede. */
function levelBy(p: { name: string; dept: PlaceRow["dept"]; tier: number; sec: number }): Level {
  const k = `${p.name}|${p.dept}|${p.tier}|${p.sec}`;
  let l = levels.get(k);
  if (!l) levels.set(k, (l = buildLevel(p.name, p.dept, p.tier, p.sec)));
  return l;
}
const stars = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 3 - n));
let lastTab: Tab = "palazzi";
let lastNode: string | null = null;

export function SitePanel({ ctx }: { ctx: DeckCtx }) {
  const [v, setV] = useState<SiteView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTabRaw] = useState<Tab>(() => { const w = siteWanted(); if (w) (lastTab = w.tab as Tab), (lastNode = w.node ?? lastNode); return lastTab; });
  const [node, setNode] = useState<string | null>(lastNode);
  lastNode = node;
  const setTab = (t: Tab) => (sfx.click(), (lastTab = t), setSays(null), setTabRaw(t));
  const load = useCallback(async () => {
    const r = await net.do("site", { cmd: "view" }, true);
    if (r.ok) setV(r.data as SiteView);
  }, []);
  const inside = Boolean(v?.run);
  useEffect(() => {
    void load();
    if (inside) return; // dentro, il tempo lo muove chi gioca
    const t = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(t);
  }, [load, inside]);
  useEffect(() => {
    const on = (e: Event) => { const w = (e as CustomEvent<{ tab: Tab; node?: string }>).detail; siteWanted(), setTabRaw((lastTab = w.tab)); if (w.node) setNode(w.node); };
    window.addEventListener("aether:site", on);
    return () => window.removeEventListener("aether:site", on);
  }, []);
  const aboard = ctx.state.me.travel?.to ?? "";
  // un'uscita cominciata altrove (il telefono, un'altra finestra) si apre anche qui
  const running = Boolean(ctx.state.me.site?.run);
  useEffect(() => void load(), [aboard, running, load]);
  const act: Act = async (cmd, more = {}) => {
    const r = await net.do("site", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as Reply;
    if (!d.frames) d.bad ? sfx.bad() : d.gains.length ? sfx.ok() : sfx.click();
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: d.bad } : null);
    if (cmd === "enter" || (cmd === "job" && d.site.run)) sfx.site("sera");
    setV(d.site);
    return d;
  };
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  if (v.run) return <RunScreen v={v} run={v.run} act={act} says={says} />;
  const said = <Says s={says} />;
  const p = { v, act, says: said, ctx };
  const badge: Partial<Record<Tab, string | number>> = { incarichi: (v.report ? 1 : 0) + (v.judge ? 1 : 0) + (v.job ? 1 : 0) || undefined, bacheca: v.loose.length || undefined };
  return (
    <div className="panel trip rf sito">
      <div className="panel-head">
        <span className="trip-title">
          <b>{v.aboard ? "In viaggio" : v.city}</b>
          <span className="faint">{v.night ? "è notte: ci sono solo le guardie" : "è giorno: c'è gente ovunque"}</span>
        </span>
        <span className="faint trip-when">
          <span className="t-amber">{`${String(Math.floor(v.hour)).padStart(2, "0")}:${String(Math.floor((v.hour % 1) * 60)).padStart(2, "0")}`}</span> · <span>{v.left === 0 ? "per oggi basta" : v.left === 1 ? "ancora un'uscita oggi" : `ancora ${v.left} uscite oggi`}</span>
        </span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Sul posto">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
            <span>{TABS[t]}</span>
            {badge[t] ? <span className="chip violet">{badge[t]}</span> : null}
          </button>
        ))}
      </div>
      {tab === "palazzi" ? <Places {...p} node={node} setNode={(n) => (sfx.click(), setSays(null), setNode(n))} /> : null}
      {tab === "incarichi" ? <Jobs {...p} go={(n) => (setNode(n), setTab("palazzi"))} /> : null}
      {tab === "armadio" ? <Closet {...p} /> : null}
      {tab === "bacheca" ? <Shelf {...p} /> : null}
      {tab === "registro" ? <Book {...p} /> : null}
    </div>
  );
}
type P = { v: SiteView; act: Act; says: ReactNode; ctx: DeckCtx };

// ------------------------------------------------------------------ i palazzi della città
function Plan({ p, k, path = [], spots = [], n = 0 }: { p: PlaceRow["plan"]; k: number; path?: number[]; spots?: number[]; n?: number }) {
  if (!p) return <Tiny w={BLUE_W} h={BLUE_H} k={k} paint={drawBlank} id="bianca" label="La pianta non la conosci ancora" />;
  return <Blue l={levelBy(p)} k={k} path={path} spots={spots} n={n} />;
}
/** La pianta ferma; se c'è una strada da mostrare, si muove. */
function Blue({ l, k, path, spots, n }: { l: Level; k: number; path: number[]; spots: number[]; n: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const move = path.length > 1;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    const paint = () => drawBlue(g, l, path, spots, Date.now() % 1e7, { cams: true, stars: n });
    paint();
    if (!move || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(paint, 90);
    return () => window.clearInterval(t);
  }, [l, path, spots, n, move]);
  return <canvas ref={ref} width={BLUE_W} height={BLUE_H} style={{ width: BLUE_W * k, height: BLUE_H * k }} role="img" aria-label={move ? "La pianta, con la strada fatta" : "La pianta della sede"} />;
}
function Places({ v, act, says, ctx, node, setNode }: P & { node: string | null; setNode: (n: string | null) => void }) {
  const wide = useWide();
  if (v.aboard) {
    return (
      <div className="panel-body list trip-body">
        {says}
        <p className="dim">Da qui i palazzi si vedono solo passare. Si ricomincia quando arrivi.</p>
        <button className="btn" onClick={() => openTravel(ctx)}>Torna al viaggio</button>
      </div>
    );
  }
  const cur = v.places.find((p) => p.id === node) ?? (wide ? v.places[0] : undefined);
  const list = (
    <section>
      <span className="label">{`Le sedi di ${v.city}`}</span>
      <div className="sito-list">
        {v.places.map((p) => (
          <button key={p.id} className={`sito-place ${cur?.id === p.id ? "on" : ""}`} onClick={() => setNode(p.id)}>
            <SIcon id={`t:${p.dept}`} />
            <span className="rf-grow">
              <b>{p.org}</b>
              <small className="dim">{p.hall}</small>
            </span>
            <span className="sito-tags">
              <span className={p.tier >= 4 ? "t-red" : p.tier === 3 ? "t-amber" : "dim"} aria-label={`sicurezza ${p.tier} su 5`}>{"▮".repeat(p.tier)}</span>
              {p.job ? <span className="chip violet">{p.job === "collaudo" ? "collaudo" : "commissione"}</span> : p.got ? <span className="chip">teca vuota</span> : p.best > 0 ? <span className="t-amber">{stars(p.best)}</span> : null}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
  if (!cur) return <div className="panel-body list trip-body rf-body">{says}{list}</div>;
  const card = <Place key={cur.id} p={cur} v={v} act={act} says={says} back={wide ? null : () => setNode(null)} />;
  return (
    <div className="panel-body list trip-body rf-body">
      {wide ? <div className="trip-cols sito-cols">{list}{card}</div> : card}
    </div>
  );
}
function Place({ p, v, act, says, back }: { p: PlaceRow; v: SiteView; act: Act; says: ReactNode; back: (() => void) | null }) {
  const wear = v.bag.wear;
  return (
    <section className="sito-card">
      {back ? <button className="btn small who-back" onClick={back}>← tutte le sedi</button> : null}
      {says}
      <div className="sito-top">
        <Plan p={p.plan} k={1.25} />
        <div>
          <b className="sito-name">{p.org}</b>
          <span className="dim">{p.hall} · {p.hours}</span>
          <span className="faint">{p.shape}</span>
          <p>{p.air}</p>
          <p className="trip-perk">{p.twist}</p>
        </div>
      </div>
      <div className="trip-lines">
        {p.rule.map((r) => <span key={r} className={`chip ${HARD.includes(r) ? "red" : "green"}`}>{RULE[r]}</span>)}
        {p.tips.map((t) => <span key={t} className="chip cyan">{TIP[t]}</span>)}
        {p.badge && !p.tips.includes("badge") ? <span className="chip cyan">{TIP.badge}</span> : null}
      </div>
      <dl className="rf-stats">
        <div><dt>Il pezzo forte</dt><dd className="sito-wrap">{p.trophy}</dd></div>
        <div><dt>In guardiola</dt><dd>{p.guards === 1 ? "una persona" : `${p.guards} persone`}</dd></div>
        <div><dt>Attenzione dopo le ultime visite</dt><dd className={p.vig > 50 ? "t-red" : p.vig > 15 ? "t-amber" : "t-green"}>{p.vig > 50 ? "altissima" : p.vig > 15 ? "alta" : "normale"}</dd></div>
        <div><dt>Le tue visite</dt><dd>{p.been ? <><span>{fmtN(p.been)}</span> <span className="t-amber">{stars(p.best)}</span></> : "mai"}</dd></div>
      </dl>
      <span className="label">Come entri</span>
      <div className="who-acts rf-acts">
        {p.ways.map((w) => (
          <button key={w.id} className="btn" disabled={Boolean(w.why ?? p.why) || v.left === 0} onClick={() => void act("enter", { node: p.id, way: w.id })}>
            <span>{w.label}</span>
            <small className="faint">{w.why ?? w.sub}</small>
          </button>
        ))}
      </div>
      {p.why ? <small className="t-amber">{p.why}</small> : null}
      <small className="dim">{wear ? `Addosso hai: ${DRESSES[wear].label.toLowerCase()}. Si cambia nell'armadio.` : "Addosso hai i vestiti di tutti i giorni. Un travestimento si sceglie nell'armadio."}</small>
      <span className="label">Prima di entrare</span>
      <div className="who-acts rf-acts">
        {p.scouts.map((s) => (
          <button key={s.id} className="btn" disabled={Boolean(s.why)} onClick={() => void act("scout", { node: p.id, how: s.id })}>
            <span>{s.label}</span>
            <small className="faint">{s.why ?? s.sub}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ dentro
type Clip = { frames: Frame[]; from: Frame; at: number; ms: number; done: () => void; heard: number };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Dove si può mettere piede, per quello che si sa. */
function openCell(v: RunView, c: number): boolean {
  const ch = v.map[c];
  if (!ch || ch === "#" || ch === "," || ch === " ") return false;
  if (ch === "E" || ch === "S") return false;
  if (ch === "+") return Boolean(v.doors.find((d) => d.c === c)?.free);
  return !v.objs.some((o) => o.y === yOf(c) && xOf(c) >= o.x && xOf(c) < o.x + o.w && !(OBJ[o.k].f ?? "").includes("F"));
}
function trace(v: RunView, to: number): number[] {
  const from = at(v.x, v.y);
  if (to === from || !openCell(v, to)) return [];
  const prev = new Int16Array(GW * GH).fill(-1);
  const q = [from];
  prev[from] = from;
  for (let i = 0; i < q.length; i += 1) {
    const c = q[i]!;
    if (c === to) break;
    for (const d of [c - GW, c + GW, xOf(c) > 0 ? c - 1 : -1, xOf(c) < GW - 1 ? c + 1 : -1]) if (d >= 0 && d < prev.length && prev[d] === -1 && openCell(v, d)) (prev[d] = c), q.push(d);
  }
  if (prev[to] === -1) return [];
  const out: number[] = [];
  for (let c = to; c !== from; c = prev[c]!) out.push(c);
  return out.reverse();
}

function RunScreen({ v, run, act: raw, says }: { v: SiteView; run: RunView; act: Act; says: Say | null }) {
  const [fast, setFast] = useState(false);
  const [aim, setAim] = useState<"moneta" | "radio" | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const [shown, setShown] = useState<RunView>(run); // quello che c'è scritto: arriva alla fine del movimento
  const clip = useRef<Clip | null>(null);
  const last = useRef<Frame>({ x: run.x, y: run.y, a: run.a, foes: run.foes });
  const lock = useRef(false);
  const follow = useRef(true);
  const hover = useRef<number[]>([]);
  const live = useRef({ run, sel, aim, fast, look: v.look });
  live.current = { run, sel, aim, fast, look: v.look };
  // una mossa: si aspetta la risposta, si guarda il film, poi si può scegliere di nuovo
  const act = useCallback(async (cmd: string, more: Record<string, unknown> = {}) => {
    if (lock.current) return null;
    lock.current = true;
    setBusy(true);
    hover.current = [];
    const from = last.current;
    const before = live.current.run;
    const d = await raw(cmd, more);
    const r = d?.site.run;
    setWhy(null);
    if (d && r) {
      const fr = d.frames ?? [];
      const slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (fr.length && !slow) {
        follow.current = true;
        const ms = cmd === "move" ? (more.fast ? 190 : 165) : 120;
        await new Promise<void>((done) => { clip.current = { frames: fr, from, at: performance.now(), ms, done, heard: -1 }; window.setTimeout(done, fr.length * ms + 1500); });
        clip.current = null;
      }
      last.current = { x: r.x, y: r.y, a: r.a, foes: r.foes };
      if (d.stop === "visto" || (r.caught && !before.caught)) sfx.site("visto");
      else if (r.alarm !== null && before.alarm === null) sfx.site("sirena");
      else if (r.end) r.end.how === "fuori" || r.end.how === "alba" ? sfx.connect() : sfx.bad();
      else if (r.marks.some((m) => m.k === "telecamera" && m.t >= before.t)) sfx.site("camera");
      else if (["act", "pad"].includes(cmd) && more.k === "door") sfx.site("porta");
      setShown(r);
      setWhy(d.stop && !r.caught && !r.end ? STOP[d.stop] ?? null : null);
    }
    setBusy(false);
    lock.current = false;
    return d;
  }, [raw]);
  const cur = busy ? shown : run;
  const go = useCallback(async (c: number, run2 = live.current.fast) => {
    const { run: r, aim: a } = live.current;
    if (r.end || r.caught || lock.current) return;
    if (a) { setAim(null); if (a === "moneta") sfx.site("moneta"); return void act(a === "moneta" ? "tool" : "send", a === "moneta" ? { id: "moneta", c } : { c }); }
    if (c === at(r.x, r.y)) return void act("wait", { n: 1 });
    setSel(c);
    const d = await act("move", { c, fast: run2 });
    const n = d?.site.run;
    if (n && at(n.x, n.y) === c) setSel(null);
  }, [act]);
  // da tastiera: frecce o WASD un passo, spazio aspetta, i numeri scelgono
  const picks = useRef<(() => void)[]>([]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const { run: r } = live.current;
      if (r.end) return;
      const k = e.key.toLowerCase();
      const d = ({ arrowup: -GW, w: -GW, arrowdown: GW, s: GW, arrowleft: -1, a: -1, arrowright: 1, d: 1 } as Record<string, number>)[k];
      if (d !== undefined) return e.preventDefault(), void go(at(r.x, r.y) + d, e.shiftKey || live.current.fast);
      if (k === " " && !(el && el.tagName === "BUTTON")) return e.preventDefault(), void act("wait", { n: e.shiftKey ? 5 : 1 });
      if (/^[1-9]$/.test(k) && picks.current[+k - 1]) picks.current[+k - 1]!();
      if (k === "escape") setAim(null), setSel(null);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go, act]);
  const pick = (x: ActRow, o: SiteOpt) => {
    if (o.id === "apri" || x.k === "door") sfx.site("porta");
    void act("act", { k: x.k, ref: x.ref, opt: o.id });
  };
  const cellOf = (x: ActRow) => (x.k === "door" || x.k === "exit" ? x.ref : x.k === "obj" ? (() => { const o = cur.objs.find((q) => q.i === x.ref); return o ? at(o.x, o.y) : -1; })() : -1);
  const rows = useMemo(() => {
    const near = (x: ActRow) => { const c = cellOf(x); if (sel === null || c < 0) return 1; const o = x.k === "obj" ? cur.objs.find((q) => q.i === x.ref) : null; return sel >= c && sel < c + (o?.w ?? 1) ? 0 : 1; };
    return [...cur.acts].sort((a, b) => near(a) - near(b));
  }, [cur, sel]);
  let nth = 0;
  picks.current = [];
  const keyed = (go2: () => void) => { nth += 1; if (nth < 10) picks.current.push(go2); return nth < 10 ? nth : null; };
  const blocked = busy || Boolean(cur.caught) || Boolean(cur.end);
  const ronda = cur.mode === "ronda";
  const coins = cur.tools.moneta ?? 0;
  return (
    <div className="panel trip rf sito">
      <div className="panel-head">
        <span className="trip-title">
          <b>{cur.org}</b>
          <span className="faint cap">{cur.here}</span>
          {cur.cover ? <span className="chip green">{`qui sei ${cur.cover}`}</span> : null}
        </span>
        <span className="faint trip-when">
          <span className={cur.t > cur.max - 60 ? "t-red" : "t-amber"}>{`passo ${cur.t}`}</span> · <span>{ronda ? `mattina al ${cur.max}` : `svelto entro ${cur.par}`}</span>
        </span>
      </div>
      <Scene clip={clip} last={last} live={live} follow={follow} hover={hover} onCell={(c) => void go(c)} />
      <div className="panel-body list trip-body rf-body">
        {cur.end || cur.caught ? null : <div className="sito-bar">
          <button className={`btn small ${fast ? "on" : ""}`} aria-pressed={fast} onClick={() => (sfx.click(), setFast(!fast))}>
            {fast ? "Corri" : "Cammina"}
          </button>
          <button className="btn small" disabled={blocked} onClick={() => (sfx.site("tempo"), void act("wait", { n: 1 }))}>Aspetta 1</button>
          <button className="btn small" disabled={blocked} onClick={() => (sfx.site("tempo"), void act("wait", { n: 5 }))}>Aspetta 5</button>
          {coins && !ronda ? <button className={`btn small ${aim === "moneta" ? "on" : ""}`} disabled={blocked} onClick={() => (sfx.click(), setAim(aim ? null : "moneta"))}>{`Tira una moneta (${coins})`}</button> : null}
          {cur.tools.disturbatore && !ronda ? <button className="btn small" disabled={blocked} onClick={() => void act("tool", { id: "disturbatore" })}>{`Disturbatore (${cur.tools.disturbatore})`}</button> : null}
          {ronda ? <button className={`btn small ${aim === "radio" ? "on" : ""}`} disabled={blocked} onClick={() => (sfx.click(), setAim(aim ? null : "radio"))}>Manda chi è con te</button> : null}
        </div>}
        {why && !busy && !aim ? <p className="trip-perk sito-stop">{why}</p> : null}
        {aim ? <p className="trip-perk">{aim === "moneta" ? "Tocca il punto dove far rotolare la moneta: chi la sente va a vedere." : "Tocca il punto dove mandare chi è di turno con te."}</p> : null}
        {cur.end && !busy ? <Ending r={cur} v={v} act={raw} /> : cur.caught && !busy ? <Caught r={cur} act={act} says={says} /> : null}
        <div className={`trip-cols sito-run ${busy ? "busy" : ""}`}>
          {!cur.end && !cur.caught ? (
            <section>
              <Says s={busy ? null : says} />
              <span className="label">Da qui puoi</span>
              {rows.length ? rows.map((x) => (
                <div key={`${x.k}${x.ref}`} className="sito-act">
                  <small className="dim cap">{x.label}</small>
                  {x.pad ? <Pad key={`${x.k}${x.ref}`} pad={x.pad} busy={busy} onTry={(n) => act("pad", { k: x.k, ref: x.ref, v: n })} /> : null}
                  <div className="who-acts rf-acts">
                    {x.opts.map((o) => { const n = o.why || blocked ? null : keyed(() => pick(x, o)); return <Opt key={o.id} o={o} n={n} off={blocked} onClick={() => pick(x, o)} />; })}
                  </div>
                </div>
              )) : <p className="dim">Niente a portata di mano. Tocca dove vuoi andare: un arredo, una porta, un punto del pavimento.</p>}
            </section>
          ) : null}
          <div className="trip-side">
            <section className="rf-meters">
              <Bar label={ronda ? "Rumori sentiti" : "Allerta"} v={ronda ? cur.marks.length * 12 : cur.alert} max={100} tone={cur.alert > 60 ? "red" : cur.alert > 25 ? "amber" : "green"} note={ronda ? fmtN(cur.marks.length) : cur.alarm !== null ? `arriva qualcuno fra ${cur.alarm}` : cur.alert > 60 ? "ti cercano" : cur.alert > 25 ? "sentono qualcosa" : "tutto tranquillo"} />
              <Bar label="Fiato" v={cur.breath} max={BREATH} tone={cur.breath < 4 ? "red" : "cyan"} note={`${cur.breath} / ${BREATH}`} />
              {!ronda ? <Bar label={cur.dress ? DRESSES[cur.dress].label : "Travestimento"} v={cur.safe} max={100} tone={cur.safe > 60 ? "green" : cur.safe > 20 ? "amber" : "red"} note={cur.safe > 60 ? "qui passi" : cur.safe > 20 ? "qui dai nell'occhio" : cur.dress ? "qui non serve" : "nessuno"} /> : null}
            </section>
            <section>
              <span className="label">{ronda ? "Il turno" : cur.mode === "collaudo" ? "Il collaudo" : `Il bottino, ${cur.loot.length} su ${CARRY}`}</span>
              {cur.goals.map((g) => (
                <span key={g.id} className={`sito-goal ${g.done ? "t-green" : ""}`}>
                  <span aria-hidden="true">{g.done ? "■" : "□"}</span> <span>{g.label}</span>
                </span>
              ))}
              {cur.keys || cur.badge || cur.codeKnown || cur.eyes ? (
                <div className="trip-lines">
                  {cur.keys && !ronda ? <span className="chip cyan">mazzo di chiavi</span> : null}
                  {cur.badge && !ronda ? <span className="chip cyan">badge</span> : null}
                  {cur.codeKnown && !ronda && cur.doors.some((d) => d.lock === "codice") ? <span className="chip cyan">codice</span> : null}
                  {cur.eyes ? <span className="chip cyan">sai dove sono tutti</span> : null}
                </div>
              ) : null}
              {cur.flaws.length ? <ul className="sito-notes">{cur.flaws.map((f) => <li key={f.id}>{f.label}</li>)}</ul> : null}
            </section>
            <section>
              <span className="label">Quello che succede</span>
              <div className="sito-log" aria-live="polite">
                {cur.log.slice(0, 7).map((l, i) => (
                  <div key={`${l.t}-${i}`} className={l.tone === "no" ? "t-red" : l.tone === "ok" ? "t-green" : "dim"}>
                    <small className="faint">{l.t}</small> <span>{l.text}</span>
                  </div>
                ))}
                {!cur.log.length ? <span className="dim">Silenzio.</span> : null}
              </div>
              {!cur.end && !cur.caught ? <Quit r={cur} busy={busy} act={act} /> : null}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
function Quit({ r, busy, act }: { r: RunView; busy: boolean; act: (cmd: string) => Promise<unknown> }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button className="btn small" disabled={busy} onClick={() => (sfx.click(), setSure(true))}>{r.mode === "ronda" ? "Lascia il turno" : "Arrenditi"}</button>;
  return (
    <div className="rf-row">
      <span className="dim">{r.mode === "ronda" ? "Il turno resta a metà, e la paga anche." : r.mode === "collaudo" ? "Mostri la lettera e la prova finisce qui." : r.day && !r.loot.length ? "Ti accompagnano alla porta." : "Vuol dire farsi prendere."}</span>
      <button className="btn small danger" disabled={busy} onClick={() => void act("quit")}>Sì, basta così</button>
      <button className="btn small" onClick={() => (sfx.click(), setSure(false))}>No</button>
    </div>
  );
}
function Bar({ label, v, max, tone, note }: { label: string; v: number; max: number; tone: string; note: string }) {
  return (
    <div className="rf-meter">
      <span>{label}</span>
      <i aria-hidden="true"><b className={tone} style={{ width: `${Math.max(0, Math.min(100, (v / max) * 100))}%` }} /></i>
      <small className="faint">{note}</small>
    </div>
  );
}
function Opt({ o, n, off, onClick }: { o: SiteOpt; n: number | null; off?: boolean; onClick: () => void }) {
  return (
    <button className="btn" disabled={off || Boolean(o.why)} onClick={onClick}>
      <span>{n ? <kbd className="sito-key">{n}</kbd> : null}<span>{o.label}</span></span>
      <small>
        <span className="faint">{o.why ?? o.sub}</span>
        {o.risk && !o.why ? <span className="t-red">{`rischio ${o.risk}%`}</span> : null}
      </small>
    </button>
  );
}

/** Il palazzo dall'alto. Il film di ogni mossa si guarda qui; sul telefono la finestra segue chi cammina. */
function Scene({ clip, last, live, follow, hover, onCell }: {
  clip: React.RefObject<Clip | null>; last: React.RefObject<Frame>; live: React.RefObject<{ run: RunView; sel: number | null; aim: string | null; fast: boolean; look: number }>;
  follow: React.RefObject<boolean>; hover: React.RefObject<number[]>; onCell: (c: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => { const d = window.devicePixelRatio || 1; setK(el.clientWidth >= 620 ? 2 : Math.max(1, Math.round(d * 1.5) / d)); };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    const el = wrap.current;
    if (!g || !el || !k) return;
    let raf = 0;
    let shown = 0;
    let rest = 40;
    let first = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const c = clip.current;
      if (!first && now - shown < (c ? rest : still ? 700 : Math.max(66, rest))) return;
      shown = now;
      const t0 = performance.now();
      const { run, sel, aim, fast, look } = live.current;
      let me: Pos;
      let view = run;
      const foes = new Map<number, Pos>();
      if (c) {
        const f = (t0 - c.at) / c.ms;
        const i = Math.min(c.frames.length - 1, Math.floor(f));
        const q = Math.min(1, f - i);
        const a = i ? c.frames[i - 1]! : c.from;
        const b = c.frames[i]!;
        const moved = a.x !== b.x || a.y !== b.y;
        const [ax, ay, bx, by, qq] = b.via ? (q < 0.5 ? [a.x, a.y, b.via[0], b.via[1], q * 2] : [b.via[0], b.via[1], b.x, b.y, q * 2 - 1]) : [a.x, a.y, b.x, b.y, q];
        me = { x: lerp(ax, bx, qq), y: lerp(ay, by, qq), a: b.via && q < 0.5 ? Math.atan2(by - ay, bx - ax) : b.a, step: moved ? qq : -1 };
        for (const z of b.foes) {
          const p = a.foes.find((w) => w.i === z.i);
          const far = !p || Math.abs(p.x - z.x) + Math.abs(p.y - z.y) > 3;
          foes.set(z.i, far ? { x: z.x, y: z.y, a: z.a, step: -1 } : { x: lerp(p.x, z.x, q), y: lerp(p.y, z.y, q), a: p.a + turn(z.a - p.a) * Math.min(1, q * 2), step: p.x !== z.x || p.y !== z.y ? q : -1 });
        }
        const who = new Map(run.foes.map((w) => [w.i, w]));
        view = { ...run, caught: null, end: null, hide: !moved && run.hide, foes: b.foes.map((z) => ({ ...z, who: who.get(z.i)?.who ?? null, name: null })) };
        if (c.heard < i) {
          c.heard = i;
          if (moved) sfx.site(b.via ? "corsa" : "passo");
          const worse = b.foes.find((z) => { const p = a.foes.find((w) => w.i === z.i); return z.k !== "gente" && z.st !== p?.st && (z.st === "cerca" || z.st === "insegue"); });
          if (worse) sfx.site(worse.st === "insegue" ? "visto" : "sospetto");
        }
        if (f >= c.frames.length) c.done();
      } else {
        const l = last.current;
        me = { x: l.x, y: l.y, a: l.a, step: -1 };
        for (const z of l.foes) foes.set(z.i, { x: z.x, y: z.y, a: z.a, step: -1 });
      }
      drawSite(g, view, { t: now, me, foes, sel: aim ? null : sel, aim: Boolean(aim), look, route: c ? [] : hover.current, hush: !fast });
      if (follow.current || first) {
        const to = footX(me.x) * k - el.clientWidth / 2;
        el.scrollLeft = first ? to : lerp(el.scrollLeft, to, 0.24);
      }
      if (!first) rest = Math.max(33, Math.min(300, (performance.now() - t0) * (c ? 1.4 : 1.9)));
      first = false;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [k, clip, last, live, follow, hover]);
  const cellOf = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * SITE_W;
    const y = ((e.clientY - r.top) / r.height) * SITE_H;
    const c = cellAt(x, y);
    if (c === null) return null;
    // un armadio si alza sopra il quadretto dietro: chi lo tocca in alto vuole l'armadio
    const low = cellAt(x, y + 9);
    if (low !== null && low !== c && live.current.run.objs.some((o) => (OBJ[o.k].f ?? "").includes("T") && o.y === yOf(low) && xOf(low) >= o.x && xOf(low) < o.x + o.w)) return low;
    return c;
  };
  const run = live.current.run;
  return (
    <div className="trip-scene sito-scene" ref={wrap} onPointerDown={() => (follow.current = false)} onWheel={() => (follow.current = false)}>
      <canvas
        ref={canvas}
        width={SITE_W}
        height={SITE_H}
        style={{ width: SITE_W * (k || 1), height: SITE_H * (k || 1) }}
        role="img"
        aria-label={`La sede vista dall'alto. Sei qui: ${run.here}`}
        onMouseMove={(e) => { const c = cellOf(e); const r = live.current.run; hover.current = c === null || r.end || r.caught || live.current.aim ? [] : trace(r, c); e.currentTarget.style.cursor = c === null || r.end ? "default" : live.current.aim ? "crosshair" : "pointer"; }}
        onMouseLeave={() => (hover.current = [])}
        onClick={(e) => { const c = cellOf(e); if (c !== null) onCell(c); }}
      />
    </div>
  );
}

/** Il tastierino di una porta, o le tre ghiere di una cassaforte. */
function Pad({ pad, busy, onTry }: { pad: NonNullable<ActRow["pad"]>; busy: boolean; onTry: (v: string) => Promise<unknown> }) {
  const [v, setV] = useState("");
  const [dial, setDial] = useState([5, 5, 5]);
  const worn = new Set(pad.hint.match(/\d/g) ?? []);
  const keys = pad.kind === "tastiera";
  const press = (d: string) => {
    sfx.site("tasto");
    const n = `${v}${d}`.slice(0, 4);
    setV(n);
    if (n.length === 4) void onTry(n).then(() => setV(""));
  };
  return (
    <div className="sito-pad">
      <small className="dim">{pad.hint}</small>
      {keys ? (
        <>
          <div className="sito-code" aria-label={`cifre inserite: ${v.length} su 4`}>{[0, 1, 2, 3].map((i) => <b key={i}>{v[i] ?? "·"}</b>)}</div>
          <div className="sito-keys">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((d) => <button key={d} className={`btn small ${worn.has(d) ? "worn" : ""}`} disabled={busy} onClick={() => press(d)}>{d}</button>)}
            <button className="btn small" disabled={!v} onClick={() => (sfx.click(), setV(""))}>canc</button>
          </div>
        </>
      ) : (
        <>
          <div className="sito-dials">
            {dial.map((d, i) => (
              <span key={i}>
                <button className="btn small" aria-label={`ghiera ${i + 1}, su`} disabled={busy} onClick={() => (sfx.dial(), setDial(dial.map((x, j) => (j === i ? (x + 1) % 10 : x))))}>▲</button>
                <b>{d}</b>
                <button className="btn small" aria-label={`ghiera ${i + 1}, giù`} disabled={busy} onClick={() => (sfx.dial(), setDial(dial.map((x, j) => (j === i ? (x + 9) % 10 : x))))}>▼</button>
              </span>
            ))}
          </div>
          <button className="btn small primary" disabled={busy} onClick={() => (sfx.site("tasto"), void onTry(dial.join("")))}>Prova</button>
        </>
      )}
      {pad.tries.length ? (
        <div className="sito-tries">
          {pad.tries.map((t, i) => (
            <span key={i} translate="no" data-i18n="off">
              {[...t.v].map((c, j) => <b key={j} className={t.r[j] === "●" ? "ok" : ""}>{c}<i>{t.r[j]}</i></b>)}
            </span>
          ))}
        </div>
      ) : null}
      <small className="faint">{keys ? "● cifra giusta ○ da cambiare" : "● giusto ▲ più in alto ▼ più in basso"}</small>
    </div>
  );
}
function Caught({ r, act, says }: { r: RunView; act: (cmd: string, more?: Record<string, unknown>) => Promise<unknown>; says: Say | null }) {
  const c = r.caught!;
  const f = r.foes.find((x) => Math.hypot(x.x - r.x, x.y - r.y) < 2.5 && x.who);
  return (
    <section className="sito-over bad">
      <div className="sito-face">
        {f?.who ? <FaceImg face={f.who} size={64} /> : null}
        <div>
          <b className="t-red">{c.title}</b>
          <p>{c.text}</p>
        </div>
      </div>
      <Says s={says} />
      <div className="who-acts rf-acts">{c.opts.map((o) => <Opt key={o.id} o={o} n={null} onClick={() => void act("grab", { opt: o.id })} />)}</div>
    </section>
  );
}
function Ending({ r, v, act }: { r: RunView; v: SiteView; act: Act }) {
  const e = r.end!;
  const good = e.how === "fuori" || e.how === "alba";
  return (
    <section className={`sito-over ${good ? "good" : "bad"}`}>
      <span className="spread">
        <b className={HOW_TONE[e.how]}>{HOW[e.how]}</b>
        {e.stars ? <span className="t-amber sito-stars" aria-label={`${e.stars} stelle su 3`}>{stars(e.stars)}</span> : null}
      </span>
      <p>{e.text}</p>
      {e.gains.length ? <Gains l={e.gains} /> : null}
      <small className="dim">{`${r.t} passi. La strada che hai fatto è segnata in giallo${r.spots.length ? "; dove c'è una croce, qualcuno ti ha visto" : ""}.`}</small>
      <button className="btn primary" onClick={() => { lastTab = v.report || v.judge ? "incarichi" : v.loose.length ? "bacheca" : lastTab; void act("close").then(() => window.dispatchEvent(new CustomEvent("aether:site", { detail: { tab: lastTab } }))); }}>
        {v.report ? "Vai a scrivere il rapporto" : v.judge ? "Decidi che cosa fare" : v.loose.length ? "Guarda che cosa hai preso" : "Torna in strada"}
      </button>
    </section>
  );
}

// ------------------------------------------------------------------ gli incarichi
function Jobs({ v, act, says, go }: P & { go: (node: string) => void }) {
  const [ans, setAns] = useState<Record<string, number>>({});
  const rows: SiteJob[] = v.jobs;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      {v.report ? (
        <section className="trip-ticket">
          <b>{`Il rapporto per ${v.report.org}`}</b>
          <small className="dim">{v.report.qs.length ? "Per ogni difetto che hai trovato, scegli il rimedio che funziona davvero." : "Non hai trovato niente. Capita anche nei palazzi peggiori."}</small>
          {v.report.qs.map((q) => (
            <div key={q.id} className="rf-quiz">
              <b>{q.title}</b>
              {q.opts.map((o, i) => <button key={i} className={`btn small ${ans[q.id] === i ? "on" : ""}`} onClick={() => (sfx.click(), setAns({ ...ans, [q.id]: i }))}><span>{o}</span></button>)}
            </div>
          ))}
          <button className="btn primary" disabled={v.report.qs.some((q) => ans[q.id] === undefined)} onClick={() => void act("report", { ans }).then(() => setAns({}))}>
            <span>Consegna il rapporto</span>
            <small>{`paga: al massimo ${fmtCr(v.report.pay)}`}</small>
          </button>
        </section>
      ) : null}
      {v.judge ? (
        <section className="trip-ticket">
          <b>{`La notte da ${v.judge.org}`}</b>
          <small className="dim">Chi hai preso è seduto in guardiola, con le mani in vista. Aspetta te.</small>
          {v.judge.who ? <WhoCard p={{ ...v.judge.who, act: "in guardiola, con le mani in vista", place: null }} onClick={() => openPerson(v.judge!.who!.id)} /> : null}
          <div className="who-acts rf-acts">
            {([["consegna", "Chiama una volante", "è il tuo mestiere"], ["ascolta", "Prima fai una domanda", "chi l'ha mandato?"], ["lascia", "Apri la porta di servizio", "e guarda da un'altra parte"]] as const).map(([id, label, sub]) => (
              <button key={id} className="btn" onClick={() => void act("judge", { what: id })}>
                <span>{label}</span>
                <small className="faint">{sub}</small>
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {v.job ? (
        <section className="trip-job hot">
          <div>
            <span className="spread">
              <b>{KIND[v.job.kind]} · {v.job.org}</b>
              {v.job.until ? <span className="t-amber"><Until at={v.job.until} off={0} /></span> : null}
            </span>
            <span className="dim">{v.job.text}</span>
            <span>{v.job.what} · {v.job.city} · <span className="t-amber">{fmtCr(v.job.pay)}</span></span>
          </div>
          <div className="rf-row">
            {v.job.city === v.city ? <button className="btn small" onClick={() => go(v.job!.node)}>Vai alla sede</button> : <small className="faint">{`la sede è a ${v.job.city}`}</small>}
            <button className="btn small" onClick={() => void act("drop")}>Rinuncia</button>
          </div>
        </section>
      ) : null}
      <section>
        <span className="spread">
          <span className="label">{v.aboard ? "Chi cerca qualcuno" : `Chi cerca qualcuno, a ${v.city}`}</span>
          <small className="faint">{`la tua fama di chi collauda: ${v.rep} su 100`}</small>
        </span>
        <div className="trip-offers">
          {rows.map((j) => (
            <div key={j.id} className="trip-offer">
              <div className="sito-offer">
                {j.who ? <button className="face-btn" onClick={() => openPerson(j.who!.id)} aria-label="Apri la scheda"><FaceImg face={j.who.face} size={64} /></button> : <SIcon id={j.kind === "ronda" ? "v:guardia" : "l:carte"} k={2.5} />}
                <div>
                  <b className={j.kind === "commissione" ? "t-red" : "t-cyan"}>{KIND[j.kind]}</b>
                  <span>{j.org}</span>
                  <small className="dim">{j.text}</small>
                </div>
              </div>
              <small className="faint">{j.what}</small>
              <button className="btn" disabled={Boolean(j.why) || Boolean(v.job && j.kind !== "ronda") || (j.kind === "ronda" && (v.left === 0 || Boolean(v.judge) || Boolean(v.report)))} onClick={() => void act("job", { id: j.id })}>
                <span>{j.kind === "ronda" ? "Comincia il turno" : "Accetta"}</span>
                <small className="t-amber">{fmtCr(j.pay)}</small>
              </button>
            </div>
          ))}
        </div>
        {!rows.length ? <p className="dim">{v.aboard ? "In viaggio non cerca nessuno." : "Per oggi, qui, nessuno cerca nessuno. Domani, o in un'altra città."}</p> : null}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ l'armadio
function Closet({ v, act, says, ctx }: P) {
  const cr = ctx.state.me.credits;
  const cost = (id: ToolId, have: number) => (id === "grimaldelli" || id === "suole" ? TOOLS[id].cost * (have + 1) : TOOLS[id].cost);
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <div className="trip-cols">
        <section>
          <span className="label">Che cosa ti metti</span>
          <button className={`sito-item ${v.bag.wear === null ? "on" : ""}`} onClick={() => void act("wear", { id: null })}>
            <SIcon id="v:base" />
            <span className="rf-grow"><b>I vestiti di tutti i giorni</b><small className="dim">Di giorno, dove entra il pubblico, bastano.</small></span>
          </button>
          {DRESS_IDS.map((d: Dress) => {
            const mine = v.bag.dress.includes(d);
            return (
              <button key={d} className={`sito-item ${v.bag.wear === d ? "on" : ""}`} disabled={!mine && cr < DRESSES[d].cost} onClick={() => void act(mine ? "wear" : "buy", { id: d })}>
                <SIcon id={`v:${d}`} />
                <span className="rf-grow"><b>{DRESSES[d].label}</b><small className="dim">{DRESSES[d].what}</small></span>
                <span className={mine ? "t-green" : "t-amber"}>{mine ? (v.bag.wear === d ? "addosso" : "ce l'hai") : fmtCr(DRESSES[d].cost)}</span>
              </button>
            );
          })}
        </section>
        <section>
          <span className="label">Che cosa ti porti</span>
          {TOOL_IDS.map((t) => {
            const have = v.bag.tools[t] ?? 0;
            const full = have >= TOOLS[t].max;
            const c = cost(t, have);
            return (
              <button key={t} className={`sito-item ${have ? "have" : ""}`} disabled={full || cr < c} onClick={() => void act("buy", { id: t })}>
                <SIcon id={`u:${t}`} />
                <span className="rf-grow"><b>{TOOLS[t].label}</b><small className="dim">{TOOLS[t].what}</small></span>
                <span className="sito-tags">
                  <span className={have ? "t-green" : "faint"}>{TOOLS[t].max > 1 ? `${have} / ${TOOLS[t].max}` : have ? "ce l'hai" : "—"}</span>
                  {full ? null : <span className="t-amber">{fmtCr(c)}</span>}
                </span>
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ la bacheca
function Shelf({ v, act, says }: P) {
  const [sel, setSel] = useState<string | null>(null);
  const have = useMemo(() => v.shelf.map((s) => s.dept as string), [v.shelf]);
  const live = useRef({ have, sel });
  live.current = { have, sel };
  const cur = v.shelf.find((s) => s.dept === sel);
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      {v.loose.length ? (
        <section>
          <span className="label">Nella borsa</span>
          {v.loose.map((x) => (
            <div key={x.id} className="trip-ticket sito-loose">
              <div className="sito-face">
                <SIcon id={`t:${x.dept}`} k={3} />
                <div>
                  <b>{x.label}</b>
                  <p className="dim">{x.tell}</p>
                  <small className="faint">{x.org} · {x.city}</small>
                </div>
              </div>
              <div className="who-acts rf-acts">
                <button className="btn" onClick={() => void act("fate", { id: x.id, what: "vendi" })}><span>Vendi</span><small className="t-amber">{fmtCr(x.val)}</small></button>
                <button className="btn" onClick={() => void act("fate", { id: x.id, what: "tieni" })}><span>Tieni</span><small className="faint">{have.includes(x.dept) ? "prende il posto di quello che hai" : "va nella tua bacheca"}</small></button>
                <button className="btn" onClick={() => void act("fate", { id: x.id, what: "restituisci" })}><span>Restituisci</span><small className="faint">in una busta, senza mittente</small></button>
              </div>
            </div>
          ))}
        </section>
      ) : null}
      <section>
        <span className="spread">
          <span className="label">I trofei</span>
          <small className="faint">{`${have.length} su 30`}</small>
        </span>
        <div className="sito-shelf">
        <Stage h={SHELF_H} need={SHELF_W} width={() => SHELF_W} fixed label="La bacheca: trenta posti su cinque mensole" draw={(g, _w, t) => drawShelf(g, live.current.have, live.current.sel, t)} onHit={(id) => (sfx.click(), setSel(id))} />
        {cur ? (
          <div className="trip-ticket">
            <b className="t-amber">{cur.label}</b>
            <span>{cur.tell}</span>
            <small className="faint">{`${cur.org}, ${cur.city} · ${new Date(cur.at).toLocaleDateString(NUM_LOCALE)}`}</small>
          </div>
        ) : <p className="dim">{sel ? "Un posto vuoto. Da qualche parte, in una teca, c'è la cosa che ci sta giusta." : have.length ? "Tocca un oggetto per ricordarti da dove viene." : "Trenta mestieri, trenta teche. La tua, per ora, tiene la polvere."}</p>}
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ il registro
function Book({ v, says }: P) {
  const b: SiteBook = v.book;
  const [open, setOpen] = useState(0);
  const cur: RunLog | undefined = b.log[open];
  const done = b.out + b.caught;
  const stats: [string, string][] = [
    ["Volte dentro", fmtN(b.runs)], ["Uscite sulle tue gambe", fmtN(b.out)], ["Volte in custodia", fmtN(b.caught)], ["Riuscita", done ? `${Math.round((100 * b.out) / done)}%` : "—"], ["Senza farti vedere", fmtN(b.ghost)], ["Senza lasciare traccia", fmtN(b.clean)], ["Svelte", fmtN(b.fast)], ["L'uscita più rapida", b.best ? `${b.best} passi` : "—"],
    ["Passi fatti", fmtN(b.steps)], ["Tempo dentro", `${fmtN(b.ticks)} scatti`], ["Porte aperte", fmtN(b.doors)], ["Codici indovinati", fmtN(b.codes)], ["Casseforti", fmtN(b.safes)], ["Carte fotografate", fmtN(b.papers)], ["Ponti sulla rete", fmtN(b.racks)], ["Telecamere ingannate", fmtN(b.cams)],
    ["Nascondigli usati", fmtN(b.hides)], ["Condotti percorsi", fmtN(b.vents)], ["Chiacchiere", fmtN(b.talks)], ["Monete tirate", fmtN(b.coins)], ["Guardie addormentate", fmtN(b.naps)], ["Cani conquistati", fmtN(b.dogs)], ["Volte al buio", fmtN(b.cuts)], ["Antincendi suonati", fmtN(b.fires)],
    ["Fughe", fmtN(b.flees)], ["Commissioni", fmtN(b.asks)], ["Collaudi", fmtN(b.trials)], ["Difetti annotati", fmtN(b.flaws)], ["Notti di guardia", fmtN(b.watches)], ["Persone fermate", fmtN(b.thieves)], ["Persone lasciate andare", fmtN(b.freed)], ["Guadagno", fmtCr(b.earned)],
  ];
  const ways = Object.keys(WAY) as Way[];
  const top = Math.max(1, ...ways.map((w) => b.ways[w]));
  const hows = (Object.keys(HOW) as EndHow[]).filter((h) => b.how[h]);
  const most = Math.max(1, ...hows.map((h) => b.how[h] ?? 0));
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      {cur ? (
        <section>
          <span className="label">Le ultime uscite</span>
          <div className="sito-replay">
            <Plan key={`${cur.at}`} p={{ name: cur.name, dept: cur.dept, tier: cur.tier, sec: cur.sec }} k={2} path={cur.path} spots={cur.spots} n={cur.stars} />
            <div className="sito-runs">
              {b.log.map((l, i) => (
                <button key={l.at} className={`sito-place ${i === open ? "on" : ""}`} onClick={() => (sfx.click(), setOpen(i))}>
                  <span className="rf-grow">
                    <b>{l.org}</b>
                    <small className="dim">{l.city} · {`${l.t} passi`}{l.loot.length ? <> · {l.loot.join(", ")}</> : null}</small>
                  </span>
                  <span className="sito-tags">
                    <small className={HOW_TONE[l.how]}>{HOW[l.how]}</small>
                    {l.stars ? <span className="t-amber">{stars(l.stars)}</span> : null}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : <p className="dim">Pagina bianca. La prima riga si scrive da soli, uscendo.</p>}
      <div className="trip-cols">
        <section>
          <span className="label">I numeri</span>
          <dl className="rf-stats">{stats.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        </section>
        <div className="trip-side">
          <section>
            <span className="label">Da dove entri</span>
            {ways.map((w) => <Bar key={w} label={WAY[w]} v={b.ways[w]} max={top} tone="cyan" note={fmtN(b.ways[w])} />)}
          </section>
          {hows.length ? (
            <section>
              <span className="label">Come va a finire</span>
              {hows.map((h) => <Bar key={h} label={HOW[h]} v={b.how[h] ?? 0} max={most} tone={HOW_TONE[h].slice(2)} note={fmtN(b.how[h] ?? 0)} />)}
            </section>
          ) : null}
          <section>
            <span className="spread">
              <span className="label">Le città</span>
              <small className="faint">{`${b.cities.length} su 73`}</small>
            </span>
            <div className="trip-lines">{b.cities.length ? b.cities.map((c) => <span key={c} className="chip">{c}</span>) : <span className="dim">Nessuna, ancora.</span>}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
/** Dalle altre schermate: c'è qualcuno fermo al buio che aspetta. */
export function SiteStrip({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="trip-strip rf-strip" onClick={() => (sfx.click(), onOpen())}>
      <span className="t-amber">Sei ancora dentro un palazzo</span>
      <span className="faint">il tempo aspetta te</span>
    </button>
  );
}
