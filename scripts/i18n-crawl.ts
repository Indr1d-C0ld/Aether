// Giro del gioco in inglese con Chromium senza finestra: un rosso e un blu con un po' di mondo intorno, ogni scheda e
// ogni sottoscheda, una connessione aperta. Raccoglie le frasi italiane rimaste senza traduzione (aetherMissing()
// in client/src/i18n.ts) e, se si dà una cartella, fotografa ogni vista.
// Uso: npm run build, poi
//   AETHER_DEV=1 AETHER_FAST=1 AETHER_DB=/tmp/giro.db AETHER_PORT=7490 node server/main.ts &
//   node scripts/i18n-crawl.ts 7490 mancanti.json [cartella foto [solo queste schede, in inglese: Agency,Repairs]]
import WebSocket from "ws";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { GameState, ServerMsg } from "../shared/types.ts";
import { WORLD } from "../server/worldgen.ts";

const port = process.argv[2] ?? "7490";
const outFile = process.argv[3] ?? "mancanti.json";
const shots = process.argv[4];
const only = process.argv[5]?.split(",") ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
const log = (s: string) => console.log(`· ${s}`);

async function player(handle: string, faction: "red" | "blue") {
  let state: GameState | null = null;
  let token = "";
  let seq = 0;
  const pending = new Map<number, (m: Res) => void>();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise<void>((r) => {
    ws.on("open", () => ws.send(JSON.stringify({ t: "auth", mode: "register", handle, pass: "giro123456", faction, lang: "en" })));
    ws.on("message", (raw) => {
      const m = JSON.parse(String(raw)) as ServerMsg;
      if (m.t === "state") state = { ...m.s, nodes: m.s.nodes ?? state?.nodes ?? [] } as GameState;
      if (m.t === "res") pending.get(m.id)?.(m);
      if (m.t === "auth_ok") (token = m.token), r();
      if (m.t === "auth_err") throw new Error(m.error);
    });
  });
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(70);
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  return { act, token: () => token, state: () => state! };
}

const tag = Math.random().toString(36).slice(2, 5);
const red = await player(`Glossa_${tag}`, "red");
const blue = await player(`Lessico_${tag}`, "blue");
log("attrezzatura e un po' di mondo");
const gear = { xp: 9000, credits: 120000, fame: 30, tools: { proxy: 3, firewall: 3, breaker: 3, monbypass: 3, decrypt: 3, logdel: 3, tracker: 3, wardialer: 3, dict: 3, worm: 3, bdkit: 3 }, hw: { cpu: 5, modem: 5, memory: 5, shield: 4 }, gadget: "microcassette" };
for (const p of [red, blue]) await p.act("devGrant", gear);
for (const region of ["eu", "na", "as"]) {
  await red.act("wardial", { region });
  await sleep(1500);
}
const orgNodes = WORLD.nodes.filter((n) => ["corp", "bank", "telco", "lab", "news"].includes(n.kind) && !n.inner && !n.hidden);
for (const [i, n] of orgNodes.slice(0, 6).entries()) await red.act("world", { cmd: "dev", id: n.id, event: i % 2 ? "sabotaggio" : "furto", times: 2 });
for (const [h, w] of [["Vex", "red"], ["Sentinel", "blue"], ["Ohm", "bbs"]] as const) await red.act("life", { cmd: "force", handle: h, what: w, free: true, heat: 0 });
await red.act("bbs", { cmd: "call", bbs: "sottosuolo" });

