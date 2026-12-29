// Prova a caso: quattro giocatori mandano al motore ogni azione del gioco con parametri veri, sbagliati e ostili, e dopo
// ogni azione si controlla che il mondo sia ancora sano (crediti interi, finiti e mai negativi, stato serializzabile,
// nessun errore interno, nessuna azione lenta, nessun prototipo inquinato). Motore in memoria, orologio finto, seme fisso.
// Uso: node scripts/fuzz.ts [seme] [azioni] [giorni]     (predefiniti: 1, 20000, 0; esce con 1 se trova qualcosa)
// Con i giorni diventa il collaudo del mondo (scripts/collaudo.ts): fra un'azione e l'altra passa il tempo vero, a ogni ora
// simulata si aprono tutte le pagine del gioco in italiano e in inglese, a ogni giorno si salva e si pesa lo stato di ogni sistema.
import { tempDir } from "./temp-dir.ts";
import type { FeedView } from "../shared/photo.ts";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const seed = Number(process.argv[2] ?? 1);
const steps = Number(process.argv[3] ?? 20000);
const days = Number(process.argv[4] ?? 0);
delete process.env.AETHER_DEV; // come in produzione: niente comandi di prova
let rs = seed * 2654435761;
const rnd = () => {
  rs = (rs + 0x6d2b79f5) | 0;
  let x = Math.imul(rs ^ (rs >>> 15), 1 | rs);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
Math.random = rnd;
const pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]!;
let fake = Date.now();
Date.now = () => fake;

const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
const { tour } = await import("./giro.ts");
const { SHOPS, SHOP_KINDS, GIFTS, cabsOf, shopsOf } = await import("../shared/shops.ts");
const { PIECES, WORK_IDS } = await import("../shared/block.ts");
const { FAVORS } = await import("../server/block-text.ts");
const { KEY_IDS, SIGHTS } = await import("../shared/travel.ts");
const { HEAD, SCENES, STOPS } = await import("../server/travel-text.ts");
const { DRESS_IDS, TOOL_IDS } = await import("../shared/site.ts");
const AG = await import("../shared/agency.ts");
const OA = await import("../shared/onair.ts");
const CE = await import("../shared/calls.ts");
const TB = await import("../shared/court.ts");
const ID = await import("../shared/alias.ts");
const SK = await import("../shared/sky.ts");
const OB = await import("../shared/orbit.ts");
const RO = await import("../shared/robot.ts");
const NU = await import("../shared/numbers.ts");
const SL = await import("../shared/slow.ts");
const TF = await import("../shared/traffic.ts");
const SA = await import("../shared/sala.ts");
const LM = await import("../shared/lamps.ts");
const RG = await import("../shared/ledger.ts");
const FG = await import("../shared/van.ts");
const LG = await import("../shared/loners.ts");
const { tailBot, stakePlan } = await import("../shared/agency-play.ts");
const { FAULT_IDS, FIXES, GEAR_IDS, MODELS, NAMES, PART_IDS, SETUP, SET_KEYS, SHELL_IDS, STICKER_IDS, LED_IDS, TOOL_IDS: BENCH_TOOLS, modelById } = await import("../shared/bench.ts");
const { CASE_IDS, FEEDS, FILM_IDS, LEAK_IDS, LIES, TAG_IDS } = await import("../shared/photo.ts");
const { MSGS } = await import("../server/photo-text.ts");
const { DEVICES, FOXES, POCKETS, SIGNALS, VANS } = await import("../server/radio-text.ts");
const { ANT_IDS, BAND_IDS, DEMOD_IDS, NET_ACTS, REC_N, SKINS } = await import("../shared/radio.ts");
const { CABS, Tape, start, step } = await import("../shared/arcade.ts");
const { bot: player } = await import("../shared/arcade-bots.ts");
const { deptOf } = await import("../server/place-text.ts");
const { RESIDENTS } = await import("../server/crowd-gen.ts");
const { HOW } = await import("../shared/crowd.ts");
const { autoPlan } = await import("../shared/rooms.ts");

const dir = tempDir("aether-fuzz-");
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
const world = installWorld(game, () => {});
const { zones, bbs, orgs, stocks, den, crowd, places, shops, block, travel, radio, site, photo, bench, agency, onair, calls, van, loners, court, alias, ledger, sky, orbit, robot, numbers, slow: scans, traffic, sala, away } = world;

// ---- i nomi di azioni e comandi si leggono dal codice: un'azione nuova entra nella prova da sola
const src = readdirSync("server").filter((f) => f.endsWith(".ts") && !["admin.ts", "main.ts", "world.ts"].includes(f)).map((f) => readFileSync(join("server", f), "utf8"));
const words = new Set<string>();
for (const t of src) for (const m of t.matchAll(/(?:case |[!=]== )"([A-Za-z]+)"/g)) words.add(m[1]!);
const gameSrc = readFileSync("server/game.ts", "utf8");
const inner = gameSrc.slice(gameSrc.indexOf("  actInner("), gameSrc.indexOf("  homeX("));
const core = [...inner.matchAll(/case "([A-Za-z]+)":/g)].map((m) => m[1]!).filter((x) => x !== "devGrant");
const soc = [...readFileSync("server/social.ts", "utf8").matchAll(/case "([A-Za-z]+)":/g)].map((m) => m[1]!);
const mods = ["air", "air", "sala", "sala", "sala", "sala", "sala", "sala", "sala", "traffic", "traffic", "traffic", "traffic", "traffic", "traffic", "traffic", "slow", "slow", "slow", "slow", "slow", "slow", "numbers", "numbers", "numbers", "numbers", "numbers", "numbers", "robot", "robot", "robot", "robot", "robot", "robot", "orbit", "orbit", "orbit", "orbit", "orbit", "sky", "sky", "sky", "sky", "ledger", "ledger", "ledger", "alias", "alias", "alias", "alias", "court", "court", "court", "court", "bbs", "mw", "life", "world", "cit", "stock", "front", "fenceMarket", "intel", "law", "black", "scars", "surprise", "domino", "nemesis", "turf", "longop", "leak", "scope", "zone", "den", "crowd", "place", "shop", "block", "travel", "radio", "site", "site", "photo", "photo", "bench", "bench", "bench", "agency", "agency", "agency", "onair", "onair", "onair", "calls", "calls", "calls", "calls", "van", "van", "van", "van", "lone", "lone", "today"];
const actions = [...core, ...soc, ...mods, ...mods];
const cmds = [...words];
const crowdCmds = ["now", "pulse", "street", "node", "who", "talk", "talk", "drink", "intro", "hand", "plan", "go", "story", "story"];
const placeCmds = ["view", "odd", "way", "pull", "pull", "pull", "pull", "read", "read", "find", "find", "day", "days", "dev"];
const shopCmds = ["view", "deal", "deal", "deal", "buy", "buy", "bag", "give", "give", "play", "play", "tape", "score", "dev"];
const blockCmds = ["view", "view", "help", "help", "help", "wall", "wall", "rest", "work", "work", "look", "buy", "buy", "use", "vote", "sway", "sway", "dev"];
const travelCmds = ["view", "go", "go", "go", "card", "card", "card", "card", "talk", "talk", "treat", "roam", "look", "look", "off", "hail", "take", "take", "deliver", "drop", "implant", "route", "dev", "dev"];
const radioCmds = ["view", "rec", "rec", "decode", "decode", "clone", "use", "use", "drop", "net", "net", "net", "word", "word", "device", "device", "tell", "bridge", "pair", "hop", "pocket", "fox", "fox", "fox", "job", "quit", "report", "exam", "cq", "numbers", "scan", "dossier", "buy", "van", "set", "dev", "dev", "dev"];
const siteIn = ["act", "act", "act", "act", "act", "move", "move", "move", "wait", "pad", "pad", "tool", "tool", "send", "grab", "grab", "dev", "quit"];
const siteOut = ["view", "scout", "enter", "enter", "enter", "job", "job", "buy", "wear", "fate", "judge", "report", "close", "drop", "dev"];
// il banco: soprattutto mani negli apparecchi, poi il resto della bottega
const agencyCmds = ["view", "file", "take", "take", "take", "cold", "coffee", "gear", "setup", "sign", "study", "name", "fate", "fate", "chore", "chore", "choreEnd", "choreEnd", "drop", "cross", "link", "link", "link", "link", "link", "link", "report", "scena", "scena", "spot", "spot", "spot", "leave", "lead", "step", "step", "step", "step", "step", "tailEnd", "tailEnd", "stakeEnd", "stakeEnd", "dev", "dev"];
const onairCmds = ["view", "discs", "open", "open", "sign", "raid", "raid", "cell", "cell", "fill", "fill", "copy", "power", "power", "prudence", "move", "decoy", "lookout", "kit", "short", "relay", "setup", "box", "check", "check", "prepare", "prepare", "prepare", "letter", "letter", "letter", "guest", "guest", "disc", "disc", "rival", "rival", "live", "live", "liveEnd", "liveEnd", "liveQuit"];
const vanCmds = ["view", "open", "drive", "drive", "drive", "driveEnd", "driveEnd", "driveQuit", "easy", "easy", "easy", "card", "card", "tow", "job", "job", "job", "fuel", "fuel", "fix", "wash", "paint", "sign", "name", "buyMod", "buyMod", "place", "place", "pull", "buyVan", "switch", "stake", "stake", "stake"];
const loneCmds = ["view", "buy", "sub", "read", "lead", "air", "ana", "ad", "ad", "knock", "knock", "topic", "topic", "sell", "sell", "job", "sheet", "proof", "hint", "dun", "dun", "dun", "trick"];
const aliasCmds = ["view", "close", "double", "tell", "notes", "volto", "buy", "buy", "reroll", "new", "new", "new", "wear", "burn", "habit", "docs", "guise", "guise", "retire", "fix", "fix", "out", "out", "out", "out", "invite", "invite", "note", "leave", "boh"];
const courtCmds = ["view", "suit", "duty", "memo", "memo", "take", "take", "take", "prep", "prep", "prep", "prep", "start", "start", "start", "start", "pick", "plea", "plea", "appealCase", "close", "close", "quit", "next", "pass", "power", "boh"];
const callsCmds = ["view", "open", "easy", "dial", "dial", "dial", "say", "say", "say", "say", "say", "say", "fact", "fact", "ask", "ask", "ask", "hint", "bye", "ring", "ring", "ring", "tap", "tap", "learn", "kit", "setup", "shift", "shift", "shiftEnd", "shiftEnd", "shiftQuit"];
const benchCmds = ["view", "take", "take", "take", "drop", "week", "buy", "buy", "haggle", "dump", "sell", "sell", "give", "scrap", "use", "tool", "gear", "part", "part", "setup", "sign", "paint", "mod", "thing", "power", "power", "drain", "heat", "look", "look", "probe", "probe", "probe", "fix", "fix", "fix", "fix", "close", "close", "close"];
const phoneCmds = ["view", "feed", "feed", "who", "post", "like", "like", "say", "say", "follow", "look", "look", "accuse", "decide", "decide", "cam", "shoot", "shoot", "shoot", "caps", "hang", "hang", "unhang", "drop", "give", "enter", "solve", "solve", "help", "answer", "answer", "answer", "read", "load", "buy", "dev"];
const towns = [...new Set(RESIDENTS.map((r) => r.city))];
let run = null as { id: string; seed: number; cab: string } | null;
const denCmds = ["enter", "go", "go", "go", "probe", "leave", "save", "seen"];

const players = ["fuzzA", "fuzzB", "fuzzC", "fuzzD"].map((h, i) => game.createAgent(h, i % 2 ? "blue" : "red", undefined, true));
const refill = (a: (typeof players)[number]) => {
  a.credits = 50000;
  a.xp = 9000;
  a.heat = 5;
  a.jailUntil = 0;
  a.charges = [];
  Object.assign(a.tools, { proxy: 3, firewall: 3, breaker: 3, monbypass: 3, decrypt: 3, logdel: 3, tracker: 3, wardialer: 3, dict: 3, worm: 3, bdkit: 3, patch: 3, honeypot: 3 });
  Object.assign(a.hw, { cpu: 5, modem: 5, memory: 5, shield: 4 });
  for (let i = 0; i < 4; i += 1) game.giveItem(a, game.rollItem([1, 1, 1, 1]));
};
players.forEach(refill);
const nodes = [...game.nodes.values()];
const relays = nodes.filter((n) => n.kind === "relay").map((n) => n.id);
const offices = nodes.filter((n) => !["relay", "home", "gateway", "registry", "market", "transit"].includes(n.kind) && !n.hidden && !n.inner && deptOf(n));
for (const a of players) (a.knownNodes = nodes.slice(0, 200).map((n) => n.id)), game.online.add(a.id);

