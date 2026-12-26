// La carta: le fasce dei rilevamenti, e la città che secondo noi ci sta sotto.
import { useMemo, useState } from "react";
import { bearingTo, gapDeg } from "../../../shared/hf.ts";
import { VICES } from "../../../shared/numbers.ts";
import { sfx } from "../audio.ts";
import { BAND, drawMap, mapX, mapY, NM_H, NM_W } from "../numbers-map.ts";
import { Live } from "./BenchBits.tsx";
import { Choose, Nothing, type P } from "./NumbersBits.tsx";
import { Until } from "./Travel.tsx";

export function Bearings(p: P) {
  const { v, act, says, sel, off } = p, n = v.nets.find((x) => x.id === sel), [city, setCity] = useState<string | null>(null), towns = useMemo(() => [...v.towns].sort((a, b) => a.city.localeCompare(b.city)), [v.towns]); if (!n) return <>{says}<Nothing {...p} /></>;
  const t = v.towns.find((x) => x.city === city), over = t ? n.fixes.filter((f) => f.city !== t.city && gapDeg(bearingTo(f, t), f.deg) <= f.wide).length : 0, found = n.lat !== null ? { lat: n.lat, lon: n.lon! } : null, pins = v.nets.filter((x) => x.lat !== null && x.id !== n.id).map((x) => ({ lat: x.lat!, lon: x.lon! })), choose = (c: string) => (sfx.numbers("spillo"), setCity(c));
  return (
    <>
      <Live w={NM_W} h={NM_H} focus={t ? mapX(t.lon) : found ? mapX(found.lon) : n.fixes[0] ? mapX(n.fixes[0].lon) : 240} label={`La carta dei rilevamenti di ${n.name}`} draw={(g, q) => drawMap(g, { ms: v.now, fixes: found ? [] : n.fixes, towns: v.towns, pick: found ? null : city, found, pins, ear: v.ear }, q)}
        spots={found ? [] : v.towns.map((x) => ({ id: x.city, x: mapX(x.lon) - 5, y: mapY(x.lat) - 5, w: 11, h: 11, label: x.city, onClick: () => choose(x.city) }))} />
      {says}
      <Choose {...p} note={(x) => (x.city ? x.city : x.fixes.length >= 3 ? "si può cercare" : null)} />
      {found ? <section className="rg-sheet"><b>{`Trasmette da ${n.city}`}</b><p className="dim">Una casa con troppe antenne, e la luce accesa anche di domenica. Adesso, sulla cartolina, si vede com'è fatta la zona.</p><button className="btn" onClick={() => p.go("tavolo", n.id)}>Che cosa dicono?</button></section> : (
        <section className="rg-sheet"><b>Da dove parla?</b><p className="dim">Ogni foglio copiato dà una direzione, con il suo dubbio. Lo stesso foglio da un'altra città ne dà un'altra: dove le fasce si incrociano c'è il trasmettitore. Dalla stessa città, ripetere stringe la fascia.</p>
          {n.fixes.length < 3 ? <p className="t-amber">{n.fixes.length === 0 ? "Ancora nessun rilevamento: ne servono tre, da città diverse." : n.fixes.length === 1 ? "Un rilevamento su tre: cambia città e riascolta." : "Due rilevamenti su tre: ne manca uno, da un'altra città."}</p> : null}
          <span className="rg-pills"><select className="ob-name" value={city ?? ""} aria-label="La città" onChange={(e) => choose(e.currentTarget.value)}><option value="" disabled>Scegli una città</option>{towns.map((x) => <option key={x.city} value={x.city}>{x.city}</option>)}</select>{t ? <small className={over && over === n.fixes.length ? "t-green" : "dim"}>{`ci passano ${over} fasce su ${n.fixes.length}`}</small> : null}</span>
          <button className="btn primary" disabled={!t || n.fixes.length < 3 || Boolean(n.wait)} onClick={() => void act("place", { net: n.id, city }).then((r) => r && sfx.numbers(r.bad ? "male" : "trovato"))}>{t ? `È ${t.city}` : "È qui"}</button>{n.wait ? <small className="t-amber">{"si riprova fra "}<Until at={n.wait} off={off} /></small> : null}
        </section>)}
      {n.fixes.length ? <section><span className="label">I rilevamenti</span><ul className="nu-fixes">{n.fixes.map((f, i) => <li key={f.city}><i style={{ background: String(BAND[i % BAND.length]) }} aria-hidden="true" /><b>{f.city}</b><span>{`${Math.round(f.deg)}°, più o meno ${Math.round(f.wide)}`}</span><small className="faint">{f.n === 1 ? "un ascolto" : `${f.n} ascolti`}</small></li>)}</ul></section> : null}
      {n.vices.length ? <section><span className="label">Indizi dal microfono</span><ul className="nu-vices">{n.vices.map((k) => <li key={k}><b>{VICES[k].geo}</b><small className="dim">{VICES[k].label}</small></li>)}</ul></section> : null}
    </>
  );
}
