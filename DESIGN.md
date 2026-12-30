# AETHER — note di design

Punto di partenza: la conversazione Grok «Rielaborazione moderna di Uplink in multiplayer cyberpunk»
(mondo persistente condiviso, rosso/blu, sabotaggio, classifiche multiple, estetica da film hacker),
il sorgente C++ di Uplink e la bozza AETHER generata da Grok (TanStack Start + Postgres).

## Cosa viene da dove

**Dal modello di Uplink** (sorgente in `extracted/uplink`):
- rimbalzo sui relay scelto sulla mappa, con il monitor che risale la catena **hop per hop** fino al gateway;
- strumenti che girano in parallelo e si dividono la CPU (Password Breaker che rivela un carattere alla volta, bypass di proxy/firewall/monitor, Decrypter, Log Deleter);
- hardware del gateway (CPU, modem, memoria) che decide velocità, hop massimi e task contemporanei;
- log persistenti sui nodi e consegna dei contratti verificata sullo stato del mondo.

**Dalla bozza AETHER** (`extracted/grok`): nome, ambientazione Reticolo 2039, ranghi per cellula,
catalogo di software, backdoor sui relay, honeypot, incastri, NPC che tengono vivo il mondo, testi in italiano.
La bozza non è stata riusata come codice: dipendeva dall'infrastruttura Grok/Vercel e i suoi mini-giochi
inviavano al client la soluzione. Qui tutto è autoritativo sul server.

**Dalla visione Grok**: mondo condiviso e persistente, conseguenze che restano (nodi rinforzati, relay
avvelenati, file cancellati), classifiche multiple, cat-and-mouse rosso/blu, rischio permanente («burned»).

## Il ciclo

**Rosso**: contratto → rimbalzo sulla mappa → connessione (parte il trace) → bypass e password →
lavoro (copia, cancella, altera un record, installa backdoor) → **pulizia del log** → stacco → consegna.

**Blu**: contratti cliente con credenziali (niente password, niente trace) → rinforzo nodi, bonifica relay,
honeypot sui file → **cacce**: leggere il log del nodo violato, seguire l'IP d'origine relay dopo relay
fino al gateway colpevole, consegnarne l'IP. Forensics ricostruisce le righe cancellate male.

## La catena delle prove (meccanica centrale)

Ogni connessione scrive righe vere nel mondo condiviso:
- su ogni relay: `ROUTE <hop precedente> -> <hop successivo>`;
- sul bersaglio: `CONNECT`, `WARN` (bypass e breaker sono rumorosi), `LOGIN`, `FILE`, `RECORD`, sempre con l'IP da cui arrivi.

Sei identificabile finché la catena è intatta: bersaglio → relay → … → gateway.
- Log Deleter v1 lascia un buco visibile (ricostruibile con Forensics per 30 minuti), v2 cancella pulito, v3 riscrive l'IP d'origine.
- Falsificare l'origine verso il gateway di un rivale **lo incastra davvero**: la Guardia del Reticolo e i blu seguono le prove visibili, non la verità.
- I log dei relay scadono dopo 25 minuti e quelli dei bersagli dopo 75: il tempo gioca per il rosso, la velocità per il blu.
- Dopo 6 minuti la Guardia del Reticolo (NPC) percorre la catena: se arriva a un gateway, calore +20 a quel giocatore.

## Interazioni fra giocatori già attive

