// Il palazzo: tutti i vicini in una casa sola, vista in sezione. Si tocca un appartamento per bussare, ascoltare, dare una mano;
// nel proprio si arreda e si riposa; una volta a settimana si vota che cosa cambiare.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_MAX, FAVORS_DAY, LOOKS, PIECES, SLOTS, SLOT_IDS, SWAYS, WALLS_DAY, WORKS, restOf, type BlockFlat, type BlockMe, type BlockView, type SlotId, type WorkId } from "../../../shared/block.ts";
import { WEATHER, type CrowdNow } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { BLOCK_H, drawBlock } from "../block-art.ts";
import { net } from "../net.ts";
import type { Hit } from "../street-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { openPerson } from "../doors.ts";
import { ActBtn, FaceImg, Trust } from "./Bits.tsx";
import { dialogRef } from "../hooks.ts";

type Say = { text: string; gains: string[]; bad: boolean };
type Sheet = { canvas: HTMLCanvasElement | null; hits: Hit[] };
type Act = (cmd: string, more?: Record<string, unknown>) => Promise<void>;
const PLACE = ["primo piano, a sinistra", "primo piano, a destra", "secondo piano, a sinistra", "secondo piano, a destra", "terzo piano, a sinistra", "terzo piano, a destra", "quarto piano, a sinistra", "quarto piano, a destra", "ultimo piano, a sinistra", "ultimo piano, a destra"];

