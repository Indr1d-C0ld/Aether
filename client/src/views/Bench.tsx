// Cose rotte: il banco da riparatore. Il banco e i lavori aperti, chi aspetta, il mercatino, la mensola, gli attrezzi, il registro.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DUMP_DAY, FAULTS, FAMILIES, FAMILY_IDS, FAULT_IDS, GEAR, GEAR_IDS, GEMS, HAGGLE_DAY, JOBKIND, JOBS_MAX, JOINTS, JOINT_IDS, LEVEL_NAME, LEVELS, MODELS, NAMES, PARTS, PART_IDS, SETUP, SET_KEYS, SHELLS, TOOLS, TOOL_IDS, levelOf, modelById,
  type BenchReply, type BenchView, type Gear, type JobKind, type Tool,
} from "../../../shared/bench.ts";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { fmtCr, fmtDec } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { HUB_H, HUB_W, PIAZZA_H, QUEUE_H, drawHub, drawPiazza, drawQueue, hubSpots, queueSpots, stallSpots } from "../bench-room.ts";
import { net } from "../net.ts";
import { Dev, GEM_TONE, Item, Stars, Who, lookOf, nameOf, type Act, type BenchTab, type P } from "./BenchBits.tsx";
import { ShelfTab } from "./BenchShelf.tsx";
import { DoneCard, Work, type Done } from "./BenchWork.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { RAW } from "../i18n.ts";
import { Bar, FaceImg, fmtN, hhmm, Left, Live, Says, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<BenchTab, string> = { banco: "Banco", clienti: "Chi aspetta", mercatino: "Mercatino", mensola: "Mensola", attrezzi: "Attrezzi", registro: "Registro" };
let lastTab: BenchTab = "banco";
/** Da un'altra pagina: apre il banco sulla scheda giusta. */
const arrive = (tab: string) => { if (tab in TABS) (lastTab = tab as BenchTab); };
let lastUnit: string | null = null;

export function BenchPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("bench"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<BenchView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTabRaw] = useState<BenchTab>(lastTab);
  const [unit, setUnitRaw] = useState<string | null>(lastUnit);
  const [end, setEnd] = useState<Done | null>(null);
  const setUnit = useCallback((id: string | null) => ((lastUnit = id), setUnitRaw(id)), []);
  const go = useCallback((t: BenchTab) => (sfx.click(), (lastTab = t), setSays(null), setEnd(null), setUnit(null), setTabRaw(t)), [setUnit]);
  const load = useCallback(async () => {
    const r = await net.do("bench", { cmd: "view" }, true);
    if (r.ok) setV(r.data as BenchView);
  }, []);
  const where = `${ctx.state.me.travel?.to ?? ""}`;
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 45_000);
    return () => window.clearInterval(t);
  }, [load, where]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("bench", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as BenchReply;
    setV(d.view);
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: d.bad } : null);
    return d;
  }, []);
  // aprire o chiudere un apparecchio riporta in cima: sul telefono si era scesi parecchio
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current!.scrollIntoView({ block: "start" }); }, [unit, end]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const open = (id: string) => (sfx.bench("vite"), setSays(null), setEnd(null), setUnit(id));
  const p: P = { v, act, says: <Says s={says} />, ctx, open, go };
  const job = v.jobs.find((j) => j.unit.id === unit) ?? null;
  const u = job?.unit ?? v.shelf.find((x) => x.id === unit && !x.fixed) ?? null;
  const badge: Partial<Record<BenchTab, number>> = { banco: v.jobs.length || undefined, clienti: v.offers.length || undefined, mensola: v.shelf.filter((x) => !x.fixed).length || undefined };
  return (
    <div ref={top} className="panel trip rf ph bn">
      <div className="panel-head">
        <span className="trip-title"><b>{v.sign}</b><span className="faint">{v.rank}</span></span>
        <span className="faint trip-when"><span className="t-amber">{hhmm(v.home)}</span> · <span>{v.book.done - v.book.back === 1 ? "un apparecchio riparato" : `${fmtN(v.book.done - v.book.back)} apparecchi riparati`}</span></span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Riparazioni">
        {(Object.keys(TABS) as BenchTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}>
            <span>{TABS[t]}</span>
            {badge[t] ? <span className="chip violet">{badge[t]}</span> : null}
          </button>
        ))}
      </div>
      {end ? <div className="panel-body list trip-body rf-body"><DoneCard d={end} go={() => (sfx.click(), setEnd(null), setSays(null))} /></div>
        : u ? <Work key={u.id} {...p} u={u} job={job} back={() => (setUnit(null), setSays(null))} done={(d) => (setUnit(null), setSays(null), setEnd(d))} />
        : tab === "banco" ? <Hub {...p} />
        : tab === "clienti" ? <Clients {...p} />
        : tab === "mercatino" ? <Piazza {...p} />
        : tab === "mensola" ? <ShelfTab {...p} />
        : tab === "attrezzi" ? <Gears {...p} />
        : <Register {...p} />}
    </div>
  );
}

