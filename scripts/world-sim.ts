// Il mondo senza giocatori, a orologio accelerato: quante retate, scandali, aiuti da fuori, stati d'emergenza,
// città al buio, traslochi e aperture produce da solo in qualche giorno, e quanto rende vendere informazioni.
// Serve a controllare che le soglie dei sistemi di mondo non scattino sempre (o mai) sul server in linea.
// Uso: node scripts/world-sim.ts [giorni]   (motore in memoria, orologio finto: un battito ogni 45 s simulati)
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const days = Number(process.argv[2] ?? 3);
// i comandi di prova dei moduli (conoscenze, rischio del Mediatore) servono alla misura delle informazioni
process.env.AETHER_DEV = "1";
const realNow = Date.now.bind(Date);
let fake = realNow();
Date.now = () => fake;

const { Store } = await import("../server/db.ts");
const { Game } = await import("../server/game.ts");
const { installSocial } = await import("../server/social.ts");
const { installIrc } = await import("../server/irc.ts");
const { installZones } = await import("../server/zones.ts");
const { installBio } = await import("../server/bio.ts");
const { installBbs } = await import("../server/bbs.ts");
const { installMalware } = await import("../server/malware.ts");
const { installOrgs } = await import("../server/orgs.ts");
const { installCrowd } = await import("../server/crowd.ts");
const { installLife } = await import("../server/life.ts");
const { installCitizens } = await import("../server/citizens.ts");
const { installStocks } = await import("../server/stocks.ts");
const { installFence } = await import("../server/fence.ts");
const { installStartups } = await import("../server/startups.ts");
const { installFronts } = await import("../server/fronts.ts");
const { installIntel } = await import("../server/intel.ts");
const { installLaw } = await import("../server/law.ts");
const { installBlackMarket } = await import("../server/blackmarket.ts");
const { installScars } = await import("../server/scars.ts");
const { installSurprises } = await import("../server/surprises.ts");
const { installDomino } = await import("../server/domino.ts");
const { installNemesis } = await import("../server/nemesis.ts");
const { installTurf } = await import("../server/turf.ts");
const { installLeaks } = await import("../server/leaks.ts");
const { installLongOps } = await import("../server/longops.ts");
const { installPlaces } = await import("../server/places.ts");
const { DEPTS, deptOf } = await import("../server/place-text.ts");
const { INTEL_FEE } = await import("../shared/intel.ts");
const { PEOPLE } = await import("../server/people.ts");
const { WORLD } = await import("../server/worldgen.ts");
const { fencePrice } = await import("../shared/rules.ts");
const { rivalPay, pressPay, blackmailPay, BLACKMAIL_RISK } = await import("../shared/leaks.ts");
const { MOLE_COST } = await import("../shared/longops.ts");

const NEWS_RE: Record<string, RegExp> = { talpe: /passava informazioni a qualcuno di fuori/,  buio: /al buio dopo il sabotaggio/, traslochi: /dopo l'ennesimo colpo/, aperture: /^Apre /, domino: /^Effetto domino/, retate: /Retata della Guardia/, scandali: /^Scandalo alla Guardia/, conquiste: /passa a /, contese: /Guerra di territorio/, aiuti: /rinforzi alla Guardia|Soldi e attrezzi dall'estero/, nemesi: /prende un caso tutto suo/ };
const dir = mkdtempSync(join(tmpdir(), "aether-sim-"));
const game = new Game(new Store(join(dir, "s.db")), { toast() {} });
const social = installSocial(game);
installIrc(game, social, () => {});
const zones = installZones(game);
installBio(game, zones);
const bbs = installBbs(game);
installMalware(game, bbs);
const orgs = installOrgs(game);
// le notizie si contano mentre escono (la Cronaca ne mostra solo le ultime)
const newsCount: Record<string, number> = {};
const origNews = orgs.news;
orgs.news = ((kind: Parameters<typeof origNews>[0], text: string, n: Parameters<typeof origNews>[2], feed?: boolean) => {
  for (const [k, re] of Object.entries(NEWS_RE)) if (re.test(text)) newsCount[k] = (newsCount[k] ?? 0) + 1;
  return origNews(kind, text, n, feed);
}) as typeof origNews;
installLife(game, bbs);
const citizens = installCitizens(game, zones, orgs);
const stocks = installStocks(game, orgs);
installFence(game);
installStartups(game, orgs, citizens);
installFronts(game, orgs);
installIntel(game, orgs, citizens);
installLaw(game, orgs);
installBlackMarket(game, orgs);
installScars(game, orgs);
installSurprises(game, orgs);
installDomino(game, orgs);
installNemesis(game, orgs);
installTurf(game, orgs, social);
installLeaks(game, orgs);
installLongOps(game, orgs, zones, citizens);
const crowd = process.env.SENZA_GENTE ? null : installCrowd(game, orgs); // SENZA_GENTE=1: il mondo com'era prima, per confronto
const places = crowd ? installPlaces(game, { orgs, zones, stocks, crowd }) : null;

// contatori
const count: Record<string, number> = {};
const bump = (k: string) => (count[k] = (count[k] ?? 0) + 1);
const prevBust = game.lifeBust;
game.lifeBust = (w = 1) => (bump(w < 1 ? "gente in custodia" : "abitanti in custodia"), prevBust?.(w));
const prevEm = game.onEmergency;
game.onEmergency = () => (bump("stati d'emergenza"), prevEm?.());
const prevOrgEvent = game.orgEvent;
game.orgEvent = (n, kind, who) => (bump(`evento ${kind}${who && [...game.agents.values()].some((x) => x.handle === who) ? "" : " (abitanti)"}`), prevOrgEvent?.(n, kind, who));
const prevArrest = game.arrest.bind(game);
game.arrest = (a, r) => (bump(a.npc ? "arresti di NPC" : "arresti di giocatori"), prevArrest(a, r));

const agent = game.createAgent("misura", "red", undefined, true);
const ask = (a: string, p: Record<string, unknown> = {}) => game.socialAct!(agent, a, p)!;
type Law = { trust: number; mood: string; rally: { side: string } | null; war24: { red: number; blue: number } };
type Black = { raid: unknown; zerodays: { fresh: number }[] };
const trust: number[] = [];
let rallyH = { red: 0, blue: 0 };
let raidH = 0;
let scandalH = 0;
const war0 = { ...game.meta.war };

const taleEnds = { bene: 0, male: 0, "così": 0 };
const ended = new Set<string>();
let crowdJobs = 0;
let lastLog = 0;
const facts = new Set<string>();
const special: number[] = [];
const STEP = 45_000;
const steps = Math.round((days * 86400_000) / STEP);
for (let i = 0; i < steps; i += 1) {
  fake += STEP;
  game.tick(STEP);
  if (crowd && i % 20 === 0) {
    for (const s of crowd.state.stories) if (s.end && !ended.has(s.id)) (ended.add(s.id), (taleEnds[s.end] += 1));
    for (const l of crowd.state.log) if (Number(l.id.slice(1)) > lastLog) ((lastLog = Number(l.id.slice(1))), l.tone === "colpo" && (crowdJobs += 1));
  }
  if (places && i % 20 === 0) for (const [id, f] of Object.entries(places.state.facts)) facts.add(`${id}${(f as { at: number }).at}`);
  if (places && i % 80 === 0) {
    const l = [...game.nodes.values()].filter((n) => !n.hidden && deptOf(n));
    special.push((l.filter((n) => places.moodOf(n)).length / l.length) * 100);
  }
  if (i % 80 === 0) {
    const l = ask("law").data as Law;
    trust.push(l.trust);
    if (l.rally) rallyH[l.rally.side as "red" | "blue"] += 1;
    if (l.mood === "scandalo") scandalH += 1;
    if ((ask("black").data as Black).raid) raidH += 1;
  }
}
const news = (ask("world").data as { news: { text: string }[] }).news;
const hits = (re: RegExp) => news.filter((n) => re.test(n.text)).length;
const black = ask("black").data as Black;
const turfView = ask("turf").data as { cities: { city: string; holder: { name: string } | null; contested: boolean }[] };

console.log(`== IL MONDO DA SOLO, ${days} giorni simulati (nessun giocatore attivo)`);
console.log(`  punti guerra: rossi +${game.meta.war.red - war0.red}, blu +${game.meta.war.blue - war0.blue}`);
for (const [k, v] of Object.entries(count)) console.log(`  ${k}: ${v}`);
console.log(`  abitanti finiti in custodia: ${count["abitanti in custodia"] ?? 0}`);
console.log(`  fiducia nella Guardia: min ${Math.min(...trust)}, max ${Math.max(...trust)}, fine ${trust.at(-1)} · ore di scandalo: ${scandalH}`);
console.log(`  ore con aiuto da fuori: ai rossi ${rallyH.red}, ai blu ${rallyH.blue} (su ${days * 24})`);
console.log(`  ore di retata: ${raidH} (su ${days * 24})`);
console.log(`  0-day: freschezza media a fine simulazione ${(black.zerodays.reduce((s, z) => s + z.fresh, 0) / black.zerodays.length).toFixed(2)}`);
console.log(`  città con presenza: ${turfView.cities.length} · tenute: ${turfView.cities.filter((c) => c.holder).length} (${[...new Set(turfView.cities.filter((c) => c.holder).map((c) => c.holder!.name))].join(", ")}) · contese: ${turfView.cities.filter((c) => c.contested).length}`);
console.log(`  notizie: ${Object.entries(newsCount).map(([k, v]) => `${k} ${v}`).join(" · ") || "nessuna di quelle contate"}`);

