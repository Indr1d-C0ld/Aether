// Che cosa si vede di ognuno guardando il ritratto: occhiali, colore dei capelli, colore dei vestiti. Si ricava dagli stessi
// colori della figurina (client/src/faces-data.ts) e si scrive in shared/agency-looks.ts, perché il server ragioni su quello
// che chi gioca vede davvero. Dove il colore è una via di mezzo, o i capelli sono pochi, si scrive «?»: su quello non si costruisce nessun indizio.
// Uso: node scripts/agency-looks.ts            (con --check controlla e basta: lo fa smoke-agency)
import { readFileSync, writeFileSync } from "node:fs";
import { LOOKS } from "../client/src/faces-data.ts";

const hsl = (c: string): [number, number, number] => {
  const [r, g, b] = [...c].map((x) => parseInt(x + x, 16) / 255) as [number, number, number];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (hi + lo) / 2;
  const d = hi - lo;
  if (!d) return [0, 0, l];
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
};
const chroma = ([, s, l]: [number, number, number]) => s * (1 - Math.abs(2 * l - 1));
function hair(a: string, b: string): string {
  const [p, q] = [hsl(a), hsl(b)];
  const l = (p[2] + q[2]) / 2;
  const c = Math.max(chroma(p), chroma(q));
  const h = p[0];
  if (c < 0.1) return l < 0.26 ? "neri" : l > 0.44 ? "chiari" : "?";
  if (h > 70 && h < 345) return l < 0.24 ? (c < 0.2 ? "neri" : "?") : c > 0.24 ? "tinti" : "?";
  if (l < 0.17) return "neri";
  if ((h >= 345 || h < 20) && c > 0.3 && l > 0.28) return "rossi";
  return "?";
}
function cloth(a: string, b: string): string {
  const [p, q] = [hsl(a), hsl(b)];
  const l = (p[2] + q[2]) / 2;
  const c = Math.max(chroma(p), chroma(q));
  const h = p[0];
  if (c < 0.1) return l < 0.26 ? "scuro" : l > 0.6 ? "chiaro" : "?";
  if (c < 0.17) return "?";
  if (h >= 348 || h < 12) return "rosso";
  if (h >= 200 && h < 236) return l < 0.2 ? "?" : "blu";
  if (h >= 90 && h < 165) return "verde";
  if (h >= 268 && h < 312) return "viola";
  if (h >= 42 && h < 58 && l > 0.38) return "giallo";
  if (h >= 18 && h < 38 && l < 0.4) return "marrone";
  return "?";
}
const rows = Object.entries(LOOKS).map(([id, s]) => {
  const c = Array.from({ length: 7 }, (_, i) => s.slice(i * 3, i * 3 + 3));
  return [id, [s[24] === "-" ? "no" : "si", s[21] === "b" ? "?" : hair(c[3]!, c[4]!), cloth(c[5]!, c[6]!)]] as const;
});
const text = `// Scritto da scripts/agency-looks.ts dai colori dei ritratti: non si tocca a mano. Occhiali, capelli, vestiti; «?» se è una via di mezzo.
export const SEEN: Record<string, string> = {
${rows.map(([id, v]) => `  ${id}: "${v.join(" ")}",`).join("\n")}
};
`;
const path = new URL("../shared/agency-looks.ts", import.meta.url).pathname;
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== text) (console.log("shared/agency-looks.ts non è aggiornato: node scripts/agency-looks.ts"), process.exit(1));
} else {
  writeFileSync(path, text);
  const n: Record<string, number> = {};
  for (const [, v] of rows) for (const [i, x] of v.entries()) n[`${i}.${x}`] = (n[`${i}.${x}`] ?? 0) + 1;
  console.log(rows.length, JSON.stringify(n));
}