// ---------------------------------------------------------------- Chromium
const prof = mkdtempSync(join(tmpdir(), "aether-giro-"));
// GIRO=375x812 per guardare tutto come su un telefono
const [W, H] = (process.env.GIRO ?? "1440x900").split("x").map(Number) as [number, number];
const chrome = spawn("chromium", ["--headless=new", "--remote-debugging-port=9556", `--user-data-dir=${prof}`, `--window-size=${W},${H}`, "--hide-scrollbars", "--mute-audio", "--no-first-run", "about:blank"], { stdio: "ignore" });
let pageWs = "";
for (let i = 0; i < 50 && !pageWs; i += 1) {
  await sleep(200);
  try {
    const list = (await (await fetch("http://127.0.0.1:9556/json")).json()) as { type: string; webSocketDebuggerUrl: string }[];
    pageWs = list.find((x) => x.type === "page")?.webSocketDebuggerUrl ?? "";
  } catch {
    /* non ancora pronto */
  }
}
const cdp = new WebSocket(pageWs);
await new Promise((r) => cdp.on("open", r));
let cid = 0;
const waiting = new Map<number, (v: Record<string, unknown>) => void>();
cdp.on("message", (raw) => {
  const m = JSON.parse(String(raw)) as { id?: number; result?: Record<string, unknown> };
  if (m.id) waiting.get(m.id)?.(m.result ?? {});
});
const send = (method: string, params: Record<string, unknown> = {}) =>
  new Promise<Record<string, unknown>>((r) => {
    const id = ++cid;
    waiting.set(id, r);
    cdp.send(JSON.stringify({ id, method, params }));
  });
const js = async (expr: string) => ((await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result as { value?: unknown } | undefined)?.value;
let n = 0;
async function shot(name: string) {
  if (!shots) return;
  await sleep(300);
  const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
  writeFileSync(join(shots, `${String(++n).padStart(3, "0")}-${name}.jpg`), Buffer.from(String(r.data), "base64"));
}
const missing = new Set<string>();
const collect = async () => {
  for (const s of ((await js(`window.aetherMissing ? window.aetherMissing() : []`)) as string[]) ?? []) missing.add(s);
};

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 768 });
await send("Page.navigate", { url: `http://127.0.0.1:${port}/` });
await sleep(1500);
await js(`localStorage.setItem("aether.lang", "en"); localStorage.setItem("aether.cine", "off"); localStorage.setItem("aether.audio", "off"); true`);
await send("Page.reload");
await sleep(2500);
await shot("access");
await js(`[...document.querySelectorAll(".access .tabs button")].forEach((b) => b.click()); true`);
await collect();

/** Ogni scheda del deck, e dentro ogni gruppo di sottoschede. */
async function tour(who: string) {
  const tabs = Number(await js(`document.querySelectorAll(".nav button").length`));
  for (let i = 0; i < tabs; i += 1) {
    const name = String(await js(`document.querySelectorAll(".nav button")[${i}].textContent.trim().split(/[\\s0-9]/)[0]`));
    if (only && !only.includes(name)) continue;
    await js(`document.querySelectorAll(".nav button")[${i}].click(); window.scrollTo(0, 0); true`);
    await sleep(1100);
    await shot(`${who}-${name}`);
    const groups = Number(await js(`document.querySelectorAll("main .tabs, main .trip-tabs").length`));
    for (let g = 0; g < groups; g += 1) {
      const bs = Number(await js(`document.querySelectorAll("main .tabs, main .trip-tabs")[${g}]?.querySelectorAll("button").length ?? 0`));
      for (let b = 1; b < bs; b += 1) {
        await js(`document.querySelectorAll("main .tabs, main .trip-tabs")[${g}]?.querySelectorAll("button")[${b}]?.click(); true`);
        await sleep(800);
        await shot(`${who}-${name}-${g}${b}`);
        await collect();
      }
      await js(`document.querySelectorAll("main .tabs, main .trip-tabs")[${g}]?.querySelectorAll("button")[0]?.click(); true`);
    }
    await collect();
  }
}

