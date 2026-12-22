const express = require('express');
const productController = require('../controllers/product.controller');
const {
  validateProductCreate,
  validateProductUpdate,
  validateProductWithCategory
} = require('../middlewares/validate');
const {
  authenticateToken,
  benchmarkOrAuthenticate,
  benchmarkOrAdmin
} = require('../middlewares/auth');

const router = express.Router();

router.get('/', productController.getAllProducts);
router.post('/with-category', authenticateToken, validateProductWithCategory, productController.createProductWithCategory);
router.get('/:id', productController.getProductById);
router.post('/', benchmarkOrAuthenticate, validateProductCreate, productController.createProduct);
router.put('/:id', benchmarkOrAdmin, validateProductUpdate, productController.updateProduct);
router.patch('/:id', benchmarkOrAdmin, validateProductUpdate, productController.updateProduct);
router.delete('/:id', benchmarkOrAdmin, productController.deleteProduct);

module.exports = router;
