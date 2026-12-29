// La gente: il polso del mondo, parlare con chi non si conosce, la fiducia che apre le porte (agenda, presentazioni,
// piaceri), le storie a scelte, i ritrovi, i colpi in programma, chi c'è in un sistema, e i residenti su IRC.
// Uso: scripts/test-all.sh
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import WebSocket from "ws";
import { LOOKS } from "../client/src/faces-data.ts";
import type { GameState, IrcEvent, ServerMsg } from "../shared/types.ts";
import { HOW, TRUST, type CrowdNow, type NodeCrowd, type PersonView, type StreetView } from "../shared/crowd.ts";
import { JUDGE_IDS, LAWYER_IDS } from "../shared/court.ts";
import { TRICK_IDS, VOLTO_IDS, faceOf } from "../shared/alias.ts";
import { LONERS, agendaOf, HOBBIES, RESIDENTS, tiesOf } from "../server/crowd-gen.ts";
import { WORLD } from "../server/worldgen.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
function enter(handle: string, faction: "red" | "blue") {
  return new Promise<{ ws: WebSocket; err: string | null }>((r) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r({ ws, err: null });
      if (m.t === "auth_err") r({ ws, err: m.error });
    });
  });
}
async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const irc: IrcEvent[] = [];
  const pending = new Map<number, (m: Res) => void>();
  const { ws } = await enter(`${h}_${tag}`, faction);
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw)) as ServerMsg;
    if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
    if (m.t === "irc") irc.push(m.ev);
    if (m.t === "res") pending.get(m.id)?.(m);
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(60);
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  const crowd = (cmd: string, p: Record<string, unknown> = {}) => act("crowd", { cmd, ...p });
  const now = async () => (await crowd("now")).data as CrowdNow;
  const who = async (id: string) => (await crowd("who", { id })).data as PersonView;
  return { state: () => state!, act, crowd, now, who, irc };
}
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};

// ---- il polso del mondo
const R = await bot("curiosa", "red");
const B = await bot("ronda", "blue");
await R.act("devGrant", { xp: 3000, credits: 50000 });
await B.act("devGrant", { xp: 3000, credits: 50000 });
let v = await R.now();
{
  // una settimana di tutti: nessun buco, e in custodia, in viaggio o alla questura ci si finisce solo per un motivo
  const today = Math.floor(Date.now() / 86400_000), odd = ["cella", "viaggio", "questura", "colpo"];
  let holes = 0, wrong = 0;
  for (const r of RESIDENTS)
    for (let d = today; d < today + 7; d += 1) {
      const g = agendaOf(r, d, { city: r.city, trade: r.trade, job: r.job, extras: [] });
      if (g[0]!.from !== 0 || g.at(-1)!.to !== 24 || g.some((x, i) => i > 0 && x.from !== g[i - 1]!.to)) holes += 1;
      if (g.some((x) => odd.includes(x.act))) wrong += 1;
    }
  check(`2555 giornate senza buchi (${holes}) e senza motivi inventati (${wrong})`, !holes && !wrong && !HOBBIES.some((h) => odd.includes(h)));
}
{
  const ROBES = [...LAWYER_IDS, ...JUDGE_IDS, ...VOLTO_IDS.flatMap((_, i) => TRICK_IDS.map((t) => faceOf(i, t).id))]; // chi sta in aula, e le facce sotto il trucco
  // i volti: uno a testa, tutti diversi. Se cambiano gli abitanti si rifanno con scripts/faces/build.py
  const dir = new URL("../client/public/art/crowd/", import.meta.url);
  const lost = RESIDENTS.filter((r) => !existsSync(new URL(`${r.id}.png`, dir)) || !/^[0-9a-f]{21}[bzscmlwtdukr][TNGLDCHS][-fgmxs][-on][-cw][-iet][avg]$/.test(LOOKS[r.id] ?? "")).map((r) => r.id);
  const files = readdirSync(dir);
  const kinds = new Set(files.map((f) => createHash("md5").update(readFileSync(new URL(f, dir))).digest("hex")));
  check(`un ritratto a testa, tutti diversi (mancano ${lost.length})`, !lost.length && files.length === RESIDENTS.length + LONERS.length + ROBES.length && ROBES.every((k) => files.includes(`${k}.png`)) && LONERS.every((r) => files.includes(`${r.id}.png`)) && kinds.size === files.length);
}
check("365 persone, quasi tutte sveglie la sera", v.all === 365 && RESIDENTS.length === 365 && v.up > 250 && v.on > 20 && v.out > 20);
check("il mondo racconta quello che fanno, una riga dopo l'altra", v.moments.length > 15 && new Set(v.moments.map((m) => m.text)).size > v.moments.length * 0.7);
check("chi non si conosce non ha nome", v.met === 0 && v.moments.filter((m) => m.pid).every((m) => !m.known));
check("ci sono storie in corso e ritrovi in programma", v.stories.length > 0 && v.gathers.length > 1);
const street = (await R.crowd("street", { city: v.home })).data as StreetView;
check("la strada di casa: gente, ora e tempo che fa", street.people.length > 1 && /^\d\d:\d\d$/.test(street.clock) && Boolean(street.weather));
check("una città inventata non c'è", !(await R.crowd("street", { city: "Atlantide" })).ok && !(await R.crowd("street", { city: "__proto__" })).ok);

// ---- parlare
const id = street.people[0]!.id;
const res = RESIDENTS.find((r) => r.id === id)!;
let p = await R.who(id);
check("di una persona mai vista si sa solo il mestiere", !p.met && p.name !== res.name && p.agenda === null && p.friends.length === 0 && p.temper === null);
check("prima di parlarci non si chiede niente", !(await R.crowd("drink", { id })).ok && !(await R.crowd("intro", { id })).ok && !(await R.crowd("hand", { id })).ok);
check("tre modi di attaccare discorso", p.talk.how.length === 3 && new Set(p.talk.how).size === 3);
check("un modo inventato non vale", !(await R.crowd("talk", { id, how: "ipnotizza" })).ok);
const how = p.talk.how.find((h) => res.temper.best.includes(h)) ?? p.talk.how.find((h) => h !== res.temper.bad)!;
let r = await R.crowd("talk", { id, how });
p = await R.who(id);
check(`parlare fa conoscere (${HOW[how]})`, r.ok && p.met && p.name === res.name && p.trust > 0);
check("poi bisogna lasciar passare qualche ora", !(await R.crowd("talk", { id, how })).ok);
await sleep(400);
const cr = R.state().me.credits;
r = await R.crowd("drink", { id });
await sleep(600);
check("un giro offerto costa e avvicina", r.ok ? R.state().me.credits === cr - 60 && (await R.who(id)).trust > p.trust : Boolean(r.error));

// ---- la fiducia apre le porte
await R.crowd("dev", { id, trust: TRUST.hand + 20 });
p = await R.who(id);
let h = 0;
const whole = (p.agenda ?? []).every((s) => ((s.from === h ? (h = s.to) : NaN) > 0));
check("con la fiducia si vede la giornata, da mezzanotte a mezzanotte senza buchi", Boolean(p.agenda) && whole && h === 24);
check("e i nomi degli amici", p.friends.length === tiesOf(id).length && p.friends.every((f) => f.name !== "?"));
r = await R.crowd("intro", { id });
check("ti presenta qualcuno che conosce", r.ok && (await R.now()).met >= 2);
const line = RESIDENTS.find((x) => x.trade.hand === "linea")!;
await R.crowd("dev", { id: line.id, trust: 50 });
const target = WORLD.nodes.find((n) => n.kind === "corp" && n.gen && !n.inner && !n.hidden && n.city && n.proxy + n.firewall + n.monitor <= 5 && n.monitor > 0)!;
const trace = async () => {
  await R.act("connect", { chain: ["r-sable", "r-kiln", target.id] });
  await sleep(400);
  await R.act("run", { tool: "breaker" });
  await sleep(500);
  const t = R.state().op?.trace.rate ?? 0;
  await R.act("disconnect");
  return t;
};
const t0 = await trace();
r = await R.crowd("hand", { id: line.id });
check("chi lavora in centrale rallenta i trace", r.ok && (await R.now()).line > Date.now());
const t1 = await trace();
check("e si sente", t0 > 0 && t1 > 0 && t1 < t0 * 0.95);
check("un piacere al giorno, e costa fiducia", !(await R.crowd("hand", { id: line.id })).ok && (await R.who(line.id)).trust < 50);

// ---- le storie
await R.crowd("dev", { tale: "gatto", city: v.home });
v = await R.now();
let s = v.stories.find((x) => x.opts.some((o) => !o.why))!;
check("una storia con delle scelte", Boolean(s) && s.cast.length > 0 && s.hist.length > 0);
let steps = 0;
for (let i = 0; i < 6 && s && !s.end; i += 1) {
  const o = s.opts.find((x) => !x.why);
  if (!o) break;
  const x = await R.crowd("story", { id: s.id, opt: o.id });
  if (!x.ok) break;
  steps += 1;
  s = (await R.now()).stories.find((y) => y.id === s.id)!;
}
check("ogni scelta la porta avanti", steps > 0);
check("una scelta che non c'è non vale", !(await R.crowd("story", { id: v.stories[0]!.id, opt: "x" })).ok && !(await R.crowd("story", { id: "x", opt: "x" })).ok);

// ---- i ritrovi
const early = v.gathers.find((g) => !g.live);
check("a un ritrovo non ancora cominciato non si entra", !early || !(await R.crowd("go", { id: early.id })).ok);
const open = v.gathers.find((g) => g.live);
if (open) {
  r = await R.crowd("go", { id: open.id });
  check(`un ritrovo fa conoscere gente (${open.label}, ${open.city})`, r.ok && (r.data as { met: unknown[] }).met.length > 0);
  check("due volte no", !(await R.crowd("go", { id: open.id })).ok);
} else console.log("  (nessun ritrovo aperto a quest'ora: provato solo il rifiuto)");

// ---- i colpi della gente
const jobs = (await B.crowd("dev", { jobs: true })).data as { id: string; from: number; node: string }[];
check("ogni giorno qualcuno prepara un colpo", jobs.length > 2 && jobs.length < 30);
let planned: PersonView | null = null;
for (const j of jobs) {
  const before = await B.who(j.id);
  if (before.plan) check("un colpo non si vede senza fiducia", false);
  await B.crowd("dev", { id: j.id, trust: 60 });
  await R.crowd("dev", { id: j.id, trust: 60 });
  const x = await B.who(j.id);
  if (x.plan) {
    planned = x;
    break;
  }
}
if (planned) {
  check("chi si fida ti dice che colpo prepara", Boolean(planned.plan!.org));
  r = await R.crowd("plan", { id: planned.id, how: "help" });
  check("un rosso può dare una mano", r.ok && (await R.who(planned.id)).plan!.helped);
  check("una volta sola", !(await R.crowd("plan", { id: planned.id, how: "help" })).ok);
  r = await B.crowd("plan", { id: planned.id, how: "tell" });
  check("un blu può avvisare la Guardia", r.ok);
} else console.log("  (a quest'ora i colpi di oggi sono già passati)");

// ---- chi c'è in un sistema
// posti di lavoro sparsi per il mondo: a qualunque ora si lanci la prova, da qualche parte è orario di lavoro
const offices = [...new Map(RESIDENTS.filter((x) => x.job).map((x) => [x.job!, x.city])).entries()];
const busy = [...new Map(offices.map(([id, city]) => [city, id])).values()].slice(0, 40);
let seen = false;
for (const id of busy) {
  if (seen) break;
  await R.act("place", { cmd: "dev", nodeId: id, reveal: true });
  const c = (await R.crowd("node", { nodeId: id })).data as NodeCrowd | undefined;
  if (c?.here.length || c?.guard) seen = true;
  await sleep(40);
}
check("nei sistemi si vede chi è al lavoro", busy.length > 5 && seen);
check("di un sistema che non conosci non si sa niente", !(await R.crowd("node", { nodeId: "x" })).ok);

// ---- ReticoloNet
const taken = await enter(RESIDENTS[0]!.handle, "red");
check("il nick di un residente non si può prendere", taken.err === "handle già in uso");
await R.crowd("dev", { irc: true }); // quanti chattano a quest'ora dipende dal giorno: qui si chiede una sera affollata
await R.act("ircSync");
await sleep(1800);
await R.act("ircSync");
await sleep(400);
const sync = R.irc.filter((e) => e.e === "sync").at(-1) as Extract<IrcEvent, { e: "sync" }>;
const nicks = sync.chans.find((c) => c.name === "#reticolo")!.users.map((u) => u.nick);
const folk = nicks.filter((n) => RESIDENTS.some((x) => x.handle === n));
check("in canale ci sono gli abitanti che sono in linea", folk.length > 5);
if (folk.length <= 5) console.log("     in canale:", folk.length, "di", nicks.length);
if (folk.length) {
  await R.act("irc", { text: `/msg ${folk[0]} ciao, che lavoro fai?`, where: "#reticolo" });
  let got = false;
  for (let i = 0; i < 40 && !got; i += 1) {
    await sleep(200);
    got = R.irc.some((e) => e.e === "line" && e.line.nick === folk[0] && e.line.chan === `@${folk[0]}`);
  }
  check("e in privato rispondono", got);
}
check("tutto questo conta per i traguardi", (R.state().me.counters["cr:met"] ?? 0) >= 2 && (R.state().me.counters["cr:talk"] ?? 0) === 1 && (R.state().me.counters["cr:story"] ?? 0) === steps);
// la bacheca è a sorte: se in una non ce n'è, si rifà
const fromPeople = () => R.state().missions.some((m) => /\([^()]+, [^()]+\)/.test(m.brief));
for (let i = 0; i < 24 && !fromPeople(); i += 1) {
  if (i % 6 === 0) await R.crowd("dev", { board: true });
  await sleep(300);
}
check("i contratti li chiede anche gente vera", fromPeople());

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
