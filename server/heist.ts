// I colpi in squadra dal vivo (regole in shared/heist.ts): ritrovo, posti, giri a tempo, abitanti che coprono i posti vuoti
// o quelli di chi se ne va, e gli effetti sul mondo. Le partite stanno in memoria; si salva solo il riposo fra un colpo e
// l'altro. Ognuno riceve soltanto quello che vede il suo posto.
import type { AgentDoc, Game, NodeDoc } from "./game.ts";
import {
  HEIST_FRIEND,
  HEIST_HEAT,
  HEIST_MAX_ROUNDS,
  HEIST_REST_H,
  HEIST_REST_PAY,
  HEIST_ROUND_S,
  HEIST_TIERS,
  ROLES,
  SPECIALS,
  bestByOpinion,
  dealPaths,
  opinion,
  resolveRound,
  type HeistPath,
  type HeistPick,
  type HeistPicks,
  type HeistRole,
  type HeistRoomView,
  type HeistRound,
  type HeistState,
  type HeistView,
} from "../shared/heist.ts";

type R = { ok: boolean; error?: string; note?: string; data?: unknown };
type Vote = -1 | 0 | 1;
type Seat = { agentId: string | null; npc: string | null; auto: boolean; missed: number; votes: (Vote | null)[] | null; pick: HeistPick; left: number; exit: boolean; thinkAt: number };
type Room = {
  id: string;
  faction: "red" | "blue";
  tier: number;
  nodeId: string;
  host: string;
  seats: Partial<Record<HeistRole, Seat>>;
  phase: "lobby" | "play" | "end";
  until: number;
  readyAt: number;
  state: HeistState;
  paths: HeistPath[];
  last: (HeistRound & { name: string | null }) | null;
  results: Record<string, { won: boolean; pay: number; xp: number; why: string; rest: boolean }>;
  invited: number;
};
type Orgs = { isOrg: (n: NodeDoc) => boolean; news: (kind: "gente", text: string, n: NodeDoc | null, feed?: boolean) => void };

const now = () => Date.now();
const FAST = process.env.AETHER_FAST === "1";
const S = FAST ? 200 : 1000;
const LOBBY = 15 * 60_000;
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;