/** Apre una scheda dal suo nome: la prima non è più la mappa. */
const nav = (name: string) => js(`[...document.querySelectorAll(".nav button")].find((b) => b.textContent.trim().startsWith(${JSON.stringify(name)}))?.click(); true`);
/** Preme il primo pulsante libero che comincia così, dentro la scheda aperta. */
const press = async (text: string, root = "main", wait = 700) => {
  const ok = await js(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(root)} + " button")].find((x) => !x.disabled && x.textContent.trim().startsWith(${JSON.stringify(text)})); b?.click(); return Boolean(b); })()`);
  if (!ok) log(`non trovo il pulsante «${text}»`);
  await sleep(wait);
  return Boolean(ok);
};
/** L'agenzia: un caso con tutto dentro, le sue pagine, i minigiochi aperti, la scelta finale e le quattro pratiche. */
async function agency(p: typeof red) {
  type D = { cases: { id: string; p: { who: string; how: string; why: string; cast: string[] } }[]; offers: { id: string }[]; chores: { id: string; kind: string }[] };
  const dev = async (more: Record<string, unknown> = {}) => (await p.act("agency", { cmd: "dev", ...more })).data as D;
  const home = async () => { await js(`[...document.querySelectorAll(".nav button")].find((b) => b.textContent.trim().startsWith("Mail"))?.click(); true`); await sleep(300); await js(`[...document.querySelectorAll(".nav button")].find((b) => b.textContent.trim().startsWith("Agency"))?.click(); true`); await sleep(900); };
  const look = async (name: string) => { await shot(`agenzia-${name}`); if (W < 768) { await js(`document.querySelector(".main").scrollBy(0, ${H - 200}); true`); await shot(`agenzia-${name}-giu`); await js(`document.querySelector(".main").scrollTo(0, 0); true`); } await collect(); };
  for (const [i, kind] of ["furto", "scomparsa", "ricatto", "lettere", "talpa", "truffa", "sabotaggio", "testamento", "ammiratore", "innocente", "fantasma", "doppiavita"].entries()) {
    const o = await dev({ offer: kind, level: 1 + (i % 3), seed: 40 + i, credits: 90_000, fresh: i > 0 });
    if (!(await p.act("agency", { cmd: "take", id: o.offers[0]?.id })).ok) continue;
    const d = (await dev({ all: true, hours: 80, focus: 8, case: undefined })).cases.at(-1)!;
    await home();
    await press("Cases", "main .trip-tabs", 400);
    await js(`document.querySelector("main button.ag-casebtn")?.click(); true`);
    await sleep(700);
    await look(`${kind}-0`);
    for (const t of ["Board", "People", "Leads", "Report"]) if (await press(t, "main .ag-subs", 500)) await look(`${kind}-${t}`);
    if (i < 3) {
      for (const pid of d.p.cast) await p.act("agency", { cmd: "step", case: d.id, pid, step: ["parla", "vicini", "carte"][i], how: "calma" });
      await p.act("agency", { cmd: "link", case: d.id, a: `a:${d.p.who}`, b: `v:${d.p.who}`, rel: "no" });
      await dev({ case: d.id, alarm: 9 });
    }
    await p.act("agency", { cmd: "report", case: d.id, who: i % 4 === 3 ? d.p.cast.find((x) => x !== d.p.who) : d.p.who, how: d.p.how, why: d.p.why });
    await home();
    await look(`${kind}-fine`);
    await js(`document.querySelectorAll("main .ag-fates button")[${i % 3}]?.click(); true`);
    await sleep(700);
    await look(`${kind}-scelta`);
    await p.act("agency", { cmd: "fate", id: "consegna" }), await p.act("agency", { cmd: "fate", id: "scusa" });
  }
  await p.act("agency", { cmd: "cold" });
  for (const kind of ["segui", "finestra", "torcia", "volto"]) {
    const d = await dev({ chore: kind, hours: 80 });
    await p.act("agency", { cmd: "chore", id: d.chores[0]!.id });
    await home();
    await press("Odd jobs", "main .trip-tabs", 700);
    await look(`pratica-${kind}`);
    await p.act("agency", { cmd: "choreEnd", id: d.chores[0]!.id, inputs: [], shots: [], spot: -1, pid: "c000" });
  }
  const pid = "c012";
  await dev({ learn: "c010,c011,c012,c013", red: pid });
  await home();
  for (const t of ["Office", "Cases", "Odd jobs", "Card index", "Tools", "Records"]) if (await press(t, "main .trip-tabs", 700)) { await js(`document.querySelector("main .ag-cards button, main .ag-offers button")?.click(); true`); await sleep(400); await look(`scheda-${t.split(" ")[0]}`); }
}

/** La radio: la soffitta vuota, poi una stazione avviata, con la Guardia alla porta, le sue pagine e una diretta. */
async function onair(p: typeof red) {
  const oa = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("onair", { cmd, ...q }));
  const dev = (q: Record<string, unknown>) => oa("view", { dev: true, ...q });
  const down = async (name: string) => { for (let k = 0; k < 9; k += 1) { await shot(`onda-${name}-${k}`), await collect(); const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollBy(0, ${H - 190}); return m.scrollTop > y + 20; })()`); await sleep(300); if (!more) break; } await js(`document.querySelector(".main").scrollTo(0, 0); true`); };
  await nav("On Air"), await sleep(1200), await down("vuota");
  await press("Go on the air", ".oa", 900);
  const cell = (s: string, g: string) => Array.from({ length: 24 }, () => ({ s, g }));
  await dev({ credits: 90_000, set: JSON.stringify({ power: 3, prudence: 0, grid: { feriale: cell("telefonate", "disco"), festivo: cell("telefonate", "disco") } }), hours: 40 });
  await dev({ set: JSON.stringify({ ring: 100, raid: null, quiet: false }), guard: true });
  await nav("Mail"), await sleep(300), await nav("On Air"), await sleep(900), await down("bussano");
  await oa("raid", { id: "paga" });
  await dev({ set: JSON.stringify({ ring: 40, wishes: [], lived: null }), fresh: true });
  await nav("Mail"), await sleep(300), await nav("On Air"), await sleep(900);
  for (const t of ["Studio", "Schedule", "Newsroom", "Mail", "Records", "Signal", "Stations", "Logbook"]) if (await press(t, ".oa .rf-tabs", 800)) { if (t === "Newsroom") await js(`document.querySelector(".oa-news button")?.click(); true`), await sleep(300); await down(t); }
  await press("Studio", ".oa .rf-tabs"), await press("Go live", ".oa", 900), await down("scaletta");
  await press("Turn on the mic", ".oa", 9000), await shot("onda-diretta"), await collect();
  await press("Put on a long record", ".oa", 700), await collect();
}

