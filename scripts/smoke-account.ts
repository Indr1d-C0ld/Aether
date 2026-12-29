// L'account di chi gioca: uscire chiude davvero la sessione, la chiave si cambia, sul disco non restano codici d'accesso, e chi
// viene eliminato non lascia bloccati crew, sfide e scambi. La prima parte parla col server, la seconda ha un mondo in memoria.
// Uso: scripts/test-all.sh
import WebSocket from "ws";
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ServerMsg } from "../shared/types.ts";

const port = process.argv[2] ?? "7077";
const fails: string[] = [];
const check = (name: string, ok: unknown, more: unknown = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(more)}`}`); if (!ok) fails.push(name); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- col server
type Line = Awaited<ReturnType<typeof dial>>;
/** Una finestra aperta: ricorda le risposte d'accesso e se il server l'ha chiusa. */
async function dial() {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), seen: ServerMsg[] = [], wait = new Map<number, (m: any) => void>();
  let n = 0;
  ws.on("message", (raw) => { const m = JSON.parse(String(raw)) as ServerMsg; if (m.t === "res") wait.get(m.id)?.(m); else if (m.t !== "state" && m.t !== "delta" && m.t !== "irc") seen.push(m); });
  await new Promise((r) => ws.on("open", r));
  const send = (m: unknown) => ws.send(JSON.stringify(m));
  const until = async (f: (m: ServerMsg) => boolean) => { for (let i = 0; i < 100; i += 1) { const m = seen.find(f); if (m) return seen.splice(seen.indexOf(m), 1)[0] as any; await sleep(20); } return null; };
  return {
    ws, seen, send, until,
    enter: async (m: Record<string, unknown>) => (send(m), until((x) => x.t === "auth_ok" || x.t === "auth_err")),
    do: (a: string, p: Record<string, unknown> = {}) => new Promise<any>((r) => { n += 1; wait.set(n, r); setTimeout(() => r({ ok: false, error: "nessuna risposta" }), 3000); send({ t: "do", id: n, a, p }); }),
  };
}
const hello = async (token: string) => { const l = await dial(), r = await l.enter({ t: "hello", token }); l.ws.close(); return r?.t === "auth_ok"; };
const login = async (handle: string, pass: string): Promise<[Line, any]> => { const l = await dial(); return [l, await l.enter({ t: "auth", mode: "login", handle, pass })]; };

const h = `acc_${Math.random().toString(36).slice(2, 7)}`, KEY = "segreto123", NEW = "altra-chiave-9";
const pc = await dial(), reg = await pc.enter({ t: "auth", mode: "register", handle: h, pass: KEY, faction: "red" });

// ---- uscire
{
  const [phone, p] = await login(h, KEY), twin = await dial();
  await twin.enter({ t: "hello", token: p.token });
  check("ogni accesso ha la sua sessione", p.token && p.token !== reg.token && (await hello(p.token)));
  phone.send({ t: "bye", token: p.token });
  check("a chi esce il server risponde", await phone.until((m) => (m as { t: string }).t === "bye"));
  check("dopo l'uscita quel codice non apre più niente", !(await hello(p.token)));
  check("e dalla stessa finestra non si gioca più", (await phone.do("connect", { chain: [] })).error === "non autenticato");
  check("un'altra finestra con la stessa sessione torna all'ingresso", (await twin.until((m) => m.t === "auth_err"))?.error === "sessione scaduta" && (await twin.do("connect", { chain: [] })).error === "non autenticato");
  check("le altre sessioni restano aperte", await hello(reg.token));
  const cold = await dial();
  cold.send({ t: "bye", token: "non esiste" }), cold.send({ t: "bye" }), cold.send({ t: "bye", token: 7 });
  check("un'uscita senza senso non rompe niente", (await cold.until((m) => (m as { t: string }).t === "bye")) && (await hello(reg.token)));
  for (const l of [phone, twin, cold]) l.ws.close();
}

