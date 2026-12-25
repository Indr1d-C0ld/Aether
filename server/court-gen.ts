// Un'udienza, estratta da un seme: chi testimonia, che cosa dice, gli atti del fascicolo. Funzioni pure: le usano il gioco, la giuria
// popolare e l'automa che misura la difficoltà (scripts/court-sim.ts).
import type { DocKind, Side } from "../shared/court.ts";
import { FILL, TOPICS, VAGUE, topicById, type Topic } from "./court-text.ts";

export type Claim = { text: string; topic: string | null; /** l'atto che la smentisce */ doc: string | null; /** resta sul vago finché non si incalza */ vague: string | null };
export type Stand = { pid: string; claims: Claim[]; honest: boolean };
export type Doc = { id: string; topic: string; kind: DocKind; title: string; text: string; bad: boolean };
export type Trial = { stands: Stand[]; docs: Doc[] };

/** Un generatore di numeri con il seme (mulberry32). */
export const dice = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const shuffled = <T>(l: readonly T[], r: () => number): T[] => {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!]; }
  return o;
};
const clock = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
export const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? "?"));

/** Argomenti che non possono stare nella stessa udienza: due bollettini del tempo diversi si smentirebbero fra loro. */
const CLASH: string[][] = [["pioggia", "neve", "partita"], ["giornale", "partita"], ["ascensore", "caffe"], ["taxi", "treno"], ["registro", "indirizzo"], ["gatto", "cane"]];
export function pickTopics(n: number, r: () => number, avoid: readonly string[] = []): Topic[] {
  const out: Topic[] = [];
  for (const t of shuffled(TOPICS, r).sort((x, y) => Number(avoid.includes(x.id)) - Number(avoid.includes(y.id)))) {
    if (out.length >= n) break;
    if (CLASH.some((g) => g.includes(t.id) && out.some((o) => o.id !== t.id && g.includes(o.id)))) continue;
    out.push(t);
  }
  return out;
}

function noise(k: number, docs: Doc[], who: string, start: number, r: () => number) {
  const taken = docs.map((d) => d.topic);
  const free = shuffled(TOPICS, r).filter((t) => t.id !== "turno" && !taken.includes(t.id) && !CLASH.some((g) => g.includes(t.id) && taken.some((x) => g.includes(x))));
  for (const t of free.slice(0, k)) {
    const m = t.n ? t.n[0] + Math.floor(r() * (t.n[1] - t.n[0] + 1)) : 0;
    const h = start + Math.floor(r() * 120);
    docs.push({ id: `d${docs.length + 1}`, topic: t.id, kind: t.kind, title: t.title, text: fill(t.bad, { who, h: clock(h), a: clock(h - 50), b: clock(h + 70), n: m, m: m + 1 }), bad: false });
  }
}

/** grade da 1 a 3: più vaghezza e più atti che non c'entrano. side: da che parte stai tu, quindi chi testimonia sta dall'altra. */
export function trial(seed: number, o: { side: Side; who: string; pids: string[]; grade: number; avoid?: readonly string[] }): Trial {
  const r = dice(seed);
  const n = o.pids.length;
  // al più uno su tre dice la verità, e mai in un'udienza con due testimoni soli se il grado è basso
  const honest = n >= 3 && r() < 0.62 ? Math.floor(r() * n) : -1;
  const per = o.grade >= 3 ? 3 : 2; // argomenti per testimone: uno falso, gli altri veri
  const topics = pickTopics(n * per, r, o.avoid);
  const start = 20 * 60 + Math.floor(r() * 150);
  const docs: Doc[] = [];
  const fills = shuffled(FILL, r);
  const vague = shuffled(VAGUE, r);
  const stands = o.pids.map((pid, i): Stand => {
    const mine = topics.slice(i * per, i * per + per);
    const claims = mine.map((t, k): Claim => {
      const h = start + (i * per + k) * 24 + Math.floor(r() * 17);
      const m = t.n ? t.n[0] + Math.floor(r() * (t.n[1] - t.n[0] + 1)) : 0;
      const v = { who: o.who, h: clock(h), a: clock(h - 45 - Math.floor(r() * 50)), b: clock(h + 45 + Math.floor(r() * 50)), c: clock(h - 4), n: m, m: m + (m > (t.n?.[0] ?? 0) + 2 ? -2 : 2) };
      const bad = k === 0 && i !== honest;
      const id = `d${docs.length + 1}`;
      docs.push({ id, topic: t.id, kind: t.kind, title: t.title, text: fill(bad ? t.bad : t.ok, v), bad });
      const lines = o.side === "difesa" ? t.acc : t.def;
      return { text: fill(lines[Math.floor(r() * lines.length)]!, v), topic: t.id, doc: bad ? id : null, vague: bad && r() < 0.18 + o.grade * 0.14 ? vague[i % vague.length]! : null };
    });
    while (claims.length < 4) claims.push({ text: fill(fills.pop()!, { who: o.who }), topic: null, doc: null, vague: null });
    return { pid, claims: shuffled(claims, r), honest: i === honest };
  });
  // atti che fanno rumore ma non riguardano nessuno: guardare solo il fascicolo non basta
  noise(o.grade >= 2 ? 2 : 1, docs, o.who, start, r);
  // gli atti si rimescolano: i numeri nuovi si riportano nelle frasi
  const mixed = shuffled(docs, r);
  const now = new Map(mixed.map((d, i) => [d.id, `d${i + 1}`]));
  for (const s of stands) for (const c of s.claims) if (c.doc) c.doc = now.get(c.doc)!;
  return { stands, docs: mixed.map((d) => ({ ...d, id: now.get(d.id)! })) };
}

/** Un caso per chi fa da giurato: quattro frasi, quattro atti, e una risposta sola. */
export function dutyCase(seed: number, who: string) {
  const r = dice(seed ^ 0x51ab);
  const lies = r() < 0.5;
  const topics = pickTopics(4, r);
  const start = 20 * 60 + Math.floor(r() * 160);
  const liar = Math.floor(r() * 4);
  const claims: string[] = [];
  const docs: Doc[] = [];
  topics.forEach((t, k) => {
    const h = start + k * 26;
    const m = t.n ? t.n[0] + Math.floor(r() * (t.n[1] - t.n[0] + 1)) : 0;
    const v = { who, h: clock(h), a: clock(h - 52), b: clock(h + 58), c: clock(h - 4), n: m, m: m + (m > (t.n?.[0] ?? 0) + 2 ? -2 : 2) };
    const bad = lies && k === liar;
    claims.push(fill(t.acc[0]!, v));
    docs.push({ id: `d${k + 1}`, topic: t.id, kind: t.kind, title: t.title, text: fill(bad ? t.bad : t.ok, v), bad });
  });
  noise(1, docs, who, start, r);
  return { claims, docs: shuffled(docs, r).map((d, i) => ({ ...d, id: `d${i + 1}` })), lies, why: lies ? topics[liar]!.why.replace("{n}", docs[liar]!.text.match(/versione (\d+)/)?.[1] ?? "") : null };
}
export const whyOf = (topic: string, claim: string) => topicById.get(topic)!.why.replace("{n}", claim.match(/versione (\d+)/)?.[1] ?? "");
