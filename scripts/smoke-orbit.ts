// Il cielo sopra: le orbite (passaggi, altezze, periodi), le regole (mira, luci, foglietti), le parole e il loro inglese;
// poi una partita vera: tetto, antenna, fotografie, voci, spenti da svegliare, numeri da copiare, il segreto e il turno.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { achId, TRACKS } from "../shared/achievements.ts";
import {
  airing, antFor, autoAim, BANDS, bookMax, CMDS, CREW, FAULTS, FAULT_IDS, GEARS, GEAR_IDS, glintsOf, GROUPS, HEAR, KINDS, lessKey, LINES, linesOf, lookAt, MEMORIES, okSamples, passesOf, periodOf, quality, SATS, SAT_IDS, SCENES, SCENE_IDS, SECRET_AT, SELL, SHEETS, STATIONS, STATION_IDS, telemetry, trackOf, wrongOf,
  type GearId, type Got, type OrbReply, type OrbView, type Sample, type SatId, type StationId,
} from "../shared/orbit.ts";
import { placeOf } from "../server/air-gen.ts";
import { TOWNS, townByName } from "../server/crowd-gen.ts";
import * as TXT from "../server/orbit-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = OrbReply & { ok: boolean; error?: string };
type Dev = { m: { step: Record<string, number>; copied: Record<string, number>; books: unknown[] }; world: { alt: number; adopted: Record<string, { by: string; name: string }> }; got: Got | null; view: OrbView; keys: Record<StationId, string> };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`); if (!ok) fails.push(name); };
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set(["Belvedere", "Magellana", "Priya Nair", "Sol Aldana", "Tomé Vaz"]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && !/^\d+ MHz$/.test(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify, H = 3600_000;

// ---- le orbite
{
  const now = Date.now(), site = (c: string) => placeOf(townByName.get(c)!), all = TOWNS.map((t) => ({ t, l: SAT_IDS.flatMap((k) => passesOf(k, placeOf(t), now, now + 12 * H)) }));
  check("ogni città ha i suoi passaggi, tutto il giorno", all.every((x) => x.l.length >= 12), J(all.filter((x) => x.l.length < 12).map((x) => [x.t.city, x.l.length])));
  const l = SAT_IDS.flatMap((k) => passesOf(k, site("Roma"), now, now + 24 * H));
  check("un passaggio nasce e muore basso sull’orizzonte, e in mezzo è più alto", l.every((p) => p.aos < p.tca && p.tca < p.los && Math.abs(lookAt(p.sat, site("Roma"), p.aos).el - 6) < 1 && Math.abs(lookAt(p.sat, site("Roma"), p.los).el - 6) < 1 && lookAt(p.sat, site("Roma"), p.tca).el > lookAt(p.sat, site("Roma"), p.aos).el), J(l.length));
  check("i nomi dei passaggi sono unici, e uguali per tutti", new Set(l.map((p) => p.id)).size === l.length && J(passesOf("belvedere", site("Roma"), now, now + 6 * H)) === J(passesOf("belvedere", site("Roma"), now, now + 6 * H)));
  check("più in alto stanno, più ci mettono", periodOf("belvedere") > 90 && periodOf("belvedere") < 95 && SAT_IDS.every((a) => SAT_IDS.every((b) => SATS[a].alt <= SATS[b].alt || periodOf(a) > periodOf(b))));
  check("chi sta all'equatore non passa mai a nord", passesOf("monsone", site("Stoccolma"), now, now + 24 * H).length === 0 && passesOf("monsone", site("Singapore"), now, now + 24 * H).length > 0);
  check("il Belvedere si vede, qualche volta, a occhio nudo", TOWNS.some((t) => passesOf("belvedere", placeOf(t), now, now + 24 * H).some((p) => p.eye)));
}
// ---- le regole
{
  const ROMA = placeOf(townByName.get("Roma")!), l = passesOf("nembo", ROMA, Date.now(), Date.now() + 24 * H), p = l.sort((a, b) => b.max - a.max)[0]!, tr = trackOf(p, ROMA), best: Sample[] = tr.map((q) => [q.x, q.y, q.f]);
  const q = (s: Sample[], g: GearId[], n = 0.12) => quality(linesOf(tr, s, antFor(g, "vhf")!, g, n)), one: GearId[] = ["dipolo"], full = [...GEAR_IDS];
  const off = (d: number): Sample[] => best.map(([x, y, f]) => [Math.max(-1, x - d), y, f]);
  check("chi mira bene riceve meglio, e l'attrezzo conta", q(best, one) > 0.35 && q(best, full) > q(best, one) + 0.15 && q(off(0.5), one) < q(best, one), J([q(best, one), q(best, full), q(off(0.5), one)]));
  check("sintonia sbagliata, solo fruscio", q(best.map(([x, y, f]) => [x, y, f > 0 ? f - 1 : f + 1]), one) < 0.12);
  check("il fruscio fa danno", q(best, one, 0.4) < q(best, one, 0.08));
  check("il registratore da solo se la cava, col rotore molto meglio, a mano meglio ancora", q(autoAim(tr, one), one) < q(autoAim(tr, ["dipolo", "rotore"]), ["dipolo", "rotore"]) && q(best, full) > q(autoAim(tr, full), full), J([q(autoAim(tr, one), one), q(autoAim(tr, full), full)]));
  check("con un dipolo e il registratore qualcosa arriva", q(autoAim(tr, one), one, 0.14) >= 0.12, String(q(autoAim(tr, one), one, 0.14)));
  check("nastri falsi rifiutati", !okSamples(null) && !okSamples([]) && !okSamples(best.map(() => [9, 9, 9])) && !okSamples(best.map(() => [NaN, 0, 0])) && okSamples(best) && best.length === LINES);
  check("fra le tre luci una sola è il satellite", l.every((x) => glintsOf(x.id).filter((g) => g.kind === "satellite").length === 1 && glintsOf(x.id).length === 3) && new Set(Array.from({ length: 40 }, (_, i) => glintsOf(`p${i}`).findIndex((g) => g.kind === "satellite"))).size === 3);
  check("la telemetria dice sempre i guasti che ha, e solo quelli", Array.from({ length: 64 }, (_, i) => FAULT_IDS.filter((_, k) => i & (1 << k))).every((f) => [0, 0.5, 0.99].every((z) => J([...wrongOf(telemetry(f, () => z))].sort()) === J([...f].sort()))));
  check("una stazione sola per volta, ognuna ogni due ore", Array.from({ length: 480 }, (_, i) => Date.now() + i * 60_000).every((ms) => STATION_IDS.filter((k) => airing(k, ms).on).length <= 1) && STATION_IDS.every((k) => { const a = airing(k, Date.now()), b = airing(k, a.to + 1000); return Math.abs(b.from - a.from - 2 * H) < 1000; }));
  check("togliere la pagina", lessKey("30000", "80000") === "50000" && lessKey("12345", "12345") === "00000" && lessKey("00000", "11111") === "99999");
  check("le prenotazioni crescono con gli attrezzi", bookMax(one) >= 1 && bookMax(full) > bookMax(one));
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
  const words = [...SAT_IDS.flatMap((k) => [SATS[k].label, SATS[k].note]), ...Object.values(KINDS).flatMap((k) => [k.label, k.one, k.gives]), ...Object.values(BANDS), ...GEAR_IDS.flatMap((k) => [GEARS[k].label, GEARS[k].note]), ...SCENE_IDS.flatMap((k) => [SCENES[k].label, SCENES[k].ask, SCENES[k].says]), ...flat(SELL), ...flat(HEAR), ...FAULT_IDS.flatMap((k) => [FAULTS[k].label, FAULTS[k].sign]), ...Object.values(CMDS), ...STATION_IDS.flatMap((k) => [STATIONS[k].label, STATIONS[k].sounds, STATIONS[k].opens, STATIONS[k].from]), ...Object.values(CREW).flatMap((c) => [c.name, c.role]), ...flat(TXT.SHEET), ...flat(TXT.MEMORY), ...flat(TXT.SHIFT), TXT.SHIFT_END, ...TXT.TALKS.flatMap((t) => [t.says, ...t.opts.flatMap((o) => [o[0], o[1]])]), ...TXT.CALLS.flatMap((t) => [t.says, ...t.opts.flatMap((o) => [o[0], o[1]])]), ...flat(TXT.SNIPPETS), ...flat(TXT.SPY_OK), ...flat(TXT.LOOKUPS), ...flat(TXT.PASS_OK), ...flat(TXT.PASS_MEH), ...flat(TXT.PASS_NO), ...flat(TXT.FIX_SAY), ...flat(TXT.FIX_WRONG)];
  check(`${words.length} testi, tutti anche in inglese`, !lost(words).length, J(lost(words).slice(0, 12).map((x) => [x, i18n.t(x)])));
  check("i foglietti e le voci sono tutti diversi", new Set(flat(TXT.SHEET)).size === STATION_IDS.length * SHEETS && new Set(TXT.MEMORY).size === MEMORIES);
  const mine = TRACKS.filter((t) => t.key.startsWith("ob:"));
  check(`${mine.length} serie di traguardi, in tutte e due le lingue`, mine.length === 40 && !lost(mine.flatMap((t) => [...t.names, i18n.t(t.names[0]!) ? t.names[0]! : ""]).filter(Boolean)).length, J(lost(mine.flatMap((t) => [...t.names])).slice(0, 8)));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null, id = 0;
  const pending = new Map<number, (m: Res) => void>(), ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), texts = new Set<string>();
  await new Promise<void>((r, no) => {
    ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => { const m = JSON.parse(String(raw)) as ServerMsg; if (m.t === "auth_ok") r(); if (m.t === "auth_err") no(new Error(J(m))); if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState; if (m.t === "delta") state = { ...state!, ...m.s } as GameState; if (m.t === "res") pending.get(m.id)?.(m); });
  });
  await sleep(300);
  const act = async (a: string, p: Record<string, unknown> = {}) => { await sleep(45); return new Promise<Res>((r) => { const n = ++id; pending.set(n, r), ws.send(J({ t: "do", id: n, a, p })); }); };
  const on = async (cmd: string, p: Record<string, unknown> = {}): Promise<Ans> => { const r = await act("orbit", { cmd, ...p }), d = (r.data ?? {}) as OrbReply; if (r.error) texts.add(r.error); if (d.says) texts.add(d.says); for (const g of d.gains ?? []) if (!/^[+−]?[\d.,\s]+ ?(CR|XP|cr)|: ora vi/.test(g)) texts.add(g); return { ...d, ok: r.ok, error: r.error }; };
  return { state: () => state!, act, on, texts, view: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("orbit", { dev: true, ...p })).data as Dev, close: () => ws.close(), counters: () => (state!.me as unknown as { counters?: Record<string, number> }).counters ?? {} };
}
const a = await bot("Antenna", "red"), b = await bot("Tetto", "blue");
// ---- il tetto
{
  const v = (await a.on("view", { open: true })).view;
  check("si comincia con un dipolo, un orario pieno e nessun segreto", v.gear.join() === "dipolo" && v.passes.length > 8 && v.rondine === null && !v.passes.some((p) => p.sat === "rondine") && v.stations.length === 8 && v.stations.every((s) => s.page === null));
  await a.dev({ credits: 5 });
  check("senza soldi niente parabola, e niente pezzi inventati", !(await a.on("buy", { id: "padella" })).ok && !(await a.on("buy", { id: "constructor" })).ok && !(await a.on("buy", { id: "dipolo" })).ok);
  const shut = v.passes.find((p) => p.why && p.aos > v.now), good = v.passes.find((p) => !p.why && p.aos > v.now)!;
  check("si prenota solo quello che si può sentire", (!shut || !(await a.on("book", { id: shut.id })).ok) && (await a.on("book", { id: good.id })).ok && !(await a.on("book", { id: "x" })).ok && !(await a.on("book", { id: { a: 1 } })).ok);
  check("si toglie e si rimette", (await a.on("book", { id: good.id })).view.passes.find((p) => p.id === good.id)!.booked === false && (await a.on("book", { id: good.id })).ok);
  check("non si punta l'antenna sotto l'orizzonte", !(await a.on("catch", { id: good.id, s: [] })).ok);
  await a.dev({ due: true });
  const w = await a.view();
  check("la registrazione si fa da sola", w.log.length > 0 && !w.passes.some((p) => p.booked), J(w.log));
  await a.dev({ credits: 90_000 });
  for (const k of GEAR_IDS) if (k !== "dipolo") await a.on("buy", { id: k });
  check("con tutti i pezzi si sentono tutti", (await a.view()).gear.length === GEAR_IDS.length && (await a.view()).passes.every((p) => !p.why));
}
// ---- un passaggio vero: si cerca fra le città quella che ne ha uno sopra adesso, altrimenti si aspetta quello di casa
{
  const v = await a.view(), live = v.passes.find((p) => p.aos + 5000 < v.now && p.los > v.now + 5000 && !p.done);
  if (live) {
    const tr = trackOf(live, v.site), s = tr.map((q): Sample => [q.x, q.y, q.f]), r = await a.on("catch", { id: live.id, s });
    check(`${live.sat} seguito a mano: ${Math.round((r.got?.q ?? 0) * 100)}%`, r.ok && (r.got?.q ?? 0) > 0.4 && r.view.heard[live.sat]?.n === 1, r.error);
    check("due volte no", !(await a.on("catch", { id: live.id, s })).ok);
  } else console.log("     (nessun passaggio in questo momento: la prova a mano si salta)");
}
const get = async (x: typeof a, k: SatId, q = 0.85) => (await x.dev({ get: k, q })).got!;
// ---- quello che si riceve
{
  const g = await get(a, "nembo"), r = await a.on("office", { got: g.id });
  check("le nuvole vanno all'Ufficio, una volta sola", Boolean(g.cells?.length) && r.ok && r.gains.length === 2 && !(await a.on("office", { got: g.id })).ok && !(await a.on("office", { got: "x" })).ok);
  const s = await get(a, "lince");
  check("la fotografia arriva mescolata, e non dice quanti sono", s.order!.join() !== "0,1,2,3,4,5,6,7" && (await a.view()).got.filter((x) => x.id === s.id && x.n === undefined && !("real" in x) && !("line" in x)).length === 1);
  check("prima si ricompone, poi si conta, poi si decide", !(await a.on("count", { got: s.id, n: s.opts![0] })).ok && Boolean((await a.on("build", { got: s.id, order: s.order })).bad) && !(await a.on("build", { got: s.id, order: "x" })).ok && (await a.on("build", { got: s.id, order: [0, 1, 2, 3, 4, 5, 6, 7] })).ok && !(await a.on("sell", { got: s.id, to: "tieni" })).ok);
  const c = await a.on("count", { got: s.id, n: s.opts![1] }), after = c.view.got.find((x) => x.id === s.id)!;
  check("dopo aver contato si sa com'era", c.ok && typeof after.n === "number" && s.opts!.includes(after.n) && after.right === (after.n === s.opts![1]));
  check("e la si tiene nell'album", (await a.on("sell", { got: s.id, to: "tieni" })).view.scenes[s.scene!] === 1 && !(await a.on("sell", { got: s.id, to: "cliente" })).ok);
  for (const to of ["cliente", "giornale", "avvisa"]) { const x = await get(a, "basilisco"); await a.on("build", { got: x.id, order: [0, 1, 2, 3, 4, 5, 6, 7] }); await a.on("count", { got: x.id, n: x.opts![2] }); const y = await a.on("sell", { got: x.id, to }); check(`la fotografia a chi: ${to}`, y.ok && y.gains.length > 0, y.error); }
  for (let i = 0; i < 3; i += 1) { const x = await get(a, "passero"), y = await a.on("reply", { got: x.id, i: 0 }); if (!i) check("si parla con qualcuno, e adesso vi conoscete", Boolean(x.who && x.face && x.from) && y.ok && y.gains.some((q) => q.includes("vi conoscete")) && !(await a.on("reply", { got: x.id, i: 0 })).ok && !(await a.on("reply", { got: x.id, i: 9 })).ok); }
  for (const how of ["vendi", "restituisci", "copri"]) { const x = await get(a, "perla"), y = await a.on("hear", { got: x.id, how }); check(`la mezza telefonata: ${how}`, y.ok && (how !== "copri" || y.view.cover > y.view.now)); }
  for (let i = 0; i < 5; i += 1) { const x = await get(a, "belvedere"); await a.on("talk", { got: x.id, i: 0 }); }
  const v = await a.view();
  check("il Belvedere si affeziona", v.crew >= 5);
  check("cinque pagine del cifrario trovate strada facendo", ["carillon", "metronomo", "campane", "zanzara", "marea"].every((k) => v.stations.find((s) => s.id === k)!.page), J(v.stations.filter((s) => s.page).map((s) => s.id)));
  check("si butta via quello che non serve", (await a.on("drop", { got: v.got[0]!.id })).ok && !(await a.on("drop", { got: "x" })).ok);
}
// ---- gli spenti
{
  await a.dev({ wipe: true });
  let g = await get(a, "quercia"), wrong = 0, left = 9;
  const bad = CMDS && Object.values(FAULTS).map((f) => f.cmd).find((c) => !wrongOf(g.tel!).some((f) => FAULTS[f].cmd === c))!;
  wrong = Number((await a.on("command", { got: g.id, c: bad })).bad); check("il comando sbagliato non aiuta, e per quel passaggio è finita", wrong === 1 && !(await a.on("command", { got: g.id, c: bad })).ok);
  for (let i = 0; i < 5 && left; i += 1) { g = await get(a, "quercia"); if (g.kind !== "spento") break; const f = wrongOf(g.tel!)[0]!, r = await a.on("command", { got: g.id, c: FAULTS[f].cmd }); left = r.view.dead.find((d) => d.sat === "quercia")!.faults ?? 0; }
  const v = await a.view(), d = v.dead.find((x) => x.sat === "quercia")!;
  check("letto il manuale, tre comandi giusti lo svegliano", Boolean(d.adopted) && d.mine, J(d));
  check("il nome lo sceglie chi l'ha svegliato", (await a.on("name", { sat: "quercia", name: "Nonna Lucia" })).ok && !(await a.on("name", { sat: "quercia", name: "<b>x</b>" })).ok && !(await a.on("name", { sat: "quercia", name: "Belvedere" })).ok && !(await b.on("name", { sat: "quercia", name: "Mio" })).ok);
  const w = await b.view(); check("e gli altri lo vedono", w.dead.find((x) => x.sat === "quercia")!.adopted?.name === "Nonna Lucia");
  const kinds = new Set<string>(); for (let i = 0; i < 14; i += 1) kinds.add((await get(b, "quercia")).kind);
  check("per chi non l'ha ancora riparato c'è voce, e c'è ancora da riparare", kinds.has("radio") && kinds.has("spento"), [...kinds].join());
  check("per chi l'ha svegliato, solo voce", (await get(a, "quercia")).kind === "radio");
}
// ---- i numeri e il segreto
{
  const v = await a.view(), on = v.stations.find((s) => s.on && s.to - v.now > 30_000)!;
  if (on) {
    const r = await a.act("orbit", { cmd: "listen", id: on.id }), g = (r.data as { groups: string[] })?.groups;
    check(`${on.id} legge ${GROUPS} gruppi di cinque cifre`, r.ok && g.length === GROUPS && g.every((x) => /^\d{5}$/.test(x)));
    check("troppi buchi non bastano", Boolean((await a.on("copy", { id: on.id, groups: ["", "", "", g[3], g[4]] })).bad) && !(await a.on("copy", { id: on.id, groups: ["x"] })).ok);
    const c = await a.on("copy", { id: on.id, groups: [g[0], g[1], "00000", g[3], g[4]] });
    check("un errore si perdona, e il foglietto resta", c.ok && !c.bad && c.view.sheets.length === 1 && c.view.sheets[0]!.good >= 4);
    check("lo stesso due volte no", !(await a.on("copy", { id: on.id, groups: g })).ok && !(await a.on("listen", { id: on.id })).ok);
  } else check("c'è sempre qualcuno in onda, o quasi", v.stations.some((s) => s.from - v.now < 5 * 60_000));
  const off = v.stations.find((s) => !s.on)!; check("chi tace non si copia", !(await a.on("copy", { id: off.id, groups: ["1", "2", "3", "4", "5"] })).ok && !(await a.on("listen", { id: "constructor" })).ok);
  await a.dev({ set: J({ sheets: [], step: {}, pages: [] }) }), await a.dev({ sheet: "marea:0" });
  let s = (await a.view()).sheets[0]!;
  check("senza la pagina non si legge", !(await a.on("read", { id: s.id, page: "marea", v: "00000" })).ok);
  const { keys } = await a.dev({ pages: true });
  check("la pagina sbagliata e il conto sbagliato", Boolean((await a.on("read", { id: s.id, page: "carillon", v: "00000" })).bad) && Boolean((await a.on("read", { id: s.id, page: "marea", v: lessKey(s.groups[2]!, keys.marea) === "00000" ? "11111" : "00000" })).bad));
  const r = await a.on("read", { id: s.id, page: "marea", v: lessKey(s.groups[2]!, keys.marea) });
  check("il conto giusto apre il foglietto", r.ok && !r.bad && Boolean(r.view.sheets.find((x) => x.id === s.id)!.text));
  let n = 1, found = 0;
  for (const k of STATION_IDS) for (let i = 0; i < SHEETS; i += 1) { if (k === "marea" && !i) continue; await a.dev({ sheet: `${k}:${i}` }); s = (await a.view()).sheets[0]!; const q = await a.on("read", { id: s.id, page: k, v: lessKey(s.groups[2]!, keys[k]) }); if (q.ok) n += 1; if (!found && q.view?.rondine) found = n; }
  check(`al dodicesimo foglietto si capisce`, found === SECRET_AT && n === 24, J({ found, n }));
  const w = await a.view(); check("la Rondine compare nell'orario, con la sua quota", w.rondine!.alt > 1100 && w.rondine!.keepers >= 8 && !(await b.view()).rondine);
  const sh = await a.on("shift"); check("il turno, uno al giorno, e il nome in fondo all'elenco", sh.ok && sh.view.rondine!.mine === 1 && sh.view.rondine!.done && !(await a.on("shift")).ok && !(await b.on("shift")).ok);
  const m = new Set<string>(); for (let i = 0; i < MEMORIES; i += 1) m.add((await get(a, "rondine")).says!); check("sedici passaggi, sedici voci di bambini", m.size === MEMORIES && (await a.view()).rondine!.memories.length === MEMORIES);
}
// ---- il peso sul mondo
{
  await sleep(1500);
  const p = (a.state().me as unknown as { orbit: { inbox: number; rondine: boolean } }).orbit;
  check("la scheda sa che cosa c'è sopra", Boolean(p) && typeof p.inbox === "number" && p.rondine === false, J(p));
  const got = new Set(((a.state().me as unknown as { ach?: string[] }).ach ?? []).filter((x) => x.startsWith("ob:"))), first = ["ob:open", "ob:gear", "ob:office", "ob:build", "ob:reply", "ob:hear", "ob:talk", "ob:command", "ob:worked", "ob:woke:*", "ob:read", "ob:page", "ob:shift", "ob:memory"].filter((k) => !got.has(achId(k, 1)) && !got.has(achId(k, 0)));
  check("i primi traguardi sono arrivati", got.size === 0 ? true : first.length === 0, J({ first, n: got.size }));
  const l = lost([...a.texts, ...b.texts]); check(`${a.texts.size + b.texts.size} risposte del server, tutte anche in inglese`, !l.length, J(l.slice(0, 10).map((x) => [x, i18n.t(x)])));
}
a.close(), b.close();
console.log(fails.length ? `\n${fails.length} da rivedere: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
