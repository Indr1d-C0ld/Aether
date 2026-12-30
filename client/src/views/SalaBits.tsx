// Le cose che le pagine della Sala hanno in comune: i fogli, le pratiche sul tavolo, l'attenzione, le mani a confronto, il disco.
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ADVICES, ASKS, BAITS, DISC, DODGES, FOCUS, FOLKS, FORMS, LESSONS, MODES, noiseById, reasonById, SPOTS, WORDS, type AdviceId, type AskId, type BaitId, type Bear, type DodgeId, type FolkId, type FormId, type LessonId, type ModeId, type PartId, type Practice, type SalaReply, type SalaView, type SpotKind, type Tape, type WordId } from "../../../shared/sala.ts";
import { GRADES, type Grade } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { drawBars, drawTape, DK_H, DK_W, TP_H, TP_W } from "../sala-paper.ts";
import { drawPart, PT_H, PT_W } from "../sala-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny, Until } from "./Bits.tsx";
import { glide } from "../hooks.ts";

export type LsTab = "buste" | "catena" | "notte" | "sughero" | "rapporto" | "archivio";
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<SalaReply | null>;
export type Quiz = NonNullable<SalaReply["quiz"]> & { pid: string };
export type P = { v: SalaView; act: Act; says: ReactNode; go: (t: LsTab, id?: string) => void; ctx: DeckCtx; off: number; /** la pratica che si ha davanti */ pid: string | null; setPid: (id: string | null) => void; quiz: Quiz | null; setQuiz: (q: Quiz | null) => void; drill: SalaReply["drill"]; endDrill: () => void; sel: string | null };
export type Q = P & { p: Practice };

/** Un foglio disegnato, largo quanto la pagina. Sui telefoni quelli lunghi si scorrono col dito. */
export function Sheet({ w, h, paint, id, label, tap, min = 0, max }: { w: number; h: number; paint: (g: CanvasRenderingContext2D, id: string) => void; id: string; label: string; tap?: (x: number, y: number) => void; min?: number; max?: number }) {
  const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { const g = ref.current?.getContext("2d"); if (g) paint(g, id); }, [id, paint]);
  const hit = (e: PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); tap?.(((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h); };
  return <div className="ls-sheet" style={max ? { maxWidth: max } : undefined}><canvas ref={ref} width={w} height={h} style={{ minWidth: min || undefined, cursor: tap ? "pointer" : undefined }} role="img" aria-label={label} onClick={tap ? (e) => hit(e as unknown as PointerEvent<HTMLCanvasElement>) : undefined} /></div>;
}
export const Part = ({ id, own, k = 1.4 }: { id: PartId; own: boolean; k?: number }) => <Tiny w={PT_W} h={PT_H} k={k} paint={drawPart} id={`${id}|${own ? 1 : 0}`} />;
export const TapeRow = ({ t, on = false, label }: { t: Tape; on?: boolean; label: string }) => { const id = useMemo(() => JSON.stringify([t, on ? 1 : 0]), [t, on]); return <Sheet w={TP_W} h={TP_H} paint={drawTape} id={id} label={label} />; };

/** L'attenzione che resta: dodici tacche, e quando torna la prossima. */
export function Focus({ v, off, act }: P) {
  const ready = v.coffee <= Date.now() + off, n = Math.max(FOCUS, v.focus);
  return <div className="ls-focus"><span><b>Quanta attenzione resta</b><small className="dim">{v.focusAt ? <>{"una tacca fra "}<Until at={v.focusAt} off={off} /></> : "sei nel pieno delle forze"}</small></span><span className="ls-ticks" role="img" aria-label={`${v.focus} tacche di attenzione`}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < v.focus ? "on" : ""} />)}</span><button className="btn small" disabled={!ready} onClick={() => void act("coffee").then((r) => r && sfx.sala("caffe"))}>{ready ? "Fatti un caffè (+4)" : "La caffettiera scotta"}</button></div>;
}
/** Le pratiche sul tavolo: quale si ha davanti. */
export function Desk({ v, pid, setPid, off }: P) {
  const l = v.practices.filter((x) => !x.sent); if (l.length < 2) return null;
  return <span className="rg-pills ls-desk" role="group" aria-label="Le pratiche sul tavolo">{l.map((x) => <button key={x.id} className={`btn small ${pid === x.id ? "on" : ""}`} aria-pressed={pid === x.id} onClick={() => (setPid(x.id), sfx.sala("busta"))}><span>{x.city}</span><small className="dim">{MODES[x.mode].label}</small><small><Until at={x.until} off={off} /></small></button>)}</span>;
}
export const None = ({ go, text }: { go: P["go"]; text: string }) => <section className="rg-sheet"><b>Il tavolo è vuoto</b><p className="dim">{text}</p><button className="btn primary" onClick={() => go("buste")}>Guarda la posta</button></section>;
export const Head = ({ p, off }: { p: Practice; off: number }) => <div className="ls-head"><span><b className="nu-name">{p.city}</b><Rare g={p.grade} /></span><small className="dim">{`Mittente: ${p.from}`}{p.size === "grande" ? " · pratica grande" : ""}</small><small className="t-amber">{"Il rapporto serve entro "}<Until at={p.until} off={off} /></small></div>;
export const Rare = ({ g }: { g: Grade }) => <small className="tf-rare" style={{ color: GRADES[g].color }}><span aria-hidden="true">{"◆".repeat(g)}</span>{` ${GRADES[g].label}`}</small>;
export const Stars = ({ n }: { n: number }) => <span className="t-amber bn-stars" role="img" aria-label={n === 1 ? "una stella su cinque" : `${n} stelle su cinque`}>{"★".repeat(n) + "☆".repeat(5 - n)}</span>;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
/** Quanto bene la catena sente questa rete. */
export const Fit = ({ n }: { n: number }) => <span className="ls-fit"><progress className="rb-prog" max={1} value={n} aria-label="Quanto la catena sente questa rete" /><small className={n > 0.8 ? "t-green" : n > 0.55 ? "t-amber" : "t-red"}>{n > 0.93 ? "la catena è quella giusta" : n > 0.8 ? "si sente bene" : n > 0.55 ? "si sente a tratti" : "si sente appena"}</small></span>;
export const optName = (p: Practice, k: AskId, id: string) => p.asks.find((a) => a.id === k)?.opts.find((o) => o.id === id)?.label ?? id;

