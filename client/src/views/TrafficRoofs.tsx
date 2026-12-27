// I tetti: altri orecchi, vicini e lontani. Il registratore per la notte, il proprio tetto in affitto, l'elicottero per chi sta con la Guardia.
import { fmtCr } from "../../../shared/rules.ts";
import { FAR_MAX, NEAR_MAX, type RoofRow } from "../../../shared/traffic.ts";
import { sfx } from "../audio.ts";
import { CH_H, CH_W, drawRoofs } from "../traffic-chart.ts";
import { Live } from "./BenchBits.tsx";
import { num, useBusy, type P } from "./TrafficBits.tsx";
import { Until } from "./Travel.tsx";

export function Roofs(p: P) {
  const { v, act, says, off } = p, near = v.roofs.filter((r) => r.kind === "vicino"), far = v.roofs.filter((r) => r.kind === "lontano"), own = near.filter((r) => r.own), running = useBusy(v.night && !v.night.ready ? v.night.until : 0, off), cool = useBusy(v.support + 20 * 3_600_000, off);
  const row = (r: RoofRow) => <li key={r.id} className={r.own ? "got" : ""}><span><b>{r.label}</b><small className="dim">{r.kind === "vicino" ? r.host : `${r.host} · ${num(r.km)} km`}</small></span>{r.own ? <button className="btn small" onClick={() => void act("unrent", { id: r.id }).then((x) => x && sfx.traffic("foglio"))}>Smonta</button> : <button className="btn small" disabled={v.credits < r.cost} onClick={() => void act("rent", { id: r.id }).then((x) => x && sfx.traffic("timbro"))}>{fmtCr(r.cost)}</button>}</li>;
  return (
    <>
      {says}
      <div className="tf-work"><div className="tf-paper"><Live w={CH_W} h={CH_H} label={`La carta dei tetti: coprono ${v.cover} parti su cento dell'orizzonte`} draw={(g, t) => drawRoofs(g, { mask: v.mask, roofs: near }, t)} /></div>
        <section className="rg-sheet"><b>{own.length >= 3 ? "Tre tetti, e un aereo non può più mentire" : "Un tetto solo sente. Tre, misurano."}</b><p className="dim">{own.length >= 3 ? "Lo stesso messaggio arriva a ognuno in un momento diverso. Dai ritardi si capisce da dove è partito davvero." : !own.length ? "Per ora hai solo il tuo. Con tre in affitto qui intorno, nelle indagini compare «Il ritardo»." : `Ne hai ${own.length} qui intorno. Con tre, nelle indagini compare «Il ritardo».`}</p><small className="dim">{`Il tuo tetto copre ${v.cover} parti su cento dell'orizzonte. ${v.hidden === 1 ? "Un mezzo, adesso, è nascosto dietro qualcosa." : v.hidden ? `${v.hidden} mezzi, adesso, sono nascosti dietro qualcosa.` : "Adesso non ti sfugge nessuno."}`}</small></section></div>
      <section><span className="spread"><span className="label">Qui intorno</span><small className="dim">{`${own.length} su ${NEAR_MAX}`}</small></span>{near.length ? <ul className="tf-reads">{near.map(row)}</ul> : <p className="dim">I tetti di qui si affittano guardando il proprio cielo.</p>}</section>
      <section><span className="spread"><span className="label">In altre città</span><small className="dim">{`${far.filter((r) => r.own).length} su ${FAR_MAX}`}</small></span><p className="dim">Da un tetto lontano si ascolta il cielo di là, come se fossi lì.</p><ul className="tf-reads">{far.map(row)}</ul></section>
      <section className="rg-sheet"><b>Il registratore</b><p className="dim">Otto ore di carta: scrive da solo chi passa mentre dormi. Prende solo quelli che si sentono bene.</p>{v.night ? (v.night.ready || !running ? <button className="btn primary" onClick={() => void act("paper").then((r) => r && sfx.traffic("foglio"))}>Leggi il rotolo</button> : <small className="t-amber">{"Sta scrivendo: ancora "}<Until at={v.night.until} off={off} /></small>) : <button className="btn" onClick={() => void act("leave").then((r) => r && sfx.traffic("tasto"))}>Accendilo e vai a dormire</button>}</section>
      <section className="rg-sheet"><b>Il tuo tetto</b><p className="dim">{v.lend ? `È in affitto: chi gioca altrove può ascoltare il cielo di ${v.home}. Finora ti ha reso ${fmtCr(v.lent)}.` : `Puoi darlo in affitto a chi vuole ascoltare il cielo di ${v.home}. Vedono gli aerei, non te.`}</p><button className="btn" aria-pressed={v.lend} onClick={() => void act("lend").then((r) => r && sfx.traffic("tasto"))}>{v.lend ? "Riprenditelo" : "Mettilo in affitto"}</button></section>
      {v.side === "blue" ? <section className="rg-sheet"><b>SENTINELLA 7</b><p className="dim">L'elicottero della Guardia può girare due ore sopra la tua città: chi ha da nascondere qualcosa dovrà tirare le tende.</p><button className="btn" disabled={cool || v.credits < 150} onClick={() => void act("support").then((r) => r && sfx.traffic("guardia"))}>{cool ? "È già uscito, oggi" : `Chiamalo · ${fmtCr(150)}`}</button></section> : null}
    </>
  );
}
