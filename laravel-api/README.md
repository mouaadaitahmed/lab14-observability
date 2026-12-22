# Laravel API - Documentation OpenAPI, tests et Docker

API REST Laravel e-commerce sécurisée par Sanctum, documentée avec l5-swagger (Swagger UI sur `/api/documentation`, spécification sur `/docs`) et conteneurisée en php-fpm + nginx. Fait partie du monorepo du Lab 11, voir le README à la racine pour le lancement Docker complet.

API REST e-commerce développée avec Laravel, sécurisée avec Laravel Sanctum. Elle reprend les entités du Lab 9 (catégories, produits, clients, commandes) et ajoute l'authentification par token, les rôles `USER` et `ADMIN`, les Gates, les Policies et les abilities des tokens.

## Contenu

- Authentification par token avec Laravel Sanctum : inscription, connexion, profil et déconnexion
- Rôles `USER` et `ADMIN` stockés en base, relation Many-to-Many entre utilisateurs et rôles
- Inscription forcée au rôle `USER`, même si un rôle est envoyé dans la requête
- Gates `manage-products` et `manage-users` réservées aux administrateurs
- Policies `ProductPolicy` et `CategoryPolicy` : lecture publique, création authentifiée, modification et suppression réservées aux administrateurs
- Abilities des tokens Sanctum : `product:create`, `order:create` et `order:view` pour les utilisateurs, `*` pour les administrateurs
- Commandes rattachées à leur propriétaire (`user_id`) : un utilisateur ne voit que ses commandes, un administrateur voit tout
- Clients protégés par authentification, modification et suppression réservées aux administrateurs
- Limitation du nombre de tentatives sur l'inscription et la connexion (10 par minute)
- Expiration des tokens après 24 heures et révocation du token courant à la déconnexion
- CORS restreint aux origines configurées dans `.env`
- Erreurs d'authentification et d'autorisation en JSON français : `401 Non authentifié`, `403 Accès interdit`
- Validation avec les Form Requests et messages en français
- Création de commande transactionnelle avec vérification et diminution du stock
- Migrations, factories et seeders, tests fonctionnels PHPUnit et collection Postman
- Observabilité (Lab 14) : métriques Prometheus sur `/metrics`, logs JSON sur `stderr`, `X-Request-Id` et `trace_id` depuis `traceparent`

## Prérequis

- PHP 8.3 ou supérieur avec les extensions mbstring, xml, curl, zip, mysql, bcmath et intl
- Composer 2
- MySQL 8
- Postman ou cURL pour les tests

## Installation

```bash
composer install
cp .env.example .env
php artisan key:generate
```

## Configuration MySQL

Créer la base de données :

```sql
CREATE DATABASE ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Vérifier ensuite les valeurs dans le fichier `.env` :

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ecommerce
DB_USERNAME=root
DB_PASSWORD=
```

Renseigner `DB_PASSWORD` avec le mot de passe MySQL local si nécessaire. Les origines CORS autorisées se configurent avec `CORS_ALLOWED_ORIGINS` dans `.env`.

## Migrations et seeders

```bash
php artisan migrate --seed
```

Les seeders créent les rôles, les comptes de démonstration, 5 catégories, 20 produits, 10 clients et 5 commandes.

Comptes créés par les seeders, pour le développement local uniquement :

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| ADMIN | admin@example.com | Admin123! |
| USER | user@example.com | User123! |

## Lancer le serveur

```bash
php artisan serve
```

L'API est disponible sur `http://127.0.0.1:8000`.

## Authentification

Les routes protégées attendent le token dans l'en-tête `Authorization: Bearer <token>` avec `Accept: application/json`.

| Méthode | Endpoint | Accès | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Inscription, rôle `USER` forcé, retourne un token (201) |
| POST | `/api/auth/login` | Public | Connexion, retourne un token |
| GET | `/api/auth/me` | Token | Profil de l'utilisateur connecté avec ses rôles |
| POST | `/api/auth/logout` | Token | Révoque le token courant |

Exemple d'inscription :

```bash
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{"name":"Sara","email":"sara@example.com","password":"Secret123!","password_confirmation":"Secret123!"}'
```

Réponse :

```json
{
  "success": true,
  "data": {
    "user": { "id": 3, "name": "Sara", "email": "sara@example.com", "roles": ["USER"] },
    "token": "3|..."
  },
  "message": "Inscription réussie"
}
```

Une connexion avec des identifiants incorrects retourne `401` avec le message générique `Identifiants incorrects`, sans indiquer si l'e-mail ou le mot de passe est faux.

## Rôles, Gates et Policies

