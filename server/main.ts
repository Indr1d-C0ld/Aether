// Server AETHER: HTTP statico (build del client) + WebSocket autoritativo.
import { createServer, type IncomingMessage } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, type WebSocket } from "ws";
import { hashPass, Store } from "./db.ts";
import { Game, type AgentDoc } from "./game.ts";
import { installAdmin } from "./admin.ts";
import { installWorld, saveWorld } from "./world.ts";
import { installFaults, VERSION } from "./faults.ts";
import { netOf, Bucket, CONNS_PER_AGENT, CONNS_PER_IP, cpuMs, DEAD_BYTES, Lanes, PUSH_BEAT_MS, PUSHES, SLOW_BYTES, Work } from "./limits.ts";
import { isResidentHandle } from "./crowd-gen.ts";
import type { AdminSession } from "../shared/admin.ts";
import type { ClientMsg, Faction, NodeView, ServerMsg } from "../shared/types.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const PORT = Number(process.env.AETHER_PORT ?? 7077);
// Dietro un proxy (Apache su Balthasar) il server ascolta solo in locale: AETHER_HOST=127.0.0.1
const HOST = process.env.AETHER_HOST ?? "0.0.0.0";
// Ogni quanti secondi il mondo va su disco. In sviluppo 2 s; su una SSD da risparmiare qualche minuto
// (si salva comunque alla registrazione di un handle e all'arresto del servizio).
const FLUSH_TICKS = Math.max(1, Math.round(Number(process.env.AETHER_FLUSH_S ?? 2) * 4));
const DB_PATH = process.env.AETHER_DB ?? join(ROOT, "data", "aether.db");

const store = new Store(DB_PATH);
// Gli handle dell'amministrazione: non si registrano dal gioco, si creano con scripts/admin-account.ts.
const ADMIN_HANDLES = new Set(
  (process.env.AETHER_ADMINS ?? "admin")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);
const STARTED_AT = Date.now();
const sockets = new Map<string, Set<WebSocket>>();

function send(ws: WebSocket, msg: ServerMsg) {
  if (ws.readyState !== ws.OPEN) return;
  // chiede e non legge: le risposte si ammucchierebbero in memoria senza fine
  if (ws.bufferedAmount > DEAD_BYTES) return ws.terminate();
  ws.send(JSON.stringify(msg));
}

const game = new Game(store, {
  toast(agentId, text, tone, badge) {
    for (const ws of sockets.get(agentId) ?? []) send(ws, badge ? { t: "toast", text, tone, badge } : { t: "toast", text, tone });
  },
});

// Il registro dei difetti si apre per primo: raccoglie anche quelli dell'avvio.
const faults = installFaults(game);
game.onFault = faults.server;
game.onActFault = faults.server;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
};

const http = createServer(async (req, res) => {
  // un indirizzo malformato («/%ff», «//») non deve far cadere il server
  let url: URL;
  let pathname: string;
  try {
    url = new URL(req.url ?? "/", "http://x");
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    // per la landing e il bot di Balthasar: numeri, mai nomi
    const humans = [...game.agents.values()].filter((a) => !a.npc && !a.staff);
    res.end(
      JSON.stringify({
        ok: true,
        online: game.online.size,
        players: humans.length,
        red: humans.filter((a) => a.faction === "red").length,
        blue: humans.filter((a) => a.faction === "blue").length,
        live: [...game.ops.keys()].filter((id) => !game.agents.get(id)?.npc).length,
        war: game.meta.war,
        minority: game.minorityNow(),
        uptime: Math.round(process.uptime()),
        version: VERSION,
        faults: faults.report().day,
      }),
    );
    return;
  }
  // il dettaglio dei difetti è solo per chi sta sul server (il bot di Balthasar): chi passa dal proxy non lo trova
  if (url.pathname === "/faults" && isLocal(req) && !req.headers["x-forwarded-for"]) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(faults.report()));
    return;
  }
  const path = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  let file = join(DIST, path);
  if (file.includes("\0") || (file !== DIST && !file.startsWith(DIST + sep))) {
    res.writeHead(403).end();
    return;
  }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, "index.html");
  } catch {
    // una pagina del gioco è sempre la stessa; un file che non c'è (una versione vecchia aperta da ieri) è un 404
    if (extname(path)) return void res.writeHead(404, { "content-type": "text/plain", "cache-control": "no-store" }).end("Non c'è.");
    file = join(DIST, "index.html");
  }
  try {
    const body = await readFile(file);
    const ext = extname(file);
    res.writeHead(200, {
      "content-type": MIME[ext] ?? "application/octet-stream",
      "cache-control": file.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Client non compilato: esegui npm run build, o usa npm run dev.");
  }
});

