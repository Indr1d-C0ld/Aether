// I pezzi in comune del banco: le figure degli apparecchi, la scena che si muove con i punti toccabili sopra, le stelle.
import { hush, hushClock, hushLeave } from "../hush.ts";
import { useEffect, useRef, type ReactNode } from "react";
import { modelById, type BenchReply, type BenchView, type Client, type Gem, type UnitView } from "../../../shared/bench.ts";
import { DH, DW, drawGadget, type Look } from "../bench-devices.ts";
import { ICON_H, ICON_W, drawItem, type HubSpot } from "../bench-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { openPerson } from "../doors.ts";
import { FaceImg, Tiny, Until } from "./Bits.tsx";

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

