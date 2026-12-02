/**
 * Controlador: Indicadores
 * HU10: Indicadores agregados para coordinador
 * - Volumen por estado
 * - Tiempo mediano de ciclo
 * - Filtros reproducibles
 * PROHIBIDO: Ranking individual de agentes
 */
const SolicitudModel = require('../models/SolicitudModel');
const { ROLES } = require('../config/constants');

class IndicadoresController {
    /**
     * GET /indicadores - Panel de indicadores agregados (HU10)
     * Solo coordinador
     */
    static async mostrar(req, res) {
        try {
            const usuario = req.session.usuario;

            // ── HU10: Indicadores agregados (sin ranking individual) ──
            const volumenPorEstado = await SolicitudModel.obtenerVolumenPorEstado();
            const tiempoMediano = await SolicitudModel.obtenerTiempoMedianoCiclo();
            const volumenPorPrioridad = await SolicitudModel.obtenerVolumenPorPrioridad();
            const volumenPorCategoria = await SolicitudModel.obtenerVolumenPorCategoria();

            // Calcular total general
            const totalSolicitudes = volumenPorEstado.reduce(
                (sum, item) => sum + parseInt(item.cantidad), 0
            );

            res.render('indicadores/index', {
                title: 'Indicadores Agregados',
                volumenPorEstado,
                tiempoMediano,
                volumenPorPrioridad,
                volumenPorCategoria,
                totalSolicitudes,
                usuario,
            });

        } catch (error) {
            console.error('Error en indicadores:', error);
            req.flash('error', 'Error al cargar los indicadores.');
            res.redirect('/dashboard');
        }
    }
}

module.exports = IndicadoresController;
