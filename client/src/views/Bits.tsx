// I pezzi piccoli che servono a tutte le pagine: orologi, ritratti, barre, scene. Qui niente dati né disegni pesanti.
import { Fragment, useEffect, useRef, useState } from "react";
import { trustName, type StreetRow } from "../../../shared/crowd.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { Art, art } from "../art.tsx";
import type { HubSpot } from "../bench-room.ts";
import { hush, hushClock, hushLeave } from "../hush.ts";
import type { Hit } from "../street-art.ts";
import { glide } from "../hooks.ts";

export type Say = { text: string; gains: string[]; bad: boolean };

export const fmtN = (n: number) => Math.round(n).toLocaleString(NUM_LOCALE);

export const hhmm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

export const ago = (ms: number) => (ms < 60_000 ? "adesso" : ms < 3600_000 ? `${Math.floor(ms / 60_000)} min fa` : `${Math.floor(ms / 3600_000)} h fa`);

export const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export const starRow = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));

/** Un disegno piccolo e fermo: un'icona, una chiave, una cartolina. */
export function Tiny({ w, h, k, paint, id, label }: { w: number; h: number; k: number; paint: (g: CanvasRenderingContext2D, id: string) => void; id: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => { const g = ref.current?.getContext("2d"); if (g) paint(g, id); }, 0);
    return () => window.clearTimeout(t);
  }, [id, paint]);
  return <canvas ref={ref} width={w} height={h} style={{ width: w * k, height: h * k }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** Un conto alla rovescia che si aggiorna da solo. */
export function Until({ at, off }: { at: number; off: number }) {
  const [, beat] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => beat((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <b className="trip-clock">{mmss(at - Date.now() - off)}</b>;
}

/** Quanto manca: a giorni, e nell'ultimo con l'orologio. */
export const Left = ({ at, off }: { at: number; off: number }) => { const d = Math.floor((at - Date.now() - off) / 86_400_000); return d >= 1 ? <b className="trip-clock">{d === 1 ? "un giorno" : `${d} giorni`}</b> : <Until at={at} off={off} />; };

export const useWide = () => {
  const [w, setW] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 900px)");
    const on = () => setW(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return w;
};

export function Says({ s }: { s: Say | null }) {
  if (!s || (!s.text && !s.gains.length)) return null;
  return (
    <div className={`who-says ${s.bad ? "t-red" : ""}`} aria-live="polite">
      <span className="cap">{s.text.split("\n").map((x, i) => <Fragment key={i}>{i ? <br /> : null}{x}</Fragment>)}</span>
      {s.gains.length ? <Gains l={s.gains} /> : null}
    </div>
  );
}

export const Gains = ({ l }: { l: string[] }) => (
  <span className="block-gains">
    {l.map((g, i) => (
      <span key={i} className="chip amber">
        {g}
      </span>
    ))}
  </span>
);

export const Bar = ({ label, v, max, tone, note }: { label: string; v: number; max: number; tone: string; note: string }) => (
  <div className="rf-meter">
    <span>{label}</span>
    <i aria-hidden="true"><b className={tone} style={{ width: `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%` }} /></i>
    <small className="faint">{note}</small>
  </div>
);

/** Il ritratto di un abitante: 64 pixel veri, quindi si mostra a 64 o a 128. */
export function FaceImg({ face, size = 64 }: { face: StreetRow["face"]; size?: 64 | 128 }) {
  return <Art key={face.id} className="face" src={art.crowd(face.id)} size={size} />;
}

export function Trust({ v }: { v: number }) {
  return (
    <span className="org-stat trust">
      <span className="faint">Fiducia {v}:</span> <span>{trustName(v)}</span>
      <span className="org-bar">
        <i style={{ width: `${Math.min(100, Math.abs(v))}%`, background: v < 0 ? "var(--red)" : v >= 60 ? "var(--magenta)" : "var(--green)" }} />
      </span>
    </span>
  );
}

export function WhoCard({ p, onClick }: { p: StreetRow; onClick: () => void }) {
  return (
    <button className={`who-card ${p.trust > 0 ? "known" : ""}`} onClick={onClick}>
      <FaceImg face={p.face} />
      <span className="who-text">
        <b>{p.name ?? p.handle ?? "Mai visto prima"}</b>
        <span className="faint">{p.trade}</span>
        <span className="dim">
          {p.act}
          {p.place ? <span className="faint"> · {p.place}</span> : null}
        </span>
      </span>
      {p.story ? <span className="who-story" title="È dentro una storia">!</span> : null}
    </button>
  );
}

export function ActBtn({ label, note, why, onClick }: { label: string; note: string | null; why: string | null; onClick: () => void }) {
  return (
    <button className="btn" disabled={Boolean(why)} onClick={onClick}>
      <span>{label}</span>
      {why || note ? <small className="faint">{why ?? note}</small> : null}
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
  useEffect(() => { const b = box.current; if (b && focus !== undefined && b.scrollWidth > b.clientWidth + 4) b.scrollTo({ left: (focus / w) * b.scrollWidth - b.clientWidth / 2, behavior: glide() }); }, [focus, w]);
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

/** Una scena in pixel art: si ridisegna da sola, si tocca, si trascina. */
export function Stage({ h, width, need, draw, label, onHit, onDrag, focus, fixed }: {
  h: number; width: (cols: number) => number; need: number; draw: (g: CanvasRenderingContext2D, W: number, t: number) => Hit[]; label: string;
  onHit?: (id: string, x: number, y: number) => void; onDrag?: (id: string, x: number, y: number, first: boolean) => void; focus?: number; fixed?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const paint = useRef(draw);
  paint.current = draw;
  const drag = useRef<string | null>(null);
  const [box, setBox] = useState<{ k: number; cols: number }>({ k: 0, cols: 0 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => { const d = window.devicePixelRatio || 1; const k = Math.max(1, Math.min(2, Math.floor((el.clientWidth * d) / need) / d)); setBox({ k, cols: Math.floor(el.clientWidth / k) }); };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, [need]);
  const W = width(box.cols || need);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.k) return;
    const el = wrap.current;
    if (el && !fixed) el.scrollLeft = (focus ?? W / 2) * box.k - el.clientWidth / 2;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 60;
    let n = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (n && t - last < (still ? 1000 : rest)) return;
      last = t;
      const a = performance.now();
      hits.current = paint.current(g, W, Date.now() % 1e8);
      if (n) rest = Math.max(60, Math.min(400, (performance.now() - a) * 2.6));
      n += 1;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [box.k, W, focus, fixed]);
  const at = (e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * h]; };
  const find = (x: number, y: number) => hits.current.findLast((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)?.id ?? null;
  const k = box.k || 1;
  return (
    <div className={`trip-scene rf-stage ${fixed ? "fixed" : ""}`} ref={wrap}>
      <canvas
        ref={canvas}
        width={W}
        height={h}
        style={{ width: W * k, height: h * k, touchAction: onDrag ? "pan-y" : undefined }}
        role="img"
        aria-label={label}
        onPointerDown={(e) => {
          if (!onDrag) return;
          const [x, y] = at(e);
          const id = find(x, y);
          if (!id) return;
          drag.current = id;
          e.currentTarget.setPointerCapture(e.pointerId);
          onDrag(id, x, y, true);
        }}
        onPointerMove={(e) => {
          const [x, y] = at(e);
          if (drag.current && onDrag) return onDrag(drag.current, x, y, false);
          e.currentTarget.style.cursor = find(x, y) ? "pointer" : "default";
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onClick={(e) => {
          const [x, y] = at(e);
          const id = find(x, y);
          if (id) onHit?.(id, x, y);
        }}
      />
    </div>
  );
}
