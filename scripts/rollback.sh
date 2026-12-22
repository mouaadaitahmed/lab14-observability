#!/usr/bin/env bash
set -euo pipefail

IMAGE_TAG="${1:-}"

if [ -z "$IMAGE_TAG" ]; then
  echo "Usage : ./scripts/rollback.sh sha-<commit-precedent>" >&2
  exit 1
fi

export IMAGE_TAG

echo "Retour arrière vers les images GHCR : $IMAGE_TAG"
docker compose pull
docker compose up -d
docker compose ps

curl -fsS http://localhost:3000/health
curl -fsS http://localhost:8000/api/products > /dev/null
curl -fsS http://localhost:8080/api/products > /dev/null

echo "Retour arrière terminé et contrôles de santé réussis."
