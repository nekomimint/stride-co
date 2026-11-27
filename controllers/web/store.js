const productService = require('../../services/product.service');
const { CATEGORIES } = require('../../utils/categories');
const { buildPagination } = require('../../utils/pagination');

// GET /
async function home(req, res, next) {
  try {
    const featured = await productService.listFeatured();
    res.render('store/home', {
      // TODO i18n: store.home.title y store.home.description
      title: 'Stride-Co | Inicio',
      description: 'Tenis urbanos, deportivos y esenciales para moverte a tu ritmo.',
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
      // TODO i18n: store.catalog.title y store.catalog.description
      title: 'Stride-Co | Productos',
      description: 'Catalogo de tenis Stride-Co: busca por nombre y filtra por categoria.',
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
      const err = new Error('Producto no encontrado'); // TODO i18n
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

