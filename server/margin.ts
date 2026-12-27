// Una frase in più, ogni tanto, in coda a un'altra. Poche, mai due volte la stessa, e mai annunciate.
import type { AgentDoc, Game } from "./game.ts";
import type { Drawer } from "../shared/traffic.ts";
import { frac } from "../shared/traffic.ts";
import { AFTER, ANSWERS, NOTES, SEEDS, type Reply, type Thread } from "./margin-text.ts";

const H = 3_600_000, MIN = 60_000, now = () => Date.now(), pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
type Slip = { k: string; at: number; ch: string; text: string };
type Me = { slips: Slip[]; last: number; next: string | null; ties: Record<string, string[]>; reply: Reply | null; out: number; gone: [number, number] | null; echo?: { at: number; text: string; ch: string } | null };
/** Azione, comandi in cui una frase in più sta bene, posto. */
const PLACES: Record<string, [string, string]> = {
  numbers: ["copy solve rule place", "numbers"], slow: ["take read fix place", "slow"], traffic: ["hook shoot name paper verdict list", "traffic"], sala: ["pin match cork bear dial mate", "sala"], orbit: ["catch listen read hear", "orbit"], radio: ["rec decode scan net pair", "radio"], sky: ["look map series table deed", "sky"], robot: ["talk tale wake hand", "robot"], travel: ["talk roam look", "travel"], bench: ["close take dump fix", "bench"],
  block: ["rest look help work", "block"], photo: ["post read say", "photo"], calls: ["tap shiftEnd say", "calls"], van: ["driveEnd rest pull", "van"], site: ["act report grab", "site"], agency: ["study stakeEnd tailEnd report", "agency"], onair: ["liveEnd letter guest", "onair"], alias: ["tell note answer", "alias"], court: ["object close appeal", "court"], shop: ["play talk tape", "shops"], crowd: ["talk drink go", "crowd"],
};
const HOLD = 3, OPEN_AT = 7, FLOOR: Record<Thread, number> = { C: 0, F: 0, D: 0, H: 0, O: 2, K: 2, N: 5, P: 5, A: 8 };
const key = (i: number) => `s${frac(SEEDS[i]![2]).toString(36).slice(2, 9)}`, KEYS = SEEDS.map((_, i) => key(i)), AT = new Map(KEYS.map((k, i) => [k, i])), clockOf = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
/** Un nome quasi giusto. Con il tempo, sempre più giusto. */
export function nearly(name: string, seen: number): string { const i = 1 + Math.floor(frac(`${name}:${Math.floor(seen / 6)}`) * Math.max(1, name.length - 2)); if (name.length < 4) return name + name.slice(-1); if (seen > 26) return name.slice(0, i) + name[i]! + name.slice(i); const a = [...name]; [a[i], a[i + 1]] = [a[i + 1] ?? "", a[i]!]; const r = a.join(""); return r === name ? name.slice(0, i) + name.slice(i + 1) : r; }

