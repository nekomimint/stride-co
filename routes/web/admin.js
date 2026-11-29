const express = require('express');
const router = express.Router();
const { requireWebAuth } = require('../../middlewares/webAuth');
const adminController = require('../../controllers/web/admin');


//------------------------ los require para F8 -----------------------------
const productsCtrl = require('../../controllers/web/adminProducts');
const { productRules } = require('../../validators/product.validator');
const authorize = require('../../middlewares/authorize');

router.use(requireWebAuth);

router.get('/', authorize('products', 'read',   'any'), authorize('orders', 'read',   'any'), adminController.showDashboard);


// ... y estas rutas (el router ya cuelga de /admin y ya pasa por authenticate):
router.get('/products',            authorize('products', 'read',   'any'), productsCtrl.index);
router.get('/products/new',        authorize('products', 'create', 'any'), productsCtrl.newForm);
router.post('/products',           authorize('products', 'create', 'any'), productRules, productsCtrl.create);
router.get('/products/:id/edit',   authorize('products', 'update', 'any'), productsCtrl.editForm);
router.post('/products/:id',       authorize('products', 'update', 'any'), productRules, productsCtrl.update);
router.post('/products/:id/delete', authorize('products', 'delete', 'any'), productsCtrl.remove);



module.exports = router;