// Dentro i sistemi: le trenta stanze dei mestieri, il quadro con la riga che non torna, tutte le leve (una per una, per
// tutte e due le fazioni), i documenti e quello che ci si trova, le giornate, i contratti nelle stanze.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { DEPT_COUNT, type DayRow, type DocView, type PlaceView } from "../shared/places.ts";
import { DEPTS, deptOf } from "../server/place-text.ts";
import { LINES, MOODS, NOTES } from "../server/doc-text.ts";
import { WORLD } from "../server/worldgen.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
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
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(36);
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  const place = (cmd: string, p: Record<string, unknown> = {}) => act("place", { cmd, ...p });
  /** Entra in un nodo, da admin (o con il livello indicato). */
  const enter = async (nodeId: string, level?: number) => {
    await place("dev", { clean: true });
    await act("disconnect");
    // nel mondo veloce le indagini arrivano in pochi secondi: qui si prova altro
    await act("payBail");
    await act("devGrant", { cool: true, credits: 3000 });
    await place("dev", { nodeId, reveal: true });
    const r = await act("connect", { chain: [nodeId] });
    if (!r.ok) return r;
    await act("devGrant", { freeze: 600_000 });
    return place("dev", level === undefined ? { inside: true } : { level });
  };
  return { state: () => state!, act, place, enter };
}

// ---- i testi
check("trenta stanze, ognuna con righe, stranezze, cose che non tornano, fatti, file e leve", DEPTS.length === DEPT_COUNT && DEPTS.every((d) => d.n.length >= 5 && d.s.length >= 2 && d.o.length >= 3 && d.f.length >= 3 && d.files.length >= 3 && d.l.length >= 2));
{
  const all = [...DEPTS.flatMap((d) => [...d.n, ...d.s, ...d.o.flat(), ...d.f.map((f) => f[0])]), ...Object.values(LINES).flat(), ...NOTES];
  check("nessun segnaposto sconosciuto e nessun testo doppio", all.every((t) => (t.match(/\{[^}]*\}/g) ?? []).every((x) => "pqaoxcnhm".includes(x[1]!) && x.length === 3)) && new Set(all).size === all.length);
  check("ogni persona conta: le righe con {p} non parlano al maschile o al femminile", !all.some((t) => /\{[pq]\}[^.]*\b(è stat[oa]|si è \w+t[oa]\b|sicur[oa] di|stanc[oa]|sol[oa] in)/.test(t)));
  const names = DEPTS.flatMap((d) => d.files.map((f) => f[0]));
  check("i nomi dei file dei mestieri sono tutti diversi", new Set(names).size === names.length);
  const orgs = WORLD.nodes.filter((n) => !["relay", "home"].includes(n.kind));
  check("ogni sistema ha la sua stanza, e nessuna stanza resta senza sistemi", orgs.every((n) => deptOf(n)) && DEPTS.every((d) => orgs.some((n) => deptOf(n)!.id === d.id)));
  check("le leve ci sono per tutte e due le fazioni", (["red", "blue"] as const).every((f) => DEPTS.every((d) => d.l.some((l) => !l[1] || l[1] === f))));
  check("ogni giornata ha un effetto e un orario sensato", MOODS.every((m) => (m.w !== 1 || m.speed || m.lv || m.proxy || m.firewall) && m.h[0] < m.h[1]) && new Set(MOODS.map((m) => m.id)).size === MOODS.length);
}

const R = await bot("manopola", "red");
const B = await bot("custode", "blue");
for (const x of [R, B]) await x.act("devGrant", { xp: 4000, credits: 90000, tools: { decrypt: 5 }, hw: { memory: 5 } });
const where = (await R.place("dev", { where: true })).data as { dept: string; nodes: string[] }[];
const nodeOf = (d: string, i = 0) => where.find((x) => x.dept === d)!.nodes[i]!;

