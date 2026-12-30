// Il centralino: il quadro con le spie, chi chiama, chi ascolta; e poi la telefonata (views/CallsLive.tsx), il turno alle spine
// (views/CallsShift.tsx) e le altre pagine (views/CallsDesk.tsx).
import { useCallback, useEffect, useState } from "react";
import { AIMS, type AimId, type CallEnd, type CallsReply, type CallsView, type MaskId, type ShiftInput, type ShiftResult, type ShiftSpec } from "../../../shared/calls.ts";
import { sfx } from "../audio.ts";
import { drawRoom, ROOM_H, ROOM_SPOTS, ROOM_W, roomOf, type RoomSpot } from "../calls-art.ts";
import { net } from "../net.ts";
import { Pips } from "./AgencyBits.tsx";
import type { Act, CeTab, P } from "./CallsBits.tsx";
import { Dial, Jobs, Register, Room, Voices, type Draft } from "./CallsDesk.tsx";
import { CallOver, CallPanel } from "./CallsLive.tsx";
import { ShiftEnd, ShiftGame } from "./CallsShift.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { askedOf, openPerson, phoneWanted } from "../doors.ts";
import { ActBtn, FaceImg, hhmm, Live, Says, Until, type Say } from "./Bits.tsx";
import { glide } from "../hooks.ts";

const TABS: Record<CeTab, string> = { quadro: "Quadro", chiama: "Chiama", incarichi: "Incarichi", voci: "Voci", stanza: "Stanza", registro: "Registro" };
let lastTab: CeTab = "quadro";
let draft: Draft = { pid: null, mask: "sbagliato", aim: "chiacchiera" };
/** Da un'altra pagina: apre il centralino sulla scheda giusta, o con un numero già scelto. */
const arrive = (tab: string) => { if (tab in TABS) lastTab = tab as CeTab; };

