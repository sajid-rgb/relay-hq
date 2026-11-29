const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const validate = require('../middlewares/validate');
const { reportQuerySchema } = require('../validators/schemas');
const { authenticate, authorize, scopeToOutlet } = require('../middlewares/auth');

router.get('/summary', authenticate, authorize('HQ_ADMIN'), validate(reportQuerySchema), reportController.getHqSummaryReport);

router.get('/revenue', authenticate, authorize('HQ_ADMIN'), validate(reportQuerySchema), reportController.getRevenueByOutlet);

router.get(
  '/top-items',
  authenticate,
  validate(reportQuerySchema),
  reportController.getTopSellingItems
);

router.get(
  '/top-items/:outletId',
  authenticate,
  scopeToOutlet,
  validate(reportQuerySchema),
  reportController.getTopSellingItemsByOutlet
);

module.exports = router;
