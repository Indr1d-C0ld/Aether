// Il mondo intero: tutti i sistemi, nell'ordine in cui si agganciano. Lo montano il server (main.ts) e le prove
// (scripts/fuzz.ts, scripts/collaudo.ts): un sistema nuovo si aggiunge qui, e nessuno può dimenticarselo.
import type { Game } from "./game.ts";
import { installSocial } from "./social.ts";
import { installIrc } from "./irc.ts";
import { installZones } from "./zones.ts";
import { installBio } from "./bio.ts";
import { installBbs } from "./bbs.ts";
import { installMalware } from "./malware.ts";
import { installLife } from "./life.ts";
import { installOrgs } from "./orgs.ts";
import { installCitizens } from "./citizens.ts";
import { installStocks } from "./stocks.ts";
import { installFence } from "./fence.ts";
import { installStartups } from "./startups.ts";
import { installFronts } from "./fronts.ts";
import { installIntel } from "./intel.ts";
import { installLaw } from "./law.ts";
import { installBlackMarket } from "./blackmarket.ts";
import { installScars } from "./scars.ts";
import { installSurprises } from "./surprises.ts";
import { installDomino } from "./domino.ts";
import { installNemesis } from "./nemesis.ts";
import { installTurf } from "./turf.ts";
import { installLeaks } from "./leaks.ts";
import { installLongOps } from "./longops.ts";
import { installHeist } from "./heist.ts";
import { installAway } from "./away.ts";
import { installRooms } from "./rooms.ts";
import { installCrowd } from "./crowd.ts";
import { installBlock } from "./block.ts";
import { installShops } from "./shops.ts";
import { installTravel } from "./travel.ts";
import { installRadio } from "./radio.ts";
import { installSite } from "./site.ts";
import { installPhoto } from "./photo.ts";
import { installAgency } from "./agency.ts";
import { installBench } from "./bench.ts";
import { installCalls } from "./calls.ts";
import { installCourt } from "./court.ts";
import { installAlias } from "./alias.ts";
import { installVan } from "./van.ts";
import { installLoners } from "./loners.ts";
import { installOnAir } from "./onair.ts";
import { installSky } from "./sky.ts";
import { installOrbit } from "./orbit.ts";
import { installRobot } from "./robot.ts";
import { installNumbers } from "./numbers.ts";
import { installSlow } from "./slow.ts";
import { installMargin } from "./margin.ts";
import { installTraffic } from "./traffic.ts";
import { installSala } from "./sala.ts";
import { installLedger } from "./ledger.ts";
import { installToday } from "./today.ts";
import { installPlaces } from "./places.ts";

export type World = ReturnType<typeof installWorld>;

