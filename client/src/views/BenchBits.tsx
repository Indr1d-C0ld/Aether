// I pezzi in comune del banco: le figure degli apparecchi, la scena che si muove con i punti toccabili sopra, le stelle.
import { hush, hushClock, hushLeave } from "../hush.ts";
import { useEffect, useRef, type ReactNode } from "react";
import { modelById, type BenchReply, type BenchView, type Client, type Gem, type UnitView } from "../../../shared/bench.ts";
import { DH, DW, drawGadget, type Look } from "../bench-devices.ts";
import { ICON_H, ICON_W, drawItem, type HubSpot } from "../bench-room.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny, Until } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<BenchReply | null>;
export type P = { v: BenchView; act: Act; says: ReactNode; ctx: DeckCtx; open: (unit: string) => void; go: (t: BenchTab) => void };
export type BenchTab = "banco" | "clienti" | "mercatino" | "mensola" | "attrezzi" | "registro";

const paintDev = (g: CanvasRenderingContext2D, id: string) => { const [m, look] = JSON.parse(id) as [string, Look]; drawGadget(g, m, look); };
/** L'apparecchio visto da fuori, fermo. */
export const Dev = ({ m, look = {}, k = 2 }: { m: string; look?: Look; k?: number }) => <Tiny w={DW} h={DH + 6} k={k} paint={paintDev} id={JSON.stringify([m, look])} />;
export const lookOf = (u: UnitView, on = u.fixed): Look => ({ on, shell: u.shell, led: u.led, sticker: u.sticker, gem: u.gem, mods: u.mods });
export const Item = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={ICON_W} h={ICON_H} k={k} paint={drawItem} id={id} />;
export const nameOf = (id: string) => modelById.get(id)?.name ?? id;
export const Stars = ({ n }: { n: number }) => <span className="t-amber bn-stars" role="img" aria-label={n === 1 ? "una stella su cinque" : `${n} stelle su cinque`}>{"★".repeat(n) + "☆".repeat(Math.max(0, 5 - n))}</span>;
/** Quanto manca: a giorni, e nell'ultimo con l'orologio. */
export const Left = ({ at, off }: { at: number; off: number }) => { const d = Math.floor((at - Date.now() - off) / 86_400_000); return d >= 1 ? <b className="trip-clock">{d === 1 ? "un giorno" : `${d} giorni`}</b> : <Until at={at} off={off} />; };
export const GEM_TONE: Record<Gem, string> = { prova: "cyan", oro: "amber", errore: "violet" };

/** Chi porta il lavoro: la faccia apre la sua scheda, se vi conoscete. */
export function Who({ c, note }: { c: Client; note?: ReactNode }) {
  return (
    <button className="ph-who" disabled={!c.name} onClick={() => openPerson(c.id)}>
      <FaceImg face={c.face} />
      <span><b>{c.name ?? c.handle}</b><small className="dim">{`${c.trade}, ${c.city}`}</small>{note}</span>
    </button>
  );
}

/** Una scena che si muove da sola, con i punti toccabili sopra. Si ferma quando non si vede, e rallenta se il telefono fatica. */
export function Live({ w, h, label, draw, spots = [], className = "", focus, plain = false }: { /** solo il disegno, senza altro sopra */ plain?: boolean } & { /** dove portare la vista, quando la scena è più larga dello schermo */ focus?: number; w: number; h: number; label: string; draw: (g: CanvasRenderingContext2D, t: number) => void; spots?: (HubSpot & { label: string; tone?: string; onClick: () => void })[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = -1e9;
    let rest = 60;
    let seen = true;
    const eye = new IntersectionObserver((l) => (seen = l.some((x) => x.isIntersecting)));
    eye.observe(ref.current!);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!seen || document.hidden || t - last < (still ? 700 : rest)) return;
      last = t;
      const a = performance.now();
      paint.current(g, still ? 700 : plain ? t : hushClock(w, h, t));
      if (!plain) hush(g, w, h, t);
      rest = Math.max(55, Math.min(500, (performance.now() - a) * 2.4));
    };
    raf = requestAnimationFrame(loop);
    return () => (cancelAnimationFrame(raf), eye.disconnect());
  }, []);
  useEffect(() => hushLeave(w, h), [w, h]);
  useEffect(() => { const b = box.current; if (b && focus !== undefined && b.scrollWidth > b.clientWidth + 4) b.scrollTo({ left: (focus / w) * b.scrollWidth - b.clientWidth / 2, behavior: "smooth" }); }, [focus, w]);
  const pc = (n: number, d: number) => `${((100 * n) / d).toFixed(2)}%`;
  return (
    <div ref={box} className={`bn-live ${className}`}>
      <div className="bn-stage">
        <canvas ref={ref} width={w} height={h} role="img" aria-label={label} />
        {spots.map((s) => <button key={s.id} className={`ph-spot ${s.tone ?? ""}`} style={{ left: pc(s.x, w), top: pc(s.y, h), width: pc(s.w, w), height: pc(s.h, h) }} aria-label={s.label} title={s.label} onClick={s.onClick} />)}
      </div>
    </div>
  );
}
