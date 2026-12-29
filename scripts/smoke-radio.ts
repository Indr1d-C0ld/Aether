// L'etere: i segnali di ogni città e di ogni ora, la registrazione che riesce solo con le manopole giuste, le immagini da
// ricomporre, le copie e a che cosa servono, le reti in tutti i modi, gli aggeggi vicini, la caccia alla volpe, un incarico dal
// permesso al rapporto, la licenza e i collegamenti, i numeri, il dossier, il furgone. Uso: scripts/test-all.sh
import WebSocket from "ws";
import type { GameState, ServerMsg } from "../shared/types.ts";
import {
  ANTS, ANT_IDS, BANDS, BAND_IDS, BATS, BRIDGES, CARDS, DEMODS, DONGLES, DOSSIER_AT, FILTERS, FOX_H, FOX_W, JOBS_DAY, NET_ACTS, NUMBERS, PIC_H, PIC_IDS, PIC_W, REC_MS, REC_N, ROW_MAX, ROW_MIN, RXS, SKINS, airNoise, bearing, bestGain, quality, sigAt, wordOf,
  type Knobs, type Live, type NetRow, type Puzzle, type RadioView,
} from "../shared/radio.ts";
import { PIC_ART } from "../shared/radio-pics.ts";
import { CLONES, DEVICES, EXAM, FLAWS, FOXES, JOB_SIGS, POCKETS, QSO, SIGNALS, VANS, cloneById, type RCtx, type REff, type ROpt } from "../server/radio-text.ts";
import { RESIDENTS, TOWNS } from "../server/crowd-gen.ts";
import { giftById, shopsOf } from "../shared/shops.ts";
import { HUBS } from "../shared/travel.ts";

const port = process.argv[2] ?? "7077";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Res = Extract<ServerMsg, { t: "res" }>;
type Ans = { says: string; gains: string[]; bad: boolean; radio: RadioView; q?: number; title?: string; puzzle?: Puzzle };
const tag = Math.random().toString(36).slice(2, 5).toUpperCase();
const fails: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) fails.push(name);
};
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
  const act = async (a: string, p: Record<string, unknown> = {}) => {
    await sleep(36);
    return new Promise<Res>((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ t: "do", id, a, p }));
    });
  };
  const rf = async (cmd: string, p: Record<string, unknown> = {}) => { const r = await act("radio", { cmd, ...p }); return { ok: r.ok, error: r.error, ...((r.data as Ans) ?? {}) } as Ans & { ok: boolean; error?: string }; };
  const see = async () => (await act("radio", { cmd: "view" })).data as RadioView;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dev = async (p: Record<string, unknown>) => (await act("radio", { cmd: "dev", ...p })).data as any;
  while (!state) await sleep(50);
  return { state: () => state!, act, rf, see, dev };
}

