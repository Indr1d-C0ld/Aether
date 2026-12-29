// La Sala d'ascolto disegnata: la stanza, i pezzi della catena, le targhe, le copertine, i fogli. Tutto diverso e in 256 colori.
// Uso: scripts/test-all.sh
import { CV_H, CV_W, COVER_IDS, LS_H, LS_W, PT_H, PT_W, RM_H, RM_W, drawCover, drawLesson, drawPart, drawRoom, type RoomView } from "../client/src/sala-room.ts";
import { CK_H, CK_W, CU_H, CU_W, MP, RL_H, RL_W, SG_H, SG_W, TP_H, TP_W, corkAt, drawCork, drawCurve, drawMap, drawRoll, drawSign, drawSpot, drawTape } from "../client/src/sala-paper.ts";
import { FIRST, FORMS, FORM_IDS, HOURS, LESSON_IDS, MODES, MODE_IDS, PART_IDS, SPOT_KINDS, type Chain } from "../shared/sala.ts";
import { RESIDENTS } from "../server/crowd-gen.ts";
import { CASES } from "../server/sala-cases.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.slice(0, 6).join(", ")}`}`); };
let px: Uint8ClampedArray = new Uint8ClampedArray(4); const over: string[] = [];
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const seen = (name: string, w: number, h: number, least: number) => { const s = new Set<number>(); let q = 7; for (let i = 0; i < px.length; i += 1) q = (Math.imul(q, 31) + px[i]!) | 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3]) s.add((px[i]! << 16) | (px[i + 1]! << 8) | px[i + 2]!); if (s.size > 256 || s.size < least || px.length !== w * h * 4) over.push(`${name}: ${s.size}`); return q; };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };

const full: Chain = { ...FIRST, antenna: "discone", ricevitore: "doppio", filtro: "cavita", nastro: "bobine" };
const room = (o: Partial<RoomView>, t = 4500) => { drawRoom(g, { hour: 13, w: "sereno", city: "Roma", chain: FIRST, letters: 3, open: 2, sent: 1, pins: 8, hands: 12, arc: 4, focus: 12, mates: ["r1", "r2", "r3"], warm: false, coffee: true, ...o } as RoomView, t); return seen("stanza", RM_W, RM_H, 40); };
check("la stanza cambia con l'ora, il tempo e quello che si ha", twins([["giorno", room({})], ["notte", room({ hour: 23 })], ["pioggia", room({ w: "pioggia" })], ["neve", room({ w: "neve" })], ["senza buste", room({ letters: 0 })], ["sughero pieno", room({ pins: 24 })], ["altra catena", room({ chain: full })], ["senza nessuno", room({ mates: [] })]]));
check("chiunque sia di turno", RESIDENTS.filter((r) => { try { drawRoom(g, { hour: 21, w: "sereno", city: "Roma", chain: FIRST, letters: 1, open: 1, sent: 0, pins: 2, hands: 1, arc: 1, focus: 6, mates: [r.id], warm: false, coffee: false } as RoomView, 900); return false; } catch { return true; } }).map((r) => r.id));
check("e si muove", new Set([0, 700, 1900, 3100].map((t) => room({}, t))).size > 1);
check(`${PART_IDS.length} pezzi, comprati e no`, twins(PART_IDS.filter((k) => k !== "nessuno" && k !== "aperto").flatMap((k) => ["1", "0"].map((o): [string, number] => { drawPart(g, `${k}|${o}`); return [`${k}|${o}`, seen(k, PT_W, PT_H, 4)]; }))));
check(`${LESSON_IDS.length} targhe, fatte e no`, twins(LESSON_IDS.flatMap((k) => ["1", "0"].map((o): [string, number] => { drawLesson(g, `${k}|${o}`); return [`${k}|${o}`, seen(k, LS_W, LS_H, 4)]; }))));
check(`${COVER_IDS.length} copertine, una per caso vero`, [...twins(COVER_IDS.map((k) => { drawCover(g, k); return [k, seen(k, CV_W, CV_H, 4)]; })), ...CASES.filter((c) => !COVER_IDS.includes(c.id)).map((c) => c.id), ...COVER_IDS.filter((k) => !CASES.some((c) => c.id === k))]);
check(`${MODE_IDS.length} segni, uno per modo di trasmettere`, twins(MODE_IDS.map((k) => { drawSign(g, JSON.stringify([MODES[k].sign, 0])); return [k, seen(k, SG_W, SG_H, 3)]; })));
check(`${SPOT_KINDS.length} posti sulla carta`, twins(SPOT_KINDS.map((k) => { drawSpot(g, k); return [k, seen(k, 26, 22, 3)]; })));

const st = Array.from({ length: 10 }, (_, i) => ({ id: `s${i}`, name: `NOME${i}`, known: i % 2 === 0 })), heard = st.slice(1).map((x, i) => ({ a: st[i]!.id, b: x.id }));
{ const p = [...corkAt({ st, heard } as Parameters<typeof corkAt>[0]).values()]; check("dieci cartoncini sul sughero, nessuno sopra un altro", p.flatMap((a, i) => p.slice(i + 1).filter((b) => Math.abs(a[0] - b[0]) < 30 && Math.abs(a[1] - b[1]) < 12).map((b) => `${a}/${b}`))); }
drawCork(g, JSON.stringify({ st, heard, form: FORM_IDS[0], boss: "s2", sel: "s1" })); seen("sughero", CK_W, CK_H, 6);
drawMap(g, JSON.stringify({ spots: SPOT_KINDS.slice(0, 7).map((k, i) => ({ id: k, x: i * 2 - 7, y: (i % 3) * 4 - 4 })), bears: [{ x: 0, y: -8, deg: 20, wide: 12 }], sel: "garage", posts: [], seed: "roma" })); seen("carta", MP, MP, 6);
drawRoll(g, JSON.stringify({ marks: [], picked: [], sel: null, quiet: true, done: false })); seen("rotolo", RL_W, RL_H, 3);
drawTape(g, JSON.stringify([[], 0])); seen("striscia", TP_W, TP_H, 2);
drawCurve(g, JSON.stringify([{ p: 0.7, n: 10, right: 7 }, { p: 0.95, n: 4, right: 4 }])); seen("curva", CU_W, CU_H, 4);
check("mai più di 256 colori, e la misura è giusta", over);
check("ogni forma e ogni ora si spiegano", [...FORM_IDS.filter((k) => !FORMS[k].what || !FORMS[k].note), ...Object.keys(HOURS).filter((k) => !HOURS[Number(k) as keyof typeof HOURS].what)]);
console.log(bad ? `${bad} FALLITI` : "TUTTO OK"); process.exit(bad ? 1 : 0);