export function installWorld(game: Game, ircOut: Parameters<typeof installIrc>[2]) {
  const social = installSocial(game);
  const irc = installIrc(game, social, ircOut);
  // la chat passa da Game.act come le altre azioni: «irc» (una riga scritta) e «ircSync» (ricollega le finestre)
  const socialAct = game.socialAct;
  game.socialAct = (agent, a, p) => {
    if (a === "irc") return irc.input(agent, String(p.text ?? ""), String(p.where ?? "*"));
    if (a === "ircSync") return irc.connected(agent), { ok: true };
    return socialAct?.(agent, a, p) ?? null;
  };

  const zones = installZones(game);
  installBio(game, zones);
  const bbs = installBbs(game);
  const malware = installMalware(game, bbs);
  const orgs = installOrgs(game);
  const life = installLife(game, bbs);
  const citizens = installCitizens(game, zones, orgs);
  const stocks = installStocks(game, orgs);
  const fence = installFence(game);
  const startups = installStartups(game, orgs, citizens);
  installFronts(game, orgs);
  const intel = installIntel(game, orgs, citizens);
  const law = installLaw(game, orgs);
  const black = installBlackMarket(game, orgs);
  const scars = installScars(game, orgs);
  installSurprises(game, orgs);
  const domino = installDomino(game, orgs);
  const nemesis = installNemesis(game, orgs);
  const turf = installTurf(game, orgs, social);
  installLeaks(game, orgs);
  const longops = installLongOps(game, orgs, zones, citizens);
  const heist = installHeist(game, orgs);
  const den = installRooms(game);
  const crowd = installCrowd(game, orgs);
  const places = installPlaces(game, { orgs, zones, stocks, crowd });
  const shops = installShops(game, crowd);
  const block = installBlock(game, crowd, shops);
  const travel = installTravel(game, crowd, shops, block);
  const radio = installRadio(game, crowd, shops, block, travel);
  const site = installSite(game, orgs, crowd, shops, block, travel);
  const photo = installPhoto(game, crowd, shops, block, travel, radio, site);
  const bench = installBench(game, crowd, shops, block, travel);
  const agency = installAgency(game, crowd, shops, block, travel, site, bench);
  const onair = installOnAir(game, { crowd, shops, travel, orgs, law, agency, radio });
  const calls = installCalls(game, { crowd, shops, law, agency, onair, site });
  const van = installVan(game, { crowd, shops, travel, site, agency, onair, calls });
  onair.wheels = van.ready;
  const loners = installLoners(game, { crowd, travel, onair, van });
  const court = installCourt(game, { crowd, shops });
  const alias = installAlias(game, { crowd, shops, travel });
  const sky = installSky(game, { crowd, orgs, shops, travel, scars });
  const orbit = installOrbit(game, { crowd, orgs, shops, travel, sky });
  const robot = installRobot(game, { crowd, shops, travel, site });
  const numbers = installNumbers(game, { crowd, shops, travel, site });
  const slow = installSlow(game, { crowd, shops, travel, site, block, photo, robot, numbers });
  const margin = installMargin(game);
  const traffic = installTraffic(game, { margin, crowd, shops, travel, site, agency, alias, stocks, sky, orbit, robot, numbers });
  const sala = installSala(game, { margin, crowd, shops, travel, site, agency, stocks, orgs, radio, onair, van, orbit, robot, traffic });
  const ledger = installLedger(game, { crowd, shops, travel, stocks });
  const today = installToday(game, { crowd, shops, block, travel, orgs, sky, orbit, robot, numbers, slow, traffic, sala });
  const away = installAway(game, orgs);
  { const { leave, back } = away; (away.leave = (a) => (leave(a), margin.leave(a))), (away.back = (a, t) => (back(a, t), margin.back(a))); }

  /** i sistemi che tengono uno stato proprio, da salvare */
  const keep = { irc, bbs, malware, life, orgs, citizens, stocks, fence, intel, law, black, scars, domino, nemesis, turf, longops, startups, away, heist, den, crowd, places, shops, block, travel, radio, site, photo, bench, agency, onair, calls, van, loners, court, alias, sky, orbit, robot, numbers, slow, traffic, sala, margin, ledger, today };
  return { ...keep, social, zones, keep };
}

/**
 * Tutto il mondo in una transazione sola: i crediti spesi e quello che hanno comprato arrivano su disco insieme, o nessuno dei due.
 * Un modulo che si rompe non impedisce agli altri di salvare; se è il disco a protestare non si perde niente, e ci riprova il giro dopo.
 * È l'unica strada per salvare: `game.flush()` da solo scrive i crediti spesi senza quello che hanno comprato.
 * Restituisce i moduli che non sono riusciti a salvare.
 */
export function saveWorld(game: Game, keep: Record<string, { save: () => void }>, faults?: { server: (where: string, err: unknown) => void; save: () => void }): string[] {
  const broken: string[] = [];
  game.store.transaction(() => {
    for (const [name, m] of Object.entries(keep))
      try {
        game.store.transaction(() => m.save());
      } catch (err) {
        broken.push(name);
        faults?.server(`salvataggio di ${name}`, err);
      }
    faults?.save();
    game.flush();
  });
  return broken;
}