// ---- cambiare la chiave
{
  const [phone, p] = await login(h, KEY);
  check("si vede da quanti dispositivi si può entrare", (await pc.do("access", { cmd: "view" })).data?.devices === 2);
  check("per cambiare la chiave serve quella di adesso", (await pc.do("access", { cmd: "key", old: "sbagliata", pass: NEW })).ok === false && (await hello(p.token)));
  check("una chiave corta non va", /almeno/.test((await pc.do("access", { cmd: "key", old: KEY, pass: "abc" })).error));
  check("né la stessa di prima", (await pc.do("access", { cmd: "key", old: KEY, pass: KEY })).ok === false);
  check("né qualcosa che non è un testo", (await pc.do("access", { cmd: "key", old: { a: 1 }, pass: ["x"] })).ok === false);
  const r = await pc.do("access", { cmd: "key", old: KEY, pass: NEW });
  check("con la chiave giusta si cambia, e si resta dentro", r.ok && r.data?.token && (await pc.do("access", { cmd: "view" })).data?.devices === 1, r);
  check("l'altro dispositivo viene chiuso", (await phone.until((m) => m.t === "auth_err")) && (await phone.do("connect", { chain: [] })).error === "non autenticato");
  check("i codici di prima non valgono più", !(await hello(p.token)) && !(await hello(reg.token)));
  check("quello nuovo sì", r.data?.token && (await hello(r.data.token)));
  const [l1, bad] = await login(h, KEY), [l2, good] = await login(h, NEW);
  check("si entra con la chiave nuova, non con la vecchia", bad?.t === "auth_err" && good?.t === "auth_ok");
  const o = await pc.do("access", { cmd: "others" });
  check("si possono chiudere tutti gli altri dispositivi", o.ok && !(await hello(good?.token ?? "")) && (await l2.until((m) => m.t === "auth_err")) && (await hello(r.data?.token ?? "")), o);
  // una connessione che non è entrata non chiede niente
  check("senza essere entrati non si cambia niente", (await l1.do("access", { cmd: "key", old: NEW, pass: KEY })).error === "non autenticato");
  let shut = "";
  for (let i = 0; i < 40 && !shut; i += 1) { const x = await pc.do("access", { cmd: "key", old: `prova-${i}`, pass: KEY }); if (/troppi tentativi/.test(x.error)) shut = x.error; }
  check("chi trova una finestra aperta non può provare chiavi all'infinito", shut);
  for (const l of [phone, l1, l2, pc]) l.ws.close();
}

// ---- sul disco
{
  const file = process.env.AETHER_DB!, [l, r] = await login(h, NEW), alive = r?.token ?? reg.token;
  const raw = [file, `${file}-wal`].filter(existsSync).map((f) => readFileSync(f, "latin1")).join("");
  check("nel database non c'è nessun codice che apra una sessione", alive && !raw.includes(alive) && !raw.includes(reg.token));
  l.ws.close();
}

// ---------------------------------------------------------------- in memoria
const { Game } = await import("../server/game.ts");
const { Store } = await import("../server/db.ts");
const { installWorld, saveWorld } = await import("../server/world.ts");
const { installAdmin } = await import("../server/admin.ts");
const dir = mkdtempSync(join(tmpdir(), "aether-account-"));
const open = (file: string) => {
  const store = new Store(join(dir, file)), game: any = new Game(store, { toast() {} } as never), world: any = installWorld(game, () => {});
  installAdmin(game, { dbPath: join(dir, file), startedAt: 0, save() {}, adminHandles: new Set(), faults: { report: () => ({}) }, sessions: () => [], kick: () => 0, kickIp: () => 0, kickAll: () => 0 } as never);
  return { store, game, world };
};

