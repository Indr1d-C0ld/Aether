// Il mondo non perde e non raddoppia niente: errori del disco, riavvii nel momento sbagliato, storni, settimane che finiscono
// mentre qualcuno non c'è, archivi pieni. Tutto in memoria, senza rete, con lo stesso salvataggio del server.
// Uso: node scripts/smoke-integrity.ts
import { SHOW_MIN, airing } from "../shared/orbit.ts";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.AETHER_DEV = "1";
process.env.AETHER_FAST = "1";
const real = Date.now;
let ahead = 0;
Date.now = () => real() + ahead;
const { Game } = await import("../server/game.ts");
const { Store } = await import("../server/db.ts");
const { installWorld, saveWorld } = await import("../server/world.ts");
const { laneOf, laneX, start, step } = (await import("../shared/arcade.ts")) as Record<string, any>;
const { PARTS, SLOT_IDS } = (await import("../shared/robot.ts")) as Record<string, any>;

const dir = mkdtempSync(join(tmpdir(), "aether-integrita-"));
const fails: string[] = [];
const check = (name: string, ok: unknown, more: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(more)}`}`); if (!ok) fails.push(name); };
const open = (file: string) => { const game: any = new Game(new Store(join(dir, file)), { toast() {} } as never); const world: any = installWorld(game, () => {}); return { game, world, save: () => saveWorld(game, world.keep) }; };
const DAY = 86_400_000;

// ---- il deposito
{
  const s: any = new Store(join(dir, "deposito.db"));
  s.put("a", "1", { n: 1 });
  try { s.transaction(() => { s.put("a", "1", { n: 2 }); throw new Error("rotto"); }); } catch { /* atteso */ }
  check("una transazione che si rompe non lascia traccia", s.get("a", "1").n === 1);
  s.transaction(() => { s.put("a", "1", { n: 3 }); try { s.transaction(() => { s.put("b", "1", 1); throw new Error("dentro"); }); } catch { /* atteso */ } check("dentro la transazione si legge quello che si è scritto", s.get("a", "1").n === 3 && s.get("b", "1") === null); });
  check("un pezzo rotto non ferma il resto", s.get("a", "1").n === 3 && s.get("b", "1") === null);
  s.db.exec("create trigger guasto before insert on docs when new.kind = 'c' begin select raise(abort, 'disco'); end");
  let threw = false;
  try { s.transaction(() => { s.put("a", "1", { n: 4 }); s.put("c", "1", 5); s.remove("a", "zero"); }); } catch { threw = true; }
  const onDisk = () => JSON.parse((s.db.prepare("select data from docs where kind='a' and id='1'").get() as { data: string }).data).n;
  check("se il disco protesta su disco non arriva niente a metà", threw && onDisk() === 3);
  check("ma quello che manca non si dimentica", s.get("a", "1").n === 4 && s.all("c").length === 1);
  s.db.exec("drop trigger guasto");
  s.transaction(() => {});
  check("e al giro dopo si scrive da sé", onDisk() === 4 && s.all("c")[0] === 5);
}

// ---- un acquisto e il disco che protesta
let w = open("mondo.db");
let a: any = w.game.createAgent("Uno", "red"), b: any = w.game.createAgent("Due", "blue");
a.credits = b.credits = 50_000;
w.save();
{
  w.game.store.db.exec("create trigger guasto before update on docs when new.kind = 'stocks' begin select raise(abort, 'disco'); end; create trigger guasto2 before insert on docs when new.kind = 'stocks' begin select raise(abort, 'disco'); end");
  const v = w.game.act(a.id, "stock", {}).data, t = v.rows.find((r: any) => r.open);
  const got = w.game.act(a.id, "stock", { cmd: "buy", id: t.id, n: 10 });
  w.world.keep.stocks.push(w.game.node(t.id), 0.01);
  let threw = false;
  try { w.save(); } catch { threw = true; }
  const disk = () => JSON.parse((w.game.store.db.prepare("select data from docs where kind='agent' and id=?").get(a.id) as { data: string }).data);
  check("con un errore di scrittura i crediti spesi non arrivano su disco da soli", got.ok && threw && disk().credits === 50_000, [got, threw, disk().credits]);
  w.game.store.db.exec("drop trigger guasto; drop trigger guasto2");
  w.save();
  check("al salvataggio dopo ci sono i crediti spesi e i titoli comprati", disk().credits === a.credits && a.credits < 50_000 && disk().stocks[t.id].n === 10);
}

