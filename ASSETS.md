# Grafica AETHER — PixelLab

**Stato:** tutte le 32 immagini sono generate in `client/public/art/` (più `icon-192.png` e `icon-512.png`,
ingrandite senza filtri da `icon-64.png`). Prompt, palette e dimensioni effettive sono in `art/jobs.json`.

Per rigenerare un'immagine: cancella il file e lancia `node scripts/pixellab.ts <parte-del-nome>`
(token in `~/.config/pixellab/token` o nella variabile `PIXELLAB_TOKEN`; ogni immagine costa 1 generazione).

Stile comune: pixel art VGA fine anni '80, palette ristretta (blu notte, ciano neon, magenta, ambra),
contorno scuro, niente antialiasing. Ogni file va in `client/public/art/` col nome indicato;
se un file manca, il client ripiega sul disegno procedurale o non mostra l'immagine.

Palette di riferimento (da `client/src/styles.css`):
`#05060b #0a0d18 #121a30 #1f2c4d #2f4472 #7487b3 #d6e4ff #2ef2ff #ff2bd6 #39ff88 #ffb000 #ff3355 #3d8bff #9d5cff`

| File | Dimensione | Strumento | Soggetto |
|---|---|---|---|
| `hero.png` | 320×120 | create_image_pixflux (o pro) | Skyline cyberpunk notturna sotto la pioggia, sole synthwave a strisce all'orizzonte, insegne al neon, antenne con luci rosse; in primo piano la finestra di un covo hacker con un terminale CRT acceso |
| `icon-512.png` | 64×64 poi ingrandita ×8 | create_image_pixen / pixflux | Icona dell'app: una «A» stilizzata come un circuito ciano su nero, con una riga magenta |
| `tools/breaker.png` | 32×32 | create_image_pixen | Lucchetto che si spacca con caratteri verdi |
| `tools/dict.png` | 32×32 | idem | Libro aperto con parole luminose |
| `tools/proxy.png` | 32×32 | idem | Muro di mattoni digitale con un varco |
| `tools/firewall.png` | 32×32 | idem | Muro di fiamme ciano con uno squarcio |
| `tools/monbypass.png` | 32×32 | idem | Occhio di telecamera barrato |
| `tools/decrypt.png` | 32×32 | idem | Chiave che apre un file con simboli cifrati |
| `tools/logdel.png` | 32×32 | idem | Gomma che cancella righe di testo |
| `tools/tracker.png` | 32×32 | idem | Radar circolare con un punto rosso |
| `tools/forensics.png` | 32×32 | idem | Lente d'ingrandimento su un'impronta digitale |
| `tools/bdkit.png` | 32×32 | idem | Fiala di veleno verde collegata a un cavo |
| `tools/honey.png` | 32×32 | idem | Vasetto di miele con un file dentro |
| `tools/patch.png` | 32×32 | idem | Scudo con un cerotto a croce |
| `kinds/relay.png` … `kinds/transit.png` | 32×32 (mostrate a 48) | idem | Un'icona per tipo di nodo: antenna (relay), sigillo dell'anagrafe (registry), tocco di laurea (edu), distintivo (law), archivio a cassetti (gov), caveau (bank), grattacielo (corp), provetta (lab), giornale (news), grafico di borsa (market), treno maglev (transit) |
| `npc/nyx.png`, `npc/kite.png`, `npc/moth.png`, `npc/razor.png`, `npc/warden-sable.png`, `npc/iris.png`, `npc/hound.png` | 64×64 (mostrate a 24) | create_image_pixflux | Ritratti a mezzo busto: hacker rossi con occhiali a specchio, cappuccio, impianti; analisti blu con cuffie e visori |
| `people/p001.png` … `people/p100.png` | 64×64 | create_image_pixflux | Foto tessera dei cento cittadini dello schedario (prompt da `scripts/people-jobs.ts`) |
| `crowd/c001.png` … `crowd/c365.png` | 64×64 | `scripts/faces/build.py` | Ritratti degli abitanti, ricavati dalle foto tessera: nessuna generazione PixelLab in più |
| `ach/<categoria>.png`, `ach/imprese.png` | fogli di 192 punti di larghezza, icone di 48×48 | `scripts/badges/build.py` | Le icone dei 4864 traguardi (una riga per serie, una colonna per grado) e delle 25 imprese: disegnate dal codice, senza PixelLab |

