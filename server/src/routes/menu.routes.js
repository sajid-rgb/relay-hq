const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menu.controller');
const validate = require('../middlewares/validate');
const { createMasterMenuItemSchema, assignMenuItemSchema } = require('../validators/schemas');
const { authenticate, authorize, scopeToOutlet } = require('../middlewares/auth');

router.post('/master', authenticate, authorize('HQ_ADMIN'), validate(createMasterMenuItemSchema), menuController.createMasterMenuItem);
router.get('/master', authenticate, menuController.getAllMasterMenuItems);
router.get('/master/:id', authenticate, menuController.getMasterMenuItemById);

router.post('/outlets/:outletId/assign', authenticate, authorize('HQ_ADMIN'), validate(assignMenuItemSchema), menuController.assignMenuItemToOutlet);
router.delete('/outlets/:outletId/assign/:menuItemId', authenticate, authorize('HQ_ADMIN'), menuController.removeMenuItemFromOutlet);

router.get('/outlets/:outletId', authenticate, scopeToOutlet, menuController.getOutletMenu);

module.exports = router;
