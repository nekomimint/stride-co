/* global afterEach */
const request = require('supertest');
const app = require('../app');
const ProductVariant = require('../models/relationals/ProductVariant');
const cartService = require('../services/cart.service');

jest.setTimeout(30000);

function buildVariantMock({ id = 10, stock = 5, reserved = 1, price = '1899.00' } = {}) {
  return {
    id,
    sku: 'STR-AIR-42',
    size: '27',
    color: 'Negro',
    active: true,
    product: {
      id: 3,
      category_id: 1,
      name: 'Stride Air Pulse',
      brand: 'Stride-Co',
      price,
      active: true
    },
    inventory: {
      stock,
      reserved
    }
  };
}

function extractCartCookie(res) {
  const setCookie = res.headers['set-cookie'] || [];
  return setCookie.find((c) => c.startsWith(`${cartService.CART_COOKIE}=`));
}

describe('Suite Web del Carrito (SSR + Cookies)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /cart sin cookie renderiza estado vacío (200)', async () => {
    const res = await request(app).get('/cart?lang=es');

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Tu carrito está vacío');
  });

  test('GET /cart con cookie corrupta no falla con 500 y muestra carrito vacío (200)', async () => {
    const res = await request(app)
      .get('/cart')
      .set('Cookie', ['lang=es', `${cartService.CART_COOKIE}=esto-no-es-json`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Tu carrito está vacío');
  });

  test('POST /cart/items agrega variante a la cookie y redirige a /cart', async () => {
    jest.spyOn(ProductVariant, 'findOne').mockResolvedValue(buildVariantMock({ id: 10, stock: 5, reserved: 1 }));

    const res = await request(app)
      .post('/cart/items')
      .type('form')
      .send({ variantId: '10', quantity: '2' });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/cart?notice=added');

    const cookieHeader = extractCartCookie(res);
    expect(cookieHeader).toBeDefined();
    const rawValue = decodeURIComponent(cookieHeader.split(';')[0].split('=')[1]);
    expect(JSON.parse(rawValue)).toEqual([{ variantId: 10, quantity: 2 }]);
  });

  test('GET /cart con cookie válida renderiza los paneles de artículos y resumen (200)', async () => {
    jest.spyOn(ProductVariant, 'findAll').mockResolvedValue([buildVariantMock({ id: 10, stock: 5, reserved: 1, price: '1500.00' })]);

    const cookieValue = encodeURIComponent(JSON.stringify([{ variantId: 10, quantity: 2 }]));
    const res = await request(app)
      .get('/cart')
      .set('Cookie', ['lang=es', `${cartService.CART_COOKIE}=${cookieValue}`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Productos en tu carrito');
    expect(res.text).toContain('Resumen del pedido');
    expect(res.text).toContain('Stride Air Pulse');
    expect(res.text).toContain('STR-AIR-42');
  });

  test('POST /cart/items/:variantId actualiza la cantidad en la cookie', async () => {
    jest.spyOn(ProductVariant, 'findOne').mockResolvedValue(buildVariantMock({ id: 10, stock: 5, reserved: 1 }));

    const cookieValue = encodeURIComponent(JSON.stringify([{ variantId: 10, quantity: 1 }]));
    const res = await request(app)
      .post('/cart/items/10')
      .set('Cookie', [`${cartService.CART_COOKIE}=${cookieValue}`])
      .type('form')
      .send({ quantity: '3' });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/cart?notice=updated');

    const cookieHeader = extractCartCookie(res);
    const rawValue = decodeURIComponent(cookieHeader.split(';')[0].split('=')[1]);
    expect(JSON.parse(rawValue)).toEqual([{ variantId: 10, quantity: 3 }]);
  });

  test('POST /cart/items/:variantId/delete elimina la variante de la cookie', async () => {
    const cookieValue = encodeURIComponent(
      JSON.stringify([
        { variantId: 10, quantity: 2 },
        { variantId: 11, quantity: 1 }
      ])
    );

    const res = await request(app)
      .post('/cart/items/10/delete')
      .set('Cookie', [`${cartService.CART_COOKIE}=${cookieValue}`]);

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/cart?notice=removed');

    const cookieHeader = extractCartCookie(res);
    const rawValue = decodeURIComponent(cookieHeader.split(';')[0].split('=')[1]);
    expect(JSON.parse(rawValue)).toEqual([{ variantId: 11, quantity: 1 }]);
  });
});
