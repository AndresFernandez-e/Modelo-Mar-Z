/**
 * Constantes de la aplicación
 * Centraliza valores que se reutilizan en toda la aplicación
 */
module.exports = {
    // Estados válidos de las solicitudes
    ESTADOS: {
        NUEVO: 'Nuevo',
        ABIERTO: 'Abierto',
        EN_PROGRESO: 'En Progreso',
        RESUELTO: 'Resuelto',
        CERRADO: 'Cerrado',
        REABIERTO: 'Reabierto',
    },

    // Transiciones válidas de estado (HU07)
    TRANSICIONES_VALIDAS: {
        'Nuevo':       ['Abierto'],
        'Abierto':     ['En Progreso'],
        'En Progreso': ['Resuelto', 'Abierto'],
        'Resuelto':    ['Cerrado', 'Reabierto'],
        'Reabierto':   ['En Progreso'],
        'Cerrado':     [],
    },

    // Prioridades válidas
    PRIORIDADES: {
        BAJA: 'Baja',
        MEDIA: 'Media',
        ALTA: 'Alta',
        URGENTE: 'Urgente',
    },

    // Roles del sistema
    ROLES: {
        SOLICITANTE: 'solicitante',
        AGENTE: 'agente',
        COORDINADOR: 'coordinador',
        AUDITOR: 'auditor',
    },

    // Mensaje genérico para credenciales inválidas (HU01 - no revela si el usuario existe)
    MSG_CREDENCIALES_INVALIDAS: 'Credenciales inválidas. Verifique su usuario y contraseña.',

    // Configuración de sesión
    SESSION_MAX_AGE: 1000 * 60 * 60 * 2, // 2 horas
};
