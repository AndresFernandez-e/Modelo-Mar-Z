/**
 * Middleware: Validaciones de entrada
 * Usa express-validator para validar datos de entrada
 * Principio: Validar en la frontera de entrada
 */
const { body, validationResult } = require('express-validator');

/**
 * Procesa los resultados de validación
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const mensajes = errors.array().map(e => e.msg);
        req.flash('error', mensajes.join(' | '));
        return res.redirect('back');
    }
    return next();
};

// ─── Validaciones para Login (HU01) ────────────────────
const validarLogin = [
    body('username')
        .trim()
        .notEmpty().withMessage('El usuario es obligatorio.')
        .isLength({ max: 100 }).withMessage('Usuario demasiado largo.'),
    body('password')
        .notEmpty().withMessage('La contraseña es obligatoria.'),
    handleValidationErrors,
];

// ─── Validaciones para Crear Solicitud (HU02) ──────────
const validarSolicitud = [
    body('titulo')
        .trim()
        .notEmpty().withMessage('El título es obligatorio.')
        .isLength({ min: 5, max: 255 }).withMessage('El título debe tener entre 5 y 255 caracteres.'),
    body('descripcion')
        .trim()
        .notEmpty().withMessage('La descripción es obligatoria.')
        .isLength({ min: 10 }).withMessage('La descripción debe tener al menos 10 caracteres.'),
    body('categoria_id')
        .notEmpty().withMessage('La categoría es obligatoria.')
        .isInt({ min: 1 }).withMessage('Categoría inválida.'),
    handleValidationErrors,
];

// ─── Validaciones para Prioridad (HU04) ────────────────
const validarPrioridad = [
    body('prioridad')
        .trim()
        .notEmpty().withMessage('La prioridad es obligatoria.')
        .isIn(['Baja', 'Media', 'Alta', 'Urgente']).withMessage('Prioridad inválida.'),
    // Validación condicional para prioridad Alta (Sprint 2 - cambio de alcance)
    body('justificacion_alta')
        .if(body('prioridad').equals('Alta'))
        .trim()
        .notEmpty().withMessage('Las solicitudes de prioridad Alta requieren justificación.'),
    body('fecha_objetivo')
        .if(body('prioridad').equals('Alta'))
        .notEmpty().withMessage('Las solicitudes de prioridad Alta requieren fecha objetivo.')
        .isISO8601().withMessage('Fecha objetivo inválida.'),
    handleValidationErrors,
];

// ─── Validaciones para Asignación (HU05) ───────────────
const validarAsignacion = [
    body('agente_id')
        .notEmpty().withMessage('Debe seleccionar un agente.')
        .isInt({ min: 1 }).withMessage('Agente inválido.'),
    handleValidationErrors,
];

// ─── Validaciones para Comentario (HU06) ───────────────
const validarComentario = [
    body('contenido')
        .trim()
        .notEmpty().withMessage('El comentario no puede estar vacío.')
        .isLength({ min: 1, max: 2000 }).withMessage('El comentario debe tener entre 1 y 2000 caracteres.'),
    handleValidationErrors,
];

// ─── Validaciones para Cambio de Estado (HU07) ────────
const validarCambioEstado = [
    body('nuevo_estado')
        .trim()
        .notEmpty().withMessage('El nuevo estado es obligatorio.')
        .isIn(['Nuevo', 'Abierto', 'En Progreso', 'Resuelto', 'Cerrado', 'Reabierto'])
        .withMessage('Estado inválido.'),
    handleValidationErrors,
];

// ─── Validaciones para Reapertura (HU08) ──────────────
const validarReapertura = [
    body('motivo')
        .exists().withMessage('El campo motivo es requerido.')
        .isString().withMessage('El campo motivo debe ser texto.')
        .trim()
        .notEmpty().withMessage('El campo motivo es obligatorio y no puede estar vacío.')
        .isLength({ min: 1 }).withMessage('El campo motivo no puede estar vacío.'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const mensaje = errors.array()[0].msg;
            if (req.xhr || req.headers.accept?.includes('application/json') || !req.session) {
                return res.status(400).json({ error: mensaje, errores: errors.array() });
            }
            req.flash('error', mensaje);
            return res.status(400).redirect(req.get('Referrer') || `/solicitudes/${req.params.id}`);
        }
        return next();
    },
];

module.exports = {
    validarLogin,
    validarSolicitud,
    validarPrioridad,
    validarAsignacion,
    validarComentario,
    validarCambioEstado,
    validarReapertura,
    handleValidationErrors,
};
