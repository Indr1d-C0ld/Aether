// Fa giocare i cabinati da soli e misura: punteggi per bravura, durata delle partite, e quanto costa al server rigiocarle.
//   node scripts/arcade-sim.ts [partite] [gioco]
import { CABS, TPS, Tape, replay, start, step } from "../shared/arcade.ts";
import { bot } from "../shared/arcade-bots.ts";

const n = Number(process.argv[2] ?? 12);
const q = (l: number[], k: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))]!;
for (const c of CABS.filter((x) => !process.argv[3] || x.id === process.argv[3])) {
  for (const k of [0, 0.35, 0.7, 1]) {
    const pts: number[] = [];
    const secs: number[] = [];
    let ms = 0;
    let tape = 0;
    let lv = 0;
    for (let g = 0; g < n; g += 1) {
      const s = start(c.id, g * 7919 + 13);
      const b = bot(c.id, k, g + 1);
      const t = new Tape();
      let m = 0;
      while (!s.over) (m = b(s)), t.put(s.t, m), step(c.id, s, m);
      pts.push(s.score), secs.push(s.t / TPS), (tape = Math.max(tape, t.toString().length)), (lv = Math.max(lv, s.level));
      const t0 = performance.now();
      const r = replay(c.id, g * 7919 + 13, t.toString(), s.t);
      ms = Math.max(ms, performance.now() - t0);
      if (!r || r.score !== s.score || r.t !== s.t) throw new Error(`${c.id}: la registrazione non torna (${s.score} contro ${r?.score})`);
    }
    console.log(c.id.padEnd(10), `bravura ${k}`.padEnd(13), "punti", [0.1, 0.5, 0.9].map((z) => q(pts, z)).join(" / ").padEnd(24), "secondi", [0.1, 0.5, 0.9].map((z) => Math.round(q(secs, z))).join(" / ").padEnd(16), "livello", lv, "· rigioco", ms.toFixed(0), "ms · nastro", tape);
  }
}