/** Una riga in alto, quattro sotto: quale l'ha battuta la stessa persona? */
export function Hands({ p, act, quiz, setQuiz }: Q) {
  const [k, setK] = useState<number | null>(null), box = useRef<HTMLElement>(null); useEffect(() => { box.current?.scrollIntoView({ block: "center", behavior: glide() }); }, []); if (quiz?.kind !== "mano" || quiz.pid !== p.id) return null;
  return <section className="tf-quiz ls-hands" ref={box}><b>{`La mano di ${quiz.name}`}</b><p className="dim">Il testo è lo stesso per tutti. Guarda quanto sono lunghe le linee, quanto larghe le pause, e dove la mano inciampa.</p><TapeRow t={quiz.sample} on label="La riga da riconoscere" /><small className="label">Chi l'ha battuta?</small>
    <ul>{quiz.opts.map((t, i) => <li key={i}><button className={k === i ? "on" : ""} aria-pressed={k === i} aria-label={`Riga ${i + 1}`} onClick={() => (setK(i), sfx.sala("mano", 5))}><TapeRow t={t} label={`Riga ${i + 1}`} /></button></li>)}</ul>
    <span className="rg-pills"><button className="btn primary" disabled={k === null} onClick={() => void act("match", { pid: p.id, value: k }).then((r) => { if (r) sfx.sala(r.bad ? "male" : "bene"), setQuiz(null); })}>È la stessa mano</button><button className="btn" onClick={() => setQuiz(null)}>Lascia stare</button></span></section>;
}
/** Il disco: si gira finché i picchi del messaggio tornano sotto la sagoma. */
export function Dial({ p, act, quiz, setQuiz }: Q) {
  const [t, setT] = useState<number[]>([0, 0, 0]), [at, setAt] = useState(0), box = useRef<HTMLElement>(null); useEffect(() => { box.current?.scrollIntoView({ block: "center", behavior: glide() }); }, []); if (quiz?.kind !== "disco" || quiz.pid !== p.id) return null; const n = quiz.bars.length, i = Math.min(at, n - 1), turn = (d: number) => { sfx.sala("scatto", (t[i]! + d + DISC) % DISC), setT(t.map((x, j) => (j === i ? (x + d + DISC) % DISC : x))); };
  return <section className="tf-quiz" ref={box}><b>{n === 1 ? "Il disco dei segni" : `Il disco dei segni, a ${n} anelli`}</b><p className="dim">Le barre sono i segni del messaggio, le lineette rosse quelli di una lingua qualunque. Gira finché le une finiscono sotto le altre.</p>
    {n > 1 ? <span className="rg-pills" role="group" aria-label="Gli anelli">{quiz.bars.map((_, j) => <button key={j} className={`btn small ${i === j ? "on" : ""}`} aria-pressed={i === j} onClick={() => setAt(j)}>{`Anello ${j + 1}`}</button>)}</span> : null}
    <Sheet w={DK_W} h={DK_H} paint={drawBars} id={JSON.stringify([quiz.bars[i], t[i]])} label="Quante volte torna ogni segno" max={560} />
    <div className="ls-dial"><button className="btn" aria-label="Uno scatto a sinistra" onClick={() => turn(-1)}>◀</button><output>{t[i] === 1 ? "uno scatto" : `scatti: ${t[i]}`}</output><button className="btn" aria-label="Uno scatto a destra" onClick={() => turn(1)}>▶</button></div>
    <span className="rg-pills"><button className="btn primary" onClick={() => void act("dial", { pid: p.id, turns: t.slice(0, n) }).then((r) => { if (!r) return setQuiz(null); sfx.sala(r.bad ? "male" : "aperto"); if (!r.bad) setQuiz(null); })}>Leggi il messaggio</button><button className="btn" onClick={() => setQuiz(null)}>Lascia stare</button></span></section>;
}

/** Il nome di una casella delle serie. */
export function keyName(k: string): string {
  const i = k.indexOf(":"), a = k.slice(0, i), b = k.slice(i + 1);
  switch (a) {
    case "r": return reasonById.get(b)?.label ?? b; case "n": return noiseById.get(b)?.label ?? b; case "f": return FORMS[b as FormId].label; case "k": return FOLKS[b as FolkId].label; case "m": return MODES[b as ModeId].label; case "p": return SPOTS[b as SpotKind]; case "w": return WORDS[b as WordId].label;
    case "a": return ADVICES[b as AdviceId].label; case "d": return DODGES[b as DodgeId].label; case "g": return GRADES[+b as Grade].label; case "l": return LESSONS[b as LessonId].label; case "q": return ASKS[b as AskId].label; case "b": return BAITS[b as BaitId]; case "s": return b === "4" ? "Una rete di quattro" : b === "10" ? "Una rete di dieci" : "Un apparecchio solo";
  } return b;
}
export const bearId = (b: Bear) => `${b.x}:${b.y}`;
