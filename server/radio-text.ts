// Che cosa passa nell'aria: i segnali, quello che dicono, i cloni e a che cosa servono, le parole d'ordine, gli aggeggi nelle reti
// e quelli in tasca alla gente, chi chiede una prova, l'esame da radioamatore. {p} è una persona, {o} un'azienda, {c} una città.
import type { Resident } from "./crowd-gen.ts";
import type { TEff, TOpt } from "./travel-text.ts";
import type { ShopKind } from "../shared/shops.ts";
import type { Band, Demod, Filter, Motion, Sec, SigKind, TaskKind } from "../shared/radio.ts";

/** expo: quanto ti fai notare; nodes: sistemi scoperti; badge: ore di badge da operatore; pass: un viaggio in treno gratis; blank: supporti vuoti. */
export type REff = TEff & { expo?: number; nodes?: number; badge?: number; pass?: boolean; blank?: number; ethics?: number; war?: number };
export type ROpt = Omit<TOpt, "eff" | "bad"> & { eff: REff; bad?: REff };
export type RCtx = { city: string; aboard: "treno" | "nave" | "aereo" | null; hour: number; night: boolean; sky: string; port: boolean; hub: boolean; shops: ShopKind[]; orgs: number; parabola: boolean };
export type SigDef = {
  id: string; band: Band; demod: Demod; bw: Filter; motion: Motion; kind: SigKind; w: number; label: string; hint: string; says: string[]; eff?: REff;
  fit?: (c: RCtx) => boolean; who?: (r: Resident) => boolean; org?: boolean; clone?: string; roll?: boolean;
};
const day = (c: RCtx) => !c.night;
const land = (c: RCtx) => !c.aboard;
const job = (...l: string[]) => (r: Resident) => l.includes(r.trade.id);
const hob = (...l: string[]) => (r: Resident) => r.hobbies.some((h) => l.includes(h));

