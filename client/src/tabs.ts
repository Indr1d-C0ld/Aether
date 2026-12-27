// Le schede del deck: come si chiamano, e quali vuoi tenere a portata di mano. La scelta resta su questo dispositivo:
// sul telefono se ne vogliono quattro, sul computer tutte.
import { useEffect, useState } from "react";
import type { ViewId } from "./views/Deck.tsx";

export const TAB_NAMES: Record<ViewId, string> = {
  today: "Oggi", map: "Mappa", conn: "Console", board: "Bacheca", mail: "Posta", shop: "Mercato", gateway: "Gateway", ranks: "Classifiche", irc: "IRC", bbs: "BBS", lab: "Laboratorio", world: "Cronaca", people: "Persone", radio: "Etere", site: "Sul posto",
  photo: "Telefono", bench: "Riparazioni", agency: "Agenzia", onair: "In onda", calls: "Centralino", van: "Furgone", court: "Tribunale", alias: "Identità", sky: "Meteo", orbit: "Orbite", robot: "Robot", numbers: "Numeri", slow: "Immagini", traffic: "Traffico", sala: "Sala", record: "Registro", stocks: "Affari", crew: "Crew", career: "Carriera", feed: "Feed", admin: "Admin",
};
/** Queste ci sono sempre: senza, non si parte e non si torna. */
export const ALWAYS: ViewId[] = ["today", "map", "admin"];
export type Pins = { on: boolean; ids: ViewId[]; start: "today" | "map" };
const NONE: Pins = { on: false, ids: ["board", "mail"], start: "today" };
const key = (id: string) => `aether.tabs.${id}`;
const EV = "aether:tabs";
export function readPins(id: string): Pins {
  try {
    const q = JSON.parse(localStorage.getItem(key(id)) ?? "null") as Partial<Pins> | null;
    return q ? { on: Boolean(q.on), ids: Array.isArray(q.ids) ? q.ids.filter((x) => x in TAB_NAMES) : NONE.ids, start: q.start === "map" ? "map" : "today" } : NONE;
  } catch {
    return NONE;
  }
}
export function usePins(id: string): [Pins, (p: Partial<Pins>) => void] {
  const [pins, set] = useState(() => readPins(id));
  useEffect(() => {
    const on = () => set(readPins(id));
    window.addEventListener(EV, on);
    return () => window.removeEventListener(EV, on);
  }, [id]);
  return [pins, (p) => {
    const next = { ...readPins(id), ...p };
    try {
      localStorage.setItem(key(id), JSON.stringify(next));
    } catch {
      /* senza memoria vale fino alla prossima visita */
    }
    set(next);
    window.dispatchEvent(new CustomEvent(EV));
  }];
}
