#!/usr/bin/env bash
# Réinitialise les 3 bases avec le même jeu de données (5 catégories, 1000 produits).
# À lancer après `docker compose up -d --build` et le démarrage complet des API.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Attente de MySQL..."
for i in $(seq 1 30); do
  if docker compose exec -T mysql mysqladmin ping -h localhost -uroot -p"${MYSQL_ROOT_PASSWORD:-root}" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "Attente des API (schémas créés par Hibernate / migrations Laravel)..."
for url in "http://localhost:${SPRING_PORT:-8080}/health" "http://localhost:${EXPRESS_PORT:-3000}/health" "http://localhost:${LARAVEL_PORT:-8000}/health"; do
  for i in $(seq 1 30); do
    if curl -fsS "$url" >/dev/null 2>&1; then
      echo "OK $url"
      break
    fi
    sleep 2
  done
done

for stack in spring express laravel; do
  echo "Chargement du jeu de données : $stack"
  docker compose exec -T mysql mysql -uroot -p"${MYSQL_ROOT_PASSWORD:-root}" < "database/benchmark/${stack}.sql"
done

echo "Vérification des volumes :"
docker compose exec -T mysql mysql -uroot -p"${MYSQL_ROOT_PASSWORD:-root}" -N -e "
SELECT 'spring_db', COUNT(*) FROM spring_db.products
UNION ALL SELECT 'product_db', COUNT(*) FROM product_db.products
UNION ALL SELECT 'ecommerce', COUNT(*) FROM ecommerce.products;"
echo "Jeu de données prêt : 1000 produits attendus par base."
