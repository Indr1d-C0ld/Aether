// Di notte: le stazioni che leggono numeri, i satelliti spenti da svegliare, la Rondine, e l'album di tutto.
import { useEffect, useRef, useState } from "react";
import { CMDS, CMD_IDS, FAULTS, FAULT_IDS, GEAR_IDS, GROUPS, MEMORIES, SATS, SCENES, SCENE_IDS, SECRET_AT, SHEETS, shown, STATIONS, STATION_IDS, under, wrongOf, type Got, type SatId, type Sheet, type StationId, type Telemetry } from "../../../shared/orbit.ts";
import { NUM_LOCALE } from "../../../shared/rules.ts";
import { getAudioSettings, sfx } from "../audio.ts";
import { net } from "../net.ts";
import { drawRondine, drawSpace, RON_H, RON_W, SPACE_H, SPACE_W } from "../orbit-art.ts";
import { drawNumeri, drawStation, NU_H, NU_W, ST_H, ST_W } from "../orbit-dome.ts";
import { drawSpy, PIC_H, PIC_W } from "../orbit-pic.ts";
import { Live } from "./BenchBits.tsx";
import { clockAt, nameIn, Qsl, type P } from "./Orbit.tsx";
import { Tiny, Until } from "./Travel.tsx";

export const Card = ({ id, got, k = 1 }: { id: StationId; got: boolean; k?: number }) => <Tiny w={ST_W} h={ST_H} k={k} paint={drawStation} id={`${id}|${got ? 1 : 0}`} label={got ? STATIONS[id].label : "Una stazione mai sentita"} />;

