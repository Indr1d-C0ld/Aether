<p align="center">
  <img src="docs/img/hero.png" alt="AETHER: skyline al neon sotto la pioggia" width="960">
</p>

# AETHER

**Deck d'intrusione multiplayer e persistente, rosso contro blu, sul Reticolo del 2039.**

**Italiano** · [English](README.en.md)

AETHER è una reinterpretazione moderna di *Uplink*, il simulatore di hacking del 2001, e un tributo al cinema hacker
degli anni '80 e '90: *WarGames*, *Hackers*, *Johnny Mnemonic*, *Il tagliaerbe*. Non guidi un avatar: sei un handle
in una rete condivisa, dove i contratti pagano, il trace brucia e i log ricordano tutto quello che non cancelli.

![Licenza GPL 3](https://img.shields.io/badge/licenza-GPL--3.0-blue)
![Node 26](https://img.shields.io/badge/node-26-brightgreen)
![PWA](https://img.shields.io/badge/client-PWA-ff2bd6)
![Versione 0.62.7](https://img.shields.io/badge/versione-0.62.7-39ff88)
[![Prove](https://github.com/Indr1d-C0ld/Aether/actions/workflows/prove.yml/badge.svg)](https://github.com/Indr1d-C0ld/Aether/actions/workflows/prove.yml)

**Si gioca dal browser:** [timrouter.dns.army/aether](https://timrouter.dns.army/aether/) · novità nel [dev-log](#dev-log)

![La schermata d'accesso: scegli un handle e una cellula](docs/img/accesso.jpg)

## Indice

- [Come si gioca](#come-si-gioca)
- [La giornata](#la-giornata)
- [Rossi e blu](#rossi-e-blu)
- [Operazioni a tappe](#operazioni-a-tappe)
- [Dentro i sistemi](#dentro-i-sistemi)
- [La gente](#la-gente)
- [Botteghe e sale giochi](#botteghe-e-sale-giochi)
- [Il palazzo](#il-palazzo)
- [In viaggio](#in-viaggio)
- [Etere](#etere)
- [Radio pirata](#radio-pirata)
- [Il centralino](#il-centralino)
- [Il furgone](#il-furgone)
- [Il processo](#il-processo)
- [Doppia vita](#doppia-vita)
- [Il registro](#il-registro)
- [Il tempo che fa](#il-tempo-che-fa)
- [Il cielo sopra](#il-cielo-sopra)
- [Il robot](#il-robot)
- [Le stazioni di numeri](#le-stazioni-di-numeri)
- [Le immagini a scansione lenta](#le-immagini-a-scansione-lenta)
- [Il traffico nel cielo](#il-traffico-nel-cielo)
- [La sala d'ascolto](#la-sala-dascolto)
- [Sul posto](#sul-posto)
- [Istantanee](#istantanee)
- [Cose rotte](#cose-rotte)
- [Il filo rosso](#il-filo-rosso)
- [ReticoloNet](#reticolonet)
- [Crew, duelli e scambi](#crew-duelli-e-scambi)
- [Il mondo](#il-mondo)
- [Bottino, gadget e botnet](#bottino-gadget-e-botnet)
- [Carriera e traguardi](#carriera-e-traguardi)
- [La regia](#la-regia)
- [Dev-log](#dev-log)
- [Avvio rapido](#avvio-rapido)
- [Struttura](#struttura)
- [Grafica](#grafica) · [Audio](#audio) · [PWA e Android](#pwa-e-android) · [Lingue](#lingue)
- [Licenza](#licenza)

## Come si gioca

Il cuore è quello di Uplink, portato all'estremo e reso condiviso.

1. **Rimbalza.** Sul planisfero costruisci la catena di relay fra il tuo gateway e il bersaglio. Ogni hop allunga il
   trace: contano il tipo di relay, i confini attraversati, la distanza, le chiavi che possiedi e quanto hai già
   consumato quel percorso.
2. **Entra.** Abbatti proxy e firewall, confondi il monitor, forza la password. Gli strumenti lavorano in tempo reale
   e si dividono la CPU del tuo deck.
3. **Fai il lavoro.** Copia, decifra, cancella, altera un fascicolo, sposta denaro, spegni un sistema.
4. **Cancella le tracce e stacca.** Ogni azione lascia una riga nei log di ogni nodo attraversato. Quello che non
   cancelli diventa una catena di prove che qualcuno, prima o poi, seguirà fino a te.

![Il planisfero con il rimbalzo, la ricerca dei nodi e il War Dialer](docs/img/mappa.jpg)

Il server è autorevole: decide tempi, trace ed esiti. Il mondo è persistente e uno solo per tutti.

### La guida

Chi arriva per la prima volta è accompagnato fino alla prima paga: un passo alla volta, con il comando giusto illuminato,
da rosso o da blu. I passi si deducono dallo stato della partita, quindi reggono errori, stacchi e ricariche. Le schede
del deck si aprono man mano che si fa esperienza, oppure tutte insieme con «Mostra tutte».

I blu hanno anche una seconda missione accompagnata, la **prima caccia**: si legge il log di un sistema violato, si segna
l'indirizzo d'origine sul **taccuino** e si risale relay dopo relay fino al gateway di chi è stato. Il taccuino serve poi in
tutte le cacce. E la cellula con meno iscritti guadagna di più: fino al 25% su ogni contratto consegnato.

![La guida alla prima missione, dal telefono](docs/img/guida.jpg)

![La prima caccia dei blu, dal telefono](docs/img/caccia.jpg)

### Mentre non c'eri

Il mondo va avanti da solo. Al rientro, dopo un'ora o più, un riassunto dice che cosa è successo: conto e calore, guai,
persone, territori, notizie. Chi vuole riceve anche una notifica quando non è collegato: si attiva dal riassunto o dalla
scheda Feed, per dispositivo.

![Il riassunto al rientro](docs/img/rientro.jpg)

Le notifiche passano dal servizio push del browser (Google, Mozilla, Apple o Microsoft), cifrate: il servizio sa che è
arrivato qualcosa, non cosa. Il testo è comunque generico, perché finisce sulla schermata di blocco.

**Atmosfera.** Alcune cose del mondo possono mettere a disagio: niente sangue e niente spaventi improvvisi. In «Feed», alla
voce «Atmosfera», si sceglie quanta se ne vuole, «piena» o «lieve», e si cambia quando si vuole.

## La giornata

Il deck si apre nella tua stanza: la voce **Oggi**. Dalla finestra si vede la tua città vera, con l'ora e il tempo che fa. Gli oggetti che hanno qualcosa per te portano una spilla gialla, e si toccano.

![La tua stanza la sera: il terminale e il telefono hanno qualcosa per te](docs/img/oggi.jpg)

- **Che cosa ti aspetta.** Al massimo nove carte, scelte in base a come giochi: un contratto da finire, chi bussa alla porta, un messaggio, un apparecchio sul banco, una storia in cui dire la tua. Le cose che scadono vengono prima, e una carta al giorno
  propone qualcosa che non hai mai provato. Ogni carta porta dritto nel posto giusto. Dentro non c'è niente di inventato: ogni riga viene da quello che sta succedendo nel gioco.
- **La giornata su una riga.** La luce delle ore, i ritrovi della tua città, l'arrivo del treno, le scadenze.
- **I propositi.** Ottantuno, dal contratto da consegnare alla saldatura perfetta. Ogni giorno ne trovi sei e ne scegli fino a tre. Mantenerli paga, e chi li mantiene tutti e tre ha un premio in più. Se non se ne fa niente, il giorno dopo si ricomincia: non ci sono serie da non interrompere.
- **Il diario si scrive da solo.** Una pagina per ogni giorno passato al deck: un titolo, le cose che hai fatto davvero, le facce incontrate, i traguardi, una fotografia della strada con quel tempo e quella luce. Tu aggiungi com'è andata e una nota a mano.
- **Le abitudini.** Dove va il tuo tempo, a che ora ti siedi, in quali giorni, che cosa non hai mai aperto. E una riga che dice chi sei, a guardarti da fuori.
- **Le tue schede.** Le voci del deck sono ventitré: puoi tenere in vista solo le tue, le altre restano a un tocco. Se una chiama, si vede comunque. E scegli tu se al ritorno si apre la stanza o la mappa.

![Il diario: una pagina per ogni giorno, con la fotografia della strada](docs/img/diario-giornata.jpg)

![Otto stanze: ore, tempo, città e arredi diversi](docs/img/stanza-oggi.png)

![Le abitudini: come giochi, visto da fuori](docs/img/abitudini.jpg)

<img src="docs/img/oggi-telefono.jpg" width="640" alt="Dal telefono: la stanza, le carte, il diario">

## Rossi e blu

| | Cellula rossa | Cellula blu |
|---|---|---|
| Mestiere | Intrusione, furto, sabotaggio | Difesa, forensica, caccia |
| Contratti | Rubare e distruggere dati, alterare archivi, bonifici, arresti pilotati, sabotaggi, trasporti | Recuperare file, ripristinare archivi, stornare bonifici, bonificare relay, risalire al colpevole |
| Armi | Password Breaker, bypass, Log Deleter, backdoor, exploit monouso | Forensics, Patch Kit, honeypot, sensori, analista, contro-trace |
| Rischio | Calore, capi d'accusa, mandato, arresto, cauzione | Reputazione, costi della sala operativa |

Intorno ai contratti c'è tutto il resto:

- **27 tipi di contratto** in cinque gradi di difficoltà, fra cui 32 operazioni a tappe ispirate ai classici del cinema hacker.
- **ReticoloNet**: una rete IRC anni '90 dentro il gioco, con canali, bot, DCC per scambiarsi oggetti, crew e duelli.
- **Giustizia**: calore, capi d'accusa, mandati, arresto con sequestro e carcere, cauzione, un processo per riavere quello che è stato portato via, fedina da ripulire nel casellario.
- **Bottino e rarità**: exploit monouso, gadget che si ricaricano, chip da montare sul deck e dodici pezzi leggendari nascosti in nodi che non sono su nessuna mappa.
- **Mercato**: software e hardware su due canali (uno per cellula), mercato nero fra giocatori, ricettatore, taglie con deposito.
- **Gateway attaccabili**: il terminale di ogni giocatore è un nodo. Si può entrare, prosciugare, sovraccaricare, e subire la rivalsa.
- **Fama, etica, imprese e classifiche**, più una guerra permanente fra le due cellule.

<p align="center">
  <img src="docs/img/strumenti-icone.png" alt="Le icone degli strumenti" width="900">
</p>

## Operazioni a tappe

Oltre ai contratti semplici, la bacheca propone **73 operazioni** costruite sui cliché del cinema hacker e del cyberpunk.
Ognuna ha una lista di obiettivi che si spuntano mentre giochi:

- *Yippee-ki-yay*: provoca un blackout, poi svuota il caveau mentre le telecamere sono cieche;
- *Too many secrets*: intercetta una linea, entra in banca, decifra;
- *Free Kevin*, *Il cinque del nove*, *Semafori verdi*, *Il Burattinaio*, *Segnale pirata*…
- **raffiche** (cinque sistemi diversi, tre continenti, quattro tipi di nodo) e **colpi a tempo** («hai tre minuti»);
- per i blu: ispezioni a tappeto, honeynet, reti di sensori, cacce al worm.

![Due operazioni in corso, con gli obiettivi da spuntare](docs/img/operazioni.jpg)

## Dentro i sistemi

Una volta collegato, un'organizzazione non è una schermata sola: ha **stanze**, ognuna con le sue azioni e il suo livello di accesso.

| Stanza | Serve | Cosa ci fai |
|---|---|---|
| Posta interna | impiegato | Leggi le caselle del personale: indirizzi, mezze password, allegati compromettenti |
| Centralino | impiegato | Sfogli la rubrica (nodi nuovi), stacchi la linea della sicurezza |
| Telecamere | operatore | Guardi la sala server, metti il nastro in loop per fermare il trace |
| Contabilità | operatore | Storni una fattura, copi il libro mastro |
| Ufficio del personale | operatore | Leggi l'organico, ti stampi un badge valido 24 ore |
| Rete interna | admin | Mappi la rete e raggiungi la macchina che da fuori non risponde |

Non serve per forza la password di root: con nome e anno di nascita di un dipendente entri da **impiegato**, e la password
dell'**operatore** gira nella posta. Dietro i sistemi più protetti ci sono 66 macchine di **rete interna**, con il bottino migliore.
I blu, dalle stesse stanze, rivedono i nastri, revocano i badge e mettono in allerta il personale.

![I sottosistemi di un'azienda, con la posta interna aperta](docs/img/sottosistemi.jpg)

### Imprevisti

Nessuna intrusione va due volte nello stesso modo. Mentre sei dentro può succedere qualcosa, secondo lo stato vero del sistema,
e hai pochi secondi per scegliere:

- **l'amministratore si collega** (solo in orario d'ufficio): fingerti un collega, staccare, restare zitto;
- **riavvio programmato**: finire in fretta, rimandarlo da admin, staccare;
- **non sei solo**: un altro intruso, giocatore o abitante, da seguire, chiudere fuori o ignorare (i blu lo tracciano);
- **controllo a campione** di notte, **linea disturbata** con un blackout o un rimbalzo troppo lungo;
- **il file chiama casa**: un segnalatore in un file copiato da un'azienda spaventata.

![Un imprevisto nella Console: l'amministratore chiede chi è collegato](docs/img/imprevisto.jpg)

## Un mondo che vive

Il Reticolo gira sull'**ora vera**. Sulla mappa una fascia d'ombra segna dove è notte; ogni nodo ha la sua ora locale e i suoi
orari: uffici aperti dal lunedì al venerdì, negozi fino al sabato, polizia e ospedali sempre. Di giorno un impiegato che si
collega non fa notizia, di notte sì; al centralino risponde qualcuno solo quando in ufficio c'è qualcuno; in pausa pranzo i
monitor sono pigri; le casse dei negozi sono piene la sera.

![La mappa con la fascia della notte: in questo momento è buio in Asia e in Oceania](docs/img/notte.jpg)

E c'è **gente**: trenta abitanti con un nome, una città e un fuso, che quando sono svegli agiscono davvero. Fanno colpi dove è
buio, mettono in giro virus, fanno la ronda, finiscono in custodia e tornano, pagano la bolletta. Poi lo raccontano in chat,
sui BBS e sui giornali.

## Sandbox

Quello che fai resta, e il mondo ci ragiona sopra.

- **Organizzazioni vive.** Ogni azienda ha una cassa, una reputazione, un morale e una paura. Derubata, compra difese migliori
  (il firewall bucato ieri oggi è un livello più su); in rosso, taglia il turno di notte; col morale a terra sciopera; in crisi,
  viene comprata dal concorrente. Chi viene colpito sospetta dei concorrenti, e alla fine scoppia una guerra commerciale con
  contratti per entrambe le cellule.
- **Cronaca.** Un giornale che riporta solo cose successe davvero, con la scheda di ogni organizzazione.
- **Persone.** I cento cittadini hanno una giornata, debiti, ferie, un lavoro che possono perdere e qualche segreto. Chi leggi
  in un organico finisce in rubrica: puoi indagare, comprare un badge, farne una fonte, ricattare. O, da blu, metterla in guardia.
- **Abitanti.** I trenta personaggi hanno ambizioni, crew, faide, e un'opinione su di te: chi ti stima ti scrive soffiate vere,
  ti fa da alibi, ti presta soldi; chi ti detesta fa il tuo nome.
- **Borsa.** Trenta titoli il cui prezzo segue lo stato vero dell'azienda. Si compra, si vende, si vende allo scoperto.
- **Copertura.** Un'attività legale intestata a te, che incassa in orario d'ufficio e attira la finanza se scotti troppo.
- **Commissioni.** Contratti scritti dai giocatori su un sistema a scelta, con condizioni che contano davvero: senza lasciare
  tracce, solo di notte o solo in orario d'ufficio (ora loro), entro mezz'ora, solo per gente esperta.
- **Il ricettatore ha un mercato.** Quello che tutti gli portano lo paga meno, quello che scarseggia lo paga di più, e ogni
  giorno cerca una merce in particolare. Contano anche i colpi degli abitanti.
- **Le informazioni si vendono.** Una password di root presa da admin, l'indirizzo di un gateway, un numero nascosto, la
  mappa di una rete interna, il fascicolo di una persona: il Mediatore le compra subito, in bancarella le comprano giocatori e
  abitanti (che una password comprata la usano davvero). Ogni copia in giro toglie valore alle altre, e una password cambiata
  non vale più niente. Si può anche avvisare l'azienda, che paga e cambia le password, o vendere alla Guardia l'indirizzo di
  un handle ricercato.
- **Aziende che nascono.** Chi resta senza lavoro prima o poi apre qualcosa, con difese da principianti; quando
  un'organizzazione viene comprata, metà del personale resta a casa.
- **Soglie di mondo.** Troppe intrusioni in un giorno e scatta lo stato d'emergenza; troppi sistemi infetti in una regione e gli
  antivirus si irrigidiscono.
- **Leggi e contrappesi.** La Guardia del Reticolo ha una fiducia pubblica: sale con gli arresti e le soffiate, scende con i
  furti e i sabotaggi ai suoi sistemi e con i suoi fascicoli venduti al ricettatore. Alta, la Guardia indaga prima; bassa, dopo;
  sotto 25 scoppia lo scandalo e per dodici ore perde i poteri speciali. E se una parte perde nettamente la guerra delle ultime
  24 ore, riceve aiuto da fuori: contratti pagati di più, abitanti più attivi, e per i blu indagini più rapide, per i rossi un
  calore che scende prima.
- **Il mercato nero ha una memoria.** Gli 0-day invecchiano: più sono usati, da chiunque, più è facile trovare la falla già
  chiusa sui sistemi grossi, e allora l'exploit si brucia. Dopo una serie di arresti, o con lo stato d'emergenza, una retata
  svuota il mercato per tre giorni: moduli fino al triplo, exploit e chip pagati di più dal ricettatore.
- **Cicatrici sulla mappa.** I sistemi sabotati restano segnati e in allerta; un sabotaggio a una rete lascia al buio la sua
  città per ore; un'organizzazione colpita troppe volte trasloca in un'altra città, con indirizzo e password nuovi.
- **Effetto domino.** Le organizzazioni si riforniscono le une dalle altre: sabota una compagnia telefonica o una rete e i suoi
  clienti restano in disservizio, con i sistemi distratti, i conti in rosso e contratti per approfittarne o per rimediare.
- **Nemesi e favori.** Un abitante blu che trova troppe volte le tue righe nei log prende il tuo caso: sorveglia i tuoi
  bersagli preferiti, ti prepara esche, ti segnala. Gli abitanti che ti stimano, invece, ti chiedono favori e ti ripagano.
- **Territori.** Crew di giocatori e bande di abitanti si contendono le città: chi ne tiene una ci lavora meglio e incassa un
  pedaggio da chi rimbalza sui suoi relay. Sulla mappa c'è il livello «Territori».
- **Bottino con un contenuto.** Un progetto rubato si vende al concorrente della vittima; la prova di uno scandalo si porta a
  un giornale, o si usa per un ricatto.
- **Operazioni lunghe.** Una talpa in un'azienda, o un blu sotto copertura in una banda: lavorano per giorni, anche quando
  sei scollegato.

![La Cronaca: la fiducia nella Guardia, la guerra delle ultime 24 ore e le notizie vere](docs/img/cronaca.jpg)

![La Rubrica, in Persone: la tua nemesi, una talpa al lavoro e chi conosci nei sistemi](docs/img/persone.jpg)

![Affari: la copertura e il listino di Borsa](docs/img/affari.jpg)

![Una commissione con due condizioni: senza tracce e solo di notte](docs/img/commissioni.jpg)

![Il mercato del ricettatore: chi paga bene, chi ne ha troppi, e la richiesta del giorno](docs/img/ricettatore.jpg)

![Informazioni: quello che sai, il Mediatore e la bancarella](docs/img/informazioni.jpg)

![Cicatrici sull'Europa: Amsterdam al buio, sistemi sabotati, una sede che ha traslocato da Vienna a Lisbona](docs/img/cicatrici.jpg)

![Territori sull'Europa: le città della tua crew, quelle delle bande degli abitanti, e Amsterdam contesa](docs/img/territori.jpg)

## BBS

![Un BBS: insegna, aree, ultimi chiamanti e il muro](docs/img/bbs.jpg)

Ognuno può **aprirne uno suo**, sul proprio gateway: insegna disegnata a mano, regole, aree, area file, una porta, accesso
pubblico o su invito. Gli abitanti della sua parte lo frequentano, ci caricano file (al sysop ne resta una copia) e gli scrivono
cose vere; i visitatori ne fanno la fama. Ma troppo materiale rubato attira i sigilli della Guardia, e chi entra nel gateway del
sysop può sfregiarne l'insegna.

![Il pannello del sysop: insegna disegnata a mano, regole, aree, area file, porta](docs/img/sysop.jpg)

![Un BBS di giocatore visto da dentro, con gli abitanti che lo frequentano](docs/img/bbs-giocatore.jpg)

Accanto alla chat in tempo reale ci sono i **BBS**: sistemi che si chiamano col modem, uno alla volta e a tempo, dove i messaggi
restano. Ogni BBS ha le sue bacheche, i suoi **livelli d'utente** (nuovo, validato, fidato, élite) che si guadagnano chiamando,
scrivendo e caricando file, un'**area file** con il rapporto fra caricato e scaricato, il muro delle frasi, gli ultimi chiamanti e
un sysop che non è quasi mai alla tastiera. Dietro le **porte** ci sono i giochi: il Mercante di Chip, a mosse giornaliere con
classifica, e, su un numero che trova solo il War Dialer, un sistema che a tris non perde mai.

## Warez, virus e antivirus

![Il banco di assemblaggio del Laboratorio, con tre creature pronte](docs/img/laboratorio.jpg)

Nell'area file dei BBS girano i **warez**: programmi pirata che potenziano il deck per qualche ora, e che ogni tanto sono
infetti. Il deck si ammala (virus, dialer, RAT, bombe logiche) e si cura con un **antivirus** a tre livelli, le cui firme
invecchiano ogni giorno. Nel **Laboratorio** i rossi assemblano le proprie creature da quattro moduli (vettore, carico,
involucro, innesco), danno loro un nome e le impiantano nei sistemi o le travestono da warez; i blu scansionano, mettono in
quarantena, analizzano i campioni e **pubblicano le firme**, costringendo gli autori a reimpacchettare. È tutta finzione di
gioco: nessun codice vero, solo regole.

## Barriere biometriche

![L'oscilloscopio davanti a un'impronta vocale](docs/img/oscilloscopio.jpg)

Sui sistemi più blindati (banche, basi militari, metà delle reti interne) la password di root non basta: serve anche **la voce,
l'impronta o la retina** dell'amministratore. Il campione si ruba altrove: la voce dal centralino, l'impronta dalla scheda del
badge all'ufficio del personale, la retina da una cartella clinica in ospedale. Davanti al lettore lo si accorda con
l'**oscilloscopio**: due tracce, quattro manopole, tre letture. Da admin si possono impiantare i propri modelli e rientrare
per 24 ore senza campione; i blu rispondono ri-registrando il personale.

## Minigiochi

Dove c'è una barra che avanza può esserci anche una partita, facoltativa. Il primo è la **griglia del firewall**: la tabella
delle regole, con qualche regola lasciata aperta. Ogni sonda a vuoto dice a quante caselle sta la falla più vicina; trovate
tutte, il firewall cade subito. Con almeno 2 sonde avanzate la breccia è pulita e nel log non resta una riga. Si può anche
aprire **a mano** un firewall di un livello sopra il proprio Firewall Bypass: una sonda in meno, e se finiscono il trace fa un balzo.

Il secondo sono i **rotori del Decrypter**: la chiave di un file cifrato è una fila di 3, 4 o 5 rotori. A ogni prova il sistema
dice quanti sono allineati e quanti simboli sono giusti ma fuori posto; trovata la chiave il file è in chiaro, e con almeno
2 prove avanzate il trace si ferma dieci secondi. Anche qui si può andare a mano un livello sopra il proprio Decrypter.

Il terzo sono i **toni della Blue Box**: mentre il War Dialer compone, un fischio a 2600 Hz apre la linea e il centralino suona
una sequenza di toni DTMF da ripetere sul tastierino, per tre giri sempre più lunghi. Chi li azzecca chiude subito la scansione
con 2 nodi in più e più probabilità di trovare un nodo segreto; chi sbaglia paga 300 CR di interurbana.

### Un posto diverso per ogni mestiere

Un casinò non è un ospedale. Quando ti colleghi vedi la **stanza del suo mestiere**, disegnata e animata, di giorno o di notte,
con chi ci lavora a quell'ora: sono trenta, dalla sala da gioco alla regia di una TV, dalle celle al radar.

![Dodici delle trenta stanze](docs/img/stanze-mestieri.png)

![Le altre diciotto](docs/img/stanze-mestieri-2.png)

Dopo l'orario le luci si spengono: restano la luna alle finestre, le spie accese e la torcia della ronda.

- **Il quadro di oggi.** Chi è di turno, chi parte, chi ha perso al tavolo: persone vere del Reticolo, righe nuove ogni giorno.
  Una riga **non torna**. C'è un tentativo solo, fino a domani; chi la trova sceglie che cosa farne: i rossi vendono la storia,
  i blu la segnalano, e tutti possono tacere e farsi dovere un favore grosso.
- **Le leve.** Settantasei, diverse per mestiere e per cellula: truccare la ruota, mandare trenta pizze, cambiare il tempo su una
  città, fermare gli ascensori, interrompere la TV, rimettere in ordine le cartelle dei malati. Gli effetti restano nel mondo e
  li vedono tutti.
- **I file si leggono.** Lettere, conti, verbali, turni, diari. Ogni tanto dentro c'è un indirizzo, un nome, un codice
  d'ingresso o un buono da incassare.
- **Le giornate.** Uno sciopero, un compleanno, il condizionatore rotto, la password nuova appesa in corridoio: 26 situazioni,
  nate dallo stato vero delle organizzazioni, dal tempo e dal calendario, più 90 fatti che capitano da soli. Cambiano quanto un
  sistema sta attento. Sulla mappa il pulsante «Giornate» dice dove oggi conviene passare.

![La sala da gioco di un casinò, con il quadro di oggi](docs/img/dentro.jpg)

![La corsia di un ospedale](docs/img/corsia.jpg)

![La riga che non torna in un ospedale: che cosa farne?](docs/img/dentro-scelta.jpg)

![Un documento aperto](docs/img/documento.jpg)

![La mappa con le giornate particolari](docs/img/mappa-giornate.jpg)

## La gente

Il Reticolo è abitato da **365 persone in 73 città**. Ognuna ha un mestiere (33 in tutto), un posto di lavoro che quando si può
è un sistema vero della mappa, un carattere, degli interessi, amici, parenti e vecchi conti. E ha una **giornata**, diversa ogni
giorno, che va avanti anche quando nessuno guarda: sveglia, strada, turno, pausa, una partita a scacchi per modem, il cinema,
il letto. L'ora è quella della loro città.

Ogni abitante ha il suo **ritratto**, diverso da tutti gli altri e adatto a età, provenienza e mestiere. La figurina che cammina
per strada gli somiglia davvero: stessa pettinatura, barba, occhiali, cappello e vestiti, e chi è avanti con gli anni va un po' curvo,
qualcuno con il bastone.

![I ritratti degli abitanti, uno diverso dall'altro](docs/img/volti.png)

![Diciotto abitanti: la foto e la figurina che si vede per strada](docs/img/figurine.png)

Ogni città ha la sua **strada**: palazzi, botteghe e insegne del posto, il monumento in fondo alla via, l'ora e il tempo di
laggiù. Se piove, l'asfalto riflette le insegne e la gente apre l'ombrello; se nevica, i tetti diventano bianchi. Sui marciapiedi
la scena cambia ogni due ore, e il giorno dopo è diversa: chi suona con la custodia aperta, chi dipinge il panorama, il carretto dei gelati, delle castagne o del
ramen, ragazzi col pallone e lo skate, piccioni che si alzano in volo, chi spazza all'alba; in strada passano bici, scooter, taxi e autobus.

![Sei strade: Roma, Tokyo, L'Avana, Stoccolma, Rio de Janeiro, New York](docs/img/strade.png)

![La strada a New York, a mezzogiorno, con chi c'è in questo momento](docs/img/citta.jpg)

![La strada a Roma, di sera, sotto il temporale](docs/img/citta-notte.jpg)

La scheda **Persone** ha sette pagine:

- **Adesso**: quante persone sono sveglie, in linea e per strada, e che cosa stanno facendo, una riga alla volta.
- **In città**: la strada di una delle 73 città, disegnata sul momento, con l'ora, il tempo che fa e le persone che ci sono.
- **Palazzo**: la casa dove abitano, vista in sezione, con chi è dentro e che cosa sta facendo ([più sotto](#il-palazzo)).
- **Viaggi**: la stazione della città dove ti trovi, i viaggi in corso, l'album ([più sotto](#in-viaggio)).
- **Storie**: 33 vicende a tappe che capitano agli abitanti. Chi gioca può metterci le mani, con soldi, con una parola o con un
  lavoro vero in bacheca; se nessuno fa niente, si decidono da sole. Il finale resta: c'è chi trasloca, chi perde il posto, chi
  si mette insieme.
- **Ritrovi**: 28 tipi, a giorni e orari fissi, in posti diversi. Nella tua città sono gratis, altrove paghi il viaggio.
- **Rubrica**: chi conosci, le operazioni lunghe, le crew.

![Una persona: il carattere, la giornata, chi frequenta](docs/img/scheda-persona.jpg)

**Parlare** non è un menu di domande: dalla prima frase si capisce che tipo è, e si sceglie come rispondere. Con la fiducia
arrivano la giornata di quella persona, i suoi amici, e i **piaceri**: chi lavora alla compagnia telefonica rallenta i trace per
due ore, chi sta in un ufficio presta un badge per un giorno, chi scrive fa girare il tuo nome.

![Tre storie in corso, con le scelte possibili](docs/img/storie.jpg)

Tutto questo tocca il resto del gioco. I **contratti** arrivano da persone con un nome, un mestiere e un motivo. In un
**sistema** si vede chi è al lavoro: se chi fa la guardia è in pausa i trace corrono un po' più piano. Qualche abitante prepara
un **colpo** per conto suo: un rosso può dare una mano, un blu avvisare la Guardia. E sulla mappa il pulsante «Gente» accende
una luce per ogni persona sveglia, con gli archi delle telefonate.

![Mappa dell'Europa con una luce per ogni persona sveglia](docs/img/mappa-gente.jpg)

![Adesso: che cosa sta facendo la gente](docs/img/adesso.jpg)

## Botteghe e sale giochi

Le porte sulla strada si aprono. Ogni città ha otto botteghe su **quindici mestieri**: un bar e una sala giochi ci sono dappertutto,
le altre sei cambiano da posto a posto. Si entra toccando la porta nella strada, oppure dall'elenco sotto. Dentro c'è un interno
disegnato, chi ci lavora e gli abitanti che in quel momento sono passati di lì. Ognuna ha i suoi orari, all'ora della città.

![Le quindici botteghe viste da dentro](docs/img/botteghe.png)

Ogni bottega ha **qualcosa da fare**, fino a otto commissioni al giorno: ascoltare le chiamate dal tavolino vicino al telefono del
caffè, offrire un giro al bar, farsi un taglio nuovo o cambiare giacca, cercare un pezzo nella scatola dei ricambi, frugare nel
cesto degli oggetti smarriti della lavanderia. Fuori dalla propria città la prima cosa della giornata costa anche il viaggio.

Si possono fare **regali**: 32 oggetti, comprati nelle botteghe, vinti con la pinza dei pupazzi, trovati in lavanderia o ricevuti dai vicini. In borsa ce ne
stanno quattro, e si danno dalla scheda di una persona, fino a cinque al giorno. Quanto fa piacere dipende da chi lo riceve; di chi
conosci bene si capisce prima che cosa vorrebbe.

### I cabinati

In sala giochi si gioca davvero. I giochi sono **sei**, quattro per sala, con la tastiera o con i comandi a tocco:

| Cabinato | Che cosa si fa |
|---|---|
| COAX | Un cavo che si allunga a ogni pacchetto raccolto |
| FIREWALL | La pallina, la racchetta e un muro di regole da abbattere |
| SWARM | Ondate di invasori, con un capo ogni tanto |
| RINGROAD | Attraversare la tangenziale e il canale per consegnare i dischetti |
| NIGHTLINE | Una corsa di notte in autostrada, contro il tempo |
| ANTENNA | Un piano sopra l'altro, con un bottone solo |

![I sei giochi: Coax, Firewall, Swarm, Ringroad, Nightline, Antenna](docs/img/cabinati.png)

Da battere ci sono i **punteggi di chi vive lì**, quindi c'è una gara anche quando non è collegato nessun altro. La classifica della sala
riparte ogni lunedì, quella di sempre resta. Ogni gioco ha tre medaglie, e chi hai superato può tornare a riprendersi il posto: te lo
scrive per posta. Un gettone costa 10 CR; il primo posto in una sala paga 250 CR, per i primi tre della settimana.

![Una sala giochi: i cabinati liberi e chi c'è da battere](docs/img/sala-giochi.jpg)

<img src="docs/img/cabinato.jpg" width="640" alt="Dal telefono: una partita a Swarm con i comandi a tocco, e un bar">

## Il palazzo

In ogni città c'è un palazzo visto **in sezione**, come una casa di bambole: cinque piani, dieci appartamenti e le persone che ci
abitano davvero. Chi è in casa lo vedi fare quello che sta facendo in quel momento (dormire, cucinare, suonare, stare su ReticoloNet), chi è
fuori lascia la luce spenta. I mobili dicono che cosa piace a chi ci vive, il tetto cambia da città a città.

![Sei palazzi: Roma, Tokyo, L'Avana, Stoccolma, New York, Rio de Janeiro](docs/img/palazzi.png)

I palazzi delle altre città si guardano da fuori. In quello della tua città **hai un appartamento anche tu**:

- **Favori sul pianerottolo.** Chi ti abita vicino ti chiede qualcosa: annaffiare le piante, tenere un pacco, aprire una porta con le chiavi
  rimaste dentro, dire a due persone in divisa che lì non abita nessuno. Ogni favore ha due o tre risposte, e ognuna ha una conseguenza:
  fiducia, crediti, calore, qualcosa che vieni a sapere. Cinque al giorno.
- **Muri sottili.** Con chi confina con te si può ascoltare dal muro, tre volte al giorno. Si capisce che cosa sta succedendo di là e, a volte, che
  regalo sarebbe gradito.
- **Casa tua.** Trentotto mobili in otto posti della stanza, animali compresi. Più la casa è comoda, più una dormita (una al giorno) fa
  calare il calore e porta esperienza. Lo specchio cambia l'aspetto della tua figurina.
- **Il condominio.** Ogni settimana si vota fra tre lavori, e il lunedì si conta. In tutto sono otto: antenna, orto sul tetto, officina in
  cantina, libreria, portone blindato, murale, terrazza, caldaia. I residenti votano secondo i loro gusti; se si fidano di te, due alla settimana si possono convincere. Il lavoro che vince si vede nel disegno
  e serve a qualcosa per sette giorni.

![Il palazzo dove abiti: chi è in casa, e un favore da fare](docs/img/palazzo.jpg)

<img src="docs/img/palazzo-telefono.jpg" width="640" alt="Dal telefono: il palazzo e casa tua da arredare">

## In viaggio

Fra le 73 città **si viaggia davvero**. Ci sono 51 linee (34 di treni, 17 di navi) e 13 aeroporti: si sceglie una partenza dal tabellone della
stazione, si sale, e fuori dal finestrino scorre il paesaggio di quella tratta, con l'ora e il tempo che fa in quel punto del mondo. Un tratto dura
fra i due e i dieci minuti; intanto il Reticolo prende anche a bordo, quindi si può fare tutto il resto, o chiudere la pagina e tornare all'arrivo.

![Sei viaggi: Espresso d'Oriente, Transiberiana, Regina del Pacifico, Battello del Casiquiare, Drago di ferro, un volo per Los Angeles](docs/img/viaggi.png)

- **Chi c'è a bordo.** Accanto a te siedono abitanti veri, che vanno da qualche parte per un motivo loro. Si chiacchiera, si offre qualcosa, si
  gira per le carrozze. Le scene sono 64: una valigia che ticchetta, una partita a scacchi, un freno tirato in galleria. Ognuna ha due o tre risposte.
- **Controlli.** Biglietti, documenti alla frontiera, e la caccia a chi porta dati che scottano. Le vie d'uscita sono nove, ognuna con il suo rischio scritto accanto.
- **Dati nella testa.** Alla stazione qualcuno cerca un corriere. I dati viaggiano in un impianto da 80, 160 o 320 giga: lo si può forzare fino al
  doppio, ma si sente. Per consegnare servono tre immagini, viste alla partenza e da ritrovare fra nove.
- **Dodici mezzi, dodici caratteri.** Passo, prezzo e un vantaggio proprio: in cuccetta si dorme e il calore scende, sulla Transiberiana il tè è di
  tutti, sul transatlantico la cena è compresa, la nave da carico costa poco e il biglietto non lo chiede quasi nessuno.
- **L'album.** Una cartolina per ogni città, 36 cose che si vedono solo passando (e solo se si toccano in tempo), le schede dei mezzi, le linee percorse.
- **Il libro di bordo.** Chilometri, ore, ritardi, spese, multe, controlli superati, carichi consegnati, e gli ultimi trenta viaggi uno per uno.

![Il Treno d'argento sotto la pioggia, con una decisione da prendere](docs/img/viaggio.jpg)

![I dodici mezzi](docs/img/mezzi.png)

![Cartoline dell'album: dieci città e sei cose viste dal finestrino](docs/img/cartoline.png)

![Il libro di bordo](docs/img/libro-di-bordo.jpg)

<img src="docs/img/viaggio-telefono.jpg" width="640" alt="Dal telefono: in mare sulla Regina del Pacifico, e chi c'è a bordo">

## Etere

La radio è un modo di giocare a sé: **ascoltare, copiare, entrare, avvisare**. La stazione portatile funziona nella città dove ti trovi e anche a
bordo di un treno, di una nave o di un aereo, e quello che si sente cambia con il posto, l'ora e il tempo che fa. Si apre dalla voce Etere, dalla strada
di una città o dal negozio di elettronica. È tutto inventato, come il resto del gioco: niente di quello che c'è scritto serve fuori di qui.

![Sei stazioni: Roma, Tokyo, Stoccolma, Rio de Janeiro, un treno sotto la pioggia, una nave di notte](docs/img/etere.png)

- **Il ricevitore.** Cinque bande, 63 segnali da riconoscere, ognuno con il suo disegno sulla cascata. Si sceglie filtro, guadagno e modo, si registrano
  cinque secondi e si segue il segnale con la manopola se si sposta. La qualità decide che cosa si capisce. Sette segnali non li ha mai spiegati nessuno.
- **Copie.** Cancelli, garage, badge, tessere dei mezzi, braccialetti da concerto: tredici tipi di codice, con 28 modi di usarli. Quelli che cambiano ogni
  volta chiedono due registrazioni. Il badge di un'azienda vera dà un giorno da operatore nei suoi sistemi, la tessera dei mezzi vale un viaggio.
- **Immagini dal cielo.** I satelliti trasmettono a righe: si trova la larghezza giusta, la figura si ricompone, e bisogna dire che cos'è. Sono sedici.
- **Wi-Fi.** Ogni strada ha le sue reti, di chi ci abita e ci lavora, da quelle aperte alle aziendali. Sette strade per entrare, dal chiedere la parola a chi
  si conosce fino alla rete gemella; poi un gioco di deduzione sulla parola d'ordine. Dentro ci sono diciotto apparecchi, dal frigorifero all'ascensore.
- **Bluetooth.** Una piazza con chi c'è davvero in quel momento e quello che ha in tasca: quattordici aggeggi. Ci si abbina seguendo i salti di canale. Si può
  curiosare, fare uno scherzo o avvisare: chi porta addosso un cerca-oggetti senza saperlo ringrazia.
- **Incarichi.** Negozi e abitanti chiedono una verifica, con un permesso scritto e una regola da rispettare. Alla fine si scrive il rapporto: per ogni
  difetto va scelto il rimedio giusto. La reputazione apre i lavori migliori.
- **La caccia alla volpe.** Un trasmettitore nascosto da trovare incrociando le direzioni sulla mappa, e poi decidere che cosa farne.
- **La licenza e la stazione dei numeri.** Un esame, un nominativo, collegamenti con tutto il mondo e una cartolina di conferma per ogni città. E una voce
  che legge cinque gruppi di cifre ogni settimana: messi insieme danno il nome di un posto.
- **Chi ti sente.** Trasmettere si nota. Se esageri arriva un furgone grigio, e tocca a te decidere come cavartela.
- **Il banco.** Sei antenne, quattro ricevitori, batterie, schede, sei scocche e sei colori per la cascata.
- **Il diario.** Ventiquattro statistiche, i segnali riconosciuti, le immagini, le cartoline, le bande ascoltate di più, i dossier e le ultime annotazioni.

![Le reti senza fili di Milano e di Tokyo, e quelle a bordo di un treno d'epoca](docs/img/wifi.png)

![Quattro piazze: Lisbona, New York, Istanbul, Stoccolma, con gli aggeggi di chi passa](docs/img/bluetooth.png)

![Il ricevitore a Roma, di notte, sotto la neve](docs/img/ricevitore.jpg)

![Gli incarichi e la caccia alla volpe](docs/img/incarichi.jpg)

![Il diario della stazione](docs/img/diario-radio.jpg)

<img src="docs/img/etere-telefono.jpg" width="640" alt="Dal telefono: il ricevitore e la piazza di Tokyo">

## Radio pirata

Nell'Etere si ascolta; qui si trasmette. Una soffitta, un trasmettitore che scalda, un microfono ricavato da una cornetta: si sceglie un nome, un motto, una sigla e una frequenza, e la stazione è **In onda**.
Quello che si sente lo decidi tu, ora per ora. È tutto inventato: niente di quello che c'è scritto serve fuori di qui.

![Lo studio in soffitta, con la stazione in onda](docs/img/radio-studio.jpg)

- **Il palinsesto.** Ventiquattro ore per i giorni feriali e ventiquattro per il fine settimana, da riempire toccando o trascinando. Sedici programmi, dalla sveglia alle lettere di notte, e dieci musiche. Va in onda da solo anche quando non ci sei;
  un programma fatto spesso viene meglio, lo stesso ripetuto tutto il giorno stanca.
- **Chi ascolta sono gli abitanti veri.** Ognuno dei 365 ha i suoi gusti e la sua giornata: chi guida il taxi di notte cerca una voce, chi dorme non sente niente. Se una cosa gli piace torna, e col tempo diventa un affezionato.
- **La diretta.** Tre al giorno, quarantotto secondi al banco: quando una casella arriva sulla linea si preme il suo tasto, la lancetta va tenuta nel verde, e la telefonata finita male si toglie subito. Il server rifà la stessa partita e dà il voto.
- **La redazione.** Fino a tre notizie per edizione: dalla cronaca del gioco, dal quartiere, dai casi chiusi, dai documenti rubati, oppure voci che possono essere false. Si raccontano com'è, con prudenza, gonfiate o a fonte coperta, e le conseguenze arrivano davvero:
  alle aziende, alle persone nominate, a te.
- **La posta e gli ospiti.** Chi ascolta scrive: chiede un disco, un consiglio, un saluto. Quello che prometti in diretta va mantenuto. Chi si fida abbastanza può venire in studio, e porta con sé quelli del suo mestiere.
- **I dischi.** Settanta, ognuno con la sua copertina, fra bancarelle, lettere e scambi. Dieci sono introvabili.
- **Il cerchio della Guardia.** Più trasmetti forte dallo stesso posto, più il cerchio si stringe sulla mappa della città. Si può abbassare la voce, traslocare, accendere un'esca, mettere qualcuno alla finestra, o lasciare che la stazione si fermi da sola. Se bussano, si sceglie come uscirne.
- **Otto posti.** Soffitta, cantina, roulotte, fabbrica chiusa, barca, tetto, campanile, torre dell'acqua: ognuno con la sua portata e il suo rischio. Quattro attrezzi da migliorare, fino a quattro ripetitori, le onde corte, e uno studio da arredare.
- **Le altre stazioni.** Otto, da Amsterdam a Tokyo, con il loro carattere. Si salutano, si punzecchiano, si fanno scambi e gemellaggi. La classifica si chiude ogni settimana, e ci stanno anche le stazioni degli altri giocatori. Chi le cerca le trova nel ricevitore dell'Etere.
- **Si sente davvero.** La musica del tuo palinsesto la compone il browser, genere per genere, e può accompagnarti mentre fai altro.
- **Il diario di bordo.** Ascolti ora per ora, programmi, musiche, città, dirette, notizie e tutte le volte che hanno bussato. E 224 traguardi.

![La diretta: il nastro, la lancetta e i quattro tasti](docs/img/diretta.jpg)

![Otto posti da cui trasmettere](docs/img/radio-studi.png)

![Il palinsesto della settimana](docs/img/palinsesto.jpg)

![Il cerchio si stringe: Roma, Tokyo, Parigi, Istanbul](docs/img/cerchio.png)

![Le settanta copertine](docs/img/copertine.png)

![Le stazioni e la classifica della settimana](docs/img/stazioni-radio.jpg)

![Il diario di bordo](docs/img/bordo-radio.jpg)

<img src="docs/img/radio-telefono.jpg" width="640" alt="Dal telefono: lo studio, il palinsesto e una diretta">

## Il centralino

In fondo a un corridoio c'è un vecchio quadro telefonico: trentadue spie, sessanta spine, un odore di polvere calda. Chi lo riaccende può chiamare gli abitanti e **parlarci dal vivo**. Si sceglie chi fingere di essere, che cosa si vuole sapere, e quando riagganciare.
Si gioca tutto a pulsanti. È tutto inventato: niente di quello che c'è scritto serve fuori di qui.

![Il quadro: le spie accese, gli incarichi, il numero difficile](docs/img/centralino.jpg)

- **Risponde chi c'è.** I 365 abitanti hanno i loro orari: a quell'ora qualcuno dorme, qualcuno guida, qualcuno sta dietro un bancone. Si vede dove si trovano mentre parlano, con la loro ora e il loro tempo. Se non possono rispondere, c'è la segreteria.
- **Sedici voci.** La propria e altre quindici: il numero sbagliato, il pacco, il sondaggio, gli oggetti smarriti, l'oroscopo, il coro che cerca un basso. Sei si sanno fare dall'inizio; le altre si imparano pagando, o gratis da chi fa quel mestiere e si fida di te.
- **Nove motivi.** Gli orari, le amicizie, una voce che gira, il lavoro, un segreto, una mano. Oppure due parole e basta, un avviso, delle scuse. Ognuno ha tre gradini: più la persona si scioglie, più dice.
- **Che cosa c'è sotto una frase.** Chi parla si sfoga, dubita, si vanta, ha fretta, tace. Si risponde in cinque modi, contano il momento e il carattere. Ogni tanto arriva una domanda a trabocchetto, e chi conosce davvero quella persona sa rispondere.
- **La fiducia e il sospetto.** Le due barre salgono insieme. A sospetto pieno la voce è bruciata: in quella città se ne ricordano per tre giorni, e quella persona di più. Il nastro toglie una risposta sbagliata; con «senza fretta» sparisce il conto alla rovescia.
- **Chi chiama te.** Ventitré storie arrivano da sole sulle spie: una suocera al binario sbagliato, un taxi che cerca un indirizzo, qualcuno che vuole solo parlare. Si sceglie come andare avanti.
- **Gli incarichi e il numero difficile.** Ogni giorno qualche abitante chiede una telefonata fatta in un certo modo. Ogni settimana c'è un numero a cui non risponde quasi nessuno.
- **Il turno alle spine.** Un minuto alla volta, due volte al giorno: chi chiama dice che cosa cerca, e va collegato alla destinazione giusta fra dodici. Il server rifà lo stesso turno e dà il voto.
- **Se qualcuno ascolta.** Le telefonate finite male fanno rumore, e la Guardia può mettersi sulla linea. Si cambiano le spine, si tace per qualche ora, si recita una conversazione noiosissima, o si chiede a chi lavora lì dentro.
- **Serve al resto del gioco.** Quello che si ottiene finisce nella scheda della persona, nel giro di conoscenze, nei casi dell'agenzia, nelle sedi, fra le notizie della radio.
- **Una stanza da arredare e un registro.** Quattro attrezzi da migliorare, telefoni, luci, pareti e compagnia. Il registro tiene voci, motivi, caratteri, ore, città, le telefonate riga per riga e un quaderno con 116 frasi da raccogliere. E 212 traguardi.

![Una telefonata: dove si trova, che cosa dice, le due barre](docs/img/telefonata.jpg)

![Nove posti in cui squilla un telefono](docs/img/telefoni.png)

![Il turno alle spine](docs/img/turno-spine.jpg)

![Le sedici voci](docs/img/voci.jpg)

![La stanza del centralino, dal primo giorno all'ultima miglioria](docs/img/stanze-centralino.png)

![Il registro delle telefonate](docs/img/registro-centralino.jpg)

<img src="docs/img/centralino-telefono.jpg" width="640" alt="Dal telefono: il quadro, una telefonata e un turno">

## Il furgone

In un cortile c'è un vecchio furgone del pane, e le chiavi sono nel forno. Diventa quello che serve: un'officina, una casa, una camera oscura. Si allestisce casella per casella, si vernicia, si guida da una città all'altra. E quando si ferma, con l'insegna giusta sulla fiancata, nessuno si chiede che cosa ci faccia lì.
Anche qui è tutto inventato e si gioca a pulsanti: niente di quello che c'è scritto serve fuori dal gioco.

![Il cortile: come sta il furgone, chi c'è in strada, chi ha bisogno di un passaggio](docs/img/furgone.jpg)

- **Otto modelli.** Pagnotta, Calabrone, Lumaca, Sorbetto, Espresso 9, Sirena, Stambecco, Silenzio. Cambiano velocità, tenuta, robustezza e spazio, ma soprattutto il carattere: al camioncino dei gelati la gente si avvicina da sola, davanti all'ambulanza in pensione tutti si scostano. Ognuno ha pezzi e una vernice che gli altri non possono avere.
- **Trentotto pezzi.** Periscopio, bobine, camera oscura, branda, fornello, giardino pensile, cuccia del gatto. Occupano una o due caselle, e chi trasporta merce ha bisogno di caselle vuote. Dieci coppie, vicine, rendono di più.
- **La carrozzeria.** Venti colori per il corpo e la rifinitura, diciannove motivi, sei tipi di ruote, un nome sul portellone, gli adesivi delle città. Il furgone si sporca, si consuma, si lava e si ripara.
- **Novantacinque strade.** Uniscono tutte le 73 città, ventisette sono traghetti. Attraversano quattordici paesaggi, con l'ora e il tempo del posto. Al volante il motore spinge da solo: si sterza, si frena ai limiti, si suona a chi dorme. Il server rifà lo stesso viaggio e dà il voto. Con calma si arriva lo stesso.
- **Le veglie.** Tre al giorno. Si parcheggia in uno di otto posti e si guarda la via: a passare sono gli abitanti veri, con le loro giornate. Per ognuno servono un'occhiata, una frase e uno scatto. L'attenzione della strada sale, i nervi e la batteria scendono, e ogni tanto passa la Guardia.
- **Quindici insegne.** Panificio, idraulico, televisori, orchestra: ognuna convince in certi posti e a certe ore. Se qualcuno bussa al vetro, bisogna rispondere a tono con quello che c'è scritto fuori.
- **I lavori e gli incontri.** Passaggi, trasporti, roba delicata, ritratti chiesti da un parente lontano. E ventisei incontri lungo la strada, ognuno con le sue scelte.
- **Il registro.** Viaggi con la scatola nera, veglie con la curva dell'attenzione, chilometri per modello, paesaggi, strade fatte, persone viste. Con la rivista fanno 336 traguardi.

![Una veglia: la via dal finestrino, chi passa, il taccuino](docs/img/veglia.jpg)

![Gli otto modelli nel cortile](docs/img/furgoni.png)

![Al volante: sei dei quattordici paesaggi](docs/img/strade-furgone.png)

![Gli interni, casella per casella](docs/img/interni-furgone.jpg)

<img src="docs/img/furgone-telefono.jpg" width="640" alt="Dal telefono: il cortile, la guida, la rivista">

### L'altro furgone

Nel mondo ce n'è un secondo, con la faccia tonda, tre antenne e le tende tirate. Dentro vivono John, Melvin e Ringo, che stampano **Tiratura Solitaria**. È un omaggio: chi li riconosce saprà il perché, chi non li conosce trova tre persone con cui è bello passare la notte.

- **Una rivista vera.** Esce ogni due giorni, uguale per tutti, e parla di quello che succede nel gioco. Ci sono una copertina, notizie, una fotografia, consigli di ferraglia, lettere degli abitanti, annunci, e la colonna di qualcuno che si firma ogni volta in un altro modo.
- **Si leggono, si trovano, si conoscono.** Il loro furgone gira per le città: chi è abbonato sa sempre dove, gli altri vanno a voci. Ci si bussa, e con la fiducia arrivano diciotto confidenze.
- **Si lavora con loro.** Consegne, passaggi, bozze con una riga falsa da trovare controllando il mondo. I ritratti delle veglie diventano articoli: a volti coperti, con nome e cognome, o lasciando decidere a John.
- **E si gioca.** Ringo ha un sotterraneo di sette stanze, con i dadi e un drago in fondo.

![Tiratura Solitaria, un numero aperto](docs/img/rivista.jpg)

![I tre, e quello che raccontano](docs/img/tre-della-rivista.jpg)

![Otto copertine](docs/img/copertine-rivista.png)

## Il processo

Prima l'arresto era una multa e un conto alla rovescia. Adesso apre una causa: quello che la Guardia ha portato via è sotto sequestro provvisorio, e ci sono sette giorni per presentarsi in aula e riprenderselo. Chi non ha guai con la legge trova comunque da fare: cause degli abitanti, un posto in giuria, una causa celebre alla settimana.
La procedura è inventata e si gioca a pulsanti: niente di quello che c'è scritto è un consiglio legale.

![Il corridoio del tribunale, con la propria causa in attesa](docs/img/tribunale.jpg)

- **Leggere, e trovare quello che non torna.** Chi testimonia dice quattro frasi. Una può essere falsa, e nel fascicolo c'è un solo atto che la smentisce: il bollettino del tempo, la ricevuta del veterinario, il foglio delle presenze. Si contesta la frase giusta con l'atto giusto. Se qualcuno resta sul vago bisogna insistere, e se dice la verità la mossa migliore è non fare domande.
- **La giuria.** Sette abitanti veri della città, con il loro carattere. Alla giuria si parla con quattro toni (ragionare, commuovere, sdrammatizzare, citare la legge), e nessuno piace a tutti. Per vincere servono quattro voti.
- **Chi ti affianca.** Nove persone con la toga, dalla difesa d'ufficio, gratuita, a chi ha passato vent'anni dalla parte dell'accusa. Ognuna ha una mossa da usare una volta per udienza, e le più ricercate accettano solo chi ha già vinto qualche causa.
- **Chi giudica.** Otto giudici con le loro manie. Ogni contestazione sbagliata consuma la loro pazienza.
- **Prepararsi.** Elenco dei testimoni, perizie, domande in giro sulla giuria, un'amicizia che parla per te, una sedia da ricusare. C'è anche una strada scorretta, che può finire peggio. E ci si veste: otto abiti, ognuno con i suoi estimatori.
- **Accordi, condanne, ricorsi.** Prima dell'udienza si può trattare e firmare. Dopo una condanna si sceglie fra la multa, tre lavori utili che restituiscono una parte del sequestro, e un ricorso con un'altra aula. Chi non si presenta perde quello che era già sotto sequestro, e niente di più.
- **Le cause degli altri.** Tre al giorno, dalla difesa o dall'accusa: ventotto storie, dal distributore generoso alla torta dell'anno. Alla fine si scopre com'era andata davvero.
- **In giuria.** Una volta al giorno si legge un fascicolo e si vota.
- **La causa celebre.** Una alla settimana, uguale per tutti, con la classifica.
- **Rossi e blu.** Chi gioca blu può depositare una memoria contro chi è sotto processo: in aula arriva un testimone in più, o una giuria meno paziente.
- **Il registro.** Udienze, voti, contraddizioni trovate, giudici incontrati, ultime sentenze. E 220 traguardi.

![Il momento della contestazione](docs/img/colpo-di-scena.jpg)

![Quattro aule, a ore diverse e con il tempo che fa](docs/img/aule.png)

![Preparare la propria causa](docs/img/causa.jpg)

![La sentenza](docs/img/sentenza.jpg)

<img src="docs/img/tribunale-telefono.jpg" width="640" alt="Dal telefono: il corridoio, l'udienza, la sentenza">

## Doppia vita

Un'identità è un nome, un mestiere, una faccia e dodici cose da raccontare sempre allo stesso modo. Si inventa nella scheda «Identità», si porta fuori, e si tiene in piedi a memoria: gli abitanti ricordano quello che hanno sentito, e chi si conosce ne parla.

![Il camerino: l'armadio, le parrucche, lo specchio, il sughero](docs/img/camerino.jpg)

- **Nascere.** Un nome, uno di dodici mestieri, una faccia, un vestito, quattro fatti e un'abitudine. Le altre otto risposte nascono quando qualcuno le chiede, e da quel momento sono vere. La prima identità è gratis; se ne tengono fino a tre.
- **Uscire.** Cinque uscite al giorno in otto posti, ognuno con il suo regalo: una voce, qualche credito, un po' di calore in meno. Si parla con abitanti veri, che chiedono di te, del mestiere, o aspettano di vedere come ti comporti. Mentre sei fuori il fascicolo resta a casa; al massimo c'è un foglietto nella manica.
- **I fili rossi.** Se due persone che si conoscono hanno sentito storie diverse, il fascicolo lo segnala con un conto alla rovescia: si può andare da chi ha la versione sbagliata e rimediare. Se invece le versioni combaciano, l'identità diventa più solida.
- **Farsi riconoscere.** Chi ti ha già visto con un altro nome può accorgersene. Si nega, ci si inventa una parentela, o si dice la verità. Due identità con lo stesso trucco si somigliano, e chi ne descrive una descrive anche l'altra.
- **Bruciare.** A cento sospetti qualcuno ha capito, e c'è un giorno per decidere: sparire, confessare, giurare di essere gemelli.
- **Gli inviti.** Ventiquattro serate, tre al giorno, pagate meglio e più difficili. Metà cercano un mestiere preciso.
- **Il guardaroba.** Dodici facce, otto trucchi, dieci vestiti: novantasei ritratti. Un vestito in tono con il mestiere attutisce ogni sospetto.
- **Abitudini e documenti.** Un gesto al giorno, sempre uguale, e carte via via più credibili.
- **Altrove.** Con addosso il mestiere giusto si dà meno nell'occhio nelle sedi, si parla meglio al centralino e si rischia meno alla frontiera. Se una visita finisce male, la colpa può restare a quel nome.
- **Due facce.** Una al giorno: cinque o più persone raccontano qualcuno, e due ricordi non possono essere veri insieme. Poi si avvisa chi ha due vite, o lo si segnala.
- **Il registro.** Uscite, risposte, posti, argomenti che ricordi meglio, vite precedenti. E 236 traguardi.

![Otto posti dove essere qualcun altro](docs/img/posti.png)

![Il fascicolo, con i fili rossi](docs/img/fascicolo-identita.jpg)

![Una sera alla sala delle feste](docs/img/uscita.jpg)

![Due facce: quali ricordi non stanno insieme?](docs/img/due-facce.jpg)

![Un nome che brucia](docs/img/nome-che-brucia.jpg)

![Novantasei ritratti: dodici facce, otto trucchi](docs/img/volti-identita.png)

<img src="docs/img/identita-telefono.jpg" width="640" alt="Dal telefono: il camerino, un incontro, il fascicolo">

## Il registro

Quanti passi, quante porte, quanti crediti: la scheda «Registro» ne tiene il conto, e ne fa un posto dove stare. Niente è inventato: se un numero c'è, è successo. Il conto comincia dal giorno in cui questa versione arriva; per quello che c'era prima valgono i totali della Carriera.

![La sala strumenti: dieci apparecchi alla parete, il registratore, il blocco, il diapason](docs/img/sala-strumenti.jpg)

- **La sala strumenti.** Dieci posti alla parete e quattordici apparecchi, dall'indicatore ad ago al planetario da scrivania. Per ognuno si sceglie che cosa misura (venticinque misure e sette letture dal vivo), su quanto tempo, in quale delle otto finiture e in che posto. Tre sono gratis. Anche gli oggetti sul banco si toccano, e fuori dalla finestra c'è l'ora della città dove sei.
- **La taratura.** Dopo sei giorni uno strumento comincia a sbagliare, e un cartellino giallo lo dice. Si ascoltano due suoni: più sono lontani, più in fretta battono. Quando il battito sparisce, è tarato. Sei giri al massimo, e i battiti si leggono anche a occhio.
- **Le scatole nere.** Ogni connessione lascia un nastro: la rotta sul mondo, il monitor che risale i rimbalzi, e che cosa hai fatto, secondo per secondo. Si ferma, si scorre, si accelera. Restano le ultime novanta, più venticinque messe da parte.
- **Andamento e conti.** Giorno per giorno, ora per ora, fino a un anno. I crediti divisi per provenienza e destinazione. Ogni grafico ha un mirino, funziona da tastiera e si apre come tabella; tutto si scarica in CSV.
- **Primati e stile.** Sedici primati, con quello che c'era prima. Otto direzioni dicono che tipo sei, da sempre e nell'ultimo mese: «Chiave inglese che non lascia log», per esempio.
- **Contro di me.** L'avversario è la tua settimana media. Quindici misure, tre livelli, tre scommesse alla volta. E ogni giorno tre domande a cui rispondere a occhio.
- **Il bollettino.** Esce il lunedì: un titolo, qualche riga scritta da chi legge i pennini, e i numeri accanto a quelli della settimana prima.
- **Il Reticolo.** La guerra, la fiducia nella Guardia, la Borsa e le connessioni di tutti, giorno per giorno. Più il tuo posto in quattro classifiche e un confronto con chi vuoi.

E 140 traguardi.

![Quattordici strumenti](docs/img/strumenti-registro.png)

![Una scatola nera: la rotta, il monitor, quello che è successo](docs/img/scatola-nera.jpg)

![Taratura a orecchio](docs/img/taratura.jpg)

![I conti](docs/img/conti.jpg)

![L'andamento](docs/img/andamento.jpg)

![Contro di me: tre domande a occhio e le scommesse](docs/img/contro-di-me.jpg)

![Il bollettino della settimana](docs/img/bollettino.jpg)

<img src="docs/img/registro-telefono.jpg" width="640" alt="Dal telefono: la sala strumenti, una scatola nera, le scommesse">

## Il tempo che fa

Il Reticolo ha un'atmosfera. Alte e basse pressioni si spostano sul mondo con i loro fronti, e ogni città ha il tempo che le tocca. Non è uno sfondo: chi guarda prima di uscire arriva prima.

![La terrazza al tramonto, con dodici strumenti](docs/img/terrazza.jpg)

- **Il tempo pesa.** Neve, nebbia e temporali rallentano viaggi e furgone, ognuno a modo suo: la nebbia ferma gli aerei, il vento le navi, la neve i treni. Il tempo disturba le onde corte, porta ascolti alla radio pirata e cambia la giornata di chi è per strada. Dove c'è un'allerta, i sistemi si guardano un poco meno.
- **La terrazza.** Dodici strumenti da comprare e da tenere in ordine: nidi, ghiaccio e ragnatele compresi. Più ne hai, e più a lungo guardi, più la tua previsione è precisa. E i palloni sonda, che poi cadono da qualcuno.
- **La carta del tempo.** Da ieri a fra tre giorni, con cielo, pressione, gradi, pioggia e vento. Si può confrontare la tua previsione con quella dell'Ufficio.
- **Previsioni in vendita.** Ventisei clienti, dalle spose alle mongolfiere, con nove domande diverse. Dici quanto sei sicuro e ti pagano di conseguenza. Ogni giorno c'è la sfida con l'Ufficio.
- **Guarda su.** Sedici nuvole da chiamare per nome e trentaquattro fenomeni da trovare, dall'arcobaleno al fulmine globulare, ognuno con la sua figurina.
- **I temporali.** Si inseguono su una mappa di campi e strade: due sonde da lasciare, tre foto, e la grandine da evitare. Quando fuori è sereno, si rigiocano quelli dell'archivio.
- **Le allerte.** Gli abitanti si danno da fare, e puoi farlo anche tu: trentatré gesti, compresi quelli di chi ne approfitta. Se nessuno si muove e l'allerta è rossa, la città resta al buio.
- **L'almanacco.** Sedici proverbi da mettere alla prova con i dati veri, il pennino degli ultimi trenta giorni e i primati del mondo.
- **Sulla mappa del Reticolo** il pulsante «Meteo» accende nuvole, fronti, fulmini e allerte.

E 188 traguardi.

![La carta del tempo, con le basse che hanno un nome](docs/img/carta-tempo.jpg)

![Guarda su: che nuvola è?](docs/img/guarda-su.jpg)

![Le sedici nuvole e i trentaquattro fenomeni](docs/img/figurine-cielo.png)

![A caccia di un temporale](docs/img/caccia-temporali.jpg)

![Le allerte](docs/img/allerte-meteo.jpg)

![L'almanacco](docs/img/almanacco.jpg)

![Il meteo sulla mappa del Reticolo](docs/img/meteo-mappa.jpg)

<img src="docs/img/meteo-telefono.jpg" width="640" alt="Dal telefono: la terrazza, la carta del tempo, un temporale">

## Il cielo sopra

Sopra le città del Reticolo girano ventuno satelliti, con orbite e orari veri: chi sta più in basso corre di più, e ognuno passa sopra casa tua quando tocca a lui. Basta un tetto, un'antenna fatta con due bacchette, e un po' di pazienza.

![Il tetto di notte, con le antenne](docs/img/orbite-tetto.jpg)

- **L'orario dei passaggi.** Ogni città ha il suo: chi arriva, a che ora, quanto alto, e se si vede anche a occhio nudo. In viaggio le antenne restano in valigia; arrivati altrove si sentono altri satelliti.
- **Si riceve a mano.** Mezzo minuto da un orizzonte all'altro: l'antenna segue il puntino, la manopola segue la voce che scivola. Quello che si raccoglie, riga per riga, è quello che si vede. Oppure si prenota una registrazione, e ci pensa il nastro.
- **Dieci attrezzi**, dal dipolo a V alla padella di una pizzeria. Ognuno apre una banda, toglie un po' di fruscio o aiuta la mira. Temporali e sole agitato si sentono anche nell'antenna.
- **Nuvole**, da portare all'Ufficio del tempo: migliorano anche le tue previsioni.
- **Fotografie a strisce**, da ricomporre. Poi si conta quello che c'è in uno di dodici posti e si decide che farne: venderle, mandarle ai giornali, avvisare chi ci abita, tenerle. Il mondo se ne accorge.
- **Voci.** Radioamatori dall'altra parte del pianeta, telefonate cadute a metà, e il Belvedere: tre persone, sei oblò e una lattuga. A furia di parlarsi ci si riconosce.
- **Gli spenti.** Cinque satelliti che nessuno ascolta più. Si legge la telemetria, si cerca il guasto in quel che resta del manuale, si manda un comando per passaggio. Chi ne sveglia uno gli dà il nome, e lo vedono tutti.
- **I numeri.** Sulle onde corte, a turno, otto voci leggono cifre. Si copiano a matita, anche senza audio. Per leggerli servono le pagine di un cifrario finite nei posti più strani, e quello che c'è scritto si scopre un foglietto alla volta.

E 160 traguardi, più due imprese.

![L'antenna segue il satellite sulla cupola del cielo](docs/img/orbite-antenna.jpg)

![Quello che è arrivato](docs/img/orbite-ricevuti.jpg)

![Chi sta girando, adesso](docs/img/orbite-mondo.jpg)

![Le cartoline di ventuno satelliti](docs/img/cartoline-satelliti.png)

![Dodici posti visti dall'alto](docs/img/posti-dall-alto.png)

![Il tavolo dei numeri](docs/img/orbite-numeri.jpg)

![Gli spenti](docs/img/orbite-spenti.jpg)

<img src="docs/img/orbite-telefono.jpg" width="640" alt="Dal telefono: il tetto, l'antenna, i numeri">

## Il robot

Sotto il banco c'è una scatola: un barattolo, due forchette, delle rotelle. Montato tutto insieme sta in piedi. Poi gli serve un nome, e da quel momento in casa c'è qualcuno.

![In casa, la sera](docs/img/robot-casa.jpg)

- **Cinquantasei pezzi** per sette posti: testa, corpo, gambe, braccia, occhi, voce, pila. Si trovano esplorando, dai cassonetti, al banco delle riparazioni e alla Lega, in cinque gradi e dodici vernici. Ognuno si vede addosso al robot, si consuma e si aggiusta.
- **Dodici difetti**, che si scoprono vivendoci insieme: zoppica, canticchia, si incanta. Hanno tutti un lato buono, e si possono togliere, ma poi mancano.
- **Fa domande.** Dove va la luce quando si spegne, se le scale vanno più su o più giù. Le risposte gli restano addosso: il carattere, fra sedici, glielo date voi.
- **Sei incarichi**: la guardia al gateway, dove rallenta chi entra e se ne ricorda la faccia; la vedetta davanti a una sede, da cui torna con i giri della ronda; cercare pezzi, fare visite, fare consegne, andare a spasso. E gli appostamenti nel furgone.
- **Dieci posti dove voi non passate**: condotti, cantine, un museo di notte, un traghetto in disarmo. La pianta cambia ogni giorno e in ogni città. Gli si mettono in fila i comandi, poi si guarda: li esegue tutti, anche quando era meglio di no.
- **La Lega della latta.** Tre mosse per ripresa, scelte prima di vedere quelle dell'altro. Undici avversari nuovi ogni settimana, otto stili da capire, e i robot degli altri giocatori. Si vince uno scolapasta.
- **Una mensola** con quaranta cimeli che non servono a niente, venti biglietti scritti per qualcun altro, un diario tenuto da lui. E qualche ricordo che non dovrebbe avere.

E 228 traguardi, più un'impresa.

![Al banco: i pezzi, le doti, le vernici](docs/img/robot-banco.jpg)

![In giro, con i comandi in fila](docs/img/robot-giro.jpg)

![Un sabato alla Lega della latta](docs/img/robot-ring.jpg)

![La classifica della settimana](docs/img/robot-lega.jpg)

![I cinquantasei pezzi](docs/img/robot-pezzi.png)

![Dieci posti dove voi non passate](docs/img/robot-posti.png)

![L'album](docs/img/robot-album.jpg)

<img src="docs/img/robot-telefono.jpg" width="640" alt="Dal telefono: in casa, al banco, in giro">

## Le stazioni di numeri

Di notte, sulle onde corte, qualcuno legge cifre a gruppi di cinque. Succede davvero, da decenni, e quasi nessuno ha mai spiegato perché. Nella scheda **Numeri** c'è una stanza con un ricevitore: si comincia girando la manopola.

![La stanza d'ascolto](docs/img/numeri-stanza.jpg)

- **Quaranta reti in onda, sempre diverse.** Nascono, cambiano e spariscono da sole, combinando 18 voci, 12 lingue, 10 sigle, otto cerimonie, 14 calendari e nove modi di cambiare frequenza, in sei gradi di rarità. Chi ne scheda una per primo può darle un nome, che vale per tutti.
- **Le onde corte si comportano da onde corte.** Di notte arrivano lontano le frequenze basse, di giorno quelle alte; sole, stagione, temporali e distanza decidono che cosa si sente, e da dove.
- **Copiare è un gesto.** Il segnale scivola e la mano lo segue. Quello che scappa resta un puntino, finché non arriva la replica.
- **Prevedere.** Il calendario si riempie di ascolti: da lì si ricavano i giorni, l'ora, la frequenza. Si prenota il registratore, e il giorno dopo si vede chi aveva ragione.
- **Trovare da dove parlano.** Ogni foglio dà una direzione, con il suo dubbio. Con l'orecchio di altre dieci città le fasce si incrociano. E poi ci sono i particolari sfuggiti al microfono: un gallo, un treno, una campana.
- **Capire il codice.** Al tavolo ci sono sette strade, ognuna un gioco a sé, tutte nate da errori di persone vere: un codice usato bene non si rompe. Chi ci riesce legge i messaggi, può andare a vedere sul posto, e decide che cosa farne.
- **Un Circolo di ascoltatori** che tiene quaderni, turni e un bollettino, e che lavora anche quando si gioca da soli.
- **Ventiquattro casi veri** in uno schedario a parte, ognuno con quello che si sa, quello che si crede, quello che resta aperto, e la fonte. Lì il gioco si ferma.

E 264 traguardi, più un'impresa.

![La mano sul segnale che scivola](docs/img/numeri-copia.jpg)

![La carta dei rilevamenti](docs/img/numeri-carta.jpg)

![Il calendario di una rete](docs/img/numeri-calendario.jpg)

![Al tavolo, su un foglio di cifre](docs/img/numeri-tavolo.jpg)

![Ogni rete ha la sua cartolina, composta da quello che se ne sa](docs/img/numeri-schede.png)

![Lo schedario dei casi veri](docs/img/numeri-archivio.jpg)

![Le ventiquattro buste](docs/img/numeri-casi.png)

<img src="docs/img/numeri-telefono.jpg" width="640" alt="Dal telefono: la stanza, la copia, la carta">

## Le immagini a scansione lenta

C'è chi trasmette fotografie con un fischio: una riga alla volta, un minuto a immagine. Succede davvero, dalla fine degli anni Cinquanta. Nella scheda **Immagini** c'è uno studio con un monitor, un tavolo di luce, una telecamera e un filo per appendere le stampe.

![Lo studio](docs/img/immagini-studio.jpg)

- **Una quarantina di stazioni alla volta, sempre diverse.** Sedici specie: persone, fari, una base al polo, una nave, una scuola, un'agenzia di stampa, un osservatorio, chi colleziona gatti. Ognuna ha i suoi orari, il suo formato fra dodici, la sua cornice e uno di 24 difetti.
- **Ricevere è un gesto.** L'immagine scende e la nota scivola: va tenuta fra due staffe. Il filtro stretto toglie neve e colore. Quello che manca si recupera unendo un'altra ricezione, e il monitor può restare acceso di notte.
- **Il tavolo di luce.** Si sceglie il formato, se l'intestazione non si è sentita; si raddrizza; si rimette il bordo al suo posto.
- **Leggere, in sette modi.** La luce, il tempo, le strade, l'inclinazione, i passaggi di mano, il pezzo rifatto, la tinta che nasconde altro. Le risposte escludono le città una dopo l'altra, finché si può dire da dove trasmettono.
- **Trasmettere.** Un cartello composto a mano, il cielo, la strada, la propria stanza, il robot, una foto del telefono. Prima si chiede se la frequenza è libera. Chi guarda risponde e manda la sua, e col tempo diventa un corrispondente, con i suoi gusti. Si ricevono anche le immagini degli altri giocatori.
- **Quello che si vede è il mondo del gioco:** 73 città con la loro ora e il loro tempo, botteghe, persone, animali, più 48 soggetti disegnati apposta.
- **Trenta serie** con l'attestato, una mostra a settimana, e qualche immagine che qualcuno rivorrebbe indietro.
- **Venti casi veri** in uno schedario a parte, ognuno con la sua fonte.

E 268 traguardi, più un'impresa.

![Un'immagine che arriva, e la nota da tenere fra le staffe](docs/img/immagini-riceve.jpg)

![La stessa immagine sul tavolo di luce, letta con il formato sbagliato](docs/img/immagini-tavolo.jpg)

![Un cartello pronto a partire](docs/img/immagini-trasmetti.jpg)

![I corrispondenti](docs/img/immagini-corrispondenti.jpg)

![I quarantotto soggetti nuovi](docs/img/immagini-soggetti.png)

<img src="docs/img/immagini-telefono.jpg" width="640" alt="Dal telefono: lo studio, la ricezione, i corrispondenti">

## Il traffico nel cielo

Ogni aereo dice il proprio nome a tutti, di continuo: succede davvero, e chi vuole sta a sentire. Nella scheda **Traffico** c'è una soffitta con uno schermo tondo, un'antenna, un lucernario e un quaderno.

![La soffitta](docs/img/traffico-soffitta.jpg)

- **Un cielo sempre diverso, e che torna.** 64 modelli in 14 famiglie, 40 compagnie, 26 mestieri, sette verniciature. Migliaia di macchine nascono dal seme, e ognuna ha la sua vita: il codice non cambia mai, il resto sì. Si possono seguire per anni, sulla lavagna.
- **Agganciare è un gesto.** L'antenna insegue l'aereo mentre i messaggi si accavallano: se ne ascolta uno alla volta, e servono codice, nome, quota, rotta e meta.
- **Il lucernario.** Chi passa vicino si vede davvero, con l'ora e il tempo della città. Si riconosce dalla sagoma, o dal rumore se c'è nebbia, e si fotografa.
- **Le indagini.** Quando il foglio e il cielo non vanno d'accordo si apre un fascicolo. Otto letture (la traccia, il registro, il codice gemello, il ritardo fra tre tetti, l'eco, il vento, la macchia, il disegno) e sei verdetti. Quasi sempre è un guasto, e gridare al falso costa fiducia.
- **Le luci nel cielo.** Ogni tanto qualcuno racconta di avere visto qualcosa. Otto prove, poche ore di notte, quattordici spiegazioni. E «non lo so», che è una risposta anche quella.
- **I tetti.** Si affittano ricevitori vicini e lontani: con tre si misura, con uno in un'altra città si ascolta il cielo di là. E si può affittare il proprio.
- **Chi chiede aiuto.** A volte da lassù serve una voce calma. Si finisce sempre a terra, tutti interi.
- **Tocca il resto del mondo.** Gli elicotteri della Guardia, le trattative fra aziende e la Borsa, chi viaggia, chi abita sotto le rotte, il robot alla finestra.
- **Trenta serie**, dieci attrezzi, sei gradi, e **trenta casi veri** in archivio, dieci dei quali sulle luci nel cielo, ognuno con la sua fonte.

E 308 traguardi, più un'impresa. È tutto inventato: nessun dato di volo reale, nessun collegamento a siti esterni, e si ascolta soltanto.

![Lo schermo tondo](docs/img/traffico-schermo.jpg)

![L'aggancio: l'antenna sull'aereo, un messaggio alla volta](docs/img/traffico-aggancio.jpg)

![Un passaggio al lucernario, col temporale](docs/img/traffico-finestra.jpg)

![Il quaderno](docs/img/traffico-quaderno.jpg)

![Una lettura: nel punto dichiarato, il radar vede qualcosa?](docs/img/traffico-indagine.jpg)

![Una luce nel cielo](docs/img/traffico-luce.jpg)

![I sessantaquattro modelli](docs/img/traffico-aerei.png)

<img src="docs/img/traffico-telefono.jpg" width="640" alt="Dal telefono: la soffitta, l'aggancio, il quaderno">

## La sala d'ascolto

Qui parlano in tanti, fra loro, e non sanno che qualcuno ascolta. Nella scheda **Sala** il gioco non è leggere le parole: è capire chi sono, e poi dirlo a qualcuno sapendo quanto se ne è sicuri.

![La Sala](docs/img/sala-stanza.jpg)

- **La busta.** Qualcuno vuole sapere chi si parla di nascosto in una città, da dove, che cosa prepara e quando. Si può accettare, rifiutare o chiedere perché. Una pratica breve si chiude in dieci minuti, una grande dura giorni.
- **La catena.** Sei posti e 22 pezzi, fra antenne, cavi, filtri, ricevitori e registratori. La combinazione migliore non esiste: chi sente lontano è sordo da vicino.
- **La notte.** Un rotolo di carta con una notte intera di segni. Si mettono gli spilli su quelli giusti, confrontandoli con il campione.
- **Le mani.** Ognuno batte a modo suo: linee lunghe, pause larghe, un inciampo. Cambiano nome, la mano resta.
- **Il sughero.** Un filo per ogni chiamata, e dalla forma si capisce chi comanda. Sulla carta si incrociano le direzioni prese dai balconi degli amici.
- **La notizia inutile.** Se ne racconta una innocua a una persona sola e si aspetta di sentirla tornare. Prima o poi, però, se ne accorgono: cambiano nomi, tacciono, recitano.
- **Il rapporto.** Quattro frasi, e accanto a ognuna una di sette parole, da «quasi certo» a «quasi escluso», con il suo numero. Dopo qualche ora il mondo risponde. Si guadagna di più a essere sicuri quando si ha ragione, e prudenti quando non si può sapere. «Non lo so» vale sempre qualcosa.
- **La curva.** Quando scrivi «probabile», succede davvero sette volte su dieci? Il gioco se lo ricorda.
- **Quasi sempre è una storia buffa.** Ventiquattro ragioni per parlarsi di nascosto, dal formaggio di contrabbando alla festa a sorpresa. E a volte non è nessuno: è un forno.
- **In compagnia.** Tre persone di turno che danno la loro stima, un gatto, una caffettiera, e una ricerca comune ogni settimana. Da soli funziona lo stesso.
- **Dodici lezioni** in valigetta, **trenta serie** e **venti casi veri** in archivio, ognuno con le sue fonti.

E 312 traguardi, più un'impresa. Le reti e chi le abita sono inventati: il gioco non si collega a nessuna radio vera e non legge mai i messaggi di chi gioca.

![La stanza, in una notte di pioggia](docs/img/sala-notte.png)

![Il rotolo della notte](docs/img/sala-rotolo.jpg)

![Di chi è questa mano?](docs/img/sala-mani.jpg)

![Il sughero: chi chiama chi](docs/img/sala-sughero.jpg)

![Le direzioni sulla carta](docs/img/sala-carta.jpg)

![Il rapporto, con quanto se ne è sicuri](docs/img/sala-rapporto.jpg)

![Com'è andata](docs/img/sala-esito.jpg)

![La catena d'ascolto](docs/img/sala-catena.jpg)

![I ventidue pezzi della catena](docs/img/sala-pezzi.png)

<img src="docs/img/sala-telefono.jpg" width="640" alt="Dal telefono: la Sala, le mani, il sughero">

Alcune idee di questa parte, come la catena da montare e il giro completo dalla richiesta alla risposta, nascono da [Game_SIGINT](https://github.com/YD1RUH/Game_SIGINT) di YD1RUH (licenza MIT): grazie. Codice, testi e disegni sono tutti di AETHER.

## Sul posto

Dietro ogni nodo c'è un edificio, e adesso ci si può entrare di persona: **384 sedi vere in 73 città**, più 66 sale calcolo sotto terra. Si vedono dall'alto,
con le stanze del loro mestiere, le guardie con la torcia, le telecamere che girano. Il tempo passa solo quando ti muovi: si può pensare, chiudere la pagina a metà e
riprendere il giorno dopo. Si apre dalla voce Sul posto. È tutto inventato: niente di quello che c'è scritto serve fuori di qui.

![Sei sedi: un casinò di notte, una clinica di giorno, la Borsa durante un inseguimento, una scuola, una sala calcolo sotto terra, un albergo durante la ronda](docs/img/sedi.png)

- **Trenta mestieri, trenta posti diversi.** Il casinò non spegne mai le luci, in biblioteca il parquet scricchiola, nella centrale elettrica il rumore copre i passi, le banche hanno i raggi
  nella sala e il banco dei pegni un cane. Dieci piante, quindici tipi di stanza, 113 arredi. La stessa sede ha sempre la stessa pianta: chi ci torna la conosce già.
- **Di notte e di giorno.** L'ora è quella vera della città. Di notte ci sono solo le guardie; di giorno ci lavora la gente che conosci, e si passa con una scusa e il vestito giusto.
- **Vedere, sentire, nascondersi.** Chi guarda ha un cono, chi ascolta un raggio, il buio dimezza tutto. Ci sono armadi, ceste e condotti dell'aria. L'allerta sale quando qualcosa non torna,
  e se suona l'allarme arrivano da fuori.
- **Porte e serrature.** Chiavi, badge, tastierini da indovinare guardando i tasti consumati, casseforti a tre ghiere da ascoltare. Oppure si aspetta che apra qualcun altro.
- **Dieci attrezzi e cinque divise.** Monete da far rotolare, bombolette per le telecamere, camomilla per chi fa la notte, bocconcini per il cane. Una divisa apre certe stanze e ne tradisce altre.
- **Parlare.** Dieci modi di attaccare discorso, e sei di cavarsela quando ti prendono: correre, trovare una scusa, contare su un'amicizia.
- **Il pezzo forte.** Ogni mestiere ne ha uno, in una teca: trenta trofei con la loro storia. Si vendono, si restituiscono in una busta o si tengono sulla mensola.
- **Prima di entrare.** Ci si può appostare, chiedere a chi ci lavora o guardare dal Reticolo: si torna con la pianta, i giri, i turni, un codice o un badge.
- **Commissioni.** Abitanti che rivogliono una cosa loro: un quaderno, la pagina quattro di un contratto, il libretto di un gatto.
- **Collaudi autorizzati.** Un'azienda chiede di provare la sua sicurezza, con il permesso scritto. Si annotano i difetti e si scrive il rapporto con i rimedi giusti.
- **Ronde.** Una notte dall'altra parte, con la torcia e le chiavi: qualcuno è entrato, e bisogna trovarlo prima dell'alba. Poi tocca a te decidere che cosa farne.
- **Il registro.** Trentadue voci, da dove entri, come va a finire, le città, e le ultime uscite ridisegnate sulla pianta azzurra, passo per passo.

![Di notte in un emporio di Roma, davanti alla cassaforte](docs/img/sul-posto.jpg)

![Una notte di guardia al Controllo del Traffico](docs/img/ronda.jpg)

![Il registro: le ultime uscite sulla pianta, e i numeri](docs/img/registro-sedi.jpg)

![La mensola dei trofei](docs/img/trofei.jpg)

<img src="docs/img/sul-posto-telefono.jpg" width="640" alt="Dal telefono: gli uffici di notte e la cassaforte">

## Istantanee

Nel telefono che hai in tasca c'è **Davanzale**, dove la gente appende le foto della sua giornata: circa 320 al giorno, da 73 città. Non sono figurine a caso: chi scatta è un abitante
che in quel momento è davvero lì, a quell'ora, con quel tempo. Si apre dalla voce Telefono, dalla strada di una città o dalla scheda di una persona.

![Dodici foto da Davanzale: strade, tavoli, animali, un finestrino, quattro fototessere, i tetti, un bar](docs/img/davanzale.png)

- **Il muro.** Tutto il mondo, chi segui, la tua città, le tue. Si mettono cuori, si commenta con il tono che ti pare giusto, e dopo qualche gentilezza ci si conosce davvero:
  la persona finisce in rubrica, con tutto quello che ne segue.
- **Quello che non si doveva vedere.** Sui tavoli ci sono 38 oggetti, e sette di loro sono un guaio: una parola d'ordine su un foglietto, una tessera, i turni di guardia. Si trovano con la lente.
  Poi scegli: avvisare chi ha scattato, approfittarne, fare finta di niente. Avvisare conviene almeno quanto approfittarne.
- **La macchina fotografica.** Il mirino guarda la scena viva: passa il tram, il gatto si ferma, cambia la luce. Cinque stelle si prendono con il momento, la composizione, l'ora e la pellicola
  giusta. Si scatta in strada, dai tetti, nelle botteghe aperte e dal finestrino di treni, navi e aerei.
- **Otto pellicole e un teleobiettivo.** Bianco e nero, seppia, notte, diapositiva, neon, infrarosso, istantanea: ognuna dà il meglio con un soggetto o un cielo diverso.
- **Che farne.** Si appendono (tre al giorno), si consegnano a chi cerca proprio quella, si mandano alla mostra della settimana. Prima di pubblicare si possono coprire i volti:
  chi si riconosce a volte scrive, e non sempre per ringraziare.
- **Tre indagini al giorno.** Dov'è stata scattata, se il racconto torna, chi è nella folla, quale foto è di troppo, qual è l'animale smarrito, che cosa è stato ritoccato. Si risolvono guardando.
  E non tutti quelli che chiedono «dove vive?» meritano una risposta.
- **Messaggi.** Chi hai conosciuto, chi vorrebbe conoscerti, e qualcuno che finge: premi mai vinti, vecchi amici senza nome, collegamenti con una lettera sbagliata.
- **Il registro.** Diciotto conteggi, il pubblico giorno per giorno, le ore in cui scatti, stelle, luci, cieli, pellicole, le cose fermate e un album con ventisette animali.

![Il muro di Davanzale](docs/img/davanzale-muro.jpg)

![Nel mirino: la strada vera di una città, adesso](docs/img/macchina-foto.jpg)

![La stessa strada con otto pellicole](docs/img/pellicole.png)

![Dodici tavoli: colazione, un giradischi, una scacchiera, una scheda da saldare, una valigia, un'iguana](docs/img/tavoli.png)

![Un'indagine: una di queste foto non viene dalla stessa città](docs/img/indagini.jpg)

![Il registro delle foto](docs/img/registro-foto.jpg)

<img src="docs/img/istantanee-telefono.jpg" width="640" alt="Dal telefono: il muro, il mirino, i messaggi">

## Cose rotte

Hai un banco, un saldatore e una porta che si apre. La gente entra con quello che non funziona più: una radio del 1962, un televisore arancione, la segreteria con dentro una voce che non c'è più.
Si apre dalla voce **Riparazioni**.

![Il banco: la parete degli attrezzi, i lavori in attesa, la tazza, il gatto](docs/img/bottega.jpg)

![I ventiquattro apparecchi, dal 1961 al 1989](docs/img/apparecchi.png)

- **Ventiquattro apparecchi, ognuno con il suo circuito.** Da dieci a diciassette pezzi collegati per davvero: se la corrente non passa dal raddrizzatore, tutto quello che c'è dopo resta spento. Si accende,
  si guarda che cosa manca, e si risale fino al colpevole. Trentuno tipi di pezzo, sei modi di guastarsi.
- **Gli strumenti non danno la risposta.** La lente mostra i segni, il tester la tensione, l'oscilloscopio la forma di un segnale, la mano e l'orecchio il resto, la termocamera chi scalda. Ogni misura prende minuti,
  e il cliente guarda l'orologio.
- **Le mani.** Cambiare, pulire, regolare, risaldare. Lo stagno è un gesto: si tiene premuto e si stacca nel punto giusto, che cambia da pezzo a pezzo. Chi preferisce può lasciar fare alla mano, senza fretta.
  Cinque apparecchi hanno dentro l'alta tensione: prima si scaricano, poi si toccano.
- **Quattro mestieri.** Riparare; recuperare una memoria e decidere se guardarci dentro; dire soltanto che cosa si è rotto; rifare un apparecchio con il colore e la modifica che qualcuno sogna.
- **Il conto lo fai tu.** Prezzo pieno, solo i pezzi, oppure niente. Chi torna a casa contento si ricorda di te, e diventa una persona che conosci.
- **Quello che era rimasto dentro.** Un biglietto, un anello, una microspia, un formicaio: ventisei cose dimenticate, e ognuna chiede una decisione.
- **La piazza e la discarica.** In ogni città c'è un mercatino, più affollato nel suo giorno di mercato, con chi vende, chi guarda e il tempo che fa. Si tratta sul prezzo, e tre edizioni rare aspettano chi ha l'occhio.
- **La mensola.** Quello che ripari per te si vende, si regala, si usa ogni giorno, si vernicia e si modifica: dodici colori, sedici adesivi, 48 modifiche. Anche il banco si arreda, fino alla tazza e a chi ti fa compagnia.
- **La sfida della settimana.** Lo stesso apparecchio con gli stessi tre guasti per tutti: vince chi ci mette meno.
- **Il registro.** Stelle, ore, guasti, pezzi cambiati, scosse, viti avanzate, quanto conosci ogni modello, e il diario dei lavori.

![Sul banco: la scheda del televisore, con i puntali del tester](docs/img/banco.jpg)

![Quattro delle ventiquattro schede: un sintetizzatore, un contatore di radiazioni, una console, un giradischi](docs/img/schede.png)

![Il mercatino, con la neve, la pioggia, la nebbia e il sole](docs/img/mercatino.png)

![Chi aspetta, con le cose rotte in mano](docs/img/clienti.jpg)

![La mensola: quello che funziona, e che adesso è tuo](docs/img/mensola.jpg)

![Il registro del banco](docs/img/registro-banco.jpg)

<img src="docs/img/banco-telefono.jpg" width="640" alt="Dal telefono: il banco, una scheda aperta, il mercatino">

## Il filo rosso

Hai un'agenzia al terzo piano, una porta di vetro e un'insegna che lampeggia. Qualcuno bussa, e racconta una faccenda che richiede giorni: una collana sparita, un ricatto, lettere senza firma, una persona che non è tornata.
Si apre dalla voce **Agenzia**.

![L'ufficio: chi ha bussato aspetta sulla sedia](docs/img/agenzia.jpg)

![Il pannello di sughero, con le tracce, le persone e il filo](docs/img/sughero.jpg)

- **Dodici generi di caso, tre livelli.** Furto, ricatto, lettere anonime, una talpa, una truffa, un sabotaggio, una scomparsa, un testamento, chi manda i fiori, una persona dentro per sbaglio, rumori di notte, una doppia vita.
  Quarantotto storie, da quattro a sei persone per volta, e fra cinque e sette giorni di tempo. A dieci ore di lavoro al giorno, più un caffè.
- **Le persone sono quelle vere.** Ognuno dei 365 abitanti ha i suoi segni, e non cambiano mai: con che mano scrive, che scarpe porta, che cosa fuma, di che cosa sa, chi lo aspetta a casa. Quello che impari resta nello
  schedario, e serve nel caso dopo. Se dorme, tocca aspettare; se è in viaggio, non c'è.
- **Per strada.** Si pedina tenendo la distanza: troppo vicino ti riconosce, troppo lontano lo perdi. Quando sta per voltarsi ci si ferma a un'edicola, dietro un albero, in una cabina. La strada è quella della sua città,
  con l'ora, il tempo e la gente che c'è adesso.
- **Alla finestra.** Dodici finestre accese, una sola è quella giusta, e lo dice l'indirizzo. Dal cruscotto si guarda la sera degli altri, e si scatta al momento buono. Gli scatti sono tre.
- **Al buio.** Il sopralluogo si fa con la torcia, finché dura la pila: si cerca quello che in quella stanza non dovrebbe stare.
- **Il filo.** Una traccia e un segno, quello che uno dice e quello che risulta, un perché e un movente: si toccano due cose e si dice se vanno d'accordo o si contraddicono. Il taccuino si riempie da solo, e gli occhi freschi sono sei al giorno.
- **Le piste passano dal resto del gioco.** Un sistema da aprire, una sede da visitare, una voce da registrare, una foto da scattare, un apparecchio da riparare. Chi preferisce può pagare qualcuno che lo faccia.
- **Se ti fai notare, chi è stato lo capisce,** e il tempo si accorcia. Le storie vanno avanti anche da sole: ogni giorno succede qualcosa.
- **Il finale lo scegli tu.** Un nome, un come, un perché. Poi si può dire tutto, andare in questura, trovare un accordo, tacere, farsi pagare. Un nome sbagliato manda dentro la persona sbagliata, e te ne ricorderà.
- **Quando hai cinque minuti.** Tre pratiche al giorno: seguire qualcuno, guardare una finestra, cercare al buio, riconoscere una faccia fra cinque.
- **Il caso freddo.** Un fascicolo a settimana, lo stesso per tutti, da risolvere solo con il sughero. I primi tre prendono un premio.
- **Il filo rosso.** Qualcuno ti manda clienti e non si firma. Dietro ogni biglietto c'è una riga su chi li scrive, e il nome è già nel tuo schedario.
- **L'ufficio e il registro.** Dieci attrezzi, trentuno arredi, dodici insegne, un gatto che non aiuta. Il registro conta casi, stelle, metri di strada, fili tesi e bugie scoperte, e la classifica ha otto agenzie rivali.

![Un pedinamento a Roma, la sera](docs/img/pedinamento.jpg)

![Le strade: Tokyo con la pioggia, Parigi, Casablanca, Stoccolma con la neve](docs/img/pedinamenti.png)

![Un appostamento: la finestra giusta è al terzo piano](docs/img/finestra.jpg)

![Quattro facciate, quattro sere](docs/img/appostamenti.png)

![Le botteghe di notte, con la torcia](docs/img/al-buio.png)

![Gli indizi, i segni e gli attrezzi](docs/img/indizi.png)

![Il caso risolto, e che cosa farne](docs/img/verdetto.jpg)

![Quattro uffici: insegne, tende, pareti e compagnia](docs/img/uffici.png)

![Il registro dell'agenzia](docs/img/registro-agenzia.jpg)

<img src="docs/img/agenzia-telefono.jpg" width="640" alt="Dal telefono: l'ufficio, il pannello, un pedinamento">

## ReticoloNet

Dentro il deck c'è una rete IRC come quelle del 1996: è lì che i giocatori si parlano, trattano e si sfidano.

- Canali pubblici (`#reticolo`, `#mercato`, `#2600`, `#warez`, `#cyberia`), di cellula (`#rossi`, `#blu`), di crew (solo per chi ne fa parte), e un paio che non compaiono in `/list`. Con `/join` se ne aprono di propri: vivono finché non ne escono tutti.
- Query private, operatori di canale, topic, `/whois`, `/away`, `/ignore`, CTCP, MOTD in ASCII, netsplit.
- Bot: l'**Oracolo** distribuisce voci di corridoio (`!voce`), e ogni tanto il numero di un nodo che non è su nessun elenco;
  **Lumen** rilancia le notizie del mondo; **XDCC-Kestrel** regala un pacchetto al giorno; a chiacchierare sono gli abitanti: entrano ed escono quando la loro giornata lo prevede,
  si rispondono fra loro, e a chi gli scrive rispondono.
- La chat è parte del gioco: `/paga nick importo`, `/dcc send nick n [prezzo]` per passare file, exploit, chip e gadget,
  `/sfida nick posta`, `/crew …`.

![ReticoloNet: il canale principale, con bot, feed e lista dei nick](docs/img/irc.jpg)

## Le stanze del gateway

Fra chi entra nel tuo gateway e i tuoi conti ci sono **quindici stanze**, e le disponi tu: tre file da cinque, da attraversare
da sinistra a destra, e in fondo tre porte di cui una sola è quella della cassaforte. Chi entra può spostarsi di una fila per
volta, e da fuori sente soltanto se la stanza davanti **tace, ronza o scotta**.

| Modulo | Costo | Da fuori | Che cosa fa |
|---|---|---|---|
| Sensore | 1 | ronza | allarme +28 |
| Grata | 2 | scotta | va forzata: allarme +46 |
| Esca | 1 | scotta | niente: è di cartone |
| Specchio | 2 | ronza | rimanda indietro di una stanza, una volta |
| Telecamera | 2 | tace | riprende chi passa: saprai chi era |

I punti da spendere crescono con le Difese (8 al primo livello, 20 al quinto), e una via deve restare sempre passabile.
**I rivali ci provano**, anche mentre non sei collegato: ad allarme 100 restano chiusi dentro, ti pagano e ne scopri
l'indirizzo; se arrivano in fondo prendono al massimo 600 CR, e per la rivalsa hai un giorno. Chi è già stato preso torna più
attento. Di ogni tentativo resta la **registrazione**, da riguardare stanza per stanza. E quando sei tu a entrare nel gateway di
un altro, giocatore o abitante, le stanze sono le sue: hai due sonde, una chiave e la scelta di tornare indietro.

![Le stanze del gateway: la pianta da disporre](docs/img/stanze.jpg)

<img src="docs/img/assalto.jpg" width="320" alt="L'assalto alle stanze di un altro, dal telefono">

## Colpi in squadra

Dalla Bacheca si organizzano lavori in tre, dal vivo: colpi per i rossi, retate per i blu. **Ognuno vede una cosa sola**: la
regia le guardie, lo scasso le serrature, i dati il bottino. A ogni giro (venti secondi) ci sono tre vie, e conviene essere
tutti sulla stessa: ci si segnala a pulsanti quali sono buone e quali pessime. Aperta l'uscita si vota se andarsene o
rischiare ancora. I posti vuoti li coprono gli abitanti, quindi si gioca anche da soli.

![Un colpo in squadra: le tre vie viste dalla regia](docs/img/colpo.jpg)

## Crew, duelli e scambi

- **Crew**: fino a 12 handle della stessa cellula, con un canale privato, una cassa comune e un posto in classifica. Se chi la guida è sospeso per sempre o non si collega da trenta giorni, un membro può prendere il suo posto.
- **Duelli**: stessa posta, un bersaglio a sorte uguale per tutti e due, dieci minuti. Chi buca per primo prende il piatto.
- **Scambi**: qualunque oggetto passa di mano, a un prezzo o in regalo; i crediti si mandano con una commissione del 5%. Fra pagamenti e scambi si arriva a 20.000 CR al giorno.

![La scheda Crew e sfide: la crew con il suo motto, un duello in arrivo, il banco degli scambi](docs/img/crew.jpg)

## Il mondo

Il Reticolo ha **oltre 590 nodi** su 73 città: banche, negozi, uffici pubblici, ospedali, laboratori, compagnie telefoniche,
reti elettriche, polizia, redazioni, basi militari, PC di casa. All'inizio ne conosci una trentina: gli altri si trovano
scandagliando le regioni con il War Dialer, interrogando il Registro, leggendo file e intercettando linee.

Ogni nodo reagisce secondo quello che è. Un negozio non guarda chi entra finché non tocchi la cassa. Una banca blocca
il login dopo pochi tentativi e ferma i bonifici oltre il tetto dell'antifrode. Di notte la guardia è più lenta, in
allerta più rapida, e un blackout acceca un'intera regione.

Il planisfero si ingrandisce per continente, con la rotella del mouse, con due dita o con i pulsanti «+» e «−», e si
trascina col mouse o col dito; sotto ci sono i filtri per tipo di nodo,
con nove filtri rapidi sui tasti da 1 a 9 (tutti, solo relay, bersagli, senza o solo PC privati, imprese, istituzioni,
servizi, ricerca e stampa); Maiusc+clic su un tipo della legenda mostra solo quello. Si può vedere in cinque stili:

![I cinque stili della mappa: Reticolo, Uplink, NORAD, Neon, Notte](docs/img/mappe.png)

Molte insegne le riconoscerà chi ha visto i film giusti e letto i romanzi giusti, e **17 nodi segreti** non compaiono su
nessuna mappa: una villa in orbita, una fabbrica di giocattoli con troppe guardie, un computer che ha imparato una canzone
a Urbana. Si trovano col War Dialer, o con una soffiata su ReticoloNet.

Nel mondo vivono **100 cittadini** con anagrafe, fedina, titoli di studio, conto in banca, datore di lavoro e PC di casa.
Sono loro la materia dei contratti sui profili: rintracciare una persona, cambiarle i dati, farla arrestare, svuotarle il conto.

![Alcuni dei cento cittadini del Reticolo](docs/img/cittadini.png)

## Bottino, gadget e botnet

- **Exploit** monouso (22): 0-day, chiavi scheletro, rompighiaccio, bustarelle, la parola di un fixer.
- **Gadget** (8): non si consumano, si ricaricano. Blue Box, Walkman, Tastiera Model M, Macchina Esper…
- **Chip** per il deck, con dieci tipi di effetto e cinque rarità; fino a sei slot.
- **Leggendari** (12): pezzi unici nascosti nei nodi segreti.
- **Worm**: uno strumento rosso. Piantato in un sistema rende spiccioli ogni 45 secondi per un'ora, finché un blu
  con il Patch Kit non lo schiaccia. Più worm, più botnet.

## Carriera e traguardi

Venti ranghi, livelli da 1 a 99 e sette **specializzazioni** (intrusione, furtività, dati, finanza, sabotaggio, esplorazione,
difesa) che crescono con quello che fai davvero e danno fino al 10% nel loro campo. La scheda **Carriera** tiene le
statistiche personali e **4864 traguardi**: 1216 serie in quattro gradi (bronzo, argento, oro, platino), più 25 imprese speciali.

Ogni traguardo e ogni impresa hanno la loro **icona** in pixel art, 4889 in tutto e nessuna uguale a un'altra. La forma della cornice dice
la categoria, il metallo dice il grado. In Carriera l'icona del prossimo grado si colora dal basso man mano che ti avvicini; quando
lo ottieni, l'avviso te la mostra.

![Le 4889 icone di traguardi e imprese](docs/img/traguardi.png)

![Carriera: gli ultimi traguardi, il livello e le specializzazioni](docs/img/carriera.jpg)

![Le serie: il prossimo grado si colora con i progressi](docs/img/carriera-serie.jpg)

## La regia

Tutto il cinema da hacker è in scena, e si spegne con l'interruttore «cine».

Gli strumenti lavorano a schermo: oscilloscopio del monitor in loop, raffica di pacchetti falsificati, muro di porte che cade.

![Monitor in loop, tunnel proxy e scansione delle porte del firewall](docs/img/strumenti.jpg)

La password cede un carattere alla volta, mentre il brute force scorre.

![Il Password Breaker blocca i caratteri uno alla volta](docs/img/password.jpg)

Lo schedario sfoglia le foto tessera a raffica prima di fermarsi sulla scheda giusta.

![L'anagrafe di un archivio civico, con il fascicolo e il log della sessione in ambra](docs/img/schedario.jpg)

E quando il trace stringe, lo schermo te lo dice.

![Trace al 91 per cento: stacca](docs/img/trace.jpg)

## Dev-log

Le novità sono raccontate ai giocatori sulla pagina d'ingresso e nel deck; il testo sta in [`shared/devlog.ts`](shared/devlog.ts)
e si aggiorna a ogni modifica.

![Il dev-log sulla pagina d'ingresso](docs/img/devlog.jpg)

| Versione | Data | Novità |
|---|---|---|
| 0.62.7 | 30 dicembre 2026 | Un pezzo alla volta: il gioco si apre scaricando un terzo di prima, tastiera e movimento ridotto rispettati dappertutto, le sfide della settimana si riprendono da dove erano |
| 0.62.6 | 30 dicembre 2026 | Mano leggera: pagine molto più leggere, nessun tocco perso nelle BBS, le schede scelte restano dove le metti, e una crew senza chi la guida può sceglierne un'altra |
| 0.62.5 | 29 dicembre 2026 | Chiavi di casa: la chiave si cambia dal gioco, «Esci» chiude la sessione anche sul server, gli altri dispositivi si chiudono con un tocco, e una crew non resta più senza guida |
| 0.62.4 | 29 dicembre 2026 | Una volta sola: file, nastri, immagini, fascicoli e riscatti pagano una volta; contratti che chiedono il lavoro; un tetto unico per pagamenti e scambi; canali di crew riservati; nomi dei giocatori intatti in inglese |
| 0.62.3 | 29 dicembre 2026 | Nervi saldi: un guasto in un punto non ferma più il mondo, un account solo non può più rallentare o riempire il server, e ogni salvataggio scrive tutto il mondo insieme |
| 0.62.2 | 27 dicembre 2026 | Passo svelto: con 100 giocatori insieme la risposta tipica scende da circa 0,4 s a 0,05 s; `scripts/load.ts` misura il server sotto carico |
| 0.62.1 | 27 dicembre 2026 | Conti in ordine: salvataggio del mondo in una transazione sola, bonifici e sfide che sopravvivono a un riavvio, guadagni contati una volta, margine unico in Borsa, Lega dei robot, archivi pieni, Ringroad |
| 0.62.0 | 27 dicembre 2026 | Penombra: il mondo ha un'atmosfera più profonda, e in «Feed» si sceglie quanta |
| 0.61.0 | 27 dicembre 2026 | La sala d'ascolto: buste, rotolo della notte, mani da riconoscere, sughero, direzioni sulla carta, rapporti con quanto se ne è sicuri e un mondo che poi risponde; catena da montare con 22 pezzi, 12 lezioni, 20 casi veri con le fonti; 312 traguardi e un'impresa nuovi |
| 0.60.0 | 27 dicembre 2026 | Il traffico nel cielo: una soffitta con lo schermo tondo, aerei da agganciare, riconoscere, fotografare e seguire per anni, indagini in otto letture, luci nel cielo da spiegare, tetti da affittare, 30 casi veri con le fonti; 308 traguardi e un'impresa nuovi |
| 0.59.0 | 26 dicembre 2026 | Le immagini a scansione lenta: una quarantina di stazioni che trasmettono fotografie con un fischio, da ricevere, raddrizzare e leggere; si risponde con immagini proprie, corrispondenti, trenta serie, 20 casi veri con le fonti; 268 traguardi e un'impresa nuovi; in «Carriera» 77 statistiche hanno finalmente il loro nome |
| 0.58.0 | 26 dicembre 2026 | Le stazioni di numeri: quaranta reti generate in onda sulle onde corte, da copiare, schedare, prevedere, localizzare e, qualche volta, capire; Circolo degli ascoltatori, 24 casi veri con le fonti; 264 traguardi e un'impresa nuovi |
| 0.57.0 | 26 dicembre 2026 | Il robot: un compagno da montare al banco con 56 pezzi, 12 vernici e 12 difetti; carattere che nasce dalle risposte, sei incarichi, dieci posti da esplorare mettendo in fila i comandi, la Lega della latta contro abitanti e giocatori, cimeli, biglietti e ricordi; 228 traguardi e un'impresa nuovi |
| 0.56.0 | 26 dicembre 2026 | Il cielo sopra: ventuno satelliti con orbite e orari veri, diversi per ogni città; antenna da puntare a mano o registrazioni prenotate, dieci attrezzi, nuvole per l'Ufficio, fotografie a strisce da ricomporre, voci, il Belvedere, satelliti spenti da riparare e ribattezzare, otto stazioni che leggono numeri; 160 traguardi e due imprese nuovi |
| 0.55.0 | 26 dicembre 2026 | Il tempo che fa: alte e basse pressioni, fronti e tempeste con un nome che girano sul mondo e pesano su viaggi, furgone, radio, gente e sistemi; terrazza con dodici strumenti e palloni sonda, carta del tempo da ieri a fra tre giorni, previsioni in vendita, sedici nuvole e trentaquattro fenomeni, caccia ai temporali, allerte da affrontare con gli abitanti, proverbi, meteo sulla mappa; 188 traguardi nuovi |
| 0.54.0 | 26 dicembre 2026 | Il registro: sala strumenti con quattordici apparecchi da comprare, appendere e tarare a orecchio; scatole nere delle connessioni da rivedere sul mondo; andamento fino a un anno, conti divisi per voce, tabelle e CSV; sedici primati, stile in otto direzioni, scommesse contro di sé, domande a occhio, bollettino del lunedì, storia del Reticolo e confronto con gli altri; 140 traguardi nuovi |
| 0.53.0 | 25 dicembre 2026 | Doppia vita: identità da inventare e tenere in piedi a memoria, con abitanti che ricordano e confrontano; dodici mestieri, otto trucchi, dieci vestiti, novantasei ritratti, otto posti, ventiquattro inviti, abitudini, documenti, fili rossi, nomi che bruciano, una doppia vita al giorno da smascherare; effetti nelle sedi, al centralino e alle frontiere; 236 traguardi nuovi |
| 0.52.0 | 25 dicembre 2026 | Il processo: l'arresto diventa una causa da giocare, con testimoni da smentire, sette giurati presi fra gli abitanti, nove toghe, otto giudici, otto abiti, accordi, ricorsi e lavori utili; cause degli abitanti, giuria popolare, causa celebre della settimana, memorie dei blu; 220 traguardi nuovi |
| 0.51.0 | 25 dicembre 2026 | Il furgone: otto modelli, trentotto pezzi per gli interni, vernici e insegne, novantacinque strade da guidare fra le 73 città, veglie dal finestrino, lavori e incontri; e il furgone di una rivista, con tre persone da conoscere, un numero nuovo ogni due giorni, bozze, articoli, consegne e un sotterraneo; 336 traguardi nuovi |
| 0.50.0 | 25 dicembre 2026 | Il centralino: telefonate dal vivo con i 365 abitanti, scegliendo chi fingere di essere, che cosa chiedere e quando riagganciare; sedici voci, nove motivi, ventitré storie sulle spie, incarichi, un numero difficile a settimana, il turno alle spine, la Guardia che ascolta, una stanza da arredare e un registro; 212 traguardi nuovi. Nelle BBS, ogni giorno almeno un pacchetto è alla portata di chi è appena validato |
| 0.49.0 | 25 dicembre 2026 | Radio pirata: una stazione propria, con il palinsesto di sedici programmi e dieci musiche, le dirette al banco, la redazione, la posta, gli ospiti, settanta dischi, otto stazioni rivali e la Guardia che cerca da dove trasmetti; ad ascoltare sono i 365 abitanti, secondo la loro giornata; 224 traguardi nuovi |
| 0.48.0 | 24 dicembre 2026 | La giornata: il deck si apre nella tua stanza, con la città vera alla finestra, le cose che ti aspettano scelte da come giochi, i propositi del giorno, un diario che si scrive da solo e le abitudini; le schede che non usi si possono mettere via; 36 traguardi nuovi. Il collaudo: settimane di gioco simulate con tutti i sistemi accesi, un registro dei difetti, e una pagina che si rompe non ferma più il resto |
| 0.47.0 | 24 dicembre 2026 | Il filo rosso: un'agenzia investigativa. Casi lunghi di dodici generi sugli abitanti veri, da seguire per strada, alla finestra e al buio; il pannello di sughero con il filo, piste che passano dal resto del gioco, un finale da scegliere, tre pratiche al giorno, un caso freddo a settimana, l'ufficio da arredare e un registro; 228 traguardi nuovi |
| 0.46.1 | 24 dicembre 2026 | Foto senza parole: una foto di un appuntamento poteva restare senza didascalia e bloccare Davanzale e parte del mondo; ora la frase c'è sempre, e un pezzo che si rompe non ferma gli altri |
| 0.46.0 | 24 dicembre 2026 | Cose rotte: un banco da riparatore. La gente porta radio, televisori, console e telefoni guasti, 24 apparecchi ognuno con il suo circuito; strumenti, stagno, lavori di quattro tipi, mercatino in piazza, discarica, mensola, sfida della settimana e un registro; 168 traguardi nuovi |
| 0.45.0 | 24 dicembre 2026 | Istantanee: un telefono con Davanzale, dove 365 abitanti appendono le foto della loro giornata; una macchina fotografica con otto pellicole, tre indagini al giorno da risolvere guardando, messaggi, richieste, la mostra della settimana; 136 traguardi nuovi |
| 0.44.0 | 24 dicembre 2026 | Sul posto: si entra di persona nelle sedi vere, 384 in 73 città, viste dall'alto; guardie, telecamere, serrature, divise e nascondigli, trenta trofei, commissioni, collaudi autorizzati e notti di guardia; 148 traguardi nuovi |
| 0.43.0 | 24 dicembre 2026 | Etere: una stazione radio portatile per ascoltare, registrare e copiare; le reti Wi-Fi di ogni strada, gli aggeggi Bluetooth di chi passa, incarichi con il permesso scritto, caccia alla volpe, licenza e cartoline da tutto il mondo |
| 0.42.0 | 23 dicembre 2026 | In viaggio: treni, navi e aerei fra le 73 città, con il paesaggio che scorre, abitanti a bordo, controlli, dati portati nella testa; dodici mezzi con il loro carattere, album e libro di bordo |
| 0.41.0 | 23 dicembre 2026 | Il palazzo: in ogni città la casa degli abitanti vista in sezione; nella tua hai un appartamento da arredare, favori ai vicini, muri sottili e un voto ogni lunedì |
| 0.40.0 | 23 dicembre 2026 | Porte aperte: quindici botteghe in cui entrare, commissioni e regali, sei cabinati con i record degli abitanti da battere |
| 0.39.0 | 23 dicembre 2026 | Figurine: un'icona per ognuno degli 860 traguardi e delle 18 imprese, abitanti che per strada somigliano al loro ritratto, marciapiedi più vivi |
| 0.38.0 | 23 dicembre 2026 | Luoghi: strade delle 73 città e trenta stanze ridisegnate da capo, con luci, riflessi e meteo; tutti i ritratti ricontrollati |
| 0.37.1 | 23 dicembre 2026 | Facce: 365 ritratti, uno diverso per ogni abitante, ricavati dai ritratti PixelLab dello schedario |
| 0.37.0 | 23 dicembre 2026 | Dentro: 30 stanze dei mestieri disegnate e animate, il quadro con la riga che non torna, 76 leve, i file che si leggono, le giornate dei sistemi, 24 operazioni nuove |
| 0.36.0 | 22 dicembre 2026 | La gente: 365 persone con una giornata vera, le strade delle città, 33 storie, 28 tipi di ritrovo, l'IRC abitata da loro |
| 0.35.0 | 22 dicembre 2026 | Le stanze del gateway: la pianta la disponi tu, i rivali ci provano, restano le registrazioni |
| 0.34.2 | 22 dicembre 2026 | Il riquadro delle notifiche in cima al Feed, e istruzioni giuste per l'app Android |
| 0.34.1 | 22 dicembre 2026 | Il premio di minoranza conta tutti gli iscritti |
| 0.34.0 | 22 dicembre 2026 | La prima caccia dei blu guidata, il taccuino degli indirizzi, il premio alla cellula in minoranza |
| 0.33.0 | 22 dicembre 2026 | Il deck sul telefono: intestazione su una riga, pulsanti da dito, niente fuori dai bordi |
| 0.32.0 | 22 dicembre 2026 | Colpi in squadra dal vivo, in tre, con gli abitanti nei posti vuoti |
| 0.31.1 | 22 dicembre 2026 | Notifiche: un altro servizio di Chrome ammesso, il pannello dice dove si ferma |
| 0.31.0 | 22 dicembre 2026 | «Mentre non c'eri»: il riassunto al rientro e le notifiche per chi le vuole |
| 0.30.0 | 22 dicembre 2026 | Guida alla prima missione, schede che si aprono man mano |
| 0.29.1 | 22 dicembre 2026 | Rete: solo le differenze e compresse, accessi che non fermano il mondo, server che regge messaggi malformati |
| 0.29.0 | 27 novembre 2026 | AETHER anche in inglese: interfaccia, traguardi e testi del mondo, per chi lo sceglie |
| 0.28.1 | 27 novembre 2026 | Zoom libero sulla mappa: rotella, due dita, pulsanti |
| 0.28.0 | 26 novembre 2026 | L'app Android |
| 0.27.1 | 26 novembre 2026 | Talpe più robuste e meno care, dopo una misura su giorni simulati |
| 0.27.0 | 26 novembre 2026 | Operazioni lunghe: talpe e infiltrazioni sotto copertura |
| 0.26.0 | 26 novembre 2026 | Bottino con un contenuto: progetti alla concorrenza, scandali ai giornali, ricatti |
| 0.25.0 | 26 novembre 2026 | Territori delle crew e delle bande, pedaggi, livello «Territori» sulla mappa |
| 0.24.0 | 26 novembre 2026 | Nemesi e favori degli abitanti |
| 0.23.0 | 26 novembre 2026 | Effetto domino fra organizzazioni; il mondo misurato da solo e corretto |
| 0.22.0 | 26 novembre 2026 | Imprevisti durante le intrusioni: amministratori, riavvii, altri intrusi, segnalatori; nove filtri rapidi sulla mappa |
| 0.21.1 | 25 novembre 2026 | Le sessioni scadono 30 giorni dopo l'ultimo uso |
| 0.21.0 | 25 novembre 2026 | Cicatrici sulla mappa, traslochi, 0-day che invecchiano, retate; mappa trascinabile e filtri per tipo |
| 0.20.0 | 25 novembre 2026 | Leggi e contrappesi: fiducia nella Guardia, scandali, aiuto da fuori a chi perde |
| 0.19.0 | 25 novembre 2026 | Le informazioni come merce: Mediatore, bancarella, segnalazioni, soffiate alla Guardia |
| 0.18.1 | 25 novembre 2026 | Contratti ripagati quando il bersaglio si rafforza; tutte le immagini rifatte |
| 0.18.0 | 25 novembre 2026 | Il BBS del giocatore: insegna, aree, area file, fama, sequestri e sfregi |
| 0.17.0 | 25 novembre 2026 | Commissioni con condizioni, mercato del ricettatore, aziende che nascono |
| 0.16.0 | 25 novembre 2026 | Sandbox: la copertura del giocatore |
| 0.15.0 | 25 novembre 2026 | Sandbox: la Borsa del Reticolo |
| 0.14.0 | 25 novembre 2026 | Sandbox: abitanti con ambizioni, amicizie, crew e faide |
| 0.13.0 | 25 novembre 2026 | Sandbox: persone con routine, debiti e segreti |
| 0.12.0 | 25 novembre 2026 | Sandbox: organizzazioni vive, Cronaca, eventi di mondo |
| 0.11.0 | 25 novembre 2026 | Giorno e notte sull'ora vera, orari d'ufficio, trenta abitanti che agiscono da soli |
| 0.10.0 | 25 novembre 2026 | Warez, laboratorio di malware, antivirus e firme |
| 0.9.0 | 25 novembre 2026 | BBS: bacheche, livelli, area file, porte, e un sistema che vuole giocare |
| 0.8.0 | 25 novembre 2026 | Barriere biometriche, oscilloscopio, campioni da rubare |
| 0.7.0 | 25 novembre 2026 | I toni della Blue Box, il terzo minigioco |
| 0.6.0 | 25 novembre 2026 | I rotori del Decrypter, il secondo minigioco |
| 0.5.0 | 25 novembre 2026 | La griglia del firewall, il primo minigioco |
| 0.4.0 | 24 novembre 2026 | Sottosistemi, tre livelli di accesso, posta interna, reti interne |
| 0.3.0 | 24 novembre 2026 | ReticoloNet, crew, duelli, operazioni a tappe, gadget, worm, 527 nodi, 20 ranghi |
| 0.2.0 | 18 novembre 2026 | Carriera, traguardi, sala di controllo dell'amministrazione |
| 0.1.2 | 18 novembre 2026 | Pubblicazione in rete |
| 0.1.1 | 18 novembre 2026 | Regia cinematografica, mondo aperto ribilanciato |
| 0.1.0 | 17 novembre 2026 | Prima versione |

## Avvio rapido

Serve Node 26 o successivo.

```bash
git clone https://github.com/Indr1d-C0ld/Aether.git
cd Aether
npm install
npm run dev        # server di gioco (porta 7077, con --watch) + Vite (porta 5173, o PORT)
```

Apri `http://localhost:5173`. Per provare il multiplayer apri una seconda finestra in incognito
e registra un handle dell'altra cellula.

Produzione (un solo processo, client compilato servito dal server Node):

```bash
npm run build
npm start          # http://0.0.0.0:7077
```

Variabili d'ambiente: `AETHER_PORT` (default 7077), `AETHER_DB` (default `data/aether.db`), `AETHER_SESSION_DAYS`
(giorni senza accessi dopo cui una sessione scade, default 30).
Il server usa solo Node 26 (TypeScript nativo, `node:sqlite`) e la libreria `ws`.

Controlli:

```bash
npm run typecheck                   # tipi di server, client e script; su GitHub girano a ogni push insieme a build e prove (.github/workflows/prove.yml)
node scripts/smoke.ts 7099          # con un server avviato su AETHER_PORT=7099: ciclo rosso + caccia blu
node scripts/smoke-gateway.ts 7099  # assalto a un gateway e rivalsa (server con AETHER_DEV=1)
node scripts/smoke-market.ts 7099   # mercato nero, ricettatore e taglie (server con AETHER_DEV=1)
node scripts/smoke-depth.ts 7099    # archivi, banca, oggetti, giustizia, War Dialer (AETHER_DEV=1 AETHER_FAST=1)
node scripts/smoke-blue.ts 7099     # lato blu completo: 7 tipi di contratto (AETHER_DEV=1 AETHER_FAST=1)
node scripts/smoke-limits.ts 9100   # accende da sé un server come quello pubblico e gli dà addosso: raffiche, chi non legge, troppe finestre, reti IPv6
node scripts/smoke-once.ts           # premi che si prendono una volta sola, tetto agli scambi, canali di ReticoloNet, nomi in inglese (si avvia da solo)
node scripts/smoke-account.ts 7077   # uscita, cambio della chiave, sessioni sul disco, crew rimaste senza guida (serve un server acceso con AETHER_DEV=1, e lo stesso AETHER_DB)
scripts/test-all.sh                 # tutti gli 87 test smoke (scripts/smoke-*.ts), ognuno su un mondo pulito, 4 alla volta (JOBS=8 per otto): da tre a cinque minuti
node scripts/load.ts 25,50,100      # quanto regge il server con tanti giocatori finti insieme: attese, tempi di risposta, traffico, memoria
node scripts/fuzz.ts 1 8000          # azioni a caso con parametri ostili, in memoria: crediti, stato e motore devono restare sani
node scripts/collaudo.ts 14 1 2 3    # il collaudo del mondo: due settimane simulate per tre semi, con tutte le pagine aperte a ogni ora, in due lingue
node scripts/smoke-world.ts 7099    # mondo vivo: esplorazione, reazioni dei nodi, comandi di sistema (AETHER_DEV=1 AETHER_FAST=1)
node scripts/smoke-soc.ts 7099      # sala operativa blu: presidi, sensori come prova, analista (AETHER_DEV=1 AETHER_FAST=1)
node scripts/rooms-sim.ts             # stanze del gateway: quanti intrusi restano presi, per Difese e disposizione (senza server)
node scripts/heist-sim.ts             # colpi in squadra: quanto riesce e quanto paga ciascun tipo di squadra (senza server)
node scripts/economy.ts             # economia: ricompense per grado, CR/ora, ore per salire di livello (senza server)
node scripts/world-sim.ts 7          # il mondo da solo per 7 giorni simulati: retate, scandali, aiuti, territori, effetti domino
node scripts/playtest.ts 7099       # bilanciamento: un bot gioca a 5 livelli di equipaggiamento (AETHER_DEV=1, ~2 minuti)
```

`npm run dev` avvia il server con `AETHER_DEV=1`, che abilita l'azione di test `devGrant` (XP e crediti);
`npm start` no.

Per azzerare il mondo: ferma il server e cancella `data/aether.db*`.

## Amministrazione

Un account staff (handle in `AETHER_ADMINS`, predefinito `admin`) ha la scheda **Admin**, la sala di controllo:

- **panoramica**: handle, connessi, attivi, iscrizioni, guerra, economia, attività degli ultimi 30 giorni, classifiche, contratti per tipo, azioni più usate, stato del mondo e del server;
- **regolazioni**: 27 manopole su economia, trace e rischio, giustizia, mondo, iscrizioni e accessi, comunicazione (ricompense, durata del trace, velocità degli strumenti, calore, arresti, NPC, bacheca, blackout, iscrizioni aperte/con approvazione/chiuse, manutenzione, avviso in alto…);
- **account**: ricerca, approvazione delle iscrizioni, sospensione a tempo o per sempre, scollegamento, cambio di chiave, rinomina, cambio di cellula, crediti/XP/calore/fama/etica, software e hardware, fedina, custodia, cancellazione; scheda con statistiche e traguardi;
- **connessioni**: chi è collegato, da dove, cosa sta facendo; indirizzi bloccati;
- **messaggi**: posta a tutti, a una cellula, ai collegati o a un singolo handle; avvisi istantanei; notizie nel feed;
- **manutenzione**: salvataggio, copia del database, bacheca rigenerata, mondo calmato, amnistia, operazioni chiuse, tutti scollegati;
- **difetti**: gli errori del server e le pagine rotte sullo schermo di chi gioca, ognuno una riga sola con quante volte è successo, dove e con quale versione; quanto pesa ogni sistema su disco;
- **registro**: ogni azione dell'amministrazione, con chi e quando.

L'account non si registra dal gioco: si crea (o se ne cambia la chiave) con

```bash
node scripts/admin-account.ts --db percorso/aether.db admin
```

## Pubblicazione su un server

AETHER è pensato per stare dietro un reverse proxy, anche sotto un percorso:

- `AETHER_BASE=/aether/ npm run build` compila il client per quel percorso (indirizzi, WebSocket, service worker);
- `AETHER_HOST=127.0.0.1` fa ascoltare il server solo in locale, `AETHER_FLUSH_S` decide ogni quanti secondi il mondo va su disco;
- il server legge l'indirizzo vero da `X-Forwarded-For` (solo se la connessione arriva dal proxy locale) e limita
  login sbagliati (8 in 15 minuti) e registrazioni (4 all'ora) per indirizzo;
- `/health` risponde con numeri (giocatori, connessi, operazioni in corso, guerra, versione, difetti dell'ultimo giorno), mai con nomi;
- `/faults` dà il registro dei difetti in JSON, solo a chi chiama dalla stessa macchina senza passare dal proxy: serve a un bot o a un controllo che avvisi quando ne arriva uno nuovo.

In `deploy/balthasar/` c'è l'installazione completa per un server Debian con Apache:
Node 26 verificato in `/opt/aether/node`, servizio systemd in sandbox, conf Apache per `/aether/` e `/aether/ws`.

```bash
sudo bash deploy/balthasar/installa.sh
```

L'installatore prepara tutto a gioco acceso; poi lo ferma per pochi secondi, copia il mondo in `/var/backups/aether`
(copia verificata, restano le ultime 5) e accende la versione nuova. Se la copia non riesce non cambia niente; se la versione
nuova non risponde tornano da soli il codice e il mondo di prima.

## Struttura

Le regole e le scelte di progetto, sistema per sistema, sono in [DESIGN.md](DESIGN.md).

| Cartella | Contenuto |
|---|---|
| `shared/types.ts` | Viste inviate al client e protocollo WebSocket |
| `shared/rules.ts` | **Tutti i numeri del bilanciamento**: strumenti, hardware, trace, ranghi |
| `server/game.ts` | Simulazione autoritativa: mondo, operazioni live, trace, log, forensica, contratti, NPC |
| `server/content.ts` | Nodi, file, password, NPC del mondo iniziale, nodi nascosti |
| `server/scenarios.ts` | I copioni delle operazioni a tappe |
| `server/orgs.ts`, `server/citizens.ts`, `server/stocks.ts`, `server/fronts.ts` | Sandbox: organizzazioni e cronaca, persone, Borsa, coperture |
| `server/intel.ts`, `shared/intel.ts`, `client/src/views/Intel.tsx` | Informazioni come merce: Mediatore, bancarella, segnalazioni |
| `server/law.ts`, `shared/law.ts` | Leggi e contrappesi: fiducia nella Guardia, scandalo, aiuto da fuori |
| `server/blackmarket.ts`, `server/scars.ts`, `shared/blackmarket.ts`, `shared/scars.ts` | 0-day che invecchiano e retate; cicatrici, città al buio, traslochi |
| `server/surprises.ts`, `shared/surprises.ts` | Imprevisti durante le intrusioni |
| `android/` | L'app Android: configurazione, generazione e firma (la chiave sta fuori dal repository) |
| `server/domino.ts`, `server/nemesis.ts`, `server/turf.ts`, `server/leaks.ts`, `server/longops.ts` | Effetto domino, nemesi e favori, territori, bottino con un contenuto, operazioni lunghe (regole nei file omonimi di `shared/`) |
| `server/life.ts`, `server/life-text.ts`, `shared/clock.ts` | Orologio del mondo, regole di giorno e di notte, popolazione autonoma e i suoi testi |
| `server/malware.ts`, `shared/malware.ts`, `client/src/views/Lab.tsx` | Warez, infezioni del deck, laboratorio, antivirus e firme |
| `server/bbs.ts`, `server/bbs-text.ts`, `shared/bbs.ts`, `client/src/views/Bbs.tsx` | I BBS: stato, testi, tipi, interfaccia |
| `server/bio.ts`, `shared/bio.ts`, `client/src/views/Scope.tsx` | Barriere biometriche, campioni, oscilloscopio |
| `shared/tones.ts`, `client/src/views/Tones.tsx` | I toni della Blue Box |
| `shared/rotors.ts`, `client/src/views/Rotors.tsx` | I rotori del Decrypter |
| `shared/grid.ts`, `client/src/views/FirewallGrid.tsx` | La griglia del firewall (la logica sta in `server/game.ts`, il segreto non lascia il server) |
| `server/zones.ts`, `shared/zones.ts` | Sottosistemi dei nodi, credenziali del personale, posta interna, reti interne |
| `server/social.ts` | Crew, duelli, scambi e crediti fra giocatori |
| `server/crowd.ts`, `server/crowd-gen.ts`, `server/crowd-text.ts`, `server/crowd-stories.ts`, `shared/crowd.ts` | La gente: 365 persone generate da un seme, agende, legami, momenti, storie, ritrovi, piaceri |
| `client/src/views/Crowd.tsx`, `client/src/faces.ts` | La scheda Persone: la strada, i colori delle figurine, la scheda di una persona |
| `server/shops.ts`, `shared/shops.ts` | Le botteghe: orari, commissioni, regali, borsa, classifiche delle sale giochi |
| `shared/arcade.ts`, `shared/arcade-bots.ts` | I motori dei sei cabinati, uguali per client e server, la registrazione dei tasti e gli automi che li provano |
| `client/src/views/Storefront.tsx`, `client/src/views/Cabinet.tsx` | La bottega aperta, le porte sotto la strada, i regali; il cabinato, i comandi a tocco e la classifica |
| `client/src/shop-art.ts`, `client/src/shop-rooms-a.ts`, `client/src/shop-rooms-b.ts`, `client/src/arcade-art.ts` | Gli interni delle quindici botteghe; la grafica dei sei giochi |
| `server/block.ts`, `server/block-text.ts`, `shared/block.ts` | Il palazzo: chi abita dove, favori, muri, mobili, votazioni e lavori; tutti i testi |
| `client/src/views/Block.tsx`, `client/src/block-art.ts`, `client/src/block-kit.ts` | La pagina Palazzo; il palazzo in sezione, con tetti, scale e cantina; i mobili degli appartamenti |
| `server/travel.ts`, `server/travel-text.ts`, `shared/travel.ts` | I viaggi: linee, orari, passeggeri, scene, controlli, dati nella testa, album e libro di bordo; tutti i testi |
| `client/src/views/Travel.tsx` | La pagina Viaggi: tabellone, biglietto, carrozza, chiave, album |
| `client/src/travel-art.ts`, `client/src/travel-cars.ts`, `client/src/travel-land.ts` | La scena di viaggio (480×270, raddoppiata a 960×540); i dodici mezzi; i quattordici paesaggi con stazioni, porti e aeroporti |
| `client/src/travel-sights.ts`, `client/src/travel-models.ts` | Le cose che si vedono passando, le cartoline, le immagini delle chiavi; i ritratti dei mezzi |
| `server/radio.ts`, `server/radio-text.ts`, `shared/radio.ts`, `shared/radio-pics.ts` | L'etere: segnali, copie, reti, aggeggi, incarichi, caccia, licenza, chi ti cerca, statistiche; tutti i testi; le sedici immagini dei satelliti |
| `client/src/views/Radio.tsx` | La pagina Etere: ricevitore, Wi-Fi, Bluetooth, banco, incarichi, diario |
| `client/src/radio-art.ts`, `client/src/radio-air.ts`, `client/src/radio-icons.ts` | Il ricevitore sulla scrivania con la cascata che scorre; la via delle reti, la piazza, la mappa della caccia, le immagini a righe, le cartoline; le icone degli oggetti |
| `server/site.ts`, `server/site-text.ts`, `shared/site.ts`, `shared/site-plan.ts` | Le sedi: chi entra, chi guarda, incarichi, ronde, trofei, registro; tutti i testi; le regole di vista, udito e movimento; le piante, le stanze e gli arredi |
| `client/src/views/Site.tsx` | La pagina Sul posto: palazzi, la visita, incarichi, armadio, trofei, registro |
| `client/src/site-art.ts`, `client/src/site-props.ts`, `client/src/site-figure.ts`, `client/src/site-icons.ts` | La sede vista dall'alto (480×270, raddoppiata a 960×540), con luci, coni e la pianta azzurra; i 113 arredi; le persone e i cani; le icone e la mensola |
| `server/photo.ts`, `server/photo-gen.ts`, `server/photo-text.ts`, `shared/photo.ts` | Le istantanee: cuori, commenti, lente, scatti, indagini, messaggi, mostra, registro; chi fotografa che cosa, dalla giornata di ognuno; tutti i testi; oggetti, pellicole, giudizio |
| `client/src/views/Phone.tsx`, `client/src/views/PhoneCam.tsx`, `client/src/views/PhoneCases.tsx`, `client/src/views/PhoneBits.tsx` | La pagina Telefono: muro, profili, messaggi e registro; mirino e rullino; indagini; i pezzi in comune |
| `client/src/photo-art.ts`, `client/src/develop.ts`, `client/src/cam-art.ts` | Dallo scatto alla stampa (240×160), con le otto pellicole; lo sviluppo un po' alla volta; la macchina fotografica (480×270, raddoppiata a 960×540) |
| `client/src/still-art.ts`, `client/src/still-things.ts`, `client/src/still-mains.ts`, `client/src/pets-art.ts`, `client/src/blob.ts`, `client/src/roof-art.ts`, `client/src/pane-art.ts` | I nove tavoli, i 38 oggetti, i 37 soggetti, i 27 animali e il modo di modellarli; i tetti delle città; le cornici dei finestrini |
| `server/agency.ts`, `server/agency-gen.ts`, `server/agency-text.ts`, `shared/agency.ts`, `shared/agency-play.ts` | L'agenzia: i passi di un caso, il sughero, il rapporto e quello che succede dopo; chi lascia quali segni e come si costruisce un caso che ha una sola risposta; tutte le frasi; le regole; il pedinamento e l'appostamento, uguali nel browser e sul server |
| `client/src/views/Agency.tsx`, `client/src/views/AgencyCase.tsx`, `client/src/views/AgencyBoard.tsx`, `client/src/views/AgencyPlay.tsx`, `client/src/views/AgencyBits.tsx` | La pagina Agenzia: ufficio, pratiche, schedario, attrezzi e registro; il caso aperto e il finale; il pannello di sughero e il taccuino; la strada, la finestra e la torcia; i pezzi in comune |
| `client/src/agency-tail.ts`, `client/src/agency-stake.ts`, `client/src/agency-torch.ts`, `client/src/agency-office.ts`, `client/src/agency-icons.ts` | Il disegno dell'agenzia: la strada che scorre, la facciata con le dodici finestre, le stanze al buio, l'ufficio, le 112 figure degli indizi |
| `server/today.ts`, `server/today-text.ts`, `shared/today.ts` | La giornata: che cosa ti aspetta e in che ordine, i propositi, il diario, le abitudini; le frasi; le regole |
| `client/src/views/Today.tsx`, `client/src/home-art.ts`, `client/src/today-icons.ts`, `client/src/tabs.ts` | La pagina Oggi; il disegno della stanza con la città alla finestra; le icone delle attività e degli umori; le schede da tenere in vista |
| `server/onair.ts`, `server/onair-text.ts`, `shared/onair.ts` | La radio pirata: palinsesto, ascolti, redazione, posta, rivali, il cerchio della Guardia; le frasi, i dischi e le stazioni; le regole e la diretta, uguale nel browser e sul server |
| `client/src/views/OnAir.tsx`, `client/src/views/OnAirDesk.tsx`, `client/src/views/OnAirAir.tsx`, `client/src/views/OnAirLive.tsx`, `client/src/views/OnAirBits.tsx` | La pagina In onda: studio e apertura; palinsesto, redazione, posta e dischi; segnale, stazioni e diario di bordo; la diretta; i pezzi in comune |
| `client/src/onair-art.ts` | Il disegno della radio: gli otto studi, il banco della diretta, la mappa con il cerchio, le settanta copertine, le figure dei programmi |
| `shared/orbit.ts`, `server/orbit.ts`, `server/orbit-text.ts` | Le orbite: passaggi, mira e qualità, attrezzi, telemetria, stazioni; azioni e peso sul mondo; tutte le frasi |
| `client/src/views/Orbit*.tsx`, `client/src/orbit-dome.ts`, `client/src/orbit-pic.ts`, `client/src/orbit-art.ts` | La scheda Orbite: tetto, antenna, ricevuti, numeri, spenti, album; i disegni del tetto e della cupola, le fotografie dall'alto e la carta, i satelliti e le cartoline |
| `shared/sala.ts`, `server/sala*.ts` | La sala d'ascolto: modi, pezzi, serie, mani e conto dei rapporti; le reti generate dal seme, le azioni, le frasi, le lezioni e i casi veri |
| `client/src/views/Sala*.tsx`, `client/src/sala-*.ts` | La scheda Sala: buste, catena, notte, sughero, rapporto, archivio; la stanza, i pezzi, le carte |
| `shared/traffic.ts`, `shared/lamps.ts`, `server/traffic*.ts`, `server/lamps.ts` | Il traffico nel cielo: modelli, compagnie, serie e conto dell'aggancio; le luci e le loro spiegazioni; il cielo generato dal seme, le azioni, i fascicoli, tutte le frasi e i casi veri |
| `client/src/views/Traffic*.tsx`, `client/src/traffic-*.ts` | La scheda Traffico: schermo, finestra, quaderno, indagini, tetti, archivio; soffitta, aerei, radar, cielo, carte e suoni |
| `shared/slow.ts`, `server/slow.ts`, `server/slow-gen.ts`, `server/slow-text.ts` | Le immagini a scansione lenta: formati, difetti, cornici, serie e conto della ricezione; azioni, letture, risposte; le stazioni generate dal seme; tutte le frasi e i casi veri |
| `client/src/views/Slow*.tsx`, `client/src/slow-*.ts` | La scheda Immagini: ritrovo, tavolo di luce, trasmissione, album, corrispondenti, archivio; studio, soggetti, cartelli, sviluppo delle immagini e suono |
| `shared/hf.ts`, `shared/numbers.ts` | La propagazione in onde corte; voci, lingue, cerimonie, regole, codici e padroni delle stazioni di numeri |
| `server/numbers.ts`, `server/numbers-gen.ts`, `server/numbers-code.ts`, `server/numbers-text.ts` | Le stazioni di numeri: azioni, Circolo e peso sul mondo; le reti generate dal seme; i codici e le sette strade; tutte le frasi e i casi veri |
| `client/src/views/Numbers*.tsx`, `client/src/numbers-*.ts` | La scheda Numeri: ascolto, schede, calendario, cartina, tavolo, archivio; i disegni e le voci sintetiche |
| `shared/robot.ts`, `server/robot.ts`, `server/robot-text.ts` | Il robot: pezzi, doti, difetti, carattere, piante dei posti, regole del ring; azioni e peso sul mondo; tutte le frasi |
| `client/src/views/Robot*.tsx`, `client/src/robot-*.ts` | La scheda Robot: casa, banco, giri, Lega, ricordi, album; i disegni di pezzi, casa, posti, ring e mosse |
| `shared/air.ts`, `server/air-gen.ts` | L'atmosfera: centri di pressione, fronti, aria di ogni città, pericoli e rallentamenti; come nascono e si spostano le perturbazioni |
| `server/sky.ts`, `server/sky-text.ts`, `shared/sky.ts` | Il meteo: terrazza, previsioni, clienti, caccia, allerte, primati; tutte le frasi; nuvole, fenomeni, strumenti e regole |
| `client/src/views/Sky*.tsx`, `client/src/sky-dome.ts`, `client/src/sky-art.ts`, `client/src/sky-map.ts` | La scheda Meteo: terrazza, carta, previsioni, temporali, allerte, almanacco; i disegni del cielo, della terrazza, della carta e dei campi; il tempo sulla mappa del Reticolo |
| `server/ledger.ts`, `server/ledger-text.ts`, `shared/ledger.ts` | Il registro: contatori per giorno e per ora, voci del conto, scatole nere, strumenti, primati, scommesse, bollettino; le frasi; le regole |
| `client/src/views/Record*.tsx`, `client/src/ledger-art.ts`, `client/src/land-mask.ts` | La scheda Registro: sala, grafici, nastri, sfide, bollettino; i disegni degli strumenti, della sala e del nastro; le terre emerse |
| `server/alias.ts`, `server/alias-text.ts`, `shared/alias.ts` | Le identità: chi ricorda che cosa, uscite, fili rossi, «Due facce»; tutte le frasi; le regole |
| `client/src/views/Alias*.tsx`, `client/src/alias-art.ts` | La scheda Identità: camerino, fascicolo, uscite, due facce, registro; i disegni del camerino, degli otto posti e delle figurine |
| `server/court.ts`, `server/court-gen.ts`, `server/court-text.ts`, `shared/court.ts` | Il tribunale: cause, udienze, sentenze; come nascono deposizioni e atti; tutte le frasi; le regole |
| `client/src/views/Court*.tsx`, `client/src/court-art.ts` | La scheda Tribunale: corridoio, preparazione, udienza, sentenza, registro; i disegni di aule, corridoio e figurine |
| `server/van.ts`, `server/van-text.ts`, `shared/van.ts` | Il furgone: officina, strade, veglie, lavori, incontri, registro; tutte le frasi; le regole e la guida, uguale nel browser e sul server |
| `server/loners.ts`, `server/loners-text.ts`, `shared/loners.ts` | La rivista e i tre che la fanno: dove sono, i numeri, le bozze, gli articoli, i lavori, il sotterraneo |
| `client/src/views/Van*.tsx` | La pagina Furgone: cortile e strade, officina, guida, veglia, registro, rivista |
| `client/src/van-art.ts`, `van-room.ts`, `van-road.ts`, `van-stake.ts`, `van-press.ts` | I disegni: i modelli e il cortile, gli interni, la strada, la via dal finestrino, il furgone della rivista e le copertine |
| `server/calls.ts`, `server/calls-text.ts`, `shared/calls.ts` | Il centralino: chi risponde e come, la telefonata battuta per battuta, le spie, gli incarichi, chi ascolta; tutte le frasi; le regole e il turno, uguale nel browser e sul server |
| `client/src/views/Calls.tsx`, `client/src/views/CallsDesk.tsx`, `client/src/views/CallsLive.tsx`, `client/src/views/CallsShift.tsx`, `client/src/views/CallsBits.tsx` | La pagina Centralino: il quadro; numeri, incarichi, voci, stanza e registro; la telefonata; il turno; i pezzi in comune |
| `client/src/calls-art.ts` | Il disegno del centralino: la stanza, i nove posti dove squilla un telefono, il quadro del turno, le figurine di voci, motivi e destinazioni |
| `server/world.ts` | Tutti i sistemi, montati nell'ordine giusto: lo usano il server e ogni simulazione, così nessuno resta fuori dalle prove |
| `server/faults.ts`, `shared/faults.ts`, `client/src/views/Safe.tsx` | Il registro dei difetti; la rete sotto ogni pagina, che la isola se si rompe e lo dice al server |
| `server/limits.ts` | Quanto può chiedere al server una persona sola: code, finestre, stati raggruppati, tempo di processore |
| `scripts/collaudo.ts`, `scripts/giro.ts` | Il collaudo del mondo, e l'elenco delle pagine che devono aprirsi sempre |
| `scripts/agency-looks.ts` → `shared/agency-looks.ts` | Che cosa si vede in ogni ritratto (capelli, occhiali, vestito), perché le descrizioni dicano il vero |
| `scripts/agency-bot.ts` | Un automa che risolve casi con più o meno attenzione e conta giorni, stelle e nomi giusti |
| `server/bench.ts`, `server/bench-text.ts`, `shared/bench.ts` | Il banco: clienti, misure, riparazioni, mercatino, mensola, sfida della settimana; tutte le frasi; i 24 apparecchi con i loro circuiti, i pezzi, i guasti e i conti |
| `client/src/views/Bench.tsx`, `client/src/views/BenchWork.tsx`, `client/src/views/BenchShelf.tsx`, `client/src/views/BenchBits.tsx` | La pagina Riparazioni: il banco, i clienti e la piazza; l'apparecchio aperto; mensola, attrezzi e registro; i pezzi in comune |
| `client/src/bench-parts.ts`, `client/src/bench-board.ts`, `client/src/bench-devices.ts`, `client/src/bench-room.ts` | Il disegno del banco: i 31 tipi di pezzo, le schede (480×270, raddoppiate), gli apparecchi, il laboratorio, la bottega e la piazza |
| `scripts/site-bot.ts` | Un automa che entra nelle sedi a varie bravure e conta come va a finire: serve a tarare la difficoltà |
| `scripts/bench-bot.ts` | Un automa che ripara apparecchi con attrezzi diversi e conta stelle, minuti e guadagno |
| `scripts/arcade-sim.ts` | Fa giocare gli automi a varie bravure e stampa punti, durata e tempi: serve a tarare medaglie e record |
| `client/src/pix.ts` | Il motore delle scene: materia, luce, riflessi, nebbia e una tavolozza fissa di 256 colori |
| `client/src/street-art.ts`, `client/src/towns-art.ts` | Le strade: palazzi, botteghe, cielo e meteo; lo stile e il monumento di ogni città |
| `client/src/figure.ts`, `client/src/folk-art.ts` | Le figurine: corpo, pettinature, vestiti e pose; chi è alla finestra, i passanti, la memoria dei disegni già fatti |
| `client/src/street-life.ts` | Le scenette sui marciapiedi (musicisti, carretti, ragazzi, piccioni…), bici e scooter |
| `client/src/badges.tsx`, `client/src/ach-data.ts` | L'icona di un traguardo o di un'impresa, anche spenta o colorata a metà; dove sta ognuna nei fogli |
| `scripts/badges/` | Le icone dei traguardi: disegna le 1354 icone e i fogli in `client/public/art/ach/` (`python3 scripts/badges/build.py`) |
| `scripts/faces/` | I ritratti degli abitanti: smonta i cento ritratti PixelLab dello schedario e ne ricava uno diverso per ognuno dei 365 (`python3 scripts/faces/build.py`) |
| `server/places.ts`, `server/place-text.ts`, `server/place-scenes.ts`, `server/doc-text.ts`, `shared/places.ts` | Dentro i sistemi: stanze dei mestieri, quadri, leve, documenti, giornate e le operazioni che ne nascono |
| `client/src/views/Place.tsx`, `client/src/place-art.ts` | La stanza nella Console, il lettore dei documenti, le giornate sulla mappa; chi c'è nella stanza e la ronda di notte |
| `client/src/room-kit.ts`, `client/src/rooms-a.ts`, `client/src/rooms-b.ts` | I mobili, le lampade e gli schermi; le trenta stanze |
| `scripts/scenes.ts` | Disegna strade, stanze, botteghe, palazzi, viaggi, stazioni radio, cartoline, cabinati, figurine e fotografie senza browser e scrive un PNG: per guardarle tutte e per le figure di questa pagina |
| `server/irc-crowd.ts` | Che cosa dicono gli abitanti su ReticoloNet, e come rispondono |
| `server/irc.ts`, `server/irc-text.ts` | ReticoloNet: canali, comandi, bot; MOTD, chiacchiere e voci di corridoio |
| `server/admin.ts` | Il pannello dell'amministratore |
| `shared/achievements.ts`, `shared/achievements-one.ts`, `shared/progress.ts` | Traguardi, e il loro testo al singolare; specializzazioni |
| `server/heist.ts`, `shared/heist.ts`, `client/src/views/Heist.tsx` | Colpi in squadra: ritrovo, giri dal vivo, abitanti come compagni |
| `server/rooms.ts`, `shared/rooms.ts`, `client/src/views/Rooms.tsx`, `client/src/rooms-art.ts` | Le stanze del gateway: pianta, rivali, registrazioni, assalti; i disegni sono generati dal codice |
| `server/away.ts`, `server/webpush.ts`, `shared/away.ts` | Il riassunto al rientro; notifiche Web Push senza dipendenze |
| `shared/guide.ts`, `client/src/views/Guide.tsx` | La guida alla prima missione, la prima caccia dei blu e le schede progressive |
| `shared/balance.ts` | Il premio alla cellula in minoranza |
| `client/src/notes.ts`, `client/src/views/Notes.tsx` | Il taccuino degli indirizzi |
| `shared/devlog.ts` | Le novità mostrate ai giocatori |
| `client/src/i18n.ts`, `client/src/i18n/en.json` | La lingua: scelta, catalogo inglese, traduttore dei testi a schermo |
| `server/worldgen.ts` | Generatore del mondo: circa 550 nodi di 14 tipi su 73 città, datori di lavoro e PC di casa dei cittadini |
| `server/people.ts` | I 100 cittadini (generati da un seme fisso) che popolano anagrafe, casellario, atenei e banche |
| `shared/depth.ts` | Rarità, exploit e chip, fama, etica, capi d'accusa e mandati, imprese |
| `server/db.ts` | Persistenza SQLite (documenti JSON) e account (chiavi con scrypt, sessioni salvate come impronta) |
| `server/main.ts` | HTTP statico + WebSocket, tick a 4 Hz |
| `client/src/pixel.ts` | Pixel art procedurale: mappa 320×180, glifi, rimbalzi, skyline |
| `client/src/views/` | Accesso, deck, mappa, console d'intrusione, bacheca, mercato, ecc. |

Il client non riceve mai segreti: password, autore reale delle righe di log e honeypot altrui
restano sul server. Le azioni sono validate e temporizzate dal server; il client interpola solo
le barre (trace e task) fra un aggiornamento e l'altro.

## Grafica

Le immagini in pixel art (scena d'accesso, icone dei software e dei nodi, ritratti NPC, icona dell'app) sono generate
con PixelLab: vedi [ASSETS.md](ASSETS.md) e `scripts/pixellab.ts`. Se un file manca, il client ripiega sul disegno procedurale.

I 365 ritratti degli abitanti nascono da quei disegni: `scripts/faces/build.py` separa capelli, pelle e vestiti dei cento ritratti
dello schedario e li ricompone con altre tinte, altri busti e altri dettagli. Il risultato dipende solo dall'elenco degli abitanti.
Lo stesso programma annota pettinatura, barba, occhiali e vestiti di ognuno, e con quelli `client/src/figure.ts` disegna la figurina.

Le icone dei traguardi le disegna `scripts/badges/build.py`: ogni foglio sta in **256 colori**, e tutti insieme pesano circa 1 MB.

```bash
python3 scripts/badges/build.py
```

Le strade e le stanze le disegna il codice, punto per punto, con una tavolozza fissa di **256 colori**. La parte ferma si dipinge una
volta sola, prima la materia e poi le luci; a ogni immagine si muovono persone, veicoli, schermi, pioggia e riflessi.

```bash
node scripts/scenes.ts street strade.png 319 2 2 "Roma,10,sereno" "Tokyo,22,pioggia"
```

```bash
node scripts/scenes.ts rooms stanze.png 213 2 3 casino hotel,21 radar,2
```

```bash
node scripts/scenes.ts folk figurine.png 420 3 1 walk phone,40 sit,80 guitar,120
```

```bash
node scripts/scenes.ts shops botteghe.png 213 2 3 cafe,9,Vienna libri,16,Lisbona giochi,22,Seul
```

```bash
node scripts/scenes.ts blocks palazzi.png 330 2 3 Roma,20,sereno,orto Tokyo,23,pioggia,antenna Stoccolma,8,neve,caldaia
```

```bash
node scripts/scenes.ts travel viaggi.png 480 2 2 "oriente,Vienna,120,18.1,sereno" "volo:Los Angeles,Tokyo,150,6.8,sereno"
```

```bash
node scripts/scenes.ts cards cartoline.png 120 2 4 Roma Tokyo balena vulcano
```

```bash
node scripts/scenes.ts site sedi.png 480 2 2 "casino,notte,14,tutto" "corsia,giorno,9,tutto" "hotel,ronda,12,tutto"
```

```bash
node scripts/scenes.ts photos foto.png 240 2 3 strada,9,neon tavolo:sushi,cucina bestia:gatto,2,0,letto
node scripts/scenes.ts board schede.png 480 2 2 cubo,med=corto polimonda   # le schede del banco; anche gadgets, bench, piazza, queue, items
node scripts/scenes.ts tail strade.png 480 2 2 Tokyo,21,pioggia,120 Parigi,17,sereno   # un pedinamento; anche stake, lens, torch, office, clues
node scripts/scenes.ts studio studi.png 480 2 2 "soffitta,21,sereno,2,acceso" "barca,18,pioggia,3,bussano"   # gli studi della radio; anche live, ring, covers, shows
node scripts/scenes.ts home stanze.png 480 2 2 "Tokyo,22,pioggia,3,12,terminale+telefono" "Roma,9,sereno,1,40,porta"   # la stanza della pagina Oggi; giorno per le icone
```

```bash
node scripts/scenes.ts models mezzi.png 200 2 4 epoca russo liner elica
```

```bash
node scripts/scenes.ts cabs cabinati.png 160 3 3 coax,4200 swarm,1500 nightline,2800
```


Le schermate del README si rifanno con `scripts/showcase.ts`: prepara un mondo di prova pieno di cose (nodi scoperti, cronaca,
persone, creature, copertura, Borsa, una commissione) e le fotografa con Chromium senza finestra, a 2160×1350.
## Audio

Musica ed effetti sono sintetizzati nel browser con il Web Audio API, alla maniera delle schede FM anni '90
(AdLib / Sound Blaster): nessun file audio. `client/src/audio.ts` contiene il motore (voci FM a due operatori,
batteria sintetica, 13 effetti: modem, tastiera, allarmi, sirene, cassa…), `client/src/music.ts` il sequencer
generativo con tre brani: titolo (La minore, 86 bpm), deck (Re minore, 100 bpm) e inseguimento (Mi minore,
da 128 a 156 bpm secondo l'avanzamento del trace), più dieci generi per la radio pirata. Musica ed effetti si attivano separatamente dalla barra in alto;
il browser sblocca l'audio al primo clic o tasto.

## PWA e Android

Il client è una PWA (manifest + service worker, icone PNG 192 e 512), e c'è un'**app Android**:
[scarica l'APK](https://github.com/Indr1d-C0ld/Aether/releases/latest/download/aether.apk) (Android 7 o più recente,
con Chrome; si installa permettendo le origini sconosciute).

L'app è una Trusted Web Activity generata con Bubblewrap: un guscio di pochi MB che apre il gioco in linea a tutto
schermo, quindi è sempre aggiornata senza ripubblicarla. Il dominio la riconosce con
`https://timrouter.dns.army/.well-known/assetlinks.json`. Il file è unico per tutto il dominio e lo installa la
landing di Balthasar (`.well-known/assetlinks.json` nel suo repository), con una voce per ogni app: quella di
AETHER è la stessa di `android/assetlinks.json`.
Come rigenerarla, compilarla e firmarla: [android/README.md](android/README.md).

## Lingue

Il gioco si gioca in **italiano** o in **inglese**: «IT» ed «EN», in alto sulla pagina d'ingresso e nel deck. Chi sceglie
una lingua e chi sceglie l'altra giocano nello stesso mondo, insieme. La scelta resta nel browser (`aether.lang`) e
arriva al server con l'accesso, che la ricorda per ogni handle.

Il codice è scritto in italiano. Per l'inglese c'è un catalogo, [`client/src/i18n/en.json`](client/src/i18n/en.json), che va
dalla frase italiana a quella inglese: frasi esatte e modelli con parti variabili (`"Calore {0}"` → `"Heat {0}"`). Il
traduttore in [`client/src/i18n.ts`](client/src/i18n.ts) guarda la pagina e sostituisce i testi man mano che compaiono,
attributi compresi (`title`, `placeholder`, `aria-label`); per un elemento fatto di solo testo cerca prima la frase intera,
poi i pezzi. Quello che non è nel catalogo resta in italiano; i testi scritti dai giocatori (IRC, messaggi dei BBS) e i
loro nomi non si toccano. Il catalogo si carica solo in inglese.

Il server scrive sempre in italiano: il catalogo contiene anche i modelli ricavati dai suoi testi (posta, notifiche,
contratti, Cronaca, abitanti, BBS, schede dei nodi), e il client di chi gioca in inglese li traduce come il resto. Un testo
che non si trova intero si traduce a righe e poi a periodi. Resta in italiano l'IRC, che è una chat.

Per tenere il catalogo al passo:

```bash
node scripts/i18n-extract.ts mancanti.json     # le frasi di client, shared/ e server/ ancora senza traduzione
node scripts/i18n-merge.ts tradotte.json       # unisce { exact, patterns } al catalogo
node scripts/i18n-crawl.ts 7490 visti.json     # giro in inglese con Chromium: quello che resta in italiano a schermo
```

## Licenza

AETHER è software libero, distribuito sotto la [GNU General Public License versione 3](LICENSE).
Puoi usarlo, studiarlo, modificarlo e ridistribuirlo alle condizioni di quella licenza; non c'è alcuna garanzia.

AETHER è un tributo a *Uplink* (Introversion Software): non contiene codice né materiale di quel gioco.
