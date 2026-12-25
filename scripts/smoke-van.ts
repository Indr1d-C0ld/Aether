// Il furgone e i tre della rivista: le regole (caselle, accordi, insegne, strade, la guida), le parole e il loro inglese; poi una partita vera:
// le chiavi, l'officina, un viaggio, un lavoro, una veglia, chi bussa, chi viene bruciato; e la rivista: comprarla, leggerla, l'enigma, bussare,
// le bozze, il sotterraneo, una storia venduta, una consegna. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import * as V from "../shared/van.ts";
import * as L from "../shared/loners.ts";
import { TRADES } from "../shared/crowd.ts";
import * as TXT from "../server/van-text.ts";
import * as LTX from "../server/loners-text.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7079";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = V.FurgoReply & { ok: boolean; error?: string };
type Lans = L.LoneReply & { ok: boolean; error?: string };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const cities = TOWNS.map((t) => t.city);
const names = new Set<string>([...V.MOD_IDS, ...V.PATTERN_IDS, ...cities, ...RESIDENTS.flatMap((r) => [r.name, r.handle]), L.TITLE, "John", "Melvin", "Ringo", "Magenta", "Silenzio", ...LTX.ANAGRAMS, ...LTX.ANA_OPTS]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !names.has(s) && i18n.t(s) === s);
const J = JSON.stringify;

