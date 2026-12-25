// L'officina (gli interni casella per casella, i pezzi in vendita) e la carrozzeria (vernice, insegne, manutenzione, altri furgoni).
import { useState } from "react";
import { fmtCr } from "../../../shared/rules.ts";
import { COLORS, fits, FUEL_CR, MODEL_IDS, MODELS, MOD_IDS, MODS, PAIRS, paintCost, pairsIn, PART_IDS, PARTS, PATTERN_IDS, PATTERNS, SIGN_IDS, SIGNS, STATS, SPOTS, statsOf, STAT_IDS, WHEELS, type ModId, type Paint, type Slot, type StatId } from "../../../shared/van.ts";
import { sfx } from "../audio.ts";
import { drawYard, YARD_H, YARD_W } from "../van-art.ts";
import { CELL, cellX, drawVanRoom, ROOM_H, ROOM_W } from "../van-room.ts";
import { Live } from "./BenchBits.tsx";
import { Bar } from "./PhoneBits.tsx";
import { liveryOf, paintSame, PieceImg, SignImg, StatBars, VanImg, type P } from "./VanBits.tsx";

const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const Eff = ({ e }: { e: Partial<Record<StatId, number>> }) => <span className="fg-eff">{STAT_IDS.filter((k) => e[k]).map((k) => <small key={k} style={{ color: STATS[k].color }}>{`${STATS[k].label} ${sgn(e[k]!)}`}</small>)}</span>;
type Show = "magazzino" | "tutti" | StatId;
export function Inside({ v, act, says, ctx }: P) {
  const [cell, setCell] = useState<number | null>(null);
  const [f, setF] = useState<Show>("tutti");
  const { slots, model } = v.van;
  const n = slots.length, cr = ctx.state.me.credits;
  const at = cell === null ? null : slots[cell] === "=" ? cell - 1 : cell;
  const here = at === null ? null : (slots[at] as ModId | null);
  const load = v.jobs.filter((j) => j.state === "presa" && j.aboard).reduce((q, j) => q + j.cells, 0);
  const pairs = pairsIn(slots);
  const count = (id: ModId) => v.bag.filter((x) => x === id).length;
  const list = MOD_IDS.filter((id) => (!MODS[id].only || MODS[id].only === model) && (f === "tutti" || (f === "magazzino" ? count(id) : (MODS[id].eff[f] ?? 0) > 0)));
  const spot = (id: ModId) => (at !== null && fits(slots, at, id) ? at : slots.findIndex((_, i) => fits(slots, i, id)));
  const place = (id: ModId) => void act("place", { id, at: spot(id) }).then((r) => r && (sfx.van("monta"), setCell(null)));
  const buy = (id: ModId) => void act("buyMod", { id }).then((r) => r && sfx.van("tasto"));
  const seen = at === null ? null : at;
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={ROOM_W} h={ROOM_H} label={`L'interno del furgone: ${slots.filter((x) => x && x !== "=").length} pezzi montati`} focus={240} draw={(g, t) => drawVanRoom(g, { model, paint: v.van.paint, slots, hour: v.hour, sky: v.sky, city: v.city, load, moving: Boolean(v.road) }, t, seen)}
        spots={slots.map((s, i) => ({ s, i })).filter((x) => x.s !== "=").map(({ s, i }) => ({ id: `c${i}`, x: cellX(n, i), y: 26, w: CELL * (s && s !== "=" ? MODS[s].w : 1), h: 78, label: s && s !== "=" ? MODS[s].label : `Casella ${i + 1}, libera`, tone: seen === i ? "on" : "", onClick: () => (sfx.van("tasto"), setCell(cell === i ? null : i)) }))} />
      {says}
      <div className="fg-two">
        <section>
          <span className="spread"><span className="label">{at === null ? "Tocca una casella" : `Casella ${at + 1}`}</span><small className="faint">{`${slots.filter((x) => x === null).length} libere su ${n}`}</small></span>
          {here ? <><b>{MODS[here].label}</b><p className="dim">{MODS[here].note}</p><Eff e={MODS[here].eff} /><button className="btn" onClick={() => void act("pull", { at }).then((r) => r && (sfx.van("monta"), setCell(null)))}>Smonta</button></> : <p className="dim">{at === null ? "Ogni pezzo occupa una o due caselle. Chi trasporta merce ha bisogno di caselle vuote; chi veglia, di tutte le altre." : "Libera. Scegli un pezzo dal magazzino."}</p>}
          <span className="label">Pezzi che vanno d'accordo</span>
          {pairs.length ? <ul className="ag-log">{pairs.map((p) => <li key={p.a + p.b} className="t-green">{`${MODS[p.a].label} e ${MODS[p.b].label.toLowerCase()}: ${p.note}`}</li>)}</ul> : <p className="dim">Certi pezzi, messi uno accanto all'altro, rendono di più. Quali, si scopre provando.</p>}
          <small className="faint">{`${pairs.length} su ${PAIRS.length} possibili`}</small>
        </section>
        <section><span className="label">Che cosa sa fare così</span><StatBars s={v.van.stats} was={statsOf([], model)} /></section>
      </div>
      <section>
        <span className="spread"><span className="label">I pezzi</span><select value={f} aria-label="Quali pezzi" onChange={(e) => setF(e.target.value as Show)}><option value="tutti">tutti</option><option value="magazzino">in magazzino</option>{STAT_IDS.map((k) => <option key={k} value={k}>{STATS[k].label.toLowerCase()}</option>)}</select></span>
        <div className="fg-mods">{list.map((id) => { const d = MODS[id], got = count(id), fit = got ? spot(id) >= 0 : false, on = slots.includes(id as Slot); return (
          <article key={id} className={on ? "on" : got ? "got" : ""}>
            <PieceImg id={id} /><span className="spread"><b>{d.label}</b><small className="faint">{d.w === 1 ? "una casella" : "due caselle"}</small></span><p className="dim">{d.note}</p><Eff e={d.eff} />{d.only ? <span className="chip violet">{`solo ${MODELS[d.only].label}`}</span> : null}
            {got ? <button className="btn small primary" disabled={!fit} onClick={() => place(id)}><span>Monta</span><small>{fit ? `nella casella ${spot(id) + 1}` : "non c'è posto"}</small></button> : on ? <small className="t-green">montato</small> : <button className="btn small" disabled={cr < d.cost} onClick={() => buy(id)}><span>Compra</span><small className="t-amber">{fmtCr(d.cost)}</small></button>}
          </article>
        ); })}</div>
      </section>
    </div>
  );
}

