// Un premio si prende una volta sola, un contratto si paga a chi l'ha fatto, e la chat di una crew la legge la crew.
// Tutto in memoria, senza rete, con l'orologio in mano alla prova: ogni caso rifà il trucco e conta i crediti.
// Uso: node scripts/smoke-once.ts
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// le regole vere, non quelle svelte delle prove
delete process.env.AETHER_DEV;
delete process.env.AETHER_FAST;
const clock = { t: Date.parse("2026-12-29T14:00:00Z") };
Date.now = () => clock.t;
const { Game } = await import("../server/game.ts");
const { Store } = await import("../server/db.ts");
const { installWorld, saveWorld } = await import("../server/world.ts");
const sky = (await import("../shared/sky.ts")) as Record<string, any>;
const slow = (await import("../shared/slow.ts")) as Record<string, any>;
const traffic = (await import("../shared/traffic.ts")) as Record<string, any>;

const dir = mkdtempSync(join(tmpdir(), "aether-una-volta-"));
const fails: string[] = [];
const check = (name: string, ok: unknown, more: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(more)}`}`); if (!ok) fails.push(name); };
const MIN = 60_000, H = 3600_000, DAY = 24 * H;
const irc: [string, any][] = [];
const open = (file: string) => { const game: any = new Game(new Store(join(dir, file)), { toast() {} } as never); const world: any = installWorld(game, (id: string, ev: unknown) => void irc.push([id, ev])); return { game, world }; };
let { game, world } = open("mondo.db");
const mk = (handle: string, side = "red") => {
  const a = game.createAgent(handle, side, undefined, true);
  game.online.add(a.id), (a.credits = 50_000), (a.xp = 9000), (a.chips = []);
  Object.assign(a.tools, { proxy: 3, firewall: 3, breaker: 3, monbypass: 3, decrypt: 3, logdel: 3, tracker: 3, wardialer: 3, dict: 3, worm: 3, bdkit: 3, patch: 3, honeypot: 3 });
  Object.assign(a.hw, { cpu: 5, modem: 5, memory: 5, shield: 4 }), (a.knownNodes = [...game.nodes.keys()]);
  return a;
};
const act = (a: any, name: string, p: Record<string, unknown> = {}) => game.act(a.id, name, p);
/** Collegati e con tutto aperto: qui si prova quello che viene dopo. */
const inside = (a: any, node: any, access = "admin") => {
  const r = act(a, "connect", { chain: [node.id] }), op = game.ops.get(a.id);
  if (!op) throw new Error(`niente collegamento: ${r.error}`);
  op.access = access, (op.bypass = { ...op.bypass, proxy: true, firewall: true, monitor: true }), (op.trace.active = false), (op.trace.hopTimes = op.trace.hopTimes.map(() => 1e12));
  return op;
};
const work = (op: any) => { for (let i = 0; i < 2000 && op.tasks.some((t: any) => t.state === "run"); i += 1) (clock.t += 250), game.tick(250); op.trace.active = false, (op.trace.progressMs = 0); };
game.clockForce = "giorno";

// ---- quello che c'è in un file si scopre una volta
{
  const a = mk("Copione"), n = [...game.nodes.values()].find((x: any) => ["lab", "corp"].includes(x.kind) && !x.hidden && !x.inner && game.tierOf(x) >= 2 && x.files.some((f: any) => f.value >= 4 && !f.loot && !f.cache && !f.deleted)) as any;
  const f = n.files.find((q: any) => q.value >= 4 && !q.loot && !q.cache && !q.deleted), c0 = a.credits;
  let op = inside(a, n), why = "";
  op.decrypted?.add?.(f.id);
  // il mondo intanto va avanti, e qualcosa può far cadere il collegamento: ci si ricollega e si continua
  const copy = () => { let r = act(a, "copy", { fileId: f.id }); if (!r.ok) { why = r.error ?? ""; act(a, "disconnect"), (clock.t += MIN), (op = inside(a, n)), op.decrypted?.add?.(f.id), (r = act(a, "copy", { fileId: f.id })); } return r.ok; };
  let copies = 0, found = 0;
  const go = (times: number) => { for (let i = 0; i < times; i += 1) { if (!copy()) break; copies += 1, work(op); for (const st of a.storage) if (st.content) found += 1, act(a, "leak", { key: st.key, use: st.content.kind === "research" ? "rival" : "press" }); a.storage = []; } };
  go(40);
  const once = found, gain = a.credits - c0;
  check("ricopiare lo stesso file non fa trovare un altro segreto", copies === 40 && once <= 1 && gain <= 3000, { copies, once, gain, why });
  act(a, "disconnect");
}