// ---- i contenuti
const opts: [string, ROpt[]][] = [...CLONES, ...DEVICES, ...POCKETS, ...FOXES, ...VANS].map((d) => [d.id, d.opts]);
const effs: REff[] = opts.flatMap(([, l]) => l.flatMap((o) => [o.eff, o.bad ?? {}]));
const texts = [...SIGNALS.flatMap((d) => [d.label, d.hint, ...d.says]), ...opts.flatMap(([, l]) => l.flatMap((o) => [o.label, o.says, o.badly ?? "x"])), ...QSO];
check("ogni segnale ha una banda, una forma e qualcosa da dire", SIGNALS.every((d) => d.band in BANDS && d.demod in DEMODS && FILTERS[d.bw] && d.says.length && (d.w > 0 || d.id === "stazione")) && new Set(SIGNALS.map((d) => d.id)).size === SIGNALS.length);
check("i codici si copiano, gli altri no", SIGNALS.every((d) => (d.kind === "codice") === Boolean(d.clone)) && SIGNALS.every((d) => !d.clone || cloneById.has(d.clone)) && CLONES.every((c) => SIGNALS.some((d) => d.clone === c.id)));
check("le scelte hanno un rischio solo se possono andare male", opts.every(([, l]) => l.length > 0 && l.every((o) => Boolean(o.risk) === Boolean(o.bad) && Boolean(o.bad) === Boolean(o.badly)) && new Set(l.map((o) => o.id)).size === l.length));
check("i regali in palio esistono", effs.every((e) => (e.gift ?? []).every((g) => giftById.has(g))));
check("nei testi solo segnaposto conosciuti", texts.every((t) => (t.match(/\{[^}]*\}/g) ?? []).every((x) => ["{p}", "{o}", "{c}"].includes(x))));
check("{p} solo dove c'è una persona, {o} solo dove c'è un'azienda", SIGNALS.every((d) => (!d.says.join().includes("{p}") || d.who) && (![d.label, ...d.says].join().includes("{o}") || d.org)));
check("ogni difetto ha il suo rimedio", [...DEVICES, ...POCKETS].every((d) => FLAWS[d.flaw]) && ["aperta", "wep", "parola", "fabbrica", "gemella", "tessera", "cimice"].every((f) => FLAWS[f]) && Object.values(FLAWS).every((f) => f.wrong.length === 2 && !f.wrong.includes(f.right)));
check("le figure sono 24 × 20", PIC_IDS.length === 16 && PIC_IDS.every((p) => PIC_ART[p]?.length === PIC_H && PIC_ART[p]!.every((r) => r.length === PIC_W)));
// in ogni città, a ogni ora e a bordo c'è sempre da ascoltare
{
  const thin: string[] = [];
  const reach = new Set<string>();
  const all: RCtx[] = TOWNS.flatMap((t) => [3, 11, 21].map((hour): RCtx => ({ city: t.city, aboard: null, hour, night: hour < 6 || hour >= 20, sky: "sereno", port: false, hub: Boolean(HUBS[t.city]), shops: shopsOf(t.city), orgs: 2, parabola: false })));
  for (const k of ["treno", "nave", "aereo"] as const) for (const hour of [3, 11]) all.push({ city: "Roma", aboard: k, hour, night: hour < 6, sky: "sereno", port: k === "nave", hub: false, shops: [], orgs: 0, parabola: true });
  for (const c of all) for (const b of BAND_IDS) {
    const l = SIGNALS.filter((d) => d.band === b && (!d.fit || d.fit(c)));
    l.forEach((d) => reach.add(d.id));
    if (l.length < 2) thin.push(`${c.city}${c.aboard ?? ""}:${b}`);
  }
  check(`c'è da ascoltare dappertutto${thin.length ? `: ${thin.slice(0, 4).join(" ")}` : ""}`, thin.length === 0);
  // le stazioni senza licenza ci sono solo quando qualcuno trasmette: le mette server/onair.ts
  const wild = SIGNALS.filter((d) => d.id !== "stazione");
  check(`ogni segnale compare da qualche parte (${reach.size}/${wild.length})`, wild.every((d) => reach.has(d.id)));
}
// ---- la registrazione
const perfect = (s: Live, start: number) => ({ knobs: { band: s.band, f: s.f, filter: s.bw, demod: s.demod, gain: bestGain(s.p) } satisfies Knobs, track: Array.from({ length: REC_N }, (_, i) => sigAt(s, start + (i * REC_MS) / REC_N).f) });
{
  const base = { rx: 0, ant: "stilo" as const };
  const top = { rx: 3, ant: "discone" as const };
  const mk = (motion: Live["motion"], over: Partial<Live> = {}): Live => ({ key: "x", band: "vhf", demod: "fm", bw: 1, motion, f: 0.5, p: 0.6, seed: 4242, name: null, ...over });
  const at = 1_800_000_000_000;
  const q = (s: Live, k: Partial<Knobs> = {}, gear: { rx: number; ant: "stilo" | "discone" } = top, still = false) => { const g = perfect(s, at); return quality(s, { ...g.knobs, ...k }, still ? Array(REC_N).fill(s.f) : g.track, at, gear, 1) ?? 0; };
  check("con le manopole giuste viene pulita, con quelle sbagliate no", q(mk("fisso")) >= 95 && q(mk("fisso"), { demod: "am" }) < 50 && q(mk("fisso"), { filter: 2 }) < q(mk("fisso")) && q(mk("fisso"), { gain: 1 }) < q(mk("fisso")));
  const far = Array.from({ length: 20 }, (_, i) => quality(mk("deriva"), perfect(mk("deriva"), at).knobs, Array(REC_N).fill(0.5), at + i * 1000, top, 1) ?? 0);
  check("chi si muove va inseguito", q(mk("deriva")) >= 95 && Math.min(...far) < 40 && q(mk("salti")) >= 95 && quality(mk("salti"), perfect(mk("salti"), at).knobs, Array(REC_N).fill(0.5), at + 3000, top, 1)! < 80);
  check("l'attrezzatura di partenza basta per leggere, non per la qualità migliore", q(mk("fisso"), {}, base) >= 55 && q(mk("fisso"), {}, base) < 80);
  check("il temporale disturba le onde corte", airNoise("corte", "temporale", true) < airNoise("corte", "sereno", true) && airNoise("alta", "pioggia", true) < 1 && airNoise("vhf", "temporale", false) === 1);
  check("i gradi della bussola", Math.round(bearing(2, 2, 2, 0)) === 0 && Math.round(bearing(2, 2, 5, 2)) === 90 && Math.round(bearing(2, 2, 2, 5)) === 180 && Math.round(bearing(2, 2, 0, 2)) === 270);
  check("la parola d'ordine nei quattro stili", wordOf("gatto", "12", 0) === "gatto12" && wordOf("gatto", "12", 1) === "Gatto12" && wordOf("gatto", "12", 2) === "GATTO12" && wordOf("gatto", "12", 3) === "g4tt012");
}

type Bot = Awaited<ReturnType<typeof bot>>;
const goTo = async (a: Bot, city: string) => { await a.act("travel", { cmd: "dev", at: city }); return a.see(); };
const recBy = async (a: Bot, s: Live, over: Record<string, unknown> = {}) => { const start = Date.now() - REC_MS - 200; const g = perfect(s, start); return a.rf("rec", { ...g.knobs, track: g.track, start, ...over }); };
const a = await bot("Antenna", "blue");
await a.dev({ reset: true, credits: 60_000, charge: 60 });
let v = await goTo(a, "Roma");
check("il ricevitore di partenza", v.gear.ant === "stilo" && v.gear.rx === 0 && v.blanks === 2 && v.charge > 50 && v.city === "Roma" && !v.aboard);
check("ogni banda ha i suoi segnali, tutti sconosciuti", BAND_IDS.every((b) => v.signals.filter((s) => s.band === b).length >= 2) && v.signals.every((s) => s.name === null && s.f > 0 && s.f < 1));
check("i segnali non si pestano i piedi", BAND_IDS.every((b) => { const l = v.signals.filter((s) => s.band === b).map((s) => s.f).sort((x, y) => x - y); return l.every((f, i) => !i || f - l[i - 1]! > 0.1); }));
check("la stazione dei numeri c'è sempre", v.signals.some((s) => s.band === "corte" && s.key.startsWith("numeri@")));
const b = await bot("Orecchio", "red");
await b.dev({ credits: 100 });
await b.act("travel", { cmd: "dev", at: "Roma" });
check("due persone nella stessa città sentono la stessa aria", JSON.stringify((await b.see()).signals.map((s) => [s.key, s.f])) === JSON.stringify(v.signals.map((s) => [s.key, s.f])));