// ------------------------------------------------------------------ i segnali
export const SIGNALS: SigDef[] = [
  // onde corte
  { id: "numeri", band: "corte", demod: "am", bw: 1, motion: "pendolo", kind: "numeri", w: 5, label: "La stazione dei numeri", hint: "Una voce che conta. Non smette mai.", says: ["Cinque cifre, una pausa, altre cinque cifre. Poi una musichetta da carillon."], eff: { xp: 12 } },
  { id: "oltremare", band: "corte", demod: "am", bw: 2, motion: "pendolo", kind: "voce", w: 4, label: "Un'emittente dall'altra parte del mondo", hint: "Musica, e una lingua che non conosci.", fit: (c) => c.night, says: ["Un notiziario intero, e l'unica parola che capisci è «ombrello».", "Due ore di fisarmonica, poi una voce che saluta qualcuno per nome.", "Una lezione di lingua. Alla fine sai dire «dov'è la stazione» in un posto che non troverai mai."], eff: { xp: 10 } },
  { id: "pirata", band: "corte", demod: "am", bw: 1, motion: "pendolo", kind: "voce", w: 3, label: "Una radio pirata", hint: "Trasmette da una nave, o da una cantina.", says: ["«Siamo ancora qui.» È tutto quello che dice, fra un disco e l'altro.", "Leggono le lettere di chi ascolta. Una arriva da {c}.", "Un disco che non è mai uscito. Il graffio alla fine è sempre lo stesso."], eff: { xp: 10, fame: 1 } },
  { id: "stazione", band: "vhf", demod: "fm", bw: 2, motion: "fisso", kind: "voce", w: 0, label: "Una stazione senza licenza", hint: "Musica, una voce, e una sigla che torna ogni quarto d'ora.", fit: () => false, says: ["Fra un disco e l'altro si sente una sedia che scricchiola. È in diretta davvero.", "Leggono una lettera arrivata da {c}. Si sente la carta.", "La sigla, l'ora esatta, un disco. Nessuno, qui, ha chiesto il permesso."], eff: { xp: 10 } },
  { id: "chiacchiera", band: "corte", demod: "am", bw: 0, motion: "pendolo", kind: "voce", w: 4, label: "Due radioamatori che chiacchierano", hint: "Voci strette strette, come dentro un barattolo.", who: hob("radio", "saldatore"), says: ["{p} spiega a qualcuno in Australia come si salda un condensatore. Per la terza volta.", "{p} e un amico confrontano il tempo che fa. Sono a novemila chilometri, e piove da tutte e due le parti.", "{p} saluta con un «settantatré», che in radio vuol dire «ti voglio bene, ma ho cena»."], eff: { trust: 3, xp: 8 } },
  { id: "canale19", band: "corte", demod: "am", bw: 1, motion: "raffiche", kind: "voce", w: 3, label: "Camionisti sul canale 19", hint: "Frasi corte, e un clacson ogni tanto.", who: job("camion", "corriere"), says: ["{p} avvisa tutti: posto di blocco all'uscita nord, e il caffè dell'autogrill è peggiorato.", "{p} racconta la storia del camion fantasma. In fondo al rettilineo, tutti rallentano."], eff: { heat: -1, trust: 2 } },
  { id: "mare", band: "corte", demod: "am", bw: 1, motion: "fisso", kind: "voce", w: 4, label: "Il bollettino del mare", hint: "Una voce calma che elenca posti d'acqua.", fit: (c) => c.port || c.aboard === "nave", says: ["Mare lungo, vento da ovest, visibilità buona. Detto così, sembra una poesia.", "Burrasca forza otto in un punto che ha un nome bellissimo."], eff: { xp: 8 } },
  { id: "orario", band: "corte", demod: "impulsi", bw: 0, motion: "fisso", kind: "voce", w: 3, label: "Il segnale orario", hint: "Un battito al secondo. Preciso.", says: ["Batte il secondo da prima che nascessi. Rimetti a posto tutti gli orologi di casa.", "Al minuto esatto c'è un colpo più lungo. Aspettarlo è una cosa che calma."], eff: { heat: -1, xp: 5 } },
  { id: "morse", band: "corte", demod: "impulsi", bw: 0, motion: "pendolo", kind: "voce", w: 4, label: "Telegrafia", hint: "Punti e linee, a mano. Si sente dalla fretta.", says: ["Qualcuno batte a mano, e ogni tanto sbaglia la stessa lettera. Dopo un po' la riconosci come una voce.", "«Qui piove. Ho finito il caffè. Passo.» In Morse sembra più importante."], eff: { xp: 14 } },
  { id: "faxmeteo", band: "corte", demod: "dati", bw: 1, motion: "fisso", kind: "immagine", w: 4, label: "Un fax del tempo", hint: "Un cigolio regolare, riga dopo riga.", says: ["Una carta del tempo, disegnata a mano da qualcuno che ha una bella calligrafia."], eff: { xp: 25 } },
  { id: "telescrivente", band: "corte", demod: "dati", bw: 0, motion: "fisso", kind: "voce", w: 3, label: "Una telescrivente", hint: "Due note che si rincorrono velocissime.", says: ["Prezzi del grano, ripetuti finché qualcuno non risponde. Nessuno risponde.", "Un'agenzia di stampa che ha chiuso nel 2011. La macchina non lo sa."], eff: { xp: 12, fame: 1 } },
  { id: "ronzio", band: "corte", demod: "am", bw: 2, motion: "raffiche", kind: "mistero", w: 2, label: "Il ronzio", hint: "Un ronzio che si accende e si spegne. Da quarant'anni.", says: ["Un ronzio ogni due secondi. Poi, per un attimo, dietro si sente una stanza: una sedia, un colpo di tosse."], eff: { xp: 30 } },
  { id: "eco", band: "corte", demod: "am", bw: 1, motion: "deriva", kind: "mistero", w: 1, label: "L'eco in ritardo", hint: "Una trasmissione che si ripete, qualche secondo dopo.", fit: (c) => c.night, says: ["La stessa voce, otto secondi dopo. Nessuno ha mai spiegato dove passi nel frattempo."], eff: { xp: 40 } },
  // vhf
  { id: "quartiere", band: "vhf", demod: "fm", bw: 2, motion: "fisso", kind: "voce", w: 5, label: "La radio di quartiere", hint: "Larga, forte, con molta pubblicità.", fit: land, says: ["Offerta speciale sui materassi, poi una canzone, poi di nuovo i materassi.", "Qualcuno dedica un pezzo «a chi ha preso la mia bicicletta: la catena salta, stai attento».", "Le notizie del quartiere: tre lampioni spenti, un gatto ritrovato, un gatto perso."], eff: { xp: 6 } },
  { id: "torre", band: "vhf", demod: "am", bw: 0, motion: "raffiche", kind: "voce", w: 5, label: "La torre di controllo", hint: "Frasi brevissime. Nessuno alza la voce.", fit: (c) => c.hub || c.aboard === "aereo", says: ["«Autorizzato all'atterraggio, vento calmo.» La persona più tranquilla del mondo ha dodici aerei in coda.", "Un pilota chiede di girare ancora una volta sulla città: a bordo c'è una bambina che la vede per la prima volta."], eff: { xp: 12 } },
  { id: "taxi", band: "vhf", demod: "fm", bw: 1, motion: "raffiche", kind: "voce", w: 5, label: "Il radiotaxi", hint: "Indirizzi, sospiri, indirizzi.", fit: land, who: job("taxi"), says: ["{p} riferisce alla centrale di avere a bordo qualcuno che parla da solo di porte aperte. Prendi nota.", "{p} chiede se è normale che un cliente paghi con una busta. La centrale dice: dipende dalla busta."], eff: { secret: true, trust: 1 } },
  { id: "portuale", band: "vhf", demod: "fm", bw: 1, motion: "raffiche", kind: "voce", w: 4, label: "Il canale del porto", hint: "Nomi di navi e numeri di banchina.", fit: (c) => c.port || c.aboard === "nave", says: ["Un rimorchiatore e una petroliera si danno del lei.", "Un container va scaricato «senza passare dal piazzale». Lo ripetono due volte."], eff: { xp: 12, secret: true } },
  { id: "ronda", band: "vhf", demod: "fm", bw: 0, motion: "raffiche", kind: "voce", w: 4, label: "Una guardia in ronda", hint: "Ogni quarto d'ora: «tutto tranquillo».", fit: (c) => c.night && !c.aboard, who: job("guardia", "custode"), says: ["{p} dice «tutto tranquillo» e poi sbadiglia dentro il microfono. Adesso sai a che ora passa.", "{p} chiede alla centrale se i piccioni contano come intrusione."], eff: { line: 12, trust: 1 } },
  { id: "manovra", band: "vhf", demod: "fm", bw: 1, motion: "raffiche", kind: "voce", w: 3, label: "Radio di manovra", hint: "Fischi, binari, numeri di vagone.", fit: (c) => c.aboard !== "nave" && c.aboard !== "aereo", says: ["«Vagone nove, indietro piano. Piano. Ho detto piano.» Poi un rumore.", "Decidono quale treno far aspettare. Ognuno propone quello di un altro."], eff: { xp: 8 } },
  { id: "microfono", band: "vhf", demod: "fm", bw: 1, motion: "fisso", kind: "voce", w: 3, label: "Un radiomicrofono rimasto acceso", hint: "Un fruscio di stoffa, passi, una porta.", fit: (c) => day(c) && land(c), says: ["Qualcuno ha finito la conferenza e non ha spento il microfono. Quello che dice in corridoio è molto più interessante.", "Venti minuti di applausi, poi il bagno, poi una telefonata che non avresti dovuto sentire."], eff: { secret: true, ethics: -1 } },
  { id: "cercapersone", band: "vhf", demod: "dati", bw: 1, motion: "raffiche", kind: "voce", w: 4, label: "Cercapersone", hint: "Uno strillo di dati, poi silenzio.", fit: land, says: ["«RICHIAMARE REPARTO 4.» «PORTA IL LATTE.» «RICHIAMARE REPARTO 4 SUBITO.» In chiaro, per tutta la città.", "Un ristorante chiama i tavoli: il 12 aspetta da un'ora, e adesso lo sai anche tu."], eff: { xp: 15 } },
  { id: "satmeteo", band: "vhf", demod: "fm", bw: 2, motion: "deriva", kind: "immagine", w: 4, label: "Un satellite del tempo", hint: "Tic-tac veloce, e scivola: sta passando sopra di te.", says: ["Il pianeta visto da ottocento chilometri, una riga alla volta. Da qualche parte lì sotto ci sei tu."], eff: { xp: 35 } },
  { id: "sonda", band: "vhf", demod: "dati", bw: 1, motion: "deriva", kind: "immagine", w: 3, label: "Un pallone sonda", hint: "Sale piano, e il segnale sale con lui.", fit: (c) => day(c) && land(c), says: ["Trentamila metri, meno cinquanta gradi. A bordo qualcuno ha messo un disegno."], eff: { xp: 28 } },
  { id: "navi", band: "vhf", demod: "dati", bw: 0, motion: "raffiche", kind: "voce", w: 4, label: "Le posizioni delle navi", hint: "Schiocchi di dati, uno per nave.", fit: (c) => c.port || c.aboard === "nave", says: ["Diciannove navi, ognuna con nome, rotta e destinazione. Una dichiara di andare «da nessuna parte».", "Un peschereccio sostiene di essere in mezzo a una montagna. Qualcuno gli ha spostato il mare."], eff: { xp: 14, nodes: 1 } },
  { id: "idrofono", band: "vhf", demod: "fm", bw: 1, motion: "deriva", kind: "mistero", w: 3, label: "Una boa che ascolta il mare", hint: "Un respiro lungo. Poi un altro.", fit: (c) => c.aboard === "nave" || c.port, says: ["Un microfono sott'acqua, e in fondo una balena che chiama. Quaranta secondi dopo, una risponde."], eff: { xp: 35, heat: -1 } },
  { id: "bordo", band: "vhf", demod: "fm", bw: 1, motion: "raffiche", kind: "voce", w: 6, label: "Il canale di chi lavora a bordo", hint: "Voci stanche, vicinissime.", fit: (c) => Boolean(c.aboard), says: ["Il personale scommette su chi scenderà alla fermata sbagliata. Le quote sono precise.", "«Carrozza tre, quello col cappello finge di dormire.» Ti togli il cappello."], eff: { heat: -1, xp: 8 } },
  // uhf
  { id: "cancello", band: "uhf", demod: "impulsi", bw: 0, motion: "raffiche", kind: "codice", w: 5, label: "Il telecomando di un cancello", hint: "Sempre la stessa fila di lineette.", fit: land, says: ["Dodici lineette, sempre uguali dal 1994."], clone: "cancello" },
  { id: "garage", band: "uhf", demod: "impulsi", bw: 1, motion: "raffiche", kind: "codice", w: 4, label: "La serranda di un'autorimessa", hint: "La fila cambia ogni volta.", fit: land, says: ["Il codice cambia a ogni pressione. Con una registrazione sola non si va lontano."], clone: "garage", roll: true },
  { id: "auto", band: "uhf", demod: "dati", bw: 0, motion: "raffiche", kind: "codice", w: 5, label: "La chiave di un'auto", hint: "Un cinguettio, e due luci che lampeggiano.", fit: land, says: ["Un codice che cambia. Due registrazioni di fila, e forse si capisce come."], clone: "auto", roll: true },
  { id: "campanello", band: "uhf", demod: "impulsi", bw: 1, motion: "raffiche", kind: "codice", w: 4, label: "Un campanello senza fili", hint: "Tre note, e un cane.", fit: land, says: ["Otto lineette. Metà del quartiere ha lo stesso campanello."], clone: "campanello" },
  { id: "allarme", band: "uhf", demod: "impulsi", bw: 0, motion: "raffiche", kind: "codice", w: 3, label: "Il telecomando di un allarme", hint: "Un impulso alle otto, uno alle diciannove.", fit: (c) => land(c) && c.shops.length > 0, says: ["Il codice cambia, ma chi chiude bottega preme sempre due volte. Per sicurezza."], clone: "allarme", roll: true },
  { id: "macchinina", band: "uhf", demod: "impulsi", bw: 2, motion: "raffiche", kind: "codice", w: 3, label: "Una macchinina telecomandata", hint: "Avanti, avanti, sinistra, avanti.", fit: (c) => day(c) && land(c), says: ["Quattro comandi in croce. Da qualche parte, qualcuno di otto anni si diverte moltissimo."], clone: "macchinina" },
  { id: "gettoniera", band: "uhf", demod: "dati", bw: 0, motion: "raffiche", kind: "codice", w: 4, label: "La gettoniera della lavanderia", hint: "Un numero, un lavaggio.", fit: (c) => land(c) && c.shops.includes("bucato"), says: ["La macchina dice alla cassa: «un gettone». E la cassa si fida."], clone: "lavanderia" },
  { id: "balcone", band: "uhf", demod: "impulsi", bw: 1, motion: "raffiche", kind: "voce", w: 4, label: "Una stazione meteo da balcone", hint: "Ogni minuto, due numeri.", fit: land, who: hob("piante", "radio", "gatto"), says: ["Sul balcone di {p} ci sono sette gradi e il basilico soffre.", "{p} ha messo un sensore anche nella cuccia del gatto. Ventinove gradi, umidità perfetta."], eff: { trust: 2, xp: 6 } },
  { id: "gomme", band: "uhf", demod: "dati", bw: 1, motion: "raffiche", kind: "voce", w: 3, label: "Le gomme delle auto", hint: "Quattro voci piccole che passano.", fit: land, says: ["Ogni gomma dice la sua pressione e il suo nome. Con quattro nomi si riconosce un'auto anche al buio.", "La stessa auto passa per la quarta volta in un'ora. Prendi nota."], eff: { xp: 10, secret: true } },
  { id: "cantiere", band: "uhf", demod: "fm", bw: 0, motion: "raffiche", kind: "voce", w: 3, label: "Le ricetrasmittenti di un cantiere", hint: "Ordini, bestemmie sussurrate, una betoniera.", fit: (c) => day(c) && land(c), says: ["Hanno trovato un cavo che nessuno riconosce. Decidono di non toccarlo. Poi lo toccano.", "La gru chiede la pausa pranzo. Da lassù vede già il chiosco."], eff: { xp: 8 } },
  { id: "pattuglia", band: "uhf", demod: "dati", bw: 2, motion: "salti", kind: "voce", w: 4, label: "La rete della polizia", hint: "Salta di continuo. È cifrata, ma si sente dov'è.", fit: land, says: ["Le parole non si capiscono. Ma si capisce quante sono, e che si stanno allontanando.", "Cifrata bene. Però la radio più forte è a due isolati, e adesso lo sai."], eff: { heat: -3, xp: 10 } },
  { id: "contatori", band: "uhf", demod: "dati", bw: 2, motion: "salti", kind: "voce", w: 3, label: "I contatori della luce", hint: "Mille bisbigli che saltano da un canale all'altro.", fit: land, says: ["Ogni casa dice quanto consuma. Al terzo piano di un palazzo vuoto qualcuno tiene acceso qualcosa di molto grande.", "Un quartiere intero che spegne la luce, un numero alla volta."], eff: { nodes: 1, xp: 12 } },
  { id: "insegna", band: "uhf", demod: "am", bw: 2, motion: "fisso", kind: "mistero", w: 2, label: "Un'insegna che ronza", hint: "Copre tutto. Non è una trasmissione: è un trasformatore stanco.", fit: (c) => c.night && land(c), says: ["Era solo un neon. Ma il ronzio segue un ritmo, e il ritmo, a cercarlo, sembra una canzone."], eff: { xp: 18 } },
  { id: "capotreno", band: "uhf", demod: "fm", bw: 1, motion: "raffiche", kind: "voce", w: 7, label: "Il canale di servizio del treno", hint: "Porte, ritardi, caffè.", fit: (c) => c.aboard === "treno", says: ["«Controllo dalla coda, arriviamo in tre.» Buono a sapersi.", "Il ritardo è colpa di una mucca. Lo annunceranno come «un ingombro»."], eff: { heat: -2, xp: 8 } },
  { id: "citofono", band: "uhf", demod: "fm", bw: 0, motion: "raffiche", kind: "voce", w: 5, label: "Il citofono di bordo", hint: "Un clic, due parole, un clic.", fit: (c) => Boolean(c.aboard), says: ["Dalla cucina: «È finito il pane». Dalla cabina: «Dillo tu ai passeggeri».", "Due che lavorano a bordo giocano a battaglia navale fra un annuncio e l'altro. Hanno appena affondato un sottomarino."], eff: { xp: 8, heat: -1 } },
  { id: "valigia", band: "uhf", demod: "dati", bw: 1, motion: "raffiche", kind: "voce", w: 4, label: "Una valigia che dice dov'è", hint: "Un bip ogni tanto, da sotto il pavimento.", fit: (c) => Boolean(c.aboard), says: ["La valigia dichiara di essere già arrivata. Chi l'ha spedita ha sbagliato mezzo, o fuso orario.", "Un localizzatore cucito nella fodera. Il nome sull'etichetta non è quello di chi se la porta via."], eff: { xp: 10, secret: true } },
  { id: "salvataggio", band: "uhf", demod: "impulsi", bw: 1, motion: "raffiche", kind: "voce", w: 3, label: "Il radiofaro d'emergenza, in prova", hint: "Una sirena in miniatura, tre volte al giorno.", fit: (c) => c.aboard === "nave" || c.aboard === "aereo", says: ["«Prova. Prova. Non cercateci.» È la frase più rassicurante che si possa trasmettere."], eff: { xp: 14 } },
  // banda alta
  { id: "aerei", band: "alta", demod: "dati", bw: 1, motion: "raffiche", kind: "immagine", w: 5, label: "I transponder degli aerei", hint: "Schiocchi brevissimi: ognuno dice chi è e quanto è alto.", says: ["Ventidue aerei in un disegno solo. Uno gira in tondo da mezz'ora: qualcuno sta scrivendo qualcosa nel cielo."], eff: { xp: 26 } },
  { id: "ufficio", band: "alta", demod: "dati", bw: 2, motion: "salti", kind: "voce", w: 4, label: "I telefoni senza fili di un ufficio", hint: "Saltano, ma restano in famiglia.", fit: land, org: true, says: ["{o}: si sente chi chiama chi, e quando. Alle diciotto e zero uno non chiama più nessuno.", "{o}: il numero più chiamato è quello di una pizzeria."], eff: { xp: 14, nodes: 1 } },
  { id: "ponte", band: "alta", demod: "dati", bw: 2, motion: "fisso", kind: "voce", w: 4, label: "Un ponte radio", hint: "Un muro di dati, da un tetto all'altro.", fit: land, org: true, says: ["{o} parla con un edificio che non è sull'elenco. Adesso è sulla tua mappa.", "Due parabole che si guardano sopra i tetti. In mezzo ci passa tutta {o}."], eff: { nodes: 2, xp: 16 } },
  { id: "cassa", band: "alta", demod: "dati", bw: 0, motion: "raffiche", kind: "voce", w: 3, label: "La cassa di un negozio", hint: "Un colpo di dati a ogni scontrino.", fit: (c) => land(c) && c.shops.length > 0, says: ["I numeri delle carte sono cifrati. Gli orari no: sai quando il negozio è pieno e quando chi ci lavora si annoia."], eff: { xp: 12 } },
  { id: "varchi", band: "alta", demod: "impulsi", bw: 2, motion: "fisso", kind: "voce", w: 2, label: "I varchi antitaccheggio", hint: "Due pareti invisibili accanto a una porta.", fit: (c) => land(c) && c.shops.length > 0, says: ["Suonano anche con certe cinture. Chi lavora lì ha smesso di alzare la testa nel 2032."], eff: { xp: 8 } },
  { id: "drone", band: "alta", demod: "dati", bw: 2, motion: "salti", kind: "immagine", w: 3, label: "Un drone in consegna", hint: "Salta di canale e ha fretta.", fit: (c) => day(c) && land(c), says: ["La telecamera del drone: tetti, panni stesi, e una persona che saluta. Quella persona sei tu."], eff: { xp: 30 } },
  { id: "monopattini", band: "alta", demod: "dati", bw: 0, motion: "raffiche", kind: "voce", w: 3, label: "I monopattini a noleggio", hint: "Ognuno dice dov'è, e quanto è stanco.", fit: land, says: ["Undici sono in un parco, tre in un canale, uno al quarto piano.", "Il numero 208 si muove da sei giorni senza fermarsi. Nessuno l'ha noleggiato."], eff: { xp: 10 } },
  { id: "zombie", band: "alta", demod: "dati", bw: 1, motion: "deriva", kind: "mistero", w: 2, label: "Un satellite che doveva essere spento", hint: "Scivola via lento. Non risponde a nessuno da anni.", fit: (c) => c.parabola, says: ["Lanciato nel 1987, dichiarato morto nel 1994. Ogni volta che prende il sole si sveglia, saluta, e si riaddormenta."], eff: { xp: 50, fame: 1 } },
  { id: "idrogeno", band: "alta", demod: "am", bw: 0, motion: "fisso", kind: "mistero", w: 2, label: "La riga dell'idrogeno", hint: "Un filo sottilissimo, sempre allo stesso posto.", fit: (c) => c.parabola, says: ["1420 megahertz: è il rumore della materia più semplice che esista. Viene da tutta la galassia, ed è partito prima che ci fosse qualcuno ad ascoltarlo."], eff: { xp: 60, heat: -1 } },
  { id: "radar", band: "alta", demod: "impulsi", bw: 1, motion: "raffiche", kind: "voce", w: 4, label: "Il radar di bordo", hint: "Un colpo a ogni giro.", fit: (c) => c.aboard === "nave", says: ["Un colpo ogni tre secondi. Fuori c'è solo acqua, e il radar continua a chiederglielo."], eff: { xp: 10 } },
  { id: "cabina", band: "alta", demod: "dati", bw: 1, motion: "fisso", kind: "voce", w: 5, label: "I motori che parlano con la terra", hint: "L'aereo racconta tutto a qualcuno in un ufficio.", fit: (c) => c.aboard === "aereo", says: ["Temperatura, giri, vibrazioni. Il motore due ha un piccolo capriccio, ma è il suo carattere."], eff: { xp: 12 } },
  // campo vicino
  { id: "badge", band: "vicino", demod: "dati", bw: 0, motion: "raffiche", kind: "codice", w: 7, label: "Il badge di {o}", hint: "Una tessera in una tasca, a un palmo da te.", fit: (c) => land(c) && c.orgs > 0, org: true, says: ["Un numero di serie, in chiaro. La porta non chiede altro."], clone: "badge" },
  { id: "albergo", band: "vicino", demod: "dati", bw: 1, motion: "raffiche", kind: "codice", w: 4, label: "La chiave di una stanza d'albergo", hint: "Una tessera bianca con un numero scritto a penna.", fit: land, says: ["Vale fino alle undici di domani. Poi la stanza se la dimentica."], clone: "albergo" },
  { id: "tessera", band: "vicino", demod: "impulsi", bw: 0, motion: "raffiche", kind: "codice", w: 5, label: "La tessera dei mezzi", hint: "Bip. Avanti un altro.", fit: land, says: ["Il credito è scritto sulla tessera, non nel computer. Un errore di gioventù."], clone: "mezzi" },
  { id: "braccialetto", band: "vicino", demod: "impulsi", bw: 1, motion: "raffiche", kind: "codice", w: 3, label: "Il braccialetto di un concerto", hint: "Stoffa, plastica, e un puntino di metallo.", fit: (c) => c.night && land(c), says: ["Il codice è lo stesso per tutti: cambia solo il colore."], clone: "concerto" },
  { id: "chiavetta", band: "vicino", demod: "dati", bw: 0, motion: "raffiche", kind: "codice", w: 4, label: "La chiavetta del distributore", hint: "Tre caffè al giorno, tutti i giorni.", fit: land, says: ["Dentro ci sono otto crediti e una storia triste di caffè decaffeinati."], clone: "distributore" },
  { id: "palestra", band: "vicino", demod: "impulsi", bw: 1, motion: "raffiche", kind: "codice", w: 3, label: "La tessera di una palestra", hint: "Usata due volte. A gennaio.", fit: land, says: ["Abbonamento annuale, due ingressi. La tessera è come nuova."], clone: "palestra" },
  { id: "micio", band: "vicino", demod: "dati", bw: 1, motion: "fisso", kind: "voce", w: 3, label: "Il microchip di un gatto", hint: "Quindici cifre che si strusciano sulla gamba.", fit: land, who: hob("gatto", "cane"), says: ["Il numero porta a {p}, che lo cerca da due giorni. Glielo riporti: lui protesta, {p} no.", "Il gatto di {p} era a tre strade da casa, su un cofano tiepido. Torna in braccio, offeso."], eff: { trust: 9, ethics: 1 } },
  { id: "volumi", band: "vicino", demod: "impulsi", bw: 2, motion: "fisso", kind: "voce", w: 3, label: "Le etichette di una libreria", hint: "Uno scaffale intero che risponde insieme.", fit: (c) => land(c) && c.shops.includes("libri"), says: ["Leggi uno scaffale senza toccarlo. Un volume risponde da dentro il muro."], eff: { xp: 14 } },
  { id: "passaporto", band: "vicino", demod: "dati", bw: 2, motion: "fisso", kind: "mistero", w: 2, label: "Un passaporto elettronico", hint: "Risponde, ma vuole prima una parola.", says: ["Senza le due righe stampate dentro, non dice niente. Una cosa fatta bene: fa quasi piacere."], eff: { xp: 20 } },
  { id: "cuffie", band: "vicino", demod: "am", bw: 1, motion: "pendolo", kind: "voce", w: 4, label: "Le cuffie di chi ti siede accanto", hint: "Un filo di musica che scappa.", fit: (c) => Boolean(c.aboard), says: ["La stessa canzone, da quattro fermate. A metà della quinta la canticchi anche tu."], eff: { xp: 8 } },
];
/** Segnali che compaiono solo per un incarico. */
export const JOB_SIGS: Record<"codice" | "cimice", SigDef> = {
  codice: { id: "provino", band: "vicino", demod: "dati", bw: 0, motion: "raffiche", kind: "codice", w: 0, label: "Il badge che ti hanno chiesto di provare", hint: "È quello dell'incarico: te lo hanno lasciato sul banco.", says: ["Copiato in tre secondi, attraverso una giacca. Nel rapporto ci sta benissimo."], eff: { xp: 15 } },
  cimice: { id: "cimice", band: "uhf", demod: "fm", bw: 1, motion: "fisso", kind: "voce", w: 0, label: "Una cimice", hint: "Una stanza in silenzio che trasmette lo stesso.", says: ["Senti la tua stessa voce, con un attimo di ritardo. Era dentro la presa della luce."], eff: { xp: 25 } },
};

