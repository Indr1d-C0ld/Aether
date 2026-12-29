import { useEffect, useState } from "react";
import { clockShort } from "../../../shared/rules.ts";
import { net } from "../net.ts";
import type { DeckCtx } from "./Deck.tsx";
import { DevLog } from "./DevLog.tsx";
import { PushPanel } from "./Away.tsx";
import { KeyPanel } from "./Key.tsx";
import { MoodPanel } from "./Hush.tsx";
import { pushHere, pushSupported } from "../push.ts";

const LATER = "aether.push.later";
const later = () => {
  try {
    return localStorage.getItem(LATER) === "1";
  } catch {
    return false;
  }
};
/** Finché le notifiche sono spente il loro riquadro sta in cima. Il posto si decide aprendo la scheda: non salta mentre lo si usa. */
function usePushOnTop() {
  const [top, setTop] = useState(() => pushSupported() && !later() && Notification.permission !== "granted");
  useEffect(() => {
    if (!top && pushSupported() && !later()) void pushHere().then((s) => !s && setTop(true));
  }, []);
  const putOff = () => {
    try {
      localStorage.setItem(LATER, "1");
    } catch {
      /* senza memoria tornerà in cima alla prossima visita */
    }
    setTop(false);
  };
  return { top, putOff };
}

export function Feed({ ctx }: { ctx: DeckCtx }) {
  const { state } = ctx;
  const { top, putOff } = usePushOnTop();
  return (
    <div className="list" style={{ gap: 14 }}>
      <div className="view-title">
        <h2>Feed del Reticolo</h2>
        <span className="dim">Quello che si sa in giro.</span>
      </div>
      {state.intrusions.length ? (
        <div className="panel">
          <div className="panel-head">
            <span className="label t-red">Intrusioni sul nodo che presidi</span>
          </div>
          <div className="panel-body list">
            {state.intrusions.map((i) => (
              <div key={i.opId} className="spread">
                <span>
                  {i.own ? "Il tuo gateway" : state.nodes.find((n) => n.id === i.nodeId)?.org} · dalle {clockShort(i.since)}
                </span>
                <button className="btn danger small" disabled={i.boosted} onClick={() => void net.do("counter", { opId: i.opId })}>
                  {i.boosted ? "contro-trace attivo" : "Contro-trace"}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {top ? <PushPanel onLater={putOff} /> : null}
      <div className="panel">
        <div className="panel-body list" style={{ gap: 4 }}>
          {state.feed.map((f) => (
            <div key={f.id} className="row" style={{ gap: 10, fontSize: 14 }}>
              <time className="faint">{clockShort(f.at)}</time>
              <span className={f.tone === "red" ? "t-mag" : f.tone === "blue" ? "t-cyan" : "dim"}>■</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>
      {top ? null : <PushPanel />}
      <KeyPanel handle={state.me.handle} />
      <MoodPanel />
      <DevLog first={0} />
    </div>
  );
}
