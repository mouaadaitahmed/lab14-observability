#!/usr/bin/env bash
# Campagne complète : 3 stacks x 3 scénarios x 10/50/100/200 utilisateurs, en séquence.
# Variables : DURATION (s, défaut 60), RAMP (s, défaut 10), THINK_MS (défaut 0),
#             USERS_LIST (défaut "10 50 100 200"), SCENARIOS (défaut "read write mixed"),
#             STACKS (défaut "spring express laravel"), SKIP_RESET=1 pour ne pas réinitialiser.
set -euo pipefail
cd "$(dirname "$0")/.."

DURATION="${DURATION:-60}"
RAMP="${RAMP:-10}"
THINK_MS="${THINK_MS:-0}"
USERS_LIST="${USERS_LIST:-10 50 100 200}"
SCENARIOS="${SCENARIOS:-read write mixed}"
STACKS="${STACKS:-spring express laravel}"

port_for() {
  case "$1" in
    spring) echo "${SPRING_PORT:-8080}" ;;
    express) echo "${EXPRESS_PORT:-3000}" ;;
    laravel) echo "${LARAVEL_PORT:-8000}" ;;
  esac
}

command -v jmeter >/dev/null || { echo "Apache JMeter introuvable dans le PATH." >&2; exit 1; }

if [ "${SKIP_RESET:-0}" != "1" ]; then
  ./scripts/reset-benchmark.sh
fi

for stack in $STACKS; do
  port="$(port_for "$stack")"
  echo "=== $stack (port $port) : échauffement 10 s ==="
  jmeter -n -t jmeter/product-read.jmx \
    -Jhost=localhost -Jport="$port" -Jusers=5 -Jramp=5 -Jduration=10 -Jthink_ms="$THINK_MS" \
    -l "results/${stack}-warmup.jtl" >/dev/null
  rm -f "results/${stack}-warmup.jtl"

  for scenario in $SCENARIOS; do
    for users in $USERS_LIST; do
      out="results/${stack}/${scenario}"
      mkdir -p "$out"
      echo "=== $stack / $scenario / $users utilisateurs (${DURATION} s) ==="
      docker stats --no-stream > "${out}/${users}-docker-stats-before.txt" || true
      jmeter -n -t "jmeter/product-${scenario}.jmx" \
        -Jhost=localhost -Jport="$port" -Jusers="$users" -Jramp="$RAMP" \
        -Jduration="$DURATION" -Jthink_ms="$THINK_MS" \
        -l "${out}/${users}.jtl" -e -o "${out}/${users}-dashboard"
      docker stats --no-stream > "${out}/${users}-docker-stats-after.txt" || true
      # Le scénario write modifie les données : on repart du même jeu avant le run suivant.
      if [ "$scenario" != "read" ] && [ "${SKIP_RESET:-0}" != "1" ]; then
        ./scripts/reset-benchmark.sh >/dev/null
      fi
    done
  done
done

python3 scripts/analyze-results.py --results results
echo "Terminé. Résultats bruts dans results/, résumé dans results/summary.md"
