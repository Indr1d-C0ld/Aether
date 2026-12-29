// La gente: cosa succede adesso nel Reticolo, le strade delle città, le storie in corso, i ritrovi, e chi conosci.
import { useCallback, useEffect, useRef, useState } from "react";
import { ACTS, HAND, HOW, HELP_COST, DRINK_COST, TRUST, WEATHER, trustName, type CrowdNow, type GatherRow, type How, type Moment, type NodeCrowd, type PersonView, type StoryRow, type StreetRow, type StreetView } from "../../../shared/crowd.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { net } from "../net.ts";
import { closedTabs } from "../../../shared/guide.ts";
import { sfx } from "../audio.ts";
import { Art, art } from "../art.tsx";
import { STREET_H, drawStreet, streetWidth, type Hit } from "../street-art.ts";
import type { ShopKind } from "../../../shared/shops.ts";
import { GiftBox, ShopDoors, hitAt, openShop } from "./Storefront.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { RAW } from "../i18n.ts";

const EV = "aether:who";
/** Apre la scheda di una persona, da qualunque schermata. */
export const openPerson = (id: string) => window.dispatchEvent(new CustomEvent(EV, { detail: id }));
/** La città che un'altra schermata ha chiesto di vedere: la legge «Persone» quando si apre. */
let wanted: string | null = null;
export const openStreet = (ctx: DeckCtx, city: string) => ((wanted = city), ctx.go("people"));
export const streetWanted = () => wanted;
/** Dalla riga in alto si torna a bordo, da qualunque schermata. */
let board = false;
export const openTravel = (ctx: DeckCtx) => ((board = true), window.dispatchEvent(new CustomEvent("aether:travel")), ctx.go("people"));
export const travelWanted = () => { const b = board; board = false; return b; };
/** L'etere, sulla scheda che serve. */
let band: string | null = null;
export const openRadio = (ctx: DeckCtx, tab: string) => ((band = tab), window.dispatchEvent(new CustomEvent("aether:radio", { detail: tab })), ctx.go("radio"));
export const radioWanted = () => { const b = band; band = null; return b; };
/** Le sedi vere, sulla scheda che serve, e magari su un palazzo preciso. */
let door: { tab: string; node?: string } | null = null;
export const openSite = (ctx: DeckCtx, tab: string, node?: string) => ((door = { tab, node }), window.dispatchEvent(new CustomEvent("aether:site", { detail: door })), ctx.go("site"));
export const siteWanted = () => { const b = door; door = null; return b; };
/** Il telefono, sulla scheda che serve, e magari sul davanzale di una persona. */
let pocket: { tab: string; who?: string } | null = null;
export const openPhoto = (ctx: DeckCtx, tab: string, who?: string) => ((pocket = { tab, who }), window.dispatchEvent(new CustomEvent("aether:photo")), ctx.go("photo"));
export const photoWanted = () => { const b = pocket; pocket = null; return b; };
/** Il centralino, con un numero già scelto. */
let dialed: string | null = null;
export const callThem = (ctx: DeckCtx, pid: string) => ((dialed = pid), window.dispatchEvent(new CustomEvent("aether:calls")), ctx.go("calls"));
export const phoneWanted = () => { const b = dialed; dialed = null; return b; };
export const wantStreet = (city: string) => (wanted = city);
/** Chi guarda una strada può entrare nel palazzo della stessa città. */
const BV = "aether:block";
let hall: string | null = null;
export const openBlock = (city: string) => window.dispatchEvent(new CustomEvent(BV, { detail: city }));
/** Il palazzo da un'altra pagina: la scheda Persone non è ancora aperta, e se lo ricorda. */
export const goBlock = (ctx: DeckCtx, city: string) => ((hall = city), openBlock(city), ctx.go("people"));
export const blockWanted = () => { const b = hall; hall = null; return b; };
let folk: string | null = null;
/** Una sotto-scheda di Persone («stories», «gather», «book»). */
export const openPeople = (ctx: DeckCtx, tab: string) => ((folk = tab), ctx.go("people"));
export const peopleWanted = () => { const b = folk; folk = null; return b; };
export const ago = (ms: number) => (ms < 60_000 ? "adesso" : ms < 3600_000 ? `${Math.floor(ms / 60_000)} min fa` : `${Math.floor(ms / 3600_000)} h fa`);
const within = (ms: number) => (ms < 3600_000 ? `fra ${Math.max(1, Math.round(ms / 60_000))} min` : `fra ${Math.round(ms / 3600_000)} h`);
const hhmm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;