/** Il centralino: il quadro, chi chiamare, le voci, la stanza, i registri, una telefonata con la prova, chi ascolta, un turno. */
async function calls(p: typeof red) {
  const ce = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("calls", { cmd, ...q })) as Promise<{ data?: { awake?: string[]; view?: { call: unknown } } }>;
  const dev = (q: Record<string, unknown>) => ce("view", { dev: true, ...q });
  const down = async (name: string) => { for (let k = 0; k < 9; k += 1) { await shot(`filo-${name}-${k}`), await collect(); const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollTop += m.clientHeight * 0.85; return m.scrollTop > y + 4; })()`); await sleep(250); if (!more) break; } await js(`document.querySelector(".main").scrollTop = 0`); };
  const again = async () => { await nav("Mail"), await sleep(300), await nav("Switchboard"), await sleep(900); };
  await nav("Switchboard"), await sleep(1200), await down("vuoto");
  await ce("open");
  await dev({ credits: 90_000, ripe: true }), await again();
  for (const t of ["Board", "Call", "Jobs", "Voices", "Room", "Records"]) if (await press(t, ".ce .rf-tabs", 800)) await down(t.toLowerCase());
  const awake = (await dev({})).data?.awake ?? [];
  for (const id of awake.slice(4, 12)) if ((await ce("dial", { pid: id, mask: "sondaggio", aim: "voce" })).data?.view?.call) break;
  await again(), await down("telefonata");
  await dev({ quiz: true }), await again(), await down("prova");
  await dev({ call: JSON.stringify({ bel: 97, sus: 70 }) }), await ce("ask"), await again(), await down("ottenuto");
  await dev({ beat: "congedo" }), await ce("bye");
  await dev({ tap: 105 }), await again(), await down("ascolto");
  await ce("tap", { id: "cambia" });
  await ce("shift"), await again(), await sleep(4000), await down("turno");
  await ce("shiftQuit"), await again();
}

/** Il tribunale: il corridoio, la bacheca, la giuria, il registro, una causa propria, un'udienza con chi mente, l'arringa, la sentenza. */
async function court(p: typeof red) {
  type H = { stand: { n: number; done: unknown } | null; closing: unknown };
  const tb = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("court", { cmd, ...q })) as Promise<{ data?: { trial?: { stands: { claims: { doc: string | null; vague: string | null }[] }[] }; view?: { own: { id: string } | null; docket: { id: string }[]; hearing: H | null } } }>;
  const down = async (name: string) => { for (let k = 0; k < 9; k += 1) { await shot(`aula-${name}-${k}`), await collect(); const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollTop += m.clientHeight * 0.85; return m.scrollTop > y + 4; })()`); await sleep(250); if (!more) break; } await js(`document.querySelector(".main").scrollTop = 0`); };
  const again = async () => { await nav("Mail"), await sleep(300), await nav("Court"), await sleep(900); };
  await tb("view", { dev: true, credits: 90_000, won: 12 });
  await nav("Court"), await sleep(1200);
  for (const t of ["Hallway", "Board", "Jury", "Records"]) if (await press(t, ".tb .rf-tabs", 800)) await down(t.toLowerCase());
  await tb("duty", { yes: true }), await again(), await press("Jury", ".tb .rf-tabs", 700), await down("votato");
  await tb("view", { dev: true, arrest: true }), await again(), await press("Hallway", ".tb .rf-tabs", 700), await down("arresto");
  await press("Prepare your case", ".tb", 900), await down("causa");
  const own = (await tb("view")).data?.view?.own;
  for (const d of ["elenco", "giurati", "perito"]) await tb("prep", { id: own?.id, do: d });
  await again(), await press("Hallway", ".tb .rf-tabs", 700), await press("Prepare your case", ".tb", 900), await down("preparata");
  await tb("start", { id: own?.id, lawyer: "a02" }), await again(), await down("aula");
  for (let i = 0; i < 20; i += 1) {
    const h = (await tb("view")).data?.view?.hearing;
    if (!h) break;
    if (h.closing) { await again(), await down("arringa"), await tb("closing", { tone: "cuore" }), await tb("closing", { tone: "regole" }), await tb("closing", { tone: "logica" }); continue; }
    if (h.stand!.done) { await tb("next"); continue; }
    const s = (await tb("view", { dev: true })).data!.trial!.stands[h.stand!.n - 1]!, k = s.claims.findIndex((c) => c.doc);
    if (i === 0) await tb("power"), await tb("appeal", { tone: "ironia" });
    if (k < 0) await tb("pass");
    else { if (s.claims[k]!.vague) await tb("press", { i: k }); await tb("object", { i: k, doc: s.claims[k]!.doc }); }
    await again(), await down(`teste${i}`);
  }
  await again(), await down("sentenza"), await tb("close"), await again();
}

