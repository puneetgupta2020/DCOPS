const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

router.get('/users', authMiddleware, authController.getUsers);
router.get('/me', authMiddleware, authController.getCurrentUser);
router.post('/login', authController.login);
router.post('/users', authMiddleware, requireAdmin, authController.createStaff);
router.put('/users/:id', authMiddleware, requireAdmin, authController.updateStaff);
router.delete('/users/:id', authMiddleware, requireAdmin, authController.deleteStaff);

module.exports = router;
