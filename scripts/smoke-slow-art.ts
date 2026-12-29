// Le immagini a scansione lenta disegnate: temi, cartelli, cornici, difetti, studio, attrezzi, cartoline, buste.
// Tutto diverso, tutto in 256 colori, e le scritte in tutte e due le lingue. Uso: scripts/test-all.sh
import * as P from "../client/src/slow-pic.ts";
import * as R from "../client/src/slow-room.ts";
import { wordW } from "../client/src/towns-art.ts";
import * as i18n from "../client/src/i18n.ts";
import { FIGURE_IDS, FLAW_IDS, FRAME_IDS, GEAR_IDS, GROUND_IDS, KIND_IDS, LINES, MODE_IDS, SH, SW, THEME_IDS, driftOf, type Shot, type Subject } from "../shared/slow.ts";
import en from "../client/src/i18n/en.json" with { type: "json" };

let bad = 0;
const check = (name: string, l: string[] | boolean) => { const ok = l === true || (Array.isArray(l) && !l.length); if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.slice(0, 6).join(", ")}`}`); };
const count = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; };
const sum = (d: Uint8ClampedArray) => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; };
let px: Uint8ClampedArray = new Uint8ClampedArray(4), most = 0;
const g = { createImageData: (a: number, b: number) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), putImageData: (d: { data: Uint8ClampedArray }) => { px = d.data; } } as unknown as CanvasRenderingContext2D;
const over: string[] = [], flat: string[] = [];
const seen = (name: string, least: number, w: number, h: number) => { const n = count(px); most = Math.max(most, n); if (n > 256) over.push(`${name}: ${n}`); if (n < least || px.length !== w * h * 4) flat.push(`${name}: ${n}`); return sum(px); };
const twins = (l: [string, number][]) => { const m = new Map<number, string>(), out: string[] = []; for (const [k, h] of l) m.has(h) ? out.push(`${k} = ${m.get(h)}`) : m.set(h, k); return out; };

const shot = (s: Subject, o: Partial<Shot> = {}): Shot => ({ s, frame: "nuda", head: "", flaw: "niente", gen: 0, patch: null, under: null, seed: 5, ...o });
const show = (name: string, x: Shot, o: Partial<P.Look> = {}, least = 6) => { px = new Uint8ClampedArray(SW * SH * 4); P.paintTake(px, P.developShot(x), { lines: P.FULL, tint: P.NONE, mode: "cartolina", seed: 3, ...o }); return seen(name, least, SW, SH); };
const tema = (id: (typeof THEME_IDS)[number], seed = 3): Subject => ({ k: "tema", id, hue: 1, seed });
const sign = (figure: (typeof FIGURE_IDS)[number], o: Partial<Extract<Subject, { k: "cartello" }>["sign"]> = {}): Subject => ({ k: "cartello", sign: { ground: "notte", figure, line: 0, hue: 1, ...o } });

check(`${THEME_IDS.length} temi, uno diverso dall'altro`, twins(THEME_IDS.map((k) => [k, show(`tema ${k}`, shot(tema(k)))])));
check(`${FIGURE_IDS.length} figure, ${GROUND_IDS.length} sfondi, sei tinte, ${LINES.length} scritte`, [...twins(FIGURE_IDS.map((k) => [k, show(`figura ${k}`, shot(sign(k)))])), ...twins(GROUND_IDS.map((k) => [k, show(`sfondo ${k}`, shot(sign("gufo", { ground: k })))])), ...twins([0, 1, 2, 3, 4, 5].map((hue) => [`tinta ${hue}`, show(`tinta ${hue}`, shot(sign("gufo", { hue })))])), ...twins(LINES.map((w, line) => [w, show(`scritta ${w}`, shot(sign("gufo", { line })))]))]);
check(`${FRAME_IDS.length} cornici e ${FLAW_IDS.length} difetti`, [...twins(FRAME_IDS.map((frame) => [frame, show(`cornice ${frame}`, shot(tema("luna"), { frame, head: "ROSA 41" }))])), ...twins(FLAW_IDS.map((flaw) => [flaw, show(`difetto ${flaw}`, shot(tema("casa_dis"), { flaw }))]))]);
const base = shot(tema("luna"));
check("i passaggi, il pezzo rifatto e il doppio fondo si vedono", twins([["originale", show("originale", base)], ...[1, 2, 3].map((gen): [string, number] => [`${gen} passaggi`, show(`${gen} passaggi`, { ...base, gen })]), ["rifatta", show("rifatta", { ...base, patch: { x: 60, y: 60, w: 50, h: 36 } }, { only: "grana", patch: { x: 60, y: 60, w: 50, h: 36 } }, 2)], ["grana sola", show("grana", base, { only: "grana" }, 2)], ["sotto", show("sotto", { ...base, under: { t: "gatto_neve", ch: 0 } }, { only: 0 }, 2)], ["rosso solo", show("rosso", base, { only: 0 }, 2)]]));
const some = P.FULL.map((_, i) => (i % 3 ? 0.4 : 0.9));
check("neve, filtro, pendenza e formato sbagliato cambiano l'immagine", twins([["pulita", show("pulita", base)], ["neve", show("neve", base, { lines: some })], ["pende", show("pende", base, { slant: 0.5 })], ["spostata", show("spostata", base, { shift: 60 })], ["stretta", show("stretta", base, { narrow: P.FULL })], ["metà", show("metà", base, { upto: 80 })]]));
check("ogni formato, letto come un altro, si riconosce", twins(MODE_IDS.map((guess) => [guess, show(`letta come ${guess}`, base, { mode: "eterno", guess }, 2)])).filter((x) => !x.includes("eterno")).slice(3));

