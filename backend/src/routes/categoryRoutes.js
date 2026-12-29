const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { upload } = require('../config/upload');

// Public read endpoints for dynamic UID preview
router.get('/next-uid', categoryController.getNextCategoryUID);

// Service routes (must precede /:id)
router.get('/services', categoryController.getServices);
router.post('/services', authMiddleware, requireAdmin, categoryController.createService);
router.put('/services/:id', authMiddleware, requireAdmin, categoryController.updateService);
router.delete('/services/:id', authMiddleware, requireAdmin, categoryController.deleteService);

// Location CRUD (must precede /:id)
router.get('/locations', categoryController.getLocations);
router.post('/locations', authMiddleware, requireAdmin, categoryController.createLocation);
router.put('/locations/:id', authMiddleware, requireAdmin, categoryController.updateLocation);
router.delete('/locations/:id', authMiddleware, requireAdmin, categoryController.deleteLocation);

// Category CRUD
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);
router.post('/', authMiddleware, requireAdmin, categoryController.createCategory);
router.put('/:id', authMiddleware, requireAdmin, categoryController.updateCategory);
router.delete('/:id', authMiddleware, requireAdmin, categoryController.deleteCategory);

// Category Document CRUD
router.get('/:id/documents', categoryController.getCategoryDocuments);
router.post('/:id/documents', authMiddleware, requireAdmin, upload.single('document'), categoryController.createCategoryDocument);
router.delete('/documents/:id', authMiddleware, requireAdmin, categoryController.deleteCategoryDocument);

module.exports = router;

