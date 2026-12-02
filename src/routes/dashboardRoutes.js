/**
 * Rutas: Dashboard
 */
const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/DashboardController');
const { isAuthenticated } = require('../middlewares/auth');

// GET /dashboard - Panel principal
router.get('/', isAuthenticated, DashboardController.mostrar);

module.exports = router;
