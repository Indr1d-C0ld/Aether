// Persistenza minimale: SQLite integrato in Node (node:sqlite), documenti JSON per entità.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pass: string, salt: string, len: number) => Promise<Buffer>;
export type PassHash = { salt: string; hash: string };
/** L'hash di una chiave, fuori dal filo principale: costa un decimo di secondo, e intanto il mondo deve girare. */
export async function hashPass(pass: string): Promise<PassHash> {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: (await scryptAsync(pass, salt, 32)).toString("hex") };
}

/** Una sessione scade dopo tanto tempo senza usarla (variabile AETHER_SESSION_DAYS, predefinita 30 giorni). */
export const TOKEN_TTL_MS = Math.max(1, Number(process.env.AETHER_SESSION_DAYS) || 30) * 86400_000;

/** Un documento da scrivere (o da togliere, se `data` è nullo). */
type Doc = { kind: string; id: string; data: string | null };
type Layer = Map<string, Doc>;

export class Store {
  db: DatabaseSync;

  constructor(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      pragma journal_mode = wal;
      create table if not exists docs (kind text not null, id text not null, data text not null, primary key (kind, id));
      create table if not exists accounts (handle_key text primary key, handle text not null, salt text not null, hash text not null, agent_id text not null);
      create table if not exists tokens (token text primary key, agent_id text not null, created integer not null);
    `);
    // le sessioni scadono: «used» è l'ultimo uso (le righe di prima contano dalla creazione)
    const cols = this.db.prepare("pragma table_info(tokens)").all() as { name: string }[];
    if (!cols.some((c) => c.name === "used")) this.db.exec("alter table tokens add column used integer");
    this.purgeTokens();
  }

  /** Scritture preparate ma non ancora su disco: se la scrittura fallisce restano qui, e si riprova al giro dopo. */
  private pending: Layer = new Map();
  /** Le transazioni aperte, dalla più esterna: ognuna vede quello che è stato scritto dentro le altre. */
  private layers: Layer[] = [];

  private waiting(key: string): Doc | undefined {
    for (let i = this.layers.length - 1; i >= 0; i -= 1) if (this.layers[i]!.has(key)) return this.layers[i]!.get(key);
    return this.pending.get(key);
  }

  all<T>(kind: string): T[] {
    const rows = this.db.prepare("select id, data from docs where kind = ?").all(kind) as { id: string; data: string }[];
    const out = new Map(rows.map((r) => [r.id, r.data]));
    for (const l of [this.pending, ...this.layers]) for (const d of l.values()) if (d.kind === kind) d.data === null ? out.delete(d.id) : out.set(d.id, d.data);
    return [...out.values()].map((d) => JSON.parse(d) as T);
  }

  get<T>(kind: string, id: string): T | null {
    const w = this.waiting(`${kind}\n${id}`);
    if (w) return w.data === null ? null : (JSON.parse(w.data) as T);
    const row = this.db.prepare("select data from docs where kind = ? and id = ?").get(kind, id) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as T) : null;
  }

  put(kind: string, id: string, value: unknown) {
    this.set({ kind, id, data: JSON.stringify(value) });
  }

  remove(kind: string, id: string) {
    this.set({ kind, id, data: null });
  }

  private set(d: Doc) {
    const key = `${d.kind}\n${d.id}`;
    const layer = this.layers.at(-1);
    if (layer) return void layer.set(key, d);
    this.write(d);
    this.pending.delete(key);
  }

  private write(d: Doc) {
    if (d.data === null) this.db.prepare("delete from docs where kind = ? and id = ?").run(d.kind, d.id);
    else this.db.prepare("insert into docs (kind, id, data) values (?, ?, ?) on conflict(kind, id) do update set data = excluded.data").run(d.kind, d.id, d.data);
  }

  /** Quanto pesa ogni genere di documento, in byte (collaudo e pannello dell'amministratore). */
  weigh(): { kind: string; n: number; bytes: number }[] {
    return this.db.prepare("select kind, count(*) as n, sum(length(cast(data as blob))) as bytes from docs group by kind order by bytes desc").all() as { kind: string; n: number; bytes: number }[];
  }

  /**
   * Tutto insieme o niente. Le scritture si raccolgono in memoria e vanno su disco in un colpo solo alla fine della transazione
   * più esterna. Se `fn` si rompe, le sue scritture si buttano; se si rompe il disco, si tengono e ci riprova la prossima.
   */
  transaction(fn: () => void) {
    const mine: Layer = new Map();
    this.layers.push(mine);
    try {
      fn();
    } finally {
      this.layers.pop();
    }
    const into = this.layers.at(-1) ?? this.pending;
    for (const [k, d] of mine) into.set(k, d);
    if (!this.layers.length) this.commit();
  }

  private commit() {
    if (!this.pending.size) return;
    this.db.exec("begin");
    try {
      for (const d of this.pending.values()) this.write(d);
      this.db.exec("commit");
    } catch (err) {
      // a disco pieno SQLite può aver già annullato da sé
      try { this.db.exec("rollback"); } catch { /* niente da annullare */ }
      throw err;
    }
    this.pending.clear();
  }

  // ---- Account ----

  createAccount(handle: string, pass: string, agentId: string) {
    const salt = randomBytes(16).toString("hex");
    this.createAccountHashed(handle, { salt, hash: scryptSync(pass, salt, 32).toString("hex") }, agentId);
  }

  createAccountHashed(handle: string, { salt, hash }: PassHash, agentId: string) {
    this.db.prepare("insert into accounts (handle_key, handle, salt, hash, agent_id) values (?, ?, ?, ?, ?)").run(handle.toLowerCase(), handle, salt, hash, agentId);
  }

  handleTaken(handle: string) {
    return Boolean(this.db.prepare("select 1 from accounts where handle_key = ?").get(handle.toLowerCase()));
  }

  async verify(handle: string, pass: string): Promise<string | null> {
    const row = this.db.prepare("select salt, hash, agent_id from accounts where handle_key = ?").get(handle.toLowerCase()) as
      | { salt: string; hash: string; agent_id: string }
      | undefined;
    if (!row) return null;
    const got = await scryptAsync(pass, row.salt, 32);
    const want = Buffer.from(row.hash, "hex");
    return got.length === want.length && timingSafeEqual(got, want) ? row.agent_id : null;
  }

  /** Nuova chiave per un account esistente (chi la cambia, chiude anche le sessioni aperte). */
  setPassword(agentId: string, pass: string) {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(pass, salt, 32).toString("hex");
    const r = this.db.prepare("update accounts set salt = ?, hash = ? where agent_id = ?").run(salt, hash, agentId);
    this.revokeTokens(agentId);
    return Number(r.changes) > 0;
  }

  accountByHandle(handle: string): { handle: string; agentId: string } | null {
    const row = this.db.prepare("select handle, agent_id from accounts where handle_key = ?").get(handle.toLowerCase()) as { handle: string; agent_id: string } | undefined;
    return row ? { handle: row.handle, agentId: row.agent_id } : null;
  }

  renameAccount(agentId: string, handle: string) {
    this.db.prepare("update accounts set handle_key = ?, handle = ? where agent_id = ?").run(handle.toLowerCase(), handle, agentId);
  }

  deleteAccount(agentId: string) {
    this.db.prepare("delete from accounts where agent_id = ?").run(agentId);
    this.revokeTokens(agentId);
  }

  revokeTokens(agentId: string) {
    this.db.prepare("delete from tokens where agent_id = ?").run(agentId);
  }

  /** Copia coerente del database (VACUUM INTO): per le copie a mano dal pannello. */
  snapshot(path: string) {
    this.db.prepare("vacuum into ?").run(path);
  }

  issueToken(agentId: string) {
    const token = randomBytes(24).toString("base64url");
    const t = Date.now();
    this.db.prepare("insert into tokens (token, agent_id, created, used) values (?, ?, ?, ?)").run(token, agentId, t, t);
    this.purgeTokens();
    return token;
  }

  /** L'agente di una sessione, se non è scaduta. Ogni uso la rinnova (al più una scrittura l'ora). */
  agentForToken(token: string): string | null {
    const row = this.db.prepare("select agent_id, coalesce(used, created) as used from tokens where token = ?").get(token) as { agent_id: string; used: number } | undefined;
    if (!row) return null;
    const t = Date.now();
    if (t - row.used > TOKEN_TTL_MS) {
      this.db.prepare("delete from tokens where token = ?").run(token);
      return null;
    }
    if (t - row.used > 3600_000) this.db.prepare("update tokens set used = ? where token = ?").run(t, token);
    return row.agent_id;
  }

  /** Toglie le sessioni scadute. */
  purgeTokens() {
    this.db.prepare("delete from tokens where coalesce(used, created) < ?").run(Date.now() - TOKEN_TTL_MS);
  }
}
