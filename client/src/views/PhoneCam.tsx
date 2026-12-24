// La macchina fotografica e il rullino. Nel mirino c'è la scena vera, che si muove: si inquadra, si aspetta il momento, si scatta.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEATHER } from "../../../shared/crowd.ts";
import { FILMS, FILM_IDS, PARTS, PH, POSTS_DAY, PW, ROLL, TAGS, TELE_COST, THEMES, meets, partOf, type Author, type FilmId, type Pic, type ReqRow, type ShotRow, type Tag, type Want } from "../../../shared/photo.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { CAM_H, CAM_W, FILM_H, FILM_W, VIEW_H, drawCam, drawFilmBox, layOf, seen } from "../cam-art.ts";
import { net } from "../net.ts";
import { SIZE, readFrame } from "../photo-art.ts";
import { openPerson } from "./Crowd.tsx";
import { Ava, KIND, Snap, starRow, type P } from "./PhoneBits.tsx";
import { Tiny, Until, fmtN } from "./Travel.tsx";

type Frame = { x: number; y: number; z: 1 | 2 };
/** L'inquadratura resta dentro la scena. */
const hold = (p: Pic, f: Frame): Frame => { const [w, h] = SIZE[p.k]; return { z: f.z, x: Math.round(Math.max(0, Math.min(w - PW / f.z, f.x))), y: Math.round(Math.max(0, Math.min(Math.max(0, h - PH / f.z), f.y))) }; };
const first = (p: Pic): Frame => hold(p, { x: (SIZE[p.k][0] - PW) / 2, y: p.k === "finestrino" ? 40 : 0, z: 1 });
let lastPlace = "strada";
let lastZoom: 1 | 2 = 1;

