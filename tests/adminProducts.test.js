/* global describe, test, expect, jest, afterEach, beforeEach */
const mockBuildAccessControl = jest.fn();

jest.mock('../config/rbac', () => ({
  buildAccessControl: (...args) => mockBuildAccessControl(...args)
}));

const request = require('supertest');
const app = require('../app');
const { User } = require('../models/relationals');
const productService = require('../services/product.service');
const { signToken } = require('../services/auth.service');

jest.setTimeout(30000);

function buildMockAc(grantedMap = {}) {
  return {
    can: () => ({
      readAny: (resource) => ({ granted: Boolean(grantedMap[`${resource}:read`]) }),
      createAny: (resource) => ({ granted: Boolean(grantedMap[`${resource}:create`]) }),
      updateAny: (resource) => ({ granted: Boolean(grantedMap[`${resource}:update`]) }),
      deleteAny: (resource) => ({ granted: Boolean(grantedMap[`${resource}:delete`]) })
    })
  };
}

function setupAuth({ roleName = 'admin', permissions = {} } = {}) {
  const user = {
    id: roleName === 'admin' ? 1 : 2,
    email: `${roleName}@stride.com`,
    active: true,
    role: { id: roleName === 'admin' ? 1 : 2, name: roleName }
  };

  jest.spyOn(User, 'findByPk').mockResolvedValue(user);
  mockBuildAccessControl.mockResolvedValue(buildMockAc(permissions));
  return signToken(user);
}