const nasty: unknown[] = [null, undefined, "", " ", 0, -1, 1, 0.5, 1e308, -1e308, NaN, Infinity, "NaN", "1e999", "-5", true, [], {}, [null], { toString: 1 }, { a: 1 }, "__proto__", "constructor", "toString", "hasOwnProperty", "a".repeat(5000), "\u0000", "<b>x</b>", "💥", "%s", 2 ** 53];
const nums: unknown[] = [1, 2, 3, 5, 10, 50, 100, 250, 500, 1000, 5000, 0.5, 1.7, 100.25, -100, -0.5];
const keys = ["id", "key", "cmd", "nodeId", "handle", "amount", "price", "reward", "hours", "n", "tool", "hw", "missionId", "answer", "fileId", "password", "chain", "targetIp", "region", "act", "cell", "from", "to", "zone", "bbs", "thread", "area", "text", "title", "name", "body", "goal", "conds", "stake", "choice", "use", "gang", "pid", "query", "q", "recordId", "field", "value", "index", "opId", "city", "code", "mods", "door", "good", "arg", "params", "tag", "motto", "slot", "kind", "file", "pass", "desc", "need", "job", "target", "p"];
const real = (k: string, a: (typeof players)[number]): unknown => {
  const op = game.ops.get(a.id);
  const at = op ? game.nodes.get(op.chain.at(-1)!) : null;
  switch (k) {
    case "cmd": case "act": case "use": case "choice": case "goal": case "kind": case "job": return pick(cmds);
    case "handle": case "target": return pick(players).handle;
    case "nodeId": return pick(nodes).id;
    case "id": return pick([pick(nodes).id, [...game.missions.keys()][0], [...game.listings.keys()][0], a.storage[0]?.key, pick(players).id, `p${Math.floor(rnd() * 100)}`]);
    case "key": return a.storage.length ? pick(a.storage).key : "x";
    case "missionId": return pick([...game.missions.keys(), "x"]);
    case "tool": return pick(Object.keys(a.tools));
    case "hw": return pick(Object.keys(a.hw));
    case "fileId": return at?.files.length ? pick(at.files).id : "x";
    case "password": return at && rnd() < 0.7 ? at.password : "x";
    case "chain": return [...new Set([pick(relays), pick(relays), pick(nodes).id])];
    case "region": return pick(["eu", "na", "as", "sa", "af", "oc"]);
    case "zone": return pick(cmds);
    case "bbs": return pick(["sottosuolo", "corvo", "torre", "falken"]);
    case "conds": return [pick(["ghost", "notte", "fretta", "esperti"])];
    case "from": case "to": return pick([a.account, pick(players).account, "00-000000"]);
    case "amount": case "price": case "reward": case "stake": case "n": case "hours": case "cell": case "index": return pick(nums);
    default: return pick(["prova", "Lisbona", "1", pick(cmds)]);
  }
};
const bad = new Map<string, { n: number; example: string }>();
const report = (what: string, example: string) => {
  const b = bad.get(what);
  if (b) b.n += 1;
  else bad.set(what, { n: 1, example: example.slice(0, 260) });
};
let current = "";
console.error = (e: unknown) => {
  const st = e instanceof Error ? (e.stack ?? String(e)).split("\n") : [String(e)];
  report(`errore interno: ${st[0]!.slice(0, 120)} ${(st.find((l) => /server\/|shared\//.test(l)) ?? "").trim().replace(/file:.*?(server|shared)\//, "$1/")}`, current);
};
const okBy = new Map<string, number>();

