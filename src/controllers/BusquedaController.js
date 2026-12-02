/**
 * Controlador: Búsqueda y Filtros
 * HU09: Buscar y filtrar solicitudes
 * - Buscar por texto en título y descripción
 * - Filtrar por estado, prioridad y categoría
 * - Respeta permisos del rol del usuario
 */
const SolicitudModel = require('../models/SolicitudModel');
const CategoriaModel = require('../models/CategoriaModel');
const { ROLES } = require('../config/constants');

class BusquedaController {
    /**
     * GET /solicitudes/buscar - Buscar y filtrar solicitudes (HU09)
     * Query params: texto, estado, prioridad, categoria_id
     */
    static async buscar(req, res) {
        try {
            const usuario = req.session.usuario;
            const { texto, estado, prioridad, categoria_id } = req.query;

            // Obtener categorías para los filtros
            const categorias = await CategoriaModel.obtenerActivas();

            // Ejecutar búsqueda con filtros respetando permisos de rol (HU09)
            const solicitudes = await SolicitudModel.buscarYFiltrar({
                texto: texto || '',
                estado: estado || '',
                prioridad: prioridad || '',
                categoria_id: categoria_id || '',
                usuario,
            });

            // Detectar si hay filtros activos (para mostrar el estado de los filtros)
            const filtrosActivos = !!(texto || estado || prioridad || categoria_id);

            res.render('solicitudes/buscar', {
                title: 'Buscar Solicitudes',
                solicitudes,
                categorias,
                filtros: {
                    texto: texto || '',
                    estado: estado || '',
                    prioridad: prioridad || '',
                    categoria_id: categoria_id || '',
                },
                filtrosActivos,
                totalResultados: solicitudes.length,
                usuario,
            });

        } catch (error) {
            console.error('Error en búsqueda:', error);
            req.flash('error', 'Error al realizar la búsqueda.');
            res.redirect('/dashboard');
        }
    }
}

module.exports = BusquedaController;
