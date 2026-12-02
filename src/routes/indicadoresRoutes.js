/**
 * Rutas: Indicadores (Sprint 3 - HU10)
 * Solo coordinador puede acceder a indicadores agregados
 */
const express = require('express');
const router = express.Router();
const IndicadoresController = require('../controllers/IndicadoresController');
const { isAuthenticated, authorize } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');

// GET /indicadores - Panel de indicadores agregados (solo coordinador)
router.get('/',
    isAuthenticated,
    authorize(ROLES.COORDINADOR),
    IndicadoresController.mostrar
);

module.exports = router;