## I ritratti degli abitanti

`python3 scripts/faces/build.py [foglio.png]` rifà i 365 file di `crowd/` e `client/src/faces-data.ts` in una ventina di secondi.
Va rilanciato se cambiano gli abitanti di `server/crowd-gen.ts`; `scripts/smoke-crowd.ts` controlla che ce ne sia uno a testa e che
siano tutti diversi. Le correzioni a mano, ritratto per ritratto, stanno in `scripts/faces/hints.py`, le tinte in `scripts/faces/tints.py`. Servono Python 3 con numpy,
scipy, opencv e Pillow.

Dalla 0.39.0 `faces-data.ts` porta anche sette lettere per abitante (capelli, vestito, barba, occhiali, cappello, segni, età), prese dalle
tabelle in fondo a `hints.py`: servono a `client/src/figure.ts` per disegnare la figurina che cammina per strada.

Nella 0.38.0 quattro foto tessera (`p004`, `p034`, `p067`, `p068`) sono state ripulite a mano da qualche punto fuori posto.

## Botteghe, palazzi e cabinati

Gli interni delle quindici botteghe e la grafica dei sei giochi (0.40.0) li disegna il codice mentre si gioca, con la stessa tavolozza di
256 colori delle strade: non ci sono file di immagine. I giochi stanno in uno schermo di 160×144 punti. Per guardarli senza browser:
`node scripts/scenes.ts shops …` e `node scripts/scenes.ts cabs …`.

Anche i palazzi (0.41.0) sono disegnati dal codice, con la stessa tavolozza: `node scripts/scenes.ts blocks …`.

Lo stesso vale per i viaggi (0.42.0): paesaggi, mezzi, stazioni, cartoline, immagini delle chiavi. La scena misura 480×270 punti, raddoppiati a 960×540.
Comandi: `node scripts/scenes.ts travel …`, `cards …`, `keys …`, `models …`. `scripts/smoke-travel-art.ts` controlla 141 scene e il limite dei 256 colori.

E per l'etere (0.43.0): il ricevitore, la via delle reti, la piazza, la mappa della caccia alla volpe, le cartoline di conferma e le 65 icone degli oggetti sono disegnati dal codice.
Le sedici immagini dei satelliti stanno in `shared/radio-pics.ts`, 24×20 punti in bianco e nero. Comandi: `node scripts/scenes.ts rx …`, `nets …`, `near …`, `fox …`, `qsl …`, `ricons …`;
`scripts/smoke-radio-art.ts` li controlla in tutte le città e a bordo di tutti i mezzi.

Anche le sedi (0.44.0) le disegna il codice: pavimenti, muri, 113 arredi, persone e cani visti dall'alto, luci, coni delle telecamere, la pianta azzurra, le 51 icone e la mensola dei trofei.
La scena misura 480×270 punti, raddoppiati a 960×540, al massimo 256 colori. Comandi: `node scripts/scenes.ts site …`, `blue …`, `props …`, `minis …`, `sicons …`, `shelf …`;
`scripts/smoke-site-art.ts` controlla tutti e trenta i mestieri, di notte e di giorno.

Le fotografie del telefono (0.45.0) nascono dal codice come tutto il resto: nove tavoli, 38 oggetti, 37 soggetti, 27 animali, i tetti, le cornici dei finestrini, otto pellicole, la macchina fotografica e le scatole dei rullini.
Ogni foto misura 240×160 punti e sta in 256 colori; il mirino 480×270, raddoppiati a 960×540. Le fototessere usano i ritratti degli abitanti. Comandi: `node scripts/scenes.ts photos …`, `cam …`, `films …`;
`scripts/smoke-photo-art.ts` sviluppa due giornate intere e controlla oggetti, animali, pellicole e folla.

