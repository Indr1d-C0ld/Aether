// Quello che si prepara prima di andare in onda: il palinsesto, le notizie, la posta e gli ospiti, i dischi.
import { useEffect, useRef, useState } from "react";
import { ANGLES, ANGLE_IDS, CHECK_COST, DAYS, EDITION_MAX, GENRES, GENRE_IDS, NEWS_KIND, RARE, SHOWS, TIRED_AT, between, type Cell, type DayKind } from "../../../shared/onair.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { ActBtn, FaceImg, openPerson } from "./Crowd.tsx";
import { Picker } from "./OnAir.tsx";
import { CoverImg, Dot, h2, ShowImg, type P } from "./OnAirBits.tsx";
import { Until } from "./Travel.tsx";

export function Grid({ v, act, says }: P) {
  const [day, setDay] = useState<DayKind>(v.day);
  const [pick, setPick] = useState<Cell>(v.onNow ?? { s: "musica", g: v.sigla.g });
  const [drag, setDrag] = useState<number[]>([]);
  const live = useRef<number[] | null>(null);
  const paint = useRef(pick);
  paint.current = pick;
  useEffect(() => {
    const up = () => { const l = live.current; if (!l) return; live.current = null; setDrag([]); sfx.onair("tasto"); const c = paint.current; void act("fill", { day, hours: l, s: c?.s ?? null, g: c?.g ?? null }); };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => (window.removeEventListener("pointerup", up), window.removeEventListener("pointercancel", up));
  }, [act, day]);
  const add = (h: number) => { if (live.current && !live.current.includes(h)) live.current = [...live.current, h], setDrag(live.current); };
  const row = v.grid[day];
  const filled = row.filter(Boolean).length;
  const many = [...new Set(row.map((c) => c?.s))].find((s) => s && row.filter((c) => c?.s === s && (SHOWS[s].mus < 0.5 || c.g === row.find((x) => x?.s === s)!.g)).length > TIRED_AT);
  const heard = (h: number) => (day === v.day ? v.hours.findLast((x) => x.h === h && x.s && x.s === row[h]?.s) : undefined);
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="spread ph-bar"><span className="rf-row">{(Object.keys(DAYS) as DayKind[]).map((d) => <button key={d} className={`btn small ${day === d ? "on" : ""}`} aria-pressed={day === d} onClick={() => (sfx.click(), setDay(d))}>{DAYS[d]}</button>)}</span><button className="btn small" onClick={() => (sfx.onair("carta"), void act("copy", { from: day }))}>{day === "feriale" ? "Copia nel fine settimana" : "Copia nei giorni feriali"}</button></div>
      {says}
      <p className="dim">Scegli un programma e una musica, poi tocca le ore: anche trascinando. Le ore bordate sono quelle in cui quel programma rende.</p>
      <div className="oa-grid" role="group" aria-label={DAYS[day]}>
        {row.map((c0, h) => {
          const c = drag.includes(h) ? pick : c0;
          const e = heard(h);
          const best = pick && between(h, SHOWS[pick.s].best);
          return (
            <button key={h} className={`${c ? "full" : ""} ${best ? "best" : ""} ${day === v.day && Math.floor(v.hour) === h ? "now" : ""}`} style={c ? { borderLeftColor: SHOWS[c.s].mus > 0 ? GENRES[c.g].color : SHOWS[c.s].color } : undefined}
              aria-label={`Ore ${h2(h)}: ${c ? `${SHOWS[c.s].label}, ${GENRES[c.g].label}` : "niente"}`} onPointerDown={(ev) => { ev.currentTarget.releasePointerCapture?.(ev.pointerId); live.current = [h]; setDrag([h]); }} onPointerEnter={() => add(h)}
              onClick={(ev) => { if (ev.detail === 0) void act("cell", { day, h, s: pick?.s ?? null, g: pick?.g ?? null }); }}>
              <small className="faint">{h2(h)}</small>{c ? <><ShowImg id={c.s} /><span><b>{SHOWS[c.s].label}</b><small className="dim">{SHOWS[c.s].mus > 0 ? GENRES[c.g].label : ""}</small></span>{e ? <em title="Ascolti dell'ultima volta">{e.n}</em> : null}</> : <span className="faint">fruscio</span>}
            </button>
          );
        })}
      </div>
      <p className={many ? "t-amber" : "faint"}>{many ? `${SHOWS[many].label} torna troppe volte nella stessa giornata: dopo la quarta ora stanca.` : filled === 24 ? "Ventiquattro ore su ventiquattro. La Guardia ha tutto il tempo per cercarti." : `Ore in onda: ${filled}. Il silenzio costa poco e allarga il cerchio più in fretta.`}</p>
      <section><span className="spread"><span className="label">Che cosa mettere</span><button className={`btn small ${pick ? "" : "on"}`} aria-pressed={!pick} onClick={() => (sfx.onair("tasto"), setPick(null))}>Niente: solo fruscio</button></span><Picker pick={pick} set={setPick} mastery={v.mastery} /></section>
    </div>
  );
}

