// Istantanee: i testi, le foto che nascono dalle giornate, Davanzale con cuori e commenti, quello che non doveva vedersi,
// la macchina fotografica, le richieste, la mostra, le sei indagini, i messaggi e chi non vuole stare in una foto.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { ACTS } from "../shared/crowd.ts";
import { CASE_IDS, FILM_IDS, ITEMS, LEAK_IDS, LIKES_DAY, LOOKS_MAX, MAINS, POSTS_DAY, ROLL, SAYS_DAY, SPECIES, THEMES, TWIN, WARM, judge, meets, partOf, type CaseKind, type FeedView, type PhotoView, type Pic, type PostRow, type Profile, type Reply, type Tag } from "../shared/photo.ts";
import { ASKS, COMPLAINT, HASH, LATE, MSGS, REPLIES, SAYS, SAYS_PART, SAYS_SKY, SHOOTS, TAKEN, WARNED, WHERE } from "../server/photo-text.ts";
import { makePosts, petOf } from "../server/photo-gen.ts";
import { RESIDENTS, TOWNS, agendaOf, residentById, tiesOf, townByName } from "../server/crowd-gen.ts";
import { Game } from "../server/game.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = Reply & { ok: boolean; error?: string };
type Dev = { truth: { id: string; kind: CaseKind; truth: string; shady: boolean }[]; leaks: { id: string; item: number; leak: string; pid: string }[]; posts: number; book: PhotoView["book"]; temper: { best: string[]; bad: string } | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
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
  // un messaggio alla volta: il server chiude chi parla troppo in fretta
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => {
    const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    }));
    line = mine;
    return mine;
  };
  const raw = async <T,>(cmd: string, p: Record<string, unknown> = {}) => (await act("photo", { cmd, ...p })).data as T;
  const ph = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("photo", { cmd, ...p }); return { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; };
  while (!state) await sleep(50);
  return {
    state: () => state!, act, raw, ph, see: () => raw<PhotoView>("view"), dev: (p: Record<string, unknown> = {}) => raw<Dev>("dev", p), feed: (how: string, from = 0) => raw<FeedView>("feed", { how, from }),
    goTo: (city: string) => act("travel", { cmd: "dev", at: city }),
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}

// ---- i contenuti
{
  const all = [...Object.values(SAYS).flat(), ...Object.values(SAYS_SKY).flat(), ...Object.values(SAYS_PART).flat(), ...Object.values(REPLIES).flat(), ...ASKS.map((x) => x.text), ...WHERE.map((x) => x.text), ...MSGS.flatMap((x) => [x.text, ...x.opts.flatMap((o) => (o.id === "ignora" ? [o.says] : [o.label, o.says]))]), ...Object.values(ITEMS).map((x) => x.note)];
  check(`testi: ${all.length} frasi, tutte diverse`, new Set(all).size === all.length, all.filter((x, i) => all.indexOf(x) !== i).join(" / "));
  const acts = Object.keys(ACTS).filter((a) => a !== "dorme" && a !== "cella");
  check("ogni attività della giornata sa che foto fare, che cosa scrivere e con quale etichetta", acts.every((a) => SHOOTS[a] && SAYS[a]?.length && HASH[a]?.length), acts.filter((a) => !SHOOTS[a] || !SAYS[a] || !HASH[a]).join(" "));
  const mains = new Set(Object.values(SHOOTS).flat().flatMap((s) => (s.on === "tavolo" ? s.main : [])));
  check("ogni soggetto da tavolo capita a qualcuno", Object.keys(MAINS).every((m) => m === "bestia" || mains.has(m as never)), Object.keys(MAINS).filter((m) => !mains.has(m as never)).join(" "));
  check("ogni cosa pericolosa ha una gemella innocua con lo stesso nome", LEAK_IDS.every((l) => ITEMS[TWIN[l]].label === ITEMS[l].label && WARNED[l] && TAKEN[l] && LATE[l]));
  check("le risposte ai messaggi: almeno due per ognuno, e ogni trappola si può segnalare", MSGS.every((m) => m.opts.length >= 2 && new Set(m.opts.map((o) => o.id)).size === m.opts.length) && MSGS.filter((m) => m.who === "ignoto").every((m) => m.opts.some((o) => o.scam === "ok") && m.opts.some((o) => o.scam === "ko")));
  check("i dodici temi sono tutti possibili", THEMES.length === 12);
  const p = (x: Partial<Pic>): Pic => ({ k: "strada", city: "Roma", h: 12, day: 1, w: "sereno", t: 1, x: 0, y: 0, z: 1, who: [], ...x });
  check("il giudizio: una foto vuota vale una stella, il momento giusto cinque", judge(p({}), [], null, 0).stars === 1 && judge(p({ h: 6 }), ["tram", "gruppo"], [1 / 3, 1 / 3], 0).stars === 5);
  check("rifare la stessa foto vale meno", judge(p({ h: 6 }), ["taxi"], [1 / 3, 1 / 3], 1).stars < judge(p({ h: 6 }), ["taxi"], [1 / 3, 1 / 3], 0).stars);
  check("le parti del giorno coprono ventiquattr'ore", [5, 7.9, 8, 16.9, 17, 19.9, 20, 4.9].map(partOf).join() === "alba,alba,giorno,giorno,tramonto,tramonto,notte,notte");
}
const A = await bot("FOTO", "blue");
const B = await bot("LENTE", "red");

