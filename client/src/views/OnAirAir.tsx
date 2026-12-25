// Quello che sta fuori dallo studio: il segnale e il cerchio della Guardia, le altre stazioni, il registro.
import { DECOY, GENRES, GENRE_IDS, LOOKOUT, PLACES, PLACE_IDS, POWERS, PRIZES, PRUDENCE, RELAY_COST, RELAY_MAX, RIVAL_ACTS, SHORT_COST, SHOWS, SHOW_IDS, fmtFreq } from "../../../shared/onair.ts";
import { fmtCr, fmtDec } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { drawRing, MAP_H, MAP_W } from "../onair-art.ts";
import { tuneTo } from "../tuner.ts";
import { Left, Live } from "./BenchBits.tsx";
import { ActBtn } from "./Crowd.tsx";
import { useTuned } from "./OnAir.tsx";
import { h2, What, type P } from "./OnAirBits.tsx";
import { Bar } from "./PhoneBits.tsx";
import { fmtN, Until } from "./Travel.tsx";

export function Signal({ v, act, says, ctx }: P) {
  const cr = ctx.state.me.credits;
  const off = v.now - Date.now();
  const on = Boolean(v.onNow);
  const busy = v.decoyAt > v.now;
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="oa-signal">
        <Live w={MAP_W} h={MAP_H} label={`La mappa della Guardia: cerchio al ${v.ring}%`} draw={(g, t) => drawRing(g, v.city, v.fix, v.ring, on, v.power, t)} className="oa-map" />
        <div className="trip-side">
          <section>
            <span className="label">Il cerchio della Guardia</span>
            <Bar label="Stretto" v={v.ring} max={100} tone={v.ring >= 70 ? "red" : v.ring >= 40 ? "amber" : "green"} note={`${v.ring}%`} />
            <p className="dim">{v.raid ? "Vi hanno trovati." : v.ring < 15 ? "Non sanno nemmeno in che quartiere cercare." : v.ring < 40 ? "Un furgone con troppe antenne gira per la città." : v.ring < 70 ? "Hanno capito il quartiere. Restano le strade." : "Sono in fondo alla via, e vanno piano."}</p>
            <small className="faint">{v.ringUp >= 0 ? `Così si stringe di ${fmtDec(v.ringUp)} punti all'ora.` : `In silenzio si allarga di ${fmtDec(-v.ringUp)} punti all'ora.`}</small>
          </section>
          <section><span className="label">Fermarsi da soli</span><span className="rf-row">{PRUDENCE.map((n) => <button key={n} className={`btn small ${v.prudence === n ? "on" : ""}`} aria-pressed={v.prudence === n} onClick={() => (sfx.onair("tasto"), void act("prudence", { n }))}>{n ? `al ${n}%` : "mai"}</button>)}</span></section>
        </div>
      </div>
      {says}
      <section>
        <span className="label">Come confonderli</span>
        <span className="rf-row">
          <ActBtn label="Accendi un'esca" note={`un registratore in un'altra soffitta · ${fmtCr(DECOY.cost)}`} why={busy ? "l'esca di prima è ancora accesa" : v.ring < 10 ? "per ora nessuno ti cerca" : cr < DECOY.cost ? `servono ${fmtCr(DECOY.cost)}` : null} onClick={() => void act("decoy").then((r) => r && sfx.onair("onda"))} />
          <ActBtn label="Metti qualcuno alla finestra" note={v.lookout.name ? `${v.lookout.name} tiene d'occhio la strada` : null} why={v.lookout.why} onClick={() => void act("lookout").then((r) => r && sfx.onair("linea"))} />
        </span>
        {busy ? <small className="faint">un'altra esca fra <Until at={v.decoyAt} off={off} /></small> : <small className="faint">{`Per la finestra serve una persona di qui, con almeno ${LOOKOUT.trust} di fiducia.`}</small>}
      </section>
      <section>
        <span className="label">La potenza</span>
        <div className="oa-powers">{POWERS.map((q, i) => <button key={i} className={`btn ${v.power === i ? "on" : ""}`} aria-pressed={v.power === i} onClick={() => void act("power", { n: i }).then((r) => r && sfx.onair(i ? "onda" : "spenta"))}><span>{q.label}</span><small>{q.what}</small>{i ? <small className="faint">{`${fmtCr(q.cr)} l'ora`}</small> : null}</button>)}</div>
      </section>
      <section>
        <span className="spread"><span className="label">Da dove trasmetti</span><small className="faint">{`${v.city}. Traslocare fa perdere le tracce.`}</small></span>
        <div className="oa-places">{PLACE_IDS.map((k) => { const d = PLACES[k]; const here = v.place === k; const sea = k === "barca" && !v.port; const cost = Math.round((k === "soffitta" ? 60 : d.cost) / (v.place === "roulotte" ? 2 : 1)); return <article key={k} className={here ? "on" : ""}><b>{d.label}</b><small className="dim">{d.note}</small><small className="faint">{`segnale ${Math.round(d.reach * 100)}% · rischio ${Math.round(d.risk * 100)}%`}</small><button className="btn small" disabled={sea || cr < cost || Boolean(v.raid) || (here && v.ring < 20)} onClick={() => void act("move", { id: k }).then((r) => r && sfx.onair("furgone"))}><span>{here ? "Un'altra uguale" : "Trasloca"}</span><small>{sea ? "qui non c'è il mare" : fmtCr(cost)}</small></button></article>; })}</div>
      </section>
      <section>
        <span className="spread"><span className="label">I ripetitori</span><small className="faint">{`${v.relays.length} su ${RELAY_MAX}`}</small></span>
        <p className="dim">Una scatola su un tetto lontano: si monta nella città in cui ti trovi, e da lì il segnale riparte.</p>
        <span className="rf-row">{v.relays.map((c) => <button key={c} className="btn small" onClick={() => void act("relay", { drop: c }).then((r) => r && sfx.onair("spenta"))}><span>{c}</span><small>smonta</small></button>)}<ActBtn label={v.here ? `Montane uno a ${v.here}` : "Montane uno"} note={fmtCr(RELAY_COST)} why={v.relayWhy} onClick={() => void act("relay").then((r) => r && sfx.onair("onda"))} /></span>
      </section>
      <section>
        <span className="label">Le onde corte</span>
        {v.short ? <p className="t-green">Accese: di notte ti sente un po' tutto il mondo.</p> : <><p className="dim">Una scatola in più sul trasmettitore. Dalle venti alle sei il segnale rimbalza sul cielo e arriva ovunque, piano.</p><span className="rf-row"><button className="btn" disabled={cr < SHORT_COST} onClick={() => void act("short").then((r) => r && sfx.cash())}><span>Compra il modulo</span><small className="t-amber">{fmtCr(SHORT_COST)}</small></button></span></>}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ le altre stazioni
export function Stations({ v, act, says }: P) {
  const on = useTuned();
  const rows = [...v.stations].sort((a, b) => b.week - a.week);
  const top = Math.max(1, rows[0]?.week ?? 1);
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <div className="oa-dial" role="img" aria-label="La manopola: tutte le stazioni sulla scala">{Array.from({ length: 11 }, (_, i) => <small key={i} style={{ left: `${i * 10}%` }}>{88 + i * 2}</small>)}{v.stations.map((s) => <i key={s.id} className={s.mine ? "mine" : ""} title={`${s.name} ${fmtFreq(s.freq)}`} style={{ left: `${((s.freq - 880) / 200) * 100}%`, background: s.color, opacity: s.here ? 1 : 0.35 }} />)}</div>
      <section>
        <span className="spread"><span className="label">La classifica della settimana</span><small className="faint">si chiude fra <Left at={v.week.until} off={v.now - Date.now()} /></small></span>
        <p className="dim">{`Contano le ore d'ascolto. Alle prime tre: ${PRIZES.map((x) => fmtCr(x)).join(", ")}.`}{v.week.last ? ` ${v.week.last.cr ? `La settimana scorsa: posto ${v.week.last.place}, ${fmtCr(v.week.last.cr)}.` : `La settimana scorsa: posto ${v.week.last.place}.`}` : ""}</p>
        <div className="oa-stations">{rows.map((s, i) => (
          <article key={s.id} className={s.mine ? "mine" : ""} style={{ borderLeftColor: s.color }}>
            <span className="spread"><span className="ag-title"><small className="faint">{i + 1}</small><b>{s.name}</b><span className="t-amber">{fmtFreq(s.freq)}</span>{s.player && !s.mine ? <span className="chip cyan">un'altra persona</span> : null}{s.twin ? <span className="chip green">gemellata</span> : null}</span><small className="faint">{`${fmtN(s.week)} ascolti`}</small></span>
            <i className="oa-week" aria-hidden="true"><b style={{ width: `${(s.week / top) * 100}%`, background: s.color }} /></i>
            <small className="dim">{s.city ? `${s.motto} · ${s.city}` : s.motto}</small>
            {s.s && s.g ? <What s={s.s} g={s.g} /> : null}
            <p>{s.line}</p>
            <span className="rf-row">
              <button className={`btn small ${on?.id === s.id ? "on" : ""}`} aria-pressed={on?.id === s.id} disabled={on?.id !== s.id && (!s.g || !s.here)} onClick={() => { const stop = on?.id === s.id; sfx.onair(stop ? "spenta" : "onda"); tuneTo(stop ? null : { id: s.id, name: s.name }, s.g); }}><span>{on?.id === s.id ? "Smetti di ascoltare" : "Ascolta"}</span>{s.here ? null : <small>qui non si sente</small>}</button>
              {s.acts.map((x) => <button key={x.id} className="btn small" disabled={Boolean(x.why)} title={x.why ?? RIVAL_ACTS[x.id].note} onClick={() => void act("rival", { id: s.id, k: x.id }).then((r) => r && sfx.onair(r.bad ? "manca" : "sigla"))}><span>{RIVAL_ACTS[x.id].label}</span></button>)}
              {s.rel !== null ? <small className={s.rel < 0 ? "t-red" : "faint"}>{`intesa ${s.rel}`}</small> : null}
            </span>
          </article>
        ))}</div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ il registro
export function Register({ v, says }: P) {
  const b = v.book;
  const stats: [string, string][] = [
    ["Ore in onda", fmtN(b.hours)], ["Ore d'ascolto", fmtN(b.crowdHours)], ["Il picco", fmtN(b.peak)], ["Con", b.peakShow ? SHOWS[b.peakShow].label : "—"], ["Città raggiunte", fmtN(b.cities.length)], ["Affezionati, adesso", fmtN(v.fans)], ["Guadagnato", fmtCr(b.earned)], ["Speso", fmtCr(b.spent)], ["Notti bianche", fmtN(b.nights)], ["Miglior posto", b.top ? fmtN(b.top) : "—"], ["Premi", fmtN(b.prizes)],
  ];
  const live: [string, string][] = [["Dirette", fmtN(b.lives)], ["La migliore", b.lives ? `${b.liveBest} su 100` : "—"], ["Battute prese", fmtN(b.cues)], ["In pieno", fmtN(b.perfect)], ["Mancate", fmtN(b.missed)], ["Linee chiuse in tempo", fmtN(b.cuts)], ["Secondi nel verde", fmtN(b.green)]];
  const desk: [string, string][] = [["Lettere", fmtN(b.letters)], ["Promesse mantenute", fmtN(b.wishes)], ["Ospiti, per mestiere", fmtN(b.guests.length)], ["Dischi", fmtN(v.discs.length)], ["Notizie", fmtN(b.aired)], ["Documenti in onda", fmtN(b.scoops)], ["Voci controllate", fmtN(b.checked)], ["Bufale", fmtN(b.hoax)], ["Frecciate", fmtN(b.duels)]];
  const guard: [string, string][] = [["Bussate", fmtN(b.raids)], ["Fughe riuscite", fmtN(b.escaped)], ["Traslochi", fmtN(b.moves)], ["Esche", fmtN(b.decoys)], ["Silenzi prudenti", fmtN(b.prudent)]];
  const shows = SHOW_IDS.filter((k) => b.shows[k]).sort((x, y) => (b.byShow[y] ?? 0) / b.shows[y]! - (b.byShow[x] ?? 0) / b.shows[x]!);
  const genres = GENRE_IDS.filter((k) => b.genres[k]).sort((x, y) => b.genres[y]! - b.genres[x]!);
  const cities = Object.entries(b.byCity).sort((x, y) => y[1] - x[1]).slice(0, 8);
  const hi = Math.max(1, ...b.byHour);
  const last = v.hours.slice(-48);
  const hl = Math.max(1, ...last.map((x) => x.n));
  const avg = (k: (typeof shows)[number]) => (b.byShow[k] ?? 0) / b.shows[k]!;
  const dl = (l: [string, string][]) => <dl className="rf-stats">{l.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      <section>
        <span className="spread"><span className="label">Le ultime ore</span><small className="faint">chi c'era, ora per ora. In rosso le dirette</small></span>
        {last.length ? <div className="oa-bars">{last.map((x) => <i key={x.at} className={x.live !== null ? "live" : x.s ? "" : "none"} style={{ height: `${Math.max(3, (x.n / hl) * 100)}%` }} title={`${h2(x.h)}: ${x.n}${x.s ? `, ${SHOWS[x.s].label}` : ""}`} />)}</div> : <p className="dim">La prima ora intera riempie la prima colonna.</p>}
      </section>
      <div className="trip-cols">
        <section>
          <span className="label">La stazione</span>{dl(stats)}
          <span className="label">Le dirette</span>{dl(live)}
          <span className="label">La redazione</span>{dl(desk)}
          <span className="label">La Guardia</span>{dl(guard)}
          {cities.length ? <div className="oa-sub"><span className="label">Le città</span>{cities.map(([c, n]) => <Bar key={c} label={c} v={n} max={cities[0]![1]} tone="amber" note={fmtN(n)} />)}</div> : null}
          <div className="oa-sub"><span className="label">Il diario</span>{b.log.length ? <ul className="ag-log">{b.log.slice(0, 24).map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagine bianche.</p>}</div>
        </section>
        <div className="trip-side">
          <section><span className="label">Quando ti ascoltano</span><div className="oa-bars day">{b.byHour.map((n, h) => <i key={h} style={{ height: `${Math.max(3, (n / hi) * 100)}%` }} title={`${h2(h)}: ${n}`} />)}</div><span className="spread faint"><small>00</small><small>06</small><small>12</small><small>18</small><small>23</small></span></section>
          <section><span className="spread"><span className="label">I programmi</span><small className="faint">ascolti a ora</small></span>{shows.length ? shows.map((k) => <Bar key={k} label={SHOWS[k].label} v={avg(k)} max={avg(shows[0]!)} tone="cyan" note={fmtDec(avg(k))} />) : <p className="dim">Ancora nessuno.</p>}</section>
          {genres.length ? <section><span className="spread"><span className="label">La musica</span><small className="faint">ore</small></span>{genres.map((k) => <Bar key={k} label={GENRES[k].label} v={b.genres[k]!} max={b.genres[genres[0]!]!} tone="violet" note={fmtN(b.genres[k]!)} />)}</section> : null}
        </div>
      </div>
    </div>
  );
}
