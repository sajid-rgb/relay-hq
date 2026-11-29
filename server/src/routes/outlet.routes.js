const express = require('express');
const router = express.Router();
const outletController = require('../controllers/outlet.controller');
const validate = require('../middlewares/validate');
const { createOutletSchema, updateOutletSchema } = require('../validators/schemas');
const { authenticate, authorize } = require('../middlewares/auth');

router.post('/', authenticate, authorize('HQ_ADMIN'), validate(createOutletSchema), outletController.createOutlet);
router.get('/', authenticate, outletController.getAllOutlets);
router.get('/:id', authenticate, outletController.getOutletById);
router.put('/:id', authenticate, authorize('HQ_ADMIN'), validate(updateOutletSchema), outletController.updateOutlet);
router.patch('/:id', authenticate, authorize('HQ_ADMIN'), validate(updateOutletSchema), outletController.updateOutlet);

module.exports = router;