// ---- la gente: storie, traslochi, lavori persi, e chi è in giro adesso
if (crowd) {
  const st = crowd.state;
  const o = Object.values(st.over);
  const c = ask("crowd", { cmd: "pulse" }).data as { up: number; on: number; all: number; out: number };
  console.log("\n== LA GENTE");
  console.log(`  adesso: ${c.up} svegli su ${c.all}, ${c.on} in linea, ${c.out} per strada`);
  console.log(`  storie finite ${taleEnds.bene + taleEnds.male + taleEnds["così"]} (bene ${taleEnds.bene}, male ${taleEnds.male}, così così ${taleEnds["così"]}), in corso ${st.stories.filter((s) => !s.end).length}`);
  console.log(`  chi vive altrove ${o.filter((x) => x.city).length} · chi è senza lavoro per una storia ${o.filter((x) => x.trade === "senza").length} · in custodia ${o.filter((x) => (x.jail ?? 0) > fake).length} · coppie nate ${o.filter((x) => x.with).length / 2}`);
  console.log(`  colpi della gente: ${crowdJobs} · stato salvato: ${(JSON.stringify(st).length / 1024).toFixed(0)} kB`);
}

// ---- dentro i sistemi: fatti e giornate, e quanto rende un giorno passato a girare per le stanze
if (places) {
  console.log("\n== DENTRO I SISTEMI");
  console.log(`  fatti successi da soli: ${facts.size} (${(facts.size / days).toFixed(0)} al giorno) · sistemi con una giornata particolare: ${(special.reduce((x, y) => x + y, 0) / special.length).toFixed(0)}%`);
  for (const side of ["red", "blue"] as const) {
    const who = game.createAgent(`giro${side}`, side, undefined, true);
    const go = (p: Record<string, unknown>) => game.act(who.id, "place", p);
    who.credits = 20_000;
    let odd = 0;
    let lever = 0;
    let docs = 0;
    let n = 0;
    // un sistema per mestiere, quello di grado più alto fra 1 e 3: trenta sistemi in un giorno sono già tantissimi
    for (const d of DEPTS) {
      const at = [...game.nodes.values()].filter((x) => !x.hidden && !x.inner && deptOf(x)?.id === d.id && !["relay", "home", "gateway"].includes(x.kind) && game.tierOf(x) <= 3).sort((x, y) => game.tierOf(y) - game.tierOf(x))[0];
      if (!at) continue;
      game.reveal(who, at.id);
      if (!game.act(who.id, "connect", { chain: [at.id] }).ok) continue;
      const op = game.ops.get(who.id)!;
      op.access = "admin";
      op.frozenUntil = fake + 3600_000;
      n += 1;
      const spend = (f: () => void) => {
        const c = who.credits;
        f();
        return who.credits - c;
      };
      odd += spend(() => (go({ cmd: "odd", row: places.board(at).odd }), go({ cmd: "way", way: side === "red" ? "vendi" : "segnala" })));
      lever += spend(() => {
        for (const l of (go({ cmd: "view" }).data as { levers: { id: string; opts: { id: string }[]; blocked: string | null }[] }).levers) if (!l.blocked) go({ cmd: "pull", id: l.id, arg: l.opts[0]?.id ?? "" });
      });
      docs += spend(() => {
        for (const f of at.files) go({ cmd: "read", fileId: f.id }), go({ cmd: "find", fileId: f.id });
      });
      game.act(who.id, "disconnect", {});
      who.jailUntil = 0;
    }
    console.log(`  ${side === "red" ? "rosso" : "blu"}, ${n} stanze in un giorno: quadri ${odd} CR · leve ${lever} CR · documenti ${docs} CR`);
  }
}

// ---- informazioni: quanto rende un giorno di vendite al massimo
console.log("\n== INFORMAZIONI: un giorno di vendite al massimo");
const orgNodes = [...game.nodes.values()].filter((n) => n.gen && !n.hidden && !n.inner && orgs.isOrg(n) && game.tierOf(n) >= 1 && game.tierOf(n) <= 3);
const sample = orgNodes.sort(() => Math.random() - 0.5).slice(0, 13);
for (const n of sample) ask("intel", { cmd: "dev", cred: n.id, risk: 0, reset: true });
const c0 = agent.credits;
for (const n of sample.slice(0, 8)) ask("intel", { cmd: "broker", key: `cred:${n.id}` });
const broker = agent.credits - c0;
type View = { pieces: { key: string; fair: number }[] };
const pieces = (ask("intel").data as View).pieces;
const c1 = agent.credits;
for (const n of sample.slice(8)) {
  const p = pieces.find((x) => x.key === `cred:${n.id}`);
  if (p) ask("intel", { cmd: "list", key: p.key, price: Math.round(p.fair * 1.25) });
}
for (let k = 0; k < 40; k += 1) ask("intel", { cmd: "dev", npcBuy: true });
const npc = agent.credits - c1;
console.log(`  Mediatore, 8 password di grado 1-3: ${broker} CR`);
console.log(`  bancarella agli abitanti, 5 password a 1,25 volte il valore (commissione ${INTEL_FEE * 100}%): ${npc} CR`);
console.log(`  totale del giorno: ${broker + npc} CR`);