// ------------------------------------------------------------------ il banco
function Hub({ v, act, says, ctx, open, go }: P) {
  const w = v.week;
  const off = ctx.serverNow - Date.now();
  const at = w.rows.findIndex((r) => r.me);
  const rows = w.rows.slice(0, 5).map((r, i) => ({ r, i })).concat(at > 4 ? [{ r: w.rows[at]!, i: at }] : []);
  return (
    <div className="panel-body list trip-body rf-body">
      <Live
        w={HUB_W} h={HUB_H} label={`Il banco, con ${v.jobs.length} lavori aperti`} draw={(g, t) => drawHub(g, { ...v, hour: v.home }, t)}
        spots={hubSpots(v.jobs.map((j) => j.id)).map((s, i) => ({ ...s, label: `Apri: ${nameOf(v.jobs[i]!.unit.model)}`, onClick: () => open(v.jobs[i]!.unit.id) }))}
      />
      {says}
      {v.jobs.length ? (
        <div className="bn-jobs">
          {v.jobs.map((j) => (
            <button key={j.id} className="bn-job" onClick={() => open(j.unit.id)}>
              <Dev m={j.unit.model} look={lookOf(j.unit)} k={1} />
              <span>
                <b>{nameOf(j.unit.model)}</b>
                <small className="dim">{j.week ? "La sfida della settimana" : j.who.name ?? j.who.handle}</small>
                <small className={j.unit.min > j.unit.par ? "t-amber" : "faint"}>{j.unit.min ? `${j.unit.min} min su ${j.unit.par}` : "ancora da aprire"}</small>
              </span>
              <span className="bn-end">
                <span className="chip">{JOBKIND[j.kind].label}</span>
                {j.week ? null : <span className="t-amber">{fmtCr(j.pay)}</span>}
                <small className="faint"><Left at={j.due} off={off} /></small>
              </span>
            </button>
          ))}
        </div>
      ) : <p className="dim">Il banco è libero. <button className="ph-link" onClick={() => go("clienti")}>{v.offers.length === 1 ? "C'è una persona che aspetta" : `Ci sono ${v.offers.length} persone che aspettano`}</button></p>}
      <section>
        <span className="spread"><span className="label">La sfida della settimana</span><small className="faint">si chiude fra <Left at={w.ends} off={off} /></small></span>
        <div className="bn-week">
          <Dev m={w.model} k={2} />
          <div>
            <b>{w.title}</b>
            <p className="dim">{`${nameOf(w.model)}: stesso apparecchio e stessi ${w.faults} guasti per tutti. Ogni sbaglio costa minuti. Ai primi tre un premio.`}</p>
            {w.mine !== null ? <p className="t-green">{`Consegnato in ${w.mine} minuti: per ora posto ${at + 1} su ${w.rows.length}.`}</p> : w.busy ? <button className="btn" onClick={() => { const j = v.jobs.find((x) => x.week); if (j) open(j.unit.id); }}>È già sul banco: continua</button> : <button className="btn primary" onClick={async () => { const d = await act("week"); if (d?.unit) open(d.unit.id); }}>Prendi la scatola</button>}
            {w.last ? <small className="faint">{w.last.prize ? `La settimana scorsa: posto ${w.last.place} su ${w.last.of}, ${fmtCr(w.last.prize)} di premio.` : `La settimana scorsa: posto ${w.last.place} su ${w.last.of}.`}</small> : null}
          </div>
          <ol className="bn-rank">
            {rows.length ? rows.map(({ r, i }) => <li key={r.who} className={r.me ? "t-amber" : ""}><span className="faint">{i + 1}</span>{r.face ? <FaceImg face={r.face} /> : <span className="ph-ava" aria-hidden="true">{r.who.slice(0, 1).toUpperCase()}</span>}<b {...RAW}>{r.who}</b><span>{`${r.min} min`}</span></li>) : <li className="dim">Ancora nessuno.</li>}
          </ol>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ chi aspetta
function Clients({ v, act, says, open, go }: P) {
  const [sel, setSel] = useState<string | null>(null);
  const busy = v.jobs.filter((j) => !j.week).length;
  const rows = v.offers.map((o) => ({ id: o.id, model: o.model, face: o.who.face }));
  const take = async (id: string) => { const d = await act("take", { id }); if (d?.unit) open(d.unit.id); };
  const show = (id: string) => { sfx.click(); setSel(id); document.getElementById(`bn-${id}`)?.scrollIntoView({ block: "center", behavior: glide() }); };
  return (
    <div className="panel-body list trip-body rf-body">
      <Live
        w={480} h={QUEUE_H} label={v.offers.length ? `La fila: ${v.offers.length} persone con qualcosa di rotto` : "La bottega, senza nessuno in fila"} draw={(g, t) => drawQueue(g, { hour: v.home, w: v.w, sign: v.sign, rows }, sel, t)}
        spots={queueSpots(v.offers.map((o) => o.id)).map((s, i) => [s, v.offers[i]!] as const).map(([s, o]) => ({ ...s, label: `${o.who.name ?? o.who.handle}: ${nameOf(o.model)}`, onClick: () => show(o.id) }))}
      />
      {says}
      <span className="spread"><small className="faint">{`Sul banco: ${busy} su ${JOBS_MAX}`}</small><small className="faint">Domani arriva altra gente.</small></span>
      {v.offers.length ? null : <p className="dim">Oggi non c'è più nessuno. Intanto c'è sempre il <button className="ph-link" onClick={() => go("mercatino")}>mercatino</button>.</p>}
      <div className="bn-offers">
        {v.offers.map((o) => (
          <article key={o.id} id={`bn-${o.id}`} className={`bn-offer ${sel === o.id ? "on" : ""}`}>
            <Dev m={o.model} look={{ on: false }} k={2} />
            <div>
              <span className="spread"><Who c={o.who} /><span className="chip" title={JOBKIND[o.kind].note}>{JOBKIND[o.kind].label}</span></span>
              <p className="ph-text">{o.text}</p>
              <span className="ph-tags"><b>{nameOf(o.model)}</b><small className="dim">{o.symptom}</small></span>
              {o.wish ? <span className="ph-tags"><small className="faint">Lo vuole così:</small><span className="chip">{SHELLS[o.wish.shell]!.label}</span><span className="chip">{modelById.get(o.model)!.mods.find((x) => x.id === o.wish!.mod)?.label}</span></span> : null}
              <small className="faint">{JOBKIND[o.kind].note}</small>
              <span className="spread"><span className="t-amber">{fmtCr(o.pay)}</span><button className="btn primary" disabled={busy >= JOBS_MAX} onClick={() => void take(o.id)}>{busy >= JOBS_MAX ? "Banco pieno" : "Mettilo sul banco"}</button></span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ il mercatino
function Piazza({ v, act, says, open }: P) {
  const [sel, setSel] = useState<string | null>(v.stalls.find((s) => !s.sold)?.id ?? null);
  const s = v.stalls.find((x) => x.id === sel) ?? null;
  const rows = v.stalls.map((x) => ({ id: x.id, model: x.model, shell: x.shell, gem: x.gem, sold: x.sold }));
  const m = s ? modelById.get(s.model)! : null;
  return (
    <div className="panel-body list trip-body rf-body">
      <span className="spread ph-bar"><span><b>{v.city}</b> <span className="faint">{WEATHER[v.w as Weather]}</span> <span className="t-amber">{hhmm(v.hour)}</span></span><small className={v.market ? "t-green" : "faint"}>{v.market ? "Oggi è giorno di mercato: ci sono tutti." : "Oggi c'è solo chi c'è sempre. Il mercato grande gira: in un'altra città, forse, è oggi."}</small></span>
      <Live
        w={480} h={PIAZZA_H} label={`Il mercatino di ${v.city}`} className="bn-wide" draw={(g, t) => drawPiazza(g, { city: v.city, hour: v.hour, w: v.w, market: Boolean(v.market), rows }, sel, t)}
        spots={stallSpots(v.stalls.map((x) => x.id)).flatMap((q, i) => { const x = v.stalls[i]!; return x.sold ? [] : [{ ...q, label: `${nameOf(x.model)}, ${fmtCr(x.price)}`, onClick: () => (sfx.click(), setSel(x.id)) }]; })}
      />
      {says}
      {s && m && !s.sold ? (
        <div className="bn-custom bn-stall">
          <Dev m={s.model} look={{ shell: s.shell, gem: s.gem, on: false }} k={2} />
          <div>
            <span className="bn-name"><b>{m.name}</b> <small className="faint">{`${m.maker}, ${m.year}`}</small> {s.gem ? <span className={`chip ${GEM_TONE[s.gem]}`}>{GEMS[s.gem].label}</span> : null}</span>
            <p className="dim">{m.what}</p>
            <p className="ph-text">{s.clue}</p>
            <span className="rf-row">
              <button className="btn primary" onClick={async () => { const d = await act("buy", { id: s.id }); if (d) sfx.cash(), setSel(d.view.stalls.find((x) => !x.sold)?.id ?? null); }}>{`Prendilo per ${fmtCr(s.price)}`}</button>
              <button className="btn" disabled={s.haggled} onClick={async () => { const d = await act("haggle", { id: s.id }); if (d) d.bad ? sfx.bad() : sfx.ok(); }}>{s.haggled ? "Prezzo già discusso" : "Tratta sul prezzo"}</button>
            </span>
            <small className="faint">{`Si vende com'è, rotto. Si può trattare ${HAGGLE_DAY} volte al giorno.`}</small>
          </div>
        </div>
      ) : <p className="dim">Tocca qualcosa sulle bancarelle.</p>}
      <div className="trip-cols">
        <section>
          <span className="label">Chi cerca qualcosa</span>
          {v.seeks.length ? v.seeks.map((q) => (
            <div key={q.id} className="ph-letter bn-seek">
              <Dev m={q.model} k={1} />
              <div>
                <Who c={q.who} />
                <p>{q.text}</p>
                <span className="spread"><span className="t-amber">{fmtCr(q.pay)}</span><small className={q.have ? "t-green" : "faint"}>{q.have ? "Ce l'hai: è sulla mensola" : "ne serve uno riparato bene"}</small></span>
              </div>
            </div>
          )) : <p className="dim">Oggi nessuno cerca niente di preciso.</p>}
        </section>
        <section>
          <span className="label">La discarica</span>
          <p className="dim">Dietro la ferrovia arriva un camion al giorno. Si trovano pezzi buoni, e ogni tanto un apparecchio intero.</p>
          <button className="btn" disabled={v.dump.left < 1} onClick={async () => { const d = await act("dump"); if (d) sfx.bench("pezzo"), d.unit && window.setTimeout(() => sfx.bench("trovato"), 300); }}>{v.dump.left < 1 ? "Per oggi hai già frugato" : DUMP_DAY > 1 ? `Vai a frugare · ancora ${v.dump.left}` : "Vai a frugare"}</button>
          {v.shelf.some((x) => !x.fixed) ? (
            <>
              <span className="label">Da smontare o da salvare</span>
              {v.shelf.filter((x) => !x.fixed).slice(0, 6).map((x) => <div key={x.id} className="spread bn-scrap"><Dev m={x.model} look={lookOf(x)} k={1} /><b>{nameOf(x.model)}</b><span className="rf-row"><button className="btn small" onClick={() => open(x.id)}>Ripara</button><button className="btn small" onClick={async () => { if (await act("scrap", { unit: x.id })) sfx.bench("vite"); }}>Smonta</button></span></div>)}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ gli attrezzi, i ricambi, l'arredo
function Gears({ v, act, says }: P) {
  const buy = async (cmd: string, more: Record<string, unknown>) => { if (await act(cmd, more)) sfx.bench("pezzo"); };
  const row = (kind: "tool" | "gear", id: string, x: { label: string; note: string; cost: number }) => {
    const have = (kind === "tool" ? (v.tools as string[]) : (v.gear as string[])).includes(id);
    return <button key={id} className={`sito-item ${have ? "have on" : ""}`} disabled={have} onClick={() => void buy(kind, { id })}><Item id={`tool:${id}`} /><span className="rf-grow"><b>{x.label}</b><small className="dim">{x.note}</small></span><small className="t-amber">{have ? "ce l'hai" : fmtCr(x.cost)}</small></button>;
  };
  const total = Object.values(v.parts).reduce((s, n) => s + (n ?? 0), 0);
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section><span className="label">Strumenti per misurare</span><div className="bn-grid">{TOOL_IDS.map((k: Tool) => row("tool", k, TOOLS[k]))}</div></section>
      <section><span className="label">Per lavorare meglio</span><div className="bn-grid">{GEAR_IDS.map((k: Gear) => row("gear", k, GEAR[k]))}</div></section>
      <section>
        <span className="spread"><span className="label">I ricambi</span><small className="faint">{`${total} nei cassetti, posto per altri ${v.room}`}</small></span>
        <small className="faint">Comprati prima costano meno di quelli presi di corsa, a lavoro aperto.</small>
        <div className="bn-parts">
          {PART_IDS.map((k) => (
            <div key={k} className="bn-spare">
              <Item id={`part:${k}`} />
              <b>{PARTS[k].label}</b>
              <small className={v.parts[k] ? "t-green" : "faint"}>{v.parts[k] ? `ne hai ${v.parts[k]}` : "nessuno"}</small>
              <span className="rf-row"><button className="btn small" disabled={v.room < 1} aria-label={`Compra un pezzo: ${PARTS[k].label}, ${fmtCr(PARTS[k].cost)}`} onClick={() => void buy("part", { kind: k, n: 1 })}>{`+1 · ${fmtCr(PARTS[k].cost)}`}</button><button className="btn small" disabled={v.room < 5} aria-label={`Compra cinque pezzi: ${PARTS[k].label}, ${fmtCr(PARTS[k].cost * 5)}`} onClick={() => void buy("part", { kind: k, n: 5 })}>+5</button></span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <span className="label">Il tuo angolo</span>
        <label className="bn-sel"><span className="faint">Il nome sull'insegna</span><select value={v.sign} onChange={(e) => void act("sign", { name: e.target.value })}>{NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        {SET_KEYS.map((k) => (
          <div key={k} className="bn-set">
            <small className="faint">{SETUP[k].label}</small>
            <div className="bn-opts" role="group" aria-label={SETUP[k].label}>
              {Object.entries(SETUP[k].opts).map(([id, o]) => {
                const on = v.setup[k] === id;
                const have = !o.cost || v.owned.includes(`${k}.${id}`);
                return <button key={id} className={`bn-dev ${on ? "on" : ""}`} aria-pressed={on} onClick={() => !on && void buy("setup", { key: k, id })}>{id === "nessuno" ? <span className="bn-none" aria-hidden="true">—</span> : <Item id={`${k}:${id}`} />}<span>{o.label}</span><small className={on ? "t-amber" : have ? "faint" : "t-amber"}>{on ? "in uso" : have ? "ce l'hai" : fmtCr(o.cost)}</small></button>;
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ il registro
function Register({ v }: P) {
  const b = v.book;
  const five = b.stars[4];
  const all = b.stars.reduce((s, n) => s + n, 0);
  const avg = all ? b.stars.reduce((s, n, i) => s + n * (i + 1), 0) / all : 0;
  const stats: [string, string][] = [
    ["Riparati", fmtN(b.done - b.back)], ["Da cinque stelle", fmtN(five)], ["Media", all ? fmtDec(avg) : "—"], ["Tornati indietro", fmtN(b.back)], ["Ore di lavoro", fmtN(b.min / 60)], ["Guadagnato", fmtCr(b.earned)],
    ["Speso", fmtCr(b.spent)], ["Fatti gratis", fmtN(b.free)], ["Persone conosciute così", fmtN(b.met)], ["Pezzi buoni cambiati", fmtN(b.wrong)], ["Scosse prese", fmtN(b.shocks)], ["Fusibili saltati", fmtN(b.blown)],
    ["Viti avanzate", fmtN(b.screws)], ["Cose trovate dentro", fmtN(b.found)], ["Sguardi di troppo", fmtN(b.peeked)], ["Comprati in piazza", fmtN(b.bought)], ["Giri in discarica", fmtN(b.dumped)], ["Venduti", fmtN(b.sold)],
    ["Verniciati", fmtN(b.paint)], ["Modifiche montate", fmtN(b.mods)], ["Volte che li hai usati", fmtN(b.uses)], ["Sfide consegnate", fmtN(b.weeks)], ["Sfide vinte", fmtN(b.wins)],
  ];
  const top = Math.max(1, ...b.hours);
  const wk = Math.max(1, ...b.week.map((x) => x[1]));
  const seen = MODELS.filter((m) => b.models[m.id]).length;
  const parts = PART_IDS.filter((k) => b.parts[k]).sort((x, y) => b.parts[y]! - b.parts[x]!);
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="trip-cols">
        <section>
          <span className="spread"><span className="label">I numeri</span><small className="faint">{v.rank}</small></span>
          <dl className="rf-stats">{stats.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
          <span className="label">Settimana per settimana</span>
          {b.week.length ? <div className="ph-chart" role="img" aria-label="Gli apparecchi riparati nelle ultime settimane">{b.week.map(([w, n]) => <i key={w} title={fmtN(n)} style={{ height: `${Math.max(3, (n / wk) * 100)}%` }} />)}</div> : <p className="dim">Pagina bianca.</p>}
          <span className="label">A che ora ripari</span>
          <div className="ph-chart hours" role="img" aria-label="Le riparazioni ora per ora">{b.hours.map((n, h) => <i key={h} title={`${String(h).padStart(2, "0")}:00 · ${n}`} className={h < 5 || h > 19 ? "night" : h < 8 || h > 16 ? "gold" : ""} style={{ height: `${n ? Math.max(6, (n / top) * 100) : 2}%` }} />)}</div>
          <span className="spread ph-axis" aria-hidden="true"><small className="faint">00</small><small className="faint">06</small><small className="faint">12</small><small className="faint">18</small><small className="faint">23</small></span>
        </section>
        <div className="trip-side">
          <section><span className="label">Le stelle</span>{[5, 4, 3, 2, 1].map((n) => <Bar key={n} label={"★".repeat(n)} v={b.stars[n - 1]!} max={Math.max(...b.stars)} tone="amber" note={fmtN(b.stars[n - 1]!)} />)}</section>
          <section><span className="label">Le saldature</span>{JOINT_IDS.map((k) => <Bar key={k} label={JOINTS[k].label} v={b.joints[k]} max={Math.max(...JOINT_IDS.map((x) => b.joints[x]))} tone={k === "perfetta" ? "amber" : k === "buona" ? "green" : "red"} note={fmtN(b.joints[k])} />)}</section>
          <section><span className="label">I lavori</span>{(Object.keys(JOBKIND) as JobKind[]).map((k) => <Bar key={k} label={JOBKIND[k].label} v={b.kinds[k] ?? 0} max={Math.max(1, ...Object.values(b.kinds))} tone="cyan" note={fmtN(b.kinds[k] ?? 0)} />)}</section>
        </div>
      </div>
      <section>
        <span className="spread"><span className="label">Il campionario</span><small className="faint">{`${seen} su ${MODELS.length}`}</small></span>
        {FAMILY_IDS.map((f) => (
          <div key={f} className="bn-set">
            <small className="faint">{FAMILIES[f]}</small>
            <div className="bn-opts">
              {MODELS.filter((m) => m.fam === f).map((m) => {
                const n = b.models[m.id] ?? 0;
                const l = levelOf(v.know[m.id] ?? 0);
                const next = LEVELS[l];
                return (
                  <figure key={m.id} className={`bn-dev ${n ? "" : "none"}`}>
                    <Dev m={m.id} look={{ on: n > 0 }} />
                    <figcaption><b>{n ? m.name : "?"}</b><small className="faint">{n ? LEVEL_NAME[l] : m.year}</small>{n ? <small className="dim">{b.fast[m.id] ? `${n} · il più svelto ${b.fast[m.id]} min` : `${n}`}</small> : null}{n && next ? <i className="bn-xp" aria-hidden="true"><b style={{ width: `${Math.min(100, ((v.know[m.id] ?? 0) / next) * 100)}%` }} /></i> : null}</figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        ))}
        <small className="faint">Un apparecchio che si conosce bene si ripara più in fretta.</small>
      </section>
      <div className="trip-cols">
        <section>
          <span className="label">I guasti, e come si presentano</span>
          <dl className="bn-faults">{FAULT_IDS.map((k) => <div key={k}><dt>{FAULTS[k].label}</dt><dd><span className="dim">{FAULTS[k].note}</span><b className="t-amber">{fmtN(b.faults[k] ?? 0)}</b></dd></div>)}</dl>
          <span className="label">Gli strumenti</span>
          {TOOL_IDS.map((k) => <Bar key={k} label={TOOLS[k].label} v={b.tools[k] ?? 0} max={Math.max(1, ...Object.values(b.tools))} tone="cyan" note={fmtN(b.tools[k] ?? 0)} />)}
        </section>
        <section>
          <span className="label">I pezzi cambiati</span>
          {parts.length ? <span className="ph-tags">{parts.map((k) => <span key={k} className="chip">{PARTS[k].label} <span className="faint">{b.parts[k]}</span></span>)}</span> : <p className="dim">Nessuno ancora.</p>}
          <span className="label">Le ultime cose</span>
          {b.log.length ? <ul className="ph-log">{b.log.map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagina bianca.</p>}
          {five ? <span className="ph-tags"><small className="faint">Le migliori:</small><Stars n={5} /><span>{fmtN(five)}</span></span> : null}
        </section>
      </div>
    </div>
  );
}