export function CamTab({ v, act, says, toRoll }: P & { toRoll: () => void }) {
  const start = v.places.find((x) => x.id === lastPlace && !x.why) ?? v.places.find((x) => !x.why);
  const [at, setAt] = useState(start?.id ?? "");
  const [pic, setPic] = useState<Pic | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [frame, setFrame] = useState<Frame>({ x: 0, y: 0, z: 1 });
  const [shot, setShot] = useState<ShotRow | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ pic: null as Pic | null, frame, since: 0, snap: 0, film: v.film, left: ROLL - v.roll.length, best: v.book.best, busy: false, tags: "" });
  Object.assign(live.current, { pic, frame, film: v.film, left: ROLL - v.roll.length, best: v.book.best, busy });
  const load = useCallback(async (id: string, keep: boolean) => {
    if (!id) return;
    const r = await net.do("photo", { cmd: "cam", at: id }, true);
    if (!r.ok) return setErr(r.error ?? "da qui non si vede"), setPic(null);
    const p = r.data as Pic;
    lastPlace = id;
    live.current.since = Date.now();
    setErr(null), setPic(p);
    setFrame((f) => (keep ? hold(p, f) : hold(p, { ...first(p), z: v.tele ? lastZoom : 1 })));
  }, [v.tele]);
  // si sale in treno, si scende: i posti da cui fotografare cambiano
  const here = `${v.city}|${v.aboard ?? ""}`;
  useEffect(() => { if (!v.places.some((x) => x.id === at && !x.why)) setAt(v.places.find((x) => !x.why)?.id ?? ""); }, [here, v.places, at]);
  useEffect(() => void load(at, false), [at, here, load]);
  // la scena si rinnova da sola: la gente va e viene, il cielo cambia
  useEffect(() => { const t = window.setInterval(() => void load(at, true), 100_000); return () => window.clearInterval(t); }, [at, load]);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !pic) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 60;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const l = live.current;
      const snap = l.snap ? (Date.now() - l.snap) / 520 : 0;
      if (snap >= 1) l.snap = 0;
      if (!l.pic || document.hidden || t - last < (snap ? 30 : still ? 900 : rest)) return;
      last = t;
      const a = performance.now();
      const now = l.pic.k === "finestrino" ? Math.min(l.pic.ride!.leg!.arr, l.pic.t + Date.now() - l.since) : Date.now() % 1e8;
      const r = drawCam(g, { pic: l.pic, ...l.frame, film: l.film, left: l.left, best: l.best, snap: Math.min(1, snap) }, now);
      rest = Math.max(60, Math.min(500, (performance.now() - a) * 2.4));
      const k = r.tags.join();
      if (k !== l.tags) (l.tags = k), setTags(r.tags);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pic]);

  const shoot = useCallback(async () => {
    const l = live.current;
    if (!l.pic || l.busy || l.left < 1) return void sfx.bad();
    setBusy(true);
    const r = readFrame(seen.blips, l.pic.k, l.frame.x, l.frame.y, l.frame.z);
    l.snap = Date.now();
    sfx.photo("scatto");
    const d = await act("shoot", { ...l.frame, t: Math.round(seen.t), tags: r.tags, at: r.at, who: r.who });
    setBusy(false);
    if (d?.shot) window.setTimeout(() => sfx.photo("leva"), 260), setShot(d.shot);
    else void load(at, true);
  }, [act, at, load]);
  const move = (dx: number, dy: number) => pic && setFrame((f) => hold(pic, { ...f, x: f.x + dx, y: f.y + dy }));
  const zoom = (z: 1 | 2) => { if (!pic || z === frame.z) return; lastZoom = z; sfx.dial(); setFrame((f) => hold(pic, { z, x: f.x + PW / f.z / 2 - PW / z / 2, y: f.y + PH / f.z / 2 - PH / z / 2 })); };
  // si trascina l'inquadratura; un tocco fuori la porta lì
  const drag = useRef<{ x: number; y: number; k: number; f: Frame } | null>(null);
  const spot = (e: React.PointerEvent) => { const b = canvas.current!.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * CAM_W, ((e.clientY - b.top) / b.height) * CAM_H] as const; };
  const down = (e: React.PointerEvent) => {
    if (!pic) return;
    const [x, y] = spot(e);
    if (y > VIEW_H) return void (x > 362 && x < 402 && y < 190 && void shoot());
    const { ox, oy } = layOf({ pic, ...frame });
    const [w, h] = [PW / frame.z, PH / frame.z];
    let f = frame;
    if (x < f.x + ox || x > f.x + ox + w || y < f.y + oy || y > f.y + oy + h) setFrame((f = hold(pic, { ...f, x: x - ox - w / 2, y: y - oy - h / 2 })));
    drag.current = { x: e.clientX, y: e.clientY, k: CAM_W / canvas.current!.getBoundingClientRect().width, f };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const slide = (e: React.PointerEvent) => { const d = drag.current; if (d && pic) setFrame(hold(pic, { ...d.f, x: d.f.x + (e.clientX - d.x) * d.k, y: d.f.y + (e.clientY - d.y) * d.k })); };
  const keys = (e: React.KeyboardEvent) => { const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (k) e.preventDefault(), move(k[0]!, k[1]!); else if (e.key === " " || e.key === "Enter") e.preventDefault(), void shoot(); };
  const full = v.roll.length >= ROLL;
  // sul telefono si vedono due terzi della macchina, e la vista segue l'inquadratura
  const pan = pic ? Math.max(0, Math.min(CAM_W / 3, layOf({ pic, ...frame }).ox + frame.x + PW / frame.z / 2 - CAM_W / 3)) / CAM_W : 0;
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="rf-row ph-places" role="group" aria-label="Da dove">
        {v.places.map((x) => <button key={x.id} className={`btn small ${at === x.id ? "on" : ""}`} disabled={Boolean(x.why)} title={x.why ?? undefined} onClick={() => (sfx.click(), setShot(null), setAt(x.id))}>{x.label}</button>)}
      </div>
      <div className="ph-cam">
        <canvas ref={canvas} width={CAM_W} height={CAM_H} style={{ "--pan": `${(-pan * 100).toFixed(2)}%` } as React.CSSProperties} tabIndex={0} role="application" aria-label="Il mirino: le frecce spostano l'inquadratura, la barra spaziatrice scatta" onPointerDown={down} onPointerMove={slide} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)} onKeyDown={keys} />
        {err ? <p className="dim ph-err">{err}</p> : null}
      </div>
      <div className="ph-under">
        <span className="ph-seen" aria-live="off"><small className="faint">Nel mirino:</small> {tags.length ? tags.map((t, i) => <span key={t} className={i ? "dim" : "t-green"}>{TAGS[t]}</span>) : <span className="dim">niente di preciso</span>}</span>
        <span className="rf-row">
          <button className={`btn small ${frame.z === 1 ? "on" : ""}`} aria-pressed={frame.z === 1} onClick={() => zoom(1)}>Normale</button>
          {v.tele ? <button className={`btn small ${frame.z === 2 ? "on" : ""}`} aria-pressed={frame.z === 2} onClick={() => zoom(2)}>Da vicino</button> : null}
          <button className="btn primary ph-fire" disabled={busy || full || !pic} onClick={() => void shoot()}>{full ? "Rullino pieno" : "Scatta"}</button>
        </span>
      </div>
      {says}
      {shot ? <Print s={v.roll.find((x) => x.id === shot.id) ?? shot} v={v} act={act} done={() => setShot(null)} toRoll={toRoll} /> : null}
      <Films v={v} act={act} />
    </div>
  );
}

