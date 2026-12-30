// La Sala d'ascolto: la stanza, la posta, le pratiche sul tavolo.
// Le altre pagine: SalaNight (rotolo, mani, disco, catena), SalaCork (sughero, carta, esche), SalaReport (rapporto ed esiti), SalaArchive (ricerca comune, lezioni, serie, casi).
import { useCallback, useEffect, useMemo, useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { MODES, OPEN_MAX, RANKS, type SalaReply, type SalaView } from "../../../shared/sala.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawRoom, RM_H, RM_W, roomSpots } from "../sala-room.ts";
import type { DeckCtx } from "./Deck.tsx";
import { Archive, CaseSheet } from "./SalaArchive.tsx";
import { Fit, Focus, Rare, type Act, type LsTab, type P, type Quiz } from "./SalaBits.tsx";
import { Cork } from "./SalaCork.tsx";
import { ChainTab, Night } from "./SalaNight.tsx";
import { Report } from "./SalaReport.tsx";
import { hhmm, Live, Says, Until, type Say } from "./Bits.tsx";
import { askedOf } from "../doors.ts";
import { glide } from "../hooks.ts";

const TABS: Record<LsTab, string> = { buste: "Buste", catena: "Catena", notte: "Notte", sughero: "Sughero", rapporto: "Rapporto", archivio: "Archivio" };
let lastTab: LsTab = "buste", lastPid: string | null = null, lastSel: string | null = null;
/** Da un'altra pagina: apre la Sala sulla scheda giusta, e sulla pratica giusta. */
const arrive = (tab: string) => { const i = tab.indexOf(":"), t = i < 0 ? tab : tab.slice(0, i), id = i < 0 ? null : tab.slice(i + 1); if (t in TABS) { lastTab = t as LsTab; if (id) (lastSel = id), t !== "archivio" && (lastPid = id); } };

export function SalaPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("sala"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<SalaView | null>(null), [says, setSays] = useState<Say | null>(null), [tab, setTab] = useState<LsTab>(lastTab), [pid, setPidS] = useState<string | null>(lastPid), [quiz, setQuiz] = useState<Quiz | null>(null), [got, setGot] = useState<SalaReply["got"]>(null), [drill, setDrill] = useState<SalaReply["drill"]>(null);
  const setPid = useCallback((id: string | null) => ((lastPid = id), setPidS(id), setQuiz(null), setSays(null)), []);
  const go = useCallback((t: LsTab, id?: string) => { sfx.sala("tasto"), (lastTab = t), (lastSel = null); if (id) setPid(id); setSays(null), setGot(null), setQuiz(null), setTab(t), document.querySelector(".main")?.scrollTo(0, 0); }, [setPid]);
  const load = useCallback(async () => { const r = await net.do("sala", { cmd: "view" }, true); if (r.ok) setV((r.data as SalaReply).view); }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000); return () => window.clearInterval(t); }, [load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("sala", { cmd, ...more }, true); if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as SalaReply; setV(x.view); if (cmd !== "seen") setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: Boolean(x.bad) } : null), setGot(x.got ?? null); if (x.drill !== undefined) setDrill(x.drill); return x;
  }, []);
  const off = useMemo(() => (v ? v.now - Date.now() : 0), [v]), openL = v?.practices.filter((x) => !x.sent) ?? [], cur = openL.some((x) => x.id === pid) ? pid : (openL[0]?.id ?? null);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <><Says s={says} />{got ? <CaseSheet c={got} fresh /> : null}</>, go, ctx, off, pid: cur, setPid, quiz, setQuiz, drill, endDrill: () => setDrill(null), sel: lastSel };
  const news = v.past.filter((x) => x.fresh).length, chip: Partial<Record<LsTab, string>> = { buste: v.letters.length ? String(v.letters.length) : undefined, notte: openL.some((x) => x.roll?.left) ? "•" : undefined, rapporto: news ? String(news) : undefined, archivio: v.self?.fresh ? "•" : undefined };
  return (
    <div className="panel trip rf ph bn rg sk ob nu sl tf ls">
      <div className="panel-head"><span className="trip-title"><b>La Sala d'ascolto</b><span className="faint">{openL.length ? (openL.length === 1 ? "una pratica sul tavolo" : `${openL.length} pratiche sul tavolo`) : "il tavolo è libero"}</span></span><span className="trip-when sk-now"><span>{v.home}</span><b className="t-amber">{hhmm(v.hour)}</b></span></div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="La Sala d'ascolto">{(Object.keys(TABS) as LsTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{chip[t] ? <span className="chip violet">{chip[t]}</span> : null}</button>)}</div>
      <div className="panel-body trip-body rg-body">{tab === "buste" ? <Mail {...p} /> : tab === "catena" ? <ChainTab {...p} /> : tab === "notte" ? <Night {...p} /> : tab === "sughero" ? <Cork {...p} /> : tab === "rapporto" ? <Report {...p} /> : <Archive {...p} />}</div>
    </div>
  );
}

