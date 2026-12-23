// Le botteghe: ogni città ha le sue, tutte le commissioni una per una, i regali, i biglietti, gli orari, e la sala giochi
// (partite rigiocate dal server, registrazioni false, classifiche, medaglie, primi posti, chi ti ripassa davanti).
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import type { PersonView, StreetView } from "../shared/crowd.ts";
import { CABS, Tape, medalOf, replay, start, step, type CabId } from "../shared/arcade.ts";
import { bot as player } from "../shared/arcade-bots.ts";
import { BAG_MAX, DEALS_DAY, GIFTS, SHOPS, SHOP_KINDS, cabsOf, giftFor, giftById, isOpen, shopsOf, type PlayEnd, type ShopKind, type ShopView } from "../shared/shops.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";
import { HOBBIES } from "../server/crowd-gen.ts";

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
  const shop = (cmd: string, p: Record<string, unknown> = {}) => act("shop", { cmd, ...p });
  return { state: () => state!, act, shop };
}

// ---- le regole
check("ogni città ha otto botteghe, e sempre un bar e una sala giochi", TOWNS.every((t) => { const l = shopsOf(t.city); return l.length === 8 && new Set(l).size === 8 && l.includes("bar") && l.includes("giochi"); }));
check("tutte le botteghe si trovano in almeno venti città", SHOP_KINDS.every((k) => TOWNS.filter((t) => shopsOf(t.city).includes(k)).length >= 20));
check("ogni sala ha quattro cabinati diversi, e ogni gioco si trova in almeno trenta città", TOWNS.every((t) => new Set(cabsOf(t.city)).size === 4) && CABS.every((c) => TOWNS.filter((t) => cabsOf(t.city).includes(c.id)).length >= 30));
check("i regali piacciono a qualcuno, e le passioni esistono", GIFTS.every((g) => g.likes.every((x) => HOBBIES.includes(x)) && RESIDENTS.some((r) => giftFor(g, r.hobbies, "") === "love")) && new Set(GIFTS.map((g) => g.id)).size === GIFTS.length);
const unloved = HOBBIES.filter((h) => !GIFTS.some((g) => g.likes.includes(h)));
check(`ogni passione ha almeno un regalo giusto ${unloved.join()}`, !unloved.length);
check("di giorno è quasi tutto aperto, alle quattro di notte quasi niente", SHOP_KINDS.every((k) => isOpen(k, 14)) && SHOP_KINDS.filter((k) => isOpen(k, 4)).join() === "bucato,giochi" && isOpen("bar", 2) && !isOpen("bar", 4));

const a = await bot("BOTTEGA", "red");
const b = await bot("VETRINA", "blue");
await a.act("devGrant", { credits: 60_000 });
const home = ((await a.act("crowd", { cmd: "now" })).data as { home: string }).home;
const cityOf = (k: ShopKind) => (shopsOf(home).includes(k) ? home : TOWNS.find((t) => shopsOf(t.city).includes(k))!.city);
const see = async (k: ShopKind, city = cityOf(k)) => (await a.shop("view", { city, kind: k })).data as ShopView;

// ---- la strada e le porte
const st = (await a.act("crowd", { cmd: "street", city: home })).data as StreetView;
check("la strada elenca le stesse botteghe, con chi è aperto", st.shops.map((s) => s.kind).join() === shopsOf(home).join() && st.shops.every((s) => s.open));
check("una bottega che non c'è non si apre", !(await a.shop("view", { city: home, kind: SHOP_KINDS.find((k) => !shopsOf(home).includes(k)) })).ok && !(await a.shop("view", { city: "Atlantide", kind: "bar" })).ok);
let seen = 0;
let folk = 0;
let keepers = 0;
let twice = 0;
for (const t of TOWNS.slice(0, 24)) {
  const all: string[] = [];
  for (const k of shopsOf(t.city)) {
    const v = (await b.shop("view", { city: t.city, kind: k })).data as ShopView;
    if (v.kind === k && v.open && v.says && v.deals.length === SHOPS[k].deals.length && Boolean(v.cabs) === (k === "giochi")) seen += 1;
    folk += v.people.length;
    if (v.keeper) keepers += 1, all.push(v.keeper.id);
    all.push(...v.people.map((p) => p.id));
  }
  if (new Set(all).size !== all.length) twice += 1;
}
check(`si guarda dentro a tutte (${seen} su 192), senza pagare`, seen === 192);
check(`dentro c'è gente vera (${folk} clienti, ${keepers} al banco) e nessuno sta in due posti`, folk >= 18 && keepers >= 5 && !twice);

// ---- le commissioni, una per una
const fresh = async (more: Record<string, unknown> = {}) => (await a.shop("dev", { reset: true, ...(more.heat === undefined ? {} : { heat: more.heat }) }), await a.act("devGrant", { credits: 5000, ...more }));
const friend = async (city: string, trust = 10) => { const r = RESIDENTS.find((x) => x.city === city)!; await a.act("crowd", { cmd: "dev", id: r.id, trust }); return r; };
for (const k of SHOP_KINDS)
  for (const d of SHOPS[k].deals) {
    await fresh({ heat: 30 });
    const city = cityOf(k);
    if (k === "pane") for (const r of RESIDENTS.filter((x) => x.city === city)) await a.act("crowd", { cmd: "dev", id: r.id, trust: 10 });
    if (k === "fiori") await friend(city, -20);
    let v = await see(k);
    const row = () => v.deals.find((x) => x.id === d.id)!;
    if (`${k}.${d.id}` === "bar.giro" && row().why) {
      // un bar con qualcuno dentro, da qualche parte, c'è
      for (const t of TOWNS) if (!((v = (await a.shop("view", { city: t.city, kind: "bar" })).data as ShopView).deals[0]!.why)) break;
    }
    // chi conosce già tutta la città non ha più niente da farsi raccontare: si va dove c'è ancora qualcuno di nuovo
    if (`${k}.${d.id}` === "barbiere.strada" && row().why)
      for (const t of TOWNS.filter((x) => shopsOf(x.city).includes(k))) if (!((v = (await a.shop("view", { city: t.city, kind: k })).data as ShopView).deals.find((x) => x.id === d.id)!.why)) break;
    const hard = ["farmacia.occhi", "bucato.lava"].includes(`${k}.${d.id}`);
    if (hard) {
      check(`${k}.${d.id}: senza motivo non si fa, e dice perché`, Boolean(row().why));
      continue;
    }
    const cr = a.state().me.credits;
    void cr;
    const r = await a.shop("deal", { city: v.city, kind: k, id: d.id, ...(d.opts ? { opt: d.opts[0]!.id } : {}) });
    const again = await a.shop("deal", { city: v.city, kind: k, id: d.id, ...(d.opts ? { opt: d.opts[0]!.id } : {}) });
    check(`${k}.${d.id}: ${r.note ?? r.error}`, r.ok && Boolean(r.note) && !again.ok && again.error === "già fatto: torna domani");
  }
for (const o of SHOPS.video.deals[0]!.opts!) {
  await fresh({ heat: 30 });
  const r = await a.shop("deal", { city: cityOf("video"), kind: "video", id: "film", opt: o.id });
  check(`video.film ${o.id}: ${r.note}`, r.ok && Boolean(r.note));
}
check("senza scegliere il film non si noleggia", !(await a.shop("deal", { city: cityOf("video"), kind: "video", id: "film" })).ok);

// ---- quanto costa, e il biglietto
await fresh({ heat: 30 });
await sleep(1200);
const far = TOWNS.find((t) => t.city !== home && shopsOf(t.city).includes("libri") && Math.hypot(t.x - TOWNS.find((x) => x.city === home)!.x, t.y - TOWNS.find((x) => x.city === home)!.y) > 60)!.city;
const w = await see("libri", far);
const c0 = a.state().me.credits;
await a.shop("deal", { city: far, kind: "libri", id: "manuale" });
await sleep(1200);
check(`lontano da casa si paga anche il biglietto (${w.trip} cr), una volta sola`, w.trip > 100 && a.state().me.credits === c0 - 50 - w.trip && (await see("libri", far)).trip === 0);
check("a casa propria il biglietto non serve", (await see("bar", home)).trip === 0);
await fresh({ heat: 60 });
let n = 0;
let stop = "";
for (const t of TOWNS) {
  for (const k of shopsOf(t.city)) for (const d of SHOPS[k].deals) if (n <= DEALS_DAY && !stop) { const r = await a.shop("deal", { city: t.city, kind: k, id: d.id, opt: d.opts?.[2]?.id }); if (r.ok) n += 1; else if (/per oggi basta/.test(r.error ?? "")) stop = r.error!; }
  if (stop) break;
}
check(`al massimo ${DEALS_DAY} commissioni al giorno (${n}: «${stop}»)`, n === DEALS_DAY);

// ---- i regali
await fresh();
const lib = cityOf("libri");
const buys = [];
for (let i = 0; i <= BAG_MAX; i += 1) buys.push(await a.shop("buy", { city: lib, kind: "libri", id: "giallo" }));
check(`in borsa ne stanno ${BAG_MAX}`, buys.slice(0, BAG_MAX).every((r) => r.ok) && !buys[BAG_MAX]!.ok);
const day = RESIDENTS.map((r) => r).filter((r) => giftFor(giftById.get("giallo")!, r.hobbies, "") === "love");
const cold = RESIDENTS.filter((r) => giftFor(giftById.get("giallo")!, r.hobbies, r.trade.id) === "meh");
let ok = false;
for (const r of day) {
  if (((await a.act("crowd", { cmd: "who", id: r.id })).data as PersonView).met) continue; // presentato durante le commissioni

  const no = await a.shop("give", { pid: r.id, i: 0 });
  if (no.ok || no.error !== "prima parlaci") { ok = false; break; }
  ok = true;
  await a.act("crowd", { cmd: "dev", id: r.id, trust: 10 });
  const g = await a.shop("give", { pid: r.id, i: 0 });
  if (!g.ok) continue; // dorme, o è in viaggio: si prova con un altro
  const p = (await a.act("crowd", { cmd: "who", id: r.id })).data as PersonView;
  check(`il regalo giusto vale fiducia +10 (${g.note})`, p.trust === 20 && (g.data as { hit: string }).hit === "love");
  check("un regalo al giorno basta, e la borsa si svuota", !(await a.shop("give", { pid: r.id, i: 0 })).ok && (g.data as { bag: unknown[] }).bag.length === BAG_MAX - 1);
  const after = (await a.shop("bag", { pid: r.id })).data as { bag: { hit: string | null }[] };
  check("di chi conosci abbastanza sai già cosa gli piace", after.bag.every((x) => x.hit === "love"));
  break;
}
check("agli sconosciuti non si regala niente", ok);
for (const r of cold.slice(0, 12)) {
  await a.act("crowd", { cmd: "dev", id: r.id, trust: 10 });
  const g = await a.shop("give", { pid: r.id, i: 0 });
  if (!g.ok) continue;
  check(`il regalo sbagliato vale poco (${(g.data as { says: string }).says})`, (g.data as { hit: string }).hit === "meh" && ((await a.act("crowd", { cmd: "who", id: r.id })).data as PersonView).trust === 11);
  break;
}

// ---- di notte
await a.act("devGrant", { clock: "notte" });
const dark = await see("libri", lib);
check("di notte la libreria è chiusa, la sala giochi no", !dark.open && dark.deals.every((d) => d.why === "è chiuso") && !(await a.shop("deal", { city: lib, kind: "libri", id: "manuale" })).ok && (await see("giochi", home)).open);
await a.act("devGrant", { clock: "giorno" });

// ---- la sala giochi
/** Un automa gioca una partita intera; torna quello che ha risposto il server e il punteggio contato qui. */
async function game(who: typeof a, city: string, cab: CabId, k: number, spoil?: (t: string) => string, limit = 60 * 60 * 2) {
  const r = await who.shop("play", { city, kind: "giochi", cab });
  if (!r.ok) return { r, score: 0, steps: 0, again: 0 };
  const { id, seed } = r.data as { id: string; seed: number };
  const s = start(cab, seed);
  const p = player(cab, k, seed);
  const tape = new Tape();
  while (!s.over && s.t < limit) { const m = p(s); tape.put(s.t, m), step(cab, s, m); }
  const text = spoil ? spoil(tape.toString()) : tape.toString();
  for (let i = 0; i + 8000 < text.length; i += 8000) await who.shop("tape", { id, tape: text.slice(i, i + 8000) });
  const rest = text.length > 8000 ? text.slice(Math.floor((text.length - 1) / 8000) * 8000) : text;
  return { r: await who.shop("score", { id, tape: rest, steps: s.t }), score: s.score, steps: s.t, again: replay(cab, seed, text, s.t)?.score ?? -1 };
}
await fresh();
const hall = await see("giochi", home);
let thin = "";
for (const t of TOWNS) for (const c of (await see("giochi", t.city)).cabs!) if (c.board.length < 5) thin += ` ${t.city}/${c.id}`;
check(`in tutte le ${TOWNS.length} sale ogni classifica ha almeno cinque nomi da battere${thin}`, !thin);
check("in sala ci sono quattro cabinati con la classifica in ordine", hall.cabs!.length === 4 && hall.cabs!.every((c) => c.board.every((x, i) => !i || x.score <= c.board[i - 1]!.score) && c.world.length === 5));
for (const c of CABS) {
  const city = cabsOf(home).includes(c.id) ? home : TOWNS.find((t) => cabsOf(t.city).includes(c.id))!.city;
  const g = await game(a, city, c.id, 0.9);
  const d = g.r.data as PlayEnd;
  check(`${c.name}: il server conta gli stessi punti (${g.score}) e li mette in classifica al posto ${d?.rank} su ${d?.of}`, g.r.ok && d.score === g.score && d.cab.board.some((x) => x.me && x.score === g.score) && d.medal === medalOf(c.id, g.score));
}
const cab = hall.cabs![0]!.id;
const bad1 = await game(a, home, cab, 0.5, (t) => t.slice(0, 40) + "??" + t.slice(40));
const bad2 = await game(a, home, cab, 0.5, () => "zzzzzz");
check("una registrazione scritta male non vale", !bad1.r.ok && !bad2.r.ok);
const lie = await game(a, home, cab, 0.5, (t) => t.slice(0, Math.floor(t.length / 9)).replace(/[0-9a-z]+$/, ""));
check("se la registrazione è un'altra, i punti sono quelli della registrazione", lie.r.ok && lie.again >= 0 && (lie.r.data as PlayEnd).score === lie.again);
check("la stessa partita non si consegna due volte", !(await a.shop("score", { id: "p1-x", tape: "", steps: 10 })).ok);
await a.shop("dev", { strict: true });
const fast = await game(a, home, cab, 0.9);
check("una partita più veloce dell'orologio non vale", !fast.r.ok || fast.steps < 180);
await a.shop("dev", { strict: false });
check("lo stesso seme dà la stessa partita", CABS.every((c) => replay(c.id, 77, "9B9A9C9Ad", 600) === null && replay(c.id, 77, "9B9A9C9A", 600)!.score === replay(c.id, 77, "9B9A9C9A", 600)!.score));

// primo posto: si gioca finché non ci si arriva, in una sala dove il gioco lo sappiamo fare
await fresh();
await sleep(1100);
const good = hall.cabs!.find((c) => ["coax", "firewall", "antenna", "nightline"].includes(c.id))!.id;
let top: PlayEnd | null = null;
const f0 = a.state().me.fame;
for (let i = 0; i < 12 && top?.rank !== 1; i += 1) top = ((await game(a, home, good, 1, undefined, 60 * 60 * 8)).r.data as PlayEnd) ?? top;
await sleep(1200);
check(`il primo posto si vince e si paga (${top?.news.join("; ")})`, top?.rank === 1 && a.state().me.fame > f0 && top.news.some((x) => x.startsWith("primo posto")));
const c = a.state().me.counters ?? {};
check(`i contatori dei traguardi salgono (${["sh:kinds", "sh:deal", "gift:hit", "arc:play", "arc:beat", "arc:medals", "arc:top"].map((k) => c[k] ?? 0).join(" ")})`, ["sh:kinds", "sh:deal", "gift:hit", "arc:play", "arc:beat", "arc:medals", "arc:top"].every((k) => (c[k] ?? 0) > 0));

// chi ti ripassa davanti lo fa sapere
await b.act("devGrant", { credits: 5000 });
let low: PlayEnd | null = null;
for (let i = 0; i < 6 && !low; i += 1) { const g = await game(b, home, cab, 0.2, undefined, 900); if (g.r.ok && (g.r.data as PlayEnd).rank > 1) low = g.r.data as PlayEnd; }
await b.shop("dev", { forget: true, pulse: true });
await sleep(1300);
check("chi ti ripassa davanti ti scrive", b.state().mail.some((m) => /ti ho battuto/.test(m.subject)));

console.log(fails.length ? `\n${fails.length} prove fallite` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