/** Il ritratto di un abitante: 64 pixel veri, quindi si mostra a 64 o a 128. */
export function FaceImg({ face, size = 64 }: { face: StreetRow["face"]; size?: 64 | 128 }) {
  return <Art key={face.id} className="face" src={art.crowd(face.id)} size={size} />;
}
export function Trust({ v }: { v: number }) {
  return (
    <span className="org-stat trust">
      <span className="faint">Fiducia {v}:</span> <span>{trustName(v)}</span>
      <span className="org-bar">
        <i style={{ width: `${Math.min(100, Math.abs(v))}%`, background: v < 0 ? "var(--red)" : v >= 60 ? "var(--magenta)" : "var(--green)" }} />
      </span>
    </span>
  );
}

/** I dati della gente, tenuti freschi finché la schermata è aperta. */
export function useCrowd(every = 30_000) {
  const [now, setNow] = useState<CrowdNow | null>(null);
  const load = useCallback(async () => {
    const r = await net.do("crowd", { cmd: "now" }, true);
    if (r.ok) setNow(r.data as CrowdNow);
  }, []);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), every);
    const again = () => void load();
    window.addEventListener("aether:crowd", again);
    return () => (window.clearInterval(t), window.removeEventListener("aether:crowd", again));
  }, [load, every]);
  return { now, load };
}
const refresh = () => window.dispatchEvent(new CustomEvent("aether:crowd"));

// ------------------------------------------------------------------ adesso
export function NowPanel({ now, ctx }: { now: CrowdNow; ctx: DeckCtx }) {
  const t = ctx.serverNow;
  const rows = now.moments.filter((m) => m.at <= t).slice(-26).reverse();
  return (
    <>
      <div className="pulse-row">
        <Num n={now.up} label="svegli adesso" tone="var(--amber)" />
        <Num n={now.on} label="in linea" tone="var(--cyan)" />
        <Num n={now.out} label="per strada" tone="var(--green)" />
        <Num n={now.gathers.filter((g) => g.live).length} label="ritrovi aperti" tone="var(--magenta)" />
      </div>
      <div className="panel">
        <div className="panel-head">
          <span className="label">
            <i className="live-dot" /> In questo momento
          </span>
          <span className="faint">{now.all} persone in 73 città</span>
        </div>
        <div className="panel-body moments">
          {rows.map((m) => (
            <MomentRow key={m.id} m={m} t={t} />
          ))}
          {rows.length ? null : <p className="dim">Un attimo di silenzio.</p>}
        </div>
      </div>
    </>
  );
}
const Num = ({ n, label, tone }: { n: number; label: string; tone: string }) => (
  <div className="pulse-num" style={{ ["--c" as string]: tone }}>
    <b>{n}</b>
    <span>{label}</span>
  </div>
);
function MomentRow({ m, t }: { m: Moment; t: number }) {
  const [text, place] = m.text.split(" | ");
  const body = (
    <>
      <span className="moment-at">{ago(t - m.at)}</span>
      <span className="moment-text">
        <b>{m.who}</b> <span className="faint">{m.sub}</span>
        <br />
        <span>{text}</span>
        {place ? <span className="faint"> · <span>{place}</span></span> : null}
      </span>
    </>
  );
  return m.pid ? (
    <button className={`moment ${m.tone} ${m.known ? "known" : ""}`} onClick={() => openPerson(m.pid!)}>
      {body}
    </button>
  ) : (
    <div className={`moment ${m.tone}`}>{body}</div>
  );
}