/** Le identità: il camerino vuoto, come nasce una persona, il fascicolo, le uscite, un incontro per tipo, i fili rossi, il nome che brucia. */
async function identities(p: typeof red) {
  type V = { list: { id: string }[]; draft: { names: string[]; facts: { topic: string }[]; habits: { id: string }[] }; scene: { beat: { opts: { id: string }[] } } | null; invites: { id: string; job: string | null }[] };
  const id = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("alias", { cmd, ...q })) as Promise<{ data?: { view?: V; pair?: [number, number] } }>;
  const down = async (name: string) => { for (let k = 0; k < 9; k += 1) { await shot(`nomi-${name}-${k}`), await collect(); const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollTop += m.clientHeight * 0.85; return m.scrollTop > y + 4; })()`); await sleep(250); if (!more) break; } await js(`document.querySelector(".main").scrollTop = 0`); };
  const again = async () => { await nav("Mail"), await sleep(300), await nav("Identities"), await sleep(900); };
  const tab = async (t: string) => (await press(t, ".dv .rf-tabs", 800)) && (await down(t.toLowerCase().replaceAll(" ", "")));
  await nav("Identities"), await sleep(1200), await down("vuoto");
  if (await press("Invent a person", ".dv", 900)) await down("nuova");
  await id("view", { dev: true, credits: 90_000 });
  for (const q of ["occhiali", "biondo", "baffi", "gessato", "trench", "camice"]) await id("buy", { id: q });
  const make = async (job: string, trick: string, outfit: string) => { const f = (await id("view")).data!.view!.draft; await id("new", { name: f.names[0], job, trick, outfit, habit: f.habits[0]!.id, facts: Object.fromEntries(f.facts.map((q) => [q.topic, 2])) }); };
  await make("stampa", "occhiali", "trench"), await make("farmacia", "biondo", "camice");
  const x = (await id("view")).data!.view!.list[0]!.id;
  for (const beat of ["fatto", "mestiere", "gesto", "doppio"]) {
    await id("view", { dev: true, fresh: 1, set: '{"scene":null}' }), await id("out", { id: x, place: { fatto: "bar", mestiere: "museo", gesto: "sala", doppio: "stazione" }[beat] }), await id("view", { dev: true, beat });
    await again(), await down(`uscita-${beat}`);
    for (let i = 0; i < 9; i += 1) { const s = (await id("view")).data!.view!.scene; if (!s) break; await id("answer", { opt: s.beat.opts[i % s.beat.opts.length]!.id }); }
    await again(), await down(`fine-${beat}`), await id("close");
  }
  await id("habit", { id: x }), await id("docs", { id: x });
  const { pair } = (await id("view", { dev: true, fresh: 1 })).data!;
  await again();
  for (const t of ["Dressing Room", "File", "Outings", "Two Faces", "Records"]) await tab(t);
  await id("double", { pick: pair }), await again(), await tab("Two Faces"), await id("tell", { how: "avvisa" });
  await id("view", { dev: true, doubt: 900 }), await again(), await tab("File"), await tab("Dressing Room");
  await id("burn", { id: x, how: "sparisci" }), await again(), await tab("Records");
}

/** Il furgone e la rivista: tutte le schede, una guida, una veglia, i tre nel loro piazzale. */
async function van(p: typeof red) {
  const fu = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("van", { cmd, ...q })) as Promise<{ data?: { view?: { roads: { id: string; ferry: boolean; why: string | null }[]; spots: { id: string }[]; jobs: { id: string }[]; stake: { things: { id: string; k: string }[]; knock: { opts: { id: string }[] } | null } | null; card: { opts: { id: string }[] } | null } } }>;
  const lg = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("lone", { cmd, ...q })) as Promise<{ data?: { view?: { issues: { n: number }[]; jobs: { id: string }[]; tales: { id: string }[] } } }>;
  const down = async (name: string) => { for (let k = 0; k < 9; k += 1) { await shot(`furgone-${name}-${k}`), await collect(); const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollTop += m.clientHeight * 0.85; return m.scrollTop > y + 4; })()`); await sleep(250); if (!more) break; } };
  const again = async () => { await nav("Mail"), await sleep(300), await nav("Van"), await sleep(900); };
  await nav("Van"), await sleep(1200), await down("vuoto");
  await fu("open"), await fu("view", { dev: 1, credits: 90_000 });
  for (const id of ["scanner", "bobine", "tele", "camera", "gatto", "fornello"]) await fu("buyMod", { id });
  for (const [id, at] of [["scanner", 0], ["bobine", 1], ["tele", 2]] as const) await fu("place", { id, at });
  await fu("buyVan", { id: "sorbetto" }), await fu("sign", { id: "fiori" });
  const j = (await fu("view")).data?.view?.jobs[0]; if (j) await fu("job", { id: j.id });
  const veglia = async (n: number) => {
    await fu("view", { dev: 1, fresh: 1 });
    const sp = (await fu("view")).data?.view?.spots[0]; if (!sp) return;
    let v = (await fu("stake", { spot: sp.id })).data?.view;
    for (let k = 0; k < n && v?.stake; k += 1) v = (await (v.stake.knock ? fu("knock", { id: v.stake.knock.opts[0]!.id }) : v.stake.things.find((x) => x.k !== "pattuglia") ? fu("take", { id: v.stake.things.find((x) => x.k !== "pattuglia")!.id }) : fu("rest"))).data?.view;
  };
  for (let i = 0; i < 4; i += 1) await veglia(20), await fu("leave");
  for (let i = 0; i < 5; i += 1) { const r = (await fu("view")).data?.view?.roads.find((x) => !x.why); if (r) await fu("easy", { id: r.id }), await sleep(600), await again(), await collect(); const c = (await fu("view")).data?.view?.card; if (c) await fu("card", { id: c.opts[i % c.opts.length]!.id }); }
  await again();
  for (const t of ["Yard", "Roads", "Stakeouts", "Interior", "Body Shop", "Records"]) if (await press(t, ".fg .rf-tabs", 900)) await down(t.toLowerCase());
  await lg("view", { dev: 1, city: "Roma" }), await fu("view", { dev: 1, at: "Roma" });
  if (await press("Magazine", ".fg .rf-tabs", 900)) await down("rivista-prima");
  await lg("knock");
  for (const who of ["l01", "l02", "l03"]) await lg("topic", { who, id: who === "l01" ? "nome" : who === "l02" ? "cucina" : "maglia" });
  await lg("sub"); for (let k = 0; k < 4; k += 1) await lg("view", { dev: 1, press: 1 });
  await lg("sheet"), await lg("dun"), await lg("dun", { way: "astuzia" });
  await again(), await press("Magazine", ".fg .rf-tabs", 900), await down("rivista");
  for (let k = 0; k < 4; k += 1) { if (!(await js(`(() => { const b = document.querySelectorAll(".lg-shelf article.have .btn")[${k}]; b?.click(); return !!b; })()`))) break; await sleep(700), await down(`numero-${k}`), await press("Close the magazine", ".lg", 500); }
  for (const t of ["The three", "Lend a hand", "The books"]) if (await press(t, ".lg-rooms", 700)) await down(t.toLowerCase().replace(/ /g, "-"));
  await veglia(5), await again(), await down("veglia"), await fu("leave");
  const r = (await fu("view")).data?.view?.roads.find((x) => !x.why && !x.ferry);
  if (r) await fu("drive", { id: r.id }), await again(), await down("guida"), await fu("driveQuit");
}