// Un messaggio del client è un comando di poche centinaia di byte: niente di più grande passa.
// Lo stato si comprime (è JSON ripetitivo: circa un quinto); i messaggi piccoli no.
const wss = new WebSocketServer({ server: http, path: "/ws", maxPayload: 16 * 1024, perMessageDeflate: { threshold: 1024, zlibDeflateOptions: { level: 3 }, serverNoContextTakeover: true, clientNoContextTakeover: true } });
const HANDLE_RE = /^[A-Za-z0-9_\-]{3,16}$/;

// ------------------------------------------------------------ difese per un server su internet
// L'indirizzo vero: se la connessione arriva dal proxy locale, l'ultima voce di X-Forwarded-For
// (quella scritta da Apache, che un client non può falsificare); altrimenti il socket.
const isLocal = (req: IncomingMessage) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");
function clientIp(req: IncomingMessage) {
  const sock = req.socket.remoteAddress ?? "?";
  const local = isLocal(req);
  const fwd = String(req.headers["x-forwarded-for"] ?? "").split(",").map((s) => s.trim()).filter(Boolean).at(-1);
  return local && fwd ? fwd : sock;
}

/** Finestre scorrevoli per indirizzo: login sbagliati, registrazioni. Solo in memoria. */
class Limiter {
  hits = new Map<string, number[]>();
  maxFn: () => number;
  windowMs: number;
  constructor(max: () => number, windowMs: number) {
    this.maxFn = max;
    this.windowMs = windowMs;
  }
  get max() {
    return this.maxFn();
  }
  recent(key: string) {
    const t = Date.now();
    const list = (this.hits.get(key) ?? []).filter((x) => t - x < this.windowMs);
    if (list.length) this.hits.set(key, list);
    else this.hits.delete(key);
    return list;
  }
  blocked(key: string) {
    return this.recent(key).length >= this.max;
  }
  add(key: string) {
    this.hits.set(key, [...this.recent(key), Date.now()]);
  }
  /** Toglie l'ultimo: il tentativo era buono. */
  forgive(key: string) {
    const list = this.recent(key).slice(0, -1);
    if (list.length) this.hits.set(key, list);
    else this.hits.delete(key);
  }
  wait(key: string) {
    const list = this.recent(key);
    return list.length ? Math.ceil((list[0]! + this.windowMs - Date.now()) / 60_000) : 0;
  }
}
// In sviluppo e nei test (AETHER_DEV=1) i limiti sono larghissimi: i test registrano decine di handle da 127.0.0.1.
const DEV = process.env.AETHER_DEV === "1";
// quanto può chiedere una persona sola (server/limits.ts); AETHER_LIMITS=1 li accende anche in sviluppo, per provarli
const LIMITS = !DEV || process.env.AETHER_LIMITS === "1";
// i limiti si regolano dal pannello dell'amministratore
const badLogins = new Limiter(() => (DEV ? 1e6 : game.num("loginFails")), 15 * 60_000);
// la chiave di adesso, chiesta per cambiarla: chi trova una finestra aperta non può provarle tutte
const keyTries = new Limiter(() => game.num("loginFails"), 15 * 60_000);
const oopsAll = new Limiter(() => 30, 60 * 60_000);
const signups = new Limiter(() => (DEV ? 1e6 : game.num("signupsPerHour")), 60 * 60_000);

