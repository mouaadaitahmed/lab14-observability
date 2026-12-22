# Express API - Documentation OpenAPI, tests et Docker

API REST Express (produits et catégories) avec authentification JWT et rôles user/admin, documentée avec OpenAPI et conteneurisée. Fait partie du monorepo du Lab 11, voir le README à la racine.

## Contenu

- Node.js 20, Express 4, mysql2, bcrypt, jsonwebtoken
- Spécification `openapi.yaml` (OpenAPI 3.0.3) servie par swagger-ui-express, assemblée par swagger-jsdoc et yamljs
- Recherche, filtres, tri et pagination sur les produits (`page` et `per_page`, alias `limit` et `size`, 20 par défaut, 100 maximum), création produit + catégorie en transaction
- Mode benchmark optionnel pour les tests de performance du Lab 12
- Observabilité : métriques Prometheus (`prom-client`), logs JSON structurés et identifiant de requête
- Tests Jest + Supertest avec couche base de données simulée

## Lancer

Avec Docker, depuis la racine du monorepo : `docker compose up --build express-api mysql`

En local (MySQL requis, base `product_db`, schéma `database/schema.sql` et données `database/seed.sql`) :

```bash
cp .env.example .env
npm install
npm start
```

## Documentation

- Swagger UI : http://localhost:3000/api-docs
- Spécification : http://localhost:3000/api-docs.json
- Santé : http://localhost:3000/health
- Métriques Prometheus : http://localhost:3000/metrics

## Endpoints

| Méthode | Route | Accès |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh` | Public |
| GET, DELETE | `/api/auth/me` | Authentifié |
| GET | `/api/products`, `/api/products/{id}` | Public |
| POST | `/api/products`, `/api/products/with-category` | Authentifié |
| PUT, PATCH, DELETE | `/api/products/{id}` | admin |
| GET | `/api/categories`, `/api/categories/{id}` | Public |
| POST | `/api/categories` | Authentifié |
| PUT, PATCH, DELETE | `/api/categories/{id}` | admin |

Compte de démonstration seedé : `admin@example.com` / `Admin123!`.

La liste des produits se pagine avec `GET /api/products?page=1&per_page=20` (`limit` et `size` sont acceptés comme alias de `per_page`). La réponse contient `pagination.page`, `pagination.per_page`, `pagination.limit` (alias de `per_page`), `pagination.total` et `pagination.totalPages`.

## Mode benchmark

Avec `BENCHMARK_MODE=true`, l'authentification est désactivée uniquement pour le CRUD produit : `POST /api/products` ainsi que `PUT`, `PATCH` et `DELETE /api/products/{id}` fonctionnent sans jeton (les `GET` produits sont déjà publics). Toutes les autres routes gardent leur accès habituel, y compris `POST /api/products/with-category`, les catégories et l'authentification. Sans cette variable, ou avec une autre valeur, les accès du tableau ci-dessus s'appliquent. Ce mode sert aux tests de charge, à ne pas activer en production.

## Observabilité

### Métriques Prometheus

`GET /metrics` expose les métriques au format texte Prometheus (`text/plain`), collectées par `prom-client` avec le label par défaut `service="express-api"` :

| Métrique | Type | Labels |
| --- | --- | --- |
| `http_requests_total` | Counter | `method`, `route`, `status` |
| `http_request_duration_seconds` | Histogram | `method`, `route`, `status` |
| `express_api_process_*`, `express_api_nodejs_*` | métriques par défaut du processus Node.js | `service` |

La route est normalisée (par exemple `/api/products/:id`, jamais `/api/products/42`) pour limiter la cardinalité, et `GET /metrics` ne se compte pas lui-même. Exemple de configuration de scrape Prometheus :

```yaml
scrape_configs:
  - job_name: express-api
    static_configs:
      - targets: ['localhost:3000']
```

### Logs structurés et corrélation

Chaque requête produit une ligne de log JSON sur la sortie standard, avec un identifiant de requête repris de l'en-tête `X-Request-Id` du client ou généré (`crypto.randomUUID()`), renvoyé dans l'en-tête de réponse `X-Request-Id`. Si le client envoie un en-tête `traceparent` (W3C Trace Context), son `trace_id` est ajouté au log :

```json
{"timestamp":"2026-12-22T13:00:00.000Z","level":"info","service":"express-api","request_id":"requete-test-123","method":"GET","route":"/health","status":200,"duration_ms":1.234,"trace_id":"4bf92f3577b34da6a3ce929d0e0e4736"}
```

Le niveau vaut `info` sous 400, `warn` en 4xx et `error` en 5xx. Ces logs JSON sont prêts à être centralisés (Loki, Elasticsearch, collecteur OpenTelemetry).

### Santé

`GET /health` renvoie `success`, `message`, `service` et `uptime` (secondes depuis le démarrage du processus).

### Variables d'environnement

Voir `.env.example` : `OTEL_SERVICE_NAME=express-api`, `OTEL_EXPORTER_OTLP_ENDPOINT` (collecteur OpenTelemetry cible, `http://localhost:4318` par défaut), `OTEL_EXPORTER_OTLP_PROTOCOL`, `OTEL_TRACES_EXPORTER`, `OTEL_LOGS_EXPORTER`, `OTEL_METRICS_EXPORTER=prometheus` et `LOG_LEVEL`. Les métriques sont exposées en pull par Prometheus via `/metrics` ; les variables `OTEL_*` décrivent le collecteur vers lequel traces et logs sont centralisés.

## Tests

```bash
npm run lint
npm test
```
