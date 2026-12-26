// I fogli sul tavolo: per ogni rete un rompicapo, sempre lo stesso, costruito dal suo seme. La risposta resta qui.
import { SLIDE, frac, mark, type Net, type Puzzle, type WayId } from "../shared/numbers.ts";

const dg = (s: string) => mark(s) % 10;
const shuffle = <T>(l: readonly T[], s: string): T[] => [...l].map((x, i) => ({ x, k: frac(`${s}:${i}`) })).sort((a, b) => a.k - b.k).map((q) => q.x);
/** Città scritte in maiuscolo, una dietro l'altra: la frase che esce dalle colonne. */
const PLAIN = ["LISBONA", "NAIROBI", "HELSINKI", "MANILA", "DAKAR", "OSAKA", "LIMA", "TORONTO", "DUBLINO", "ATENE", "MUMBAI", "DENVER", "LAGOS", "VIENNA", "KARACHI", "MIAMI"];
/** Tre città intere, venti lettere in tutto. */
const TRIPLES = PLAIN.flatMap((a) => PLAIN.flatMap((b) => PLAIN.filter((c) => a !== b && b !== c && a !== c && a.length + b.length + c.length === 20).map((c) => a + b + c)));
export type Made = { puzzle: Puzzle; ok: (ans: unknown) => boolean };
const arr = (x: unknown, n: number): x is number[] => Array.isArray(x) && x.length === n && x.every((v) => Number.isInteger(v));