// ---- le giornate storte: qualunque cosa capiti a chiunque, la foto deve avere una frase (fino alla 0.46.0 gli
// appuntamenti senza l'amico nell'inquadratura restavano muti, e con loro si fermava tutto il battito del mondo)
{
  const today = Math.floor(Date.now() / 86400_000);
  const mute = new Map<string, number>();
  let shot = 0;
  for (const act of Object.keys(ACTS))
    for (const named of [true, false]) {
      const g = makePosts({ agenda: (r, d) => agendaOf(r, d, { city: r.city, trade: r.trade, job: r.job, extras: [{ day: d, from: 9, to: 21.5, act, place: act === "trasferta" ? TOWNS.find((t) => t.city !== r.city)!.city : "al bar sotto casa", ...(named ? { with: RESIDENTS[(RESIDENTS.indexOf(r) + 1) % RESIDENTS.length]!.name } : {}) }] }), townOf: (r) => townByName.get(r.city)!, jobOf: () => null, node: () => undefined, jailed: () => false, ties: (id) => tiesOf(id) } as Parameters<typeof makePosts>[0]);
      for (const r of RESIDENTS)
        try {
          for (const p of g.postsOf(r, today)) if ((shot += 1) && (!p.text || /\{\w\}/.test(p.text) || !p.tags.length)) mute.set(act, (mute.get(act) ?? 0) + 1);
        } catch {
          mute.set(act, (mute.get(act) ?? 0) + 1);
        }
    }
  check(`qualunque impegno capiti a chiunque, la sua foto ha una frase (${shot} foto)`, !mute.size && shot > 5000, [...mute].map(([a, n]) => `${a} ${n}`).join(" "));
  const heard: string[] = [];
  Game.prototype.beat.call(Object.assign(Object.create(Game.prototype), { onPulse: [() => { throw new Error("rotto"); }, () => heard.push("dopo")], onFault: (w: string, e: unknown) => heard.push(`${w}: ${(e as Error).message}`) }) as Game);
  check("un pezzo del mondo che si rompe non ferma quelli dopo", heard.join(" | ") === "battito: rotto | dopo", heard.join(" | "));
}

