// Cose rotte: i 24 apparecchi e i loro circuiti, i testi (e l'inglese di ognuno), poi una partita vera sul banco: strumenti,
// guasti, stagno, alta tensione, i quattro tipi di lavoro, mensola, mercatino, discarica, sfida, attrezzi e registro.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { DATA_NODE, DUMP_DAY, FAULTS, FAULT_IDS, FIXES, GEAR, GEAR_IDS, GEMS, HAGGLE_DAY, JOBKIND, JOBS_DAY, JOBS_MAX, JOINTS, LEVEL_NAME, LEDS, MODELS, NAMES, PARTS, READ, SETUP, SHELLS, SHELL_IDS, STICKERS, TOOLS, TOOL_IDS, USES_DAY, jointAt, levelOf, modelById, outsOf, parOf, solve, starsFor, toolFor, type BenchReply, type BenchView, type JobKind, type ModelId, type UnitView } from "../shared/bench.ts";
import * as TXT from "../server/bench-text.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = BenchReply & { ok: boolean; error?: string };
type Dev = { truth: { id: string; model: ModelId; st: Record<string, string>; marks: string[]; thing: { i: number; node: string; s: string } | null }[]; offers: { id: string; kind: JobKind; model: ModelId }[]; book: BenchView["book"] };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};

