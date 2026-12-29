// I ricordi di chi c'era prima, il diario, i biglietti, e l'album di tutto quello che è passato dal banco.
import { useState } from "react";
import { BONDS, GRADES, MEMS, NOTES, PARTS, PART_IDS, partsIn, QUIRKS, QUIRK_IDS, RELICS, SLOTS, SLOT_IDS, TALE_WAYS } from "../../../shared/robot.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { drawMem, drawRelic, ME_H, ME_W, memKey, RE_H, RE_W } from "../robot-room.ts";
import { Bust, Part, PieceCard, type P } from "./RobotBits.tsx";
import { Tiny } from "./Travel.tsx";
import { RAW } from "../i18n.ts";

const day = (ms: number) => new Date(ms).toLocaleDateString(NUM_LOCALE, { day: "numeric", month: "short" });
export function Memories({ v, act, says }: P) {
  const [pick, setPick] = useState<number | null>(v.mems.length ? v.mems.length - 1 : null), [all, setAll] = useState(false), [tale, setTale] = useState<{ says: string; piece: Parameters<typeof PieceCard>[0]["p"] | null } | null>(null);
  if (!v.open) return <p className="dim">Chi è ancora spento non ricorda. Oppure non può dirlo.</p>;
  return (
    <>
      {says}
      <p className="dim">{v.mems.length ? `I pezzi hanno vissuto con qualcuno prima di stare insieme. Ogni tanto a ${v.name} torna in mente qualcosa: ${v.mems.length} su ${MEMS}.` : "I pezzi hanno vissuto con qualcuno prima di stare insieme. I ricordi tornano nei posti bui, e a spasso."}</p>
      {tale ? <section className="rg-sheet rb-back"><p>{tale.says}</p>{tale.piece ? <PieceCard p={tale.piece} /> : null}</section> : v.tale === "pronto" ? <section className="rg-sheet rb-back"><b>I dodici ricordi stanno in fila</b><p>Raccontano di un robot di nome Tredici, di un laboratorio, e di una bambina che adesso ha sessant'anni e una cartoleria. Che cosa ne fai?</p>{TALE_WAYS.map(([id, t]) => <button key={id} className="btn" onClick={() => void act("tale", { opt: id }).then((r) => { if (r) sfx.robot("ricordo"), setTale({ says: r.says, piece: r.piece ?? null }); })}>{t}</button>)}</section> : null}
      {pick !== null && v.mems.length ? <figure className="rb-mem"><Tiny w={ME_W} h={ME_H} k={2} paint={drawMem} id={memKey(v.mems[pick]!, true)} /><figcaption>{v.memText[pick]}</figcaption></figure> : null}
      <ul className="rb-mems">{Array.from({ length: MEMS }, (_, i) => { const k = v.mems.indexOf(i); return <li key={i}><button disabled={k < 0} className={k >= 0 && k === pick ? "on" : ""} aria-label={k < 0 ? "Un ricordo che manca" : `Ricordo ${i + 1}`} onClick={() => (sfx.robot("ricordo", i), setPick(k))}><Tiny w={ME_W} h={ME_H} k={0.75} paint={drawMem} id={memKey(i, k >= 0)} /></button></li>; })}</ul>
      <section><span className="label">Il suo diario</span>{v.diary.length ? <ul className="rb-diary">{v.diary.slice(0, all ? 40 : 6).map((d, i) => <li key={i}><small className="faint">{day(d.at)}</small><span>{d.text}</span></li>)}</ul> : <p className="dim">La prima pagina è bianca.</p>}{v.diary.length > 6 && !all ? <button className="btn small" onClick={() => setAll(true)}>Le pagine prima</button> : null}</section>
      <section><span className="label">{`Biglietti trovati: ${v.notes.length} su ${NOTES.length}`}</span>{v.notes.length ? <ul className="rb-notes">{v.notes.map((n) => <li key={n}>{n}</li>)}</ul> : <p className="dim">Li ha scritti qualcuno, per qualcun altro. Lui li raccoglie lo stesso.</p>}</section>
    </>
  );
}
export function Album({ v }: P) {
  const seen = new Set(v.seen), [pick, setPick] = useState<number | null>(null), n = (k: string) => (v.book[k] ?? 0).toLocaleString(NUM_LOCALE);
  return (
    <>
      <dl className="rg-tiles small rb-num"><div><dt>posti visitati</dt><dd>{n("giri")}</dd></div><div><dt>comandi eseguiti</dt><dd>{n("mosse")}</dd></div><div><dt>pezzi trovati</dt><dd>{n("pezzi")}</dd></div><div><dt>incontri della Lega</dt><dd>{n("incontri")}</dd></div><div><dt>vinti</dt><dd>{n("vinti")}</dd></div><div><dt>guardie</dt><dd>{n("guardia")}</dd></div><div><dt>vedette</dt><dd>{n("vedetta")}</dd></div><div><dt>visite</dt><dd>{n("visita")}</dd></div><div><dt>consegne</dt><dd>{n("consegne")}</dd></div><div><dt>passeggiate</dt><dd>{n("passeggiata")}</dd></div></dl>
      <section><span className="label">{`La mensola: ${v.relics.length} su ${RELICS.length}`}</span><p className="rb-relic">{pick === null ? "Non servono a niente. Li tiene in fila lo stesso." : RELICS[pick]}</p><ul className="rb-relics">{RELICS.map((r, i) => { const own = v.relics.includes(i); return <li key={r}><button disabled={!own} className={pick === i ? "on" : ""} title={own ? r : undefined} aria-label={own ? r : "Un cimelio che manca"} onClick={() => (sfx.robot("tasto"), setPick(i))}><Tiny w={RE_W} h={RE_H} k={2} paint={drawRelic} id={`${i}|${own ? 1 : 0}`} /></button></li>; })}</ul></section>
      <section><span className="label">{`I pezzi: ${v.seen.length} su ${PART_IDS.length}`}</span>{SLOT_IDS.map((s) => <div key={s} className="rb-shelf"><small className="faint">{SLOTS[s]}</small><ul>{partsIn(s).map((k) => <li key={k} className={seen.has(k) ? "" : "no"} title={seen.has(k) ? PARTS[k].note : undefined}>{seen.has(k) ? <Part p={{ part: k, coat: "latta", grade: 3, worn: 0 }} /> : <span className="rb-hole" aria-hidden="true">?</span>}<small>{seen.has(k) ? PARTS[k].label : "mai visto"}</small></li>)}</ul></div>)}</section>
      <section><span className="label">{`I difetti: ${v.quirks.length} su ${QUIRK_IDS.length}`}</span><ul className="rb-quirks">{QUIRK_IDS.map((q) => <li key={q} className={v.quirks.includes(q) ? "" : "no"}><b>{v.quirks.includes(q) ? QUIRKS[q].label : "???"}</b>{v.quirks.includes(q) ? <><small className="dim">{QUIRKS[q].note}</small><small className="t-green">{QUIRKS[q].perk}</small></> : null}</li>)}</ul><p className="faint"><span>Quanto è raro un pezzo: </span>{([1, 2, 3, 4, 5] as const).map((g) => <span key={g} className="rb-gr" style={{ color: GRADES[g].color }}>{GRADES[g].label}</span>)}</p></section>
      {v.friends.length ? <section><span className="label">I robot degli altri</span><ul className="rb-friends">{v.friends.map((f) => <li key={f.owner}><Bust s={f.shape} /><b>{f.name}</b><small className="dim">{f.type}</small><small className="faint" {...RAW}>{f.owner}</small><small className="t-cyan">{BONDS[f.bond]![1]}</small></li>)}</ul></section> : null}
    </>
  );
}