// ---- i codici salvati dalle versioni di prima
{
  const db = new DatabaseSync(join(dir, "vecchio.db"));
  db.exec("create table tokens (token text primary key, agent_id text not null, created integer not null, used integer)");
  const old = "codice-in-chiaro-della-0624-abcdef";
  db.prepare("insert into tokens values (?, 'ag_1', ?, ?)").run(old, Date.now(), Date.now());
  db.close();
  const s = new Store(join(dir, "vecchio.db")), again = s.agentForToken(old);
  const raw = readFileSync(join(dir, "vecchio.db"), "latin1") + (existsSync(join(dir, "vecchio.db-wal")) ? readFileSync(join(dir, "vecchio.db-wal"), "latin1") : "");
  check("chi era dentro prima dell'aggiornamento resta dentro", again === "ag_1");
  check("e il suo codice non si legge più nel file", !raw.includes(old));
  const kept = (s.db.prepare("select token from tokens").get() as { token: string }).token;
  check("quello che è salvato non serve per entrare", s.agentForToken(kept) === null);
  s.db.close();
  check("riaprire il database non cambia i codici", new Store(join(dir, "vecchio.db")).agentForToken(old) === "ag_1");
}

// ---- chi viene eliminato
{
  let { game, world } = open("mondo.db");
  const mk = (handle: string) => { const a = game.createAgent(handle, "red", undefined, true); (a.credits = 50_000), (a.xp = 9000); return a; };
  const act = (a: any, name: string, p: Record<string, unknown> = {}) => game.act(a.id, name, p);
  const boss = game.createStaff("Regia", "ag_regia"), remove = (a: any) => game.adminAct(boss, "remove", { id: a.id, confirm: a.handle });
  const [lead, two, three, out, foe] = ["Guida", "Seconda", "Terza", "Ospite", "Rivale"].map(mk);
  const crew = () => game.meta.crews.FARO, view = (a: any) => game.stateFor(a.id, false).crews.find((c: any) => c.tag === "FARO");
  act(lead, "crewCreate", { tag: "FARO", name: "Luce fissa" });
  for (const x of [two, three]) act(lead, "crewInvite", { handle: x.handle }), act(x, "crewJoin", { tag: "FARO" });
  act(lead, "crewInvite", { handle: out.handle }), act(two, "crewDonate", { amount: 3000 });
  act(lead, "duelOffer", { handle: foe.handle, stake: 1000 });
  out.storage.push({ key: "st_x", name: "appunti.txt", size: 1, at: Date.now() });
  act(out, "tradeOffer", { handle: lead.handle, key: "st_x", price: 100 });
  check("la prova parte da una crew con cassa, una sfida e uno scambio", crew().members.length === 3 && crew().bank === 3000 && game.meta.duels.length === 1 && game.stateFor(out.id, false).trades.length === 1);
  check("l'account di chi guida si elimina", remove(lead).ok);
  check("la crew passa a chi c'è da più tempo", crew()?.leader === two.id && crew().members.length === 2, crew());
  check("che lo viene a sapere per posta", two.mail.some((m: any) => /FARO/.test(m.from + m.subject + m.body) && /guidi/i.test(m.subject + m.body)));
  check("e può usare la cassa", act(two, "crewGrant", { handle: three.handle, amount: 500 }).ok && crew().bank === 2500);
  check("espellere e invitare", act(two, "crewKick", { handle: three.handle }).ok && act(two, "crewInvite", { handle: three.handle }).ok && act(three, "crewJoin", { tag: "FARO" }).ok);
  check("nessun posto occupato da chi non c'è più", view(two).members.length === crew().members.length && view(two).leader === two.handle);
  check("la sfida aperta si chiude", !game.meta.duels.length && act(foe, "duelOffer", { handle: three.handle, stake: 100 }).ok);
  act(foe, "duelDecline");
  check("e lo scambio pure", !game.stateFor(out.id, false).trades.length && act(out, "tradeOffer", { handle: two.handle, key: "st_x", price: 100 }).ok);
  // ---- chi guida c'è ancora, ma non torna
  {
    const { CREW_IDLE_DAYS } = await import("../server/social.ts");
    const day = 86400_000, seen = (d: number) => ((two.lastSeen = Date.now() - d * day), (two.createdAt = Date.now() - 400 * day));
    seen(CREW_IDLE_DAYS - 1);
    check("se chi guida manca da poco la guida non si prende", !act(three, "crewClaim").ok && view(three).adrift === false && crew().leader === two.id);
    seen(CREW_IDLE_DAYS + 1);
    check("se manca da un mese, un membro lo vede e può prenderla", view(three).adrift === true && view(foe)?.adrift !== true);
    check("chi non è nella crew no", !act(foe, "crewClaim").ok && crew().leader === two.id);
    game.online.add(two.id);
    check("finché è collegato la guida resta sua", !act(three, "crewClaim").ok);
    game.online.delete(two.id);
    const ok = act(three, "crewClaim");
    check("presa la guida, si usa la cassa, e chi mancava resta membro e lo sa", ok.ok && crew().leader === three.id && crew().members.includes(two.id) && act(three, "crewMotto", { text: "si riparte" }).ok && two.mail.some((q: any) => /altra guida/.test(q.subject)), ok);
    three.ban = { until: Date.now() + day, reason: "", at: Date.now(), by: "Regia" };
    three.lastSeen = Date.now();
    check("una sospensione che finisce non basta", !act(two, "crewClaim").ok);
    three.ban = { ...three.ban, until: 0 };
    check("una senza fine sì", act(two, "crewClaim").ok && crew().leader === two.id);
    three.ban = null;
  }
  remove(out);
  check("chi se ne va non resta fra gli inviti", !crew().invites.includes(out.id));
  // una sfida già cominciata: chi resta riprende la sua posta
  const c0 = three.credits;
  act(three, "duelOffer", { handle: foe.handle, stake: 1000 });
  const live = act(foe, "duelAccept"), c1 = three.credits;
  remove(foe);
  check("in una sfida cominciata chi resta riprende la posta", live.ok && c1 === c0 - 1000 && three.credits === c0, { live, c0, c1, now: three.credits });
  // le notifiche del telefono di chi non c'è più
  act(three, "push", { cmd: "on", endpoint: "https://fcm.googleapis.com/fcm/send/x", p256dh: "B".repeat(87), auth: "A".repeat(22), tz: 0 });
  remove(three);
  saveWorld(game, world.keep);
  check("non restano gli indirizzi delle sue notifiche", !JSON.stringify(game.store.get("away", "state") ?? {}).includes(three.id));
  remove(two);
  check("senza più nessuno la crew si scioglie", !crew() && act(mk("Nuova"), "crewCreate", { tag: "FARO", name: "Un'altra luce" }).ok);

  // i mondi salvati prima: crew già rimaste con chi non c'è più
  const [a, b] = ["Restata", "Anche"].map(mk), base = { name: "Vecchia", faction: "red", motto: "", invites: ["ag_sparito"], bank: 700, createdAt: 1 };
  game.meta.crews.MUTA = { ...base, tag: "MUTA", leader: "ag_sparito", members: ["ag_sparito", a.id, b.id] };
  game.meta.crews.VUOTA = { ...base, tag: "VUOTA", leader: "ag_sparito", members: ["ag_sparito"] };
  game.touch("meta", "world"), saveWorld(game, world.keep), game.store.db.close();
  ({ game, world } = open("mondo.db"));
  const m = game.meta.crews.MUTA;
  check("all'avvio una crew bloccata torna a chi c'è", m?.leader === a.id && m.members.length === 2 && !m.invites.length && m.bank === 700, m);
  check("e chi la guida adesso lo trova nella posta", game.agents.get(a.id).mail.some((q: any) => /guidi/.test(q.subject)));
  check("e chi la guida può usare la cassa", game.act(a.id, "crewGrant", { handle: b.handle, amount: 700 }).ok);
  check("una crew senza più nessuno libera la sigla", !game.meta.crews.VUOTA);
}
rmSync(dir, { recursive: true, force: true });
console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
