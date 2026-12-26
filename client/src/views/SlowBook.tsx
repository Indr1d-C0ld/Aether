// L'archivio: le stazioni e da dove trasmettono, i casi veri, i conti e il quaderno.
import { useState } from "react";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { FLAWS, KINDS, MODES, RANKS, RULES, type CaseCard, type StCard } from "../../../shared/slow.ts";
import { sfx } from "../audio.ts";
import { drawMap, mapX, mapY, NM_H, NM_W } from "../numbers-map.ts";
import { CASE_IDS, drawCase, ST_H, ST_W } from "../slow-room.ts";
import { Live } from "./BenchBits.tsx";
import { openPerson } from "./Crowd.tsx";
import { turnAt } from "./NumbersBits.tsx";
import { khz, Rare, Station, useBusy, when, type P } from "./SlowBits.tsx";
import { Tiny, Until } from "./Travel.tsx";

export const CaseSheet = ({ c, fresh = false }: { c: CaseCard; fresh?: boolean }) => (
  <section className="nu-case"><Tiny w={ST_W} h={ST_H} k={2} paint={drawCase} id={`${c.id}|1`} /><div>{fresh ? <small className="nu-new">una busta nuova, nei faldoni</small> : null}<span className="spread"><b>{c.title}</b><small>{c.years}</small></span>
    <dl><dt>Che cosa si sa</dt><dd>{c.known}</dd><dt>Che cosa si crede</dt><dd>{c.thought}</dd><dt>Che cosa resta aperto</dt><dd>{c.never}</dd></dl><a href={c.url} target="_blank" rel="noreferrer noopener">La fonte</a></div></section>
);
export function Book(p: P) {
  const { v, says } = p, [on, setOn] = useState<string | null>(null), [st, setSt] = useState<string | null>(v.takes.find((t) => t.id === p.sel)?.st ?? v.stations[0]?.id ?? null), c = v.cases.find((x) => x.id === on), s = v.stations.find((x) => x.id === st), next = RANKS[v.rank + 1];
  return (
    <>
      {says}
      <section className="rg-sheet"><span className="spread"><b>{RANKS[v.rank]![1]}</b><small className="dim">{next ? `${v.pts} punti su ${next[0]}` : v.pts === 1 ? "un punto" : `${v.pts} punti`}</small></span>{next ? <progress className="rb-prog" max={next[0]} value={v.pts} /> : null}
        <dl className="rg-tiles small">{Object.entries(v.book).map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n.toLocaleString(NUM_LOCALE)}</dd></div>)}</dl></section>
      {s ? <Where key={s.id} {...p} s={s} /> : null}
      <section><span className="spread"><span className="label">Le stazioni ricevute</span><small className="dim">{v.stations.length === 1 ? "una" : v.stations.length}</small></span>
        {v.stations.length ? <ul className="nu-wall sl-wall">{v.stations.map((x) => <li key={x.id}><button className={x.id === st ? "on" : ""} aria-pressed={x.id === st} onClick={() => (sfx.slow("foglio"), setSt(x.id), document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" }))}><Station s={x} /><b>{x.call || "senza nominativo"}</b><Rare g={x.grade} /><small className={x.city ? "t-green" : "dim"}>{x.city ?? x.place ?? (x.cands ? `${x.cands} città possibili` : "chissà dove")}</small></button></li>)}</ul> : <p className="dim">Ogni stazione ricevuta lascia una cartolina: il suo difetto, i suoi orari, e forse la sua città.</p>}</section>
      <section><span className="spread"><span className="label">I casi veri</span><small className="dim">{`${v.cases.length} buste su ${v.casesAll}`}</small></span><p className="dim">Qui il gioco si ferma. Queste cose sono successe, e dove non si sa si dice che non si sa.</p>
        {c ? <CaseSheet c={c} /> : null}
        <ul className="nu-cases">{CASE_IDS.map((id) => { const x = v.cases.find((q) => q.id === id); return <li key={id}><button disabled={!x} className={on === id ? "on" : ""} aria-pressed={on === id} onClick={() => (sfx.slow("busta"), setOn(on === id ? null : id))}><Tiny w={ST_W} h={ST_H} k={1} paint={drawCase} id={`${id}|${x ? 1 : 0}`} /><small className={x ? "" : "faint"}>{x ? x.title : "busta chiusa"}</small></button></li>; })}</ul></section>
      {v.log.length ? <section><span className="label">Il quaderno</span><ul className="ob-log">{v.log.map((l, i) => <li key={i}><small className="faint">{when(l.at)}</small><span>{l.text}</span></li>)}</ul></section> : null}
    </>
  );
}
/** La cartolina girata: che cosa se ne sa, e la carta con le città che restano. */
function Where({ v, act, s, off }: P & { s: StCard }) {
  const [city, setCity] = useState<string | null>(null), waiting = useBusy(s.wait, off), list = s.city ? [] : v.towns.filter((t) => s.candList.includes(t.city)), ready = list.length > 0 && list.length <= 12, found = s.city && s.lat !== null && s.lon !== null ? { lat: s.lat, lon: s.lon } : null, mid = found ? mapX(found.lon) : list.length ? mapX(list[Math.floor(list.length / 2)]!.lon) : 240, choose = (c: string) => (sfx.slow("puntina"), setCity(c));
  return (
    <section className="sl-where">
      <div className="nu-case sl-card"><Station s={s} k={2} /><div><span className="spread"><b>{s.call || "senza nominativo"}</b><Rare g={s.grade} /></span><small>{`${KINDS[s.kind].label}. ${KINDS[s.kind].note}`}</small>
        <dl><dt>Il difetto</dt><dd>{FLAWS[s.flaw]}</dd><dt>Il formato</dt><dd>{MODES[s.mode].label}</dd><dt>Dove si sente</dt><dd>{khz(s.khz)}</dd>{s.rule ? <><dt>Quando</dt><dd>{`${RULES[s.rule].label}, alle ${s.turns.map(turnAt).join(", ")} (ora universale)`}</dd></> : null}{s.slant !== null ? <><dt>Quanto pende</dt><dd>{s.slant.toFixed(2)}</dd></> : null}<dt>Ricevute</dt><dd>{`${s.takes}, la migliore ${s.best} su cento`}</dd>{s.city || s.place ? <><dt>Da dove</dt><dd>{s.city ?? s.place}</dd></> : null}{s.twin ? <><dt>La stessa mano di</dt><dd>{s.twin}</dd></> : null}</dl>
        {s.pid ? <button className="btn small" onClick={() => openPerson(s.pid!)}>Chi è</button> : null}{s.state === "in silenzio" ? <small className="nu-new">Non trasmette più.</small> : null}</div></div>
      {found || list.length ? <Live w={NM_W} h={NM_H} focus={mid} label={found ? `Trasmette da ${s.city}` : "Le città possibili"} draw={(g, q) => drawMap(g, { ms: v.now, fixes: [], towns: list, pick: city, found, pins: [], ear: v.city }, q)} spots={ready ? list.map((x) => ({ id: x.city, x: mapX(x.lon) - 5, y: mapY(x.lat) - 5, w: 11, h: 11, label: x.city, onClick: () => choose(x.city) })) : []} /> : null}
      {!s.city && s.cands ? <div className="rg-sheet"><b>{list.length === 1 ? "Resta una città sola" : `Restano ${s.cands} città`}</b><p className="dim">La luce, il tempo e le strade delle sue immagini ne escludono altre. Quando sono dodici, o meno, si può provare a dirne una.</p>
        {ready ? <><span className="rg-pills">{[...list].sort((a, b) => a.city.localeCompare(b.city)).map((x) => <button key={x.city} className={`btn small ${city === x.city ? "on" : ""}`} aria-pressed={city === x.city} onClick={() => choose(x.city)}>{x.city}</button>)}</span><button className="btn primary" disabled={!city || waiting} onClick={() => void act("place", { st: s.id, city }).then((r) => r && sfx.slow(r.bad ? "male" : "dritta"))}>{city ? `Trasmette da ${city}` : "Scegli una città"}</button>{waiting ? <small className="t-amber">{"si riprova fra "}<Until at={s.wait} off={off} /></small> : null}</> : null}</div> : null}
    </section>
  );
}
