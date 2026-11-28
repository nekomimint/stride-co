const express = require('express');
const router = express.Router();
const { requireWebAuth } = require('../../middlewares/webAuth');
const adminController = require('../../controllers/web/admin');

router.use(requireWebAuth);

router.get('/', adminController.showDashboard);

module.exports = router;