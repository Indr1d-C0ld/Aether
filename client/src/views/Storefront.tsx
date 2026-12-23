// Le botteghe: le porte sulla strada, l'interno di una bottega con chi ci lavora e chi c'è, le commissioni, i regali.
import { useCallback, useEffect, useRef, useState } from "react";
import type { CabId } from "../../../shared/arcade.ts";
import { DEALS_DAY, BAG_MAX, SHOPS, type CabRow, type DealRow, type ShopDoor, type ShopKind, type ShopView } from "../../../shared/shops.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { SHOP_H, drawShop } from "../shop-art.ts";
import type { Hit } from "../street-art.ts";
import { FaceImg, WhoCard, openPerson, openRadio } from "./Crowd.tsx";
import { CabCard, CabPanel } from "./Cabinet.tsx";
import type { DeckCtx } from "./Deck.tsx";

const EV = "aether:shop";
/** Entra in una bottega, da qualunque schermata. */
export const openShop = (city: string, kind: ShopKind) => window.dispatchEvent(new CustomEvent(EV, { detail: { city, kind } }));
const at = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;
export const hoursOf = (k: ShopKind) => (SHOPS[k].hours[1] - SHOPS[k].hours[0] >= 24 ? "sempre aperto" : `${at(SHOPS[k].hours[0])}–${at(SHOPS[k].hours[1])}`);

