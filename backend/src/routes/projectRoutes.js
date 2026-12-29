const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { requireProjectPermission } = require('../middleware/projectRole');

router.use(authMiddleware);

router.get('/', projectController.getProjects);
router.get('/:id', requireProjectPermission('view_assigned_projects'), projectController.getProjectById);
router.post('/', requireAdmin, projectController.createProject);
router.put('/:id', requireProjectPermission('change_project_status'), projectController.updateProject);
router.delete('/:id', requireAdmin, projectController.deleteProject);

// Checklist actions
router.put('/:id/checklist/:stepId', requireProjectPermission('complete_checklist_and_notes'), projectController.updateChecklistStep);
router.post('/:id/checklist', requireProjectPermission('add_checklist_steps'), projectController.addChecklistStep);

// Staff Progress (Dual-Progress Tracking)
router.get('/:id/staff-progress', requireProjectPermission('view_assigned_projects'), projectController.getStaffProgress);
router.put('/:id/staff-progress/:staffId/checklist/:stepId', requireProjectPermission('complete_checklist_and_notes'), projectController.updateStaffChecklistStep);

module.exports = router;
