// Quanto può chiedere al server una persona sola. Senza questi limiti un account appena creato, con qualche decina di
// connessioni che chiedono e non leggono le risposte, riempiva la memoria in mezzo minuto e teneva occupato il server per tutti.
// Chi gioca non se ne accorge: le soglie stanno parecchie volte sopra l'uso più intenso misurato con scripts/load.ts.

/**
 * Da dove arriva qualcuno, per contarlo. Un indirizzo IPv4 è una casa. Con IPv6 ogni casa ne ha miliardi, tutti con le stesse
 * prime quattro cifre (/64): si conta quella rete, altrimenti basterebbe cambiare indirizzo a ogni tentativo.
 */
export function netOf(ip: string): string {
  const bare = ip.split("%")[0]!.toLowerCase();
  if (!bare.includes(":")) return bare;
  const v4 = /^(?:0*:)*:?(?:ffff:)(\d+\.\d+\.\d+\.\d+)$/.exec(bare);
  if (v4) return v4[1]!;
  const [head = "", tail] = bare.split("::");
  const a = head ? head.split(":") : [], b = tail ? tail.split(":") : [];
  const all = tail === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/** Oltre questi byte in coda verso un client, lo stato nuovo aspetta: quando si riparte bastano le differenze. */
export const SLOW_BYTES = 256 * 1024;
/** Oltre questi, dall'altra parte non legge più nessuno: si chiude. Uno stato intero è molto più piccolo. */
export const DEAD_BYTES = 4 * 1024 * 1024;
/** Connessioni contemporanee da uno stesso indirizzo (una casa, un'aula). */
export const CONNS_PER_IP = 24;
/** Finestre e apparecchi aperti insieme con lo stesso handle. */
export const CONNS_PER_AGENT = 8;
/** Lo stato mandato subito dopo un'azione: fino a `max` di fila, poi `perSec` (nei minigiochi si clicca in fretta). Gli altri si raggruppano al battito dopo, un quarto di secondo al più. */
export const PUSHES = { max: 12, perSec: 5 };
/** Millisecondi di processore per gli stati raggruppati, a ogni battito: chi resta aspetta il battito dopo. */
export const PUSH_BEAT_MS = 100;
/** Tempo di processore del server, in millisecondi, che un handle e un indirizzo possono usare: una scorta, e quanto se ne riforma al secondo. */
const WORK_AGENT = { max: 1000, perSec: 200 };
const WORK_IP = { max: 1500, perSec: 400 };
/** Una sola azione non pesa più di così: la prima pagina aperta dopo un riavvio costa anche un secondo, e chi la apre non ha colpa. */
const WORK_ONCE = 200;
/** Quanto pesa la verifica di una chiave: gira fuori dal filo principale, quindi non si misura e si conta fissa. */
const AUTH_MS = 100;

/** Una scorta a testa che si riforma da sola. Può andare sotto zero: chi ha appena fatto una cosa pesante aspetta di più. */
export class Bucket {
  private rows = new Map<string, { left: number; at: number }>();
  private max: number;
  private perSec: number;
  private clock: () => number;
  constructor({ max, perSec }: { max: number; perSec: number }, clock: () => number = () => performance.now()) {
    this.max = max;
    this.perSec = perSec;
    this.clock = clock;
  }
  left(key: string): number {
    const r = this.rows.get(key);
    return r ? Math.min(this.max, r.left + ((this.clock() - r.at) / 1000) * this.perSec) : this.max;
  }
  spend(key: string, n: number) {
    this.rows.set(key, { left: Math.max(-this.max, this.left(key) - n), at: this.clock() });
  }
  /** Ne prende uno, se c'è. */
  take(key: string): boolean {
    if (this.left(key) < 1) return false;
    this.spend(key, 1);
    return true;
  }
  /** Dimentica chi ha di nuovo la scorta piena. */
  sweep() {
    for (const k of this.rows.keys()) if (this.left(k) >= this.max) this.rows.delete(k);
  }
  get size() {
    return this.rows.size;
  }
}

/** Il tempo di processore di questo filo, in millisecondi: non cresce se è il computer a essere occupato in altro. */
export const cpuMs = () => {
  const u = process.threadCpuUsage();
  return (u.user + u.system) / 1000;
};
/**
 * Una fila per indirizzo, e un messaggio a testa per giro: chi ne ha cento in coda fa aspettare sé stesso, non gli altri.
 * Fra un giro e l'altro il mondo va avanti.
 */
export class Lanes {
  private rows = new Map<string, (() => void)[]>();
  private busy = false;
  private defer: (f: () => void) => void;
  constructor(defer: (f: () => void) => void = (f) => void setImmediate(f)) {
    this.defer = defer;
  }
  add(key: string, job: () => void) {
    const l = this.rows.get(key);
    if (l) l.push(job);
    else this.rows.set(key, [job]);
    if (this.busy) return;
    this.busy = true;
    this.defer(this.turn);
  }
  private turn = () => {
    for (const [key, l] of [...this.rows]) {
      const job = l.shift()!;
      if (!l.length) this.rows.delete(key);
      try {
        job();
      } catch (err) {
        console.error("AETHER · messaggio scartato:", err); // la fila non si ferma mai
      }
    }
    this.busy = this.rows.size > 0;
    if (this.busy) this.defer(this.turn);
  };
}

/** Il conto del lavoro: quanto processore hanno usato da poco ciascun handle e ciascun indirizzo. */
export class Work {
  private agents: Bucket;
  private ips: Bucket;
  private cpu: () => number;
  constructor(cpu: () => number = cpuMs, clock?: () => number) {
    this.agents = new Bucket(WORK_AGENT, clock);
    this.ips = new Bucket(WORK_IP, clock);
    this.cpu = cpu;
  }
  /** Ha finito la scorta: l'handle, o l'indirizzo da cui arriva. */
  tired(id: string | null, ip: string): boolean {
    return this.ips.left(ip) <= 0 || (id !== null && this.agents.left(id) <= 0);
  }
  /** Fa un lavoro e lo mette sul conto di chi l'ha chiesto, anche se si rompe a metà. */
  bill(id: string, ip: string, job: () => void) {
    const t0 = this.cpu();
    try {
      job();
    } finally {
      const ms = Math.min(WORK_ONCE, this.cpu() - t0);
      this.agents.spend(id, ms);
      this.ips.spend(ip, ms);
    }
  }
  /** La verifica di una chiave: si sa solo da che indirizzo arriva. */
  auth(ip: string) {
    this.ips.spend(ip, AUTH_MS);
  }
  sweep() {
    this.agents.sweep();
    this.ips.sweep();
  }
}
