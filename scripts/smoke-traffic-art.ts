// Il traffico disegnato: soffitta, attrezzi, copertine, aerei, luci. Tutto diverso e in 256 colori. E le luci nel cielo: indizi, spiegazioni, risposte.
// Uso: scripts/test-all.sh
import { CV_H, CV_W, COVER_IDS, AT_H, AT_W, TG_H, TG_W, drawAttic, drawCover, drawKit } from "../client/src/traffic-room.ts";
import { TH_H, TH_W, drawFace, drawLampFace } from "../client/src/traffic-sky.ts";
import { GEAR_IDS, MODELS, OPS } from "../shared/traffic.ts";
import { CAUSES, CAUSE_IDS, LAMP_IDS, PROBES, TEST_IDS } from "../shared/lamps.ts";
import { findOf, holds, sightRow, sightsOf, truthById } from "../server/lamps.ts";
import { CASES } from "../server/traffic-cases.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.slice(0, 6).join(", ")}`}`); };
let px: Uint8ClampedArray = new Uint8ClampedArray(4); const over: string[] = [];
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const seen = (name: string, w: number, h: number, least: number) => { const s = new Set<number>(); let q = 7; for (let i = 0; i < px.length; i += 1) q = (Math.imul(q, 31) + px[i]!) | 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3]) s.add((px[i]! << 16) | (px[i + 1]! << 8) | px[i + 2]!); if (s.size > 256 || s.size < least || px.length !== w * h * 4) over.push(`${name}: ${s.size}`); return q; };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };
const lv = (i: number) => ({ c: OPS[i]!.c, mark: OPS[i]!.mark, band: OPS[i]!.band, kind: "solita" as const, old: 0.3 });

type View = Parameters<typeof drawAttic>[1];
const attic = (o: Partial<View>, t = 4500) => { drawAttic(g, { hour: 13, w: "sereno", city: "Roma", gear: GEAR_IDS, dots: [], hang: [], pins: [], photos: [], cases: 3, arc: 4, watch: 4, night: true, guard: false, sos: false, sky: [], ...o } as View, t); return seen("soffitta", AT_W, AT_H, 40); };
check("la soffitta cambia con l'ora, il tempo e quello che si ha", twins([["giorno", attic({})], ["notte", attic({ hour: 23 })], ["pioggia", attic({ w: "pioggia" })], ["senza attrezzi", attic({ gear: [] })], ["con gli aerei appesi", attic({ hang: [{ model: MODELS[4]!.id, livery: lv(2) }] })]]));
check("e si muove", new Set([0, 700, 1900, 3100].map((t) => attic({}, t))).size > 1);
check(`${GEAR_IDS.length} attrezzi, comprati e no`, twins(GEAR_IDS.flatMap((k) => ["1", "0"].map((o): [string, number] => { drawKit(g, `${k}|${o}`); return [`${k}|${o}`, seen(k, TG_W, TG_H, 6)]; }))));
check(`${COVER_IDS.length} copertine, una per caso vero`, [...twins(COVER_IDS.map((k) => { drawCover(g, `${k}|1`); return [k, seen(k, CV_W, CV_H, 4)]; })), ...CASES.filter((c) => !COVER_IDS.includes(c.id)).map((c) => c.id), ...COVER_IDS.filter((k) => !CASES.some((c) => c.id === k))]);
check(`${MODELS.length} modelli, uno diverso dall'altro`, twins(MODELS.map((m) => { drawFace(g, JSON.stringify({ model: m.id, livery: lv(0), seed: "a" })); return [m.id, seen(m.id, TH_W, TH_H, 3)]; })));
check(`${LAMP_IDS.length} luci, una diversa dall'altra`, twins(LAMP_IDS.map((k) => { drawLampFace(g, `${k}|3`); return [k, seen(k, TH_W, TH_H, 4)]; })));
check("mai più di 256 colori", over);

// ---------------------------------------------------------------- le luci: chi guarda bene ci arriva
const sig = (k: (typeof CAUSE_IDS)[number]) => CAUSES[k].sig.split(" "), gap = (a: string[], b: string[]) => a.filter((x, i) => x !== b[i]).length;
check("ogni spiegazione si distingue per almeno due prove", CAUSE_IDS.flatMap((a, i) => CAUSE_IDS.slice(i + 1).filter((b) => gap(sig(a), sig(b)) < 2).map((b) => `${a}/${b}`)));
const hour = (ms: number) => (ms / 3_600_000) % 24, all = ["Roma", "Tokyo", "Lagos", "Oslo", "Lima", "Milano"].flatMap((c) => Array.from({ length: 120 }, (_, i) => sightsOf(c, (40_000 + i * 42) * 3_600_000, hour)).flat()), uniq = [...new Map(all.map((x) => [x.id, x])).values()], known = uniq.filter((x) => x.cause);
check(`${uniq.length} segnalazioni, quasi tutte con una spiegazione`, uniq.length > 300 && known.length / uniq.length > 0.85);
check("quella vera regge a tutte le prove", known.filter((x) => !holds(x, x.cause!, TEST_IDS)).map((x) => x.id));
check("con tutte le prove, solo quella vera", known.filter((x) => CAUSE_IDS.some((c) => c !== x.cause && holds(x, c, TEST_IDS))).map((x) => x.id));
check("ogni prova ha una frase, e ogni luce si ritrova dal suo nome", uniq.filter((x) => TEST_IDS.some((t) => !findOf(x, t)) || truthById(x.id, () => hour)?.at !== x.at).map((x) => x.id));
check("la pagina non dice mai la verità", uniq.slice(0, 80).filter((x) => /"cause"|"sig"/.test(JSON.stringify(sightRow(x, null, x.at + 1, 0, "")))).map((x) => x.id)); check("quattro prove a notte", PROBES === 4);
console.log(bad ? `${bad} FALLITI` : "TUTTO OK"); process.exit(bad ? 1 : 0);
