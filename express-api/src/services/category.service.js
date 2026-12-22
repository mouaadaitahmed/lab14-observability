const categoryRepository = require('../repositories/category.repository');

function notFound() {
  const error = new Error('Catégorie non trouvée');
  error.statusCode = 404;
  return error;
}

async function getAllCategories() {
  return categoryRepository.findAll();
}

async function getCategoryById(id) {
  const category = await categoryRepository.findById(id);
  if (!category) {
    throw notFound();
  }
  return category;
}

async function createCategory(data) {
  return categoryRepository.create(data);
}

async function updateCategory(id, data) {
  await getCategoryById(id);
  return categoryRepository.update(id, data);
}

async function deleteCategory(id) {
  await getCategoryById(id);
  await categoryRepository.remove(id);
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
