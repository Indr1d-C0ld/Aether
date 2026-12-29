// Collegamento WebSocket al server autoritativo, con riconnessione e azioni a promessa.
import type { ClientMsg, Faction, GameState, ServerMsg } from "../../shared/types.ts";
import { ircStore } from "./irc.ts";
import { knowNames, lang } from "./i18n.ts";

export type Toast = { id: number; text: string; tone: "ok" | "warn" | "bad" | "info"; badge?: string };
export type NetStatus = "connecting" | "online" | "offline";
export type Snapshot = {
  status: NetStatus;
  authed: boolean;
  authError: string | null;
  state: GameState | null;
  receivedAt: number; // performance.now() alla ricezione dello stato
  toasts: Toast[];
};

const TOKEN_KEY = "aether.token";
/** Una sessione da chiudere: se si esce senza linea, si dice al server appena torna. */
const BYE_KEY = "aether.bye";
type Res = Extract<ServerMsg, { t: "res" }>;

function readToken(key = TOKEN_KEY) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeToken(token: string | null, key = TOKEN_KEY) {
  try {
    if (token) localStorage.setItem(key, token);
    else localStorage.removeItem(key);
  } catch {
    /* modalità privata: si rientra a ogni visita */
  }
}

class Net {
  private ws: WebSocket | null = null;
  private seq = 0;
  private pending = new Map<number, (r: Res) => void>();
  private listeners = new Set<() => void>();
  private toastSeq = 0;
  private retry = 0;
  /** Il server sa chi siamo su questa connessione: solo da qui in poi i comandi hanno senso. */
  private bound = false;
  /** La sessione di questa scheda: un'altra scheda può averne salvata una più nuova. */
  private token: string | null = null;
  snap: Snapshot = { status: "connecting", authed: false, authError: null, state: null, receivedAt: 0, toasts: [] };

  constructor() {
    this.open();
  }

  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    for (const l of this.listeners) l();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.snap;

