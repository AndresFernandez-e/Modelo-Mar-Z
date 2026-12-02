/**
 * Modelo: Comentario
 * Responsabilidad: Operaciones sobre la tabla 'comentarios'
 * HU06: Comentarios inmutables (no editables, autor y fecha fijos)
 */
const db = require('../config/database');

class ComentarioModel {
    /**
     * Crea un nuevo comentario (HU06)
     * Una vez creado, NO puede editarse ni eliminarse
     * @param {Object} datos - { solicitud_id, autor_id, contenido }
     * @returns {Object} Comentario creado
     */
    static async crear(datos) {
        const result = await db.query(
            `INSERT INTO comentarios (solicitud_id, autor_id, contenido)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [datos.solicitud_id, datos.autor_id, datos.contenido]
        );
        return result.rows[0];
    }

    /**
     * Obtiene todos los comentarios de una solicitud
     * @param {number} solicitudId
     * @returns {Array}
     */
    static async obtenerPorSolicitud(solicitudId) {
        const result = await db.query(
            `SELECT c.*, 
                    u.nombre AS autor_nombre, 
                    u.apellido AS autor_apellido,
                    u.username AS autor_username,
                    r.nombre AS autor_rol
             FROM comentarios c
             JOIN usuarios u ON c.autor_id = u.id
             JOIN roles r ON u.rol_id = r.id
             WHERE c.solicitud_id = $1
             ORDER BY c.created_at ASC`,
            [solicitudId]
        );
        return result.rows;
    }
}

module.exports = ComentarioModel;
