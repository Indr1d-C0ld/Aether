// Il tribunale: le regole (toni, toghe, giudici, abiti), le udienze generate (una sola bugia per volta, e l'atto che la smentisce), le
// parole e il loro inglese; poi processi veri: l'arresto, l'accordo, l'assoluzione, la condanna, il ricorso, i lavori utili, le cause
// degli abitanti, la giuria, la causa celebre, le memorie dei blu, e quello che non deve mai uscire dal server. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { DOC_KINDS, JUDGES, JUDGE_IDS, LAWYERS, LAWYER_IDS, MOOD_WORD, MOVES, PREP, SUITS, SUIT_IDS, TASTE, TONES, TONE_IDS, TO_WIN, moodOf, starsOf, toneOn, type CourtReply, type Tone } from "../shared/court.ts";
import { TEMPERS } from "../shared/crowd.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";
import { dutyCase, trial, type Trial } from "../server/court-gen.ts";
import * as TXT from "../server/court-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = CourtReply & { ok: boolean; error?: string };
type Dev = { m: { own: { id: string; guilty: boolean; pids: string[]; memo: string | null } | null; hearing: { lean: number[]; stars: string[] } | null; day: { docket: { id: string; guilty: boolean }[]; duty: { seed: number } } }; trial: Trial | null; duty: { lies: boolean }; tempers: string[] | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const names = new Set([...TOWNS.map((t) => t.city), ...RESIDENTS.flatMap((r) => [r.name, r.handle]), ...LAWYER_IDS.map((k) => LAWYERS[k].name), ...JUDGE_IDS.map((k) => JUDGES[k].name)]);
/** Parole che in una frase inglese non ci stanno mai: una traduzione a metà si riconosce così. */
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !names.has(s) && (i18n.t(s) === s || /[«»]/.test(i18n.t(s)) || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify;

// ---- le regole
{
  const T = TEMPERS.map((t) => t.id);
  check("ogni carattere ha i suoi toni, e uno che non sopporta", T.every((t) => TASTE[t]!.likes.length > 0 && TONE_IDS.includes(TASTE[t]!.hates) && !TASTE[t]!.likes.includes(TASTE[t]!.hates)), T.filter((t) => !TASTE[t]).join());
  check("nessun tono piace a tutti, nessuno a nessuno", TONE_IDS.every((k) => T.some((t) => toneOn(t, k) > 0) && T.some((t) => toneOn(t, k) < 0)));
  check("nove toghe, la prima è gratis, le altre si guadagnano e si pagano", LAWYER_IDS.length === 9 && LAWYERS.a01.fee === 0 && LAWYERS.a01.need === 0 && LAWYER_IDS.slice(1).every((k) => LAWYERS[k].fee > 0) && new Set(LAWYER_IDS.map((k) => LAWYERS[k].does)).size === 9);
  check("otto giudici, tutti diversi", JUDGE_IDS.length === 8 && JUDGE_IDS.every((k) => JUDGES[k].loves !== JUDGES[k].hates && JUDGES[k].calls >= 2));
  check("otto abiti, il primo è già tuo", SUIT_IDS.length === 8 && SUITS.solito.cost === 0 && SUIT_IDS.slice(1).every((k) => SUITS[k].cost > 0 && SUITS[k].likes.every((t) => T.includes(t)) && SUITS[k].hates.every((t) => T.includes(t))));
  check("stelle e umori vanno in ordine", starsOf(false, 7, 0) === 0 && starsOf(true, 4, 0) === 1 && starsOf(true, 6, 3) === 2 && starsOf(true, 7, 0) === 3 && [-60, -10, 0, 10, 60].map(moodOf).join() === "-2,-1,0,1,2");
}
// ---- le udienze
{
  const pids = RESIDENTS.slice(0, 4).map((r) => r.id);
  const l = Array.from({ length: 900 }, (_, i) => ({ side: i % 2 ? "accusa" as const : "difesa" as const, t: trial(i * 7919 + 11, { side: i % 2 ? "accusa" : "difesa", who: "Ada Neri", pids: pids.slice(0, 2 + (i % 3)), grade: 1 + (i % 3) }) }));
  check("quattro frasi per testimone, al massimo una falsa", l.every(({ t }) => t.stands.every((s) => s.claims.length === 4 && s.claims.filter((c) => c.doc).length === (s.honest ? 0 : 1))));
  check("chi mente ha sempre un atto che lo smentisce, e un atto solo", l.every(({ t }) => t.stands.every((s) => s.claims.every((c) => !c.doc || t.docs.filter((d) => d.id === c.doc && d.bad && d.topic === c.topic).length === 1))));
  check("nel fascicolo non c'è mai una smentita di troppo", l.every(({ t }) => t.docs.filter((d) => d.bad).length === t.stands.filter((s) => !s.honest).length));
  check("atti diversi, con numeri diversi", l.every(({ t }) => new Set(t.docs.map((d) => d.id)).size === t.docs.length && new Set(t.docs.map((d) => d.topic)).size === t.docs.length && t.docs.every((d) => DOC_KINDS.includes(d.kind))));
  check("nessuna parentesi dimenticata", l.every(({ t }) => !/[{}?]\w*[}]|undefined/.test(J([t.docs.map((d) => d.text), t.stands.map((s) => s.claims.map((c) => c.text))]))));
  check("lo stesso seme è lo stesso processo", J(l[5]!.t) === J(trial(5 * 7919 + 11, { side: "accusa", who: "Ada Neri", pids: pids.slice(0, 4), grade: 3 })));
  const all = new Set(l.flatMap(({ t }) => t.stands.flatMap((s) => s.claims.filter((c) => c.doc).map((c) => c.topic))));
  check(`ventotto contraddizioni, e prima o poi capitano tutte (${all.size})`, all.size === TXT.TOPICS.length && TXT.TOPICS.length === 28);
  const en = lost(new Set(l.slice(0, 500).flatMap(({ t }) => [...t.docs.flatMap((d) => [d.title, d.text]), ...t.stands.flatMap((s) => s.claims.flatMap((c) => [c.text, `«${c.text}»`, c.vague ?? ""]))])));
  check("ogni deposizione e ogni atto hanno il loro inglese", !en.length, `${en.length}: ${en.slice(0, 5).join(" | ")}`);
  const d = Array.from({ length: 300 }, (_, i) => dutyCase(i * 31, "Ada Neri")), yes = d.filter((x) => x.lies).length;
  check(`in giuria si mente circa una volta su due (${yes} su 300)`, yes > 110 && yes < 190 && d.every((x) => x.claims.length === 4 && x.docs.filter((q) => q.bad).length === Number(x.lies) && x.lies === Boolean(x.why)));
  const den = lost(new Set(d.flatMap((x) => [x.why ? `${x.why} Le accuse non reggevano.` : "", ...x.claims.map((c) => `«${c}»`), ...x.docs.map((q) => q.text)])));
  check("anche le cause della giuria", !den.length, den.slice(0, 4).join(" | "));
}
// ---- le parole
{
  const all = new Set<string>();
  const CODE = new Set(["id", "kind", "color", "likes", "hates", "loves", "topic", "sex", "n"]);
  const every = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object" && !(o instanceof Map)) for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { TOPICS, ...rest } = TXT;
  void TOPICS;
  for (const x of [...Object.values(rest), TONES, LAWYERS, JUDGES, SUITS, PREP, MOOD_WORD]) every(x);
  const no = lost([...all].map((s) => s.replaceAll("{who}", "Ada Neri")));
  check(`${all.size} frasi del tribunale, tutte con il loro inglese`, all.size > 380 && !no.length, `${no.length}: ${no.slice(0, 10).join(" | ")}`);
  check(`${TXT.TALES.length} storie e ${TXT.FAMOUS.length} cause celebri, tutte diverse`, new Set([...TXT.TALES, ...TXT.FAMOUS].map((t) => t.title)).size === TXT.TALES.length + TXT.FAMOUS.length);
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
    const r = await act("court", { cmd, ...p });
    const x = { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans;
    for (const s of [x.says, ...x.gains, x.error ?? "", ...(x.view?.hearing?.says ?? []).map((l) => l.text), x.view?.verdict?.truth ?? "", x.view?.verdict?.press ?? "", ...(x.view?.verdict?.gains ?? [])]) if (s) said.add(s);
    return x;
  };
  while (!state) await sleep(50);
  return {
    said, state: () => state!, act, on, see: async (pid?: string) => ((await act("court", { cmd: "view", pid })).data as CourtReply).view, dev: async (p: Record<string, unknown> = {}) => (await act("court", { cmd: "view", dev: true, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`tb:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Toga", "red");
const b = await bot("Codice", "blue");
type Bot = typeof a;
/** Porta avanti un'udienza: attento smonta ogni bugia e lascia andare chi è sincero, muto non dice niente a nessuno. */
async function play(w: Bot, how: "attento" | "muto"): Promise<Ans> {
  let r = await w.on("view");
  for (let i = 0; i < 40 && r.view.hearing; i += 1) {
    const h = r.view.hearing;
    if (h.closing) { r = await w.on("closing", { tone: TONE_IDS[i % 4] }); continue; }
    if (h.stand!.done) { r = await w.on("next"); continue; }
    const s = (await w.dev()).trial!.stands[h.stand!.n - 1]!, k = s.claims.findIndex((c) => c.doc);
    if (how === "muto" || k < 0) { r = await w.on("pass"); continue; }
    if (s.claims[k]!.vague) await w.on("press", { i: k });
    r = await w.on("object", { i: k, doc: s.claims[k]!.doc });
  }
  return r;
}

// ---- le cause degli abitanti
{
  const v = await a.see();
  check("tre cause al giorno, un posto in giuria, una causa celebre", v.docket.length === 3 && !v.duty.done && Boolean(v.week.c) && !v.own && !v.hearing);
  check("chi comincia ha la difesa d'ufficio e i vestiti che ha addosso", v.lawyers.filter((l) => l.ok).some((l) => l.id === "a01") && !v.lawyers.find((l) => l.id === "a09")!.ok && J(v.suits) === J(["solito"]));
  const c = v.docket[1]!;
  check("prima si sceglie da che parte stare", !(await a.on("start", { id: c.id, lawyer: "a01" })).ok);
  await a.dev({ credits: 9000 });
  check("si prende la causa, una volta sola", (await a.on("take", { id: c.id, side: "difesa" })).ok && !(await a.on("take", { id: c.id, side: "accusa" })).ok);
  const p1 = await a.on("prep", { id: c.id, do: "elenco" }), p2 = await a.on("prep", { id: c.id, do: "giurati" });
  const now1 = p2.view.docket[1]!;
  check("l'elenco dice chi parlerà, e in giro si scoprono i caratteri", p1.ok && p2.ok && (now1.roster?.length ?? 0) >= 2 && now1.jury.every((j) => j.temper));
  check("le mosse finiscono", now1.moves === MOVES.ruolo - 2 && !(await a.on("prep", { id: c.id, do: "elenco" })).ok && (await a.on("prep", { id: c.id, do: "sonno" })).ok && !(await a.on("prep", { id: c.id, do: "perito" })).ok);
  const s = await a.on("start", { id: c.id, lawyer: "a01" });
  check("si entra in aula: sette in giuria, un testimone, il fascicolo", s.ok && s.view.hearing?.jury.length === 7 && s.view.hearing.stand?.claims.length === 4 && s.view.hearing.docs.length >= 4);
  const raw = J((await a.act("court", { cmd: "view" })).data);
  check("la soluzione non esce dal server", !/"bad":true|"honest"|"guilty"|"vague"|"doc":"d/.test(raw.replace(/"bad":false/g, "")));
  check("in aula una causa sola", !(await a.on("start", { id: v.docket[0]!.id, lawyer: "a01" })).ok);
  const t = (await a.dev()).trial!, st = t.stands[0]!, lie = st.claims.findIndex((x) => x.doc);
  if (lie >= 0) {
    const wrongDoc = t.docs.find((d) => d.id !== st.claims[lie]!.doc)!.id;
    if (st.claims[lie]!.vague) check("una frase vaga va prima stretta", /insisti/.test((await a.on("object", { i: lie, doc: st.claims[lie]!.doc })).error ?? "")), await a.on("press", { i: lie });
    const before = (await a.see()).hearing!;
    const w = await a.on("object", { i: lie, doc: wrongDoc });
    check("l'atto sbagliato costa un richiamo", w.ok && w.bad && w.view.hearing!.calls === before.calls - 1 && w.view.hearing!.broken === 0);
    const g = await a.on("object", { i: lie, doc: st.claims[lie]!.doc });
    check("l'atto giusto fa crollare la testimonianza", g.ok && g.view.hearing!.broken === 1 && g.view.hearing!.stand!.done === "crollato" && Boolean(g.view.hearing!.stand!.claims[lie]!.broken));
  }
  const e = await play(a, "attento");
  check("chi sta attento vince, e la verità si sa alla fine", e.view.verdict?.won === true && e.view.verdict.votes >= TO_WIN && Boolean(e.view.verdict.truth) && e.view.verdict.recap.length >= 2, J(e.view.verdict?.votes));
  check("l'onorario arriva, e i conti si tengono", e.view.book.won === 1 && e.view.book.earned > 0 && (await a.count("win")) && (await a.count("trial")));
  check("prima di un'altra udienza si legge la sentenza", !(await a.on("start", { id: v.docket[0]!.id, lawyer: "a01" })).ok && (await a.on("close")).ok);
  check("la causa è chiusa", (await a.see()).docket[1]!.done === "vinta");
}
// ---- chi non chiede niente perde
{
  await a.dev({ fresh: true });
  const c = (await a.see()).docket[2]!;
  await a.on("take", { id: c.id, side: "accusa" }), await a.on("start", { id: c.id, lawyer: "a01" });
  await a.dev({ lean: [-30, -30, -30, -30, -30, -30, -30] });
  const e = await play(a, "muto");
  check("una giuria contraria e nessuna domanda: si perde", e.view.verdict?.won === false && e.view.verdict.pick === false && (await a.count("lose")));
  await a.on("close");
  const d = (await a.see()).docket[0]!;
  await a.on("take", { id: d.id, side: "difesa" }), await a.on("start", { id: d.id, lawyer: "a01" });
  const x = await a.on("appeal", { tone: "cuore" });
  check("alla giuria si parla una volta per testimone", x.ok && !(await a.on("appeal", { tone: "logica" })).ok);
  check("chi se ne va perde", (await a.on("quit")).view.verdict?.won === false && (await a.on("close")).ok);
}
// ---- le toghe
{
  await a.dev({ won: 30, credits: 60_000 });
  const miss: string[] = [];
  for (const L of LAWYER_IDS) {
    await a.dev({ fresh: true, set: J({ hearing: null, verdict: null }) });
    const c = (await a.see()).docket[1]!;
    await a.on("take", { id: c.id, side: "difesa" });
    const s = await a.on("start", { id: c.id, lawyer: L });
    if (!s.ok) { miss.push(`${L} ${s.error}`); continue; }
    const p = await a.on("power");
    if (!p.ok || p.view.hearing?.power) miss.push(`${L} ${p.error}`);
    if ((await a.on("power")).ok) miss.push(`${L} due volte`);
  }
  check("ogni toga sa fare la sua cosa, una volta sola", !miss.length, miss.join(" | "));
  await a.on("quit"), await a.on("close");
}
// ---- l'arresto
{
  await a.dev({ fresh: true, credits: 20_000, arrest: true });
  let v = await a.see();
  check("l'arresto apre una causa: il sequestro è provvisorio", Boolean(v.own) && v.own!.seized.credits > 0 && Boolean(v.own!.plea) && (await a.soon((m) => m.court?.own === true)));
  const cr = a.state().me.credits, seized = v.own!.seized.credits;
  await a.on("start", { id: v.own!.id, lawyer: "a04" });
  const w = await play(a, "attento");
  check("con l'assoluzione torna tutto", w.view.verdict?.won === true && !w.view.own && (await a.soon((m) => m.credits > cr + seized * 0.9 - LAWYERS.a04.fee - 1)), J([cr, seized, a.state().me.credits]));
  await a.on("close");
  await a.dev({ credits: 20_000, arrest: true });
  v = await a.see();
  const back = v.own!.plea!.back;
  check("l'accordo si firma, e torna una parte", back > 0 && back < 1 && (await a.on("plea", { do: "alza" })).ok && (await a.on("plea", { do: "firma" })).ok && !(await a.see()).own);
  await a.dev({ credits: 20_000, arrest: "framed" });
  v = await a.see();
  await a.on("start", { id: v.own!.id, lawyer: "a01" });
  await a.dev({ lean: [-60, -60, -60, -60, -60, -60, -60] });
  const l = await play(a, "muto");
  check("una condanna lascia tre strade", l.view.verdict?.pick === true && l.view.verdict.canAppeal !== null && !(await a.on("close")).ok);
  const ap = await a.on("appealCase");
  check("si ricorre, una volta sola", ap.ok && ap.view.own?.appeal === true && ap.view.own.plea === null);
  await a.on("start", { id: ap.view.own!.id, lawyer: "a01" }), await a.dev({ lean: [-60, -60, -60, -60, -60, -60, -60] });
  const l2 = await play(a, "muto");
  check("dopo l'appello niente altri ricorsi", l2.view.verdict?.canAppeal === null && !(await a.on("appealCase")).ok);
  const s = await a.on("pick", { id: "servizio" });
  check("i lavori utili sono tre, da fare in cinque giorni", s.ok && s.view.service?.items.length === 3 && !s.view.own && s.view.service.items.every((x) => x.have === 0 && x.n > 0), J(s.view?.service));
  await a.dev({ set: J({ service: null }), credits: 5000, arrest: true }), await a.dev({ late: true });
  check("chi non si presenta perde il sequestro, e basta", !(await a.see()).own && (await a.count("late")));
}
// ---- giuria, abiti, causa celebre
{
  const lies = (await a.dev({ fresh: true })).duty.lies;
  const r = await a.on("duty", { yes: !lies });
  check("chi legge gli atti vota bene, una volta al giorno", r.ok && r.view.duty.done?.right === true && !(await a.on("duty", { yes: true })).ok);
  await a.dev({ fresh: true, credits: 5000 });
  const s = await a.on("suit", { id: "papillon" });
  check("un abito si compra una volta sola", s.ok && s.view.suit === "papillon" && (await a.on("suit", { id: "solito" })).ok && (await a.on("suit", { id: "papillon" })).ok && a.state().me.credits >= 5000 - SUITS.papillon.cost - 1);
  const va = await a.see(), vb = await b.see();
  check("la causa celebre è la stessa per tutti", va.week.c.title === vb.week.c.title && J(va.week.c.jury.map((j) => j.who.id)) === J(vb.week.c.jury.map((j) => j.who.id)));
  await a.on("take", { id: va.week.c.id, side: "difesa" }), await a.on("start", { id: va.week.c.id, lawyer: "a01" });
  const e = await play(a, "attento");
  check("e finisce in classifica", e.view.verdict !== null && e.view.week.best !== null && e.view.week.board.some((x) => x.you), J(e.view.week.board));
  await a.on("close");
}
// ---- le memorie dei blu
{
  await a.dev({ credits: 9000, arrest: true });
  const id = (await a.see()).own!.id, n = (await a.dev()).m.own!.pids.length;
  const r = (await b.see()).rivals.find((x) => x.id === id);
  check("chi gioca blu vede chi è sotto processo, chi gioca rosso non firma", Boolean(r) && r!.why === null && !(await a.on("memo", { id })).ok);
  check("una memoria sola, e in aula si sente", (await b.on("memo", { id })).ok && !(await b.on("memo", { id })).ok && (await a.dev()).m.own!.pids.length >= Math.min(4, n + 1) && (await a.dev()).m.own!.memo !== null);
  await a.on("plea", { do: "firma" });
}
// ---- roba storta
{
  const nasty: unknown[] = [null, -1, 1e9, "constructor", "__proto__", {}, [], "x".repeat(4000), Number.NaN];
  let odd = 0;
  for (const cmd of ["view", "suit", "duty", "memo", "take", "prep", "start", "pick", "plea", "press", "object", "appeal", "closing", "next", "pass", "power", "nope"]) for (const x of nasty.slice(0, 5)) { const r = await a.act("court", { cmd, id: x, do: x, side: x, lawyer: x, tone: x, i: x, doc: x }); if (r.ok && !["view", "duty"].includes(cmd)) odd += 1; }
  check("le richieste sbagliate si rifiutano, e il server resta in piedi", odd === 0 && (await a.on("view")).ok, String(odd));
}
const no = lost([...new Set([...a.said, ...b.said])]);
check(`${new Set([...a.said, ...b.said]).size} frasi sentite in aula, tutte con il loro inglese`, !no.length, `${no.length}: ${no.slice(0, 10).join(" | ")}`);
console.log(fails.length ? `\n${fails.length} FALLITI: ${fails.join(" · ")}` : "\ntutto a posto");
process.exit(fails.length ? 1 : 0);
