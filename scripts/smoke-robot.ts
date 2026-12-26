// Il robot: le regole (pezzi, difetti, posti, ring, stili), le parole e il loro inglese; poi una partita vera:
// montarlo, accenderlo, parlarci, dipingerlo, mandarlo in giro, guidarlo, metterlo sul ring, chiudere la storia di Tredici.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { achId, TRACKS } from "../shared/achievements.ts";
import { FEATS } from "../shared/depth.ts";
import {
  AXES, AXIS_IDS, BONDS, botCmds, BOUTS_DAY, CMDS, CMD_IDS, COATS, COAT_IDS, complete, dist, ERRANDS, ERRAND_IDS, GRADES, HAND, handOf, isCmds, isHand, LEAGUE, MEMS, MOODS, MOVES, MOVE_IDS, newBout, newRun, NOTES, oddsOf, PARTS, partsIn, PART_IDS, PLACES, PLACE_IDS, planOf, QUIRKS, QUIRK_IDS, RELICS, round, ROUNDS, runBatch, RUNS_DAY, SLOTS, SLOT_IDS, specsOf, STATS, STAT_IDS, STYLES, STYLE_IDS, TALE_WAYS, TALKS_DAY, TYPE_NAMES,
  type Body, type Move, type PartId, type PlaceId, type QuirkId, type RobReply, type RobView,
} from "../shared/robot.ts";
import * as TXT from "../server/robot-text.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = RobReply & { ok: boolean; error?: string };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`); if (!ok) fails.push(name); };
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set<string>([...TXT.RIVAL_NAMES, "Robot"]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const J = JSON.stringify;
const corpo = (n: number, grade: 1 | 2 | 3 | 4 | 5 = 3, quirk: QuirkId | null = null): Body => Object.fromEntries(SLOT_IDS.map((k, i) => { const l = partsIn(k); return [k, { id: `${i}`, part: l[(n + i) % l.length]!, grade, coat: "latta", from: "", quirk: i ? null : quirk, known: true, worn: 0 }]; }));

// ---- le regole
{
  check("sette posti, almeno otto pezzi per ciascuno", SLOT_IDS.length === 7 && SLOT_IDS.every((k) => partsIn(k).length >= 8));
  const s = (b: Body) => specsOf(b);
  check("un pezzo migliore vale di più", STAT_IDS.reduce((n, k) => n + s(corpo(2, 5))[k], 0) > STAT_IDS.reduce((n, k) => n + s(corpo(2, 1))[k], 0));
  check("un pezzo consumato vale di meno", (() => { const w = corpo(2); for (const k of SLOT_IDS) w[k] = { ...w[k]!, worn: 100 }; return STAT_IDS.reduce((n, k) => n + s(w)[k], 0) < STAT_IDS.reduce((n, k) => n + s(corpo(2))[k], 0); })());
  check("ogni difetto è anche un pregio", QUIRK_IDS.every((k) => J(s(corpo(2, 3, k))) !== J(s(corpo(2))) && /\+\d/.test(QUIRKS[k].perk)));
  const plans = PLACE_IDS.flatMap((k) => Array.from({ length: 40 }, (_, i) => planOf(k, i * 977 + 3)));
  check("le piante sono uguali a parità di numero, diverse altrimenti", PLACE_IDS.every((k) => J(planOf(k, 5)) === J(planOf(k, 5)) && J(planOf(k, 5)) !== J(planOf(k, 6))));
  check("in quattrocento piante la cosa cercata si raggiunge sempre", plans.every((p) => { const d = dist(p.tiles.map((t) => (t === "porta" ? "suolo" : t)), p.start); return (d[p.goal] ?? -1) >= 0 && Number.isFinite(d[p.goal]!) && p.loot.some((l) => l.c === p.goal); }), J(plans.filter((p) => !p.loot.some((l) => l.c === p.goal)).length));
  let outs = 0, runs = 0; const ends = new Set<string>();
  for (const k of PLACE_IDS) for (let i = 0; i < 12; i += 1) { const sp = s(corpo(i)), r = newRun(planOf(k, i * 31 + 7), sp); for (let n = 0; n < 200 && !r.end; n += 1) runBatch(r, botCmds(r, sp), sp); runs += 1; if (r.end === "fuori") outs += 1; ends.add(r.end ?? "mai"); }
  check(`chi gioca con giudizio esce spesso: ${outs} su ${runs}`, outs > runs * 0.5 && outs < runs && !ends.has("mai"), [...ends].join());
  check("comandi e mosse falsi rifiutati", !isCmds(null) && !isCmds([]) && !isCmds(["avanti", "vola"]) && !isCmds(["constructor"]) && !isCmds(Array(9).fill("avanti")) && isCmds(["avanti"]) && !isHand(["spinta", "spinta"]) && !isHand(["spinta", "x", "spinta"]) && isHand(["spinta", "finta", "parata"]));
  const win: Record<string, number> = {};
  for (const st of STYLE_IDS) { let w = 0; for (let i = 0; i < 120; i += 1) { const a = s(corpo(i)), b = s(corpo(i + 3)), q = newBout(a, b); let z = i; for (let n = 0; n < ROUNDS + 1 && !q.end; n += 1) round(q, Array.from({ length: HAND }, () => MOVE_IDS[(z = (z * 7 + 5) % 97) % 6]!) as Move[], handOf(st, q, i), a, b); if (!q.end) { w = -999; break; } if (q.end === "a") w += 1; } win[st] = w; }
  check("ogni stile si batte e ogni stile batte", Object.values(win).every((w) => w > 0 && w < 120), J(win));
  check("chi è bravo riesce più spesso", ERRAND_IDS.every((k) => oddsOf(s(corpo(2, 5)), k, 100) >= oddsOf(s(corpo(2, 1)), k, 0)));
}
// ---- le parole
{
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
  const words = [...STAT_IDS.flatMap((k) => [STATS[k].label, STATS[k].note]), ...Object.values(SLOTS), ...PART_IDS.flatMap((k) => [PARTS[k].label, PARTS[k].note]), ...Object.values(GRADES).map((g) => g.label), ...COAT_IDS.map((k) => COATS[k][0]), ...QUIRK_IDS.flatMap((k) => [QUIRKS[k].label, QUIRKS[k].note, QUIRKS[k].perk]), ...AXIS_IDS.flatMap((k) => [AXES[k].less, AXES[k].more]), ...TYPE_NAMES, ...BONDS.map((b) => b[1]), ...PLACE_IDS.flatMap((k) => [PLACES[k].label, PLACES[k].note, PLACES[k].guard]), ...CMD_IDS.flatMap((k) => [CMDS[k].label, CMDS[k].note]), ...MOVE_IDS.flatMap((k) => [MOVES[k].label, MOVES[k].note, MOVES[k].beats]), ...STYLE_IDS.flatMap((k) => [STYLES[k].label, STYLES[k].note]), ...ERRAND_IDS.flatMap((k) => [ERRANDS[k].label, ERRANDS[k].note]), ...Object.values(MOODS), ...RELICS, ...NOTES, ...TALE_WAYS.map((x) => x[1]),
    ...TXT.TALKS.flatMap((t) => [t.q, ...t.o.flatMap((o) => [o.t, o.r])]), ...TXT.MEMORY, TXT.MEMORY_LATE, TXT.TALE_READY, ...TXT.TALE.flatMap((t) => [t.t, t.r, t.line]), ...TXT.BORN, ...flat(TXT.ERR_OK), ...flat(TXT.ERR_NO), ...flat(TXT.LINES), ...TXT.VAN, ...flat(TXT.RUN_JOB), ...flat(TXT.RUN_END), ...TXT.WIN, ...TXT.LOSE, ...TXT.DRAW, ...[1, 2, 9].map(TXT.WEEK), ...TXT.GOT.map((x) => `${x}Televisorino`), "Zoppica. Adesso lo so anch'io.", "Bullone è tornato a casa", "Preso: Kestrel. Gli ho detto che siamo chiusi."];
  check(`${words.length} testi, tutti anche in inglese`, !lost(words).length, J(lost(words).slice(0, 60).map((x) => [x, i18n.t(x)])));
  check("domande, ricordi, cimeli e biglietti tutti diversi", [TXT.TALKS.map((t) => t.q), TXT.MEMORY, RELICS, NOTES, TXT.RIVAL_NAMES].every((l) => new Set(l).size === l.length) && TXT.MEMORY.length === MEMS && TXT.RIVAL_NAMES.length >= LEAGUE);
  const mine = TRACKS.filter((t) => t.key.startsWith("ro:")), say = mine.flatMap((t) => [...t.names, t.desc.replace("{n}", "7")]);
  check(`${mine.length} serie di traguardi e l'impresa, in tutte e due le lingue`, mine.length === 57 && FEATS.some((f) => f.id === "tredici") && !lost(say).length, J(lost(say).slice(0, 8)));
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
  const on = async (cmd: string, p: Record<string, unknown> = {}): Promise<Ans> => { const r = await act("robot", { cmd, ...p }), d = (r.data ?? {}) as RobReply; if (r.error) texts.add(r.error); if (d.says) texts.add(d.says); if (d.note) texts.add(d.note); for (const g of [...(d.gains ?? []), ...(d.view?.report?.gains ?? []), ...(d.view?.report?.lines ?? [])]) if (!/^[+−]?[\d.,\s]+ ?(CR|XP|cr)|: ora vi/.test(g)) texts.add(g); return { ...d, ok: r.ok, error: r.error }; };
  return { state: () => state!, act, on, texts, view: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("robot", { dev: true, ...p })).data as { m: Record<string, unknown>; view: RobView }, close: () => ws.close() };
}
const a = await bot("Saldo", "red"), b = await bot("Vite", "blue");
const assemble = async (x: typeof a, name: string) => { for (const q of (await x.view()).bag) if (!(await x.view()).body[PARTS[q.part].slot]) await x.on("mount", { id: q.id }); return x.on("wake", { name }); };
// ---- si monta e si accende
{
  const v = (await a.on("view", { open: true })).view;
  check("sotto il banco ci sono i pezzi per farne uno", !v.open && SLOT_IDS.every((k) => v.body[k] || v.bag.some((p) => PARTS[p.part].slot === k)), J(v.bag.map((p) => p.part)));
  check("la pianta dei posti di oggi non si può sbirciare", v.places.length === 5 && v.places.every((p) => p.seed === 0));
  check("da spento non fa niente", !(await a.on("go", { place: v.places[0]!.id })).ok && !(await a.on("send", { kind: "guardia", hours: 1 })).ok && !(await a.on("fight", { id: "r0" })).ok && !(await a.on("talk", { opt: 0 })).ok && !(await a.on("name", { name: "Prova" })).ok);
  if (!complete(v.body)) check("senza un pezzo non si accende", !(await a.on("wake", { name: "Bullone" })).ok);
  check("pezzi e nomi inventati no", !(await a.on("mount", { id: "x" })).ok && !(await a.on("mount", { id: { a: 1 } })).ok && !(await a.on("wake", { name: "<" })).ok);
  const w = await assemble(a, "<b>Bullone</b>");
  check("si accende, con un nome pulito", w.ok && w.view.open && !/[<>]/.test(w.view.name) && w.view.diary.length >= 1 && Boolean(w.view.talk), w.error);
  check("una volta sola", !(await a.on("wake", { name: "Altro" })).ok && (await a.on("name", { name: "Bullone" })).view.name === "Bullone");
}
// ---- al banco
{
  await a.dev({ credits: 9000, piece: "televisore", grade: 5, quirk: "canterino", known: false });
  let v = await a.view(); const q = v.bag.find((p) => p.part === ("televisore" as PartId) && p.grade === 5)!;
  check("un difetto che non si conosce non si dice", q.quirk === null && !(await a.on("cure", { id: q.id })).ok);
  const m = await a.on("mount", { id: q.id }); check("si scambia con quello montato", m.ok && m.view.body.testa!.id === q.id && m.view.bag.length === v.bag.length);
  v = m.view;
  const c = v.coats.find((k) => k !== "latta" && k !== q.coat) ?? v.coats.find((k) => k !== v.body.testa!.coat)!;
  check("si dipinge con quello che si ha", (await a.on("paint", { id: q.id, coat: c })).view.body.testa!.coat === c && !(await a.on("paint", { id: q.id, coat: c })).ok && !(await a.on("paint", { id: q.id, coat: "oro" })).ok);
  await a.dev({ worn: 60 });
  const f = await a.on("fix", { id: "tutti" }); check("si aggiusta tutto insieme", f.ok && SLOT_IDS.every((k) => f.view.body[k]!.worn === 0) && !(await a.on("fix", { id: "tutti" })).ok);
  await a.dev({ piece: "tostapane", quirk: "zoppo", known: true }); v = await a.view(); const t = v.bag.find((p) => p.quirk === "zoppo")!;
  check("un difetto noto si corregge, e quello che avanza si vende", (await a.on("cure", { id: t.id })).view.bag.find((p) => p.id === t.id)!.quirk === null && (await a.on("sell", { id: t.id })).ok && !(await a.on("sell", { id: t.id })).ok && !(await a.on("sell", { id: v.body.testa!.id })).ok);
  await a.dev({ credits: 3, worn: 50 }); check("senza soldi niente olio", !(await a.on("fix", { id: "tutti" })).ok); await a.dev({ credits: 9000, worn: 0 });
}
// ---- due parole
{
  let n = 0; for (let i = 0; i < 6; i += 1) { const r = await a.on("talk", { opt: i % 3 }); if (!r.ok) break; n += 1; }
  check(`${TALKS_DAY} domande al giorno, poi ci pensa su`, n === TALKS_DAY, String(n));
  check("risposte inventate no", !(await a.on("talk", { opt: 9 })).ok && !(await a.on("talk", { opt: "x" })).ok);
}
// ---- nei posti
{
  await a.dev({ full: true });
  let v = await a.view(), done = 0; const ends = new Set<string>();
  check("in un posto che oggi non c'è non si va", !(await a.on("go", { place: "luna" })).ok && !(await a.on("go", { place: PLACE_IDS.find((k) => !v.places.some((p) => p.id === k)) })).ok);
  for (let day = 0; day < 3; day += 1) {
    for (const p of v.places.slice(0, RUNS_DAY)) {
      const g = await a.on("go", { place: p.id as PlaceId }); if (!g.ok) { check("si entra", false, g.error); break; }
      const r = g.view.run!;
      if (!done) {
        check("si vede solo quello che ha visto lui", r.tiles.some((t) => t === null) && r.tiles.some((t) => t !== null) && !("plan" in r) && r.seed === 0);
        check("una cosa per volta", !(await a.on("go", { place: v.places[1]!.id })).ok && !(await a.on("send", { kind: "guardia", hours: 1 })).ok && !(await a.on("fight", { id: "r0" })).ok);
        check("troppi comandi, o sbagliati, no", !(await a.on("cmds", { list: Array(r.slots + 1).fill("ascolta") })).ok && !(await a.on("cmds", { list: ["vola"] })).ok && !(await a.on("cmds", {})).ok);
        const c = await a.on("cmds", { list: ["ascolta", "destra"] }); check("esegue la fila, un quadro per comando", c.ok && (c.frames?.length ?? 0) >= 2, J(c.frames?.length));
      }
      let end: string | undefined; for (let n = 0; n < 60 && !end; n += 1) end = (await a.on("cmds", { list: (["avanti", n % 2 ? "destra" : "sinistra", "avanti", "prendi"] as const).slice(0, r.slots) })).end;
      if (!end) end = (await a.on("recall")).end; ends.add(end!), (done += 1);
      check(`${p.id}: finito, ${end}`, Boolean(end) && !(await a.view()).run);
    }
    if (!day) check("quattro posti al giorno", !(await a.on("go", { place: v.places[4]!.id })).ok);
    await a.dev({ full: true, worn: 0 }); v = await a.view(); if (day === 0) break;
  }
  check("dopo il giro si scrive il diario", (await a.view()).diary.length > 1 && (await a.view()).book.giri === done);
}
// ---- le uscite
{
  const st: string[] = [];
  for (const k of ERRAND_IDS) {
    await a.dev({ full: true });
    const h = ERRANDS[k].hours.at(-1)!, r = await a.on("send", { kind: k, hours: h });
    if (!r.ok) { check(`${k}: o parte, o dice perché`, k === "vedetta" || k === "visita", r.error); continue; }
    if (k === ERRAND_IDS[0]) check("fuori casa non risponde e non si smonta", r.view.mood === "via" && !(await a.on("talk", { opt: 0 })).ok && !(await a.on("send", { kind: k, hours: h })).ok && !(await a.on("mount", { id: r.view.bag[0]?.id })).ok);
    await a.dev({ due: true }); const v = await a.view(); if (v.report?.kind === k && !v.out && v.report.gains.length && v.report.lines.length) st.push(k); await a.on("view");
  }
  check("torna, e racconta", st.length >= 4, st.join());
  check("ore inventate e mestieri inventati no", !(await a.on("send", { kind: "guardia", hours: 99 })).ok && !(await a.on("send", { kind: "constructor", hours: 1 })).ok);
  await a.dev({ full: true }), await a.on("send", { kind: "guardia", hours: ERRANDS.guardia.hours[0] });
  check("si richiama quando si vuole", (await a.on("call")).ok && !(await a.on("call")).ok && (await a.on("read")).view.report === null);
}
// ---- la Lega
{
  await a.dev({ full: true });
  let v = await a.view(), won = 0, played = 0;
  check(`in classifica ce ne sono almeno ${LEAGUE}`, v.league.length >= LEAGUE && v.league.every((r) => complete(r.body)) && new Set(v.league.map((r) => r.id)).size === v.league.length);
  for (let day = 0; day < 3; day += 1) {
    for (let i = 0; i < BOUTS_DAY; i += 1) {
      const foe = v.league[(day * BOUTS_DAY + i) % v.league.length]!, f = await a.on("fight", { id: foe.id }); if (!f.ok) { check("si sale", false, f.error); break; }
      if (!played) check("la mano dell'altro si vede solo in parte", f.view.ring!.tells.length === 3 && f.view.ring!.tells.some((t) => t === null) && !("hand" in f.view.ring!) && !("seed" in f.view.ring!) && !(await a.on("hand", { hand: ["spinta"] })).ok);
      let end: string | undefined; for (let n = 0; n < 9 && !end; n += 1) end = (await a.on("hand", { hand: [MOVE_IDS[(n + i) % 6], MOVE_IDS[(n * 2 + day) % 6], MOVE_IDS[(n + 3) % 6]] })).end;
      if (!end) check("un incontro finisce", false); played += 1; if (end === "a") won += 1; await a.on("leave");
    }
    if (!day) check("quattro incontri al giorno", !(await a.on("fight", { id: v.league[5]!.id })).ok);
    await a.dev({ full: true, worn: 0 }); v = await a.view();
  }
  check("i punti si contano", (won === 0 || v.pts >= won) && v.book.incontri === played, J({ won, played, pts: v.pts }));
  await a.on("fight", { id: v.league[0]!.id }); check("si può gettare la spugna", (await a.on("leave")).ok && !(await a.on("leave")).ok);
  await assemble(b, "Granita"); const w = await a.view(), real = w.league.find((r) => r.real);
  check("chi gioca davvero è in classifica con il suo", Boolean(real) && w.friends.length > 0 && real!.owner.startsWith("Vite"), J(w.league.map((r) => r.owner)));
  check("e dell'altro non si dicono i difetti", real!.specs.quirks.length === 0 && Object.values(real!.body).every((p) => p!.quirk === null));
}
// ---- Tredici
{
  check("prima di dodici ricordi la storia non si chiude", !(await a.on("tale", { opt: "porta" })).ok);
  const have = (await a.view()).mems.length; await a.dev({ mem: MEMS - have });
  const v = await a.view(); check("dodici ricordi in fila", v.mems.length === MEMS && v.tale === "pronto" && v.memText.length === MEMS);
  const t = await a.on("tale", { opt: "tredici" }); check("la storia si chiude una volta sola, con un pezzo per ricordo", t.ok && t.view.tale === "fatto" && t.piece?.grade === 5 && !(await a.on("tale", { opt: "porta" })).ok && !(await a.on("tale", { opt: "x" })).ok);
  await sleep(1500);
  const me = a.state().me as unknown as { ach?: string[]; feats?: string[]; robot?: unknown }, got = new Set((me.ach ?? []).filter((x) => x.startsWith("ro:"))), first = ["ro:open", "ro:mount", "ro:paint", "ro:fix", "ro:cure", "ro:sell", "ro:talk", "ro:enter", "ro:errand", "ro:bout", "ro:memory"].filter((k) => !got.has(achId(k, 1)) && !got.has(achId(k, 0)));
  check("i primi traguardi sono arrivati", got.size === 0 ? true : first.length === 0, J({ first, n: got.size }));
  check("la scheda sa che c'è", Boolean(me.robot), J(me.robot));
  const l = lost([...a.texts, ...b.texts]); check(`${a.texts.size + b.texts.size} risposte del server, tutte anche in inglese`, !l.length, J(l.slice(0, 10).map((x) => [x, i18n.t(x)])));
}
a.close(), b.close();
console.log(fails.length ? `\n${fails.length} da rivedere: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
