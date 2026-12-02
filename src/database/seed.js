/**
 * Script de inicialización de la base de datos
 * Crea tablas y datos semilla con contraseñas hasheadas con bcrypt
 * Ejecutar con: npm run seed
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../config/database');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 10;

async function seed() {
    console.log('🚀 Iniciando seed de la base de datos...\n');

    try {
        // ─── Crear tablas ──────────────────────────────────
        console.log('📋 Creando tablas...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS roles (
                id          SERIAL PRIMARY KEY,
                nombre      VARCHAR(50) NOT NULL UNIQUE,
                descripcion VARCHAR(255),
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id          SERIAL PRIMARY KEY,
                username    VARCHAR(100) NOT NULL UNIQUE,
                email       VARCHAR(255) NOT NULL UNIQUE,
                password    VARCHAR(255) NOT NULL,
                nombre      VARCHAR(150) NOT NULL,
                apellido    VARCHAR(150) NOT NULL,
                rol_id      INT NOT NULL REFERENCES roles(id),
                activo      BOOLEAN DEFAULT TRUE,
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS categorias (
                id          SERIAL PRIMARY KEY,
                nombre      VARCHAR(100) NOT NULL UNIQUE,
                descripcion VARCHAR(255),
                activa      BOOLEAN DEFAULT TRUE,
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS solicitudes (
                id                  SERIAL PRIMARY KEY,
                codigo              VARCHAR(20) NOT NULL UNIQUE,
                titulo              VARCHAR(255) NOT NULL,
                descripcion         TEXT NOT NULL,
                categoria_id        INT NOT NULL REFERENCES categorias(id),
                estado              VARCHAR(50) NOT NULL DEFAULT 'Nuevo',
                prioridad           VARCHAR(50) DEFAULT 'Media',
                propietario_id      INT NOT NULL REFERENCES usuarios(id),
                agente_asignado_id  INT REFERENCES usuarios(id),
                justificacion_alta  TEXT,
                fecha_objetivo      DATE,
                created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT chk_estado CHECK (estado IN ('Nuevo', 'Abierto', 'En Progreso', 'Resuelto', 'Cerrado', 'Reabierto')),
                CONSTRAINT chk_prioridad CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Urgente'))
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS comentarios (
                id              SERIAL PRIMARY KEY,
                solicitud_id    INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
                autor_id        INT NOT NULL REFERENCES usuarios(id),
                contenido       TEXT NOT NULL,
                created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS historial_estados (
                id              SERIAL PRIMARY KEY,
                solicitud_id    INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
                estado_anterior VARCHAR(50) NOT NULL,
                estado_nuevo    VARCHAR(50) NOT NULL,
                cambiado_por    INT NOT NULL REFERENCES usuarios(id),
                motivo          TEXT,
                created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS historial_prioridad (
                id                  SERIAL PRIMARY KEY,
                solicitud_id        INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
                prioridad_anterior  VARCHAR(50) NOT NULL,
                prioridad_nueva     VARCHAR(50) NOT NULL,
                cambiado_por        INT NOT NULL REFERENCES usuarios(id),
                justificacion       TEXT,
                fecha_objetivo      DATE,
                created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS historial_asignaciones (
                id                  SERIAL PRIMARY KEY,
                solicitud_id        INT NOT NULL REFERENCES solicitudes(id) ON DELETE CASCADE,
                agente_id           INT NOT NULL REFERENCES usuarios(id),
                asignado_por        INT NOT NULL REFERENCES usuarios(id),
                created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS notificaciones (
                id              SERIAL PRIMARY KEY,
                usuario_id      INT NOT NULL REFERENCES usuarios(id),
                solicitud_id    INT REFERENCES solicitudes(id),
                mensaje         TEXT NOT NULL,
                leida           BOOLEAN DEFAULT FALSE,
                created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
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
            )
        await db.query(`
            CREATE TABLE IF NOT EXISTS registro_exportaciones (
                id                  SERIAL PRIMARY KEY,
                usuario_id          INT NOT NULL REFERENCES usuarios(id),
                filtros_aplicados   TEXT,
                total_registros     INT NOT NULL DEFAULT 0,
                created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Índices para rendimiento
        await db.query(`CREATE INDEX IF NOT EXISTS idx_auditoria_created ON auditoria(created_at)`);
        await db.query(`CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria(usuario_id)`);
        await db.query(`CREATE INDEX IF NOT EXISTS idx_registro_exportaciones_usuario ON registro_exportaciones(usuario_id)`);

        console.log('✅ Tablas creadas correctamente.\n');


        // ─── Insertar Roles ────────────────────────────────
        console.log('👥 Insertando roles...');
        const roles = [
            { nombre: 'solicitante', descripcion: 'Crea y consulta sus propias solicitudes' },
            { nombre: 'agente', descripcion: 'Atiende solicitudes asignadas y registra avances' },
            { nombre: 'coordinador', descripcion: 'Prioriza, asigna y consulta indicadores agregados' },
            { nombre: 'auditor', descripcion: 'Consulta historial de cambios en modo lectura' },
        ];

        for (const rol of roles) {
            await db.query(
                `INSERT INTO roles (nombre, descripcion) VALUES ($1, $2) ON CONFLICT (nombre) DO NOTHING`,
                [rol.nombre, rol.descripcion]
            );
        }
        console.log('✅ Roles insertados.\n');

        // ─── Insertar Categorías ───────────────────────────
        console.log('📂 Insertando categorías...');
        const categorias = [
            { nombre: 'Hardware', descripcion: 'Problemas con equipos físicos' },
            { nombre: 'Software', descripcion: 'Problemas con aplicaciones y sistemas' },
            { nombre: 'Red', descripcion: 'Problemas de conectividad y red' },
            { nombre: 'Accesos', descripcion: 'Solicitudes de permisos y accesos' },
            { nombre: 'Otro', descripcion: 'Solicitudes que no encajan en otras categorías' },
        ];

        for (const cat of categorias) {
            await db.query(
                `INSERT INTO categorias (nombre, descripcion) VALUES ($1, $2) ON CONFLICT (nombre) DO NOTHING`,
                [cat.nombre, cat.descripcion]
            );
        }
        console.log('✅ Categorías insertadas.\n');

        // ─── Insertar Usuarios de prueba ───────────────────
        console.log('🔐 Hasheando contraseñas y creando usuarios...');

        // Contraseña de prueba para todos los usuarios
        const passwordPrueba = 'Password123!';
        const hashPassword = await bcrypt.hash(passwordPrueba, BCRYPT_ROUNDS);

        const usuarios = [
            { username: 'solicitante1', email: 'solicitante1@empresa.com', nombre: 'Carlos', apellido: 'García', rol: 'solicitante' },
            { username: 'solicitante2', email: 'solicitante2@empresa.com', nombre: 'María', apellido: 'López', rol: 'solicitante' },
            { username: 'agente1', email: 'agente1@empresa.com', nombre: 'Juan', apellido: 'Martínez', rol: 'agente' },
            { username: 'agente2', email: 'agente2@empresa.com', nombre: 'Ana', apellido: 'Rodríguez', rol: 'agente' },
            { username: 'coordinador1', email: 'coordinador1@empresa.com', nombre: 'Pedro', apellido: 'Sánchez', rol: 'coordinador' },
            { username: 'auditor1', email: 'auditor1@empresa.com', nombre: 'Laura', apellido: 'Hernández', rol: 'auditor' },
        ];

        for (const user of usuarios) {
            const rolResult = await db.query(`SELECT id FROM roles WHERE nombre = $1`, [user.rol]);
            const rolId = rolResult.rows[0].id;

            await db.query(
                `INSERT INTO usuarios (username, email, password, nombre, apellido, rol_id, activo)
                 VALUES ($1, $2, $3, $4, $5, $6, TRUE)
                 ON CONFLICT (username) DO NOTHING`,
                [user.username, user.email, hashPassword, user.nombre, user.apellido, rolId]
            );
        }

        console.log('✅ Usuarios creados.\n');
        console.log('═══════════════════════════════════════════════');
        console.log('  DATOS DE ACCESO DE PRUEBA');
        console.log('═══════════════════════════════════════════════');
        console.log(`  Contraseña para todos: ${passwordPrueba}`);
        console.log('');
        console.log('  Solicitante:  solicitante1 / solicitante2');
        console.log('  Agente:       agente1 / agente2');
        console.log('  Coordinador:  coordinador1');
        console.log('  Auditor:      auditor1');
        console.log('═══════════════════════════════════════════════\n');

        console.log('🎉 Seed completado exitosamente.');

    } catch (error) {
        console.error('❌ Error durante el seed:', error);
    } finally {
        await db.pool.end();
        process.exit(0);
    }
}

seed();
