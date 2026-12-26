// I pezzi in comune delle identità: le icone, la tessera, il sospetto, la solidità.
import type { ReactNode } from "react";
import { DOCS, JOBS, OUTFITS, TRICKS, doubtWord, solidWord, type AliasReply, type AliasView, type AliasView2, type Guise, type Who } from "../../../shared/alias.ts";
import { AIC, drawAliasIcon } from "../alias-art.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<AliasReply | null>;
export type DvTab = "camerino" | "fascicolo" | "uscite" | "facce" | "registro";
export type P = { v: AliasView2; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: DvTab) => void; who: string | null; pick: (id: string) => void; create: () => void };
export const Ico = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={AIC} h={AIC} k={k} paint={drawAliasIcon} id={id} />;
export const Bar = ({ n, tone, label }: { n: number; tone: string; label: string }) => <span className="dv-bar" role="img" aria-label={label}><i style={{ width: `${Math.max(0, Math.min(100, n))}%`, background: `var(--${tone})` }} /></span>;
export const doubtTone = (n: number) => (n >= 75 ? "red" : n >= 25 ? "amber" : "green");
/** Solidità e sospetti, con le parole giuste. */
export const Meters = ({ x }: { x: AliasView }) => (
  <span className="dv-meters">
    <span><small className="faint">{`solidità ${x.solid}`}</small><Bar n={x.solid} tone="cyan" label={`Solidità ${x.solid} su 100`} /><small className="t-cyan">{solidWord(x.solid)}</small></span>
    <span><small className="faint">{`sospetti ${x.doubt}`}</small><Bar n={x.doubt} tone={doubtTone(x.doubt)} label={`Sospetti ${x.doubt} su 100`} /><small className={`t-${doubtTone(x.doubt)}`}>{doubtWord(x.doubt)}</small></span>
  </span>
);
export const Look = ({ g }: { g: Guise }) => <span className="dv-look"><Ico id={`t:${g.trick}`} /><small className="dim">{TRICKS[g.trick].label}</small><Ico id={`s:${g.outfit}`} /><small className="dim">{OUTFITS[g.outfit].label}</small></span>;
/** La tessera: faccia, nome, mestiere. */
export const Card = ({ x, on, onClick }: { x: AliasView; on?: boolean; onClick: () => void }) => (
  <button className={`dv-card ${x.worn ? "worn" : ""} ${on ? "on" : ""} ${x.burning ? "burn" : ""}`} aria-pressed={on} onClick={onClick}>
    <span className="dv-card-top"><FaceImg face={x.face} size={64} /><span><b>{x.name}</b><small style={{ color: JOBS[x.job].color }}><Ico id={`j:${x.job}`} />{JOBS[x.job].label}</small><small className="faint">{DOCS[x.docs]!.label}</small></span></span>
    <Meters x={x} />
    <span className="rf-row">{x.burning ? <span className="chip red">sta bruciando</span> : null}{x.worn ? <span className="chip green">addosso</span> : null}{x.risks.length ? <span className="chip amber">{x.risks.length === 1 ? "un filo rosso" : `${x.risks.length} fili rossi`}</span> : null}{x.habitDone || x.burning ? null : <span className="chip">abitudine da fare</span>}</span>
  </button>
);
export const WhoBtn = ({ w, note, big }: { w: Who; note?: ReactNode; big?: boolean }) => (
  <button className={`ph-who ${big ? "big" : ""}`} onClick={() => openPerson(w.id)}><FaceImg face={w.face} size={big ? 128 : 64} /><span><b>{w.name}</b><small className="dim">{w.trade}</small>{note}</span></button>
);
