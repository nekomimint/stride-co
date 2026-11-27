// controller para la administracion de productos, el panel de productos
// que aparece en el dashboard (FUNCION F8)
const { validationResult } = require('express-validator');
const productService = require('../../services/product.service');
const { CATEGORIES } = require('../../utils/categories');

const EMPTY_VALUES = {
  name: '',
  brand: 'Stride-Co',
  category_id: CATEGORIES[0].id,
  price: '',
  description: '',
  active: true
};

// Solo se toman los campos permitidos (evita que el navegador mande otros)
function pickProduct(body) {
  return {
    name: body.name,
    brand: body.brand,
    category_id: Number(body.category_id),
    price: Number(body.price),
    description: body.description,
    active: body.active === 'on'
  };
}

// Lo que se vuelve a mostrar en el formulario si hay errores (sin perder lo escrito)
function valuesFromBody(body) {
  return {
    name: body.name || '',
    brand: body.brand || '',
    category_id: body.category_id,
    price: body.price || '',
    description: body.description || '',
    active: body.active === 'on'
  };
}

function errorsByField(req) {
  const result = validationResult(req);
  const errors = {};
  result.array().forEach((err) => {
    if (!errors[err.path]) errors[err.path] = req.__(err.msg);
  });
  return errors;
}

function notFound(req) {
  const err = new Error(req.__('admin.products.notFound'));
  err.status = 404;
  return err;
}

function renderForm(req, res, { status = 200, mode, productId, values, errors = {} }) {
  const heading = mode === 'edit' ? req.__('admin.products.edit') : req.__('admin.products.new');
  return res.status(status).render('admin/products/form', {
    title: `${heading} | Stride-Co`,
    pageHeading: heading,
    pageSubtitle: req.__('admin.products.subtitle'),
    activeMenu: 'products',
    mode,
    productId,
    values,
    errors,
    categories: CATEGORIES
  });
}

// GET /admin/products
async function index(req, res, next) {
  try {
    const products = await productService.listAll();
    res.render('admin/products/index', {
      title: req.__('admin.products.title'),
      pageHeading: req.__('admin.products.heading'),
      pageSubtitle: req.__('admin.products.subtitle'),
      activeMenu: 'products',
      products
    });
  } catch (err) {
    next(err);
  }
}

// GET /admin/products/new
function newForm(req, res) {
  renderForm(req, res, { mode: 'new', values: EMPTY_VALUES });
}

// POST /admin/products
async function create(req, res, next) {
  try {
    const errors = errorsByField(req);
    if (Object.keys(errors).length) {
      return renderForm(req, res, {
        status: 400, mode: 'new', values: valuesFromBody(req.body), errors
      });
    }
    await productService.create(pickProduct(req.body));
    res.flash('success', req.__('admin.products.created'));
    return res.redirect('/admin/products'); // PRG
  } catch (err) {
    next(err);
  }
}

// GET /admin/products/:id/edit
async function editForm(req, res, next) {
  try {
    const product = await productService.findForEdit(req.params.id);
    if (!product) throw notFound(req);
    renderForm(req, res, { mode: 'edit', productId: product.id, values: product });
  } catch (err) {
    next(err);
  }
}

// POST /admin/products/:id
async function update(req, res, next) {
  try {
    const existing = await productService.findForEdit(req.params.id);
    if (!existing) throw notFound(req);

    const errors = errorsByField(req);
    if (Object.keys(errors).length) {
      return renderForm(req, res, {
        status: 400, mode: 'edit', productId: existing.id,
        values: valuesFromBody(req.body), errors
      });
    }
    await productService.update(existing.id, pickProduct(req.body));
    res.flash('success', req.__('admin.products.updated'));
    return res.redirect('/admin/products'); // PRG
  } catch (err) {
    next(err);
  }
}

// POST /admin/products/:id/delete
async function remove(req, res, next) {
  try {
    const result = await productService.removeIfNoVariants(req.params.id);
    if (result === 'notFound') throw notFound(req);
    if (result === 'hasVariants') {
      res.flash('danger', req.__('admin.products.hasVariants'));
    } else {
      res.flash('success', req.__('admin.products.deleted'));
    }
    return res.redirect('/admin/products');
  } catch (err) {
    next(err);
  }
}

module.exports = { index, newForm, create, editForm, update, remove };