// ------------------------------------------------------------------ la redazione
export function News({ v, act, says, go }: P) {
  const [sel, setSel] = useState<string | null>(null);
  const wait = v.edition.filter((e) => !e.aired);
  const h = Math.floor(v.hour);
  const next = Array.from({ length: 24 }, (_, i) => (h + i) % 24).find((x) => ["notiziario", "inchiesta"].includes(v.grid[v.day][x]?.s ?? ""));
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">La prossima edizione</span><small className="faint">{`${wait.length} su ${EDITION_MAX}`}</small></span>
        {v.edition.length ? <ul className="oa-edition">{v.edition.map((e) => <li key={e.key} className={e.aired ? "aired" : ""}><span className={`chip ${NEWS_KIND[e.kind].tone}`}>{ANGLES[e.angle].label}</span><span>{e.text}{e.out ? <small className="dim">{e.out}</small> : null}</span></li>)}</ul> : <p className="dim">Il foglio è bianco. Scegli qui sotto che cosa raccontare, e come.</p>}
        <p className={next === undefined ? "t-amber" : "faint"}>{next === undefined ? "Nel palinsesto di oggi non c'è nessun notiziario: le notizie aspettano." : `La prossima edizione è alle ${h2(next)}, con: ${SHOWS[v.grid[v.day][next]!.s].label}.`}</p>
        {next === undefined ? <span className="rf-row"><button className="btn small" onClick={() => go("palinsesto")}>Apri il palinsesto</button></span> : null}
      </section>
      <section>
        <span className="label">Che cosa si dice in giro</span>
        {v.news.length ? <div className="oa-news">{v.news.map((n) => (
          <article key={n.key} className={sel === n.key ? "on" : ""}>
            <button aria-expanded={sel === n.key} onClick={() => (sfx.onair("carta"), setSel(sel === n.key ? null : n.key))}><span className="rf-row"><span className={`chip ${NEWS_KIND[n.kind].tone}`}>{NEWS_KIND[n.kind].label}</span>{n.kind === "voce" ? <span className={`chip ${n.checked === null ? "" : n.checked ? "green" : "red"}`}>{n.checked === null ? "da controllare" : n.checked ? "confermata" : "è falsa"}</span> : null}</span><span>{n.text}</span>{n.about ? <small className="faint">{n.about}</small> : null}</button>
            {sel === n.key ? <div><small className="dim">{NEWS_KIND[n.kind].note}</small><span className="rf-row">{n.kind === "voce" && n.checked === null ? <button className="btn small" onClick={() => void act("check", { key: n.key }).then((r) => r && sfx.onair(r.bad ? "manca" : "linea"))}><span>Fai due telefonate</span><small className="t-amber">{fmtCr(CHECK_COST)}</small></button> : null}{ANGLE_IDS.map((k) => <button key={k} className="btn small" disabled={wait.length >= EDITION_MAX} onClick={() => void act("prepare", { key: n.key, angle: k }).then((r) => r && (sfx.onair("carta"), setSel(null)))}><span>{ANGLES[k].label}</span><small>{ANGLES[k].note}</small></button>)}</span></div> : null}
          </article>
        ))}</div> : <p className="dim">Oggi non è successo niente che valga una frase. Succede.</p>}
        <small className="faint">I documenti rubati alle organizzazioni diventano notizie da soli: basta averli in archivio.</small>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ la posta e gli ospiti
export function Mail({ v, act, says }: P) {
  const off = v.now - Date.now();
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">Le lettere di oggi</span><small className="faint">{v.letters.length === 1 ? "una lettera" : `${v.letters.length} lettere`}</small></span>
        {v.letters.length ? <div className="oa-letters">{v.letters.map((l) => (
          <article key={l.id} className={l.done ? "done" : ""}>
            <button className="ph-who" onClick={() => l.pid && openPerson(l.pid)}>{l.who ? <FaceImg face={l.who} /> : null}<span><b>{l.from}</b><small className="dim">{l.trade}</small></span></button>
            <p>{l.text}</p>
            {l.done ? <p className="dim">{l.done}</p> : <span className="rf-row">{l.opts.map((o) => <ActBtn key={o.id} label={o.label} note={o.note} why={o.why} onClick={() => void act("letter", { id: l.id, opt: o.id }).then((r) => r && sfx.onair("carta"))} />)}</span>}
          </article>
        ))}</div> : <p className="dim">Il sacco è vuoto. Domani il postino ripassa.</p>}
      </section>
      <section>
        <span className="label">Le promesse in diretta</span>
        {v.wishes.length ? <ul className="oa-wishes">{v.wishes.map((w, i) => <li key={i}><b>{w.who}</b><span>{`aspetta di sentire: ${w.what}`}</span><small className="faint">entro <Until at={w.until} off={off} /></small></li>)}</ul> : <p className="dim">Nessuna promessa in sospeso.</p>}
      </section>
      <section>
        <span className="spread"><span className="label">Gli ospiti</span><small className="faint">un invito al giorno</small></span>
        <p className="dim">{v.guest ? `${v.guest.name} viene in studio: ${v.guest.topic}. Serve un'ora con «Un ospite in studio» nel palinsesto.` : "Chi ti conosce e si fida può venire in studio. Porta con sé quelli del suo mestiere."}</p>
        {v.guests.length ? <div className="oa-guests">{v.guests.map((g) => <article key={g.id}><FaceImg face={g.face} /><span><b>{g.name}</b><small className="dim">{g.trade}</small><small className="faint">{`fiducia ${g.trust}`}</small></span><button className="btn small" disabled={Boolean(g.why)} title={g.why ?? undefined} onClick={() => void act("guest", { pid: g.id }).then((r) => r && sfx.onair("linea"))}><span>Invita</span>{g.why ? <small>{g.why}</small> : null}</button></article>)}</div> : <p className="faint">Per ora non conosci abbastanza nessuno. La gente si incontra per strada, nella scheda Persone.</p>}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ i dischi
export function Discs({ v, act, says, ctx, discs }: P) {
  const by = new Map(discs.map((d) => [d.id, d]));
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">La bancarella</span><small className="faint">{v.here ? `${v.here}, solo per oggi` : "in viaggio: niente bancarelle"}</small></span>
        {v.stall.length ? <div className="oa-stall">{v.stall.map((s) => { const d = by.get(s.id); return d ? <article key={s.id} className={s.sold ? "sold" : ""}><CoverImg d={d} k={3} /><span><b>{d.title}</b><small className="dim">{`${d.by}, ${d.year}`}</small><small><Dot g={d.g} />{GENRES[d.g].label}</small><small className={d.rare === 2 ? "t-amber" : "faint"}>{RARE[d.rare]}</small></span><button className="btn small" disabled={s.sold || ctx.state.me.credits < s.cost} onClick={() => void act("disc", { id: s.id }).then((r) => r && sfx.onair("puntina"))}>{s.sold ? "ce l'hai" : fmtCr(s.cost)}</button></article> : null; })}</div> : <p className="dim">Ogni città ha la sua, con quattro dischi al giorno.</p>}
      </section>
      <section>
        <span className="spread"><span className="label">Lo scaffale</span><small className="faint">{`${v.discs.length} su ${discs.length}`}</small></span>
        <p className="dim">Più dischi hai di un genere, meglio suonano le ore di quella musica. Alcuni arrivano con le lettere, altri dagli scambi con le altre stazioni.</p>
        {GENRE_IDS.map((g) => { const l = discs.filter((d) => d.g === g); const n = l.filter((d) => v.discs.includes(d.id)).length; return <div key={g} className="oa-shelf"><span className="spread"><span><Dot g={g} />{GENRES[g].label}</span><small className={n === l.length ? "t-green" : "faint"}>{`${n} su ${l.length}`}</small></span><div>{l.map((d) => { const mine = v.discs.includes(d.id); return <figure key={d.id} className={mine ? "" : "miss"} title={mine ? `${d.title}, ${d.by} (${d.year})` : RARE[d.rare]}><CoverImg d={d} /><figcaption>{mine ? d.title : "?"}</figcaption></figure>; })}</div></div>; })}
      </section>
    </div>
  );
}