// ---- un modulo che si rompe non ferma gli altri, e ci riprova
{
  const put = w.game.store.put;
  w.world.keep.stocks.push(w.game.node(w.world.keep.stocks.listed()[0].id), 0.01);
  w.game.store.put = function (k: string, ...r: unknown[]) { if (k === "stocks") throw new Error("rotto"); return put.call(this, k, ...r); };
  a.credits += 1, w.game.touch("agent", a.id);
  const seen: string[] = [];
  saveWorld(w.game, w.world.keep, { server: (x: string) => void seen.push(x), save() {} });
  w.game.store.put = put;
  const price = w.world.keep.stocks.listed().length;
  w.save();
  check("un modulo rotto si segnala, gli altri salvano, e al giro dopo salva anche lui", seen.length === 1 && price > 0 && w.game.store.get("stocks", "state") !== null, seen);
}

// ---- bonifico in transito e riavvio
const banks = [...w.game.nodes.values()].filter((n: any) => n.kind === "bank" && n.accounts?.length) as any[];
const wire = (game: any, who: any, bank: any, to: string, amount: number, opId: string) => {
  const acct = bank.accounts.reduce((x: any, y: any) => (x.balance > y.balance ? x : y));
  game.ops.set(who.id, { id: opId, agentId: who.id, chain: [bank.id], access: "admin", bypass: { firewall: true, proxy: true, monitor: true }, touched: false, grave: false, stolen: 0, hist: [], trace: { active: false, hopTimes: [], progressMs: 0 } });
  return { r: game.transfer(who, acct.number, to, amount), acct };
};
{
  const { r } = wire(w.game, a, banks[0], a.account, 500, "op-orfana");
  check("un bonifico va in transito", r.ok && a.pending.length === 1 && a.pending[0].clearAt === 0, r);
  w.save();
  w = open("mondo.db");
  a = w.game.agents.get(a.id), b = w.game.agents.get(b.id);
  check("dopo il riavvio l'operazione non c'è più, il bonifico sì", w.game.ops.size === 0 && a.pending.length === 1);
  const before = a.credits;
  ahead += 60_000, w.game.tick(250);
  const inc = w.game.incidents.get("op-orfana");
  check("l'indagine si apre da sé e il transito ha una data", inc && a.pending[0]?.clearAt === inc.sweepAt, [inc, a.pending]);
  ahead += 3 * DAY, w.game.tick(250);
  check("alla fine l'indagine si chiude: o arriva tutto o torna tutto indietro", a.pending.length === 0 && (a.credits - before === 500 || w.game.node(banks[0].id).ledger.find((l: any) => l.opId === "op-orfana").reversed), [a.pending, a.credits - before]);
}

// ---- operazione chiusa dall'amministrazione
{
  const bank = w.game.node(banks[0].id);
  a.heistAt = 0;
  const { r } = wire(w.game, a, bank, a.account, 300, "op-chiusa");
  w.game.ops.delete(a.id);
  w.game.adoptPending();
  check("un'operazione chiusa d'autorità non lascia soldi appesi", r.ok && a.pending.every((p: any) => p.clearAt > 0), [r, a.pending]);
}

// ---- storno fra due banche, poi riavvio
{
  const [one, two] = [w.game.node(banks[0].id), w.game.node(banks[1].id)], dest = two.accounts[0];
  const had = dest.balance, { r, acct } = wire(w.game, b, one, dest.number, 400, "op-storno"), from = acct.balance;
  w.save();
  const led = one.ledger.at(-1), back = w.game.reverseTransfer(b, led.id);
  w.game.ops.clear(), w.save();
  const again = open("mondo.db"), d2 = again.game.node(two.id).accounts[0].balance, f2 = again.game.node(one.id).accounts.find((x: any) => x.number === acct.number).balance;
  check("lo storno si salva in tutte e due le banche", r.ok && back.ok && d2 === had && f2 === from + 400, [r, back, had, d2, from, f2]);
  w = again, a = w.game.agents.get(a.id), b = w.game.agents.get(b.id);
}

// ---- conti senza doppioni
{
  for (let i = 0; i < 40; i += 1) w.game.createAgent(`Conto${i}`, "red");
  const l = [...w.game.agents.values()] as any[], keep = l.at(-2).account;
  l.at(-1).account = keep, l.at(-1).createdAt = l.at(-2).createdAt + 5;
  w.game.splitAccounts();
  check("i conti sono tutti diversi, e il numero resta a chi c'era prima", new Set(l.map((x) => x.account)).size === l.length && l.at(-2).account === keep);
}

// ---- guadagni contati una volta
{
  const e0 = a.counters.earned ?? 0, c0 = a.credits, bag = w.world.keep.robot.meOf(a);
  bag.bag.push({ ...bag.bag[0], id: "doppio" });
  const r = w.game.act(a.id, "robot", { cmd: "sell", id: "doppio" });
  check("un credito guadagnato si conta una volta sola", r.ok && a.credits > c0 && a.counters.earned - e0 === a.credits - c0, [r, a.counters.earned - e0, a.credits - c0]);
  const e1 = a.counters.earned, t = w.game.act(a.id, "stock", {}).data.rows.find((x: any) => x.open && !x.have);
  w.game.act(a.id, "stock", { cmd: "buy", id: t.id, n: 5 }), w.game.act(a.id, "stock", { cmd: "sell", id: t.id, n: 5 });
  check("riprendersi il capitale in Borsa non è un guadagno", a.counters.earned === e1, a.counters.earned - e1);
}

