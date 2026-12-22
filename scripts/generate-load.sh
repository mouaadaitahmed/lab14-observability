#!/usr/bin/env bash
set -u
requests="${1:-50}"
for i in $(seq 1 "$requests"); do
  curl -fsS "http://localhost:${SPRING_PORT:-8080}/api/products?per_page=5" >/dev/null || true
  curl -fsS "http://localhost:${EXPRESS_PORT:-3000}/api/products?per_page=5" >/dev/null || true
  curl -fsS "http://localhost:${LARAVEL_PORT:-8000}/api/products?per_page=5" >/dev/null || true
done
echo "$requests cycles de requêtes envoyés aux trois APIs"
