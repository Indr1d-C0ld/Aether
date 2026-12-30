// L'agenzia: l'ufficio con la targa sulla porta, i casi aperti, le pratiche del giorno, lo schedario, gli attrezzi, il registro.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CASES_MAX, CHORES, COFFEE_COST, COFFEE_H, DIMS, FATE_LABEL, FILE_DIMS, GEAR, GEAR_IDS, KINDS, KIND_IDS, MEANS, MOTIVES, NAMES, PRIZES, SETUP, SET_KEYS,
  type AgencyReply, type AgencyView, type ChoreView, type FileRow, type OfferView,
} from "../../../shared/agency.ts";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { fmtCr, fmtDec } from "../../../shared/rules.ts";
import { drawOffice, OFFICE_SPOTS, OFF_H, OFF_W, officeOf } from "../agency-office.ts";
import { drawGear } from "../agency-icons.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { ClueImg, FactChip, KindChip, Pips, StarRow, WhoIs, type Act, type AgTab, type P } from "./AgencyBits.tsx";
import { CaseTab, EndCard } from "./AgencyCase.tsx";
import { LineUp, StakeGame, TailGame, TorchGame } from "./AgencyPlay.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Bar, FaceImg, fmtN, hhmm, Left, Live, Says, Tiny, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<AgTab, string> = { ufficio: "Ufficio", casi: "Casi", pratiche: "Pratiche", schedario: "Schedario", attrezzi: "Attrezzi", registro: "Registro" };
let lastTab: AgTab = "ufficio";
let lastCase: string | null = null;
/** Da un'altra pagina: apre l'agenzia sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) ((lastTab = tab as AgTab), (lastCase = null)); };

export function AgencyPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("agency"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<AgencyView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTabRaw] = useState<AgTab>(lastTab);
  const [open, setOpenRaw] = useState<string | null>(lastCase);
  const openCase = useCallback((id: string | null) => ((lastCase = id), setSays(null), setOpenRaw(id), id && ((lastTab = "casi"), setTabRaw("casi"))), []);
  const go = useCallback((t: AgTab) => (sfx.click(), (lastTab = t), (lastCase = null), setSays(null), setOpenRaw(null), setTabRaw(t)), []);
  const load = useCallback(async () => {
    const r = await net.do("agency", { cmd: "view" }, true);
    if (r.ok) setV(r.data as AgencyView);
  }, []);
  const where = `${ctx.state.me.travel?.to ?? ""}`;
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 45_000);
    return () => window.clearInterval(t);
  }, [load, where]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("agency", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as AgencyReply;
    setV(d.view);
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: Boolean(d.bad) } : null);
    return d;
  }, []);
  const top = useRef<HTMLDivElement>(null);
  const ended = Boolean(v?.end);
  useEffect(() => { if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current!.scrollIntoView({ block: "start" }); }, [open, ended]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go, openCase };
  const c = v.cases.find((x) => x.id === open) ?? null;
  const badge: Partial<Record<AgTab, number>> = { ufficio: v.offers.length || undefined, casi: v.cases.length || undefined, pratiche: v.chores.filter((q) => !q.done).length || undefined };
  return (
    <div ref={top} className="panel trip rf ph bn ag">
      <div className="panel-head">
        <span className="trip-title"><b>{v.sign}</b><span className="faint">{v.rank}</span></span>
        <span className="trip-when ag-when"><span className="t-amber">{hhmm(v.townHour)}</span><Pips n={v.hours} max={v.hoursMax} tone="amber" label={v.hours === 1 ? "Resta un'ora di lavoro, oggi" : `Restano ${v.hours} ore di lavoro, oggi`} /><small className="faint">{`${v.hours} h`}</small></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Agenzia">
        {(Object.keys(TABS) as AgTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}>
            <span>{TABS[t]}</span>
            {badge[t] ? <span className="chip violet">{badge[t]}</span> : null}
          </button>
        ))}
      </div>
      {v.end ? <div className="panel-body list trip-body rf-body">{p.says}<EndCard key={v.end.id} e={v.end} act={act} /></div>
        : c ? <CaseTab key={c.id} {...p} c={c} back={() => (sfx.click(), openCase(null))} />
        : tab === "ufficio" ? <Office {...p} />
        : tab === "casi" ? <Cases {...p} />
        : tab === "pratiche" ? <Chores {...p} />
        : tab === "schedario" ? <Files {...p} />
        : tab === "attrezzi" ? <Tools {...p} />
        : <Register {...p} />}
    </div>
  );
}

// ------------------------------------------------------------------ l'ufficio
type Spot = keyof typeof OFFICE_SPOTS;
function Office(p: P) {
  const { v, act, says, ctx, go, openCase } = p;
  const [sel, setSel] = useState<string | null>(null);
  const list = useRef<HTMLElement>(null);
  const look = officeOf(v);
  const say: Record<Spot, [string, () => void]> = {
    porta: ["La porta: chi ha suonato", () => list.current?.scrollIntoView({ block: "start", behavior: glide() })],
    sedia: ["La sedia dei clienti", () => (v.offers[0] ? (setSel(v.offers[0].id), list.current?.scrollIntoView({ block: "start", behavior: glide() })) : undefined)],
    telefono: ["Il telefono: le pratiche del giorno", () => go("pratiche")],
    sughero: ["Il pannello di sughero: i casi", () => (v.cases.length === 1 ? (sfx.click(), openCase(v.cases[0]!.id)) : go("casi"))],
    schedario: ["Lo schedario", () => go("schedario")],
    attacca: ["L'attaccapanni: gli attrezzi", () => go("attrezzi")],
    registro: ["Il registro", () => go("registro")],
  };
  const w = v.week;
  const off = ctx.serverNow - Date.now();
  const cold = v.cases.find((c) => c.cold);
  const place = w.board.findIndex((r) => r.me) + 1;
  return (
    <div className="panel-body list trip-body rf-body">
      <Live
        w={OFF_W} h={OFF_H} label={`L'ufficio. Persone in attesa: ${v.offers.length}. Casi aperti: ${v.cases.length}`} draw={(g, t) => drawOffice(g, look, t)} focus={240}
        spots={(Object.keys(OFFICE_SPOTS) as Spot[]).map((k) => ({ ...OFFICE_SPOTS[k], id: k, label: say[k][0], onClick: say[k][1] }))}
      />
      <div className="spread ph-bar">
        <span className="rf-row"><span>{v.aboard ? "In viaggio" : v.city}</span><small className="faint">{v.aboard ? "le indagini aspettano l'arrivo" : WEATHER[v.sky as Weather]}</small></span>
        <button className="btn small" disabled={v.coffee || ctx.state.me.credits < COFFEE_COST} onClick={() => void act("coffee").then((r) => r && sfx.agency("caffe"))}><span>Un caffè forte</span><small>{v.coffee ? "già preso, per oggi" : `${COFFEE_H} h in più · ${fmtCr(COFFEE_COST)}`}</small></button>
      </div>
      {says}
      <section ref={list}>
        <span className="spread"><span className="label">Chi ha suonato</span><small className="faint">{`casi aperti: ${v.cases.filter((c) => !c.cold).length} su ${CASES_MAX}`}</small></span>
        {v.offers.length ? <div className="ag-offers">{v.offers.map((o) => <Offer key={o.id} o={o} on={sel === o.id} full={v.cases.filter((c) => !c.cold).length >= CASES_MAX} toggle={() => (sfx.agency("tic"), setSel(sel === o.id ? null : o.id))} take={() => void act("take", { id: o.id }).then((r) => { if (r) sfx.agency("porta"), openCase(r.view.cases[r.view.cases.length - 1]!.id); })} />)}</div>
          : <p className="dim">Oggi alla porta non c'è più nessuno. Domani qualcuno sale le scale.</p>}
      </section>
      <section>
        <span className="spread"><span className="label">Il caso freddo della settimana</span><small className="faint">si chiude fra <Left at={w.until} off={off} /></small></span>
        <div className="ag-cold">
          <ClueImg id="foglio" k={3} />
          <div>
            <p className="dim">{`Lo stesso fascicolo per tutte le agenzie, con le carte già dentro. Si firma una volta sola, e ogni filo sbagliato toglie punti. Ai primi tre: ${PRIZES.map((x) => fmtCr(x)).join(", ")}.`}</p>
            {w.done !== null ? <p className="t-green">{place ? `Firmato: ${w.done} punti, per ora posto ${place} su ${w.board.length}.` : `Firmato: ${w.done} punti.`}</p> : cold ? <button className="btn primary" onClick={() => (sfx.click(), openCase(cold.id))}>Riapri il fascicolo</button> : <button className="btn primary" onClick={() => void act("cold").then((r) => { const x = r?.view.cases.find((q) => q.cold); if (x) sfx.agency("nota"), openCase(x.id); })}>Prendi il fascicolo</button>}
            {w.last ? <small className="faint">{w.last.cr ? `La settimana scorsa: posto ${w.last.place}, ${fmtCr(w.last.cr)} di premio.` : `La settimana scorsa: posto ${w.last.place}.`}</small> : null}
          </div>
          <ol className="bn-rank ag-rank">{w.board.length ? w.board.slice(0, 5).map((r, i) => <li key={`${r.name}${i}`} className={r.me ? "t-amber" : ""}><span className="faint">{i + 1}</span><b>{r.name}</b><span>{r.score}</span></li>) : <li className="dim">Nessuno ha ancora firmato.</li>}</ol>
        </div>
      </section>
    </div>
  );
}
function Offer({ o, on, full, toggle, take }: { o: OfferView; on: boolean; full: boolean; toggle: () => void; take: () => void }) {
  return (
    <article className={`ag-offer ${on ? "on" : ""}`}>
      <button className="ag-offhead" aria-expanded={on} onClick={toggle}>
        <FaceImg face={o.client.face} />
        <span><b>{o.title}</b><small className="dim">{`${o.client.name ?? o.client.handle}, ${o.client.trade}`}</small><KindChip k={o.kind} level={o.level} /></span>
        <span className="bn-end"><span className="t-amber">{fmtCr(o.pay)}</span><small className="faint">{`${o.days} giorni`}</small><small className={o.far ? "t-amber" : "faint"}>{o.city}</small></span>
      </button>
      {on ? <div className="ag-offbody"><p>{o.text}</p>{o.far ? <small className="t-amber">È in un'altra città: per lavorarci bisogna andarci, o pagare chi sta sul posto.</small> : null}<span className="rf-row"><button className="btn primary" disabled={full} onClick={take}><span>Prendi il caso</span>{full ? <small>prima chiudine uno</small> : null}</button></span></div> : null}
    </article>
  );
}

// ------------------------------------------------------------------ i casi
function Cases({ v, says, ctx, openCase, go }: P) {
  const off = ctx.serverNow - Date.now();
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      {v.cases.length ? (
        <div className="bn-jobs">
          {v.cases.map((c) => {
            const cells = c.suspects.length * c.cols.length;
            const done = c.suspects.reduce((n, s) => n + Object.keys(c.marks[s.id] ?? {}).length, 0);
            return (
              <button key={c.id} className="bn-job ag-casebtn" onClick={() => (sfx.click(), openCase(c.id))}>
                <span className="ag-mini">{c.suspects.map((s) => <span key={s.id} className={c.crossed.includes(s.id) ? "out" : ""}><FaceImg face={s.face} /></span>)}</span>
                <span className="bn-end"><KindChip k={c.kind} level={c.level} /><small className="faint">{c.cold ? "caso freddo" : c.city}</small><small className="faint"><Left at={c.due} off={off} /></small></span>
                <span className="wide"><b>{c.title}</b><Bar label="Taccuino" v={done} max={cells} tone={c.ripe ? "green" : "cyan"} note={`${done} su ${cells}`} /></span>
              </button>
            );
          })}
        </div>
      ) : <p className="dim">Il pannello è vuoto, e le puntine aspettano. <button className="ph-link" onClick={() => go("ufficio")}>Senti chi ha suonato</button></p>}
      {v.past.length ? (
        <section>
          <span className="label">L'archivio</span>
          <ul className="ag-past">{v.past.map((r) => <li key={r.id} className={r.ok ? "" : "ko"}><span><b>{r.title}</b><small className="faint">{`${KINDS[r.kind].label}, ${r.city}`}</small></span><span><small className="dim">{r.who ? <><span>{r.who}</span>, <span>{MEANS[r.how]}</span>, <span>{MOTIVES[r.why]}</span></> : "Scaduto senza una firma."}</small>{r.fate ? <small className="t-cyan">{FATE_LABEL[r.fate] ?? r.fate}</small> : null}</span><span className="bn-end"><StarRow n={r.stars} /><small className="faint">{r.days <= 1 ? "in un giorno" : `in ${r.days} giorni`}</small></span></li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ le pratiche del giorno
const CHORE_ART: Record<ChoreView["kind"], string> = { segui: "orma", finestra: "prova", torcia: "vetrina", volto: "alibi" };
function Chores({ v, act, says }: P) {
  const live = v.chores.find((q) => q.live);
  const end = (id: string, more: Record<string, unknown>) => act("choreEnd", { id, ...more });
  if (live?.live) {
    const l = live.live;
    const name = "la persona della foto";
    return (
      <div className="panel-body list trip-body rf-body">
        <div className="ag-head"><span className="ag-title"><b>{CHORES[live.kind].label}</b></span><span className="t-amber">{fmtCr(live.pay)}</span></div>
        <p>{live.text}</p>
        {l.k === "segui" ? <TailGame key={live.id} spec={l.spec} street={l.street} face={l.face} name={name} trench={v.gear.includes("trench")} onEnd={(inputs) => void end(live.id, { inputs })} />
          : l.k === "finestra" ? <StakeGame key={live.id} spec={l.spec} street={l.street} face={l.face} name={name} onEnd={(shots) => void end(live.id, { shots })} />
          : l.k === "torcia" ? <TorchGame key={live.id} scene={l.scene} what={l.what} onSpot={async (i) => { const r = await end(live.id, { spot: i }); return r ? !r.bad && !r.view.chores.find((q) => q.id === live.id)?.live : null; }} onEnd={() => void end(live.id, { spot: -1 })} />
          : <LineUp key={live.id} traits={l.traits} faces={l.faces} onPick={(pid) => void end(live.id, { pid })} />}
        {says}
      </div>
    );
  }
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <p className="dim">Cose piccole, da chiudere in giornata. Ogni giorno ne arrivano tre.</p>
      <div className="ag-chores">
        {v.chores.map((q) => (
          <article key={q.id} className={q.done ? `done ${q.done}` : ""}>
            <ClueImg id={CHORE_ART[q.kind]} k={2} />
            <div><span className="ag-title"><b>{CHORES[q.kind].label}</b><small className="faint">{CHORES[q.kind].note}</small></span><p>{q.text}</p><WhoIs p={q.client} /></div>
            <span className="bn-end"><span className="t-amber">{fmtCr(q.pay)}</span>{q.done ? <span className={q.done === "bene" ? "t-green" : "t-red"}>{q.done === "bene" ? "Fatta" : "Andata male"}</span> : <button className="btn primary" disabled={Boolean(q.why)} onClick={() => (sfx.click(), void act("chore", { id: q.id }))}><span>Comincia</span><small>{q.why ?? (CHORES[q.kind].h ? `${CHORES[q.kind].h} h` : "si fa dalla scrivania")}</small></button>}</span>
          </article>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ lo schedario
function Files({ v, act, says }: P) {
  const [rows, setRows] = useState<FileRow[] | null>(null);
  const [find, setFind] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const n = `${v.file}:${v.red.n}:${v.hours}`;
  useEffect(() => { void net.do("agency", { cmd: "file" }, true).then((r) => r.ok && setRows(r.data as FileRow[])); }, [n]);
  const want = find.trim().toLowerCase();
  const list = (rows ?? []).filter((r) => !want || `${r.name ?? ""} ${r.handle} ${r.trade} ${r.city} ${r.region} ${r.facts.map((f) => DIMS[f.dim].vals[f.val] ?? "").join(" ")}`.toLowerCase().includes(want)).sort((x, y) => y.facts.length - x.facts.length || x.handle.localeCompare(y.handle));
  const r = (rows ?? []).find((x) => x.id === sel) ?? null;
  const red = v.red;
  const off = 0;
  const started = red.frags.length > 0;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section className="ag-red">
        <span className="spread"><span className="label">Il filo rosso</span><small className="faint">{red.found === 1 ? "un nome trovato" : `${red.found} nomi trovati`}</small></span>
        <p className="dim">{started ? "Qualcuno ti manda clienti e non si firma. Dietro ogni biglietto c'è una riga su chi li scrive: il nome è già nel tuo schedario." : "Alcuni clienti arrivano con un biglietto senza firma. Quando ne troverai uno, finirà qui."}</p>
        {started ? <ol className="ag-notes">{red.frags.map((f, i) => <li key={i}>{f.dim && f.val ? <ClueImg id={`${f.dim}:${f.val}`} k={1} /> : null}<span>{f.text}</span></li>)}</ol> : null}
        {started ? <span className="rf-row">{red.wait ? <small className="t-amber">Per oggi hai già fatto un nome. Si riprova fra <Left at={red.wait} off={off} /></small> : red.frags.length < 3 ? <small className="faint">Servono almeno tre biglietti per fare un nome.</small> : r ? (sure ? <><button className="btn danger" onClick={() => (setSure(false), void act("name", { pid: r.id }).then((d) => d && sfx.agency(d.bad ? "strappo" : "chiuso")))}>{`Scrivi: ${r.name ?? r.handle}`}</button><button className="btn" onClick={() => setSure(false)}>Aspetta</button></> : <button className="btn primary" onClick={() => setSure(true)}>{`È ${r.name ?? r.handle}?`}</button>) : <small className="faint">Scegli una scheda qui sotto per fare un nome.</small>}</span> : null}
      </section>
      <div className="spread ph-bar"><span className="label">Le schede</span><input type="search" value={find} placeholder="Cerca: un nome, un mestiere, un'abitudine" aria-label="Cerca nello schedario" onChange={(e) => setFind(e.target.value)} /><small className="faint">{v.file === 1 ? "una persona" : `${v.file} persone`}</small></div>
      {r ? (
        <div className="ag-sheet">
          <WhoIs p={r} big note={<small className="faint">{`${r.age} anni, ${r.region}`}</small>} />
          <div className="ag-facts">{r.facts.map((f) => <FactChip key={f.dim} f={f} />)}</div>
          <span className="rf-row"><button className="btn" disabled={v.hours < 1 || r.facts.length >= FILE_DIMS.length} onClick={() => void act("study", { pid: r.id })}><span>Osserva ancora</span><small>1 h</small></button><button className="btn" onClick={() => setSel(null)}>Riponi</button></span>
        </div>
      ) : null}
      {rows === null ? <p className="dim">Un attimo…</p> : list.length ? <div className="ag-cards">{list.slice(0, 120).map((x) => <button key={x.id} className={sel === x.id ? "on" : ""} aria-pressed={sel === x.id} onClick={() => (sfx.agency("nota"), setSure(false), setSel(sel === x.id ? null : x.id))}><FaceImg face={x.face} /><span><b>{x.name ?? x.handle}</b><small className="dim">{x.trade}</small><Pips n={x.facts.length} max={FILE_DIMS.length} tone="cyan" label={`${x.facts.length} segni su ${FILE_DIMS.length}`} /></span></button>)}</div> : <p className="dim">{rows.length ? "Nessuna scheda con queste parole." : "I cassetti sono vuoti. Ogni volta che scopri qualcosa di qualcuno, qui nasce una scheda."}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ gli attrezzi e l'arredo
function Tools({ v, act, says, ctx }: P) {
  const cr = ctx.state.me.credits;
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={OFF_W} h={OFF_H} label="L'ufficio, com'è adesso" draw={(g, t) => drawOffice(g, officeOf(v), t)} focus={240} />
      {says}
      <section>
        <span className="spread"><span className="label">Gli attrezzi</span><small className="faint">{`${v.gear.length} su ${GEAR_IDS.length}`}</small></span>
        <div className="ag-gear">
          {GEAR_IDS.map((k) => { const mine = v.gear.includes(k); return <article key={k} className={mine ? "mine" : ""}><Tiny w={30} h={24} k={2} paint={drawGear} id={k} /><span><b>{GEAR[k].label}</b><small className="dim">{GEAR[k].note}</small></span>{mine ? <small className="t-green">tuo</small> : <button className="btn small" disabled={cr < GEAR[k].cost} onClick={() => void act("gear", { id: k }).then((r) => r && sfx.cash())}>{fmtCr(GEAR[k].cost)}</button>}</article>; })}
        </div>
      </section>
      <section>
        <span className="label">La targa sulla porta</span>
        <span className="rf-row">{NAMES.map((n) => <button key={n} className={`btn small ${v.sign === n ? "on" : ""}`} aria-pressed={v.sign === n} onClick={() => (sfx.agency("tic"), void act("sign", { name: n }))}>{n}</button>)}</span>
      </section>
      {SET_KEYS.map((k) => (
        <section key={k}>
          <span className="label">{SETUP[k].label}</span>
          <span className="rf-row">{Object.entries(SETUP[k].opts).map(([id, o]) => { const mine = !o.cost || v.owned.includes(`${k}.${id}`); return <button key={id} className={`btn small ${v.setup[k] === id ? "on" : ""}`} aria-pressed={v.setup[k] === id} disabled={!mine && cr < o.cost} onClick={() => (sfx.agency("tic"), void act("setup", { key: k, id }))}><span className="cap">{o.label}</span>{mine ? null : <small className="t-amber">{fmtCr(o.cost)}</small>}</button>; })}</span>
        </section>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ il registro
function Register({ v, says }: P) {
  const b = v.book;
  const shut = b.solved + b.wrong + b.late;
  const stats: [string, string][] = [
    ["Casi presi", fmtN(b.took)], ["Risolti", fmtN(b.solved)], ["Nomi sbagliati", fmtN(b.wrong)], ["Scaduti", fmtN(b.late)], ["Da cinque stelle", fmtN(b.five)], ["Media", b.solved ? fmtDec(b.stars / b.solved) : "—"], ["In fila, adesso", fmtN(b.streak)], ["In fila, al massimo", fmtN(b.peak)],
    ["Guadagnato", fmtCr(b.earned)], ["Speso", fmtCr(b.spent)], ["Ore di lavoro", fmtN(b.hours)], ["Città", fmtN(b.cities.length)], ["Piste chiuse", fmtN(b.leads)], ["Pratiche chiuse", fmtN(b.chores)], ["Persone tornate a casa", fmtN(b.freed)], ["Casi freddi firmati", fmtN(b.colds)], ["Miglior punteggio a freddo", b.best === null ? "—" : fmtN(b.best)],
  ];
  const road: [string, string][] = [
    ["Pedinamenti", fmtN(b.tails)], ["Senza un sospetto", fmtN(b.clean)], ["Volte che ti hanno visto", fmtN(b.seen)], ["Persone perse di vista", fmtN(b.lost)], ["Strada fatta dietro a qualcuno", `${fmtN(b.px / 8)} m`], ["Cose annotate", fmtN(b.notes)], ["Appostamenti", fmtN(b.stakes)], ["Scatti", fmtN(b.shots)], ["Scatti buoni", fmtN(b.good)],
    ["Stanze al buio", fmtN(b.scenes)], ["Tracce raccolte", fmtN(b.traces)], ["Domande fatte", fmtN(b.talks)], ["Risposte vere", fmtN(b.opened)], ["Porte in faccia", fmtN(b.shut)], ["Portinerie ascoltate", fmtN(b.neigh)], ["Fascicoli sfogliati", fmtN(b.papers)],
  ];
  const kinds = KIND_IDS.filter((k) => b.kinds[k]).sort((x, y) => b.kinds[y]! - b.kinds[x]!);
  const fates = Object.entries(b.fates).sort((x, y) => y[1] - x[1]);
  const at = v.rivals.findIndex((r) => r.me);
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <div className="trip-cols">
        <section>
          <span className="spread"><span className="label">I casi</span><small className="faint">{shut ? `${Math.round((b.solved / shut) * 100)}% risolti` : "ancora nessuno"}</small></span>
          <dl className="rf-stats">{stats.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
          <span className="label">Per strada</span>
          <dl className="rf-stats">{road.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
          <span className="label">Il sughero</span>
          <dl className="rf-stats">{([["Fili tesi", b.threads], ["Fili sbagliati", b.wrongs], ["Alibi che reggono", b.alibis], ["Bugie scoperte", b.lies]] as [string, number][]).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{fmtN(x)}</dd></div>)}</dl>
        </section>
        <div className="trip-side">
          <section><span className="spread"><span className="label">Le agenzie</span><small className="faint">{`posto ${at + 1} su ${v.rivals.length}`}</small></span><ol className="bn-rank ag-rank">{v.rivals.map((r, i) => <li key={r.name} className={r.me ? "t-amber" : ""}><span className="faint">{i + 1}</span><b>{r.name}</b><span>{`${fmtN(r.stars)} ★`}</span></li>)}</ol></section>
          <section><span className="label">Che faccende</span>{kinds.length ? kinds.map((k) => <Bar key={k} label={KINDS[k].label} v={b.kinds[k]!} max={b.kinds[kinds[0]!]!} tone="cyan" note={fmtN(b.kinds[k]!)} />) : <p className="dim">Il primo caso risolto comincia questa pagina.</p>}</section>
          {fates.length ? <section><span className="label">Com'è finita</span>{fates.map(([k, n]) => <Bar key={k} label={FATE_LABEL[k] ?? k} v={n} max={fates[0]![1]} tone="violet" note={fmtN(n)} />)}</section> : null}
          <section><span className="label">Il diario</span>{b.log.length ? <ul className="ag-log">{b.log.slice(0, 24).map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagine bianche.</p>}</section>
        </div>
      </div>
    </div>
  );
}
