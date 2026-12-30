import { Suspense, useEffect, useRef } from "react";
import { useNet } from "./hooks.ts";
import { Access } from "./views/Access.tsx";
import { later } from "./later.ts";
import { Safe } from "./views/Safe.tsx";
import { sfx } from "./audio.ts";
import { Badge } from "./badges.tsx";

const Deck = later(() => import("./views/Deck.tsx").then((m) => m.Deck));
Deck.warm(); // si chiede subito: chi ha già le chiavi non passa dall'ingresso

export function App() {
  const snap = useNet();
  const seen = useRef(0);
  useEffect(() => {
    const last = snap.toasts.at(-1);
    if (!last || last.id <= seen.current) return;
    seen.current = last.id;
    const tx = last.text;
    if (/TRACCIATO/.test(tx)) sfx.caught();
    else if (/INTRUSIONE|CONTRO-TRACE/.test(tx)) sfx.siren();
    else if (/^Posta:/.test(tx)) sfx.mail();
    else if (/trasferiti|consegnato|Bounty|Provvigione/i.test(tx)) sfx.cash();
    else if (last.tone === "bad") sfx.bad();
    else if (last.tone === "ok") sfx.ok();
  }, [snap.toasts]);

  // tastiera meccanica: un tic per ogni tasto nei campi di testo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && e.key.length === 1) sfx.key();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {snap.authed && snap.state ? (
        <Safe view="deck" home={() => location.reload()}>
          <Suspense fallback={<p className="page-wait" role="status">Accendo il deck…</p>}>
            <Deck snap={snap} />
          </Suspense>
        </Safe>
      ) : (
        <Access snap={snap} />
      )}
      <div className="toasts" aria-live="polite">
        {snap.toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone} ${t.badge ? "badge" : ""}`}>
            {t.badge ? <Badge id={t.badge} /> : null}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </>
  );
}