// ---- il collaudo: il tempo passa davvero, e ogni ora si guarda tutto
/** la riga di diario che scrivono i giocatori finti: è testo loro, non si traduce */
const NOTE = "Una giornata\ncosì così.";
const untold = new Map<string, number>();
const ITA = /(^|[^A-Za-zÀ-ÿ_./-])(il|gli|che|della|dello|degli|delle|nella|nel|sono|è|più|hai|una|questa|questo|dove|quando|perché|c'è)(?=$|[^A-Za-zÀ-ÿ_./-])/i;
const pageMs = new Map<string, number>();
const sizes: Record<string, number>[] = [];
const tickMs: number[] = [];
const zero = fake;
let hour = 0;
let day = 0;
let tr: ((s: string) => string) | null = null;
if (days) {
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
  const i18n = await import("../client/src/i18n.ts");
  i18n.load(JSON.parse(readFileSync("client/src/i18n/en.json", "utf8")));
  tr = i18n.t;
}
const seenText = new Set<string>();
const readAll = (v: unknown, where: string) => {
  if (typeof v === "string") {
    if (v.length < 6 || /^[a-z]+:\S/.test(v) || /@.+@|^(Il Cairo|L'Avana):/.test(v) || v.startsWith(NOTE) || seenText.has(v) || !v.includes(" ") || !ITA.test(v) || nasty.includes(v)) return;
    seenText.add(v);
    // sullo schermo questi arrivano a pezzi: «che cosa fa | dove»
    for (const x of v.split(" | ")) {
      const en = tr!(x);
      if (ITA.test(x) && ITA.test(en)) untold.set(`${where} · ${en.replace(/\d+/g, "#").replace(/\n+/g, " / ").slice(0, 300)}`, 1);
    }
  } else if (Array.isArray(v)) for (const x of v) readAll(x, where);
  else if (v && typeof v === "object") for (const x of Object.values(v)) readAll(x, where);
};
function passTime(i: number) {
  const goal = zero + ((i + 1) * days * 86400_000) / steps;
  while (fake + 45_000 <= goal) {
    fake += 45_000;
    const t0 = performance.now();
    try {
      game.tick(45_000);
      travel.tick();
    } catch (e) {
      report(`ECCEZIONE nel battito: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current);
    }
    tickMs.push(performance.now() - t0);
    const h = Math.floor((fake - zero) / 3600_000);
    if (h > hour) {
      hour = h;
      const who = players[h % players.length]!;
      current = `giro delle pagine, ora ${h}`;
      tour(game, who, shops.home(who).city, (pg, data, ms) => {
        readAll(data, pg.name);
        pageMs.set(pg.name, Math.max(pageMs.get(pg.name) ?? 0, Math.round(ms)));
      }, (pg, why) => { if (!/custodia|viaggio|a bordo/.test(why)) report(`pagina che non si apre: ${pg.name}`, `ora ${h}: ${why}`); });
      try { readAll(game.stateFor(who.id, true), "stato"); } catch (e) { report(`ECCEZIONE nello stato: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current); }
    }
    const d = Math.floor((fake - zero) / 86400_000);
    if (d > day) {
      day = d;
      // chi gioca esce e il giorno dopo rientra: il riassunto di quello che è successo parte da qui
      for (const a of players) (a.lastSeen = fake - 9 * 3600_000), game.online.delete(a.id), away.leave(a), away.back(a, a.lastSeen), game.online.add(a.id), game.bump(a, "days");
      for (const [name, m] of Object.entries(world.keep)) try { m.save(); } catch (e) { report(`salvataggio di ${name} fallito: ${String(e)}`, `giorno ${d}`); }
      game.flush();
      const z: Record<string, number> = {};
      for (const r of game.store.weigh()) z[r.kind] = r.bytes;
      sizes.push(z);
      if (process.env.VERBOSE) console.log(`giorno ${d}: ${Math.round(Object.values(z).reduce((x, y) => x + y, 0) / 1024)} kB`);
    }
  }
}
const slow = new Map<string, number>();
const gain = new Map<string, number>();
for (let i = 0; i < steps; i += 1) {
  const a = pick(players);
  const act = pick(actions);
  const p: Record<string, unknown> = {};
  const hostile = rnd();
  for (const k of keys) if (rnd() < 0.55) p[k] = rnd() < (hostile < 0.4 ? 0.35 : 0.04) ? pick(nasty) : real(k, a);
  if (mods.includes(act) || rnd() < 0.5) p.cmd = rnd() < 0.95 ? pick(cmds) : pick(nasty);
  // le stanze: metà delle volte il comando è uno dei loro, e chi non è dentro un gateway ci viene messo da admin
  if (act === "den" && rnd() < 0.7) {
    p.cmd = pick(denCmds);
    p.row = rnd() < 0.8 ? pick([0, 1, 2]) : pick(nasty);
    p.plan = rnd() < 0.6 ? autoPlan(pick([5, 11, 17])) : { cells: Array.from({ length: pick([0, 14, 15, 16]) }, () => pick(["sensor", "grate", "mina", null, "__proto__", 3])), vault: pick([0, 1, 2, 3, "1", null]) };
    const here = game.ops.get(a.id);
    if (rnd() < 0.3 && game.nodes.get(here?.chain.at(-1) ?? "")?.kind !== "gateway") game.act(a.id, "disconnect", {}), game.act(a.id, "connect", { chain: [pick(relays)], targetIp: pick(players.filter((x) => x !== a)).gatewayIp });
    const op = game.ops.get(a.id);
    if (op && game.nodes.get(op.chain.at(-1)!)?.kind === "gateway") op.access = "admin";
    if (rnd() < 0.1) for (const x of players) x.lastSiphonAt = 0;
  }
  // la gente: comandi loro, persone e città vere, e ogni tanto abbastanza fiducia da arrivare in fondo
  if (act === "crowd" && rnd() < 0.8) {
    p.cmd = pick(crowdCmds);
    const r = pick(RESIDENTS);
    const now = p.cmd === "go" || p.cmd === "story" ? (game.act(a.id, "crowd", { cmd: "now" }).data as { gathers: { id: string; live: boolean }[]; stories: { id: string; opts: { id: string }[] }[] }) : null;
    const st = now?.stories.length ? pick(now.stories) : null;
    p.id = rnd() < 0.05 ? pick(nasty) : p.cmd === "go" ? (now?.gathers.find((g) => g.live)?.id ?? "x") : p.cmd === "story" ? (st?.id ?? "x") : r.id;
    p.opt = st?.opts.length ? pick(st.opts).id : "x";
    p.how = rnd() < 0.05 ? pick(nasty) : p.cmd === "plan" ? pick(["help", "tell"]) : pick(Object.keys(HOW));
    p.city = rnd() < 0.9 ? r.city : pick(nasty);
    if (rnd() < 0.3) (crowd.state.know[a.id] ??= {})[r.id] = { t: pick([20, 40, 70, 95]), at: 0 } as never;
    if (rnd() < 0.05) (crowd.state.went = {}), (crowd.state.handAt = {});
  }
  // dentro i sistemi: stanze, leve e documenti veri, da ospite e da admin, e ogni tanto qualcosa di storto
  if (act === "place" && rnd() < 0.85) {
    p.cmd = pick(placeCmds);
    let op = game.ops.get(a.id);
    if (!op || rnd() < 0.35) {
      game.act(a.id, "disconnect", {});
      const n = pick(offices);
      game.reveal(a, n.id);
      game.act(a.id, "connect", { chain: [n.id] });
      op = game.ops.get(a.id);
      if (op && rnd() < 0.85) (op.access = "admin"), (op.frozenUntil = Date.now() + 3600_000);
    }
    const n = op ? game.nodes.get(op.chain.at(-1)!) : null;
    const d = n && n.kind !== "gateway" ? deptOf(n) : null;
    const lv = (game.act(a.id, "place", { cmd: "view" }).data as { levers?: { id: string; opts: { id: string }[] }[] } | undefined)?.levers;
    const l = lv?.length ? pick(lv) : null;
    p.id = rnd() < 0.05 ? pick(nasty) : (l?.id ?? (d ? pick([...d.l])[0] : "x"));
    p.arg = rnd() < 0.1 ? pick(nasty) : l?.opts.length ? pick(l.opts).id : "";
    p.row = rnd() < 0.05 ? pick(nasty) : rnd() < 0.5 && n && d ? places.board(n).odd : Math.floor(rnd() * 7) - 1;
    p.way = pick(["vendi", "segnala", "taci", "boh"]);
    p.fileId = rnd() < 0.05 ? pick(nasty) : (n?.files.length ? pick(n.files).id : "f1");
    p.nodeId = rnd() < 0.05 ? pick(nasty) : pick(a.knownNodes);
    if (rnd() < 0.2) a.cooldowns = {};
  }
  // il palazzo: favori con scelte vere e inventate, mobili, voti, muri
  if (act === "block" && rnd() < 0.92) {
    p.cmd = pick(blockCmds);
    p.city = p.cmd === "view" && rnd() < 0.6 ? pick(towns) : rnd() < 0.1 ? pick(nasty) : undefined;
    const here = block.tenants(shops.home(a).city);
    const r = rnd() < 0.9 && here.length ? pick(here) : pick(RESIDENTS);
    p.pid = rnd() < 0.04 ? pick(nasty) : r.id;
    const f = pick(FAVORS);
    p.opt = rnd() < 0.1 ? pick(nasty) : pick(f.opts).id;
    p.id = rnd() < 0.05 ? pick(nasty) : pick(PIECES).id;
    p.work = rnd() < 0.05 ? pick(nasty) : pick(WORK_IDS);
    p.n = rnd() < 0.3 ? pick(nasty) : Math.floor(rnd() * 60);
    if (p.cmd === "dev") Object.assign(p, { again: rnd() < 0.7, ask: rnd() < 0.8 ? f.id : undefined, monday: rnd() < 0.1, due: rnd() < 0.2, won: pick(WORK_IDS), heat: rnd() < 0.3 ? 50 : undefined });
    if (p.cmd === "help" && rnd() < 0.7) game.act(a.id, "block", { cmd: "dev", again: true, ask: f.id, pid: r.id });
  }
  // i viaggi: partenze vere e inventate, scene con scelte vere, chiavi giuste e sbagliate, il tempo che salta avanti
  if (act === "travel" && rnd() < 0.93) {
    p.cmd = pick(travelCmds);
    const dep = pick(travel.deps.get(travel.at(a))!);
    const trip = travel.state.trip[a.id];
    p.dep = rnd() < 0.05 ? pick(nasty) : dep.dep;
    p.to = rnd() < 0.05 ? pick(nasty) : p.cmd === "route" ? pick(towns) : pick(dep.stops);
    p.cls = rnd() < 0.04 ? pick(nasty) : pick(["seconda", "prima", "senza"]);
    p.pid = rnd() < 0.05 || !trip?.pax.length ? pick(nasty) : pick(trip.pax).id;
    p.how = rnd() < 0.05 ? pick(nasty) : pick(["ascolta", "scherza", "sodo", "complimento", "racconta"]);
    p.what = rnd() < 0.05 ? pick(nasty) : pick(["mensa", "bagagli"]);
    p.id = p.cmd === "hail" ? pick(players).id : `${travel.at(a)}:${Math.floor(Date.now() / 86400_000)}:${Math.floor(rnd() * 4)}`;
    const job = travel.state.job[a.id];
    p.keys = rnd() < 0.1 ? pick(nasty) : job && rnd() < 0.7 ? job.key : [pick(KEY_IDS), pick(KEY_IDS), pick(KEY_IDS)];
    if (p.cmd === "deliver" && job && rnd() < 0.6) game.act(a.id, "travel", { cmd: "dev", at: job.to });
    const sc = pick([...SCENES, ...STOPS, ...HEAD]);
    p.opt = rnd() < 0.08 ? pick(nasty) : pick(sc.opts).id;
    if (p.cmd === "card" && rnd() < 0.8) {
      const ctl = rnd() < 0.3;
      game.act(a.id, "travel", { cmd: "dev", scene: sc.id, slot: ctl ? pick(["biglietti", "frontiera", "caccia"]) : "scena" });
      if (ctl) p.opt = pick(["documenti", "falsi", "bagagli", "mancia", "amico", "bagno", "dormi", "paga", "carrozza"]);
    }
    if (p.cmd === "look" && rnd() < 0.7) game.act(a.id, "travel", { cmd: "dev", sight: pick(SIGHTS).id });
    if (p.cmd === "dev") Object.assign(p, { at: undefined, skip: rnd() < 0.7 ? Math.floor(rnd() * 400) : pick(nasty), tick: true, again: rnd() < 0.3, expire: rnd() < 0.1 ? "tutto" : rnd() < 0.1 });
  }
  // l'etere: segnali veri e inventati, reti e aggeggi che ci sono davvero, tutte le scelte
  if (act === "radio" && rnd() < 0.94) {
    p.cmd = pick(radioCmds);
    const v = radio.view(a);
    const s = pick(v.signals);
    const net = v.nets.length ? pick(v.nets) : null;
    const near = v.nearby.length ? pick(v.nearby) : null;
    if (rnd() < 0.5) game.act(a.id, "radio", { cmd: "dev", charge: 180, expo: rnd() * 60, sig: rnd() < 0.5 ? pick(SIGNALS).id : undefined, q: 20 + rnd() * 80, inside: rnd() < 0.3 ? net?.key : undefined, hs: rnd() < 0.3 ? net?.key : undefined, paired: rnd() < 0.3 ? near?.key : undefined, van: p.cmd === "van" ? pick(VANS).id : undefined, numbers: rnd() < 0.1, dossier: rnd() < 0.2 ? 60 : undefined, fresh: rnd() < 0.2 });
    const w = p.cmd === "clone" || p.cmd === "decode" || p.cmd === "drop" ? radio.view(a) : v;
    p.band = rnd() < 0.05 ? pick(nasty) : s.band;
    p.demod = rnd() < 0.05 ? pick(nasty) : rnd() < 0.7 ? s.demod : pick(DEMOD_IDS);
    p.filter = rnd() < 0.05 ? pick(nasty) : s.bw;
    p.gain = rnd() < 0.05 ? pick(nasty) : rnd();
    p.start = rnd() < 0.05 ? pick(nasty) : Date.now() - 5000;
    p.track = rnd() < 0.05 ? pick(nasty) : Array.from({ length: rnd() < 0.05 ? 3 : REC_N }, () => (rnd() < 0.02 ? pick(nasty) : s.f));
    p.tape = rnd() < 0.05 || !w.tapes.length ? pick(nasty) : (w.tapes.find((t) => t.kind === "immagine" && !t.done) ?? pick(w.tapes)).id;
    p.width = p.cmd === "decode" && rnd() < 0.5 ? undefined : rnd() < 0.6 && w.puzzle ? w.puzzle.bits.length / w.puzzle.rows : pick(nasty);
    p.pic = w.puzzle ? pick(w.puzzle.opts) : pick(nasty);
    p.key = rnd() < 0.05 ? pick(nasty) : p.cmd === "pair" || p.cmd === "pocket" ? near?.key : net?.key;
    p.act = rnd() < 0.05 ? pick(nasty) : pick(Object.keys(NET_ACTS));
    p.r = Math.floor(rnd() * 6), p.a = Math.floor(rnd() * 5), p.s = Math.floor(rnd() * 4);
    const dv = net?.devs.length ? pick(net.devs) : null;
    p.dev = rnd() < 0.05 ? pick(nasty) : (dv?.id ?? pick(DEVICES).id);
    const fox = p.cmd === "fox";
    p.what = rnd() < 0.05 ? pick(nasty) : fox ? pick(["via", "punta", "punta", "punta", "cerca", "scelta"]) : p.cmd === "dossier" ? pick(["vendi", "stampa", "citta"]) : pick(["rx", "ant", "bat", "card", "dongle", "blank"]);
    p.x = rnd() < 0.05 ? pick(nasty) : Math.floor(rnd() * 12), p.y = Math.floor(rnd() * 7);
    p.seq = rnd() < 0.05 ? pick(nasty) : (v.hop?.seq ?? [1, 2, 3]);
    p.ans = rnd() < 0.05 ? pick(nasty) : p.cmd === "exam" ? [0, 1, 2, 0, 1] : Object.fromEntries((v.quiz ?? []).map((q) => [q.id, Math.floor(rnd() * 3)]));
    const clone = w.clones.length ? pick(w.clones) : null;
    const tape = w.tapes.find((t) => t.clone && !t.done);
    p.id = rnd() < 0.05 ? pick(nasty) : p.cmd === "use" ? clone?.id : p.cmd === "clone" ? tape?.id : p.cmd === "job" ? v.offers[0]?.id : p.cmd === "drop" ? w.tapes[0]?.id : pick(ANT_IDS);
    p.opt = rnd() < 0.05 ? pick(nasty) : p.cmd === "use" ? clone && pick(clone.opts).id : p.cmd === "device" ? dv?.opts[0]?.id : p.cmd === "pocket" ? (near?.opts[0]?.id ?? pick(pick(POCKETS).opts).id) : p.cmd === "van" ? pick(pick(VANS).opts).id : pick(pick(FOXES).opts).id;
    if (p.cmd === "set") Object.assign(p, { ant: pick([...ANT_IDS, ...nasty]), skin: pick([...Object.keys(SKINS), ...nasty]), body: pick(nasty) });
    if (p.cmd === "dev") Object.assign(p, { reset: rnd() < 0.05, late: rnd() < 0.05, band: undefined, luck: rnd(), sig: pick(SIGNALS).id, call: rnd() < 0.1 ? "AE1ABC" : undefined, blanks: Math.floor(rnd() * 9), gear: rnd() < 0.3 ? { rx: Math.floor(rnd() * 4), card: Math.floor(rnd() * 3), dongle: Math.floor(rnd() * 3), bat: Math.floor(rnd() * 3) } : undefined, inside: undefined, hs: undefined, paired: undefined, van: undefined, numbers: undefined, dossier: undefined, fresh: undefined, charge: undefined, expo: undefined, q: undefined });
    void BAND_IDS;
  }
  // le sedi: dentro si usa quello che c'è a portata di mano, fuori si entra, si compra, si decide
  if (act === "site" && rnd() < 0.94) {
    const v = site.view(a);
    const r = v.run && !v.run.end ? v.run : null;
    const odd = () => rnd() < 0.05;
    p.cmd = r ? (r.caught && rnd() < 0.7 ? "grab" : pick(siteIn)) : pick(siteOut);
    const w = r?.acts.length ? pick(r.acts) : null;
    const pl = v.places.length ? pick(v.places) : null;
    p.k = odd() ? pick(nasty) : w?.k;
    p.ref = odd() ? pick(nasty) : w?.ref;
    p.opt = odd() ? pick(nasty) : p.cmd === "grab" ? r?.caught && pick(r.caught.opts).id : w?.opts.length ? pick(w.opts).id : undefined;
    p.v = odd() ? pick(nasty) : String(Math.floor(rnd() * 9000) + (w?.k === "door" ? 1000 : 0)).slice(0, w?.k === "door" ? 4 : 3);
    p.c = odd() ? pick(nasty) : r && rnd() < 0.7 ? (r.objs.length ? pick(r.objs).y * 24 + pick(r.objs).x : 40) : Math.floor(rnd() * 360);
    p.n = odd() ? pick(nasty) : Math.floor(rnd() * 13);
    p.fast = rnd() < 0.3;
    p.node = odd() ? pick(nasty) : pl?.id;
    p.way = odd() ? pick(nasty) : (pl?.ways.find((q) => !q.why)?.id ?? "main");
    p.how = odd() ? pick(nasty) : pick(["strada", "chi", "rete"]);
    p.id = odd() ? pick(nasty) : p.cmd === "job" ? v.jobs[0] && pick(v.jobs).id : p.cmd === "fate" ? v.loose[0]?.id : p.cmd === "wear" ? pick([...DRESS_IDS, null]) : pick([...TOOL_IDS, ...DRESS_IDS]);
    p.what = odd() ? pick(nasty) : p.cmd === "judge" ? pick(["consegna", "ascolta", "lascia"]) : pick(["vendi", "tieni", "restituisci"]);
    p.ans = odd() ? pick(nasty) : Object.fromEntries((v.report?.qs ?? []).map((q) => [q.id, odd() ? pick(nasty) : Math.floor(rnd() * 3)]));
    if (p.cmd === "dev") Object.assign(p, { reset: rnd() < 0.02, day: pick([true, false, null]), luck: rnd(), tools: { grimaldelli: Math.floor(rnd() * 4), corda: 1, moneta: 5, spray: 3, bocconcini: 2, termos: 2, disturbatore: 2 }, wear: pick([...DRESS_IDS, null]), late: rnd() < 0.05, fresh: rnd() < 0.3, node: undefined, run: undefined, book: undefined, shelf: undefined, loose: undefined, job: undefined, me: undefined, credits: undefined, heat: undefined });
    if (r && rnd() < 0.05) site.state.me[a.id]!.run!.t = 415;
  }
  // il telefono: foto degli altri e proprie, indagini, messaggi, la macchina
  if (act === "photo" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    p.cmd = pick(phoneCmds);
    const v = photo.view(a);
    const rows = (game.act(a.id, "photo", { cmd: "feed", how: pick(["tutti", "tutti", "mie", "vicino"]), from: Math.floor(rnd() * 60) }).data as FeedView | undefined)?.rows ?? [];
    const row = rows.length ? (rows.find((x) => x.pic.items && rnd() < 0.3) ?? pick(rows)) : null;
    const shot = v.roll.length ? pick(v.roll) : null;
    const open = v.msgs.filter((x) => !x.chosen);
    const c = v.cases.length ? pick(v.cases) : null;
    const msg = open.length ? pick(open) : null;
    const leaky = row?.pic.items?.findIndex((x) => (LEAK_IDS as string[]).includes(x)) ?? -1;
    p.id = odd() ? pick(nasty) : ["caps", "hang", "drop", "enter"].includes(p.cmd as string) ? shot?.id : p.cmd === "give" ? v.reqs[0]?.id : p.cmd === "solve" || p.cmd === "help" ? c?.id : p.cmd === "answer" || p.cmd === "read" ? msg?.id : p.cmd === "who" || p.cmd === "follow" ? row?.who.id : row?.id;
    p.how = odd() ? pick(nasty) : p.cmd === "feed" ? pick(Object.keys(FEEDS)) : p.cmd === "decide" ? pick(["avvisa", "usa", "lascia"]) : pick(row?.hows.length ? row.hows : Object.keys(HOW));
    p.item = odd() ? pick(nasty) : leaky >= 0 && rnd() < 0.8 ? leaky : Math.floor(rnd() * 4);
    p.from = odd() ? pick(nasty) : Math.floor(rnd() * 300);
    p.at = odd() ? pick(nasty) : p.cmd === "cam" ? pick(v.places).id : [rnd(), rnd()];
    p.x = odd() ? pick(nasty) : rnd() * 300, p.y = odd() ? pick(nasty) : rnd() * 100, p.z = pick([1, 1, 2]);
    p.t = odd() ? pick(nasty) : Math.floor(rnd() * 1e7);
    p.tags = odd() ? pick(nasty) : [pick(TAG_IDS), pick(TAG_IDS), "persona"];
    p.who = odd() ? pick(nasty) : [pick(RESIDENTS).id];
    p.cap = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.blur = rnd() < 0.5;
    p.shot = odd() ? pick(nasty) : shot?.id;
    p.pick = odd() ? pick(nasty) : c?.kind === "dove" ? pick([...towns, "no"]) : c?.kind === "vero" ? pick(Object.keys(LIES)) : c?.kind === "chi" ? pick(c.pics[0]!.who).id : String(Math.floor(rnd() * 6));
    p.opt = odd() || !msg?.opts.length ? pick(nasty) : pick(msg.opts).id;
    p.film = odd() ? pick(nasty) : pick(FILM_IDS), p.what = odd() ? pick(nasty) : pick([...FILM_IDS, "tele"]);
    if (p.cmd === "shoot" && rnd() < 0.8) game.act(a.id, "photo", { cmd: "cam", at: pick(v.places).id });
    if (p.cmd === "dev") Object.assign(p, { reset: rnd() < 0.02, luck: rnd(), kit: rnd() < 0.3, fans: rnd() < 0.2 ? Math.floor(rnd() * 900) : undefined, kind: rnd() < 0.5 ? pick(CASE_IDS) : undefined, seed: Math.floor(rnd() * 500), msg: rnd() < 0.6 ? pick(MSGS).id : undefined, fresh: rnd() < 0.2, week: rnd() < 0.2, pulse: rnd() < 0.2, credits: undefined, roll: undefined, scene: undefined, book: undefined });
  }
  // il banco: apparecchi veri con guasti a caso, attrezzi, mercatino, clienti che non sono più lì
  if (act === "bench" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    p.cmd = pick(benchCmds);
    const v = bench.view(a);
    const units = [...v.jobs.map((j) => j.unit), ...v.shelf];
    const loose = units.filter((u) => !u.fixed);
    const u = ["sell", "give", "use"].includes(p.cmd as string) && v.shelf.length ? pick(v.shelf) : loose.length ? pick(loose) : units[0];
    const m = u ? modelById.get(u.model)! : pick(MODELS);
    const j = v.jobs.find((x) => x.unit.id === u?.id);
    p.unit = odd() ? pick(nasty) : u?.id;
    p.id = odd() ? pick(nasty) : p.cmd === "take" ? v.offers[0]?.id : p.cmd === "drop" ? v.jobs[0]?.id : p.cmd === "buy" || p.cmd === "haggle" ? (v.stalls.find((x) => !x.sold) ?? v.stalls[0])?.id : p.cmd === "tool" ? pick(BENCH_TOOLS) : p.cmd === "gear" ? pick(GEAR_IDS) : p.cmd === "mod" ? (j?.wish?.mod ?? pick(m.mods).id) : "x";
    p.key = odd() ? pick(nasty) : pick(SET_KEYS);
    if (p.cmd === "setup" && !odd()) p.id = pick(Object.keys(SET_KEYS.find((k) => k === p.key) ? SETUP[p.key as "muro"].opts : { x: 0 }));
    p.node = odd() ? pick(nasty) : pick(m.nodes).id;
    p.tool = odd() ? pick(nasty) : pick(BENCH_TOOLS), p.fix = odd() ? pick(nasty) : pick(Object.keys(FIXES)), p.hold = odd() ? pick(nasty) : pick([null, rnd() * 3000]);
    p.price = odd() ? pick(nasty) : pick(["pieno", "pezzi", "regalo"]), p.guess = odd() ? pick(nasty) : pick(m.nodes).id, p.peek = rnd() < 0.5;
    p.kind = odd() ? pick(nasty) : pick(PART_IDS), p.n = odd() ? pick(nasty) : pick([1, 5, 10]), p.name = odd() ? pick(nasty) : pick(NAMES);
    p.shell = odd() ? pick(nasty) : (j?.wish?.shell ?? pick(SHELL_IDS)), p.led = odd() ? pick(nasty) : pick(LED_IDS), p.sticker = odd() ? pick(nasty) : pick(STICKER_IDS);
    p.pid = odd() || !v.friends.length ? pick(nasty) : pick(v.friends).id, p.seek = odd() ? pick(nasty) : rnd() < 0.3 ? v.seeks[0]?.id : undefined;
    p.opt = odd() ? pick(nasty) : u?.thing?.opts.length ? pick(u.thing.opts).id : "x";
    // ogni tanto le mani giuste sul pezzo giusto, se no non si finisce mai niente; e ogni tanto è un altro giorno
    const me = bench.state.me[a.id];
    const real = me && [...me.jobs.map((x) => x.unit), ...me.shelf].find((x) => x.id === u?.id);
    const [node, f] = Object.entries(real?.st ?? {})[0] ?? [];
    if (p.cmd === "fix" && node && rnd() < 0.7) Object.assign(p, { unit: u!.id, node, fix: { ossido: "pulisci", starato: "regola", saldatura: "risalda" }[f as string] ?? "cambia", hold: null });
    if (p.cmd === "close" && node && j?.kind === "stima" && rnd() < 0.6) p.guess = node;
    if (me && rnd() < 0.03) me.day.d -= 1;
    if (me && rnd() < 0.004 && me.week) (me.week.n -= 1), (bench.state.week[me.week.n] ??= {})[a.id] = 60;
  }
  // l'agenzia: casi veri, fili tesi a caso o giusti, sere in strada vere e inventate
  // la giornata: propositi veri e inventati, righe di diario, giorni che finiscono
  if (act === "today" && rnd() < 0.94) {
    p.cmd = pick(["view", "aim", "aim", "aim", "aim", "swap", "mood", "note", "diary", "habits"]);
    const m = world.today.state.me[a.id];
    p.id = rnd() < 0.05 ? pick(nasty) : p.cmd === "mood" ? pick(["sole", "luna", "teschio", "boh"]) : m && rnd() < 0.9 ? pick([...m.day.offer, ...m.day.aims, "caso"]) : pick(nasty);
    p.text = rnd() < 0.3 ? pick(nasty) : NOTE;
    if (rnd() < 0.3) p.d = rnd() < 0.5 ? m?.pages[0]?.d : pick(nasty); else delete p.d;
  }
  // la radio: ore vere, notizie vere, dirette condotte bene e male, e ogni tanto passa del tempo o arriva la Guardia
  if (act === "onair" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = onair.view(a);
    const me = onair.state.me[a.id]!;
    p.cmd = pick(onairCmds);
    delete p.dev;
    p.s = odd() ? pick(nasty) : rnd() < 0.1 ? null : pick(OA.SHOW_IDS), p.g = odd() ? pick(nasty) : pick(OA.GENRE_IDS);
    p.day = pick(["feriale", "festivo"]), p.from = pick(["feriale", "festivo"]), p.h = odd() ? pick(nasty) : Math.floor(rnd() * 24), p.hours = odd() ? pick(nasty) : Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => Math.floor(rnd() * 24));
    p.n = odd() ? pick(nasty) : p.cmd === "prudence" ? pick([0, 45, 65, 85]) : Math.floor(rnd() * 4);
    p.key = odd() ? pick(nasty) : v.news.length ? pick(v.news).key : "x", p.angle = odd() ? pick(nasty) : pick(OA.ANGLE_IDS);
    const l = v.letters.filter((x) => !x.done)[0];
    p.k = p.cmd === "setup" ? pick(OA.SET_KEYS) : pick(Object.keys(OA.RIVAL_ACTS));
    p.id = odd() ? pick(nasty) : p.cmd === "raid" ? pick(["scappa", "paga", "ultimo", "amico"]) : p.cmd === "move" ? pick(OA.PLACE_IDS) : p.cmd === "kit" ? pick(OA.KIT_KEYS) : p.cmd === "setup" ? pick(Object.keys(OA.SETUP[p.k as "luce"].opts)) : p.cmd === "letter" ? l?.id : p.cmd === "disc" ? v.stall[0]?.id : pick(v.stations).id;
    p.opt = l ? pick(l.opts).id : "x", p.pid = odd() ? pick(nasty) : (v.guests[0]?.id ?? v.listeners[0]?.id);
    if (p.cmd === "relay" && rnd() < 0.3) p.drop = v.relays[0] ?? "x"; else delete p.drop;
    if (p.cmd === "sign") { for (const k of ["name", "motto", "freq", "sigla"]) delete p[k]; Object.assign(p, pick([{ name: odd() ? pick(nasty) : pick(OA.NAMES) }, { motto: pick(OA.MOTTOS) }, { freq: odd() ? pick(nasty) : 880 + Math.floor(rnd() * 200) }, { sigla: odd() ? pick(nasty) : { g: pick(OA.GENRE_IDS), seed: 7 } }])); }
    p.input = odd() ? pick(nasty) : v.live && rnd() < 0.8 ? OA.liveBot(v.live.spec, rnd(), i) : { hits: [[rnd() * 50, "disco"]], knob: [[1, 0.2]] };
    if (rnd() < 0.06) me.day.d -= 1;
    if (rnd() < 0.05) me.ring = Math.floor(rnd() * 105);
    if (rnd() < 0.05) onair.hourEnds(Date.now());
    if (rnd() < 0.05) me.lived = null;
  }
  if (act === "van" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = van.view(a);
    const me = van.state.me[a.id]!;
    p.cmd = pick(vanCmds);
    delete p.dev;
    if (v.drive && rnd() < 0.8) p.cmd = "driveEnd", me.drive!.at -= 200_000;
    if (v.stake && rnd() < 0.9) p.cmd = v.stake.knock ? "knock" : pick(["take", "take", "take", "take", "rest", "hide", "leave"]);
    p.input = odd() || !v.drive ? pick(nasty) : FG.driveBot(v.drive.spec, rnd(), i);
    p.spot = odd() ? pick(nasty) : v.spots.length ? pick(v.spots).id : pick(FG.SPOT_IDS);
    const from = (l: readonly { id: string }[]) => (l.length ? pick(l).id : "x");
    p.id = odd() ? pick(nasty) : p.cmd === "take" ? from(v.stake?.things ?? []) : p.cmd === "knock" ? from(v.stake?.knock?.opts ?? []) : p.cmd === "card" ? from(v.card?.opts ?? []) : p.cmd === "drive" || p.cmd === "easy" ? from(v.roads) : p.cmd === "job" ? from(v.jobs) : p.cmd === "fix" ? pick(FG.PART_IDS) : p.cmd === "sign" ? pick(FG.SIGN_IDS) : p.cmd === "place" && v.bag.length ? pick(v.bag) : p.cmd === "buyVan" || p.cmd === "switch" ? pick(FG.MODEL_IDS) : pick(FG.MOD_IDS);
    p.at = odd() ? pick(nasty) : Math.floor(rnd() * 10);
    p.paint = odd() ? pick(nasty) : { body: Math.floor(rnd() * 14), trim: Math.floor(rnd() * 14), pattern: pick(FG.PATTERN_IDS), wheels: Math.floor(rnd() * 6) };
    if (me.road && rnd() < 0.6) me.road.until = 0;
    if (rnd() < 0.06) me.day.d -= 1;
  }
  if (act === "lone" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = loners.view(a);
    p.cmd = pick(loneCmds);
    delete p.dev;
    if (rnd() < 0.2) loners.state.place = { ...loners.state.place, road: null, city: travel.cityNow(a) ?? "Roma", leave: Date.now() + 3600_000 };
    if (rnd() < 0.05) loners.state.place.leave = 0;
    if (rnd() < 0.05 && loners.state.place.road) loners.state.place.road.until = 0;
    if (v.dun && rnd() < 0.6) p.cmd = "dun";
    if (v.proof && rnd() < 0.4) p.cmd = "proof";
    p.n = odd() || !v.issues.length ? pick(nasty) : pick(v.issues).n, p.i = odd() ? pick(nasty) : Math.floor(rnd() * 4), p.way = odd() ? pick(nasty) : pick([...LG.WAY_IDS, "out"]), p.sense = odd() ? pick(nasty) : pick(FG.SENSE_IDS), p.how = odd() ? pick(nasty) : pick(Object.keys(LG.ANGLES));
    const w = pick(v.who);
    p.who = odd() ? pick(nasty) : w.id, p.id = odd() ? pick(nasty) : p.cmd === "topic" ? pick(w.topics).id : p.cmd === "sell" ? (v.tales.length ? pick(v.tales).id : "x") : v.jobs.length ? pick(v.jobs).id : "x";
  }
  if (act === "numbers" && rnd() < 0.95) {
    const odd = () => rnd() < 0.05, dev = (q: Record<string, unknown>) => game.act(a.id, "numbers", { cmd: "view", dev: true, ...q });
    let v = numbers.view(a);
    if (rnd() < 0.1 && v.nets.length) dev({ due: true, arrive: rnd() < 0.5, cases: rnd() < 0.2 });
    v = numbers.view(a);
    p.cmd = pick(["view", "ear", "buy", "tune", "tune", "tune", "copy", "copy", "copy", "file", "file", "name", "rule", "hop", "book", "book", "unbook", "place", "place", "pad", "table", "table", "solve", "solve", "go", "send", "fate"]);
    delete p.dev;
    const n = v.nets.length ? pick(v.nets) : null, u = NU.dayOf(v.now);
    p.net = odd() || !n ? pick(nasty) : n.id, p.id = odd() ? pick(nasty) : p.cmd === "tune" ? (v.signals.length ? pick(v.signals).id : "x") : p.cmd === "buy" ? pick(NU.GEAR_IDS) : p.cmd === "unbook" ? (v.books.length ? pick(v.books).id : "x") : v.leads.length ? pick(v.leads).id : "x";
    p.hand = odd() ? pick(nasty) : Array.from({ length: odd() ? 7 : NU.STEPS }, () => rnd() * 2 - 1), p.city = odd() ? pick(nasty) : p.cmd === "ear" ? pick(v.ears).city : pick(v.towns).city;
    p.format = odd() || !n?.ask ? pick(nasty) : pick(n.ask.format), p.voice = odd() || !n?.ask ? pick(nasty) : pick(n.ask.voice), p.lang = odd() || !n?.ask ? pick(nasty) : pick(n.ask.lang), p.tool = odd() || !n?.ask ? pick(nasty) : pick(n.ask.tool);
    p.pick = odd() || !n ? pick(nasty) : p.cmd === "rule" && n.ruleOpts.length ? pick(n.ruleOpts) : p.cmd === "hop" && n.hopOpts.length ? pick(n.hopOpts) : pick(NU.FATE_IDS), p.name = odd() ? pick(nasty) : `La voce ${Math.floor(rnd() * 99)}`;
    p.day = odd() ? pick(nasty) : u + Math.floor(rnd() * 8), p.turn = odd() ? pick(nasty) : Math.floor(rnd() * 72), p.khz = odd() ? pick(nasty) : 3000 + Math.floor(rnd() * 3000) * 5, p.way = odd() ? pick(nasty) : pick(NU.WAY_IDS);
    p.ans = odd() ? pick(nasty) : pick([Math.floor(rnd() * 10), "12345678901234567890", [2, 0, 1, 3, 4], "somma"]);
  }
  if (act === "air" && rnd() < 0.95) {
    if (rnd() < 0.5) game.act(a.id, "air", { cmd: "dev", set: JSON.stringify({ since: 0, day: 0, last: 0, near: Math.floor(rnd() * 5), due: pick(["riga", "aria", "fatto"]), had: [], turns: {}, gone: [Date.now() - 9e6, Date.now() - 1e6] }) });
    const x = game.airPulse?.(a) ?? null, odd = () => rnd() < 0.15; p.cmd = odd() ? pick(nasty) : pick(["", "", "", "view", "mood"]), p.v = odd() ? pick(nasty) : pick(["piena", "piena", "lieve"]), p.i = odd() || !x ? pick(nasty) : x.i, p.o = odd() || !x?.o ? pick(nasty) : pick(x.o)[0];
  }
  if (act === "sala" && rnd() < 0.95) {
    const odd = () => rnd() < 0.05, dev = (q: Record<string, unknown>) => game.act(a.id, "sala", { cmd: "dev", ...q });
    if (rnd() < 0.3) dev({ focus: 90, credits: 9000 }); if (rnd() < 0.05) dev({ keys: rnd() < 0.2, arc: rnd() < 0.1, self: rnd() < 0.2, hands: 5 });
    let v = sala.view(a); if (v.practices.length < 3 && v.letters.length && rnd() < 0.5) game.act(a.id, "sala", { cmd: "take", id: pick(v.letters).id }), (v = sala.view(a));
    const x = v.practices.length ? pick(v.practices) : null, ask = pick(SA.ASK_IDS), row = x?.asks.find((r) => r.id === ask), opt = () => (row?.opts.length ? pick(row.opts).id : "x");
    if (x && rnd() < 0.12) dev({ pid: x.id, aware: Math.floor(rnd() * 100), baits: rnd() < 0.5, settle: rnd() < 0.5 });
    p.cmd = pick(["view", "coffee", "cat", "seen", "why", "take", "skip", "buy", "mount", "drill", "reply", "jointbear", "jointguess", "claim", "drop", "roll", "roll", "roll", "roll", "pin", "pin", "pin", "pin", "hand", "hand", "hand", "match", "match", "cork", "cork", "bear", "bear", "disc", "disc", "dial", "dial", "bait", "bait", "mate", "send", "send"]);
    p.pid = odd() ? pick(nasty) : p.cmd === "seen" ? "x" : x?.id ?? "x"; p.id = odd() ? pick(nasty) : ["why", "take", "skip"].includes(String(p.cmd)) ? (v.letters.length ? pick(v.letters).id : "x") : ["buy", "mount"].includes(String(p.cmd)) ? pick(SA.PART_IDS) : p.cmd === "drill" ? pick(SA.LESSON_IDS) : p.cmd === "claim" ? pick(SA.SETS).id : p.cmd === "hand" ? (x?.stations.length ? pick(x.stations).id : "x") : p.cmd === "bear" ? (x?.posts.length ? pick(x.posts).id : "x") : p.cmd === "mate" ? pick(v.mates).pid : p.cmd === "seen" ? (v.past.length ? pick(v.past).id : "io") : "x";
    p.ids = odd() ? pick(nasty) : (x?.roll?.marks ?? []).slice(0, odd() ? 40 : 6).map((m) => m.id), p.robot = rnd() < 0.2, p.value = odd() ? pick(nasty) : Math.floor(rnd() * 5), p.turns = odd() ? pick(nasty) : Math.floor(rnd() * 14) - 1;
    p.form = odd() ? pick(nasty) : pick(SA.FORM_IDS), p.boss = odd() ? pick(nasty) : x?.stations.length && rnd() < 0.8 ? pick(x.stations).id : "nessuno", p.bait = odd() ? pick(nasty) : pick(SA.BAIT_IDS), p.ask = odd() ? pick(nasty) : ask, p.opt = odd() ? pick(nasty) : opt(), p.city = odd() ? pick(nasty) : pick(v.joint.opts).city;
    p.to = odd() ? pick(nasty) : pick(SA.SEND_IDS), p.advice = odd() ? pick(nasty) : pick(SA.ADVICE_IDS), p.claims = odd() ? pick(nasty) : Object.fromEntries((x?.asks ?? []).map((r) => [r.id, rnd() < 0.3 || !r.opts.length ? null : { opt: odd() ? pick(nasty) : pick(r.opts).id, word: odd() ? pick(nasty) : pick(SA.WORD_IDS), proof: rnd() < 0.4 || !x?.proofs.length ? null : odd() ? pick(nasty) : pick(x.proofs).id }]));
  }
  if (act === "traffic" && rnd() < 0.95) {
    const odd = () => rnd() < 0.05, dev = (q: Record<string, unknown>) => game.act(a.id, "traffic", { cmd: "dev", ...q });
    if (rnd() < 0.12) dev({ all: true, seen: rnd() < 0.5, near: 3, credits: 5000, rested: true, count: 8 }); if (rnd() < 0.06) dev({ odd: pick(["muto", "falso", "copia", "spia", "guasto"]), guard: rnd() < 0.3, keys: rnd() < 0.2, night: rnd() < 0.3, arc: rnd() < 0.1, photos: 4 });
    const v = traffic.view(a), b = v.blips.length ? pick(v.blips) : null, x = v.cases.length ? pick(v.cases) : null, l = v.sights.length ? pick(v.sights) : null;
    p.cmd = pick(["view", "book", "sky", "buy", "look", "tune", "tune", "hook", "hook", "window", "window", "name", "name", "shoot", "shoot", "keep", "drop", "sell", "watch", "watch", "read", "list", "open", "open", "ask", "ask", "ask", "answer", "answer", "answer", "verdict", "verdict", "fate", "close", "sight", "sight", "probe", "probe", "probe", "cause", "cause", "tell", "tie", "reply", "rent", "unrent", "lend", "leave", "paper", "help", "help", "hide", "support", "deal", "claim"]);
    p.bid = odd() || !b ? pick([...nasty, "pista", "vigilia", "accanto"]) : b.bid, p.pid = odd() || !b ? pick(nasty) : `${b.pid ?? ""}`, p.city = odd() ? pick(nasty) : pick(v.skies);
    p.id = odd() ? pick(nasty) : p.cmd === "buy" ? pick(TF.GEAR_IDS) : p.cmd === "claim" ? pick(TF.SETS).id : ["keep", "drop", "sell"].includes(String(p.cmd)) ? (v.photos.length ? pick(v.photos).id : "x") : ["sight", "probe", "cause", "tell"].includes(String(p.cmd)) ? l?.id ?? "x" : ["rent", "unrent"].includes(String(p.cmd)) ? (v.roofs.length ? pick(v.roofs).id : "x") : x?.id ?? "x";
    p.hand = odd() ? pick(nasty) : Array.from({ length: odd() ? 7 : TF.STEPS }, () => rnd() * 2 - 1), p.picks = odd() ? pick(nasty) : Array.from({ length: odd() ? 7 : TF.STEPS }, () => Math.floor(rnd() * 4) - 1), p.model = odd() ? pick(nasty) : pick(TF.MODELS).id, p.off = odd() ? pick(nasty) : rnd() * 2 - 1, p.sharp = odd() ? pick(nasty) : rnd();
    p.read = odd() ? pick(nasty) : x?.can.length ? pick(x.can) : pick(TF.READ_IDS), p.v = odd() ? pick(nasty) : pick(TF.VERDICT_IDS), p.t = odd() ? pick(nasty) : pick(LM.TEST_IDS), p.c = odd() ? pick(nasty) : pick([...LM.CAUSE_IDS, "boh"]), p.f = odd() ? pick(nasty) : p.cmd === "tell" ? pick(LM.TELL_IDS) : pick(TF.FATE_IDS), p.how = odd() ? pick(nasty) : pick(["usa", "vendi"]), p.jam = rnd() < 0.2;
    const e = v.echoes.length ? pick(v.echoes) : null; p.x = odd() ? pick(nasty) : p.cmd === "tie" ? pick(["a", 0, 1, "x"]) : p.cmd === "open" ? (rnd() < 0.4 && e ? e.x : undefined) : rnd() * 400 - 200, p.y = odd() ? pick(nasty) : p.cmd === "open" ? e?.y : rnd() * 400 - 200, p.k = pick([...nasty, 0, 1, 2]);
    p.value = odd() ? pick(nasty) : v.sos?.now ? pick(v.sos.now.opts).id : pick(["si", "no", "uno", "due", "spia"]); if (p.model === "__proto__") p.model = "x";
  }
  if (act === "slow" && rnd() < 0.95) {
    const odd = () => rnd() < 0.05, dev = (q: Record<string, unknown>) => game.act(a.id, "slow", { cmd: "view", dev: true, ...q });
    if (rnd() < 0.12) dev({ takes: 3, fixed: rnd() < 0.7, unsure: rnd() < 0.4, q: rnd(), calm: true, rested: true, credits: 5000 }); if (rnd() < 0.04) dev({ night: true, monday: rnd() < 0.5, keys: rnd() < 0.3, cases: rnd() < 0.2 });
    const v = scans.view(a), t = v.takes.length ? pick(v.takes) : null, s = v.stations.length ? pick(v.stations) : null; if (t && rnd() < 0.06) dev({ hot: t.id });
    p.cmd = pick(["view", "buy", "tune", "tune", "tune", "take", "take", "take", "fix", "fix", "fix", "ask", "keep", "bin", "read", "read", "read", "answer", "answer", "answer", "place", "place", "fate", "listen", "listen", "send", "send", "send", "leave", "claim", "show", "show"]); delete p.dev;
    const ans = t && !odd() ? (dev({ id: t.id }).data as { ans: { mode: string; slant: number; shift: number; reads: Record<string, string> } } | undefined)?.ans ?? null : null, r = pick(SL.READ_IDS);
    p.id = odd() ? pick(nasty) : p.cmd === "tune" ? (v.signals.length ? pick(v.signals).id : "x") : p.cmd === "buy" ? pick(SL.GEAR_IDS) : p.cmd === "claim" ? pick(SL.SETS).id : t?.id ?? "x", p.hand = odd() ? pick(nasty) : Array.from({ length: odd() ? 7 : SL.STEPS }, () => rnd() * 2 - 1), p.narrow = odd() ? pick(nasty) : Array.from({ length: SL.STEPS }, () => (rnd() < 0.3 ? 1 : 0));
    p.mode = odd() ? pick(nasty) : p.cmd === "fix" && ans ? ans.mode : pick(SL.MODE_IDS), p.slant = odd() ? pick(nasty) : (ans?.slant ?? 0) + (rnd() - 0.5) * 0.12, p.shift = odd() ? pick(nasty) : (ans?.shift ?? 0) + Math.floor(rnd() * 14) - 7, p.read = odd() ? pick(nasty) : r, p.pick = p.cmd === "fate" ? pick(SL.FATE_IDS) : odd() || !ans ? pick(nasty) : ans.reads[r], p.x = odd() ? pick(nasty) : t?.shot.patch?.x ?? 0, p.y = odd() ? pick(nasty) : t?.shot.patch?.y ?? 0; if (r === "ritocco" && t?.shot.patch && !odd()) delete p.pick;
    p.st = odd() || !s ? pick(nasty) : s.id, p.city = odd() || !s?.candList.length ? pick(nasty) : pick(s.candList), p.khz = odd() ? pick(nasty) : v.asked && rnd() < 0.7 ? v.asked.khz : 3000 + Math.floor(rnd() * 3000) * 5, p.src = odd() ? pick(nasty) : rnd() < 0.4 ? "cartello" : pick(v.srcs).id, p.sign = odd() ? pick(nasty) : { ground: odd() ? pick(nasty) : pick(SL.GROUND_IDS), figure: odd() ? pick(nasty) : pick(SL.FIGURE_IDS), line: odd() ? pick(nasty) : Math.floor(rnd() * SL.LINES.length), hue: odd() ? pick(nasty) : Math.floor(rnd() * 6) };
  }
  if (act === "robot" && rnd() < 0.95) {
    const odd = () => rnd() < 0.05, dev = (q: Record<string, unknown>) => game.act(a.id, "robot", { cmd: "view", dev: true, ...q });
    let v = robot.view(a);
    if (!v.open && rnd() < 0.3) for (const k of RO.SLOT_IDS) dev({ piece: pick(RO.partsIn(k)), grade: 1 + Math.floor(rnd() * 5), quirk: pick(RO.QUIRK_IDS), known: rnd() < 0.5, worn: rnd() * 100 });
    if (rnd() < 0.12) dev({ full: true, due: rnd() < 0.6 });
    if (rnd() < 0.03) dev({ mem: 1 + Math.floor(rnd() * 5) });
    v = robot.view(a);
    const all = [...v.bag, ...RO.SLOT_IDS.map((k) => v.body[k]).filter(Boolean)] as typeof v.bag;
    p.cmd = v.run && rnd() < 0.8 ? "cmds" : v.ring && !v.ring.bout.end && rnd() < 0.8 ? "hand" : pick(["view", "mount", "mount", "mount", "wake", "wake", "name", "paint", "fix", "cure", "sell", "talk", "talk", "go", "go", "go", "cmds", "recall", "send", "send", "call", "read", "fight", "fight", "hand", "leave", "leave", "tale"]);
    delete p.dev;
    p.id = odd() ? pick(nasty) : p.cmd === "fight" ? (v.league.length ? pick(v.league).id : "x") : p.cmd === "fix" && rnd() < 0.5 ? "tutti" : (p.cmd === "mount" || p.cmd === "sell") && v.bag.length ? pick(v.bag).id : all.length ? pick(all).id : "x";
    p.name = odd() ? pick(nasty) : `Latta ${Math.floor(rnd() * 99)}`, p.coat = odd() ? pick(nasty) : pick(RO.COAT_IDS), p.opt = odd() ? pick(nasty) : p.cmd === "tale" ? pick(RO.TALE_WAYS)[0] : Math.floor(rnd() * 3), p.place = odd() ? pick(nasty) : pick(v.places).id;
    p.list = odd() ? pick(nasty) : Array.from({ length: 1 + Math.floor(rnd() * Math.max(1, v.specs.slots)) }, () => (rnd() < 0.02 ? pick(nasty) : pick(RO.CMD_IDS))), p.hand = odd() ? pick(nasty) : [0, 1, 2].map(() => pick(RO.MOVE_IDS));
    p.kind = odd() ? pick(nasty) : pick(RO.ERRAND_IDS), p.hours = odd() ? pick(nasty) : pick([1, 2, 4, 8]), p.to = odd() ? pick(nasty) : undefined;
  }
  if (act === "orbit" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = orbit.view(a), me = orbit.meOf(a);
    p.cmd = pick(["view", "buy", "book", "book", "catch", "catch", "eye", "eye", "office", "build", "build", "count", "sell", "reply", "hear", "talk", "command", "command", "name", "listen", "copy", "copy", "read", "read", "shift", rnd() < 0.2 ? "drop" : "view"]);
    delete p.dev;
    if (rnd() < 0.5) game.act(a.id, "orbit", { cmd: "view", dev: true, get: pick(OB.SAT_IDS), q: rnd() });
    if (rnd() < 0.05) game.act(a.id, "orbit", { cmd: "view", dev: true, due: true, pages: rnd() < 0.3, gear: rnd() < 0.3 });
    if (rnd() < 0.06) game.act(a.id, "orbit", { cmd: "view", dev: true, sheet: `${pick(OB.STATION_IDS)}:${Math.floor(rnd() * 3)}`, read: rnd() < 0.7 });
    const need: Record<string, string> = { office: "meteo", build: "occhi", count: "occhi", sell: "occhi", reply: "radio", hear: "ponte", talk: "casa", command: "spento" }, l = me.got.filter((g) => !need[p.cmd as string] || g.kind === need[p.cmd as string]), g = l.length ? pick(l) : null, sh = v.sheets.length ? pick(v.sheets) : null, live = v.passes.filter((x) => x.aos < v.now), st = v.stations.find((x) => x.on);
    p.got = odd() || !g ? pick(nasty) : g.id, p.i = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.n = odd() || !g?.opts ? pick(nasty) : pick(g.opts), p.to = odd() ? pick(nasty) : pick(Object.keys(OB.SELL)), p.how = odd() ? pick(nasty) : pick(Object.keys(OB.HEAR)), p.c = odd() ? pick(nasty) : pick(OB.CMD_IDS), p.order = odd() ? pick(nasty) : [0, 1, 2, 3, 4, 5, 6, 7];
    p.id = odd() ? pick(nasty) : p.cmd === "buy" ? pick(OB.GEAR_IDS) : p.cmd === "listen" || p.cmd === "copy" ? (st?.id ?? "marea") : p.cmd === "read" ? sh?.id : (p.cmd === "catch" || p.cmd === "eye") && live.length ? pick(live).id : v.passes.length ? pick(v.passes).id : "x";
    p.s = odd() ? pick(nasty) : Array.from({ length: odd() ? 7 : OB.LINES }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]), p.pick = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.sat = odd() ? pick(nasty) : pick(OB.SAT_IDS), p.name = odd() ? pick(nasty) : `Prova ${Math.floor(rnd() * 99)}`;
    p.groups = odd() ? pick(nasty) : ["12345", "", "00000", "9", odd() ? pick(nasty) : "44444"], p.page = odd() ? pick(nasty) : (sh?.station ?? "marea"), p.v = odd() ? pick(nasty) : String(Math.floor(rnd() * 99999)).padStart(5, "0");
  }
  if (act === "sky" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = sky.view(a), me = sky.meOf(a);
    p.cmd = v.chase && !v.chase.over && rnd() < 0.75 ? "step" : v.look && v.look.right === null && rnd() < 0.4 ? "name" : pick(["view", "map", "frames", "series", "table", "buy", "buy", "fix", "fix", "launch", "recover", "look", "look", "name", "spot", "spot", "answer", "answer", "day", "chase", "chase", "step", "deed", "deed", "deed", "saying"]);
    delete p.dev;
    const j = v.offers.length ? pick(v.offers) : null, al = v.alerts.length ? pick(v.alerts) : null, skies = ["sereno", "nuvole", "pioggia", "temporale", "nebbia", "neve", "vento", "afa"];
    p.open = rnd() < 0.3, p.who = odd() ? pick(nasty) : pick(["tua", "ufficio"]), p.days = odd() ? pick(nasty) : pick([7, 30]);
    p.city = odd() ? pick(nasty) : p.cmd === "day" && v.days.length ? pick(v.days).city : pick(towns);
    p.id = odd() ? pick(nasty) : p.cmd === "buy" || p.cmd === "fix" ? (p.cmd === "fix" ? (v.tools.find((t) => t.bad)?.id ?? "barometro") : pick(SK.TOOL_IDS)) : p.cmd === "name" ? pick(v.look?.opts ?? SK.CLOUD_IDS) : p.cmd === "answer" ? j?.id : p.cmd === "chase" ? (v.storms.length ? pick(v.storms).id : "x") : al?.id;
    p.how = odd() ? pick(nasty) : pick(SK.REMEDY_IDS), p.gas = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.zone = odd() ? pick(nasty) : Math.floor(rnd() * 6), p.band = odd() ? pick(nasty) : Math.floor(rnd() * 4);
    p.v = odd() ? pick(nasty) : j?.ask === "gradi" ? Math.floor(rnd() * 60) - 20 : j?.ask === "cielo" ? pick(skies) : pick([...SK.CONF]);
    p.w = odd() ? pick(nasty) : pick(skies), p.t = odd() ? pick(nasty) : Math.floor(rnd() * 60) - 20, p.wind = odd() ? pick(nasty) : Math.floor(rnd() * 4);
    p.k = odd() ? pick(nasty) : pick(["vai", "vai", "vai", "foto", "sonda", "aspetta", rnd() < 0.2 ? "via" : "foto"]);
    const go = v.chase ? pick([...SK.reach(v.chase).keys()]) : 0;
    p.x = odd() ? pick(nasty) : go % SK.CH_W, p.y = odd() ? pick(nasty) : Math.floor(go / SK.CH_W), p.deed = odd() || !al ? pick(nasty) : pick(al.deeds).id;
    if (rnd() < 0.1) me.day.d -= 1;
    if (rnd() < 0.08) for (const t of Object.values(me.tools)) t && (t.bad = pick(Object.keys(SK.TROUBLES)) as never);
    if (rnd() < 0.08) sky.world.alerts.length < 3 && game.act(a.id, "sky", { cmd: "view", dev: true, alert: `${pick(towns)}:${pick(["pioggia", "vento", "neve", "gelo"])}:${1 + Math.floor(rnd() * 3)}` });
  }
  if (act === "ledger" && rnd() < 0.94) {
    const odd = () => rnd() < 0.06;
    const v = ledger.view(a), me = ledger.meOf(a), x = pick(v.pieces);
    p.cmd = v.tuning && rnd() < 0.7 ? "turn" : pick(["view", "buy", "buy", "hang", "set", "set", "scrap", "tune", "series", "flows", "op", "star", "play", "duel", "duel", "claim", "guess", "guess", "read", "versus", "world", "export"]);
    delete p.dev;
    p.tz = odd() ? pick(nasty) : pick([-840, -300, 0, 60, 840]), p.range = odd() ? pick(nasty) : pick(Object.keys(RG.RANGES)), p.ids = odd() ? pick(nasty) : [pick(RG.METRIC_IDS), odd() ? pick(nasty) : pick(RG.METRIC_IDS)];
    p.kind = odd() ? pick(nasty) : pick(RG.GAUGE_IDS), p.finish = odd() ? pick(nasty) : pick(RG.FINISH_IDS), p.src = odd() ? pick(nasty) : pick([...RG.METRIC_IDS, ...RG.LIVE_IDS]), p.span = odd() ? pick(nasty) : pick(RG.SPAN_IDS), p.slot = odd() ? pick(nasty) : rnd() < 0.2 ? null : Math.floor(rnd() * RG.SLOTS_WALL);
    p.id = odd() ? pick(nasty) : ["op", "star", "play"].includes(p.cmd as string) ? (v.ops.length ? pick(v.ops).id : "x") : p.cmd === "claim" ? (v.duels.length ? pick(v.duels).id : "x") : p.cmd === "versus" ? pick([...game.agents.keys()]) : x.id;
    p.at = odd() ? pick(nasty) : Math.floor(rnd() * 101), p.m = odd() ? pick(nasty) : pick(RG.DUEL_IDS), p.level = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.i = odd() ? pick(nasty) : Math.floor(rnd() * 3), p.n = odd() ? pick(nasty) : Math.floor(rnd() * 60), p.w = odd() || !v.bulletins.length ? pick(nasty) : pick(v.bulletins).w;
    if (rnd() < 0.08) for (const q of me.days) q.d -= 1;
    if (rnd() < 0.05) for (const q of me.duels) q.until -= 4 * 86400_000;
    if (rnd() < 0.1) x.tunedAt = 0, me.pieces.forEach((q) => (q.tunedAt -= 9 * 86400_000));
  }
  if (act === "alias" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = alias.view(a), me = alias.state.me[a.id]!;
    p.cmd = pick(aliasCmds);
    delete p.dev;
    if (v.scene && rnd() < 0.9) p.cmd = pick(["answer", "answer", "answer", "answer", "answer", "answer", "note", "leave"]);
    const x = v.list.length ? pick(v.list) : null, k = x?.risks.length ? pick(x.risks) : null;
    if (x?.burning && rnd() < 0.5) p.cmd = "burn";
    if (k && rnd() < 0.3) p.cmd = "fix";
    p.id = odd() ? pick(nasty) : p.cmd === "buy" ? pick([...ID.TRICK_IDS, ...ID.OUTFIT_IDS]) : p.cmd === "wear" && rnd() < 0.3 ? null : x?.id;
    p.opt = odd() || !v.scene ? pick(nasty) : pick(v.scene.beat.opts).id;
    p.name = odd() ? pick(nasty) : pick(v.draft.names), p.job = odd() ? pick(nasty) : pick(ID.JOB_IDS), p.habit = odd() ? pick(nasty) : pick(v.draft.habits).id;
    p.trick = odd() ? pick(nasty) : pick(v.tricks), p.outfit = odd() ? pick(nasty) : pick(v.outfits);
    p.facts = odd() ? pick(nasty) : Object.fromEntries(v.draft.facts.map((q) => [q.topic, odd() ? pick(nasty) : Math.floor(rnd() * 5)]));
    p.place = odd() ? pick(nasty) : pick(ID.PLACE_IDS), p.invite = odd() ? pick(nasty) : pick(v.invites).id;
    p.how = odd() ? pick(nasty) : p.cmd === "tell" ? pick(["avvisa", "segnala"]) : pick(["sparisci", "confessa", "gemello"]);
    p.n = odd() ? pick(nasty) : Math.floor(rnd() * 12), p.pick = odd() ? pick(nasty) : [Math.floor(rnd() * 5), Math.floor(rnd() * 5)];
    p.risk = odd() || !k ? pick(nasty) : k.id, p.pid = odd() || !k?.fix[0] ? pick(nasty) : k.fix[0].pid;
    if (rnd() < 0.06) me.day.d -= 1;
    if (rnd() < 0.06) for (const q of me.list) for (const z of q.risks) z.due = 0;
    if (rnd() < 0.03 && me.list[0]) me.list[0].doubt = 98;
    if (rnd() < 0.02 && me.list[0]?.burning) me.list[0].burning.at = 0;
  }
  if (act === "court" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = court.view(a), me = court.state.me[a.id]!;
    p.cmd = pick(courtCmds);
    delete p.dev;
    if (v.verdict && rnd() < 0.6) p.cmd = v.verdict.pick ? pick(["pick", "pick", "appealCase"]) : "close";
    if (v.hearing && rnd() < 0.95) p.cmd = v.hearing.closing ? "closing" : v.hearing.stand?.done ? "next" : pick(["press", "object", "object", "object", "pass", "appeal", "power"]);
    const all = [...(v.own ? [v.own] : []), ...v.docket, v.week.c], c = pick(all);
    p.id = odd() ? pick(nasty) : p.cmd === "suit" ? pick(TB.SUIT_IDS) : p.cmd === "memo" ? (v.rivals.length ? pick(v.rivals).id : "x") : p.cmd === "pick" ? pick(["multa", "servizio"]) : c.id;
    p.side = odd() ? pick(nasty) : pick(["difesa", "accusa"]), p.do = odd() ? pick(nasty) : p.cmd === "plea" ? pick(["alza", "firma"]) : pick(TB.PREP_IDS);
    p.pid = odd() || !c.friends.length ? pick(nasty) : pick(c.friends).id, p.lawyer = odd() ? pick(nasty) : pick(TB.LAWYER_IDS), p.tone = odd() ? pick(nasty) : pick(TB.TONE_IDS);
    p.yes = odd() ? pick(nasty) : rnd() < 0.5, p.i = odd() ? pick(nasty) : Math.floor(rnd() * (p.cmd === "prep" ? 7 : 4)), p.doc = odd() || !v.hearing ? pick(nasty) : pick(v.hearing.docs).id;
    if (rnd() < 0.05) me.day.d -= 1;
    if (rnd() < 0.05) me.week.n -= 1;
    if (rnd() < 0.05) me.book.won += 3;
    if (rnd() < 0.08 && !me.own) game.charge(a, "accesso abusivo", 2, "fuzz", rnd() < 0.5), game.arrest(a, "fuzz"), (a.jailUntil = 0);
    if (rnd() < 0.02 && me.own) me.own.until = 0;
    if (rnd() < 0.03 && me.service) me.service.until = 0;
  }
  if (act === "calls" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = calls.view(a);
    const me = calls.state.me[a.id]!;
    p.cmd = pick(callsCmds);
    if (v.call && rnd() < 0.7) p.cmd = v.call.beat.quiz && rnd() < 0.7 ? "fact" : pick(["say", "say", "say", "ask", "hint", "bye"]);
    delete p.dev;
    p.mask = odd() ? pick(nasty) : pick(rnd() < 0.8 ? me.masks : CE.MASK_IDS), p.aim = odd() ? pick(nasty) : p.mask === "te" ? pick(["chiacchiera", "amici", "voce", "avviso", "scusa"]) : pick(CE.AIM_IDS);
    p.pid = odd() ? pick(nasty) : rnd() < 0.5 && v.people.length ? pick(v.people).id : pick(RESIDENTS).id;
    p.how = odd() ? pick(nasty) : pick(Object.keys(HOW)), p.k = odd() ? pick(nasty) : pick(CE.SET_KEYS);
    const ring = v.rings.length ? pick(v.rings) : null;
    p.id = odd() ? pick(nasty) : p.cmd === "fact" ? (v.call?.beat.quiz ? pick(v.call.beat.quiz.opts).id : "x") : p.cmd === "ring" ? ring?.id : p.cmd === "tap" ? pick(["cambia", "recita", "taci", "amico"]) : p.cmd === "learn" ? pick(CE.MASK_IDS) : p.cmd === "kit" ? pick(CE.KIT_KEYS) : pick(Object.keys((typeof p.k === "string" && CE.SETUP[p.k as "luce"]?.opts) || { x: 0 }));
    p.opt = odd() ? pick(nasty) : ring ? pick(ring.opts).id : "x";
    p.input = odd() ? pick(nasty) : v.shift && rnd() < 0.8 ? CE.shiftBot(v.shift.spec, rnd(), i) : [[rnd() * 50, 1, "taxi"]];
    if (me.shift && rnd() < 0.7) me.shift.at -= 90_000;
    if (rnd() < 0.08) me.day.d -= 1;
    if (rnd() < 0.1) for (const x of me.day.rings) x.at = Date.now() - 1;
    if (me.call && rnd() < 0.15) me.call.bel = 97;
    if (me.call && rnd() < 0.05) me.call.sus = 99;
    if (rnd() < 0.01) me.tap = 99;
  }
  if (act === "agency" && rnd() < 0.94) {
    const odd = () => rnd() < 0.05;
    const v = agency.view(a);
    const me = agency.state.me[a.id]!;
    const c = v.cases.length ? pick(v.cases) : null;
    const real = me.cases.find((x) => x.id === c?.id);
    const q = pick(v.chores);
    p.cmd = pick(agencyCmds);
    p.case = odd() ? pick(nasty) : c?.id;
    p.id = odd() ? pick(nasty) : p.cmd === "take" ? v.offers[0]?.id : p.cmd === "gear" ? pick(AG.GEAR_IDS) : p.cmd === "fate" ? (v.end?.fates.length ? pick(v.end.fates).id : "") : p.cmd === "lead" ? c?.leads.find((l) => !l.done)?.id : q?.id;
    p.key = odd() ? pick(nasty) : pick(AG.SET_KEYS);
    if (p.cmd === "setup" && !odd()) p.id = pick(Object.keys((typeof p.key === "string" && AG.SETUP[p.key as "muro"]?.opts) || { x: 0 }));
    p.name = odd() ? pick(nasty) : pick(AG.NAMES);
    p.pid = odd() ? pick(nasty) : p.cmd === "study" || p.cmd === "name" ? (rnd() < 0.2 && me.red.who ? me.red.who : (pick([...Object.keys(me.file), "c001"]))) : p.cmd === "choreEnd" ? (q?.live?.k === "volto" ? pick(q.live.faces).id : "c001") : c ? pick(c.suspects).id : "c001";
    const cards = c ? [...c.clues.map((x) => x.id), ...c.suspects.map((x) => `p:${x.id}`)] : ["x"];
    p.a = odd() ? pick(nasty) : pick(cards), p.b = odd() ? pick(nasty) : pick(cards), p.rel = odd() ? pick(nasty) : pick(["si", "no"]);
    if (real && rnd() < 0.5) (p.b = `v:${pick(real.p.cast)}`), (p.a = `a:${String(p.b).slice(2)}`);
    p.step = odd() ? pick(nasty) : pick(Object.keys(AG.STEPS)), p.how = odd() ? pick(nasty) : rnd() < 0.2 ? "banco" : pick(["franco", "scherzo", "calma", "complimento", "silenzio"]);
    p.i = odd() ? pick(nasty) : c?.scene?.spots.length ? pick(c.scene.spots).i : -1;
    p.spot = odd() ? pick(nasty) : q?.live?.k === "torcia" ? pick(q.live.scene.spots).i : -1;
    const tail = p.cmd === "choreEnd" ? (q?.live?.k === "segui" ? q.live.spec : null) : c?.tail?.spec;
    const stake = p.cmd === "choreEnd" ? (q?.live?.k === "finestra" ? q.live.spec : null) : c?.stake?.spec;
    p.inputs = odd() ? pick(nasty) : tail && rnd() < 0.6 ? tailBot(tail, rnd(), i) : [[Math.floor(rnd() * 90), Math.floor(rnd() * 6)], [100 + Math.floor(rnd() * 400), Math.floor(rnd() * 7)]];
    p.shots = odd() ? pick(nasty) : stake && rnd() < 0.6 ? stakePlan(stake).filter((e) => e.i >= 0).map((e) => [e.a + 0.8, e.w]) : [[rnd() * 70, Math.floor(rnd() * 13)]];
    if (p.cmd === "report") Object.assign(p, real && rnd() < 0.6 ? { who: real.p.who, how: real.p.how, why: real.p.why } : { who: p.pid, how: odd() ? pick(nasty) : pick(AG.MEAN_IDS), why: odd() ? pick(nasty) : pick(AG.MOTIVE_IDS) });
    // ogni tanto è un altro giorno, un'altra settimana, o qualcuno si è accorto di te
    if (rnd() < 0.05) me.day.d -= 1;
    if (rnd() < 0.08) (me.day.used = 0), (me.day.focus = 8), (me.day.stake = false);
    if (real && rnd() < 0.03) real.alarm = Math.floor(rnd() * 11);
    if (real && rnd() < 0.01) real.due = Date.now() - 1;
    if (real && rnd() < 0.05) real.at -= 20 * 3600_000;
    if (me.week && rnd() < 0.01) (me.week.n -= 1), (agency.state.cold[me.week.n] ??= {})[a.id] = 60;
    if (rnd() < 0.01) me.red.who = pick(Object.keys(me.file).concat("c001"));
  }
  // per strada: commissioni, regali, partite vere e registrazioni inventate
  if (act === "shop" && rnd() < 0.9) {
    p.cmd = pick(shopCmds);
    const town = pick(towns);
    const k = rnd() < 0.05 ? pick(SHOP_KINDS) : pick(shopsOf(town));
    p.city = rnd() < 0.05 ? pick(nasty) : town;
    p.kind = p.cmd === "play" ? "giochi" : rnd() < 0.04 ? pick(nasty) : k;
    p.id = rnd() < 0.05 ? pick(nasty) : pick([...(SHOPS[k]?.deals ?? []), ...(SHOPS[k]?.gifts ?? []), ...GIFTS.slice(0, 2)]).id;
    p.opt = pick(["azione", "spie", "comico", pick(SHOPS.video.deals[0]!.opts!).id, pick(nasty)]);
    p.cab = rnd() < 0.05 ? pick(nasty) : pick(rnd() < 0.8 ? cabsOf(town) : CABS.map((c) => c.id));
    p.pid = rnd() < 0.05 ? pick(nasty) : pick(RESIDENTS).id;
    p.i = rnd() < 0.1 ? pick(nasty) : Math.floor(rnd() * 5) - 1;
    if (p.cmd === "tape" || p.cmd === "score") {
      p.id = run?.id ?? "p1", p.steps = Math.floor(rnd() * 5000), p.tape = pick(["", "0A", "zzzz=", "5A7B9C", "0A0A", "!!", "x".repeat(400)]);
      if (run && p.cmd === "score" && rnd() < 0.6) { // una partita giocata sul serio, da un automa
        const c = run.cab as Parameters<typeof start>[0], s = start(c, run.seed), b = player(c, rnd(), run.seed), t = new Tape();
        while (s.t < 3000 && !s.over) { const m = b(s); t.put(s.t, m), step(c, s, m); }
        (p.tape = t.toString()), (p.steps = s.t);
      }
    }
    if (p.cmd === "dev") Object.assign(p, { reset: rnd() < 0.7, pulse: rnd() < 0.5, forget: rnd() < 0.3, strict: rnd() < 0.2 });
    if (p.cmd === "play") { const r = game.act(a.id, "shop", { ...p }); run = r.ok ? (r.data as typeof run) : run; }
    if (rnd() < 0.1) a.credits = Math.max(a.credits, 5000);
  }
  let wire: Record<string, unknown>;
  try {
    wire = JSON.parse(JSON.stringify(p)) as Record<string, unknown>; // quello che può arrivare davvero dalla rete
  } catch {
    continue;
  }
  const show = JSON.stringify(wire, (_, v: unknown) => (typeof v === "string" && v.length > 40 ? v.slice(0, 40) + "…" : v));
  current = `${a.handle} ${act} ${show}`;
  const before = players.map((x) => x.credits);
  const total = before.reduce((x, y) => x + y, 0);
  const t0 = performance.now();
  try {
    const r = game.act(a.id, act, wire);
    if (r.ok) okBy.set(act, (okBy.get(act) ?? 0) + 1);
    JSON.stringify(r);
  } catch (e) {
    report(`ECCEZIONE non gestita in act: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current);
  }
  const ms = performance.now() - t0;
  if (ms > 60) slow.set(act, Math.max(slow.get(act) ?? 0, Math.round(ms)));
  for (const [j, x] of players.entries()) {
    if (!Number.isFinite(x.credits)) report(`crediti non finiti dopo ${act}`, current);
    else if (x.credits < 0) report(`crediti negativi dopo ${act}`, current);
    else if (!Number.isInteger(x.credits) && Number.isInteger(before[j]!)) report(`crediti con decimali dopo ${act}`, current);
    if (![x.xp, x.heat, x.fame, x.ethics].every(Number.isFinite)) report(`xp/calore/fama non finiti dopo ${act}`, current), refill(x), (x.fame = 10), (x.ethics = 0);
    if (!Number.isFinite(x.credits) || x.credits < 0) x.credits = 50000;
  }
  const d = players.reduce((x, y) => x + y.credits, 0) - total;
  if (d > 0) gain.set(act, Math.max(gain.get(act) ?? 0, Math.round(d)));
  if (({} as Record<string, unknown>).a !== undefined || Object.keys(Object.prototype).length) report(`prototipo inquinato da ${act}`, current);
  if (days) passTime(i);
  else if (i % 7 === 0) {
    fake += pick([250, 2000, 20_000]);
    try {
      game.tick(250);
      travel.tick();
    } catch (e) {
      report(`ECCEZIONE nel battito: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current);
    }
  }
  if (i % 25 === 0)
    try {
      if (i % 500 === 0) for (const m of Object.values(world.keep)) m.save();
      JSON.stringify(game.stateFor(a.id, true));
    } catch (e) {
      report(`ECCEZIONE nello stato: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current);
    }
  if (i % 1500 === 0) players.forEach(refill);
}
if (days) {
  // si spegne e si riaccende: il mondo salvato si deve riaprire intero, e tutte le pagine con lui
  current = "riaccensione";
  try {
    for (const m of Object.values(world.keep)) m.save();
    game.flush();
    const again = new Game(new Store(join(dir, "s.db")), { toast() {} });
    const w2 = installWorld(again, () => {});
    for (const a of again.agents.values()) if (!a.npc) tour(again, a, w2.shops.home(a).city, () => {}, (pg, why) => { if (!/custodia|viaggio|a bordo/.test(why)) report(`dopo la riaccensione non si apre: ${pg.name}`, why); });
    for (let k = 0; k < 40; k += 1) (fake += 45_000), again.tick(45_000);
  } catch (e) {
    report(`la riaccensione non riesce: ${String((e as Error).stack).split("\n").slice(0, 2).join(" ")}`, current);
  }
  // uno stato che nell'ultima parte cresce ancora a passo costante, prima o poi riempie il disco
  const last = sizes.at(-1) ?? {};
  const mid = sizes[Math.floor(sizes.length / 2)] ?? {};
  const grow = Object.keys(last).map((k) => [k, last[k]!, last[k]! - (mid[k] ?? 0)] as const).sort((x, y) => y[2] - x[2]);
  console.log(`${days} giorni · stato ${Math.round(Object.values(last).reduce((x, y) => x + y, 0) / 1024)} kB · nella seconda metà: ${grow.slice(0, 8).map(([k, n, g]) => `${k} ${Math.round(n / 1024)} kB (${g >= 0 ? "+" : ""}${Math.round(g / 1024)})`).join(", ")}`);
  const l = tickMs.sort((x, y) => x - y);
  console.log(`battito: medio ${(l.reduce((x, y) => x + y, 0) / l.length).toFixed(1)} ms, 99 su 100 sotto ${l[Math.floor(l.length * 0.99)]?.toFixed(0)}, il peggiore ${l.at(-1)?.toFixed(0)}`);
  console.log(`pagine più lente: ${[...pageMs].sort((x, y) => y[1] - x[1]).slice(0, 6).map((x) => x.join(" ")).join(", ")}`);
  console.log(`testi letti ${seenText.size} · senza inglese ${untold.size}`);
  for (const k of [...untold.keys()].slice(0, Number(process.env.TESTI ?? 25))) console.log(`  ${k}`);
}
rmSync(dir, { recursive: true, force: true });
const lazy = [...new Set(actions)].filter((x) => !okBy.has(x));
console.log(`seme ${seed} · ${steps} azioni · mai riuscite: ${lazy.join(" ") || "nessuna"}`);
if (slow.size) console.log(`lente (ms): ${[...slow].map((x) => x.join(" ")).join(", ")}`);
console.log(`guadagno più alto in un'azione: ${[...gain].sort((x, y) => y[1] - x[1]).slice(0, 12).map((x) => x.join(" ")).join(", ")}`);
for (const [k, v] of [...bad].sort((x, y) => y[1].n - x[1].n)) console.log(`FAIL ×${v.n} ${k}\n       ${v.example}`);
if (!bad.size) console.log("tutto ok");
process.exit(bad.size ? 1 : 0);
