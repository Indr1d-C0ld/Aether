// Dentro i sistemi: la stanza del mestiere (scena animata, giornata, quadro con la riga che non torna, leve), il lettore
// dei documenti, e l'elenco dei sistemi che oggi non sono come al solito.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { FileView, NodeView, OpView } from "../../../shared/types.ts";
import { ODD_WAYS, type DayRow, type DayView, type DocView, type LeverView, type PlaceView } from "../../../shared/places.ts";
import { CLEARANCE } from "../../../shared/zones.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { net } from "../net.ts";
import { sfx } from "../audio.ts";
import { PLACE_H, drawPlace } from "../place-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { openPerson } from "../doors.ts";
import { dialogRef } from "../hooks.ts";

const hh = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;

/** La scena, a quindici immagini al secondo; ferma per chi preferisce meno movimento, o quando non si vede. */
function PlaceScene({ v }: { v: PlaceView }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(v);
  live.current = v;
  const [box, setBox] = useState({ w: 0, k: 2 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const k = w < 1500 ? 2 : 3;
      setBox({ w: Math.ceil(w / k), k });
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.w) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let seen = true;
    const io = new IntersectionObserver((e) => (seen = e.at(-1)!.isIntersecting));
    io.observe(canvas.current!);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!seen || t - last < 66) return;
      last = t;
      drawPlace(g, box.w, live.current, still ? 4000 : Date.now() % 1e8);
    };
    raf = requestAnimationFrame(loop);
    return () => (cancelAnimationFrame(raf), io.disconnect());
  }, [box]);
  return (
    <div className="place-scene" ref={wrap}>
      <canvas ref={canvas} width={box.w || 1} height={PLACE_H} style={{ width: box.w * box.k, height: PLACE_H * box.k }} role="img" aria-label={v.name} />
    </div>
  );
}

/** Una giornata particolare: cosa succede, da quando a quando, e se ti conviene. */
function Day({ d }: { d: DayView }) {
  return (
    <div className={`day-card ${d.good ? "good" : "bad"} ${d.now ? "on" : ""}`}>
      <span className="day-mark">{d.good ? "▲" : "▼"}</span>
      <span>
        <b>{d.label}</b>{" "}
        {d.id === "fatto" ? null : <span className="faint">{d.now ? `fino alle ${hh(d.to)}, ora loro` : `dalle ${hh(d.from)} alle ${hh(d.to)}, ora loro`}</span>}
        <span className="dim cap">{d.text}</span>
      </span>
    </div>
  );
}

