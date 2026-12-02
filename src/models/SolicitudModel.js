/**
 * Modelo: Solicitud
 * Responsabilidad: Operaciones CRUD sobre la tabla 'solicitudes'
 * Principio SRP: Solo maneja datos de solicitudes/tickets
 * Sprint 3: HU09 (Búsqueda y filtros), HU10 (Indicadores), HU12 (Exportar)
 */
const db = require('../config/database');

class SolicitudModel {
    /**
     * Genera el próximo código de solicitud (SOL-00001, SOL-00002, ...)
     * @returns {string}
     */
    static async generarCodigo() {
        const result = await db.query(
            `SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM solicitudes`
        );
        const nextId = result.rows[0].next_id;
        return `SOL-${String(nextId).padStart(5, '0')}`;
    }

    /**
     * Crea una nueva solicitud (HU02)
     * @param {Object} datos - { titulo, descripcion, categoria_id, propietario_id }
     * @returns {Object} Solicitud creada
     */
    static async crear(datos) {
        const codigo = await this.generarCodigo();
        const result = await db.query(
            `INSERT INTO solicitudes (codigo, titulo, descripcion, categoria_id, propietario_id, estado, prioridad)
             VALUES ($1, $2, $3, $4, $5, 'Nuevo', 'Media')
             RETURNING *`,
            [codigo, datos.titulo, datos.descripcion, datos.categoria_id, datos.propietario_id]
        );
        return result.rows[0];
    }

    /**
     * Obtiene solicitudes de un propietario específico (HU03)
     * @param {number} propietarioId
     * @returns {Array}
     */
    static async obtenerPorPropietario(propietarioId) {
        const result = await db.query(
            `SELECT s.*, c.nombre AS categoria_nombre,
                    u_agente.nombre AS agente_nombre,
                    u_agente.apellido AS agente_apellido
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             LEFT JOIN usuarios u_agente ON s.agente_asignado_id = u_agente.id
             WHERE s.propietario_id = $1
             ORDER BY s.updated_at DESC`,
            [propietarioId]
        );
        return result.rows;
    }