Anche il banco (0.46.0) lo disegna il codice: 31 tipi di pezzo con i segni dei loro guasti, 24 schede, 24 apparecchi con dodici vernici, sedici adesivi e tre edizioni rare, 71 oggetti da comprare, il laboratorio, la bottega e la piazza del mercatino.
Le schede e il laboratorio misurano 480×270 punti, raddoppiati a 960×540; tutto sta in 256 colori. Comandi: `node scripts/scenes.ts board …`, `gadgets …`, `bench …`, `piazza …`, `queue …`, `items …`;
`scripts/smoke-bench-art.ts` li controlla uno per uno.

Anche l'agenzia (0.47.0) nasce dal codice: la strada del pedinamento, la facciata con le dodici finestre e il cruscotto, il mirino, le stanze al buio, l'ufficio con dieci attrezzi e trentuno arredi, le 112 figure degli indizi. I volti sono i ritratti degli abitanti.
Le scene sono larghe 480 punti, raddoppiate; tutto sta in 256 colori. Comandi: `node scripts/scenes.ts tail …`, `stake …`, `lens …`, `torch …`, `office …`, `clues …`;
`scripts/smoke-agency-art.ts` le controlla in ogni città, ora e tempo. `node scripts/agency-looks.ts` rilegge i ritratti e riscrive `shared/agency-looks.ts`.

La radio pirata (0.49.0) è disegnata dal codice: `client/src/onair-art.ts` per gli otto studi, il banco della diretta, la mappa con il cerchio, le settanta copertine e le sedici figure dei programmi; le icone dei suoi 224 traguardi stanno in `scripts/badges/things11.py`.

Il centralino (0.50.0) è disegnato dal codice: `client/src/calls-art.ts` per la stanza, i nove posti delle telefonate, il quadro del turno e le 47 figurine; le icone dei suoi 212 traguardi stanno in `scripts/badges/things12.py`.

Il furgone (0.51.0) è disegnato dal codice: `client/src/van-art.ts` (modelli, vernici, insegne, cortile), `van-room.ts` (interni e 38 pezzi), `van-road.ts` (la strada), `van-stake.ts` (la via dal finestrino), `van-press.ts` (il furgone della rivista e le copertine). I volti dei tre della rivista, `client/public/art/crowd/l01.png`–`l03.png`, sono varianti dei ritratti PixelLab fatte con `scripts/faces/trio.py`; le icone dei 336 traguardi stanno in `scripts/badges/things13.py`.

Il tribunale (0.52.0) è disegnato dal codice: `client/src/court-art.ts` (aule, corridoio, figurine) e gli abiti in `client/src/figure.ts`. I volti di toghe e giudici, `client/public/art/crowd/a01.png`–`a09.png` e `g01.png`–`g08.png`, sono varianti dei ritratti PixelLab fatte con `scripts/faces/court.py`; le icone dei 220 traguardi stanno in `scripts/badges/things14.py`. Comandi: `node scripts/scenes.ts aula 480 …`, `hall 480 …`, `gicons 24 …`.

Le identità (0.53.0) sono disegnate dal codice: `client/src/alias-art.ts` (camerino, otto luoghi, figurine). I novantasei volti, `client/public/art/crowd/v010.png`–`v127.png` (due cifre per la faccia, una per il trucco), sono varianti dei ritratti PixelLab fatte con `scripts/faces/volti.py`; le icone dei 236 traguardi stanno in `scripts/badges/things15.py`. Comandi: `node scripts/scenes.ts stanza 480 …`, `uscita 480 …`, `aicons 24 …`.

Il registro (0.54.0) è disegnato dal codice: `client/src/ledger-art.ts` (sala, quattordici strumenti, nastro, taratura) e `client/src/land-mask.ts` (le terre emerse); le icone dei 140 traguardi stanno in `scripts/badges/things16.py`. Comandi: `node scripts/scenes.ts sala 480 …`, `gauge 84 …`, `tape 480 …`, `fork 320 …`.

Il meteo (0.55.0) è disegnato dal codice: `client/src/sky-dome.ts` (il cielo, le nuvole e i fenomeni), `client/src/sky-art.ts` (terrazza, strumenti, carta, campi, figurine) e `client/src/sky-map.ts` (il tempo sulla mappa); le icone dei 188 traguardi stanno in `scripts/badges/things17.py`. Comandi: `node scripts/sky-shots.ts <file> nuvole 1 10`, `fenomeni 1 10`, `cielo …`.

