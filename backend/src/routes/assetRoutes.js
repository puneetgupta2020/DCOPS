const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', assetController.getAssets);
router.get('/:id', assetController.getAssetById);
router.post('/', requireAdmin, assetController.createAsset);
router.put('/:id', requireAdmin, assetController.updateAsset);
router.delete('/:id', requireAdmin, assetController.deleteAsset);

module.exports = router;
