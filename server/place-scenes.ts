// Contratti nelle stanze dei mestieri: qui non si copia un file, si gira una manopola (server/places.ts).
// Le gesta sono «pl:odd» (trovare cosa non torna), «pl:read» (leggere un documento), «pl:lever» e «pl:<stanza>.<leva>».
import type { DeptId } from "../shared/places.ts";
import type { Scene, SceneCtx, SNode } from "./scenarios.ts";

type Maker = (c: SceneCtx) => Scene | null;
type Plan = { id: string; dept: DeptId | DeptId[]; title: string; brief: (n: SNode, c: SceneCtx, z?: SNode) => string; goals: (n: SNode, z?: SNode) => { deed: string; label: string; n?: number; free?: boolean; other?: boolean }[]; reward: number; xp: number; minXp?: number; tier?: number; minTier?: number };

function make(side: "red" | "blue", p: Plan): Maker {
  return (c) => {
    const at = (d: DeptId) => {
      const l = c.dept(d, p.minTier ?? 0);
      return l.length ? c.pick(l) : null;
    };
    const two = Array.isArray(p.dept);
    const n = at(two ? (p.dept as DeptId[])[0]! : (p.dept as DeptId));
    const z = two ? at((p.dept as DeptId[])[1]!) : null;
    if (!n || (two && (!z || z.id === n.id))) return null;
    const goals = p.goals(n, z ?? undefined);
    return {
      id: p.id, faction: side, type: side === "red" ? "chain" : "audit", nodeId: n.id, title: p.title, brief: p.brief(n, c, z ?? undefined),
      ...(side === "blue" ? { clientNodes: [n.id, ...(z ? [z.id] : [])] } : {}),
      objectives: goals.map((g) => ({ deed: g.deed, n: g.n ?? 1, label: g.label, ...(g.free ? {} : { nodeId: g.other ? z!.id : n.id }) })),
      reward: p.reward, xp: p.xp, minXp: p.minXp ?? 200, tier: p.tier ?? 1,
    };
  };
}

