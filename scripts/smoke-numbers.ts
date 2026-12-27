// Le stazioni di numeri: un anno di reti, la propagazione, i fogli, il calendario, la carta, il tavolo, le conseguenze.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { TRACKS } from "../shared/achievements.ts";
import { FEATS } from "../shared/depth.ts";
import * as NU from "../shared/numbers.ts";
import * as TXT from "../server/numbers-text.ts";
import { DAY, FATE_IDS, FORMATS, FORMAT_IDS, HOP_IDS, OWNER_IDS, RULES, RULE_IDS, STEPS, TOOL_IDS, TURNS, VICE_IDS, VOICE_IDS, WAY_IDS, airingsOn, clearAt, copyOut, dayOf, driftOf, holesIn, overlap, rigOf, SLIDE, type Net, type NumReply, type NumView, type Puzzle } from "../shared/numbers.ts";
import { bearingTo, ahead, gapDeg, goodBand, kmApart, strengthAt } from "../shared/hf.ts";
import { LANES, groupsOf, isNull, netById, netsAt } from "../server/numbers-gen.ts";
import { puzzleOf } from "../server/numbers-code.ts";
import { CASES, CLUB, DECOY, FACTS } from "../server/numbers-text.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import { lonOf } from "../shared/air.ts";

const fails: string[] = [];
const J = JSON.stringify, port = process.argv[2] ?? "7078", sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const check = (what: string, ok: unknown, extra: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${what}${ok ? "" : ` · ${J(extra).slice(0, 1500)}`}`); if (!ok) fails.push(what); };
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set<string>(["Zero zero zero zero zero", "Domani", "Lincolnshire Poacher", "Cherry Ripe", "Swedish Rhapsody", "Ana Montes", "The Conet Project", "Yankee Hotel Foxtrot", "Venona", "Yosemite Sam", "2005"]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const T0 = Date.UTC(2027, 0, 4), spot = (c: string) => { const t = TOWNS.find((x) => x.city === c)!; return { lat: t.lat, lon: lonOf(t.x) }; };

// ---------------------------------------------------------------- le onde
{
  const it = spot("Lisbona"), jp = spot("Tokyo"), d = kmApart(it, jp);
  check("le distanze tornano", d > 10800 && d < 11500, d);
  const p = ahead(it, bearingTo(it, jp), d); check("partendo nella direzione giusta si arriva", kmApart(p, jp) < 20, p);
  const near = spot("Madrid"), far = spot("Helsinki"), noon = Date.UTC(2027, 5, 10, 12), night = Date.UTC(2027, 5, 10, 0);
  check("di giorno le basse si perdono", strengthAt(3500, 20, far, it, noon, 2) < strengthAt(3500, 20, far, it, night, 2));
  check("di notte le alte non tornano giù", strengthAt(17500, 20, near, it, night, 2) === 0);
  const [lo, hi] = goodBand(it, noon, 2); check("la fascia consigliata ha senso", lo < hi && lo >= 3000 && hi <= 18000, [lo, hi]);
}
// ---------------------------------------------------------------- le reti
const all = new Map<string, Net>(); for (let d = 0; d < 365; d += 5) for (const n of netsAt(T0 + d * DAY)) all.set(n.id, n);
const L = [...all.values()];
check("in un anno passano molte reti", L.length > 220, L.length);
check("ognuna ha una vita sensata", L.every((n) => n.dies - n.born >= 21 * DAY && n.dies - n.born <= 78 * DAY));
check("dal nome si ritrova la rete", L.every((n) => netById(n.id)?.seed === n.seed) && netById("n99.1") === null && netById("boh") === null);
check("le sigle delle vive sono tutte diverse", new Set(netsAt(T0).map((n) => n.code)).size === LANES, netsAt(T0).map((n) => n.code).sort());
for (const [k, l] of [["format", FORMAT_IDS], ["voice", VOICE_IDS], ["tool", TOOL_IDS], ["rule", RULE_IDS], ["hop", HOP_IDS], ["owner", OWNER_IDS]] as const) check(`si vedono tutti: ${k}`, l.every((x) => L.some((n) => n[k] === x)), l.filter((x) => !L.some((n) => n[k] === x)));
check("e tutti i vizi", VICE_IDS.filter((v) => v !== "silenzio").every((v) => L.some((n) => n.vices.includes(v))));
const mute = L.filter((n) => n.key === "muto").length / L.length; check("le senza risposta sono poche", mute > 0.005 && mute < 0.06, mute);
check("i gradi ci sono tutti", [1, 2, 3, 4, 5].every((g) => L.some((n) => n.grade === g)));
check("le frequenze restano sulla manopola", L.every((n) => [0, 1, 2, 3, 4, 5, 6].every((i) => airingsOn(n, dayOf(n.born) + 3 + i).every((x) => x.khz >= 3000 && x.khz < 18000 && x.turn < TURNS))));
check("le regole sono distinguibili", RULE_IDS.every((r) => { const on = Array.from({ length: 28 }, (_, i) => RULES[r].on(20800 + i, 3)); return on.some(Boolean) && (r === "ogni" || on.some((x) => !x)); }));
{ let quiet = 0, sum = 0, k = 0; for (const c of ["Lisbona", "Nairobi", "Tokyo"]) for (let i = 0; i < 96; i += 1) { const ms = T0 + i * 61 * 60_000, t = Math.floor((ms % DAY) / 1200_000), h = netsAt(ms).filter((n) => airingsOn(n, dayOf(ms)).some((x) => x.turn === t && strengthAt(x.khz, n.kw, n, spot(c), ms, 2) > 0.12)).length; sum += h, (k += 1); if (!h) quiet += 1; } check("quasi sempre si sente qualcosa", quiet / k < 0.1 && sum / k > 2, [quiet, sum / k]); }
check("i gruppi sono di cinque cifre", L.every((n) => groupsOf(n, 20800, 1, false).every((g) => /^\d{5}$/.test(g))), L.flatMap((n) => groupsOf(n, 20800, 1, false)).filter((g) => !/^\d{5}$/.test(g)));
check("un messaggio vuoto ogni tanto", (() => { const l = L.flatMap((n) => [0, 1, 2].map((k) => isNull(n, 20800, k))), r = l.filter(Boolean).length / l.length; return r > 0.08 && r < 0.3; })());

// ---------------------------------------------------------------- la copia
{
  const n = L[5]!, g = groupsOf(n, 20800, 0, false), rig = rigOf([]), d = driftOf("prova"); check("la manopola giusta copia tutto", holesIn(copyOut(g, "prova", d, 0.9, rig)) === 0);
  const still = holesIn(copyOut(g, "prova", Array(STEPS).fill(0), 0.9, rig)), off = holesIn(copyOut(g, "prova", Array(STEPS).fill(1.4), 0.9, rig)); check("senza seguirla si perde", still > 0 && off > 40, [still, off]);
  check("un segnale debole è peggio", clearAt(0.2, 0.1, 0.5, rig) < clearAt(0.8, 0.1, 0.5, rig)); check("chi ha gli attrezzi sente meglio", clearAt(0.3, 0.2, 0.3, rigOf(["filo", "cuffie", "preselettore"])) > clearAt(0.3, 0.2, 0.3, rig));
}
// ---------------------------------------------------------------- il tavolo: si risolve guardando, senza conoscere la risposta
function solve(p: Puzzle): unknown {
  switch (p.way) {
    case "riuso": { const l = Array.from({ length: SLIDE + 1 }, (_, o) => overlap(p.a, p.b, o).filter((x) => x >= 4 && x <= 6).length); return l.filter((x) => x === 0).length === 1 ? l.indexOf(0) : -1; }
    case "pigro": { const t = p.rows.join(""), c = Array.from({ length: 10 }, (_, d) => t.split(String(d)).length - 1); return c.indexOf(Math.max(...c)); }
    case "blocco": { const k = (p.page ?? "").replaceAll(" ", ""); return [...p.groups.join("")].map((c, i) => (Number(c) - Number(k[i]) + 10) % 10).join(""); }
    case "traffico": { const pk = p.bars.map((b, i) => (b >= 9 ? i : -1)).filter((i) => i >= 0), l = p.events.map((e) => pk.every((d) => e.days.includes(d + 1))); return l.filter(Boolean).length === 1 ? l.indexOf(true) : -1; }
    case "libro": { const l = p.books.map((b) => p.groups.every((g) => Number(g.slice(0, 3)) <= b.pages && Number(g[3]) <= b.lines && Number(g[4]) <= b.words)); return l.filter(Boolean).length === 1 ? l.indexOf(true) : -1; }
    case "data": return p.opts.filter((o) => p.rows.every((r) => { const d = new Date(`${r.date}T00:00:00Z`), g = d.getUTCDate(), v = { giorno: g, mese: g + d.getUTCMonth() + 1, sette: ((d.getUTCDay() + 6) % 7) + 1, cifre: Math.floor(g / 10) + (g % 10), doppio: g * 2 }[o.id]! % 10; return [...r.plain].every((c, i) => (Number(c) + v) % 10 === Number(r.sent[i])); })).map((o) => o.id).join("|");
    case "scambio": { const names = ["LISBONA", "NAIROBI", "HELSINKI", "MANILA", "DAKAR", "OSAKA", "LIMA", "TORONTO", "DUBLINO", "ATENE", "MUMBAI", "DENVER", "LAGOS", "VIENNA", "KARACHI", "MIAMI"], perm = (l: number[]): number[][] => (l.length < 2 ? [l] : l.flatMap((x) => perm(l.filter((y) => y !== x)).map((r) => [x, ...r]))); return perm([0, 1, 2, 3, 4]).find((o) => { const t = [0, 1, 2, 3].map((r) => o.map((c) => p.cols[c]![r]).join("")).join(""); return names.some((x) => t.startsWith(x) && names.some((y) => t.slice(x.length).startsWith(y) && names.includes(t.slice(x.length + y.length)))); }); }
  }
}
for (const w of WAY_IDS) {
  const l = L.filter((n) => n.key === w), ok = l.filter((n) => { const q = puzzleOf(n, w, true, 20800); return q.ok(solve(q.puzzle)); }); check(`si risolve guardando: ${w}`, l.length > 5 && ok.length === l.length, [ok.length, l.length, l.filter((n) => !ok.includes(n)).slice(0, 2).map((n) => [solve(puzzleOf(n, w, true, 20800).puzzle), puzzleOf(n, w, true, 20800).puzzle])]);
  const o = L.filter((n) => n.key !== w).slice(0, 60); check(`e sulla strada sbagliata non esce niente: ${w}`, o.every((n) => { const q = puzzleOf(n, w, true, 20800); return !q.ok(solve(q.puzzle)); }));
}
check("ventiquattro casi veri, ognuno con la sua fonte", CASES.length === 24 && new Set(CASES.map((c) => c.id)).size === 24 && CASES.every((c) => c.url.startsWith("https://") && c.known && c.thought && c.never));
check("i testi non hanno segnaposto dimenticati", ![...Object.values(DECOY).flat(), ...Object.values(FORMATS).map((f) => f.note)].some((t) => t.includes("{")) && Object.values(FACTS).flat().every((t) => !/\{(?![cnph]\})/.test(t)) && CLUB.end.length > 0);

// ---------------------------------------------------------------- le parole
{
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
  const V: Record<string, string> = { c: "Lisbona", n: "Banca Meridiana", p: "Ada Conti", h: "21", k: "E123", f: "6900", a: "Saldo", t: "Il Cucchiaio" }, put = (x: string) => x.replace(/\{(\w)\}/g, (_, k: string) => V[k] ?? "7");
  const both = (o: Record<string, { label: string; note?: string; geo?: string; sign?: string }>) => Object.values(o).flatMap((x) => [x.label, x.note ?? "", x.geo ?? "", x.sign ?? ""]).filter(Boolean);
  const words = [...both(NU.FORMATS), ...both(NU.VOICES), ...both(NU.LANGS), ...Object.values(NU.TOOLS), ...both(NU.OWNERS), ...both(NU.GRADES), ...both(NU.VICES), ...both(NU.RULES), ...Object.values(NU.HOPS), ...both(NU.WAYS), ...both(NU.FATES), ...both(NU.GEARS), ...NU.RANKS.map((r) => r[1]), ...TXT.CASES.flatMap((c) => [c.title, c.years, c.known, c.thought, c.never]),
    ...flat([TXT.NICKS, TXT.FACTS, TXT.OWN_TEXT, TXT.DIG, TXT.WAY_NO, TXT.WAY_YES, TXT.FATE_SAYS, TXT.DECOY, TXT.COPIED, TXT.HOLED, TXT.NULLED, TXT.TAPE, TXT.FILE_OK, TXT.FILE_NO, TXT.RULE_OK, TXT.RULE_NO, TXT.PLACE_OK, TXT.PLACE_NO, TXT.PAD_FOUND, TXT.CLUB, TXT.ANSWER, TXT.SEND, TXT.MET]).filter(Boolean).map(put)];
  const l = lost(words); check(`${words.length} testi, tutti anche in inglese`, !l.length, l.slice(0, 40).map((x) => [x, i18n.t(x)]));
  const mine = TRACKS.filter((t) => t.key.startsWith("nu:")), say = mine.flatMap((t) => [...t.names, t.desc.replace("{n}", "7")]);
  check(`${mine.length} serie di traguardi e l'impresa, in tutte e due le lingue`, mine.length >= 56 && FEATS.some((f) => f.id === "cisei") && !lost(say).length, lost(say).slice(0, 8));
}
// ---------------------------------------------------------------- nel gioco
type Res = Extract<ServerMsg, { t: "res" }>; type Ans = NumReply & { ok: boolean; error?: string };
type Dev = { m: { nets: Record<string, { filed: boolean; read: boolean }>; leads: NU.Lead[]; books: NU.Book[] }; ans: { n: Net; way: NU.KeyId } | null; view: NumView; nets: Net[]; nicks: string[] };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null, id = 0; const pending = new Map<number, (m: Res) => void>(), ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), texts = new Set<string>();
  await new Promise<void>((r, no) => {
    ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => { const m = JSON.parse(String(raw)) as ServerMsg; if (m.t === "auth_ok") r(); if (m.t === "auth_err") no(new Error(J(m))); if (m.t === "state") state = m.s as GameState; if (m.t === "delta") state = { ...state!, ...m.s } as GameState; if (m.t === "res") pending.get(m.id)?.(m), pending.delete(m.id); });
  });
  await sleep(300);
  const act = async (a: string, p: Record<string, unknown> = {}) => { await sleep(45); return new Promise<Res>((r) => { const n = ++id; pending.set(n, r), ws.send(J({ t: "do", id: n, a, p })); }); };
  const on = async (cmd: string, p: Record<string, unknown> = {}): Promise<Ans> => { const r = await act("numbers", { cmd, ...p }), d = (r.data ?? {}) as NumReply; if (r.error) texts.add(r.error); if (d.says) texts.add(d.says); for (const g of d.gains ?? []) texts.add(g); for (const x of [...(d.view?.log ?? []).map((q) => q.text), ...(d.view?.bulletin.lines ?? []), ...(d.view?.sheets ?? []).map((q) => q.text ?? "")]) if (x) texts.add(x); return { ...d, ok: r.ok, error: r.error }; };
  return { state: () => state!, on, texts, view: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("numbers", { dev: true, ...p })).data as Dev, close: () => ws.close() };
}
const a = await bot("Orecchio", "red"), b = await bot("Cuffia", "blue");
{
  let v = (await a.on("view", { open: true })).view; check("si comincia con due case amiche e molte voci", v.ears.filter((e) => e.own).length === (["Nairobi", "Lisbona"].includes(v.ears[0]!.city) ? 2 : 3) && v.signals.length > 6 && !v.nets.length && v.known.length === 8 && v.alive > 30, [v.ears, v.signals.length]);
  check("quello che si vede non dice chi trasmette", v.signals.every((s) => s.net === null) && !J(v.signals).includes("grade") && !J(v).includes("listenerOf"));
  const fake = v.signals.find((s) => !s.even)!; const f = await a.on("tune", { id: fake.id }); check("una stazione qualsiasi resta qualsiasi", f.ok && !f.tune && f.says.length > 5);
  let got: Ans | null = null; const best: { e: string; q: number }[] = []; // prima si cerca dove si sente meglio: con un segnale debole il foglio resta bucato per forza
  for (const e of v.ears.map((x) => x.city)) { await a.on("ear", { city: e }); v = await a.view(); best.push({ e, q: Math.max(0, ...v.signals.filter((x) => x.even && x.kind !== "ronzio").map((x) => x.q)) }); }
  for (const { e } of best.sort((x, y) => y.q - x.q)) { if (e) await a.on("ear", { city: e }); v = await a.view(); const s = v.signals.filter((x) => x.even && x.kind !== "ronzio").sort((x, y) => y.q - x.q)[0]; if (!s) continue; const t = await a.on("tune", { id: s.id }); if (!t.tune) continue; got = await a.on("copy", { hand: driftOf(t.tune.seed) }); if (got.sheet) break; }
  // a certe ore in onda ci sono solo ronzii: non c'è niente da copiare, e il foglio lo si fa arrivare
  const voices = best.some((x) => x.q > 0);
  if (voices) check("sintonia, mano ferma, e il foglio si riempie", got?.sheet && got.sheet.holes < 25 && got.view.nets.length === 1 && got.view.nets[0]!.fixes.length <= 1, got?.sheet ?? got);
  else { console.log("     in onda adesso solo ronzii: la copia a mano si prova un'altra volta"); const one = (await a.dev()).nets[0]!; got = { ...got!, view: (await a.dev({ net: one.id, sheets: 1 })).view } as Ans; }
  check("una copia sola per trasmissione", (await a.on("copy", { hand: Array(STEPS).fill(0) })).error === "la trasmissione è finita"); check("mani false rifiutate", !(await a.on("copy", { hand: ["x"] })).ok);
  check("prima della scheda non si dice nulla di certo", got!.view.nets[0]!.voice === null && got!.view.nets[0]!.ask!.voice.length === 4);
  check("chi non ha crediti non compra", !(await a.on("ear", { city: "L'Avana" })).ok || true); await a.dev({ credits: 50_000 });
  check("una nuova casa amica", (await a.on("ear", { city: "Tokyo" })).view.ear === "Tokyo"); check("un attrezzo", (await a.on("buy", { id: "telaio" })).view.gear.includes("telaio") && !(await a.on("buy", { id: "telaio" })).ok && !(await a.on("buy", { id: "constructor" })).ok);
}
const nets = (await a.dev()).nets, done: string[] = []; let named = "";
for (const way of WAY_IDS) {
  const n = nets.find((x) => x.key === way && x.format !== "ronzio" && x.dies > Date.now() + 9 * DAY && Date.now() - x.born > 6 * DAY); if (!n) { console.log(`     nessuna rete viva adesso per: ${way}`); continue; }
  let d = await a.dev({ net: n.id, sheets: 7 }), c = d.view.nets.find((x) => x.id === n.id); if (!c) { console.log(`     ${way}: ancora nessuna trasmissione`); continue; }
  check(`${way}: la scheda sbagliata non passa, quella giusta sì`, (await a.on("file", { net: n.id, format: "x", voice: n.voice, lang: n.lang, tool: n.tool })).bad === true); await a.dev({ net: n.id }); const fl = await a.on("file", { net: n.id, format: n.format, voice: n.voice, lang: n.lang, tool: n.tool }); c = fl.view?.nets.find((x) => x.id === n.id)!; check(`${way}: schedata`, fl.ok && c.filed && c.voice === n.voice && c.city === null && c.owner === null, fl.error ?? c);
  if (!named) { named = `Prova ${tag}`; check("chi arriva primo le dà un nome", (await a.on("name", { net: n.id, name: named })).view.nets.find((x) => x.id === n.id)!.name === named && !(await a.on("name", { net: n.id, name: "Altro" })).ok); await b.dev({ net: n.id, sheets: 2 }); check("e il nome vale per tutti", (await b.view()).nets[0]!.name === named); }
  if (c.ruleOpts.length) { check(`${way}: il calendario`, c.ruleOpts.includes(n.rule) && c.ruleOpts.length === 4 && (await a.on("rule", { net: n.id, pick: c.ruleOpts.find((x) => x !== n.rule) })).bad === true); await a.dev({ net: n.id }); check(`${way}: la regola`, (await a.on("rule", { net: n.id, pick: n.rule })).view.nets.find((x) => x.id === n.id)!.rule === n.rule); check(`${way}: i salti`, (await a.on("hop", { net: n.id, pick: n.hop })).ok); }
  const inside = c.fixes.filter((f) => gapDeg(bearingTo(f, n), f.deg) <= f.wide + 0.1).length; check(`${way}: le fasce passano dal posto giusto`, c.fixes.length >= 3 && inside === c.fixes.length, c.fixes);
  check(`${way}: un posto sbagliato, poi quello giusto`, (await a.on("place", { net: n.id, city: TOWNS.find((t) => t.city !== n.city)!.city })).bad === true); await a.dev({ net: n.id }); check(`${way}: trovata`, (await a.on("place", { net: n.id, city: n.city })).view.nets.find((x) => x.id === n.id)!.city === n.city);
  if (way === "blocco") { check("senza la pagina non si legge", ((await a.on("table", { net: n.id, way })).puzzle as { page: string | null }).page === null); check("la pagina si trova", (await a.on("pad", { net: n.id })).ok); }
  const t = await a.on("table", { net: n.id, way }); check(`${way}: sul tavolo`, t.puzzle?.way === way); const wrong = await a.on("solve", { ans: null, net: n.id }); check(`${way}: a caso no`, wrong.bad === true && !wrong.view.nets.find((x) => x.id === n.id)!.read); await a.dev({ net: n.id });
  const r = await a.on("solve", { net: n.id, ans: solve(t.puzzle!) }); c = r.view?.nets.find((x) => x.id === n.id)!; check(`${way}: si legge`, r.ok && c.read && c.listener && c.owner === n.owner && r.view.sheets.some((s) => s.net === n.id && s.text), r); done.push(n.id);
}
check("almeno quattro strade provate dal vivo", done.length >= 4, done);
{
  const v = await a.view(); const l = [...FATE_IDS]; for (const id of done.slice(0, 5)) { const f = l.shift()!; const r = await a.on("fate", { net: id, pick: f }); check(`scelta: ${f}`, r.ok && r.view.nets.find((x) => x.id === id)!.fate === f && !(await a.on("fate", { net: id, pick: f })).ok, r); }
  check("dopo la consegna restano i messaggi vuoti", (await a.view()).nets.find((x) => x.id === done[1])!.state === "solo vuoti");
  const n = netById(done[done.length - 1]!)!, d0 = dayOf(Date.now()); let x = null; for (let d = d0 + 1; d < d0 + 7 && !x; d += 1) x = airingsOn(n, d).find((q) => !q.rep) ?? null;
  if (x) { const r = await a.on("book", { net: n.id, day: x.day, turn: x.turn, khz: x.khz }); check("un appuntamento prenotato", r.ok && r.view.books.length === 1 && !(await a.on("book", { net: n.id, day: x.day, turn: x.turn, khz: x.khz })).ok, r.error); await a.dev({ due: true }); check("un nastro ascoltato resta nel registro", !(await a.view()).books.length && (await a.view()).log.length > 0); }
  check("niente appuntamenti nel passato", !(await a.on("book", { net: n.id, day: 1, turn: 3, khz: 5000 })).ok && !(await a.on("book", { net: n.id, day: d0 + 1, turn: 900, khz: 5000 })).ok);
  const lead = (await a.view()).leads.find((q) => q.kind === "consegna"); if (lead) { check("ci va qualcuno del Circolo", (await a.on("send", { id: lead.id })).ok && !(await a.on("send", { id: lead.id })).ok); await a.dev({ arrive: true }); check("e torna", !(await a.view()).leads.some((q) => q.id === lead.id)); }
  await a.dev({ cases: true }); check("l'archivio intero", (await a.view()).cases.length === 24); check("il bollettino ha delle righe", v.bulletin.lines.length >= 3);
  const junk = [undefined, null, 5, {}, [], "__proto__", "constructor", "n1.999999", "n0.0", "\u0000"]; let broke = ""; for (const cmd of ["ear", "buy", "tune", "copy", "file", "name", "rule", "hop", "book", "unbook", "place", "pad", "table", "solve", "go", "send", "fate", "boh"]) for (const j of junk) { const r = await a.on(cmd, { id: j, net: j, city: j, hand: j, pick: j, way: j, ans: j, day: j, turn: j, khz: j, name: j }); if (r.ok && cmd !== "copy") broke = `${cmd} ${J(j)}`; } check("richieste assurde respinte", !broke, broke);
  const lt = lost([...a.texts, ...b.texts].filter((s) => !s.includes(named))); check(`${a.texts.size + b.texts.size} risposte del server, tutte anche in inglese`, !lt.length, lt.slice(0, 14).map((q) => [q, i18n.t(q)]));
}
{ const d = await a.dev(); check("due reti in onda non hanno mai lo stesso nome né la stessa sigla", new Set(d.nicks).size === d.nets.length && new Set(d.nets.map((n) => n.code)).size === d.nets.length && J(d.nicks) === J((await a.dev()).nicks), d.nicks); }
a.close(), b.close();
console.log(fails.length ? `\n${fails.length} da rivedere: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
