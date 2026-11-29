const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventory.controller');
const validate = require('../middlewares/validate');
const { updateStockSchema } = require('../validators/schemas');
const { authenticate, authorize, scopeToOutlet } = require('../middlewares/auth');

router.post(
  '/outlets/:outletId',
  authenticate,
  authorize('HQ_ADMIN', 'OUTLET_MANAGER'),
  scopeToOutlet,
  validate(updateStockSchema),
  inventoryController.updateStock
);

router.get('/outlets/:outletId', authenticate, scopeToOutlet, inventoryController.getOutletInventory);

module.exports = router;