// ---- ogni salvataggio salva tutto: anche «salva», «copia» e «cancella» dal pannello, mai i crediti senza quello che hanno comprato
{
  const { installAdmin } = (await import("../server/admin.ts")) as Record<string, any>;
  const { installFaults } = (await import("../server/faults.ts")) as Record<string, any>;
  const g = w.game, faults = installFaults(g);
  installAdmin(g, { sessions: () => [], kick: () => 0, kickIp: () => 0, kickAll: () => 0, save: () => saveWorld(g, w.world.keep, faults), dbPath: join(dir, "mondo.db"), startedAt: 0, adminHandles: new Set(["capo"]), faults });
  const boss: any = g.createStaff("Capo", "staff-1");
  w.save();
  const robot = w.world.keep.robot, save = robot.save, seen: string[] = [];
  for (const cmd of ["save", "snapshot", "remove"] as const) {
    // i soldi stanno in un documento del motore, i pezzi del robot in quello di un modulo
    a.credits -= 7, g.touch("agent", a.id), (robot.save = () => (seen.push(cmd), save()));
    const r = g.act(boss.id, `admin.${cmd}`, cmd === "remove" ? { id: g.createAgent("Via", "red").id, confirm: "Via" } : {});
    const file = cmd === "snapshot" ? String(r.note).replace("copia in ", "") : join(dir, "mondo.db");
    const cr = new Store(file).all("agent").find((x: any) => x.id === a.id) as any;
    check(`«${cmd}» dal pannello scrive anche i moduli`, r.ok && seen.at(-1) === cmd && cr.credits === a.credits, [r, seen, cr?.credits, a.credits]);
  }
  const quiet = console.error;
  console.error = () => {};
  robot.save = () => { throw new Error("rotto"); };
  const bad = g.act(boss.id, "admin.save", {}), copy = g.act(boss.id, "admin.snapshot", {});
  console.error = quiet, robot.save = save;
  check("se un modulo non si salva il pannello lo dice, e non fa una copia a metà", !bad.ok && /robot/.test(bad.error) && !copy.ok && /robot/.test(copy.error), [bad, copy]);
  g.agents.delete(boss.id), g.touch("agent", boss.id), w.save();
}