// ---- gli apparecchi
{
  check(`ventiquattro apparecchi, con nomi e vernici tutti diversi`, MODELS.length === 24 && new Set(MODELS.map((m) => m.name)).size === 24 && SHELL_IDS.length === 12);
  const bad: string[] = [];
  for (const m of MODELS) {
    const ids = new Set(m.nodes.map((n) => n.id));
    if (ids.size !== m.nodes.length) bad.push(`${m.id}: pezzi doppi`);
    for (const n of m.nodes) {
      if (!PARTS[n.kind]) bad.push(`${m.id}/${n.id}: ${n.kind}?`);
      for (const f of n.from) if (!ids.has(f)) bad.push(`${m.id}/${n.id} prende da ${f}?`);
    }
    // da sano funziona tutto; con un pezzo solo interrotto, qualche uscita se ne accorge sempre
    if (outsOf(m, {}).some((o) => o.v !== 2)) bad.push(`${m.id}: sano ma storto`);
    for (const n of m.nodes) if (outsOf(m, { [n.id]: "aperto" }).every((o) => o.v === 2)) bad.push(`${m.id}/${n.id}: si rompe e non cambia niente`);
    for (const w of m.weak) if (!ids.has(w)) bad.push(`${m.id}: punto debole ${w}?`);
    for (const o of m.outs) if (!ids.has(o.node) || !o.none || !o.weak) bad.push(`${m.id}: uscita ${o.node}`);
    if (m.mods.length < 2 || !TXT.ASK_OWN[m.id]?.length || !TXT.USE[m.id]) bad.push(`${m.id}: modifiche, frasi o uso`);
  }
  check("ogni circuito è intero: da sano va, con un pezzo rotto si vede", !bad.length, bad.slice(0, 4).join(" · "));
  check("chi ha una memoria da salvare ce l'ha anche sulla scheda", MODELS.filter((m) => m.data).every((m) => m.nodes.some((n) => n.id === DATA_NODE[m.id])));
  const c = modelById.get("rondine")!;
  const v = solve(c, { fin: "corto" });
  check("un corto toglie corrente anche a chi sta a monte", v.pile !== 2 || v.ser !== 2 || v.fin === 0, JSON.stringify(v));
  const iron = { ms: 1000, lo: 40, hi: 60 };
  check("lo stagno: presto è fredda, al centro perfetta, tardi brucia", jointAt(iron, 100) === "fredda" && jointAt(iron, 500) === "perfetta" && jointAt(iron, 1000) === "bruciata");
  const t = { min: 20, par: 40, wrong: 0, shocks: 0, blown: 0, joints: [], ok: true };
  check("le stelle: pulito vale cinque, sbagliare costa, tornare indietro vale una", starsFor(t) === 5 && starsFor({ ...t, wrong: 3, shocks: 1 }) < 4 && starsFor({ ...t, ok: false }) === 1);
  check("più guasti, più tempo", parOf(c, 3) > parOf(c, 1) && levelOf(0) === 0 && levelOf(999) === 5);
}
// ---- le frasi: niente segnaposto dimenticati, e ognuna ha il suo inglese
{
  const all = new Set<string>();
  const KEYS = new Set(["label", "name", "maker", "what", "tale", "use", "note", "none", "weak", "says", "text", "data"]);
  const walk = (o: unknown, k = "") => {
    if (typeof o === "string") { if (KEYS.has(k) || k === "*") all.add(o); return; }
    if (Array.isArray(o)) return o.forEach((x) => walk(x, typeof x === "string" ? (k === "weak" || k === "likes" || k === "from" ? "" : k === "" ? "*" : k) : k));
    if (o && typeof o === "object") for (const [q, x] of Object.entries(o)) walk(x, typeof x === "string" && k === "*" ? "*" : q);
  };
  for (const x of [MODELS, PARTS, FAULTS, FIXES, TOOLS, GEAR, JOINTS, SHELLS, LEDS, GEMS, SETUP, JOBKIND]) walk(x);
  for (const x of [NAMES, LEVEL_NAME, Object.values(STICKERS), ...Object.values(READ).map((x) => Object.values(x))]) for (const y of x) all.add(y as string);
  const own = new Set<string>();
  const every = (o: unknown) => { if (typeof o === "string") own.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) if (!["id", "eff", "kind", "parts"].includes(k)) every(x); };
  for (const x of Object.values(TXT)) every(x);
  const fill = (s: string) => s.replaceAll("{m}", "Rondine 6").replaceAll("{d}", "il nastro di una festa").replaceAll("{s}", "menta").replaceAll("{k}", "Onde lunghissime");
  check(`${own.size} frasi del banco, senza parentesi dimenticate`, own.size > 280 && [...own].every((s) => !/[{}]/.test(fill(s)) && s.trim() === s), [...own].find((s) => /[{}]/.test(fill(s))) ?? "");
  // il traduttore del client, fuori dal browser
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
  const i18n = await import("../client/src/i18n.ts");
  i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
  const SAME = new Set(["Nakamori", "Telluria", "Kobold", "Aurora", "Pacifica", "Robi", "Astro Duo", "Libra 64", "Audio", "Flash", "Volume", "Antenna", "Radio", "transistor", "display"]);
  const lost = [...all, ...[...own].map(fill)].filter((s) => !SAME.has(s) && /[a-zàèéìòù]{3,}/i.test(s) && !/^[a-z]{2,4}$/.test(s) && i18n.t(s) === s);
  check(`${all.size + own.size} testi, tutti con il loro inglese`, i18n.lang === "en" && !lost.length, lost.slice(0, 6).join(" | "));
  const mix = ["Raddrizzatore, alla prova: tensione giusta.", "Modifica montata: Bassi più larghi. Il marciapiede vibra un po'.", "Transistor finali: scalda come una tazza. Condensatore: è tiepido, più degli altri.", "Cubo 9: ★★★★ · 190 CR", "«Fa così: il disco gira, la stanza no.»", "dentro c'era una microspia", "condensatore ×3"].map((s) => [s, i18n.t(s)] as const);
  check("anche le frasi composte escono intere in inglese", mix.every(([s, e]) => e !== s && !/[àèéìòù]|\b(il|la|che|più|alla|tensione|scalda|condensatore)\b/i.test(e)), mix.map((x) => x[1]).join(" | "));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  // un messaggio alla volta: il server chiude chi parla troppo in fretta
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => {
    const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    }));
    line = mine;
    return mine;
  };
  const bn = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("bench", { cmd, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  while (!state) await sleep(50);
  return {
    state: () => state!, act, bn, see: async () => (await act("bench", { cmd: "view" })).data as BenchView, dev: async (p: Record<string, unknown> = {}) => (await act("bench", { cmd: "dev", ...p })).data as Dev,
    /** i contatori arrivano con l'aggiornamento dopo la risposta: si aspettano */
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`bn:${k}`] ?? 0) === n) return true; await sleep(50); } return false; },
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}

