// Le stanze del gateway: la pianta da disporre, le registrazioni da guardare, e l'assalto alle stanze degli altri
// (regole in shared/rooms.ts, disegni in rooms-art.ts).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ALARM_MAX,
  CELLS,
  CLEAR_MAX,
  COLS,
  MODULES,
  MODULE_IDS,
  ROWS,
  RUN_KEYS,
  RUN_PROBES,
  SIGNAL_WORD,
  at,
  autoPlan,
  clearest,
  nextRows,
  planCost,
  residentRun,
  type Plan,
  type RoomModule,
  type RunView,
  type Step,
  type TapeEnd,
} from "../../../shared/rooms.ts";
import type { OpView } from "../../../shared/types.ts";
import { clockShort, fmtCr } from "../../../shared/rules.ts";
import { net } from "../net.ts";
import { sfx } from "../audio.ts";
import { roomPic, type RoomPic } from "../rooms-art.ts";
import type { DeckCtx } from "./Deck.tsx";
import { RAW } from "../i18n.ts";

const send = (cmd: string, p: Record<string, unknown> = {}, quiet = true) =>
  net.do("den", { cmd, ...p }, quiet).then((r) => {
    if (!r.ok && quiet && r.error) net.toast(r.error, "warn");
    return r;
  });

// ---------------------------------------------------------------- la pianta, com'è disegnata
type Tile = { pic: RoomPic; label: string; cls?: string; go?: () => void };
function Board({ rooms, doors, who, alert }: { rooms: Tile[]; doors: Tile[]; who: { row: number; col: number } | null; alert?: boolean }) {
  const tile = (t: Tile, key: string, here: boolean) => {
    const inside = (
      <>
        <img src={roomPic(t.pic)} alt="" draggable={false} />
        {here ? <img className="room-who" src={roomPic(alert ? "thief-red" : "thief")} alt="" draggable={false} /> : null}
      </>
    );
    return t.go ? (
      <button key={key} className={`room ${t.cls ?? ""}`} aria-label={t.label} title={t.label} onClick={t.go}>
        {inside}
      </button>
    ) : (
      <span key={key} className={`room ${t.cls ?? ""}`} role="img" aria-label={t.label} title={t.label}>
        {inside}
      </span>
    );
  };
  const rows: ReactNode[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    const out = who?.col === -1 && who.row === row;
    rows.push(
      <span key={`in${row}`} className="room-in" aria-hidden>
        {out ? <img src={roomPic(alert ? "thief-red" : "thief")} alt="" /> : "›"}
      </span>,
    );
    for (let col = 0; col < COLS; col += 1) rows.push(tile(rooms[at(row, col)]!, `${row}-${col}`, who?.row === row && who.col === col));
    rows.push(tile(doors[row]!, `d${row}`, who?.row === row && who.col === COLS));
  }
  return <div className="rooms">{rows}</div>;
}

function Alarm({ v }: { v: number }) {
  return (
    <div className="room-alarm">
      <span className="label">Allarme</span>
      <div className="meter" role="meter" aria-valuenow={v} aria-valuemin={0} aria-valuemax={ALARM_MAX} aria-label="Allarme">
        <i style={{ width: `${v}%`, background: v > 65 ? "var(--red)" : v > 35 ? "var(--amber)" : "var(--green)" }} />
      </div>
      <b>{v}%</b>
    </div>
  );
}

const nameOf = (m: RoomModule | "empty" | null) => (m && m !== "empty" ? MODULES[m].name : "Stanza vuota");