// registrare davvero: si insegue il segnale e si manda la traccia
const recOf = (s: Live, over: Record<string, unknown> = {}) => recBy(a, s, over);
await a.dev({ gear: { rx: 2, bat: 2, ant: "discone", ants: ["stilo", "discone"] }, charge: 180 });
{
  let r = await a.rf("rec", { band: "vhf", demod: "fm", track: [0.5], start: Date.now() });
  check("una registrazione a metà non vale", !r.ok);
  // i segnali del mondo cambiano a ogni avvio: a volte uno sta proprio lì, e si prende: allora si prova un po' più in là
  for (const f of [0.001, 0.999, 0.08, 0.92, 0.31, 0.69]) {
    r = await a.rf("rec", { band: "vhf", demod: "fm", filter: 1, gain: 0.5, track: Array(REC_N).fill(f), start: Date.now() - 5000 });
    if (!r.ok || (r.bad && r.says.includes("niente"))) break;
  }
  check("dove non c'è niente si sente niente", r.ok && r.bad && r.says.includes("niente"));
  const s = v.signals.find((x) => x.band === "vhf" && x.motion !== "raffiche") ?? v.signals.find((x) => x.motion === "fisso" || x.motion === "pendolo")!;
  r = await recOf(s, { demod: s.demod === "fm" ? "dati" : "fm" });
  check("il demodulatore sbagliato si riconosce dal consiglio", r.ok && r.says.includes("demodulatore"));
  const xp = a.state().me.xp;
  let got = 0;
  for (const q of v.signals.filter((x) => x.band !== "vicino")) {
    r = await recOf(q);
    if (r.ok && !r.bad && (r.q ?? 0) >= 50) got += 1;
  }
  await sleep(150);
  check(`una giornata di ascolto riempie il diario (${got})`, got >= 8 && Object.keys(r.radio.seen).length >= 8 && a.state().me.xp > xp);
  check("i segnali già presi hanno un nome", r.radio.signals.filter((x) => x.name).length >= 8);
  const again = v.signals.find((x) => r.radio.heard[x.key] !== undefined && r.radio.heard[x.key]! >= 50 && x.motion !== "raffiche")!;
  const z = await recOf(again);
  check("la stessa voce due volte non dice niente di nuovo", z.ok && !z.gains.some((g) => g.startsWith("segnale nuovo")));
}
// ---- il resto, ogni parte con chi la gioca: vanno avanti tutte insieme
const parts: Record<string, (a: Bot, go: (city: string) => Promise<RadioView>) => Promise<void>> = {
  // tutti i segnali, uno per uno
  async segnali(a, go) {
    const bad: string[] = [];
    for (const d of [...SIGNALS, JOB_SIGS.codice, JOB_SIGS.cimice]) {
      const r = (await a.dev({ sig: d.id, q: 90, charge: 180 })).got as Ans;
      if (!r?.says || /\{|undefined|null/.test(r.says + r.gains.join())) bad.push(d.id);
    }
    check(`tutti i segnali hanno una conseguenza sensata${bad.length ? `: ${bad.join(" ")}` : ""}`, bad.length === 0);
    const low = (await a.dev({ sig: "taxi", q: 30 })).got as Ans;
    check("una registrazione disturbata non rivela segreti", low.gains.length === 0);
  },
  // le immagini
  async immagini(a, go) {
    let v: RadioView;
    await a.dev({ reset: true, charge: 60 });
    let solved = 0;
    let tight = 0;
    let tried = 0;
    const seen = new Set<string>();
    for (let i = 0; i < 24 && solved < 16; i += 1) {
      await a.dev({ sig: "satmeteo", q: i % 2 ? 90 : 60 });
      v = await a.see();
      const t = v.tapes.find((x) => x.kind === "immagine" && !x.done)!;
      let r = await a.rf("decode", { tape: t.id });
      const p = r.puzzle!;
      // chi guarda allinea le righe: la larghezza giusta è quella dove una riga somiglia di più alla successiva
      const score = (w: number) => { let same = 0; let n = 0; for (let y = 0; y + 1 < p.rows; y += 1) for (let x = 0; x < w; x += 1) { const [q1, q2] = [p.bits[y * w + x], p.bits[(y + 1) * w + x]]; if (q1 === undefined || q2 === undefined) continue; n += 1; if (q1 === q2) same += 1; } return same / n; };
      const best = Array.from({ length: ROW_MAX - ROW_MIN + 1 }, (_, k) => ROW_MIN + k).sort((x, y) => score(y) - score(x))[0]!;
      if (p.bits.length % best === 0 && p.bits.length / p.rows === best) tight += 1;
      const x0 = Math.floor((best - PIC_W) / 2);
      const like = (id: string) => { let k = 0; for (let y = 0; y < PIC_H; y += 1) for (let x = 0; x < PIC_W; x += 1) if ((p.bits[y * best + x0 + x] === "1") === (PIC_ART[id]![y]![x] === "#")) k += 1; return k; };
      tried += 1;
      const pic = [...p.opts].sort((x, y) => like(y) - like(x))[0]!;
      if (i === 0) {
        r = await a.rf("decode", { tape: t.id, width: best === ROW_MIN ? best + 1 : best - 1, pic });
        check("con le righe storte non vale", r.ok && r.bad && r.puzzle!.tries === 2);
      }
      r = await a.rf("decode", { tape: t.id, width: best, pic });
      if (r.ok && !r.bad) (solved += 1), seen.add(pic);
    }
    v = await a.see();
    check(`le sedici immagini si ricompongono guardandole (${solved} su ${tried}, righe ${tight})`, solved === 16 && tried <= 20 && seen.size === 16 && v.pics.length === 16);
  },
  // le copie
  async copie(a, go) {
    let v: RadioView;
    const bad: string[] = [];
    for (const c of CLONES) for (const o of c.opts) for (const luck of o.risk ? [0.99, 0.001] : [0.99]) {
      const d = SIGNALS.find((x) => x.clone === c.id)!;
      await a.dev({ blanks: 3, credits: 5000 });
      await a.dev({ sig: d.id, q: 90 });
      v = await a.see();
      let t = v.tapes.find((x) => x.sig === d.id && !x.done)!;
      if (d.roll) {
        const early = await a.rf("clone", { id: t.id });
        if (early.ok) bad.push(`${c.id}: copiato con una registrazione sola`);
        await a.dev({ sig: d.id, q: 90 });
        t = (await a.see()).tapes.find((x) => x.id === t.id)!;
      }
      let r = await a.rf("clone", { id: t.id });
      const k = r.radio?.clones.at(-1);
      if (!r.ok || !k) { bad.push(`${c.id}: ${r.error}`); continue; }
      if (/\{/.test(k.label + k.text)) bad.push(`${c.id}: segnaposto`);
      await a.dev({ luck });
      r = await a.rf("use", { id: k.id, opt: o.id });
      if (!r.ok || r.bad !== (luck < 0.5) || /\{|undefined/.test(r.says + r.gains.join())) bad.push(`${c.id}/${o.id}: ${r.error ?? r.says}`);
      while ((v = await a.see()).clones.length) { const l = v.clones[0]!; await a.dev({ luck: 0.99 }); await a.rf("use", { id: l.id, opt: l.opts[0]!.id }); }
      await a.act("travel", { cmd: "dev", heat: 0 });
    }
    check(`tutte le copie, in tutti i modi${bad.length ? `: ${bad.slice(0, 4).join(" | ")}` : ""}`, bad.length === 0);
    v = await a.see();
    check("la tessera copiata vale un treno", v.pass);
    await a.act("travel", { cmd: "dev", at: "Roma" });
    await a.dev({ credits: 1000 });
    const desk = (await a.act("travel", { cmd: "view" })).data as { board: { id: string; kind: string; stops: { city: string }[] }[] };
    const tr = desk.board.find((x) => x.kind === "treno")!;
  const r = await a.act("travel", { cmd: "go", dep: tr.id, to: tr.stops[0]!.city, cls: "seconda" });
    await sleep(120);
    check(`e si consuma partendo${r.error ? `: ${r.error}` : ` (${a.state().me.credits})`}`, r.ok && a.state().me.credits === 1000 && !(await a.see()).pass);
    // a bordo: altra aria
    v = await a.see();
    check("a bordo si sente altro", v.aboard === "treno" && v.signals.length >= 10 && v.nets.some((n) => n.kind === "bordo") && v.offers.length === 0);
    let s = await a.rf("scan");
    check("dal finestrino si contano le reti", s.ok && s.radio.book.drive > 0 && !(await a.rf("scan")).ok);
    s = await a.rf("fox", { what: "via" });
    check("la caccia si fa a piedi", !s.ok);
    await go("Roma");
  },
  // le reti
  async reti(a, go) {
    let v: RadioView;
    await a.dev({ reset: true, credits: 90_000, gear: { card: 2, bat: 2 }, charge: 180 });
    const secs = new Map<string, NetRow>();
    const ways = new Set<string>();
    const kinds = new Set<string>();
    const bad: string[] = [];
    let words = 0;
    let played = 0;
    for (const t of TOWNS) {
      v = await go(t.city);
      for (const n of v.nets) {
        kinds.add(n.kind);
        if (/\{|undefined/.test(String(n.owner))) bad.push(n.ssid);
        if (!secs.has(n.sec)) secs.set(n.sec, n);
        for (const w of n.acts) {
          if (w.why || (ways.has(`${n.sec}:${w.id}`) && w.id !== "fabbrica")) continue;
          await a.dev({ charge: 180, expo: 0, luck: 0.01 });
          await a.act("travel", { cmd: "dev", heat: 0 });
          const r = await a.rf("net", { key: n.key, act: w.id });
          if (!r.ok) bad.push(`${n.sec}/${w.id}: ${r.error}`);
          else ways.add(`${n.sec}:${w.id}`);
          const z = r.radio?.nets.find((x) => x.key === n.key);
          if (z?.inside || z?.hs) break;
        }
      }
      // la parola d'ordine: si ragiona sulle tre parti
      v = await a.see();
      const h = v.nets.find((n) => (n.sec === "wpa" || n.sec === "wpa2" || n.sec === "azienda") && !n.inside);
      if (h && played < 24) {
        await a.dev({ hs: h.key, charge: 180 });
        let d = (await a.see()).nets.find((n) => n.key === h.key)?.dict;
        played += 1;
        const known = { r: -1, a: -1, s: -1 };
        const out = { r: new Set<number>(), a: new Set<number>(), s: new Set<number>() };
        const next = (k: "r" | "a" | "s", n: number) => (known[k] >= 0 ? known[k] : Array.from({ length: n }, (_, i) => i).find((i) => !out[k].has(i))!);
        while (d) {
          const g = { r: next("r", d.roots.length), a: next("a", d.adds.length), s: next("s", 4) };
          const r = await a.rf("word", { key: h.key, ...g });
          if (!r.ok) { bad.push(r.error!); break; }
          const row = r.radio.nets.find((n) => n.key === h.key)!;
          if (row.inside) { words += 1; break; }
          d = row.dict;
          const ok = d?.past.at(-1)?.ok;
          if (ok) (["r", "a", "s"] as const).forEach((k, i) => (ok[i] ? (known[k] = g[k]) : out[k].add(g[k])));
        }
      }
      if (ways.size >= 15 && played >= 24 && secs.size === 6) break;
    }
    check(`reti di ogni genere: ${[...secs.keys()].join(" ")} · ${[...kinds].join(" ")}`, secs.size === 6 && kinds.size === 4);
    check(`tutte le strade per entrare (${ways.size})`, Object.keys(NET_ACTS).every((k) => k === "chiedi" || [...ways].some((w) => w.endsWith(`:${k}`))));
    check(`ragionando si indovina quasi sempre (${words}/${played})`, words / played > 0.8);
    check(`nessuna stranezza nelle reti${bad.length ? `: ${[...new Set(bad)].slice(0, 4).join(" | ")}` : ""}`, bad.length === 0);
    // avvisare, i ponti, chiedere per favore
    v = await go("Milano");
    const n = v.nets.find((x) => x.kind === "bottega")!;
    await a.dev({ inside: n.key, charge: 180 });
    let r = await a.rf("tell", { key: n.key });
    check("raccontare il difetto a chi ci lavora", r.ok && r.gains.some((g) => g.startsWith("etica")) && !(await a.rf("tell", { key: n.key })).ok);
    let up = 0;
    for (const x of v.nets) { await a.dev({ inside: x.key, charge: 180, expo: 0 }); if ((await a.rf("bridge", { key: x.key })).ok) up += 1; }
    check(`al massimo ${BRIDGES} ponti`, up === BRIDGES && (await a.see()).bridges.length === BRIDGES);
    const o = (await a.see()).nets.find((x) => x.kind === "ufficio");
    if (o) {
      await a.dev({ hs: o.key });
      check("l'ufficio ha una rete per il personale", o.sec === "azienda" && Boolean(o.owner));
    }
    v = await a.see();
    const home = v.nets.find((x) => x.acts.some((w) => w.id === "chiedi"));
    check("a chi non si conosce non si chiede", !home || home.acts.find((w) => w.id === "chiedi")!.why !== null || Boolean(home.who));
  },
  // dentro le reti: gli apparecchi, uno per uno, in tutti i modi
  async apparecchi(a, go) {
    await a.dev({ gear: { card: 2 }, charge: 180, credits: 50_000 });
    const done = new Set<string>();
    const bad: string[] = [];
    const want = DEVICES.reduce((n, d) => n + d.opts.reduce((m, o) => m + (o.risk ? 2 : 1), 0), 0);
    for (const t of TOWNS) {
      const v = await go(t.city);
      // dentro: gli apparecchi, tutti e in tutti i modi
      for (const n of v.nets) {
        const view = (await a.dev({ inside: n.key })).me && (await a.see()).nets.find((x) => x.key === n.key);
        if (!view) continue;
        for (const x of view.devs) for (const o of x.opts) for (const luck of o.risk ? [0.99, 0.001] : [0.99]) {
          const k = `${x.id}/${o.id}/${luck}`;
          if (done.has(k)) continue;
          await a.dev({ inside: n.key, luck, charge: 180, expo: 0, credits: 9000 });
          await a.act("travel", { cmd: "dev", heat: 0 });
          const r = await a.rf("device", { key: n.key, dev: x.id, opt: o.id });
          done.add(k);
          if (!r.ok || r.bad !== (luck < 0.5) || /\{|undefined/.test(r.says + r.gains.join())) bad.push(`${k}: ${r.error ?? r.says}`);
        }
      }
      if (done.size >= want) break;
    }
    check(`gli apparecchi, tutti e in tutti i modi (${done.size}/${want})`, done.size === want);
    check(`nessuna stranezza negli apparecchi${bad.length ? `: ${[...new Set(bad)].slice(0, 4).join(" | ")}` : ""}`, bad.length === 0);
  },
  // gli aggeggi vicini
  async vicini(a, go) {
    let v: RadioView;
    await a.dev({ gear: { dongle: 2 }, charge: 180, credits: 50_000 });
    const done = new Set<string>();
    const bad: string[] = [];
    const want = POCKETS.reduce((n, d) => n + d.opts.length, 0);
    let paired = 0;
    let least = 99;
    const twins: string[] = [];
    let passing = 0;
    for (const t of [...TOWNS, ...TOWNS]) {
      v = await go(t.city);
      least = Math.min(least, v.nearby.length);
      passing += v.nearby.filter((x) => !x.who && !x.job).length;
      if (new Set(v.nearby.map((x) => x.name)).size !== v.nearby.length) twins.push(`${t.city}: ${v.nearby.map((x) => x.name).join(", ")}`);
      for (const n of v.nearby) {
        if (/\{|undefined/.test(n.name + n.label)) bad.push(n.name);
        const def = POCKETS.find((d) => d.id === n.kind)!;
        if (def.opts.every((o) => done.has(`${n.kind}/${o.id}`))) continue;
        if (paired < 6) {
          await a.dev({ charge: 180, expo: 0 });
          let r = await a.rf("pair", { key: n.key });
          if (!r.ok) { if (!r.error!.includes("già")) bad.push(r.error!); continue; }
          const seq = r.radio.hop!.seq;
          r = await a.rf("hop", { seq });
          if (r.ok && !r.bad) paired += 1;
          else bad.push(`abbinamento: ${r.error ?? r.says}`);
        }
        for (const o of def.opts) {
          if (done.has(`${n.kind}/${o.id}`)) continue;
          await a.dev({ paired: n.key, luck: 0.99, expo: 0 });
          const r = await a.rf("pocket", { key: n.key, opt: o.id });
          if (!r.ok || /\{|undefined/.test(r.says + r.gains.join())) bad.push(`${n.kind}/${o.id}: ${r.error ?? r.says}`);
          else done.add(`${n.kind}/${o.id}`);
        }
      }
      if (done.size === want) break;
    }
    check(`gli aggeggi della gente, tutti (${done.size}/${want})${bad.length ? `: ${bad.slice(0, 3).join(" | ")}` : ""}`, done.size >= want - 2 && bad.length === 0);
    check(`in giro c'è sempre qualcuno, anche di passaggio (almeno ${least}, ${passing} passanti)`, least >= 1 && passing > 0);
    check(`due aggeggi vicini non hanno mai lo stesso nome${twins.length ? `: ${twins[0]}` : ""}`, !twins.length);
    v = await a.see();
    const n = v.nearby.find((x) => !x.paired && !x.shut);
    if (n) {
      await a.dev({ gear: { dongle: 0 } });
      let r = await a.rf("pair", { key: n.key });
      r = r.ok ? await a.rf("hop", { seq: r.radio.hop!.seq.map((x) => (x + 1) % 8) }) : r;
      check("chi sbaglia i salti fa insospettire l'aggeggio", !r.ok || (r.bad && !(await a.rf("pair", { key: n.key })).ok));
    }
  },
  // la caccia alla volpe
  async volpe(a, go) {
    let found = 0;
    const kinds = new Set<string>();
    const bad: string[] = [];
    await a.dev({ gear: { ants: ["stilo", "direttiva"], ant: "direttiva" } });
    for (const t of TOWNS.slice(0, 26)) {
      await go(t.city);
      await a.dev({ fresh: true, charge: 180, credits: 5000 });
      let r = await a.rf("fox", { what: "via" });
      if (!r.ok) { bad.push(r.error!); continue; }
      for (const [x, y] of [[0, 0], [FOX_W - 1, 0], [0, FOX_H - 1], [FOX_W - 1, FOX_H - 1], [5, 3]] as const) r = await a.rf("fox", { what: "punta", x, y });
      const f = r.radio.fox!;
      // il punto dove le direzioni si incrociano meglio
      let best = { x: 0, y: 0, k: 1e9 };
      for (let y = 0; y < FOX_H; y += 1) for (let x = 0; x < FOX_W; x += 1) {
        let k = 0;
        for (const q of f.fixes) { if (q.deg < 0) { k += Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) * 90; continue; } if (q.x === x && q.y === y) { k += 360; continue; } const d = Math.abs(bearing(q.x, q.y, x, y) - q.deg); k += Math.min(d, 360 - d) ** 2; }
        if (k < best.k) best = { x, y, k };
      }
      r = await a.rf("fox", { what: "cerca", x: best.x, y: best.y });
      if (r.ok && !r.bad) {
        found += 1;
        const c = r.radio.fox!.choice!;
        kinds.add(r.radio.fox!.id);
        r = await a.rf("fox", { what: "scelta", opt: c.opts[found % 2]!.id });
        if (!r.ok || /\{|undefined/.test(r.says + r.gains.join())) bad.push(r.error ?? r.says);
      }
      if ((await a.rf("fox", { what: "via" })).ok) bad.push("due cacce nello stesso giorno");
    }
    check(`incrociando le direzioni si trova (${found}/26, storie ${kinds.size})${bad.length ? `: ${bad[0]}` : ""}`, found >= 20 && kinds.size >= 4 && bad.length === 0);
  },
  // gli incarichi
  async incarichi(a, go) {
    let v: RadioView;
    await a.dev({ gear: { card: 2, dongle: 2, rx: 2 }, rep: 0 });
    const kinds = new Set<string>();
    const rules = new Set<string>();
    const bad: string[] = [];
    let full = 0;
    for (const t of TOWNS.slice(0, 14)) {
      v = await go(t.city);
      await a.dev({ fresh: true, charge: 180, credits: 1000, expo: 0, rep: 0 });
      v = await a.see();
      if (v.offers.length < JOBS_DAY - 1) bad.push(`${t.city}: solo ${v.offers.length} offerte`);
      const j = v.offers.find((o) => o.tasks.some((x) => !kinds.has(x.kind))) ?? v.offers[0]!;
      rules.add(j.rule);
      let r = await a.rf("job", { id: j.id });
      if (!r.ok) { bad.push(r.error!); continue; }
      if ((await a.rf("job", { id: v.offers[1]!.id })).ok) bad.push("due incarichi insieme");
      const n = r.radio.nets.find((x) => x.job)!;
      for (const x of j.tasks) {
        kinds.add(x.kind);
        if (x.kind === "rete") {
          await a.dev({ charge: 180, luck: 0.01 });
          const net = (await a.see()).nets.find((q) => q.job)!;
          const way = net.sec === "aperta" ? "entra" : net.sec === "wep" ? "ascolta" : "stretta";
          for (let i = 0; i < 4; i += 1) { await a.dev({ charge: 180, luck: 0.01 }); await a.rf("net", { key: n.key, act: way }); }
          for (let tries = 0; tries < 6; tries += 1) {
            const me = (await a.dev({ charge: 180 })).nets.find((q: { key: string }) => q.key === n.key);
            const d = (await a.see()).nets.find((q) => q.job)!.dict;
            if (!d) break;
            r = await a.rf("word", { key: n.key, r: d.roots.indexOf(me.root), a: d.adds.indexOf(me.add), s: me.style });
            break;
          }
        }
        if (x.kind === "mappa") {
          const net = (await a.see()).nets.find((q) => q.job)!;
          for (const q of net.devs.slice(0, 2)) await a.dev({ charge: 180, luck: 0.99, credits: 5000 }), await a.rf("device", { key: n.key, dev: q.id, opt: q.opts[0]!.id });
        }
        if (x.kind === "codice" || x.kind === "cimice") {
          const s = (await a.see()).signals.find((q) => q.job && q.key.startsWith(x.kind === "codice" ? "provino" : "cimice"))!;
          if (!s) bad.push(`${x.kind} senza segnale`);
          else await a.dev({ gear: { ant: "stilo" }, charge: 180 }), (r = await recBy(a, s)), r.bad && bad.push(`${x.kind}: ${r.says}`);
        }
        if (x.kind === "vicino") {
          const d = (await a.see()).nearby.find((q) => q.job)!;
          r = await a.rf("pair", { key: d.key });
          if (r.ok) r = await a.rf("hop", { seq: r.radio.hop!.seq });
        }
      }
      v = await a.see();
      const open = v.job!.tasks.filter((x) => !x.done);
      if (open.length) bad.push(`${t.city}: ${open.map((x) => x.kind).join()} non fatti`);
      if (/\{|undefined/.test([v.job!.what, v.job!.client, ...v.job!.tasks.map((x) => x.text), ...v.quiz!.flatMap((q) => [q.title, ...q.opts])].join())) bad.push(`${t.city}: testi`);
      const key = (await a.dev({})).quiz as number[];
      const cr = (await a.dev({ credits: 1000 })).me && 1000;
      const ans = Object.fromEntries(v.quiz!.map((q, i) => [q.id, t === TOWNS[0] ? (key[i]! + 1) % 3 : key[i]!]));
      r = await a.rf("report", { ans });
      for (let i = 0; i < 50 && a.state().me.credits <= cr; i += 1) await sleep(60);
      if (!r.ok || a.state().me.credits <= cr) bad.push(`rapporto: ${r.error}`);
      if (t === TOWNS[0] && !r.bad) bad.push("tutto sbagliato e nessuno se n'è accorto");
      if (r.gains?.some((g) => g.startsWith("reputazione +10"))) full += 1;
    }
    check(`gli incarichi, dal permesso al rapporto (${[...kinds].join(" ")}; perfetti ${full})${bad.length ? `: ${bad.slice(0, 3).join(" | ")}` : ""}`, kinds.size === 5 && rules.size === 3 && full >= 12 && bad.length === 0);
    // chi infrange la regola
    let broken = false;
    for (const t of TOWNS.slice(14, 60)) {
      v = await go(t.city);
      await a.dev({ fresh: true, charge: 180, expo: 0 });
      const j = (await a.see()).offers.find((o) => o.rule === "vicini");
      if (!j) continue;
      let r = await a.rf("job", { id: j.id });
      const other = r.radio.nets.find((x) => !x.job && x.acts.some((w) => !w.why))!;
      r = await a.rf("net", { key: other.key, act: other.acts.find((w) => !w.why)!.id });
      broken = Boolean(r.radio.job?.broken);
      await a.dev({ late: true });
      broken &&= !(await a.see()).job;
      break;
    }
    check("chi tocca le reti degli altri infrange la regola, e un incarico scade", broken);
  },
  // la licenza, i collegamenti, i numeri, il dossier, il furgone
  async licenza(a, go) {
    let v = await a.see();
    await a.dev({ reset: true, credits: 90_000 });
    await go("Tokyo");
    let r = await a.rf("cq");
    check("senza licenza non si trasmette", !r.ok);
    r = await a.rf("exam");
    check("l'esame ha cinque domande", r.ok && r.radio.exam?.length === 5 && EXAM.length >= 15);
    let key = (await a.dev({})).exam as number[];
    r = await a.rf("exam", { ans: key.map((k) => (k + 1) % 3) });
    check("chi sbaglia tutto torna più tardi", r.ok && r.bad && !r.radio.call && !(await a.rf("exam")).ok);
    await a.dev({ fresh: true });
    await a.rf("exam");
    key = (await a.dev({})).exam;
    r = await a.rf("exam", { ans: key });
    check(`la licenza dà un nominativo (${r.radio.call})`, r.ok && !r.bad && /^AE\d[A-Z]{3}$/.test(r.radio.call ?? ""));
    let ok = 0;
    for (let i = 0; i < 12; i += 1) { await a.dev({ fresh: true, charge: 60, expo: 0, luck: 0.01 }); r = await a.rf("cq"); if (r.ok && !r.bad) ok += 1; }
    check(`chi chiama trova qualcuno, e le cartoline arrivano (${r.radio.qsl.length})`, ok === 12 && r.radio.qsl.length >= 6 && r.radio.book.far > 0 && !r.radio.qsl.includes("Tokyo"));
    const pieces = new Set<string>();
    for (const t of TOWNS) {
      await go(t.city);
      r = (await a.dev({ sig: "numeri", q: 90 })).got;
      v = await a.see();
      v.numbers.got.forEach((x) => x && pieces.add(x));
      if (v.numbers.city) break;
    }
    check(`il messaggio dei numeri si completa viaggiando (${pieces.size})`, pieces.size === NUMBERS && Boolean(v.numbers.city));
    const spot = v.numbers.city!;
    await go(spot === "Roma" ? "Milano" : "Roma");
    check("altrove non c'è niente da scavare", !(await a.rf("numbers")).ok);
    v = await go(spot);
    r = await a.rf("numbers");
    check("nel posto giusto c'è la scatola, una volta sola", v.numbers.here && r.ok && r.gains.length >= 3 && !(await a.rf("numbers")).ok);
    check("il dossier va finito prima di consegnarlo", !(await a.rf("dossier", { what: "vendi" })).ok);
    for (const what of ["vendi", "stampa", "citta"]) { await a.dev({ dossier: DOSSIER_AT, fresh: true }); r = await a.rf("dossier", { what }); check(`dossier: ${what}`, r.ok && r.gains.length > 0 && r.radio.dossier.pts === 0); }
    check("una volta alla settimana per città", (await a.dev({ dossier: DOSSIER_AT })) && !(await a.rf("dossier", { what: "vendi" })).ok);
    const bad: string[] = [];
    for (const d of VANS) for (const o of d.opts) for (const luck of o.risk ? [0.99, 0.001] : [0.99]) {
      await a.dev({ van: d.id, luck, expo: 60, credits: 5000 });
      await a.act("travel", { cmd: "dev", heat: 0 });
      r = await a.rf("van", { opt: o.id });
      if (!r.ok || r.bad !== (luck < 0.5) || /\{|undefined/.test(r.says + r.gains.join())) bad.push(`${d.id}/${o.id}: ${r.error ?? r.says}`);
    }
    check(`chi ti cerca nell'aria, in tutti i modi${bad.length ? `: ${bad[0]}` : ""}`, bad.length === 0);
    await a.dev({ van: "furgone" });
    await sleep(200);
    check("il furgone si vede da ogni pagina", Boolean(a.state().me.radio?.van));
    // il banco
    await a.dev({ reset: true, credits: 90_000 });
    let spent = 0;
    for (const id of ANT_IDS) if ((await a.rf("buy", { what: "ant", id })).ok) spent += 1;
    for (const [what, l] of [["rx", RXS], ["bat", BATS], ["card", CARDS], ["dongle", DONGLES]] as const) for (let i = 1; i < l.length + 1; i += 1) if ((await a.rf("buy", { what })).ok) spent += 1;
    check(`il banco si riempie, e poi basta (${spent})`, spent === ANT_IDS.length - 1 + 3 + 2 + 2 + 2);
    for (const ant of ANT_IDS) r = await a.rf("set", { ant });
    for (const skin of Object.keys(SKINS)) r = await a.rf("set", { skin });
    r = await a.rf("set", { body: "legno" });
    check("antenna, colori e scocca si cambiano", r.radio.gear.ant === ANT_IDS.at(-1) && r.radio.gear.skin === Object.keys(SKINS).at(-1) && r.radio.gear.body === "legno" && Boolean(ANTS[r.radio.gear.ant]));
    await a.dev({ charge: 0 });
    check("senza batteria non si registra", !(await a.rf("rec", { band: "vhf", demod: "fm", filter: 1, gain: 0.5, track: Array(REC_N).fill(0.5), start: Date.now() - 5000 })).ok);
    check("i comandi a caso non fanno danni", !(await a.rf("boh")).ok && !(await a.rf("use", { id: "x" })).ok && !(await a.rf("net", { key: "x", act: "entra" })).ok && !(await a.rf("word", {})).ok && !(await a.rf("hop", {})).ok && !(await a.rf("fox", { what: "punta", x: 99, y: 1 })).ok && !(await a.rf("buy", { what: "luna" })).ok);
  },
};
const only = process.argv[3];
await Promise.all(Object.entries(parts).filter(([n]) => !only || n === only).map(async ([name, play], i) => {
  const t0 = Date.now();
  const x = await bot(name.slice(0, 1).toUpperCase() + name.slice(1), i % 2 ? "red" : "blue");
  await x.dev({ reset: true, credits: 60_000, charge: 60 });
  await goTo(x, "Roma");
  await play(x, (city) => goTo(x, city));
  console.log(`     ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
}));
void RESIDENTS;
console.log(fails.length ? `\nETERE: ${fails.length} FALLITE\n${fails.join("\n")}` : "\nETERE OK");
process.exit(fails.length ? 1 : 0);