- **Backdoor**: chi rimbalza sul relay avvelenato da un rivale viene tracciato più in fretta (×0,35 su quell'hop); il proprietario incassa una provvigione e riceve l'IP della vittima.
- **Honeypot**: chi copia il file trappola prende calore e il suo IP arriva al blu che l'ha piazzata.
- **Incastri**: contratti rossi per far ricadere un'intrusione su un altro handle (anche un giocatore vero).
- **Presidio e contro-trace**: un blu presidia un nodo; se un rosso ci entra mentre il blu è online, lo vede e può accelerare il trace (×1,7 per 20 s). Se il rosso viene preso, il blu incassa.
- **Cacce**: ogni intrusione che lascia danni genera (80%) una caccia per i blu, risolvibile solo seguendo i log.
- **Registro**: 200 CR per risolvere un IP in handle o viceversa; serve ai blu per confermare e ai rossi per trovare chi incastrare.
- **Calore**: sale con tracce, attribuzioni e honeypot; a 100 il gateway viene sequestrato (multa, hardware −1, archivio perso, nuovo IP).

## Gateway attaccabili

Ogni giocatore (e ogni NPC) ha un gateway raggiungibile componendo il suo IP: non compare sulla mappa.
- **Come si trova un indirizzo**: Registro (200 CR), passaggi sui tuoi backdoor, honeypot scattati, cacce risolte, intrusi tracciati. Finiscono nella rubrica «Indirizzi noti» della scheda Gateway.
- **Difese** (nuovo hardware, livelli 1-5): proxy, firewall e monitor del gateway salgono con il livello; la password si allunga e **cambia dopo ogni intrusione**.
- **Dentro**, con l'accesso admin: copiare o cancellare i file dell'archivio della vittima (le copie valgono per consegnare i suoi contratti), **prosciugare i conti** (15%, max 2.000 CR, una volta ogni 30 minuti per vittima), **sovraccaricare la CPU** (strumenti della vittima a metà velocità per 10 minuti).
- **Difesa attiva**: se il proprietario è online riceve l'allarme e può lanciare il contro-trace. Se l'intruso viene tracciato, la vittima riceve metà multa più il maltolto e il suo indirizzo.
- **Rivalsa**: ogni intrusione che lascia danni genera per la vittima un contratto di caccia personale. Il log del proprio gateway è nella scheda Gateway; da lì si risale relay dopo relay come in una caccia blu. Ricompensa: 400 CR più quanto rubato.
- **Protezione dei nuovi**: sotto i 200 XP non si può attaccare un gateway né essere attaccati.

## Mercato tra giocatori

Nella scheda Mercato, accanto all'attrezzatura:
- **Mercato nero**: i file rubati si mettono in vendita a un prezzo scelto (100-50.000 CR, massimo 5 annunci, 3 ore).
  Chi compra riceve una copia «originale», valida per consegnare i contratti; il mercato trattiene il 10%.
  Ogni annuncio mostra quanti contratti aperti chiedono proprio quel file. Gli invenduti tornano nell'archivio.
- **Ricettatore**: un NPC compra subito qualsiasi file, a prezzo basso (in base al valore e alla dimensione del file):
  tiene liquido il mercato anche con pochi giocatori.
- **Taglie**: contratti scritti dai giocatori, con la ricompensa in deposito e una commissione del 5% non rimborsabile.
  Tipi: estrazione (il file arriva a chi paga), cancellazione, assalto al gateway di un handle (vale un prelievo
  o un sabotaggio riuscito dopo l'accettazione), incastro (solo rossi), localizzazione (si consegna l'IP del suo gateway,
  che arriva anche a chi paga). Si sceglie la bacheca (rossi o blu) e la durata (1-24 ore); scadute o ritirate,
  la ricompensa torna indietro. Al massimo 3 taglie aperte per handle.

## Profondità: archivi, contratti, bottino, fama, giustizia

### La popolazione
100 cittadini generati da un seme fisso (`server/people.ts`), ognuno con foto tessera (PixelLab), anno e città di nascita,
mestiere, ID Reticolo, conto in banca, eventuale carriera universitaria e precedenti. Compaiono in:
anagrafe (Archivio Civico di Vesper: stato in vita, residenza, nulla osta, e l'unico posto dove si legge l'ID Reticolo),
casellario (Polizia di Meridia: precedenti, stato), atenei (Halcyon e Karsk: corso, titolo, voto),
banche (Orsini Kreditt per i ricchi, Credito Cooperativo di Meridia per gli altri: conto e saldo).
Gli archivi si interrogano con una ricerca libera (nome, anno, mestiere, città, ID, numero di conto), come in Uplink.

### Contratti (18 tipi)
Rossi: estrazione, cancellazione, **alterazione con movente** (far risultare morto qualcuno, pulire o sporcare una fedina,
regalare una laurea, alzare un voto, dare un nulla osta), **profilo** (pochi indizi, da incrociare fra più archivi, per
consegnare l'ID Reticolo della persona), **bonifico** fra due conti, **distruzione** di un intero archivio,
**trasporto** (un carico grosso da un nodo a un altro prima che si corrompa, 12 minuti), backdoor, incastro, più le taglie.
Blu: rinforzo, bonifica, honeypot, caccia, profilo (con credenziali su tutti gli archivi), e tre contratti che nascono
da quello che fanno i rossi: **ripristino** di un record manomesso, **recupero** di un file dal backup, **storno** di un bonifico.
- **Grado** (Ordinario → Leggendario) dalla sicurezza del nodo: decide paga, probabilità di bottino e fama; i gradi alti
  si vedono solo con abbastanza fama (60 / 250 / 700).
- **Complicazioni** casuali: Urgente (12 minuti, +40%), Senza traccia (+50% se nel log non resta nessuna tua riga),
  Presidiato (trace +35%, paga +30%).

### Bottino e rarità
Cinque rarità (Comune, Non comune, Raro, Epico, Leggendario). I file di dati hanno una rarità dal loro valore.
- **Exploit** (monouso): Alibi (calore −25), Loop di telecamera (trace fermo 20 s), 0-day Proxy e Firewall,
  Scrubber di sessione (cancella pulite le tue righe), Rotta fantasma (trace da zero), Chiave scheletro (admin immediato),
  Avvocato (cade l'accusa più grave).
- **Chip** (permanenti, 1-4 slot secondo il rango): velocità strumenti, trace più lento, copia più rapida, archivio più
  grande, meno calore, ricompense più alte, più fortuna, hop in più.
- **Leggendari unici**, solo nei nodi nascosti e una volta per handle: Nucleo Joshua, Deck di Zero Cool, Memoria di Johnny,
  Cortex di Jobe.
- Da dove arriva: tiro alla consegna dei contratti (8-60% secondo il grado), pacchetti che compaiono sui nodi e che prende
  chi arriva primo, nodi nascosti, mercato nero, furto dai gateway altrui (gli oggetti in archivio si portano via;
  i chip montati no).

### Nodi nascosti e War Dialer
Quattro nodi non sono su nessuna mappa: Crystal Palace (WarGames, password JOSHUA), Gibson (Hackers, password GOD),
Pharmakom (Johnny Mnemonic, un file da 48 GQ che serve tanta memoria per portare via), VSI (Il Tagliaerbe).
Il War Dialer (100 CR a scansione) compone numeri a tappeto e ogni tanto ne trova uno; chi conosce l'IP può anche
comporlo a mano, quindi le coordinate si possono vendere o regalare.

### Fama, etica, imprese, ranghi
- 12 ranghi di esperienza per cellula. La **fama** è separata: sale con contratti, imprese e colpi grossi, sbiadisce di
  circa l'1% l'ora, dà un titolo pubblico, apre i contratti scottanti. Per i rossi ha un prezzo: +2% di velocità del trace
  per ogni titolo.
- **Etica** da Spietato a Idealista, secondo quello che si fa (per ora è un tratto visibile, senza effetti).
- 18 **imprese** con nomi dai film (Hack the Planet!, Crash Override, Mess with the best, Corriere mnemonico,
  L'unica mossa vincente…), alcune segrete.

### Rischio e giustizia
Il calore resta l'attenzione a breve termine; i **capi d'accusa** sono il fascicolo a lungo termine.
- Si prendono quando si viene tracciati in flagrante (2), identificati da un'indagine (1), attribuiti da un blu (2),
  presi da un honeypot (1), incastrati (2); la frode bancaria vale 3.
- **Mandato**: Attenzionato (3 punti, trace +10%), Ricercato (6, trace +20%, indagini due volte più rapide),
  Mandato federale (9, trace +30%): al capo d'accusa successivo scatta l'**arresto**.
- **Arresto** (anche a calore 100): custodia da 1 a 6 minuti o cauzione, multa del 20-40%, archivio sequestrato, un chip
  montato perso una volta su due, CPU e modem −1, −5% XP, nuovo indirizzo; il fascicolo si chiude. Dalla 0.52.0 il sequestro è provvisorio: vedi «Il processo».
- **Indagini visibili**: nella scheda Gateway c'è il conto alla rovescia di ogni indagine aperta (6 minuti, 3 per banche,
  polizia e militari). È il tempo per tornare a cancellare i log sui relay.
- **Bonifici verso il proprio conto**: massimo 25% del saldo, due per sessione; il denaro resta in transito e arriva solo
  se l'indagine si chiude senza un nome. Se ti risalgono, o un blu storna, torna indietro.
- **Ripulirsi**: entrare nel casellario di Meridia e svuotare il proprio fascicolo (o quello di un altro handle), oppure
  usare un Avvocato.

## Il planisfero e il rimbalzo

La mappa è un vero planisfero 320×180, disegnato dalla sagoma reale dei continenti (Natural Earth, pubblico dominio;
`scripts/worldmap.py` e `scripts/worldmap-styles.py`). Cinque stili a scelta, salvati nel browser: Reticolo (vettoriale),
Uplink (blu a retino), NORAD (fosfori ambra, da WarGames), Neon (continenti a circuito, texture PixelLab), Notte
(luci delle città vere). Tutti condividono la stessa geografia, quindi i nodi stanno sempre sulle stesse città.
Ogni handle chiama da una città assegnata dal suo indirizzo.

Il rimbalzo non conta più solo gli hop. Ogni relay ha un moltiplicatore del tempo di risalita, che la mappa mostra
prima di collegarsi (`routeTrace` in `shared/rules.ts`, la stessa funzione su server e client):
- **Tipo di relay** (17 in tutto): Pubblico ×1, gratis, log 25 min · Carrier commerciale ×0,75, log 45 min ·
  Rete grigia ×1,25, 60 CR, log 10 min · Offshore ×1,5, 200 CR, log 5 min · Satellitare ×1,8, 350 CR, log 15 min.
  La durata dei log decide quanto tempo hanno i blu per seguire la catena.
- **Confini**: ogni cambio di giurisdizione (sei regioni) vale ×1,35.
- **Distanza**: le tratte lunghe rallentano chi risale, da ×0,85 a ×1,25.
- **Chiavi**: se hai avuto l'accesso admin a un relay ne tieni le chiavi (×1,4) finché un blu non lo bonifica:
  la bonifica cambia la password e revoca le chiavi a tutti.
- **Usura**: ogni uso dello stesso relay negli ultimi 10 minuti toglie il 12% (fino a −50%): i percorsi abituali si bruciano.
- **Backdoor altrui** ×0,35, come prima.
- **Percorsi salvati**: tre rimbalzi preferiti per handle, nel browser.
- Il modem (e i chip) decidono quanti hop regge il rimbalzo, da 3 a 7 e oltre.

## Bilanciamento misurato

`scripts/playtest.ts` fa giocare a un bot la stessa operazione completa (bypass, password, decifra, copia, pulizia dei log)
a cinque livelli di equipaggiamento, con un rimbalzo ingenuo (solo relay pubblici) e uno curato (fino a 900 CR di tariffe),
con 1,8 secondi di reazione per azione. Trace consumato a fine operazione dopo la taratura:

| Livello | Bersaglio tipo | Ingenuo | Curato |
|---|---|---|---|
| Esordiente (tutto v1, 3 hop) | università, redazione | 42-46% | 25-27% |
| Primi acquisti (4 hop) | ateneo, anagrafe, trasporti | 60-70% | 37-43% |
| Metà carriera (v2, 5 hop) | corporazioni, laboratori | 44-80% | 27-48% |
| Avanzato (v3, 6 hop) | polizia federale | 73% | 44% |
| Fine gioco (tutto al massimo, 7 hop) | banca Orsini | 84% | 57% |

Prima della taratura nessuna operazione superava il 55% e la banca si chiudeva al 44%: CPU e versioni acceleravano più
di quanto la sicurezza rallentasse. Modifiche: potenza CPU +40% per livello (era +50%), versioni +30% (era +35%),
monitor 10,5 / 8,2 / 6,4 / 4,0 / 2,9 secondi per hop, password dei nodi blindati più lunghe da forzare,
costi degli ultimi livelli più alti (hardware 1.500 / 3.500 / 7.000 / 12.000; strumenti v3 a 4,5 volte la base),
custodia al massimo 4 minuti, sempre almeno quattro contratti di grado basso in bacheca.
Non misurati dal bot: economia nel lungo periodo, frequenza del bottino, lato blu.

## Economia e lato blu (misurati)

`scripts/economy.ts` campiona 4.000 contratti per cellula dal generatore vero e stima guadagno orario e tempi di crescita
a ritmo umano (rossi: durata dell'operazione dal playtest + 80 s fra lettura, rimbalzo e consegna; blu: 25 s per gli
incarichi brevi, 120 s per i profili, + 60 s).

Prima della taratura un rosso guadagnava 1.600-4.900 CR a contratto e tutto l'equipaggiamento costava 192.000 CR:
circa 3-4 ore per avere tutto. I blu pagavano 900-1.700 CR senza crescere col grado, ma con incarichi da pochi secondi
e nessun rischio rendevano all'ora quanto i rossi.

Dopo la taratura:

| | Rossi | Blu |
|---|---|---|
| Paga media per grado 0 → 4 | 1.100 → 3.470 CR | 560 → 1.560 CR |
| Guadagno orario per grado 0 → 4 | 31.000 → 85.000 CR | 23.000 → 63.000 CR |
| XP all'ora | 5.200 → 12.600 | 3.400 → 8.600 |
| Ore di contratti per comprare tutto | circa 6 | circa 9 |

Leve usate: `REWARD_SCALE = 0,7` su tutti i contratti generati (non su taglie e contratti di prova), strumenti v2 a 2,5
volte la base e v3 a 9 volte, hardware 1.500 / 4.500 / 12.000 / 26.000, soglie dei ranghi alti allungate fino a 56.000 XP,
paga e XP dei blu che crescono col grado del nodo. Con ricompense più basse le tariffe dei relay pesano di più:
un rimbalzo offshore e satellitare da 600 CR è un lusso ai gradi bassi e una scelta ai gradi alti.
Il modello non include: i gradi sbloccati dalla fama, le perdite per arresto, il bottino, le vendite al mercato nero.

Lato blu, verificato da `scripts/smoke-blue.ts` (un rosso fa danni, un blu chiude i contratti che ne nascono):
rinforzo, recupero, ripristino, storno, bonifica, caccia fino al gateway, profilo con credenziali su tutti gli archivi.
Corretti tre difetti che rendevano ingiocabili dall'interfaccia alcuni contratti blu: sui relay mancava il pulsante
delle credenziali del cliente (si parte da ospiti), nei profili le credenziali valevano solo sull'anagrafe, e il monitor
partiva contro un blu regolarmente incaricato prima che usasse le credenziali.

## La sala operativa dei blu (le loro spese)

I blu guadagnavano senza avere su cosa spendere. Ora hanno tre investimenti, tutti legati al gioco di difesa:
- **Console SOC** (hardware solo blu, 5 livelli, stessi costi dell'altro hardware: 44.000 CR in tutto): da 1 a 5 nodi
  presidiati insieme, da 2 a 6 sensori, presidi da 20 a 60 minuti, contro-trace da ×1,7 a ×2,1 con ricarica da 35 a 19 secondi.
- **Sensori** (1.200 CR, 45 minuti, su nodi e relay): avvisano quando passa un rosso e copiano ogni riga di log con un
  indirizzo d'origine. La copia si legge dalla scheda Gateway, non si cancella né si falsifica, e **vale come prova**
  quando il proprietario consegna una caccia; sulle cacce dove aveva un sensore il cliente paga il 25% in più.
  Contromossa dei rossi: con Monitor Bypass v2 i sensori si vedono dalla mappa, e da admin si possono staccare:
  la copia della sessione in corso va persa (quelle passate restano).
- **Analista di turno** (2.500 CR l'ora): i presidi restano attivi anche a giocatore scollegato e il contro-trace parte da solo.

Peso sull'economia: con quattro sensori sempre attivi e l'analista si spendono circa 9.000 CR l'ora, fra il 15 e il 35%
di quello che un blu guadagna (23.000-63.000 CR l'ora). Verificato da `scripts/smoke-soc.ts`.

## Mondo aperto: 320 nodi, esplorazione, reazioni

### Il mondo
Ai 34 nodi scritti a mano se ne aggiungono circa 290 generati da un seme fisso (`server/worldgen.ts`), su 73 città:
44 attività commerciali (banchi dei pegni, videonoleggi, hotel, casinò, sale giochi…), 40 aziende di nove settori,
20 uffici pubblici (imposte, dogane, catasto, motorizzazione…), 16 fra ospedali, cliniche e farmacie, 14 reti di servizio
(elettricità, acqua, traffico, aeroporti, porti), 14 laboratori, 12 banche, 12 scuole e biblioteche, 10 compagnie
telefoniche, 10 testate, 10 questure, tribunali e carceri, 14 relay, 70 PC di casa dei cittadini.
Ogni tipo ha nomi, difese, file, archivi e password del suo genere. I 100 cittadini hanno un datore di lavoro,
e ogni organizzazione ha un amministratore di sistema che a casa tiene gli appunti con la password dell'ufficio:
il PC di casa non è sorvegliato e la sua password è nome più anno di nascita.

### Esplorare
All'inizio si conoscono 30 nodi. Gli altri si scoprono con: **scansioni per regione** (War Dialer, ora in dotazione a tutti:
100 CR, da 2 a 5 nodi a scansione secondo la versione, e ogni tanto un nodo segreto), **componendo un IP** qualunque,
**il Registro** (anche per nome dell'organizzazione), **le compagnie telefoniche** (intercettando un cittadino si ottengono
casa e datore di lavoro), **i contratti** (il cliente dà l'indirizzo del bersaglio, tranne quello dei PC di casa).
La mappa ha sette inquadrature (mondo e sei regioni) e una ricerca fra i nodi conosciuti.

### Ogni nodo si comporta secondo quello che è
- **Sorveglianza**: un PC di casa non ha monitor; un negozio non guarda chi entra e il monitor parte solo alla prima
  mossa rumorosa (uno strumento, una password, un file); tutti gli altri tracciano dal primo istante.
- **Blocco del login**: uffici pubblici, ospedali e compagnie telefoniche bloccano l'utenza dopo 3 password sbagliate;
  banche, polizia e militari dopo 2, con un salto in avanti del trace.
- **Turni di notte**: negozi, uffici, scuole, aziende e laboratori hanno un livello di monitor in meno fra le 22 e le 6,
  ora locale del nodo (dalla sua longitudine).
- **Allerta**: dopo un'intrusione che lascia danni il nodo alza il monitor di un livello per 20 minuti e cambia password.
- **Ritorsione**: alla terza intrusione dello stesso handle, aziende, banche, laboratori, telefoniche e reti di servizio
  mettono una taglia sul suo indirizzo.
- **Comandi di sistema** (da admin, diversi per tipo): svuotare la cassa di un negozio; pubblicare un articolo su una
  testata (fama di un handle su o giù); intercettare un'utenza o deviare la propria linea da una telefonica (ultimo tratto
  del trace ×1,6 per 30 minuti); blackout regionale da una rete elettrica (monitor −1 e sensori ciechi per 5 minuti);
  mandato d'ufficio da una questura (un capo d'accusa a un altro handle); spegnere qualunque sistema per 8 minuti.

### Le missioni di Uplink
Ora ci sono tutte quelle del gioco originale, tranne la trama: rubare e cancellare file, alterare i registri accademici,
giudiziari e anagrafici, **trovare i dettagli finanziari**, **seguire un bonifico**, fare un bonifico, rintracciare un
hacker, **far arrestare qualcuno**, incastrare qualcuno, distruggere un archivio, **spegnere un sistema**, il test iniziale.
In più i lavori sui PC di casa (il cliente dà solo il nome) e, per i blu, il riavvio dei sistemi spenti.
In tutto 23 tipi di contratto; i rossi ne vedono 13 in bacheca con quote fra il 5 e il 20%.

### Mercato a due canali
Stesso catalogo per tutti. Gli strumenti di mestiere dell'altra cellula (Kit Backdoor per i blu; Forensics, Honeypot e
Patch Kit per i rossi) si comprano fuori canale a 1,75 volte il prezzo; strumenti comuni e hardware costano uguale.
Resta solo dei blu la Console SOC, che è la loro sala operativa.

Tecnica: l'elenco dei nodi è la parte pesante dello stato e parte intero dopo ogni azione del giocatore, poi al massimo
ogni 3 secondi. Verificato da `scripts/smoke-world.ts` (25 controlli); `scripts/test-all.sh` lancia tutti i test su mondi puliti.

## Mondo aperto ribilanciato (misurato)

Tre correzioni, tutte in `shared/rules.ts`, verificate con `scripts/playtest.ts <porta> 1800 gen` (nodi generati) e `scripts/economy.ts` (sezione «gioco libero»).

**Guardia, non livelli.** Notte, blackout e allerta non tolgono né aggiungono più un livello di monitor: moltiplicano il tempo del trace (`WATCH_NIGHT` ×1.3, `WATCH_BLACKOUT` ×1.5, `WATCH_ALERT` ×0.75). Il fattore si vede sulla mappa e nella stima prima di collegarsi.

**Trace sui nodi generati.** Il bot gioca un'operazione completa su nodi di ogni tipo. Trace consumato a fine pulizia, rimbalzo ingenuo / curato:

| Equipaggiamento | Bersagli | Ingenuo | Curato |
|---|---|---|---|
| Esordiente | negozi, biblioteca, tv locale | 23–67% | 13–38% |
| Primi acquisti | camera di commercio, clinica | 37–68% | 22–38% |
| Metà carriera | acquedotto, telefonica, biotech | 51–74% | 31–46% |
| Avanzato | carcere, studio legale, cambiavalute | 42–48% | 28–32% |
| Fine gioco | banche | 60–77% | 43–54% |

In linea con i nodi storici: nessun ritocco ai tempi di trace.

**Soldi del gioco libero.** Devono valere la pena senza battere i contratti.

- Bonifici: tetto dell'antifrode `heistCap(grado)` = 1000 + 1000 × grado (3000–5000 CR sulle banche che esistono) (oltre al 25% del saldo); dopo un colpo il conto di chi incassa resta segnalato 10 minuti.
- Ricettazione: lo stesso file rivenduto entro 2 ore vale il 10%.
- Casse dei negozi: 100–400 CR, una ogni 30 minuti per negozio.

Resa modellata per ora (rossi): ricettazione 6–30 mila CR contro 29–67 mila dei contratti; colpi in banca 14–24 mila in più a rischio storno; casse al più ~13 mila conoscendo tutti i 44 negozi. Ai gradi 3–4 i file valgono poco rispetto ai contratti: lì il gioco libero rende con colpi e bottino, non con la ricettazione.

## Regia: il cinema da hacker (`client/src/cinema.tsx`)

Solo scena: non decide nulla, legge lo stato che arriva dal server e non blocca mai i comandi (`pointer-events: none`). Si spegne con l'interruttore «cine» accanto all'audio; parte spenta se il sistema chiede meno movimento.

- **Password**: caselle che girano a vuoto e si bloccano una alla volta sul carattere giusto (`op.cracked`), con lampo, nota che sale e contatore dei tentativi.
- **Strumenti al lavoro**: uno schermo per ogni task in corso. Firewall = muro di porte che cade; proxy = raffica di SYN falsificati; monitor = oscilloscopio che si appiattisce mentre la telecamera va in loop; decrypter = esadecimale che diventa testo; copia/upload = hexdump; cancellazione = shred a passate; log deleter = righe annerite; dizionario = parole depennate.
- **Schedario**: a ogni ricerca o scheda aperta le foto tessera scorrono a raffica («confronto schede»), poi la foto si sviluppa con il timbro MATCH e i campi si decifrano.
- **Inquadrature a tutto schermo**: avvio del deck, chiamata hop per hop, ACCESS GRANTED / DENIED, TRACE COMPLETO, ARRESTATO con lampeggianti, NO CARRIER, bonifico con la cifra che corre, timbri per i comandi di sistema (SYSTEM HALTED, BLACKOUT, MANDATO EMESSO…), nuovo rango.
- **Trace che stringe**: cornice rossa che pulsa oltre il 50%, più veloce oltre il 75%, e sopra il 90% la scritta «STACCA».
- **Dettagli**: crediti che scorrono fino al nuovo valore, uscita dei comandi battuta a macchina, War Dialer con il registro delle chiamate (ATDT … NO CARRIER / CARRIER).

## Rete, compagnia e mondo allargato (0.3.0)

**Operazioni a obiettivi** (`server/scenarios.ts`). 25 copioni rossi e 7 blu, ognuno un cliché: «Yippee-ki-yay» (blackout + furto), «Too many secrets», «Free Kevin», «Sessanta secondi» (a tempo), «1507 sistemi»… Il motore annota le *gesta* del giocatore (`Game.deed`: admin, t:copy, sys:blackout, ghostexit, alter…) e il contratto le conta da quando è stato accettato; un obiettivo può chiedere un nodo preciso, un tipo, o n volte «diverse» per nodo, tipo o regione. Tipi nuovi: Operazione, Raffica, Colpo di scena, Ispezione. Circa il 30% della bacheca. Aggiungere un copione = una voce in quel file.

**Oggetti.** 14 exploit nuovi; **gadget** (`GADGETS`): non si consumano, hanno un tempo di ricarica; chip con due effetti nuovi (esperienza, ricettatore); 8 leggendari nuovi in altrettanti nodi segreti; fino a 6 slot per i chip. Effetti a tempo in `agent.buffs`.

**Worm e botnet.** Strumento rosso: un worm per sistema, 4/8/12 vivi secondo la versione, 60 minuti di vita, resa `wormYield(grado, versione)` ogni 45 s (al massimo ~5.000 CR/ora con tutto al massimo). Il Patch Kit dei blu, in modalità rinforzo, li schiaccia (+180 CR l'uno).

**Mondo.** Un secondo giro del generatore con un seme suo (`EXTRA` in `server/worldgen.ts`) aggiunge ~200 nodi senza toccare quelli di prima: BBS, sale LAN, zaibatsu, arcologie, centrali nucleari, radio pirata, silos, più una settantina di insegne-tributo. 13 nodi segreti nuovi in `server/content.ts` (17 in tutto). In totale 527 nodi.

**Crescita.** 20 ranghi (fino a 640.000 XP), livello 1-99 (`levelOf`), sette **specializzazioni** (`shared/progress.ts`) che salgono con i contatori personali e danno fino al 10% nel loro campo.

**Fra giocatori** (`server/social.ts`). Crew (stessa cellula, max 12, cassa, classifica, canale riservato), duelli (stessa posta, bersaglio a sorte alla portata del più debole, 10 minuti, 5% al banco), scambio di oggetti con prezzo o in regalo, crediti (5% di commissione, da 200 XP). Pagamenti e prezzi degli scambi arrivano insieme a 20.000 CR al giorno.

**ReticoloNet** (`server/irc.ts`, testi in `server/irc-text.ts`). Canali pubblici, di cellula (`#rossi`, `#blu`), di crew, e due segreti; query; operatori; MOTD; CTCP; netsplit; bot (X, Oracolo con `!voce`, Lumen che rilancia il feed, XDCC-Kestrel con un pacchetto al giorno, e gli handle NPC che chiacchierano solo se c'è qualcuno). I comandi di gioco (`/paga`, `/dcc`, `/sfida`, `/crew`) chiamano gli stessi gesti di `social.ts`: la chat non ha poteri suoi. L'amministratore è IRC operator (`/wallops`, `/kill`, `/silence`) e può mettere la rete in sola lettura dalle regolazioni. Gli arretrati si salvano col mondo.

**Dev-log** (`shared/devlog.ts`): le novità in cima alla pagina d'ingresso e nella scheda Feed. Ogni modifica visibile ai giocatori aggiunge una voce.

## Minigiochi: la griglia del firewall (0.5.0)

Regola di casa: un minigioco **affianca** la barra, non la sostituisce. Chi non vuole giocarlo non perde niente; chi lo gioca bene guadagna tempo, pulizia o un livello di strumento. Il segreto resta sul server (`op.grid.hidden`): al client arrivano solo le caselle già sondate.

**Griglia** (`shared/grid.ts`, azione `grid {act: open|probe, cell}`). Lato 5/6/7, falle 2/3/4, sonde 7/9/11 per firewall L1/L2/L3. Una sonda a vuoto mostra la distanza di Manhattan dalla falla nascosta più vicina (si aggiorna quando ne trovi una). Tutte trovate → `bypass.firewall`, la barra in corso si chiude. Con ≥ 2 sonde avanzate niente riga `WARN firewall fault` nel log. **A mano**: se il Firewall Bypass è un livello sotto il firewall, la griglia si apre lo stesso con una sonda in meno; sonde finite → regole ricaricate (una sola griglia per connessione) e trace +12% del percorso.

Taratura (20.000 partite simulate di un giocatore che sonda solo caselle compatibili con gli indizi): vince nel 99,6% dei casi con lo strumento giusto e nel 97% a mano; breccia pulita 82-88% e 45-66%. Chi clicca a caso vince fra l'1% e il 12%. Un umano sta in mezzo: i numeri vanno riguardati con le partite vere (contatori `mg:grid`, `mg:gridclean`, `mg:gridmanual`, `mg:gridlost` nella panoramica dell'admin).

## Dentro i sistemi (0.37.0)

**Perché.** Con la gente il mondo fuori era vivo, ma una volta collegati ogni nodo era uguale: stesse finestre, stessi file, cambiava solo il nome. Un casinò e un ospedale si giocavano allo stesso modo.

**Le stanze dei mestieri** (`server/place-text.ts`). 30 mestieri, scelti da tipo e nome del nodo (`deptOf`). Ognuno ha 5 righe normali, 2 strane ma innocue, 3 che non tornano (ognuna con la sua spiegazione), 3 fatti, 3 file suoi e da 2 a 3 leve. Aggiungere un mestiere = una voce in quel file, un disegno in `client/src/rooms-a.ts` o `rooms-b.ts` e il suo identificativo in `shared/places.ts`.

**Il quadro.** Si calcola da nodo e giorno, uguale per tutti: 6 righe, di cui una storta e di solito una strana, che serve da falsa pista. Le persone sono abitanti veri. Il server non dice mai quale sia la riga giusta prima del tentativo; ce n'è uno al giorno per nodo e per giocatore. Premio 260 + 190 × grado, oppure 24 punti di fiducia con la persona della riga.

**Le leve.** 76 in tutto, alcune solo rosse, alcune solo blu. Quelle rosse di solito costano e spostano qualcosa (attenzione di un nodo o di una città, tempo atmosferico, reputazione, prezzo in borsa, turni); quelle blu di solito pagano e mettono in sicurezza. Passano dalle funzioni che c'erano già (`orgs`, `stocks`, `crowd`, `zones`), così gli effetti si vedono dappertutto. Tempi di ricarica per nodo e per giocatore.

**I documenti** (`server/doc-text.ts`). Otto generi, 96 righe, 16 note a margine; il testo è una funzione di nodo, file e settimana. Uno su tre circa contiene qualcosa da usare: un indirizzo, un contatto, un codice da operatore per un giorno, un buono, la soffiata di un colpo, l'avviso di una giornata di domani. Le esche dei blu si riconoscono da una nota: date tutte giuste, neanche un refuso.

**Le giornate.** 26 situazioni: metà dipende dallo stato vero (sciopero, compleanno di un dipendente, assunzione, tagli, paura, crisi, morale, pioggia, neve, afa, lunedì, venerdì), metà dal caso. Più i fatti, che durano mezz'ora e nascono soprattutto dove c'è gente. Tutto si riduce a un moltiplicatore sull'attenzione del nodo (`game.orgWatch`), qualche volta a una difesa giù o a un livello d'accesso regalato.

**Misura** (`scripts/world-sim.ts`, sette giorni). 74 fatti al giorno su circa 600 nodi, il 29% dei sistemi ha una giornata particolare. Fare 29 stanze in un giorno, tutte da admin, rende circa 290 CR a stanza per il quadro, 50 per i documenti e, ai blu, 330 per le leve; ai rossi le leve costano. Il costo per il server è del 5% circa in più sul passare del tempo.

**Lingua.** Circa 1.200 frasi nuove, tutte senza genere. Il traduttore ora sceglie il modello più preciso che traduce davvero qualcosa, e non il primo che va bene: «Clinica Nera di Chiba: tutto un reparto in elenco» prendeva «Clinica {0}» e usciva storto.

## Salvataggi e conti (0.62.1)

- **Una transazione per tutto il mondo.** `saveWorld` (`server/world.ts`) raccoglie le scritture di tutti i moduli e di `Game.flush`, e `Store.transaction` le manda su disco insieme. Le transazioni si annidano: un modulo che si rompe butta solo le proprie. Se protesta il disco, le scritture restano in memoria (`pending`) e ci riprova il salvataggio dopo.
- **Un modulo nuovo** segna `dirty = false` dopo `store.put`, mai prima.
- **Denaro in transito** (`Game.adoptPending`, ogni 30 s): un movimento senza operazione viva e senza indagine ne apre una, come se chi l'ha mosso avesse staccato in quel momento.
- **Sfide**: quelle aperte stanno in `meta.duels`; all'avvio le poste tornano indietro.
- **`earned`**: i moduli segnano quello che pagano, `Game.act` aggiunge solo quello che manca. In Borsa conta il guadagno, non il capitale che torna.
- **Borsa**: margine su tutti gli scoperti (50%), avviso sotto il 35%, chiusura d'ufficio sotto il 20%.
- **Lega della latta**: `past` tiene i punti delle ultime 30 settimane di ciascuno, così una settimana chiusa non cambia più.
- Prova: `scripts/smoke-integrity.ts` (errori del disco, riavvii, storni, settimane, archivi pieni).
- **Una strada sola** (0.62.3): anche l'iscrizione e i comandi «salva», «copia» e «cancella» del pannello passano da `saveWorld`. `Game.flush` da solo scriverebbe i crediti spesi senza quello che hanno comprato. Se un modulo non si salva, il pannello lo dice e la copia non si fa.

## Quanti giocatori insieme (0.62.2)

`scripts/load.ts` misura il server con giocatori finti (`node scripts/load.ts 25,50,100 40`; `PROF=cartella` salva anche il profilo della CPU): sei su dieci collegati a un sistema, 250 nodi conosciuti a testa, un'azione ogni pochi secondi. Il costo sta quasi tutto in `stateFor`, che riparte a ogni azione e quattro volte al secondo per chi è collegato. Per questo:

- la pianta di serie della tana (`server/rooms.ts`) si calcola una volta per giocatore e per livello di Difese;
- chi presidia i nodi si raccoglie una volta per aggiornamento (`wardensByNode`), non nodo per nodo.

Prossimi passi, se i giocatori aumentano: la parte fissa di `nodeView`, e non rimandare la mappa dopo le azioni che leggono soltanto.

## Quando qualcosa si rompe, e quando qualcuno esagera (0.62.3)

**Un guasto resta dov'è.** Il battito passa da `Game.safely` e `Game.eachSafely`: ogni operazione, agente, nodo, indagine, contratto, annuncio, colpo in squadra, imprevisto e viaggio ha la sua rete, e così ogni pezzo del battito lento. Il guasto va nel registro dei difetti (`server/faults.ts`), gli altri vanno avanti.

- Un'operazione o una squadra che si rompe **si chiude al primo guasto**: lasciata aperta rifarebbe a ogni battito quello che viene prima del guasto, una multa o un pagamento compresi. Chi c'era dentro riceve un avviso.
- Nelle prove `onFault` rilancia l'errore, così un difetto non si nasconde.
- Un modulo nuovo che aggiunge lavoro al battito usa `game.onPulse`, oppure `game.safely` se avvolge `game.tick`.

**Quanto può chiedere una persona sola** (`server/limits.ts`). Code e file valgono sempre; gli altri limiti sono spenti con `AETHER_DEV=1`, e `AETHER_LIMITS=1` li riaccende per provarli:

| Che cosa | Limite | Oltre |
|---|---|---|
| Coda verso un client | 256 KB | lo stato nuovo aspetta, e poi arrivano le differenze |
| Coda verso un client | 4 MB | la connessione si chiude: dall'altra parte non legge nessuno |
| Stati dopo le azioni | 12 di fila, poi 5 al secondo | si raggruppano al battito dopo (un quarto di secondo) |
| Messaggi in arrivo | una fila per indirizzo, uno a testa per giro | chi ne manda tanti aspetta le proprie code, non gli altri |
| Finestre con lo stesso handle | 8 | la nona non entra, e sa perché |
| Connessioni da un indirizzo | 24 | chiusura 1013, il client riprova dopo 5 s |
| Processore usato da un handle | 1 s di scorta, 200 ms al secondo | l'azione si rifiuta con un avviso |
| Processore usato da un indirizzo | 1,5 s di scorta, 400 ms al secondo | come sopra; gli accessi nuovi aspettano |

Si conta il tempo di processore e non quello di orologio, così un computer occupato in altro non penalizza nessuno, e una sola azione non pesa più di 200 ms. L'amministrazione non ha limiti. Aprire diciotto schede di fila costa circa 0,2 s.

| 21 connessioni ostili da un indirizzo, PC carico | 0.62.2 | 0.62.3 |
|---|---|---|
| Attesa di un altro giocatore, assalto con azioni leggere | 32,6 s (una sola risposta in tutta la prova) | 1 ms di solito, 22 ms al massimo |
| Lo stesso, con azioni pesanti | 14,4 s (una sola risposta) | 1 ms di solito, 0,43 s al massimo |
| Memoria con 21 connessioni che non leggono | 485 MB dopo 30 s, e saliva | 290 MB al massimo in 75 s |

Prove: `scripts/smoke-integrity.ts` (guasti, salvataggi, conti) e `scripts/smoke-limits.ts` (un server come quello pubblico: raffiche, chi non legge, troppe finestre, la corrente che va via dopo un'iscrizione).

## Pagine a pezzi e tastiera (0.62.7)

**Ogni pagina è un file a sé.** `later()` (`client/src/later.ts`) scarica un componente alla prima apertura; `Deck.tsx` tiene l'elenco in `PAGES`. Compressi, l'ingresso pesa 173 KB e la pagina Oggi, con tutto quello che le serve, 496: prima erano 1.415 per chiunque. In inglese si aggiunge il catalogo, 1,1 MB ancora in un pezzo solo. Passando sopra una scheda, o arrivandoci con Tab, il suo pezzo si chiede in anticipo; console, mappa, bacheca e posta si chiedono da sé dopo due secondi e mezzo.

**Una pagina non importa un'altra pagina.** Basta un `import` per rimettere insieme due pezzi. Per mandare qualcuno altrove si usa `client/src/doors.ts` (`openAt(ctx, "sky", "carta")`; la pagina legge `askedOf` quando si apre), e i pezzi piccoli in comune stanno in `client/src/views/Bits.tsx`, che non carica disegni. `smoke-limits` pesa l'ingresso e fallisce sopra i 230 KB.

**Un pezzo che manca.** Con una versione nuova i file vecchi spariscono: chi ha il gioco aperto da prima riceve un 404. `Safe` lo riconosce (`Missing`), ricarica una volta al minuto al massimo e torna sulla stessa scheda; se non basta lo dice, senza segnarlo fra i difetti.

**I conti lunghi all'avvio.** Un modulo che ha un conto uguale per tutti e lento mette i suoi passi in `game.warm`; il server li fa a bocconi da pochi millesimi appena è in ascolto. Oggi ci sono le foto di ieri e di oggi, e cielo, traffico e orbite delle città di chi ha giocato negli ultimi tre giorni (`game.recent()`). Primo battito più prima apertura di Oggi: da circa 1,5 secondi a circa 0,6.

**Tastiera.** Il segno del fuoco è una regola sola in `styles.css`, con peso zero: chi ne ha uno suo lo tiene. Sta sempre dentro il bordo (`outline-offset` negativo), perché fuori lo taglierebbero gli angoli dei pulsanti e i riquadri che scorrono; sui pulsanti pieni è scuro. Si controlla sull'immagine: lo stile calcolato dice che c'è anche quando non si vede. Una finestra sopra la pagina prende `ref={dialogRef}` (`hooks.ts`): riceve il fuoco, Tab non ne esce, e alla chiusura si torna sul pulsante di prima.

**Meno movimento.** Con `prefers-reduced-motion` ogni animazione CSS arriva subito alla fine. Nel codice si usano `calm()` per le scene e `glide()` per gli scorrimenti. I minigiochi si muovono lo stesso: il movimento è il gioco.

**Le sfide della settimana** (`bench.ts`, `agency.ts`). Rimesse a posto, restano in `week.kept` com'erano.

Prove: `smoke-integrity`, `smoke-limits`.

## Pagine leggere e conti per rete (0.62.6)

**Un orologio per l'intestazione, un altro per le pagine.** `Deck` si ridisegna da 2 a 20 volte al secondo (ora, trace, programmi in corso). Le pagine no: stanno in `Page`, che è `memo`, e ricevono un contesto nuovo solo quando cambiano lo stato, la scheda, la rotta o la selezione, oppure è passato il loro intervallo (mezzo secondo; un minuto per Carriera, un decimo per Crew, dove si giocano i colpi in squadra). Seguono ogni fotogramma solo Connessione e Mappa (`LIVE`). Una pagina che deve muoversi più in fretta usa un orologio suo (`useFrame`), non quello del deck. Carriera ha 1216 schede: ognuna si ridisegna solo se cambia il suo valore, e il browser salta quelle fuori dallo schermo (`content-visibility`). Da ferma: da 1000 a meno di 10 millesimi di secondo di lavoro al secondo.

**Mai un componente dentro un altro.** Definito durante il disegno è un tipo nuovo ogni volta: React toglie e rimette il pulsante, e se succede fra la pressione e il rilascio il clic si perde. Nelle BBS erano 14 su 60. Si mette fuori, o si usa una funzione che restituisce gli elementi.

**Voci del browser.** `aether.tabs.<id>` sono le schede scelte (`tabs.ts`), `aether.seen.<id>` quelle già viste (`Guide.tsx`): prima erano la stessa voce e si cancellavano a vicenda. La memoria del service worker porta il numero della versione (`sw.js?v=`), così quella vecchia si svuota. Un file che non c'è risponde 404, non la pagina del gioco.

**Indirizzi.** Accessi, iscrizioni, connessioni e lavoro si contano per rete (`netOf` in `server/limits.ts`): un indirizzo IPv4, o la /64 di uno IPv6. Anche un blocco dell'amministrazione vale per tutta la /64. Nell'elenco delle sessioni si vede sempre l'indirizzo intero.

**Nomi che arrivano da fuori.** Per sapere se una chiave sta in una tabella si usa `Object.hasOwn`, mai `in`: `"constructor" in TABELLA` è sempre vero.

**Crew senza guida.** `crewClaim` (il tasto «Prendi la guida», o `/crew guida`): vale se chi guida è sospeso senza scadenza o non si collega da `CREW_IDLE_DAYS` giorni. Chi mancava resta membro e lo legge nella posta.

**Prove.** `npm run typecheck` controlla anche `scripts/` (`tsconfig.scripts.json`). A ogni push GitHub ripete tipi, build e prove. Nessuna prova deve dipendere dal giorno in cui gira: con l'ora ferma (`clockForce`) anche il cielo resta senza temporali né burrasche, `smoke-crowd` chiede al server una sera affollata, e le simulazioni a caso hanno sorte e data fisse.

## Account e sessioni (0.62.5)

**Sessioni.** Ogni accesso ha un codice suo, casuale (192 bit), che scade 30 giorni dopo l'ultimo uso. Nel database c'è solo la sua impronta SHA-256, con il prefisso `h1:`: chi legge il file del mondo o una sua copia non ci entra. All'avvio `Store` trasforma le righe in chiaro delle versioni di prima e riscrive il file, così non ne resta traccia nelle pagine libere; chi era dentro resta dentro. Le copie del mondo fatte prima della 0.62.5 contengono ancora i codici in chiaro.

**Uscire.** Il client manda `bye` con il suo codice e il server lo cancella: le altre schede dello stesso browser tornano all'ingresso. Senza linea il codice resta da parte (`aether.bye`) e parte alla riconnessione.

**Chiave e dispositivi.** Azione `access`, trattata in `server/main.ts` e non in `Game.act` perché la verifica è lenta e non deve fermare il mondo: `view` conta gli accessi, `others` chiude tutti gli altri, `key` cambia la chiave. Per cambiarla serve quella di adesso, con lo stesso tetto di tentativi dell'ingresso (`loginFails` in 15 minuti) ma contato per handle. Cambiata la chiave, tutte le sessioni di prima si chiudono e chi l'ha cambiata ne riceve una nuova. Un accesso già in corso con la chiave vecchia non passa: `verify` ricontrolla alla fine.

**Chi viene eliminato.** `Game.onRemove` avvisa i sistemi prima che l'agente sparisca. Oggi lo usa `social.ts`: esce dalla crew (la guida va a chi è dentro da più tempo; se non resta nessuno la crew si scioglie), le sfide si annullano con la posta restituita, offerte e inviti si tolgono. All'avvio si rimettono a posto le crew rimaste con chi non c'è più. Una connessione chiusa dal server lascia il posto subito, senza aspettare la rete.

Prova: `scripts/smoke-account.ts`.

## Premi che si prendono una volta (0.62.4)

**La regola.** Se quello che si paga si può buttare, richiudere, ricopiare o rifare, il ricordo del premio non può stare nella cosa: sta nell'agente. `game.once(agent, chiave, durata)` è vero la prima volta e falso finché se ne ricorda (al massimo 400 premi per handle, i più lunghi); `game.given` guarda senza segnare. Chi scrive un modulo nuovo parte da qui.

| Che cosa | Come si ricorda |
|---|---|
| Segreti nei file (`leaks.ts`) | nodo e file, per 7 giorni: il contenuto si decide alla prima copia |
| Nastri delle tempeste (`sky.ts`) | il nastro, per 3 ore: si rivede per allenarsi, senza paga |
| Immagini a scansione lenta (`slow.ts`) | `gone`: due giorni di letture, attese e domande; tornano com'erano |
| Fascicoli del traffico (`traffic.ts`) | `shut`: due giorni; timbrato non si riapre, a metà si riprende da dov'era |
| Stime del Registro (`ledger.ts`) | il giorno va solo avanti, anche se l'orologio torna indietro |
| Riscatti (`malware.ts`) | il nodo, per 3 giorni: ha le copie di tutto. Lo sa anche chi vuole infettarlo, che riceve un avviso prima |

**Contratti che chiedono il lavoro.** «Riavvio» si consegna se l'ultimo riavvio è di chi ha il contratto (`bootBy`), e scade se il sistema torna su da solo. «Sigillo» chiede una bonifica fatta dopo aver accettato (`purgeBy`): basta averla fatta, anche se non c'era niente da togliere.

**Crediti fra giocatori.** Pagamenti e scambi hanno un tetto solo, `GIFT_DAILY` (20.000 CR al giorno). Restano fuori, per scelta: cassa della crew, mercato nero, duelli e taglie, che hanno già commissioni, depositi o limiti loro. Un bonifico sotto `HEIST_NOTICED` (500 CR) mandato da un altro non segnala il conto di chi lo riceve.

**ReticoloNet.** Il canale di una crew appartiene alla crew: se qualcuno aveva aperto prima un canale con quel nome, si chiude e se ne apre uno nuovo. Le sigle uguali a un canale di tutti sono riservate; le crew nate prima del divieto usano `#sigla-crew`. Un canale aperto da un giocatore vive finché non ne escono tutti, non si salva, e resta di chi l'ha aperto anche quando ricarica la pagina. Limiti: chi è già in 12 canali non ne apre di nuovi, se ne seguono al massimo 24, 400 canali in tutto, 100 nick ignorati, 500 caratteri a messaggio.

**Nomi.** In inglese un nome non si traduce, nemmeno se è una parola italiana. Da solo si scrive con `<Handle>` o con `{...RAW}` (dalla 0.62.5 anche nome e motto delle crew); dentro le frasi del server lo riconosce `knowNames`, che si riempie con la classifica e la chat e vale solo per le parti variabili: un giocatore che si chiama «Banca» non tocca il resto dell'interfaccia.

Prova: `scripts/smoke-once.ts`, un controllo per ogni punto, con un orologio suo.

## Penombra (0.62.0)

Il mondo ha un'atmosfera più profonda. Chi la vuole più leggera la sceglie in «Feed», alla voce «Atmosfera»: «piena» o «lieve». Regole: niente sangue, niente spaventi improvvisi, niente notifiche, niente che esca dal gioco o usi dati veri di chi gioca, e niente che tocchi crediti già guadagnati, album o quaderni. Il resto non si racconta qui.

## La sala d'ascolto (0.61.0)

**Perché.** Le altre schede radio chiedono «che cos'è?». Questa chiede «quanto ne sei sicuro?», e poi controlla.

- **Le reti sono una funzione.** `server/sala-gen.ts` le ricava dal seme e dagli abitanti: chi parla ha un mestiere, e il mestiere è un indizio. Si salvano solo le pratiche aperte e quello che ognuno ha raccolto.
- **La verità resta sul server.** Al browser arrivano segni, fili e direzioni già presi; mai chi sono, né le risposte (`smoke-sala`).
- **Il conto dei rapporti è onesto.** Il punteggio premia chi scrive la probabilità che pensa davvero: gonfiarla o nasconderla rende meno. «Non lo so» vale poco ma sempre.
- **L'attenzione è una sola.** Rotoli, mani e disco la consumano, il tempo e il caffè la ridanno: si sceglie che cosa guardare.
- **Chi è ascoltato impara.** Il sospetto sale con quello che si fa; cambiano nomi, tacciono o recitano, e ogni contromossa lascia un segno nuovo. I nomi nuovi non ripetono mai i vecchi.
- **Tono.** Quasi sempre una ragione buffa o innocente. Un rapporto sbagliato costa vergogna, denaro o fiducia, mai sangue.
- **Niente di vero.** Nessun collegamento a radio reali, nessuna frequenza o procedura utilizzabile; dei messaggi di chi gioca non si legge nulla. I casi veri hanno le fonti e dicono «si ritiene».

**I disegni.** Stanza 480×260 con ora, tempo e chi è di turno, 22 pezzi, rotoli, mani, sughero, carte e copertine, tutto dal codice, al massimo 256 colori per quadro (`smoke-sala-art`, che prova anche ogni abitante alla scrivania).

**Gli hash.** `hash()` arriva a 32 bit: per prenderne un pezzo si usa `>>>`, mai `>>`, che può dare un indice negativo.

## Il traffico nel cielo (0.60.0)

**Perché.** Tutti dicono il proprio nome, e il gioco è scoprire chi mente. Quasi nessuno: per questo quando capita conta.

- **Il cielo è una funzione.** `server/traffic-gen.ts` dà gli aerei di una città a un certo minuto partendo dal seme: niente da salvare, uguale per tutti, e la stessa macchina si ritrova dopo mesi. Si salva solo quello che ognuno ha visto.
- **Un solo conto dell'aggancio.** Mano, scelta dei messaggi, distanza e attrezzi danno i pezzi presi, uguali per server e schermo; decide il server. Il browser riceve soltanto i pezzi già noti.
- **La verità resta sul server.** Fascicoli e segnalazioni arrivano con le domande e senza la risposta (`smoke-traffic`, `smoke-traffic-art`).
- **Il dubbio è la regola.** Quasi sempre è un guasto, un pianeta, un pallone. Accusare a vuoto costa fiducia, e «non lo so» è un verdetto valido.
- **Nessuna tragedia.** Chi chiede aiuto arriva sempre a terra. Le schede dei casi veri evitano i disastri con vittime e le guerre in corso, e dicono «si ritiene».
- **Niente dati veri.** Compagnie, modelli, codici e rotte sono inventati; nessuna richiesta verso l'esterno.
- **Il mistero resta.** Non raccontare in README, diario o schermate quello che non torna: vale per tutto il gioco.

**I disegni.** Soffitta 480×260, 64 aerei in due viste, 12 luci, 30 copertine, dieci attrezzi, tutto dal codice, al massimo 256 colori per quadro (`smoke-traffic-art`).

## Le immagini a scansione lenta (0.59.0)

**Perché.** I numeri sono voci che non parlano a te. Qui qualcuno, lontano, sceglie una cosa da farti vedere, e per la prima volta alla radio si risponde con un'immagine propria.

- **Un'immagine è una descrizione, non un file.** Soggetto, cornice, difetto, passaggi di mano: `shared/slow.ts` la definisce, il browser la disegna con i disegni che il gioco ha già (`client/src/slow-pic.ts`, `slow-themes-*.ts`). Il canto si ricava dalle sue righe.
- **Un solo conto della ricezione.** Mano, evanescenze, filtro e attrezzi danno le righe buone, uguali per server e schermo; il punteggio lo decide il server.
- **Che cosa sa il browser.** Per disegnare la scena deve riceverne la descrizione: chi ispeziona la rete può leggerla. I verdetti li dà soltanto il server, e nei testi non compaiono né le risposte giuste né le città non ancora trovate.
- **Niente testo libero in onda.** Le scritte dei cartelli vengono da un elenco; di chi trasmette parte solo il nominativo.
- **Sempre risolvibile.** Una stazione che manda soltanto disegni o stelle mostra ogni tanto la sua città: senza, non si troverebbe mai.
- **Le parole dentro i disegni si traducono** (`client/src/slow-words.ts`): la stessa immagine è in italiano per chi gioca in italiano e in inglese per chi gioca in inglese.
- **Il mistero resta.** Non raccontare le stazioni strane in README, diario o schermate.

**I disegni.** Studio 480×260, 48 soggetti, 24 figure e 12 sfondi per i cartelli, 20 cornici, otto attrezzi, tutto dal codice, al massimo 140 colori per quadro (`smoke-slow-art`).

## Le stazioni di numeri (0.58.0)

**Perché.** La radio di AETHER diceva sempre qualcosa a chi ascoltava. Mancava una voce che parlasse a qualcun altro.

- **Prima lo studio, poi il gioco.** Le regole vengono dai casi veri: calendari, cerimonie, repliche, messaggi vuoti, errori di chi trasmette. I casi stanno in uno schedario separato dalla finzione, con la fonte; dove è un'ipotesi si scrive «si ritiene». Niente conflitti in corso.
- **Una rete è un seme.** `server/numbers-gen.ts` ne ricava voce, lingua, sigla, regola dei giorni, salti di frequenza, città, codice e padrone; gli orari si calcolano, non si salvano.
- **Un motore comune per le onde corte.** `shared/hf.ts` decide che cosa arriva, da dove, a che ora: lo stesso conto per il server e per la fascia consigliata a schermo.
- **Il server tiene le soluzioni.** Al browser arrivano le cifre copiate, i rilevamenti con il loro errore e le quattro risposte possibili; mai la città, la regola o il testo in chiaro prima del tempo.
- **I codici non si rompono, si rompono le persone.** Sette strade, tutte da un'abitudine o da una svista: ognuna è un gesto diverso al tavolo.
- **Il mistero resta.** Non raccontare soluzioni in README, diario o schermate.
- **Anche da soli.** Il Circolo è fatto di abitanti del mondo, che ascoltano, segnano il calendario e danno nomi.
- **Senza audio e senza colori.** Voci e sigle sono sintetizzate nel browser, ma tutto si può giocare guardando; i segni del calendario hanno forme diverse.

**I disegni.** Stanza 480×260 con luce e tempo della città, cascata, mano, carta con le fasce, una cartolina per rete composta dai suoi tratti, 24 buste, nove attrezzi: tutto dal codice, entro 256 colori (`smoke-numbers-art`).

## Il robot (0.57.0)

**Perché.** Il mondo era pieno di gente, e la casa era vuota. Serviva qualcuno che aspettasse, chiedesse, e facesse a modo suo.

- **Un pezzo, una figura.** Quello che si monta si vede: ogni pezzo ha un disegno suo, con vernice, grado e usura, e il ritratto si compone da lì. Lo stesso disegno sta in casa, sul ring, nella classifica e addosso ai robot degli altri.
- **I difetti sono carattere.** Dodici, tutti con un pregio attaccato. Si riconoscono solo quando si vedono all'opera, e toglierli costa anche quello che davano di buono.
- **Comandare in differita.** Nei posti non si guida: si mette in fila e si guarda. La memoria dice quanti comandi, i difetti ci mettono del loro. Il guaio nasce dalla distanza fra l'intenzione e quello che esce.
- **Il server tiene la mappa.** Al browser arrivano solo le caselle viste e i nemici in vista; la mano dell'avversario si mostra quanto il fiuto permette. La pianta del giorno non si può sbirciare.
- **Il ring è un discorso.** Otto stili leggibili, uno schema per ciascuno e poco caso: chi guarda le riprese passate vince di più.
- **Fuori casa lavora per il resto del gioco.** Guardia per il gateway, dritte per «Sul posto», conoscenze per la gente, compagnia per il furgone, pezzi dal banco e dai ritrovi.
- **C'era qualcuno, prima.** I pezzi hanno una storia, che torna un ricordo alla volta. Non raccontarla in README, diario o schermate.
- **Anche da soli.** Avversari e destinatari sono abitanti del mondo; gli altri giocatori portano in classifica i loro.

**I disegni.** 56 pezzi, casa 480×250, dieci piante e dieci cartoline, palestra 480×236 con il pubblico, quaranta cimeli, dodici fotografie, sei mosse: tutto dal codice, entro 256 colori (`smoke-robot-art`).

## Il cielo sopra (0.56.0)

**Perché.** Il tempo aveva dato un cielo alle città. Mancava qualcosa che ci passasse, a un'ora precisa, che ci si sia o no.

- **Orbite vere, conto unico.** `shared/orbit.ts` calcola posizione, passaggi e traccia nel cielo da quota e inclinazione: niente orari scritti a mano, niente stato. Server e browser ottengono gli stessi passaggi, e il server rifà il conto di ogni ricezione dai campioni di mira e sintonia.
- **La qualità è una fotografia.** Quarantotto righe, una per istante: dove la mano ha perso il satellite, lì c'è la neve. Un punteggio che si guarda invece di leggerlo.
- **L'automatico non batte la mano.** Una prenotazione con un dipolo raccoglie qualcosa, con il rotore parecchio; chi segue bene fa sempre meglio. Chi non può esserci non resta fuori.
- **Un guasto, un comando, un passaggio.** Gli spenti si riparano leggendo numeri e un manuale incompleto. Chi arriva dopo che qualcun altro li ha svegliati può ancora fare la sua parte.
- **Il segreto si ricompone.** Otto stazioni, tre foglietti ciascuna, otto pagine di cifrario che si trovano facendo altro. Nessun testo dice che cosa cercare; a metà dei foglietti lo si capisce. Non raccontarlo in README, diario o schermate.
- **Senza audio si gioca lo stesso.** Le cifre si vedono una alla volta mentre si sentono, e si possono riascoltare.
- **Anche da soli.** Le voci, il Belvedere, l'Ufficio e i compratori sono abitanti del mondo; gli altri giocatori aggiungono i nomi ai satelliti.

**I disegni.** Tetto e cupola 480×270, tavolo dei numeri, carta del mondo, dodici posti dall'alto con quello che si conta davvero, ventidue cartoline: tutto dal codice, entro 256 colori (`smoke-orbit-art`).

## Il tempo che fa (0.55.0)

**Perché.** Ogni città aveva già un tempo, ma tirato a sorte e quasi solo da guardare. Adesso ha una causa, si può prevedere, e conta.

- **Un'atmosfera sola.** `shared/air.ts` è una funzione pura dell'elenco dei centri di pressione: da lì escono pressione, fronti, vento, pioggia, gradi e fulmini di qualunque posto, a qualunque ora. Server e browser fanno lo stesso conto, e la carta disegna quello che succede davvero.
- **La previsione è un errore, non un segreto.** Quella dell'Ufficio e la tua partono dalla stessa atmosfera e sbagliano di più andando avanti nel tempo. Gli strumenti in ordine e la pratica riducono l'errore di chi gioca; quello dell'Ufficio resta uguale.
- **La fiducia si paga.** Al cliente si dice anche quanto si è sicuri: chi esagera e sbaglia perde reputazione, chi è troppo prudente guadagna poco.
- **Pesa poco e dappertutto.** `dragOf` rallenta secondo il mezzo, e non ferma mai del tutto: nessuno resta bloccato per colpa di un dado.
- **Le allerte nascono dal tempo.** Non sono in calendario: si aprono quando l'aria di una città passa una soglia, sei al massimo in tutto il mondo, e poi la città riposa dieci ore. Gli abitanti aiutano anche se non gioca nessuno.
- **Anche da soli.** Quando non c'è un temporale vero, la caccia usa quelli dell'archivio.

**I disegni.** Cielo e terrazza 480×270, carta, campi, cinquanta figurine da 96×60: tutto dal codice, entro 256 colori (`smoke-sky-art`).

## Il registro (0.54.0)

**Perché.** Il gioco contava già tutto, ma con totali senza data: si sapeva quanto, mai quando. Il registro prende gli stessi contatori e li mette in fila, poi ne fa qualcosa da usare.

- **Un solo punto di ascolto.** `game.meter` riceve ogni contatore (`bump`), l'inizio e la fine di ogni azione (`open`, `close`) e la vita di ogni connessione (`op`, `end`). Le altre parti del gioco non sanno che il registro esiste.
- **I conti tornano.** Quello che cambia fra `open` e `close` va alla voce di quell'azione; il resto è «Arrivati e partiti da soli». La somma delle voci è sempre uguale alla variazione del saldo, e `smoke-ledger` lo controlla.
- **Niente passato inventato.** I giorni prima del registro restano vuoti e si vede che sono vuoti.
- **Le risposte non escono dal server.** Le domande a occhio arrivano senza il numero giusto, e la taratura dice solo quanto batte, non da che parte girare.
- **Non si guadagna a vuoto.** Le scommesse partono dalla settimana media, con un minimo; una misura riscossa riposa fino a lunedì. Appendere strumenti e rivedere nastri non dà punti attività.
- **Si legge senza colori e senza mouse.** Un asse per grafico, tinte provate per chi le distingue male, tabella dei numeri sempre a portata, battiti contati anche in cifre.
- **Il peso.** Novanta scatole nere più venticinque da parte, un anno di giorni. Nel collaudo di sette giorni il registro occupa 109 kB su 5,2 MB di stato.

**I disegni.** Sala 480×262, quattordici strumenti da 84×84 in otto finiture, nastro e taratura: tutto dal codice, entro 256 colori (`smoke-ledger-art`).

## Doppia vita (0.53.0)

**Perché.** I 365 abitanti avevano già orari, amicizie e memoria, ma chi gioca restava sempre la stessa persona. Un'identità usa tutto questo: vive soltanto nei ricordi degli altri, e regge finché i ricordi vanno d'accordo.

- **La memoria è di chi gioca.** Mentre si è fuori, il server non manda i fatti del fascicolo e non dice quale risposta è giusta. Le lettere delle opzioni sono mescolate.
- **Le contraddizioni sono vere.** `scan` in `server/alias.ts` guarda le amicizie di `crowd`: un filo rosso nasce solo se due persone che si conoscono hanno sentito versioni diverse, e scade dopo 7–28 ore. Nessun evento a caso.
- **C'è sempre un rimedio.** Ogni filo dice chi, su che cosa e quanto manca. Costa un'uscita, non crediti.
- **Improvvisare è giusto.** Otto fatti su dodici sono vuoti: la prima risposta vale sempre, e diventa la storia.
- **La somiglianza si controlla.** Faccia, trucco e vestito danno un numero (`alike`); da 0,6 in su chi descrive una persona descrive anche l'altra. Basta cambiare trucco.
- **Serve anche fuori dalla scheda.** `game.alias` è l'unico punto di contatto con sedi, centralino e frontiere.
- **Solo gioco.** Documenti e travestimenti sono descritti per l'effetto che fanno, mai per come si fanno.

**Misura** (`scripts/alias-sim.ts`, 60 giorni, un giro solo: i valori cambiano un poco da un giro all'altro).

| Chi gioca | Uscite | Perfette | Nomi bruciati | CR al giorno | XP al giorno |
| --- | --- | --- | --- | --- | --- |
| memoria di ferro | 295 | 74% | 0 | 831 | 189 |
| con attenzione | 292 | 47% | 5 | 714 | 165 |
| tre vite di corsa | 272 | 27% | 57 | 521 | 120 |
| distratta | 240 | 23% | 9 | 482 | 108 |
| a caso | 168 | 7% | 20 | 138 | 45 |

**I disegni.** Camerino 480×196, con il riflesso, l'armadio che si riempie e una finestrella sulla strada; otto luoghi 480×180; cinquantaquattro figurine 24×24. I novantasei volti sono varianti dei ritratti PixelLab fatte con `scripts/faces/volti.py`. `smoke-alias-art` controlla che tutto sia diverso e sotto i 256 colori.

## Il processo (0.52.0)

**Perché.** L'arresto era il punto in cui il gioco smetteva: una mail, una multa, un'attesa. Era anche la perdita più pesante, e non c'era niente da fare. Ora è l'inizio di qualcosa: la pena resta quella di prima, ma il sequestro è provvisorio e si può vincere indietro.

- **Mai peggio di prima.** Chi ignora la causa, o la perde, si ritrova esattamente con la perdita che avrebbe avuto senza tribunale. La multa dopo la condanna è piccola (il 6%, da 80 a 900 CR).
- **Si vince leggendo.** `server/court-gen.ts` genera l'udienza da un seme: quattro frasi per testimone, al massimo una falsa, e un solo atto che la smentisce. Quale sia non esce mai dal server.
- **Il silenzio è una mossa.** Chi dice la verità non va contestato: attaccarlo costa voti, lasciarlo andare ne porta.
- **Niente di anonimo.** Giurati e testimoni sono abitanti di `crowd`, con il loro carattere: `TASTE` in `shared/court.ts` dice quali toni gradiscono.
- **Funziona anche da soli.** Le memorie dei blu arrivano solo da altri giocatori e pesano poco; cause, giuria e causa celebre non hanno bisogno di nessuno.
- **Tutto inventato.** Nessuna procedura reale, nessun consiglio legale. Far sparire un testimone è una mossa sporca del gioco, descritta solo per i suoi effetti.

**Misura** (`scripts/court-sim.ts`). Chi legge tutto e si prepara vince dal 92 al 100% delle udienze, chi legge a metà dal 33 al 64%, chi parla e basta non più dell'1%, chi tira a caso fino all'8%.

**I disegni.** Aula 480×212 in quattro stili, corridoio 480×176, trentuno figurine 24×24; ogni abito, giudice e toga si riconosce in aula. `smoke-court-art` lo controlla, sotto i 256 colori.

**Lingue.** Una frase nota messa fra virgolette, o detta da qualcuno in coda a un'altra, ora si traduce da sola (`speech` in `client/src/i18n.ts`).

## Il furgone (0.51.0)

**Perché.** Il gioco aveva luoghi, persone e viaggi, ma niente che appartenesse a chi gioca e si spostasse con lui. Il furgone è una casa che cambia città: la si riempie, la si vernicia, e da lì si guarda il mondo senza doverci entrare.

- **Il carattere sta nel modello.** Otto furgoni, otto effetti che cambiano il modo di giocare, non solo i numeri. Ognuno ha pezzi e un motivo solo suoi.
- **Lo spazio è la scelta.** Caselle piene per vegliare, vuote per trasportare. `statsOf` somma i pezzi e le coppie vicine; le coppie non sono scritte finché non si trovano.
- **La guida è rigiocata dal server.** `runDrive` in `shared/van.ts` va a passi di un ventesimo di secondo: il browser manda solo i tasti premuti. «Vai con calma» arriva sempre, perché i riflessi non devono chiudere il mondo.
- **La veglia è una domanda: ancora un po'?** Quattordici quarti d'ora, tre sensi, tre barre. A passare sono gli abitanti di `crowd`, con quello che stanno facendo davvero. Chi bussa si convince con una risposta coerente con l'insegna.
- **Solo effetti di gioco.** Nessuna indicazione utile a seguire o sorvegliare qualcuno fuori di qui. Dare in pasto ai lettori un nome qualunque costa in etica e in fiducia, e John certe storie non le pubblica.
- **I tre della rivista sono un omaggio.** Solo nomi di battesimo, nessun cognome, nessun marchio, nessuna battuta copiata: allusioni che riconosce chi sa. Vivono con le regole degli altri abitanti, più un furgone che gira da solo (`server/loners.ts`).
- **La rivista è una sola per tutti.** `press` compone un numero ogni due giorni dalle notizie del mondo. Copie, letture, fiducia e sotterraneo sono di ciascuno. Le bozze si verificano nel gioco: tre righe vere, una falsa.

**Misura** (`scripts/van-sim.ts`). Con il furgone di serie una mano attenta fa 0,7 ritratti per veglia e 56 CR, con l'allestimento migliore 1,7 e 107 CR. Chi vuole tutto si fa riconoscere fino a una volta su due. Alla guida una mano sicura prende da 97 a 100 con ogni modello, una distratta da 50 a 67.

**I disegni.** Cortile 480×190, interni 480×128, strada 480×200, piazzale 480×180, copertine 132×176; la veglia riusa le vie disegnate delle città. `smoke-van-art` controlla che ogni modello, pezzo, vernice, insegna, paesaggio e copertina sia diverso, sotto i 256 colori.

## Il centralino (0.50.0)

**Perché.** Con gli abitanti si parlava per strada, scegliendo un tono e ricevendo una risposta. Mancava una conversazione con un andamento: qualcuno che si scioglie, si insospettisce, cambia argomento, e chi gioca che decide fin dove spingersi.

- **Chi risponde è chi c'è davvero.** `pickup` chiede a `crowd` che cosa fa la persona a quell'ora. Da lì vengono il posto disegnato, il saluto, la segreteria. Un numero a vuoto restituisce il gettone.
- **Due barre e tre gradini.** La confidenza apre i gradini (40, 64, 86), ogni richiesta fa salire il sospetto (6, 13, 22). Fermarsi è una scelta: chi vuole tutto si fa scoprire una volta su tre.
- **Sotto ogni frase c'è uno stato d'animo**, dieci in tutto. `judge` incrocia lo stato, la risposta e il carattere. Con le cuffie di serie si indovina dal testo; con quelle buone lo si legge. Le prove si superano con cose vere sulla persona, che nel gioco si possono sapere.
- **Le conseguenze restano.** Una voce bruciata vale per città e dura tre giorni; il rancore sta con la persona finché non arrivano le scuse; chi ha già sentito la stessa voce con un altro nome se ne accorge.
- **La Guardia è una distanza.** Le telefonate andate male alzano l'ascolto, le ore lo abbassano. Quando arriva sulla linea resta la propria voce, e ci sono quattro modi di uscirne.
- **Il turno è rigiocato dal server.** `shiftSpec` e `judgeShift` stanno in `shared/calls.ts`: il browser manda solo quale spia e quale presa.
- **Senza fretta.** Il conto alla rovescia si può spegnere, perché leggere con calma non deve costare.
- **Solo effetti di gioco.** Voci bizzarre, frasi inventate, nessuna tecnica che serva fuori di qui. La propria voce, le scuse e l'avviso pagano quanto il resto.

**Misura** (`scripts/calls-sim.ts`, dodici giorni). Una mano esperta ottiene in media 2,5 gradini su 3 e chiude bene l'80% delle telefonate; chi comincia 1,2; chi risponde a caso 0,7; con la sola propria voce 1,9. Fra −42 e 129 CR al giorno, attrezzi esclusi.

**I disegni.** La stanza 480×190, con quattro livelli di attrezzi e venti arredi; nove posti 480×150 in cui squilla un telefono; il quadro del turno 480×132; 47 figurine 24×24. `smoke-calls-art` controlla che siano tutti diversi e sotto i 256 colori.

## Radio pirata (0.49.0)

**Perché.** Nell'Etere si ascolta soltanto. Trasmettere rovescia la cosa: è chi gioca a mettere qualcosa nel mondo, e a scoprire chi lo sente. Serviva un'attività che andasse avanti da sola fra una visita e l'altra e che toccasse quasi tutto il resto: gli abitanti, la cronaca, i casi, i documenti rubati, la Guardia.

- **Gli ascolti si calcolano sugli abitanti.** `server/onair.ts` chiede a `crowd` che cosa fa ognuno a quell'ora. Contano l'orecchio libero, il gusto (passioni, mestiere, età, con un seme fisso), l'ora buona del programma e l'affetto già guadagnato. Ogni abitante porta con sé il suo pianerottolo, così i numeri sono credibili senza inventare folle.
- **Va avanti a ore.** Un'ora chiusa è una riga: programma, musica, chi c'era, quanto è entrato nel barattolo. Il barattolo ha un tetto, quindi vale la pena tornare ma non serve farlo ogni ora.
- **La diretta è rigiocata dal server.** `liveSpec`, `needle` e `judgeLive` in `shared/onair.ts` girano uguali nel browser e sul server: il browser manda solo tasti e giri di manopola.
- **Le notizie sono righe vere.** Vengono dalla Cronaca, dalle storie degli abitanti, dai casi chiusi e dai documenti nel proprio archivio; uno scoop consuma il documento. Solo le voci sono inventate, possono essere false e si possono controllare.
- **La Guardia è una distanza, non un dado.** Il cerchio cresce con la potenza e con il posto, cala quando si tace. Tutto quello che lo muove è scritto in pagina, con i punti all'ora. Con la prudenza accesa la stazione si ferma da sola e una bussata è rara: chi vuole rischiare la spegne.
- **Fra giocatori.** Le stazioni di tutti stanno sulla stessa manopola, nella stessa classifica e nel ricevitore dell'Etere. Da soli restano le otto rivali, che trasmettono davvero secondo i loro programmi.
- **Solo effetti di gioco.** Nessun testo spiega come si costruisce o si nasconde un trasmettitore vero.

**Misura** (`scripts/onair-sim.ts`, quattordici giorni). Da 46 CR al giorno per una soffitta lasciata com'è a 312 per chi trasmette a tutta forza con tre dirette ben fatte. Con la prudenza accesa, nessuna bussata.

**I disegni.** Otto studi da 480×190 punti con quattro livelli di attrezzi, diciannove arredi, l'ora e il tempo alla finestra; il banco della diretta 480×150; la mappa 240×130 con il cerchio; settanta copertine 36×36 e sedici figure 24×24. `smoke-onair-art` controlla che siano tutti diversi e sotto i 256 colori.

## La giornata e il collaudo (0.48.0)

**Perché la giornata.** Il deck era arrivato a ventuno schede. Chi torna dopo due giorni non sa da dove cominciare, e chi arriva si perde. Serviva una prima pagina che risponda a due domande: che cosa succede oggi, e che cosa posso fare adesso.

- **Niente di inventato.** `server/today.ts` non genera eventi: chiede agli altri sistemi la loro vista (`crowd`, `block`, `travel`, `radio`, `site`, `photo`, `bench`, `agency`, `den`, `place`) e ne ricava carte, appuntamenti e notizie. Se una vista si rompe, si segna il difetto e la pagina esce lo stesso, senza quella carta.
- **L'ordine.** Ogni carta ha un punteggio suo: quello che scade entro tre ore prende 40 punti, quello che ti piace ne prende fino a 60, secondo le abitudini. Mai più di due carte dello stesso genere e nove in tutto. Una è sempre qualcosa di mai provato.
- **Le abitudini.** Sedici attività, contate dai contatori dell'agente con pesi diversi (un caso chiuso vale più di una domanda). La carriera intera pesa quanto un giorno solo; ogni giorno del diario pesa meno man mano che si allontana, fino a due settimane.
- **I propositi.** Settantaquattro, legati a contatori veri: `smoke-today` controlla che ognuno sia contato da qualche parte nel server. Sei al giorno: tre di quello che fai di più, uno di quello che non fai mai, due a sorte. Se ne scelgono fino a tre, e la lista si cambia una volta.
  Un proposito già fatto quel giorno si rifiuta. Pagano poco (60, 140, 320 CR), perché sono un invito e non un lavoro.
- **Niente serie da non interrompere.** Chi salta un giorno non perde niente. Il premio sta nella giornata, non nella catena: un gioco che punisce chi non torna non è quello che vogliamo.
- **Il diario.** A mezzanotte UTC la giornata diventa una pagina, se si è passato almeno un minuto al deck. Le righe vengono dalla differenza dei contatori, al più due per attività. La fotografia è la strada della città dove si è stati di più, all'ora in cui si è giocato di più. Si tengono 120 pagine, circa un kB l'una.
- **Le schede.** Chi vuole tiene in vista solo le sue. La scelta sta nel browser, perché su un telefono e su un PC si guarda in modo diverso. Una scheda con un avviso si vede sempre.
- **I testi interi.** Il nome di chi parla e la frase viaggiano separati, e la frase non si taglia sul server: se no il catalogo inglese non la riconosce più. A schermo ci pensa il CSS.

**La stanza.** 480×190 punti, raddoppiati. La finestra usa la stessa veduta dei tetti con il punto di riferimento della città (`outlook` in `client/src/roof-art.ts`), e la luce della stanza segue l'ora e il tempo. I trentatré arredi sono quelli comprati per la propria casa: quello che si compra si vede.
Le parti ferme si disegnano una volta per posa e si riusano: da 20 a circa 8 millesimi di secondo per fotogramma.

**Perché il collaudo.** Un errore vero della 0.46.0 è stato trovato solo leggendo a mano il giornale del server. Le prove accendevano un sistema per volta e duravano minuti; il mondo ne ha quasi quaranta e va avanti per mesi.

- **Un montaggio solo.** `server/world.ts` accende tutti i sistemi. Lo usano il server, la prova a caso e le simulazioni: un sistema nuovo entra dappertutto o da nessuna parte.
- **Il tempo passa.** `scripts/collaudo.ts` lancia `scripts/fuzz.ts` con i giorni: quattro giocatori fanno di tutto, il motore batte ogni 45 secondi simulati, a ogni ora si aprono tutte le pagine di `scripts/giro.ts`, a ogni giorno si salva e si pesa lo stato di ogni sistema.
  Fallisce se una pagina non si apre, se qualcosa supera il suo peso, se un battito è troppo lento, e conta i testi senza inglese.
- **Il registro dei difetti.** Lo stesso errore è una riga sola, riconosciuta da dove è successo e dal testo senza numeri. Si salva subito e resta 30 giorni. Chiuso dal pannello, si riapre da solo se ricapita. Non contiene handle, indirizzi o parametri. Dallo schermo dei giocatori arrivano al più cinque segnalazioni per connessione e trenta l'ora in tutto, ripulite.
- **Una pagina rotta non porta via le altre.** `Safe` la isola, e il resto del deck continua.

**Misura** (seme 5, trenta giorni simulati, 30.000 azioni). Nessun errore. Lo stato su disco passa da 4,6 a 5,5 MB, e cresce di circa 30 kB al giorno con quattro giocatori sempre attivi. Un battito dura in media 14 ms, 99 volte su 100 meno di 66. La pagina più lenta è Oggi: fino a 270 ms la prima volta, poi resta in memoria per 12 secondi.

## Il filo rosso (0.47.0)

**Perché.** Il gioco aveva già strade, sedi, radio, foto e un banco, ognuno per conto suo. Un caso dà un motivo per usarli insieme, dura giorni invece di minuti, e si gioca da soli. E parla delle persone: è il modo più diretto di far vedere che hanno una vita loro.

- **Un caso ha una sola risposta.** `server/agency-gen.ts` lo costruisce da un seme: sceglie chi è stato fra la gente della città (`pool`), poi cerca una combinazione di segni che, messi insieme, lascia in piedi un nome solo. Lo stesso vale per il come (tre indizi, un modo)
  e per il perché. Nessun segno da solo basta. `scripts/smoke-agency.ts` lo controlla su 2628 casi.
- **I segni sono delle persone, non dei casi.** `traits` li ricava dall'identità: undici in tutto, otto da imparare e tre che si vedono dal ritratto (`shared/agency-looks.ts`, letti dai ritratti veri). Per questo lo schedario vale da un caso all'altro.
- **Il client non sa.** Arrivano solo gli indizi trovati. Pedinamento e appostamento girano nel browser, ma si mandano i tasti con il loro momento: il server rifà la strada con lo stesso codice (`shared/agency-play.ts`) e decide lui.
- **Il tempo è la moneta.** Dieci ore al giorno, due in più con il caffè. Ogni passo ne costa da una a tre, più una se la persona sta in un'altra città e una se è in casa. I passi dipendono dalla giornata vera: chi dorme non si pedina, chi viaggia non si trova.
- **Il filo.** `judge` dice se due cose c'entrano e se vanno d'accordo. Un filo giusto riempie una casella del taccuino, uno sbagliato consuma uno dei sei sguardi freschi del giorno: provare a caso non conviene.
- **L'allarme.** Da 0 a 10, sale quando ci si fa notare. A 8 chi è stato capisce, e resta un giorno solo.
- **Le stelle.** Nome, come, perché, una prova in mano, e tutti gli altri nomi esclusi con il filo. Il compenso va dal 55% al 115%.
- **Le piste.** Cinque, chiuse da quello che si fa altrove: `op` in un sistema, una sede visitata, una registrazione, una foto, un lavoro al banco. Tutte si possono anche comprare, così nessuna parte del gioco diventa obbligatoria.
- **Il finale.** Ogni genere ha da tre a cinque esiti, con conseguenze su fiducia, etica, denaro e custodia. Un nome sbagliato manda dentro qualcuno per otto ore. Nel caso «Dentro per sbaglio» in cella c'è un abitante vero: se si trova chi è stato, torna a casa la sera stessa.
- **Il caso freddo** ha un seme per settimana e usa le città d'origine, non quelle di adesso: così è identico per tutti. Vale fino a 100 punti, quattro in meno per ogni filo sbagliato.
- **Il filo rosso.** Chi manda i clienti è una persona dello schedario. Dopo due casi risolti, ognuno dei successivi porta un biglietto con un suo segno; da tre biglietti in su si può fare il nome, e chi sbaglia riprova il giorno dopo. Trovata una persona, ne comincia un'altra.
- **Regola di fondo.** Pedinamenti, appostamenti e scassi si raccontano per l'effetto che hanno nel gioco: niente istruzioni buone per la vita vera.
- **Limiti.** Due casi aperti, tre pratiche e un appostamento al giorno: ci si passa, non ci si vive.

**Misura** (`scripts/agency-bot.ts`, 36 casi per livello). Con attenzione piena, media o scarsa l'automa trova il nome giusto 35 o 36 volte su 36 a ogni livello, in due o tre giorni e mezzo, e non finisce mai il tempo. Le stelle, non il nome, separano chi gioca bene.
Costruire un caso prende di solito uno o due millesimi di secondo.

**Il disegno.** La strada scorre su 480×160 punti con le case, la gente e il tempo della città; la facciata è 480×270, dodici stanze con ventidue cose da fare; le stanze al buio partono dalle botteghe e dai luoghi già disegnati, e la torcia le schiarisce con un retino;
l'ufficio cambia con ora, tempo, attrezzi e arredi. Tutto raddoppiato, tutto in 256 colori: il massimo misurato è 215.

## Cose rotte (0.46.0)

**Perché.** Fin qui si entrava, si guardava, si ascoltava. Mancava un mestiere che lasciasse qualcosa in ordine. Il banco dà una ragione alla gente per venire da te, si gioca da soli in cinque minuti, e ogni oggetto porta la storia di chi l'ha rotto.

- **Il circuito è un grafo, non un indovinello.** Ogni apparecchio (`MODELS` in `shared/bench.ts`) è un elenco di pezzi con da chi prendono corrente o segnale. `solve` propaga: 0 niente, 1 debole, 1.25 storto, 1.5 a tratti, 2 giusto. Un corto scarica
  anche quello che sta a monte. `scripts/smoke-bench.ts` controlla che da sano ogni apparecchio funzioni e che ogni pezzo, se si interrompe, si noti da qualche parte.
- **Il client non sa.** Il guasto resta sul server. A chi gioca arrivano solo le uscite, le misure fatte e i segni trovati con la lente: chi legge i messaggi di rete non ci guadagna niente.
- **Il tempo è la moneta.** Ogni gesto costa minuti, e ogni apparecchio ha un tempo di riferimento (`parOf`) che cresce con pezzi e guasti. Le stelle (`starsFor`) scendono con i pezzi sani cambiati, le scosse, i fusibili, le saldature brutte e il ritardo.
  Riprovare è sempre possibile: non si perde mai l'apparecchio di nessuno.
- **Lo stagno.** `jointAt` guarda dove si stacca la punta rispetto alla finestra del pezzo. Chi non vuole o non può tenere premuto manda `hold: null` e ottiene una saldatura buona, mai perfetta: il gesto dà qualcosa in più, non è obbligatorio.
- **Quattro lavori.** `ripara`, `dati` (basta che la memoria legga, e si sceglie se guardare), `stima` (si indica un pezzo, senza toccarlo), `rifai` (colore e modifica voluti). Tre giorni di tempo, poi la gente si riprende le sue cose.
- **Le persone.** I clienti sono i 365 abitanti, con il loro mestiere e la loro città. Aiutarli li porta in rubrica; lavorare gratis vale fiducia ed etica. Le cose trovate dentro (`THINGS`, ventisei) hanno sempre almeno due uscite.
- **Il mercatino** cambia ogni giorno e in ogni città; un giorno su tre, diverso da città a città, è giorno di mercato e gli apparecchi in vendita da tre diventano otto. Una volta su due chi vende racconta il difetto per davvero, l'altra fa scena.
- **La sfida** ha un seme per settimana: stesso apparecchio e stessi tre guasti per tutti. In classifica ci sono anche gli abitanti, così ha senso anche per chi gioca da solo.
- **Regola di fondo.** L'alta tensione si racconta per l'effetto che ha nel gioco: niente istruzioni buone per un apparecchio vero.
- **Limiti.** Cinque clienti al giorno, quattro lavori sul banco, tre trattative, una visita in discarica, due usi al giorno: ci si passa, non ci si vive.
- **Registro.** `BenchBook` conta stelle, ore, guasti, pezzi, saldature, scosse, viti avanzate, attrezzi, primati per modello e le ultime annotazioni. Serve alla pagina e alle 42 serie di traguardi.

**Misura** (`scripts/bench-bot.ts`, automa di bravura media). Con i tre strumenti di partenza prende in media 4,7 / 4,5 / 3,3 stelle con uno, due e tre guasti; con tutta l'attrezzatura 4,9 / 4,9 / 4,6. Un lavoro rende fra 140 e 275 CR, tolte le spese.

**Il disegno.** Tutto nasce dal codice: 31 tipi di pezzo modellati con luce e ombra (`bench-parts.ts`), 24 schede a 480×270 punti raddoppiate a 960×540 (`bench-board.ts`), 24 apparecchi con vernici, adesivi ed edizioni rare (`bench-devices.ts`), il laboratorio,
la bottega con la fila e la piazza, che cambia con la città, l'ora e il tempo (`bench-room.ts`). Ogni scena sta in 256 colori, al massimo 167 misurati.

## Istantanee (0.45.0)

**Perché.** La gente aveva una giornata, ma per vederla bisognava andare a cercarla. Una rete di fotografie la porta in tasca: ogni immagine dice dov'era qualcuno, a che ora, con che tempo e che cosa
aveva sul tavolo. Ed è un gioco fatto di sguardi, che si fa in due minuti dal telefono e da soli.

- **Regola di fondo.** Le foto non si inventano: nascono dall'agenda. `makePosts` (`server/photo-gen.ts`) guarda che cosa sta facendo ognuno dei 365 abitanti e ne ricava soggetto, luogo, ora, tempo, oggetti e
  didascalia (`SHOOTS`, `SAYS`). È deterministico: la stessa giornata dà sempre le stesse 320 foto circa, e in memoria restano solo i gesti dei giocatori.
- **Il server manda una descrizione, il client la disegna.** `Pic` pesa poche centinaia di byte; `developPhoto` la trasforma in 240×160 punti. Le strade, le botteghe e i mezzi sono gli stessi del resto del gioco, fermati a un istante.
- **Che cosa sa il client.** Per disegnare la foto deve conoscerne la città, quindi chi legge i messaggi di rete può risolvere da sé l'indagine «dov'è stata scattata?». È una scelta: ci si imbroglia da soli, il compenso è piccolo e non
  tocca gli altri. La risposta giusta, l'oggetto pericoloso e le domande da rifiutare restano invece sul server.
- **La lente.** Sette cose che non dovevano finire in una foto (`LEAKS`), ognuna con una gemella innocua dallo stesso nome: va letta, non solo trovata. Cinque occhiate per foto, un'accusa sola. Avvisare dà fiducia, etica
  e una conoscenza; approfittarne dà un vantaggio che esisteva già (accesso, badge, viaggio, turni, crediti) e prima o poi qualcuno capisce. Se nessuno interviene, dopo nove ore può accorgersene chi ha scattato.
- **Proteggere conviene.** Coprire i volti, rifiutarsi di dire dove vive chi si nasconde, segnalare un raggiro: tutte e tre le cose pagano almeno quanto il contrario. Le tecniche si raccontano solo per l'effetto che hanno nel gioco.
- **Il mirino.** `drawCam` disegna la scena viva; `readFrame` dice che cosa c'è dentro e dov'è il soggetto. Allo scatto il client manda posizione e istante, il server controlla che quelle cose potessero esserci in quel posto e a
  quell'ora, poi giudica (`judge`): luce, momento, composizione, pellicola, e meno se è la copia di un'altra.
- **Indagini.** Tre al giorno su sei generi. Fra le domande sul luogo, tre su dieci vengono da chi non dovrebbe saperlo: vince chi non risponde. Nella folla nessuno sta dietro a un altro (`place` in `street-art.ts`), e vale anche per la strada di tutti i giorni.
- **Pubblico.** Chi guarda cresce con le stelle e cala piano. Tre foto al giorno, quaranta cuori, otto commenti: ci si passa ogni tanto, non ci si vive.
- **Messaggi.** Uno ogni qualche ora, solo a chi è in linea; cinque sono raggiri. Chi non risponde non perde niente.
- **Registro.** `PhotoBook` tiene conteggi, ore, cieli, luci, pellicole, cose fermate, città, animali e le ultime annotazioni: serve alla pagina e alle 34 serie di traguardi.

**Il disegno.** Le nature morte sono modellate, non decorate: `sheet`, `oval` e `bowl` stendono piani e volumi con la loro luce, `sculpt` (`blob.ts`) fonde ellissi in un corpo solo per gli animali. Ogni foto resta entro 256 colori con tutte
le pellicole (al massimo 207 misurati). La macchina fotografica misura 480×270 punti, raddoppiati a 960×540. Le foto si sviluppano una alla volta (`develop.ts`), così il muro scorre senza scatti.

## Sul posto (0.44.0)

**Perché.** I nodi avevano un nome, una città, degli impiegati con i loro orari, ma restavano dietro uno schermo. Entrare di persona fa contare tutto quello che c'era già: l'ora della città, il tempo
che fa, chi ci lavora, chi si fida di te. E dà ai blu un mestiere fisico, dalla parte della torcia.

- **Regola di fondo.** Come per la radio, le tecniche si raccontano per l'effetto che hanno nel gioco, mai per come si fanno. I trofei sono ricordi, non beni di valore; le commissioni riportano a qualcuno una cosa sua.
- **Piante** (`shared/site-plan.ts`). Griglia di 24×15, dieci tracciati, trenta mestieri (`SITES`) con sala, stanze, arredi obbligatori e regole proprie (`Rule`: rumore, cane, raggi, luci automatiche…). `buildLevel` è
  deterministica: nome, mestiere, livello e difesa danno sempre la stessa sede. Dopo ogni arredo controlla che tutto resti raggiungibile, e che ogni cosa abbia accanto un posto da cui usarla.
- **Tempo a scatti** (`shared/site.ts`). Un passo tuo è un passo loro. Niente riflessi: conta leggere i giri. Si può chiudere la pagina a metà, perché il mondo dentro aspetta. Per questo non c'è rischio per chi non è in linea.
- **Il client non sa.** Riceve solo quello che si vede o si sente (`RunView`): le stanze mai viste sono carta da progetto, chi è dietro un muro lascia al massimo un cerchio.
- **Vista e udito.** Coni con linea di vista, luce della stanza, distanza, travestimento (`exposure`); rumore con un raggio che i muri accorciano. L'allerta ha soglie: sospetto, ricerca, allarme.
- **Travestimenti.** Ogni divisa vale in certe stanze e a certe ore. Da vicino, chi conosce i colleghi non ci casca.
- **Tre maniere.** Colpo, collaudo con il permesso, ronda. Nella ronda le parti si scambiano: chi scappa segue le stesse regole di vista e udito.
- **Limiti.** Sei uscite al giorno, sei ore prima di tornare nella stessa sede, cinque giorni perché rimettano qualcosa nella teca, tre cose in tasca. Dopo un furto la sorveglianza sale per un po', per tutti.
- **Sotto terra.** Le 66 sale calcolo interne si vedono solo se scoperte dal Reticolo o dopo essere usciti dal palazzo di sopra. È sempre notte, e non hanno tetto.
- **Registro.** `SiteBook` tiene i conteggi, le vie, gli esiti e gli ultimi percorsi, che si rivedono sulla pianta.

**Misura** (`scripts/site-bot.ts`, automa di bravura media, circa 770 visite). Di notte esce con qualcosa nel 64% dei casi, di giorno nel 63%; con tutta l'attrezzatura, di notte, sale al 69%.

**Il disegno.** `site-art.ts` compone la sede a 480×270 punti (raddoppiati: 960×540, al massimo 256 colori): pavimenti per tipo di stanza, muri con lo spessore, ombre, lampade, luna dalle finestre, terra e tubi intorno alle sale sotterranee. Le persone sono
piccole ma hanno faccia, capelli e vestiti di chi abita davvero nella simulazione.

## Etere (0.43.0)

**Perché.** Fin qui si entrava nei sistemi solo dal Reticolo. La radio aggiunge una strada fisica: conta dove sei, che ora è, chi ti sta accanto. Dà un motivo
in più per viaggiare, per passare dal negozio di elettronica e per conoscere la gente, e si gioca bene anche da soli.

- **Regola di fondo.** Le tecniche sono raccontate per quello che fanno, mai per come si fanno: niente nomi di strumenti, comandi, frequenze vere da usare o passaggi ripetibili.
  I codici sono righe inventate, le parole d'ordine si trovano per deduzione. E avvisare chi è indifeso conviene sempre almeno quanto approfittarne.
- **Segnali** (`shared/radio.ts`, `server/radio-text.ts`). 63 in cinque bande, scelti ogni dodici minuti secondo città, ora, tempo, porto, aeroporto e mezzo. Il client manda solo la posizione della manopola nei
  cinque secondi di registrazione; la qualità la calcola il server. `sigAt` è uguale dalle due parti, quindi quello che si vede è quello che conta.
- **Copie.** Un codice fisso chiede una registrazione, uno a rotazione due nella stessa città. Le copie scadono. I vantaggi toccano leve che c'erano già: accesso da operatore a un nodo, biglietto pagato, voci, fiducia, calore.
- **Reti.** Nascono dai residenti, dalle botteghe e dalle aziende vere della città. `NET_ACTS` elenca le sette strade: quelle che ricevono soltanto non espongono, quelle che trasmettono sì. La parola d'ordine è radice, coda e maniera:
  dopo ogni prova si sa quali delle tre sono giuste. Al massimo tre ponti aperti.
- **Bluetooth.** Gli aggeggi appartengono a chi è davvero lì secondo la simulazione della gente; di chi non si conosce si vede solo l'oggetto.
- **Incarichi.** Tre al giorno. Il patto (`RULES`) vieta una cosa precisa; il rapporto chiede il rimedio per ogni difetto trovato. È la parte che insegna: i rimedi sono quelli veri.
- **Esposizione.** Sale trasmettendo e scende di 10 punti all'ora. Quando è alta può arrivare qualcuno a cercarti: quattro situazioni, ognuna con le sue vie d'uscita. Chi non è in linea non rischia niente.
- **Registro.** `RadioBook` tiene 24 conteggi, le bande più ascoltate e le ultime annotazioni: serve al diario e alle 22 serie di traguardi.

**Il disegno.** `radio-art.ts` compone il ricevitore a 480×270 punti (raddoppiati: 960×540, al massimo 256 colori): la finestra dà sulla città o sul paesaggio che corre, la cascata scorre con i segnali veri. `radio-air.ts`
riusa le strade di `street-art.ts` e, a bordo, il mezzo di `travel-art.ts`: le reti stanno sopra i palazzi e le persone a cui appartengono.

## In viaggio (0.42.0)

**Perché.** Il mondo aveva 73 città, ma per andarci bastava scegliere un nome da un elenco. Adesso la distanza esiste: ci vuole tempo, costa, e per strada
succedono cose. Il viaggio resta un sottofondo e non un blocco: il Reticolo prende a bordo, e chi chiude la pagina arriva lo stesso.

- **Rete** (`shared/travel.ts`). 34 linee di treno, 17 di nave e 13 aeroporti. Ogni città è raggiungibile; «Come ci arrivo» calcola l'itinerario più corto e quello che costa
  meno. La durata viene dalla distanza sulla mappa (treno 2,2 minuti più 0,075 a punto, nave 2,6 più 0,055, aereo 2,4 più 0,022) e dal passo del mezzo.
- **Mezzi.** Dodici stili, ognuno con passo, prezzo e un vantaggio (`SHEET`). I vantaggi sono piccoli e tutti diversi: servono a scegliere, non a ottimizzare.
- **A bordo.** I passeggeri sono abitanti presi dalla simulazione della gente, con una meta e un motivo; chi viaggia non è per strada né a casa. Le scene
  (`server/travel-text.ts`: 57 a bordo, 3 alle fermate, 4 per chi porta dati) si scelgono secondo mezzo, tempo, ora e compagnia, e non si ripetono finché ce ne sono di nuove.
- **Chi non è in linea non rischia niente.** Un controllo che nessuno vede passa da solo, senza multe.
- **Corriere.** Tre carichi al giorno. L'impianto si può forzare fino al doppio: oltre il limite si perde un po' di carico e il calore sale. La chiave è fatta di tre
  immagini su 24, da ritrovare fra nove, in tre tentativi (100, 80 e 50% della paga). In ritardo si prende il 40%.
- **Registro.** `book` tiene i totali per mezzo e gli ultimi trenta viaggi: serve al libro di bordo e alla serie «mezzi provati».

**Il disegno.** `travel-art.ts` compone la scena a 480×270 punti (raddoppiata: 960×540, sedici noni, al massimo 256 colori). I fondali sono a strisce, larghe 240 punti e disegnate una volta
sola (`travel-land.ts`), che scorrono a velocità diverse; la carrozza è ferma e trema. Quello che cresce vicino ai binari dipende dalla città più vicina: niente palme sui Grandi Laghi o
cactus in Arabia (`native`). Ventiquattro ore di luce, otto tipi di tempo, gallerie, ponti, incroci con altri treni.

**Articoli.** «Il Cairo» e «L'Avana» hanno l'articolo nel nome. In italiano `articles()` (`client/src/i18n.ts`) sistema «a Il Cairo» in «al Cairo» quando il testo arriva a schermo; il
catalogo inglese continua a lavorare sul nome intero.

## Il palazzo (0.41.0)

**Perché.** Gli abitanti avevano una giornata e una strada, ma non una casa, e chi gioca non aveva un posto suo nel mondo. Il palazzo
dà tutte e due le cose, e funziona anche per chi gioca da solo: i vicini chiedono, votano e fanno rumore senza bisogno di altri giocatori.

- **Chi abita dove.** Un palazzo per città, dieci appartamenti su cinque piani. I residenti (al massimo sette) hanno un posto fisso ricavato dal
  seme; quelli che restano vanno ai giocatori, prima i posti che confinano con un residente, così c'è sempre un muro da cui ascoltare.
- **Che cosa fanno** viene dall'agenda della simulazione della gente, come per la strada: il disegno non inventa niente.
- **Favori** (`server/block-text.ts`): 21 situazioni con due o tre risposte, scelte in base alle passioni, all'età e ai piani di chi chiede, più casi particolari
  (ascensore fermo, un'auto sotto casa quando il calore è alto, una cosa sullo zerbino da chi si fida). Ogni risposta ha una conseguenza;
  quella che non puoi dare è spenta e dice perché. Cinque al giorno. I prestiti tornano dopo qualche giorno, a volte in ritardo.
- **Muri.** Tre ascolti al giorno, solo dagli appartamenti che confinano. Il testo dipende da quello che la persona sta facendo davvero.
- **Casa.** 38 mobili in otto posti. La comodità va da 0 a 25 e conta solo per il riposo: calore −2, più un punto ogni sei di comodità, tre in più
  con la caldaia nuova; esperienza 5 più la comodità. Una volta al giorno, quindi arredare è un piacere e non un obbligo.
- **Voto.** Tre lavori in lista ogni settimana, estratti fra otto; si conta il lunedì. Ogni residente sceglie secondo le sue passioni; chi gioca ha un voto e può convincere due
  persone alla settimana, se c'è abbastanza fiducia. Il lavoro resta sette giorni, si vede nel disegno e dà una cosa al giorno. Se nessuno
  gioca, il palazzo vota lo stesso.
- **Le altre città** si guardano e basta: niente favori né voti fuori dalla propria.

**Il disegno.** `block-art.ts` disegna il palazzo a 296 punti di altezza con lo stesso motore delle strade (`pix.ts`, 256 colori): tetto secondo lo
stile della città e il lavoro in corso, scale a zig-zag, ascensore che si muove, androne, cantina. `block-kit.ts` ha i mobili, che si specchiano
da soli fra destra e sinistra. L'ingrandimento nella scheda è lo stesso disegno ritagliato, quindi si muove insieme al palazzo.

## Botteghe e sale giochi (0.40.0)

**Perché.** Le strade erano piene di porte finte. Ora ogni porta dà su un posto vero, con qualcosa da fare anche per chi gioca da solo.

- Un bar e una sala giochi in tutte le 73 città, più sei mestieri su tredici scelti dal nome della città (`shopsOf`): non cambiano mai.
- Chi lavora e chi si può toccare viene dalla simulazione della gente. Gli altri clienti sono comparse senza nome, solo scena. Gli orari sono
  quelli della città.
- Le commissioni usano leve che c'erano già (calore, fiducia, voci, oggetti) e hanno un tetto di otto al giorno. Quella che non serve è
  spenta e dice perché.
- Il viaggio si paga una volta al giorno per città, mai nella propria. Una sala giochi è dappertutto, quindi in casa si gioca con il solo gettone.
- Regali: `love`, `ok` o `meh` secondo interessi e carattere, 10, 4 o 1 punti di fiducia; cinque al giorno.

**I cabinati.** I motori stanno in `shared/arcade.ts`: 60 passi al secondo, numeri interi, un seme dato dal server. Il client gioca e
registra solo i tasti (`Tape`); alla fine il server **rigioca la registrazione** e il punteggio che vale è il suo. Una partita che dichiara più
tempo di quello passato davvero non conta. Una partita dura al massimo otto minuti, e rigiocarla costa pochi centesimi di secondo.

**I record degli abitanti.** Ognuno ha una bravura per gioco, e in ogni sala ci sono gli appassionati e chi passa per caso. Il punteggio
migliore della settimana si ricava dai giorni già trascorsi: cresce da lunedì a domenica senza simulare partite. Chi viene superato
può tornare e riprendersi il posto, al massimo un messaggio ogni venti ore. Le medaglie sono tarate con `scripts/arcade-sim.ts`.

**Premi.** Volutamente bassi: 250 CR per un primo posto, tre volte alla settimana, poi 40; esperienza per le prime cinque partite
del giorno, più quella delle medaglie nuove, una volta sola. La sala è un posto dove stare, non un lavoro.

## La gente (0.36.0)

**Perché.** Il mondo aveva organizzazioni, notizie, bande e una trentina di personaggi, ma tre giocatori lo vedevano quasi vuoto. Serviva qualcuno a ogni ora, con qualcosa da fare che non fosse il giocatore.

**Le persone si calcolano, non si salvano.** `server/crowd-gen.ts` genera da un seme 365 persone nelle 73 città: nome (14 provenienze), handle, età, mestiere, carattere, interessi, posto di lavoro (un nodo vero della città quando ce n'è uno adatto: 162 nodi hanno almeno un dipendente), legami. La giornata è una funzione di persona e giorno: 96 quarti d'ora, raccolti in blocchi, con turni diversi per mestiere (ufficio, negozio, turni, notte, libero), fine settimana, ritrovi e impegni nati dalle storie. Si salva solo quello che cambia: traslochi, lavori persi, custodie, coppie, fiducia, storie in corso. Dopo cinque giorni simulati lo stato pesa meno di 50 kB; nel fuzz la richiesta più lenta ha impiegato 76 ms.

**I momenti** (`server/crowd-text.ts`). Le righe di «Adesso» escono dalle agende: chi cambia attività ne racconta una. La stessa riga vale per tutti i giocatori, e chi non si conosce compare solo col mestiere.

**Parlare.** Otto caratteri, cinque modi di attaccare discorso; se ne mostrano tre, sempre con almeno uno che va bene. Fiducia: +9, +3 o −4, una volta ogni quattro ore. Soglie in `TRUST`: 20 si vede la giornata, 25 si viene presentati, 30 un piacere (che costa 15 di fiducia), 35 si sa del colpo di stanotte, 60 amicizia.

**Le storie** (`server/crowd-stories.ts`). 33 copioni a tappe, con da una a tre persone scelte per mestiere e legami, scelte dei giocatori e tappe che scattano da sole. Gli effetti toccano il mondo: trasloco, licenziamento, nuovo lavoro, custodia, coppia, sciopero, scandalo. Ne restano aperte da 9 a 16; ognuno vede quelle di chi conosce, della sua zona, e sempre le tre più vicine. In cinque giorni senza giocatori ne finiscono circa 130: 50 bene, 25 male, 55 così così.

**Agganci.** I contratti privati prendono come cliente un abitante; il turno di chi fa la guardia sposta la velocità del trace fra 0,95 e 1,15; i colpi degli abitanti riescono, falliscono o finiscono in custodia; su ReticoloNet i nick sono di chi in quel momento è in linea. Più gente c'è in un canale, più si parla (una battuta o uno scambio ogni venti secondi circa con venti persone), e solo se c'è un giocatore ad ascoltare.

**Misura** (`scripts/world-sim.ts`, con e senza gente; dalla 0.48.0 la prova accende sempre tutto). Punti guerra, arresti dei personaggi e fiducia nella Guardia restano nella stessa fascia. Una cosa andava corretta: ogni arresto di un abitante contava come quello di un personaggio, e faceva scattare di continuo le retate al mercato nero (72 ore su 120). Ora pesa un quarto: in due prove da cinque giorni le ore di retata sono state 0 e 25, in tre da due giorni nessuna.

**Lingua.** Nessun testo dice se una persona è un uomo o una donna. L'IRC resta in italiano, come il resto delle chiacchiere.

**I volti (0.37.1).** Prima erano 24×24 punti disegnati dal codice, e accanto alle foto dello schedario stonavano. Ora ogni abitante ha
un ritratto di 64×64 ricavato dai cento di PixelLab. `scripts/faces/` separa in ognuno sfondo, capelli, pelle e vestiti (posizione,
colore e vicini decidono insieme, con un elenco di correzioni a mano), poi ricompone: tinte prese dagli altri ritratti, busto di
un'altra persona, viso girato o un poco più lungo o stretto, occhiali, barba, orecchini, un impianto luminoso ogni tanto. L'originale
si sceglie per sesso, provenienza ed età; il busto per mestiere. Lo stesso originale serve al massimo sei volte, mai due nella stessa città.
Dalla 0.38.0 le tinte di pelle, capelli e stoffa stanno in `tints.py`, in scale dal buio alla luce: ogni zona del ritratto ne usa una sola,
così collo, viso e mani hanno sempre la stessa pelle. I 365 file pesano 422 kB e si caricano solo quando servono. Con un abbonamento PixelLab attivo si potrebbero generare ritratti del tutto nuovi:
una generazione ciascuno, con gli stessi prompt di `scripts/people-jobs.ts`.

**Le scene (0.38.0).** Strade e stanze passano da `client/src/pix.ts`, una tela di punti con due strati: la **materia** (il colore delle cose) e la
**luce** (di fondo, lampade, coni, ombre). La parte ferma si dipinge una volta, si moltiplica per la luce e si riduce alla tavolozza fissa di
256 colori; a ogni immagine si copia e sopra si muove il resto. Ogni punto fermo ricorda a che riga poggia l'oggetto che lo copre (`z`): così
una persona passa dietro un bancone o davanti, senza strati fatti a mano. Una scena si rifà solo quando cambiano larghezza, ora, meteo o luci.

- *Strade* (`street-art.ts`, `towns-art.ts`): stile dei palazzi, insegne, alberi e monumento dipendono dalla città; cielo e luci dall'ora di laggiù.
- *Stanze* (`room-kit.ts`, `rooms-a.ts`, `rooms-b.ts`): un corredo di mobili, lampade e schermi, e una funzione per mestiere. I posti (`spot`) si riempiono nell'ordine
  in cui sono scritti: prima chi lavora lì davvero, poi gente senza nome. A luci spente gira la ronda, e la torcia fa rivedere la materia sotto.
- *Regole*: niente parole da tradurre dentro le scene (solo numeri, sigle, nomi di città e scritte come EXIT); da 2 a 11 ms per immagine; un punto disegnato vale 2 punti dello schermo, 3 sopra i 1500.
- `node scripts/scenes.ts` le disegna senza browser: dopo una modifica conviene guardarle a 187 punti di larghezza (telefono) e a 460.

**Le figurine (0.39.0).** Prima la figurina aveva solo i colori del ritratto; ora ne ha i tratti. `scripts/faces/build.py` scrive in
`faces-data.ts`, accanto ai colori, sette lettere per abitante: capelli, vestito, barba, occhiali, cappello, segni (orecchini, luci,
tatuaggi) ed età. Le tabelle, ritratto per ritratto, stanno in `hints.py`. `client/src/figure.ts` le trasforma in una figura di 30×44 punti
(`paint(d, posa, fotogramma, corredo)`): dodici modi di portare i capelli (o di non averli), otto tipi di vestito più le divise, diciassette pose. `folk-art.ts` tiene in memoria i disegni già fatti
e ritagliati, così una strada piena costa quanto prima.

**Le scenette (0.39.0).** `street-life.ts` sceglie che cosa succede sul marciapiede da città, giorno, ora e tempo, e cambia ogni due ore.
È solo scena: non si tocca e non cambia il gioco. Le persone con un nome restano quelle della simulazione; chi suona o spazza è un passante.

**Le icone dei traguardi (0.39.0).** 4864 traguardi (4552 nella 0.60.0, 4244 nella 0.59.0, 3976 nella 0.58.0, 3712 nella 0.57.0, 3484 nella 0.56.0, 3324 nella 0.55.0, 3136 nella 0.54.0, 2996 nella 0.53.0, 2760 nella 0.52.0, 2540 nella 0.51.0, 2204 nella 0.50.0, 1992 nella 0.49.0, 1768 nella 0.48.0, 1732 nella 0.47.0, 1504 nella 0.46.0, 1336 nella 0.45.0, 1200 nella 0.44.0, 1052 nella 0.43.0, 964 nella 0.42.0, 912 nella 0.41.0, 888 nella 0.40.0, 860 prima) più 18 imprese, 48×48 punti, mostrate a 48 o 96. `scripts/badges/plan.py` dice che cosa si vede
in ognuna, partendo dal nome del grado (non dalla serie: quattro gradi, quattro soggetti); `things1..23.py` sono gli oggetti, `engine.py` luce,
contorno e cornici. La forma della cornice dice la categoria, il metallo il grado.
- Un foglio per categoria, 256 colori l'uno, caricato solo quando serve. `build.py` si ferma se due icone vengono uguali.
- Le scritte dentro le icone non si traducono: solo numeri, sigle e nomi propri.
- Una serie nuova vuole le sue quattro icone in `plan.py`: `scripts/smoke-art.ts` fallisce se ne manca una.
- Se il primo obiettivo è 1 serve anche il testo al singolare, in `shared/achievements-one.ts` («Abbatti un proxy.»), e in inglese.
- L'avviso di un traguardo porta il suo identificativo (`badge`), e l'icona la mette il client.

## Le stanze del gateway (0.35.0)

**Perché.** Difese, log del gateway, rivalsa e notifica d'intrusione esistevano, ma con tre giocatori quasi mai in linea insieme non scattavano mai: nessun abitante attaccava un giocatore. Serviva qualcuno che ci provasse, e qualcosa da decidere prima.

**Regole** (`shared/rooms.ts`, le stesse per server, schermo e simulatore). 3 file × 5 colonne, poi 3 porte. Ogni stanza costa 9 di allarme, più il modulo; una porta sbagliata 18; a 100 si è presi. Ci si sposta di una fila per volta; due sonde, una chiave che dimezza il rumore di una stanza. Punti: `5 + 3 × Difese`. L'unico vincolo sulla pianta è la **via più pulita** (l'allarme di chi sapesse già tutto e usasse bene la chiave): non può superare 80. Le prime versioni limitavano le trappole per colonna, ma una scacchiera di grate restava comunque impassabile; il vincolo sul risultato chiude tutti i casi insieme, ed è un numero che si può mostrare a chi dispone.

**Chi ci prova** (`server/rooms.ts`). I rivali rossi della rete, dopo la protezione dei nuovi (200 XP): ogni 7–15 ore, 22–26 dopo un furto, al massimo tre volte durante la stessa assenza. Bravura propria, più 0,05 per ogni volta che quel giocatore li ha presi (fino a 0,15); chi ha già provato è più probabile che torni. Derubato: 6% del conto, 600 CR al massimo. Preso: 250 CR più la bravura, 60 XP, indirizzo in rubrica. Il furto passa da `registerIncident` come ogni altro, ma la rivalsa e le righe dei log durano 24 ore invece di 40 minuti, e la strada usa solo relay che la vittima ha sulla mappa.

**Assalto di un giocatore.** Serve l'admin; `siphon` è rifiutato finché non si è passati, tranne con le stanze vuote. Al client arrivano solo i segnali della colonna davanti e ciò che si è già visto. La pianta è fotografata all'ingresso. I gateway degli abitanti cambiano disposizione ogni settimana.

**Misura** (`scripts/rooms-sim.ts`, 1.500 corse per riga; intrusi presi, fra bravura 0,3 e 0,7):

| Difese | Punti | Stanze vuote | Di serie | Studiata | Giocatore attento contro quella di serie |
|---|---|---|---|---|---|
| 1 | 8 | 0% | 9–13% | 19–42% | 3% |
| 2 | 11 | 0% | 21–27% | 48–59% | 14% |
| 3 | 14 | 0% | 20–36% | 55–72% | 20% |
| 5 | 20 | 0% | 31–49% | 67–90% | 56% |

«Studiata» è la migliore fra molte piante provate contro quel tipo di intruso: è un tetto, non la media di chi gioca.

## Blu più invitanti (0.34.0)

Tre iscritti, tutti rossi. Le cause trovate: il modulo d'iscrizione aveva il rosso già selezionato, e la guida lasciava i blu prima della caccia, cioè prima di quello che li distingue.

**La prima caccia** (`huntJob`, `plantHunt` in `server/game.ts`; passi in `shared/guide.ts`). Consegnato il primo turno, il blu trova in bacheca una caccia personale. Quando la accetta si scrivono sui nodi di `HUNT_PATH` le stesse righe che lascia ogni intrusione, a nome di un abitante rosso preso a caso; si consegna con le regole delle altre cacce. Differenze, solo qui: le righe non scadono finché serve e tornano a posto se qualcuno le cancella, l'indagine d'ufficio aspetta, un indirizzo sbagliato non fa perdere il contratto (ma il gioco dice che altrove lo farebbe). La guida sa a che punto si è dagli indirizzi segnati.

**Il taccuino** (`client/src/notes.ts`): gli ultimi otto indirizzi segnati, nel browser. Non sceglie la riga al posto di chi gioca: toglie solo la fatica di ricopiarla, che sul telefono era il vero ostacolo delle cacce.

**Premio di minoranza** (`shared/balance.ts`): `25% × (1 − pochi / tanti)`, arrotondato a 5, da due giocatori di differenza in su. Contano tutti gli iscritti umani non sospesi, e chi guarda esclude se stesso: con 3 rossi e 0 blu il primo blu legge +25% e, entrato, ha +25%; il secondo +15%. La 0.34.0 contava solo chi aveva 100 XP ed era passato negli ultimi 14 giorni, ma con tre iscritti il premio restava spento proprio quando serviva. Il rovescio: handle finti dall'altra parte lo alzano, fino al 25%; se la gente cresce si può tornare a contare gli attivi. Si applica alla consegna, non alle taglie pagate da altri giocatori. È diverso dai rinforzi dall'estero (`shared/law.ts`), che guardano i punti di guerra delle ultime 24 ore: i due possono sommarsi, fino al 50%. `/health` lo riporta, e la pagina d'iscrizione lo mostra.

## Il deck sul telefono (0.33.0)

Misurato con Chromium su tutte le 16 schede, durante una connessione (il caso con più barre), prima e dopo:

| | 390×780 prima | dopo | 360×640 prima | dopo |
|---|---|---|---|---|
| Altezza per il gioco | 506 px | 637 px | 326 px | 497 px |
| Intestazione | 136 px | 49 px | 176 px | 49 px |
| Comandi più bassi di 36 px | 214 su 384 | 0 | 215 su 380 | 0 |
| Schede che sbordano di lato | 3 | 0 | 3 | 0 |

Regole, sotto gli 860 pixel (in fondo a `styles.css`): ciò che serve sempre resta nell'intestazione, il resto nel menu; pulsanti alti almeno 40 pixel, 36 dove sono tanti e vicini; ogni griglia a colonna unica usa `minmax(0, 1fr)`, perché con `1fr` un contenuto lungo allarga la pagina; nessun testo sotto i 12 pixel, tranne le scritte della mappa. Se la linea cade, l'avviso esce dal menu e si vede.

## Colpi in squadra (0.32.0)

**Idea.** Il multiplayer era quasi tutto indiretto (log, mercato, territori). Qui tre persone fanno la stessa cosa nello stesso momento. A tenerle insieme è l'informazione divisa: a ogni giro tre vie, ciascuna con guardia, serratura e bottino, e ogni posto ne vede una sola. Il server manda a ciascuno soltanto la sua (`HeistPathView`).

**Un giro** (20 secondi, o tre dopo che tutti hanno scelto; `resolveRound`). Vale la via dello scasso. Varchi: 3, 2 o 1 secondo la serratura. Bottino: da 1 a 3, se chi ha i dati è lì. Allarme: base del grado (5, 6, 7) più uno a giro; sensore 18, guardia 40, dimezzati se la regia è lì; 7 per ognuno che è altrove. Mosse speciali, due a testa (tre con lo strumento a v3): diversivo (niente guardia), forza (+2 varchi, +7), svuota (bottino doppio, +7). A 100 si perde. Aperti i varchi (9, 13, 16) esce la maggioranza dei giocatori.

**Misura** (`scripts/heist-sim.ts`, 8.000 partite per riga):

| Squadra | Lavoretto | Colpo grosso | Impossibile |
|---|---|---|---|
| Si parlano, prudenti | 100% · 791 CR | 93% · 1.724 CR | 55% · 1.845 CR |
| Si parlano, restano sotto il 60% di allarme | 100% · 1.101 CR | 93% · 1.776 CR | 55% · 1.853 CR |
| Si parlano a metà | 100% · 842 CR | 89% · 1.707 CR | 46% · 1.581 CR |
| Ognuno per sé | 29% · 91 CR | 2% · 20 CR | 0% |

I crediti sono a testa, in media, contando le sconfitte. Un colpo dura uno o due minuti: per questo la paga piena torna ogni due ore (prima, un quarto). Ogni altro giocatore presente alza paga e XP di tutti del 20%.

**Abitanti.** Coprono i posti vuoti, segnalano quello che vedono (una volta su dieci sbagliano una via), seguono chi apre e aspettano un giocatore quasi fino alla fine del tempo. Prendono il posto di chi non sceglie per due giri o cade dalla linea; chi torna se lo riprende. Se nessun giocatore è più al suo posto la squadra si scioglie.

**Sul mondo.** Un lavoro riuscito è una gesta (`deed` «heist», 4 punti di territorio), un evento per l'organizzazione, una notizia con i nomi, punti di guerra e favore con gli abitanti che c'erano. Le partite stanno in memoria: un riavvio le perde, il riposo no.

## Mentre non c'eri (0.31.0)

**Il riassunto** (`server/away.ts`, regole in `shared/away.ts`). Quasi tutto ciò che capita a chi è scollegato arriva già per posta, quindi non serve un registro nuovo: all'uscita si fotografano conto, calore, fama e città della crew; al rientro, dopo almeno un'ora (`AWAY_MIN`), si confrontano, si ordinano le lettere nuove (`awayKind`: guai, persone, conti; il resto si tace) e si aggiungono fino a quattro notizie della Cronaca, prima quelle con l'handle dentro. Resta finché non lo si chiude; una seconda assenza lo allunga. Un arresto del servizio scatta la fotografia a chi è in linea.

**Le notifiche.** Web Push scritto con `node:crypto` (`server/webpush.ts`): cifratura RFC 8291, provata contro il vettore dello standard, e firma VAPID; la chiave nasce al primo uso e sta nel database. Scelte:
- solo per chi le attiva, per dispositivo, e solo mentre non è collegato; guai e persone di partenza, conti a richiesta;
- fra due dello stesso tipo almeno 10 minuti (guai), un'ora (persone), tre ore (conti); al più 6 al giorno; dalle 23 alle 8 dell'ora di chi gioca, niente;
- il testo dice che è successo qualcosa, non cosa: sta sulla schermata di blocco. Lo compone il server nella lingua del giocatore, perché il service worker non ha il catalogo;
- l'indirizzo del servizio lo manda il client, quindi il server parla solo con i servizi dei browser (`pushHostOk`): altrimenti chiunque gli farebbe chiamare un indirizzo della rete di casa;
- un dispositivo è di un handle solo; uscendo si toglie; un 404 o 410 lo cancella.

**Da verificare su un telefono vero.** `smoke-away` consegna a un finto servizio che decifra e controlla la firma, e Chromium mostra la notifica dal service worker; l'iscrizione ai servizi veri non si prova senza finestra. Nell'app Android (TWA) le notifiche passano dal permesso di Chrome: `enableNotifications` è spento.

## La guida (0.30.0)

**Perché.** Il 22 dicembre 2026 in produzione c'erano 3 iscritti e nessuno in linea: chi entrava trovava sedici schede e una lettera. Prima di altri sistemi serviva un modo di arrivare alla prima paga.

**Passi dedotti, non a copione.** `guideStep(stato, schermo)` in `shared/guide.ts` è una funzione pura: guarda contratto, rimbalzo, connessione, strumenti, archivio e log e dice il passo di adesso, con il selettore del comando da illuminare. Il server ricorda solo `Agent.guide` (`job`, `next`, `off`, e quale contratto). L'aiuto porta al posto giusto (apre una scheda, seleziona un nodo) ma non fa mai la mossa.

**Il nodo di prova.** È condiviso, e un rinforzo altrui (firewall a 2 o più per mezz'ora) bloccava un rosso nuovo con strumenti v1. Al collegamento, per chi è alla prima missione, `tidySchool` toglie spegnimento, allerta e patch altrui e ripristina il file. Il trace corre a × 0,35 e gli imprevisti non scattano. Vale solo su quel nodo e solo fino alla consegna.

**Schede.** `TAB_XP`: a 100 XP mercato, gateway, carriera, classifiche, feed; a 300 Cronaca, IRC, BBS; a 600 crew e persone; a 1000 laboratorio e affari. Una scheda che chiama (duello, menzione, intrusione) si vede comunque. Gli handle di prima della guida (`guide` assente) le hanno tutte. Schede viste e «Mostra tutte» stanno nel browser (`aether.tabs.<id>`).

**Prove.** `scripts/smoke-guide.ts` gioca rosso e blu obbedendo solo alla guida, dopo che altri hanno rovinato i due nodi. Fatto anche con Chromium toccando soltanto l'elemento illuminato: 390 e 1366 pixel, italiano e inglese.

## La linea (0.29.1)

**Differenze.** Un client che manda `delta: true` con `hello` o `auth` riceve lo stato intero una volta sola; poi messaggi `delta` con le voci dello stato cambiate, i nodi cambiati e quelli tolti. Il server tiene per ogni connessione l'ultimo testo mandato, voce per voce e nodo per nodo. Chi non lo chiede (i test, un client vecchio in cache) riceve lo stato intero come prima. I messaggi oltre 1 KB si comprimono.

| 50 giocatori, un'azione ogni 2 s | Prima | Dopo |
|---|---|---|
| Traffico verso ciascuno | 36 KB/s | 2,2 KB/s |
| 50 iscrizioni insieme | 5,9 s, a mondo fermo | 1,8 s, a mondo in moto |
| Memoria del server | 163 MB | 279 MB |

**Tenuta.** Fino alla 0.29.0 un messaggio `null`, un token che non era testo o un indirizzo come `/%ff` spegnevano il server, anche senza un account. Ora ogni messaggio e ogni richiesta hanno la loro rete; un errore nel battito o in un salvataggio si registra (al più una volta al minuto) e il mondo continua; un'eccezione sfuggita salva prima di chiudere. I parametri passano da `cleanParams` in `Game.act`. L'hash delle chiavi si calcola fuori dal filo principale. Un ping ogni 30 secondi toglie le connessioni morte; gli altri limiti sono in «Quando qualcosa si rompe, e quando qualcuno esagera».

**Prove.** `scripts/smoke-robust.ts` (rete) e `scripts/fuzz.ts` (motore: azioni lette dal codice, parametri veri e ostili, crediti mai negativi né frazionari).

## Due lingue nello stesso mondo (0.29.0)

**Requisito.** Chi gioca in italiano e chi gioca in inglese stanno nello stesso mondo, nello stesso momento. Quindi
la lingua è una proprietà di chi guarda, non del mondo: lo stato resta uno, e ogni testo si rende nella lingua del
giocatore che lo legge.

**Fase 1 (0.29.0): il client.** Il codice resta scritto in italiano. Il catalogo `client/src/i18n/en.json` va dalla frase
italiana a quella inglese: circa 5.800 frasi esatte e 1.800 modelli con parti variabili (`{0}`, `{1}`…, riordinabili), compresi i testi del server.
Il traduttore (`client/src/i18n.ts`) osserva il DOM con un `MutationObserver` e riscrive testi e attributi (`title`,
`placeholder`, `aria-label`, `alt`) quando React li scrive o li aggiorna. Regole:
- React scrive una frase con parti variabili in più nodi di testo vicini («ancora » + «3 h»). Per un elemento che
  contiene solo testo si cerca prima la frase intera (il modello «ancora {0}» → «{0} left»), poi i pezzi uno per uno.
  Di ogni nodo si ricorda l'originale scritto da React, perché a ogni aggiornamento la frase si ricompone.
- Un modello con la parte variabile in fondo che traduce già il primo pezzo da solo non si usa sulla frase intera:
  inghiottirebbe i pezzi seguenti.
- Le parti variabili si traducono a loro volta (una parola del gioco dentro una frase: «in allerta», «Banca»).
- Le desinenze attaccate a parte («contratt{i|o}») non si possono tradurre: nel codice le frasi si scrivono intere in
  ogni ramo (`n === 1 ? "1 sistema" : \`${n} sistemi\``).
- `data-i18n-skip` esclude ciò che scrivono i giocatori (IRC, messaggi e titoli dei BBS); i loro nomi restano com'erano (0.62.4); i campi di testo non si
  toccano, i loro placeholder sì. Le finestre di conferma e il canvas della mappa passano da `t()`.
- Numeri, date e orari seguono la lingua (`NUM_LOCALE` in `shared/rules.ts`: `it-IT` sul server, `en-GB` nel client in
  inglese).
- Il catalogo si carica solo in inglese, in un file a parte (circa 165 kB compressi), prima del primo disegno.

La lingua sta in `localStorage` (`aether.lang`, in mancanza quella del browser) e arriva al server con `hello` e
`auth`: il server la ricorda sull'agente (`Agent.lang`) per la fase 2. Il dev-log ha una versione inglese facoltativa per
voce (`en`), dalla 0.29.0.

Strumenti: `scripts/i18n-extract.ts` raccoglie dal sorgente (parser di Rolldown) testi JSX, attributi leggibili,
stringhe, modelli dalle template string e dagli elementi di solo testo; `scripts/i18n-merge.ts` unisce traduzioni nuove
controllando i segnaposto; `scripts/i18n-crawl.ts` gira il gioco in inglese con Chromium (un rosso e un blu, ogni scheda
e sottoscheda, una connessione) e raccoglie ciò che a schermo resta in italiano.

**Fase 2 e 3 (0.29.0): i testi del server.** All'inizio il piano era far comporre al server ogni messaggio nella lingua
del destinatario (fase 2) e generare in due lingue i testi del mondo (fase 3). Serviva toccare duemila punti del server,
e i testi che leggono tutti (Cronaca, abitanti, contratti in bacheca) avrebbero avuto bisogno di due versioni. Si è
scelta la stessa strada della fase 1: il server continua a scrivere in italiano, e lo stesso catalogo contiene anche i
modelli ricavati dalle template string di `server/` (posta, notifiche, errori, contratti, Cronaca, abitanti, BBS, nodi).
Il mondo resta uno solo, e la lingua resta di chi guarda. In più, per questi testi il traduttore:
- divide un testo che non trova intero prima a righe, poi a periodi (la posta e le notizie sono pezzi messi insieme);
- non lascia che una parte variabile scavalchi un a capo o la fine di un periodo;
- traduce una frase presa da un elenco anche quando il server la mette in maiuscolo («Un ex dipendente»);
- riscrive all'inglese i numeri dentro le parti variabili (1.500 CR → 1,500 CR), ma non gli indirizzi IP;
- ricorda le traduzioni già fatte (fino a ventimila), perché i modelli sono qualche migliaio.

Restano fuori l'IRC (una chat: ognuno scrive nella sua lingua, e i bot parlano italiano) e, naturalmente, ciò che
scrivono i giocatori. `Agent.lang` resta sul server, per quello che un giorno vorrà sapere la lingua di un handle.

## Operazioni lunghe (0.27.0)

`server/longops.ts`, regole in `shared/longops.ts`. Al più 2 operazioni per giocatore; ogni 6 ore (sul battito del mondo) ciascuna dà un esito e rischia di saltare.
- *Talpa* (rossi, 1.500 CR, 5 giorni): un dipendente con fascicolo aperto e debiti oltre 3.000 CR. Esiti: password dell'operatore (30%), mezza password di root (25%), copia di un file in chiaro del datore di lavoro, con contenuto al 35% (25%), il suo badge da operatore per 24 ore (20%). Scoperta con probabilità 0,05 + paura/1000 (al più 0,15; con 0,1 + paura/500 la simulazione ne scopriva 6 su 8 in cinque giorni, e una talpa rendeva meno di quanto costa): licenziamento (`citizens.fire`), Cronaca, calore +15. Se nel frattempo cambia lavoro l'operazione si chiude.
- *Sotto copertura* (blu, 1.500 CR, 3 giorni, in una banda rossa di abitanti): a ogni giro un membro, un bersaglio (in allerta 4 ore, sulla mappa del blu), al 25% il nome alla Guardia (`Game.lifeHeat` +60); scoperto all'8%: favore −20 con tutta la banda, calore +10.

## Bottino con un contenuto (0.26.0)

`server/leaks.ts`, regole in `shared/leaks.ts`. Quando un file entra nell'archivio (`t:copy`, `z:dossier`) può ricevere un contenuto, che viaggia con il file (anche al mercato nero): *progetto* (laboratori, aziende, militari, valore ≥ 4, 50%) o *prova di scandalo* (uffici pubblici, polizia, banche, aziende, cliniche, valore ≥ 4, 35%; gli allegati compromettenti della posta interna sempre).
- Progetto al concorrente (il primo della lista dei concorrenti): 600 + 450 × grado CR; vittima −(800 + 300 × grado) di cassa e −5 di reputazione, concorrente +3; la vittima sospetta del concorrente (`orgs.blame`, alla quinta volta guerra commerciale).
- Scandalo a un giornale (la testata più vicina): 250 + 100 × grado CR, fama +8, etica +4; vittima reputazione −15, paura +10; se è polizia o ufficio pubblico, fiducia nella Guardia −6.
- Ricatto: 900 + 550 × grado CR pagati dalla vittima, etica −8; al 30% va alla polizia (calore +20, capo d'accusa).

## Territori (0.25.0)

`server/turf.ts`, regole in `shared/turf.ts`. Punti di presenza per città: dalle imprese dei giocatori (accesso admin 2, copia 1, bonifico e libro mastro 1, spegnimento, blackout e sabotaggio da malware 3, presidio e patch 2, bonifica antivirus e allerta 1) alla loro crew; da ogni evento di un abitante di una banda (`Game.orgEvent`: le bande rosse per i colpi, quella blu per le difese) 2 alla sua banda. Mezza vita 72 ore. Una città è di chi ha almeno 10 punti e almeno 1,25 volte la seconda; se la seconda ha almeno 5 punti ed è più vicina, è contesa. Cambi di mano e contese in Cronaca (al più una notizia ogni 6 ore per città).
Gli abitanti di una banda scelgono il bersaglio fra quelli possibili in una delle tre città più forti della banda con probabilità 0,6, così le città si tengono anche senza giocatori. Vantaggi: rossi della crew trace × 0,9 sui sistemi della città (`Game.turfTrace`); blu (solo crew di giocatori) indagini × 0,85 (`Game.lifeSweep`); pedaggio di 40 CR per relay attraversato in una città di un'altra crew di giocatori, alla cassa di quella crew (`Game.onConnect`). Le bande degli abitanti tengono città ma non incassano.

## Nemesi e favori (0.24.0)

`server/nemesis.ts`, regole in `shared/nemesis.ts`. Ogni indagine aperta su una sessione di un rosso che ha toccato qualcosa (`Game.registerIncident`) dà 1 traccia (2 se grave) a un abitante blu (quello che lo segue già, o uno a caso); a 5 diventa nemesi. Mosse ogni 3-6 ore, solo da sveglio: livello 1 allerta di 3 ore su tutti i nodi dell'organizzazione più colpita; 2 un'esca in bacheca (contratto personale che paga una volta e mezza più 600 CR: entrarci da admin vale calore +20 e l'indirizzo a tutti i blu); 3 una segnalazione (capo d'accusa, calore +10); dal livello 3 una mossa a caso. Fine: calore sotto 15 per 24 ore (si stufa), arresto (chiude il caso), depistaggio (1.200 CR, 60%: mossa rimandata di 12 ore, livello −1), corruzione (4.000 CR, 40%: caso chiuso, etica −5; altrimenti calore +20 e capo d'accusa).
Favori: abitanti svegli della tua parte con favore ≥ 20, 3% a battito, al più uno ogni 12 ore; contratto personale (`ownerId`) di 12 ore. Fatto: favore +12 e un numero nascosto (o 800 CR); mancato: favore −8.

## Effetto domino (0.23.0)

`server/domino.ts`, regole in `shared/domino.ts`. Ogni organizzazione ha per fornitore la più vicina di ogni tipo che le serve (nella sua regione, se c'è): banche telefonia e reti; aziende telefonia, banche e reti; negozi banche e aziende; laboratori reti e banche; cliniche reti e laboratori; testate e polizia telefonia; uffici pubblici telefonia e reti; università reti; telefonia reti. Si ricalcola ogni ora (i traslochi la cambiano). Un sabotaggio a un fornitore (o un'infezione su una rete o una compagnia telefonica, al 40%) mette in disservizio per 6 ore i clienti: cassa −(200 + 150 × grado), morale −5, reputazione −2, trace × 1,15 sui loro sistemi; un cliente che è a sua volta fornitore propaga al 50% (un anello in più). Una notizia in Cronaca, un contratto rosso sul cliente (paga +600 + 250 × grado, scade con il disservizio) e uno blu sul fornitore (presidio e patch).

### Misura del mondo da solo (26 novembre 2026)

`scripts/world-sim.ts`: tutto il server in memoria, nessun giocatore, orologio accelerato (un battito ogni 45 secondi simulati).

| Cosa | Prima delle correzioni | Dopo |
|---|---|---|
| Abitanti finiti in custodia | 0 in più giorni (il calore scendeva di 32 punti l'ora) | circa uno ogni giorno e mezzo (raffreddamento a 0,15 a battito) |
| Retate | quasi sempre in corso, a regime (contavano gli arresti degli handle di sfondo) | solo per arresti di giocatori e abitanti in custodia, con 48 ore di pausa |
| Sabotaggi degli abitanti | mai | uno ogni due giorni circa (5% per chi cerca vendetta o fama, 1,5% gli altri) |
| Fiducia nella Guardia | 56-64, nessuno scandalo | uguale: senza giocatori non si muove, ed è voluto |
| Aiuto da fuori | — | qualche ora ogni tanto, quando il rapporto dei punti guerra delle 24 ore scende sotto 0,6 |
| Informazioni, un giorno al massimo | stima 12.000 CR | misurato fra 6.900 e 8.500 CR (Mediatore 8 password, bancarella 5) |
| Territori delle bande, 7 giorni | nessuna città tenuta (colpi sparsi su 69 città) | 5 città tenute da 3 bande, 10 cambi di mano: le bande tornano di preferenza (60%) nelle loro tre città più forti (`Game.lifeTarget`) |
| Effetti domino, 7 giorni | — | 2, dai sabotaggi degli abitanti |
| Bottino con un contenuto, file di valore 6 | — | ricettatore circa 810 CR; usarlo rende 1.050-2.400 CR alla concorrenza (grado 1-4), 1.015-2.170 attesi con un ricatto, 350-650 più fama da un giornale |
| Talpe, 4 giocatori con 2 talpe ciascuno, 5 giorni | 6 scoperte su 8, file per 5.600 CR contro 16.000 spesi | rischio abbassato: 5 scoperte su 8, 11 file per 6.700 CR (4 con un contenuto), 131 lettere fra password, badge e avvisi; prezzo da 2.000 a 1.500 CR |
| Favori, stessi giocatori con 3 abitanti amici | — | 25 chiesti in 5 giorni (circa uno al giorno a testa), paga media 925 CR più il regalo |

## Imprevisti (0.22.0)

**Quando** (`server/surprises.ts`, regole in `shared/surprises.ts`). Ogni sessione viva di un giocatore, dopo 12 secondi dal collegamento, ogni 8 secondi ha il 6% di probabilità di un imprevisto, al più uno per sessione (circa una sessione su tre lunga un minuto, una su due lunga due minuti). Si sceglie fra quelli possibili in quel momento, con un peso:

| Imprevisto | Possibile se | Peso |
|---|---|---|
| L'amministratore è in linea | rossi, organizzazione con amministratore, in orario d'ufficio (ora del nodo) | 3 |
| Controllo a campione | rossi, organizzazione, notte nel fuso del nodo | 3 |
| Non sei solo | organizzazione; con un giocatore sullo stesso nodo, oppure un abitante rosso sveglio | 4 se c'è un giocatore, altrimenti 2 |
| Riavvio programmato | qualunque nodo che non sia gateway o relay | 1 |
| Linea disturbata | blackout nella regione, città al buio o rimbalzo di 6 nodi o più | 2 |
| Il file chiama casa | copia di un file da un'organizzazione con paura ≥ 20: 25% a copia, anche dopo un altro imprevisto | — |

**Scelte ed esiti.** 20 secondi per scegliere (12 per il segnalatore), poi decide il caso con la scelta indicata.
- *Amministratore*: bluff con probabilità 0,45 + 0,25 se conosci l'amministratore (è fra i tuoi contatti) + 0,15 da operatore + 0,15 se è in ferie (risponde il sostituto) − calore/200, fra 0,1 e 0,9; riuscito, trace fermo 15 secondi; fallito, trace +25% del totale, allerta 30 minuti, riga nel log. Restare zitti: metà delle volte se ne va, metà chiude la sessione (allerta, calore +8).
- *Riavvio*: dopo 30 secondi la linea cade. «Finisci in fretta»: strumenti × 1,4 fino ad allora. «Rimanda» (solo admin): riga «shutdown -c» nel log, 30% di allerta.
- *Altro intruso*: «Seguilo» insegna il gateway di un giocatore, o il prossimo bersaglio di un abitante (30% che se ne accorga: favore −5); «Chiudigli la porta» (admin) butta fuori il giocatore (calore +5), o costa all'abitante favore e calore; ignorarlo vale trace × 1,2 per un minuto. I blu possono tracciarlo: indirizzo in rubrica e contro-trace × 1,5 per 20 secondi, o calore +40 all'abitante (`Game.lifeHeat`).
- *Controllo a campione*: fermarsi ferma strumenti e trace 12 secondi; continuare ha il 40% di trace × 1,5 per 20 secondi; con un Log Deleter v2 il trace va × 0,9 per 30 secondi.
- *Linea disturbata*: rallentare dimezza copie e caricamenti per 40 secondi; tenere duro fa cadere la linea una volta su tre.
- *Segnalatore*: staccare lo ferma al 70%; rimbalzarlo serve le chiavi di un relay del rimbalzo; lasciarlo correre vale calore +15 e il gateway nella rubrica di tutti i blu.

Effetti sugli strumenti e sul trace con due hook (`Game.twistTrace`, `Game.twistSpeed`). Nei test veloci (`AETHER_FAST`) gli imprevisti spontanei sono spenti, perché un amministratore a caso renderebbe instabili gli altri test; il test `smoke-surprises` li accende.

## Cicatrici e mercato nero (0.21.0)

**0-day che invecchiano** (`server/blackmarket.ts`, regole in `shared/blackmarket.ts`). Otto exploit tecnici (0-day Proxy, Firewall e Monitor, Loop di telecamera, Scrubber, Chiave scheletro, Rompighiaccio, Scatola nera) hanno una notorietà: +1 a ogni uso riuscito e a ogni tentativo fallito, mezza vita 72 ore. Freschezza = 1 / (1 + usi/6). Prima dell'uso, su un sistema di grado *g*, la falla è già chiusa con probabilità (1 − freschezza) × (0,4 + 0,15 *g*), al più 85%: l'exploit si consuma senza effetto e lascia nel log una riga «exploit attempt blocked» con l'origine (`Game.exploitTry`). Il ricettatore paga un exploit × (0,4 + 0,6 × freschezza). Gli abitanti ne usano uno a caso con probabilità 0,3% a battito (circa uno al giorno ciascuno, a regime freschezza intorno a 0,65).

**Retate.** Punti arresto in 24 ore: 2 per un handle (`Game.arrest`), 1 per un abitante (`Game.lifeBust`); a 4 scatta una retata, e scatta comunque con lo stato d'emergenza (`Game.onEmergency`). Dura 72 ore con un peso *k* che scende da 1 a 0: moduli base del Laboratorio × (1 + 2*k*), exploit, chip e gadget dal ricettatore × (1 + 0,6*k*), attività degli abitanti rossi × (1 − 0,4*k*), e gli 0-day degli abitanti calano allo stesso modo. Notizia in Cronaca e lettera ai rossi; una sola retata alla volta.

**Cicatrici** (`server/scars.ts`, regole in `shared/scars.ts`). Ogni sabotaggio (`Game.orgEvent`) segna il nodo per 72 ore (quattro bruciature sulla mappa, che sbiadiscono) e lo mette in allerta per 24 ore. Un sabotaggio a un nodo `util` lascia al buio la sua città per 6 ore: alone scuro sulla mappa e trace × 1,3 su tutti i sistemi della città (`Game.orgWatch`).

**Traslochi.** Per aziende, banche, laboratori, telefoni, giornali, cliniche e negozi generati: colpi in 7 giorni, sabotaggio 3 e furto 1; a 9 l'organizzazione cambia città (una qualunque di `WORLD_CITIES`), indirizzo IP e password (`Game.react`), al più una volta ogni 14 giorni. La traccia dalla vecchia sede resta sulla mappa 72 ore. Il caricamento del mondo riprende posizione e città dal contenuto, quindi il modulo riapplica i traslochi all'avvio (verificato con un riavvio). I contratti già in bacheca restano sullo stesso nodo; le password in vendita come informazione bruciano.

## Leggi e contrappesi (0.20.0)

**Fiducia nella Guardia** (`server/law.ts`, regole in `shared/law.ts`). Un numero da 0 a 100, 60 all'inizio, che torna verso 60 di 1,5 punti l'ora. Si muove con fatti veri; i sistemi governativi (`gov`) contano la metà di quelli della Guardia (`law`):

| Fatto | Fiducia |
|---|---|
| furto in un sistema della Guardia (gesta «furto» di giocatori e abitanti, `Game.orgEvent`) | −4 |
| sabotaggio | −8 |
| infezione | −2 |
| intrusione | −1 |
| difesa (patch, ronde, presidi) | +1 |
| handle arrestato (`Game.arrest`) | +3 |
| abitante finito in custodia | +1 |
| fascicolo di polizia venduto al ricettatore (`Game.fenceSold`, che ora riceve anche chi vende) | −3 |
| soffiata alla Guardia | +2 |
| azienda avvisata delle sue password | +1 |

Effetti su `Game.num`: da 80 in su indagini più rapide del 10% (`sweepMult` × 0,9); fino a 35 più lente del 15%; sotto 25 scoppia lo **scandalo**: 12 ore con indagini × 1,5, custodia × 0,7, cauzione × 0,7, stato d'emergenza chiuso e bloccato, fiducia ferma; finito lo scandalo riparte da 45. Chi ha fatto scendere la fiducia nelle 24 ore prima riceve una lettera e il traguardo. Tutti gli eventi delle organizzazioni, anche quelli dei giocatori, ora passano da `Game.orgEvent` perché altri moduli possano ascoltarli.

**Aiuto da fuori.** Ogni ora il modulo fotografa i punti guerra (`meta.war`); confronta gli ultimi con quelli di 24 ore prima. Se una parte ne ha fatti almeno 40 e l'altra meno del 60% di quelli, la seconda riceve aiuto per 6 ore, rinnovato a ogni controllo finché la condizione resta: contratti generati pagati il 20% in più (`Game.priced`), abitanti della parte 1,6 volte più attivi (`Game.lifeRally`); in più ai blu indagini più rapide (`sweepMult` × 0,85), ai rossi 0,25 punti di calore in meno a battito (circa 20 l'ora, oltre ai 120 normali). Notizia in Cronaca e lettera ai giocatori della parte. Con pochi giocatori conta soprattutto per gli abitanti: quando i rossi dominano, la Guardia indaga più in fretta anche se nessun blu è collegato.

Le due bilance si parlano: lo scandalo arriva più facilmente quando i rossi colpiscono la Guardia, e l'aiuto ai blu arriva quando i rossi dominano; entrambe tornano al normale da sole.

## Informazioni come merce (0.19.0)

**Che cosa si vende** (`server/intel.ts`, regole in `shared/intel.ts`). Cinque tipi, tutti verificati dal server, che conosce il contenuto vero: nessuna truffa possibile, ma informazioni che scadono.

| Tipo | Da dove viene | Quando brucia | Valore base |
|---|---|---|---|
| Password di root | un accesso admin (`Game.deed` «admin», escluso un gateway): il modulo salva la password com'era | quando l'azienda la cambia (`Game.react`, dopo un'intrusione con danni, o una segnalazione) | 200 + 300 × grado |
| Indirizzo di un gateway | la rubrica (`known` con un handle) | quando l'handle cambia indirizzo | 300 + 2 × fama (max 1.500) + 300 × mandato |
| Numero nascosto | `discovered` (War Dialer) | mai; vale meno per ogni giocatore che lo conosce | 250 + 200 × grado |
| Mappa di rete interna | la mappatura dal nodo davanti («z:pivot») | dopo 24 ore | 500 + 300 × grado |
| Fascicolo | un'indagine sulla persona | mai | 150, più 250 per debiti oltre 3.000, 200 per una relazione, 150 per un licenziamento, 200 se amministra un sistema |

Ogni copia venduta (al Mediatore, in bancarella, a un abitante) moltiplica il valore per 0,8.

**Canali.**
- *Mediatore*: paga il 60% del valore, subito; solo informazioni scoperte da sé (non comprate), una volta a settimana per ciascuna, al più 8 al giorno. Al 10% è sorvegliato: calore +12.
- *Bancarella*: prezzo libero fra 50 e 20.000 CR, 24 ore, al più 6 annunci, commissione 10%. Più compratori per annuncio, uno per handle. L'acquisto è verificato al momento: un annuncio bruciato sparisce. Chi compra una password o un numero la può rivendere (non al Mediatore); una mappa comprata dà 6 ore di accesso diretto alla macchina interna (`Game.canReach`) e non si rivende.
- *Segnalazione all'azienda*: solo password di organizzazioni generate (quelle che cambiano password). Paga il 50% del valore base (65% ai blu), etica +4, una volta al giorno per azienda; la password cambia per tutti e gli annunci bruciano. In Cronaca.
- *Soffiata alla Guardia*: indirizzo di un giocatore con mandato o calore ≥ 30, una volta al giorno per bersaglio. Paga 200 + 400 × mandato + 4 × calore; etica −8 ai rossi. Tutti i blu imparano l'indirizzo; il bersaglio riceve un avvertimento, con il nome del venditore al 20%. In Cronaca.

**Abitanti.** Ogni 3 ore riempiono la bancarella fino a 4 annunci veri (password di organizzazioni di grado 1-3, mappe, numeri nascosti, fascicoli succosi) a 1,15-1,5 volte il valore. Comprano dai giocatori password, numeri e fascicoli se il prezzo non supera 1,3 volte il valore corrente: 4% a battito per annuncio, al più 3 abitanti per annuncio e 5 acquisti al giorno per venditore. Chi compra una password la usa subito (`Game.lifeBuy`): righe vere nei log, intrusione per l'organizzazione, notizia in Cronaca, lettera al venditore.

**Reddito.** Al più 8 vendite al Mediatore (password di grado 3: ~660 CR l'una) e 5 agli abitanti (~1.290 nette) al giorno: circa 12.000 CR al giorno nel caso migliore, meno di mezz'ora di contratti. Il valore vero è altrove: vendere ad altri giocatori e usare quello che si compra. Rivendere roba comprata dagli abitanti è sempre in perdita (si compra a 1,15 volte il valore, si rivende al più a 1,3 × 0,8 meno la commissione).

## Il BBS del giocatore (0.18.0)

**Dove.** Nello stesso motore dei BBS di serie (`server/bbs.ts`): la scheda del giocatore (`state.owned`, id `u-<agente>`) diventa una definizione come le altre al momento della lettura, quindi chiamata a tempo, livelli, bacheche, porte e area file non hanno codice a parte. Uno per giocatore, 4.000 CR.

**Testi liberi letti da altri.** Nome 28 caratteri, sottotitolo 80, regole 300, insegna 10 righe × 64 colonne; caratteri di controllo tolti. Nome unico fra tutti i BBS. Moderazione: `admin.bbsList`, `admin.bbsReset` (azzera i testi), `admin.bbsClose` (chiude con lettera al sysop); finiscono nel registro. I messaggi singoli li rimuove lo staff dalla bacheca, come sui BBS di serie.

**Area file.** Niente pacchetti del giorno (sarebbe una fonte di exploit per ogni BBS aperto): solo il materiale caricato dagli utenti (ultimi 12). Chi carica perde il file e prende credito in KB come altrove; il sysop riceve una copia a metà valore (dagli abitanti al più tre al giorno); chi scarica prende un'altra copia a metà valore, una per file. Le copie hanno un identificativo proprio, quindi il ricettatore le paga una volta per giocatore, alla metà.

**Fama e abitanti.** +1 per visitatore diverso al giorno (giocatori e abitanti). Un abitante che chiama un BBS ha il 35% di provarne uno dei giocatori della sua parte, scelto in proporzione a fama + 3; lì carica un file (20%) o scrive al sysop (12%, al più due lettere al giorno, con un indirizzo nuovo o mezza password vera).

**Rischi.** Calore: +4 per file caricato da un giocatore, +3 da un abitante, +35 per segnalazione di un blu (una al giorno per blu), −0,05 a battito. A 100: sigilli per 6 ore, sessioni chiuse, fama ×0,7, calore a 30. Sfregio: chi è admin sul gateway del sysop può riscrivere l'insegna per 12 ore (fama −10); il sysop la ripristina gratis.

Scelte rispetto alla proposta: niente lettura della posta privata fra giocatori; le «lettere al sysop» arrivano solo dagli abitanti.

## Commissioni, ricettatore, aperture (0.17.0)

**Commissioni** (`shared/jobs.ts`, `Game.postJob`). Un contratto scritto da un giocatore: obiettivo (un'impresa registrata in `Game.deed` su quel nodo) e condizioni. «Di notte» e «in orario d'ufficio» sono un campo `when` dell'obiettivo, controllato sull'ora del nodo nel momento dell'impresa (`Game.whenOk`); «senza tracce» aggiunge l'obiettivo `ghostexit`; «fretta» mette un limite di 30 minuti; «esperti» un minimo di 1.500 XP. Paga minima 800 CR × (1 + 0,35 a condizione); ricompensa e 5% di commissione in deposito come per le taglie.

**Ricettatore** (`server/fence.ts`, `shared/fence.ts`). Ogni categoria di merce (tipo di nodo d'origine, o exploit, chip, gadget) ha un'offerta che decade con mezza vita di 6 ore verso un livello «normale» del giorno (da 0 a 6, la metà delle volte 3); moltiplicatore 1,25 − 0,08 × offerta, fra 0,45 e 1,25; la richiesta del giorno vale ×1,5. Ogni vendita aggiunge 1, ogni furto di un abitante 0,5. Prima di questa versione l'offerta tendeva a zero e a mercato fermo ogni merce valeva il 25% in più: ora a riposo la maggior parte vale ×1.

**Aperture** (`server/startups.ts`, testi in `server/startups-text.ts`). Al più una ogni 3 ore, al più 16 vive; a ogni battito la probabilità è 0,4% + 0,4% per disoccupato (fino a 6). Il fondatore è un disoccupato (amministratore del nodo nuovo), con fino a due licenziati; difese proxy 0-1, firewall 1, monitor 1, password da dizionario, cassa 2.500 CR. I nodi nuovi sono documenti come gli altri e sopravvivono ai riavvii. Quando un'organizzazione viene comprata (`Game.orgAcquired`), metà del personale non amministratore viene licenziata.

### Misura del reddito (25 novembre 2026)

`scripts/economy.ts` (contratti) e `scripts/sandbox-economy.ts` (fonti nuove), motore in memoria:

| Fonte | Resa |
|---|---|
| Contratti giocati attivamente, rossi | 33.000-76.000 CR/ora (modello ideale: un contratto dopo l'altro, senza errori) |
| Ricettazione nel gioco libero | 10.000-30.000 CR/ora |
| Copertura al livello massimo, due dipendenti | 1.680 CR/ora d'apertura, circa 16.800 al giorno |
| Botnet: worm v3 al completo su nodi di grado 2 | 11.520 CR/ora |
| Creature del Laboratorio | al più 5.120 CR/ora, e nello stesso tetto dei worm: insieme non superano 11.520 |
| Borsa da insider, 100 titoli allo scoperto | 1 sabotaggio: ~830 CR attesi · 2: ~2.040 · 3: ~3.450 (vigilanza al 35%) |

Conclusione: le fonti passive messe insieme (botnet al tetto più copertura) valgono circa 13.000 CR l'ora, un quinto o un terzo dei contratti giocati; la Borsa da insider rende meno di un contratto per lo stesso tempo. Correzioni fatte in base a questa misura: tetto unico per worm e creature, vigilanza di Borsa al 35% con sequestro e calore, scoperto da 200 a 100 titoli, mercato del ricettatore che torna verso il normale invece che verso la scarsità. Non misurato: il ricettatore con la richiesta del giorno sfruttata a ripetizione (ogni vendita abbassa il moltiplicatore dell'8%, quindi si esaurisce in poche vendite).

## Sandbox (0.12.0 - 0.16.0)

Principio: **niente evento a copione**. Ogni modulo tiene uno stato, lo fa cambiare da quello che succede davvero (le gesta dei giocatori via `Game.deed`, quelle degli abitanti via `Game.orgEvent`) e reagisce a soglie. Il racconto (Cronaca, feed, chat, BBS) legge quello stato, non lo inventa.

**Organizzazioni** (`server/orgs.ts`, documento `world/state`). Cassa, reputazione, morale, paura; due concorrenti (i più vicini dello stesso tipo). Ogni battito ne passa un quinto: incasso in orario d'apertura, costi fissi, decadimento della paura. Reazioni: difese comprate a paura ≥ 60 se la cassa regge (al massimo due scatti sopra quelle di serie, e mai oltre 9 in tutto) e lasciate scadere dopo 48 ore di calma; turno di notte tagliato in rosso; sciopero col morale sotto 20; crisi sotto −75% della cassa iniziale e, dopo 12 ore, acquisizione (nessun nodo sparisce). Sospetti a ogni furto (40%), accusa pubblica a 3, guerra commerciale di sei ore a 5, con un contratto rosso e uno blu ogni 40 minuti. Stato d'emergenza a 45 intrusioni in 24 ore (indagini ×0,7, custodia ×1,3 per 12 ore, applicati avvolgendo `Game.num`); allerta virus di tre ore con 8 sistemi infetti in una regione.

**Attenzione al bilanciamento:** le difese dei nodi ora cambiano da sole. I contratti già in bacheca su un nodo che si rafforza diventano più difficili senza che la paga cambi.

**Persone** (`server/citizens.ts`). Dove si trova una persona è calcolato dall'orologio, non salvato. Stato salvato: debiti, lealtà, licenziamento, avvisi. Si conoscono leggendo un organico (o usandone le credenziali). Azioni: indagine 300 CR; badge da chi ha più di 3.000 CR di debiti (800 + 20% del debito, 24 ore da operatore; chi è leale o avvisato rifiuta e alza il calore); fonte fra i licenziati (500 CR: utenza operatore e mezza password di root per posta); ricatto a chi ha una relazione (500-1.400 CR, 20% di denuncia); per i blu la messa in guardia (48 ore di immunità, badge annullati).

**Abitanti** (`server/life.ts`). Ambizione con avanzamento per impresa; favore per giocatore da −100 a 100 (regalo +8, risposta a una sua discussione +4, crew ×1,5, −3% al giorno). Sopra 30 soffiate vere ogni tre ore al massimo; sopra 45 prestito, sopra 60 alibi. Sotto −40 fanno il tuo nome. Quattro crew fisse con punteggio che decade del 30% al giorno.

**Borsa** (`server/stocks.ts`). Valore equo = funzione dello stato dell'organizzazione; il prezzo lo insegue del 12% a battito con ±1% di rumore, solo a mercato aperto. Scoperto con margine del 50%. Il contatore `stock:insider` scatta quando si guadagna su un titolo toccato nelle due ore prima: è voluto, non un abuso.

**Copertura** (`server/fronts.ts`). 5/9/14 CR a battito in orario d'apertura, tetto di cassa 1.500/3.500/7.000: un giorno di assenza rende al massimo un tetto.

Il reddito combinato di copertura, Borsa da insider e creature è misurato nella 0.17 (sezione «Misura del reddito»). Resta da guardare nelle partite vere la frequenza di difese comprate e di guerre commerciali con pochi giocatori: con due soli giocatori e trenta abitanti quasi tutta la pressione viene dagli abitanti.

Quanto restava della proposta (contratti dei giocatori con condizioni, prezzi del ricettatore legati all'offerta, organizzazioni che aprono da zero, BBS del giocatore) è arrivato con la 0.17 e la 0.18.

## Il mondo vive: orologio e popolazione (0.11.0)

**Orologio** (`shared/clock.ts`). Nessun tempo di gioco accelerato: ora vera, fuso dalla longitudine del nodo. Fasce: notte 22-6, alba 6-8, mattina 8-12:30, pranzo 12:30-14, pomeriggio 14-18, sera 18-22. Orari: «ufficio» (aziende, banche, enti, scuole, laboratori: lun-ven 8-18), «negozio» (lun-sab 9-20), «sempre» (polizia, ospedali, militari, giornali, telefoni, reti). L'ombra sulla mappa è la stessa funzione, con un'ora e mezza di crepuscolo.

**Cosa cambia** (`server/life.ts`, agganci `life*` nel motore):
- login con credenziali di un dipendente in orario d'ufficio: non avvia il monitor (prima lo avviava sempre);
- centralino/voce: solo a ufficio aperto e non in pausa pranzo;
- sorveglianza: ×1,15 in pausa pranzo, ×1,2 nel fine settimana di giorno (la notte ×1,3 c'era già);
- indagini: ×1,5 più lente se l'ufficio è chiuso;
- casse dei negozi: ×1,5 la sera, ×0,6 al mattino;
- War Dialer: +1 nodo se la regione è al buio.

**Popolazione.** Trenta personaggi (`server/life-text.ts`) con fuso, ore di veglia, schieramento e BBS frequentati; stato salvato in `life/state` (calore, crediti, custodia, ultima impresa). A ogni battito chi è sveglio ha l'1,2% di agire (il doppio se è al verde) e il 2% di chiamare un BBS. I rossi colpiscono nodi di grado basso dove è notte: scrivono righe vere nei log, alzano l'attività del nodo, a volte mettono in giro un ceppo; il calore sale e a 100 finiscono in custodia per 2-6 ore. I blu tolgono ceppi selvatici o mettono un nodo in allerta per dieci minuti. A mezzanotte UTC la bolletta.

**Racconto.** Ogni impresa finisce in una coda che la chat pesca per prima; i BBS ricevono chiamate, frasi sul muro, risposte e discussioni con i segnaposto riempiti dal mondo ({org}, {city}, {ora}, {virus}, {chi}); le notizie d'agenzia seguono l'ora del posto di cui parlano.

**Nei test** il mondo è fermo «di giorno» (`clockForce`), così nessun test dipende dall'ora in cui gira.

Non misurato: quanto il login silenzioso di giorno accorcia i contratti, e quanto disturbano i giocatori le allerte e i ceppi messi in giro dagli abitanti. Tutta la popolazione si spegne con l'impostazione «Handle NPC attivi».

## Warez, malware e antivirus (0.10.0)

Tre sistemi che si tengono (`server/malware.ts`, regole in `shared/malware.ts`, azione `mw {cmd,…}`).

**Warez.** Quattro pacchetti al giorno per BBS, derivati dal giorno; 40 KB di credito, una volta al giorno ciascuno, da «validato». Probabilità d'infezione fra 10% e 45% per pacchetto, suggerita (non dichiarata) dal commento. Si installano dal Laboratorio; l'effetto usa i bonus che esistevano già (CPU, modem) più due nuovi (credito KB, esperienza).

**Infezioni del deck.** Quattro: lento (strumenti ×0,7), dialer (6 CR a battito, al massimo 500), spione (trace ×1,2, mai visibile senza scansione), bomba (cancella un file dopo 90 minuti). Furtività 2-5. L'antivirus vede fino a 3/5/7 con le firme di oggi, un punto in meno per ogni giorno di ritardo. Quello che non vede lo toglie un tecnico a 400 CR, o il dischetto di avvio.

**Creature.** Quattro moduli; i base si comprano, i rari vengono dal bottino (40% dei bottini dei rossi) o smontando un exploit. Furtività = 1 + somma, vita = 2 h + somma, replica in % a battito (45 s). Al massimo 15 infezioni vive per autore e 3 generazioni. Ogni nodo ha un antivirus residente che vede 1/2/3/4/6 per grado (+2 se rinforzato, +1 in allerta): sotto quella soglia la creatura attecchisce ma a ogni battito ha il 25% di essere trovata. Rese: il ladro rende quanto un worm v1 per unità di resa; il cifratore paga una volta sola (600 + 500 × grado) e brucia l'infezione.

**Firme.** Quarantena → campione → analisi (serve il livello 2) → firma pubblica per quell'identificativo di creatura. Con la firma: le copie nei nodi spariscono al battito dopo, l'impianto viene bloccato (trace +10%), i trojan escono dalle aree file. Reimpacchettare (300 CR × generazione) cambia identificativo. Il polimorfico è immune dalla prima replica in poi.

**PvP.** Un trojan caricato su un BBS infetta chi lo installa senza vederlo: il danno è limitato per costruzione (500 CR al massimo per dialer, un file per bomba) e sempre curabile.

**Ceppi selvatici.** Con `npcActive`, a ogni battito c'è il 20% che un handle NPC impianti uno dei sei ceppi di serie in un nodo di grado basso (al massimo 10 vivi): materia per le missioni dei blu.

Resa: sulla carta 15 infezioni con un ladro di resa 2 su nodi di grado 2 darebbero circa 16.800 CR l'ora. Dalla 0.12 le creature hanno un tetto di 64 CR a battito (circa 5.000 l'ora), e dalla 0.17 lo dividono con i worm dello stesso autore: insieme non superano una botnet di worm v3 al completo (11.520 l'ora).

## BBS (0.9.0)

**Perché accanto all'IRC.** L'IRC è presenza; il BBS è permanenza. Niente messaggi spinti dal server: tutto passa dall'azione `bbs {cmd,…}` e torna come dato, quindi il client è una macchina a schermate. Stato in un solo documento (`docs` → `bbs/state`), salvato con il resto.

**Chiamata e tempo.** Un BBS alla volta, mai col modem occupato da una connessione. Minuti al giorno per livello (20/35/50/75); la sessione vive in memoria e il tempo si scala al riattacco. Cambiare vista riattacca.

**Livelli** (per BBS, calcolati dai contatori dell'utente): validato = 2 giorni di chiamata e 1 messaggio; fidato = 5 giorni, 5 messaggi, 2 file; élite = 12, 15, 8. Lo staff è co-sysop e può rimuovere messaggi.

**Bacheche.** Le discussioni di partenza stanno in `server/bbs-text.ts` e nascono datate nei giorni scorsi; a una discussione nuova un habitué risponde dopo qualche minuto (risposta pescata da una lista). Tetti: 60 discussioni per area (cade la più vecchia non in evidenza), 80 messaggi per discussione, 1200 caratteri, un messaggio ogni 20 secondi.

**Area file.** Caricare un file dell'archivio (non oggetti, non carichi) lo toglie dall'archivio e dà 20 + valore × 12 KB di credito: è la rinuncia al ricettatore in cambio di exploit. Tre pacchetti al giorno per BBS, scelti dal giorno; 80 o 160 KB; uno al giorno per BBS.

**Porte.** Mercante di Chip: prezzi derivati da agente, giorno, mossa e città (niente stato da salvare a parte la classifica), premio vero = (contanti − 1000) / 25, al massimo 300 CR al giorno. Tris: il sistema gioca con minimax, quindi pareggia o vince. Guerra Termonucleare Globale: copione fisso.

Non misurato: quanto credito in KB produce un giocatore medio, e quindi se un exploit al giorno per BBS è troppo o poco; il premio del Mercante (al massimo 300 CR al giorno) è scelto a occhio.

## Barriere biometriche (0.8.0)

**Dove** (`server/bio.ts`, niente da migrare: si calcola dal nodo). Hanno una barriera i nodi di organizzazione con proxy+firewall+monitor ≥ 9 (29, quasi tutte banche e basi militari) e metà delle 66 macchine di rete interna; il tipo (voce, impronta, retina) viene dall'id. Il titolare è l'amministratore dell'organizzazione (per una rete interna, quello della casa madre).

**Cosa blocca.** Solo l'accesso admin: login con la password di root, Password Breaker e chiave universale rispondono che serve il campione. Le credenziali cliente dei blu e i livelli impiegato/operatore non sono toccati: è da lì che si va a prendere il campione.

**Campioni** (`agent.samples`, 7 giorni). Azioni di sottosistema: `centralino/voce` (impiegato), `personale/impronta` (operatore), `cartelle/retina` in qualunque nodo `med` (operatore; dà la retina dei titolari degli scanner che hai incontrato, `agent.bioWanted`). Oppure un gadget davanti alla barriera.

**Oscilloscopio** (`scope {act: open|try, params}`). Il bersaglio sono quattro interi (frequenza 1-6, ampiezza 1-5, fase 0-7, armonica 0-4); al client arrivano i 96 punti della traccia, non i parametri. Passa con somiglianza ≥ 0,985: l'unico errore tollerato è uno scatto di armonica, che a occhio si vede appena. Tre letture; ogni respinta trace +8%, alla terza lettore bloccato per la connessione. Chi fa un fit dei punti lo passa sempre: come per i toni, è un gioco d'occhio e non un segreto.

**Dopo.** `personale/modelli` (admin, rossi): 24 ore di barriera aperta su quel nodo. `personale/riregistra` (admin o cliente, blu): azzera modelli e invalida i campioni presi prima (`node.bioReset`).

Non misurato: quanto la barriera rallenta i contratti sui 29 nodi più ricchi. I contratti lì pagano il 25% in più a compenso, cifra scelta a occhio; da riguardare con i contatori `bio`, `biosample`, `mg:scope`, `mg:scopelost`.

## Minigiochi: i toni della Blue Box (0.7.0)

**Toni** (`shared/tones.ts`, azione `tone {act: open|dial, keys}`, stato in `Game.tones`, non salvato). Un «Simon» su tastierino a 12 tasti con le coppie DTMF vere, agganciato all'attesa del War Dialer: tre giri da 4, 5 e 6 toni (la sequenza si allunga, non cambia). Finché la partita è aperta la fine della scansione aspetta, al massimo 90 s. Vittoria: scansione chiusa subito, +2 nodi, probabilità del nodo segreto piena invece che al 35%. Errore: 300 CR di interurbana, la scansione prosegue; una linea per scansione.

Qui la sequenza **deve** arrivare al client, che la suona: è un gioco di memoria, non di deduzione, e chi legge lo stato lo vince sempre. La posta è volutamente bassa (nodi di mappa, non crediti) proprio per questo. Niente simulazione: la difficoltà è la memoria di chi gioca; da riguardare con `mg:tone` e `mg:tonelost`.

## Minigiochi: i rotori del Decrypter (0.6.0)

**Rotori** (`shared/rotors.ts`, azione `rotor {act: open|try, fileId, guess}`). Un Mastermind a 6 simboli con ripetizioni: 3/4/5 rotori e 6/6/7 prove per cifratura L1/L2/L3. Riscontro: allineati e giusti-fuori-posto. Chiave trovata → file decifrato per questa connessione, la barra in corso si chiude; con ≥ 2 prove avanzate il trace si ferma 10 s. **A mano** un livello sopra il Decrypter, con una prova in meno; prove finite → chiave ruotata (su quel file a mano non si riprova nella stessa connessione) e, solo a mano, trace +12%. Una chiave sul banco alla volta.

Taratura (simulazione: «attento» prova solo chiavi compatibili con i riscontri, «distratto» una volta su tre ne prova una a caso): con lo strumento giusto vince 99% / 82-90%; a mano 85-96% / 58-75%. Chi prova a caso resta sotto il 3%. Contatori `mg:rotor`, `mg:rotorclean`, `mg:rotormanual`, `mg:rotorlost`.

## Sottosistemi, livelli di accesso, posta interna (0.4.0)

Scelta di fondo: **niente riga di comando**. La libertà dentro un nodo si dà con stanze cliccabili e poche azioni ciascuna, non con una shell.

**Livelli** (`op.clearance`, 0-3). Accanto all'accesso admin (3, come le credenziali cliente) ci sono *impiegato* (1) e *operatore* (2), che aprono le stanze ma non i file. Si ottengono dal solito login: la password personale di un dipendente è nome + anno di nascita (come sui PC di casa; il nome dell'amministratore è nella descrizione del nodo, l'anno in anagrafe), quella dell'operatore è diversa per ogni nodo e sta nella posta interna.

**Stanze** (`shared/zones.ts`, logica in `server/zones.ts`): posta interna (1), centralino (1), telecamere (2), contabilità (2), ufficio del personale (2), rete interna (3). Ogni azione lascia una riga nel log e, dove il monitor parte «alla prima mossa», lo fa partire. Tempi di ricarica per nodo e per giocatore: fattura 45 min, libro mastro 2 ore, rubrica 20 min, allegato una volta a settimana.

**Posta** generata da un seme (nodo + settimana): la circolare con la password dell'operatore, a volte metà della password di root, indirizzi di altri nodi e di PC di casa da annotare, un allegato compromettente (file di valore 5-9), raramente la traccia di un nodo segreto, e chiacchiere d'ufficio.

**Reti interne**: terzo giro del generatore, 66 nodi `inner` dietro corp, banche, laboratori e siti militari con difese ≥ 6. `Game.canReach` li rende raggiungibili solo per 15 minuti dopo «mappa la rete interna» sul nodo davanti. File di valore 9-12.

**Blu**: nastri (ricostruisce fino a due righe rimosse, anche pulite, entro 30 min), revoca dei badge (+150 CR l'uno), circolare d'allerta.

## Bilanciamento iniziale (in `shared/rules.ts`)

- Monitor 1/2/3/4/5: 13 / 9,5 / 7,2 / 5,4 / 4 secondi per hop. Collegarsi diretti dà al monitor un solo hop.
- Il contratto di prova (monitor 1, firewall 1) con 3 relay lascia circa il 40% di margine a uno script; con 2 è teso; diretto è impossibile.
- Strumenti: Firewall/Proxy L1 5 s, Password Breaker 1,2 s per carattere (più con la sicurezza), Log Deleter 0,6 s per riga, tutto diviso per la potenza della CPU e per il numero di task attivi.

## Prossimi passi proposti

Aggiornato al 30 dicembre 2026 (0.62.7).

1. **Grafica PixelLab**: sfondi di città per la schermata d'accesso, ritratti degli handle NPC, icone dei software in 32×32 a palette VGA, splash per le schede dei nodi.
2. ~~Audio~~ (fatto, sintetizzato nel browser). La musica e gli effetti di PixelLab richiedono un abbonamento Tier 2: con quello si potrebbero aggiungere brani registrati da alternare a quelli generativi.
3. ~~Gateway attaccabili~~ (fatto). Possibili estensioni: rubare strumenti, IP rotabili a pagamento. I trojan che si attivano più tardi ci sono (innesco «a orologeria» del Laboratorio, 0.10).
4. ~~Mercato fra giocatori~~ (fatto: mercato nero, ricettatore con offerta e richiesta, taglie, commissioni, informazioni). ~~Exploit con usura~~ (fatto: 0-day che invecchiano, 0.21).
5. **Stagioni ed eventi a copione**: messi da parte su richiesta (17 novembre). Al loro posto ci sono eventi che nascono da soglie: guerre commerciali, stato d'emergenza, scandali, retate, aiuto da fuori, allerte virali (0.12-0.21).
6. ~~Mini-giochi opzionali~~ (fatti: griglia del firewall 0.5, rotori del Decrypter 0.6, toni della Blue Box 0.7, oscilloscopio delle barriere biometriche 0.8).
7. ~~APK Android~~ (fatto, 0.28: Trusted Web Activity con Bubblewrap, `android/`; APK allegato alle release su GitHub, `assetlinks.json` servito da `aether.conf`; dal 16/12/2026 il file del dominio lo tiene la landing, con le voci di tutte le app).
8. **Sicurezza di rete**: ~~HTTPS/WSS dietro un proxy~~ (Apache su Balthasar), ~~limite di frequenza~~ (30 messaggi al secondo per connessione, tetti su accessi sbagliati e iscrizioni). ~~Scadenza dei token~~ (0.21.1: 30 giorni dall'ultimo uso, rinnovata a ogni accesso, `AETHER_SESSION_DAYS`; le sessioni scadute si cancellano a ogni nuovo accesso e all'avvio). ~~Uscita vera, cambio della chiave, codici non leggibili sul disco~~ (0.62.5). ~~Limiti per indirizzo con IPv6~~ (0.62.6: si conta la rete /64).
9. **Proposta sandbox** del 25 novembre: completa (0.12-0.21). Seconda proposta del 26 novembre (imprevisti, effetto domino, nemesi e favori, territori, bottino con un contenuto, operazioni lunghe): completa (0.22-0.27).
10. ~~Inglese~~ (fatto, 0.29: interfaccia, regole, traguardi e testi del server, con lo stesso catalogo; resta in italiano l'IRC). Vedi «Due lingue nello stesso mondo».