// ---- le regole
{
  check("otto modelli, ognuno con un pezzo tutto suo e un motivo tutto suo", V.MODEL_IDS.length === 8 && V.MODEL_IDS.every((m) => V.MOD_IDS.some((k) => V.MODS[k].only === m) && V.PATTERN_IDS.some((k) => V.PATTERNS[k].only === m)));
  const slots: V.Slot[] = Array(6).fill(null);
  slots[0] = "monitor"; slots[1] = "=";
  check("un pezzo largo occupa due caselle, e non si sovrappone", !V.fits(slots, 0, "tele") && !V.fits(slots, 1, "tele") && V.fits(slots, 2, "monitor") && !V.fits(slots, 5, "monitor") && !V.fits(slots, 1.5, "tele") && V.freeCells(slots) === 4);
  check("ogni accordo è fra due pezzi che esistono, e vicini fanno di più", V.PAIRS.length >= 10 && V.PAIRS.every((p) => { const l: V.Slot[] = Array(8).fill(null); const far: V.Slot[] = Array(8).fill(null); let i = 0; for (const k of [p.a, p.b]) { l[i] = k; if (V.MODS[k].w === 2) l[i + 1] = "="; i += V.MODS[k].w; } far[0] = p.a; if (V.MODS[p.a].w === 2) far[1] = "="; far[5] = p.b; if (V.MODS[p.b].w === 2) far[6] = "="; const m = V.MODS[p.a].only ?? V.MODS[p.b].only ?? "pagnotta"; return V.statsOf(l, m)[p.stat] > V.statsOf(far, m)[p.stat]; }), J(V.PAIRS.map((p) => p.a + p.b)));
  check("ogni insegna convince in qualche posto, a qualche ora", V.SIGN_IDS.filter((s) => s !== "niente").every((s) => V.SPOT_IDS.some((p) => Array.from({ length: 24 }, (_, h) => h).some((h) => V.fitOf(s, p, h) === 2))));
  const near = new Map(cities.map((c) => [c, V.roadsFrom(c)]));
  check("da ogni città parte almeno una strada", cities.every((c) => near.get(c)!.length > 0), cities.filter((c) => !near.get(c)!.length).join());
  const seen = new Set(["Roma"]), q = ["Roma"];
  while (q.length) for (const r of near.get(q.pop()!) ?? []) if (!seen.has(r.to)) seen.add(r.to), q.push(r.to);
  check("e si può arrivare dappertutto", seen.size === cities.length, cities.filter((c) => !seen.has(c)).join());
}
// ---- la guida
{
  const spec = (m: V.ModelId, seed: number): V.DriveSpec => { const d = V.MODELS[m]; return { seed, lands: ["campi"], hour: 12, sky: seed % 4 ? "sereno" : "pioggia", vmax: d.vmax, acc: d.acc, grip: d.grip, brake: d.brake, tough: d.tough, siren: m === "sirena", hard: 0.5 }; };
  const avg = (m: V.ModelId, clumsy: number) => Array.from({ length: 14 }, (_, i) => V.runDrive(spec(m, i * 977 + 5), V.driveBot(spec(m, i * 977 + 5), clumsy, i)).score).reduce((a, b) => a + b, 0) / 14;
  const good = V.MODEL_IDS.map((m) => avg(m, 0)), bad = V.MODEL_IDS.map((m) => avg(m, 0.35));
  check(`chi guida bene arriva bene con tutti (${good.map((x) => x.toFixed(0)).join()}), chi guida male meno (${bad.map((x) => x.toFixed(0)).join()})`, good.every((x, i) => x > 60 && x > bad[i]! + 8));
  const s = spec("pagnotta", 41), i = V.driveBot(s);
  check("lo stesso viaggio dà lo stesso risultato", J(V.runDrive(s, i)) === J(V.runDrive(s, i)));
  check("quello che arriva dal client si controlla", V.isDriveInput(i) && ![null, {}, [[1]], [["1", 2]], [[1.5, 0]], [[-1, 0]], [[1, 99]], [[5, 1], [4, 1]], Array.from({ length: 4000 }, (_, k) => [k, 0])].some((x) => V.isDriveInput(x)));
}
// ---- le parole
{
  const all = new Set<string>();
  const CODE = new Set(["id", "eff", "color", "hex", "paint", "only", "a", "b", "stat", "at", "cover", "by", "motto", "kind", "who", "trades", "bad"]);
  const every = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object" && !(o instanceof Map) && !(o instanceof Set)) for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { KNOCK, SHOT: _s, ...rest } = TXT as typeof TXT & { SHOT?: unknown };
  void _s;
  for (const x of Object.values(rest)) every(x);
  for (const l of Object.values(KNOCK)) every(l);
  for (const x of Object.values(LTX)) every(x);
  for (const x of [V.MODELS, V.MODS, V.STATS, V.COLORS, V.PATTERNS, V.WHEELS, V.SPOTS, V.SIGNS, V.PARTS, V.SENSES, V.JOB_KIND, V.PAIRS.map((p) => p.note), L.ANGLES, L.WAYS]) every(x);
  const fill = (s: string) => s.replaceAll("{p}", "Ada Neri").replaceAll("{q}", "Ugo Bassi").replaceAll("{o}", "Solace Energy").replaceAll("{s}", "Una strada qualunque").replaceAll("{c}", "Lisbona").replaceAll("{t}", "archivista").replaceAll("{n}", "3");
  const left = [...all].filter((s) => /[{}]|undefined/.test(fill(s)));
  check(`${all.size} frasi del furgone e della rivista, senza parentesi dimenticate`, all.size > 700 && !left.length, left.slice(0, 4).join(" | "));
  const no = lost([...all].map(fill));
  check("tutte con il loro inglese", !no.length, `${no.length}: ${no.slice(0, 14).join(" | ")}`);
  check("ogni insegna ha chi bussa e due risposte sbagliate", V.SIGN_IDS.every((k) => TXT.KNOCK[k].length >= 2 && TXT.KNOCK[k].every((q) => new Set(q).size === 4)));
  check("ogni incontro ha almeno due scelte, e chi può andare male lo racconta", [...TXT.CARDS, ...LTX.LONECARDS].every((c) => c.opts.length >= 2 && c.opts.every((o) => o.eff.odds === undefined || o.eff.ko)));
  const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "").split("").sort().join("");
  check("ogni firma della colonna nasconde davvero lo stesso nome", new Set(LTX.ANAGRAMS).size === LTX.ANAGRAMS.length && LTX.ANAGRAMS.every((x) => letters(x) === letters(LTX.HIDDEN)), LTX.ANAGRAMS.filter((x) => letters(x) !== letters(LTX.HIDDEN)).join());
  check("chi fa un mestiere pubblico esiste", [...LTX.PUBLIC].every((t) => TRADES.some((x) => x.id === t)));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => {
    const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => { const id = ++seq; pending.set(id, r); ws.send(J({ t: "do", id, a, p })); }));
    line = mine;
    return mine;
  };
  const said = new Set<string>();
  const on = async <T extends { says: string; gains: string[] }>(who: string, cmd: string, p: Record<string, unknown>) => {
    const r = await act(who, { cmd, ...p });
    const x = { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as T & { ok: boolean; error?: string };
    for (const s of [x.says, ...x.gains, x.error ?? ""]) if (s) said.add(s);
    return x;
  };
  while (!state) await sleep(50);
  return {
    said, state: () => state!,
    van: (cmd: string, p: Record<string, unknown> = {}) => on<V.FurgoReply>("van", cmd, p) as Promise<Ans>,
    lone: (cmd: string, p: Record<string, unknown> = {}) => on<L.LoneReply>("lone", cmd, p) as Promise<Lans>,
    dev: async (p: Record<string, unknown> = {}) => (await act("van", { cmd: "x", dev: 1, ...p })).data as { m: Record<string, unknown>; right: string | null },
    ldev: async (p: Record<string, unknown> = {}) => (await act("lone", { cmd: "x", dev: 1, ...p })).data as { me: { proof: { wrong: number } | null }; place: { city: string }; issue: L.Issue },
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[k] ?? 0) >= n) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Volante", "red");
const b = await bot("Ruota", "blue");