// ---- il quadro
const hotel = nodeOf("hotel");
await R.enter(hotel, 0);
let v = (await R.place("view")).data as PlaceView;
check("da fuori si vede la stanza ma non il quadro", v.dept === "hotel" && !v.open && !v.rows.length && !v.odd && v.levers.every((l) => l.blocked));
check("e non si può indicare niente", !(await R.place("odd", { row: 0 })).ok);
await R.enter(hotel, 1);
v = (await R.place("view")).data as PlaceView;
check("da impiegato si legge il quadro: sei righe, persone vere", v.open && v.rows.length === 6 && v.rows.every((r) => !/[{}]/.test(r.text)) && v.rows.filter((r) => RESIDENTS.some((p) => p.id === r.pid && r.text.includes(p.name))).length >= 5);
check("lo stato dice che stanza è", R.state().op?.dept === "hotel");
const brd = (await R.place("dev", { nodeId: hotel })).data as { board: { odd: number; pid: string; why: string } };
const cr0 = R.state().me.credits;
let r = await R.place("odd", { row: brd.board.odd });
check("indicata la riga giusta, si scopre perché", r.ok && (r.data as { good: boolean }).good && String(r.note).includes(brd.board.why));
check("una volta al giorno per sistema", !(await R.place("odd", { row: 0 })).ok);
check("una scelta dell'altra fazione non vale", !(await R.place("way", { way: "segnala" })).ok);
r = await R.place("way", { way: "vendi" });
await sleep(400);
check("venduta la storia, arrivano i crediti", r.ok && R.state().me.credits > cr0 && (r.data as { place: PlaceView }).place.odd!.state === "done" && !(await R.place("way", { way: "vendi" })).ok);
await B.enter(hotel);
await B.place("odd", { row: brd.board.odd });
r = await B.place("way", { way: "taci" });
const kn = (await B.act("crowd", { cmd: "who", id: brd.board.pid })).data as { trust: number };
check("il quadro è lo stesso per tutti, e chi tace ha un amico in più", r.ok && kn.trust >= 24);
const bar = nodeOf("bancone");
await R.enter(bar);
const bb = (await R.place("dev", { nodeId: bar })).data as { board: { odd: number } };
r = await R.place("odd", { row: (bb.board.odd + 1) % 6 });
check("la riga sbagliata chiude il quadro per oggi", r.ok && !(r.data as { good: boolean }).good && (r.data as { place: PlaceView }).place.odd!.state === "missed" && !(await R.place("way", { way: "taci" })).ok);

// ---- tutte le leve
await R.act("crowd", { cmd: "dev", jail: RESIDENTS[3]!.id });
await R.act("crowd", { cmd: "dev", jail: RESIDENTS[4]!.id });
const broken: string[] = [];
let tried = 0;
for (const [who, side] of [[R, "red"], [B, "blue"]] as const)
  await (async () => {
    for (const d of DEPTS) {
      const e = await who.enter(nodeOf(d.id, side === "red" ? 0 : 1) ?? nodeOf(d.id));
      if (!e.ok) { broken.push(`${side}:${d.id} non si entra (${e.error})`); continue; }
      await who.place("dev", { reset: true });
      const view = (await who.place("view")).data as PlaceView;
      for (const { id } of view.levers) {
        // chi è uscito di cella con la leva prima non è più fra le scelte
        const l = ((await who.place("view")).data as PlaceView).levers.find((y) => y.id === id)!;
        // senza calore da togliere alcune leve sono giustamente ferme
        if (l.blocked && !/cerca nessuno/.test(l.blocked)) { broken.push(`${side}:${d.id}.${l.id} ferma: ${l.blocked}`); continue; }
        if (l.blocked) continue;
        if (l.pick && !l.opts.length) { broken.push(`${side}:${d.id}.${l.id} senza scelte`); continue; }
        if (l.pick && (await who.place("pull", { id: l.id, arg: "niente" })).ok) broken.push(`${side}:${d.id}.${l.id} accetta una scelta inventata`);
        const x = await who.place("pull", { id: l.id, arg: l.opts[0]?.id ?? "" });
        tried += 1;
        if (!x.ok && !/archivio pieno|conosci già tutto/.test(String(x.error))) broken.push(`${side}:${d.id}.${l.id}: ${x.error}`);
        if (x.ok && /undefined|\{|NaN|null/.test(String(x.note))) broken.push(`${side}:${d.id}.${l.id} testo rotto: ${x.note}`);
        if (x.ok && !((x.data as { place: PlaceView }).place.levers.find((y) => y.id === l.id)!.blocked)) broken.push(`${side}:${d.id}.${l.id} si può ripetere subito`);
      }
    }
  })();
if (broken.length) console.log(broken.join("\n"));
check(`tutte le leve delle trenta stanze funzionano, per rossi e blu (${tried} mosse)`, !broken.length && tried >= 75);
await R.act("payBail");
const seen = (await R.act("place", { cmd: "dev" })).data as { city: Record<string, unknown>; facts: Record<string, { text: string }>; region: Record<string, number> };
check("le leve lasciano il segno: città al buio, fatti in corso, regioni col naso in su", Object.keys(seen.city).length >= 1 && Object.keys(seen.facts).length >= 4 && Object.keys(seen.region).length >= 1);

// ---- i documenti
const files = () => R.state().op!.files!;
let reads = 0, finds = 0, bad = 0, uniq = new Set<string>();
for (const d of ["cassette", "corsia", "linea", "sportello", "aule", "tabulati", "torre", "negozio"]) {
  await R.enter(nodeOf(d, 2) ?? nodeOf(d));
  await sleep(350);
  for (const f of files().filter((x) => !x.encryption && !x.loot)) {
    const doc = await R.place("read", { fileId: f.id });
    if (!doc.ok) { bad += 1; continue; }
    const x = doc.data as DocView;
    reads += 1;
    uniq.add(x.lines.join("|"));
    if (x.lines.length < 5 || x.lines.some((l) => /[{}]|undefined|NaN/.test(l)) || x.lines[0] !== f.preview) bad += 1;
    if (x.find) {
      const t = await R.place("find", { fileId: f.id });
      const again = await R.place("find", { fileId: f.id });
      if (t.ok && (t.data as DocView).find!.done && !again.ok) finds += 1;
      else bad += 1;
    } else if ((await R.place("find", { fileId: f.id })).ok) bad += 1;
  }
}
check(`i file si aprono e si leggono, tutti diversi (${reads} letti, ${finds} fili tirati)`, reads >= 12 && !bad && uniq.size === reads);
const locked = files().find((f) => f.encryption);
const crypt = where.flatMap((x) => x.nodes).find((id) => WORLD.nodes.find((n) => n.id === id)?.files.some((f) => f.encryption > 0))!;
await R.enter(crypt);
await sleep(350);
const enc = files().find((f) => f.encryption) ?? locked!;
check("un file cifrato non si legge", /cifrato/.test(String((await R.place("read", { fileId: enc.id })).error)));
const plain = files().find((f) => !f.encryption && !f.loot);
if (plain) {
  const before = ((await R.place("read", { fileId: plain.id })).data as DocView).lines.length;
  await R.place("dev", { nodeId: crypt, honey: plain.id });
  const after = (await R.place("read", { fileId: plain.id })).data as DocView;
  check("chi legge riconosce un file messo apposta", !after.find && after.lines.some((l) => /tutte uguali|errore di battitura|essere letto/.test(l)) && before >= 5);
}
await R.enter(crypt, 2);
check("per leggere serve essere dentro da admin", !(await R.place("read", { fileId: plain?.id ?? "f1" })).ok);

// ---- le giornate
const law = nodeOf("udienze");
await R.place("dev", { nodeId: law, mood: "password" });
await R.act("disconnect");
await R.place("dev", { nodeId: law, reveal: true });
await R.act("connect", { chain: [law] });
await sleep(350);
check("nel giorno del cambio password si entra già da operatore", R.state().op?.clearance === 2);
await R.act("disconnect");
await R.place("dev", { nodeId: law, mood: "scatoloni" });
await R.act("connect", { chain: [law] });
await sleep(350);
check("con gli scatoloni in corridoio il proxy è staccato", R.state().op?.bypass.proxy === true);
await R.act("disconnect");
await sleep(300);
const w1 = R.state().nodes.find((n) => n.id === law)!;
await R.place("dev", { nodeId: law, mood: "", fact: "una prova che fa correre tutti", w: 1.4 });
await sleep(400);
const w2 = R.state().nodes.find((n) => n.id === law)!;
check("un fatto si vede sulla mappa e cambia quanto guardano", w1.day === "+" && w2.day === "+" && w2.watch! > w1.watch!);
const days = (await R.place("days")).data as DayRow[];
check("l'elenco delle giornate comincia da quello che succede adesso", days.length >= 1 && days[0]!.day.now && days.some((x) => x.nodeId === law && x.day.id === "fatto"));
const one = (await R.place("day", { nodeId: law })).data as { dept: { name: string }; day: unknown[] };
check("la scheda di un nodo dice che posto è", one.dept.name === "Il ruolo delle udienze" && one.day.length === 1);
check("un nodo che non conosci non si guarda", !(await R.place("day", { nodeId: "pharmakom" })).ok);

// ---- i contratti nelle stanze
r = await R.act("devGrant", { mission: "scene:p-pizza" });
await sleep(400);
let m = R.state().missions.find((x) => x.mine && x.title === "Trenta pizze per nessuno");
check("un contratto chiede una leva precisa", Boolean(m));
if (m) {
  await R.enter(m.nodeId);
  await R.place("dev", { reset: true });
  const lv = ((await R.place("view")).data as PlaceView).levers.find((l) => l.id === "trenta")!;
  await R.place("pull", { id: "trenta", arg: lv.opts[0]!.id });
  await sleep(400);
  m = R.state().missions.find((x) => x.id === m!.id);
  check("e la spunta quando la muovi", m?.objectives[0]?.have === 1);
}
r = await B.act("devGrant", { mission: "scene:p-ward" });
await sleep(400);
check("anche i blu hanno contratti nelle stanze", B.state().missions.some((x) => x.mine && x.title === "Reparto silenzioso"));
check("una richiesta strana non rompe niente", !(await R.place("boh")).ok && !(await R.place("pull", { id: "", arg: {} })).ok && !(await R.place("odd", { row: "x" })).ok && !(await R.place("read", { fileId: null })).ok);

console.log(fails.length ? `\n${fails.length} FALLITI: ${fails.join("; ")}` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
