/* global afterEach */
const request = require('supertest');
const { Op } = require('sequelize');
const app = require('../app');
const Product = require('../models/relationals/Product');

jest.setTimeout(30000);

function buildProductMock({
  id = 1,
  name = 'Stride Air Pulse',
  brand = 'Stride-Co',
  description = 'Tenis ligeros para uso diario.',
  price = '1899.00',
  category_id = 1,
  active = true
} = {}) {
  const plain = {
    id,
    name,
    brand,
    description,
    price,
    category_id,
    active
  };
  return {
    ...plain,
    get: () => plain
  };
}

describe('Suite F2: Inicio y Catálogo Web SSR (GET /, GET /products)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET / responde 200 HTML y renderiza los productos activos destacados', async () => {
    const findAllSpy = jest.spyOn(Product, 'findAll').mockResolvedValue([
      buildProductMock({ id: 1, name: 'Stride Air Pulse', category_id: 1, price: '1899.00' }),
      buildProductMock({ id: 2, name: 'Stride Velocity Pro', category_id: 2, price: '2299.00' })
    ]);

    const res = await request(app).get('/');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(findAllSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { active: true },
        limit: 4
      })
    );
    expect(res.text).toContain('Stride Air Pulse');
    expect(res.text).toContain('Stride Velocity Pro');
    expect(res.text).toContain('href="/products/1"');
    expect(res.text).toContain('href="/products/2"');
  });

  test('GET /products responde 200 listando los productos activos', async () => {
    jest.spyOn(Product, 'count').mockResolvedValue(2);
    jest.spyOn(Product, 'findAll').mockResolvedValue([
      buildProductMock({ id: 1, name: 'Stride Urban Classic', category_id: 1 }),
      buildProductMock({ id: 3, name: 'Stride Force Train', category_id: 3 })
    ]);

    const res = await request(app).get('/products');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(res.text).toContain('Stride Urban Classic');
    expect(res.text).toContain('Stride Force Train');
  });

  test('GET /products muestra estado vacío traducido cuando no hay resultados', async () => {
    jest.spyOn(Product, 'count').mockResolvedValue(0);
    jest.spyOn(Product, 'findAll').mockResolvedValue([]);

    const resEs = await request(app).get('/products?lang=es');

    expect(resEs.statusCode).toBe(200);
    expect(resEs.text).toContain('No se encontraron productos.');

    const resEn = await request(app).get('/products?lang=en');

    expect(resEn.statusCode).toBe(200);
    expect(resEn.text).toContain('No products found.');
  });

  test('GET /products?q=...&category=...&page=... aplica búsqueda, categoría y paginación en el HTML', async () => {
    const countSpy = jest.spyOn(Product, 'count').mockResolvedValue(10);
    const findAllSpy = jest.spyOn(Product, 'findAll').mockResolvedValue([
      buildProductMock({
        id: 9,
        name: 'Stride Air Runner',
        category_id: 2,
        price: '2199.00'
      })
    ]);

    const res = await request(app).get('/products?q=Air&category=Running&page=2');

    expect(res.statusCode).toBe(200);
    expect(countSpy).toHaveBeenCalledWith({
      where: {
        active: true,
        name: { [Op.iLike]: '%Air%' },
        category_id: 2
      }
    });
    expect(findAllSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          active: true,
          name: { [Op.iLike]: '%Air%' },
          category_id: 2
        },
        limit: 8,
        offset: 8
      })
    );

    expect(res.text).toContain('Stride Air Runner');
    expect(res.text).toContain('value="Air"');
    expect(res.text).toMatch(/<option value="Running" selected/);
    expect(res.text).toContain('class="pagination');
    expect(res.text).toContain('/products?q=Air&amp;category=Running&amp;page=1');
    expect(res.text).toContain('/products?q=Air&amp;category=Running&amp;page=2');
  });

  test('GET /products?lang=es y ?lang=en renderizan los textos traducidos', async () => {
    jest.spyOn(Product, 'count').mockResolvedValue(1);
    jest.spyOn(Product, 'findAll').mockResolvedValue([
      buildProductMock({ id: 1, name: 'Stride Air Pulse', category_id: 1 })
    ]);

    const resEs = await request(app).get('/products?lang=es');

    expect(resEs.statusCode).toBe(200);
    expect(resEs.text).toContain('Todos los productos');
    expect(resEs.text).toContain('Todas las categorías');
    expect(resEs.text).toContain('Buscar producto...');
    expect(resEs.text).toContain('Urbanos');
    expect(resEs.text).toContain('Buscar');

    const resEn = await request(app).get('/products?lang=en');

    expect(resEn.statusCode).toBe(200);
    expect(resEn.text).toContain('All products');
    expect(resEn.text).toContain('All categories');
    expect(resEn.text).toContain('Search product...');
    expect(resEn.text).toContain('Urban');
    expect(resEn.text).toContain('Search');
  });
});
