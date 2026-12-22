const { pool } = require('../config/db');
const productRepository = require('../repositories/product.repository');
const categoryRepository = require('../repositories/category.repository');

function notFound(message) {
  const error = new Error(message);
  error.statusCode = 404;
  return error;
}

async function ensureCategoryExists(categoryId) {
  if (categoryId === undefined || categoryId === null) {
    return;
  }
  const category = await categoryRepository.findById(categoryId);
  if (!category) {
    throw notFound('Catégorie non trouvée');
  }
}

async function getAllProducts(filters) {
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const perPage = Math.min(
    100,
    Math.max(1, parseInt(filters.per_page ?? filters.limit ?? filters.size, 10) || 20)
  );
  const normalized = { ...filters, page, per_page: perPage, limit: perPage };
  const [data, total] = await Promise.all([
    productRepository.findAll(normalized),
    productRepository.count(normalized)
  ]);
  return {
    data,
    pagination: {
      page,
      per_page: perPage,
      limit: perPage,
      total,
      totalPages: Math.ceil(total / perPage)
    }
  };
}

async function getProductById(id) {
  const product = await productRepository.findById(id);
  if (!product) {
    throw notFound('Produit non trouvé');
  }
  return product;
}

async function createProduct(data) {
  await ensureCategoryExists(data.category_id);
  return productRepository.create(data);
}

async function updateProduct(id, data) {
  await getProductById(id);
  await ensureCategoryExists(data.category_id);
  return productRepository.update(id, data);
}

async function deleteProduct(id) {
  await getProductById(id);
  await productRepository.remove(id);
}

async function createProductWithCategory(categoryData, productData) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const category = await categoryRepository.create(categoryData, connection);
    const product = await productRepository.create(
      { ...productData, category_id: category.id },
      connection
    );
    await connection.commit();
    return { category, product };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductWithCategory
};
