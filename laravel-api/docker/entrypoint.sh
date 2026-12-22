#!/bin/sh
set -e
if [ -z "$APP_KEY" ]; then
  echo "APP_KEY manquante : définir APP_KEY dans le fichier .env racine"
  exit 1
fi
php artisan config:clear
php artisan migrate --force
if [ "$RUN_SEEDERS" = "true" ]; then
  php artisan db:seed --force
fi
php artisan l5-swagger:generate || true
exec "$@"
