// Le frasi in coda: quante, dove, con che pausa, e tutte anche in inglese.
import { readFileSync } from "node:fs";
import { AFTER, ANSWERS, NOTES, SEEDS } from "../server/margin-text.ts";
import { installMargin, nearly } from "../server/margin.ts";

let bad = 0; const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) bad += 1; console.log(`${ok ? "ok " : "NO "} ${what}${ok ? "" : ` ${String(more)}`}`); };
const store = new Map<string, unknown>(), game: any = { store: { get: (_: string, k: string) => store.get(k) ?? null, put: (_: string, k: string, v: unknown) => store.set(k, v), remove: (_: string, k: string) => store.delete(k) }, agents: new Map(), margin: null }, a: any = { id: "a1", handle: "Marlowe" }; game.agents.set("a1", a);
const M = installMargin(game), CH = [...new Set(SEEDS.flatMap((s) => s[1].split(",")))]; M.wire(() => 3.1, 365);
check(`tante e diverse (${SEEDS.length})`, SEEDS.length >= 160 && new Set(SEEDS.map((s) => s[2])).size === SEEDS.length); check(`sparse in tanti posti (${CH.length})`, CH.length >= 18);
const real = Date.now; let t = real(); Date.now = () => t;
const ask = () => { const r = { ok: true, data: { says: "Fatto." } }; M.after(a, "traffic", { cmd: "hook" }, r); return r.data.says !== "Fatto."; };
M.meOf(a); let n = 0; for (let i = 0; i < 3000; i += 1) if (ask()) n += 1; check("appena arrivati, niente", n === 0, n);
t += 7 * 3_600_000; for (let i = 0; i < 3000; i += 1) if (ask()) n += 1; check("una sola per volta, poi una lunga pausa", n === 1, n);
const r0 = { ok: true, data: { says: "No.", bad: true } }; t += 7 * 3_600_000; for (let i = 0; i < 500; i += 1) M.after(a, "traffic", { cmd: "hook" }, r0); check("mai sopra un errore", r0.data.says === "No.");
check("mai fuori posto", (() => { const r = { ok: true, data: { says: "x" } }; for (let i = 0; i < 500; i += 1) M.after(a, "traffic", { cmd: "buy" }, r), M.after(a, "bank", { cmd: "hook" }, r); return r.data.says === "x"; })());
check("nessun cassetto, all'inizio", M.drawer(a, 3.1) === null); (M.meOf(a).gone = [t - 9e6, t - 1e6]); for (let i = 0; i < 60; i += 1) M.force(a, CH[i % CH.length]!);
const d = M.drawer(a, 12)!; check("poi compare, con uno in più", Boolean(d) && d.slips.length === M.meOf(a).slips.length + 1 && d.slips[0]!.at > t); check("nessun segnaposto rimasto", d.slips.every((s) => !/[{}]/.test(s.text)), d.slips.find((s) => /[{}]/.test(s.text))?.text);
const by = new Map<string, number[]>(); M.meOf(a).slips.forEach((s, i) => { const q = SEEDS.find((x) => x[2].replace(/\{\w\}/g, "") === s.text || x[2].split(/\{\w\}/).every((z) => s.text.includes(z))); if (q) by.set(q[0], [...(by.get(q[0]) ?? []), i]); });
const ts = [...by.keys()]; check("due che non c'entrano", M.tie(a, by.get(ts[0]!)![0], by.get(ts[1]!)![0])?.bad === true); check("indici storti", M.tie(a, "__proto__", 0) === null && M.tie(a, 0, 0) === null && M.tie(a, -1, 999) === null);
check("prima dell'ora non risponde nessuno", M.reply(a, 3.1, "taci") === null); for (const l of by.values()) for (const i of l.slice(1)) M.tie(a, l[0], i);
const e = M.drawer(a, 3.1)!; check(`i fili tengono (${e.notes.length})`, e.notes.length >= 5); check("solo a quell'ora", e.calling && !M.drawer(a, 4)!.calling); check("si risponde una volta", M.reply(a, 3.1, "toString") === null && M.reply(a, 3.1, "conta") === ANSWERS.conta && M.reply(a, 3.1, "nome") === null && !M.drawer(a, 3.1)!.calling);
M.save(); check("si salva", store.size === 1); check("i nomi quasi giusti", ["Marlowe", "Io", "aaaa", "Zed"].every((x) => nearly(x, 0) !== x && nearly(x, 40) !== x));
const cat = JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")) as { exact: Record<string, string>; patterns: [string, string][] }, flat = (s: string) => s.replace(/\{\w+\}/g, "{}"), known = new Set([...Object.keys(cat.exact), ...cat.patterns.map((x) => x[0])].map(flat)), miss = [...SEEDS.map((s) => s[2]), ...Object.values(NOTES), ...Object.values(AFTER).flat(), ...Object.values(ANSWERS)].filter((s) => !known.has(flat(s)));
check("tutte anche in inglese", !miss.length, miss.length); console.log(bad ? `${bad} problemi` : "TUTTO OK"); process.exit(bad ? 1 : 0);