Le orbite (0.56.0) sono disegnate dal codice: `client/src/orbit-dome.ts` (tetto, cupola, attrezzi, stazioni, tavolo dei numeri), `client/src/orbit-pic.ts` (nuvole, posti dall'alto, carta del mondo) e `client/src/orbit-art.ts` (satelliti, cartoline, Belvedere); le icone dei 160 traguardi stanno in `scripts/badges/things18.py`. Quadri di prova: `node scripts/orbit-shots.ts <file> …`, con le scene di `scripts/orbit-scene.ts`.

Il robot (0.57.0) è disegnato dal codice: `client/src/robot-art.ts` (pezzi e ritratto), `robot-room.ts` (casa, cimeli, ricordi), `robot-places.ts` (piante e cartoline), `robot-ring.ts` (la palestra) e `robot-moves.ts` (le mosse); le icone dei 228 traguardi stanno in `scripts/badges/things19.py`. Quadri di prova: `node scripts/robot-shots.ts <file> …`, con le scene di `scripts/robot-scene.ts` e `scripts/robot-scene2.ts`.

Le stazioni di numeri (0.58.0) sono disegnate dal codice: `client/src/numbers-room.ts` (stanza e attrezzi), `numbers-fall.ts` (cascata e mano), `numbers-map.ts` (carta dei rilevamenti) e `numbers-card.ts` (cartoline e buste); le voci e le sigle sono sintetizzate da `numbers-voice.ts`, senza file audio; le icone dei 264 traguardi stanno in `scripts/badges/things20.py`. Quadri di prova: `node scripts/numbers-shots.ts <file> …`, con le scene di `scripts/numbers-scene.ts` e `scripts/numbers-scene2.ts`.

Le immagini a scansione lenta (0.59.0) sono disegnate dal codice: `client/src/slow-room.ts` (studio, attrezzi, nota), `slow-themes-a.ts` e `slow-themes-b.ts` (48 soggetti), `slow-signs.ts` (cartelli), `slow-pic.ts` e `slow-develop.ts` (cornici, difetti, disturbi); il canto è sintetizzato da `slow-sound.ts`, senza file audio; le icone dei 268 traguardi stanno in `scripts/badges/things21.py`.

Il traffico nel cielo (0.60.0) è disegnato dal codice: `client/src/traffic-room.ts` (soffitta, attrezzi, copertine), `traffic-plane.ts` (64 modelli, di lato e dall'alto), `traffic-sky.ts` (lucernario, fotografie, luci), `traffic-scope.ts` (schermo tondo, aggancio), `traffic-chart.ts` (carte delle letture); i suoni sono sintetizzati da `traffic-sound.ts`, senza file audio; le icone dei 308 traguardi stanno in `scripts/badges/things22.py`.

La sala d'ascolto (0.61.0) è disegnata dal codice: `client/src/sala-room.ts` (stanza, pezzi, lezioni, copertine) e `sala-paper.ts` (rotoli, mani, sughero, carte, curva); i suoni sono sintetizzati da `client/src/audio.ts`, senza file audio; le icone dei 312 traguardi stanno in `scripts/badges/things23.py`.

La stanza della pagina Oggi (0.48.0) è disegnata dal codice: `client/src/home-art.ts` per la stanza e i trentatré arredi, `client/src/today-icons.ts` per le ventiquattro icone di attività e umori. Comandi: `node scripts/scenes.ts home …` e `giorno …`.

## Le icone dei traguardi

`python3 scripts/badges/build.py` rifà i dodici fogli di `ach/` e `client/src/ach-data.ts` in una quindicina di secondi; con `--poster FILE`
scrive invece una tavola con tutte le icone (`docs/img/traguardi.png`). Che cosa si vede in ognuna sta in `scripts/badges/plan.py`,
gli oggetti in `things1.py` … `things8.py`, luce e cornici in `engine.py`. Va rilanciato quando si aggiunge o si rinomina una serie di
`shared/achievements.ts`. Servono Python 3 con numpy, scipy e Pillow, e Node per leggere i nomi delle serie.

Costo stimato: circa 30-45 generazioni PixelLab
(1 per icona piccola e per ritratto, 1-15 per la scena principale a seconda dello strumento).
