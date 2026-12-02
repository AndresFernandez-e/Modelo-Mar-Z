/**
 * Modelo: Usuario
 * Responsabilidad: Operaciones CRUD sobre la tabla 'usuarios'
 * Principio SRP: Solo maneja datos de usuarios
 */
const db = require('../config/database');
const bcrypt = require('bcrypt');

class UsuarioModel {
    /**
     * Busca un usuario por username
     * @param {string} username
     * @returns {Object|null} Usuario encontrado o null
     */
    static async findByUsername(username) {
        const result = await db.query(
            `SELECT u.*, r.nombre AS rol_nombre
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             WHERE u.username = $1`,
            [username]
        );
        return result.rows[0] || null;
    }

    /**
     * Busca un usuario por ID
     * @param {number} id
     * @returns {Object|null}
     */
    static async findById(id) {
        const result = await db.query(
            `SELECT u.id, u.username, u.email, u.nombre, u.apellido, 
                    u.rol_id, u.activo, u.created_at, r.nombre AS rol_nombre
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             WHERE u.id = $1`,
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Verifica contraseña contra el hash almacenado
     * @param {string} passwordPlano - Contraseña en texto plano ingresada
     * @param {string} hashAlmacenado - Hash bcrypt de la BD
     * @returns {boolean}
     */
    static async verificarPassword(passwordPlano, hashAlmacenado) {
        return bcrypt.compare(passwordPlano, hashAlmacenado);
    }

    /**
     * Obtiene todos los agentes activos (para asignación - HU05)
     * @returns {Array}
     */
    static async obtenerAgentesActivos() {
        const result = await db.query(
            `SELECT u.id, u.username, u.nombre, u.apellido, u.email
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             WHERE r.nombre = 'agente' AND u.activo = TRUE
             ORDER BY u.nombre ASC`
        );
        return result.rows;
    }

    /**
     * Obtiene todos los usuarios (para admin)
     * @returns {Array}
     */
    static async findAll() {
        const result = await db.query(
            `SELECT u.id, u.username, u.email, u.nombre, u.apellido,
                    u.activo, u.created_at, r.nombre AS rol_nombre
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             ORDER BY u.created_at DESC`
        );
        return result.rows;
    }
}

module.exports = UsuarioModel;
