// I pezzi in comune dell'agenzia: il disegno di un indizio, una scena che si governa con il dito, le ore che restano.
import { useEffect, useRef, type ReactNode } from "react";
import { DIMS, KINDS, LEVELS, factText, type AgencyReply, type AgencyView, type Clue, type Fact, type Kind, type Person } from "../../../shared/agency.ts";
import { CH, CW, drawClue } from "../agency-icons.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<AgencyReply | null>;
export type AgTab = "ufficio" | "casi" | "pratiche" | "schedario" | "attrezzi" | "registro";
export type P = { v: AgencyView; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: AgTab) => void; openCase: (id: string | null) => void };

export const ClueImg = ({ id, k = 2, label }: { id: string; k?: number; label?: string }) => <Tiny w={CW + 2} h={CH + 2} k={k} paint={drawClue} id={id} label={label} />;
/** Che disegno ha un indizio. */
export const artOf = (c: Clue): string => c.art ?? (c.k === "fatto" ? `${c.dim}:${c.val}` : c.k === "alibi" ? "alibi" : c.k === "verifica" ? "verifica" : c.k === "movente" ? "movente" : c.k === "prova" ? "prova" : "foglio");
export const FactChip = ({ f }: { f: Fact }) => <span className="ag-fact" title={DIMS[f.dim].label}><ClueImg id={`${f.dim}:${f.val}`} k={1} /><span>{factText(f.dim, f.val)}</span></span>;
export const KindChip = ({ k, level }: { k: Kind; level: number }) => <span className="rf-row ag-kind"><span className="chip violet">{KINDS[k].label}</span><span className={`chip ${level === 3 ? "red" : level === 2 ? "amber" : "green"}`}>{LEVELS[level - 1]!.label}</span></span>;
export function WhoIs({ p, note, big }: { p: Person; note?: ReactNode; big?: boolean }) {
  return (
    <button className={`ph-who ${big ? "big" : ""}`} disabled={!p.name} onClick={() => openPerson(p.id)}>
      <FaceImg face={p.face} size={big ? 128 : 64} />
      <span><b>{p.name ?? p.handle}</b><small className="dim">{`${p.trade}, ${p.city}`}</small>{note}</span>
    </button>
  );
}
/** Le ore, o gli occhi: tante tacche quante ce n'è in tutto. */
export const Pips = ({ n, max, tone, label }: { n: number; max: number; tone: string; label: string }) => (
  <span className="ag-pips" role="img" aria-label={label} title={label}>{Array.from({ length: Math.max(max, n) }, (_, i) => <i key={i} className={i < n ? tone : ""} />)}</span>
);
export const StarRow = ({ n }: { n: number }) => <span className="t-amber bn-stars" role="img" aria-label={n === 1 ? "una stella su cinque" : `${n} stelle su cinque`}>{"★".repeat(n) + "☆".repeat(Math.max(0, 5 - n))}</span>;

/** Una scena che va a trenta immagini al secondo e sente il puntatore: per i momenti in cui si gioca. */
export function Stage({ w, h, label, draw, children, onMove, onTap, className = "" }: { w: number; h: number; label: string; draw: (g: CanvasRenderingContext2D, t: number, dt: number) => void; children?: ReactNode; onMove?: (x: number, y: number, touch: boolean) => void; onTap?: (x: number, y: number, touch: boolean) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 31) return;
      const dt = last ? Math.min(250, t - last) : 0;
      last = t;
      paint.current(g, t, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const down = useRef<{ x: number; y: number } | null>(null);
  const at = (e: React.PointerEvent) => { const b = ref.current!.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h] as const; };
  return (
    <div className={`bn-live ag-stage ${className}`}>
      <div className="bn-stage">
        <canvas
          ref={ref} width={w} height={h} role="img" aria-label={label}
          onPointerDown={(e) => { if (!onMove && !onTap) return; down.current = { x: e.clientX, y: e.clientY }; const [x, y] = at(e); onMove?.(x, y, e.pointerType !== "mouse"); try { ref.current!.setPointerCapture(e.pointerId); } catch { /* il puntatore è già andato via */ } }}
          onPointerMove={(e) => { if (onMove && (e.pointerType === "mouse" || down.current)) { const [x, y] = at(e); onMove(x, y, e.pointerType !== "mouse"); } }}
          onPointerUp={(e) => { const d = down.current; down.current = null; if (d && onTap && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) { const [x, y] = at(e); onTap(x, y, e.pointerType !== "mouse"); } }}
          onPointerCancel={() => (down.current = null)}
        />
        {children}
      </div>
    </div>
  );
}
export const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
