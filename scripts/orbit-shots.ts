// Guarda i disegni delle orbite in Node: node scripts/orbit-shots.ts <file.png> <che cosa> <scala> <colonne> [voci…]
import { SAT_IDS, SATS, type SatId } from "../shared/orbit.ts";
import * as A from "../client/src/orbit-art.ts";
import { sheet, Tela } from "./sky-shots.ts";
const [file, what, k = "2", cols = "4", ...voci] = process.argv.slice(2), one = (w: number, h: number, f: (g: never) => void) => { const t = new Tela(w, h); f(t as never); return t; };
const more = async () => (await import("./orbit-scene.ts")).altre(what!, voci, one);
const tt = what === "cartoline" ? SAT_IDS.filter((c) => voci[0] !== "note" || SATS[c].kind !== "ignoto").map((c) => one(A.QSL_W, A.QSL_H, (g) => A.drawQsl(g, `${c}|1|${c.length > 6 ? 90 : 40}`))) : what === "spazio" ? voci.map((v) => one(A.SPACE_W, A.SPACE_H, (g) => A.drawSpace(g, { sat: v.split(",")[0] as SatId, sick: +(v.split(",")[1] ?? 0), lon: 10 }, 900))) : what === "bel" ? voci.map((v) => { const [lon, lat, sun, who] = v.split(","); return one(A.BEL_W, A.BEL_H, (g) => A.drawBel(g, { lon: +lon!, lat: +lat!, sun: +sun!, who: (who || null) as null }, 900)); }) : what === "rondine" ? [one(A.RON_W, A.RON_H, (g) => A.drawRondine(g, { lon: 12, lat: 40, mine: true, memories: 12 }, 3200))] : await more();
sheet(file!, tt, +cols, +k);
