// «Mentre non c'eri»: il riassunto al rientro, e il pannello delle notifiche (scheda Feed).
import { useEffect, useState } from "react";
import type { AwayItem, PushPrefs, PushView } from "../../../shared/away.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { net } from "../net.ts";
import { deniedText, pushHere, pushOff, pushOn, pushSupported } from "../push.ts";
import { focusMail } from "./Mail.tsx";
import type { DeckCtx } from "./Deck.tsx";

const spell = (ms: number) => {
  const h = Math.round(ms / 3600_000);
  if (h < 2) return "un'ora";
  if (h < 48) return `${h} ore`;
  return `${Math.round(h / 24)} giorni`;
};
const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);

export function AwayCard({ ctx }: { ctx: DeckCtx }) {
  const r = ctx.state.me.away;
  if (!r) return null;
  const seen = () => void net.do("away", { cmd: "seen" }, true);
  const group = (kind: AwayItem["kind"]) => r.items.filter((x) => x.kind === kind);
  const danger = group("danger");
  const open = (x: AwayItem) => {
    focusMail(x.mail);
    ctx.go("mail");
  };
  const list = (title: string, items: AwayItem[], cls: string) =>
    items.length ? (
      <div>
        <span className={`label ${cls}`}>{title}</span>
        {items.map((x) => (
          <button key={x.mail} className="away-item" onClick={() => open(x)} disabled={!ctx.state.mail.some((m) => m.id === x.mail)}>
            <span className="faint">{x.from}</span>
            <span>{x.subject}</span>
          </button>
        ))}
      </div>
    ) : null;
  const d = r.delta;
  const heat = d ? Math.round(d.heat) : 0;
  return (
    <section className={`panel away ${danger.length || r.turf.lost.length ? "hot" : ""}`} aria-label="Mentre non c'eri">
      <div className="panel-head">
        <span className="label t-fac">Mentre non c'eri</span>
        <span className="faint">{spell(r.to - r.from)}</span>
      </div>
      <div className="panel-body list">
        {d && (d.credits || heat) ? (
          <div className="row">
            {d.credits ? <span className={`chip ${d.credits > 0 ? "green" : "red"}`}>{`${d.credits > 0 ? "+" : "−"}${fmtCr(Math.abs(d.credits))}`}</span> : null}
            {heat ? <span className={`chip ${heat > 0 ? "red" : "green"}`}>{`calore ${signed(heat)}`}</span> : null}
          </div>
        ) : null}
        {r.turf.lost.length ? <div className="t-red">{`La tua crew ha perso: ${r.turf.lost.join(", ")}`}</div> : null}
        {r.turf.won.length ? <div className="t-green">{`La tua crew ora tiene: ${r.turf.won.join(", ")}`}</div> : null}
        <div className="away-cols">
          {list("Da vedere subito", danger, "t-red")}
          {list("Persone", group("people"), "")}
          {list("Conti", group("money"), "")}
          {r.news.length ? (
            <div>
              <span className="label">Nel mondo</span>
              {r.news.map((n) => (
                <p key={`${n.at}${n.text}`} className={n.you ? "t-amber" : "dim"}>
                  {n.text}
                </p>
              ))}
            </div>
          ) : null}
        </div>
        <div className="row">
          <button className="btn primary" onClick={seen}>
            Ho visto
          </button>
          {r.more ? (
            <button className="btn" onClick={() => ctx.go("mail")}>
              {`Altre ${r.more} in Posta`}
            </button>
          ) : null}
          <PushOffer />
        </div>
      </div>
    </section>
  );
}

const FAIL = "Non è riuscito: riprova, o prova con un altro browser.";

