const express = require('express');
const router = express.Router();
const storeController = require('../../controllers/web/store');

router.get('/', storeController.home);
router.get('/products', storeController.catalog);

module.exports = router;