const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const validate = require('../middlewares/validate');
const { createOrderSchema } = require('../validators/schemas');
const { authenticate, authorize, scopeToOutlet } = require('../middlewares/auth');

router.post(
  '/',
  authenticate,
  authorize('OUTLET_MANAGER', 'CASHIER'),
  scopeToOutlet,
  validate(createOrderSchema),
  orderController.createOrder
);

router.get('/:id', authenticate, orderController.getOrderById);

router.get('/outlet/:outletId', authenticate, scopeToOutlet, orderController.getOrdersByOutlet);

module.exports = router;
