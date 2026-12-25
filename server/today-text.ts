// Le parole della giornata: il saluto, i titoli del diario e le righe che si scrivono da sole. {n} il numero, {c} la città.
import type { AreaId } from "../shared/today.ts";

/** Il saluto della stanza, per ora e per tempo. */
export const HELLO: Record<"notte" | "alba" | "mattina" | "pomeriggio" | "sera", string[]> = {
  notte: ["La città dorme. Il modem no.", "A quest'ora si sentono le cose che di giorno non parlano.", "Tutte le finestre spente, tranne la tua.", "Le tre di notte hanno la voce di un ventilatore."],
  alba: ["La prima luce entra di traverso, come chi non ha le chiavi.", "Il caffè è ancora un'idea.", "Passa il primo tram. Dentro, nessuno.", "Il cielo cambia colore piano, per non svegliare nessuno."],
  mattina: ["La città si è messa in moto senza chiederti niente.", "C'è posta, c'è rumore, c'è da fare.", "Qualcuno al piano di sopra sposta un mobile. Di nuovo.", "Una mattina come le altre, cioè tutta da decidere."],
  pomeriggio: ["Il pomeriggio è lungo, e i conti restano aperti.", "Il sole gira intorno alla scrivania.", "È l'ora in cui le persone dicono di sì per stanchezza.", "Dalla strada salgono voci e un motorino."],
  sera: ["Si accendono le insegne, e con loro la gente.", "È l'ora in cui le serrature si annoiano.", "La sera promette. Di solito mantiene a metà.", "Le finestre si accendono una alla volta, come un telefono che squilla."],
};
export const HELLO_SKY: Record<string, string[]> = {
  pioggia: ["Piove. Le orme durano poco, i pensieri di più."], temporale: ["Fuori il temporale prova la porta."], neve: ["Nevica. La città abbassa la voce."], nebbia: ["Dalla finestra si vede solo la finestra."], afa: ["Fa un caldo che piega le carte."], vento: ["Il vento prova tutte le persiane, in ordine."],
};
export const HELLO_AWAY = ["Sei a {c}. La tua stanza ti aspetta con le luci come le hai lasciate.", "Casa è lontana: da {c} si vede tutto più piccolo."];

