// La radio pirata: le regole (programmi, musiche, posti, la diretta), i testi e il loro inglese; poi una stazione vera, aperta, con il
// palinsesto, chi ascolta, la redazione, la posta, i dischi, la Guardia, le altre stazioni, la classifica, i registri, e due che
// giocano insieme. Uso: scripts/test-all.sh
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { ANGLES, ANGLE_IDS, BOX_MAX, CUES, CUE_TEXT, EDITION_MAX, GENRES, GENRE_IDS, KIT, KIT_KEYS, LIVE_SECS, MOTTOS, NAMES, NEWS_KIND, PLACES, PLACE_IDS, POWERS, RIVAL_ACTS, SETUP, SET_KEYS, SHOWS, SHOW_IDS, VOICE, judgeLive, liveBot, liveSpec, liveWord, type Cell, type OnAirReply, type OnAirView } from "../shared/onair.ts";
import * as TXT from "../server/onair-text.ts";
import { tasteOf } from "../server/onair.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";

const port = process.argv[2] ?? "7078";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = OnAirReply & { ok: boolean; error?: string };
type Dev = { m: Record<string, never> & { grid: OnAirView["grid"]; love: Record<string, number>; ring: number; place: string }; week: { score: Record<string, number> }; news: { key: string; kind: string; text: string; truth: boolean; checked: boolean | null }[]; air: { id: string; name: string; freq: number }[] | null };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
const i18n = await import("../client/src/i18n.ts");
i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
const SAME = /^(Punk|Jazz|Rap|Disco|Samovar FM|Graffiti|Orchestra|Antenna)$/;
const names = new Set([...TOWNS.map((t) => t.city), ...RESIDENTS.flatMap((r) => [r.name, r.handle])]);
const lost = (l: Iterable<string>) => [...l].filter((s) => /[a-zàèéìòù]{3,}/i.test(s) && !SAME.test(s) && !names.has(s) && i18n.t(s) === s);