/** La giornata: qualche giorno alle spalle, propositi a metà, e tutta la pagina da cima a fondo. */
async function day(p: typeof red) {
  const td = async (cmd: string, q: Record<string, unknown> = {}) => (await sleep(60), p.act("today", { cmd, ...q }));
  const past: Record<string, number>[] = [{ "a:deliver": 2, logs: 9, "cr:talk": 4, ghost: 1 }, { "cr:met": 2, "cr:meet": 1, "bld:favor": 2, "bld:rest": 1 }, { "ag:solve": 1, "ag:tail": 2, "ag:stake": 1 }, { "tr:trip": 1, "tr:sight": 3, "ph:shot": 5 }, { "bn:done": 3, "arc:play": 4, "sh:deal": 1 }, { "rf:rec": 2, "st:run": 1, "stock:trade": 2, ircmsg: 6 }];
  for (const [i, bump] of past.entries()) await td("dev", { bump, min: 30 + i * 17, hour: 9 + i * 2, mood: ["sole", "luna", "pioggia", "fuoco", "tazza", "cuore"][i], turn: true });
  await td("dev", { offer: ["ripara", "treno", "scatti", "caso", "nastro", "bevuta"], bump: { "ph:shot": 1, "cr:talk": 2 } });
  await td("aim", { id: "scatti" });
  await td("dev", { bump: { "ph:shot": 1 } });
  await nav("Mail");
  await sleep(500);
  await nav("Today");
  await sleep(1500);
  const down = async (name: string) => {
    for (let k = 0; k < 8; k += 1) {
      await shot(`oggi-${name}-${k}`), await collect();
      const more = await js(`(() => { const m = document.querySelector(".main"); const y = m.scrollTop; m.scrollBy(0, ${H - 190}); return m.scrollTop > y + 20; })()`);
      await sleep(350);
      if (!more) break;
    }
    await js(`document.querySelector(".main").scrollTo(0, 0); true`);
  };
  await down("pagina");
  await press("Diary", "main .trip-tabs", 900);
  await down("diario");
  await press("Previous day", "main", 700);
  await shot("oggi-ieri"), await collect();
  await press("Habits", "main .trip-tabs", 900);
  await press("Just mine", "main", 500);
  await down("abitudini");
  await press("All", "main", 400);
}

