// Los mensajes son claves i18n y el controller las traduce con req.__().
const { body } = require('express-validator');
const { CATEGORIES } = require('../utils/categories');

const productRules = [
  body('name').trim()
    .notEmpty().withMessage('admin.products.errors.nameRequired').bail()
    .isLength({ max: 150 }).withMessage('admin.products.errors.nameLength'),

  body('brand').trim()
    .isLength({ max: 100 }).withMessage('admin.products.errors.brandLength'),

  body('category_id')
    .isIn(CATEGORIES.map((c) => String(c.id)))
    .withMessage('admin.products.errors.categoryInvalid'),

  body('price').trim()
    .notEmpty().withMessage('admin.products.errors.priceRequired').bail()
    .isFloat({ min: 0, max: 99999999.99 }).withMessage('admin.products.errors.priceInvalid'),

  body('description').trim()
    .isLength({ max: 2000 }).withMessage('admin.products.errors.descriptionLength')
];

module.exports = { productRules };