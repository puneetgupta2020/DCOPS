const express = require('express');
const roleController = require('../controllers/roleController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);
router.get('/', roleController.getRoles);
router.post('/', requireAdmin, roleController.createRole);
router.put('/:id', requireAdmin, roleController.updateRole);
router.delete('/:id', requireAdmin, roleController.deactivateRole);

module.exports = router;
