# Rapport — Monitoring, observabilité et centralisation des logs

## 1. Objectif

Instrumenter les trois APIs produits (Spring Boot, Express.js, Laravel) pour
les trois piliers de l'observabilité, visualiser dans Grafana, centraliser les
logs dans Loki, préparer le traçage distribué avec Tempo et configurer des
alertes Prometheus.

## 2. Architecture

```text
spring-api:8080 ──/actuator/prometheus──┐
express-api:3000 ──/metrics─────────────┼──> Prometheus:9090 ──> Grafana:3001
laravel-nginx:80 ──/metrics─────────────┘        ^ alertes
                                                  |
APIs ──logs JSON stdout/stderr──> Promtail ──> Loki:3100 ──> Grafana (LogQL)
APIs ──OTLP 4317/4318──> Tempo:3200 ─────────────> Grafana (traces)
mysql:3306 (spring_db, product_db, ecommerce)
```

Services Docker Compose : les trois APIs, MySQL 8, Prometheus, Grafana, Loki,
Promtail, Tempo, réseau partagé `backend`, volumes pour Prometheus, Grafana,
Loki et Tempo, healthchecks sur les services de supervision.

## 3. Les trois piliers

| Pilier | Outil | Signal | Question à laquelle il répond |
| --- | --- | --- | --- |
| Métriques | Prometheus + Grafana | Séries temporelles | Le système va-t-il bien, à quelle vitesse, avec combien d'erreurs ? |
| Logs | Promtail + Loki | Événements datés | Que s'est-il passé pour cette requête précise ? |
| Traces | Tempo (OTLP) | Parcours d'une requête | Où le temps est-il perdu entre les services ? |

Corrélation : `request_id` dans chaque log, `trace_id` repris de l'en-tête
`traceparent` quand il est présent, labels `service` communs aux métriques et
aux logs, datasource Tempo reliée à Loki dans Grafana.

## 4. Instrumentation

### Spring Boot

- `spring-boot-starter-actuator` + `micrometer-registry-prometheus`.
- Endpoints exposés : `health`, `prometheus`, `info` uniquement, publics ;
  le reste d'Actuator reste authentifié.
- Tag commun `application=spring-api`, histogramme
  `http_server_requests_seconds`, métriques JVM par défaut.
- Métriques métier : `product_operations_total{operation}` et
  `product_operation_duration_seconds` sur le CRUD produits.
- Logs console structurés avec `requestId` en MDC.

### Express

- `prom-client` : métriques par défaut Node.js préfixées `express_api_`
  (CPU, heap, event loop), label `service="express-api"`.
- `http_requests_total{method,route,status}` et
  `http_request_duration_seconds` avec routes normalisées (`/api/products/:id`).
- Log JSON par requête : `timestamp`, `level`, `service`, `request_id`,
  `method`, `route`, `status`, `duration_ms`, `trace_id` si présent.

### Laravel

- Client Prometheus PHP, middleware sur le groupe API :
  `http_requests_total{method,route,status}` et
  `http_request_duration_seconds`, exposition sur `/metrics`.
- Canal de log JSON vers stderr, `request_id` en en-tête de réponse.
- Limite connue : l'adaptateur de stockage en mémoire est propre à chaque
  worker php-fpm, les compteurs vus par Prometheus dépendent du worker qui
  répond au scrape. En production, utiliser Redis ou APCu partagé.
  Détail dans `laravel-api/README.md`.

### Traces (introduction)

Tempo écoute l'OTLP gRPC 4317 et HTTP 4318, chaque API reçoit
`OTEL_EXPORTER_OTLP_ENDPOINT=http://tempo:4318` et `OTEL_SERVICE_NAME`.
Aucun SDK OpenTelemetry lourd n'est embarqué dans ce lab : la propagation
`traceparent` et le `trace_id` dans les logs préparent l'ajout des SDK
(Java agent, `@opentelemetry/sdk-node`, package PHP) sans casser les APIs.

## 5. Dashboards Grafana

