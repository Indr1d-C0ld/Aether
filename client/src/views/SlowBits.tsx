// Le cose che le pagine delle immagini hanno in comune: l'immagine ricevuta, la cartolina della stazione, i nomi delle caselle.
import { memo, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { MAINS, PARTS, SET_NAME, SPECIES, petName, type MainId, type Part, type SetId, type Species } from "../../../shared/photo.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { SHOPS, type ShopKind } from "../../../shared/shops.ts";
import { FIGURES, FRAMES, GRADES, KINDS, LINES, MODES, READS, SH, SW, THEMES, TOPICS, ZONES, score, type FrameId, type Grade, type KindId, type ModeId, type ReadId, type Shot, type SlowReply, type SlowView, type StCard, type Take, type ThemeId, type TopicId } from "../../../shared/slow.ts";
import { useShot } from "../slow-develop.ts";
import { FULL, NONE, paintTake, type Look } from "../slow-pic.ts";
import { drawStation, ST_H, ST_W } from "../slow-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type SlTab = "ritrovo" | "tavolo" | "trasmetti" | "album" | "amici" | "archivio";
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<SlowReply | null>;
export type P = { v: SlowView; act: Act; says: ReactNode; go: (t: SlTab, id?: string) => void; ctx: DeckCtx; off: number; sel: string | null; pick: (id: string) => void; hush: () => void };
export const khz = (n: number) => `${n.toLocaleString(NUM_LOCALE)} kHz`;
export const when = (ms: number) => new Date(ms).toLocaleString(NUM_LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const kmText = (n: number) => `${n.toLocaleString(NUM_LOCALE)} km`;

/** Vero finché quell'ora non è passata: al momento giusto la pagina se ne accorge da sola. */
export function useBusy(until: number, off: number): boolean { const [, beat] = useState(0), left = until - Date.now() - off; useEffect(() => { if (left <= 0 || left > 3_600_000) return; const t = window.setTimeout(() => beat((n) => n + 1), left + 60); return () => window.clearTimeout(t); }, [until, off]); return left > 0; }

/** Un'immagine su uno schermo da 240 × 160. Si disegna quando entra nella vista. */
export const Screen = memo(function Screen({ shot, look = {}, k = 1, label, first, onTap, className = "" }: { shot: Shot; look?: Partial<Look>; k?: number; label?: string; first?: boolean; onTap?: (x: number, y: number) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [on, setOn] = useState(Boolean(first)), src = useShot(shot, on, first), lk = JSON.stringify(look);
  useEffect(() => { if (on || !ref.current) return; const eye = new IntersectionObserver((l) => l.some((x) => x.isIntersecting) && setOn(true), { rootMargin: "120px" }); eye.observe(ref.current); return () => eye.disconnect(); }, [on]);
  useEffect(() => { const g = ref.current?.getContext("2d"); if (!g || !src) return; const im = g.createImageData(SW, SH); paintTake(im.data, src, { lines: FULL, tint: NONE, mode: "cartolina", seed: shot.seed, ...(JSON.parse(lk) as Partial<Look>) }), g.putImageData(im, 0, 0); }, [src, lk, shot.seed]);
  const tap = onTap && ((e: PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); onTap(((e.clientX - r.left) / r.width) * SW, ((e.clientY - r.top) / r.height) * SH); });
  return <canvas ref={ref} width={SW} height={SH} className={`sl-pic ${src ? "" : "wait"} ${className}`} style={{ width: SW * k }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} onPointerDown={tap} />;
});
/** Com'è arrivata, tolto quello che si è già raddrizzato. */
export const lookAt = (t: Take, o: { mode?: ModeId; slant?: number; shift?: number } = {}): Partial<Look> => ({ lines: t.lines, tint: t.tint, narrow: t.narrow, mode: t.mode, seed: t.at % 9973, ...(t.fixed ? {} : { guess: o.mode ?? t.opts[0], slant: t.slant - (o.slant ?? 0), shift: t.shift - (o.shift ?? 0) }) });
export const TakePic = ({ t, k = 0.5, first }: { t: Take; k?: number; first?: boolean }) => { const lk = useMemo(() => lookAt(t), [t]); return <Screen shot={t.shot} look={lk} k={k} first={first} />; };
export const fromOf = (v: SlowView, t: Take): string => { if (t.pal) return v.pals.find((p) => p.id === t.pal)?.name ?? "un corrispondente"; if (t.by) return t.by; const s = v.stations.find((x) => x.id === t.st); return s ? s.call || "senza nominativo" : "chissà chi"; };
/** Che cosa si vede, in due parole. */
export function tell(t: Take): string { const s = t.shot.s; if (t.about) return t.about; if (s.k === "tema") return THEMES[s.id][1]; if (s.k === "cartello") return `${FIGURES[s.sign.figure][0]}: «${LINES[s.sign.line]}»`; if (s.k === "robot") return "un robot, in posa"; if (s.k === "stanza") return "una stanza"; if (s.k === "pagina") return "una pagina di cifre"; return s.pic.pet ? petName(s.pic.pet) : MAINS[s.pic.main ?? "libro"]; }
export const Marks = ({ t }: { t: Take }) => { const n = score(t.lines); return <small className={n >= 70 ? "t-green" : n >= 45 ? "t-amber" : "dim"}>{`${n} su cento`}</small>; };
export const Station = ({ s, k = 1 }: { s: StCard; k?: number }) => { const id = useMemo(() => JSON.stringify({ seed: s.seed, kind: s.kind, call: s.call, grade: s.grade, on: s.state === "in onda" }), [s]); return <Tiny w={ST_W} h={ST_H} k={k} paint={drawStation} id={id} />; };
export const Rare = ({ g }: { g: Grade }) => <small style={{ color: GRADES[g].color }}>{GRADES[g].label}</small>;

/** Il nome di una casella delle serie. */
export function keyName(k: string): string {
  if (k === "patch") return "un pezzo rifatto"; if (k === "under") return "un'altra figura, sotto"; const [a, b] = [k.slice(0, k.indexOf(":")), k.slice(k.indexOf(":") + 1)];
  if (a in SPECIES) return SPECIES[a as Species].coats[+b] ?? b;
  switch (a) {
    case "t": return THEMES[b as ThemeId][1]; case "m": return MODES[b as ModeId].label; case "da": return KINDS[b as KindId].label; case "su": return TOPICS[b as TopicId]; case "g": return GRADES[+b as Grade].label; case "f": return FRAMES[b as FrameId]; case "c": return b;
    case "b": return SHOPS[b as ShopKind].name; case "o": return MAINS[b as MainId]; case "su-un": return SET_NAME[b as SetId]; case "pet": return SPECIES[b as Species].label; case "r": return READS[b as ReadId].label; case "z": return ZONES[b]!;
    case "gen": return ["l'originale", "copiata una volta", "copiata due volte", "copiata tre volte"][+b]!; case "cielo": case "strada": { const w = b in PARTS ? PARTS[b as Part] : WEATHER[b as Weather]; return a === "cielo" ? `${"cielo"}: ${w}` : `${"strada"}: ${w}`; }
  }
  return b;
}
export const Empty = ({ go, title, text }: { go: P["go"]; title: string; text: string }) => <section className="rg-sheet"><b>{title}</b><p className="dim">{text}</p><button className="btn primary" onClick={() => go("ritrovo")}>Vai alla radio</button></section>;
export const Pills = <T extends string>({ all, on, pick, label }: { all: readonly (readonly [T, string])[]; on: T; pick: (t: T) => void; label: string }) => <span className="rg-pills" role="group" aria-label={label}>{all.map(([k, l]) => <button key={k} className={`btn small ${on === k ? "on" : ""}`} aria-pressed={on === k} onClick={() => pick(k)}>{l}</button>)}</span>;
