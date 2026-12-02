/**
 * Controlador: Auditoría
 * HU11: Consultar historial de auditoría
 * CC2: Auditor tiene acceso de solo lectura
 * - Actor codificado: "Usuario N" en vez del nombre real
 * - Fecha, campo modificado, valores anterior/nuevo
 */
const HistorialModel = require('../models/HistorialModel');

class AuditoriaController {
    /**
     * GET /auditoria - Consultar historial de auditoría (HU11)
     * CC2: Solo lectura para el auditor
     */
    static async mostrar(req, res) {
        try {
            const usuario = req.session.usuario;
            const { entidad, fecha_desde, fecha_hasta, solicitud_id } = req.query;

            // Obtener historial con actor codificado (HU11 - privacidad)
            const registros = await HistorialModel.obtenerAuditoriaCompleta({
                entidad: entidad || '',
                fecha_desde: fecha_desde || '',
                fecha_hasta: fecha_hasta || '',
                solicitud_id: solicitud_id || '',
            });

            // Detectar filtros activos
            const filtrosActivos = !!(entidad || fecha_desde || fecha_hasta || solicitud_id);

            res.render('auditoria/index', {
                title: 'Historial de Auditoría',
                registros,
                filtros: {
                    entidad: entidad || '',
                    fecha_desde: fecha_desde || '',
                    fecha_hasta: fecha_hasta || '',
                    solicitud_id: solicitud_id || '',
                },
                filtrosActivos,
                totalRegistros: registros.length,
                usuario,
            });

        } catch (error) {
            console.error('Error en auditoría:', error);
            req.flash('error', 'Error al cargar el historial de auditoría.');
            res.redirect('/dashboard');
        }
    }
}

module.exports = AuditoriaController;
