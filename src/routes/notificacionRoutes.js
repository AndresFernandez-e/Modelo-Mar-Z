/**
 * Rutas: Notificaciones
 */
const express = require('express');
const router = express.Router();
const NotificacionController = require('../controllers/NotificacionController');
const { isAuthenticated } = require('../middlewares/auth');

router.get('/', isAuthenticated, NotificacionController.listar);
router.post('/:id/leer', isAuthenticated, NotificacionController.marcarLeida);
router.post('/leer-todas', isAuthenticated, NotificacionController.marcarTodasLeidas);

module.exports = router;