function Mail(p: P) {
  const { v, act, says, go, off, setPid } = p, openL = v.practices.filter((x) => !x.sent), cards = v.practices.reduce((n, x) => n + x.stations.length, 0), full = openL.length >= OPEN_MAX;
  const room = { hour: v.hour, w: v.w, city: v.home, chain: v.chain, letters: v.letters.length, open: openL.length, sent: v.practices.length - openL.length, pins: cards, hands: v.hands.length, arc: v.arc.length, focus: v.focus, mates: v.mates.map((m) => m.pid), warm: v.warm, coffee: v.coffee > v.now }, spot = (t: LsTab, label: string) => ({ id: t, ...roomSpots[t], label, onClick: () => go(t) });
  return (
    <>
      <Live w={RM_W} h={RM_H} focus={250} label={`La Sala, a ${v.home}`} spots={[{ id: "buste", ...roomSpots.buste, label: "Le caselle della posta", onClick: () => { sfx.sala("busta"), document.querySelector(".ls-letters")?.scrollIntoView({ block: "start", behavior: glide() }); } }, spot("sughero", "Il sughero"), spot("catena", "La radio"), spot("notte", "Il rotolo"), spot("rapporto", "La macchina da scrivere"), spot("archivio", "Lo schedario"), { id: "gatto", ...roomSpots.gatto, label: "Il gatto", onClick: () => void act("cat").then((r) => r && sfx.sala("gatto")) }, { id: "caffe", ...roomSpots.caffe, label: "La caffettiera", onClick: () => void act("coffee").then((r) => r && sfx.sala("caffe")) }]} draw={(g, t) => drawRoom(g, room, t)} />
      {says}<Focus {...p} />
      {!v.log.some((l) => l.text.startsWith("Rapporto")) && !v.practices.length && !v.past.length ? <section className="rg-sheet"><b>Come si lavora qui</b><p className="dim">Qualcuno, nell'aria, parla di nascosto. Una busta dice dove. Tu ascolti una notte alla volta, metti insieme chi chiama chi, da dove e perché, e alla fine scrivi un rapporto. Non serve avere ragione: serve sapere quanto si può averla.</p><small className="faint">Se è la prima volta, nello schedario c'è una valigetta con dodici lezioni.</small></section> : null}
      {openL.length ? <section><span className="spread"><span className="label">Sul tavolo</span><small className="dim">{`${openL.length} su ${OPEN_MAX}`}</small></span><ul className="ls-table">{openL.map((x) => <li key={x.id}><span><b className="nu-name">{x.city}</b><small>{MODES[x.mode].label}</small><small className="dim">{x.robotic ? "un apparecchio, a quanto pare" : x.stations.length ? `stazioni: ${x.stations.length} · prove: ${x.proofs.length}` : "ancora da ascoltare"}</small><small className="t-amber"><Until at={x.until} off={off} /></small></span><span className="rg-pills"><button className="btn small primary" onClick={() => go("notte", x.id)}>Ascolta</button>{x.heard.length ? <button className="btn small" onClick={() => go("sughero", x.id)}>Sughero</button> : null}{x.rolls ? <button className="btn small" onClick={() => go("rapporto", x.id)}>Rapporto</button> : <button className="btn small" onClick={() => void act("drop", { pid: x.id }).then((r) => r && sfx.sala("togli"))}>Rimettila a posto</button>}</span></li>)}</ul></section> : null}
      <section><span className="spread"><span className="label">Nella casella</span><small className="dim">{v.letters.length === 1 ? "una busta" : `${v.letters.length} buste`}</small></span>
        {v.letters.length ? <ul className="ls-letters">{v.letters.map((l) => <li key={l.id} className={l.size === "grande" ? "big" : ""}><header><b>{l.city}</b><Rare g={l.grade} /></header><small>{`Mittente: ${l.from}`}</small><p>{l.text}</p><small>{`${MODES[l.mode].label} · ${fmtCr(l.pay)} · `}<Until at={l.until} off={off} /></small>{l.size === "grande" ? <small className="ls-wide">Una pratica grande: più gente, più giorni, più soldi.</small> : null}<Fit n={l.fit} />{v.why[l.id] ? <p className="ls-why">{v.why[l.id]}</p> : null}
          <span className="rg-pills"><button className="btn small primary" disabled={full} onClick={() => void act("take", { id: l.id }).then((r) => { if (r) sfx.sala("busta"), setPid(l.id); })}>Prendila</button>{v.why[l.id] ? null : <button className="btn small" onClick={() => void act("why", { id: l.id }).then((r) => r && sfx.sala("voce", 4))}>Perché lo chiedono?</button>}<button className="btn small" onClick={() => void act("skip", { id: l.id }).then((r) => r && sfx.sala("togli"))}>No, grazie</button></span></li>)}</ul> : <p className="dim">La casella è vuota. Passano ogni poche ore.</p>}{full ? <small className="faint">Sul tavolo c'è posto per tre pratiche: per prenderne un'altra, prima mandane una.</small> : null}</section>
      <section><span className="label">Di turno</span><ul className="ls-mates">{v.mates.map((m) => <li key={m.pid}><span><b>{m.name}</b><small className="dim">{`${m.trade}. ${m.note}`}</small></span></li>)}</ul></section>
      <section className="rg-sheet"><b>La ricerca di tutti</b><p className="dim">{v.joint.what}</p><small className="faint">{v.joint.hands === 1 ? "una riga sulla carta" : `${v.joint.hands} righe sulla carta, su ${v.joint.need}`}</small><button className="btn small" onClick={() => go("archivio")}>{v.joint.mine.bear ? "Guarda la carta" : "Aggiungi la tua riga"}</button></section>
      <small className="faint">{`${RANKS[v.rank]![1]} · ${!v.roofs ? "ascolti dalla finestra di casa" : v.roofs === 1 ? "un tetto da cui ascoltare" : `${v.roofs} tetti da cui ascoltare`}`}</small>
    </>
  );
}