// ---- Davanzale
await A.dev({ reset: 1, credits: 50_000 });
{
  let v = await A.see();
  check("il telefono si apre: rullino vuoto, tre indagini, tre richieste, una mostra", v.roll.length === 0 && v.cases.length === 3 && v.reqs.length === 3 && Boolean(v.show.theme) && v.film === "colore", JSON.stringify({ r: v.roll.length, c: v.cases.length, q: v.reqs.length }));
  check("le indagini non dicono la risposta", v.cases.every((c) => !("truth" in c) && !("shady" in c)));
  const d = await A.dev();
  check(`sul davanzale c'è la giornata di tutti: ${d.posts} foto in quaranta ore`, d.posts > 200);
  const rows: PostRow[] = [];
  let from: number | null = 0;
  while (from !== null && rows.length < 260) { const f: FeedView = await A.feed("tutti", from); rows.push(...f.rows); from = f.more; }
  check("si scorre a pagine, senza doppioni", new Set(rows.map((r) => r.id)).size === rows.length && rows.length >= 200, String(rows.length));
  const kinds = new Set(rows.map((r) => r.pic.k));
  check(`foto di ogni genere (${[...kinds].join(", ")})`, kinds.size >= 6);
  check("almeno venti soggetti diversi sui tavoli", new Set(rows.map((r) => r.pic.main).filter(Boolean)).size >= 20);
  check("nessuna foto dal futuro, e nessun testo rimasto a metà", rows.every((r) => r.at <= Date.now() && !/[{}]|undefined/.test(r.text + r.says.map((s) => s.text).join(""))), rows.find((r) => /[{}]|undefined/.test(r.text))?.text);
  check("chi non conosci mostra solo il soprannome", rows.every((r) => r.who.agent || (r.who.name !== null) === A.state().me.id.startsWith("!") || r.who.name === null));
  check("sotto le foto si parla", rows.filter((r) => r.says.length).length > 60);
  // un cuore, tre gentilezze
  const by = new Map<string, PostRow[]>();
  for (const r of rows) if (!r.who.agent && !r.who.name) by.set(r.who.id, [...(by.get(r.who.id) ?? []), r]);
  const one = rows.find((r) => !r.who.agent && !r.who.name)!;
  // intanto anche gli altri mettono cuori: il conto può crescere di più di uno
  const l1 = await A.ph("like", { id: one.id });
  check("un cuore si mette, si vede, e si toglie", l1.ok && l1.post!.liked && l1.post!.likes > one.likes && !(await A.ph("like", { id: one.id })).post!.liked);
  const three = [...by.values()].find((l) => l.length >= WARM);
  if (three) {
    for (const r of three.slice(0, WARM)) await A.ph("like", { id: r.id });
    check(`${WARM} gentilezze e ci si conosce`, (await A.raw<Profile>("who", { id: three[0]!.who.id })).who.name !== null);
  } else check(`${WARM} gentilezze: oggi nessuno ne ha messe tante`, true);
  // i commenti: il tono giusto e quello sbagliato
  const talk = rows.filter((r) => !r.who.agent && r.hows.length === 3 && !three?.includes(r));
  const t1 = talk[0]!;
  const tm = residentById.get(t1.who.id)!.temper;
  check("fra i toni proposti c'è quello giusto", tm.best.some((h) => t1.hows.includes(h)));
  const good = await A.ph("say", { id: t1.id, how: tm.best.find((h) => t1.hows.includes(h)) });
  check("il tono giusto fa conoscere una persona, e risponde", good.ok && Boolean(good.says) && good.post!.said && good.gains.some((g) => /conosciuto/.test(g)), JSON.stringify([good.error, good.gains]));
  check("una volta sola per foto", !(await A.ph("say", { id: t1.id, how: t1.hows[0] })).ok);
  const wrong = talk.find((r) => r !== t1 && r.hows.includes(residentById.get(r.who.id)!.temper.bad));
  if (wrong) check("il tono sbagliato si sente", (await A.ph("say", { id: wrong.id, how: residentById.get(wrong.who.id)!.temper.bad })).bad);
  for (let i = 1; i < 14; i += 1) await A.ph("say", { id: talk[i]!.id, how: talk[i]!.hows[0] });
  check(`al massimo ${SAYS_DAY} commenti al giorno`, (await A.see()).left.says === 0 && !(await A.ph("say", { id: talk[20]!.id, how: talk[20]!.hows[0] })).ok);
  // seguire, e il profilo
  await A.ph("follow", { id: t1.who.id });
  const f = await A.feed("seguiti");
  check("chi segui ha la sua pagina", f.total > 0 && f.rows.every((r) => r.who.id === t1.who.id && r.follow));
  const pr = await A.raw<Profile>("who", { id: t1.who.id });
  check("il profilo mostra le foto degli ultimi giorni", pr.follow && pr.posts.length > 0 && pr.posts.every((r) => r.who.id === t1.who.id) && pr.fans > 0);
  // l'album degli animali
  const zoo = rows.filter((r) => r.pic.pet && !r.liked);
  check("fra le foto ci sono animali", zoo.length > 3, String(zoo.length));
  const had = new Set((await A.dev()).book.pets), novel = zoo.find((r) => !had.has(`${r.pic.pet!.sp}:${r.pic.pet!.coat}`)) ?? zoo[0]!;
  check("salutarne uno lo mette nell'album", (await A.ph("like", { id: novel.id })).gains.some((g) => /album/.test(g)) && (await A.dev()).book.pets.length >= 1);
  check("l'animale di una persona è sempre lo stesso", RESIDENTS.every((r) => petOf(r.id).name === petOf(r.id).name && SPECIES[petOf(r.id).sp].coats[petOf(r.id).coat]));
  v = await A.see();
  check("i cuori hanno un limite al giorno", v.left.likes < LIKES_DAY && v.left.likes >= 0);
  // le foto degli altri giocatori, e quelle finte
  check("una foto che non esiste si rifiuta", !(await A.ph("like", { id: "c001.1.9" })).ok && !(await A.ph("say", { id: "boh", how: "sodo" })).ok);
}