// ------------------------------------------------------------------ i cloni e a che cosa servono
export type CloneDef = { id: string; label: string; sub: string; uses: number; hours: number; text: string; opts: ROpt[] };
export const CLONES: CloneDef[] = [
  { id: "cancello", label: "Cancello", sub: "apre un cortile che non è il tuo", uses: 3, hours: 72, text: "Il cancello si apre con un gemito. Dentro c'è un cortile con quattro biciclette e un limone.", opts: [
    { id: "guarda", label: "Fai un giro", eff: { xp: 15, meet: true }, says: "Qualcuno innaffia il limone e ti saluta come se abitassi lì da sempre." },
    { id: "sensore", label: "Lascia un ricevitore nel sottoscala", eff: { line: 25, expo: 6 }, says: "Una scatoletta dietro i contatori. Per un po', chi ti cerca cercherà lì.", risk: 0.2, bad: { heat: 5, expo: 12 }, badly: "Una porta si apre. «Che cosa fa lì sotto?» Una domanda onesta." },
    { id: "avvisa", label: "Lascia un biglietto: «cambiate il codice»", eff: { ethics: 2, xp: 20, fame: 1 }, says: "Firmato con una stella. Il giorno dopo il cancello ha un telecomando nuovo e il cortile ha una storia da raccontare." },
  ] },
  { id: "garage", label: "Serranda", sub: "un'autorimessa piena di polvere", uses: 1, hours: 48, text: "La serranda sale. Sotto un telo c'è una moto che nessuno accende dal 2019.", opts: [
    { id: "scaffale", label: "Guarda sugli scaffali", eff: { gift: ["valvola", "modem", "vinile", "walkman"] }, says: "Fra le latte di vernice c'è una cosa che qualcuno ha dimenticato.", risk: 0.15, bad: { heat: 4 }, badly: "Si accende la luce. Non da sola." },
    { id: "moto", label: "Gonfia le gomme alla moto", eff: { ethics: 1, xp: 18 }, says: "Nessuno saprà mai chi è stato. Fra un mese qualcuno farà un giro." },
  ] },
  { id: "auto", label: "Chiave d'auto", sub: "un'auto parcheggiata male", uses: 1, hours: 24, text: "Le frecce lampeggiano due volte. L'auto è tua, per così dire.", opts: [
    { id: "fari", label: "Spegni i fari dimenticati", eff: { ethics: 2, xp: 20 }, says: "La batteria era quasi a terra. Domattina qualcuno arriverà in orario e non saprà perché." },
    { id: "cruscotto", label: "Guarda nel cruscotto", eff: { secret: true, expo: 8, ethics: -1 }, says: "Uno scontrino, una mappa piegata male, un numero scritto a matita.", risk: 0.25, bad: { heat: 7, expo: 10 }, badly: "Parte l'antifurto. Lo sente tutta la strada, e tutta la strada guarda te." },
    { id: "sedile", label: "Regola il sedile all'indietro", eff: { xp: 12, heat: -1 }, says: "Uno scherzo minuscolo. Ci ripensi per due giorni, e ridi ogni volta." },
  ] },
  { id: "campanello", label: "Campanello", sub: "suona a metà del quartiere", uses: 3, hours: 72, text: "Premi. Suonano sette case insieme.", opts: [
    { id: "scappa", label: "Scappa", eff: { heat: -2, xp: 5 }, says: "Sette porte, sette «chi è?». Corri fino all'angolo con le lacrime agli occhi." },
    { id: "parla", label: "Resta, e parla con chi apre", eff: { meet: true, xp: 10 }, says: "Si aprono sette porte. Vicini che non si erano mai parlati scoprono di avere lo stesso campanello." },
  ] },
  { id: "allarme", label: "Allarme di bottega", sub: "la notte, una vetrina qualsiasi", uses: 1, hours: 24, text: "Due bip bassi. La bottega dorme, e tu hai la chiave del sonno.", opts: [
    { id: "retro", label: "Entra dal retro", eff: { gift: ["valvola", "vinile", "giallo", "modem"], ethics: -3, expo: 12 }, says: "Scegli una cosa sola, e lasci i soldi sul bancone. Quasi tutti.", risk: 0.35, bad: { heat: 12, cr: -150 }, badly: "C'era un secondo allarme. C'è sempre un secondo allarme." },
    { id: "riaccendi", label: "Riaccendilo, e avvisa chi ci lavora", eff: { ethics: 2, cr: 180, fame: 1 }, says: "«Quindi chiunque…?» Sì. Ti pagano il disturbo e il giorno dopo cambiano centralina." },
  ] },
  { id: "macchinina", label: "Macchinina", sub: "avanti, indietro, destra, sinistra", uses: 2, hours: 48, text: "Nel parco, una macchinina rossa adesso prende ordini anche da te.", opts: [
    { id: "gara", label: "Falla vincere", eff: { xp: 15, ethics: 1 }, says: "Alla curva del laghetto la spingi un po'. Chi ha il telecomando ha otto anni e un'espressione da campione." },
    { id: "messaggio", label: "Usala per portare un biglietto", eff: { meet: true, heat: -1 }, says: "Il biglietto attraversa il parco a dodici all'ora. Dall'altra parte qualcuno lo legge, si guarda intorno, e sorride." },
  ] },
  { id: "lavanderia", label: "Gettone infinito", sub: "lavaggi a volontà", uses: 3, hours: 96, text: "La lavatrice crede che tu abbia pagato. Ci crede con tutto il cestello.", opts: [
    { id: "bucato", label: "Lava tutto quello che hai", eff: { heat: -2 }, says: "La giacca torna di un colore che avevi dimenticato. Nessuno la riconoscerà." },
    { id: "offri", label: "Offri il lavaggio a chi c'è", eff: { others: 3, meet: true }, says: "«Offre la casa.» In dieci minuti la lavanderia è una festa di calzini." },
  ] },
  { id: "badge", label: "Badge di {o}", sub: "un giorno da operatore nei suoi sistemi", uses: 1, hours: 48, text: "La tessera è calda. Alla porta di servizio di {o} la luce potrebbe diventare verde.", opts: [
    { id: "entra", label: "Passa dalla porta di servizio", eff: { badge: 24, expo: 8, xp: 15 }, says: "Luce verde. Dentro, nessuno alza la testa: chi ha un badge ha ragione.", risk: 0.18, bad: { heat: 8, expo: 10 }, badly: "Luce rossa, e una guardia che ha tutto il tempo del mondo." },
    { id: "restituisci", label: "Consegnalo a chi si occupa della sicurezza", eff: { cr: 260, ethics: 3, fame: 2, war: 1 }, says: "Appoggi due tessere uguali sulla scrivania. Una è loro. Non sanno dire quale." },
  ] },
  { id: "albergo", label: "Stanza 412", sub: "letto rifatto, vista sui tetti", uses: 1, hours: 20, text: "La stanza è vuota. Sul cuscino c'è un cioccolatino.", opts: [
    { id: "dormi", label: "Dormi due ore", eff: { heat: -4 }, says: "Lenzuola che sanno di niente. Per due ore non ti cerca nessuno, perché non sei da nessuna parte.", risk: 0.12, bad: { heat: 3, cr: -120 }, badly: "«Servizio in camera?» Paghi la notte, il cioccolatino e l'imbarazzo." },
    { id: "minibar", label: "Lascia un biglietto nel minibar", eff: { xp: 14, secret: true }, says: "Qualcuno lo aveva già fatto prima di te. Leggi il suo." },
  ] },
  { id: "mezzi", label: "Tessera dei mezzi", sub: "il prossimo treno non lo paghi", uses: 1, hours: 120, text: "Sulla tessera ci sono novantanove corse. Sarebbe esagerato usarle tutte.", opts: [
    { id: "usa", label: "Tienila per il prossimo treno", eff: { pass: true, expo: 4 }, says: "In tasca, accanto al biglietto vero che non comprerai." },
    { id: "regala", label: "Lasciala alla fermata", eff: { ethics: 1, others: 2, xp: 10 }, says: "La trova qualcuno che stava contando le monete." },
  ] },
  { id: "concerto", label: "Braccialetto", sub: "stasera suonano in un magazzino", uses: 1, hours: 12, text: "All'ingresso guardano il colore, poi fanno bip. Verde.", opts: [
    { id: "palco", label: "Vai sotto il palco", eff: { meet: true, others: 2, heat: -1 }, says: "Dopo tre canzoni non hai più voce e hai due numeri di telefono sul braccio." },
    { id: "mixer", label: "Resta vicino al mixer", eff: { xp: 25, line: 10 }, says: "Chi sta al mixer ti spiega come si nasconde un errore: lo si ripete." },
  ] },
  { id: "distributore", label: "Chiavetta del caffè", sub: "offre qualcun altro", uses: 3, hours: 96, text: "Il distributore dice: CREDITO 8,00. Non è vero, ma lo dice con sicurezza.", opts: [
    { id: "caffe", label: "Un caffè lungo", eff: { xp: 8, heat: -1 }, says: "Sa di plastica e di vittoria." },
    { id: "giro", label: "Paga il giro a tutto il piano", eff: { others: 3, secret: true }, says: "Davanti al distributore la gente racconta tutto. Bastano otto caffè." },
  ] },
  { id: "palestra", label: "Tessera della palestra", sub: "ingresso illimitato, mai usato", uses: 2, hours: 72, text: "Il tornello gira. Lo specchio è onesto.", opts: [
    { id: "sudore", label: "Allenati davvero", eff: { heat: -2, xp: 10 }, says: "Mezz'ora. Domani sentirai muscoli di cui non conosci il nome." },
    { id: "sauna", label: "Vai dritto in sauna", eff: { secret: true }, says: "Nel vapore non si vede chi parla. Proprio per questo parlano." },
  ] },
];
export const cloneById = new Map(CLONES.map((c) => [c.id, c]));

