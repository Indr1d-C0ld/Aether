# AETHER per Android

L'app è una **Trusted Web Activity**: un guscio Android minimo (circa 1 MB) che apre il gioco in linea,
`https://timrouter.dns.army/aether/`, a tutto schermo, con il motore di Chrome. Il gioco vero resta sul server:
quando AETHER si aggiorna, l'app non va ripubblicata.

## File

| File | Cosa contiene |
|---|---|
| `twa-manifest.json` | La configurazione dell'app: pacchetto `army.dns.timrouter.aether`, nome, colori, icone, versione |
| `genera.mjs` | Rigenera il progetto Android in `progetto/` dalla configurazione, con la libreria di Bubblewrap |
| `compila.sh` | Compila e firma: `dist/aether-<versione>.apk` (installazione diretta) e `.aab` (per un negozio) |
| `assetlinks.json` | Il collegamento fra dominio e app (vedi sotto) |

`progetto/` e `dist/` non sono nel repository: si rigenerano.

## Compilare

```bash
node android/genera.mjs
bash android/compila.sh
```

Serve la toolchain di Melchior: JDK 17, Android SDK in `~/Android/Sdk`, Bubblewrap installato con npm.
La versione dell'app segue quella del gioco (`package.json`): 0.27.1 diventa il codice di versione 2701.

## La chiave di firma

Sta **fuori dal repository**, in `~/.config/aether-android/`: `aether.keystore` (alias `aether`) e `keystore.env`, con le
password, leggibile solo dal proprietario. Va conservata: un aggiornamento dell'app installata si può firmare solo
con la stessa chiave. Una copia di sicurezza di quella cartella in un posto non pubblico è una buona idea.

Impronta SHA-256 del certificato (pubblica):
`73:16:D2:9C:77:85:9B:09:81:4E:30:25:1B:62:97:7D:C7:53:20:52:21:C0:51:99:F3:36:CC:74:1C:00:65:D9`

## Collegamento fra dominio e app

Perché Android apra il gioco senza la barra dell'indirizzo in cima, il sito deve dichiarare di riconoscere l'app:
`assetlinks.json` va pubblicato alla radice del dominio, in `https://timrouter.dns.army/.well-known/assetlinks.json`.
Il file del dominio è uno solo per tutte le app (AETHER, Retro486...) e sta nel repository della landing di
Balthasar (`.well-known/assetlinks.json`, installato dal suo `installa.sh`). Se la chiave di firma di AETHER
cambia, va aggiornata la sua voce lì, oltre che in `android/assetlinks.json` qui.
Finché non c'è, l'app funziona lo stesso, ma mostra una sottile barra con l'indirizzo.

## Notifiche

Dalla 0.31.0 l'app ha `enableNotifications` acceso: le notifiche del gioco escono a nome di AETHER, col permesso dell'app
(Android 13 o più recente lo chiede). Con un'app più vecchia passano da Chrome.

Se il gioco dice che il permesso è negato (visto il 22 dicembre 2026 su un Oukitel WP56, dove l'app gira in Brave):

1. nelle impostazioni del telefono, App → AETHER → Notifiche, consentirle;
2. chiudere AETHER e riaprirlo dalla sua icona. Il browser rilegge il permesso dell'app solo quando la apre;
3. la barra dell'indirizzo non deve vedersi. Se c'è, il browser ha aperto AETHER come una pagina qualsiasi e usa il suo
   permesso, non quello dell'app: è successo ripartendo a browser spento. Si chiude AETHER, lasciando acceso il browser, e
   lo si riapre.

## Installare sul telefono

Con il debug wireless del telefono (`adb pair`, poi `adb connect`): `adb install -r android/dist/aether-<versione>.apk`.
Oppure si copia l'APK sul telefono e lo si apre, permettendo l'installazione da origini sconosciute.