// ------------------------------------------------------------ connessioni aperte (per il pannello)
type Conn = {
  ws: WebSocket;
  ip: string;
  net: string; // la rete da cui arriva: è quella che si conta (server/limits.ts)
  since: number;
  msgs: number;
  agentId: string | null;
  token: string | null; // la sessione con cui è entrata
  leave: () => void; // lascia il posto subito, senza aspettare che la linea si chiuda
  alive: boolean; // ha risposto all'ultimo ping
  delta: boolean; // vuole solo le differenze
  sent: Map<string, string> | null; // l'ultimo stato mandato, voce per voce (null: ancora niente)
  sentNodes: Map<string, string>;
};
const conns = new Set<Conn>();

const pushes = new Bucket(PUSHES);
const work = new Work();
const lanes = new Lanes();
// l'amministrazione non ha limiti: una copia del database costa più di tutto quello che può chiedere chi gioca
const staff = (id: string | null) => Boolean(id && game.agents.get(id)?.staff);
const tired = (id: string | null, ip: string) => LIMITS && !staff(id) && work.tired(id, ip);
const billed = (id: string, ip: string, job: () => void) => (staff(id) ? job() : work.bill(id, ip, job));
// Un telefono che perde il segnale non chiude la connessione: senza un ping resterebbe «in linea» per sempre.
setInterval(() => {
  for (const c of conns) {
    if (!c.alive) {
      c.ws.terminate();
      continue;
    }
    c.alive = false;
    c.ws.ping();
  }
}, 30_000).unref();

function ipBanned(ip: string) {
  const t = Date.now();
  return (game.meta.ipBans ?? []).some((b) => netOf(b.ip) === netOf(ip) && (!b.until || b.until > t));
}

function closeConn(c: Conn, reason: string) {
  c.leave();
  send(c.ws, { t: "toast", text: reason, tone: "bad" });
  send(c.ws, { t: "auth_err", error: reason });
  setTimeout(() => c.ws.close(4001, "chiuso"), 150);
}

/** Primo accesso, ultimo accesso, indirizzi, giorni di gioco: per il pannello e per i traguardi. */
function onLogin(a: AgentDoc, ip: string) {
  const day = new Date().toISOString().slice(0, 10);
  a.lastSeen = Date.now();
  a.lastIp = ip;
  a.ips = [ip, ...(a.ips ?? []).filter((x) => x !== ip)].slice(0, 8);
  a.logins = (a.logins ?? 0) + 1;
  game.bump(a, "login");
  if (a.lastDay !== day) {
    a.lastDay = day;
    game.bump(a, "days");
  }
  game.touch("agent", a.id);
}

/** Chi non può entrare, e perché (null = entra). */
function gate(a: AgentDoc): string | null {
  if (game.banned(a)) return `account sospeso${a.ban?.reason ? `: ${a.ban.reason}` : ""}${a.ban?.until ? ` (fino al ${new Date(a.ban.until).toLocaleString("it-IT")})` : ""}`;
  if (a.awaiting) return "iscrizione in attesa di approvazione dell'amministratore";
  if (game.on("maintenance") && !a.staff) return String(game.cfg("maintenanceMsg"));
  return null;
}

const world = installWorld(game, (agentId, ev) => {
  for (const ws of sockets.get(agentId) ?? []) send(ws, { t: "irc", ev });
});
const { irc, bbs, away, heist, travel } = world;

