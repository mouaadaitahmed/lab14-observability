#!/usr/bin/env bash
set -u
fail=0
check() {
  name="$1"; url="$2"; expect="${3:-}"
  body="$(curl -fsS --max-time 10 "$url" 2>/dev/null)" || { echo "ECHEC $name $url"; fail=1; return; }
  if [ -n "$expect" ] && ! printf '%s' "$body" | grep -q "$expect"; then
    echo "ECHEC $name : '$expect' absent dans $url"; fail=1; return
  fi
  echo "OK $name"
}
check "Spring health" "http://localhost:${SPRING_PORT:-8080}/actuator/health" "UP"
check "Spring metrics" "http://localhost:${SPRING_PORT:-8080}/actuator/prometheus" "jvm_memory_used_bytes"
check "Express health" "http://localhost:${EXPRESS_PORT:-3000}/health" "success"
check "Express metrics" "http://localhost:${EXPRESS_PORT:-3000}/metrics" "http_requests_total"
check "Laravel health" "http://localhost:${LARAVEL_PORT:-8000}/health" "ok"
check "Laravel metrics" "http://localhost:${LARAVEL_PORT:-8000}/metrics" "http_requests_total"
check "Prometheus" "http://localhost:${PROMETHEUS_PORT:-9090}/-/healthy"
check "Prometheus targets" "http://localhost:${PROMETHEUS_PORT:-9090}/api/v1/targets" "spring-api"
check "Grafana" "http://localhost:${GRAFANA_PORT:-3001}/api/health" "database"
check "Loki" "http://localhost:${LOKI_PORT:-3100}/ready"
check "Tempo" "http://localhost:${TEMPO_PORT:-3200}/ready"
exit "$fail"
