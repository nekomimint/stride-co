const express = require('express');
const router = express.Router();
const storeController = require('../../controllers/web/store');

router.get('/', storeController.home);
router.get('/products', storeController.catalog);

// para ver los detalles del producto tenemos:
router.get('/products/:id', storeController.detail);   

module.exports = router;