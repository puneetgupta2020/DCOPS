const express = require('express');
const router = express.Router();
const imageController = require('../controllers/imageController');
const { uploadProject } = require('../config/upload');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { requireProjectPermission } = require('../middleware/projectRole');

router.use(authMiddleware);

router.get('/:projectId/images', requireProjectPermission('view_assigned_projects'), imageController.getProjectImages);
router.get('/:projectId/images/:imageId/content', requireProjectPermission('view_assigned_projects'), imageController.getProjectImageContent);
router.post('/:projectId/images', requireProjectPermission('upload_project_documents'), uploadProject.single('image'), imageController.addProjectImage);
router.delete('/:projectId/images/:imageId', requireAdmin, imageController.deleteProjectImage);

module.exports = router;