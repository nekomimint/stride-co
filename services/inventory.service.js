const Inventory = require('../models/relationals/Inventory');
const ProductVariant = require('../models/relationals/ProductVariant');

// devuelve { inventory } | { variantNotFound } | { exists: inventory } | { reservedGreaterStock }
async function create(body) {
  const { variant_id, stock, reserved } = body;

  // la variante debe existir
  const variant = await ProductVariant.findByPk(variant_id);
  if (!variant) return { variantNotFound: true };

  // relación 1 a 1: una variante solo puede tener un inventario
  const existing = await Inventory.findOne({ where: { variant_id } });
  if (existing) return { exists: existing };

  // lo reservado nunca puede ser mayor al stock
  if ((reserved || 0) > (stock || 0)) return { reservedGreaterStock: true };

  const inventory = await Inventory.create(body);
  return { inventory };
}

async function list() {
  return Inventory.findAll({ include: { model: ProductVariant, as: 'variant' } });
}

// null si no existe
async function findById(id) {
  return Inventory.findByPk(id, { include: { model: ProductVariant, as: 'variant' } });
}

// devuelve { inventory } | { notFound } | { reservedGreaterStock }
async function update(id, body) {
  const inventory = await Inventory.findByPk(id);
  if (!inventory) return { notFound: true };

  // solo se actualizan los campos enviados
  const changes = {
    stock: body.stock !== undefined ? body.stock : inventory.stock,
    reserved: body.reserved !== undefined ? body.reserved : inventory.reserved
  };
  if (changes.reserved > changes.stock) return { reservedGreaterStock: true };

  await inventory.update(changes);
  return { inventory };
}

// devuelve el inventario eliminado o null
async function remove(id) {
  const inventory = await Inventory.findByPk(id);
  if (!inventory) return null;
  await inventory.destroy();
  return inventory;
}

module.exports = { create, list, findById, update, remove };
