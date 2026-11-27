const config = require('config');
const jwt = require('jsonwebtoken');
const { buildAccessControl } = require('../config/rbac');
const { User, Role } = require('../models/relationals');

const SECRET_KEY = config.get('auth.jwtSecret');

async function attachWebUser(req, res, next) {
  res.locals.currentUser = null;
  res.locals.can = () => false;

  const token = req.cookies?.access_token;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, SECRET_KEY, { algorithms: ['HS256'] });
    req.auth = payload;

  const user = await User.findByPk(payload.sub, {
      attributes: ['id', 'email', 'active'],
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || !user.active) {
      res.clearCookie('access_token');
      req.auth = null;
      return next();
    }

    const ac = await buildAccessControl();
    const roleName = String(user.role?.name || payload.role || '');

    res.locals.currentUser = {
      id: user.id,
      email: user.email,
      role: roleName
    };

    // Helper can('products', 'update', 'any') para las plantillas Pug
    res.locals.can = (resource, action, possession = 'any') => {
      if (!roleName) return false;
      const method = `${action}${possession.charAt(0).toUpperCase() + possession.slice(1)}`;
      return Boolean(ac.can(roleName)[method]?.(resource)?.granted);
    };
  } catch (err) {
    console.error('[attachWebUser]', err.message);
    res.clearCookie('access_token');
    req.auth = null;
  }

  next();
}

function requireWebAuth(req, res, next) {
  if (!req.auth || !res.locals.currentUser) {
    const returnTo = encodeURIComponent(req.originalUrl || '/admin');
    return res.redirect(`/login?returnTo=${returnTo}`);
  }
  next();
}

module.exports = { attachWebUser, requireWebAuth };