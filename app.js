// This load all env and secrets to config
const config = require('config');
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const { expressjwt } = require('express-jwt');
const i18n = require('./config/i18n');
const flash = require('./middlewares/flash'); // para F8

const language = require('./middlewares/language');

// --------------------------------------- ROUTERS DE LA API ---------------------------------
var indexRouter = require('./routes/api/index');
var usersRouter = require('./routes/api/users');
const rolesRouter = require('./routes/api/roles');
const permissionsRouter = require('./routes/api/permissions');
const productsRouter = require('./routes/api/products');
const variantsRouter = require('./routes/api/variants');
const inventoryRouter = require('./routes/api/inventory');
const ordersRouter = require('./routes/api/orders');
const customersRouter = require('./routes/api/customers');
const authRouter = require('./routes/api/auth');
// ------------------------------------------------ ROUTERS PARA LA WEB ---------------------------
// para la web
const storeWebRouter = require('./routes/web/store');
const cartWebRouter = require('./routes/web/cart');
const cartService = require('./services/cart.service');

// --------------------------------------- ROUTERS Y MIDDLEWARES WEB --------------------------
const { attachWebUser } = require('./middlewares/webAuth');
const authWebRouter = require('./routes/web/auth');
const indexWebRouter = require('./routes/web/index');
const adminWebRouter = require('./routes/web/admin');

var app = express();

// Ayuda con la detección automática de HTTPS en el controller auth
app.set('trust proxy', 1);

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(flash);         // registramos el middleware (neceario para F8)


app.use(express.static(path.join(__dirname, 'public')));

// Internacionalización
app.use(i18n.init);

app.use(language);

// Le pasa el idioma a las vistas 
app.use((req, res, next) => {
  res.locals.locale = req.getLocale();
  res.locals.cartCount = cartService.countCookieItems(req.cookies?.[cartService.CART_COOKIE]);
  next();
});

// Endpoint explícito de Health Check (público)
app.get(['/health', '/api/health'], (req, res) => {
  res.status(200).json({ status: 'UP' });
});

//---- SSR -----///
app.use(attachWebUser);
app.use('/', authWebRouter);
app.use('/', storeWebRouter);
app.use('/cart', cartWebRouter);
app.use('/', indexWebRouter);
app.use('/admin', adminWebRouter);

// Middleware JWT con excepcion para login y health
const SECRET_KEY = config.get("auth.jwtSecret");
app.use(
  '/api',
  expressjwt({ secret: SECRET_KEY, algorithms: ['HS256'] }).unless({
    path: ['/api/auth/login', '/api/health']
  })
);

app.use('/health', indexRouter);

// agregado en la clase 10/octubre
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/roles', rolesRouter);
app.use('/api/permissions', permissionsRouter);
app.use('/api/products', productsRouter);
app.use('/api/variants', variantsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/customers', customersRouter);
app.use('/api/orders', ordersRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler (distingue API JSON de vistas Web HTML)
app.use(function (err, req, res, next) {
  const status = err.status || 500;

  if (err.name === 'UnauthorizedError'){
    // Error 401
    res.locals.message = req.__("auth.unauthorized"); 
  } else if (status === 403) {
     // Error 403
    res.locals.message = req.__("errors.forbidden");
  } else if (status === 404) {
     // Error 404
    res.locals.message = req.__("errors.notFound");
  } else if (status === 500) {
    // Error 500
    res.locals.message = req.__("errors.internal"); 
  } else {
    res.locals.message = err.message;
  }

  res.locals.status = status;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  
  // Si la petición es JSON (ej. peticiones de la API o E2E) o no pide HTML explícitamente, responde en JSON
  const isApiRequest =
    (req.originalUrl && req.originalUrl.startsWith('/api')) ||
    req.xhr ||
    req.headers.accept === 'application/json' ||
    !/text\/html/i.test(req.headers.accept || '');

  if (isApiRequest) {
    return res.status(status).json({
      error: res.locals.message,
      message: res.locals.message,
      status: status
    });
  }

  // render the error page
  res.locals.title = 'Stride-Co | ' + res.locals.message;
  res.locals.description = res.locals.message;
  res.status(status);
  //res.render(status === 404 ? 'errors/404' : 'errors/500');
  const ERROR_VIEWS = { 403: 'errors/403', 404: 'errors/404' };
  res.render(ERROR_VIEWS[status] || 'errors/500');
});

module.exports = app;