// ---- un guasto in un angolo del mondo resta in quell'angolo
{
  const g = w.game, seen: string[] = [], strict = g.onFault, said: string[] = [], toast = g.out.toast;
  g.onFault = (where: string) => void seen.push(where);
  g.out.toast = (id: string, text: string) => void said.push(`${id} ${text}`);
  const at = (x: any, node: any, id: string) => { const o: any = { id, agentId: x.id, chain: ["r-sable", node.id], access: "user", tasks: [], bypass: {}, touched: false, grave: false, stolen: 0, hist: [], connectedAt: Date.now(), frozenUntil: 0, boostUntil: 0, guard: 1, trace: { active: true, hopTimes: [9e8, 9e8], progressMs: 0 } }; g.ops.set(x.id, o); return o; };
  const sick = at(a, banks[0], "op-malata"), well = at(b, banks[1], "op-sana");
  const rate = g.traceRate, due = a.credits;
  // com'è successo davvero: una multa già presa, e il guasto subito dopo
  g.traceRate = function (op: any, x: any) { if (op === sick) { x.credits -= 100; throw new Error("rotto"); } return rate.call(this, op, x); };
  g.meta.lastPulse = 0;
  for (let i = 0; i < 20; i += 1) ahead += 250, g.tick(250);
  g.traceRate = rate;
  check("un'operazione rotta si chiude al primo guasto, e quello che fa prima di rompersi non si ripete", seen.length === 1 && !g.ops.has(a.id) && due - a.credits === 100, [seen, due - a.credits]);
  check("chi la stava usando lo sa", said.some((x) => x.startsWith(a.id) && /guasto del Reticolo/.test(x)), said);
  check("le operazioni degli altri vanno avanti", g.ops.get(b.id) === well && well.trace.progressMs > 0, well.trace);
  check("e il battito del mondo anche", g.meta.lastPulse > 0, g.meta.lastPulse);
  g.ops.clear();

  // anche se si rompe la chiusura stessa
  seen.length = 0;
  const again = at(a, banks[0], "op-peggio"), end = g.endOp;
  g.traceRate = () => { throw new Error("rotto"); };
  g.endOp = () => { throw new Error("rotto anche qui"); };
  g.tick(250), g.tick(250);
  g.traceRate = rate, g.endOp = end;
  check("un'operazione che non si riesce nemmeno a chiudere si toglie lo stesso", seen.length === 2 && g.ops.get(a.id) !== again && !g.ops.has(a.id), seen);

  // un nodo e un contratto guasti, e quelli dopo
  seen.length = 0;
  const [bad, good] = [...g.nodes.values()].filter((n: any) => n.kind !== "gateway").slice(0, 2) as any[], logs = bad.logs;
  bad.logs = null, good.offlineUntil = 1, g.meta.lastDecay = 0;
  g.tick(250);
  bad.logs = logs;
  check("un nodo guasto non ferma quelli dopo", seen.length === 1 && good.offlineUntil === 0, [seen, good.offlineUntil]);
  seen.length = 0;
  const pulse = g.pulse, board = g.fillBoard;
  let filled = 0;
  g.pulse = () => { throw new Error("rotto"); }, g.fillBoard = () => void (filled += 1), g.meta.lastPulse = 0;
  g.tick(250);
  g.pulse = pulse, g.fillBoard = board;
  check("un pezzo del battito che si rompe non ferma i seguenti", seen.length === 1 && filled === 1, [seen, filled]);

  // il colpo in squadra: si paga una volta sola anche se si rompe mentre paga
  seen.length = 0;
  g.online.add(a.id), g.online.add(b.id);
  a.xp = Math.max(a.xp, 5000);
  const made = g.act(a.id, "heist", { cmd: "open", tier: 0 }), go = g.act(a.id, "heist", { cmd: "start" });
  const heat = g.addHeat;
  let ends = 0;
  // il calore arriva subito dopo i soldi: rompersi lì vuol dire aver già pagato
  g.addHeat = function (x: any, n: number, why: string) { if (!/^un colpo/.test(why)) return heat.call(this, x, n, why); ends += 1; throw new Error("rotto"); };
  // chi non sceglie mai viene sostituito, e a fine lavoro non è pagato: qui sceglie sempre
  for (let i = 0; i < 4 * 60 * 20 && w.world.heist.live(a.id); i += 1) g.act(a.id, "heist", { cmd: "pick", path: 0 }), (ahead += 250), g.tick(250);
  for (let i = 0; i < 8; i += 1) ahead += 250, g.tick(250);
  g.addHeat = heat;
  check("un colpo in squadra che si rompe mentre paga si scioglie, e non paga due volte", made.ok && go.ok && ends === 1 && !w.world.heist.live(a.id) && seen.length === 1, [made, go, ends, seen]);
  g.online.delete(a.id), g.online.delete(b.id);

  // un viaggio guasto non lascia per strada gli altri
  seen.length = 0;
  const { state: road } = w.world.travel, past = Date.now() - 1000;
  const trip = (slots: unknown) => ({ line: "x", kind: "treno", style: "rapido", name: "Prova", cls: "seconda", paid: 0, seed: 1, start: past - 1000, legs: [{ from: "Milano", to: "Roma", dep: past - 1000, arr: past }], pax: [], slots, sights: [], log: [], did: [], hailed: [], dist: 4 });
  road.trip[a.id] = trip(null), road.trip[b.id] = trip([]);
  w.world.travel.tick();
  check("un viaggio guasto non lascia per strada gli altri", seen.length === 1 && Boolean(road.trip[a.id]) && !road.trip[b.id] && road.at[b.id] === "Roma", [seen, Object.keys(road.trip), road.at[b.id]]);
  delete road.trip[a.id];
  g.onFault = strict, g.out.toast = toast;
}