export function BodyShop({ v, act, says, ctx }: P) {
  const { van } = v, cr = ctx.state.me.credits;
  const [q, setQ] = useState<Paint>(van.paint);
  const [name, setName] = useState(van.name);
  const cost = paintCost(van.paint, q);
  const same = paintSame(q, van.paint);
  const sw = (k: "body" | "trim") => <div className="fg-swatch" role="group" aria-label={k === "body" ? "Il colore" : "La rifinitura"}>{Object.entries(COLORS).map(([id, c]) => <button key={id} className={q[k] === id ? "on" : ""} style={{ background: c.hex }} title={c.label} aria-label={c.label} aria-pressed={q[k] === id} onClick={() => (sfx.van("tasto"), setQ({ ...q, [k]: id }))} />)}</div>;
  const dice = () => { const p = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]!; sfx.van("chiave"); setQ({ body: p(Object.keys(COLORS)), trim: p(Object.keys(COLORS)), pattern: p(PATTERN_IDS.filter((x) => !PATTERNS[x].only || PATTERNS[x].only === van.model)), wheels: p(Object.keys(WHEELS)) }); };
  const part = Math.min(...PART_IDS.map((k) => van.wear[k]));
  return (
    <div className="panel-body list trip-body rf-body">
      <Live w={YARD_W} h={YARD_H} label="Il furgone in cortile, con la vernice che stai scegliendo" focus={240} draw={(g, t) => drawYard(g, { van: liveryOf(v, { paint: q, dirt: same ? van.dirt : 0 }), city: v.city, hour: v.hour, sky: v.sky, open: false, here: true, parabola: van.slots.includes("parabola"), tent: van.slots.includes("tenda"), road: false }, t)} />
      {says}
      <section>
        <span className="spread"><span className="label">La vernice</span><button className="btn small" onClick={dice}>Sorprendimi</button></span>
        <div className="fg-paint">
          <div><small className="faint">{`Il colore: ${COLORS[q.body]!.label.toLowerCase()}`}</small>{sw("body")}<small className="faint">{`La rifinitura: ${COLORS[q.trim]!.label.toLowerCase()}`}</small>{sw("trim")}</div>
          <div><small className="faint">Il motivo</small><span className="rf-row">{PATTERN_IDS.filter((k) => !PATTERNS[k].only || PATTERNS[k].only === van.model).map((k) => <button key={k} className={`btn small ${q.pattern === k ? "on" : ""}`} aria-pressed={q.pattern === k} onClick={() => (sfx.van("tasto"), setQ({ ...q, pattern: k }))}>{PATTERNS[k].label}</button>)}</span><small className="faint">Le ruote</small><span className="rf-row">{Object.entries(WHEELS).map(([k, w]) => <button key={k} className={`btn small ${q.wheels === k ? "on" : ""}`} aria-pressed={q.wheels === k} onClick={() => (sfx.van("tasto"), setQ({ ...q, wheels: k }))}>{w.label}</button>)}</span></div>
        </div>
        <span className="rf-row"><button className="btn primary" disabled={same || cr < cost} onClick={() => void act("paint", { paint: q }).then((r) => r && sfx.van("spruzzo"))}><span>Vernicia</span><small>{same ? "è già così" : fmtCr(cost)}</small></button>{same ? null : <button className="btn" onClick={() => setQ(van.paint)}>Lascia com'era</button>}</span>
      </section>
      <section>
        <span className="spread"><span className="label">Le insegne</span><small className="faint">{`${v.signs.length} su ${SIGN_IDS.length}`}</small></span>
        <div className="fg-signs">{SIGN_IDS.map((k) => { const s = SIGNS[k], mine = v.signs.includes(k); return <button key={k} className={van.sign === k ? "on" : ""} aria-pressed={van.sign === k} disabled={!mine && cr < s.cost} title={s.at.map((x) => SPOTS[x].label).join(", ")} onClick={() => void act("sign", { id: k }).then((r) => r && sfx.van("monta"))}><SignImg id={k} /><span><b>{s.label}</b><small className="faint">{s.at.length ? `${s.at.map((x) => SPOTS[x].label.toLowerCase()).join(", ")}. Dalle ${s.hours[0]} alle ${s.hours[1]}` : "passa ovunque, convince a metà"}</small></span>{mine ? null : <small className="t-amber">{fmtCr(s.cost)}</small>}</button>; })}</div>
      </section>
      <div className="fg-two">
        <section>
          <span className="spread"><span className="label">Sotto il cofano</span><small className={part < 40 ? "t-red" : "faint"}>{part < 40 ? "qualcosa cede" : "gira bene"}</small></span>
          {PART_IDS.map((k) => <div key={k} className="fg-part"><Bar label={PARTS[k].label} v={van.wear[k]} max={100} tone={van.wear[k] > 65 ? "green" : van.wear[k] > 35 ? "amber" : "red"} note={`${van.wear[k]}%`} /><button className="btn small" disabled={van.wear[k] >= 99 || cr < van.fix[k]} onClick={() => void act("fix", { id: k }).then((r) => r && sfx.van("chiave"))}><span>Ripara</span><small>{van.wear[k] >= 99 ? "come nuovo" : fmtCr(van.fix[k])}</small></button></div>)}
          <div className="fg-part"><Bar label="Serbatoio" v={van.fuel} max={MODELS[van.model].tank} tone={van.fuel > MODELS[van.model].tank * 0.3 ? "cyan" : "red"} note={`${van.fuel} l`} /><button className="btn small" disabled={van.fuel >= MODELS[van.model].tank || cr < FUEL_CR} onClick={() => void act("fuel").then((r) => r && sfx.van("pompa"))}><span>Fai il pieno</span><small>{fmtCr((MODELS[van.model].tank - van.fuel) * FUEL_CR)}</small></button></div>
          <div className="fg-part"><Bar label="Sporco" v={van.dirt} max={100} tone={van.dirt > 60 ? "red" : "amber"} note={`${van.dirt}%`} /><button className="btn small" disabled={van.dirt < 5} onClick={() => void act("wash").then((r) => r && sfx.van("spruzzo"))}><span>Lava</span><small>a mano</small></button></div>
        </section>
        <section>
          <span className="label">Il nome sulla portiera</span>
          <span className="rf-row"><input value={name} maxLength={14} placeholder="un nome corto" aria-label="Il nome del furgone" onChange={(e) => setName(e.target.value)} /><button className="btn" disabled={name === van.name} onClick={() => void act("name", { name }).then((r) => r && (setName(r.view.van.name), sfx.van("spruzzo")))}>Scrivi</button></span>
          <span className="label">Gli adesivi</span>
          <p className="dim">{v.stickers.length === 1 ? "Un adesivo solo: quello di casa." : `${v.stickers.length} città sul portellone: ${v.stickers.join(", ")}.`}</p>
        </section>
      </div>
      <section>
        <span className="spread"><span className="label">Il parco furgoni</span><small className="faint">{`${v.garage.filter((x) => x.have).length} su ${MODEL_IDS.length}`}</small></span>
        <div className="fg-garage">{v.garage.map(({ model, have }) => { const d = MODELS[model]; const cur = model === van.model; return (
          <article key={model} className={cur ? "on" : ""}>
            <VanImg l={cur ? liveryOf(v) : { model, paint: d.paint, sign: "niente", dirt: 0, stickers: [], name: "" }} />
            <span className="spread"><b>{d.label}</b><small className="faint">{`dal ${d.since}`}</small></span><p className="dim">{d.note}</p><p className="t-cyan">{d.perk}</p>
            <div className="fg-specs"><Bar label="Punta" v={d.vmax} max={150} tone="cyan" note={`${d.vmax} km/h`} /><Bar label="Tenuta" v={d.grip * 100} max={125} tone="green" note={`${Math.round(d.grip * 100)}`} /><Bar label="Robustezza" v={d.tough * 100} max={175} tone="amber" note={`${Math.round(d.tough * 100)}`} /><Bar label="Spazio" v={d.cells} max={12} tone="violet" note={`${d.cells} caselle`} /></div>
            {cur ? <b className="t-green">È quello che usi</b> : have ? <button className="btn" onClick={() => void act("switch", { id: model }).then((r) => r && (sfx.van("avvia"), setQ(r.view.van.paint), setName(r.view.van.name)))}>Usa questo</button> : <button className="btn" disabled={cr < d.cost} onClick={() => void act("buyVan", { id: model }).then((r) => r && sfx.van("arrivo"))}><span>Compra</span><small className="t-amber">{fmtCr(d.cost)}</small></button>}
          </article>
        ); })}</div>
      </section>
    </div>
  );
}
