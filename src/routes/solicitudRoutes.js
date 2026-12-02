/**
 * Rutas: Solicitudes
 * Cubre HU02, HU03, HU04, HU05, HU06, HU07, HU08
 * Sprint 3: HU09 (Buscar/Filtrar), HU12 (Exportar CSV)
 * Cada ruta tiene middlewares de autenticación + autorización por rol
 */
const express = require('express');
const router = express.Router();
const SolicitudController = require('../controllers/SolicitudController');
const ComentarioController = require('../controllers/ComentarioController');
const BusquedaController = require('../controllers/BusquedaController');
const ReporteController = require('../controllers/ReporteController');
const { isAuthenticated, authorize } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const {
    validarSolicitud,
    validarPrioridad,
    validarAsignacion,
    validarComentario,
    validarCambioEstado,
    validarReapertura,
} = require('../middlewares/validators');

// ─── HU02: Crear solicitud (solo solicitante) ──────────
router.get('/nueva',
    isAuthenticated,
    authorize(ROLES.SOLICITANTE),
    SolicitudController.mostrarFormularioCrear
);

router.post('/',
    isAuthenticated,
    authorize(ROLES.SOLICITANTE),
    validarSolicitud,
    SolicitudController.crear
);

// ─── HU04: Lista de gestión ordenable (solo coordinador) ─
router.get('/gestionar',
    isAuthenticated,
    authorize(ROLES.COORDINADOR),
    SolicitudController.listaGestion
);

// ─── HU09: Buscar y filtrar solicitudes (Sprint 3) ─────
router.get('/buscar',
    isAuthenticated,
    BusquedaController.buscar
);

// ─── HU12: Exportar CSV (solo coordinador - Sprint 3) ──
router.get('/exportar-csv',
    isAuthenticated,
    authorize(ROLES.COORDINADOR),
    ReporteController.exportarCSV
);

// ─── HU03: Ver detalle (autenticado, control dentro del controlador) ─
router.get('/:id',
    isAuthenticated,
    SolicitudController.verDetalle
);

// ─── HU04: Actualizar prioridad (solo coordinador) ─────
router.post('/:id/prioridad',
    isAuthenticated,
    authorize(ROLES.COORDINADOR),
    validarPrioridad,
    SolicitudController.actualizarPrioridad
);

// ─── HU05: Asignar agente (solo coordinador) ──────────
router.post('/:id/asignar',
    isAuthenticated,
    authorize(ROLES.COORDINADOR),
    validarAsignacion,
    SolicitudController.asignar
);

// ─── HU07: Cambiar estado (agente y coordinador) ──────
router.post('/:id/estado',
    isAuthenticated,
    authorize(ROLES.AGENTE, ROLES.COORDINADOR),
    validarCambioEstado,
    SolicitudController.cambiarEstado
);

// ─── HU08: Confirmar solución (solo solicitante) ──────
router.post('/:id/confirmar',
    isAuthenticated,
    authorize(ROLES.SOLICITANTE),
    SolicitudController.confirmarSolucion
);

// ─── HU08: Reabrir solicitud (solo solicitante) ───────
router.post('/:id/reabrir',
    isAuthenticated,
    authorize(ROLES.SOLICITANTE),
    validarReapertura,
    SolicitudController.reabrirSolicitud
);

// ─── HU06: Registrar comentario (agente, solicitante, coordinador) ─
// Solo POST: los comentarios son inmutables (no se permiten PUT/PATCH/DELETE)
router.post('/:id/comentarios',
    isAuthenticated,
    authorize(ROLES.AGENTE, ROLES.SOLICITANTE, ROLES.COORDINADOR),
    validarComentario,
    ComentarioController.crear
);

// ─── HU06: Bloquear explícitamente PUT/PATCH/DELETE sobre comentarios ─
// Los comentarios son inmutables por diseño
router.put('/:id/comentarios', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser editados.',
    });
});
router.patch('/:id/comentarios', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser editados.',
    });
});
router.delete('/:id/comentarios', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser eliminados.',
    });
});
router.put('/:id/comentarios/:comentarioId', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser editados.',
    });
});
router.patch('/:id/comentarios/:comentarioId', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser editados.',
    });
});
router.delete('/:id/comentarios/:comentarioId', (req, res) => {
    return res.status(405).json({
        error: 'Método no permitido',
        mensaje: 'Los comentarios son inmutables y no pueden ser eliminados.',
    });
});

module.exports = router;
