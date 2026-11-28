const express = require('express');
const router = express.Router();
const controller = require('../../controllers/api/index');

//router.get('/', controller.home);
router.get('/health', controller.healthCheck);

router.get('/', (req, res) => {
  res.render('index', { title: 'Stride-Co' });
});

module.exports = router;