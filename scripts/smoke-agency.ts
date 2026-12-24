// Il filo rosso: i segni delle persone, il generatore dei casi (uno solo può essere stato, sempre), i testi e il loro inglese, i due
// minigiochi; poi una partita vera: un caso preso, lavorato, legato sul sughero e firmato, le quattro pratiche, le piste, il caso
// freddo, l'innocente in cella, l'allarme, il filo rosso, i registri, e quello che gli altri non devono poter fare.
// Uso: scripts/test-all.sh
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { CASES_MAX, CHORES, CHORES_DAY, CLUE_LABEL, DIMS, DIM_IDS, FATE_LABEL, FILE_DIMS, GEAR, GEAR_IDS, KINDS, KIND_IDS, LEADS, LEVELS, MEANS, MOTIVES, NAMES, RANKS, SETUP, SET_KEYS, STEPS, factText, rankOf, type AgencyReply, type AgencyView, type Book, type CaseView, type ChoreKind, type FileRow, type Kind } from "../shared/agency.ts";
import { STAKE, canHide, judgeStake, press, runTail, stakePlan, tailBot, tailPlan, tailStart, tick, type StakeSpec, type TailSpec } from "../shared/agency-play.ts";
import * as TXT from "../server/agency-text.ts";
import { HOW_CLUES, WHY_CLUES } from "../server/agency-text.ts";
import { allClues, judge, plot, traits, type Env, type Plot } from "../server/agency-gen.ts";
import { RESIDENTS, TOWNS, agendaOf, residentById } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = AgencyReply & { ok: boolean; error?: string };
type Dev = { cases: { id: string; p: Plot; spots: { i: number; key: string | null }[]; leads: { id: string; kind: string; done: boolean }[]; alarm: number; held: string | null }[]; chores: { id: string; kind: ChoreKind; who: string; spots?: { i: number; key: string | null }[] }[]; offers: { id: string; p: Plot }[]; red: { who: string | null; found: number }; book: Book; traits: Record<string, string> | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};