// ---- un riscatto lo si paga una volta
{
  const a = mk("Ricattone");
  act(a, "mw", { cmd: "lab" });
  const n = [...game.nodes.values()].find((x: any) => ["bank", "corp"].includes(x.kind) && !x.hidden && !x.inner && game.tierOf(x) >= 2) as any;
  a.mw.builds.push({ id: "mw_prova", name: "Prova", mods: { vettore: "v-bootkit", carico: "c-ransom", involucro: "i-rootkit", innesco: "t-subito" }, at: clock.t, gen: 0 });
  const plant = (days = 0) => { clock.t += days * DAY; act(a, "disconnect"); inside(a, n); const r = act(a, "mw", { cmd: "plant", build: "mw_prova" }); for (let i = 0; i < 12; i += 1) (clock.t += 46_000), game.beat(); return r; };
  const c0 = a.credits, first = plant(), one = a.credits - c0;
  const again = Array.from({ length: 6 }, () => plant());
  check("un riscatto si paga", first.ok && one > 0, [first, one]);
  check("chi ha appena pagato ha fatto le copie: non ripaga", a.credits - c0 === one && again.every((r) => !r.ok && /copie/.test(r.error)), [a.credits - c0, one, again.map((r) => r.error ?? "ok")]);
  const late = plant(4);
  check("dopo qualche giorno le copie sono vecchie, e si può riprovare", late.ok && a.credits - c0 > one, [late, a.credits - c0, one]);
  act(a, "disconnect");
}

// ---- le stime del giorno non si rifanno cambiando fuso orario
{
  const a = mk("Fusorario"), seen = new Map<string, number>();
  act(a, "ledger", { cmd: "view", open: true, tz: 0 });
  const c0 = a.credits;
  let paid = 0;
  const round = () => { for (const tz of [-840, 840, 0]) act(a, "ledger", { cmd: "view", tz }).data.view.guesses.forEach((g: any, i: number) => { const k = `${g.q}`, q = act(a, "ledger", { cmd: "guess", tz, i, n: seen.get(k) ?? 1 }); if (q.ok) seen.set(k, q.data.view.guesses[i].done.was), (paid += 1); }); };
  for (let i = 0; i < 12; i += 1) round();
  const day = act(a, "ledger", { cmd: "view", tz: 0 }).data.view.guesses.length;
  check("spostare l'orologio non riapre le stime", paid <= day * 2 && a.credits - c0 < 1000, { paid, day, cr: a.credits - c0 });
  clock.t += 2 * DAY;
  const next = act(a, "ledger", { cmd: "view", tz: 0 }).data.view.guesses;
  check("il giorno dopo ce ne sono di nuove", next.length === day && next.every((g: any) => !g.done), next);
}

// ---- il nastro d'archivio si rivede, ma si paga una volta
{
  const a = mk("Nastrone");
  act(a, "sky", { cmd: "view", open: true });
  const run = () => {
    const tape = act(a, "sky", { cmd: "view" }).data.view.storms.find((s: any) => s.tape), c0 = a.credits, x0 = a.xp;
    let r = act(a, "sky", { cmd: "chase", id: tape.id }), c = r.data?.view.chase;
    for (let k = 0; k < 30 && c && !c.over; k += 1) (r = act(a, "sky", { cmd: "step", ...sky.chaseBot(c) })), (c = r.data?.view.chase);
    return { ok: r.ok, over: Boolean(c?.over), cr: a.credits - c0, xp: a.xp - x0, seen: tape.seen, gains: r.data?.gains };
  };
  const one = run(), rest = Array.from({ length: 8 }, run);
  check("la prima volta il nastro paga", one.ok && one.over && !one.seen && one.xp > 0, one);
  check("le altre volte è un allenamento", rest.every((r) => r.ok && r.over && r.seen && r.cr === 0 && r.xp === 0), rest.slice(0, 2));
  clock.t += 2 * H + MIN;
  const fresh = run();
  check("il nastro dopo paga di nuovo", !fresh.seen && fresh.xp > 0, fresh);
}

