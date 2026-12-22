process.env.JWT_SECRET = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

jest.mock('../src/config/db', () => ({
  pool: {
    query: jest.fn(async (sql) => {
      if (sql.includes('COUNT(*)')) {
        return [[{ total: 1 }]];
      }
      return [[{
        id: 1,
        name: 'Laptop Dell XPS 15',
        description: 'Ordinateur portable',
        price: '1299.99',
        stock: 10,
        category_id: 1,
        category_name: 'Électronique'
      }]];
    }),
    execute: jest.fn(async () => [[{
      id: 1,
      name: 'Laptop Dell XPS 15',
      description: 'Ordinateur portable',
      price: '1299.99',
      stock: 10,
      category_id: 1,
      category_name: 'Électronique'
    }]]),
    getConnection: jest.fn()
  },
  testConnection: jest.fn(async () => {})
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { pool } = require('../src/config/db');

describe('Documentation et santé', () => {
  test('GET /health répond 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api-docs.json expose la spécification OpenAPI 3.0.3', async () => {
    const res = await request(app).get('/api-docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/api/products']).toBeDefined();
    expect(res.body.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
  });
});

describe('Produits', () => {
  test('GET /api/products renvoie la liste paginée', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination).toEqual({
      page: 1,
      per_page: 20,
      limit: 20,
      total: 1,
      totalPages: 1
    });
  });

  test('GET /api/products transmet page et per_page à la requête', async () => {
    pool.query.mockClear();
    const res = await request(app).get('/api/products?page=2&per_page=5');
    expect(res.status).toBe(200);
    expect(res.body.pagination).toEqual({
      page: 2,
      per_page: 5,
      limit: 5,
      total: 1,
      totalPages: 1
    });
    const listCall = pool.query.mock.calls.find(([sql]) => !sql.includes('COUNT(*)'));
    expect(listCall[1]).toEqual([5, 5]);
  });

  test('GET /api/products accepte les alias limit et size et plafonne per_page à 100', async () => {
    const byLimit = await request(app).get('/api/products?limit=7');
    expect(byLimit.body.pagination.per_page).toBe(7);
    expect(byLimit.body.pagination.limit).toBe(7);

    const bySize = await request(app).get('/api/products?size=8');
    expect(bySize.body.pagination.per_page).toBe(8);
    expect(bySize.body.pagination.limit).toBe(8);

    const clamped = await request(app).get('/api/products?per_page=500');
    expect(clamped.body.pagination.per_page).toBe(100);
    expect(clamped.body.pagination.limit).toBe(100);
  });

  test('POST /api/products sans jeton renvoie 401', async () => {
    delete process.env.BENCHMARK_MODE;
    const res = await request(app)
      .post('/api/products')
      .send({ name: 'Casque Audio', price: 149.99 });
    expect(res.status).toBe(401);
  });

  test('POST /api/products avec données invalides renvoie 400', async () => {
    const token = jwt.sign({ id: 2, username: 'client1', role: 'user' }, 'test-secret');
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'ab', price: -5 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});

describe('Mode benchmark', () => {
  const payload = {
    name: 'Produit Benchmark',
    description: 'Produit créé pendant les tests de performance',
    price: 49.99,
    stock: 25,
    category_id: 1
  };

  beforeEach(() => {
    process.env.BENCHMARK_MODE = 'true';
  });

  afterEach(() => {
    delete process.env.BENCHMARK_MODE;
  });

  test('POST /api/products sans jeton renvoie 201', async () => {
    const res = await request(app).post('/api/products').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  test('PUT /api/products/:id sans jeton renvoie 200', async () => {
    const res = await request(app).put('/api/products/1').send(payload);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('PATCH /api/products/:id sans jeton renvoie 200', async () => {
    const res = await request(app).patch('/api/products/1').send(payload);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('DELETE /api/products/:id sans jeton renvoie 200', async () => {
    const res = await request(app).delete('/api/products/1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/categories sans jeton renvoie toujours 401', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Catégorie Benchmark', description: 'Test' });
    expect(res.status).toBe(401);
  });

  test('POST /api/products/with-category sans jeton renvoie toujours 401', async () => {
    const res = await request(app)
      .post('/api/products/with-category')
      .send({
        category: { name: 'Catégorie Benchmark' },
        product: { name: 'Produit Benchmark', price: 49.99, stock: 25 }
      });
    expect(res.status).toBe(401);
  });
});

describe('Authentification', () => {
  test('POST /api/auth/register invalide renvoie 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'ab', email: 'pas-un-email', password: 'court' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me sans jeton renvoie 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('Route inconnue renvoie 404', async () => {
    const res = await request(app).get('/api/inconnue');
    expect(res.status).toBe(404);
  });
});
