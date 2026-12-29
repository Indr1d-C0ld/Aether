// Il giro delle pagine, senza schermo: si chiede al motore quello che chiede il client aprendo ogni scheda. Una pagina che
// non si apre, a qualunque ora e in qualunque stato del mondo, è un difetto. Lo usano collaudo.ts e fuzz.ts.
import type { AgentDoc as Agent } from "../server/game.ts";
import type { Game } from "../server/game.ts";
import { shopsOf } from "../shared/shops.ts";

export type Page = { name: string; act: string; p: Record<string, unknown> };
export const PAGES: Page[] = [
  { name: "Oggi", act: "today", p: { cmd: "view" } },
  { name: "Oggi: diario", act: "today", p: { cmd: "diary" } },
  { name: "Oggi: abitudini", act: "today", p: { cmd: "habits" } },
  { name: "Mercato: ricettatore", act: "fenceMarket", p: {} },
  { name: "Mercato: informazioni", act: "intel", p: {} },
  { name: "Mercato: borsa nera", act: "black", p: {} },
  { name: "Cronaca", act: "world", p: {} },
  { name: "Cronaca: territori", act: "turf", p: {} },
  { name: "Cronaca: leggi", act: "law", p: {} },
  { name: "Cronaca: giornate", act: "place", p: { cmd: "days" } },
  { name: "Persone", act: "cit", p: {} },
  { name: "Persone: adesso", act: "crowd", p: { cmd: "now" } },
  { name: "Persone: abitanti", act: "life", p: { cmd: "souls" } },
  { name: "Persone: nemesi", act: "nemesis", p: {} },
  { name: "Persone: palazzo", act: "block", p: { cmd: "view" } },
  { name: "Persone: viaggi", act: "travel", p: { cmd: "view" } },
  { name: "Operazioni lunghe", act: "longop", p: {} },
  { name: "Affari", act: "stock", p: {} },
  { name: "Copertura", act: "front", p: {} },
  { name: "Laboratorio", act: "mw", p: { cmd: "lab" } },
  { name: "Etere", act: "radio", p: { cmd: "view" } },
  { name: "Sul posto", act: "site", p: { cmd: "view" } },
  { name: "Telefono", act: "photo", p: { cmd: "view" } },
  { name: "Telefono: muro", act: "photo", p: { cmd: "feed" } },
  { name: "Riparazioni", act: "bench", p: { cmd: "view" } },
  { name: "Agenzia", act: "agency", p: { cmd: "view" } },
  { name: "In onda", act: "onair", p: { cmd: "view" } },
  { name: "Centralino", act: "calls", p: { cmd: "view" } },
  { name: "Furgone", act: "van", p: { cmd: "view" } },
  { name: "Tribunale", act: "court", p: { cmd: "view" } },
  { name: "Identità", act: "alias", p: { cmd: "view" } },
  { name: "Meteo", act: "sky", p: { cmd: "view", open: true } },
  { name: "Meteo: carta", act: "sky", p: { cmd: "map" } },
  { name: "Meteo: fotogrammi", act: "sky", p: { cmd: "frames", who: "tua" } },
  { name: "Meteo: tabellone", act: "sky", p: { cmd: "table", city: "Milano" } },
  { name: "Meteo: pennino", act: "sky", p: { cmd: "series", city: "Roma", days: 30 } },
  { name: "Orbite", act: "orbit", p: { cmd: "view", open: true } },
  { name: "Robot", act: "robot", p: { cmd: "view", open: true } },
  { name: "Stazioni di numeri", act: "numbers", p: { cmd: "view", open: true } },
  { name: "Traffico aereo", act: "traffic", p: { cmd: "view", open: true } },
  { name: "Sala d'ascolto", act: "sala", p: { cmd: "view", open: true } },
  { name: "Immagini a scansione lenta", act: "slow", p: { cmd: "view", open: true } },
  { name: "Registro", act: "ledger", p: { cmd: "view", tz: 60 } },
  { name: "Registro: andamento", act: "ledger", p: { cmd: "series", ids: ["punti", "ops", "entrate", "saldo"], range: "g365" } },
  { name: "Registro: conti", act: "ledger", p: { cmd: "flows", range: "g90" } },
  { name: "Registro: gli altri", act: "ledger", p: { cmd: "versus" } },
  { name: "Registro: il Reticolo", act: "ledger", p: { cmd: "world" } },
];

/** Apre tutto, botteghe della città comprese, e dice che cosa non si è aperto. */
export function tour(game: Game, a: Agent, city: string | null, each: (page: Page, data: unknown, ms: number) => void, fail: (page: Page, why: string) => void) {
  const all = city ? [...PAGES, ...shopsOf(city).map((kind) => ({ name: `Bottega: ${kind}`, act: "shop", p: { cmd: "view", city, kind } }))] : PAGES;
  for (const pg of all) {
    const t0 = performance.now();
    let r: { ok: boolean; error?: string; data?: unknown };
    try {
      r = game.act(a.id, pg.act, { ...pg.p });
    } catch (e) {
      r = { ok: false, error: String(e) };
    }
    if (!r.ok) fail(pg, r.error ?? "?");
    else each(pg, r.data, performance.now() - t0);
  }
}
