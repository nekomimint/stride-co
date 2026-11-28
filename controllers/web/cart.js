const { URLSearchParams } = require('url');
const cartService = require('../../services/cart.service');

const NOTICE_KEYS = ['added', 'updated', 'removed', 'cappedToStock', 'adjusted'];

const ERROR_KEYS = ['invalidVariant', 'invalidQuantity', 'notFound', 'outOfStock'];

function buildRedirectUrl(req, { notice, error } = {}) {
  const rawReturnTo = String(req.body?.returnTo || '').trim();
  const base = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/cart';
  const params = new URLSearchParams();
  if (notice) params.set('notice', notice);
  if (error) params.set('error', error);
  const query = params.toString();
  if (!query) return base;
  return base.includes('?') ? `${base}&${query}` : `${base}?${query}`;
}

// GET /cart -> Ver carrito propio guardado en cookie
async function cart(req, res, next) {
  try {
    const rawCookie = req.cookies?.[cartService.CART_COOKIE];
    const cartData = await cartService.getCartView(rawCookie);

    if (cartData.adjusted) {
      cartService.writeCartCookie(
        res,
        cartData.sanitizedCookieItems,
        req.app.get('env') === 'production'
      );
    }

    const noticeKey = req.query.notice || (cartData.adjusted ? 'adjusted' : null);
    const errorKey = req.query.error || null;

    res.render('store/cart', {
      title: req.__('store.cart.title'),
      description: req.__('store.cart.description'),
      active: 'cart',
      cartCount: cartData.totalItems,
      items: cartData.items,
      totalItems: cartData.totalItems,
      subtotal: cartData.subtotal,
      shipping: cartData.shipping,
      total: cartData.total,
      noticeMessage: NOTICE_KEYS.includes(noticeKey) ? req.__(`store.cart.notices.${noticeKey}`) : null,
      errorMessage: ERROR_KEYS.includes(errorKey) ? req.__(`store.cart.errors.${errorKey}`) : null
    });
  } catch (err) {
    next(err);
  }
}

// POST /cart/items -> Agregar una variante al carrito
async function addProduct(req, res, next) {
  try {
    const rawCookie = req.cookies?.[cartService.CART_COOKIE];
    const variantId = req.body.variantId ?? req.body.variant_id;
    const result = await cartService.addItem(rawCookie, variantId, req.body.quantity);

    if (!result.error) {
      cartService.writeCartCookie(
        res,
        result.items,
        req.app.get('env') === 'production'
      );
    }

    return res.redirect(
      buildRedirectUrl(req, { notice: result.notice, error: result.error })
    );
  } catch (err) {
    next(err);
  }
}

// POST /cart/items/:variantId -> Actualizar cantidad de una variante
async function updateProductVariant(req, res, next) {
  try {
    const rawCookie = req.cookies?.[cartService.CART_COOKIE];
    const result = await cartService.updateItem(rawCookie, req.params.variantId, {
      quantity: req.body.quantity,
      delta: req.body.delta
    });

    if (!result.error || result.error === 'outOfStock') {
      cartService.writeCartCookie(
        res,
        result.items,
        req.app.get('env') === 'production'
      );
    }

    return res.redirect(
      buildRedirectUrl(req, { notice: result.notice, error: result.error })
    );
  } catch (err) {
    next(err);
  }
}

// POST /cart/items/:variantId/delete -> Eliminar una variante del carrito
async function removeProduct(req, res, next) {
  try {
    const rawCookie = req.cookies?.[cartService.CART_COOKIE];
    const result = cartService.removeItem(rawCookie, req.params.variantId);

    if (!result.error) {
      cartService.writeCartCookie(
        res,
        result.items,
        req.app.get('env') === 'production'
      );
    }

    return res.redirect(
      buildRedirectUrl(req, { notice: result.notice, error: result.error })
    );
  } catch (err) {
    next(err);
  }
}

module.exports = { cart, addProduct, updateProductVariant, removeProduct };
