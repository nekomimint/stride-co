/* global beforeAll, afterAll, process */
const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('./helpers');
const connectMongo = require('../../config/mongoose');
const { sequelize } = require('../../models/relationals');

jest.setTimeout(30000);

describe('Flujo Web SSR E2E (POST /login -> Página protegida -> POST /logout -> Redirección a /login)', () => {
  const target = process.env.E2E_BASE_URL || app;
  const adminCredentials = {
    email: process.env.ADMIN_EMAIL || 'jesus@gmail.com',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  };

  let agent;

  beforeAll(async () => {
    if (!process.env.E2E_BASE_URL && mongoose.connection.readyState === 0) {
      await connectMongo();
    }
    agent = request.agent(target);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    if (sequelize && typeof sequelize.close === 'function') {
      await sequelize.close();
    }
  });

  test('1. Acceder a una página protegida (/admin) sin sesión redirige a /login', async () => {
    const res = await agent.get('/admin');

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/login?returnTo=%2Fadmin');
  });

  test('2. POST /login con credenciales reales autentica al usuario, guarda la cookie en el agente y redirige a /admin', async () => {
    const res = await agent
      .post('/login')
      .type('form')
      .send(adminCredentials);

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/admin');

    const setCookie = res.headers['set-cookie'] || [];
    const accessCookie = setCookie.find((cookie) => cookie.startsWith('access_token='));
    expect(accessCookie).toBeDefined();
    expect(accessCookie).toMatch(/HttpOnly/i);
    expect(accessCookie).toMatch(/SameSite=Lax/i);
  });

  test('3. Abrir página protegida (/admin) conservando las cookies del agente responde 200 OK', async () => {
    const res = await agent
      .get('/admin')
      .set('Accept', 'text/html');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(res.text).toContain(adminCredentials.email);
    expect(res.text).toContain('action="/logout"');
  });

  test('4. Abrir página protegida con RBAC (/admin/products) usando el mismo agente responde 200 OK', async () => {
    const res = await agent
      .get('/admin/products')
      .set('Accept', 'text/html');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(res.text).toContain(adminCredentials.email);
    expect(res.text).toContain('/admin/products');
  });

  test('5. POST /logout cierra la sesión, limpia la cookie access_token y redirige a /', async () => {
    const res = await agent.post('/logout');

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/');

    const setCookie = res.headers['set-cookie'] || [];
    const clearedCookie = setCookie.find((cookie) => cookie.startsWith('access_token='));
    expect(clearedCookie).toBeDefined();
    expect(clearedCookie).toMatch(/^access_token=;/);
  });

  test('6. Después de cerrar sesión, las páginas protegidas vuelven a redirigir a /login', async () => {
    const adminRes = await agent.get('/admin');

    expect(adminRes.statusCode).toBe(302);
    expect(adminRes.headers.location).toBe('/login?returnTo=%2Fadmin');

    const productsRes = await agent.get('/admin/products');

    expect(productsRes.statusCode).toBe(302);
    expect(productsRes.headers.location).toBe('/login?returnTo=%2Fadmin%2Fproducts');

    const loginRes = await agent
      .get(adminRes.headers.location)
      .set('Accept', 'text/html');

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.text).toContain('action="/login"');
    expect(loginRes.text).toContain('name="email"');
    expect(loginRes.text).toContain('name="password"');
  });
});
