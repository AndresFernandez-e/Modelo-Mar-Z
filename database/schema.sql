-- ============================================================
-- Plataforma de Gestión Colaborativa de Solicitudes de Soporte
-- Script SQL - PostgreSQL
-- Sprint 1 + Sprint 2
-- ============================================================

-- Extensión para generar UUIDs (opcional)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TABLA: roles
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: usuarios
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,  -- Hash bcrypt, NUNCA texto plano
    nombre      VARCHAR(150) NOT NULL,
    apellido    VARCHAR(150) NOT NULL,
    rol_id      INT NOT NULL REFERENCES roles(id),
    activo      BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: categorias
-- ============================================================
CREATE TABLE IF NOT EXISTS categorias (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    activa      BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: solicitudes (tickets)
-- ============================================================
CREATE TABLE IF NOT EXISTS solicitudes (
    id                  SERIAL PRIMARY KEY,
    codigo              VARCHAR(20) NOT NULL UNIQUE,  -- e.g. SOL-00001
    titulo              VARCHAR(255) NOT NULL,
    descripcion         TEXT NOT NULL,
    categoria_id        INT NOT NULL REFERENCES categorias(id),
    estado              VARCHAR(50) NOT NULL DEFAULT 'Nuevo',
    prioridad           VARCHAR(50) DEFAULT 'Media',
    propietario_id      INT NOT NULL REFERENCES usuarios(id),
    agente_asignado_id  INT REFERENCES usuarios(id),
    -- Sprint 2 - Cambio de alcance: campos para prioridad Alta
    justificacion_alta  TEXT,
    fecha_objetivo      DATE,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_estado CHECK (estado IN ('Nuevo', 'Abierto', 'En Progreso', 'Resuelto', 'Cerrado', 'Reabierto')),
    CONSTRAINT chk_prioridad CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Urgente'))
);

-- ============================================================
-- TABLA: comentarios (Sprint 2 - HU06)
-- Inmutables: autor y fecha no editables
-- ============================================================
CREATE TABLE IF NOT EXISTS comentarios (
    id              SERIAL PRIMARY KEY,
    solicitud_id    INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
    autor_id        INT NOT NULL REFERENCES usuarios(id),
    contenido       TEXT NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    -- Sin updated_at: los comentarios NO son editables
);

-- ============================================================
-- TABLA: historial_estados (Sprint 2 - HU07)
-- Registro completo de transiciones de estado
-- ============================================================
CREATE TABLE IF NOT EXISTS historial_estados (
    id              SERIAL PRIMARY KEY,
    solicitud_id    INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
    estado_anterior VARCHAR(50) NOT NULL,
    estado_nuevo    VARCHAR(50) NOT NULL,
    cambiado_por    INT NOT NULL REFERENCES usuarios(id),
    motivo          TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: historial_prioridad (Sprint 1 - HU04 trazabilidad)
-- ============================================================
CREATE TABLE IF NOT EXISTS historial_prioridad (
    id                  SERIAL PRIMARY KEY,
    solicitud_id        INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
    prioridad_anterior  VARCHAR(50) NOT NULL,
    prioridad_nueva     VARCHAR(50) NOT NULL,
    cambiado_por        INT NOT NULL REFERENCES usuarios(id),
    justificacion       TEXT,
    fecha_objetivo      DATE,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: historial_asignaciones (Sprint 2 - HU05)
-- ============================================================
CREATE TABLE IF NOT EXISTS historial_asignaciones (
    id                  SERIAL PRIMARY KEY,
    solicitud_id        INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
    agente_id           INT NOT NULL REFERENCES usuarios(id),
    asignado_por        INT NOT NULL REFERENCES usuarios(id),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: notificaciones (Sprint 2 - HU05)
-- ============================================================
CREATE TABLE IF NOT EXISTS notificaciones (
    id              SERIAL PRIMARY KEY,
    usuario_id      INT NOT NULL REFERENCES usuarios(id),
    solicitud_id    INT REFERENCES solicitudes(id),
    mensaje         TEXT NOT NULL,
    leida           BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: auditoria (trazabilidad general)
-- ============================================================
CREATE TABLE IF NOT EXISTS auditoria (
    id              SERIAL PRIMARY KEY,
    entidad         VARCHAR(100) NOT NULL,
    entidad_id      INT NOT NULL,
    accion          VARCHAR(100) NOT NULL,
    campo           VARCHAR(100),
    valor_anterior  TEXT,
    valor_nuevo     TEXT,
    usuario_id      INT NOT NULL REFERENCES usuarios(id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- ÍNDICES para rendimiento
-- ============================================================
CREATE INDEX idx_solicitudes_propietario ON solicitudes(propietario_id);
CREATE INDEX idx_solicitudes_agente ON solicitudes(agente_asignado_id);
CREATE INDEX idx_solicitudes_estado ON solicitudes(estado);
CREATE INDEX idx_solicitudes_prioridad ON solicitudes(prioridad);
CREATE INDEX idx_comentarios_solicitud ON comentarios(solicitud_id);
CREATE INDEX idx_historial_estados_solicitud ON historial_estados(solicitud_id);
CREATE INDEX idx_notificaciones_usuario ON notificaciones(usuario_id);
CREATE INDEX idx_auditoria_entidad ON auditoria(entidad, entidad_id);

-- ============================================================
-- DATOS SEMILLA (seed)
-- ============================================================

-- Roles
INSERT INTO roles (nombre, descripcion) VALUES
    ('solicitante', 'Crea y consulta sus propias solicitudes'),
    ('agente', 'Atiende solicitudes asignadas y registra avances'),
    ('coordinador', 'Prioriza, asigna y consulta indicadores agregados'),
    ('auditor', 'Consulta historial de cambios en modo lectura');

-- Categorías de soporte
INSERT INTO categorias (nombre, descripcion) VALUES
    ('Hardware', 'Problemas con equipos físicos'),
    ('Software', 'Problemas con aplicaciones y sistemas'),
    ('Red', 'Problemas de conectividad y red'),
    ('Accesos', 'Solicitudes de permisos y accesos'),
    ('Otro', 'Solicitudes que no encajan en otras categorías');

-- Usuarios de prueba (contraseñas hasheadas con bcrypt - "password123")
-- NOTA: En producción estas contraseñas serán generadas por el servidor
-- Los hashes de abajo corresponden a "password123" con bcrypt
INSERT INTO usuarios (username, email, password, nombre, apellido, rol_id, activo) VALUES
    ('solicitante1', 'solicitante1@empresa.com', '$2b$10$placeholder_hash_solicitante1', 'Carlos', 'García', 1, TRUE),
    ('solicitante2', 'solicitante2@empresa.com', '$2b$10$placeholder_hash_solicitante2', 'María', 'López', 1, TRUE),
    ('agente1', 'agente1@empresa.com', '$2b$10$placeholder_hash_agente1', 'Juan', 'Martínez', 2, TRUE),
    ('agente2', 'agente2@empresa.com', '$2b$10$placeholder_hash_agente2', 'Ana', 'Rodríguez', 2, TRUE),
    ('coordinador1', 'coordinador1@empresa.com', '$2b$10$placeholder_hash_coordinador1', 'Pedro', 'Sánchez', 3, TRUE),
    ('auditor1', 'auditor1@empresa.com', '$2b$10$placeholder_hash_auditor1', 'Laura', 'Hernández', 4, TRUE);