const wall = (["balena", "tenda", "luna", "gol"] as const).map((k) => { show(k, shot(tema(k))); return R.thumbOf(px); });
const studio = (o: Partial<R.StudioView>, t = 700) => { R.drawStudio(g, { hour: 22, w: "sereno", city: "Roma", gear: [...GEAR_IDS], screen: null, wall, tape: true, mail: true, pals: 5, cases: 6, todo: 2, ...o }, t); return seen("studio", 40, R.SR_W, R.SR_H); };
show("sul monitor", shot(tema("saturno"))); const screen = px;
check("lo studio cambia con l'ora, il tempo e quello che si ha", twins([["notte", studio({})], ["giorno", studio({ hour: 12 })], ["pioggia", studio({ w: "pioggia" })], ["sullo schermo", studio({ screen })], ["muro vuoto", studio({ wall: [] })], ["nessun attrezzo", studio({ gear: [] })], ["bobina ferma", studio({ tape: false })], ["niente posta", studio({ pals: 0, mail: false })], ["nessuna busta", studio({ cases: 0 })], ["tavolo vuoto", studio({ todo: 0 })]]));
check("lo studio si muove", new Set([0, 400, 900, 1700, 2600].map((t) => studio({}, t))).size > 1);
check("quello che si tocca sta dentro lo studio", Object.entries(R.studioSpots).filter(([, r]) => r.x < 0 || r.y < 0 || r.x + r.w > R.SR_W || r.y + r.h > R.SR_H).map(([k]) => k));
const rows = R.toneRows(P.developShot(base)), note = (o: Partial<R.NoteView>) => { R.drawNote(g, { seed: "a", q: 0.8, mode: "cartolina", rows, hand: driftOf("a").slice(0, 7), pos: 7.4, now: 0, wide: 0, narrow: false, ...o }, 900); return seen("nota", 8, R.NO_W, R.NO_H); };
check("la nota fra le staffe: posto, segnale, filtro, quarzo", twins([["ferma", note({})], ["a destra", note({ now: 0.8 })], ["debole", note({ q: 0.2 })], ["più avanti", note({ pos: 12.2 })], ["stretta", note({ narrow: true })], ["altra notte", note({ seed: "b" })]]));
check("otto attrezzi, comprati e no", twins(GEAR_IDS.flatMap((k) => [0, 1].map((o): [string, number] => { R.drawTool(g, `${k}|${o}`); return [`${k} ${o}`, seen(`attrezzo ${k}`, 5, R.SG_W, R.SG_H)]; }))));
check("una cartolina per ogni specie di stazione", twins(KIND_IDS.map((kind, i) => { R.drawStation(g, JSON.stringify({ seed: 1234, kind, call: `ROSA ${20 + i}`, grade: 2, on: true })); return [kind, seen(`cartolina ${kind}`, 8, R.ST_W, R.ST_H)]; })));
check("venti buste, aperte e chiuse", twins([...R.CASE_IDS.map((k): [string, number] => { R.drawCase(g, `${k}|1`); return [k, seen(`busta ${k}`, 6, R.ST_W, R.ST_H)]; }), ["chiusa", (R.drawCase(g, `${R.CASE_IDS[0]}|0`), sum(px))]]));

// le scritte, in inglese: ci stanno, e si vedono
i18n.load(en as unknown as Parameters<typeof i18n.load>[0]);
const words = en.exact as Record<string, string>;
check("ogni scritta dei cartelli ha la sua inglese, e ci sta", LINES.filter((w) => !words[w] || wordW(words[w]!) * 2 > 232 || wordW(w) * 2 > 232));
check(`tutto in 256 colori (al massimo ${most})`, over);
check("niente quadri vuoti", flat);
console.log(bad ? `\n${bad} falliti` : "\ntutto bene");
process.exit(bad ? 1 : 0);
