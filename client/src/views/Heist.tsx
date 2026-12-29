// I colpi in squadra: il ritrovo in Bacheca, il colpo dal vivo e il conto alla fine (regole in shared/heist.ts).
import { useState } from "react";
import { HEIST_REST_PAY, HEIST_ROUND_S, HEIST_TIERS, HEIST_WORDS, LOCK_WORD, ROLES, type HeistPathView, type HeistRole, type HeistRoomView, type HeistSeat } from "../../../shared/heist.ts";
import { fmtCr } from "../../../shared/rules.ts";
import { t as tr, RAW } from "../i18n.ts";
import { net } from "../net.ts";
import { sfx } from "../audio.ts";
import type { DeckCtx } from "./Deck.tsx";

const send = (cmd: string, p: Record<string, unknown> = {}, quiet = true) => {
  sfx.click();
  return net.do("heist", { cmd, ...p }, quiet).then((r) => {
    if (!r.ok && quiet && r.error) net.toast(r.error, "warn");
    return r;
  });
};
const seated = (s: HeistRoomView["seats"][number]): s is HeistSeat => s.who !== null;

// ---------------------------------------------------------------- in Bacheca
export function HeistPanel({ ctx }: { ctx: DeckCtx }) {
  const me = ctx.state.me;
  const { room, open, restUntil } = ctx.state.heist;
  const w = HEIST_WORDS[me.faction];
  const [role, setRole] = useState<HeistRole>("scasso");
  const [who, setWho] = useState("");
  const mins = (t: number) => Math.max(1, Math.ceil((t - ctx.serverNow) / 60_000));
  // prima il lavoro di prova: una cosa alla volta
  if (me.guide?.stage === "job") return null;
  return (
    <section className="panel heist-panel">
      <div className="panel-head">
        <span className="label t-fac">{w.title}</span>
        {restUntil ? <span className="chip amber">{`paga piena fra ${mins(restUntil)} min`}</span> : null}
      </div>
      <div className="panel-body list">
        {room?.phase === "lobby" ? (
          <>
            <div className="spread">
              <b className="px" style={{ fontSize: 24 }}>{room.org}</b>
              <span className="chip">{HEIST_TIERS[room.tier]!.name}</span>
            </div>
            <div className="heist-seats">
              {room.seats.map((s) => (
                <button key={s.role} className={`heist-seat ${s.role === room.mine ? "mine" : ""}`} disabled={seated(s)} onClick={() => void send("join", { id: room.id, role: s.role })}>
                  <span className="label">{w.roles[s.role]}</span>
                  <b>{s.who ?? "libero"}</b>
                  <span className="faint">{w.does[s.role]}</span>
                </button>
              ))}
            </div>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                void send("invite", { handle: who }, false).then((r) => r.ok && setWho(""));
              }}
            >
              <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="chiama un handle" style={{ flex: 1, minWidth: 140 }} />
              <button className="btn" disabled={!who.trim()}>
                Chiama
              </button>
            </form>
            <div className="row">
              {room.iHost ? (
                <button className="btn primary" onClick={() => void send("start")}>
                  {room.seats.every(seated) ? "Si va" : "Si va, con gli abitanti"}
                </button>
              ) : (
                <span className="dim">{`Aspetti che ${room.host} dia il via.`}</span>
              )}
              <button className="btn" onClick={() => void send("leave")}>
                Lascia stare
              </button>
              <span className="faint" style={{ fontSize: 12 }}>{`il ritrovo resta aperto ${mins(room.until)} min`}</span>
            </div>
          </>
        ) : (
          <>
            <p className="dim" style={{ margin: 0, fontSize: 14 }}>{w.intro}</p>
            {open.map((o) => (
              <div key={o.id} className="spread heist-open">
                <span>
                  <b>{o.host}</b> · {o.org} · {HEIST_TIERS[o.tier]!.name}
                </span>
                <span className="row">
                  {o.free.map((r) => (
                    <button key={r} className="btn small primary" disabled={me.xp < HEIST_TIERS[o.tier]!.minXp} onClick={() => void send("join", { id: o.id, role: r })}>
                      {w.roles[r]}
                    </button>
                  ))}
                </span>
              </div>
            ))}
            <div className="row">
              <span className="faint" style={{ fontSize: 13 }}>Il tuo posto:</span>
              {ROLES.map((r) => (
                <button key={r} className={`btn small ${role === r ? "primary" : ""}`} aria-pressed={role === r} title={w.does[r]} onClick={() => setRole(r)}>
                  {w.roles[r]}
                </button>
              ))}
            </div>
            <span className="faint" style={{ fontSize: 13 }}>{w.does[role]}</span>
            <div className="row">
              {HEIST_TIERS.map((t, i) => (
                <button key={t.name} className="btn" disabled={me.xp < t.minXp} onClick={() => void send("open", { tier: i, role })}>
                  {me.xp < t.minXp ? `${t.name} · da ${t.minXp} XP` : t.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- dal vivo
/** Quello che vede il tuo posto, a parole e a colore. */
function mySight(p: HeistPathView, w: (typeof HEIST_WORDS)["red" | "blue"]) {
  if (p.guard !== undefined) return { text: w.guard[p.guard], cls: ["t-green", "t-amber", "t-red"][p.guard]! };
  if (p.lock !== undefined) return { text: `serratura ${LOCK_WORD[p.lock - 1]}`, cls: ["t-green", "t-amber", "t-red"][p.lock - 1]! };
  return { text: w.loot[p.loot! - 1]!, cls: ["t-red", "t-amber", "t-green"][p.loot! - 1]! };
}

export function HeistLive({ ctx }: { ctx: DeckCtx }) {
  const r = ctx.state.heist.room!;
  const w = HEIST_WORDS[ctx.state.me.faction];
  const [special, setSpecial] = useState<{ round: number; on: boolean }>({ round: -1, on: false });
  const seats = r.seats.filter(seated);
  const me = seats.find((s) => s.me)!;
  if (r.phase === "end") return <HeistEnd r={r} haul={w.haul} />;
  const left = Math.max(0, (r.until - ctx.serverNow) / 1000);
  const open = r.state.progress >= r.goal;
  const on = special.on && special.round === r.state.round;
  const here = seats.filter((s) => !s.npc && !s.auto);
  const l = r.last;
  return (
    <section className="heist" aria-label={w.title}>
      <div className="spread heist-head">
        <div>
          <span className="label t-fac">{`${HEIST_TIERS[r.tier]!.name} · giro ${r.state.round + 1}`}</span>
          <h2 style={{ margin: 0 }}>{r.org}</h2>
        </div>
        <button className="btn small danger" onClick={() => confirmLeave() && void send("leave")}>
          Molla tutto
        </button>
      </div>
      <div className="heist-bars">
        <div>
          <span className="label">Allarme</span>
          <div className="meter" role="meter" aria-valuenow={r.state.alarm} aria-valuemin={0} aria-valuemax={100} aria-label="Allarme">
            <i style={{ width: `${r.state.alarm}%`, background: r.state.alarm > 65 ? "var(--red)" : r.state.alarm > 35 ? "var(--amber)" : "var(--green)" }} />
          </div>
          <b>{r.state.alarm}%</b>
        </div>
        <div>
          <span className="label">Uscita</span>
          <div className="meter" role="meter" aria-valuenow={r.state.progress} aria-valuemin={0} aria-valuemax={r.goal} aria-label="Uscita">
            <i style={{ width: `${(r.state.progress / r.goal) * 100}%`, background: "var(--faction)" }} />
          </div>
          <b>{open ? "aperta" : `${r.state.progress}/${r.goal}`}</b>
        </div>
        <div>
          <span className="label">{w.haul}</span>
          <b className="t-amber" style={{ fontSize: 20 }}>{r.state.loot}</b>
        </div>
      </div>
      <p className="heist-last" aria-live="polite">
        {!l ? (
          <>
            <b className="t-fac">{w.roles[me.role]}.</b> <span>{w.does[me.role]}</span>
          </>
        ) : l.name === null ? `Nessuno ha aperto una via. Allarme +${l.alarm}.` : `${l.name}, ${w.guard[l.guard]}: ${l.together} su 3 insieme. Varchi +${l.gain}, ${w.haul} +${l.loot}, allarme +${l.alarm}.`}
      </p>
      <div className="heist-clock">
        <i style={{ width: `${Math.min(100, (left / HEIST_ROUND_S) * 100)}%` }} />
      </div>
      <div className="heist-paths">
        {r.paths.map((p, i) => {
          const sight = mySight(p, w);
          const chosen = me.pick.path === i;
          return (
            <div key={p.name} className={`heist-path ${chosen ? "on" : ""}`}>
              <div className="px" style={{ fontSize: 24 }}>{p.name}</div>
              <div className={`heist-sight ${sight.cls}`}>{sight.text}</div>
              <div className="heist-votes">
                {seats.map((s) => {
                  const v = s.votes?.[i];
                  return (
                    <span key={s.role} className={v === 1 ? "t-green" : v === -1 ? "t-red" : "faint"}>
                      {v === 1 ? "▲" : v === -1 ? "▼" : v === 0 ? "•" : "?"} {w.roles[s.role]}
                      {s.pick.path === i ? <b className="t-fac"> ◉</b> : null}
                    </span>
                  );
                })}
              </div>
              <div className="row">
                <button className={`btn small ${me.votes?.[i] === 1 ? "primary" : ""}`} onClick={() => void send("vote", { path: i, v: me.votes?.[i] === 1 ? 0 : 1 })}>
                  ▲ Buona
                </button>
                <button className={`btn small ${me.votes?.[i] === -1 ? "primary" : ""}`} onClick={() => void send("vote", { path: i, v: me.votes?.[i] === -1 ? 0 : -1 })}>
                  ▼ Pessima
                </button>
              </div>
              <button className={`btn heist-go ${chosen ? "primary" : ""}`} aria-pressed={chosen} onClick={() => void send("pick", { path: i, special: on })}>
                {chosen ? "Sei qui" : "Vai qui"}
              </button>
            </div>
          );
        })}
      </div>
      <div className={`row heist-acts ${open ? "open" : ""}`}>
        <button
          className={`btn ${on ? "primary" : ""}`}
          aria-pressed={on}
          disabled={me.left < 1}
          onClick={() => {
            setSpecial({ round: r.state.round, on: !on });
            if (me.pick.path !== null) void send("pick", { path: me.pick.path, special: !on });
          }}
        >
          {`${w.special[me.role]} (${me.left})`}
        </button>
        <span className="faint" style={{ fontSize: 13 }}>{w.specialHint[me.role]}</span>
        {open ? (
          <button className="btn primary heist-exit" onClick={() => void send("exit", { v: !me.exit })}>
            {me.exit ? `Aspettiamo gli altri (${here.filter((s) => s.exit).length}/${here.length})` : "Usciamo adesso"}
          </button>
        ) : null}
      </div>
      <div className="heist-crew faint">
        {seats.map((s) => (
          <span key={s.role}>
            {w.roles[s.role]}: <b className={s.me ? "t-fac" : ""} {...RAW}>{s.who}</b>
            {s.npc ? " · abitante" : s.auto ? " · distratto" : ""}
          </span>
        ))}
      </div>
    </section>
  );
}
const confirmLeave = () => window.confirm(tr("Lasci la squadra? Un abitante prende il tuo posto e non prendi niente."));

function HeistEnd({ r, haul }: { r: HeistRoomView; haul: string }) {
  const x = r.result;
  return (
    <section className={`panel heist-end ${x?.won ? "won" : "lost"}`}>
      <div className="panel-body list" style={{ textAlign: "center", justifyItems: "center" }}>
        <h2 className={x?.won ? "t-green" : "t-red"} style={{ margin: 0 }}>{x?.won ? "Ce l'avete fatta" : "È andata male"}</h2>
        <p style={{ margin: 0 }}>{r.org}</p>
        <p className="dim" style={{ margin: 0 }}>{x?.why}</p>
        <p className="faint" style={{ margin: 0 }}>{`${r.state.round} giri · allarme ${r.state.alarm}% · ${haul} ${r.state.loot}`}</p>
        {x?.won ? (
          <b className="px t-amber" style={{ fontSize: 30 }}>
            {`${fmtCr(x.pay)} · ${x.xp} XP`}
          </b>
        ) : null}
        {x?.rest ? <p className="faint" style={{ margin: 0, fontSize: 13 }}>{`Due colpi troppo vicini: paga al ${Math.round(HEIST_REST_PAY * 100)}%.`}</p> : null}
        <button className="btn primary" onClick={() => void send("leave")}>
          Torna in Bacheca
        </button>
      </div>
    </section>
  );
}