const bbsAdminAct = bbs.adminAct;
installAdmin(game, {
  dbPath: DB_PATH,
  startedAt: STARTED_AT,
  save: saveAll,
  adminHandles: ADMIN_HANDLES,
  faults,
  sessions(): AdminSession[] {
    return [...conns].map((c) => {
      const a = c.agentId ? game.agents.get(c.agentId) : null;
      const op = c.agentId ? game.ops.get(c.agentId) : null;
      return { agentId: c.agentId, handle: a?.handle ?? null, ip: c.ip, since: c.since, msgs: c.msgs, op: op ? (game.nodes.get(op.chain.at(-1)!)?.org ?? null) : null };
    });
  },
  kick(agentId, reason) {
    let n = 0;
    for (const c of conns) if (c.agentId === agentId) (closeConn(c, reason), (n += 1));
    return n;
  },
  kickIp(ip, reason) {
    let n = 0;
    for (const c of conns) if (c.net === netOf(ip)) (closeConn(c, reason), (n += 1));
    return n;
  },
  kickAll(reason) {
    let n = 0;
    for (const c of conns) {
      if (c.agentId && game.agents.get(c.agentId)?.staff) continue;
      closeConn(c, reason);
      n += 1;
    }
    return n;
  },
});
// la moderazione dei BBS dei giocatori passa dal pannello dell'amministratore
{
  const base = game.adminAct!;
  game.adminAct = (admin, a, p) => {
    if (!a.startsWith("bbs")) return base(admin, a, p);
    const r = bbsAdminAct(a, p);
    if (r.ok && a !== "bbsList") game.meta.audit = [{ at: Date.now(), by: admin.handle, action: a, detail: r.note ?? "" }, ...(game.meta.audit ?? [])].slice(0, 500);
    return r;
  };
}
setInterval(() => {
  for (const l of [badLogins, signups, keyTries]) for (const k of [...l.hits.keys()]) l.recent(k);
  pushes.sweep();
  work.sweep();
}, 10 * 60_000).unref();