    /**
     * Obtiene una solicitud por ID con datos relacionados
     * @param {number} id
     * @returns {Object|null}
     */
    static async obtenerPorId(id) {
        const result = await db.query(
            `SELECT s.*, c.nombre AS categoria_nombre,
                    u_prop.nombre AS propietario_nombre,
                    u_prop.apellido AS propietario_apellido,
                    u_prop.username AS propietario_username,
                    u_agente.nombre AS agente_nombre,
                    u_agente.apellido AS agente_apellido
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             JOIN usuarios u_prop ON s.propietario_id = u_prop.id
             LEFT JOIN usuarios u_agente ON s.agente_asignado_id = u_agente.id
             WHERE s.id = $1`,
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Obtiene todas las solicitudes (para coordinador - HU04)
     * Ordenables por prioridad, estado, fecha
     * @param {Object} filtros - { ordenarPor, direccion }
     * @returns {Array}
     */
    static async obtenerTodas(filtros = {}) {
        const ordenValido = ['prioridad', 'estado', 'created_at', 'updated_at'];
        const ordenarPor = ordenValido.includes(filtros.ordenarPor)
            ? filtros.ordenarPor
            : 'created_at';
        const direccion = filtros.direccion === 'ASC' ? 'ASC' : 'DESC';

        // Orden personalizado para prioridad
        let orderClause;
        if (ordenarPor === 'prioridad') {
            orderClause = `CASE s.prioridad 
                WHEN 'Urgente' THEN 1 
                WHEN 'Alta' THEN 2 
                WHEN 'Media' THEN 3 
                WHEN 'Baja' THEN 4 
                END ${direccion}`;
        } else {
            orderClause = `s.${ordenarPor} ${direccion}`;
        }

        const result = await db.query(
            `SELECT s.*, c.nombre AS categoria_nombre,
                    u_prop.nombre AS propietario_nombre,
                    u_prop.apellido AS propietario_apellido,
                    u_agente.nombre AS agente_nombre,
                    u_agente.apellido AS agente_apellido
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             JOIN usuarios u_prop ON s.propietario_id = u_prop.id
             LEFT JOIN usuarios u_agente ON s.agente_asignado_id = u_agente.id
             ORDER BY ${orderClause}`
        );
        return result.rows;
    }

    /**
     * Actualiza la prioridad de una solicitud (HU04)
     * Sprint 2: Si prioridad es 'Alta', requiere justificación y fecha objetivo
     * @param {number} id
     * @param {Object} datos - { prioridad, justificacion_alta, fecha_objetivo }
     * @returns {Object}
     */
    static async actualizarPrioridad(id, datos) {
        const result = await db.query(
            `UPDATE solicitudes 
             SET prioridad = $1, 
                 justificacion_alta = $2, 
                 fecha_objetivo = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4
             RETURNING *`,
            [datos.prioridad, datos.justificacion_alta || null, datos.fecha_objetivo || null, id]
        );
        return result.rows[0];
    }

    /**
     * Asigna un agente a una solicitud (HU05)
     * @param {number} solicitudId
     * @param {number} agenteId
     * @returns {Object}
     */
    static async asignarAgente(solicitudId, agenteId) {
        const result = await db.query(
            `UPDATE solicitudes 
             SET agente_asignado_id = $1, 
                 estado = CASE WHEN estado = 'Nuevo' THEN 'Abierto' ELSE estado END,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [agenteId, solicitudId]
        );
        return result.rows[0];
    }

    /**
     * Cambia el estado de una solicitud (HU07)
     * @param {number} id
     * @param {string} nuevoEstado
     * @returns {Object}
     */
    static async cambiarEstado(id, nuevoEstado) {
        const result = await db.query(
            `UPDATE solicitudes 
             SET estado = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [nuevoEstado, id]
        );
        return result.rows[0];
    }

    /**
     * Obtiene solicitudes asignadas a un agente
     * @param {number} agenteId
     * @returns {Array}
     */
    static async obtenerPorAgente(agenteId) {
        const result = await db.query(
            `SELECT s.*, c.nombre AS categoria_nombre,
                    u_prop.nombre AS propietario_nombre,
                    u_prop.apellido AS propietario_apellido
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             JOIN usuarios u_prop ON s.propietario_id = u_prop.id
             WHERE s.agente_asignado_id = $1
             ORDER BY 
                CASE s.prioridad 
                    WHEN 'Urgente' THEN 1 
                    WHEN 'Alta' THEN 2 
                    WHEN 'Media' THEN 3 
                    WHEN 'Baja' THEN 4 
                END ASC,
                s.updated_at DESC`,
            [agenteId]
        );
        return result.rows;
    }

    // ═══════════════════════════════════════════════════════════
    // HU09: BUSCAR Y FILTRAR (Sprint 3)
    // ═══════════════════════════════════════════════════════════

    /**
     * Busca y filtra solicitudes respetando permisos de rol
     * @param {Object} params - { texto, estado, prioridad, categoria_id, usuario }
     * @returns {Array}
     */
    static async buscarYFiltrar({ texto, estado, prioridad, categoria_id, usuario }) {
        const condiciones = [];
        const valores = [];
        let paramIndex = 1;

        // ── Filtro por permisos de rol ──
        if (usuario.rol_nombre === 'solicitante') {
            condiciones.push(`s.propietario_id = $${paramIndex}`);
            valores.push(usuario.id);
            paramIndex++;
        } else if (usuario.rol_nombre === 'agente') {
            condiciones.push(`s.agente_asignado_id = $${paramIndex}`);
            valores.push(usuario.id);
            paramIndex++;
        }
        // coordinador y auditor ven todas

        // ── Búsqueda por texto en título y descripción (HU09) ──
        if (texto && texto.trim().length > 0) {
            condiciones.push(`(LOWER(s.titulo) LIKE $${paramIndex} OR LOWER(s.descripcion) LIKE $${paramIndex})`);
            valores.push(`%${texto.trim().toLowerCase()}%`);
            paramIndex++;
        }

        // ── Filtro por estado ──
        if (estado && estado.trim().length > 0) {
            condiciones.push(`s.estado = $${paramIndex}`);
            valores.push(estado.trim());
            paramIndex++;
        }

        // ── Filtro por prioridad ──
        if (prioridad && prioridad.trim().length > 0) {
            condiciones.push(`s.prioridad = $${paramIndex}`);
            valores.push(prioridad.trim());
            paramIndex++;
        }

        // ── Filtro por categoría ──
        if (categoria_id && parseInt(categoria_id) > 0) {
            condiciones.push(`s.categoria_id = $${paramIndex}`);
            valores.push(parseInt(categoria_id));
            paramIndex++;
        }

        const whereClause = condiciones.length > 0
            ? 'WHERE ' + condiciones.join(' AND ')
            : '';

        const result = await db.query(
            `SELECT s.*, c.nombre AS categoria_nombre,
                    u_prop.nombre AS propietario_nombre,
                    u_prop.apellido AS propietario_apellido,
                    u_agente.nombre AS agente_nombre,
                    u_agente.apellido AS agente_apellido
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             JOIN usuarios u_prop ON s.propietario_id = u_prop.id
             LEFT JOIN usuarios u_agente ON s.agente_asignado_id = u_agente.id
             ${whereClause}
             ORDER BY s.updated_at DESC`,
            valores
        );
        return result.rows;
    }

    // ═══════════════════════════════════════════════════════════
    // HU10: INDICADORES AGREGADOS (Sprint 3)
    // Prohibido: ranking individual de agentes
    // ═══════════════════════════════════════════════════════════

    /**
     * Obtiene volumen de solicitudes por estado (indicador agregado)
     * @returns {Array} [{ estado, cantidad }]
     */
    static async obtenerVolumenPorEstado() {
        const result = await db.query(
            `SELECT estado, COUNT(*) AS cantidad
             FROM solicitudes
             GROUP BY estado
             ORDER BY 
                CASE estado
                    WHEN 'Nuevo' THEN 1
                    WHEN 'Abierto' THEN 2
                    WHEN 'En Progreso' THEN 3
                    WHEN 'Resuelto' THEN 4
                    WHEN 'Reabierto' THEN 5
                    WHEN 'Cerrado' THEN 6
                END`
        );
        return result.rows;
    }

    /**
     * Obtiene el tiempo mediano de ciclo (Nuevo→Cerrado) en días
     * Solo solicitudes cerradas. Indicador agregado, no individual.
     * @returns {Object} { mediana_dias, total_cerradas }
     */
    static async obtenerTiempoMedianoCiclo() {
        const result = await db.query(
            `SELECT 
                PERCENTILE_CONT(0.5) WITHIN GROUP (
                    ORDER BY EXTRACT(EPOCH FROM (s.updated_at - s.created_at)) / 86400.0
                ) AS mediana_dias,
                COUNT(*) AS total_cerradas
             FROM solicitudes s
             WHERE s.estado = 'Cerrado'`
        );
        const row = result.rows[0];
        return {
            mediana_dias: row.mediana_dias ? parseFloat(row.mediana_dias).toFixed(1) : '0.0',
            total_cerradas: parseInt(row.total_cerradas) || 0,
        };
    }

    /**
     * Obtiene volumen de solicitudes por prioridad (indicador agregado)
     * @returns {Array}
     */
    static async obtenerVolumenPorPrioridad() {
        const result = await db.query(
            `SELECT prioridad, COUNT(*) AS cantidad
             FROM solicitudes
             GROUP BY prioridad
             ORDER BY 
                CASE prioridad
                    WHEN 'Urgente' THEN 1
                    WHEN 'Alta' THEN 2
                    WHEN 'Media' THEN 3
                    WHEN 'Baja' THEN 4
                END`
        );
        return result.rows;
    }

    /**
     * Obtiene volumen de solicitudes por categoría (indicador agregado)
     * @returns {Array}
     */
    static async obtenerVolumenPorCategoria() {
        const result = await db.query(
            `SELECT c.nombre AS categoria, COUNT(*) AS cantidad
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             GROUP BY c.nombre
             ORDER BY cantidad DESC`
        );
        return result.rows;
    }

    // ═══════════════════════════════════════════════════════════
    // HU12: EXPORTAR REPORTE CSV (Sprint 3)
    // CC2: Excluir descripción y comentarios por privacidad
    // ═══════════════════════════════════════════════════════════

    /**
     * Obtiene solicitudes para exportar (sin texto libre por privacidad)
     * @param {Object} filtros - { texto, estado, prioridad, categoria_id }
     * @returns {Array}
     */
    static async obtenerParaExportar({ texto, estado, prioridad, categoria_id }) {
        const condiciones = [];
        const valores = [];
        let paramIndex = 1;

        if (texto && texto.trim().length > 0) {
            condiciones.push(`(LOWER(s.titulo) LIKE $${paramIndex} OR LOWER(s.descripcion) LIKE $${paramIndex})`);
            valores.push(`%${texto.trim().toLowerCase()}%`);
            paramIndex++;
        }

        if (estado && estado.trim().length > 0) {
            condiciones.push(`s.estado = $${paramIndex}`);
            valores.push(estado.trim());
            paramIndex++;
        }

        if (prioridad && prioridad.trim().length > 0) {
            condiciones.push(`s.prioridad = $${paramIndex}`);
            valores.push(prioridad.trim());
            paramIndex++;
        }

        if (categoria_id && parseInt(categoria_id) > 0) {
            condiciones.push(`s.categoria_id = $${paramIndex}`);
            valores.push(parseInt(categoria_id));
            paramIndex++;
        }

        const whereClause = condiciones.length > 0
            ? 'WHERE ' + condiciones.join(' AND ')
            : '';

        // CC2: No exportar descripcion ni comentarios (texto libre) por privacidad
        const result = await db.query(
            `SELECT s.codigo, s.titulo, c.nombre AS categoria,
                    s.estado, s.prioridad,
                    u_prop.nombre || ' ' || u_prop.apellido AS solicitante,
                    COALESCE(u_agente.nombre || ' ' || u_agente.apellido, 'Sin asignar') AS agente,
                    s.created_at AS fecha_creacion,
                    s.updated_at AS ultima_actualizacion
             FROM solicitudes s
             JOIN categorias c ON s.categoria_id = c.id
             JOIN usuarios u_prop ON s.propietario_id = u_prop.id
             LEFT JOIN usuarios u_agente ON s.agente_asignado_id = u_agente.id
             ${whereClause}
             ORDER BY s.updated_at DESC`,
            valores
        );
        return result.rows;
    }
}

module.exports = SolicitudModel;
