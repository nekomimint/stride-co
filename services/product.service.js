const Product = require('../models/relationals/Product');
const ProductVariant = require('../models/relationals/ProductVariant');

async function list() {
  return Product.findAll({ include: { model: ProductVariant, as: 'variants' } });
}

// null si no existe
async function findById(id) {
  return Product.findByPk(id, { include: { model: ProductVariant, as: 'variants' } });
}

async function create(body) {
  return Product.create(body);
}

// null si no existe
async function update(id, body) {
  const product = await Product.findByPk(id);
  if (!product) return null;
  await product.update(body);
  return product;
}

// devuelve true si se eliminó, false si no existía
async function remove(id) {
  const product = await Product.findByPk(id);
  if (!product) return false;
  await product.destroy();
  return true;
}

module.exports = { list, findById, create, update, remove };