const a = await bot("Stagno", "red");
const b = await bot("Vite", "blue");

// ---- il primo giorno
{
  let v = await a.see();
  check("chi apre il banco trova gente in fila, qualche ricambio e tre strumenti", v.offers.length === JOBS_DAY && v.tools.length === 3 && Object.keys(v.parts).length > 0 && v.jobs.length === 0, JSON.stringify([v.offers.length, v.tools, v.parts]));
  const twice: number[] = [];
  for (let i = 0; i < 12; i += 1) { await a.dev({ fresh: true }); const l = (await a.see()).offers.map((o) => o.model); if (new Set(l).size < l.length) twice.push(i); }
  check("in fila è raro trovare due apparecchi uguali", twice.length <= 1, twice.join());
  v = await a.see();
  check("la fila si vede dalla scheda, senza aprirla", await a.soon((m) => m.bench?.offers === JOBS_DAY), JSON.stringify(a.state().me.bench));
  check("ogni cliente ha un volto, un mestiere, una città e qualcosa da dire", v.offers.every((o) => o.who.face.id && o.who.trade && o.who.city && o.text.length > 20 && o.symptom && o.pay > 0), JSON.stringify(v.offers[0]));
  check("i primi lavori hanno un guasto solo, o un corto con il suo fusibile", (await Promise.all(v.offers.slice(0, 1).map(async (o) => { await a.bn("take", { id: o.id }); const st = Object.values((await a.dev()).truth[0]!.st); return st.length === 1 || (st.length === 2 && st.includes("corto") && st.includes("aperto")); }))).every(Boolean));
  const w = await a.see();
  check("il lavoro passa dalla fila al banco", w.jobs.length === 1 && w.offers.length === JOBS_DAY - 1 && w.takenToday === 1 && (await a.count("take")));
  check("il lavoro si può restituire com'era", (await a.bn("drop", { id: w.jobs[0]!.id })).ok && !(await a.see()).jobs.length);
  check("un lavoro che non c'è si rifiuta con garbo", !(await a.bn("take", { id: "boh" })).ok && !(await a.bn("drop", { id: 7 })).ok && !(await a.bn("bah")).ok);
}

/** Un lavoro su misura: apparecchio, tipo di richiesta e guasti decisi qui. */
async function job(who: typeof a, model: ModelId, kind: JobKind, st: Record<string, string>, extra: Record<string, unknown> = {}): Promise<{ job: string; unit: string }> {
  const d = await who.dev({ job: model, kind, seed: 7, ...extra });
  const r = await who.bn("take", { id: d.offers[0]!.id });
  if (!r.unit) throw new Error(`${model}: ${r.error}`);
  await who.dev({ unit: r.unit.id, st });
  return { job: r.view.jobs.at(-1)!.id, unit: r.unit.id };
}
const minutes = (u: UnitView | undefined) => u?.min ?? -1;

