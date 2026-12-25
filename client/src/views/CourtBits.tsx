// I pezzi in comune del tribunale: le icone, le persone, la giuria, gli atti.
import type { ReactNode } from "react";
import { TEMPERS } from "../../../shared/crowd.ts";
import { JUDGES, LAWYERS, MOOD_WORD, TASTE, TONES, TO_WIN, type CourtReply, type CourtView, type DocView, type JudgeId, type JurorView, type LawyerId, type Tone, type Who } from "../../../shared/court.ts";
import { drawCourtIcon, IC } from "../court-art.ts";
import { FaceImg, openPerson } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Tiny } from "./Travel.tsx";

export type Act = (cmd: string, more?: Record<string, unknown>) => Promise<CourtReply | null>;
export type TbTab = "corridoio" | "causa" | "bacheca" | "giuria" | "registro";
export type P = { v: CourtView; act: Act; says: ReactNode; ctx: DeckCtx; go: (t: TbTab) => void; open: (id: string | null) => void };
export const Ico = ({ id, k = 1 }: { id: string; k?: number }) => <Tiny w={IC} h={IC} k={k} paint={drawCourtIcon} id={id} />;
export const temperName = (id: string) => TEMPERS.find((t) => t.id === id)?.label ?? id;

export const Person = ({ w, note, big }: { w: Who; note?: ReactNode; big?: boolean }) => (
  <button className={`ph-who ${big ? "big" : ""}`} disabled={!w.id} onClick={() => openPerson(w.id)}>
    {w.id ? <FaceImg face={w.face} size={big ? 128 : 64} /> : <span className="ce-face none" aria-hidden="true">?</span>}
    <span><b>{w.name}</b>{w.trade ? <small className="dim">{w.trade}</small> : null}{note}</span>
  </button>
);
export const Judge = ({ id }: { id: JudgeId }) => {
  const j = JUDGES[id];
  return (
    <div className="tb-official">
      <FaceImg face={{ id, sex: j.sex }} />
      <span><small className="faint">giudice</small><b>{j.name}</b><small className="dim">{j.about}</small><span className="rf-row"><span className="chip green">{`gradisce: ${TONES[j.loves].label.toLowerCase()}`}</span><span className="chip red">{`non sopporta: ${TONES[j.hates].label.toLowerCase()}`}</span></span></span>
    </div>
  );
};
export const Lawyer = ({ id, wins, note }: { id: LawyerId; wins?: number; note?: ReactNode }) => {
  const l = LAWYERS[id];
  return (
    <span className="tb-official">
      <FaceImg face={{ id, sex: l.sex }} />
      <span><b>{l.name}</b><small className="dim">{l.tag}</small>{wins ? <small className="faint">{wins === 1 ? "una vittoria insieme" : `${wins} vittorie insieme`}</small> : null}{note}</span>
    </span>
  );
};
const MOOD_TONE = ["red", "amber", "", "green", "green"];
/** I sette: faccia, umore, e il carattere se si conosce. */
export function Jury({ l, live, pick }: { l: JurorView[]; live?: boolean; pick?: (i: number) => void }) {
  return (
    <div className="tb-jury">
      {l.map((j, i) => (
        <button key={j.who.id} className={live ? `m${j.mood + 2}` : ""} title={pick ? `Ricusa ${j.who.name}` : j.who.name} onClick={() => (pick ? pick(i) : openPerson(j.who.id))}>
          <FaceImg face={j.who.face} />
          <b>{j.who.name}</b>
          <small className={j.temper ? "t-cyan" : "faint"}>{j.temper ? temperName(j.temper) : "carattere ignoto"}</small>
          {live ? <small className={MOOD_TONE[j.mood + 2] ? `t-${MOOD_TONE[j.mood + 2]}` : "dim"}>{MOOD_WORD[j.mood + 2]}{j.lean !== null ? ` (${j.lean > 0 ? "+" : ""}${j.lean})` : ""}</small> : null}
        </button>
      ))}
    </div>
  );
}
/** Quanti, fra quelli di cui si conosce il carattere, gradirebbero un tono. */
export function toneNote(l: JurorView[], t: Tone): string {
  const known = l.filter((j) => j.temper);
  if (!known.length) return "non sai che cosa piace a questa giuria";
  const yes = known.filter((j) => TASTE[j.temper!]?.likes.includes(t)).length, no = known.filter((j) => TASTE[j.temper!]?.hates === t).length;
  return `piace a ${yes}, dà fastidio a ${no}`;
}
export function Docs({ l, sel, onPick }: { l: DocView[]; sel?: string | null; onPick?: (id: string) => void }) {
  return (
    <div className="tb-docs">
      {l.map((d) => (
        <button key={d.id} disabled={d.out || !onPick} className={`${sel === d.id ? "on" : ""} ${d.star ? "star" : ""} ${d.out ? "out" : ""}`} aria-pressed={onPick ? sel === d.id : undefined} onClick={() => onPick?.(d.id)}>
          <Ico id={`d:${d.kind}`} k={2} />
          <span><b>{d.title}</b>{d.star ? <small className="t-amber">segnato: serve</small> : null}{d.out ? <small className="faint">messo da parte</small> : <span className="tb-doc">{d.text}</span>}</span>
        </button>
      ))}
    </div>
  );
}
export const votesWord = (n: number) => (n >= TO_WIN ? `${n} voti su 7: per ora si vince` : `${n} voti su 7: ne servono ${TO_WIN}`);
export const Grade = ({ n }: { n: number }) => <span className={`chip ${n === 3 ? "red" : n === 2 ? "amber" : "green"}`}>{["facile", "così così", "difficile"][n - 1]}</span>;
export const Stars3 = ({ n }: { n: number }) => <span className="t-amber bn-stars" role="img" aria-label={n === 1 ? "una stella su tre" : `${n} stelle su tre`}>{"★".repeat(n) + "☆".repeat(3 - n)}</span>;
