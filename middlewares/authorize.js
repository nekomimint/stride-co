const createError = require('http-errors');
const { buildAccessControl } = require('../config/rbac');

const authorize = (resource, action, possession = 'any') => {
    return async (req, res, next) => {
        try {
            // Cargar las reglas desde la base de datos
            const ac = await buildAccessControl();

            // Extraer el rol del token
            const userRole = req.auth?.role || req.user?.role;

            if (!userRole) {
                return next(createError(403, req.__('errors.noRole')));
            }

            const grantMethod = `${action}${possession.charAt(0).toUpperCase() + possession.slice(1)}`;
            
            // Evalua si AccessControl otorga el permiso
            const permission = ac.can(String(userRole))[grantMethod]?.(resource);

            if (!permission || !permission.granted) {
                return next(createError(403, req.__('errors.forbidden')));
            }

            req.canAny = ac.can(String(userRole))[`${action}Any`](resource).granted;
            
            // Si todo está bien, pasa al controlador
            next();
        } catch (error) {
            next(createError(500, req.__('errors.errorPermissions')));
        }
    };
};

module.exports = authorize;