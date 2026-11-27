const { validationResult } = require('express-validator');
const { authenticateUser } = require('../../services/auth.service');

function showLogin(req, res) {
  const returnTo = req.query.returnTo || '/admin';
  if (res.locals.currentUser) {
    return res.redirect(returnTo);
  }

  res.render('auth/login', {
    title: req.__('auth.login.title'),
    description: req.__('auth.login.description'),
    values: { email: '' },
    errors: {},
    authError: null,
    returnTo,
    isProduction: process.env.NODE_ENV === 'production'
  });
}

async function handleLogin(req, res, next) {
  try {
    const returnTo = req.body.returnTo && req.body.returnTo.startsWith('/') ? req.body.returnTo : '/admin';
    const result = validationResult(req);

    if (!result.isEmpty()) {
      const errors = {};
      result.array().forEach((err) => {
        if (!errors[err.path]) errors[err.path] = req.__(err.msg);
      });

      return res.status(400).render('auth/login', {
        title: req.__('auth.login.title'),
        description: req.__('auth.login.description'),
        values: { email: req.body.email || '' },
        errors,
        authError: null,
        returnTo,
        isProduction: process.env.NODE_ENV === 'production'
      });
    }

    const authResult = await authenticateUser(req.body.email, req.body.password);

    if (!authResult) {
      return res.status(400).render('auth/login', {
        title: req.__('auth.login.title'),
        description: req.__('auth.login.description'),
        values: { email: req.body.email || '' },
        errors: {},
        authError: req.__('auth.invalidCredentials'),
        returnTo,
        isProduction: process.env.NODE_ENV === 'production'
      });
    }

   const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';

    res.cookie('access_token', authResult.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      maxAge: 15 * 60 * 1000
    });

    return res.redirect(returnTo);
  } catch (err) {
    next(err);
  }
}

function handleLogout(req, res) {
  res.clearCookie('access_token');
  return res.redirect('/');
}

module.exports = { showLogin, handleLogin, handleLogout };