// Casa tua senza un server: per guardare il disegno, per le prove e per le figure del README.
import type { HomeView } from "../client/src/home-art.ts";
import { PIECES, SLOT_IDS } from "../shared/block.ts";
import type { SpotId } from "../shared/today.ts";

/** «città,ora,meteo,arredo,volto,cose accese»: l'arredo è un numero (un pezzo per posto, a rotazione) o «slot=pezzo+slot=pezzo». */
export function casa(a: string[]): HomeView {
  const [city = "Roma", h = "18", sky = "sereno", kit = "0", look = "3", lit = "", st = ""] = a;
  const use = Object.fromEntries(SLOT_IDS.map((s) => { const l = PIECES.filter((p) => p.slot === s); return [s, l[(Number.parseInt(kit, 10) || 0) % l.length]!.id]; }));
  for (const x of kit.split("+")) { const [k, v] = x.split("="); if (v) use[k!] = v; }
  return { city, hour: +h, sky, use, look: +look, asleep: st === "dorme", away: st === "via", lit: lit.split("+").filter(Boolean) as SpotId[], day: 20_800 };
}
