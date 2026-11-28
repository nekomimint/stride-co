/* global afterEach */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const config = require('config');
const bcrypt = require('bcrypt');
const app = require('../app');
const { User, Role } = require('../models/relationals');

jest.setTimeout(30000);

function extractAccessTokenCookie(res) {
  const setCookie = res.headers['set-cookie'] || [];
  return setCookie.find((c) => c.startsWith('access_token='));
}

function buildValidToken({ sub = '1', role = 'admin' } = {}) {
  return jwt.sign({ sub, role }, config.get('auth.jwtSecret'), {
    expiresIn: config.get('auth.jwtExpires'),
    issuer: config.get('auth.jwtIssuer'),
    audience: config.get('auth.jwtAudience'),
    algorithm: 'HS256'
  });
}

function buildRolesMock(roleName = 'admin', permissionKeys = ['products:read:any']) {
  return [
    {
      toJSON: () => ({
        name: roleName,
        permissions: permissionKeys.map((key) => ({ key }))
      })
    }
  ];
}

describe('Suite F1: Autenticación Web SSR (GET/POST /login, POST /logout)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /login sin sesión devuelve 200 y renderiza el formulario', async () => {
    const res = await request(app).get('/login');

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('action="/login"');
    expect(res.text).toContain('name="email"');
    expect(res.text).toContain('name="password"');
  });

  test('GET /login con cookie access_token válida redirige 302 a /admin', async () => {
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 1,
      email: 'admin@stride.com',
      active: true,
      role: { name: 'admin' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(buildRolesMock('admin'));

    const token = buildValidToken({ sub: '1', role: 'admin' });
    const res = await request(app)
      .get('/login')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/admin');
  });

  test('POST /login devuelve 400 sin cookie ante validación fallida', async () => {
    const findOneSpy = jest.spyOn(User, 'findOne');

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'correo-invalido', password: '' });

    expect(res.statusCode).toBe(400);
    expect(extractAccessTokenCookie(res)).toBeUndefined();
    expect(findOneSpy).not.toHaveBeenCalled();
  });

  test('POST /login devuelve 400 sin cookie si el usuario no existe', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue(null);

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'inexistente@stride.com', password: 'Password123!' });

    expect(res.statusCode).toBe(400);
    expect(extractAccessTokenCookie(res)).toBeUndefined();
  });

  test('POST /login devuelve 400 sin cookie si la contraseña es incorrecta', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue({
      id: 1,
      email: 'admin@stride.com',
      password: 'hashed_password',
      active: true,
      role: { id: 1, name: 'admin' }
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'admin@stride.com', password: 'wrong-password' });

    expect(res.statusCode).toBe(400);
    expect(extractAccessTokenCookie(res)).toBeUndefined();
  });

  test('POST /login devuelve 400 sin cookie si el usuario está inactivo', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue({
      id: 2,
      email: 'inactivo@stride.com',
      password: 'hashed_password',
      active: false,
      role: { id: 1, name: 'admin' }
    });
    const compareSpy = jest.spyOn(bcrypt, 'compare');

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'inactivo@stride.com', password: 'Password123!' });

    expect(res.statusCode).toBe(400);
    expect(extractAccessTokenCookie(res)).toBeUndefined();
    expect(compareSpy).not.toHaveBeenCalled();
  });

  test('POST /login con credenciales válidas emite cookie access_token (HttpOnly, SameSite=Lax) y redirige 302', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue({
      id: 1,
      email: 'jesus@gmail.com',
      password: 'hashed_password',
      active: true,
      role: { id: 1, name: 'admin' }
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'jesus@gmail.com', password: 'admin123' });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/admin');

    const cookieHeader = extractAccessTokenCookie(res);
    expect(cookieHeader).toBeDefined();
    expect(cookieHeader).toMatch(/HttpOnly/i);
    expect(cookieHeader).toMatch(/SameSite=Lax/i);

    const tokenValue = cookieHeader.split(';')[0].split('=')[1];
    const decoded = jwt.verify(tokenValue, config.get('auth.jwtSecret'), {
      algorithms: ['HS256']
    });
    expect(decoded.sub).toBe('1');
    expect(decoded.role).toBe('admin');
  });

  test('POST /logout limpia la cookie access_token y redirige 302 a /', async () => {
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 1,
      email: 'admin@stride.com',
      active: true,
      role: { name: 'admin' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(buildRolesMock('admin'));

    const token = buildValidToken({ sub: '1', role: 'admin' });
    const res = await request(app)
      .post('/logout')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/');

    const cookieHeader = extractAccessTokenCookie(res);
    expect(cookieHeader).toBeDefined();
    expect(cookieHeader).toMatch(/^access_token=;/);
  });
});
