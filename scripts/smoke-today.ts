// La giornata: i propositi (e il loro inglese), la prima pagina di chi arriva, le carte, i propositi mantenuti e pagati,
// la giornata piena, il diario che si volta, note e umori, abitudini, la stanza, e lo stato che resta su disco.
// Uso: scripts/test-all.sh (server e test condividono AETHER_DB)
import { readFileSync } from "node:fs";
import WebSocket from "ws";
import { TRACKS } from "../shared/achievements.ts";
import { AIMS, AIMS_MAX, AIM_GAIN, AREAS, AREA_IDS, FULL_GAIN, MOODS, MOOD_IDS, NOTE_MAX, aimById, tally, type Habits, type Page, type TodayView } from "../shared/today.ts";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { Store } from "../server/db.ts";
import * as TXT from "../server/today-text.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean, why = "") => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || !why ? "" : ` · ${why}`}`);
  if (!ok) fails.push(name);
};

// ---- le regole
{
  check(`${AIMS.length} propositi con nomi e testi diversi, tutti di una cosa che esiste`, AIMS.length >= 70 && new Set(AIMS.map((x) => x.id)).size === AIMS.length && new Set(AIMS.map((x) => x.label)).size === AIMS.length && AIMS.every((x) => AREAS[x.area] && x.n > 0 && x.keys.length));
  check("ogni cosa ha almeno due propositi", AREA_IDS.every((k) => AIMS.filter((x) => x.area === k).length >= 2), AREA_IDS.filter((k) => AIMS.filter((x) => x.area === k).length < 2).join());
  // un proposito che nessuno può contare non si mantiene mai: la sua chiave deve comparire da qualche parte nel server
  const { readdirSync } = await import("node:fs");
  const src = readdirSync(new URL("../server/", import.meta.url)).filter((f) => f.endsWith(".ts") && !f.startsWith("today")).map((f) => readFileSync(new URL(`../server/${f}`, import.meta.url), "utf8")).join("\n");
  const dead = [...new Set(AIMS.flatMap((x) => x.keys))].filter((k) => {
    const [pre, ...rest] = k.split(":");
    const tail = rest.join(":");
    return !src.includes(`"${k}"`) && !src.includes(`\`${k}`) && !(tail && (src.includes(`"${tail}"`) || src.includes(`\`${tail.split(":")[0]}:\${`)) && src.includes(`${pre}:\${`));
  });
  check("ogni proposito conta qualcosa che il server conta davvero", !dead.length, dead.join(" "));
  check("un gruppo di contatori si somma con i suoi pesi", tally({ "mg:grid": 2, "mg:tone": 1, "ag:solve": 1 }, [["mg:*", 2], ["ag:solve", 8]]) === 14);
}
// ---- le frasi: nessun segnaposto dimenticato, e ognuna ha il suo inglese
{
  const all = new Set<string>();
  const walk = (o: unknown) => { if (typeof o === "string") all.add(o); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) if (!["k", "area", "view", "color", "by", "id", "keys", "who", "side"].includes(k)) walk(x); };
  for (const x of [Object.values(TXT), AREAS, AIMS, MOODS]) walk(x);
  for (const x of Object.values(AREAS)) all.add(`Sei ${x.who}.`);
  for (const t of TRACKS.filter((x) => x.key.startsWith("td:"))) walk(t.names), all.add(t.desc);
  const fill = (s: string) => s.replaceAll("{n}", "7").replaceAll("{c}", "Lagos");
  check(`${all.size} frasi della giornata, senza parentesi dimenticate`, all.size > 260 && [...all].every((s) => !/[{}]/.test(fill(s)) && s.trim() === s));
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => "en", setItem() {}, removeItem() {} };
  const i18n = await import("../client/src/i18n.ts");
  i18n.load(JSON.parse(readFileSync(new URL("../client/src/i18n/en.json", import.meta.url), "utf8")));
  const it = /[àèéìòù]|\b(il|lo|gli|una|un|che|di|del|della|nel|con|per|sono|più|mi|ti|chi|ho|hai)\b/i;
  const lost = [...all].map(fill).filter((s) => s !== "Robot" && (i18n.t(s) === s || it.test(i18n.t(s))));
  check("tutte con il loro inglese, intero", i18n.lang === "en" && !lost.length, lost.slice(0, 6).map((s) => `${s} → ${i18n.t(s)}`).join(" | "));
  const mix = ["Proposito mantenuto: Chiudi un caso. +320 CR, +40 XP", "Fra le facce di oggi: Aiko Tanaka, Sven Berg e Omar Haddad.", "Non hai mai provato: Botteghe e sala giochi", "Casa è a Londra. Il tabellone delle partenze cambia ogni pochi minuti.", "La Guardia guarda i log di un sistema", "Etere: si apre più avanti, facendo esperienza."].map((s) => i18n.t(s));
  check("anche le frasi composte escono intere", mix.every((s) => !it.test(s)), mix.join(" | "));
  // le righe che descrivono i sistemi: «Casinò a Stoccolma» deve diventare «Casino in Stockholm», non «a Stoccolma. Casino»
  const { WORLD } = await import("../server/worldgen.ts");
  const bent = WORLD.nodes.map((n) => i18n.t(n.blurb)).filter((y) => /^a |\ba [A-Z]|domicilio|Amministratore|[àèìòù]/.test(y));
  check(`le ${WORLD.nodes.length} descrizioni dei sistemi in inglese`, !bent.length, [...new Set(bent)].slice(0, 4).join(" | "));
}

