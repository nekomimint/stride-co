const express = require('express');
const router = express.Router();
const controller = require('../../controllers/api/index');

//router.get('/', controller.home);
router.get('/health', controller.healthCheck);

module.exports = router;
