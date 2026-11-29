const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth');

router.get('/', authenticate, authController.getAllUsers);
router.get('/:id', authenticate, authController.getUserDetail);

module.exports = router;