/** Le righe del diario, una per ogni cosa che hai fatto davvero. La prima forma è per uno, la seconda per tanti. */
export const LINES: { k: string; area: AreaId; one: string[]; many: string[] }[] = [
  { k: "a:deliver", area: "rete", one: ["Un contratto consegnato. Chi l'ha chiesto non ha detto grazie.", "Ho chiuso un lavoro, e nessuno ha fatto domande."], many: ["{n} contratti consegnati, uno dietro l'altro.", "Giornata di consegne: {n}, e nessuna contestata."] },
  { k: "ghost", area: "rete", one: ["Da un sistema ho preso quello che serviva, e nessuno lo sa.", "Una volta ho preso l'uscita sul retro senza che si muovesse una foglia."], many: ["{n} volte dentro e fuori senza lasciare un'impronta."] },
  { k: "logs", area: "rete", one: ["Ho cancellato una riga sola. Quella giusta."], many: ["{n} righe di log che adesso non esistono più.", "Ho passato un po' di tempo a cancellarmi: {n} righe."] },
  { k: "t:copy", area: "rete", one: ["Un file in più nell'archivio."], many: ["{n} file copiati. Pesano niente, e valgono parecchio."] },
  { k: "traced", area: "rete", one: ["Mi hanno preso una volta. Il telefono scottava ancora."], many: ["Mi hanno preso {n} volte: oggi il Reticolo aveva buona memoria."] },
  { k: "attrib", area: "caccia", one: ["Ho dato un nome a un'ombra."], many: ["{n} ombre hanno un nome, da oggi."] },
  { k: "a:preside", area: "caccia", one: ["Ho fatto la guardia a un nodo."], many: ["Ho fatto la guardia a {n} nodi."] },
  { k: "a:deploySensor", area: "caccia", one: ["Un sensore posato dove nessuno guarda."], many: ["{n} sensori posati dove nessuno guarda."] },
  { k: "t:patch", area: "caccia", one: ["Un sistema chiude meglio di ieri."], many: ["{n} sistemi chiudono meglio di ieri."] },
  { k: "cr:met", area: "gente", one: ["Ho conosciuto una persona nuova."], many: ["Ho conosciuto {n} persone. Di qualcuna ricorderò il nome."] },
  { k: "cr:talk", area: "gente", one: ["Due parole con qualcuno, per strada."], many: ["Ho parlato con {n} persone, e almeno una diceva la verità."] },
  { k: "cr:drink", area: "gente", one: ["Ho offerto da bere. Mi hanno raccontato una cosa."], many: ["Ho offerto da bere {n} volte. Il conto lo tiene il barista."] },
  { k: "cr:meet", area: "gente", one: ["Un ritrovo, durato più del previsto."], many: ["{n} ritrovi in un giorno: ho finito la voce."] },
  { k: "cr:story", area: "gente", one: ["Ho messo le mani nella storia di qualcuno. Vedremo."], many: ["Ho deciso per gli altri {n} volte. Non so se è un vizio."] },
  { k: "bld:favor", area: "casa", one: ["Un favore a chi abita qui."], many: ["{n} favori nel palazzo. Sulle scale adesso mi salutano."] },
  { k: "bld:rest", area: "casa", one: ["Ho dormito nel mio letto. Succede."], many: ["Ho dormito {n} volte, e una anche bene."] },
  { k: "bld:own", area: "casa", one: ["In casa c'è un mobile nuovo."], many: ["In casa ci sono {n} cose nuove, e meno spazio."] },
  { k: "bld:wall", area: "casa", one: ["Il muro del vicino ha detto qualcosa."], many: ["I muri, oggi, hanno parlato {n} volte."] },
  { k: "sh:deal", area: "botteghe", one: ["Un affare in bottega."], many: ["{n} affari in bottega, e le tasche più leggere."] },
  { k: "arc:play", area: "botteghe", one: ["Un gettone in sala giochi."], many: ["{n} gettoni in sala giochi. Per studio."] },
  { k: "arc:beat", area: "botteghe", one: ["Ho tolto il primato a qualcuno. Se ne accorgerà."], many: ["Ho tolto {n} primati. Qualcuno sta già cambiando un biglietto in monete."] },
  { k: "tr:trip", area: "viaggi", one: ["Ho fatto un viaggio, con la fronte contro il finestrino."], many: ["{n} viaggi: ho visto più banchine che piazze."] },
  { k: "tr:sight", area: "viaggi", one: ["Dal finestrino è passata una cosa che non dimentico."], many: ["Dal finestrino sono passate {n} cose da ricordare."] },
  { k: "tr:job", area: "viaggi", one: ["Un pacco è arrivato dove doveva."], many: ["{n} pacchi arrivati dove dovevano."] },
  { k: "rf:rec", area: "etere", one: ["Ho messo un segnale su nastro."], many: ["{n} segnali su nastro. L'aria è piena di gente."] },
  { k: "rf:sig", area: "etere", one: ["Ho sentito un segnale che non conoscevo."], many: ["Ho sentito {n} segnali che non conoscevo."] },
  { k: "rf:fox", area: "etere", one: ["Ho trovato la trasmittente nascosta. Era dove non si guarda mai."], many: ["Ho trovato {n} trasmittenti nascoste."] },
  { k: "rf:call", area: "etere", one: ["Ho chiamato nel buio, e il buio ha risposto."], many: ["Ho chiamato {n} volte, e qualcuno c'era."] },
  { k: "rf:net", area: "etere", one: ["Una rete senza fili mi ha fatto passare, piano."], many: ["{n} reti senza fili, e nessuna con una password difficile."] },
  { k: "st:run", area: "sedi", one: ["Ho varcato una porta vera, di quelle con la maniglia."], many: ["{n} volte in posti dove non dovevo stare."] },
  { k: "st:caught", area: "sedi", one: ["Una guardia mi ha visto prima che la vedessi io."], many: ["Le guardie mi hanno visto {n} volte. Devo cambiare scarpe."] },
  { k: "st:paper", area: "sedi", one: ["Ho letto un foglio che non era per me."], many: ["Ho letto {n} fogli che non erano per me."] },
  { k: "ph:shot", area: "foto", one: ["Una fotografia."], many: ["{n} fotografie. Una mi piace."] },
  { k: "ph:post", area: "foto", one: ["Ho appeso una foto su Davanzale."], many: ["Ho appeso {n} foto su Davanzale."] },
  { k: "ph:case", area: "foto", one: ["In una foto c'era la risposta, in basso a destra."], many: ["{n} indagini risolte guardando bene."] },
  { k: "bn:done", area: "banco", one: ["Una cosa rotta adesso funziona."], many: ["{n} cose rotte adesso funzionano. Le mani sanno di stagno."] },
  { k: "bn:shock", area: "banco", one: ["Ho preso la scossa. Una volta basta."], many: ["Ho preso {n} scosse. Il banco mi conosce per nome."] },
  { k: "bn:sold", area: "banco", one: ["Ho venduto un apparecchio che avevo rimesso a nuovo."], many: ["Ho venduto {n} apparecchi rimessi a nuovo."] },
  { k: "ag:solve", area: "agenzia", one: ["Ho firmato un nome. Il filo rosso finiva lì."], many: ["{n} casi chiusi. Il sughero è quasi vuoto."] },
  { k: "ag:tail", area: "agenzia", one: ["Ho seguito una persona fino in fondo alla strada."], many: ["Ho seguito {n} persone. Nessuna si è voltata, o quasi."] },
  { k: "ag:stake", area: "agenzia", one: ["Ho passato la notte a guardare una finestra."], many: ["{n} finestre guardate a lungo."] },
  { k: "ag:chore", area: "agenzia", one: ["Un lavoretto da pochi soldi, fatto bene."], many: ["{n} lavoretti, e una suola consumata."] },
  { k: "on:live", area: "onda", one: ["Ho parlato a una città intera, e lei è rimasta ad ascoltare."], many: ["{n} dirette. La voce regge, il caffè meno."] },
  { k: "on:letter", area: "onda", one: ["Una lettera per la radio. L'ho letta due volte."], many: ["{n} lettere per la radio, e a tutte una risposta."] },
  { k: "on:news", area: "onda", one: ["Ho dato una notizia prima degli altri."], many: ["{n} notizie in onda. Qualcuno, da qualche parte, ha spento la radio."] },
  { k: "on:move", area: "onda", one: ["Ho traslocato la stazione di notte, con i dischi sotto il cappotto."], many: ["{n} traslochi. I dischi pesano sempre di più."] },
  { k: "stock:trade", area: "affari", one: ["Un'operazione in Borsa, senza pensarci troppo."], many: ["{n} operazioni in Borsa. I numeri verdi sono più simpatici."] },
  { k: "a:fence", area: "affari", one: ["Il ricettatore ha preso una cosa sola."], many: ["Il ricettatore ha preso {n} cose, sospirando ogni volta."] },
  { k: "mw:build", area: "virus", one: ["In laboratorio è nata una creatura."], many: ["In laboratorio sono nate {n} creature."] },
  { k: "disinfect", area: "virus", one: ["Un sistema è guarito."], many: ["{n} sistemi guariti."] },
  { k: "ircmsg", area: "linea", one: ["Una riga in chat."], many: ["{n} righe in chat, quasi tutte sensate."] },
  { k: "bbs:post", area: "linea", one: ["Ho lasciato un messaggio su una bacheca."], many: ["Ho lasciato {n} messaggi in bacheca. Risponderanno domani, o mai."] },
  { k: "bbs:door", area: "linea", one: ["Una partita su un BBS, col modem che fischiava."], many: ["{n} partite sui BBS."] },
  { k: "a:buyTool", area: "stanze", one: ["Uno strumento nuovo."], many: ["{n} strumenti nuovi."] },
  { k: "heist:won", area: "amici", one: ["Un colpo in squadra, riuscito."], many: ["{n} colpi in squadra, riusciti."] },
  { k: "duelwin", area: "amici", one: ["Ho vinto un duello."], many: ["Ho vinto {n} duelli."] },
];