/** Che cosa è successo in un passo, a parole. */
function tell(s: Step): string {
  if (s.act === "leave") return "Ci ripensa, ed esce.";
  if (s.act === "peek") return s.real ? "Sonda una porta: è quella della cassaforte." : "Sonda una porta: dietro c'è un muro.";
  if (s.act === "door") return s.real ? "Apre la porta giusta: la cassaforte è qui." : "Apre una porta: dietro c'è un muro.";
  if (s.act === "probe") return `Sonda una stanza: ${nameOf(s.found!).toLowerCase()}.`;
  const key = s.key ? " Con la chiave fa metà rumore." : "";
  if (s.found === "sensor") return `Il sensore lo sente passare.${key}`;
  if (s.found === "grate") return `Forza la grata, e si sente dappertutto.${key}`;
  if (s.found === "decoy") return `La grata era di cartone: un'esca.${key}`;
  if (s.found === "mirror") return `Lo specchio lo rimanda indietro.${key}`;
  if (s.found === "camera") return `La telecamera lo riprende.${key}`;
  return `Stanza vuota: passa.${key}`;
}
const END: Record<TapeEnd, { text: string; cls: string }> = {
  caught: { text: "preso", cls: "t-green" },
  fled: { text: "a mani vuote", cls: "t-amber" },
  robbed: { text: "cassaforte aperta", cls: "t-red" },
};

