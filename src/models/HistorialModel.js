/**
 * Modelo: Historial
 * Responsabilidad: Registros de auditoría y trazabilidad
 * Cubre: historial_estados, historial_prioridad, historial_asignaciones, auditoria
 * Sprint 3: HU11 (Consultar historial con actor codificado)
 */
const db = require('../config/database');

class HistorialModel {
    // ─── HISTORIAL DE ESTADOS (HU07) ──────────────────────────

    /**
     * Registra una transición de estado
     */
    static async registrarCambioEstado(datos) {
        const result = await db.query(
            `INSERT INTO historial_estados (solicitud_id, estado_anterior, estado_nuevo, cambiado_por, motivo)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [datos.solicitud_id, datos.estado_anterior, datos.estado_nuevo, datos.cambiado_por, datos.motivo || null]
        );
        return result.rows[0];
    }

    /**
     * Obtiene el historial de estados de una solicitud
     */
    static async obtenerHistorialEstados(solicitudId) {
        const result = await db.query(
            `SELECT he.*, 
                    u.nombre AS usuario_nombre, 
                    u.apellido AS usuario_apellido,
                    u.username
             FROM historial_estados he
             JOIN usuarios u ON he.cambiado_por = u.id
             WHERE he.solicitud_id = $1
             ORDER BY he.created_at ASC`,
            [solicitudId]
        );
        return result.rows;
    }

    // ─── HISTORIAL DE PRIORIDAD (HU04 trazabilidad) ──────────

    /**
     * Registra un cambio de prioridad
     */
    static async registrarCambioPrioridad(datos) {
        const result = await db.query(
            `INSERT INTO historial_prioridad (solicitud_id, prioridad_anterior, prioridad_nueva, cambiado_por, justificacion, fecha_objetivo)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [datos.solicitud_id, datos.prioridad_anterior, datos.prioridad_nueva, datos.cambiado_por, datos.justificacion || null, datos.fecha_objetivo || null]
        );
        return result.rows[0];
    }

    /**
     * Obtiene historial de cambios de prioridad
     */
    static async obtenerHistorialPrioridad(solicitudId) {
        const result = await db.query(
            `SELECT hp.*, 
                    u.nombre AS usuario_nombre, 
                    u.apellido AS usuario_apellido
             FROM historial_prioridad hp
             JOIN usuarios u ON hp.cambiado_por = u.id
             WHERE hp.solicitud_id = $1
             ORDER BY hp.created_at ASC`,
            [solicitudId]
        );
        return result.rows;
    }

    // ─── HISTORIAL DE ASIGNACIONES (HU05) ────────────────────

    /**
     * Registra una asignación
     */
    static async registrarAsignacion(datos) {
        const result = await db.query(
            `INSERT INTO historial_asignaciones (solicitud_id, agente_id, asignado_por)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [datos.solicitud_id, datos.agente_id, datos.asignado_por]
        );
        return result.rows[0];
    }

    // ─── AUDITORÍA GENERAL ───────────────────────────────────

    /**
     * Registra una entrada de auditoría
     */
    static async registrarAuditoria(datos) {
        const result = await db.query(
            `INSERT INTO auditoria (entidad, entidad_id, accion, campo, valor_anterior, valor_nuevo, usuario_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [datos.entidad, datos.entidad_id, datos.accion, datos.campo || null, datos.valor_anterior || null, datos.valor_nuevo || null, datos.usuario_id]
        );
        return result.rows[0];
    }

    // ═══════════════════════════════════════════════════════════
    // HU11: CONSULTAR HISTORIAL DE AUDITORÍA (Sprint 3)
    // Actor codificado: "Usuario N" en vez del nombre real (privacidad)
    // CC2: Auditor tiene acceso de solo lectura
    // ═══════════════════════════════════════════════════════════

    /**
     * Obtiene el historial de auditoría completo con actor codificado.
     * El actor se muestra como "Usuario N" para proteger la identidad.
     * Soporta filtros por entidad y rango de fechas.
     * @param {Object} filtros - { entidad, fecha_desde, fecha_hasta, solicitud_id }
     * @returns {Array}
     */
    static async obtenerAuditoriaCompleta(filtros = {}) {
        const condiciones = [];
        const valores = [];
        let paramIndex = 1;

        if (filtros.entidad && filtros.entidad.trim().length > 0) {
            condiciones.push(`a.entidad = $${paramIndex}`);
            valores.push(filtros.entidad.trim());
            paramIndex++;
        }

        if (filtros.fecha_desde) {
            condiciones.push(`a.created_at >= $${paramIndex}`);
            valores.push(filtros.fecha_desde);
            paramIndex++;
        }

        if (filtros.fecha_hasta) {
            condiciones.push(`a.created_at <= ($${paramIndex}::date + INTERVAL '1 day')`);
            valores.push(filtros.fecha_hasta);
            paramIndex++;
        }

        if (filtros.solicitud_id && parseInt(filtros.solicitud_id) > 0) {
            condiciones.push(`a.entidad_id = $${paramIndex}`);
            valores.push(parseInt(filtros.solicitud_id));
            paramIndex++;
        }

        const whereClause = condiciones.length > 0
            ? 'WHERE ' + condiciones.join(' AND ')
            : '';

        // HU11: Actor codificado - usando DENSE_RANK para asignar "Usuario N"
        // Así el auditor no ve nombres reales, solo códigos numéricos estables
        const result = await db.query(
            `WITH usuarios_codificados AS (
                SELECT DISTINCT usuario_id,
                       DENSE_RANK() OVER (ORDER BY usuario_id) AS codigo_usuario
                FROM auditoria
             )
             SELECT a.id, a.entidad, a.entidad_id, a.accion, a.campo,
                    a.valor_anterior, a.valor_nuevo, a.created_at,
                    'Usuario ' || uc.codigo_usuario AS actor_codificado
             FROM auditoria a
             JOIN usuarios_codificados uc ON a.usuario_id = uc.usuario_id
             ${whereClause}
             ORDER BY a.created_at DESC
             LIMIT 500`,
            valores
        );
        return result.rows;
    }

    // ═══════════════════════════════════════════════════════════
    // HU12: REGISTRAR EXPORTACIÓN DE REPORTE (Sprint 3)
    // ═══════════════════════════════════════════════════════════

    /**
     * Registra en BD cada vez que se exporta un reporte CSV
     * @param {Object} datos - { usuario_id, filtros_aplicados, total_registros }
     * @returns {Object}
     */
    static async registrarExportacion(datos) {
        const result = await db.query(
            `INSERT INTO registro_exportaciones (usuario_id, filtros_aplicados, total_registros)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [datos.usuario_id, datos.filtros_aplicados, datos.total_registros]
        );
        return result.rows[0];
    }
}

module.exports = HistorialModel;
