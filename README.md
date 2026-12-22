# Lab 14 - Monitoring, observabilité et centralisation des logs avec Prometheus, Grafana et Docker

## Contenu

Instrumentation des trois APIs produits (Spring Boot, Express.js, Laravel) pour les
trois piliers de l'observabilité :

- **Métriques** : Prometheus scrape `/actuator/prometheus` (Spring), `/metrics`
  (Express, Laravel), dashboards Grafana provisionnés, règles d'alerte.
- **Logs** : logs structurés JSON par API, collectés par Promtail depuis Docker,
  centralisés dans Loki, explorables en LogQL dans Grafana.
- **Traces** : Tempo reçoit l'OTLP (4317 gRPC, 4318 HTTP), variables
  `OTEL_EXPORTER_OTLP_ENDPOINT` / `OTEL_SERVICE_NAME` par service, `trace_id`
  propagé dans les logs quand l'en-tête `traceparent` est présent.

Le monorepo reprend les APIs, Docker, OpenAPI, Postman, JMeter et la CI/CD des
labs précédents.

## Architecture

```text
spring-api:8080 ──/actuator/prometheus──┐
express-api:3000 ──/metrics─────────────┼──> Prometheus:9090 ──> Grafana:3001
laravel-nginx:80 ──/metrics─────────────┘        ^ alertes           |
                                                  |        Loki:3100 <── Promtail (logs Docker)
APIs ──OTLP 4317/4318──> Tempo:3200 ─────────────┘        Tempo datasource Grafana
mysql:3306 (spring_db, product_db, ecommerce)
```

## Prérequis

- Docker et Docker Compose
- Pour le développement local sans Docker : Java 21, Node 20, PHP 8.3+, MySQL 8

## Lancement

```bash
cp .env.example .env
docker compose up -d --build
./scripts/validate-monitoring.sh
./scripts/generate-load.sh 50
```

## URLs

| Service | URL locale | Notes |
| --- | --- | --- |
| Spring API | http://localhost:8080 | Swagger `/swagger-ui.html`, métriques `/actuator/prometheus`, santé `/actuator/health` |
| Express API | http://localhost:3000 | Swagger `/api-docs`, métriques `/metrics`, santé `/health` |
| Laravel API | http://localhost:8000 | Swagger `/api/documentation`, métriques `/metrics`, santé `/health` |
| Prometheus | http://localhost:9090 | Cibles dans Status > Targets, alertes dans Alerts |
| Grafana | http://localhost:3001 | `admin` / `admin` par défaut (voir `.env`), dossier « Lab 14 » |
| Loki | http://localhost:3100 | API seulement, exploration via Grafana |
| Tempo | http://localhost:3200 | API seulement, exploration via Grafana |

## Instrumentation par stack

### Spring Boot

Actuator + Micrometer Prometheus, seuls `health`, `prometheus` et `info` sont
exposés. Tag commun `application=spring-api`, histogramme des requêtes HTTP,
compteur `product_operations_total` et timer `product_operation_duration_seconds`
sur les opérations produits. Seuls `/actuator/health`, `/actuator/prometheus`
et `/actuator/info` sont publics.

### Express

`prom-client` : métriques par défaut Node.js (préfixe `express_api_`) plus
`http_requests_total` et `http_request_duration_seconds` avec labels `method`,
`route`, `status`. Logs JSON par requête avec `request_id`, `service`, `level`,
`duration_ms`.

### Laravel

Client Prometheus PHP avec middleware comptant `http_requests_total` et
`http_request_duration_seconds` par `method`, `route`, `status`, route
`/metrics`, canal de log JSON vers stderr. Voir `laravel-api/README.md` pour
le choix d'adaptateur de stockage et sa limite en php-fpm.

## PromQL

```promql
up{job=~"spring-api|express-api|laravel-api"}
sum by (job) (rate(http_requests_total[5m]))
sum by (job) (rate(http_requests_total{status=~"5.."}[5m]))
histogram_quantile(0.95, sum by (job, le) (rate(http_request_duration_seconds_bucket[5m])))
histogram_quantile(0.95, sum by (le) (rate(http_server_requests_seconds_bucket{job="spring-api"}[5m])))
sum(jvm_memory_used_bytes{job="spring-api",area="heap"})
express_api_nodejs_eventloop_lag_seconds{job="express-api"}
```

## LogQL

```logql
{service="express-api"}
{service="laravel-api"} |= "error"
{service=~".*-api"} | json | level="error"
{service="spring-api"} |= "ERROR"
sum by (service) (count_over_time({service=~".*-api"} |= "error" [5m]))
```

## Alertes

Définies dans `monitoring/prometheus/alert.rules.yml` :

- `ApiDown` : `up == 0` pendant 1 minute (critique).
- `HighErrorRate` / `SpringHighErrorRate` : plus de 5 % de 5xx sur 5 minutes.
- `HighLatencyP95` / `SpringHighLatencyP95` : p95 supérieur à 1 seconde sur
  5 minutes.

Chaque alerte porte un résumé et une description avec la première vérification
à faire (runbook). Pour recevoir les notifications, ajouter un Alertmanager ou
un canal Grafana Alerting (email/webhook) : non configuré ici, aucun secret
réel dans le dépôt.

## Validation

```bash
./scripts/validate-monitoring.sh   # santé, métriques, Prometheus, Grafana, Loki, Tempo
./scripts/generate-load.sh 100     # trafic de démonstration sur les trois APIs
docker compose stop express-api    # déclenche ApiDown après environ 1 minute
docker compose start express-api
```

Scénarios complets et captures attendues : voir `RAPPORT.md`.

## Tests

```bash
cd spring-api && mvn -B verify
cd express-api && npm ci && npm run lint && npm test
cd laravel-api && composer install && ./vendor/bin/pint --test && php artisan test
```

La CI GitHub Actions des labs précédents est conservée, plus
`monitoring-ci.yml` qui valide YAML/JSON, la configuration Prometheus avec
`promtool` et `docker compose config`.

## Dépannage

- **Cible DOWN dans Prometheus** : vérifier `docker compose ps`, puis
  `curl http://localhost:3000/metrics` (adapter le port et le chemin par API).
- **Aucun log dans Loki** : Promtail lit le socket Docker ; sur Docker Desktop,
  vérifier que `/var/run/docker.sock` est accessible au conteneur.
- **Grafana vide** : générer du trafic avec `scripts/generate-load.sh`, puis
  élargir la fenêtre de temps du dashboard.
- **Métriques Laravel partielles** : chaque worker php-fpm a son propre
  registre en mémoire, voir `laravel-api/README.md`.

## Structure

```text
spring-api/ express-api/ laravel-api/   APIs instrumentées
monitoring/
  prometheus/   prometheus.yml, alert.rules.yml
  grafana/      provisioning datasources + dashboards JSON
  loki/ promtail/ tempo/
scripts/        validate-monitoring.sh, generate-load.sh, benchmark, rollback
.github/workflows/  CI par stack, Docker/GHCR, CD, sécurité, monitoring
```