| Action | Public | USER | ADMIN |
| --- | --- | --- | --- |
| Lire les produits et catégories | Oui | Oui | Oui |
| Créer un produit ou une catégorie | Non | Oui | Oui |
| Modifier ou supprimer un produit ou une catégorie | Non | Non | Oui |
| Lire et créer des clients | Non | Oui | Oui |
| Modifier ou supprimer un client | Non | Non | Oui |
| Créer et lire ses commandes | Non | Oui | Oui |
| Lire les commandes des autres | Non | Non | Oui |

Les Gates `manage-products` et `manage-users` ainsi que les méthodes `update` et `delete` des Policies vérifient le rôle `ADMIN` via la méthode `isAdmin()` du modèle `User`.

## Abilities des tokens

Chaque token est créé avec des abilities selon le rôle :

- `USER` : `product:create`, `order:create`, `order:view`
- `ADMIN` : `*` (toutes les abilities)

Les routes de création de produit et de commande ainsi que la lecture des commandes sont protégées par le middleware `abilities`. Un token sans l'ability requise reçoit une réponse `403 Accès interdit`, même si l'utilisateur est authentifié.

## Endpoints

### Produits et catégories

| Méthode | Endpoint | Accès |
| --- | --- | --- |
| GET | `/health` et `/api/health` | Public |
| GET | `/metrics` | Public, format texte Prometheus |
| GET | `/api/products` | Public |
| GET | `/api/products/{id}` | Public |
| POST | `/api/products` | Token avec `product:create` |
| PUT/PATCH | `/api/products/{id}` | ADMIN |
| DELETE | `/api/products/{id}` | ADMIN |
| GET | `/api/categories` | Public |
| GET | `/api/categories/{id}` | Public |
| POST | `/api/categories` | Token |
| PUT/PATCH | `/api/categories/{id}` | ADMIN |
| DELETE | `/api/categories/{id}` | ADMIN |

Filtres produits : `search`, `category_id`, `min_price`, `max_price`, `in_stock`, `active`, `sort_by`, `sort_order`, `per_page`. La pagination utilise `page` et `per_page` (20 par défaut, 100 maximum) ; `limit` et `size` sont acceptés comme alias de `per_page`, qui reste prioritaire s'il est présent.

### Clients

| Méthode | Endpoint | Accès |
| --- | --- | --- |
| GET | `/api/customers` | Token |
| POST | `/api/customers` | Token |
| GET | `/api/customers/{id}` | Token |
| PUT/PATCH | `/api/customers/{id}` | ADMIN |
| DELETE | `/api/customers/{id}` | ADMIN |

### Commandes

| Méthode | Endpoint | Accès |
| --- | --- | --- |
| GET | `/api/orders` | Token avec `order:view`, ses commandes uniquement sauf ADMIN |
| POST | `/api/orders` | Token avec `order:create` |
| GET | `/api/orders/{id}` | Token avec `order:view`, propriétaire ou ADMIN |

Exemple de création de commande :

```bash
curl -X POST http://127.0.0.1:8000/api/orders \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"customer_id":1,"items":[{"product_id":1,"quantity":2}]}'
```

La commande est créée dans une transaction : le stock est vérifié et diminué, le total est calculé et `user_id` est renseigné avec l'utilisateur connecté. Un stock insuffisant annule toute la commande avec une erreur `422`.

## Mode benchmark (Lab 12)

Pour les mesures de performance (JMeter), le mode benchmark rend la création, la modification et la suppression de produits accessibles sans authentification, afin de comparer les trois APIs dans les mêmes conditions sans gérer de token. Il est désactivé par défaut et ne concerne que les produits : catégories, clients, commandes et authentification gardent leurs protections habituelles.

Activation dans `.env`, puis redémarrage du serveur (les routes sont enregistrées au démarrage selon la configuration) :

```env
BENCHMARK_MODE=true
```

Avec `BENCHMARK_MODE=false` (valeur par défaut dans `.env.example`), le comportement est inchangé : création avec un token ayant l'ability `product:create`, modification et suppression réservées au rôle `ADMIN`.

Payload de création en mode benchmark (`slug` et `is_active` sont optionnels, le slug est généré automatiquement et reste unique même si le nom est répété) :

```bash
curl -X POST http://127.0.0.1:8000/api/products \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{"name":"Produit benchmark","description":"Test de charge","price":19.99,"stock":10}'
```

À la modification sans `slug` dans le payload, le slug existant est conservé même si le nom change. L'état du service se vérifie sur `GET /health` ou `GET /api/health`, qui répondent `{"success": true, "message": "OK"}`.

## Observabilité (Lab 14)

Métriques Prometheus avec `promphp/prometheus_client_php` (^2.15, PHP ^8.2) : le middleware `MetricsMiddleware`, enregistré sur le groupe `api` dans `bootstrap/app.php`, alimente le compteur `http_requests_total{method,route,status}` et l'histogramme `http_request_duration_seconds{method,route,status}` (buckets de 5 ms à 5 s). Le label `route` utilise le modèle d'URI (`/api/products/{product}`), jamais l'URL brute, pour limiter la cardinalité ; les routes inconnues sont regroupées sous `unmatched`. `GET /metrics` expose le format texte Prometheus (`text/plain; version=0.0.4`), `GET /health` et `GET /api/health` répondent `{"success": true, "message": "OK"}`.

