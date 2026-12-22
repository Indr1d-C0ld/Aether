// I colpi in squadra: ritrovo, inviti, ognuno vede solo la sua parte, gli abitanti seguono chi apre, voto per uscire,
// paga e riposo, chi se ne va; una partita persa; i blu.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { HEIST_TIERS, dealPaths, resolveRound, type HeistRoomView } from "../shared/heist.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 6);
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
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
      if (m.t === "state") {
        state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
        r();
      }
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    const r = await new Promise<Res>((ok) => {
      pending.set(++seq, ok);
      ws.send(JSON.stringify({ t: "do", id: seq, a, p }));
    });
    await sleep(60);
    return r;
  };
  const until = async (f: (r: HeistRoomView | null) => boolean, ms = 9000) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(40)) if (f(state!.heist.room)) return true;
    return false;
  };
  return { handle: `${h}_${tag}`, state: () => state!, act, h: (cmd: string, p: Record<string, unknown> = {}) => act("heist", { cmd, ...p }), until, room: () => state!.heist.room! };
}

// ---- le regole, da sole
const t0 = HEIST_TIERS[0]!;
const base = { round: 0, alarm: 0, progress: 0, loot: 0 };
const P = [{ name: "A", guard: 2, lock: 1, loot: 3 }, { name: "B", guard: 0, lock: 2, loot: 2 }, { name: "C", guard: 1, lock: 3, loot: 1 }] as ReturnType<typeof dealPaths>;
const pk = (r: number | null, s: number | null, d: number | null, sp = "") => ({ regia: { path: r, special: sp.includes("r") }, scasso: { path: s, special: sp.includes("s") }, dati: { path: d, special: sp.includes("d") } });
const go = (x: ReturnType<typeof pk>) => resolveRound(base, P, x, t0).round;
check("insieme costa meno che sparsi", go(pk(1, 1, 1)).alarm < go(pk(0, 1, 1)).alarm && go(pk(0, 1, 1)).alarm < go(pk(0, 1, 2)).alarm);
check("la regia dimezza la guardia, il diversivo la toglie", go(pk(0, 0, 0)).alarm === t0.quiet + 20 && go(pk(0, 0, 0, "r")).alarm === t0.quiet);
check("senza chi apre non si prende niente", go(pk(1, null, 1)).loot === 0 && go(pk(1, null, 1)).gain === 0);
check("mai tre guardie", Array.from({ length: 3000 }, () => dealPaths()).every((x) => x.some((p) => p.guard < 2)));

const A = await bot("capo", "red");
const B = await bot("socio", "red");
const X = await bot("guardia", "blue");
for (const b of [A, B, X]) await b.act("devGrant", { xp: 1200, credits: 1000 }), await b.act("guide", { cmd: "off" });

// ---- il ritrovo
check("un colpo troppo grosso non si apre", !(await A.h("open", { tier: 2 })).ok && !(await A.h("open", { tier: "x" })).ok);
await A.h("open", { tier: 0, role: "scasso" });
await sleep(1200);
check("il ritrovo si vede fra i rossi, non fra i blu", B.state().heist.open.length === 1 && X.state().heist.open.length === 0);
const inv = await A.h("invite", { handle: B.handle });
await sleep(1100);
check("un invito arriva per posta", inv.ok && B.state().mail.some((m) => m.from === A.handle && m.subject === "Un lavoro in squadra") && !(await A.h("invite", { handle: X.handle })).ok);
const id = A.room().id;
check("un posto preso è preso", !(await B.h("join", { id, role: "scasso" })).ok || B.room().mine !== "scasso");
await B.h("join", { id, role: "regia" });
check("il blu non entra, e solo chi organizza dà il via", !(await X.h("join", { id })).ok && !(await B.h("start")).ok);
const easy = [{ name: "Tetto", guard: 0, lock: 1, loot: 3 }, { name: "Atrio", guard: 2, lock: 2, loot: 1 }, { name: "Garage", guard: 1, lock: 3, loot: 2 }];
await A.h("dev", { paths: easy });
await A.h("start");
await A.until((r) => r?.phase === "play");
await B.until((r) => r?.phase === "play");