// ---- le persone: ognuna ha i suoi segni, e nessun segno è di tutti
{
  const n: Record<string, Record<string, number>> = {};
  for (const r of RESIDENTS) for (const d of DIM_IDS) { const v = traits(r)[d]; (n[d] ??= {})[v] = (n[d]![v] ?? 0) + 1; }
  const flat = DIM_IDS.filter((d) => Object.values(n[d]!).some((x) => x > RESIDENTS.length * 0.9) || Object.keys(n[d]!).length < 2);
  check(`${RESIDENTS.length} persone con i loro segni, e nessun segno uguale per tutti`, !flat.length, flat.join());
  const mute = DIM_IDS.flatMap((d) => Object.keys(n[d]!).filter((v) => v !== "?" && (!factText(d, v) || /undefined/.test(factText(d, v)))).map((v) => `${d}:${v}`));
  check("ogni segno si sa dire a parole", !mute.length, mute.join());
  const look = spawnSync(process.execPath, [new URL("agency-looks.ts", import.meta.url).pathname, "--check"], { encoding: "utf8" });
  check("occhiali, capelli e vestiti sono quelli dei ritratti", look.status === 0, look.stdout + look.stderr);
}
// ---- il generatore
{
  const env: Env = { town: (r) => r.city, off: () => false, slot: (r, d, h) => { const l = agendaOf(r, d, { city: r.city, trade: r.trade, job: r.job, extras: [] }); return l.find((s) => h >= s.from && h < s.to) ?? l.at(-1)!; }, leads: ["sistema", "sede", "etere", "foto", "banco"] };
  let bad = 0, none = 0, tot = 0;
  const prem = new Set<string>(), cast = new Set<string>();
  for (const lv of [1, 2, 3]) for (const t of TOWNS) for (const [k, kind] of KIND_IDS.entries()) {
    if ((tot + k) % 2 && lv < 3) { tot += 1; continue; }
    // come nel gioco: se un seme non dà una storia, si prova il successivo
    let p: Plot | null = null;
    for (let i = 0; i < 6 && !p; i += 1) p = plot(tot * 7919 + 3 + i * 101, { kind, city: t.city, level: lv, day: 20800 }, env);
    tot += 1;
    if (!p) { none += 1; continue; }
    prem.add(`${kind}:${p.prem}`), p.cast.forEach((x) => cast.add(x));
    const me = traits(residentById.get(p.who)!);
    const left = p.cast.filter((id) => p.dims.every((d) => traits(residentById.get(id)!)[d] === me[d]));
    const means = KINDS[kind].means.filter((m) => p.hows.every((i) => HOW_CLUES[i]!.fits.includes(m)));
    const why = p.motives[p.who]!.filter((m) => p.whys.every((i) => WHY_CLUES[i]!.fits.includes(m)));
    const seen = new Set([...p.first, ...p.floor, ...p.leads.map((l) => l.gives)]);
    const all = allClues(p);
    // ogni alibi ha la sua verifica, e quello di chi è stato non regge mai
    const alibi = p.cast.every((id) => judge(p, `a:${id}`, `v:${id}`)?.pid === id) && judge(p, `a:${p.who}`, `v:${p.who}`)?.rel === "no";
    if (left.length !== 1 || left[0] !== p.who || means.join() !== p.how || why.join() !== p.why || !alibi || p.cast.includes(p.client) || new Set(p.cast).size !== p.cast.length || ![...p.dims.map((d) => `t:${d}`), ...p.hows.map((i) => `h:${i}`)].every((x) => seen.has(x)) || new Set(all).size !== all.length) bad += 1;
  }
  check(`il generatore trova un caso in ogni città (${none} vuoti su ${tot})`, none === 0);
  check("di ogni caso può essere stata una persona sola, in un modo solo, per un motivo solo", bad === 0, String(bad));
  check(`le storie escono tutte (${prem.size}) e ci passa mezzo mondo (${cast.size} persone)`, prem.size === KIND_IDS.length * 4 && cast.size > RESIDENTS.length * 0.5, `${prem.size} ${cast.size}`);
}
// ---- seguire e appostarsi: stesso seme, stessa sera
{
  const s = (seed: number, o: Partial<TailSpec> = {}): TailSpec => ({ seed, see: 205, lose: 238, coat: 1, crowd: 1, paper: false, soft: false, does: ["mano:destra", "vizio:gomma", "x"], ...o });
  let good = 0, notes = 0, lost = 0, seen = 0;
  for (let i = 0; i < 120; i += 1) {
    const e = runTail(s(i), tailBot(s(i)));
    if (e.end === "ok") good += 1;
    notes += e.notes.filter(Boolean).length;
    if (runTail(s(i), []).end === "perso") lost += 1;
    if (runTail(s(i), [[0, 2]]).end === "visto") seen += 1;
  }
  check(`chi sta attento arriva quasi sempre in fondo, con qualcosa sul taccuino (${good}/120, ${(notes / 120).toFixed(1)} note)`, good >= 100 && notes / 120 > 2.2);
  check(`chi resta fermo perde, chi corre si fa scoprire (${lost}, ${seen})`, lost === 120 && seen > 100);
  const a = runTail(s(9), tailBot(s(9), 0.4, 3)), b = runTail(s(9), tailBot(s(9), 0.4, 3));
  check("lo stesso seme con le stesse mosse finisce allo stesso modo", JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(tailPlan(s(9)).segs) === JSON.stringify(tailPlan(s(9)).segs));
  // l'impermeabile e la nebbia servono davvero: chi segue in modo maldestro se la cava meglio
  const clumsy = (o: Partial<TailSpec>) => Array.from({ length: 200 }, (_, i) => runTail(s(i, o), tailBot(s(i, o), 0.6, i))).reduce((z, e) => z + e.peak, 0) / 200;
  const [bare, coat] = [clumsy({}), clumsy({ coat: 0.72, soft: true })];
  check(`con l'impermeabile e le suole di gomma danno meno nell'occhio (${bare.toFixed(0)} → ${coat.toFixed(0)})`, coat < bare);
  const p = tailPlan(s(4)), st = tailStart(s(4));
  press(s(4), p, st, 1);
  for (let i = 0; i < 30; i += 1) tick(s(4), p, st);
  check("con il giornale ci si copre ovunque, senza solo dove c'è un riparo", canHide(s(4, { paper: true }), p, st) && p.covers.length > 3);
  let ok = 0;
  for (let i = 0; i < 120; i += 1) {
    const q: StakeSpec = { seed: i, win: i % 12, shots: 3, key: ["pacco", "torcia", "bacio"] };
    const plan = stakePlan(q);
    const mine = plan.filter((e) => e.i >= 0);
    const hit = judgeStake(q, mine.map((e) => [e.a + 0.8, e.w] as [number, number]));
    const wall = judgeStake(q, mine.map((e) => [e.a + 0.8, (e.w + 1) % 12] as [number, number]));
    if (mine.length === 3 && mine.every((e) => e.w === q.win && e.b <= STAKE.secs) && hit.every(Boolean) && !wall.some(Boolean)) ok += 1;
  }
  check("alla finestra succedono tre cose che contano, e una foto alla finestra accanto non vale", ok === 120, String(ok));
}
// ---- le frasi, e il loro inglese
{
  const all = new Set<string>();
  const CODE = new Set(["id", "art", "fits", "room", "k", "by", "means", "motives", "eye", "cast", "dims", "leads", "pay", "days", "cost", "jail"]);
  const every = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { TRACE_ART: _a, DECOYS, CHORE_THINGS, ...rest } = TXT;
  for (const x of Object.values(rest)) every(x);
  for (const [, x] of [...DECOYS, ...CHORE_THINGS]) all.add(x);
  for (const x of [LEVELS, STEPS, LEADS, CLUE_LABEL, GEAR, SETUP, NAMES, CHORES, FATE_LABEL, MEANS, MOTIVES, RANKS.map((r) => r[1])]) every(x);
  for (const d of DIM_IDS) { all.add(DIMS[d].label); for (const r of RESIDENTS) { const v = traits(r)[d]; if (v !== "?") all.add(factText(d, v)); } }
  for (const k of KIND_IDS) for (const x of [KINDS[k].label, KINDS[k].who, KINDS[k].how, KINDS[k].why]) all.add(x);
  check(`${all.size} frasi dell'agenzia, senza parentesi dimenticate`, all.size > 650 && [...all].every((s) => !/[{}]|undefined/.test(s) && s.trim() === s), [...all].find((s) => /[{}]|undefined/.test(s)) ?? "");
  const twice = Object.entries(TXT.PREMISES).filter(([, l]) => l.length !== 4 || new Set(l.map((x) => x.title)).size !== 4).map(([k]) => k);
  check("dodici faccende, quattro storie ciascuna", KIND_IDS.length === 12 && !twice.length, twice.join());
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
  const i18n = await import("../client/src/i18n.ts");
  i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
  const SAME = new Set(["Ada", "?", "Noir"]);
  const lost = [...all].filter((s) => !SAME.has(s) && /[a-zàèéìòù]{3,}/i.test(s) && i18n.t(s) === s);
  check("tutte con il loro inglese", !lost.length, `${lost.length}: ${lost.slice(0, 6).join(" | ")}`);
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
  const ag = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("agency", { cmd, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  while (!state) await sleep(50);
  return {
    state: () => state!, act, ag, see: async () => (await act("agency", { cmd: "view" })).data as AgencyView, dev: async (p: Record<string, unknown> = {}) => (await act("agency", { cmd: "dev", ...p })).data as Dev,
    files: async () => (await act("agency", { cmd: "file" })).data as FileRow[],
    /** i contatori arrivano con l'aggiornamento dopo la risposta: si aspettano */
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`ag:${k}`] ?? 0) === n) return true; await sleep(50); } return false; },
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}
type Bot = Awaited<ReturnType<typeof bot>>;
const a = await bot("Lente", "red");
const b = await bot("Ombra", "blue");
/** Un caso deciso qui: genere, difficoltà, seme. */
async function take(who: Bot, kind: Kind, level = 1, seed = 5): Promise<{ id: string; p: Plot; v: CaseView; r: Ans }> {
  // qualche seme non dà una storia, in quella città: si passa al successivo
  let d = await who.dev({ offer: kind, level, seed, credits: 60_000 });
  for (let i = 1; i < 12 && d.offers[0]?.p.kind !== kind; i += 1) d = await who.dev({ offer: kind, level, seed: seed + i * 1009 });
  const r = await who.ag("take", { id: d.offers[0]!.id });
  if (!r.ok) throw new Error(`caso non preso: ${r.error}`);
  const c = (await who.dev()).cases.at(-1)!;
  return { id: c.id, p: c.p, v: r.view!.cases.find((x) => x.id === c.id)!, r };
}
const look = async (who: Bot, id: string) => (await who.see()).cases.find((x) => x.id === id)!;

