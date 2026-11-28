const { Product, ProductVariant, Inventory, User } = require('../../models/relationals');
const { Order, Customer } = require('../../models/documents');

async function showDashboard(req, res, next) {
  try {
    const [
      totalProducts,
      activeProducts,
      totalUsers,
      inventories,
      mongoData
    ] = await Promise.all([
      Product.count(),
      Product.count({ where: { active: true } }),
      User.count({ where: { active: true } }),
      Inventory.findAll({
        include: [
          {
            model: ProductVariant,
            as: 'variant',
            include: [{ model: Product, as: 'product' }]
          }
        ]
      }),
      Promise.all([
        Customer.countDocuments(),
        Order.find().select('totals').lean(),
        Order.find()
          .populate('customerId', 'name email')
          .sort({ createdAt: -1 })
          .limit(6)
          .lean()
      ]).catch((mongoErr) => {
        console.warn('[Dashboard MongoDB warning]:', mongoErr.message);
        return [0, [], []];
      })
    ]);

    const [totalCustomers, orders, recentOrders] = mongoData;

    const totalRevenue = orders.reduce(
      (sum, ord) => sum + Number(ord.totals?.total || 0),
      0
    );

    const lowStockItems = inventories
      .map((inv) => {
        const available = Number(inv.stock || 0) - Number(inv.reserved || 0);
        return {
          sku: inv.variant?.sku || 'N/A',
          productName: inv.variant?.product?.name || '—',
          size: inv.variant?.size || '—',
          color: inv.variant?.color || '—',
          stock: inv.stock,
          reserved: inv.reserved,
          available
        };
      })
      .filter((item) => item.available <= 5)
      .sort((a, b) => a.available - b.available)
      .slice(0, 6);

    return res.render('admin/dashboard', {
      title: res.__('admin.dashboard.title'),
      pageHeading: res.__('admin.dashboard.heading'),
      pageSubtitle: res.__('admin.dashboard.subtitle'),
      activeMenu: 'dashboard',
      stats: {
        totalRevenue,
        totalOrders: orders.length,
        totalProducts,
        activeProducts,
        totalCustomers,
        totalUsers,
        lowStockCount: lowStockItems.length
      },
      lowStockItems,
      recentOrders
    });
  } catch (err) {
    console.error('[showDashboard]', err);
    return next(err);
  }
}

module.exports = { showDashboard };