// ---------------------------------------------------------------- la registrazione
type Reel = { plan: Plan; steps: Step[]; end: TapeEnd; title: string };
function Player({ reel, onClose }: { reel: Reel; onClose: () => void }) {
  const [i, setI] = useState(-1); // l'ultimo passo mostrato
  const last = reel.steps.length - 1;
  useEffect(() => {
    if (i >= last) return;
    const t = setTimeout(() => {
      const s = reel.steps[i + 1]!;
      if (s.act === "probe" || s.act === "peek") sfx.key();
      else if (s.found === "sensor" || s.found === "grate" || (s.act === "door" && !s.real)) sfx.bad();
      else sfx.click();
      setI(i + 1);
    }, i < 0 ? 500 : 950);
    return () => clearTimeout(t);
  }, [i, last, reel]);
  const done = reel.steps.slice(0, i + 1);
  let who = { row: 1, col: -1 };
  const lit = new Set<number>();
  const opened = new Set<number>();
  for (const s of done) {
    if (s.act === "go") {
      lit.add(at(s.row, s.col));
      if (!s.back) who = { row: s.row, col: s.col };
    } else if (s.act === "probe") lit.add(at(s.row, s.col));
    else if (s.act === "door") (opened.add(s.row), (who = { row: s.row, col: COLS }));
    else if (s.act === "peek") opened.add(s.row);
  }
  const now = done.at(-1);
  const at100 = (now?.alarm ?? 0) >= ALARM_MAX;
  return (
    <div className="room-play" role="group" aria-label={reel.title}>
      <div className="spread">
        <span className="label">{reel.title}</span>
        <span className="row">
          {i >= last ? (
            <button className="btn small" onClick={() => setI(-1)}>
              Da capo
            </button>
          ) : null}
          <button className="btn small" onClick={onClose}>
            Chiudi
          </button>
        </span>
      </div>
      <Board
        who={who}
        alert={at100}
        rooms={reel.plan.cells.map((m, c) => ({ pic: m ?? "empty", label: nameOf(m), cls: lit.has(c) ? "lit" : "dark" }))}
        doors={[0, 1, 2].map((row) => ({ pic: row === reel.plan.vault ? "vault" : "brick", label: row === reel.plan.vault ? "Cassaforte" : "Porta finta", cls: opened.has(row) ? "lit" : "dark" }))}
      />
      <Alarm v={now?.alarm ?? 0} />
      <p className="room-say" aria-live="polite">
        {i >= last ? <b className={END[reel.end].cls}>{reel.end === "caught" ? "Allarme al massimo: è chiuso dentro." : reel.end === "robbed" ? "È arrivato alla cassaforte." : "Se n'è andato a mani vuote."}</b> : now ? tell(now) : "È all'ingresso."}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- la tua pianta
export function DenPanel({ ctx }: { ctx: DeckCtx }) {
  const den = ctx.state.den;
  const [draft, setDraft] = useState<Plan>(den.plan);
  const [tool, setTool] = useState<RoomModule | null>("sensor");
  const [reel, setReel] = useState<Reel | null>(null);
  const [reelId, setReelId] = useState(0);
  const saved = useRef(den.plan);
  // se la pianta in vigore cambia altrove (Difese nuove, altro dispositivo) e qui non si è toccato niente, la si segue
  const same = (a: Plan, b: Plan) => a.vault === b.vault && a.cells.every((m, i) => m === b.cells[i]);
  useEffect(() => {
    if (same(draft, saved.current)) setDraft(den.plan);
    saved.current = den.plan;
  }, [JSON.stringify(den.plan)]);
  const cost = planCost(draft);
  const clear = useMemo(() => clearest(draft.cells), [draft]);
  const count = (m: RoomModule) => draft.cells.filter((x) => x === m).length;
  const show = (r: Reel) => {
    setReel(r);
    setReelId((n) => n + 1);
  };
  const put = (i: number) => {
    const cells = [...draft.cells];
    if (tool === null || cells[i] === tool) cells[i] = null;
    else {
      cells[i] = tool;
      const next = { cells, vault: draft.vault };
      if (planCost(next) > den.budget) return sfx.bad(), net.toast(`Ti restano ${den.budget - cost} punti: togli qualcosa, o alza le Difese dal Mercato.`, "warn");
      if (cells.filter((x) => x === tool).length > MODULES[tool].max) return sfx.bad(), net.toast(`Al massimo ${MODULES[tool].max} per tipo: ${MODULES[tool].name.toLowerCase()}.`, "warn");
      if (clearest(cells) > CLEAR_MAX) return sfx.bad(), net.toast("Così non passerebbe più nessuno: una via deve restare.", "warn");
    }
    sfx.click();
    setDraft({ ...draft, cells });
  };
  const fresh = den.tapes.filter((t) => !t.seen).length;
  return (
    <section className="panel den" style={{ gridColumn: "1 / -1" }}>
      <div className="panel-head">
        <span className="label t-fac">Le stanze del gateway</span>
        {fresh ? <span className="chip amber">{`${fresh} da guardare`}</span> : <span className="faint">{den.saved ? "le hai disposte tu" : "disposizione di serie"}</span>}
      </div>
      <div className="panel-body list" style={{ gap: 12 }}>
        <p className="dim" style={{ margin: 0, fontSize: 14 }}>
          Chi entra deve attraversarle, da sinistra a destra, per arrivare alla cassaforte. Da fuori sente solo se una stanza tace, ronza o scotta. A te disporle in modo che sbagli.
        </p>
        {reel ? <Player key={reelId} reel={reel} onClose={() => setReel(null)} /> : null}
        {reel ? null : (
          <>
            <div className="room-tools">
              {MODULE_IDS.map((m) => (
                <button key={m} className={`room-tool ${tool === m ? "on" : ""}`} aria-pressed={tool === m} onClick={() => setTool(m)}>
                  <img src={roomPic(m)} alt="" />
                  <span>{MODULES[m].name}</span>
                  <span className="faint">{`${MODULES[m].cost} pt · ${count(m)}/${MODULES[m].max}`}</span>
                </button>
              ))}
              <button className={`room-tool ${tool === null ? "on" : ""}`} aria-pressed={tool === null} onClick={() => setTool(null)}>
                <img src={roomPic("empty")} alt="" />
                <span>Togli</span>
                <span className="faint">svuota</span>
              </button>
            </div>
            <p className="room-say">
              {tool ? (
                <>
                  <b>{MODULES[tool].name}.</b> <span>{MODULES[tool].does}</span> <span className="faint">{`Da fuori: ${SIGNAL_WORD[MODULES[tool].signal]}.`}</span>
                </>
              ) : (
                "Tocca una stanza per liberarla."
              )}
            </p>
            <Board
              who={null}
              rooms={draft.cells.map((m, i) => ({ pic: m ?? "empty", label: `${nameOf(m)}, fila ${Math.floor(i / COLS) + 1}, colonna ${(i % COLS) + 1}`, go: () => put(i) }))}
              doors={[0, 1, 2].map((row) => ({ pic: row === draft.vault ? "vault" : "brick", label: row === draft.vault ? "Cassaforte" : "Sposta qui la cassaforte", go: () => (sfx.click(), setDraft({ ...draft, vault: row })) }))}
            />
            <div className="room-gauges">
              <span>
                <span className="label">Punti</span> <b className={cost === den.budget ? "t-green" : ""}>{`${cost}/${den.budget}`}</b>
              </span>
              <span title="L'allarme di chi sapesse già tutto e facesse la strada migliore">
                <span className="label">Via più pulita</span> <b className={clear > 65 ? "t-green" : clear > 50 ? "t-amber" : "t-red"}>{`allarme ${clear}`}</b> <span className="faint">{`(al massimo ${CLEAR_MAX})`}</span>
              </span>
            </div>
            <div className="row">
              <button className="btn primary" disabled={den.saved && same(draft, den.plan)} onClick={() => void send("save", { plan: draft }, false)}>
                Monta
              </button>
              <button
                className="btn"
                onClick={() => {
                  const { run, steps } = residentRun(draft, 0.35 + Math.random() * 0.4);
                  show({ plan: draft, steps, end: run.state === "caught" ? "caught" : run.state === "won" ? "robbed" : "fled", title: "Collaudo" });
                }}
              >
                Collauda
              </button>
              <button className="btn" onClick={() => (sfx.click(), setDraft(autoPlan(den.budget)))}>
                Disponi a caso
              </button>
              {same(draft, den.plan) ? null : (
                <button className="btn" onClick={() => setDraft(den.plan)}>
                  Annulla
                </button>
              )}
            </div>
          </>
        )}
        <div className="list" style={{ gap: 6 }}>
          <span className="label">Registrazioni</span>
          {den.tapes.map((t) => (
            <div key={t.id} className={`room-tape ${t.seen ? "" : "new"}`}>
              <span>
                <time className="faint">{clockShort(t.at)}</time> <b>{t.who ?? "sconosciuto"}</b> <span className={END[t.end].cls}>{END[t.end].text}</span>
                {t.gain ? <span className="t-green"> +{fmtCr(t.gain)}</span> : t.loss ? <span className="t-red"> −{fmtCr(t.loss)}</span> : null}
              </span>
              <button
                className="btn small"
                onClick={() => {
                  show({ plan: t.plan, steps: t.steps, end: t.end, title: `Registrazione delle ${clockShort(t.at)}` });
                  if (!t.seen) void send("seen", { id: t.id });
                }}
              >
                Guarda
              </button>
            </div>
          ))}
          {!den.tapes.length ? <p className="dim" style={{ margin: 0, fontSize: 14 }}>{den.guarded ? "Ancora nessuno. Prima o poi qualcuno ci prova, anche quando non sei collegato: qui ne trovi la registrazione." : "Finché sei protetto non ci prova nessuno. Intanto puoi disporre le stanze e collaudarle."}</p> : null}
          {den.foes.length ? <p className="faint" style={{ margin: 0, fontSize: 13 }}>{den.foes.map((f) => <span key={f.handle} className="room-foe"><b {...RAW}>{f.handle}</b> {`tentativi ${f.tries}, preso ${f.caught}`}</span>)}</p> : null}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- l'assalto
export function RoomsRun({ op }: { op: OpView }) {
  const r = op.rooms!;
  const [mode, setMode] = useState<"go" | "probe" | "key">("go");
  const [busy, setBusy] = useState(false);
  const admin = op.access === "admin";
  if (!r.run)
    return (
      <>
        <button className="btn primary" disabled={!admin || op.looted} onClick={() => void send("enter", {}, false)}>
          Entra nelle stanze
        </button>
        <span className="faint" style={{ fontSize: 13 }}>
          La cassaforte è in fondo a cinque stanze. Chi abita qui le ha disposte per fermarti: allarme a 100, e sei preso.
        </span>
      </>
    );
  const run: RunView = r.run;
  const live = run.state === "in";
  const next = run.col + 1;
  const reach = live ? nextRows(run) : [];
  const move = async (row: number) => {
    if (busy) return;
    setBusy(true);
    const res = await send(mode === "probe" ? "probe" : "go", { row, key: mode === "key" && next < COLS });
    const s = (res.data as { step?: Step; caught?: boolean } | undefined)?.step;
    if (!res.ok || (s && (s.found === "sensor" || s.found === "grate" || (s.act === "door" && !s.real)))) sfx.bad();
    else if (s?.act === "door" && s.real) sfx.ok();
    else sfx.click();
    if (res.ok && res.note) net.toast(res.note, "ok");
    setMode("go");
    setBusy(false);
  };
  const canGo = (row: number, known: boolean) => reach.includes(row) && !(mode === "probe" && (known || run.probes < 1));
  const l = run.last;
  return (
    <div className="room-play">
      <Alarm v={run.alarm} />
      <Board
        who={{ row: run.row, col: run.state === "won" ? COLS : run.col }}
        alert={run.alarm > 65}
        rooms={Array.from({ length: CELLS }, (_, i) => {
          const row = Math.floor(i / COLS);
          const col = i % COLS;
          const known = run.seen[i];
          const sig = col === next ? run.ahead[row] : undefined;
          const on = col === next && canGo(row, known !== undefined);
          const pic: RoomPic = known ?? (sig ? `shut-${sig}` : "shut-quiet");
          return { pic, label: known ? nameOf(known) : sig ? `Stanza chiusa: ${SIGNAL_WORD[sig]}` : "Stanza lontana", cls: on ? "can" : known ? "lit" : sig ? "" : "far", go: on ? () => void move(row) : undefined };
        })}
        doors={[0, 1, 2].map((row) => {
          const k = run.doors[row];
          const on = live && next >= COLS && k !== false && canGo(row, k !== undefined);
          return { pic: k === undefined ? "door" : k ? "vault" : "brick", label: k === undefined ? "Porta chiusa" : k ? "Cassaforte" : "Porta finta", cls: on ? "can" : next >= COLS ? "" : "far", go: on ? () => void move(row) : undefined };
        })}
      />
      <p className="room-say" aria-live="polite">
        {run.state === "won" ? (
          <b className="t-green">Sei alla cassaforte.</b>
        ) : run.state === "left" ? (
          "Sei tornato indietro. Per riprovare devi ricollegarti."
        ) : l ? (
          saw(l)
        ) : (
          "Scegli da quale fila entrare. Puoi spostarti di una fila per volta."
        )}
      </p>
      {run.ahead.length ? (
        <p className="room-hear">
          {run.ahead.map((sig, row) => (
            <span key={row} className={sig === "hot" ? "t-red" : sig === "hum" ? "t-amber" : "faint"}>
              {`Fila ${row + 1}: ${SIGNAL_WORD[sig]}`}
            </span>
          ))}
        </p>
      ) : null}
      {live ? (
        <div className="row room-modes">
          <button className={`btn ${mode === "go" ? "primary" : ""}`} aria-pressed={mode === "go"} onClick={() => setMode("go")}>
            {next >= COLS ? "Apri" : "Passa"}
          </button>
          <button className={`btn ${mode === "probe" ? "primary" : ""}`} aria-pressed={mode === "probe"} disabled={run.probes < 1} title="Scopri che cosa c'è senza entrare" onClick={() => setMode("probe")}>
            {`Sonda (${run.probes}/${RUN_PROBES})`}
          </button>
          <button className={`btn ${mode === "key" ? "primary" : ""}`} aria-pressed={mode === "key"} disabled={run.keys < 1 || next >= COLS} title="Nella prossima stanza fai metà rumore" onClick={() => setMode("key")}>
            {`Chiave (${run.keys}/${RUN_KEYS})`}
          </button>
          <button className="btn danger" onClick={() => void send("leave")}>
            Torna indietro
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Il passo appena fatto, per chi l'ha fatto. */
function saw(s: Step): string {
  if (s.act === "peek") return s.real ? "Dietro quella porta c'è la cassaforte." : "Dietro quella porta c'è un muro.";
  if (s.act === "door") return "Un muro. La cassaforte è dietro un'altra porta.";
  if (s.act === "probe") return `Lì dentro: ${nameOf(s.found!).toLowerCase()}.`;
  if (s.found === "sensor") return "Un sensore: ti ha sentito.";
  if (s.found === "grate") return "Una grata vera. L'hai forzata, e si è sentito dappertutto.";
  if (s.found === "decoy") return "La grata era di cartone. Tanta paura per niente.";
  if (s.found === "mirror") return "Uno specchio: sei di nuovo al punto di prima.";
  if (s.found === "camera") return "Una telecamera. Adesso chi abita qui sa chi sei.";
  return "Vuota. Avanti.";
}
