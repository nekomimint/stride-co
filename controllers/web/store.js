const productService = require('../../services/product.service');
const { CATEGORIES } = require('../../utils/categories');
const { buildPagination } = require('../../utils/pagination');

// GET /
async function home(req, res, next) {
  try {
    const featured = await productService.listFeatured();
    res.render('store/home', {
      title: req.__('store.home.title'),
      description: req.__('store.home.description'),
      active: 'home',
      featured
    });
  } catch (err) {
    next(err);
  }
}

// GET /products?q=&category=&page=
async function catalog(req, res, next) {
  try {
    const { q, category, page } = req.query;
    const result = await productService.listActive({ q, category, page });

    res.render('store/catalog', {
      title: req.__('store.catalog.title'),
      description: req.__('store.catalog.description'),
      active: 'catalog',
      ...result,
      categories: CATEGORIES,
      pagination: buildPagination({
        basePath: '/products',
        page: result.page,
        totalPages: result.totalPages,
        params: { q: result.q, category: result.category }
      })
    });
  } catch (err) {
    next(err);
  }
}


 
// GET /products/:id
// funcion para los detalles del producto
async function detail(req, res, next) {
  try {
    const product = await productService.getActiveDetail(req.params.id);
 
    if (!product) {
      const err = new Error(req.__('store.detail.notFound'));
      err.status = 404; 
      throw err;
    }
 
    res.render('store/detail', {
      title: `${product.name} | Stride-Co`,                 // <title> propio
      description: (product.description || '').slice(0, 155), // <meta description> propia
      active: 'catalog',
      product
    });
  } catch (err) {
    next(err);
  }
}
 
module.exports = { home, catalog, detail };

