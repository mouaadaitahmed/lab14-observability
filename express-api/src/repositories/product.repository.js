const { pool } = require('../config/db');

const SORTABLE = ['name', 'price', 'stock', 'created_at'];
const UPDATABLE = ['name', 'description', 'price', 'stock', 'category_id'];

function buildWhere(filters) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }
  if (filters.category_id !== undefined && filters.category_id !== null) {
    conditions.push('p.category_id = ?');
    params.push(filters.category_id);
  }
  if (filters.minPrice !== undefined && filters.minPrice !== null) {
    conditions.push('p.price >= ?');
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
    conditions.push('p.price <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.inStock) {
    conditions.push('p.stock > 0');
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

async function findAll(filters = {}) {
  const { where, params } = buildWhere(filters);
  const sortBy = SORTABLE.includes(filters.sortBy) ? filters.sortBy : 'created_at';
  const order = String(filters.order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const perPage = Math.min(
    100,
    Math.max(1, parseInt(filters.per_page ?? filters.limit ?? filters.size, 10) || 20)
  );
  const offset = (page - 1) * perPage;

  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY p.${sortBy} ${order}
     LIMIT ? OFFSET ?`,
    [...params, perPage, offset]
  );
  return rows;
}

async function count(filters = {}) {
  const { where, params } = buildWhere(filters);
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p ${where}`,
    params
  );
  return rows[0].total;
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function create(data, connection = pool) {
  const [result] = await connection.execute(
    'INSERT INTO products (name, description, price, stock, category_id) VALUES (?, ?, ?, ?, ?)',
    [
      data.name,
      data.description || null,
      data.price,
      data.stock !== undefined ? data.stock : 0,
      data.category_id !== undefined ? data.category_id : null
    ]
  );
  return findById(result.insertId, connection);
}

async function update(id, data) {
  const fields = UPDATABLE.filter((field) => data[field] !== undefined);
  if (fields.length === 0) {
    return findById(id);
  }
  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  const values = fields.map((field) => data[field]);
  await pool.execute(
    `UPDATE products SET ${assignments}, updated_at = NOW() WHERE id = ?`,
    [...values, id]
  );
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, create, update, remove, count };
