const productService = require('../services/product.service');

function parseNumber(value) {
  if (value === undefined || value === '') {
    return undefined;
  }
  const number = Number(value);
  return Number.isNaN(number) ? undefined : number;
}

async function getAllProducts(req, res, next) {
  try {
    const filters = {
      search: req.query.search,
      category_id: parseNumber(req.query.category_id),
      minPrice: parseNumber(req.query.minPrice),
      maxPrice: parseNumber(req.query.maxPrice),
      inStock: req.query.inStock === 'true',
      sortBy: req.query.sortBy,
      order: req.query.order,
      page: req.query.page,
      per_page: req.query.per_page ?? req.query.limit ?? req.query.size
    };
    const result = await productService.getAllProducts(filters);
    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    await productService.deleteProduct(req.params.id);
    res.status(200).json({ success: true, message: 'Produit supprimé avec succès' });
  } catch (error) {
    next(error);
  }
}

async function createProductWithCategory(req, res, next) {
  try {
    const result = await productService.createProductWithCategory(
      req.body.category,
      req.body.product
    );
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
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