// ---- bottino con un contenuto: usarlo, o venderlo al ricettatore (un file di valore 6, 2 GQ)
console.log("\n== BOTTINO CON UN CONTENUTO: quanto rende usarlo, rispetto al ricettatore (file di valore 6)");
for (const tier of [1, 2, 3, 4]) {
  const fence = fencePrice(6, 2);
  console.log(`  grado ${tier}: ricettatore ~${fence} CR · concorrenza ${rivalPay(tier)} · giornale ${pressPay(tier)} (+8 fama) · ricatto atteso ${Math.round(blackmailPay(tier) * (1 - BLACKMAIL_RISK))}`);
}

// ---- giocatori: due talpe a testa e qualche abitante amico, per cinque giorni simulati
console.log("\n== QUATTRO GIOCATORI ROSSI, 5 giorni simulati: due talpe a testa, tre abitanti amici ciascuno");
const askAs = (a: typeof agent, act: string, p: Record<string, unknown> = {}) => game.socialAct!(a, act, p)!;
const players = [0, 1, 2, 3].map((i) => game.createAgent(`talpa${i}`, "red"));
const staff = PEOPLE.filter((p) => {
  const n = WORLD.nodes.find((x) => x.id === WORLD.employer[p.id]);
  return n && n.files.some((f) => !f.encryption) && n.adminId !== p.id;
}).slice(0, 8);
const friends = ["Corax", "Vex", "Mantis", "Nyx_77", "Tsuki", "Ohm"];
for (const [i, pl] of players.entries()) {
  pl.credits = 30000;
  for (const pp of staff.slice(i * 2, i * 2 + 2)) {
    askAs(pl, "cit", { cmd: "dev", id: pp.id, meet: true, set: { debt: 6500, fired: null, warned: 0, cd: {} } });
    askAs(pl, "cit", { cmd: "investigate", id: pp.id });
    askAs(pl, "longop", { cmd: "mole", pid: pp.id });
  }
  for (const h of friends.slice(i % 3, (i % 3) + 3)) askAs(pl, "life", { cmd: "favor", handle: h, value: 60 });
}
const moles0 = players.reduce((s, pl) => s + ((askAs(pl, "longop").data as { ops: unknown[] }).ops.length), 0);
const store0 = players.map((pl) => pl.storage.length);
const mail0 = players.map((pl) => pl.mail.length);
for (let i = 0; i < Math.round((5 * 86400_000) / STEP); i += 1) {
  fake += STEP;
  game.tick(STEP);
}
let fileValue = 0;
let files = 0;
let contents = 0;
for (const [i, pl] of players.entries())
  for (const st of pl.storage.slice(store0[i])) {
    if (!st.key.startsWith("st_mole")) continue;
    files += 1;
    if (st.content) contents += 1;
    fileValue += Math.round(game.priceOf(st) * (game.fenceDemand?.(st) ?? 1));
  }
const mails = players.reduce((s, pl, i) => s + pl.mail.slice(0, pl.mail.length - mail0[i]!).length, 0);
const favorMails = players.reduce((sum, pl, i) => sum + pl.mail.slice(0, pl.mail.length - mail0[i]!).filter((m) => m.subject === "Un favore").length, 0);
const favors = [...game.missions.values()].filter((m) => m.title.startsWith("Favore per") && players.some((pl) => pl.id === m.ownerId));
console.log(`  talpe piazzate: ${moles0} (costo ${moles0 * MOLE_COST} CR) · scoperte: ${newsCount.talpe ?? 0}`);
console.log(`  file portati dalle talpe: ${files} (${contents} con un contenuto) · valore al ricettatore: ${fileValue} CR`);
console.log(`  lettere ricevute (password, avvisi, esiti): ${mails}`);
console.log(`  favori chiesti: ${favorMails} · paga media (degli ultimi ancora in bacheca) ${favors.length ? Math.round(favors.reduce((s, m) => s + m.reward, 0) / favors.length) : 0} CR, più un numero nascosto o 800 CR se fatti`);
process.exit(0);
