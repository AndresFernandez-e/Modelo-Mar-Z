/**
 * Controlador: Notificaciones
 * Maneja las notificaciones en la aplicación (HU05)
 */
const NotificacionModel = require('../models/NotificacionModel');

class NotificacionController {
    /**
     * GET /notificaciones - Lista de notificaciones
     */
    static async listar(req, res) {
        try {
            const notificaciones = await NotificacionModel.obtenerNoLeidas(req.session.usuario.id);
            res.render('notificaciones/index', {
                title: 'Notificaciones',
                notificaciones,
                usuario: req.session.usuario,
            });
        } catch (error) {
            console.error('Error al cargar notificaciones:', error);
            req.flash('error', 'Error al cargar las notificaciones.');
            res.redirect('/dashboard');
        }
    }

    /**
     * POST /notificaciones/:id/leer - Marcar como leída
     */
    static async marcarLeida(req, res) {
        try {
            await NotificacionModel.marcarLeida(parseInt(req.params.id), req.session.usuario.id);
            res.redirect('/notificaciones');
        } catch (error) {
            console.error('Error al marcar notificación:', error);
            res.redirect('/notificaciones');
        }
    }

    /**
     * POST /notificaciones/leer-todas - Marcar todas como leídas
     */
    static async marcarTodasLeidas(req, res) {
        try {
            await NotificacionModel.marcarTodasLeidas(req.session.usuario.id);
            req.flash('success', 'Todas las notificaciones marcadas como leídas.');
            res.redirect('/notificaciones');
        } catch (error) {
            console.error('Error:', error);
            res.redirect('/notificaciones');
        }
    }
}

module.exports = NotificacionController;
