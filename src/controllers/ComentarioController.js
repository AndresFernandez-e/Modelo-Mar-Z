/**
 * Controlador: Comentarios
 * HU06: Registrar comentarios de trabajo
 * - Comentario no vacío (validado en backend)
 * - Autor y fecha inmutables
 * - Visible a roles autorizados
 * - Comentario no editable ni eliminable (inmutable)
 * - NO se permiten PUT/PATCH/DELETE (bloqueados en rutas)
 */
const ComentarioModel = require('../models/ComentarioModel');
const SolicitudModel = require('../models/SolicitudModel');
const HistorialModel = require('../models/HistorialModel');
const { ROLES } = require('../config/constants');

class ComentarioController {
    /**
     * POST /solicitudes/:id/comentarios - Crear comentario
     * Inmutable: una vez creado, no se puede editar ni eliminar
     */
    static async crear(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const { contenido } = req.body;
            const usuario = req.session.usuario;

            // ── HU06: Validación estricta de contenido no vacío ──
            if (!contenido || typeof contenido !== 'string' || contenido.trim().length === 0) {
                req.flash('error', 'El comentario no puede estar vacío.');
                return res.redirect(`/solicitudes/${solicitudId}`);
            }

            const textoLimpio = contenido.trim();

            if (textoLimpio.length > 2000) {
                req.flash('error', 'El comentario no puede exceder los 2000 caracteres.');
                return res.redirect(`/solicitudes/${solicitudId}`);
            }

            // Verificar que la solicitud existe
            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            // Verificar permisos: solo el agente asignado, el propietario o el coordinador
            const tienePermiso =
                (usuario.rol_nombre === ROLES.AGENTE && solicitud.agente_asignado_id === usuario.id) ||
                (usuario.rol_nombre === ROLES.SOLICITANTE && solicitud.propietario_id === usuario.id) ||
                (usuario.rol_nombre === ROLES.COORDINADOR);

            if (!tienePermiso) {
                req.flash('error', 'No tiene permiso para comentar en esta solicitud.');
                return res.redirect(`/solicitudes/${solicitudId}`);
            }

            // No se permite comentar en solicitudes cerradas
            if (solicitud.estado === 'Cerrado') {
                req.flash('error', 'No se pueden agregar comentarios a solicitudes cerradas.');
                return res.redirect(`/solicitudes/${solicitudId}`);
            }

            // Crear comentario inmutable (HU06)
            const comentario = await ComentarioModel.crear({
                solicitud_id: solicitudId,
                autor_id: usuario.id,
                contenido: textoLimpio,
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'comentario',
                entidad_id: comentario.id,
                accion: 'crear_comentario',
                campo: null,
                valor_anterior: null,
                valor_nuevo: `Comentario en solicitud ${solicitud.codigo}`,
                usuario_id: usuario.id,
            });

            req.flash('success', 'Comentario registrado exitosamente.');
            res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al crear comentario:', error);
            req.flash('error', 'Error al registrar el comentario.');
            res.redirect('/dashboard');
        }
    }
}

module.exports = ComentarioController;
