// Quanto è difficile un processo: cinque modi di stare in aula, udienze vere al motore. Uso: node scripts/court-sim.ts [giorni]
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TONE_IDS, toneOn, type CaseView, type CourtReply, type HearingView, type LawyerId, type Tone } from "../shared/court.ts";

const days = Number(process.argv[2] ?? 60);
let fake = Date.now();
Date.now = () => fake;
const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installWorld } = await import("../server/world.ts");
const dir = mkdtempSync(join(tmpdir(), "aether-court-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
const world = installWorld(game, () => {});
const pick = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
/** read: quante volte trova la contraddizione, o capisce che non c'è; tone: guarda la giuria; prep: usa le mosse prima dell'udienza */
type P = { name: string; read: number; tone: boolean; prep: boolean; lawyer: LawyerId };
const PLAYERS: P[] = [
  { name: "attenta e preparata", read: 0.95, tone: true, prep: true, lawyer: "a02" }, { name: "attenta", read: 0.9, tone: true, prep: false, lawyer: "a01" }, { name: "legge metà", read: 0.6, tone: false, prep: false, lawyer: "a01" },
  { name: "solo parole", read: 0, tone: true, prep: true, lawyer: "a03" }, { name: "a caso", read: 0.12, tone: false, prep: false, lawyer: "a01" },
];
const rows: string[][] = [["chi gioca", "udienze", "facili", "medie", "dure", "celebri", "proprie", "voti", "unanimi", "CR/g", "XP/g", "torna"]];
for (const [i, w] of PLAYERS.entries()) {
  const a = game.createAgent(`tb${i}`, "red", undefined, true);
  const st = { n: 0, votes: 0, all: 0, by: {} as Record<string, [number, number]>, cr: 0, seized: 0, back: 0 };
  const go = (cmd: string, p: Record<string, unknown> = {}) => game.socialAct!(a, "court", { cmd, ...p }) as { ok: boolean; error?: string; data?: CourtReply };
  const need = (cmd: string, p: Record<string, unknown> = {}) => { const r = go(cmd, p); if (!r.ok) throw new Error(`${cmd}: ${r.error}`); return r.data!; };
  const m = () => world.court.state.me[a.id]!;
  const toneFor = (h: HearingView, used: Tone[] = []): Tone => {
    if (!w.tone) return pick(TONE_IDS);
    const sc = (t: Tone) => h.jury.reduce((n, j) => n + (j.temper ? toneOn(j.temper, t) : 0), 0) - used.filter((x) => x === t).length * 2;
    return [...TONE_IDS].sort((x, y) => sc(y) - sc(x))[0]!;
  };
  function play(c: CaseView, key: string) {
    if (c.kind !== "mio") need("take", { id: c.id, side: pick(["difesa", "accusa"]) });
    if (w.prep) { go("prep", { id: c.id, do: "giurati" }); go("prep", { id: c.id, do: "sonno" }); go("prep", { id: c.id, do: "perito" }); }
    m().book.won = Math.max(12, m().book.won);
    let h = need("start", { id: c.id, lawyer: w.lawyer }).view.hearing!;
    const real = (h.kind === "mio" ? m().own : [...m().day.docket, m().week.c].find((x) => x?.id === c.id))!;
    const t = world.court.trialOf(a, real);
    while (!h.closing) {
      const s = t.stands[h.stand!.n - 1]!;
      if (h.stand!.done) { h = need("next").view.hearing!; continue; }
      if (!h.stand!.appealed) h = need("appeal", { tone: toneFor(h) }).view.hearing!;
      const bad = s.claims.findIndex((x) => x.doc);
      const sees = Math.random() < w.read;
      if (h.calls < 1) { h = need("pass").view.hearing!; continue; }
      if (sees && bad < 0) { h = need("pass").view.hearing!; continue; }
      const k = sees ? bad : Math.floor(Math.random() * 4);
      const x = s.claims[k]!;
      if (x.vague && !h.stand!.claims[k]!.pressed) { if (!go("press", { i: k }).ok) { h = need("pass").view.hearing!; continue; } }
      if (!sees && Math.random() < 0.35) { h = need("pass").view.hearing!; continue; }
      h = need("object", { i: k, doc: sees ? x.doc : pick(t.docs).id }).view.hearing!;
    }
    const used: Tone[] = [];
    let v: CourtReply["view"] | null = null;
    while (!v?.verdict) { const tone = toneFor(h, used); used.push(tone); v = need("closing", { tone }).view; if (v.hearing) h = v.hearing; }
    st.n += 1, st.votes += v.verdict.votes, (st.all += v.verdict.votes === 7 ? 1 : 0);
    const b = (st.by[key] ??= [0, 0]); b[0] += 1, (b[1] += v.verdict.won ? 1 : 0);
    if (v.verdict.pick) go("pick", { id: "multa" }); else need("close");
  }
  const xp0 = a.xp; let own = 0;
  for (let d = 0; d < days; d += 1) {
    fake += 86400_000;
    a.credits = 5000;
    const v = need("view").view;
    for (const c of v.docket) play(c, `g${c.grade}`);
    if (!v.week.tried) play(v.week.c, "celebre");
    st.cr += a.credits - 5000;
    if (d % 6 === 5) {
      a.credits = 10000; a.charges = Array.from({ length: 1 + (d % 4) }, (_, k) => ({ id: `x${d}${k}`, text: "accesso abusivo", severity: 2, at: fake, where: "prova" }));
      game.arrest(a, "prova"); a.jailUntil = 0; a.arrests = Math.min(a.arrests, 3);
      const c0 = a.credits; const s0 = m().own!.seized.credits;
      play(need("view").view.own!, "mio"); own += 1; st.seized += s0, (st.back += Math.max(0, a.credits - c0));
    }
  }
  const pc = (k: string) => { const b = st.by[k]; return b ? `${Math.round((b[1] / b[0]) * 100)}%` : "-"; };
  rows.push([w.name, String(st.n), pc("g1"), pc("g2"), pc("g3"), pc("celebre"), pc("mio"), (st.votes / st.n).toFixed(1), `${Math.round((st.all / st.n) * 100)}%`, String(Math.round(st.cr / days)), String(Math.round((a.xp - xp0) / days)), `${Math.round((st.back / Math.max(1, st.seized)) * 100)}%`]);
}
for (const r of rows) console.log(r.map((x, i) => x.padEnd(i ? 9 : 22)).join(""));
rmSync(dir, { recursive: true });
process.exit(0);