  private open() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}${import.meta.env.BASE_URL}ws`);
    this.ws = ws;
    this.set({ status: "connecting" });
    ws.onopen = () => {
      this.retry = 0;
      const gone = readToken(BYE_KEY);
      if (gone) this.send({ t: "bye", token: gone });
      const token = (this.token = readToken());
      // la linea c'è, ma quello che si vede è di prima: si torna «online» quando arriva lo stato nuovo
      if (token) this.send({ t: "hello", token, lang, delta: true });
      else this.set({ status: "online" });
    };
    ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data)) as ServerMsg;
      switch (msg.t) {
        case "auth_ok":
          writeToken((this.token = msg.token));
          this.bound = true;
          this.set({ authed: true, authError: null });
          // la rete IRC si aggancia a ogni (ri)collegamento
          void this.do("ircSync", {}, true);
          break;
        case "auth_err":
          this.bound = false;
          // nel frattempo un'altra scheda può essere rientrata: la sua sessione non si tocca
          if (msg.error === "sessione scaduta" && readToken() === this.token) writeToken(null);
          // una sessione scaduta (o un token di prima) non è un errore: si torna a chiedere handle e chiave
          this.set({ status: "online", authed: false, authError: msg.error === "sessione scaduta" ? "La sessione è scaduta: rientra con handle e chiave." : msg.error });
          break;
        case "bye":
          writeToken(null, BYE_KEY);
          break;
        case "state":
          // l'elenco dei nodi arriva a intervalli: quando manca si tiene l'ultimo ricevuto
          knowNames(msg.s.board.map((r) => r.handle));
          this.set({ status: "online", state: { ...msg.s, nodes: msg.s.nodes ?? this.snap.state?.nodes ?? [] }, receivedAt: performance.now() });
          break;
        case "delta": {
          // solo le differenze: quello che non arriva resta lo stesso oggetto, e React non lo ridisegna
          const old = this.snap.state;
          if (!old) break;
          const s = { ...old, ...msg.s } as GameState;
          if (msg.s.board) knowNames(msg.s.board.map((r) => r.handle));
          for (const k of msg.gone ?? []) delete (s as unknown as Record<string, unknown>)[k];
          if (msg.nodes || msg.lost) {
            const fresh = new Map((msg.nodes ?? []).map((n) => [n.id, n]));
            const lost = new Set(msg.lost);
            const kept = old.nodes.filter((n) => !lost.has(n.id)).map((n) => {
              const f = fresh.get(n.id);
              fresh.delete(n.id);
              return f ?? n;
            });
            s.nodes = [...kept, ...fresh.values()];
          }
          this.set({ state: s, receivedAt: performance.now() });
          break;
        }
        case "res":
          this.pending.get(msg.id)?.(msg);
          this.pending.delete(msg.id);
          break;
        case "toast":
          this.toast(msg.text, msg.tone, msg.badge);
          break;
        case "irc":
          ircStore.on(msg.ev);
          break;
      }
    };
    ws.onclose = (ev) => {
      this.bound = false;
      this.set({ status: "offline" });
      for (const [, r] of this.pending) r({ t: "res", id: 0, ok: false, error: "connessione persa" });
      this.pending.clear();
      // 1013: il server chiede di aspettare. Riprovare subito allungherebbe l'attesa
      const delay = ev.code === 1013 ? 5000 : Math.min(8000, 500 * 2 ** this.retry++);
      setTimeout(() => this.open(), delay);
    };
  }

  private send(msg: ClientMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  toast(text: string, tone: Toast["tone"], badge?: string) {
    const id = ++this.toastSeq;
    this.set({ toasts: [...this.snap.toasts, { id, text, tone, badge }].slice(-5) });
    setTimeout(() => this.set({ toasts: this.snap.toasts.filter((t) => t.id !== id) }), tone === "bad" || badge ? 6500 : 4200);
  }

  auth(mode: "login" | "register", handle: string, pass: string, faction?: Faction) {
    this.set({ authError: null });
    this.send({ t: "auth", mode, handle, pass, faction, lang, delta: true });
  }

  logout() {
    // la sessione si chiude anche sul server: chi avesse copiato il codice non entra più
    if (this.token) writeToken(this.token, BYE_KEY), this.send({ t: "bye", token: this.token });
    if (readToken() === this.token) writeToken(null);
    this.token = null;
    this.set({ authed: false, state: null });
    ircStore.reset();
    this.ws?.close();
  }

  /** La chiave e i dispositivi (server/main.ts). Con la chiave cambia anche la sessione: questa scheda tiene la nuova. */
  async access(p: { cmd: "view" | "others" } | { cmd: "key"; old: string; pass: string }) {
    const r = await this.do("access", p, p.cmd === "view");
    const d = r.data as { token?: string; devices?: number } | undefined;
    if (d?.token) writeToken((this.token = d.token));
    return { ok: r.ok, devices: d?.devices ?? null };
  }

  /** quiet: niente toast per l'esito (la chat risponde nelle sue finestre). */
  do(a: string, p: Record<string, unknown> = {}, quiet = false): Promise<Res> {
    const id = ++this.seq;
    return new Promise((resolve) => {
      // senza linea la risposta non arriverebbe mai: si dice subito
      if (this.ws?.readyState !== WebSocket.OPEN) return resolve({ t: "res", id, ok: false, error: "connessione persa" });
      if (this.snap.authed && !this.bound) return resolve({ t: "res", id, ok: false, error: "riconnessione in corso: un momento" });
      this.pending.set(id, resolve);
      this.send({ t: "do", id, a, p });
    }).then((r) => {
      const res = r as Res;
      if (quiet) return res;
      if (!res.ok && res.error) this.toast(res.error, "warn");
      else if (res.note) this.toast(res.note, "ok");
      return res;
    });
  }
}

export const net = new Net();
