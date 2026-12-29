// La chiave dell'handle: cambiarla, e chiudere gli altri dispositivi. Nel Feed, sotto le notizie.
import { useEffect, useState } from "react";
import { net } from "../net.ts";

export function KeyPanel({ handle }: { handle: string }) {
  const [n, setN] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [old, setOld] = useState("");
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => void net.access({ cmd: "view" }).then((r) => setN(r.devices)), []);
  const wrong = again !== "" && again !== pass;
  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await net.access({ cmd: "key", old, pass });
    setBusy(false);
    if (!r.ok) return;
    setOld(""), setPass(""), setAgain(""), setOpen(false), setN(r.devices);
  };
  const others = async () => {
    setBusy(true);
    const r = await net.access({ cmd: "others" });
    setBusy(false);
    if (r.ok) setN(r.devices);
  };
  return (
    <section className="panel">
      <div className="panel-head">
        <span className="label">La tua chiave</span>
        {n !== null ? <span className={`chip ${n > 1 ? "amber" : "green"}`}>{n > 1 ? `${n} accessi aperti` : "aperto solo qui"}</span> : null}
      </div>
      <div className="panel-body list">
        <p className="dim" style={{ margin: 0, fontSize: 13 }}>
          Se hai lasciato il gioco aperto altrove, chiudilo da qui. Se qualcuno può conoscere la tua chiave, cambiala.
        </p>
        {open ? (
          <form className="list" onSubmit={(e) => void change(e)}>
            <input type="text" name="username" autoComplete="username" value={handle} readOnly hidden />
            <label className="list" style={{ gap: 4 }}>
              <span className="label">Chiave di adesso</span>
              <input type="password" autoComplete="current-password" maxLength={200} required value={old} onChange={(e) => setOld(e.target.value)} />
            </label>
            <label className="list" style={{ gap: 4 }}>
              <span className="label">Chiave nuova</span>
              <input type="password" autoComplete="new-password" minLength={6} maxLength={200} required value={pass} onChange={(e) => setPass(e.target.value)} />
            </label>
            <label className="list" style={{ gap: 4 }}>
              <span className="label">Ripeti la chiave nuova</span>
              <input type="password" autoComplete="new-password" maxLength={200} required value={again} onChange={(e) => setAgain(e.target.value)} />
            </label>
            {wrong ? <p className="t-amber" style={{ margin: 0, fontSize: 13 }}>Le due chiavi nuove non sono uguali.</p> : null}
            <div className="row">
              <button className="btn primary" disabled={busy || !old || pass.length < 6 || again !== pass}>
                {busy ? "Un momento…" : "Cambia la chiave"}
              </button>
              <button type="button" className="btn small" disabled={busy} onClick={() => (setOpen(false), setOld(""), setPass(""), setAgain(""))}>
                Annulla
              </button>
            </div>
          </form>
        ) : (
          <div className="row">
            <button className="btn" onClick={() => setOpen(true)}>
              Cambia la chiave
            </button>
            {n !== null && n > 1 ? (
              <button className="btn small" disabled={busy} onClick={() => void others()}>
                Chiudi gli altri dispositivi
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