/** Nel riassunto, a chi non le ha: è il momento in cui se ne capisce l'utilità. */
function PushOffer() {
  const [st, setSt] = useState<"?" | "off" | "wait" | "on" | "denied" | "refused" | "fail">("?");
  useEffect(() => {
    if (pushSupported()) void pushHere().then((s) => setSt(s ? "on" : Notification.permission === "denied" ? "denied" : "off"));
  }, []);
  if (st === "?" || st === "on" || st === "denied") return null;
  // negato proprio adesso: sparire in silenzio sembrerebbe un guasto
  if (st === "refused") return <p className="t-amber" style={{ margin: 0, fontSize: 13 }}>{deniedText()}</p>;
  return (
    <button className="btn" disabled={st === "wait"} onClick={() => (setSt("wait"), void pushOn().then(({ r }) => setSt(r === "ok" ? "on" : r === "denied" ? "refused" : r)))}>
      {st === "wait" ? "Un momento…" : st === "fail" ? "Riprova ad attivare le notifiche" : "La prossima volta avvisami"}
    </button>
  );
}

const TOPICS: { id: keyof PushPrefs; label: string; hint: string }[] = [
  { id: "danger", label: "Guai", hint: "qualcuno nel tuo gateway, la Guardia, una talpa bruciata" },
  { id: "people", label: "Persone", hint: "sfide, crew, abitanti che ti scrivono" },
  { id: "money", label: "Conti", hint: "vendite, bonifici, taglie" },
];

/** `onLater`: il riquadro è in cima al Feed perché le notifiche sono spente, e lo si può rimandare in fondo. */
export function PushPanel({ onLater }: { onLater?: () => void }) {
  const [view, setView] = useState<PushView | null>(null);
  const [here, setHere] = useState(false);
  const [msg, setMsg] = useState("");
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setView(((await net.do("push", { cmd: "view" }, true)).data as PushView | undefined) ?? null);
    setHere(Boolean(await pushHere()));
  };
  useEffect(() => void load(), []);
  const flip = async () => {
    setBusy(true);
    setMsg("");
    setWhy("");
    if (here) await pushOff();
    else {
      const { r, why: w } = await pushOn();
      setMsg(r === "denied" ? deniedText() : r === "fail" ? FAIL : "");
      setWhy(r === "ok" ? "" : (w ?? ""));
    }
    await load();
    setBusy(false);
  };
  return (
    <section className="panel">
      <div className="panel-head">
        <span className="label">Notifiche</span>
        <span className={`chip ${here ? "green" : ""}`}>{here ? "attive qui" : "spente qui"}</span>
      </div>
      <div className="panel-body list">
        <p className="dim" style={{ margin: 0, fontSize: 13 }}>
          Quando non sei collegato, il telefono ti avvisa se succede qualcosa che ti riguarda. Poche al giorno, mai di notte, e senza dettagli sulla schermata di blocco.
        </p>
        {pushSupported() ? (
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => void flip()}>
              {busy ? "Un momento…" : here ? "Spegni su questo dispositivo" : "Attiva su questo dispositivo"}
            </button>
            {here ? (
              <button className="btn small" onClick={() => void net.do("push", { cmd: "test" })}>
                Manda una prova
              </button>
            ) : onLater ? (
              <button className="btn small" onClick={onLater}>
                Non ora
              </button>
            ) : null}
          </div>
        ) : (
          <p className="faint" style={{ margin: 0, fontSize: 13 }}>Questo browser non le sa ricevere. Su iPhone bisogna prima aggiungere il gioco alla schermata Home.</p>
        )}
        {msg ? <p className="t-amber" style={{ margin: 0, fontSize: 13 }}>{msg}</p> : null}
        {why ? <p className="faint" data-i18n-skip style={{ margin: 0, fontSize: 12, wordBreak: "break-word" }}>[{why}]</p> : null}
        {view?.devices ? (
          <div className="list" style={{ gap: 4 }}>
            {TOPICS.map((x) => (
              <label key={x.id} style={{ fontSize: 13 }}>
                <input type="checkbox" checked={view.prefs[x.id]} onChange={(e) => void net.do("push", { cmd: "prefs", [x.id]: e.target.checked }, true).then((r) => r.data && setView(r.data as PushView))} /> <b>{x.label}</b>{" "}
                <span className="faint">{x.hint}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