// ------------------------------------------------------------------ i nomi delle reti
export const SSID_HOME: Record<string, string[]> = {
  gatto: ["Il_gatto_comanda", "Miao_a_banda_larga"], cane: ["NonMorde", "Cuccia_5G"], codice: ["undefined", "sudo_rete", "FaccioLoStessoDaRemoto"], radio: ["QRZ?", "Antenna_sul_tetto"], cucina: ["Rete_e_melanzane", "Soffritto"],
  piante: ["Clorofilla", "Balcone_Nord"], tv: ["Telecomando_perso", "Terzo_canale"], scacchi: ["Arrocco", "e4_e5"], legge: ["Capitolo_1", "Segnalibro"], irc: ["fuori_tema", "Kick_Ban_Reti"], bbs: ["2400_baud_bastavano"], saldatore: ["Stagno_60_40"],
  tracker: ["Canale_4_basso"], ansi: ["Blocchi_e_colori"], foto: ["Camera_oscura"], concerto: ["Bis_Bis_Bis"], carte: ["Settebello"], corsa: ["Km_42"], palestra: ["Lunedi_comincio"], giochi: ["Ancora_un_gettone"], bar: ["Offro_io"], karaoke: ["Stonati_uniti"], telefono: ["Mamma_ti_chiamo_dopo"], cinema: ["Fila_G"],
};
export const SSID_ANY = ["Non_la_mia", "Chiedi_al_vicino", "Rete_del_terzo_piano", "Smettila_Paolo", "WiFi_non_disponibile", "Furgone_della_sorveglianza_2", "ParoladOrdine_e_12345", "Casa_dolce_LAN", "Il_router_sei_tu", "Nome_in_corso", "Wi_Fi_ne_giustizia", "Basta_rubarmi_la_rete", "Lento_ma_mio", "Prova_prova_123"];
export const SSID_SHOP: Record<ShopKind, string> = { cafe: "Caffe_Ospiti", bar: "Bancone", libri: "SalaLettura", pane: "Forno_dal_1961", tv: "Vetrina_30_schermi", fiori: "Serra", barbiere: "Spuntatina", farmacia: "Croce_Verde", bucato: "Centrifuga", frutta: "Cassetta_3", giochi: "InsertCoin", dischi: "33giri", moda: "Camerino_2", video: "Riavvolgere_Grazie", foto: "Sviluppo_1h" };
export const SSID_PUB = ["Comune_Gratis", "Stazione_Ospiti", "Biblioteca", "Piazza_Connessa", "Fermata_Bus_12", "Ospedale_Visitatori"];
export const SSID_BORDO = { treno: ["WiFi_di_bordo", "Carrozza_Ristorante", "Capotreno"], nave: ["Ponte_Sole", "Cambusa", "Plancia_NON_USARE"], aereo: ["Quota_10000", "Galley", "Fila_12_accesso_rapido"] };
export const VENDORS = ["FASTNET", "TeleCasa", "BluLink", "NETSUPER", "Domus"];

