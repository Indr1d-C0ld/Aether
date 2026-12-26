// Cartelle provvisorie che spariscono da sole: a fine lavoro, dopo un errore e con Ctrl+C.
// /tmp sta in memoria: quello che resta lì si paga in RAM e in swap.
import type { ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dirs: string[] = [], kids: ChildProcess[] = [];
process.on("exit", () => {
  for (const k of kids) k.kill("SIGKILL");
  // il browser appena chiuso può scrivere ancora per un attimo, e rifare la cartella: si riprova finché sparisce
  const nap = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  for (let i = 0; i < 25; i += 1) {
    if (kids.length) nap(120);
    for (const d of dirs) try { rmSync(d, { recursive: true, force: true }); } catch { /* al giro dopo */ }
    if (kids.length) nap(80);
    if (!dirs.some((d) => existsSync(d))) return;
  }
  console.error(`non cancellate: ${dirs.filter((d) => existsSync(d)).join(" ")}`);
});
for (const [s, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]] as const) process.on(s, () => process.exit(code));

export const tempDir = (prefix: string): string => { const d = mkdtempSync(join(tmpdir(), prefix)); dirs.push(d); return d; };
/** Un programma da chiudere insieme a noi. */
export const owned = <T extends ChildProcess>(k: T): T => (kids.push(k), k);
