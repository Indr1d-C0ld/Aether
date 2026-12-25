// I pezzi in comune della radio pirata.
import type { ReactNode } from "react";
import { GENRES, SHOWS, type Disc, type Genre, type OnAirReply, type OnAirView, type ShowId } from "../../../shared/onair.ts";
import { COVER, drawCover, drawShow, OI } from "../onair-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<OnAirReply | null>;
export type OaTab = "studio" | "palinsesto" | "redazione" | "posta" | "dischi" | "segnale" | "stazioni" | "registro";
export type P = { v: OnAirView; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: OaTab) => void; discs: Disc[] };
export const ShowImg = ({ id, k = 1 }: { id: ShowId; k?: number }) => <Tiny w={OI} h={OI} k={k} paint={drawShow} id={id} />;
export const CoverImg = ({ d, k = 2 }: { d: Disc; k?: number }) => <Tiny w={COVER} h={COVER} k={k} paint={drawCover} id={`${d.id}:${d.g}:${d.rare}`} label={d.title} />;
export const Dot = ({ g }: { g: Genre }) => <i className="oa-dot" style={{ background: GENRES[g].color }} aria-hidden="true" />;
export const What = ({ s, g }: { s: ShowId; g: Genre }) => <span className="oa-what"><ShowImg id={s} /><b>{SHOWS[s].label}</b><small className="dim"><Dot g={g} />{GENRES[g].label}</small></span>;
export const h2 = (h: number) => String(h).padStart(2, "0");