Limite de stockage assumée : l'adaptateur `InMemory` de promphp est utilisé, car APCu n'est pas installé dans l'image php-fpm et Redis n'est pas dans le docker-compose du lab. Chaque worker php-fpm possède donc son propre registre, recréé à chaque requête : un scrape de `/metrics` ne reflète pas l'historique complet du trafic et peut revenir vide. En production, il faudrait un adaptateur partagé entre workers (APCu, Redis ou PDO) pour des compteurs fiables.

Logs structurés : le canal `json` de `config/logging.php` écrit en JSON (Monolog `JsonFormatter`) sur `stderr`, collecté par Docker/Loki ; `.env.example` le met par défaut dans `LOG_STACK`. Chaque requête API produit une ligne `http_request` avec `service=laravel-api`, `request_id`, `trace_id`, `method`, `route`, `status` et `duration_ms`. `RequestIdMiddleware` reprend l'en-tête `X-Request-Id` entrant ou en génère un (UUID), le renvoie dans la réponse, et extrait le `trace_id` de l'en-tête W3C `traceparent` quand il est présent.

Variables OpenTelemetry documentées dans `.env.example` et lues par `config/observability.php` : `OTEL_SERVICE_NAME=laravel-api`, `OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318`, `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, `OTEL_TRACES_EXPORTER=otlp`, `OTEL_METRICS_EXPORTER=prometheus`, `OTEL_LOGS_EXPORTER=otlp` et `OTEL_RESOURCE_ATTRIBUTES`. Aucun SDK OpenTelemetry n'est installé dans l'API : ces variables servent au collecteur OTEL et à l'identification du service, la propagation de trace se fait par `traceparent`.

```bash
curl http://127.0.0.1:8000/api/health
curl http://127.0.0.1:8000/metrics
curl -H "X-Request-Id: lab14-test-123" -H "traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" http://127.0.0.1:8000/api/health
```

## Codes de réponse

| Code | Signification |
| --- | --- |
| 200 | Succès |
| 201 | Ressource créée ou inscription réussie |
| 401 | Non authentifié ou identifiants incorrects |
| 403 | Accès interdit : rôle ou ability insuffisant |
| 404 | Ressource introuvable |
| 422 | Erreurs de validation, messages en français |

## Sécurité

- Mots de passe hachés avec bcrypt, jamais retournés dans les réponses
- Tokens Sanctum stockés hachés en base, expiration après 24 heures (`config/sanctum.php`)
- Déconnexion : seul le token courant est révoqué, les autres sessions restent valides
- Inscription et connexion limitées à 10 requêtes par minute et par adresse IP
- CORS restreint aux origines de `CORS_ALLOWED_ORIGINS`
- En production : servir l'API en HTTPS, utiliser des mots de passe forts, garder les secrets dans `.env` et ne jamais versionner ce fichier

## Tests

```bash
php artisan test
```

Les tests couvrent l'inscription avec rôle forcé, la connexion, le profil, la déconnexion et la réutilisation d'un token révoqué, les accès publics et protégés, les Policies et Gates, l'isolation des commandes par propriétaire et les abilities manquantes.

## Postman

Importer la collection `postman/LAB10 - Laravel Sanctum.postman_collection.json`. La variable `baseUrl` vaut `http://127.0.0.1:8000`. Les requêtes de connexion enregistrent automatiquement les tokens dans les variables `token` (utilisateur) et `adminToken` (administrateur), réutilisées par les requêtes protégées.

## Structure

```text
app/
  Http/Controllers/Api/   AuthController, ProductController, CategoryController, CustomerController, OrderController
  Http/Requests/          RegisterRequest, LoginRequest et les requêtes du Lab 9
  Http/Resources/         UserResource et les ressources du Lab 9
  Models/                 User, Role, Category, Product, Customer, Order, OrderItem
  Policies/               ProductPolicy, CategoryPolicy
  Providers/              Gates manage-products et manage-users
config/
  sanctum.php             Expiration des tokens : 24 heures
  cors.php                Origines autorisées depuis .env
database/
  migrations/             Tables métier, personal_access_tokens, roles, role_user, orders.user_id
  factories/              Factories de toutes les entités
  seeders/                RoleSeeder, UserSeeder, CategorySeeder, ProductSeeder, CustomerSeeder, OrderSeeder
postman/                  Collection Postman
routes/api.php            Routes publiques et protégées par auth:sanctum et abilities
tests/Feature/            AuthTest, ProductAuthorizationTest, OrderAuthorizationTest et les tests du Lab 9
```