/** Le botteghe di una città, una per bottone: servono a chi non vuole cercare la porta, o non può toccarla. */
export function ShopDoors({ city, shops }: { city: string; shops: ShopDoor[] }) {
  return (
    <div>
      <div className="faint shop-head">Le botteghe di questa strada: tocca una porta, o scegli da qui.</div>
      <div className="shop-doors">
        {shops.map((s) => (
          <button key={s.kind} className={`shop-door ${s.open ? "open" : ""}`} onClick={() => (sfx.click(), openShop(city, s.kind))}>
            <i />
            <span>
              <b>{SHOPS[s.kind].name}</b>
              <small className="faint">{s.open ? "aperto" : `chiuso · ${hoursOf(s.kind)}`}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** L'interno, disegnato. Si toccano le persone e i cabinati. */
function Scene({ v, onPick }: { v: ShopView; onPick: (id: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const live = useRef({ v, over: null as string | null });
  live.current.v = v;
  const [box, setBox] = useState({ w: 0, k: 2 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const k = w < 700 ? 2 : 3;
      setBox({ w: Math.ceil(w / k), k });
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.w) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 66;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < rest) return;
      last = t;
      const a = performance.now();
      hits.current = drawShop(g, box.w, live.current.v, still ? 4000 : Date.now() % 1e8, live.current.over);
      rest = Math.max(66, (performance.now() - a) * 3); // un telefono lento disegna meno spesso, ma non si pianta
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [box]);
  const find = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return hitAt(hits.current, ((e.clientX - r.left) / r.width) * box.w, ((e.clientY - r.top) / r.height) * SHOP_H);
  };
  return (
    <div className="place-scene" ref={wrap}>
      <canvas
        ref={canvas}
        width={box.w || 1}
        height={SHOP_H}
        style={{ width: box.w * box.k, height: SHOP_H * box.k, touchAction: "manipulation" }}
        role="img"
        aria-label="L'interno della bottega, con chi c'è adesso"
        onMouseMove={(e) => {
          const h = find(e);
          live.current.over = h;
          e.currentTarget.style.cursor = h ? "pointer" : "default";
        }}
        onMouseLeave={() => (live.current.over = null)}
        onClick={(e) => {
          const h = find(e);
          if (h) onPick(h);
        }}
      />
    </div>
  );
}
/** Che cosa c'è sotto il dito: prima le persone, poi porte e cabinati, poi chi è lì vicino. */
export function hitAt(l: Hit[], x: number, y: number): string | null {
  const far = (q: Hit) => Math.hypot(Math.max(0, Math.abs(q.x + q.w / 2 - x) - q.w / 2), Math.max(0, Math.abs(q.y + q.h / 2 - y) - q.h / 2));
  const mid = (q: Hit) => Math.hypot(q.x + q.w / 2 - x, q.y + q.h / 2 - y);
  const thing = (q: Hit) => q.id.startsWith("shop:") || q.id.startsWith("cab:");
  const best = (f: (q: Hit) => boolean) => l.filter(f).sort((a, b) => far(a) - far(b) || mid(a) - mid(b))[0]?.id ?? null;
  return best((q) => !thing(q) && far(q) <= 1) ?? best((q) => thing(q) && far(q) === 0) ?? best((q) => far(q) < 11);
}

/** Sta nel Deck una volta sola: chiunque può aprirla con openShop. */
export function ShopHost({ ctx }: { ctx: DeckCtx }) {
  const [at, setAt] = useState<{ city: string; kind: ShopKind } | null>(null);
  const [v, setV] = useState<ShopView | null>(null);
  const [says, setSays] = useState<{ text: string; bad: boolean } | null>(null);
  const [cab, setCab] = useState<CabId | null>(null);
  const [opt, setOpt] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const close = () => setAt(null);
  useEffect(() => {
    const on = (e: Event) => (setV(null), setSays(null), setCab(null), setOpt(null), setAt((e as CustomEvent<{ city: string; kind: ShopKind }>).detail));
    // Esc chiude prima la scheda di una persona, se è aperta davanti
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".who-back.person") && setAt(null);
    window.addEventListener(EV, on);
    window.addEventListener("keydown", key);
    return () => (window.removeEventListener(EV, on), window.removeEventListener("keydown", key));
  }, []);
  const load = useCallback(async () => {
    if (!at) return;
    const r = await net.do("shop", { cmd: "view", ...at }, true);
    if (r.ok) setV(r.data as ShopView);
    else setAt(null);
  }, [at]);
  useEffect(() => {
    if (!at) return;
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(t);
  }, [at, load]);
  useEffect(() => void (body.current && (body.current.scrollTop = 0)), [cab]);
  if (!at || !v) return null;
  const S = SHOPS[v.kind];
  const cr = ctx.state.me.credits;
  const act = async (cmd: "deal" | "buy", id: string, more: Record<string, unknown> = {}) => {
    // la risposta si legge dove parla chi sta al banco, non in un avviso a parte
    const r = await net.do("shop", { cmd, ...at, id, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", bad: true }), body.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (r.ok) {
      sfx.cash();
      setOpt(null);
      if (r.note) setSays({ text: r.note, bad: false });
      body.current?.scrollTo({ top: 0, behavior: "smooth" });
      setV((r.data as { shop: ShopView }).shop);
      window.dispatchEvent(new CustomEvent("aether:crowd"));
    }
  };
  const row = cab ? v.cabs?.find((c) => c.id === cab) : null;
  const pick = (id: string) => (id.startsWith("cab:") ? (sfx.click(), setCab(id.slice(4) as CabId)) : openPerson(id));
  return (
    <div className="who-back" onClick={(e) => e.target === e.currentTarget && !cab && close()}>
      <div className="panel who-sheet shop-sheet" role="dialog" aria-label={S.name}>
        <div className="panel-head">
          <span className="label">
            <span>{S.name}</span> · <span>{v.city}</span>
          </span>
          <span className="faint shop-clock">{v.clock}</span>
          <button className="btn small" onClick={close} aria-label="Chiudi">
            ×
          </button>
        </div>
        <div className="shop-body" ref={body}>
          {row ? (
            <CabPanel key={row.id} c={row} city={v.city} credits={cr} trip={v.trip} onRow={(c: CabRow) => (setV((q) => (q ? { ...q, trip: 0, cabs: q.cabs!.map((x) => (x.id === c.id ? c : x)) } : q)))} onBack={() => (setCab(null), void load())} />
          ) : (
            <>
              <Scene v={v} onPick={pick} />
              <div className="panel-body list">
                <div className="shop-keeper">
                  {v.keeper ? (
                    <button className="shop-face" onClick={() => openPerson(v.keeper!.id)} aria-label="Chi sta al banco">
                      <FaceImg face={v.keeper.face} />
                    </button>
                  ) : null}
                  <div>
                    <p className="dim">{S.blurb}</p>
                    {v.open ? <p className={`who-says ${says ? (says.bad ? "t-red" : "t-amber") : ""}`} aria-live="polite"><span className="cap">{says?.text ?? v.says}</span></p> : <p className="who-says t-red">{`Adesso è chiuso. Orario: ${hoursOf(v.kind)}.`}</p>}
                  </div>
                </div>
                {v.trip ? <p className="chip amber shop-trip">{`Non è la tua città: la prima cosa che fai qui oggi costa anche il viaggio, ${fmtCr(v.trip)}.`}</p> : null}
                {v.cabs ? (
                  <section>
                    <span className="label">I cabinati</span>
                    <div className="cab-list">
                      {v.cabs.map((c) => (
                        <CabCard key={c.id} c={c} disabled={!v.open} onClick={() => (sfx.click(), setCab(c.id))} />
                      ))}
                    </div>
                  </section>
                ) : null}
                <section>
                  <div className="spread">
                    <span className="label">Cosa puoi fare</span>
                    <span className="faint" style={{ fontSize: 13 }}>{`oggi te ne restano ${v.left} su ${DEALS_DAY}`}</span>
                  </div>
                  <div className="who-acts">
                    {v.deals.map((d) => (
                      <Deal key={d.id} d={d} cr={cr - v.trip} open={opt === d.id} onClick={() => (d.opts ? setOpt(opt === d.id ? null : d.id) : void act("deal", d.id))} />
                    ))}
                    {v.kind === "tv" ? (
                      <button className="btn" disabled={!v.open || ctx.state.me.radio?.city !== v.city} onClick={() => (sfx.click(), close(), openRadio(ctx, "banco"))}>
                        <span>Ricevitori, antenne, batterie</span>
                        <small className="faint">{ctx.state.me.radio?.city !== v.city ? "te li vendono solo di persona: vieni qui" : v.open ? "gli strumenti per l'etere, il 15% in meno" : "a quest'ora è chiuso"}</small>
                      </button>
                    ) : null}
                  </div>
                  {v.deals.map((d) =>
                    d.opts && opt === d.id ? (
                      <div key={d.id} className="who-acts shop-opts">
                        {d.opts.map((o) => (
                          <button key={o.id} className="btn primary" onClick={() => void act("deal", d.id, { opt: o.id })}>
                            <span>{o.label}</span>
                            <small>{o.sub}</small>
                          </button>
                        ))}
                      </div>
                    ) : null,
                  )}
                </section>
                {v.gifts.length ? (
                  <section>
                    <div className="spread">
                      <span className="label">Da regalare</span>
                      <span className="faint" style={{ fontSize: 13 }}>{`in borsa: ${v.bag.length} su ${BAG_MAX}`}</span>
                    </div>
                    <div className="who-acts">
                      {v.gifts.map((g) => (
                        <button key={g.id} className="btn" disabled={Boolean(g.why) || cr - v.trip < g.cost} onClick={() => void act("buy", g.id)}>
                          <span className="cap">{g.label}</span>
                          <small className="faint">{g.why ?? fmtCr(g.cost)}</small>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}
                {v.bag.length ? (
                  <p className="faint shop-bag">
                    Porti con te:{" "}
                    {v.bag.map((b, i) => (
                      <span key={i}>
                        {i ? ", " : ""}
                        <span>{b.label}</span>
                      </span>
                    ))}
                    . <span>Si regala dalla scheda di una persona.</span>
                  </p>
                ) : null}
                {v.people.length ? (
                  <section>
                    <span className="label">Chi c'è dentro</span>
                    <div className="who-grid">
                      {v.people.map((p) => (
                        <WhoCard key={p.id} p={p} onClick={() => openPerson(p.id)} />
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Deal({ d, cr, open, onClick }: { d: DealRow; cr: number; open: boolean; onClick: () => void }) {
  const why = d.why ?? (cr < d.cost ? `ti servono ${fmtCr(d.cost)}` : null);
  return (
    <button className={`btn ${open ? "on" : ""}`} disabled={Boolean(why)} onClick={onClick} aria-expanded={d.opts ? open : undefined}>
      <span>{d.label}</span>
      <small className="faint">{why ?? d.sub}</small>
      {why ? null : <small className="t-amber">{d.cost ? fmtCr(d.cost) : "gratis"}</small>}
    </button>
  );
}

// ------------------------------------------------------------------ regalare
type Bag = { why: string | null; bag: { i: number; id: string; label: string; hit: "love" | "ok" | "meh" | null }[] };
const HINT = { love: "piacerà di sicuro", ok: "potrebbe andare", meh: "non è il suo genere" } as const;
/** Nella scheda di una persona: quello che hai in borsa, e se fa per chi hai davanti. */
export function GiftBox({ pid, onGave }: { pid: string; onGave: (says: string, good: boolean) => void }) {
  const [b, setB] = useState<Bag | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true;
    void net.do("shop", { cmd: "bag", pid }, true).then((r) => r.ok && live && setB(r.data as Bag));
    return () => void (live = false);
  }, [pid]);
  if (!b) return null;
  const give = async (i: number) => {
    const r = await net.do("shop", { cmd: "give", pid, i });
    if (!r.ok) return;
    sfx.ok();
    const d = r.data as Bag & { says: string; hit: string; extra: string | null };
    setB(d);
    setOpen(false);
    onGave(d.extra ? `${d.says} ${d.extra}` : d.says, d.hit === "love");
  };
  const why = b.why ?? (b.bag.length ? null : "la tua borsa è vuota: i regali si comprano nelle botteghe");
  return (
    <>
      <button className="btn" disabled={Boolean(why)} onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>Regala…</span>
        <small className="faint">{why ?? `in borsa: ${b.bag.length} su ${BAG_MAX}`}</small>
      </button>
      {open
        ? b.bag.map((g) => (
            <button key={g.i} className="btn primary" onClick={() => void give(g.i)}>
              <span className="cap">{g.label}</span>
              <small>{g.hit ? HINT[g.hit] : "chissà se piacerà"}</small>
            </button>
          ))
        : null}
    </>
  );
}