export function installHeist(game: Game, orgs: Orgs) {
  const store: { last: Record<string, number> } = game.store.get<{ last: Record<string, number> }>("heist", "state") ?? { last: {} };
  let dirty = false;
  let seq = 0;
  const rooms = new Map<string, Room>();
  let deal = dealPaths; // nelle prove le vie si possono fissare

  const roomOf = (id: string) => [...rooms.values()].find((r) => ROLES.some((x) => r.seats[x]?.agentId === id)) ?? null;
  const roleOf = (r: Room, id: string) => ROLES.find((x) => r.seats[x]?.agentId === id)!;
  const humans = (r: Room) => ROLES.flatMap((x) => (r.seats[x]?.agentId ? [game.agents.get(r.seats[x]!.agentId!)!] : [])).filter(Boolean);
  const ping = (r: Room) => humans(r).forEach((a) => game.dirty.add(a.id));
  /** Chi sta scegliendo un colpo vede cambiare l'elenco dei ritrovi. */
  const pingAll = (f: string) => [...game.online].forEach((id) => game.agents.get(id)?.faction === f && game.dirty.add(id));
  const seat = (agentId: string | null, npc: string | null): Seat => ({ agentId, npc, auto: false, missed: 0, votes: null, pick: { path: null, special: false }, left: SPECIALS, exit: false, thinkAt: 0 });
  const byAi = (x: Seat) => !x.agentId || x.auto;

  function target(tier: number): NodeDoc {
    const all = [...game.nodes.values()].filter((n) => n.gen && !n.hidden && !n.inner && orgs.isOrg(n) && n.kind !== "home");
    const fit = all.filter((n) => (tier === 0 ? game.tierOf(n) <= 1 : tier === 1 ? game.tierOf(n) === 2 : game.tierOf(n) >= 3));
    return pick(fit.length ? fit : all);
  }
  function fill(r: Room) {
    const taken = new Set(ROLES.map((x) => r.seats[x]?.npc).filter(Boolean));
    for (const x of ROLES) {
      const s = r.seats[x];
      // chi ha preso posto ma non è in linea lascia il posto a un abitante
      if (s && (!s.agentId || game.online.has(s.agentId))) continue;
      const people = (game.lifePeople?.() ?? []).filter((p) => (p.side === r.faction || p.side === "any") && !taken.has(p.handle));
      const who = pick(people.some((p) => p.awake) ? people.filter((p) => p.awake) : people)?.handle ?? "Nessuno";
      taken.add(who);
      r.seats[x] = seat(null, who);
    }
  }
  function newRound(r: Room) {
    const t = now();
    r.paths = deal();
    r.until = t + HEIST_ROUND_S * S;
    r.readyAt = 0;
    for (const x of ROLES) {
      const s = r.seats[x]!;
      s.votes = null;
      s.pick = { path: null, special: false };
      s.thinkAt = t + (1.5 + Math.random() * 3.5) * S;
    }
    ping(r);
  }

  // ---------------------------------------------------------------- gli abitanti ragionano
  function think(r: Room) {
    const t = now();
    const open = r.state.progress >= HEIST_TIERS[r.tier]!.goal;
    let changed = false;
    for (const x of ROLES) {
      const s = r.seats[x]!;
      if (!byAi(s) || t < s.thinkAt) continue;
      if (!s.votes) {
        // vedono giusto quasi sempre: uno su dieci si sbaglia su una via
        s.votes = r.paths.map((p) => opinion(x, p));
        if (Math.random() < 0.1) s.votes[Math.floor(Math.random() * 3)] = 0;
        s.thinkAt = t + (1.5 + Math.random() * 2) * S;
        changed = true;
        continue;
      }
      // seguono chi apre; se ad aprire tocca a loro, seguono i giocatori, e in mancanza i pareri
      const lead = r.seats.scasso!;
      const followed = ROLES.filter((y) => !byAi(r.seats[y]!)).map((y) => r.seats[y]!.pick.path).filter((v): v is number => v !== null);
      const votes = Object.fromEntries(ROLES.map((y) => [y, r.seats[y]!.votes ?? undefined])) as Partial<Record<HeistRole, (Vote | null)[]>>;
      const humanLead = !byAi(lead);
      // se chi apre è un giocatore e non ha ancora scelto, si aspetta lui quasi fino alla fine
      if (x !== "scasso" && humanLead && lead.pick.path === null && !followed.length && r.until - t > 6 * S) continue;
      const path = x !== "scasso" && lead.pick.path !== null ? lead.pick.path : followed.length ? followed[0]! : bestByOpinion(votes, open);
      const p = r.paths[path]!;
      const special = s.left > 0 && (x === "regia" ? p.guard === 2 : x === "scasso" ? !open && r.state.alarm < 45 && votes.regia?.[path] === 1 : p.loot === 3 && r.state.alarm < 50);
      if (s.pick.path === path && s.pick.special === special) continue;
      s.pick = { path, special };
      changed = true;
    }
    if (changed) ping(r);
  }

  // ---------------------------------------------------------------- un giro, e la fine
  function play(r: Room) {
    const tier = HEIST_TIERS[r.tier]!;
    const picks = Object.fromEntries(ROLES.map((x) => [x, r.seats[x]!.pick])) as HeistPicks;
    const { state, round } = resolveRound(r.state, r.paths, picks, tier);
    for (const x of ROLES) {
      const s = r.seats[x]!;
      if (s.pick.special && s.pick.path !== null) s.left -= 1;
      if (!s.agentId || s.auto) continue;
      s.missed = s.pick.path === null ? s.missed + 1 : 0;
      // due giri senza dire niente, o la linea caduta: al suo posto pensa un abitante, finché non torna
      if (s.missed >= 2 || !game.online.has(s.agentId)) s.auto = true;
    }
    r.state = state;
    r.last = { ...round, name: round.path === null ? null : r.paths[round.path]!.name };
    if (state.alarm >= 100) return finish(r, false, "l'allarme è scattato");
    if (state.round >= HEIST_MAX_ROUNDS) return state.progress >= tier.goal ? finish(r, true, "fuori all'ultimo momento") : finish(r, false, "si è fatto giorno");
    // nessun giocatore al suo posto: gli abitanti non giocano da soli
    if (humans(r).every((a) => r.seats[roleOf(r, a.id)]!.auto)) return state.progress >= tier.goal ? finish(r, true, "gli altri vi hanno portati fuori") : finish(r, false, "la squadra si è sciolta");
    newRound(r);
  }
  function finish(r: Room, won: boolean, why: string) {
    const tier = HEIST_TIERS[r.tier]!;
    const node = game.nodes.get(r.nodeId)!;
    const crew = humans(r).filter((a) => !r.seats[roleOf(r, a.id)]!.auto);
    const bonus = 1 + HEIST_FRIEND * Math.max(0, crew.length - 1);
    for (const a of humans(r)) {
      const inside = crew.includes(a);
      const rest = now() - (store.last[a.id] ?? 0) < HEIST_REST_H * 3600_000;
      const k = !inside ? 0 : rest ? HEIST_REST_PAY : 1;
      const pay = won ? Math.round(((r.state.loot * tier.unit) / 3) * bonus * k) : 0;
      const xp = won ? Math.round(tier.xp * bonus * k) : 0;
      r.results[a.id] = { won, pay, xp, why, rest: rest && won && inside };
      if (!inside) continue;
      a.credits += pay;
      a.xp += xp;
      if (won) {
        if (!rest) (store.last[a.id] = now()), (dirty = true);
        game.bump(a, "heist:won");
        if (pay) game.bump(a, "earned", pay);
        if (crew.length > 1) game.bump(a, "heist:team");
        game.deed(a, "heist", node);
      }
      if (a.faction === "red") game.addHeat(a, won ? HEIST_HEAT.won : HEIST_HEAT.lost, won ? "un colpo in squadra" : "un colpo andato male");
      else if (!won) a.credits = Math.max(0, a.credits - 300);
      // chi c'era se lo ricorda
      for (const x of ROLES) if (r.seats[x]!.npc) game.lifeFavor?.(a, r.seats[x]!.npc!, won ? 6 : -2);
      game.achieveSelf(a);
      game.touch("agent", a.id);
    }
    const names = ROLES.map((x) => r.seats[x]!).map((s) => (s.agentId ? game.agents.get(s.agentId)?.handle : s.npc)).filter(Boolean);
    if (won && crew.length) {
      game.meta.war[r.faction] += 2 + r.tier * 2;
      game.orgEvent?.(node, r.faction === "red" ? "furto" : "difesa", crew[0]!.handle);
      orgs.news("gente", r.faction === "red" ? `Colpo in squadra a ${node.org}: tre persone dentro, nessuno le ha viste uscire. Si fanno i nomi di ${names.join(", ")}.` : `Retata riuscita vicino a ${node.org}: tre agenti, un covo in meno. C'erano ${names.join(", ")}.`, node);
    }
    r.phase = "end";
    r.until = now() + 10 * 60_000;
    ping(r);
  }

  // ---------------------------------------------------------------- il tempo
  const prevTick = game.tick.bind(game);
  game.tick = (dt) => {
    prevTick(dt);
    const t = now();
    for (const r of rooms.values()) if (!game.safely("battito: colpo in squadra", () => step(r, t))) broke(r);
  };
  /** Una squadra che si rompe si scioglie: al battito dopo rifarebbe tutto, pagamenti compresi. */
  function broke(r: Room) {
    rooms.delete(r.id);
    game.safely("battito: scioglimento della squadra rotta", () => {
      for (const a of humans(r)) game.out.toast(a.id, "Il lavoro in squadra si è interrotto per un guasto del Reticolo. Non è colpa vostra.", "warn");
      ping(r);
      pingAll(r.faction);
    });
  }
  function step(r: Room, t: number) {
    if (r.phase !== "play") {
      if (r.until < t) {
        rooms.delete(r.id);
        for (const a of humans(r)) if (r.phase === "lobby") game.out.toast(a.id, "Il ritrovo si è sciolto: è passato troppo tempo.", "info");
        ping(r);
        pingAll(r.faction);
      }
      return;
    }
    think(r);
    const all = ROLES.every((x) => r.seats[x]!.pick.path !== null);
    // tutti hanno scelto: tre secondi per ripensarci
    if (all && !r.readyAt) (r.readyAt = t + 3 * S), ping(r);
    if (!all) r.readyAt = 0;
    if (t >= r.until || (r.readyAt && t >= r.readyAt)) play(r);
  }

  // chi è dentro un colpo non può collegarsi altrove
  const prevReach = game.canReach;
  game.canReach = (a, n) => (roomOf(a.id)?.phase === "play" ? "sei nel mezzo di un colpo in squadra" : (prevReach?.(a, n) ?? null));

  // ---------------------------------------------------------------- le azioni
  function leave(a: AgentDoc): R {
    const r = roomOf(a.id);
    if (!r) return { ok: true };
    const role = roleOf(r, a.id);
    if (r.phase === "play") {
      r.seats[role]!.auto = true;
      r.seats[role]!.agentId = null;
      r.seats[role]!.npc = `${a.handle} (andato)`;
      if (!humans(r).length) rooms.delete(r.id);
    } else {
      delete r.seats[role];
      const left = humans(r);
      if (!left.length) rooms.delete(r.id);
      else if (r.host === a.id) r.host = left[0]!.id;
    }
    ping(r);
    pingAll(r.faction);
    return { ok: true };
  }
  function act(a: AgentDoc, p: Record<string, unknown>): R {
    const cmd = String(p.cmd ?? "");
    const mine = roomOf(a.id);
    const role = ROLES.find((x) => x === p.role);
    if (cmd === "open") {
      if (mine && mine.phase !== "end") return { ok: false, error: "sei già in una squadra" };
      const i = Number(p.tier);
      const tier = HEIST_TIERS[Number.isInteger(i) ? i : -1];
      if (!tier) return { ok: false, error: "scegli un colpo" };
      if (a.xp < tier.minXp) return { ok: false, error: `servono ${tier.minXp} XP` };
      if (mine) leave(a);
      const r: Room = { id: `h${(seq += 1)}`, faction: a.faction, tier: i, nodeId: target(i).id, host: a.id, seats: { [role ?? "scasso"]: seat(a.id, null) }, phase: "lobby", until: now() + LOBBY, readyAt: 0, state: { round: 0, alarm: 0, progress: 0, loot: 0 }, paths: [], last: null, results: {}, invited: 0 };
      rooms.set(r.id, r);
      for (const id of game.online) {
        const o = game.agents.get(id);
        if (o && o.id !== a.id && o.faction === a.faction && !o.guide?.stage.startsWith("job") && !roomOf(o.id)) game.out.toast(o.id, `${a.handle} cerca compagni per un lavoro in squadra: è in Bacheca.`, "info");
      }
      pingAll(a.faction);
      return { ok: true };
    }
    if (cmd === "join") {
      const r = rooms.get(String(p.id));
      if (!r || r.phase !== "lobby" || r.faction !== a.faction) return { ok: false, error: "quel ritrovo non c'è più" };
      if (mine && mine !== r && mine.phase !== "end") return { ok: false, error: "sei già in una squadra" };
      if (a.xp < HEIST_TIERS[r.tier]!.minXp) return { ok: false, error: `servono ${HEIST_TIERS[r.tier]!.minXp} XP` };
      const want = role && !r.seats[role] ? role : mine === r ? null : ROLES.find((x) => !r.seats[x]);
      if (!want) return { ok: false, error: "posto occupato" };
      if (mine === r) delete r.seats[roleOf(r, a.id)];
      else if (mine) leave(a);
      r.seats[want] = seat(a.id, null);
      ping(r);
      pingAll(r.faction);
      return { ok: true };
    }
    if (cmd === "dev" && process.env.AETHER_DEV === "1") {
      deal = Array.isArray(p.paths) ? () => structuredClone(p.paths) as HeistPath[] : dealPaths;
      if (p.rest === 0) delete store.last[a.id];
      if (mine && typeof p.alarm === "number") mine.state.alarm = p.alarm;
      return { ok: true };
    }
    if (!mine) return { ok: false, error: "non sei in nessuna squadra" };
    if (cmd === "leave") return leave(a);
    const s = mine.seats[roleOf(mine, a.id)]!;
    if (cmd === "invite") {
      const who = [...game.agents.values()].find((x) => !x.npc && !x.staff && x.handle.toLowerCase() === String(p.handle ?? "").trim().toLowerCase());
      if (mine.phase !== "lobby") return { ok: false, error: "troppo tardi: siete già dentro" };
      if (!who || who.id === a.id) return { ok: false, error: "nessun handle con quel nome" };
      if (who.faction !== a.faction) return { ok: false, error: "non è della tua cellula" };
      if (mine.invited >= 5) return { ok: false, error: "hai già chiamato abbastanza gente" };
      mine.invited += 1;
      game.mail(who, a.handle, "Un lavoro in squadra", `Ho un lavoro da fare in tre e pensavo a te. Il ritrovo è in Bacheca, ancora per ${Math.max(1, Math.round((mine.until - now()) / 60_000))} minuti.`);
      return { ok: true, note: `messaggio mandato a ${who.handle}` };
    }
    if (cmd === "start") {
      if (mine.phase !== "lobby") return { ok: false, error: "siete già dentro" };
      if (mine.host !== a.id) return { ok: false, error: "decide chi ha organizzato" };
      const busy = humans(mine).find((x) => game.ops.has(x.id));
      if (busy) return { ok: false, error: `${busy.handle} è collegato a un sistema: prima deve staccare` };
      fill(mine);
      for (const x of ROLES) {
        const st = mine.seats[x]!;
        const h = st.agentId ? game.agents.get(st.agentId) : null;
        const tools: Record<HeistRole, number> = { regia: h?.tools.monbypass ?? h?.tools.tracker ?? 0, scasso: h?.tools.firewall ?? h?.tools.patch ?? 0, dati: h?.tools.decrypt ?? h?.tools.forensics ?? 0 };
        st.left = SPECIALS + (tools[x] >= 3 ? 1 : 0);
      }
      mine.phase = "play";
      newRound(mine);
      pingAll(mine.faction);
      return { ok: true };
    }
    if (mine.phase !== "play") return { ok: false, error: "non siete ancora dentro" };
    // chi torna si riprende il posto
    if (s.auto) (s.auto = false), (s.missed = 0);
    const i = Number(p.path);
    const valid = p.path !== null && Number.isInteger(i) && i >= 0 && i < 3;
    if (cmd === "vote") {
      const v = Number(p.v);
      if (!valid || ![-1, 0, 1].includes(v)) return { ok: false, error: "via sconosciuta" };
      s.votes ??= [null, null, null];
      s.votes[i] = v as Vote;
    } else if (cmd === "pick") {
      if (!valid) return { ok: false, error: "via sconosciuta" };
      if (p.special === true && s.left < 1) return { ok: false, error: "non ne hai più" };
      s.pick = { path: i, special: p.special === true };
      mine.readyAt = 0;
    } else if (cmd === "exit") {
      if (mine.state.progress < HEIST_TIERS[mine.tier]!.goal) return { ok: false, error: "l'uscita è ancora chiusa" };
      s.exit = p.v !== false;
      const here = humans(mine).map((x) => mine.seats[roleOf(mine, x.id)]!).filter((x) => !x.auto);
      if (here.filter((x) => x.exit).length * 2 > here.length || (here.length === 2 && here.every((x) => x.exit))) finish(mine, true, "fuori, puliti");
    } else return { ok: false, error: "comando sconosciuto" };
    ping(mine);
    return { ok: true };
  }
  const prev = game.socialAct;
  game.socialAct = (a, name, p) => (name === "heist" ? act(a, p) : (prev?.(a, name, p) ?? null));

  // ---------------------------------------------------------------- viste
  function view(a: AgentDoc): HeistView {
    const r = roomOf(a.id);
    const org = (x: Room) => game.nodes.get(x.nodeId)?.org ?? "?";
    let room: HeistRoomView | null = null;
    if (r) {
      const me = roleOf(r, a.id);
      room = {
        id: r.id,
        phase: r.phase,
        tier: r.tier,
        org: org(r),
        host: game.agents.get(r.host)?.handle ?? "?",
        iHost: r.host === a.id,
        mine: me,
        seats: ROLES.map((x) => {
          const s = r.seats[x];
          if (!s) return { role: x, who: null };
          return { role: x, who: s.agentId ? (game.agents.get(s.agentId)?.handle ?? "?") : s.npc!, npc: !s.agentId, me: x === me, auto: s.auto, online: !s.agentId || game.online.has(s.agentId), votes: s.votes, pick: s.pick, left: s.left, exit: s.exit };
        }),
        until: r.readyAt ? Math.min(r.readyAt, r.until) : r.until,
        state: r.state,
        goal: HEIST_TIERS[r.tier]!.goal,
        paths: r.phase === "play" ? r.paths.map((p) => ({ name: p.name, ...(me === "regia" ? { guard: p.guard } : me === "scasso" ? { lock: p.lock } : { loot: p.loot }) })) : [],
        last: r.last,
        result: r.results[a.id] ?? null,
      };
    }
    const until = (store.last[a.id] ?? 0) + HEIST_REST_H * 3600_000;
    return { room, open: [...rooms.values()].filter((x) => x.phase === "lobby" && x.faction === a.faction && x !== r).map((x) => ({ id: x.id, tier: x.tier, org: org(x), host: game.agents.get(x.host)?.handle ?? "?", free: ROLES.filter((y) => !x.seats[y]) })), restUntil: until > now() ? until : 0 };
  }
  const prevView = game.socialView;
  game.socialView = (me) => ({ ...(prevView?.(me) ?? {}), heist: view(me) });

  return {
    /** Dentro un colpo lo stato si aggiorna a ogni battito, come durante una connessione. */
    live: (id: string) => (roomOf(id)?.phase ?? "lobby") !== "lobby",
    save() {
      if (!dirty) return;
      for (const [id, t] of Object.entries(store.last)) if (now() - t > 24 * 3600_000) delete store.last[id];
      game.store.put("heist", "state", store);
      dirty = false;
    },
  };
}