describe('Suite Web de Administración de Productos (F8 - /admin/products + RBAC + PRG)', () => {
  beforeEach(() => {
    mockBuildAccessControl.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // --- Protección y RBAC ---
  test('GET /admin/products sin cookie redirige a /login (302)', async () => {
    const res = await request(app).get('/admin/products');

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain('/login');
  });

  test('Usuario sin permisos de productos recibe 403 al intentar acceder o mutar /admin/products', async () => {
    const token = setupAuth({
      roleName: 'user',
      permissions: { 'products:read': false, 'products:create': false, 'products:delete': false }
    });

    const getRes = await request(app)
      .get('/admin/products/new')
      .set('Cookie', [`access_token=${token}`]);
    expect(getRes.statusCode).toBe(403);

    const postRes = await request(app)
      .post('/admin/products')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({ name: 'Test', brand: 'Stride-Co', category_id: '1', price: '1000' });
    expect(postRes.statusCode).toBe(403);

    const delRes = await request(app)
      .post('/admin/products/1/delete')
      .set('Cookie', [`access_token=${token}`]);
    expect(delRes.statusCode).toBe(403);
  });

  // --- Listado y formularios GET ---
  test('GET /admin/products con permiso read responde 200 con productos e idioma es/en', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: {
        'products:read': true,
        'products:create': true,
        'products:update': true,
        'products:delete': true
      }
    });

    jest.spyOn(productService, 'listAll').mockResolvedValue([
      {
        id: 10,
        name: 'Stride Velocity X',
        brand: 'Stride-Co',
        category_id: 1,
        price: 2199,
        active: true,
        variantsCount: 3
      }
    ]);

    const resEs = await request(app)
      .get('/admin/products?lang=es')
      .set('Cookie', [`access_token=${token}`]);

    expect(resEs.statusCode).toBe(200);
    expect(resEs.headers['content-type']).toContain('text/html');
    expect(resEs.text).toContain('Stride Velocity X');
    expect(resEs.text).toContain('lang="es"');

    const resEn = await request(app)
      .get('/admin/products?lang=en')
      .set('Cookie', [`access_token=${token}`]);

    expect(resEn.statusCode).toBe(200);
    expect(resEn.text).toContain('Stride Velocity X');
    expect(resEn.text).toContain('lang="en"');
  });

  test('GET /admin/products/new responde 200 con el formulario vacío', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:create': true }
    });

    const res = await request(app)
      .get('/admin/products/new?lang=es')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('action="/admin/products"');
    expect(res.text).toContain('name="name"');
    expect(res.text).toContain('name="price"');
  });

  test('GET /admin/products/:id/edit responde 200 con datos precargados y 404 si no existe', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:update': true }
    });

    jest.spyOn(productService, 'findForEdit')
      .mockResolvedValueOnce({
        id: 7,
        name: 'Stride Cloud',
        brand: 'Stride-Co',
        category_id: 1,
        price: 1750,
        description: 'Ligero para diario',
        active: true
      })
      .mockResolvedValueOnce(null);

    const okRes = await request(app)
      .get('/admin/products/7/edit')
      .set('Cookie', [`access_token=${token}`]);

    expect(okRes.statusCode).toBe(200);
    expect(okRes.text).toContain('Stride Cloud');
    expect(okRes.text).toContain('action="/admin/products/7"');

    const notFoundRes = await request(app)
      .get('/admin/products/999/edit')
      .set('Cookie', [`access_token=${token}`]);

    expect(notFoundRes.statusCode).toBe(404);
  });

  // --- Creación PRG y Validación (POST /admin/products) ---
  test('POST /admin/products con datos inválidos devuelve 400 conservando valores capturados', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:create': true }
    });
    const createSpy = jest.spyOn(productService, 'create');

    const res = await request(app)
      .post('/admin/products?lang=es')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({
        name: '',
        brand: 'MarcaCapturada',
        category_id: '1',
        price: '-50',
        description: 'Texto conservado'
      });

    expect(res.statusCode).toBe(400);
    expect(createSpy).not.toHaveBeenCalled();
    expect(res.text).toContain('MarcaCapturada');
    expect(res.text).toContain('Texto conservado');
  });

  test('POST /admin/products con datos válidos crea el producto y redirige 302 (PRG)', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:create': true }
    });
    const createSpy = jest.spyOn(productService, 'create').mockResolvedValue({ id: 15 });

    const res = await request(app)
      .post('/admin/products')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({
        name: 'Stride Nitro',
        brand: 'Stride-Co',
        category_id: '1',
        price: '1999',
        description: 'Calzado de entrenamiento',
        active: 'on'
      });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/admin/products');
    expect(createSpy).toHaveBeenCalledWith({
      name: 'Stride Nitro',
      brand: 'Stride-Co',
      category_id: 1,
      price: 1999,
      description: 'Calzado de entrenamiento',
      active: true
    });
  });

  // --- Actualización PRG y Validación (POST /admin/products/:id) ---
  test('POST /admin/products/:id actualiza producto válido (302), valida 400 y retorna 404 si no existe', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:update': true }
    });

    jest.spyOn(productService, 'findForEdit')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 7, name: 'Old' })
      .mockResolvedValueOnce({ id: 7, name: 'Old' });

    const updateSpy = jest.spyOn(productService, 'update').mockResolvedValue([1]);

    // 1) Inexistente -> 404
    const notFoundRes = await request(app)
      .post('/admin/products/999')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({ name: 'Nuevo', brand: 'Stride-Co', category_id: '1', price: '1200' });
    expect(notFoundRes.statusCode).toBe(404);

    // 2) Inválido -> 400
    const invalidRes = await request(app)
      .post('/admin/products/7')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({ name: '', brand: 'Stride-Co', category_id: '1', price: '0' });
    expect(invalidRes.statusCode).toBe(400);
    expect(updateSpy).not.toHaveBeenCalled();

    // 3) Válido -> 302 PRG
    const okRes = await request(app)
      .post('/admin/products/7')
      .set('Cookie', [`access_token=${token}`])
      .type('form')
      .send({
        name: 'Stride Cloud V2',
        brand: 'Stride-Co',
        category_id: '1',
        price: '1850',
        description: 'Actualizado'
      });
    expect(okRes.statusCode).toBe(302);
    expect(okRes.headers.location).toBe('/admin/products');
    expect(updateSpy).toHaveBeenCalledWith(7, {
      name: 'Stride Cloud V2',
      brand: 'Stride-Co',
      category_id: 1,
      price: 1850,
      description: 'Actualizado',
      active: false
    });
  });

  // --- Eliminación (POST /admin/products/:id/delete) ---
  test('POST /admin/products/:id/delete maneja eliminación (302), producto con variantes (302) y 404', async () => {
    const token = setupAuth({
      roleName: 'admin',
      permissions: { 'products:delete': true }
    });

    jest.spyOn(productService, 'removeIfNoVariants')
      .mockResolvedValueOnce('notFound')
      .mockResolvedValueOnce('hasVariants')
      .mockResolvedValueOnce('deleted');

    const notFoundRes = await request(app)
      .post('/admin/products/999/delete')
      .set('Cookie', [`access_token=${token}`]);
    expect(notFoundRes.statusCode).toBe(404);

    const hasVariantsRes = await request(app)
      .post('/admin/products/7/delete')
      .set('Cookie', [`access_token=${token}`]);
    expect(hasVariantsRes.statusCode).toBe(302);
    expect(hasVariantsRes.headers.location).toBe('/admin/products');

    const deletedRes = await request(app)
      .post('/admin/products/8/delete')
      .set('Cookie', [`access_token=${token}`]);
    expect(deletedRes.statusCode).toBe(302);
    expect(deletedRes.headers.location).toBe('/admin/products');
  });
});