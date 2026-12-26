// Le cose che le pagine delle stazioni di numeri hanno in comune: la cartolina, la scelta della rete, le ore universali.
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { DAY, GRADES, LANGS, FORMATS, turnOf, dayOf, type NetCard, type NumReply, type NumView, type Sheet } from "../../../shared/numbers.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { drawNet, NC_H, NC_W } from "../numbers-card.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type NuTab = "ascolto" | "schede" | "calendario" | "carta" | "tavolo" | "archivio";
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<NumReply | null>;
export type P = { v: NumView; act: Act; says: ReactNode; go: (t: NuTab, net?: string) => void; ctx: DeckCtx; off: number; sel: string | null; pick: (id: string) => void; hush: () => void };
export const khz = (n: number) => `${n.toLocaleString(NUM_LOCALE)} kHz`;
/** Il turno, in ore universali: sono le stesse per tutti gli ascoltatori. */
export const turnAt = (t: number) => `${String(Math.floor(t / 3)).padStart(2, "0")}:${String((t % 3) * 20).padStart(2, "0")}`;
export const dayName = (d: number, long = false) => new Date(d * DAY).toLocaleDateString(NUM_LOCALE, { timeZone: "UTC", weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" });
export const utcNow = (off: number) => ({ day: dayOf(Date.now() + off), turn: turnOf(Date.now() + off) });
export const Postcard = ({ n, k = 1 }: { n: NetCard; k?: number }) => { const id = useMemo(() => JSON.stringify({ seed: n.seed, format: n.format, voice: n.voice, lang: n.lang, tool: n.tool, grade: n.grade, owner: n.owner, code: n.code, city: Boolean(n.city), state: n.state }), [n]); return <Tiny w={NC_W} h={NC_H} k={k} paint={drawNet} id={id} label={n.name} />; };
export const Rare = ({ n }: { n: NetCard }) => (n.grade ? <small style={{ color: GRADES[n.grade].color }}>{GRADES[n.grade].label}</small> : <small className="faint">da schedare</small>);
/** Il foglio: dieci gruppi, con un puntino dove una cifra si è persa. */
export const Groups = ({ s }: { s: Pick<Sheet, "groups"> }) => <p className="nu-groups">{s.groups.map((g, i) => <span key={i}>{g}</span>)}</p>;
/** Su quale rete si lavora: vale per calendario, carta e tavolo. */
export function Choose({ v, sel, pick, note }: P & { note: (n: NetCard) => string | null }) {
  const box = useRef<HTMLUListElement>(null);
  // chi arriva da un'altra pagina trova la sua rete già in vista, e la rete scelta non resta mai tagliata
  useEffect(() => { const u = box.current, b = u?.querySelector<HTMLElement>("button.on"); if (!u || !b) return; const x = b.offsetLeft - u.offsetLeft; if (x < u.scrollLeft || x + b.offsetWidth > u.scrollLeft + u.clientWidth) u.scrollLeft = x - 60; }, [sel]);
  return <ul ref={box} className="nu-choose" aria-label="Le reti nel cassetto">{v.nets.map((n) => { const q = note(n); return <li key={n.id}><button className={sel === n.id ? "on" : ""} aria-pressed={sel === n.id} onClick={() => (sfx.numbers("foglio"), pick(n.id))}><Postcard n={n} k={0.6} /><span><b>{n.name}</b>{q ? <small className="t-amber">{q}</small> : <small className="faint">{n.code}</small>}</span></button></li>; })}</ul>;
}
export const Nothing = ({ go }: P) => <section className="rg-sheet"><b>Il cassetto è vuoto</b><p className="dim">Prima serve una voce che legge numeri. Si trova girando la manopola, e di solito quando si stava per smettere.</p><button className="btn primary" onClick={() => go("ascolto")}>Vai alla radio</button></section>;
export const about = (n: NetCard) => (n.format && n.lang ? `${FORMATS[n.format].label} · ${LANGS[n.lang].label}` : "mai schedata");
