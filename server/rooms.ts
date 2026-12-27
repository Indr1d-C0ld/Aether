// Le stanze del gateway (regole in shared/rooms.ts): la pianta di ogni giocatore, i rivali che ci provano mentre lui fa altro
// o non c'è, le registrazioni, e gli assalti ai gateway degli altri. Un furto riuscito passa dalla strada di sempre
// (registerIncident): righe nei log, avviso e contratto di rivalsa; qui le prove restano leggibili per un giorno.
import type { AgentDoc, Game } from "./game.ts";
import { GATEWAY_PROTECTION_XP, fmtCr } from "../shared/rules.ts";
import {
  ALARM_MAX,
  CATCH_PAY,
  CATCH_XP,
  COLS,
  LEARN,
  NPC_LOOT,
  TAPES_KEPT,
  TRY_ABSENT,
  TRY_H,
  at,
  autoPlan,
  newRun,
  parsePlan,
  planBudget,
  planCost,
  planEmpty,
  residentRun,
  seeded,
  signalOf,
  step,
  type DenView,
  type Foe,
  type Plan,
  type Run,
  type Step,
  type Tape,
  type TapeEnd,
} from "../shared/rooms.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Den = { plan: Plan | null; tapes: Tape[]; nextAt: number; foes: Foe[]; absent: { since: number; n: number } };
type State = { dens: Record<string, Den>; seq: number };
type Op = NonNullable<ReturnType<Game["ops"]["get"]>>;

const H = 3600_000;
const DAY = 24 * H;
const now = () => Date.now();
const FAST = process.env.AETHER_FAST === "1";
const between = (a: number, b: number) => a + Math.random() * (b - a);

