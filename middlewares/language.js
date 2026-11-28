// Middleware para que la APP guarde la cookie de idioma
const i18n = require('../config/i18n');

const SUPPORTED = ['es', 'en'];
const COOKIE_NAME = 'lang';
const ONE_YEAR = 365 * 24 * 60 * 60 * 1000;

function isSupported(lang) {
  return typeof lang === 'string' && SUPPORTED.includes(lang);
}

function language(req, res, next) {
  if (req.originalUrl.startsWith('/api')) return next();

  const fromQuery = isSupported(req.query.lang) ? req.query.lang : null;
  const fromCookie =
    req.cookies && isSupported(req.cookies[COOKIE_NAME]) ? req.cookies[COOKIE_NAME] : null;
  const chosen = fromQuery || fromCookie;

  // Si elige idioma con ?lang, se guarda para que se conserve al navegar
  if (fromQuery) {
    res.cookie(COOKIE_NAME, fromQuery, { maxAge: ONE_YEAR, httpOnly: true, sameSite: 'lax' });
  }

  if (chosen) i18n.setLocale([req, res.locals], chosen);

  res.locals.langUrl = function (lang) {
    const params = new URLSearchParams();
    Object.entries(req.query).forEach(([key, value]) => {
      if (key !== 'lang' && typeof value === 'string') params.set(key, value);
    });
    params.set('lang', lang);
    return `${req.path}?${params.toString()}`;
  };

  next();
}

module.exports = language;