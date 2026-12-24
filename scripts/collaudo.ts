// Il collaudo del mondo: settimane di gioco simulate con tutti i sistemi accesi, un seme per volta, ognuno nel suo processo.
// È scripts/fuzz.ts con i giorni: quattro giocatori fanno di tutto, anche male, mentre il tempo passa davvero; a ogni ora si
// aprono tutte le pagine (in italiano e in inglese), a ogni giorno si salva e si pesa lo stato. Qui si tiene solo il verdetto.
// Uso: node scripts/collaudo.ts [giorni] [seme…]     (predefiniti: 14 giorni, semi 1 2 3; esce con 1 se qualcosa non va)
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";

const days = Math.max(1, Number(process.argv[2] ?? 14));
const seeds = process.argv.length > 3 ? process.argv.slice(3) : ["1", "2", "3"];
const steps = String(Math.max(4000, Math.round(days * 1200)));
let bad = 0;
const one = (seed: string) =>
  new Promise<void>((done) => {
    const p = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", new URL("./fuzz.ts", import.meta.url).pathname, seed, steps, String(days)], { env: { ...process.env, TESTI: process.env.TESTI ?? "8" } });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => {
      if (code) bad += 1;
      console.log(`${code ? "FAIL" : "OK  "} seme ${seed}, ${days} giorni\n${out.trim().split("\n").filter((l) => !/^giorno \d+:/.test(l)).map((l) => `     ${l}`).join("\n")}`);
      done();
    });
  });
const line = [...seeds];
const lane = async () => { for (let s = line.shift(); s; s = line.shift()) await one(s); };
await Promise.all(Array.from({ length: Math.max(1, Math.min(3, Math.floor(availableParallelism() / 3))) }, lane));
console.log(bad ? `\n${bad} semi su ${seeds.length} con qualcosa da guardare` : `\nIl mondo ha retto: ${seeds.length} semi, ${days} giorni l'uno`);
process.exit(bad ? 1 : 0);
