// Le cose che le pagine del robot hanno in comune: un pezzo, il ritratto, le doti.
import type { ReactNode } from "react";
import { COATS, GRADES, PARTS, QUIRKS, SLOTS, STATS, STAT_IDS, type Piece, type RobReply, type RobView, type Shape, type Specs, type Stats } from "../../../shared/robot.ts";
import { drawPiece, drawPortrait, PI_H, PI_W, PO_H, PO_W } from "../robot-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type RbTab = "casa" | "banco" | "esplora" | "lega" | "ricordi" | "album";
export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<RobReply | null>;
export type P = { v: RobView; act: Act; says: ReactNode; go: (t: RbTab) => void; ctx: DeckCtx; off: number };
export const Part = ({ p, k = 1 }: { p: Pick<Piece, "part" | "coat" | "grade" | "worn">; k?: number }) => <Tiny w={PI_W} h={PI_H} k={k} paint={drawPiece} id={`${p.part}|${p.coat}|${p.grade}|${p.worn}|1`} />;
export const Bust = ({ s, k = 1, label }: { s: Shape; k?: number; label?: string }) => <Tiny w={PO_W} h={PO_H} k={k} paint={drawPortrait} id={JSON.stringify(s)} label={label} />;
export const Grade = ({ p }: { p: Pick<Piece, "grade"> }) => <small style={{ color: GRADES[p.grade].color }}>{GRADES[p.grade].label}</small>;
/** Le doti in sei barre; con `was` si vede che cosa cambierebbe. */
export function Bars({ s, was }: { s: Stats; was?: Stats }) {
  return (
    <dl className="rb-bars">
      {STAT_IDS.map((k) => { const d = was ? s[k] - was[k] : 0; return (
        <div key={k} title={STATS[k].note}>
          <dt>{STATS[k].label}</dt>
          <dd><span className="rb-bar" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={i < s[k] ? { background: STATS[k].color } : undefined} className={was && i >= Math.min(s[k], was[k]) && i < Math.max(s[k], was[k]) ? "mv" : ""} />)}</span><b>{s[k]}</b>{d ? <small className={d > 0 ? "t-green" : "t-red"}>{d > 0 ? `+${d}` : `−${-d}`}</small> : null}</dd>
        </div>
      ); })}
    </dl>
  );
}
export const Load = ({ s }: { s: Specs }) => <p className="dim rb-load"><span>{`Pesa ${s.weight} chili`}</span><span>{`carica per ${s.juice} mosse`}</span><span>{`tiene a mente ${s.slots} comandi`}</span>{s.dry ? <span className="t-cyan">non teme l'acqua</span> : null}{s.jump ? <span className="t-green">sa saltare</span> : null}{s.over ? <span className="t-red">{s.over === 1 ? "un chilo di troppo: cammina peggio" : `${s.over} chili di troppo: cammina peggio`}</span> : null}</p>;
/** La scheda di un pezzo. */
export function PieceCard({ p, children }: { p: Piece; children?: ReactNode }) {
  const d = PARTS[p.part];
  return (
    <section className="rg-sheet ob-gear rb-piece">
      <Part p={p} k={2} />
      <span>
        <span className="spread"><b>{d.label}</b><Grade p={p} /></span>
        <small className="faint">{SLOTS[d.slot]}</small>
        <p className="dim">{d.note}</p>
        <small className="rb-facts"><span>{COATS[p.coat][0]}</span><span>{`${d.w} kg`}</span><span className={p.worn >= 60 ? "t-red" : p.worn >= 30 ? "t-amber" : "t-green"}>{p.worn >= 100 ? "rotto" : p.worn ? `consumato al ${p.worn}%` : "a posto"}</span></small>
        {p.quirk && p.known ? <p className="rb-quirk"><b>{QUIRKS[p.quirk].label}</b><span className="t-amber">{QUIRKS[p.quirk].note}</span><span className="t-green">{QUIRKS[p.quirk].perk}</span></p> : null}
        {children}
      </span>
    </section>
  );
}