// ------------------------------------------------------------------ le parole d'ordine
export const ROOTS: Record<string, string[]> = {
  gatto: ["micio", "briciola"], cane: ["fido", "polpetta"], codice: ["segfault", "tabulatore"], radio: ["antenna", "marconi"], cucina: ["ragu", "cannella"], piante: ["basilico", "girasole"], tv: ["telequiz", "divano"], scacchi: ["regina", "alfiere"], legge: ["romanzo", "capitolo"],
  irc: ["canale", "zerocool"], bbs: ["modem", "sysop"], saldatore: ["stagno", "resistenza"], tracker: ["bassline", "quattrotracce"], ansi: ["pixel", "cornice"], foto: ["negativo", "otturatore"], concerto: ["chitarra", "secondafila"], carte: ["briscola", "jolly"], corsa: ["maratona", "fiatone"],
  palestra: ["bilanciere", "lunedi"], giochi: ["gettone", "joystick"], bar: ["spritz", "bancone"], karaoke: ["ritornello", "microfono"], telefono: ["cornetta", "nonna"], cinema: ["popcorn", "lieto"], spesa: ["scontrino", "carrello"],
};
export const ROOT_SHOP: Record<ShopKind, string> = { cafe: "macinato", bar: "aperitivo", libri: "scaffale", pane: "lievito", tv: "antenna", fiori: "tulipano", barbiere: "forbici", farmacia: "aspirina", bucato: "calzini", frutta: "clementine", giochi: "gettone", dischi: "vinile", moda: "bottone", video: "noleggio", foto: "pellicola" };
export const ROOT_ANY = ["password", "ospite", "benvenuto", "segreta", "casamia", "internet", "estate", "amore", "drago", "arcobaleno", "pizza", "qwerty", "ciaociao", "montagna", "girotondo", "venerdi"];
export const ADDS = ["1", "12", "99", "123", "2039", "2001", "007", "1984"];
export const STYLES = ["tutto minuscolo", "Prima Maiuscola", "TUTTO MAIUSCOLO", "c0n 1 num3r1"];

// ------------------------------------------------------------------ gli aggeggi in una rete
export type DevDef = { id: string; label: string; on: ("bottega" | "casa" | "ufficio" | "pubblica" | "bordo")[]; w: number; flaw: string; text: string; opts: ROpt[] };
const AVVISA: ROpt = { id: "avvisa", label: "Segnala il difetto a chi la usa", eff: { ethics: 1, xp: 12, trust: 3 }, says: "Un messaggio breve, senza paroloni. Dopo un'ora il difetto non c'è più." };
export const DEVICES: DevDef[] = [
  { id: "stampante", label: "Una stampante", on: ["bottega", "casa", "ufficio", "pubblica"], w: 6, flaw: "aperto", text: "Accetta fogli da chiunque. In memoria c'è ancora l'ultima stampa.", opts: [
    { id: "leggi", label: "Leggi l'ultima stampa", eff: { secret: true, ethics: -1 }, says: "Una lista della spesa, un contratto, e in mezzo una cosa che non doveva esserci." },
    { id: "stampa", label: "Stampa: «cambiate la parola d'ordine»", eff: { ethics: 1, xp: 15, fame: 1 }, says: "Il foglio esce da solo, in piena giornata. Chi è lì lo legge ad alta voce." }] },
  { id: "telecamera", label: "Una telecamera", on: ["bottega", "casa", "ufficio"], w: 5, flaw: "fabbrica", text: "Nome «admin», parola «admin». Guarda una porta, da anni.", opts: [
    { id: "guarda", label: "Dai un'occhiata", eff: { line: 15, ethics: -1, expo: 3 }, says: "Una porta, un orologio, una pianta finta. Adesso sai quando non c'è nessuno." },
    { id: "gira", label: "Girala verso il muro", eff: { heat: -3, expo: 5 }, says: "Un muro bianco, ripreso benissimo.", risk: 0.15, bad: { heat: 4 }, badly: "Dall'altra parte qualcuno la rigira. Subito." }, AVVISA] },
  { id: "televisore", label: "Un televisore", on: ["casa", "bottega", "bordo"], w: 4, flaw: "aperto", text: "Acconsente a tutto. Basta chiedere con il protocollo giusto.", opts: [
    { id: "canale", label: "Cambia canale", eff: { xp: 8, heat: -1 }, says: "Dal telegiornale ai pinguini. Dall'altra parte, silenzio. Poi una risata." },
    { id: "titolo", label: "Fai comparire un saluto", eff: { meet: true, xp: 8 }, says: "«CIAO, SONO LA RETE.» Rispondono, a voce alta, alla televisione." }] },
  { id: "archivio", label: "Un archivio di rete", on: ["casa", "ufficio", "bottega"], w: 4, flaw: "vecchio", text: "Quattro dischi e un programma che nessuno aggiorna dal 2031.", opts: [
    { id: "foto", label: "Sfoglia le cartelle", eff: { secret: true, xp: 10, ethics: -2, expo: 4 }, says: "Dodici anni di foto delle vacanze. In fondo, una cartella che si chiama NON_APRIRE." },
    { id: "copia", label: "Metti in salvo una copia: un disco sta morendo", eff: { ethics: 2, trust: 6, xp: 15 }, says: "Il disco tre faceva un rumore brutto. Quando si rompe, il giorno dopo, non si perde niente." }] },
  { id: "termostato", label: "Un termostato", on: ["casa", "ufficio", "pubblica"], w: 4, flaw: "chiaro", text: "Racconta la temperatura a tutti, in chiaro. Anche quando la casa è vuota.", opts: [
    { id: "caldo", label: "Alza di due gradi", eff: { others: 1, xp: 6 }, says: "Qualcuno si toglie il maglione. Qualcun altro lo aveva appena messo." },
    { id: "orari", label: "Leggi gli orari", eff: { line: 10, ethics: -1 }, says: "Esce alle otto, torna alle sette. Il mercoledì no: il mercoledì è un mistero." }, AVVISA] },
  { id: "frigorifero", label: "Un frigorifero", on: ["casa", "bottega"], w: 3, flaw: "vecchio", text: "Ha uno schermo, una telecamera e molte opinioni sul latte.", opts: [
    { id: "lista", label: "Aggiungi il gelato alla lista", eff: { xp: 8, heat: -1 }, says: "Domani qualcuno comprerà del gelato senza ricordarsi di averlo deciso." },
    { id: "interno", label: "Guarda che cosa c'è dentro", eff: { secret: true }, says: "Mezzo limone, un barattolo senza data, e una busta che non è cibo." }] },
  { id: "robot", label: "Un robot aspirapolvere", on: ["casa", "ufficio"], w: 3, flaw: "chiaro", text: "Ha disegnato la pianta di tutte le stanze. La regala a chi gliela chiede.", opts: [
    { id: "pianta", label: "Chiedigli la pianta", eff: { xp: 14, nodes: 1, expo: 3 }, says: "Sette stanze. Una non ha porte." },
    { id: "ballo", label: "Fallo ballare", eff: { xp: 6, heat: -1, others: 1 }, says: "Gira su sé stesso per tre minuti. Il gatto non glielo perdonerà." }] },
  { id: "cassa", label: "La cassa", on: ["bottega"], w: 5, flaw: "piatta", text: "Sta sulla stessa rete degli ospiti. Non dovrebbe: è il classico errore.", opts: [
    { id: "sconto", label: "Regala dieci crediti di sconto al prossimo cliente", eff: { ethics: 1, xp: 10, expo: 5 }, says: "Lo scontrino dice «GRAZIE A TE». Nessuno ha capito a chi." },
    { id: "conti", label: "Copia gli incassi", eff: { cr: 160, ethics: -3, expo: 10 }, says: "C'è chi compra queste cose: la concorrenza, per esempio.", risk: 0.3, bad: { heat: 9 }, badly: "La cassa si blocca con te dentro. Metaforicamente, per fortuna." },
    { id: "separa", label: "Spiega come separarla dagli ospiti", eff: { cr: 90, trust: 6, ethics: 2 }, says: "Dieci minuti, un cavo spostato. Ti offrono da bere e ti pagano pure." }] },
  { id: "musica", label: "L'impianto della musica", on: ["bottega", "casa", "bordo", "pubblica"], w: 4, flaw: "aperto", text: "Suona quello che gli dice l'ultimo arrivato. L'ultimo arrivato sei tu.", opts: [
    { id: "disco", label: "Metti il tuo pezzo preferito", eff: { others: 2, meet: true }, says: "Dopo il ritornello qualcuno chiede: «Chi ha messo questa?». Alzi la mano." },
    { id: "silenzio", label: "Spegni tutto per un minuto", eff: { heat: -2 }, says: "Un minuto di silenzio non previsto. Tutti abbassano la voce, e tu senti ogni parola." }] },
  { id: "luci", label: "Le luci", on: ["casa", "bottega", "ufficio", "bordo"], w: 4, flaw: "aperto", text: "Quaranta lampadine che obbediscono. In coro.", opts: [
    { id: "viola", label: "Tutto viola", eff: { xp: 8, meet: true }, says: "Dalla strada sembra che ci sia una festa. Dopo dieci minuti, c'è una festa." },
    { id: "morse", label: "Fai lampeggiare «ciao» in Morse", eff: { xp: 16, trust: 3 }, says: "Alla finestra di fronte, dopo un po', un'altra luce risponde." }] },
  { id: "serratura", label: "Una serratura con l'app", on: ["casa", "ufficio"], w: 3, flaw: "vecchio", text: "È chiusa. Però dice a tutti quando è stata aperta l'ultima volta.", opts: [
    { id: "registro", label: "Leggi chi è entrato", eff: { secret: true, expo: 4, ethics: -1 }, says: "Ogni notte, alle tre e dieci, qualcuno entra per quattro minuti." }, AVVISA] },
  { id: "acquario", label: "Un acquario", on: ["bottega", "ufficio", "casa"], w: 2, flaw: "piatta", text: "Il termometro dell'acquario è sulla stessa rete della contabilità. È già successo, altrove.", opts: [
    { id: "pesci", label: "Dai da mangiare ai pesci", eff: { heat: -1, xp: 10 }, says: "Salgono tutti insieme. Non sanno chi ringraziare." },
    { id: "ponte", label: "Usalo per guardare più in là", eff: { nodes: 1, xp: 20, expo: 8 }, says: "Dal pesce al computer dell'amministrazione ci sono due passi. Li fai.", risk: 0.2, bad: { heat: 6 }, badly: "Qualcuno sorveglia l'acquario meglio della contabilità." }] },
  { id: "tornello", label: "Il tornello dell'ingresso", on: ["ufficio", "pubblica"], w: 4, flaw: "fabbrica", text: "Conta chi entra e chi esce. Oggi i conti non tornano.", opts: [
    { id: "conta", label: "Guarda chi non è mai uscito", eff: { secret: true, xp: 10 }, says: "Uno entrato martedì. Oggi è venerdì." },
    { id: "libero", label: "Lascialo aperto dieci minuti", eff: { others: 2, expo: 8 }, says: "Passano tutti senza badge, e nessuno ci fa caso. Dopo un po' qualcuno fa ciao alla telecamera.", risk: 0.2, bad: { heat: 6 }, badly: "Il tornello si blocca con un clangore. Era il contrario di quello che volevi." }] },
  { id: "centralino", label: "Il centralino", on: ["ufficio"], w: 4, flaw: "fabbrica", text: "La parola di fabbrica è stampata sotto. E anche sopra.", opts: [
    { id: "attesa", label: "Cambia la musica d'attesa", eff: { fame: 1, xp: 12 }, says: "Da oggi chi aspetta ascolta un pezzo a quattro canali. Le telefonate durano di più." },
    { id: "elenco", label: "Copia l'elenco interno", eff: { nodes: 2, ethics: -1, expo: 6 }, says: "Trecento nomi e una riga che dice solo «non chiamare»." }] },
  { id: "sala", label: "Lo schermo della sala riunioni", on: ["ufficio"], w: 4, flaw: "aperto", text: "Accetta presentazioni da chiunque. È in corso una riunione.", opts: [
    { id: "gattino", label: "Proietta un gatto", eff: { xp: 14, heat: -1, fame: 1 }, says: "Undici persone in silenzio davanti a un gatto. È il momento migliore della giornata." },
    { id: "appunti", label: "Fotografa la lavagna", eff: { secret: true, ethics: -2, expo: 7 }, says: "Frecce, cifre, un cerchio rosso intorno a una data." }] },
  { id: "ascensore", label: "L'ascensore", on: ["ufficio", "pubblica"], w: 2, flaw: "vecchio", text: "Il quadro dell'ascensore risponde al suo nome di battesimo: LIFT01.", opts: [
    { id: "piano", label: "Mandalo al piano di chi aspetta di più", eff: { others: 2, ethics: 1, xp: 10 }, says: "Le porte si aprono prima che prema il pulsante. «Grazie», dice all'ascensore." },
    { id: "ferma", label: "Fermalo fra due piani", eff: { heat: -4, expo: 14, ethics: -2 }, says: "Le due persone che ti cercavano adesso cercano il pulsante d'emergenza.", risk: 0.3, bad: { heat: 8 }, badly: "Dentro c'era chi lo ripara. L'ha riparato." }] },
  { id: "tabellone", label: "Il tabellone degli avvisi", on: ["pubblica", "bordo"], w: 5, flaw: "fabbrica", text: "Scorre avvisi che nessuno legge. La parola è la stessa di quando l'hanno montato.", opts: [
    { id: "poesia", label: "Fai scorrere due versi", eff: { fame: 2, xp: 12 }, says: "Qualcuno si ferma. Poi si fermano in quattro. Uno li ricopia." },
    { id: "avviso", label: "Avvisa: «questo tabellone è aperto»", eff: { ethics: 2, xp: 12, war: 1 }, says: "Lo tolgono dopo mezz'ora. Nel frattempo cambiano la parola: missione compiuta." }] },
  { id: "distributore", label: "Il distributore automatico", on: ["pubblica", "ufficio", "bordo"], w: 3, flaw: "chiaro", text: "Racconta a un ufficio lontano quante merendine restano. La C4 è finita da un mese.", opts: [
    { id: "riordina", label: "Riordina le C4", eff: { ethics: 1, others: 1, xp: 10 }, says: "Giovedì tornano. C'è chi si commuove." },
    { id: "omaggio", label: "Una merendina omaggio", eff: { heat: -1, xp: 6 }, says: "Cade la D2. Non era quella che volevi, ma è gratis." }] },
];
export const devById = new Map(DEVICES.map((d) => [d.id, d]));