wss.on("connection", (ws, req) => {
  let agentId: string | null = null;
  const ip = clientIp(req), net = netOf(ip);
  const conn: Conn = { ws, ip, net, since: Date.now(), msgs: 0, agentId: null, token: null, leave: () => undefined, alive: true, delta: false, sent: null, sentNodes: new Map() };
  ws.on("pong", () => (conn.alive = true));
  ws.on("error", () => ws.terminate());
  if (ipBanned(ip)) {
    send(ws, { t: "auth_err", error: "indirizzo bloccato dall'amministrazione" });
    ws.close(4003, "bloccato");
    return;
  }
  if (LIMITS && ([...conns].filter((c) => c.net === net).length >= CONNS_PER_IP || tired(null, net))) {
    ws.close(1013, "troppe connessioni");
    return;
  }
  conns.add(conn);
  // raffiche: oltre 30 messaggi al secondo da una connessione, si chiude
  let burst = 0;
  let burstAt = Date.now();

  /** Lascia il posto: se era l'ultima finestra di quell'handle, esce dal Reticolo. */
  const unbind = () => {
    if (!agentId) return;
    const me = game.agents.get(agentId);
    if (me) me.lastSeen = Date.now();
    const set = sockets.get(agentId);
    set?.delete(ws);
    if (!set?.size) {
      sockets.delete(agentId);
      nodesSentAt.delete(agentId);
      owed.delete(agentId);
      game.online.delete(agentId);
      if (me) irc.disconnected(me), bbs.hangup(me), away.leave(me);
    }
    agentId = null;
    conn.agentId = null;
    conn.token = null;
  };
  conn.leave = unbind;

  const bind = (id: string, lang?: unknown, delta?: unknown) => {
    // chi rientra con un altro handle dalla stessa connessione lascia quello di prima
    if (agentId && agentId !== id) unbind();
    agentId = id;
    conn.agentId = id;
    conn.delta = delta === true;
    conn.sent = null;
    conn.sentNodes.clear();
    // la lingua del giocatore: la sceglie nel client, il server la ricorda per i suoi messaggi
    const a = game.agents.get(id)!;
    const l = lang === "en" ? "en" : lang === "it" ? "it" : undefined;
    if (l && a.lang !== l) {
      a.lang = l;
      game.touch("agent", id);
    }
    // la prima finestra che si apre: è un rientro
    if (!game.online.has(id)) away.back(a, a.lastSeen ?? 0);
    onLogin(a, ip);
    // la rete IRC parte quando il client la chiede (ircSync), per non mandare arretrati a chi non la apre
    if (!sockets.has(id)) sockets.set(id, new Set());
    sockets.get(id)!.add(ws);
    game.online.add(id);
    game.dirty.add(id);
  };

  /** Chi non può entrare da qui, e perché: le regole del server, o troppe finestre con lo stesso handle. */
  const refused = (id: string) => gate(game.agents.get(id)!) ?? (LIMITS && connsOf(id).filter((c) => c !== conn).length >= CONNS_PER_AGENT ? "troppe finestre aperte con questo handle: chiudine una e riprova" : null);
  /** Entra, e riceve lo stato intero. */
  const enter = (id: string, token: string, m: { lang?: unknown; delta?: unknown }) =>
    billed(id, net, () => {
      bind(id, m.lang, m.delta);
      conn.token = token;
      send(ws, { t: "auth_ok", token });
      pushAfter(id, net);
    });

  let oops = 0; // pagine rotte raccontate da questa connessione
  /** La chiave e i dispositivi: li cambia solo chi conosce la chiave di adesso (la verifica è lenta, e non blocca il mondo). */
  const access = async (id: string, p: Record<string, unknown>): Promise<{ ok: boolean; error?: string; note?: string; data?: unknown }> => {
    const me = game.agents.get(id);
    if (!me) return { ok: false, error: "non autenticato" };
    const others = (all: boolean) => conns.forEach((c) => c !== conn && c.agentId === id && (all || c.token !== conn.token) && closeConn(c, "Accesso chiuso da un altro dispositivo: rientra con handle e chiave."));
    if (p.cmd === "view") return { ok: true, data: { devices: store.tokenCount(id) } };
    if (p.cmd === "others") {
      store.revokeTokens(id, conn.token ?? undefined);
      others(false); // le schede dello stesso browser hanno la stessa sessione, e restano
      return { ok: true, note: "adesso si entra solo da qui", data: { devices: store.tokenCount(id) } };
    }
    if (p.cmd !== "key") return { ok: false, error: "comando sconosciuto" };
    const least = me.staff ? 8 : 6;
    const old = typeof p.old === "string" ? p.old.slice(0, 200) : "", pass = typeof p.pass === "string" ? p.pass.slice(0, 200) : "";
    if (pass.length < least) return { ok: false, error: `chiave: almeno ${least} caratteri` };
    if (pass === old) return { ok: false, error: "la chiave nuova è uguale a quella di adesso" };
    if (authing) return { ok: false, error: "un momento: sto ancora controllando" };
    if (keyTries.blocked(id)) return { ok: false, error: `troppi tentativi sbagliati: riprova fra ${keyTries.wait(id)} min` };
    keyTries.add(id);
    work.auth(net);
    authing = true;
    try {
      if ((await store.verify(me.handle, old)) !== id) return { ok: false, error: "la chiave di adesso non è quella" };
      keyTries.forgive(id);
      const hashed = await hashPass(pass);
      // intanto la finestra può essersi chiusa: senza nessuno che riceva la risposta non si cambia niente
      if (ws.readyState !== ws.OPEN || agentId !== id) return { ok: false, error: "non autenticato" };
      if (!store.setPasswordHashed(id, hashed)) return { ok: false, error: "nessun account collegato" };
    } finally {
      authing = false;
    }
    others(true);
    conn.token = store.issueToken(id);
    return { ok: true, note: "chiave cambiata: gli altri dispositivi devono rientrare", data: { token: conn.token, devices: 1 } };
  };

  let authing = false; // un accesso alla volta: la verifica della chiave non blocca il server
  ws.on("message", (raw) => {
    const now = Date.now();
    if (now - burstAt > 1000) {
      burst = 0;
      burstAt = now;
    }
    if (++burst > 30) return ws.close(1008, "troppi messaggi");
    conn.msgs += 1;
    // qualunque cosa arrivi dalla rete, al peggio si perde quel messaggio
    lanes.add(net, () => void onMessage(raw).catch((err: unknown) => console.error("AETHER · messaggio scartato:", err)));
  });
  const onMessage = async (raw: unknown) => {
    // mentre era in fila la connessione può essersi chiusa
    if (ws.readyState !== ws.OPEN) return;
    let msg: ClientMsg;
    try {
      msg = JSON.parse(String(raw)) as ClientMsg;
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.t !== "string") return;
    if (msg.t === "hello") {
      if (typeof msg.token !== "string") return send(ws, { t: "auth_err", error: "sessione scaduta" });
      if (tired(null, net)) return ws.close(1013, "troppe richieste");
      const id = store.agentForToken(msg.token);
      if (!id || !game.agents.has(id)) return send(ws, { t: "auth_err", error: "sessione scaduta" });
      const why = refused(id);
      if (why) return send(ws, { t: "auth_err", error: why });
      return enter(id, msg.token, msg);
    }
    if (msg.t === "bye") {
      if (tired(null, net)) return ws.close(1013, "troppe richieste");
      if (typeof msg.token === "string" && msg.token) {
        const token = msg.token;
        store.revokeToken(token);
        for (const c of conns) {
          if (c.token !== token) continue;
          c.leave();
          // le altre schede dello stesso browser tornano all'ingresso
          if (c !== conn) send(c.ws, { t: "auth_err", error: "sessione scaduta" });
        }
      }
      return send(ws, { t: "bye" });
    }
    if (msg.t === "auth") {
      if (authing) return;
      if (tired(null, net)) return ws.close(1013, "troppe richieste");
      const handle = typeof msg.handle === "string" ? msg.handle.trim() : "";
      const pass = typeof msg.pass === "string" ? msg.pass.slice(0, 200) : "";
      if (msg.mode === "register") {
        const reg = String(game.cfg("registrations"));
        if (reg === "closed") return send(ws, { t: "auth_err", error: "iscrizioni chiuse: riprova più avanti" });
        if (game.on("maintenance")) return send(ws, { t: "auth_err", error: String(game.cfg("maintenanceMsg")) });
        if (ADMIN_HANDLES.has(handle.toLowerCase())) return send(ws, { t: "auth_err", error: "handle riservato" });
        if (signups.blocked(net)) return send(ws, { t: "auth_err", error: `troppi handle nuovi da questo indirizzo: riprova fra ${signups.wait(net)} min` });
        if (!HANDLE_RE.test(handle)) return send(ws, { t: "auth_err", error: "handle: 3-16 caratteri, lettere, numeri, - e _" });
        if (pass.length < 6) return send(ws, { t: "auth_err", error: "chiave: almeno 6 caratteri" });
        const faction: Faction = msg.faction === "blue" ? "blue" : "red";
        const taken = () => isResidentHandle(handle) || store.handleTaken(handle) || [...game.agents.values()].some((a) => a.handle.toLowerCase() === handle.toLowerCase());
        if (taken()) return send(ws, { t: "auth_err", error: "handle già in uso" });
        signups.add(net);
        work.auth(net);
        authing = true;
        const hashed = await hashPass(pass).finally(() => (authing = false));
        // nel frattempo qualcun altro può aver preso lo stesso handle, o la connessione essersi chiusa
        if (taken()) return send(ws, { t: "auth_err", error: "handle già in uso" });
        if (ws.readyState !== ws.OPEN) return;
        const awaiting = reg === "approval";
        const agent = game.createAgent(handle, faction, undefined, awaiting);
        store.createAccountHashed(handle, hashed, agent.id);
        if (awaiting) {
          agent.awaiting = true;
          agent.lastIp = ip;
          agent.ips = [ip];
          game.touch("agent", agent.id);
          game.gstat("signup");
          for (const id of game.online) if (game.agents.get(id)?.staff) game.out.toast(id, `Iscrizione da approvare: ${handle}`, "info");
          saveSoon();
          return send(ws, { t: "auth_err", error: "iscrizione ricevuta: l'amministratore deve approvarla prima che tu possa entrare" });
        }
        saveSoon();
        return enter(agent.id, store.issueToken(agent.id), msg);
      }
      if (badLogins.blocked(net)) return send(ws, { t: "auth_err", error: `troppi tentativi sbagliati: riprova fra ${badLogins.wait(net)} min` });
      // il tentativo si conta prima della verifica: tanti insieme non aggirano il limite
      badLogins.add(net);
      work.auth(net);
      authing = true;
      const id = await store.verify(handle, pass).finally(() => (authing = false));
      if (ws.readyState !== ws.OPEN) return;
      // il primo accesso dell'amministratore crea il suo agente
      if (id && !game.agents.has(id) && ADMIN_HANDLES.has(handle.toLowerCase())) game.createStaff(store.accountByHandle(handle)!.handle, id);
      if (id && game.agents.has(id) && ADMIN_HANDLES.has(handle.toLowerCase()) && !game.agents.get(id)!.staff) {
        game.agents.get(id)!.staff = true;
        game.touch("agent", id);
      }
      if (!id || !game.agents.has(id)) {
        console.warn(`AETHER · accesso rifiutato per «${handle.slice(0, 16)}» da ${ip}`);
        return send(ws, { t: "auth_err", error: "handle o chiave errati" });
      }
      badLogins.forgive(net);
      const why = refused(id);
      if (why) return send(ws, { t: "auth_err", error: why });
      return enter(id, store.issueToken(id), msg);
    }
    if (msg.t === "do") {
      if (!agentId) return send(ws, { t: "res", id: msg.id, ok: false, error: "non autenticato" });
      if (typeof msg.a !== "string") return;
      // una pagina che si è rotta sullo schermo di chi gioca: pochi all'ora, e da ogni connessione al massimo cinque
      if (msg.a === "oops") {
        if (oops++ < 5 && !oopsAll.blocked("*")) oopsAll.add("*"), faults.client(msg.p?.view, msg.p?.text);
        return send(ws, { t: "res", id: msg.id, ok: true });
      }
      if (tired(agentId, net)) return send(ws, { t: "res", id: msg.id, ok: false, error: "troppe richieste tutte insieme: aspetta qualche secondo" });
      const id = agentId;
      const { a, p } = msg;
      if (a === "access") return send(ws, { t: "res", id: msg.id, ...(await access(id, p && typeof p === "object" ? p : {})) });
      billed(id, net, () => {
        const r = game.act(id, a, p ?? {});
        send(ws, { t: "res", id: msg.id, ...r });
        pushAfter(id, net);
      });
    }
  };

  ws.on("close", () => {
    conns.delete(conn);
    unbind();
  });
});