/** Le pellicole: quella che c'è dentro, quelle nella borsa, quelle da comprare. */
function Films({ v, act }: Pick<P, "v" | "act">) {
  const row = (id: FilmId | "tele") => {
    const tele = id === "tele";
    const f = tele ? null : FILMS[id];
    const have = tele ? v.tele : v.films.includes(id);
    const on = !tele && v.film === id;
    return (
      <button key={id} className={`sito-item ${on ? "on" : ""} ${have ? "have" : ""}`} disabled={tele && have} aria-pressed={on} onClick={async () => { const d = await act(have ? "load" : "buy", have ? { film: id } : { what: id }); if (d) have ? sfx.photo("leva") : sfx.ok(); }}>
        <Tiny w={FILM_W} h={FILM_H} k={2} paint={drawFilmBox} id={id} />
        <span className="rf-grow">
          <b>{f ? f.label : "Teleobiettivo"}</b>
          <small className="dim">{f ? f.what : "Porta vicino quello che è lontano, e che forse preferiva restarci."}</small>
          <small className="faint">{f ? f.good : "mezza inquadratura, il doppio dei dettagli"}</small>
        </span>
        <small className={on ? "t-amber" : have ? "faint" : "t-amber"}>{on ? "nella macchina" : have ? (tele ? "ce l'hai" : "nella borsa") : fmtCr(f ? f.cost : TELE_COST)}</small>
      </button>
    );
  };
  return (
    <section>
      <span className="label">La borsa</span>
      <div className="ph-films">{FILM_IDS.map(row)}{row("tele")}</div>
      <small className="faint">In una città con una bottega di fotografia aperta costa tutto un quarto in meno.</small>
    </section>
  );
}

