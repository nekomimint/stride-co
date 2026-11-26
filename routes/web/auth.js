const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authWebController = require('../../controllers/web/auth');

const loginValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('auth.validation.emailRequired')
    .isEmail().withMessage('auth.validation.emailInvalid'),
  body('password')
    .notEmpty().withMessage('auth.validation.passwordRequired')
];

router.get('/login', authWebController.showLogin);
router.post('/login', loginValidators, authWebController.handleLogin);
router.post('/logout', authWebController.handleLogout);

module.exports = router;