// ---- un'immagine buttata e ripresa è la stessa immagine
{
  const a = mk("Ripresa"), S = world.slow;
  act(a, "slow", { cmd: "view", open: true });
  const take = (sig: string) => {
    const t = act(a, "slow", { cmd: "tune", id: sig }), pl = t.data?.play;
    if (!pl) return null;
    const k = act(a, "slow", { cmd: "take", hand: slow.driftOf(pl.seed).map((v: number) => Math.max(-1.5, Math.min(1.5, v))), narrow: Array.from({ length: slow.STEPS }, () => 0) });
    const x = S.meOf(a).takes.find((q: any) => q.id === k.data?.take);
    if (x && !x.fixed) act(a, "slow", { cmd: "fix", id: x.id, mode: x.mode, slant: x.slant, shift: x.shift });
    return x ?? null;
  };
  let hot: any = null, sig = "";
  for (let i = 0; i < 900 && !hot; i += 1) {
    for (const g of act(a, "slow", { cmd: "view" }).data.view.signals.filter((s: any) => s.kind === "immagine" && !s.done)) { const x = take(g.id); if (x?.hot && !x.hot.done) { (hot = x), (sig = g.id); break; } }
    if (!hot) clock.t += 10 * MIN;
  }
  check("si trova un'immagine che qualcuno rivuole", hot);
  if (hot) {
    const key = hot.key, sold = act(a, "slow", { cmd: "fate", id: hot.id, pick: "pubblica" }), c1 = a.credits, x1 = a.xp, p1 = S.meOf(a).pts;
    let back = 0, again = 0;
    for (let i = 0; i < 6; i += 1) {
      const x = S.meOf(a).takes.find((q: any) => q.key === key);
      if (!x || !act(a, "slow", { cmd: "bin", id: x.id }).ok) break;
      // con un segnale debole ogni tanto arriva solo neve: si riprova, come farebbe chi gioca
      let y: any = null;
      for (let k = 0; k < 80 && !y; k += 1) y = take(sig);
      if (!y) break;
      back += 1;
      if (act(a, "slow", { cmd: "fate", id: y.id, pick: "pubblica" }).ok) again += 1;
    }
    check("la si vende una volta sola, anche buttandola e riprendendola", sold.ok && back === 6 && again === 0 && a.credits === c1, { back, again, cr: a.credits - c1 });
    check("e riprenderla non insegna niente di nuovo", a.xp === x1 && S.meOf(a).pts === p1, [a.xp - x1, S.meOf(a).pts - p1]);
  }
}

// ---- un fascicolo chiuso resta chiuso, per oggi
{
  const a = mk("Fascicolo"), T = world.traffic;
  act(a, "traffic", { cmd: "view", open: true });
  const solve = (id: string) => {
    const x = T.meOf(a).cases.find((q: any) => q.id === id);
    let n = 0;
    for (const read of [...x.can]) {
      if (n >= 2 || !act(a, "traffic", { cmd: "ask", id, read }).ok) continue;
      const z = T.meOf(a).quiz;
      if (!z) { n += 1; continue; }
      const r = act(a, "traffic", { cmd: "answer", value: z.right, ...(z.pt ? { x: z.pt[0], y: z.pt[1] } : {}) });
      if (r.ok && !r.data.bad) n += 1;
    }
    return n;
  };
  let hit: any = null, half: any = null;
  for (let i = 0; i < 600 && !(hit && half); i += 1) {
    for (const b of act(a, "traffic", { cmd: "view" }).data.view.blips) {
      if (!b.bid || b.sos || b.fast || b.car) continue;
      T.meOf(a).today.bits[b.bid] = ["codice", "nome", "quota", "rotta", "meta"];
      const o = act(a, "traffic", { cmd: "open", bid: b.bid });
      if (!o.ok) continue;
      const id = o.data.dossier;
      if (solve(id) >= 1 && !half) {
        // richiuso a metà: riaprendolo le letture sono ancora lì, e non si pagano di nuovo
        const reads = Object.keys(T.meOf(a).cases.find((q: any) => q.id === id).reads).length, x0 = a.xp;
        act(a, "traffic", { cmd: "close", id });
        const r = act(a, "traffic", { cmd: "open", bid: b.bid }), y = T.meOf(a).cases.find((q: any) => q.id === id);
        half = { ok: r.ok, reads, now: Object.keys(y?.reads ?? {}).length, xp: a.xp - x0 };
      }
      for (const v of traffic.VERDICT_IDS) {
        if (hit || v === "regolare") continue;
        const x = T.meOf(a).cases.find((q: any) => q.id === id), was = structuredClone(x), z = act(a, "traffic", { cmd: "verdict", id, v });
        if (!z.ok) break;
        if (x.right === x.verdict && x.right !== "guasto") hit = { bid: b.bid, id, v };
        else Object.assign(x, was);
      }
      if (hit) break;
      act(a, "traffic", { cmd: "close", id });
    }
    if (!(hit && half)) clock.t += 30 * MIN;
  }
  check("un fascicolo richiuso a metà si riapre dov'era", half?.ok && half.reads > 0 && half.now === half.reads && half.xp === 0, half);
  check("si trova un mezzo che non è quello che dice", hit);
  if (hit) {
    const sold = act(a, "traffic", { cmd: "fate", id: hit.id, f: "vendi" }), c1 = a.credits, x1 = a.xp, f1 = a.fame;
    act(a, "traffic", { cmd: "close", id: hit.id });
    const back = act(a, "traffic", { cmd: "open", bid: hit.bid });
    check("un fascicolo già timbrato oggi non si riapre", sold.ok && !back.ok && /timbr/.test(back.error) && a.credits === c1 && a.xp === x1 && a.fame === f1, [sold.ok, back.error ?? back.data]);
  }
}

