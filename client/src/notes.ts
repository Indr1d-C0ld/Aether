// Il taccuino: gli indirizzi segnati leggendo i log. Sta nel browser, una pagina per handle.
import { useSyncExternalStore } from "react";
import { net } from "./net.ts";

const MAX = 8;
const cache = new Map<string, string[]>();
const subs = new Set<() => void>();
const key = (id: string) => `aether.notes.${id}`;

function read(id: string): string[] {
  let v = cache.get(id);
  if (!v) {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key(id)) ?? "[]");
      v = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(-MAX) : [];
    } catch {
      v = [];
    }
    cache.set(id, v);
  }
  return v;
}
function write(id: string, v: string[]) {
  cache.set(id, v);
  try {
    localStorage.setItem(key(id), JSON.stringify(v));
  } catch {
    /* senza memoria il taccuino dura fino alla chiusura della pagina */
  }
  for (const f of subs) f();
}

const meId = () => net.snap.state?.me.id ?? "";
export const addNote = (ip: string) => write(meId(), [...read(meId()).filter((x) => x !== ip), ip].slice(-MAX));
export const dropNote = (ip: string) => write(meId(), read(meId()).filter((x) => x !== ip));
export function useNotes(id: string) {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => read(id),
  );
}
/** Il primo indirizzo di una riga di log: quello d'origine. */
export const originIp = (text: string) => /\b\d{1,3}(?:\.\d{1,3}){3}\b/.exec(text)?.[0] ?? null;
