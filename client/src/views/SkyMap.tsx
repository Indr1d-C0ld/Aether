// Il meteo: la carta del mondo, da ieri a fra tre giorni, e il tabellone di ogni città.
import { useEffect, useMemo, useState } from "react";
import { LEVELS } from "../../../shared/air.ts";
import { WEATHER, type Weather } from "../../../shared/crowd.ts";
import type { Frame, MapSky } from "../../../shared/sky.ts";
import { sfx } from "../audio.ts";
import { CARTA_H, CARTA_W, cartaX, cartaY, drawCarta, HEAT, LAYERS, type Layer } from "../sky-art.ts";
import { Live } from "./BenchBits.tsx";
import { deg, isNight, Level, useAsk, Wx, type P } from "./Sky.tsx";

type Cellina = { w: Weather; t: number; wind: number; rain: number };
type Row = { at: number; local: string; mine: Cellina; desk: Cellina };
export function Chart({ v, says }: P) {
  const [who, setWho] = useState<"tua" | "ufficio">("tua"), [layer, setLayer] = useState<Layer>("cielo"), [i, setI] = useState(4), [play, setPlay] = useState(false), [city, setCity] = useState(v.city);
  const base = Math.floor(v.now / 3600_000), frames = useAsk<Frame[]>("frames", { who }, [who, base]), places = useAsk<MapSky>("map", {}, [base]), rows = useAsk<Row[]>("table", { city }, [city, base]);
  useEffect(() => { if (!play) return; const t = window.setInterval(() => setI((n) => (n + 1) % 17), 700); return () => window.clearInterval(t); }, [play]);
  const towns = useMemo(() => places?.towns ?? [], [places]), f = frames?.[i], me = f?.towns.find((q) => q[0] === city), h = f?.h ?? 0;
  const near = [...towns].sort((a, b) => a.city.localeCompare(b.city)), days = h === 0 ? "adesso" : h < 0 ? `${-h} ore fa` : `fra ${h} ore`;
  return (
    <>
      <div className="rg-pills" role="group" aria-label="Che cosa si vede">{(Object.keys(LAYERS) as Layer[]).map((k) => <button key={k} aria-pressed={layer === k} className={`btn small ${layer === k ? "on" : ""}`} onClick={() => (sfx.sky("tasto"), setLayer(k))}>{LAYERS[k]}</button>)}</div>
      {f ? <Live w={CARTA_W} h={CARTA_H} focus={towns.length ? cartaX(towns.find((t) => t.city === city)?.x ?? 160) : undefined} label={`La carta del tempo, ${days}`} draw={(g, t) => drawCarta(g, { frame: f, ms: (base + f.h) * 3600_000, layer, pick: city, towns, key: `${h <= 0 ? "v" : who}|${base}|${h}` }, t)}
        spots={towns.map((t) => ({ id: t.city, x: cartaX(t.x) - 6, y: cartaY(t.y) - 6, w: 12, h: 12, label: t.city, onClick: () => (sfx.sky("tasto"), setCity(t.city)) }))} className="sk-carta" /> : <p className="dim">La carta si sta stampando…</p>}
      <div className="sk-time">
        <button className="btn" aria-label={play ? "Ferma" : "Fai scorrere il tempo"} onClick={() => (sfx.sky("tasto"), setPlay(!play))}>{play ? "❚❚" : "▶"}</button>
        <input type="range" min={0} max={16} value={i} aria-label="L'ora della carta" aria-valuetext={days} onChange={(e) => (setPlay(false), setI(Number(e.target.value)))} />
        <b className={h > 0 ? "t-amber" : "t-cyan"}>{days}</b>
      </div>
      {layer === "gradi" ? <div className="sk-heat" aria-hidden="true">{HEAT.map(([t, c]) => <span key={t} style={{ background: String(c) }}>{deg(t)}</span>)}</div> : layer === "pioggia" ? <p className="faint">Verde debole, giallo forte, rosso violenta; azzurro e bianco è neve.</p> : <p className="faint">A sono le alte pressioni, B le basse. I denti blu portano il freddo, le mezze lune rosse il caldo.</p>}
      <div className="rg-pills" role="group" aria-label="Di chi è la previsione">
        <button aria-pressed={who === "tua"} className={`btn small ${who === "tua" ? "on" : ""}`} onClick={() => (sfx.sky("tasto"), setWho("tua"))}>{`La tua, ${v.skill}%`}</button>
        <button aria-pressed={who === "ufficio"} className={`btn small ${who === "ufficio" ? "on" : ""}`} onClick={() => (sfx.sky("tasto"), setWho("ufficio"))}>{`L'Ufficio, ${v.desk}%`}</button>
        <small className="faint">Il passato è uguale per tutti. Il futuro dipende da chi lo disegna.</small>
      </div>
      {says}
      <section>
        <span className="spread sk-pick"><label className="rg-field in"><span className="label">In quale città</span><select value={city} onChange={(e) => setCity(e.target.value)}>{near.map((t) => <option key={t.city} value={t.city}>{t.city}</option>)}</select></label>{me ? <span className="sk-now"><Wx w={me[1]} /><b>{deg(me[2])}</b><span className="dim">{`${WEATHER[me[1]]}, ${me[3]} km/h`}</span><Level n={me[6]} /></span> : null}</span>
        {rows ? <div className="sk-tabwrap"><table className="sk-tab"><thead><tr><th>Quando</th><th colSpan={2}>Secondo te</th><th colSpan={2}>L'Ufficio</th></tr></thead><tbody>{rows.filter((_, k) => k % 2 === 1).map((r) => { const hr = Number(r.local.split(" ").at(-1)); return <tr key={r.at}><th scope="row">{r.local}</th><td><Wx w={r.mine.w} night={isNight(hr)} /></td><td>{deg(r.mine.t)}<span className="sk-kmh">{`${r.mine.wind} km/h`}</span></td><td><Wx w={r.desk.w} night={isNight(hr)} /></td><td className="dim">{deg(r.desk.t)}<span className="sk-kmh">{`${r.desk.wind} km/h`}</span></td></tr>; })}</tbody></table></div> : null}
      </section>
      <section><span className="label">Dove il tempo fa sul serio, adesso</span>{towns.some((t) => t.level) ? <ul className="sk-hot">{[...towns].filter((t) => t.level).sort((a, b) => b.level - a.level).slice(0, 12).map((t) => <li key={t.city}><button onClick={() => (sfx.sky("tasto"), setCity(t.city))}><Wx w={t.w} /><b>{t.city}</b><span>{deg(t.t)}</span><Level n={t.level} /></button></li>)}</ul> : <p className="dim">{`Ovunque ${LEVELS[0]}. Dura poco.`}</p>}</section>
    </>
  );
}
