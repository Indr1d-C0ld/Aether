// Al volante: la strada in prospettiva, quattro comandi, e poi il racconto del viaggio con la curva della velocità.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { driveStart, driveTick, HZ, MODELS, TRACK, trackOf, type DriveInput, type DriveResult, type DriveSpec, type FurgoReply, type FurgoView } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { drawRoad, landOf, ROAD_H, ROAD_W } from "../van-road.ts";
import { isTyping, Stage } from "./AgencyBits.tsx";
import { Bar, hhmm } from "./PhoneBits.tsx";
import { fmtN, Gains } from "./Travel.tsx";
import { LAND_NAME, liveryOf, secs, SpeedTrace } from "./VanBits.tsx";

const KEYS: Record<string, number> = { ArrowLeft: 1, a: 1, ArrowRight: 2, d: 2, ArrowDown: 4, s: 4, " ": 8 };
type Drive = NonNullable<FurgoView["drive"]>;
export function DriveGame({ v, q, onEnd, onQuit }: { v: FurgoView; q: Drive; onEnd: (input: DriveInput) => void; onQuit: () => void }) {
  const { spec } = q;
  const track = useMemo(() => trackOf(spec), [spec]);
  const van = useMemo(() => liveryOf(v), []); // eslint-disable-line -- la vernice non cambia per strada
  const g0 = useRef({ st: driveStart(track), acc: 0, key: 0, last: 0, steer: 0, input: [] as DriveInput, done: 0, sent: false, hum: 0 });
  const [on, setOn] = useState(false);
  const [, bump] = useState(0);
  const c = g0.current;
  const press = useCallback((bit: number, down: boolean) => { c.key = down ? c.key | bit : c.key & ~bit; if (down && bit === 8 && !c.st.horn) sfx.van(spec.siren ? "sirena" : v.van.model === "sorbetto" ? "carillon" : v.van.model === "calabrone" ? "peppe" : "clacson"); }, [c, spec.siren, v.van.model]);
  useEffect(() => {
    if (!on) return;
    const key = (down: boolean) => (e: KeyboardEvent) => { const b = KEYS[e.key]; if (!b || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!e.repeat) press(b, down); };
    const kd = key(true), ku = key(false), off = () => (c.key = 0);
    window.addEventListener("keydown", kd), window.addEventListener("keyup", ku), window.addEventListener("blur", off);
    return () => (window.removeEventListener("keydown", kd), window.removeEventListener("keyup", ku), window.removeEventListener("blur", off));
  }, [on, press, c]);
  const { st } = c;
  const zone = track.zones.find((z) => st.s > z.a - 60 && st.s < z.b);
  const land = landOf(spec, st.s);
  const hold = (bit: number, label: string, note: string, cls = "") => (
    <button className={`btn ${cls} ${c.key & bit ? "on" : ""}`} disabled={!on || Boolean(st.end)} onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* già andato */ } press(bit, true); }} onPointerUp={() => press(bit, false)} onPointerCancel={() => press(bit, false)} onLostPointerCapture={() => press(bit, false)} onContextMenu={(e) => e.preventDefault()}><span>{label}</span><small>{note}</small></button>
  );
  const msg = st.end === "ok" ? ["Arrivo.", "green"] : st.end ? ["Fermi sul ciglio della strada.", "red"] : st.slide ? ["Slitta: raddrizza!", "red"] : Math.abs(st.x) > 1.02 ? ["Fuori strada: rientra!", "amber"] : zone ? st.v > zone.lim + 4 ? [`Limite ${zone.lim}: rallenta!`, "red"] : [`Limite ${zone.lim}`, "amber"] : [LAND_NAME[land], "dim"];
  return (
    <div className="ag-play fg-drive">
      <Stage
        w={ROAD_W} h={ROAD_H} label={`La strada da ${q.from} a ${q.to}`} className="drive"
        draw={(g, t, dt) => {
          if (on && !st.end) {
            c.acc += dt;
            while (c.acc >= 1000 / HZ && !st.end) {
              c.acc -= 1000 / HZ;
              if (c.key !== c.last) c.input.push([st.t, c.key]), (c.last = c.key);
              const was = { hits: st.hits, cards: st.cards, near: st.near, fines: st.fines };
              driveTick(spec, track, st, c.key);
              if (st.hits > was.hits) sfx.van("urto"); else if (st.cards > was.cards) sfx.van("cartolina"); else if (st.fines > was.fines) sfx.van("multa"); else if (st.near > was.near) sfx.van("sfiora");
              if (st.t % 5 === 0) sfx.engine(st.v, v.van.model === "silenzio");
            }
            bump((n) => n + 1);
            if (st.end) (c.done = t), sfx.van(st.end === "ok" ? "arrivo" : "fermo");
          }
          c.steer += (((c.key & 2 ? 1 : 0) - (c.key & 1 ? 1 : 0)) - c.steer) * 0.25;
          drawRoad(g, { spec, track, st, frac: st.end ? 0 : Math.min(1, c.acc / (1000 / HZ)), van, from: q.from, to: q.to, steer: st.end ? 0 : c.steer }, t);
          if (c.done && t - c.done > 1100 && !c.sent) (c.sent = true), onEnd(c.input);
        }}
      >
        {on ? null : (
          <div className="ag-brief">
            <b>{`${q.from} → ${q.to}`}</b>
            <p>{`${fmtN(q.km)} km, ${WEATHER[spec.sky]}, ${hhmm(spec.hour)}. Il motore spinge da solo: tu sterza, frena dove c'è un limite, suona a chi dorme.`}</p>
            <p className="dim">Le cartoline volanti si prendono passandoci sopra. Buche, cantieri e chi arriva di fronte si evitano.</p>
            <span className="rf-row"><button className="btn primary" autoFocus onClick={() => (sfx.van("avvia"), setOn(true))}>Gira la chiave</button><button className="btn" onClick={onQuit}>Resta qui</button></span>
          </div>
        )}
      </Stage>
      <p className={`ag-msg t-${msg[1]}`} aria-live="polite">{on ? msg[0] : `${MODELS[v.van.model].label}, pronto.`}</p>
      <div className="ag-hud">
        <Bar label="Velocità" v={Math.round(st.v)} max={spec.vmax} tone={zone && st.v > zone.lim + 4 ? "red" : "cyan"} note={`${Math.round(st.v)} km/h`} />
        <Bar label="Lamiera" v={Math.round(st.whole)} max={100} tone={st.whole > 60 ? "green" : st.whole > 30 ? "amber" : "red"} note={`${Math.round(st.whole)}%`} />
        <Bar label="Tragitto" v={Math.round(st.s)} max={TRACK} tone="violet" note={`${Math.round((st.s / TRACK) * 100)}%`} />
      </div>
      <div className="fg-keys">{hold(1, "Sinistra", "←", "wide")}{hold(4, "Freno", "↓")}{hold(8, spec.siren ? "Sirena" : "Clacson", "spazio")}{hold(2, "Destra", "→", "wide")}</div>
      <span className="spread"><small className="faint">{st.cards ? (st.cards === 1 ? "Una cartolina" : `${st.cards} cartoline`) : "Da tastiera: frecce, e spazio per il clacson."}</small>{on && !st.end ? <button className="btn small" onClick={onQuit}>Torna indietro</button> : null}</span>
    </div>
  );
}

