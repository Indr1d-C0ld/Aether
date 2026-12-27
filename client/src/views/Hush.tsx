// Quello che c'è nell'aria di una scheda, e l'impostazione per averne di meno.
import { useEffect, useRef, useState } from "react";
import type { Air, Mood } from "../../../shared/air-of.ts";
import { audioOn } from "../audio.ts";
import { hushPlay } from "../hush-sound.ts";
import { hushRoom, hushSet } from "../hush.ts";
import { net } from "../net.ts";

const seen = (i: string, o?: string) => net.do("air", o ? { i, o } : { i }, true);
export function Hush({ air, view, busy }: { air: Air | null; view: string; busy: boolean }) {
  const [said, setSaid] = useState<{ v: string; t: string } | null>(null), hands = useRef(false), h = air && air.v === view && air.h && !busy ? air : null;
  useEffect(() => { hushSet(busy ? null : air, view, (i) => void seen(i)); }, [air?.i, view, busy]);
  useEffect(() => setSaid(null), [view]);
  useEffect(() => { const d = () => (hands.current = true), u = () => (hands.current = false); window.addEventListener("pointerdown", d), window.addEventListener("pointerup", u), window.addEventListener("pointercancel", u); return () => (window.removeEventListener("pointerdown", d), window.removeEventListener("pointerup", u), window.removeEventListener("pointercancel", u)); }, []);
  useEffect(() => { if (!h) return; let left = 9 + (h.s % 24); const id = setInterval(() => { if (document.hidden || hands.current || !audioOn() || !hushRoom()) return; left -= 1; if (left > 0) return; if (hushPlay(h.h!)) clearInterval(id), void seen(h.i); }, 1000); return () => clearInterval(id); }, [h?.i]);
  if (said && said.v === view) return <section className="hush"><p>{said.t}</p></section>;
  if (!air?.o || air.v !== view || busy) return null;
  return <section className="hush"><p>{air.t}</p><span className="rg-pills">{air.o.map(([k, l]) => <button key={k} className="btn" onClick={() => void seen(air.i, k).then((r) => { const d = r.data as { says?: string } | undefined; if (d?.says) setSaid({ v: view, t: d.says }); })}>{l}</button>)}</span></section>;
}
const MOODS: [Mood, string, string][] = [["piena", "Piena", "Il mondo com'è."], ["lieve", "Lieve", "Restano solo le cose più miti."]];
export function MoodPanel() {
  const [m, set] = useState<Mood | null>(null), take = (r: { data?: unknown }) => { const d = r.data as { mood?: Mood } | undefined; if (d?.mood) set(d.mood); };
  useEffect(() => void net.do("air", { cmd: "view" }, true).then(take), []);
  return <section className="panel"><div className="panel-head"><span className="label">Atmosfera</span><span className="chip">{m === "lieve" ? "lieve" : "piena"}</span></div><div className="panel-body list"><p className="dim" style={{ margin: 0, fontSize: 13 }}>Alcune cose del mondo possono mettere a disagio. Niente sangue e niente spaventi improvvisi. Si cambia quando si vuole, e non si perde niente.</p><span className="rg-pills">{MOODS.map(([k, l]) => <button key={k} className={`btn ${m === k ? "primary" : ""}`} aria-pressed={m === k} onClick={() => void net.do("air", { cmd: "mood", v: k }, true).then(take)}>{l}</button>)}</span>{m ? <small className="faint">{MOODS.find((x) => x[0] === m)![2]}</small> : null}</div></section>;
}