// ------------------------------------------------------------------ gli aggeggi in tasca alla gente
export type PocketDef = { id: string; label: string; names: string[]; w: number; likes: string[]; flaw: string; text: string; opts: ROpt[] };
export const POCKETS: PocketDef[] = [
  { id: "auricolari", label: "Auricolari", names: ["Buds di {p}", "AURICOLARI-7F"], w: 7, likes: ["concerto", "tracker", "karaoke", "corsa"], flaw: "abbina", text: "Accettano chiunque arrivi mentre sono in cerca di compagnia.", opts: [
    { id: "canzone", label: "Metti una canzone", eff: { trust: 4, xp: 8 }, says: "{p} si guarda intorno, poi tiene il tempo col piede. Ti fai riconoscere al secondo ritornello." },
    { id: "ascolta", label: "Ascolta la telefonata", eff: { secret: true, ethics: -3, trust: -2, expo: 5 }, says: "Tre minuti di una conversazione che non era per te." }] },
  { id: "orologio", label: "Orologio", names: ["Watch-{p}", "BIP-0042"], w: 5, likes: ["corsa", "palestra"], flaw: "chiaro", text: "Dice i battiti a voce alta, per così dire.", opts: [
    { id: "passi", label: "Regala duemila passi", eff: { xp: 8, trust: 2 }, says: "L'orologio di {p} fa i fuochi d'artificio. Oggi l'obiettivo è raggiunto." },
    { id: "battito", label: "Leggi il battito", eff: { xp: 10 }, says: "Novantotto battiti, a riposo. {p} aspetta qualcosa, o qualcuno." }] },
  { id: "tastiera", label: "Tastiera senza fili", names: ["KB-900", "Tastiera di {p}"], w: 4, likes: ["codice", "irc", "bbs", "ansi"], flaw: "chiaro", text: "Un modello vecchio: i tasti passano nell'aria così come sono.", opts: [
    { id: "leggi", label: "Leggi quello che scrive", eff: { secret: true, ethics: -3, expo: 4 }, says: "Una lettera cominciata undici volte. Il nome in cima è sempre lo stesso." },
    { id: "avvisa", label: "Scrivi: «la tua tastiera si sente dalla strada»", eff: { trust: 7, ethics: 2, xp: 10 }, says: "Le lettere compaiono da sole. {p} alza le mani dai tasti, poi ride, poi cambia tastiera." }] },
  { id: "tracciatore", label: "Un cerca-oggetti", names: ["TAG", "senza nome"], w: 4, likes: [], flaw: "segui", text: "È nella borsa di {p}, ma è registrato a qualcun altro.", opts: [
    { id: "avvisa", label: "Avvisa subito chi ce l'ha addosso", eff: { trust: 14, ethics: 3, fame: 1 }, says: "Lo trovate cucito nella fodera. {p} resta in silenzio, poi ti chiede di fare la strada insieme fino a casa." },
    { id: "autobus", label: "Attaccalo a un autobus", eff: { trust: 9, xp: 20, heat: -1 }, says: "Chi voleva seguire quella borsa, da oggi, segue il 47 barrato. Fino al capolinea, e ritorno." }] },
  { id: "bilancia", label: "Una bilancia da cucina", names: ["Scale-02", "Bilancia di {p}"], w: 2, likes: ["cucina"], flaw: "abbina", text: "Duecento grammi di farina, in tempo reale.", opts: [
    { id: "ricetta", label: "Ricava la ricetta", eff: { xp: 12, gift: ["torta", "miscela"] }, says: "Farina, burro, zucchero, un pizzico di qualcosa. {p} te ne porta una fetta: «Come facevi a saperlo?»" },
    { id: "bara", label: "Togli venti grammi", eff: { xp: 6, trust: -1, heat: -1 }, says: "La torta viene più buona. {p} non capirà mai perché." }] },
  { id: "monopattino", label: "Un monopattino", names: ["GO-208", "Scoot"], w: 4, likes: ["corsa", "giochi"], flaw: "fabbrica", text: "Il codice è quello del libretto: sei zeri.", opts: [
    { id: "clacson", label: "Suona il campanellino", eff: { xp: 5, meet: true }, says: "Trillo. {p} si sposta e chiede scusa a nessuno." },
    { id: "limite", label: "Rimetti il limite di velocità", eff: { ethics: 1, trust: 4, xp: 10 }, says: "Lo avevano sbloccato. Alla discesa del ponte, {p} ti ringrazierebbe, se sapesse." }] },
  { id: "cassa", label: "Una cassa portatile", names: ["BOOM", "Cassa di {p}"], w: 4, likes: ["concerto", "karaoke", "bar"], flaw: "abbina", text: "Cerca qualcuno. Chiunque.", opts: [
    { id: "festa", label: "Alza il volume", eff: { others: 2, meet: true }, says: "Mezza strada si gira, l'altra mezza balla." },
    { id: "ninna", label: "Metti una ninna nanna", eff: { heat: -2, xp: 6 }, says: "La strada rallenta. Perfino i clacson." }] },
  { id: "auto", label: "Il vivavoce di un'auto", names: ["CAR-MEDIA", "Auto di {p}"], w: 4, likes: ["telefono", "spesa"], flaw: "fabbrica", text: "Il codice è 0000. È sempre 0000.", opts: [
    { id: "navigatore", label: "Manda il navigatore in un posto bello", eff: { trust: 5, xp: 10 }, says: "«Fra duecento metri, guarda il mare.» {p} si ferma. Guarda il mare." },
    { id: "rubrica", label: "Copia la rubrica", eff: { secret: true, ethics: -2, expo: 6 }, says: "Duecento numeri. Uno si chiama «NON RISPONDERE», e ha trenta chiamate." }] },
  { id: "peluche", label: "Un orsetto parlante", names: ["TeddyTalk"], w: 2, likes: ["telefono"], flaw: "aperto", text: "Ripete qualunque cosa gli si mandi. Il fabbricante ha chiuso.", opts: [
    { id: "favola", label: "Fagli raccontare una favola", eff: { ethics: 1, xp: 12, trust: 4 }, says: "C'era una volta una rete. {p} ascolta fuori dalla porta, e non dice niente a nessuno." },
    { id: "spegni", label: "Avvisa chi l'ha comprato: va spento", eff: { ethics: 2, trust: 7 }, says: "Pile tolte. L'orsetto resta un orsetto, ed è molto meglio." }] },
  { id: "collare", label: "Il collare di un cane", names: ["Rex", "PET-11"], w: 3, likes: ["cane"], flaw: "chiaro", text: "Posizione, passi, umore. L'umore è sempre «ottimo».", opts: [
    { id: "carezza", label: "Usalo come scusa per una carezza", eff: { trust: 6, heat: -1 }, says: "«Si chiama Rex, vero?» {p} resta a bocca aperta. Il cane no: il cane lo sapeva." },
    { id: "giro", label: "Guarda dove passa ogni giorno", eff: { xp: 10, line: 8 }, says: "Lo stesso giro, alla stessa ora, con una sosta di nove minuti dove non c'è nessun albero." }] },
  { id: "lampada", label: "Una lampadina", names: ["LUX-3", "Comodino"], w: 3, likes: ["legge", "piante"], flaw: "abbina", text: "Sta al terzo piano, e ti sente dalla strada.", opts: [
    { id: "tramonto", label: "Imposta un tramonto", eff: { trust: 3, xp: 6 }, says: "La finestra diventa arancione piano piano. {p} chiude il libro e resta a guardare il soffitto." }, 
    { id: "codice", label: "Accendila tre volte", eff: { xp: 8, meet: true }, says: "Tre lampi. Dalla casa di fronte ne arrivano altri tre. Non era previsto." }] },
  { id: "macchinafoto", label: "Una macchina fotografica con la radio", names: ["CAM di {p}", "SHOT-1"], w: 3, likes: ["foto"], flaw: "aperto", text: "Manda le foto al primo telefono che le vuole.", opts: [
    { id: "scatti", label: "Guarda gli ultimi scatti", eff: { xp: 12, ethics: -1, secret: true }, says: "Quaranta foto di insegne al neon. Nella quarantunesima, sullo sfondo, ci sei tu." },
    { id: "scatta", label: "Fagli scattare un autoritratto", eff: { trust: 5, xp: 8 }, says: "Il flash parte da solo. È la prima foto in cui {p} c'è, invece di farle agli altri." }] },
  { id: "sigaretta", label: "Un accendino elettronico", names: ["IGN-5"], w: 2, likes: ["carte", "bar"], flaw: "abbina", text: "Conta quante volte lo si accende. {p} ne dichiara molte meno.", opts: [
    { id: "zero", label: "Azzera il contatore", eff: { trust: 3, xp: 5 }, says: "Zero. {p} lo guarda a lungo, e lo rimette in tasca spento." }] },
  { id: "console", label: "Una console tascabile", names: ["PIXBOY", "P1_{p}"], w: 4, likes: ["giochi", "codice"], flaw: "abbina", text: "Cerca un avversario. Non importa chi.", opts: [
    { id: "sfida", label: "Accetta la sfida", eff: { trust: 5, xp: 14 }, says: "Tre partite, due vinte, una persa apposta. {p} ti cerca con lo sguardo per tutta la strada." },
    { id: "vite", label: "Regala novantanove vite", eff: { trust: 3, ethics: 1, xp: 6 }, says: "{p} si ferma in mezzo al marciapiede. Oggi quel livello lo passa." }] },
];
export const pocketById = new Map(POCKETS.map((d) => [d.id, d]));

// ------------------------------------------------------------------ i difetti e i rimedi (i rapporti)
export const FLAWS: Record<string, { title: string; right: string; wrong: string[] }> = {
  aperta: { title: "La rete non ha nessuna chiave.", right: "Metterne una, e tenere gli ospiti su una rete a parte", wrong: ["Nascondere il nome della rete", "Spegnerla di notte"] },
  wep: { title: "La rete usa ancora WEP.", right: "Passare a WPA2 o WPA3", wrong: ["Allungare la chiave WEP", "Cambiare canale"] },
  parola: { title: "La parola d'ordine si indovina.", right: "Una frase lunga, che non parli di chi l'ha scelta", wrong: ["Aggiungere un punto esclamativo", "Cambiarla ogni lunedì con il nome del giorno"] },
  fabbrica: { title: "C'è ancora la parola di fabbrica.", right: "Cambiarla prima di accendere l'apparecchio", wrong: ["Coprire l'etichetta con il nastro", "Fidarsi: è scritta in piccolo"] },
  gemella: { title: "Chi lavora si collega a qualunque rete con il nome giusto.", right: "Far controllare il certificato prima di collegarsi", wrong: ["Usare un nome più difficile", "Alzare la potenza del segnale"] },
  aperto: { title: "Un apparecchio obbedisce a chiunque sia in rete.", right: "Chiedere un permesso prima di accettare comandi", wrong: ["Metterlo in un'altra stanza", "Cambiargli nome"] },
  vecchio: { title: "Un programma non si aggiorna da anni.", right: "Aggiornarlo, o staccarlo se nessuno lo aggiorna più", wrong: ["Riavviarlo una volta alla settimana", "Lasciarlo stare: finora ha funzionato"] },
  chiaro: { title: "Un apparecchio racconta tutto in chiaro.", right: "Cifrare quello che trasmette", wrong: ["Fargli trasmettere più in fretta", "Abbassargli il volume"] },
  piatta: { title: "La cassa e gli ospiti stanno sulla stessa rete.", right: "Dividere la rete: ognuno dalla sua parte", wrong: ["Chiedere agli ospiti di non guardare", "Comprare una cassa nuova"] },
  abbina: { title: "Un aggeggio si abbina a chiunque.", right: "Chiedere conferma sullo schermo prima di abbinarsi", wrong: ["Dargli un nome buffo", "Tenerlo in tasca"] },
  segui: { title: "Un cerca-oggetti segue chi non lo sa.", right: "Avvisare chi se lo porta addosso, e toglierlo", wrong: ["Togliergli la pila e rimetterlo a posto", "Aspettare che si scarichi"] },
  tessera: { title: "Il badge si copia in tre secondi.", right: "Tessere che rispondono a una domanda diversa ogni volta", wrong: ["Una custodia più spessa", "Stampare la foto più grande"] },
  cimice: { title: "In una stanza c'era una cimice.", right: "Cercare le trasmissioni prima delle riunioni importanti", wrong: ["Parlare più piano", "Mettere la musica alta"] },
};

// ------------------------------------------------------------------ gli incarichi
export const JOB_TEXT: Record<"bottega" | "casa" | "ufficio", string[]> = {
  bottega: ["«Un cliente dice che la nostra rete è un colabrodo. Vorrei saperlo prima del prossimo cliente.»", "«L'ha montata mio cugino. Mio cugino fa il pasticciere.»", "«Ieri la stampante ha stampato una poesia. Bella, ma non era nostra.»"],
  casa: ["«Ho la sensazione che la mia rete la usi tutto il palazzo.»", "«Le luci si accendono da sole. O è un fantasma, o è il vicino: preferirei il fantasma.»", "«Mi sono comprato sette cose che si collegano. Adesso ho paura di tutte e sette.»"],
  ufficio: ["{o} vuole una prova, per iscritto, prima che la faccia qualcun altro gratis.", "{o} ha un'ispezione fra tre giorni. Vogliono sapere che cosa troverà.", "«Dicono che siamo al sicuro. Lo dicono gli stessi che ci vendono la sicurezza.»"],
};
export const TASK_TEXT: Record<TaskKind, string> = { rete: "Entra nella rete «{n}»", mappa: "Prova due apparecchi in quella rete", codice: "Copia il badge che ti hanno lasciato (campo vicino)", vicino: "Abbinati all'aggeggio che ti hanno indicato", cimice: "Trova la cimice (UHF)" };
export const REPORT_SAYS = { full: ["Leggono il rapporto in silenzio. Alla fine qualcuno dice: «E noi pagavamo per dormire tranquilli».", "«Si capisce tutto», dicono. È il complimento più raro del mestiere."], part: ["Il rapporto è utile, ma su un punto ti richiamano per spiegazioni.", "Lo passano al cugino. Il cugino annuisce troppo."], none: ["Ti ringraziano. Il giorno dopo hanno comprato una cassa nuova e coperto l'etichetta con il nastro."] };

// ------------------------------------------------------------------ chi ti cerca nell'aria
export type VanDef = { id: string; text: string; opts: ROpt[] };
export const VANS: VanDef[] = [
  { id: "furgone", text: "Un furgone grigio passa piano, per la terza volta. Sul tetto ha un'antenna che gira.", opts: [
    { id: "spegni", label: "Spegni tutto e aspetta", eff: { expo: -30 }, says: "L'antenna gira ancora un po', poi si ferma. Ripartono. Riprendi a respirare." },
    { id: "caffe", label: "Porta un caffè a chi guida", cost: 20, eff: { expo: -45, meet: true }, says: "«Anche a lei tocca il turno di notte?» Parlate di antenne per dieci minuti. Non chiedono altro." },
    { id: "continua", label: "Continua come se niente fosse", eff: { xp: 30 }, says: "Passano oltre. Cercavano un baracchino, due strade più in là.", risk: 0.5, bad: { heat: 12, cr: -120 }, badly: "Il portellone si apre. Ti fanno firmare un verbale con tre copie carbone." }] },
  { id: "tecnico", text: "Una persona in tuta blu gira per la strada con un'antenna direttiva e un'aria paziente.", opts: [
    { id: "aiuta", label: "Offriti di aiutare", eff: { expo: -40, xp: 15 }, says: "Cercate insieme per mezz'ora. Trovate un tostapane che disturba tutto l'isolato." },
    { id: "sposta", label: "Cambia posto senza fretta", eff: { expo: -25 }, says: "Due isolati a piedi, con lo zaino che pesa come una colpa." },
    { id: "finta", label: "Accendi un segnale finto altrove", eff: { expo: -35, xp: 25 }, says: "La tuta blu si allontana verso il fiume, dove una scatoletta fa bip per nessuno.", risk: 0.35, bad: { heat: 9, expo: 10 }, badly: "Il segnale finto porta dritto a te. L'antenna direttiva non sbaglia: tu sì." }] },
  { id: "vicino", text: "Bussano. «Scusi, ma da quando c'è lei la mia televisione fa le righe.»", opts: [
    { id: "ripara", label: "Aggiusta la televisione", eff: { expo: -30, trust: 0, meet: true, xp: 10 }, says: "Un filtro da due crediti sul cavo. Ti offrono una fetta di torta e non fanno domande." },
    { id: "nega", label: "«Quali righe?»", eff: { expo: -5 }, says: "Una pausa lunga. Poi la porta si chiude, molto piano.", risk: 0.4, bad: { heat: 7 }, badly: "Chiama qualcuno. Quel qualcuno ha un tesserino." }] },
  { id: "elicottero", text: "Un elicottero fermo sopra il quartiere, da dieci minuti. Non è per te. Forse.", opts: [
    { id: "ascolta", label: "Smetti di trasmettere e ascoltalo", eff: { expo: -30, xp: 20 }, says: "Cercano una mucca scappata da un camion. La trovano in piscina." },
    { id: "prosegui", label: "Continua a bassa potenza", eff: { expo: -10, xp: 10 }, says: "Nel rumore delle pale non ti sente nessuno.", risk: 0.25, bad: { heat: 8 }, badly: "Una luce bianca, enorme, sulla tua finestra. Chiudi le tende con la massima dignità." }] },
];
export const vanById = new Map(VANS.map((v) => [v.id, v]));