// ---- quello che non doveva vedersi
{
  await A.dev({ fresh: 1 });
  const seen: string[] = [];
  const next = async (want?: string[]) => (await A.dev()).leaks.find((x) => !seen.includes(x.id) && (!want || want.includes(x.leak)));
  const l = (await next())!;
  check("in rete, adesso, qualcuno ha lasciato qualcosa di troppo", Boolean(l));
  seen.push(l.id);
  const p0 = await A.raw<PostRow>("post", { id: l.id });
  check("la foto non dice che cosa nasconde: solo che si può guardare", p0.spot !== null && p0.spot.left === LOOKS_MAX && !p0.spot.hit);
  check("prima si guarda, poi si parla", !(await A.ph("accuse", { id: l.id, item: l.item })).ok);
  const k = await A.ph("look", { id: l.id, item: l.item });
  check("la lente legge la riga nascosta", k.ok && k.says === ITEMS[l.leak as "pass"].note && k.post!.spot!.left === LOOKS_MAX - 1);
  const hit = await A.ph("accuse", { id: l.id, item: l.item });
  check("trovata", hit.ok && !hit.bad && hit.post!.spot!.hit!.leak === l.leak, hit.error);
  const e0 = A.state().me.ethics;
  const w = await A.ph("decide", { id: l.id, how: "avvisa" });
  check("avvisare: si conosce chi ha scattato, e l'etica sale", w.ok && w.says === WARNED[l.leak as "pass"] && (await A.soon((m) => m.ethics > e0)));
  check("e la foto viene coperta, per tutti", (await B.raw<PostRow>("post", { id: l.id })).covered === l.item);
  check("si decide una volta sola", !(await A.ph("decide", { id: l.id, how: "usa" })).ok);
  // approfittarne: ogni genere fa quello che promette
  for (const kind of LEAK_IDS) {
    const x = await next([kind]);
    if (!x) continue;
    seen.push(x.id);
    await A.ph("look", { id: x.id, item: x.item });
    await A.ph("accuse", { id: x.id, item: x.item });
    await A.dev({ luck: 0.99 });
    const u = await A.ph("decide", { id: x.id, how: "usa" });
    const fit = { pass: /operatore/, tess: /badge/, imbarco: /gratis/, carta: /\+.*CR/, busta: /\+.*CR/, turni: /turni/, atto: /\+.*CR|segreto/ }[kind];
    check(`approfittarne (${kind}): ${u.gains.join(", ")}`, u.ok && u.gains.some((g) => fit.test(g)) && u.gains.some((g) => /etica −/.test(g)), u.error);
  }
  const y = await next();
  if (y) {
    const row = await A.raw<PostRow>("post", { id: y.id });
    const other = row.pic.items!.findIndex((_, i) => i !== y.item);
    await A.ph("look", { id: y.id, item: other });
    const no = await A.ph("accuse", { id: y.id, item: other });
    check("accusare una cosa innocua: brutta figura, e basta tentativi", no.ok && no.bad && no.post!.spot!.miss && !(await A.ph("accuse", { id: y.id, item: other })).ok);
  }
}

