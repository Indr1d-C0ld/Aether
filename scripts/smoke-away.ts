// «Mentre non c'eri» e le notifiche: il riassunto al rientro, quando non compare, quando si allunga; la cifratura Web Push
// contro il vettore dell'RFC 8291; le consegne a un finto servizio push, che decifra e controlla la firma.
// Uso: scripts/test-all.sh (il server va avviato con AETHER_PUSH_TEST=http://127.0.0.1:<porta + 1000>)
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "node:crypto";
import { createServer } from "node:http";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { awayKind, type PushView } from "../shared/away.ts";
import { encrypt, pushHostOk } from "../server/webpush.ts";

const port = Number(process.argv[2] ?? "7077");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 6);
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
const un = (s: string) => Buffer.from(s, "base64url");

// ---- la cifratura, contro l'esempio dell'RFC 8291 (sezione 5)
const rfc = encrypt(
  { endpoint: "", p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
  "When I grow up, I want to be a watermelon",
  un("DGv6ra1nlYgDCS1FRnbzlw"),
  un("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"),
);
check("cifratura identica al vettore dell'RFC 8291", rfc.toString("base64url") === "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
check(
  "si parla solo con i servizi push dei browser",
  pushHostOk("https://fcm.googleapis.com/fcm/send/x") && pushHostOk("https://jmt17.google.com/fcm/send/x") && pushHostOk("https://updates.push.services.mozilla.com/wpush/v2/x") && !["http://fcm.googleapis.com/x", "https://192.168.1.1/x", "https://fcm.googleapis.com.evil.it/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "file:///etc/passwd", "x"].some(pushHostOk),
);
check("le lettere si ordinano per importanza", awayKind("GATEWAY", "Intrusione nel tuo gateway") === "danger" && awayKind("MERCATO NERO", "Venduto: x") === "money" && awayKind("MERCATO NERO", "Invenduto: x") === "quiet" && awayKind("Vex", "Un favore") === "people" && awayKind("RETICOLO", "Impresa: x") === "quiet" && awayKind("BROKER", "Praxis ti cerca") === "danger");

// ---- finto servizio push e finto telefono
const ua = createECDH("prime256v1");
ua.generateKeys();
const secret = randomBytes(16);
const got: { path: string; body: { title: string; body: string; tag: string }; signed: boolean }[] = [];
let status = 201;
const fake = createServer((req, res) => {
  const parts: Buffer[] = [];
  req.on("data", (d: Buffer) => parts.push(d));
  req.on("end", () => {
    const b = Buffer.concat(parts);
    const salt = b.subarray(0, 16);
    const as = b.subarray(21, 21 + b[20]!);
    const hk = (ikm: Buffer, s: Buffer, info: Buffer, n: number) => Buffer.from(hkdfSync("sha256", ikm, s, info, n));
    const ikm = hk(ua.computeSecret(as), secret, Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), as]), 32);
    const c = b.subarray(21 + b[20]!);
    const d = createDecipheriv("aes-128-gcm", hk(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16), hk(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
    d.setAuthTag(c.subarray(-16));
    const text = Buffer.concat([d.update(c.subarray(0, -16)), d.final()]);
    const m = /^vapid t=([^.]+\.[^.]+)\.([^,]+), k=(.+)$/.exec(String(req.headers.authorization))!;
    const k = un(m[3]!);
    const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: k.subarray(1, 33).toString("base64url"), y: k.subarray(33).toString("base64url") } });
    const claims = JSON.parse(un(m[1]!.split(".")[1]!).toString()) as { aud: string; exp: number };
    const signed = verify("sha256", Buffer.from(m[1]!), { key, dsaEncoding: "ieee-p1363" }, un(m[2]!)) && claims.aud === `http://127.0.0.1:${port + 1000}` && claims.exp > Date.now() / 1000;
    got.push({ path: req.url!, body: JSON.parse(text.subarray(0, -1).toString()) as { title: string; body: string; tag: string }, signed });
    res.writeHead(status).end();
  });
});
await new Promise<void>((r) => fake.listen(port + 1000, "127.0.0.1", r));

async function enter(handle: string, mode: "register" | "login", faction = "red", lang = "it") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode, handle, pass: "segreto123", faction, lang })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "state") {
        state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
        r();
      }
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  return {
    state: () => state!,
    act: async (a: string, p: Record<string, unknown> = {}) => {
      const r = await new Promise<Res>((ok) => {
        pending.set(++seq, ok);
        ws.send(JSON.stringify({ t: "do", id: seq, a, p }));
      });
      await sleep(80);
      return r;
    },
    bye: () => new Promise<void>((r) => (ws.on("close", () => setTimeout(r, 150)), ws.close())),
  };
}
const A = `via_${tag}`;
const pal = await enter(`resto_${tag}`, "register");
await pal.act("devGrant", { xp: 9000, credits: 90000 });
let a = await enter(A, "register", "red", "en");
await a.act("devGrant", { xp: 9000, credits: 1000 });
check("chi è appena arrivato non ha riassunti", a.state().me.away === null);

