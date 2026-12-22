// Web Push senza dipendenze: cifratura del messaggio (RFC 8291, aes128gcm) e firma del server (VAPID, RFC 8292).
import { createCipheriv, createECDH, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from "node:crypto";

export type PushSub = { endpoint: string; p256dh: string; auth: string };
export type Vapid = { pub: string; jwk: { kty: string; crv: string; x: string; y: string; d: string } };

const b64 = (b: Uint8Array | string) => Buffer.from(b as Uint8Array).toString("base64url");
const un = (s: string) => Buffer.from(s, "base64url");

/**
 * I servizi push dei browser. L'indirizzo lo manda il client: senza questo elenco chiunque potrebbe far chiamare al
 * server un indirizzo qualsiasi, anche della rete di casa.
 */
const HOSTS = [/^fcm\.googleapis\.com$/, /^jmt17\.google\.com$/ /* lo usa Chrome in alcune versioni */, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /^[a-z0-9-]+\.push\.apple\.com$/];
export function pushHostOk(endpoint: string) {
  try {
    const u = new URL(endpoint);
    if (process.env.AETHER_DEV === "1" && process.env.AETHER_PUSH_TEST && u.origin === process.env.AETHER_PUSH_TEST) return true;
    return u.protocol === "https:" && !u.port && !u.username && !u.password && HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}
/** Una sottoscrizione ben fatta: chiave P-256 non compressa e segreto di 16 byte. */
export function pushSubOk(s: PushSub) {
  return s.endpoint.length < 1000 && pushHostOk(s.endpoint) && un(s.p256dh).length === 65 && un(s.p256dh)[0] === 4 && un(s.auth).length === 16;
}

export function newVapid(): Vapid {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" }) as Vapid["jwk"];
  return { jwk, pub: b64(Buffer.concat([Buffer.from([4]), un(jwk.x), un(jwk.y)])) };
}

/** Il corpo cifrato. `salt` e `priv` si passano solo nelle prove (il vettore dell'RFC). */
export function encrypt(sub: PushSub, text: string, salt: Buffer = randomBytes(16), priv?: Buffer) {
  const ecdh = createECDH("prime256v1");
  if (priv) ecdh.setPrivateKey(priv);
  else ecdh.generateKeys();
  const pub = ecdh.getPublicKey();
  const ua = un(sub.p256dh);
  const hk = (ikm: Buffer, slt: Buffer, info: Buffer, n: number) => Buffer.from(hkdfSync("sha256", ikm, slt, info, n));
  const ikm = hk(ecdh.computeSecret(ua), un(sub.auth), Buffer.concat([Buffer.from("WebPush: info\0"), ua, pub]), 32);
  const key = hk(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hk(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12);
  const c = createCipheriv("aes-128-gcm", key, nonce);
  const body = Buffer.concat([c.update(Buffer.from(text)), c.update(Buffer.from([2])), c.final(), c.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head);
  head.writeUInt32BE(4096, 16);
  head[20] = pub.length;
  return Buffer.concat([head, pub, body]);
}

export function vapidHeader(v: Vapid, endpoint: string, subject: string) {
  const part = (o: object) => b64(JSON.stringify(o));
  const data = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`;
  const sig = sign("sha256", Buffer.from(data), { key: createPrivateKey({ key: v.jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" });
  return `vapid t=${data}.${b64(sig)}, k=${v.pub}`;
}

/** Manda; torna «gone» se il telefono ha tolto il permesso (la sottoscrizione va buttata). */
export async function sendPush(v: Vapid, sub: PushSub, payload: object, urgent: boolean): Promise<"ok" | "gone" | "fail"> {
  if (!pushHostOk(sub.endpoint)) return "gone";
  try {
    const r = await fetch(sub.endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
      headers: { "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "43200", urgency: urgent ? "high" : "normal", authorization: vapidHeader(v, sub.endpoint, "https://github.com/Indr1d-C0ld/Aether") },
      body: new Uint8Array(encrypt(sub, JSON.stringify(payload))),
    });
    await r.body?.cancel();
    if (!r.ok) console.warn(`AETHER · notifica rifiutata da ${new URL(sub.endpoint).hostname}: HTTP ${r.status}`);
    return r.status === 404 || r.status === 410 ? "gone" : r.ok ? "ok" : "fail";
  } catch (err) {
    console.warn(`AETHER · notifica non partita verso ${new URL(sub.endpoint).hostname}: ${String(err)}`);
    return "fail";
  }
}