const RED: Plan[] = [
  { id: "p-rouge", dept: "casino", title: "Ventisette rosso", brief: (n, c) => `${c.client} ha perso tutto da ${n.org}, e non per sfortuna. Entra nella sala, trucca la ruota una volta sola e scopri chi, su quel quadro, vince come non dovrebbe.`, goals: (n) => [{ deed: "pl:casino.trucca", label: `Trucca la ruota da ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1200, xp: 210 },
  { id: "p-onair", dept: "regia", title: "Il segnale pirata", brief: (n, c) => `Novembre 1987, Chicago: novanta secondi di maschera di gomma, e nessuno ha mai saputo chi fosse. A ${c.client} ne bastano quaranta, da ${n.org}. Che cosa dire lo scegli tu.`, goals: (n) => [{ deed: "admin", label: `Diventa admin da ${n.org}` }, { deed: "pl:regia.interrompi", label: `Interrompi la trasmissione di ${n.org}` }], reward: 1900, xp: 300, minXp: 700, tier: 2 },
  { id: "p-pizza", dept: "bancone", title: "Trenta pizze per nessuno", brief: (n) => `Il piano è semplice: mentre contano le pizze non guardano gli schermi. Falle partire da ${n.org}, poi leggi qualche documento in giro, con calma, a stomaco pieno.`, goals: (n) => [{ deed: "pl:bancone.trenta", label: `Manda trenta pizze da ${n.org}` }, { deed: "pl:read", n: 3, free: true, label: "Leggi 3 documenti, dove vuoi" }], reward: 900, xp: 160, minXp: 0, tier: 0 },
  { id: "p-weather", dept: "pompe", title: "Domani, nebbia", brief: (n, c) => `${c.client} deve attraversare ${n.city || "la città"} senza farsi vedere, e le previsioni danno sole. Le nuvole si comandano da ${n.org}. Cambia il tempo.`, goals: (n) => [{ deed: "pl:pompe.cielo", label: `Cambia il tempo da ${n.org}` }], reward: 1100, xp: 200, minXp: 400 },
  { id: "p-grades", dept: "aule", title: "La F di biologia", brief: (n, c) => `«È anche una questione di principio», dice ${c.client}. È soprattutto una questione di estate. Entra da ${n.org}, cambia un voto, e già che ci sei guarda quale altro voto non torna.`, goals: (n) => [{ deed: "pl:aule.voto", label: `Cambia un voto da ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 900, xp: 160, minXp: 0, tier: 0 },
  { id: "p-jam", dept: ["semafori", "cassette"], title: "Un lavoro all'italiana", brief: (n, c, z) => `Tre automobili piccole, un ingorgo grande, e una cassetta da ${z!.org}. ${c.client} vuole i semafori di ${n.org} dalla sua parte prima che si apra il caveau.`, goals: (n, z) => [{ deed: "pl:semafori.ingorgo", label: `Crea un ingorgo da ${n.org}` }, { deed: "pl:cassette.cassetta", other: true, label: `Apri una cassetta da ${z!.org}` }], reward: 2600, xp: 380, minXp: 1100, tier: 3 },
  { id: "p-short", dept: "linea", title: "Il pezzo che manca", brief: (n, c) => `${c.client} ha scommesso contro ${n.org}, e la linea va troppo bene. Rallentala, poi leggi due documenti là dentro: vuole sapere quanto manca al crollo.`, goals: (n) => [{ deed: "pl:linea.rallenta", label: `Rallenta la linea di ${n.org}` }, { deed: "pl:read", n: 2, label: `Leggi 2 documenti da ${n.org}` }], reward: 1500, xp: 240, minXp: 400 },
  { id: "p-fog", dept: "centrale", title: "Tutte le unità", brief: (n, c) => `«A tutte le unità.» È la frase che ${c.client} vuole sentire alla radio, e la vuole sentire lontana. Da ${n.org}: manda le volanti dall'altra parte della città.`, goals: (n) => [{ deed: "pl:centrale.altrove", label: `Manda altrove le volanti di ${n.org}` }], reward: 1300, xp: 220, minXp: 500, minTier: 1, tier: 2 },
  { id: "p-tour", dept: "sportello", title: "Trenta mestieri", brief: (n, c) => `${c.client} scrive un romanzo e dice che i posti veri si capiscono dalle manopole. Muovi una leva in quattro sistemi diversi, dove capita. Magari comincia da ${n.org}.`, goals: () => [{ deed: "pl:lever", n: 4, free: true, label: "Muovi una leva in 4 occasioni" }], reward: 1400, xp: 240 },
  { id: "p-snoop", dept: "tabulati", title: "Cosa non torna", brief: (n, c) => `${c.client} paga per le stranezze, non per i file. Guarda i quadri di tre sistemi e trova la riga che mente. Da ${n.org}, dicono, ce n'è una bella.`, goals: () => [{ deed: "pl:odd", n: 3, free: true, label: "Trova cosa non torna in 3 sistemi" }], reward: 1500, xp: 260, minXp: 300 },
  { id: "p-radar", dept: "radar", title: "Facciamo un gioco?", brief: (n, c) => `Un puntino verde su uno schermo tondo, per venti minuti. ${c.client} non spiega perché. ${n.org} non ha mai avuto un falso allarme: questo lo renderà credibile.`, goals: (n) => [{ deed: "admin", label: `Diventa admin da ${n.org}` }, { deed: "pl:radar.eco", label: `Fai comparire un'eco da ${n.org}` }], reward: 3200, xp: 460, minXp: 1600, tier: 4 },
  { id: "p-title", dept: "bozze", title: "Quarto potere", brief: (n, c) => `«La gente penserà quello che le dico io di pensare.» ${c.client} vuole un titolo diverso, domattina, sulla prima pagina di ${n.org}. Quale, lo decidi tu.`, goals: (n) => [{ deed: "pl:bozze.titolo", label: `Cambia un titolo da ${n.org}` }], reward: 1500, xp: 240, minXp: 600, tier: 2 },
  { id: "p-dark", dept: ["quadro", "torre"], title: "Quando va via la luce", brief: (n, c, z) => `Mezz'ora di buio, e a ${z!.org} un ascensore fermo con dentro la persona giusta. ${c.client} aspetta sulle scale. Comincia da ${n.org}.`, goals: (n, z) => [{ deed: "pl:quadro.buio", label: `Togli la luce da ${n.org}` }, { deed: "pl:torre.ascensori", other: true, label: `Ferma gli ascensori di ${z!.org}` }], reward: 2400, xp: 360, minXp: 1000, tier: 3 },
  { id: "p-heart", dept: "esperimenti", title: "Una virgola", brief: (n, c) => `${c.client} ci ha lavorato dodici anni e hanno scritto un altro nome sulla targa. Vuole una virgola spostata, da ${n.org}, e vuole sapere quale prova hanno truccato.`, goals: (n) => [{ deed: "pl:esperimenti.parametro", label: `Cambia un parametro da ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1700, xp: 270, minXp: 600, tier: 2 },
];

const BLUE: Plan[] = [
  { id: "p-ledger", dept: ["cassette", "borsa"], title: "Seguire i centesimi", brief: (n, _c, z) => `Qualcosa passa da ${n.org} e finisce sul tabellone di ${z!.org}. Guarda i due quadri e trova le righe che non tornano.`, goals: (n, z) => [{ deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }, { deed: "pl:odd", other: true, label: `Trova cosa non torna da ${z!.org}` }], reward: 1700, xp: 270, minXp: 400, tier: 2 },
  { id: "p-ward", dept: "corsia", title: "Reparto silenzioso", brief: (n) => `${n.org} ha cartelle che si contraddicono, e qualcuno prima o poi si farà male. Rimettile in ordine, poi trova la riga del quadro che non quadra.`, goals: (n) => [{ deed: "pl:corsia.cartelle", label: `Rimetti in ordine le cartelle di ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1100, xp: 190, minXp: 0, tier: 0 },
  { id: "p-patrol", dept: "centrale", title: "Stanotte non succede niente", brief: (n, c) => `${c.client} vuole una notte tranquilla a ${n.city || "casa"}, una sola. Disponi le pattuglie da ${n.org}: chi aveva un piano lo rimanderà.`, goals: (n) => [{ deed: "pl:centrale.pattuglia", label: `Disponi le pattuglie da ${n.org}` }], reward: 1000, xp: 180 },
  { id: "p-review", dept: "codice", title: "Quattro occhi", brief: (n) => `Una versione esce domani, e nessuno l'ha riletta. Da ${n.org} cercano due occhi in più: rileggi le modifiche, e apri due documenti per capire chi ha fretta.`, goals: (n) => [{ deed: "pl:codice.rileggi", label: `Rileggi le modifiche di ${n.org}` }, { deed: "pl:read", n: 2, label: `Leggi 2 documenti da ${n.org}` }], reward: 1200, xp: 200 },
  { id: "p-signal", dept: "regia", title: "Niente maschere, stavolta", brief: (n) => `Dopo l'ultima interruzione, da ${n.org} guardano gli schermi con la mano sull'interruttore. Proteggi il segnale e trova la riga del palinsesto che nessuno sa spiegare.`, goals: (n) => [{ deed: "pl:regia.segnale", label: `Proteggi il segnale di ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1400, xp: 230, minXp: 300 },
  { id: "p-dock", dept: ["porto", "viaggi"], title: "Bagaglio non accompagnato", brief: (n, _c, z) => `Un container pesa troppo, un passeggero viaggia leggero. Rifai la pesa da ${n.org} e guarda le partenze di ${z!.org}: è la stessa persona.`, goals: (n, z) => [{ deed: "pl:porto.pesa", label: `Rifai la pesa da ${n.org}` }, { deed: "pl:odd", other: true, label: `Trova cosa non torna da ${z!.org}` }], reward: 1600, xp: 250, minXp: 400, tier: 2 },
  { id: "p-water", dept: "pompe", title: "Un bicchiere d'acqua", brief: (n, c) => `${c.client} ha portato un campione in un barattolo di marmellata, e le analisi di ${n.org} dicono che va tutto bene. Rifalle.`, goals: (n) => [{ deed: "pl:pompe.filtri", label: `Rifai le analisi da ${n.org}` }, { deed: "pl:read", n: 1, label: `Leggi un documento da ${n.org}` }], reward: 1000, xp: 170, minXp: 0, tier: 0 },
  { id: "p-stop", dept: "esperimenti", title: "Consenso informato", brief: (n, c) => `Le firme dei volontari sembrano tutte della stessa mano. ${c.client} non chiede di chi: chiede di fermare la prova. Il laboratorio è ${n.org}.`, goals: (n) => [{ deed: "pl:esperimenti.sospendi", label: `Sospendi la prova da ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1700, xp: 270, minXp: 500, tier: 2 },
  { id: "p-clerk", dept: "sportello", title: "L'impiegato modello", brief: (n) => `Da ${n.org} i conti tornano sempre, ed è questo il problema. Rimetti in fila l'archivio e trova la pratica troppo perfetta.`, goals: (n) => [{ deed: "pl:sportello.ordine", label: `Rimetti in fila l'archivio di ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 1000, xp: 180, minXp: 0, tier: 0 },
  { id: "p-radar", dept: "radar", title: "Era una cicogna", brief: (n) => `${n.org} non dorme da tre notti per un puntino che va e viene. Verificalo, e guarda chi cancella le righe dallo schermo.`, goals: (n) => [{ deed: "pl:radar.verifica", label: `Verifica un'eco da ${n.org}` }, { deed: "pl:odd", label: `Trova cosa non torna da ${n.org}` }], reward: 2300, xp: 340, minXp: 1100, tier: 3 },
];

export const PLACE_RED = RED.map((p) => make("red", p));
export const PLACE_BLUE = BLUE.map((p) => make("blue", p));
