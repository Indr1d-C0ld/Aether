// I pezzi in comune del centralino.
import type { ReactNode } from "react";
import { AIMS, DESKS, MASKS, type AimId, type BeatKind, type CallsReply, type CallsView, type DeskId, type EndKind, type MaskId } from "../../../shared/calls.ts";
import { drawCallIcon, IC } from "../calls-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<CallsReply | null>;
export type CeTab = "quadro" | "chiama" | "incarichi" | "voci" | "stanza" | "registro";
export type P = { v: CallsView; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: CeTab) => void; /** apre «Chiama» con qualcosa già scelto */ dial: (pid: string, mask?: MaskId | null, aim?: AimId | null) => void };
const Icon = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={IC} h={IC} k={k} paint={drawCallIcon} id={id} />;
export const MaskImg = ({ id, k }: { id: MaskId; k?: number }) => <Icon id={`m:${id}`} k={k} />;
export const AimImg = ({ id, k }: { id: AimId; k?: number }) => <Icon id={`a:${id}`} k={k} />;
export const BeatImg = ({ id, k }: { id: BeatKind; k?: number }) => <Icon id={`b:${id}`} k={k} />;
export const DeskImg = ({ id, k }: { id: DeskId; k?: number }) => <Icon id={`d:${id}`} k={k} />;
export const MaskTag = ({ id }: { id: MaskId }) => <span className="oa-what"><MaskImg id={id} /><span>{MASKS[id].label}</span></span>;
export const AimTag = ({ id }: { id: AimId }) => <span className="oa-what"><AimImg id={id} /><span>{AIMS[id].label}</span></span>;
export const END_WORD: Record<EndKind, string> = { pulito: "Riagganciato con grazia", brusco: "Riagganciato di colpo", smascherato: "Voce smascherata", stanco: "Ha salutato e chiuso", segreteria: "Segreteria" };
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
void DESKS;
