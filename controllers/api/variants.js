const variantService = require('../../services/variant.service');

async function list(req, res, next) {
  try {
    const variants = await variantService.list();
    res.json({ message: req.__('variant.findVariant'), data: variants });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const variant = await variantService.findById(req.params.id);
    if (!variant) return res.status(404).json({ message: req.__('variant.variantNotFound') });

    res.json({ message: req.__('variant.variantFound'), data: variant });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const variant = await variantService.create(req.body);
    res.status(201).json({ message: req.__('variant.variantCreated'), data: variant });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const variant = await variantService.update(req.params.id, req.body);
    if (!variant) return res.status(404).json({ message: req.__('variant.variantNotFound') });

    res.json({ message: req.__('variant.variantUpdated'), data: variant });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const deleted = await variantService.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: req.__('variant.variantNotFound') });

    res.json({ message: req.__('variant.variantDeleted') });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };