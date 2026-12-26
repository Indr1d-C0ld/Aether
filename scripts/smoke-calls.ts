// Il centralino: le regole (voci, motivi, che cosa c'è sotto una frase, il turno alle spine), le parole e il loro inglese; poi telefonate
// vere, con le prove, il nastro, il tempo che scade, il sospetto, le spie, gli incarichi, chi ascolta, gli attrezzi, i registri, e due
// che giocano insieme. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { AIMS, AIM_IDS, BEATS, BEAT_IDS, COINS, DESKS, DESK_IDS, DESK_LINES, GATES, KIT, KIT_KEYS, MASKS, MASK_IDS, SETUP, SET_KEYS, SHIFTS, START_MASKS, TOPICS, TOPIC_IDS, TURNS_MAX, isShiftInput, judge, judgeShift, masteryOf, shiftBot, shiftSpec, shiftWord, type AimId, type CallsReply, type MaskId } from "../shared/calls.ts";
import { HOW, TEMPERS, TRADES, type How } from "../shared/crowd.ts";
import * as TXT from "../server/calls-text.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = CallsReply & { ok: boolean; error?: string };
type Dev = { m: { day: { used: number; rings: { id: string; done: boolean }[]; jobs: { id: string; pid: string; aim: AimId; step: number; rule: string | null; mask: MaskId | null }[] }; tap: number; tapped: unknown }; awake: string[]; right: string | null; temper: { id: string; best: How[]; bad: How } | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const SAME = /^(Radio|Bar|Taxi)$/;
const names = new Set([...TOWNS.map((t) => t.city), ...RESIDENTS.flatMap((r) => [r.name, r.handle])]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.test(s) && !names.has(s) && i18n.t(s) === s);
const HOWS = Object.keys(HOW) as How[];
const J = JSON.stringify;

// ---- le regole
{
  check("sedici voci, sei all'inizio, le altre si imparano", MASK_IDS.length === 16 && START_MASKS.length === 6 && MASK_IDS.every((k) => START_MASKS.includes(k) || (MASKS[k].cost > 0 && MASKS[k].teach.length > 0)));
  check("chi insegna una voce esiste, e i mestieri che la prendono bene pure", MASK_IDS.every((k) => [...MASKS[k].teach, ...MASKS[k].trades].every((t) => TRADES.some((x) => x.id === t))));
  check("ogni voce ha dei motivi credibili, ogni motivo una voce che lo regge", MASK_IDS.every((k) => MASKS[k].good.length > 0) && AIM_IDS.every((x) => MASK_IDS.some((k) => MASKS[k].good.includes(x)) || x === "avviso" || x === "scusa"));
  check("dieci cose sotto una frase: per ognuna una risposta buona e una cattiva", BEAT_IDS.length === 10 && BEAT_IDS.filter((k) => k !== "prova" && k !== "congedo").every((k) => BEATS[k].best.length > 0 && !BEATS[k].best.some((h) => BEATS[k].bad.includes(h))));
  const flat = TEMPERS.flatMap((t) => BEAT_IDS.filter((k) => k !== "prova" && k !== "congedo").map((k) => ({ t: t.id, k, n: new Set(HOWS.map((h) => judge(k, h, t).q)).size })));
  check("con ogni carattere, rispondere bene o male fa differenza", flat.every((x) => x.n > 1), J(flat.filter((x) => x.n < 2).slice(0, 3)));
  check("tre gradini, sempre più in alto", GATES.length === 3 && GATES[0] < GATES[1] && GATES[1] < GATES[2] && masteryOf(0) === 0 && masteryOf(50) === 5);
}
// ---- il turno alle spine
{
  const avg = (f: (i: number) => number) => Array.from({ length: 80 }, (_, i) => f(i)).reduce((a, b) => a + b, 0) / 80;
  const sp = (i: number, k = 0) => shiftSpec(i * 7919 + 3, k);
  const good = avg((i) => judgeShift(sp(i), shiftBot(sp(i))).score), poor = avg((i) => judgeShift(sp(i), shiftBot(sp(i), 0.4, i)).score), none = avg((i) => judgeShift(sp(i), []).score);
  const same = avg((i) => { const s = sp(i); return judgeShift(s, s.calls.map((c) => [c.t + 0.5, c.slot, "taxi"] as [number, number, "taxi"])).score; });
  check(`una mano attenta fa quasi tutto (${good.toFixed(0)}), una distratta meno (${poor.toFixed(0)}), chi non tocca niente zero (${none.toFixed(0)})`, good > 90 && poor < good - 15 && none < 5);
  check(`mandare tutti al taxi non conviene (${same.toFixed(0)})`, same < 30);
  const s = sp(4);
  check("lo stesso seme è lo stesso turno, e due chiamate non stanno sulla stessa spia", J(s) === J(sp(4)) && s.calls.every((c, i) => s.calls.every((d, k) => k <= i || c.slot !== d.slot || d.t > c.t + c.wait || c.t > d.t + d.wait)));
  check("quello che arriva dal client si controlla", isShiftInput([[1, 2, "taxi"]]) && ![null, {}, [[1, 2]], [["1", 2, "taxi"]], [[1, 2, "constructor"]], [[Number.NaN, 0, "taxi"]], [[1, 99, "taxi"]], Array.from({ length: 200 }, () => [1, 1, "taxi"])].some((x) => isShiftInput(x)));
}
// ---- le parole
{
  const all = new Set<string>();
  const CODE = new Set(["id", "eff", "color", "trades", "hobbies", "teach", "good", "best", "bad"]);
  const every = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { RINGS, ringById, ...rest } = TXT;
  void ringById;
  for (const x of Object.values(rest)) every(x);
  for (const r of RINGS) all.add(r.text), r.who && !/^[a-z]+(:|$)/.test(r.who) && all.add(r.who), r.opts.forEach((o) => (all.add(o.label), all.add(o.say), o.eff.ko && all.add(o.eff.ko)));
  for (const x of [MASKS, AIMS, KIT, SETUP, DESKS, TOPICS, [10, 50, 75, 95].map(shiftWord)]) every(x);
  for (const k of BEAT_IDS) all.add(BEATS[k].label);
  const fill = (s: string) => s.replaceAll("{p}", "Ada Neri").replaceAll("{q}", "Ugo Bassi").replaceAll("{c}", "Lisbona").replaceAll("{n}", "3");
  const left = [...all].filter((s) => /[{}]|undefined/.test(fill(s)));
  check(`${all.size} frasi del centralino, senza parentesi dimenticate`, all.size > 700 && !left.length, left.slice(0, 4).join(" | "));
  const no = lost([...all].map(fill));
  check("tutte con il loro inglese", !no.length, `${no.length}: ${no.slice(0, 12).join(" | ")}`);
  check("ogni voce sa presentarsi, ogni motivo sa chiedere e ricevere", MASK_IDS.every((k) => TXT.OPEN[k].length >= 2 && TXT.TELL[k].length >= 2) && AIM_IDS.every((k) => TXT.ASK[k].length === 3 && TXT.GIVE[k].length === 3));
  check("ogni mestiere ha qualcosa di cui lamentarsi e vantarsi", TRADES.every((t) => TXT.GRIPE[t.id]?.length && TXT.BOAST[t.id]?.length), TRADES.filter((t) => !TXT.GRIPE[t.id]?.length || !TXT.BOAST[t.id]?.length).map((t) => t.id).join());
  check("dodici destinazioni con le loro chiamate", DESK_IDS.length === 12 && DESK_IDS.every((k) => TXT.DESK[k].length === DESK_LINES) && new Set(Object.values(TXT.DESK).flat()).size === 12 * DESK_LINES);
  check(`${RINGS.length} storie, ognuna con le sue scelte`, RINGS.length >= 20 && RINGS.every((r) => r.opts.length >= 2 && new Set(r.opts.map((o) => o.id)).size === r.opts.length && r.opts.every((o) => o.eff.odds === undefined || o.eff.ko)));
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
    const r = await act("calls", { cmd, ...p });
    const x = { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans;
    for (const s of [x.says, ...x.gains, x.error ?? "", ...(x.end?.gains ?? []), ...(x.end?.row.lines ?? x.view?.call?.lines ?? []).map((l) => l.text)]) if (s) said.add(s);
    return x;
  };
  while (!state) await sleep(50);
  return {
    said, state: () => state!, act, on, see: async (pid?: string) => ((await act("calls", { cmd: "view", pid })).data as CallsReply).view, dev: async (p: Record<string, unknown> = {}) => (await act("calls", { cmd: "view", dev: true, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`ce:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Filo", "red");
const b = await bot("Spina", "blue");
type Bot = typeof a;
const fresh = { grudge: {}, fam: {}, burnt: {}, warned: [], hush: 0, tapped: null, tap: 0, call: null, shift: null };
/** Una telefonata nuova, con la giornata azzerata: chi risponde è qualcuno sveglio. */
async function dial(w: Bot, mask: MaskId = "sondaggio", aim: AimId = "chiacchiera", pid?: string, keep = false) {
  const d = await w.dev(keep ? { set: J({ call: null, tapped: null, tap: 0, hush: 0 }), fresh: true } : { set: J(fresh), fresh: true });
  const hard = (await w.see()).hard?.pid;
  const id = pid ?? d.awake.filter((x) => x !== hard)[Math.floor(Math.random() * 30)]!;
  return { id, r: await w.on("dial", { pid: id, mask, aim }) };
}
/** Porta la telefonata fino al gradino voluto senza passi falsi. */
async function climb(w: Bot, steps: number) {
  let r: Ans | null = null;
  for (let i = 0; i < steps; i += 1) { await w.dev({ call: J({ bel: 97, sus: 4 }) }); r = await w.on("ask"); if (!r.ok) return r; }
  return r!;
}
const bye = async (w: Bot) => { await w.dev({ beat: "congedo" }); return w.on("bye"); };

// ---- si accende
{
  const v = await a.see();
  check("prima di accendere c'è un quadro spento e nessuna spia", !v.open && !v.call && v.coins === COINS && v.masks.filter((m) => m.have).length === 6);
  check("a quadro spento non si telefona", !(await a.on("dial", { pid: "c001", mask: "te", aim: "chiacchiera" })).ok && !(await a.on("shift")).ok && !(await a.on("ring", { id: "x", opt: "y" })).ok);
  const r = await a.on("open");
  check("si accende, una volta sola", r.ok && r.view.open && !(await a.on("open")).ok);
  await a.dev({ credits: 90_000, ripe: true });
  const w = await a.see();
  check("ci sono numeri, incarichi, spie, un numero difficile", w.people.length > 5 && w.jobs.length > 0 && w.rings.length > 0 && Boolean(w.hard) && w.people.every((p) => p.trade && p.city && p.face.id), J([w.people.length, w.jobs.length, w.rings.length]));
  check("di chi non si conosce non si dice il nome", w.people.filter((p) => !p.known).every((p) => p.name === null && p.temper === null) && w.people.some((p) => !p.known));
  check("la scheda sa delle spie senza aprirla", await a.soon((m) => Boolean(m.calls && m.calls.rings > 0 && !m.calls.live)));
}
// ---- la telefonata
{
  check("numeri, voci e motivi inventati: no", !(await a.on("dial", { pid: "nessuno", mask: "te", aim: "chiacchiera" })).ok && !(await a.on("dial", { pid: "c001", mask: "constructor", aim: "chiacchiera" })).ok && !(await a.on("dial", { pid: "c001", mask: "te", aim: "__proto__" })).ok && !(await a.on("dial", { pid: "c001", mask: "oroscopo", aim: "voce" })).ok && !(await a.on("say", { how: "racconta" })).ok);
  const { id, r } = await dial(a);
  const c = r.view?.call;
  check("qualcuno risponde: un posto, un'ora, un volto, una frase", Boolean(c && c.pid === id && c.name === null && c.lines.length >= 3 && c.beat.text && c.beat.secs && c.step === 0 && c.got.length === 0 && r.view.coins === COINS - 1), r.error);
  check("con le cuffie di serie il sospetto non è un numero", c?.sus === null && (c.beat.kind === null || c.beat.exit || c.beat.kind === "prova"));
  check("una sola telefonata per volta, e niente turno intanto", !(await a.on("dial", { pid: id, mask: "sondaggio", aim: "chiacchiera" })).ok && !(await a.on("shift")).ok);
  await a.dev({ beat: "sfogo", call: J({ bel: 30, sus: 20 }) });
  const t = (await a.dev()).temper!;
  const best = HOWS.reduce((x, y) => (judge("sfogo", y, t).bel > judge("sfogo", x, t).bel ? y : x)), worst = HOWS.reduce((x, y) => (judge("sfogo", y, t).bel - judge("sfogo", y, t).sus < judge("sfogo", x, t).bel - judge("sfogo", x, t).sus ? y : x));
  const up = await a.on("say", { how: best });
  await a.dev({ beat: "sfogo", call: J({ bel: 30, sus: 20 }) });
  const down = await a.on("say", { how: worst });
  check("ascoltare chi si sfoga avvicina, il contrario allontana", up.view.call!.bel > 34 && down.view.call!.bel < up.view.call!.bel && up.view.call!.turn === 1 && down.view.call!.turn === 2, J([up.view.call?.bel, down.view.call?.bel]));
  await a.dev({ call: J({ bel: 20, sus: 5 }) });
  check("chiedere troppo presto non si può", !(await a.on("ask")).ok);
  const one = await climb(a, 1);
  check("al momento giusto si ottiene il primo gradino", one.view.call?.step === 1 && one.view.call.got.length === 1, one.error);
  const top = await climb(a, 2);
  check("e poi tutto il resto", top.view.call?.step === 3 && !(await a.on("ask")).ok, J([top.error, top.view.call?.step]));
  const e = await bye(a);
  check("ci si saluta, e resta scritto", e.end?.kind === "pulito" && e.end.step === 3 && e.end.gains.length > 0 && !e.view.call && e.view.book.calls === 1 && e.view.book.past[0]?.pid === id && e.view.book.steps === 3 && (await a.count("top")) && (await a.count("clean")) && (await a.count("mask:sondaggio")), J(e.end));
}
// ---- la prova, il nastro, il tempo, il sospetto
{
  await a.dev({ set: J({ kit: { cuffia: 3, nastro: 2, rumori: 0, linea: 0 } }) });
  const { r } = await dial(a, "biblioteca", "chiacchiera");
  check("una voce che non si sa fare non si usa", !r.ok);
  await dial(a);
  const d = await a.dev({ quiz: true });
  const q = (await a.see()).call!;
  check("con la cuffia buona si sente tutto", typeof q.sus === "number" && q.beat.kind === "prova" && q.beat.quiz!.opts.length >= 3);
  const wrong = await a.on("fact", { id: q.beat.quiz!.opts.find((o) => o.id !== d.right)!.id });
  await a.dev({ call: J({ sus: 20 }), quiz: true });
  const d2 = await a.dev();
  const right = await a.on("fact", { id: d2.right });
  check("sapere qualcosa di chi risponde conta", wrong.view.call!.sus! > q.sus! && right.view.call!.sus! < 20 && right.view.book.right > 0 && (await a.count("quiz")), J([q.sus, wrong.view.call?.sus, right.view.call?.sus]));
  await a.dev({ beat: "dubbio", call: J({ sus: 20 }) });
  const h0 = (await a.see()).call!.hints;
  const h = await a.on("hint");
  check("il nastro toglie una risposta sbagliata", h.view.call?.hints === h0 - 1 && h.view.call.beat.cut.length === 1 && !(await a.on("say", { how: h.view.call.beat.cut[0] })).ok && (await a.count("rewind")), h.error);
  await a.dev({ beat: "domanda" }), await a.dev({ call: J({ sus: 20, bel: 50, turnAt: Date.now() - 60_000 }) });
  const l = await a.on("say", { how: "racconta" });
  check("chi tace troppo a lungo si fa sospettare", l.view.book.silent === 1 && l.view.call!.lines.some((x) => x.who === "nota"));
  await a.on("easy");
  await a.dev({ beat: "domanda" }), await a.dev({ call: J({ sus: 20, bel: 50, turnAt: Date.now() - 60_000 }) });
  const calm = await a.on("say", { how: "racconta" });
  check("senza fretta, invece, no", calm.view.easy && calm.view.book.silent === 1 && calm.view.call!.beat.secs === null);
  await a.on("easy");
  await a.dev({ call: J({ sus: 99 }), beat: "dubbio" });
  const t = (await a.dev()).temper!;
  const worst = HOWS.reduce((x, y) => (judge("dubbio", y, t).sus > judge("dubbio", x, t).sus ? y : x));
  const heat = a.state().me.heat;
  const x = await a.on("say", { how: worst });
  const city = x.end?.row.city ?? "";
  check("a sospetto pieno ti scoprono, e quella città se lo ricorda", x.end?.kind === "smascherato" && x.view.book.caught === 1 && x.view.masks.find((m) => m.id === "sondaggio")!.burnt.includes(city) && x.view.tap > 0 && (await a.count("caught")), J([x.end?.kind, x.view.tap, heat]));
  const pid = x.end!.row.pid;
  const y = await dial(a, "te", "scusa", pid, true);
  if (y.r.view?.call) { const s = await climb(a, 3); await bye(a); check("con le scuse giuste passa tutto", s.view.call?.step === 3 && (await a.count("sorry")), s.error); }
  else check("con le scuse giuste passa tutto (non risponde: si riprova)", y.r.ok, y.r.error);
  await dial(a);
  const quick = await a.on("bye");
  check("riagganciare a metà frase è scortese", quick.end?.kind === "brusco" && quick.view.book.brusque === 1 && (await a.count("rude")));
  await dial(a);
  await a.dev({ call: J({ turn: TURNS_MAX - 1, sus: 5, bel: 10 }), beat: "domanda" });
  check("dopo troppe battute la gente si stanca", (await a.on("say", { how: "racconta" })).end?.kind === "stanco");
}
// ---- ogni voce, ogni motivo
{
  await a.dev({ set: J({ masks: MASK_IDS }) });
  const bad: string[] = [];
  for (const [i, aim] of AIM_IDS.entries()) {
    if (aim === "scusa") continue;
    const open = aim === "avviso";
    const mask = open ? "te" : (MASK_IDS.find((k, j) => k !== "te" && j > i && MASKS[k].good.includes(aim)) ?? MASK_IDS.find((k) => k !== "te" && MASKS[k].good.includes(aim))!);
    let ok = false;
    for (let t = 0; t < 6 && !ok; t += 1) { const { r } = await dial(a, mask, aim); if (!r.view?.call) continue; const s = await climb(a, 3); const e = await bye(a); ok = s.view.call?.step === 3 && e.end?.step === 3 && e.end.gains.length > 0; }
    if (!ok) bad.push(`${mask}/${aim}`);
  }
  check("ogni motivo porta a casa qualcosa", !bad.length, bad.join());
  const v = await a.see();
  check("chi hai sentito ora ha un nome o qualche notizia", v.people.some((p) => p.calls > 0 && p.facts.length > 0));
  check("i registri tornano", v.book.clean + v.book.brusque + v.book.caught + v.book.tired === v.book.calls && Object.values(v.book.byMask).reduce((x, y) => x + y![0], 0) === v.book.calls && Object.values(v.book.byAim).reduce((x, y) => x + y!, 0) === v.book.calls && v.book.byHour.reduce((x, y) => x + y, 0) === v.book.calls && v.book.past.length > 5 && v.book.cities.length > 2, J([v.book.calls, v.book.clean, v.book.brusque, v.book.caught, v.book.tired, v.book.byMask, v.book.byHour]));
}
// ---- i gettoni, le segreterie, chi si è già sentito
{
  await a.dev({ set: J(fresh), fresh: true });
  const { awake } = await a.dev();
  const mute = RESIDENTS.filter((r) => !awake.includes(r.id));
  let machine = "", empty = "";
  for (const r of mute.slice(0, 60)) { const q = await a.on("dial", { pid: r.id, mask: "sondaggio", aim: "chiacchiera" }); if (q.view?.call) { await a.on("bye"); await a.dev({ fresh: true, set: J({ tapped: null, tap: 0, hush: 0 }) }); continue; } if (!q.ok) continue; if (q.gains.length) machine ||= q.says; else empty ||= q.says; if (machine && empty) break; }
  check("chi non può rispondere non risponde: segreterie e squilli a vuoto", Boolean(machine || empty) && (await a.see()).coins > 0, J([machine, empty]));
  const who = awake[3]!;
  for (let i = 0; i < 2; i += 1) { const q = await dial(a, "sondaggio", "chiacchiera", who, true); if (q.r.view?.call) await a.on("bye"); await a.dev({ set: J({ tapped: null }) }); }
  const day = (await a.dev()).m.day as { used: number; dialed?: Record<string, number> };
  await a.dev({ set: J({ day: { ...day, dialed: { [who]: 2 } } }) });
  check("la stessa persona, due volte al giorno e basta", !(await a.on("dial", { pid: who, mask: "sondaggio", aim: "chiacchiera" })).ok);
  await a.dev({ set: J({ day: { ...day, used: COINS } }) });
  check("finiti i gettoni si aspetta domani", !(await a.on("dial", { pid: awake[5]!, mask: "sondaggio", aim: "chiacchiera" })).ok && (await a.see()).coins === 0);
}
// ---- incarichi e spie
{
  await a.dev({ set: J(fresh), fresh: true });
  let done = false, why = "";
  for (let t = 0; t < 8 && !done; t += 1) {
    const d = await a.dev({ fresh: true });
    const up = d.m.day.jobs.filter((x) => d.awake.includes(x.pid)), j = up[t % (up.length || 1)];
    if (!j) { why = "nessuno sveglio"; continue; }
    const mask = j.mask ?? (AIMS[j.aim].open && j.rule === "voce" ? "te" : MASK_IDS.find((k) => k !== "te" && MASKS[k].good.includes(j.aim)) ?? "te");
    const q = await a.on("dial", { pid: j.pid, mask, aim: j.aim });
    if (!q.view?.call) { why = q.error ?? "muto"; continue; }
    await climb(a, j.step);
    const e = await bye(a);
    done = e.view.jobs.find((x) => x.id === j.id)?.done ?? false;
    why = J([j, e.end]);
  }
  check("un incarico si porta a termine", done && (await a.count("job")), why);
  const bad: string[] = [];
  for (const r of TXT.RINGS) for (const o of r.opts) {
    await a.dev({ credits: 90_000, set: J({ call: null, tapped: null, hush: 0, day: { ...(await a.dev()).m.day, rings: [] } }), ring: r.id });
    const q = await a.on("ring", { id: r.id, opt: o.id });
    if (!q.ok || !q.says || /[{}]|undefined|NaN/.test(q.says + q.gains.join())) bad.push(`${r.id}.${o.id} ${q.error ?? q.says}`);
  }
  check(`ogni storia, con ogni scelta (${TXT.RINGS.reduce((n, r) => n + r.opts.length, 0)})`, !bad.length, bad.slice(0, 4).join(" | "));
  check("una spia spenta non risponde", !(await a.on("ring", { id: TXT.RINGS[0]!.id, opt: TXT.RINGS[0]!.opts[0]!.id })).ok && (await a.count(`tale:${TXT.RINGS[1]!.id}`)));
}
// ---- chi ascolta
{
  const listen = async () => { await a.dev({ credits: 90_000, set: J(fresh), fresh: true, tap: 105 }); return a.see(); };
  let v = await listen();
  check("troppo rumore, e qualcuno si mette in ascolto", Boolean(v.tapped && v.tapped.text && v.tapped.opts.length >= 3) && (await a.count("tap")) && (await a.soon((m) => Boolean(m.calls?.tapped))), J(v.tap));
  const { awake } = await a.dev();
  check("con chi ascolta si parla solo a voce propria", !(await a.on("dial", { pid: awake[2]!, mask: "sondaggio", aim: "chiacchiera" })).ok);
  const c = await a.on("tap", { id: "cambia" });
  check("si cambia linea", c.ok && !c.view.tapped && (await a.count("swap")), c.error);
  await listen();
  const t = await a.on("tap", { id: "taci" });
  check("o si tace: il quadro resta spento per un po'", t.ok && t.view.hush > Date.now() && !(await a.on("dial", { pid: awake[2]!, mask: "te", aim: "chiacchiera" })).ok && (await a.count("quiet")));
  let acted = false;
  for (let i = 0; i < 12 && !acted; i += 1) { v = await listen(); acted = (await a.on("tap", { id: "recita" })).view?.tapped === null; }
  check("o si recita, finché non si annoiano", acted && (await a.count("act")) && !(await a.on("tap", { id: "taci" })).ok);
}
// ---- voci, attrezzi, arredi
{
  await a.dev({ credits: 90_000, set: J({ masks: START_MASKS, kit: { cuffia: 0, nastro: 0, rumori: 0, linea: 0 }, owned: [], hush: 0 }) });
  const l = await a.on("learn", { id: "oroscopo" });
  check("una voce si impara, una volta sola", l.ok && l.view.masks.find((m) => m.id === "oroscopo")!.have && !(await a.on("learn", { id: "oroscopo" })).ok && !(await a.on("learn", { id: "toString" })).ok && (await a.count("learn")), l.error);
  let steps = 0;
  for (const k of KIT_KEYS) while ((await a.on("kit", { id: k })).ok) steps += 1;
  check("quattro attrezzi, tre migliorie l'uno", steps === KIT_KEYS.reduce((n, k) => n + KIT[k].steps.length - 1, 0) && (await a.count("kit", 12)), String(steps));
  let set = 0;
  for (const k of SET_KEYS) for (const o of Object.keys(SETUP[k].opts)) if ((await a.on("setup", { k, id: o })).ok) set += 1;
  await sleep(500);
  const cr = a.state().me.credits;
  await a.on("setup", { k: SET_KEYS[0], id: Object.keys(SETUP[SET_KEYS[0]!].opts)[0] });
  check("gli arredi si comprano e si cambiano", set === SET_KEYS.reduce((n, k) => n + Object.keys(SETUP[k].opts).length, 0) && a.state().me.credits === cr && !(await a.on("setup", { k: "constructor", id: "x" })).ok, String(set));
  await a.dev({ credits: 0, set: J({ masks: START_MASKS }) });
  check("senza soldi non si impara a pagamento, salvo che qualcuno insegni", MASK_IDS.every((k) => START_MASKS.includes(k) || MASKS[k].cost > 0) && (await a.see()).masks.some((m) => !m.have && !m.teacher) && !(await a.on("learn", { id: (await a.see()).masks.find((m) => !m.have && !m.teacher)!.id })).ok);
}
// ---- il turno vero
{
  await a.dev({ credits: 5000, set: J(fresh), fresh: true });
  const s = await a.on("shift");
  const spec = s.view.shift!.spec;
  check("ci si siede alle spine: chi chiama ha qualcosa da dire", s.ok && s.view.shift!.lines.length === spec.calls.length && s.view.shift!.lines.every(Boolean), s.error);
  check("un turno rotto non passa", !(await a.on("shiftEnd", { input: "ciao" })).ok && !(await a.on("dial", { pid: "c001", mask: "te", aim: "chiacchiera" })).ok);
  const e = await a.on("shiftEnd", { input: shiftBot(spec) });
  check("alla fine si conta, si paga, si impara qualche frase", (e.shift?.score ?? 0) > 70 && e.view.book.shifts === 1 && e.view.shift === null && e.view.shifts === SHIFTS - 1 && e.view.phrases.some((p) => p.id.startsWith("s:")) && (await a.count("shift75")), J(e.shift));
  await a.on("shift");
  await a.on("shiftQuit");
  check("due turni al giorno, e basta", (await a.see()).shiftWhy !== null && !(await a.on("shift")).ok);
}
// ---- quello che si è detto è tutto traducibile
{
  const no = lost(a.said);
  check(`${a.said.size} righe sentite al telefono, tutte con il loro inglese`, !no.length, `${no.length}: ${no.slice(0, 8).join(" | ")}`);
}
// ---- due insieme
{
  await b.on("open");
  const v = await b.see();
  check("ognuno ha il suo quadro", v.open && v.book.calls === 0 && v.masks.filter((m) => m.have).length === 6);
  await a.dev({ set: J(fresh), fresh: true });
  const { r, id } = await dial(a);
  const q = await b.on("dial", { pid: id, mask: "sondaggio", aim: "chiacchiera" });
  check("la stessa persona può parlare con tutti e due, ognuno per la sua strada", Boolean(r.view.call) && (Boolean(q.view?.call) || q.ok) && (await a.see()).call!.pid === id, q.error);
  await a.dev({ call: J({ sus: 99 }) });
  check("il sospetto resta a chi se l'è cercato", ((await b.see()).call?.band ?? 0) < 3);
  check("un guaio di uno non sporca il registro dell'altro", (await b.see()).book.caught === 0);
}
console.log(fails.length ? `\n${fails.length} falliti` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
