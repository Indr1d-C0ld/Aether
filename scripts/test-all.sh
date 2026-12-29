#!/usr/bin/env bash
# Lancia tutti i test, ognuno su un server e un mondo suoi (gli NPC di un mondo condiviso possono falsare i risultati),
# alcuni alla volta su porte diverse.
# Uso: scripts/test-all.sh [porta di partenza]       JOBS=4 quanti insieme
cd "$(dirname "$0")/.." || exit 1
export BASE="${1:-7090}" TMP="$(mktemp -d)"
JOBS="${JOBS:-4}"
# /tmp sta in memoria: se va tutto bene non resta niente, se qualcosa fallisce restano solo i registri
finito=
pulisci() {
  if [ -n "$finito" ] && [ ! -e "$TMP/fallito" ]; then rm -rf "$TMP"; else rm -f "$TMP"/*.db "$TMP"/*.db-shm "$TMP"/*.db-wal; fi
}
trap pulisci EXIT
trap 'exit 130' INT TERM HUP
run() {
  local t="$1" port=$((BASE + $2)) pid
  export AETHER_DB="$TMP/$t.db"
  AETHER_DEV=1 AETHER_FAST=1 AETHER_PORT="$port" AETHER_PUSH_TEST="http://127.0.0.1:$((port + 1000))" node server/main.ts > "$TMP/$t.server.log" 2>&1 &
  pid=$!
  for _ in $(seq 400); do curl -s -o /dev/null "http://127.0.0.1:$port/health" && break; sleep 0.1; done
  if node "scripts/$t.ts" "$port" > "$TMP/$t.log" 2>&1; then echo "OK    $t"; else echo "FAIL  $t (vedi $TMP/$t.log)"; touch "$TMP/fallito"; fi
  grep -E "^FAIL|TypeError|Error:" "$TMP/$t.log" | head -5
  # un errore nel server conta anche se il test non se n'è accorto
  if grep -qE "TypeError|RangeError|ReferenceError" "$TMP/$t.server.log"; then echo "FAIL  $t: errori nel server (vedi $TMP/$t.server.log)"; touch "$TMP/fallito"; fi
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
}
export -f run
i=0
# i più lunghi per primi, così le corsie finiscono insieme
for t in smoke-world smoke-integrity smoke-once smoke-depth smoke-blue smoke-malware smoke-net smoke-bbs smoke-zones smoke-surprises smoke smoke-gateway smoke-market smoke-soc smoke-admin smoke-grid smoke-rotors smoke-tones smoke-bio smoke-life smoke-orgs smoke-citizens smoke-stocks smoke-jobs smoke-ownbbs smoke-intel smoke-law smoke-aftermath smoke-session smoke-account smoke-domino smoke-nemesis smoke-turf smoke-leaks smoke-longops smoke-robust smoke-limits smoke-guide smoke-away smoke-heist smoke-rooms smoke-crowd smoke-places smoke-shops smoke-block smoke-travel smoke-travel-art smoke-radio smoke-radio-art smoke-site smoke-site-art smoke-photo smoke-photo-art smoke-bench smoke-bench-art smoke-agency smoke-agency-art smoke-onair smoke-onair-art smoke-calls smoke-calls-art smoke-van smoke-van-art smoke-court smoke-court-art smoke-alias smoke-ledger smoke-alias-art smoke-ledger-art smoke-sky smoke-sky-art smoke-orbit smoke-orbit-art smoke-robot smoke-robot-art smoke-numbers smoke-numbers-art smoke-slow smoke-slow-art smoke-traffic smoke-traffic-art smoke-sala smoke-sala-art smoke-margin smoke-today smoke-faults smoke-art; do
  echo "$t $i"
  i=$((i + 1))
done | xargs -P "$JOBS" -L1 bash -c 'run "$0" "$1"'
finito=1
[ ! -e "$TMP/fallito" ]
