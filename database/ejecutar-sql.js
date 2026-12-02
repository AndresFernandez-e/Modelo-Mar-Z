/**
 * Script para ejecutar archivos SQL directamente en PostgreSQL
 * Uso: node database/ejecutar-sql.js [archivo.sql]
 * Ejemplo: node database/ejecutar-sql.js database/sprint3.sql
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../src/config/database');

async function ejecutarSQL() {
    const archivoSQL = process.argv[2] || 'database/sprint3.sql';
    const rutaAbsoluta = path.resolve(archivoSQL);

    if (!fs.existsSync(rutaAbsoluta)) {
        console.error(`❌ El archivo no existe: ${rutaAbsoluta}`);
        process.exit(1);
    }

    console.log(`📄 Leyendo archivo: ${rutaAbsoluta}`);
    const sql = fs.readFileSync(rutaAbsoluta, 'utf-8');

    try {
        console.log(`🔌 Conectando a la base de datos "${process.env.DB_NAME}" en ${process.env.DB_HOST}:${process.env.DB_PORT}...`);
        await db.query(sql);
        console.log(`✅ ¡Script SQL ejecutado con éxito!`);
    } catch (error) {
        console.error('❌ Error al ejecutar el script SQL:', error.message);
    } finally {
        await db.pool.end();
        process.exit(0);
    }
}

ejecutarSQL();
