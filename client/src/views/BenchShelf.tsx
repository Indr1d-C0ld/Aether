// La mensola: quello che si è comprato, trovato, rimesso in piedi. Si usa, si vende, si regala, si vernicia.
import { useEffect, useRef, useState } from "react";
import { GEMS, SHELF_MAX, USES_DAY, modelById, type UnitView } from "../../../shared/bench.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { Dev, GEM_TONE, Stars, lookOf, nameOf, type P } from "./BenchBits.tsx";
import { Custom } from "./BenchWork.tsx";
import { glide } from "../hooks.ts";

type Which = "tutti" | "vivi" | "rotti";
const WHICH: Record<Which, string> = { tutti: "Tutto", vivi: "Funziona", rotti: "Da riparare" };
let lastWhich: Which = "tutti";
export function ShelfTab({ v, act, says, open, go }: P) {
  const [how, setHow] = useState<Which>(lastWhich);
  const [sel, setSel] = useState<string | null>(null);
  const rows = v.shelf.filter((u) => how === "tutti" || u.fixed === (how === "vivi"));
  const u = v.shelf.find((x) => x.id === sel) ?? null;
  const value = v.shelf.reduce((s, x) => s + x.value, 0);
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="spread ph-bar">
        <span className="rf-row" role="group" aria-label="Che cosa mostrare">{(Object.keys(WHICH) as Which[]).map((k) => <button key={k} className={`btn small ${how === k ? "on" : ""}`} aria-pressed={how === k} onClick={() => (sfx.click(), (lastWhich = k), setHow(k))}>{WHICH[k]}</button>)}</span>
        <small className="faint">{`${v.shelf.length} su ${SHELF_MAX} · vale ${fmtCr(value)}`}</small>
      </div>
      {says}
      {u ? <Detail key={u.id} u={u} v={v} act={act} open={open} close={() => setSel(null)} /> : null}
      {rows.length ? (
        <div className="bn-shelf">
          {rows.map((x) => (
            <button key={x.id} className={`bn-dev ${sel === x.id ? "on" : ""}`} aria-pressed={sel === x.id} onClick={() => (sfx.click(), x.fixed ? setSel(sel === x.id ? null : x.id) : open(x.id))}>
              <Dev m={x.model} look={lookOf(x)} />
              <b>{nameOf(x.model)}</b>
              {x.gem ? <span className={`chip ${GEM_TONE[x.gem]}`}>{GEMS[x.gem].label}</span> : null}
              {x.fixed ? <Stars n={x.stars} /> : <small className="t-amber">{x.done.length ? "a metà lavoro" : "da riparare"}</small>}
            </button>
          ))}
        </div>
      ) : <p className="dim">{v.shelf.length ? "Di questi non ce n'è." : "La mensola è vuota. Al mercatino c'è sempre qualcosa che aspetta una seconda occasione."} {v.shelf.length ? null : <button className="ph-link" onClick={() => go("mercatino")}>Vai al mercatino</button>}</p>}
    </div>
  );
}

function Detail({ u, v, act, open, close }: { u: UnitView; close: () => void } & Pick<P, "v" | "act" | "open">) {
  const m = modelById.get(u.model)!;
  const [paint, setPaint] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => void box.current?.scrollIntoView({ block: "nearest", behavior: glide() }), []);
  const [pid, setPid] = useState("");
  const seeks = v.seeks.filter((s) => s.model === u.model && u.stars >= 3);
  const ok = async (cmd: string, more: Record<string, unknown>, end = false) => { const d = await act(cmd, { unit: u.id, ...more }); if (!d) return; cmd === "sell" ? sfx.cash() : cmd === "use" ? sfx.bench("acceso") : sfx.ok(); if (end) close(); };
  if (!u.fixed) return <span className="rf-row"><button className="btn primary" onClick={() => open(u.id)}>Aprilo sul banco</button></span>;
  return (
    <section ref={box} className="bn-detail">
      {paint ? <Custom u={u} act={act} /> : (
        <div className="bn-custom">
          <Dev m={u.model} look={lookOf(u)} k={2} />
          <div>
            <span className="bn-name"><b>{m.name}</b> <small className="faint">{`${m.maker}, ${m.year}`}</small></span>
            <p className="dim">{m.what}</p>
            <p>{m.tale}</p>
            {u.gem ? <p className={`t-${GEM_TONE[u.gem]}`}><b>{GEMS[u.gem].label}</b>: <span>{GEMS[u.gem].note}</span></p> : null}
            {u.mods.length ? <span className="ph-tags">{u.mods.map((k) => <span key={k} className="chip cyan">{m.mods.find((x) => x.id === k)?.label}</span>)}</span> : null}
          </div>
        </div>
      )}
      <div className="bn-acts">
        <button className="btn" disabled={u.used || v.usesLeft < 1} onClick={() => void ok("use", {})}><span>{m.use}</span><small>{u.used ? "già fatto, oggi" : v.usesLeft < 1 ? `${USES_DAY} volte al giorno bastano` : `ancora ${v.usesLeft} per oggi`}</small></button>
        <button className={`btn ${paint ? "on" : ""}`} aria-pressed={paint} onClick={() => (sfx.click(), setPaint(!paint))}><span>Personalizza</span><small>colore, spia, modifiche</small></button>
        {seeks.map((s) => <button key={s.id} className="btn primary" onClick={() => void ok("sell", { seek: s.id }, true)}><span>{`Portalo a ${s.who.name ?? s.who.handle}`}</span><small>{fmtCr(s.pay * (u.gem ? GEMS[u.gem].x : 1))}</small></button>)}
        <button className="btn" onClick={() => void ok("sell", {}, true)}><span>Vendilo in piazza</span><small>{fmtCr(u.value)}</small></button>
      </div>
      {v.friends.length ? (
        <span className="rf-row bn-gift">
          <label className="bn-sel"><span className="label">Regalalo a</span><select value={pid} onChange={(e) => setPid(e.target.value)}><option value="">scegli…</option>{v.friends.map((f) => <option key={f.id} value={f.id}>{f.name ?? f.handle}</option>)}</select></label>
          <button className="btn small" disabled={!pid} onClick={() => void ok("give", { pid }, true)}>Regala</button>
        </span>
      ) : null}
    </section>
  );
}
