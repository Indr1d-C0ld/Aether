// Il traffico: la soffitta, lo schermo tondo, l'aggancio dei messaggi, chi chiede aiuto e chi gira sopra casa.
// Le altre pagine: TrafficWindow (finestra e fotografie), TrafficBook (quaderno, lavagna, serie), TrafficCases (indagini), TrafficRoofs (tetti), TrafficArchive (archivio).
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { FAMS, GEARS, GEAR_IDS, modelById, PIECES, PIECE_IDS, pulsesOf, RANKS, STEPS, type Blip, type Hook, type TrafficReply, type TrafficView } from "../../../shared/traffic.ts";
import { setTrafficVol, sfx, trafficVol } from "../audio.ts";
import { net } from "../net.ts";
import { atticSpots, AT_H, AT_W, drawAttic, drawKit, TG_H, TG_W } from "../traffic-room.ts";
import { drawHook, drawScope, HK_H, HK_W, nearest, SC, toKm, toneOf, ZOOMS, type ScopeView } from "../traffic-scope.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Archive, CaseSheet } from "./TrafficArchive.tsx";
import { Face, kmOf, nameOf, num, Pills, Rare, sideOf, toward, useBusy, type Act, type P, type TfTab } from "./TrafficBits.tsx";
import { Notebook } from "./TrafficBook.tsx";
import { Cases } from "./TrafficCases.tsx";
import { Roofs } from "./TrafficRoofs.tsx";
import { Skylight } from "./TrafficWindow.tsx";
import { hhmm, Live, Says, Tiny, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<TfTab, string> = { schermo: "Schermo", finestra: "Finestra", quaderno: "Quaderno", indagini: "Indagini", tetti: "Tetti", archivio: "Archivio" };
let lastTab: TfTab = "schermo", lastSel: Partial<Record<TfTab, string | null>> = {};
/** Da un'altra pagina: apre il traffico sulla scheda giusta, e sulla cosa giusta. */
const arrive = (tab: string) => { const i = tab.indexOf(":"), t = i < 0 ? tab : tab.slice(0, i); if (t in TABS) { lastTab = t as TfTab; if (i > 0) lastSel = { ...lastSel, [t]: tab.slice(i + 1) }; } };

export function TrafficPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("traffic"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<TrafficView | null>(null), [says, setSays] = useState<Say | null>(null), [tab, setTab] = useState<TfTab>(lastTab), [sel, setSel] = useState<string | null>(lastSel[lastTab] ?? null), [hook, setHook] = useState<Hook | null>(null), [got, setGot] = useState<TrafficReply["got"]>(null), [at, setAt] = useState(Date.now());
  const put = useCallback((x: TrafficView) => (setV(x), setAt(Date.now())), []), pick = useCallback((id: string | null) => setSel((lastSel[lastTab] = id)), []);
  const go = useCallback((t: TfTab, id?: string) => { sfx.traffic("tasto"), (lastTab = t), id && (lastSel = { ...lastSel, [t]: id }), setSel(lastSel[t] ?? null), setSays(null), setGot(null), setHook(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const load = useCallback(async () => { const r = await net.do("traffic", { cmd: "view" }, true); if (r.ok) put((r.data as TrafficReply).view); }, [put]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 20_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("traffic", { cmd, ...more }, true); if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as TrafficReply; put(x.view); if (cmd !== "book" && cmd !== "read") setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null), setGot(x.got ?? null); if (x.hook) setHook(x.hook); return x;
  }, [put]);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <><Says s={says} />{got ? <CaseSheet c={got} fresh /> : null}</>, go, ctx, off, sel, pick, hush: () => (setSays(null), setGot(null)), at };
  const hot = Boolean((v.sos && !v.sos.done) || (v.guard && !v.guard.hid)), open = v.cases.filter((c) => c.open).length, news = v.watch.filter((w) => w.news).length, chip: Partial<Record<TfTab, string>> = { schermo: hot ? "!" : undefined, quaderno: news ? "•" : undefined, indagini: open ? String(open) : undefined, tetti: v.night?.ready ? "•" : undefined };
  return (
    <div className="panel trip rf ph bn rg sk ob nu sl tf">
      <div className="panel-head">
        <span className="trip-title"><b>Traffico</b><span className="faint">{v.empty ? "oggi il cielo è vuoto" : v.blips.length === 1 ? "un segnale nel cielo" : `${v.blips.length} segnali nel cielo`}</span></span>
        <span className="trip-when sk-now"><span>{v.sky}</span><b className="t-amber">{hhmm(v.hour)}</b></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Traffico">
        {(Object.keys(TABS) as TfTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}
      </div>
      <div className="panel-body trip-body rg-body">
        {tab === "schermo" ? (hook ? <HookGame key={hook.seed} {...p} hook={hook} done={() => setHook(null)} /> : <Scope {...p} />) : tab === "finestra" ? <Skylight {...p} /> : tab === "quaderno" ? <Notebook {...p} /> : tab === "indagini" ? <Cases {...p} /> : tab === "tetti" ? <Roofs {...p} /> : <Archive {...p} />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ lo schermo
type FilterId = "tutti" | "ignoti" | "noti" | "rari" | "bassi";
const FILTERS: readonly (readonly [FilterId, string])[] = [["tutti", "Tutti"], ["ignoti", "Senza nome"], ["noti", "Conosciuti"], ["rari", "Insoliti"], ["bassi", "Vicini"]];
const passes = (f: FilterId, b: Blip) => f === "tutti" || b.sos || (f === "ignoti" ? !b.known.includes("codice") && !b.fast && !b.car : f === "noti" ? Boolean(b.pid) : f === "rari" ? (b.grade ?? 0) >= 3 || b.silent || b.prec < 7 : kmOf(b) < 90);
let keep = { zoom: 1, filter: "tutti" as FilterId, names: true };
function Scope(p: P) {
  const { v, act, says, go, sel, pick, at } = p, [z, setZ] = useState(keep.zoom), [f, setF] = useState<FilterId>(keep.filter), [names, setNames] = useState(keep.names), [ping, setPing] = useState<[number, number] | null>(null), [vol, setVol] = useState(trafficVol()), box = useRef<HTMLElement>(null), wall = useRef<HTMLDivElement>(null), range = ZOOMS[z]!, b = v.blips.find((x) => x.bid === sel) ?? null;
  const view: ScopeView = useMemo(() => ({ blips: v.blips, echoes: v.echoes, fields: v.fields, mask: v.mask, wind: v.wind, range, sel, at, jam: v.jam, echo: Boolean(v.rig.echo), storm: v.w === "temporale", names, only: f === "tutti" ? null : (x: Blip) => passes(f, x) }), [v, range, sel, at, names, f]);
  const zoom = (n: number) => { const q = Math.max(0, Math.min(ZOOMS.length - 1, n)); keep.zoom = q, setZ(q), setPing(null), sfx.traffic("scala", q); }, choose = (x: Blip) => { pick(x.bid), setPing(null), p.hush(), sfx.traffic((x.grade ?? 0) >= 4 ? "raro" : "eco"); };
  const tap = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * SC, y = ((e.clientY - r.top) / r.height) * SC, n = nearest(view, x, y); if (n) return choose(n); pick(null); const km = toKm(range, x, y); if (v.rig.echo && v.echoes.some((q) => Math.hypot(q.x - km[0], q.y - km[1]) < Math.max(4, range / 28))) setPing(km), sfx.traffic("eco"); else setPing(null); };
  const list = useMemo(() => v.blips.filter((x) => passes(f, x)).sort((a, c) => Number(c.sos) - Number(a.sos) || Number(c.watch) - Number(a.watch) || kmOf(a) - kmOf(c)), [v.blips, f]), step = (d: 1 | -1) => { if (!list.length) return; const i = list.findIndex((x) => x.bid === sel); choose(list[(i < 0 ? (d > 0 ? 0 : list.length - 1) : i + d + list.length) % list.length]!); };
  const dots = useMemo(() => v.blips.slice(0, 40).map((x) => [x.x / 300, x.y / 300, toneOf(x)] as [number, number, string]), [v.blips]), room = { hour: v.hour, w: v.w, city: v.sky, gear: v.gear, dots, hang: v.watch.filter((w) => w.model && w.livery).slice(0, 4).map((w) => ({ model: w.model!, livery: w.livery! })), pins: [v.home, ...v.skies.filter((c) => c !== v.home)].map((c) => v.towns.find((t) => t.city === c)).filter((t) => t !== undefined).map((t) => ({ lat: t.lat, lon: t.lon, own: true })), photos: v.photos.filter((x) => x.keep).concat(v.photos.filter((x) => !x.keep)).slice(0, 5).map((x) => x.model), cases: v.cases.filter((c) => c.open).length, arc: v.arc.length, watch: v.watch.length, night: Boolean(v.night && !v.night.ready), guard: Boolean(v.guard && !v.guard.hid), sos: Boolean(v.sos && !v.sos.done), sky: v.blips.filter((x) => x.model && kmOf(x) < 150).map((x) => x.model!) };
  if (!room.sky.length) room.sky = ["airone", "rondone", "maestrale"]; const spot = (t: TfTab, label: string) => ({ id: t, ...atticSpots[t], label, onClick: () => (t === "schermo" ? wall.current?.scrollIntoView({ block: "center", behavior: glide() }) : go(t)) }), jam = v.jam && !v.cases.some((c) => c.kind === "macchia" && !c.verdict);
  return (
    <>
      <Live w={AT_W} h={AT_H} focus={240} label={`La soffitta, a ${v.home}`} spots={[spot("schermo", "Lo schermo tondo"), spot("finestra", "Il lucernario"), spot("quaderno", "Il quaderno"), spot("indagini", "I fascicoli"), spot("tetti", "La carta dei tetti"), spot("archivio", "Lo scaffale")]} draw={(g, t) => drawAttic(g, room, t)} />
      {says}
      {v.sos && !v.sos.done ? <Help {...p} /> : null}
      {v.guard && !v.guard.hid ? <Guard {...p} /> : null}
      {jam ? <section className="rg-sheet tf-jam"><b>In una zona del cielo tutti perdono precisione insieme</b><p className="dim">Quelli con il cerchio arancione dicono dove sono, ma lo dicono male. Al centro può esserci qualcosa.</p><button className="btn" onClick={() => void act("open", { jam: true }).then((r) => r?.dossier && (sfx.traffic("busta"), go("indagini", r.dossier)))}>Apri un fascicolo sulla macchia</button></section> : null}
      <div className="tf-work" ref={wall}>
        <div className="tf-scope">
          <div className="tf-glass" onPointerDown={tap}><Live w={SC} h={SC} label="Lo schermo tondo: casa tua è al centro, il nord in alto" draw={(g, t) => drawScope(g, view, t)} /></div>
          <div className="tf-keys"><button className="btn" aria-label="Più lontano" disabled={z === 0} onClick={() => zoom(z - 1)}>−</button><output><b>{`${range} km`}</b><small className="faint">{["tutto l'orizzonte", "la regione", "i dintorni", "sopra i tetti"][z]}</small></output><button className="btn" aria-label="Più vicino" disabled={z === ZOOMS.length - 1} onClick={() => zoom(z + 1)}>+</button><button className="btn" aria-label="Segnale precedente" onClick={() => step(-1)}>◀</button><button className="btn" aria-label="Segnale successivo" onClick={() => step(1)}>▶</button></div>
          <Pills all={FILTERS} on={f} pick={(x) => ((keep.filter = x), setF(x), sfx.traffic("tasto"))} label="Chi mostrare" />
          <span className="rg-pills"><button className={`btn small ${names ? "on" : ""}`} aria-pressed={names} onClick={() => ((keep.names = !names), setNames(!names))}>Nomi sullo schermo</button><label className="tf-vol"><small className="dim">Volume del traffico</small><input type="range" min={0} max={100} value={Math.round(vol * 100)} onChange={(e) => { const n = Number(e.target.value) / 100; setTrafficVol(n), setVol(n); }} onPointerUp={() => sfx.traffic("eco")} /></label></span>
        </div>
        <section className="tf-side" ref={box}>
          {b ? <Signal {...p} b={b} /> : ping ? <div className="rg-sheet"><b>Un'eco, e nessuna voce</b><p className="dim">{`A ${num(Math.hypot(...ping))} km verso ${sideOf({ x: ping[0], y: ping[1] })}. Il radar vede una forma, e non sa altro.`}</p><button className="btn primary" onClick={() => void act("open", { x: ping[0], y: ping[1] }).then((r) => { sfx.traffic(r?.dossier ? "busta" : "eco"); if (r?.dossier) go("indagini", r.dossier); setPing(null); })}>Guarda meglio</button></div>
            : <div className="rg-sheet"><b>{v.empty ? "Il cielo è vuoto" : "Tocca un segnale"}</b><p className="dim">{v.empty ? "Oggi non vola quasi nessuno. Capita, e chi guarda di solito se lo ricorda per anni." : "Un rombo vuoto è qualcuno che si sente ma non si capisce ancora. Una freccia ha già detto chi è. Un cerchio giallo intorno: è sulla tua lavagna."}</p><small className="faint">{`Quassù il vento viene da ${toward(v.wind[0])}, a ${num(v.wind[1])} km/h. Il tuo tetto copre ${v.cover} parti su cento dell'orizzonte.`}</small></div>}
          <div className="tf-list"><span className="spread"><span className="label">Chi si sente</span><small className="dim">{list.length === 1 ? "uno" : list.length}</small></span>
            {list.length ? <ul>{list.map((x) => <li key={x.bid}><button className={x.bid === sel ? "on" : ""} aria-pressed={x.bid === sel} onClick={() => choose(x)}><i aria-hidden="true" style={{ color: toneOf(x) }}>{x.sos ? "✚" : x.silent ? "✕" : x.car ? "▬" : x.known.includes("codice") || x.fast ? "▲" : "◇"}</i><span><b>{nameOf(x)}</b><small className="dim">{x.model ? modelById.get(x.model)!.name : x.known.length === 1 ? "un pezzo su cinque" : x.known.length ? `${x.known.length} pezzi su cinque` : "mai agganciato"}</small></span><small>{`${num(kmOf(x))} km`}</small></button></li>)}</ul> : <p className="dim">{f === "tutti" ? "Nessuno, per ora. Il cielo cambia ogni pochi minuti." : "Nessuno così, adesso."}</p>}</div>
        </section>
      </div>
      {v.skies.length > 1 ? <section><span className="label">Da quale tetto si guarda</span><span className="rg-pills">{v.skies.map((c) => <button key={c} className={`btn small ${v.sky === c ? "on" : ""}`} aria-pressed={v.sky === c} onClick={() => v.sky !== c && void act("sky", { city: c }).then((r) => r && (sfx.traffic("scala", 2), pick(null)))}>{c}</button>)}</span></section> : null}
      <section><span className="spread"><span className="label">Gli attrezzi</span><small className="dim">{`${v.gear.length} su ${GEAR_IDS.length}`}</small></span>
        <ul className="nu-gear">{GEAR_IDS.map((k) => { const own = v.gear.includes(k), g = GEARS[k]; return <li key={k} className={own ? "got" : ""}><Tiny w={TG_W} h={TG_H} k={1.4} paint={drawKit} id={`${k}|${own ? 1 : 0}`} /><span><b>{g.label}</b><small className="dim">{g.note}</small>{own ? <small className="t-green">ce l'hai</small> : <button className="btn small" disabled={v.credits < g.cost} onClick={() => void act("buy", { id: k }).then((r) => r && sfx.traffic("timbro"))}>{fmtCr(g.cost)}</button>}</span></li>; })}</ul></section>
      <small className="faint">{`Nel cielo del mondo ci sono ${num(v.total)} macchine. Ne conosci ${num(v.count)}. ${RANKS[v.rank]![1]}.`}</small>
    </>
  );
}
/** Quello che si sa di un segnale, e che cosa si può fare. */
function Signal({ v, act, go, b }: P & { b: Blip }) {
  const has = (k: Blip["known"][number]) => b.known.includes(k), odd = b.car || b.bid === "vigilia" || b.bid === "accanto", mate = Boolean(b.fast) || b.bid === "sentinella", near = kmOf(b) < 25 + v.rig.eye * 45 + 45, m = b.model ? modelById.get(b.model)! : null, watch = v.watch.some((w) => w.pid === b.pid);
  const rows: [string, string | null, string][] = [["codice", has("codice") ? b.code.toUpperCase() : null, PIECES.codice.color], ["nome", has("nome") ? b.name || "non lo dice" : null, PIECES.nome.color], ["quota", has("quota") && b.alt >= 0 ? `${num(b.alt)} m${b.climb > 0 ? ", sale" : b.climb < 0 ? ", scende" : ""}` : null, PIECES.quota.color], ["rotta", has("rotta") ? `verso ${toward(b.hdg)}${b.kmh > 0 ? `, ${num(b.kmh)} km/h` : ""}` : null, PIECES.rotta.color], ["meta", has("meta") ? b.to || "non lo dice" : null, PIECES.meta.color]];
  return (
    <div className="tf-card">
      <div className="tf-top">{m ? <Face model={m.id} livery={null} seed={b.bid} label={m.name} /> : <Face model={null} livery={null} seed={b.bid} />}<span><b className="nu-name">{nameOf(b)}</b>{b.grade ? <Rare g={b.grade} /> : null}<small className="dim">{`${num(kmOf(b))} km verso ${sideOf(b)}`}</small><small className="dim">{m ? `${m.name} · ${FAMS[m.fam].label}` : "la forma non l'hai mai vista"}</small></span></div>
      {b.fast ? <p className="dim">Un volo rapido: a bordo c'è qualcuno che gioca. Ciao con la mano.</p> : null}{b.silent ? <p className="t-amber">Ha smesso di parlare. Questo è l'ultimo punto che ha detto.</p> : null}{b.prec < 10 ? <p className="t-amber">{`Dice dov'è, ma con una precisione di ${b.prec} su dieci.`}</p> : null}
      <dl className="tf-bits">{rows.map(([k, t, c]) => <div key={k} className={t ? "on" : ""} style={{ borderColor: t ? c : undefined }}><dt>{PIECES[k as keyof typeof PIECES].label}</dt><dd>{t ?? "···"}</dd></div>)}</dl>
      <div className="rg-pills">
        {odd ? <button className="btn primary" onClick={() => void act("look", { bid: b.bid }).then((r) => r && sfx.traffic(b.car ? "eco" : "raro"))}>Guarda meglio</button> : null}
        {!odd && !mate && !b.silent && b.known.length < PIECE_IDS.length ? <button className="btn primary" onClick={() => void act("tune", { bid: b.bid }).then((r) => r && sfx.traffic("scala", 1))}>Aggancialo</button> : null}
        {!odd && !b.fast && near && !b.silent && v.sky === v.home ? <button className="btn" onClick={() => go("finestra", b.bid)}>Corri alla finestra</button> : null}
        {b.pid ? <button className="btn" onClick={() => go("quaderno", b.pid!)}>La sua scheda</button> : null}
        {b.pid ? <button className="btn" aria-pressed={watch} onClick={() => void act("watch", { pid: b.pid }).then((r) => r && sfx.traffic("gesso"))}>{watch ? "Togli dalla lavagna" : "Metti sulla lavagna"}</button> : null}
        {b.caseId ? <button className="btn" onClick={() => go("indagini", b.caseId!)}>Il suo fascicolo</button> : !odd && !mate && (b.pid || has("codice")) ? <button className="btn" onClick={() => void act("open", { bid: b.bid }).then((r) => r?.dossier && (sfx.traffic("busta"), go("indagini", r.dossier)))}>Qualcosa non torna</button> : null}
      </div>
      {!odd && !mate && !b.pid ? <small className="faint">Per metterlo nel quaderno serve almeno il codice.</small> : null}
    </div>
  );
}
function Help({ v, act, off, pick }: P) {
  const s = v.sos!, busy = useRef(false); useEffect(() => { sfx.traffic("aiuto"); }, [s.id]); if (!s.now) return null;
  return (
    <section className="rg-sheet tf-sos"><span className="spread"><b>{`${s.name || "Una voce"} chiede aiuto`}</b><small className="t-amber"><Until at={s.until} off={off} /></small></span>
      <p>{s.why}</p><small className="dim">{s.souls === 1 ? "A bordo c'è una persona." : `A bordo sono in ${s.souls}.`}{` Domanda ${s.step + 1} di ${s.steps}.`}</small>
      <p className="tf-ask">{s.now.q}</p>
      <ul className="tf-opts">{s.now.opts.map((o) => <li key={o.id}><button onClick={() => { if (busy.current) return; busy.current = true; void act("help", { value: o.id }).then((r) => { busy.current = false; if (r) sfx.traffic(r.bad ? "male" : "bene"); }); }}><b>{o.label}</b>{o.notes.map((n) => <small key={n} className="dim">{n}</small>)}</button></li>)}</ul>
      <button className="btn small" onClick={() => pick(s.bid)}>Mostralo sullo schermo</button><small className="faint">Comunque vada, si atterra tutti interi. Con risposte buone si atterra anche bene.</small></section>
  );
}
function Guard({ v, act, off }: P) {
  const g = v.guard!, coming = useBusy(g.from, off); useEffect(() => { sfx.traffic("guardia"); }, [g.from]);
  return <section className="rg-sheet tf-sos"><span className="spread"><b>{coming ? "Un elicottero punta verso casa tua" : "SENTINELLA 7 gira sopra casa tua"}</b><small className="t-amber"><Until at={coming ? g.from : g.until} off={off} /></small></span><p className="dim">{coming ? "La Guardia manda qualcuno a guardare dall'alto. Con le luci spente e le tende tirate vedrà un tetto." : "Sta già guardando. Spegnere adesso serve ancora."}</p><button className="btn primary" onClick={() => void act("hide").then((r) => r && sfx.traffic("bene"))}>Spegni tutto e tira le tende</button></section>;
}

// ------------------------------------------------------------------ agganciare
function HookGame({ v, act, hook, done, go }: P & { hook: Hook; done: () => void }) {
  const [slow, setSlow] = useState(false), [pick, setPickS] = useState(() => Math.max(0, PIECE_IDS.findIndex((k) => !hook.had.includes(k)))), [n, setN] = useState(0), pos = useRef(-2.2), now = useRef(0), held = useRef(0), drag = useRef(false), end = useRef(false), hand = useRef<number[]>([]), picks = useRef<number[]>([]), cur = useRef(pick), tick = useRef(-1), box = useRef<HTMLElement>(null), had = useMemo(() => hook.had.map((k) => PIECE_IDS.indexOf(k)), [hook]), pulses = useMemo(() => pulsesOf(hook.seed), [hook]);
  const setPick = useCallback((k: number) => { (cur.current = k), setPickS(k), sfx.traffic("tasto"); }, []);
  useEffect(() => { box.current?.scrollIntoView({ block: "start" }); }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "a") held.current = -1; else if (e.key === "ArrowRight" || e.key === "d") held.current = 1; else if (e.key === "ArrowUp" || e.key === "w") setPick((cur.current + 4) % 5); else if (e.key === "ArrowDown" || e.key === "s") setPick((cur.current + 1) % 5); else if (/^[1-5]$/.test(e.key)) setPick(+e.key - 1); else return; e.preventDefault(); }, up = (e: KeyboardEvent) => { if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) held.current = 0; };
    window.addEventListener("keydown", down), window.addEventListener("keyup", up); return () => { window.removeEventListener("keydown", down), window.removeEventListener("keyup", up); };
  }, [setPick]);
  useEffect(() => {
    let last = performance.now(); const pace = slow ? 1450 : 860, t = window.setInterval(() => {
      const q = performance.now(), dt = Math.min(200, q - last); last = q; if (end.current || document.hidden) return; pos.current += dt / pace; if (held.current) now.current = Math.max(-1.4, Math.min(1.4, now.current + held.current * dt * (slow ? 0.0007 : 0.0011)));
      const b = Math.floor(pos.current); if (b !== tick.current && b >= 0 && b < STEPS) (tick.current = b), pulses[b]!.forEach((k) => sfx.traffic("messaggio", PIECE_IDS.indexOf(k) + 1));
      while (hand.current.length < STEPS && pos.current >= hand.current.length + 0.35) { const i = hand.current.length, hit = pulses[i]!.includes(PIECE_IDS[cur.current]!); hand.current.push(Math.round(now.current * 1000) / 1000), picks.current.push(hit ? cur.current : -1), setN(i + 1); if (hit) sfx.traffic("preso", cur.current); }
      if (pos.current >= STEPS + 0.4) { end.current = true; void act("hook", { hand: hand.current, picks: picks.current }).then((r) => { sfx.traffic(!r || r.bad ? "male" : "bene"), done(); }); }
    }, 33); return () => window.clearInterval(t);
  }, [act, done, pulses, slow]);
  const move = (e: PointerEvent<HTMLDivElement>) => { if (!drag.current && e.type !== "pointerdown") return; const r = e.currentTarget.getBoundingClientRect(); if (e.type === "pointerdown") { const y = ((e.clientY - r.top) / r.height) * HK_H; if (y > 90) { drag.current = false; const k = Math.floor((y - 92) / 19); if (k >= 0 && k < 5) setPick(k); return; } } now.current = Math.max(-1.4, Math.min(1.4, (((e.clientX - r.left) / r.width) * HK_W - 240) / 150)); }, hold = (k: number) => ({ onPointerDown: () => (held.current = k), onPointerUp: () => (held.current = 0), onPointerLeave: () => (held.current = 0), onPointerCancel: () => (held.current = 0) }), night = v.hour < 6 || v.hour > 19.5;
  return (
    <section className="tf-hook" ref={box}>
      <span className="spread"><b>{hook.name || "Un segnale senza nome"}</b><small className="dim">{`segnale ${Math.round(hook.q * 10)} su 10`}</small></span>
      <div className="nu-hand" onPointerDown={(e) => { drag.current = true, e.currentTarget.setPointerCapture(e.pointerId), move(e); }} onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerCancel={() => (drag.current = false)}><Live w={HK_W} h={HK_H} label="L'aereo si sposta: tieni l'antenna puntata, e scegli quale messaggio ascoltare" draw={(g, t) => drawHook(g, { seed: hook.seed, q: hook.q, hand: hand.current, picks: picks.current, now: now.current, pick: cur.current, pos: pos.current, wide: v.rig.wide, night, had }, t)} /></div>
      <div className="tf-five" role="group" aria-label="Quale messaggio ascoltare">{PIECE_IDS.map((k, i) => <button key={k} className={`btn ${pick === i ? "on" : ""}`} aria-pressed={pick === i} style={{ borderColor: PIECES[k].color }} onClick={() => setPick(i)}><span>{PIECES[k].label}</span><small className="faint">{had.includes(i) ? "ce l'hai" : i + 1}</small></button>)}</div>
      <div className="nu-keys"><button className="btn" aria-label="Antenna a sinistra" {...hold(-1)}>◀</button><span className="sl-mid"><b>{n === 0 ? "Sta per arrivare…" : `Messaggio ${n} di ${STEPS}`}</b><small className="dim">{PIECES[PIECE_IDS[pick]!].note}</small></span><button className="btn" aria-label="Antenna a destra" {...hold(1)}>▶</button></div>
      <p className="dim">I messaggi si accavallano, e se ne ascolta uno alla volta. Due puliti dello stesso tipo riempiono la casella. Prima il codice: senza quello, nel quaderno non entra.</p>
      <span className="rg-pills"><button className={`btn small ${slow ? "on" : ""}`} aria-pressed={slow} onClick={() => setSlow(!slow)}>Con calma</button><button className="btn small" onClick={() => (sfx.traffic("tasto"), done(), go("schermo", hook.bid))}>Lascia perdere</button></span>
    </section>
  );
}
