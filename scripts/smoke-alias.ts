// Doppia vita: le regole (mestieri, trucchi, vestiti, documenti), le parole e il loro inglese, i racconti di «Due facce»; poi vite vere:
// nascere, uscire, rispondere, sbagliare, farsi riconoscere, i fili rossi, le abitudini, i documenti, il nome che brucia, gli inviti, e
// quello che non deve mai uscire dal server mentre sei fuori. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { ALIKE, DOCS, HABIT_IDS, INVITES, JOBS, JOB_IDS, NEW_COST, OPTS, OUTFITS, OUTFIT_IDS, PLACES, PLACE_IDS, SLOTS, START_FACTS, STEPS, TOPICS, TOPIC_IDS, TRICKS, TRICK_IDS, VOLTI, VOLTO_IDS, alike, borderMul, coverMul, doubtWord, faceOf, soften, solidWord, starsFor, voiceGain, type AliasReply, type AliasView2 } from "../shared/alias.ts";
import { MASK_IDS } from "../shared/calls.ts";
import { TEMPERS } from "../shared/crowd.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";
import { doubleCase } from "../server/alias.ts";
import * as TXT from "../server/alias-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = AliasReply & { ok: boolean; error?: string };
type Dev = { m: { list: { id: string; facts: Record<string, number>; mem: Record<string, { f: Record<string, number> }>; risks: { id: string; kind: string }[] }[]; scene: { beat: { kind: string; right: string | null; pid: string } } | null }; pair: [number, number]; view: AliasView2 };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const names = new Set([...TOWNS.map((t) => t.city), ...RESIDENTS.flatMap((r) => [r.name, r.handle]), ...TXT.FIRST, ...TXT.LAST]);
/** Parole che in una frase inglese non ci stanno mai: una traduzione a metà si riconosce così. */
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !names.has(s) && (i18n.t(s) === s || /[«»]/.test(i18n.t(s)) || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify;

// ---- le regole
{
  check("dodici mestieri, ognuno con le sue sedi e le sue voci", JOB_IDS.length === 12 && JOB_IDS.every((k) => JOBS[k].kinds.length > 0 && JOBS[k].masks.length === new Set(JOBS[k].masks).size && JOBS[k].masks.every((m) => MASK_IDS.includes(m))));
  check("ogni mestiere ha un vestito che gli sta bene", JOB_IDS.every((k) => OUTFIT_IDS.some((o) => OUTFITS[o].jobs.includes(k))), JOB_IDS.filter((k) => !OUTFIT_IDS.some((o) => OUTFITS[o].jobs.includes(k))).join());
  check("si comincia gratis: la propria faccia, i propri vestiti", TRICKS.nudo.cost === 0 && OUTFITS.solito.cost === 0 && TRICK_IDS.slice(1).every((k) => TRICKS[k].cost > 0) && OUTFIT_IDS.slice(1).every((k) => OUTFITS[k].cost > 0));
  check("novantasei facce, tutte con un nome diverso", new Set(VOLTO_IDS.flatMap((_, i) => TRICK_IDS.map((t) => faceOf(i, t).id))).size === VOLTI * TRICK_IDS.length);
  const g = { volto: 1, trick: "nudo", outfit: "solito" } as const;
  check("due identità si somigliano finché non si cambia il trucco", alike(g, g) === 1 && alike(g, { ...g, outfit: "trench" }) >= ALIKE && alike(g, { ...g, trick: "baffi" }) < ALIKE);
  const up = [0, 25, 50, 75, 100];
  check("più è solida, più serve", up.slice(1).every((n, i) => coverMul(n, 1) <= coverMul(up[i]!, 1) && borderMul(n, 1) <= borderMul(up[i]!, 1) && voiceGain(n).bel >= voiceGain(up[i]!).bel && soften(30, n, 1) <= soften(30, up[i]!, 1)) && coverMul(0, 0) < 1 && borderMul(100, 3) > 0 && soften(30, 100, 3) > 0);
  check("stelle e parole in ordine", starsFor(3, 3) === 3 && starsFor(2, 3) === 2 && starsFor(2, 4) === 1 && starsFor(0, 3) === 0 && new Set(up.map(solidWord)).size === 5 && new Set([0, 10, 30, 60, 90].map(doubtWord)).size === 5);
  check("documenti sempre più cari", DOCS.length === 4 && DOCS.slice(1).every((d, i) => d.cost > DOCS[i]!.cost));
}
// ---- le parole
{
  const all = new Set<string>();
  const CODE = new Set(["id", "color", "need", "place", "kinds", "masks", "jobs", "gift", "cost", "sex"]);
  const HOWS = new Set(["ascolta", "scherza", "sodo", "complimento", "racconta"]);
  const every = (o: unknown) => { if (typeof o === "string") { if (!HOWS.has(o)) all.add(o); } else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object" && !(o instanceof Map)) for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { FIRST, LAST, ...rest } = TXT;
  for (const x of [...Object.values(rest), JOBS, TRICKS, OUTFITS, DOCS, PLACES, TOPICS, [0, 20, 40, 70, 90].map(solidWord), [0, 10, 30, 60, 90].map(doubtWord)]) every(x);
  for (const t of TOPIC_IDS) for (const o of TXT.FACTS[t].opts) all.add(`«${o[1]}»`);
  for (const t of TOPIC_IDS) for (const q of TXT.FACTS[t].ask) all.add(`«${q}»`);
  for (const j of JOB_IDS) for (const q of TXT.QUIZ[j]) all.add(`«${q.q}»`);
  const no = lost([...all].map((s) => s.replaceAll("{w}", "Ada Neri").replaceAll("{a}", "Ada Neri").replaceAll("{b}", "Ivo Conti").replaceAll("{n}", "Kim Haas").replaceAll("{m}", "Noa Winter")));
  check(`${all.size} frasi della doppia vita, tutte con il loro inglese`, all.size > 800 && !no.length, `${no.length}: ${no.slice(0, 12).join(" | ")}`);
  check("dodici storie, cinque versioni ognuna", TOPIC_IDS.length === 12 && TOPIC_IDS.every((t) => TXT.FACTS[t].opts.length === OPTS && new Set(TXT.FACTS[t].opts.map((o) => o[1])).size === OPTS && TXT.FACTS[t].ask.length >= 3));
  check("quattro domande per mestiere, tre risposte ognuna", JOB_IDS.every((k) => TXT.QUIZ[k].length >= 4 && TXT.QUIZ[k].every((q) => new Set(q.a).size === 3)));
  check("in ogni posto c'è un gesto per ogni carattere", PLACE_IDS.every((p) => TXT.GESTI[p].length >= 2) && TEMPERS.every((t) => t.best.length > 0 && t.bad));
  check("ventiquattro inviti, almeno uno per mestiere", TXT.EVENTS.length === 24 && JOB_IDS.every((k) => TXT.EVENTS.some((e) => e.need === k)) && TXT.EVENTS.filter((e) => !e.need).length >= INVITES);
  check("dodici abitudini", HABIT_IDS.length === 12 && HABIT_IDS.every((h) => TXT.HABITS[h].done.length >= 2));
}
// ---- due facce
{
  const l = Array.from({ length: 900 }, (_, i) => ({ size: 5 + (i % 3), c: doubleCase(i * 7919 + 5, 5 + (i % 3)) }));
  const topicOf = new Map(TOPIC_IDS.flatMap((t) => TXT.FACTS[t].opts.map((o) => [o[2], t] as const)));
  check("una coppia sola non può stare insieme", l.every(({ size, c }) => { const t = c.says.map((s) => topicOf.get(s)!); return c.says.length === size && new Set(t).size === size - 1 && t[c.pair[0]] === t[c.pair[1]] && c.says[c.pair[0]] !== c.says[c.pair[1]]; }));
  check("raccontano persone diverse, e chi ha due vite non è fra loro", l.every(({ size, c }) => new Set(c.who).size === size + 1));
  check("lo stesso giorno è la stessa storia", J(l[3]!.c) === J(doubleCase(3 * 7919 + 5, 5)));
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
  const on = async (cmd: string, p: Record<string, unknown> = {}) => {
    const r = await act("alias", { cmd, ...p });
    const x = { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans;
    const v = x.view;
    for (const s of [x.says, ...(x.gains ?? []), x.error ?? "", ...(v?.scene?.log ?? []).map((l) => l.text), ...(v?.scene?.beat.opts ?? []).map((o) => o.text), v?.scene?.beat.text ?? "", v?.end?.text ?? "", ...(v?.end?.gains ?? []), ...(v?.end?.bad ?? []), ...(v?.book.log ?? []).map((l) => l.text), ...(v?.double.says ?? []).map((s2) => s2.text), ...(v?.list ?? []).flatMap((x2) => [...x2.risks.map((k) => k.text), x2.burning?.text ?? "", ...(x2.burning?.opts ?? []).flatMap((o) => [o.label, o.note])])]) if (s) said.add(s);
    return x;
  };
  while (!state) await sleep(50);
  return {
    said, state: () => state!, act, on, see: async () => ((await act("alias", { cmd: "view" })).data as AliasReply).view, dev: async (p: Record<string, unknown> = {}) => (await act("alias", { cmd: "view", dev: true, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`id:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Volto", "red");
type Bot = typeof a;
const born = async (w: Bot, p: Record<string, unknown> = {}) => { const f = (await w.see()).draft; return w.on("new", { name: f.names[0], job: "fiori", trick: "nudo", outfit: "solito", habit: f.habits[0]!.id, facts: Object.fromEntries(f.facts.map((q) => [q.topic, 1])), ...p }); };
/** Finisce l'uscita in corso: bene, o sempre male. */
async function play(w: Bot, how: "bene" | "male"): Promise<Ans> {
  let r = await w.on("view");
  for (let i = 0; i < 12 && r.view.scene; i += 1) {
    const { m } = await w.dev({ luck: 0 }), b = m.scene!.beat, o = r.view.scene.beat.opts;
    const temper = RESIDENTS.find((x) => x.id === b.pid)!.temper;
    const good = b.right ?? (b.kind === "gesto" ? (o.find((q) => (temper.best as string[]).includes(q.id)) ?? o.find((q) => q.id !== temper.bad))!.id : b.kind === "doppio" ? "sbaglio" : o[0]!.id);
    const bad = b.kind === "gesto" ? (o.find((q) => q.id === temper.bad) ?? o.find((q) => !(temper.best as string[]).includes(q.id)) ?? o[0]!).id : (o.find((q) => q.id !== b.right) ?? o[0]!).id;
    r = await w.on("answer", { opt: how === "bene" ? good : bad });
  }
  return r;
}

// ---- nascere
{
  const v = await a.see();
  check("si comincia senza nessuno, con cinque uscite e tre inviti", !v.list.length && v.steps === STEPS && v.invites.length === INVITES && !v.worn && !v.scene && v.draft.facts.length === START_FACTS);
  check("il primo invito va bene a chiunque", v.invites[0]!.job === null);
  check("senza nome non si nasce, e nemmeno con un vestito che non hai", !(await born(a, { name: "Nessuno" })).ok && !(await born(a, { outfit: "trench" })).ok && !(await born(a, { trick: "baffi" })).ok && !(await born(a, { facts: {} })).ok && !(await born(a, { habit: "niente" })).ok && !(await born(a, { job: "constructor" })).ok);
  check("la faccia sotto si sceglie prima", (await a.on("volto", { n: 5 })).view.volto === 5 && !(await a.on("volto", { n: 12 })).ok);
  const cr = v.credits;
  const r = await born(a);
  check("la prima identità è gratis, e la si ha addosso", r.ok && r.view.credits === cr && r.view.list.length === 1 && r.view.worn === r.view.list[0]!.id && r.view.list[0]!.face.id === faceOf(5, "nudo").id && (await a.count("new")), r.error);
  check("quattro cose sono scritte, otto ancora no", Object.values(r.view.list[0]!.facts).filter(Boolean).length === START_FACTS);
  check("con un'identità la faccia sotto non cambia più", !(await a.on("volto", { n: 2 })).ok);
  await a.dev({ credits: 30_000 });
  check("il guardaroba si paga, una volta sola", (await a.on("buy", { id: "baffi" })).view.credits === 30_000 - TRICKS.baffi.cost && !(await a.on("buy", { id: "baffi" })).ok && !(await a.on("buy", { id: "constructor" })).ok && (await a.on("buy", { id: "grembiule" })).ok && (await a.count("wardrobe", 2)));
}
// ---- uscire
{
  const id = (await a.see()).list[0]!.id;
  const r = await a.on("out", { id, place: "bar" });
  const s = r.view.scene!;
  check("si esce, e qualcuno ti parla", r.ok && s.n === 3 && s.cast.length > 0 && s.beat.opts.length >= 3 && r.view.steps === STEPS - 1);
  check("mentre sei fuori il fascicolo resta a casa", Object.values(r.view.list[0]!.facts).every((f) => f === null) && !r.view.list[0]!.known.length && !r.view.list[0]!.risks.length);
  await a.dev({ beat: "fatto" });
  const raw = J(await a.see());
  check("la risposta giusta non esce mai dal server", !/"right"|"topic":"[a-z]+","text":"«/.test(raw.replace(/"book":.*$/, "")) && !raw.includes('"asked"'), raw.slice(0, 80));
  check("fuori non ci si cambia e non si fa altro", !(await a.on("guise", { id, trick: "baffi" })).ok && !(await a.on("retire", { id })).ok && !(await a.on("out", { id, place: "bar" })).ok);
  check("una risposta che non c'è non vale", !(await a.on("answer", { opt: "z" })).ok && !(await a.on("answer", { opt: "__proto__" })).ok);
  // il foglietto
  for (let i = 0; i < 20 && !(await a.dev({ beat: "mestiere" })).m.scene!.beat.right; i += 1);
  const n = await a.on("note");
  check("il foglietto toglie una risposta, e si usa una volta", n.ok && n.view.scene!.beat.opts.filter((o) => o.out).length === 1 && n.view.notes === 0 && !(await a.on("note")).ok);
  const e = await play(a, "bene");
  check("rispondendo bene, tre stelle e un regalo", e.view.end?.stars === 3 && e.view.end.gains.length >= 2 && (await a.count("perfect")) && !e.view.scene, J(e.view.end));
  check("con il foglietto non è a memoria", (a.state().me.counters["id:bare"] ?? 0) === 0);
  check("chi hai incontrato si ricorda di te", e.view.list[0]!.known.length > 0 && e.view.list[0]!.solid > 12);
  check("il saluto finale si chiude", !(await a.on("close")).view.end);
}
{
  const id = (await a.see()).list[0]!.id;
  // una serata di soli gesti può andare bene lo stesso: allora se ne fa un'altra
  let e!: Ans; for (let i = 0; i < 3 && (e?.view.end?.stars ?? 3) >= 3; i += 1) { if (i) await a.on("close"), await a.dev({ rested: true }); await a.on("out", { id, place: "bar" }); e = await play(a, "male"); }
  check("sbagliando tutto si alzano i sospetti, e si sa che cosa ripassare", e.view.list[0]!.doubt > 0 && e.view.end!.stars < 3, J(e.view.end));
  await a.on("out", { id, place: "stazione" });
  const before = (await a.see()).list[0]!.doubt;
  const l = await a.on("leave");
  check("si può scappare a metà, e qualcuno se ne ricorda", l.ok && !l.view.scene && l.view.list[0]!.doubt >= before && (await a.count("leave")));
  // tutti e quattro i tipi di incontro, bene e male
  for (const kind of ["fatto", "mestiere", "gesto"]) for (const how of ["bene", "male"] as const) { await a.dev({ fresh: 1, set: '{"scene":null}' }); await a.on("out", { id, place: PLACE_IDS[(kind.length + how.length) % 8] }); await a.dev({ beat: kind }); await play(a, how); await a.dev({ doubt: -100 }); }
  for (const p of PLACE_IDS) { await a.dev({ fresh: 1 }); await a.on("out", { id, place: p }); await play(a, "bene"); await a.dev({ doubt: -100 }); }
  check("otto posti, otto regali", (await Promise.all(PLACE_IDS.map((p) => a.count(`place:${p}`)))).every(Boolean));
}
// ---- le abitudini, i documenti, lo specchio
{
  const id = (await a.see()).list[0]!.id;
  await a.dev({ credits: 30_000 });
  check("l'abitudine si rispetta una volta al giorno", (await a.on("habit", { id })).ok && !(await a.on("habit", { id })).ok && (await a.count("habit")));
  const d = [await a.on("docs", { id }), await a.on("docs", { id }), await a.on("docs", { id }), await a.on("docs", { id })];
  check("tre documenti da procurarsi, poi basta", d.slice(0, 3).every((x) => x.ok) && !d[3]!.ok && d[2]!.view.list[0]!.docs === 3 && (await a.count("life")));
  const g = await a.on("guise", { id, trick: "baffi", outfit: "grembiule" });
  check("cambiare trucco cambia faccia", g.ok && g.view.list[0]!.face.id === faceOf(5, "baffi").id && g.view.list[0]!.guise.outfit === "grembiule" && !(await a.on("guise", { id, trick: "scuri" })).ok);
  check("si torna sé stessi, e poi di nuovo l'altra persona", (await a.on("wear", { id: null })).view.worn === null && (await a.on("wear", { id })).view.worn === id);
  check("tre foglietti nella manica e non di più", (await a.on("notes")).ok && (await a.on("notes")).ok && (await a.on("notes")).ok && !(await a.on("notes")).ok);
}
// ---- i fili rossi
{
  await a.dev({ fresh: 1, doubt: -100 });
  const { m } = await a.dev(), x = m.list[0]!;
  const topic = Object.keys(x.facts)[0]!, right = x.facts[topic]!, wrong = (right + 1) % OPTS;
  // due che si conoscono: uno sa la storia giusta, l'altro un'altra
  const r0 = RESIDENTS[0]!.id, r1 = RESIDENTS[1]!.id;
  x.mem = { [r0]: { at: Date.now(), f: { [topic]: right } } as never, [r1]: { at: Date.now(), f: { [topic]: wrong } } as never };
  x.risks = [{ id: `${r0}+${r1}:${topic}`, kind: "storia", a: r0, b: r1, topic, other: null, due: Date.now() + 9e7 } as never];
  await a.dev({ set: J({ list: m.list }) });
  let v = await a.see();
  const k = v.list[0]!.risks[0]!;
  check("due versioni diverse fanno un filo rosso, e si vede da chi andare", v.list[0]!.risks.length === 1 && k.fix.length === 1 && k.fix[0]!.pid === r1 && v.list[0]!.known.some((q) => q.facts.some((f) => !f.ok)));
  check("non si corregge chi sa la versione giusta", !(await a.on("fix", { id: x.id, risk: k.id, pid: r0 })).ok);
  const f = await a.on("fix", { id: x.id, risk: k.id, pid: r1 });
  check("si passa a sistemare: costa un'uscita, e il filo sparisce", f.ok && !f.view.list[0]!.risks.length && f.view.steps === STEPS - 1 && (await a.count("fix")));
  await a.dev({ set: J({ list: m.list }), due: 1 });
  v = await a.see();
  check("se si vedono prima, i sospetti salgono", v.list[0]!.doubt > 0 && v.book.clashes === 1 && !v.list[0]!.risks.length && (await a.count("clash")));
  x.mem[r1]!.f[topic] = right; x.risks = [{ id: `${r0}+${r1}:bene1`, kind: "bene", a: r0, b: r1, topic: null, other: null, due: 0 } as never];
  await a.dev({ set: J({ list: m.list }), due: 1 });
  check("due versioni uguali invece aiutano", await a.count("agree"));
}
// ---- due identità, e chi ti riconosce
{
  await a.dev({ fresh: 1, doubt: -100, credits: 30_000 });
  const cr = (await a.see()).credits;
  const two = await born(a, { job: "polizze", trick: "nudo", outfit: "solito" });
  check("la seconda si paga", two.ok && two.view.credits === cr - NEW_COST && two.view.list.length === 2);
  const [x, y] = two.view.list as [AliasView2["list"][0], AliasView2["list"][0]];
  const { m } = await a.dev();
  for (const r of RESIDENTS) m.list[0]!.mem[r.id] = { at: Date.now(), f: {} } as never;
  await a.dev({ set: J({ list: m.list }) });
  for (const opt of ["sbaglio", "parente", "verita"]) for (const luck of [0, 0.999]) {
    await a.dev({ fresh: 1, doubt: -100, set: '{"scene":null}' });
    await a.on("out", { id: y.id, place: "sala" });
    const d = await a.dev({ beat: "doppio" });
    if (d.m.scene?.beat.kind !== "doppio") { check("chi ti conosce con un altro nome se ne accorge", false); continue; }
    await a.dev({ luck });
    await a.on("answer", { opt }); await a.on("leave");
  }
  check("chi ti conosce con un altro nome se ne accorge, e a volte la passi liscia", (await a.count("dodge", 3)) && (await a.count("mistake")) && (await a.count("cousin")) && (await a.count("truth")), J(Object.entries(a.state().me.counters).filter(([k]) => /dodge|mist|cous|trut/.test(k))));
  await a.dev({ set: '{"scene":null}' });
  check("tre vite, e basta", (await born(a, { job: "piano" })).ok && !(await born(a, { job: "scuola" })).ok && (await a.see()).list.length === SLOTS);
  const last = (await a.see()).list[2]!;
  const q = await a.on("retire", { id: last.id });
  check("si manda a riposo, e resta il ricordo", q.ok && q.view.list.length === 2 && q.view.book.graves[0]!.name === last.name && (await a.count("retire")));
  void x;
}
// ---- bruciare
{
  const mail = () => a.state().mail.some((l) => l.subject === "Sanno di te");
  await a.dev({ fresh: 1, doubt: 900 });
  let v = await a.see();
  const x = v.list[0]!;
  check("a cento sospetti il nome scotta", Boolean(x.burning) && x.burning!.opts.length === 3 && !x.worn && !(await a.on("wear", { id: x.id })).ok && !(await a.on("out", { id: x.id, place: "bar" })).ok);
  for (let i = 0; i < 40 && !mail(); i += 1) await sleep(50);
  check("te lo scrive un amico", mail());
  await a.dev({ luck: 0 });
  v = (await a.on("burn", { id: x.id, how: "gemello" })).view;
  check("la storia dei gemelli, ogni tanto, regge", !v.list[0]!.burning && v.list[0]!.doubt === 30 && (await a.count("twin")));
  await a.dev({ doubt: 900 }), await a.dev({ luck: 0 });
  check("anche la verità", (await a.on("burn", { id: x.id, how: "confessa" })).ok && (await a.count("confess")));
  await a.dev({ doubt: 900 }), await a.dev({ luck: 0.999 });
  const b = await a.on("burn", { id: x.id, how: "gemello" });
  check("e quando non regge, quel nome è finito", b.ok && b.bad && !b.view.list.some((q) => q.id === x.id) && (await a.count("burn")));
  await a.dev({ doubt: 900 });
  const y = (await a.see()).list[0]!;
  check("sparire funziona sempre", (await a.on("burn", { id: y.id, how: "sparisci" })).view.list.length === 0);
}
// ---- gli inviti, le due facce
{
  await a.dev({ credits: 9000, set: '{"tricks":["nudo","occhiali"]}' });
  await born(a, { job: "lingue", trick: "occhiali" });
  await a.dev({ fresh: 1 });
  let v = await a.see();
  const x = v.list[0]!;
  check("fra gli inviti ce n'è uno per il tuo mestiere", v.invites.some((i) => i.job === "lingue"));
  const other = v.invites.find((i) => i.job && i.job !== x.job);
  check("al posto di qualcun altro non si entra", !other || !(await a.on("invite", { id: x.id, invite: other.id })).ok);
  const mine = v.invites.find((i) => i.job === "lingue")!;
  await a.on("invite", { id: x.id, invite: mine.id });
  const cr = (await a.see()).credits;
  const e = await play(a, "bene");
  check("all'invito si guadagna di più, e una volta sola", e.view.end!.n === mine.grade + 2 && e.view.end!.stars === 3 && e.view.credits > cr && !(await a.on("invite", { id: x.id, invite: mine.id })).ok && (await a.count("expert")) && (await a.count("event")), J(e.view.end));
  const { pair } = await a.dev({ fresh: 1 });
  v = await a.see();
  check("le due facce non si tradiscono", !J(v.double).includes("pair") && v.double.done === null);
  check("servono due racconti diversi", !(await a.on("double", { pick: [1] })).ok && !(await a.on("double", { pick: [1, 1] })).ok && !(await a.on("double", { pick: [0, 99] })).ok);
  const d = await a.on("double", { pick: [pair[1], pair[0]] });
  check("la coppia giusta si trova, una volta al giorno", d.view.double.done!.right && d.view.double.choose && !(await a.on("double", { pick: pair })).ok && (await a.count("doubleok")));
  check("poi si decide che farne", !(await a.on("tell", { how: "boh" })).ok && (await a.on("tell", { how: "avvisa" })).ok && !(await a.on("tell", { how: "segnala" })).ok);
  const n = await a.dev({ fresh: 1 });
  await a.on("double", { pick: n.pair }), await a.on("tell", { how: "segnala" });
  const w = await a.dev({ fresh: 1 });
  void w;
  await a.on("double", { pick: [n.pair[0], (n.pair[0] + 1) % 5 === n.pair[1] ? (n.pair[0] + 2) % 5 : (n.pair[0] + 1) % 5] });
  check("chi sbaglia coppia vede quella giusta", (await a.see()).double.done !== null);
}
// ---- quello che si legge
{
  const no = lost(a.said);
  check(`${a.said.size} frasi dette davvero, tutte in inglese`, a.said.size > 150 && !no.length, `${no.length}: ${no.slice(0, 10).join(" | ")}`);
  const junk = [...a.said].filter((s) => /\{\w+\}|undefined|NaN|null/.test(s));
  check("nessuna parentesi dimenticata", !junk.length, junk.slice(0, 4).join(" | "));
}
console.log(fails.length ? `\n${fails.length} falliti: ${fails.join("; ")}` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