// ------------------------------------------------------------------ i numeri
/** La voce: quella del telefono o del computer, se c'è; le note ci sono comunque. */
function speak(d: string, id: StationId) {
  sfx.orbit("cifra", Number(d));
  if (!getAudioSettings().sfx || typeof window.speechSynthesis === "undefined") return;
  const u = new SpeechSynthesisUtterance(d), k = STATION_IDS.indexOf(id); u.lang = NUM_LOCALE.startsWith("en") ? "en-GB" : "it-IT", (u.rate = 1.15), (u.pitch = 0.6 + (k % 4) * 0.35), (u.volume = 0.7), window.speechSynthesis.speak(u);
}
export function Numbers(p: P) {
  const { v, act, says, off } = p, [play, setPlay] = useState<{ id: StationId; groups: string[] } | null>(null), [err, setErr] = useState("");
  const now = Date.now() + off, on = v.stations.find((s) => s.on && s.to > now) ?? null, more = on && on.step < SHEETS && !on.heard, coming = [...v.stations].filter((s) => s.step < SHEETS && s !== on).sort((a, b) => a.from - b.from).slice(0, 4);
  const tune = async (id: StationId) => { setErr(""); const r = await net.do("orbit", { cmd: "listen", id }, true); if (!r.ok) return sfx.bad(), setErr(r.error ?? ""); sfx.orbit("sigla", STATION_IDS.indexOf(id)), setPlay({ id, groups: (r.data as { groups: string[] }).groups }); };
  return (
    <>
      {play ? <Copy v={v} play={play} done={(l) => { setPlay(null); void act("copy", { id: play.id, groups: l }).then((r) => r && sfx.orbit(r.bad ? "male" : "matita")); }} />
        : <Live w={NU_W} h={NU_H} label="Il tavolo con la radio a onde corte" draw={(g, t) => drawNumeri(g, { station: on?.id ?? null, on: Boolean(on), copied: 0, hour: v.hour }, t)} />}
      {says}{err ? <p className="t-red">{err}</p> : null}
      {play ? null : on ? <section className="rg-sheet ob-gear"><Card id={on.id} got k={1.5} /><span><span className="spread"><b>{STATIONS[on.id].label}</b><small className="t-green">{`in onda, ${STATIONS[on.id].khz.toLocaleString(NUM_LOCALE)} kHz`}</small></span><p className="dim">{`${STATIONS[on.id].sounds} ${STATIONS[on.id].opens}`}</p>{more ? <button className="btn primary" onClick={() => void tune(on.id)}>Prendi la matita</button> : <small className="faint">{on.step >= SHEETS ? "Ormai ripete foglietti che hai già." : "Questo l'hai già copiato. Fra due ore ne leggerà un altro."}</small>}</span></section> : <p className="dim">Fra una stazione e l'altra c'è solo mare. La prossima comincia fra pochissimo.</p>}
      <section><span className="label">Le prossime</span><ul className="ob-rows">{coming.map((s) => <li key={s.id}><span className="ob-when"><b className="t-amber">{clockAt(v, s.from)}</b></span><span className="ob-who"><b>{STATIONS[s.id].label}</b><small className="dim">{`${STATIONS[s.id].khz.toLocaleString(NUM_LOCALE)} kHz · foglietti: ${s.step} su ${SHEETS}`}</small></span><Until at={s.from} off={off} /></li>)}</ul></section>
      <Notebook {...p} />
    </>
  );
}
/** Una voce legge venticinque cifre, a cinque a cinque. Si scrivono mentre arrivano; ogni gruppo si può risentire. */
function Copy({ v, play, done }: { v: P["v"]; play: { id: StationId; groups: string[] }; done: (l: string[]) => void }) {
  const [g, setG] = useState(0), [i, setI] = useState(-3), [l, setL] = useState<string[]>(Array.from({ length: GROUPS }, () => "")), [again, setAgain] = useState(2), box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (i >= 5) return;
    const t = window.setTimeout(() => { const n = i + 1; if (n >= 0 && n < 5) speak(play.groups[g]![n]!, play.id); setI(n); }, i < 0 ? 520 : 860);
    return () => window.clearTimeout(t);
  }, [i, g, play]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [g]);
  const put = (s: string) => setL(l.map((x, k) => (k === g ? s.replace(/\D/g, "").slice(0, 5) : x))), next = () => { sfx.orbit("matita"); if (g + 1 >= GROUPS) done(l); else setG(g + 1), setI(-2); };
  return (
    <>
      <Live w={NU_W} h={NU_H} label="La radio legge, la matita scrive" draw={(c, t) => drawNumeri(c, { station: play.id, on: i < 5, copied: g, hour: v.hour }, t)} />
      <section className="ob-copy">
        <span className="spread"><b>{STATIONS[play.id].label}</b><span className="faint">{`gruppo ${g + 1} di ${GROUPS}`}</span></span>
        <span className="ob-digit" aria-live="off">{i >= 0 && i < 5 ? play.groups[g]![i] : i < 0 ? "…" : "·"}</span>
        <span className="rg-pills"><input ref={box} className="ob-five" inputMode="numeric" autoComplete="off" maxLength={5} value={l[g]} aria-label="Le cinque cifre del gruppo" placeholder="·····" onChange={(e) => put(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter" && l[g]!.length === 5) next(); }} /><button className="btn primary" disabled={i < 5 && l[g]!.length < 5} onClick={next}>{g + 1 >= GROUPS ? "Strappa il foglietto" : "Gruppo successivo"}</button><button className="btn" disabled={!again || i < 5} onClick={() => (setAgain(again - 1), setI(-1))}>{`Risenti (${again})`}</button></span>
        <p className="faint">{l.slice(0, g).map((x) => x || "·····").join("  ") || "Una cifra alla volta. Scrivile mentre arrivano."}</p>
      </section>
    </>
  );
}
function Notebook({ v, act }: P) {
  const [on, setOn] = useState<string | null>(null), s = v.sheets.find((x) => x.id === on) ?? null, pages = v.stations.filter((x) => x.page);
  return (
    <section>
      <span className="spread"><span className="label">Il quaderno</span><small className="faint">{`${v.read} letti su ${STATION_IDS.length * SHEETS}`}</small></span>
      <p className="dim">{v.read >= SECRET_AT ? "Adesso si capisce di chi parlano." : v.read ? "Parlano tutti della stessa cosa, e nessuno la nomina." : "Ogni foglietto copiato resta qui, finché non trovi la pagina che lo apre."}</p>
      {v.sheets.length ? <ul className="ob-sats ob-sheets">{v.sheets.map((x) => <li key={x.id}><button className={on === x.id ? "on" : ""} aria-pressed={on === x.id} onClick={() => (sfx.orbit("striscia"), setOn(on === x.id ? null : x.id))}><b>{STATIONS[x.station].label}</b><small className={x.text ? "t-green" : "t-amber"}>{x.text ? "decifrato" : x.groups[0]}</small></button></li>)}</ul> : null}
      {s ? <Decode key={s.id} s={s} v={v} act={act} /> : null}
      <span className="label">Le pagine del cifrario</span>
      <ul className="ob-pages">{v.stations.map((x) => <li key={x.id} className={x.page ? "got" : ""}><b>{x.page ?? "?????"}</b><small className="dim">{x.page ? STATIONS[x.id].label : STATIONS[x.id].from}</small></li>)}</ul>
      {pages.length ? null : <p className="faint">Le pagine si trovano facendo altro: ognuna è finita in un posto diverso.</p>}
    </section>
  );
}
function Decode({ s, v, act }: { s: Sheet; v: P["v"]; act: P["act"] }) {
  const pages = v.stations.filter((x) => x.page), [page, setPage] = useState<StationId | null>(null), [n, setN] = useState(""), key = pages.find((x) => x.id === page)?.page ?? null;
  if (s.text) return <blockquote className="ob-letter"><p>{s.text}</p><small className="faint">{`${STATIONS[s.station].label}, foglietto ${s.step + 1}`}</small></blockquote>;
  return (
    <div className="ob-letter">
      <p className="ob-groups">{s.groups.map((x, i) => <b key={i} className={i === 0 ? "t-amber" : i === 2 ? "t-cyan" : ""}>{x}</b>)}</p>
      <p className="dim">Il primo gruppo dice quale pagina serve.</p>
      <span className="rg-pills">{pages.length ? pages.map((x) => <button key={x.id} className={`btn small ${page === x.id ? "on" : ""}`} aria-pressed={page === x.id} onClick={() => (sfx.orbit("tasto"), setPage(x.id))}>{x.page}</button>) : <small className="faint">Non hai ancora nessuna pagina.</small>}</span>
      {key ? <>
        <p className="dim">Adesso togli la pagina dal terzo gruppo, cifra per cifra. Quando non basta, aggiungi dieci: 3 meno 8 fa 5.</p>
        <table className="ob-sum"><tbody><tr>{[...s.groups[2]!].map((c, i) => <td key={i} className="t-cyan">{c}</td>)}</tr><tr>{[...key].map((c, i) => <td key={i} className="t-amber">{`−${c}`}</td>)}</tr></tbody></table>
        <span className="rg-pills"><input className="ob-five" inputMode="numeric" autoComplete="off" maxLength={5} value={n} aria-label="Il risultato, cinque cifre" placeholder="·····" onChange={(e) => setN(e.currentTarget.value.replace(/\D/g, ""))} /><button className="btn primary" disabled={n.length < 5} onClick={() => void act("read", { id: s.id, page, v: n }).then((r) => r && sfx.orbit(r.bad ? "male" : "bene"))}>Leggi</button></span></> : null}
    </div>
  );
}

// ------------------------------------------------------------------ gli spenti
const ROWS: [keyof Telemetry, string, (t: Telemetry) => string][] = [["volt", "Batteria", (t) => `${t.volt.toLocaleString(NUM_LOCALE)} volt`], ["spin", "Rotazione", (t) => `${t.spin.toLocaleString(NUM_LOCALE)} giri al minuto`], ["temp", "Temperatura", (t) => `${t.temp < 0 ? "−" : ""}${Math.abs(t.temp)}°`], ["clock", "Orologio di bordo", (t) => `sbaglia di ${t.clock.toLocaleString(NUM_LOCALE)} minuti`], ["mem", "Memoria", (t) => `piena al ${t.mem}%`], ["sig", "Segnale", (t) => `${t.sig}%`]];
const BY = { volt: "batteria", spin: "giro", temp: "gelo", clock: "orologio", mem: "memoria", sig: "antenna" } as const;
const Meter = ({ t }: { t: Telemetry }) => { const bad = new Set(wrongOf(t)); return <dl className="ob-facts ob-tel">{ROWS.map(([k, label, f]) => <div key={k}><dt>{label}</dt><dd className={bad.has(BY[k]) ? "t-red" : "t-green"}>{f(t)}</dd></div>)}</dl>; };
/** La telemetria di un passaggio, e l'unico comando che si fa in tempo a mandare. */
export function Orders({ v, act, g }: P & { g: Got }) {
  const d = v.dead.find((x) => x.sat === g.sat)!;
  return (
    <>
      <Live w={SPACE_W} h={SPACE_H} label={`${nameIn(v, g.sat)}, da vicino`} draw={(c, t) => drawSpace(c, { sat: g.sat, sick: g.worked && !d.faults ? 0 : (d.faults ?? 1), lon: Math.round(under(g.sat, g.at).lon) }, t)} />
      <Meter t={g.tel!} />
      {g.sent ? <p className={g.worked ? "t-green" : "t-red"}><b>{CMDS[g.sent]}</b> <span>{g.worked ? "Ha funzionato." : "Non era quello."}</span></p> : <><span className="label">Resta un minuto di linea. Che cosa gli mandi?</span><span className="rg-pills">{CMD_IDS.map((c) => <button key={c} className="btn" onClick={() => void act("command", { got: g.id, c }).then((r) => r && sfx.orbit(r.bad ? "male" : r.view.dead.find((x) => x.sat === g.sat)?.faults === null ? "sveglio" : "bene"))}>{CMDS[c]}</button>)}</span></>}
      <Manual />
    </>
  );
}
const Manual = () => <details className="ob-man"><summary>Il manuale, quello che ne resta</summary><dl>{FAULT_IDS.map((f) => <div key={f}><dt>{FAULTS[f].label}</dt><dd className="dim">{FAULTS[f].sign}</dd></div>)}</dl></details>;
export function Dead(p: P) {
  const { v, act, says, go } = p, [on, setOn] = useState<SatId>(v.dead.find((d) => d.faults !== null)?.sat ?? v.dead[0]!.sat), d = v.dead.find((x) => x.sat === on)!, s = SATS[on], g = v.got.find((x) => x.sat === on && x.kind === "spento" && !x.sent), nxt = v.passes.find((x) => x.sat === on && x.los > v.now && !x.done), [name, setName] = useState("");
  return (
    <>
      <Live w={SPACE_W} h={SPACE_H} label={`${nameIn(v, on)}, da vicino`} draw={(c, t) => drawSpace(c, { sat: on, sick: d.adopted ? 0 : (d.faults ?? 3), lon: 10 + s.raan / 4 }, t)} />
      <ul className="ob-sats">{v.dead.map((x) => <li key={x.sat}><button className={on === x.sat ? "on" : ""} aria-pressed={on === x.sat} onClick={() => (sfx.orbit("tasto"), setOn(x.sat))}><b>{nameIn(v, x.sat)}</b><small className={x.adopted ? "t-green" : x.faults !== null ? "t-amber" : "faint"}>{x.adopted ? "sveglio" : x.faults === null ? "mai ascoltato" : x.faults === 1 ? "un guasto" : `${x.faults} guasti`}</small></button></li>)}</ul>
      {says}
      <section className="rg-sheet">
        <span className="spread"><b>{nameIn(v, on)}</b><small className="faint">{`${s.label}, ${s.year}`}</small></span><p className="dim">{s.note}</p>
        {d.adopted ? <><p className="t-green">{d.adopted.n === 1 ? `L'ha svegliato ${d.adopted.by}. Da allora ci ha parlato una persona.` : `L'ha svegliato ${d.adopted.by}. Da allora ci hanno parlato ${d.adopted.n} persone.`}</p><small className="faint">Se per tre settimane non lo ascolta nessuno, si riaddormenta.</small>
          {g ? <><p>Qualcosa, là dentro, è ancora guasto: un comando è da mandare.</p><button className="btn primary" onClick={() => go("ricevuti")}>Leggi la telemetria</button></> : null}
          {d.mine ? <span className="rg-pills"><input className="ob-name" maxLength={18} value={name} placeholder={d.adopted.name} aria-label="Il nome nuovo" onChange={(e) => setName(e.currentTarget.value)} /><button className="btn primary" disabled={name.trim().length < 2} onClick={() => void act("name", { sat: on, name }).then((r) => r && (sfx.orbit("bene"), setName("")))}>Dagli un nome</button></span> : null}</>
          : g ? <><p>La sua telemetria ti aspetta, e un comando è ancora da mandare.</p><button className="btn primary" onClick={() => go("ricevuti")}>Leggi la telemetria</button></>
            : <>{d.tel ? <Meter t={d.tel} /> : null}<p>{nxt && nxt.aos <= v.now ? "È sopra di te adesso. Ogni passaggio, un comando." : nxt ? `Ripassa alle ${clockAt(v, nxt.aos)}. Ogni passaggio, un comando.` : "Da qui non passa a breve. Da un'altra città, forse sì."}</p>{nxt?.why ? <p className="t-red">{nxt.why}</p> : null}{nxt && !nxt.why ? <button className={`btn ${nxt.booked ? "on" : ""}`} onClick={() => void act("book", { id: nxt.id }).then((r) => r && sfx.orbit("tasto"))}>{nxt.booked ? "Prenotato" : "Prenota la registrazione"}</button> : null}</>}
      </section>
      <Manual />
    </>
  );
}

// ------------------------------------------------------------------ la Rondine
export function Nest({ v, act, says, off }: P) {
  const r = v.rondine!, last = v.got.find((g) => g.sat === "rondine"), nxt = v.passes.find((x) => x.sat === "rondine" && x.los > v.now && !x.done);
  return (
    <>
      <Live w={RON_W} h={RON_H} label="La Rondine sopra la Terra di notte, e le finestre di chi la tiene su" draw={(g, t) => { const u = under("rondine", Date.now() + off); drawRondine(g, { lon: u.lon, lat: u.lat, mine: r.mine > 0, memories: r.memories.length }, t); }} />
      {says}
      <p>Lanciata nel 1971 da un istituto che non c'è più. Doveva durare tre anni. Otto persone, in otto città, si danno il turno da allora: ognuna legge cinque numeri nel buio, e la Rondine risale di qualche metro. Non si sono mai incontrate.</p>
      <dl className="rg-tiles"><div><dt>la quota</dt><dd>{`${r.alt.toLocaleString(NUM_LOCALE, { minimumFractionDigits: 1 })} km`}</dd><small className="faint">{r.alt >= 1131 ? "sta su" : "sta scendendo, piano"}</small></div><div><dt>chi fa i turni</dt><dd>{r.keepers}</dd></div><div><dt>i tuoi turni</dt><dd>{r.mine}</dd></div><div><dt>le voci ritrovate</dt><dd>{`${r.memories.length} su ${MEMORIES}`}</dd></div></dl>
      <button className="btn primary ob-big" disabled={r.today} onClick={() => void act("shift").then((x) => x && sfx.orbit("turno"))}>{r.today ? "Il tuo turno di oggi è fatto" : "Fai il tuo turno"}</button>
      {r.done ? <p className="t-green">In fondo all'elenco, dopo gli altri, c'è {v.handle}.</p> : <p className="faint">Leggi tutti i foglietti, e l'elenco avrà un nome in più.</p>}
      <section><span className="label">Il nastro dei bambini</span><p className="dim">{nxt && nxt.aos <= v.now ? "È sopra di te adesso: puntale l'antenna, e ne restituisce una voce." : nxt ? `Quando passa, ne restituisce una voce alla volta. Ripassa alle ${clockAt(v, nxt.aos)}.` : "Quando passa, ne restituisce una voce alla volta."}</p>{last?.says ? <p className="ob-quote">{last.says}</p> : null}</section>
    </>
  );
}

// ------------------------------------------------------------------ l'album
export function Album({ v, says }: P) {
  const l = shown(Boolean(v.rondine)), n = l.filter((k) => v.heard[k]).length, st = v.stations.filter((s) => s.step > 0), sc = SCENE_IDS.filter((k) => v.scenes[k]);
  return (
    <>
      {says}
      <dl className="rg-tiles"><div><dt>satelliti</dt><dd>{`${n} su ${l.length}`}</dd></div><div><dt>stazioni</dt><dd>{`${st.length} su ${STATION_IDS.length}`}</dd></div><div><dt>visti a occhio nudo</dt><dd>{v.eyes}</dd></div><div><dt>attrezzi</dt><dd>{`${v.gear.length} su ${GEAR_IDS.length}`}</dd></div></dl>
      <section><span className="spread"><span className="label">Le cartoline</span><small className="faint">Il bollo d'oro è per chi riceve all'80%</small></span><div className="sk-album">{l.map((k) => { const h = v.heard[k]; return <article key={k} className={h ? "got" : "no"}><Qsl v={v} id={k} /><b>{h ? nameIn(v, k) : k === "rondine" ? "Non risulta" : SATS[k].label}</b><small className="faint">{h ? `${h.n === 1 ? "una volta" : `${h.n} volte`} · ${Math.round(h.best * 100)}%` : "da sentire"}</small></article>; })}</div></section>
      <section><span className="label">Le stazioni dei numeri</span><div className="sk-album">{v.stations.map((s) => <article key={s.id} className={s.step ? "got" : "no"}><Card id={s.id} got={s.step > 0} /><b>{s.step ? STATIONS[s.id].label : "Mai sentita"}</b><small className="faint">{`foglietti: ${s.step} su ${SHEETS}`}</small></article>)}</div></section>
      <section><span className="label">Le fotografie tenute per te</span>{sc.length ? <div className="sk-album">{sc.map((k) => <article key={k} className="got"><Tiny w={PIC_W} h={PIC_H} k={0.5} paint={drawSpy} id={JSON.stringify({ scene: k, seed: 5, n: 5, lines: [1] })} label={SCENES[k].label} /><b>{SCENES[k].label}</b></article>)}</div> : <p className="dim">Nessuna, per ora. Quelle che scegli di tenere finiscono qui.</p>}</section>
      {v.log.length ? <section><span className="label">Il diario di bordo</span><ul className="ob-log">{v.log.slice(0, 12).map((x, i) => <li key={i}><small className="faint">{clockAt(v, x.at)}</small><span>{x.text}</span></li>)}</ul></section> : null}
    </>
  );
}
