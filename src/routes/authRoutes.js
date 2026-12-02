/**
 * Rutas: Autenticación
 * HU01: Login/Logout
 */
const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { redirectIfAuthenticated } = require('../middlewares/auth');
const { validarLogin } = require('../middlewares/validators');

// GET /auth/login - Mostrar formulario
router.get('/login', redirectIfAuthenticated, AuthController.mostrarLogin);

// POST /auth/login - Procesar login
router.post('/login', redirectIfAuthenticated, validarLogin, AuthController.procesarLogin);

// GET /auth/logout - Cerrar sesión
router.get('/logout', AuthController.logout);

module.exports = router;
