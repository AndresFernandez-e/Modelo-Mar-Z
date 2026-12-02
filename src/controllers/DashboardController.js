/**
 * Controlador: Dashboard
 * Muestra el panel principal según el rol del usuario
 */
const SolicitudModel = require('../models/SolicitudModel');
const NotificacionModel = require('../models/NotificacionModel');

class DashboardController {
    /**
     * GET /dashboard - Panel principal según rol
     */
    static async mostrar(req, res) {
        try {
            const usuario = req.session.usuario;
            const notificaciones = await NotificacionModel.obtenerNoLeidas(usuario.id);
            const totalNotificaciones = await NotificacionModel.contarNoLeidas(usuario.id);

            let solicitudes = [];
            let titulo = 'Panel de Control';

            switch (usuario.rol_nombre) {
                case 'solicitante':
                    solicitudes = await SolicitudModel.obtenerPorPropietario(usuario.id);
                    titulo = 'Mis Solicitudes';
                    break;
                case 'agente':
                    solicitudes = await SolicitudModel.obtenerPorAgente(usuario.id);
                    titulo = 'Solicitudes Asignadas';
                    break;
                case 'coordinador':
                    solicitudes = await SolicitudModel.obtenerTodas({ ordenarPor: 'prioridad', direccion: 'ASC' });
                    titulo = 'Gestión de Solicitudes';
                    break;
                case 'auditor':
                    solicitudes = await SolicitudModel.obtenerTodas({ ordenarPor: 'updated_at', direccion: 'DESC' });
                    titulo = 'Vista de Auditoría';
                    break;
            }

            res.render('dashboard/index', {
                title: titulo,
                solicitudes,
                notificaciones,
                totalNotificaciones,
                usuario,
            });

        } catch (error) {
            console.error('Error en dashboard:', error);
            req.flash('error', 'Error al cargar el panel.');
            res.redirect('/auth/login');
        }
    }
}

module.exports = DashboardController;