// ---- notifiche: attivarle
const sub = { endpoint: `http://127.0.0.1:${port + 1000}/tel1`, p256dh: ua.getPublicKey().toString("base64url"), auth: secret.toString("base64url"), tz: new Date().getTimezoneOffset() };
check("un indirizzo qualsiasi non si registra", !(await a.act("push", { cmd: "on", ...sub, endpoint: "http://192.168.1.1/x" })).ok && !(await a.act("push", { cmd: "on", ...sub, p256dh: "abc" })).ok);
// un fuso in cui adesso è mezzogiorno: di notte il telefono tace
const noon = (new Date().getUTCHours() - 12) * 60;
const on = await a.act("push", { cmd: "on", ...sub, tz: noon });
check("un dispositivo si registra", on.ok && (on.data as PushView).devices === 1);
await a.act("push", { cmd: "test" });
await sleep(400);
check("la prova arriva, cifrata e firmata, nella lingua del giocatore", got.length === 1 && got[0]!.signed && /^It works/.test(got[0]!.body.body));
await pal.act("pay", { handle: A, amount: 100 });
await sleep(300);
check("chi è collegato non riceve notifiche", got.length === 1);

// ---- via, succedono cose, rientro
await a.act("away", { cmd: "dev", min: 0 });
await a.bye();
await pal.act("pay", { handle: A, amount: 500 });
await sleep(300);
check("i conti non sono fra le notifiche predefinite", got.length === 1);
await pal.act("duelOffer", { handle: A, stake: 100 });
await sleep(400);
check("una sfida sì, senza nomi sulla schermata di blocco", got.length === 2 && got[1]!.body.tag === "people" && !got[1]!.body.body.includes(tag));
await pal.act("duelOffer", { handle: A, stake: 100 });
await pal.act("crewCreate", { name: `Banda ${tag}`, tag: tag.slice(0, 3).toUpperCase() });
await pal.act("crewInvite", { handle: A });
await sleep(400);
check("e non a raffica: la seconda aspetta", got.length === 2);
a = await enter(A, "login", "red", "en");
let r = a.state().me.away;
check("al rientro c'è il riassunto, con conto, soldi e persone", Boolean(r) && r!.delta?.credits === 500 && r!.items.some((x) => x.kind === "money") && r!.items.some((x) => x.kind === "people" && x.from === "SFIDA"));
check("la lettera citata è nella posta", r!.items.every((x) => a.state().mail.some((m) => m.id === x.mail)));
const n0 = r!.items.length;
await a.bye();
await pal.act("pay", { handle: A, amount: 200 });
a = await enter(A, "login", "red", "en");
r = a.state().me.away;
check("se non lo si è letto si allunga, non si perde", r!.items.length === n0 + 1 && r!.delta?.credits === 700);
await a.act("away", { cmd: "seen" });
check("letto, sparisce", a.state().me.away === null);
await a.act("away", { cmd: "dev", min: 3600_000 });
await a.bye();
await pal.act("pay", { handle: A, amount: 200 });
a = await enter(A, "login", "red", "en");
check("un'assenza breve non merita un riassunto", a.state().me.away === null);

// ---- notte, permesso tolto, un telefono per handle
await a.act("push", { cmd: "prefs", money: true });
// un fuso in cui adesso sono le 3, fra -12 e +11 ore: oltre le 14 il server lo scarta, e di sera il test falliva
const night = (((new Date().getUTCHours() - 3 + 12) % 24) - 12) * 60;
await a.act("push", { cmd: "on", ...sub, tz: night });
await a.bye();
await pal.act("pay", { handle: A, amount: 100 });
await sleep(300);
check("di notte il telefono tace", got.length === 2);
a = await enter(A, "login");
await a.act("push", { cmd: "on", ...sub, tz: noon });
await a.bye();
status = 410;
await pal.act("pay", { handle: A, amount: 100 });
await sleep(400);
a = await enter(A, "login");
check("permesso tolto dal telefono: il dispositivo si dimentica", got.length === 3 && ((await a.act("push", { cmd: "view" })).data as PushView).devices === 0);
await a.act("push", { cmd: "on", ...sub });
await pal.act("push", { cmd: "on", ...sub });
check("lo stesso telefono appartiene a un handle solo", ((await a.act("push", { cmd: "view" })).data as PushView).devices === 0);

console.log(fails.length ? `\n${fails.length} FALLITI` : "\ntutto ok");
process.exit(fails.length ? 1 : 0);