// ---- i contratti si pagano a chi li ha fatti
{
  const b = mk("Pompiere", "blue"), other = mk("Collega", "blue"), org = [...game.nodes.values()].find((x: any) => x.kind === "corp" && !x.hidden && !x.inner && !x.offlineUntil) as any;
  const job = (type: string, node: any) => { const m = game.baseMission("blue", type, node); m.title = type, (m.reward = 700), (m.xp = 100), (m.minXp = 0), (m.expiresAt = clock.t + 30 * MIN); game.missions.set(m.id, m); return m; };
  const dark = () => { org.offlineUntil = clock.t + 4 * MIN; };
  const visit = (a: any, node: any, f: () => any) => { inside(a, node, "client"); const r = f(); act(a, "disconnect"); return r; };

  dark();
  const wait = job("restart", org);
  act(b, "take", { missionId: wait.id }), (clock.t += 5 * MIN), game.tick(250);
  const c0 = b.credits, lazy = act(b, "deliver", { missionId: wait.id });
  check("un riavvio non si paga a chi ha solo aspettato", !lazy.ok && b.credits === c0, lazy);
  dark();
  const mine = job("restart", org);
  act(b, "take", { missionId: mine.id });
  const boot = visit(b, org, () => act(b, "restart")), given = act(b, "deliver", { missionId: mine.id });
  check("si paga a chi l'ha riavviato", boot.ok && given.ok && b.credits > c0, [boot, given]);
  dark();
  const theirs = job("restart", org), his = job("restart", org);
  act(b, "take", { missionId: theirs.id }), act(other, "take", { missionId: his.id }), visit(other, org, () => act(other, "restart"));
  check("e non a chi ha lasciato fare a un altro", !act(b, "deliver", { missionId: theirs.id }).ok, theirs.status);

  const relay = [...game.nodes.values()].find((x: any) => x.kind === "relay" && !x.backdoors.length) as any, clean = job("seal", relay);
  for (const m of game.missions.values()) if (m.takenBy === b.id && m.status === "taken") m.status = "expired";
  act(b, "take", { missionId: clean.id });
  const c1 = b.credits, idle = act(b, "deliver", { missionId: clean.id });
  check("una bonifica non si paga se il relay era già pulito e nessuno ci è andato", !idle.ok && b.credits === c1, idle);
  const purge = visit(b, relay, () => { const r = act(b, "run", { tool: "patch", mode: "purge" }); work(game.ops.get(b.id)); return r; }), sealed = act(b, "deliver", { missionId: clean.id });
  check("si paga dopo aver passato il Patch Kit", purge.ok && sealed.ok && b.credits > c1, [purge, sealed]);
}

