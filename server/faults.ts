// Il registro dei difetti. Prima un errore finiva solo nel giornale di sistema, e ci si accorgeva leggendolo a mano:
// adesso lo stesso errore è una riga sola, con quante volte è successo, e resta fra un riavvio e l'altro.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Fault, FaultReport } from "../shared/faults.ts";
import type { Game } from "./game.ts";

const MAX = 80;
const KEEP = 30 * 86400_000;
const DAY = 86400_000;
export const VERSION: string = (() => {
  try {
    return String((JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: string }).version ?? "?");
  } catch {
    return "?";
  }
})();

/** Una riga sola, senza numeri lunghi né dati: due errori uguali con numeri diversi sono lo stesso errore. */
const clean = (s: string, n: number) =>
  s
    .replace(/\s+/g, " ")
    .replace(/\b[\w.+-]+@[\w-]+\.\w+\b/g, "…")
    .replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "…")
    .trim()
    .slice(0, n);
const same = (s: string) => s.replace(/\d+/g, "#").replace(/(["'«`]).*?(["'»`])/g, "$1…$2");
function place(err: unknown): string {
  const st = err instanceof Error ? (err.stack ?? "") : "";
  const m = /((?:server|shared|scripts)\/[\w-]+\.ts:\d+)/.exec(st);
  return m?.[1] ?? "";
}

export function installFaults(game: Game) {
  const state = game.store.get<{ rows: Fault[]; since: number }>("faults", "state") ?? { rows: [], since: Date.now() };
  let dirty = false;
  const printed = new Map<string, number>();
  const trim = () => {
    const t = Date.now();
    state.rows = state.rows.filter((r) => t - r.last < KEEP).sort((a, b) => b.last - a.last).slice(0, MAX);
  };

  function add(where: string, text: string, at: string) {
    const t = Date.now();
    const w = clean(where, 60);
    const x = clean(text, 200) || "errore senza testo";
    const id = createHash("sha1").update(`${w}|${same(x)}|${at.replace(/:\d+$/, "")}`).digest("hex").slice(0, 8);
    const old = state.rows.find((r) => r.id === id);
    if (old) Object.assign(old, { n: old.n + 1, last: t, at, text: x, version: VERSION, done: false });
    else state.rows.unshift({ id, where: w, text: x, at, n: 1, first: t, last: t, version: VERSION });
    if (state.rows.length > MAX) trim();
    dirty = true;
    return id;
  }

  return {
    /** Un errore del server: nel registro sempre, nel giornale al più una volta al minuto. */
    server(where: string, err: unknown) {
      const text = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      const id = add(where, text, place(err));
      if (Date.now() - (printed.get(id) ?? 0) < 60_000) return;
      if (printed.size > 200) printed.clear();
      printed.set(id, Date.now());
      console.error(`AETHER · errore in ${where}:`, err);
    },
    /** Un errore sullo schermo di chi gioca: il testo arriva da fuori, quindi se ne tiene poco e senza simboli. */
    client(view: unknown, text: unknown) {
      const v = /^[a-z]{2,12}$/.test(String(view)) ? String(view) : "?";
      add(`schermo ${v}`, String(text ?? "").replace(/[^\p{L}\p{N} .,:;'"()[\]_/=+-]/gu, "").slice(0, 160), "");
    },
    report(): FaultReport {
      trim();
      const t = Date.now();
      return { version: VERSION, since: state.since, open: state.rows.filter((r) => !r.done).length, day: state.rows.filter((r) => !r.done && t - r.last < DAY).length, rows: state.rows };
    },
    /** Visto: la riga resta, ma non conta più finché non ricapita. */
    close(id: string) {
      const l = id === "*" ? state.rows : state.rows.filter((r) => r.id === id);
      for (const r of l) r.done = true;
      dirty = true;
      return l.length;
    },
    save(force = false) {
      if (!dirty && !force) return;
      dirty = false;
      trim();
      game.store.put("faults", "state", state);
    },
  };
}
export type Faults = ReturnType<typeof installFaults>;