// L'elenco dei nodi è la parte pesante dello stato (centinaia di voci): parte intero dopo ogni azione
// del giocatore e poi al massimo ogni 3 secondi; negli altri aggiornamenti il client tiene quello che ha.
const nodesSentAt = new Map<string, number>();

const connsOf = (agentId: string) => [...conns].filter((c) => c.agentId === agentId);

/** Chi ha fatto tante azioni di fila e aspetta lo stato: parte al battito dopo, una volta sola per tutte (handle → indirizzo). */
const owed = new Map<string, string>();
/** Lo stato dopo un'azione: subito, se non sono troppe in fila. */
function pushAfter(agentId: string, ip: string) {
  if (LIMITS && (owed.has(agentId) || !pushes.take(agentId))) owed.set(agentId, ip);
  else pushState(agentId, true);
}

/** Lo stato a chi gioca con quell'handle: intero la prima volta, poi solo le voci e i nodi cambiati. */
function pushState(agentId: string, full = false) {
  if (!sockets.get(agentId)?.size) return;
  // chi è indietro a leggere aspetta: resta fra quelli da aggiornare, e quando si libera gli arrivano le differenze
  const open = connsOf(agentId).filter((c) => c.ws.readyState === c.ws.OPEN);
  const ready = open.filter((c) => c.ws.bufferedAmount < SLOW_BYTES);
  if (!ready.length) return void game.dirty.add(agentId);
  const withNodes = full || Date.now() - (nodesSentAt.get(agentId) ?? 0) > 3000;
  const s = game.stateFor(agentId, withNodes);
  if (!s) return;
  if (withNodes) nodesSentAt.set(agentId, Date.now());
  let whole: string | null = null;
  let parts: Map<string, string> | null = null;
  let nodeParts: Map<string, string> | null = null;
  for (const c of ready) {
    // la prima volta (o a chi non vuole le differenze) va tutto
    if (!c.delta || (!c.sent && !s.nodes)) {
      c.ws.send((whole ??= JSON.stringify({ t: "state", s } satisfies ServerMsg)));
      continue;
    }
    parts ??= new Map(Object.entries(s).flatMap(([k, v]) => (k === "nodes" || v === undefined ? [] : [[k, JSON.stringify(v)] as const])));
    if (s.nodes) nodeParts ??= new Map(s.nodes.map((n: NodeView) => [n.id, JSON.stringify(n)]));
    if (!c.sent) c.ws.send((whole ??= JSON.stringify({ t: "state", s } satisfies ServerMsg)));
    else {
      const changed = [...parts].filter(([k, v]) => c.sent!.get(k) !== v).map(([k, v]) => `${JSON.stringify(k)}:${v}`);
      const gone = [...c.sent.keys()].filter((k) => !parts!.has(k));
      let msg = `{"t":"delta","s":{${changed.join(",")}}`;
      if (gone.length) msg += `,"gone":${JSON.stringify(gone)}`;
      if (nodeParts) {
        const set = [...nodeParts].filter(([id, v]) => c.sentNodes.get(id) !== v).map(([, v]) => v);
        const lost = [...c.sentNodes.keys()].filter((id) => !nodeParts!.has(id));
        if (set.length) msg += `,"nodes":[${set.join(",")}]`;
        if (lost.length) msg += `,"lost":${JSON.stringify(lost)}`;
      }
      c.ws.send(`${msg}}`);
    }
    c.sent = parts;
    if (nodeParts) c.sentNodes = nodeParts;
  }
  if (ready.length < open.length) game.dirty.add(agentId);
  else game.dirty.delete(agentId);
}

