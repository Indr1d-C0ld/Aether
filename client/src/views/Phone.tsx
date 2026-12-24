// Istantanee: il telefono in tasca. Davanzale, dove la gente appende la sua giornata; la macchina fotografica; le indagini;
// i messaggi; il registro. Le foto si sviluppano qui, una alla volta, con gli stessi pennelli del resto del gioco.
import { useCallback, useEffect, useRef, useState } from "react";
import { HOW, WEATHER, type How, type Weather } from "../../../shared/crowd.ts";
import {
  CASES, CASE_IDS, COLLARS, FEEDS, FILMS, FILM_IDS, ITEMS, LEAKS, LEAK_IDS, LOOKS_MAX, MAINS, PARTS, PETS_ALL, SPECIES, TAGS, TAG_IDS, WARM, fanRank, petName,
  type Feed, type FeedView, type MsgRow, type Part, type PhotoView, type Pic, type PostRow, type Profile, type Reply, type Species,
} from "../../../shared/photo.ts";
import { sfx } from "../audio.ts";
import { net } from "../net.ts";
import { ago, openPerson, photoWanted } from "./Crowd.tsx";
import type { DeckCtx } from "./Deck.tsx";
import { Ava, Bar, KIND, Snap, hhmm, type Act, type P } from "./PhoneBits.tsx";
import { CamTab, RollTab } from "./PhoneCam.tsx";
import { CasesTab } from "./PhoneCases.tsx";
import { Gains, Says, fmtN, type Say } from "./Travel.tsx";

export type PhoneTab = "davanzale" | "macchina" | "rullino" | "indagini" | "messaggi" | "registro";
const TABS: Record<PhoneTab, string> = { davanzale: "Davanzale", macchina: "Fotocamera", rullino: "Rullino", indagini: "Indagini", messaggi: "Messaggi", registro: "Registro" };
let lastTab: PhoneTab = "davanzale";
let lastWho: string | null = null;

