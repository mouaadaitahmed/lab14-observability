const express = require('express');
const categoryController = require('../controllers/category.controller');
const {
  validateCategoryCreate,
  validateCategoryUpdate
} = require('../middlewares/validate');
const { authenticateToken, isAdmin } = require('../middlewares/auth');

const router = express.Router();

router.get('/', categoryController.getAllCategories);
router.get('/:id', categoryController.getCategoryById);
router.post('/', authenticateToken, validateCategoryCreate, categoryController.createCategory);
router.put('/:id', authenticateToken, isAdmin, validateCategoryUpdate, categoryController.updateCategory);
router.patch('/:id', authenticateToken, isAdmin, validateCategoryUpdate, categoryController.updateCategory);
router.delete('/:id', authenticateToken, isAdmin, categoryController.deleteCategory);

module.exports = router;
