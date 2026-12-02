/**
 * Rutas: Auditoría (Sprint 3 - HU11)
 * CC2: Auditor tiene acceso de solo lectura al historial
 * También accesible por coordinador
 */
const express = require('express');
const router = express.Router();
const AuditoriaController = require('../controllers/AuditoriaController');
const { isAuthenticated, authorize } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');

// GET /auditoria - Consultar historial de auditoría (solo auditor y coordinador)
router.get('/',
    isAuthenticated,
    authorize(ROLES.AUDITOR, ROLES.COORDINADOR),
    AuditoriaController.mostrar
);

module.exports = router;