const shotName = (p: Pic) => KIND[p.k];
/** Che cosa chiede una richiesta, in poche parole. */
function Wish({ w }: { w: Want }) {
  return <span className="ph-tags">{w.tag ? <span className="chip">{TAGS[w.tag]}</span> : null}{w.city ? <span className="chip">{w.city}</span> : null}{w.part ? <span className="chip">{PARTS[w.part]}</span> : null}{w.sky ? <span className="chip">{WEATHER[w.sky]}</span> : null}{w.film ? <span className="chip">{FILMS[w.film].label}</span> : null}</span>;
}
/** Una stampa in mano: che cosa ne pensa chi guarda, e che cosa farne. */
function Print({ s, v, act, done, toRoll }: { s: ShotRow; done: () => void; toRoll?: () => void } & Pick<P, "v" | "act">) {
  const [caps, setCaps] = useState<{ caps: string[]; faces: Author[] } | null>(null);
  const [hang, setHang] = useState(false);
  const [cap, setCap] = useState(0);
  const [blur, setBlur] = useState(false);
  useEffect(() => { setCaps(null), setHang(false), setCap(0), setBlur(false); void net.do("photo", { cmd: "caps", id: s.id }, true).then((r) => r.ok && setCaps(r.data as { caps: string[]; faces: Author[] })); }, [s.id]);
  const pic = useMemo(() => (blur && hang ? { ...s.pic, blur: true } : s.pic), [blur, hang, s.pic]);
  const fit = v.reqs.filter((r) => !r.done && meets(s.pic, s.tags, r.want));
  const theme = THEMES.find((t) => t.id === v.show.theme)!;
  const inShow = v.show.entry?.shot === s.id;
  const ok = async (cmd: string, more: Record<string, unknown> = {}) => { const d = await act(cmd, { id: s.id, ...more }); if (d) sfx.ok(); return d; };
  return (
    <article className="ph-post ph-print">
      <Snap key={s.id} pic={pic} label={shotName(s.pic)} className="fresh" />
      <div className="ph-side">
        <span className="spread"><b className="t-amber ph-stars" aria-label={`${s.stars} stelle su 5`}>{starRow(s.stars)}</b><button className="btn small" onClick={() => (sfx.click(), done())}>Chiudi</button></span>
        <small className="faint">{s.pic.city} · {PARTS[partOf(s.pic.h)]} · {WEATHER[s.pic.w]} · {FILMS[s.pic.film ?? "colore"].label}</small>
        {s.tags.length ? <span className="ph-tags">{s.tags.map((t) => <span key={t} className="chip">{TAGS[t]}</span>)}</span> : null}
        <ul className="ph-notes">{s.notes.map((n) => <li key={n.id}><b className={n.plus > 0 ? "t-green" : "t-red"}>{n.plus > 0 ? `+${n.plus}` : `−${-n.plus}`}</b> {n.label}</li>)}</ul>
        {s.posted ? <small className="t-green">{s.likes === 1 ? "Sul davanzale: un cuore" : `Sul davanzale: ${fmtN(s.likes)} cuori`}</small> : null}
        {hang && caps ? (
          <div className="ph-hang">
            <small className="faint">Che cosa ci scrivi sotto?</small>
            {caps.caps.map((c, i) => <label key={c}><input type="radio" name={`cap${s.id}`} checked={cap === i} onChange={() => (sfx.click(), setCap(i))} /> <span>{c}</span></label>)}
            {caps.faces.length ? <label><input type="checkbox" checked={blur} onChange={(e) => (sfx.click(), setBlur(e.target.checked))} /> <span>Copri i volti: qui si {caps.faces.length === 1 ? "riconosce" : "riconoscono"} {caps.faces.map((f, i) => <span key={f.id}>{i ? ", " : ""}<button type="button" className="ph-link" onClick={() => openPerson(f.id)}>{f.name ?? f.handle}</button></span>)}</span></label> : null}
            <span className="rf-row"><button className="btn primary" onClick={async () => { if (await ok("hang", { cap, blur })) setHang(false); }}>Appendi</button><button className="btn" onClick={() => (sfx.click(), setHang(false))}>Ci ripenso</button></span>
          </div>
        ) : (
          <div className="ph-opts">
            {s.posted ? null : <button className="btn primary" disabled={v.left.posts < 1 || !caps} onClick={() => (sfx.click(), setHang(true))}>Appendi al davanzale<small>{v.left.posts < 1 ? "per oggi hai appeso abbastanza" : `ancora ${v.left.posts} su ${POSTS_DAY} per oggi`}</small></button>}
            {fit.map((r) => <button key={r.id} className="btn" onClick={() => void ok("give", { id: r.id, shot: s.id })}>{`Dalla a ${r.from.name ?? r.from.handle}`}<small>{`fino a ${fmtCr(r.pay)}`}</small></button>)}
            {theme.ok(s.pic, s.tags) && !inShow ? <button className="btn" onClick={() => void ok("enter")}>Mandala in mostra<small>{v.show.entry ? "prende il posto di quella che c'è" : theme.label}</small></button> : null}
            {inShow ? <small className="t-amber">È in mostra: si tocca dopo il verdetto.</small> : <button className="btn" onClick={async () => { if (await ok("drop")) done(); }}>Buttala</button>}
            {toRoll ? <button className="btn" onClick={toRoll}>Vai al rullino</button> : null}
          </div>
        )}
      </div>
    </article>
  );
}