export function installMargin(game: Game) {
  const mine = new Map<string, Me>(), dirty = new Set<string>(); let hourIn: (a: AgentDoc, ms: number) => number = () => 12, folk = 365;
  const meOf = (a: AgentDoc): Me => { let m = mine.get(a.id); if (!m) mine.set(a.id, (m = { slips: [], last: now(), next: null, ties: {}, reply: null, out: 0, gone: null, ...(game.store.get<Partial<Me>>("margin", a.id) ?? {}) })); return m; };
  const fits = (m: Me, i: number) => { const t = SEEDS[i]![0]; return !m.slips.some((s) => s.k === KEYS[i]) && m.slips.length >= FLOOR[t] && (t !== "A" || Boolean(m.gone)); };
  function fill(a: AgentDoc, m: Me, text: string): string { const g = m.gone, ms = g ? g[0] + (g[1] - g[0]) * (0.2 + frac(text + g[0]) * 0.6) : now(); return text.replace(/\{(\w)\}/g, (_, k: string) => (k === "h" ? clockOf(hourIn(a, ms)) : k === "n" ? a.handle : k === "m" ? nearly(a.handle, m.slips.length) : k === "j" ? String(folk) : String(folk + 1))); }
  const opened = (m: Me) => m.slips.length >= OPEN_AT && new Set(m.slips.map((s) => (AT.has(s.k) ? SEEDS[AT.get(s.k)!]![0] : ""))).size >= 4;
  function choose(m: Me, ch: string | null): number | null { const l = SEEDS.map((_, i) => i).filter((i) => fits(m, i) && (!ch || SEEDS[i]![1].split(",").includes(ch))); if (!l.length) return null; const seen = (t: Thread) => m.slips.filter((s) => AT.has(s.k) && SEEDS[AT.get(s.k)!]![0] === t).length, low = Math.min(...l.map((i) => seen(SEEDS[i]![0]))); return pick(l.filter((i) => seen(SEEDS[i]![0]) <= low + 1)); }
  function drop(a: AgentDoc, m: Me, ch: string): string | null {
    if (m.reply && Math.random() < 0.4) { const l = AFTER[m.reply].filter((x) => !m.slips.some((s) => s.text === x)); if (l.length) { const text = pick(l); m.slips.push({ k: "", at: now(), ch, text }), (m.last = now()), dirty.add(a.id); return text; } }
    const n = m.next ? AT.get(m.next) : undefined, i = n !== undefined && fits(m, n) && SEEDS[n]![1].split(",").includes(ch) ? n : choose(m, ch); if (i === null) return null; const text = fill(a, m, SEEDS[i]![2]); m.slips.push({ k: KEYS[i]!, at: now(), ch, text }), (m.last = now()); if (m.next === KEYS[i] || !m.next) m.next = null; dirty.add(a.id); return text;
  }
  /** Dopo ogni azione riuscita: quasi sempre, niente. */
  function after(a: AgentDoc, act: string, p: Record<string, unknown>, r: { ok: boolean; data?: unknown }) {
    const q = PLACES[act]; if (!q || !r.ok || !q[0].split(" ").includes(String(p.cmd ?? (act === "crowd" ? "talk" : "")))) return; const d = r.data as { says?: unknown; bad?: boolean } | undefined; if (!d || typeof d.says !== "string" || !d.says || d.bad) return;
    const m = meOf(a), e = m.echo; if (e && e.ch === q[1] && now() > e.at && Math.random() < 0.12) { m.echo = null, (m.last = now()), dirty.add(a.id), (d.says = `${d.says}\n${e.text}`); return; } if (now() - m.last < 6 * H || Math.random() > 0.05) return; const t = drop(a, m, q[1]); if (t) d.says = `${d.says}\n${t}`;
  }
  const leave = (a: AgentDoc) => { meOf(a).out = now(), dirty.add(a.id); }, back = (a: AgentDoc) => { const m = meOf(a); if (m.out && now() - m.out > 3 * H) m.gone = [m.out, now()]; dirty.add(a.id); };
  const holds = (m: Me) => (Object.keys(NOTES) as Thread[]).filter((t) => (m.ties[t]?.length ?? 0) >= HOLD);
  const calling = (m: Me, h: number) => !m.reply && holds(m).length >= 5 && h >= 3 && h < 3 + 19 / 60;
  /** Il cassetto. Dentro c'è sempre un foglietto in più di quelli che si ricordano. */
  function drawer(a: AgentDoc, h: number): Drawer | null {
    const m = meOf(a); if (!opened(m)) return null; if (!m.next || !AT.has(m.next) || !fits(m, AT.get(m.next)!)) { const i = choose(m, null); m.next = i === null ? null : KEYS[i]!; dirty.add(a.id); } const tied = new Map(Object.entries(m.ties).flatMap(([t, l]) => l.map((k) => [k, t] as const))), n = m.next ? AT.get(m.next)! : null;
    return { slips: [...(n === null ? [] : [{ id: "+", at: now() + 20 * H, text: fill(a, m, SEEDS[n]![2]), tie: 0 }]), ...m.slips.map((s, i) => ({ id: String(i), at: s.at, text: s.text, tie: s.k && tied.has(s.k) ? 1 + Object.keys(NOTES).indexOf(tied.get(s.k)!) : 0 })).reverse()], notes: holds(m).map((t) => ({ tie: 1 + Object.keys(NOTES).indexOf(t), text: NOTES[t] })), calling: calling(m, h) };
  }
  function tie(a: AgentDoc, x: unknown, y: unknown): { says: string; bad: boolean } | null {
    const m = meOf(a), p = m.slips[Number(x)], q = m.slips[Number(y)]; if (!opened(m) || !p || !q || p === q || !/^\d+$/.test(String(x)) || !/^\d+$/.test(String(y))) return null; const t = AT.has(p.k) ? SEEDS[AT.get(p.k)!]![0] : null; if (!t || !AT.has(q.k) || SEEDS[AT.get(q.k)!]![0] !== t) return { says: "Lo spago si allenta e cade. Quei due non si conoscono.", bad: true };
    m.ties[t] = [...new Set([...(m.ties[t] ?? []), p.k, q.k])], dirty.add(a.id); return { says: "Lo spago tiene.", bad: false };
  }
  function reply(a: AgentDoc, h: number, k: unknown): string | null { const m = meOf(a); if (!calling(m, h) || typeof k !== "string" || !Object.hasOwn(ANSWERS, k)) return null; m.reply = k as Reply, dirty.add(a.id); return ANSWERS[k as Reply]; }
  const echo = (a: AgentDoc, text: string, ch: string) => { const m = meOf(a); if (m.echo || Math.random() > 0.2) return; m.echo = { at: now() + (24 + Math.random() * 40) * 24 * H, text, ch }, dirty.add(a.id); };
  game.margin = after;
  return { after, echo, drawer, tie, reply, leave, back, meOf, force: (a: AgentDoc, ch: string) => drop(a, meOf(a), ch), touch: (a: AgentDoc) => dirty.add(a.id), wire: (h: typeof hourIn, n: number) => ((hourIn = h), (folk = n)), save: () => { for (const id of dirty) if (game.agents.has(id)) game.store.put("margin", id, mine.get(id)); else game.store.remove("margin", id), mine.delete(id); dirty.clear(); } };
}
export type Margin = ReturnType<typeof installMargin>;
