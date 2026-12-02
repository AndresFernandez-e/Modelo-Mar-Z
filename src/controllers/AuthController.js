/**
 * Controlador: Autenticación
 * HU01: Iniciar sesión por rol
 * - Credenciales inválidas NO revelan si el usuario existe
 * - La sesión puede cerrarse
 * - Un usuario no puede acceder a funciones de otro rol
 */
const UsuarioModel = require('../models/UsuarioModel');
const { MSG_CREDENCIALES_INVALIDAS } = require('../config/constants');

class AuthController {
    /**
     * GET /auth/login - Muestra formulario de login
     */
    static mostrarLogin(req, res) {
        res.render('auth/login', {
            title: 'Iniciar Sesión',
            layout: 'layouts/auth',
            success: req.flash('success'),
            error: req.flash('error'),
        });
    }

    /**
     * POST /auth/login - Procesa el inicio de sesión
     * SEGURIDAD: Siempre muestra el mismo mensaje genérico ante errores
     * para no revelar si el usuario existe en el sistema
     */
    static async procesarLogin(req, res) {
        try {
            const { username, password } = req.body;

            // Buscar usuario (sin revelar si existe o no)
            const usuario = await UsuarioModel.findByUsername(username);

            if (!usuario) {
                // Usuario no existe → mensaje genérico (HU01)
                req.flash('error', MSG_CREDENCIALES_INVALIDAS);
                return res.redirect('/auth/login');
            }

            if (!usuario.activo) {
                // Usuario inactivo → mismo mensaje genérico
                req.flash('error', MSG_CREDENCIALES_INVALIDAS);
                return res.redirect('/auth/login');
            }

            // Verificar contraseña con bcrypt
            const passwordValida = await UsuarioModel.verificarPassword(password, usuario.password);

            if (!passwordValida) {
                // Contraseña incorrecta → mismo mensaje genérico (HU01)
                req.flash('error', MSG_CREDENCIALES_INVALIDAS);
                return res.redirect('/auth/login');
            }

            // Crear sesión (sin almacenar el hash de la contraseña)
            req.session.usuario = {
                id: usuario.id,
                username: usuario.username,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol_id: usuario.rol_id,
                rol_nombre: usuario.rol_nombre,
            };

            req.flash('success', `Bienvenido/a, ${usuario.nombre} ${usuario.apellido}`);
            return res.redirect('/dashboard');

        } catch (error) {
            console.error('Error en login:', error);
            req.flash('error', 'Error interno del servidor.');
            return res.redirect('/auth/login');
        }
    }

    /**
     * GET /auth/logout - Cierra la sesión
     */
    static logout(req, res) {
        req.session.destroy((err) => {
            if (err) {
                console.error('Error al cerrar sesión:', err);
            }
            res.redirect('/auth/login');
        });
    }
}

module.exports = AuthController;