// ---- il primo giorno
{
  const v = await a.see();
  check("chi apre l'agenzia trova gente alla porta, tre pratiche e una targa", v.offers.length >= 2 && v.chores.length === CHORES_DAY && v.cases.length === 0 && v.sign === NAMES[0] && v.week.done === null, JSON.stringify([v.offers.length, v.chores.length, v.sign]));
  check("ogni cliente ha un volto, un mestiere, una città e una storia", v.offers.every((o) => o.client.face.id && o.client.trade && o.client.city && o.text.length > 30 && o.pay > 0));
  check("i primi casi sono lineari, e il primo giorno non si pescano due faccende uguali", v.offers.every((o) => o.level === 1) && new Set(v.offers.map((o) => o.kind)).size === v.offers.length, v.offers.map((o) => `${o.kind}${o.level}`).join());
  check("quello che non esiste si rifiuta con garbo", !(await a.ag("take", { id: "boh" })).ok && !(await a.ag("bah")).ok && !(await a.ag("step", { case: "x" })).ok && !(await a.ag("report")).ok && !(await a.ag("fate", { id: "taci" })).ok && !(await a.ag("choreEnd", { id: 3 })).ok && !(await a.ag("sign", { name: "Mia" })).ok);
}

// ---- un caso fatto a mano, dall'inizio alla firma
{
  const { id, p, v, r } = await take(a, "furto", 1, 11);
  check("preso il caso, sul sughero ci sono già le prime cose", r.ok && v.clues.length === p.first.length && v.suspects.length === LEVELS[0]!.cast && !v.scene && (await a.count("take")), JSON.stringify([v.clues.length, p.first.length]));
  check("nella vista non c'è scritto chi è stato", !JSON.stringify(v).includes(`"who":"${p.who}"`) && !("p" in v) && v.clues.every((c) => c.k !== "prova"));
  check("prima della firma, chi è stato non si distingue dagli altri", v.suspects.every((s) => Object.keys(s).sort().join() === Object.keys(v.suspects[0]!).sort().join()));
  check("la scheda sa quanti casi sono aperti senza aprirla", await a.soon((m) => m.agency?.cases === 1 && !m.agency.end), JSON.stringify(a.state().me.agency));
  const h0 = (await a.see()).hours;
  check("il sopralluogo accende la torcia, e costa delle ore", (await a.ag("scena", { case: id })).ok && (await look(a, id)).scene !== null && (await a.see()).hours < h0);
  const t = (await a.dev()).cases[0]!;
  const s = (await look(a, id)).scene!;
  check("nella stanza ci sono tracce e cianfrusaglie, senza dire quali sono", s.spots.length === t.spots.length && s.spots.every((x) => !("key" in x) && x.x > 0 && x.y > 0) && t.spots.some((x) => !x.key) && t.spots.some((x) => x.key));
  const junk = await a.ag("spot", { case: id, i: t.spots.find((x) => !x.key)!.i });
  check("una cianfrusaglia resta una cianfrusaglia", junk.ok && junk.bad === true && junk.says.length > 5 && !junk.clues?.length);
  check("toccare il buio non trova niente, e fuori dalla stanza non c'è niente", (await a.ag("spot", { case: id, i: -1 })).bad === true && !(await a.ag("spot", { case: id, i: 99 })).ok);
  for (const x of t.spots.filter((q) => q.key)) await a.ag("spot", { case: id, i: x.i });
  let c = await look(a, id);
  check("trovate tutte le tracce, la torcia si spegne e la stanza non ha altro", c.scene === null && c.sceneWhy === TXT.LINES_DONE && p.floor.every((k) => c.clues.some((x) => x.id === k)) && (await a.count("swept")));
  // parlare, chiedere, leggere
  await a.dev({ hours: 60 });
  c = await look(a, id);
  // prima chi in questo momento si può raggiungere: qualcuno può essere in viaggio, o dormire
  const free = (q: string) => Number(Boolean(c.suspects.find((z) => z.id === q)!.why.parla));
  const [x, y] = p.cast.filter((q) => q !== p.who).sort((m, n) => free(m) - free(n));
  const who = c.suspects.find((q) => q.id === x)!;
  const talk = await a.ag("step", { case: id, pid: x, step: "parla", how: residentById.get(x!)!.temper.best[0] });
  check("parlando si sa dov'era quella sera, e com'è la sua voce", who.why.parla ? !talk.ok : talk.ok && Boolean(talk.clues?.some((q) => q.k === "alibi" && q.pid === x)), talk.error ?? who.why.parla ?? "");
  check("una domanda al giorno: la seconda non si fa", !(await a.ag("step", { case: id, pid: x, step: "parla", how: "scherzo" })).ok);
  const around = await a.ag("step", { case: id, pid: y, step: "vicini" });
  check("in portineria raccontano dei segni", around.ok && around.clues!.length > 0 && around.clues!.every((q) => q.pid === y));
  const cr = a.state().me.credits;
  const paper = await a.ag("step", { case: id, pid: y, step: "carte" });
  check("le carte si pagano, e dicono qualcosa", paper.ok && paper.gains!.length > 0 && (await a.soon((m) => m.credits <= cr)));
  check("quello che si scopre resta nello schedario", (await a.files()).some((f) => f.id === y && f.facts.length > 0) && (await a.count("file", (await a.files()).length)));
  // per strada: le mosse si giudicano sul server
  const asleep = (await look(a, id)).suspects.find((q) => q.id === y)!.why.pedina;
  const tail = await a.ag("step", { case: id, pid: y, step: "pedina" });
  if (asleep) check("chi dorme non si segue", !tail.ok, tail.error);
  else {
    c = await look(a, id);
    check("si esce in strada: la sua strada, a quest'ora", tail.ok && c.tail?.pid === y && c.tail!.street.city.length > 1);
    check("mosse senza senso si rifiutano", !(await a.ag("tailEnd", { case: id, inputs: "vinto" })).ok && !(await a.ag("tailEnd", { case: id, inputs: [[5, 1], [2, 1]] })).ok && !(await a.ag("tailEnd", { case: id, inputs: [[1, 9]] })).ok);
    const done = await a.ag("tailEnd", { case: id, inputs: tailBot(c.tail!.spec) });
    check("un pedinamento fatto bene porta dei segni", done.ok && done.tail?.end === "ok" && done.clues!.length > 0 && (await a.count("tail")) && !(await look(a, id)).tail, done.error ?? JSON.stringify(done.tail));
  }
  // alla finestra
  const st = await a.ag("step", { case: id, pid: p.who, step: "apposta" });
  c = await look(a, id);
  check("ci si apposta davanti alla sua finestra", st.ok && c.stake?.pid === p.who, st.error);
  check("due finestre nella stessa sera no", !(await a.ag("step", { case: id, pid: x, step: "apposta" })).ok);
  const shots = stakePlan(c.stake!.spec).filter((e) => e.i >= 0).map((e) => [e.a + 0.8, e.w]);
  const got = await a.ag("stakeEnd", { case: id, shots });
  check("la foto giusta è una prova", got.ok && got.shots!.every(Boolean) && got.clues!.some((q) => q.k === "prova") && (await a.count("proof")), JSON.stringify(got.shots));
  // il filo
  await a.dev({ all: true });
  const t0 = p.dims[0]!, sign0 = DIMS[t0].eye ? `p:${p.who}` : `f:${p.who}:${t0}`; // quello che si vede dal volto si lega al ritratto
  const mine = await a.ag("link", { case: id, a: `t:${t0}`, b: sign0, rel: "si" });
  check("la traccia e il segno di chi è stato vanno d'accordo", mine.ok && !mine.bad && mine.mark?.pid === p.who && mine.mark?.m === "si", mine.error ?? mine.says);
  check("lo stesso filo non si tende due volte", !(await a.ag("link", { case: id, b: `t:${t0}`, a: sign0, rel: "si" })).ok);
  const eyes = (await look(a, id)).focus;
  const wrong = await a.ag("link", { case: id, a: `a:${p.who}`, b: `v:${p.who}`, rel: "si" });
  check("un filo al contrario si spezza, e conta", wrong.ok && wrong.bad === true && (await look(a, id)).focus === eyes + 1 && (await a.count("tangle")));
  const lie = await a.ag("link", { case: id, a: `a:${p.who}`, b: `v:${p.who}`, rel: "no" });
  check("quello che dice e quello che risulta si contraddicono: ha mentito", lie.ok && lie.mark?.col === "ora" && lie.mark.m === "no" && (await look(a, id)).suspects.find((q) => q.id === p.who)!.lied);
  check("due cose che non c'entrano non si legano, e non costa niente", (await a.ag("link", { case: id, a: `a:${x}`, b: `t:${t0}`, rel: "si" })).bad === true && (await look(a, id)).focus === eyes + 1);
  await a.dev({ focus: 0 });
  check("con gli occhi stanchi il filo aspetta domani", /occhi/.test((await a.ag("link", { case: id, a: `a:${x}`, b: `v:${x}`, rel: "si" })).error ?? ""));
  await a.dev({ focus: 6 });
  await a.ag("cross", { case: id, pid: x });
  check("si tira una riga su un nome, e si toglie", (await look(a, id)).crossed.includes(x!) && (await a.ag("cross", { case: id, pid: x })).ok && !(await look(a, id)).crossed.length);
  // alle strette
  const press2 = await a.ag("step", { case: id, pid: p.who, step: "affronta" });
  check("chi ha mentito si mette alle strette", press2.ok && press2.says.length > 5 && (await a.count("press")), press2.error);
  // la firma
  check("non si firma con un nome a caso", !(await a.ag("report", { case: id, who: "c999", how: p.how, why: p.why })).ok && !(await a.ag("report", { case: id, who: p.who, how: "magia", why: p.why })).ok);
  const sign = await a.ag("report", { case: id, who: p.who, how: p.how, why: p.why });
  const e = sign.view!.end!;
  check("nome, modo e motivo giusti: caso risolto", sign.ok && e.ok && e.stars >= 4 && e.who.id === p.who && e.proof && (await a.count("solve")), JSON.stringify([e?.ok, e?.stars]));
  check("prima di un altro rapporto bisogna decidere", e.fates.length === 5 && new Set(e.fates.map((f) => f.id)).size === 5 && (await a.soon((m) => m.agency?.end === true)) && e.fates.every((f) => FATE_LABEL[f.id]));
  const c1 = a.state().me.credits;
  const fate = await a.ag("fate", { id: e.fates.find((f) => f.id === "patto")!.id });
  const after = await a.see();
  check("la scelta paga, e finisce in archivio", fate.ok && fate.gains!.length > 1 && !after.end && after.past[0]!.fate === e.fates.find((f) => f.id === "patto")!.label && after.past[0]!.ok && (await a.soon((m) => m.credits > c1)) && (await a.count("fate:patto")), fate.error ?? JSON.stringify([fate.gains, after.past[0]?.fate, after.end === null, c1, a.state().me.credits]));
  const rec = after.book;
  check("i registri tornano", rec.took === 1 && rec.solved === 1 && rec.kinds.furto === 1 && rec.threads === 2 && rec.wrongs === 1 && rec.lies === 1 && rec.cities.length === 1 && rec.streak === 1 && rec.log.length >= 2 && rankOf(rec.solved) === RANKS[0]![1], JSON.stringify([rec.took, rec.solved, rec.threads, rec.wrongs]));
  const card = (await a.act("crowd", { cmd: "who", id: y })).data as { signs?: string[] } | undefined;
  check("nella scheda della persona ci sono i segni trovati", Boolean(card?.signs?.length), JSON.stringify(card)?.slice(0, 160));
}

// ---- il nome sbagliato, e l'innocente in cella
{
  const { id, p, v } = await take(a, "innocente", 1, 21);
  const held = (await a.dev()).cases.at(-1)!.held!;
  check("in custodia c'è una persona vera", Boolean(residentById.get(held)) && v.clues.some((c) => c.text.includes(residentById.get(held)!.name)) && !p.cast.includes(held));
  const wrong = p.cast.find((q) => q !== p.who)!;
  const r = await a.ag("report", { case: id, who: wrong, how: p.how, why: p.why });
  check("il nome sbagliato costa caro, e si vede com'era andata", r.ok && !r.view!.end!.ok && r.view!.end!.stars === 0 && r.view!.end!.who.id === p.who && r.view!.end!.said.id === wrong && (await a.count("wrong")), JSON.stringify([r.view?.end?.ok, r.view?.end?.stars]));
  const cr = a.state().me.credits;
  check("chiedere scusa costa una cena", r.view!.end!.fates.some((f) => f.id === "scusa") && (await a.ag("fate", { id: "scusa" })).ok && (await a.soon((m) => m.credits < cr)));
  const again = await take(a, "innocente", 1, 22);
  const held2 = (await a.dev({ all: true })).cases.at(-1)!.held!;
  const r2 = await a.ag("report", { case: again.id, who: again.p.who, how: again.p.how, why: again.p.why });
  check("trovato chi è stato, chi era dentro torna a casa", r2.ok && r2.view!.end!.ok && (await a.count("freed")) && r2.view!.book.freed === 1, r2.error ?? JSON.stringify([r2.gains, held2]));
  await a.ag("fate", { id: r2.view!.end!.fates[0]!.id });
}

// ---- l'allarme e il tempo
{
  const one = await take(a, "ricatto", 1, 31);
  await a.dev({ case: one.id, alarm: 5 });
  check("a forza di chiedere, si accorgono di te", (await look(a, one.id)).alarm === 5);
  await a.dev({ case: one.id, alarm: 9 });
  const run = await look(a, one.id);
  check("chi è stato fa le valigie: resta un giorno", run.ran && run.due - Date.now() < 25 * 3600_000 && (await a.count("ran")));
  await a.dev({ case: one.id, all: true });
  const r = await a.ag("report", { case: one.id, who: one.p.who, how: one.p.how, why: one.p.why });
  check("si fa ancora in tempo a fare il nome", r.view!.end!.ok && (await a.count("caught")));
  await a.ag("fate", { id: "ricatta" });
  check("farsi pagare per tacere rende, ma non fa onore", (await a.count("fate:ricatta")));
  const two = await take(a, "truffa", 1, 41);
  await a.dev({ case: two.id, late: true });
  await a.dev({ pulse: true });
  const v = await a.see();
  check("un caso lasciato lì scade, e chi aveva chiamato smette di aspettare", !v.cases.some((c) => c.id === two.id) && v.past[0]!.stars === 0 && v.book.late === 1 && (await a.count("late")));
  const three = await take(a, "scomparsa", 2, 51);
  const n0 = (await look(a, three.id)).news;
  await a.dev({ skip: true });
  check("il giorno dopo la storia è andata avanti da sola", (await look(a, three.id)).news !== n0, String(n0));
  check("si può restituire la busta", (await a.ag("drop", { case: three.id })).ok && !(await a.see()).cases.length && (await a.count("drop")));
  await a.dev({ fresh: true });
  for (let i = 0; i < CASES_MAX; i += 1) await take(a, KIND_IDS[i]!, 1, 60 + i);
  const d = await a.dev({ offer: "furto", level: 1, seed: 77 });
  check(`più di ${CASES_MAX} casi insieme sono troppi`, /insieme/.test((await a.ag("take", { id: d.offers[0]!.id })).error ?? ""));
}

// ---- le piste: pagare chi sa, o il banco delle riparazioni
{
  for (const c of (await a.see()).cases) await a.ag("drop", { case: c.id });
  let done = false, paid = false;
  for (let i = 0; i < 24 && !(done && paid); i += 1) {
    const { id } = await take(a, KIND_IDS[i % 12]!, 3, 300 + i);
    await a.dev({ hours: 80 });
    const c = await look(a, id);
    const l = c.leads.find((q) => (q.kind === "banco") !== done);
    if (l?.kind === "banco" && !done) {
      const r = await a.ag("lead", { case: id, id: l.id, how: "banco" });
      const jobs = ((await a.act("bench", { cmd: "view" })).data as { jobs: { id: string; kind: string }[] }).jobs;
      done = r.ok && jobs.some((j) => j.kind === "dati") && (await look(a, id)).leads.find((q) => q.id === l.id)!.wait;
      check("l'apparecchio muto finisce sul banco delle riparazioni", done, r.error ?? JSON.stringify(jobs));
      check("la stessa pista non si porta due volte", !(await a.ag("lead", { case: id, id: l.id, how: "banco" })).ok);
      done = true;
    } else if (l && !paid) {
      const cr = a.state().me.credits;
      const r = await a.ag("lead", { case: id, id: l.id });
      check("chi sa le cose si fa pagare, e la pista si chiude", r.ok && r.clues!.length === 1 && (await look(a, id)).leads.find((q) => q.id === l.id)!.done && (await a.soon((m) => m.credits < cr)) && !(await a.ag("lead", { case: id, id: l.id })).ok, r.error);
      paid = true;
    }
    await a.ag("drop", { case: id });
  }
  check("in ventiquattro casi si trovano piste di più tipi", done && paid);
}

// ---- le pratiche
{
  for (const kind of ["segui", "finestra", "torcia", "volto"] as ChoreKind[]) {
    await a.dev({ chore: kind, hours: 40 });
    const v = await a.see();
    const q = v.chores[0]!;
    const start = q.why ? null : await a.ag("chore", { id: q.id });
    if (!start?.ok) { check(`pratica «${kind}»: comincia`, Boolean(q.why), start?.error ?? q.why ?? ""); continue; }
    const l = start.view!.chores[0]!.live!;
    const truth = (await a.dev()).chores[0]!;
    check(`pratica «${kind}»: quello che serve per farla, senza la soluzione`, l.k === "segui" || l.k === "finestra" ? l.k === kind && Boolean(l.spec && l.street.city) : l.k === "torcia" ? l.scene.spots.length > 4 && l.scene.spots.every((x) => !("key" in x)) : l.faces.length === 5 && l.traits.length > 1 && !JSON.stringify(l.traits).includes(truth.who), JSON.stringify(Object.keys(l)));
    const p = l.k === "segui" ? { inputs: tailBot(l.spec) } : l.k === "finestra" ? { shots: stakePlan(l.spec).filter((e) => e.i >= 0).map((e) => [e.a + 0.8, e.w]) } : l.k === "torcia" ? { spot: truth.spots!.find((s) => s.key)!.i } : { pid: truth.who };
    const end = await a.ag("choreEnd", { id: q.id, ...p });
    check(`pratica «${kind}»: chiusa bene`, end.ok && !end.bad && end.gains!.length > 0 && end.view!.chores.find((x) => x.id === q.id)!.done === "bene" && !(await a.ag("choreEnd", { id: q.id, ...p })).ok, end.error ?? end.says);
  }
  await a.dev({ chore: "volto" });
  const q = (await a.see()).chores[0]!;
  await a.ag("chore", { id: q.id });
  const bad = await a.ag("choreEnd", { id: q.id, pid: "c000" });
  check("un viso per un altro: andata male, e non si riprova", bad.ok && bad.bad === true && !(await a.ag("chore", { id: q.id })).ok);
}

// ---- il caso freddo: uno per tutti, una firma sola
{
  for (const w of [a, b]) check(`${w === a ? "il primo" : "l'altra"} prende il fascicolo della settimana`, (await w.ag("cold")).ok);
  const [pa, pb] = [(await a.dev()).cases.at(-1)!, (await b.dev()).cases.at(-1)!];
  check("è lo stesso per tutte le agenzie", pa.p.who === pb.p.who && pa.p.seed === pb.p.seed && pa.p.cast.join() === pb.p.cast.join());
  const v = (await a.see()).cases.find((c) => c.id === pa.id)!;
  check("dentro c'è già tutto, tranne la prova", v.cold && v.clues.length >= allClues(pa.p).length - 1 && v.sceneWhy !== null);
  await b.ag("link", { case: pb.id, a: `a:${pb.p.who}`, b: `v:${pb.p.who}`, rel: "si" });
  const ra = await a.ag("report", { case: pa.id, who: pa.p.who, how: pa.p.how, why: pa.p.why });
  const rb = await b.ag("report", { case: pb.id, who: pb.p.who, how: pb.p.how, why: pb.p.why });
  const [sa, sb] = [ra.view!.end!.cold!.score, rb.view!.end!.cold!.score];
  check(`chi sbaglia un filo sta sotto (${sa} contro ${sb})`, sa === 100 && sb < sa && sb > 50);
  await a.ag("fate", { id: "" }), await b.ag("fate", { id: "" });
  const w = (await b.see()).week;
  check("in classifica ci sono tutti e due, in ordine", w.board.some((x) => x.name === `Lente_${tag}` && x.score === sa) && w.board.some((x) => x.me && x.score === sb) && w.board.every((x, i, l) => !i || l[i - 1]!.score >= x.score) && w.done === sb, JSON.stringify(w.board).slice(0, 300));
  check("si firma una volta sola", !(await a.ag("cold")).ok);
  const cr = a.state().me.credits;
  await a.dev({ back: true });
  await a.dev({ pulse: true });
  check("la settimana dopo arriva il premio", (await a.see()).week.last?.place === 1 && (await a.soon((m) => m.credits > cr)) && (await a.count("podium")), JSON.stringify((await a.see()).week.last));
}

// ---- ufficio, attrezzi, caffè, schedario, filo rosso
{
  await a.dev({ credits: 50_000 });
  check("un caffè allunga la giornata, il secondo no", (await a.ag("coffee")).ok && !(await a.ag("coffee")).ok && (await a.count("coffee")));
  for (const g of GEAR_IDS) await a.ag("gear", { id: g });
  check("dieci attrezzi, e nessuno due volte", (await a.see()).gear.length === GEAR_IDS.length && !(await a.ag("gear", { id: "trench" })).ok && !(await a.ag("gear", { id: "constructor" })).ok && (await a.count("gear", 10)));
  let n = 0;
  for (const k of SET_KEYS) for (const [id, o] of Object.entries(SETUP[k].opts)) { const r = await a.ag("setup", { key: k, id }); if (r.ok && o.cost) n += 1; }
  await a.count("deco", 23), await sleep(500);
  const cr = a.state().me.credits;
  await a.ag("setup", { key: "amico", id: "gatto" });
  await sleep(200);
  check(`l'ufficio si arreda (${n} cose), e quello che è tuo non si ripaga`, n === 23 && (await a.see()).setup.amico === "gatto" && a.state().me.credits >= cr && (await a.count("deco", 23)));
  check("la targa si cambia", (await a.ag("sign", { name: NAMES[3] })).ok && (await a.see()).sign === NAMES[3]);
  const f = (await a.files())[0]!;
  await a.dev({ hours: 60 });
  for (let i = 0; i < 12; i += 1) if (!(await a.ag("study", { pid: f.id })).ok) break;
  const full = (await a.files()).find((x) => x.id === f.id)!;
  const tr = (await a.dev({ traits: f.id })).traits!;
  check("a forza di guardare, la scheda si completa", full.facts.length === FILE_DIMS.filter((d) => tr[d] !== "?").length && full.facts.every((x) => tr[x.dim] === x.val) && !(await a.ag("study", { pid: f.id })).ok && !(await a.ag("study", { pid: "c999" })).ok, JSON.stringify(full.facts));
  const red = (await a.files())[1]!.id;
  await a.dev({ red });
  const v = await a.see();
  check("quattro biglietti senza firma parlano di qualcuno che è già in schedario", v.red.frags.length === 4 && !JSON.stringify(v.red).includes(red), JSON.stringify(v.red).slice(0, 200));
  const ko = await a.ag("name", { pid: f.id });
  check("il nome sbagliato fa aspettare un giorno", ko.ok && ko.bad === true && !(await a.ag("name", { pid: red })).ok);
  await a.dev({ red });
  const ok = await a.ag("name", { pid: red });
  check("il nome giusto apre la porta", ok.ok && !ok.bad && ok.gains!.length > 2 && ok.view!.red.found === 1 && (await a.count("redfound")), ok.error ?? ok.says);
}

// ---- ognuno ha la sua agenzia
{
  const v = await b.see();
  check("chi gioca accanto non vede i tuoi casi, il tuo schedario, i tuoi attrezzi", v.book.solved === 0 && v.gear.length === 0 && v.sign === NAMES[0] && (await b.files()).every((f) => f.facts.length < 9));
  check("fra le agenzie della città ci sei anche tu", (await a.see()).rivals.some((r) => r.me) && (await a.see()).rivals.length >= 9);
  const { id } = await take(b, "sabotaggio", 1, 5);
  check("sui casi di un altro non si mettono le mani", !(await a.ag("cross", { case: `${id}x`, pid: "c001" })).ok);
  const junk: unknown[] = [null, -1, 1e9, "", "__proto__", [], {}, "p:c001", NaN];
  let oops = 0;
  for (const cmd of ["take", "scena", "spot", "leave", "lead", "step", "link", "cross", "report", "tailEnd", "stakeEnd", "chore", "choreEnd", "gear", "setup", "sign", "study", "name", "fate"]) for (const x of [junk[Math.floor(Math.random() * junk.length)], junk[Math.floor(Math.random() * junk.length)]]) {
    const r = await b.ag(cmd, { case: id, id: x, i: x, pid: x, step: x, a: x, b: x, rel: x, who: x, how: x, why: x, inputs: x, shots: x, key: x, name: x, spot: x });
    if (typeof r.ok !== "boolean") oops += 1;
  }
  check("con dati a caso il server resta in piedi", oops === 0 && (await b.see()).cases.length === 1);
}

console.log(fails.length ? `\n${fails.length} falliti: ${fails.join("; ")}` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
