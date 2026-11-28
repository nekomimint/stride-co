const Product = require('../models/relationals/Product');
const ProductVariant = require('../models/relationals/ProductVariant');
const Inventory = require('../models/relationals/Inventory');
const { nameById, keyById } = require('../utils/categories');

const CART_COOKIE = 'stride_cart';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function parsePositiveInt(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  return parsed >= 1 ? parsed : null;
}

function parseCookie(rawCookie) {
  if (!rawCookie || typeof rawCookie !== 'string') return [];

  let parsed;
  try {
    parsed = JSON.parse(rawCookie);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const merged = new Map();
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue;
    const variantId = parsePositiveInt(entry.variantId);
    const quantity = parsePositiveInt(entry.quantity);
    if (!variantId || !quantity) continue;
    merged.set(variantId, (merged.get(variantId) || 0) + quantity);
  }

  return Array.from(merged.entries()).map(([variantId, quantity]) => ({
    variantId,
    quantity
  }));
}

function countCookieItems(rawCookie) {
  return parseCookie(rawCookie).reduce((sum, item) => sum + item.quantity, 0);
}

function cookieOptions(isProduction) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isProduction),
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS
  };
}

function writeCartCookie(res, items, isProduction) {
  if (!items || items.length === 0) {
    res.clearCookie(CART_COOKIE, { path: '/' });
    return;
  }
  res.cookie(CART_COOKIE, JSON.stringify(items), cookieOptions(isProduction));
}

function computeAvailable(variant) {
  const stock = Number(variant.inventory?.stock ?? 0);
  const reserved = Number(variant.inventory?.reserved ?? 0);
  return Math.max(0, stock - reserved);
}

async function loadActiveVariant(variantId) {
  const variant = await ProductVariant.findOne({
    where: { id: variantId, active: true },
    include: [
      { model: Product, as: 'product', where: { active: true } },
      { model: Inventory, as: 'inventory', required: false }
    ]
  });

  if (!variant) return null;
  return { variant, available: computeAvailable(variant) };
}

async function addItem(rawCookie, variantIdInput, quantityInput) {
  const items = parseCookie(rawCookie);
  const variantId = parsePositiveInt(variantIdInput);
  if (!variantId) {
    return { items, error: 'invalidVariant' };
  }

  const quantity =
    quantityInput === undefined || quantityInput === null || String(quantityInput).trim() === ''
      ? 1
      : parsePositiveInt(quantityInput);

  if (!quantity) {
    return { items, error: 'invalidQuantity' };
  }

  const found = await loadActiveVariant(variantId);
  if (!found) {
    return { items, error: 'notFound' };
  }

  if (found.available <= 0) {
    return { items, error: 'outOfStock' };
  }

  const existing = items.find((item) => item.variantId === variantId);
  const currentQty = existing ? existing.quantity : 0;
  let nextQty = currentQty + quantity;
  let notice = 'added';

  if (nextQty > found.available) {
    nextQty = found.available;
    notice = 'cappedToStock';
  }

  const updated = existing
    ? items.map((item) => (item.variantId === variantId ? { variantId, quantity: nextQty } : item))
    : [...items, { variantId, quantity: nextQty }];

  return { items: updated, notice };
}

async function updateItem(rawCookie, variantIdInput, { quantity, delta } = {}) {
  const items = parseCookie(rawCookie);
  const variantId = parsePositiveInt(variantIdInput);
  if (!variantId) {
    return { items, error: 'invalidVariant' };
  }

  const existing = items.find((item) => item.variantId === variantId);
  if (!existing) {
    return { items, error: 'notFound' };
  }

  let targetQty;
  if (delta !== undefined && delta !== null && String(delta).trim() !== '') {
    const rawDelta = String(delta).trim();
    if (!/^-?\d+$/.test(rawDelta)) {
      return { items, error: 'invalidQuantity' };
    }
    targetQty = existing.quantity + Number.parseInt(rawDelta, 10);
  } else {
    const rawQty = String(quantity ?? '').trim();
    if (!/^-?\d+$/.test(rawQty)) {
      return { items, error: 'invalidQuantity' };
    }
    targetQty = Number.parseInt(rawQty, 10);
  }

  if (targetQty <= 0) {
    return {
      items: items.filter((item) => item.variantId !== variantId),
      notice: 'removed'
    };
  }

  const found = await loadActiveVariant(variantId);
  if (!found || found.available <= 0) {
    return {
      items: items.filter((item) => item.variantId !== variantId),
      error: 'outOfStock'
    };
  }

  let notice = 'updated';
  if (targetQty > found.available) {
    targetQty = found.available;
    notice = 'cappedToStock';
  }

  const updated = items.map((item) =>
    item.variantId === variantId ? { variantId, quantity: targetQty } : item
  );

  return { items: updated, notice };
}

function removeItem(rawCookie, variantIdInput) {
  const items = parseCookie(rawCookie);
  const variantId = parsePositiveInt(variantIdInput);
  if (!variantId) {
    return { items, error: 'invalidVariant' };
  }

  const filtered = items.filter((item) => item.variantId !== variantId);
  const removed = filtered.length !== items.length;
  return {
    items: filtered,
    notice: removed ? 'removed' : null
  };
}

async function getCartView(rawCookie) {
  const cookieItems = parseCookie(rawCookie);
  if (cookieItems.length === 0) {
    return {
      items: [],
      totalItems: 0,
      subtotal: 0,
      shipping: 0,
      total: 0,
      adjusted: false,
      sanitizedCookieItems: []
    };
  }

  const ids = cookieItems.map((item) => item.variantId);
  const variants = await ProductVariant.findAll({
    where: { id: ids, active: true },
    include: [
      { model: Product, as: 'product', where: { active: true } },
      { model: Inventory, as: 'inventory', required: false }
    ]
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const viewItems = [];
  const sanitizedCookieItems = [];
  let adjusted = false;

  for (const cookieItem of cookieItems) {
    const variant = variantMap.get(cookieItem.variantId);
    if (!variant || !variant.product) {
      adjusted = true;
      continue;
    }

    const available = computeAvailable(variant);
    if (available <= 0) {
      adjusted = true;
      continue;
    }

    let quantity = cookieItem.quantity;
    if (quantity > available) {
      quantity = available;
      adjusted = true;
    }

    const unitPrice = Number(variant.product.price);
    const subtotal = Number((unitPrice * quantity).toFixed(2));

    sanitizedCookieItems.push({ variantId: variant.id, quantity });
    viewItems.push({
      variantId: variant.id,
      productId: variant.product.id,
      name: variant.product.name,
      brand: variant.product.brand,
      categoryName: nameById(variant.product.category_id),
      categoryKey: keyById(variant.product.category_id),
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      unitPrice,
      quantity,
      available,
      subtotal
    });
  }

  const totalItems = viewItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = Number(
    viewItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
  );
  const shipping = 0;
  const total = Number((subtotal + shipping).toFixed(2));

  return {
    items: viewItems,
    totalItems,
    subtotal,
    shipping,
    total,
    adjusted,
    sanitizedCookieItems
  };
}

module.exports = {
  CART_COOKIE,
  parseCookie,
  countCookieItems,
  writeCartCookie,
  addItem,
  updateItem,
  removeItem,
  getCartView
};
