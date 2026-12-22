const { pool } = require('../config/db');

const UPDATABLE = ['name', 'description'];

async function findAll() {
  const [rows] = await pool.query(
    `SELECT c.*, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.created_at DESC`
  );
  return rows;
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT * FROM categories WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function findByName(name, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT * FROM categories WHERE name = ?',
    [name]
  );
  return rows[0] || null;
}

async function create(data, connection = pool) {
  const [result] = await connection.execute(
    'INSERT INTO categories (name, description) VALUES (?, ?)',
    [data.name, data.description || null]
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
    `UPDATE categories SET ${assignments}, updated_at = NOW() WHERE id = ?`,
    [...values, id]
  );
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, findByName, create, update, remove };
