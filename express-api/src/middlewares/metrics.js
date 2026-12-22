const client = require('prom-client');

const register = new client.Registry();
register.setDefaultLabels({ service: 'express-api' });

client.collectDefaultMetrics({
  register,
  prefix: 'express_api_',
  labels: { service: 'express-api' }
});

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Nombre total de requêtes HTTP',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register]
});

function normalizePath(path) {
  return path
    .split('/')
    .map((segment) => {
      if (/^\d+$/.test(segment)) {
        return ':id';
      }
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) {
        return ':id';
      }
      if (/^[0-9a-f]{24,}$/i.test(segment)) {
        return ':id';
      }
      return segment;
    })
    .join('/');
}

function normalizeRoute(req) {
  const actualPath = (req.originalUrl || req.url || req.path || '/').split('?')[0];

  if (req.route && req.route.path !== undefined) {
    const routePath = Array.isArray(req.route.path)
      ? String(req.route.path[0])
      : String(req.route.path);

    if (req.baseUrl) {
      const joined = `${req.baseUrl}/${routePath}`.replace(/\/{2,}/g, '/');
      if (joined.length > 1 && joined.endsWith('/')) {
        return joined.slice(0, -1);
      }
      return joined;
    }

    const patternSegments = routePath.split('/').filter(Boolean);
    const actualSegments = actualPath.split('/').filter(Boolean);
    if (actualSegments.length > patternSegments.length) {
      const prefix = actualSegments.slice(0, actualSegments.length - patternSegments.length);
      return normalizePath(`/${[...prefix, ...patternSegments].join('/')}`);
    }
    return routePath.startsWith('/') ? routePath : `/${routePath}`;
  }

  return normalizePath(actualPath) || '/';
}

function metricsMiddleware(req, res, next) {
  if (req.path === '/metrics') {
    return next();
  }

  const start = process.hrtime.bigint();
  let recorded = false;

  res.on('finish', () => {
    if (recorded) {
      return;
    }
    recorded = true;
    const labels = {
      method: req.method,
      route: normalizeRoute(req),
      status: String(res.statusCode)
    };
    const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;
    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, durationSeconds);
  });

  return next();
}

module.exports = {
  register,
  metricsMiddleware,
  normalizeRoute,
  httpRequestsTotal,
  httpRequestDurationSeconds
};
