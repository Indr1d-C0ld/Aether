// I pezzi in comune del telefono: la foto con i punti toccabili sopra, e gli attrezzi delle sue schede.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PH, PW, type Author, type Pic, type PhotoView, type Reply } from "../../../shared/photo.ts";
import { useDeveloped } from "../develop.ts";
import type { Blip } from "../photo-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { FaceImg } from "./Crowd.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<Reply | null>;
export type P = { v: PhotoView; act: Act; says: ReactNode; ctx: DeckCtx };
export type Spot = { key: string; at: Blip; label: string; tone?: "on" | "off" | "bad" | "good"; onClick?: () => void };

/** Una foto appesa: si sviluppa quando entra nello schermo. Sopra, se serve, i punti che si toccano. */
export function Snap({ pic, covered = null, label, spots, className = "", onClick }: { pic: Pic; covered?: number | null; label: string; spots?: (b: Blip[]) => Spot[]; className?: string; onClick?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || near) return;
    const o = new IntersectionObserver((l) => l.some((x) => x.isIntersecting) && setNear(true), { rootMargin: "320px" });
    o.observe(el);
    return () => o.disconnect();
  }, [near]);
  const photo = useDeveloped(pic, covered, near);
  useEffect(() => {
    const g = photo && ref.current?.getContext("2d");
    if (g) g.putImageData(new ImageData(new Uint8ClampedArray(photo.px), PW, PH), 0, 0);
  }, [photo]);
  const pc = (n: number, d: number) => `${(100 * n) / d}%`;
  const cut = (b: Blip) => { const [x0, y0] = [Math.max(0, b.x), Math.max(0, b.y)]; return { left: pc(x0, PW), top: pc(y0, PH), width: pc(Math.min(PW, b.x + b.w) - x0, PW), height: pc(Math.min(PH, b.y + b.h) - y0, PH) }; };
  const body = (
    <>
      <canvas ref={ref} width={PW} height={PH} className={photo ? "ready" : ""} role="img" aria-label={label} />
      {photo ? null : <span className="ph-wait faint">Sviluppo…</span>}
    </>
  );
  return (
    <div ref={box} className={`ph-photo ${className}`}>
      {onClick ? <button className="ph-open" onClick={onClick}>{body}</button> : body}
      {photo && spots ? spots(photo.blips).map((s) => (s.onClick ? <button key={s.key} className={`ph-spot ${s.tone ?? ""}`} style={cut(s.at)} aria-label={s.label} title={s.label} onClick={s.onClick} /> : <span key={s.key} className={`ph-spot ${s.tone ?? ""}`} style={cut(s.at)} title={s.label} />)) : null}
    </div>
  );
}
/** Il volto di chi ha pubblicato: gli abitanti hanno il loro ritratto, i giocatori l'iniziale. */
export const Ava = ({ who }: { who: Author }) => (who.face ? <FaceImg face={who.face} /> : <span className={`ph-ava ${who.mine ? "mine" : ""}`} aria-hidden="true">{who.handle.slice(0, 1).toUpperCase()}</span>);
export const hhmm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
export const starRow = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));
export const Bar = ({ label, v, max, tone, note }: { label: string; v: number; max: number; tone: string; note: string }) => (
  <div className="rf-meter">
    <span>{label}</span>
    <i aria-hidden="true"><b className={tone} style={{ width: `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%` }} /></i>
    <small className="faint">{note}</small>
  </div>
);
/** Che cosa si vede, detto a chi la foto non la vede. */
export const KIND: Record<Pic["k"], string> = { strada: "Una strada", bottega: "L'interno di una bottega", stanza: "Una stanza di lavoro", finestrino: "Il paesaggio dal finestrino", tavolo: "Un tavolo, da vicino", cielo: "I tetti e il cielo", tessere: "Quattro fototessere in due" };
