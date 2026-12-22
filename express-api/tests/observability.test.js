jest.mock('../src/config/db', () => ({
  pool: {
    query: jest.fn(async () => [[{ total: 0 }]]),
    execute: jest.fn(async () => [[]]),
    getConnection: jest.fn()
  },
  testConnection: jest.fn(async () => {})
}));

const request = require('supertest');
const app = require('../index');

describe('Observabilité', () => {
  test('GET /health renvoie uptime et un X-Request-Id généré', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.uptime).toBe('number');
    expect(res.body.uptime).toBeGreaterThanOrEqual(0);
    expect(res.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });

  test('X-Request-Id fourni par le client est conservé', async () => {
    const res = await request(app)
      .get('/health')
      .set('X-Request-Id', 'requete-test-123');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('requete-test-123');
  });

  test('GET /metrics expose les métriques HTTP et du processus', async () => {
    await request(app).get('/health');

    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toMatch(
      /http_requests_total\{[^}]*method="GET"[^}]*route="\/health"[^}]*status="200"[^}]*\} [1-9]/
    );
    expect(res.text).toMatch(
      /http_request_duration_seconds_bucket\{[^}]*method="GET"[^}]*route="\/health"[^}]*status="200"[^}]*\}/
    );
    expect(res.text).toContain('express_api_process_cpu_seconds_total');
    expect(res.text).toContain('service="express-api"');
    expect(res.text).not.toContain('route="/metrics"');
  });

  test('les identifiants dans la route sont normalisés en :id', async () => {
    await request(app).get('/api/products/42');

    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(
      /http_requests_total\{[^}]*route="\/api\/products\/:id"[^}]*\} [1-9]/
    );
    expect(res.text).not.toContain('route="/api/products/42"');
  });

  test('chaque requête produit une ligne de log JSON structurée', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const res = await request(app)
        .get('/health')
        .set('X-Request-Id', 'requete-log-456')
        .set('traceparent', '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01');
      expect(res.status).toBe(200);

      const entries = logSpy.mock.calls
        .map(([line]) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
      const entry = entries.find((item) => item.request_id === 'requete-log-456');
      expect(entry).toBeDefined();
      expect(entry.timestamp).toBeDefined();
      expect(entry.level).toBe('info');
      expect(entry.service).toBe('express-api');
      expect(entry.method).toBe('GET');
      expect(entry.route).toBe('/health');
      expect(entry.status).toBe(200);
      expect(typeof entry.duration_ms).toBe('number');
      expect(entry.trace_id).toBe('4bf92f3577b34da6a3ce929d0e0e4736');
    } finally {
      logSpy.mockRestore();
    }
  });
});