// ---- dentro
const a = A.room();
const b = B.room();
check("ognuno vede solo la sua parte", a.paths.every((p) => p.lock && p.guard === undefined && p.loot === undefined) && b.paths.every((p) => p.guard !== undefined && p.lock === undefined && p.loot === undefined));
check("il terzo posto è di un abitante", a.seats.filter((s) => s.who !== null && s.npc).length === 1);
check("dentro un colpo non ci si collega altrove", !(await A.act("connect", { chain: ["halcyon-uni"] })).ok);
await B.h("vote", { path: 1, v: -1 });
check("il parere di uno lo vedono gli altri", await A.until((r) => { const s = r?.seats.find((x) => x.role === "regia"); return Boolean(s && s.who !== null && s.votes?.[1] === -1); }));
await A.h("pick", { path: 0 });
await B.h("pick", { path: 0 });
check("l'abitante segue chi apre", await A.until((r) => { const s = r?.seats.find((x) => x.role === "dati"); return r!.state.round > 0 || Boolean(s && s.who !== null && s.pick.path === 0); }));
check("il giro si chiude quando hanno scelto tutti", (await A.until((r) => r!.state.round === 1)) && A.room().last!.together === 3 && A.room().state.progress === 3 && A.room().state.loot >= 3);
check("a uscita chiusa non si vota", !(await A.h("exit")).ok);
for (let i = 1; i < 3; i += 1) {
  await A.h("pick", { path: 0 });
  await B.h("pick", { path: 0 });
  await A.until((r) => r!.state.round === i + 1);
}
check("nove varchi: l'uscita è aperta", A.room().state.progress === 9);
const c0 = [A.state().me.credits, B.state().me.credits];
await A.h("exit");
check("in due, uno solo non basta", A.room().phase === "play");
await B.h("exit");
await B.until((r) => r?.phase === "end");
await A.until((r) => r?.phase === "end");
const res = A.room().result!;
check("fuori: stessa paga per tutti e due, col premio di chi è in compagnia", res.won && res.pay > 0 && A.state().me.credits - c0[0]! === res.pay && B.state().me.credits - c0[1]! === res.pay && res.pay === Math.round(((A.room().state.loot * t0.unit) / 3) * 1.2));
check("conta come lavoro in squadra con un altro giocatore", (A.state().me.counters["heist:team"] ?? 0) === 1 && (B.state().me.counters["heist:won"] ?? 0) === 1);
const news = (await A.act("world")).data as { news: { text: string }[] };
check("e ne parla la Cronaca", news.news.some((n) => n.text.startsWith("Colpo in squadra") && n.text.includes(A.handle)));

// ---- subito un altro: paga ridotta; da solo con gli abitanti
await A.h("leave");
await A.h("open", { tier: 0, role: "dati" });
await A.h("start");
await A.until((r) => r?.phase === "play");
for (let i = 0; i < 6 && A.room().state.progress < 9; i += 1) {
  const n = A.room().state.round;
  await A.h("pick", { path: 0 });
  await A.until((r) => r!.phase === "end" || r!.state.round > n);
}
await A.h("exit");
await A.until((r) => r?.phase === "end");
check("da solo con due abitanti si vince; troppo presto, un quarto di paga", Boolean(A.room().result?.won && A.room().result?.rest) && A.room().result!.pay === Math.round(((A.room().state.loot * t0.unit) / 3) * 0.25));
await A.h("leave");

// ---- chi non risponde, chi se ne va, l'allarme
await A.h("open", { tier: 0, role: "scasso" });
await B.h("leave");
await B.h("join", { id: A.room().id });
await A.h("start");
await A.until((r) => r?.phase === "play");
await B.h("leave");
await sleep(1100);
check("chi molla lascia il posto a un abitante", B.state().heist.room === null && A.room().seats.every((s) => s.who !== null));
const heat = A.state().me.heat;
await A.h("dev", { alarm: 99, paths: easy });
await A.h("pick", { path: 1 });
await A.until((r) => r?.phase === "end");
check("allarme pieno: si perde, e il calore sale", A.room().result!.won === false && A.room().result!.pay === 0 && A.state().me.heat > heat);
await A.h("leave");
await A.h("open", { tier: 0, role: "scasso" });
await A.h("dev", { paths: easy });
await A.h("start");
check("chi non fa niente per due giri viene sostituito, e la squadra si scioglie", await A.until((r) => r?.phase === "end" && r.result?.pay === 0, 16000));

// ---- i blu
await X.h("open", { tier: 1, role: "regia" });
await X.h("start");
await X.until((r) => r?.phase === "play");
check("anche i blu hanno le loro retate", X.room().paths.every((p) => p.guard !== undefined) && X.room().goal === HEIST_TIERS[1]!.goal);

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