export function CallsPanel({ ctx }: { ctx: DeckCtx }) {
  useState(() => { const t = askedOf("calls"); if (t) arrive(t); }); // la scheda chiesta da un'altra pagina, prima di leggerla
  const [v, setV] = useState<CallsView | null>(null);
  useState(() => { const pid = phoneWanted(); if (pid) (draft = { ...draft, pid }), (lastTab = "chiama"); }); // una volta sola, prima di leggere la scheda
  const [says, setSays] = useState<Say | null>(null);
  const [tab, setTab] = useState<CeTab>(lastTab);
  const [d, setDraft] = useState<Draft>(draft);
  const [end, setEnd] = useState<CallEnd | null>(null);
  const [shift, setShift] = useState<{ r: ShiftResult; s: { spec: ShiftSpec; lines: string[] } } | null>(null);
  const go = useCallback((t: CeTab) => { sfx.click(), (lastTab = t), setSays(null), setTab(t); document.querySelector(".main")?.scrollTo(0, 0); }, []);
  const set = useCallback((x: Draft) => setDraft((draft = x)), []);
  const load = useCallback(async () => {
    const r = await net.do("calls", { cmd: "view", pid: draft.pid ?? undefined }, true);
    if (r.ok) setV((r.data as CallsReply).view);
  }, []);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 45_000);
    return () => window.clearInterval(t);
  }, [load]);
  // dal dossier di qualcuno, con il centralino già aperto
  useEffect(() => {
    const on = () => { const pid = phoneWanted(); if (pid) set({ ...draft, pid }), (lastTab = "chiama"), setTab("chiama"), void load(); };
    window.addEventListener("aether:calls", on);
    return () => window.removeEventListener("aether:calls", on);
  }, [load, set]);
  // una spia che si accende mentre si guarda da un'altra parte
  const pulse = ctx.state.me.calls;
  useEffect(() => { void load(); }, [pulse?.rings, pulse?.tapped, load]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("calls", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const x = r.data as CallsReply;
    setV(x.view);
    if (x.end) setEnd(x.end);
    setSays(x.says || x.gains.length ? { text: x.says, gains: x.gains, bad: x.bad } : null);
    return x;
  }, []);
  const dial = useCallback((pid: string, mask?: MaskId | null, aim?: AimId | null) => { set({ pid, mask: mask ?? draft.mask, aim: aim ?? draft.aim }); go("chiama"); }, [go, set]);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx, go, dial };
  const badge: Partial<Record<CeTab, number>> = { quadro: v.rings.length || undefined, incarichi: v.jobs.filter((j) => !j.done).length || undefined };
  const state = v.call ? "al telefono" : v.tapped ? "c'è chi ascolta" : v.hush > v.now ? "quadro spento" : v.rings.length === 1 ? "una spia accesa" : v.rings.length ? `${v.rings.length} spie accese` : "linee tranquille";
  const wrap = (x: React.ReactNode) => <div className="panel-body list trip-body rf-body">{x}</div>;
  return (
    <div className="panel trip rf ph bn ag oa ce">
      <div className="panel-head">
        <span className="trip-title"><b>Centralino</b><span className="faint">chi parla, scusi?</span></span>
        {v.open ? <span className="trip-when ag-when"><span className={v.tapped ? "t-red" : v.call ? "t-green" : v.rings.length ? "t-amber" : "faint"}>{state}</span><span className="rf-row"><small className="faint">gettoni</small><Pips n={v.coins} max={v.coinsMax} tone="amber" label={`Gettoni rimasti oggi: ${v.coins} su ${v.coinsMax}`} /></span><span className="faint">{hhmm(v.hour)}</span></span> : null}
      </div>
      {v.open && !v.call && !end && !v.shift && !shift ? (
        <div className="trip-tabs rf-tabs" role="tablist" aria-label="Centralino">
          {(Object.keys(TABS) as CeTab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => go(t)}><span>{TABS[t]}</span>{badge[t] ? <span className="chip violet">{badge[t]}</span> : null}</button>)}
        </div>
      ) : null}
      {!v.open ? wrap(<Opening {...p} />)
        : end ? wrap(<CallOver e={end} says={p.says} close={() => (setSays(null), setEnd(null), go("quadro"))} again={() => (setSays(null), setEnd(null), go("chiama"))} />)
        : v.call ? wrap(<CallPanel c={v.call} act={act} says={p.says} />)
        : shift ? wrap(<ShiftEnd {...shift} says={p.says} close={() => (sfx.click(), setSays(null), setShift(null))} />)
        : v.shift ? wrap(<ShiftGame key={v.shift.spec.seed} s={v.shift} onEnd={(input: ShiftInput) => { const s = v.shift!; void act("shiftEnd", { input }).then((r) => { if (r?.shift) setShift({ r: r.shift, s }); else void load(); }); }} onQuit={() => void act("shiftQuit")} />)
        : tab === "chiama" ? <Dial {...p} d={d} set={set} />
        : tab === "incarichi" ? <Jobs {...p} />
        : tab === "voci" ? <Voices {...p} />
        : tab === "stanza" ? <Room {...p} />
        : tab === "registro" ? <Register {...p} />
        : <Board {...p} />}
    </div>
  );
}

