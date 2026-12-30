// Le pagine arrivano a pezzi, quando servono: all'avvio si scarica solo quello che si vede.
import { lazy, type ComponentType } from "react";

/** Un pezzo che non è arrivato: la rete, o una versione nuova uscita mentre il gioco era aperto. */
export class Missing extends Error {
  override name = "Missing";
}
const LOST = /dynamically imported module|module script/i;

/** Un componente che si scarica alla prima apertura. `warm` lo chiede prima, per non fare aspettare. */
export function later<P extends object>(load: () => Promise<ComponentType<P>>) {
  let got: Promise<{ default: ComponentType<P> }> | null = null;
  const get = () =>
    (got ??= load().then(
      (c) => ({ default: c }),
      (err: unknown) => {
        got = null;
        throw err instanceof Error && LOST.test(err.message) ? new Missing(err.message) : err;
      },
    ));
  return Object.assign(lazy(get), { warm: () => void get().catch(() => undefined) });
}

const KEY = "aether.back";
/** Ricarica il gioco e torna sulla stessa scheda. Una volta al minuto: se non basta, lo dice la pagina. */
export function reloadTo(view: string): boolean {
  try {
    const last = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { at: number } | null;
    if (last && Date.now() - last.at < 60_000) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ view, at: Date.now() }));
  } catch {
    return false; // senza memoria non si saprebbe quando smettere
  }
  location.reload();
  return true;
}
/** La scheda da riaprire dopo quella ricarica. */
export function backTo(): string | null {
  try {
    const q = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { view: string; at: number } | null;
    return q && Date.now() - q.at < 20_000 ? q.view : null;
  } catch {
    return null;
  }
}