export function puzzleOf(n: Net, way: WayId, pad: boolean, day: number): Made {
  const z = `${n.id}:tavolo:${way}`, real = n.key === way;
  switch (way) {
    case "riuso": {
      const L = 24, off = 1 + (mark(`${z}:off`) % SLIDE), page = Array.from({ length: L + SLIDE }, (_, i) => dg(`${z}:k${i}`)), low = (s: string) => mark(s) % 4;
      const a = page.map((k, i) => (k + low(`${z}:a${i}`)) % 10).join(""), b = Array.from({ length: L }, (_, i) => (real ? (page[i + off]! + low(`${z}:b${i}`)) % 10 : dg(`${z}:x${i}`))).join("");
      return { puzzle: { way, a, b }, ok: (x) => real && x === off };
    }
    case "pigro": {
      // una cifra torna più delle altre, e nessuna sta mai accanto a sé stessa
      const fav = 1 + (mark(`${z}:fav`) % 9), rows: string[] = []; let last = -1;
      for (let r = 0; r < 8; r += 1) { let o = ""; for (let i = 0; i < 25; i += 1) { let d = dg(`${z}:${r}:${i}`); if (real) { if (last !== fav && frac(`${z}:p${r}:${i}`) < 0.16) d = fav; while (d === last) d = (d + 1 + (mark(`${z}:q${r}:${i}`) % 7)) % 10; } o += d; last = d; } rows.push(o); }
      const c = Array.from({ length: 10 }, (_, d) => rows.join("").split(String(d)).length - 1), top = c.indexOf(Math.max(...c));
      return { puzzle: { way, rows }, ok: (x) => real && x === top };
    }
    case "blocco": {
      const page = Array.from({ length: 4 }, (_, i) => String(mark(`${z}:pg${i}`) % 100_000).padStart(5, "0")), plain = Array.from({ length: 4 }, (_, i) => String(mark(`${z}:pl${i}`) % 100_000).padStart(5, "0"));
      const groups = plain.map((g, i) => [...g].map((c, j) => (Number(c) + Number(page[i]![j])) % 10).join(""));
      return { puzzle: { way, groups, page: real && pad ? page.join(" ") : null }, ok: (x) => real && pad && x === plain.join("") };
    }
    case "traffico": {
      const peaks = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], `${z}:pk`).reduce<number[]>((l, d) => (l.length < 3 && l.every((x) => Math.abs(x - d) > 1) ? [...l, d] : l), []).sort((a, b) => a - b), bars = Array.from({ length: 14 }, (_, d) => (peaks.includes(d) ? 9 + (mark(`${z}:b${d}`) % 4) : 2 + (mark(`${z}:b${d}`) % 3)));
      const labels = shuffle(["Una nave lascia il porto", "Una sede cambia i turni di notte", "Un convegno, sempre nello stesso albergo", "Un volo postale parte in ritardo", "Sparisce un furgone del pane", "Una galleria chiude per inventario"], `${z}:lb`).slice(0, 4), at = mark(`${z}:at`) % 4;
      const other = (i: number) => { let l: number[] = []; for (let k = 0; k < 20; k += 1) { l = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], `${z}:o${i}:${k}`).slice(0, 3).sort((a, b) => a - b); if (l.filter((d) => peaks.includes(d - 1)).length < 2) return l; } return l; };
      return { puzzle: { way, bars, events: labels.map((label, i) => ({ label, days: i === at && real ? peaks.map((d) => d + 1) : other(i) })) }, ok: (x) => real && x === at };
    }
    case "libro": {
      const pages = 180 + (mark(`${z}:pp`) % 120), lines = 5 + (mark(`${z}:l`) % 3), words = 5 + (mark(`${z}:w`) % 3), at = mark(`${z}:at`) % 4, names = shuffle(["Un orario ferroviario", "Ricette per una persona sola", "Un romanzo russo, volume secondo", "Manuale del pescatore", "Le istruzioni di una lavatrice", "Poesie, con la dedica di un altro"], `${z}:nm`);
      const gs = Array.from({ length: 8 }, (_, i) => [1 + (mark(`${z}:p${i}`) % pages), 1 + (mark(`${z}:r${i}`) % lines), 1 + (mark(`${z}:v${i}`) % words)]); gs[2] = [pages - 3, 2, words], gs[5] = [Math.floor(pages / 3), lines, 1];
      const books = names.slice(0, 4).map((label, i) => { const bad = (i - at + 4) % 4; return { label, pages: bad === 1 ? pages - 40 : pages + 6 + i * 11, lines: bad === 2 ? lines - 1 : lines + (i % 2), words: bad === 3 ? words - 1 : words + (i % 2 ? 0 : 1) }; });
      if (!real) for (const b of books) b.pages = Math.min(b.pages, pages - 20);
      return { puzzle: { way, groups: gs.map(([a, b, c]) => `${String(a).padStart(3, "0")}${b}${c}`), books }, ok: (x) => real && x === at };
    }
    case "data": {
      const RULE: [string, string, (d: Date) => number][] = [["giorno", "Il giorno del mese", (d) => d.getUTCDate()], ["mese", "Il giorno più il mese", (d) => d.getUTCDate() + d.getUTCMonth() + 1], ["sette", "Il giorno della settimana, da lunedì", (d) => (d.getUTCDay() + 6) % 7 + 1], ["cifre", "La somma delle cifre del giorno", (d) => [...String(d.getUTCDate())].reduce((s, c) => s + Number(c), 0)], ["doppio", "Il doppio del giorno", (d) => d.getUTCDate() * 2]];
      const pick = RULE[mark(`${z}:r`) % RULE.length]!, days: number[] = [];
      // tre date che insieme lasciano in piedi una regola sola
      for (let k = 0; k < 200; k += 1) { const l = [0, 1, 2].map((i) => day - 1 - (mark(`${z}:d${k}:${i}`) % 26)); if (new Set(l).size < 3) continue; const f = (r: (typeof RULE)[number]) => l.map((d) => r[2](new Date(d * 86400_000)) % 10).join(); if (RULE.every((r) => r === pick || f(r) !== f(pick))) { days.push(...l.sort((a, b) => a - b)); break; } }
      if (!days.length) days.push(day - 9, day - 5, day - 2);
      const rows = days.map((d, i) => { const t = new Date(d * 86400_000), s = pick[2](t) % 10, plain = "27418"; return { date: t.toISOString().slice(0, 10), plain, sent: [...plain].map((c, j) => (real ? (Number(c) + s) % 10 : dg(`${z}:x${i}:${j}`))).join("") }; });
      return { puzzle: { way, rows, opts: RULE.map(([id, label]) => ({ id, label })) }, ok: (x) => real && x === pick[0] };
    }
    case "scambio": {
      const W = 5, text = TRIPLES[mark(`${z}:w`) % TRIPLES.length]!;
      const cols = Array.from({ length: W }, (_, c) => [...text].filter((_x, i) => i % W === c).join("")); let ord = shuffle([0, 1, 2, 3, 4], `${z}:o`); if (ord.every((v, i) => v === i)) ord = [2, 0, 4, 1, 3];
      const seen = ord.map((i) => cols[i]!), shown = real ? seen : seen.map((c, i) => shuffle([...c], `${z}:s${i}`).join(""));
      return { puzzle: { way, cols: shown }, ok: (x) => real && arr(x, W) && new Set(x).size === W && x.every((i) => i >= 0 && i < W) && x.every((i, k) => shown[i] === cols[k]) };
    }
  }
}
