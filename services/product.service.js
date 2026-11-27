const Product = require('../models/relationals/Product');
const ProductVariant = require('../models/relationals/ProductVariant');
const { Op } = require('sequelize');
const { findByName, nameById, keyById } = require('../utils/categories');
const PAGE_SIZE = 8;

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

function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

function toView(product) {
  const plain = product.get({ plain: true });
  return {
    ...plain,
    categoryName: nameById(plain.category_id),
    categoryKey: keyById(plain.category_id)
  };
}

async function listActive({ q, category, page } = {}) {
  const search = String(q || '').trim();
  const selected = findByName(category);

  const where = { active: true };
  if (search) where.name = { [Op.iLike]: `%${escapeLike(search)}%` };
  if (selected) where.category_id = selected.id;

  const total = await Product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Se muestra la ultima página si se pide una que no existe
  const currentPage = Math.min(Math.max(1, parseInt(page, 10) || 1), totalPages);

  const rows = await Product.findAll({
    where,
    order: [['name', 'ASC']],
    limit: PAGE_SIZE,
    offset: (currentPage - 1) * PAGE_SIZE
  });

  return {
    products: rows.map(toView),
    page: currentPage,
    totalPages,
    total,
    q: search,
    category: selected ? selected.name : ''
  };
}

async function listFeatured(limit = 4) {
  const rows = await Product.findAll({
    where: { active: true },
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit
  });
  return rows.map(toView);
}

module.exports = { list, findById, create, update, remove, listActive, listFeatured };