for (const [who, p] of [["red", red], ["blue", blue]] as const) {
  if (only && who === "blue") break;
  log(`giro: ${who}`);
  await js(`localStorage.setItem("aether.token", ${JSON.stringify(p.token())}); true`);
  await send("Page.reload");
  await sleep(3500);
  if (who === "red" && (!only || only.includes("Today"))) log("la giornata"), await day(p);
  if (who === "red" && (!only || only.includes("Agency"))) log("l'agenzia"), await agency(p);
  if (who === "red" && (!only || only.includes("On"))) log("la radio"), await onair(p);
  if (who === "red" && (!only || only.includes("Sw"))) log("il centralino"), await calls(p);
  if (who === "red" && (!only || only.includes("Court"))) log("il tribunale"), await court(p);
  if (who === "red" && (!only || only.includes("Identities"))) log("le identità"), await identities(p);
  if (who === "red" && (!only || only.includes("Van"))) log("il furgone"), await van(p);
  await tour(who);
  if (only) break;
  // ogni lettera della posta
  const mailTab = Number(await js(`[...document.querySelectorAll(".nav button")].findIndex((b) => b.textContent.trim().startsWith("Mail"))`));
  if (mailTab >= 0) {
    await js(`document.querySelectorAll(".nav button")[${mailTab}].click(); true`);
    await sleep(700);
    const mails = Number(await js(`document.querySelectorAll(".mail-item").length`));
    for (let i = 0; i < mails; i += 1) {
      await js(`document.querySelectorAll(".mail-item")[${i}].click(); true`);
      await sleep(250);
      if (i < 3) await shot(`${who}-mail-${i}`);
      await collect();
    }
  }
  // la mappa con alcune schede di nodi, poi una connessione nella console
  await nav("Map");
  await sleep(700);
  const nodes = Math.min(25, Number(await js(`document.querySelectorAll("button.map-node").length`)));
  for (let i = 0; i < nodes; i += 1) {
    await js(`document.querySelectorAll("button.map-node")[${i}]?.click(); true`);
    await sleep(200);
    await collect();
  }
  await nav("Map");
  await sleep(700);
  await js(`document.querySelector("button.map-node")?.click(); true`);
  await sleep(700);
  await shot(`${who}-nodo`);
  await collect();
  const corp = WORLD.nodes.find((x) => x.kind === "corp" && !x.inner && !x.hidden)!;
  await p.act("devGrant", { cool: true });
  await p.act("connect", { chain: ["r-sable", "r-kiln", corp.id] });
  await sleep(800);
  await nav("Console");
  await sleep(1200);
  await shot(`${who}-console`);
  await collect();
  await p.act("disconnect");
}

chrome.kill();
const list = [...missing].sort();
writeFileSync(outFile, JSON.stringify(list, null, 1));
log(`${list.length} frasi senza traduzione in ${outFile}`);
process.exit(0);