// ---- strumenti e guasti
{
  await a.dev({ credits: 50_000 });
  const j = await job(a, "rondine", "ripara", { med: "aperto" });
  const on = await a.bn("power", { unit: j.unit });
  check("acceso: la radio è muta, e lo dice", on.ok && on.bad && on.unit!.outs![0]!.v === 0 && on.unit!.tested, on.says);
  const p1 = await a.bn("probe", { unit: j.unit, node: "pile", tool: "tester" });
  check("il tester sulle pile trova la tensione giusta, e il tempo passa", p1.ok && /tensione giusta/.test(p1.says) && minutes(p1.unit) > minutes(on.unit), p1.says);
  const p2 = await a.bn("probe", { unit: j.unit, node: "med", tool: "tester" });
  check("su un segnale il tester dice solo se c'è", p2.ok && /nessun segnale/.test(p2.says) && p2.unit!.reads.some((r) => r.node === "med" && r.rough));
  check("l'oscilloscopio non c'è ancora: lo dice, e non passa tempo", !(await a.bn("probe", { unit: j.unit, node: "med", tool: "oscillo" })).ok && !(await a.bn("heat", { unit: j.unit })).ok);
  check("lo strumento sbagliato spiega quale serve", /tester/.test((await a.bn("probe", { unit: j.unit, node: "pile", tool: "mano" })).error ?? "") && /mano/.test((await a.bn("probe", { unit: j.unit, node: "alt", tool: "tester" })).error ?? ""));
  const l = await a.bn("look", { unit: j.unit, node: "med" });
  check("da vicino il pezzo rotto si riconosce", l.ok && Boolean(l.unit!.signs.med), l.says);
  const f = await a.bn("fix", { unit: j.unit, node: "med", fix: "cambia", hold: null });
  check("cambiato il pezzo, il guasto non c'è più", f.ok && !f.bad && !(await a.dev()).truth.find((x) => x.id === j.unit)!.st.med && (await a.count("fault:aperto")), f.says);
  const on2 = await a.bn("power", { unit: j.unit });
  check("riaccesa, funziona", on2.ok && !on2.bad && on2.unit!.outs!.every((o) => o.v === 2), on2.says);
  const before = a.state().me.credits;
  const c = await a.bn("close", { unit: j.unit, price: "pieno" });
  check("si consegna: cinque stelle, e i crediti arrivano", c.ok && c.closed!.stars === 5 && (await a.soon((m) => m.credits > before)) && c.view.book.done === 1 && c.view.book.stars[4] === 1, JSON.stringify([c.closed, c.error]));
  check("chi viene al banco diventa una persona che conosci", c.view.book.met === 1 && (await a.count("met")) && (await a.count("done")) && (await a.count("model")));
}
{
  // un pezzo buono cambiato, uno stagno freddo e uno bruciato
  const j = await job(a, "passeggio", "ripara", { cin: "stanco" });
  const w = await a.bn("fix", { unit: j.unit, node: "pre", fix: "cambia", hold: null });
  check("cambiare un pezzo sano si paga in stelle", w.ok && w.bad && w.unit!.wrong === 1);
  const burnt = await a.bn("fix", { unit: j.unit, node: "pre", fix: "cambia", hold: 60_000 });
  check("a tenere troppo il saldatore il pezzo si brucia", burnt.bad && burnt.unit!.joints.at(-1) === "bruciata", burnt.says);
  const iron = burnt.unit!.iron;
  const right = await a.bn("fix", { unit: j.unit, node: "pre", fix: "risalda", hold: (iron.ms * (iron.lo + iron.hi)) / 200 });
  check("staccato nel punto giusto, lo stagno è perfetto", right.unit!.joints.at(-1) === "perfetta" && (await a.count("joint:perfetta")), JSON.stringify([iron, right.unit!.joints]));
  check("ogni gesto al posto sbagliato si spiega", /incastro/.test((await a.bn("fix", { unit: j.unit, node: "pile", fix: "risalda", hold: null })).error ?? "") && /regolare/.test((await a.bn("fix", { unit: j.unit, node: "pre", fix: "regola", hold: null })).error ?? "") && !(await a.bn("fix", { unit: j.unit, node: "pre", fix: "prega" })).ok && !(await a.bn("fix", { unit: j.unit, node: "nonso", fix: "cambia" })).ok);
  const back = await a.bn("close", { unit: j.unit, price: "pieno" });
  check("consegnato rotto, torna indietro: una stella e niente soldi", back.ok && back.bad && back.closed!.stars === 1 && back.view.book.back === 1 && (await a.count("back")) && back.view.book.models.passeggio === undefined && (await a.count("done")), back.says);
}
{
  // alta tensione, fusibile e corto
  const j = await job(a, "cubo", "ripara", { med: "corto" });
  const on = await a.bn("power", { unit: j.unit });
  check("con un corto il fusibile salta", on.unit!.blown === 1 && (await a.count("fuse")) && (await a.dev()).truth.find((x) => x.id === j.unit)!.st.fus === "aperto", on.says);
  const z = await a.bn("fix", { unit: j.unit, node: "fus", fix: "cambia", hold: null });
  check("dopo averlo acceso, mettere le mani dentro senza scaricare dà la scossa", z.unit!.shocks === 1 && (await a.count("shock")), z.gains.join(" "));
  await a.bn("tool", { id: "termo" });
  await a.bn("gear", { id: "limite" });
  const h = await a.bn("heat", { unit: j.unit });
  check("la termocamera fa vedere chi è in corto", h.ok && h.unit!.hot!.includes("med"), h.says);
  const on2 = await a.bn("power", { unit: j.unit });
  check("con l'alimentatore da banco il fusibile resta sano", on2.unit!.blown === 1 && !(await a.dev()).truth.find((x) => x.id === j.unit)!.st.fus, on2.says);
  check("scaricato, si può toccare", (await a.bn("drain", { unit: j.unit })).ok && !(await a.bn("drain", { unit: j.unit })).ok && (await a.bn("fix", { unit: j.unit, node: "med", fix: "cambia", hold: null })).unit!.shocks === 1);
  const c = await a.bn("close", { unit: j.unit, price: "regalo" });
  check("riparato gratis: niente soldi, ma più fiducia", c.ok && !c.bad && c.view.book.free === 1 && (await a.count("free")) && c.closed!.stars < 5, JSON.stringify(c.gains));
}
// ---- tutti i tipi di guasto si aggiustano nel modo loro
{
  const how = { ossido: "pulisci", starato: "regola", saldatura: "risalda", stanco: "cambia" } as const;
  const done: string[] = [];
  for (const [f, fix] of Object.entries(how)) {
    const m = MODELS.find((x) => !x.hv && x.nodes.some((n) => PARTS[n.kind].f[f as "ossido"] && (fix !== "risalda" || !PARTS[n.kind].plug)))!;
    const n = m.nodes.find((x) => PARTS[x.kind].f[f as "ossido"] && (fix !== "risalda" || !PARTS[x.kind].plug))!;
    const j = await job(a, m.id, "ripara", { [n.id]: f });
    const r = await a.bn("fix", { unit: j.unit, node: n.id, fix, hold: null });
    if (r.ok && !r.bad && (await a.count(`fault:${f}`))) done.push(f);
    await a.bn("close", { unit: j.unit, price: "pezzi" });
  }
  check("ossido, taratura, saldature e pezzi stanchi: ognuno con la sua cura", done.length === 4, done.join());
  check(`sei guasti, tutti possibili su qualche pezzo`, FAULT_IDS.every((f) => Object.values(PARTS).some((p) => p.f[f])) && TOOL_IDS.every((t) => TOOLS[t].min > 0) && toolFor("onda") === "oscillo");
}
// ---- dati, stima, rifacimento
{
  const d = await job(a, "eco", "dati", { alt: "aperto" });
  const c = await a.bn("close", { unit: d.unit, price: "pieno", peek: true });
  check("per una memoria basta la memoria: il resto può restare rotto", c.ok && !c.bad && (await a.count("kind:dati")), c.says);
  check("se guardi dentro, resta scritto", (await a.count("peek")) && c.view.book.peeked === 1);
  const d2 = await job(a, "libra", "dati", { tas: "ossido" });
  const c2 = await a.bn("close", { unit: d2.unit, price: "pieno" });
  check("se non guardi, chi l'ha portata lo nota", (await a.count("sealed")) && /guardare/.test(c2.says + c2.gains.join(" ")), c2.says);
  const s = await job(a, "conto", "stima", { osc: "aperto" });
  check("una stima vuole un pezzo indicato", !(await a.bn("close", { unit: s.unit })).ok);
  check("indicato quello giusto, la stima è fatta", !(await a.bn("close", { unit: s.unit, guess: "osc" })).bad && (await a.count("kind:stima")));
  const s2 = await job(a, "conto", "stima", { osc: "aperto" });
  check("indicato quello sbagliato, chi l'ha chiesta se ne accorge", (await a.bn("close", { unit: s2.unit, guess: "tas" })).bad);
  const r = await job(a, "tostino", "rifai", {});
  const wish = (await a.see()).jobs.find((x) => x.id === r.job)!.wish!;
  check("chi lo vuole rifatto dice colore e modifica", Boolean(wish.shell && wish.mod) && !(await a.bn("close", { unit: r.unit, price: "pieno" })).ok);
  await a.bn("paint", { unit: r.unit, shell: SHELL_IDS.find((x) => x !== "origine" && x !== wish.shell) });
  check("un colore qualunque non va bene", !(await a.bn("close", { unit: r.unit, price: "pieno" })).ok);
  await a.bn("paint", { unit: r.unit, shell: wish.shell });
  const mod = await a.bn("mod", { unit: r.unit, id: wish.mod });
  const ok = await a.bn("close", { unit: r.unit, price: "pieno" });
  check("rifatto come lo voleva", ok.ok && !ok.bad && (await a.count("kind:rifai")) && (await a.count("mod")) && (await a.count("paint", 2)), JSON.stringify([mod.error, ok.error, ok.says]));
}
// ---- quattro lavori alla volta, e chi aspetta troppo se lo riprende
{
  for (let i = 0; i < JOBS_MAX; i += 1) await job(a, "robi", "ripara", { occ: "aperto" });
  const d = await a.dev({ job: "robi" });
  check(`sul banco ci stanno ${JOBS_MAX} lavori`, !(await a.bn("take", { id: d.offers[0]!.id })).ok && (await a.see()).jobs.length === JOBS_MAX);
  await a.dev({ late: true, pulse: true });
  check("passata la data, la gente si riprende le sue cose", !(await a.see()).jobs.length && (await a.count("late", JOBS_MAX)));
}
// ---- le cose trovate dentro
{
  const j = await job(a, "girasole", "ripara", { fus: "aperto" });
  const T = TXT.THINGS;
  let n = 0;
  for (let i = 0; i < T.length; i += 1) {
    await a.dev({ unit: j.unit, thing: i });
    const u = (await a.see()).jobs.find((x) => x.id === j.job)!.unit;
    const opt = u.thing?.opts[i % 2 ? u.thing.opts.length - 1 : 0];
    if (u.thing?.text && opt && (await a.bn("thing", { unit: j.unit, opt: opt.id })).ok) n += 1;
  }
  check(`${T.length} cose dimenticate dentro, ognuna con le sue scelte`, n === T.length && !(await a.count("back:thing", 0)), `${n}`);
  await a.bn("drop", { id: j.job });
}
// ---- mercatino, discarica, mensola
{
  const v = await a.see();
  check("al mercatino ci sono almeno tre bancarelle, più gente il giorno di mercato", v.stalls.length === (v.market ? 8 : 3) && v.stalls.every((s) => s.price > 0 && s.clue && modelById.has(s.model)));
  let won = 0;
  for (let i = 0; i < Math.min(HAGGLE_DAY, v.stalls.length); i += 1) { const r = await a.bn("haggle", { id: v.stalls[i]!.id }); if (r.ok && !r.bad) won += 1; }
  check("trattare si può, ma non all'infinito", !(await a.bn("haggle", { id: v.stalls[v.stalls.length > HAGGLE_DAY ? HAGGLE_DAY : 0]!.id })).ok && (await a.count("haggle", won)));
  const cash = a.state().me.credits;
  const got = await a.bn("buy", { id: v.stalls[0]!.id });
  check("comprato: il rottame è sulla mensola, i crediti no", got.ok && got.view.shelf.length === 1 && !got.view.shelf[0]!.fixed && (await a.soon((m) => m.credits < cash)) && !(await a.bn("buy", { id: v.stalls[0]!.id })).ok, got.error);
  const u = got.view.shelf[0]!;
  check("rotto non si vende, non si regala e non si usa", !(await a.bn("sell", { unit: u.id })).ok && !(await a.bn("use", { unit: u.id })).ok && !(await a.bn("close", { unit: u.id })).ok);
  await a.dev({ unit: u.id, st: {} });
  const kept = await a.bn("close", { unit: u.id });
  check("riparato, torna in mensola acceso", kept.ok && kept.view.shelf[0]!.fixed && (await a.count("shelf")) && kept.view.shelf[0]!.value > 0, kept.error);
  const use = await a.bn("use", { unit: u.id });
  check("si usa, e racconta qualcosa", use.ok && use.says.length > 10 && use.view.usesLeft === USES_DAY - 1 && !(await a.bn("use", { unit: u.id })).ok);
  check("si personalizza: colore, spia e adesivo", (await a.bn("paint", { unit: u.id, shell: "menta", led: "verde", sticker: "gatto" })).unit?.shell === "menta");
  const s = await a.bn("sell", { unit: u.id });
  check("e si vende", s.ok && !s.view.shelf.length && (await a.count("sold")) && s.view.soldToday === 1, s.error);
  const parts = (x: BenchView) => Object.values(x.parts).reduce((q, n) => q + (n ?? 0), 0);
  const d0 = await a.see();
  const d = await a.bn("dump");
  check("in discarica si trova sempre qualcosa, una volta al giorno", d.ok && (parts(d.view) > parts(d0) || d.view.shelf.length > d0.shelf.length) && d.view.dump.left === DUMP_DAY - 1 && !(await a.bn("dump")).ok, d.says);
  await a.dev({ shelf: "robi,tascabile,astro" });
  const three = (await a.see()).shelf.filter((x) => x.fixed);
  const seek = (await a.see()).seeks[0];
  check("c'è gente che cerca un apparecchio preciso", Boolean(seek) && seek!.text.includes(modelById.get(seek!.model)!.name));
  await a.dev({ shelf: seek!.model });
  const mine = (await a.see()).shelf.find((x) => x.model === seek!.model && x.fixed)!;
  const sold = await a.bn("sell", { unit: mine.id, seek: seek!.id });
  check("se ce l'hai, glielo porti e paga di più", sold.ok && (await a.count("seek")), sold.error);
  const f = (await a.see()).friends[0];
  const gift = f ? await a.bn("give", { unit: three.find((x) => x.id !== mine.id)!.id, pid: f.id }) : null;
  check("a chi conosci si può regalare", !f || (gift!.ok && (await a.count("give"))), gift?.error);
  const junk = (await a.see()).stalls.find((x) => !x.sold)!;
  const j = await a.bn("buy", { id: junk.id });
  const last = j.view.shelf.find((x) => !x.fixed)!;
  const scrap = await a.bn("scrap", { unit: last.id });
  check("quello che non si salva si smonta per i ricambi", scrap.ok && scrap.gains.length > 0 && !scrap.view.shelf.some((x) => x.id === last.id) && (await a.count("scrap")), scrap.error);
}
// ---- attrezzi, ricambi, angolo
{
  let n = 0;
  for (const id of GEAR_IDS) if ((await a.bn("gear", { id })).ok) n += 1;
  await a.bn("tool", { id: "oscillo" });
  const v = await a.see();
  check("si comprano tutti gli attrezzi, una volta sola", v.gear.length === GEAR_IDS.length && v.tools.length === TOOL_IDS.length && !(await a.bn("gear", { id: "braccio" })).ok && !(await a.bn("tool", { id: "bacchetta" })).ok, `${n}`);
  const p = await a.bn("part", { kind: "fusibile", n: 5 });
  check("i ricambi si comprano a cinque a cinque", p.ok && (p.view.parts.fusibile ?? 0) >= 5 && !(await a.bn("part", { kind: "constructor", n: 1 })).ok && !(await a.bn("tool", { id: "toString" })).ok, p.error);
  const s = await a.bn("setup", { key: "amico", id: "gatto" });
  check("il gatto si mette sul banco, e ci resta", s.ok && s.view.setup.amico === "gatto" && (await a.count("deco")) && !(await a.bn("setup", { key: "amico", id: "drago" })).ok, s.error);
  const g = await a.bn("sign", { name: NAMES[2] });
  check("il nome sull'insegna si sceglie", g.ok && g.view.sign === NAMES[2] && !(await a.bn("sign", { name: "<b>ciao</b>" })).view?.sign?.includes("<"), g.error);
}
// ---- la sfida della settimana: la stessa scatola per tutti
{
  const [x, y] = [await a.bn("week"), await b.bn("week")];
  const [t1, t2] = [(await a.dev()).truth, (await b.dev()).truth].map((l) => l.find((u) => u.model === x.view.week.model && Object.keys(u.st).length === 3));
  check("stesso apparecchio e stessi tre guasti per tutti", x.ok && y.ok && Boolean(t1) && JSON.stringify(t1!.st) === JSON.stringify(t2?.st), JSON.stringify([x.error, t1?.st, t2?.st]));
  check("la classifica ha già dei nomi", x.view.week.rows.length > 0 && x.view.week.rows.every((r, i, l) => !i || l[i - 1]!.min <= r.min));
  const id = x.view.jobs.find((j) => j.week)!.unit.id;
  check("incompleta non si consegna", !(await a.bn("close", { unit: id })).ok);
  await a.dev({ unit: id, st: {} });
  const c = await a.bn("close", { unit: id });
  check("consegnata, il tuo tempo è in classifica", c.ok && c.view.week.mine !== null && c.view.week.rows.some((r) => r.me) && (await a.count("week")) && !(await a.bn("week")).ok, c.error);
  check("chi gioca vede anche il tempo degli altri", (await b.see()).week.rows.some((r) => r.who === a.state().me.handle && !r.me));
  await a.dev({ back: true });
  const v = await a.see();
  check("la settimana dopo arriva il risultato", Boolean(v.week.last && v.week.last.place >= 1 && v.week.last.of >= v.week.last.place) && v.week.mine === null, JSON.stringify(v.week.last));
}
// ---- il registro torna, e la confidenza con un modello cresce
{
  const v = await a.see();
  const k = v.book;
  check("il registro torna: le stelle fanno il totale, le ore pure", k.stars.reduce((s, n) => s + n, 0) === k.done && k.hours.reduce((s, n) => s + n, 0) === k.done && k.week.reduce((s, x) => s + x[1], 0) === k.done, JSON.stringify([k.stars, k.done]));
  check("tutto quello che è successo è scritto", k.log.length > 5 && k.min > 0 && k.wrong > 0 && k.shocks === 1 && k.blown === 1 && k.earned > 0 && k.spent > 0 && Object.keys(k.models).length > 3, JSON.stringify([k.log.length, k.min, k.wrong, k.shocks, k.blown, k.earned, k.spent, Object.keys(k.models).length])); // i modelli escono a sorte: quattordici lavori, almeno quattro diversi
  check("i modelli riparati si conoscono meglio", (v.know.rondine ?? 0) > 0 && levelOf(v.know.rondine ?? 0) >= 1);
  const other = await b.see();
  check("ognuno ha il suo banco", other.book.done === 0 && other.shelf.length === 0 && other.jobs.every((j) => j.week));
}
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nCose rotte: tutto regolare");
process.exit(fails.length ? 1 : 0);
