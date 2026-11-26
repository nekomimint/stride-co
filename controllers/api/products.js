const productService = require('../../services/product.service');

async function list(req, res, next) {
  try {
    const products = await productService.list();
    res.json({ message: req.__('product.findProducts'), data: products });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const product = await productService.findById(req.params.id);
    if (!product) return res.status(404).json({ message: req.__('product.productNotFound') });

    res.json({ message: req.__('product.productFound'), data: product });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const product = await productService.create(req.body);
    res.status(201).json({ message: req.__('product.productCreated'), data: product });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const product = await productService.update(req.params.id, req.body);
    if (!product) return res.status(404).json({ message: req.__('product.productNotFound') });

    res.json({ message: req.__('product.productUpdated'), data: product });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const deleted = await productService.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: req.__('product.productNotFound') });

    res.json({ message: req.__('product.productDeleted') });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };