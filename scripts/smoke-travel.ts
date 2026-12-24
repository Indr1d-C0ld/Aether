// I viaggi: le linee e le coincidenze, chi c'è a bordo, tutte le scene con tutte le scelte, i controlli, le viste, il vagone
// ristorante e i bagagli, l'arrivo e i suoi vantaggi, il corriere dalla chiave alla consegna, due giocatori sullo stesso treno.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import type { CrowdNow, StreetView } from "../shared/crowd.ts";
import type { ShopView } from "../shared/shops.ts";
import { ACTS, HOW, WEATHER, tradeById, type Weather } from "../shared/crowd.ts";
import { GRID, HUBS, IMPLANTS, JOBS_DAY, KEY_IDS, KINDS, LANDS, LINES, NEAR_LAND, SHEET, SIGHTS, STYLES, STYLE_NAME, legMs, sightFits, type CardRow, type Hint, type Kind, type TravelView, type TripView } from "../shared/travel.ts";
import { CARGO, CHAT, CHECKS, CHECK_SAYS, HEAD, SCENES, STOPS, TRUSTED, WHYS } from "../server/travel-text.ts";
import { HOBBIES, RESIDENTS, TOWNS, outingOf, residentById } from "../server/crowd-gen.ts";
import { giftById, hash } from "../shared/shops.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = { says: string; gains: string[]; bad: boolean; travel: TravelView; key?: string[] };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
async function bot(h: string) {
  let state: GameState | null = null;
  let seq = 0;
  const toasts: string[] = [];
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction: "red" })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "toast") toasts.push(m.text);
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(36); // il server chiude chi manda più di trenta messaggi al secondo
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  const tr = (cmd: string, p: Record<string, unknown> = {}) => act("travel", { cmd, ...p });
  const see = async () => (await tr("view")).data as TravelView;
  const dev = async (p: Record<string, unknown>) => (await tr("dev", p)).data as { trip: { slots: { kind: string; at: number }[] } | null; job: { key: string[]; until: number; whole: number } | null; at: string; counters: Record<string, number> };
  const rich = async (credits: number) => {
    while (!state) await sleep(50);
    return tr("dev", { credits });
  };
  return { state: () => state!, act, tr, see, dev, rich, toasts };
}

// ---- le regole
const towns = new Set(TOWNS.map((t) => t.city));
check("le linee fermano in città che esistono, con un paesaggio per ogni tratto", LINES.every((l) => l.stops.every((s) => towns.has(s)) && l.legs.length === l.stops.length - 1 && l.legs.every((g) => g.length && g.every((x) => LANDS.includes(x)))) && new Set(LINES.map((l) => l.id)).size === LINES.length && Object.keys(NEAR_LAND).every((c) => towns.has(c)));
const seen = new Set(["Roma"]);
for (let n = 0; n !== seen.size; ) { n = seen.size; for (const l of LINES) if (l.stops.some((s) => seen.has(s))) l.stops.forEach((s) => seen.add(s)); }
check("tutte le città si raggiungono via terra o via mare", seen.size === TOWNS.length);
check("i voli fra gli scali vanno e tornano", Object.entries(HUBS).every(([h, l]) => towns.has(h) && l.every((o) => HUBS[o]?.includes(h))));
const all = [...SCENES, ...STOPS, ...HEAD];
check("ogni scena ha almeno due scelte diverse, e chi parla di qualcuno ce l'ha a bordo", all.every((s) => s.opts.length >= 2 && new Set(s.opts.map((o) => o.id)).size === s.opts.length && s.opts.every((o) => !o.risk || (o.bad && o.badly)) && (s.who || !JSON.stringify(s).includes("{p}"))) && new Set(all.map((s) => s.id)).size === all.length);
check("ogni mezzo ha abbastanza scene per non ripetersi", KINDS.every((k) => SCENES.filter((s) => s.on.includes(k) && !s.fit).length >= 14));
const sky = Object.keys(WEATHER) as Weather[];
check("dal finestrino c'è sempre qualcosa da vedere", KINDS.every((k) => LANDS.every((l) => [true, false].every((n) => sky.every((w) => SIGHTS.some((s) => sightFits(s, k, l, n, w)))))) && new Set(SIGHTS.map((s) => s.id)).size === SIGHTS.length);
check("ogni abitante ha almeno due motivi per partire", RESIDENTS.every((r) => WHYS.filter((w) => w.w && w.fit(r, false)).length >= 2) && WHYS.every((w) => !w.w || RESIDENTS.some((r) => w.fit(r, true))));
check("si può parlare in ogni modo, e chi si fida lascia qualcosa", Object.keys(HOW).every((h) => Object.values(CHAT[h as keyof typeof CHAT]).every((l) => l.length >= 2)) && [...tradeById.values()].every((t) => TRUSTED[t.hand]));
check("le passioni degli abitanti non sono cambiate con i viaggi", !HOBBIES.includes("trasferta") && !HOBBIES.includes("viaggio") && Boolean(ACTS.trasferta));
check("un viaggio dura qualche minuto, mai un'ora", KINDS.every((k) => legMs(k, 3) >= 120_000 && legMs(k, 100) <= 10 * 60_000) && LINES.every((l) => legMs(l.kind, 3, SHEET[l.style].pace) >= 90_000 && legMs(l.kind, 90, SHEET[l.style].pace) <= 12 * 60_000));
check("dodici mezzi, ognuno con la sua scheda e un vantaggio diverso", STYLES.length === 12 && STYLES.every((s) => STYLE_NAME[s] && SHEET[s].text.length > 30) && new Set(STYLES.map((s) => SHEET[s].perk)).size === 12 && STYLES.filter((s) => s !== "jet" && s !== "elica").every((s) => LINES.some((l) => l.style === s)));
const day = Math.floor(Date.now() / 86400_000);
const out = RESIDENTS.filter((r) => outingOf(r, day));
check(`ogni giorno parte qualcuno per conto suo (${out.length})`, out.length >= 8 && out.length <= 90 && out.every((r) => { const o = outingOf(r, day)!; return towns.has(o.to) && o.to !== r.city && o.go + 3 < o.back && o.back + 3 <= 24; }));

// ---- la stazione
const a = await bot("viandante");
await a.rich(50_000);
let v = await a.see();
const home = v.at;
check("si comincia da casa, con un tabellone pieno", v.home === home && v.board.length >= 3 && KINDS.some((k) => v.board.some((d) => d.kind === k)) && v.trip === null && v.desk.offers.length === 3 && !v.desk.job);
check("le partenze hanno fermate in ordine, tempi e prezzi che crescono", v.board.every((d) => d.stops.every((s, i) => s.cost > 0 && s.ms > 0 && (!i || (s.ms > d.stops[i - 1]!.ms && s.cost > d.stops[i - 1]!.cost)))));
// si comincia da una città a caso: se è proprio Auckland, l'altra parte del mondo è Madrid
const far0 = home === "Auckland" ? "Madrid" : "Auckland";
const back = (await a.tr("route", { to: far0 })).data as { fast: Hint; cheap: Hint };
check("il tabellone sa come arrivare dall'altra parte del mondo", back.fast.legs.at(-1)!.to === far0 && back.cheap.legs[0]!.from === home && back.cheap.cost <= back.fast.cost && back.fast.ms <= back.cheap.ms);
let ok = 0;
for (const t of TOWNS) if (t.city !== home) { const r = (await a.tr("route", { to: t.city })).data as { fast: Hint | null }; if (r.fast && r.fast.legs.every((l, i) => !i || l.from === r.fast!.legs[i - 1]!.to)) ok += 1; }
check("per ogni città c'è una strada, con le coincidenze giuste", ok === TOWNS.length - 1);
check("non si parte per dove la linea non va, né senza posto", !(await a.tr("go", { dep: "boh", to: "Roma" })).ok && !(await a.tr("go", { dep: v.board[0]!.id, to: home })).ok && !(await a.tr("go", { dep: v.board[0]!.id, to: v.board[0]!.stops[0]!.city, cls: "terza" })).ok && !(await a.tr("card", { opt: "x" })).ok);
await a.dev({ at: "Parigi" });
v = await a.see();
const plane = v.board.find((d) => d.kind === "aereo")!;
check("su un aereo non si sale senza biglietto", !(await a.tr("go", { dep: plane.id, to: plane.stops[0]!.city, cls: "senza" })).ok);
await a.rich(5);
check("senza soldi si resta a terra, ma senza biglietto si parte", !(await a.tr("go", { dep: "oriente:+", to: "Istanbul" })).ok);
await a.rich(50_000);

// ---- a bordo
const go = async (dep: string, to: string, cls = "seconda") => {
  const r = await a.tr("go", { dep, to, cls });
  if (!r.ok) console.log("  partenza rifiutata:", r.error);
  await a.dev({ skip: 5 });
  return (await a.see()).trip!;
};
await sleep(500);
const cr0 = a.state().me.credits;
const orient = (await a.see()).board.find((x) => x.id === "oriente:+")!.stops.at(-1)!.cost;
let t = await go("oriente:+", "Istanbul");
check("si parte: tre tratti, con le fermate vere", t.legs.map((l) => l.to).join() === "Vienna,Bucarest,Istanbul" && t.style === "epoca" && t.end > Date.now() && t.off === "Vienna");
await sleep(400);
check("il biglietto si paga una volta, e la barra in alto lo sa", cr0 - a.state().me.credits === orient && a.state().me.travel?.to === "Istanbul");
check("a bordo c'è gente vera, che è davvero in viaggio", t.pax.length >= 4 && t.pax.every((p) => residentById.has(p.who.id) && p.who.act === "è in viaggio" && towns.has(p.to)) && t.pax.some((p) => p.on));
check("non si parte due volte, e in viaggio non si caricano dati", !(await a.tr("go", { dep: "oriente:+", to: "Vienna" })).ok && !(await a.tr("take", { id: "x" })).ok && !(await a.tr("implant")).ok);
const who = t.pax.find((p) => p.on)!;
const temper = residentById.get(who.who.id)!.temper;
let r = await a.tr("talk", { pid: who.who.id, how: temper.best[0] });
let d = r.data as Ans;
check("la parola giusta avvicina, e si scopre perché viaggia", r.ok && !d.bad && d.gains.some((g) => g.startsWith("fiducia +")) && Boolean(d.travel.trip!.pax.find((p) => p.who.id === who.who.id)!.why) && !JSON.stringify(d).includes("{z}"));
check("ci si parla una volta sola per viaggio", !(await a.tr("talk", { pid: who.who.id, how: temper.best[0] })).ok);
r = await a.tr("treat", { pid: who.who.id });
check("si offre un caffè, una volta", r.ok && !(await a.tr("treat", { pid: who.who.id })).ok);
r = await a.tr("roam", { what: "mensa" });
check("al vagone ristorante si mangia una volta", r.ok && !(await a.tr("roam", { what: "mensa" })).ok && (r.data as Ans).travel.trip!.did.includes("mensa"));
await a.dev({ luck: 0.1 });
r = await a.tr("roam", { what: "bagagli" });
check("fra i bagagli si trova qualcosa", r.ok && !(r.data as Ans).bad && (r.data as Ans).gains.length > 0);
// la sosta
const legs = t.legs;
await a.dev({ skip: (legs[0]!.arr - Date.now()) / 1000 + 1 });
t = (await a.see()).trip!;
check("alla fermata di mezzo si può scendere un momento", t.card?.tag === "fermata" && !t.card.text.includes("{c}") && t.card.text.includes("Vienna"));
r = await a.tr("off");
v = await a.see();
check("a mezzo fermo si può scendere subito", r.ok && v.trip === null);
check("si arriva: ci si è di persona, con una cartolina in più", v.at === "Vienna" && v.trip === null && v.came?.city === "Vienna" && v.came.fresh && v.album.cities.includes("Vienna") && v.album.lines.includes("oriente"));
const shop = (await a.act("shop", { cmd: "list", city: "Vienna" })).data as unknown;
void shop;
const st = (await a.act("crowd", { cmd: "street", city: "Vienna" })).data as StreetView;
const kind = st.shops[0]!.kind;
const sv = (await a.act("shop", { cmd: "view", city: "Vienna", kind })).data as ShopView | undefined;
check("nelle botteghe di dove sei non si paga più il viaggio", Boolean(sv) && sv!.trip === 0);

// ---- tutte le scene, tutte le scelte
await a.dev({ at: "Roma" });
t = await go("palatino:-", "Parigi");
r = await a.tr("off");
t = (await a.see()).trip!;
check("in corsa si prenota la prossima fermata", r.ok && t.legs.length === 1 && t.legs[0]!.to === "Milano" && t.off === null && !(await a.tr("off")).ok);
await a.dev({ at: "Roma" });
const LINE: Record<Kind, [string, string]> = { treno: ["palatino:-", "Parigi"], nave: ["levante:+", "Il Cairo"], aereo: ["", ""] };
v = await a.see();
const fly = v.board.find((x) => x.kind === "aereo")!;
LINE.aereo = [fly.id, fly.stops[0]!.city];
const bad: string[] = [];
let tried = 0;
const clean = (id: string, x: Ans) => {
  const s = JSON.stringify([x.says, x.gains]);
  if (!x.says || /undefined|NaN|null|\{[pcwz]\}/.test(s)) bad.push(`${id}: ${s.slice(0, 120)}`);
};
for (const k of KINDS) {
  const mine = [...SCENES.filter((s) => (s.on.length === 1 ? s.on[0] === k : k === "treno" ? s.on.includes("treno") : k === "nave" ? !s.on.includes("treno") && s.on.includes("nave") : false)), ...(k === "nave" ? [...HEAD, ...STOPS] : [])];
  await a.dev({ at: "Roma", heat: 10, job: { size: 160, to: "Oslo" } });
  await go(LINE[k][0], LINE[k][1], "prima");
  for (const s of mine) for (const o of s.opts) for (const luck of o.risk ? [0, 0.99] : [0.5]) {
    tried += 1;
    await a.rich(9000);
    if ((await a.see()).trip!.end - Date.now() < 60_000) await a.dev({ at: "Roma", job: { size: 160, to: "Oslo" } }), await go(LINE[k][0], LINE[k][1], "prima");
    await a.dev({ scene: s.id, slot: "scena", heat: 10, job: { size: 160, to: "Oslo" } });
    const c = (await a.see()).trip!.card;
    if (c?.id !== s.id || /\{[pcwz]\}/.test(c.text + c.opts.map((x) => x.label).join())) { bad.push(`${s.id}: carta ${c?.id} «${c?.text}»`); continue; }
    if ((s.who ?? false) !== Boolean(c.pid)) bad.push(`${s.id}: persona`);
    if (c.pid && !(await a.see()).trip!.pax.find((p) => p.who.id === c.pid)?.who.name) bad.push(`${s.id}: chi parla non ha un nome`);
    await a.dev({ luck });
    const x = await a.tr("card", { opt: o.id });
    if (!x.ok) { bad.push(`${s.id}.${o.id}: ${x.error}`); continue; }
    clean(`${s.id}.${o.id}`, x.data as Ans);
    if (o.risk && (x.data as Ans).bad !== (luck === 0)) bad.push(`${s.id}.${o.id}: rischio al contrario`);
  }
}
bad.slice(0, 12).forEach((x) => console.log("  ", x));
check(`tutte le scene rispondono a tutte le scelte (${tried})`, !bad.length && tried > 170);
check("le conseguenze esistono davvero", all.every((s) => s.opts.every((o) => (o.eff.gift ?? []).every((g) => giftById.has(g)))));

// ---- i controlli
bad.length = 0;
let bills = 0;
for (const kind of Object.keys(CHECKS)) for (const luck of [0, 0.999]) {
  await a.dev({ at: "Roma", heat: 50, job: { hot: true, to: "Oslo", size: 40 } });
  await a.rich(9000);
  await go("palatino:-", "Parigi", kind === "biglietti" ? "senza" : "seconda");
  const p = (await a.see()).trip!.pax.find((x) => x.on)!;
  await a.act("crowd", { cmd: "dev", id: p.who.id, trust: 60 });
  for (const id of Object.keys(CHECK_SAYS)) {
    await a.dev({ slot: kind });
    const tv = (await a.see()).trip;
    const o = tv?.card?.opts.find((x) => x.id === id);
    if (!tv?.card || tv.card.tag !== "controllo") { bad.push(`${kind}: niente carta`); break; }
    if (!o) continue;
    bills += 1;
    if (o.risk === null || o.risk < 0 || o.risk > 90 || Number.isNaN(o.cost)) bad.push(`${kind}.${id}: rischio ${o.risk}`);
    await a.dev({ luck });
    const x = await a.tr("card", { opt: id });
    if (!x.ok) { bad.push(`${kind}.${id}: ${x.error}`); continue; }
    clean(`${kind}.${id}`, x.data as Ans);
    if ((x.data as Ans).bad !== (luck === 0 && o.risk! > 0)) bad.push(`${kind}.${id}: esito al contrario`);
  }
}
bad.forEach((x) => console.log("  ", x));
check(`ogni controllo si supera o si paga, in tutti i modi (${bills})`, !bad.length && bills >= 24);
await a.dev({ at: "Roma", heat: 80, job: { hot: true, to: "Oslo", size: 40 } });
await go("palatino:-", "Parigi");
await a.dev({ slot: "frontiera", luck: 0 });
let c = (await a.see()).trip!.card!;
const risky = c.opts.find((o) => o.id === "documenti")!.risk!;
r = await a.tr("card", { opt: "documenti" });
check("chi scotta e porta roba che scotta ne esce male", risky >= 60 && (r.data as Ans).bad && (r.data as Ans).gains.some((g) => g.startsWith("dati persi")) && (r.data as Ans).travel.desk.job!.whole === 70);
await a.dev({ at: "Roma", heat: 0 });
await a.dev({ job: { to: "Oslo" } });
await go("palatino:-", "Parigi");
await a.dev({ slot: "frontiera" });
c = (await a.see()).trip!.card!;
check("chi non ha niente da nascondere passa quasi sempre", c.opts.find((o) => o.id === "documenti")!.risk! <= 10);

// ---- le viste
let got = 0;
for (const s of SIGHTS) {
  await a.dev({ sight: s.id });
  const x = await a.tr("look");
  if (x.ok && (x.data as Ans).says.startsWith(s.label)) got += 1;
}
v = await a.see();
check("tutte le viste si possono raccogliere, una volta sola", got === SIGHTS.length && v.album.sights.length === SIGHTS.length && !(await a.tr("look")).ok);

// ---- l'attesa senza rispondere, e i saluti
await a.dev({ slot: "frontiera", luck: 0.999 });
await a.see();
await a.dev({ skip: 62, tick: true });
v = await a.see();
check("chi non risponde a un controllo mostra i documenti che ha", v.trip!.log.length > 0 && v.trip!.card?.id !== "frontiera");
const b = await bot("compagna");
await b.rich(9000);
await a.dev({ reset: true });
await a.dev({ at: "Tokyo" });
await b.dev({ at: "Tokyo" });
await go("ventitre:+", "Los Angeles");
await b.tr("go", { dep: "ventitre:+", to: "Los Angeles", cls: "prima" });
t = (await a.see()).trip!;
check("sulla stessa nave ci si vede", t.mates.length === 1 && t.mates[0]!.handle.startsWith("compagna"));
r = await a.tr("hail", { id: t.mates[0]!.id });
await sleep(300);
check("e ci si saluta, una volta", r.ok && b.toasts.some((x) => x.includes("viaggia con te")) && !(await a.tr("hail", { id: t.mates[0]!.id })).ok);
const far = t.legs[0]!;
check("attraversando il Pacifico si va dalla parte giusta", far.x0 > 250 && far.x1 < 90 && (await a.see()).hour >= 0);
await a.dev({ skip: 3000 });
await sleep(1600);
await b.dev({ skip: 3000 });
await sleep(1600);
check("si arriva anche senza guardare", (await b.dev({})).at === "Los Angeles" && b.toasts.some((x) => x === "Sei a Los Angeles"));

// ---- il corriere
await a.dev({ reset: true });
await a.dev({ at: "Vienna" });
await a.rich(9000);
v = await a.see();
const small = v.desk.offers[0]!;
check("a ogni sportello tre carichi, con distanza e dimensioni diverse", v.desk.offers.length === 3 && v.desk.offers.every((o) => towns.has(o.to) && o.to !== "Vienna" && o.pay > 0 && residentById.has(o.from.id)) && v.desk.cap === 80 && v.desk.offers.every((o) => !o.why === o.size <= 160));
r = await a.tr("take", { id: small.id });
d = r.data as Ans;
const key = d.key!;
check("chi carica i dati fa vedere tre immagini, una volta sola", r.ok && key.length === 3 && key.every((k) => KEY_IDS.includes(k)) && !JSON.stringify(d.travel).includes(`"key"`) && d.travel.desk.job!.grid === null && !(await a.tr("take", { id: v.desk.offers[1]!.id })).ok);
check("non si consegna dove capita", !(await a.tr("deliver", { keys: key })).ok);
await a.dev({ at: small.to });
v = await a.see();
const grid = v.desk.job!.grid!;
check("a destinazione le tre immagini sono nascoste fra nove", grid.length === GRID && key.every((k) => grid.includes(k)));
const wrong = grid.filter((k) => !key.includes(k)).slice(0, 1);
check("servono tre immagini diverse", !(await a.tr("deliver", { keys: [key[0], key[0], key[0]] })).ok);
r = await a.tr("deliver", { keys: [key[0], key[1], ...wrong] });
check("sbagliare costa, ma dice quante erano giuste", r.ok && (r.data as Ans).bad && (r.data as Ans).says.includes("2 su 3"));
const c0 = (await a.dev({})) && a.state().me.credits;
r = await a.tr("deliver", { keys: [...key].reverse() });
await sleep(350);
d = r.data as Ans;
check("alla seconda si incassa l'ottanta per cento", r.ok && !d.bad && a.state().me.credits - c0 === Math.round((small.pay * 0.8) / 10) * 10 && d.travel.desk.job === null);
await a.dev({ job: { to: small.to, pay: 1000, whole: 50 } });
await a.dev({ expire: true });
r = await a.tr("deliver", { keys: KEY_IDS.slice(0, 3) });
check("in ritardo, e con metà dei dati, si incassa poco", r.ok && (r.data as Ans).gains.some((g) => g.includes("200")));
await a.dev({ job: { to: small.to } });
for (let i = 0; i < 3; i += 1) r = await a.tr("deliver", { keys: KEY_IDS.slice(3, 6) });
check("al terzo errore i dati sono perduti", (r.data as Ans).bad && (r.data as Ans).travel.desk.job === null);
await a.dev({ job: { to: "Oslo" } });
await a.dev({ expire: "tutto" });
await sleep(300);
check("un carico scaduto da troppo si cancella, e te lo scrivono", (await a.see()).desk.job === null && a.state().mail.some((m) => m.subject === "Non serve più"));
await a.dev({ job: { to: "Oslo" } });
check("si può rinunciare", (await a.tr("drop")).ok && !(await a.tr("drop")).ok);
await a.rich(9000);
r = await a.tr("implant");
check("l'impianto si allarga due volte, poi basta", r.ok && (r.data as Ans).travel.desk.cap === IMPLANTS[1].cap && (await a.tr("implant")).ok && !(await a.tr("implant")).ok && (await a.see()).desk.cap === 320);
await a.dev({ again: true, at: "Mosca" });
let took = 0;
for (const city of ["Mosca", "Roma"]) { await a.dev({ at: city }); for (const o of (await a.see()).desk.offers) { if ((await a.tr("take", { id: o.id })).ok) took += 1; await a.tr("drop"); } }
check(`i carichi sono al massimo ${JOBS_DAY} al giorno`, took === JOBS_DAY);
check("ce n'è per tutti i gusti", CARGO.filter((x) => x.hot).length >= 6 && CARGO.filter((x) => !x.hot).length >= 8);

// ---- ogni mezzo ha il suo carattere, e il registro tiene i conti
await a.dev({ reset: true, heat: 40 });
await a.rich(9000);
await a.dev({ at: "Roma" });
const ride = async (dep: string, to: string, from: string, cls = "seconda") => { await a.dev({ at: from }); return go(dep, to, cls); };
const end = async () => { await a.dev({ skip: 4000 }); return a.see(); };
await ride("palatino:-", "Parigi", "Roma");
v = await end();
check("in cuccetta si dorme: si arriva con meno calore", v.came!.gains.some((g) => g.startsWith("calore −2")));
await ride("transiberiana:+", "Pechino", "Mosca");
t = (await a.see()).trip!;
let m0 = a.state().me.credits;
r = await a.tr("treat", { pid: t.pax.find((p) => p.on)!.who.id });
await sleep(350);
check("il tè del samovar non costa niente", r.ok && a.state().me.credits === m0);
await end();
await ride("atlantico:+", "New York", "Londra");
await sleep(350);
m0 = a.state().me.credits;
r = await a.tr("roam", { what: "mensa" });
await sleep(350);
check("sul transatlantico la cena è compresa per tutti", r.ok && a.state().me.credits === m0 && (r.data as Ans).gains.includes("esperienza +16"));
v = await end();
const bk = v.book;
check("il registro segna viaggi, chilometri, spese e mezzi", bk.trips === 3 && bk.last.length === 3 && bk.last[0]!.to === "New York" && bk.last[0]!.style === "liner" && bk.km === bk.last.reduce((n, x) => n + x.km, 0) && bk.spent === bk.last.reduce((n, x) => n + x.cost, 0) && Object.keys(bk.by).length === 3 && bk.ms > 600_000);
const trans = v.board.length > 0 && (await a.dev({ at: "Tokyo" }), (await a.see()).board.find((x) => x.id === "proiettile:-"));
check("il treno veloce è più veloce degli altri", !trans || trans.stops[0]!.ms < legMs("treno", 3) * 0.95);

// ---- il mondo intorno
const now = (await a.act("crowd", { cmd: "now" })).data as CrowdNow;
check("il resto del gioco continua a rispondere", now.cities.length === TOWNS.length);
const paid = (await a.dev({})).counters;
check("ogni cosa fatta viene contata", ["tr:trip", "tr:km", "tr:city", "tr:line", "tr:sight", "tr:talk", "tr:scene", "tr:check", "tr:job"].every((k) => (paid[k] ?? 0) > 0));
void hash;
void ({} as CardRow | TripView);

console.log(fails.length ? `\n${fails.length} VERIFICHE FALLITE` : "\nVIAGGI OK");
process.exit(fails.length ? 1 : 0);