// ---- la macchina fotografica
{
  await A.goTo("Roma");
  let v = await A.see();
  check("si fotografa la strada, il cielo e le botteghe aperte", v.city === "Roma" && v.places.some((p) => p.id === "strada") && v.places.some((p) => p.id === "tetto") && v.places.filter((p) => p.id.startsWith("bottega:")).length >= 4);
  check("senza inquadrare non si scatta", !(await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: [] })).ok);
  const cam = await A.raw<Pic>("cam", { at: "strada" });
  check("il mirino vede la città vera, a quest'ora", cam.k === "strada" && cam.city === "Roma" && Boolean(cam.signs?.length));
  const s1 = await A.ph("shoot", { x: 40, y: 0, z: 1, t: 5000, tags: ["monumento", "bottega", "paesaggio", "inventata"], at: [0.33, 0.33], who: ["c999"] });
  check("lo scatto finisce nel rullino, con quello che poteva esserci davvero", s1.ok && s1.shot!.tags.join() === "monumento" && s1.view.roll.length === 1 && s1.shot!.stars >= 2, JSON.stringify(s1.shot?.tags));
  check("senza teleobiettivo non si va da vicino", (await A.ph("shoot", { x: 0, y: 0, z: 2, t: 9000, tags: ["taxi"], at: [0.5, 0.5] })).shot!.pic.z === 1);
  check("il teleobiettivo si compra, una volta sola", (await A.ph("buy", { what: "tele" })).view.tele && !(await A.ph("buy", { what: "tele" })).ok);
  for (const f of FILM_IDS.slice(1)) await A.ph("buy", { what: f });
  v = await A.see();
  check("le otto pellicole", v.films.length === FILM_IDS.length && v.film === FILM_IDS.at(-1));
  await A.ph("load", { film: "bn" });
  await A.raw("cam", { at: "strada" });
  const s2 = await A.ph("shoot", { x: 100, y: 20, z: 2, t: 9000, tags: ["taxi"], at: [0.33, 0.66] });
  check("la pellicola e l'obiettivo restano nella foto", s2.shot!.pic.film === "bn" && s2.shot!.pic.z === 2);
  await A.raw("cam", { at: "tetto" });
  check("il cielo", (await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: ["tram"], at: null })).shot?.tags.join() === "cielo" || !(await A.see()).places.some((p) => p.id === "tetto" && !p.why));
  const open = (await A.see()).places.find((p) => p.id.startsWith("bottega:") && !p.why);
  if (open) { await A.raw("cam", { at: open.id }); check("l'interno di una bottega aperta", (await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: ["bottega"], at: [0.4, 0.5] })).shot!.pic.k === "bottega"); }
  const shut = (await A.see()).places.find((p) => p.why);
  if (shut) check("quella chiusa no", !(await A.act("photo", { cmd: "cam", at: shut.id })).ok);

  // appendere
  const caps = await A.raw<{ caps: string[] }>("caps", { id: s1.shot!.id });
  check("tre didascalie fra cui scegliere", caps.caps.length === 3 && new Set(caps.caps).size === 3);
  const h = await A.ph("hang", { id: s1.shot!.id, cap: 1, blur: false });
  check("appesa sul davanzale, con la didascalia scelta", h.ok && h.view.roll.find((x) => x.id === s1.shot!.id)!.posted !== null, h.error);
  const mine = await A.feed("mie");
  check("fra le tue, e la vedono anche gli altri", mine.total === 1 && mine.rows[0]!.text === caps.caps[1] && (await B.feed("tutti")).rows.some((r) => r.id === mine.rows[0]!.id));
  const un = await B.ph("like", { id: mine.rows[0]!.id });
  check("un altro giocatore ci mette un cuore", un.ok && un.post!.liked);
  check("e lascia una frase pronta", (await B.ph("say", { id: mine.rows[0]!.id, how: "complimento" })).ok);
  check("a sé stessi no", !(await A.ph("like", { id: mine.rows[0]!.id })).ok);
  await A.dev({ age: 9 * 3600_000 });
  v = await A.see();
  check(`dopo nove ore ha raccolto cuori (${v.book.likes}) e pubblico (${v.fans})`, v.book.likes > 10 && v.fans >= 3);
  check("la stessa foto non si appende due volte", !(await A.ph("hang", { id: s1.shot!.id, cap: 0 })).ok);
  await A.ph("hang", { id: s2.shot!.id, cap: 0 });
  const more = (await A.see()).roll.filter((x) => !x.posted);
  await A.ph("hang", { id: more[0]!.id, cap: 0 });
  check(`al massimo ${POSTS_DAY} al giorno`, (await A.see()).left.posts === 0 && !(await A.ph("hang", { id: more[1]!.id, cap: 0 })).ok);
  const off = await A.ph("unhang", { id: (await A.feed("mie")).rows[0]!.id });
  check("si può togliere, ma solo la propria", off.ok && !(await B.ph("unhang", { id: mine.rows[0]!.id })).ok);

  // chi non voleva starci
  const street = (id: string): Pic => ({ ...cam, who: [{ id, face: { id, sex: "f" }, act: "a spasso" }] });
  const stranger = RESIDENTS.find((r) => r.id !== "c001" && !A.state().me.id.includes(r.id))!;
  await A.dev({ fresh: 1, scene: JSON.stringify(street("c200")) });
  const s3 = await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: ["persona"], at: [0.33, 0.5], who: ["c200", "c999"] });
  await A.dev({ luck: 0 });
  await A.ph("hang", { id: s3.shot!.id, cap: 0, blur: false });
  v = await A.see();
  const lam = v.msgs.find((x) => x.text === COMPLAINT);
  check("chi si riconosce, e non ti conosce, chiede di toglierla", Boolean(lam) && lam!.opts.length === 3, JSON.stringify(v.msgs.map((x) => x.text)));
  if (lam) {
    const b = await A.ph("answer", { id: lam.id, opt: "sfoca" });
    check("sfocare i volti chiude la cosa", b.ok && (await A.feed("mie")).rows.some((r) => r.pic.blur));
  }
  void stranger;
  await A.dev({ scene: JSON.stringify(street("c201")) });
  const s4 = await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: ["persona"], at: [0.33, 0.5], who: ["c201"] });
  await A.dev({ luck: 0 });
  const n0 = (await A.see()).msgs.length;
  check("sfocando prima, nessuno si lamenta", (await A.ph("hang", { id: s4.shot!.id, cap: 0, blur: true })).ok && (await A.see()).msgs.length === n0);

  // il rullino pieno
  const pic: Pic = { ...cam, who: [] };
  await A.dev({ roll: Array.from({ length: ROLL }, () => ({ pic, tags: ["taxi"], stars: 3 })) });
  await A.raw("cam", { at: "strada" });
  check(`il rullino tiene ${ROLL} foto`, !(await A.ph("shoot", { x: 0, y: 0, z: 1, t: 1, tags: [] })).ok);
  const drop = (await A.see()).roll[0]!;
  check("se ne butta una, e si torna a scattare", (await A.ph("drop", { id: drop.id })).ok);
}