// ---- quanto può chiedere una persona sola
{
  const { Bucket, Lanes, Work } = (await import("../server/limits.ts")) as Record<string, any>;
  let t = 0;
  const k = new Bucket({ max: 10, perSec: 2 }, () => t);
  let n = 0;
  while (k.take("x")) n += 1;
  check("la scorta finisce, e ognuno ha la sua", n === 10 && !k.take("x") && k.take("y"), n);
  t = 1000;
  check("si riforma col tempo", k.take("x") && k.take("x") && !k.take("x"));
  k.spend("x", 500), (t += 5000);
  const debt = k.left("x");
  t += 60_000;
  check("un debito ha un fondo, e chi ha di nuovo tutto si dimentica", debt === 0 && k.left("x") === 10 && (k.sweep(), k.size === 0), [debt, k.left("x"), k.size]);
  // le file: uno a testa per giro, nell'ordine in cui sono arrivati, e una che si rompe non ferma le altre
  const later: (() => void)[] = [], did: string[] = [], lanes = new Lanes((f: () => void) => void later.push(f)), oops = console.error;
  console.error = () => {};
  for (let i = 0; i < 4; i += 1) lanes.add("casa", () => { did.push(`casa${i}`); if (i === 1) throw new Error("rotto"); });
  lanes.add("altrove", () => did.push("altrove"));
  const once = later.length;
  later.shift()!();
  const first = did.join(" ");
  while (later.length) later.shift()!();
  lanes.add("casa", () => did.push("dopo")), later.shift()!();
  console.error = oops;
  check("chi ha una fila lunga non fa aspettare gli altri, e niente si perde", once === 1 && first === "casa0 altrove" && did.join(" ") === "casa0 altrove casa1 casa2 casa3 dopo", [once, first, did]);
  // il conto del processore: per handle e per indirizzo, con un tetto a quanto pesa una volta sola
  let cpu = 0;
  const work = new Work(() => cpu, () => t), bill = (id: string, ip: string, ms: number) => work.bill(id, ip, () => void (cpu += ms));
  bill("tizio", "casa", 5000);
  check("una sola azione lentissima non lascia fuori nessuno", !work.tired("tizio", "casa"));
  let turns = 1;
  while (!work.tired("tizio", "casa") && turns < 1000) bill("tizio", "casa", 20), (turns += 1);
  check("tante azioni pesanti sì: si ferma chi le chiede, non chi gli sta accanto", turns > 20 && turns < 100 && !work.tired("caio", "casa") && !work.tired("caio", "altrove"), turns);
  for (let i = 0; i < 60; i += 1) bill(`conto${i % 6}`, "casa", 20);
  check("con tanti handle dallo stesso indirizzo si ferma l'indirizzo, e gli altri giocano", work.tired("caio", "casa") && work.tired(null, "casa") && !work.tired("caio", "altrove"));
  t += 4000;
  check("dopo qualche secondo si rientra", !work.tired("tizio", "casa") && !work.tired("caio", "casa"));
  try { work.bill("rotto", "x", () => { cpu += 100; throw new Error("rotto"); }); } catch { /* atteso */ }
  for (let i = 0; i < 9; i += 1) bill("rotto", "x", 100);
  check("si conta anche un'azione che si rompe", work.tired("rotto", "x"));
}

// ---- il robot prima di accenderlo
{
  const m = w.world.keep.robot.meOf(b);
  const slots = (x: any) => new Set(x.bag.map((p: any) => PARTS[p.part].slot)).size;
  const tries = [...m.bag].map((p: any) => w.game.act(b.id, "robot", { cmd: "sell", id: p.id }).ok);
  check("l'unico pezzo per un posto non si vende finché il robot è spento", tries.includes(false) && slots(m) === SLOT_IDS.length, [tries, slots(m)]);
  m.bag.splice(0, 3), w.game.store.put("robot", b.id, m);
  w.save();
  w = open("mondo.db"), a = w.game.agents.get(a.id), b = w.game.agents.get(b.id);
  const n = w.world.keep.robot.meOf(b);
  check("chi li aveva già venduti li ritrova", slots(n) === SLOT_IDS.length && new Set(n.bag.map((p: any) => p.id)).size === n.bag.length, n.bag);
}

// ---- la Lega: chi torna tardi non trova una classifica diversa
{
  const rob = w.world.keep.robot;
  for (const x of [a, b]) {
    const m = rob.meOf(x);
    for (const p of [...m.bag]) w.game.act(x.id, "robot", { cmd: "mount", id: p.id });
    const r = w.game.act(x.id, "robot", { cmd: "wake", name: `Latta${x.handle}` });
    if (!m.open) check("il robot si accende", false, r);
  }
  const ma = rob.meOf(a), mb = rob.meOf(b);
  ma.pts = 9000, mb.pts = 8000;
  const wins = (x: any) => x.counters["ro:champion"] ?? 0;
  ahead += 7 * DAY;
  w.game.act(a.id, "robot", { cmd: "view" });
  ahead += 7 * DAY;
  w.game.act(b.id, "robot", { cmd: "view" });
  check("una settimana ha un solo primo posto, anche per chi torna dopo", wins(a) === 1 && wins(b) === 0 && mb.last === 2, [wins(a), wins(b), ma.last, mb.last]);
}

