/* global afterEach */
const request = require('supertest');
const app = require('../app');
const Product = require('../models/relationals/Product');

jest.setTimeout(30000);

function buildProductDetailMock({
  id = 5,
  name = 'Stride Air Pulse',
  brand = 'Stride-Co',
  description = 'Amortiguación ligera y suela reactiva para uso diario.',
  price = '1899.00',
  category_id = 1,
  active = true,
  variants = [
    {
      id: 101,
      sku: 'STR-AIR-27',
      size: '27',
      color: 'Negro',
      inventory: { stock: 9, reserved: 2 }
    },
    {
      id: 102,
      sku: 'STR-AIR-28',
      size: '28',
      color: 'Blanco',
      inventory: { stock: 3, reserved: 3 }
    }
  ]
} = {}) {
  const plain = {
    id,
    name,
    brand,
    description,
    price,
    category_id,
    active,
    variants
  };
  return {
    ...plain,
    get: () => plain
  };
}

describe('Suite F3: Detalle de Producto Web SSR (GET /products/:id)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /products/:id responde 200 HTML con <title> propio, variantes y disponibilidad (stock - reserved)', async () => {
    const findOneSpy = jest.spyOn(Product, 'findOne').mockResolvedValue(
      buildProductDetailMock({
        id: 5,
        name: 'Stride Air Pulse',
        variants: [
          {
            id: 101,
            sku: 'STR-AIR-27',
            size: '27',
            color: 'Negro',
            inventory: { stock: 9, reserved: 2 }
          },
          {
            id: 102,
            sku: 'STR-AIR-28',
            size: '28',
            color: 'Blanco',
            inventory: { stock: 3, reserved: 3 }
          }
        ]
      })
    );

    const res = await request(app).get('/products/5');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(findOneSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: '5', active: true }
      })
    );
    expect(res.text).toContain('<title>Stride Air Pulse | Stride-Co</title>');
    expect(res.text).toContain('Stride Air Pulse');
    expect(res.text).toContain('Size 27 · Negro — Available: 7');
    expect(res.text).toContain('Size 28 · Blanco — Available: 0');
    expect(res.text).toMatch(/<option value="102" disabled/);
  });

  test('GET /products/:id responde 404 con vista errors/404.pug si el producto no existe o está inactivo', async () => {
    const findOneSpy = jest.spyOn(Product, 'findOne').mockResolvedValue(null);

    const resNotFound = await request(app)
      .get('/products/999')
      .set('Accept', 'text/html');

    expect(resNotFound.statusCode).toBe(404);
    expect(resNotFound.headers['content-type']).toMatch(/text\/html/i);
    expect(resNotFound.text).toContain('404');
    expect(resNotFound.text).toContain('Not found');
    expect(resNotFound.text).toContain('Back to home');

    const resInactive = await request(app)
      .get('/products/7?lang=es')
      .set('Accept', 'text/html');

    expect(findOneSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { id: '7', active: true }
      })
    );
    expect(resInactive.statusCode).toBe(404);
    expect(resInactive.headers['content-type']).toMatch(/text\/html/i);
    expect(resInactive.text).toContain('404');
    expect(resInactive.text).toContain('No encontrado');
    expect(resInactive.text).toContain('Volver al inicio');
  });

  test('GET /products/:id con id no numérico responde 404 sin consultar Sequelize', async () => {
    const findOneSpy = jest.spyOn(Product, 'findOne');

    const res = await request(app)
      .get('/products/abc')
      .set('Accept', 'text/html');

    expect(res.statusCode).toBe(404);
    expect(res.text).toContain('404');
    expect(findOneSpy).not.toHaveBeenCalled();
  });

  test('GET /products/:id?lang=es y ?lang=en muestran textos y etiquetas traducidos', async () => {
    jest.spyOn(Product, 'findOne').mockResolvedValue(
      buildProductDetailMock({
        id: 5,
        name: 'Stride Air Pulse',
        variants: [
          {
            id: 101,
            sku: 'STR-AIR-27',
            size: '27',
            color: 'Negro',
            inventory: { stock: 6, reserved: 1 }
          }
        ]
      })
    );

    const resEs = await request(app).get('/products/5?lang=es');

    expect(resEs.statusCode).toBe(200);
    expect(resEs.text).toContain('Volver al catálogo');
    expect(resEs.text).toContain('Seleccionar variante (talla y color)');
    expect(resEs.text).toContain('Talla 27 · Negro — Disponibles: 5');
    expect(resEs.text).toContain('Agregar a la bolsa');
    expect(resEs.text).toContain('Envío nacional · Compra de demostración');

    const resEn = await request(app).get('/products/5?lang=en');

    expect(resEn.statusCode).toBe(200);
    expect(resEn.text).toContain('Back to catalog');
    expect(resEn.text).toContain('Select variant (size and color)');
    expect(resEn.text).toContain('Size 27 · Negro — Available: 5');
    expect(resEn.text).toContain('Add to bag');
    expect(resEn.text).toContain('Nationwide shipping · Demo purchase');
  });
});