// ---- mandare crediti: un tetto solo, per tutte le strade dirette
{
  const rich = mk("Riccone"), poor = mk("Prestanome"), file = (key: string) => ({ key, name: `${key}.txt`, size: 1, value: 1, nodeId: "x", fileId: key, at: clock.t });
  rich.credits = 500_000, (poor.storage = [file("uno"), file("due"), file("tre")]);
  const sell = (key: string, price: number) => { const o = act(poor, "tradeOffer", { handle: rich.handle, key, price }); return o.ok ? act(rich, "tradeAccept", { id: o.data.id }) : o; };
  const c0 = poor.credits, big = sell("uno", 100_000), mid = sell("uno", 15_000), over = sell("due", 6000), rest = act(rich, "pay", { handle: poor.handle, amount: 6000 }), last = act(rich, "pay", { handle: poor.handle, amount: 5000 });
  check("uno scambio non serve ad aggirare il tetto dei 20.000 CR al giorno", !big.ok && mid.ok && !over.ok && !rest.ok && last.ok && poor.credits - c0 === 20_000, { big, mid, over, rest, last, got: poor.credits - c0 });
  check("un regalo si fa sempre", sell("tre", 0).ok);
  clock.t += DAY;
  check("il giorno dopo si ricomincia", act(rich, "pay", { handle: poor.handle, amount: 6000 }).ok);
}

// ---- un credito mandato per dispetto non blocca il conto di nessuno
{
  const pest = mk("Dispetto"), thief = mk("Ladro"), banks = [...game.nodes.values()].filter((n: any) => n.kind === "bank" && n.accounts?.length) as any[];
  const wire = (a: any, bank: any, to: string, amount: number) => { inside(a, bank); const from = bank.accounts.reduce((x: any, y: any) => (x.balance > y.balance ? x : y)), r = game.transfer(a, from.number, to, amount); act(a, "disconnect"); return r; };
  const spite = wire(pest, banks[0], thief.account, 1), own = wire(thief, banks[1], thief.account, 500), more = wire(thief, banks[2] ?? banks[0], thief.account, 500);
  check("un bonifico da 1 CR arrivato da altri non segnala il conto", spite.ok && own.ok, [spite, own]);
  check("un bonifico rubato per sé invece sì", !more.ok && /segnalato/.test(more.error), more);
}

// ---- la chat di una crew è della crew
{
  const [spy, boss, mate] = [mk("Spione"), mk("Capo"), mk("Socio")];
  for (const a of [spy, boss, mate]) act(a, "ircSync");
  const say = (a: any, text: string, where = "*") => act(a, "irc", { text, where });
  const lines = (a: any) => irc.filter(([id, ev]) => id === a.id && ev.e === "line").map(([, ev]) => ev.line.text as string);
  say(spy, "/join #zeta"), say(spy, "ci sono solo io", "#zeta");
  const born = say(boss, "/crew crea ZETA Gli Zeta");
  irc.length = 0;
  const told = say(boss, "la cassa la teniamo noi", "#zeta");
  check("chi aveva aperto prima il canale con quel nome non legge la crew", born.ok && told.ok && !lines(spy).some((t) => /cassa/.test(t)), [born, told, lines(spy)]);
  check("né la comanda", !say(spy, "/kick Capo", "#zeta").ok && say(boss, "ci sono ancora", "#zeta").ok);
  check("né ci rientra", !say(spy, "/join #zeta").ok);
  irc.length = 0;
  say(boss, "/crew invita Socio"), say(mate, "/crew entra ZETA"), say(boss, "benvenuto a bordo", "#zeta");
  check("chi è della crew invece sì", lines(mate).some((t) => /benvenuto/.test(t)), lines(mate));
  // la crew si scioglie, un'altra prende la stessa sigla: del vecchio non resta niente
  say(boss, "il segreto di prima", "#zeta"), act(mate, "crewLeave"), act(boss, "crewLeave");
  irc.length = 0;
  const heir = say(spy, "/crew crea ZETA Nuovi Zeta");
  act(spy, "ircSync");
  const old = irc.filter(([id, ev]) => id === spy.id && ev.e === "sync").flatMap(([, ev]) => ev.backlog.map((l: any) => l.text));
  check("una crew nuova con la stessa sigla non eredita i discorsi della vecchia", heir.ok && !old.some((t: string) => /segreto/.test(t)), [heir, old]);
  // una sigla uguale a un canale di tutti
  const thief = mk("Dirotta");
  act(thief, "ircSync");
  const grab = say(thief, "/crew crea AIUTO Pronto Soccorso");
  check("una crew non si prende un canale di tutti", !grab.ok && /sigla/.test(grab.error), grab);
  check("e il canale resta aperto", say(mate, "/join #aiuto").ok);
}

