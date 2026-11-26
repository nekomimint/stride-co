const Product = require('../models/relationals/Product');
const ProductVariant = require('../models/relationals/ProductVariant');

async function list() {
  return ProductVariant.findAll({ include: { model: Product, as: 'product' } });
}

// null si no existe
async function findById(id) {
  return ProductVariant.findByPk(id, { include: { model: Product, as: 'product' } });
}

async function create(body) {
  return ProductVariant.create(body);
}

// null si no existe
async function update(id, body) {
  const variant = await ProductVariant.findByPk(id);
  if (!variant) return null;
  await variant.update(body);
  return variant;
}

// true si se eliminó, false si no existía
async function remove(id) {
  const variant = await ProductVariant.findByPk(id);
  if (!variant) return false;
  await variant.destroy();
  return true;
}

module.exports = { list, findById, create, update, remove };