// ---- archivio pieno, contratti scaduti
{
  const file = (key: string, size: number) => ({ key, name: `${key}.dat`, size, value: 100, nodeId: banks[0].id, fileId: key, at: Date.now() });
  const cap = w.game.storageMax(a);
  a.storage = [file("uno", cap)];
  const put = w.game.listFile(a, "uno", 500), l: any = [...w.game.listings.values()].find((x: any) => x.sellerId === a.id);
  a.storage = [file("due", cap)];
  const no = w.game.unlist(a, l.id);
  l.expiresAt = Date.now() - 1;
  w.game.tick(250);
  check("un file ritirato o invenduto non sfonda l'archivio, e non si perde", put.ok && !no.ok && a.storage.length === 1 && w.game.listings.has(l.id) && l.expiresAt > Date.now(), [put, no]);
  a.storage = [];
  check("con il posto libero si ritira", w.game.unlist(a, l.id).ok && a.storage.length === 1);
  const m: any = [...w.game.missions.values()].find((x: any) => x.status === "open" && x.faction === a.faction && !x.ownerId);
  if (m) {
    m.expiresAt = Date.now() - 1, m.minXp = 0;
    const t = w.game.take(a, m.id);
    m.status = "taken", m.takenBy = a.id;
    check("un contratto scaduto non si prende e non si consegna", !t.ok && /scaduto/.test(t.error) && /scaduto/.test(w.game.deliver(a, m.id, null).error ?? ""), t);
  } else check("c'è un contratto da provare", false);
}

// ---- nomi che ogni oggetto ha di suo («constructor»): non sono comandi, né scocche, né regioni
{
  w.game.clockForce = "giorno";
  a.credits = 50_000;
  const rf = (cmd: string, p: any = {}) => w.game.act(a.id, "radio", { cmd, ...p });
  const odd = ["constructor", "toString", "__proto__", "hasOwnProperty"];
  const key = rf("view").data?.nets?.[0]?.key ?? "x";
  const passed = odd.flatMap((x) => [rf("net", { key, act: x }), rf("buy", { what: x }), rf("rec", { band: x, demod: x, filter: 1, gain: 0.5, track: [], start: Date.now() }), w.game.act(a.id, "travel", { cmd: "buy", cls: x })]).filter((r: any) => r?.ok);
  rf("set", { skin: "constructor", body: "toString" });
  const me = w.game.act(a.id, "radio", { cmd: "view" }).data;
  check("un nome qualunque non passa per un comando", passed.length === 0, passed);
  check("e non rovina né la batteria né la radio", !/constructor|toString|null,"max"/.test(JSON.stringify(me?.gear ?? {})), me?.gear);
}

// ---- da dove si arriva: con IPv6 si conta la rete, non l'indirizzo
{
  const { netOf } = await import("../server/limits.ts");
  const t: [string, string][] = [["203.0.113.7", "203.0.113.7"], ["::ffff:203.0.113.7", "203.0.113.7"], ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2::/64"], ["2001:0DB8:0001:0002::1", "2001:db8:1:2::/64"], ["2001:db8::1", "2001:db8:0:0::/64"], ["fe80::1%eth0", "fe80:0:0:0::/64"], ["::1", "0:0:0:0::/64"], ["?", "?"]];
  check("gli indirizzi della stessa casa contano per uno", t.every(([x, y]) => netOf(x) === y), t.map(([x]) => netOf(x)));
}

// ---- la Borsa: un margine solo
{
  w.game.clockForce = "giorno";
  const rows = w.game.act(b.id, "stock", {}).data.rows.filter((r: any) => r.open);
  b.credits = Math.ceil(rows[0].price * 100 * 0.5) + 5;
  const one = w.game.act(b.id, "stock", { cmd: "sell", id: rows[0].id, n: 100 }), two = w.game.act(b.id, "stock", { cmd: "sell", id: rows[1].id, n: 100 });
  check("lo stesso credito non garantisce due scoperti", one.ok && !two.ok, [one.error, two.error]);
  for (let i = 0; i < 6; i += 1) w.world.keep.stocks.push(w.game.node(rows[0].id), 0.1);
  for (const f of w.game.onPulse) f();
  check("se il conto non regge più, il banco chiude e non si va sotto zero", !Object.values(b.stocks).some((p: any) => p.n < 0) && b.credits >= 0, [b.stocks, b.credits]);
}

// ---- le sfide aperte
{
  a.credits = 5000, b.credits = 5000, a.xp = b.xp = 500;
  const c0 = a.credits, r = w.game.act(a.id, "duelOffer", { handle: b.handle, stake: 500 });
  if (r.ok) {
    w.save();
    const again = open("mondo.db"), a2 = again.game.agents.get(a.id);
    check("un riavvio restituisce la posta di una sfida aperta", a.credits < c0 && a2.credits === c0, [a.credits, a2.credits]);
    again.save();
    const e = a.counters.earned ?? 0;
    check("ritirare una sfida non è un guadagno", w.game.act(a.id, "duelDecline", {}).ok && (a.counters.earned ?? 0) === e);
    check("e la restituisce una volta sola", open("mondo.db").game.agents.get(a.id).credits === c0);
  } else check("una sfida si lancia", false, r);
}

// ---- le scorciatoie per andare più veloci non cambiano il risultato
{
  const g = w.game, blues = Array.from({ length: 6 }, (_, i) => g.createAgent(`Guardia${i}`, "blue")), ids = [...g.nodes.keys()].slice(0, 40), t = Date.now();
  blues.forEach((x: any, i: number) => { if (i % 3) g.online.add(x.id); else if (i) x.analystUntil = t + 9e5; x.presiding = ids.filter((_, k) => (k + i) % 4 === 0).flatMap((nodeId) => [{ nodeId, until: t + 9e5 }, { nodeId, until: t + 8e5 }]).concat({ nodeId: ids[1]!, until: t - 1 }); });
  const by = g.wardensByNode(), same = [...g.nodes.keys()].every((id) => JSON.stringify((by.get(id) ?? []).map((x: any) => x.id)) === JSON.stringify(g.wardensOf(id).map((x: any) => x.id)));
  check("chi presidia i nodi: tutto insieme o uno per uno è lo stesso", same && by.size > 10, by.size);
  blues.forEach((x: any) => g.online.delete(x.id));
  const den = () => g.stateFor(b.id, false).den, one = den(), two = den();
  one.plan.cells[0] = "rovinata";
  check("la pianta di serie è sempre la stessa, e nessuno può rovinarla", JSON.stringify(two) === JSON.stringify(den()) && den().plan.cells[0] !== "rovinata");
  const was = b.hw.shield, small = JSON.stringify(den().plan);
  b.hw.shield = was + 3;
  const big = JSON.stringify(den().plan);
  b.hw.shield = was;
  check("se cambiano le Difese cambia anche la pianta, e torna com'era", big !== small && JSON.stringify(den().plan) === small);
}

// ---- Ringroad: si urta dove si è disegnati
{
  let early = 0, ran = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const s = start("ringroad", seed);
    for (let i = 0; i < 1500 && !s.over; i += 1) {
      const hop = s.hop, lives = s.lives;
      step("ringroad", s, i % 23 === 22 ? 4 : 0);
      ran += 1;
      if (s.lives < lives && s.row > 4 && s.hop > 4 && hop === 0) {
        const l = laneOf(s.level, s.row - s.hy);
        let hit = false;
        if (l && laneX) for (let q = 0; q < l.n; q += 1) { const x = laneX(l, q, s.t); if (s.x + 60 > x && s.x - 60 < x + l.len * 16) hit = true; }
        if (!hit) early += 1;
      }
    }
  }
  check(`Ringroad: nessun urto nella corsia dove non si è ancora arrivati (${ran} passi)`, ran > 1000 && early === 0, early);
}

// ---- all'avvio i conti lunghi si fanno a bocconi
{
  const q = open("caldo.db"), g = q.game, all = g.warm.length;
  const more = g.warmUp(0.001); // un millesimo di niente: un passo solo
  check("i conti lunghi si preparano un pezzetto alla volta", all > 50 && more && g.warm.length === all - 1, [all, g.warm.length]);
  g.warm.unshift(() => { throw new Error("storto"); });
  let told = 0;
  g.onFault = () => (told += 1);
  while (g.warmUp(50));
  check("uno che si rompe si segna e non ferma gli altri", g.warm.length === 0 && told === 1, [g.warm.length, told]);
}

// ---- una commissione scade sempre, e quello che è scaduto se ne va
{
  const q = open("scaduti.db"), g = q.game, x: any = g.createAgent("Committente", "red");
  x.credits = 50_000, x.xp = 9000;
  const node = [...g.nodes.values()].find((n: any) => n.kind !== "relay" && n.kind !== "gateway" && !n.inner) as any;
  const jobs = ["x", null, "NaN", 1e9, -4].map((hours) => { const had = new Set(g.missions.keys()); const r = g.postBounty(x, { type: "locate", audience: "red", target: "NYX", reward: 1000, hours }); const m: any = [...g.missions.values()].find((y: any) => !had.has(y.id) && y.postedBy === x.id); if (m) m.status = "done"; return r.ok ? (m.expiresAt - Date.now()) / 3_600_000 : null; }).filter((h) => h !== null) as number[];
  check("qualunque cosa si scriva nelle ore, la taglia scade entro un giorno", jobs.length >= 3 && jobs.every((h) => h > 0.9 && h < 24.1), jobs);
  const old = Date.now() - 1000, late = Date.now() + 3_600_000;
  node.badges = [{ agentId: x.id, until: old }, { agentId: x.id, until: late }], node.bioSwap = [{ agentId: x.id, until: old }];
  x.fenced = { vecchio: Date.now() - 9 * 3_600_000, nuovo: Date.now() };
  ahead += 61_000;
  for (let i = 0; i < 3; i += 1) g.tick(250);
  check("badge, impronte e vendite scadute non restano nel salvataggio", node.badges.length === 1 && node.badges[0].until === late && !node.bioSwap.length && Object.keys(x.fenced).join() === "nuovo", [node.badges, node.bioSwap, x.fenced]);
}

