/**
 * Controlador: Reportes
 * HU12: Exportar reporte CSV
 * CC2: El CSV debe excluir texto libre (descripción y comentarios) por privacidad
 * Registra en BD cada exportación realizada
 */
const SolicitudModel = require('../models/SolicitudModel');
const HistorialModel = require('../models/HistorialModel');

class ReporteController {
    /**
     * GET /solicitudes/exportar-csv - Exportar reporte CSV (HU12)
     * Solo coordinador
     * CC2: Excluye descripción y comentarios
     */
    static async exportarCSV(req, res) {
        try {
            const usuario = req.session.usuario;
            const { texto, estado, prioridad, categoria_id } = req.query;

            // Obtener datos filtrados (sin texto libre - CC2)
            const solicitudes = await SolicitudModel.obtenerParaExportar({
                texto: texto || '',
                estado: estado || '',
                prioridad: prioridad || '',
                categoria_id: categoria_id || '',
            });

            // Construir string de filtros aplicados para el registro
            const filtrosAplicados = JSON.stringify({
                texto: texto || '',
                estado: estado || '',
                prioridad: prioridad || '',
                categoria_id: categoria_id || '',
            });

            // ── HU12: Registrar exportación en BD ──
            await HistorialModel.registrarExportacion({
                usuario_id: usuario.id,
                filtros_aplicados: filtrosAplicados,
                total_registros: solicitudes.length,
            });

            // ── Auditoría de la exportación ──
            await HistorialModel.registrarAuditoria({
                entidad: 'reporte',
                entidad_id: 0,
                accion: 'exportar_csv',
                campo: 'filtros',
                valor_anterior: null,
                valor_nuevo: `Exportación CSV: ${solicitudes.length} registros`,
                usuario_id: usuario.id,
            });

            // ── Generar CSV ──
            // CC2: No incluir descripción ni comentarios (texto libre)
            const BOM = '\uFEFF'; // UTF-8 BOM para Excel
            const headers = [
                'Código',
                'Título',
                'Categoría',
                'Estado',
                'Prioridad',
                'Solicitante',
                'Agente Asignado',
                'Fecha Creación',
                'Última Actualización',
            ];

            let csvContent = BOM + headers.join(',') + '\n';

            solicitudes.forEach(sol => {
                const row = [
                    ReporteController.escaparCSV(sol.codigo),
                    ReporteController.escaparCSV(sol.titulo),
                    ReporteController.escaparCSV(sol.categoria),
                    ReporteController.escaparCSV(sol.estado),
                    ReporteController.escaparCSV(sol.prioridad),
                    ReporteController.escaparCSV(sol.solicitante),
                    ReporteController.escaparCSV(sol.agente),
                    ReporteController.escaparCSV(
                        new Date(sol.fecha_creacion).toLocaleDateString('es-CO', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                        })
                    ),
                    ReporteController.escaparCSV(
                        new Date(sol.ultima_actualizacion).toLocaleDateString('es-CO', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                        })
                    ),
                ];
                csvContent += row.join(',') + '\n';
            });

            // Enviar como archivo descargable
            const fecha = new Date().toISOString().slice(0, 10);
            const filename = `reporte_solicitudes_${fecha}.csv`;

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(csvContent);

        } catch (error) {
            console.error('Error al exportar CSV:', error);
            req.flash('error', 'Error al exportar el reporte.');
            res.redirect('/dashboard');
        }
    }

    /**
     * Escapa un valor para CSV (comillas dobles si contiene comas o comillas)
     * @param {string} valor
     * @returns {string}
     */
    static escaparCSV(valor) {
        if (!valor) return '""';
        const str = String(valor);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return `"${str}"`;
    }
}

module.exports = ReporteController;
