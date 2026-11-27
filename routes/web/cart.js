const express = require('express');
const router = express.Router();
const controller = require('../../controllers/web/cart');

router.get('/', controller.cart);
router.post('/items', controller.addProduct);
router.post('/items/:variantId', controller.updateProductVariant);
router.post('/items/:variantId/delete', controller.removeProduct);

module.exports = router;