Provisionnés depuis `monitoring/grafana/provisioning/` (datasources
Prometheus, Loki, Tempo ; dossier « Lab 14 ») :

- **Vue d'ensemble** : cibles UP, requêtes/s, erreurs 5xx/s, latence p95.
- **Spring Boot** : requêtes/s par URI, p95, heap JVM, opérations produits.
- **Express** : requêtes/s par route, p95, heap Node, event loop lag.
- **Laravel** : requêtes/s par route, p95, erreurs 5xx, requêtes par statut.

Exemples PromQL et LogQL : voir le README racine.

## 6. Alerting

Règles dans `monitoring/prometheus/alert.rules.yml`, validées par `promtool` :

| Alerte | Condition | Durée | Sévérité |
| --- | --- | --- | --- |
| `ApiDown` | `up == 0` sur une API | 1 min | critique |
| `HighErrorRate` | plus de 5 % de 5xx (Express/Laravel) | 5 min | warning |
| `SpringHighErrorRate` | plus de 5 % de 5xx (Spring) | 5 min | warning |
| `HighLatencyP95` | p95 > 1 s (Express/Laravel) | 5 min | warning |
| `SpringHighLatencyP95` | p95 > 1 s (Spring) | 5 min | warning |

Chaque annotation donne la première vérification (runbook). Les notifications
(Alertmanager, email, webhook Grafana) ne sont pas configurées : aucun secret
réel dans le dépôt, à brancher dans l'environnement cible.

## 7. Protocole de validation

À exécuter sur une machine avec Docker :

```bash
cp .env.example .env
docker compose up -d --build
./scripts/validate-monitoring.sh
./scripts/generate-load.sh 100
```

Puis vérifier, dans l'ordre :

1. Prometheus > Status > Targets : les trois APIs en `UP`.
2. Grafana > dossier « Lab 14 » : les quatre dashboards montrent du trafic.
3. Grafana > Explore > Loki : `{service="express-api"}` retourne les logs
   JSON, filtrer les erreurs avec `| json | level="error"`.
4. Générer des erreurs (requêtes invalides), les retrouver dans Loki et voir
   le taux 5xx monter dans Grafana.
5. `docker compose stop express-api`, attendre environ 1 minute, vérifier
   l'alerte `ApiDown` dans Prometheus > Alerts, puis redémarrer le service.
6. Réutiliser les plans JMeter du Lab 12 pour une charge plus forte et
   observer latence p95, CPU et mémoire pendant le test.

## 8. État d'exécution

La stack de supervision n'a pas été exécutée dans l'environnement de
préparation (Docker absent) : aucune capture d'écran ni mesure n'est
présentée comme réelle. Ont été vérifiés localement : tests unitaires et
d'intégration des trois APIs (dont les endpoints de métriques), syntaxe
YAML/JSON de toutes les configurations, `promtool check config` et
`promtool check rules` (5 règles), scripts shell.

## 9. Captures à produire

À remplir après exécution réelle, sans retouche des chiffres :

- [ ] Prometheus Targets : trois APIs `UP`
- [ ] Dashboard Vue d'ensemble sous charge
- [ ] Dashboard Spring Boot (heap JVM, p95)
- [ ] Dashboard Express (event loop lag, p95)
- [ ] Dashboard Laravel (requêtes par statut)
- [ ] Explore Loki : logs JSON filtrés par service et niveau
- [ ] Alerte `ApiDown` en état firing après arrêt d'une API
- [ ] Tempo : une trace si un SDK OpenTelemetry est ajouté

## 10. Réflexion

- Les métriques disent qu'un problème existe, les logs disent lequel, les
  traces disent où. Sans label `service` commun, la corrélation est manuelle.
- La cardinalité doit rester bornée : routes normalisées, jamais d'identifiant
  produit ou utilisateur en label.
- Un endpoint `/metrics` public convient à un réseau interne de lab ; en
  production, le restreindre au réseau de supervision.
- Les alertes sur symptômes (taux d'erreurs, latence) valent mieux que les
  alertes sur causes supposées (CPU seul).
