/* global afterEach, console */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const config = require('config');
const app = require('../app');
const { Product, Inventory, User, Role } = require('../models/relationals');
const { Order, Customer } = require('../models/documents');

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

function buildRolesMock(roleName, permissionKeys) {
  return [
    {
      toJSON: () => ({
        name: roleName,
        permissions: permissionKeys.map((key) => ({ key }))
      })
    }
  ];
}

function mockPgDashboardData() {
  jest.spyOn(Product, 'count')
    .mockResolvedValueOnce(15)
    .mockResolvedValueOnce(12);
  jest.spyOn(User, 'count').mockResolvedValue(4);
  jest.spyOn(Inventory, 'findAll').mockResolvedValue([
    {
      stock: 5,
      reserved: 2,
      variant: {
        sku: 'STR-LOW-01',
        size: '27',
        color: 'Negro',
        product: { name: 'Stride Air Low' }
      }
    },
    {
      stock: 25,
      reserved: 3,
      variant: {
        sku: 'STR-OK-02',
        size: '28',
        color: 'Blanco',
        product: { name: 'Stride Cloud' }
      }
    }
  ]);
}

function mockMongoDashboardData({
  totalCustomers = 8,
  ordersForRevenue = [{ totals: { total: 1200 } }, { totals: { total: 800 } }],
  recentOrders = [
    {
      _id: '650c1f1e1c9d4400000000ab',
      customerId: { name: 'Sofía Rivero', email: 'sofia@stride.com' },
      createdAt: new Date('2026-11-20T12:00:00Z'),
      totals: { total: 1200 }
    }
  ]
} = {}) {
  jest.spyOn(Customer, 'countDocuments').mockResolvedValue(totalCustomers);
  jest.spyOn(Order, 'find')
    .mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(ordersForRevenue)
      })
    })
    .mockReturnValueOnce({
      populate: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(recentOrders)
          })
        })
      })
    });
}

describe('Suite F7: Dashboard Administrativo SSR (GET /admin)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /admin sin cookie redirige 302 a /login?returnTo=%2Fadmin', async () => {
    const res = await request(app).get('/admin');

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/login?returnTo=%2Fadmin');
  });

  test('GET /admin con JWT inválido redirige 302 a /login?returnTo=%2Fadmin y limpia la cookie', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .get('/admin')
      .set('Cookie', ['access_token=jwt-invalido']);

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/login?returnTo=%2Fadmin');

    const cookieHeader = extractAccessTokenCookie(res);
    expect(cookieHeader).toBeDefined();
    expect(cookieHeader).toMatch(/^access_token=;/);
  });

  test('GET /admin devuelve 200 con métricas combinadas de PG y MongoDB para rol admin', async () => {
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 1,
      email: 'admin@stride.com',
      active: true,
      role: { name: 'admin' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(
      buildRolesMock('admin', [
        'products:read:any',
        'orders:read:any',
        'customers:read:any',
        'users:read:any',
        'roles:read:any'
      ])
    );

    mockPgDashboardData();
    mockMongoDashboardData();

    const token = buildValidToken({ sub: '1', role: 'admin' });
    const res = await request(app)
      .get('/admin')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('12 / 15');
    expect(res.text).toContain('2,000.00');
    expect(res.text).toContain('8');
    expect(res.text).toContain('STR-LOW-01');
    expect(res.text).toContain('Stride Air Low');
    expect(res.text).not.toContain('STR-OK-02');
    expect(res.text).toContain('Sofía Rivero');
    expect(res.text).toContain('#0000AB');
    expect(res.text).toContain('href="/admin/products"');
    expect(res.text).toContain('href="/admin/orders"');
    expect(res.text).toContain('href="/admin/customers"');
    expect(res.text).toContain('href="/admin/users"');
    expect(res.text).toContain('href="/admin/roles"');
  });

  test('GET /admin devuelve 403 si el rol (user) no tiene permiso orders:read:any', async () => {
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 3,
      email: 'sofia@stride.com',
      active: true,
      role: { name: 'user' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(
      buildRolesMock('user', [
        'products:read:any',
        'orders:read:own',
        'users:read:own',
        'customers:read:own'
      ])
    );

    const token = buildValidToken({ sub: '3', role: 'user' });
    const res = await request(app)
      .get('/admin')
      .set('Accept', 'text/html')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(403);
  });

  test('GET /admin oculta rutas sin permiso en el sidebar (can()) para rol con acceso parcial', async () => {
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 2,
      email: 'ventas@stride.com',
      active: true,
      role: { name: 'sales' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(
      buildRolesMock('sales', [
        'products:read:any',
        'orders:read:any'
      ])
    );

    mockPgDashboardData();
    mockMongoDashboardData();

    const token = buildValidToken({ sub: '2', role: 'sales' });
    const res = await request(app)
      .get('/admin')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('href="/admin"');
    expect(res.text).toContain('href="/admin/products"');
    expect(res.text).toContain('href="/admin/orders"');
    expect(res.text).not.toContain('href="/admin/customers"');
    expect(res.text).not.toContain('href="/admin/users"');
    expect(res.text).not.toContain('href="/admin/roles"');
  });

  test('GET /admin responde 200 aunque falle la consulta de MongoDB', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(User, 'findByPk').mockResolvedValue({
      id: 1,
      email: 'admin@stride.com',
      active: true,
      role: { name: 'admin' }
    });
    jest.spyOn(Role, 'findAll').mockResolvedValue(
      buildRolesMock('admin', ['products:read:any', 'orders:read:any'])
    );

    mockPgDashboardData();

    const mongoErr = new Error('MongoDB connection refused');
    jest.spyOn(Customer, 'countDocuments').mockRejectedValue(mongoErr);
    jest.spyOn(Order, 'find')
      .mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockRejectedValue(mongoErr)
        })
      })
      .mockReturnValueOnce({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              lean: jest.fn().mockRejectedValue(mongoErr)
            })
          })
        })
      });

    const token = buildValidToken({ sub: '1', role: 'admin' });
    const res = await request(app)
      .get('/admin')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('12 / 15');
    expect(res.text).toContain('$0.00');
    expect(res.text).toContain('STR-LOW-01');
  });
});