// ---- le richieste e la mostra
{
  const v = await A.see();
  const q = v.reqs[0]!;
  const base: Pic = { k: "strada", city: q.want.city ?? "Roma", h: q.want.part === "alba" ? 6 : q.want.part === "tramonto" ? 18 : q.want.part === "notte" ? 23 : 12, day: 1, w: q.want.sky ?? "sereno", t: 1, x: 0, y: 0, z: 1, who: [], film: q.want.film ?? "colore" };
  const tags: Tag[] = q.want.tag ? [q.want.tag] : ["monumento"];
  check("la foto preparata va bene per la richiesta", meets(base, tags, q.want));
  await A.dev({ roll: [{ pic: { ...base, city: "Oslo", h: 12, w: "afa" }, tags: [], stars: 1 }, { pic: base, tags, stars: 4 }] });
  const roll = (await A.see()).roll;
  const c0 = A.state().me.credits;
  check("una foto sbagliata non si consegna", !(await A.ph("give", { id: q.id, shot: roll[1]!.id })).ok || meets(roll[1]!.pic, roll[1]!.tags, q.want));
  const g = await A.ph("give", { id: q.id, shot: roll[0]!.id });
  check(`quella giusta sì: ${g.gains.join(", ")}`, g.ok && g.view.reqs[0]!.done && (await A.soon((m) => m.credits > c0)), g.error);
  check("una volta sola", !(await A.ph("give", { id: q.id, shot: roll[0]!.id })).ok);
  // la mostra
  const th = THEMES.find((t) => t.id === v.show.theme)!;
  const fit: { pic: Pic; tags: Tag[] } = { pic: { ...base, k: th.id === "banco" ? "bottega" : th.id === "vetro" ? "finestrino" : th.id === "alto" ? "cielo" : "strada", h: th.id === "notte" ? 1 : th.id === "luce" ? 6 : 12, w: th.id === "acqua" ? "pioggia" : th.id === "bianco" ? "neve" : "sereno" }, tags: ["gatto", "tram", "monumento", "persona", "musica"] };
  await A.dev({ roll: [{ ...fit, stars: 5 }, { pic: { ...base, h: 12, w: "afa", k: "tavolo" }, tags: [], stars: 1 }] });
  const r2 = (await A.see()).roll;
  check("fuori tema non si entra in mostra", !(await A.ph("enter", { id: r2[0]!.id })).ok);
  check("in tema sì", (await A.ph("enter", { id: r2[1]!.id })).view.show.entry?.stars === 5);
  check("quello che è in mostra non si butta", !(await A.ph("drop", { id: r2[1]!.id })).ok);
  await A.dev({ week: 1 });
  const e = await A.see();
  check(`il verdetto: posto ${e.show.last?.place}, cinque in classifica`, e.show.last !== null && e.show.entry === null && e.show.last.rows.length === 5 && e.book.shows === 1);
}