export function PhonePanel({ ctx }: { ctx: DeckCtx }) {
  const [v, setV] = useState<PhotoView | null>(null);
  const [says, setSays] = useState<Say | null>(null);
  const want = useCallback(() => { const w = photoWanted(); if (w) (lastTab = w.tab as PhoneTab), (lastWho = w.who ?? null); return lastTab; }, []);
  const [tab, setTabRaw] = useState<PhoneTab>(want);
  const [who, setWhoRaw] = useState<string | null>(lastWho);
  const setWho = useCallback((id: string | null) => ((lastWho = id), setWhoRaw(id)), []);
  const setTab = (t: PhoneTab) => (sfx.click(), (lastTab = t), setSays(null), setWho(null), setTabRaw(t));
  const load = useCallback(async () => {
    const r = await net.do("photo", { cmd: "view" }, true);
    if (r.ok) setV(r.data as PhotoView);
  }, []);
  const where = `${ctx.state.me.travel?.to ?? ""}`;
  const msgs = ctx.state.me.photo?.msgs ?? 0;
  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 45_000);
    return () => window.clearInterval(t);
  }, [load, where, msgs]);
  useEffect(() => {
    const on = () => (setSays(null), setTabRaw(want()), setWhoRaw(lastWho));
    window.addEventListener("aether:photo", on);
    return () => window.removeEventListener("aether:photo", on);
  }, [want]);
  const act: Act = useCallback(async (cmd, more = {}) => {
    const r = await net.do("photo", { cmd, ...more }, true);
    if (!r.ok) return sfx.bad(), setSays({ text: r.error ?? "qualcosa non ha funzionato", gains: [], bad: true }), null;
    const d = r.data as Reply;
    setV(d.view);
    setSays(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: d.bad } : null);
    return d;
  }, []);
  if (!v) return <div className="panel"><div className="panel-body dim">Un attimo…</div></div>;
  const p: P = { v, act, says: <Says s={says} />, ctx };
  const open = v.cases.filter((c) => !c.done).length;
  const badge: Partial<Record<PhoneTab, number>> = { davanzale: v.fresh || undefined, indagini: open || undefined, messaggi: v.unread || undefined };
  return (
    <div className="panel trip rf ph">
      <div className="panel-head">
        <span className="trip-title">
          <b>{v.aboard ?? v.city}</b>
          <span className="faint">{WEATHER[v.sky]}</span>
        </span>
        <span className="faint trip-when">
          <span className="t-amber">{hhmm(v.hour)}</span> · <span>{v.fans === 1 ? "una persona ti guarda" : `${fmtN(v.fans)} persone ti guardano`}</span>
        </span>
      </div>
      <div className="trip-tabs rf-tabs" role="tablist" aria-label="Telefono">
        {(Object.keys(TABS) as PhoneTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`btn small ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
            <span>{TABS[t]}</span>
            {badge[t] ? <span className="chip violet">{badge[t]! > 99 ? "99+" : badge[t]}</span> : null}
          </button>
        ))}
      </div>
      {tab === "davanzale" ? who ? <Window key={who} {...p} id={who} back={() => (sfx.click(), setWho(null))} go={setWho} /> : <Wall {...p} go={setWho} /> : null}
      {tab === "macchina" ? <CamTab {...p} toRoll={() => setTab("rullino")} /> : null}
      {tab === "rullino" ? <RollTab {...p} toCam={() => setTab("macchina")} /> : null}
      {tab === "indagini" ? <CasesTab {...p} /> : null}
      {tab === "messaggi" ? <Letters {...p} /> : null}
      {tab === "registro" ? <Register {...p} /> : null}
    </div>
  );
}

// ------------------------------------------------------------------ Davanzale
let lastFeed: Feed = "tutti";
function Wall({ v, act, ctx, go }: P & { go: (id: string) => void }) {
  const [how, setHow] = useState<Feed>(lastFeed);
  const [tag, setTag] = useState<string | null>(null);
  const [f, setF] = useState<FeedView | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (h: Feed, from: number) => {
    setBusy(true);
    const r = await net.do("photo", { cmd: "feed", how: h, from }, true);
    setBusy(false);
    if (!r.ok) return;
    const d = r.data as FeedView;
    // chi scorre mentre ne arrivano di nuove non deve rivedere le stesse
    setF((o) => (from && o ? { ...d, rows: [...o.rows, ...d.rows.filter((x) => !o.rows.some((y) => y.id === x.id))] } : d));
  }, []);
  useEffect(() => void load(how, 0), [how, load]);
  const swap = (p: PostRow | undefined) => p && setF((o) => o && { ...o, rows: o.rows.map((x) => (x.id === p.id ? p : x)) });
  const follow = (id: string) => setF((o) => o && { ...o, rows: o.rows.map((x) => (x.who.id === id ? { ...x, follow: !x.follow } : x)) });
  const rows = f?.rows.filter((x) => !tag || x.tags.includes(tag)) ?? [];
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="spread ph-bar">
        <span className="rf-row" role="group" aria-label="Quali foto">
          {(Object.keys(FEEDS) as Feed[]).map((k) => <button key={k} className={`btn small ${how === k ? "on" : ""}`} aria-pressed={how === k} onClick={() => (sfx.click(), (lastFeed = k), setTag(null), setHow(k))}>{FEEDS[k]}</button>)}
        </span>
        {v.fresh && how === "tutti" ? <button className="btn small primary" onClick={() => (sfx.click(), void load(how, 0), void act("read", { id: "-" }))}>{v.fresh === 1 ? "Una foto nuova" : `${fmtN(v.fresh)} foto nuove`}</button> : null}
      </div>
      {v.trends.length ? (
        <span className="ph-tags">
          <small className="faint">Oggi se ne parla:</small>
          {v.trends.map((t) => <button key={t.tag} className={`chip ${tag === t.tag ? "amber" : ""}`} aria-pressed={tag === t.tag} onClick={() => (sfx.click(), setTag(tag === t.tag ? null : t.tag))}>{t.tag} <span className="faint">{t.n}</span></button>)}
        </span>
      ) : null}
      {f && !f.rows.length ? <p className="dim">{how === "seguiti" ? "Non segui ancora nessuno. Basta toccare «Segui» sotto una foto che ti piace." : how === "mie" ? "Il tuo davanzale è vuoto. Una foto dal rullino ci sta bene." : "Qui oggi non è passato nessuno con la macchina al collo."}</p> : null}
      {!f ? <p className="dim">Un attimo…</p> : null}
      {f?.rows.length && !rows.length ? <p className="dim">Fra queste non ce n'è. Carica le più vecchie, o cambia parola.</p> : null}
      {rows.map((p) => <Post key={p.id} p={p} v={v} swap={swap} onFollow={follow} go={go} act={act} ctx={ctx} />)}
      {f?.more !== null && f?.more !== undefined ? <button className="btn ph-more" disabled={busy} onClick={() => (sfx.click(), void load(how, f.more!))}>{busy ? "Un attimo…" : "Più vecchie"}</button> : null}
    </div>
  );
}
export const picName = (p: Pic) => (p.k === "tavolo" && p.main ? (p.pet ? petName(p.pet) : MAINS[p.main]) : KIND[p.k]);

function Post({ p, v, swap, onFollow, go, act, ctx }: { p: PostRow; v: PhotoView; swap: (p: PostRow | undefined) => void; onFollow: (id: string) => void; go?: (id: string) => void; act: Act; ctx: DeckCtx }) {
  const [lens, setLens] = useState(Boolean(p.spot?.seen.length && !p.spot.hit?.how && !p.spot.miss));
  const [at, setAt] = useState<number | null>(p.spot?.seen.at(-1) ?? null);
  const [said, setSaid] = useState<Say | null>(null);
  const [all, setAll] = useState(false);
  const s = p.spot;
  const items = p.pic.items ?? [];
  const run = async (cmd: string, more: Record<string, unknown> = {}) => {
    const d = await act(cmd, { id: p.id, ...more });
    if (!d) return null;
    swap(d.post);
    setSaid(d.says || d.gains.length ? { text: d.says, gains: d.gains, bad: d.bad } : null);
    return d;
  };
  const look = async (i: number) => { sfx.photo("lente"); const d = await run("look", { item: i }); if (d) setAt(i), setSaid(null); };
  const closed = Boolean(s?.hit || s?.miss);
  const resident = !p.who.agent;
  const says = all ? p.says : p.says.slice(-3);
  return (
    <article className="ph-post">
      <Snap pic={p.pic} covered={p.covered} label={picName(p.pic)} spots={(bl) => (lens && s
        ? bl.filter((b) => b.item !== undefined).map((b) => ({ key: `i${b.item}`, at: b, label: ITEMS[items[b.item!]!].label, tone: s.hit?.item === b.item ? ("bad" as const) : at === b.item ? ("on" as const) : s.seen.includes(b.item!) ? ("off" as const) : undefined, onClick: () => void look(b.item!) }))
        : bl.filter((b) => b.who && !p.pic.blur).map((b) => { const q = p.pic.who.find((x) => x.id === b.who)!; return { key: b.who!, at: b, label: q.act, onClick: () => (sfx.click(), openPerson(q.id)) }; }))} />
      <div className="ph-side">
        <header>
          <button className="ph-who" disabled={!go || !resident} onClick={() => (sfx.click(), go?.(p.who.id))}>
            <Ava who={p.who} />
            <span>
              <b className={p.who.trust > 0 ? "t-green" : p.who.agent ? "t-fac" : ""}>{p.who.name ?? p.who.handle}</b>
              <small className="faint">{p.who.trade ? <>{p.who.trade} · </> : null}{p.city}</small>
              <small className="faint">{ago(ctx.serverNow - p.at)}</small>
            </span>
          </button>
          {p.who.mine ? null : <button className={`btn small ${p.follow ? "on" : ""}`} aria-pressed={p.follow} onClick={async () => (sfx.click(), (await act("follow", { id: p.who.id })) && onFollow(p.who.id))}>{p.follow ? "Lo segui" : "Segui"}</button>}
        </header>
        <p className="ph-text">{p.text}</p>
        <p className="ph-tags">{p.tags.map((t) => <span key={t} className="t-cyan">{t}</span>)}</p>
        <div className="rf-row">
          <button className={`btn small ph-like ${p.liked ? "on" : ""}`} disabled={p.who.mine || (!p.liked && v.left.likes < 1)} aria-pressed={p.liked} aria-label={p.liked ? "Togli il cuore" : "Metti un cuore"} onClick={() => (p.liked ? sfx.click() : sfx.photo("cuore"), void run("like"))}><span aria-hidden="true">♥</span> <span>{fmtN(p.likes)}</span></button>
          {s ? <button className={`btn small ${lens ? "on" : ""}`} aria-pressed={lens} onClick={() => (sfx.click(), setLens(!lens))}>Lente</button> : null}
          {p.covered !== null ? <small className="t-green">coperto dopo un avviso</small> : null}
          {resident && p.warm < WARM ? <small className="faint">{p.warm ? `${p.warm} gentilezze su ${WARM}, e vi conoscete` : null}</small> : null}
        </div>
        {lens && s ? (
          <div className="ph-lens">
            {s.hit ? (
              <>
                <b className="t-red">{LEAKS[s.hit.leak].what}</b>
                {s.hit.how ? <p className="dim">{s.hit.says}</p> : (
                  <div className="ph-opts">
                    <button className="btn primary" onClick={() => (sfx.ok(), void run("decide", { how: "avvisa" }))}>Avvisa chi l'ha messa<small>fiducia, etica, e un nome in più in rubrica</small></button>
                    <button className="btn" onClick={() => (sfx.click(), void run("decide", { how: "usa" }))}>{LEAKS[s.hit.leak].take}<small>{LEAKS[s.hit.leak].gain}</small></button>
                    <button className="btn" onClick={() => (sfx.click(), void run("decide", { how: "lascia" }))}>Fai finta di niente<small>non succede nulla</small></button>
                  </div>
                )}
              </>
            ) : (
              <>
                <small className="faint">{s.miss ? "Hai già detto la tua su questa foto." : at === null ? "Tocca le cose sul tavolo. A volte c'è qualcosa che non doveva finire in una foto." : `Occhiate rimaste: ${s.left} su ${LOOKS_MAX}`}</small>
                {at !== null && items[at] ? <p><b>{ITEMS[items[at]!].label}</b><br /><span className="dim">{ITEMS[items[at]!].note}</span></p> : null}
                {at !== null && !closed ? <button className="btn small" onClick={async () => { const d = await run("accuse", { item: at }); if (d) d.gains.length ? sfx.photo("trovato") : sfx.bad(); }}>È questo che non doveva vedersi</button> : null}
              </>
            )}
          </div>
        ) : null}
        <Says s={said} />
        {p.says.length > 3 && !all ? <button className="ph-link" onClick={() => (sfx.click(), setAll(true))}>{`Tutti i commenti (${p.says.length})`}</button> : null}
        {says.length ? <ul className="ph-says">{says.map((q, i) => <li key={i}><b className={q.who.mine ? "t-fac" : q.who.trust > 0 ? "t-green" : ""}>{q.who.name ?? q.who.handle}</b> <span>{q.text}</span></li>)}</ul> : null}
        {!p.said && !p.who.mine && p.hows.length ? (
          <div className="rf-row" role="group" aria-label="Scrivi qualcosa">
            {p.hows.map((h: How) => <button key={h} className="btn small" disabled={v.left.says < 1} title={v.left.says < 1 ? "per oggi hai scritto abbastanza" : undefined} onClick={async () => { const d = await run("say", { how: h }); if (d) d.bad ? sfx.bad() : sfx.ok(); }}>{HOW[h]}</button>)}
          </div>
        ) : null}
        {p.who.mine ? <button className="ph-link" onClick={async () => (sfx.click(), (await act("unhang", { id: p.id })) && go?.(""))}>Togli dal davanzale</button> : null}
      </div>
    </article>
  );
}

/** Il davanzale di una persona: chi è, che animale ha, le ultime foto. */
function Window({ v, act, ctx, id, back, go }: P & { id: string; back: () => void; go: (id: string) => void }) {
  const [p, setP] = useState<Profile | null>(null);
  const [none, setNone] = useState(false);
  useEffect(() => { void net.do("photo", { cmd: "who", id }, true).then((r) => (r.ok ? setP(r.data as Profile) : setNone(true))); }, [id]);
  if (none) return <div className="panel-body list"><p className="dim">Non c'è nessuno con quel nome.</p><button className="btn small" onClick={back}>Indietro</button></div>;
  if (!p) return <div className="panel-body dim">Un attimo…</div>;
  const swap = (q: PostRow | undefined) => q && setP({ ...p, posts: p.posts.map((x) => (x.id === q.id ? q : x)) });
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="ph-card">
        <Ava who={p.who} />
        <div>
          <b className="ph-name">{p.who.name ?? p.who.handle}</b>
          <small className="faint">{p.who.trade} · {p.who.city}</small>
          <p>{p.bio}</p>
          <small className="dim">{`${fmtN(p.fans)} persone guardano`} · {`${p.month} foto in sei giorni`}{p.pet ? <> · {`in casa c'è ${p.pet.name}, ${petName(p.pet)}`}</> : null}</small>
          <span className="rf-row">
            <button className={`btn small ${p.follow ? "on" : ""}`} onClick={async () => (sfx.click(), (await act("follow", { id })) && setP({ ...p, follow: !p.follow, posts: p.posts.map((x) => ({ ...x, follow: !p.follow })) }))}>{p.follow ? "Lo segui" : "Segui"}</button>
            <button className="btn small" onClick={() => (sfx.click(), openPerson(id))}>La sua scheda</button>
            <button className="btn small" onClick={back}>Tutte le foto</button>
          </span>
        </div>
      </div>
      {p.posts.length ? p.posts.map((q) => <Post key={q.id} p={q} v={v} act={act} ctx={ctx} swap={swap} onFollow={() => setP({ ...p, follow: !p.follow, posts: p.posts.map((x) => ({ ...x, follow: !p.follow })) })} go={(x) => x !== id && go(x)} />) : <p className="dim">In questi giorni non ha appeso niente.</p>}
    </div>
  );
}

// ------------------------------------------------------------------ i messaggi
function Letters({ v, act, ctx }: P) {
  const read = useRef(false);
  useEffect(() => { if (v.unread && !read.current) (read.current = true), void act("read"); }, [v.unread, act]);
  return (
    <div className="panel-body list trip-body rf-body">
      <p className="dim rf-note">Chi hai conosciuto, chi vorrebbe conoscerti, e qualcuno che finge. Si risponde con quello che faresti tu.</p>
      {v.msgs.length ? v.msgs.map((m) => <Letter key={m.id} m={m} act={act} ctx={ctx} />) : <p className="dim">Nessun messaggio. Il telefono riposa.</p>}
    </div>
  );
}
function Letter({ m, act, ctx }: { m: MsgRow; act: Act; ctx: DeckCtx }) {
  const [said, setSaid] = useState<Say | null>(null);
  return (
    <article className={`ph-letter ${m.chosen ? "" : "open"}`}>
      {m.from ? <button className="face-btn" aria-label="La scheda di chi scrive" onClick={() => (sfx.click(), openPerson(m.from!.id))}><Ava who={m.from} /></button> : <span className="ph-ava" aria-hidden="true">?</span>}
      <div>
        <span className="spread"><b className={m.from && m.from.trust > 0 ? "t-green" : ""}>{m.name}</b><small className="faint">{ago(ctx.serverNow - m.at)}</small></span>
        <p className="ph-in">{m.text}</p>
        {m.chosen ? <p className="ph-out">{m.chosen}</p> : null}
        {m.reply ? <p className="ph-in">{m.reply}</p> : null}
        {m.gains.length ? <Gains l={m.gains} /> : null}
        {m.opts.length ? (
          <div className="ph-opts">
            {m.opts.map((o) => <button key={o.id} className="btn" disabled={Boolean(o.why)} onClick={async () => { const d = await act("answer", { id: m.id, opt: o.id }); if (d) (d.bad ? sfx.bad() : sfx.ok()), setSaid(null); else setSaid({ text: "Non è partito.", gains: [], bad: true }); }}>{o.label}{o.why ?? o.note ? <small className={o.why ? "t-red" : ""}>{o.why ?? o.note}</small> : null}</button>)}
          </div>
        ) : null}
        <Says s={said} />
      </div>
    </article>
  );
}

// ------------------------------------------------------------------ il registro
function Register({ v }: P) {
  const b = v.book;
  const stats: [string, string][] = [
    ["Foto scattate", fmtN(b.shots)], ["Appese al davanzale", fmtN(b.posts)], ["Cuori ricevuti", fmtN(b.likes)], ["Cuori messi", fmtN(b.given)], ["Commenti scritti", fmtN(b.says)], ["Persone conosciute così", fmtN(b.met)],
    ["Seguito più largo", fmtN(b.peak)], ["Avvisi dati", fmtN(b.warned)], ["Foto sfruttate", fmtN(b.used)], ["Richieste esaudite", fmtN(b.reqs)], ["Mostre", fmtN(b.shows)], ["Podi", fmtN(b.wins)],
    ["Indagini di fila", fmtN(b.streak)], ["Serie migliore", fmtN(b.top)], ["Messaggi ricevuti", fmtN(b.msgs)], ["Raggiri riconosciuti", fmtN(b.scams)], ["Raggiri riusciti", fmtN(b.fell)], ["Guadagnato", `${fmtN(b.earned)} cr`],
  ];
  const max = Math.max(1, ...b.hours);
  const top = Math.max(1, ...b.fans.map((x) => x[1]));
  const cities = Object.entries(b.cities).sort((x, y) => y[1] - x[1]);
  const films = FILM_IDS.filter((f) => b.films[f]);
  const skies = (Object.keys(WEATHER) as Weather[]).filter((w) => b.skies[w]);
  const parts = Object.keys(PARTS) as Part[];
  return (
    <div className="panel-body list trip-body rf-body">
      <div className="trip-cols">
        <section>
          <span className="label">I numeri</span>
          <dl className="rf-stats">{stats.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
          <span className="spread"><span className="label">Il pubblico, giorno per giorno</span><small className="faint">{fanRank(v.fans)}</small></span>
          <div className="ph-chart" role="img" aria-label={`Il pubblico degli ultimi giorni: oggi ${fmtN(v.fans)}, al massimo ${fmtN(top)}`}>{b.fans.map(([d, n]) => <i key={d} title={fmtN(n)} style={{ height: `${Math.max(3, (n / top) * 100)}%` }} />)}</div>
          <span className="label">A che ora scatti</span>
          <div className="ph-chart hours" role="img" aria-label="Le foto ora per ora">{b.hours.map((n, h) => <i key={h} title={`${String(h).padStart(2, "0")}:00 · ${n}`} className={h < 5 || h > 19 ? "night" : h < 8 || h > 16 ? "gold" : ""} style={{ height: `${n ? Math.max(6, (n / max) * 100) : 2}%` }} />)}</div>
          <span className="spread ph-axis" aria-hidden="true"><small className="faint">00</small><small className="faint">06</small><small className="faint">12</small><small className="faint">18</small><small className="faint">23</small></span>
        </section>
        <div className="trip-side">
          <section>
            <span className="label">Le stelle</span>
            {[5, 4, 3, 2, 1].map((n) => <Bar key={n} label={"★".repeat(n)} v={b.stars[n - 1]!} max={Math.max(...b.stars)} tone="amber" note={fmtN(b.stars[n - 1]!)} />)}
          </section>
          <section>
            <span className="label">La luce</span>
            {parts.map((k) => <Bar key={k} label={PARTS[k]} v={b.parts[k] ?? 0} max={Math.max(1, ...parts.map((x) => b.parts[x] ?? 0))} tone="cyan" note={fmtN(b.parts[k] ?? 0)} />)}
          </section>
          <section>
            <span className="label">Le indagini</span>
            {CASE_IDS.map((k) => { const [ok, ko] = b.cases[k] ?? [0, 0]; return <Bar key={k} label={CASES[k].label} v={ok} max={ok + ko} tone="green" note={ok + ko ? `${ok} su ${ok + ko}` : "—"} />; })}
          </section>
        </div>
      </div>
      <section>
        <span className="spread"><span className="label">Che cosa hai fermato in una foto</span><small className="faint">{`${TAG_IDS.filter((t) => b.tags[t]).length} su ${TAG_IDS.length}`}</small></span>
        <span className="ph-tags">{TAG_IDS.map((t) => <span key={t} className={`chip ${b.tags[t] ? "amber" : "faint"}`}>{TAGS[t]}{b.tags[t] ? <> <span className="faint">{fmtN(b.tags[t]!)}</span></> : null}</span>)}</span>
      </section>
      <section>
        <span className="spread"><span className="label">L'album delle bestie</span><small className="faint">{`${b.pets.length} su ${PETS_ALL}`}</small></span>
        <div className="ph-pets">
          {(Object.keys(SPECIES) as Species[]).flatMap((sp) => SPECIES[sp].coats.map((_, i) => {
            const have = b.pets.includes(`${sp}:${i}`);
            const pic: Pic = { k: "tavolo", city: "Roma", h: 11, day: 1, w: "sereno", t: 1, x: 0, y: 0, z: 1, who: [], set: "divano", main: "bestia", items: [], seed: i * 7 + sp.length, pet: { sp, coat: i, name: "", collar: (i + sp.length) % COLLARS.length }, pose: 0 };
            return <figure key={`${sp}${i}`} className={have ? "" : "none"}>{have ? <Snap pic={pic} label={petName({ sp, coat: i })} /> : <span className="ph-photo ph-blank" aria-hidden="true">?</span>}<figcaption className={have ? "" : "faint"}>{petName({ sp, coat: i })}</figcaption></figure>;
          }))}
        </div>
        <small className="faint">Si riempie mettendo un cuore alle loro foto.</small>
      </section>
      <div className="trip-cols">
        <section>
          <span className="spread"><span className="label">Le città</span><small className="faint">{`${cities.length} su 73`}</small></span>
          {cities.length ? <span className="ph-tags">{cities.map(([c, n]) => <span key={c} className="chip">{c} <span className="faint">{n}</span></span>)}</span> : <p className="dim">Nessuna ancora.</p>}
          <span className="label">Il tempo che faceva</span>
          {skies.length ? <span className="ph-tags">{skies.map((w) => <span key={w} className="chip">{WEATHER[w]} <span className="faint">{b.skies[w]}</span></span>)}</span> : <p className="dim">Nessuna ancora.</p>}
          <span className="label">Le pellicole</span>
          {films.length ? <span className="ph-tags">{films.map((f) => <span key={f} className="chip">{FILMS[f].label} <span className="faint">{b.films[f]}</span></span>)}</span> : <p className="dim">Nessuna ancora.</p>}
        </section>
        <section>
          <span className="label">Quello che la gente lascia in vista</span>
          <dl className="rf-stats">{LEAK_IDS.map((l) => <div key={l}><dt>{LEAKS[l].what}</dt><dd>{b.leaks[l] ?? 0}</dd></div>)}</dl>
          <span className="label">Le ultime cose</span>
          {b.log.length ? <ul className="ph-log">{b.log.map((l, i) => <li key={i} className={l.tone === "ok" ? "t-green" : l.tone === "no" ? "t-red" : "dim"}>{l.text}</li>)}</ul> : <p className="dim">Pagina bianca.</p>}
        </section>
      </div>
    </div>
  );
}