export function installRooms(game: Game) {
  const state: State = game.store.get<State>("den", "state") ?? { dens: {}, seq: 0 };
  let dirty = false;
  const den = (a: AgentDoc) => (state.dens[a.id] ??= { plan: null, tapes: [], nextAt: 0, foes: [], absent: { since: 0, n: 0 } });
  const changed = (a: AgentDoc) => {
    dirty = true;
    game.dirty.add(a.id);
  };

  const stock = new Map<string, { budget: number; plan: Plan }>();
  /** La pianta in vigore: quella del giocatore, o una di serie. Se le Difese scendono, gli ultimi moduli si spengono. */
  function planOf(a: AgentDoc): Plan {
    const budget = planBudget(a.hw.shield);
    if (a.npc) return autoPlan(budget, seeded(`${a.id}:${Math.floor(now() / (7 * DAY))}`));
    const p = state.dens[a.id]?.plan;
    if (!p) {
      // quella di serie dipende solo da chi è e da quanto può spendere: si calcola una volta, non a ogni aggiornamento
      let k = stock.get(a.id);
      if (k?.budget !== budget) stock.set(a.id, (k = { budget, plan: autoPlan(budget, seeded(a.id)) }));
      return structuredClone(k.plan);
    }
    const cells = [...p.cells];
    for (let i = cells.length - 1; i >= 0 && planCost({ cells, vault: p.vault }) > budget; i -= 1) cells[i] = null;
    return { cells, vault: p.vault };
  }
  const guarded = (a: AgentDoc) => a.xp >= GATEWAY_PROTECTION_XP;

  function record(a: AgentDoc, t: Omit<Tape, "id" | "at" | "seen">) {
    if (a.npc) return;
    const d = den(a);
    d.tapes = [{ id: `t${++state.seq}`, at: now(), seen: false, ...t }, ...d.tapes].slice(0, TAPES_KEPT);
    changed(a);
  }

  // ---------------------------------------------------------------- un rivale ci prova
  function attempt(a: AgentDoc, only?: string): Tape | null {
    const d = den(a);
    const reds = [...game.agents.values()].filter((x) => x.npc && x.faction === "red" && x.jailUntil <= now() && (!only || x.handle === only));
    if (!reds.length) return null;
    // chi ti conosce torna più volentieri
    const weight = (x: AgentDoc) => 1 + Math.min(3, d.foes.find((f) => f.handle === x.handle)?.tries ?? 0) * 0.5;
    let r = Math.random() * reds.reduce((s, x) => s + weight(x), 0);
    const who = reds.find((x) => (r -= weight(x)) <= 0) ?? reds[0]!;
    let foe = d.foes.find((f) => f.handle === who.handle);
    if (!foe) d.foes.push((foe = { handle: who.handle, tries: 0, caught: 0, robbed: 0 }));
    const guard = game.robGuard?.(a) ?? null;
    const skill = Math.max(0.05, Math.min(0.75, who.skill + Math.min(LEARN.max, foe.caught * LEARN.each)) - (guard?.slow ?? 0));
    const plan = planOf(a);
    const { run, steps } = residentRun(plan, skill);
    foe.tries += 1;
    const gw = game.nodes.get(game.gatewayId(a))!;
    const opId = `op_den${++state.seq}${now().toString(36)}`;
    // la strada: gli stessi log di ogni intrusione
    // solo relay che la vittima ha sulla mappa: la rivalsa si deve poter risalire
    const relays = [...game.nodes.values()].filter((n) => n.kind === "relay" && !n.hidden && a.knownNodes.includes(n.id)).sort(() => Math.random() - 0.5).slice(0, 2);
    let prev = who.gatewayIp;
    const line = (n: typeof gw, text: string) => game.log(n, text, { opId, actorId: who.id, fromIp: prev });
    relays.forEach((n, i) => {
      line(n, `ROUTE {FROM} -> ${relays[i + 1]?.ip ?? gw.ip}`);
      prev = n.ip;
    });
    line(gw, "CONNECT from {FROM}");
    const online = game.online.has(a.id);
    const known = run.marked || run.state === "caught" || Boolean(guard?.sees);
    if (guard && known) game.robSaw?.(a, who.handle, run.state === "caught");
    let end: TapeEnd = "fled";
    let loss = 0;
    let gain = 0;
    if (run.state === "caught") {
      end = "caught";
      foe.caught += 1;
      gain = CATCH_PAY + Math.round(skill * 20) * 10;
      a.credits += gain;
      a.xp += CATCH_XP;
      a.stats.defense += 1;
      who.credits = Math.max(0, who.credits - gain);
      who.stats.caught += 1;
      line(gw, "WARN intruder locked in src={FROM}");
      game.bump(a, "den:caught");
      game.mail(a, "GATEWAY", `Preso: ${who.handle}`, `${who.handle} è rimasto chiuso nelle stanze del tuo gateway. La Guardia del Reticolo ti riconosce ${fmtCr(gain)}, e il suo indirizzo è nella tua rubrica: ${who.gatewayIp}.\n\nLa registrazione è nella scheda Gateway. Tornerà, e la prossima volta sarà più attento.`);
      game.feed(`${a.handle} chiude ${who.handle} nelle stanze del suo gateway.`, a.faction);
    } else if (run.state === "won") {
      end = "robbed";
      foe.robbed += 1;
      loss = Math.min(NPC_LOOT.max, Math.round(a.credits * NPC_LOOT.share));
      a.credits -= loss;
      who.credits += loss;
      line(gw, "LOGIN admin from {FROM}");
      if (loss) line(gw, `BANK transfer ${loss} CR to {FROM}`);
      game.registerIncident({ id: opId, agentId: who.id, nodeId: gw.id, touched: true, stolen: loss });
      // chi torna fra qualche ora deve poterlo ancora inseguire
      const inc = game.incidents.get(opId);
      if (inc) inc.sweepAt = now() + DAY + H;
      for (const m of game.missions.values()) if (m.incident?.opId === opId && m.ownerId === a.id) (m.expiresAt = now() + DAY), game.touch("mission", m.id);
      for (const n of [...relays, gw]) for (const l of n.logs) if (l.opId === opId) l.keep = now() + DAY + H;
    }
    if (known) {
      game.learn(a, who.gatewayIp, who.handle, end === "caught" ? "preso nelle stanze del tuo gateway" : run.marked ? "ripreso dalla tua telecamera" : "visto dal tuo robot");
      if (end !== "caught") game.mail(a, "GATEWAY", run.marked ? `La telecamera ha ripreso ${who.handle}` : `Il robot ha visto ${who.handle}`, `${end === "robbed" ? "È arrivato alla cassaforte, ma ora sai chi è" : "Se n'è andato a mani vuote, ma ora sai chi è"}: ${who.handle}, gateway ${who.gatewayIp}. L'indirizzo è nella tua rubrica${end === "robbed" ? ", e vale per consegnare la rivalsa" : ""}.`);
    }
    record(a, { plan, steps, end, who: known ? who.handle : null, loss, gain });
    if (online) game.out.toast(a.id, end === "caught" ? `${who.handle} è rimasto chiuso nelle tue stanze: +${fmtCr(gain)}` : end === "robbed" ? "Qualcuno è arrivato alla tua cassaforte. La registrazione è nella scheda Gateway." : "Qualcuno ha provato le tue stanze e se n'è andato a mani vuote.", end === "robbed" ? "bad" : "ok");
    for (const n of [...relays, gw]) game.touch("node", n.id);
    game.touch("agent", a.id);
    game.touch("agent", who.id);
    changed(a);
    return d.tapes[0]!;
  }

  function pulse() {
    if (FAST || !game.on("npcActive")) return;
    for (const a of game.agents.values()) {
      if (a.npc || a.staff || a.awaiting || !guarded(a) || a.jailUntil > now() || game.banned(a)) continue;
      const d = den(a);
      if (!d.nextAt) {
        d.nextAt = now() + between(TRY_H.first, TRY_H.first * 2) * H;
        dirty = true;
      }
      if (d.nextAt > now()) continue;
      const online = game.online.has(a.id);
      const seen = a.lastSeen ?? 0;
      if (online || d.absent.since !== seen) d.absent = { since: seen, n: 0 };
      // chi non gioca da un po' non trova il conto prosciugato
      if (!online && d.absent.n >= TRY_ABSENT) {
        d.nextAt = now() + H;
        continue;
      }
      // mentre qualcuno è già dentro si aspetta il giro dopo
      if ([...game.ops.values()].some((o) => o.chain.at(-1) === game.gatewayId(a))) continue;
      d.absent.n += 1;
      const t = attempt(a);
      d.nextAt = now() + (t?.end === "robbed" ? TRY_H.afterLoss + between(0, 4) : between(TRY_H.min, TRY_H.max)) * H;
      dirty = true;
    }
  }
  game.onPulse.push(pulse);

  // ---------------------------------------------------------------- l'assalto di un giocatore
  game.roomsLocked = (op, victim) => (op.rooms ? op.rooms.run.state !== "won" : !planEmpty(planOf(victim)));

  function closeRun(op: Op, how: string) {
    const x = op.rooms;
    if (!x) return;
    delete op.rooms;
    const node = game.nodes.get(op.chain.at(-1)!);
    const victim = node ? game.gatewayOwner(node) : null;
    const who = game.agents.get(op.agentId);
    if (!victim || !who || !x.steps.length) return;
    const end: TapeEnd = how === "caught" || x.run.state === "caught" ? "caught" : x.run.state === "won" ? "robbed" : "fled";
    if (x.run.marked && end !== "caught" && !victim.npc) {
      game.learn(victim, who.gatewayIp, who.handle, "ripreso dalla tua telecamera");
      game.mail(victim, "GATEWAY", `La telecamera ha ripreso ${who.handle}`, `${end === "robbed" ? "È arrivato alla cassaforte, ma ora sai chi è" : "Se n'è andato a mani vuote, ma ora sai chi è"}: ${who.handle}, gateway ${who.gatewayIp}. L'indirizzo è nella tua rubrica${end === "robbed" ? ", e vale per consegnare la rivalsa" : ""}.`);
    }
    if (end === "caught") game.bump(victim, "den:caught");
    record(victim, { plan: x.plan, steps: x.steps, end, who: x.run.marked || end === "caught" ? who.handle : null, loss: op.stolen, gain: 0 });
  }
  const prevEnd = game.endOp.bind(game);
  game.endOp = (op, how) => {
    // la registrazione si chiude prima: dopo, l'indirizzo e la password del gateway possono cambiare
    closeRun(op, how);
    prevEnd(op, how);
  };

  function assault(a: AgentDoc, cmd: string, p: Record<string, unknown>): R {
    const g = game.gatewayAdmin(a);
    if ("error" in g) return { ok: false, error: g.error };
    const { op, victim } = g;
    if (cmd === "enter") {
      if (op.rooms) return { ok: false, error: "ci sei già passato: per riprovare devi ricollegarti" };
      const why = game.siphonBlock(op, victim);
      if (why) return { ok: false, error: why };
      const plan = planOf(victim);
      if (planEmpty(plan)) return { ok: false, error: "non c'è niente da attraversare: la cassaforte è lì" };
      op.rooms = { plan: structuredClone(plan), run: newRun(), steps: [] };
      op.touched = true;
      return { ok: true };
    }
    const x = op.rooms;
    if (!x || x.run.state !== "in") return { ok: false, error: "non sei nelle stanze" };
    const act = cmd === "probe" ? (x.run.col + 1 >= COLS ? "peek" : "probe") : cmd === "leave" ? "leave" : x.run.col + 1 >= COLS ? "door" : "go";
    const s: Step | null = step(x.plan, x.run, act, Number(p.row), p.key === true);
    if (!s) return { ok: false, error: act === "probe" || act === "peek" ? "niente da sondare lì" : "da qui non ci arrivi" };
    x.steps.push(s);
    const state = x.run.state as Run["state"];
    if (state === "won") {
      game.bump(a, "den:vault");
      if (x.run.alarm < ALARM_MAX / 2) game.bump(a, "den:soft");
      const r = game.siphon(a);
      return { ok: true, note: r.ok ? `cassaforte aperta: ${r.note}` : r.error, data: { step: s, won: true } };
    }
    if (state === "caught") {
      game.caught(op, a);
      return { ok: true, data: { step: s, caught: true } };
    }
    return { ok: true, data: { step: s } };
  }

  function act(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "");
    if (["enter", "go", "probe", "leave"].includes(cmd)) return assault(a, cmd, p);
    const d = den(a);
    if (cmd === "save") {
      const plan = parsePlan(p.plan, planBudget(a.hw.shield));
      if (!plan) return { ok: false, error: "questa pianta non si può montare" };
      d.plan = plan;
      changed(a);
      return { ok: true, note: "stanze montate: da adesso chi entra trova queste" };
    }
    if (cmd === "seen") {
      const t = d.tapes.find((x) => x.id === p.id);
      if (t && !t.seen) (t.seen = true), changed(a);
      return { ok: true };
    }
    if (cmd === "dev" && process.env.AETHER_DEV === "1") {
      const t = attempt(a, p.who ? String(p.who) : undefined);
      return { ok: Boolean(t), data: t };
    }
    return { ok: false, error: "comando sconosciuto" };
  }
  const prevAct = game.socialAct;
  game.socialAct = (a, name, p) => (name === "den" ? act(a, p) : (prevAct?.(a, name, p) ?? null));

  // ---------------------------------------------------------------- viste
  const prevExtra = game.opExtra;
  game.opExtra = (op, me, target) => {
    const base = prevExtra?.(op, me, target) ?? {};
    const victim = target.kind === "gateway" ? game.gatewayOwner(target) : null;
    if (!victim) return base;
    const x = op.rooms;
    // solo i segnali della colonna davanti: il resto della pianta resta sul server
    const ahead = x && x.run.state === "in" && x.run.col + 1 < COLS ? [0, 1, 2].map((row) => signalOf(x.plan.cells[at(row, x.run.col + 1)]!)) : [];
    return { ...base, rooms: { locked: game.roomsLocked!(op, victim), run: x ? { ...(x.run as Run), ahead, last: x.steps.at(-1) ?? null } : null } };
  };
  const prevView = game.socialView;
  game.socialView = (me) => {
    const d = state.dens[me.id];
    const view: DenView = { plan: planOf(me), budget: planBudget(me.hw.shield), saved: Boolean(d?.plan), tapes: d?.tapes ?? [], foes: d?.foes ?? [], guarded: guarded(me) };
    return { ...(prevView?.(me) ?? {}), den: view };
  };

  return {
    save() {
      if (!dirty) return;
      for (const id of Object.keys(state.dens)) if (!game.agents.has(id)) delete state.dens[id];
      game.store.put("den", "state", state);
      dirty = false;
    },
  };
}
