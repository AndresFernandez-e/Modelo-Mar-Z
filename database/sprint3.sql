-- ============================================================
-- Sprint 3 - Consultas SQL adicionales
-- HU12: Tabla de registro de exportaciones de reportes
-- ============================================================

-- TABLA: registro_exportaciones (Sprint 3 - HU12)
-- Registra cada vez que se exporta un reporte CSV
CREATE TABLE IF NOT EXISTS registro_exportaciones (
    id                  SERIAL PRIMARY KEY,
    usuario_id          INT NOT NULL REFERENCES usuarios(id),
    filtros_aplicados   TEXT,        -- JSON con los filtros usados en la exportación
    total_registros     INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para rendimiento de Sprint 3
CREATE INDEX IF NOT EXISTS idx_auditoria_created ON auditoria(created_at);
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria(usuario_id);
CREATE INDEX IF NOT EXISTS idx_registro_exportaciones_usuario ON registro_exportaciones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_titulo_desc ON solicitudes USING gin(to_tsvector('spanish', titulo || ' ' || descripcion));
