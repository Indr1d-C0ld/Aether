#!/usr/bin/env bash
# =============================================================================
# AETHER su Balthasar — installazione e aggiornamento.
#
#   sudo bash deploy/balthasar/installa.sh          (dalla cartella del repository)
#
# Rilanciabile: aggiorna codice e client, lascia il mondo di gioco dov'è.
#
# Cosa fa:
#   1. Node 26 ufficiale in /opt/aether/node (Balthasar ha Node 20 di sistema,
#      che non basta: AETHER usa TypeScript nativo e node:sqlite). Scaricato da
#      nodejs.org e verificato con SHASUMS256.
#   2. compila il client come l'utente che ha lanciato sudo (mai da root),
#      con il percorso pubblico /aether/;
#   3. prepara server, client compilato e dipendenze accanto a quelli in uso, a
#      gioco acceso; il mondo sta in /var/lib/aether (utente di servizio aether);
#   4. ferma il gioco (che salva), copia il mondo in /var/backups/aether (solo
#      root, le ultime 5 copie), cambia il codice in /opt/aether/app (root, sola
#      lettura) e riaccende con l'unità systemd aether.service, in sandbox, in
#      ascolto solo su 127.0.0.1:7077. Il gioco resta fermo pochi secondi;
#   5. conf Apache aether.conf: /aether/ e /aether/ws verso il server;
#      configtest, reload, prova finale.
#
# Se la copia non riesce non cambia niente. Se la versione nuova non risponde
# tornano da soli il codice e il mondo di prima.
#
# Il server salva il mondo ogni 5 minuti (AETHER_FLUSH_S), alla registrazione di
# un handle e all'arresto: niente scritture continue sulla SSD.
# =============================================================================
set -Eeuo pipefail
export PATH=/usr/local/bin:/usr/bin:/bin:/usr/local/sbin:/usr/sbin:/sbin

NODE_VERSION=v26.13.0
PREFIX=/opt/aether
APP=$PREFIX/app
NODE_DIR=$PREFIX/node
DATA=/var/lib/aether
PORT=7077
COPIES=/var/backups/aether
KEEP=5
UNIT=/etc/systemd/system/aether.service
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"

say(){ printf '\033[1;36m==>\033[0m %s\n' "$*"; }
die(){ printf '\033[1;31mERRORE:\033[0m %s\n' "$*" >&2; exit 1; }
version_of(){ sed -n 's/^  "version": "\([^"]*\)".*/\1/p' "$1/package.json"; }

