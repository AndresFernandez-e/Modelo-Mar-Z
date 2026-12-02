/**
 * Aplicación Principal - Express
 * Plataforma de Gestión Colaborativa de Solicitudes de Soporte
 */
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Motor de vistas (EJS con Layouts) ──────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);

// ─── Middlewares globales ───────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Sesiones ───────────────────────────────────────────
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret_key_default',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 2, // 2 horas
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
    },
}));

// ─── Flash messages ─────────────────────────────────────
app.use(flash());

// ─── Variables globales para vistas ─────────────────────
app.use(async (req, res, next) => {
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    res.locals.usuario = req.session.usuario || null;

    // Contar notificaciones para el badge del navbar
    if (req.session.usuario) {
        try {
            const NotificacionModel = require('./models/NotificacionModel');
            res.locals.totalNotificaciones = await NotificacionModel.contarNoLeidas(req.session.usuario.id);
        } catch (e) {
            res.locals.totalNotificaciones = 0;
        }
    } else {
        res.locals.totalNotificaciones = 0;
    }

    next();
});

// ─── Rutas ──────────────────────────────────────────────
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const solicitudRoutes = require('./routes/solicitudRoutes');
const notificacionRoutes = require('./routes/notificacionRoutes');
const indicadoresRoutes = require('./routes/indicadoresRoutes');
const auditoriaRoutes = require('./routes/auditoriaRoutes');

app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/solicitudes', solicitudRoutes);
app.use('/notificaciones', notificacionRoutes);
app.use('/indicadores', indicadoresRoutes);
app.use('/auditoria', auditoriaRoutes);

// Ruta raíz redirige al login
app.get('/', (req, res) => {
    res.redirect('/auth/login');
});

// ─── Manejo de errores 404 ──────────────────────────────
app.use((req, res) => {
    res.status(404).render('errors/404', {
        title: 'Página no encontrada',
    });
});

// ─── Manejo de errores globales ─────────────────────────
app.use((err, req, res, next) => {
    console.error('Error no controlado:', err.stack);
    res.status(500).render('errors/500', {
        title: 'Error del servidor',
    });
});

// ─── Iniciar servidor ───────────────────────────────────
app.listen(PORT, () => {
    console.log(`═══════════════════════════════════════════════`);
    console.log(`  Servidor ejecutándose en http://localhost:${PORT}`);
    console.log(`  Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`═══════════════════════════════════════════════`);
});

module.exports = app;