export function PlacePanel({ op, ctx }: { op: OpView; ctx: DeckCtx }) {
  const [v, setV] = useState<PlaceView | null>(null);
  const [lever, setLever] = useState<string | null>(null);
  const [say, setSay] = useState<{ text: string; tone: string; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await net.do("place", { cmd: "view" }, true);
    if (r.ok) setV(r.data as PlaceView);
  }, []);
  useEffect(() => {
    if (!op.dept) return setV(null);
    void load();
    const t = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(t);
  }, [op.id, op.dept, op.clearance, op.access, load]);
  useEffect(() => (setSay(null), setLever(null)), [op.id]);
  if (!op.dept || !v || v.dept !== op.dept) return null;
  const go = async (p: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true);
    sfx.click();
    const r = await net.do("place", p, true);
    setBusy(false);
    if (!r.ok) return sfx.bad(), setSay({ text: r.error ?? "non è andata", tone: "t-red", n: Date.now() });
    const d = r.data as { place: PlaceView; good?: boolean };
    setV(d.place);
    setLever(null);
    if (d.good !== undefined) (d.good ? sfx.ok : sfx.bad)();
    if (r.note) setSay({ text: r.note, tone: d.good === false ? "t-red" : "t-green", n: Date.now() });
  };
  const cr = ctx.state.me.credits;
  return (
    <div className="panel place" style={{ gridColumn: "1 / -1" }}>
      <div className="panel-head">
        <span className="label">{v.name}</span>
        <span className={v.lit ? "t-green" : "faint"}>{v.lit ? "c'è gente" : "non c'è nessuno"}</span>
      </div>
      <PlaceScene v={v} />
      <div className="panel-body list">
        <p className="dim" style={{ margin: 0 }}>
          {v.blurb}
        </p>
        {v.day.filter((d) => d.now).map((d) => <Day key={d.id + d.label} d={d} />)}
        {say ? (
          <p key={say.n} className={`who-says cap ${say.tone}`}>
            {say.text}
          </p>
        ) : null}
        <Board v={v} go={go} busy={busy} faction={ctx.state.me.faction} level={op.clearance} />
        <div>
          <span className="label">Le leve di questo posto</span>
          <div className="levers">
            {v.levers.map((l) => (
              <Lever key={l.id} l={l} open={lever === l.id} toggle={() => setLever(lever === l.id ? null : l.id)} go={go} busy={busy} poor={l.cost > cr} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Board({ v, go, busy, faction, level }: { v: PlaceView; go: (p: Record<string, unknown>) => void; busy: boolean; faction: "red" | "blue"; level: number }) {
  const [pick, setPick] = useState(false);
  const o = v.odd;
  if (!v.open)
    return (
      <p className="t-amber" style={{ margin: 0 }}>
        Il quadro di oggi si vede solo da dentro: serve il livello <b>{CLEARANCE[v.need]}</b>
        {level ? "." : ". Trova le credenziali, o forza il login."}
      </p>
    );
  const picking = pick && o?.state === "open";
  return (
    <div>
      <div className="spread">
        <span className="label">Il quadro di oggi</span>
        {o?.state === "open" ? (
          <button className={`btn small ${picking ? "" : "primary"}`} onClick={() => setPick(!picking)}>
            {picking ? "Lascia stare" : "Qualcosa non torna…"}
          </button>
        ) : null}
      </div>
      {picking ? (
        <p className="t-amber" style={{ margin: "6px 0 0" }}>
          Una di queste righe mente. Quale? Hai un tentativo solo, fino a domani.
        </p>
      ) : null}
      <div className={`board-rows ${picking ? "picking" : ""}`}>
        {v.rows.map((r) => {
          const mark = o?.row === r.i ? (o.state === "missed" ? "late" : "right") : "";
          return picking ? (
            <button key={r.i} className="board-row" disabled={busy} onClick={() => (setPick(false), go({ cmd: "odd", row: r.i }))}>
              {r.text}
            </button>
          ) : (
            <div key={r.i} className={`board-row ${mark}`}>
              <span>{r.text}</span>
              {r.pid ? (
                <button className="linklike" onClick={() => openPerson(r.pid!)}>
                  chi è?
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      {o?.state === "found" ? (
        <div className="who-plan odd">
          <span className="cap">{o.why}</span>
          <span className="dim">Ora lo sai solo tu. Che cosa ne fai?</span>
          <div className="row">
            {ODD_WAYS[faction].map((w) => (
              <button key={w.id} className="btn" disabled={busy} onClick={() => go({ cmd: "way", way: w.id })}>
                <span>{w.label}</span>
                <span className="btn-sub">{w.id === "taci" ? w.what : `${fmtCr(o.prize)} · ${w.what}`}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {o?.state === "missed" ? (
        <p className="dim" style={{ margin: "6px 0 0" }}>
          <span>Era quella in ambra:</span> <span>{o.why}</span>. <span>Domani il quadro cambia.</span>
        </p>
      ) : null}
      {o?.state === "done" ? <p className="dim cap" style={{ margin: "6px 0 0" }}>{o.why}</p> : null}
    </div>
  );
}

function Lever({ l, open, toggle, go, busy, poor }: { l: LeverView; open: boolean; toggle: () => void; go: (p: Record<string, unknown>) => void; busy: boolean; poor: boolean }) {
  const why = l.blocked ?? (poor ? "non hai abbastanza crediti" : null);
  return (
    <div className={`lever ${open ? "open" : ""} ${why ? "off" : ""}`}>
      <div className="spread">
        <b>{l.name}</b>
        {l.cost ? <span className="t-amber">{fmtCr(l.cost)}</span> : null}
      </div>
      <span className="dim">{l.desc}</span>
      {why ? (
        <span className="faint">{why}</span>
      ) : (
        <button className={`btn small ${open ? "" : "primary"}`} disabled={busy} onClick={() => (l.pick ? toggle() : go({ cmd: "pull", id: l.id }))}>
          {l.pick ? (open ? "Lascia stare" : l.pick === "dove" ? "Scegli dove" : l.pick === "scelta" ? "Scegli" : "Scegli chi") : "Fallo"}
        </button>
      )}
      {open && !why ? (
        <div className="lever-opts">
          {l.opts.map((o) => (
            <button key={o.id} disabled={busy} onClick={() => go({ cmd: "pull", id: l.id, arg: o.id })}>
              <b>{o.label}</b> {o.sub ? <span className="faint">{o.sub}</span> : null}
            </button>
          ))}
          {l.opts.length ? null : <span className="faint">In questo momento non c'è nessuno a cui farlo.</span>}
        </div>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ i documenti
export function ReadButton({ f, inside }: { f: FileView; inside: boolean }) {
  const [doc, setDoc] = useState<DocView | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const act = async (cmd: "read" | "find") => {
    sfx.click();
    const r = await net.do("place", { cmd, fileId: f.id }, cmd === "find");
    if (r.ok) setDoc(r.data as DocView), setNote(r.note ?? null);
    else if (cmd === "find") setNote(r.error ?? null);
  };
  const close = useCallback(() => (setDoc(null), setNote(null)), []);
  useEffect(() => {
    if (!doc) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [doc, close]);
  if (!inside) return null;
  return (
    <>
      <button className="btn small primary" onClick={() => void act("read")}>
        Leggi
      </button>
      {/* fuori dal pannello, che ha gli angoli tagliati e la taglierebbe */}
      {doc ? createPortal(
        <div className="who-back" onClick={(e) => e.target === e.currentTarget && close()}>
          <div ref={dialogRef} className="panel who-sheet" role="dialog" aria-label={doc.title}>
            <div className="panel-head">
              <span className="label">{doc.kind}</span>
              <button className="btn small" onClick={close} aria-label="Chiudi">
                ×
              </button>
            </div>
            <div className="panel-body list">
              <article className="doc">
                <header>
                  <span className="doc-name">{doc.title}</span> <span>{doc.date}</span>
                </header>
                {doc.lines.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
                {doc.note ? <p className="doc-note">{doc.note}</p> : null}
              </article>
              {doc.find ? (
                doc.find.done ? (
                  <p className="t-green" style={{ margin: 0 }}>
                    {note ?? doc.find.label}
                  </p>
                ) : (
                  <>
                    {note ? <p className="t-red" style={{ margin: 0 }}>{note}</p> : null}
                    <button className="btn primary" onClick={() => void act("find")}>
                      {doc.find.label}
                    </button>
                  </>
                )
              ) : (
                <p className="faint" style={{ margin: 0 }}>
                  Niente che ti serva, a parte sapere come vivono.
                </p>
              )}
            </div>
          </div>
        </div>,
        document.querySelector(".faction-red, .faction-blue") ?? document.body,
      ) : null}
    </>
  );
}

// ------------------------------------------------------------------ sulla mappa
/** Nella scheda di un nodo: che posto è, e com'è la sua giornata. */
export function NodeDayBox({ node }: { node: NodeView }) {
  const [v, setV] = useState<{ dept: { name: string } | null; day: DayView[] } | null>(null);
  useEffect(() => {
    let live = true;
    setV(null);
    void net.do("place", { cmd: "day", nodeId: node.id }, true).then((r) => live && r.ok && setV(r.data as { dept: { name: string } | null; day: DayView[] }));
    return () => void (live = false);
  }, [node.id, node.day]);
  if (!v?.dept) return null;
  return (
    <div className="node-crowd">
      <div style={{ fontSize: 14 }}>
        <span className="faint">Dentro:</span> <b>{v.dept.name}</b>
      </div>
      {v.day.map((d) => (
        <Day key={d.id + d.label} d={d} />
      ))}
    </div>
  );
}

/** Sotto i filtri della mappa: i sistemi che oggi non sono come al solito. */
export function DaysList({ onPick }: { onPick: (nodeId: string) => void }) {
  const [rows, setRows] = useState<DayRow[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => void net.do("place", { cmd: "days" }, true).then((r) => live && r.ok && setRows(r.data as DayRow[]));
    load();
    const t = window.setInterval(load, 60_000);
    return () => ((live = false), window.clearInterval(t));
  }, []);
  if (!rows) return null;
  return (
    <div className="days-list">
      {rows.map((r) => (
        <button key={r.nodeId + r.day.id + r.day.label} className={r.day.now ? "" : "later"} onClick={() => onPick(r.nodeId)}>
          <span className={`day-mark ${r.day.good ? "t-green" : "t-red"}`}>{r.day.good ? "▲" : "▼"}</span>
          <span>
            <b>{r.org}</b> <span className="faint">{r.city}</span>
            <span className="cap">{r.day.id === "fatto" ? r.day.text : r.day.label}</span>
            <span className="faint">{r.day.now ? "adesso" : `dalle ${hh(r.day.from)}, ora loro`}</span>
          </span>
        </button>
      ))}
      {rows.length ? null : <span className="dim">Oggi, fra i sistemi che conosci, è una giornata come le altre.</span>}
    </div>
  );
}