# Risponde la versione attesa? Fino a un minuto e mezzo, ma se si è già riavviata da sola è rotta.
answers(){
  local i
  for ((i = 0; i < 180; i++)); do
    [[ "$(curl -fsS -m 3 "http://127.0.0.1:$PORT/health" 2>/dev/null)" == *"\"version\":\"$1\""* ]] && return 0
    [[ "$(systemctl show -p NRestarts --value aether 2>/dev/null)" =~ ^0?$ ]] || return 1
    sleep 0.5
  done
  return 1
}

# Uscita per errore: secondo il punto in cui si era, si riaccende il gioco o si torna alla versione di prima.
TMP="" COPY="" WORK="" PHASE=preparazione
leave(){
  local rc=$?
  trap - EXIT; set +e
  [[ -n $TMP ]] && rm -rf "$TMP"
  [[ -n $WORK ]] && rm -rf "$WORK"
  if [[ $rc -ne 0 && $PHASE == fermo ]]; then
    say "Non è cambiato niente: riaccendo la versione di prima"
    systemctl start aether.service
    if answers "$(version_of "$APP")"; then say "Risponde: si gioca come prima"
    else printf '\033[1;31mERRORE:\033[0m non risponde: guarda «journalctl -u aether -n 50»\n' >&2; fi
  elif [[ $rc -ne 0 && $PHASE == cambio ]]; then
    journalctl -u aether -n 30 --no-pager
    systemctl stop aether.service
    if [[ -d $PREFIX/app.old ]]; then
      say "Torno alla versione di prima"
      rm -rf "$PREFIX/app.rotta"; [[ -d $APP ]] && mv "$APP" "$PREFIX/app.rotta"
      mv "$PREFIX/app.old" "$APP"
      [[ -f $PREFIX/aether.service.old ]] && install -m 0644 "$PREFIX/aether.service.old" "$UNIT"
      if [[ -n $COPY ]]; then
        # il mondo toccato dalla versione rotta resta da parte: con quella nessuno ha giocato
        local f
        for f in "$DATA"/aether.db{,-wal,-shm}; do [[ -f $f ]] && mv "$f" "$COPIES/scartato-$STAMP-${f##*/}"; done
        install -m 0640 -o aether -g aether "$COPY" "$DATA/aether.db"
      fi
      systemctl daemon-reload; systemctl start aether.service
      if answers "$(version_of "$APP")"; then say "Tornata la versione $(version_of "$APP"): si gioca come prima. Il codice rotto è in $PREFIX/app.rotta"
      else printf '\033[1;31mERRORE:\033[0m non risponde nemmeno la versione di prima. Copia del mondo: %s\n' "${COPY:-nessuna}" >&2; fi
    fi
  fi
  exit "$rc"
}
trap leave EXIT

[[ $EUID -eq 0 ]] || die "lancialo con sudo"
BUILDER="${SUDO_USER:-}"
[[ -n $BUILDER && $BUILDER != root ]] || die "lancialo con sudo da un utente normale: il client si compila come quell'utente"
[[ -f $REPO/package.json && -f $REPO/server/main.ts ]] || die "non trovo il repository di AETHER in $REPO"
if ss -ltnH "sport = :$PORT" | grep -q . && ! systemctl is-active --quiet aether; then
  die "la porta $PORT è già occupata da qualcos'altro"
fi

# ---------------------------------------------------------------- 1. Node 26
if [[ "$("$NODE_DIR/bin/node" --version 2>/dev/null)" != "$NODE_VERSION" ]]; then
  say "Node $NODE_VERSION in $NODE_DIR"
  TMP="$(mktemp -d)"
  TAR="node-$NODE_VERSION-linux-x64.tar.xz"
  curl -fsSL --proto '=https' "https://nodejs.org/dist/$NODE_VERSION/$TAR" -o "$TMP/$TAR"
  curl -fsSL --proto '=https' "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt"
  (cd "$TMP" && grep " $TAR\$" SHASUMS256.txt | sha256sum -c --status) || die "checksum di Node non valido"
  install -d -m 0755 "$PREFIX"
  rm -rf "$NODE_DIR.new"; install -d -m 0755 "$NODE_DIR.new"
  tar -xJf "$TMP/$TAR" -C "$NODE_DIR.new" --strip-components=1 --no-same-owner
  rm -rf "$NODE_DIR"; mv "$NODE_DIR.new" "$NODE_DIR"
fi
NODE="$NODE_DIR/bin/node"
NPM="$NODE_DIR/bin/npm"
"$NODE" --version

# ---------------------------------------------------------------- 2. compilazione del client
say "Compilo il client (utente $BUILDER, percorso /aether/)"
sudo -u "$BUILDER" -H env PATH="$NODE_DIR/bin:/usr/bin:/bin" bash -c "cd '$REPO' && npm ci --no-audit --no-fund && AETHER_BASE=/aether/ npm run build"
grep -q '/aether/assets/' "$REPO/dist/index.html" || die "il client non è stato compilato per /aether/"

# ---------------------------------------------------------------- 3. codice nuovo, accanto a quello in uso
say "Preparo il codice (il gioco è ancora acceso)"
getent group aether >/dev/null || groupadd --system aether
id -u aether >/dev/null 2>&1 || useradd --system --gid aether --home-dir "$DATA" --no-create-home --shell /usr/sbin/nologin aether
install -d -m 0750 -o aether -g aether "$DATA"

STAGE="$PREFIX/app.new"
rm -rf "$STAGE"; install -d -m 0755 "$STAGE"
cp -a "$REPO/server" "$REPO/shared" "$REPO/dist" "$REPO/package.json" "$REPO/package-lock.json" "$REPO/LICENSE" "$STAGE/"
install -d "$STAGE/scripts" && cp -a "$REPO/scripts/admin-account.ts" "$STAGE/scripts/"
# l'app Android: il file che dichiara al telefono che il dominio riconosce l'app (oggi lo serve la landing, con le voci di tutte le app: qui resta come riferimento)
install -d "$STAGE/android" && cp -a "$REPO/android/assetlinks.json" "$STAGE/android/"
(cd "$STAGE" && env PATH="$NODE_DIR/bin:/usr/bin:/bin" HOME=/root "$NPM" ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error)
chown -R root:root "$STAGE"; chmod -R go-w "$STAGE"
NEW="$(version_of "$STAGE")"
[[ -n $NEW ]] || die "non leggo la versione nuova"

# ---------------------------------------------------------------- 4. copia del mondo, cambio, accensione
STAMP="$(date +%Y%m%d-%H%M%S)"
PHASE=fermo
if [[ -f $UNIT ]]; then
  say "Fermo il gioco (salva il mondo)"
  systemctl stop aether.service
fi
if [[ -f $DATA/aether.db ]]; then
  OLD="$(version_of "$APP" 2>/dev/null || true)"
  install -d -m 0700 "$COPIES"
  WORK="$(mktemp -d "$COPIES/.lavoro-XXXXXX")"
  # si lavora su un duplicato, WAL compreso: aprire l'originale da root lascerebbe file che il gioco non può scrivere
  for f in "$DATA"/aether.db{,-wal}; do if [[ -f $f ]]; then cp "$f" "$WORK/"; fi; done
  "$NODE" --disable-warning=ExperimentalWarning -e '
    const { DatabaseSync } = require("node:sqlite");
    const [from, to] = process.argv.slice(1);
    const count = (db) => ["accounts", "docs"].map((t) => db.prepare(`select count(*) n from ${t}`).get().n).join("/");
    const a = new DatabaseSync(from);
    a.prepare("vacuum into ?").run(to);
    const b = new DatabaseSync(to, { readOnly: true });
    const ok = b.prepare("pragma integrity_check").get().integrity_check;
    if (ok !== "ok" || count(a) !== count(b)) throw new Error(`copia non buona: ${ok}`);
    console.log(`copia verificata, account/documenti ${count(b)}`);
  ' "$WORK/aether.db" "$WORK/copia.db" || die "la copia del mondo non è riuscita"
  COPY="$COPIES/aether-$STAMP-v${OLD:-sconosciuta}.db"
  chmod 0600 "$WORK/copia.db"; mv "$WORK/copia.db" "$COPY"
  rm -rf "$WORK"; WORK=""
  say "Mondo copiato in $COPY ($(du -h "$COPY" | cut -f1))"
  find "$COPIES" -maxdepth 1 -name 'aether-*.db' -printf '%f\n' | sort -r | tail -n +$((KEEP + 1)) | while read -r f; do rm -f "$COPIES/$f"; done
fi

say "Metto la versione $NEW e la accendo"
rm -rf "$PREFIX/app.old" "$PREFIX/aether.service.old"
if [[ -f $UNIT ]]; then cp "$UNIT" "$PREFIX/aether.service.old"; fi
PHASE=cambio
if [[ -d $APP ]]; then mv "$APP" "$PREFIX/app.old"; fi
mv "$STAGE" "$APP"
install -m 0644 "$HERE/aether.service" "$UNIT"
systemctl daemon-reload
systemctl enable aether.service >/dev/null
systemctl start aether.service
answers "$NEW" || die "la versione $NEW non risponde"
PHASE=fatto

# ---------------------------------------------------------------- 5. Apache
say "Apache: /aether/"
a2enmod -q proxy proxy_http proxy_wstunnel headers >/dev/null
install -m 0644 "$HERE/aether-apache.conf" /etc/apache2/conf-available/aether.conf
a2enconf -q aether >/dev/null
if ! apache2ctl configtest 2>/dev/null; then
  a2disconf -q aether >/dev/null
  apache2ctl configtest || true
  die "configurazione di Apache non valida: aether.conf disabilitata, il resto del sito non è stato toccato"
fi
systemctl reload apache2

# ---------------------------------------------------------------- prova finale
say "Prova"
sleep 1
curl -fsS -o /dev/null -w 'pagina  %{http_code}\n' "http://127.0.0.1/aether/"
curl -fsS "http://127.0.0.1/aether/health"; echo
rm -rf "$PREFIX/app.old" "$PREFIX/aether.service.old" "$PREFIX/app.rotta"
say "Fatto, versione $NEW: https://timrouter.dns.army/aether/"
echo "Account dell'amministratore (crearlo o cambiargli la chiave):"
echo "  sudo -u aether $NODE $APP/scripts/admin-account.ts --db $DATA/aether.db admin"
