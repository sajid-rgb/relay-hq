const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const outletRoutes = require('./outlet.routes');
const menuRoutes = require('./menu.routes');
const inventoryRoutes = require('./inventory.routes');
const orderRoutes = require('./order.routes');
const reportRoutes = require('./report.routes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/outlets', outletRoutes);
router.use('/menu', menuRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/orders', orderRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
