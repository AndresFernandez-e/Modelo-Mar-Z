/**
 * Middleware: Autenticación
 * Verifica que el usuario tenga sesión activa
 * Principio: Separación de responsabilidades
 */

/**
 * Verifica que el usuario esté autenticado
 */
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.usuario) {
        // Inyectar usuario en res.locals para las vistas
        res.locals.usuario = req.session.usuario;
        return next();
    }
    req.flash('error', 'Debe iniciar sesión para acceder.');
    return res.redirect('/auth/login');
};

/**
 * Verifica que el usuario tenga uno de los roles permitidos (HU01)
 * Un usuario NO puede acceder a funciones de otro rol
 * @param  {...string} rolesPermitidos - Roles que pueden acceder
 */
const authorize = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.session || !req.session.usuario) {
            req.flash('error', 'Debe iniciar sesión para acceder.');
            return res.redirect('/auth/login');
        }

        const rolUsuario = req.session.usuario.rol_nombre;

        if (!rolesPermitidos.includes(rolUsuario)) {
            req.flash('error', 'No tiene permisos para acceder a esta función.');
            return res.redirect('/dashboard');
        }

        return next();
    };
};

/**
 * Redirige a dashboard si ya está autenticado
 */
const redirectIfAuthenticated = (req, res, next) => {
    if (req.session && req.session.usuario) {
        return res.redirect('/dashboard');
    }
    return next();
};

module.exports = {
    isAuthenticated,
    authorize,
    redirectIfAuthenticated,
};
