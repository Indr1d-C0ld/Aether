// Il palazzo: chi abita dove in tutte le città, tutti i favori con tutte le scelte, i muri, l'arredo, il riposo, i lavori del
// condominio, il voto che si conta il lunedì, i prestiti che tornano, due giocatori nella stessa casa.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import type { PersonView } from "../shared/crowd.ts";
import { DEFAULTS, EASE_MAX, FAVORS_DAY, FLATS, LOOKS, PIECES, SLOT_IDS, WALLS_DAY, WORKS, WORK_IDS, easeOf, nearFlats, type BlockFlat, type BlockView } from "../shared/block.ts";
import { FAVORS, MAT, WALL, WARN, wallKey } from "../server/block-text.ts";
import { HOBBIES, RESIDENTS, TOWNS } from "../server/crowd-gen.ts";
import { ACTS } from "../shared/crowd.ts";
import { giftById, hash } from "../shared/shops.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = { says: string; gains: string[]; block: BlockView };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
async function bot(h: string) {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction: "red" })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(34);
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  const blk = (cmd: string, p: Record<string, unknown> = {}) => act("block", { cmd, ...p });
  const see = async (city?: string) => (await blk("view", city ? { city } : {})).data as BlockView;
  return { state: () => state!, act, blk, see };
}

// ---- le regole
check("ogni passione ha un lavoro che le piace, e ogni lavoro piace a qualcuno", WORK_IDS.every((w) => WORKS[w].likes.every((h) => HOBBIES.includes(h)) && RESIDENTS.some((r) => WORKS[w].likes.some((h) => r.hobbies.includes(h)))));
check("ogni riga di mobili comincia con uno gratis, e gli altri si pagano", SLOT_IDS.every((s) => PIECES.filter((p) => p.slot === s).every((p, i) => (i === 0) === (p.cost === 0))) && new Set(PIECES.map((p) => p.id)).size === PIECES.length);
check("ogni favore ha almeno due scelte diverse", FAVORS.every((f) => f.opts.length >= 2 && new Set(f.opts.map((o) => o.id)).size === f.opts.length && RESIDENTS.some((r) => f.fit(r, true))));
check("ogni abitante può chiedere qualcosa", RESIDENTS.every((r) => FAVORS.filter((f) => f.fit(r, false)).length >= 4));
check("i regali che arrivano dal palazzo esistono", [...FAVORS, MAT].every((f) => f.opts.every((o) => (o.eff.gift ?? []).every((g) => giftById.has(g)))));
check("qualunque cosa faccia chi sta di là, dal muro si sente qualcosa", Object.keys(ACTS).every((k) => WALL[wallKey(k, ACTS[k]!.at === "casa")]?.length) && FLATS === 10 && nearFlats(0, 1) && nearFlats(0, 2) && !nearFlats(0, 3) && !nearFlats(1, 2));

// lo stesso conto del server: il primo appartamento libero ha sempre almeno un vicino di muro
const lonely = TOWNS.filter((t) => {
  const order = Array.from({ length: FLATS }, (_, i) => i).sort((p, q) => hash(`fl:${t.city}:${p}`) - hash(`fl:${t.city}:${q}`));
  const taken = order.slice(0, RESIDENTS.filter((r) => r.city === t.city).length);
  return !order.slice(taken.length).some((s) => taken.some((x) => nearFlats(s, x)));
});
check(`in ogni città c'è un appartamento libero accanto a qualcuno ${lonely.map((t) => t.city).join()}`, !lonely.length);

const a = await bot("INQUILINO");
await a.act("devGrant", { credits: 60_000 });
await sleep(300);