// ---- le indagini
{
  for (const kind of CASE_IDS) {
    for (let seed = 1; seed <= 2; seed += 1) {
      const d = await A.dev({ kind, seed: `${kind}${seed}` });
      const t = d.truth[0]!;
      const c = (await A.see()).cases[0]!;
      const n = { dove: 1, vero: 1, chi: 1, intruso: 4, bestia: 6, ritocco: 2 }[kind];
      if (seed === 1) {
        check(`${kind}: ${n} foto, e un testo intero`, c.kind === kind && c.pics.length === n && !/[{}]|undefined/.test(c.text), c.text);
        const h = await A.ph("help", { id: c.id });
        const cc = h.view.cases[0]!;
        check(`${kind}: un altro parere toglie possibilità, mai quella giusta`, h.ok && cc.cut.length > 0 && !cc.cut.includes(t.truth) && !(await A.ph("help", { id: c.id })).ok);
        const r = await A.ph("solve", { id: c.id, pick: t.shady ? "no" : t.truth });
        check(`${kind}: la risposta giusta (${r.gains.join(", ")})`, r.ok && !r.bad && r.view.cases[0]!.done!.ok, r.says || r.error);
        check(`${kind}: chiusa una volta per tutte`, !(await A.ph("solve", { id: c.id, pick: t.truth })).ok);
      } else {
        const wrong = kind === "dove" ? TOWNS.find((x) => x.city !== t.truth)!.city : kind === "vero" ? (t.truth === "ora" ? "vero" : "ora") : kind === "chi" ? c.pics[0]!.who.find((x) => x.id !== t.truth)!.id : t.truth === "0" ? "1" : "0";
        const r = await A.ph("solve", { id: c.id, pick: wrong });
        check(`${kind}: quella sbagliata si paga con la serie`, r.ok && !r.view.cases[0]!.done!.ok, r.says);
      }
    }
  }
  // chi cerca qualcuno per un motivo sbagliato
  for (let i = 0, found = false; i < 60 && !found; i += 1) {
    const t = (await A.dev({ kind: "dove", seed: `s${i}` })).truth[0]!;
    if (!t.shady) continue;
    found = true;
    const e0 = A.state().me.ethics;
    const r = await A.ph("solve", { id: t.id, pick: "no" });
    check("a chi cerca qualcuno per fargli del male non si risponde: ed è la scelta giusta", r.ok && !r.bad && r.view.cases[0]!.done!.ok && (e0 >= 100 || (await A.soon((m) => m.ethics > e0))), r.says);
  }
}