function Opening({ v, act, says }: P) {
  return (
    <>
      <Live w={ROOM_W} h={ROOM_H} label="Una stanza con un vecchio quadro telefonico, spento" draw={(g, t) => drawRoom(g, roomOf(v), t)} focus={240} />
      {says}
      <section className="oa-open">
        <p>In fondo a un corridoio c'è il centralino della città vecchia: un quadro di legno, sessanta spine, una sedia rossa. Nessuno l'ha mai staccato.</p>
        <p className="dim">Da qui si telefona a chiunque, con la tua voce o con quella di qualcun altro. Chi risponde ha la sua giornata, il suo carattere e una buona memoria. Tu ascolti, rispondi a tono, chiedi quello che cerchi, e decidi quando riagganciare.</p>
        <button className="btn primary" onClick={() => void act("open").then((r) => r && sfx.calls("accende"))}>Accendi il quadro</button>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ il quadro
function Board({ v, act, says, go }: P) {
  const off = v.now - Date.now();
  const look = roomOf(v);
  const hush = v.hush > v.now;
  const down = (id: string) => () => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: glide() });
  const spots: Record<RoomSpot, [string, () => void]> = {
    quadro: ["Il quadro: un turno alle spine", down("ce-turno")], telefono: ["Il telefono: chiama qualcuno", () => go("chiama")], parete: ["La parete: la stanza e gli arredi", () => go("stanza")],
    nastro: ["Il registratore: il registro", () => go("registro")], finestra: ["La finestra: gli incarichi", () => go("incarichi")], linea: ["La cassetta della linea: gli attrezzi", () => go("stanza")],
  };
  const best = v.book.shifts ? `il migliore: ${v.book.shiftBest} su 100` : "il primo non si scorda";
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={ROOM_W} h={ROOM_H} label={`Il centralino. Spie accese: ${v.rings.length}`} draw={(g, t) => drawRoom(g, look, t)} focus={240} spots={(Object.keys(ROOM_SPOTS) as RoomSpot[]).map((k) => ({ ...ROOM_SPOTS[k], id: k, label: spots[k][0], onClick: spots[k][1] }))} />
      {v.tapped ? (
        <section className="oa-raid">
          <span className="spread"><b className="t-red">C'è chi ascolta sulla linea</b><small className="faint">si stanca fra <Until at={v.tapped.until} off={off} /></small></span>
          <p>{v.tapped.text}</p>
          <p className="dim">Intanto si telefona solo con la propria voce.</p>
          <span className="rf-row">{v.tapped.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void act("tap", { id: o.id }).then((r) => r && sfx.calls(r.bad ? "scoperto" : "accende"))} />)}</span>
        </section>
      ) : null}
      {says}
      {hush ? <p className="t-violet">Il quadro è spento, per prudenza. Riparte fra <Until at={v.hush} off={off} />.</p> : null}
      <section>
        <span className="spread"><span className="label">Le spie</span><small className="faint">qualcuno chiama te</small></span>
        {v.rings.length ? <div className="ce-rings">{v.rings.map((r) => (
          <article key={r.id}>
            {r.face && r.pid ? <button className="ce-face" title={r.from} onClick={() => openPerson(r.pid!)}><FaceImg face={r.face} /></button> : <span className="ce-face none" aria-hidden="true">?</span>}
            <span><b>{r.from}</b><small className="dim">{r.trade ? `${r.trade}, ${r.city}` : "non si sa da dove"}</small>{r.back ? <small className="t-amber">ha chiamato prima: adesso richiami tu</small> : null}</span>
            <p>{r.text}</p>
            <span className="rf-row">{r.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void act("ring", { id: r.id, opt: o.id }).then((x) => x && sfx.calls(x.bad ? "giu" : "spina"))} />)}</span>
          </article>
        ))}</div> : <p className="dim">Nessuna spia accesa. In una giornata ne arriva qualcuna: chi trova spento lascia detto.</p>}
      </section>
      <div className="ce-two">
        <section>
          <span className="spread"><span className="label">Telefonare</span><small className="faint">{v.coins === 1 ? "resta un gettone" : `restano ${v.coins} gettoni`}</small></span>
          <p className="dim">Scegli un numero, una voce e che cosa cerchi. Quello che sai di chi risponde vale più della voce.</p>
          <span className="rf-row"><button className="btn primary" disabled={hush} onClick={() => go("chiama")}>Prendi la cornetta</button></span>
        </section>
        <section id="ce-turno">
          <span className="spread"><span className="label">Un turno alle spine</span><small className="faint">{best}</small></span>
          <p className="dim">Sessanta secondi: la città chiama, tu capisci con chi vuole parlare e infili il cavo.</p>
          <span className="rf-row"><button className="btn" disabled={Boolean(v.shiftWhy)} onClick={() => void act("shift")}><span>Comincia il turno</span><small>{v.shiftWhy ?? (v.shifts === 1 ? "ne resta uno, oggi" : `ne restano ${v.shifts}, oggi`)}</small></button></span>
        </section>
      </div>
      <section>
        <span className="spread"><span className="label">Chi ascolta sulla linea</span><small className={v.tap > 65 ? "t-red" : v.tap > 35 ? "t-amber" : "faint"}>{v.tap > 65 ? "si sente un respiro" : v.tap > 35 ? "ogni tanto un clic" : "nessuno, sembra"}</small></span>
        <div className="ce-tap" role="meter" aria-valuenow={v.tap} aria-valuemin={0} aria-valuemax={100} aria-label="Quanto la Guardia è vicina alla linea"><i style={{ width: `${v.tap}%` }} className={v.tap > 65 ? "hi" : v.tap > 35 ? "mid" : ""} /></div>
        <p className="dim">{`Cresce con le voci smascherate, cala da sola con le ore. «${AIMS.avviso.label}», con la tua voce, la calma.`}</p>
      </section>
    </div>
  );
}