// ---- le chiavi e l'officina
{
  const v = (await a.van("view")).view;
  check("prima c'è un telo, e niente si muove", !v.open && !(await a.van("stake", { spot: "piazza" })).ok && !(await a.van("fuel")).ok && !(await a.van("driveEnd", { input: [] })).ok);
  const r = await a.van("open");
  check("si prendono le chiavi, una volta sola", r.ok && r.view.open && r.view.van.model === "pagnotta" && !(await a.van("open")).ok);
  await a.dev({ credits: 90_000 });
  const bad = [["buyVan", "constructor"], ["buyVan", "pagnotta"], ["switch", "sirena"], ["buyMod", "__proto__"], ["sign", "toString"], ["fix", "ali"], ["place", "tele"]] as const;
  const got = await Promise.all(bad.map(([c, id]) => a.van(c, { id, part: id, at: 0 })));
  check("modelli, pezzi e insegne inventati: no", got.every((x) => !x.ok), bad.filter((_, i) => got[i]!.ok).join());
  await a.van("buyMod", { id: "scanner" }); await a.van("buyMod", { id: "monitor" });
  await a.dev({ van: J({ slots: Array(8).fill(null) }) });
  const p = await a.van("place", { id: "monitor", at: 0 });
  check("si montano i pezzi, dove ci stanno", p.ok && p.view.van.slots[0] === "monitor" && p.view.van.slots[1] === "=" && !(await a.van("place", { id: "scanner", at: 1 })).ok && !(await a.van("place", { id: "scanner", at: 99 })).ok && !(await a.van("place", { id: "monitor", at: 4 })).ok, p.error);
  const q = await a.van("place", { id: "scanner", at: 2 });
  check("e quello che sanno fare cresce", q.view.van.stats.orecchio >= 2 && q.view.van.stats.occhio >= 2, J(q.view.van.stats));
  check("smontato, torna fra le cose", (await a.van("pull", { at: 2 })).view.bag.includes("scanner") && !(await a.van("pull", { at: 2 })).ok);
  await a.dev({ van: J({ wear: { motore: 40, gomme: 50, freni: 60 }, fuel: 5, dirt: 70 }) });
  await a.van("fix", { part: "motore", id: "motore" }); await a.van("fuel");
  const w = await a.van("wash");
  check("si ripara, si fa il pieno, si lava", w.view.van.wear.motore === 100 && w.view.van.fuel > 20 && w.view.van.dirt < 5, J([w.view.van.wear, w.view.van.fuel, w.view.van.dirt]));
  const paint = { ...w.view.van.paint, body: "ciano", pattern: "stelle" };
  const pt = await a.van("paint", { paint });
  check("si rivernicia, ma non con colori inventati", pt.ok && pt.view.van.paint.pattern === "stelle" && !(await a.van("paint", { paint: { ...paint, body: "constructor" } })).ok && !(await a.van("paint", { paint: { ...paint, pattern: "vespa" } })).ok, pt.error);
  const n = await a.van("name", { name: "<b>Gina</b> la lunghissima" });
  check("il nome si pulisce", !/[<>]/.test(n.view.van.name) && n.view.van.name.length <= 14, n.view.van.name);
  const g = await a.van("buyVan", { id: "silenzio" });
  check("si compra un altro furgone e si torna a quello di prima", g.ok && g.view.garage.find((x) => x.model === "silenzio")!.have && (await a.van("switch", { id: "silenzio" })).view.van.model === "silenzio" && (await a.van("switch", { id: "pagnotta" })).view.van.model === "pagnotta", g.error);
}
// ---- le strade e i lavori
{
  await a.dev({ at: "Roma", van: J({ fuel: 40, wear: { motore: 100, gomme: 100, freni: 100 }, slots: Array(8).fill(null) }), set: J({ card: null, jobs: [] }), fresh: 1 });
  let v = (await a.van("view")).view;
  const r = v.roads.find((x) => !x.ferry && !x.why)!;
  check("da Roma partono strade, con i chilometri e il tempo di là", v.city === "Roma" && v.roads.length > 1 && v.roads.every((x) => x.km > 0) && Boolean(r));
  check("c'è gente che ha bisogno di un furgone", v.jobs.length > 0 && v.jobs.every((j) => j.text && !/[{}]/.test(j.text) && j.cr > 0));
  const j = v.jobs.find((x) => !x.why && x.kind !== "veglia" && x.state === "offerta");
  const go = await a.van("drive", { id: r.id });
  check("ci si mette al volante", go.ok && Boolean(go.view.drive), go.error);
  check("un viaggio falso non arriva", !(await a.van("driveEnd", { input: [["x", 1]] })).ok);
  const e = await a.van("driveEnd", { input: V.driveBot(go.view.drive!.spec) });
  check("il server rifà il viaggio, e ci crede", e.ok && e.drive?.r.end === "ok" && e.view.city === r.to && e.view.book.drives === 1 && e.view.book.trips[0]?.r?.score === e.drive.r.score && await a.count("fu:drive"), e.error ?? J(e.drive?.r));
  check("senza essere al volante non si arriva", !(await a.van("driveEnd", { input: [] })).ok);
  if (j) {
    await a.dev({ at: "Roma", set: J({ card: null }) });
    v = (await a.van("view")).view;
    const k = v.jobs.find((x) => !x.why && x.kind !== "veglia" && x.state === "offerta")!;
    const t = await a.van("job", { id: k.id });
    check("un lavoro si prende, e ci si può ripensare", t.ok && t.view.jobs.some((x) => x.id === k.id && x.state === "presa") && !(await a.van("job", { id: k.id })).view.jobs.some((x) => x.id === k.id && x.state === "presa"), t.error);
  }
  await a.dev({ set: J({ card: "autostop" }) });
  const c = await a.van("card", { id: "constructor" }), c2 = (await a.van("view")).view.card;
  const c3 = c.ok ? c : await a.van("card", { id: c2!.opts.at(-1)!.id });
  check("un incontro lungo la strada si risolve, e poi è alle spalle", c3.ok && !c.ok && !c3.view.card && !(await a.van("card", { id: "sali" })).ok, c3.error);
}
// ---- la veglia
{
  const kit = ["periscopio", "scanner", "bobine", "tele", "fornello", null, null, null];
  const ready = () => a.dev({ at: "Roma", fresh: 1, set: J({ card: null, hot: {}, stake: null }), van: J({ slots: kit, dirt: 5 }) });
  await ready();
  const v = (await a.van("view")).view;
  let r = await a.van("stake", { spot: v.spots[0]!.id });
  check("si parcheggia e la strada si riempie", r.ok && r.view.stake!.turn === 0 && r.view.stake!.nerve > 0, r.error);
  check("un posto che oggi non c'è: no", !(await a.van("stake", { spot: "constructor" })).ok);
  check("in veglia non si guida e non si vernicia", !(await a.van("drive", { id: v.roads[0]!.id })).ok && !(await a.van("take", { id: "nessuno" })).ok);
  let end: V.StakeEnd | undefined, knocked = false, seen = 0;
  for (let n = 0; n < 12 && !(knocked && end); n += 1) {
    if (!r.view.stake) await ready(), (r = await a.van("stake", { spot: (await a.van("view")).view.spots[0]!.id }));
    for (let i = 0; i < 40 && r.view?.stake; i += 1) {
      const s = r.view.stake;
      const t = s.things.find((x) => x.k !== "pattuglia" && !x.why);
      if (s.knock) { const right = (await a.dev()).right!; r = await a.van("knock", { id: right }); knocked ||= r.ok; }
      else r = t && s.att < 80 ? await a.van("take", { id: t.id }) : await a.van("rest");
      if (r.end) end = r.end, (seen = Math.max(seen, r.end.got.length));
      if (!r.ok) { check("una mossa buona si può fare", false, r.error); break; }
    }
  }
  check("si guarda, si ascolta, si scatta; qualcuno bussa; e la notte finisce", Boolean(end) && knocked && seen > 0 && r.view.book.veglie > 0 && r.view.book.stakes.length > 0 && await a.count("fu:stake"), J([end?.how, knocked, seen]));
  await ready();
  await a.van("stake", { spot: (await a.van("view")).view.spots[0]!.id });
  await a.dev({ stake: J({ att: 99, knock: { who: null, pid: null, text: "?", right: "a", opts: [{ id: "a", label: "a" }, { id: "b", label: "b" }] } }) });
  const burn = await a.van("knock", { id: "b" });
  check("chi risponde male viene riconosciuto, e la città se lo ricorda", burn.end?.how === "bruciato" && burn.view.hot > burn.view.now, J([burn.error, burn.end?.how, burn.view?.hot]));
}
// ---- la rivista
{
  await a.ldev({ city: "Tokyo" }); await a.dev({ at: "Roma" });
  let v = (await a.lone("view")).view;
  check("la rivista esce, con tutte le sue pagine", v.issues.length > 0 && v.issues.every((x) => x.title) && v.who.length === 3 && !v.here && v.issues.filter((x) => x.have).length <= 1 && v.issues.every((x) => x.have === (x.pieces !== null)));
  const n = v.issues[0]!.n;
  check("senza averla non la si legge", !(await a.lone("read", { n })).ok && !(await a.lone("ana", { n, i: 1 })).ok && !(await a.lone("buy", { n: 1e9 })).ok);
  v = (await a.lone("sub")).view;
  const x = v.issues.find((q) => q.n === n)!;
  check("abbonarsi porta l'ultimo numero e dice sempre dove sono", x.have && x.pieces!.length >= 8 && v.at.exact && v.at.city === "Tokyo", J([x.have, x.pieces?.length, v.at.exact, v.at.city]));
  const lines = x.pieces!.flatMap((p) => [p.title, p.text]);
  check("il numero è tutto tradotto", !lost(lines.filter((s) => s.length > 3)).length, lost(lines).slice(0, 4).join(" | "));
  const issue = (await a.ldev()).issue;
  const wrong = await a.lone("ana", { n, i: (issue.anagram!.right + 1) % 4 }), right = await a.lone("ana", { n, i: issue.anagram!.right });
  check("la firma si scioglie una volta, e solo quella giusta", wrong.ok && wrong.bad && right.ok && !right.bad && !(await a.lone("ana", { n, i: issue.anagram!.right })).ok);
  check("si legge, si segue la pista, la si passa alla radio", (await a.lone("read", { n })).ok && (await a.lone("lead", { n })).ok && !(await a.lone("lead", { n })).ok && (await a.lone("air", { n })).ok && !(await a.lone("air", { n })).ok);
  check("da lontano non si bussa", !(await a.lone("knock")).ok && !(await a.lone("sheet")).ok && !(await a.lone("topic", { who: "l01", id: "nome" })).ok);
  await a.dev({ at: "Tokyo" });
  check("prima di bussare non ci si conosce", !(await a.lone("sheet")).ok);
  const k = await a.lone("knock");
  check("si bussa, e si conoscono tutti e tre", k.ok && k.view.here && k.view.who.every((w) => w.met && w.trust > 0) && !(await a.lone("knock")).ok, k.error);
  const t = await a.lone("topic", { who: "l01", id: "nome" });
  check("raccontano, ma non tutto subito", t.ok && t.says.length > 20 && !(await a.lone("topic", { who: "l02", id: "tango" })).ok && !(await a.lone("topic", { who: "constructor", id: "nome" })).ok);
  await a.lone("sheet");
  const w0 = (await a.ldev()).me.proof!.wrong;
  const h = await a.lone("hint");
  check("Ringo esclude una riga giusta, una volta sola", h.ok && h.view.proof!.out.length === 1 && h.view.proof!.out[0] !== w0 && !(await a.lone("hint")).ok);
  const ok = await a.lone("proof", { i: w0 });
  await a.lone("sheet");
  const ko = await a.lone("proof", { i: ((await a.ldev()).me.proof!.wrong + 1) % 4 });
  check("la riga falsa si trova, quella vera dispiace a John", ok.ok && !ok.bad && ok.view.book.proofOk === 1 && ko.ok && ko.bad && ko.view.book.proofs === 2 && !(await a.lone("proof", { i: 0 })).ok);
  let d = await a.lone("dun");
  check("nel sotterraneo si scende con tre vite", d.ok && d.view.dun!.hp === 3 && !(await a.lone("dun", { way: "constructor" })).ok && !(await a.lone("dun", { way: "out" })).ok);
  for (let i = 0; i < 20 && d.view.dun; i += 1) d = await a.lone("dun", { way: (Object.entries(d.view.dun.need) as [L.Way, number][]).sort((p, q) => p[1] - q[1])[0]![0] });
  check("e in un modo o nell'altro si torna su", !d.view.dun && d.view.book.dun === 1 && Boolean(d.says));
  const pub = RESIDENTS.find((r) => LTX.PUBLIC.has(r.trade.id))!, priv = RESIDENTS.find((r) => !LTX.PUBLIC.has(r.trade.id))!;
  await a.ldev({ set: J({ tales: [pub, priv, priv].map((r, i) => ({ id: `t${i}`, pid: r.id, city: "Roma", spot: "piazza", at: Date.now() })) }) });
  const s1 = await a.lone("sell", { id: "t0", how: "john" }), s2 = await a.lone("sell", { id: "t1", how: "john" }), s3 = await a.lone("sell", { id: "t2", how: "coperto" });
  check("John pubblica chi decide per gli altri, e non chi vive la sua vita", s1.ok && s2.ok && s3.ok && s2.view.book.sold === 2 - 1 + 0 && s3.view.book.sold === 2 && !(await a.lone("sell", { id: "t2", how: "nome" })).ok, J([s1.error, s2.error, s3.error, s2.view?.book.sold, s3.view?.book.sold]));
  const before = s3.view.issues[0]!.n;
  await a.ldev({ press: 1 });
  const fresh = (await a.lone("view")).view.issues[0]!;
  check("e nel numero dopo quelle storie ci sono", fresh.n > before && fresh.have && fresh.pieces!.filter((p) => p.k === "inchiesta").length >= 1, J(fresh.pieces?.map((p) => p.k)));
  await a.dev({ van: J({ slots: Array(8).fill(null) }), set: J({ jobs: [], card: null, stake: null }) });
  const job = (await a.lone("view")).view.jobs.find((q) => !q.why && !q.taken)!;
  const jr = job ? await a.lone("job", { id: job.id }) : null;
  check("si prende una consegna per la rivista, e finisce nel furgone", Boolean(jr?.ok) && (await a.van("view")).view.jobs.some((q) => q.id === job.id), jr?.error ?? "nessun lavoro");
  check("un trucco al giorno", (await a.lone("trick", { sense: "occhio" })).ok && !(await a.lone("trick", { sense: "orecchio" })).ok && !(await a.lone("trick", { sense: "x" })).ok);
}
// ---- due che giocano insieme
{
  await b.van("open");
  await b.dev({ at: "Tokyo", credits: 5000 });
  const v = (await b.lone("view")).view, w = (await a.lone("view")).view;
  check("la rivista è la stessa per tutti, le copie no", v.issues[0]!.n === w.issues[0]!.n && !v.issues[0]!.have && w.issues[0]!.have && v.here && w.here);
  check("ognuno la sua fiducia, il suo sotterraneo, i suoi conti", v.who.every((x) => !x.met) && v.book.read === 0 && w.book.read === 1);
}
{
  const words = [...a.said, ...b.said].flatMap((s) => s.split("\n")).filter((s) => !/^[−+]?\d/.test(s));
  check(`${words.length} risposte del server, tutte con il loro inglese`, !lost(words).length, lost(words).slice(0, 8).join(" | "));
}
console.log(fails.length ? `\n${fails.length} prove fallite` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
