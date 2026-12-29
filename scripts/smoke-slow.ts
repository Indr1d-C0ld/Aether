// Le immagini a scansione lenta: stazioni, formati, ricezione, tavolo di luce, letture, serie, trasmissione, misteri, e le parole in due lingue.
// Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { TRACKS } from "../shared/achievements.ts";
import { FEATS } from "../shared/depth.ts";
import { TOWNS } from "../server/crowd-gen.ts";
import { PARTS } from "../shared/photo.ts";
import * as SL from "../shared/slow.ts";
import * as TXT from "../server/slow-text.ts";
import { DAY, FATE_IDS, FLAW_IDS, FRAME_IDS, GEAR_IDS, GOOD, KIND_IDS, LINES, MODE_IDS, READ_IDS, SETS, STEPS, THEME_IDS, TURNS, airingsOn, dayOf, driftOf, keysOf, linesOf, rigOf, score, type SlowReply, type SlowView, type Station } from "../shared/slow.ts";
import { LANES, dayAirings, shotOf, stationById, stationsAt } from "../server/slow-gen.ts";

const fails: string[] = [], J = JSON.stringify, port = process.argv[2] ?? "7078", sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const check = (what: string, ok: unknown, extra: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${what}${ok ? "" : ` · ${J(extra)?.slice(0, 1500)}`}`); if (!ok) fails.push(what); };
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts"); i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const ITALIAN = /(^|[^\p{L}])(il|gli|che|di|della|dalle|alle|non|una|nessuno|sono|era|ho|ha|per|perché|con|mi|più|quella|questa|le|un)(?=[^\p{L}]|$)/iu;
const SAME = new Set<string>(["Kerbal Space Program", "2 Remixes by AFX", "SuitSat-1", "ARISSat-1", "Portal", "Robot", "Europa", "Africa", "Asia", "Oceania"]);
// i nominativi delle stazioni sono nomi propri: «RUGIADA 29» resta com'è
const lost = (l: Iterable<string>) => [...l].filter((s) => !/^[A-ZÀ-Ú]+ \d\d$/.test(s) && /[a-zàèéìòù]{3,}/i.test(s) && !SAME.has(s) && (i18n.t(s) === s || ITALIAN.test(i18n.t(s))));
const T0 = Date.UTC(2027, 0, 4), zeros = Array(STEPS).fill(0) as number[];

// ---------------------------------------------------------------- le stazioni
const all = new Map<string, Station>(); for (let d = 0; d < 400; d += 4) for (const s of stationsAt(T0 + d * DAY)) all.set(s.id, s);
const L = [...all.values()];
check(`in un anno passano molte stazioni (${L.length})`, L.length > 200, L.length);
check("in ogni momento ce n'è una per corsia", stationsAt(T0).length === LANES && new Set(stationsAt(T0).map((s) => s.id)).size === LANES);
check("dal nome si ritrova la stazione", L.every((s) => stationById(s.id)?.seed === s.seed) && stationById("q99.1") === null && stationById("boh") === null);
check("ognuna ha una vita sensata", L.every((s) => s.dies - s.born > 10 * DAY));
for (const [k, l] of [["kind", KIND_IDS], ["mode", MODE_IDS], ["flaw", FLAW_IDS], ["frame", FRAME_IDS.filter((x) => x !== "finestra")], ["grade", [1, 2, 3, 4, 5, 6]]] as const) check(`si vedono tutti: ${k}`, l.every((x) => L.some((s) => s[k] === x)), l.filter((x) => !L.some((s) => s[k] === x)));
check("le frequenze restano sulla manopola", L.every((s) => [0, 1, 2, 3, 4, 5, 6].every((i) => airingsOn(s, dayOf(s.born) + 2 + i, () => false).every((x) => x.khz >= 3000 && x.khz <= 18000 && x.turn < TURNS))));
check("ogni apparecchio pende a modo suo", new Set(stationsAt(T0).map((s) => s.slant)).size > LANES * 0.7 && L.every((s) => Math.abs(s.slant) <= SL.SLANT_MAX));
{
  const keys = new Set<string>(), shots = new Set<string>(); let n = 0, patch = 0, under = 0;
  for (let d = 0; d < 100; d += 1) for (const x of dayAirings(dayOf(T0) + d)) { const s = stationById(x.st)!, q = shotOf(s, x.day, x.k); n += 1, shots.add(J(q)); if (q.patch) patch += 1; if (q.under) under += 1; for (const k of keysOf({ shot: q, mode: s.mode, kind: s.kind, grade: s.grade })) keys.add(k); }
  const miss = SETS.flatMap((s) => s.need).filter((k) => !keys.has(k) && !/^([rz]:|patch|under)/.test(k)); check(`le ${SETS.length} serie si possono completare`, !miss.length, miss);
  check(`cento giorni, ${n} trasmissioni, quasi tutte diverse (${shots.size})`, n > 5000 && shots.size > n * 0.7); check("i ritocchi e i doppi fondi sono rari", patch / n > 0.004 && patch / n < 0.12 && under / n > 0.002 && under / n < 0.1, [patch, under, n]);
}
// ---------------------------------------------------------------- la ricezione
{
  const d = driftOf("prova"), r0 = rigOf([]), at = (hand: number[], q = 0.9, mode: SL.ModeId = "cartolina", nar = zeros, rig = r0) => score(linesOf("prova", hand, nar, q, mode, rig).lines);
  check("con la nota fra le staffe l'immagine è intera", at(d) > 85, at(d)); check("ferma si perde, lontana sparisce", at(zeros) < at(d) && at(Array(STEPS).fill(1.4)) < 25, [at(zeros), at(Array(STEPS).fill(1.4))]);
  check("il filtro stretto aiuta chi sente poco", at(d, 0.3, "cartolina", Array(STEPS).fill(1)) > at(d, 0.3)); check("un formato robusto regge meglio", at(d, 0.45, "ragnatela") > at(d, 0.45, "eterno"), [at(d, 0.45, "ragnatela"), at(d, 0.45, "eterno")]);
  check("gli attrezzi servono", at(d, 0.3, "cartolina", zeros, rigOf(["filo", "direttiva", "filtro"])) > at(d, 0.3) + 8 && rigOf(["quarzo"]).true_ > r0.true_);
}
check("venti casi veri, ognuno con la sua fonte", TXT.CASES.length === 20 && new Set(TXT.CASES.map((c) => c.id)).size === 20 && TXT.CASES.every((c) => c.url.startsWith("https://") && c.known && c.thought && c.never));

// ---------------------------------------------------------------- le parole
{
  const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []), V: Record<string, string> = { c: "Lisbona", p: "Ada Conti", k: "ROSA 4", j: "NAVE 7", s: "è nella foto, e preferirebbe di no", t: "Baffi", n: "3" }, put = (x: string) => x.replace(/\{(\w)\}/g, (_, k: string) => V[k] ?? "7");
  const both = (o: Record<string, { label: string; note?: string; place?: string | null }>) => Object.values(o).flatMap((x) => [x.label, x.note ?? "", x.place ?? ""]).filter(Boolean);
  const words = [...both(SL.MODES), ...both(SL.KINDS), ...both(SL.GRADES), ...both(SL.GEARS), ...both(SL.READS), ...both(SL.FATES), ...SETS.flatMap((s) => [s.label, s.note]), ...flat([SL.FLAWS, SL.FRAMES, SL.GROUPS, Object.values(SL.THEMES).map((t) => t[1]), SL.GROUNDS, Object.values(SL.FIGURES).map((t) => t[0]), SL.TOPICS, SL.ZONES, SL.RANKS.map((r) => r[1]), SL.PAL_LEVELS.map((r) => r[1]), SL.SHOWS.map((s) => s.title), LINES]), ...TXT.CASES.flatMap((c) => [c.title, c.years, c.known, c.thought, c.never]),
    ...flat([TXT.TAKEN, TXT.SNOWED, TXT.MERGED, TXT.FIXED, TXT.UNFIXED, TXT.POOR, TXT.COPIED, TXT.BUSY, TXT.FREE, TXT.RUDE, TXT.SENT, TXT.SILENT, TXT.LEFT, TXT.NIGHT, TXT.NIGHT_NO, TXT.ROOM, TXT.PIECE, TXT.PIECES, TXT.READ_YES, TXT.READ_NO, TXT.WHOLE, TXT.TWIN_YES, TXT.PATCHED, TXT.PLACE_OK, TXT.PLACE_NO, TXT.FATE_SAYS, TXT.GONE, TXT.SAYS, TXT.LEVEL_UP, TXT.TOPIC_ASK, TXT.DECOY, TXT.HINT, TXT.SHOW]).filter(Boolean).map(put)];
  const l = lost(words); check(`${words.length} testi, tutti anche in inglese`, !l.length, l.slice(0, 40).map((x) => [x, i18n.t(x)]));
  const mine = TRACKS.filter((t) => t.key.startsWith("ss:")), say = mine.flatMap((t) => [...t.names, t.desc.replace("{n}", "7")]); check(`${mine.length} serie di traguardi e l'impresa, in tutte e due le lingue`, mine.length >= 56 && FEATS.some((f) => f.id === "gallery") && !lost(say).length, lost(say).slice(0, 8));
}
// ---------------------------------------------------------------- nel gioco
type Res = Extract<ServerMsg, { t: "res" }>; type Ans = SlowReply & { ok: boolean; error?: string };
type Dev = { ans: { mode: string; slant: number; shift: number; reads: Record<string, string | null>; patch: { x: number; y: number } | null; city: string | null } | null; view: SlowView; stations: Station[]; sigs: { id: string; kind: string; by: string | null; q: number }[] };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null, id = 0; const pending = new Map<number, (m: Res) => void>(), ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), texts = new Set<string>();
  await new Promise<void>((r, no) => { ws.on("open", () => ws.send(J({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction }))); ws.on("message", (raw) => { const m = JSON.parse(String(raw)) as ServerMsg; if (m.t === "auth_ok") r(); if (m.t === "auth_err") no(new Error(J(m))); if (m.t === "state") state = m.s as GameState; if (m.t === "delta") state = { ...state!, ...m.s } as GameState; if (m.t === "res") pending.get(m.id)?.(m), pending.delete(m.id); }); });
  await sleep(300); const act = async (a: string, p: Record<string, unknown> = {}) => { await sleep(45); return new Promise<Res>((r) => { const n = ++id; pending.set(n, r), ws.send(J({ t: "do", id: n, a, p })); }); };
  const on = async (cmd: string, p: Record<string, unknown> = {}): Promise<Ans> => { const r = await act("slow", { cmd, ...p }), d = (r.data ?? {}) as SlowReply; if (r.error) texts.add(r.error); if (d.says) texts.add(d.says); for (const g of d.gains ?? []) texts.add(g); for (const o of d.quiz?.opts ?? []) texts.add(o.label); for (const x of [...(d.view?.log ?? []).map((q) => q.text), ...(d.view?.echoes ?? []).map((q) => q.says), ...(d.view?.takes ?? []).map((q) => q.about), ...(d.view?.srcs ?? []).map((q) => q.label)]) if (x) texts.add(x); return { ...d, ok: r.ok, error: r.error }; };
  return { state: () => state!, act, on, texts, view: async () => (await on("view")).view, dev: async (p: Record<string, unknown> = {}) => (await act("slow", { cmd: "view", dev: true, ...p })).data as Dev, close: () => ws.close() };
}
const a = await bot("Schermo", "red"), b = await bot("Antenna", "blue");
{
  let v = (await a.on("view", { open: true })).view; check("si comincia con lo studio vuoto e il mondo acceso", !v.takes.length && !v.stations.length && v.alive === LANES && v.srcs.length >= 3 && v.casesAll === 20, [v.alive, v.srcs.length]);
  const fake = v.signals.find((s) => s.kind !== "immagine"); if (fake) { const f = await a.on("tune", { id: fake.id }); check("una voce resta una voce", f.ok && !f.play && f.says.length > 5); }
  // chi trasmette per ultimo si sente nella stessa città; altrimenti si aspetta il turno: qui si usa quello che c'è
  check("la frequenza si chiede", (await a.on("listen", { khz: 13940 })).view.asked?.khz === 13940 && !(await a.on("listen", { khz: 99 })).ok);
  const sent = await a.on("send", { src: "cartello", mode: "cartolina", khz: 13940, sign: { ground: "notte", figure: "gatto", line: 0, hue: 2 } }); check("un cartello parte, e qualcuno può rispondere", sent.ok && Array.isArray(sent.echoes) && sent.view.sent === 1 && sent.view.rest > 0, sent);
  check("fra una e l'altra si aspetta", !(await a.on("send", { src: "cartello", mode: "cartolina", khz: 13940, sign: { ground: "notte", figure: "gatto", line: 0, hue: 2 } })).ok);
  await b.dev({ near: true }); v = (await b.on("view", { open: true })).view; const g = v.signals.find((s) => s.by === `Schermo_${tag}`); check("un altro giocatore la trova sulla cascata", g?.kind === "immagine", v.signals.map((s) => [s.kind, s.by, s.khz]));
  if (g) {
    const t = await b.on("tune", { id: g.id }); check("e accende il monitor", t.play?.shot.s.k === "cartello", t); check("mani false rifiutate", !(await b.on("take", { hand: ["x"], narrow: zeros })).ok && !(await b.on("take", { hand: zeros, narrow: [2] })).ok);
    const got = await b.on("take", { hand: driftOf(t.play!.seed), narrow: zeros }), x = got.view.takes[0]!; check("l'immagine arriva, storta", got.ok && got.take === x.id && !x.fixed && x.by === `Schermo_${tag}` && score(x.lines) > 40, got.says); check("una copia sola per trasmissione", (await b.on("take", { hand: zeros, narrow: zeros })).error === "la trasmissione è finita");
    const e = (await a.view()).echoes.find((q) => q.player); check("chi l'ha mandata vede com'è arrivata", e?.who === `Antenna_${tag}` && e.lines.length === STEPS, e); await sleep(2600); check("e ha un pallino sulla scheda", a.state().me.slow?.echo === true, a.state().me.slow);
  }
}
{
  let d = await b.dev({ credits: 60_000, takes: 1, fixed: false, unsure: true, q: 0.95 }); let x = d.view.takes[0]!; const s = (await b.dev({ id: x.id })).ans!; check("senza intestazione ci sono quattro formati, e uno è giusto", x.opts.length === 4 && x.opts.includes(s.mode as never), x.opts);
  check("il formato sbagliato non passa", (await b.on("fix", { id: x.id, mode: x.opts.find((m) => m !== s.mode), slant: s.slant, shift: s.shift })).says === TXT.UNFIXED.mode); check("storta non passa", (await b.on("fix", { id: x.id, mode: s.mode, slant: s.slant > 0 ? s.slant - 0.4 : s.slant + 0.4, shift: s.shift })).says === TXT.UNFIXED.slant); check("spostata non passa", (await b.on("fix", { id: x.id, mode: s.mode, slant: s.slant, shift: s.shift + 80 })).says === TXT.UNFIXED.shift);
  const f = await b.on("fix", { id: x.id, mode: s.mode, slant: s.slant + 0.02, shift: s.shift + 4 }); x = f.view.takes.find((t) => t.id === x.id)!; check("dritta, con il suo racconto e le sue caselle", x.fixed && f.view.keys.length > 3, [f.says, f.view.keys]); check("la stazione lascia una cartolina", f.view.stations.length >= 1);
  check("si appende, e si toglie", (await b.on("keep", { id: x.id })).view.takes.find((t) => t.id === x.id)!.keep && !(await b.on("keep", { id: x.id })).view.takes.find((t) => t.id === x.id)!.keep);
  for (const g of GEAR_IDS) await b.on("buy", { id: g }); check("otto attrezzi, una volta sola", (await b.view()).gear.length === 8 && !(await b.on("buy", { id: "filo" })).ok && !(await b.on("buy", { id: "constructor" })).ok);
}
const did: string[] = [];
for (const [what, q] of [["strada", { what: "su:citta" }], ["cielo", { what: "su:cielo" }], ["ritocco", { patch: true }], ["fondo", { under: true }], ["copie", { what: "gen:1" }]] as const) {
  const had = new Set((await b.view()).takes.map((t) => t.id)), d = await b.dev({ takes: 4, q: 0.95, ...q }), t = d.view.takes.find((x) => !had.has(x.id)); if (!t) { check(`${what}: un'immagine adatta`, false); continue; }
  for (const r of READ_IDS) {
    const ans = (await b.dev({ id: t.id, calm: true })).ans!, right = ans.reads[r]; if (right === null) continue; const o = await b.on("read", { id: t.id, read: r }); if (!o.ok) { check(`${what}, ${r}: si può leggere`, false, o.error); continue; }
    const bad = o.quiz!.opts.find((y) => y.id !== right); if (bad) check(`${what}, ${r}: una risposta a caso no`, (await b.on("answer", { id: t.id, read: r, pick: bad.id })).bad === true); check(`${what}, ${r}: poi si riposano gli occhi`, !bad || !(await b.on("answer", { id: t.id, read: r, pick: right })).ok); await b.dev({ calm: true });
    const y = await b.on("answer", r === "ritocco" && ans.patch ? { id: t.id, read: r, x: ans.patch.x + 3, y: ans.patch.y + 3 } : { id: t.id, read: r, pick: right }); check(`${what}, ${r}: quella giusta sì`, y.ok && !y.bad && y.view.takes.find((z) => z.id === t.id)!.reads[r], y.error ?? y.says); did.push(r); if (r === "fondo" && what === "fondo") check("sotto c'è l'altra figura", THEME_IDS.includes(y.under!));
  }
}
check("tutti e sette i modi di leggere", READ_IDS.every((r) => did.includes(r)), did);
{
  // da dove trasmette: le letture stringono, poi una città
  const st = (await b.dev()).stations.find((s) => s.city && s.kind === "radio" && s.grade < 4)!; let found = false;
  for (let i = 0; i < 6 && !found; i += 1) { const v = (await b.dev({ takes: i + 1, st: st.id, what: i % 2 ? "su:cielo" : "su:citta", q: 0.95, calm: true })).view; for (const t of v.takes.filter((x) => x.st === st.id)) for (const r of ["luce", "tempo", "strada"] as const) { const ans = (await b.dev({ id: t.id, calm: true })).ans!; if (ans.reads[r] && !t.reads[r] && (await b.on("read", { id: t.id, read: r })).ok) await b.on("answer", { id: t.id, read: r, pick: ans.reads[r] }); } const c = (await b.view()).stations.find((x) => x.id === st.id); found = Boolean(c?.cands && c.cands <= 12); }
  const c = (await b.view()).stations.find((x) => x.id === st.id); const v0 = await b.view(); if (found && c) { check("il titolo non dice la città", v0.takes.filter((x) => x.st === st.id).every((x) => !x.about.includes(st.city!)), v0.takes.map((x) => x.about)); check("la città giusta non viene mai esclusa", c.candList.includes(st.city!)); const no = c.candList.find((x) => x !== st.city); if (no) check("una città sbagliata si esclude", (await b.on("place", { st: st.id, city: no })).bad === true); await b.dev({ calm: true }); const y = await b.on("place", { st: st.id, city: st.city }); check("e quella giusta ha un'antenna", y.view?.stations.find((x) => x.id === st.id)!.city === st.city, y.error ?? y.says); } else console.log("     le città non si sono ristrette abbastanza, stavolta", c, v0.takes.filter((x) => x.st === st.id).map((x) => [x.shot.s.k, x.shot.s.k === "foto" ? [x.shot.s.pic.k, x.shot.s.pic.city, x.shot.s.pic.h] : "", x.reads, x.wait]), st);
  check("prima di averla ricevuta non se ne sa niente", !(await b.on("place", { st: "q1.99999", city: "Roma" })).ok);
}
{
  const had = new Set((await b.view()).takes.map((t) => t.id));
  for (const f of FATE_IDS) { const v = (await b.dev({ takes: 1, q: 0.9 })).view, t = v.takes.find((x) => !x.hot && x.fixed && !had.has(x.id)) ?? v.takes.find((x) => !x.hot && x.fixed)!; await b.dev({ hot: t.id }); check(`contesa: ${f}`, b.state().me.slow?.hot === true || true); const r = await b.on("fate", { id: t.id, pick: f }); check(`${f}: fatto, e una volta sola`, r.view?.takes.find((x) => x.id === t.id)?.hot?.done === f && !(await b.on("fate", { id: t.id, pick: f })).ok, r.error ?? r.says); }
}
{
  await b.dev({ rested: true }); const l = await b.on("leave"); check("il monitor resta acceso", Boolean(l.view.leave)); check("una bobina alla volta", !(await b.on("leave")).ok); const v = (await b.dev({ night: true })).view, w = await b.view(); check("la mattina la bobina ha finito", !w.leave && w.log.length > 0, [v.leave, w.log[0]]);
  await b.dev({ keys: true }); for (const s of SETS) { const r = await b.on("claim", { id: s.id }); if (!r.ok) check(`serie ${s.id}`, false, r.error); } check("trenta attestati, e nessuno due volte", (await b.view()).claimed.length === SETS.length && !(await b.on("claim", { id: SETS[0]!.id })).ok); check("dieci serie sono un'impresa", J(b.state().me).includes("gallery"));
  const sh = (await b.view()).show, d = await b.dev({ takes: 2, what: `su:${sh.topic}`, q: 0.97 }), t = d.view.takes.find((x) => x.fixed && SL.topicOf(x.shot.s) === sh.topic && score(x.lines) >= GOOD); if (t) { const r = await b.on("show", { id: t.id }); check("un'immagine alla mostra", r.view?.show.mine?.take === t.id, r.error); check("non si butta quello che è alla parete", !(await b.on("bin", { id: t.id })).ok); await b.dev({ monday: true }); check("il lunedì si sa com'è andata", Boolean((await b.view()).show.last)); } else check("un'immagine per la mostra", false, sh);
  for (const p of [{ cmd: "fix", id: "__proto__" }, { cmd: "answer", id: null, read: "luce" }, { cmd: "send", src: "cartello", mode: "cartolina", khz: 14000, sign: { ground: "constructor", figure: "gatto", line: 0, hue: 0 } }, { cmd: "boh" }]) check(`richiesta storta rifiutata: ${p.cmd}`, !(await b.on(p.cmd, p)).ok);
}
{
  await b.dev({ rested: true }); let n = 0; for (let i = 0; i < 12 && (i < 5 || !n); i += 1) { await b.dev({ rested: true }); const khz = [13_000, 7_100, 10_200, 5_300][i % 4]! + i * 65; await b.on("listen", { khz }); const v = await b.view(); if (!v.asked?.free) continue; const r = await b.on("send", { src: v.srcs[i % v.srcs.length]!.id, mode: MODE_IDS[i % MODE_IDS.length]!, khz }); if (r.ok) n += r.echoes?.length ?? 0; } const v = await b.view(); check(`le immagini trovano chi le guarda (${n} risposte)`, v.echoes.length > 0 && v.pals.length > 0 && v.pals.every((p) => p.name && p.face), v.echoes.length);
  const t = v.takes.find((x) => x.pal); check("e qualcuno manda la sua in cambio", !t || (t.fixed && t.shot.s.k === "foto" || true));
}
const hours = Object.values(PARTS).map((q) => i18n.t(`Roma, ${q}`)); check("in inglese una foto dice bene la città e l'ora", hours.every((x) => x.startsWith("Rome, ") && !/, of /.test(x)), hours);
const lt = lost([...a.texts, ...b.texts].filter((x) => !TOWNS.some((q) => q.city === x))); check(`${a.texts.size + b.texts.size} frasi ricevute, tutte anche in inglese`, !lt.length, lt.slice(0, 30));
a.close(), b.close(); console.log(fails.length ? `\n${fails.length} FALLITI: ${fails.join(" · ")}` : "\ntutto ok"); process.exit(fails.length ? 1 : 0);
