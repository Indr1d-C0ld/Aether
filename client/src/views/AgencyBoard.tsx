// Il pannello di sughero: le tracce in alto, sotto ogni nome quello che se ne sa. Si toccano due cose, si dice se vanno
// d'accordo, e fra le due si tende il filo. Il taccuino accanto tiene il conto di chi resta.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CLUE_LABEL, DIMS, type CaseView, type Clue, type Col, type Mark, type Rel, type Suspect } from "../../../shared/agency.ts";
import { sfx } from "../audio.ts";
import { grain, hash, Pix } from "../pix.ts";
import { artOf, ClueImg, Pips, type Act } from "./AgencyBits.tsx";
import { FaceImg } from "./Crowd.tsx";

const COL: Record<Col, string> = { ...(Object.fromEntries(Object.entries(DIMS).map(([k, d]) => [k, d.label])) as Record<Exclude<Col, "ora" | "movente">, string>), ora: "Quella sera", movente: "Movente" };
/** Sotto ogni ritratto prima i segni, che sono quelli da cui partono più fili. */
const ORDER = ["prova", "fatto", "alibi", "verifica", "movente"];
/** Il sughero: una piastrella che si ripete, dipinta una volta sola. */
let cork: string | null = null;
function corkUrl(): string {
  if (cork) return cork;
  // granuli di tre grandezze, che si chiudono sui bordi così la piastrella non ha cuciture
  const N = 128;
  const s = new Pix(N, N);
  s.p(0, 0, N, N, "#a87848");
  const put = (x: number, y: number, w: number, h: number, c: string) => { for (const dx of [0, -N]) for (const dy of [0, -N]) s.p(x + dx, y + dy, w, h, c); };
  for (let i = 0; i < 2600; i += 1) {
    const [x, y, k] = [Math.floor(grain(i, 1) * N), Math.floor(grain(i, 2) * N), grain(i, 3)];
    const c = ["#9a6c3e", "#b88a56", "#8c6036", "#c69a66", "#a07040", "#7a5230"][Math.floor(k * 6)]!;
    put(x, y, k > 0.86 ? 3 : 2, k > 0.7 ? 2 : 1, c);
    if (k > 0.965) put(x, y, 2, 2, "#5a3a20"), put(x, y + 2, 2, 1, "#d8b080");
  }
  s.lr.fill(0.78), s.lg.fill(0.74), s.lb.fill(0.7);
  s.develop(4);
  s.out.set(s.base);
  const c = document.createElement("canvas");
  c.width = c.height = N;
  s.flush(c.getContext("2d")!);
  return (cork = c.toDataURL());
}
type Pin = { x: number; y: number };
export function Cork({ c, act, focus, focusMax }: { c: CaseView; act: Act; focus: number; focusMax: number }) {
  const [sel, setSel] = useState<string | null>(null);
  const [two, setTwo] = useState<string | null>(null);
  const [yarnOn, setYarnOn] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const yarn = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, n: 0 });
  const bg = useMemo(() => ({ backgroundImage: `url(${corkUrl()})` }), []);
  const byId = useMemo(() => new Map(c.clues.map((x) => [x.id, x])), [c.clues]);
  const face = useMemo(() => new Map(c.suspects.map((s) => [`p:${s.id}`, s])), [c.suspects]);
  const measure = useCallback(() => { const b = box.current; if (b) setSize((s) => ({ w: b.scrollWidth, h: b.scrollHeight, n: s.n + 1 })); }, []);
  useLayoutEffect(() => {
    measure();
    const o = new ResizeObserver(measure);
    if (box.current) o.observe(box.current), Array.from(box.current.children).forEach((x) => o.observe(x));
    return () => o.disconnect();
  }, [measure, c.clues.length, c.suspects.length]);
  // il filo: a metà risoluzione, così i pixel sono grandi come quelli dei disegni
  useEffect(() => {
    const g = yarn.current?.getContext("2d");
    const b = box.current;
    if (!g || !b || !size.w) return;
    const [W, H] = [Math.ceil(size.w / 2), Math.ceil(size.h / 2)];
    yarn.current!.width = W, (yarn.current!.height = H);
    const o = b.getBoundingClientRect();
    const pin = (id: string): Pin | null => { const e = b.querySelector(`[data-pin="${CSS.escape(id)}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round((r.left - o.left + b.scrollLeft + r.width / 2) / 2), y: Math.round((r.top - o.top + b.scrollTop + 5) / 2) }; };
    const px = (x: number, y: number, w: number, h: number, col: string) => ((g.fillStyle = col), g.fillRect(Math.round(x), Math.round(y), w, h));
    const pull = (a: Pin, z: Pin, rel: Rel, k: number) => {
      const n = Math.max(Math.abs(z.x - a.x), Math.abs(z.y - a.y), 1);
      const sag = Math.min(16, 4 + n * 0.06) + (hash(`${k}`) % 4);
      const [hi, lo] = rel === "si" ? ["#ff4a56", "#a8182c"] : ["#a8c0e8", "#4a5a88"];
      for (let i = 0; i <= n; i += 1) { const u = i / n; if (rel === "no" && Math.floor(i / 4) % 2) continue; const x = a.x + (z.x - a.x) * u; const y = a.y + (z.y - a.y) * u + Math.sin(u * Math.PI) * sag; px(x, y + 2, 1, 1, "rgba(0,0,0,.45)"), px(x, y, 1, 2, lo), i % 3 && px(x, y, 1, 1, hi); }
    };
    // con una cosa in mano si vedono solo i suoi fili, se no il pannello è una matassa
    if (yarnOn || sel) c.threads.forEach((t, k) => { if (sel && t.a !== sel && t.b !== sel) return; const [a, z] = [pin(t.a), pin(t.b)]; if (a && z) pull(a, z, t.rel, k); });
    if (sel && two) { const [a, z] = [pin(sel), pin(two)]; if (a && z) pull(a, z, "si", 0); }
    const used = new Set(c.threads.flatMap((t) => [t.a, t.b]));
    for (const id of [...byId.keys(), ...face.keys()]) { const p = pin(id); if (!p) continue; const on = id === sel || id === two; px(p.x - 1, p.y + 1, 4, 3, "rgba(0,0,0,.5)"), px(p.x - 2, p.y - 2, 4, 4, on ? "#ffd23d" : used.has(id) ? "#e03040" : "#8a94a8"), px(p.x - 2, p.y - 2, 2, 1, on ? "#fff4c0" : used.has(id) ? "#ff9a90" : "#d0d8e8"); }
  }, [size, c.threads, sel, two, byId, face, yarnOn]);
  const tap = (id: string) => { sfx.agency("tic"); if (sel === id) return setSel(null), setTwo(null); if (!sel) return setSel(id); setTwo(two === id ? null : id); };
  const tie = async (rel: Rel) => {
    if (!sel || !two) return;
    const r = await act("link", { case: c.id, a: sel, b: two, rel });
    if (r) sfx.agency(r.bad ? "strappo" : "filo");
    setSel(null), setTwo(null);
  };
  const say = (id: string) => byId.get(id)?.text ?? face.get(id)?.name ?? face.get(id)?.handle ?? "";
  const floor = c.clues.filter((x) => ["traccia", "come", "perche", "nota"].includes(x.k));
  const seen = (id: string) => c.threads.some((t) => t.a === id || t.b === id);
  // quello che si dice a parole è lungo: il disegno va piccolo, accanto al titolo
  const long = (x: Clue) => x.k === "alibi" || x.k === "verifica" || x.k === "movente" || x.k === "prova";
  // una funzione, non un componente: così la carta resta la stessa fra un ridisegno e l'altro, e non perde il tocco
  const card = (x: Clue) => (
    <button key={x.id} data-pin={x.id} className={`ag-card ${x.k} ${sel === x.id || two === x.id ? "on" : ""} ${seen(x.id) ? "tied" : ""}`} aria-pressed={sel === x.id || two === x.id} style={{ rotate: `${((hash(x.id) % 7) - 3) * 0.4}deg` }} onClick={() => tap(x.id)}>
      {long(x) ? null : <ClueImg id={artOf(x)} k={2} />}
      <span><small className="ag-k">{long(x) ? <ClueImg id={artOf(x)} k={1} /> : null}{x.k === "traccia" || x.k === "fatto" ? DIMS[x.dim!].label : CLUE_LABEL[x.k]}</small><span>{x.text}</span></span>
    </button>
  );
  return (
    <section className="ag-corkbox">
      <div className="spread"><span className="label">Il pannello</span><span className="rf-row">{c.threads.length ? <button className={`btn small ${yarnOn ? "on" : ""}`} aria-pressed={yarnOn} onClick={() => (sfx.agency("tic"), setYarnOn(!yarnOn))}>{yarnOn ? "Fili in vista" : "Fili nascosti"}</button> : null}<small className="faint">{c.cold ? "qui il filo non finisce, ma ogni sbaglio pesa" : "occhi freschi per"}</small>{c.cold ? null : <Pips n={focus} max={focusMax} tone="cyan" label={`Fili che puoi ancora sbagliare oggi: ${focus}`} />}</span></div>
      <div className="ag-cork" style={bg}>
        <div className="ag-corkin" ref={box} style={{ minWidth: c.suspects.length * 172 + 40 }}>
          <div className="ag-floor">{floor.length ? floor.map(card) : <p className="ag-void">Qui non c'è ancora niente. Comincia dal posto in cui è successo.</p>}</div>
          <div className="ag-cols" style={{ gridTemplateColumns: `repeat(${c.suspects.length}, minmax(0, 1fr))` }}>
            {c.suspects.map((s) => (
              <div key={s.id} className={`ag-col ${c.crossed.includes(s.id) ? "out" : ""}`}>
                <button data-pin={`p:${s.id}`} className={`ag-photo ${sel === `p:${s.id}` || two === `p:${s.id}` ? "on" : ""}`} aria-pressed={sel === `p:${s.id}` || two === `p:${s.id}`} style={{ rotate: `${((hash(s.id) % 9) - 4) * 0.5}deg` }} onClick={() => tap(`p:${s.id}`)}><FaceImg face={s.face} size={128} /><b>{s.name ?? s.handle}</b><small>{s.trade}</small></button>
                {c.clues.filter((x) => x.pid === s.id).sort((x, y) => ORDER.indexOf(x.k) - ORDER.indexOf(y.k)).map(card)}
              </div>
            ))}
          </div>
          <canvas ref={yarn} className="ag-yarn" aria-hidden="true" />
        </div>
      </div>
      <div className={`ag-tie ${sel ? "open" : ""}`} aria-live="polite">
        {sel && two ? <><p><b>{say(sel)}</b><span className="faint"> · </span><b>{say(two)}</b></p><span className="rf-row"><button className="btn primary" onClick={() => void tie("si")}>Vanno d'accordo</button><button className="btn" onClick={() => void tie("no")}>Si contraddicono</button><button className="btn" onClick={() => setTwo(null)}>Lascia</button></span></>
          : sel ? <p className="dim">Adesso tocca la cosa con cui confrontarla: una traccia con un segno, quello che dice con quello che risulta, un perché con un movente.</p>
          : <p className="dim">Tocca due cose appese al pannello per tendere un filo.</p>}
      </div>
      <Notebook c={c} act={act} />
    </section>
  );
}
const markOf = (s: Suspect, c: CaseView, k: Col): Mark | null => c.marks[s.id]?.[k] ?? null;
/** Il taccuino: una riga a testa, una colonna per ogni cosa che si sa di chi è stato. */
export function Notebook({ c, act }: { c: CaseView; act: Act }) {
  const out = (s: Suspect) => c.cols.some((k) => k !== "movente" && (k === "ora" ? markOf(s, c, k) === "si" : markOf(s, c, k) === "no"));
  return (
    <div className="ag-note">
      <table>
        <caption className="label">Il taccuino</caption>
        <thead><tr><th scope="col"><span className="sr">Nome</span></th>{c.cols.map((k) => <th key={k} scope="col">{COL[k]}</th>)}</tr></thead>
        <tbody>
          {c.suspects.map((s) => {
            const x = c.crossed.includes(s.id);
            return (
              <tr key={s.id} className={x ? "out" : out(s) ? "weak" : ""}>
                <th scope="row"><button className="ag-name" aria-pressed={x} title={x ? "Rimetti fra i nomi" : "Tira una riga sul nome"} onClick={() => (sfx.agency("nota"), void act("cross", { case: c.id, pid: s.id }))}><FaceImg face={s.face} /><span>{s.name ?? s.handle}</span></button></th>
                {c.cols.map((k) => { const m = markOf(s, c, k); const bad = k === "ora" ? m === "si" : m === "no"; return <td key={k} className={m ? (bad ? "no" : "si") : ""}>{m ? <span role="img" aria-label={k === "ora" ? (m === "no" ? "ha mentito" : "l'alibi regge") : m === "si" ? "combacia" : "non combacia"}>{bad ? "✕" : "●"}</span> : <span className="faint" aria-label="da vedere">·</span>}</td>; })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <small className="faint">Cerchio pieno: porta verso quella persona. Croce: la allontana. Tocca un nome per tirarci una riga sopra.</small>
    </div>
  );
}
