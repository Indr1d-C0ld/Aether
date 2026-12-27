// Le cose che le pagine del traffico hanno in comune: la figurina, il grado, i nomi delle caselle, le distanze.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { DOODLES, FAMS, GRADES, JOBS, LIVERIES, modelById, opById, READS, VERDICTS, type Blip, type FamId, type Grade, type JobId, type Livery, type LiveryId, type ReadId, type TrafficReply, type TrafficView, type VerdictId } from "../../../shared/traffic.ts";
import { drawFace, TH_H, TH_W } from "../traffic-sky.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type TfTab = "schermo" | "finestra" | "quaderno" | "indagini" | "tetti" | "archivio";
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<TrafficReply | null>;
export type P = { v: TrafficView; act: Act; says: ReactNode; go: (t: TfTab, id?: string) => void; ctx: DeckCtx; off: number; sel: string | null; pick: (id: string | null) => void; hush: () => void; at: number };
export const num = (n: number) => Math.round(n).toLocaleString(NUM_LOCALE);
export const when = (ms: number) => new Date(ms).toLocaleString(NUM_LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const dayOnly = (ms: number) => new Date(ms).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short", year: "numeric" });
const WINDS = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
export const toward = (deg: number) => WINDS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]!;
export const kmOf = (b: Pick<Blip, "x" | "y">) => Math.hypot(b.x, b.y);
export const sideOf = (b: Pick<Blip, "x" | "y">) => toward((Math.atan2(b.x, b.y) * 180) / Math.PI);

/** Vero finché quell'ora non è passata: al momento giusto la pagina se ne accorge da sola. */
export function useBusy(until: number, off: number): boolean { const [, beat] = useState(0), left = until - Date.now() - off; useEffect(() => { if (left <= 0 || left > 3_600_000) return; const t = window.setTimeout(() => beat((n) => n + 1), left + 60); return () => window.clearTimeout(t); }, [until, off]); return left > 0; }
export const Face = ({ model, livery, seed, grade = 1, k = 1, label }: { model: string | null; livery: Livery | null; seed: string; grade?: number; k?: number; label?: string }) => { const id = useMemo(() => JSON.stringify({ model, livery, seed, grade }), [model, livery, seed, grade]); return <Tiny w={TH_W} h={TH_H} k={k} paint={drawFace} id={id} label={label} />; };
export const Rare = ({ g }: { g: Grade }) => <small className="tf-rare" style={{ color: GRADES[g].color }}><span aria-hidden="true">{"◆".repeat(g)}</span>{` ${GRADES[g].label}`}</small>;
export const Empty = ({ go, title, text }: { go: P["go"]; title: string; text: string }) => <section className="rg-sheet"><b>{title}</b><p className="dim">{text}</p><button className="btn primary" onClick={() => go("schermo")}>Vai allo schermo</button></section>;
export const Pills = <T extends string>({ all, on, pick, label }: { all: readonly (readonly [T, string])[]; on: T; pick: (t: T) => void; label: string }) => <span className="rg-pills" role="group" aria-label={label}>{all.map(([k, l]) => <button key={k} className={`btn small ${on === k ? "on" : ""}`} aria-pressed={on === k} onClick={() => pick(k)}>{l}</button>)}</span>;
/** Come si chiama, o come si può chiamare finché non lo si sa. */
export const nameOf = (b: Blip) => b.fast ?? (b.name || (b.code ? b.code.toUpperCase() : b.silent ? "Ha smesso di parlare" : "Un segnale senza nome"));

const HOURS = ["fra mezzanotte e le quattro", "fra le quattro e le otto", "fra le otto e mezzogiorno", "fra mezzogiorno e le quattro", "fra le quattro e le otto di sera", "fra le otto e mezzanotte"], ZONE: Record<string, string> = { eu: "Europa", na: "Nordamerica", sa: "Sudamerica", af: "Africa", as: "Asia", oc: "Oceania" };
/** Il nome di una casella delle serie. */
export function keyName(k: string): string {
  const i = k.indexOf(":"), a = k.slice(0, i), b = k.slice(i + 1);
  switch (a) {
    case "m": return modelById.get(b)?.name ?? b; case "o": return opById.get(b)?.name ?? b; case "l": return LIVERIES[b as LiveryId]; case "d": return `costruito negli anni ${b}`; case "j": return JOBS[b as JobId].label; case "g": return GRADES[+b as Grade].label; case "h": return HOURS[+b]!; case "w": return WEATHER[b as Weather]; case "f": return FAMS[b as FamId].label; case "r": return READS[b as ReadId].label; case "v": return VERDICTS[b as VerdictId].label; case "dis": return DOODLES[b]!.label; case "z": return ZONE[b]!;
  }
  return b;
}