const VERDICT = (r: DriveResult) => (r.end === "rotto" ? "A piedi" : r.end === "tardi" ? "Arrivati, ma domani" : r.score >= 95 ? "Da raccontare" : r.score >= 85 ? "Guida limpida" : r.score >= 65 ? "Arrivati interi" : r.score >= 40 ? "Arrivati, più o meno" : "Meglio non chiedere");
export function driveRows(r: DriveResult): [string, string][] {
  return [["Tempo", secs(r.secs)], ["Velocità media", `${r.avg} km/h`], ["Punta", `${r.peak} km/h`], ["Urti", fmtN(r.hits)], ["Sfiorati", fmtN(r.near)], ["Cartoline", fmtN(r.cards)], ["Multe", fmtN(r.fines)], ["Fuori strada", `${r.off.toFixed(1)} s`], ["Clacson", fmtN(r.horn)], ["Carrozzeria all'arrivo", `${r.whole}%`]];
}
export function DriveOver({ d, text, gains, spec, close }: { d: NonNullable<FurgoReply["drive"]>; text: string; gains: string[]; spec: DriveSpec; close: () => void }) {
  return (
    <section className="fg-over">
      <div className={`fg-score ${d.r.score >= 85 ? "t-green" : d.r.score >= 40 ? "t-amber" : "t-red"}`}><b>{d.r.score}</b><small>su 100</small></div>
      <div>
        <b className="fg-title">{VERDICT(d.r)}</b>
        <span className="dim">{`${d.from} → ${d.to}, ${spec.lands.map((l) => LAND_NAME[l]).filter((x, i, l) => l.indexOf(x) === i).join(", ")}`}</span>
        <p>{text}</p>
        {gains.length ? <Gains l={gains} /> : null}
        <SpeedTrace r={d.r} />
        <dl className="rf-stats">{driveRows(d.r).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        <button className="btn primary" autoFocus onClick={close}>{d.r.end === "rotto" ? "Torna al furgone" : `Scendi a ${d.to}`}</button>
      </div>
    </section>
  );
}