// ---- la sfida della settimana: rimetterla a posto non cancella gli sbagli
{
  const q = open("sfide.db"), g = q.game, x: any = g.createAgent("Sfidante", "red");
  x.credits = 5000, x.xp = 9000;
  const bench = (p: object) => g.act(x.id, "bench", p), agency = (p: object) => g.act(x.id, "agency", p);
  bench({ cmd: "week" });
  const mine = () => q.world.keep && (bench({ cmd: "view" }).data.view ?? bench({ cmd: "view" }).data);
  const j0 = mine().jobs.find((j: any) => j.week);
  check("la sfida del banco si prende", j0?.unit?.id !== undefined);
  bench({ cmd: "drop", id: j0.id });
  const gone = !mine().jobs.some((j: any) => j.week), r = bench({ cmd: "week" }), j1 = mine().jobs.find((j: any) => j.week);
  check("rimessa nella scatola e ripresa, è la stessa e non una nuova", gone && r.ok && j1?.id === j0.id && j1.unit.id === j0.unit.id, [gone, r.ok, j0.id, j1?.id]);
  agency({ cmd: "cold" });
  const cold = () => (agency({ cmd: "view" }).data.view ?? agency({ cmd: "view" }).data).cases.find((c: any) => c.cold);
  const c0 = cold();
  agency({ cmd: "drop", case: c0.id });
  const none = !cold(), again = agency({ cmd: "cold" }), c1 = cold();
  check("anche il caso freddo si riapre com'era", none && again.ok && c1?.id === c0.id, [none, again.ok, c0.id, c1?.id]);
}

// ---- una trasmissione si copia dal primo secondo, e fino a un minuto dopo la fine
{
  const g = open("onda.db").game, x: any = g.createAgent("Ascoltatore", "red"), clock = Date.now;
  x.credits = 5000, x.xp = 9000;
  const orbit = (t: number, p: object) => { Date.now = () => t; try { return g.act(x.id, "orbit", p); } finally { Date.now = clock; } };
  const q = airing("marea", clock()), from = q.from + 2 * 3600_000, end = from + SHOW_MIN * 60_000, got: boolean[] = [];
  for (const [i, late] of [[0, 5_000 - SHOW_MIN * 60_000], [1, 30_000], [2, 90_000]] as const) {
    const day = i * 2 * 3600_000, heard = orbit(from + day + 4_000, { cmd: "listen", id: "marea" });
    got.push(orbit(end + day + late, { cmd: "copy", id: "marea", groups: heard.data?.groups }).ok);
  }
  check("una trasmissione si copia dal primo secondo e fino a un minuto dopo la fine", got.join() === "true,true,false", got);
}

// ---- le carte di Oggi portano sulla sotto-scheda giusta: la pagina arriva dopo, e deve sapere che cosa le è stato chiesto
{
  const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const deck = read("client/src/views/Deck.tsx"), today = read("client/src/views/Today.tsx"), own: Record<string, string> = { radio: "radioWanted", site: "siteWanted", photo: "photoWanted", people: "peopleWanted" };
  const bad = [...new Set([...read("server/today.ts").matchAll(/view: "(\w+)", tab: "([a-z]+)/g)].map((m) => `${m[1]}:${m[2]}`))].filter((k) => {
    const [view, tab] = k.split(":") as [string, string], file = deck.match(new RegExp(`${view}: later\\(\\(\\) => import\\("\\./(\\w+\\.tsx)"`))?.[1];
    if (!file) return true;
    const page = read(`client/src/views/${file}`);
    return own[view] ? !page.includes(own[view]) : !page.includes(`askedOf("${view}")`) || !new RegExp(`\\b${tab}\\b`).test(page);
  });
  check("ogni carta di Oggi trova la sua sotto-scheda", !bad.length && today.includes("openAt(ctx, view as ViewId, tab)"), bad);
}

// ---- il segno della tastiera sta dentro i pulsanti: fuori lo taglierebbero gli angoli (clip-path)
{
  const css = readFileSync(new URL("../client/src/styles.css", import.meta.url), "utf8");
  const inside = [...css.matchAll(/^:where\([^{]*\):focus-visible \{([^}]*)\}/gm)].map((m) => Number(m[1]!.match(/outline-offset: (-?\d+)px/)?.[1])).filter((n) => !Number.isNaN(n));
  check("il segno della tastiera sta dentro i pulsanti", inside.length === 2 && inside.every((n) => n < 0) && /:where\(\.btn, [^)]*\):focus-visible \{\s*outline-offset: -4px/.test(css), inside);
}

rmSync(dir, { recursive: true, force: true });
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nTutto a posto");
process.exit(fails.length ? 1 : 0);