// ---- in chat nessuno riempie il server
{
  const a = mk("Riempitore");
  act(a, "ircSync");
  const say = (text: string, where = "*") => act(a, "irc", { text, where }), n0 = world.irc.stats().chans;
  irc.length = 0;
  const mine = say("/join #salotto"), room = irc.findLast(([id, ev]) => id === a.id && ev.e === "chan" && ev.chan.name === "#salotto")?.[1].chan;
  check("un canale nuovo si apre, e chi l'ha aperto lo comanda", mine.ok && a.irc.chans.includes("#salotto") && room?.users.find((u: any) => u.nick === a.handle)?.mode === "@" && say("/topic il mio", "#salotto").ok, [mine, room?.users]);
  // ricaricare la pagina è uscire e rientrare
  world.irc.disconnected(a);
  await new Promise((r) => setTimeout(r, 120));
  act(a, "ircSync");
  check("e lo comanda ancora quando ricarica la pagina", say("/topic ancora mio", "#salotto").ok);
  say("/part #salotto");
  for (let i = 0; i < 300; i += 1) say(`/join #x${i}`), say(`/kick ${a.handle}`, `#x${i}`);
  check("un canale rimasto vuoto sparisce", world.irc.stats().chans - n0 <= 1, world.irc.stats().chans - n0);
  for (let i = 0; i < 300; i += 1) say(`/join #y${i}`);
  check("e quelli aperti hanno un limite", world.irc.stats().chans - n0 <= 13, world.irc.stats().chans - n0);
  const size = JSON.stringify(a).length;
  for (let i = 0; i < 400; i += 1) say(`/ignore ${String(i).padEnd(15_000, "z")}`), say(`/ignore nemico${i}`);
  check("l'elenco degli ignorati ha una misura", a.irc.ignore.length <= 100 && JSON.stringify(a).length - size < 5000, [a.irc.ignore.length, JSON.stringify(a).length - size]);
  check("e si usa ancora", say("/unignore nemico1").ok && say("/ignore Tizio").ok && a.irc.ignore.includes("tizio"), a.irc.ignore.slice(-3));
  irc.length = 0;
  say(`/away ${"z".repeat(15_000)}`), say(`/part #y0 ${"z".repeat(15_000)}`), say(`/kick ${a.handle} ${"z".repeat(15_000)}`, "#y1");
  check("un messaggio ha una lunghezza massima, qualunque comando sia", Math.max(...irc.map(([, ev]) => JSON.stringify(ev.line ?? "").length)) < 1500, Math.max(...irc.map(([, ev]) => JSON.stringify(ev.line ?? "").length)));
}

// ---- quello che si è già preso si ricorda anche dopo un riavvio
{
  const a = mk("Memoria");
  act(a, "sky", { cmd: "view", open: true });
  const tape = act(a, "sky", { cmd: "view" }).data.view.storms.find((s: any) => s.tape);
  let c = act(a, "sky", { cmd: "chase", id: tape.id }).data.view.chase;
  for (let k = 0; k < 30 && c && !c.over; k += 1) c = act(a, "sky", { cmd: "step", ...sky.chaseBot(c) }).data.view.chase;
  saveWorld(game, world.keep);
  ({ game, world } = open("mondo.db"));
  const b = game.agents.get(a.id);
  game.online.add(b.id);
  check("un riavvio non riapre i premi", act(b, "sky", { cmd: "view" }).data.view.storms.find((s: any) => s.tape)?.seen === true);
  check("e quello che si ricorda non arriva al client", !("paid" in game.stateFor(b.id, false).me));
}
// ---- in inglese un nome resta un nome
{
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
  const i18n = await import("../client/src/i18n.ts");
  i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
  const told = ["Pirata ti ha mandato 100 CR", "Pirata ti offre appunti.txt per 500 CR", "Espellere Pirata?", "Posta: Pirata ti sfida"], word = i18n.t("Pirata");
  const before = told.map(i18n.t);
  i18n.knowNames(["Pirata", "NEON_RAT"]);
  const after = told.map(i18n.t);
  check("la prova usa una parola che si traduce davvero", word !== "Pirata" && before.some((x) => x.includes(word)), [word, before]);
  check("il nome di un giocatore non si traduce, nemmeno dentro una frase", after.every((x, i) => x.includes("Pirata") && x !== told[i]), after);
  check("la stessa parola, dove non è un nome, si traduce ancora", i18n.t("Pirata") === word);
}
rmSync(dir, { recursive: true, force: true });
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nTutto a posto");
process.exit(fails.length ? 1 : 0);