// ------------------------------------------------------------------ una strada
export function CityPanel({ now, ctx }: { now: CrowdNow; ctx: DeckCtx }) {
  // si parte da dove si è davvero; in viaggio, da casa
  const at = ctx.state.me.radio?.city;
  const here = at && now.cities.some((c) => c.city === at) ? at : null;
  const [city, setCity] = useState(() => (wanted && now.cities.some((c) => c.city === wanted) ? wanted : (here ?? now.home)));
  useEffect(() => void (wanted = null), []);
  const [v, setV] = useState<StreetView | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await net.do("crowd", { cmd: "street", city }, true);
    if (r.ok) setV(r.data as StreetView);
  }, [city]);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    const again = () => void load();
    window.addEventListener("aether:crowd", again);
    return () => (window.clearInterval(t), window.removeEventListener("aether:crowd", again));
  }, [load]);
  const list = [...now.cities].sort((a, b) => a.city.localeCompare(b.city));
  const hop = (d: number) => {
    sfx.click();
    // da una città all'altra, da ovest a est
    const l = [...now.cities].sort((a, b) => a.x - b.x || a.y - b.y);
    const i = l.findIndex((c) => c.city === city);
    setCity(l[(i + d + l.length) % l.length]!.city);
  };
  const pick = (id: string) => {
    if (id.startsWith("shop:")) return sfx.click(), openShop(city, id.slice(5) as ShopKind);
    setSel(id);
    openPerson(id);
  };
  return (
    <div className="panel">
      <div className="panel-head city-head">
        <button className="btn small" onClick={() => hop(-1)} aria-label="Città a ovest">
          ‹
        </button>
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Scegli la città">
          {list.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
        <button className="btn small" onClick={() => hop(1)} aria-label="Città a est">
          ›
        </button>
        {city !== now.home ? (
          <button className="btn small" onClick={() => setCity(now.home)}>
            Casa
          </button>
        ) : null}
        {here && here !== now.home && city !== here ? (
          <button className="btn small" onClick={() => setCity(here)}>
            Dove sei
          </button>
        ) : null}
      </div>
      {v ? (
        <>
          <Street v={v} sel={sel} onPick={pick} />
          <div className="panel-body list">
            <div className="faint" style={{ fontSize: 13 }}>
              Sono le <span className="t-amber">{v.clock}</span> · {WEATHER[v.weather]} · {v.people.length} svegli su {v.all}
            </div>
            <button className="btn block-door" onClick={() => (sfx.click(), openBlock(v.city))}>
              <span>Il palazzo dove abitano</span>
              <small className="faint">chi è in casa, e che cosa sta facendo</small>
            </button>
            {ctx.state.me.radio?.city === v.city ? (
              <button className="btn block-door" onClick={() => (sfx.click(), openRadio(ctx, "reti"))}>
                <span>Che cosa c'è nell'aria</span>
                <small className="faint">reti, segnali, aggeggi di chi passa</small>
              </button>
            ) : null}
            {ctx.state.me.radio?.city === v.city ? (
              <button className="btn block-door" onClick={() => (sfx.click(), openSite(ctx, "palazzi"))}>
                <span>Le sedi di chi conta</span>
                <small className="faint">porte vere, guardie vere: si entra di giorno o di notte</small>
              </button>
            ) : null}
            {ctx.state.me.radio?.city === v.city && !closedTabs(ctx.state).includes("photo") ? (
              <button className="btn block-door" onClick={() => (sfx.click(), openPhoto(ctx, "macchina"))}>
                <span>Tira fuori la macchina</span>
                <small className="faint">la strada, i tetti, le botteghe aperte: si inquadra e si scatta</small>
              </button>
            ) : null}
            <ShopDoors city={v.city} shops={v.shops} />
            <div className="who-grid">
              {v.people.map((p) => (
                <WhoCard key={p.id} p={p} onClick={() => pick(p.id)} />
              ))}
            </div>
            {v.people.length ? null : <p className="dim">{`Dormono tutti. Torna quando a ${v.city} è giorno.`}</p>}
            {v.signs.length ? (
              <div className="row" style={{ gap: 6 }}>
                <span className="faint" style={{ fontSize: 12 }}>
                  Insegne che conosci:
                </span>
                {v.signs.map((s) => (
                  <button
                    key={s.nodeId}
                    className="btn small"
                    onClick={() => {
                      ctx.setSelected(s.nodeId);
                      ctx.go("map");
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <div className="panel-body dim">Un attimo…</div>
      )}
    </div>
  );
}
function Street({ v, sel, onPick }: { v: StreetView; sel: string | null; onPick: (id: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const over = useRef<string | null>(null);
  const live = useRef({ v, sel });
  live.current = { v, sel };
  const [box, setBox] = useState({ w: 0, k: 2 });
  const need = streetWidth(v, 0);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      // pixel interi: due o tre volte, mai una via di mezzo
      const k = w < 1500 ? 2 : 3;
      setBox((b) => {
        const q = Math.max(need, Math.ceil(w / k));
        return b.w === q && b.k === k ? b : { w: q, k };
      });
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, [need]);
  // la strada è più larga dello schermo del telefono: si parte dal centro, e si scorre
  useEffect(() => {
    const el = wrap.current;
    if (el && box.w) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [box, v.city]);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !box.w) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let rest = 66; // quindici immagini al secondo: è pixel art
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < rest) return;
      last = t;
      const a = performance.now();
      hits.current = drawStreet(g, box.w, live.current.v, still ? 4000 : Date.now() % 1e8, live.current.sel, over.current);
      rest = Math.max(66, (performance.now() - a) * 3); // un telefono lento disegna meno spesso, ma non si pianta
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [box]);
  const find = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return hitAt(hits.current, ((e.clientX - r.left) / r.width) * box.w, ((e.clientY - r.top) / r.height) * STREET_H);
  };
  return (
    <div className="street" ref={wrap}>
      <canvas
        ref={canvas}
        width={box.w || 1}
        height={STREET_H}
        style={{ width: box.w * box.k, height: STREET_H * box.k }}
        role="img"
        aria-label="La strada, con le botteghe e la gente che c'è adesso"
        onMouseMove={(e) => {
          const h = find(e);
          over.current = h;
          e.currentTarget.style.cursor = h ? "pointer" : "default";
        }}
        onMouseLeave={() => (over.current = null)}
        onClick={(e) => {
          const h = find(e);
          if (h) onPick(h);
        }}
      />
    </div>
  );
}
export function WhoCard({ p, onClick }: { p: StreetRow; onClick: () => void }) {
  return (
    <button className={`who-card ${p.trust > 0 ? "known" : ""}`} onClick={onClick}>
      <FaceImg face={p.face} />
      <span className="who-text">
        <b>{p.name ?? p.handle ?? "Mai visto prima"}</b>
        <span className="faint">{p.trade}</span>
        <span className="dim">
          {p.act}
          {p.place ? <span className="faint"> · {p.place}</span> : null}
        </span>
      </span>
      {p.story ? <span className="who-story" title="È dentro una storia">!</span> : null}
    </button>
  );
}

// ------------------------------------------------------------------ le storie
export function StoriesPanel({ now, ctx }: { now: CrowdNow; ctx: DeckCtx }) {
  const act = async (id: string, opt: string) => {
    const r = await net.do("crowd", { cmd: "story", id, opt });
    if (r.ok) sfx.click();
    refresh();
  };
  return (
    <>
      {now.stories.map((s) => (
        <Story key={s.id} s={s} t={ctx.serverNow} onAct={(o) => void act(s.id, o)} toBoard={() => ctx.go("board")} />
      ))}
      {now.stories.length ? null : (
        <div className="panel">
          <div className="panel-body dim">Nelle tue strade è tutto tranquillo. Le storie arrivano da chi conosci e dalle città vicine alla tua: fatti nuovi amici.</div>
        </div>
      )}
      {now.past.length ? (
        <div className="panel">
          <div className="panel-head">
            <span className="label">Com'è andata a finire</span>
          </div>
          <div className="panel-body list">
            {now.past.map((p, i) => (
              <div key={i} style={{ fontSize: 14 }}>
                <b className={p.end === "bene" ? "t-green" : p.end === "male" ? "t-red" : "t-amber"}>{p.title}</b> <span className="faint">{p.city}</span>
                <div className="dim">{p.text}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
function Story({ s, t, onAct, toBoard }: { s: StoryRow; t: number; onAct: (o: string) => void; toBoard: () => void }) {
  return (
    <div className={`panel story ${s.end ? `end-${s.end === "bene" ? "good" : s.end === "male" ? "bad" : "so"}` : ""}`}>
      <div className="panel-head">
        <span className="label">{s.title}</span>
        <span className="faint">{s.city}</span>
      </div>
      <div className="panel-body list">
        <div className="row story-cast">
          {s.cast.map((c) => (
            <button key={c.id} className="story-who" onClick={() => openPerson(c.id)}>
              <FaceImg face={c.face} />
              <span>
                <b>{c.name}</b>
                <span className="faint">{c.trade}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="story-text">
          {s.hist.map((h, i) => (
            <p key={h.at + i} className={i === s.hist.length - 1 ? "" : "faint"}>
              {h.text}
            </p>
          ))}
        </div>
        {s.job ? (
          <div className="row">
            <span className="chip amber">{s.job.title}</span>
            <span className="faint" style={{ fontSize: 13 }}>scade {within(s.job.until - t)}</span>
            <button className="btn small primary" onClick={toBoard}>
              Vai alla bacheca
            </button>
          </div>
        ) : s.opts.length ? (
          <div className="story-opts">
            {s.opts.map((o) => (
              <button key={o.id} className="btn" disabled={Boolean(o.why)} title={o.why ?? undefined} onClick={() => onAct(o.id)}>
                <span>{o.label}</span>
                {o.why || o.note ? <small className="faint">{o.why ?? o.note}</small> : null}
              </button>
            ))}
          </div>
        ) : null}
        {s.until && !s.job ? (
          <span className="faint" style={{ fontSize: 12 }}>
            Se nessuno fa niente, si decide da sola {within(s.until - t)}.
          </span>
        ) : null}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ i ritrovi
export function GathersPanel({ now, ctx }: { now: CrowdNow; ctx: DeckCtx }) {
  const [last, setLast] = useState<{ what: string; met: StreetRow[] } | null>(null);
  const go = async (g: GatherRow) => {
    const r = await net.do("crowd", { cmd: "go", id: g.id });
    if (r.ok) setLast(r.data as { what: string; met: StreetRow[] });
    refresh();
  };
  return (
    <>
      {last ? (
        <div className="panel">
          <div className="panel-head">
            <span className="label">Chi hai incontrato</span>
            <span className="t-green" style={{ fontSize: 13 }}>{last.what}</span>
          </div>
          <div className="panel-body who-grid">
            {last.met.map((p) => (
              <WhoCard key={p.id} p={p} onClick={() => openPerson(p.id)} />
            ))}
          </div>
        </div>
      ) : null}
      <div className="panel">
        <div className="panel-head">
          <span className="label">Dove si trova la gente</span>
          <span className="faint">tre al giorno</span>
        </div>
        <div className="panel-body list">
          {now.gathers.map((g) => (
            <div key={g.id} className="lab-build">
              <div>
                <b>{g.label}</b> <span className="faint">{g.city}, <span>{g.place}</span></span> {g.mine ? <span className="chip green">a casa tua</span> : null}
                <div className="dim" style={{ fontSize: 13 }}>
                  {g.live ? (
                    <>
                      <span className="t-green">aperto</span> · finisce {within(g.to - ctx.serverNow)}
                    </>
                  ) : (
                    <>comincia {within(g.from - ctx.serverNow)}</>
                  )}
                  {" · "}
                  <span>{g.gain}</span>
                </div>
              </div>
              <button className="btn small" disabled={!g.live || g.gone || ctx.state.me.credits < g.cost} onClick={() => void go(g)}>
                {g.gone ? "Fatto" : g.cost ? `Vai · ${fmtCr(g.cost)}` : "Vai"}
              </button>
            </div>
          ))}
          {now.gathers.length ? null : <p className="dim">Per ora nessuno si trova da nessuna parte. Riprova fra qualche ora.</p>}
          <p className="faint" style={{ margin: 0, fontSize: 12 }}>
            Un ritrovo è il modo più rapido per conoscere gente. Quello nella tua città è gratis, per gli altri si paga il viaggio.
          </p>
        </div>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ chi conosci
export function FriendsPanel({ now }: { now: CrowdNow }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <span className="label">Le tue conoscenze</span>
        <span className="faint">{now.met}</span>
      </div>
      <div className="panel-body">
        <div className="who-grid">
          {now.friends.map((p) => (
            <WhoCard key={p.id} p={p} onClick={() => openPerson(p.id)} />
          ))}
        </div>
        {now.friends.length ? null : <p className="dim">Non conosci ancora nessuno per strada. Apri «In città», tocca qualcuno e parlaci.</p>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ la scheda di una persona
/** Sta nel Deck una volta sola: chiunque può aprirla con openPerson. */
export function PersonHost({ ctx }: { ctx: DeckCtx }) {
  const [id, setId] = useState<string | null>(null);
  const [p, setP] = useState<PersonView | null>(null);
  const [says, setSays] = useState<{ text: string; tone: string } | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      setSays(null);
      setP(null);
      setId((e as CustomEvent<string>).detail);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setId(null);
    window.addEventListener(EV, on);
    window.addEventListener("keydown", key);
    return () => (window.removeEventListener(EV, on), window.removeEventListener("keydown", key));
  }, []);
  useEffect(() => {
    if (!id) return;
    let live = true;
    const load = () => void net.do("crowd", { cmd: "who", id }, true).then((r) => (r.ok ? live && setP(r.data as PersonView) : live && setId(null)));
    load();
    const t = window.setInterval(load, 30_000);
    return () => ((live = false), window.clearInterval(t));
  }, [id]);
  if (!id || !p) return null;
  const act = async (cmd: string, more: Record<string, unknown> = {}) => {
    const r = await net.do("crowd", { cmd, id, ...more });
    if (!r.ok) return;
    sfx.click();
    const d = r.data as { person?: PersonView; says?: string; good?: boolean; bad?: boolean };
    if (d.person) setP(d.person);
    setSays(d.says ? { text: d.says, tone: d.good ? "t-green" : d.bad ? "t-red" : "" } : r.note ? { text: r.note, tone: "t-amber" } : null);
    refresh();
  };
  const cr = ctx.state.me.credits;
  return (
    <div className="who-back person" onClick={(e) => e.target === e.currentTarget && setId(null)}>
      <div className="panel who-sheet" role="dialog" aria-label={p.name}>
        <div className="panel-head">
          <span className="label">{p.met ? p.name : "Una persona mai vista"}</span>
          <button className="btn small" onClick={() => setId(null)} aria-label="Chiudi">
            ×
          </button>
        </div>
        <div className="panel-body list">
          <div className="who-top">
            <FaceImg face={p.face} size={128} />
            <div>
              <div>
                <b>{p.met ? p.name : "Mai visto prima"}</b> {p.handle ? <span className="t-fac" {...RAW}>{p.handle}</span> : null}
              </div>
              <div className="dim" style={{ fontSize: 14 }}>
                <span>{p.trade}</span> · {p.city}, <span className="t-amber">{p.clock}</span> · {p.age} anni
              </div>
              <div style={{ fontSize: 14 }}>
                <span>{p.act}</span>
                {p.with ? <span className="dim"> · {p.with}</span> : null}
                {p.place ? <span className="faint"> · {p.place}</span> : null}
              </div>
              <Trust v={p.trust} />
            </div>
          </div>
          {says ? <p className={`who-says ${says.tone}`}>{says.text}</p> : p.say ? <p className="who-says">{p.say}</p> : null}
          <div className="who-acts">
            {p.talk.why ? (
              <button className="btn" disabled>
                <span>Parla</span>
                <small className="faint">{p.talk.why}</small>
              </button>
            ) : (
              p.talk.how.map((h: How) => (
                <button key={h} className="btn primary" onClick={() => void act("talk", { how: h })}>
                  {HOW[h]}
                </button>
              ))
            )}
          </div>
          {p.met ? (
            <div className="who-acts">
              <ActBtn label="Offri da bere" note={fmtCr(DRINK_COST)} why={p.drink} onClick={() => void act("drink")} />
              <ActBtn label="Fatti presentare qualcuno" note={null} why={p.intro} onClick={() => void act("intro")} />
              <GiftBox
                key={p.id}
                pid={p.id}
                onGave={(text, good) => {
                  setSays({ text, tone: good ? "t-green" : "" });
                  void net.do("crowd", { cmd: "who", id }, true).then((r) => r.ok && setP(r.data as PersonView));
                  refresh();
                }}
              />
              {ctx.state.me.calls ? <ActBtn label="Telefona" note="dal centralino" why={null} onClick={() => (sfx.click(), setId(null), callThem(ctx, p.id))} /> : null}
              <ActBtn label={HAND[p.hand.kind].label} note={HAND[p.hand.kind].what} why={p.hand.why} onClick={() => void act("hand")} />
            </div>
          ) : (
            <p className="faint" style={{ margin: 0, fontSize: 13 }}>
              Scegli come attaccare discorso: quello che dice fa capire che tipo è.
            </p>
          )}
          {closedTabs(ctx.state).includes("photo") ? null : (
            <div>
              <button className="btn small" onClick={() => (sfx.click(), setId(null), openPhoto(ctx, "davanzale", p.id))}>
                Le sue foto
              </button>
            </div>
          )}
          {p.plan ? (
            <div className="who-plan">
              <b className="t-red">Stanotte prova a entrare da {p.plan.org}</b>
              <div className="faint" style={{ fontSize: 13 }}>{within(p.plan.at - ctx.serverNow)}</div>
              {p.plan.helped || p.plan.told ? (
                <span className="chip amber">{p.plan.helped ? "hai dato una mano" : "hai avvisato la Guardia"}</span>
              ) : (
                <div className="who-acts">
                  <ActBtn label="Dai una mano" note={`${fmtCr(HELP_COST)}, e si divide`} why={cr < HELP_COST ? `ti servono ${fmtCr(HELP_COST)}` : null} onClick={() => void act("plan", { how: "help" })} />
                  <ActBtn label="Avvisa la Guardia" note="una ricompensa, e un rischio" why={null} onClick={() => void act("plan", { how: "tell" })} />
                </div>
              )}
            </div>
          ) : null}
          {p.met ? (
            <div className="who-info">
              {p.temper ? (
                <div>
                  <span className="faint">Carattere:</span> <span>{p.temper}</span>
                </div>
              ) : null}
              {p.works ? (
                <div>
                  <span className="faint">Lavora da:</span>{" "}
                  <button
                    className="linklike"
                    onClick={() => {
                      const n = p.works!.nodeId;
                      if (n && ctx.state.nodes.some((x) => x.id === n)) (ctx.setSelected(n), ctx.go("map"), setId(null));
                      else net.toast("Non è fra i nodi che conosci.", "info");
                    }}
                  >
                    {p.works.name}
                  </button>
                </div>
              ) : null}
              <div className="dim">{p.about}</div>
              {p.likes.length ? (
                <div>
                  <span className="faint">Nel tempo libero:</span>{" "}
                  {p.likes.map((l, i) => (
                    <span key={l}>
                      {i ? ", " : ""}
                      <span>{l}</span>
                    </span>
                  ))}
                </div>
              ) : null}
              {p.notes.map((n, i) => (
                <div key={i}>
                  <span className="faint">Di recente:</span> <span>{n}</span>
                </div>
              ))}
              {p.signs?.length ? (
                <div>
                  <span className="faint">In schedario:</span>{" "}
                  {p.signs.map((l, i) => (
                    <span key={l}>
                      {i ? ", " : ""}
                      <span>{l}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {p.agenda ? (
            <Agenda p={p} />
          ) : p.met ? (
            <span className="faint" style={{ fontSize: 13 }}>
              Con fiducia {TRUST.agenda} ti dice cosa fa oggi, e quando.
            </span>
          ) : null}
          {p.friends.length ? (
            <div>
              <span className="label">Chi frequenta</span>
              <div className="row" style={{ marginTop: 6 }}>
                {p.friends.map((f) => (
                  <button key={f.id} className="btn small" disabled={f.name === "?"} onClick={() => openPerson(f.id)}>
                    {f.name} <span className="faint">{f.tie}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
export function ActBtn({ label, note, why, onClick }: { label: string; note: string | null; why: string | null; onClick: () => void }) {
  return (
    <button className="btn" disabled={Boolean(why)} onClick={onClick}>
      <span>{label}</span>
      {why || note ? <small className="faint">{why ?? note}</small> : null}
    </button>
  );
}
/** La giornata: una striscia da mezzanotte a mezzanotte, e l'elenco di quello che resta. */
function Agenda({ p }: { p: PersonView }) {
  const l = p.agenda!;
  const next = l.filter((s) => s.to > p.hour && s.act !== "strada");
  return (
    <div>
      <span className="label">La sua giornata</span>
      <div className="day-bar" aria-hidden="true">
        {l.map((s, i) => (
          <i key={i} className={`at-${s.act === "dorme" ? "sleep" : (ACTS[s.act]?.on ? "net" : ACTS[s.act]?.at === "lavoro" || s.act === "giro" ? "work" : ACTS[s.act]?.at === "fuori" ? "out" : "home")}`} style={{ left: `${(s.from / 24) * 100}%`, width: `${((s.to - s.from) / 24) * 100}%` }} />
        ))}
        <b style={{ left: `${(p.hour / 24) * 100}%` }} />
      </div>
      <div className="day-key faint">
        <span><i className="at-sleep" /> dorme</span>
        <span><i className="at-work" /> lavora</span>
        <span><i className="at-net" /> in linea</span>
        <span><i className="at-home" /> a casa</span>
        <span><i className="at-out" /> fuori</span>
      </div>
      <div className="day-list">
        {next.slice(0, 7).map((s, i) => (
          <div key={i} className={i === 0 ? "" : "dim"}>
            <span className="t-amber">{hhmm(s.from)}</span> <span>{ACTS[s.act]?.label ?? s.act}</span>
            {s.with ? <span> · {s.with}</span> : null}
            {s.place ? <span className="faint"> · {s.place}</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ chi c'è in un sistema (nella mappa)
export function NodeCrowdBox({ nodeId }: { nodeId: string }) {
  const [v, setV] = useState<NodeCrowd | null>(null);
  useEffect(() => {
    let live = true;
    setV(null);
    const load = () => void net.do("crowd", { cmd: "node", nodeId }, true).then((r) => live && setV(r.ok ? (r.data as NodeCrowd) : null));
    load();
    const t = window.setInterval(load, 45_000);
    return () => ((live = false), window.clearInterval(t));
  }, [nodeId]);
  if (!v || (!v.here.length && !v.guard)) return null;
  return (
    <div className="node-crowd">
      <span className="label">Chi c'è adesso</span>
      {v.guard ? (
        <div style={{ fontSize: 13 }}>
          <span className={v.guard.on ? "t-red" : "t-green"}>{v.guard.name ?? "La guardia"}</span> <span className="dim">{v.guard.why}</span>
        </div>
      ) : null}
      {v.here.length ? (
        <div className="who-grid">
          {v.here.map((p) => (
            <WhoCard key={p.id} p={p} onClick={() => openPerson(p.id)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
