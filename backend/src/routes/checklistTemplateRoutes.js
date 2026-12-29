const express = require('express');
const checklistTemplateController = require('../controllers/checklistTemplateController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware, requireAdmin);
router.get('/', checklistTemplateController.getTemplates);
router.post('/', checklistTemplateController.createTemplate);
router.put('/:id', checklistTemplateController.updateTemplate);
router.delete('/:id', checklistTemplateController.deleteTemplate);

module.exports = router;
