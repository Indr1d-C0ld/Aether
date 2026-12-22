// Misura dei colpi in squadra: migliaia di partite con squadre diverse, per tarare allarme e paga (shared/heist.ts).
// Uso: node scripts/heist-sim.ts [partite]
import { HEIST_MAX_ROUNDS, HEIST_TIERS, ROLES, SPECIALS, bestByOpinion, dealPaths, opinion, resolveRound, type HeistPicks, type HeistRole } from "../shared/heist.ts";

const N = Number(process.argv[2] ?? 20000);
type Team = { name: string; talk: number; specials: boolean; greed: number };
// talk: probabilità che ciascuno segnali quello che vede · greed: allarme sotto il quale, aperta l'uscita, si resta
const TEAMS: Team[] = [
  { name: "si parlano, prudenti", talk: 1, specials: true, greed: 0 },
  { name: "si parlano, avidi", talk: 1, specials: true, greed: 60 },
  { name: "si parlano, senza mosse speciali", talk: 1, specials: false, greed: 0 },
  { name: "si parlano a metà", talk: 0.5, specials: true, greed: 0 },
  { name: "ognuno per sé", talk: 0, specials: true, greed: 0 },
];
for (const [ti, tier] of HEIST_TIERS.entries()) {
  console.log(`\n${tier.name} (${tier.goal} varchi)`);
  for (const t of TEAMS) {
    let won = 0;
    let pay = 0;
    let rounds = 0;
    for (let g = 0; g < N; g += 1) {
      let s = { round: 0, alarm: 0, progress: 0, loot: 0 };
      const left: Record<HeistRole, number> = { regia: SPECIALS, scasso: SPECIALS, dati: SPECIALS };
      for (;;) {
        const paths = dealPaths();
        const open = s.progress >= tier.goal;
        const picks = {} as HeistPicks;
        if (t.talk === 0) for (const r of ROLES) picks[r] = { path: bestByOpinion({ [r]: paths.map((p) => opinion(r, p)) }, open), special: false };
        else {
          const votes = Object.fromEntries(ROLES.filter(() => Math.random() < t.talk).map((r) => [r, paths.map((p) => opinion(r, p))]));
          const at = bestByOpinion(votes, open);
          const p = paths[at]!;
          for (const r of ROLES) picks[r] = { path: at, special: false };
          if (t.specials) {
            if (p.guard === 2 && left.regia > 0) (picks.regia.special = true), (left.regia -= 1);
            if (!open && s.alarm < 50 && left.scasso > 0 && p.guard === 0) (picks.scasso.special = true), (left.scasso -= 1);
            if (p.loot === 3 && s.alarm < 50 && left.dati > 0) (picks.dati.special = true), (left.dati -= 1);
          }
        }
        s = resolveRound(s, paths, picks, tier).state;
        if (s.alarm >= 100 || s.round >= HEIST_MAX_ROUNDS) break;
        if (s.progress >= tier.goal && s.alarm >= t.greed) break;
      }
      const ok = s.alarm < 100 && s.progress >= tier.goal;
      won += Number(ok);
      rounds += s.round;
      if (ok) pay += (s.loot * tier.unit) / 3;
    }
    console.log(`  ${t.name.padEnd(34)} riesce ${((won / N) * 100).toFixed(0).padStart(3)}% · giri ${(rounds / N).toFixed(1)} · a testa, in media ${Math.round(pay / N)} CR`);
  }
  void ti;
}