async function bot(h: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let seq = 0;
  const said: string[] = [];
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle: `${h}_${tag}`, pass: "segreto123", faction })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "auth_ok") r();
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "delta") state = { ...state!, ...m.s } as GameState;
      if (m.t === "toast") said.push((m as { text: string }).text);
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
  const td = (cmd: string, p: Record<string, unknown> = {}) => act("today", { cmd, ...p });
  while (!state) await sleep(50);
  return {
    state: () => state!, act, td, said,
    see: async () => (await td("view")).data as TodayView,
    dev: async (p: Record<string, unknown>) => (await td("dev", p)).data as TodayView,
    diary: async () => (await td("diary")).data as Page[],
    habits: async () => (await td("habits")).data as Habits,
    count: async (k: string, n: number) => { for (let i = 0; i < 40; i += 1) { if ((state!.me.counters[k] ?? 0) === n) return true; await sleep(50); } return false; },
  };
}
const a = await bot("Alba", "red");
const b = await bot("Sera", "blue");

// ---- la prima pagina di chi arriva
{
  const v = await a.see();
  check("chi arriva ha una città, un'ora, un saluto e la stanza", Boolean(v.city && v.hello && v.sky) && v.hour >= 0 && v.hour < 24 && v.abroad === null && v.pages === 0, JSON.stringify({ c: v.city, h: v.hour }));
  check("la prima carta è la guida", v.cards[0]?.id === "guida" && v.cards[0].tone === "urgente", JSON.stringify(v.cards[0]));
  check("a chi arriva non si mostrano schede ancora chiuse", v.cards.every((c) => ["map", "board", "mail"].includes(c.go.view)), v.cards.map((c) => c.go.view).join());
  check("i propositi offerti sono possibili: della propria parte e di schede aperte", v.offer.length > 0 && v.offer.every((id) => aimById.get(id) && aimById.get(id)!.side !== "blue"), v.offer.join());
  const w = await b.see();
  check("e per un blu non ci sono cose da rossi", w.offer.length > 0 && w.offer.every((id) => aimById.get(id)!.side !== "red"), w.offer.join());
}
// ---- con tutto aperto
{
  await a.act("guide", { cmd: "off" });
  await a.act("devGrant", { xp: 5000, credits: 20000 });
  await b.act("guide", { cmd: "off" });
  await b.act("devGrant", { xp: 5000, credits: 20000 });
  await sleep(300);
  await a.dev({});
  const v = await a.see();
  check("con le schede aperte le carte sono tante, e parlano di cose diverse", v.cards.length >= 5 && v.cards.length <= 9 && new Set(v.cards.map((c) => c.area)).size >= 4 && !v.cards.some((c) => c.id === "guida"), v.cards.map((c) => `${c.area}/${c.tone}`).join(" "));
  check("mai più di due carte dello stesso genere", AREA_IDS.every((k) => v.cards.filter((c) => c.area === k).length <= 2));
  check("ogni carta ha titolo, testo, un posto dove andare e una cosa da fare", v.cards.every((c) => c.title && c.text && c.go.view && c.act), JSON.stringify(v.cards.find((c) => !c.title || !c.text)));
  check("c'è una cosa mai provata", v.cards.some((c) => c.tone === "diverso"));
  check("gli appuntamenti stanno nella giornata, in ordine", v.slots.every((s, i) => s.from < 24 && (s.to ?? s.from) > 0 && (!i || s.from >= v.slots[i - 1]!.from)));
}
// ---- i propositi
{
  await a.dev({ offer: ["ripara", "treno", "scatti", "caso", "nastro", "bevuta"] });
  check("un proposito che non è in lista si rifiuta", !(await a.td("aim", { id: "consegna" })).ok && !(await a.td("aim", { id: "boh" })).ok);
  for (const id of ["ripara", "scatti", "caso"]) await a.td("aim", { id });
  let v = await a.see();
  check("se ne scelgono tre", v.aims.length === AIMS_MAX && !(await a.td("aim", { id: "treno" })).ok, JSON.stringify(v.aims));
  await a.td("aim", { id: "caso" });
  check("un proposito si può togliere e cambiare", (await a.see()).aims.length === 2 && (await a.td("aim", { id: "treno" })).ok);
  const c0 = a.state().me.credits;
  await a.dev({ bump: { "ph:shot": 2 } });
  v = await a.see();
  check("a metà strada si vede quanto manca, e non paga", v.aims.find((x) => x.id === "scatti")!.have === 2 && !v.aims.some((x) => x.done));
  await a.dev({ bump: { "ph:shot": 1 } });
  v = await a.see();
  check("mantenuto: segnato, pagato e detto", v.aims.find((x) => x.id === "scatti")!.done && (await a.count("td:aim", 1)) && a.state().me.credits === c0 + AIM_GAIN[1].cr && a.said.some((s) => s.startsWith("Proposito mantenuto: Scatta tre fotografie")), `${a.state().me.credits - c0} ${a.said.join("|")}`);
  await a.dev({ bump: { "ph:shot": 5 } });
  check("si paga una volta sola", (await a.see()).aims.filter((x) => x.done).length === 1 && a.state().me.credits === c0 + AIM_GAIN[1].cr);
  check("quello mantenuto non si toglie", !(await a.td("aim", { id: "scatti" })).ok);
  await a.dev({ bump: { "bn:done": 1 } });
  await a.dev({ bump: { "tr:trip": 1 } });
  v = await a.see();
  check("tre su tre: la giornata è piena e vale di più", v.full && (await a.count("td:full", 1)) && (await a.count("td:mixed", 1)) && a.state().me.credits === c0 + AIM_GAIN[1].cr + AIM_GAIN[2].cr * 2 + FULL_GAIN.cr, String(a.state().me.credits - c0));
  await b.dev({ offer: ["scatti", "bevuta", "nastro"], bump: { "ph:shot": 4 } });
  check("quello che hai già fatto oggi non è un proposito", !(await b.td("aim", { id: "scatti" })).ok);
  const old = (await b.see()).offer.join();
  check("la lista si cambia una volta al giorno", (await b.td("swap")).ok && (await b.see()).offer.join() !== old && !(await b.td("swap")).ok);
}
// ---- il diario
{
  await a.td("mood", { id: "sole" });
  await a.td("mood", { id: null });
  await a.td("mood", { id: "tazza" });
  check("com'è andata si sceglie e si cambia, e conta una volta", (await a.count("td:mood", 1)) && (await a.diary())[0]!.mood === "tazza");
  await a.td("note", { text: "Prima riga.\n\n\n\n\nSeconda riga.\u0007" });
  await a.td("note", { text: "" });
  await a.td("note", { text: "x".repeat(900) });
  check("la nota a mano è corta, pulita e conta una volta al giorno", (await a.diary())[0]!.note.length === NOTE_MAX && (await a.count("td:note", 1)));
  const p = (await a.diary())[0]!;
  check("la pagina di oggi si scrive da sola, con quello che è successo", p.lines.length >= 3 && p.lines.some((s) => /fotografi/.test(s)) && p.title.length > 2 && p.full && p.aims.length === 3 && p.pic !== null && (p.by.foto ?? 0) > 0, JSON.stringify(p.lines));
  await a.dev({ min: 42, turn: true });
  const l = await a.diary();
  check("la notte volta la pagina", l.length === 2 && l[1]!.d === l[0]!.d - 1 && l[1]!.full && l[1]!.min >= 42 && l[1]!.mood === "tazza" && !l[0]!.note && (await a.count("td:page", 1)), JSON.stringify(l.map((x) => [x.d, x.min, x.full])));
  const v = await a.see();
  check("e il giorno nuovo comincia senza propositi", v.aims.length === 0 && v.offer.length > 0 && !v.full && !v.swapped && v.pages === 1);
  check("sulle pagine vecchie si può ancora scrivere", (await a.td("note", { d: l[1]!.d, text: "Col senno di poi." })).ok && (await a.diary())[1]!.note === "Col senno di poi." && !(await a.td("note", { d: 3, text: "?" })).ok);
  for (let i = 0; i < 3; i += 1) await a.dev({ bump: { "ag:chore": 1 + i }, min: 10, turn: true });
  check("le pagine sono in ordine, un giorno per pagina", (await a.diary()).every((x, i, all) => !i || x.d === all[i - 1]!.d - 1));
}
// ---- abitudini, carte e stanza
{
  await a.dev({ bump: { "ag:solve": 6, "ag:chore": 4 } });
  const h = await a.habits();
  const sum = Object.values(h.share).reduce((s, n) => s + n, 0);
  const top = Object.entries(h.share).sort((x, y) => y[1] - x[1])[0]!;
  check("le abitudini dicono come giochi, e fanno cento", Math.abs(sum - 1) < 0.02 && top[0] === "agenzia" && h.who === AREAS.agenzia.who && h.kept === 3 && h.full === 1 && h.days === 4, JSON.stringify(h.share));
  check("e che cosa non hai mai provato", h.never.length > 0 && !h.never.includes("agenzia") && !h.never.includes("foto") && AREA_IDS.length - h.never.length === (a.state().me.counters["td:try"] ?? 0), `${h.never.join()} ${a.state().me.counters["td:try"]}`);
  const l = (await a.dev({ offer: [] }), await a.dev({ turn: true })).offer.map((id) => aimById.get(id)!.area);
  check("i propositi nuovi somigliano a come giochi", l.includes("agenzia"), l.join());
  await a.td("touch", { id: "letto" });
  await a.td("touch", { id: "letto" });
  await a.td("touch", { id: "porta" });
  check("gli oggetti della stanza si contano una volta l'uno", (await a.count("td:spot", 2)) && !(await a.td("touch", { id: "frigo" })).ok);
  const o = await b.habits();
  check("ognuno ha la sua giornata", o.days === 0 && o.kept === 0 && (await b.diary()).length === 1);
  check("un comando che non esiste si rifiuta con garbo", !(await a.td("bah")).ok && MOOD_IDS.length === 8);
}
// ---- resta tutto fra un riavvio e l'altro
{
  const store = new Store(process.env.AETHER_DB!);
  let ok = false;
  for (let i = 0; i < 120 && !ok; i += 1) {
    const s = store.get<{ me: Record<string, { pages: unknown[]; kept: number }> }>("today", "state");
    ok = Object.values(s?.me ?? {}).some((x) => x.pages.length === 5 && x.kept === 3);
    if (!ok) await sleep(500);
  }
  check("diario e propositi finiscono su disco", ok);
}
console.log(fails.length ? `\n${fails.length} prove fallite` : "\nLa giornata: tutto regolare");
process.exit(fails.length ? 1 : 0);