// ------------------------------------------------------------------ il rullino, le richieste, la mostra
export function RollTab({ v, act, says, toCam, ctx }: P & { toCam: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const cur = v.roll.find((x) => x.id === open) ?? null;
  const theme = THEMES.find((t) => t.id === v.show.theme)!;
  const mine = v.show.entry ? v.roll.find((x) => x.id === v.show.entry!.shot) : null;
  return (
    <div className="panel-body list trip-body rf-body">
      {says}
      {cur ? <Print s={cur} v={v} act={act} done={() => setOpen(null)} /> : null}
      <section>
        <span className="spread"><span className="label">Il rullino</span><small className="faint">{`${v.roll.length} su ${ROLL}`}</small></span>
        {v.roll.length ? (
          <div className="ph-roll">
            {v.roll.map((s) => (
              <figure key={s.id} className={s.id === open ? "on" : ""}>
                <Snap pic={s.pic} label={`${shotName(s.pic)}, ${s.stars} stelle`} onClick={() => (sfx.click(), setOpen(s.id === open ? null : s.id), document.querySelector(".ph .panel-body")?.scrollTo({ top: 0 }))} />
                <figcaption><span className="t-amber">{"★".repeat(s.stars)}</span>{s.posted ? <span className="t-green">♥ {fmtN(s.likes)}</span> : null}{v.show.entry?.shot === s.id ? <span className="t-cyan">in mostra</span> : null}</figcaption>
              </figure>
            ))}
          </div>
        ) : <p className="dim">Vuoto. <button className="ph-link" onClick={toCam}>Fuori c'è luce.</button></p>}
      </section>
      <div className="trip-cols">
        <section>
          <span className="label">Chi cerca una foto</span>
          {v.reqs.map((r: ReqRow) => {
            const n = v.roll.filter((s) => meets(s.pic, s.tags, r.want)).length;
            return (
              <article key={r.id} className={`ph-letter ${r.done ? "" : "open"}`}>
                <button className="face-btn" aria-label="La scheda di chi chiede" onClick={() => (sfx.click(), openPerson(r.from.id))}><Ava who={r.from} /></button>
                <div>
                  <span className="spread"><b>{r.from.name ?? r.from.handle}</b><small className="t-amber">{fmtCr(r.pay)}</small></span>
                  <p className="ph-in">{r.text}</p>
                  <Wish w={r.want} />
                  <small className={r.done ? "t-green" : n ? "t-green" : "faint"}>{r.done ? "Consegnata." : n === 1 ? "Nel rullino ce n'è una che va bene." : n ? `Nel rullino ce ne sono ${n} che vanno bene.` : "Nel rullino non c'è ancora."}</small>
                </div>
              </article>
            );
          })}
        </section>
        <section>
          <span className="spread"><span className="label">La mostra della settimana</span><Until at={v.show.until} off={ctx.serverNow - Date.now()} /></span>
          <p className="ph-name">{theme.label}</p>
          <small className="faint">{`Premi: ${v.show.prizes.map((x) => fmtCr(x)).join(", ")}`}</small>
          {mine ? <Snap pic={mine.pic} label={shotName(mine.pic)} className="ph-small" /> : <p className="dim">Non hai ancora mandato niente. Apri una foto a tema dal rullino.</p>}
          {v.show.last ? (
            <>
              <span className="label">L'ultima mostra: <span>{v.show.last.theme}</span></span>
              <ol className="ph-log">{v.show.last.rows.map((r) => <li key={r.place} className={r.mine ? "t-fac" : "dim"}>{r.place}. {r.name} <span className="faint">{r.stars.toLocaleString()}</span></li>)}</ol>
              {v.show.last.place ? <small className={v.show.last.prize ? "t-green" : "faint"}>{v.show.last.prize ? `Il tuo posto: ${v.show.last.place}. Premio: ${fmtCr(v.show.last.prize)}` : `Il tuo posto: ${v.show.last.place}`}</small> : null}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
