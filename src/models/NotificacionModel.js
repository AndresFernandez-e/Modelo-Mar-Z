/**
 * Modelo: Notificación
 * Responsabilidad: Notificaciones en la aplicación (HU05)
 */
const db = require('../config/database');

class NotificacionModel {
    /**
     * Crea una notificación
     */
    static async crear(datos) {
        const result = await db.query(
            `INSERT INTO notificaciones (usuario_id, solicitud_id, mensaje)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [datos.usuario_id, datos.solicitud_id || null, datos.mensaje]
        );
        return result.rows[0];
    }

    /**
     * Obtiene notificaciones no leídas de un usuario
     */
    static async obtenerNoLeidas(usuarioId) {
        const result = await db.query(
            `SELECT * FROM notificaciones 
             WHERE usuario_id = $1 AND leida = FALSE
             ORDER BY created_at DESC`,
            [usuarioId]
        );
        return result.rows;
    }

    /**
     * Marca una notificación como leída
     */
    static async marcarLeida(id, usuarioId) {
        await db.query(
            `UPDATE notificaciones SET leida = TRUE WHERE id = $1 AND usuario_id = $2`,
            [id, usuarioId]
        );
    }

    /**
     * Marca todas las notificaciones como leídas
     */
    static async marcarTodasLeidas(usuarioId) {
        await db.query(
            `UPDATE notificaciones SET leida = TRUE WHERE usuario_id = $1`,
            [usuarioId]
        );
    }

    /**
     * Cuenta notificaciones no leídas
     */
    static async contarNoLeidas(usuarioId) {
        const result = await db.query(
            `SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = $1 AND leida = FALSE`,
            [usuarioId]
        );
        return parseInt(result.rows[0].total);
    }
}

module.exports = NotificacionModel;