// ---- tutte le città
let folk = 0;
let bad = "";
const works = new Set<string>();
for (const t of TOWNS) {
  const v = await a.see(t.city);
  const l = v.flats.filter((f) => f.kind === "gente");
  folk += l.length;
  works.add(v.work);
  if (v.flats.length !== FLATS || l.length < 3 || v.flats.some((f, i) => f.slot !== i) || new Set(l.map((f) => f.who!.id)).size !== l.length || l.some((f) => !ACTS[f.act])) bad += ` ${t.city}`;
  if (!v.mine && (v.me || v.ballot.length || v.flats.some((f) => f.favor || f.vote || f.wall || f.kind === "tu"))) bad += ` ${t.city}!`;
}
check(`in tutte le ${TOWNS.length} città c'è un palazzo con i suoi abitanti (${folk} in tutto)${bad}`, !bad && folk === RESIDENTS.length);
check(`i lavori cambiano da città a città (${works.size} su ${WORK_IDS.length})`, works.size >= 6);
check("una città inventata non ha palazzi", !(await a.blk("view", { city: "Atlantide" })).ok);

const v0 = await a.see();
const mine = v0.flats.find((f) => f.kind === "tu")!;
check("nel tuo palazzo hai un appartamento, con quello che c'era già", v0.mine && mine.slot === v0.me!.slot && JSON.stringify(mine.use) === JSON.stringify(DEFAULTS) && v0.me!.ease === 0);
check("i vicini di muro sono quelli giusti", v0.flats.every((f) => f.wall === (f.kind === "gente" && nearFlats(f.slot, mine.slot))));
check("ognuno vota uno dei tre lavori, e i conti tornano", v0.ballot.length === 3 && v0.ballot.reduce((n, b) => n + b.votes, 0) === v0.flats.filter((f) => f.kind === "gente").length && v0.flats.every((f) => f.kind !== "gente" || v0.ballot.some((b) => b.id === f.vote)) && v0.until > Date.now());

// ---- i favori, uno per uno, con tutte le scelte
const gente = () => v0.flats.filter((f) => f.kind === "gente");
/** Un vicino che adesso è in casa e in piedi: le ore del giorno passano, la prova no. */
async function awake(): Promise<BlockFlat | null> {
  for (const clock of ["giorno", "sera", "notte"]) {
    await a.act("devGrant", { clock });
    const f = (await a.see()).flats.find((x) => x.kind === "gente" && x.home && x.act !== "dorme");
    if (f) return f;
  }
  return null;
}
const up = await awake();
let tried = 0;
let wrong = "";
for (const f of [...FAVORS, WARN, MAT]) {
  const who = f.at === "casa" ? up : gente()[0]!;
  if (!who) continue;
  const pid = who.who!.id;
  for (const o of f.opts) {
    await a.blk("dev", { again: true, heat: 50, ask: f.id, pid });
    await a.act("crowd", { cmd: "dev", id: pid, trust: 20 });
    await a.act("shop", { cmd: "dev", bag: [] });
    await a.act("devGrant", { credits: 500 });
    const row = (await a.see()).flats.find((x) => x.who?.id === pid)!.favor;
    const cr = a.state().me.credits;
    const r = await a.blk("help", { pid, opt: o.id });
    const d = r.data as Ans;
    const again = await a.blk("help", { pid, opt: o.id });
    tried += 1;
    if (row?.id !== f.id || row.why || !r.ok || !d.says || !d.gains.length && f.id !== "zerbino" || d.gains.some((g) => /undefined|NaN/.test(g)) || again.ok || d.block.flats.find((x) => x.who?.id === pid)!.favor || cr < 0) wrong += ` ${f.id}.${o.id}(${r.error ?? d?.gains?.join("|")})`;
  }
}
check(`${tried} scelte provate, tutte con una conseguenza${wrong}`, !wrong && (!up || tried === [...FAVORS, WARN, MAT].reduce((n, f) => n + f.opts.length, 0)));
{
  // con la fiducia già al massimo un favore lascia comunque qualcosa
  const pid = gente()[0]!.who!.id;
  await a.act("crowd", { cmd: "dev", id: pid, trust: 100 });
  await a.blk("dev", { again: true, ask: "corsa", pid });
  const d = (await a.blk("help", { pid, opt: "finta" })).data as Ans | undefined;
  check("un favore a chi si fida già del tutto dà esperienza", !!d && d.gains.includes("si fida già del tutto di te") && d.gains.some((g) => /^esperienza \+\d/.test(g)));
}
await a.blk("dev", { again: true, ask: "porta", pid: gente()[0]!.who!.id });
check("senza una richiesta non si aiuta nessuno, e una scelta inventata non vale", !(await a.blk("help", { pid: "c999", opt: "x" })).ok && !(await a.blk("help", { pid: gente()[0]!.who!.id, opt: "inventata" })).ok);
await a.blk("dev", { again: true });
let n = 0;
let last = "";
for (let i = 0; i < 12 && !last; i += 1) {
  const g = gente()[i % gente().length]!.who!.id;
  await a.blk("dev", { ask: "chiavi", pid: g });
  const r = await a.blk("help", { pid: g, opt: "tessera" });
  if (r.ok) n += 1;
  else if (r.error !== "non ti ha chiesto niente") last = r.error ?? "";
}
check(`al massimo ${FAVORS_DAY} favori al giorno, e uno a testa (${n}: ${last || "finiti i vicini"})`, n === Math.min(FAVORS_DAY, gente().length));

// ---- i muri
await a.blk("dev", { again: true });
const walls = gente().filter((f) => f.wall);
const far = gente().find((f) => !f.wall);
let heard = 0;
for (const f of walls) {
  const r = await a.blk("wall", { pid: f.who!.id });
  if (r.ok && (r.data as Ans).says) heard += 1;
}
check(`dal muro si sente chi confina (${heard} su ${walls.length})`, walls.length > 0 && heard === Math.min(WALLS_DAY, walls.length));
check("una volta al giorno, e mai chi abita lontano", (!walls.length || !(await a.blk("wall", { pid: walls[0]!.who!.id })).ok) && (!far || !(await a.blk("wall", { pid: far.who!.id })).ok));

// ---- casa
await a.act("devGrant", { credits: 60_000 });
await sleep(200);
let ok = true;
for (const p of PIECES) {
  const r = await a.blk(p.cost ? "buy" : "use", { id: p.id });
  if (!r.ok || (r.data as Ans).block.me!.use[p.slot] !== p.id) ok = false;
}
const full = await a.see();
check(`tutti i ${PIECES.length} mobili si comprano e si mettono`, ok && full.me!.own.length === PIECES.filter((p) => p.cost).length);
check("un mobile non si compra due volte, e uno che non hai non si mette", !(await a.blk("buy", { id: "regia" })).ok && !(await a.blk("use", { id: "trono" })).ok);
for (const s of SLOT_IDS) await a.blk("use", { id: PIECES.filter((p) => p.slot === s).sort((x, y) => y.ease - x.ease)[0]!.id });
const best = await a.see();
check(`la casa più comoda arriva a ${EASE_MAX}`, best.me!.ease === EASE_MAX && easeOf(best.me!.use) === EASE_MAX);
await a.blk("dev", { again: true, heat: 50 });
const slept = await a.blk("rest");
check(`si riposa una volta al giorno (${(slept.data as Ans).gains.join(", ")})`, slept.ok && /calore −/.test((slept.data as Ans).gains[0] ?? "") && !(await a.blk("rest")).ok);
check("lo specchio cambia aspetto, entro i limiti", (await a.blk("look", { n: 7 })).ok && (await a.see()).me!.look === 7 && !(await a.blk("look", { n: LOOKS })).ok && !(await a.blk("look", { n: "x" })).ok);

// ---- i lavori del condominio
let wok = "";
for (const w of WORK_IDS) {
  await a.blk("dev", { again: true, won: w, heat: 50 });
  await a.act("shop", { cmd: "dev", bag: [] });
  const r = await a.blk("work");
  const d = r.data as Ans | undefined;
  if (WORKS[w].use === null ? r.ok : !(r.ok && d!.says && d!.gains.length) && r.error !== "adesso in casa non c'è nessuno in piedi") wok += ` ${w}`;
  if (r.ok && (await a.blk("work")).ok) wok += ` ${w}×2`;
}
check(`ogni lavoro serve a qualcosa, una volta al giorno${wok}`, !wok);

// ---- il voto
const b0 = (await a.see()).ballot;
const pickW = b0.at(-1)!.id;
const v1 = ((await a.blk("vote", { work: pickW })).data as Ans).block.ballot;
check("il tuo voto conta uno, e si può cambiare", v1.find((b) => b.id === pickW)!.mine && v1.reduce((s, b) => s + b.votes, 0) === b0.reduce((s, b) => s + b.votes, 0) + 1 && ((await a.blk("vote", { work: b0[0]!.id })).data as Ans).block.ballot.filter((b) => b.mine).length === 1);
check("non si vota un lavoro che non è in lista", !(await a.blk("vote", { work: WORK_IDS.find((w) => !b0.some((b) => b.id === w)) })).ok);
await a.blk("vote", { work: pickW });
const other = up ? (await a.see()).flats.find((f) => f.kind === "gente" && f.home && f.act !== "dorme" && f.vote !== pickW) : null;
if (other) {
  const id = other.who!.id;
  await a.act("crowd", { cmd: "dev", id, trust: 0 });
  const no = await a.blk("sway", { pid: id, work: pickW });
  await a.act("crowd", { cmd: "dev", id, trust: 80 });
  const si = await a.blk("sway", { pid: id, work: pickW });
  check(`per far cambiare voto serve fiducia (${no.error})`, !no.ok && /ti serve fiducia/.test(no.error ?? "") && si.ok && (si.data as Ans).block.flats.find((f) => f.who?.id === id)!.vote === pickW && (si.data as Ans).block.me!.sways === 1);
  check("chi ha cambiato idea una volta non la cambia più", !(await a.blk("sway", { pid: id, work: b0.find((b) => b.id !== pickW)!.id })).ok);
}
const win = (await a.see()).ballot[0]!.id;
await a.blk("dev", { monday: true });
await sleep(1200);
const after = await a.see();
check(`il lunedì si contano i voti, e il palazzo cambia (${WORKS[win].name})`, after.work === win && after.ballot.every((b) => !b.mine) && a.state().mail.some((m) => m.subject === `Lavori: ${WORKS[win].name}`));

// ---- i prestiti
if (up) {
  await a.blk("dev", { again: true, ask: "prestito", pid: up.who!.id });
  await a.blk("help", { pid: up.who!.id, opt: "presta" });
  const c0 = a.state().me.credits;
  for (let i = 0; i < 3; i += 1) await a.blk("dev", { due: true });
  await sleep(1200);
  check("un prestito torna, con qualcosa in più", ((await a.blk("dev")).data as { loans: unknown[] }).loans.length === 0 && a.state().me.credits >= c0 + 230 && a.state().mail.some((m) => m.subject === "Quei soldi"));
}

// ---- due persone nello stesso palazzo
const b = await bot("DIRIMPETTO");
const hb = await b.see();
const ha = await a.see(hb.city);
check("un altro giocatore si vede dalla finestra di fronte, con i suoi mobili", ha.flats.some((f) => f.kind === "altri" && f.handle?.startsWith("DIRIMPETTO") && f.use?.letto === "materasso") && hb.flats.filter((f) => f.kind === "tu").length === 1);
const p = (await a.act("crowd", { cmd: "who", id: gente()[0]!.who!.id })).data as PersonView;
check("chi abita con te si può sempre aprire dalla sua scheda", p.id === gente()[0]!.who!.id);

console.log(fails.length ? `\n${fails.length} errori: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
