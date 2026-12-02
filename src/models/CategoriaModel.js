/**
 * Modelo: Categoría
 * Responsabilidad: Operaciones sobre la tabla 'categorias'
 */
const db = require('../config/database');

class CategoriaModel {
    /**
     * Obtiene todas las categorías activas
     * @returns {Array}
     */
    static async obtenerActivas() {
        const result = await db.query(
            `SELECT * FROM categorias WHERE activa = TRUE ORDER BY nombre ASC`
        );
        return result.rows;
    }

    /**
     * Obtiene una categoría por ID
     * @param {number} id
     * @returns {Object|null}
     */
    static async obtenerPorId(id) {
        const result = await db.query(
            `SELECT * FROM categorias WHERE id = $1`,
            [id]
        );
        return result.rows[0] || null;
    }
}

module.exports = CategoriaModel;