/** Il titolo della pagina, secondo quello che ha riempito la giornata. */
export const TITLES: Record<AreaId, string[]> = {
  rete: ["Dentro e fuori", "La linea era libera", "Porte che non erano porte", "Il rumore del modem"],
  caccia: ["Risalendo il filo", "Qualcuno era passato di qui", "La guardia", "Impronte nell'olio"],
  gente: ["Facce", "Quello che dicono al bar", "Nomi da ricordare", "Due chiacchiere, poi tre"],
  casa: ["Cose di casa", "Il pianerottolo", "Muri sottili", "Le scale a piedi"],
  botteghe: ["Un gettone ancora", "Vetrine", "Resto in monete", "La campanella della porta"],
  viaggi: ["Il posto accanto al finestrino", "Binario morto, binario vivo", "Altrove", "Coincidenze"],
  etere: ["Onde corte", "Qualcuno trasmette", "Fruscio", "Voci senza filo"],
  sedi: ["Il giro delle guardie", "Porte vere", "In punta di piedi", "Il terzo piano"],
  foto: ["Luce buona", "Messa a fuoco", "Quello che c'era sullo sfondo", "Un rullino"],
  banco: ["Odore di stagno", "Viti nella tazza", "Si è acceso", "Un fusibile da due soldi"],
  onda: ["In onda", "Voce bassa", "Fra un disco e l'altro", "Qualcuno ascolta"],
  agenzia: ["Il filo rosso", "Domande", "Suole consumate", "La sedia dei clienti"],
  affari: ["Comprare, vendere", "Il prezzo delle cose", "Numeri verdi", "La mano sul banco"],
  virus: ["Creature", "Sotto vetro", "Il laboratorio di notte", "Contagio"],
  linea: ["In linea", "Il fischio del modem", "Risposte", "Caratteri verdi"],
  stanze: ["Le mie stanze", "Serrature", "Ferro nuovo", "Il ventilatore"],
  amici: ["In due è meglio", "Squadra", "Conti da pareggiare", "Dalla stessa parte"],
};
export const QUIET = { title: ["Una pagina corta", "Quasi niente", "Solo un giro"], lines: ["Uno sguardo, due appunti, e ho richiuso.", "Oggi il Reticolo ha fatto da sé.", "Una giornata piccola. Servono anche quelle."] };
export const FULL_LINES = ["Tutto quello che mi ero promesso, l'ho fatto.", "Tre propositi su tre: segno la data.", "Per una volta la lista è finita prima di me."];
