/**
 * Controlador: Solicitudes
 * HU02: Crear solicitud (título, descripción, categoría obligatorios)
 * HU03: Consultar solicitudes propias
 * HU04: Priorizar solicitudes (solo coordinador)
 * HU05: Asignar solicitud a un agente activo
 * HU07: Cambiar estado del ticket (máquina de estados estricta)
 * HU08: Confirmar o reabrir una solución (exclusivo del solicitante)
 * Sprint 2 Cambio: Prioridad Alta requiere justificación y fecha objetivo
 */
const SolicitudModel = require('../models/SolicitudModel');
const CategoriaModel = require('../models/CategoriaModel');
const ComentarioModel = require('../models/ComentarioModel');
const HistorialModel = require('../models/HistorialModel');
const UsuarioModel = require('../models/UsuarioModel');
const NotificacionModel = require('../models/NotificacionModel');
const { TRANSICIONES_VALIDAS, ROLES, ESTADOS } = require('../config/constants');

class SolicitudController {

    // ═══════════════════════════════════════════════════════════
    // HU02: CREAR SOLICITUD
    // ═══════════════════════════════════════════════════════════

    /**
     * GET /solicitudes/nueva - Formulario de nueva solicitud
     */
    static async mostrarFormularioCrear(req, res) {
        try {
            const categorias = await CategoriaModel.obtenerActivas();
            res.render('solicitudes/crear', {
                title: 'Nueva Solicitud',
                categorias,
                usuario: req.session.usuario,
            });
        } catch (error) {
            console.error('Error al cargar formulario:', error);
            req.flash('error', 'Error al cargar el formulario.');
            res.redirect('/dashboard');
        }
    }

    /**
     * POST /solicitudes - Crea la solicitud
     * Genera ID automático, fecha actual, estado "Nuevo", propietario = usuario actual
     */
    static async crear(req, res) {
        try {
            const { titulo, descripcion, categoria_id } = req.body;

            const solicitud = await SolicitudModel.crear({
                titulo,
                descripcion,
                categoria_id: parseInt(categoria_id),
                propietario_id: req.session.usuario.id,
            });

            // Registrar en auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitud.id,
                accion: 'crear',
                campo: null,
                valor_anterior: null,
                valor_nuevo: `Solicitud ${solicitud.codigo} creada`,
                usuario_id: req.session.usuario.id,
            });