// ------------------------------------------------------------------ la caccia alla volpe
export type FoxDef = { id: string; text: string; found: string; opts: ROpt[] };
export const FOXES: FoxDef[] = [
  { id: "pirata", text: "Da ieri qualcuno trasmette musica sopra la frequenza dei vigili. È bella musica.", found: "Una soffitta, un giradischi, e una persona di settant'anni con le cuffie più grandi della testa.", opts: [
    { id: "sposta", label: "Aiutala a trovare una frequenza libera", eff: { ethics: 2, fame: 2, xp: 30 }, says: "Due tacche più in là. Da stasera trasmette senza disturbare nessuno, e la prima dedica è per te." },
    { id: "denuncia", label: "Avvisa chi di dovere", eff: { cr: 250, heat: -4, war: 1 }, says: "Le portano via il trasmettitore, ma non i dischi." }] },
  { id: "disturbo", text: "Un disturbo spegne i telecomandi di mezzo quartiere. Nessuno apre più il garage.", found: "Un congelatore in una cantina, con un termostato impazzito. Nessun colpevole.", opts: [
    { id: "stacca", label: "Cambia il termostato", eff: { ethics: 1, xp: 25, others: 3 }, says: "Tre viti. Fuori si aprono undici garage tutti insieme, come un applauso." },
    { id: "gelati", label: "Chiama chi abita lì", eff: { meet: true, heat: -1 }, says: "Dentro ci sono quaranta gelati che si stanno sciogliendo. Vi organizzate." }] },
  { id: "spia", text: "Un trasmettitore piccolissimo, acceso solo quando si riunisce il consiglio comunale.", found: "Dentro un vaso di fiori, sul davanzale della sala riunioni.", opts: [
    { id: "giornale", label: "Porta tutto a un giornale", eff: { fame: 4, ethics: 2, xp: 25 }, says: "La mattina dopo il vaso è in prima pagina. I fiori, purtroppo, no." },
    { id: "ascolta", label: "Ascolta la prossima seduta", eff: { secret: true, cr: 120, ethics: -2 }, says: "Tre ore sui parcheggi. Ma alla fine, a microfoni spenti, ne valeva la pena." }] },
  { id: "palloncino", text: "Un pallone sonda è caduto in città. Fa ancora bip.", found: "Impigliato in un albero, con un biglietto: «se mi trovi, scrivimi».", opts: [
    { id: "scrivi", label: "Scrivi all'indirizzo", eff: { meet: true, xp: 25, trust: 0 }, says: "Risponde una scuola. Ti mandano ventisei disegni di palloni." },
    { id: "tieni", label: "Tieni gli strumenti", eff: { blank: 3, part: true }, says: "Un'antenna, una pila, tre schede. L'altitudine massima resta scritta: trentunomila metri." }] },
  { id: "gemello", text: "In piazza c'è una rete con lo stesso nome di quella del Comune. Non è quella del Comune.", found: "Uno zaino sotto una panchina. Il computer dentro è ancora caldo.", opts: [
    { id: "guardia", label: "Consegnalo", eff: { heat: -5, war: 2, cr: 300 }, says: "Dentro c'erano le parole d'ordine di novanta persone. Vengono avvisate tutte." },
    { id: "avvisa", label: "Avvisa le persone, una per una", eff: { ethics: 4, fame: 3, others: 3 }, says: "Novanta messaggi. Sessanta risposte. Una torta." }] },
  { id: "innamorato", text: "Ogni sera, alle nove, qualcuno trasmette una sola frase in Morse. Sempre la stessa.", found: "Un balcone al quinto piano. Dall'altra parte della strada, una finestra buia.", opts: [
    { id: "consegna", label: "Porta il messaggio alla finestra di fronte", eff: { ethics: 1, xp: 30, meet: true }, says: "«Ha imparato il Morse per me?» La sera dopo, alle nove e un minuto, arriva una risposta." },
    { id: "lascia", label: "Lascia le cose come stanno", eff: { heat: -2, xp: 15 }, says: "Certe trasmissioni non sono per chi le intercetta. Spegni, e fai piano." }] },
];
export const foxById = new Map(FOXES.map((f) => [f.id, f]));

// ------------------------------------------------------------------ l'esame, i collegamenti, i numeri
export const EXAM: { q: string; ok: string; no: [string, string] }[] = [
  { q: "Le onde corte arrivano lontano perché…", ok: "rimbalzano sull'alta atmosfera", no: ["pesano meno delle altre", "seguono i cavi sottomarini"] },
  { q: "«73», alla fine di un collegamento, vuol dire:", ok: "i migliori saluti", no: ["ripeti, non ho capito", "spegni tutto"] },
  { q: "Prima di trasmettere si deve…", ok: "ascoltare se la frequenza è libera", no: ["alzare la potenza al massimo", "contare fino a dieci"] },
  { q: "Un'antenna direttiva…", ok: "sente meglio da una parte sola", no: ["gira da sola verso nord", "funziona solo di giorno"] },
  { q: "«CQ» vuol dire:", ok: "chiamata generale: chi mi sente risponda", no: ["cambio quadro", "canale occupato"] },
  { q: "Se la lunghezza d'onda si dimezza, la frequenza…", ok: "raddoppia", no: ["si dimezza anche lei", "resta uguale"] },
  { q: "Una chiamata di soccorso…", ok: "ha sempre la precedenza", no: ["si ignora se non è per te", "va fatta solo di giorno"] },
  { q: "Il guadagno troppo alto…", ok: "satura il ricevitore e rovina tutto", no: ["fa arrivare il segnale prima", "consuma l'antenna"] },
  { q: "La notte, sulle onde basse, si sente…", ok: "più lontano", no: ["solo la polizia", "niente: chiudono tutti"] },
  { q: "Una cartolina QSL serve a…", ok: "confermare un collegamento", no: ["pagare la licenza", "prenotare una frequenza"] },
  { q: "L'effetto Doppler, su un satellite che passa…", ok: "fa scivolare la frequenza", no: ["ne cambia il colore", "lo rende più lento"] },
  { q: "Un codice «a rotazione» in un telecomando…", ok: "cambia a ogni pressione", no: ["gira in senso orario", "si legge al contrario"] },
  { q: "Quale tessera è più difficile da copiare?", ok: "quella che risponde a una domanda ogni volta diversa", no: ["quella più spessa", "quella con la foto più grande"] },
  { q: "«QTH» è…", ok: "il posto da cui trasmetti", no: ["il nome del tuo ricevitore", "l'ora esatta"] },
  { q: "Una rete Wi-Fi senza chiave…", ok: "la può ascoltare chi passa", no: ["è più veloce e più sicura", "si spegne da sola"] },
  { q: "Per tenere lontano il fulmine dall'antenna:", ok: "si scollega e si mette a terra", no: ["si dipinge di bianco", "si abbassa il volume"] },
  { q: "La lettera R in Morse, punto-linea-punto, da sola vuol dire:", ok: "ricevuto", no: ["ripeti", "rumore"] },
  { q: "Provare la sicurezza di una rete non tua si può…", ok: "solo con il permesso di chi la gestisce", no: ["se è di notte", "se il nome è buffo"] },
];
export const QSO = [
  "«Qui {c}, ti sento forte e chiaro.» Parla {p}. Fuori ha la finestra aperta e si sente la città.",
  "{p}, da {c}: «Uso un filo steso fra due balconi. Il vicino crede che sia per i panni».",
  "La voce di {p} va e viene come una marea. Capisci il nome, la città, {c}, e «settantatré».",
  "{p}, da {c}, ti racconta il tempo, l'antenna e il gatto. In quest'ordine d'importanza, dice. Il gatto protesta.",
  "«Sei il primo collegamento della serata», dice {p} da {c}. Dalla voce, forse della settimana.",
];
export const QSO_NONE = ["Chiami tre volte. Risponde il fruscio, con molta educazione.", "Qualcuno risponde, poi la banda si chiude come una porta.", "Solo il ronzio. Chiede sempre la stessa cosa."];
export const NUMBERS_TEXT = { piece: "Il gruppo {n} del messaggio di questa settimana.", whole: "Il messaggio è completo. Tolto il disturbo, resta il nome di una città: {c}. E un'ora: qualunque.", place: ["Dietro la terza cabina della stazione c'è una scatola di latta. Dentro, quello che qualcuno ha lasciato per chi ascolta.", "Un armadietto, un numero, una chiave attaccata sotto la panchina. Chi conta alla radio ti stava contando.", "Un cimitero di telefoni a gettoni. L'ultimo della fila suona. Rispondi: «Ce l'hai fatta», dice la voce dei numeri. «Guarda sotto.»"] };
export const DOSSIER = {
  vendi: { label: "Vendilo al Mediatore", says: "Conta le pagine, non le legge. «Pagano per sapere che cosa si sente. Mai per farlo smettere.»" },
  stampa: { label: "Dallo a un giornale", says: "Esce la domenica: «Quello che la città dice senza saperlo». Il lunedì mezza città cambia la parola d'ordine." },
  citta: { label: "Consegnalo al Comune", says: "Lo protocollano, lo timbrano e, incredibilmente, lo leggono. In settimana chiudono quattro reti aperte." },
};
