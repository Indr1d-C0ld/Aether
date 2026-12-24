// Le sedi viste da dentro: i contenuti di ogni mestiere, i palazzi che si percorrono tutti, gli ingressi, i sopralluoghi,
// ogni arredo che si può usare, porte, tastierini e casseforti, chi si incontra, come ci si fa prendere e come se ne esce,
// il bottino e che cosa farne, le commissioni, i collaudi con il rapporto, le notti di guardia, il viaggio.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { GH, GW, OBJ, PLANS, SITES, buildLevel, hasPad, isDoor, xOf, yOf, type Level } from "../shared/site-plan.ts";
import { BREATH, CARRY, DRESS_IDS, MAX_T, RONDA_T, TOOLS, TOOL_IDS, beside, exits, judgeCode, judgeSafe, useOf, type ActRow, type Run, type RunView, type SiteView } from "../shared/site.ts";
import { ASKS, GRABS, NEWS, SCOUTS, SITE_FLAWS, SITE_TEXT, TALKS, TIPS, flawById } from "../server/site-text.ts";
import { TOWNS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = { ok: boolean; error?: string; says: string; gains: string[]; bad: boolean; stop: string | null; frames: unknown[]; site: SiteView };
type Dev = { me: { run: (Run & { quest: { what: string; o: number } | null }) | null; tools: Record<string, number>; book: SiteView["book"]; rep: number; job: { pid: string | null } | null }; level: Level | null; right: Record<string, number> | null; vig: number | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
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
  // un messaggio alla volta, anche quando se ne chiedono tanti insieme: il server chiude chi parla troppo in fretta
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
  const st = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("site", { cmd, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  const see = async () => (await act("site", { cmd: "view" })).data as SiteView;
  const dev = async (p: Record<string, unknown> = {}) => (await act("site", { cmd: "dev", ...p })).data as Dev;
  while (!state) await sleep(50);
  const x = {
    state: () => state!, act,
    /** Lo stato arriva poco dopo la risposta: si aspetta che dica quello che deve. */
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; }, st, see, dev,
    goTo: (city: string) => act("travel", { cmd: "dev", at: city }),
    /** Tutti guardano altrove, niente allarmi: si prova una cosa alla volta. */
    calm: async (more: Record<string, unknown> = {}) => { const d = await dev(); return dev({ run: { foes: d.me.run!.foes.map((f) => ({ ...f, off: 9999, sus: 0 })), alert: 0, alarm: null, caught: null, hide: null, breath: BREATH, camOff: 9999, ...more } }); },
    /** Accanto a un arredo o a una porta. */
    stand: async (c: number[], more: Record<string, unknown> = {}) => x.calm({ x: xOf(c[0]!), y: yOf(c[0]!), ...more }),
  };
  return x;
}
type Bot = Awaited<ReturnType<typeof bot>>;
const lv = (d: Dev): Level => ({ ...d.level!, solid: Uint8Array.from(d.level!.solid) });
const doorSpots = (l: Level, c: number) => [c - GW, c + GW, c - 1, c + 1].filter((q) => q >= 0 && q < l.cells.length && !l.solid[q] && !isDoor(l.cells[q]!));

// ---- i contenuti
{
  const ids = Object.keys(SITES);
  check("trenta mestieri, ognuno con la sua sala, il suo trofeo e la sua voce", ids.length === 30 && Object.keys(SITE_TEXT).length === 30 && ids.every((d) => { const t = SITE_TEXT[d as keyof typeof SITE_TEXT]; return t.trophy && t.tell && t.air && t.twist && t.val > 0; }) && new Set(ids.map((d) => SITE_TEXT[d as keyof typeof SITE_TEXT].trophy)).size === 30 && new Set(ids.map((d) => SITES[d as keyof typeof SITES].hall)).size === 30);
  check("ogni difetto ha un rimedio buono e due che non servono", SITE_FLAWS.length >= 12 && SITE_FLAWS.every((f) => f.wrong.length === 2 && !f.wrong.includes(f.right)));
  check("chi parla rischia solo se può andare male", TALKS.every((t) => Boolean(t.risk) === Boolean(t.bad)) && new Set(TALKS.map((t) => t.id)).size === TALKS.length && ["arrenditi", "scappa", "mancia", "scusa", "permesso", "amico"].every((g) => GRABS[g]));
  const holes = [...Object.values(NEWS).flat(), ...TALKS.flatMap((t) => [t.says, t.bad]), ...Object.values(SCOUTS).flatMap((s) => Object.values(s.says))].flatMap((t) => t.match(/\{[^}]*\}/g) ?? []);
  check("nei testi solo segnaposto conosciuti", holes.length > 5 && holes.every((h) => ["{o}", "{c}", "{p}"].includes(h)));
  check("ogni soffiata si può avere da qualcuno", Object.keys(TIPS).every((t) => Object.values(SCOUTS).some((s) => t in s.says)) && new Set(ASKS.map((q) => q.id)).size === ASKS.length);
  check("i conti di tastierino e cassaforte", judgeCode("1234", "1432") === "●○●○" && judgeSafe("505", "915") === "▼▼●" && judgeSafe("505", "505") === "●●●");
}
// ---- i palazzi
{
  const bad: string[] = [];
  const plans = new Set<number>(), objs = new Set<string>();
  let n = 0, pads = 0;
  for (const dept of Object.keys(SITES) as (keyof typeof SITES)[]) for (const tier of [1, 3, 5]) for (let i = 0; i < 4; i += 1) {
    const l = buildLevel(`prova-${dept}-${i}`, dept, tier, i % 3);
    n += 1;
    plans.add(l.plan);
    pads += Number(hasPad(l));
    for (const o of l.objs) objs.add(o.k);
    // a piedi, con tutte le porte aperte, si arriva dovunque
    const seen = new Uint8Array(l.cells.length);
    const q = [l.entry.main];
    seen[l.entry.main] = 1;
    while (q.length) { const c = q.pop()!; for (const d of [c - GW, c + GW, ...(xOf(c) ? [c - 1] : []), ...(xOf(c) < GW - 1 ? [c + 1] : [])]) if (d >= 0 && d < GW * GH && !seen[d] && (!l.solid[d] || isDoor(l.cells[d]!))) (seen[d] = 1), q.push(d); }
    const lost = [...l.cells.keys()].filter((c) => !l.solid[c] && !seen[c]).length;
    const far = l.objs.filter((o) => useOf(o.k) && !beside(l, o).some((c) => seen[c]));
    if (lost || far.length || !exits(l).every((c) => seen[c]) || !l.routes.length || l.routes.some((r) => r.length < 2 || r.some((c) => l.solid[c]))) bad.push(`${dept}/${tier}/${i}: ${lost} persi, ${far.map((o) => o.k).join(" ")}`);
    if (JSON.stringify([...l.solid]) !== JSON.stringify([...buildLevel(`prova-${dept}-${i}`, dept, tier, i % 3).solid])) bad.push(`${dept}/${tier}/${i}: cambia`);
  }
  check(`${n} palazzi, ognuno si percorre tutto ed è sempre lo stesso`, !bad.length, bad.slice(0, 3).join(" | "));
  check(`${plans.size} piante su ${PLANS.length}, ${objs.size} arredi su ${Object.keys(OBJ).length}`, plans.size === PLANS.length && objs.size > Object.keys(OBJ).length * 0.85, Object.keys(OBJ).filter((k) => !objs.has(k)).join(" "));
  check(`tastierini in molte sedi, non in tutte (${pads} su ${n})`, pads > n * 0.4 && pads < n * 0.9);
}

/** Va in una città dopo l'altra finché non trova una sede che piace, ed entra. */
async function inside(x: Bot, want: (l: Level, dept: string, tier: number) => boolean, o: { day?: boolean; wear?: string | null; tools?: Record<string, number>; way?: string } = {}): Promise<{ d: Dev; l: Level; city: string; node: string } | null> {
  for (let i = 0; i < TOWNS.length; i += 1) {
    const city = TOWNS[(i * 7 + 3) % TOWNS.length]!.city;
    await x.goTo(city);
    const v = await x.see();
    const p = v.places.find((q) => want(buildLevel(q.id, q.dept, q.tier, q.plan?.sec ?? 0), q.dept, q.tier) || false);
    if (!p) continue;
    await x.dev({ node: p.id, tips: ["badge"], vig: 0, day: o.day ?? false, wear: o.wear ?? null, tools: { grimaldelli: 3, corda: 1, ...o.tools }, credits: 60_000, heat: 0 });
    const r = await x.st("enter", { node: p.id, way: o.way ?? (o.day ? "main" : "service") });
    if (!r.ok) throw new Error(`non si entra: ${r.error}`);
    const d = await x.dev();
    if (!want(lv(d), p.dept, p.tier)) { await x.st("quit"); await x.st("close"); continue; }
    return { d, l: lv(d), city, node: p.id };
  }
  return null;
}
const leave = async (x: Bot) => { const v = await x.see(); if (v.run && !v.run.end) await x.st("quit"); await x.st("close"); };
const row = (v: SiteView, k: ActRow["k"], ref?: number) => v.run!.acts.find((q) => q.k === k && (ref === undefined || q.ref === ref));

const parts: Record<string, (x: Bot) => Promise<void>> = {
  /** Fuori: le sedi della città, i sopralluoghi, l'armadio. */
  async fuori(x) {
    await x.goTo("Roma");
    let v = await x.see();
    check("in città ci sono sedi vere, con tre ingressi", v.places.length > 0 && !v.aboard && v.places.every((p) => p.ways.length === 3 && p.scouts.length === 3 && p.hall && p.trophy) && !v.run);
    await x.dev({ day: false });
    const p = (await x.see()).places[0]!;
    const shut = await x.st("enter", { node: p.id, way: "main" });
    check("di notte l'ingresso è chiuso a chi non ha niente", !shut.ok && Boolean(p.ways.find((w) => w.id === "roof")!.why));
    let r = await x.st("scout", { node: p.id, how: "strada" });
    check("un sopralluogo dice qualcosa", r.ok && r.site.places.find((q) => q.id === p.id)!.tips.length === 1 && r.says.length > 20);
    check("una volta al giorno", !(await x.st("scout", { node: p.id, how: "strada" })).ok);
    check("chi ci lavora parla solo con chi conosce", !(await x.st("scout", { node: v.places.at(-1)!.id, how: "chi" })).ok);
    await x.dev({ credits: 0 });
    check("senza soldi non si compra", !(await x.st("buy", { id: "corda" })).ok);
    await x.dev({ credits: 90_000 });
    let spent = 0;
    for (const t of TOOL_IDS) for (let i = 0; i < TOOLS[t].max; i += 1) spent += Number((await x.st("buy", { id: t })).ok);
    for (const d of DRESS_IDS) spent += Number((await x.st("buy", { id: d })).ok);
    check(`l'armadio si riempie (${spent}), e poi basta`, spent === TOOL_IDS.reduce((n, t) => n + TOOLS[t].max, 0) + DRESS_IDS.length && !(await x.st("buy", { id: "corda" })).ok && !(await x.st("buy", { id: "giacca" })).ok);
    r = await x.st("wear", { id: null });
    check("ci si cambia", r.ok && r.site.bag.wear === null && (await x.st("wear", { id: "camice" })).site.bag.wear === "camice" && !(await x.st("wear", { id: "corona" })).ok);
    const junk = await Promise.all([{ cmd: "boh" }, { cmd: "enter", node: "x", way: "main" }, { cmd: "enter", node: p.id, way: "finestra" }, { cmd: "buy", id: "constructor" }, { cmd: "scout", node: p.id, how: "constructor" }, { cmd: "job", id: "x" }, { cmd: "fate", id: "x", what: "vendi" }, { cmd: "judge", what: "constructor" }, { cmd: "report", ans: null }, { cmd: "move", c: 5 }, { cmd: "grab", opt: "scappa" }, { cmd: "close" }, { cmd: "drop" }].map((q) => x.act("site", q)));
    check("i comandi a caso non fanno danni", junk.every((q) => !q.ok), junk.map((q, i) => (q.ok ? i : "")).join(" "));
    // il treno parte: niente sedi a bordo
    const desk = (await x.act("travel", { cmd: "view" })).data as { board: { id: string; kind: string; stops: { city: string }[] }[] };
    const tr = desk.board.find((d) => d.kind === "treno") ?? desk.board[0]!;
    await x.st("enter", { node: p.id, way: "main" });
    const gone = await x.act("travel", { cmd: "go", dep: tr.id, to: tr.stops[0]!.city, cls: "seconda" });
    await x.st("quit"); await x.st("close");
    const left = gone.ok ? gone : await x.act("travel", { cmd: "go", dep: tr.id, to: tr.stops[0]!.city, cls: "seconda" });
    v = await x.see();
    check("in viaggio i palazzi si vedono solo passare", left.ok && v.aboard && !v.places.length && !v.run && !(await x.st("enter", { node: p.id, way: "main" })).ok, left.error ?? "");
  },

  /** Dentro, di notte: camminare, aspettare, le porte, i codici, la cassaforte. */
  async porte(x) {
    let g = (await inside(x, (l) => hasPad(l) && l.objs.some((o) => o.k === "cassaforte") && ["chiave", "badge"].every((k) => l.doors.some((d) => d.k === "porta" && d.lock === k))))!;
    check("si entra dalla porta di servizio", Boolean(g) && await x.soon((m) => m.site?.run === true));
    check("dentro non si fa altro", !(await x.st("buy", { id: "corda" })).ok && !(await x.st("enter", { node: g.node, way: "main" })).ok && !(await x.st("close")).ok);
    let d = await x.calm({ badge: false, keys: false, codeKnown: false });
    const l = lv(d);
    // una passeggiata
    const from = d.me.run!;
    const free = [...l.cells.keys()].filter((c) => !l.solid[c] && !isDoor(l.cells[c]!) && l.cells[c] === l.cells[from.y * GW + from.x]);
    const to = free.find((c) => Math.abs(xOf(c) - from.x) + Math.abs(yOf(c) - from.y) >= 2)!;
    let r = await x.st("move", { c: to });
    check("si cammina un quadretto alla volta", r.ok && r.frames.length > 0 && r.site.run!.t === from.t + r.frames.length);
    const t0 = r.site.run!.t;
    r = await x.st("wait", { n: 9999 });
    check("si aspetta al massimo dodici scatti", r.ok && r.site.run!.t - t0 <= 12 && r.site.run!.t > t0);
    const odd = await Promise.all([{ c: -1 }, { c: 1e9 }, { c: "x" }, { c: 1.5 }, { c: null }].map((q) => x.act("site", { cmd: "move", ...q })));
    check("fuori dal foglio non si va", odd.slice(0, 4).every((q) => !q.ok));
    // le serrature
    const lock = l.doors.find((q) => q.k === "porta" && q.lock === "chiave")!;
    await x.stand(doorSpots(l, lock.c));
    let v = await x.see();
    check("davanti a una porta chiusa si può scassinare, ascoltare, sfondare", ["scassina", "ascolta", "spalla"].every((id) => row(v, "door", lock.c)?.opts.some((o) => o.id === id)));
    check("chi ascolta sente qualcosa", (await x.st("act", { k: "door", ref: lock.c, opt: "ascolta" })).says.length > 5);
    await x.stand(doorSpots(l, lock.c));
    r = await x.st("act", { k: "door", ref: lock.c, opt: "scassina" });
    check("la serratura cede", r.ok && r.site.run!.doors.find((q) => q.c === lock.c)!.free === true, r.says);
    const reader = l.doors.find((q) => q.k === "porta" && q.lock === "badge")!;
    await x.stand(doorSpots(l, reader.c));
    r = await x.st("act", { k: "door", ref: reader.c, opt: "spalla" });
    check("una spallata apre, e si sente", r.ok && r.site.run!.doors.find((q) => q.c === reader.c)!.free === true && r.site.run!.alert > 0);
    // il tastierino
    const key = l.doors.find((q) => q.k === "porta" && q.lock === "codice")!;
    d = await x.stand(doorSpots(l, key.c));
    const code = d.me.run!.code;
    v = await x.see();
    check("il tastierino mostra i tasti consumati", row(v, "door", key.c)?.pad?.kind === "tastiera" && [...new Set(code)].every((c) => row(v, "door", key.c)!.pad!.hint.includes(c)));
    const wrong = [...code].map((c) => String((Number(c) + 1) % 10)).join("");
    check("quattro cifre, non di più e non di meno", !(await x.st("pad", { k: "door", ref: key.c, v: "12" })).ok && !(await x.st("pad", { k: "door", ref: key.c, v: "abcd" })).ok);
    for (let i = 0; i < 4; i += 1) { await x.stand(doorSpots(l, key.c)); r = await x.st("pad", { k: "door", ref: key.c, v: wrong }); }
    check("al quarto errore suona", r.ok && r.bad && r.site.run!.alert > 0 && row(r.site, "door", key.c)!.pad!.tries.length === 4);
    await x.stand(doorSpots(l, key.c));
    r = await x.st("pad", { k: "door", ref: key.c, v: code });
    check("il codice giusto apre", r.ok && !r.bad && r.site.run!.doors.find((q) => q.c === key.c)!.free === true);
    // la cassaforte
    const safe = l.objs.find((o) => o.k === "cassaforte")!;
    d = await x.stand(beside(l, safe));
    const n = d.me.run!.safe;
    r = await x.st("pad", { k: "obj", ref: safe.i, v: n === "000" ? "111" : "000" });
    check("le ghiere dicono se salire o scendere", r.ok && /^[●▲▼]{3}$/.test(row(r.site, "obj", safe.i)!.pad!.tries[0]!.r));
    await x.stand(beside(l, safe));
    r = await x.st("pad", { k: "obj", ref: safe.i, v: n });
    check("la cassaforte si apre con i numeri giusti", r.ok && r.site.run!.loot.some((q) => q.k === "contanti"));
    // si esce, con i conti in ordine
    const before = x.state().me.credits;
    await x.stand([l.entry.main]);
    r = await x.st("act", { k: "exit", ref: 0, opt: "esci" });
    check("si esce, e il bottino vale", r.ok && r.site.run!.end?.how === "fuori" && r.site.run!.end!.gains.length > 0 && await x.soon((m) => m.credits > before));
    await x.soon((m) => m.counters["st:out"] === 1);
    const c = x.state().me.counters;
    check("i conti dei traguardi", (c["st:run"] ?? 0) >= 1 && c["st:out"] === 1 && c["st:safe"] === 1 && (c["st:lock"] ?? 0) >= 2 && c["st:code"] === 1 && (c["st:steps"] ?? 0) > 0, JSON.stringify(Object.fromEntries(Object.entries(c).filter(([k]) => k.startsWith("st:")))));
    check("il registro ha la sua riga, con la strada fatta", r.site.book.log[0]!.how === "fuori" && r.site.book.log[0]!.path.length > 1 && r.site.book.out === 1 && r.site.book.safes === 1);
    check("si torna in strada", (await x.st("close")).ok && !(await x.see()).run);
    const known = Boolean((await x.see()).places.find((p) => p.id === g.node)?.plan);
    // sotto certi palazzi c'è altro: la sala macchine la vede chi è già passato di sopra
    const deep: string[] = [];
    for (const t of TOWNS.slice(0, 40)) { await x.goTo(t.city); const w = await x.see(); if (w.places.some((p) => p.dept === "macchine")) { deep.push(t.city); break; } if (deep.length) break; }
    check("quello che sta sotto non si vede subito", !deep.length);
    await x.goTo("Vienna");
    await x.dev({ me: { book: { ...(await x.dev()).me.book, places: { "g-corp-1": { n: 1, best: 40, caught: 0, stars: 3 } } } } });
    const low = (await x.see()).places.find((p) => p.dept === "macchine");
    check("dopo un'uscita da sopra, sì: è sempre notte, e non ha tetto", Boolean(low) && !low!.day && Boolean(low!.ways.find((w) => w.id === "roof")!.why) && low!.org.length > 4);
    await x.goTo(g.city);
    check("chi è uscito conosce la pianta", known);
    // la botola
    g = (await inside(x, () => true, { way: "roof" }))!;
    check("dal tetto ci si cala dalla botola", (await x.dev()).me.run!.path[0] === g.l.entry.roof && await x.soon((m) => m.counters["st:roof"] === 1));
    await leave(x);
  },

  /** Ogni arredo che si può usare, almeno una volta. */
  async arredi(x) {
    const all = [...new Set(Object.values(OBJ).map((o) => o.use).filter(Boolean))] as string[];
    const OPT: Record<string, string[]> = { rete: ["ponte"], carte: ["foto"], trofeo: ["teca"], monitor: ["occhi", "loop", "nastro"], divise: ["divisa"], luce: ["corrente"], telefono: ["finta"], allarme: ["incendio"], caffe: ["caffe", "camomilla"], grata: ["grata:"], nascondi: ["nascondi"], schermo: ["posta"], cestino: ["fruga"], chiavi: ["chiavi"] };
    const todo = new Set(Object.values(OPT).flat());
    check("ogni uso ha la sua azione", all.filter((u) => u !== "cassa").every((u) => OPT[u]), all.join(" "));
    const bad: string[] = [];
    for (let i = 0; i < 14 && todo.size; i += 1) {
      const g = await inside(x, (l, dept, tier) => l.cams.length > 0 && l.objs.some((o) => (OPT[useOf(o.k) ?? ""] ?? []).some((q) => todo.has(q))) && Boolean(dept) && tier > 0, { tools: { termos: 2, macchina: 1, spray: 3, moneta: 5, disturbatore: 2 } });
      if (!g) break;
      for (const o of g.l.objs) for (const id of OPT[useOf(o.k) ?? ""] ?? []) {
        if (!todo.has(id)) continue;
        await x.stand(beside(g.l, o), { loot: [], power: 0, camOff: id === "loop" ? 0 : 9999, used: [], dress: null });
        const v = await x.see();
        const w = row(v, "obj", o.i)?.opts.find((q) => q.id.startsWith(id));
        if (!w || w.why) { bad.push(`${o.k}/${id}: ${w?.why ?? "non c'è"}`); continue; }
        await x.dev({ luck: 0.99 });
        const r = await x.st("act", { k: "obj", ref: o.i, opt: w.id });
        const s = r.site?.run;
        const fine = r.ok && r.says.length > 5 && (id === "ponte" ? s!.loot[0]?.k === "impianto" : id === "foto" ? s!.loot[0]?.k === "carte" : id === "teca" ? s!.loot[0]?.k === "trofeo" : id === "occhi" ? s!.eyes : id === "divisa" ? s!.dress !== null : id === "chiavi" ? s!.keys : id === "nascondi" ? s!.hide : id === "incendio" ? s!.alarm !== null : true);
        if (fine) todo.delete(id); else bad.push(`${o.k}/${id}: ${r.error ?? r.says}`);
      }
      if (i === 0) {
        // le tasche, le monete, la bomboletta
        await x.calm({ loot: Array.from({ length: CARRY }, () => ({ k: "carte", label: "Carte", val: 1 })), used: [] });
        const file = g.l.objs.find((o) => useOf(o.k) === "carte");
        if (file) { await x.stand(beside(g.l, file)); check("tre cose in tasca, non quattro", !(await x.st("act", { k: "obj", ref: file.i, opt: "foto" })).ok); }
        const d = await x.calm();
        const here = d.me.run!.y * GW + d.me.run!.x;
        const near = [here - 1, here + 1, here - GW, here + GW].find((c) => !g.l.solid[c] && !isDoor(g.l.cells[c]!))!;
        const coin = await x.st("tool", { id: "moneta", c: near });
        check("una moneta rotola", coin.ok && coin.site.run!.tools.moneta === 4 && !(await x.st("tool", { id: "moneta", c: 99999 })).ok);
        await x.calm({ camOff: 0 });
        check("il disturbatore acceca, una volta alla volta", (await x.st("tool", { id: "disturbatore" })).ok && !(await x.st("tool", { id: "disturbatore" })).ok && !(await x.st("tool", { id: "constructor" })).ok);
        const cam = g.l.cams[0]!;
        const spot = [...g.l.cells.keys()].filter((c) => !g.l.solid[c] && !isDoor(g.l.cells[c]!) && Math.hypot(xOf(c) - cam.x, yOf(c) - cam.y) <= 2.2);
        for (const c of spot) { await x.stand([c]); const q = row(await x.see(), "cam", 0); if (!q) continue; const s = await x.st("act", { k: "cam", ref: 0, opt: "spray" }); check("la bomboletta copre la telecamera", s.ok && s.site.run!.cams[0]!.off); break; }
        await x.calm({ t: MAX_T - 1 });
        const end = await x.st("wait", { n: 3 });
        check("al mattino ti trova chi apre", end.site.run!.end?.how === "preso");
      }
      await leave(x);
    }
    check("ogni arredo si può usare", !todo.size, [...todo, "·", ...bad.slice(0, 6)].join(" "));
  },

  /** Farsi vedere: le guardie, le scuse, la fuga, il prezzo. */
  async presi(x) {
    const grabbed = async () => { const d = await x.dev(); const i = Math.max(0, d.me.run!.foes.findIndex((f) => f.k === "guardia")); await x.dev({ run: { caught: i, flags: [], breath: BREATH } }); return i; };
    let g = (await inside(x, () => true))!;
    let i = await grabbed();
    let v = await x.see();
    check("quando ti prendono puoi solo rispondere", Boolean(v.run!.caught) && !(await x.st("move", { c: 30 })).ok && ["scappa", "mancia", "scusa", "arrenditi"].every((o) => v.run!.caught!.opts.some((q) => q.id === o)));
    await x.dev({ luck: 0.99 });
    let r = await x.st("grab", { opt: "scappa" });
    check("chi corre bene scappa, e lo inseguono", r.ok && !r.site.run!.caught && !r.site.run!.end && (await x.dev()).me.run!.foes[i]!.st === "insegue");
    i = await grabbed();
    await x.dev({ luck: 0.99, credits: 5000 });
    r = await x.st("grab", { opt: "mancia" });
    check("una mancia chiude un occhio, e costa", r.ok && !r.site.run!.caught && await x.soon((m) => m.credits < 5000));
    await grabbed();
    await x.dev({ luck: 0 });
    r = await x.st("grab", { opt: "scusa" });
    check("una scusa con un buco non passa", r.ok && r.bad && Boolean(r.site.run!.caught) && Boolean(r.site.run!.caught!.opts.find((o) => o.id === "scusa")!.why));
    await x.dev({ heat: 0, credits: 4321 });
    await x.soon((m) => m.credits === 4321 && m.heat < 1);
    r = await x.st("grab", { opt: "arrenditi" });
    check("arrendersi costa calore e una multa", r.ok && r.site.run!.end?.how === "preso" && r.site.book.caught === 1 && await x.soon((m) => m.heat > 1 && m.credits < 4321));
    await x.st("close");
    check("il palazzo si ricorda di te", ((await x.dev({ node: g.node })).vig ?? 0) > 0);
    // di giorno
    g = (await inside(x, () => true, { day: true, wear: "giacca" }))!;
    v = await x.see();
    check("di giorno c'è gente", v.run!.day && (await x.dev()).me.run!.foes.some((f) => f.k === "gente"));
    const d = await x.calm();
    const f = d.me.run!.foes.findIndex((q) => q.k === "gente");
    const foe = d.me.run!.foes[f]!;
    const spot = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => (foe.y + a!) * GW + foe.x + b!).find((c) => !g.l.solid[c] && !isDoor(g.l.cells[c]!));
    if (spot !== undefined) {
      await x.dev({ run: { x: xOf(spot), y: yOf(spot), foes: d.me.run!.foes.map((q, k) => ({ ...q, off: k === f ? 0 : 9999, sus: 0 })) } });
      v = await x.see();
      const talk = row(v, "foe", f);
      check("con chi si incontra si parla, e il rischio si vede", Boolean(talk?.opts.length) && talk!.opts.some((o) => o.risk > 0));
      const o = talk!.opts.find((q) => q.risk > 0)!;
      await x.dev({ luck: 0 });
      r = await x.st("act", { k: "foe", ref: f, opt: o.id });
      check("la battuta sbagliata insospettisce", r.ok && (r.bad || r.stop !== null));
    }
    await x.calm();
    r = await x.st("quit");
    check("a mani vuote ti accompagnano alla porta", ["scortato", "preso"].includes(r.site.run!.end!.how));
    await x.st("close");
  },

  /** I trofei: tenere, vendere, restituire. */
  async trofei(x) {
    const at = Date.now();
    const piece = (id: string, dept: string, label: string) => ({ id, dept, label, tell: "Una storia.", org: "Prova", city: "Roma", at, val: 700, node: "g-corp-1" });
    await x.goTo("Roma");
    await x.dev({ credits: 1000, loose: [piece("a", "hotel", "Chiave"), piece("b", "hotel", "Chiave bis"), piece("c", "pegni", "Orologio"), piece("d", "torre", "Cuffie")] });
    let v = await x.see();
    check("in borsa aspettano una decisione", v.loose.length === 4 && await x.soon((m) => m.site?.loose === 4 && m.credits === 1000));
    let r = await x.st("fate", { id: "a", what: "tieni" });
    check("si tiene", r.ok && r.site.shelf.length === 1 && r.site.loose.length === 3);
    r = await x.st("fate", { id: "b", what: "tieni" });
    check("un solo trofeo per mestiere", r.site.shelf.length === 1 && r.site.shelf[0]!.label === "Chiave bis" && await x.soon((m) => m.counters["st:kinds"] === 1));
    r = await x.st("fate", { id: "c", what: "vendi" });
    check("si vende", r.gains.length === 1 && await x.soon((m) => m.credits === 1700));
    const eth = x.state().me.ethics;
    r = await x.st("fate", { id: "d", what: "restituisci" });
    check("si restituisce, e fa bene", await x.soon((m) => m.ethics === eth + 5) && r.site.loose.length === 0 && !(await x.st("fate", { id: "d", what: "vendi" })).ok);
    // un colpo vero, dalla teca alla mensola
    const g = (await inside(x, (l, _d, tier) => tier <= 2 && l.objs.some((o) => o.k === "teca")))!;
    const teca = g.l.objs.find((o) => o.k === "teca")!;
    await x.stand(beside(g.l, teca));
    r = await x.st("act", { k: "obj", ref: teca.i, opt: "teca" });
    await x.stand([g.l.entry.service]);
    r = await x.st("act", { k: "exit", ref: 1, opt: "esci" });
    check("il pezzo forte arriva in borsa", r.site.loose.length === 1 && r.site.run!.end!.stars >= 2 && r.site.book.log[0]!.loot.length === 1);
    await x.st("close");
    v = await x.see();
    check("la teca resta vuota per un po'", v.places.find((p) => p.id === g.node)!.got === true);
  },

  /** Chi cerca qualcuno: una commissione, un collaudo con il rapporto, un incarico che scade. */
  async incarichi(x) {
    let v = await x.see();
    const find = async (kind: string) => { for (const t of TOWNS) { await x.goTo(t.city); v = await x.see(); const j = v.jobs.find((q) => q.kind === kind && !q.why); if (j) return j; } throw new Error(`nessun incarico: ${kind}`); };
    let j = await find("commissione");
    check("una commissione ha un volto, una storia e una paga", Boolean(j.who) && j.text.length > 10 && j.what.length > 3 && j.pay > 0);
    let r = await x.st("job", { id: j.id });
    check("si accetta, uno alla volta", r.ok && r.site.job?.id === j.id && await x.soon((m) => Boolean(m.site?.job)) && !(await x.st("job", { id: r.site.jobs.find((q) => q.kind !== "ronda")?.id ?? "x" })).ok);
    await x.dev({ node: j.node, tips: ["badge"], day: false, tools: { grimaldelli: 3 } });
    await x.st("enter", { node: j.node, way: "service" });
    let d = await x.dev();
    let l = lv(d);
    const quest = l.objs.find((o) => o.i === d.me.run!.quest!.o)!;
    const other = l.objs.find((o) => ["schedario", "scrivania"].includes(o.k) && o.i !== quest.i);
    if (other) { await x.stand(beside(l, other)); r = await x.st("act", { k: "obj", ref: other.i, opt: "cerca" }); check("nel posto sbagliato non c'è", r.ok && !r.site.run!.loot.length); }
    await x.stand(beside(l, quest), quest.k === "cassaforte" ? { used: [quest.i] } : {});
    r = await x.st("act", { k: "obj", ref: quest.i, opt: "cerca" });
    check("nel posto giusto sì", r.ok && r.site.run!.loot[0]?.k === "commissione", r.error ?? r.says);
    await x.stand([l.entry.service]);
    const cr = x.state().me.credits;
    r = await x.st("act", { k: "exit", ref: 1, opt: "esci" });
    check("chi l'ha chiesto paga", !r.site.job && await x.soon((m) => m.credits >= cr + j.pay && m.counters["st:ask"] === 1));
    await x.st("close");
    // il collaudo
    j = await find("collaudo");
    await x.st("job", { id: j.id });
    await x.dev({ node: j.node, tips: ["badge"], day: false });
    r = await x.st("enter", { node: j.node, way: "service" });
    check("un collaudo comincia dalla porta", r.ok && r.site.run!.mode === "collaudo", r.error);
    d = await x.dev();
    l = lv(d);
    const flaws = d.me.run!.flaws;
    let noted = 0;
    for (const f of flaws) { const o = l.objs.find((q) => q.i === f.o)!; await x.stand(beside(l, o)); r = await x.st("act", { k: "obj", ref: o.i, opt: "difetto" }); noted += Number(r.ok); }
    check(`i difetti si annotano tutti (${noted})`, noted === flaws.length && noted >= 2 && r.site.run!.flaws.length === noted);
    const file = l.objs.find((o) => o.k === "schedario");
    if (file) { await x.stand(beside(l, file)); check("col permesso si guarda, non si tocca", !(await x.st("act", { k: "obj", ref: file.i, opt: "foto" })).ok); }
    await x.stand([l.entry.service]);
    r = await x.st("act", { k: "exit", ref: 1, opt: "esci" });
    check("si esce con il taccuino pieno, tre stelle", r.site.run!.end?.stars === 3 && r.site.report?.qs.length === noted);
    await x.st("close");
    check("prima si scrive il rapporto", !(await x.st("enter", { node: j.node, way: "service" })).ok && !(await x.st("report", { ans: {} })).ok);
    d = await x.dev();
    const rep = d.me.rep;
    r = await x.st("report", { ans: d.right });
    check("i rimedi giusti pagano, e fanno fama", r.ok && r.gains.length >= 3 && (await x.dev()).me.rep > rep && !r.site.report && Object.keys(d.right!).every((k) => flawById.has(k)));
    // preso durante un collaudo: si mostra la lettera
    j = await find("collaudo");
    await x.st("job", { id: j.id });
    await x.dev({ node: j.node, tips: ["badge"], day: false, heat: 0 });
    await x.st("enter", { node: j.node, way: "service" });
    await x.dev({ run: { caught: 0 } });
    r = await x.st("grab", { opt: "permesso" });
    check("con la lettera non ti succede niente", r.ok && r.site.run!.end?.how === "fermato" && await x.soon((m) => m.heat < 1));
    await x.st("close");
    check("senza difetti il permesso vale ancora", Boolean((await x.see()).job));
    await x.dev({ late: true });
    await x.st("wear", { id: null });
    check("un incarico scade", !(await x.see()).job);
    j = await find("commissione");
    await x.st("job", { id: j.id });
    check("si può rinunciare", (await x.st("drop")).ok && !(await x.see()).job);
  },

  /** Una notte dall'altra parte: si gira, si manda, si prende chi entra. */
  async ronda(x) {
    let v = await x.see();
    const find = async () => { for (const t of TOWNS.slice(20)) { await x.goTo(t.city); v = await x.see(); const j = v.jobs.find((q) => q.kind === "ronda"); if (j) { await x.dev({ me: { tips: {} } }); return j; } } throw new Error("nessuna notte di guardia"); };
    let j = await find();
    let r = await x.st("job", { id: j.id });
    check("si comincia subito, in divisa", r.ok && r.site.run!.mode === "ronda" && r.site.run!.dress === "guardia" && r.site.run!.max === RONDA_T);
    let d = await x.dev();
    const l = lv(d);
    check("con te c'è qualcuno, e forse anche qualcun altro", d.me.run!.foes.some((f) => f.k === "collega") && d.me.run!.foes.some((f) => f.k === "ladro") && !(await x.st("tool", { id: "moneta", c: 40 })).ok);
    const there = l.routes.flat().map((c) => c).find((c) => c !== d.me.run!.y * GW + d.me.run!.x)!;
    r = await x.st("send", { c: there });
    check("il collega va dove lo mandi", r.ok && /Vado/.test(r.says) && !(await x.st("send", { c: -4 })).ok);
    d = await x.dev();
    await x.dev({ run: { foes: d.me.run!.foes.map((f) => (f.k === "ladro" ? { ...f, st: "preso" } : f)) } });
    const cr = x.state().me.credits;
    r = await x.st("wait", { n: 1 });
    check("chi è entrato è preso: turno pagato", r.site.run!.end?.how === "fuori" && Boolean(r.site.judge) && await x.soon((m) => m.credits > cr));
    await x.st("close");
    v = await x.see();
    check("prima si decide che cosa farne", Boolean(v.judge?.who) && !(await x.st("enter", { node: v.places[0]!.id, way: "main" })).ok);
    const eth = x.state().me.ethics;
    r = await x.st("judge", { what: "lascia" });
    check("lasciare andare è una scelta", r.ok && !r.site.judge && await x.soon((m) => m.ethics === eth + 3 && m.counters["st:free"] === 1));
    j = await find();
    r = await x.st("job", { id: j.id });
    d = await x.dev();
    await x.dev({ run: { t: RONDA_T - 1, foes: d.me.run!.foes.map((f) => (f.k === "ladro" ? { ...f, off: 9999, st: "fuori" } : f)) } });
    r = await x.st("wait", { n: 2 });
    check("oppure si arriva all'alba", r.site.run!.end?.how === "alba" && r.site.book.watches === 2, String(r.site.run!.end?.how));
    await x.st("close");
  },
};
const only = process.argv[3];
await Promise.all(Object.entries(parts).filter(([n]) => !only || n === only).map(async ([name, play], i) => {
  const t0 = Date.now();
  const x = await bot(name.slice(0, 1).toUpperCase() + name.slice(1), i % 2 ? "red" : "blue");
  await x.dev({ reset: true, credits: 60_000, heat: 0 });
  await x.goTo("Roma");
  try { await play(x); } catch (e) { check(`${name}: ${(e as Error).message}`, false, String((e as Error).stack).split("\n")[1]); }
  console.log(`     ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
}));
console.log(fails.length ? `\nSUL POSTO: ${fails.length} FALLITE\n${fails.join("\n")}` : "\nSUL POSTO OK");
process.exit(fails.length ? 1 : 0);