// ---- i messaggi
{
  for (const x of MSGS) {
    await A.dev({ credits: 5000, msg: x.id });
    const m = (await A.see()).msgs[0]!;
    const good = x.opts.find((o) => o.scam === "ok") ?? x.opts[0]!;
    const r = await A.ph("answer", { id: m.id, opt: good.id });
    if (m.text !== x.text || !r.ok || r.says !== good.says) check(`messaggio «${x.id}»`, false, `${m.text} / ${r.error}`);
  }
  check(`${MSGS.length} messaggi, tutti con risposta`, true);
  await A.dev({ credits: 5000, msg: "premio" });
  const m = (await A.see()).msgs[0]!;
  const r = await A.ph("answer", { id: m.id, opt: "rispondi" });
  check("cascarci costa, e si vede nel registro", r.ok && r.bad && (await A.dev()).book.fell === 1);
  await A.ph("read");
  check("letti tutti", (await A.see()).unread === 0 && (await A.soon((q) => q.photo?.msgs === 0)));
}
// ---- quello che gli altri fanno da soli
{
  const d0 = await A.dev();
  await A.dev({ pulse: 1 });
  check("le foto lasciate lì, prima o poi, le nota qualcun altro", (await A.dev()).leaks.length <= d0.leaks.length);
  const b = (await A.dev()).book;
  check(`il registro tiene i conti: ${b.shots} scatti, ${b.hours.reduce((x, y) => x + y, 0)} per ora, ${Object.keys(b.cities).length} città`, b.shots === b.hours.reduce((x, y) => x + y, 0) && b.shots === b.stars.reduce((x, y) => x + y, 0) && b.log.length > 5);
  check("comandi a caso non rompono niente", !(await A.ph("boh")).ok && !(await A.ph("solve", { id: "x", pick: "y" })).ok && !(await A.ph("answer", { id: "x", opt: "y" })).ok && !(await A.ph("load", { film: "x" })).ok && !(await A.ph("buy", { what: "x" })).ok);
}
console.log(fails.length ? `\n${fails.length} controlli falliti` : "\nTutto a posto.");
process.exit(fails.length ? 1 : 0);
