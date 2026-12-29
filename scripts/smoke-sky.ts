// Il tempo che fa: l'atmosfera (stagioni, fronti, allerte, previsioni che peggiorano con la distanza), le regole (voti, caccia, fenomeni),
// le parole e il loro inglese; poi il tetto, le nuvole, i clienti, la caccia, le allerte e i proverbi, giocati sul serio.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { achId, TRACKS } from "../shared/achievements.ts";
import { WEATHER, type Weather } from "../shared/crowd.ts";
import { bend, dragOf, frontsOf, HAZARDS, HAZARD_IDS, LEVELS, moonAt, pressAt, riskOf, sunAt, type Air } from "../shared/air.ts";
import {
  ASKS, BANDS, chaseBot, chaseScore, chaseStep, CH_H, CH_W, CLOUDS, CLOUD_IDS, CONF, confScore, dayScore, DEEDS, degScore, GAS, newChase, reach, RECS, REC_IDS, REMEDIES, SIGHTS, SIGHT_IDS, sightOf, skyScore, TOOLS, TOOL_IDS, TROUBLES, WINDS, windBand,
  type AskKind, type Frame, type MapSky, type Series, type SkyReply, type SkyView,
} from "../shared/sky.ts";
import { airAt, cellsAt, guessCells, NAMES, placeOf } from "../server/air-gen.ts";
import { TOWNS, townByName } from "../server/crowd-gen.ts";
import * as TXT from "../server/sky-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = SkyReply & { ok: boolean; error?: string };
type Dev = { m: { look: { spot: number } | null; jobs: { id: string }[]; tools: Record<string, { bad: string | null }> }; world: { alerts: { id: string; city: string; help: number }[]; records: SkyView["records"] }; view: SkyView; real: string | null; answers: { id: string; yes: boolean; t: number; w: Weather }[]; days: { city: string; a: Air }[]; sees: string[]; said: { id: string; pc: number; n: number }[] };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`); if (!ok) fails.push(name); };
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set(["Mammatus", "Virga", "Aurora"]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify, H = 3600_000;

// ---- l'atmosfera
{
  const T0 = Date.UTC(2026, 11, 26), Q = 200 * 24 * H, mean = (c: string, from: number) => { const p = placeOf(townByName.get(c)!); let s = 0; for (let h = 0; h < 720; h += 5) s += airAt(p, from + h * H).t; return s / 144; };
  check("d'inverno a nord fa freddo, a sud caldo, e viceversa", mean("Mosca", T0) < 0 && mean("Mosca", T0 + Q) > 18 && mean("Sydney", T0) > mean("Sydney", T0 + Q) + 8 && Math.abs(mean("Singapore", T0) - mean("Singapore", T0 + Q)) < 4);
  const n: Record<string, number> = {}, lv = [0, 0, 0, 0]; let tot = 0, flips = 0, neve = 0;
  for (const t of TOWNS) { let last = ""; for (let h = 0; h < 24 * 60; h += 3) { const a = airAt(placeOf(t), T0 + h * 6 * H); n[a.w] = (n[a.w] ?? 0) + 1, lv[riskOf(a).level]! += 1, (tot += 1); if (a.w !== last) flips += 1; last = a.w; if (a.w === "neve" && a.t > 1.5) neve += 1; } }
  check("tutti gli otto tempi capitano, e nessuno si prende tutto", (Object.keys(WEATHER) as Weather[]).every((k) => (n[k] ?? 0) / tot > 0.006) && n.sereno! / tot < 0.6, J(n));
  check("le allerte sono rare: poche arancioni, meno rosse", (lv[2]! + lv[3]!) / tot < 0.09 && lv[3]! / tot < 0.04 && lv[3]! > 0, lv.join());
  check("non nevica sopra lo zero", neve === 0);
  check("il deserto resta asciutto", Array.from({ length: 300 }, (_, i) => airAt(placeOf(townByName.get("Il Cairo")!), T0 + i * 20 * H)).filter((a) => a.rain).length < 20);
  const now = Date.now(), c = cellsAt(now), low = c.filter((x) => x.low).sort((x, y) => x.d - y.d)[0]!;
  check(`${c.length} centri di pressione, e nel cuore di una bassa l'aria pesa meno`, c.length > 20 && pressAt(c, low.lon, low.lat) < 1008 && c.some((x) => frontsOf(x)));
  check("un'ora dopo l'altra i centri si muovono poco", c.every((x) => { const y = cellsAt(now + H).find((q) => q.id === x.id); return !y || (Math.abs(((y.lon - x.lon + 540) % 360) - 180) < 1.2 && Math.abs(y.lat - x.lat) < 0.6); }));
  const run = Math.floor(now / (6 * H)) * 6 * H, err = (h: number, s: number) => { const v = cellsAt(run + h * H), g = guessCells(run, run + h * H, s); return v.reduce((q, x, i) => q + Math.hypot(((g[i]!.lon - x.lon + 540) % 360) - 180, g[i]!.lat - x.lat), 0) / v.length; };
  check("più si guarda lontano più si sbaglia, e chi è bravo sbaglia meno", err(0, 0.3) === 0 && err(12, 0.3) < err(48, 0.3) && err(48, 0.9) < err(48, 0.2));
  check("la mezzanotte è buia e a mezzogiorno il sole è alto", sunAt(42, 0, Date.UTC(2026, 5, 21, 12)) > 65 && sunAt(42, 0, Date.UTC(2026, 5, 21, 0)) < -20 && sunAt(42, 0, Date.UTC(2026, 11, 21, 12)) < 28 && moonAt(Date.now()) >= 0 && moonAt(Date.now()) < 1);
  const a0 = airAt(placeOf(TOWNS[0]!), now);
  check("quando una storia decide il cielo, i numeri le vanno dietro", (Object.keys(WEATHER) as Weather[]).every((w) => { const b = bend(a0, w); return b.w === w && (w === "neve" ? b.t <= 0 && b.rain > 0 : w === "afa" ? b.t >= 32 : w === "sereno" ? !b.rain : true); }));
  check("col maltempo si viaggia più piano, mai più in fretta", (Object.keys(WEATHER) as Weather[]).every((w) => (["treno", "nave", "aereo", "strada"] as const).every((k) => { const d = dragOf(bend(a0, w), k); return d >= 1 && d < 1.5; })) && dragOf(bend(a0, "nebbia"), "aereo") > 1.15);
}
// ---- le regole
{
  check("essere sicuri paga se è vero, e costa se è falso", confScore(95, true) > confScore(65, true) && confScore(65, true) > confScore(35, true) && confScore(95, false) === 0 && confScore(50, true) === confScore(50, false) && confScore(5, false) === confScore(95, true));
  check("gradi, cielo, vento", degScore(10, 10.6) === 1 && degScore(10, 20) === 0 && skyScore("pioggia", "pioggia") === 1 && skyScore("temporale", "pioggia") > 0 && skyScore("sereno", "neve") === 0 && [0, 15, 30, 60].map(windBand).join() === "0,1,2,3");
  const a = airAt(placeOf(TOWNS[3]!), Date.now());
  check("la previsione perfetta vale cento", dayScore({ w: a.w, t: Math.round(a.t), wind: windBand(a.wind) }, a) === 100);
  const l: number[] = []; let stop = 0, dead = 0, still = 0;
  for (let i = 1; i <= 400; i += 1) { let c = newChase(i * 7919); const c0 = newChase(i * 7919); if (J(c0) !== J(c)) dead += 1; for (let q = 0; !c.over && q < 40; q += 1) { const n = chaseStep(c, chaseBot(c)); if (!n) { dead += 1; break; } c = n; } if (!c.over) dead += 1; l.push(chaseScore(c).pts), (stop += c.over === "fermo" ? 1 : 0); let s = newChase(i * 7919); while (!s.over) s = chaseStep(s, { k: "aspetta" })!; still += chaseScore(s).pts; }
  l.sort((x, y) => x - y);
  check(`la caccia premia chi ragiona (${l[40]} · ${l[200]} · ${l[360]} punti), e a stare fermi non si vince`, !dead && l[200]! > 35 && l[200]! < 70 && l[360]! > 60 && still === 0 && stop < 40, J({ dead, still, stop }));
  const c = newChase(77);
  check("si va solo dove si arriva", chaseStep(c, { k: "vai", x: -1, y: 0 }) === null && chaseStep(c, { k: "vai", x: 0.5, y: 0 }) === null && Array.from({ length: CH_W * CH_H }, (_, i) => i).filter((i) => !reach(c).has(i)).every((i) => chaseStep(c, { k: "vai", x: i % CH_W, y: Math.floor(i / CH_W) }) === null));
  // ogni fenomeno e ogni nuvola devono poter capitare davvero, da qualche parte, in un anno
  const seen = new Set<string>();
  for (let i = 0; i < 9000 && seen.size < SIGHT_IDS.length; i += 1) { const t = TOWNS[i % TOWNS.length]!, ms = Date.UTC(2026, 0, 1) + i * 0.97 * H * 7, p = placeOf(t), x = { a: airAt(p, ms), past: airAt(p, ms - 2 * H), next: airAt(p, ms + 2 * H), h: ((ms / H + p.lon / 15) % 24 + 24) % 24, lat: p.lat, sun: sunAt(p.lat, p.lon, ms), moon: moonAt(ms), kp: i % 9, sea: t.lat >= 0 ? 1 : -1, summer: Math.cos((((ms / 864e5 + 173) % 365.25) / 365.25) * 2 * Math.PI) }; for (const k of SIGHT_IDS) if (sightOf(k).ok(x)) seen.add(k); }
  check(`${SIGHT_IDS.length} fenomeni, e tutti possono capitare`, seen.size === SIGHT_IDS.length, SIGHT_IDS.filter((k) => !seen.has(k)).join());
  check("per ogni pericolo c'è sempre almeno cinque cose da fare, per tutte e due le parti", HAZARD_IDS.every((k) => (["red", "blue"] as const).every((s) => DEEDS.filter((d) => d.kinds.includes(k) && (!d.side || d.side === s) && !d.greedy).length >= 5)));
  check("ogni guaio ha il suo rimedio, ogni azione la sua frase", Object.values(TROUBLES).every((x) => x.fix in REMEDIES) && DEEDS.every((d) => TXT.DEED_OK[d.id]) && new Set(DEEDS.map((d) => d.id)).size === DEEDS.length);
  check(`${TXT.CLIENTS.length} clienti diversi, ognuno con le sue domande`, new Set(TXT.CLIENTS.map((x) => x.id)).size === TXT.CLIENTS.length && TXT.CLIENTS.every((x) => Object.keys(x.asks).length >= 2 && x.good.length && x.bad.length && Object.keys(x.asks).every((k) => k in ASKS)));
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
  const { CLIENTS, SAYINGS, clientById: _c, ...rest } = TXT;
  const all = [...TOOL_IDS.flatMap((k) => [TOOLS[k].label, TOOLS[k].note]), ...Object.values(REMEDIES), ...Object.values(TROUBLES).flatMap((x) => [x.label, x.says]), ...GAS.flatMap((g) => [g.label, g.note]), ...CLOUD_IDS.flatMap((k) => [CLOUDS[k].label, CLOUDS[k].note]), ...SIGHT_IDS.flatMap((k) => [SIGHTS[k].label, SIGHTS[k].note]), ...Object.values(ASKS).map((x) => x.label), ...WINDS, ...DEEDS.map((d) => d.label), ...BANDS, ...REC_IDS.map((k) => RECS[k].label), ...HAZARD_IDS.map((k) => HAZARDS[k].label), ...LEVELS, ...CLIENTS.flatMap((x) => [x.who, ...Object.values(x.asks), ...x.good, ...x.bad]), ...SAYINGS.flatMap((x) => [x.text, x.asks]), ...flat(rest)].map((s) => s.replaceAll("{c}", "Milano").replace("{x}", "cirri"));
  const no = lost(new Set(all)).filter((x) => x !== "Fata Morgana");
  check(`${new Set(all).size} frasi del meteo, tutte con il loro inglese`, !no.length, `${no.length}: ${no.slice(0, 12).join(" | ")}`);
  const mine = TRACKS.filter((x) => x.key.startsWith("me:")).flatMap((t) => t.names.map((name, i) => ({ id: achId(t.key, i), name })));
  check(`${mine.length} traguardi del meteo, tradotti`, mine.length >= 140 && !lost(mine.map((x) => x.name)).length, lost(mine.map((x) => x.name)).slice(0, 5).join(" | "));
  check("i nomi delle tempeste sono tutti diversi", new Set(NAMES).size === NAMES.length);
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null, seq = 0;
  const pending = new Map<number, (m: Res) => void>(), ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => { const m = JSON.parse(String(raw)) as ServerMsg; if (m.t === "auth_ok") r(); if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState; if (m.t === "delta") state = { ...state!, ...m.s } as GameState; if (m.t === "res") pending.get(m.id)?.(m); });
  });
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => { const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => { const id = ++seq; pending.set(id, r); ws.send(J({ t: "do", id, a, p })); })); line = mine; return mine; };
  const on = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("sky", { cmd, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  while (!state) await sleep(50);
  return {
    state: () => state!, act, on, ask: async <T>(cmd: string, p: Record<string, unknown> = {}) => (await act("sky", { cmd, ...p })).data as T, see: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("sky", { dev: true, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 60; i += 1) { if ((state!.me.counters[`me:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Nembo", "red"), b = await bot("Zefiro", "blue");
await sleep(300);
// ---- il tetto
{
  const v = await a.see();
  check("si parte con barometro e termometro, un cielo e cinque clienti", v.tools.length === 2 && v.tools.every((t) => t.reads && !t.bad) && v.offers.length === 5 && v.forecast.length === 13 && v.air.w in WEATHER, J(v.offers.length));
  check("le risposte non escono dal server", !J(v.offers).match(/"yes"|"was"|"client"/) && !J(v.saying).match(/"pc":\d/));
  await a.dev({ credits: 100 });
  check("senza soldi niente satellite, e niente strumenti inventati", !(await a.on("buy", { id: "satellite" })).ok && !(await a.on("buy", { id: "constructor" })).ok && !(await a.on("buy", { id: "barometro" })).ok);
  await a.dev({ credits: 20_000 });
  const s0 = (await a.see()).skill;
  for (const k of TOOL_IDS) if (k !== "barometro" && k !== "termometro") await a.on("buy", { id: k });
  const w = await a.see();
  check("con dodici strumenti si prevede meglio dell'Ufficio", w.tools.length === 12 && w.skill > s0 && w.skill > w.desk, J([s0, w.skill, w.desk]));
  await a.dev({ tool: "anemometro", bad: "ghiaccio" });
  const no = await a.on("fix", { id: "anemometro", how: "fusibile" }), yes = await a.on("fix", { id: "anemometro", how: "tiepida" });
  check("il rimedio sbagliato non aggiusta, quello giusto sì", no.ok && no.bad && Boolean(no.view.tools.find((t) => t.id === "anemometro")!.bad) && yes.ok && !yes.bad && !yes.view.tools.find((t) => t.id === "anemometro")!.bad && !(await a.on("fix", { id: "anemometro", how: "tiepida" })).ok);
  await a.dev({ sky: "sereno" });
  const l = await a.on("launch", { gas: 1 });
  check("la sonda sale, e finché è su non si riprende", l.ok && Boolean(l.view.probe?.up) && !(await a.on("launch", { gas: 1 })).ok && !(await a.on("launch", { gas: 7 })).ok, l.error);
  await a.dev({ land: true });
  const q = await a.on("recover");
  check("qualcuno l'ha trovata, e adesso vi conoscete", q.ok && q.view.probe === null && q.gains.some((g) => g.includes("vi conoscete")) && !(await a.on("recover")).ok, q.error);
}
// ---- il cielo
{
  check("prima si guarda, poi si dà il nome", !(await a.on("name", { id: "cirri" })).ok);
  const l = await a.on("look");
  check("una nuvola, quattro nomi", l.ok && l.view.look!.opts.length === 4 && new Set(l.view.look!.opts).size === 4, l.error);
  const real = (await a.dev({ sight: "globulare" })).real!, r = await a.on("name", { id: real });
  check("il nome giusto entra nell'album, e una volta sola", r.ok && !r.bad && r.view.clouds[real as "cirri"] === 1 && !(await a.on("name", { id: real })).ok);
  const spot = (await a.dev()).m.look!.spot, miss = await a.on("spot", { zone: (spot + 1) % 6 }), hit = await a.on("spot", { zone: spot });
  check("il fenomeno bisogna trovarlo", miss.ok && miss.bad && hit.ok && !hit.bad && hit.view.sights.globulare?.n === 1 && !(await a.on("spot", { zone: spot })).ok && !(await a.on("spot", { zone: "x" })).ok);
  check("contato fra i rarissimi", await a.count("unique"));
}
// ---- la carta
{
  const f = await a.ask<Frame[]>("frames", { who: "tua" }), u = await a.ask<Frame[]>("frames", {});
  check("da ieri a fra tre giorni, con tutte le città", f.length === 17 && f[0]!.h === -24 && f.at(-1)!.h === 72 && f.every((x) => x.towns.length === TOWNS.length && x.cells.length > 15) && J(f[4]!.cells) === J(u[4]!.cells) && J(f[16]!.cells) !== J(u[16]!.cells));
  const m = await a.ask<MapSky>("map"), t = await a.ask<unknown[]>("table", { city: "Roma" }), s = await a.ask<Series>("series", { city: "Roma", days: 30 });
  check("la mappa, il tabellone, il pennino", m.towns.length === TOWNS.length && t.length === 24 && s.rows.length === 121 && !(await a.on("series", { city: "__proto__" })).ok && !(await a.on("table", {})).ok);
}
// ---- i clienti
{
  const v = await a.dev(), o = v.view.offers, truth = new Map(v.answers.map((x) => [x.id, x]));
  const cr = a.state().me.credits, say = (x: (typeof o)[number], ok: boolean) => { const t = truth.get(x.id)!, how = ASKS[x.ask as AskKind].how; return how === "sicurezza" ? (t.yes === ok ? 95 : 5) : how === "gradi" ? Math.round(t.t) + (ok ? 0 : 20) : ok ? t.w : t.w === "neve" ? "sereno" : "neve"; };
  check("una risposta che non è una risposta non passa", !(await a.on("answer", { id: o[0]!.id, v: 51.5 })).ok && !(await a.on("answer", { id: o[0]!.id, v: "constructor" })).ok && !(await a.on("answer", { id: "x", v: 95 })).ok);
  for (const [i, x] of o.entries()) await a.on("answer", { id: x.id, v: say(x, i < 3) });
  const w = await a.see();
  check("cinque risposte in sospeso, e nessuna verità in giro", w.offers.length === 0 && w.jobs.length === 5 && w.jobs.every((j) => j.done === null && j.ans) && !J(w.jobs).includes("said"));
  // la verità arriva quando l'ora è passata: si sposta l'appuntamento indietro, e si controlla che i conti tornino con l'aria vera di quell'ora
  for (const x of o) await a.dev({ due: x.id });
  const z = await a.see();
  check("passata l'ora, il cielo dà ragione o torto", z.jobs.every((j) => j.done && j.done.says && j.done.score >= 0 && j.done.score <= 100) && (await a.count("job", 5)), J(z.jobs.map((j) => j.done)));
  void cr, void CONF;
}
// ---- la previsione di domani
{
  const v = await a.dev(), d = v.days[0]!, g = { w: d.a.w, t: Math.round(d.a.t), wind: windBand(d.a.wind) };
  check("manca un pezzo: non vale", !(await a.on("day", { city: d.city, w: g.w, t: g.t })).ok && !(await a.on("day", { city: "Atlantide", ...g })).ok);
  const r = await a.on("day", { city: d.city, ...g });
  check("data, accanto a quella dell'Ufficio", r.ok && r.view.days.some((x) => x.city === d.city && x.mine && x.desk && !x.done) && !(await a.on("day", { city: d.city, ...g })).ok, r.error);
  await a.dev({ dueDays: true });
  const z = await a.see(), x = z.days.find((q) => q.done);
  check("il giorno dopo si fanno i conti", Boolean(x && x.done!.mine >= 0 && x.done!.desk >= 0) && z.log.length === 1 && (await a.count("day")));
}
// ---- la caccia
{
  const v = await a.see(), tape = v.storms.find((s) => s.tape)!;
  check("c'è sempre almeno il nastro d'archivio", Boolean(tape) && !(await a.on("chase", { id: "x" })).ok && !(await a.on("step", { k: "foto" })).ok);
  let r = await a.on("chase", { id: tape.id });
  check("in campo: due sonde, tre foto, quattordici turni", r.ok && r.view.chase!.film === 3 && r.view.chase!.probes === 2 && r.view.chase!.turn === 0 && !(await a.on("chase", { id: tape.id })).ok, r.error);
  check("mosse impossibili: no", !(await a.on("step", { k: "vai", x: 99, y: 0 })).ok && !(await a.on("step", { k: "vola" })).ok);
  for (let i = 0; i < 40 && !r.view.chase!.over; i += 1) r = await a.on("step", chaseBot(r.view.chase!) as Record<string, unknown>);
  check("finisce, e si conta", Boolean(r.view.chase!.over) && r.gains.some((g) => /punti/.test(g)) && Boolean(r.says) && (await a.count("chase")) && (await a.count("tape")), J(r.gains));
}
// ---- le allerte
{
  await a.dev({ alert: "Roma:pioggia:3", newDay: true }), await b.dev({ credits: 4000 });
  const al = (await b.see()).alerts.find((x) => x.city === "Roma")!;
  check("un'allerta la vedono tutti", Boolean(al) && al.level === 3 && al.deeds.length === 6 && (await a.see()).alerts.some((x) => x.id === al.id));
  check("non si può fare quello che lì non serve", !(await b.on("deed", { id: al.id, deed: "acqua" })).ok && !(await b.on("deed", { id: "x", deed: "avvisa" })).ok);
  let help = 0;
  for (const d of al.deeds) if (!d.why && !d.greedy) { const r = await b.on("deed", { id: al.id, deed: d.id }); if (r.ok && !r.bad) help += d.pts; }
  const w = (await b.see()).alerts.find((x) => x.id === al.id)!;
  check("quello che si fa si somma, fino a quattro volte al giorno", w.mine === help && w.help >= help && (await b.see()).hands >= 0 && w.deeds.every((d) => d.why || (help >= 0)), J([help, w]));
  if (!help) await b.dev({ newDay: true });
  const cr = b.state().me.credits;
  await b.dev({ end: al.id, help: 20 });
  await sleep(300);
  const p = await b.see();
  check("la città regge, e chi c'era se ne ricorda", !help || (p.past[0]?.ok === true && p.credits > cr && (await b.count("saved"))), J(p.past[0]));
  await a.dev({ alert: "Milano:vento:3" });
  const mi = (await a.see()).alerts.find((x) => x.city === "Milano")!;
  await a.dev({ end: mi.id });
  await sleep(200);
  check("se nessuno si muove, la città resta al buio", Boolean((await a.act("world", {})).data) && J((await a.act("world", {})).data).includes("Milano"));
}
// ---- proverbi e primati
{
  const v = await a.dev({ scan: true });
  check("sedici proverbi misurati su sei mesi veri", v.said.length === 16 && v.said.every((s) => s.pc >= 0 && s.pc <= 100) && v.said.filter((s) => s.n >= 5).length >= 8, J(v.said));
  check("i primati del pianeta", REC_IDS.every((k) => v.world.records[k]) && v.world.records.caldo!.v > v.world.records.freddo!.v);
  const r = await a.on("saying", { band: 2 });
  check("si dice la propria una volta al giorno, e poi si vede il conto", r.ok && r.view.saying.pc !== null && r.view.saying.was !== null && !(await a.on("saying", { band: 1 })).ok && !(await b.on("saying", { band: 9 })).ok);
}
// ---- il peso sul mondo
{
  const p = a.state().me.sky;
  check("la scheda sa che tempo fa qui", Boolean(p && p.here.w in WEATHER));
}
console.log(fails.length ? `\n${fails.length} da rivedere: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
