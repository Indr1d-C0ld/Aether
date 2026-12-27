// La finestra: qualcuno passa, si riconosce dalla forma o si fotografa. E, sotto, le fotografie.
import { useEffect, useRef, useState } from "react";
import { HUM_SAYS, Flyby } from "../traffic-sound.ts";
import { LAMPS } from "../../../shared/lamps.ts";
import { modelById, type Pass, type Photo } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { drawPhoto, drawWindow, lampAt, passAt, PH_H, PH_W, WN_H, WN_W, wantOf } from "../traffic-sky.ts";
import { Live } from "./BenchBits.tsx";
import { kmOf, nameOf, when, type P } from "./TrafficBits.tsx";
import { Tiny } from "./Travel.tsx";

export function Skylight(p: P) {
  const { v, act, says, sel, pick } = p, [pass, setPass] = useState<Pass | null>(null), [cam, setCam] = useState(false), [focus, setFocus] = useState(0.2), [named, setNamed] = useState<string[]>([]), [ok, setOk] = useState(false), [shot, setShot] = useState<Photo | null>(null), [over, setOver] = useState(true), t0 = useRef(0), fly = useRef<Flyby | null>(null), busy = useRef(false), lens = useRef(0.2), stage = useRef<HTMLDivElement>(null);
  lens.current = focus; const at = () => (pass ? Math.min(1, (performance.now() - t0.current) / (pass.secs * 1000)) : 0), away = v.sky !== v.skies[0];
  const look = async (bid?: string) => { if (busy.current) return; busy.current = true; const r = await act("window", bid ? { bid } : {}); busy.current = false; if (!r) return; setShot(null), setNamed([]), setOk(false); if (!r.pass) return setPass(null); t0.current = performance.now(), setOver(false), setPass(r.pass), setCam(false), stage.current?.scrollIntoView({ block: "nearest" }), sfx.traffic("foglio"); };
  useEffect(() => { if (sel && !away) { const b = sel; pick(null), void look(b); } }, []);
  useEffect(() => { if (!pass) return; const f = (fly.current = new Flyby()); f.start(pass.hum); const t = window.setInterval(() => { const u = at(); f.at(u, pass.high); if (u >= 1) setOver(true), window.clearInterval(t), f.stop(); }, 120); return () => { window.clearInterval(t), f.stop(); }; }, [pass]);
  const shoot = async () => { if (!pass || busy.current || over) return; busy.current = true; const u = at(), x = pass.lamp ? lampAt(pass, u, performance.now()).x : passAt(pass, u).x, off = Math.max(-3, Math.min(3, (x - WN_W / 2) / 116)), sharp = Math.max(0, 1 - Math.abs(lens.current - wantOf(pass, u)) * 2.6); sfx.traffic("scatto"); const r = await act("shoot", { off, sharp }); busy.current = false; if (r?.photo) setShot(r.photo), setCam(false), sfx.traffic(r.bad ? "male" : "bene"); };
  const guess = async (m: string) => { if (busy.current) return; busy.current = true; const r = await act("name", { model: m }); busy.current = false; if (!r) return; setNamed((l) => [...l, m]), setOk(!r.bad), sfx.traffic(r.bad ? "male" : "bene"); };
  const near = v.blips.filter((b) => !b.car && !b.silent && !b.fast && b.bid !== "sentinella" && b.bid !== "vigilia" && b.bid !== "accanto" && kmOf(b) < 58 + v.rig.eye * 45).sort((a, b) => kmOf(a) - kmOf(b)).slice(0, 6), lights = v.sights.filter((s) => s.live), done = ok || named.length >= 2;
  if (away) return <section className="rg-sheet">{says}<b>Quel lucernario è altrove</b><p className="dim">{`Stai ascoltando il cielo di ${v.sky}. Alla finestra si guarda quello sopra la tua testa.`}</p><button className="btn primary" onClick={() => void act("sky", { city: v.skies[0] })}>{`Torna sopra ${v.skies[0]}`}</button></section>;
  return (
    <>
      <div className="tf-window" ref={stage}><Live w={WN_W} h={WN_H} focus={240} label={pass ? "Qualcosa passa davanti al lucernario" : "Il lucernario, con il cielo di adesso"} draw={(g, t) => drawWindow(g, { hour: v.hour, w: v.w, city: v.sky, pass: over ? null : pass, u: at(), eye: v.rig.eye > 0, finder: cam && pass && !over ? { focus: lens.current, want: wantOf(pass, at()), lens: v.rig.lens > 0 } : null, guard: Boolean(v.guard && !v.guard.hid) }, t)} /></div>
      {pass && !over ? <div className="tf-cam">
        {cam ? <><label><small className="dim">Messa a fuoco</small><input type="range" className="nu-range" min={0} max={100} value={Math.round(focus * 100)} onChange={(e) => { const n = Number(e.target.value) / 100; setFocus(n); }} /></label><button className="btn primary" onClick={() => void shoot()}>Scatta</button><button className="btn" onClick={() => setCam(false)}>Posa la macchina</button></> : <><button className="btn primary" disabled={Boolean(shot) || pass.fog} onClick={() => (setCam(true), sfx.traffic("fuoco"))}>Prendi la macchina fotografica</button><small className="dim">{`Si sente ${pass.hum === 7 || !HUM_SAYS[pass.hum] ? "solo il vento" : HUM_SAYS[pass.hum]}.`}</small></>}
      </div> : null}
      {says}
      {shot ? <figure className="tf-shot"><Tiny w={PH_W} h={PH_H} k={1.6} paint={drawPhoto} id={JSON.stringify(shot)} label="La fotografia appena fatta" /><figcaption className="dim">{`${shot.score} punti su cento`}</figcaption></figure> : null}
      {pass && pass.opts.length ? <section className="rg-sheet"><b>{done ? modelById.get(pass.model)!.name : pass.fog ? "Che cos'era, a orecchio?" : "Che cos'era?"}</b>{done ? <p className="dim">{modelById.get(pass.model)!.note}</p> : <div className="rg-pills">{pass.opts.map((m) => <button key={m} className="btn" disabled={named.includes(m)} onClick={() => void guess(m)}>{modelById.get(m)!.name}</button>)}</div>}</section> : null}
      <section><span className="rg-pills"><button className="btn primary" disabled={Boolean(pass) && !over} onClick={() => void look()}>{pass ? "Aspetta il prossimo" : "Affacciati"}</button></span>
        {lights.length ? <p className="t-amber">{`Per strada c'è gente con il naso all'insù: ${lights[0]!.place}. `}<button className="btn small" disabled={Boolean(pass) && !over} onClick={() => void look(lights[0]!.id)}>Guarda da quella parte</button></p> : null}
        {near.length ? <div><span className="label">Chi si può vedere adesso</span><span className="rg-pills">{near.map((b) => <button key={b.bid} className="btn small" disabled={Boolean(pass) && !over} onClick={() => void look(b.bid)}>{`${nameOf(b)}, ${Math.round(kmOf(b))} km`}</button>)}</span></div> : <p className="dim">Sotto l'orizzonte basso non c'è nessuno di vicino. Affacciarsi non costa niente.</p>}</section>
      <Album {...p} />
    </>
  );
}
function Album({ v, act }: P) {
  const [open, setOpen] = useState<string | null>(null), x = v.photos.find((q) => q.id === open), title = (q: Photo) => (q.lamp ? LAMPS[q.lamp].label : modelById.get(q.model)!.name);
  return <section><span className="spread"><span className="label">Le fotografie</span><small className="dim">{`${v.photos.length} su 60`}</small></span>
    {x ? <div className="rg-sheet tf-open"><Tiny w={PH_W} h={PH_H} k={1.8} paint={drawPhoto} id={JSON.stringify(x)} label={title(x)} /><b>{title(x)}</b><small className="dim">{`${x.city}, ${when(x.at)} · ${x.score} punti su cento`}</small><span className="rg-pills"><button className="btn small" aria-pressed={x.keep} onClick={() => void act("keep", { id: x.id }).then((r) => r && sfx.traffic("spillo"))}>{x.keep ? "Rimetti nella scatola" : "Appendila"}</button><button className="btn small" disabled={x.score < 45} onClick={() => void act("sell", { id: x.id }).then((r) => r && (sfx.traffic("timbro"), setOpen(null)))}>Vendila</button><button className="btn small" onClick={() => void act("drop", { id: x.id }).then((r) => r && (sfx.traffic("foglio"), setOpen(null)))}>Buttala</button></span></div> : null}
    {v.photos.length ? <ul className="tf-photos">{v.photos.map((q) => <li key={q.id}><button className={open === q.id ? "on" : ""} onClick={() => (sfx.traffic("foglio"), setOpen(open === q.id ? null : q.id))}><Tiny w={PH_W} h={PH_H} k={0.6} paint={drawPhoto} id={JSON.stringify(q)} label={title(q)} /><span><b>{title(q)}</b><small className="dim">{q.keep ? "appesa alla trave" : `${q.score} punti`}</small></span></button></li>)}</ul> : <p className="dim">La scatola è vuota. Serve qualcuno che passi, e un dito svelto.</p>}</section>;
}