            req.flash('success', `Solicitud ${solicitud.codigo} creada exitosamente.`);
            res.redirect('/dashboard');

        } catch (error) {
            console.error('Error al crear solicitud:', error);
            req.flash('error', 'Error al crear la solicitud.');
            res.redirect('/solicitudes/nueva');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HU03: CONSULTAR SOLICITUDES PROPIAS / DETALLE
    // ═══════════════════════════════════════════════════════════

    /**
     * GET /solicitudes/:id - Detalle de una solicitud
     * Valida que el usuario tenga permiso para verla
     */
    static async verDetalle(req, res) {
        try {
            const solicitud = await SolicitudModel.obtenerPorId(parseInt(req.params.id));

            if (!solicitud) {
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            const usuario = req.session.usuario;

            // Control de acceso: solicitante solo ve las propias
            if (usuario.rol_nombre === ROLES.SOLICITANTE && solicitud.propietario_id !== usuario.id) {
                req.flash('error', 'No tiene permiso para ver esta solicitud.');
                return res.redirect('/dashboard');
            }

            // Agente solo ve las asignadas a él
            if (usuario.rol_nombre === ROLES.AGENTE && solicitud.agente_asignado_id !== usuario.id) {
                req.flash('error', 'No tiene permiso para ver esta solicitud.');
                return res.redirect('/dashboard');
            }

            // Obtener datos relacionados
            const comentarios = await ComentarioModel.obtenerPorSolicitud(solicitud.id);
            const historialEstados = await HistorialModel.obtenerHistorialEstados(solicitud.id);
            const historialPrioridad = await HistorialModel.obtenerHistorialPrioridad(solicitud.id);

            // Obtener transiciones válidas desde el estado actual
            const transicionesPermitidas = TRANSICIONES_VALIDAS[solicitud.estado] || [];

            // Obtener agentes activos (para coordinador)
            let agentesActivos = [];
            if (usuario.rol_nombre === ROLES.COORDINADOR) {
                agentesActivos = await UsuarioModel.obtenerAgentesActivos();
            }

            res.render('solicitudes/detalle', {
                title: `Solicitud ${solicitud.codigo}`,
                solicitud,
                comentarios,
                historialEstados,
                historialPrioridad,
                transicionesPermitidas,
                agentesActivos,
                usuario,
            });

        } catch (error) {
            console.error('Error al ver detalle:', error);
            req.flash('error', 'Error al cargar la solicitud.');
            res.redirect('/dashboard');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HU04: PRIORIZAR SOLICITUDES (Solo Coordinador)
    // ═══════════════════════════════════════════════════════════

    /**
     * PUT /solicitudes/:id/prioridad - Cambiar prioridad
     * Sprint 2: Si prioridad es "Alta", requiere justificación y fecha objetivo
     */
    static async actualizarPrioridad(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const { prioridad, justificacion_alta, fecha_objetivo } = req.body;

            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            const prioridadAnterior = solicitud.prioridad;

            // Sprint 2 - Cambio de alcance: Validar justificación para prioridad Alta
            if (prioridad === 'Alta') {
                if (!justificacion_alta || justificacion_alta.trim() === '') {
                    req.flash('error', 'Las solicitudes de prioridad Alta requieren justificación obligatoria.');
                    return res.redirect(`/solicitudes/${solicitudId}`);
                }
                if (!fecha_objetivo) {
                    req.flash('error', 'Las solicitudes de prioridad Alta requieren fecha objetivo obligatoria.');
                    return res.redirect(`/solicitudes/${solicitudId}`);
                }
            }

            // Actualizar prioridad
            await SolicitudModel.actualizarPrioridad(solicitudId, {
                prioridad,
                justificacion_alta: prioridad === 'Alta' ? justificacion_alta : null,
                fecha_objetivo: prioridad === 'Alta' ? fecha_objetivo : null,
            });

            // Registrar cambio trazable (HU04)
            await HistorialModel.registrarCambioPrioridad({
                solicitud_id: solicitudId,
                prioridad_anterior: prioridadAnterior,
                prioridad_nueva: prioridad,
                cambiado_por: req.session.usuario.id,
                justificacion: justificacion_alta || null,
                fecha_objetivo: prioridad === 'Alta' ? fecha_objetivo : null,
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitudId,
                accion: 'cambio_prioridad',
                campo: 'prioridad',
                valor_anterior: prioridadAnterior,
                valor_nuevo: prioridad,
                usuario_id: req.session.usuario.id,
            });

            req.flash('success', `Prioridad actualizada de "${prioridadAnterior}" a "${prioridad}".`);
            res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al actualizar prioridad:', error);
            req.flash('error', 'Error al actualizar la prioridad.');
            res.redirect('/dashboard');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HU05: ASIGNAR SOLICITUD A UN AGENTE ACTIVO
    // ═══════════════════════════════════════════════════════════

    /**
     * POST /solicitudes/:id/asignar - Asignar agente
     * Solo coordinador. El agente debe estar activo.
     */
    static async asignar(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const agenteId = parseInt(req.body.agente_id);

            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            // Verificar que el agente existe, es agente y está activo
            const agente = await UsuarioModel.findById(agenteId);
            if (!agente || agente.rol_nombre !== ROLES.AGENTE || !agente.activo) {
                req.flash('error', 'El agente seleccionado no es válido o no está activo.');
                return res.redirect(`/solicitudes/${solicitudId}`);
            }

            // Asignar agente
            await SolicitudModel.asignarAgente(solicitudId, agenteId);

            // Registrar asignación en historial
            await HistorialModel.registrarAsignacion({
                solicitud_id: solicitudId,
                agente_id: agenteId,
                asignado_por: req.session.usuario.id,
            });

            // Si el estado era "Nuevo", registrar transición a "Abierto"
            if (solicitud.estado === 'Nuevo') {
                await HistorialModel.registrarCambioEstado({
                    solicitud_id: solicitudId,
                    estado_anterior: 'Nuevo',
                    estado_nuevo: 'Abierto',
                    cambiado_por: req.session.usuario.id,
                    motivo: 'Asignación automática de agente',
                });
            }

            // Notificar al agente (HU05 - notifica en la aplicación)
            await NotificacionModel.crear({
                usuario_id: agenteId,
                solicitud_id: solicitudId,
                mensaje: `Se le ha asignado la solicitud ${solicitud.codigo}: "${solicitud.titulo}"`,
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitudId,
                accion: 'asignacion',
                campo: 'agente_asignado_id',
                valor_anterior: solicitud.agente_asignado_id ? String(solicitud.agente_asignado_id) : 'Sin asignar',
                valor_nuevo: String(agenteId),
                usuario_id: req.session.usuario.id,
            });

            req.flash('success', `Solicitud asignada a ${agente.nombre} ${agente.apellido}.`);
            res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al asignar solicitud:', error);
            req.flash('error', 'Error al asignar la solicitud.');
            res.redirect('/dashboard');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HU07: CAMBIAR ESTADO DEL TICKET (Máquina de estados estricta)
    // Transiciones válidas: Nuevo→Abierto→En Progreso→Resuelto
    // El agente NO puede saltar de "Nuevo" a "Cerrado"
    // Todo cambio se inserta en historial_tickets (historial_estados)
    // ═══════════════════════════════════════════════════════════

    /**
     * POST /solicitudes/:id/estado - Cambiar estado
     * Valida transiciones permitidas; guarda historial completo
     */
    static async cambiarEstado(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const { nuevo_estado, motivo } = req.body;

            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            // ── HU07: Validar que el estado nuevo sea uno de los estados válidos del sistema ──
            const estadosValidos = Object.values(ESTADOS);
            if (!estadosValidos.includes(nuevo_estado)) {
                req.flash('error', `Estado "${nuevo_estado}" no es un estado válido del sistema.`);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            // ── HU07: Validar que la transición sea permitida (máquina de estados estricta) ──
            const transicionesPermitidas = TRANSICIONES_VALIDAS[solicitud.estado] || [];
            if (!transicionesPermitidas.includes(nuevo_estado)) {
                req.flash('error', `Transición no permitida de "${solicitud.estado}" a "${nuevo_estado}".`);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            // ── HU07: Validación de rol por transición ──
            // Cerrado y Reabierto son gestionados por HU08 (confirmar/reabrir), no por cambio de estado directo
            if (nuevo_estado === 'Cerrado' || nuevo_estado === 'Reabierto') {
                req.flash('error', `La transición a "${nuevo_estado}" se gestiona mediante confirmar/reabrir solución.`);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            const estadoAnterior = solicitud.estado;

            // Cambiar estado
            await SolicitudModel.cambiarEstado(solicitudId, nuevo_estado);

            // Registrar en historial de estados (HU07 - historial completo insertado en historial_estados)
            await HistorialModel.registrarCambioEstado({
                solicitud_id: solicitudId,
                estado_anterior: estadoAnterior,
                estado_nuevo: nuevo_estado,
                cambiado_por: req.session.usuario.id,
                motivo: motivo || null,
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitudId,
                accion: 'cambio_estado',
                campo: 'estado',
                valor_anterior: estadoAnterior,
                valor_nuevo: nuevo_estado,
                usuario_id: req.session.usuario.id,
            });

            // Notificar al propietario si se resolvió
            if (nuevo_estado === 'Resuelto') {
                await NotificacionModel.crear({
                    usuario_id: solicitud.propietario_id,
                    solicitud_id: solicitudId,
                    mensaje: `Su solicitud ${solicitud.codigo} ha sido marcada como Resuelta. Por favor confirme o reabra.`,
                });
            }

            req.flash('success', `Estado cambiado de "${estadoAnterior}" a "${nuevo_estado}".`);
            res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al cambiar estado:', error);
            req.flash('error', 'Error al cambiar el estado.');
            res.redirect('/dashboard');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HU08: CONFIRMAR O REABRIR SOLUCIÓN
    // Acción exclusiva del "Solicitante" sobre solicitudes en estado "Resuelto"
    // Confirmar → Cerrado | Reabrir → Reabierto (con motivo obligatorio)
    // ═══════════════════════════════════════════════════════════

    // ═══════════════════════════════════════════════════════════
    // HU08: CONFIRMAR O REABRIR SOLUCIÓN
    // Reglas estrictas:
    // 1. Solo el usuario creador del ticket (Solicitante) puede ejecutar esta acción.
    // 2. El ticket original debe estar obligatoriamente en estado "Resuelta" o "Resuelto".
    // 3. Confirmar: Cambia estado a "Cerrado" e inserta en historial_tickets.
    // 4. Reabrir: Requiere campo motivo (no vacío). Si está vacío retorna error 400.
    //    Si es válido, cambia estado a "Reabierto" e inserta en historial_tickets.
    // ═══════════════════════════════════════════════════════════

    /**
     * POST /solicitudes/:id/confirmar - El solicitante acepta la solución
     */
    static async confirmarSolucion(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const usuarioId = req.session?.usuario?.id || req.user?.id;

            if (!usuarioId) {
                return res.status(401).json({ error: 'No autenticado.' });
            }

            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(404).json({ error: 'Ticket no encontrado.' });
                }
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            // Regla 1: Solo el usuario creador del ticket (Solicitante) puede ejecutar esta acción
            if (solicitud.propietario_id !== usuarioId) {
                const mensaje = 'Solo el usuario creador del ticket (Solicitante) puede ejecutar esta acción.';
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(403).json({ error: mensaje });
                }
                req.flash('error', mensaje);
                return res.status(403).redirect(`/solicitudes/${solicitudId}`);
            }

            // Regla 2: El ticket original debe estar obligatoriamente en estado "Resuelta" / "Resuelto"
            const estadoActual = (solicitud.estado || '').trim().toLowerCase();
            if (estadoActual !== 'resuelta' && estadoActual !== 'resuelto') {
                const mensaje = 'El ticket original debe estar obligatoriamente en estado "Resuelta".';
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(400).json({ error: mensaje });
                }
                req.flash('error', mensaje);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            // Regla 3: Cambia el estado a "Cerrado"
            await SolicitudModel.cambiarEstado(solicitudId, 'Cerrado');

            // Inserta el evento en la tabla historial_tickets
            const db = require('../config/database');
            await db.query(
                `INSERT INTO historial_tickets (solicitud_id, estado_anterior, estado_nuevo, cambiado_por, motivo)
                 VALUES ($1, $2, $3, $4, $5)`,
                [solicitudId, solicitud.estado, 'Cerrado', usuarioId, 'Solución confirmada por el solicitante']
            );

            // También registrar en historial_estados para compatibilidad de vistas
            await HistorialModel.registrarCambioEstado({
                solicitud_id: solicitudId,
                estado_anterior: solicitud.estado,
                estado_nuevo: 'Cerrado',
                cambiado_por: usuarioId,
                motivo: 'Solución confirmada por el solicitante',
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitudId,
                accion: 'confirmacion_solucion',
                campo: 'estado',
                valor_anterior: solicitud.estado,
                valor_nuevo: 'Cerrado',
                usuario_id: usuarioId,
            });

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(200).json({
                    mensaje: 'Solución confirmada. El ticket ha sido cerrado.',
                    solicitud_id: solicitudId,
                    estado: 'Cerrado'
                });
            }

            req.flash('success', 'Solución confirmada. La solicitud ha sido cerrada.');
            return res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al confirmar solución:', error);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ error: 'Error interno del servidor al confirmar solución.' });
            }
            req.flash('error', 'Error al confirmar la solución.');
            return res.redirect('/dashboard');
        }
    }

    /**
     * POST /solicitudes/:id/reabrir - El solicitante reabre con motivo obligatorio
     */
    static async reabrirSolicitud(req, res) {
        try {
            const solicitudId = parseInt(req.params.id);
            const usuarioId = req.session?.usuario?.id || req.user?.id;
            const motivo = req.body ? req.body.motivo : null;

            if (!usuarioId) {
                return res.status(401).json({ error: 'No autenticado.' });
            }

            // Regla 4: El body de la petición DEBE incluir un campo motivo (texto no vacío). Si está vacío, retorna error 400.
            if (!motivo || typeof motivo !== 'string' || motivo.trim().length === 0) {
                const mensaje = 'El campo motivo es obligatorio y no puede estar vacío.';
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(400).json({ error: mensaje });
                }
                req.flash('error', mensaje);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            const solicitud = await SolicitudModel.obtenerPorId(solicitudId);
            if (!solicitud) {
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(404).json({ error: 'Ticket no encontrado.' });
                }
                req.flash('error', 'Solicitud no encontrada.');
                return res.redirect('/dashboard');
            }

            // Regla 1: Solo el usuario creador del ticket (Solicitante) puede ejecutar esta acción
            if (solicitud.propietario_id !== usuarioId) {
                const mensaje = 'Solo el usuario creador del ticket (Solicitante) puede ejecutar esta acción.';
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(403).json({ error: mensaje });
                }
                req.flash('error', mensaje);
                return res.status(403).redirect(`/solicitudes/${solicitudId}`);
            }

            // Regla 2: El ticket original debe estar obligatoriamente en estado "Resuelta" / "Resuelto"
            const estadoActual = (solicitud.estado || '').trim().toLowerCase();
            if (estadoActual !== 'resuelta' && estadoActual !== 'resuelto') {
                const mensaje = 'El ticket original debe estar obligatoriamente en estado "Resuelta".';
                if (req.xhr || req.headers.accept?.includes('application/json')) {
                    return res.status(400).json({ error: mensaje });
                }
                req.flash('error', mensaje);
                return res.status(400).redirect(`/solicitudes/${solicitudId}`);
            }

            const motivoLimpio = motivo.trim();

            // Regla 4: Cambia el estado a "Reabierto"
            await SolicitudModel.cambiarEstado(solicitudId, 'Reabierto');

            // Inserta el evento en historial_tickets incluyendo el texto del motivo
            const db = require('../config/database');
            await db.query(
                `INSERT INTO historial_tickets (solicitud_id, estado_anterior, estado_nuevo, cambiado_por, motivo)
                 VALUES ($1, $2, $3, $4, $5)`,
                [solicitudId, solicitud.estado, 'Reabierto', usuarioId, motivoLimpio]
            );

            // Registrar en historial_estados para compatibilidad de vistas
            await HistorialModel.registrarCambioEstado({
                solicitud_id: solicitudId,
                estado_anterior: solicitud.estado,
                estado_nuevo: 'Reabierto',
                cambiado_por: usuarioId,
                motivo: motivoLimpio,
            });

            // Registrar comentario de reapertura
            await ComentarioModel.crear({
                solicitud_id: solicitudId,
                autor_id: usuarioId,
                contenido: `[REAPERTURA] Motivo: ${motivoLimpio}`,
            });

            // Auditoría
            await HistorialModel.registrarAuditoria({
                entidad: 'solicitud',
                entidad_id: solicitudId,
                accion: 'reapertura',
                campo: 'estado',
                valor_anterior: solicitud.estado,
                valor_nuevo: 'Reabierto',
                usuario_id: usuarioId,
            });

            // Notificar al agente asignado si existe
            if (solicitud.agente_asignado_id) {
                await NotificacionModel.crear({
                    usuario_id: solicitud.agente_asignado_id,
                    solicitud_id: solicitudId,
                    mensaje: `La solicitud ${solicitud.codigo} ha sido reabierta por el solicitante. Motivo: ${motivoLimpio}`,
                });
            }

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(200).json({
                    mensaje: 'Ticket reabierto exitosamente.',
                    solicitud_id: solicitudId,
                    estado: 'Reabierto',
                    motivo: motivoLimpio
                });
            }

            req.flash('success', 'Solicitud reabierta exitosamente.');
            return res.redirect(`/solicitudes/${solicitudId}`);

        } catch (error) {
            console.error('Error al reabrir solicitud:', error);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ error: 'Error interno del servidor al reabrir solicitud.' });
            }
            req.flash('error', 'Error al reabrir la solicitud.');
            return res.redirect('/dashboard');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // LISTA COORDINADOR (HU04 - lista ordenable)
    // ═══════════════════════════════════════════════════════════

    /**
     * GET /solicitudes/gestionar - Lista completa para coordinador
     */
    static async listaGestion(req, res) {
        try {
            const { ordenarPor, direccion } = req.query;
            const solicitudes = await SolicitudModel.obtenerTodas({
                ordenarPor: ordenarPor || 'prioridad',
                direccion: direccion || 'ASC',
            });

            res.render('solicitudes/gestionar', {
                title: 'Gestión de Solicitudes',
                solicitudes,
                ordenActual: ordenarPor || 'prioridad',
                direccionActual: direccion || 'ASC',
                usuario: req.session.usuario,
            });

        } catch (error) {
            console.error('Error al cargar gestión:', error);
            req.flash('error', 'Error al cargar la lista de solicitudes.');
            res.redirect('/dashboard');
        }
    }
}

module.exports = SolicitudController;