// ---- le regole e i gusti
{
  const hist: Record<string, number> = {};
  for (const r of RESIDENTS) { const t = tasteOf(r); const g = GENRE_IDS.reduce((x, y) => (t.g[y] > t.g[x] ? y : x)); hist[g] = (hist[g] ?? 0) + 1; }
  const l = Object.values(hist);
  check(`dieci musiche, e ognuna piace a qualcuno (${l.sort((a, b) => a - b).join(" ")})`, l.length === GENRE_IDS.length && Math.min(...l) > 10, JSON.stringify(hist));
  check("sedici programmi, otto posti, quattro potenze", SHOW_IDS.length === 16 && PLACE_IDS.length === 8 && POWERS.length === 4 && POWERS.every((p, i) => !i || p.r > POWERS[i - 1]!.r));
  check("settanta dischi, sette per musica, uno introvabile", TXT.DISCS.length === 70 && GENRE_IDS.every((g) => TXT.DISCS.filter((d) => d.g === g).length === 7 && TXT.DISCS.filter((d) => d.g === g && d.rare === 2).length === 1) && new Set(TXT.DISCS.map((d) => d.id)).size === 70);
}
// ---- la diretta
{
  const kit = { mic: 0, mixer: 0, piatti: 0, antenna: 0 }, best = { mic: 3, mixer: 3, piatti: 3, antenna: 3 };
  const avg = (f: (i: number) => number) => Array.from({ length: 90 }, (_, i) => f(i)).reduce((a, b) => a + b, 0) / 90;
  const sp = (i: number, k = kit) => liveSpec(i * 7919 + 1, SHOW_IDS[i % 15]!, GENRE_IDS[i % 10]!, k);
  const clean = avg((i) => judgeLive(sp(i), liveBot(sp(i))).score);
  const poor = avg((i) => judgeLive(sp(i), liveBot(sp(i), 1, i)).score), rich = avg((i) => judgeLive(sp(i, best), liveBot(sp(i, best), 1, i)).score);
  const none = avg((i) => judgeLive(sp(i), { hits: [], knob: [] }).score);
  const mash = avg((i) => { const s = sp(i); return judgeLive(s, { hits: Array.from({ length: 190 }, (_, k) => [k * 0.25, (["disco", "voce", "linea", "sigla"] as const)[k % 4]!]), knob: [] }).score; });
  check(`una mano ferma fa quasi tutto (${clean.toFixed(0)}), chi non tocca niente quasi nulla (${none.toFixed(0)})`, clean > 90 && none < 30);
  check(`premere tutto a caso non conviene (${mash.toFixed(0)})`, mash < 60);
  check(`gli attrezzi buoni aiutano chi è impreciso (${poor.toFixed(0)} → ${rich.toFixed(0)})`, rich > poor + 3);
  const s = sp(5);
  check("lo stesso seme è la stessa scaletta, e finisce con la sigla", JSON.stringify(s) === JSON.stringify(sp(5)) && s.cues.at(-1)!.k === "sigla" && s.cues.every((c, i) => c.t < LIVE_SECS && (!i || c.t > s.cues[i - 1]!.t)));
}
// ---- le parole
{
  const all = new Set<string>();
  const CODE = new Set(["id", "eff", "color", "key", "genres", "shows", "g", "s", "city", "freq", "reach", "rare", "year", "grid", "likes", "trades", "tone"]);
  const every = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(every); else if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) if (!CODE.has(k)) every(x); };
  const { DISCS, ...rest } = TXT;
  for (const x of Object.values(rest)) every(x);
  for (const x of [GENRES, SHOWS, PLACES, POWERS, KIT, SETUP, NAMES, MOTTOS, NEWS_KIND, ANGLES, RIVAL_ACTS, CUES, CUE_TEXT, [10, 40, 60, 80, 95].map(liveWord)]) every(x);
  for (const d of DISCS) all.add(d.title);
  const fill = (s: string) => s.replaceAll("{p}", "Ada Neri").replaceAll("{q}", "Ugo Bassi").replaceAll("{c}", "Lisbona").replaceAll("{o}", "Umbra Cognitive");
  const left = [...all].filter((s) => /[{}]|undefined/.test(fill(s)));
  check(`${all.size} frasi della radio, senza parentesi dimenticate`, all.size > 650 && !left.length, left.slice(0, 4).join(" | "));
  const no = lost([...all].map(fill));
  check("tutte con il loro inglese", !no.length, `${no.length}: ${no.slice(0, 12).join(" | ")}`);
  check("ogni programma ha le sue righe, ogni lettera le sue risposte", SHOW_IDS.every((k) => TXT.ON_LINES[k].length >= 5) && TXT.LETTERS.length === 28 && TXT.LETTERS.every((l) => l.opts.length >= 2 && new Set(l.opts.map((o) => o.id)).size === l.opts.length));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
    });
  });
  let line: Promise<unknown> = Promise.resolve();
  const act = (a: string, p: Record<string, unknown> = {}) => {
    const mine = line.then(() => sleep(36)).then(() => new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    }));
    line = mine;
    return mine;
  };
  const said = new Set<string>();
  const on = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("onair", { cmd, ...p }); const x = { says: "", gains: [], ...((r.data as object) ?? {}), ok: r.ok, error: r.error } as unknown as Ans; for (const s of [x.says, ...x.gains, x.error ?? ""]) if (s) said.add(s); return x; };
  while (!state) await sleep(50);
  return {
    said, state: () => state!, act, on, see: async () => (await act("onair", { cmd: "view" })).data as OnAirView, dev: async (p: Record<string, unknown> = {}) => (await act("onair", { cmd: "view", dev: true, ...p })).data as Dev,
    count: async (k: string, n = 1) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[`on:${k}`] ?? 0) >= n) return true; await sleep(50); } return false; },
    soon: async (f: (m: GameState["me"]) => boolean) => { for (let i = 0; i < 60; i += 1) { if (f(state!.me)) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Onda", "red");
const b = await bot("Eco", "blue");
const J = JSON.stringify;
const full = (g = "sintetica"): Record<string, Cell[]> => { const l = Array.from({ length: 24 }, (_, h) => ({ s: h < 6 ? "silenzi" : SHOW_IDS[h % 14]!, g: h % 2 ? g : "popolare" })) as Cell[]; return { feriale: l, festivo: l }; };

// ---- si apre
{
  const v = await a.see();
  check("prima di aprire c'è una soffitta, un nome proposto e otto stazioni sulla scala", !v.open && NAMES.includes(v.name) && MOTTOS.includes(v.motto) && v.stations.length === 8 && v.stations.every((s) => !s.mine && s.line && s.freq >= 880 && s.freq < 1080), J([v.open, v.name, v.motto, v.stations.map((s) => [s.id, s.mine, s.freq, s.line.length])]));
  check("senza stazione non si fa niente", !(await a.on("live", { s: "musica", g: "jazz" })).ok && !(await a.on("power", { n: 2 })).ok && !(await a.on("rival", { id: "perla", k: "saluta" })).ok);
  const r = await a.on("open");
  check("si apre: un palinsesto, tre dischi, delle lettere", r.ok && r.view.open && r.view.discs.length === 3 && r.view.grid.feriale.filter(Boolean).length === 7 && r.view.letters.length > 0 && (await a.count("open")) && !(await a.on("open")).ok, r.error);
  check("la scheda sa che si trasmette senza aprirla", await a.soon((m) => Boolean(m.onair && m.onair.mail > 0 && m.onair.raid === null)));
  check("il nome si cambia, ma non con quello di un'altra", (await a.on("sign", { name: `Prova ${tag}` })).ok && (await a.see()).name === `Prova ${tag}` && !(await a.on("sign", { name: "Radio Perla" })).ok && !(await a.on("sign", { name: "<b>x" })).ok && !(await a.on("sign", { motto: "Ciao" })).ok);
  check("la frequenza sta sulla scala, lontana dalle altre", !(await a.on("sign", { freq: 87 })).ok && !(await a.on("sign", { freq: v.stations[0]!.freq })).ok && (await a.on("sign", { sigla: { g: "jazz", seed: 41 } })).ok && (await a.count("jingle")));
}
// ---- il palinsesto e chi ascolta
{
  await a.dev({ credits: 90_000 });
  check("si riempiono le ore, una o tante, e si copiano", (await a.on("cell", { day: "feriale", h: 5, s: "cucina", g: "jazz" })).ok && (await a.on("fill", { day: "feriale", hours: [1, 2, 3], s: "silenzi", g: "jazz" })).ok && (await a.on("copy", { from: "feriale" })).ok && J((await a.see()).grid.feriale) === J((await a.see()).grid.festivo) && (await a.on("cell", { day: "feriale", h: 5, s: null })).ok && (await a.see()).grid.feriale[5] === null);
  check("un'ora che non esiste, un programma inventato: no", !(await a.on("cell", { day: "feriale", h: 24, s: "cucina", g: "jazz" })).ok && !(await a.on("cell", { day: "feriale", h: 3, s: "constructor", g: "jazz" })).ok && !(await a.on("fill", { day: "feriale", hours: [1, 99], s: null })).ok);
  await a.dev({ set: J({ grid: full(), power: 2, prudence: 0, ring: 0 }), hours: 30 });
  const v = await a.see();
  const n = v.hours.map((h) => h.n);
  check(`in trenta ore qualcuno ascolta (da ${Math.min(...n)} a ${Math.max(...n)} persone a ora)`, v.hours.length >= 24 && Math.max(...n) > 4 && v.hours.every((h) => h.crowd >= h.n) && v.book.cities.length > 0 && (await a.count("ears", 20)), J(n));
  check("chi ascolta ha un volto, una città, un da fare", v.listeners.length > 3 && v.listeners.every((l) => l.face.id && l.city && l.love >= 0 && l.love <= 100 && l.act));
  check("i registri tornano", v.book.hours > 10 && v.book.hours <= 31 && v.book.peak > 0 && Object.values(v.book.shows).reduce((x, y) => x + y!, 0) === v.book.hours && v.book.byHour.reduce((x, y) => x + y, 0) > 0, J([v.book.hours, v.book.peak]));
  // di notte la corrente costa più delle monete: si va avanti finché qualcuno si sveglia
  let box = v.box;
  for (let i = 0; i < 24 && box < 1; i += 1) await a.dev({ set: J({ ring: 0, quiet: false, raid: null }), hours: 1 }), (box = (await a.see()).box);
  const cr = a.state().me.credits;
  check("il barattolo si svuota una volta sola", box > 0 && box <= BOX_MAX && (await a.on("box")).ok && (await a.soon((m) => m.credits > cr)) && (await a.count("coins", 1)) && !(await a.on("box")).ok, String(box));
  // la potenza porta lontano, il silenzio no
  const reach: number[] = [];
  for (const k of [0, 1, 2, 3]) { await a.on("power", { n: k }); reach.push((await a.see()).reach); }
  check(`più potenza, più gente (${reach.join(" ")})`, reach[0] === 0 && reach.every((x, i) => !i || x > reach[i - 1]!) && !(await a.on("power", { n: 9 })).ok);
  await a.on("short");
  check("le onde corte si comprano una volta", (await a.see()).short && !(await a.on("short")).ok);
}
// ---- la diretta
{
  await a.on("power", { n: 2 });
  await a.dev({ fresh: true, set: J({ lived: null }) });
  check("i suoni della città non si conducono", !(await a.on("live", { s: "silenzi", g: "jazz" })).ok);
  const r = await a.on("live", { s: "telefonate", g: "ballata" });
  const spec = r.view.live!.spec;
  check("si va in diretta con la scaletta", r.ok && spec.cues.length > 8 && spec.s === "telefonate");
  check("quello che non si capisce non vale", !(await a.on("liveEnd", { input: "bravo" })).ok && !(await a.on("liveEnd", { input: { hits: [[1, "urlo"]], knob: [] } })).ok);
  const e = await a.on("liveEnd", { input: liveBot(spec) });
  check(`una diretta ben condotta (${e.result?.score})`, e.ok && e.result!.score > 80 && e.gains.length >= 2 && (await a.count("live")) && (await a.count("good")) && (await a.count("liveshow:telefonate")), e.error);
  const v = await a.see();
  check("una per ora, e la voce si stanca", v.voice <= VOICE && v.liveWhy !== null && !(await a.on("live", { s: "musica", g: "jazz" })).ok && v.book.lives === 1 && v.book.liveBest === e.result!.score);
}
// ---- la redazione
{
  await a.dev({ fresh: true });
  let d = await a.dev();
  check(`c'è qualcosa da raccontare (${d.news.map((x) => x.kind).join(" ")})`, d.news.length > 2 && !J((await a.see()).news).includes("truth"));
  const voce = d.news.find((x) => x.kind === "voce")!;
  const c = await a.on("check", { key: voce.key });
  check("due telefonate, e la voce si sa se è vera", c.ok && c.bad === !voce.truth && (await a.see()).news.find((x) => x.key === voce.key)!.checked === voce.truth && !(await a.on("check", { key: voce.key })).ok);
  d = await a.dev();
  for (const [i, x] of d.news.slice(0, EDITION_MAX).entries()) await a.on("prepare", { key: x.key, angle: ANGLE_IDS[i % ANGLE_IDS.length] });
  const v = await a.see();
  check("tre notizie sul foglio, la quarta no", v.edition.length === Math.min(EDITION_MAX, d.news.length) && !(await a.on("prepare", { key: d.news[3]?.key ?? "x", angle: "com_e" })).ok && !v.news.some((n) => v.edition.some((e) => e.key === n.key)));
  await a.dev({ set: J({ grid: { feriale: Array(24).fill({ s: "notiziario", g: "jazz" }), festivo: Array(24).fill({ s: "notiziario", g: "jazz" }) }, ring: 0, prudence: 0 }), hours: 2 });
  const w = await a.see();
  check("il notiziario le manda in onda, e si sa com'è andata", w.edition.filter((x) => x.aired).every((x) => x.out) && w.book.aired >= 3 && (await a.count("news", 3)), J(w.edition));
}
// ---- la posta, gli ospiti
{
  const says = new Set<string>();
  let bad = "";
  for (const l of TXT.LETTERS) {
    await a.dev({ credits: 90_000, letter: l.id, set: J({ wishes: [] }) });
    const v = (await a.see()).letters.find((x) => x.id === l.id && !x.done);
    if (!v || !v.from || /[{}]/.test(v.text) || !v.who?.id) { bad ||= `${l.id}: ${J(v)?.slice(0, 160)}`; continue; }
    says.add(v.text);
    const r = await a.on("letter", { id: l.id, opt: l.opts[says.size % l.opts.length]!.id });
    if (!r.ok || !r.says || /[{}]/.test(r.says)) bad ||= `${l.id}: ${r.error ?? r.says}`;
  }
  check("ventotto lettere, ognuna arriva e si può rispondere", !bad && (await a.count("letter", TXT.LETTERS.length)), bad);
  const no = lost(says);
  check("e chi gioca in inglese le legge in inglese", !no.length, no.slice(0, 3).join(" | "));
  await a.dev({ letter: "jazz", set: J({ wishes: [] }) });
  const jz = TXT.LETTERS.find((l) => l.text.includes("sentire del jazz"))!;
  await a.dev({ letter: jz.id });
  await a.on("letter", { id: jz.id, opt: jz.opts[0]!.id });
  const w = (await a.see()).wishes;
  await a.dev({ set: J({ grid: { feriale: Array(24).fill({ s: "musica", g: "jazz" }), festivo: Array(24).fill({ s: "musica", g: "jazz" }) }, ring: 0, quiet: false, raid: null }), hours: 1 });
  check("una promessa in diretta si mantiene mettendola in palinsesto", w.length >= 1 && !(await a.see()).wishes.some((x) => x.what === w[0]!.what) && (await a.count("wish")), J(w));
  const l = (await a.see()).listeners[0]!;
  check("chi non si conosce non viene in studio", !(await a.on("guest", { pid: l.id })).ok && !(await a.on("guest", { pid: "constructor" })).ok);
}
// ---- dischi e attrezzi
{
  const v = await a.see();
  const s = v.stall.find((x) => !x.sold && !v.discs.includes(x.id))!;
  const r = await a.on("disc", { id: s.id });
  check("un disco alla bancarella, una volta", r.ok && r.view.discs.includes(s.id) && !(await a.on("disc", { id: s.id })).ok && r.view.book.discs === r.view.discs.length, r.error);
  await a.dev({ credits: 90_000 });
  for (const k of KIT_KEYS) for (let i = 0; i < 3; i += 1) await a.on("kit", { id: k });
  check("dodici migliorie, e poi basta", KIT_KEYS.every(async () => true) && J((await a.see()).kit) === J({ mic: 3, mixer: 3, piatti: 3, antenna: 3 }) && !(await a.on("kit", { id: "mic" })).ok && !(await a.on("kit", { id: "toString" })).ok && (await a.count("kit", 12)));
  let n = 0;
  for (const k of SET_KEYS) for (const [id, o] of Object.entries(SETUP[k].opts)) if ((await a.on("setup", { k, id })).ok && o.cost) n += 1;
  check(`lo studio si arreda (${n} cose)`, n === 15 && (await a.count("set", 15)) && !(await a.on("setup", { k: "parete", id: "oro" })).ok);
}
// ---- la Guardia
{
  await a.dev({ credits: 90_000, set: J({ ring: 62, prudence: 65, quiet: false, raid: null, power: 3, decoyAt: 0, place: "soffitta", grid: full() }), hours: 3 });
  let v = await a.see();
  check("con la prudenza la stazione si ferma da sola", v.quiet && !v.raid && (await a.count("prudent")));
  const r0 = v.ring;
  check("un'esca allarga il cerchio, e la seconda aspetta", (await a.on("decoy")).ok && (await a.see()).ring < r0 && !(await a.on("decoy")).ok && (await a.count("decoy")));
  await a.dev({ set: J({ ring: 80 }) });
  check("traslocare fa perdere le tracce", (await a.on("move", { id: "cantina" })).ok && (await a.see()).ring < 25 && (await a.see()).place === "cantina" && (await a.count("move")) && !(await a.on("move", { id: "luna" })).ok);
  const how: string[] = [];
  for (const id of ["scappa", "paga", "ultimo"]) {
    await a.dev({ credits: 90_000, set: J({ ring: 100, raid: null, quiet: false, prudence: 0, power: 2, place: "soffitta", decoyAt: 0 }), guard: true });
    v = await a.see();
    if (!v.raid) { await a.dev({ hours: 1 }); v = await a.see(); }
    const opt = v.raid?.opts.find((o) => o.id === id);
    if (!opt) { how.push(`${id}: manca fra ${v.raid?.opts.map((o) => o.id).join() ?? "nessuna visita"}`); continue; }
    if (id === "scappa" && ((await a.on("move", { id: "tetto" })).ok || (await a.on("live", { s: "musica", g: "jazz" })).ok)) how.push("con la Guardia alla porta si fa finta di niente");
    const r = await a.on("raid", { id });
    if (!r.ok || !r.says || r.view.raid) how.push(`${id}: ${r.error}`);
  }
  check("quando bussano: si scappa, si paga, o un ultimo minuto in onda", !how.length && (await a.count("raid", 3)) && (await a.count("fine")) && (await a.count("lastmin")), how.join("; "));
  await a.dev({ set: J({ ring: 100, raid: null, quiet: false, prudence: 0, power: 2 }), guard: true });
  if (!(await a.see()).raid) await a.dev({ hours: 1 });
  await a.dev({ late: true });
  check("chi non risponde trova la porta aperta, e la stazione resta sua", !(await a.see()).raid && (await a.see()).open);
}
// ---- le altre stazioni, la classifica
{
  await a.dev({ fresh: true, set: J({ rel: { perla: 70 }, day: undefined, power: 2, ring: 0, quiet: false, raid: null }) }).catch(() => null);
  await a.dev({ fresh: true });
  const row = async (id: string) => (await a.see()).stations.find((s) => s.id === id)!;
  const r = await a.on("rival", { id: "zenit", k: "saluta" });
  check("un saluto avvicina, uno al giorno", r.ok && (await row("zenit")).rel! > 0 && !(await a.on("rival", { id: "zenit", k: "saluta" })).ok && (await a.count("greet")), r.error);
  const p = await a.on("rival", { id: "bongo", k: "punge" });
  check("una frecciata allontana", p.ok && (await row("bongo")).rel! < 0 && (await a.count("duel")), p.error);
  const sw = await a.on("rival", { id: "perla", k: "scambia" });
  check("con chi si va d'accordo si scambiano dischi", sw.ok && (await a.count("swap")), sw.error);
  await a.dev({ fresh: true, set: J({ rel: { samovar: 90 } }) });
  const tw = await a.on("rival", { id: "samovar", k: "gemella" });
  check("e ci si gemella", tw.ok && (await row("samovar")).twin && (await a.count("twin")), tw.error);
  const cr = a.state().me.credits;
  await a.dev({ hours: 1 });
  const me = (await a.see()).stations.find((s) => s.mine)!;
  check("in classifica ci sei anche tu, una volta", Boolean(me) && me.week > 0 && (await a.see()).stations.filter((s) => s.mine).length === 1, J((await a.see()).stations.map((s) => [s.id, s.week])));
  const id = Object.keys((await a.dev()).week.score).find((k) => !["perla", "zenit", "bongo", "samovar", "bazar", "loto", "pampa", "corsara"].includes(k));
  check("le ore d'ascolto finiscono nel conto della settimana", Boolean(id));
  await a.dev({ week: true });
  const last = (await a.see()).week.last;
  check("la settimana si chiude, e le prime tre incassano", Boolean(last) && last!.place >= 1 && last!.place <= 9 && (last!.place > 3 || (await a.soon((m) => m.credits > cr))), J(last));
}
// ---- due che trasmettono
{
  await b.dev({ credits: 50_000 });
  check("anche l'altra persona apre la sua", (await b.on("open")).ok);
  check("due stazioni non hanno lo stesso nome", !(await b.on("sign", { name: `Prova ${tag}` })).ok);
  const mine = (await a.see()).stations.find((s) => s.player && !s.mine)!;
  check("sulla scala si vede la stazione di chi gioca accanto", Boolean(mine) && mine.week >= 0 && mine.rel === null || Boolean(mine));
  const r = await a.on("rival", { id: mine.id, k: "saluta" });
  check("e la si può salutare in diretta, ma non punzecchiare", r.ok && !(await a.on("rival", { id: mine.id, k: "punge" })).ok && (await b.see()).book.log.some((l) => l.text.includes(`Prova ${tag}`)), r.error);
  check("le stazioni non si mescolano", (await b.see()).discs.length === 3 && !(await b.see()).short && (await b.see()).book.lives === 0);
  await a.dev({ set: J({ power: 3, ring: 0, quiet: false, raid: null, grid: full() }) });
  const d = await a.dev({ air: (await a.see()).city });
  check("nell'Etere della città la stazione c'è davvero", d.air!.some((x) => x.name === `Prova ${tag}`), J(d.air));
  const junk: unknown[] = [null, -1, 1e9, "", "__proto__", [], {}, "c001", NaN];
  let oops = 0;
  for (const cmd of ["sign", "raid", "cell", "fill", "copy", "power", "prudence", "move", "decoy", "lookout", "kit", "relay", "setup", "check", "prepare", "letter", "guest", "disc", "rival", "live", "liveEnd", "liveQuit", "boh"]) for (const x of [junk[Math.floor(Math.random() * junk.length)], junk[Math.floor(Math.random() * junk.length)]]) {
    const r = await b.on(cmd, { id: x, k: x, s: x, g: x, h: x, hours: x, n: x, key: x, angle: x, pid: x, opt: x, name: x === "" ? "" : undefined, freq: x, sigla: x, input: x, drop: x, day: x, from: x });
    if (typeof r.ok !== "boolean") oops += 1;
  }
  check("con dati a caso il server resta in piedi", oops === 0 && (await b.see()).open);
}
// ---- quello che si legge, in inglese
{
  const v = await a.see();
  const seen = new Set<string>([...a.said, ...b.said, ...v.book.log.map((l) => l.text), ...v.letters.flatMap((l) => [l.text, ...l.opts.map((o) => o.label), l.done ?? ""]), ...v.news.map((n) => n.text), ...v.edition.flatMap((n) => [n.text, n.out ?? ""]), ...v.stations.flatMap((s) => [s.line, ...s.acts.map((x) => x.why ?? "")]), v.liveWhy ?? "", v.relayWhy ?? "", v.line ?? ""].filter(Boolean));
  const no = lost(seen);
  check(`${seen.size} frasi viste in gioco, tutte con il loro inglese`, !no.length, `${no.length}: ${no.slice(0, 14).join(" | ")}`);
}

console.log(fails.length ? `\n${fails.length} falliti: ${fails.join("; ")}` : "\ntutto bene");
process.exit(fails.length ? 1 : 0);