/** Il palazzo disegnato. Si toccano gli appartamenti, l'androne e il tetto. */
function Scene({ v, sel, onPick, sheet }: { v: BlockView; sel: string | null; onPick: (id: string) => void; sheet: React.RefObject<Sheet> }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ v, sel, over: null as string | null });
  live.current.v = v;
  live.current.sel = sel;
  const [box, setBox] = useState({ w: 0, k: 2 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setBox((b) => { const w = Math.min(330, Math.ceil(el.clientWidth / 2)); return b.w === w ? b : { w, k: 2 }; });
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.w) return;
    sheet.current.canvas = canvas.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 66;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < rest) return;
      last = t;
      const a = performance.now();
      sheet.current.hits = drawBlock(g, box.w, live.current.v, still ? 4000 : Date.now() % 1e8, live.current.over ?? live.current.sel);
      rest = Math.max(66, (performance.now() - a) * 3); // un telefono lento disegna meno spesso, ma non si pianta
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [box, sheet]);
  const find = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * box.w;
    const y = ((e.clientY - r.top) / r.height) * BLOCK_H;
    return sheet.current.hits.find((h) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h)?.id ?? null;
  };
  return (
    <div className="block-scene" ref={wrap}>
      <canvas
        ref={canvas}
        width={box.w || 1}
        height={BLOCK_H}
        style={{ width: box.w * box.k, height: BLOCK_H * box.k, touchAction: "manipulation" }}
        role="img"
        aria-label="Il palazzo visto in sezione, con chi ci abita"
        onMouseMove={(e) => {
          const h = find(e);
          live.current.over = h;
          e.currentTarget.style.cursor = h ? "pointer" : "default";
        }}
        onMouseLeave={() => (live.current.over = null)}
        onClick={(e) => {
          const h = find(e);
          live.current.over = null;
          if (h) onPick(h);
        }}
      />
    </div>
  );
}
/** L'appartamento da vicino: lo stesso disegno, ritagliato e ingrandito, sempre in movimento. */
function Peek({ id, sheet }: { id: string; sheet: React.RefObject<Sheet> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const c = canvas.current;
      const from = sheet.current.canvas;
      const h = sheet.current.hits.find((x) => x.id === id);
      if (t - last < 66 || !c || !from || !h) return;
      last = t;
      const w = h.w - 2;
      const k = Math.max(2, Math.min(5, Math.floor((wrap.current?.clientWidth ?? 300) / w)));
      if (c.width !== w || c.height !== h.h - 3) (c.width = w), (c.height = h.h - 3);
      if (c.style.width !== `${w * k}px`) (c.style.width = `${w * k}px`), (c.style.height = `${(h.h - 3) * k}px`);
      c.getContext("2d")?.drawImage(from, h.x + 1, h.y + 1, w, h.h - 3, 0, 0, w, h.h - 3);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id, sheet]);
  return (
    <div className="block-peek" ref={wrap}>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

const useWide = () => {
  const [w, setW] = useState(() => window.matchMedia("(min-width: 1080px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1080px)");
    const on = () => setW(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return w;
};

export function BlockPanel({ now, ctx, from }: { now: CrowdNow; ctx: DeckCtx; from: string | null }) {
  const [city, setCity] = useState(() => (from && now.cities.some((c) => c.city === from) ? from : now.home));
  const [v, setV] = useState<BlockView | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const sheet = useRef<Sheet>({ canvas: null, hits: [] });
  const wide = useWide();
  const load = useCallback(async () => {
    const r = await net.do("block", { cmd: "view", city }, true);
    if (r.ok) setV(r.data as BlockView);
  }, [city]);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    const again = () => void load();
    window.addEventListener("aether:crowd", again);
    return () => (window.clearInterval(t), window.removeEventListener("aether:crowd", again));
  }, [load]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".who-back.person") && setSel(null);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const go = (c: string) => (setSel(null), setSays(null), setV(null), setCity(c));
  const hop = (d: number) => {
    sfx.click();
    const l = [...now.cities].sort((a, b) => a.x - b.x || a.y - b.y);
    go(l[(l.findIndex((c) => c.city === city) + d + l.length) % l.length]!.city);
  };
  const pick = (id: string | null) => (sfx.click(), setSays(null), setSel(id));
  const act: Act = async (cmd, more = {}) => {
    const r = await net.do("block", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true });
    const d = r.data as { says: string; gains: string[]; block: BlockView };
    d.gains.length ? sfx.ok() : sfx.click();
    setSays(d.says ? { text: d.says, gains: d.gains, bad: false } : null);
    setV(d.block);
  };
  const cr = ctx.state.me.credits;
  const flat = v && sel?.startsWith("f") ? v.flats[Number(sel.slice(1))] : null;
  const card = v && sel ? (
    flat ? <FlatCard v={v} f={flat} says={says} act={act} cr={cr} sheet={sheet} id={sel} /> : <WorkCard v={v} says={says} act={act} now={ctx.serverNow} />
  ) : null;
  const title = flat ? (flat.kind === "tu" ? "Casa tua" : flat.kind === "vuoto" ? "Appartamento vuoto" : (flat.who?.name ?? flat.who?.handle ?? flat.handle ?? "Mai visto prima")) : "Il condominio";
  const asks = (v?.flats.filter((f) => f.favor) ?? []).sort((a, b) => Number(Boolean(a.favor!.why)) - Number(Boolean(b.favor!.why)));
  return (
    <div className="panel">
      <div className="panel-head city-head">
        <button className="btn small" onClick={() => hop(-1)} aria-label="Città a ovest">
          ‹
        </button>
        <select value={city} onChange={(e) => go(e.target.value)} aria-label="Scegli la città">
          {[...now.cities].sort((a, b) => a.city.localeCompare(b.city)).map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
        <button className="btn small" onClick={() => hop(1)} aria-label="Città a est">
          ›
        </button>
        {city !== now.home ? (
          <button className="btn small" onClick={() => go(now.home)}>
            Casa
          </button>
        ) : null}
      </div>
      {v ? (
        <div className="block-body">
          <Scene v={v} sel={sel} onPick={pick} sheet={sheet} />
          <div className="panel-body list block-side">
            <div className="faint" style={{ fontSize: 13 }}>
              Sono le <span className="t-amber">{v.clock}</span> · {WEATHER[v.weather]} · <span>{`${v.flats.filter((f) => f.home && f.kind !== "vuoto").length} in casa adesso`}</span>
            </div>
            {wide && card ? (
              <section className="block-card">
                <div className="spread">
                  <b>{title}</b>
                  <button className="btn small" onClick={() => setSel(null)} aria-label="Chiudi">
                    ×
                  </button>
                </div>
                {card}
              </section>
            ) : null}
            {v.mine && v.me ? (
              <section>
                <div className="spread">
                  <span className="label">Chi ti chiede qualcosa</span>
                  <span className="faint" style={{ fontSize: 13 }}>{`oggi puoi aiutare ancora ${v.me.favors} volte su ${FAVORS_DAY}`}</span>
                </div>
                <div className="block-asks">
                  {asks.map((f) => (
                    <button key={f.slot} className={`btn ${f.favor!.why ? "" : "primary"} ${sel === `f${f.slot}` ? "on" : ""}`} onClick={() => pick(`f${f.slot}`)}>
                      <span className="cap">{f.who!.name ?? f.who!.handle ?? f.who!.trade}</span>
                      <small className="faint">{f.favor!.why ?? PLACE[f.slot]}</small>
                    </button>
                  ))}
                </div>
                {asks.length ? null : <p className="dim">Per oggi nessuno ha bisogno di niente. Domani è un altro giorno.</p>}
              </section>
            ) : (
              <p className="dim">Qui sei di passaggio: guardi da fuori. Nel palazzo della tua città puoi dare una mano, ascoltare dai muri, arredare casa e votare.</p>
            )}
            <section>
              <span className="label">Chi ci abita</span>
              <div className="block-list">
                {v.flats.filter((f) => f.kind !== "vuoto").map((f) => (
                  <button key={f.slot} className={`block-row ${sel === `f${f.slot}` ? "on" : ""} ${f.home ? "" : "out"}`} onClick={() => pick(`f${f.slot}`)}>
                    {f.who ? <FaceImg face={f.who.face} /> : <i className="block-me" />}
                    <span>
                      <b>{f.kind === "tu" ? "Casa tua" : (f.who?.name ?? f.who?.handle ?? f.handle ?? "Mai visto prima")}</b>
                      <small className="dim">{f.who ? f.who.act : f.kind === "tu" ? `comodità ${v.me?.ease ?? 0} su ${EASE_MAX}` : f.act === "dorme" ? "non è in linea" : "è in linea"}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section>
              <button className="btn block-door" onClick={() => pick("work")}>
                <span>{WORKS[v.work].name}</span>
                <small className="faint">{v.mine ? "è il lavoro di questa settimana: usalo, e vota il prossimo" : "è il lavoro scelto dal condominio questa settimana"}</small>
              </button>
            </section>
          </div>
        </div>
      ) : (
        <div className="panel-body dim">Un attimo…</div>
      )}
      {!wide && card ? createPortal(
        <div className="who-back" onClick={(e) => e.target === e.currentTarget && setSel(null)}>
          <div ref={dialogRef} className="panel who-sheet block-sheet" role="dialog" aria-label={title}>
            <div className="panel-head">
              <span className="label">{title}</span>
              <button className="btn small" onClick={() => setSel(null)} aria-label="Chiudi">
                ×
              </button>
            </div>
            <div className="panel-body list">{card}</div>
          </div>
        </div>,
        document.body, // fuori dal riquadro, che altrimenti la taglierebbe
      ) : null}
    </div>
  );
}
function Says({ s }: { s: Say | null }) {
  if (!s) return null;
  return (
    <div className={`who-says ${s.bad ? "t-red" : ""}`} aria-live="polite">
      <span className="cap">{s.text}</span>
      {s.gains.length ? (
        <span className="block-gains">
          {s.gains.map((g, i) => (
            <span key={i} className="chip amber">
              {g}
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}

/** Un appartamento da vicino, e quello che ci puoi fare. */
function FlatCard({ v, f, says, act, cr, sheet, id }: { v: BlockView; f: BlockFlat; says: Say | null; act: Act; cr: number; sheet: React.RefObject<Sheet>; id: string }) {
  const place = <div className="faint" style={{ fontSize: 13 }}><span className="cap">{PLACE[f.slot]}</span></div>;
  if (f.kind === "tu" && v.me) return <Home me={v.me} v={v} says={says} act={act} cr={cr} peek={<Peek id={id} sheet={sheet} />} place={place} />;
  if (f.kind === "vuoto") return <><Peek id={id} sheet={sheet} />{place}<p className="dim">Una scala da imbianchino, una latta, le crepe di chi c'era prima. Prima o poi qualcuno verrà ad abitarci.</p></>;
  if (!f.who) return <><Peek id={id} sheet={sheet} />{place}<p className="dim">{f.act === "dorme" ? "Qui abita un'altra persona che gioca. Adesso non è in linea." : "Qui abita un'altra persona che gioca. Adesso è in linea."}</p></>;
  const w = f.who;
  const now = f.home && f.act !== "dorme";
  return (
    <>
      <Peek id={id} sheet={sheet} />
      <div className="block-who">
        <FaceImg face={w.face} />
        <div>
          {place}
          <div className="dim" style={{ fontSize: 14 }}>
            <span>{w.trade}</span> · <span>{w.act}</span>
          </div>
          <Trust v={w.trust} />
        </div>
      </div>
      <Says s={says} />
      {f.favor ? (
        <div className="block-ask">
          <p>{f.favor.text}</p>
          {f.favor.why ? (
            <span className="chip amber">{f.favor.why}</span>
          ) : (
            <div className="who-acts">
              {f.favor.opts.map((o) => (
                <button key={o.id} className="btn primary" disabled={Boolean(o.why)} onClick={() => void act("help", { pid: w.id, opt: o.id })}>
                  <span>{o.label}</span>
                  {o.why ? <small className="faint">{o.why}</small> : o.cost ? <small className="t-amber">{fmtCr(o.cost)}</small> : null}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
      <div className="who-acts">
        <button className="btn" onClick={() => openPerson(w.id)}>
          <span>{f.home ? "Bussa" : "Lascia un biglietto"}</span>
          <small className="faint">apre la sua scheda</small>
        </button>
        {f.wall ? <ActBtn label="Ascolta dal muro" note={`oggi ancora ${v.me?.walls ?? 0} volte su ${WALLS_DAY}`} why={f.heard ? "oggi hai già ascoltato: domani si sentirà altro" : v.me?.walls ? null : `per oggi basta: al massimo ${WALLS_DAY} volte al giorno`} onClick={() => void act("wall", { pid: w.id })} /> : null}
      </div>
      {f.vote ? (
        <div className="block-vote">
          <div className="faint" style={{ fontSize: 13 }}>Per la prossima settimana vota:</div>
          <b>{WORKS[f.vote].name}</b>
          <div className="who-acts">
            {v.ballot.filter((b) => b.id !== f.vote).map((b) => (
              <ActBtn key={b.id} label={`Convinci: ${WORKS[b.id].name}`} note="se si fida abbastanza, cambia voto" why={!now ? "adesso non puoi parlarci" : v.me?.sways ? null : `per questa settimana basta: puoi far cambiare idea a ${SWAYS} persone`} onClick={() => void act("sway", { pid: w.id, work: b.id })} />
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Il lavoro della settimana, e il voto per la prossima. */
function WorkCard({ v, says, act, now }: { v: BlockView; says: Say | null; act: Act; now: number }) {
  const w = WORKS[v.work];
  const top = Math.max(1, ...v.ballot.map((b) => b.votes));
  const days = Math.max(0, v.until - now) / 86_400_000;
  return (
    <>
      <div>
        <b className="t-amber">{w.name}</b>
        <p className="dim" style={{ margin: "2px 0 0" }}><span className="cap">{w.what}</span></p>
      </div>
      <Says s={says} />
      {v.mine && w.use ? (
        <div className="who-acts">
          <ActBtn label={w.use} note="una volta al giorno" why={v.me?.work ?? null} onClick={() => void act("work")} />
        </div>
      ) : null}
      {v.mine ? (
        <section>
          <div className="spread">
            <span className="label">Il voto per lunedì</span>
            <span className="faint" style={{ fontSize: 13 }}>{days < 1 ? `si conta fra ${Math.max(1, Math.round(days * 24))} h` : `si conta fra ${Math.ceil(days)} giorni`}</span>
          </div>
          <div className="block-ballot">
            {v.ballot.map((b) => (
              <button key={b.id} className={`block-opt ${b.mine ? "on" : ""}`} onClick={() => void act("vote", { work: b.id })} aria-pressed={b.mine}>
                <span>
                  <b>{WORKS[b.id].name}</b>
                  <small className="dim">{WORKS[b.id].what}</small>
                </span>
                <span className="block-n">{b.votes}</span>
                <i style={{ width: `${(b.votes / top) * 100}%` }} />
              </button>
            ))}
          </div>
          <p className="faint" style={{ margin: 0, fontSize: 13 }}>Chi abita qui vota secondo i suoi gusti. Con chi si fida di te puoi provare a far cambiare idea.</p>
        </section>
      ) : null}
    </>
  );
}

/** Casa tua: si riposa, ci si guarda allo specchio, si arreda. */
function Home({ me, v, says, act, cr, peek, place }: { me: BlockMe; v: BlockView; says: Say | null; act: Act; cr: number; peek: React.ReactNode; place: React.ReactNode }) {
  const [slot, setSlot] = useState<SlotId>("letto");
  const r = restOf(me.ease, v.work === ("caldaia" as WorkId));
  return (
    <>
      {peek}
      {place}
      <span className="org-stat trust">
        <span className="faint">{`Comodità ${me.ease} su ${EASE_MAX}`}</span>
        <span className="org-bar">
          <i style={{ width: `${(me.ease / EASE_MAX) * 100}%`, background: "var(--amber)" }} />
        </span>
      </span>
      <Says s={says} />
      <div className="who-acts">
        <ActBtn label="Dormi" note={`calore −${r.heat}, esperienza +${r.xp}`} why={me.rest} onClick={() => void act("rest")} />
        <button className="btn" onClick={() => void act("look", { n: (me.look + 1) % LOOKS })}>
          <span>Guardati allo specchio</span>
          <small className="faint">{`aspetto ${me.look + 1} di ${LOOKS}`}</small>
        </button>
      </div>
      <section>
        <span className="label">Arredare</span>
        <div className="block-slots">
          {SLOT_IDS.map((s) => (
            <button key={s} className={`btn small ${s === slot ? "on" : ""}`} onClick={() => (sfx.click(), setSlot(s))}>
              {SLOTS[s]}
            </button>
          ))}
        </div>
        <div className="who-acts">
          {PIECES.filter((p) => p.slot === slot).map((p) => {
            const have = !p.cost || me.own.includes(p.id);
            const on = me.use[slot] === p.id;
            return (
              <button key={p.id} className={`btn ${on ? "on" : ""}`} disabled={on || (!have && cr < p.cost)} onClick={() => void act(have ? "use" : "buy", { id: p.id })}>
                <span>{p.label}</span>
                <small className="faint">{p.ease ? `comodità +${p.ease}` : "c'era già"}</small>
                <small className="t-amber">{on ? "è qui" : have ? "in cantina" : cr < p.cost ? `ti servono ${fmtCr(p.cost)}` : fmtCr(p.cost)}</small>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