function saveAll() {
  return saveWorld(game, world.keep, faults);
}
/** Salva senza fermare chi l'ha chiesto: se il disco protesta va nel registro, e ci riprova il giro dopo. */
function saveSoon() {
  game.safely("salvataggio", saveAll);
}

let last = Date.now();
let tickN = 0;
setInterval(() => {
  const t = Date.now();
  // un difetto in un angolo del mondo non deve spegnerlo tutto: dentro il battito ogni pezzo è già isolato, qui c'è l'ultima rete
  game.safely("battito", () => game.tick(t - last));
  if (tickN % 4 === 0) game.safely("battito: viaggi", () => travel.tick());
  last = t;
  tickN += 1;
  // stato ai client: prima chi lo aspetta dopo tante azioni in fila…
  const t0 = cpuMs();
  for (const [id, ip] of owed) {
    if (cpuMs() - t0 > PUSH_BEAT_MS) break; // gli altri al battito dopo: chi aspetta da più tempo è il primo
    owed.delete(id);
    game.safely("stato", () => billed(id, ip, () => pushState(id, true)));
  }
  // …poi chi ha un'operazione aperta a ogni tick, gli altri al massimo una volta al secondo
  game.eachSafely("stato", [...game.dirty], (id) => {
    if (!sockets.has(id)) game.dirty.delete(id);
    else if (game.ops.has(id) || heist.live(id) || tickN % 4 === 0) pushState(id);
  });
  if (tickN % FLUSH_TICKS === 0) saveSoon();
}, 250);

for (const sig of ["SIGINT", "SIGTERM"] as const)
  process.on(sig, () => {
    // chi è in linea esce adesso: al riavvio il riassunto riparte da qui
    for (const id of game.online) away.leave(game.agents.get(id)!);
    saveAll();
    process.exit(0);
  });
// Ultima rete: se qualcosa sfugge, il mondo si salva prima di chiudere (systemd lo riaccende).
process.on("uncaughtException", (err) => {
  console.error("AETHER · errore non gestito, salvo e chiudo:", err);
  try {
    faults.server("fuori da tutto (il server si è riavviato)", err);
    faults.save(true); // per primo: se il resto non si salva, almeno si sa perché
    saveAll();
  } finally {
    process.exit(1);
  }
});

/** I conti lunghi, a bocconi da pochi millesimi: fra l'uno e l'altro il server risponde a chi c'è. */
function warmUp() {
  if (game.warmUp(6)) setTimeout(warmUp, 12).unref();
}

http.listen(PORT, HOST, () => {
  warmUp();
  console.log(`AETHER · server su http://${HOST}:${PORT} · db ${DB_PATH} · salvataggio ogni ${FLUSH_TICKS / 4} s`);
});
